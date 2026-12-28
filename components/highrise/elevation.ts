/**
 * Highrise — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
// Perspective construction lines over the moving glass facade.
function facade(left: number, apex: number, right: number, top: number, pitch: number, base: number) {
  let path = "";
  for (const end of [left, right]) {
    const cols = Math.ceil(Math.abs(end-apex)/28);
    const dy = Math.abs(end-apex)*pitch;
    const point = (u:number,y:number) =>
      `${(apex+(end-apex)*u).toFixed(1)} ${(y+dy*u*(1-(y-top)/1450)).toFixed(1)}`;
    for(let j=0;j<=cols;j++) {
      const u=j/cols;
      path += `M${point(u,top)}L${point(u,base)}`;
      if(j<cols) path += `M${point(u+.09/cols,top)}L${point(u+.09/cols,base)}`;
    }
    for(let y=top;y<base;y+=48) {
      for(const offset of [0,5,10]) path += `M${point(0,y+offset)}L${point(1,y+offset)}`;
    }
  }
  return path;
}
export const elevation = facade(-65,125,342,76,.41,360) + facade(-90,125,414,360,.32,1160);
export const skyline = "M0 127L125 76L342 165V429L414 452V1080H0Z";
export const cutout = "M0 0H1920V1080H414V452L342 429V165L125 76L0 127Z";
export const drawing = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="none" width="1920" height="1080">
<defs>
<linearGradient id="wash" x2="0" y2="1">
<stop offset=".44" stop-color="white"/><stop offset=".54" stop-color="white" stop-opacity=".53"/><stop offset=".63" stop-color="white" stop-opacity="0"/>
</linearGradient>
<linearGradient id="ink" x2="0" y2="1">
<stop stop-color="#52627a"/><stop offset=".35" stop-color="#204eac"/><stop offset="1" stop-color="#5e7195"/>
</linearGradient>
</defs>
<path fill="url(#wash)" d="${cutout}"/>
<path fill="none" stroke="url(#ink)" stroke-width="1.35" d="${elevation}"/>
</svg>`;
export const washMask = `url("data:image/svg+xml,${encodeURIComponent(drawing.split('<path fill="none"')[0]+'</svg>')}")`;

