"use client";

/**
 * Glass Bottle — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type GlassBottleProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(GlassBottleFile)`. */
export const GlassBottleFile = new URL("./glass-bottle.gltf", import.meta.url).href;

/** A green glass bottle with a pale cap, for skincare or scent. It fills the box you put it in. */
export function GlassBottle({ src = GlassBottleFile, label = "Glass Bottle", turn = -28, ...rest }: GlassBottleProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default GlassBottle;
