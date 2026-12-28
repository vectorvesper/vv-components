/**
 * Key Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const keyIconMetadata = {
  slug: "key-icon",
  name: "Key Icon",
  title: "Key Icon",
  description:
    "A key as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/key-icon/index.ts", target: "key-icon/index.ts", type: "component" },
    { path: "packages/components/key-icon/KeyIcon.tsx", target: "key-icon/KeyIcon.tsx", type: "component" },
    { path: "packages/components/key-icon/ModelStage.tsx", target: "key-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/key-icon/key-icon.gltf", target: "key-icon/key-icon.gltf", type: "lib" },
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
  entry: "key-icon/index.ts",
  exportName: "KeyIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/key-icon",
  previewUrl: "https://vectorvesper.dev/components/key-icon",
  draft: false,
} as const;
