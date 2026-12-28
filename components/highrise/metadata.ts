/**
 * Highrise — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const highriseMetadata = {
  slug: "highrise",
  name: "Highrise",
  title: "Highrise",
  description:
    "A hero for a property page: a pixel-pattern skyline that moves behind your headline, with a day and night switch. Made with Pixel Shader.",
  version: "1.0.0",
  tier: "free",
  category: "background",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/highrise/index.ts", target: "highrise/index.ts", type: "component" },
    { path: "packages/components/highrise/Highrise.tsx", target: "highrise/Highrise.tsx", type: "component" },
    { path: "packages/components/highrise/CobaltBarsHero.tsx", target: "highrise/CobaltBarsHero.tsx", type: "component" },
    { path: "packages/components/highrise/PixelPattern.tsx", target: "highrise/PixelPattern.tsx", type: "component" },
    { path: "packages/components/highrise/daylight.ts", target: "highrise/daylight.ts", type: "component" },
    { path: "packages/components/highrise/elevation.ts", target: "highrise/elevation.ts", type: "component" },
    { path: "packages/components/highrise/highrise.module.css", target: "highrise/highrise.module.css", type: "lib" },
    { path: "packages/components/highrise/icons.tsx", target: "highrise/icons.tsx", type: "component" },
    { path: "packages/components/highrise/patterns/cobalt-bars.ts", target: "highrise/patterns/cobalt-bars.ts", type: "component" },
  ],
  dependencies: ["@vectorvesper/motion"],
  devDependencies: [],
  registryDependencies: [],
  requiresClient: true,
  supportsReducedMotion: true,
  usesWebGL: true,
  usesPointer: true,
  usesScroll: false,
  usesTailwind: false,
  entry: "highrise/index.ts",
  exportName: "Highrise",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/highrise",
  previewUrl: "https://vectorvesper.dev/components/highrise",
  draft: false,
} as const;
