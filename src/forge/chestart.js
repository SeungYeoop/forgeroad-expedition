// 상자 창 그림 (2026-11-30): 진짜 열린 상자 — 위로 젖힌 뚜껑(안쪽 판 · 쇠띠 · 경첩 · 이름판) + 몸통(앞판 · 모서리 쇠 · 리벳 · 자물쇠판) + 천을 깐 안쪽(물건 자리)
//   등급마다 재질이 다르다: 0 나무(참나무 · 쇠띠 · 삼베) · 1 철(쇠판 · 리벳 · 회색 모직) · 2 황금(짙은 나무 · 금테 · 붉은 벨벳) · 3 전설(흑단 · 금 · 빛나는 룬 · 보라 벨벳)
export const CW = 276, CH = 344;
export const CL = {
  lidTop: 6, lidBot: 92, // 뚜껑 (젖혀진 안쪽)
  cav: [20, 104, CW - 20, 268], // 안쪽 칸 자리 x0 y0 x1 y1
  plate: [CW / 2, 36], // 이름판 가운데
  lock: [CW / 2, 300], // 자물쇠판
  btnY: 316,
};
const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };
const hs = (x, y, k = 0) => { let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y, k = 0) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const a = hs(ix, iy, k), b = hs(ix + 1, iy, k), c = hs(ix, iy + 1, k), d = hs(ix + 1, iy + 1, k); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const MAT = [
  { wood: 0x8a6038, wood2: 0x6a4626, band: 0x6a6660, bandHi: 0xa8a49c, rivet: 0xc8c2b8, lining: 0x8a7a5a, liningD: 0x5a4c34, trim: 0x8a6a40, rune: 0 },
  { wood: 0x6a6e78, wood2: 0x50545e, band: 0x3e4048, bandHi: 0xb8bcc8, rivet: 0xe0e4ec, lining: 0x5a5c66, liningD: 0x34363e, trim: 0x9aa0ac, rune: 0 },
  { wood: 0x5a3422, wood2: 0x42241a, band: 0xb08020, bandHi: 0xffe08a, rivet: 0xfff0b0, lining: 0x8a1a22, liningD: 0x520a12, trim: 0xe8b840, rune: 0 },
  { wood: 0x2a2030, wood2: 0x1c1422, band: 0xc89a30, bandHi: 0xfff0b0, rivet: 0xfff4c0, lining: 0x4a2270, liningD: 0x24103a, trim: 0xe8c050, rune: 0xb070ff },
];
export function chestWinKey(h, tier) {
  const key = `chw_${tier}`;
  if (h.textures.exists(key)) return key;
  const M = MAT[tier], W = CW, H = CH;
  const cv = h.textures.createCanvas(key, W, H), c = cv.getContext(), img = c.createImageData(W, H), d = new Uint32Array(img.data.buffer);
  const put = (x, y, col) => { x = Math.round(x), y = Math.round(y); x >= 0 && y >= 0 && x < W && y < H && (d[y * W + x] = ((255 << 24) | ((col & 255) << 16) | (col & 0xff00) | ((col >> 16) & 255)) >>> 0); };
  const box = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, f(x, y)); };
  // 나무 판 (가로 판자 · 결 · 판 사이 홈) — 철 상자는 쇠판 (두드린 자국)
  const planks = (x0, y0, x1, y1, ph, light) => box(x0, y0, x1, y1, (x, y) => {
    const r = Math.floor((y - y0) / ph), seam = (y - y0) % ph === ph - 1, top = (y - y0) % ph === 0;
    const base = r % 2 ? M.wood2 : M.wood;
    let col = mix(base, 0x000000, 0.12 - light * 0.2 + (vn(x * 0.06, y * 0.5 + r * 7, r) - 0.5) * (tier === 1 ? 0.12 : 0.35));
    tier !== 1 && hs(x >> 2, r, 3) > 0.94 && (col = mix(col, 0x000000, 0.3));
    tier === 1 && hs(x, y, 9) > 0.985 && (col = mix(col, 0xffffff, 0.2));
    return seam ? mix(base, 0x000000, 0.55) : top ? mix(col, 0xffffff, 0.12) : col;
  });
  const band = (x0, y0, x1, y1, vert) => box(x0, y0, x1, y1, (x, y) => {
    const u = vert ? (x - x0) / Math.max(1, x1 - x0) : (y - y0) / Math.max(1, y1 - y0);
    return u < 0.2 ? M.bandHi : u > 0.8 ? mix(M.band, 0x000000, 0.45) : mix(M.band, 0x000000, (vn(x * 0.3, y * 0.3, 5) - 0.5) * 0.25);
  });
  const rivet = (x, y) => { put(x, y, M.rivet), put(x + 1, y, mix(M.band, 0, 0.2)), put(x, y + 1, mix(M.band, 0, 0.3)), put(x + 1, y + 1, mix(M.band, 0, 0.5)); };
  // ── 뚜껑 (위로 젖혀 안쪽이 보인다: 위가 좁은 사다리꼴) ──
  const { lidTop: lt, lidBot: lb } = CL;
  for (let y = lt; y <= lb; y++) {
    const t = (y - lt) / (lb - lt), inset = Math.round(14 * (1 - t));
    for (let x = inset; x < W - inset; x++) {
      const edge = x - inset < 4 || W - inset - x <= 4 || y - lt < 4;
      put(x, y, edge ? mix(M.band, 0x000000, 0.15 + (y - lt < 4 ? -0.1 : 0.2)) : mix(t < 0.5 ? M.wood2 : M.wood, 0x000000, 0.35 - t * 0.25 + (vn(x * 0.05, y * 0.4, 2) - 0.5) * 0.3 + ((y - lt) % 13 === 12 ? 0.3 : 0)));
    }
  }
  // 뚜껑 안쪽 쇠띠 둘 · 경첩
  for (const bx of [52, W - 60]) for (let y = lt + 4; y <= lb; y++) { const t = (y - lt) / (lb - lt), ins = 14 * (1 - t); for (let i = 0; i < 9; i++) { const x = Math.round(bx + (bx < W / 2 ? -1 : 1) * (14 - ins) * 0.3 + i); put(x, y, i < 2 ? M.bandHi : i > 6 ? mix(M.band, 0, 0.45) : M.band); } (y - lt) % 14 === 6 && rivet(bx + 3, y); }
  // 이름판 (가운데 위)
  { const [px, py] = CL.plate, pw = 110, phh = 18; box(px - pw / 2, py - phh / 2, px + pw / 2, py + phh / 2, (x, y) => { const e = Math.min(x - (px - pw / 2), px + pw / 2 - x, y - (py - phh / 2), py + phh / 2 - y); return e < 1 ? 0x1a120a : e < 3 ? (y < py ? mix(M.trim, 0xffffff, 0.3) : mix(M.trim, 0, 0.3)) : mix(tier >= 2 ? 0x2a1a10 : 0x3a2a1a, 0x000000, (y - py + phh / 2) / phh * 0.4); }); for (const [rx, ry] of [[px - pw / 2 + 4, py], [px + pw / 2 - 5, py]]) rivet(rx, ry); }
  // 전설: 뚜껑 안쪽에 빛나는 룬
  if (M.rune) for (let k = 0; k < 7; k++) { const rx = 30 + k * 34, ry = 68 + (k % 2) * 6; for (let j = 0; j < 7; j++) put(rx + (j % 3 === 0 ? 2 : 0), ry + j, mix(M.rune, 0xffffff, 0.3)); put(rx + 3, ry + 2, M.rune), put(rx + 4, ry + 3, M.rune), put(rx - 1, ry + 4, M.rune); }
  // ── 경첩 줄 (뚜껑과 몸통 사이) ──
  band(6, lb + 1, W - 7, lb + 6, !1);
  for (const hx of [56, W - 64]) box(hx - 4, lb - 4, hx + 10, lb + 10, (x, y) => ((x + y) % 5 === 0 ? mix(M.band, 0, 0.4) : y < lb + 2 ? M.bandHi : M.band));
  // ── 몸통 옆벽 (안쪽이 보이는 테두리) + 안쪽 천 ──
  const [cx0, cy0, cx1, cy1] = CL.cav;
  planks(4, lb + 7, W - 5, H - 5, 12, 0.1);
  box(cx0 - 6, cy0 - 6, cx1 + 6, cy1 + 6, (x, y) => { const e = Math.min(x - (cx0 - 6), cx1 + 6 - x, y - (cy0 - 6), cy1 + 6 - y); return e < 2 ? 0x120a06 : mix(M.wood2, 0x000000, 0.55 - e * 0.05); }); // 안쪽 벽 그늘
  box(cx0, cy0, cx1, cy1, (x, y) => {
    // 천: 결 · 위쪽 그늘(뚜껑 그림자) · 주름
    const t = (y - cy0) / (cy1 - cy0), fold = Math.sin(x * 0.09 + Math.sin(y * 0.05) * 2) * 0.12;
    let col = mix(M.lining, M.liningD, 0.35 + (vn(x * 0.25, y * 0.25, 4) - 0.5) * 0.3 + fold + Math.max(0, 0.4 - t * 1.5));
    (x + y) % 4 === 0 && (col = mix(col, 0x000000, 0.08));
    return col;
  });
  // 모서리 쇠 (몸통 네 귀) · 세로 쇠띠 · 리벳
  for (const [bx, by] of [[4, lb + 7], [W - 23, lb + 7], [4, H - 24], [W - 23, H - 24]]) { box(bx, by, bx + 18, by + 18, (x, y) => ((x - bx) + (y - by) < 20 || (bx > W / 2 && (bx + 18 - x) + (y - by) < 20) ? M.band : 0) || mix(M.band, 0, 0.2)); rivet(bx + 4, by + 4), rivet(bx + 12, by + 12); }
  for (const bx of [52, W - 60]) { band(bx, cy1 + 8, bx + 8, H - 6, !0); for (let y = cy1 + 12; y < H - 8; y += 10) rivet(bx + 3, y); }
  // 앞 테 (안쪽 칸 바로 아래 두꺼운 가로 판)
  band(6, cy1 + 7, W - 7, cy1 + 12, !1);
  // 자물쇠판 (가운데 아래) + 열쇠 구멍
  { const [kx, ky] = CL.lock; box(kx - 16, ky - 14, kx + 16, ky + 12, (x, y) => { const e = Math.min(x - (kx - 16), kx + 16 - x, y - (ky - 14), ky + 12 - y); return e < 1 ? 0x120a06 : y < ky - 8 ? mix(M.trim, 0xffffff, 0.35) : mix(M.trim, 0x000000, (y - ky + 14) / 26 * 0.5); }); box(kx - 2, ky - 6, kx + 2, ky + 2, () => 0x0a0604); box(kx - 1, ky + 2, kx + 1, ky + 6, () => 0x0a0604); for (const [rx, ry] of [[kx - 12, ky - 10], [kx + 11, ky - 10], [kx - 12, ky + 8], [kx + 11, ky + 8]]) rivet(rx, ry); }
  // 바깥 테 + 그늘
  for (let x = 0; x < W; x++) put(x, H - 1, 0x0a0604), put(x, H - 2, 0x1e140c);
  for (let y = lb + 7; y < H; y++) put(3, y, 0x0a0604), put(W - 4, y, 0x0a0604);
  c.putImageData(img, 0, 0);
  cv.refresh();
  return key;
}
