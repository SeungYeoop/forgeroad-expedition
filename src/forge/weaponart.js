// 무기 그림 (2026-12-03, 사용자 선택 B 「묵직하게」): 손으로 찍은 칸 그림(weapongrid.js)을 무기 색으로 칠한다
//   · 옛 그림보다 약 1.2배, 날은 5줄(대검 7줄) — 넓은 홈 · 다섯 마디 머리 · 굽은 날밑 · 감개 · 리벳
//   · 색은 캐릭터 그림(char.js)과 같은 방식: 원색을 흙빛으로 누르고 밝음은 따뜻하게 · 그늘은 차갑게, 흰빛은 한 점만
//   · 바깥 선은 캐릭터와 같은 선택 외곽선 (맞닿은 가장 짙은 색을 더 짙게) — fn · polishWeapon이 또 두르지 않는다
//   · 손잡이 자리(he 표)는 칸 그림의 hand 칸 가운데
import { WGRID } from "./weapongrid.js";
const sh = (c, f) => {
  const g = (s) => {
    const v = (c >> s) & 255;
    return Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))));
  };
  return (g(16) << 16) | (g(8) << 8) | g(0);
};
const mix = (a, b, t) => {
  const g = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (g(16) << 16) | (g(8) << 8) | g(0);
};
const hash = (a, b, c = 0) => {
  let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

// 칸 글자 → 고정 재질 색 (아이템마다 고유 그림이라 무기 look 색으로 칠하지 않는다)
//   쇠 W 1~5 · 청동 x y z · 가죽 a b c d · 물푸레 e f · 뼈·뿔·책장 k l m · 붉은 가죽/천 R r q
//   쇳물 O o n · 서리빛 B v u · 마력(보라) P p j · 폭풍(청록) T t h · 시위 s
const PAL = {
  W: 0xece4d4, 1: 0xc4beb2, 2: 0x9e998e, 3: 0x787470, 4: 0x56545a, 5: 0x3a383e,
  x: 0xdcb46e, y: 0xa8803e, z: 0x6e5228,
  a: 0x9a6c44, b: 0x74502e, c: 0x523820, d: 0x36261a, e: 0xb89462, f: 0x8a6a42,
  k: 0xe8dcc0, l: 0xc4b494, m: 0x94846a,
  R: 0xa8443a, r: 0x7a2c28, q: 0x4e1c1c,
  O: 0xffe0a0, o: 0xff9a40, n: 0xb84a1c,
  B: 0xd8f4ff, v: 0x6ab0d8, u: 0x2e5a80,
  P: 0xf0dcff, p: 0xa878e0, j: 0x5a3890,
  T: 0xc8f4e0, t: 0x5ac0a0, h: 0x2a7a68,
  s: 0xc8bca4,
};
// 원형(엔진 무기 id) → 아이템이 없을 때 그릴 기본 아이템 그림
export const BASE_ART = { sword: "W01", greatsword: "W02", dual: "W03", spear: "W05", hammer: "W07", scythe: "W08", gauntlet: "W10", bow: "W11", crossbow: "W12", staff: "W14" };
export const artOf = (A) => (A?.art && WGRID[A.art] ? A.art : BASE_ART[A?.id] ?? "W01");
// 휘두름 궤적 색 (품질 계획 ② 2-5): 날 재질마다 [테두리, 심] — 아이템 그림의 날 재질을 따른다
const BLADE_MAT = {
  steel: [0x9eb4c8, 0xfff6e8], bronze: [0xc8903a, 0xffe0a0], bone: [0xc4b494, 0xfff4dc], leather: [0x9a6c44, 0xe8c8a0],
  molten: [0xff7030, 0xffe0a0], frost: [0x6ab0d8, 0xe8f8ff], storm: [0x5ac0a0, 0xe0fff0], violet: [0xa878e0, 0xf0dcff],
};
const BLADE_OF = { W09: "leather", W13: "bronze", B01: "molten", B10: "storm", W14: "violet", W15: "violet" };
export const bladeColors = (A) => BLADE_MAT[BLADE_OF[artOf(A)] ?? "steel"];
// 활 그림인가 (시위를 선으로 다시 그릴지) — 차크람처럼 활 동작을 빌린 무기는 아니다
export const isBowArt = (A) => !!WGRID[artOf(A)]?.bow;
// 닳은 자국: 몇 칸을 조금 어둡게 (캐릭터의 재질 얼룩과 같은 느낌, 밝은 빛 칸은 건드리지 않음)
function wear(b, seed) {
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const v = b.buf[y * b.w + x];
    if (!(v >>> 24)) continue;
    const c = ((v & 255) << 16) | (((v >> 8) & 255) << 8) | ((v >> 16) & 255), l = ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255);
    l < 560 && hash(x, y, seed) < 0.12 && b.px(x, y, sh(c, -0.12));
  }
}
// 선택 외곽선 (char.js selOut과 같음)
function selOut(b) {
  const W = b.w, H = b.h, src = b.buf.slice(), col = (v) => ((v & 255) << 16) | (((v >> 8) & 255) << 8) | ((v >> 16) & 255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (src[y * W + x] >>> 24) continue;
    let best = -1, lum = 1e9;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const v = src[Y * W + X];
      if ((v >>> 24) < 100) continue;
      const c = col(v), l = ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255);
      l < lum && ((lum = l), (best = c));
    }
    best >= 0 && b.px(x, y, mix(sh(best, -0.8), 0x0b0810, 0.55));
  }
}
export function drawWeapon(Ht, A, he) {
  const G = WGRID[artOf(A)];
  const w = G.rows[0].length, h = G.rows.length, b = new Ht(w, h);
  G.rows.forEach((row, y) => { for (let x = 0; x < w; x++) { const c = PAL[row[x]]; c !== void 0 && b.px(x, y, c); } });
  wear(b, artOf(A).charCodeAt(2) * 7);
  selOut(b);
  b._wart = true;
  he[A.id] = [(G.hand[0] + 0.5) / w, (G.hand[1] + 0.5) / h];
  return b;
}

// ── 아이콘 (가방 · 상점 · 장비 칸 24×24): 손에 든 그림을 45° 눕혀(칼끝 오른쪽 위) 칸에 맞춘다 ──
//   칸 글자를 그대로 돌리고 줄여(한 칸에 떨어지는 글자 중 가장 많은 것) 색을 칠한 뒤 같은 외곽선을 두른다
//   책 · 차크람 · 건틀릿은 돌리지 않고 가운데에
const ICON_FLAT = { W10: 1, W13: 1, W15: 1 };
export function hasWeaponArt(id) {
  return !!WGRID[id];
}
export function drawWeaponIcon(Ht, id, size = 24, B = null) {
  const G = WGRID[id], rows = G.rows, w = rows[0].length, h = rows.length;
  const ang = ICON_FLAT[id] ? 0 : -Math.PI / 4, ca = Math.cos(ang), sa = Math.sin(ang);
  // 칠한 칸들의 돌린 뒤 범위
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rows[y][x] !== ".") {
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const u = (x + dx) * ca - (y + dy) * sa, v = (x + dx) * sa + (y + dy) * ca;
      x0 = Math.min(x0, u), x1 = Math.max(x1, u), y0 = Math.min(y0, v), y1 = Math.max(y1, v);
    }
  }
  const room = size - 3, f = Math.min(1, room / Math.max(x1 - x0, y1 - y0));
  const ox = (size - (x1 - x0) * f) / 2, oy = (size - (y1 - y0) * f) / 2;
  const out = new Ht(size, size);
  for (let ty = 0; ty < size; ty++) for (let tx = 0; tx < size; tx++) {
    const cnt = {};
    let n = 0;
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
      const u = (tx + (sx + 0.5) / 3 - ox) / f + x0, v = (ty + (sy + 0.5) / 3 - oy) / f + y0;
      const x = Math.floor(u * ca + v * sa), y = Math.floor(-u * sa + v * ca);
      const ch = y >= 0 && y < h && x >= 0 && x < w ? rows[y][x] : ".";
      ch !== "." && ((cnt[ch] = (cnt[ch] ?? 0) + 1), n++);
    }
    if (n < 4) continue;
    let best = null, bn = 0;
    for (const k in cnt) cnt[k] > bn && ((bn = cnt[k]), (best = k));
    PAL[best] !== void 0 && out.px(tx, ty, PAL[best]);
  }
  wear(out, id.charCodeAt(2) * 7);
  selOut(out);
  if (B) {
    for (let i = 0; i < out.buf.length; i++) out.buf[i] >>> 24 && (B.buf[i] = out.buf[i]);
    return B;
  }
  return out;
}
