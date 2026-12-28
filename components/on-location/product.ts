/**
 * On Location — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OPEN_FRAGMENT, OPEN_VERTEX, PLACE, PRODUCT_FRAGMENT, PRODUCT_VERTEX } from "./shader";

type Uniforms = Record<string, THREE.IUniform>;
const WAYS = 72;
/** How deep it stands in the water, as a part of its height. */
const SINK = 0.045;

export interface Product {
  group: THREE.Group;
  /** Swap between the real thing and its upside-down twin in the water. */
  flip(on: boolean): void;
  dispose(): void;
}

/** Works out, on the graphics card, how much open sky each point of any model can see. */
async function measureOpen(renderer: THREE.WebGLRenderer, group: THREE.Group, rows: number, points: THREE.Points[], tall: number) {
  const open = new THREE.WebGLRenderTarget(1024, rows, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const depth = new THREE.DepthTexture(512, 512);
  const view = new THREE.WebGLRenderTarget(512, 512, { depthTexture: depth });
  const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const uniforms: Uniforms = { uDepth: { value: depth }, uFrom: { value: new THREE.Matrix4() }, uWay: { value: new THREE.Vector3() }, uShare: { value: 4 / WAYS }, uRows: { value: rows } };
  const add = new THREE.ShaderMaterial({ vertexShader: OPEN_VERTEX, fragmentShader: OPEN_FRAGMENT, uniforms, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
  const solid = new THREE.Scene();
  solid.add(group);
  solid.overrideMaterial = plain;
  const dots = new THREE.Scene();
  points.forEach((one) => {
    one.material = add;
    dots.add(one);
  });
  const reach = tall * 0.75;
  const eye = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 0.01, reach * 4);
  renderer.setRenderTarget(open);
  renderer.clear();
  for (let i = 0; i < WAYS; i++) {
    // A few at a time, so the page above keeps scrolling.
    if (i % 6 === 5) {
      renderer.autoClear = true;
      renderer.setRenderTarget(null);
      await new Promise((next) => requestAnimationFrame(next));
    }
    const y = 1 - ((i + 0.5) / WAYS) * 2;
    const r = Math.sqrt(1 - y * y);
    const way = uniforms.uWay.value.set(Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r) as THREE.Vector3;
    eye.position.copy(way).multiplyScalar(reach * 2);
    eye.position.y += tall / 2;
    eye.up.set(0, Math.abs(y) > 0.95 ? 0 : 1, Math.abs(y) > 0.95 ? 1 : 0);
    eye.lookAt(0, tall / 2, 0);
    eye.updateMatrixWorld();
    (uniforms.uFrom.value as THREE.Matrix4).multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    renderer.autoClear = true;
    renderer.setRenderTarget(view);
    renderer.render(solid, eye);
    renderer.autoClear = false;
    renderer.setRenderTarget(open);
    renderer.render(dots, eye);
  }
  renderer.autoClear = true;
  renderer.setRenderTarget(null);
  solid.remove(group);
  solid.overrideMaterial = null;
  [depth, view, plain, add].forEach((one) => one.dispose());
  return open;
}

/** The product's footprint, seen from below: only what stands within a few millimetres of the ground. */
function takePrint(renderer: THREE.WebGLRenderer, group: THREE.Group, wide: number, tall: number) {
  const print = new THREE.WebGLRenderTarget(256, 256, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const scene = new THREE.Scene();
  scene.add(group);
  scene.overrideMaterial = white;
  // From above the image would be cut by everything over it, so the view starts just over the ground.
  const eye = new THREE.OrthographicCamera(-wide / 2, wide / 2, -wide / 2, wide / 2, 0, tall * 0.12);
  eye.position.y = tall * 0.05;
  eye.up.set(0, 0, -1);
  eye.lookAt(0, -1, 0);
  eye.updateMatrixWorld();
  const clear = renderer.getClearColor(new THREE.Color());
  const alpha = renderer.getClearAlpha();
  renderer.setClearColor(0x000000, 1);
  renderer.setRenderTarget(print);
  renderer.render(scene, eye);
  renderer.setRenderTarget(null);
  renderer.setClearColor(clear, alpha);
  scene.remove(group);
  white.dispose();
  return print;
}

/** Any .glb: stood on the water at the origin, `tall` metres high, in its own colours and finishes. */
export async function loadProduct(renderer: THREE.WebGLRenderer, src: string, tall: number, turn: number, shared: Uniforms): Promise<Product> {
  const { scene } = await new GLTFLoader().loadAsync(src);
  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(scene);
  inner.rotation.y = turn;
  group.add(inner);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner, true);
  const scale = tall / (box.max.y - box.min.y);
  group.scale.setScalar(scale);
  group.position.set((-(box.min.x + box.max.x) / 2) * scale, (-box.min.y - (box.max.y - box.min.y) * SINK) * scale, (-(box.min.z + box.max.z) / 2) * scale);
  group.updateMatrixWorld(true);

  const made: { dispose(): void }[] = [];
  const points: THREE.Points[] = [];
  const flip = { value: 1 };
  const open: THREE.IUniform = { value: null };
  let next = 0;
  let foot = 0;
  scene.traverse((node) => {
    const mesh = node as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
    if (!mesh.isMesh) return;
    const old = mesh.material as THREE.MeshStandardMaterial;
    const geometry = mesh.geometry;
    const count = geometry.attributes.position.count;
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const at = new Float32Array(count);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      at[i] = next + i;
      v.fromBufferAttribute(geometry.attributes.position, i).applyMatrix4(mesh.matrixWorld);
      if (v.y < tall * 0.06) foot = Math.max(foot, Math.hypot(v.x, v.z));
    }
    next += count;
    geometry.setAttribute("aPoint", new THREE.BufferAttribute(at, 1));
    const defines: Record<string, string> = { FAR_LOOK: "", NO_DUNES: "", IN_PRODUCT: "" };
    if (old.map) defines.USE_PICTURE = "";
    if (old.normalMap) defines.USE_BUMPS = "";
    // The page's own shader reads these as they are, so nothing converts them on the way in.
    if (old.map) old.map.colorSpace = THREE.NoColorSpace;
    [old.map, old.normalMap].forEach((map) => map && (map.anisotropy = 8));
    mesh.material = new THREE.ShaderMaterial({
      vertexShader: PRODUCT_VERTEX,
      fragmentShader: PLACE + PRODUCT_FRAGMENT,
      defines,
      uniforms: {
        ...shared,
        uFlip: flip,
        uOpen: open,
        uTop: { value: tall },
        uColour: { value: old.color?.clone() ?? new THREE.Color("#ccc") },
        uRough: { value: Math.max(0.03, old.roughness ?? 0.5) },
        uMetal: { value: old.metalness ?? 0 },
        uPicture: { value: old.map ?? null },
        uBumps: { value: old.normalMap ?? null },
      },
      side: THREE.DoubleSide,
    });
    mesh.frustumCulled = false;
    const dots = new THREE.Points(geometry);
    dots.matrixAutoUpdate = false;
    dots.matrix.copy(mesh.matrixWorld);
    dots.frustumCulled = false;
    points.push(dots);
    made.push(geometry, mesh.material, old);
    [old.map, old.normalMap].forEach((map) => map && made.push(map));
  });
  const target = await measureOpen(renderer, group, Math.ceil(next / 1024), points, tall);
  open.value = target.texture;
  const print = takePrint(renderer, group, shared.uPrintWide.value, tall);
  shared.uPrint.value = print.texture;
  made.push(target, print);
  shared.uFoot.value = foot;
  return {
    group,
    flip: (on) => {
      flip.value = on ? -1 : 1;
    },
    dispose: () => made.forEach((one) => one.dispose()),
  };
}
