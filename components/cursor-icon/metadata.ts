/**
 * Cursor Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const cursorIconMetadata = {
  slug: "cursor-icon",
  name: "Cursor Icon",
  title: "Cursor Icon",
  description:
    "A mouse pointer as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/cursor-icon/index.ts", target: "cursor-icon/index.ts", type: "component" },
    { path: "packages/components/cursor-icon/CursorIcon.tsx", target: "cursor-icon/CursorIcon.tsx", type: "component" },
    { path: "packages/components/cursor-icon/ModelStage.tsx", target: "cursor-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/cursor-icon/cursor-icon.gltf", target: "cursor-icon/cursor-icon.gltf", type: "lib" },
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
  entry: "cursor-icon/index.ts",
  exportName: "CursorIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/cursor-icon",
  previewUrl: "https://vectorvesper.dev/components/cursor-icon",
  draft: false,
} as const;
