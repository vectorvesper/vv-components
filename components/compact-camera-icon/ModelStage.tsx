"use client";

/**
 * Compact Camera Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { useThreeScene } from "@vectorvesper/motion/three";

export interface ModelProps {
  /** Where the file is, if you moved it, for example to a CDN. Default: the .gltf beside this component. */
  src?: string;
  /** What screen readers call it. */
  label?: string;
  /** Degrees it is turned at the start. */
  turn?: number;
  /** How fast it turns by itself, in degrees a second. 0 keeps it still, and so does a visitor's reduced motion setting. Default 18. */
  spin?: number;
  /** Whether visitors can turn it by dragging or with the arrow keys. Default true. */
  drag?: boolean;
  /** Colour of its shadow. "none" leaves the shadow out. */
  shadow?: string;
  className?: string;
  style?: React.CSSProperties;
}

/** A pale room with three soft lamps. It is seen only in what shines. */
function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene(), keep: { dispose(): void }[] = [];
  const add = (g: THREE.BufferGeometry, tone: number, side: THREE.Side, at?: [number, number, number]) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(tone, tone, tone * 1.02), side }), mesh = new THREE.Mesh(g, m);
    if (at) {
      mesh.position.set(...at);
      mesh.lookAt(0, 0, 0);
    }
    keep.push(g, m);
    room.add(mesh);
  };
  add(new THREE.SphereGeometry(30, 32, 24), 0.55, THREE.BackSide);
  add(new THREE.PlaneGeometry(11, 8), 8, THREE.DoubleSide, [-9, 10, 8]);
  add(new THREE.PlaneGeometry(2, 15), 5, THREE.DoubleSide, [13, 4, 5]);
  add(new THREE.PlaneGeometry(2, 13), 3, THREE.DoubleSide, [-14, 3, -3]);
  // Something dark in front, so metal has an edge to it.
  add(new THREE.PlaneGeometry(9, 14), 0.04, THREE.DoubleSide, [5, -1, 13]);
  const maker = new THREE.PMREMGenerator(renderer), made = maker.fromScene(room, 0.012);
  maker.dispose();
  keep.forEach((k) => k.dispose());
  return made;
}

/** Every material and picture in the model, let go. */
function free(object: THREE.Object3D) {
  object.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.Material[]) {
      for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
      m.dispose();
    }
  });
}

/** Stands one model on a floor and fills whatever box you put it in. */
export function ModelStage({ src, label = "3D model", turn = -28, spin = 18, drag = true, shadow = "#0b1a20", className, style }: ModelProps & { src: string }) {
  const rate = useRef(0);
  const hand = useRef({ angle: 0, speed: 0, held: false, x: 0, last: 0 });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => {
      rate.current = quiet.matches ? 0 : (spin * Math.PI) / 180;
    };
    set();
    quiet.addEventListener("change", set);
    return () => quiet.removeEventListener("change", set);
  }, [spin]);

  const build = {
    renderer: () => {
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.95;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      return renderer;
    },
    async setup({ renderer }: { renderer: THREE.WebGLRenderer }) {
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.05, 40), room = studio(renderer);
      scene.environment = room.texture;
      const stand = new THREE.Group();
      scene.add(stand);
      let tall = 1.5;
      try {
        const object = (await new GLTFLoader().loadAsync(src)).scene;
        object.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(object, true), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
        const holder = new THREE.Group();
        holder.add(object);
        holder.position.set(-mid.x, -box.min.y, -mid.z);
        stand.add(holder);
        stand.scale.setScalar(1.5 / Math.max(size.y, Math.hypot(size.x, size.z) * 0.86));
        tall = size.y * stand.scale.x;
        object.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const m = [o.material].flat()[0] as THREE.Material;
          o.castShadow = !(m.transparent && m.opacity < 0.4);
          o.receiveShadow = true;
        });
        setFailed(false);
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
      const lamp = new THREE.DirectionalLight("#fff8ee", 2.1);
      lamp.position.set(-2.2, 4.6, 2.6);
      lamp.castShadow = true;
      lamp.shadow.mapSize.setScalar(2048);
      lamp.shadow.radius = 7;
      lamp.shadow.bias = -0.0003;
      lamp.shadow.normalBias = 0.012;
      Object.assign(lamp.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 10 });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: shadow === "none" ? "#000" : shadow, opacity: 0.26 }));
      floor.receiveShadow = true;
      floor.visible = shadow !== "none";
      scene.add(lamp, floor);
      const start = (turn * Math.PI) / 180;
      return {
        scene,
        camera,
        resize(width: number, height: number) {
          camera.aspect = width / height;
          const far = Math.max(4.6, 4.1 / camera.aspect);
          camera.position.set(0, tall / 2 + far * 0.24, far);
          camera.lookAt(0, tall / 2 - 0.13, 0);
          camera.updateProjectionMatrix();
        },
        update({ dt }: { dt: number }) {
          const h = hand.current;
          if (!h.held) {
            h.speed += (rate.current - h.speed) * Math.min(1, dt * 1.6);
            h.angle += h.speed * dt;
          }
          stand.rotation.y = start + h.angle;
        },
        dispose() {
          room.dispose();
          lamp.dispose();
          free(scene);
        },
      };
    },
  };
  const { ref, cause } = useThreeScene({ label: `model: ${label}`, cost: "normal", maxDpr: { full: 2, reduced: 1 }, ...build });

  // No scene runs under reduced motion. A model at rest is not motion, so it is drawn once, and again only when someone turns it.
  const still = cause === "reduced-motion";
  const redraw = useRef(() => {});
  const make = useRef(build);
  useEffect(() => {
    make.current = build;
  });
  useEffect(() => {
    const box = ref.current;
    if (!still || !box) return;
    let gone = false, drop = () => {};
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = make.current.renderer();
      } catch {
        setFailed(true);
        return;
      }
      const made = await make.current.setup({ renderer });
      const size = new ResizeObserver(() => redraw.current());
      drop = () => {
        size.disconnect();
        redraw.current = () => {};
        made.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
      if (gone) return drop();
      renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      box.append(renderer.domElement);
      redraw.current = () => {
        const { clientWidth: width, clientHeight: height } = box;
        if (!width || !height) return;
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
        renderer.setSize(width, height, false);
        made.resize(width, height);
        made.update({ dt: 0 });
        renderer.render(made.scene, made.camera);
      };
      size.observe(box);
    }, { rootMargin: "200px" });
    near.observe(box);
    return () => {
      gone = true;
      near.disconnect();
      drop();
    };
  }, [ref, still, src]);

  return (
    <div
      ref={ref}
      role="img"
      tabIndex={drag ? 0 : undefined}
      aria-label={drag ? `${label}. Turn it with the left and right arrow keys.` : label}
      className={className}
      style={{ position: "relative", width: "100%", height: "100%", userSelect: "none", ...(drag && { cursor: "grab", touchAction: "pan-y" }), ...style }}
      onPointerDown={(e) => {
        if (!drag) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        Object.assign(hand.current, { held: true, x: e.clientX, last: e.timeStamp, speed: 0 });
      }}
      onPointerMove={(e) => {
        const h = hand.current;
        if (!h.held) return;
        const by = (e.clientX - h.x) * 0.0085;
        h.angle += by;
        h.speed = Math.max(-6, Math.min(6, by / Math.max(0.008, (e.timeStamp - h.last) / 1000)));
        h.x = e.clientX;
        h.last = e.timeStamp;
        if (still) redraw.current();
      }}
      onPointerUp={() => {
        hand.current.held = false;
      }}
      onPointerCancel={() => {
        hand.current.held = false;
      }}
      onKeyDown={(e) => {
        if (!drag) return;
        const way = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
        if (still && way) {
          hand.current.angle += way * 0.26;
          redraw.current();
        } else if (way) hand.current.speed = way * 2.4;
      }}
    >
      {(failed || cause === "device-floor" || cause === "context-lost") && (
        <p style={{ position: "absolute", inset: "50% 0 auto", margin: 0, padding: "0 24px", textAlign: "center" }}>
          {failed ? "This model didn’t load." : `${label} can’t be shown in 3D here.`}
        </p>
      )}
    </div>
  );
}
