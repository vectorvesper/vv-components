/**
 * Made with Pixel Shader — Vector Vesper Free
 * https://vectorvesper.dev/pixel-shader/studio
 *
 * Copyright (c) 2026 Vector Vesper. All rights reserved.
 * Free to use in your own projects, including client work, under the
 * Vector Vesper Pixel Shader terms. Redistribution or resale of this source,
 * in whole or in part, is not permitted. https://vectorvesper.dev/license
 */
import type { PixelPatternDefinition } from "../PixelPattern";

// To change this pattern, open it in Pixel Shader:
// https://vectorvesper.dev/pixel-shader/studio#p=eyJ2IjoyLCJuYW1lIjoiQ29iYWx0IGJhcnMiLCJzaGFwZSI6eyJraW5kIjoiYmFycyIsInNpemUiOjEuMywiY291bnQiOjgsInNlZWQiOlswLjQ1LDAuNTVdLCJsaWJyYXJ5IjoxLCJjaGFubmVsIjoiYWxwaGEiLCJkcmF3aW5nIjpudWxsLCJ0ZXh0IjoiIn0sImxheWVyIjp7ImtpbmQiOiJub25lIiwiYmxlbmQiOiJkaWZmZXJlbmNlIiwiYW1vdW50IjowLjkyLCJzaXplIjowLjg1LCJjb3VudCI6Mywic2VlZCI6WzAuNTYsMC41OV0sImxpYnJhcnkiOjN9LCJiZW5kIjp7ImtpbmQiOiJub25lIiwiYW1vdW50IjowLjV9LCJ0ZXh0dXJlIjp7ImtpbmQiOiJncmFpbiIsImFtb3VudCI6MC41fSwiZm9jdXMiOnsia2luZCI6Indob2xlIiwiYW1vdW50IjowLjV9LCJtb3Rpb24iOiJmbG93IiwibG9vayI6eyJncmlkU2l6ZSI6NjksInNwZWVkIjowLjE1LCJjb2xvcnMiOlsiI2U4ZWZmNiIsIiNhZmMwZDEiLCIjMzA2Nzk5IiwiIzA5MjEzNiJdLCJ0cmFuc3BhcmVudCI6ZmFsc2UsImRvdFNpemUiOlswLjA3LDAuNDZdLCJzaGFwZSI6ImdsYXNzIiwiYnJpZ2h0bmVzcyI6MC44LCJnbG93IjowLjc1LCJhZnRlcmdsb3ciOjAuMX0sImludGVyYWN0aW9uIjp7ImhvdmVyIjpmYWxzZSwiY2xpY2siOnRydWUsImN1cnNvckdsb3ciOmZhbHNlLCJnaG9zdCI6ZmFsc2V9fQ
export const cobaltBars: PixelPatternDefinition = {
  name: "Cobalt bars",
  startAt: 5.47,
  look: {
    gridSize: 69,
    speed: 0.15,
    colors: ["#e8eff6","#afc0d1","#306799","#092136"],
    transparent: false,
    dotSize: [0.07,0.46],
    shape: "glass",
    brightness: 0.8,
    glow: 0.75,
    afterglow: 0.1,
  },
  interaction: {
    hover: false,
    click: true,
    cursorGlow: false,
    ghost: false,
  },
  glsl: /* glsl */ `
// Cobalt bars. Made with Pixel Shader.

  vec3 permute(vec3 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
      -0.577350269189626,
      0.024390243902439
    );
    vec2 i  = floor(v + vec2(dot(v, C.yy)));
    vec2 x0 = v - i + vec2(dot(i, C.xx));
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
      + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 st) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 3; i++) {
      value += amplitude * snoise(st);
      st *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }

  float domainWarp(vec2 st) {
    vec2 q = vec2(
      fbm(st + vec2(0.0, 0.0)),
      fbm(st + vec2(5.2, 1.3))
    );
    vec2 r = vec2(
      fbm(st + 4.0 * q + vec2(1.7, 9.2) + vec2(0.15 * uTime * uSpeed)),
      fbm(st + 4.0 * q + vec2(8.3, 2.8) + vec2(0.126 * uTime * uSpeed))
    );
    return fbm(st + 4.0 * r);
  }


  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + vec2(45.32));
    return fract(p.x * p.y);
  }

  

float vvFrameAspect;
vec2 vvFrame;


float vvBars(vec2 q, float t, vec2 s) {
  float col = floor(q.x * 11.0 + s.x * 20.0) + 40.0;
  float h = hash(vec2(col, 2.3));
  float level = 0.18 + 0.68 * (0.5 + 0.5 * sin(t * (0.9 + h * 2.0) + h * 30.0));
  float y = q.y + 0.5;
  return smoothstep(level, level - 0.03, y) * (0.35 + 0.65 * y / level);
}

float vvMask(vec2 p, vec2 cellID) {
  vec2 o = vec2(uAspect, 1.0) * 0.5;
  vec2 here = p - o;
  vec2 q = here;
  vec2 s = vec2(0.45, 0.55);
  float mt = uTime * uSpeed;
  float t = mt;
  vec2 away = q - uMouse * o;
  q -= away * exp(-dot(away, away) * 16.0) * 0.5 * uPointerIn * uHover;
  q /= 1.3;
  float v = vvBars(q, t, s);
  v = (v - 0.5) * 1.4 + 0.5 - 0.5 * 0.7 * hash(cellID + 40.0) + 0.5 * 0.2;
  v += (1.0 - smoothstep(0.2, 0.5, length(here - uMouse * o))) * 0.3 * uCursorGlow * uPointerIn;
  return clamp(v, 0.0, 1.0);
}

float vvValue(vec2 cellCenter, vec2 cellID) {
  vvFrameAspect = uAspect < 1.0 ? 0.66667 : 3.0;
  vvFrame = vec2((vvFrameAspect - uAspect) * 0.5, 0.0);
  cellID.x += floor(vvFrame.x * uGridSize + 0.25);
  return vvMask(cellCenter, cellID);
}
`,
};

export default cobaltBars;
