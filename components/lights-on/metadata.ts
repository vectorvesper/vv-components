/**
 * Lights On — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const lightsOnMetadata = {
  slug: "lights-on",
  name: "Lights On",
  title: "Lights On",
  description:
    "A building at dusk. Its windows light up one by one, each a room holding one of your pictures and a few words, and the visitor goes in through the last one.",
  version: "1.0.0",
  tier: "free",
  category: "story",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/lights-on/index.ts", target: "lights-on/index.ts", type: "component" },
    { path: "packages/components/lights-on/LightsOn.tsx", target: "lights-on/LightsOn.tsx", type: "component" },
    { path: "packages/components/lights-on/Words.tsx", target: "lights-on/Words.tsx", type: "component" },
    { path: "packages/components/lights-on/drawings.ts", target: "lights-on/drawings.ts", type: "component" },
    { path: "packages/components/lights-on/shader.ts", target: "lights-on/shader.ts", type: "component" },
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
  entry: "lights-on/index.ts",
  exportName: "LightsOn",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/lights-on",
  previewUrl: "https://vectorvesper.dev/components/lights-on",
  draft: false,
} as const;
