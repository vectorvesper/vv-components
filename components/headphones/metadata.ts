/**
 * Headphones — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const headphonesMetadata = {
  slug: "headphones",
  name: "Headphones",
  title: "Headphones",
  description:
    "A pair of over-ear headphones. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/headphones/index.ts", target: "headphones/index.ts", type: "component" },
    { path: "packages/components/headphones/Headphones.tsx", target: "headphones/Headphones.tsx", type: "component" },
    { path: "packages/components/headphones/ModelStage.tsx", target: "headphones/ModelStage.tsx", type: "component" },
    { path: "packages/components/headphones/headphones.gltf", target: "headphones/headphones.gltf", type: "lib" },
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
  entry: "headphones/index.ts",
  exportName: "Headphones",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/headphones",
  previewUrl: "https://vectorvesper.dev/components/headphones",
  draft: false,
} as const;
