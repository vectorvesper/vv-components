/**
 * Mercury — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
/**
 * The metal is kept as one soft field over the page: every drop adds a smooth
 * hill to it, and where the sum passes 1 there is metal. Hills that touch run
 * together the way drops do. The picture then reads its height from the field.
 */
const A = "2.5";
/** Kept to a power, so where a small drop sits in a big one the big one decides the height. */
const BULK = "float bulk(float d) { float b = min(d, 0.05) * 200.0; return b * b * sqrt(b); }\n/* The far skirts of a big drop have no say in how high a small one stands. */\nfloat near(float f) { return smoothstep(0.05, 0.6, f); }";
const UNBULK = "float deepOf(vec4 f) { return pow(max(f.y / max(f.x, 1e-9), 1e-12), 0.4) / 200.0; }";

/** Reads a texture through a smooth curve: straight blends between dots show up at once on polished metal. */
const FINE = /* glsl */ `
vec4 curve(float v) {
  vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
  vec4 s = n * n * n;
  float x = s.x;
  float y = s.y - 4.0 * s.x;
  float z = s.z - 4.0 * s.y + 6.0 * s.x;
  return vec4(x, y, z, 6.0 - x - y - z) / 6.0;
}
vec4 fine(sampler2D from, vec2 at, vec2 size) {
  vec2 uv = at - 0.5;
  vec2 k = fract(uv);
  uv -= k;
  vec4 x = curve(k.x);
  vec4 y = curve(k.y);
  vec4 s = vec4(x.xz + x.yw, y.xz + y.yw);
  vec4 o = (uv.xxyy + vec2(-0.5, 1.5).xyxy + vec4(x.yw, y.yw) / s) / size.xxyy;
  float sx = s.x / (s.x + s.y);
  float sy = s.z / (s.z + s.w);
  return mix(
    mix(textureLod(from, o.yw, 0.0), textureLod(from, o.xw, 0.0), sx),
    mix(textureLod(from, o.yz, 0.0), textureLod(from, o.xz, 0.0), sx), sy);
}
`;

/** Drops: soft discs, pulled out of round by how they move. */
export const DROP_VERTEX = /* glsl */ `
precision highp float;
attribute vec4 aAt;
attribute vec3 aShape;
uniform vec4 uField;
varying vec2 vD;
varying vec3 vShape;
varying vec2 vOwn;
void main() {
  vShape = aShape;
  vOwn = aAt.zw;
  float cross_ = aShape.x * aShape.y - aShape.z * aShape.z;
  // Wide pools fill much of the screen, so they are cut off closer in.
  vec2 reach = (aAt.z > 0.02 ? 1.7 : 2.15) * sqrt(max(aShape.yx / max(cross_, 1e-9), 0.0));
  vD = position.xy * reach;
  // A drop that has gone is folded away to nothing.
  gl_Position = aAt.z > 0.0 ? vec4((aAt.xy + vD - uField.xy) / uField.zw, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
}
`;

export const DROP_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vD;
varying vec3 vShape;
varying vec2 vOwn;
${BULK}
void main() {
  vec2 half_ = vec2(vShape.x * vD.x + vShape.z * vD.y, vShape.z * vD.x + vShape.y * vD.y);
  float g = ${A} * (1.0 - dot(half_, vD)) - vOwn.y;
  float f = exp(min(g, 9.0));
  gl_FragColor = f * vec4(1.0, bulk(vOwn.x) * near(f), -2.0 * ${A} * half_);
}
`;

/** The big drops, each on its way to becoming a logo. */
export const MARK_VERTEX = /* glsl */ `
precision highp float;
attribute vec4 aAt;
attribute vec3 aShape;
attribute vec4 aSite;
attribute vec4 aCell;
uniform vec4 uField;
varying vec2 vP;
varying vec4 vAt;
varying vec3 vShape;
varying vec4 vSite;
varying vec4 vCell;
void main() {
  vAt = aAt;
  vShape = aShape;
  vSite = aSite;
  vCell = aCell;
  float cross_ = aShape.x * aShape.y - aShape.z * aShape.z;
  vec2 reach = 2.15 * sqrt(max(aShape.yx / max(cross_, 1e-9), 0.0));
  vec2 lo = aAt.xy - reach;
  vec2 hi = aAt.xy + reach;
  if (aSite.w > 0.0) {
    vec2 room = 0.5 * uCellSize / aCell.z * aSite.z;
    lo = min(lo, aSite.xy - room);
    hi = max(hi, aSite.xy + room);
  }
  vP = mix(lo, hi, position.xy * 0.5 + 0.5);
  gl_Position = vec4((vP - uField.xy) / uField.zw, 0.0, 1.0);
}
`.replace("uniform vec4 uField;", "uniform vec4 uField;\nuniform vec2 uCellSize;");

export const MARK_FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uSheet;
uniform vec2 uSheetSize;
uniform vec2 uCellSize;
uniform float uDeep;
varying vec2 vP;
varying vec4 vAt;
varying vec3 vShape;
varying vec4 vSite;
varying vec4 vCell;

${BULK}
${FINE}
float hold(float x, float most) { return x > 0.0 ? most * (1.0 - exp(-x / most)) : x; }

/** The puddle over the logo, and the logo itself, at a place in dots from the middle of its cell. */
vec2 marks(vec2 d, float wide) {
  vec2 at = clamp(d + uCellSize * 0.5, vec2(2.0), uCellSize - 2.0);
  float past = length(d + uCellSize * 0.5 - at) / vCell.z;
  vec3 m = fine(uSheet, vCell.xy + at, uSheetSize).rgb;
  float k = vSite.z;
  float puddle = hold((wide - m.b - past) * k * 26.0, 2.6);
  float mark = hold(-(m.r + past) * k * 90.0 + ${A} * m.g * k * k / uDeep, 7.0);
  return vec2(puddle, mark);
}

void main() {
  vec2 d = vP - vAt.xy;
  vec2 half_ = vec2(vShape.x * d.x + vShape.z * d.y, vShape.z * d.x + vShape.y * d.y);
  float g = ${A} * (1.0 - dot(half_, d));
  vec2 slope = -2.0 * ${A} * half_;
  float deep = vAt.z;
  float m = vSite.w;
  if (m > 0.0) {
    float spread = smoothstep(0.0, 0.5, m);
    float set = smoothstep(0.42, 1.0, m);
    float wide = 0.15 * (1.0 - smoothstep(0.18, 0.86, m));
    float dots = vCell.z / vSite.z;
    vec2 q = (vP - vSite.xy) * dots;
    vec2 e = vec2(1.0, 0.0);
    // Clear of the logo and of its puddle there is nothing to work out.
    vec2 rough = clamp(q + uCellSize * 0.5, vec2(2.0), uCellSize - 2.0);
    if (g < -6.0 && textureLod(uSheet, (vCell.xy + rough) / uSheetSize, 0.0).r > wide + 0.14) discard;
    vec2 right = marks(q + e.xy, wide);
    vec2 left = marks(q - e.xy, wide);
    vec2 above = marks(q + e.yx, wide);
    vec2 below = marks(q - e.yx, wide);
    vec2 here = (right + left + above + below) * 0.25;
    vec2 dx = (right - left) * 0.5 * dots;
    vec2 dy = (above - below) * 0.5 * dots;
    vec2 w = vec2(1.0 - set, set);
    g = mix(max(g, -14.0), dot(here, w), spread);
    slope = mix(slope, vec2(dot(dx, w), dot(dy, w)), spread);
    deep = mix(deep, uDeep, max(spread * 0.6, set));
  }
  float f = exp(clamp(g, -16.0, 9.0));
  gl_FragColor = f * vec4(1.0, bulk(deep) * near(f), slope);
}
`;

export const FLAT_VERTEX = /* glsl */ `
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Where there is metal, and how high it stands, blurred into the shade it throws. */
export const SHADE = /* glsl */ `
precision highp float;
varying vec2 vNdc;
uniform sampler2D uFrom;
uniform vec2 uStep;
uniform float uFirst;
uniform float uFit;
${UNBULK}
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  vec2 sum = vec2(0.0);
  float all = 0.0;
  for (int i = -8; i <= 8; i++) {
    float w = exp(-float(i * i) / 22.0);
    vec4 f = texture2D(uFrom, (uv + uStep * float(i)) * uFit);
    vec2 v = f.xy;
    if (uFirst > 0.5) {
      float on = smoothstep(0.8, 1.25, f.x);
      v = vec2(on, on * smoothstep(0.0, 0.0022, deepOf(f)));
    }
    sum += v * w;
    all += w;
  }
  gl_FragColor = vec4(sum / all, 0.0, 1.0);
}
`;

export const FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vNdc;
uniform sampler2D uDrops;
uniform sampler2D uNear;
uniform sampler2D uWide;
uniform vec4 uField;
/** Camera, in the tray's own space. */
uniform vec2 uLens;
uniform vec3 uCam;
uniform mat3 uBasis;
/** From the tray's space to the room's. */
uniform mat3 uTilt;
uniform float uPixel;
/** Height of a wide pool. */
uniform float uTall;
/** Middle and half size of the sheet. */
uniform vec4 uTray;
/** 0 while it is a page, 1 while it is a tray. */
uniform float uStage;
uniform float uLean;
uniform vec2 uDown;
uniform vec3 uPage;
uniform vec3 uGround;
uniform vec3 uMetal;
uniform vec2 uGlance;
uniform float uTime;
uniform float uStir;
uniform float uDay;

const float THICK = 0.045;
const float LIP = 0.026;

float box(vec2 p) {
  vec2 q = abs(p - uTray.xy) - uTray.zw + 0.11;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - 0.11;
}

/** The sheet: a slab with a rolled edge. */
float tray(vec3 p) {
  float r = box(p.xy);
  vec2 w = vec2(r + LIP, abs(p.z + THICK * 0.5) - THICK * 0.5) + 0.012;
  float slab = min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.012;
  float roll = length(vec2(r + LIP, p.z - 0.006)) - LIP;
  float h = clamp(0.5 + 0.5 * (roll - slab) / 0.022, 0.0, 1.0);
  return mix(roll, slab, h) - 0.022 * h * (1.0 - h);
}

${FINE}
uniform vec2 uDots;
/** How much of the field's texture is in use. */
uniform float uFit;
vec4 polished(vec2 p) { return fine(uDrops, ((p - uField.xy) / uField.zw * 0.5 + 0.5) * uDots * uFit, uDots); }
vec4 drops(vec2 p) { return textureLod(uDrops, ((p - uField.xy) / uField.zw * 0.5 + 0.5) * uFit, 0.0); }
vec2 shade(sampler2D from, vec2 p) { return textureLod(from, (p - uField.xy) / uField.zw * 0.5 + 0.5, 0.0).rg; }

/** Height squared of the metal, which has no kink where it meets the page. */
${UNBULK}
float swell(vec4 f) {
  float u = log(max(f.x, 1e-9)) / ${A};
  float most = uTall * uTall;
  return u <= 0.0 ? u * 1e-3 : most * (1.0 - exp(-u * deepOf(f) / most));
}
float height(vec4 f) { return sqrt(max(swell(f), 0.0)); }

float lamp(vec2 w, vec2 at, vec2 size, float soft) {
  vec2 e = abs(w - at) - size;
  return smoothstep(soft, -soft, e.x) * smoothstep(soft, -soft, e.y);
}

/** The room over the page: a ceiling that is bright at the window and dark at the back, pale walls, one tall window with bars, and one thin light. */
vec3 studio(vec3 r, float soft) {
  float up = max(r.z, 0.0);
  vec2 w = r.xy / (up + 0.32) + uGlance;
  float out_ = 1.0 - up;
  vec3 c = mix(vec3(0.085, 0.10, 0.115), vec3(0.86, 0.90, 0.93), smoothstep(-0.30, 0.24, w.y + 0.34 * w.x));
  // Dimmer round the window, so the glass stands out in a wide pool.
  c *= 1.0 - 0.52 * smoothstep(0.10, 0.42, w.y + 0.10 * w.x);
  c = mix(c, vec3(0.88, 0.91, 0.93), smoothstep(0.45, 0.86, out_) * (0.55 + 0.45 * smoothstep(-0.6, 0.6, r.y - 0.5 * r.x)));
  c *= 1.0 - 0.72 * lamp(w, vec2(0.50, 0.40), vec2(0.13, 0.20), 0.16);
  // The window, divided by its bars.
  vec2 at = vec2(-0.13, 0.45);
  float glass = lamp(w, at, vec2(0.19, 0.115), soft);
  float bars = smoothstep(0.003 + soft, 0.007 + soft, abs(abs(w.x - at.x) - 0.064)) * smoothstep(0.003 + soft, 0.006 + soft, abs(w.y - at.y - 0.03));
  c = mix(c, vec3(1.7, 1.78, 1.82), glass * mix(0.12, 1.0, bars));
  // A tube light across the ceiling.
  float line = dot(w, vec2(0.34, 0.94));
  float run = dot(w, vec2(0.94, -0.34));
  c += vec3(1.7, 1.75, 1.8) * (0.10 / (0.10 + soft)) * smoothstep(0.022 + soft, 0.006 - 0.5 * soft, abs(line + 0.16)) * smoothstep(1.15, 1.0, abs(run));
  // The dark line where the walls meet the floor.
  c *= mix(0.09, 1.0, smoothstep(0.03, 0.20, r.z));
  return c;
}

vec3 tone(vec3 c) {
  vec3 h = max(c - 0.6, 0.0);
  return min(c, 0.6) + 0.4 * (1.0 - exp(-h / 0.4));
}

/** Light on the sheet. Level and seen square on, it is exactly the page's own colour. */
vec3 paper(vec2 p) {
  float along = dot(p - uTray.xy, uDown);
  float lit = 1.0 - uLean * (0.07 + 0.09 * along) - uStage * 0.05 * dot(p - uTray.xy, vec2(0.35, -0.5));
  return uPage * lit;
}

float covered(vec2 p) {
  vec2 near = shade(uNear, p + vec2(-0.016, 0.022));
  vec2 wide = shade(uWide, p + vec2(-0.055, 0.075));
  return 1.0 - (1.0 - 0.50 * near.x * (0.35 + 0.65 * near.y)) * (1.0 - 0.52 * wide.y);
}

vec3 metal(vec3 q, vec4 f, vec3 rd, float px) {
  float most = uTall * uTall;
  float h = height(f);
  float deep = deepOf(f);
  float u = log(max(f.x, 1e-6)) / ${A};
  vec2 slope = most * exp(-max(u, 0.0) * deep / most) * deep / most * (f.zw / f.x) / ${A};
  // Wide pools are never quite flat: a slow swell bends what they reflect.
  float pool = smoothstep(0.3, 1.4, u) * smoothstep(0.004, 0.012, deep) * uStir;
  vec2 s = q.xy * 1.5;
  vec2 bend = vec2(cos(s.x * 1.3 + 1.7 * sin(s.y * 0.9 + uTime * 0.21) + uTime * 0.17), cos(s.y * 2.3 + 1.4 * sin(s.x * 0.8 - uTime * 0.15) + 1.0));
  vec3 n = normalize(vec3(-slope * 0.5 - bend * 0.045 * pool * h, h));
  vec3 r = reflect(rd, n);
  // The tighter it curves, the more of the room falls on one pixel, and the softer that has to be drawn.
  float curl = px / min(sqrt(deep), uTall) * (0.3 + 0.7 * exp(-max(u, 0.0) * deep / most));
  vec3 room = studio(normalize(uTilt * r), clamp(curl, 0.0018, 0.2));

  // Looking down past its own edge it sees the page, and its own shade on it.
  float fall = max(h, 0.002) / max(-r.z, 0.02);
  vec2 on = q.xy + r.xy * min(fall, 0.6);
  float dark = clamp(shade(uNear, on + vec2(-0.010, 0.014)).x * 1.25, 0.0, 1.0);
  float open = smoothstep(0.012, 0.20, fall * length(r.xy));
  vec3 floor_ = paper(on) * mix(0.03, 0.78, open * open) * (1.0 - 0.85 * dark);
  vec3 c = mix(floor_, room, smoothstep(-0.10, 0.02, r.z));
  float facing = clamp(dot(-rd, n), 0.0, 1.0);
  return c * mix(uMetal, vec3(1.0), pow(1.0 - facing, 5.0));
}

void main() {
  vec3 rd = normalize(uBasis * vec3(vNdc * uLens, -1.0));
  float t = uCam.z / max(-rd.z, 1e-4);
  vec3 q = uCam + rd * t;
  float r = box(q.xy);
  vec3 col;
  float sheet = 1.0;
  float px = uPixel * t;

  if (rd.z > -0.02) { sheet = 0.0; }

  // ---- the floor under the tray
  if (r > -0.13 || sheet < 0.5) {
    vec3 wd = uTilt * rd;
    vec3 wo = uTilt * uCam;
    float down = (wo.z + 0.85) / max(-wd.z, 0.05);
    vec2 g = (wo + wd * down).xy;
    vec3 onto = vec3(g + vec2(-0.30, 0.42), 0.0) * uTilt;
    float under = box(onto.xy);
    float gloom = smoothstep(0.42, -0.55, under);
    float pool = exp(-dot(g - vec2(-1.3, 1.0), g - vec2(-1.3, 1.0)) * 0.11);
    col = uGround * mix(0.62, 1.75, pool) * (1.0 - 0.80 * gloom);

    float s = max(t - 0.45 / max(-rd.z, 0.25), 0.0);
    float best = 1e3;
    float bestS = s;
    float hit = 0.0;
    for (int i = 0; i < 40; i++) {
      float e = tray(uCam + rd * s);
      float w = e / (uPixel * s);
      if (w < best) { best = w; bestS = s; }
      if (w < 0.15) { hit = 1.0; break; }
      s += e * 0.95;
      if (e > 1.2) break;
    }
    float cover = hit > 0.5 ? 1.0 : clamp(1.0 - best, 0.0, 1.0);
    if (cover > 0.0) {
      vec3 p = uCam + rd * bestS;
      vec2 e = vec2(0.0025, -0.0025);
      vec3 n = normalize(e.xyy * tray(p + e.xyy) + e.yyx * tray(p + e.yyx) + e.yxy * tray(p + e.yxy) + e.xxx * tray(p + e.xxx));
      vec3 wn = uTilt * n;
      float key = max(dot(wn, normalize(vec3(-0.45, 0.5, 0.75))), 0.0);
      float level = max(normalize(vec3(-0.45, 0.5, 0.75)).z, 0.0);
      vec3 rim = paper(p.xy) * (1.0 + (key - level) * 0.95) * mix(0.30, 1.0, smoothstep(-0.9, 0.35, wn.z));
      vec3 back = reflect(rd, n);
      rim += 0.35 * pow(max(dot(uTilt * back, normalize(vec3(-0.40, 0.62, 0.68))), 0.0), 60.0);
      // The bend inside the edge gathers a little shade.
      rim *= 1.0 - 0.10 * smoothstep(-0.10, -0.055, box(p.xy)) * smoothstep(0.02, -0.02, box(p.xy) + LIP * 2.0);
      col = mix(col, rim, cover);
    }
    sheet *= smoothstep(-0.10, -0.12, r);
  }
  if (sheet > 0.0) {
    vec3 on = paper(q.xy) * (1.0 - covered(q.xy) * vec3(0.94, 0.93, 0.90));
    col = sheet < 1.0 ? mix(col, on, sheet) : on;
  }

  // ---- the metal
  if (sheet > 0.0 && shade(uWide, q.xy).x + shade(uWide, q.xy - rd.xy / rd.z * uTall).x > 0.0015) {
    vec4 f = drops(q.xy);
    float steps = 14.0;
    float hit = 0.0;
    float gap = 1e3;
    vec3 p = q;
    vec2 lead = rd.xy / rd.z;
    float z0 = uTall * 1.01;
    float was = z0;
    float before = -uTall;
    for (float i = 1.0; i <= 14.0; i++) {
      // Closer together near the page, so the smallest drops aren't stepped over.
      float z = z0 * (1.0 - i / steps) * (1.0 - i / steps);
      vec4 g = drops(q.xy + lead * z);
      float h = height(g);
      if (h > z && h > 0.0) {
        // Closes in on the place the ray goes under.
        float hi = was;
        float lo = z;
        float over = h - z;
        for (int k = 0; k < 4; k++) {
          float mid = 0.5 * (hi + lo);
          float e = height(drops(q.xy + lead * mid)) - mid;
          if (e > 0.0) { lo = mid; over = e; } else { hi = mid; before = e; }
        }
        lo = mix(lo, hi, over / max(over - before, 1e-6));
        hi = lo;
        p = vec3(q.xy + lead * hi, hi);
        f = polished(q.xy + lead * lo);
        hit = 1.0;
        break;
      }
      before = h - z;
      if (h > 0.0 && z - h < gap) {
        gap = z - h;
        p = vec3(q.xy + lead * z, z);
      }
      was = z;
    }
    // How far inside its outline on the page, in pixels.
    vec4 foot = drops(q.xy);
    float inside = 0.5 + log(max(foot.x, 1e-9)) / max(length(foot.zw) / max(foot.x, 1e-9), 1e-3) / px;
    if (abs(inside) < 3.0) {
      foot = polished(q.xy);
      inside = 0.5 + log(max(foot.x, 1e-9)) / max(length(foot.zw) / max(foot.x, 1e-9), 1e-3) / px;
    }
    if (hit > 0.5) {
      hit = clamp(max(inside, 0.5 + p.z / px * 0.7), 0.0, 1.0);
    } else {
      // Just missed it: a share of a pixel, so its outline is never stepped.
      float edge = inside;
      if (gap < 1e2) {
        float a = p.z;
        float w = z0 * 0.075 * sqrt(a / z0) + 0.001;
        for (int k = 0; k < 5; k++) {
          float up = a + w;
          float down = max(a - w, 0.0);
          float hu = up - height(drops(q.xy + lead * up));
          float hd = down - height(drops(q.xy + lead * down));
          if (hu < min(hd, gap)) { a = up; gap = hu; } else if (hd < gap && height(drops(q.xy + lead * down)) > 0.0) { a = down; gap = hd; }
          w *= 0.55;
        }
        vec4 g = polished(q.xy + lead * a);
        if (g.x > 1.0 && a > 0.004) { f = g; p = vec3(q.xy + lead * a, a); edge = max(edge, 1.0 - gap * length(lead) / px); }
      }
      hit = clamp(edge, 0.0, 1.0);
      if (f.x < 1.0) f *= vec4(1.0) + vec4(1.0, 1.0, 1.0, 1.0) * (1.0005 / max(f.x, 1e-4) - 1.0);
    }
    if (hit > 0.0) {
      vec3 m = tone(metal(p, f, rd, px)) * mix(1.0, 1.0 - 0.1 * uLean, 1.0);
      col = mix(col, m, hit);
    }
  }

  vec3 s = mix(col * 12.92, 1.055 * pow(max(col, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  gl_FragColor = vec4(s + (noise - 0.5) / 255.0 * uDay, 1.0);
}
`;
