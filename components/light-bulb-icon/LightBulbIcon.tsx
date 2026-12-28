"use client";

/**
 * Light Bulb Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type LightBulbIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(LightBulbIconFile)`. */
export const LightBulbIconFile = new URL("./light-bulb-icon.gltf", import.meta.url).href;

/** A light bulb as a 3D icon. It fills the box you put it in. */
export function LightBulbIcon({ src = LightBulbIconFile, label = "A light bulb", turn = -24, ...rest }: LightBulbIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default LightBulbIcon;
