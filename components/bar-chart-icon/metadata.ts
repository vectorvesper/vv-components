/**
 * Bar Chart Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const barChartIconMetadata = {
  slug: "bar-chart-icon",
  name: "Bar Chart Icon",
  title: "Bar Chart Icon",
  description:
    "A bar chart as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/bar-chart-icon/index.ts", target: "bar-chart-icon/index.ts", type: "component" },
    { path: "packages/components/bar-chart-icon/BarChartIcon.tsx", target: "bar-chart-icon/BarChartIcon.tsx", type: "component" },
    { path: "packages/components/bar-chart-icon/ModelStage.tsx", target: "bar-chart-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/bar-chart-icon/bar-chart-icon.gltf", target: "bar-chart-icon/bar-chart-icon.gltf", type: "lib" },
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
  entry: "bar-chart-icon/index.ts",
  exportName: "BarChartIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/bar-chart-icon",
  previewUrl: "https://vectorvesper.dev/components/bar-chart-icon",
  draft: false,
} as const;
