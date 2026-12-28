/**
 * Clock Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const clockIconMetadata = {
  slug: "clock-icon",
  name: "Clock Icon",
  title: "Clock Icon",
  description:
    "A clock as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/clock-icon/index.ts", target: "clock-icon/index.ts", type: "component" },
    { path: "packages/components/clock-icon/ClockIcon.tsx", target: "clock-icon/ClockIcon.tsx", type: "component" },
    { path: "packages/components/clock-icon/ModelStage.tsx", target: "clock-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/clock-icon/clock-icon.gltf", target: "clock-icon/clock-icon.gltf", type: "lib" },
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
  entry: "clock-icon/index.ts",
  exportName: "ClockIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/clock-icon",
  previewUrl: "https://vectorvesper.dev/components/clock-icon",
  draft: false,
} as const;
