"use client";

/**
 * Paper Flight — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { useEffect, useRef, type ReactNode, type CSSProperties } from "react";
import * as T from "three";
import { useSensorBus } from "@vectorvesper/motion/react";
import { useThreeScene } from "@vectorvesper/motion/three";

export type FlightPath = "crosswind" | "orbit" | "braid";
export interface PaperFlightProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  path?: FlightPath;
  /** The centre of the orbit in fractions from the top left. */
  centre?: [number, number];
  /** Reserve the upper left for overlaid copy. */
  protectTitle?: boolean;
  birds?: number;
  speed?: number;
  ink?: string;
  accent?: string;
  paused?: boolean;
  interactive?: boolean;
  /** A static composition for reduced motion and devices without WebGL. */
  poster?: ReactNode;
}

const LIMIT = 520;
type Point = [number, number, number];

// Local X is the keel, Z runs wingtip to wingtip. Creases have separate
// face values so the paper still reads when the bird is only 12px wide.
function crane() {
  const vertices: number[] = [];
  const folds: number[] = [];
  function face(a: Point, b: Point, c: Point, tone: number, wing = 0) {
    for (const v of [a, b, c]) {
      vertices.push(...v);
      folds.push(tone, wing);
    }
  }
  const chest: Point = [0.36, 0.06, 0];
  const base: Point = [-0.49, 0, 0];
  const keel: Point = [-0.07, -0.19, 0];
  const neck: Point = [0.68, 0.49, 0];
  const crown: Point = [0.79, 0.52, 0];
  for (const side of [-1, 1]) {
    const shoulder: Point = [0.24, 0.075, 0.11*side];
    const hip: Point = [-0.34, 0.04, 0.075*side];
    const tail: Point = [-1.07, 0.35, side*0.024];
    const tip: Point = [-0.52, 0.2, side*1.34];
    const joint: Point = [-0.09, 0.135, side*0.66];
    face(keel, chest, shoulder, 0.28);
    face(keel, shoulder, hip, 0.09);
    face(keel, hip, base, 0.32);
    face(hip, base, tail, 0.12);
    face(tail, hip, shoulder, 0.38);
    face(shoulder, neck, crown, 0.21);
    face(chest, shoulder, crown, 0.46);
    face(crown, neck, [1.03,0.31,0], 0.05);
    face(shoulder, hip, joint, 0.34, side);
    face(hip, joint, tip, 0.15, side);
    face(joint, shoulder, tip, 0.56, side);
    face(hip, [-0.63,0.04,side*0.57], tip, 0.05, side);
    face(shoulder, hip, base, 0.19);
    face(shoulder, chest, base, 0.4);
  }
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("fold", new T.Float32BufferAttribute(folds, 2));
  const seeds = new Float32Array(LIMIT * 4);
  let state = 415;
  for (let i = 0; i < seeds.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    seeds[i] = state / 4294967296;
  }
  geometry.setAttribute("seed", new T.InstancedBufferAttribute(seeds, 4));
  return geometry;
}

const vertexShader = /* glsl */ `
attribute vec4 seed;
attribute vec2 fold;
uniform float clock, aspect, influence, protectTitle;
uniform vec2 cursor, focus;
uniform vec3 weights, ink, accent;
varying vec3 pigment;

mat2 turn(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}

// Each crane retains its place in the stream as the three paths crossfade.
// Coordinates are expressed in units of viewport height.
vec2 trajectory(float u, float t) {
  float x = u*1.42-.21;
  float offset = (seed.y+seed.z-1.);
  float sway = .036*sin(t*.54+u*11.+seed.w*3.);
  float wave = .5+.5*sin(8.2*x-t*.43);
  vec2 a = vec2(x*aspect,.56-.235*x+.105*sin(5.9*x-.82+t*.21)
         +offset*(.102+.157*wave)+sway);
  float phi = 6.283185*u;
  float radius = min(.31,.305*aspect)*(.95+offset*.34+.08*sin(3.*phi+t*.48));
  vec2 b = focus + vec2(cos(phi),sin(phi)*.78)*radius;
  float strand = seed.z>.5 ? 1. : -1.;
  vec2 c = vec2(x*aspect,.46+.151*strand*sin(x*8.8-t*.43)
         +.088*(seed.y-.5)+.032*cos(seed.w*6.28+x*7.+t*.44));
  vec2 at = a*weights.x+b*weights.y+c*weights.z;
  vec2 away = at-cursor;
  float range = min(.21,.32*aspect);
  float reach = 1.-smoothstep(.0,range,length(away));
  at += away * (influence*3.0*reach);
  // Bend the paths around the heading and controls with a smooth lower
  // bound. Sampling this curve for the tangent makes the birds steer too.
  float narrow = 1.-smoothstep(.64,1.06,aspect);
  float left = 1.-smoothstep(.385+.32*narrow,.59+.28*narrow,at.x/aspect);
  float ceiling = mix(.135,.39-.073*narrow,left);
  float delta = at.y-ceiling;
  at.y += protectTitle*.5*(sqrt(delta*delta+.005)-delta);
  return at;
}

void main(){
  float nearBird = pow(seed.w, 9.);
  float u = fract(seed.x+clock*(.028+.017*seed.z+.015*nearBird));
  vec2 at = trajectory(u,clock);
  vec2 forward = trajectory(u+.002,clock)-trajectory(u-.002,clock);
  vec2 bearing = forward/max(.00001,length(forward));
  float heading = atan(-bearing.y,abs(bearing.x)+.35);
  float yaw = 3.14159*(1.-smoothstep(-.38,.38,bearing.x));
  float beat = clock*(4.1+seed.z*2.6)+seed.y*87.;
  float lift = .45+.55*sin(beat)*(.68+.32*cos(clock*.88+seed.x*44.));
  vec3 v = position;
  if (fold.y!=0.) {
    float hinge = v.z*fold.y;
    float w = smoothstep(.11,.54,hinge);
    vec2 axis = vec2(hinge-.11,v.y-.075);
    axis = turn(lift*w)*axis;
    v.zy = vec2((axis.x+.11)*fold.y,axis.y+.075);
  }
  float bank = .44+.34*sin(clock*.77+seed.x*55.)+.23*cos(heading);
  v.yz = turn(bank)*v.yz;
  v.xz = turn(yaw+.24*sin(clock*.44+seed.z*21.)-.34)*v.xz;
  v.xy = turn(heading+.042*sin(beat))*v.xy;
  float size = (.005+.010*seed.z+.048*nearBird)*min(1.,.56+.53*aspect);
  size *= mix(smoothstep(0.,.09,min(u,1.-u)),1.,weights.y);
  vec2 xy = (vec2(at.x,-at.y) + v.xy*size)/vec2(aspect,1.);
  gl_Position = vec4(2.*xy+vec2(-1.,1.),.65-1.25*seed.w-.018*v.z,1.);
  vec3 dye = seed.w>.96 || seed.y<.054 ? accent : ink;
  float shade = fold.x*(.61+.39*sin(lift*fold.y+bank+.65));
  pigment = mix(dye*.59, dye+vec3(.46,.47,.46), shade);
  pigment = mix(pigment,vec3(.94,.87,.74),.43*pow(1.-seed.w,2.));
}`;

export function PaperFlight({
  path = "crosswind", birds = 218, speed = 1, centre = [0.71, 0.413],
  ink = "#101c25", accent = "#d33519", paused = false, interactive = true,
  className, style, children, poster, protectTitle = false,
}: PaperFlightProps) {
  const bus = useSensorBus();
  const options = { path, birds, speed, centre, ink, accent, paused, interactive, protectTitle };
  const config = useRef(options);
  useEffect(() => { config.current = options; });
  const { ref, mounted } = useThreeScene({
    label: "Murmuration · Paper Flight",
    maxDpr: { full: 1.75, reduced: 1 },
    renderer: () => new T.WebGLRenderer({ alpha: true, antialias: true }),
    setup({ renderer }) {
      const camera = new T.OrthographicCamera();
      const scene = new T.Scene();
      const geometry = crane();
      const target = new T.Vector3();
      const weights = new T.Vector3();
      const cursor = new T.Vector2();
      const uni = {
        weights: { value: weights }, cursor: { value: cursor },
        influence: { value: 0 }, aspect: { value: 1 }, clock: { value: 0 },
        protectTitle: { value: 0 },
        focus: { value: new T.Vector2() },
        ink: { value: new T.Color() }, accent: { value: new T.Color() },
      };
      const material = new T.ShaderMaterial({
        side: T.DoubleSide, uniforms: uni, vertexShader,
        fragmentShader: "varying vec3 pigment; void main(){gl_FragColor=vec4(pigment,1.);}",
      });
      const flock = new T.Mesh(geometry,material);
      flock.frustumCulled = false;
      scene.add(flock);
      let active: typeof options | undefined;
      let dirty = true;
      let elapsed = 0;
      const start = new T.Vector3();
      return {
        scene, camera,
        resize() { dirty = true; },
        update({ dt, width, height, quality }) {
          if (!width || !height) return;
          const opts = config.current;
          const aspect = width / height;
          uni.aspect.value = aspect;
          uni.protectTitle.value = opts.protectTitle ? 1 : 0;
          uni.focus.value.set(opts.centre[0]*aspect, opts.centre[1]);
          const count = Math.round(T.MathUtils.clamp(opts.birds, 0, LIMIT)
            * Math.min(1, Math.max(.46, width / 880)) * (quality==="full" ? 1 : .78));
          if (count !== geometry.instanceCount) {
            geometry.instanceCount = count;
            dirty = true;
          }
          if (active !== opts) {
            if (active?.path !== opts.path) {
              start.copy(weights);
              target.set(+(opts.path==="crosswind"), +(opts.path==="orbit"), +(opts.path==="braid"));
              elapsed = active ? 0 : 1;
            }
            uni.ink.value.set(opts.ink).convertLinearToSRGB();
            uni.accent.value.set(opts.accent).convertLinearToSRGB();
            active = opts;
            dirty = true;
          }
          if (opts.paused) {
            weights.copy(target);
            elapsed = 1;
            return;
          }
          const step = Math.min(dt,.07);
          elapsed = Math.min(1,elapsed+step/2.1);
          weights.lerpVectors(start,target,T.MathUtils.smootherstep(elapsed,0,1));
          uni.clock.value += step*T.MathUtils.clamp(opts.speed,0,4);
          const p = bus.state.pointer;
          const box = opts.interactive && p && Number.isFinite(p.x) ? renderer.domElement.getBoundingClientRect() : null;
          const inside = box && p.x>=box.left && p.y>=box.top && p.x<=box.right && p.y<=box.bottom;
          if (box && inside) {
            const follow = uni.influence.value < .01 ? 1 : 1-Math.exp(-step*13);
            cursor.x += ((p.x-box.left)/box.height - cursor.x)*follow;
            cursor.y += ((p.y-box.top)/box.height - cursor.y)*follow;
          }
          uni.influence.value = T.MathUtils.damp(uni.influence.value, inside ? p.down ? 1.6 : 1 : 0, 7, step);
          dirty = true;
        },
        render() {
          if (dirty) renderer.render(scene,camera);
          dirty = false;
        },
      };
    },
  });

  return (
    <div className={className} style={{ position: "relative", isolation: "isolate", overflow: "hidden", ...style }}>
      {!mounted && poster}
      <div ref={ref} aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: -1 }} />
      {children}
    </div>
  );
}
