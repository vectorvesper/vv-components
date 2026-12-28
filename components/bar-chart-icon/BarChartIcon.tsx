"use client";

/**
 * Bar Chart Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type BarChartIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(BarChartIconFile)`. */
export const BarChartIconFile = new URL("./bar-chart-icon.gltf", import.meta.url).href;

/** A bar chart as a 3D icon. It fills the box you put it in. */
export function BarChartIcon({ src = BarChartIconFile, label = "A bar chart", turn = -24, ...rest }: BarChartIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default BarChartIcon;
