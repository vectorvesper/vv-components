/**
 * Lights On — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const VERTEX = /* glsl */ `
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Four sizes of cloudy noise that repeat across the tile. */
export const NOISE = /* glsl */ `
precision highp float;
varying vec2 vNdc;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p, vec2 wrap) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(mod(i, wrap)), hash(mod(i + vec2(1.0, 0.0), wrap)), f.x),
    mix(hash(mod(i + vec2(0.0, 1.0), wrap)), hash(mod(i + 1.0, wrap)), f.x), f.y);
}
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  vec4 a = vec4(0.0);
  float n = 1.0, k = 0.52;
  for (int i = 0; i < 4; i++) {
    a += k * vec4(noise(uv * 4.0 * n, vec2(4.0 * n)), noise(uv * 18.0 * n + 3.0, vec2(18.0 * n)), noise(uv * 44.0 * n, vec2(44.0 * n)), noise(uv * 96.0 * n + 7.0, vec2(96.0 * n)));
    n *= 2.0; k *= 0.5;
  }
  gl_FragColor = a;
}
`;

/** Lays the bricks. Out: how high the surface stands (1 is a centimetre), brick or mortar, pits. */
export const LAY = /* glsl */ `
precision highp float;
varying vec2 vNdc;
uniform sampler2D uNoise;
const vec2 COUNT = vec2(10.0, 30.0);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  vec4 a = textureLod(uNoise, uv, 0.0);
  vec4 b = textureLod(uNoise, uv + 0.37, 0.0);
  vec2 p = uv * COUNT + (vec2(a.y, b.y) - 0.5) * vec2(0.03, 0.1) + (vec2(a.z, b.z) - 0.5) * vec2(0.02, 0.08);
  float row = floor(p.y);
  // Every fifth course is laid end on, as old factory walls are.
  float ends = step(mod(row, 5.0), 0.5);
  float across = COUNT.x * (1.0 + ends);
  p.x = p.x * (1.0 + ends) + mod(row, 2.0) * 0.5;
  vec2 cell = vec2(mod(floor(p.x), across), mod(row, COUNT.y));
  vec2 id = vec2(hash(cell + 3.7), hash(cell * 1.7 + 9.4));
  vec2 tip = vec2(hash(cell + 31.1), hash(cell * 2.3 + 17.9)) - 0.5;
  vec2 size = vec2(ends > 0.5 ? 0.1125 : 0.225, 0.075);
  vec2 at = (fract(p) - 0.5) * size;
  at += (id - 0.5) * vec2(0.004, 0.003) + vec2(0.0, at.x * (id.y - 0.5) * 0.035);
  vec2 past = abs(at) - (size * 0.5 - 0.0046 - 0.0014 * id.x) + 0.005;
  float d = length(max(past, 0.0)) + min(max(past.x, past.y), 0.0) - 0.005;
  d += (a.w - 0.5) * 0.008 + (b.z - 0.5) * 0.005;
  float brick = smoothstep(0.0024, -0.003, d);
  float pits = smoothstep(0.63, 0.76, b.w) * (0.2 + 0.6 * smoothstep(0.45, 0.65, a.y));
  // No two bricks stand out equally or face quite the same way, which is what low light shows.
  float face = 0.95 + (id.x - 0.5) * 0.42 + dot(at, tip * vec2(3.4, 8.0));
  face += (a.z - 0.5) * 0.34 + (b.w - 0.5) * 0.2 + (a.w - 0.5) * 0.14 - pits * 0.34;
  float joint = 0.1 + 0.3 * a.z + 0.14 * b.w;
  gl_FragColor = vec4(mix(joint, face, brick), brick, pits, 1.0);
}
`;

/** Reads the laid bricks twice: once for tone and hollows, once for slope and the shadows each brick throws. */
export const FINISH = /* glsl */ `
precision highp float;
varying vec2 vNdc;
uniform sampler2D uNoise;
uniform sampler2D uLaid;
uniform float uPass;
const float SPAN = 2.25;
float high(vec2 uv) { return textureLod(uLaid, uv, 0.0).x; }
/** How much light gets here from low down on one side. */
float reach(vec2 uv, vec2 way, float here) {
  float open = 1.0;
  for (int i = 1; i < 10; i++) {
    float r = float(i * i) * 0.00016 + 0.0004;
    open = min(open, 1.0 - smoothstep(0.2, 0.8, (high(uv + way * r) - here) * 0.01 / (r * SPAN)));
  }
  return open;
}
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  vec4 a = textureLod(uNoise, uv + 0.13, 0.0);
  vec4 here = textureLod(uLaid, uv, 0.0);
  if (uPass < 0.5) {
    float tone = (0.5 + 1.0 * a.y) * (0.66 + 0.68 * a.w) * (0.86 + 0.28 * a.z) * (1.0 - 0.35 * here.z);
    float near = 0.0;
    for (int i = 0; i < 12; i++) {
      float t = float(i) * 2.4;
      near += high(uv + vec2(cos(t), sin(t)) * (0.0012 + 0.00042 * float(i)));
    }
    float shelter = clamp(1.0 - max(near / 12.0 - here.x, 0.0) * 1.15, 0.0, 1.0);
    gl_FragColor = vec4(clamp(tone * 0.6, 0.0, 1.0), here.y, shelter, reach(uv, vec2(1.0, 0.0), here.x));
  } else {
    vec2 e = 1.0 / vec2(textureSize(uLaid, 0));
    float dx = high(uv + vec2(e.x, 0.0)) - high(uv - vec2(e.x, 0.0));
    float dy = high(uv + vec2(0.0, e.y)) - high(uv - vec2(0.0, e.y));
    vec3 n = normalize(vec3(-vec2(dx, dy) * 0.01 / (2.0 * e.x * SPAN), 1.0));
    gl_FragColor = vec4(n.xy * 0.5 + 0.5, reach(uv, vec2(-1.0, 0.0), here.x), reach(uv, vec2(0.0, 1.0), here.x));
  }
}
`;

/** The far side of the street as a lens focused on the glass would see it. Out: cloud, how lit it is, rooftops, lamps. */
export const STREET = /* glsl */ `
precision highp float;
varying vec2 vNdc;
uniform sampler2D uNoise;
uniform sampler2D uTown;
float cloud(vec2 q, float h) {
  // Clouds lie on a flat ceiling, so they crowd together towards the horizon.
  float away = 1.0 / (max(h, 0.0) + 0.2);
  vec2 p = vec2(q.x * away * 0.075, away * 0.17);
  float wide = textureLod(uNoise, p * vec2(0.8, 1.0) + 0.21, 0.0).x;
  p += (wide - 0.5) * vec2(0.09, 0.03);
  float mid = textureLod(uNoise, p * vec2(0.62, 1.5) + 0.4, 0.0).y;
  float fine = textureLod(uNoise, p * vec2(0.5, 1.3), 0.0).z;
  return smoothstep(0.38, 0.74, wide * 0.55 + mid * 0.4 + fine * 0.13);
}
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  vec2 q = vec2((uv.x - 0.5) * 3.2, uv.y * 1.2 - 0.3);
  float here = cloud(q, q.y);
  float under = cloud(q, q.y - 0.018 - 0.03 * q.y);
  float lit = clamp(0.5 + (here - under) * 1.6, 0.0, 1.0);
  float town = 0.0, weight = 0.0;
  for (int i = 0; i < 40; i++) {
    float r = sqrt((float(i) + 0.5) / 40.0), t = float(i) * 2.39996;
    town += textureLod(uTown, uv + vec2(cos(t), sin(t)) * r * vec2(0.00165, 0.0044), 0.0).r;
    weight += 1.0;
  }
  gl_FragColor = vec4(here, lit, town / weight, textureLod(uTown, uv, 0.0).g);
}
`;

export const FRAGMENT = /* glsl */ `
precision highp float;
precision highp sampler2DArray;
varying vec2 vNdc;

#define MAX 10
uniform sampler2DArray uPics;
uniform sampler2D uLast;
uniform sampler2D uStreet;
uniform sampler2D uFace;
uniform sampler2D uRelief;
uniform sampler2D uThings;
uniform sampler2D uGrain;
/** Two texels a window. First the light that leaves it, then room number, how far the sash is raised, two chances. */
uniform highp sampler2D uCells;
uniform int uCount;
/** The back wall behind each window: centre, then half its size. */
uniform vec4 uBox[MAX];
/** Depth of the room, then the colour of its light. */
uniform vec4 uTint[MAX];
/** Where the lamp hangs, and how far it has swung. */
uniform vec4 uLamp[MAX];
uniform vec2 uPitch;
/** Left end, right end and top of the building, and where the downpipe runs. */
uniform vec4 uEdge;
uniform vec3 uEye;
uniform vec2 uYaw;
uniform vec2 uLens;
uniform float uRise;
uniform vec2 uTexel;
uniform float uPixel;
uniform float uNight;
uniform float uOld;
uniform float uClean;
uniform vec3 uGround;
uniform vec3 uGlow;
/** Two brick tones, the odd burnt one, and the mortar. */
uniform vec3 uTones[4];

const vec2 HALF = vec2(0.85, 1.05);
const float ARCH = 0.13;
const float RECESS = 0.21;
/** The stone courses between floors: how far up from a window's middle, how thick, how far out. */
const vec3 COURSE = vec3(1.4, 0.13, 0.055);
const vec3 WARM = vec3(1.0, 0.56, 0.24);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return textureLod(uGrain, (i + f + 0.5) / 256.0, 0.0).r;
}
vec4 window(vec2 cell, int k) {
  ivec2 at = ivec2(cell) + 4;
  if (at.x < 0 || at.y < 0 || at.x > 15 || at.y > 15) return vec4(0.0);
  return texelFetch(uCells, ivec2(at.x * 2 + k, at.y), 0);
}

/** The street side at dusk: what the glass reflects. */
vec3 dusk(vec3 r, float blur) {
  vec2 q = r.xy / max(r.z, 0.06);
  float h = q.y + 0.15;
  vec4 s = textureLod(uStreet, vec2(q.x / 3.2 + 0.5, clamp((h + 0.3) / 1.2, 0.002, 0.998)), blur);
  // The sun has gone down in one place, so the sky is warm there and cool either side.
  float side = exp(-(q.x - 0.14) * (q.x - 0.14) * 2.1);
  float up = max(h, 0.0);
  vec3 dove = mix(uGround, uGlow, 0.3) * vec3(0.94, 0.9, 1.12);
  vec3 sky = mix(uGround, dove, smoothstep(0.42, 0.1, h) * (0.55 + 0.45 * side));
  sky = mix(sky, uGlow * (0.5 + 0.62 * side), exp(-up * 8.5) * (0.42 + 0.5 * side));
  sky += uGlow * vec3(1.0, 0.86, 0.6) * exp(-up * 24.0) * side * side * 0.34;
  float seen = s.r * smoothstep(0.05, 0.2, h) * smoothstep(0.435, 0.3, h);
  vec3 shade = mix(uGround * 0.82, dove * 0.72, smoothstep(0.3, 0.04, h) * side);
  vec3 fire = uGlow * vec3(1.1, 0.86, 0.82) * (0.34 + 0.72 * side) * mix(0.5, 1.0, smoothstep(0.32, 0.06, h));
  sky = mix(sky, mix(shade, fire, smoothstep(0.42, 0.72, s.g)), seen * 0.62);
  vec3 late = mix(uGround * 0.52, uGround * 0.8 + uGlow * 0.055 * side, exp(-up * 5.0)) * (1.0 - 0.28 * seen);
  sky = mix(sky, late, uNight);
  // The glow does not reach down into the streets.
  sky *= mix(0.3, 1.0, smoothstep(-0.17, 0.03, h));
  // Air lies between the roofs, so far ones take the colour of the sky behind them.
  vec3 near = mix(mix(uGround * 0.34, uGlow * 0.06, 0.5), uGround * 0.09, uNight);
  sky = mix(sky, near, s.b * mix(s.b, 1.0, 0.62));
  return sky + WARM * s.a * mix(0.6, 0.95, uNight);
}

/** The sky behind the building, on the side away from the sunset. */
vec3 behind(vec3 d) {
  float h = d.y / max(-d.z, 0.2);
  vec3 early = mix(mix(uGround, uGlow, 0.2) * vec3(1.0, 0.98, 1.12), uGround * 0.92, smoothstep(-0.05, 0.6, h));
  vec3 late = mix(uGround * 0.86, uGround * 0.4, smoothstep(-0.05, 0.7, h));
  float veil = textureLod(uStreet, vec2(d.x / max(-d.z, 0.2) * 0.2 + 0.3, clamp(0.36 + h * 0.4, 0.3, 0.9)), 3.0).r;
  vec3 sky = mix(early, late, uNight) * (1.0 + 0.3 * (veil - 0.4));
  vec4 s = textureLod(uStreet, vec2(d.x / max(-d.z, 0.2) * 0.3 + 0.86, clamp((h + 0.3) / 1.2, 0.002, 0.998)), 1.6);
  return mix(sky, mix(uGround * 0.3, uGround * 0.12, uNight), s.b * mix(s.b, 1.0, 0.3)) + WARM * s.a * 0.7;
}

vec3 picture(int i, vec2 uv, float lod) {
  uv = clamp(uv, 0.0, 1.0);
  return i == uCount - 1 ? textureLod(uLast, uv, lod).rgb : textureLod(uPics, vec3(uv, float(i)), lod).rgb;
}

/** What light meets on the wall. "from" is how freely it arrives from the left, right and above. */
struct Wall { vec3 albedo; vec3 normal; float hollow; vec3 from; };

Wall brick(vec2 p, vec2 dx, vec2 dy) {
  vec2 uv = p / 2.25;
  dx /= 2.25; dy /= 2.25;
  vec4 face = textureGrad(uFace, uv, dx, dy);
  vec4 relief = textureGrad(uRelief, uv, dx, dy);
  // Each brick has its own colour, worked out here so the pattern never repeats along the wall.
  vec2 c = uv * vec2(10.0, 30.0);
  float row = floor(c.y), ends = step(mod(row, 5.0), 0.5);
  vec2 id = vec2(floor(c.x * (1.0 + ends) + mod(row, 2.0) * 0.5), row);
  float a = hash(id * 0.731 + 3.1), b = hash(id * 1.37 + 8.3), k = hash(id * 0.913 + 21.7);
  vec3 tone = mix(uTones[0], uTones[1], a * a);
  tone = mix(tone, uTones[2], smoothstep(0.78, 0.94, b) * 0.8) * (0.76 + 0.46 * k);
  // Lime bloom and old soot lie across many bricks at once.
  float bloom = smoothstep(0.5, 0.85, noise(p * vec2(1.3, 0.9) + 7.0)) * smoothstep(0.25, 0.7, face.r * noise(p * 9.0) * 1.7);
  tone = mix(tone, uTones[3] * 0.8, bloom * 0.34);
  vec3 mortar = uTones[3] * 0.46;
  Wall w;
  w.albedo = mix(mortar, tone, face.g) * face.r * 1.72;
  // Sand in the clay, only worth working out from close up.
  float close = smoothstep(0.0022, 0.0006, length(dx) * 2.25);
  float sand = close > 0.0 ? noise(p * 410.0) * 0.6 + noise(p * 830.0) * 0.4 - 0.5 : 0.0;
  w.albedo *= 1.0 + sand * 0.75 * close;
  w.albedo = mix(vec3(dot(w.albedo, vec3(0.3, 0.59, 0.11))), w.albedo, 0.76);
  vec2 slope = relief.xy * 2.0 - 1.0 + (close > 0.0 ? (vec2(noise(p * 520.0 + 9.0), noise(p * 520.0 + 77.0)) - 0.5) * 0.4 * close : vec2(0.0));
  w.normal = vec3(slope, sqrt(max(1.0 - dot(slope, slope), 0.05)));
  w.hollow = face.b;
  w.from = vec3(relief.z, face.a, relief.w);
  return w;
}

/** The open sky overhead, and the last of the glow across the street. */
vec3 daylight(vec3 n, float above, float left) {
  vec3 up = mix(uGround * 5.4 + 0.075, uGround * 3.1 + 0.022, uNight);
  float gone = 1.0 - uNight;
  vec3 low = uGlow * (1.5 * gone * gone + 0.045);
  float top = max(dot(n, vec3(0.0, 0.8, 0.6)), 0.0);
  return up * ((top + 1.9 * max(n.y, 0.0)) * above + 0.1 + 0.24 * abs(n.x)) + low * max(dot(n, vec3(-0.83, 0.2, 0.52)), 0.0) * left;
}

/** Light from the four windows nearest this point, low across the face of the wall. */
vec3 lamplight(vec2 at, vec3 n, vec3 from, float hollow) {
  vec3 sum = vec3(0.0);
  vec2 base = floor(at / uPitch);
  for (int i = 0; i < 4; i++) {
    vec2 cell = base + vec2(i & 1, i >> 1);
    vec4 lit = window(cell, 0);
    if (lit.a <= 0.0) continue;
    vec2 q = at - cell * uPitch;
    vec2 in0 = clamp(q, -HALF, HALF);
    in0.y = min(in0.y, HALF.y - ARCH * in0.x * in0.x / (HALF.x * HALF.x));
    vec2 away = in0 - q;
    float far = length(away);
    vec2 way = away / max(far, 1e-3);
    float slant = max(dot(n, normalize(vec3(way, 0.34 + 0.5 * far))), 0.0);
    vec2 share = way * way;
    float open = share.x * (way.x < 0.0 ? from.x : from.y) + share.y * (way.y > 0.0 ? from.z : hollow);
    open = far < 0.004 ? hollow : mix(open, 1.0, clamp(far * 0.35, 0.0, 0.5));
    // The sill stands in the way of whatever is just below it.
    float under = q.y < -HALF.y - 0.1 ? mix(1.0, smoothstep(0.02, 0.7, -HALF.y - 0.1 - q.y), smoothstep(HALF.x + 0.35, HALF.x, abs(q.x))) : 1.0;
    float fall = 1.0 / (1.0 + far * far * 15.0) + 0.04 / (1.0 + far * far * 0.6);
    sum += lit.rgb * slant * open * under * fall * 3.9;
  }
  return sum;
}

float opening(vec2 p) {
  float top = HALF.y - ARCH * p.x * p.x / (HALF.x * HALF.x) - p.y;
  return min(min(HALF.x - abs(p.x), p.y + HALF.y), top);
}

/** A room behind the glass, found by following the ray to the wall it meets. */
vec3 inside(vec3 o, vec3 d, int room, vec4 more, float light, float px) {
  vec4 box, tint, lamp;
  if (room >= 0) { box = uBox[room]; tint = uTint[room]; lamp = uLamp[room]; }
  else {
    box = vec4(0.0, 0.1, 1.5 + more.z, 1.4);
    tint = vec4(1.6 + 1.6 * more.w, mix(vec3(1.05, 0.66, 0.34), vec3(1.02, 0.84, 0.6), more.z));
    lamp = vec4(more.z * 0.7 - 0.35, 0.86, -0.8 - 0.6 * more.w, 0.0);
  }
  vec3 from = vec3(o.xy - box.xy, o.z);
  vec2 way = vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0);
  vec3 far = vec3(way * box.zw, -tint.x);
  vec3 t = (far - from) / vec3(way * max(abs(d.xy), 1e-5), d.z);
  float hit = min(t.x, min(t.y, t.z));
  vec3 at = from + d * hit;
  vec2 uv = at.xy / (2.0 * box.zw) + 0.5;
  float deep = clamp(-at.z / tint.x, 0.0, 1.0);
  vec3 glow = mix(WARM * 0.5, tint.yzw, smoothstep(0.1, 0.9, light));
  vec3 bulb = lamp.xyz - vec3(box.xy, 0.0) + vec3(lamp.w * (box.w + box.y - lamp.y), 0.0, 0.0);
  vec3 to = bulb - at;
  float pool = 1.0 / (0.16 + dot(to, to) * 1.7);
  vec3 col;
  if (room >= 0 && hit == t.z) {
    float texel = room == uCount - 1 ? uTexel.x : 1024.0;
    col = picture(room, uv, log2(max(hit * uPixel * texel / (2.0 * box.w), 1.0)) - 0.4);
    // The corners fall away from the lamp, and the wall under it is a little brighter.
    vec2 c = abs(uv - 0.5) * 2.0;
    float corner = 1.0 - 0.42 * smoothstep(0.62, 1.0, max(c.x, c.y));
    col *= mix(glow * corner * (0.86 + 0.13 * pool), vec3(1.0), uClean);
  } else {
    // Walls and ceiling are plaster that has taken some colour from the picture beside them.
    vec3 n = hit == t.z ? vec3(0.0, 0.0, 1.0) : hit == t.y ? vec3(0.0, -way.y, 0.0) : vec3(-way.x, 0.0, 0.0);
    vec3 paint = vec3(0.5, 0.46, 0.41);
    if (room >= 0) {
      vec2 edge = hit == t.y ? vec2(uv.x, 0.5 + 0.42 * way.y) : vec2(0.5 + 0.45 * way.x, uv.y);
      vec3 beside = picture(room, edge, 7.2);
      paint = paint * (0.1 + 0.8 * dot(beside, vec3(0.33))) + beside * 0.7;
    }
    bool ceiling = hit == t.y && d.y > 0.0;
    float facing = max(dot(n, normalize(to)), 0.0);
    col = paint * glow * (0.13 + (ceiling ? 0.3 : 0.42 * facing) * pool);
    col *= 1.0 - 0.45 * exp(-min(abs(hit - t.z), min(abs(hit - t.x) + 9.0 * step(abs(hit - t.x), 0.0), 1.0)) * 7.0);
    if (hit == t.y && d.y < 0.0) col *= 0.5;
    if (room < 0) col *= vec3(3.5, 3.0, 2.5);
  }
  // The lamp hangs between the glass and the picture.
  float tl = (lamp.z - o.z) / d.z;
  if (tl > 0.0 && tl < hit && light > 0.0) {
    vec2 v = o.xy + d.xy * tl - lamp.xy;
    float hang = box.y + box.w - lamp.y;
    v.x -= lamp.w * (hang - v.y);
    float e = px * 1.3 * tl / max((-RECESS - o.z) / d.z, 0.1);
    float tall = clamp(v.y / 0.13, 0.0, 1.0);
    float wide = mix(0.17, 0.036, pow(tall, 0.62));
    float cord = smoothstep(e, -e, abs(v.x) - 0.0045) * step(0.12, v.y);
    float shade = smoothstep(e, -e, max(abs(v.x) - wide, max(-v.y, v.y - 0.13)));
    float tip = max(d.y / -d.z, 0.0) * 0.17;
    float mouth = tip > 0.002 ? smoothstep(1.0 + e / tip, 1.0 - e / tip, length(vec2(v.x / 0.17, v.y / tip))) : 0.0;
    vec3 enamel = vec3(0.012, 0.018, 0.018) + 0.03 * glow * light * pow(clamp(abs(v.x) / max(wide, 0.01), 0.0, 1.0), 6.0);
    col = mix(col, enamel / max(light, 0.2), max(cord, shade));
    col = mix(col, glow * (0.95 + 1.5 * exp(-dot(v, v) * 320.0)), mouth);
    col += glow * 0.02 / (0.02 + dot(v, v)) * smoothstep(0.3, 0.9, light) * (1.0 - uClean) * 0.2 * smoothstep(0.05, -0.03, v.y);
  }
  // The board inside the window, which the things stand on.
  float tb = (-HALF.y + 0.045 - o.y) / min(d.y, -1e-5);
  vec3 b = o + d * tb;
  if (d.y < 0.0 && b.z < -RECESS && b.z > -RECESS - 0.27 && tb < hit + 0.01) {
    float worn = 0.8 + 0.3 * noise(vec2(b.x * 3.0, b.z * 60.0));
    col = vec3(0.3, 0.25, 0.19) * worn * glow * (0.5 + 0.7 * smoothstep(-RECESS, -RECESS - 0.27, b.z)) * (1.0 - 0.6 * smoothstep(0.02, 0.0, b.z + RECESS + 0.27));
  }
  return col * (0.012 + light);
}

/** Jars, plants, books and candles on the inside of the sill, dark against the room and bright at their edges. */
vec3 things(vec3 view, vec3 o, vec3 d, int room, vec4 more, vec4 lit, float px) {
  vec2 b = o.xy + d.xy * ((-RECESS - 0.12 - o.z) / d.z);
  vec2 uv = vec2(b.x / (HALF.x * 2.0) + 0.5, (b.y + HALF.y - 0.045) / 0.85);
  if (uv.y < 0.0 || uv.y > 1.5 || uv.x < 0.0 || uv.x > 1.0) return view;
  int kind = room >= 0 ? room % 5 : int(more.w * 6.0);
  if (kind > 4) return view;
  // They stand at either side, clear of the middle of the picture.
  uv = vec2(uv.x < 0.5 ? uv.x / 1.55 : 1.0 - (1.0 - uv.x) / 1.55, uv.y / 1.55);
  vec2 at = (vec2(float(kind % 2), float(kind / 2)) + clamp(uv, 0.002, 0.998)) / vec2(2.0, 3.0);
  vec4 s = textureLod(uThings, vec2(at.x, at.y), log2(max(px * 388.0, 1.0)) + 1.0);
  if (s.r < 0.004) return view;
  float nx = clamp(s.g / s.r * 2.0 - 1.0, -1.0, 1.0), thin = s.b / s.r;
  float green = step(0.36, thin) * step(thin, 0.62);
  vec3 body = mix(vec3(0.2, 0.15, 0.12), vec3(0.05, 0.085, 0.035), green);
  vec3 c = body * daylight(normalize(vec3(nx, 0.25, 0.8)), 0.6, 0.6) * 0.3;
  // The room is behind them, so its light creeps round the sides.
  c += body * lit.rgb * (green > 0.5 ? 0.12 + 1.3 * max(nx, 0.0) : 0.07 + 1.5 * pow(abs(nx), 4.0));
  vec3 through = view * mix(vec3(0.16, 0.24, 0.05), vec3(0.62, 0.78, 0.7), step(0.62, thin)) * (1.0 - 0.75 * pow(abs(nx), 3.0));
  c += through * smoothstep(0.1, 0.9, thin);
  // The camera goes in over them, and the last picture is left clear.
  return mix(view, c, s.r * (1.0 - (room == uCount - 1 ? uClean : 0.0)));
}

/** Curtains or a blind, for the windows nobody is showing us round. */
vec3 cloth(vec3 view, vec3 o, vec3 d, vec4 more, vec4 lit, float px) {
  vec2 b = o.xy + d.xy * ((-RECESS - 0.07 - o.z) / d.z);
  vec3 weave = vec3(0.78, 0.6, 0.4);
  vec3 back = lit.rgb * (0.2 + 0.75 * exp(-dot(b - vec2(0.1, 0.25), b - vec2(0.1, 0.25)) * 0.9)) + 0.03 * uGround;
  vec3 hung = view;
  if (more.z < 0.5) {
    float half0 = mix(0.08, 0.6, fract(more.w * 7.0)) + 0.05 * noise(vec2(b.y * 1.4, more.w * 90.0)) + 0.06 * smoothstep(0.2, -1.0, b.y);
    float x = abs(b.x + 0.08 * more.z);
    float fold = noise(vec2(b.x * 17.0 + 0.7 * noise(vec2(b.x * 3.0, b.y * 0.8)), b.y * 0.35 + more.w * 40.0));
    fold = fold * 0.7 + 0.3 * noise(vec2(b.x * 41.0, b.y * 0.4));
    hung = mix(view, weave * back * (0.28 + 1.15 * fold), smoothstep(-px, px, x - half0));
  } else if (more.z < 0.78) {
    float hem = HALF.y - 2.1 * (0.2 + 0.5 * more.w);
    float roll = 0.86 + 0.14 * noise(vec2(b.x * 5.0, b.y * 26.0));
    float bar = smoothstep(0.022, 0.016, abs(b.y - hem - 0.02));
    hung = mix(view, weave * vec3(1.0, 0.92, 0.8) * back * roll * (1.0 - 0.7 * bar), smoothstep(-px, px, b.y - hem));
  }
  return hung;
}

/** Weathered sandstone, in window light and in what is left of the day. */
vec3 stone(vec2 s, vec3 n, float above, vec3 lamps) {
  float grit = 0.72 + 0.3 * noise(s * 66.0) + 0.22 * noise(s * vec2(5.0, 9.0) + 4.0) - 0.2 * noise(s * 17.0);
  return vec3(0.31, 0.275, 0.225) * grit * (daylight(n, above, 1.0) + lamps);
}

vec3 wall(vec2 at, vec2 p, vec2 dPdx, vec2 dPdy) {
  float rise = p.y - (HALF.y - ARCH * p.x * p.x / (HALF.x * HALF.x));
  bool arch = rise > 0.0 && rise < 0.235 && abs(p.x) < HALF.x + 0.02;
  Wall w = brick(arch ? vec2(rise, at.x + 0.03) : at, arch ? dPdx.yx : dPdx, arch ? dPdy.yx : dPdy);
  if (arch) { w.normal.xy = w.normal.yx; w.from = vec3(w.hollow, w.from.z, w.from.y); }
  // Rain has carried soot down from every ledge.
  float soot = noise(at * vec2(0.9, 0.5)) * 0.55 + noise(at * vec2(3.1, 0.7) + 5.0) * 0.45;
  float ledge = mod(at.y - COURSE.x, uPitch.y);
  float below = uPitch.y - ledge;
  float drip = exp(-below * 2.6) * noise(vec2(at.x * 7.0, at.y * 0.35));
  float sill = smoothstep(HALF.x + 0.14, HALF.x - 0.05, abs(p.x)) * step(p.y, -HALF.y);
  drip = max(drip, sill * exp((p.y + HALF.y) * 1.7) * (0.25 + 0.75 * noise(vec2(at.x * 15.0, at.y * 0.6))));
  vec3 albedo = w.albedo * mix(1.16, 0.7, soot) * (1.0 - 0.5 * drip);
  float above = w.from.z * w.hollow;
  // Ledges keep the sky off the bricks just under them.
  above *= 1.0 - 0.7 * exp(-below * 7.0);
  above *= 1.0 - 0.75 * sill * step(p.y, -HALF.y - 0.1) * exp((p.y + HALF.y + 0.12) * 7.0);
  float pipe = at.x - uEdge.w;
  float shade = 1.0 - 0.6 * smoothstep(0.17, 0.03, abs(pipe - 0.05));
  return albedo * (daylight(w.normal, above * shade, w.from.x * w.hollow * shade) + lamplight(at, w.normal, w.from, w.hollow) * shade);
}

vec3 trace(vec3 d, vec2 dPdx, vec2 dPdy) {
  float t0 = -uEye.z / d.z;
  vec2 at = uEye.xy + d.xy * t0;
  float px = t0 * uPixel / -d.z;

  // The stone courses and the coping stand out from the wall, so they are met first.
  vec2 front = uEye.xy + d.xy * (COURSE.z - uEye.z) / d.z;
  float yf = mod(front.y - COURSE.x, uPitch.y), yw = mod(at.y - COURSE.x, uPitch.y);
  float cap = uEdge.z - 0.13;
  bool top = front.y > cap;
  float cover = top ? uEdge.z - front.y : min(yf, COURSE.y - yf);
  float ends = min(front.x - uEdge.x, uEdge.y - front.x) + 0.05;
  cover = clamp(min(cover, ends) / px + 0.5, 0.0, 1.0);
  float shelf = clamp(max(min(yw, COURSE.y - yw), at.y - cap) / px + 0.5, 0.0, 1.0);

  vec2 cell = floor(at / uPitch + 0.5);
  vec2 p = at - cell * uPitch;
  vec3 o = vec3(uEye.xy - cell * uPitch, uEye.z);
  vec4 lit = window(cell, 0), more = window(cell, 1);
  int room = int(more.x + 0.5) - 1;
  float light = lit.a, raised = more.y;

  float solid = clamp(min(min(at.x - uEdge.x, uEdge.y - at.x), uEdge.z - 0.05 - at.y) / px + 0.5, 0.0, 1.0);
  // There are no windows above the top floor.
  float real = step(cell.y * uPitch.y, uEdge.z - 1.0);
  float open = clamp(opening(p) / px + 0.5, 0.0, 1.0) * solid * real;
  vec3 col = vec3(0.0);

  if (open < 1.0 && solid > 0.0) {
    col = wall(at, p, dPdx, dPdy);
    vec3 way = vec3(0.0, d.y > 0.0 ? -1.0 : 1.0, 0.0);
    if (shelf > 0.0) col = mix(col, stone(vec2(at.x, 0.3), way, max(way.y, 0.0), way.y < 0.0 ? lamplight(at - vec2(0.0, 0.08), way, vec3(1.0), 1.0) * 0.35 : vec3(0.0)), shelf);
  }

  if (open > 0.0) {
    // The frame sits back in the wall, so the ray may meet the side of the opening first.
    float t1 = (-RECESS - uEye.z) / d.z;
    vec2 q = o.xy + d.xy * t1;
    float back = clamp(opening(q) / px + 0.5, 0.0, 1.0);
    vec3 deep = vec3(0.0);
    if (back < 1.0) {
      float tx = (sign(d.x) * HALF.x - o.x) / (abs(d.x) < 1e-5 ? 1e-5 : d.x);
      float bottom = (-HALF.y - o.y) / min(d.y, -1e-5);
      float crown = (HALF.y - ARCH * q.x * q.x / (HALF.x * HALF.x) - o.y) / max(d.y, 1e-5);
      bool foot = d.y < 0.0 && bottom < tx && q.y < -HALF.y;
      bool head = d.y > 0.0 && crown < tx;
      vec3 h = o + d * (foot ? bottom : head ? crown : tx);
      float in01 = clamp(-h.z / RECESS, 0.0, 1.0);
      vec3 n = foot ? vec3(0.0, 1.0, 0.0) : head ? vec3(0.0, -1.0, 0.0) : vec3(-sign(d.x), 0.0, 0.0);
      // Light comes through the panes, so the bars leave soft stripes that widen as they travel.
      float run = foot ? h.x / (HALF.x * 2.0 / 3.0) : h.y / (HALF.y * 2.0 / 5.0);
      float stripe = abs(fract(run) - 0.5);
      float soft = 0.05 + 0.4 * (1.0 - in01);
      float bars = 1.0 - 0.6 * smoothstep(soft, 0.0, stripe) * (0.35 + 0.65 * in01);
      vec3 near = lit.rgb * bars * (0.34 + 1.5 * in01 * in01);
      if (foot) deep = stone(h.xz + cell, n, 1.0 - 0.75 * in01, near * 1.5);
      else {
        Wall w = brick(head ? vec2(h.z, h.x + cell.x * uPitch.x) : vec2(h.z, h.y + cell.y * uPitch.y), dPdx.yx * 0.7, dPdy.yx * 0.7);
        float rough = 0.55 + 0.9 * max(-w.normal.x, 0.0) + 0.45 * w.hollow * w.from.x;
        deep = w.albedo * (daylight(n + 0.4 * w.normal.zyx, w.hollow * (1.0 - 0.7 * in01), w.hollow * (1.0 - 0.5 * in01)) * 0.8 + near * rough);
      }
    }
    if (back > 0.0) {
      // Three panes across and five down in a steel sash, which slides up when it opens.
      vec2 g = q; g.y -= raised * 2.25;
      float sash = step(-HALF.y, g.y);
      vec2 pane = vec2(HALF.x * 2.0 / 3.0, HALF.y * 2.0 / 5.0);
      vec2 id = floor(g / pane + 0.5);
      vec2 s = g - id * pane, f = abs(s);
      const float BAR = 0.0145;
      vec2 gap = pane * 0.5 - f - BAR;
      float edge = min(gap.x, gap.y);
      float rail = min(min(HALF.x - abs(g.x), opening(q)) - 0.045, g.y + HALF.y - 0.07);
      float clear = mix(1.0, clamp(min(edge, rail) / px + 0.5, 0.0, 1.0), sash);

      vec3 view = vec3(0.0);
      if (clear > 0.0) {
        // Old panes were blown, not floated: each sits at its own angle and none is flat.
        vec2 seat = vec2(hash(id + cell * 7.0 + 0.3), hash(id + cell * 3.0 + 9.0)) - 0.5;
        vec2 swim = vec2(noise(g * vec2(7.0, 4.6) + cell * 9.0 + id * 3.7), noise(g * vec2(6.2, 5.2) + 40.0 + id * 5.1)) - 0.5;
        swim += 0.3 * (vec2(noise(g * vec2(23.0, 8.0) + 11.0 + id * 2.3), noise(g * vec2(19.0, 12.0) + 70.0)) - 0.5);
        vec2 lean = seat * 0.042 * min(length(id), 1.0) * uOld + swim * mix(0.014, 0.02, uOld);
        vec3 bent = normalize(d + vec3(lean * 0.2 * sash * (1.0 - uClean), 0.0));
        view = inside(o + d * t1 - bent * t1, bent, room, more, light, px);
        if (room < 0) view = cloth(view, o, d, more, lit, px);
        view = things(view, o, bent, room, more, lit, px);
        vec3 r = reflect(d, normalize(vec3(lean, 1.0)));
        float fresnel = pow(1.0 - clamp(-d.z, 0.0, 1.0), 4.0);
        float on = smoothstep(0.0, 0.8, light * (room < 0 ? 1.6 : 1.0));
        float mirror = mix(1.0, 0.1 + 0.7 * fresnel, on) * sash * (1.0 - uClean);
        // Dust gathers where the putty meets the glass and catches a little light.
        float dust = exp(-max(min(edge, rail), 0.0) * 34.0) * (0.4 + 0.6 * noise(g * 40.0)) * uOld * sash * (1.0 - uClean);
        view = view * (1.0 - 0.3 * dust) + dusk(r, mix(0.0, 1.0, smoothstep(0.002, 0.012, px))) * mirror;
        view += daylight(vec3(0.0, 0.3, 0.9), 1.0, 1.0) * dust * 0.035;
      }
      // Each bar is rounded, so it takes the sky along its top and the glow along its left.
      vec2 turn = vec2(gap.x < gap.y ? -sign(s.x) * clamp((gap.x + BAR) / BAR, 0.0, 1.0) : 0.0, gap.y <= gap.x ? -sign(s.y) * clamp((gap.y + BAR) / BAR, 0.0, 1.0) : 0.0);
      turn = rail < edge ? vec2(0.0, 0.2) : turn * vec2(1.0, 1.0);
      vec3 steel = vec3(0.035, 0.042, 0.042) * (daylight(normalize(vec3(-turn, 0.75)), 1.0, 1.0) * 0.8 + lit.rgb * 0.25);
      steel += lit.rgb * 0.05 * smoothstep(px * 1.6, 0.0, abs(min(edge, rail)));
      deep = mix(deep, mix(steel, view, clear), back);
    }
    col = mix(col, deep, open);
  }

  if (solid < 1.0) {
    vec3 sky = behind(d);
    // Chimney stacks, set back on the roof.
    vec2 c = uEye.xy + d.xy * (-1.7 - uEye.z) / d.z;
    float slot = (c.x - uEdge.x) / 5.1, k = floor(slot);
    vec2 m = vec2((fract(slot) - 0.36) * 5.1, c.y - uEdge.z);
    float row = abs(abs(abs(m.x) - 0.26) - 0.13);
    float pot = min(min(0.075 - 0.05 * clamp(m.y - 0.9, 0.0, 0.4) - row, 1.2 - m.y), m.y);
    float stack = max(min(0.52 - abs(m.x), 0.92 - m.y), min(min(0.58 - abs(m.x), 0.96 - m.y), m.y - 0.8));
    float there = clamp(max(stack, pot) / (px * 1.15) + 0.5, 0.0, 1.0) * step(uEdge.x, c.x) * step(c.x, uEdge.y);
    vec3 clay = uTones[0] * 0.42 * daylight(vec3(m.x > 0.3 ? 0.2 : -0.3, 0.1, 0.8), 1.0, 1.0) * (0.8 + 0.4 * noise(c * vec2(4.0, 13.0)));
    sky = mix(sky, clay, there);
    col = mix(sky, col, solid);
  }

  // The front of a course, with a worn top edge that catches the sky.
  if (cover > 0.0) {
    float lift = top ? uEdge.z - front.y : COURSE.y - yf;
    vec3 n = normalize(vec3(0.0, smoothstep(0.022, 0.0, lift) * 1.2, 1.0));
    float joint = smoothstep(0.004 + px, 0.002, abs(fract(front.x / 0.94) - 0.5) * 0.94);
    vec3 c = stone(front, n, 1.0, lamplight(front, n, vec3(1.0), 1.0)) * (1.0 - 0.45 * joint) * (0.72 + 0.28 * smoothstep(0.0, 0.05, top ? 1.0 : yf));
    col = mix(col, c, cover);
  }

  // The stone sill stands out from the wall.
  vec3 lo = vec3(-HALF.x - 0.1, -HALF.y - 0.12, 0.0), hi = vec3(HALF.x + 0.1, -HALF.y, 0.15);
  vec3 inv = 1.0 / (d + step(abs(d), vec3(1e-6)) * 1e-6);
  vec3 a = (lo - o) * inv, b = (hi - o) * inv;
  vec3 mn = min(a, b), mx = max(a, b);
  float enter = max(mn.x, max(mn.y, mn.z)), leave = min(mx.x, min(mx.y, mx.z));
  if (leave > enter && enter > 0.0 && real > 0.5) {
    vec3 h = o + d * enter;
    bool ledge = enter == mn.y;
    if (enter != mn.z) {
      vec3 n = ledge ? vec3(0.0, -sign(d.y), 0.0) : vec3(-sign(d.x), 0.0, 0.0);
      float run = abs(fract(h.x / (HALF.x * 2.0 / 3.0)) - 0.5);
      vec3 warm = lit.rgb * smoothstep(HALF.x + 0.1, HALF.x - 0.12, abs(h.x)) * (1.0 - 0.3 * smoothstep(0.45, 0.0, run));
      vec3 lamps = ledge && n.y > 0.0 ? warm * mix(1.7, 0.75, clamp(h.z / 0.15, 0.0, 1.0)) : lit.rgb * 0.02;
      col = mix(col, stone((ledge ? h.xz : h.zy) + cell * 3.0, n, n.y < -0.5 ? 0.0 : 1.0, lamps), solid);
    }
  }
  vec2 f = o.xy + d.xy * (hi.z - o.z) / d.z;
  float plate = clamp(min(hi.x - abs(f.x), min(f.y - lo.y, hi.y - f.y)) / px + 0.5, 0.0, 1.0) * real * solid;
  if (plate > 0.0) {
    vec3 n = normalize(vec3(0.0, smoothstep(0.02, 0.0, hi.y - f.y) * 1.3, 1.0));
    vec3 warm = lit.rgb * smoothstep(HALF.x + 0.1, HALF.x - 0.12, abs(f.x));
    // A groove under the lip throws the rain clear.
    vec3 c = stone(f + cell * 3.0, n, 1.0, warm * (0.03 + 1.1 * n.y)) * (0.8 + 0.2 * smoothstep(0.0, 0.03, f.y - lo.y));
    col = mix(col, c, plate);
  }

  // A cast-iron downpipe.
  float ex = uEye.x - uEdge.w, ez = uEye.z - 0.085;
  float qa = dot(d.xz, d.xz), qb = ex * d.x + ez * d.z, qc = ex * ex + ez * ez - 0.0030;
  float disc = qb * qb - qa * qc;
  float miss = abs(ex * d.z - ez * d.x) / sqrt(qa);
  float pipe = clamp((0.0548 - miss) / px + 0.5, 0.0, 1.0);
  if (pipe > 0.0 && solid > 0.0) {
    float tp = (-qb - sqrt(max(disc, 0.0))) / qa;
    vec3 h = uEye + d * tp;
    if (h.y < uEdge.z - 0.5) {
      vec3 n = normalize(vec3(h.x - uEdge.w, 0.0, h.z - 0.085));
      float collar = smoothstep(0.05, 0.045, abs(mod(h.y, 1.65) - 0.4));
      vec3 iron = mix(vec3(0.05, 0.058, 0.055), vec3(0.09, 0.06, 0.04), smoothstep(0.5, 0.8, noise(h.xy * vec2(16.0, 3.0))));
      vec3 c = iron * (daylight(n, 1.0, 1.0) + lamplight(vec2(uEdge.w, h.y), n, vec3(1.0), 1.0) * 1.4) * (1.0 + 0.5 * collar);
      col = mix(col, c, pipe);
    }
  }
  return col;
}

void main() {
  vec3 local = normalize(vec3(vNdc * uLens, -1.0) + vec3(0.0, uRise, 0.0));
  vec3 d = vec3(local.x * uYaw.y - local.z * uYaw.x, local.y, local.z * uYaw.y + local.x * uYaw.x);
  d.z = min(d.z, -1e-4);
  // The wall is one plane, so its derivatives hold for every pixel.
  vec2 at = uEye.xy - d.xy * uEye.z / d.z;
  vec3 col = trace(d, dFdx(at), dFdy(at));
  // Bright things roll off as they do on film. The last picture is left exactly as it was given.
  vec3 over = max(col - 0.66, 0.0);
  col = mix(min(col, vec3(0.66)) + over / (1.0 + 1.9 * over), col, uClean);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (grain - 0.5) / 255.0;
}
`;
