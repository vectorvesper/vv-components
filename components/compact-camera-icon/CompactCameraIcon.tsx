"use client";

/**
 * Compact Camera Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type CompactCameraIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(CompactCameraIconFile)`. */
export const CompactCameraIconFile = new URL("./compact-camera-icon.gltf", import.meta.url).href;

/** A compact camera as a 3D icon. It fills the box you put it in. */
export function CompactCameraIcon({ src = CompactCameraIconFile, label = "A compact camera", turn = -24, ...rest }: CompactCameraIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default CompactCameraIcon;
