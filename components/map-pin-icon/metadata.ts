/**
 * Map Pin Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const mapPinIconMetadata = {
  slug: "map-pin-icon",
  name: "Map Pin Icon",
  title: "Map Pin Icon",
  description:
    "A map pin as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/map-pin-icon/index.ts", target: "map-pin-icon/index.ts", type: "component" },
    { path: "packages/components/map-pin-icon/MapPinIcon.tsx", target: "map-pin-icon/MapPinIcon.tsx", type: "component" },
    { path: "packages/components/map-pin-icon/ModelStage.tsx", target: "map-pin-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/map-pin-icon/map-pin-icon.gltf", target: "map-pin-icon/map-pin-icon.gltf", type: "lib" },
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
  entry: "map-pin-icon/index.ts",
  exportName: "MapPinIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/map-pin-icon",
  previewUrl: "https://vectorvesper.dev/components/map-pin-icon",
  draft: false,
} as const;
