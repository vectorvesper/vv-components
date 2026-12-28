/**
 * Live Wire — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */

/** The light in the room: the day, which leaves from the edges inwards, and the lamp. */
const LIGHT = /* glsl */ `
uniform vec3 uPaper;
uniform vec3 uNight;
/** Where the filament is, and how bright. */
uniform vec4 uLamp;
uniform float uPool;
uniform float uDusk;
uniform float uFar;
/** The glow running along the wire: where it is, and how strong. */
uniform vec4 uGlow;

const vec3 WARM = vec3(1.0, 0.53, 0.21);

float day(vec2 p) {
  if (uDusk <= 0.0) return 1.0;
  float d = length(p - uLamp.xy);
  float front = mix(uFar + 1.6, -0.85, uDusk);
  return 1.0 - smoothstep(front - 0.8, front + 0.8, d);
}
vec3 sky(float d) { return d * mix(vec3(0.92, 0.42, 0.20), vec3(1.0), smoothstep(0.1, 0.95, d)); }
float pool(vec2 p) {
  vec2 v = p - uLamp.xy;
  return uLamp.w * pow(uPool * uPool / (uPool * uPool + dot(v, v)), 2.0);
}
vec3 encode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
`;

/** Reads point i of the wire. */
const POINT = /* glsl */ `
precision highp sampler2D;
uniform sampler2D uWire;
vec4 at(int i) { return texelFetch(uWire, ivec2(i, 0), 0); }
vec4 along(int i) { return texelFetch(uWire, ivec2(i, 1), 0); }
float turn(int i) { return texelFetch(uWire, ivec2(i, 2), 0).x; }
`;

/**
 * Shadows, one short capsule for each piece of wire. The sun is a wide source,
 * so a shadow spreads and pales with the height of the wire that casts it.
 * Pieces are joined by taking the darkest, which leaves no seams at the joints.
 */
export const SHADE_VERTEX = /* glsl */ `
${POINT}
uniform float uAspect;
/** Middle of the view on the page, and how close it is. */
uniform vec3 uView;
uniform int uCount;
uniform vec4 uLamp;
uniform vec2 uHot;
uniform float uMode;
uniform float uEyeZ;
varying vec2 vAt;
varying vec4 vEnds;
varying vec4 vSize;
varying float vKeep;

vec3 fall(vec4 p) {
  // From the sun: down and to the right.
  if (uMode < 0.5) return vec3(p.xy + p.z * vec2(0.62, -0.95), p.z);
  float far = p.z / max(0.02, 0.17 - p.z);
  return vec3(p.xy + (p.xy - uLamp.xy) * far, far);
}
void main() {
  // Every second point is enough for something this soft.
  int i = gl_InstanceID * 2;
  vec4 a = at(i);
  vec4 b = at(min(i + 2, uCount - 1));
  float s = along(i).w;
  vec3 ca = fall(a);
  vec3 cb = fall(b);
  vKeep = uMode < 0.5 ? 1.0 : 1.0 - step(uHot.x - 0.02, s) * step(s, uHot.y + 0.02);
  // The filament's halo sits round the filament as it is seen, not where its shadow would fall.
  if (vKeep < 0.5) {
    ca = vec3(uView.xy + (a.xy - uView.xy) * uEyeZ / (uEyeZ - a.z), 0.0);
    cb = vec3(uView.xy + (b.xy - uView.xy) * uEyeZ / (uEyeZ - b.z), 0.0);
  }
  vec2 dir = cb.xy - ca.xy;
  float len = max(1e-5, length(dir));
  dir /= len;
  vec2 side = vec2(-dir.y, dir.x);
  float wide = uMode < 0.5 ? max(max(a.w, b.w) + 0.42 * max(a.z, b.z), 2.6 * max(a.z, b.z) * step(max(a.z, b.z), 0.03)) + 0.012 : max(a.w, b.w) * (1.0 + max(ca.z, cb.z)) + 0.07 * max(ca.z, cb.z) + 0.004 + 0.04 * (1.0 - vKeep);
  vec2 mid = position.xy;
  vec2 p = mix(ca.xy, cb.xy, mid.x * 0.5 + 0.5) + dir * mid.x * wide + side * mid.y * wide;
  vAt = p;
  vEnds = vec4(ca.xy, cb.xy);
  vSize = vec4(ca.z, cb.z, a.w, b.w);
  gl_Position = vec4((p - uView.xy) * uView.z * 2.0 / vec2(uAspect, 1.0), 0.0, 1.0);
}
`;

export const SHADE_FRAGMENT = /* glsl */ `
precision highp float;
uniform float uMode;
varying vec2 vAt;
varying vec4 vEnds;
varying vec4 vSize;
varying float vKeep;

float ease(float x) { x = clamp(x, -1.0, 1.0); return 0.5 + 0.5 * (x + sin(x * 3.14159265) / 3.14159265); }
float covered(float d, float r, float soft) { return ease((d + r) / soft) - ease((d - r) / soft); }

void main() {
  vec2 ab = vEnds.zw - vEnds.xy;
  float t = clamp(dot(vAt - vEnds.xy, ab) / max(1e-9, dot(ab, ab)), 0.0, 1.0);
  float d = length(vAt - vEnds.xy - ab * t);
  float z = mix(vSize.x, vSize.y, t);
  float r = mix(vSize.z, vSize.w, t);
  if (uMode < 0.5) {
    float sun = covered(d, r, 0.0012 + 0.42 * z);
    // How much of the open sky the wire hides from the paper below it.
    float hides = r * z / (d * d * 0.55 + z * z + r * r) * smoothstep(0.045, 0.012, d);
    gl_FragColor = vec4(sun, hides, 0.0, 0.0);
  } else {
    // The filament casts no shadow of its own. It throws a tight halo instead.
    float halo = (1.0 / (1.0 + d * d / 0.00022) - 0.09) * smoothstep(0.045, 0.025, d) * (1.0 - vKeep);
    gl_FragColor = vec4(0.0, 0.0, covered(d, r * (1.0 + z), 0.0014 + 0.06 * z) * vKeep, max(0.0, halo));
  }
}
`;

export const PAGE_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const PAGE_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uShade;
uniform float uAspect;
uniform vec3 uView;
uniform float uGrain;
${LIGHT}

float hash(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float threads(vec2 p) { return smoothstep(0.045, 0.0, abs(noise(p) - 0.5)); }

void main() {
  vec2 p = uView.xy + (vUv - 0.5) * vec2(uAspect, 1.0) / uView.z;
  vec4 shade = texture2D(uShade, vUv);
  float light = day(p);
  float tooth = (noise(p * 420.0) + noise(p * vec2(190.0, 260.0) + 7.0) - 1.0) * uGrain;
  // Long fibres lying every way, just under the surface.
  float bent = noise(p * 26.0) * 1.6;
  float lies = threads(p * vec2(34.0, 120.0) + bent) + threads(mat2(0.77, 0.64, -0.64, 0.77) * p * vec2(28.0, 150.0) - bent + 31.0);
  lies *= smoothstep(0.42, 0.75, noise(p * 19.0 + 3.0)) * uGrain;
  // A window up to the left: warm where its light falls, cooler and dimmer away from it.
  float away = smoothstep(-0.50, 0.75, dot(vUv - 0.5, vec2(0.62, -0.78))) * uGrain;
  vec3 paper = uPaper * (1.0 + tooth * 0.018 - lies * 0.011);
  paper *= mix(vec3(1.0), mix(vec3(0.84), vec3(0.835, 0.84, 0.865), light), away) + vec3(0.016, 0.006, -0.012) * uGrain * (1.0 - away);
  // The sky fills the shadow with a little blue.
  vec3 sun = mix(vec3(1.0), vec3(0.50, 0.53, 0.60), shade.r * 0.92) * (1.0 - 0.5 * shade.g);
  vec3 col = paper * sky(light) * sun + uNight * (1.0 - light) * (1.0 - 0.25 * shade.g);

  float glow = uGlow.w * pow(0.0036 / (0.0036 + dot(p - uGlow.xy, p - uGlow.xy)), 1.2);
  col *= mix(vec3(1.0), vec3(1.0, 0.80, 0.55), glow * light);
  col += paper * WARM * glow * 0.35 * (1.0 - light);

  // By day a lamp hardly shows. It takes over as the light goes.
  float lit = pool(p) * mix(1.0, 0.1, smoothstep(0.05, 0.8, light)) * (1.0 - 0.72 * shade.b) * (1.0 - 0.35 * shade.g);
  // The story ends in the page below, so the light has to be gone by the bottom edge.
  lit *= smoothstep(0.0, 0.24, vUv.y);
  lit = lit * (1.0 + tooth * 0.05) + shade.a * uLamp.w * 0.5;
  col = 1.0 - (1.0 - col) * exp(-lit * WARM * uPaper * 1.9);
  col = encode(col);
  col += (hash(gl_FragCoord.xy + 0.37) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

export const WIRE_VERTEX = /* glsl */ `
${POINT}
attribute float aPoint;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vAlong;
varying float vSide;
varying float vTurn;
void main() {
  int i = int(aPoint + 0.5);
  vec4 p = at(i);
  vec4 t = along(i);
  vec3 side = normalize(vec3(t.y, -t.x, 0.0) + vec3(1e-6, 0.0, 0.0));
  vec3 up = cross(side, t.xyz);
  up *= sign(up.z + 1e-6);
  vNormal = side * sin(position.x) + up * cos(position.x);
  vWorld = p.xyz + vNormal * p.w;
  vAlong = t.w;
  vSide = position.x;
  vTurn = turn(i);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;

export const WIRE_FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vAlong;
varying float vSide;
varying float vTurn;
uniform vec3 uMetal;
uniform vec3 uFlat;
uniform vec3 uEye;
/** Everything before this point is coming off the page. */
uniform float uLift;
/** The stretch that glows as the filament, and how hot it is. */
uniform vec3 uHot;
/** The run of current: where, how long its tail is, how hot, and which way it goes. */
uniform vec3 uPulse;
${LIGHT}

float hash(float x) { return fract(sin(x * 91.345) * 47453.5453); }
float grain(float x) { float i = floor(x); float f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }

/** A white studio at the end of the day: one long window up to the left, cool light from the far side, warm floor. */
vec3 room(vec3 d) {
  vec3 key = normalize(vec3(-0.50, 0.58, 0.64));
  vec3 across = normalize(vec3(0.76, 0.65, 0.0));
  vec3 c = mix(vec3(0.075, 0.07, 0.075), vec3(0.42, 0.41, 0.41), smoothstep(0.1, 1.0, d.z));
  float toward = dot(d, key);
  // Long and narrow, so the highlight is a thin line that slides round the wire as it turns.
  float pane = smoothstep(0.13, 0.045, abs(dot(d, cross(key, across)))) * smoothstep(0.92, 0.6, abs(dot(d, across))) * step(0.0, toward);
  c += vec3(6.6, 6.4, 5.9) * pane;
  c += vec3(0.60, 0.57, 0.52) * pow(smoothstep(0.35, 1.0, toward), 2.0);
  c += vec3(0.30, 0.44, 0.66) * smoothstep(0.62, 0.98, dot(d, normalize(vec3(0.78, -0.30, 0.48))));
  c += vec3(0.62, 0.38, 0.22) * smoothstep(0.55, 1.0, dot(d, normalize(vec3(-0.25, -0.90, 0.32))));
  return c;
}

/** The colour of hot metal, from dull red to lamp white. */
vec3 heat(float h) {
  vec3 c = mix(vec3(0.75, 0.045, 0.0), vec3(1.0, 0.24, 0.03), smoothstep(0.15, 0.5, h));
  c = mix(c, vec3(1.0, 0.74, 0.44), smoothstep(0.5, 1.0, h));
  return c * h * h * 5.5;
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(uEye - vWorld);
  vec3 r = reflect(-v, n);
  float facing = clamp(dot(n, v), 0.0, 1.0);
  float light = day(vWorld.xy);
  vec3 open = sky(light);

  // Pulled through a die, so its scratches run lengthwise. They only show from close up.
  float around = vSide * 11.0;
  float drawn = (grain(around + grain(vAlong * 5.0) * 1.2) * 0.6 + grain(around * 2.3 + 9.0 + grain(vAlong * 8.0 + 3.0)) * 0.4 - 0.5) * smoothstep(0.55, 0.2, fwidth(around));
  // The inside of a tight bend sees less light, and the pliers leave a mark or two there.
  float tight = smoothstep(0.07, 0.42, abs(vTurn));
  float inside = smoothstep(-0.25, 1.0, -sign(vTurn) * sin(vSide));
  float mark = tight * smoothstep(0.62, 0.8, grain(vAlong * 210.0)) * smoothstep(0.35, 0.6, grain(vAlong * 11.0 + 2.0));
  // Never quite even: long soft changes of tone, no sparkle.
  float worn = grain(vAlong * 26.0) * 0.6 + grain(vAlong * 90.0 + 4.0) * 0.4;
  vec3 metal = uMetal * mix(0.93, 1.03, worn);
  metal = mix(metal, vec3(1.0), 0.3 * pow(1.0 - facing, 4.0));

  vec3 above = room(normalize(r + vec3(drawn * 0.30, -drawn * 0.30, (worn - 0.5) * 0.05))) * open;
  float lampAt = pool(vWorld.xy);
  // Below the horizon the wire reflects the page, darker where the two nearly touch.
  float close = smoothstep(-0.05, -0.75, r.z);
  vec3 page = uPaper * open * mix(0.55, 0.22, close) + uNight * (1.0 - light) + uPaper * WARM * lampAt * 1.2;
  vec3 seen = mix(page, above, smoothstep(-0.10, 0.10, r.z));
  // The lamp also warms the ceiling a little, which the top of the wire can see.
  seen += WARM * uLamp.w * 0.07 * smoothstep(0.0, 0.6, r.z);
  vec3 col = metal * seen * (1.0 - 0.62 * tight * inside) * (1.0 - 0.34 * mark) * (1.0 + drawn * 0.26);

  // The filament, seen in the metal around it.
  vec3 toLamp = vec3(uLamp.xy, uLamp.z + 0.02) - vWorld;
  vec3 l = normalize(toLamp);
  float shine = pow(clamp(dot(reflect(-l, n), v), 0.0, 1.0), 22.0) * 2.6 + clamp(dot(n, l), 0.0, 1.0) * 0.55;
  col += metal * WARM * shine * uLamp.w * 0.075 / (0.035 + dot(toLamp, toLamp));

  float behind = uPulse.x - vAlong;
  float run = uPulse.z * (behind > 0.0 ? exp(-behind / uPulse.y) : exp(-behind * behind / 0.0006));
  float hot = uHot.z * smoothstep(uHot.x - 0.03, uHot.x + 0.02, vAlong) * smoothstep(uHot.y + 0.03, uHot.y - 0.02, vAlong);
  float rim = mix(0.72, 1.0, facing);
  col += heat(run) * rim + heat(hot) * mix(0.9, 1.0, facing) * 2.2;

  col = mix(col, vec3(2.4, 2.25, 1.9), smoothstep(0.55, 1.0, hot) * 0.85 * (1.0 - 0.9 * smoothstep(0.1, 0.8, light)));

  // A soft shoulder, so the window and the filament roll off to white.
  col = col / (1.0 + max(0.0, max(col.r, max(col.g, col.b)) - 0.8) * 0.75);
  col = mix(col, uFlat, smoothstep(uLift - 0.5, uLift, vAlong));
  gl_FragColor = vec4(encode(col), 1.0);
}
`;
