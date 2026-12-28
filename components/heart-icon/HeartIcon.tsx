"use client";

/**
 * Heart Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type HeartIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(HeartIconFile)`. */
export const HeartIconFile = new URL("./heart-icon.gltf", import.meta.url).href;

/** A heart as a 3D icon. It fills the box you put it in. */
export function HeartIcon({ src = HeartIconFile, label = "A heart", turn = -24, ...rest }: HeartIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default HeartIcon;
