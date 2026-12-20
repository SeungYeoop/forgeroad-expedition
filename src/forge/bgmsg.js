// 하는 일: 구역(reg) → 배경 굽기 부탁 한 장 (뒤 스레드와 미리 굽기가 같은 재료를 쓰게)
// 쓰는 곳: engine/art/backgrounds.js(AiAsync) · tools/bake.mjs
import * as BGN from "./bgnew.js";
import * as PAINT from "./bgpaint.js";
import { moodOf } from "./scape.js";
import { keyOf } from "./baked.js";

export const BG = { w: 640, h: 600, sh: 360 }; // 겹 크기 · 하늘 높이 (backgrounds.js BG_W · BG_H + BGX · BG_H)
const artOf = (S) => S.zbg ?? S.look ?? S.bgId ?? S.id;
export const bgPaintable = (S) => PAINT.paintable(artOf(S)) || PAINT.paintable(S.src);
export const bgMsg = (S) => {
  if (!bgPaintable(S)) return null;
  const pid = artOf(S), scape = !S.zone?.arena;
  return { pal: S.pal, id: BGN.THEME[pid] ? pid : BGN.THEME[S.src] ? S.src : pid, ...BG, seed: 20261220, m: scape ? moodOf(S) : null };
};
export const bgKey = (msg) => keyOf([msg.pal, msg.id, msg.m]);
