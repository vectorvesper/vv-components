"use client";

/**
 * On Location — Vector Vesper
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
import { makeLocation } from "./scene";
import type { World } from "./worlds";

export interface OnLocationProps {
  /** The product, as a .glb. It never moves. */
  model: string;
  /** Turn it round, in degrees. */
  turn?: number;
  /** The two places, in order. The sea always comes first: it is what goes out. */
  worlds: [World, World];
  /** The words on the plain page, before there is a place. */
  children: React.ReactNode;
  /** The words that stand in each place. */
  words: [React.ReactNode, React.ReactNode];
  /** The words on the plain page it ends on. */
  end: React.ReactNode;
  /** The page it starts on, and the page it ends on. */
  brand: { page: string; ink: string; next: string; nextInk: string };
  /** Pictures of the same four moments, for anyone who asked for less motion or can't run the scene. */
  stills?: [string, string, string, string];
  /** How far it scrolls, in screens. */
  length?: number;
  className?: string;
  style?: React.CSSProperties;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const part = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));
const ease = (x: number) => x * x * (3 - 2 * x);

/** The scroll, in order: mist lifts off the sea, the tide goes out, the dunes stand up, dust brings the page back. */
function moments(p: number) {
  const dust = part(p, 0.86, 0.985);
  const back = ease(part(p, 0.88, 0.97));
  return {
    mist: p < 0.7 ? 1 - part(p, 0.05, 0.3) : dust,
    stir: ease(part(p, 0.025, 0.14)) * (1 - 0.55 * ease(part(p, 0.46, 0.58))),
    studio: p < 0.7 ? 1 - ease(part(p, 0.1, 0.2)) : back,
    ebb: part(p, 0.47, 0.7),
    place: ease(part(p, 0.5, 0.72)),
    dunes: ease(part(p, 0.6, 0.76)),
    hours: [part(p, 0.1, 0.5), part(p, 0.7, 1)] as [number, number],
    say: [1 - ease(part(p, 0.06, 0.1)), ease(part(p, 0.27, 0.32)) * (1 - ease(part(p, 0.47, 0.51))), ease(part(p, 0.72, 0.77)) * (1 - ease(part(p, 0.86, 0.9))), ease(part(p, 0.95, 0.99))],
  };
}

/** Where the product stands and where the horizon runs, by the shape of the screen. */
function framing(width: number, height: number) {
  const wide = width / height;
  if (wide < 0.8) return { x: 0.5, tall: 0.44, line: 0.29 };
  return { x: wide < 1.3 ? 0.72 : 0.68, tall: 0.64, line: 0.385 };
}

export function OnLocation({ model, turn = 0, worlds, children, words, end, brand, stills, length = 6, className, style }: OnLocationProps) {
  const trackRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const says = React.useRef<(HTMLDivElement | null)[]>([]);
  const live = React.useRef(brand);
  React.useLayoutEffect(() => {
    live.current = brand;
  });
  const motion = React.useRef({ p: 0, v: 0, first: true });
  const track = React.useRef({ top: 0, height: 1 });

  React.useEffect(() => getSensorBus().retain(), []);
  React.useEffect(() => {
    const el = trackRef.current;
    const stage = stageRef.current;
    if (!el || !stage) return;
    const measure = () => {
      const { tall, line } = framing(stage.offsetWidth, stage.offsetHeight);
      const upright = stage.offsetWidth < stage.offsetHeight * 0.8;
      // Beside the product the words stand just over the horizon; above it on a tall screen.
      stage.style.setProperty("--vv-line", `${(upright ? line + tall * 0.51 + 0.05 : line + 0.03) * 100}%`);
      stage.style.setProperty("--vv-wide", upright ? "100%" : "42vw");
      track.current = { top: el.getBoundingClientRect().top + window.scrollY, height: el.offsetHeight - stage.offsetHeight };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  const { ref, cause } = useThreeScene({
    label: "on-location",
    cost: "normal",
    preload: 1400,
    maxDpr: { full: 1.5, reduced: 1 },
    renderer: () => new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" }),
    async setup({ renderer }) {
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      const place = await makeLocation(renderer, model, (turn * Math.PI) / 180, worlds);
      await document.fonts?.ready;
      await place.prepare();
      return {
        scene: place.scene,
        camera: place.camera,
        resize(width, height) {
          place.resize(width, height, renderer.getPixelRatio(), framing(width, height));
        },
        update({ dt }) {
          const { page, next } = live.current;
          const { p } = motion.current;
          place.update(moments(p), p < 0.7 ? page : next, Math.min(dt, 0.05));
        },
        render() {
          place.render();
          stageRef.current?.setAttribute("data-ready", "");
        },
        dispose: () => place.dispose(),
      };
    },
  });

  const still = cause === "reduced-motion" || cause === "device-floor" || cause === "context-lost";

  React.useEffect(
    () => {
      if (still) return;
      return getConductor().subscribe("update", (dt) => {
        const m = motion.current;
        const step = Math.min(dt, 0.25);
        const goal = clamp01((getSensorBus().state.scroll.y - track.current.top) / Math.max(1, track.current.height));
        if (m.first) {
          m.p = goal;
          m.first = false;
        }
        const k = 11;
        const gap = m.p - goal;
        const push = (m.v + k * gap) * step;
        const decay = Math.exp(-k * step);
        m.v = (m.v - k * push) * decay;
        m.p = goal + (gap + push) * decay;
        const now = moments(m.p);
        // Underneath the scene the page still changes colour, in case the scene is late or never comes.
        if (stageRef.current) stageRef.current.style.background = `color-mix(in oklab, ${live.current.next} ${part(m.p, 0.8, 0.9) * 100}%, ${live.current.page})`;
        now.say.forEach((shown, i) => {
          const el = says.current[i];
          if (!el) return;
          el.style.opacity = String(shown);
          el.toggleAttribute("inert", shown < 0.5);
        });
      }, { label: "on-location", priority: "essential" });
    },
    [still],
  );

  if (still) {
    return (
      <section key="still" ref={trackRef} className={className} style={style}>
        <div ref={stageRef}>
          {[children, words[0], words[1], end].map((said, i) => (
            <div
              key={i}
              style={{
                display: "grid",
                alignItems: "center",
                minHeight: "100svh",
                boxSizing: "border-box",
                padding: "12svh 7vw",
                color: i === 3 ? brand.nextInk : brand.ink,
                background: `${i === 3 ? brand.next : brand.page}${stills ? ` url("${stills[i]}") 68% 100% / cover no-repeat` : ""}`,
              }}
            >
              <div style={{ width: "fit-content", maxWidth: "min(42vw, 100%)" }}>{said}</div>
            </div>
          ))}
          <div ref={ref} hidden />
        </div>
      </section>
    );
  }

  return (
    <section key="moving" ref={trackRef} className={className} style={{ position: "relative", height: `${(1 + length) * 100}svh`, ...style }}>
      <div ref={stageRef} style={{ position: "sticky", top: 0, height: "100svh", overflow: "hidden", background: brand.page, color: brand.ink }}>
        <div ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
        {[children, words[0], words[1], end].map((said, i) => (
          <div
            key={i}
            ref={(el) => {
              says.current[i] = el;
            }}
            style={{ position: "absolute", left: "7vw", right: "7vw", bottom: "var(--vv-line, 41.5svh)", color: i === 3 ? brand.nextInk : undefined, opacity: i ? 0 : 1, pointerEvents: "none" }}
          >
            <div style={{ pointerEvents: "auto", width: "fit-content", maxWidth: "var(--vv-wide, 42vw)" }}>{said}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
