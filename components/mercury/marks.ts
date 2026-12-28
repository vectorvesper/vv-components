/**
 * Mercury — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import * as THREE from "three";

/** One logo: a plain SVG path, its size, and its name. */
export interface MercuryLogo {
  /** Path data, filled as a solid shape. Holes and separate parts are fine. */
  path: string;
  /** Width and height of the drawing, cropped tight to the shape. */
  size: [number, number];
  /** The company's name, read by screen readers. */
  alt: string;
  /** Where the logo links to. */
  href?: string;
}

/** Room round each logo, as a share of its own size. */
const ROOM = 0.42;

/** A logo's width and height once every logo has the same area, so a wide one and a square one look the same size. */
export const shape = ([w, h]: [number, number]): [number, number] => [Math.sqrt(w / h), Math.sqrt(h / w)];

export interface Sheet {
  /** Distance to the edge, height of the swell squared, and a softened distance. All in units of the logo's size. */
  texture: THREE.DataTexture;
  size: [number, number];
  cells: { x: number; y: number; w: number; h: number; dots: number }[];
}

/** Lets the page have a frame whenever the work has run for a few milliseconds. */
export function breather() {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < 6) return;
    await new Promise((next) => setTimeout(next, 0));
    since = performance.now();
  };
}

/** Squared distances along one line of the grid. */
function transform(grid: Float64Array, offset: number, stride: number, n: number, f: Float64Array, v: Uint16Array, z: Float64Array) {
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  f[0] = grid[offset];
  for (let q = 1, k = 0, s = 0; q < n; q++) {
    f[q] = grid[offset + q * stride];
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  for (let q = 0, k = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    grid[offset + q * stride] = f[r] + (q - r) * (q - r);
  }
}

/** Signed distance in pixels, negative inside, read from the drawing's soft edges. */
async function distances(alpha: Uint8ClampedArray, w: number, h: number, rest: () => Promise<void>): Promise<Float32Array> {
  const outer = new Float64Array(w * h).fill(1e20);
  const inner = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = alpha[i * 4 + 3] / 255;
    if (a === 0) continue;
    if (a === 1) {
      outer[i] = 0;
      inner[i] = 1e20;
    } else {
      const d = 0.5 - a;
      outer[i] = d > 0 ? d * d : 0;
      inner[i] = d < 0 ? d * d : 0;
    }
  }
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const v = new Uint16Array(n);
  const z = new Float64Array(n + 1);
  for (const grid of [outer, inner]) {
    for (let x = 0; x < w; x++) {
      transform(grid, x, w, h, f, v, z);
      if (!(x & 31)) await rest();
    }
    for (let y = 0; y < h; y++) {
      transform(grid, y * w, 1, w, f, v, z);
      if (!(y & 31)) await rest();
    }
  }
  return Float32Array.from(outer, (o, i) => Math.sqrt(o) - Math.sqrt(inner[i]));
}

function soften(field: Float32Array, w: number, h: number, r: number): Float32Array {
  let from = field.slice();
  let to = new Float32Array(field.length);
  const run = (stride: number, step: number, lines: number, n: number) => {
    for (let l = 0; l < lines; l++) {
      const o = l * step;
      let sum = from[o] * (r + 1);
      for (let k = 1; k <= r; k++) sum += from[o + Math.min(n - 1, k) * stride];
      for (let i = 0; i < n; i++) {
        to[o + i * stride] = sum / (2 * r + 1);
        sum += from[o + Math.min(n - 1, i + r + 1) * stride] - from[o + Math.max(0, i - r) * stride];
      }
    }
    [from, to] = [to, from];
  };
  for (let pass = 0; pass < 3; pass++) {
    run(1, w, h, w);
    run(w, 1, w, h);
  }
  return from;
}

/** Works out, for each logo, how far every place is from its edge and how metal lying in that shape would swell. */
export async function makeSheet(logos: readonly MercuryLogo[], cell: [number, number], exact: boolean): Promise<Sheet> {
  const rest = breather();
  const [cw, ch] = cell;
  const across = Math.ceil(Math.sqrt((logos.length * ch * 1.6) / cw)) || 1;
  const down = Math.ceil(logos.length / across);
  const W = across * cw;
  // Half floats leave a faint ripple in the polish, so they are only for devices that can't smooth full ones.
  const data = exact ? new Float32Array(W * down * ch * 4) : new Uint16Array(W * down * ch * 4);
  const pack = exact ? (v: number) => v : THREE.DataUtils.toHalfFloat;
  const cells: Sheet["cells"] = [];
  const canvas = document.createElement("canvas");
  canvas.width = cw * 2;
  canvas.height = ch * 2;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  for (let n = 0; n < logos.length; n++) {
    const { path, size } = logos[n];
    const [w, h] = shape(size);
    const dots = Math.min(cw / (w + 2 * ROOM), ch / (h + 2 * ROOM));
    const s = (dots * 2 * h) / size[1];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw * 2, ch * 2);
    // Row 0 is the bottom, as the texture has it.
    ctx.setTransform(s, 0, 0, -s, cw - (size[0] / 2) * s, ch + (size[1] / 2) * s);
    ctx.fill(new Path2D(path));
    // Drawn at twice the size and averaged down: single pixels are too coarse for a polished edge.
    const twice = await distances(ctx.getImageData(0, 0, cw * 2, ch * 2).data, cw * 2, ch * 2, rest);
    const far = new Float32Array(cw * ch);
    const inside: number[] = [];
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = y * 4 * cw + x * 2;
        const d = (twice[i] + twice[i + 1] + twice[i + 2 * cw] + twice[i + 2 * cw + 1]) / 8;
        far[y * cw + x] = d;
        if (d < 0 && x > 0 && y > 0 && x < cw - 1 && y < ch - 1) inside.push(y * cw + x);
      }
    }
    // A film under even pressure takes this shape: a round drop comes out as a true half ball, and nothing has a crease.
    const swell = new Float32Array(cw * ch);
    for (const i of inside) swell[i] = far[i] * far[i] * 0.5;
    for (let round = 0; round < 220; round++) {
      // Fast first, then gently, which takes out the ripple the fast rounds leave.
      const push = round < 190 ? 1.92 : 1;
      for (const i of inside) swell[i] += push * ((swell[i - 1] + swell[i + 1] + swell[i - cw] + swell[i + cw] + 1) / 4 - swell[i]);
      if (!(round & 7)) await rest();
    }
    const soft = soften(far, cw, ch, Math.max(2, Math.round(dots * 0.06)));
    const ox = (n % across) * cw;
    const oy = Math.floor(n / across) * ch;
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = y * cw + x;
        const o = ((oy + y) * W + ox + x) * 4;
        data[o] = pack(far[i] / dots);
        data[o + 1] = pack((4 * Math.max(0, swell[i])) / (dots * dots));
        data[o + 2] = pack(soft[i] / dots);
      }
    }
    cells.push({ x: ox, y: oy, w: cw, h: ch, dots });
    await rest();
  }
  const texture = new THREE.DataTexture(data, W, down * ch, THREE.RGBAFormat, exact ? THREE.FloatType : THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return { texture, size: [W, down * ch], cells };
}
