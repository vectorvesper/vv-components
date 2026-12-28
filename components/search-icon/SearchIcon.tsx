"use client";

/**
 * Search Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type SearchIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(SearchIconFile)`. */
export const SearchIconFile = new URL("./search-icon.gltf", import.meta.url).href;

/** A magnifying glass as a 3D icon. It fills the box you put it in. */
export function SearchIcon({ src = SearchIconFile, label = "A magnifying glass", turn = -24, ...rest }: SearchIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default SearchIcon;
