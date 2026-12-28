"use client";

/**
 * Phone — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type PhoneProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(PhoneFile)`. */
export const PhoneFile = new URL("./phone.gltf", import.meta.url).href;

/** A plain modern phone, ready for a product scene. It fills the box you put it in. */
export function Phone({ src = PhoneFile, label = "Phone", turn = -28, ...rest }: PhoneProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default Phone;
