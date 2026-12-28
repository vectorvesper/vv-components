/**
 * Folder Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const folderIconMetadata = {
  slug: "folder-icon",
  name: "Folder Icon",
  title: "Folder Icon",
  description:
    "A folder as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/folder-icon/index.ts", target: "folder-icon/index.ts", type: "component" },
    { path: "packages/components/folder-icon/FolderIcon.tsx", target: "folder-icon/FolderIcon.tsx", type: "component" },
    { path: "packages/components/folder-icon/ModelStage.tsx", target: "folder-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/folder-icon/folder-icon.gltf", target: "folder-icon/folder-icon.gltf", type: "lib" },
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
  entry: "folder-icon/index.ts",
  exportName: "FolderIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/folder-icon",
  previewUrl: "https://vectorvesper.dev/components/folder-icon",
  draft: false,
} as const;
