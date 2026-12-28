/**
 * Compact Camera Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const compactCameraIconMetadata = {
  slug: "compact-camera-icon",
  name: "Compact Camera Icon",
  title: "Compact Camera Icon",
  description:
    "A compact camera as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/compact-camera-icon/index.ts", target: "compact-camera-icon/index.ts", type: "component" },
    { path: "packages/components/compact-camera-icon/CompactCameraIcon.tsx", target: "compact-camera-icon/CompactCameraIcon.tsx", type: "component" },
    { path: "packages/components/compact-camera-icon/ModelStage.tsx", target: "compact-camera-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/compact-camera-icon/compact-camera-icon.gltf", target: "compact-camera-icon/compact-camera-icon.gltf", type: "lib" },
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
  entry: "compact-camera-icon/index.ts",
  exportName: "CompactCameraIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/compact-camera-icon",
  previewUrl: "https://vectorvesper.dev/components/compact-camera-icon",
  draft: false,
} as const;
