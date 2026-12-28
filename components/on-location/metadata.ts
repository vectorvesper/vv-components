/**
 * On Location — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const onLocationMetadata = {
  slug: "on-location",
  name: "On Location",
  title: "On Location",
  description:
    "Your product stays still on a plain page while the world changes round it, first a dawn sea and then a high desert. Takes your own 3D model.",
  version: "1.0.0",
  tier: "free",
  category: "story",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/on-location/index.ts", target: "on-location/index.ts", type: "component" },
    { path: "packages/components/on-location/OnLocation.tsx", target: "on-location/OnLocation.tsx", type: "component" },
    { path: "packages/components/on-location/product.ts", target: "on-location/product.ts", type: "component" },
    { path: "packages/components/on-location/scene.ts", target: "on-location/scene.ts", type: "component" },
    { path: "packages/components/on-location/shader.ts", target: "on-location/shader.ts", type: "component" },
    { path: "packages/components/on-location/worlds.ts", target: "on-location/worlds.ts", type: "component" },
  ],
  dependencies: ["@vectorvesper/motion", "three"],
  devDependencies: [],
  registryDependencies: [],
  requiresClient: true,
  supportsReducedMotion: true,
  usesWebGL: true,
  usesPointer: false,
  usesScroll: true,
  usesTailwind: false,
  entry: "on-location/index.ts",
  exportName: "OnLocation",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/on-location",
  previewUrl: "https://vectorvesper.dev/components/on-location",
  draft: false,
} as const;
