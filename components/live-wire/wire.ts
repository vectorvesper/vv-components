/**
 * Live Wire — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { FILAMENT, type Outline } from "./objects";

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
export const between = (p: number, a: number, b: number) => smoother(clamp01((p - a) / (b - a)));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** An even speed with soft ends, for long moves that should not rush through their middle. */
export function even(p: number, a: number, b: number, soft = 0.3) {
  const x = clamp01((p - a) / (b - a));
  const ramp = (v: number) => {
    const u = Math.min(1, v / soft);
    return soft * (u * u * u - (u * u * u * u) / 2);
  };
  const run = x < soft ? ramp(x) : x > 1 - soft ? 1 - soft - ramp(1 - x) : x - soft / 2;
  return run / (1 - soft);
}

/** The opening and the ending, in steps. A step is one object. */
const OPEN = 0.3;
const CLOSE = 1.55;
/** One journey between two steps is taken close up, and gets this much more scroll. */
const CLOSE_UP = 0.62;
export const closest = (steps: number) => (steps < 2 ? 0 : Math.min(3, steps));
export const span = (steps: number) => OPEN + steps + CLOSE + (steps < 2 ? 0 : CLOSE_UP);

/** Everything that moves, as a plain function of how far the story has run. */
export function score(p: number, steps: number) {
  const t = p * span(steps);
  const near = closest(steps);
  const more = (k: number) => (k === near ? CLOSE_UP : 0);
  const at = (k: number) => t - OPEN - (k - 1) - (near && k >= near ? CLOSE_UP : 0);
  const last = steps + 1;
  const e = at(last);
  let camera = 0;
  for (let k = 1; k <= last; k++) camera += between(at(k), -0.02 - more(k), 0.35);
  return {
    /** How far down the page, in screens. */
    camera,
    /** The rule comes off the page, left to right. */
    lift: even(t, 0.05, 0.36),
    /** The tail leaves the first line. */
    tail: between(at(1), 0, 0.4),
    /** The tip's run from one resting place to the next. */
    // Slow to start, so the page keeps up with it down the margin, then quick across the row.
    head: (k: number) => smoother(clamp01((at(k) + 0.04 + more(k)) / ((k === last ? 0.52 : 0.48) + more(k))) ** 1.45),
    /** How close the camera has gone to the wire's tip. */
    close: near ? between(at(near), -CLOSE_UP + 0.02, -0.24) * (1 - between(at(near), 0.02, 0.42)) : 0,
    /** On the way there, a glow that catches up with the tip. */
    chase: near ? even(at(near), -CLOSE_UP + 0.16, 0.12, 0.2) : 0,
    bend: (k: number) => (k === last ? even(e, 0.36, 0.94) : even(at(k), 0.26, 0.77)),
    straighten: (k: number) => (k === last ? 0 : even(at(k), 0.86, 1.32)),
    /** Whether a step's words are still to come (1), on the page (0) or gone (-1). */
    words: (k: number) => (at(k) < 0.33 ? 1 : at(k) < 0.95 ? 0 : -1),
    /** The glow that runs along a row, 0 to 1, and how strong it is. */
    pulse: (k: number) => (k === last ? even(e, 0.78, 1.08, 0.2) : even(at(k), 0.58, 1, 0.2)),
    dusk: between(e, 0.99, 1.4),
    lamp: between(e, 1.05, 1.28),
    closing: between(e, 1.12, 1.5),
  };
}
export type Score = ReturnType<typeof score>;

/** A shape at its size on the page: positions, headings, and how high each point sits off the paper. */
interface Bent {
  n: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  /** Distance along the wire. */
  s: Float32Array;
  /** Heading of the piece that starts at each point, and the turn made at it. */
  heading: Float32Array;
  turn: Float32Array;
  /** How gently each bend settles, against the rest. A coil is wound tight as it goes. */
  soft: Float32Array;
  length: number;
  /** First and last point of the filament, in the bulb only. */
  hot: [number, number] | null;
}

export interface Row {
  /** 1 runs to the right, -1 to the left. */
  dir: number;
  /** Height of the line on the page. */
  y: number;
  /** Middle of the object. */
  x: number;
  bent: Bent | null;
}

export interface Plan {
  aspect: number;
  tall: boolean;
  /** Half the wire's thickness. */
  r: number;
  /** How far from the middle the wire runs down the margin into each row. */
  edges: number[];
  corner: number;
  rule: { from: number; to: number };
  /** Where an object's line sits on the screen, from the top. */
  line: number;
  rows: Row[];
  /** The middle of the filament. */
  lamp: [number, number, number];
}

const SPACING = 0.0052;
/** Resting height of the wire's middle over the paper, in half thicknesses. */
const HOVER = 2.3;
/** Objects lean off the page: height gained per unit of their own height. */
const LEAN = 0.105;

function bendShape(shape: Outline, scale: number, r: number, filament: boolean): Bent {
  const length = shape.length * scale;
  const n = Math.max(8, Math.round(length / SPACING));
  const raw = (i: number, from: Float32Array) => {
    const at = (Math.min(n, Math.max(0, i)) / n) * (from.length - 1);
    const j = Math.min(from.length - 2, Math.floor(at));
    return mix(from[j], from[j + 1], at - j) * scale;
  };
  const x = new Float32Array(n + 1);
  const y = new Float32Array(n + 1);
  // Metal can't turn on the spot. Blurring along the wire gives every corner a radius.
  const wide = (r * 1.45) / SPACING;
  const reach = Math.ceil(wide * 2.6);
  for (let i = 0; i <= n; i++) {
    const room = Math.min(reach, i, n - i);
    let sum = 0;
    for (let k = -room; k <= room; k++) {
      const w = Math.exp((-0.5 * k * k) / (wide * wide));
      x[i] += raw(i + k, shape.x) * w;
      y[i] += raw(i + k, shape.y) * w;
      sum += w;
    }
    x[i] = x[i] / sum - shape.middle * scale;
    y[i] /= sum;
  }
  const s = new Float32Array(n + 1);
  const heading = new Float32Array(n + 1);
  const turn = new Float32Array(n + 1);
  for (let i = 0; i < n; i++) {
    s[i + 1] = s[i] + Math.hypot(x[i + 1] - x[i], y[i + 1] - y[i]);
    const now = Math.atan2(y[i + 1] - y[i], x[i + 1] - x[i]);
    const before = i ? heading[i - 1] : 0;
    turn[i] = now - before - Math.round((now - before) / (Math.PI * 2)) * Math.PI * 2;
    heading[i] = before + turn[i];
  }
  heading[n] = heading[n - 1];
  // Where the wire meets itself, the later strand climbs over the earlier one.
  const hop = new Float32Array(n + 1);
  const near = r * 1.5;
  // Lying flat it climbs gently, and stays up from one crossing to the next, which keeps a round shape round.
  const spread = shape.flat ? 56 : 14;
  const skip = Math.ceil((r * 5) / SPACING);
  for (let i = skip; i <= n; i++) {
    for (let j = 0; j < i - skip; j++) {
      const d = Math.hypot(x[i] - x[j], y[i] - y[j]);
      if (d > 0.04) {
        j += Math.floor((d - 0.02) / SPACING);
        continue;
      }
      if (d > near) continue;
      for (let k = -spread; k <= spread; k++) {
        const at = i + k;
        if (at >= 0 && at <= n) hop[at] = Math.max(hop[at], r * 2.15 * Math.exp((-6 * k * k) / (spread * spread)));
      }
    }
  }
  const z = new Float32Array(n + 1);
  const top = shape.height * scale;
  for (let i = 0; i <= n; i++) z[i] = r * HOVER + (shape.flat ? 0.3 : 1) * LEAN * (Math.max(0, y[i]) / top) ** 1.7 + hop[i];
  let hot: Bent["hot"] = null;
  if (filament) {
    const inside = (i: number) => {
      const u = x[i] / scale + shape.middle;
      const v = -y[i] / scale;
      return u > FILAMENT.x0 && u < FILAMENT.x1 && v > FILAMENT.y0 && v < FILAMENT.y1;
    };
    let a = 0;
    while (a < n && !inside(a)) a++;
    let b = n;
    while (b > a && !inside(b)) b--;
    hot = [a, b];
  }
  const soft = new Float32Array(n + 1).fill(1);
  if (hot) {
    const [a, b] = hot;
    for (let i = 0; i <= n; i++) soft[i] = 1 - 0.82 * between(s[i], s[a] - 0.1, s[a]) * (1 - between(s[i], s[b], s[b] + 0.1));
  }
  return { n, x, y, z, s, heading, turn, soft, length: s[n], hot };
}

export function plan(width: number, height: number, rule: { from: number; to: number; y: number }, shapes: readonly Outline[], gauge: number): Plan {
  const aspect = width / height;
  const tall = aspect < 0.9;
  const r = (tall ? 0.0043 : 0.0063) * gauge;
  const edge = aspect / 2 - Math.max(0.018 * aspect, 0.014);
  const corner = tall ? 0.04 : 0.05;
  const line = tall ? 0.53 : 0.76;
  const size = tall ? 0.42 : 0.63;
  const most = aspect * (tall ? 0.8 : 0.43);
  const last = shapes.length;
  const edges = shapes.map(() => edge).concat(edge);
  const rows: Row[] = [{ dir: 1, y: 0.5 - rule.y, x: 0, bent: null }];
  rule = { ...rule, to: Math.min(rule.to, edge - corner - 0.002) };
  shapes.forEach((shape, i) => {
    const k = i + 1;
    const dir = k % 2 ? -1 : 1;
    const side = k === last ? 1 : -dir;
    // On a wide screen the second one is let off the edge of the page.
    const off = !tall && k === 2 && k !== last;
    if (off) edges[k] = aspect / 2 + 0.24;
    const x = tall ? 0 : side * (off ? aspect * 0.5 - 0.17 : aspect * 0.235);
    // Small enough that its run in and out fits between the margins.
    const room = edges[k] - corner - 0.004 - Math.abs(x);
    const scale = Math.min((size * shape.size) / shape.height, most / shape.width, room / Math.max(shape.middle, k === last ? 0 : shape.x[shape.x.length - 1] - shape.middle));
    rows.push({ dir, y: -k + 0.5 - line, x, bent: bendShape(shape, scale, r, k === last) });
  });
  const bulb = rows[last];
  const lamp: Plan["lamp"] = [0, 0, 0];
  if (bulb.bent?.hot) {
    const { x, y, z, hot } = bulb.bent;
    const mid = Math.round((hot[0] + hot[1]) / 2);
    lamp.splice(0, 3, bulb.x + (bulb.dir * (x[hot[0]] + x[hot[1]])) / 2, bulb.y + y[mid], z[mid]);
  }
  return { aspect, tall, r, edges, corner, rule, line, rows, lamp };
}

export const MOST = 2048;

/** The wire as drawn this frame: a run of points with a thickness and a distance along it. */
export class Wire {
  /** Three rows: x, y, z and half thickness of each point; its direction and distance along; how sharply it turns. */
  readonly data = new Float32Array(MOST * 12);
  count = 0;
  length = 0;
  /** Distance along the wire where each drawn row starts and ends. */
  readonly starts = new Map<number, number>();
  readonly ends = new Map<number, number>();
  hot: [number, number] = [-9, -9];
  /** How far along the wire has started to come off the page. */
  lift = 1e3;

  private add(x: number, y: number, z: number) {
    if (this.count >= MOST - 8) return;
    const i = this.count * 4;
    const d = this.data;
    if (this.count) {
      const step = Math.hypot(x - d[i - 4], y - d[i - 3], z - d[i - 2]);
      if (step < 1e-5) return;
      this.length += step;
    }
    d[i] = x;
    d[i + 1] = y;
    d[i + 2] = z;
    d[MOST * 4 + i + 3] = this.length;
    this.count++;
  }

  private line(x0: number, y0: number, x1: number, y1: number, z: number, most = Infinity) {
    const full = Math.hypot(x1 - x0, y1 - y0);
    const go = Math.min(full, most);
    if (go <= 0) return;
    const n = Math.max(1, Math.ceil(go / 0.05));
    for (let i = 0; i <= n; i++) {
      const t = ((go / full) * i) / n;
      this.add(mix(x0, x1, t), mix(y0, y1, t), z);
    }
  }

  /** A quarter turn from one heading to the other. */
  private corner(x: number, y: number, r: number, inX: number, inY: number, outX: number, outY: number, z: number, most = Infinity) {
    const angle = Math.min(1, most / ((r * Math.PI) / 2)) * (Math.PI / 2);
    if (angle <= 0) return;
    const n = Math.max(2, Math.ceil(angle * 9));
    for (let i = 0; i <= n; i++) {
      const a = (angle * i) / n;
      this.add(x + r * (inX * Math.sin(a) + outX * (1 - Math.cos(a))), y + r * (inY * Math.sin(a) + outY * (1 - Math.cos(a))), z);
    }
  }

  /** The loose wire between a bend and the line it returns to. It lifts off the paper as it swings. */
  private loose(a: [number, number, number, number], b: [number, number, number, number], swing: number, bow: number, stiff: number, dir: number, x: number, y: number) {
    const gap = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Pointing the wrong way, it needs more room to come round.
    const wrong = 0.5 - 0.5 * Math.cos(a[2] - b[2]);
    const pull = (gap * (1 + 0.3 * wrong) + 0.1 * wrong) * stiff;
    // It goes on turning the way it was last bent, so it loops round and never folds flat.
    const side = bow * wrong * (0.07 + 0.22 * gap) * stiff;
    const sideX = -Math.sin(b[2]) * side;
    const sideY = Math.cos(b[2]) * side;
    const n = Math.max(4, Math.ceil((gap + 0.3 * swing) / 0.014));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const h0 = 2 * t3 - 3 * t2 + 1;
      const h1 = t3 - 2 * t2 + t;
      const h2 = 1 - h0;
      const h3 = t3 - t2;
      const px = h0 * a[0] + h1 * Math.cos(a[2]) * pull + h2 * b[0] + h3 * Math.cos(b[2]) * pull;
      const py = h0 * a[1] + h1 * Math.sin(a[2]) * pull + h2 * b[1] + h3 * Math.sin(b[2]) * pull;
      const z = mix(a[3], b[3], smoother(t)) + swing * 0.045 * Math.sin(Math.PI * t) ** 2;
      const belly = Math.sin(Math.PI * t) ** 2;
      this.add(x + dir * (px + sideX * belly), y + py + sideY * belly, z);
    }
  }

  build(p: Plan, now: Score) {
    this.count = 0;
    this.length = 0;
    this.starts.clear();
    this.ends.clear();
    this.hot = [-9, -9];
    this.lift = 1e3;
    const { rows, edges, corner: c, r } = p;
    const rest = r * HOVER;
    const last = rows.length - 1;
    const camera = -now.camera;
    const arc = (c * Math.PI) / 2;
    const hang = 0.1;
    // The row the tip is on.
    let tip = 1;
    while (tip < last && now.head(tip + 1) > 0) tip++;
    let first = 0;
    while (first < tip && rows[first].y > camera + 0.66) first++;

    if (first === 0) {
      const { from, to } = p.rule;
      const edge = edges[1];
      const y = rows[0].y;
      const tail = mix(from, edge - c, now.tail);
      const run = now.head(1);
      const before = edge - c - to;
      const reach = run * this.distance(p, 1);
      const x1 = Math.min(edge - c, to + reach);
      const rising = now.lift * (edge - from + 0.5);
      this.lift = now.lift < 1 ? rising - (tail - from) : 1e3;
      const lifted = (x: number) => rest * between(rising - (x - from), 0, 0.5);
      for (const k of [0, 0.1, 0.35, 0.7, 1]) this.add(Math.min(x1, tail + r * k), y, lifted(tail));
      const n = Math.max(2, Math.ceil((x1 - tail) / 0.03));
      for (let i = 1; i <= n; i++) {
        const x = mix(tail + r, x1, i / n);
        this.add(x, y, lifted(x));
      }
      if (reach > before) this.corner(edge - c, y, c, 1, 0, 0, -1, rest, reach - before);
      if (reach > before + arc && tip >= 1) this.upright(p, 1, reach - before - arc);
    } else {
      const above = rows[first - 1];
      const x = above.dir * edges[first];
      const from = Math.min(above.y - c, camera + 0.66);
      this.line(x, from, x, rows[first].y + c, rest, first === tip ? this.travelled(p, now, tip) - (above.y - c - from) : Infinity);
    }

    for (let k = Math.max(1, first); k <= tip; k++) {
      const row = rows[k];
      const above = rows[k - 1];
      const run = k < tip ? Infinity : this.travelled(p, now, k) - (above.y - row.y - 2 * c);
      if (k > first && k > 1) this.upright(p, k, k < tip ? Infinity : this.travelled(p, now, k));
      if (run <= 0) break;
      const inX = above.dir * edges[k];
      this.corner(inX, row.y + c, c, 0, -1, row.dir, 0, rest, run);
      if (run <= arc) break;
      this.starts.set(k, this.length);
      this.row(p, now, k, run - arc, rest);
      this.ends.set(k, this.length);
      const across = edges[k] + (edges[k + 1] ?? 0) - 2 * c;
      if (k === last || run - arc <= across) break;
      this.corner(row.dir * (edges[k + 1] - c), row.y, c, row.dir, 0, 0, -1, rest, run - arc - across);
      if (k === tip && run > arc * 2 + across) {
        const x = row.dir * edges[k + 1];
        this.line(x, row.y - c, x, row.y - c - 9, rest, Math.min(hang, run - arc * 2 - across));
      }
    }
    this.finish(p);
  }

  /** The point a given distance along. */
  point(s: number): [number, number] {
    const d = this.data;
    const along = MOST * 4 + 3;
    let a = 0;
    let b = this.count - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (d[along + m * 4] < s) a = m;
      else b = m;
    }
    const from = d[along + a * 4];
    const t = clamp01((s - from) / Math.max(1e-6, d[along + b * 4] - from));
    return [mix(d[a * 4], d[b * 4], t), mix(d[a * 4 + 1], d[b * 4 + 1], t)];
  }

  /** Down the margin from row k - 1 to row k. */
  private upright(p: Plan, k: number, most: number) {
    const above = p.rows[k - 1];
    const x = above.dir * p.edges[k];
    this.line(x, above.y - p.corner, x, p.rows[k].y + p.corner, p.r * HOVER, most);
  }

  /** How far the tip travels on its way to its resting place under row k. */
  private distance(p: Plan, k: number) {
    const c = p.corner;
    const arc = (c * Math.PI) / 2;
    const down = p.rows[k - 1].y - p.rows[k].y - 2 * c;
    const across = k === p.rows.length - 1 ? p.edges[k] - c + p.aspect / 2 + 0.12 : p.edges[k] + p.edges[k + 1] - 2 * c + arc + 0.1;
    return (k === 1 ? p.edges[1] - c - p.rule.to + arc : -0.1) + down + arc + across;
  }

  /** How far the tip is past the top of the upright that leads to row k. */
  private travelled(p: Plan, now: Score, k: number) {
    const gone = now.head(k) * this.distance(p, k);
    return k === 1 ? gone - (p.edges[1] - p.corner - p.rule.to) - (p.corner * Math.PI) / 2 : gone + 0.1;
  }

  private row(p: Plan, now: Score, k: number, run: number, rest: number) {
    const row = p.rows[k];
    const { dir, y, x: middle } = row;
    const last = k === p.rows.length - 1;
    // Along the row in its own direction, measured from the object's middle.
    const from = -(p.edges[k] - p.corner) - dir * middle;
    const to = (last ? p.aspect / 2 + 0.12 : p.edges[k + 1] - p.corner) - dir * middle;
    const head = Math.min(to, from + run);
    const bent = row.bent;
    const formed = now.bend(k);
    const undone = now.straighten(k);
    const flat = (a: number, b: number) => {
      if (b > a) this.line(middle + dir * a, y, middle + dir * b, y, rest);
    };
    if (!bent || formed <= 0 || undone >= 1) {
      flat(from, head);
      return;
    }
    const { n, s, heading, turn, length } = bent;
    /** How long a stretch of wire is still settling behind the bend. */
    const settle = (undone > 0 ? 0.18 : bent.hot ? 0.09 : 0.115) * length;
    const reach = 0.2;
    if (undone <= 0) {
      const at = formed * (length + settle);
      flat(from, bent.x[0]);
      let px = bent.x[0];
      let py = bent.y[0];
      let pz = bent.z[0];
      let angle = 0;
      let i = 0;
      let exact = true;
      for (; i < n && s[i] < at; i++) {
        const g = settled((at - s[i]) / (settle * bent.soft[i]));
        if (g !== 1) exact = false;
        angle += turn[i] * g;
        // The last piece is only part of a step, so the bend moves evenly and not a point at a time.
        const part = Math.min(1, (at - s[i]) / (s[i + 1] - s[i]));
        const step = (s[i + 1] - s[i]) * part;
        if (exact) {
          px = mix(bent.x[i], bent.x[i + 1], part);
          py = mix(bent.y[i], bent.y[i + 1], part);
        } else {
          px += Math.cos(angle) * step;
          py += Math.sin(angle) * step;
        }
        pz = mix(bent.z[i], bent.z[i + 1], part);
        this.add(middle + dir * px, y + py, pz);
        if (bent.hot) {
          if (i === bent.hot[0]) this.hot[0] = this.length;
          if (i <= bent.hot[1]) this.hot[1] = this.length;
        }
      }
      const outX = Math.min(head, bent.x[n] + reach);
      const swing = clamp01(Math.hypot(px - outX, py) * 4) * clamp01((1 - formed) * 8) * clamp01(formed * 8);
      this.loose([px, py, angle, pz], [outX, 0, 0, rest], swing, bowAt(bent, at - settle * 0.4), coiled(bent, at - settle * 0.4), dir, middle, y);
      flat(outX, head);
    } else {
      const at = undone * (length + settle) - settle;
      // Walk back from the far end, which stays put.
      let i = n;
      let px = bent.x[n];
      let py = bent.y[n];
      let pz = bent.z[n];
      let angle = heading[n - 1];
      let exact = true;
      const back: number[] = [];
      for (; i > 0 && s[i] > at; i--) {
        if (i < n) {
          const g = settled((s[i] - at) / settle);
          if (g !== 1) exact = false;
          angle -= turn[i] * g;
        }
        const part = Math.min(1, (s[i] - at) / (s[i] - s[i - 1]));
        const step = (s[i] - s[i - 1]) * part;
        if (exact) {
          px = mix(bent.x[i], bent.x[i - 1], part);
          py = mix(bent.y[i], bent.y[i - 1], part);
        } else {
          px -= Math.cos(angle) * step;
          py -= Math.sin(angle) * step;
        }
        pz = mix(bent.z[i], bent.z[i - 1], part);
        back.push(px, py, pz);
      }
      const inX = Math.max(from, bent.x[0] - reach);
      flat(from, inX);
      const swing = clamp01(Math.hypot(px - inX, py) * 4) * clamp01((1 - undone) * 8) * clamp01(undone * 8);
      this.loose([inX, 0, 0, rest], [px, py, angle, pz], swing, bowAt(bent, at + settle * 0.6) * 0.5, 0.75, dir, middle, y);
      for (let j = back.length - 3; j >= 0; j -= 3) this.add(middle + dir * back[j], y + back[j + 1], back[j + 2]);
      flat(bent.x[n], head);
    }
  }

  /** Round off both ends, then work out the direction and thickness at every point. */
  private finish({ r }: Plan) {
    const d = this.data;
    const second = MOST * 4;
    // The tip: put enough points in its last half thickness to look turned.
    let n = this.count;
    if (n > 2) {
      const end = this.length;
      while (n > 2 && end - d[second + (n - 2) * 4 + 3] < r * 1.02) n--;
      const a = (n - 2) * 4;
      const b = (this.count - 1) * 4;
      const from = [d[a], d[a + 1], d[a + 2], d[second + a + 3]];
      const to = [d[b], d[b + 1], d[b + 2], end];
      this.count = n - 1;
      for (const k of [1, 0.7, 0.35, 0.1, 0]) {
        const t = (end - r * k - from[3]) / Math.max(1e-6, end - from[3]);
        const i = this.count * 4;
        for (let j = 0; j < 3; j++) d[i + j] = mix(from[j], to[j], t);
        d[second + i + 3] = end - r * k;
        this.count++;
      }
      n = this.count;
    }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 4;
      const b = Math.min(n - 1, i + 1) * 4;
      const x = d[b] - d[a];
      const y = d[b + 1] - d[a + 1];
      const z = d[b + 2] - d[a + 2];
      const l = Math.hypot(x, y, z) || 1;
      const o = second + i * 4;
      d[o] = x / l;
      d[o + 1] = y / l;
      d[o + 2] = z / l;
      const s = d[o + 3];
      const e = Math.min(1, Math.min(s, this.length - s) / r);
      const hot = this.hot[1] > this.hot[0] ? clamp01((s - this.hot[0]) / 0.03 + 0.5) * clamp01((this.hot[1] - s) / 0.03 + 0.5) : 0;
      d[i * 4 + 3] = r * Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e))) * (1 - 0.42 * smoother(hot));
    }
    // How sharply it turns at each point, over about its own thickness, positive to the left.
    for (let i = 0; i < n; i++) {
      const a = second + Math.max(0, i - 1) * 4;
      const b = second + Math.min(n - 1, i + 1) * 4;
      const by = Math.max(1e-5, d[b + 3] - d[a + 3]);
      d[MOST * 8 + i * 4] = ((d[a] * d[b + 1] - d[a + 1] * d[b]) / by) * r;
    }
  }
}

/** Which way the wire has just been turning, from -1 to 1. */
function bowAt(bent: Bent, s: number) {
  let sum = 0;
  let weight = 0;
  for (let i = 0; i < bent.n; i += 2) {
    const d = (bent.s[i] - s) / 0.26;
    if (Math.abs(d) > 2) continue;
    const w = Math.exp(-d * d);
    sum += (bent.turn[i] + bent.turn[i + 1]) * w;
    weight += w;
  }
  return weight ? Math.tanh(sum * 0.6) : 0;
}

/** The loose end hardly swings while the filament is being wound: a coil that small turns it too fast to follow. */
function coiled(bent: Bent, s: number) {
  if (!bent.hot) return 1;
  const inside = between(s, bent.s[bent.hot[0]] - 0.16, bent.s[bent.hot[0]]) * (1 - between(s, bent.s[bent.hot[1]] + 0.02, bent.s[bent.hot[1]] + 0.2));
  return 1 - 0.88 * inside;
}

/** How far a bend has gone once the front has passed it: over by a little, then home. */
function settled(x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const over = clamp01((x - 0.3) / 0.7);
  return smoother(Math.min(1, x / 0.6)) + 0.085 * Math.sin(Math.PI * over) ** 2 * Math.cos(Math.PI * over * 0.9);
}
