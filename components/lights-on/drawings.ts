/**
 * Lights On — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import * as THREE from "three";

/** The same "random" numbers every time, so the street never changes between visits. */
function dice(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

function sheet(width: number, height: number, read = false) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext("2d", { willReadFrequently: read })!] as const;
}

/**
 * Rooftops across the street. Red is how solid each thing is against the sky, so
 * distance is already in it. Green is the lamps, as the soft discs a lens makes of them.
 */
export function drawTown(): THREE.CanvasTexture {
  const W = 2048;
  const [canvas, c] = sheet(W, 768);
  c.fillStyle = "#000";
  c.fillRect(0, 0, W, 768);
  const random = dice(77);
  const horizon = 576;
  const tone = (t: number) => { c.fillStyle = c.strokeStyle = `rgb(${Math.round(t)},0,0)`; };
  const shape = (...points: [number, number][]) => {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
  };
  const mist = (from: number, to: number, strength: number, t: number) => {
    const g = c.createLinearGradient(0, from, 0, to);
    g.addColorStop(0, `rgba(${t},0,0,0)`);
    g.addColorStop(1, `rgba(${t},0,0,${strength})`);
    c.fillStyle = g;
    c.fillRect(0, from, W, 768 - from);
  };
  const crown = (x: number, y: number, r: number, t: number) => {
    // A tree a long way off is a heap of small round shadows with light between them.
    for (let i = 0; i < 46; i++) {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * r;
      tone(t * (0.84 + 0.2 * random()));
      c.beginPath();
      c.arc(x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * 0.72, r * (0.12 + 0.2 * random()), 0, 7);
      c.fill();
    }
  };
  const works = (x: number, foot: number, tall: number, w: number, t: number) => {
    tone(t);
    shape([x - w, foot], [x - w * 0.62, foot - tall], [x + w * 0.62, foot - tall], [x + w, foot]);
    c.fillRect(x - w * 0.84, foot - tall - 2, w * 1.68, 5);
    c.fillRect(x - w * 0.8, foot - tall + 11, w * 1.6, 2);
  };

  // A low hill, then the far side of town.
  tone(46);
  c.beginPath();
  c.moveTo(0, horizon + 60);
  for (let x = 0; x <= W; x += 16) c.lineTo(x, horizon - 13 - 11 * Math.sin(x / 260 + 1) - 5 * Math.sin(x / 97));
  c.lineTo(W, horizon + 60);
  c.fill();
  for (let x = -10; x < W; ) {
    const w = 10 + random() * 30;
    const top = horizon - 3 - random() * random() * 30;
    tone(70 + random() * 26);
    if (random() < 0.4) shape([x, horizon + 50], [x, top], [x + w / 2, top - w * 0.24], [x + w, top], [x + w, horizon + 50]);
    else c.fillRect(x, top, w, horizon + 50 - top);
    x += w * (0.7 + random() * 0.5);
  }
  for (const [x, h] of [[620, 50], [664, 43], [1424, 58]]) { tone(78); c.fillRect(x, horizon - h, 21, h + 40); }
  tone(100);
  c.fillRect(1229, horizon - 38, 13, 70);
  shape([1228, horizon - 37], [1235.5, horizon - 84], [1243, horizon - 37]);
  for (let i = 0; i < 26; i++) crown(random() * W, horizon + 4, 9 + random() * 10, 92);
  mist(horizon - 34, horizon + 34, 0.4, 56);

  // The streets between: ridges, stacks and a works or two.
  works(968, horizon + 40, 139, 8.5, 150);
  works(1163, horizon + 40, 96, 6.5, 132);
  works(430, horizon + 40, 128, 8, 150);
  works(1702, horizon + 40, 118, 8, 146);
  for (let x = -20; x < W; ) {
    const w = 44 + random() * 92;
    const top = horizon + 2 - random() * 20;
    const t = 138 + random() * 30;
    tone(t);
    const kind = random();
    if (kind < 0.18) {
      const teeth = Math.max(2, Math.round(w / 26));
      const step = w / teeth;
      for (let k = 0; k < teeth; k++) shape([x + k * step, horizon + 80], [x + k * step, top], [x + (k + 0.16) * step, top - 12], [x + (k + 1) * step + 1, top], [x + (k + 1) * step + 1, horizon + 80]);
    } else if (kind < 0.62) {
      const slope = 10 + random() * 9;
      shape([x - 2, horizon + 80], [x - 2, top], [x + slope, top - slope * 0.82], [x + w - slope, top - slope * 0.82], [x + w + 1, top], [x + w + 1, horizon + 80]);
      for (let sx = x + slope + 4; sx < x + w - slope - 8; sx += 21 + random() * 16) {
        const sh = 8 + random() * 6;
        c.fillRect(sx, top - slope * 0.82 - sh, 7.5, sh + 5);
        for (let k = 0; k < 3; k++) c.fillRect(sx + 0.7 + k * 2.4, top - slope * 0.82 - sh - 3.6, 1.5, 5);
      }
    } else if (kind < 0.82) shape([x, horizon + 80], [x, top + 4], [x + w * 0.5, top - w * 0.17], [x + w, top + 4], [x + w, horizon + 80]);
    else c.fillRect(x, top - 6, w + 1, 90);
    x += w;
  }
  for (let i = 0; i < 17; i++) crown(random() * W, horizon + 15, 13 + random() * 12, 158);
  mist(horizon - 6, horizon + 80, 0.36, 112);

  // The near row, a storey below our window.
  for (let x = -40; x < W; ) {
    const w = 120 + random() * 150;
    const top = horizon + 47 + random() * 20;
    tone(214 + random() * 24);
    const slope = 26 + random() * 12;
    shape([x - 3, 768], [x - 3, top + slope * 0.7], [x + slope * 0.5, top], [x + w - slope * 0.5, top], [x + w + 3, top + slope * 0.7], [x + w + 3, 768]);
    for (const at of [0.17 + random() * 0.12, 0.7 + random() * 0.14]) {
      const sx = x + w * at;
      const sh = 15 + random() * 11;
      c.fillRect(sx, top - sh, 15, sh + 12);
      c.fillRect(sx - 1.4, top - sh, 17.8, 3);
      for (let k = 0; k < 4; k++) c.fillRect(sx + 1 + k * 3.6, top - sh - 6.5, 2.3, 8);
      if (random() < 0.45) {
        c.fillRect(sx + 7, top - sh - 34, 0.9, 30);
        for (let k = 0; k < 4; k++) c.fillRect(sx + 1 + k * 0.6, top - sh - 32 + k * 4, 13 - k * 1.2, 0.8);
      }
    }
    x += w;
  }
  // Wires, sagging from pole to pole.
  const poles = [330, 868, 1330, 1830];
  tone(236);
  for (const x of poles) {
    c.fillRect(x - 1.6, horizon - 44, 3.2, 130);
    c.fillRect(x - 13, horizon - 37, 26, 1.8);
    c.fillRect(x - 10, horizon - 27, 20, 1.6);
  }
  c.lineWidth = 0.9;
  for (let i = -1; i < poles.length; i++) {
    const a = poles[i] ?? -160;
    const b = poles[i + 1] ?? W + 180;
    for (const [dx, y] of [[-12, -37], [11, -37], [-9, -27], [9, -27]]) {
      tone(150);
      c.beginPath();
      c.moveTo(a + dx, horizon + y);
      c.quadraticCurveTo((a + b) / 2, horizon + y + 27, b + dx, horizon + y);
      c.stroke();
    }
  }
  // A bare tree at each end of the row.
  const branch = (x: number, y: number, angle: number, long: number, w: number) => {
    const ex = x + Math.cos(angle) * long;
    const ey = y + Math.sin(angle) * long;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo((x + ex) / 2 + (random() - 0.5) * long * 0.2, (y + ey) / 2, ex, ey);
    c.stroke();
    if (w < 0.5) return;
    const forks = w > 2 ? 3 : 2;
    for (let i = 0; i < forks; i++) branch(ex, ey, angle + (random() - 0.5) * 1.35 - Math.cos(angle) * 0.05, long * (0.64 + random() * 0.2), w * 0.62);
  };
  c.lineCap = "round";
  for (const [x, size] of [[779, 33], [1287, 29], [236, 34], [1560, 32]]) { tone(240); branch(x, horizon + 74, -Math.PI / 2 + (random() - 0.5) * 0.2, size * 1.3, 5.4); }
  mist(horizon + 60, 768, 0.35, 190);

  // Lamps and lit rooms, out of focus.
  c.globalCompositeOperation = "lighter";
  const disc = (x: number, y: number, r: number, k: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,255,0,${k * 0.72})`);
    g.addColorStop(0.7, `rgba(0,255,0,${k * 0.82})`);
    g.addColorStop(0.86, `rgba(0,255,0,${k * 0.8})`);
    g.addColorStop(1, "rgba(0,255,0,0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  for (let i = 0; i < 64; i++) disc(random() * W, horizon + 6 + random() * 34, 2 + random() * 1.4, 0.1 + 0.32 * random() * random());
  for (let i = 0; i < 54; i++) disc(random() * W, horizon + 62 + random() * 96, 4 + random() * 3.4, 0.08 + 0.5 * random() * random());
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.MirroredRepeatWrapping;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

/**
 * Five things to stand on a window sill, 602 pixels to the metre. Red is where the
 * thing is, green which way its side faces, blue how much light comes through it.
 */
export function drawThings(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const M = 602;
  const [canvas, c] = sheet(W * 2, H * 3);
  const [strip, s] = sheet(256, 1);
  const random = dice(19);
  let left = 0;
  let foot = 0;
  /** Something turned on a wheel: its radius at each height, in centimetres. */
  const turned = (x: number, points: readonly [number, number][], thin = 0) => {
    const g = s.createLinearGradient(0, 0, 256, 0);
    const b = Math.round(thin * 255);
    g.addColorStop(0, `rgb(255,0,${b})`);
    g.addColorStop(1, `rgb(255,255,${b})`);
    s.fillStyle = g;
    s.fillRect(0, 0, 256, 1);
    const k = M / 100;
    const tall = points[points.length - 1][0] * k;
    for (let y = 0; y < tall; y++) {
      const at = y / k;
      let i = 0;
      while (i < points.length - 2 && points[i + 1][0] < at) i++;
      const [h0, r0] = points[i];
      const [h1, r1] = points[i + 1];
      const t = Math.min(1, Math.max(0, (at - h0) / Math.max(1e-3, h1 - h0)));
      const r = (r0 + (r1 - r0) * t * t * (3 - 2 * t)) * k;
      c.drawImage(strip, left + x * W - r, foot - y - 1, r * 2, 1.6);
    }
  };
  const line = (x: number, y: number, ex: number, ey: number, w: number, thin = 0) => {
    c.strokeStyle = `rgb(255,128,${Math.round(thin * 255)})`;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(left + x * W, foot - y);
    c.quadraticCurveTo(left + ((x + ex) / 2) * W, foot - (y + ey) / 2 - Math.abs(ex - x) * W * 0.12, left + ex * W, foot - ey);
    c.stroke();
  };
  /** A leaf with a spine, bent under its own weight. */
  const leaf = (x: number, y: number, angle: number, long: number, wide: number, droop: number, thin = 0.5) => {
    const steps = 16;
    const spine: [number, number][] = [];
    let a = angle;
    let px = left + x * W;
    let py = foot - y;
    for (let i = 0; i <= steps; i++) {
      spine.push([px, py]);
      px += Math.cos(a) * (long / steps);
      py -= Math.sin(a) * (long / steps);
      a += (Math.cos(angle) >= 0 ? -droop : droop) / steps;
    }
    const edge = (side: number) => spine.map(([sx, sy], i) => {
      const t = i / steps;
      const w = wide * Math.sin(Math.PI * Math.pow(t, 0.72)) * side;
      const [nx, ny] = spine[Math.min(steps, i + 1)];
      const [ox, oy] = spine[Math.max(0, i - 1)];
      const l = Math.hypot(nx - ox, ny - oy) || 1;
      return [sx - ((ny - oy) / l) * w, sy + ((nx - ox) / l) * w] as const;
    });
    // Folded along its spine, so each half faces its own way.
    const lightness = random();
    for (const side of [1, -1]) {
      c.fillStyle = `rgb(255,${Math.round(118 + side * 46 + lightness * 60)},${Math.round((thin + (thin ? (random() - 0.5) * 0.1 : 0)) * 255)})`;
      c.beginPath();
      [...edge(side), ...[...spine].reverse()].forEach(([ex, ey], i) => (i ? c.lineTo(ex, ey) : c.moveTo(ex, ey)));
      c.fill();
    }
  };
  const sets: (() => void)[] = [
    // A jar of brushes and two bowls.
    () => {
      for (const [dx, h, w] of [[-0.02, 172, 4], [-0.008, 196, 5], [0.004, 184, 3.4], [0.014, 206, 4.4], [0.024, 168, 5]]) {
        line(0.1 + dx * 0.4, 50, 0.1 + dx * 1.7, h - 34, w);
        leaf(0.1 + dx * 1.7, h - 38, Math.PI / 2 - dx * 6, 42, w * 1.7, 0, 0);
      }
      turned(0.1, [[0, 4.4], [1, 4.8], [9, 4.9], [12.4, 4.2], [13.4, 4.5]]);
      turned(0.225, [[0, 3], [0.8, 3], [3, 7.2], [6.4, 9.2]]);
      turned(0.225, [[5.6, 2.8], [6.4, 3], [8.6, 6.4], [11.2, 7.8]]);
      turned(0.9, [[0, 3.2], [3, 5.8], [8, 6.4], [13, 3.4], [16, 2.7], [18, 3.4]]);
    },
    // Two bottles, a jar and a pot of herbs.
    () => {
      turned(0.075, [[0, 3.6], [1, 3.8], [16, 3.8], [21, 1.5], [28, 1.35], [28.6, 1.7], [30, 1.7]], 0.8);
      turned(0.15, [[0, 3], [1, 3.2], [12, 3.2], [16.4, 1.2], [22, 1.1], [23, 1.4]], 0.86);
      for (let i = 0; i < 90; i++) {
        const a = Math.PI / 2 + (random() - 0.5) * 2.5;
        const h = 60 + random() * 74;
        const x = 0.885 + Math.cos(a) * 0.058 * (0.4 + random());
        line(0.885 + (random() - 0.5) * 0.04, 56, x, h, 1.5, 0.4);
        leaf(x, h, a + (random() - 0.5) * 1.4, 15 + random() * 15, 3.6 + random() * 3, 1.1, 0.48);
      }
      turned(0.885, [[0, 4.4], [9, 5.8], [9.2, 6.4], [11, 6.5]]);
    },
    // Books, and a mug left on them.
    () => {
      let y = 0;
      for (const [w, h, dx] of [[0.17, 20, 0], [0.155, 14, 0.006], [0.16, 24, -0.005], [0.13, 15, 0.01]]) {
        const g = c.createLinearGradient(0, foot - y - h, 0, foot - y);
        g.addColorStop(0, "rgb(255,150,0)");
        g.addColorStop(1, "rgb(255,110,0)");
        c.fillStyle = g;
        c.fillRect(left + (0.05 + dx) * W, foot - y - h, w * W, h - 1.6);
        y += h;
      }
      const base = foot;
      foot -= y;
      turned(0.125, [[0, 3.4], [0.6, 3.9], [8.4, 4.1]]);
      c.strokeStyle = "rgb(255,200,0)";
      c.lineWidth = 6;
      c.beginPath();
      c.ellipse(left + 0.152 * W, foot - 27, 14, 15, 0, -1.5, 1.5);
      c.stroke();
      foot = base;
      turned(0.92, [[0, 4], [0.7, 4.2], [1.4, 1.2], [15, 1.1], [16, 2.4], [17, 2.4]]);
      turned(0.92, [[16.6, 1.15], [27, 1.1], [27.6, 0.9]], 0.3);
      line(0.92, 164, 0.921, 173, 1.6);
    },
    // A long-leaved plant.
    () => {
      for (let i = 0; i < 34; i++) {
        const side = i / 33 - 0.5;
        leaf(0.12 + side * 0.03, 88, Math.PI / 2 - side * 2.1 + (random() - 0.5) * 0.24, 130 + random() * 170, 4 + random() * 3.4, 0.7 + Math.abs(side) * 2.3 + random() * 0.5, 0.45);
      }
      turned(0.12, [[0, 5.6], [2, 6.6], [12, 8.2], [14.6, 8.4], [15.2, 8.1]]);
    },
    // Candles, burnt to different heights.
    () => {
      for (const [x, h, r] of [[0.08, 24, 1.7], [0.135, 15, 2.2], [0.86, 11, 3], [0.925, 20, 1.6]]) {
        turned(x, [[0, r * 2.3], [0.8, r * 2.5], [1.5, r * 1.2]]);
        turned(x, [[1.4, r], [h, r * 0.97], [h + 0.5, r * 0.8]], 0.3);
        line(x, (h + 0.4) * 6.02, x + 0.0012, (h + 2) * 6.02, 1.6);
      }
    },
  ];
  c.lineCap = "round";
  sets.forEach((draw, i) => {
    left = (i % 2) * W;
    foot = H * 3 - Math.floor(i / 2) * H;
    c.save();
    c.beginPath();
    c.rect(left + 2, foot - H + 2, W - 4, H - 2);
    c.clip();
    draw();
    c.restore();
  });
  // Black where there is nothing, so edges blend without a fringe.
  c.globalCompositeOperation = "destination-over";
  c.fillStyle = "#000";
  c.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  return texture;
}

/** Random values, read smoothly wherever the shader needs something uneven. */
export function makeGrain(): THREE.DataTexture {
  const random = dice(11);
  const data = Uint8Array.from({ length: 256 * 256 }, () => random() * 256);
  const texture = new THREE.DataTexture(data, 256, 256, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Every room but the last, stretched to one size so a single texture holds them all. */
export function stack(images: HTMLImageElement[]): THREE.DataArrayTexture {
  const N = 1024;
  const layers = Math.max(1, images.length);
  const data = new Uint8Array(N * N * 4 * layers);
  const [, c] = sheet(N, N, true);
  images.forEach((image, i) => {
    c.setTransform(1, 0, 0, -1, 0, N);
    c.drawImage(image, 0, 0, N, N);
    data.set(c.getImageData(0, 0, N, N).data, i * N * N * 4);
  });
  const texture = new THREE.DataArrayTexture(data, N, N, layers);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** The colour a room throws out of its window: its picture, averaged, seen by its lamp. */
export function spillOf(image: HTMLImageElement, lamp: readonly [number, number, number]): [number, number, number] {
  const [, c] = sheet(16, 16, true);
  c.drawImage(image, 0, 0, 16, 16);
  const { data } = c.getImageData(0, 0, 16, 16);
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += Math.pow(data[i + k] / 255, 2.2) / 256;
  // Even a dark picture has a lamp over it, so no room leaves the wall unlit.
  return lamp.map((l, k) => l * (0.55 + 1.1 * sum[k]) * [1.12, 0.8, 0.5][k]) as [number, number, number];
}
