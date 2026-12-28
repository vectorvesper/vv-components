"use client";

/**
 * Murmuration — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */

import * as React from "react";
import * as THREE from "three";
import { useThreeScene } from "@vectorvesper/motion/three";
import { useSensorBus } from "@vectorvesper/motion/react";

export interface MurmurationProps {
  children?: React.ReactNode;
  /** A word or short name the flock gathers into. Leave it out for a flock that only flies. */
  text?: string;
  font?: string;
  weight?: number | string;
  /** Where the word sits, as shares of the box: centre across, centre down, and width. */
  place?: [number, number, number];
  /** How many birds, for every 1000 px² of the box. */
  density?: number;
  /** The birds' colour. */
  colour?: string;
  /** Seconds the flock flies free, then seconds it holds the word. */
  rhythm?: [number, number];
  /** Whether the birds scatter from the pointer. */
  touch?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const BIRD_VERT = /* glsl */ `
  attribute vec4 bird; // x, y, heading, wingbeat phase
  attribute float depth;
  uniform vec2 size;
  uniform float time;
  uniform float span;
  varying float vDepth;
  void main() {
    // Each bird is two wings either side of the body; the tips beat up and down
    float side = position.x;
    float beat = sin(bird.w + time * (11.0 + depth * 5.0));
    vec2 p = vec2(position.y - abs(side) * 0.35, side * (0.55 + 0.45 * beat));
    float s = span * (0.55 + depth * 0.65);
    float c = cos(bird.z), sn = sin(bird.z);
    p = vec2(p.x * c - p.y * sn, p.x * sn + p.y * c) * s;
    vec2 at = bird.xy + p;
    vDepth = depth;
    gl_Position = vec4(at.x / size.x * 2.0 - 1.0, 1.0 - at.y / size.y * 2.0, 0.0, 1.0);
  }
`;

const BIRD_FRAG = /* glsl */ `
  uniform vec3 colour;
  varying float vDepth;
  void main() {
    // Far birds are fainter in the evening haze
    gl_FragColor = vec4(colour, 0.45 + vDepth * 0.55);
  }
`;

export function Murmuration({
  children,
  text,
  font = "system-ui, sans-serif",
  weight = 800,
  place = [0.5, 0.4, 0.74],
  density = 2.6,
  colour = "#15131a",
  rhythm = [7, 4],
  touch = true,
  className = "",
  style,
}: MurmurationProps) {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const opts = React.useRef({ text, font, weight, place, density, colour, rhythm, touch });
  React.useEffect(() => {
    opts.current = { text, font, weight, place, density, colour, rhythm, touch };
  });
  const bus = useSensorBus();
  const [drawn, setDrawn] = React.useState(false);

  const { ref, mounted } = useThreeScene({
    label: "Murmuration",
    maxDpr: { full: 2, reduced: 1.25 },
    renderer: () => new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }),
    setup({ renderer, width, height }) {
      renderer.setClearColor(0x000000, 0);
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const scene = new THREE.Scene();
      let W = width;
      let H = height;

      // A bird: two triangles, one each side of the body
      const wing = new THREE.BufferGeometry();
      wing.setAttribute(
        "position",
        new THREE.Float32BufferAttribute([0, 0.5, 0, 0, -0.5, 0, -1, -0.1, 0, 0, 0.5, 0, 0, -0.5, 0, 1, -0.1, 0], 3),
      );
      const geo = new THREE.InstancedBufferGeometry();
      geo.attributes.position = wing.attributes.position;
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          size: { value: new THREE.Vector2(W, H) },
          time: { value: 0 },
          span: { value: 4 },
          colour: { value: new THREE.Color(opts.current.colour) },
        },
        vertexShader: BIRD_VERT,
        fragmentShader: BIRD_FRAG,
        transparent: true,
        depthTest: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);

      let N = 0;
      let px = new Float32Array(0);
      let py = new Float32Array(0);
      let vx = new Float32Array(0);
      let vy = new Float32Array(0);
      let tx = new Float32Array(0);
      let ty = new Float32Array(0);
      let heading = new Float32Array(0);
      let birdAttr = new THREE.InstancedBufferAttribute(new Float32Array(0), 4);

      let s = 3;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

      // Points inside the word, one for each bird, read off a canvas
      const targets = () => {
        const o = opts.current;
        if (!o.text) return;
        const c = document.createElement("canvas");
        const cw = Math.round(W * o.place[2]);
        const ch = Math.round(cw * 0.5);
        c.width = cw;
        c.height = ch;
        const ctx = c.getContext("2d")!;
        let size = ch;
        ctx.font = `${o.weight} ${size}px ${o.font}`;
        size = Math.min(ch * 0.9, (size * cw) / Math.max(1, ctx.measureText(o.text).width));
        ctx.font = `${o.weight} ${size}px ${o.font}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(o.text, cw / 2, ch / 2);
        const data = ctx.getImageData(0, 0, cw, ch).data;
        const ox = W * o.place[0] - cw / 2;
        const oy = H * o.place[1] - ch / 2;
        let placed = 0;
        for (let tries = 0; placed < N && tries < N * 400; tries++) {
          const x = Math.floor(rnd() * cw);
          const y = Math.floor(rnd() * ch);
          if (data[(y * cw + x) * 4 + 3] > 128) {
            tx[placed] = ox + x;
            ty[placed] = oy + y;
            placed++;
          }
        }
        // Spares circle round the word in a loose ring
        for (let i = placed; i < N; i++) {
          const a = rnd() * Math.PI * 2;
          tx[i] = W * o.place[0] + Math.cos(a) * cw * (0.55 + rnd() * 0.15);
          ty[i] = H * o.place[1] + Math.sin(a) * ch * (0.6 + rnd() * 0.2);
        }
      };

      const populate = (w: number, h: number) => {
        W = w;
        H = h;
        mat.uniforms.size.value.set(w, h);
        mat.uniforms.span.value = Math.max(3, Math.min(5.5, Math.sqrt(w * h) / 230));
        N = Math.min(6000, Math.round(((w * h) / 1000) * opts.current.density));
        px = new Float32Array(N);
        py = new Float32Array(N);
        vx = new Float32Array(N);
        vy = new Float32Array(N);
        tx = new Float32Array(N);
        ty = new Float32Array(N);
        heading = new Float32Array(N);
        const depth = new Float32Array(N);
        const data = new Float32Array(N * 4);
        for (let i = 0; i < N; i++) {
          // They arrive as one loose cloud
          const a = rnd() * Math.PI * 2;
          const r = Math.sqrt(rnd()) * Math.min(w, h) * 0.22;
          px[i] = w * 0.3 + Math.cos(a) * r * 1.6;
          py[i] = h * 0.35 + Math.sin(a) * r;
          vx[i] = 140 + rnd() * 40;
          vy[i] = (rnd() - 0.5) * 40;
          depth[i] = rnd();
          data[i * 4 + 3] = rnd() * 6.28;
        }
        birdAttr = new THREE.InstancedBufferAttribute(data, 4);
        birdAttr.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute("bird", birdAttr);
        geo.setAttribute("depth", new THREE.InstancedBufferAttribute(depth, 1));
        geo.instanceCount = N;
        targets();
      };
      populate(width, height);
      if (opts.current.text) {
        document.fonts?.load(`${opts.current.weight} 100px ${opts.current.font}`).then(() => targets());
      }

      // Neighbours are found through a grid of cells
      const CELL = 26;
      let gw = 0;
      let gh = 0;
      let head = new Int32Array(0);
      let next = new Int32Array(0);

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let clock = 0;
      let gather = 0;
      let wander = rnd() * 100;
      let hand: { x: number; y: number } | null = null;
      let shown = false;

      return {
        scene,
        camera,
        resize(w, h) {
          populate(w, h);
        },
        update({ dt }) {
          const o = opts.current;
          const step = Math.min(dt, 1 / 30);
          mat.uniforms.colour.value.set(o.colour);
          if (still) {
            // Under reduced motion the word simply stands, made of resting birds
            for (let i = 0; i < N; i++) {
              px[i] = o.text ? tx[i] : px[i];
              py[i] = o.text ? ty[i] : py[i];
            }
          } else {
            clock += step;
            mat.uniforms.time.value = clock;
            const [free, hold] = o.rhythm;
            const phase = (clock + free - 3) % (free + hold);
            const want = o.text && phase > free ? 1 : 0;
            gather += (want - gather) * (1 - Math.exp(-step * (want ? 1.4 : 2.2)));

            // The flock follows a slow, wandering lead across the sky
            wander += step * 0.18;
            const leadX = W * (0.5 + 0.24 * Math.sin(wander * 1.3) * Math.cos(wander * 0.7));
            const leadY = H * (0.38 + 0.16 * Math.sin(wander * 1.9 + 1.0));

            gw = Math.ceil(W / CELL) + 1;
            gh = Math.ceil(H / CELL) + 1;
            if (head.length !== gw * gh) head = new Int32Array(gw * gh);
            head.fill(-1);
            if (next.length !== N) next = new Int32Array(N);
            for (let i = 0; i < N; i++) {
              const cx = Math.min(gw - 1, Math.max(0, Math.floor(px[i] / CELL)));
              const cy = Math.min(gh - 1, Math.max(0, Math.floor(py[i] / CELL)));
              const c = cy * gw + cx;
              next[i] = head[c];
              head[c] = i;
            }

            const box = rootRef.current?.getBoundingClientRect();
            const p = bus.state.pointer;
            let fx = -1e6;
            let fy = -1e6;
            if (o.touch && box && p && Number.isFinite(p.x)) {
              const lx = p.x - box.left;
              const ly = p.y - box.top;
              if (lx >= 0 && ly >= 0 && lx <= box.width && ly <= box.height) {
                if (!hand) hand = { x: lx, y: ly };
                const a = 1 - Math.exp(-step * 16);
                hand.x += (lx - hand.x) * a;
                hand.y += (ly - hand.y) * a;
                fx = hand.x;
                fy = hand.y;
              } else hand = null;
            }
            const FEAR = Math.min(W, H) * 0.16;

            for (let i = 0; i < N; i++) {
              const x = px[i];
              const y = py[i];
              let ax = 0;
              let ay = 0;
              let mx = 0;
              let my = 0;
              let cx = 0;
              let cy = 0;
              let sx = 0;
              let sy = 0;
              let n = 0;
              const gx0 = Math.floor(x / CELL);
              const gy0 = Math.floor(y / CELL);
              let seen = 0;
              for (let gy = gy0 - 1; gy <= gy0 + 1 && seen < 14; gy++) {
                if (gy < 0 || gy >= gh) continue;
                for (let gx = gx0 - 1; gx <= gx0 + 1 && seen < 14; gx++) {
                  if (gx < 0 || gx >= gw) continue;
                  for (let j = head[gy * gw + gx]; j !== -1 && seen < 14; j = next[j]) {
                    if (j === i) continue;
                    const dx = px[j] - x;
                    const dy = py[j] - y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 > CELL * CELL) continue;
                    seen++;
                    n++;
                    mx += vx[j];
                    my += vy[j];
                    cx += dx;
                    cy += dy;
                    if (d2 < 64) {
                      const k = 1 / (d2 + 1);
                      sx -= dx * k;
                      sy -= dy * k;
                    }
                  }
                }
              }
              const free = 1 - gather;
              if (n > 0) {
                // Match the neighbours' heading, keep close to them, never touch
                ax += ((mx / n - vx[i]) * 1.6 + (cx / n) * 2.2) * free;
                ay += ((my / n - vy[i]) * 1.6 + (cy / n) * 2.2) * free;
              }
              ax += sx * 900;
              ay += sy * 900;
              // Drawn towards the lead, and turned back from the edges
              ax += (leadX - x) * 0.45 * free;
              ay += (leadY - y) * 0.45 * free;
              const m = 60;
              if (x < m) ax += (m - x) * 6;
              if (x > W - m) ax -= (x - W + m) * 6;
              if (y < m) ay += (m - y) * 6;
              if (y > H * 0.85) ay -= (y - H * 0.85) * 6;

              // Gathering: each bird flies to its place in the word and holds there
              if (gather > 0.001) {
                const dx = tx[i] - x;
                const dy = ty[i] - y;
                ax += (dx * 9 - vx[i] * 4.2) * gather;
                ay += (dy * 9 - vy[i] * 4.2) * gather;
              }

              // A hand in the sky is a falcon: the birds near it break away
              const hx = x - fx;
              const hy = y - fy;
              const hd = Math.hypot(hx, hy);
              if (hd < FEAR) {
                const k = (1 - hd / FEAR) ** 2 * 5200;
                ax += (hx / (hd + 1)) * k;
                ay += (hy / (hd + 1)) * k;
              }

              let nvx = vx[i] + ax * step;
              let nvy = vy[i] + ay * step;
              const sp = Math.hypot(nvx, nvy);
              const max = 300;
              const min = 110 * free;
              if (sp > max) {
                nvx *= max / sp;
                nvy *= max / sp;
              } else if (sp < min && sp > 0) {
                nvx *= min / sp;
                nvy *= min / sp;
              }
              vx[i] = nvx;
              vy[i] = nvy;
              px[i] = x + nvx * step;
              py[i] = y + nvy * step;
              // Heading turns smoothly, and holds while a bird hovers in the word
              if (sp > 25) {
                const want = Math.atan2(-nvy, nvx);
                let d = want - heading[i];
                d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
                heading[i] += d * Math.min(1, step * 12);
              }
            }
          }

          const arr = birdAttr.array as Float32Array;
          for (let i = 0; i < N; i++) {
            arr[i * 4] = px[i];
            arr[i * 4 + 1] = py[i];
            arr[i * 4 + 2] = heading[i];
          }
          birdAttr.needsUpdate = true;
        },
        render() {
          renderer.render(scene, camera);
          if (!shown) {
            shown = true;
            setDrawn(true);
          }
        },
        dispose() {
          wing.dispose();
          geo.dispose();
          mat.dispose();
        },
      };
    },
  });

  const live = mounted && drawn;
  return (
    <div ref={rootRef} className={`vv-murmuration ${className}`} style={{ position: "relative", isolation: "isolate", overflow: "hidden", ...style }}>
      <div ref={ref} aria-hidden style={{ position: "absolute", inset: 0, zIndex: -1, opacity: live ? 1 : 0, transition: "opacity 0.8s" }} />
      {text && (
        <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{text}</span>
      )}
      {children}
    </div>
  );
}

export default Murmuration;
