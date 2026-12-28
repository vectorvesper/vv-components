/**
 * Bell Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const bellIconMetadata = {
  slug: "bell-icon",
  name: "Bell Icon",
  title: "Bell Icon",
  description:
    "A bell as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/bell-icon/index.ts", target: "bell-icon/index.ts", type: "component" },
    { path: "packages/components/bell-icon/BellIcon.tsx", target: "bell-icon/BellIcon.tsx", type: "component" },
    { path: "packages/components/bell-icon/ModelStage.tsx", target: "bell-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/bell-icon/bell-icon.gltf", target: "bell-icon/bell-icon.gltf", type: "lib" },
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
  entry: "bell-icon/index.ts",
  exportName: "BellIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/bell-icon",
  previewUrl: "https://vectorvesper.dev/components/bell-icon",
  draft: false,
} as const;
