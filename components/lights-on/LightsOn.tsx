"use client";

/**
 * Lights On — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import * as THREE from "three";
import { getConductor, getSensorBus } from "@vectorvesper/motion";
import { useThreeScene } from "@vectorvesper/motion/three";
import React from "react";
import { drawThings, drawTown, makeGrain, spillOf, stack } from "./drawings";
import { FINISH, FRAGMENT, LAY, NOISE, STREET, VERTEX } from "./shader";
import { LightsOnLines } from "./Words";

/** One room of the building, behind its own window. */
export interface LightsOnRoom {
  src: string;
  /** Read by screen readers. */
  alt: string;
  /** Which part of the picture faces the window, 0 to 1 on each axis. Default the centre. */
  focus?: [number, number];
  title: string;
  text?: string;
}

export type LightsOnBrick = "red" | "stock" | "soot" | "slate";

/** Two brick tones, the odd burnt one, and the mortar. */
export const LIGHTS_ON_BRICKS: Record<LightsOnBrick, readonly [string, string, string, string]> = {
  red: ["#8a5342", "#a56f56", "#63463f", "#a59c8e"],
  stock: ["#a68a5c", "#bda273", "#6b5542", "#a39a8a"],
  slate: ["#566268", "#6b777b", "#38434a", "#7f8888"],
  soot: ["#4b4444", "#5d5350", "#2c2a2e", "#736d69"],
};

export interface LightsOnProps {
  /** Two to ten rooms, in the order they light up. You go in through the last one. */
  rooms: readonly LightsOnRoom[];
  /** Laid over the whole building at the start. The sky is clear on the right, and at the top on a phone. Wrap its words in LightsOnLines and they rise a line at a time. */
  intro?: React.ReactNode;
  /** Laid over the last picture once it fills the screen. */
  closing?: React.ReactNode;
  /** Colour of the evening sky. */
  ground?: string;
  /** What is left of the daylight, low in the sky and in the glass. */
  glow?: string;
  /** Default "red". */
  brick?: LightsOnBrick;
  /** Length of the scroll in svh. Default 200, and 145 for each room. */
  length?: number;
  /** Drive it yourself, 0 to 1. The section then fills its parent and does not pin. */
  progress?: number;
  onProgress?: (progress: number) => void;
  className?: string;
  style?: React.CSSProperties;
}

const MAX = 10;
const TAN = Math.tan((32 * Math.PI) / 360);
const HALF_W = 0.85;
const HALF_H = 1.05;
const RECESS = 0.21;
const ARCH = 0.13;
/** How far up from the middle of the top window the building goes. */
const ROOF = 2.32;
/** The windows the light is worked out for, and how many lie left of and below the first room. */
const GRID = 16;
const SPARE = 4;
/** The colour of each lamp, warm to cool, so no two neighbours match. */
const LAMPS = [
  [1.08, 0.9, 0.7],
  [1.04, 0.95, 0.83],
  [0.95, 0.99, 1.04],
  [1.1, 0.92, 0.74],
  [1, 0.96, 0.88],
] as const;
const DEPTHS = [1.8, 2.3, 2, 2.4, 1.7] as const;
/** Where each lamp hangs, across and back into the room. */
const HANGS = [[0.3, 0.75], [-0.34, 1], [0.36, 0.85], [-0.28, 1.1], [0.1, 0.9]] as const;
/** The way across the building, one step for each new room, repeated. */
const STEPS = [[1, 1], [1, 0], [0, 1], [1, -1]] as const;
/** On a phone the way goes up instead, so the whole house fits a narrow screen. */
const STEPS_TALL = [[1, 1], [-1, 1]] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const smooth = (x: number) => x * x * (3 - 2 * x);
const between = (p: number, a: number, b: number) => smoother(clamp01((p - a) / (b - a)));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** When everything happens, in beats. */
function plan(count: number) {
  const pull = [0.22, 1.62] as const;
  const moves = Array.from({ length: count - 1 }, (_, i) => [1.98 + i * 1.72, 1.98 + i * 1.72 + 1.36] as const);
  const settled = count > 1 ? moves[count - 2][1] : pull[1];
  const enter = [settled + 0.36, settled + 1.66] as const;
  /** The stretch of the scroll each room has to itself. */
  const rooms = Array.from({ length: count }, (_, i) => [(i ? moves[i - 1][1] : pull[1]) - 0.24, i < count - 1 ? moves[i][0] + 0.1 : enter[0] + 0.1] as const);
  /** Where the camera rests in front of each window. */
  const rests = rooms.map(([from], i) => from + 0.24 + (i < count - 1 ? 0.18 : 0.16));
  return { pull, moves, enter, rooms, rests, intro: 0.36, total: enter[1] + 0.3 };
}

function cellsFor(count: number, tall: boolean) {
  const steps = tall ? STEPS_TALL : STEPS;
  const cells: [number, number][] = [[0, 0]];
  for (let i = 1; i < count; i++) {
    const [x, y] = steps[(i - 1) % steps.length];
    cells.push([cells[i - 1][0] + x, cells[i - 1][1] + y]);
  }
  return cells;
}

/** The same guess for the same window every time. */
const guess = (x: number, y: number, k: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Where the camera stands, which way it turns, and how far its lens is raised so walls stay upright. */
interface Pose { x: number; y: number; z: number; yaw: number; rise: number }

export function LightsOn({ rooms, intro, closing, ground = "#1b3644", glow = "#7f9fae", brick = "red", length, progress, onProgress, className, style }: LightsOnProps) {
  const trackRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLDivElement>(null);
  const introRef = React.useRef<HTMLDivElement>(null);
  const closingRef = React.useRef<HTMLDivElement>(null);
  const labels = React.useRef<(HTMLDivElement | null)[]>([]);
  const doors = React.useRef<(HTMLButtonElement | null)[]>([]);
  /** The window pointed at, or -1. */
  const hot = React.useRef(-1);
  /** 0 to 1 on the way to a window that was picked. 1 is there. */
  const flight = React.useRef({ t: 1, start: false });
  const track = React.useRef({ top: 0, height: 1 });
  const motion = React.useRef({ p: 0, v: 0, first: true, reported: -1 });
  const list = rooms.slice(0, MAX);
  const count = list.length;
  const live = React.useRef({ rooms: list, ground, glow, brick, progress, onProgress });
  React.useEffect(() => {
    live.current = { rooms: list, ground, glow, brick, progress, onProgress };
  });
  const [failed, setFailed] = React.useState(false);
  const driven = progress !== undefined;

  React.useEffect(() => getSensorBus().retain(), []);
  React.useEffect(() => {
    const el = trackRef.current;
    const stage = stageRef.current;
    if (!el || !stage) return;
    const measure = () => {
      track.current = { top: el.getBoundingClientRect().top + window.scrollY, height: el.offsetHeight - stage.offsetHeight };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(stage);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  const { ref, cause } = useThreeScene({
    label: "lights-on",
    cost: "heavy",
    preload: 1600,
    maxDpr: { full: 1.5, reduced: 1 },
    renderer: () => new THREE.WebGLRenderer({ antialias: false, depth: false, powerPreference: "high-performance" }),
    async setup({ renderer, quality }) {
      const set = live.current;
      const n = set.rooms.length;
      const loader = new THREE.ImageLoader();
      const images = await Promise.all(set.rooms.map((r) => loader.loadAsync(r.src))).catch((error) => {
        setFailed(true);
        throw error;
      });
      const full = quality === "full";
      const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const last = new THREE.Texture(images[n - 1]);
      last.colorSpace = THREE.SRGBColorSpace;
      last.minFilter = THREE.LinearMipmapLinearFilter;
      last.generateMipmaps = true;
      last.needsUpdate = true;
      const pics = stack(images.slice(0, -1));
      const town = drawTown();
      const objects = drawThings();

      const triangle = new THREE.BufferGeometry();
      triangle.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      const camera = new THREE.Camera();

      // The wall is worked out once, then read like any texture.
      const size = full ? 2048 : 1024;
      const tones = LIGHTS_ON_BRICKS[set.brick].map((hex) => new THREE.Color(hex));
      const grain = makeGrain();
      const paint = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
        new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false });
      const target = (width: number, height: number, type: THREE.TextureDataType, mipmaps: boolean, wrap: THREE.Wrapping = THREE.RepeatWrapping) =>
        new THREE.WebGLRenderTarget(width, height, {
          depthBuffer: false, generateMipmaps: mipmaps, type, wrapS: wrap, wrapT: wrap,
          minFilter: mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, anisotropy: mipmaps ? aniso : 1,
        });
      const clouds = target(1024, 1024, THREE.HalfFloatType, false);
      const laid = target(size, size, THREE.HalfFloatType, false);
      const face = target(size, size, THREE.UnsignedByteType, true);
      const relief = target(size, size, THREE.UnsignedByteType, true);
      const street = target(full ? 3072 : 2048, full ? 1152 : 768, THREE.UnsignedByteType, true, THREE.MirroredRepeatWrapping);
      const noiseLayer = paint(NOISE, {});
      const layLayer = paint(LAY, { uNoise: { value: clouds.texture } });
      const finishLayer = paint(FINISH, { uNoise: { value: clouds.texture }, uLaid: { value: laid.texture }, uPass: { value: 0 } });
      const streetLayer = paint(STREET, { uNoise: { value: clouds.texture }, uTown: { value: town } });

      // The light each window throws on the wall, kept in a small picture the shader looks up.
      const windows = new Float32Array(GRID * 2 * GRID * 4);
      const windowMap = new THREE.DataTexture(windows, GRID * 2, GRID, THREE.RGBAFormat, THREE.FloatType);
      const spill = images.map((image, i) => spillOf(image, LAMPS[i % LAMPS.length]));
      let cells = cellsFor(n, false);
      const vec4s = () => Array.from({ length: MAX }, () => new THREE.Vector4());
      const uniforms = {
        uPics: { value: pics },
        uLast: { value: last },
        uStreet: { value: street.texture },
        uFace: { value: face.texture },
        uRelief: { value: relief.texture },
        uThings: { value: objects },
        uCells: { value: windowMap },
        uTones: { value: tones },
        uCount: { value: n },
        uBox: { value: vec4s() },
        uTint: { value: vec4s() },
        uLamp: { value: vec4s() },
        uEdge: { value: new THREE.Vector4() },
        uRise: { value: 0 },
        uPitch: { value: new THREE.Vector2(3.7, 3.3) },
        uEye: { value: new THREE.Vector3() },
        uYaw: { value: new THREE.Vector2(0, 1) },
        uLens: { value: new THREE.Vector2(1, 1) },
        uTexel: { value: new THREE.Vector2(images[n - 1].height, 0) },
        uPixel: { value: 0.001 },
        uNight: { value: 0 },
        uOld: { value: 0 },
        uClean: { value: 0 },
        uGround: { value: new THREE.Color(set.ground) },
        uGlow: { value: new THREE.Color(set.glow) },
        uGrain: { value: grain },
      };
      const material = paint(FRAGMENT, uniforms);
      const scene = new THREE.Scene();
      const screen = new THREE.Mesh(triangle, material);
      screen.frustumCulled = false;
      scene.add(screen);
      // Compiled off the main thread, so the page keeps scrolling while the wall is made.
      const workshop = new THREE.Scene();
      const slab = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(triangle, noiseLayer);
      slab.frustumCulled = false;
      workshop.add(slab);
      const ready = [renderer.compileAsync(scene, camera)];
      for (const m of [noiseLayer, layLayer, finishLayer, streetLayer]) {
        slab.material = m;
        ready.push(renderer.compileAsync(workshop, camera));
      }
      await Promise.all(ready);
      // One layer at a time with a breath between, so no single frame has to wait for all of them.
      const bake = async (layer: THREE.Material, into: THREE.WebGLRenderTarget) => {
        slab.material = layer;
        renderer.setRenderTarget(into);
        renderer.render(workshop, camera);
        renderer.setRenderTarget(null);
        await new Promise((next) => setTimeout(next, 0));
      };
      await bake(noiseLayer, clouds);
      await bake(layLayer, laid);
      await bake(finishLayer, face);
      finishLayer.uniforms.uPass.value = 1;
      await bake(finishLayer, relief);
      await bake(streetLayer, street);
      for (const spent of [noiseLayer, layLayer, finishLayer, streetLayer, clouds, laid, town]) spent.dispose();

      const beats = plan(n);
      const pose: Pose = { x: 0, y: 0, z: 1, yaw: 0, rise: 0 };
      const start: Pose = { ...pose };
      const end: Pose = { ...pose };
      /** Where the camera was in the last frame. */
      const seen: Pose = { ...pose };
      const stops: Pose[] = [];
      const left: Pose = { ...pose };
      let nightLeft = 0;
      let top = 0;
      let right = 0;
      /** Seconds since the house was first seen: its lights come on one after another. */
      let evening = 0;
      const warmth = new Float32Array(n);
      let tall = false;
      let wide = 1;
      let high = 1;
      let back = 1;
      let drawn = -1;
      let last30 = 0;
      const blend = (a: Pose, b: Pose, along: number, deep: number) => {
        pose.x = mix(a.x, b.x, along);
        pose.y = mix(a.y, b.y, along);
        pose.z = mix(a.z, b.z, deep);
        pose.yaw = mix(a.yaw, b.yaw, along);
        pose.rise = mix(a.rise, b.rise, along);
      };

      /** Where a point on the wall is on the screen. */
      const onScreen = (x: number, y: number) => {
        const [sin, cos] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
        const depth = (x - pose.x) * sin + pose.z * cos;
        const across = (x - pose.x) * cos - pose.z * sin;
        return [(0.5 + across / depth / (2 * uniforms.uLens.value.x)) * wide, (0.5 - ((y - pose.y) / depth - pose.rise) / (2 * TAN)) * high] as const;
      };

      return {
        scene,
        camera,
        resize(w, h) {
          const aspect = w / h;
          wide = w;
          high = h;
          tall = aspect < 0.9;
          cells = cellsFor(n, tall);
          top = Math.max(...cells.map((c) => c[1]));
          right = Math.max(...cells.map((c) => c[0]));
          uniforms.uLens.value.set(TAN * aspect, TAN);
          uniforms.uPixel.value = (2 * TAN) / (renderer.domElement.height || h);
          const px = 3.7;
          const py = tall ? 3.95 : 3.3;
          uniforms.uPitch.value.set(px, py);
          uniforms.uEdge.value.set(-1.62 * px, (right + 1.62) * px, top * py + ROOF, -0.58 * px);
          // Between rooms the camera stands far enough back to take in a good part of the building.
          back = tall ? Math.max(12, 6.4 / (2 * TAN * aspect)) : Math.max(8.4, 13.6 / (2 * TAN * aspect));

          const z = tall ? 2.2 / (2 * TAN * aspect) : Math.max(4.4, 4.1 / (2 * TAN * aspect));
          const aside = tall ? 1.3 : 1.8;
          images.forEach((image, i) => {
            const own = image.width / image.height;
            const roomW = own < 1.12 ? 2.9 : 2.65 * own;
            const roomH = roomW / own;
            const [fx, fy] = set.rooms[i].focus ?? [0.5, 0.5];
            // The wall slides so the focus faces the window, as far as the wall reaches.
            const spareX = Math.max(0, roomW / 2 - HALF_W - 0.42);
            const spareY = Math.max(0, roomH / 2 - HALF_H - 0.2);
            let depth: number = DEPTHS[i % DEPTHS.length];
            // Seen from one side, so the picture is hung a little to the other.
            const bx = Math.min(spareX, Math.max(-spareX, (0.5 - fx) * roomW)) - (((i === n - 1 && !tall ? 0.6 : aside) + (tall ? 0 : 0.9)) / z) * depth * (i === n - 1 ? 0.55 : 0.82);
            const by = Math.min(spareY, Math.max(-spareY, (fy - 0.5) * roomH));
            uniforms.uBox.value[i].set(bx, by, roomW / 2, roomH / 2);
            if (i === n - 1) {
              // Where the camera must stand for this picture to fill the screen exactly.
              const sx = Math.min(1, aspect / own);
              const sy = Math.min(1, own / aspect);
              const away = ((sy * roomH) / (2 * TAN)) * 0.998;
              depth = Math.max(1.3, Math.min(tall ? 3.5 : 3, away - 0.05));
              end.x = cells[i][0] * px + bx + ((1 - sx) * fx + sx / 2 - 0.5) * roomW;
              end.y = cells[i][1] * py + by + ((1 - sy) * (1 - fy) + sy / 2 - 0.5) * roomH;
              end.z = away - depth;
              // Keep the opening out of the frame, whatever the crop.
              const roomX = HALF_W - (end.z + RECESS) * TAN * aspect - 0.05;
              const roomY = HALF_H - ARCH - (end.z + RECESS) * TAN - 0.05;
              // The things on the sill have to be out of it as well.
              const sill = (end.z + RECESS + 0.12) * TAN - HALF_H + 0.42;
              const offX = end.x - cells[i][0] * px;
              const offY = end.y - cells[i][1] * py;
              if (Math.abs(offX) > roomX || offY > roomY || offY < Math.max(-roomY, sill)) {
                const shiftX = Math.min(roomX, Math.max(-roomX, offX)) - offX;
                const shiftY = Math.min(roomY, Math.max(-roomY, sill, offY)) - offY;
                uniforms.uBox.value[i].x += shiftX;
                uniforms.uBox.value[i].y += shiftY;
                end.x += shiftX;
                end.y += shiftY;
              }
            }
            const lamp = LAMPS[i % LAMPS.length];
            uniforms.uTint.value[i].set(depth, lamp[0], lamp[1], lamp[2]);

            const box = uniforms.uBox.value[i];
            const [across, inward] = HANGS[i % HANGS.length];
            const ceiling = box.y + box.w;
            let hang = Math.min(ceiling - 0.3, tall ? 0.92 : 0.86);
            // By the end the lamp in the last room is above the frame.
            if (i === n - 1) hang = Math.max(hang, end.y - cells[i][1] * py + (end.z + inward) * TAN + 0.06);
            uniforms.uLamp.value[i].set(across, hang, -inward, 0);

            // Seen from a little below and to the right, always the same way, so the building stays put.
            const cx = cells[i][0] * px;
            const cy = cells[i][1] * py;
            const aim = tall ? cx : cx + 0.9;
            // Nearly face on at the last window, ready to go in.
            const x = aim + (i === n - 1 && !tall ? 0.6 : aside);
            const low = tall ? 0.6 : 0.36;
            const middle = tall ? cy - 0.3 : cy - 0.06;
            const yaw = Math.atan2(aim - x, z);
            stops[i] = { x, y: middle - low, z, yaw, rise: (low / z) * Math.cos(yaw) };
          });
          // First the whole house, seen from across the street, with the sky left clear for words.
          const edge = uniforms.uEdge.value;
          const across = tall ? right * px + 3.5 : (edge.y + 1.7) / 0.72;
          start.z = Math.max(across / (2 * TAN * aspect), (edge.z + (tall ? 5.6 : 3.6)) / (2 * TAN));
          start.yaw = tall ? -0.05 : -0.13;
          const centre = tall ? (right * px) / 2 : edge.y - 0.22 * 2 * TAN * aspect * start.z;
          start.x = centre - Math.tan(start.yaw) * start.z;
          start.y = (top * py) / 2;
          start.rise = ((TAN * start.z - 1.95 - start.y) / start.z) * Math.cos(start.yaw);
          drawn = -1;
        },
        update({ dt }) {
          const p = motion.current.p;
          const b = p * beats.total;
          const pull = clamp01((b - beats.pull[0]) / (beats.pull[1] - beats.pull[0]));
          blend(start, stops[0], smooth(clamp01(pull * 1.12)), smooth(pull));
          for (let i = 0; i < n - 1; i++) {
            const t = clamp01((b - beats.moves[i][0]) / (beats.moves[i][1] - beats.moves[i][0]));
            if (t <= 0) continue;
            blend(stops[i], stops[i + 1], smooth(t), 0);
            const far = Math.sin(Math.PI * smooth(t)) ** 2;
            pose.z += back * far;
            // Lower and turned a little further, as someone across the street would see it.
            const drop = 0.9 * far;
            pose.y -= drop;
            pose.yaw *= 1 + 0.12 * far;
            const middle = ((cells[i][0] + cells[i + 1][0]) / 2) * uniforms.uPitch.value.x + (tall ? 0 : 0.65);
            pose.x = mix(pose.x, middle - Math.tan(pose.yaw) * pose.z, far);
            pose.rise = mix(stops[i].rise, stops[i + 1].rise, smooth(t)) * (1 - far) + ((tall ? 1.6 : 2.5) / pose.z) * far;
          }
          const enter = clamp01((b - beats.enter[0]) / (beats.enter[1] - beats.enter[0]));
          // In line with the window first, then through it.
          if (enter > 0) blend(stops[n - 1], end, smooth(clamp01(enter * 1.3)), smooth(enter));
          let night = mix(0.64, 1, Math.pow(clamp01(b / (beats.enter[0] - 1.2)), 0.7));
          // Picked from the front of the house: the camera flies there from wherever it was.
          const fly = flight.current;
          if (fly.start) {
            fly.start = false;
            Object.assign(left, seen);
            nightLeft = uniforms.uNight.value;
          }
          if (fly.t < 1) {
            fly.t = Math.min(1, fly.t + Math.min(dt, 0.05) / 1.7);
            const along = smoother(fly.t);
            const there = { ...pose };
            blend(left, there, along, along);
            night = mix(nightLeft, night, along);
          }
          Object.assign(seen, pose);
          uniforms.uEye.value.set(pose.x, pose.y, pose.z);
          uniforms.uYaw.value.set(Math.sin(pose.yaw), Math.cos(pose.yaw));
          uniforms.uRise.value = pose.rise;
          uniforms.uNight.value = night;
          uniforms.uOld.value = 1;
          uniforms.uClean.value = between(enter, 0.35, 0.95);
          // The lamp swings very slightly on its cord, and its light with it. Nothing else moves by itself.
          const swing = Math.sin(performance.now() / 1150);
          windows.fill(0);
          evening += Math.min(dt, 0.05);
          for (let gy = 0; gy < GRID; gy++) {
            for (let gx = 0; gx < GRID; gx++) {
              const [x, y] = [gx - SPARE, gy - SPARE];
              if (y > top || x < -1 || x > right + 1) continue;
              const at = (gy * GRID * 2 + gx * 2) * 4;
              const [a, c, d] = [guess(x, y, 1), guess(x, y, 2), guess(x, y, 3)];
              const i = cells.findIndex((cell) => cell[0] === x && cell[1] === y);
              let light = 0;
              let colour: readonly number[] = [0.86, 0.46, 0.17];
              if (i >= 0) {
                const on = 0.35 + 0.42 * i;
                warmth[i] += ((hot.current === i ? 1 : 0) - warmth[i]) * (1 - Math.exp(-dt * 9));
                light = between(evening, on, on + 0.5) * (1 + 0.75 * warmth[i] + 0.45 * (1 - pull));
                colour = spill[i];
                uniforms.uLamp.value[i].w = 0.022 * swing * (i % 2 ? -1 : 1);
                windows[at + 5] = i === n - 1 ? smooth(clamp01((enter - 0.02) / 0.5)) : 0;
              } else if (a < 0.56) light = 0.6 * between(night, 0.42 + a * 1.04, 0.46 + a * 1.04);
              for (let k = 0; k < 3; k++) windows[at + k] = colour[k] * light;
              windows[at + 3] = light;
              windows[at + 4] = i + 1;
              windows[at + 6] = c;
              windows[at + 7] = d;
            }
          }
          windowMap.needsUpdate = true;

          // Each caption hangs on the wall beside its window and moves with it.
          const { x: pitchX, y: pitchY } = uniforms.uPitch.value;
          for (let i = 0; i < n; i++) {
            const [cx, cy] = [cells[i][0] * pitchX, cells[i][1] * pitchY];
            const el = labels.current[i];
            if (el && el.style.visibility !== "hidden") {
              const [sx, sy] = onScreen(cx + (tall ? -HALF_W : HALF_W + 0.36), cy + (tall ? -HALF_H - 0.36 : 0.56));
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
            }
            const door = doors.current[i];
            if (door && door.style.visibility !== "hidden") {
              const [x0, y0] = onScreen(cx - HALF_W, cy + HALF_H);
              const [x1, y1] = onScreen(cx + HALF_W, cy - HALF_H - 0.12);
              const place = `${x0.toFixed(1)} ${y0.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
              if (door.dataset.place === place) continue;
              door.dataset.place = place;
              door.style.transform = `translate3d(${x0.toFixed(1)}px, ${y0.toFixed(1)}px, 0)`;
              door.style.width = `${(x1 - x0).toFixed(1)}px`;
              door.style.height = `${(y1 - y0).toFixed(1)}px`;
            }
          }
        },
        render() {
          // At rest only the lamp moves, and slowly, so half the frames are enough.
          const p = motion.current.p;
          const now = performance.now();
          const busy = flight.current.t < 1 || evening < 1 + 0.42 * n || hot.current >= 0;
          if (p === drawn && !busy && now - last30 < 30) return;
          drawn = p;
          last30 = now;
          renderer.render(scene, camera);
          if (canvasRef.current && canvasRef.current.style.opacity !== "1") canvasRef.current.style.opacity = "1";
        },
        dispose() {
          if (canvasRef.current) canvasRef.current.style.opacity = "0";
          for (const t of [last, pics, grain, objects, windowMap, face, relief, street]) t.dispose();
        },
      };
    },
  });

  const still = failed || cause === "reduced-motion" || cause === "device-floor" || cause === "context-lost";

  React.useEffect(() => {
    if (still) return;
    const beats = plan(count);
    // Words are set off by the scroll, then play in their own time. Scrolling back plays them back.
    const turn = (el: HTMLElement | null, to: "next" | "here" | "gone", skip = false) => {
      if (!el || el.dataset.at === to) return;
      el.toggleAttribute("data-skip", skip || (el.dataset.at !== "here" && to !== "here"));
      el.dataset.at = to;
    };
    // Words belong to the window in front of the camera. They come only once the scroll has settled
    // there, so a room that is rushed past stays silent, and they go if the picture leaves first.
    const say = (el: HTMLElement | null, b: number, aim: number, from: number, until: number, skip: boolean) => {
      if (!el) return;
      const inside = b >= from && b < until && aim >= from && aim < until && flight.current.t > 0.74;
      const calm = el.dataset.at === "here" || Math.abs(aim - b) < 0.4;
      turn(el, inside && calm ? "here" : b < from || (b < until && aim < from) ? "next" : "gone", skip);
      const seen = between(b, from - 0.3, from - 0.08) * (1 - between(b, until + 0.06, until + 0.28));
      el.style.opacity = seen.toFixed(3);
      el.style.visibility = seen > 0.001 ? "visible" : "hidden";
    };
    return getConductor().subscribe("update", (dt) => {
      const m = motion.current;
      const step = Math.min(dt, 0.05);
      const { top, height } = track.current;
      const set = live.current.progress;
      const goal = clamp01(set !== undefined ? set : (getSensorBus().state.scroll.y - top) / Math.max(1, height));
      const fresh = m.first;
      if (m.first) {
        m.p = goal;
        m.first = false;
      }
      // Critically damped, solved exactly so it feels the same at any frame rate.
      const k = 9;
      const gap = m.p - goal;
      const push = (m.v + k * gap) * step;
      const decay = Math.exp(-k * step);
      m.v = (m.v - k * push) * decay;
      m.p = goal + (gap + push) * decay;
      if (Math.abs(m.p - goal) < 0.00003 && Math.abs(m.v) < 0.0004) {
        m.p = goal;
        m.v = 0;
      }
      const b = m.p * beats.total;
      const aim = goal * beats.total;
      const ahead = set !== undefined ? 0 : (top - getSensorBus().state.scroll.y) / Math.max(1, stageRef.current?.offsetHeight ?? 1);
      if (ahead > 0.5) turn(introRef.current, "next", fresh);
      else say(introRef.current, b, aim, -1, beats.intro, fresh);
      labels.current.forEach((el, i) => i < count && say(el, b, aim, beats.rooms[i][0], beats.rooms[i][1], fresh));
      say(closingRef.current, b, aim, beats.enter[1] - 0.1, 99, fresh);
      // The windows can be picked while the whole house is in view.
      const open = flight.current.t < 1 ? 0 : 1 - between(b, 0.2, 0.62);
      doors.current.forEach((door) => {
        if (!door) return;
        const shade = open.toFixed(3);
        if (door.dataset.shade === shade) return;
        door.dataset.shade = shade;
        door.style.opacity = shade;
        door.style.visibility = open > 0.02 ? "visible" : "hidden";
      });
      if (open < 0.5) hot.current = -1;
      if (Math.abs(m.p - m.reported) > 0.0005 || (m.p !== m.reported && (m.p === 0 || m.p === 1))) {
        m.reported = m.p;
        live.current.onProgress?.(m.p);
      }
    }, { label: "lights-on", priority: "essential" });
  }, [still, count]);

  /** A link reached with the keyboard brings its part of the story into view. */
  const reveal = (to: number) => () => {
    if (driven || still || Math.abs(motion.current.p - to) < 0.05) return;
    window.scrollTo({ top: track.current.top + track.current.height * to });
  };

  /** Straight from the front of the house to one window. */
  const go = (i: number) => () => {
    if (driven) return;
    const beats = plan(count);
    const to = beats.rests[i] / beats.total;
    hot.current = -1;
    flight.current = { t: 0, start: true };
    motion.current.p = to;
    motion.current.v = 0;
    window.scrollTo({ top: track.current.top + track.current.height * to, behavior: "instant" });
  };

  if (still) {
    return (
      <section ref={trackRef} className={className} style={{ position: "relative", ...style }}>
        <div ref={stageRef}>
          {/* The scene's own element keeps its place in both versions, so it can come back after a lost context. */}
          <div ref={canvasRef} aria-hidden="true" style={{ position: "absolute", inset: 0, visibility: "hidden", pointerEvents: "none" }}>
            <div ref={ref} style={{ position: "absolute", inset: 0 }} />
          </div>
          {intro && <div style={{ display: "grid", minHeight: "46svh", background: ground }}>{intro}</div>}
          {list.map((room, i) => (
            <div key={i} style={{ position: "relative", minHeight: "100svh", display: "grid", overflow: "hidden", background: "#0b0d12" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={room.src} alt={room.alt} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${(room.focus?.[0] ?? 0.5) * 100}% ${(room.focus?.[1] ?? 0.5) * 100}%` }} />
              <div className="lo-label lo-flat">
                <h3>{room.title}</h3>
                {room.text && <p>{room.text}</p>}
              </div>
            </div>
          ))}
          {closing && <div style={{ display: "grid", minHeight: "70svh", background: "#0b0d12" }}>{closing}</div>}
        </div>
        <style>{CSS}</style>
      </section>
    );
  }

  return (
    <section ref={trackRef} className={className} style={{ position: "relative", height: driven ? "100%" : `${Math.max(101, length ?? 200 + 145 * count)}svh`, ...style }}>
      <div
        ref={stageRef}
        style={{ position: driven ? "absolute" : "sticky", inset: driven ? 0 : undefined, top: 0, height: driven ? "100%" : "100svh", overflow: "hidden", background: `linear-gradient(color-mix(in oklab, ${ground}, #000 38%), ${ground})`, isolation: "isolate" }}
      >
        <div ref={canvasRef} style={{ position: "absolute", inset: 0, opacity: 0, transition: "opacity .6s ease-out" }}>
          <div ref={ref} role="img" aria-label={`A brick building at night. ${list.map((r) => r.alt).join(". ")}.`} style={{ position: "absolute", inset: 0 }} />
        </div>
        <div ref={introRef} onFocus={reveal(0)} className="lo-over lo-turn" data-at="here"><div className="lo-fade">{intro}</div></div>
        {list.map((room, i) => (
          <button
            key={room.src}
            ref={(el) => { doors.current[i] = el; }}
            type="button"
            className="lo-door"
            onClick={go(i)}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") hot.current = i; }}
            onPointerLeave={() => { hot.current = -1; }}
            onFocus={() => { hot.current = i; }}
            onBlur={() => { hot.current = -1; }}
          >
            <span>{room.title}</span>
          </button>
        ))}
        {list.map((room, i) => (
          <div key={i} ref={(el) => { labels.current[i] = el; }} className="lo-label lo-turn" data-at="next" style={{ opacity: 0 }}>
            <h3><LightsOnLines>{room.title}</LightsOnLines></h3>
            {room.text && <p><LightsOnLines after={1}>{room.text}</LightsOnLines></p>}
          </div>
        ))}
        <div ref={closingRef} onFocus={reveal(1)} className="lo-over lo-turn" data-at="next" style={{ opacity: 0 }}><div className="lo-fade">{closing}</div></div>
      </div>
      <style>{CSS}</style>
    </section>
  );
}

const CSS = `
.lo-label { position: absolute; left: 0; top: 0; width: min(31vw, 30rem); color: #f7f3ec; pointer-events: none; }
.lo-label h3 { margin: 0 0 0 -.03em; font-family: var(--lo-display, inherit); font-size: clamp(44px, 5.6vw, 104px); font-weight: var(--lo-weight, 700); line-height: .96; letter-spacing: -.035em; }
.lo-label p { margin: 1.25rem 0 0; max-width: 24rem; font-family: var(--lo-body, inherit); font-size: clamp(17px, 1.3vw, 21px); font-weight: 400; line-height: 1.5; color: #ece7df; text-wrap: pretty; }
.lo-door { position: absolute; left: 0; top: 0; padding: 0; border: 0; background: none; color: #f7f3ec; font: inherit; cursor: pointer; }
.lo-door > span { position: absolute; left: 0; top: calc(100% + 8px); white-space: nowrap; font-size: 15px; font-weight: 500; line-height: 1.3; }
.lo-door:hover > span { text-decoration: underline; text-underline-offset: 4px; }
.lo-door:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
.lo-over { position: absolute; inset: 0; pointer-events: none; }
.lo-over > .lo-fade { display: grid; height: 100%; }
.lo-over[data-at="here"] a, .lo-over[data-at="here"] button { pointer-events: auto; }
.lo-said { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.lo-word { display: inline-block; overflow: clip; white-space: nowrap; padding: .08em .04em .2em; margin: -.08em -.04em -.2em; }
.lo-word > span { display: inline-block; transition: transform .95s cubic-bezier(.16, 1, .3, 1) calc(var(--n, 0) * 85ms + var(--w, 0) * var(--lo-gap, 36ms)); }
.lo-turn p { --lo-gap: 7ms; }
.lo-turn:not([data-at="here"]) .lo-word > span { transform: translateY(135%); transition: transform .4s cubic-bezier(.6, .02, .8, .4) calc(var(--n, 0) * 28ms); }
.lo-turn[data-at="gone"] .lo-word > span { transform: translateY(-135%); }
.lo-fade { transition: opacity .28s ease-out; }
.lo-turn:not([data-at="here"]) .lo-fade { opacity: 0; transition: opacity .2s ease-in .24s; }
.lo-turn[data-skip] .lo-word > span, .lo-turn[data-skip] .lo-fade { transition: none; }
.lo-flat { position: relative; align-self: end; width: auto; padding: 24vh 5vw 8vh; background: linear-gradient(to top, rgba(8,10,16,.88), rgba(8,10,16,0)); }
@media (max-aspect-ratio: 9/10) {
  .lo-label:not(.lo-flat) { width: min(86vw, 34rem); }
  .lo-label h3 { font-size: clamp(42px, 12.4vw, 76px); }
  .lo-label p { margin-top: .8rem; line-height: 1.42; max-width: 78vw; }
}
`;

export default LightsOn;
