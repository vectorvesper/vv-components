"use client";

/**
 * Shopping Bag Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type ShoppingBagIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(ShoppingBagIconFile)`. */
export const ShoppingBagIconFile = new URL("./shopping-bag-icon.gltf", import.meta.url).href;

/** A shopping bag as a 3D icon. It fills the box you put it in. */
export function ShoppingBagIcon({ src = ShoppingBagIconFile, label = "A shopping bag", turn = -24, ...rest }: ShoppingBagIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default ShoppingBagIcon;
