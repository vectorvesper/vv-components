/**
 * Message Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const messageIconMetadata = {
  slug: "message-icon",
  name: "Message Icon",
  title: "Message Icon",
  description:
    "A speech bubble as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/message-icon/index.ts", target: "message-icon/index.ts", type: "component" },
    { path: "packages/components/message-icon/MessageIcon.tsx", target: "message-icon/MessageIcon.tsx", type: "component" },
    { path: "packages/components/message-icon/ModelStage.tsx", target: "message-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/message-icon/message-icon.gltf", target: "message-icon/message-icon.gltf", type: "lib" },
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
  entry: "message-icon/index.ts",
  exportName: "MessageIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/message-icon",
  previewUrl: "https://vectorvesper.dev/components/message-icon",
  draft: false,
} as const;
