/**
 * Lock Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const lockIconMetadata = {
  slug: "lock-icon",
  name: "Lock Icon",
  title: "Lock Icon",
  description:
    "A padlock as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/lock-icon/index.ts", target: "lock-icon/index.ts", type: "component" },
    { path: "packages/components/lock-icon/LockIcon.tsx", target: "lock-icon/LockIcon.tsx", type: "component" },
    { path: "packages/components/lock-icon/ModelStage.tsx", target: "lock-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/lock-icon/lock-icon.gltf", target: "lock-icon/lock-icon.gltf", type: "lib" },
  ],
  dependencies: ["@vectorvesper/motion", "three"],
  devDependencies: [],
  registryDependencies: [],
  requiresClient: true,
  supportsReducedMotion: true,
  usesWebGL: true,
  usesPointer: true,
  usesScroll: false,
  usesTailwind: false,
  entry: "lock-icon/index.ts",
  exportName: "LockIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/lock-icon",
  previewUrl: "https://vectorvesper.dev/components/lock-icon",
  draft: false,
} as const;
