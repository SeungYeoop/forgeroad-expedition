// 모험가 길드 그림 (2026-11-30): 거점 바깥 건물 · 걸어 다니는 홀 실내
//   hubpaint.js의 팔레트와 붓 질감을 그대로 쓴다. 빛은 왼쪽 위(바깥) · 화덕과 촛불(안)
import * as G3 from "./bg3d.js";
import { mix, sh, hash, vn } from "./bgart.js";
import { art, PAL, T5, tx, TT, barrelB, crateB } from "./hubpaint.js";
import { fieldstone, glowWin, lanternB, log, rope, fire, CLOTH } from "./hubpaint2.js";

const DARK = PAL.bark.map((c) => sh(c, -0.28));
const IRON = [0x9a968c, 0x76726a, 0x58544e, 0x3e3a36, 0x26241f];
const PLASTER = [0xf0e2c4, 0xdcc9a4, 0xc0aa86, 0x9c8868, 0x6e5e48];
const SLATE = [0x8a949a, 0x6c767e, 0x525c66, 0x3c454e, 0x262c34];
const GOLD = [0xf6dc80, 0xd8ac48, 0xa87c2c, 0x74521c, 0x48320f];
const BLUE = [0x7a96b4, 0x587694, 0x405a78, 0x2c4058, 0x1c2a3c];
const rect = (B, x0, y0, x1, y1, f) => { for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) B.put(x, y, f(x, y)); };
const beam = (B, x0, y0, x1, y1, w = 3) => {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)), hz = Math.abs(x1 - x0) > Math.abs(y1 - y0);
  for (let k = 0; k <= n; k++) for (let q = 0; q < w; q++) {
    const x = Math.round(x0 + ((x1 - x0) * k) / n + (hz ? 0 : q)), y = Math.round(y0 + ((y1 - y0) * k) / n + (hz ? q : 0));
    B.put(x, y, T5(DARK, (q === 0 ? 0.35 : q === w - 1 ? -0.6 : -0.1) + tx(x, y, 0.3, 8)));
  }
};
// 너와 지붕 면 (사다리꼴): 줄마다 어긋난 돌기와
function roof(B, cx, yTop, yEave, hw0, hw1, seed = 1, pal = SLATE) {
  for (let y = yTop; y <= yEave; y++) {
    const t = (y - yTop) / (yEave - yTop), hw = hw0 + (hw1 - hw0) * Math.pow(t, 0.92);
    for (let x = Math.round(cx - hw); x <= cx + hw; x++) {
      const row = Math.floor((y - yTop) / 5), w = 8, off = (row % 2) * 4 + Math.floor(hash(row, seed) * 3), seam = (x + off + 4000) % w === 0, lip = (y - yTop) % 5 === 4;
      const u = (x - cx) / Math.max(1, hw), st = hash(Math.floor((x + off + 4000) / w), row, seed);
      B.put(x, y, T5(pal, 0.3 - u * 0.5 + t * 0.12 + (st - 0.5) * 0.4 + (seam ? -0.5 : 0) + (lip ? -0.6 : 0) + tx(x, y, 0.3, seed)));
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
    B.put(cx + i, cy + j, e < 1.6 || j < -H + 2 ? T5(GOLD, 0.4 - (i + j) / (28 * s)) : T5(BLUE, 0.35 - i / (18 * s) - j / (40 * s)));
  }
  for (let k = -8 * s; k <= 8 * s; k++) for (const sg of [-1, 1]) {
    const x = cx + sg * k * 0.62, y = cy + k * 0.9;
    B.put(x, y, k > 4 * s ? GOLD[2] : 0xe8e4da), B.put(x + 1, y, k > 4 * s ? GOLD[3] : 0xa8a49c);
    Math.abs(k - 4 * s) < 1 && [-2, -1, 1, 2].forEach((d) => B.put(x + d * 0.9, y - sg * d * 0.6, GOLD[1]));
  }
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) Math.abs(i) + Math.abs(j) <= 2 && B.put(cx + i, cy - 9 * s + j, i + j < 0 ? GOLD[0] : GOLD[1]);
}
function bannerV(B, x, y, w, h, pal = CLOTH.blue) {
  rect(B, x - 2, y - 2, x + w + 1, y - 1, (a) => T5(DARK, a < x + w / 2 ? 0.4 : -0.2));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const cutD = h - 6 + Math.abs(i - w / 2) * 0.9;
    if (j > cutD) continue;
    const e = i === 0 || i === w - 1;
    B.put(x + i, y + j, e ? T5(GOLD, 0.1) : T5(pal, 0.35 - i / w * 0.5 + Math.sin(i * 0.9 + j * 0.12) * 0.25 - (j < 4 ? 0.4 : 0)));
  }
  // 금실 별
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h * 0.45);
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) (Math.abs(i) + Math.abs(j) <= 3 && (Math.abs(i) < 2 || Math.abs(j) < 2)) && B.put(cx + i, cy + j, T5(GOLD, 0.3 - (i + j) / 8));
}

// ── 거점 바깥 건물 ──
//   막돌 1층 · 내민 회벽 목골 2층 · 돌기와 큰 박공 + 왼쪽 종탑 · 아치 쌍문 위 문장 · 깃발 둘 · 마당 의뢰판 · 굴뚝
export const guildHouse = () => art(300, 226, (B, L) => {
  const g = 225, X0 = 62, X1 = 262, F1 = g - 5, F2 = g - 62, TOP = g - 108, cx = (X0 + X1) / 2;
  // ── 종탑 (왼쪽, 건물 뒤) ──
  {
    const tx0 = 30, tx1 = 76, tTop = 62;
    fieldstone(B, tx0, tTop + 40, tx1, g, 51);
    rect(B, tx0 - 3, tTop + 36, tx1 + 3, tTop + 41, (x, y) => T5(PAL.stone, y === tTop + 36 ? 0.6 : y === tTop + 41 ? -0.8 : 0.1 - (x - tx0) / 90 + tx(x, y, 0.4, 2)));
    // 종 칸: 네 기둥 사이 어두운 속 + 놋쇠 종
    rect(B, tx0, tTop + 6, tx1, tTop + 35, (x, y) => mix(0x2a2018, 0x4a3a2c, (y - tTop) / 40));
    for (const px of [tx0, tx0 + 14, tx1 - 17, tx1 - 3]) beam(B, px, tTop + 4, px, tTop + 35, 4);
    const bx = Math.round((tx0 + tx1) / 2), by = tTop + 10;
    for (let j = 0; j < 16; j++) { const hw = 3 + (j / 16) ** 1.6 * 6; for (let i = -Math.round(hw); i <= hw; i++) B.put(bx + i, by + j, T5(GOLD, 0.5 - i / hw * 0.8 - (j === 15 ? 0.5 : 0))); }
    B.put(bx, by + 16, GOLD[3]), B.put(bx, by + 17, GOLD[2]), B.put(bx + 1, by + 17, GOLD[3]);
    for (let j = 0; j < 8; j++) for (const sgn of [-1, 1]) B.put(bx + sgn * (9 + j), tTop + 34 - j, T5(DARK, -0.1));
    beam(B, tx0 - 2, tTop + 3, tx1 + 2, tTop + 3, 4);
    roof(B, bx, 14, tTop + 2, 1, 32, 5);
    rect(B, bx - 32, tTop + 3, bx + 32, tTop + 4, () => SLATE[4]);
    // 풍향기
    for (let j = 0; j < 13; j++) B.put(bx, 13 - j, IRON[2]);
    for (let i = -6; i <= 6; i++) B.put(bx + i, 4, i > 3 ? IRON[0] : IRON[2]);
    for (let j = -2; j <= 2; j++) B.put(bx - 5 - Math.abs(j) / 2, 4 + j, IRON[1]);
    glowWin(B, L, bx - 4, tTop + 54, 8, 14, 0xffc060, 1);
    // 담쟁이
    for (let k = 0; k < 190; k++) { const y = g - hash(k, 3) * 78, x = tx0 + hash(k, 4) ** 1.7 * 26 - 2; for (let q = 0; q < 3; q++) B.put(x + q - 1, y + (q === 1 ? -1 : 0), T5(PAL.green, 0.4 - hash(k, 5) * 1.1)); }
  }
  // ── 본채 ──
  fieldstone(B, X0, F2 + 2, X1, g, 61, () => !0, (x, y) => (y < F2 + 10 ? -0.55 : 0));
  // 모서리 다듬돌
  for (let y = F2 + 4, k = 0; y < g - 4; y += 9, k++) for (const [ex, dir] of [[X0, 1], [X1, -1]]) { const w = k % 2 ? 12 : 8; rect(B, dir > 0 ? ex - 2 : ex - w, y, dir > 0 ? ex + w : ex + 2, y + 7, (x, yy) => T5(PAL.stone, yy === y ? 0.75 : yy === y + 7 ? -0.9 : 0.4 + tx(x, yy, 0.35, 3))); }
  // 2층 회벽 + 목골 (양쪽 8 내밈)
  const ux0 = X0 - 8, ux1 = X1 + 8;
  rect(B, ux0, TOP, ux1, F2, (x, y) => TT(PLASTER, 0.3 - ((x - ux0) / (ux1 - ux0)) * 0.5 - (y - TOP < 5 ? 0.7 : 0), x, y, 0.4, 6));
  for (const y of [TOP, F2 - 2]) beam(B, ux0, y, ux1, y, 4);
  const posts = [ux0, ux0 + 34, ux0 + 70, cx - 24, cx + 22, ux1 - 72, ux1 - 36, ux1 - 2];
  for (const x of posts) beam(B, x, TOP, x, F2, 3);
  beam(B, ux0, F2 - 2, ux0 + 34, TOP + 3), beam(B, ux1 - 36, TOP + 3, ux1, F2 - 2);
  for (const [a, b] of [[ux0 + 34, ux0 + 70], [ux1 - 72, ux1 - 36]]) beam(B, a, F2 - 13, b, F2 - 13, 2);
  // 까치발 (조각한 용머리 없이 소박한 곡선)
  for (const x of [X0 + 4, X0 + 46, X0 + 92, X1 - 94, X1 - 48, X1 - 8]) for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) i <= 4 - j * 0.4 && B.put(x + i, F2 + 2 + j, T5(DARK, 0.2 - j * 0.1 - i * 0.12));
  // 2층 창 넷 (덧문 · 화분) + 가운데 큰 격자창
  for (const wx of [ux0 + 46, ux1 - 60]) {
    glowWin(B, L, wx, TOP + 12, 13, 19, 0xffc458, 0);
    for (const sx of [wx - 7, wx + 14]) rect(B, sx, TOP + 11, sx + 5, TOP + 31, (x, y) => T5(BLUE, 0.2 - (x - sx) * 0.12 - ((y - TOP) % 5 === 0 ? 0.55 : 0)));
    rect(B, wx - 3, TOP + 33, wx + 16, TOP + 35, (x, y) => T5(PAL.plank, y === TOP + 33 ? 0.5 : -0.4));
    for (let i = -2; i < 16; i += 2) (B.put(wx + i, TOP + 31, hash(i, wx) > 0.5 ? 0xe86a4a : 0xf0e0b0), B.put(wx + i + 1, TOP + 32, PAL.green[1]));
  }
  for (const wx of [ux0 + 12, ux1 - 22]) glowWin(B, L, wx, TOP + 14, 9, 15, 0xffb850, 0);
  for (let k = 0; k < 3; k++) glowWin(B, L, Math.round(cx - 19 + k * 14), TOP + 9, 10, 24, 0xffd078, 1);
  // ── 지붕: 가로 긴 돌기와 + 가운데 박공 ──
  const RT = TOP - 46;
  roof(B, cx, RT, TOP + 1, 96, 126, 9);
  rect(B, cx - 97, RT - 3, cx + 97, RT, (x, y) => T5(SLATE, y === RT - 3 ? 0.8 : (x >> 3) % 2 ? 0.1 : -0.4));
  rect(B, cx - 127, TOP + 2, cx + 127, TOP + 4, (x, y) => T5(DARK, y === TOP + 2 ? 0.1 : -0.8));
  // 굴뚝 (오른쪽)
  fieldstone(B, X1 - 34, RT - 24, X1 - 18, RT + 20, 71);
  rect(B, X1 - 36, RT - 27, X1 - 16, RT - 24, (x, y) => T5(PAL.stone, y === RT - 27 ? 0.7 : -0.4));
  // 가운데 박공 (회벽 · 목골 · 문장)
  {
    const gy0 = RT - 32, gy1 = TOP + 1, hw1 = 44;
    for (let y = gy0 + 6; y <= gy1; y++) { const hw = ((y - gy0) / (gy1 - gy0)) * hw1 - 4; for (let x = Math.round(cx - hw); x <= cx + hw; x++) B.put(x, y, TT(PLASTER, 0.2 - (x - cx) / 120 - (hw - Math.abs(x - cx) < 5 ? 0.6 : 0), x, y, 0.4, 12)); }
    for (const sg of [-1, 1]) for (let k = 0; k <= gy1 - gy0 + 3; k++) { const hw = (k / (gy1 - gy0)) * hw1; for (let q = 0; q < 6; q++) B.put(cx + sg * (hw - q + 3), gy0 + k, q < 2 ? T5(SLATE, sg < 0 ? 0.5 : -0.2) : T5(DARK, (sg < 0 ? 0.2 : -0.3) - q * 0.12)); }
    beam(B, cx - 34, gy1 - 8, cx + 34, gy1 - 8, 3);
    beam(B, cx - 1, gy0 + 8, cx - 1, gy0 + 26, 3);
    for (let k = 0; k < 10; k++) for (let q = 0; q < 3; q++) (B.put(cx - k + q - 1, gy0 - k + 2, T5(DARK, 0.2)), B.put(cx + k - q + 1, gy0 - k + 2, T5(DARK, -0.3)));
    crest(B, cx, gy0 + 46, 1.15);
  }
  // ── 1층: 아치 쌍문 ──
  {
    const dw = 22, dh = 42, spring = F1 - dh + 20;
    for (let y = F1 - dh - 8; y <= F1; y++) for (let x = cx - dw - 8; x <= cx + dw + 8; x++) {
      const i = x - cx, inO = y >= spring ? Math.abs(i) <= dw + 7 : Math.hypot(i, (y - spring) * 1.0) <= dw + 7, inI = y >= spring ? Math.abs(i) <= dw : Math.hypot(i, y - spring) <= dw;
      if (!inO) continue;
      if (!inI) { const a = y >= spring ? Math.floor((y - spring) / 7) : Math.floor(Math.atan2(y - spring, i) * 5); const e = y >= spring ? (y - spring) % 7 === 0 : Math.abs((Math.atan2(y - spring, i) * 5) % 1) < 0.1; B.put(x, y, e ? T5(PAL.stone, -0.9) : T5(PAL.stone, 0.45 + (hash(a, i > 0 ? 1 : 2) - 0.5) * 0.4 - i / 60)); continue; }
      const lf = i < 0 ? i + dw : i, pl = Math.abs(lf) % 5;
      let v = 0.15 + (pl === 0 ? -0.8 : 0) - i / 60 + tx(x, y >> 1, 0.35, 14);
      (Math.abs(i) < 1 || (i === 1)) && (v = -1);
      B.put(x, y, T5(PAL.plank, v));
    }
    for (const yy of [F1 - 33, F1 - 10]) for (let i = -dw + 1; i < dw; i++) Math.abs(i) > 2 && (B.put(cx + i, yy, IRON[1]), B.put(cx + i, yy + 1, IRON[3]), Math.abs(i) % 6 === 3 && B.put(cx + i, yy, 0xd8d4c8));
    for (const sg of [-1, 1]) for (let a = 0; a < 12; a++) B.put(cx + sg * 5 + Math.cos(a / 2) * 2, F1 - 20 + Math.sin(a / 2) * 3, IRON[0]);
    // 문 틈으로 새는 불빛 · 돌계단
    for (let y = F1 - 24; y < F1; y++) B.put(cx, y, 0xffc870);
    L.push([cx, F1 - 12, 20, 0xffb050]);
    for (let s = 0; s < 2; s++) rect(B, cx - dw - 8 + s * 4, F1 + 1 - s * 2 + 0, cx + dw + 8 - s * 4, F1 + 3 - s * 2, (x, y) => T5(PAL.stone, y === F1 + 1 - s * 2 ? 0.7 : -0.2 + tx(x, y, 0.4, 5)));
    for (const sg of [-1, 1]) { const lx = cx + sg * (dw + 16); rect(B, lx - 1, F1 - 40, lx + 1, F1 - 37, () => IRON[3]); lanternB(B, L, lx, F1 - 36); }
  }
  // 깃발 (문 양옆 2층에서 1층으로 늘어뜨림)
  bannerV(B, Math.round(cx - 56), F2 + 6, 13, 38, BLUE), bannerV(B, Math.round(cx + 44), F2 + 6, 13, 38, BLUE);
  // 1층 창 (굵은 쇠격자)
  for (const wx of [X0 + 14, X1 - 30]) { glowWin(B, L, wx, F2 + 18, 16, 18, 0xffb850, 1); rect(B, wx - 3, F2 + 37, wx + 18, F2 + 39, (x, y) => T5(PAL.stone, y === F2 + 37 ? 0.7 : -0.4)); }
  // ── 마당: 의뢰판(오른쪽) · 무기 걸이 · 통 · 짐 ──
  {
    const bx = 272, by = g - 46;
    for (const px of [bx - 14, bx + 14]) log(B, px, by - 2, px, g, 1.8, 3);
    rect(B, bx - 18, by, bx + 18, by + 26, (x, y) => T5(PAL.plank, 0.15 - ((x - bx + 18) % 7 === 0 ? 0.6 : 0) + tx(x, y, 0.4, 6) - (y === by + 26 ? 0.6 : 0)));
    for (let j = 0; j < 7; j++) rect(B, bx - 22 + j, by - 1 - j, bx + 22 - j, by - 1 - j, (x) => T5(SLATE, 0.3 - j * 0.06 + ((x + j) % 6 === 0 ? -0.5 : 0)));
    for (const [px, py, w, h, c] of [[-15, 3, 9, 11, 0], [-4, 5, 8, 9, 1], [6, 2, 10, 12, 2], [-12, 16, 8, 8, 2], [0, 16, 9, 9, 0], [11, 16, 6, 8, 1]]) rect(B, bx + px, by + py, bx + px + w - 1, by + py + h - 1, (x, y) => (y === by + py + h - 1 || x === bx + px + w - 1 ? 0xa88c60 : (y - by - py) % 3 === 2 && x > bx + px && x < bx + px + w - 2 ? 0x8a7048 : [0xecdcb4, 0xe0cc9c, 0xf0e4c4][c]));
  }
  barrelB(B, 92, g), barrelB(B, 78, g), crateB(B, 102, g, 11);
  // 기대 세운 창 · 방패
  for (let k = 0; k < 44; k++) B.put(226 + k * 0.12, g - k, k > 37 ? IRON[0] : T5(DARK, 0.3)), B.put(227 + k * 0.12, g - k, k > 37 ? IRON[2] : T5(DARK, -0.3));
  for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const d = Math.hypot(i, j); d <= 9 && B.put(238 + i, g - 9 + j, d > 7.8 ? IRON[1] : d < 2 ? IRON[0] : T5(BLUE, 0.3 - (i + j) / 16 + ((i > 0) !== (j > 0) ? 0.3 : -0.2))); }
});

// ── 홀 실내 (1480 × 360) ──────────────────────────────
//   나무 판벽 + 굵은 조각 기둥 · 2층 난간 · 들보 천장 · 쇠 촛대 샹들리에 · 격자창 빛 · 화덕 · 술집 · 게시판 · 접수대 · 감정대 · 명패 벽
export const HALL_W = 1480, HALL_GY = 252, COUNTER_H = 22;
export const HALL_AT = { door: 92, desk: 386, board: 664, appraise: 930, tavern: 1180, yard: 1400 };
const WALL = [0x8e6542, 0x704d32, 0x573b26, 0x3f2a1b, 0x281a10];
export function hallCanvas() {
  const W = HALL_W, H = 360, g = HALL_GY, lights = [];
  const B = G3.buffer(W, H, !1);
  const warm = []; // [x, y, r, 세기] 벽에 번지는 불빛
  for (const x of [210, 520, 800, 1060, 1300]) warm.push([x, 92, 150, 0.5]);
  warm.push([1130, g - 30, 150, 0.85], [HALL_AT.desk, g - 70, 100, 0.4], [HALL_AT.appraise, g - 70, 90, 0.4]);
  const lum = (x, y) => { let s = 0; for (const [a, b, r, k] of warm) { const d = Math.hypot(x - a, (y - b) * 1.15) / r; d < 1 && (s += k * (1 - d) ** 1.6); } return Math.min(1, s); };
  const put = (x, y, c, k = 1) => { x = Math.round(x), y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const l = lum(x, y); B.put(x, y, mix(sh(c, -0.2 * k * (1 - l)), 0xffa048, l * 0.14 * k)); };
  const R = (x0, y0, x1, y1, f, k) => { for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) put(x, y, f(x, y), k); };
  // 벽: 위층은 세로 판자, 아래층은 막돌 위 판자
  R(0, 0, W - 1, g, (x, y) => {
    const b = Math.floor(x / 9), px = x % 9;
    let v = (hash(b, y > 150 ? 2 : 1) - 0.5) * 0.45 + tx(x, y >> 2, 0.45, 5) + (px === 0 ? -0.9 : px === 1 ? 0.25 : 0) - Math.max(0, 0.6 - y / 90) - (y > 150 && y < 166 ? 0.5 : 0);
    (y + b * 37) % 83 === 0 && px > 1 && (v -= 0.6);
    return T5(WALL, v);
  });
  // 아래층 벽 밑단 막돌
  {
    let y = g, row = 0;
    while (y > g - 30) { const rh = 8 + Math.floor(hash(row, 91) * 3); let x = -Math.floor(hash(row, 92) * 12), k = 0; while (x < W) { const sw = 12 + Math.floor(hash(row, k, 93) * 12), t = (hash(k, row, 94) - 0.5) * 0.5; R(x, y - rh, x + sw - 1, y, (px, py) => { const a = (px - x - sw / 2) / (sw / 2), b = (py - y + rh / 2) / (rh / 2); return a ** 6 + b ** 6 > 0.85 ? PAL.stone[4] : T5(PAL.stone, -0.1 + (-a * 0.3 - b * 0.5) * 0.6 + t + tx(px, py, 0.4, 3)); }); x += sw, k++; } y -= rh + 1, row++; }
  }
  // 격자 창 (2층) + 비스듬한 빛줄기
  const win = (wx, wy, w, h) => {
    R(wx - 4, wy - 4, wx + w + 3, wy + h + 4, (x, y) => T5(DARK, x < wx ? 0.4 : y < wy ? 0.5 : -0.3));
    for (let y = wy; y <= wy + h; y++) for (let x = wx; x < wx + w; x++) {
      const arch = y < wy + w / 2 && Math.hypot(x - wx - w / 2 + 0.5, y - wy - w / 2) > w / 2;
      if (arch) { put(x, y, WALL[3]); continue; }
      const lat = (x + y) % 8 === 0 || (x - y + 800) % 8 === 0;
      B.put(x, y, lat ? 0x3a2c20 : mix(0xcfe4ee, 0xf6ecc8, (y - wy) / h + (hash(x >> 2, y >> 2) - 0.5) * 0.3));
    }
    lights.push([wx + w / 2, wy + h / 2, 22, 0xe8e0b8]);
  };
  for (const wx of [290, 440, 590, 730, 870, 980]) win(wx, 58, 24, 52);
  for (const wx of [298, 448, 598, 738, 878, 988]) for (let k = 0; k < 130; k++) for (let q = 0; q < 24; q++) { const x = Math.round(wx + q + k * 0.55), y = 110 + k; if (x < W && y < g) { const i = y * W + x; B.col[i] !== undefined && B.put(x, y, mixAbs(B, x, y, 0xf4e4b0, 0.10 * (1 - k / 130))); } }
  // 2층 난간 회랑 (y 120~152)
  R(0, 146, W - 1, 154, (x, y) => T5(DARK, y === 146 ? 0.7 : y < 149 ? 0.15 : y > 152 ? -0.8 : -0.25 + ((x >> 1) % 11 === 0 ? -0.3 : 0)));
  R(0, 112, W - 1, 115, (x, y) => T5(DARK, y === 112 ? 0.8 : y === 115 ? -0.7 : 0));
  for (let x0 = 6; x0 < W; x0 += 44) { R(x0, 113, x0 + 4, 146, (x, y) => T5(DARK, 0.3 - (x - x0) * 0.2 + ((y - 113) % 11 === 0 ? -0.4 : 0))); for (let k = 0; k < 30; k++) for (let q = 0; q < 2; q++) (put(x0 + 5 + k * 1.3, 116 + k + q, T5(DARK, q ? -0.5 : 0.2)), put(x0 + 5 + k * 1.3, 145 - k + q, T5(DARK, q ? -0.6 : 0.05))); }
  // 회랑 밑 까치발
  for (let x0 = 28; x0 < W; x0 += 88) for (let j = 0; j < 14; j++) for (let i = 0; i < 14 - j; i++) for (const sg of [-1, 1]) (i < 3 || j < 3 || i + j > 11) && put(x0 + sg * i, 155 + j, T5(DARK, sg < 0 ? 0.1 : -0.4));
  // 천장 들보
  R(0, 0, W - 1, 18, (x, y) => T5(DARK, y > 15 ? -0.8 : y < 3 ? -0.9 : -0.35 + ((Math.floor((x + y * 1.2) / 5) % 2) ? 0.35 : -0.1)));
  R(0, 19, W - 1, 22, () => DARK[4]);
  // 조각 기둥
  const pillar = (px) => {
    R(px - 11, 16, px + 11, g, (x, y) => { const u = (x - px) / 11; let v = 0.4 - u * 0.75 + tx(x, y >> 2, 0.35, 7); Math.abs(u) > 0.86 && (v -= 0.5); const k = (y + Math.round(Math.abs(x - px) * 0.8)) % 22; y > 24 && y < g - 22 && Math.abs(u) < 0.5 && (k < 2 ? (v -= 0.7) : k === 2 && (v += 0.35)); return T5(PAL.bark, v); });
    for (const [y0, hh, ex] of [[16, 10, 5], [g - 18, 18, 5], [150, 8, 3]]) R(px - 11 - ex, y0, px + 11 + ex, y0 + hh, (x, y) => T5(DARK, y === y0 ? 0.7 : y === y0 + hh ? -0.9 : 0.2 - (x - px) / 24));
    for (const sg of [-1, 1]) for (let k = 0; k < 34; k++) for (let q = 0; q < 6; q++) put(px + sg * (12 + k * 1.1), 56 - k + q, T5(DARK, (q === 0 ? 0.5 : -0.1) - q * 0.12 - (sg > 0 ? 0.2 : 0)));
  };
  for (const px of [170, 545, 800, 1040, 1330]) pillar(px);
  // 기둥의 벽 횃불과 깃발
  for (const px of [170, 545, 800, 1040, 1330]) {
    for (let j = 0; j < 10; j++) R(px - 3 + Math.floor(j / 5), 178 + j, px + 3 - Math.floor(j / 5), 178 + j, () => IRON[j % 3 ? 2 : 1]);
    R(px - 1, 188, px + 1, 200, () => IRON[3]);
    lights.push([px, 170, 34, 0xff9a40, "torch"]);
  }
  for (const [bx, p] of [[238, BLUE], [366, CLOTH.red], [500, BLUE], [655, CLOTH.red], [826, BLUE], [936, CLOTH.red], [1258, BLUE], [1390, CLOTH.red]]) { const w = 18, h = 50, y0 = 24; R(bx - 2, y0 - 1, bx + w + 1, y0, () => DARK[1]); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) j <= h - 8 + Math.abs(i - w / 2) && put(bx + i, y0 + j, i === 0 || i === w - 1 ? T5(GOLD, 0) : Math.abs(i - 9) + Math.abs(j - 22) < 6 ? T5(GOLD, 0.2 - (i + j) / 80) : T5(p, 0.25 - i / 40 + Math.sin(i * 0.8 + j * 0.1) * 0.25)); }
  // ── 바닥: 널마루(윗면) + 앞 단면 ──
  R(0, g, W - 1, H - 1, (x, y) => {
    const d = y - g;
    if (d < 3) return T5(PAL.plank, d === 0 ? 0.75 : 0.2 + tx(x, y, 0.3, 4));
    if (d < 34) { const row = Math.floor((d - 3) / 7 * (1 + d / 80)), off = Math.floor(hash(row, 7) * 60), seam = (x + off) % 74 === 0, r2 = Math.floor(((d - 4) / 7) * (1 + (d - 1) / 80)) !== row; return T5(WALL, 0.45 + (hash(Math.floor((x + off) / 74), row, 8) - 0.5) * 0.5 - d / 90 + (seam || r2 ? -0.8 : 0) + tx(x >> 1, y, 0.35, 6)); }
    if (d < 40) return T5(DARK, d === 34 ? 0.5 : -0.5);
    // 지하 저장고 단면: 어두운 돌벽과 통 (땅선 아래)
    return mix(T5(PAL.stone, -0.5 + (hash(Math.floor((x + (Math.floor((d - 40) / 11) % 2) * 10) / 20), Math.floor((d - 40) / 11), 9) - 0.5) * 0.5 + ((d - 40) % 11 === 0 || (x + (Math.floor((d - 40) / 11) % 2) * 10) % 20 === 0 ? -0.9 : 0)), 0x0a0706, 0.5 + (d - 40) / 160);
  });
  for (let x0 = 40, k = 0; x0 < W; x0 += 58 + hash(k, 3) * 60, k++) { const by = H - 1, bw = 14; for (let j = 0; j < 34; j++) { const hw = bw - Math.abs(j - 17) * 0.16; for (let i = -hw; i <= hw; i++) B.put(x0 + i, by - j, mix(j % 12 === 4 ? IRON[3] : T5(PAL.plank, 0.2 - i / bw * 0.7 + (Math.round(i) % 5 === 0 ? -0.5 : 0)), 0x0a0706, 0.55)); } }
  // 붉은 융단 (문 → 접수대)
  R(60, g + 4, 470, g + 15, (x, y) => (y === g + 4 || y === g + 15 ? GOLD[2] : y === g + 6 || y === g + 13 ? CLOTH.red[3] : T5(CLOTH.red, 0.1 + tx(x, y, 0.35, 9) + ((x >> 2) % 9 === 0 && y > g + 7 && y < g + 12 ? 0.4 : 0))));

  // ── 왼쪽: 쌍문 ──
  {
    const dx = HALL_AT.door, dw = 24, sp = g - 48;
    for (let y = g - 80; y <= g; y++) for (let x = dx - 34; x <= dx + 34; x++) { const i = x - dx, r = y < sp ? Math.hypot(i, y - sp) : Math.abs(i); if (r > 33) continue; if (r > dw) put(x, y, T5(PAL.stone, 0.3 - i / 70 + (Math.floor((y < sp ? Math.atan2(y - sp, i) * 24 : y) / 8) % 2 ? 0.2 : -0.15))); else put(x, y, Math.abs(i) < 1 ? 0x1a100a : T5(PAL.plank, (Math.abs(i) % 6 === 0 ? -0.8 : 0.05) - i / 80 + tx(x, y >> 1, 0.35, 5))); }
    for (const yy of [g - 52, g - 14]) R(dx - 22, yy, dx + 22, yy + 2, (x, y) => (Math.abs(x - dx) < 3 ? 0x1a100a : IRON[y === yy ? 1 : 3]));
    for (const sg of [-1, 1]) for (let a = 0; a < 14; a++) put(dx + sg * 6 + Math.cos(a / 2) * 3, g - 30 + Math.sin(a / 2) * 4, IRON[0]);
    const CB = { put: (x, y, c) => put(x, y, c) };
    crest(CB, dx, g - 112, 1.5);
  }
  // ── 접수대: 긴 계산대 · 뒤 서류 벽장 · 걸린 등 ──
  {
    const dx = HALL_AT.desk, x0 = dx - 104, x1 = dx + 104;
    // 서류 벽장 (칸칸이 두루마리)
    R(x0 + 8, 170, x1 - 8, g - 2, (x, y) => ((x - x0 - 8) % 24 < 2 || (y - 170) % 20 < 2 ? T5(DARK, 0.3 - ((y - 170) % 20) * 0.3) : mix(0x1c120a, 0x32200f, ((y - 170) % 20) / 20)));
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 8; cx++) { const bx = x0 + 12 + cx * 24, by = 188 + cy * 20, n = Math.floor(hash(cx, cy, 5) * 4); for (let k = 0; k < n + 1; k++) { const h2 = 5 + hash(cx, cy, k) * 7, c = [0xe6d4a8, 0xd8c08c, 0xa83a2a, 0x3a5a7a, 0x8a6a3a][Math.floor(hash(k, cx, cy + 3) * 5)]; R(bx + k * 4, by - h2, bx + k * 4 + 2, by, (x, y) => (y === Math.round(by - h2) ? sh(c, 0.3) : x === bx + k * 4 + 2 ? sh(c, -0.3) : c)); } }
    // 등급 명패 줄 (벽장 위)
    R(x0 + 4, 160, x1 - 4, 169, (x, y) => T5(DARK, y === 160 ? 0.7 : -0.1));
    // 계산대: 앞판 패널 + 두꺼운 상판 (사람 허리 높이)
    const ct = g - COUNTER_H;
    R(x0, ct + 4, x1, g, (x, y) => { const px = (x - x0) % 52, py = y - ct; return px < 4 || py < 7 || py > 18 ? T5(PAL.plank, (px === 0 || py === 6 ? 0.5 : -0.1) + tx(x, y, 0.3, 7)) : px === 4 || py === 7 ? PAL.plank[4] : T5(PAL.plank, -0.45 + tx(x, y >> 1, 0.35, 3)); });
    R(x0 - 5, ct, x1 + 5, ct + 4, (x, y) => T5(PAL.plank, y === ct ? 1 : y === ct + 4 ? -0.9 : 0.4 + tx(x, y, 0.25, 2)));
    for (let k = 0; k < 4; k++) { const cx = x0 + 28 + k * 52, cy = ct + 13; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) Math.abs(i) + Math.abs(j) <= 4 && put(cx + i, cy + j, T5(GOLD, Math.abs(i) + Math.abs(j) > 2 ? 0 : -0.4 - (i + j) / 10)); }
    // 상판 위: 펼친 장부 · 잉크병과 깃펜 · 서류 더미 · 손종 · 촛대
    R(dx - 70, ct - 5, dx - 38, ct - 1, (x, y) => (Math.abs(x - dx + 54) < 1 ? 0x8a7048 : y === ct - 1 ? 0x6a4024 : 0xf0e2bc));
    R(dx + 30, ct - 8, dx + 46, ct - 1, (x, y) => ((y - ct) % 2 ? 0xd8c498 : 0xf0e4c4));
    R(dx - 28, ct - 5, dx - 24, ct - 1, () => 0x1c2438); for (let k = 0; k < 13; k++) put(dx - 25 + k * 0.5, ct - 5 - k, k > 5 ? 0xf0f0e8 : 0xc8c8c0);
    for (let j = 0; j < 6; j++) R(dx + 60 - 1 - j * 0.7, ct - 7 + j, dx + 60 + 1 + j * 0.7, ct - 7 + j, (x) => (x < dx + 60 ? GOLD[0] : GOLD[2]));
    for (const cx of [x0 + 14, x1 - 14]) { R(cx - 1, ct - 16, cx + 1, ct - 1, () => 0xf0e6cc); R(cx - 4, ct - 2, cx + 4, ct - 1, () => GOLD[2]); lights.push([cx, ct - 19, 18, 0xffc060, "candle"]); }
  }
  // ── 의뢰 게시판 (벽에 붙은 큰 판) ──
  {
    const bx = HALL_AT.board, x0 = bx - 74, x1 = bx + 74, y0 = 162, y1 = g - 26;
    R(x0 - 5, y0 - 5, x1 + 5, y1 + 5, (x, y) => T5(PAL.plank, y < y0 - 2 || x < x0 - 2 ? 0.7 : y > y1 + 2 || x > x1 + 2 ? -0.6 : 0 + tx(x, y, 0.3, 4)));
    R(x0, y0, x1, y1, (x, y) => T5(WALL, 0.5 + (Math.floor((y - y0) / 13) % 2) * 0.1 + ((y - y0) % 13 === 0 ? -0.8 : 0) + tx(x, y, 0.4, 2)));
    for (let k = 0; k < 17; k++) { const w = 13 + hash(k, 1) * 9, h = 14 + hash(k, 2) * 9, px = x0 + 5 + (k % 7) * 20 + hash(k, 3) * 6, py = y0 + 4 + Math.floor(k / 7) * 21 + hash(k, 4) * 5, c = [0xf0e0b8, 0xe2cc9a, 0xf6ecd0, 0xd6bc88][k % 4]; R(px, py, px + w, py + h, (x, y) => (x >= px + w - 1 || y >= py + h - 1 ? sh(c, -0.35) : (Math.round(y - py) % 3 === 2 && x > px + 2 && x < px + w - 3 && y > py + 4 ? sh(c, -0.4) : c)), 0.6); put(px + w / 2, py + 1, 0x2a2a2e), put(px + w / 2, py, IRON[0]); hash(k, 6) > 0.5 && R(px + w - 5, py + h - 5, px + w - 3, py + h - 3, () => [0xa02a1a, 0x3a5a8a, 0x3a7a4a][k % 3]); }
    for (let j = 0; j < 8; j++) R(x0 - 12 + j, y0 - 6 - j, x1 + 12 - j, y0 - 6 - j, (x) => T5(SLATE, 0.3 - j * 0.06 + ((x + j * 3) % 8 === 0 ? -0.5 : 0)));
    const CB = { put: (x, y, c) => put(x, y, c) };
    crest(CB, bx, y0 - 22, 0.9);
    // 앞 낮은 탁자와 걸상
    R(bx - 44, g - 16, bx + 44, g - 13, (x, y) => T5(PAL.plank, y === g - 16 ? 0.8 : -0.3)); for (const lx of [bx - 40, bx + 36]) R(lx, g - 12, lx + 4, g, (x) => T5(PAL.plank, -0.2 - (x - lx) * 0.1));
    R(bx - 20, g - 19, bx - 8, g - 17, (x, y) => (y === g - 19 ? 0xf0e4c4 : 0xc8b080)); R(bx + 14, g - 22, bx + 20, g - 17, (x) => T5(PAL.plank, 0.4 - (x - bx - 14) * 0.15));
  }
  // ── 감정대: 둥근 확대경 · 저울 · 약품 선반 ──
  {
    const dx = HALL_AT.appraise, x0 = dx - 70, x1 = dx + 70, ct = g - COUNTER_H;
    for (const [sy, sx0, sx1] of [[190, dx - 62, dx + 62], [214, dx - 62, dx + 62]]) { R(sx0, sy, sx1, sy + 3, (x, y) => T5(PAL.plank, y === sy ? 0.8 : -0.5)); for (let k = 0, x = sx0 + 6; x < sx1 - 8; x += 10 + hash(k, sy) * 6, k++) { const hh = 8 + hash(k, sy, 2) * 7, c = [0x6a4a3a, 0x5a8a9a, 0x8ab04a, 0xb04a4a, 0xd8c8a0, 0x7a5aa0][Math.floor(hash(k, sy, 3) * 6)], hw = 3 + (k % 2); for (let j = 0; j < hh; j++) { const w = j < hh * 0.65 ? hw : hw * 0.5; R(x - w, sy - 1 - j, x + w, sy - 1 - j, (px) => (px < x - w * 0.3 ? sh(c, 0.35) : px > x + w * 0.5 ? sh(c, -0.35) : c)); } } }
    // 걸린 뼈 · 말린 약초
    for (const ox of [-48, -30, 34, 50]) { const c = ox < 0 ? PAL.green : PAL.thatch; R(dx + ox, 158, dx + ox, 164, () => 0x6a5a40); for (let k = 0; k < 40; k++) put(dx + ox + (hash(k, ox) - 0.5) * 9, 164 + hash(k, ox, 2) * 13, T5(c, hash(k, 4) - 0.6)); }
    R(x0, ct + 4, x1, g, (x, y) => ((x - x0) % 35 < 3 ? PAL.plank[3] : T5(PAL.plank, -0.3 + tx(x, y >> 1, 0.35, 3) - (y > g - 4 ? 0.5 : 0))));
    R(x0 - 5, ct, x1 + 5, ct + 4, (x, y) => (y === ct ? PAL.plank[0] : y === ct + 4 ? PAL.plank[4] : Math.abs(x - dx) < 50 ? T5([0x6a3a5a, 0x5a2e4c, 0x4a243e, 0x3a1a30, 0x260e1e], 0.2 + tx(x, y, 0.3, 2)) : PAL.plank[1]));
    // 저울
    const sx = dx - 40; R(sx - 1, ct - 18, sx, ct - 1, (x) => (x === sx ? GOLD[2] : GOLD[0])); R(sx - 12, ct - 18, sx + 11, ct - 17, (x, y) => GOLD[y === ct - 18 ? 0 : 2]); for (const d of [-12, 11]) { for (let k = 0; k < 8; k++) (put(sx + d - k * 0.5, ct - 16 + k, 0x8a8478), put(sx + d + k * 0.5, ct - 16 + k, 0x8a8478)); R(sx + d - 5, ct - 8, sx + d + 5, ct - 7, () => GOLD[1]); }
    R(sx - 6, ct - 2, sx + 5, ct - 1, () => GOLD[2]);
    // 확대경 팔
    for (let k = 0; k < 22; k++) put(dx + 44 - k * 0.9, ct - 1 - k, IRON[0]), put(dx + 45 - k * 0.9, ct - 1 - k, IRON[3]);
    for (let a = 0; a < 40; a++) put(dx + 18 + Math.cos(a / 6) * 7, ct - 20 + Math.sin(a / 6) * 7, GOLD[a % 40 < 20 ? 2 : 0]);
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) Math.hypot(i, j) <= 5.6 && put(dx + 18 + i, ct - 20 + j, i + j < -3 ? 0xf0fcff : 0x9ac0d0);
    R(x1 - 14, ct - 14, x1 - 12, ct - 1, () => 0xf0e6cc); lights.push([x1 - 13, ct - 17, 18, 0xffc060, "candle"]);
  }
  // ── 술집: 돌 화덕 · 술통 벽 · 긴 탁자 ──
  {
    const fx = 1130;
    fieldstoneP(put, fx - 48, 150, fx + 48, g, 33);
    for (let y = 24; y < 150; y++) { const hw = 48 - (150 - y) * 0.16; for (let x = fx - hw; x <= fx + hw; x++) put(x, y, T5(PAL.stone, 0.1 - (x - fx) / 80 + (hash(Math.floor((x + (Math.floor(y / 9) % 2) * 7) / 14), Math.floor(y / 9), 3) - 0.5) * 0.5 + (y % 9 === 0 || Math.round(x + (Math.floor(y / 9) % 2) * 7) % 14 === 0 ? -0.8 : 0))); }
    R(fx - 56, 178, fx + 56, 186, (x, y) => T5(DARK, y === 178 ? 0.8 : y === 186 ? -0.9 : 0.1 + tx(x, y, 0.4, 2)));
    for (let y = 196; y <= g; y++) for (let x = fx - 32; x <= fx + 32; x++) { const inA = y > 212 ? Math.abs(x - fx) <= 30 : Math.hypot(x - fx, (y - 212) * 1.8) <= 30; inA && B.put(x, y, mix(0x140a06, 0x5a2008, Math.max(0, (y - 205) / 48) * Math.max(0, 1 - Math.abs(x - fx) / 34))); }
    for (let k = 0; k < 4; k++) { const ly = g - 3 - k * 3; for (let i = -20 + k * 4; i <= 20 - k * 4; i++) for (let q = 0; q < 4; q++) B.put(fx + i, ly - q, q === 0 ? 0xc87a3a : T5(DARK, 0.1 - q * 0.2)); }
    lights.push([fx, g - 18, 60, 0xff8a30, "hearth"]);
    // 벽난로 위 걸린 멧돼지 머리뼈 · 교차 도끼
    for (let j = 0; j < 16; j++) R(fx - 7 + j * 0.3, 156 + j, fx + 7 - j * 0.3, 156 + j, (x) => ((Math.abs(x - fx) === 3 && j > 3 && j < 8) ? 0x2a2018 : T5([0xf4ecd8, 0xe0d2b4, 0xc0ae8c, 0x8e7e62, 0x5a4e3c], 0.4 - (x - fx) / 12)));
    for (const sg of [-1, 1]) for (let k = 0; k < 12; k++) put(fx + sg * (7 + k * 0.5 + (k > 6 ? (k - 6) * 0.2 : 0)), 168 - k * 0.9, 0xf0e6cc);
    // 술통 벽
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const bx = 1208 + c * 27, by = 216 + r * 25 - 4; for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const d = Math.hypot(i, j); d <= 11.4 && put(bx + i, by + j, d > 10 ? IRON[2] : d > 8.6 ? PAL.plank[3] : T5(PAL.plank, 0.25 - (i + j) / 26 + ((i + 11) % 5 === 0 ? -0.55 : 0))); } R(bx - 1, by + 3, bx + 1, by + 8, () => GOLD[1]); }
    R(1190, 226, 1306, 229, (x, y) => T5(DARK, y === 226 ? 0.5 : -0.6)), R(1190, 201 - 3, 1194, g, () => DARK[2]), R(1302, 198, 1306, g, () => DARK[2]);
    // 긴 탁자 + 걸상 (앞)
    for (const tx0 of [1010 - 2, 1218]) { R(tx0, g - 17, tx0 + 78, g - 13, (x, y) => T5(PAL.plank, y === g - 17 ? 0.9 : y === g - 13 ? -0.8 : 0.2)); for (const lx of [tx0 + 6, tx0 + 68]) R(lx, g - 12, lx + 5, g, (x) => T5(PAL.plank, -0.1 - (x - lx) * 0.12)); for (const mx of [14, 34, 58]) { R(tx0 + mx, g - 24, tx0 + mx + 5, g - 18, (x) => T5(PAL.plank, 0.3 - (x - tx0 - mx) * 0.15)); R(tx0 + mx, g - 25, tx0 + mx + 5, g - 25, () => 0xf4ead0); R(tx0 + mx + 6, g - 22, tx0 + mx + 7, g - 19, () => PAL.plank[2]); } R(tx0 + 44, g - 19, tx0 + 53, g - 18, () => 0xb0a890); R(tx0 + 46, g - 21, tx0 + 51, g - 20, () => 0xa8622e); }
  }
  // ── 명패 벽 (오른쪽 끝): 쇠 명패 줄줄이 + 촛불 선반 ──
  {
    const x0 = 1352, x1 = 1452, y0 = 164, y1 = 222;
    R(x0 - 4, y0 - 4, x1 + 4, y1 + 4, (x, y) => T5(DARK, x < x0 || y < y0 ? 0.6 : -0.5));
    R(x0, y0, x1, y1, (x, y) => T5([0x5a2a2a, 0x4a2222, 0x3a1a1a, 0x2c1212, 0x1c0a0a], 0.1 + tx(x, y, 0.4, 4)));
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const px = x0 + 5 + c * 16, py = y0 + 4 + r * 11, dead = hash(r, c, 8) > 0.8, p = dead ? [0x4a4644, 0x3a3634, 0x2a2624, 0x1e1a18, 0x120e0c] : [PAL.plank, CLOTH.ochre, IRON, SLATE, GOLD][r === 0 ? 4 : r === 1 ? 3 : r === 2 ? 2 : r === 3 ? 1 : 0]; R(px, py, px + 12, py + 7, (x, y) => (y === py ? p[0] : y === py + 7 || x === px + 12 ? p[3] : (y - py === 3 || y - py === 5) && x > px + 1 && x < px + 10 ? p[3] : p[1])); put(px + 6, py, 0x1a1410); }
    R(x0 - 6, y1 + 8, x1 + 6, y1 + 11, (x, y) => T5(PAL.plank, y === y1 + 8 ? 0.8 : -0.4));
    for (let k = 0; k < 6; k++) { const cx = x0 + 8 + k * 17, hh = 4 + hash(k, 2) * 6; R(cx - 1, y1 + 8 - hh, cx + 1, y1 + 7, () => 0xf0e2c0); k % 2 === 0 && lights.push([cx, y1 + 4 - hh, 12, 0xffb850, "candle"]); }
  }
  // 샹들리에 (쇠 고리 + 초)
  for (const x of [300, 664, 930, 1210]) {
    for (let y = 22; y < 62; y++) put(x, y, y % 4 < 2 ? IRON[1] : IRON[3], 0.6);
    for (let i = -34; i <= 34; i++) { const yy = 70 + Math.round((1 - (i / 34) ** 2) * -3); for (let q = 0; q < 3; q++) put(x + i, yy + q, IRON[q === 0 ? 0 : 3], 0.6); Math.abs(i) < 30 && Math.abs(i) % 2 === 0 && put(x + i, 62 + Math.abs(i) * 0.28, IRON[2], 0.6); }
    for (const d of [-32, -16, 0, 16, 32]) { R(x + d - 1, 62, x + d + 1, 69, () => 0xf0e4c4, 0.3); lights.push([x + d, 59, 14, 0xffc868, "candle"]); }
  }
  // 바깥 테두리 어둡게
  return { c: B.toCanvas(), w: W, h: H, lights };
}
// 버퍼의 지금 색에 섞어 칠하기
function mixAbs(B, x, y, c, t) {
  const v = B.col[y * B.w + x];
  return mix(v & 0xffffff, c, t);
}
function fieldstoneP(put, x0, y0, x1, y1, seed) {
  let y = y1, row = 0;
  while (y > y0) {
    const rh = Math.min(y - y0, 7 + Math.floor(hash(row, seed) * 5));
    let x = x0 - Math.floor(hash(seed, row) * 8), k = 0;
    while (x < x1) {
      const sw = 9 + Math.floor(hash(row, k, seed) * 11), t = (hash(k, row, seed + 1) - 0.5) * 0.4;
      for (let py = y - rh; py <= y; py++) for (let px = x; px < x + sw; px++) {
        if (px < x0 || px > x1) continue;
        const a = (px - x - sw / 2) / (sw / 2), b = (py - y + rh / 2) / (rh / 2 + 0.5);
        put(px, py, a ** 4 + b ** 4 > 0.9 ? PAL.stone[4] : T5(PAL.stone, 0.15 + (-0.45 * a - 0.75 * b) * 0.45 + t + tx(px, py, 0.4, seed)));
      }
      x += sw, k++;
    }
    y -= rh + 1, row++;
  }
}
