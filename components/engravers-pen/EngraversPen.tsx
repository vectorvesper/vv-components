"use client";

/**
 * Engraver’s Pen — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type EngraversPenProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(EngraversPenFile)`. */
export const EngraversPenFile = new URL("./engravers-pen.gltf", import.meta.url).href;

/** A slim engraver’s pen in polished steel, with fine brass rings. It fills the box you put it in. */
export function EngraversPen({ src = EngraversPenFile, label = "Engraver’s Pen", turn = -20, ...rest }: EngraversPenProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default EngraversPen;
