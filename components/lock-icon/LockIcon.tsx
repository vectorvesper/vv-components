"use client";

/**
 * Lock Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type LockIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(LockIconFile)`. */
export const LockIconFile = new URL("./lock-icon.gltf", import.meta.url).href;

/** A padlock as a 3D icon. It fills the box you put it in. */
export function LockIcon({ src = LockIconFile, label = "A padlock", turn = -24, ...rest }: LockIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default LockIcon;
