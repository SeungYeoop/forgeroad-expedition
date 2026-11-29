// 상자 전리품 창 그림 (2026-11-30 알비온식 작은 창 · 진짜 상자 모양)
//   둥근 아치 뚜껑(널판 · 쇠띠 둘 · 등급 테두리 · 이름판) → 경첩 띠 → 몸통 앞판(모서리 쇠 · 리벳) 안에 천 깐 칸 3×4 → 아래 값 줄
//   등급마다 재질: 0 참나무+쇠 · 1 쇠판+리벳 · 2 짙은 나무+금테 · 3 흑단+금+룬 / 안쪽 천: 삼베 · 회색 모직 · 붉은 벨벳 · 보라 벨벳
export const CW = 124, CH = 236;
export const CL = {
  lidH: 38, // 뚜껑 높이 (아치)
  hinge: [38, 44], // 경첩 띠 y0 y1
  cav: [9, 50, CW - 10, 178], // 안쪽 칸 자리 x0 y0 x1 y1
  plate: [CW / 2, 22], // 이름판 가운데
  valY: 186, btnY: 214,
};
const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };
const hs = (x, y, k = 0) => { let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y, k = 0) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const a = hs(ix, iy, k), b = hs(ix + 1, iy, k), c = hs(ix, iy + 1, k), d = hs(ix + 1, iy + 1, k); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const MAT = [
  { wood: 0x9a6a3e, wood2: 0x7a5030, band: 0x6a6660, bandHi: 0xb8b4ac, rivet: 0xd8d2c8, lining: 0x9a8a68, liningD: 0x6a5a40, trim: 0x8a8478, rune: 0 },
  { wood: 0x767a84, wood2: 0x5e626c, band: 0x3e4048, bandHi: 0xc8ccd8, rivet: 0xeef0f6, lining: 0x62646e, liningD: 0x3e4048, trim: 0xb0b6c2, rune: 0 },
  { wood: 0x62381e, wood2: 0x4a2816, band: 0xb08020, bandHi: 0xffe8a0, rivet: 0xfff4c0, lining: 0x9a1e28, liningD: 0x5a0c14, trim: 0xe8b840, rune: 0 },
  { wood: 0x2e2234, wood2: 0x201826, band: 0xc89a30, bandHi: 0xfff0b8, rivet: 0xfff6c8, lining: 0x52267a, liningD: 0x2a1242, trim: 0xf0c858, rune: 0xb878ff },
];
export function chestWinKey(h, tier) {
  const key = `chw2_${tier}`;
  if (h.textures.exists(key)) return key;
  const M = MAT[tier], W = CW, H = CH;
  const cv = h.textures.createCanvas(key, W, H), c = cv.getContext(), img = c.createImageData(W, H), d = new Uint32Array(img.data.buffer);
  const put = (x, y, col) => { x = Math.round(x), y = Math.round(y); x >= 0 && y >= 0 && x < W && y < H && (d[y * W + x] = ((255 << 24) | ((col & 255) << 16) | (col & 0xff00) | ((col >> 16) & 255)) >>> 0); };
  const get = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[y * W + x] >>> 24);
  const box = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, f(x, y)); };
  const rivet = (x, y) => { put(x, y, M.rivet), put(x + 1, y, M.bandHi), put(x, y + 1, mix(M.band, 0, 0.2)), put(x + 1, y + 1, mix(M.band, 0, 0.55)); };
  const wood = (x, y, ph, k) => {
    const r = Math.floor(y / ph), seam = y % ph === ph - 1, base = r % 2 ? M.wood2 : M.wood;
    if (tier === 1) return seam ? mix(base, 0, 0.5) : mix(base, (hs(x, y, 9) > 0.97 ? 0xffffff : 0), hs(x, y, 9) > 0.97 ? 0.18 : (vn(x * 0.2, y * 0.2, r) - 0.5) * 0.1);
    let col = mix(base, 0x000000, (vn(x * 0.07, y * 0.6 + r * 5, r + k) - 0.5) * 0.45);
    hs(x >> 2, r, 7 + k) > 0.93 && (col = mix(col, 0, 0.3));
    return seam ? mix(base, 0, 0.55) : y % ph === 0 ? mix(col, 0xffffff, 0.14) : col;
  };
  // ── 뚜껑: 아치 (위가 둥글다) — 바깥 테는 등급 색 ──
  const L = CL.lidH, archR = W / 2 - 1;
  for (let y = 0; y < L; y++)
    for (let x = 0; x < W; x++) {
      const dy = L - y, dx = x + 0.5 - W / 2, top = (dy / (L - 2)) ** 2 + (dx / archR) ** 2;
      if (top > 1 && y < L - 1) continue;
      const edge = top > 0.86 || x < 2 || x > W - 3;
      put(x, y, edge ? (top > 0.95 || x < 1 || x > W - 2 ? 0x120a06 : y < L / 2 ? M.trim : mix(M.trim, 0, 0.3)) : mix(wood(x, y, 7, 1), 0xffffff, Math.max(0, 0.18 - y / L * 0.25)));
    }
  // 뚜껑 쇠띠 둘 (아치를 따라) + 리벳
  for (const bx of [24, W - 31]) for (let y = 0; y < L; y++) for (let i = 0; i < 7; i++) {
    const x = bx + i, dy = L - y, dx = x + 0.5 - W / 2;
    if ((dy / (L - 2)) ** 2 + (dx / archR) ** 2 > 0.9) continue;
    put(x, y, i < 2 ? M.bandHi : i > 4 ? mix(M.band, 0, 0.45) : M.band);
    i === 3 && y % 9 === 4 && rivet(x - 1, y);
  }
  // 이름판 (가운데) — 글은 glue가 얹는다
  { const [px, py] = CL.plate, pw = 74, ph = 15; box(px - pw / 2, py - ph / 2, px + pw / 2, py + ph / 2, (x, y) => { const e = Math.min(x - (px - pw / 2), px + pw / 2 - x, y - (py - ph / 2), py + ph / 2 - y); return e < 1 ? 0x120a06 : e < 2 ? (y < py ? mix(M.trim, 0xffffff, 0.35) : mix(M.trim, 0, 0.35)) : mix(0x2a1c12, 0, (y - py + ph / 2) / ph * 0.4); }); rivet(px - pw / 2 + 3, py - 1), rivet(px + pw / 2 - 4, py - 1); }
  // 전설: 뚜껑에 빛나는 룬 점
  if (M.rune) for (const [rx, ry] of [[14, 26], [W - 16, 26], [40, 10], [W - 42, 10]]) (put(rx, ry, 0xffffff), put(rx + 1, ry, M.rune), put(rx - 1, ry, M.rune), put(rx, ry + 1, M.rune), put(rx, ry - 1, M.rune));
  // ── 경첩 띠 ──
  const [h0, h1] = CL.hinge;
  box(0, h0, W - 1, h1, (x, y) => (x < 1 || x > W - 2 ? 0x120a06 : y === h0 ? M.bandHi : y === h1 ? mix(M.band, 0, 0.6) : mix(M.band, 0, (y - h0) / (h1 - h0) * 0.35)));
  for (const hx of [20, W - 28]) box(hx, h0 - 3, hx + 8, h1 + 3, (x, y) => (y < h0 ? M.bandHi : (x + y) % 4 === 0 ? mix(M.band, 0, 0.5) : M.band));
  // ── 몸통 앞판 ──
  box(0, h1 + 1, W - 1, H - 1, (x, y) => (x < 1 || x > W - 2 || y > H - 2 ? 0x120a06 : x < 3 || x > W - 4 ? mix(M.trim, 0, 0.35) : wood(x, y, 9, 2)));
  // 안쪽 칸 자리: 짙은 안쪽 벽 + 천
  const [cx0, cy0, cx1, cy1] = CL.cav;
  box(cx0 - 3, cy0 - 3, cx1 + 3, cy1 + 3, (x, y) => { const e = Math.min(x - (cx0 - 3), cx1 + 3 - x, y - (cy0 - 3), cy1 + 3 - y); return e < 1 ? 0x0e0806 : mix(M.wood2, 0, 0.6 - e * 0.08); });
  box(cx0, cy0, cx1, cy1, (x, y) => {
    const t = (y - cy0) / (cy1 - cy0), fold = Math.sin(x * 0.12 + Math.sin(y * 0.07) * 2) * 0.1;
    let col = mix(M.lining, M.liningD, 0.35 + (vn(x * 0.3, y * 0.3, 4) - 0.5) * 0.25 + fold + Math.max(0, 0.35 - t * 2));
    (x + y) % 4 === 0 && (col = mix(col, 0, 0.07));
    return col;
  });
  // 모서리 쇠 (몸통 아래 두 귀 · 위 두 귀) + 리벳
  const corner = (x0, y0, fx, fy) => { for (let j = 0; j < 12; j++) for (let i = 0; i < 12 - j; i++) { const x = fx ? x0 - i : x0 + i, y = fy ? y0 - j : y0 + j; put(x, y, i + j < 2 ? M.bandHi : i + j > 9 ? mix(M.band, 0, 0.5) : M.band); } rivet(fx ? x0 - 4 : x0 + 3, fy ? y0 - 4 : y0 + 3); };
  corner(1, h1 + 1, 0, 0), corner(W - 2, h1 + 1, 1, 0), corner(1, H - 2, 0, 1), corner(W - 2, H - 2, 1, 1);
  // 값 줄 아래 가는 쇠띠
  box(4, CL.valY + 13, W - 5, CL.valY + 14, (x, y) => (y === CL.valY + 13 ? mix(M.trim, 0xffffff, 0.2) : mix(M.trim, 0, 0.5)));
  // 바깥 그림자 (아치 바깥은 비워 둔다)
  c.putImageData(img, 0, 0);
  cv.refresh();
  return key;
}
