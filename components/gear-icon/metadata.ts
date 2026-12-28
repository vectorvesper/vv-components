/**
 * Gear Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const gearIconMetadata = {
  slug: "gear-icon",
  name: "Gear Icon",
  title: "Gear Icon",
  description:
    "A gear as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/gear-icon/index.ts", target: "gear-icon/index.ts", type: "component" },
    { path: "packages/components/gear-icon/GearIcon.tsx", target: "gear-icon/GearIcon.tsx", type: "component" },
    { path: "packages/components/gear-icon/ModelStage.tsx", target: "gear-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/gear-icon/gear-icon.gltf", target: "gear-icon/gear-icon.gltf", type: "lib" },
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
  entry: "gear-icon/index.ts",
  exportName: "GearIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/gear-icon",
  previewUrl: "https://vectorvesper.dev/components/gear-icon",
  draft: false,
} as const;
