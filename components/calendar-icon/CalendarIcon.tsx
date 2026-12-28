"use client";

/**
 * Calendar Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type CalendarIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(CalendarIconFile)`. */
export const CalendarIconFile = new URL("./calendar-icon.gltf", import.meta.url).href;

/** A calendar as a 3D icon. It fills the box you put it in. */
export function CalendarIcon({ src = CalendarIconFile, label = "A calendar", turn = -24, ...rest }: CalendarIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default CalendarIcon;
