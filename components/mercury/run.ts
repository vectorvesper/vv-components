/**
 * Mercury — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
/**
 * The run of the metal, worked out once from a fixed seed and then played back
 * by scroll, so it is the same every time and the same backwards.
 * One unit is half the height of the stage. The page lies flat, x right, y up.
 */
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const between = (p: number, a: number, b: number) => {
  const x = clamp01((p - a) / (b - a));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Seconds of movement in the whole run. */
const SECONDS = 6.6;
const STEP = 1 / 180;
export const FRAMES = 264;
/** Numbers kept for each drop in each frame: place, radius, and which way it is pulled out of round. */
export const KEEP = 5;

/** How far the tray leans at `u` through the run: over, then a little past level as it comes back, then flat. */
export const lean = (u: number) => between(u, 0, 0.2) - 1.2 * between(u, 0.43, 0.65) + 0.2 * between(u, 0.64, 0.82);

export interface Site {
  x: number;
  y: number;
  /** Half the logo's width and height. */
  w: number;
  h: number;
}

export interface Pool {
  x: number;
  y: number;
  a: number;
  b: number;
}

/** The edges of the sheet the metal is on. */
export interface Tray {
  side: number;
  top: number;
  bottom: number;
}

export interface Run {
  count: number;
  /** The first drops are the ones that become logos, in the order of the logos. */
  frames: Float32Array;
  /** Downhill, as a unit vector. */
  down: [number, number];
  pool: Pool;
}

const FREE = 0;
const CORE = 1;
const THREAD = 2;

export async function rehearse(sites: readonly Site[], pool: Pool, down: [number, number], tray: Tray, rest: () => Promise<void> = async () => {}): Promise<Run> {
  let seed = 90127;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const cores = sites.length;
  const scale = Math.sqrt((pool.a * pool.b) / 0.42);
  const share = scale * Math.sqrt(6 / cores);

  const x: number[] = [];
  const y: number[] = [];
  const vx: number[] = [];
  const vy: number[] = [];
  /** Radius squared, which is what drops give each other when they join. */
  const area: number[] = [];
  const kind: number[] = [];
  const late: number[] = [];
  const e: [number, number, number, number][] = [];
  const add = (px: number, py: number, r: number, k: number) => {
    x.push(px);
    y.push(py);
    vx.push(0);
    vy.push(0);
    area.push(r * r);
    kind.push(k);
    late.push(random());
    e.push([0, 0, 0, 0]);
    return x.length - 1;
  };

  // No two of the big ones start the same size or level with each other.
  const sizes = [1.12, 0.78, 1.0, 0.72, 1.05, 0.88, 0.7, 1.06, 0.82, 0.94];
  const wide = pool.a > pool.b;
  for (let i = 0; i < cores; i++) {
    const s = ((i + 0.5) / cores) * 2 - 1;
    const across = 0.84 * s + (random() - 0.5) * 0.1;
    const room = Math.sqrt(1 - across * across);
    const other = (i & 1 ? -0.42 : 0.3) * room + (random() - 0.5) * 0.2;
    add(pool.x + (wide ? across : other) * pool.a, pool.y + (wide ? other : across) * pool.b, 0.165 * share * sizes[i % sizes.length], CORE);
  }
  for (let i = 0; i < 96; i++) {
    const q = random() * Math.PI * 2;
    const d = Math.sqrt(random()) * 0.93;
    const r = i < 22 ? 0.034 + 0.046 * random() : 0.012 + 0.038 * random() * random();
    const inside = Math.min(d, 1 - (r / Math.min(pool.a, pool.b)) * 0.9);
    add(pool.x + Math.cos(q) * inside * pool.a, pool.y + Math.sin(q) * inside * pool.b, r * scale, FREE);
  }

  /** Threads of metal drawn out between two drops until they snap. */
  interface Thread {
    a: number;
    b: number;
    at: number[];
    thick: number;
    limit: number;
    pinch: number;
    whole: boolean;
  }
  const threads: Thread[] = [];
  const BEADS = 15;
  const tie = (a: number, b: number, thick: number, limit: number) => {
    const at: number[] = [];
    for (let k = 0; k < BEADS; k++) at.push(add(x[a], y[a], thick, THREAD));
    threads.push({ a, b, at, thick, limit, pinch: 0.22 + 0.56 * random(), whole: true });
  };
  for (let i = 0; i + 1 < cores; i++) tie(i, i + 1, (0.045 + 0.035 * random()) * scale, (0.3 + 0.34 * random()) * scale);
  for (let i = 0; i < Math.min(5, cores); i++) {
    let near = -1;
    let best = 1e9;
    for (let k = cores; k < cores + 12; k++) {
      if (threads.some((t) => t.b === k)) continue;
      const d = Math.hypot(x[k] - x[i], y[k] - y[i]) - (y[k] - y[i]) * down[1] * -0.6;
      if (d < best) {
        best = d;
        near = k;
      }
    }
    if (near > 0) tie(i, near, (0.026 + 0.03 * random()) * scale, (0.26 + 0.4 * random()) * scale);
  }

  const count = x.length;
  const frames = new Float32Array(FRAMES * count * KEEP);
  const goal = sites.map((_, i) => i);
  const steps = Math.round(SECONDS / STEP);
  const every = steps / (FRAMES - 1);
  let kept = 0;
  let chosen = false;

  for (let n = 0; n <= steps; n++) {
    if (!(n & 7)) await rest();
    const u = n / steps;
    if (n >= kept * every - 0.5 && kept < FRAMES) {
      for (let i = 0; i < count; i++) {
        const o = (kept * count + i) * KEEP;
        frames[o] = x[i];
        frames[o + 1] = y[i];
        frames[o + 2] = Math.sqrt(Math.max(0, area[i]));
        frames[o + 3] = e[i][0];
        frames[o + 4] = e[i][1];
      }
      kept++;
    }
    const tip = lean(u);
    const gx = down[0] * tip;
    const gy = down[1] * tip;

    // As the tray comes back, each big drop makes for the place it is already heading towards.
    if (!chosen && u > 0.43) {
      chosen = true;
      const cost = (i: number, s: number) => (x[i] + vx[i] * 0.45 - sites[s].x) ** 2 + (y[i] + vy[i] * 0.45 - sites[s].y) ** 2;
      for (let round = 0, better = true; better && round < 40; round++) {
        better = false;
        for (let i = 0; i < cores; i++) {
          for (let k = i + 1; k < cores; k++) {
            if (cost(i, goal[k]) + cost(k, goal[i]) < cost(i, goal[i]) + cost(k, goal[k]) - 1e-9) {
              [goal[i], goal[k]] = [goal[k], goal[i]];
              better = true;
            }
          }
        }
      }
    }

    const pull = between(u, 0.42, 0.78);
    const apart = between(u, 0.05, 0.3);
    const join = between(u, 0.2, 0.34);
    const ax = new Float64Array(count);
    const ay = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      if (kind[i] === THREAD || area[i] <= 0) continue;
      const r = Math.sqrt(area[i]);
      const size = r / (0.17 * scale);
      // Big drops run away with themselves, small ones cling to the page until it leans far enough.
      const drag = 1.5 + 1.25 / (size + 0.12);
      const cling = kind[i] === CORE ? 1 : clamp01((Math.abs(tip) - 0.95 * clamp01((0.36 - size) * 4) * (0.4 + 0.75 * late[i])) * 4);
      const heavy = 1.9 * (0.55 + 0.9 * late[i]);
      ax[i] += gx * heavy * cling - vx[i] * drag;
      ay[i] += gy * heavy * cling - vy[i] * drag;
      if (kind[i] === CORE && chosen) {
        const to = sites[goal[i]];
        const k = 26 * pull;
        const c = 2 * Math.sqrt(k) * 0.92 * pull;
        ax[i] += (to.x - x[i]) * k - vx[i] * c - gx * heavy * pull;
        ay[i] += (to.y - y[i]) * k - vy[i] * c - gy * heavy * pull;
      }
      if (kind[i] === FREE) {
        const own = between(u, 0.7 + 0.13 * late[i], 0.8 + 0.13 * late[i]);
        if (own > 0) {
          let near = 0;
          let best = 1e9;
          for (let k = 0; k < cores; k++) {
            const d = Math.hypot(x[k] - x[i], y[k] - y[i]) - Math.sqrt(area[k]);
            if (d < best) {
              best = d;
              near = k;
            }
          }
          const dx = x[near] - x[i];
          const dy = y[near] - y[i];
          const d = Math.hypot(dx, dy) + 1e-6;
          // Slow to notice, then quick: it speeds up all the way in.
          const f = own * (1.6 + 1.7 / (Math.max(best, 0) + 0.14)) * (u > 0.86 ? 1 + 40 * (u - 0.86) : 1);
          ax[i] += (dx / d) * f - gx * heavy * cling * own;
          ay[i] += (dy / d) * f - gy * heavy * cling * own;
        }
      }
    }

    const loose: number[] = [];
    for (let i = 0; i < count; i++) if (kind[i] !== THREAD && area[i] > 0) loose.push(i);
    for (let one = 0; one < loose.length; one++) {
      const i = loose[one];
      for (let other = one + 1; other < loose.length; other++) {
        const k = loose[other];
        if (area[i] <= 0) break;
        if (area[k] <= 0) continue;
        const dx = x[k] - x[i];
        const dy = y[k] - y[i];
        const d2 = dx * dx + dy * dy;
        const ri = Math.sqrt(area[i]);
        const rk = Math.sqrt(area[k]);
        const reach = (ri + rk) * 1.4;
        if (d2 > reach * reach) continue;
        const d = Math.sqrt(d2) + 1e-6;
        const nx = dx / d;
        const ny = dy / d;
        if (kind[i] === CORE && kind[k] === CORE) {
          const f = (1 - d / reach) * 14 * apart;
          const all = area[i] + area[k];
          ax[i] -= (nx * f * 2 * area[k]) / all;
          ay[i] -= (ny * f * 2 * area[k]) / all;
          ax[k] += (nx * f * 2 * area[i]) / all;
          ay[k] += (ny * f * 2 * area[i]) / all;
          continue;
        }
        const big = area[i] >= area[k] ? i : k;
        const small = big === i ? k : i;
        const [R, r] = big === i ? [ri, rk] : [rk, ri];
        const sign = big === i ? 1 : -1;
        const gap = d - R - r * 0.75;
        if (gap > 0.35 * r) continue;
        // Touching drops draw together, and the big one takes the small one in.
        const draw = 26 * join * clamp01(1 - gap / (0.35 * r));
        ax[small] -= sign * nx * draw * clamp01(d / R);
        ay[small] -= sign * ny * draw * clamp01(d / R);
        ax[small] += (vx[big] - vx[small]) * 7 * join;
        ay[small] += (vy[big] - vy[small]) * 7 * join;
        if (gap < 0) {
          // It goes slowly while it still shows and quickly once it is under.
          const under = 1 + 16 * clamp01((R - d) / r + 0.2);
          const give = Math.min(area[small], join * STEP * under * (area[small] * 3 + 0.0004 * scale * scale));
          const whole = area[big] + give;
          vx[big] += ((vx[small] - vx[big]) * give) / whole;
          vy[big] += ((vy[small] - vy[big]) * give) / whole;
          if (kind[big] !== CORE) {
            x[big] += ((x[small] - x[big]) * give) / whole;
            y[big] += ((y[small] - y[big]) * give) / whole;
          }
          area[big] = whole;
          area[small] -= give;
          const kick = Math.min(1.4, (give / whole) * 60);
          e[big][2] += kick * (nx * nx - ny * ny);
          e[big][3] += kick * 2 * nx * ny;
          if (area[small] < 4e-6) area[small] = 0;
        }
      }
    }

    for (const t of threads) {
      if (!t.whole) continue;
      const { a, b, at } = t;
      const dx = x[b] - x[a];
      const dy = y[b] - y[a];
      const d = Math.hypot(dx, dy) + 1e-6;
      const ra = Math.sqrt(Math.max(area[a], 0)) * 0.95;
      const rb = Math.sqrt(Math.max(area[b], 0)) * 0.95;
      const long = Math.max(0, d - ra - rb);
      // Nothing is left joined once the tray is on its way back.
      const stretch = long / (t.limit * (1 - 0.94 * between(u, 0.3, 0.47)));
      if (area[b] <= 0 || area[a] <= 0) {
        t.whole = false;
        for (const k of at) area[k] = 0;
        continue;
      }
      const tight = 1.1 * t.thick;
      ax[a] += ((dx / d) * tight * 1.5) / Math.max(area[a], 0.004) * 0.12;
      ay[a] += ((dy / d) * tight * 1.5) / Math.max(area[a], 0.004) * 0.12;
      ax[b] -= ((dx / d) * tight * 1.5) / Math.max(area[b], 0.004) * 0.12;
      ay[b] -= ((dy / d) * tight * 1.5) / Math.max(area[b], 0.004) * 0.12;
      at.forEach((k, j) => {
        const s = (j + 0.5) / BEADS;
        const along = (ra + long * s) / d;
        const sag = 0.1 * long * 4 * s * (1 - s);
        const px = x[a] + dx * along + down[0] * sag;
        const py = y[a] + dy * along + down[1] * sag;
        vx[k] = mix(vx[k], (px - x[k]) / STEP, 0.05);
        vy[k] = mix(vy[k], (py - y[k]) / STEP, 0.05);
        x[k] = px;
        y[k] = py;
        const waist = 0.5 + 0.5 * Math.pow(Math.abs(2 * s - 1), 1.6);
        const thin = 1 / Math.sqrt(1 + 2.4 * stretch);
        const nip = 1 - 0.9 * between(stretch, 0.62, 1) * Math.exp(-(((s - t.pinch) / 0.1) ** 2));
        // It gathers into lumps before it goes.
        const lumps = 1 + 0.3 * between(stretch, 0.55, 1) * Math.sin(s * 19 + t.pinch * 20);
        area[k] = (t.thick * waist * thin * nip * lumps * between(long, 0, 0.12 * scale)) ** 2;
      });
      if (stretch > 1) {
        t.whole = false;
        at.forEach((k, j) => {
          const s = (j + 0.5) / BEADS;
          const side = s < t.pinch ? -1 : 1;
          const far = Math.abs(s - t.pinch);
          // The two ends spring back; a bead or two is left where it broke.
          const back = (0.9 + 1.4 * far) * (far < 0.07 ? 0.1 : 1);
          vx[k] = vx[a] * (1 - s) + vx[b] * s + ((side * dx) / d) * back;
          vy[k] = vy[a] * (1 - s) + vy[b] * s + ((side * dy) / d) * back;
          kind[k] = FREE;
        });
      }
    }

    for (let i = 0; i < count; i++) {
      if (area[i] <= 0) continue;
      if (kind[i] !== THREAD) {
        vx[i] += ax[i] * STEP;
        vy[i] += ay[i] * STEP;
        x[i] += vx[i] * STEP;
        y[i] += vy[i] * STEP;
      }
      if (kind[i] === FREE && u > 0.93) area[i] *= 0.982;
      const r = Math.sqrt(area[i]);
      const speed = Math.hypot(vx[i], vy[i]) + 1e-6;
      if (kind[i] !== THREAD) {
        // The raised edge turns back anything that gets that far.
        const bump = (at: number, v: number, edge: number, way: number) => {
          const past = (at - edge) * way + r + 0.17;
          return past > 0 ? -way * (past * 160 + Math.max(0, v * way) * 9) * STEP : 0;
        };
        vx[i] += bump(x[i], vx[i], tray.side, 1) + bump(x[i], vx[i], -tray.side, -1);
        vy[i] += bump(y[i], vy[i], tray.top, 1) + bump(y[i], vy[i], tray.bottom, -1);
      }
      const long = Math.min(0.34, speed * 0.24) * clamp01(r / (0.05 * scale));
      const own = 15 * Math.pow((0.12 * scale) / Math.max(r, 0.03 * scale), 0.7);
      const c = (vx[i] * vx[i] - vy[i] * vy[i]) / (speed * speed);
      const s = (2 * vx[i] * vy[i]) / (speed * speed);
      const w = e[i];
      w[2] += (own * own * (long * c - w[0]) - 0.5 * own * w[2]) * STEP;
      w[3] += (own * own * (long * s - w[1]) - 0.5 * own * w[3]) * STEP;
      w[0] += w[2] * STEP;
      w[1] += w[3] * STEP;
      const most = Math.hypot(w[0], w[1]);
      if (most > 0.42) {
        w[0] *= 0.42 / most;
        w[1] *= 0.42 / most;
      }
    }
  }

  // Put the big ones in the order of the logos they turn into.
  const hold = new Float32Array(cores * KEEP);
  for (let f = 0; f < FRAMES; f++) {
    const o = f * count * KEEP;
    hold.set(frames.subarray(o, o + cores * KEEP));
    for (let i = 0; i < cores; i++) frames.set(hold.subarray(i * KEEP, (i + 1) * KEEP), o + goal[i] * KEEP);
  }
  return { count, frames, down, pool };
}

/** Reads the run at `u`, smoothly between the kept frames, into `out`. */
export function play({ frames, count }: Run, u: number, out: Float32Array) {
  const at = clamp01(u) * (FRAMES - 1);
  const f = Math.min(FRAMES - 2, Math.floor(at));
  const t = at - f;
  const wide = count * KEEP;
  const a = Math.max(0, f - 1) * wide;
  const b = f * wide;
  const c = (f + 1) * wide;
  const d = Math.min(FRAMES - 1, f + 2) * wide;
  const w0 = ((-t + 2) * t - 1) * t * 0.5;
  const w1 = ((3 * t - 5) * t * t + 2) * 0.5;
  const w2 = ((-3 * t + 4) * t + 1) * t * 0.5;
  const w3 = (t - 1) * t * t * 0.5;
  for (let i = 0; i < wide; i++) out[i] = frames[a + i] * w0 + frames[b + i] * w1 + frames[c + i] * w2 + frames[d + i] * w3;
}
