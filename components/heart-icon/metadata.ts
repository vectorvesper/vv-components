/**
 * Heart Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const heartIconMetadata = {
  slug: "heart-icon",
  name: "Heart Icon",
  title: "Heart Icon",
  description:
    "A heart as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/heart-icon/index.ts", target: "heart-icon/index.ts", type: "component" },
    { path: "packages/components/heart-icon/HeartIcon.tsx", target: "heart-icon/HeartIcon.tsx", type: "component" },
    { path: "packages/components/heart-icon/ModelStage.tsx", target: "heart-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/heart-icon/heart-icon.gltf", target: "heart-icon/heart-icon.gltf", type: "lib" },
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
  entry: "heart-icon/index.ts",
  exportName: "HeartIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/heart-icon",
  previewUrl: "https://vectorvesper.dev/components/heart-icon",
  draft: false,
} as const;
