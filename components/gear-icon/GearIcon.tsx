"use client";

/**
 * Gear Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type GearIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(GearIconFile)`. */
export const GearIconFile = new URL("./gear-icon.gltf", import.meta.url).href;

/** A gear as a 3D icon. It fills the box you put it in. */
export function GearIcon({ src = GearIconFile, label = "A gear", turn = -24, ...rest }: GearIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default GearIcon;
