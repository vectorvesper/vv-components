/**
 * On Location — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const WAVES = 44;

export const SCREEN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** One square of sea that repeats: height, slope both ways, and slope squared. */
export const WAVE_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform vec4 uWave[${WAVES}];
uniform float uPhase[${WAVES}];
void main() {
  float high = 0.0;
  vec2 slope = vec2(0.0);
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = uWave[i];
    float a = 6.2831853 * dot(w.xy, vUv) + uPhase[i];
    // Crests are a little narrower than troughs, as they are at sea.
    float s = sin(a);
    float c = cos(a);
    float peak = exp(0.9 * (s - 1.0));
    high += w.z * (peak - 0.48);
    slope += w.xy * (w.w * 0.9 * c * peak);
  }
  gl_FragColor = vec4(high, slope, dot(slope, slope));
}
`;

/** The sky and the sea, asked for by the sea, by the product and by the screen alike. */
export const PLACE = /* glsl */ `
#define PI 3.14159265
uniform sampler2D uAir;
uniform sampler2D uWaveA;
uniform sampler2D uWaveB;
uniform sampler2D uWaveC;
uniform vec3 uTile;
uniform vec3 uCam;
uniform vec3 uSun;
uniform vec3 uSunlight;
uniform vec3 uGlow;
uniform vec3 uDeep;
uniform vec3 uThin;
uniform vec3 uPage;
uniform float uMist;
uniform float uStir;
uniform float uClock;
uniform float uFoot;
uniform sampler2D uRipple;
uniform sampler2D uGrain;
uniform sampler2D uShade;
uniform mat4 uShadeFrom;
uniform vec3 uSand;
uniform vec3 uFill;
uniform float uLevel;
uniform float uEbb;
uniform float uDunes;
uniform float uDamp;

/** Light to screen. The page colours are kept as they are, so this has to be undone for them. */
vec3 film(vec3 x) { return x / (x + 0.155) * 1.019; }

float clear(float path) { return exp(-uMist * path); }
/** How much mist a look upwards goes through. It lies low, so the sky opens from the top. */
float above(float up) { return min(9.0 / max(up, 1e-4), 2600.0); }

vec3 air(vec3 d, float soft) {
  float up = sqrt(clamp(d.y, 0.0, 1.0) + soft * 0.12);
  vec2 flat_ = d.xz / max(length(d.xz), 1e-4);
  float to = exp(-1.7 * (1.0 - dot(flat_, normalize(uSun.xz))));
  vec3 c = mix(texture2D(uAir, vec2(up, 0.75)).rgb, texture2D(uAir, vec2(up, 0.25)).rgb, to);
  float off = sqrt(max(0.0, 2.0 - 2.0 * dot(d, uSun)));
  c += uGlow * (2.6 * exp(-off / (0.012 + soft * 0.2)) + 0.62 * exp(-off / 0.05) + 0.17 * exp(-off / 0.22));
  return c;
}

vec3 skyFrom(vec3 d, float soft) {
  return mix(uPage, air(d, soft), clear(above(d.y)));
}

float disc(vec3 d, float soft) {
  float off = sqrt(max(0.0, 2.0 - 2.0 * dot(d, uSun)));
  return 1.0 - smoothstep(0.0052 - soft, 0.0068 + soft * 2.0, off);
}

/** Rings running out from where the product stands. */
vec2 rings(vec2 p) {
  float r = length(p);
  float out_ = r - uFoot;
  float wide = exp(-max(out_, 0.0) * 7.5) * smoothstep(-0.02, 0.0, out_);
  return p / max(r, 1e-4) * wide * (0.085 * cos(out_ * 118.0 - uClock * 5.2) + 0.05 * cos(out_ * 61.0 - uClock * 3.4 + 1.0));
}

vec4 swell(vec2 p, vec3 bias) {
  #ifdef FAR_LOOK
    vec4 a = textureLod(uWaveA, p / uTile.x, bias.x);
    vec4 b = textureLod(uWaveB, p / uTile.y, bias.y);
    vec4 c = textureLod(uWaveC, p / uTile.z, bias.z);
  #else
    vec4 a = texture2D(uWaveA, p / uTile.x, bias.x);
    vec4 b = texture2D(uWaveB, p / uTile.y, bias.y);
    vec4 c = texture2D(uWaveC, p / uTile.z, bias.z);
  #endif
  // What the texture has averaged away comes back as roughness.
  float lost = max(a.w - dot(a.yz, a.yz), 0.0) + max(b.w - dot(b.yz, b.yz), 0.0) + max(c.w - dot(c.yz, c.yz), 0.0);
  float shoal = smoothstep(0.1, 3.0, length(p));
  return vec4(a.x + b.x + c.x * shoal, (a.yz + b.yz + c.yz * mix(0.5, 1.0, shoal)) * uStir + rings(p) * uStir, lost * uStir * uStir * 0.5);
}

/** Long dunes with one gentle side, one steep side and a sharp crest that wanders. */
float crest(vec2 p) {
  return p.x / 205.0 - p.y / 640.0 + 0.55 * sin(p.y * 0.0085 + 0.4) + 0.27 * sin(p.y * 0.0193 + p.x * 0.005 + 2.1) + 0.10 * sin(p.x * 0.017 - p.y * 0.027) + 0.18;
}
float dune(vec2 p) {
  float r = length(p);
  float d = crest(p);
  float k = floor(d);
  float f = d - k;
  float big = 0.66 + 0.34 * sin(k * 2.4 + p.y * 0.0052 + 1.0);
  float up = f / 0.7;
  float down = (f - 0.7) / 0.3;
  float h = f < 0.7 ? up * up * (2.1 - 1.1 * up) : (1.0 - down) * (1.0 - down * 0.45);
  // Higher behind the product than behind the words.
  float side = smoothstep(-0.55, 0.30, p.x / max(r, 1.0));
  return h * big * mix(5.0, 47.0, side) * smoothstep(35.0, 330.0, r);
}

/** The ground without its ripples: level round the product, falling slowly out to sea. */
float ground(vec2 p) {
  float r = length(p);
  float near = 0.010 * sin(p.x * 1.9 + p.y * 0.7 + 0.6) * sin(p.y * 1.3 - p.x * 0.5 + 0.4) * smoothstep(0.1, 0.9, r) / (1.0 + r * r * 0.012);
  #ifdef IN_PRODUCT
    // Seen in the product, far bumps would crowd into a pattern.
    near *= exp(-r * 0.35);
  #endif
  float mid = 0.22 * sin(p.x * 0.11 + p.y * 0.05 + 1.0) * sin(p.y * 0.083 - p.x * 0.03) * smoothstep(2.0, 40.0, r) * uDunes;
  #ifdef NO_DUNES
    return -0.004 + near - 0.0011 * max(r - 1.5, 0.0) * (1.0 - uDunes);
  #endif
  return -0.004 + near + mid - 0.0011 * max(r - 1.5, 0.0) * (1.0 - uDunes) + (uDunes > 0.0 && r > 35.0 ? dune(p) * uDunes : 0.0);
}

const float RIPPLE = 2.3;

/** Light on sand: rough, warm, and darker while it is still wet. */
vec3 sandy(vec3 P, vec3 n, float wet, float sunny) {
  float nl = max(dot(n, uSun), 0.0);
  nl = mix(nl, sqrt(nl) * 0.72, 0.35) * smoothstep(-0.02, 0.10, dot(n, uSun));
  vec3 colour = uSand * mix(1.0, 0.42, wet);
  return colour * (uSunlight * nl * sunny + uFill * (0.62 + 0.38 * n.y));
}

/** Sand the water has only just left: dark, and still carrying the sky. */
vec3 strand(vec3 P, vec3 V, vec2 slope, float wet, float sunny) {
  vec3 c = sandy(P, normalize(vec3(-slope.x, 1.0, -slope.y)), wet, sunny);
  if (wet <= 0.0) return c;
  vec3 up = normalize(vec3(-slope.x * 0.25, 1.0, -slope.y * 0.25));
  vec3 R = reflect(-V, up);
  R.y = abs(R.y) + 0.04;
  float shine = 0.02 + 0.6 * pow(1.0 - max(dot(up, V), 0.0), 5.0);
  return mix(c, skyFrom(normalize(R), 0.12), shine * wet);
}

struct Sea { vec3 facing; vec3 seen; float shine; float blur; vec3 light; };

/** What the sea at P looks like from the direction V points to. */
Sea sea(vec3 P, vec3 V, vec4 w) {
  Sea s;
  float even = w.w + 0.00035;
  float blur = sqrt(even);
  vec3 n = normalize(vec3(-w.y, 1.0, -w.z));
  float nv = dot(n, V);
  if (nv < 0.03) { n = normalize(n + V * (0.03 - nv)); nv = 0.03; }
  float shine = 0.02 + 0.98 * pow(1.0 - nv, 5.0 * exp(-2.69 * blur)) / (1.0 + 22.7 * pow(blur, 1.5));
  vec3 R = reflect(-V, n);
  R.y = abs(R.y) + blur * 0.55;
  R = normalize(R);
  vec3 seen = skyFrom(R, blur);

  // Where a facet would have to lean for the sun to come this way.
  vec3 H = normalize(V + uSun);
  vec2 need = -H.xz / H.y + w.yz * -1.0;
  float spread = even + 0.00012;
  float hit = exp(-dot(need, need) / (2.0 * spread)) / (2.0 * PI * spread);
  float mirror = 0.02 + 0.98 * pow(1.0 - max(dot(V, H), 0.0), 5.0);
  vec3 sparkle = uSunlight * min(hit * mirror / (4.0 * max(nv, 0.05) * H.y), 5.0);
  sparkle *= clear(above(uSun.y));

  // Looking down into it: dark, with a little green where a crest is thin and lit from behind.
  float behind = pow(max(0.0, dot(-V, uSun)), 3.0);
  vec3 body = uDeep + uThin * clamp(w.x * 14.0 + 0.25, 0.0, 1.0) * (0.35 + behind);
  body = mix(uPage * 0.55, body, clear(14.0));

  s.facing = n;
  s.seen = seen;
  s.shine = shine;
  s.blur = blur;
  s.light = body * (1.0 - shine) + sparkle;
  return s;
}
`;

export const SKY_VERTEX = /* glsl */ `
uniform vec4 uLens;
varying vec3 vRay;
void main() {
  vec2 at = position.xy * 0.5 + 0.5;
  vRay = vec3(mix(uLens.x, uLens.y, at.x), mix(uLens.z, uLens.w, at.y), -1.0);
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`;

export const SKY_FRAGMENT = /* glsl */ `
varying vec3 vRay;
void main() {
  vec3 d = normalize(vRay);
  float open = clear(above(max(d.y, 0.0)));
  if (open < 0.0005) { gl_FragColor = vec4(film(uPage), 1.0); return; }
  vec3 c = air(vec3(d.x, max(d.y, 0.0), d.z), 0.0);
  c += uSunlight * 4.0 * disc(d, 0.0016);
  gl_FragColor = vec4(mix(film(uPage), film(c), open), 1.0);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  gl_FragColor.rgb += (grain - 0.5) / 255.0;
}
`;

export const SEA_VERTEX = /* glsl */ `
varying vec3 vAt;
void main() {
  vec3 p = position;
  float far = length(p.xz - uCam.xz);
  float step_ = far * 0.02;
  vec4 b = textureLod(uWaveB, p.xz / uTile.y, max(0.0, log2(step_ / uTile.y * 256.0)));
  vec4 c = textureLod(uWaveC, p.xz / uTile.z, max(0.0, log2(step_ / uTile.z * 256.0)));
  vec4 a = textureLod(uWaveA, p.xz / uTile.x, max(0.0, log2(step_ / uTile.x * 256.0)));
  float out_ = length(p.xz);
  p.y += (a.x + b.x * smoothstep(-0.1, 1.2, out_) + c.x * smoothstep(0.1, 3.0, out_)) * uStir;
  p.y += uLevel;
  vAt = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

/** What a flat floor shows of the product while there is only the page. */
export const FLOOR = /* glsl */ `
uniform sampler2D uTwin;
uniform vec2 uTwinSize;
uniform mat4 uLook;
uniform float uStill;
uniform sampler2D uPrint;
uniform float uPrintWide;

/** Where the product touches the ground, and how little light gets in beside it. */
float contact(vec2 p, float wide) {
  vec2 uv = p / uPrintWide + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return 0.45 * textureLod(uPrint, uv, wide).r + 0.35 * textureLod(uPrint, uv, wide + 1.3).r + 0.35 * textureLod(uPrint, uv, wide + 2.6).r;
}

vec4 twinAt(vec3 P, vec3 R, float blur, float far) {
  if (P.z <= 0.0 || R.z > -0.001) return vec4(0.0);
  float t = -P.z / R.z;
  vec3 Q = P + R * t;
  vec4 q = uLook * vec4(Q.x, -Q.y, 0.0, 1.0);
  return textureLod(uTwin, q.xy / q.w * 0.5 + 0.5, log2(max(1.0, blur * t / far * uTwinSize.y * 1.6)));
}

/** Before the mist lifts there is only a still floor with the product in it. */
vec3 floorOf(vec3 shown, vec4 twin, float open, vec2 p) {
  shown = mix(shown, film(mix(uPage, twin.rgb / max(twin.a, 0.001), 0.34)), twin.a * uStill * (1.0 - open));
  return shown * (1.0 - uStill * (1.0 - open) * 0.34 * contact(p, 2.6));
}
`;

export const SEA_FRAGMENT = /* glsl */ `
varying vec3 vAt;

void main() {
  vec3 to = uCam - vAt;
  float far = length(to);
  vec3 V = to / far;
  float open = clear(far);
  if (open < 0.0005) {
    vec3 page = film(uPage);
    float out_ = length(vAt.xz) - uFoot;
    gl_FragColor = vec4(out_ < 3.0 ? floorOf(page, twinAt(vAt, reflect(-V, vec3(0.0, 1.0, 0.0)), 0.004, far), open, vAt.xz) : page, 1.0);
    return;
  }
  // The nearest water is out of focus, like any lens would have it.
  float near = clamp((0.98 - far) * 5.0, 0.0, 1.6);
  vec4 w = swell(vAt.xz, vec3(near * 1.5, near, 0.0));
  // How deep it is here. It becomes shallow from the product outwards.
  float bed = 0.0;
  vec4 ripple = vec4(0.0);
  float shallow = 0.0;
  float film_ = 1.0;
  if (uEbb > 0.0) {
    ripple = texture2D(uRipple, vAt.xz / RIPPLE);
    bed = ground(vAt.xz) + ripple.x;
    float front = smoothstep(0.0, 1.0, uEbb * 3.4 - 0.32 * log(1.0 + length(vAt.xz) * 2.0));
    float deep_ = max(vAt.y - bed, 0.0) + 0.5 * (1.0 - front);
    if (vAt.y < bed) discard;
    film_ = smoothstep(0.0, 0.0012 + far * 0.0016, deep_);
    shallow = exp(-deep_ * 16.0);
    w.yzw *= mix(1.0, 0.30, shallow);
  }
  w.x = vAt.y - uLevel;
  Sea s = sea(vAt, V, w);
  if (shallow > 0.001) {
    vec3 floor_ = sandy(vAt, normalize(vec3(-ripple.y, 1.0, -ripple.z)), 1.0, 1.0);
    s.light = mix(s.light, floor_ * (1.0 - s.shine) + max(s.light - uDeep * 2.0, 0.0) * 0.5, shallow);
  }
  vec3 seen = s.seen;

  // The product, standing at z = 0, as this piece of water sees it.
  vec3 R = reflect(-V, s.facing);
  R.y = abs(R.y);
  vec4 got = twinAt(vAt, R, s.blur, far);
  float twin = got.a;
  vec3 own = got.rgb;
  seen = seen * (1.0 - twin) + own;
  vec3 c = seen * s.shine + s.light * (1.0 - 0.3 * twin);
  // Closest to the foot, less sky gets in.
  c *= 1.0 - 0.35 * contact(vAt.xz, 1.6);

  if (film_ < 1.0) c = mix(strand(vAt, V, ripple.yz, 1.0, 1.0), c, film_);

  // The last of the sea runs into the sky.
  float edge = exp(-max(V.y, 0.0) / 0.0032);
  vec3 line = skyFrom(normalize(vec3(-V.x, 0.0012, -V.z)), 0.01);
  c = mix(c, line, edge * 0.85);

  vec3 page = film(uPage);
  vec3 shown = mix(page, film(c), open);
  shown = floorOf(shown, got, open, vAt.xz);
  gl_FragColor = vec4(shown, 1.0);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  gl_FragColor.rgb += (grain - 0.5) / 255.0;
}
`;

export const PRODUCT_VERTEX = /* glsl */ `
attribute float aPoint;
uniform sampler2D uOpen;
uniform float uFlip;
centroid varying vec3 vAt;
centroid varying vec3 vFacing;
centroid varying vec4 vOpen;
centroid varying vec2 vUv;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vAt = p.xyz;
  vFacing = normalize(mat3(modelMatrix) * normal);
  vec2 cell = vec2(mod(aPoint, 1024.0) + 0.5, floor(aPoint / 1024.0) + 0.5) / vec2(1024.0, float(textureSize(uOpen, 0).y));
  vOpen = textureLod(uOpen, cell, 0.0);
  vUv = uv;
  p.y *= uFlip;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`;

export const PRODUCT_FRAGMENT = /* glsl */ `
centroid varying vec3 vAt;
centroid varying vec3 vFacing;
centroid varying vec4 vOpen;
centroid varying vec2 vUv;
uniform vec3 uColour;
uniform float uRough;
uniform float uMetal;
uniform float uFlip;
uniform float uStudio;
uniform float uTop;
#ifdef USE_PICTURE
uniform sampler2D uPicture;
#endif
#ifdef USE_BUMPS
uniform sampler2D uBumps;
#endif

/** Everything around the product, as sharp or as soft as its finish. */
vec3 around(vec3 P, vec3 R, float rough) {
  float wide = 0.0012 + rough * rough * 0.7;
  vec3 high = skyFrom(normalize(vec3(R.x, max(R.y, 0.0) + wide * 0.25, R.z)), rough * rough * 1.5);
  vec3 low = high;
  if (R.y < wide) {
    vec3 d = normalize(vec3(R.x, min(R.y, -0.004), R.z));
    float t = max(P.y, 0.002) / -d.y;
    vec3 Q = P + d * t;
    float print_ = t * (0.004 + rough * 0.5) / max(sqrt(-d.y), 0.1);
    vec4 w = swell(Q.xz, max(vec3(0.0), log2(max(vec3(1e-3), print_ / uTile * 256.0))));
    Sea s = sea(vec3(Q.x, w.x, Q.z), -d, w);
    low = s.seen * s.shine + s.light;
    if (uEbb > 0.0) {
      vec4 ripple = textureLod(uRipple, Q.xz / RIPPLE, max(0.0, log2(print_ / RIPPLE * 1024.0)) + 1.6);
      ripple.yz *= exp(-t * 0.8);
      float bed = ground(Q.xz) + ripple.x;
      float shade = exp(-max(length(Q.xz) - uFoot, 0.0) * 30.0);
      vec3 sand = sandy(Q, normalize(vec3(-ripple.y, 1.0, -ripple.z)), uDamp, 1.0 - 0.7 * shade);
      low = mix(low, sand, smoothstep(-0.02, 0.004, bed - uLevel));
    }
    low = mix(uPage, low, clear(t));
  }
  // The coast behind the camera. Only the product ever sees it.
  float along = atan(R.x, R.z);
  float ridge = 0.075 + 0.05 * uDunes + (0.030 + 0.05 * uDunes) * sin(along * 2.3 + 0.6) + 0.013 * sin(along * 6.1) + 0.005 * sin(along * 17.0 + 2.0);
  ridge *= smoothstep(-0.55, 0.5, R.z);
  float land = 1.0 - smoothstep(ridge - wide, ridge + wide * 1.5 + 0.004, R.y);
  vec3 coast = mix(uDeep * 1.3 + 0.10 * air(vec3(R.x, 0.02, R.z), 0.1), uSand * (uSunlight * 0.62 * smoothstep(-0.15, 0.25, sin(along * 2.6 - 0.5) + 6.0 * (R.y - ridge)) + uFill * 0.62), uDunes);
  high = mix(high, mix(uPage, coast, clear(260.0)), land * smoothstep(0.0, 0.02, ridge));
  vec3 c = mix(low, high, smoothstep(-wide, wide, R.y));
  // On the plain page it stands in a studio: one tall soft light each side, darker between.
  float side = along;
  float lamp = smoothstep(0.42, 0.62, side) * (1.0 - smoothstep(1.35, 1.6, side)) + 0.55 * smoothstep(-1.5, -1.25, side) * (1.0 - smoothstep(-0.95, -0.55, side));
  vec3 studio = mix(uPage, vec3(dot(uPage, vec3(0.3, 0.6, 0.1))), 0.5) * mix(0.17 + 0.30 * smoothstep(-0.4, 0.9, R.y), 2.1, lamp * smoothstep(-0.55, -0.2, R.y));
  return mix(c, studio, uStudio);
}

void main() {
  vec3 V = normalize(uCam - vAt);
  vec3 N = normalize(vFacing);
  if (gl_FrontFacing == (uFlip < 0.0)) N = -N;
  vec3 colour = uColour;
  #ifdef USE_PICTURE
    colour *= pow(texture2D(uPicture, vUv).rgb, vec3(2.2));
  #endif
  #ifdef USE_BUMPS
    vec3 px = dFdx(vAt);
    vec3 py = dFdy(vAt);
    vec2 ux = dFdx(vUv);
    vec2 uy = dFdy(vUv);
    float det = ux.x * uy.y - uy.x * ux.y;
    if (abs(det) > 1e-12) {
      vec3 T = normalize((px * uy.y - py * ux.y) * sign(det));
      vec3 B = normalize((py * ux.x - px * uy.x) * sign(det));
      vec3 m = texture2D(uBumps, vUv).xyz * 2.0 - 1.0;
      N = normalize(T * m.x + B * m.y + N * m.z);
    }
  #endif
  float nv = clamp(dot(N, V), 0.001, 1.0);
  float open = clamp(vOpen.a, 0.0, 1.0);
  vec3 bent = normalize(vOpen.xyz + N * 0.05);
  vec3 R = reflect(-V, N);

  vec3 base = mix(vec3(0.04), colour, uMetal);
  vec3 shine = base + (max(vec3(1.0 - uRough), base) - base) * pow(1.0 - nv, 5.0);
  // A reflection is hidden when it points where the product hides the world from itself.
  float reach = clamp(pow(nv + open, exp2(-16.0 * uRough - 1.0)) - 1.0 + open, 0.0, 1.0);
  reach *= smoothstep(-0.35, 0.35, dot(R, bent) + open - 0.35);
  vec3 c = around(vAt, R, uRough) * shine * reach * mix(1.0 - 0.6 * uRough, 1.0, uMetal);

  // Soft light on what isn't metal: the sky on one side, the sea underneath.
  vec3 soft = mix(uDeep * 1.6 + 0.15 * air(vec3(bent.x, 0.25, bent.z), 0.3), air(normalize(vec3(bent.x, max(bent.y, 0.0) + 0.45, bent.z)), 0.4), smoothstep(-0.9, 0.7, bent.y));
  soft = mix(soft, uFill * (0.7 + 0.3 * bent.y) + uSand * uSunlight * 0.30 * (0.5 - 0.5 * bent.y), uDunes);
  soft = mix(soft, vec3(dot(soft, vec3(0.3, 0.5, 0.2))), 0.55);
  soft = mix(uPage, soft, clear(9.0));
  soft = mix(soft, uPage * (0.62 + 0.45 * smoothstep(0.1, 0.9, bent.x * 0.7 + bent.z * 0.3 + bent.y * 0.4)), uStudio);
  c += colour * (1.0 - uMetal) * soft * open * mix(1.0, mix(2.7, 1.15, uDunes), clear(9.0) * (1.0 - uStudio));

  // The sun itself.
  vec3 H = normalize(V + uSun);
  float nl = max(dot(N, uSun), 0.0);
  float a = max(uRough * uRough, 0.004);
  float nh = max(dot(N, H), 0.0);
  float d = nh * nh * (a * a - 1.0) + 1.0;
  float spot = min(a * a / (PI * d * d), 900.0) * 0.25 / max(mix(nl * nv, 1.0, 0.12), 0.05);
  float lit = smoothstep(0.25, 0.75, dot(uSun, bent) * 0.5 + open * 0.5);
  float sunny = clear(above(uSun.y)) * (1.0 - uStudio) * lit;
  c += uSunlight * nl * sunny * (spot * (base + (1.0 - base) * pow(1.0 - max(dot(V, H), 0.0), 5.0)) + colour * (1.0 - uMetal) * 0.32);

  if (uFlip < 0.0) {
    if (vAt.y < max(uLevel, -0.02) - 0.008) discard;
    gl_FragColor = vec4(c, 1.0);
    return;
  }
  // The line where it goes into the water, or into the sand.
  float shown = 1.0;
  if (vAt.y < 0.06) {
    float line = -1.0;
    if (uEbb < 1.0) line = (textureLod(uWaveA, vAt.xz / uTile.x, 0.0).x + textureLod(uWaveB, vAt.xz / uTile.y, 0.0).x * smoothstep(-0.1, 1.2, length(vAt.xz))) * uStir + uLevel;
    if (uEbb > 0.0) line = max(line, ground(vAt.xz) + textureLod(uRipple, vAt.xz / RIPPLE, 1.0).x);
    shown = clamp((vAt.y - line) / max(fwidth(vAt.y), 1e-5) + 0.5, 0.0, 1.0);
  }
  gl_FragColor = vec4(film(c) * shown, shown);
}
`;

/** How open to the light each point of the model is, and which way. Added up over many directions. */
export const OPEN_VERTEX = /* glsl */ `
attribute float aPoint;
varying vec3 vSpot;
varying vec3 vFacing;
uniform float uRows;
void main() {
  vSpot = (modelMatrix * vec4(position, 1.0)).xyz;
  vFacing = normalize(mat3(modelMatrix) * normal);
  vec2 cell = (vec2(mod(aPoint, 1024.0), floor(aPoint / 1024.0)) + 0.5) / vec2(1024.0, uRows);
  gl_Position = vec4(cell * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
}
`;

export const OPEN_FRAGMENT = /* glsl */ `
varying vec3 vSpot;
varying vec3 vFacing;
uniform sampler2D uDepth;
uniform mat4 uFrom;
uniform vec3 uWay;
uniform float uShare;
void main() {
  float turned = dot(vFacing, uWay);
  vec4 p = uFrom * vec4(vSpot + vFacing * 0.0012, 1.0);
  float seen = step(p.z * 0.5 + 0.5 - 0.0012, texture2D(uDepth, p.xy * 0.5 + 0.5).r);
  float w = max(turned, 0.0) * seen * uShare;
  gl_FragColor = vec4(uWay * w, w);
}
`;

/** The sea bed, and then the desert it turns out to be. */
export const LAND_VERTEX = /* glsl */ `
uniform vec2 uNet;
varying vec3 vAt;
void main() {
  vec3 p = position;
  // A crest is sharper than the net it is drawn on, so the nearest point moves onto it.
  float far = length(p.xz - uCam.xz);
  if (uDunes > 0.0 && far > 25.0) {
    vec2 out_ = (p.xz - uCam.xz) / far;
    vec2 over = vec2(-out_.y, out_.x);
    vec2 cell = far * uNet;
    for (int i = 0; i < 3; i++) {
      float d = crest(p.xz);
      float f = fract(d);
      float miss = f > 0.85 ? 1.0 - f : f < 0.35 ? -f : 0.7 - f;
      float gOver = (crest(p.xz + over * 0.5) - crest(p.xz - over * 0.5));
      float gOut = (crest(p.xz + out_ * 0.5) - crest(p.xz - out_ * 0.5));
      float a = miss / (abs(gOver) < 1e-5 ? 1e-5 : gOver);
      float b = miss / (abs(gOut) < 1e-5 ? 1e-5 : gOut);
      vec2 share = abs(vec2(a, b)) / cell;
      if (share.x <= share.y) { if (share.x < 0.51) p.xz += over * a; }
      else if (share.y < 0.51) p.xz += out_ * b;
    }
  }
  p.y = ground(p.xz);
  vAt = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

export const LAND_FRAGMENT = /* glsl */ `
varying vec3 vAt;

float shadow(vec3 P) {
  float r = length(P.xz);
  // Only the strip behind the product can be in its shade.
  vec2 away = -normalize(uSun.xz);
  if (r > 1.6 || abs(P.x * away.y - P.z * away.x) > uFoot + 0.05 || dot(P.xz, away) < -uFoot - 0.04) return 1.0;
  // The further from what casts it, the softer.
  float soft = 0.0016 + 0.010 * max(r - uFoot, 0.0);
  float seen = 0.0;
  float turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < 14; i++) {
    float a = float(i) * 2.39996 + turn;
    float k = sqrt((float(i) + 0.5) / 14.0) * soft;
    vec3 q = P + vec3(cos(a) * k, 0.0, sin(a) * k * 1.0);
    vec4 at = uShadeFrom * vec4(q, 1.0);
    vec3 t = at.xyz * 0.5 + 0.5;
    float in_ = step(0.0, t.x) * step(t.x, 1.0) * step(0.0, t.y) * step(t.y, 1.0);
    seen += mix(1.0, step(t.z - 0.0015, textureLod(uShade, t.xy, 0.0).r), in_);
  }
  return seen / 14.0;
}

void main() {
  vec3 to = uCam - vAt;
  float far = length(to);
  vec3 V = to / far;
  vec2 p = vAt.xz;
  float r = length(p);
  float open = clear(far);
  if (open < 0.0005) {
    vec3 page = film(uPage);
    gl_FragColor = vec4(r < 3.0 ? floorOf(page, twinAt(vAt, reflect(-V, vec3(0.0, 1.0, 0.0)), 0.004, far), open, p) : page, 1.0);
    return;
  }
  vec4 ripple = texture2D(uRipple, p / RIPPLE);
  float bed = ground(p) + ripple.x;
  if (bed < uLevel) discard;
  float e = 0.004 + far * 0.0012;
  float h = ground(p);
  vec2 slope = vec2(ground(p + vec2(e, 0.0)) - h, ground(p + vec2(0.0, e)) - h) / e;
  slope += ripple.yz * mix(1.0, 0.75, smoothstep(20.0, 200.0, far));
  float wet = max(uDamp, 1.0 - smoothstep(0.0, 0.012 + 0.03 * far * 0.02, bed - uLevel)) * (1.0 - uDunes);
  vec3 c = strand(vAt, V, slope, wet, r < 1.6 ? shadow(vAt) : 1.0);
  // Single grains, close to the lens.
  float grain = texture2D(uGrain, p / 0.31).r + 0.6 * texture2D(uGrain, p.yx / 0.87).r - 0.8;
  c *= 1.0 + grain * 0.55;
  if (r < 1.0) c *= 1.0 - 0.75 * contact(p, 1.6);
  // Warm air between here and the far dunes.
  vec3 line = skyFrom(normalize(vec3(-V.x, 0.012, -V.z)), 0.02);
  c = mix(line, c, exp(-far / 1500.0) * (1.0 - 0.85 * exp(-abs(V.y) / 0.0032) * (1.0 - smoothstep(0.0, 0.2, uDunes))));
  vec3 shown = mix(film(uPage), film(c), open);
  if (uStill > 0.0 && r < 3.0) shown = floorOf(shown, twinAt(vAt, reflect(-V, vec3(0.0, 1.0, 0.0)), 0.004, far), open, p);
  gl_FragColor = vec4(shown, 1.0);
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  gl_FragColor.rgb += (dither - 0.5) / 255.0;
}
`;

/** One square of rippled sand that repeats: height, slope both ways, and slope squared. */
export const RIPPLE_FRAGMENT = /* glsl */ `
varying vec2 vUv;
float hash(vec2 p, float n) { p = mod(p, n); return fract(sin(dot(p, vec2(127.1, 311.7)) + n) * 43758.5453); }
float noise(vec2 p, float n) {
  p *= n;
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i, n), hash(i + vec2(1.0, 0.0), n), f.x), mix(hash(i + vec2(0.0, 1.0), n), hash(i + 1.0, n), f.x), f.y);
}
float height(vec2 p) {
  float bend = 1.5 * noise(p, 5.0) + 0.8 * noise(p + 0.37, 11.0) + 0.35 * noise(p + 0.71, 23.0);
  float a = 6.2831853 * (p.y * 27.0 + p.x * 4.0 + bend);
  // One side of a ripple is steeper than the other.
  float ridge = 0.5 + 0.5 * sin(a + 0.55 * cos(a));
  float tall = 0.45 + 0.75 * noise(p + 0.13, 7.0);
  return 0.0068 * ridge * tall + 0.0022 * noise(p + 0.5, 60.0) + 0.0005 * noise(p, 260.0);
}
void main() {
  float e = 1.0 / 1024.0;
  float h = height(vUv);
  vec2 slope = vec2(height(vUv + vec2(e, 0.0)) - height(vUv - vec2(e, 0.0)), height(vUv + vec2(0.0, e)) - height(vUv - vec2(0.0, e))) / (2.0 * e * 2.3);
  gl_FragColor = vec4(h - 0.004, slope, dot(slope, slope));
}
`;

/** The product is drawn on its own small sheet with smooth edges, then laid over the place. */
export const SHEET_VERTEX = /* glsl */ `
uniform vec4 uSpot;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(mix(uSpot.xy, uSpot.zw, uv), 0.0, 1.0);
}
`;
export const SHEET_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uSheet;
void main() { gl_FragColor = texture2D(uSheet, vUv); }
`;
