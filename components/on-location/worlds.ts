/**
 * On Location — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
export interface World {
  /** Sky colours from the horizon to overhead, towards the sun and away from it. */
  toward: string[];
  away: string[];
  /** The sun: its colour, how strong, and the light it leaves in the air around it. */
  sun: string;
  strength: number;
  /** Where it rises, in degrees to the right of straight ahead. */
  bearing: number;
  glow: string;
  /** Looking down into the water, and through the top of a wave. */
  deep: string;
  thin: string;
  /** What lies under the water: its colour in the light, and the light in its shade. */
  sand: string;
  shade: string;
  /** How high the sun stands when this place begins and ends, in degrees. */
  climb: [number, number];
}

/** Heights the sky colours belong to, as the sine of the angle above the horizon. */
export const HEIGHTS = [0, 0.03, 0.09, 0.2, 0.42, 1];

/** Open sea, twenty minutes after sunrise. */
export const dawnSea: World = {
  toward: ["#e59a76", "#efb48e", "#ecccb4", "#bcc3ca", "#7f9db8", "#3f658a"],
  away: ["#6d6880", "#94818f", "#a98d9b", "#7785a5", "#44638a", "#22405f"],
  sun: "#ffb571",
  strength: 5,
  bearing: 7,
  glow: "#ff9e55",
  deep: "#0a2230",
  thin: "#124a55",
  sand: "#b4937a",
  shade: "#7d8496",
  climb: [0.4, 4],
};

/** The same place with the water gone, late in a hot afternoon. */
export const highDesert: World = {
  toward: ["#ecd9bd", "#e3d5c0", "#c9ccca", "#9db7cb", "#6b97bd", "#3c6d9c"],
  away: ["#cfc3b6", "#b9bcc0", "#93abc4", "#6f97bd", "#4a7aa8", "#2d5a88"],
  sun: "#ffdcb4",
  strength: 2.5,
  bearing: 56,
  glow: "#ffd9a0",
  deep: "#0a2230",
  thin: "#124a55",
  sand: "#cc9c7c",
  shade: "#7f8bb0",
  climb: [19, 13],
};
