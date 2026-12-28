/**
 * Envelope Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const envelopeIconMetadata = {
  slug: "envelope-icon",
  name: "Envelope Icon",
  title: "Envelope Icon",
  description:
    "An envelope as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/envelope-icon/index.ts", target: "envelope-icon/index.ts", type: "component" },
    { path: "packages/components/envelope-icon/EnvelopeIcon.tsx", target: "envelope-icon/EnvelopeIcon.tsx", type: "component" },
    { path: "packages/components/envelope-icon/ModelStage.tsx", target: "envelope-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/envelope-icon/envelope-icon.gltf", target: "envelope-icon/envelope-icon.gltf", type: "lib" },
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
  entry: "envelope-icon/index.ts",
  exportName: "EnvelopeIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/envelope-icon",
  previewUrl: "https://vectorvesper.dev/components/envelope-icon",
  draft: false,
} as const;
