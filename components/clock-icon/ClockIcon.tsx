"use client";

/**
 * Clock Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type ClockIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(ClockIconFile)`. */
export const ClockIconFile = new URL("./clock-icon.gltf", import.meta.url).href;

/** A clock as a 3D icon. It fills the box you put it in. */
export function ClockIcon({ src = ClockIconFile, label = "A clock", turn = -24, ...rest }: ClockIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default ClockIcon;
