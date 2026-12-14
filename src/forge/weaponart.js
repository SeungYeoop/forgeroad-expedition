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
  // 번개 (12/12 융합 무기): 흰 노랑 · 금빛 · 보랏빛 그늘
  Y: 0xfffbd0, G: 0xf0c840, V: 0x6a4ab8,
  // 대지(모래돌) · 독(독초 초록) · 빛(금빛 흰) — 융합 무기 재질
  Q: 0xe0c48c, U: 0xa07a48, X: 0x5e4428,
  N: 0xd8f498, S: 0x84c03c, Z: 0x3e6a24,
  A: 0xfffbe0, C: 0xf4cc60, D: 0xb08428,
};
// 티어 재질 (2단계 2-3, 알비온식): 같은 실루엣을 티어마다 다른 재질로 칠한다 — T3 = 위 PAL 그대로
//   쇠(W 1~5) · 장식(x y z) · 감개 가죽(a b c d) · 자루 나무(e f) · 뼈(k l m). 빛나는 재질(쇳물 · 서리 · 마력 · 폭풍)은 아이템 고유라 그대로
//   gr = 새김 무늬 색 (T6~) · rust = 녹 얼룩 (T1)
const ST = (a) => ({ W: a[0], 1: a[1], 2: a[2], 3: a[3], 4: a[4], 5: a[5] });
const TR = (a) => ({ x: a[0], y: a[1], z: a[2] });
const LE = (a) => ({ a: a[0], b: a[1], c: a[2], d: a[3] });
const WO = (a) => ({ e: a[0], f: a[1] });
const BN = (a) => ({ k: a[0], l: a[1], m: a[2] });
const GOLDT = [0xf4d47a, 0xc09a38, 0x7e5e1c];
export const GRID_PAL = PAL; // 칸 글자 → 색 (flexwpn.js가 사슬 끝 머리 · 손잡이를 돌려 찍을 때)
export const TIER_PAL = [
  null,
  // T1 초보: 거친 쇠 · 쇠 장식 · 무두질 안 한 가죽 · 껍질 벗긴 생나무 · 녹
  { ...ST([0xc4baa8, 0xa0968a, 0x82796c, 0x655d54, 0x4a443f, 0x322e2b]), ...TR([0x8e877c, 0x6c665e, 0x4a4641]), ...LE([0xb4966c, 0x8e7250, 0x6a5236, 0x483620]), ...WO([0xb49a6c, 0x8a7048]), rust: [0x8a4a22, 0x6a3618] },
  // T2 견습: 쇠 · 탁한 청동 · 갈색 가죽
  { ...ST([0xdcd6ca, 0xb6b0a4, 0x928d82, 0x706c66, 0x504e50, 0x363438]), ...TR([0xc0a066, 0x8e7240, 0x5e4a26]), ...LE([0x8e6440, 0x6c4a2c, 0x4c341e, 0x322216]) },
  null,
  // T4 전문: 단조 강철(푸른 빛) · 놋쇠 · 푸른 물들인 감개
  { ...ST([0xf0f4f8, 0xc6ced8, 0x9ca6b4, 0x76808e, 0x545c6a, 0x383e4a]), ...TR([0xecc878, 0xb8923e, 0x7a5c26]), ...LE([0x5a78a8, 0x405c88, 0x2c4064, 0x1e2a44]), ...WO([0x9a7448, 0x6e5030]) },
  // T5 달인: 닦은 강철 · 금 장식 · 진홍 가죽 · 호두나무
  { ...ST([0xf8f6f2, 0xd4d2cc, 0xaaa8a4, 0x84827e, 0x5e5c5c, 0x3e3c3e]), ...TR(GOLDT), ...LE([0xb04a3c, 0x86302a, 0x5e1e1c, 0x3e1214]), ...WO([0x7a5032, 0x583820]) },
  // T6 대가: 검게 달군 강철 · 금 · 검은 가죽 · 흑단 + 금 새김
  { ...ST([0xbcc0cc, 0x8e929e, 0x6a6e7a, 0x4c4e5a, 0x36363f, 0x232329]), ...TR(GOLDT), ...LE([0x4e444c, 0x38303a, 0x28222a, 0x1a161c]), ...WO([0x4e3c34, 0x34282a]), gr: 0xe8c060 },
  // T7 명장: 미스릴(푸른 은) · 밝은 금 · 왕실 남색 가죽 + 금 새김
  { ...ST([0xf6fcff, 0xd2e6f2, 0xaac6da, 0x80a0b8, 0x5c7894, 0x3e526a]), ...TR([0xffe490, 0xd8b048, 0x94701e]), ...LE([0x4454b0, 0x323e8a, 0x222a62, 0x161a40]), ...WO([0x6a4a3a, 0x4a3226]), gr: 0xffe08a },
  // T8 장로: 백은 · 상아 · 흰 가죽 · 옅은 금 + 물빛 수정 새김
  { ...ST([0xffffff, 0xece8e0, 0xd2cabc, 0xb0a696, 0x887e6e, 0x5e564a]), ...TR([0xfff2b4, 0xdcc272, 0xa08642]), ...LE([0xe4dccc, 0xbeb4a2, 0x948a78, 0x6a6254]), ...WO([0xd8c8a8, 0xa8967a]), ...BN([0xfffaf0, 0xe4dac4, 0xb8ac94]), gr: 0x9ef0ff },
  // T9 태고: 흑요석 날 · 짙은 금 · 검붉은 가죽 + 빛나는 금 새김
  { ...ST([0xa890d4, 0x7462a0, 0x52446e, 0x382c50, 0x261c38, 0x170f24]), ...TR([0xffe48c, 0xe0a830, 0x9a6a14]), ...LE([0x641c28, 0x48121c, 0x300c14, 0x1e070c]), ...WO([0x3a2830, 0x261a20]), ...BN([0xd8c8a8, 0xa89878, 0x786850]), gr: 0xffd050 },
];
const STEEL = new Set(["W", "1", "2", "3", "4", "5"]);
// 원형(엔진 무기 id) → 아이템이 없을 때 그릴 기본 아이템 그림
export const BASE_ART = { sword: "W01", greatsword: "W02", dual: "W03", spear: "W05", hammer: "W07", scythe: "W08", gauntlet: "W10", bow: "W11", crossbow: "W12", staff: "W14" };
export const artOf = (A) => (A?.art && WGRID[A.art] ? A.art : BASE_ART[A?.id] ?? "W01");
// 융합 무기 그림(F_바탕+혼)이면 바탕 무기 id — 그림이 아닌 것(특수기 · 동작 갈래)을 찾을 때 (12/12: 융합 창 우클릭이 옛 특수로 떨어지던 것)
// 표를 찾을 때 쓰는 그림 키: 2차 융합(형태 + 마법) 그림 "F_재료+재료~속성"은 형태 키 "F_재료+재료"로 (동작 계열 · 쥐는 법 · 특수 · 날 색 표가 모두 이 키)
export const artKey = (A) => artOf(A).split("~")[0];
export const baseArtOf = (A) => { const a = artKey(A); return a.startsWith("F_") ? a.slice(2).split("+")[0] : a; };
// 휘두름 궤적 색 (품질 계획 ② 2-5): 날 재질마다 [테두리, 심] — 아이템 그림의 날 재질을 따른다
const BLADE_MAT = {
  steel: [0x9eb4c8, 0xfff6e8], bronze: [0xc8903a, 0xffe0a0], bone: [0xc4b494, 0xfff4dc], leather: [0x9a6c44, 0xe8c8a0],
  molten: [0xff7030, 0xffe0a0], frost: [0x6ab0d8, 0xe8f8ff], storm: [0x5ac0a0, 0xe0fff0], violet: [0xa878e0, 0xf0dcff],
  lightning: [0xc8a0ff, 0xfffbd0],
  stone: [0xa07a48, 0xf0dcb0], venom: [0x5aa02c, 0xe0ffb0], radiant: [0xf0c050, 0xfffbe8], shadow: [0x6a3ab0, 0xe8d0ff],
};
const BLADE_OF = { W09: "leather", W13: "bronze", B01: "molten", B10: "storm", W14: "violet", W15: "violet" };
export const bladeColors = (A) => BLADE_MAT[BLADE_OF[artOf(A)] ?? BLADE_OF[artKey(A)] ?? "steel"];
// 융합 무기 그림의 날 재질 등록 (fusion/art.js)
export const setBladeOf = (id, mat) => (BLADE_OF[id] = mat);
// 활 그림인가 (시위를 선으로 다시 그릴지) — 차크람처럼 활 동작을 빌린 무기는 아니다
export const isBowArt = (A) => !!WGRID[artOf(A)]?.bow;
// 활 동작으로 제 그림을 돌려 던지는 무기인가: 차크람(W13)이 든 것만 — 활(W11 · B10)이 든 융합 활은 화살을 쏜다 (활째 날아가던 것)
export const throwsSelf = (A) => { const a = artOf(A); return !WGRID[a]?.bow && /W13/.test(a) && !/W11|B10/.test(a); };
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
export function drawWeaponIcon(Ht, id, size = 24, B = null, tier = 3) {
  const TP = TIER_PAL[tier] ?? null, P = TP ? { ...PAL, ...TP } : PAL;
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
  const out = new Ht(size, size), LET = new Array(size * size).fill(null);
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
    LET[ty * size + tx] = best;
  }
  // 녹 (T1): 쇠 칸 몇 곳 · 새김 (T6~): 사방이 쇠인 안쪽 칸(날 가운데 줄)에만 결을 따라 한 칸 걸러 금 · 수정 · 빛
  const isSteel = (x, y) => x >= 0 && y >= 0 && x < size && y < size && STEEL.has(LET[y * size + x]);
  for (let ty = 0; ty < size; ty++) for (let tx = 0; tx < size; tx++) {
    const best = LET[ty * size + tx];
    if (best == null || P[best] === void 0) continue;
    let col = P[best];
    if (TP?.rust && STEEL.has(best) && hash(tx >> 1, ty >> 1, 41) < 0.22) col = TP.rust[hash(tx, ty, 42) < 0.5 ? 0 : 1];
    if (TP?.gr && STEEL.has(best) && best !== "W" && isSteel(tx - 1, ty) && isSteel(tx + 1, ty) && isSteel(tx, ty - 1) && isSteel(tx, ty + 1) && (tx - ty) % 4 === 0) col = TP.gr;
    out.px(tx, ty, col);
  }
  wear(out, id.charCodeAt(2) * 7);
  selOut(out);
  if (B) {
    for (let i = 0; i < out.buf.length; i++) out.buf[i] >>> 24 && (B.buf[i] = out.buf[i]);
    return B;
  }
  return out;
}
