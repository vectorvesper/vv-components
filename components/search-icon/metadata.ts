/**
 * Search Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const searchIconMetadata = {
  slug: "search-icon",
  name: "Search Icon",
  title: "Search Icon",
  description:
    "A magnifying glass as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/search-icon/index.ts", target: "search-icon/index.ts", type: "component" },
    { path: "packages/components/search-icon/SearchIcon.tsx", target: "search-icon/SearchIcon.tsx", type: "component" },
    { path: "packages/components/search-icon/ModelStage.tsx", target: "search-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/search-icon/search-icon.gltf", target: "search-icon/search-icon.gltf", type: "lib" },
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
  entry: "search-icon/index.ts",
  exportName: "SearchIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/search-icon",
  previewUrl: "https://vectorvesper.dev/components/search-icon",
  draft: false,
} as const;
