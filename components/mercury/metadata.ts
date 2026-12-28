/**
 * Mercury — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const mercuryMetadata = {
  slug: "mercury",
  name: "Mercury",
  title: "Mercury",
  description:
    "Four to ten client logos rise out of a pool as mirror-bright metal, under your heading. Give each logo as one solid SVG path.",
  version: "1.0.0",
  tier: "free",
  category: "story",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/mercury/index.ts", target: "mercury/index.ts", type: "component" },
    { path: "packages/components/mercury/Mercury.tsx", target: "mercury/Mercury.tsx", type: "component" },
    { path: "packages/components/mercury/marks.ts", target: "mercury/marks.ts", type: "component" },
    { path: "packages/components/mercury/moves.ts", target: "mercury/moves.ts", type: "component" },
    { path: "packages/components/mercury/run.ts", target: "mercury/run.ts", type: "component" },
    { path: "packages/components/mercury/shader.ts", target: "mercury/shader.ts", type: "component" },
  ],
  dependencies: ["@vectorvesper/motion", "three"],
  devDependencies: [],
  registryDependencies: [],
  requiresClient: true,
  supportsReducedMotion: true,
  usesWebGL: true,
  usesPointer: true,
  usesScroll: true,
  usesTailwind: false,
  entry: "mercury/index.ts",
  exportName: "Mercury",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/mercury",
  previewUrl: "https://vectorvesper.dev/components/mercury",
  draft: false,
} as const;
