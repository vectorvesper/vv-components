/**
 * Murmuration — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const murmurationMetadata = {
  slug: "murmuration",
  name: "Murmuration",
  title: "Murmuration",
  description:
    "A flock of small birds flies behind your words, scatters from the pointer, and can gather into a word or a short name. Comes with Paper Flight, a second flock made of folded paper birds.",
  version: "1.0.0",
  tier: "free",
  category: "background",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/murmuration/index.ts", target: "murmuration/index.ts", type: "component" },
    { path: "packages/components/murmuration/Murmuration.tsx", target: "murmuration/Murmuration.tsx", type: "component" },
    { path: "packages/components/murmuration/PaperFlight.tsx", target: "murmuration/PaperFlight.tsx", type: "component" },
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
  entry: "murmuration/index.ts",
  exportName: "Murmuration",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/murmuration",
  previewUrl: "https://vectorvesper.dev/components/murmuration",
  draft: false,
} as const;
