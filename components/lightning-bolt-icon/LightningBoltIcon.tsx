"use client";

/**
 * Lightning Bolt Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type LightningBoltIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(LightningBoltIconFile)`. */
export const LightningBoltIconFile = new URL("./lightning-bolt-icon.gltf", import.meta.url).href;

/** A lightning bolt as a 3D icon. It fills the box you put it in. */
export function LightningBoltIcon({ src = LightningBoltIconFile, label = "A lightning bolt", turn = -24, ...rest }: LightningBoltIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default LightningBoltIcon;
