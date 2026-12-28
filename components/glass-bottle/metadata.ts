/**
 * Glass Bottle — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const glassBottleMetadata = {
  slug: "glass-bottle",
  name: "Glass Bottle",
  title: "Glass Bottle",
  description:
    "A green glass bottle with a pale cap, for skincare or scent. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/glass-bottle/index.ts", target: "glass-bottle/index.ts", type: "component" },
    { path: "packages/components/glass-bottle/GlassBottle.tsx", target: "glass-bottle/GlassBottle.tsx", type: "component" },
    { path: "packages/components/glass-bottle/ModelStage.tsx", target: "glass-bottle/ModelStage.tsx", type: "component" },
    { path: "packages/components/glass-bottle/glass-bottle.gltf", target: "glass-bottle/glass-bottle.gltf", type: "lib" },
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
  entry: "glass-bottle/index.ts",
  exportName: "GlassBottle",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/glass-bottle",
  previewUrl: "https://vectorvesper.dev/components/glass-bottle",
  draft: false,
} as const;
