/**
 * Gift Box Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const giftBoxIconMetadata = {
  slug: "gift-box-icon",
  name: "Gift Box Icon",
  title: "Gift Box Icon",
  description:
    "A gift box as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/gift-box-icon/index.ts", target: "gift-box-icon/index.ts", type: "component" },
    { path: "packages/components/gift-box-icon/GiftBoxIcon.tsx", target: "gift-box-icon/GiftBoxIcon.tsx", type: "component" },
    { path: "packages/components/gift-box-icon/ModelStage.tsx", target: "gift-box-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/gift-box-icon/gift-box-icon.gltf", target: "gift-box-icon/gift-box-icon.gltf", type: "lib" },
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
  entry: "gift-box-icon/index.ts",
  exportName: "GiftBoxIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/gift-box-icon",
  previewUrl: "https://vectorvesper.dev/components/gift-box-icon",
  draft: false,
} as const;
