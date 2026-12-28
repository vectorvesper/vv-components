/**
 * Star Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const starIconMetadata = {
  slug: "star-icon",
  name: "Star Icon",
  title: "Star Icon",
  description:
    "A brass star as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/star-icon/index.ts", target: "star-icon/index.ts", type: "component" },
    { path: "packages/components/star-icon/StarIcon.tsx", target: "star-icon/StarIcon.tsx", type: "component" },
    { path: "packages/components/star-icon/ModelStage.tsx", target: "star-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/star-icon/star-icon.gltf", target: "star-icon/star-icon.gltf", type: "lib" },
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
  entry: "star-icon/index.ts",
  exportName: "StarIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/star-icon",
  previewUrl: "https://vectorvesper.dev/components/star-icon",
  draft: false,
} as const;
