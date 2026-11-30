// 판매소 그림 (2026-11-29 고급판) — 거점 판매소 창의 가게 장면
//   널벽(세로 판자 · 못 · 그을린 결) + 선반 둘(항아리 · 물약 병 · 천 두루마리 · 두루마리 · 상자) + 말린 약초 다발 · 걸어 둔 방패와 칼 · 등불 고리
//   + 넓은 계산대(초록 펠트 깐 윗면 · 앞판) — 상인은 벽과 계산대 사이에 선다
//   저울(받침 · 기울어지는 막대 · 접시 둘) · 손종 · 동전 더미
export const SW = 268, SH = 228;
export const S = {
  merchant: [134, 116], // 상인 발밑 (계산대에 가려진다)
  counterY: 104, felt: [8, 112, 172, 204], // 펠트 x0 y0 x1 y1
  slots: { x0: 30, y0: 127, gap: 30, cols: 5, rows: 3, rowGap: 30 },
  scale: [220, 98], bell: [246, 214], lantern: [134, 2], board: [10, 6, 96, 44],
};
export const mixN = (a, b, t) => {
  t = Math.max(0, Math.min(1, t));
  const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
export const hs = (x, y, k = 0) => {
  let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export const vn = (x, y, k = 0) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hs(ix, iy, k), b = hs(ix + 1, iy, k), c = hs(ix, iy + 1, k), d = hs(ix + 1, iy + 1, k);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export function cvs(h, key, w, hh) {
  const cv = h.textures.createCanvas(key, w, hh), c = cv.getContext(), img = c.createImageData(w, hh), d = new Uint32Array(img.data.buffer);
  return {
    w, h: hh,
    put(x, y, col) {
      x = Math.round(x), y = Math.round(y);
      if (x < 0 || y < 0 || x >= w || y >= hh) return;
      d[y * w + x] = ((255 << 24) | ((col & 255) << 16) | (col & 0xff00) | ((col >> 16) & 255)) >>> 0;
    },
    done() {
      c.putImageData(img, 0, 0);
      cv.refresh();
    },
  };
}
export const WOOD = [0x9a6c44, 0x7a5232, 0x5e3e24, 0x442c18, 0x2a1a0e];
export const box = (P, x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P.put(x, y, f(x, y)); };

// ── 가게 벽 + 선반 + 물건 ──
export function wallKey(h) {
  const key = "sh2_wall";
  if (h.textures.exists(key)) return key;
  const W = SW, H = S.counterY + 8, P = cvs(h, key, W, H);
  // 세로 판자 벽: 판마다 폭·색이 다르고, 결 · 옹이 · 못
  for (let x0 = 0, k = 0; x0 < W; k++) {
    const bw = 13 + Math.floor(hs(k, 1) * 6), base = WOOD[1 + Math.floor(hs(k, 2) * 2)];
    for (let x = x0; x < Math.min(W, x0 + bw); x++)
      for (let y = 0; y < H; y++) {
        const e = x === x0 ? -0.35 : x === x0 + bw - 1 ? -0.55 : 0;
        let col = mixN(base, 0x2a1a0e, 0.25 - e + (vn(x * 0.25, y * 0.04, k) - 0.5) * 0.35);
        (x - x0 + Math.floor(y / 9)) % 5 === 0 && hs(x, y, k) > 0.5 && (col = mixN(col, 0x2a1a0e, 0.2));
        x === x0 && (col = 0x1e120a);
        // 위는 어둡고 등불 둘레는 따뜻하게
        col = mixN(col, 0x0e0806, Math.max(0, 0.35 - y / 120));
        col = mixN(col, 0xffb060, Math.max(0, 1 - Math.hypot(x - S.lantern[0], (y - S.lantern[1] - 14) * 1.3) / 70) * 0.35);
        P.put(x, y, col);
      }
    const kn = Math.floor(hs(k, 4) * H);
    hs(k, 5) > 0.5 && (P.put(x0 + 5, kn, 0x2a1a0e), P.put(x0 + 6, kn, 0x2a1a0e), P.put(x0 + 5, kn + 1, 0x3a2414));
    for (const ny of [6, H - 14]) P.put(x0 + 2, ny, 0x8a8478), P.put(x0 + 2, ny + 1, 0x3a3834);
    x0 += bw;
  }
  // 선반 두 줄 (왼쪽 · 오른쪽 — 가운데는 상인 자리)
  const shelf = (x0, x1, y) => {
    box(P, x0, y, x1, y + 3, (x, yy) => (yy === y ? 0xc8945a : yy === y + 3 ? 0x2a1a0e : WOOD[1]));
    for (const bx of [x0 + 4, x1 - 4]) for (let j = 0; j < 7; j++) for (let i = 0; i < 7 - j; i++) P.put(bx + (bx < (x0 + x1) / 2 ? i - 2 : -i + 2), y + 4 + j, i === 0 ? 0x8a8478 : 0x2e2c30);
  };
  const jar = (x, y, w, hh, c) => { // 항아리: 둥근 몸 + 목 + 마개
    for (let j = 0; j < hh; j++) { const t = j / hh, hw = (w / 2) * Math.sin(Math.PI * (0.18 + t * 0.82)) + 0.5; for (let i = -Math.ceil(hw); i <= hw; i++) P.put(x + i, y - j, mixN(c, i < -hw * 0.3 ? 0xffffff : 0x000000, i < -hw * 0.3 ? 0.2 : (i / hw) * 0.35 + 0.05)); }
    box(P, x - 2, y - hh - 2, x + 2, y - hh, (xx, yy) => (yy === y - hh - 2 ? 0xa87a4a : 0x6a4424));
  };
  const bottle = (x, y, c) => { // 물약 병: 둥근 바닥 + 가는 목 + 코르크 + 빛나는 물약
    for (let j = 0; j < 7; j++) for (let i = -3; i <= 3; i++) Math.hypot(i, j - 3) <= 3.4 && P.put(x + i, y - j, j < 4 ? mixN(c, 0xffffff, i < -1 ? 0.35 : 0) : mixN(0xc8d8e0, 0x000000, 0.2));
    box(P, x - 1, y - 11, x + 1, y - 7, (xx) => (xx === x - 1 ? 0xd8e8f0 : 0x8aa0b0));
    box(P, x - 1, y - 13, x + 1, y - 12, () => 0x9a6a3a);
    P.put(x - 2, y - 5, 0xffffff);
  };
  const bolt = (x, y, c) => { // 천 두루마리 (옆으로 눕힘)
    for (let j = 0; j < 7; j++) for (let i = 0; i < 18; i++) P.put(x + i, y - j, mixN(c, j < 2 ? 0xffffff : 0x000000, j < 2 ? 0.15 : (j - 2) * 0.06 + (i % 6 === 0 ? 0.15 : 0)));
    for (let j = 0; j < 7; j++) P.put(x + 18, y - j, mixN(c, 0x000000, 0.45)), P.put(x + 19, y - j, j === 3 ? mixN(c, 0x000000, 0.7) : mixN(c, 0x000000, 0.3));
  };
  const scroll = (x, y) => { for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) P.put(x + i, y - j, j === 0 ? 0xb8a070 : j === 3 ? 0xf4e8c8 : 0xe6d4a8); P.put(x + 5, y - 2, 0xa02a1a), P.put(x + 6, y - 2, 0xa02a1a); };
  const crate = (x, y, s) => box(P, x, y - s, x + s, y, (xx, yy) => (xx === x || yy === y - s || xx === x + s || yy === y || xx - x === yy - (y - s) ? WOOD[3] : mixN(WOOD[0], WOOD[2], (xx - x) / s)));
  const s1 = 36, s2 = 72;
  // 왼쪽 위 선반 자리에는 오늘의 수요판을 건다
  shelf(168, 264, s1), shelf(4, 100, s2), shelf(168, 264, s2);
  crate(178, s1 - 1, 13), jar(204, s1 - 1, 12, 15, 0x7a5a8a), bottle(220, s1 - 1, 0xe0b030), bottle(229, s1 - 1, 0x9a4ad8), jar(248, s1 - 1, 11, 12, 0x5a7a4a);
  bolt(10, s2 - 1, 0xb03a3a), bolt(10, s2 - 8, 0x3a6aa8), bolt(32, s2 - 1, 0xd8c890), crate(58, s2 - 1, 12), jar(84, s2 - 1, 12, 14, 0x8a6a4a);
  crate(172, s2 - 1, 11), bolt(188, s2 - 1, 0x4a8a5a), scroll(214, s2 - 1), scroll(214, s2 - 5), scroll(228, s2 - 1), jar(252, s2 - 1, 11, 13, 0x6a4a3a);
  // 오늘의 수요판 (왼쪽 위): 나무 테 + 짙은 칠판 + 분필 자국 · 걸이 끈 (내용은 glue가 얹는다)
  { const [bx0, by0, bx1, by1] = S.board;
    for (let k = 0; k < 6; k++) P.put((bx0 + bx1) / 2 - k, 1 + k, 0x8a7a5a), P.put((bx0 + bx1) / 2 + k, 1 + k, 0x8a7a5a);
    box(P, bx0, by0, bx1, by1, (x, y) => {
      const e = Math.min(x - bx0, bx1 - x, y - by0, by1 - y);
      if (e < 3) return e === 0 ? 0x1e120a : y === by0 + e && e < 3 ? 0xc8945a : WOOD[e === 1 ? 1 : 2];
      return mixN(0x26302a, 0x1a221e, vn(x * 0.3, y * 0.3, 7) * 0.6) + (hs(x, y, 3) > 0.97 ? 0x080808 : 0);
    });
    for (let i = 0; i < 9; i++) P.put(bx0 + 6 + i, by1 - 4 + (i % 3 === 0 ? 1 : 0), 0x8a9a8e); // 분필 지운 자국
  }
  // 걸어 둔 방패와 칼 (오른쪽 위)
  const [qx, qy] = [214, 16];
  for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) { const d = Math.hypot(i, j); d <= 10 && P.put(qx + i, qy + j, d > 8.8 ? 0x8a8478 : d < 2 ? 0xd8d4cc : ((i + j) % 6 === 0 ? 0x5a3a22 : i < 0 ? 0xa83a2a : 0x7a2a1e)); }
  for (let k = 0; k < 30; k++) { const x = 238 + k * 0.7, y = 2 + k; P.put(x, y, 0xd8d4cc), P.put(x + 1, y, 0x8a8478); }
  box(P, 236, 6, 244, 7, () => 0xc8a050);
  // 등불 고리 (등불은 glue에서 빛과 함께)
  for (let j = 0; j < 6; j++) P.put(S.lantern[0], j, 0x3a3834);
  P.done();
  return key;
}
// ── 계산대: 펠트 깐 윗면 + 두꺼운 앞판 (상인 앞에 그린다) ──
export function counterKey(h) {
  const key = "sh2_counter";
  if (h.textures.exists(key)) return key;
  const y0 = S.counterY, H = SH - y0, P = cvs(h, key, SW, H);
  const [fx0, fy0, fx1, fy1] = S.felt;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < SW; x++) {
      const Y = y + y0;
      let col;
      if (Y < y0 + 4) col = Y === y0 ? 0xd8a46a : mixN(0xb07a48, 0x7a5232, (Y - y0) / 4); // 앞 모서리
      else if (Y <= fy1 && x >= fx0 && x <= fx1 && Y >= fy0) {
        // 펠트: 짙은 초록, 결 · 가장자리 금실
        const e = Math.min(x - fx0, fx1 - x, Y - fy0, fy1 - Y);
        col = e === 0 ? 0x1a2a1a : e === 2 ? 0xc8a050 : mixN(0x2e5a3a, 0x1e3e28, vn(x * 0.3, Y * 0.3, 3) * 0.6 + (Y - fy0) / (fy1 - fy0) * 0.3);
      } else if (Y <= fy1 + 4) {
        // 윗면 나무 (앞으로 올수록 밝게)
        col = mixN(WOOD[1], WOOD[0], (Y - y0) / (fy1 - y0) * 0.6);
        (x + Math.floor(Y / 3)) % 23 === 0 && (col = WOOD[3]);
      } else {
        // 앞판: 판자 세 칸 + 쇠 모서리 + 아래 그늘
        const py = Y - fy1 - 5, ph = SH - fy1 - 5;
        col = mixN(WOOD[2], WOOD[4], py / ph * 0.6);
        x % 89 < 2 && (col = WOOD[4]);
        py === 0 && (col = 0x1e120a);
        (x % 89 === 4 || x % 89 === 84) && py % 6 === 3 && (col = 0x9a968c);
      }
      P.put(x, y, col);
    }
  P.done();
  return key;
}
// ── 저울: 받침 + 기둥 (막대와 접시는 따로 기운다) ──
export function scaleBaseKey(h) {
  const key = "sh2_scale_base";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 24, 40);
  const G = [0xffe8a0, 0xe8b840, 0xb08020, 0x6a4a10];
  for (let y = 4; y < 34; y++) P.put(11, y, G[1]), P.put(12, y, G[2]);
  for (let y = 34; y < 40; y++) for (let x = 4; x < 20; x++) { const hw = 3 + (y - 34) * 1.3; Math.abs(x - 11.5) <= hw && P.put(x, y, y === 34 ? G[0] : x < 11 ? G[1] : G[2]); }
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) Math.hypot(i, j) <= 2.2 && P.put(11.5 + i, 3 + j, i < 0 ? G[0] : G[2]);
  P.done();
  return key;
}
export function scaleBeamKey(h) {
  const key = "sh2_scale_beam";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 44, 4);
  for (let x = 0; x < 44; x++) P.put(x, 1, 0xe8b840), P.put(x, 2, 0xb08020);
  P.put(0, 0, 0xffe8a0), P.put(43, 0, 0xffe8a0);
  P.done();
  return key;
}
export function scalePanKey(h) {
  const key = "sh2_scale_pan";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 16, 14);
  for (let k = 0; k < 9; k++) P.put(8 - k * 0.8, k, 0x6a6460), P.put(8 + k * 0.8, k, 0x6a6460);
  for (let x = 1; x < 15; x++) { const d = Math.abs(x - 7.5) / 7; P.put(x, 9, 0xffe8a0); P.put(x, 10, 0xe8b840); d < 0.8 && P.put(x, 11, 0xb08020); d < 0.5 && P.put(x, 12, 0x6a4a10); }
  P.done();
  return key;
}
// ── 손종 (놋쇠 종 + 나무 손잡이) ──
export function bellKey(h) {
  const key = "sh2_bell";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 18, 22);
  for (let y = 0; y < 8; y++) for (let x = 7; x < 11; x++) P.put(x, y, x === 7 ? 0xb07a48 : x === 10 ? 0x4a2e1a : 0x8a5a32);
  for (let y = 8; y < 20; y++) { const hw = 2.5 + (y - 8) * 0.55; for (let x = 0; x < 18; x++) Math.abs(x - 8.5) <= hw && P.put(x, y, x < 8.5 - hw * 0.4 ? 0xffe8a0 : x > 8.5 + hw * 0.4 ? 0xa87018 : 0xe8b840); }
  for (let x = 1; x < 17; x++) P.put(x, 20, 0x6a4a10);
  P.put(8, 21, 0x3a2a10), P.put(9, 21, 0x3a2a10);
  P.done();
  return key;
}
// ── 등불 (쇠틀 + 불빛 유리) ──
export function lanternKey(h) {
  const key = "sh2_lantern";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, 12, 18);
  for (let x = 2; x < 10; x++) P.put(x, 0, 0x2e2c30), P.put(x, 2, 0x58544e), P.put(x, 15, 0x58544e), P.put(x, 17, 0x2e2c30);
  for (let y = 3; y < 15; y++) for (let x = 1; x < 11; x++) P.put(x, y, x === 1 || x === 10 || x === 5 ? 0x3a3834 : mixN(0xfff0a0, 0xff9a30, Math.abs(x - 5.5) / 5 + Math.abs(y - 9) / 12));
  P.put(5, 1, 0x3a3834), P.put(6, 1, 0x3a3834);
  P.done();
  return key;
}
