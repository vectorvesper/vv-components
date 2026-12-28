/**
 * Calendar Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export const calendarIconMetadata = {
  slug: "calendar-icon",
  name: "Calendar Icon",
  title: "Calendar Icon",
  description:
    "A calendar as a 3D icon. Turns slowly and can be dragged round, and the .gltf file is yours to use in any 3D scene.",
  version: "1.0.0",
  tier: "free",
  category: "models",
  type: "vv:component",
  frameworks: ["next", "vite"],
  files: [
    { path: "packages/components/calendar-icon/index.ts", target: "calendar-icon/index.ts", type: "component" },
    { path: "packages/components/calendar-icon/CalendarIcon.tsx", target: "calendar-icon/CalendarIcon.tsx", type: "component" },
    { path: "packages/components/calendar-icon/ModelStage.tsx", target: "calendar-icon/ModelStage.tsx", type: "component" },
    { path: "packages/components/calendar-icon/calendar-icon.gltf", target: "calendar-icon/calendar-icon.gltf", type: "lib" },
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
  entry: "calendar-icon/index.ts",
  exportName: "CalendarIcon",
  fallbacks: [],
  recipes: [],
  docsUrl: "https://vectorvesper.dev/components/calendar-icon",
  previewUrl: "https://vectorvesper.dev/components/calendar-icon",
  draft: false,
} as const;
