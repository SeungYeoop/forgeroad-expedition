// 길드 창 그림 (2026-11-30) — 자리마다 진짜 장면: 의뢰 게시판 벽 · 접수대 · 감정대 · 장부
//   판매소(shopart.js)와 같은 화법: 픽셀 캔버스, 등불 번짐, 나뭇결, 쇠 · 놋쇠 · 양피지
import { cvs, mixN as mix, hs, vn, WOOD, box } from "./shopart.js";

export const IRON = [0xb4b0a8, 0x86827a, 0x5a5650, 0x3a3834, 0x1e1c1a];
export const BRASS = [0xffe8a0, 0xe8b840, 0xb08020, 0x6a4a10, 0x3e2a08];
const BLUE = [0x7a96b4, 0x587694, 0x405a78, 0x2c4058, 0x1c2a3c];
const PAPER = [[0xf2e4bf, 0xe4d0a0], [0xe8d6ac, 0xd6bf8c], [0xf6ecd0, 0xe6d4aa], [0xdecaa0, 0xc8ae7c]];
export const lamp = (x, y, col, lights, dark = 0.5) => {
  let l = 0;
  for (const [a, b, r, k] of lights) { const d = Math.hypot(x - a, (y - b) * 1.15) / r; d < 1 && (l += k * (1 - d) ** 1.5); }
  l = Math.min(1, l);
  return mix(mix(col, 0x0c0705, dark * (1 - l)), 0xffac58, l * 0.2);
};
export const plankV = (x, y, seed, w0 = 14) => { // 세로 판자 벽
  const k = Math.floor(x / w0), px = x - k * w0;
  let c = mix(WOOD[1 + Math.floor(hs(k, seed) * 2)], 0x2a1a0e, 0.18 + (vn(x * 0.3, y * 0.045, k + seed) - 0.5) * 0.5);
  (px + Math.floor(y / 9)) % 5 === 0 && hs(x, y >> 1, k) > 0.5 && (c = mix(c, 0x2a1a0e, 0.22));
  px === 0 && (c = 0x1c110a), px === 1 && (c = mix(c, 0xd8a46a, 0.16));
  const kn = Math.floor(hs(k, seed + 4) * 260);
  const d = Math.hypot((px - w0 / 2) * 1.4, y - kn);
  hs(k, seed + 5) > 0.4 && d < 4 && (c = mix(c, 0x1e120a, d < 2 ? 0.75 : 0.35));
  return c;
};
export const plankH = (x, y, seed, h0 = 12) => {
  const k = Math.floor(y / h0), py = y - k * h0;
  let c = mix(WOOD[1], WOOD[2], hs(k, seed) * 0.7 + (vn(x * 0.04, y * 0.35, k + seed) - 0.5) * 0.7);
  py === 0 && (c = 0x1c110a), py === 1 && (c = mix(c, 0xd8a46a, 0.2));
  return c;
};
// 방패 문장 (guildpaint.crest와 같은 문양)
function crest(P, cx, cy, s) {
  const H = 15 * s, W = 11 * s;
  for (let j = -H; j <= H; j++) for (let i = -W - 1; i <= W + 1; i++) {
    const t = (j + H) / (2 * H), hw = t < 0.5 ? W : W * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.5) ** 2));
    if (Math.abs(i) > hw) continue;
    const rim = hw - Math.abs(i) < 2 || j < -H + 2;
    P.put(cx + i, cy + j, rim ? BRASS[i < 0 ? 0 : 2] : mix(BLUE[1], BLUE[3], (i + W) / (2 * W) * 0.7 + (j + H) / (2 * H) * 0.4));
  }
  for (let k = -8 * s; k <= 8 * s; k += 0.5) for (const sg of [-1, 1]) {
    const x = cx + sg * k * 0.62, y = cy + k * 0.9;
    P.put(x, y, k > 4 * s ? BRASS[2] : 0xf0ece2), P.put(x + 1, y, k > 4 * s ? BRASS[3] : 0xa8a49c);
    Math.abs(k - 4 * s) < 0.6 && [-2, -1, 1, 2].forEach((d) => P.put(x + d * 0.9, y - sg * d * 0.6, BRASS[1]));
  }
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) Math.abs(i) + Math.abs(j) <= 2 && P.put(cx + i, cy - 9 * s + j, BRASS[i + j < 0 ? 0 : 1]);
}

// ══ 의뢰 게시판 (520 × 324) ══
export const BD = { W: 520, H: 324, sheet: { x0: 30, y0: 52, w: 92, h: 94, gx: 93, gy: 98 }, rail: { x0: 56, y: 272, gap: 84 }, lamps: [[14, 70], [506, 70]] };
export function boardKey(h) {
  const key = "gd_board";
  if (h.textures.exists(key)) return key;
  const { W, H } = BD, P = cvs(h, key, W, H), L = [[14, 78, 150, 1], [506, 78, 150, 1], [260, 120, 230, 0.75], [260, 290, 200, 0.4]];
  box(P, 0, 0, W - 1, H - 1, (x, y) => lamp(x, y, plankV(x, y, 3), L, 0.55));
  // 지붕 (너와 3줄) + 들보
  for (let j = 0; j < 22; j++) for (let x = 14 - j * 0.2; x < W - 14 + j * 0.2; x++) {
    const row = Math.floor(j / 7), off = (row % 2) * 6, seam = (Math.round(x) + off) % 12 === 0, lip = j % 7 === 6;
    P.put(x, 16 + j, lamp(x, 16 + j, mix(seam || lip ? 0x262c34 : mix(0x7a848a, 0x46505a, hs(Math.floor((x + off) / 12), row) * 0.8), 0xffffff, j % 7 === 0 ? 0.12 : 0), L, 0.4));
  }
  box(P, 8, 38, W - 9, 43, (x, y) => lamp(x, y, mix(y === 38 ? 0xb07a48 : y === 43 ? 0x1e120a : WOOD[2], 0x2a1a0e, (vn(x * 0.06, y, 2) - 0.5) * 0.4), L, 0.3));
  // 판 테두리 (굵은 각재 · 쇠 귀)
  const bx0 = 16, bx1 = W - 17, by0 = 44, by1 = 252;
  box(P, bx0, by0, bx1, by1, (x, y) => {
    const e = Math.min(x - bx0, bx1 - x, y - by0, by1 - y);
    if (e < 8) return lamp(x, y, e === 0 ? 0x1c110a : e === 1 ? 0xc08850 : e > 6 ? 0x2a1a0e : mix(WOOD[0], WOOD[2], 0.4 + (vn(x * 0.1, y * 0.1, 8) - 0.5)), L, 0.35);
    let c = plankH(x, y, 11, 17);
    e < 13 && (c = mix(c, 0x0c0705, (13 - e) / 9)); // 테두리 그늘
    // 옛 못자국과 뜯긴 종이 자국
    hs(x >> 1, y >> 1, 21) > 0.9965 && (c = 0x120b06);
    return lamp(x, y, mix(c, 0xd8b078, 0.1), L, 0.35);
  });
  for (const [cx, cy, sx, sy] of [[bx0, by0, 1, 1], [bx1, by0, -1, 1], [bx0, by1, 1, -1], [bx1, by1, -1, -1]]) for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) if (i + j < 20 && (i < 9 || j < 9)) P.put(cx + sx * i, cy + sy * j, i === 0 || j === 0 ? IRON[0] : i + j === 19 ? IRON[4] : (i === 5 && j === 5) || (i === 14 && j === 4) || (i === 4 && j === 14) ? IRON[0] : mix(IRON[2], IRON[3], hs(i, j)));
  // 뜯긴 옛 종이 조각 · 못
  for (let k = 0; k < 26; k++) {
    const x = bx0 + 18 + hs(k, 31) * (bx1 - bx0 - 36), y = by0 + 14 + hs(k, 32) * (by1 - by0 - 28), w = 3 + hs(k, 33) * 7;
    for (let j = 0; j < 4; j++) for (let i = 0; i < w - j * 1.2; i++) hs(i, j, k) > 0.2 && P.put(x + i, y + j, mix(0xd8c498, 0x6a5030, 0.35 + hs(i, j, k) * 0.25));
    P.put(x + 1, y, IRON[0]), P.put(x + 2, y + 1, IRON[4]);
  }
  // 문장 (지붕 가운데)
  crest(P, W / 2, 22, 1.1);
  // 아래 선반: 가죽 걸이 (맡은 의뢰 두루마리 꽂는 자리)
  box(P, 14, 262, W - 15, 268, (x, y) => lamp(x, y, y === 262 ? 0xd8a46a : y === 268 ? 0x1c110a : mix(WOOD[0], WOOD[2], 0.4 + (vn(x * 0.05, y, 5) - 0.5) * 0.8), L, 0.25));
  box(P, 22, 269, W - 23, 316, (x, y) => {
    const e = Math.min(x - 22, W - 23 - x, 316 - y);
    let c = mix(0x5e3620, 0x3a2012, vn(x * 0.12, y * 0.12, 12) * 0.7 + (y - 269) / 100);
    e === 3 && (x + y) % 5 < 3 && (c = 0xc09a60); // 바느질
    e === 0 && (c = 0x1c110a);
    y < 275 && (c = mix(c, 0x0c0705, 0.5));
    return lamp(x, y, c, L, 0.3);
  });
  for (const x of [22, W - 23]) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) Math.hypot(i, j) <= 3.2 && P.put(x + (x < 100 ? 10 : -10) + i, 292 + j, BRASS[i + j < -1 ? 0 : i + j < 2 ? 1 : 3]);
  P.done();
  return key;
}
// 벽 쇠등 (게시판 양옆)
export function wallLampKey(h) {
  const key = "gd_lamp";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 20, 34);
  for (let x = 4; x < 16; x++) P.put(x, 2, IRON[2]), P.put(x, 3, IRON[4]);
  for (let y = 0; y < 8; y++) P.put(10, y, IRON[1]);
  for (let j = 0; j < 5; j++) for (let i = -2 - j; i <= 2 + j; i++) P.put(10 + i, 8 + j, i < 0 ? IRON[1] : IRON[3]);
  for (let y = 13; y < 28; y++) for (let x = 4; x <= 16; x++) P.put(x, y, x === 4 || x === 16 || x === 10 || y === 20 ? IRON[3] : mix(0xfff2b0, 0xff9a30, Math.abs(x - 10) / 7 + Math.abs(y - 21) / 14));
  for (let x = 3; x <= 17; x++) P.put(x, 28, IRON[1]), P.put(x, 29, IRON[3]);
  P.put(10, 30, IRON[2]), P.put(10, 31, IRON[3]);
  P.done();
  return key;
}
// 게시판 종이 한 장: 들쭉날쭉한 가장자리 · 접힌 자국 · 말린 귀퉁이 · 못 · 그림자
export function sheetKey(h, w, hh, seed, o = {}) {
  const key = `gd_sheet_${w}x${hh}_${seed}${o.torn ? "t" : ""}`;
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, w + 4, hh + 5), [A, Bc] = PAPER[seed % 4], cr = 7 + (seed % 3) * 3, side = seed % 2;
  const edge = (t, k) => Math.round((vn(t * 0.13, k, seed) - 0.5) * 3.4 + (hs(Math.floor(t / 3), k, seed) > 0.9 ? 1.4 : 0));
  const inside = (x, y) => {
    const l = 2 + edge(y, 1), r = w - 2 + edge(y, 2), t = 2 + edge(x, 3) + (o.torn ? Math.round(vn(x * 0.3, 9, seed) * 7) : 0), b = hh - 2 + edge(x, 4);
    if (x < l || x >= r || y < t || y >= b) return !1;
    const cx = side ? w - 1 - x : x;
    return cx + (hh - 1 - y) > cr; // 말린 귀퉁이
  };
  // 그림자 먼저
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) inside(x, y) && P.put(x + 3, y + 4, 0x140c06);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) continue;
    let c = mix(A, Bc, vn(x * 0.06, y * 0.06, seed) * 0.9 + (y / hh) * 0.25);
    c = mix(c, 0x9a7a4a, 0); // 얼룩
    Math.abs(y - hh * 0.5) < 0.6 && (c = mix(c, 0x8a6a3a, 0.22)), Math.abs(y - hh * 0.5 - 1) < 0.6 && (c = mix(c, 0xffffff, 0.22));
    const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1), rim2 = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y + 2);
    rim ? (c = mix(c, 0x7a5628, 0.55)) : rim2 && (c = mix(c, 0x9a7440, 0.25));
    y < 6 && (c = mix(c, 0xffffff, 0.12));
    P.put(x, y, c);
  }
  // 말린 귀퉁이 (뒷면)
  for (let j = 0; j <= cr; j++) for (let i = 0; i <= cr - j; i++) { const x = side ? w - 2 - (cr - j) + 0 + i - 1 : 1 + (cr - j) - i + 1, y = hh - 2 - (cr - j) + 0; void y; const py = hh - 3 - j, px = side ? w - 3 - i : 2 + i; i + j >= cr - 1 && i + j <= cr && P.put(px, py, mix(Bc, 0x5a3a18, 0.45)), i + j < cr - 1 && i + j > cr * 0.35 && P.put(px, py, mix(0xfff6de, Bc, (i + j) / cr * 0.5)); void x; }
  P.done();
  return key;
}
export function nailKey(h) {
  const key = "gd_nail";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 8, 9);
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) Math.hypot(i, j) <= 3.1 && P.put(3 + i + 1, 4 + j + 1, 0x1a1008);
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) Math.hypot(i, j) <= 3 && P.put(3 + i, 4 + j, Math.hypot(i + 1, j + 1) < 1.1 ? 0xe8e4da : i + j < 0 ? IRON[1] : IRON[3]);
  P.done();
  return key;
}
// 밀랍 도장: 흘러내린 가장자리 · 눌린 별 문양
export function sealKey(h, col, r = 9) {
  const key = `gd_seal_${col.toString(16)}_${r}`;
  if (h.textures.exists(key)) return key;
  const S = r * 2 + 6, c0 = r + 2, P = cvs(h, key, S, S);
  const rad = (a) => r + Math.sin(a * 3 + col) * r * 0.1 + Math.sin(a * 7 + 1) * r * 0.06;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = Math.atan2(y - c0 - 2, x - c0 - 1), d = Math.hypot(x - c0 - 1, y - c0 - 2); d <= rad(a) && P.put(x, y, mix(col, 0x000000, 0.75)); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = x - c0, j = y - c0, a = Math.atan2(j, i), d = Math.hypot(i, j), R = rad(a);
    if (d > R) continue;
    const k = d / R, lit = (-i - j) / (R * 1.6);
    let c = mix(col, lit > 0 ? 0xffffff : 0x000000, Math.abs(lit) * (k > 0.72 ? 0.5 : 0.2));
    k > 0.66 && k < 0.76 && (c = mix(col, 0x000000, 0.45 + lit * 0.4));
    // 눌린 네 갈래 별
    const st = Math.abs(i) * Math.abs(j) < r * 0.16 && Math.abs(i) + Math.abs(j) < r * 0.62;
    k <= 0.66 && st && (c = mix(col, 0x000000, 0.42)), k <= 0.66 && !st && Math.abs(i + 1) * Math.abs(j + 1) < r * 0.16 && Math.abs(i + 1) + Math.abs(j + 1) < r * 0.62 && (c = mix(col, 0xffffff, 0.22));
    P.put(x, y, c);
  }
  P.done();
  return key;
}
// 등급 도장 (잉크로 찍은 둥근 테 · 글자는 창이 얹는다)
export function stampKey(h, col, s = 17) {
  const key = `gd_stamp_${col.toString(16)}_${s}`;
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, s, s), c = (s - 1) / 2;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const d = Math.hypot(x - c, y - c); ((d <= c && d > c - 1.5) || (d <= c - 2.6 && d > c - 3.5)) && hs(x, y, s) > 0.14 && P.put(x, y, col); }
  P.done();
  return key;
}
// 말아 묶은 두루마리 (맡은 의뢰)
export function rollKey(h, seed) {
  const key = `gd_roll_${seed % 4}`;
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 66, 22), [A, Bc] = PAPER[seed % 4];
  for (let y = 2; y < 19; y++) for (let x = 3; x < 62; x++) { const t = (y - 2) / 17, v = Math.sin(t * Math.PI); P.put(x, y, mix(mix(A, 0x6a4a20, 0.62 - v * 0.6 + t * 0.18), Bc, vn(x * 0.1, y * 0.3, seed) * 0.5)); }
  for (const [cx, sg] of [[3, -1], [62, 1]]) for (let y = 1; y < 20; y++) for (let i = -2; i <= 2; i++) { const d = Math.hypot(i / 2.4, (y - 10.5) / 9.2); d <= 1 && P.put(cx + i, y, d > 0.8 ? 0x8a6634 : d > 0.55 ? Bc : d > 0.3 ? 0xa8844a : 0x5a3c18); void sg; }
  for (let y = 1; y < 20; y++) for (let i = 0; i < 4; i++) P.put(31 + i, y, i === 0 ? 0xc84a3a : i === 3 ? 0x5a1410 : 0x9a2a20);
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) Math.hypot(i, j) <= 4.2 && P.put(33 + i, 11 + j, i + j < -2 ? 0xe06a50 : i + j < 3 ? 0xb03426 : 0x6a1a12);
  P.done();
  return key;
}
// 가죽 걸이 고리 (빈 자리)
export function loopKey(h) {
  const key = "gd_loop";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 70, 28);
  for (const x0 of [10, 50]) for (let y = 0; y < 28; y++) for (let i = 0; i < 10; i++) { const e = i === 0 || i === 9; P.put(x0 + i, y, e ? 0x2a1608 : (i === 2 || i === 7) && y % 4 < 2 ? 0xc09a60 : mix(0x7a4a2c, 0x4a2a16, Math.abs(y - 10) / 18 + i * 0.03)); }
  for (const x0 of [10, 50]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) Math.hypot(i, j) <= 2.3 && P.put(x0 + 5 + i, 4 + j, BRASS[i + j < 0 ? 0 : 2]);
  P.done();
  return key;
}

// ══ 접수대 (480 × 324) ══
export const DK = { W: 480, H: 324, clerk: [240, 156], counterY: 134, ledger: [22, 176], bell: [450, 172], stamp: [410, 188], papers: { x0: 150, y0: 166, w: 74, gap: 79 }, lamps: [[96, 14], [384, 14]], candle: [452, 118] };
export function deskWallKey(h) {
  const key = "gd_deskwall";
  if (h.textures.exists(key)) return key;
  const { W } = DK, H = DK.counterY + 6, P = cvs(h, key, W, H), L = [[96, 30, 150, 1], [384, 30, 150, 1], [240, 90, 150, 0.8]];
  box(P, 0, 0, W - 1, H - 1, (x, y) => lamp(x, y, plankV(x, y, 9, 15), L, 0.6));
  // 서류 칸장 (양옆): 칸마다 두루마리 · 책 · 봉투
  for (const [x0, x1] of [[10, 150], [330, 470]]) {
    box(P, x0 - 4, 26, x1 + 4, H - 1, (x, y) => lamp(x, y, y < 30 ? (y === 26 ? 0xd8a46a : WOOD[2]) : x < x0 ? (x === x0 - 4 ? WOOD[0] : WOOD[3]) : x > x1 ? WOOD[3] : (y - 30) % 26 < 3 ? ((y - 30) % 26 === 0 ? 0xc08850 : WOOD[2]) : (x - x0) % 28 < 3 ? ((x - x0) % 28 === 0 ? WOOD[0] : WOOD[3]) : mix(0x1a1009, 0x2e1c0e, ((y - 30) % 26) / 26), L, 0.3));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
      const bx = x0 + 4 + c * 28, by = 30 + r * 26 + 25, kind = Math.floor(hs(r, c, x0) * 4);
      if (kind === 0) for (let k = 0; k < 5; k++) { const cx = bx + 3 + (k % 3) * 7 + (k > 2 ? 3 : 0), cy = by - 4 - Math.floor(k / 3) * 6; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j); d <= 3.2 && P.put(cx + i, cy + j, lamp(cx, cy, d > 2.4 ? 0xc8a868 : d > 1.2 ? 0xf0e0b4 : 0x7a5a2a, L, 0.3)); } }
      else if (kind === 1) for (let k = 0, x = bx; k < 5 && x < bx + 22; k++) { const w = 3 + Math.floor(hs(r, c, k) * 3), hh = 13 + Math.floor(hs(k, c, r) * 7), col = [0x7a2a22, 0x2a4a6a, 0x3a5a34, 0x6a4a22, 0x4a2a4a][Math.floor(hs(k, r, c + 5) * 5)]; box(P, x, by - hh, x + w - 1, by - 1, (px, py) => lamp(px, py, px === x ? mix(col, 0xffffff, 0.25) : px === x + w - 1 ? mix(col, 0, 0.4) : py === by - hh + 3 || py === by - 4 ? BRASS[2] : col, L, 0.3)); x += w; }
      else if (kind === 2) for (let k = 0; k < 6; k++) box(P, bx + 1 + (k % 2), by - 3 - k * 2.4, bx + 20 - (k % 3), by - 2 - k * 2.4, (px, py) => lamp(px, py, k % 3 ? 0xe6d4a8 : 0xf4e8c8, L, 0.3));
      else { box(P, bx + 2, by - 13, bx + 20, by - 1, (px, py) => lamp(px, py, py === by - 13 ? 0xc08850 : (px - bx) % 9 === 2 ? WOOD[3] : WOOD[1], L, 0.3)); box(P, bx + 9, by - 8, bx + 13, by - 4, () => BRASS[1]); }
    }
  }
  // 가운데: 아치 벽감 · 문장 방패 · 명패 줄
  for (let y = 12; y < H; y++) for (let x = 166; x <= 314; x++) {
    const i = x - 240, inA = y > 70 ? Math.abs(i) <= 74 : Math.hypot(i, (y - 70) * 1.28) <= 74, inB = y > 70 ? Math.abs(i) <= 66 : Math.hypot(i, (y - 70) * 1.28) <= 66;
    if (!inA) continue;
    if (!inB) { const a = y > 70 ? Math.floor(y / 12) : Math.floor(Math.atan2(y - 70, i) * 7); P.put(x, y, lamp(x, y, mix(0xa49478, 0x5c5040, hs(a, i > 0 ? 1 : 2) * 0.6 + (y > 70 ? (y % 12 === 0 ? 0.6 : 0) : Math.abs((Math.atan2(y - 70, i) * 7) % 1) < 0.1 ? 0.6 : 0)), L, 0.35)); continue; }
    const br = Math.floor(y / 9), off = (br % 2) * 10, e = y % 9 === 0 || (x + off) % 20 === 0;
    P.put(x, y, lamp(x, y, e ? 0x2a2018 : mix(0x6e5e4a, 0x463a2c, hs(Math.floor((x + off) / 20), br, 4) * 0.8 + (vn(x * 0.4, y * 0.4, 6) - 0.5) * 0.4), L, 0.45));
  }
  crest(P, 240, 19, 0.95);
  P.done();
  return key;
}
export function deskCounterKey(h) {
  const key = "gd_deskcounter";
  if (h.textures.exists(key)) return key;
  const { W } = DK, y0 = DK.counterY, H = DK.H - y0, P = cvs(h, key, W, H), L = [[96, -60, 220, 0.7], [384, -60, 220, 0.7], [240, 50, 260, 0.85], [452, -10, 110, 0.9]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c;
    if (y < 5) c = y === 0 ? 0xe0ac70 : mix(0xb07a48, 0x7a5232, y / 5);
    else if (y < 138) {
      // 윗면: 앞으로 넓어지는 널 + 짙은 가죽 깔개
      const t = (y - 5) / 133, sx = (x - W / 2) / (0.84 + t * 0.16), k = Math.floor((sx + 600) / 54);
      c = mix(WOOD[1], WOOD[0], t * 0.45 + (vn(sx * 0.03 + k * 9, y * 0.4, k) - 0.5) * 0.5);
      Math.abs(((sx + 600) % 54) - 1) < 1 && (c = WOOD[3]);
      const mx0 = 140 - t * 8, mx1 = 386 + t * 8, my0 = 18, my1 = 130;
      if (x > mx0 && x < mx1 && y > my0 && y < my1) {
        const e = Math.min(x - mx0, mx1 - x, y - my0, my1 - y);
        c = e < 1.5 ? 0x140c10 : e > 4 && e < 6 ? BRASS[2] : mix(0x3a2a3e, 0x281c2c, vn(x * 0.25, y * 0.25, 5) * 0.8 + t * 0.2);
      }
    } else if (y < 143) c = y === 138 ? 0xe0ac70 : y === 142 ? 0x1c110a : 0x9a6a40;
    else {
      // 앞판: 조각 패널
      const px = x % 80, py = y - 143;
      c = px < 8 || px > 72 || py < 6 ? mix(WOOD[1], WOOD[2], (py + px * 0.1) / 40) : px === 8 || py === 6 ? 0x1c110a : mix(WOOD[3], WOOD[4], 0.2 + (vn(x * 0.2, y * 0.06, 7) - 0.5) * 0.5 + py / 80);
      const d = Math.abs(px - 40) + Math.abs(py - 24);
      d < 11 && (c = d > 8 ? BRASS[3] : d > 6 ? BRASS[1] : BRASS[2]);
    }
    P.put(x, y, lamp(x, y, c, L, 0.4));
  }
  P.done();
  return key;
}
// 펼친 장부 (계산대 위 · 124 × 78)
export function ledgerKey(h) {
  const key = "gd_ledger";
  if (h.textures.exists(key)) return key;
  const W = 116, H = 80, P = cvs(h, key, W, H);
  box(P, 2, 8, W - 1, H - 1, (x, y) => (y > H - 4 ? 0x2a140c : mix(0x7a3a22, 0x4a2012, (y - 8) / H)));
  for (let y = 4; y < H - 7; y++) for (let x = 5; x < W - 4; x++) {
    const i = Math.abs(x - W / 2), curve = Math.round(Math.sin((i / (W / 2)) * Math.PI) * 4), yy = y + curve - 3;
    if (yy < 3 || yy > H - 8) continue;
    let c = mix(0xf4e8c8, 0xd8c496, vn(x * 0.1, y * 0.1, 3) * 0.6 + Math.max(0, 1 - i / 12) * 0.6);
    i < 1 && (c = 0x8a6a3a);
    P.put(x, yy, c);
    y > H - 11 && P.put(x, yy + 1, 0xb89a64);
  }
  // 글줄
  for (let side = 0; side < 2; side++) for (let r = 0; r < 9; r++) { const x0 = side ? W / 2 + 9 : 12, len = 26 + hs(r, side) * 14; for (let i = 0; i < len; i++) hs(i >> 1, r, side) > 0.18 && P.put(x0 + i, 14 + r * 6 + Math.round(Math.sin(((x0 + i - W / 2) / (W / 2)) * Math.PI) * (side ? 4 : -4)) - 1, hs(i, r) > 0.5 ? 0x5a3c20 : 0x7a5a34); }
  // 책갈피 끈
  for (let y = 6; y < H; y++) P.put(W / 2 + 4 + Math.sin(y * 0.1) * 2, y, 0xb03426), P.put(W / 2 + 5 + Math.sin(y * 0.1) * 2, y, 0x7a1a14);
  for (const [x, y] of [[4, 9], [W - 4, 9], [4, H - 5], [W - 4, H - 5]]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) P.put(x + i, y + j, BRASS[i + j < 0 ? 0 : 2]);
  P.done();
  return key;
}
// 깃펜과 잉크병
export function quillKey(h) {
  const key = "gd_quill";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 34, 52);
  for (let j = 0; j < 16; j++) { const hw = j < 4 ? 4 : 7 + Math.min(3, (j - 4) * 0.8); for (let i = -hw; i <= hw; i++) P.put(11 + i, 35 + j, j < 2 ? 0xc8a050 : j < 4 ? 0x2a3448 : mix(0x3a4a66, 0x141a26, (i + hw) / (2 * hw))); }
  P.put(6, 42, 0xb0c4e0), P.put(6, 43, 0xb0c4e0), P.put(7, 41, 0xb0c4e0);
  for (let k = 0; k < 40; k++) { const x = 11 + k * 0.45 + (k * k) * 0.002, y = 37 - k * 0.9; P.put(x, y, 0xe8e0cc); if (k > 8) { const w = Math.sin(((k - 8) / 32) * Math.PI) * 6; for (let i = 1; i <= w; i++) hs(i, k) > 0.1 && (P.put(x + i, y + i * 0.5, mix(0xf8f4ea, 0x9aa0ac, i / 7)), P.put(x - i * 0.8, y - i * 0.2, mix(0xffffff, 0xb8bcc4, i / 7))); } }
  P.done();
  return key;
}
// 도장 (나무 손잡이 · 놋쇠 밑)
export function handStampKey(h) {
  const key = "gd_handstamp";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 30, 44);
  for (let j = 0; j < 12; j++) { const hw = 7 * Math.sin(Math.PI * (0.16 + (j / 12) * 0.7)); for (let i = -hw; i <= hw; i++) P.put(14 + i, 1 + j, mix(0xc07a44, 0x4a2410, (i + hw) / (2 * hw))); }
  P.put(11, 4, 0xf0c088), P.put(11, 5, 0xf0c088);
  for (let j = 0; j < 16; j++) { const hw = 3 + (j > 11 ? (j - 11) * 1.4 : 0) + (j < 3 ? 1 : 0); for (let i = -hw; i <= hw; i++) P.put(14 + i, 13 + j, mix(0xa8683a, 0x3e1e0c, (i + hw) / (2 * hw))); }
  for (let j = 0; j < 9; j++) for (let i = -11; i <= 11; i++) P.put(14 + i, 29 + j, j === 0 ? BRASS[0] : j === 8 ? BRASS[4] : mix(BRASS[1], BRASS[3], (i + 11) / 22));
  for (let j = 0; j < 3; j++) for (let i = -10; i <= 10; i++) P.put(14 + i, 38 + j, j === 2 ? 0x5a120c : 0xa02a1c);
  P.done();
  return key;
}
// 초 (촛대 · 불꽃은 창이 얹는다)
export function candleKey(h) {
  const key = "gd_candle";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 20, 44);
  for (let y = 10; y < 34; y++) for (let x = 7; x < 13; x++) P.put(x, y, mix(0xfff4d8, 0xc0a878, (x - 7) / 6 + (y < 13 ? -0.2 : 0)));
  for (let k = 0; k < 8; k++) P.put(6, 14 + k, 0xf0e2bc), k < 5 && P.put(13, 12 + k, 0xc8b080);
  for (let x = 2; x < 18; x++) P.put(x, 34, BRASS[0]), P.put(x, 35, BRASS[1]), P.put(x, 36, BRASS[3]);
  for (let y = 37; y < 42; y++) for (let x = 8; x < 12; x++) P.put(x, y, x < 10 ? BRASS[1] : BRASS[3]);
  for (let x = 4; x < 16; x++) P.put(x, 42, BRASS[1]), P.put(x, 43, BRASS[3]);
  P.put(10, 8, 0x2a1a10), P.put(10, 9, 0x2a1a10);
  P.done();
  return key;
}
// 명패 (등급 쇠패): 못 구멍 · 사슬 · 결
export function plateKey(h, col, rank, s = 1) {
  const key = `gd_plate_${rank}_${s}`;
  if (h.textures.exists(key)) return key;
  const W = 34 * s, H = 44 * s, P = cvs(h, key, W, H), cut = 6 * s;
  for (let y = 8 * s; y < H; y++) for (let x = 0; x < W; x++) {
    const ex = Math.min(x, W - 1 - x), ey = Math.min(y - 8 * s, H - 1 - y);
    if (ex + ey < cut) continue;
    const e = Math.min(ex, ey, (ex + ey - cut) * 0.7), lit = (W - x + H - y) / (W + H);
    let c = mix(col, lit > 0.5 ? 0xffffff : 0x000000, Math.abs(lit - 0.5) * 0.7 + (vn(x * 0.3, y * (rank === 0 ? 0.06 : 0.3), 4) - 0.5) * 0.22);
    e < 1 ? (c = mix(col, 0x000000, 0.6)) : e < 2 * s ? (c = mix(col, 0xffffff, lit > 0.5 ? 0.45 : 0.05)) : e < 3 * s && (c = mix(col, 0x000000, 0.35));
    P.put(x, y, c);
  }
  const cx = (W - 1) / 2;
  for (let j = -3 * s; j <= 3 * s; j++) for (let i = -3 * s; i <= 3 * s; i++) { const d = Math.hypot(i, j); d <= 2.6 * s && P.put(cx + i, 13 * s + j, d > 1.6 * s ? mix(col, 0x000000, 0.5) : 0x120c08); }
  for (let y = 0; y < 13 * s; y++) (y % 4 < 2) ? (P.put(cx - 1, y, IRON[0]), P.put(cx + 1, y, IRON[2])) : P.put(cx, y, IRON[1]);
  rank === 6 && [[cx, H - 8 * s]].forEach(([gx, gy]) => { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) Math.abs(i) + Math.abs(j) <= 3 && P.put(gx + i, gy + j, i + j < -1 ? 0xffb0c0 : i + j < 2 ? 0xd03050 : 0x6a1024); });
  P.done();
  return key;
}
// 펼친 장부 크게 (430 × 270): 두 쪽
export const LG = { W: 432, H: 276 };
export function bookKey(h) {
  const key = "gd_book";
  if (h.textures.exists(key)) return key;
  const { W, H } = LG, P = cvs(h, key, W, H), mid = W / 2;
  // 가죽 표지
  box(P, 0, 6, W - 1, H - 1, (x, y) => { const e = Math.min(x, W - 1 - x, y - 6, H - 1 - y); return e === 0 ? 0x160a06 : e === 5 ? BRASS[3] : mix(0x6e3420, 0x3e1a0e, vn(x * 0.15, y * 0.15, 2) * 0.7 + y / H * 0.4); });
  // 속지 겹
  for (let k = 5; k >= 0; k--) box(P, 10 - k, 8 + (5 - k), W - 11 + k, H - 12 + k, () => (k % 2 ? 0xb89a64 : 0xd8c290));
  for (let y = 4; y < H - 12; y++) for (let x = 11; x < W - 11; x++) {
    const i = Math.abs(x - mid), t = i / (mid - 11), curve = Math.round(Math.sin(t * Math.PI) * 4), yy = y + 5 - curve;
    if (yy < 3 || yy > H - 10) continue;
    let c = mix(0xf2e4c0, 0xdcc898, vn(x * 0.035, y * 0.035, 3) * 0.9);
    c = mix(c, 0x7a5a30, Math.max(0, 1 - i / 26) * 0.45 + Math.max(0, t - 0.94) * 2);
    i < 1.5 && (c = 0x6a4a24);
    P.put(x, yy, c);
  }
  for (const [x, y, sx, sy] of [[0, 6, 1, 1], [W - 1, 6, -1, 1], [0, H - 1, 1, -1], [W - 1, H - 1, -1, -1]]) for (let j = 0; j < 22; j++) for (let i = 0; i < 22; i++) if (i + j < 22) P.put(x + sx * i, y + sy * j, i + j > 19 ? BRASS[4] : i < 2 || j < 2 ? BRASS[0] : Math.hypot(i - 7, j - 7) < 2.4 ? BRASS[0] : mix(BRASS[1], BRASS[3], (i + j) / 22));
  for (let y = 10; y < H + 0; y++) for (let k = 0; k < 4; k++) P.put(mid + 8 + k + Math.sin(y * 0.04) * 2, y, k === 0 ? 0xd05a48 : k === 3 ? 0x6a1610 : 0xa83024);
  P.done();
  return key;
}

// ══ 감정대 (268 × 228 · 판매소와 같은 크기) ══
export const AP = { W: 268, H: 228, man: [134, 122], counterY: 104, slots: { x0: 49, y0: 130, gx: 85, gy: 53, cols: 3 }, lantern: [134, 2] };
export function appraiseWallKey(h) {
  const key = "gd_apwall";
  if (h.textures.exists(key)) return key;
  const W = AP.W, H = AP.counterY + 8, P = cvs(h, key, W, H), L = [[134, 18, 110, 1], [30, 60, 70, 0.35], [238, 60, 70, 0.35]];
  box(P, 0, 0, W - 1, H - 1, (x, y) => lamp(x, y, plankV(x, y, 31, 13), L, 0.6));
  const shelf = (x0, x1, y) => { box(P, x0, y, x1, y + 3, (x, yy) => lamp(x, yy, yy === y ? 0xd8a46a : yy === y + 3 ? 0x1c110a : WOOD[1], L, 0.3)); for (const bx of [x0 + 5, x1 - 5]) for (let j = 0; j < 8; j++) P.put(bx, y + 4 + j, IRON[2]), P.put(bx + (bx < 134 ? 1 : -1) * (8 - j) * 0.6, y + 4 + j, IRON[3]); };
  const lit = (x, y, c) => P.put(x, y, lamp(x, y, c, L, 0.25));
  // 표본 병: 유리 · 액 · 떠 있는 것
  const specimen = (x, y, w, hh, liq, thing) => {
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const e = i === 0 || i === w - 1, t = i / w; lit(x + i, y - j, j > hh - 4 ? (j > hh - 2 ? 0x8a5a30 : 0x6a4020) : j < hh - 6 ? mix(liq, e ? 0xffffff : 0x000000, e ? 0.35 : t * 0.35) : mix(0xb8ccd4, 0x4a5a62, t * 0.7)); }
    for (let j = 2; j < hh - 6; j++) lit(x + 2, y - j, mix(liq, 0xffffff, 0.6));
    thing && thing(x + w / 2, y - hh * 0.4);
  };
  const skull = (cx, cy, s = 1) => { for (let j = -4 * s; j <= 4 * s; j++) for (let i = -4 * s; i <= 4 * s; i++) Math.hypot(i, j * 1.1) <= 4 * s && lit(cx + i, cy + j, mix(0xf0e6cc, 0x9a8660, (i + j + 6) / 14)); for (const d of [-2, 1]) box(P, cx + d * s, cy, cx + d * s + s, cy + s, () => 0x1c140c); box(P, cx - 2 * s, cy + 4 * s, cx + 2 * s, cy + 5 * s, (x) => ((x | 0) % 2 ? 0x2a2014 : 0xd8ccaa)); };
  const eye = (cx, cy) => { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j); d <= 3.2 && lit(cx + i, cy + j, d < 1 ? 0x100a08 : d < 2 ? 0xd88a20 : 0xf0ead8); } };
  const bone = (cx, cy) => { for (let k = -5; k <= 5; k++) lit(cx + k * 0.5, cy - k * 0.8, 0xf0e6cc), lit(cx + k * 0.5 + 1, cy - k * 0.8, 0xb8a888); };
  shelf(6, 96, 40), shelf(172, 262, 40), shelf(6, 96, 80), shelf(172, 262, 80);
  specimen(12, 39, 14, 24, 0x5a9a6a, eye), specimen(30, 39, 12, 18, 0x9a7a3a, bone), specimen(46, 39, 16, 28, 0x4a6a9a, (x, y) => skull(x, y)), specimen(68, 39, 12, 20, 0x8a3a4a, eye);
  skull(88, 33, 1), specimen(178, 39, 16, 26, 0x7a5a9a, bone), specimen(198, 39, 12, 20, 0x3a8a8a, eye), skull(222, 32, 1.2), specimen(236, 39, 14, 24, 0xa87a2a, eye);
  // 아래 줄: 책 · 뿔 · 상자 · 저울추
  for (let k = 0, x = 12; k < 8; k++) { const w = 4 + (k % 3), hh = 16 + hs(k, 2) * 9, c = [0x6a2a22, 0x2a4a5a, 0x4a5a2a, 0x5a3a6a][k % 4]; box(P, x, 79 - hh, x + w - 1, 79, (px, py) => lamp(px, py, px === x ? mix(c, 0xffffff, 0.3) : px === x + w - 1 ? mix(c, 0, 0.45) : Math.abs(py - 79 + hh - 4) < 1 ? BRASS[1] : c, L, 0.25)); x += w; }
  for (const [hx, sg] of [[66, 1], [86, -1]]) for (let k = 0; k < 22; k++) { const a = k / 22, w = 4 * (1 - a); for (let i = -w; i <= w; i++) lit(hx + sg * Math.sin(a * 2) * 8 + i, 79 - k * 0.9, mix(0xe0d0a8, 0x5a4628, (i + w) / (2 * w + 0.1) * 0.8 + (k % 4 === 0 ? 0.2 : 0))); }
  box(P, 178, 62, 206, 79, (x, y) => lamp(x, y, x === 178 || y === 62 ? 0xc08850 : x === 206 || y === 79 ? 0x1c110a : (y - 62) % 9 === 8 ? WOOD[3] : WOOD[1], L, 0.25)); for (const y of [66, 75]) box(P, 190, y, 194, y + 1, () => BRASS[1]);
  for (let k = 0; k < 4; k++) { const x = 216 + k * 11, s = 8 - k; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) lit(x + i, 79 - j, mix(BRASS[1], BRASS[3], i / s)); box(P, x + s / 2 - 1, 79 - s - 2, x + s / 2, 79 - s, () => BRASS[0]); }
  // 걸어 둔 가죽과 깃 (가운데 위 양쪽)
  for (const [cx, c] of [[112, 0x8a6a44], [158, 0x5a4a6a]]) { for (let j = 0; j < 5; j++) P.put(cx, j, 0x6a5a40); for (let j = 0; j < 40; j++) { const w = 9 + Math.sin(j * 0.35) * 2 - j * 0.1; for (let i = -w; i <= w; i++) hs(i, j, cx) > 0.03 && lit(cx + i, 5 + j, mix(c, hs(Math.round(i) >> 1, j >> 1) > 0.5 ? 0xffffff : 0x000000, 0.08 + Math.abs(i / w) * 0.25)); } }
  for (let j = 0; j < 6; j++) P.put(AP.lantern[0], j, IRON[3]);
  P.done();
  return key;
}
export function appraiseCounterKey(h) {
  const key = "gd_apcounter";
  if (h.textures.exists(key)) return key;
  const W = AP.W, y0 = AP.counterY, H = AP.H - y0, P = cvs(h, key, W, H), L = [[134, -70, 230, 0.8], [134, 60, 180, 0.8]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c;
    if (y < 4) c = y === 0 ? 0xe0ac70 : mix(0xb07a48, 0x7a5232, y / 4);
    else if (y < 114) {
      const e = Math.min(x - 8, W - 9 - x, y - 8, 110 - y);
      if (e >= 0) c = e === 0 ? 0x140a10 : e === 2 ? BRASS[2] : mix(0x5a2238, 0x3a1424, vn(x * 0.3, y * 0.3, 3) * 0.7 + (y / 110) * 0.35);
      else c = mix(WOOD[1], WOOD[0], y / 114 * 0.6 + (vn(x * 0.05, y * 0.4, 6) - 0.5) * 0.5);
    } else if (y < 118) c = y === 114 ? 0xe0ac70 : 0x9a6a40;
    else c = mix(WOOD[3], WOOD[4], (y - 118) / 10);
    P.put(x, y, lamp(x, y, c, L, 0.35));
  }
  P.done();
  return key;
}
// 납품 쟁반 (놋쇠 테 나무 접시)
export function trayKey(h) {
  const key = "gd_tray";
  if (h.textures.exists(key)) return key;
  const W = 82, H = 50, P = cvs(h, key, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ex = Math.min(x, W - 1 - x), ey = Math.min(y, H - 1 - y);
    if (ex + ey < 5) continue;
    const e = Math.min(ex, ey, ex + ey - 5);
    P.put(x, y, e === 0 ? 0x1a0e08 : e === 1 ? BRASS[y < H / 2 ? 0 : 2] : e === 2 ? BRASS[y < H / 2 ? 1 : 3] : e < 5 ? mix(0x8a5a32, 0x4a2a14, y / H) : mix(0x3e2414, 0x2a160c, vn(x * 0.1, y * 0.5, 4) * 0.8 + (e < 7 ? 0.5 : 0)));
  }
  P.done();
  return key;
}
// 큰 확대경 (감정사 손 · 장식)
export function lensKey(h) {
  const key = "gd_lens";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 30, 40);
  for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const d = Math.hypot(i, j); d <= 11.4 && P.put(14 + i, 13 + j, d > 9 ? BRASS[i + j < -4 ? 0 : i + j < 5 ? 1 : 3] : mix(0xd8f0f8, 0x6a94a8, (i + j + 14) / 30 + (Math.abs(i + j + 6) < 2 ? -0.5 : 0))); }
  for (let k = 0; k < 16; k++) for (let q = 0; q < 4; q++) P.put(17 + k * 0.45 + q, 24 + k, k < 3 ? BRASS[q < 2 ? 1 : 3] : mix(0x9a5a30, 0x3a1c0c, q / 4));
  P.done();
  return key;
}

// ══ 장면 둘레 장식틀: 짙은 호두나무 + 금 선 + 조각 매듭 + 모서리 놋쇠 별 (가운데는 빈다) ══
export const FRM = 9;
export function ornateKey(h, w, hh) {
  const key = `gd_ornate_${w}x${hh}`;
  if (h.textures.exists(key)) return key;
  const W = w + FRM * 2, H = hh + FRM * 2, P = cvs(h, key, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ex = Math.min(x, W - 1 - x), ey = Math.min(y, H - 1 - y), e = Math.min(ex, ey);
    if (e >= FRM) continue;
    const top = ey <= ex, t = top ? x : y, lit = top ? (y < H / 2 ? 1 : -1) : x < W / 2 ? 1 : -1;
    let c = mix(0x5a3820, 0x2e1a0e, vn(x * 0.08, y * 0.08, 3) * 0.8 + (lit < 0 ? 0.25 : 0));
    e === 0 ? (c = 0x0c0604) : e === 1 ? (c = BRASS[lit > 0 ? 0 : 2]) : e === 2 ? (c = BRASS[lit > 0 ? 2 : 3]) : e === FRM - 1 ? (c = 0x0a0503) : e === FRM - 2 && (c = BRASS[lit > 0 ? 3 : 1]);
    if (e > 2 && e < FRM - 2) { const k = Math.sin(t * 0.42) * 1.5 + 4.5, k2 = -Math.sin(t * 0.42) * 1.5 + 4.5; Math.abs(e - k) < 0.7 && (c = mix(c, 0xd89a58, 0.5)), Math.abs(e - k2) < 0.6 && (c = mix(c, 0xb87840, 0.35)); }
    P.put(x, y, c);
  }
  // 변 가운데 장식 · 모서리 별판
  const boss = (cx, cy, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d > r + 0.3) continue; const star = Math.abs(i) * Math.abs(j) < r * 0.5 && d < r * 0.72; P.put(cx + i, cy + j, d > r - 0.9 ? 0x1a0e04 : d > r - 2.2 ? BRASS[i + j < 0 ? 0 : 2] : star ? BRASS[i + j < 0 ? 0 : 1] : mix(0x2c4468, 0x16243c, (i + j + r) / (2 * r))); } };
  for (const x of [8, W - 9]) for (const y of [8, H - 9]) boss(x, y, 8);
  for (const [x, y] of [[W >> 1, 4], [W >> 1, H - 5]]) boss(x, y, 4);
  P.done();
  return key;
}
// 장면 가장자리 어둠 (부드러운 비네트)
export function vigKey(h, w, hh) {
  const key = `gd_vig_${w}x${hh}`;
  if (h.textures.exists(key)) return key;
  const cv = h.textures.createCanvas(key, w, hh), c = cv.getContext(), g = c.createRadialGradient(w / 2, hh * 0.46, hh * 0.34, w / 2, hh * 0.5, w * 0.62);
  g.addColorStop(0, "rgba(8,4,2,0)"), g.addColorStop(1, "rgba(8,4,2,0.6)");
  (c.fillStyle = g), c.fillRect(0, 0, w, hh), cv.refresh();
  return key;
}
// 늘어진 벨벳 휘장 (장면 양옆): 주름 · 금술
export function drapeKey(h, hh, flip, col = 0x34507a) {
  const key = `gd_drape_${hh}_${flip ? 1 : 0}_${col}`;
  if (h.textures.exists(key)) return key;
  const W = 46, P = cvs(h, key, W, hh + 8);
  for (let y = 0; y < hh; y++) {
    const t = y / hh, w = t < 0.62 ? 44 - Math.sin((t / 0.62) * Math.PI / 2) * 26 : 18 + (t - 0.62) * 12;
    for (let x = 0; x < w; x++) {
      const f = Math.sin((x / w) * 17 + t * 1.6) * 0.5 + Math.sin((x / w) * 7) * 0.25, v = f - t * 0.1 - (x / w) * 0.2;
      let c = mix(col, v > 0 ? 0xffffff : 0x000000, v > 0 ? v * 0.28 : -v * 0.75);
      x > w - 3 && (c = BRASS[y % 4 < 2 ? 1 : 2]);
      P.put(flip ? W - 1 - x : x, y, c);
    }
  }
  // 묶은 끈
  const ty = Math.round(hh * 0.62);
  for (let x = 0; x < 20; x++) for (let j = -3; j <= 3; j++) P.put(flip ? W - 1 - x : x, ty + j, BRASS[j < -1 ? 0 : j < 2 ? ((x + j) % 4 < 2 ? 1 : 2) : 3]);
  for (let j = 0; j < 18; j++) for (let i = -2; i <= 2; i++) (j < 4 || (i + j) % 2) && P.put(flip ? W - 18 + i : 17 + i, ty + 3 + j, BRASS[j < 4 ? 0 : i < 0 ? 1 : 2]);
  for (let x = 0; x < 22; x++) for (let j = 0; j < 5; j++) (x + j) % 2 && P.put(flip ? W - 1 - x : x, hh + j, BRASS[1 + (j > 2 ? 1 : 0)]);
  P.done();
  return key;
}
