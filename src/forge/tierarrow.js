// 티어 화살 · 쇠뇌 볼트 몸통 (12/21): 주인공이 쏘는 화살을 티어마다 새로 그린 도트 그림으로 — 1 나무 화살 · 2~3 강철 촉 · 4~5 넓은 촉 + 속성 깃 · 6~7 미늘 촉 + 빛 깃 · 8 수정 창촉 · 9 금빛 날개 촉
//   도트를 칸 단위로 찍고 어두운 외곽선 + 4티어부터 속성 빛무리. 장면 텍스처에 한 번만 만든다 (열쇠 arw_종류_티어_속성)
import { palOf } from "./tierpow.js";
import { TCOL } from "./fxtiercol.js";

const WOOD = [0xe0b478, 0xb08048, 0x7a5430, 0x4a3018], IRON = [0xb8bec8, 0x7a8290, 0x4a505c], STEEL = [0xffffff, 0xd8e2ee, 0x9aa6b8, 0x56627a], GOLDP = [0xfffbe0, 0xffe08a, 0xf0b440, 0xa86a18];
const OUT = 0x120e0c;
// 촉의 반폭 (끝 → 뒤). 6티어부터 미늘이 뒤로 걸린다
const HEAD = {
  1: [0, 1, 1],
  2: [0, 1, 1, 2],
  3: [0, 1, 2, 2, 1],
  4: [0, 1, 2, 3, 3, 1],
  5: [0, 1, 2, 3, 4, 3, 1],
  6: [0, 1, 1, 2, 3, 4, 5, 2, 1],
  7: [0, 1, 1, 2, 3, 4, 5, 6, 2, 1],
  8: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 2, 1],
  9: [0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 3, 1],
};

function design(g, el, bolt) {
  const E = palOf(el, g) ?? TCOL[el] ?? TCOL.phys, C = TCOL[el] ?? TCOL.phys;
  const hd = HEAD[g], HL = hd.length, HW = Math.max(...hd);
  const shaftL = Math.round((bolt ? 10 : 15) + g * (bolt ? 1.2 : 2)), FL = (bolt ? 4 : 6) + Math.round(g * 0.6), FH = (bolt ? 1 : 2) + Math.floor(g / 3);
  const sw = g >= 6 ? 2 : 1, L = HL + shaftL, H = Math.max(HW + 3, FH + 1) * 2 + sw + 4, cy = (H - sw) >> 1, x0 = 5;
  const P = new Map(), put = (x, y, c) => P.set(`${x},${y}`, c);
  // 대: 위 밝게 · 아래 어둡게. 1~3 나무 · 4~5 검은 칠 + 속성 띠 · 6~8 속성 쇠 · 9 금
  const SH = g <= 3 ? [WOOD[0], WOOD[1], WOOD[2]] : g <= 5 ? [0x5a463a, 0x3a2a22, 0x1e1612] : g <= 8 ? [mix(C[1], E[1], 0.4), C[3], C[4]] : [GOLDP[1], GOLDP[2], GOLDP[3]];
  for (let i = 0; i < shaftL; i++) {
    const x = x0 + i, band = g >= 4 && (i === FL + 1 || i === shaftL - 2 || (g >= 7 && i === ((shaftL + FL) >> 1)));
    if (sw === 1) put(x, cy, band ? E[1] : i % 5 === 2 && g <= 3 ? SH[0] : SH[1]);
    else put(x, cy, band ? E[0] : SH[0]), put(x, cy + 1, band ? E[2] : SH[2]);
  }
  put(x0 - 1, cy, g <= 3 ? WOOD[3] : SH[2]), sw > 1 && put(x0 - 1, cy + 1, SH[2]); // 오늬
  // 깃: 뒤로 쓸린 평행사변형 날개. 위 날개 밝게 · 아래 날개 어둡게 · 깃 결 줄무늬
  const FC = g === 1 ? [0xd8d2c6, 0xa8a094, 0x6e685e] : g <= 3 ? [0xfaf6ee, g === 3 ? 0xd04a38 : 0xc8beb0, g === 3 ? 0x7a2418 : 0x7a7064] : g <= 5 ? [mix(E[1], 0xffffff, 0.3), C[2], C[3]] : g <= 8 ? [E[0], mix(C[1], E[1], 0.4), C[2]] : [GOLDP[0], GOLDP[1], GOLDP[3]];
  for (let k = 1; k <= FH; k++) {
    const len = FL - k + 1;
    for (let i = 0; i < len; i++) {
      const x = x0 + i + k - 1 - (k >> 1) * 0, st = (i + k) % 3 === 0;
      put(x - k + 1, cy - k, k === FH ? FC[0] : st ? FC[0] : FC[1]);
      put(x - k + 1, cy + sw - 1 + k, k === FH ? FC[1] : st ? FC[1] : FC[2]);
    }
  }
  // 촉: 끝이 오른쪽. 윗면 밝게 · 가운데 등줄 · 아랫면 어둡게. 1 쇠 · 2~3 강철 · 4~5 속성 쇠 · 6~8 덧색 · 9 금
  const M = g === 1 ? [IRON[0], IRON[1], IRON[2]] : g <= 3 ? [STEEL[0], STEEL[2], STEEL[3]] : g <= 5 ? [mix(C[0], 0xffffff, 0.4), C[2], C[3]] : g <= 8 ? [E[0], mix(C[1], E[2], 0.4), C[3]] : [GOLDP[0], GOLDP[2], GOLDP[3]];
  const tip = x0 + L - 1;
  for (let i = 0; i < HL; i++) {
    const x = tip - i, w = hd[i];
    for (let y = -w; y <= w + sw - 1; y++) {
      const ridge = y === 0 || (sw > 1 && y === 1 && i < 2), up = y < 0;
      put(x, cy + y, ridge ? (i < 2 ? 0xffffff : M[0]) : up ? (y === -w ? M[0] : g >= 8 && (i + y) % 3 === 0 ? 0xffffff : M[1]) : y === w + sw - 1 ? M[2] : M[1]);
    }
    // 미늘 (6~): 가장 넓은 칸에서 뒤로 비스듬히
    if (g >= 6 && w === HW) for (let k = 1; k <= (g >= 8 ? 3 : 2); k++) put(x - k, cy - w + k - 1, M[0]), put(x - k, cy + w + sw - k, M[2]);
  }
  // 9: 촉 뿌리 양옆 작은 금 날개 + 붉은 보석
  if (g >= 9) { const bx = tip - HL; for (let k = 0; k < 3; k++) put(bx - k, cy - 2 - k, GOLDP[0]), put(bx - k, cy + sw + 1 + k, GOLDP[2]); put(bx + 1, cy, 0xff4a6a), put(bx + 1, cy + 1, 0xa81838); }
  const has = (k) => P.has(k), O = new Map(), G1 = new Map(), G2 = new Map();
  const ring = (src, dst, diag) => src.forEach((_, k) => { const [x, y] = k.split(",").map(Number); for (const [dx, dy] of diag ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = `${x + dx},${y + dy}`; has(q) || O.has(q) || G1.has(q) || dst.set(q, 1); } });
  ring(P, O, !1);
  g >= 6 && (ring(O, G1, !0), g >= 8 && ring(G1, G2, !1));
  return { P, O, G1, G2, W: L + x0 + 5, H, glow: g >= 6 ? E[1] : 0, out: g >= 6 ? mix(C[4], 0, 0.4) : OUT };
}
const mix = (a, b, t) => [16, 8, 0].reduce((s, k) => s | (Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k), 0);

const hex = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
// 텍스처 열쇠를 돌려준다 (없으면 만든다)
export function arrowTex(sc, g, el, bolt) {
  const e = TCOL[el] ? el : "phys", key = `arw_${bolt ? "b" : "a"}${g}_${e}`;
  if (sc.textures.exists(key)) return key;
  const D = design(Math.max(1, Math.min(9, g | 0)), e, bolt), t = sc.textures.createCanvas(key, D.W, D.H), c = t.getContext();
  const dot = (k, f) => { const [x, y] = k.split(",").map(Number); c.fillStyle = f; c.fillRect(x, y, 1, 1); };
  D.glow && (D.G2.forEach((_, k) => dot(k, hex(D.glow, 0.14))), D.G1.forEach((_, k) => dot(k, hex(D.glow, 0.32))));
  D.O.forEach((_, k) => dot(k, hex(D.out, 0.92)));
  D.P.forEach((v, k) => dot(k, hex(v)));
  t.refresh();
  return key;
}
