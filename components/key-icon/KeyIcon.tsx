"use client";

/**
 * Key Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type KeyIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(KeyIconFile)`. */
export const KeyIconFile = new URL("./key-icon.gltf", import.meta.url).href;

/** A key as a 3D icon. It fills the box you put it in. */
export function KeyIcon({ src = KeyIconFile, label = "A key", turn = -24, ...rest }: KeyIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default KeyIcon;
