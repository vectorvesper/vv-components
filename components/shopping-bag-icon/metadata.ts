/**
 * Shopping Bag Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const shoppingBagIconMetadata = {
  slug: "shopping-bag-icon",
  name: "Shopping Bag Icon",
  title: "Shopping Bag Icon",
  description:
    "A shopping bag as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/shopping-bag-icon/index.ts", target: "shopping-bag-icon/index.ts", type: "component" },
    { path: "packages/components/shopping-bag-icon/ShoppingBagIcon.tsx", target: "shopping-bag-icon/ShoppingBagIcon.tsx", type: "component" },
    { path: "packages/components/shopping-bag-icon/ModelStage.tsx", target: "shopping-bag-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/shopping-bag-icon/shopping-bag-icon.gltf", target: "shopping-bag-icon/shopping-bag-icon.gltf", type: "lib" },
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
  entry: "shopping-bag-icon/index.ts",
  exportName: "ShoppingBagIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/shopping-bag-icon",
  previewUrl: "https://vectorvesper.dev/components/shopping-bag-icon",
  draft: false,
} as const;
