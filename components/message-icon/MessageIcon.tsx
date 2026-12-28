"use client";

/**
 * Message Icon — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { ModelStage, type ModelProps } from "./ModelStage";

export type MessageIconProps = ModelProps;

/** The file itself, for a scene of your own: `new GLTFLoader().loadAsync(MessageIconFile)`. */
export const MessageIconFile = new URL("./message-icon.gltf", import.meta.url).href;

/** A speech bubble as a 3D icon. It fills the box you put it in. */
export function MessageIcon({ src = MessageIconFile, label = "A speech bubble", turn = -24, ...rest }: MessageIconProps) {
  return <ModelStage src={src} label={label} turn={turn} {...rest} />;
}

export default MessageIcon;
