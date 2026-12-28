"use client";

/**
 * Pixel Pattern — Vector Vesper Free
 * Made with Pixel Shader. https://vectorvesper.dev/pixel-shader/studio
 *
 * Copyright (c) 2026 Vector Vesper. All rights reserved.
 * Free to use in your own projects, including client work, under the
 * Vector Vesper Pixel Shader terms. Redistribution or resale of this source,
 * in whole or in part, is not permitted. https://vectorvesper.dev/license
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { damp, useSensorBus, useTick } from "@vectorvesper/motion/react";
import { useThreeScene } from "@vectorvesper/motion/three";

/*
 * How it draws
 * ------------
 * A pattern is one GLSL function, `vvValue`, that gives every grid cell a
 * value from 0 to 1. It is worked out once per cell, into a texture the size
 * of the grid, and a second pass draws the dots from that texture. A 60-row
 * grid on a 1080p screen is about 6,400 cells against 2 million pixels, so the
 * pattern, however heavy, costs a few hundred times less than drawing it per
 * pixel would. Between the two, dots can fade instead of blinking and light can
 * spread to their neighbours. Both work per cell as well.
 *
 * Everything around the drawing comes from `useThreeScene`: nothing is built
 * until the element is near the viewport and the page can afford it, nothing
 * draws while it is off screen, the pixel ratio drops when frames get tight, a
 * lost graphics context is rebuilt, and under reduced motion the scene is never
 * built, so `poster` or the ground colour shows instead.
 */

// ─── Types ──────────────────────────────────────────────────────────

export type PixelShape =
  | "circle"
  | "square"
  | "diamond"
  | "plus"
  | "ring"
  | "dash"
  | "slash"
  | "level"
  | "dither"
  | "glyph"
  | "flow"
  | "led"
  | "brick"
  | "stud"
  | "heart"
  | "star"
  | "triangle"
  | "hex"
  | "arrow"
  | "knit"
  | "screen"
  | "gem"
  | "scanline"
  | "crosshair"
  | "glass"
  | "marks"
  | "technical"
  | "kinetic"
  | "halftone"
  | "ascii"
  | "braille"
  | "thread"
  | "spark"
  | "barcode";

/** Where a second set of colours shows: none, left to right, top to bottom, from the middle out, or in a slow wave over time. */
export type PixelColorSpread = "none" | "across" | "down" | "middle" | "time";

export interface PixelLook {
  /** Rows of cells down the element. Columns follow its aspect ratio. */
  gridSize: number;
  /** How fast the pattern moves. 0 holds it still. */
  speed: number;
  /** The ground, then low, middle and high values. */
  colors: [string, string, string, string];
  /** A second set of low, middle and high colours. The ground is shared. */
  colors2?: [string, string, string];
  /** Where the second set shows. Where the sets meet, dots take one set or the other in an even dither. */
  colorSpread?: PixelColorSpread;
  /** 0 to 1: how wide the meeting of the two sets is. */
  colorSoftness?: number;
  /** No ground: only the dots draw. */
  transparent: boolean;
  /** Pixel size at value 0 and value 1, as a fraction of the cell. Dither and glyph fill their cell instead, and LED lamps keep the second size. */
  dotSize: [number, number];
  /** What one pixel is. Each cell draws the same shape, sized by its value. */
  shape: PixelShape;
  brightness: number;
  /** Soft light that spreads from bright dots to their neighbours. 0 for none. */
  glow: number;
  /** How slowly dots fade after they dim, 0 to 1. 0 and they blink. */
  afterglow: number;
  /** On a pattern made from an image, each pixel takes the image's own colour there. The ground stays. */
  imageColors?: boolean;
}

export interface PixelInteraction {
  /** The pattern reacts to where the pointer is. */
  hover: boolean;
  /** A click or tap sends a ripple out from that point. */
  click: boolean;
  /** A soft light follows the pointer. */
  cursorGlow: boolean;
  /** With no pointer on it, a slow path stands in, so phones still see it move. */
  ghost: boolean;
}

/**
 * A hand-drawn layer: a grid of cells, each on or off, packed eight to a byte
 * (row by row from the top, highest bit first) and base64-encoded.
 */
export interface PixelDrawingData {
  width: number;
  height: number;
  bits: string;
}

export interface PixelPatternDefinition {
  name: string;
  /** GLSL that defines `float vvValue(vec2 cellCenter, vec2 cellID)`. Written by Pixel Shader. */
  glsl: string;
  look: PixelLook;
  interaction: PixelInteraction;
  /** The pattern samples an image, passed as `image`. */
  usesImage?: boolean;
  /** The hand-drawn layer. */
  drawing?: PixelDrawingData;
  /** The second it opens on, which is the moment its poster shows. */
  startAt?: number;
}

export interface PixelPatternProps extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  pattern: PixelPatternDefinition;
  /** Hex only: `#rgb` or `#rrggbb`. */
  colors?: [string, string, string, string];
  /** Hex only. */
  colors2?: [string, string, string];
  colorSpread?: PixelColorSpread;
  colorSoftness?: number;
  transparent?: boolean;
  gridSize?: number;
  speed?: number;
  dotSize?: [number, number];
  shape?: PixelShape;
  brightness?: number;
  glow?: number;
  afterglow?: number;
  /** Pixels take the image's own colours. Only on a pattern made from an image. */
  imageColors?: boolean;
  hover?: boolean;
  click?: boolean;
  cursorGlow?: boolean;
  ghost?: boolean;
  /** Holds the pattern on its current frame. */
  paused?: boolean;
  /** The image a pattern with an image layer draws from. Needs CORS if it is on another origin. */
  image?: string;
  /**
   * Shown before the pattern builds, under reduced motion, and on devices too
   * weak for it. With one, the pattern fades up from it. Without one, the dots
   * grow in.
   */
  poster?: string;
  /** `poster` for screens up to 640px wide. */
  posterPhone?: string;
  /** Accessible name. Without one the pattern is treated as decoration. */
  label?: string;
  /** Laid over the pattern. */
  children?: React.ReactNode;
}

// ─── Shaders ────────────────────────────────────────────────────────

const PRECISION = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

const QUAD_VERT = /* glsl */ `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/** Uniforms every pattern may read. */
const VALUE_HEADER = /* glsl */ `${PRECISION}
uniform float uTime;
uniform float uSpeed;
uniform float uGridSize;
uniform float uAspect;
uniform vec2 uMouse;
uniform float uHover;
uniform float uPointerIn;
uniform float uCursorGlow;
uniform vec3 uRipple;
uniform sampler2D uImage;
uniform float uImageAspect;
uniform sampler2D uDraw;
uniform vec2 uDrawSize;
// The image's colour where the pattern first read it, for pixels that keep the image's colours.
vec3 vvTint = vec3(0.0);
bool vvTinted = false;
`;

const VALUE_MAIN = /* glsl */ `
void main() {
  vec2 cellID = floor(gl_FragCoord.xy);
  vec2 cellCenter = (cellID + 0.5) / uGridSize;
  float v = vvValue(cellCenter, cellID);
  if (uRipple.z >= 0.0) {
    float ring = (length(cellCenter - vec2(uRipple.x * uAspect, uRipple.y)) - uRipple.z * 0.85) / 0.075;
    v += exp(-ring * ring) * 0.9 * exp(-uRipple.z * 1.9);
  }
  gl_FragColor = vec4(clamp(v, 0.0, 1.0), vvTint);
}
`;

/** A cell rises quickly and falls slowly. Without the last step, 8-bit rounding stalls a fade just short of its target. */
const MEMORY_FRAG = /* glsl */ `${PRECISION}
uniform sampler2D uNow;
uniform sampler2D uPrev;
uniform vec2 uCells;
uniform float uRise;
uniform float uFall;

void main() {
  vec2 uv = gl_FragCoord.xy / uCells;
  float now = texture2D(uNow, uv).r;
  float prev = texture2D(uPrev, uv).r;
  float v = mix(prev, now, now > prev ? uRise : uFall);
  if (now < prev) v = max(now, v - 1.0 / 255.0);
  gl_FragColor = vec4(v, texture2D(uNow, uv).gba);
}
`;

const BLUR_FRAG = /* glsl */ `${PRECISION}
uniform sampler2D uSource;
uniform vec2 uStep;
varying vec2 vUv;

void main() {
  float v = texture2D(uSource, vUv).r * 0.227;
  v += (texture2D(uSource, vUv + uStep * 1.385).r + texture2D(uSource, vUv - uStep * 1.385).r) * 0.316;
  v += (texture2D(uSource, vUv + uStep * 3.231).r + texture2D(uSource, vUv - uStep * 3.231).r) * 0.07;
  gl_FragColor = vec4(v, 0.0, 0.0, 1.0);
}
`;

/**
 * The way the pattern runs through each cell, for flow pixels. Gradients are summed as doubled
 * angles, so the two sides of a ridge agree instead of cancelling, and wider windows fill in
 * where a broad crest has no slope near it.
 */
const FLOW_FRAG = /* glsl */ `${PRECISION}
uniform sampler2D uSource;
uniform vec2 uCells;

float at(vec2 cell) {
  return texture2D(uSource, (cell + 0.5) / uCells).r;
}

vec2 orientation(vec2 id, float s) {
  vec2 o = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 c = id + vec2(float(x), float(y)) * s;
      float gx = at(c + vec2(s, 0.0)) - at(c - vec2(s, 0.0));
      float gy = at(c + vec2(0.0, s)) - at(c - vec2(0.0, s));
      o += vec2(gx * gx - gy * gy, 2.0 * gx * gy);
    }
  }
  return o;
}

void main() {
  vec2 id = floor(gl_FragCoord.xy);
  // Each wider window weighs less, as its differences span more cells.
  vec2 o = orientation(id, 1.0) + orientation(id, 2.0) * 0.25 + orientation(id, 4.0) * 0.0625;
  // The contour is square to the gradient, which is half a turn in doubled angles.
  float m = length(o);
  vec2 way = m > 0.0 ? -o / m : vec2(1.0, 0.0);
  // Where it is flat all around, dashes lie level.
  way = mix(vec2(1.0, 0.0), way, smoothstep(0.0, 0.004, m));
  gl_FragColor = vec4(way * 0.5 + 0.5, 0.0, 1.0);
}
`;

const DOTS_FRAG = /* glsl */ `${PRECISION}
uniform sampler2D uValues;
uniform sampler2D uBleed;
uniform sampler2D uFlow;
uniform vec2 uCells;
uniform float uEdge;
uniform float uReveal;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform vec3 uColor4;
uniform vec3 uColorB2;
uniform vec3 uColorB3;
uniform vec3 uColorB4;
uniform float uSpread;
uniform float uSoftness;
uniform float uColorTime;
uniform float uDotSizeMin;
uniform float uDotSizeMax;
uniform float uPixelShape;
uniform float uImageColors;
uniform float uBrightness;
uniform float uGlowAmount;
uniform float uGroundLight;
uniform float uAlpha1;
varying vec2 vUv;

// b is 1 for a dot in the second set. The ground is shared.
vec3 ramp(float v, float b) {
  if (v <= 0.01) return uColor1;
  vec3 c2 = b > 0.5 ? uColorB2 : uColor2;
  vec3 c3 = b > 0.5 ? uColorB3 : uColor3;
  vec3 c4 = b > 0.5 ? uColorB4 : uColor4;
  if (v < 0.4) return mix(uColor1, c2, smoothstep(0.0, 0.4, v));
  if (v < 0.7) return mix(c2, c3, smoothstep(0.4, 0.7, v));
  return mix(c3, c4, smoothstep(0.7, 1.0, v));
}

float seed(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float bayer2(vec2 a) {
  a = floor(a);
  return fract(a.x * 0.5 + a.y * a.y * 0.75);
}

float bayer4(vec2 a) {
  return bayer2(a * 0.5) * 0.25 + bayer2(a);
}

// Which set a cell takes. Measured like the pattern, from the middle in heights,
// with the narrow frame of a phone stretched, so a poster and the live pattern agree.
// Where the sets meet, an ordered dither decides, so no dot is a muddy mix.
float secondSet(vec2 cellID) {
  if (uSpread < 0.5) return 0.0;
  float aspect = uCells.x / uCells.y;
  vec2 here = (cellID + 0.5) / uCells.y - vec2(aspect, 1.0) * 0.5;
  vec2 fp = here / vec2(aspect < 1.0 ? 0.42 : 1.0, 1.0);
  float c;
  if (uSpread < 1.5) c = fp.x / 0.9;
  else if (uSpread < 2.5) c = -fp.y * 2.0;
  else if (uSpread < 3.5) c = length(fp * vec2(0.62, 1.4)) * 2.4 - 1.0;
  else c = sin(uColorTime * 0.5 - fp.x * 1.8 + fp.y * 0.6);
  float soft = 0.04 + uSoftness * 0.96;
  return step(bayer4(cellID) + 0.03, smoothstep(-soft, soft, c));
}

// A cell's way from the flow pass, a doubled angle, halved. A dash has no front, so it points right.
vec2 flowWay(vec2 cellID) {
  vec2 d = texture2D(uFlow, (cellID + 0.5) / uCells).rg * 2.0 - 1.0;
  float m = length(d);
  if (m < 0.01) return vec2(1.0, 0.0);
  d /= m;
  return vec2(sqrt(max(0.0, 0.5 + 0.5 * d.x)), (d.y < 0.0 ? -1.0 : 1.0) * sqrt(max(0.0, 0.5 - 0.5 * d.x)));
}

bool isPixel(float id) {
  return abs(uPixelShape - id) < 0.5;
}

float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return length(p - vec2(0.25, 0.75)) - 0.35355;
  vec2 a = p - vec2(0.0, 1.0);
  vec2 b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}

float sdStar(vec2 p, float r) {
  const vec2 k1 = vec2(0.809017, -0.587785);
  const vec2 k2 = vec2(-0.809017, -0.587785);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = 0.42 * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

float sdTriangle(vec2 p, float r) {
  const float k = 1.732051;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

// The pixels added after LED. Each covers everything where this is under its radius, like the rest.
float morePixels(vec2 c, vec2 cellID, float radius) {
  vec2 b = abs(c);
  float r = max(radius, 0.0001);
  if (uPixelShape < 12.5) return max(b.x, b.y * 2.0);
  if (uPixelShape < 13.5) return max(b.x, b.y);
  if (uPixelShape < 14.5) return r + sdHeart(vec2(c.x, c.y + r * 0.95) / (r * 1.9)) * r * 1.9;
  if (uPixelShape < 15.5) return r + sdStar(c, r * 1.15);
  // Triangles point up and down in turn, so they tile.
  if (uPixelShape < 16.5) return r + sdTriangle(mod(cellID.x + cellID.y, 2.0) < 0.5 ? c : vec2(c.x, -c.y), r);
  if (uPixelShape < 17.5) return max(b.x, dot(b, vec2(0.5, 0.866)));
  if (uPixelShape < 18.5) return r + sdTriangle(vec2(-c.y * 1.6, c.x), r);
  // A knitted stitch: two leaning loops making a V.
  vec2 u = c / (r * 2.0);
  vec2 left = u - vec2(-0.17, 0.0);
  vec2 right = u - vec2(0.17, 0.0);
  left = vec2(left.x * 0.85 - left.y * 0.53, left.x * 0.53 + left.y * 0.85);
  right = vec2(right.x * 0.85 + right.y * 0.53, -right.x * 0.53 + right.y * 0.85);
  return r * 2.0 * min(length(left * vec2(2.6, 1.25)), length(right * vec2(2.6, 1.25)));
}

// The distance that shapes a pixel: it covers everything where this is under its radius.
float pixel(vec2 c, vec2 cellID, float radius) {
  vec2 b = abs(c);
  if (uPixelShape > 11.5) return morePixels(c, cellID, radius);
  if (uPixelShape > 10.5) return length(c);
  if (uPixelShape > 9.5) return max(b.x, b.y * 3.2);
  if (uPixelShape < 0.5) return length(c);
  if (uPixelShape < 1.5) return max(b.x, b.y);
  if (uPixelShape < 2.5) return b.x + b.y;
  if (uPixelShape < 3.5) return min(max(b.x * 2.8, b.y), max(b.x, b.y * 2.8));
  if (uPixelShape < 4.5) return radius + abs(length(c) - radius * 0.72) - radius * 0.28;
  if (uPixelShape < 5.5) return max(b.x, b.y * 3.2);
  if (uPixelShape < 6.5) return abs(seed(cellID) < 0.5 ? c.x - c.y : c.x + c.y) * 2.2;
  if (uPixelShape < 7.5) return radius + max(b.x - 0.32, c.y + 0.46 - radius * 2.0);
  return max(b.x, b.y);
}

// The image and text cells. Each fills its cell and changes with the value,
// so a value of 1 is the fullest form. uv is 0 to 1 across the cell.
float libraryCell(float v, vec2 uv, float t) {
  vec2 p = uv - 0.5;
  float d = length(p);
  vec2 b = abs(p);
  float sz = v * v * (3.0 - 2.0 * v);
  float m = 0.0;
  if (uPixelShape < 20.5) {
    // A screen's block, with three phosphor stripes.
    float s = mix(0.04, 0.46, sz);
    float r = 0.04 + 0.02 * v;
    m = smoothstep(0.02, -0.01, length(max(b - (s - r), vec2(0.0))) - r);
    m *= (0.82 + 0.18 * sin(uv.x * 9.42478)) * (0.75 + 0.25 * smoothstep(s, s * 0.15, max(b.x, b.y)));
  } else if (uPixelShape < 21.5) {
    // A cut gem, lit on its upper right facet.
    float r = mix(0.06, 0.48, sz);
    m = smoothstep(r, r - 0.05, b.x + b.y) * (0.7 + 0.3 * smoothstep(-0.1, 0.3, p.x + p.y));
    m += smoothstep(0.08, 0.0, length(p - vec2(0.08, 0.1))) * step(0.5, v) * 0.35 * v;
  } else if (uPixelShape < 22.5) {
    // A scanline, taller where it is bright, with a soft bloom.
    float h = mix(0.04, 0.47, sz);
    m = smoothstep(h, h - 0.04, b.y) + exp(-b.y / max(h * 0.6, 0.01)) * 0.15 * v;
    m *= (0.88 + 0.12 * sin(uv.y * 18.84956)) * (0.8 + 0.2 * smoothstep(h, 0.0, b.y));
  } else if (uPixelShape < 23.5) {
    // A crosshair, with a reticle and a ring once bright.
    float arm = mix(0.08, 0.46, sz);
    float w = mix(0.025, 0.07, sz);
    m = max(
      smoothstep(w, w - 0.02, b.y) * smoothstep(arm, arm - 0.04, b.x),
      smoothstep(w, w - 0.02, b.x) * smoothstep(arm, arm - 0.04, b.y)
    );
    m = max(m, smoothstep(0.06, 0.03, d));
    m = max(m, smoothstep(0.02, 0.0, abs(b.x - b.y)) * smoothstep(arm * 0.9, arm * 0.4, d) * step(0.55, v) * 0.45);
    m = max(m, smoothstep(0.025, 0.0, abs(d - arm)) * step(0.7, v) * 0.35);
  } else if (uPixelShape < 24.5) {
    // A glass tile with a bevel and a shine.
    float c = max(b.x, b.y);
    float tile = smoothstep(0.46, 0.43, c);
    m = tile * (0.25 + 0.75 * sz);
    m += (smoothstep(0.46, 0.42, c) - smoothstep(0.42, 0.38, c)) * 0.2 * v;
    m += smoothstep(0.25, 0.0, length(p - vec2(-0.12, 0.12))) * 0.18 * v * tile;
    m *= 0.82 + 0.18 * smoothstep(0.46, 0.0, c);
  } else if (uPixelShape < 25.5) {
    // A plus, a cross or a dot, by brightness.
    if (v > 0.8) {
      m = smoothstep(0.45, 0.4, d);
      float sub = step(0.7, fract(uv.x * 3.0)) * step(0.7, fract(uv.y * 3.0));
      m = mix(m, m * (0.8 + 0.6 * sub), 0.35);
    } else if (v > 0.5) {
      m = max(smoothstep(0.045, 0.0, abs(uv.x - uv.y)), smoothstep(0.045, 0.0, abs(uv.x - 1.0 + uv.y))) * step(d, 0.48);
      m += smoothstep(0.08, 0.04, d) * 0.4;
    } else if (v > 0.1) {
      m = (smoothstep(0.025, 0.0, b.y) + smoothstep(0.025, 0.0, b.x)) * step(b.x, 0.35) * step(b.y, 0.35);
      m *= smoothstep(0.05, 0.08, d);
    }
  } else if (uPixelShape < 26.5) {
    // A block, a turning star, a diamond or a line.
    if (v > 0.8) m = step(max(b.x, b.y), 0.45);
    else if (v > 0.5) m = max((1.0 - smoothstep(0.1, 0.2, d)) * step(0.5, sin(atan(p.y, p.x) * 8.0 + t * 2.0)), step(d, 0.1));
    else if (v > 0.2) m = step(b.x + b.y, 0.35);
    else if (v > 0.05) m = 1.0 - smoothstep(0.02, 0.04, b.x);
  } else if (uPixelShape < 27.5) {
    // Dots and bars that jitter, and stream when dim.
    float shift = sin(t * 1.8 + v * 12.0) * 0.14;
    vec2 k = p + vec2(shift * 0.8, -shift * 0.5);
    float kd = length(k);
    if (v > 0.6) m = max(smoothstep(0.42, 0.38, kd), (1.0 - smoothstep(0.0, 0.025, abs(kd - 0.48))) * 0.35);
    else if (v > 0.3) m = step(abs(k.x), 0.06) * step(abs(k.y), 0.45) * step(0.35, fract(k.y * 10.0 - t * 3.5));
    else if (v > 0.05) m = step(abs(k.y), 0.03) * step(abs(k.x), 0.4) * step(0.4, fract(k.x * 6.0 + t * 2.0));
  } else if (uPixelShape < 28.5) {
    // A halftone dot between round and square, ringed once bright.
    float r = mix(0.05, 0.46, v);
    float poly = max(b.x, b.y) * 0.75 + d * 0.45;
    m = smoothstep(r, r - 0.05, poly);
    m = mix(m * 0.55, m, smoothstep(r, r - 0.05, poly + 0.03));
    if (v > 0.72) m = max(m, (1.0 - smoothstep(0.0, 0.03, abs(d - r - 0.06))) * 0.6);
  } else if (uPixelShape < 29.5) {
    // Four by four characters: a hash, a plus, brackets or a dot.
    vec2 s = fract(uv * 4.0);
    if (v > 0.82) {
      m = max(
        smoothstep(0.08, 0.0, abs(s.x - 0.5)) * step(0.1, s.y) * step(s.y, 0.9),
        smoothstep(0.08, 0.0, abs(s.y - 0.5)) * step(0.1, s.x) * step(s.x, 0.9)
      );
    } else if (v > 0.55) {
      m = max(
        smoothstep(0.06, 0.0, abs(s.y - 0.5)) * step(0.25, s.x) * step(s.x, 0.75),
        smoothstep(0.06, 0.0, abs(s.x - 0.5)) * step(0.25, s.y) * step(s.y, 0.75)
      );
    } else if (v > 0.25) {
      float sides = smoothstep(0.06, 0.0, abs(s.x - 0.2)) + smoothstep(0.06, 0.0, abs(s.x - 0.8));
      float ends = smoothstep(0.06, 0.0, abs(s.y - 0.1)) + smoothstep(0.06, 0.0, abs(s.y - 0.9));
      m = max(sides * step(0.1, s.y) * step(s.y, 0.9), ends * (step(0.1, s.x) * step(s.x, 0.3) + step(0.7, s.x) * step(s.x, 0.9)));
    } else if (v > 0.04) {
      m = smoothstep(0.15, 0.1, length(s - 0.5));
    }
  } else if (uPixelShape < 30.5) {
    // Braille: up to eight raised dots, more where it is bright.
    vec2 g = uv * vec2(2.0, 4.0);
    vec2 id = floor(g);
    m = step(id.x + id.y * 2.0, v * 8.0 - 0.5) * smoothstep(0.35, 0.2, length(fract(g) - 0.5));
  } else if (uPixelShape < 31.5) {
    // A stitch on the diagonal, crossed once bright.
    float w = v * 0.2;
    m = smoothstep(w, w - 0.02, abs(uv.x - uv.y));
    if (v > 0.5) m = max(m, smoothstep(w, w - 0.02, abs(uv.x + uv.y - 1.0)));
  } else if (uPixelShape < 32.5) {
    // A four-pointed spark.
    float r = v * 0.2;
    m = smoothstep(r, r - 0.02, b.x * b.y * 8.0 + d * 0.4);
    if (v > 0.8) m = max(m, smoothstep(0.05, 0.02, d));
  } else {
    // A barcode: upright bars when bright, short flat ones when dim.
    float w = v * 0.4;
    if (v > 0.6) m = smoothstep(w, w - 0.05, b.x);
    else if (v > 0.1) m = smoothstep(w, w - 0.05, b.y) * step(b.x, 0.2);
  }
  return clamp(m, 0.0, 1.0);
}

// A tiny character for a value, three bits wide and five tall, packed into a number.
float glyph(float v, vec2 uv) {
  vec2 bit = floor(vec2(uv.x * 5.0 - 1.0, uv.y * 5.0));
  if (bit.x < 0.0 || bit.x > 2.0 || v < 0.05) return 0.0;
  float g = v < 0.17 ? 2.0 : v < 0.3 ? 1040.0 : v < 0.44 ? 1488.0 : v < 0.58 ? 3640.0 : v < 0.72 ? 21973.0 : v < 0.86 ? 24445.0 : 31727.0;
  return mod(floor(g / pow(2.0, bit.x + bit.y * 3.0) + 0.001), 2.0);
}

void main() {
  bool led = isPixel(11.0);
  // LED, brick and hexagon rows sit half a pixel apart, like a panel, a wall or a honeycomb.
  bool staggered = led || isPixel(12.0) || isPixel(17.0);
  vec2 grid = vUv * uCells;
  if (staggered) grid.x += mod(floor(grid.y), 2.0) * 0.5;
  vec2 gridUV = fract(grid);
  vec2 cellID = floor(grid);
  vec4 cell = texture2D(uValues, (cellID + 0.5) / uCells);
  float val = cell.r;
  // A shifted pixel sits between two cells, so it takes both.
  if (staggered && mod(cellID.y, 2.0) > 0.5) val = (val + texture2D(uValues, (cellID + vec2(-0.5, 0.5)) / uCells).r) * 0.5;
  if (uReveal < 1.0) {
    float s = seed(cellID) * 0.55;
    val *= smoothstep(s, s + 0.45, uReveal);
  }

  float second = secondSet(cellID);
  // An LED is always there. Off, it still shows faintly, and fainter on a pale ground.
  vec3 color = ramp(led ? max(val, mix(0.12, 0.07, uGroundLight)) : val, second);
  // The image's own colour, lifted a little as the pixel lights, so a dark photo still reads.
  vec3 own = cell.gba * (0.75 + 0.45 * val);
  if (uImageColors > 0.5) color = own;
  float shapeMask;
  if (uPixelShape > 19.5) {
    shapeMask = libraryCell(val, gridUV, uColorTime);
  } else if (uPixelShape > 8.5 && uPixelShape < 9.5) {
    shapeMask = glyph(val, gridUV);
  } else {
    float grow = smoothstep(0.0, 0.5, uReveal);
    float radius = uPixelShape > 7.5 && uPixelShape < 8.5
      ? step(bayer4(cellID * 0.5) * 0.25 + bayer2(cellID) + 0.008, val) * 0.48
      : (led ? uDotSizeMax : mix(uDotSizeMin, uDotSizeMax, val)) * grow;
    vec2 c = gridUV - 0.5;
    if (isPixel(10.0) || isPixel(18.0)) {
      vec2 way = flowWay(cellID);
      c = vec2(dot(c, way), dot(c, vec2(-way.y, way.x)));
    }
    float d = pixel(c, cellID, radius);
    shapeMask = (1.0 - smoothstep(radius - uEdge, radius + uEdge, d)) * clamp(radius / uEdge, 0.0, 1.0);
    if (isPixel(13.0)) {
      // A toy brick from above: a raised stud, lit on its upper side, on a flat plate.
      float r = length(c - vec2(0.0, 0.0));
      float stud = 1.0 - smoothstep(radius * 0.5, radius * 0.58, r);
      float lip = smoothstep(radius * 0.48, radius * 0.56, r) * (1.0 - smoothstep(radius * 0.58, radius * 0.68, r));
      color *= 0.68 + 0.42 * stud - 0.18 * lip * step(c.y, 0.0) + 0.14 * lip * step(0.0, c.y);
    }
    if (led) {
      // Brightest in the middle, and white hot when fully on. A pale ground keeps the colour.
      float core = 1.0 - smoothstep(0.0, radius, d);
      color *= 0.8 + 0.32 * core;
      color = mix(color, vec3(1.0), core * core * smoothstep(0.7, 1.0, val) * 0.3 * (1.0 - uGroundLight));
    }
  }

  vec3 rgb = mix(uColor1 * uAlpha1, color * uBrightness, shapeMask);
  float light = 0.0;
  if (uGlowAmount > 0.0) {
    float bleed = texture2D(uBleed, vUv).r;
    light = min(pow(bleed, 1.5) * uGlowAmount * uReveal, 1.0);
    float spill = light * (1.0 - shapeMask * 0.5);
    vec3 tint = uImageColors > 0.5 ? own : ramp(bleed, second);
    // Added to a dark ground it reads as light. On a pale ground it would clip to white, so it tints.
    rgb = mix(rgb + tint * spill, mix(rgb, tint, spill), uGroundLight);
  }

  gl_FragColor = vec4(rgb, mix(uAlpha1, 1.0, max(shapeMask, light)));
}
`;

// ─── The scene: passes on one WebGL context ─────────────────────────

type GL = WebGLRenderingContext | WebGL2RenderingContext;

/** A drawing unpacked to one byte per cell, 0 or 255, top row first. */
export interface PixelDrawing {
  width: number;
  height: number;
  data: Uint8Array;
  /** Bump after changing `data` in place, so the texture is uploaded again. */
  version: number;
}

/** Packs cells (any non-zero byte is on) into the `bits` string a definition carries. */
export function encodeDrawing(data: Uint8Array): string {
  const bytes = new Uint8Array(Math.ceil(data.length / 8));
  for (let i = 0; i < data.length; i++) if (data[i]) bytes[i >> 3] |= 0x80 >> (i & 7);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

/** The reverse of `encodeDrawing`. Missing or malformed bits read as empty cells. */
export function decodeDrawing(d: PixelDrawingData): PixelDrawing {
  const data = new Uint8Array(d.width * d.height);
  let binary = "";
  try {
    binary = atob(d.bits);
  } catch {
    // An empty drawing rather than a crash.
  }
  for (let i = 0; i < data.length; i++) {
    const byte = binary.charCodeAt(i >> 3) || 0;
    if (byte & (0x80 >> (i & 7))) data[i] = 255;
  }
  return { width: d.width, height: d.height, data, version: 1 };
}

/** What one frame needs. Plain values, so nothing is allocated per frame by the caller. */
export interface PixelFrameInput {
  glsl: string;
  /** Extra uniforms the pattern declares. Pixel Shader's preview uses these; exports bake values in. */
  uniforms?: Record<string, number | readonly number[]>;
  look: PixelLook;
  time: number;
  /** Seconds since the last frame. Drives the fade, which keeps running while the pattern is paused. */
  dt: number;
  /** -1 to 1 across the element, y up. */
  mouse: readonly [number, number];
  /** 0 to 1: how far the pointer is inside the element, eased. */
  pointerIn: number;
  hover: boolean;
  cursorGlow: boolean;
  /** Where a ripple started, 0 to 1 across the element with y up, and its age in seconds. Negative for none. */
  ripple: readonly [number, number, number];
  /** 0 to 1: how far the dots have grown in. */
  reveal: number;
  image: TexImageSource | null;
  imageAspect: number;
  drawing: PixelDrawing | null;
}

export interface PixelScene {
  draw(input: PixelFrameInput): void;
  /** The pattern's last compile error, or null. The previous pattern keeps drawing. */
  readonly error: string | null;
  dispose(): void;
}

const SHAPES: Record<PixelShape, number> = {
  circle: 0,
  square: 1,
  diamond: 2,
  plus: 3,
  ring: 4,
  dash: 5,
  slash: 6,
  level: 7,
  dither: 8,
  glyph: 9,
  flow: 10,
  led: 11,
  brick: 12,
  stud: 13,
  heart: 14,
  star: 15,
  triangle: 16,
  hex: 17,
  arrow: 18,
  knit: 19,
  screen: 20,
  gem: 21,
  scanline: 22,
  crosshair: 23,
  glass: 24,
  marks: 25,
  technical: 26,
  kinetic: 27,
  halftone: 28,
  ascii: 29,
  braille: 30,
  thread: 31,
  spark: 32,
  barcode: 33,
};

const SPREADS: Record<PixelColorSpread, number> = { none: 0, across: 1, down: 2, middle: 3, time: 4 };

export const NO_RIPPLE: readonly [number, number, number] = [0, 0, -1];

/** Whole, so no dot is cut at the edge, and even, so the middle of any two widths lines up. */
export const gridColumns = (aspect: number, rows: number) => Math.max(2, Math.round((aspect * rows) / 2) * 2);

/** `#rgb` or `#rrggbb` to 0–1 channels. Anything else reads as black. */
export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = h.replace(/(.)/g, "$1$1");
  const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: GL, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not create a shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    const log = gl.getShaderInfoLog(shader) ?? "unknown error";
    gl.deleteShader(shader);
    throw new Error(log);
  }
  return shader;
}

interface Program {
  program: WebGLProgram;
  locations: Map<string, WebGLUniformLocation | null>;
}

function link(gl: GL, vert: string, frag: string): Program {
  const vs = compile(gl, gl.VERTEX_SHADER, vert);
  let fs: WebGLShader;
  try {
    fs = compile(gl, gl.FRAGMENT_SHADER, frag);
  } catch (error) {
    gl.deleteShader(vs);
    throw error;
  }
  const program = gl.createProgram();
  if (!program) throw new Error("Could not create a program.");
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    const log = gl.getProgramInfoLog(program) ?? "unknown error";
    gl.deleteProgram(program);
    throw new Error(log);
  }
  return { program, locations: new Map() };
}

function setUniform(gl: GL, p: Program, name: string, value: number | readonly number[]): void {
  let loc = p.locations.get(name);
  if (loc === undefined) {
    loc = gl.getUniformLocation(p.program, name);
    p.locations.set(name, loc);
  }
  if (!loc) return;
  if (typeof value === "number") gl.uniform1f(loc, value);
  else if (value.length === 2) gl.uniform2f(loc, value[0], value[1]);
  else if (value.length === 3) gl.uniform3f(loc, value[0], value[1], value[2]);
  else if (value.length === 4) gl.uniform4f(loc, value[0], value[1], value[2], value[3]);
}

function setSampler(gl: GL, p: Program, name: string, unit: number): void {
  let loc = p.locations.get(name);
  if (loc === undefined) {
    loc = gl.getUniformLocation(p.program, name);
    p.locations.set(name, loc);
  }
  if (loc) gl.uniform1i(loc, unit);
}

function makeTexture(gl: GL, filter: number): WebGLTexture {
  const texture = gl.createTexture();
  if (!texture) throw new Error("Could not create a texture.");
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

interface Target {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer | null;
}

function makeTarget(gl: GL, filter: number): Target {
  return { texture: makeTexture(gl, filter), framebuffer: gl.createFramebuffer() };
}

function sizeTarget(gl: GL, target: Target, width: number, height: number): void {
  gl.bindTexture(gl.TEXTURE_2D, target.texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
}

/**
 * The passes on a context you own. `PixelPattern` drives this through
 * `useThreeScene`; Pixel Shader's preview drives it directly.
 */
export function createPixelScene(gl: GL): PixelScene {
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const dots = link(gl, QUAD_VERT, DOTS_FRAG);
  const memory = link(gl, QUAD_VERT, MEMORY_FRAG);
  const blur = link(gl, QUAD_VERT, BLUR_FRAG);
  const flowPass = link(gl, QUAD_VERT, FLOW_FRAG);
  let value: Program | null = null;
  let valueGlsl = "";
  // Whether the pattern reads an image. Only then can its pixels take the image's colours.
  let readsImage = false;
  let error: string | null = null;

  const values = makeTarget(gl, gl.NEAREST);
  let memoryNow = makeTarget(gl, gl.NEAREST);
  let memoryNext = makeTarget(gl, gl.NEAREST);
  const bleedX = makeTarget(gl, gl.LINEAR);
  const bleedY = makeTarget(gl, gl.LINEAR);
  const flow = makeTarget(gl, gl.NEAREST);
  const stepX: [number, number] = [0, 0];
  const stepY: [number, number] = [0, 0];
  const cells: [number, number] = [0, 0];
  let cols = 0;
  let rows = 0;
  // With nothing to fade from, a frame is exactly the pattern, so the first one matches a poster.
  let fresh = true;

  const imageTexture = makeTexture(gl, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  let uploaded: TexImageSource | null = null;

  const drawTexture = makeTexture(gl, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array(1));
  let drawn: PixelDrawing | null = null;
  let drawnVersion = -1;

  const colors = [hexToRgb("#000"), hexToRgb("#000"), hexToRgb("#000"), hexToRgb("#000")];
  const colors2 = [hexToRgb("#000"), hexToRgb("#000"), hexToRgb("#000")];
  let colorKey = "";
  let groundLight = 0;

  const drawQuad = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  return {
    get error() {
      return error;
    },

    draw(input) {
      const { look } = input;

      // A new pattern compiles on the context it already has. If it fails,
      // the last one that worked keeps drawing and the error is kept.
      if (input.glsl !== valueGlsl) {
        valueGlsl = input.glsl;
        try {
          const next = link(gl, QUAD_VERT, VALUE_HEADER + input.glsl + VALUE_MAIN);
          if (value) gl.deleteProgram(value.program);
          value = next;
          readsImage = input.glsl.includes("vvImage(");
          error = null;
        } catch (e) {
          error = e instanceof Error ? e.message : String(e);
        }
      }
      if (!value) return;

      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;
      if (!width || !height) return;
      const nextRows = Math.max(1, Math.round(look.gridSize));
      const nextCols = gridColumns(width / height, nextRows);
      if (nextCols !== cols || nextRows !== rows) {
        cols = nextCols;
        rows = nextRows;
        for (const target of [values, memoryNow, memoryNext, bleedX, bleedY, flow]) sizeTarget(gl, target, cols, rows);
        stepX[0] = 1 / cols;
        stepY[1] = 1 / rows;
        cells[0] = cols;
        cells[1] = rows;
        fresh = true;
      }
      const aspect = cols / rows;

      if (input.image && input.image !== uploaded) {
        uploaded = input.image;
        gl.bindTexture(gl.TEXTURE_2D, imageTexture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, input.image);
        } catch {
          // A cross-origin image without CORS cannot be read. It draws as empty.
        }
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      }

      // The drawing's top row goes to the top of the texture, which in GL is
      // its last row, so rows are uploaded bottom first.
      const drawing = input.drawing;
      if (drawing && (drawing !== drawn || drawing.version !== drawnVersion)) {
        drawn = drawing;
        drawnVersion = drawing.version;
        const { width: w, height: h, data } = drawing;
        const flipped = new Uint8Array(w * h);
        for (let row = 0; row < h; row++) flipped.set(data.subarray(row * w, row * w + w), (h - 1 - row) * w);
        gl.bindTexture(gl.TEXTURE_2D, drawTexture);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, flipped);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      }

      const pointerIn = input.hover ? input.pointerIn : 0;
      const mouse: readonly [number, number] = input.hover ? input.mouse : [-2, -2];
      const speed = look.speed;

      // One value per cell.
      gl.bindFramebuffer(gl.FRAMEBUFFER, values.framebuffer);
      gl.viewport(0, 0, cols, rows);
      gl.useProgram(value.program);
      setUniform(gl, value, "uTime", input.time);
      setUniform(gl, value, "uSpeed", speed);
      setUniform(gl, value, "uGridSize", rows);
      setUniform(gl, value, "uAspect", aspect);
      setUniform(gl, value, "uMouse", mouse);
      setUniform(gl, value, "uHover", input.hover ? 1 : 0);
      setUniform(gl, value, "uPointerIn", pointerIn);
      setUniform(gl, value, "uCursorGlow", input.cursorGlow ? 1 : 0);
      setUniform(gl, value, "uRipple", input.ripple);
      setUniform(gl, value, "uImageAspect", input.imageAspect || 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, imageTexture);
      setSampler(gl, value, "uImage", 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, drawTexture);
      setSampler(gl, value, "uDraw", 2);
      setUniform(gl, value, "uDrawSize", drawing ? [drawing.width, drawing.height] : [1, 1]);
      if (input.uniforms) for (const name in input.uniforms) setUniform(gl, value, name, input.uniforms[name]);
      drawQuad();

      // Dots remember the last frame and fade towards this one.
      let shown = values;
      if (look.afterglow > 0) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, memoryNext.framebuffer);
        gl.useProgram(memory.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, values.texture);
        setSampler(gl, memory, "uNow", 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, memoryNow.texture);
        setSampler(gl, memory, "uPrev", 1);
        setUniform(gl, memory, "uCells", cells);
        setUniform(gl, memory, "uRise", fresh ? 1 : 1 - Math.exp(-input.dt * 26));
        setUniform(gl, memory, "uFall", fresh ? 1 : 1 - Math.exp(-input.dt * (9 - 7.6 * look.afterglow)));
        drawQuad();
        [memoryNow, memoryNext] = [memoryNext, memoryNow];
        shown = memoryNow;
        fresh = false;
      } else {
        fresh = true;
      }

      // Two rounds of blur, across the grid, so light reaches past the next dot.
      if (look.glow > 0) {
        gl.useProgram(blur.program);
        gl.activeTexture(gl.TEXTURE0);
        setSampler(gl, blur, "uSource", 0);
        for (let round = 0; round < 2; round++) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, bleedX.framebuffer);
          gl.bindTexture(gl.TEXTURE_2D, round ? bleedY.texture : shown.texture);
          setUniform(gl, blur, "uStep", stepX);
          drawQuad();
          gl.bindFramebuffer(gl.FRAMEBUFFER, bleedY.framebuffer);
          gl.bindTexture(gl.TEXTURE_2D, bleedX.texture);
          setUniform(gl, blur, "uStep", stepY);
          drawQuad();
        }
      }

      // Flow pixels turn along the pattern, read once a cell.
      if (look.shape === "flow" || look.shape === "arrow") {
        gl.bindFramebuffer(gl.FRAMEBUFFER, flow.framebuffer);
        gl.useProgram(flowPass.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, shown.texture);
        setSampler(gl, flowPass, "uSource", 0);
        setUniform(gl, flowPass, "uCells", cells);
        drawQuad();
      }

      // The dots.
      const key = `${look.colors.join()}|${look.colors2?.join() ?? ""}`;
      if (key !== colorKey) {
        colorKey = key;
        look.colors.forEach((c, i) => (colors[i] = hexToRgb(c)));
        // With no second set, the second set is the first, so a spread changes nothing.
        (look.colors2 ?? [look.colors[1], look.colors[2], look.colors[3]]).forEach((c, i) => (colors2[i] = hexToRgb(c)));
        groundLight = 0.299 * colors[0][0] + 0.587 * colors[0][1] + 0.114 * colors[0][2];
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(dots.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, shown.texture);
      setSampler(gl, dots, "uValues", 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, bleedY.texture);
      setSampler(gl, dots, "uBleed", 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, flow.texture);
      setSampler(gl, dots, "uFlow", 2);
      setUniform(gl, dots, "uCells", cells);
      // Three quarters of a pixel, in cell widths: sharp at any dot size.
      setUniform(gl, dots, "uEdge", 0.75 * (rows / height));
      setUniform(gl, dots, "uReveal", input.reveal);
      setUniform(gl, dots, "uImageColors", look.imageColors && readsImage && input.image ? 1 : 0);
      setUniform(gl, dots, "uColor1", colors[0]);
      setUniform(gl, dots, "uColor2", colors[1]);
      setUniform(gl, dots, "uColor3", colors[2]);
      setUniform(gl, dots, "uColor4", colors[3]);
      setUniform(gl, dots, "uColorB2", colors2[0]);
      setUniform(gl, dots, "uColorB3", colors2[1]);
      setUniform(gl, dots, "uColorB4", colors2[2]);
      setUniform(gl, dots, "uSpread", SPREADS[look.colorSpread ?? "none"] ?? 0);
      setUniform(gl, dots, "uSoftness", look.colorSoftness ?? 0.5);
      // The pattern's own clock, so a wave of colour keeps time with it and stops with it.
      setUniform(gl, dots, "uColorTime", input.time * look.speed);
      setUniform(gl, dots, "uDotSizeMin", look.dotSize[0]);
      setUniform(gl, dots, "uDotSizeMax", look.dotSize[1]);
      setUniform(gl, dots, "uPixelShape", SHAPES[look.shape] ?? 0);
      setUniform(gl, dots, "uBrightness", look.brightness);
      setUniform(gl, dots, "uGlowAmount", look.glow);
      setUniform(gl, dots, "uGroundLight", groundLight);
      setUniform(gl, dots, "uAlpha1", look.transparent ? 0 : 1);
      drawQuad();
    },

    dispose() {
      if (value) gl.deleteProgram(value.program);
      gl.deleteProgram(dots.program);
      gl.deleteProgram(memory.program);
      gl.deleteProgram(blur.program);
      gl.deleteProgram(flowPass.program);
      gl.deleteBuffer(quad);
      for (const target of [values, memoryNow, memoryNext, bleedX, bleedY, flow]) {
        gl.deleteTexture(target.texture);
        gl.deleteFramebuffer(target.framebuffer);
      }
      gl.deleteTexture(imageTexture);
      gl.deleteTexture(drawTexture);
    },
  };
}

// ─── A renderer `useThreeScene` can drive ───────────────────────────

const CONTEXT: WebGLContextAttributes = {
  alpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  premultipliedAlpha: true,
  powerPreference: "high-performance",
};

/**
 * The shape `useThreeScene` drives, around a plain WebGL context, so a flat
 * pattern doesn't need three.js. WebGL 2 where there is one, WebGL 1 otherwise:
 * the shaders are written for both.
 */
export class PixelRenderer {
  readonly domElement: HTMLCanvasElement;
  readonly gl: GL;
  private ratio = 1;

  constructor() {
    this.domElement = document.createElement("canvas");
    const gl =
      (this.domElement.getContext("webgl2", CONTEXT) as WebGL2RenderingContext | null) ??
      (this.domElement.getContext("webgl", CONTEXT) as WebGLRenderingContext | null);
    if (!gl) throw new Error("WebGL is not available.");
    this.gl = gl;
  }

  getContext(): GL {
    return this.gl;
  }

  setPixelRatio(ratio: number): void {
    this.ratio = ratio;
  }

  setSize(width: number, height: number, updateStyle = true): void {
    this.domElement.width = Math.max(1, Math.round(width * this.ratio));
    this.domElement.height = Math.max(1, Math.round(height * this.ratio));
    if (updateStyle) {
      this.domElement.style.width = `${width}px`;
      this.domElement.style.height = `${height}px`;
    }
  }

  /** Drawing happens in the scene's own `render`. */
  render(): void {}

  /** GPU resources belong to the scene, which frees them first. */
  dispose(): void {}

  forceContextLoss(): void {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

// ─── Pointer ────────────────────────────────────────────────────────

export interface PixelPointer {
  mouse: [number, number];
  inside: boolean;
  /** `inside`, eased, so effects that follow the pointer fade rather than jump. */
  pointerIn: number;
  ripple: [number, number, number];
}

/**
 * Where the stand-in pointer is at a moment. Two speeds, so its path takes a
 * long time to repeat. It travels the same distance on any wide element, so a
 * hero and its wider poster agree.
 */
export function ghostAt(time: number, aspect: number): [number, number] {
  return [Math.sin(time * 0.31) * Math.min(0.9, 1.24 / aspect), Math.sin(time * 0.23 + 1.3) * 0.55];
}

/** Seconds with no pointer before the stand-in takes over. */
const GHOST_DELAY = 1.2;
const RIPPLE_LIFE = 3;

/**
 * Where the pointer is over `ref`, from the runtime's shared sensors.
 *
 * The element is measured in the input lane, before anything on the page has
 * written: measuring in the render lane would force a layout every frame.
 */
export function usePixelPointer(
  ref: React.RefObject<HTMLElement | null>,
  options: { enabled: boolean; click: boolean; ghost: boolean; paused?: boolean; startAt?: number },
): React.RefObject<PixelPointer> {
  const bus = useSensorBus();
  const pointer = useRef<PixelPointer>({
    mouse: [0, 0],
    inside: false,
    pointerIn: options.ghost ? 1 : 0,
    ripple: [...NO_RIPPLE],
  });
  const wasDown = useRef(false);
  const started = useRef(false);
  const clock = useRef(options.startAt ?? 0);
  const away = useRef(Infinity);
  const touch = useRef(false);
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    touch.current = window.matchMedia("(hover: none)").matches;
  }, []);

  useTick(
    "input",
    (dt) => {
      const host = ref.current;
      const p = pointer.current;
      if (!host) return;
      const { pointer: s } = bus.state;
      const r = host.getBoundingClientRect();
      // A finger leaves the sensor where it lifted, so a touch only counts while it is down.
      const inside =
        s.seen &&
        (s.down || !touch.current) &&
        r.width > 0 &&
        r.height > 0 &&
        s.x >= r.left &&
        s.x <= r.right &&
        s.y >= r.top &&
        s.y <= r.bottom;

      const { click, ghost, paused } = latest.current;
      const aspect = r.width / Math.max(1, r.height);
      // The first frame opens where the poster was drawn.
      if (ghost && !started.current) [p.mouse[0], p.mouse[1]] = ghostAt(clock.current, aspect);
      started.current = true;
      if (!paused) clock.current += dt;
      away.current = inside ? 0 : away.current + dt;
      const wandering = ghost && away.current > GHOST_DELAY;
      if (inside) {
        p.mouse[0] = damp(p.mouse[0], ((s.x - r.left) / r.width) * 2 - 1, 7, dt);
        p.mouse[1] = damp(p.mouse[1], -(((s.y - r.top) / r.height) * 2 - 1), 7, dt);
      } else if (wandering) {
        const [x, y] = ghostAt(clock.current, aspect);
        p.mouse[0] = damp(p.mouse[0], x, 1.6, dt);
        p.mouse[1] = damp(p.mouse[1], y, 1.6, dt);
      }

      if (inside && s.down && !wasDown.current && click) {
        p.ripple[0] = (s.x - r.left) / r.width;
        p.ripple[1] = 1 - (s.y - r.top) / r.height;
        p.ripple[2] = 0;
      } else if (p.ripple[2] >= 0) {
        p.ripple[2] = p.ripple[2] + dt < RIPPLE_LIFE ? p.ripple[2] + dt : -1;
      }
      wasDown.current = s.down;
      p.inside = inside;
      p.pointerIn = damp(p.pointerIn, inside || wandering ? 1 : 0, 8, dt);
    },
    { label: "PixelPattern pointer", enabled: options.enabled },
  );

  return pointer;
}

// ─── Images ─────────────────────────────────────────────────────────

function useImage(src: string | undefined): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      if (!cancelled) setImage(img);
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);
  return src ? image : null;
}

// ─── The component ──────────────────────────────────────────────────

const EMPTY_SCENE = { traverse() {} };

/** Seconds the dots take to grow in. */
export const REVEAL = 1.2;

export function PixelPattern({
  pattern,
  colors,
  colors2,
  colorSpread,
  colorSoftness,
  transparent,
  gridSize,
  speed,
  dotSize,
  shape,
  brightness,
  glow,
  afterglow,
  imageColors,
  hover,
  click,
  cursorGlow,
  ghost,
  paused = false,
  image,
  poster,
  posterPhone,
  label,
  children,
  style,
  ...rest
}: PixelPatternProps) {
  const d = pattern.look;
  const look: PixelLook = {
    gridSize: gridSize ?? d.gridSize,
    speed: speed ?? d.speed,
    colors: colors ?? d.colors,
    colors2: colors2 ?? d.colors2,
    colorSpread: colorSpread ?? d.colorSpread,
    colorSoftness: colorSoftness ?? d.colorSoftness,
    transparent: transparent ?? d.transparent,
    dotSize: dotSize ?? d.dotSize,
    shape: shape ?? d.shape,
    brightness: brightness ?? d.brightness,
    glow: glow ?? d.glow,
    afterglow: afterglow ?? d.afterglow,
    imageColors: imageColors ?? d.imageColors,
  };
  const interaction: PixelInteraction = {
    hover: hover ?? pattern.interaction.hover,
    click: click ?? pattern.interaction.click,
    cursorGlow: cursorGlow ?? pattern.interaction.cursorGlow,
    ghost: ghost ?? pattern.interaction.ghost,
  };
  const img = useImage(pattern.usesImage ? image : undefined);
  const drawing = useMemo(() => (pattern.drawing ? decodeDrawing(pattern.drawing) : null), [pattern.drawing]);
  const startAt = pattern.startAt ?? 0;

  // The latest props, read by the frame callback, which is registered once.
  const live = useRef({ look, interaction, paused, glsl: pattern.glsl, img, drawing });
  useEffect(() => {
    live.current = { look, interaction, paused, glsl: pattern.glsl, img, drawing };
  });

  // Kept outside the scene, so a rebuild after a lost context carries on where it was.
  const clock = useRef(startAt);
  const reveal = useRef(poster ? 1 : 0);
  const [drawn, setDrawn] = useState(false);

  const { ref, mounted, state } = useThreeScene<PixelRenderer>({
    label: label ?? pattern.name ?? "PixelPattern",
    cost: "normal",
    renderer: () => new PixelRenderer(),
    setup({ renderer }) {
      const scene = createPixelScene(renderer.gl);
      let reported: string | null = null;
      let first = true;
      const frame: PixelFrameInput = {
        glsl: "",
        look,
        time: 0,
        dt: 0,
        mouse: [0, 0],
        pointerIn: 0,
        hover: true,
        cursorGlow: true,
        ripple: NO_RIPPLE,
        reveal: 1,
        image: null,
        imageAspect: 1,
        drawing: null,
      };
      return {
        scene: EMPTY_SCENE,
        camera: {},
        render({ dt }) {
          const l = live.current;
          const p = pointer.current;
          frame.glsl = l.glsl;
          frame.look = l.look;
          frame.time = clock.current;
          frame.dt = dt;
          frame.mouse = p.mouse;
          frame.pointerIn = p.pointerIn;
          frame.hover = l.interaction.hover;
          frame.cursorGlow = l.interaction.cursorGlow;
          frame.ripple = l.interaction.click ? p.ripple : NO_RIPPLE;
          frame.reveal = reveal.current;
          frame.image = l.img;
          frame.imageAspect = l.img ? l.img.naturalWidth / Math.max(1, l.img.naturalHeight) : 1;
          frame.drawing = l.drawing;
          scene.draw(frame);
          if (!l.paused) clock.current += dt;
          reveal.current = Math.min(1, reveal.current + dt / REVEAL);
          if (first && !scene.error) {
            first = false;
            setDrawn(true);
          }
          if (scene.error && scene.error !== reported) {
            reported = scene.error;
            console.error(`PixelPattern (${pattern.name}): the pattern's shader did not compile.\n${scene.error}`);
          }
        },
        dispose() {
          scene.dispose();
        },
      };
    },
  });

  // Declared after the scene because it needs the scene's element. The frame
  // callback above only reads it once the scene is running.
  const pointer = usePixelPointer(ref, {
    enabled: mounted && state !== "idle",
    click: interaction.click,
    ghost: interaction.ghost && interaction.hover,
    paused,
    startAt,
  });
  const ground = look.transparent ? "transparent" : look.colors[0];

  return (
    <div
      {...rest}
      role={label ? "img" : undefined}
      aria-label={label}
      style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: ground, ...style }}
    >
      <div ref={ref} aria-hidden style={{ position: "absolute", inset: 0 }} />
      {poster && (
        <picture>
          {posterPhone && <source media="(max-width: 640px)" srcSet={posterPhone} />}
          <img
            src={poster}
            alt=""
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: mounted && drawn ? 0 : 1,
              transition: "opacity 0.6s ease",
              pointerEvents: "none",
            }}
          />
        </picture>
      )}
      {children !== undefined && <div style={{ position: "absolute", inset: 0 }}>{children}</div>}
    </div>
  );
}

export default PixelPattern;
