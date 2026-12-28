/**
 * Lightning Bolt Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const lightningBoltIconMetadata = {
  slug: "lightning-bolt-icon",
  name: "Lightning Bolt Icon",
  title: "Lightning Bolt Icon",
  description:
    "A lightning bolt as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/lightning-bolt-icon/index.ts", target: "lightning-bolt-icon/index.ts", type: "component" },
    { path: "packages/components/lightning-bolt-icon/LightningBoltIcon.tsx", target: "lightning-bolt-icon/LightningBoltIcon.tsx", type: "component" },
    { path: "packages/components/lightning-bolt-icon/ModelStage.tsx", target: "lightning-bolt-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/lightning-bolt-icon/lightning-bolt-icon.gltf", target: "lightning-bolt-icon/lightning-bolt-icon.gltf", type: "lib" },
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
  entry: "lightning-bolt-icon/index.ts",
  exportName: "LightningBoltIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/lightning-bolt-icon",
  previewUrl: "https://vectorvesper.dev/components/lightning-bolt-icon",
  draft: false,
} as const;
