/**
 * Live Wire — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const liveWireMetadata = {
  slug: "live-wire",
  name: "Live Wire",
  title: "Live Wire",
  description:
    "The line under your heading is a wire. It bends into a drawing for each of two to five steps, ends as a light bulb, and lights your closing words.",
  version: "1.0.0",
  tier: "free",
  category: "story",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/live-wire/index.ts", target: "live-wire/index.ts", type: "component" },
    { path: "packages/components/live-wire/LiveWire.tsx", target: "live-wire/LiveWire.tsx", type: "component" },
    { path: "packages/components/live-wire/objects.ts", target: "live-wire/objects.ts", type: "component" },
    { path: "packages/components/live-wire/shader.ts", target: "live-wire/shader.ts", type: "component" },
    { path: "packages/components/live-wire/wire.ts", target: "live-wire/wire.ts", type: "component" },
    { path: "packages/components/live-wire/words.tsx", target: "live-wire/words.tsx", type: "component" },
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
  entry: "live-wire/index.ts",
  exportName: "LiveWire",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/live-wire",
  previewUrl: "https://vectorvesper.dev/components/live-wire",
  draft: false,
} as const;
