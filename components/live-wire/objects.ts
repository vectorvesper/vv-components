/**
 * Live Wire — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */

/**
 * Every object is one stroke. It arrives along the ground from the left, is
 * drawn without lifting off, and leaves along the ground to the right. Where a
 * line has to be passed twice, the two strands lie side by side, the way a wire
 * sculpture does it.
 */
interface Shape {
  d: string;
  /** Height against the other objects. */
  size: number;
  /** Lies down on the page. The others lean up off it. */
  flat?: boolean;
}

/** A coil of `loops` turns between two points on a level. */
function coil(x0: number, x1: number, y: number, loops: number, radius: number) {
  let d = "";
  const n = loops * 18;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const a = t * loops * Math.PI * 2;
    d += ` L${(x0 + (x1 - x0) * t + Math.sin(a) * radius).toFixed(2)} ${(y - (1 - Math.cos(a)) * radius).toFixed(2)}`;
  }
  return d;
}

export const OBJECTS = {
  // Lying on its bow. The wire curls once inside it for the hole.
  key: {
    d: "M0 0 L35 0 A26 26 0 0 0 60.94 -24.22 L79.63 -28.88 L82.53 -17.24 L91.26 -19.42 L88.36 -31.06 L98.06 -33.48 L101.69 -18.92 L110.43 -21.1 L106.8 -35.66 L112.62 -37.11 L108.75 -52.63 L57.07 -39.75 A26 26 0 0 0 9.77 -19.71 A8 8 0 0 0 23.09 -15.89 A8 8 0 0 0 19.74 -29.34 A8 8 0 0 0 9.77 -19.71 A26 26 0 0 0 35 0 L119.6 0",
    size: 0.97,
    flat: true,
  },
  // The rim turns up into the steam and comes back down beside itself.
  mug: {
    d: "M0 0 L78 0 L82 -60 C113 -62 111 -17 79.2 -18 L76.7 -18 L80.7 -80 L53 -80 C53 -89 62 -91 60 -99 C58 -107 51 -108 53 -116 C54 -121 48.6 -122 48 -117.5 C46 -108 53.6 -106 55 -99 C56.6 -91 47 -89 47 -80 L4 -80 L10 2.5 L88 2.5 L98 0 L105 0",
    size: 1.14,
  },
  house: {
    d: "M0 0 L38 0 L38 -32 A12 12 0 0 1 62 -32 L62 0 L96 0 L96 -51 L86 -59.8 L86 -91 L73 -91 L73 -71.2 L50 -91.5 L4 -51 L4 2.5 L97 2.5 L102 0 L105 0",
    size: 0.95,
  },
} satisfies Record<string, Shape>;

export const BULB: Shape = {
  d: `M10 0 L43 0 L43 -50 C43 -60 37 -65 37 -75${coil(37, 63, -75, 5, 3.4)} C63 -65 57 -60 57 -50 L57 -30 L65 -30 C65 -46 84 -56 84 -80 A34 34 0 0 0 16 -80 C16 -56 35 -46 35 -30 L66 -23 L34 -16 L66 -9 L36 2.5 L104 2.5 L116 0 L124 0`,
  size: 1.05,
};
/** Where the filament sits, measured from the start of the bulb's line. */
export const FILAMENT = { x0: 25.5, x1: 54.5, y0: -83, y1: -73 };

export type LiveWireObject = keyof typeof OBJECTS;

const shapeOf = (object: string): Shape => (object in OBJECTS ? OBJECTS[object as LiveWireObject] : { d: object, size: 1 });

/** A shape as evenly spaced points, before it has a size on the page. */
export interface Outline {
  x: Float32Array;
  y: Float32Array;
  length: number;
  /** The middle of the drawing, so it can be centred. */
  middle: number;
  width: number;
  height: number;
  size: number;
  flat: boolean;
}

const kept = new Map<string, Outline>();

export function outline(object: string | Shape): Outline {
  const { d, size, flat = false } = typeof object === "string" ? shapeOf(object) : object;
  const known = kept.get(d);
  if (known) return known;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const length = path.getTotalLength();
  const n = Math.max(8, Math.min(1400, Math.round(length * 1.6)));
  const x = new Float32Array(n + 1);
  const y = new Float32Array(n + 1);
  const start = path.getPointAtLength(0);
  let top = 0;
  for (let i = 0; i <= n; i++) {
    const at = path.getPointAtLength((length * i) / n);
    x[i] = at.x - start.x;
    y[i] = start.y - at.y;
    top = Math.max(top, y[i]);
  }
  // The run in and out along the ground is not part of the drawing.
  let left = Infinity;
  let right = -Infinity;
  for (let i = 0; i <= n; i++) {
    if (y[i] < top * 0.08) continue;
    left = Math.min(left, x[i]);
    right = Math.max(right, x[i]);
  }
  const made = { x, y, length, middle: (left + right) / 2, width: right - left, height: Math.max(1, top), size, flat };
  kept.set(d, made);
  return made;
}

/** The same shape for the still version, as an SVG. */
export function drawing(object: string | Shape) {
  return typeof object === "string" ? shapeOf(object).d : object.d;
}
