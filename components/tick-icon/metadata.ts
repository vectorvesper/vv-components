/**
 * Tick Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const tickIconMetadata = {
  slug: "tick-icon",
  name: "Tick Icon",
  title: "Tick Icon",
  description:
    "A tick as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/tick-icon/index.ts", target: "tick-icon/index.ts", type: "component" },
    { path: "packages/components/tick-icon/TickIcon.tsx", target: "tick-icon/TickIcon.tsx", type: "component" },
    { path: "packages/components/tick-icon/ModelStage.tsx", target: "tick-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/tick-icon/tick-icon.gltf", target: "tick-icon/tick-icon.gltf", type: "lib" },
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
  entry: "tick-icon/index.ts",
  exportName: "TickIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/tick-icon",
  previewUrl: "https://vectorvesper.dev/components/tick-icon",
  draft: false,
} as const;
