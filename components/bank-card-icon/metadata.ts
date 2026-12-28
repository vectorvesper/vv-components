/**
 * Bank Card Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const bankCardIconMetadata = {
  slug: "bank-card-icon",
  name: "Bank Card Icon",
  title: "Bank Card Icon",
  description:
    "A bank card as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/bank-card-icon/index.ts", target: "bank-card-icon/index.ts", type: "component" },
    { path: "packages/components/bank-card-icon/BankCardIcon.tsx", target: "bank-card-icon/BankCardIcon.tsx", type: "component" },
    { path: "packages/components/bank-card-icon/ModelStage.tsx", target: "bank-card-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/bank-card-icon/bank-card-icon.gltf", target: "bank-card-icon/bank-card-icon.gltf", type: "lib" },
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
  entry: "bank-card-icon/index.ts",
  exportName: "BankCardIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/bank-card-icon",
  previewUrl: "https://vectorvesper.dev/components/bank-card-icon",
  draft: false,
} as const;
