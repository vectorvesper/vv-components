/**
 * Light Bulb Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const lightBulbIconMetadata = {
  slug: "light-bulb-icon",
  name: "Light Bulb Icon",
  title: "Light Bulb Icon",
  description:
    "A light bulb as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/light-bulb-icon/index.ts", target: "light-bulb-icon/index.ts", type: "component" },
    { path: "packages/components/light-bulb-icon/LightBulbIcon.tsx", target: "light-bulb-icon/LightBulbIcon.tsx", type: "component" },
    { path: "packages/components/light-bulb-icon/ModelStage.tsx", target: "light-bulb-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/light-bulb-icon/light-bulb-icon.gltf", target: "light-bulb-icon/light-bulb-icon.gltf", type: "lib" },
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
  entry: "light-bulb-icon/index.ts",
  exportName: "LightBulbIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/light-bulb-icon",
  previewUrl: "https://vectorvesper.dev/components/light-bulb-icon",
  draft: false,
} as const;
