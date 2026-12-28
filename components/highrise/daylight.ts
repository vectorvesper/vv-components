/**
 * Highrise — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { cobaltBars } from "./patterns/cobalt-bars";

type Palette = [string, string, string, string];
const midnight: Palette = ["#06142b", "#143967", "#578fcc", "#ffca74"];
export const duration = 7200;

export function smooth(x: number) {
  const u = Math.min(1, Math.max(0,x));
  return u*u*(3-2*u);
}

function tint(a: string,b: string,t: number) {
  let hex = "#";
  for (const i of [1,3,5]) {
    const start = parseInt(a.slice(i,i+2),16);
    const end = parseInt(b.slice(i,i+2),16);
    hex += Math.round(start+(end-start)*t).toString(16).padStart(2,"0");
  }
  return hex;
}

// Each stop is a light level, not a separate transition. Interpolate with
// shared tangents so the sky never pauses or jumps between stops.
const light: Palette[] = [
  ["#fbfbfa", "#c6d2e1", cobaltBars.look.colors[2], cobaltBars.look.colors[3]],
  ["#fae2ce", "#c5acaa", "#576289", "#172e51"],
  ["#d69b99", "#865f78", "#424777", "#243255"],
  ["#4a568a", "#243961", "#6886b6", "#d79a75"],
  midnight,
];

function sample(t: number, track: string[]) {
  const x = Math.max(0,Math.min(1,t))*(track.length-1);
  const i = Math.min(track.length-2,Math.floor(x));
  const u = x-i;
  let color = "#";
  for (const offset of [1,3,5]) {
    const value = (index: number) => parseInt(track[index].slice(offset,offset+2),16);
    const a = value(i), b = value(i+1);
    const m0 = i===0 ? 0 : (b-value(i-1))/2;
    const m1 = i===track.length-2 ? 0 : (value(i+2)-a)/2;
    const channel = a+(b-a)*smooth(u)+u*(1-u)*((1-u)*m0-u*m1);
    color += Math.round(Math.min(255,Math.max(0,channel))).toString(16).padStart(2,"0");
  }
  return color;
}

const tracks = light[0].map((_,i)=>light.map(stop=>stop[i]));
export function paletteAt(t: number): Palette {
  return tracks.map(track=>sample(t,track)) as Palette;
}

export function surfaceAt(phase: number, sky = paletteAt(phase)[0]) {
  const night = smooth(phase);
  return {
    // Difference blending subtracts the sky. Match it in daylight to avoid a complementary hue.
    blend: tint(sky,"#ffffff",smooth((phase-.593)/.092)),
    ink: tint("#15191e","#192f4b",night),
    paper: tint("#ffffff","#faf9ef",night),
    facade: tint("#2654ac","#95bdee",night),
    panel: sample(phase,["#fffefa","#fff6ed","#f5e8e2","#cfdaea","#b9cce1"]),
  };
}

export const views = [
  "M2 19H30M6 23H26M11 27H21M9 19a7 7 0 0 1 14 0M16 8V2M13 5l3-3 3 3M5 10l3 3M27 10l-3 3",
  "M2 19H30M6 23H26M11 27H21M9 19a7 7 0 0 1 14 0M16 2V8M13 5l3 3 3-3M5 10l3 3M27 10l-3 3",
  "M2 7Q16 13 30 7V25Q16 19 2 25ZM11 10V22M21 10V22",
];
