/**
 * Mercury — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import * as THREE from "three";
import { between, lean, mix, type Tray } from "./run";

const FOV = 30;
export const TAN = Math.tan((FOV * Math.PI) / 360);

/** The part of the scroll the metal runs for, and the part in which it sets into logos. */
const RUN = [0.07, 0.8] as const;
const SET = [0.715, 0.9] as const;

/** Before the first and after the second only the camera moves. */
export const STILL = [RUN[0], SET[1] + 0.001] as const;

/** The scroll at which the logos have landed. */
export const LANDED = 0.93;

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const store = {
  cam: new THREE.Vector3(),
  aim: new THREE.Vector3(),
  hub: new THREE.Vector3(0, -0.15, 0),
  axis: new THREE.Vector3(),
  look: new THREE.Quaternion(),
  part: new THREE.Quaternion(),
  tilt: new THREE.Quaternion(),
  away: new THREE.Quaternion(),
};

export interface View {
  lens: [number, number];
  /** The camera and which way it faces, in the tray's own space. */
  cam: THREE.Vector3;
  look: THREE.Quaternion;
  tilt: THREE.Quaternion;
  /** Middle and half size of the sheet. */
  tray: [number, number, number, number];
  stage: number;
  lean: number;
  run: number;
  tall: number;
  /** How far each logo has set, from the first to the last. */
  set: (order: number) => number;
  /** How flat the words still lie on the screen before they tip with the page. */
  flat: number;
}

/** The whole picture at `p`. Vectors are reused, so copy what you keep. */
export function view(p: number, aspect: number, sheet: Tray, down: readonly [number, number]): View {
  const narrow = aspect < 0.9;
  const { cam, aim, hub, axis, look, part, tilt, away } = store;
  const lens: [number, number] = [TAN * aspect, TAN];
  const run = (p - RUN[0]) / (RUN[1] - RUN[0]);
  const over = lean(run);

  // Back and up to see that the page is a tray, then square on to it again.
  const back = between(p, 0.05, 0.3);
  const home = between(p, 0.5, 0.8);
  const out = back * (1 - home);
  const pitch = mix(mix(narrow ? 0.42 : 0.56, 0.74, back), 0, home);
  const yaw = (narrow ? 0.12 : 0.3) * out;
  const whole = Math.max(((sheet.top - sheet.bottom) / 2) * 0.98, sheet.side / aspect);
  const far = mix(mix(narrow ? 0.98 : 0.92, whole * (narrow ? 1.3 : 1.4), back), 1, home) / TAN;
  aim.set(narrow ? -0.03 * out : 0, mix(narrow ? 0 : -0.03, (sheet.top + sheet.bottom) / 2 - 0.17, out), 0);
  if (home > 0) aim.y *= 1 - home;
  look.setFromAxisAngle(Z, yaw).multiply(part.setFromAxisAngle(X, pitch));
  cam.set(0, 0, far).applyQuaternion(look).add(aim);

  tilt.setFromAxisAngle(axis.set(-down[1], down[0], 0), 0.4 * over);
  away.copy(tilt).invert();
  cam.sub(hub).applyQuaternion(away).add(hub);
  look.premultiply(away);

  // Its edges are off the screen while it is a page, so there it can be as large as it needs to be.
  const page = 1 - between(p, 0.03, 0.17);
  const top = sheet.top + 0.9 * page;
  return {
    lens,
    cam,
    look,
    tilt,
    tray: [0, (top + sheet.bottom) / 2, sheet.side + 1.3 * page, (top - sheet.bottom) / 2],
    stage: out,
    lean: over * between(p, 0.05, 0.12) * (1 - between(p, 0.78, 0.84)),
    run,
    // Wide pools lie flat and single drops stand up round.
    tall: mix(mix(0.085, 0.15, between(p, 0.16, 0.42)), 0.046, between(p, SET[0], SET[1])),
    set: (order) => {
      const from = SET[0] + 0.05 * order;
      return Math.min(1, Math.max(0, (p - from) / (SET[1] - 0.05 - SET[0])));
    },
    flat: 1 - between(p, 0.025, 0.15),
  };
}

/** The CSS matrix that lays a page of `w` by `h` pixels on the sheet. */
export function lay({ lens, cam, look, flat }: View, w: number, h: number): string {
  const e = new THREE.Matrix4().makeRotationFromQuaternion(look).elements;
  const s = 2 / h;
  // Camera space of a point on the page is `a * x + b * y + c`.
  const a = [e[0] * s, e[4] * s, e[8] * s];
  const b = [-e[1] * s, -e[5] * s, -e[9] * s];
  const at = [-w / h - cam.x, 1 - cam.y, -cam.z];
  const c = [0, 4, 8].map((k) => e[k] * at[0] + e[k + 1] * at[1] + e[k + 2] * at[2]);
  const row = (v: number[]) => [(v[0] / lens[0] - v[2]) * w * 0.5, (-v[1] / lens[1] - v[2]) * h * 0.5, -v[2]];
  const m = [row(a), row(b), row(c)];
  const by = m[2][2];
  const one = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const n = m.flat().map((v, i) => mix(v / by, one[i], flat));
  if (n.every((v, i) => Math.abs(v - one[i]) < (i === 6 || i === 7 ? 0.02 : 2e-6))) return "none";
  const f = (v: number) => v.toPrecision(9);
  return `matrix3d(${f(n[0])},${f(n[1])},0,${f(n[2])},${f(n[3])},${f(n[4])},0,${f(n[5])},0,0,1,0,${f(n[6])},${f(n[7])},0,1)`;
}
