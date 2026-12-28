/**
 * On Location — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import * as THREE from "three";
import { loadProduct } from "./product";
import { FLOOR, LAND_FRAGMENT, LAND_VERTEX, PLACE, RIPPLE_FRAGMENT, SCREEN_VERTEX, SEA_FRAGMENT, SEA_VERTEX, SHEET_FRAGMENT, SHEET_VERTEX, SKY_FRAGMENT, SKY_VERTEX, WAVE_FRAGMENT, WAVES } from "./shader";
import { HEIGHTS, type World } from "./worlds";

/** The camera stands still at the water's edge for the whole story. */
const EYE = new THREE.Vector3(0, 0.134, 1.25);

/** From a colour on the screen back to the light that makes it. */
const unfilm = (c: number) => (0.155 * Math.min(c, 0.995)) / (1.019 - Math.min(c, 0.995));
function light(hex: string) {
  const c = new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  return new THREE.Vector3(unfilm(c.r), unfilm(c.g), unfilm(c.b));
}

const AIR = 128;
/** The sky's colours, smooth all the way up, in one small picture. */
function paintAir(data: Uint16Array, from: World, to: World, mixed: number) {
  const at = HEIGHTS.map(Math.sqrt);
  const read = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  (["toward", "away"] as const).forEach((side, row) => {
    const c = from[side].map((hex, i) => read(hex).lerp(read(to[side][i]), mixed).toArray());
    for (let i = 0; i < AIR; i++) {
      const u = i / (AIR - 1);
      let k = 0;
      while (k < at.length - 2 && u > at[k + 1]) k++;
      const wide = at[k + 1] - at[k];
      const t = (u - at[k]) / wide;
      for (let ch = 0; ch < 3; ch++) {
        const slope = (j: number) => {
          if (j === 0) return (c[1][ch] - c[0][ch]) / (at[1] - at[0]);
          if (j === at.length - 1) return 0;
          return (c[j + 1][ch] - c[j - 1][ch]) / (at[j + 1] - at[j - 1]);
        };
        const t2 = t * t;
        const t3 = t2 * t;
        const v = (2 * t3 - 3 * t2 + 1) * c[k][ch] + (t3 - 2 * t2 + t) * wide * slope(k) + (3 * t2 - 2 * t3) * c[k + 1][ch] + (t3 - t2) * wide * slope(k + 1);
        data[(row * AIR + i) * 4 + ch] = THREE.DataUtils.toHalfFloat(unfilm(Math.max(0, v)));
      }
      data[(row * AIR + i) * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  });
}

/** One repeating square of sea, made of waves that all fit into it. */
function makeWaves(tile: number, from: number, to: number, slope: number, seed: number) {
  let s = seed;
  const random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const wave: THREE.Vector4[] = [];
  const phase: number[] = [];
  const speed: number[] = [];
  const taken = new Set<string>();
  while (wave.length < WAVES) {
    const long = from * Math.pow(to / from, (wave.length + random()) / WAVES);
    const lean = (random() + random() + random() - 1.5) * 1.15;
    const heading = 1.25 + lean;
    const x = Math.round((Math.cos(heading) * tile) / long);
    const y = Math.round((Math.sin(heading) * tile) / long);
    const key = `${x},${y}`;
    if ((!x && !y) || taken.has(key)) {
      if (random() < 0.9) continue;
      if (!x && !y) continue;
    }
    taken.add(key);
    const k = (Math.PI * 2 * Math.hypot(x, y)) / tile;
    const steep = ((slope * Math.SQRT2) / Math.sqrt(WAVES)) * (0.6 + 0.8 * random()) * 1.9;
    const tall = steep / k;
    wave.push(new THREE.Vector4(x, y, tall, (Math.PI * 2 * tall) / tile));
    phase.push(random() * Math.PI * 2);
    speed.push(Math.sqrt(9.81 * k + 7.4e-5 * k * k * k));
  }
  return { wave, phase, speed };
}

export interface Moment {
  /** 0: the first place. 1: the second. */
  place: number;
  /** 0 to 1: the tide goes out. */
  ebb: number;
  /** 0 to 1: the dunes stand up out of the haze. */
  dunes: number;
  /** 1: only the page colour. 0: the air is clear. */
  mist: number;
  /** 0: the water is a still floor. 1: it moves. */
  stir: number;
  /** 1: lit like a studio, on the plain page. */
  studio: number;
  /** 0 to 1: how far each place's own time has run. */
  hours: [number, number];
}

export async function makeLocation(renderer: THREE.WebGLRenderer, model: string, turn: number, worlds: [World, World], tall = 0.3) {
  const air = new Uint16Array(AIR * 2 * 4);
  paintAir(air, worlds[0], worlds[1], 0);
  const sky = new THREE.DataTexture(air, AIR, 2, THREE.RGBAFormat, THREE.HalfFloatType);
  sky.minFilter = sky.magFilter = THREE.LinearFilter;
  sky.needsUpdate = true;

  const sheets = [
    { tile: 0.93, ...makeWaves(0.93, 0.06, 0.42, 0.06, 11) },
    { tile: 5.3, ...makeWaves(5.3, 0.36, 2.6, 0.115, 23) },
    { tile: 41, ...makeWaves(41, 2.4, 19, 0.06, 37) },
  ].map((one) => {
    const target = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 8 });
    return { ...one, target };
  });

  const quad = new THREE.PlaneGeometry(2, 2);
  const once = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const ripple = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 8 });
  const rippleMaterial = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: RIPPLE_FRAGMENT, depthTest: false, depthWrite: false });
  once.add(new THREE.Mesh(quad, rippleMaterial));
  once.children[0].frustumCulled = false;
  await renderer.compileAsync(once, camera);
  renderer.setRenderTarget(ripple);
  renderer.render(once, camera);
  renderer.setRenderTarget(null);
  rippleMaterial.dispose();
  const speck = new Uint8Array(256 * 256);
  for (let i = 0, k = 9; i < speck.length; i++) speck[i] = (k = (k * 16807) % 2147483647) & 255;
  const grain = new THREE.DataTexture(speck, 256, 256, THREE.RedFormat);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.magFilter = THREE.LinearFilter;
  grain.generateMipmaps = true;
  grain.anisotropy = 8;
  grain.needsUpdate = true;
  const shadeDepth = new THREE.DepthTexture(1024, 1024);
  const shade = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: shadeDepth });
  const lamp = new THREE.OrthographicCamera(-tall * 0.8, tall * 0.8, tall * 0.8, -tall * 0.8, 0.01, 3);
  const shadeFrom = new THREE.Matrix4();
  const casts = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });

  const shared: Record<string, THREE.IUniform> = {
    uAir: { value: sky }, uWaveA: { value: sheets[0].target.texture }, uWaveB: { value: sheets[1].target.texture }, uWaveC: { value: sheets[2].target.texture },
    uTile: { value: new THREE.Vector3(...sheets.map((one) => one.tile)) }, uCam: { value: EYE }, uSun: { value: new THREE.Vector3(0, 0, -1) },
    uSunlight: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() }, uSand: { value: new THREE.Vector3() }, uFill: { value: new THREE.Vector3() },
    uRipple: { value: ripple.texture }, uGrain: { value: grain }, uShade: { value: shadeDepth }, uShadeFrom: { value: shadeFrom }, uLevel: { value: 0 }, uEbb: { value: 0 }, uDunes: { value: 0 }, uDamp: { value: 1 },
    uDeep: { value: light(worlds[0].deep) }, uThin: { value: light(worlds[0].thin) }, uPage: { value: new THREE.Vector3() }, uMist: { value: 30 }, uStir: { value: 0 }, uClock: { value: 0 }, uFoot: { value: 0.05 }, uStudio: { value: 1 },
    uPrint: { value: null }, uPrintWide: { value: 0.9 },
  };

  const waveMaterial = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: WAVE_FRAGMENT, uniforms: { uWave: { value: sheets[0].wave }, uPhase: { value: new Float32Array(WAVES) } }, depthTest: false, depthWrite: false });
  const waveScene = new THREE.Scene();
  waveScene.add(new THREE.Mesh(quad, waveMaterial));
  waveScene.children[0].frustumCulled = false;

  const lens = new THREE.Vector4();
  const skyMaterial = new THREE.ShaderMaterial({ vertexShader: SKY_VERTEX, fragmentShader: PLACE + SKY_FRAGMENT, uniforms: { ...shared, uLens: { value: lens } }, defines: { FAR_LOOK: "" }, depthWrite: false });
  const skyMesh = new THREE.Mesh(quad, skyMaterial);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = 2;

  const twin = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, samples: 4, resolveDepthBuffer: false });
  camera.position.copy(EYE);
  camera.matrixAutoUpdate = false;
  camera.updateMatrix();
  camera.updateMatrixWorld(true);
  const look = new THREE.Matrix4();
  const seaUniforms: Record<string, THREE.IUniform> = {
    ...shared, uTwin: { value: twin.texture }, uTwinSize: { value: new THREE.Vector2(4, 4) }, uLook: { value: look }, uStill: { value: 1 }, uNet: { value: new THREE.Vector2() },
  };
  const seaMaterial = new THREE.ShaderMaterial({ vertexShader: "#define FAR_LOOK\n" + PLACE + SEA_VERTEX, fragmentShader: "#define NO_DUNES\n" + PLACE + FLOOR + SEA_FRAGMENT, uniforms: seaUniforms, side: THREE.DoubleSide });
  const water = new THREE.Mesh(new THREE.BufferGeometry(), seaMaterial);
  water.frustumCulled = false;
  water.renderOrder = 1;

  const landMaterial = new THREE.ShaderMaterial({ vertexShader: "#define FAR_LOOK\n" + PLACE + LAND_VERTEX, fragmentShader: PLACE + FLOOR + LAND_FRAGMENT, uniforms: seaUniforms, side: THREE.DoubleSide });
  const land = new THREE.Mesh(new THREE.BufferGeometry(), landMaterial);
  land.frustumCulled = false;

  const product = await loadProduct(renderer, model, tall, turn, shared);
  seaUniforms.uPrint.value = shared.uPrint.value;
  seaUniforms.uFoot = shared.uFoot;
  const scene = new THREE.Scene();
  const own = new THREE.Scene();
  own.add(product.group);
  const sheet = new THREE.WebGLRenderTarget(4, 4, { samples: 4, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, resolveDepthBuffer: false });
  const spot = new THREE.Vector4();
  const sheetMaterial = new THREE.ShaderMaterial({ vertexShader: SHEET_VERTEX, fragmentShader: SHEET_FRAGMENT, uniforms: { uSpot: { value: spot }, uSheet: { value: sheet.texture } }, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false });
  const laid = new THREE.Mesh(quad, sheetMaterial);
  laid.frustumCulled = false;
  laid.renderOrder = 3;
  const close = new THREE.PerspectiveCamera();
  close.matrixAutoUpdate = false;
  close.matrix.copy(camera.matrix);
  close.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(product.group, true);
  scene.add(land, water, skyMesh, laid);
  const mirrored = new THREE.Scene();
  const clearColour = new THREE.Color();

  let clock = 0;
  let painted = -1;

  const lay = (mesh: THREE.Mesh, across: number, rings: [number, number][], left: number, right: number, bottom: number) => {
    const a0 = Math.atan(left) - 0.05;
    const a1 = Math.atan(right) + 0.05;
    const near = (EYE.y / bottom) * 0.62;
    // How far out each ring lies. More of them where there is a shape to draw.
    const radii = [near];
    for (const [end, count] of rings) {
      const from = radii[radii.length - 1];
      for (let i = 1; i <= count; i++) radii.push(from * Math.pow(end / from, i / count));
    }
    const out = radii.length - 1;
    const at = new Float32Array((across + 1) * (out + 1) * 3);
    const index = new Uint32Array(across * out * 6);
    for (let j = 0, n = 0; j <= out; j++) {
      const r = radii[j];
      for (let i = 0; i <= across; i++) {
        const a = a0 + ((a1 - a0) * i) / across;
        at[n++] = EYE.x + Math.sin(a) * r;
        at[n++] = 0;
        at[n++] = EYE.z - Math.cos(a) * r;
      }
    }
    for (let j = 0, n = 0; j < out; j++) {
      for (let i = 0; i < across; i++) {
        const q = j * (across + 1) + i;
        index[n++] = q; index[n++] = q + 1; index[n++] = q + across + 1;
        index[n++] = q + 1; index[n++] = q + across + 2; index[n++] = q + across + 1;
      }
    }
    mesh.geometry.dispose();
    mesh.geometry = new THREE.BufferGeometry();
    mesh.geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
    mesh.geometry.setIndex(new THREE.BufferAttribute(index, 1));
  };

  return {
    scene,
    camera,
    /** Get everything ready before it is needed. */
    async prepare() {
      await Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(own, close), renderer.compileAsync(waveScene, camera)]);
    },
    /** x: where the product stands across the screen. tall: its share of the height. line: where the horizon runs. */
    resize(width: number, height: number, ratio: number, frame: { x: number; tall: number; line: number }) {
      const high = tall / EYE.z / frame.tall;
      const wide = (high * width) / height;
      lens.set(-frame.x * wide, (1 - frame.x) * wide, -frame.line * high, (1 - frame.line) * high);
      const n = 0.05;
      camera.projectionMatrix.makePerspective(lens.x * n, lens.y * n, lens.w * n, lens.z * n, n, 12000, renderer.coordinateSystem);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      look.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      lay(water, 160, [[9000, 260]], lens.x, lens.y, frame.line * high);
      (seaUniforms.uNet.value as THREE.Vector2).set((Math.atan(lens.y) - Math.atan(lens.x) + 0.1) / 420, Math.log(1100 / 30) / 220);
      lay(land, 420, [[30, 90], [1100, 220], [2600, 16]], lens.x, lens.y, frame.line * high);
      // The part of the screen the product takes up, in whole pixels.
      const pixels = new THREE.Vector2(Math.round(width * ratio), Math.round(height * ratio));
      const part = new THREE.Box2();
      for (let i = 0; i < 8; i++) {
        const corner = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(look);
        part.expandByPoint(new THREE.Vector2((corner.x * 0.5 + 0.5) * pixels.x, (corner.y * 0.5 + 0.5) * pixels.y));
      }
      part.min.floor().subScalar(4).clamp(new THREE.Vector2(), pixels);
      part.max.ceil().addScalar(4).clamp(new THREE.Vector2(), pixels);
      const across = part.getSize(new THREE.Vector2());
      sheet.setSize(Math.max(4, across.x), Math.max(4, across.y));
      spot.set((part.min.x / pixels.x) * 2 - 1, (part.min.y / pixels.y) * 2 - 1, (part.max.x / pixels.x) * 2 - 1, (part.max.y / pixels.y) * 2 - 1);
      const sx = 2 / (spot.z - spot.x);
      const sy = 2 / (spot.w - spot.y);
      close.projectionMatrix.set(sx, 0, 0, -((spot.x + spot.z) / 2) * sx, 0, sy, 0, -((spot.y + spot.w) / 2) * sy, 0, 0, 1, 0, 0, 0, 0, 1).multiply(camera.projectionMatrix);
      close.projectionMatrixInverse.copy(close.projectionMatrix).invert();
      const w = Math.max(4, Math.round(width * ratio * 0.5));
      const h = Math.max(4, Math.round(height * ratio * 0.5));
      twin.setSize(w, h);
      (seaUniforms.uTwinSize.value as THREE.Vector2).set(w, h);
    },
    update(now: Moment, page: string, dt: number) {
      clock += dt * 0.5;
      shared.uClock.value = clock;
      shared.uMist.value = now.mist >= 1 ? 1000 : Math.exp(THREE.MathUtils.lerp(Math.log(2e-6), Math.log(24), now.mist));
      shared.uStir.value = now.stir;
      shared.uStudio.value = now.studio;
      seaUniforms.uStill.value = now.studio;
      (shared.uPage.value as THREE.Vector3).copy(light(page));
      shared.uEbb.value = now.ebb;
      shared.uLevel.value = -0.0022 * (Math.exp(now.ebb * 7.4) - 1);
      shared.uDunes.value = now.dunes;
      shared.uDamp.value = 1 - now.place;
      water.visible = now.ebb < 1;
      land.visible = now.ebb > 0;
      const [a, b] = worlds;
      const t = now.place;
      if (t !== painted) {
        painted = t;
        paintAir(air, a, b, t);
        sky.needsUpdate = true;
        const blend = (one: string, two: string) => new THREE.Color(one).lerp(new THREE.Color(two), t);
        const sun = blend(a.sun, b.sun).multiplyScalar(THREE.MathUtils.lerp(a.strength, b.strength, t));
        (shared.uSunlight.value as THREE.Vector3).set(sun.r, sun.g, sun.b);
        const glow = blend(a.glow, b.glow).multiplyScalar(1 - 0.55 * t);
        (shared.uGlow.value as THREE.Vector3).set(glow.r, glow.g, glow.b);
        const sand = blend(a.sand, b.sand);
        (shared.uSand.value as THREE.Vector3).set(sand.r, sand.g, sand.b);
        const fill = blend(a.shade, b.shade);
        (shared.uFill.value as THREE.Vector3).set(fill.r, fill.g, fill.b).multiplyScalar(0.8);
      }
      const high = (one: World, k: number) => THREE.MathUtils.lerp(one.climb[0], one.climb[1], k);
      const up = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(high(a, now.hours[0]), high(b, now.hours[1]), t));
      const round = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(a.bearing, b.bearing, t));
      (shared.uSun.value as THREE.Vector3).set(Math.sin(round) * Math.cos(up), Math.sin(up), -Math.cos(round) * Math.cos(up));
    },
    render() {
      renderer.getClearColor(clearColour);
      const alpha = renderer.getClearAlpha();
      // Once the sea has gone, or while it lies flat, there are no waves to work out.
      const rolling = water.visible && shared.uStir.value > 0;
      for (const one of rolling ? sheets : []) {
        waveMaterial.uniforms.uWave.value = one.wave;
        const phase = waveMaterial.uniforms.uPhase.value as Float32Array;
        for (let i = 0; i < WAVES; i++) phase[i] = (one.phase[i] - one.speed[i] * clock) % (Math.PI * 2);
        waveMaterial.uniformsNeedUpdate = true;
        renderer.setRenderTarget(one.target);
        renderer.render(waveScene, camera);
      }
      if (land.visible) {
        lamp.position.copy(shared.uSun.value as THREE.Vector3).multiplyScalar(1.2);
        lamp.position.y += tall * 0.42;
        lamp.lookAt(0, tall * 0.42, 0);
        lamp.updateMatrixWorld();
        shadeFrom.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse);
        mirrored.add(product.group);
        mirrored.overrideMaterial = casts;
        renderer.setRenderTarget(shade);
        renderer.render(mirrored, lamp);
        mirrored.overrideMaterial = null;
      }
      renderer.setClearColor(0x000000, 0);
      // Dry sand shows no reflection.
      if (water.visible || seaUniforms.uStill.value > 0) {
        mirrored.add(product.group);
        product.flip(true);
        renderer.setRenderTarget(twin);
        renderer.render(mirrored, camera);
        product.flip(false);
      }
      own.add(product.group);
      renderer.setRenderTarget(sheet);
      renderer.render(own, close);
      renderer.setClearColor(clearColour, alpha);
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() {
      product.dispose();
      [quad, waveMaterial, skyMaterial, seaMaterial, landMaterial, sheetMaterial, sheet, casts, water.geometry, land.geometry, twin, sky, ripple, grain, shade, shadeDepth, ...sheets.map((one) => one.target)].forEach((one) => one.dispose());
    },
  };
}
