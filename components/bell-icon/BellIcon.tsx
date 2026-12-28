"use client";

/**
 * Bell Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type BellIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(BellIconFile)`. */
export const BellIconFile = new URL("./bell-icon.gltf", import.meta.url).href;

/** A bell as a 3D icon. It fills the box you put it in. */
export function BellIcon({ src = BellIconFile, label = "A bell", turn = -24, ...rest }: BellIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default BellIcon;
