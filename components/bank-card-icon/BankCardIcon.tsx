"use client";

/**
 * Bank Card Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type BankCardIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(BankCardIconFile)`. */
export const BankCardIconFile = new URL("./bank-card-icon.gltf", import.meta.url).href;

/** A bank card as a 3D icon. It fills the box you put it in. */
export function BankCardIcon({ src = BankCardIconFile, label = "A bank card", turn = -24, ...rest }: BankCardIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default BankCardIcon;
