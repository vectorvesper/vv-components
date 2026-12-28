"use client";

/**
 * Gift Box Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type GiftBoxIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(GiftBoxIconFile)`. */
export const GiftBoxIconFile = new URL("./gift-box-icon.gltf", import.meta.url).href;

/** A gift box as a 3D icon. It fills the box you put it in. */
export function GiftBoxIcon({ src = GiftBoxIconFile, label = "A gift box", turn = -24, ...rest }: GiftBoxIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default GiftBoxIcon;
