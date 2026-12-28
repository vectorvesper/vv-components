"use client";

/**
 * Shell Chair — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type ShellChairProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(ShellChairFile)`. */
export const ShellChairFile = new URL("./shell-chair.gltf", import.meta.url).href;

/** A chair with a moulded shell seat. It fills the box you put it in. */
export function ShellChair({ src = ShellChairFile, label = "Shell Chair", turn = -28, ...rest }: ShellChairProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default ShellChair;
