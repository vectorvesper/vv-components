"use client";

/**
 * Envelope Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type EnvelopeIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(EnvelopeIconFile)`. */
export const EnvelopeIconFile = new URL("./envelope-icon.gltf", import.meta.url).href;

/** An envelope as a 3D icon. It fills the box you put it in. */
export function EnvelopeIcon({ src = EnvelopeIconFile, label = "An envelope", turn = -24, ...rest }: EnvelopeIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default EnvelopeIcon;
