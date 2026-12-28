"use client";

/**
 * Map Pin Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type MapPinIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(MapPinIconFile)`. */
export const MapPinIconFile = new URL("./map-pin-icon.gltf", import.meta.url).href;

/** A map pin as a 3D icon. It fills the box you put it in. */
export function MapPinIcon({ src = MapPinIconFile, label = "A map pin", turn = -24, ...rest }: MapPinIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default MapPinIcon;
