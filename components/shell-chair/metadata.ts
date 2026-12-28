/**
 * Shell Chair — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const shellChairMetadata = {
  slug: "shell-chair",
  name: "Shell Chair",
  title: "Shell Chair",
  description:
    "A chair with a moulded shell seat. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/shell-chair/index.ts", target: "shell-chair/index.ts", type: "component" },
    { path: "packages/components/shell-chair/ShellChair.tsx", target: "shell-chair/ShellChair.tsx", type: "component" },
    { path: "packages/components/shell-chair/ModelStage.tsx", target: "shell-chair/ModelStage.tsx", type: "component" },
    { path: "packages/components/shell-chair/shell-chair.gltf", target: "shell-chair/shell-chair.gltf", type: "lib" },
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
  entry: "shell-chair/index.ts",
  exportName: "ShellChair",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/shell-chair",
  previewUrl: "https://vectorvesper.dev/components/shell-chair",
  draft: false,
} as const;
