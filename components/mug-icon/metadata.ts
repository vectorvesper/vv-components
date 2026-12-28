/**
 * Mug Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const mugIconMetadata = {
  slug: "mug-icon",
  name: "Mug Icon",
  title: "Mug Icon",
  description:
    "A mug as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/mug-icon/index.ts", target: "mug-icon/index.ts", type: "component" },
    { path: "packages/components/mug-icon/MugIcon.tsx", target: "mug-icon/MugIcon.tsx", type: "component" },
    { path: "packages/components/mug-icon/ModelStage.tsx", target: "mug-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/mug-icon/mug-icon.gltf", target: "mug-icon/mug-icon.gltf", type: "lib" },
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
  entry: "mug-icon/index.ts",
  exportName: "MugIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/mug-icon",
  previewUrl: "https://vectorvesper.dev/components/mug-icon",
  draft: false,
} as const;
