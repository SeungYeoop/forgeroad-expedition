// 모험가 길드 그림 2판 (2026-11-30 초고퀄): 거점 바깥 건물 · 걸어 다니는 홀 실내 · 홀 전경
//   hubpaint.js의 팔레트와 붓 질감을 그대로 쓴다. 바깥 빛은 왼쪽 위, 안은 창빛(차가움) + 촛불 · 화덕(따뜻함)
import * as G3 from "./bg3d.js";
import { mix, sh, hash, vn } from "./bgart.js";
import { art, PAL, T5, tx, TT, barrelB, crateB } from "./hubpaint.js";
import { fieldstone, log, CLOTH } from "./hubpaint2.js";

const DARK = PAL.bark.map((c) => sh(c, -0.22));
const OAK = [0xb88a58, 0x946a40, 0x724e2e, 0x50351f, 0x302012];
const IRON = [0x9a968c, 0x76726a, 0x58544e, 0x3e3a36, 0x26241f];
const PLASTER = [0xf4e8cc, 0xe0cfac, 0xc4b08c, 0xa08c6c, 0x70604a];
const SLATE = [0x93a0a8, 0x727f89, 0x566270, 0x3e4853, 0x272e38];
const GOLD = [0xffe890, 0xe0b44c, 0xae822e, 0x74521c, 0x48320f];
const BLUE = [0x86a6ca, 0x5c7fa6, 0x406088, 0x2c4464, 0x1a2a40];
const RED = [0xd86a50, 0xb0442e, 0x8a2c20, 0x601c18, 0x3c1010];
const GREEN = [0x8aa868, 0x64864a, 0x486434, 0x324626, 0x1e2c18];
const LIME = [0xc4bca8, 0xa29a88, 0x7e7768, 0x5a5449, 0x38342e];
const rect = (B, x0, y0, x1, y1, f) => { for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) B.put(x, y, f(x, y)); };
const beam = (B, x0, y0, x1, y1, w = 3, pal = DARK) => {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)), hz = Math.abs(x1 - x0) > Math.abs(y1 - y0);
  for (let k = 0; k <= n; k++) for (let q = 0; q < w; q++) {
    const x = Math.round(x0 + ((x1 - x0) * k) / n + (hz ? 0 : q)), y = Math.round(y0 + ((y1 - y0) * k) / n + (hz ? q : 0));
    B.put(x, y, T5(pal, (q === 0 ? 0.5 : q === w - 1 ? -0.7 : 0) + tx(x, y, 0.3, 8)));
  }
  // 나무못
  w >= 4 && n > 20 && [0.08, 0.92].forEach((t) => B.put(x0 + (x1 - x0) * t + 1, y0 + (y1 - y0) * t + 1, DARK[0]));
};
function roof(B, cx, yTop, yEave, hw0, hw1, seed = 1, pal = SLATE, o = {}) {
  for (let y = yTop; y <= yEave; y++) {
    const t = (y - yTop) / (yEave - yTop), hw = hw0 + (hw1 - hw0) * Math.pow(t, o.curve ?? 0.92);
    for (let x = Math.round(cx - hw); x <= cx + hw; x++) {
      const row = Math.floor((y - yTop) / 5), ry = (y - yTop) % 5, w = 8, off = (row % 2) * 4 + Math.floor(hash(row, seed) * 3), X = x + off + 4000, seam = X % w === 0, id = Math.floor(X / w);
      const u = (x - cx) / Math.max(1, hw), st = hash(id, row, seed);
      // 돌기와: 아래 가장자리가 둥글고 위는 그늘
      const round = ry === 4 && (X % w === 1 || X % w === 7);
      let v = 0.32 - u * 0.5 + t * 0.1 + (st - 0.5) * 0.5 + (ry === 0 ? -0.35 : ry === 3 ? 0.18 : 0) + (seam ? -0.5 : 0) + (ry === 4 ? -0.7 : 0) + tx(x, y, 0.28, seed);
      round && (v = -0.95);
      hash(id, row, seed + 7) > 0.965 && (v -= 0.6); // 깨진 기와
      let c = T5(pal, v);
      // 이끼
      vn(x * 0.07, y * 0.09, seed + 20) > 0.68 && hash(x >> 1, y >> 1, 9) > 0.45 && (c = mix(c, GREEN[v > 0 ? 1 : 3], 0.6));
      B.put(x, y, c);
    }
  }
}
// 문장 방패: 파란 바탕에 금 테, 교차한 칼과 별 (이 길드만의 문양)
export function crest(B, cx, cy, s = 1) {
  const H = 15 * s, W = 11 * s;
  for (let j = -H; j <= H; j++) for (let i = -W - 1; i <= W + 1; i++) {
    const t = (j + H) / (2 * H), hw = t < 0.5 ? W : W * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.5) ** 2));
    if (Math.abs(i) > hw) continue;
    const e = hw - Math.abs(i);
    B.put(cx + i, cy + j, e < 1 || j < -H + 1 ? T5(GOLD, i < 0 ? 0.8 : -0.3) : e < 2.4 || j < -H + 3 ? T5(GOLD, i < 0 ? -0.1 : -0.7) : T5(BLUE, 0.45 - i / (16 * s) - j / (34 * s) + ((i > 0) !== (j > -2 * s) ? 0.12 : -0.1)));
  }
  for (let k = -8 * s; k <= 8 * s; k += 0.6) for (const sg of [-1, 1]) {
    const x = cx + sg * k * 0.62, y = cy + k * 0.9;
    B.put(x, y, k > 4 * s ? GOLD[2] : 0xf0ece2), B.put(x + 1, y, k > 4 * s ? GOLD[3] : 0xa8a49c);
    Math.abs(k - 4 * s) < 0.7 && [-2, -1, 1, 2].forEach((d) => B.put(x + d * 0.9, y - sg * d * 0.6, GOLD[1]));
  }
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) Math.abs(i) + Math.abs(j) <= 2 && B.put(cx + i, cy - 9 * s + j, i + j < 0 ? GOLD[0] : GOLD[1]);
}
// 긴 깃발 (금테 · 별 · 주름 · 술)
export function bannerV(B, x, y, w, h, pal = BLUE, sh0 = 0) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const cut = h - 7 + Math.abs(i - (w - 1) / 2) * 1.1;
    if (j > cut) continue;
    const fold = Math.sin(i * 0.75 + j * 0.07 + sh0) * 0.4;
    let c = T5(pal, 0.3 - (i / w) * 0.45 + fold - (j < 5 ? 0.5 : 0) - j / h * 0.15);
    (i === 1 || i === w - 2 || Math.abs(j - cut) < 1.6) && (c = T5(GOLD, 0.2 + fold));
    B.put(x + i, y + j, c);
  }
  for (let i = -3; i < w + 3; i++) B.put(x + i, y - 1, T5(DARK, 0.7 - i / w)), B.put(x + i, y, T5(DARK, -0.6));
  for (const i of [-4, w + 2]) for (let j = -2; j <= 1; j++) for (let q = 0; q < 2; q++) B.put(x + i + q, y + j, GOLD[j < 0 ? 0 : 2]);
  const cx = x + (w - 1) / 2, cy = y + h * 0.42, r = Math.max(3, w * 0.26);
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) Math.abs(i) * Math.abs(j) < r * 0.5 && Math.abs(i) + Math.abs(j) <= r && B.put(cx + i, cy + j, T5(GOLD, 0.4 - (i + j) / r / 1.6));
}
// 빛 드는 격자창 (다이아 격자 · 문설주 · 돌 창틀)
function diaWin(B, L, x, y, w, h, o = {}) {
  const arch = o.arch ?? 1, r = w / 2;
  for (let j = -3; j <= h + 3; j++) for (let i = -3; i < w + 3; i++) {
    const out = arch && j < r && Math.hypot(i - r + 0.5, j - r) > r + 3;
    if (out) continue;
    const inn = i >= 0 && i < w && j >= 0 && j <= h && !(arch && j < r && Math.hypot(i - r + 0.5, j - r) > r);
    if (!inn) { B.put(x + i, y + j, T5(o.frame ?? LIME, (i < 0 ? 0.6 : i >= w ? -0.4 : j < 0 ? 0.5 : -0.2) + ((i + j * 3) % 9 === 0 ? -0.5 : 0))); continue; }
    const lat = (i + j) % 6 === 0 || (i - j + 600) % 6 === 0 || Math.abs(i - r + 0.5) < 0.6;
    const pane = hash(Math.floor((i + j) / 6), Math.floor((i - j + 600) / 6), x);
    B.put(x + i, y + j, lat ? 0x3a2a1c : mix(o.col ?? 0xffc860, pane > 0.6 ? 0xfff4d0 : 0xd8822a, Math.abs(pane - 0.5) * 0.7 + (j / h) * 0.15));
  }
  L.push([x + r, y + h / 2, Math.max(w, h) * 0.42, o.col ?? 0xffc060]);
}
function ivy(B, x0, y0, x1, y1, n, seed) {
  for (let k = 0; k < n; k++) {
    const t = hash(k, seed), x = x0 + (x1 - x0) * hash(k, seed + 1) ** 1.4, y = y1 - (y1 - y0) * t * (1 - hash(k, seed + 2) * 0.35);
    const v = 0.5 - hash(k, seed + 3) * 1.2;
    B.put(x, y, T5(GREEN, v)), B.put(x + 1, y, T5(GREEN, v - 0.2)), B.put(x - 1, y + 1, T5(GREEN, v - 0.4)), B.put(x, y - 1, T5(GREEN, v + 0.3));
  }
}

// ══ 거점 바깥 건물 (404 × 244) ══
//   왼쪽 종탑(돌 · 종 칸 · 뾰족 지붕 · 깃대) · 막돌 1층 + 아치 쌍문 + 돌계단 · 발코니 · 목골 2층 · 큰 박공(장미창 · 문장) · 오른쪽 날개채와 바깥 계단 · 지붕창 · 굴뚝 · 담쟁이 · 마당 의뢰판 · 무기 걸이 · 짚 인형
export const GH_W = 404, GH_H = 244;
export const GH_PT = { chimney: [300, 46], bell: [51, 82], flags: [[51, 6], [206, 12]], torch: [[166, 192], [248, 192]] };
export const guildHouse = () => art(GH_W, GH_H, (B, L) => {
  const g = GH_H - 1, X0 = 84, X1 = 330, F1 = g - 6, F2 = g - 70, TOP = g - 120, cx = 207;
  // ── 오른쪽 날개채 (낮은 돌집 · 짙은 지붕 · 바깥 계단) ──
  {
    const wx0 = 318, wx1 = 396, wt = g - 62;
    fieldstone(B, wx0, wt, wx1, g, 81, () => !0, (x, y) => (y < wt + 8 ? -0.6 : 0));
    for (let y = wt + 2, k = 0; y < g - 6; y += 9, k++) rect(B, wx1 - (k % 2 ? 11 : 7), y, wx1 + 2, y + 7, (x, yy) => T5(LIME, yy === y ? 0.7 : yy === y + 7 ? -0.9 : 0 + tx(x, yy, 0.35, 3)));
    roof(B, 360, wt - 40, wt + 2, 30, 48, 15);
    rect(B, 328, wt - 43, 392, wt - 40, (x, y) => T5(SLATE, y === wt - 43 ? 0.8 : (x >> 3) % 2 ? 0 : -0.5));
    rect(B, 311, wt + 3, 402, wt + 5, (x, y) => T5(DARK, y === wt + 3 ? 0.1 : -0.8));
    // 지붕창
    rect(B, 354, wt - 26, 372, wt - 8, (x, y) => TT(PLASTER, 0.1 - (x - 354) / 30, x, y, 0.35, 5));
    for (let j = 0; j < 11; j++) for (let x = 363 - 14 + (10 - j) * 0; x <= 377; x++) { const hw = 3 + j * 1.1; Math.abs(x - 363) <= hw && B.put(x, wt - 37 + j, T5(SLATE, 0.3 - (x - 363) / 16 + ((x + j) % 5 === 0 ? -0.5 : 0))); }
    diaWin(B, L, 358, wt - 23, 10, 12, { arch: 0, frame: DARK });
    diaWin(B, L, 350, wt + 18, 14, 18, {}), diaWin(B, L, 374, wt + 18, 14, 18, {});
    ivy(B, 384, wt - 6, 398, g, 200, 70);
  }
  // ── 종탑 ──
  {
    const tx0 = 26, tx1 = 76, bx = 51, bt = 74;
    fieldstone(B, tx0, bt + 42, tx1, g, 51, () => !0, (x) => ((x - bx) / 25) * -0.5);
    // 배흘림 밑단 · 허리띠 돌
    for (const [y0, ex] of [[g - 16, 4], [bt + 78, 2], [bt + 37, 4]]) rect(B, tx0 - ex, y0, tx1 + ex, y0 + 5, (x, y) => T5(LIME, y === y0 ? 0.85 : y === y0 + 5 ? -0.9 : 0.2 - (x - tx0) / 70 + ((x + 3) % 13 === 0 ? -0.6 : 0)));
    for (let y = bt + 44, k = 0; y < g - 18; y += 9, k++) for (const [ex, d] of [[tx0, 1], [tx1, -1]]) { const w = k % 2 ? 10 : 6; rect(B, d > 0 ? ex - 2 : ex - w, y, d > 0 ? ex + w : ex + 2, y + 7, (x, yy) => T5(LIME, (yy === y ? 0.75 : yy === y + 7 ? -0.9 : 0.25) - (d < 0 ? 0.35 : 0) + tx(x, yy, 0.35, 3))); }
    // 종 칸: 아치 두 개
    rect(B, tx0 + 1, bt + 4, tx1 - 1, bt + 36, (x, y) => TT(PLASTER, -0.1 - (x - tx0) / 60, x, y, 0.4, 3));
    for (let y = bt + 8; y <= bt + 36; y++) for (let x = tx0 + 7; x <= tx1 - 7; x++) { const i = x - bx, ok = y > bt + 24 ? Math.abs(i) <= 17 : Math.hypot(i, (y - bt - 24) * 1.05) <= 17; ok && B.put(x, y, mix(0x1a140e, 0x3e3226, (y - bt) / 44 + (i < 0 ? 0.1 : 0))); }
    for (const px of [tx0, tx0 + 4, tx1 - 7, tx1 - 3]) beam(B, px, bt + 2, px, bt + 36, 4);
    beam(B, tx0 - 2, bt + 2, tx1 + 2, bt + 2, 4);
    for (let i = -16; i <= 16; i++) B.put(bx + i, bt + 10, DARK[1]), B.put(bx + i, bt + 11, DARK[3]);
    for (let y = bt + 33; y <= bt + 37; y++) for (let x = tx0 + 5; x <= tx1 - 5; x++) (y === bt + 33 || y === bt + 37 || (x - tx0) % 6 < 2) && B.put(x, y, T5(DARK, y === bt + 33 ? 0.7 : -0.1));
    // 지붕 (오목한 첨탑) + 처마 들보 끝
    roof(B, bx, 16, bt + 1, 1, 36, 5, SLATE, { curve: 1.35 });
    rect(B, bx - 36, bt + 2, bx + 36, bt + 3, () => SLATE[4]);
    for (let k = -32; k <= 32; k += 8) rect(B, bx + k, bt + 4, bx + k + 3, bt + 6, (x, y) => T5(DARK, y === bt + 4 ? 0.3 : -0.6));
    for (let j = 0; j < 16; j++) B.put(bx, 16 - j, IRON[1]), B.put(bx + 1, 16 - j, IRON[3]);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) Math.hypot(i, j) <= 2.3 && B.put(bx + i, 13 + j, GOLD[i + j < 0 ? 0 : 2]);
    diaWin(B, L, bx - 5, bt + 52, 10, 18, {}), diaWin(B, L, bx - 5, g - 58, 10, 16, {});
    // 길고 붉은 현수막
    ivy(B, tx0 - 4, g - 108, tx0 + 26, g, 460, 11);
  }
  fieldstone(B, 72, F2 - 4, 90, g, 57, () => !0, () => -0.45);
  // ── 본채 1층 (막돌 + 다듬돌 모서리 + 밑단 돌띠) ──
  fieldstone(B, X0, F2 + 2, X1, g, 61, () => !0, (x, y) => (y < F2 + 12 ? -0.6 + (y - F2) * 0.04 : 0) - (x - X0) / 900);
  for (let y = F2 + 5, k = 0; y < g - 10; y += 9, k++) for (const [ex, dir] of [[X0, 1], [X1, -1]]) { const w = k % 2 ? 13 : 8; rect(B, dir > 0 ? ex - 2 : ex - w, y, dir > 0 ? ex + w : ex + 2, y + 7, (x, yy) => T5(LIME, (yy === y ? 0.85 : yy === y + 7 ? -0.9 : 0.35) - (dir < 0 ? 0.3 : 0) + tx(x, yy, 0.35, 3))); }
  rect(B, X0 - 4, g - 9, X1 + 4, g, (x, y) => T5(LIME, y === g - 9 ? 0.8 : (x + Math.floor((y - g) / 5) * 9 + 900) % 19 === 0 ? -0.9 : y === g - 5 ? -0.7 : 0 - (x - X0) / 600 + tx(x, y, 0.45, 4)));
  // ── 2층: 양쪽 9 내밈, 목골 무늬 (마름모 · 십자 · 굽은 버팀) ──
  const ux0 = X0 - 9, ux1 = X1 + 9;
  rect(B, ux0, TOP, ux1, F2, (x, y) => TT(PLASTER, 0.38 - ((x - ux0) / (ux1 - ux0)) * 0.55 - (y - TOP < 7 ? 0.8 - (y - TOP) * 0.08 : 0) - (vn(x * 0.05, y * 0.12, 4) > 0.7 ? 0.25 : 0), x, y, 0.35, 6));
  const posts = [ux0, ux0 + 30, ux0 + 72, cx - 34, cx + 31, ux1 - 75, ux1 - 33, ux1 - 3];
  for (const x of posts) beam(B, x, TOP, x, F2, 4, OAK.map((c) => sh(c, -0.35)));
  beam(B, ux0 + 4, F2 - 17, ux1 - 4, F2 - 17, 3);
  for (const [a, b] of [[ux0 + 4, ux0 + 29], [ux1 - 29, ux1 - 4]]) for (let k = 0; k <= 30; k++) for (let q = 0; q < 3; q++) { const t = k / 30, l = a < cx; B.put((l ? a + (b - a) * t : b - (b - a) * t) , TOP + 4 + (F2 - 21 - TOP) * Math.sin(t * Math.PI / 2) + q, T5(DARK, q === 0 ? 0.4 : -0.3)); }
  // 아랫단 무늬판: 마름모와 십자
  for (let i = 0; i + 1 < posts.length; i++) { const a = posts[i] + 4, b = posts[i + 1] - 1, y0 = F2 - 14, y1 = F2 - 3; if (b - a > 44) { const m = (a + b) / 2; beam(B, m, y0, m, y1, 3); for (const [p, q2] of [[a, m - 1], [m + 3, b]]) (beam(B, p, y0, q2, y1, 2), beam(B, p, y1, q2, y0, 2)); } else if (b - a > 14) (beam(B, a, y0, b, y1, 2), beam(B, a, y1, b, y0, 2)); }
  for (const [y, w] of [[TOP, 5], [F2 - 2, 5]]) beam(B, ux0 - 2, y, ux1 + 2, y, w, OAK.map((c) => sh(c, -0.28)));
  // 들보 끝 조각 · 까치발
  for (let x = X0 - 4; x <= X1 + 2; x += 16) rect(B, x, F2 + 3, x + 5, F2 + 6, (xx, y) => T5(OAK, y === F2 + 3 ? 0.4 : y === F2 + 6 ? -0.9 : -0.2 - (xx - x) * 0.1));
  for (const x of [X0 + 4, X0 + 56, X1 - 60, X1 - 9]) for (let j = 0; j < 15; j++) for (let i = 0; i < 6; i++) { const r = 14 - j * 0.75; i < r * 0.5 + 1 && B.put(x + i, F2 + 6 + j, T5(OAK, 0.25 - i * 0.16 - j * 0.04)); }
  // 2층 창 (덧문 · 화분)
  for (const wx of [ux0 + 41, ux1 - 62]) {
    diaWin(B, L, wx, TOP + 9, 18, 20, { arch: 0, frame: OAK });
    for (const sx of [wx - 11, wx + 21]) rect(B, sx, TOP + 7, sx + 7, TOP + 31, (x, y) => T5(BLUE, 0.35 - (x - sx) * 0.1 - ((y - TOP) % 4 === 0 ? 0.6 : 0) - (x === sx || x === sx + 7 ? 0.4 : 0)));
    rect(B, wx - 5, TOP + 33, wx + 22, TOP + 37, (x, y) => T5(OAK, y === TOP + 33 ? 0.7 : y === TOP + 37 ? -0.8 : -0.1));
    for (let k = 0; k < 46; k++) { const x = wx - 5 + hash(k, wx) * 28, y = TOP + 32 - hash(k, wx + 1) * 6; B.put(x, y, hash(k, 3) > 0.55 ? [0xe85a4a, 0xf0e4c0, 0xf0b040, 0xd86a9a][k % 4] : T5(GREEN, 0.3 - hash(k, 5))); }
  }
  for (const wx of [ux0 + 11, ux1 - 20]) diaWin(B, L, wx, TOP + 13, 9, 14, { arch: 0, frame: OAK });
  // ── 큰 지붕 + 용마루 장식 ──
  const RT = TOP - 52;
  roof(B, cx, RT, TOP + 2, 112, 142, 9);
  rect(B, cx - 114, RT - 4, cx + 114, RT, (x, y) => T5(SLATE, y === RT - 4 ? 0.9 : ((x >> 2) % 3 === 0 ? -0.5 : 0.1) - (y === RT ? 0.5 : 0)));
  for (const ex of [-113, 112]) for (let j = 0; j < 12; j++) for (let i = -2; i <= 2; i++) Math.abs(i) <= 2 - j * 0.16 && B.put(cx + ex + i, RT - 4 - j, T5(OAK, 0.3 - i * 0.2));
  rect(B, cx - 144, TOP + 3, cx + 144, TOP + 6, (x, y) => T5(DARK, y === TOP + 3 ? 0.3 : y === TOP + 6 ? -0.9 : -0.3));
  for (let x = cx - 140; x < cx + 140; x += 12) rect(B, x, TOP + 6, x + 4, TOP + 9, (xx, y) => T5(OAK, y === TOP + 6 ? -0.1 : -0.6));
  // 지붕창 둘
  for (const dx of [cx - 82, cx + 72]) {
    const dy = RT + 24;
    rect(B, dx - 11, dy, dx + 11, dy + 20, (x, y) => TT(PLASTER, 0.2 - (x - dx) / 30, x, y, 0.35, 5));
    for (const px of [dx - 12, dx + 10]) beam(B, px, dy, px, dy + 20, 3);
    for (let j = 0; j < 16; j++) { const hw = 1 + j * 1.05; for (let x = Math.round(dx - hw); x <= dx + hw; x++) B.put(x, dy - 14 + j, hw - Math.abs(x - dx) < 2 ? T5(DARK, x < dx ? 0.4 : -0.4) : T5(SLATE, 0.2 - (x - dx) / 22 + ((x + j * 2) % 6 === 0 ? -0.5 : 0))); }
    diaWin(B, L, dx - 6, dy + 4, 12, 14, { frame: OAK });
  }
  // 굴뚝
  fieldstone(B, 291, RT - 30, 309, RT + 20, 71);
  rect(B, 288, RT - 34, 312, RT - 30, (x, y) => T5(LIME, y === RT - 34 ? 0.9 : y === RT - 30 ? -0.8 : 0)), rect(B, 293, RT - 38, 307, RT - 35, (x) => ((x - 293) % 8 < 5 ? T5(RED, 0.2 - (x - 293) / 20) : 0x1a1210));
  // ── 가운데 큰 박공: 회벽 · 목골 · 장미창 · 문장 ──
  {
    const gy0 = RT - 34, gy1 = TOP + 4, hw1 = 56, H = gy1 - gy0;
    for (let y = gy0 + 8; y <= gy1; y++) { const hw = ((y - gy0) / H) * hw1 - 5; for (let x = Math.round(cx - hw); x <= cx + hw; x++) B.put(x, y, TT(PLASTER, 0.3 - (x - cx) / 100 - (hw - Math.abs(x - cx) < 6 ? 0.75 : 0), x, y, 0.35, 12)); }
    // 목골: 가로대 · 세로대 · 굽은 버팀
    beam(B, cx - 46, gy1 - 8, cx + 46, gy1 - 8, 4), beam(B, cx - 24, gy0 + 42, cx + 24, gy0 + 42, 3), beam(B, cx - 1, gy0 + 9, cx - 1, gy0 + 42, 4);
    for (const sg of [-1, 1]) (beam(B, cx + sg * 27 - (sg < 0 ? 0 : 3), gy0 + 46, cx + sg * 27 - (sg < 0 ? 0 : 3), gy1 - 8, 4), beam(B, cx + sg * 2, gy0 + 41, cx + sg * 15, gy0 + 29, 2), beam(B, cx + sg * 31, gy1 - 9, cx + sg * 40, gy1 - 22, 2));
    // 박공널: 조각 톱니 + 금 못
    for (const sg of [-1, 1]) for (let k = 0; k <= H + 5; k++) { const hw = (k / H) * hw1; for (let q = 0; q < 8; q++) B.put(cx + sg * (hw - q + 4), gy0 + k, q < 2 ? T5(SLATE, sg < 0 ? 0.6 : -0.2) : q === 7 && k % 6 < 3 ? T5(DARK, -0.8) : T5(OAK, (sg < 0 ? 0.35 : -0.15) - q * 0.12)); k % 14 === 7 && B.put(cx + sg * (hw - 1), gy0 + k, GOLD[0]); }
    for (let k = 0; k < 13; k++) for (let q = 0; q < 3; q++) (B.put(cx - k + q - 1, gy0 - k + 3, T5(OAK, 0.4 - q * 0.2)), B.put(cx + k - q + 1, gy0 - k + 3, T5(OAK, -0.1 - q * 0.2)));
    // 장미창 (색유리)
    const ry = gy0 + 62;
    for (let j = -15; j <= 15; j++) for (let i = -15; i <= 15; i++) { const d = Math.hypot(i, j), a = Math.atan2(j, i), seg = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8), sp = Math.abs((((a + Math.PI) / (Math.PI * 2)) * 8) % 1 - 0.5) > 0.44; if (d > 15.2) continue; B.put(cx + i, ry + j, d > 13 ? T5(LIME, 0.5 - (i + j) / 18) : d > 12 || sp || Math.abs(d - 6) < 0.7 ? 0x2a2018 : d < 3 ? 0xfff0b0 : mix(d < 6 ? [0xf0b040, 0xe86a3a][seg % 2] : [0x3a78c8, 0xd84a3a, 0xf0c850, 0x4aa86a][seg % 4], 0xfff0c0, 0.25 + hash(seg, d > 6 ? 1 : 2) * 0.2)); }
    L.push([cx, ry, 7, 0xffd890]);
    crest(B, cx, gy0 + 26 + 0, 0.95);
  }
  // ── 발코니 (문 위) ──
  {
    const by = F2 + 2, bx0 = cx - 44, bx1 = cx + 44;
    // 문 (발코니로 나오는 유리문)
    for (let k = 0; k < 2; k++) diaWin(B, L, Math.round(cx - 19 + k * 20), TOP + 12, 18, 37, { arch: 0, frame: OAK });
    rect(B, bx0, by, bx1, by + 6, (x, y) => T5(OAK, y === by ? 0.9 : y === by + 6 ? -0.9 : 0.1 - (x - bx0) / 160 + tx(x, y, 0.3, 4)));
    rect(B, bx0, by - 19, bx1, by - 17, (x, y) => T5(OAK, y === by - 19 ? 0.9 : y === by - 17 ? -0.7 : 0.2));
    for (let x = bx0 + 1; x < bx1; x += 7) for (let y = by - 16; y < by; y++) { const w = 1 + Math.round(Math.sin(((y - by + 16) / 16) * Math.PI) * 1.2); for (let i = -w; i <= w; i++) B.put(x + 2 + i, y, T5(OAK, 0.3 - i * 0.3)); }
    for (const x of [bx0, cx - 2, bx1 - 4]) rect(B, x, by - 22, x + 4, by + 6, (xx, y) => T5(OAK, 0.4 - (xx - x) * 0.2 - (y === by + 6 ? 0.8 : 0))), B.put(x + 2, by - 24, GOLD[0]), B.put(x + 2, by - 23, GOLD[2]), B.put(x + 1, by - 23, GOLD[1]), B.put(x + 3, by - 23, GOLD[3]);
    for (const sg of [-1, 1]) for (let j = 0; j < 20; j++) for (let i = 0; i < 5; i++) { const x = cx + sg * (42 - j * 0.1 - Math.max(0, j - 8) ** 1.4 * 0.22) - sg * i; B.put(x, by + 7 + j, T5(OAK, 0.2 - i * 0.2 - j * 0.02)); }
    // 발코니 화분 덩굴
    for (let k = 0; k < 120; k++) { const x = bx0 + 2 + hash(k, 31) * 84, dp = hash(k, 32) ** 2 * 15, y = by - 17 + dp; if (Math.abs(x - cx) < 12 && dp > 5) continue; B.put(x, y, hash(k, 33) > 0.82 ? [0xf0e0c0, 0xe86a6a, 0xf0c050][k % 3] : T5(GREEN, 0.4 - dp / 14 - hash(k, 34) * 0.4)), B.put(x + 1, y, T5(GREEN, 0 - dp / 14)); }
  }
  // ── 아치 쌍문 (홍예돌 · 쇠장식 · 돌계단) ──
  {
    const dw = 25, dh = 50, sp = F1 - dh + 25;
    for (let y = F1 - dh - 10; y <= F1; y++) for (let x = cx - dw - 11; x <= cx + dw + 11; x++) {
      const i = x - cx, r = y >= sp ? Math.abs(i) : Math.hypot(i, y - sp);
      if (r > dw + 10) continue;
      const an = y >= sp ? null : Math.atan2(y - sp, i) * 6.2, bl = an === null ? Math.floor((y - sp) / 8) : Math.floor(an), seam = an === null ? (y - sp) % 8 === 0 : Math.abs(an % 1) < 0.1;
      if (r > dw + 4) { B.put(x, y, seam ? T5(LIME, -0.95) : T5(LIME, 0.6 - (r - dw - 4) / 12 + (hash(bl, i > 0 ? 1 : 2) - 0.5) * 0.45 - i / 60)); continue; }
      if (r > dw + 1) { B.put(x, y, T5(LIME, i < 0 ? -0.85 : -0.3)); continue; }
      if (r > dw) { B.put(x, y, 0x140c08); continue; }
      const lf = Math.abs(i) % 5, lit = (y - sp) / 40;
      let v = 0.2 + (lf === 0 ? -0.9 : lf === 1 ? 0.2 : 0) - i / 70 + tx(x, y >> 2, 0.4, 14) - (y < sp - 12 ? 0.35 : 0);
      (i === 0) && (v = -1);
      B.put(x, y, T5(OAK, v - lit * 0.1));
    }
    // 쇠 경첩 (덩굴 모양) · 못 · 고리
    for (const yy of [F1 - 40, F1 - 11]) for (const sg of [-1, 1]) for (let k = 0; k < 21; k++) { const x = cx + sg * (24 - k), y = yy + Math.sin(k * 0.5) * 0.8; B.put(x, y, IRON[0]), B.put(x, y + 1, IRON[2]), B.put(x, y + 2, IRON[4]); (k === 12 || k === 18) && [[-1, -2], [0, -3], [1, -2], [-1, 4], [0, 5], [1, 4]].forEach(([a, b]) => B.put(x + a, y + b, IRON[1])); }
    for (const sg of [-1, 1]) { for (let a = 0; a < 16; a++) { const x = cx + sg * 6 + Math.cos(a / 2.5) * 3, y = F1 - 24 + Math.sin(a / 2.5) * 4; B.put(x, y, GOLD[a < 8 ? 0 : 2]); } for (let j = -2; j <= 1; j++) for (let i = -2; i <= 2; i++) B.put(cx + sg * 6 + i, F1 - 29 + j, GOLD[i + j < -1 ? 0 : i + j < 2 ? 1 : 3]); }
    for (let y = F1 - 30; y < F1; y++) B.put(cx, y, mix(0xffb050, 0x3a1e10, (F1 - y) / 36));
    L.push([cx, F1 - 12, 14, 0xffb050]);
    // 홍예 이맛돌에 별
    rect(B, cx - 6, F1 - dh - 13, cx + 6, F1 - dh - 1, (x, y) => T5(LIME, 0.8 - (x - cx + 6) / 14 - (y - F1 + dh + 13) / 20));
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) Math.abs(i) * Math.abs(j) < 2 && B.put(cx + i, F1 - dh - 7 + j, GOLD[i + j < 0 ? 0 : 2]);
    for (let s = 0; s < 3; s++) rect(B, cx - dw - 18 + s * 5, F1 + 4 - s * 3, cx + dw + 18 - s * 5, F1 + 6 - s * 3, (x, y) => T5(LIME, y === F1 + 4 - s * 3 ? 0.9 : -0.35 + tx(x, y, 0.4, 5) - ((x + s * 7) % 23 === 0 ? 0.5 : 0)));
    // 횃불 받침 (불꽃은 거점이 얹는다)
    for (const [tx1, ty1] of GH_PT.torch) { for (let j = 0; j < 9; j++) rect(B, tx1 - 3 + Math.floor(j / 4), ty1 + j, tx1 + 3 - Math.floor(j / 4), ty1 + j, (x) => IRON[x < tx1 ? 1 : 3]); rect(B, tx1 - 1, ty1 + 9, tx1 + 1, ty1 + 18, () => IRON[2]); rect(B, tx1 - 3, ty1 + 17, tx1 + 3, ty1 + 18, () => IRON[3]); L.push([tx1, ty1 - 4, 18, 0xff9a40]); }
  }
  // 큰 깃발 넷
  bannerV(B, 118, F2 + 8, 17, 46, BLUE), bannerV(B, 140, F2 + 8, 11, 34, RED, 2), bannerV(B, 279, F2 + 8, 17, 46, BLUE, 1), bannerV(B, 263, F2 + 8, 11, 34, RED, 3);
  // 1층 창
  for (const wx of [X0 + 10, X1 - 28]) { diaWin(B, L, wx, F2 + 18, 16, 24, {}); rect(B, wx - 5, F2 + 45, wx + 20, F2 + 48, (x, y) => T5(LIME, y === F2 + 45 ? 0.9 : -0.5)); for (let k = 1; k < 4; k++) rect(B, wx + k * 4, F2 + 20, wx + k * 4, F2 + 42, () => 0x1e1814); }
  // ── 마당 ──
  {
    // 의뢰판
    const bx = 352, by = g - 52;
    for (const px of [bx - 19, bx + 19]) log(B, px, by - 6, px, g, 2.2, 3);
    rect(B, bx - 24, by, bx + 24, by + 31, (x, y) => T5(OAK, 0.15 - ((y - by) % 8 === 0 ? 0.7 : 0) + tx(x >> 1, y, 0.4, 6) - (x - bx) / 120));
    for (const [x0, y0, x1, y1] of [[bx - 26, by - 2, bx + 26, by], [bx - 26, by + 31, bx + 26, by + 33], [bx - 26, by, bx - 24, by + 31], [bx + 24, by, bx + 26, by + 31]]) rect(B, x0, y0, x1, y1, (x, y) => T5(DARK, y === y0 ? 0.6 : -0.3));
    for (let j = 0; j < 9; j++) rect(B, bx - 31 + j, by - 3 - j, bx + 31 - j, by - 3 - j, (x) => T5(SLATE, 0.4 - j * 0.05 - (j % 3 === 2 ? 0.4 : 0) + ((x + (Math.floor(j / 3) % 2) * 3) % 7 === 0 ? -0.5 : 0)));
    for (const [px, py, w, h, c] of [[-21, 3, 11, 13, 0], [-8, 4, 9, 10, 2], [3, 2, 12, 12, 1], [16, 4, 7, 11, 3], [-20, 18, 9, 10, 3], [-9, 16, 13, 12, 0], [6, 17, 8, 11, 2], [16, 18, 7, 9, 1]]) { const pc = [0xf0e2bc, 0xd0ac74, 0xeae8cc, 0xf8eed6][c]; rect(B, bx + px + 1, by + py + 1, bx + px + w, by + py + h, () => 0x241608); rect(B, bx + px, by + py, bx + px + w - 1, by + py + h - 1, (x, y) => ((y - by - py) % 3 === 2 && x > bx + px + 1 && x < bx + px + w - 2 && y > by + py + 3 ? sh(pc, -0.4) : pc)); B.put(bx + px + (w >> 1), by + py, 0x8a1a12); hash(px, py) > 0.4 && rect(B, bx + px + w - 4, by + py + h - 4, bx + px + w - 2, by + py + h - 2, () => [0xa02a1a, 0x2c4a86, 0x3a7a4a][(px + 30) % 3]); }
    // 무기 걸이
    const wx = 98;
    for (const px of [wx, wx + 34]) rect(B, px, g - 26, px + 3, g, (x) => T5(OAK, 0.3 - (x - px) * 0.25));
    rect(B, wx - 2, g - 24, wx + 39, g - 21, (x, y) => T5(OAK, y === g - 24 ? 0.7 : -0.5)), rect(B, wx - 2, g - 9, wx + 39, g - 7, (x, y) => T5(OAK, y === g - 9 ? 0.4 : -0.6));
    const blade = (x, kind) => { if (kind === 0) { for (let j = 0; j < 26; j++) B.put(x, g - 32 + j, 0xe8e4dc), B.put(x + 1, g - 32 + j, 0x9a968c); rect(B, x - 3, g - 6, x + 4, g - 5, () => GOLD[1]); rect(B, x, g - 4, x + 1, g - 1, () => 0x5a3a20); } else if (kind === 1) { for (let j = 0; j < 40; j++) B.put(x, g - 40 + j, T5(OAK, 0.2)); for (let j = 0; j < 9; j++) for (let i = -2; i <= 2; i++) Math.abs(i) <= 2 - Math.abs(j - 5) * 0.4 && B.put(x + i, g - 48 + j, i < 0 ? 0xe0dcd4 : 0x8a867c); } else { for (let j = 0; j < 34; j++) B.put(x, g - 34 + j, T5(OAK, 0)); for (let j = 0; j < 12; j++) for (let i = 1; i <= 7 - Math.abs(j - 6) * 0.5; i++) B.put(x + i, g - 34 + j, i > 5 ? 0xe8e4dc : IRON[1]); } };
    blade(wx + 8, 0), blade(wx + 16, 1), blade(wx + 22, 2);
    // 짚 허수아비
    const dx = 306;
    rect(B, dx - 1, g - 34, dx + 1, g, () => DARK[2]), rect(B, dx - 11, g - 25, dx + 11, g - 23, (x, y) => T5(OAK, y === g - 25 ? 0.4 : -0.5));
    for (let j = 0; j < 18; j++) for (let i = -6; i <= 6; i++) Math.abs(i) <= 6 - Math.abs(j - 9) * 0.22 && B.put(dx + i, g - 28 + j, T5(PAL.thatch, 0.4 - i * 0.12 + (hash(i, j, 4) - 0.5) * 0.8 - (j === 5 || j === 13 ? 0.9 : 0)));
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) Math.hypot(i, j) <= 5 && B.put(dx + i, g - 35 + j, T5([0xe0c898, 0xc4a874, 0xa48a58, 0x7e6840, 0x544428], 0.3 - (i + j) / 10 + ((i + j * 2) % 5 === 0 ? -0.3 : 0)));
    barrelB(B, 74, g), barrelB(B, 62, g), crateB(B, 84, g, 11), crateB(B, 85, g - 12, 9);
  }
});

// ══ 홀 실내 (1600 × 360) ══
export const HALL_W = 2240, HALL_GY = 252, COUNTER_H = 24;
// 문이 가운데 (2026-12-01): 왼쪽으로 게시판 · 술집 · 승급장, 오른쪽으로 접수대 · 감정대 · 지도. 명패 벽은 문 옆
export const HALL_AT = { yard: 160, tavern: 480, board: 800, door: 1120, wall: 1208, desk: 1440, appraise: 1760, map: 2080 };
const BAYS = [160, 480, 800, 1120, 1440, 1760, 2080];
const WOODW = [0xa07048, 0x7c5434, 0x5e3e26, 0x422b1a, 0x281a10];
export function hallCanvas() {
  const W = HALL_W, H = 360, g = HALL_GY, lights = [], P = [0, 320, 640, 960, 1280, 1600, 1920, 2240], AT = HALL_AT;
  const B = G3.buffer(W, H, !1);
  // 빛: [x, y, 반지름, 세기, 색]
  const LT = [];
  for (const px of P) LT.push([px, 186, 130, 0.75, 0xff9a40]);
  for (const x of BAYS) LT.push([x, 74, 170, 0.75, 0xffb860]);
  LT.push([AT.tavern, g - 26, 190, 1.1, 0xff8a30], [AT.door, 120, 120, 0.35, 0xffb860], [AT.desk, g - 60, 130, 0.5, 0xffc070], [AT.appraise, g - 60, 120, 0.45, 0xffc070], [AT.wall, g - 30, 90, 0.6, 0xffa850]);
  const gw = Math.ceil(W / 4), gh = Math.ceil(H / 4), LG = new Float32Array(gw * gh), LC = new Float32Array(gw * gh * 3);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    let s = 0, r = 0, gg = 0, b = 0;
    for (const [a, c, R, k, col] of LT) { const d = Math.hypot(i * 4 - a, (j * 4 - c) * 1.1) / R; if (d < 1) { const q = k * (1 - d) ** 1.5; s += q, r += q * ((col >> 16) & 255), gg += q * ((col >> 8) & 255), b += q * (col & 255); } }
    LG[j * gw + i] = Math.min(1, s), s > 0 && (LC[(j * gw + i) * 3] = r / s, LC[(j * gw + i) * 3 + 1] = gg / s, LC[(j * gw + i) * 3 + 2] = b / s);
  }
  const put = (x, y, c, k = 1) => {
    x = Math.round(x), y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const q = (y >> 2) * gw + (x >> 2), l = LG[q], dk = mix(sh(c, -0.34 * k * (1 - l)), 0x141a34, 0.16 * k * (1 - l));
    B.put(x, y, l > 0.02 ? mix(dk, (Math.round(LC[q * 3]) << 16) | (Math.round(LC[q * 3 + 1]) << 8) | Math.round(LC[q * 3 + 2]), l * 0.17 * k) : dk);
  };
  const PB = { put: (x, y, c) => put(x, y, c), w: W, h: H };
  const R = (x0, y0, x1, y1, f, k) => { for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) put(x, y, f(x, y), k); };
  const D = (cx, cy, r, f, k) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot(i, j); d <= r + 0.2 && put(cx + i, cy + j, f(i, j, d), k); } };
  const blend = (x, y, c, a) => { x = Math.round(x), y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; B.col[i] = mix(B.col[i], c, a); };
  // ── 위층 벽: 회벽 + 목골 (기둥 사이), 아래 징두리 판 ──
  R(0, 0, W - 1, 128, (x, y) => TT([0xe6cfa4, 0xcbb084, 0xa88e66, 0x7e684a, 0x524230], 0.15 + (vn(x * 0.03, y * 0.04, 3) - 0.5) * 0.5 - Math.max(0, 0.9 - y / 46), x, y, 0.35, 5));
  R(0, 100, W - 1, 128, (x, y) => { const px = x % 22; return px < 3 || y < 104 || y > 124 ? T5(WOODW, (px === 0 || y === 100 ? 0.6 : -0.1) + tx(x, y, 0.3, 4)) : px === 3 || y === 104 ? WOODW[4] : T5(WOODW, -0.35 + tx(x >> 1, y >> 2, 0.4, 3)); });
  // 회랑 안쪽 (난간 뒤 어두운 복도 · 문 · 희미한 등불)
  R(0, 116, W - 1, 153, (x, y) => { const dr = (x + 20) % 160; return dr < 26 && y > 122 ? (dr < 2 || dr > 23 || y < 125 ? OAK[3] : T5(OAK, -0.7 + (dr % 6 === 0 ? -0.3 : 0))) : mix(T5(WOODW, -0.5 + ((x % 11) === 0 ? -0.5 : 0) + tx(x, y >> 2, 0.4, 8)), 0xd88a40, Math.max(0, 1 - Math.hypot(((x + 94) % 160) - 80, y - 128) / 34) * 0.35); });
  // 트러스: 기둥 머리에서 뻗는 굽은 홍예보 + 가로 들보
  R(0, 0, W - 1, 13, (x, y) => T5(DARK, y > 11 ? -0.9 : y === 0 ? -0.9 : -0.3 + (Math.floor((x + y * 1.3) / 6) % 2 ? 0.45 : -0.05)));
  R(0, 14, W - 1, 17, () => 0x120b07);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], m = (a + b) / 2, hw = (b - a) / 2;
    for (let x = a; x <= b; x++) { const u = (x - m) / hw, yy = 14 + 74 * (1 - Math.sqrt(Math.max(0, 1 - u * u * 0.98))) ; for (let q = 0; q < 10; q++) put(x, yy + q, T5(OAK, (q === 0 ? 0.6 : q > 7 ? -0.9 : 0.1 - q * 0.08) + tx(x, q, 0.3, 6) - (x % 46 === 0 ? 0.6 : 0))); for (let y = 18; y < yy; y++) put(x, y, (x + y) % 2 ? 0x1e140d : 0x241810); x % 32 === 8 && D(x, yy + 4, 1.4, (ii, jj) => (ii + jj < 0 ? GOLD[0] : GOLD[2])); }
  }
  // ── 색유리 창 (칸마다 둘) + 빛줄기 ──
  const glass = [[0xe8d8a0, 0x5a8ac8, 0xc84a3a], [0xe8e0b0, 0x4a9a6a, 0xd8a03a], [0xe0d8c0, 0x7a5ab0, 0x4a8ac0], [0xf0d8a0, 0xd86a3a, 0x8a3a3a]];
  const win = (wx, wy, w, h, pal) => {
    for (let y = -5; y <= h + 5; y++) for (let x = -5; x < w + 5; x++) {
      const i = x - w / 2 + 0.5, r = w / 2, arc = y < r * 1.2 ? Math.abs(i) <= (r + 5) * Math.sqrt(Math.max(0, 1 - ((r * 1.2 - y) / (r * 1.2 + 6)) ** 2)) : !0;
      if (!arc) continue;
      const inn = x >= 0 && x < w && y >= 0 && y <= h && (y >= r * 1.2 || Math.abs(i) <= r * Math.sqrt(Math.max(0, 1 - ((r * 1.2 - y) / (r * 1.2)) ** 2)));
      if (!inn) { put(wx + x, wy + y, T5(LIME, (x < 0 ? 0.5 : -0.3) - (y > h ? -0.4 : 0) + ((Math.floor((y + 50) / 9) + (x < w / 2 ? 0 : 1)) % 2 ? 0.15 : -0.1) - ((y + 50) % 9 === 0 ? 0.5 : 0))); continue; }
      // 납줄: 마름모 + 가운데 문양
      const ly = y - h * 0.5, md = Math.abs(i) * 1.3 + Math.abs(ly) * 0.62, lead = Math.abs(md - 11) < 0.8 || Math.abs(md - 18) < 0.8 || (md > 18 && ((x + y) % 9 === 0 || (x - y + 900) % 9 === 0)) || x === Math.floor(w / 2) && md > 11;
      const cell = md < 11 ? pal[2] : md < 18 ? pal[1] : mix(pal[0], hash(Math.floor((x + y) / 9), Math.floor((x - y + 900) / 9), wx) > 0.5 ? 0xffffff : pal[1], 0.22);
      B.put(wx + x, wy + y, lead ? 0x241a14 : mix(cell, 0xffffff, 0.28 + hash(x >> 1, y >> 2, 4) * 0.14 - (y / h) * 0.1));
    }
    lights.push([wx + w / 2, wy + h / 2, 26, pal[0], "win"]);
    // 빛줄기 (색이 섞여 비스듬히)
    for (let k = 0; k < 160; k++) for (let q = 0; q < w; q++) { const x = wx + q + k * 0.5, y = wy + h * 0.6 + k * 1.0; y < g && blend(x, y, q < w * 0.33 ? pal[0] : q < w * 0.66 ? mix(pal[0], pal[1], 0.5) : mix(pal[0], pal[2], 0.35), 0.11 * (1 - k / 160) * Math.sin(((q + 1) / (w + 1)) * Math.PI)); }
  };
  BAYS.forEach((c, i) => { const k = [0, 3, 1, 0, 2, 1, 3][i]; win(c - 108, 40, 30, 54, glass[k]); win(c + 78, 40, 30, 54, glass[k]); });
  // ── 회랑: 바닥보 · 난간(선반으로 깎은 살) · 걸린 방패 · 까치발 ──
  R(0, 152, W - 1, 162, (x, y) => T5(OAK, y === 152 ? 0.9 : y === 153 ? 0.3 : y > 160 ? -0.9 : y === 157 ? -0.6 : -0.1 + ((x >> 1) % 13 === 0 && y > 157 ? -0.3 : 0) + tx(x >> 1, y, 0.3, 5)));
  for (let x = 0; x < W; x += 10) D(x + 5, 159, 1.6, (i, j) => T5(GOLD, 0.1 - (i + j) / 3), 1);
  R(0, 118, W - 1, 122, (x, y) => T5(OAK, y === 118 ? 1 : y === 122 ? -0.8 : 0.2));
  for (let x0 = 4; x0 < W; x0 += 9) for (let y = 123; y < 152; y++) { const t = (y - 123) / 29, w = t < 0.12 || t > 0.88 ? 2 : 0.8 + 1.8 * Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 1; for (let i = -Math.round(w); i <= Math.round(w); i++) put(x0 + i, y, T5(OAK, 0.35 - i * 0.28)); }
  for (let y = 123; y < 152; y++) for (let x = 0; x < W; x++) blend(x, y, 0x0a0604, 0); // (자리)
  for (let x0 = 40; x0 < W; x0 += 80) { R(x0 - 4, 114, x0 + 4, 153, (x, y) => T5(OAK, 0.5 - (x - x0) * 0.14 - (y === 114 ? -0.4 : 0))); D(x0, 112, 3, (i, j) => T5(GOLD, 0.2 - (i + j) / 5)); }
  for (let x0 = 40; x0 < W; x0 += 40) for (let j = 0; j < 13; j++) for (let i = -5; i <= 5; i++) Math.abs(i) <= 5 - j * 0.35 && put(x0 + i, 163 + j, T5(OAK, 0.25 - i * 0.12 - j * 0.07));
  // 난간에 걸린 방패들
  const shieldAt = (x, y, r, pal, kind) => D(x, y, r, (i, j, d) => (d > r - 1.4 ? IRON[i + j < 0 ? 0 : 2] : d < 2 ? IRON[i + j < 0 ? 0 : 1] : kind === 0 ? T5(pal, 0.35 - (i + j) / (r * 2) + ((i > 0) !== (j > 0) ? 0.35 : -0.25)) : kind === 1 ? T5(Math.abs(i) < r * 0.3 ? pal : PLASTER, 0.2 - (i + j) / (r * 2)) : T5(pal, 0.2 - (i + j) / (r * 2) + (Math.abs(Math.abs(i) - Math.abs(j)) < 1.3 ? 0.5 : 0))));
  [[40, GREEN, 1], [200, RED, 1], [360, BLUE, 2], [520, GREEN, 0], [680, BLUE, 1], [840, RED, 2], [1000, BLUE, 0], [1240, GREEN, 1], [1400, RED, 0], [1560, BLUE, 2], [1720, GREEN, 0], [1880, RED, 1], [2040, BLUE, 2], [2200, RED, 0]].forEach(([x, p, k]) => shieldAt(x, 137, 11, p, k));
  // ── 큰 태피스트리 (창 사이) ──
  const tap = (cx, pal, motif) => {
    const w = 62, h = 70, x0 = cx - w / 2, y0 = 36;
    for (let x = x0 - 5; x < x0 + w + 5; x++) for (let q = 0; q < 3; q++) put(x, y0 - 3 + q, T5(DARK, 0.8 - q * 0.6));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const cut = h - 6 + (Math.floor(i / 8) % 2 ? 0 : 5) ;
      if (j > cut) continue;
      const f = Math.sin(i * 0.3 + j * 0.04) * 0.35, e = Math.min(i, w - 1 - i, j, cut - j);
      put(x0 + i, y0 + j, e < 1 ? T5(GOLD, -0.3) : e < 4 ? T5(GOLD, 0.35 + f - ((i + j) % 6 < 2 ? 0.7 : 0)) : e < 5 ? T5(pal, -0.9) : T5(pal, 0.1 + f + (((i + j) % 4 === 0) ? 0.08 : 0)));
    }
    motif(cx, y0 + h * 0.45);
  };
  tap(AT.door, BLUE, (x, y) => crest(PB, x, y, 1.45));
  // 접수대: 펼친 장부와 깃펜
  tap(AT.desk, GREEN, (x, y) => {
    for (let j = -11; j <= 12; j++) for (let i = -20; i <= 20; i++) { const sag = Math.round((1 - Math.abs(Math.abs(i) - 10) / 10) * 3); if (j + sag < -8 || j + sag > 11) continue; put(x + i, y + 4 + j, Math.abs(i) < 1 ? GOLD[3] : Math.abs(i) > 18 || j + sag < -7 || j + sag > 10 ? GOLD[1] : (j + sag) % 4 === 0 && Math.abs(i) > 3 && Math.abs(i) < 17 ? 0x8a6a3a : i < 0 ? 0xf4e8c8 : 0xe0cc9c); }
    for (let k = 0; k < 34; k++) { const a = x - 4 + k * 0.62, b = y + 10 - k * 0.95, w = k < 10 ? 0 : 1 + Math.sin(((k - 10) / 24) * Math.PI) * 3.4; for (let q = -w; q <= w; q += 0.5) put(a + q * 0.8, b + q * 0.6, Math.abs(q) < 0.6 ? GOLD[2] : q < 0 ? 0xfaf6ea : 0xc8c0ae); }
  });
  tap(AT.board, RED, (x, y) => { for (const sg of [-1, 1]) for (let k = -20; k <= 20; k += 0.5) { const a = x + sg * k * 0.75, b = y + k * 0.85; put(a, b, k > 11 ? GOLD[2] : 0xf4efe4), put(a + 1, b, k > 11 ? GOLD[3] : 0xb0aca2), put(a + 2, b, k > 11 ? GOLD[4] : 0x7a766e); Math.abs(k - 11) < 0.4 && [-4, -3, -2, 2, 3, 4].forEach((d) => (put(a + d * 0.8, b - sg * d * 0.7, GOLD[0]), put(a + d * 0.8, b - sg * d * 0.7 + 1, GOLD[2]))); } });
  tap(AT.appraise, GREEN, (x, y) => { R(x - 1, y - 18, x + 1, y + 14, (a) => GOLD[a < x ? 0 : 2]); R(x - 19, y - 15, x + 19, y - 14, (a, b) => GOLD[b === Math.round(y - 15) ? 0 : 2]); for (const sg of [-1, 1]) { for (let k = 0; k < 13; k++) (put(x + sg * 19 - k * 0.5, y - 13 + k, GOLD[1]), put(x + sg * 19 + k * 0.5, y - 13 + k, GOLD[2])); for (let i = -8; i <= 8; i++) for (let j = 0; j < 5 - Math.abs(i) * 0.5; j++) put(x + sg * 19 + i, y + j, GOLD[j === 0 ? 0 : 2]); } R(x - 10, y + 14, x + 10, y + 16, (a) => GOLD[a < x ? 1 : 3]); });
  tap(AT.tavern, CLOTH.ochre, (x, y) => { // 사슴뿔
    for (const sg of [-1, 1]) { let a = x + sg * 3, b = y + 8; for (let k = 0; k < 40; k++) { const th = 1.9 - k * 0.028; a += sg * Math.cos(th) * 0.9 + sg * 0.35, b -= Math.sin(th) * 0.8; for (let q = 0; q < 3 - k * 0.03; q++) put(a + q, b, q ? 0x4a2c14 : 0x6a4420); (k === 10 || k === 20 || k === 30) && [...Array(10).keys()].forEach((m) => put(a - sg * m * 0.25, b - m, 0x5a3818)); } }
    for (let j = 0; j < 16; j++) { const w = j < 6 ? 5 : 5 - (j - 6) * 0.3; for (let i = -w; i <= w; i++) put(x + i, y + 6 + j, T5([0x8a5a30, 0x6e4422, 0x543218, 0x3a2210, 0x241408], 0.3 - i * 0.12)); } });
  // ── 아래층: 돌 홍예 벽감 (칸마다 하나) ──
  R(0, 163, W - 1, g, (x, y) => { const row = Math.floor((y - 163) / 9), off = (row % 2) * 10, e = (y - 163) % 9 === 0 || (x + off) % 20 === 0; return e ? LIME[4] : T5(LIME, -0.15 + (hash(Math.floor((x + off) / 20), row, 5) - 0.5) * 0.55 - ((y - 163) % 9 === 8 ? 0.35 : (y - 163) % 9 === 1 ? 0.25 : 0) + tx(x, y, 0.4, 4) - (y < 178 ? 0.7 - (y - 163) * 0.045 : 0)); });
  const arch = (cx, hw, top, deep) => {
    const rise = Math.min(44, g - top - 12), sp = top + rise;
    for (let y = top - 9; y <= g; y++) for (let x = cx - hw - 9; x <= cx + hw + 9; x++) {
      const i = x - cx, f = (ex) => (y >= sp ? Math.abs(i) <= hw + ex : (i / (hw + ex)) ** 2 + ((sp - y) / (rise + ex)) ** 2 <= 1);
      if (!f(9)) continue;
      if (!f(0)) { const an = y >= sp ? Math.floor((y - sp) / 12) : Math.floor((i / hw) * 11 + 40), sm = y >= sp ? (y - sp) % 12 === 0 : Math.abs(((i / hw) * 11 + 40) % 1) < 0.07; put(x, y, sm ? LIME[4] : T5(LIME, 0.5 + (hash(an, 3) - 0.5) * 0.4 - i / (hw * 3) - (!f(7) ? -0.25 : !f(2) ? 0 : 0) - (f(2) ? 0.8 : 0))); continue; }
      put(x, y, deep(x, y, f(-6)));
    }
  };
  const plankB = (x, y, sd) => { const b = Math.floor(x / 11), px = x % 11; return T5(WOODW, -0.1 + (hash(b, sd) - 0.5) * 0.4 + (px === 0 ? -0.9 : px === 1 ? 0.25 : 0) + tx(x, y >> 2, 0.4, sd)); };
  arch(AT.desk, 132, 172, (x, y, inn) => (inn ? plankB(x, y, 7) : sh(plankB(x, y, 7), -0.5)));
  arch(AT.board, 132, 172, (x, y, inn) => (inn ? plankB(x, y, 9) : sh(plankB(x, y, 9), -0.5)));
  arch(AT.appraise, 132, 172, (x, y, inn) => (inn ? plankB(x, y, 11) : sh(plankB(x, y, 11), -0.5)));
  arch(AT.tavern, 132, 172, (x, y, inn) => (inn ? plankB(x, y, 13) : sh(plankB(x, y, 13), -0.5)));
  // 지도 방 태피스트리(나침반) · 승급장 태피스트리(주먹 방패)
  tap(AT.map, BLUE, (x, y) => { for (let a = 0; a < 90; a++) { const t = (a / 90) * Math.PI * 2; put(x + Math.cos(t) * 20, y + Math.sin(t) * 20, GOLD[a % 9 ? 1 : 0]), put(x + Math.cos(t) * 18, y + Math.sin(t) * 18, GOLD[3]); } for (let k = -18; k <= 18; k++) { const w = 4 - Math.abs(k) * 0.2; for (let q = -w; q <= w; q++) (put(x + q, y + k, q < 0 ? GOLD[0] : GOLD[2]), put(x + k, y + q, q < 0 ? GOLD[0] : GOLD[2])); } });
  tap(AT.yard, RED, (x, y) => { for (let j = -18; j <= 18; j++) for (let i = -15; i <= 15; i++) { const hw = j < 0 ? 15 : 15 * Math.sqrt(Math.max(0, 1 - (j / 18) ** 2)); Math.abs(i) <= hw && put(x + i, y + j, hw - Math.abs(i) < 2.2 || j < -16 ? GOLD[i < 0 ? 0 : 2] : T5(LIME, 0.3 - i / 24)); } for (const sg of [-1, 1]) for (let k = -13; k <= 13; k += 0.6) (put(x + sg * k * 0.8, y + k * 0.9, 0x3a2418), put(x + sg * k * 0.8 + 1, y + k * 0.9, k > 5 ? GOLD[1] : 0xf0ece2)); });
  arch(AT.map, 132, 172, (x, y, inn) => (inn ? plankB(x, y, 15) : sh(plankB(x, y, 15), -0.5)));
  // 승급장 문: 열린 홍예 너머 모래 마당과 목책 · 새벽 하늘
  arch(AT.yard, 96, 172, (x, y) => { const px = x % 12, top = 196 + (Math.floor(x / 12) % 3) * 2 + Math.abs(px - 6) * 0.8; return y < top ? mix(0x4a5a7c, 0xe8b888, (y - 172) / 30) : y < 236 ? (px === 0 ? 0x2a1a0e : T5(OAK, 0.3 - (px - 6) / 8 + tx(x, y >> 2, 0.3, 4))) : mix(0xc0a476, 0x8a6e48, hash(x >> 1, y, 3)); });
  // ── 바닥: 판석 원근 + 융단 + 불빛 반사 ──
  R(0, g, W - 1, H - 1, (x, y) => {
    const d = y - g;
    if (d < 2) return T5(LIME, d === 0 ? 0.9 : 0.1);
    const rowF = Math.sqrt(d * 2.4), row = Math.floor(rowF), tw = 30 + row * 5, off = (row % 2) * tw / 2, e = rowF - row < 0.16 - row * 0.006 || (x + off + 4000) % tw < 1;
    const id = Math.floor((x + off + 4000) / tw);
    return e ? mix(LIME[4], 0x120c0a, Math.min(0.7, d / 130)) : mix(T5([0xb0a088, 0x8e8070, 0x6e6254, 0x50473c, 0x322c26], 0.4 + (hash(id, row, 8) - 0.5) * 0.7 + tx(x >> 1, y, 0.35, 6) - d / 200 + (rowF - row < 0.3 ? 0.25 : 0)), 0x120c0a, Math.max(0, (d - 30) / 150));
  });
  const rug = (x0, x1, d0, d1, pal) => { for (let y = g + d0; y <= g + d1; y++) { const t = (y - g - d0) / (d1 - d0), ex = t * 10; for (let x = Math.round(x0 - ex); x <= x1 + ex; x++) { const e = Math.min(x - x0 + ex, x1 + ex - x, (y - g - d0) * 2, (g + d1 - y) * 2); let c = e < 2 ? T5(GOLD, -0.2) : e < 5 ? T5(pal, -0.7) : e < 8 ? T5(GOLD, 0.1 + ((x + y) % 5 < 2 ? -0.5 : 0)) : T5(pal, 0.15 + tx(x, y, 0.35, 9) + (((x >> 2) % 11 === Math.abs(((y - g) >> 1) % 11 - 5)) ? 0.5 : 0)); put(x, y, c); } x0; for (const fx of [x0 - ex - 3, x1 + ex + 1]) y % 2 && [0, 1, 2].forEach((q) => put(fx + q, y, GOLD[2])); } };
  rug(AT.door - 150, AT.door + 150, 5, 20, RED), rug(AT.desk - 112, AT.desk + 112, 5, 18, GREEN), rug(AT.board - 80, AT.board + 80, 5, 18, BLUE), rug(AT.tavern - 84, AT.tavern + 84, 5, 19, GREEN), rug(AT.map - 100, AT.map + 100, 5, 20, BLUE), rug(AT.yard - 70, AT.yard + 70, 5, 16, RED);
  // 불빛 반사 (바닥)
  for (const [x, col, k, rw] of [[AT.tavern, 0xff8a30, 0.3, 120], ...P.map((p) => [p, 0xffa850, 0.13, 46]), [AT.desk, 0xffc070, 0.1, 120], [AT.board, 0xffc070, 0.1, 120], [AT.appraise, 0xffc070, 0.1, 110], [AT.door, 0xffc070, 0.1, 120]]) for (let y = g + 1; y < g + 70; y++) for (let i = -rw; i <= rw; i++) { const a = (1 - Math.abs(i) / rw) ** 1.4 * (1 - (y - g) / 70) * k; a > 0.01 && blend(x + i, y, col, a * (0.7 + hash(x + i >> 1, y, 3) * 0.3)); }
  // ── 문 (안쪽에서 본 쌍문) ──
  {
    const dx = AT.door, dw = 27, sp = g - 54;
    for (let y = g - 92; y <= g; y++) for (let x = dx - 40; x <= dx + 40; x++) { const i = x - dx, r = y < sp ? Math.hypot(i, y - sp) : Math.abs(i); if (r > 38) continue; if (r > dw + 2) { const an = y < sp ? Math.floor(Math.atan2(y - sp, i) * 6) : Math.floor(y / 9), sm = y < sp ? Math.abs((Math.atan2(y - sp, i) * 6) % 1) < 0.09 : y % 9 === 0; put(x, y, sm ? LIME[4] : T5(LIME, 0.45 - i / 70 + (hash(an, i > 0 ? 1 : 2) - 0.5) * 0.4 - (r < dw + 5 ? 0.8 : 0))); } else put(x, y, r > dw ? 0x120b07 : Math.abs(i) < 1 ? 0x120b07 : T5(OAK, (Math.abs(i) % 7 === 0 ? -0.95 : Math.abs(i) % 7 === 1 ? 0.3 : 0.05) - i / 80 + tx(x, y >> 2, 0.4, 5))); }
    for (const yy of [g - 58, g - 34, g - 12]) R(dx - 25, yy, dx + 25, yy + 3, (x, y) => (Math.abs(x - dx) < 3 ? 0x120b07 : (x - dx) % 8 === 4 && y === yy + 1 ? IRON[0] : IRON[y === yy ? 1 : y === yy + 3 ? 4 : 2]));
    for (const sg of [-1, 1]) { for (let a = 0; a < 20; a++) put(dx + sg * 8 + Math.cos(a / 3) * 4, g - 26 + Math.sin(a / 3) * 5, GOLD[a < 10 ? 0 : 2]); D(dx + sg * 8, g - 32, 2.4, (i, j) => GOLD[i + j < 0 ? 0 : 2]); }
    // 우산꽂이 대신 무기통: 창 · 검
    for (const [x, hh] of [[dx - 78, 50], [dx - 73, 58], [dx - 68, 44], [dx - 64, 54]]) { for (let j = 0; j < hh; j++) put(x + j * 0.05, g - 6 - j, j > hh - 12 ? (j % 2 ? 0xe0dcd4 : 0xb8b4ac) : T5(OAK, 0.2)), put(x + 1 + j * 0.05, g - 6 - j, j > hh - 12 ? 0x7a766e : T5(OAK, -0.5)); }
    for (let j = 0; j < 22; j++) for (let i = -10; i <= 10; i++) put(dx - 71 + i, g - j, j === 4 || j === 17 ? IRON[1] : T5(OAK, 0.4 - i * 0.07 - (i % 5 === 0 ? 0.6 : 0)));
  }
  // ── 접수대: 조각 기둥 천개(지붕) · 서류 칸장 · 계산대 ──
  {
    const dx = AT.desk, x0 = dx - 110, x1 = dx + 110, ct = g - COUNTER_H;
    R(x0 + 10, 182, x1 - 10, g - 2, (x, y) => ((x - x0 - 10) % 25 < 2 || (y - 182) % 17 < 2 ? T5(OAK, (x - x0 - 10) % 25 === 0 || (y - 182) % 17 === 0 ? 0.6 : -0.4) : mix(0x1a1009, 0x3a2412, ((y - 182) % 17) / 17)));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const bx = x0 + 13 + c * 25, by = 182 + r * 17 + 16, kd = Math.floor(hash(r, c, 7) * 3); if (kd === 0) for (let k = 0; k < 6; k++) { const px = bx + 3 + (k % 3) * 7 + (k > 2 ? 3 : 0), py = by - 3 - Math.floor(k / 3) * 5; D(px, py, 2.6, (i, j, d) => (d > 1.8 ? 0xc8a868 : d > 0.9 ? 0xf4e6bc : 0x7a5a2a)); } else if (kd === 1) for (let k = 0, x = bx; k < 5 && x < bx + 20; k++) { const w = 3 + (k % 2), hh = 9 + hash(k, c, r) * 4, col = [0x8a2a22, 0x2a5078, 0x3e643a, 0x7a5426, 0x5a3060][Math.floor(hash(k, r, c + 5) * 5)]; R(x, by - hh, x + w - 1, by - 1, (a, b) => (a === x ? sh(col, 0.3) : a === x + w - 1 ? sh(col, -0.4) : Math.round(b - by + hh) === 2 ? GOLD[1] : col)); x += w; } else for (let k = 0; k < 5; k++) R(bx + 1 + (k % 2), by - 2 - k * 2, bx + 19 - (k % 3), by - 1 - k * 2, () => (k % 3 ? 0xe6d4a8 : 0xf6eccc)); }
    // 천개: 조각 기둥 둘 + 물결 처마
    for (const px of [x0, x1]) { R(px - 5, 178, px + 5, ct, (x, y) => { const u = (x - px) / 5, k = (y + Math.round((x - px) * 1.4) + 60) % 14; return T5(OAK, 0.45 - u * 0.6 + (k < 3 ? -0.5 : k === 3 ? 0.4 : 0)); }); R(px - 8, 174, px + 8, 181, (x, y) => T5(GOLD, y === 174 ? 0.6 : -0.2 - (x - px) / 20)); }
    R(x0 - 12, 164, x1 + 12, 175, (x, y) => T5(OAK, y === 164 ? 1 : y === 175 ? -0.9 : y === 169 ? -0.5 : 0.15 + tx(x >> 1, y, 0.3, 4)));
    for (let x = x0 - 12; x <= x1 + 12; x++) { const d = 5 + Math.round(4 * Math.abs(Math.sin((x - x0) * 0.13))); for (let j = 0; j < d; j++) put(x, 176 + j, j > d - 2 ? T5(GOLD, 0.2) : T5(BLUE, 0.3 - j * 0.1 + Math.sin(x * 0.26) * 0.3)); }
    for (let k = 0; k < 7; k++) { const px = dx - 90 + k * 30; R(px - 5, 165, px + 5, 173, (x, y) => T5([PAL.plank, CLOTH.ochre, IRON, SLATE, LIME, GOLD, [0x6a6478, 0x4e485a, 0x383444, 0x26222e, 0x16141c]][k], y === 165 ? 0.9 : y === 173 ? -0.8 : Math.abs(x - px) === 5 ? -0.5 : y === 169 && Math.abs(x - px) < 3 ? -0.7 : 0.2)); }
    // 계산대
    R(x0 - 2, ct + 4, x1 + 2, g, (x, y) => { const px = (x - x0 + 2) % 37, py = y - ct; return px < 5 || py < 8 || py > 20 ? T5(OAK, (px === 0 || py === 7 ? 0.7 : 0) + tx(x, y, 0.3, 7)) : px === 5 || py === 8 ? OAK[4] : px === 36 || py === 20 ? OAK[1] : T5(OAK, -0.4 + tx(x, y >> 1, 0.35, 3)); });
    R(x0 - 8, ct, x1 + 8, ct + 4, (x, y) => T5(OAK, y === ct ? 1 : y === ct + 4 ? -0.95 : 0.45 + tx(x >> 1, y, 0.25, 2)));
    for (let k = 0; k < 6; k++) { const cx = x0 + 19 + k * 37, cy = ct + 14; for (let j = -4; j <= 4; j++) for (let i = -8; i <= 8; i++) (Math.abs(i) / 8 + Math.abs(j) / 4.4 <= 1) && put(cx + i, cy + j, T5(GOLD, Math.abs(i) / 8 + Math.abs(j) / 4.4 > 0.72 ? 0.3 : -0.4 - (i + j) / 16)); }
    R(dx - 78, ct - 6, dx - 42, ct - 1, (x, y) => (Math.abs(x - dx + 60) < 1 ? 0x8a7048 : y >= ct - 2 ? 0x6a3018 : y === ct - 6 ? 0xfff4d4 : 0xe8d8ac)); R(dx + 26, ct - 10, dx + 44, ct - 1, (x, y) => ((y - ct) % 2 ? 0xd8c498 : 0xf4e8c8)); R(dx - 34, ct - 5, dx - 29, ct - 1, (x) => (x < dx - 32 ? 0x3a4a70 : 0x182034)); for (let k = 0; k < 15; k++) (put(dx - 31 + k * 0.5, ct - 5 - k, 0xf4f0e6), k > 5 && put(dx - 30 + k * 0.5, ct - 5 - k, 0xc0c4cc)); D(dx + 66, ct - 4, 4, (i, j) => (j > 2 ? GOLD[3] : T5(GOLD, 0.4 - (i + j) / 6))); R(dx + 66, ct - 11, dx + 66, ct - 8, () => OAK[2]);
    for (const cx of [x0 + 16, x1 - 16]) { R(cx - 1, ct - 18, cx + 1, ct - 3, (x) => (x < cx ? 0xfff6de : 0xd8c498)); R(cx - 5, ct - 2, cx + 5, ct - 1, (x) => GOLD[x < cx ? 0 : 2]); lights.push([cx, ct - 21, 18, 0xffc060, "candle"]); }
  }
  // ── 의뢰 게시판: 조각 틀 · 빽빽한 종이 · 등 ──
  {
    const bx = AT.board, x0 = bx - 92, x1 = bx + 92, y0 = 178, y1 = g - 22;
    R(x0 - 8, y0 - 7, x1 + 8, y1 + 8, (x, y) => { const e = Math.min(x - x0 + 8, x1 + 8 - x, y - y0 + 7, y1 + 8 - y); return T5(OAK, e === 0 ? -0.8 : e === 1 ? 0.8 : e === 4 ? -0.6 : e > 6 ? -0.9 : 0.15 + (((x + y) >> 1) % 6 < 2 ? 0.15 : 0) + tx(x, y, 0.25, 4)); });
    R(x0, y0, x1, y1, (x, y) => T5(WOODW, 0.55 + ((y - y0) % 11 === 0 ? -1 : 0) + (hash(Math.floor((y - y0) / 11), 4) - 0.5) * 0.3 + tx(x >> 2, y, 0.4, 2) - (y < y0 + 5 ? 0.6 : 0)));
    const pc = [0xd0ac74, 0xeae8cc, 0x8e5c38, 0xf6ecd2, 0xe0dcd4, 0xf0dcae, 0xf8eed6];
    for (let k = 0; k < 24; k++) { const w = 13 + hash(k, 1) * 11, h = 13 + hash(k, 2) * 12, px = x0 + 4 + (k % 8) * 22 + hash(k, 3) * 5, py = y0 + 2 + Math.floor(k / 8) * 17 + hash(k, 4) * 3, c = pc[Math.floor(hash(k, 9) * 7)]; if (py + h > y1 - 1) continue; R(px + 2, py + 2, px + w + 1, py + h + 2, () => 0x1c1008, 0.4); R(px, py, px + w, py + h, (x, y) => (x >= px + w - 0.5 || y >= py + h - 0.5 ? sh(c, -0.3) : y < py + 1 ? sh(c, 0.2) : k % 3 === 0 && y > py + 3 && y < py + h * 0.6 && Math.abs(x - px - w / 2) < w * 0.28 ? mix(c, [0x4a6a8a, 0x8a3a2a, 0x3a5a3a, 0x8a6a2a][(k / 3) % 4 | 0], 0.55 + hash(x >> 1, y >> 1, k) * 0.3) : Math.round(y - py) % 3 === 2 && x > px + 2 && x < px + w - 3 && y > py + 4 ? sh(c, -0.42) : c), 0.5); D(px + w / 2, py + 1, 1.3, (i, j) => (i + j < 0 ? 0xf0ece2 : IRON[3])); hash(k, 6) > 0.5 && D(px + w - 4, py + h - 3, 2.2, (i, j) => sh([0xb03020, 0x2c4a86, 0x3a7a4a, 0xb08020][k % 4], -(i + j) * 0.1)); }
    for (let j = 0; j < 10; j++) R(x0 - 18 + j * 1.4, y0 - 8 - j, x1 + 18 - j * 1.4, y0 - 8 - j, (x) => T5(SLATE, 0.4 - j * 0.04 - (j % 4 === 3 ? 0.5 : 0) + ((x + (Math.floor(j / 4) % 2) * 5) % 10 === 0 ? -0.6 : 0)));
    crest(PB, bx, y0 - 15, 0.85);
    for (const lx of [x0 - 17, x1 + 17]) { R(lx - 1, y0 - 2, lx + 1, y0 + 4, () => IRON[2]); R(lx - 4, y0 + 5, lx + 4, y0 + 16, (x, y) => (Math.abs(x - lx) === 4 || y === y0 + 5 || y === y0 + 16 || x === lx ? IRON[3] : 0xffd070), 0); lights.push([lx, y0 + 11, 26, 0xffb858, "lamp"]); }
    // 앞 긴 의자
    R(bx - 52, g - 13, bx + 52, g - 10, (x, y) => T5(OAK, y === g - 13 ? 1 : y === g - 10 ? -0.8 : 0.1)); for (const lx of [bx - 48, bx + 43]) for (let j = 0; j < 10; j++) R(lx - j * 0.1, g - 9 + j, lx + 5 + j * 0.1, g - 9 + j, (x) => T5(OAK, 0 - (x - lx) * 0.1));
  }
  // ── 감정대 ──
  {
    const dx = AT.appraise, x0 = dx - 88, x1 = dx + 88, ct = g - COUNTER_H;
    for (const sy of [196, 214]) { R(dx - 80, sy, dx + 80, sy + 3, (x, y) => T5(OAK, y === sy ? 0.9 : -0.5)); for (let k = 0, x = dx - 74; x < dx + 74; x += 11 + hash(k, sy) * 5, k++) { const hh = 8 + hash(k, sy, 2) * 6, c = [0x6a4a3a, 0x4a9ab0, 0x8ab84a, 0xc84a4a, 0xe8d8b0, 0x8a5ac0, 0xd8a030][Math.floor(hash(k, sy, 3) * 7)], hw = 2.5 + (k % 3); if (Math.abs(x - dx) < 22) continue; for (let j = 0; j < hh; j++) { const w = j < hh * 0.62 ? hw : j > hh - 2 ? hw * 0.65 : hw * 0.4; R(x - w, sy - 1 - j, x + w, sy - 1 - j, (px) => (j > hh - 2 ? 0x8a5a30 : px < x - w * 0.3 ? mix(c, 0xffffff, 0.5) : px > x + w * 0.5 ? sh(c, -0.4) : c), 0.6); } } }
    // 매달린 말린 약초 · 뼈 · 뿔
    for (const [ox, p] of [[-62, GREEN], [-44, PAL.thatch], [-28, GREEN], [34, RED], [50, GREEN], [66, PAL.thatch]]) { R(dx + ox, 176, dx + ox, 181, () => 0x8a7a50); for (let k = 0; k < 70; k++) { const t = hash(k, ox, 2); put(dx + ox + (hash(k, ox) - 0.5) * (4 + t * 9), 181 + t * 12, T5(p, 0.5 - hash(k, 4) * 1.2)); } }
    R(x0, ct + 4, x1, g, (x, y) => { const px = (x - x0) % 44; return px < 4 ? T5(OAK, px === 0 ? 0.6 : -0.1) : px === 4 ? OAK[4] : T5([0x7a3a52, 0x642c44, 0x4e2036, 0x381626, 0x220c18], 0.2 - (y - ct) / 40 + Math.sin(px * 0.5) * 0.25); });
    R(x0 - 7, ct, x1 + 7, ct + 4, (x, y) => T5(OAK, y === ct ? 1 : y === ct + 4 ? -0.95 : 0.4));
    R(x0 + 8, ct - 1, x1 - 8, ct, (x, y) => T5([0xa0506a, 0x84405a, 0x6a3048, 0x4e2234, 0x32141f], y === ct ? -0.2 : 0.4));
    const sx = dx - 46; R(sx - 1, ct - 22, sx + 1, ct - 2, (x) => GOLD[x < sx ? 0 : x > sx ? 3 : 1]); R(sx - 16, ct - 22, sx + 16, ct - 21, (x, y) => GOLD[y === ct - 22 ? 0 : 2]); for (const d of [-16, 16]) { for (let k = 0; k < 10; k++) (put(sx + d - k * 0.55, ct - 20 + k, 0xa8a294), put(sx + d + k * 0.55, ct - 20 + k, 0x8a8478)); for (let i = -7; i <= 7; i++) for (let j = 0; j < 3 - Math.abs(i) * 0.3; j++) put(sx + d + i, ct - 10 + j, GOLD[j === 0 ? 0 : 2]); } R(sx - 8, ct - 3, sx + 8, ct - 2, (x) => GOLD[x < sx ? 0 : 2]); D(sx, ct - 24, 2, (i, j) => GOLD[i + j < 0 ? 0 : 2]);
    for (let k = 0; k < 26; k++) (put(dx + 56 - k * 0.9, ct - 2 - k, IRON[0]), put(dx + 57 - k * 0.9, ct - 2 - k, IRON[3])); D(dx + 30, ct - 26, 9, (i, j, d) => (d > 7 ? GOLD[i + j < 0 ? 0 : 2] : i + j < -5 ? 0xf4fcff : mix(0xa8d0e0, 0x5a8aa0, (i + j + 8) / 16)), 0.4);
    R(dx + 66, ct - 8, dx + 80, ct - 2, (x, y) => ((x - dx) % 5 === 0 ? OAK[4] : T5(OAK, y === ct - 8 ? 0.8 : 0))); D(dx + 12, ct - 4, 3, (i, j) => T5([0xe0c0ff, 0xb080f0, 0x8050c8, 0x5a3496, 0x381e60], 0.4 - (i + j) / 5), 0.3);
    R(x0 + 12, ct - 18, x0 + 14, ct - 2, (x) => (x < x0 + 13 ? 0xfff6de : 0xd8c498)); lights.push([x0 + 13, ct - 21, 18, 0xffc060, "candle"]);
  }
  // ── 술집: 큰 돌 화덕 + 굴뚝 · 걸린 솥 · 술통 벽 · 탁자 ──
  {
    const fx = AT.tavern;
    for (let y = 163; y <= g; y++) for (let x = fx - 62; x <= fx + 62; x++) { const row = Math.floor((y - 163) / 10), off = (row % 2) * 9, id = Math.floor((x + off) / 18), e = (y - 163) % 10 === 0 || (x + off) % 18 === 0; put(x, y, e ? LIME[4] : T5(LIME, 0.25 + (hash(id, row, 33) - 0.5) * 0.6 - (x - fx) / 130 + tx(x, y, 0.4, 5) - ((y - 163) % 10 > 7 ? 0.35 : 0))); }
    R(fx - 72, 184, fx + 72, 194, (x, y) => T5(OAK, y === 184 ? 1 : y === 194 ? -0.95 : 0.1 + tx(x >> 2, y, 0.4, 2) - (y === 189 ? 0.4 : 0)));
    for (const sg of [-1, 1]) for (let j = 0; j < 18; j++) for (let i = 0; i < 10 - j * 0.45; i++) put(fx + sg * (58 - i), 195 + j, T5(LIME, 0.4 - i * 0.06 - j * 0.03 - (sg > 0 ? 0.3 : 0)));
    for (let y = 198; y <= g; y++) for (let x = fx - 46; x <= fx + 46; x++) { const i = x - fx, f = (ex) => (y > 220 ? Math.abs(i) <= 44 + ex : (i / (44 + ex)) ** 2 + ((220 - y) / (22 + ex)) ** 2 <= 1); if (!f(0)) continue; const glow = Math.max(0, (y - 205) / 50) * Math.max(0, 1 - Math.abs(i) / 48), row = Math.floor(y / 7), e = y % 7 === 0 || (x + (row % 2) * 7) % 14 === 0; B.put(x, y, mix(e ? 0x0c0604 : 0x20120c, 0xc85a18, glow * (f(-5) ? 0.75 : 0.4))); }
    // 장작 · 받침쇠 · 솥
    for (let k = 0; k < 5; k++) { const ly = g - 4 - k * 4, w = 30 - k * 5; for (let i = -w; i <= w; i++) for (let q = 0; q < 5; q++) B.put(fx + i + (k % 2) * 4, ly - q, q === 0 ? 0xf0a050 : hash(i >> 1, k, q) > 0.75 ? 0xff7a20 : T5(OAK, -0.1 - q * 0.2)); for (const ex of [-w, w]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) Math.hypot(i, j) < 2.5 && B.put(fx + ex + (k % 2) * 4 + i, ly - 2 + j, Math.hypot(i, j) < 1.2 ? 0xd88a40 : 0x8a5a2a); }
    R(fx - 1, 200, fx, 216, () => 0x1a1614); for (let j = 0; j < 14; j++) { const w = 10 * Math.sin(0.5 + (j / 14) * 2.2); for (let i = -w; i <= w; i++) B.put(fx + i, 216 + j, j < 2 ? IRON[1] : mix(IRON[3], 0xd86a20, (j / 14) * 0.5 - i / 60)); }
    lights.push([fx, g - 20, 70, 0xff8a30, "hearth"]);
    // 벽난로 선반 위: 술잔 · 초 · 용 머리뼈(길드가 잡은 첫 괴물)
    for (let j = 0; j < 26; j++) { const t = j / 26, w = t < 0.35 ? 11 + t * 8 : 14 - (t - 0.35) * 13; for (let i = -w; i <= w; i++) { const eye = Math.hypot((Math.abs(i) - 6) / 3.2, (j - 9) / 3) < 1, nose = Math.hypot((Math.abs(i) - 2) / 1.3, (j - 20) / 2) < 1; put(fx + i, 156 + j, eye || nose ? 0x1a100a : T5([0xf8f0dc, 0xe4d6b8, 0xc4b290, 0x94825e, 0x5e5038], 0.5 - i / 18 - t * 0.2 - (Math.abs(i) < 1.2 ? 0.3 : 0))); } }
    for (const sg of [-1, 1]) for (let k = 0; k < 26; k++) { const a = fx + sg * (10 + k * 0.9), b = 160 - k * 0.5 - (k > 12 ? (k - 12) ** 1.5 * 0.2 : 0), w = 4 - k * 0.14; for (let q = 0; q < w; q++) put(a, b + q, T5([0xe8dcc0, 0xc4b290, 0x94825e, 0x6a5a40, 0x443824], 0.5 - q * 0.35 - (k % 4 === 0 ? 0.4 : 0))); }
    for (const [ox, c] of [[-60, 0xd8b040], [-50, 0xb0aca0], [46, 0xd8b040], [58, 0x9a6a3a]]) R(fx + ox - 3, 176, fx + ox + 3, 183, (x, y) => (y === 176 ? sh(c, 0.4) : sh(c, -(x - fx - ox) * 0.1)));
    for (const ox of [-36, 34]) { R(fx + ox - 1, 170, fx + ox + 1, 183, () => 0xf4e8c8); lights.push([fx + ox, 167, 15, 0xffc060, "candle"]); }
    // 술통 벽 (화덕 오른쪽)과 선반 (왼쪽)
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const bx = fx + 86 + c * 26, by = 190 + r * 22 + 8; D(bx, by, 11, (i, j, d) => (d > 9.8 ? IRON[i + j < 0 ? 1 : 3] : d > 8.4 ? OAK[3] : T5(OAK, 0.4 - (i + j) / 22 + ((i + 11) % 5 === 0 ? -0.7 : 0)))); R(bx - 1, by + 2, bx + 1, by + 7, () => GOLD[1]); D(bx, by - 4, 2, () => OAK[4]); }
    R(fx + 72, 206, fx + 126, 208, (x, y) => T5(OAK, y === 206 ? 0.7 : -0.6)), R(fx + 72, 228, fx + 126, 230, (x, y) => T5(OAK, y === 228 ? 0.7 : -0.6));
    for (const sy of [200, 220]) { R(fx - 128, sy, fx - 74, sy + 2, (x, y) => T5(OAK, y === sy ? 0.9 : -0.5)); for (let k = 0; k < 6; k++) { const bx = fx - 122 + k * 9, c = [0x3a7a4a, 0x8a3a2a, 0xd8b040, 0x6a4a8a, 0xb0aca0, 0xa8703a][(k + sy) % 6]; R(bx, sy - 9, bx + 4, sy - 1, (x, y) => (y < sy - 6 && (x === bx || x === bx + 4) ? WOODW[3] : x === bx + 1 ? sh(c, 0.4) : c)); } }
    for (const [tx0, tw] of [[fx - 130, 60], [fx + 76, 62]]) { R(tx0, g - 18, tx0 + tw, g - 14, (x, y) => T5(OAK, y === g - 18 ? 1 : y === g - 14 ? -0.9 : 0.15 + tx(x >> 1, y, 0.3, 3))); for (const lx of [tx0 + 6, tx0 + tw - 10]) for (let j = 0; j < 14; j++) R(lx - j * 0.2, g - 13 + j, lx + 4 + j * 0.2, g - 13 + j, (x) => T5(OAK, 0 - (x - lx) * 0.12)); for (const mx of [10, 26, 46]) { R(tx0 + mx, g - 25, tx0 + mx + 5, g - 19, (x) => T5(OAK, 0.5 - (x - tx0 - mx) * 0.2)); R(tx0 + mx - 1, g - 27, tx0 + mx + 6, g - 25, () => 0xfaf4e0); R(tx0 + mx + 6, g - 24, tx0 + mx + 7, g - 21, () => OAK[2]); } D(tx0 + 37, g - 20, 3.4, (i, j) => T5([0xe8a868, 0xc8803e, 0xa4602a, 0x7a431c, 0x502a10], 0.4 - (i + j) / 5)); R(tx0 + 31, g - 19, tx0 + 43, g - 18, () => 0xc8c4b4); }
  }
  // ── 지도 탁자: 벽 큰 지도 · 두꺼운 탁자 · 두루마리 통 · 지구의 ──
  {
    const mx = AT.map, x0 = mx - 84, x1 = mx + 84, ct = g - 22;
    R(mx - 74, 180, mx + 74, 222, (x, y) => { const e = Math.min(x - mx + 74, mx + 74 - x, y - 180, 222 - y); return e < 3 ? T5(OAK, e === 0 ? 0.7 : -0.4) : e < 5 ? 0x8a6a3a : mix(0xe8d2a0, 0xc8a86c, vn(x * 0.05, y * 0.05, 4)); });
    for (let k = 0; k < 46; k++) { const x = mx - 64 + hash(k, 1) * 128, y = 188 + hash(k, 2) * 28; hash(k, 3) > 0.5 ? [-2, -1, 0, 1, 2].forEach((i) => put(x + i, y - 2 + Math.abs(i), 0x7a5a34)) : [0, 1].forEach((j) => [-j, 0, j].forEach((i) => put(x + i, y + j, 0x7a8448))); }
    for (const [dx, c] of [[-46, 0xc04030], [4, 0x4a7ac0], [38, 0x5aa05a]]) { R(mx + dx, 192, mx + dx, 204, () => 0x3a2416); R(mx + dx + 1, 192, mx + dx + 7, 197, () => c); }
    R(x0, ct + 4, x1, g, (x, y) => ((x - x0) % 42 < 5 ? T5(OAK, (x - x0) % 42 === 0 ? 0.6 : -0.2) : y > g - 5 ? OAK[3] : T5(OAK, -0.5 + tx(x, y, 0.3, 4)))), R(x0 - 8, ct, x1 + 8, ct + 4, (x, y) => T5(OAK, y === ct ? 1 : y === ct + 4 ? -0.95 : 0.4));
    R(mx - 54, ct - 2, mx + 40, ct - 1, (x, y) => (y === ct - 2 ? 0xf4e4bc : 0xc8ac74)); for (const dx of [-34, -8, 16]) { R(mx + dx, ct - 13, mx + dx + 1, ct - 2, () => 0x5a3a20); R(mx + dx + 2, ct - 13, mx + dx + 7, ct - 9, () => (dx < -20 ? 0xc04030 : dx < 0 ? 0x4a7ac0 : 0xd8a830)); }
    D(mx + 62, ct - 13, 10, (i, j, d) => (d > 9 ? GOLD[i + j < 0 ? 0 : 2] : mix((vn((i + 20) * 0.3, (j + 20) * 0.3, 5) > 0.5 ? 0x7a9a5a : 0x4a7aa8), 0x1a2430, (i + j + 10) / 34))), R(mx + 56, ct - 3, mx + 68, ct - 1, (x) => GOLD[x < mx + 62 ? 1 : 3]);
    for (let j = 0; j < 26; j++) for (let i = -8; i <= 8; i++) put(x0 - 24 + i, g - j, j === 4 || j === 21 ? IRON[1] : T5(OAK, 0.4 - i * 0.08 - (i % 5 === 0 ? 0.5 : 0))); for (const [dx, hh] of [[-5, 16], [0, 22], [5, 13]]) R(x0 - 26 + dx, g - 26 - hh, x0 - 23 + dx, g - 26, (x, y) => (y < g - 25 - hh + 2 ? 0xa88a54 : x === x0 - 26 + dx ? 0xfaf0d0 : 0xdcc48c));
    R(x0 + 12, ct - 17, x0 + 14, ct - 1, (x) => (x < x0 + 13 ? 0xfff6de : 0xd8c498)); lights.push([x0 + 13, ct - 20, 18, 0xffc060, "candle"]);
  }
  // ── 승급장 문가: 무기 걸이 · 과녁 ──
  {
    const yx = AT.yard;
    for (const px of [yx - 122, yx + 112]) { for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) { const d = Math.hypot(i, j); d <= 13 && put(px + i, 206 + j, d > 11.6 ? OAK[3] : Math.floor(d / 3) % 2 ? 0xe8dcc0 : 0xb04030); } R(px - 1, 219, px + 1, g, () => OAK[2]); }
    for (const [dx, hh] of [[-104, 40], [-99, 48], [-94, 36]]) for (let j = 0; j < hh; j++) (put(yx + dx, g - j, j > hh - 12 ? 0xe0dcd4 : OAK[1]), put(yx + dx + 1, g - j, j > hh - 12 ? 0x8a867e : OAK[3]));
  }
  // ── 명패 벽 ──
  {
    const x0 = AT.wall - 45, x1 = AT.wall + 45, y0 = 172, y1 = 232;
    R(x0 - 5, y0 - 5, x1 + 5, y1 + 5, (x, y) => { const e = Math.min(x - x0 + 5, x1 + 5 - x, y - y0 + 5, y1 + 5 - y); return T5(GOLD, e === 0 ? -0.9 : e === 1 ? 0.6 : e > 3 ? -0.8 : -0.1); });
    R(x0, y0, x1, y1, (x, y) => T5(RED.map((c) => sh(c, -0.3)), 0.1 + tx(x, y, 0.4, 4) + (((x + y) % 10 === 0 || (x - y + 900) % 10 === 0) ? 0.2 : 0)));
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const px = x0 + 3 + c * 15, py = y0 + 3 + r * 11.4, dead = hash(r, c, 8) > 0.8, p = dead ? [0x4a4644, 0x3a3634, 0x2a2624, 0x1e1a18, 0x120e0c] : [GOLD, LIME, SLATE, CLOTH.ochre, PAL.plank][r]; R(px, py, px + 12, py + 8, (x, y) => (y < py + 1 ? p[0] : y > py + 7 || x > px + 11.4 ? p[4] : (Math.round(y - py) === 3 || Math.round(y - py) === 5) && x > px + 2 && x < px + 10 ? p[3] : p[1])); }
    R(x0 - 8, y1 + 9, x1 + 8, y1 + 12, (x, y) => T5(OAK, y === y1 + 9 ? 1 : -0.4));
    for (let k = 0; k < 6; k++) { const cx = x0 + 6 + k * 16, hh = 4 + hash(k, 2) * 6; R(cx - 1, y1 + 9 - hh, cx + 1, y1 + 8, () => 0xf4e8c8); k % 2 === 0 && lights.push([cx, y1 + 5 - hh, 12, 0xffb850, "candle"]); }
  }
  // ── 기둥 (돌 받침 · 나선 조각 · 금 띠 · 머리 장식) ──
  for (const px of P) {
    R(px - 13, 14, px + 13, g, (x, y) => { const u = (x - px) / 13; let v = 0.5 - u * 0.85 + tx(x, y >> 2, 0.3, 7); Math.abs(u) > 0.88 && (v -= 0.5); const k = (y + Math.round((x - px) * 1.1) + 200) % 26; y > 34 && y < g - 46 && (k < 2 ? (v -= 0.8) : k === 2 && (v += 0.4)); return T5(OAK, v); });
    for (const [y0, hh, ex, p] of [[14, 14, 7, OAK], [28, 4, 4, GOLD], [146, 4, 2, GOLD], [164, 6, 4, OAK], [g - 46, 4, 2, GOLD], [g - 42, 42, 6, LIME], [g - 10, 10, 10, LIME]]) R(px - 13 - ex, y0, px + 13 + ex, y0 + hh, (x, y) => T5(p, (y === y0 ? 0.9 : y === y0 + hh ? -0.95 : 0.2) - (x - px) / 26 + (p === LIME ? tx(x, y, 0.4, 5) - ((y - y0) % 14 === 13 ? 0.7 : 0) : 0)));
    for (let j = 0; j < 12; j++) R(px - 4 + Math.floor(j / 5), 180 + j, px + 4 - Math.floor(j / 5), 180 + j, (x) => IRON[x < px ? 1 : 3]);
    R(px - 1, 192, px + 1, 204, () => IRON[2]), R(px - 4, 203, px + 4, 205, () => IRON[3]);
    lights.push([px, 173, 36, 0xff9a40, "torch"]);
    bannerV(PB, px - 8, 48, 17, 62, px % 640 === 0 ? BLUE : RED, px);
  }
  // ── 샹들리에: 두 겹 쇠 고리 + 초 ──
  for (const c of BAYS) for (const x of [c - 54, c + 54]) {
    for (let y = 16; y < 46; y++) for (const q of [0, 1]) put(x + q, y, y % 5 < 3 ? IRON[q ? 2 : 0] : IRON[4], 0.4);
    for (const [ry, rw, n] of [[60, 21, 4]]) {
      for (let i = -rw; i <= rw; i++) { const yy = ry + Math.round((1 - (i / rw) ** 2) * 5); for (let q = 0; q < 4; q++) put(x + i, yy + q, q === 0 ? IRON[0] : q === 1 ? GOLD[i % 9 === 0 ? 0 : 2] : IRON[3], 0.4); const yb = ry - Math.round((1 - (i / rw) ** 2) * 4); put(x + i, yb, IRON[3], 0.6); }
      for (const sg of [-1, 1]) for (let k = 0; k < 24; k++) put(x + sg * (rw * k) / 24, 34 + ((ry - 34) * k) / 24, k % 3 ? IRON[2] : IRON[0], 0.4);
      for (let k = 0; k < n; k++) { const ox = -rw + 4 + ((rw * 2 - 8) * k) / (n - 1), yy = ry + Math.round((1 - (ox / rw) ** 2) * 5); R(x + ox - 3, yy - 2, x + ox + 3, yy - 1, () => GOLD[1], 0.3); R(x + ox - 1, yy - 10, x + ox + 1, yy - 3, (a) => (a < x + ox ? 0xfff6de : 0xd8c8a0), 0.2); lights.push([x + ox, yy - 13, 15, 0xffc868, "candle"]); }
    }
  }
  return { c: B.toCanvas(), w: W, h: H, lights };
}
// 홀 앞쪽(카메라 가까이) 어두운 물건들: 술통 · 탁자와 촛불 · 난간 · 매달린 사슬 (시차 1.25배)
export const FG_W = 2900;
export function hallFront() {
  const W = FG_W, H = 120, B = G3.buffer(W, H, !1), lights = [], g = H - 1;
  const C = [0x3a281a, 0x2a1c12, 0x1e140c, 0x140d08, 0x0c0705];
  const R = (x0, y0, x1, y1, f) => { for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) B.put(x, y, f(x, y)); };
  const barrel = (x, w, h) => { for (let j = 0; j < h; j++) { const hw = w / 2 - Math.abs(j - h / 2) ** 2 * 0.004; for (let i = -hw; i <= hw; i++) { const hoop = Math.abs(j - h * 0.2) < 2 || Math.abs(j - h * 0.8) < 2; B.put(x + i, g - j, hoop ? (i < -hw * 0.5 ? 0x5a544c : 0x2a2622) : T5(C, 0.7 - (i + hw) / hw * 0.9 - (Math.round(i + 60) % 9 === 0 ? 0.6 : 0) + (j > h - 3 ? 0.7 : 0))); } } };
  const table = (x, w, h) => { R(x, g - h, x + w, g - h + 6, (a, y) => T5(C, y === Math.round(g - h) ? 1 : y > g - h + 4 ? -0.9 : 0.4 + tx(a >> 2, y, 0.4, 2))); for (const lx of [x + 10, x + w - 22]) R(lx, g - h + 7, lx + 12, g, (a) => T5(C, 0.3 - (a - lx) * 0.08)); };
  const candle = (x, y, hh) => { R(x - 2, y - hh, x + 2, y, (a) => (a < x ? 0xe8d8b0 : 0xa8946a)); R(x - 7, y - 2, x + 7, y, (a) => (a < x ? 0xa8842e : 0x5a4414)); lights.push([x, y - hh - 4, 34, 0xffb850]); };
  const mug = (x, y) => { R(x, y - 13, x + 10, y, (a) => T5(C, 0.9 - (a - x) * 0.16)); R(x - 1, y - 16, x + 11, y - 13, () => 0x8a8270); };
  for (let k = 0, x = 30; x < W - 160; k++) {
    const t = Math.floor(hash(k, 5) * 3);
    if (t === 0) (barrel(x + 26, 46, 62), barrel(x + 70, 42, 50), (x += 110));
    else if (t === 1) (table(x, 150, 48), candle(x + 40, g - 49, 18), mug(x + 78, g - 49), mug(x + 104, g - 49), candle(x + 126, g - 49, 11), (x += 180));
    else { R(x, g - 44, x + 110, g - 40, (a, y) => T5(C, y === g - 44 ? 0.9 : 0)); for (let q = 0; q < 10; q++) R(x + 4 + q * 11, g - 39, x + 8 + q * 11, g, (a) => T5(C, 0.5 - (a - x - 4 - q * 11) * 0.3)); for (const px of [x - 4, x + 106]) R(px, g - 56, px + 9, g, (a) => T5(C, 0.8 - (a - px) * 0.14)); x += 140; }
    x += 70 + hash(k, 6) * 150;
  }
  return { c: B.toCanvas(), w: W, h: H, lights };
}

// 시설 건물 3판(hubpaint4.js)에서 함께 쓰는 붓
export { roof, beam, diaWin, ivy, rect, DARK, OAK, IRON, PLASTER, SLATE, GOLD, BLUE, RED, GREEN, LIME };
