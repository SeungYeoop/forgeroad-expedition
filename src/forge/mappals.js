// 하는 일: 세계 지도 바탕의 재료 (7×7 칸의 구역 색) — worldmap.js와 tools/bake.mjs가 같이 쓴다
import { cell, HUB_ID } from "./zones.js";
import { HUBPAL } from "./worldmap_gen.js";

export const zoneOf = (gx, gy) => (gx === 3 && gy === 3 ? HUB_ID : cell(gx - 3, gy - 3));
export const palOf = (z) => (z === HUB_ID || !z ? HUBPAL : z.reg?.pal ?? HUBPAL);
export const mapPals = () => Array.from({ length: 49 }, (_, k) => {
  const p = palOf(zoneOf(k % 7, (k / 7) | 0));
  return { sky: p.sky, top: p.top, topHi: p.topHi, soil: p.soil, soilDark: p.soilDark, rock: p.rock, accent: p.accent };
});
