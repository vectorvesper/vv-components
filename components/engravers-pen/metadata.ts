/**
 * Engraver’s Pen — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const engraversPenMetadata = {
  slug: "engravers-pen",
  name: "Engraver’s Pen",
  title: "Engraver’s Pen",
  description:
    "A slim engraver’s pen in polished steel, with fine brass rings. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/engravers-pen/index.ts", target: "engravers-pen/index.ts", type: "component" },
    { path: "packages/components/engravers-pen/EngraversPen.tsx", target: "engravers-pen/EngraversPen.tsx", type: "component" },
    { path: "packages/components/engravers-pen/ModelStage.tsx", target: "engravers-pen/ModelStage.tsx", type: "component" },
    { path: "packages/components/engravers-pen/engravers-pen.gltf", target: "engravers-pen/engravers-pen.gltf", type: "lib" },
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
  entry: "engravers-pen/index.ts",
  exportName: "EngraversPen",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/engravers-pen",
  previewUrl: "https://vectorvesper.dev/components/engravers-pen",
  draft: false,
} as const;
