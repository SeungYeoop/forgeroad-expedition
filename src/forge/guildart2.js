// 길드 창 그림 2 (2026-11-30): 술집 계산대 · 지도 탁자 · 결투장 · 명패 벽 — guildart.js와 같은 화법
import { cvs, mixN as mix, hs, vn, WOOD, box } from "./shopart.js";
import { lamp, plankV, plankH, IRON, BRASS } from "./guildart.js";

const STONE = [0xb4ac9c, 0x948c7c, 0x746c5e, 0x544e44, 0x342f29];
const stoneW = (x, y, seed, bw = 22, bh = 12) => { const r = Math.floor(y / bh), off = (r % 2) * bw / 2 + Math.floor(hs(r, seed) * 6), id = Math.floor((x + off) / bw), e = y % bh === 0 || Math.floor(x + off) % bw === 0; return e ? STONE[4] : mix(STONE[1 + Math.floor(hs(id, r, seed) * 2)], y % bh === 1 ? 0xffffff : 0x2a2420, y % bh === 1 ? 0.14 : y % bh === bh - 1 ? 0.28 : (vn(x * 0.3, y * 0.3, seed) - 0.3) * 0.3); };

// ══ 술집 (480 × 324) ══
export const TV = { W: 480, H: 324, keep: [150, 160], counterY: 138, notes: [[214, 190], [276, 182], [338, 192]], cup: [96, 214], board: [318, 18, 462, 104], lamps: [[60, 16], [250, 16]] };
export function tavernWallKey(h) {
  const key = "gt_wall";
  if (h.textures.exists(key)) return key;
  const { W } = TV, H = TV.counterY + 6, P = cvs(h, key, W, H), L = [[60, 34, 130, 1], [250, 34, 150, 1], [150, 100, 150, 0.6]];
  const put = (x, y, c) => P.put(x, y, lamp(x, y, c, L, 0.5));
  box(P, 0, 0, W - 1, H - 1, (x, y) => lamp(x, y, y > 96 ? stoneW(x, y, 5) : plankV(x, y, 13, 16), L, 0.55));
  // 술통 벽 (왼쪽): 두 줄 큰 통
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    const cx = 32 + c * 52, cy = 62 + r * 50, R = 23;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); d <= R && put(cx + i, cy + j, d > R - 1.5 ? 0x140c06 : d > R - 4 ? (i + j < 0 ? IRON[1] : IRON[3]) : d > R - 6 ? WOOD[3] : mix(WOOD[0], WOOD[2], (i + j + R) / (2 * R) * 0.8 + ((i + 60) % 9 === 0 ? 0.7 : 0) + (vn((cx + i) * 0.06, (cy + j) * 0.5, 3) - 0.5) * 0.3)); }
    box(P, cx - 2, cy + 6, cx + 2, cy + 14, (x) => lamp(x, cy, BRASS[x < cx ? 0 : 2], L, 0.2)), box(P, cx - 5, cy + 5, cx + 5, cy + 7, (x) => lamp(x, cy, BRASS[1], L, 0.2));
  }
  // 가운데 선반: 잔 · 병 · 접시
  for (const sy of [52, 88]) {
    box(P, 126, sy, 300, sy + 4, (x, y) => lamp(x, y, y === sy ? 0xd8a46a : y === sy + 4 ? 0x1c110a : WOOD[1], L, 0.25));
    for (let k = 0, x = 130; x < 292; k++) {
      const t = Math.floor(hs(k, sy) * 4);
      if (t === 0) { const c = [0x3a7a4a, 0x8a3a2a, 0xd0a040, 0x5a4a8a][k % 4]; for (let j = 0; j < 22; j++) { const w = j < 13 ? 4 : j < 16 ? 3 : 1.5; for (let i = -w; i <= w; i++) put(x + 5 + i, sy - 1 - j, j > 20 ? 0x9a6a3a : mix(c, i < -1 ? 0xffffff : 0x000000, i < -1 ? 0.4 : 0.1 + i * 0.07)); } x += 12; }
      else if (t === 1) { for (let j = 0; j < 14; j++) for (let i = 0; i < 12; i++) put(x + i, sy - 1 - j, j === 4 || j === 10 ? IRON[i < 4 ? 1 : 3] : mix(0xb07a48, 0x4a2c16, i / 12 + (i % 4 === 0 ? 0.25 : 0))); for (let j = 3; j < 10; j++) put(x + 13, sy - 1 - j, 0x7a5232); put(x + 12, sy - 4, 0x7a5232), put(x + 12, sy - 10, 0x7a5232); x += 18; }
      else if (t === 2) { for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const d = Math.hypot(i, j); d <= 9 && put(x + 9 + i, sy - 10 + j, d > 8 ? 0x6a6860 : d > 5.6 ? 0xc8c4b8 : 0xa8a498); } x += 22; }
      else { for (let j = 0; j < 12; j++) { const w = 5 * Math.sin(0.5 + j * 0.2); for (let i = -w; i <= w; i++) put(x + 7 + i, sy - 1 - j, mix(0xa85a3a, i < 0 ? 0xffffff : 0x000000, i < 0 ? 0.15 : 0.1 + i * 0.06)); } x += 15; }
    }
  }
  // 걸린 햄 · 마늘 · 국자
  for (const [x, c] of [[140, 0xa84a34], [286, 0x9a5a3a]]) { for (let j = 0; j < 8; j++) P.put(x, j, 0x6a5a40); for (let j = 0; j < 26; j++) { const w = 3 + Math.sin((j / 26) * 2.6) * 7; for (let i = -w; i <= w; i++) put(x + i, 8 + j, mix(c, i < -w * 0.3 ? 0xffe0c0 : 0x200c08, i < -w * 0.3 ? 0.3 : 0.1 + (i + w) / (2 * w) * 0.35)); } }
  // 칠판 (걸린 내기)
  const [bx0, by0, bx1, by1] = TV.board;
  box(P, bx0, by0, bx1, by1, (x, y) => { const e = Math.min(x - bx0, bx1 - x, y - by0, by1 - y); return lamp(x, y, e < 5 ? (e === 0 ? 0x1c110a : e === 1 ? 0xd8a46a : e === 4 ? 0x1c110a : WOOD[1]) : mix(0x2a342e, 0x1a221e, vn(x * 0.2, y * 0.2, 7)), L, 0.25); });
  for (let k = 0; k < 8; k++) P.put(bx0 + 30 + k, by0 - k * 0.8, 0x8a7a5a), P.put(bx1 - 30 - k, by0 - k * 0.8, 0x8a7a5a);
  for (let i = 0; i < 12; i++) P.put(bx0 + 10 + i, by1 - 8 + (i % 3 === 0 ? 1 : 0), 0x8a9a8e);
  // 화덕 빛이 닿는 오른쪽 벽: 멧돼지 머리
  P.done();
  return key;
}
export function tavernCounterKey(h) {
  const key = "gt_counter";
  if (h.textures.exists(key)) return key;
  const { W } = TV, y0 = TV.counterY, H = TV.H - y0, P = cvs(h, key, W, H), L = [[60, -60, 230, 0.8], [250, -60, 260, 0.9], [430, 60, 190, 0.6]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c;
    if (y < 5) c = y === 0 ? 0xe8b878 : mix(0xb88250, 0x7a5232, y / 5);
    else if (y < 136) {
      const t = (y - 5) / 131, sx = (x - W / 2) / (0.86 + t * 0.14), k = Math.floor((sx + 700) / 70);
      c = mix(WOOD[1], 0xa8764a, t * 0.5 + (vn(sx * 0.025 + k * 7, y * 0.5, k) - 0.5) * 0.6);
      Math.abs(((sx + 700) % 70) - 1) < 1 && (c = WOOD[3]);
      // 잔 자국
      for (const [rx, ry, rr] of [[180, 60, 13], [390, 92, 15], [60, 104, 12], [300, 108, 13]]) { const d = Math.abs(Math.hypot(x - rx, (y - ry) * 1.7) - rr); d < 1.2 && (c = mix(c, 0x3a2010, 0.35)); }
    } else if (y < 141) c = y === 136 ? 0xe8b878 : y === 140 ? 0x1c110a : 0x9a6a40;
    else { const px = x % 60; c = px < 2 ? 0x1c110a : px < 4 ? 0x9a6a40 : mix(WOOD[2], WOOD[4], (y - 141) / 46 + (vn(x * 0.2, y * 0.05, 9) - 0.5) * 0.4); (y - 141) % 22 === 6 && px % 12 === 6 && (c = BRASS[1]); }
    P.put(x, y, lamp(x, y, c, L, 0.35));
  }
  P.done();
  return key;
}
// 접은 소문 쪽지 (밀랍 없이 실로 묶음)
export function noteKey(h, seed) {
  const key = `gt_note${seed}`;
  if (h.textures.exists(key)) return key;
  const W = 52, H = 40, P = cvs(h, key, W, H);
  for (let y = 4; y < H - 4; y++) for (let x = 3; x < W - 3; x++) { const sk = (y - 20) * 0.12 * (seed % 2 ? 1 : -1), X = x + sk; if (X < 4 || X > W - 6) continue; let c = mix([0xf0e0b8, 0xe6d2a0, 0xf4e8cc][seed % 3], 0xb08a50, vn(x * 0.1, y * 0.1, seed) * 0.3 + (y / H) * 0.2); (Math.abs(y - 20) < 1) && (c = mix(c, 0x6a4a20, 0.5)); X < 5 || X > W - 7 || y < 5 || y > H - 6 ? (c = mix(c, 0x6a4a20, 0.5)) : 0; P.put(x, y, c); }
  for (let y = 3; y < H - 3; y++) P.put(W / 2 + Math.sin(y) * 0.5, y, 0x8a2a20), P.put(W / 2 + 1, y, 0xb84a38);
  for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) Math.abs(i) >= Math.abs(j) && Math.abs(i) < 4.5 && P.put(W / 2 + i, 20 + j, i < 0 ? 0xc85a44 : 0x8a2a20);
  P.done();
  return key;
}
// 주사위 통
export function cupKey(h) {
  const key = "gt_cup";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 40, 48);
  for (let y = 4; y < 44; y++) { const w = 11 + (y / 44) * 5; for (let x = -w; x <= w; x++) P.put(20 + x, y, y < 7 ? 0x3a2012 : mix(0x9a5a30, 0x341a0c, (x + w) / (2 * w) * 0.9 + (y % 12 === 4 ? 0.3 : 0))); }
  for (const y of [8, 34]) for (let x = -14; x <= 14; x++) P.put(20 + x, y, BRASS[x < 0 ? 0 : 2]), P.put(20 + x, y + 1, BRASS[2]);
  for (let x = -11; x <= 11; x++) for (let j = -2; j <= 2; j++) (x / 11) ** 2 + (j / 2.4) ** 2 <= 1 && P.put(20 + x, 4 + j, 0x1c0e06);
  P.done();
  return key;
}
export function dieKey(h, n) {
  const key = `gt_die${n}`;
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 14, 14);
  box(P, 1, 1, 12, 12, (x, y) => (x === 1 || y === 1 ? 0xfff8e4 : x === 12 || y === 12 ? 0xa89870 : 0xe8dcc0));
  const D = { 1: [[6, 6]], 2: [[3, 3], [9, 9]], 3: [[3, 3], [6, 6], [9, 9]], 4: [[3, 3], [9, 3], [3, 9], [9, 9]], 5: [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]], 6: [[3, 3], [9, 3], [3, 6], [9, 6], [3, 9], [9, 9]] }[n];
  for (const [x, y] of D) box(P, x, y, x + 1, y + 1, () => 0x3a1a10);
  P.done();
  return key;
}
// 동전 더미 (내깃돈)
export function stakeKey(h, n) {
  const key = `gt_stake${n}`;
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 60, 44);
  for (let s = 0; s < n; s++) { const cx = 14 + s * 15, t = 4 + ((s * 5 + n) % 4); for (let k = 0; k < t; k++) for (let j = -3; j <= 3; j++) for (let i = -7; i <= 7; i++) (i / 7) ** 2 + (j / 3.2) ** 2 <= 1 && P.put(cx + i + (k % 2), 36 - k * 4 + j, j < -1 ? BRASS[0] : j < 1 ? (Math.abs(i) < 3 ? BRASS[2] : BRASS[1]) : BRASS[3]); }
  P.done();
  return key;
}
// ══ 지도 탁자 (540 × 324) ══
export const MT = { W: 540, H: 324, map: [92, 22, 448, 300], cell: [136, 38, 39, 35] };
export function mapTableKey(h) {
  const key = "gm_table";
  if (h.textures.exists(key)) return key;
  const { W, H } = MT, P = cvs(h, key, W, H), L = [[40, 40, 260, 0.9], [500, 60, 260, 0.9], [270, 160, 300, 0.75]], [mx0, my0, mx1, my1] = MT.map;
  box(P, 0, 0, W - 1, H - 1, (x, y) => { let c = plankH(x, y, 21, 27); const e = Math.min(x, W - 1 - x, y, H - 1 - y); e < 12 && (c = mix(c, 0x1c110a, 0.3)); (e === 12) && (c = 0x1c110a); return lamp(x, y, c, L, 0.45); });
  // 양피지 (말린 위아래 · 얼룩 · 접힌 자국)
  for (let y = my0 - 6; y <= my1 + 6; y++) for (let x = mx0 - 4; x <= mx1 + 8; x++) {
    const wx = Math.round((vn(y * 0.08, 3, 5) - 0.5) * 6), inn = x >= mx0 + wx && x <= mx1 + wx && y >= my0 && y <= my1;
    const shd = x - 5 >= mx0 + wx && x - 5 <= mx1 + wx && y - 5 >= my0 && y - 5 <= my1;
    if (!inn) { shd && P.put(x, y, 0x1a0f08); continue; }
    let c = mix(0xeed9a8, 0xcfae74, vn(x * 0.02, y * 0.02, 9) * 0.9 + (vn(x * 0.16, y * 0.16, 4) - 0.5) * 0.18);
    const e = Math.min(x - mx0 - wx, mx1 + wx - x, y - my0, my1 - y);
    c = mix(c, 0x7a5426, Math.max(0, 1 - e / 14) * 0.5);
    (Math.abs(x - (mx0 + mx1) / 2) < 1 || Math.abs(y - (my0 + my1) / 2) < 1) && (c = mix(c, 0x7a5426, 0.22));
    e === 8 && (c = mix(c, 0x6a3a1a, 0.6)), e === 10 && (c = mix(c, 0x6a3a1a, 0.3));
    P.put(x, y, lamp(x, y, c, L, 0.22));
  }
  // 눌러 놓은 것: 단검 · 돌 · 나침반 · 초
  for (let k = 0; k < 40; k++) { const x = 30 + k * 0.55, y = 250 + k * 0.9; for (let q = -2; q <= 2; q++) P.put(x + q, y - q * 0.6, k < 12 ? (Math.abs(q) > 1 ? 0x2a160c : 0x6a3a20) : k < 14 ? BRASS[1] : Math.abs(q) > 1 ? IRON[3] : q < 0 ? 0xf0ece4 : IRON[1]); }
  const cc = [492, 70];
  for (let j = -24; j <= 24; j++) for (let i = -24; i <= 24; i++) { const d = Math.hypot(i, j); d <= 24 && P.put(cc[0] + i, cc[1] + j, d > 22 ? BRASS[4] : d > 18 ? BRASS[i + j < -8 ? 0 : i + j < 8 ? 1 : 3] : d > 17 ? BRASS[4] : mix(0xf4ead0, 0xc8b48a, d / 17 * 0.6 + ((Math.abs(i) < 1 || Math.abs(j) < 1) && d > 12 ? 0.6 : 0))); }
  for (let k = -14; k <= 14; k++) { const w = 3 - Math.abs(k) * 0.2; for (let q = -w; q <= w; q++) P.put(cc[0] + k * 0.5 + q * 0.8, cc[1] + k * 0.85 - q * 0.5, k < 0 ? 0xc03a2a : 0x3a3a44); }
  // 지도 그림: 길과 산맥 (칸 바탕)
  const [gx, gy, cw, ch] = MT.cell;
  for (let k = 0; k < 150; k++) { const x = gx + hs(k, 1) * cw * 7, y = gy + hs(k, 2) * ch * 7, s = 3 + hs(k, 3) * 4; if (hs(k, 4) > 0.55) { for (let i = -s; i <= s; i++) { const yy = y - (s - Math.abs(i)) * 0.9; P.put(x + i, yy, 0x8a6a3a), i > 0 && P.put(x + i, yy + 1, 0xa8884e); } } else for (let j = 0; j < 4; j++) for (let i = -j; i <= j; i++) P.put(x + i, y + j - 2, 0x8a8048); }
  P.done();
  return key;
}
// 말뚝 (던전 등급) · 불탄 자국(범람)
export function stakePinKey(h, col, sealed) {
  const key = `gm_pin_${col.toString(16)}_${sealed ? 1 : 0}`;
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 22, 30);
  for (let y = 12; y < 29; y++) { const w = 2 - Math.max(0, y - 24) * 0.4; for (let x = -w; x <= w; x++) P.put(9 + x, y, x < 0 ? 0xb8834e : 0x5a3a20); }
  for (let y = 1; y < 13; y++) for (let x = 0; x < 13 - (y > 6 ? y - 6 : 6 - y) * 0.8; x++) P.put(9 + x, y, x === 0 ? mix(col, 0, 0.5) : mix(col, y < 4 ? 0xffffff : 0x000000, y < 4 ? 0.25 : (y - 4) * 0.035));
  if (sealed) { for (let x = 3; x < 16; x++) P.put(x, 17, IRON[1]), P.put(x, 18, IRON[3]); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) P.put(9 + i, 21 + j, i === -3 || j === -3 ? IRON[0] : IRON[2]); P.put(9, 21, 0x120c08), P.put(9, 22, 0x120c08); }
  P.done();
  return key;
}
export function burnKey(h) {
  const key = "gm_burn";
  if (h.textures.exists(key)) return key;
  const cv = h.textures.createCanvas(key, 44, 40), c = cv.getContext(), im = c.createImageData(44, 40);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 44; x++) { const d = Math.hypot((x - 22) / 20, (y - 20) / 18) + (vn(x * 0.2, y * 0.2, 6) - 0.5) * 0.5, o = (y * 44 + x) * 4; if (d > 1) continue; const t = d > 0.82 ? [0xe0, 0x70, 0x20] : d > 0.7 ? [0x8a, 0x3a, 0x14] : [0x2a, 0x12, 0x0a]; im.data[o] = t[0], im.data[o + 1] = t[1], im.data[o + 2] = t[2], im.data[o + 3] = d > 0.9 ? 130 : 205; }
  c.putImageData(im, 0, 0), cv.refresh();
  return key;
}
// ══ 결투장 (500 × 324): 모래 마당 · 목책 · 걸린 두루마리 셋 ══
export const YD = { W: 500, H: 324, sandY: 206, man: [78, 262], scrolls: [[196, 96], [300, 96], [404, 96]], torch: [[18, 70], [482, 70]] };
export function yardKey(h) {
  const key = "gy_yard";
  if (h.textures.exists(key)) return key;
  const { W, H, sandY } = YD, P = cvs(h, key, W, H), L = [[18, 80, 170, 1], [482, 80, 170, 1], [250, 110, 300, 0.75]];
  // 하늘빛 새벽 + 목책
  box(P, 0, 0, W - 1, sandY, (x, y) => {
    const px = x % 22, k = Math.floor(x / 22), top = 34 + Math.floor(hs(k, 3) * 6), tip = Math.abs(px - 11) * 1.1;
    if (y < top + tip) return mix(mix(0x3a4a6a, 0xd8a878, y / 60), 0x1a1a2a, Math.max(0, 0.35 - y / 120));
    const u = (px - 11) / 11;
    let c = mix(mix(WOOD[0], WOOD[3], (u + 1) / 2), 0x2a1a0e, 0.15 + (vn(x * 0.4, y * 0.05, k) - 0.5) * 0.5);
    px === 0 && (c = 0x140c06);
    (y > 70 && y < 80) || (y > 160 && y < 170) ? (c = y === 71 || y === 161 ? 0xb07a48 : y > 78 && y < 80 || y > 168 && y < 170 ? 0x1c110a : mix(c, WOOD[1], 0.6)) : 0;
    ((y === 75 || y === 165) && px === 11) && (c = IRON[0]);
    return lamp(x, y, c, L, 0.4);
  });
  // 모래
  box(P, 0, sandY, W - 1, H - 1, (x, y) => { const t = (y - sandY) / (H - sandY); let c = mix(0xb09468, 0x8a6e48, vn(x * 0.06, y * 0.14, 5) * 0.8 + t * 0.3); hs(x, y, 3) > 0.94 && (c = mix(c, 0xffffff, 0.16)), hs(x, y, 4) > 0.95 && (c = mix(c, 0x3a2a18, 0.35)); y < sandY + 5 && (c = mix(c, 0x2a1a0e, 0.55 - (y - sandY) * 0.1)); return lamp(x, y, c, L, 0.35); });
  // 발자국과 그은 원
  for (let a = 0; a < 420; a++) { const th = (a / 420) * Math.PI * 2; for (let q = 0; q < 2; q++) hs(a, q) > 0.2 && P.put(250 + Math.cos(th) * (190 + q), 268 + Math.sin(th) * (38 + q * 0.5), q ? 0x7a6040 : 0xd0b488); }
  for (let k = 0; k < 34; k++) { const x = 70 + hs(k, 7) * 360, y = 226 + hs(k, 8) * 80; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) P.put(x + i, y + j, j === 0 ? 0x6a5236 : 0x7e6444); }
  // 무기 걸이 (오른쪽 아래 멀리)
  box(P, 432, 178, 490, 182, (x, y) => (y === 178 ? 0xc08850 : WOOD[2]));
  for (const x of [436, 484]) box(P, x, 178, x + 3, 218, (a) => (a === x ? WOOD[0] : WOOD[3]));
  for (const [x, k] of [[446, 0], [456, 1], [466, 2], [476, 0]]) { if (k === 0) { for (let j = 0; j < 38; j++) P.put(x, 176 + j, 0xe8e4dc), P.put(x + 1, 176 + j, IRON[2]); box(P, x - 3, 172, x + 4, 174, () => BRASS[1]); } else if (k === 1) { for (let j = 0; j < 56; j++) P.put(x, 158 + j, WOOD[0]), P.put(x + 1, 158 + j, WOOD[3]); for (let j = 0; j < 10; j++) for (let i = -2; i <= 2; i++) Math.abs(i) <= 2 - Math.abs(j - 5) * 0.4 && P.put(x + i, 148 + j, i < 0 ? 0xf0ece4 : IRON[2]); } else { for (let j = 0; j < 44; j++) P.put(x, 170 + j, WOOD[1]); for (let j = 0; j < 14; j++) for (let i = 1; i < 9 - Math.abs(j - 7) * 0.5; i++) P.put(x + i, 166 + j, i > 6 ? 0xf0ece4 : IRON[1]); } }
  P.done();
  return key;
}
// 걸린 두루마리 (패시브) 88×126
export function scrollKey(h, col, on) {
  const key = `gy_scroll_${col.toString(16)}_${on ? 1 : 0}`;
  if (h.textures.exists(key)) return key;
  const W = 92, H = 134, P = cvs(h, key, W, H);
  for (let y = 8; y < H - 8; y++) for (let x = 4; x < W - 4; x++) { let c = mix(0xf2e4c0, 0xd2b684, vn(x * 0.05, y * 0.05, 7) * 0.9 + (y / H) * 0.2); const e = Math.min(x - 4, W - 5 - x); e < 2 ? (c = mix(c, 0x7a5426, 0.55)) : e === 4 ? (c = mix(c, col, 0.8)) : e === 5 && (c = mix(c, col, 0.35)); P.put(x, y, c); }
  for (const cy of [6, H - 7]) for (let y = -5; y <= 5; y++) for (let x = 0; x < W; x++) { const t = (y + 5) / 10, kn = x < 5 || x > W - 6; P.put(x, cy + y, kn ? mix(BRASS[0], BRASS[4], t) : mix(mix(col, 0xffffff, 0.35), mix(col, 0x000000, 0.6), t)); }
  for (let k = 0; k < 8; k++) P.put(W / 2 - 12 + k * 1.5, 1 - k * 0.1, 0x8a7a5a);
  P.done();
  return key;
}
// 패시브 문양 (36×36 · 밀랍처럼 눌러 찍은 그림)
export function sigilKey(h, kind, col) {
  const key = `gy_sig_${kind}_${col.toString(16)}`;
  if (h.textures.exists(key)) return key;
  const S = 40, P = cvs(h, key, S, S), C = [mix(col, 0xffffff, 0.5), mix(col, 0xffffff, 0.12), mix(col, 0x000000, 0.32), mix(col, 0x000000, 0.62)], c = 19.5;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.hypot(x - c, y - c); d <= 19 && P.put(x, y, d > 17.6 ? C[3] : d > 15.6 ? (x + y < 38 ? C[0] : C[2]) : mix(0x2a1c14, 0x14100c, (x + y) / 80)); }
  const seg = (x0, y0, x1, y1, w, f) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let k = 0; k <= n; k++) for (let a = -w; a <= w; a += 0.5) for (let b = -w; b <= w; b += 0.5) Math.hypot(a, b) <= w && P.put(x0 + ((x1 - x0) * k) / n + a, y0 + ((y1 - y0) * k) / n + b, f ?? (a + b < 0 ? C[0] : C[1])); };
  const ell = (cx, cy, rx, ry, f) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) (x / rx) ** 2 + (y / ry) ** 2 <= 1 && P.put(cx + x, cy + y, f ?? (x + y < -2 ? C[0] : x + y < 3 ? C[1] : C[2])); };
  const W = 0xf0ece0;
  ({
    blade() { seg(11, 29, 28, 10, 1.6, W), seg(10, 24, 16, 30, 1.2), seg(9, 31, 12, 28, 1.4, 0x8a5a32); },
    heart() { ell(15, 16, 5, 5), ell(24, 16, 5, 5), [...Array(11).keys()].forEach((j) => { for (let x = -9 + j; x <= 9 - j; x++) P.put(19.5 + x, 18 + j, x < 0 ? C[0] : C[1]); }); },
    boot() { seg(15, 9, 15, 24, 3), seg(15, 25, 27, 28, 2.8), seg(11, 31, 29, 31, 0.8, C[2]), seg(6, 14, 11, 14, 0.6, W), seg(5, 19, 10, 19, 0.6, W); },
    chain() { for (const [x, y] of [[13, 13], [20, 20], [27, 27]]) { ell(x, y, 5, 5), ell(x, y, 2.4, 2.4, 0x1c1410); } },
    drop() { ell(19.5, 23, 7, 7), [...Array(11).keys()].forEach((j) => { for (let x = -j * 0.55; x <= j * 0.55; x++) P.put(19.5 + x, 9 + j, x < 0 ? C[0] : C[1]); }), ell(17, 24, 1.6, 2.4, W); },
    wind() { for (const [y, w] of [[13, 15], [20, 19], [27, 12]]) seg(9, y, 9 + w, y, 1.1), ell(10 + w, y - 2, 2.6, 2.6), ell(10 + w, y - 2, 1.2, 1.2, 0x1c1410); },
    bone() { seg(13, 27, 18, 21, 1.6, W), seg(22, 18, 27, 12, 1.6, W), ell(11, 27, 2.4, 2.4, W), ell(14, 29, 2.4, 2.4, W), ell(26, 10, 2.4, 2.4, W), ell(29, 13, 2.4, 2.4, W), seg(17, 15, 23, 24, 0.7, C[0]); },
    shield() { for (let y = 0; y < 22; y++) { const w = y < 10 ? 9 : 9 * Math.sqrt(1 - ((y - 10) / 12) ** 2); for (let x = -w; x <= w; x++) P.put(19.5 + x, 9 + y, Math.abs(x) > w - 1.6 ? C[0] : Math.abs(x) < 1.2 || Math.abs(y - 8) < 1.2 ? W : C[1]); } },
    eye() { ell(19.5, 19.5, 11, 6, W), ell(19.5, 19.5, 5, 5), ell(19.5, 19.5, 2.2, 2.2, 0x120c08), ell(18, 18, 1, 1, 0xffffff); },
    axe() { seg(13, 31, 22, 10, 1.2, 0xa8703a), [...Array(15).keys()].forEach((j) => { for (let x = 0; x < 9 - Math.abs(j - 7) * 0.6; x++) P.put(22 + x, 8 + j, x > 6 ? W : C[1]); }); },
    flame() { for (let y = 0; y < 23; y++) { const w = Math.sin((y / 23) * 2.5 + 0.35) * 7 - (y < 8 ? (8 - y) * 0.6 : 0); for (let x = -w; x <= w; x++) P.put(19.5 + x + Math.sin(y * 0.6) * 1.4, 8 + y, Math.abs(x) < w * 0.4 && y > 9 ? W : x < 0 ? C[0] : C[1]); } },
    rune() { seg(19.5, 9, 19.5, 31, 1.3, C[0]), seg(19.5, 12, 28, 18, 1.2), seg(28, 18, 19.5, 22, 1.2), seg(12, 26, 19.5, 20, 1.2), ell(19.5, 9, 1.8, 1.8, W); },
    horn() { for (const s of [-1, 1]) [...Array(16).keys()].forEach((k) => ell(19.5 + s * (5 + k * 0.62), 27 - k * 1.1 - (k > 8 ? (k - 8) * 0.4 : 0), 3.6 - k * 0.2, 3.4 - k * 0.18, k % 3 ? C[1] : C[0])), ell(19.5, 27, 5.5, 4); },
    fist() { ell(20, 19, 9, 7.5), [0, 1, 2, 3].forEach((i) => seg(13 + i * 4.6, 13, 13 + i * 4.6, 18, 0.6, C[3])), seg(12, 22, 20, 22, 1.6, C[0]), seg(16, 26, 25, 31, 2.6); },
    glass() { seg(12, 9, 27, 9, 1), seg(12, 30, 27, 30, 1), [...Array(10).keys()].forEach((j) => { for (let x = -6 + j * 0.6; x <= 6 - j * 0.6; x++) P.put(19.5 + x, 10 + j, j > 3 ? W : C[2]), P.put(19.5 + x, 29 - j, j < 4 ? W : C[2]); }); },
    wave() { for (const r of [5, 9, 13]) for (let a = 0; a < 60; a++) { const t = Math.PI * (1 + a / 59); P.put(19.5 + Math.cos(t) * r, 28 + Math.sin(t) * r, r === 5 ? W : C[0]), P.put(19.5 + Math.cos(t) * (r - 1), 28 + Math.sin(t) * (r - 1), C[1]); } seg(8, 29, 31, 29, 1, C[2]); },
    skull() { ell(19.5, 17, 9, 8, W), [...Array(6).keys()].forEach((j) => { for (let x = -5; x <= 5; x++) P.put(19.5 + x, 24 + j, (x + 10) % 3 ? W : 0x2a1c14); }), ell(15.5, 18, 2.6, 2.6, 0x1a1008), ell(23.5, 18, 2.6, 2.6, 0x1a1008), ell(19.5, 22, 1.2, 1.6, 0x1a1008); },
    twin() { seg(10, 28, 22, 10, 1.5, 0x6a6478), seg(16, 30, 28, 12, 1.6, W), seg(13, 24, 20, 30, 1.1), seg(8, 22, 13, 27, 1, 0x4a4458); },
  })[kind]?.();
  P.done();
  return key;
}
// ══ 명패 벽 (470 × 324) ══
export const PW = { W: 470, H: 324, list: [60, 54], fallen: [300, 54] };
export function plateWallKey(h) {
  const key = "gp_wall";
  if (h.textures.exists(key)) return key;
  const { W, H } = PW, P = cvs(h, key, W, H), L = [[70, 300, 170, 0.9], [235, 304, 200, 0.9], [400, 300, 170, 0.9], [235, 40, 240, 0.6]];
  box(P, 0, 0, W - 1, H - 1, (x, y) => lamp(x, y, stoneW(x, y, 17, 30, 16), L, 0.5));
  for (const [x0, x1, col] of [[34, 268, [0x6a2420, 0x421412]], [284, 438, [0x2c2a30, 0x18161c]]]) {
    box(P, x0 - 9, 26, x1 + 9, 262, (x, y) => { const e = Math.min(x - x0 + 9, x1 + 9 - x, y - 26, 262 - y); return lamp(x, y, e < 9 ? (e === 0 ? 0x120a06 : e === 1 ? BRASS[0] : e < 4 ? BRASS[2] : e === 4 ? 0x1c110a : e > 7 ? 0x120a06 : WOOD[2]) : mix(col[0], col[1], vn(x * 0.06, y * 0.06, 4) * 0.8 + (((x + y) % 14 === 0 || (x - y + 900) % 14 === 0) ? -0.15 : 0)), L, 0.3); });
  }
  box(P, 16, 284, W - 17, 291, (x, y) => lamp(x, y, y === 284 ? 0xe0ac70 : y === 291 ? 0x1c110a : mix(WOOD[0], WOOD[2], vn(x * 0.05, y, 5)), L, 0.2));
  for (const x of [40, 160, 310, 430]) for (let j = 0; j < 16; j++) for (let i = 0; i < 8 - j * 0.4; i++) P.put(x + i, 292 + j, lamp(x, 292 + j, WOOD[2], L, 0.3));
  P.done();
  return key;
}
export function barPlateKey(h, rank, dead, me) {
  const key = `gp_bar_${rank}_${dead ? 1 : 0}_${me ? 1 : 0}`;
  if (h.textures.exists(key)) return key;
  const col = dead ? 0x3a3634 : [0x9a6c44, 0xc87a48, 0x8a8880, 0xa8b4c0, 0xe0e4ec, 0xf0c850, 0x4a4454][rank], W = dead ? 138 : 216, H = 25, P = cvs(h, key, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ex = Math.min(x, W - 1 - x), ey = Math.min(y, H - 1 - y); if (ex + ey < 5) continue; const e = Math.min(ex, ey, ex + ey - 5), lit = (W - x + (H - y) * 4) / (W + H * 4); let c = mix(col, lit > 0.5 ? 0xffffff : 0x000000, Math.abs(lit - 0.5) * 0.6 + (vn(x * (rank ? 0.3 : 0.05), y * 0.5, 4) - 0.5) * 0.16); e < 1 ? (c = mix(col, 0, 0.7)) : e < 2 ? (c = mix(col, y < H / 2 ? 0xffffff : 0, 0.4)) : e < 3 && (c = mix(col, 0, 0.28)); me && e > 2 && e < 4 && (c = 0xffe08a); P.put(x, y, c); }
  for (const x of [8, W - 9]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) Math.hypot(i, j) <= 2.3 && P.put(x + i, 12 + j, i + j < 0 ? IRON[0] : IRON[3]);
  P.done();
  return key;
}
