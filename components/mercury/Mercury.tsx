"use client";

/**
 * Mercury — Vector Vesper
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
import { breather, makeSheet, shape, type MercuryLogo } from "./marks";
import { LANDED, lay, STILL, view } from "./moves";
import { between, clamp01, KEEP, play, rehearse, type Pool, type Run, type Site, type Tray } from "./run";
import { DROP_FRAGMENT, DROP_VERTEX, FLAT_VERTEX, FRAGMENT, MARK_FRAGMENT, MARK_VERTEX, SHADE } from "./shader";

export type { MercuryLogo };

export interface MercuryProps {
  /** Four to ten logos, each one solid SVG path. They come out the same size by area, so wide and square ones sit well together. */
  logos: readonly MercuryLogo[];
  /** The section's heading. It is printed on the page, so it tips with it. */
  heading?: React.ReactNode;
  /** What comes next on the page, on the `next` colour. */
  children?: React.ReactNode;
  /** Tint of the metal. Default a cool silver. */
  metal?: string;
  /** Page colour at the start. */
  page?: string;
  /** Under the tray, once the page tips. */
  ground?: string;
  /** Page colour at the end. Default the same as `page`. */
  next?: string;
  /** Length of the scroll in svh. Default 460. */
  length?: number;
  /** Drive it yourself, 0 to 1. The section then fills its parent, does not pin and leaves out `children`. */
  progress?: number;
  onProgress?: (progress: number) => void;
  className?: string;
  style?: React.CSSProperties;
}

/** Everything the scene needs to know about the page, in pixels of the stage. */
interface Laid {
  width: number;
  height: number;
  /** Middle, width and height of each logo. */
  spots: { x: number; y: number; w: number; h: number }[];
  /** Where the heading ends. */
  under: number;
  key: string;
}

const PUDDLE = [
  { x: -0.4, y: 0.06, a: 0.62, b: 0.84 },
  { x: 0.16, y: -0.1, a: 0.68, b: 0.9 },
  { x: 0.62, y: 0.12, a: 0.42, b: 0.62 },
];

/** Turns the layout of the page into the places on the tray. */
function places({ width, height, spots, under }: Laid) {
  const s = 2 / height;
  const aspect = width / height;
  const sites: Site[] = spots.map((b) => ({ x: (b.x - width / 2) * s, y: 1 - b.y * s, w: (b.w / 2) * s, h: (b.h / 2) * s }));
  const top = 1 - under * s;
  const tray: Tray = { side: aspect + 0.16, top: 1.16, bottom: -1.45 };
  const narrow = aspect < 0.9;
  const middle = mixTo(top, -1, narrow ? 0.42 : 0.5);
  const pool: Pool = narrow
    ? { x: 0, y: middle, a: aspect * 0.84, b: aspect * 0.62 }
    : { x: 0.02, y: middle, a: Math.min(aspect * 0.66, 1.5), b: Math.min(0.5, (top + 1) * 0.36) };
  const down: [number, number] = narrow ? [0.24, -0.97] : [0.45, -0.893];
  // Nothing runs up over the heading.
  const pen: Tray = { ...tray, top: Math.min(tray.top, top + 0.2) };
  return { aspect, sites, tray, pen, pool, down };
}
const mixTo = (a: number, b: number, t: number) => a + (b - a) * t;

export function Mercury({
  logos,
  heading,
  children,
  metal = "#e4e9ec",
  page = "#cfdde2",
  ground = "#0b1a20",
  next = page,
  length = 460,
  progress,
  onProgress,
  className,
  style,
}: MercuryProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLDivElement>(null);
  const pageRef = React.useRef<HTMLDivElement>(null);
  const headRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const track = React.useRef({ top: 0, height: 1 });
  const laid = React.useRef<Laid>({ width: 1, height: 1, spots: [], under: 0, key: "" });
  const motion = React.useRef({ p: 0, v: 0, first: true, reported: -1 });
  const live = React.useRef({ logos, metal, page, ground, next, progress, onProgress });
  React.useEffect(() => {
    live.current = { logos, metal, page, ground, next, progress, onProgress };
  });
  const [failed, setFailed] = React.useState(false);
  const driven = progress !== undefined;

  React.useEffect(() => getSensorBus().retain(), []);

  const { ref, cause } = useThreeScene({
    label: "mercury",
    cost: "normal",
    preload: 1200,
    maxDpr: { full: 2, reduced: 1 },
    renderer: () => new THREE.WebGLRenderer({ antialias: false, depth: false, powerPreference: "high-performance" }),
    async setup({ renderer, quality }) {
      const set = live.current;
      const rest = breather();
      const count = set.logos.length;
      let sheet;
      let run: Run;
      let spots: ReturnType<typeof places>;
      let known = laid.current.key;
      try {
        if (!renderer.extensions.has("EXT_color_buffer_float") && !renderer.extensions.has("EXT_color_buffer_half_float")) throw new Error("This device can't draw the metal");
        sheet = await makeSheet(set.logos, quality === "full" ? [416, 256] : [288, 176], renderer.extensions.has("OES_texture_float_linear"));
        known = laid.current.key;
        spots = places(laid.current);
        run = await rehearse(spots.sites, spots.pool, spots.down, spots.pen, rest);
      } catch (error) {
        setFailed(true);
        throw error;
      }

      const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
      const field = target();
      const near = [target(), target()];
      const wide = [target(), target()];

      const uField = { value: new THREE.Vector4(0, 0, 1, 1) };
      const uCellSize = { value: new THREE.Vector2(sheet.cells[0].w, sheet.cells[0].h) };
      const adding = {
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneFactor,
      } as const;
      const quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
      const group = (many: number, extra: Record<string, number>) => {
        const g = new THREE.InstancedBufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(quad, 3));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        const own: Record<string, THREE.InstancedBufferAttribute> = {};
        for (const [name, size] of Object.entries(extra)) {
          own[name] = new THREE.InstancedBufferAttribute(new Float32Array(many * size), size);
          own[name].setUsage(THREE.DynamicDrawUsage);
          g.setAttribute(name, own[name]);
        }
        g.instanceCount = many;
        return { g, own };
      };
      let loose = group(run.count - count + PUDDLE.length, { aAt: 4, aShape: 3 });
      const marks = group(count, { aAt: 4, aShape: 3, aSite: 4, aCell: 4 });
      sheet.cells.forEach((c, i) => marks.own.aCell.setXYZW(i, c.x, c.y, c.dots, 0));

      const dropMaterial = new THREE.ShaderMaterial({ ...adding, vertexShader: DROP_VERTEX, fragmentShader: DROP_FRAGMENT, uniforms: { uField } });
      const markMaterial = new THREE.ShaderMaterial({
        ...adding,
        vertexShader: MARK_VERTEX,
        fragmentShader: MARK_FRAGMENT,
        uniforms: { uField, uCellSize, uSheet: { value: sheet.texture }, uSheetSize: { value: new THREE.Vector2(...sheet.size) }, uDeep: { value: 0.004 } },
      });
      const drops = new THREE.Mesh(loose.g, dropMaterial);
      const mark = new THREE.Mesh(marks.g, markMaterial);
      drops.frustumCulled = mark.frustumCulled = false;
      const metalScene = new THREE.Scene();
      metalScene.add(drops, mark);

      const uniforms = {
        uDrops: { value: field.texture },
        uNear: { value: near[1].texture },
        uWide: { value: wide[1].texture },
        uField,
        uDots: { value: new THREE.Vector2(4, 4) },
        uFit: { value: 1 },
        uLens: { value: new THREE.Vector2(1, 1) },
        uCam: { value: new THREE.Vector3(0, 0, 4) },
        uBasis: { value: new THREE.Matrix3() },
        uTilt: { value: new THREE.Matrix3() },
        uPixel: { value: 0.002 },
        uTall: { value: 0.085 },
        uTray: { value: new THREE.Vector4(0, 0, 1, 1) },
        uStage: { value: 0 },
        uLean: { value: 0 },
        uDown: { value: new THREE.Vector2(...run.down) },
        uPage: { value: new THREE.Color(set.page) },
        uGround: { value: new THREE.Color(set.ground) },
        uMetal: { value: new THREE.Color(set.metal) },
        uGlance: { value: new THREE.Vector2() },
        uTime: { value: 0 },
        uStir: { value: 1 },
        uDay: { value: 0.9 },
      };
      const flat = { vertexShader: FLAT_VERTEX, depthTest: false, depthWrite: false };
      const material = new THREE.ShaderMaterial({ ...flat, fragmentShader: FRAGMENT, uniforms });
      const blur = new THREE.ShaderMaterial({ ...flat, fragmentShader: SHADE, uniforms: { uFrom: { value: field.texture }, uStep: { value: new THREE.Vector2() }, uFirst: { value: 1 }, uFit: { value: 1 } } });
      const corners = new THREE.BufferGeometry();
      corners.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      const screen = new THREE.Mesh(corners, material);
      screen.frustumCulled = false;
      const scene = new THREE.Scene();
      scene.add(screen);
      const pass = new THREE.Mesh(corners, blur);
      pass.frustumCulled = false;
      const side = new THREE.Scene();
      side.add(pass);
      const camera = new THREE.Camera();
      renderer.setClearColor(0x000000, 0);

      const spread = (source: THREE.Texture, to: THREE.WebGLRenderTarget, x: number, y: number, first = 0) => {
        blur.uniforms.uFrom.value = source;
        blur.uniforms.uStep.value.set(x / (2 * uField.value.z), y / (2 * uField.value.w));
        blur.uniforms.uFirst.value = first;
        blur.uniforms.uFit.value = first ? uniforms.uFit.value : 1;
        renderer.setRenderTarget(to);
        renderer.render(side, camera);
      };

      let now = new Float32Array(run.count * KEEP);
      const turned = new THREE.Matrix4();
      const glance = new THREE.Vector2();
      const from = new THREE.Color();
      let drawn = -1;
      /** The moment the metal itself was last drawn for. */
      let poured = -1;
      let at = 0;
      let moving = true;
      let working = false;
      let gone = false;

      const size = (_: number, h: number) => {
        const { tray, aspect } = spots;
        uField.value.set(0, (tray.top + tray.bottom) / 2, aspect + 0.16, (tray.top - tray.bottom) / 2);
        const dots = (h / 2) * Math.min(1.25, renderer.getPixelRatio());
        const fw = Math.round(uField.value.z * 2 * dots);
        const fh = Math.round(uField.value.w * 2 * dots);
        field.setSize(fw, fh);
        uniforms.uDots.value.set(fw, fh);
        for (const t of [...near, ...wide]) t.setSize(Math.round(fw / 4), Math.round(fh / 4));
        uniforms.uPixel.value = (2 / (h * renderer.getPixelRatio())) * Math.tan(Math.PI / 12);
        drawn = poured = -1;
      };

      /** The page has a new shape, so the metal has to find its way to new places. */
      const again = async () => {
        working = true;
        known = laid.current.key;
        const fresh = places(laid.current);
        const then = await rehearse(fresh.sites, fresh.pool, fresh.down, fresh.pen, rest);
        working = false;
        if (gone) return;
        run = then;
        spots = fresh;
        now = new Float32Array(run.count * KEEP);
        loose.g.dispose();
        loose = group(run.count - count + PUDDLE.length, { aAt: 4, aShape: 3 });
        drops.geometry = loose.g;
        uniforms.uDown.value.set(...run.down);
        size(laid.current.width, laid.current.height);
      };

      const pour = (set_: (order: number) => number, u: number) => {
        play(run, u, now);
        const { sites, pool } = spots;
        const { aAt, aShape } = loose.own;
        const put = (at: THREE.InstancedBufferAttribute, how: THREE.InstancedBufferAttribute, i: number, o: number, off: number) => {
          const r = now[o + 2];
          const squash = 1 / (r * r);
          const flatR = Math.pow(Math.pow(r, -4) + 1500, -0.25);
          at.setXYZW(i, now[o], now[o + 1], r > 0.0025 ? r * flatR : 0, off);
          how.setXYZ(i, (1 - now[o + 3]) * squash, (1 + now[o + 3]) * squash, -now[o + 4] * squash);
        };
        // The still pool is one smooth sheet. It sinks as the tray tips and what was in it is left standing.
        const sunk = 5.2 * between(u, 0.05, 0.27);
        PUDDLE.forEach((b, k) => {
          const i = run.count - count + k;
          const slide = 0.16 * between(u, 0, 0.3);
          const ax = b.a * pool.a;
          const by = b.b * pool.b;
          aAt.setXYZW(i, pool.x + b.x * pool.a + run.down[0] * slide, pool.y + b.y * pool.b + run.down[1] * slide, sunk < 4 ? Math.max(0.021, Math.min(ax, by) * 0.1) : 0, sunk);
          aShape.setXYZ(i, 1 / (ax * ax), 1 / (by * by), 0);
        });
        // What is still under the pool doesn't show: each drop comes up as the edge draws back past it.
        for (let i = 0; i < run.count - count; i++) {
          const o = (i + count) * KEEP;
          let over = 0;
          for (let k = 0; k < PUDDLE.length && sunk < 4; k++) {
            const at = run.count - count + k;
            const dx = now[o] - aAt.getX(at);
            const dy = now[o + 1] - aAt.getY(at);
            over += Math.exp(2.5 * (1 - dx * dx * aShape.getX(at) - dy * dy * aShape.getY(at)) - sunk);
          }
          // The same once a big drop has taken it in, or it would show as a pimple.
          for (let k = 0; k < count; k++) {
            const c = k * KEEP;
            const far = ((now[o] - now[c]) ** 2 + (now[o + 1] - now[c + 1]) ** 2) / now[c + 2] ** 2;
            if (far < 1.5) over += 0.25 * Math.exp(2.5 * (1 - far));
          }
          put(aAt, aShape, i, o, 8 * between(over, 0.12, 1.1));
        }
        aAt.needsUpdate = aShape.needsUpdate = true;
        for (let i = 0; i < count; i++) {
          put(marks.own.aAt, marks.own.aShape, i, i * KEEP, 0);
          const s = sites[i];
          marks.own.aSite.setXYZW(i, s.x, s.y, Math.sqrt(4 * s.w * s.h) , set_(((i * 5 + 2) % count) / Math.max(1, count - 1)));
        }
        marks.own.aAt.needsUpdate = marks.own.aShape.needsUpdate = marks.own.aSite.needsUpdate = true;
      };

      await renderer.compileAsync(scene, camera);

      return {
        scene,
        camera,
        resize: size,
        update({ dt, time, width, height }) {
          if (laid.current.key !== known && !working) void again();
          const { p } = motion.current;
          const { pointer } = getSensorBus().state;
          const colors = live.current;
          if (pointer.seen) {
            const step = 1 - Math.exp(-Math.min(dt, 0.1) * 5);
            const gx = (pointer.x / width - 0.5) * 0.3;
            const gy = (0.5 - pointer.y / height) * 0.2;
            glance.set(glance.x + (gx - glance.x) * step, glance.y + (gy - glance.y) * step);
            if (glance.distanceTo(uniforms.uGlance.value) > 0.0004) {
              uniforms.uGlance.value.copy(glance);
              moving = true;
            }
          }
          uniforms.uTime.value = time;
          uniforms.uStir.value = 1 - between(p, 0.2, 0.5);
          if (uniforms.uStir.value > 0.02) moving = true;
          const day = between(p, 0.6, 0.86);
          uniforms.uPage.value.set(colors.page).lerp(from.set(colors.next), day);
          uniforms.uGround.value.set(colors.ground);
          uniforms.uMetal.value.set(colors.metal);

          const see = view(p, spots.aspect, spots.tray, run.down);
          uniforms.uLens.value.set(see.lens[0], see.lens[1]);
          uniforms.uCam.value.copy(see.cam);
          uniforms.uBasis.value.setFromMatrix4(turned.makeRotationFromQuaternion(see.look));
          uniforms.uTilt.value.setFromMatrix4(turned.makeRotationFromQuaternion(see.tilt));
          uniforms.uTray.value.set(see.tray[0], see.tray[1], see.tray[2], see.tray[3]);
          uniforms.uStage.value = see.stage;
          uniforms.uLean.value = see.lean;
          uniforms.uTall.value = see.tall;
          at = Math.min(STILL[1], Math.max(STILL[0], p));
          if (at !== poured) pour(see.set, see.run);
        },
        render() {
          const { p } = motion.current;
          if (p === drawn && !moving) return;
          if (at !== poured) {
            poured = at;
            // Rolling drops are soft enough to work out coarser. The logos get every dot.
            const fit = p < 0.7 ? 0.8 : 1;
            uniforms.uFit.value = fit;
            field.viewport.set(0, 0, field.width * fit, field.height * fit);
            field.scissor.copy(field.viewport);
            field.scissorTest = true;
            renderer.setRenderTarget(field);
            renderer.render(metalScene, camera);
            spread(field.texture, near[0], 0.0062, 0, 1);
            spread(near[0].texture, near[1], 0, 0.0062);
            spread(near[1].texture, wide[0], 0.024, 0);
            spread(wide[0].texture, wide[1], 0, 0.024);
            renderer.setRenderTarget(null);
          }
          drawn = p;
          moving = false;
          renderer.render(scene, camera);
          if (canvasRef.current) canvasRef.current.style.opacity = "1";
        },
        dispose() {
          gone = true;
          sheet.texture.dispose();
          for (const t of [field, ...near, ...wide]) t.dispose();
          loose.g.dispose();
          marks.g.dispose();
          dropMaterial.dispose();
          markMaterial.dispose();
          blur.dispose();
        },
      };
    },
  });

  // A lost context is usually back within a second or two. Until then the logos are printed in place, so nobody loses their spot on the page.
  const lost = cause === "context-lost";
  const [late, setLate] = React.useState(false);
  React.useEffect(() => {
    if (!lost) return;
    const wait = setTimeout(() => setLate(true), 5000);
    return () => {
      clearTimeout(wait);
      setLate(false);
    };
  }, [lost]);
  const still = failed || cause === "reduced-motion" || cause === "device-floor" || (lost && late);

  // Without this the scene could start before the page has been measured.
  React.useLayoutEffect(() => {
    const el = trackRef.current;
    const stage = stageRef.current;
    const sheet = pageRef.current;
    if (!el || !stage || !sheet) return;
    const measure = () => {
      track.current = { top: el.getBoundingClientRect().top + window.scrollY, height: el.offsetHeight - stage.offsetHeight };
      // Read from the layout, not the screen, because the page may be tipped just now.
      const place = (node: HTMLElement) => {
        let x = 0;
        let y = 0;
        for (let n: HTMLElement | null = node; n && n !== sheet; n = n.offsetParent as HTMLElement | null) {
          x += n.offsetLeft;
          y += n.offsetTop;
        }
        return { x: x + node.offsetWidth / 2, y: y + node.offsetHeight / 2, w: node.offsetWidth, h: node.offsetHeight };
      };
      const spots = [...sheet.querySelectorAll<HTMLElement>("[data-mark]")].map(place);
      const head = headRef.current;
      const under = head ? head.offsetTop + head.offsetHeight : 0;
      const width = stage.offsetWidth;
      const height = stage.offsetHeight;
      const key = [width, height, Math.round(under), ...spots.map((s) => `${Math.round(s.x)},${Math.round(s.y)},${s.w}`)].join(" ");
      if (key !== laid.current.key) laid.current = { width, height, spots, under, key };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(stage);
    ro.observe(document.body);
    if (headRef.current) ro.observe(headRef.current);
    if (listRef.current) ro.observe(listRef.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [still, logos]);

  React.useEffect(() => {
    const sheet = pageRef.current;
    if (still || !sheet) return;
    let tipped = "";
    const stop = getConductor().subscribe("update", (dt) => {
      const m = motion.current;
      const step = Math.min(dt, 0.25);
      const { top, height } = track.current;
      const set = live.current.progress;
      const goal = clamp01(set !== undefined ? set : (getSensorBus().state.scroll.y - top) / Math.max(1, height));
      if (m.first) {
        m.p = goal;
        m.first = false;
      }
      // Critically damped, solved exactly so it feels the same at any frame rate.
      const k = 8.5;
      const gap = m.p - goal;
      const push = (m.v + k * gap) * step;
      const decay = Math.exp(-k * step);
      m.v = (m.v - k * push) * decay;
      m.p = goal + (gap + push) * decay;
      if (Math.abs(m.p - goal) < 0.00005 && Math.abs(m.v) < 0.0005) {
        m.p = goal;
        m.v = 0;
      }

      const { width, height: tall } = laid.current;
      const { tray, down, aspect } = places(laid.current);
      const turn = lay(view(m.p, aspect, tray, down), width, tall);
      if (turn !== tipped) {
        tipped = turn;
        sheet.style.transform = turn;
        sheet.dataset.landed = m.p > LANDED - 0.03 ? "1" : "0";
      }
      if (Math.abs(m.p - m.reported) > 0.0005 || (m.p !== m.reported && (m.p === 0 || m.p === 1))) {
        m.reported = m.p;
        sheet.dataset.landed = m.p > LANDED - 0.03 ? "1" : "0";
        live.current.onProgress?.(m.p);
      }
    }, { label: "mercury", priority: "essential" });
    return () => {
      stop();
      sheet.style.transform = "none";
    };
  }, [still]);

  /** A logo reached with the keyboard brings the finished row into view. */
  const reveal = () => {
    if (driven || still || motion.current.p > LANDED) return;
    window.scrollTo({ top: track.current.top + track.current.height * 0.97 });
  };

  const across = logos.length <= 4 ? 2 : Math.ceil(logos.length / 2);
  return (
    <section className={className} data-still={still ? "" : undefined} data-lost={lost ? "" : undefined} style={{ position: "relative", height: driven ? "100%" : undefined, ...style }}>
      <div ref={trackRef} style={{ height: driven ? "100%" : still ? undefined : `${Math.max(101, length)}svh` }}>
        <div
          ref={stageRef}
          className="mc-stage"
          style={{ position: still ? "relative" : driven ? "absolute" : "sticky", inset: driven && !still ? 0 : undefined, top: 0, height: still ? undefined : driven ? "100%" : "100svh", background: still ? next : page }}
        >
          <div ref={canvasRef} aria-hidden="true" style={{ position: "absolute", inset: 0, opacity: 0, visibility: still || lost ? "hidden" : undefined, transition: "opacity .5s ease-out" }}>
            <div ref={ref} style={{ position: "absolute", inset: 0 }} />
          </div>
          <div ref={pageRef} className="mc-page" data-landed="0" style={{ "--mc-across": across } as React.CSSProperties}>
            {heading && (
              <div ref={headRef} className="mc-head">
                {heading}
              </div>
            )}
            <ul ref={listRef} className="mc-logos" onFocus={reveal}>
              {logos.map((logo, i) => {
                const [w, h] = shape(logo.size);
                const drawing = (
                  <span data-mark="" className="mc-mark" style={{ "--mc-w": w.toFixed(4), aspectRatio: `${w / h}` } as React.CSSProperties}>
                    <svg viewBox={`0 0 ${logo.size[0]} ${logo.size[1]}`} aria-hidden="true">
                      <path d={logo.path} fill={`color-mix(in oklab, ${metal}, #000 68%)`} />
                    </svg>
                    <span className="mc-name">{logo.alt}</span>
                  </span>
                );
                return <li key={i}>{logo.href ? <a href={logo.href}>{drawing}</a> : drawing}</li>;
              })}
            </ul>
          </div>
        </div>
      </div>
      {children && !driven && <div style={{ position: "relative", background: next }}>{children}</div>}
      <style>{CSS}</style>
    </section>
  );
}

/* From the page: --mc-size for the size of the logos, --mc-pad for the space at the sides. */
const CSS = `
.mc-stage { overflow: hidden; isolation: isolate; }
.mc-page { position: absolute; inset: 0; transform-origin: 0 0; display: grid; grid-template-rows: auto 1fr; padding: clamp(28px, 8.5vh, 96px) var(--mc-pad, 4vw) clamp(24px, 7vh, 80px); }
.mc-logos { position: relative; list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; align-content: space-evenly; }
.mc-logos li { flex: 0 0 calc(100% / var(--mc-across)); min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-items: center; }
.mc-logos a { display: block; max-width: 100%; border-radius: 6px; padding: 14px; outline-offset: 2px; }
.mc-logos a:focus-visible { outline: 2px solid currentColor; }
.mc-page[data-landed="0"] .mc-logos { pointer-events: none; }
.mc-mark { position: relative; display: block; width: calc(var(--mc-size, clamp(56px, min(12vw, 21vh, 41vw / var(--mc-across)), 260px)) * var(--mc-w)); max-width: 100%; }
.mc-mark svg { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; }
.mc-name { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
[data-still] .mc-page { position: relative; min-height: 100svh; }
[data-still] .mc-logos { gap: 6vh 0; }
[data-still] .mc-mark svg, [data-lost] .mc-mark svg { opacity: 1; }
[data-lost] .mc-page { transform: none !important; }
@media (max-width: 760px) {
  .mc-page { padding: 11vh var(--mc-pad, 20px) 6vh; }
  .mc-logos li { flex-basis: 50%; }
  .mc-logos a { padding: 8px; }
  .mc-mark { width: calc(var(--mc-size, clamp(58px, 19.5vw, 110px)) * var(--mc-w)); }
}
`;

export default Mercury;
