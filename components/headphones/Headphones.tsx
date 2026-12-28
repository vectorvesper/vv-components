"use client";

/**
 * Headphones — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type HeadphonesProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(HeadphonesFile)`. */
export const HeadphonesFile = new URL("./headphones.gltf", import.meta.url).href;

/** A pair of over-ear headphones. It fills the box you put it in. */
export function Headphones({ src = HeadphonesFile, label = "Headphones", turn = -28, ...rest }: HeadphonesProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default Headphones;
