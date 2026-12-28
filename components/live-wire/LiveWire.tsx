"use client";

/**
 * Live Wire — Vector Vesper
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
import { BULB, FILAMENT, outline, type LiveWireObject, type Outline } from "./objects";
import { PAGE_FRAGMENT, PAGE_VERTEX, SHADE_FRAGMENT, SHADE_VERTEX, WIRE_FRAGMENT, WIRE_VERTEX } from "./shader";
import { clamp01, mix, MOST, plan, score, smoother, span, Wire, type Plan } from "./wire";
import { pieces, speak, Split } from "./words";

export interface LiveWireStep {
  title: string;
  /** A sentence or two. */
  text?: string;
  /**
   * What the wire bends into: one of ours, or the `d` of your own SVG path. Draw
   * yours as a single line that starts and ends on the ground, left to right.
   */
  object: LiveWireObject | (string & {});
}

export interface LiveWireProps {
  /** The section's heading. The line under it is the wire. */
  heading: React.ReactNode;
  /** What sits under the line while the heading is on screen. */
  intro?: React.ReactNode;
  /** Two to five steps, in order. */
  steps: readonly LiveWireStep[];
  /** Your closing words and links, lit by the bulb at the end. */
  children?: React.ReactNode;
  /** Colour of the page. */
  paper?: string;
  /** The page's colour once the light is on. The section underneath should start with it. */
  night?: string;
  metal?: keyof typeof METALS;
  /** Thickness of the wire. Default 1. */
  gauge?: number;
  /** Length of the scroll in svh. Default 300 plus 115 a step. */
  length?: number;
  /** Drive it yourself, 0 to 1. The section then fills its parent and does not pin. */
  progress?: number;
  onProgress?: (progress: number) => void;
  className?: string;
  style?: React.CSSProperties;
}

/** Reflectance of each metal, and the plain ink it is printed in before it leaves the page. */
const METALS = {
  copper: { shine: [0.97, 0.47, 0.28], flat: "#b9653c" },
  brass: { shine: [0.92, 0.72, 0.34], flat: "#a57f36" },
  steel: { shine: [0.6, 0.61, 0.63], flat: "#6b7075" },
} satisfies Record<string, { shine: [number, number, number]; flat: string }>;

const FOV = 28;
const EYE = 0.5 / Math.tan((FOV * Math.PI) / 360);
/** Steps around the half of the wire that can be seen. */
const ROUND = 10;

function tube() {
  const across = ROUND + 1;
  const angle = new Float32Array(MOST * across * 3);
  const point = new Float32Array(MOST * across);
  const index = new Uint16Array((MOST - 1) * ROUND * 6);
  for (let i = 0; i < MOST; i++) {
    for (let j = 0; j < across; j++) {
      angle[(i * across + j) * 3] = ((j / ROUND) * 2 - 1) * 1.72;
      point[i * across + j] = i;
    }
  }
  let o = 0;
  for (let i = 0; i < MOST - 1; i++) {
    for (let j = 0; j < ROUND; j++) {
      const a = i * across + j;
      index.set([a, a + 1, a + across, a + 1, a + across + 1, a + across], o);
      o += 6;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(angle, 3));
  geometry.setAttribute("aPoint", new THREE.BufferAttribute(point, 1));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}

export function LiveWire({
  heading,
  intro,
  steps,
  children,
  paper = "#f4f2ed",
  night = "#17100d",
  metal = "copper",
  gauge = 1,
  length,
  progress,
  onProgress,
  className,
  style,
}: LiveWireProps) {
  const trackRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const openRef = React.useRef<HTMLDivElement>(null);
  const ruleRef = React.useRef<HTMLDivElement>(null);
  const stepRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const closeRef = React.useRef<HTMLDivElement>(null);
  const track = React.useRef({ top: 0, height: 1, stage: 1, wide: 1 });
  const motion = React.useRef({ p: 0, v: 0, first: true, reported: -1 });
  /** Where the lamp hangs, as shares of the screen, for the light on the words. */
  const lamp = React.useRef<[number, number]>([0.7, 0.4]);
  /** Middle of the view on the page, and how close it is. */
  const view = React.useRef<[number, number, number]>([0, 0, 1]);
  const live = React.useRef({ steps, paper, night, metal, gauge, progress, onProgress });
  React.useEffect(() => {
    live.current = { steps, paper, night, metal, gauge, progress, onProgress };
  });
  const driven = progress !== undefined;
  const count = steps.length;
  const said = steps.map((step) => `${step.title} ${step.text ?? ""}`).join("\n");

  React.useEffect(() => getSensorBus().retain(), []);
  React.useEffect(() => {
    const el = trackRef.current;
    const stage = stageRef.current;
    if (!el || !stage) return;
    const measure = () => {
      track.current = {
        top: el.getBoundingClientRect().top + window.scrollY,
        height: el.offsetHeight - stage.offsetHeight,
        stage: stage.offsetHeight,
        wide: stage.offsetWidth,
      };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(stage);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  const { ref, cause } = useThreeScene({
    label: "live-wire",
    cost: "normal",
    preload: 900,
    maxDpr: { full: 2, reduced: 1 },
    renderer: () => new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }),
    setup({ renderer }) {
      const set = live.current;
      const wire = new Wire();
      const points = new THREE.DataTexture(wire.data, MOST, 3, THREE.RGBAFormat, THREE.FloatType);
      points.minFilter = points.magFilter = THREE.NearestFilter;
      const shade = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });

      const shared = {
        uWire: { value: points },
        uShade: { value: shade.texture },
        uAspect: { value: 1 },
        uView: { value: new THREE.Vector3(0, 0, 1) },
        uCount: { value: 0 },
        uPaper: { value: new THREE.Color(set.paper) },
        uNight: { value: new THREE.Color(set.night) },
        uLamp: { value: new THREE.Vector4(0, 0, 0, 0) },
        uPool: { value: 0.2 },
        uDusk: { value: 0 },
        uFar: { value: 2 },
        uGlow: { value: new THREE.Vector4() },
        uHot: { value: new THREE.Vector3(-9, -9, 0) },
        uEyeZ: { value: EYE },
      };
      const metal = METALS[set.metal] ?? METALS.copper;
      const wireLook = {
        ...shared,
        uMetal: { value: new THREE.Vector3(...metal.shine) },
        uFlat: { value: new THREE.Color(metal.flat) },
        uEye: { value: new THREE.Vector3(0, 0, EYE) },
        uLift: { value: 0 },
        uPulse: { value: new THREE.Vector3(-9, 0.1, 0) },
      };

      const page = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({ vertexShader: PAGE_VERTEX, fragmentShader: PAGE_FRAGMENT, uniforms: { ...shared, uGrain: { value: 0 } }, depthTest: false, depthWrite: false }),
      );
      page.renderOrder = -1;
      const line = new THREE.Mesh(tube(), new THREE.ShaderMaterial({ vertexShader: WIRE_VERTEX, fragmentShader: WIRE_FRAGMENT, uniforms: wireLook, side: THREE.DoubleSide }));
      const scene = new THREE.Scene();
      scene.add(page, line);

      const piece = new THREE.InstancedBufferGeometry();
      piece.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
      piece.setIndex([0, 1, 2, 0, 2, 3]);
      const shadow = (mode: number) => {
        const mesh = new THREE.Mesh(
          piece,
          new THREE.ShaderMaterial({
            vertexShader: SHADE_VERTEX,
            fragmentShader: SHADE_FRAGMENT,
            uniforms: { ...shared, uMode: { value: mode } },
            side: THREE.DoubleSide,
            depthTest: false,
            depthWrite: false,
            transparent: true,
            blending: THREE.CustomBlending,
            blendEquation: THREE.MaxEquation,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneFactor,
          }),
        );
        mesh.frustumCulled = false;
        return mesh;
      };
      const bySun = shadow(0);
      const byLamp = shadow(1);
      const shadows = new THREE.Scene();
      shadows.add(bySun, byLamp);
      page.frustumCulled = line.frustumCulled = false;

      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 10);
      const black = new THREE.Color(0, 0, 0);
      let shapes: Outline[] = [];
      let now: Plan | null = null;
      let drawn = -1;

      return {
        scene,
        camera,
        resize(w, h) {
          const open = openRef.current?.getBoundingClientRect();
          const rule = ruleRef.current?.getBoundingClientRect();
          const aspect = w / h;
          const from = open && rule ? { from: (rule.left - open.left) / h - aspect / 2, to: (rule.right - open.left) / h - aspect / 2, y: (rule.top + rule.height / 2 - open.top) / h } : { from: -0.45 * aspect, to: 0.42 * aspect, y: 0.6 };
          shapes = [...live.current.steps.map((step) => outline(step.object)), outline(BULB)];
          now = plan(w, h, from, shapes, live.current.gauge);
          const dpr = renderer.getPixelRatio();
          shade.setSize(Math.max(2, Math.round(w * dpr * 0.6)), Math.max(2, Math.round(h * dpr * 0.6)));
          shared.uAspect.value = aspect;
          shared.uFar.value = Math.hypot(aspect, 1);
          shared.uPool.value = now.tall ? 0.135 : 0.2;
          camera.aspect = aspect;
          camera.updateProjectionMatrix();
          drawn = -1;
        },
        update() {
          const p = motion.current.p;
          if (!now || drawn === p) return;
          const last = now.rows.length - 1;
          const at = score(p, last - 1);
          wire.build(now, at);
          points.needsUpdate = true;
          line.geometry.setDrawRange(0, Math.max(0, wire.count - 1) * ROUND * 6);
          piece.instanceCount = Math.max(0, Math.ceil((wire.count - 1) / 2));
          shared.uCount.value = wire.count;

          // Once, between two steps, the camera goes down to the wire's tip and travels with it.
          let zoom = 1;
          let x = 0;
          let y = -at.camera;
          if (at.close > 0) {
            let tipX = 0;
            let tipY = 0;
            for (let i = 0; i < 6; i++) {
              const [px, py] = wire.point(wire.length - i * 0.026);
              tipX += px / 6;
              tipY += py / 6;
            }
            zoom = Math.pow(4.4, at.close);
            // The tip keeps its place on the screen while the camera comes down to it.
            const back = (1 - at.close) / zoom;
            x = mix(tipX, x, back);
            y = mix(tipY, y, back);
          }
          view.current = [x, y, zoom];
          shared.uView.value.set(x, y, zoom);
          camera.position.set(x, y, EYE / zoom);
          wireLook.uEye.value.copy(camera.position);
          wireLook.uLift.value = wire.lift;
          page.material.uniforms.uGrain.value = clamp01(at.lift * 2);

          // The current: a hint of it on every step, and the whole of it at the end.
          let k = 1;
          while (k < last && at.pulse(k) >= 1) k++;
          const run = at.pulse(k);
          const begin = wire.starts.get(k);
          const end = wire.ends.get(k);
          let strength = 0;
          if (run > 0 && begin !== undefined && end !== undefined) {
            const final = k === last;
            const from = final ? Math.max(0, begin - 0.5) : begin;
            const to = final ? (wire.hot[0] + wire.hot[1]) / 2 : end;
            const s = mix(from, to, run);
            strength = final ? clamp01(run * 6) * clamp01((1 - run) * 14) : Math.sin(Math.PI * run) * mix(0.42, 0.62, last > 2 ? (k - 1) / (last - 2) : 1);
            const spot = wire.point(Math.max(0, s - 0.03));
            shared.uGlow.value.set(spot[0], spot[1], 0, strength);
            wireLook.uPulse.value.set(s, final ? 0.3 : 0.17, strength * (final ? 0.92 : 0.8));
          }
          if (at.chase > 0 && at.chase < 1) {
            const s = wire.length - mix(0.95, -0.02, at.chase);
            strength = 0.7 * Math.sin(Math.PI * at.chase) ** 0.8;
            const spot = wire.point(clamp01(s / wire.length) * wire.length);
            shared.uGlow.value.set(spot[0], spot[1], 0, strength * 0.8);
            wireLook.uPulse.value.set(s, 0.12, strength);
          }
          if (strength <= 0) {
            shared.uGlow.value.w = 0;
            wireLook.uPulse.value.set(-9, 0.1, 0);
          }

          shared.uDusk.value = at.dusk;
          shared.uLamp.value.set(now.lamp[0], now.lamp[1], now.lamp[2], at.lamp);
          const warm = k === last ? clamp01((run - 0.86) / 0.14) : 0;
          shared.uHot.value.set(wire.hot[0], wire.hot[1], Math.max(warm * 0.5, mix(0.5, 1, at.lamp) * (warm || (at.lamp > 0 ? 1 : 0))));
          byLamp.visible = at.lamp > 0;
          if (at.closing > 0) lamp.current = [now.lamp[0] / now.aspect + 0.5, 0.5 - (now.lamp[1] + last)];
        },
        render() {
          const p = motion.current.p;
          if (drawn === p) return;
          drawn = p;
          renderer.setRenderTarget(shade);
          renderer.setClearColor(black, 0);
          renderer.clear();
          renderer.render(shadows, camera);
          renderer.setRenderTarget(null);
          renderer.render(scene, camera);
          if (ruleRef.current) ruleRef.current.style.visibility = "hidden";
        },
        dispose() {
          points.dispose();
          shade.dispose();
          piece.dispose();
          (bySun.material as THREE.Material).dispose();
          (byLamp.material as THREE.Material).dispose();
          if (ruleRef.current) ruleRef.current.style.visibility = "";
        },
      };
    },
  });

  const still = cause === "reduced-motion" || cause === "device-floor" || cause === "context-lost";

  React.useEffect(() => {
    if (still) return;
    const last = count + 1;
    const written = new WeakMap<Element, string>();
    const write = (el: HTMLElement, key: string, set: () => void) => {
      if (written.get(el) === key) return;
      written.set(el, key);
      set();
    };
    /** Moves with the paper. Off screen it is parked, still there for a keyboard or a screen reader. */
    const carry = (el: HTMLElement | null, k: number, camera: number) => {
      if (!el) return;
      const [x, y, zoom] = view.current;
      const close = zoom > 1.0005;
      const down = close ? (k + y) * zoom : k - camera;
      const out = Math.abs(down) >= 1 + (zoom - 1) * 0.5;
      const across = close ? (-x * zoom * track.current.stage) / Math.max(1, track.current.wide) : 0;
      const move = `translate3d(${(across * 100).toFixed(3)}%, ${(down * 100).toFixed(3)}%, 0)${close ? ` scale(${zoom.toFixed(4)})` : ""}`;
      write(el, out ? `${Math.sign(down)}` : move, () => {
        el.style.transform = out ? `translate3d(0, ${Math.sign(down) * 200}%, 0)` : move;
      });
    };
    const spoken = stepRefs.current.map(pieces);
    return getConductor().subscribe("update", (dt) => {
      const m = motion.current;
      const step = Math.min(dt, 0.05);
      const { top, height } = track.current;
      const scroll = getSensorBus().state.scroll;
      const set = live.current.progress;
      const goal = clamp01(set !== undefined ? set : (scroll.y - top) / Math.max(1, height));
      if (m.first) {
        m.p = goal;
        m.first = false;
      }
      // Critically damped, solved exactly so it feels the same at any frame rate.
      const k = 9.5;
      const gap = m.p - goal;
      const push = (m.v + k * gap) * step;
      const decay = Math.exp(-k * step);
      m.v = (m.v - k * push) * decay;
      m.p = goal + (gap + push) * decay;
      if (Math.abs(m.p - goal) < 0.00004 && Math.abs(m.v) < 0.0004) {
        m.p = goal;
        m.v = 0;
      }

      const at = score(m.p, count);
      carry(openRef.current, 0, at.camera);
      for (let i = 0; i < count; i++) {
        carry(stepRefs.current[i], i + 1, at.camera);
        if (spoken[i]) speak(spoken[i], at.words(i + 1), step);
      }
      const close = closeRef.current;
      if (close) {
        carry(close, last, at.camera);
        const { stage, wide } = track.current;
        const [x, y] = lamp.current;
        const reach = at.closing * (Math.hypot(wide, stage) * 1.45);
        // The far words stay a little dimmer: they are lit by the bulb too.
        const least = 0.74 * smoother(clamp01((at.closing - 0.45) / 0.55));
        write(close.firstElementChild as HTMLElement, `${reach.toFixed(0)} ${x} ${y}`, () => {
          close.style.opacity = at.closing > 0 ? "1" : "0";
          close.style.maskImage = `radial-gradient(circle ${reach.toFixed(0)}px at ${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%, #000 26%, rgba(0, 0, 0, ${least.toFixed(3)}))`;
          close.style.pointerEvents = at.closing > 0.7 ? "auto" : "none";
        });
      }
      if (Math.abs(m.p - m.reported) > 0.0005 || (m.p !== m.reported && (m.p === 0 || m.p === 1))) {
        m.reported = m.p;
        live.current.onProgress?.(m.p);
      }
    }, { label: "live-wire", priority: "essential" });
  }, [still, count, said]);

  /** A link reached with the keyboard brings its part of the story into view. */
  const reveal = (end: number) => () => {
    if (driven || still || Math.abs(motion.current.p - end) < 0.06) return;
    window.scrollTo({ top: track.current.top + track.current.height * end });
  };

  const ink = (METALS[metal] ?? METALS.copper).flat;
  const colours = { "--lw-paper": paper, "--lw-night": night, "--lw-wire": ink, "--lw-gauge": gauge } as React.CSSProperties;

  if (still) {
    return (
      <section ref={trackRef} className={className} style={{ position: "relative", ...colours, ...style }}>
        <div ref={stageRef}>
          <div ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, visibility: "hidden", pointerEvents: "none" }} />
          <div className="lw-still">
            <div>
              {heading}
              <div className="lw-rule" />
              {intro}
            </div>
            {steps.map((step, i) => (
              <div key={i} className="lw-still-step">
                <Drawing object={step.object} />
                <div>
                  <h3 className="lw-title">{step.title}</h3>
                  {step.text && <p className="lw-text">{step.text}</p>}
                </div>
              </div>
            ))}
          </div>
          <div className="lw-still lw-still-night">
            <div className="lw-still-step">
              <Drawing object={BULB} lit />
              <div className="lw-closing">{children}</div>
            </div>
          </div>
        </div>
        <style>{CSS}</style>
      </section>
    );
  }

  return (
    <section
      ref={trackRef}
      className={className}
      style={{ position: "relative", height: driven ? "100%" : `${Math.max(101, length ?? Math.round(100 + 115 * span(count)))}svh`, ...colours, ...style }}
    >
      <div
        ref={stageRef}
        style={{ position: driven ? "absolute" : "sticky", inset: driven ? 0 : undefined, top: 0, height: driven ? "100%" : "100svh", overflow: "clip", background: paper, isolation: "isolate" }}
      >
        <div ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
        <div ref={openRef} className="lw-open" onFocus={reveal(0)}>
          <div className="lw-heading">{heading}</div>
          <div ref={ruleRef} className="lw-rule" />
          <div className="lw-intro">{intro}</div>
        </div>
        {steps.map((step, i) => (
          <div
            key={i}
            ref={(el) => {
              stepRefs.current[i] = el;
            }}
            className="lw-step"
            data-side={i % 2 ? "right" : "left"}
            style={{ transform: "translateY(200%)" }}
          >
            <h3 className="lw-title">
              <Split>{step.title}</Split>
            </h3>
            {step.text && (
              <p className="lw-text">
                <Split small>{step.text}</Split>
              </p>
            )}
          </div>
        ))}
        {children && (
          <div ref={closeRef} className="lw-close" style={{ opacity: 0, transform: "translateY(200%)" }} onFocus={reveal(1)}>
            <div className="lw-closing">{children}</div>
          </div>
        )}
      </div>
      <style>{CSS}</style>
    </section>
  );
}

/** One object as a plain drawing, for when the page is still. */
function Drawing({ object, lit }: { object: string | typeof BULB; lit?: boolean }) {
  const { x, y, height, width, middle } = outline(object);
  let d = "";
  let hot = "";
  for (let i = 0; i < x.length; i++) {
    const at = `${x[i].toFixed(1)} ${(-y[i]).toFixed(1)}`;
    d += `${i ? "L" : "M"}${at}`;
    if (lit && x[i] > FILAMENT.x0 && x[i] < FILAMENT.x1 && -y[i] > FILAMENT.y0 && -y[i] < FILAMENT.y1) hot += `${hot ? "L" : "M"}${at}`;
  }
  const wide = Math.max(width * 1.25, height);
  return (
    <svg className="lw-drawing" viewBox={`${middle - wide / 2} ${-height * 1.06} ${wide} ${height * 1.16}`} aria-hidden="true" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} stroke="#000" strokeOpacity={lit ? 0 : 0.12} strokeWidth={1.9} transform="translate(1.8 2.8)" />
      <path d={d} stroke="var(--lw-wire)" strokeWidth={1.7} />
      {hot && <path d={hot} stroke="#ffc98a" strokeWidth={1.4} style={{ filter: "drop-shadow(0 0 6px #ff9a45) drop-shadow(0 0 22px #ff9a45)" }} />}
    </svg>
  );
}

/* Type comes from the page: --lw-display for titles, everything else is inherited. */
const CSS = `
.lw-open { position: absolute; inset: 0; display: grid; grid-template-rows: 68fr auto 32fr; }
.lw-heading { align-self: end; padding: 0 5vw clamp(18px, 3vh, 34px); }
.lw-intro { padding: clamp(18px, 3.2vh, 36px) 5vw 0; }
.lw-rule { height: calc(1.26svh * var(--lw-gauge, 1)); margin: 0 5vw; border-radius: 99px; background: var(--lw-wire); }
.lw-step { position: absolute; inset: 0; pointer-events: none; }
.lw-title { margin: 0; font-family: var(--lw-display, inherit); font-weight: var(--lw-weight, 400); font-size: clamp(40px, 6.1vw, 112px); line-height: 1.07; letter-spacing: -.025em; text-wrap: balance; }
.lw-whole { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.lw-piece, .lw-piece > span { display: inline-block; }
.lw-mask { overflow: clip; padding: .08em .04em .2em; margin: -.08em -.04em -.2em; }
.lw-text { margin: 0; font-size: clamp(17px, 1.35vw, 21px); line-height: 1.5; text-wrap: pretty; }
.lw-step .lw-title { position: absolute; bottom: calc(24% + clamp(18px, 3vh, 34px)); left: 5vw; width: 45vw; }
.lw-step .lw-text { position: absolute; top: calc(76% + clamp(20px, 3.4vh, 36px)); left: 5vw; width: min(38vw, 35rem); }
.lw-step[data-side="right"] .lw-title { left: 46vw; width: 49vw; }
.lw-step[data-side="right"] .lw-text { left: 46vw; }
.lw-close { position: absolute; inset: 0; }
.lw-close .lw-closing { position: absolute; left: 5vw; width: 46vw; bottom: calc(24% + clamp(24px, 4.6vh, 52px)); }
.lw-still { display: grid; gap: 16vh; padding: 16vh 5vw; background: var(--lw-paper); }
.lw-still .lw-rule { margin: 28px 0; height: 7px; }
.lw-still-night { background: var(--lw-night); }
.lw-still-step { display: grid; grid-template-columns: 1fr 1fr; gap: 5vw; align-items: end; }
.lw-still-step .lw-text { margin-top: 20px; max-width: 34rem; }
.lw-drawing { width: 100%; max-height: 56svh; overflow: visible; }
@media (max-aspect-ratio: 9/10) {
  .lw-open { grid-template-rows: 56fr auto 44fr; }
  .lw-heading, .lw-intro { padding-left: 6vw; padding-right: 6vw; }
  .lw-rule { height: calc(.86svh * var(--lw-gauge, 1)); margin: 0 12vw 0 6vw; }
  .lw-title { font-size: clamp(34px, 9.6vw, 60px); }
  .lw-step .lw-title, .lw-step[data-side="right"] .lw-title { bottom: auto; top: calc(53% + 4.5svh); left: 10vw; width: 80vw; }
  .lw-step { display: flex; flex-direction: column; justify-content: flex-start; padding: calc(53svh + 4.5svh) 11vw 0; gap: 16px; }
  .lw-step .lw-title, .lw-step[data-side="right"] .lw-title, .lw-step .lw-text, .lw-step[data-side="right"] .lw-text { position: static; width: auto; }
  .lw-close .lw-closing { bottom: auto; top: calc(53% + 5.5svh); left: 8vw; width: 84vw; }
  .lw-still-step { grid-template-columns: 1fr; gap: 28px; }
  .lw-drawing { max-height: 36svh; }
}
`;

export default LiveWire;
