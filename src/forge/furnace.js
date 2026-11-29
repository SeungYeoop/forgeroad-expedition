// 융합로 그림 (2026-11-29 고급판) — 거점 융합로 창의 대장간 장면
//   벽(막돌 + 그을음 + 쇠띠 + 걸어 둔 연장 + 주괴 선반 + 양옆 벽감 + 위 깔때기 + 아래 도가니와 숯불)
//   불(화덕 입구 안, 상태마다 8장) · 풀무(4장) · 모루 · 망치
//   좌표는 벽 그림 안 (왼쪽 위 0,0). glue.js albAltar가 이 자리에 칸·불·풀무를 얹는다
export const FW = 268, FH = 212;
export const G = {
  cx: 134, mTop: 62, mMid: 96, mR: 34, mBot: 150, // 화덕 입구 (반원 + 아래 직사각)
  hopper: [134, 24], // 셋째 재료 (전설)
  left: [38, 106], right: [230, 106], // 재료 벽감
  pot: [134, 186], // 도가니 (융합석)
  result: [134, 118], // 불 속 결과물
  bellows: [6, 158], anvil: [190, 166], // 풀무·모루 그림 왼쪽 위
};
const mixN = (a, b, t) => {
  t = Math.max(0, Math.min(1, t));
  const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
const hs = (x, y, k = 0) => {
  let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const vn = (x, y, k = 0) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hs(ix, iy, k), b = hs(ix + 1, iy, k), c = hs(ix, iy + 1, k), d = hs(ix + 1, iy + 1, k);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
// 캔버스 텍스처 (픽셀 버퍼로 그리고 한 번에 올린다)
function cvs(h, key, w, hh) {
  const cv = h.textures.createCanvas(key, w, hh), c = cv.getContext(), img = c.createImageData(w, hh), d = new Uint32Array(img.data.buffer);
  const P = {
    w, h: hh,
    put(x, y, col, a = 255) {
      x = Math.round(x), y = Math.round(y);
      if (x < 0 || y < 0 || x >= w || y >= hh) return;
      d[y * w + x] = ((a << 24) | ((col & 255) << 16) | (col & 0xff00) | ((col >> 16) & 255)) >>> 0;
    },
    get(x, y) {
      const v = d[y * w + x];
      return v ? ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255) : -1;
    },
    done() {
      c.putImageData(img, 0, 0);
      cv.refresh();
    },
  };
  return P;
}
const inPoly = (pts, x, y) => {
  let c = !1;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi && (c = !c);
  }
  return c;
};
export const inMouth = (x, y) => {
  const { cx, mTop, mMid, mR, mBot } = G;
  return y >= mTop && y <= mBot && (y >= mMid ? Math.abs(x + 0.5 - cx) <= mR : Math.hypot(x + 0.5 - cx, y - mMid) <= mR);
};

// ── 벽 ──
export function wallKey(h) {
  const key = "fz2_wall";
  if (h.textures.exists(key)) return key;
  const W = FW, H = FH, P = cvs(h, key, W, H), { cx, mTop, mMid, mR, mBot } = G;
  const rimD = (x, y) => (y >= mMid ? Math.abs(x + 0.5 - cx) - mR : Math.hypot(x + 0.5 - cx, y - mMid) - mR);
  // 1) 막돌: 줄마다 높이, 돌마다 폭이 다르다. 그을음(입구 위로 기둥처럼) · 불빛(입구와 숯불 둘레)
  const BR = [0x6e625a, 0x7a6c62, 0x665a52, 0x5e534c, 0x726458, 0x6a5e50];
  for (let row = 0, y0 = 0; y0 < H; row++) {
    const rh = 7 + Math.floor(hs(row, 3) * 3);
    let x0 = -Math.floor(hs(row, 7) * 16), k = 0;
    while (x0 < W) {
      const bw = 14 + Math.floor(hs(row, k, 5) * 14), base = BR[Math.floor(hs(k, row, 9) * BR.length)];
      const crack = hs(row, k, 13) > 0.86, chip = hs(row, k, 17) > 0.7;
      for (let y = y0; y < Math.min(H, y0 + rh); y++)
        for (let x = Math.max(0, x0); x < Math.min(W, x0 + bw); x++) {
          const top = y === y0, bot = y === y0 + rh - 1, lft = x === x0, rgt = x === x0 + bw - 1;
          // 모서리 둥글게 (깎인 돌)
          if ((top || bot) && (lft || rgt)) { P.put(x, y, 0x241a16); continue; }
          let col = top || lft ? mixN(base, 0xd8c8b0, 0.2) : bot || rgt ? mixN(base, 0x1a1210, 0.38) : base;
          col = mixN(col, vn(x * 0.35, y * 0.35, row) > 0.55 ? 0x8a7c70 : 0x4a3e36, 0.12);
          hs(x, y, 11) > 0.9 && (col = mixN(col, 0x2a2018, 0.3));
          chip && x === x0 + 2 && y === y0 + 1 && (col = 0x3a2e28);
          crack && Math.abs(x - x0 - bw / 2 - (y - y0) * 0.7) < 0.6 && (col = 0x2a1e18);
          // 그을음: 입구 위 기둥 + 위로 갈수록 넓게
          const soot = Math.max(0, 1 - Math.abs(x - cx) / (30 + (mTop - y) * 0.55)) * Math.max(0, Math.min(1, (mTop + 10 - y) / 50));
          col = mixN(col, 0x140e0c, soot * 0.75);
          // 불빛
          const d1 = Math.hypot(x - cx, (y - 120) * 1.15), d2 = Math.hypot(x - cx, (y - 200) * 1.6);
          col = mixN(col, 0xff8a3a, Math.max(0, 1 - d1 / 96) * 0.4 + Math.max(0, 1 - d2 / 70) * 0.25);
          // 바깥은 어둡게
          col = mixN(col, 0x0c0808, Math.max(0, Math.abs(x - cx) - 96) / 120 + Math.max(0, y - 196) / 60);
          P.put(x, y, col);
        }
      for (let y = y0; y < Math.min(H, y0 + rh); y++) x0 + bw < W && P.put(x0 + bw, y, 0x221814);
      x0 += bw + 1, k++;
    }
    for (let x = 0; x < W; x++) y0 + rh < H && P.put(x, y0 + rh, 0x1c1410);
    y0 += rh + 1;
  }
  // 2) 쇠띠 두 줄 (리벳) — 깔때기와 벽감 사이를 가로지른다
  const band = (y, x0, x1) => {
    for (let x = x0; x <= x1; x++) {
      P.put(x, y - 1, 0x0e0c0e), P.put(x, y, 0x6a6670), P.put(x, y + 1, 0x46424c), P.put(x, y + 2, 0x2a2830), P.put(x, y + 3, 0x0e0c0e);
      (x - x0) % 22 === 6 && (P.put(x, y + 1, 0xc8c2b8), P.put(x + 1, y + 1, 0x8a8478), P.put(x, y + 2, 0x5a5650));
    }
  };
  band(48, 0, cx - 24), band(48, cx + 24, W - 1);
  // 3) 걸어 둔 연장 (왼쪽 위): 나무 걸이 + 집게 · 부지깽이 · 작은 망치
  for (let x = 8; x <= 70; x++) P.put(x, 8, 0x6a4428), P.put(x, 9, 0x4a2e1a), P.put(x, 10, 0x2a1a10);
  for (const px of [16, 34, 54]) P.put(px, 11, 0x8a8478), P.put(px, 12, 0x5a5650);
  const line = (x0, y0, x1, y1, col, w = 1, col2) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      for (let k = 0; k < w; k++) P.put(x + k, y, k === w - 1 && col2 != null ? col2 : col);
    }
  };
  // 집게 (두 다리가 엇갈림)
  line(14, 13, 20, 40, 0x58544e, 2, 0x2a2830), line(19, 13, 13, 40, 0x76726a, 2, 0x3e3a36);
  line(13, 40, 11, 44, 0x3e3a36, 2), line(20, 40, 22, 44, 0x3e3a36, 2);
  // 부지깽이 (끝이 달아오름)
  line(34, 13, 34, 42, 0x5a5650, 2, 0x2a2830);
  for (let y = 38; y <= 43; y++) P.put(34, y, mixN(0xff8a30, 0x5a5650, (43 - y) / 6)), P.put(35, y, mixN(0xc84a1a, 0x2a2830, (43 - y) / 6));
  P.put(33, 14, 0x8a8478), P.put(36, 14, 0x8a8478), P.put(34, 13, 0x9a968c);
  // 작은 망치 (자루 나무 · 머리 쇠)
  line(54, 13, 54, 36, 0x8a5a32, 2, 0x4a2e1a);
  for (let y = 34; y <= 39; y++) for (let x = 49; x <= 60; x++) P.put(x, y, y === 34 ? 0x9a968c : y === 39 ? 0x26241f : x < 51 ? 0x76726a : 0x58544e);
  // 4) 주괴 선반 (오른쪽 위): 나무 판 + 쇠 받침 + 주괴 넷 (쇠·구리·은·금)
  for (let x = 196; x <= 260; x++) P.put(x, 32, 0xa87a4a), P.put(x, 33, 0x7a5432), P.put(x, 34, 0x4a2e1a), P.put(x, 35, 0x1a100a);
  for (const bx of [202, 254]) for (let j = 0; j < 7; j++) for (let i = 0; i < 7 - j; i++) P.put(bx + (bx < 228 ? i : -i), 36 + j, i === 0 ? 0x76726a : 0x2e2c30);
  const ingot = (x0, c0, c1, c2) => {
    for (let y = 0; y < 7; y++) for (let x = 0; x < 12; x++) {
      const sl = y < 2 ? 1 + (1 - y) : 0;
      if (x < sl || x > 11 - sl) continue;
      P.put(x0 + x, 25 + y, y === 0 ? c0 : y < 3 ? c1 : y === 6 ? 0x1a1210 : c2);
    }
    P.put(x0 + 3, 26, 0xffffff);
  };
  ingot(200, 0xd8d4cc, 0x9a968c, 0x5e5a54); // 쇠
  ingot(214, 0xffc890, 0xd07a40, 0x8a4422); // 구리
  ingot(228, 0xf4f4f8, 0xb8bcc8, 0x6a6e7a); // 은
  ingot(242, 0xfff0a0, 0xe8b840, 0x9a6a18); // 금
  // 5) 위 깔때기 (셋째 재료): 굴뚝에서 입구까지 좁아지는 쇠 깔때기 + 리벳
  for (let y = 0; y <= mTop - 7; y++) {
    const t = y / (mTop - 7), hw = Math.round(22 - t * 12);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const e = x === cx - hw || x === cx + hw, u = (x - (cx - hw)) / (2 * hw);
      let col = e ? 0x0e0c0e : mixN(0x7a7680, 0x2e2c34, u * 0.9 + 0.05);
      y % 14 === 13 && !e && (col = 0x1c1a20);
      y % 14 === 6 && (x === cx - hw + 2 || x === cx + hw - 2) && (col = 0xc8c2b8);
      col = mixN(col, 0xff8a3a, Math.max(0, (y - 40) / 30) * 0.3);
      P.put(x, y, col);
    }
  }
  // 깔때기 입: 칸 둘레 짙은 테
  for (let y = 8; y <= 40; y++) for (let x = cx - 17; x <= cx + 17; x++) {
    const ed = Math.min(x - (cx - 17), cx + 17 - x, y - 8, 40 - y);
    // 깔때기 입: 쇠 테 + 안쪽은 불빛이 비치는 어둠 (칸이 잘 보이게)
    P.put(x, y, ed === 0 ? 0x0a0808 : ed < 3 ? (y === 8 + ed ? 0x9a968c : 0x3e3a44) : mixN(0x0e0a0c, 0x3a160c, (y - 10) / 30));
    ed >= 3 && (x === cx - 14 || x === cx + 14) && (y === 12 || y === 36) && P.put(x, y, 0xc8c2b8);
  }
  // 6) 화덕 입구 테 (쐐기돌 고리) + 이맛돌 + 문턱
  for (let y = mTop - 8; y <= mBot; y++)
    for (let x = cx - mR - 8; x <= cx + mR + 8; x++) {
      const r = rimD(x, y);
      if (r <= 0 || r > 7) continue;
      const a = Math.atan2(y - mMid, x + 0.5 - cx), seg = y >= mMid ? Math.floor((y - mMid) / 8) + 100 : Math.floor((a + Math.PI) / 0.19);
      const joint = y >= mMid ? (y - mMid) % 8 === 7 : Math.abs(((a + Math.PI) / 0.19) % 1) < 0.1;
      let col = mixN(0xa89684, 0x6a5a4e, hs(seg, 1) * 0.6);
      col = r > 6 ? 0x1e1612 : r < 1.3 ? mixN(col, 0xffb060, 0.6) : mixN(col, 0xffa050, 0.3 * (1 - r / 7));
      r > 4.8 && r <= 6 && (col = mixN(col, 0x2a1e18, 0.4));
      joint && (col = 0x2a1e18);
      P.put(x, y, col);
    }
  for (let j = 0; j < 10; j++) for (let i = -6 + Math.floor(j / 3); i <= 6 - Math.floor(j / 3); i++) P.put(cx + i, mTop - 9 + j, j === 0 ? 0xd8c8b0 : j === 9 ? 0x2a1e18 : mixN(0xb8a490, 0x6a5848, (i + 6) / 13));
  for (let y = mBot + 1; y <= mBot + 7; y++) for (let x = cx - 46; x <= cx + 46; x++) {
    const ed = x === cx - 46 || x === cx + 46;
    P.put(x, y, ed ? 0x1e1612 : y === mBot + 1 ? 0xe0ccb0 : y === mBot + 7 ? 0x1e1612 : mixN(0xb09c88, 0x6a5848, (y - mBot) / 7 + hs(x, y, 4) * 0.12));
  }
  // 입구 안쪽 (불 그림이 덮는다): 깊은 어둠
  for (let y = mTop; y <= mBot; y++) for (let x = cx - mR; x <= cx + mR; x++) inMouth(x, y) && P.put(x, y, mixN(0x0c0606, 0x2a0e08, (y - mTop) / (mBot - mTop)));
  // 7) 양옆 벽감 (재료): 움푹 들어간 자리 + 이맛돌 + 돌 선반 + 쇠 까치발 + 입구로 가는 홈
  for (const [nx, ny] of [G.left, G.right]) {
    const x0 = nx - 21, x1 = nx + 21, y0 = ny - 22, y1 = ny + 20;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ed = Math.min(x - x0, x1 - x, y - y0);
      P.put(x, y, ed === 0 ? 0x0a0606 : mixN(0x2a1e18, 0x140c0a, (y - y0) / (y1 - y0) * 0.5 + (ed < 4 ? 0.4 - ed * 0.1 : 0)));
    }
    for (let x = x0 - 3; x <= x1 + 3; x++) for (let y = y0 - 5; y < y0; y++) P.put(x, y, y === y0 - 5 ? 0xd0bca0 : y === y0 - 1 ? 0x1e1612 : mixN(0xa89684, 0x6a5848, (y - y0 + 5) / 4));
    for (let x = x0 - 6; x <= x1 + 6; x++) for (let y = y1 + 1; y <= y1 + 6; y++) P.put(x, y, y === y1 + 1 ? 0xe0ccb0 : y === y1 + 6 ? 0x1e1612 : mixN(0xa89480, 0x5e4e42, (y - y1) / 6));
    for (const bx of [x0 + 2, x1 - 2]) for (let j = 0; j < 8; j++) for (let i = 0; i < 8 - j; i++) P.put(bx + (bx < nx ? i - 3 : -i + 3), y1 + 7 + j, i === 0 ? 0x9a968c : 0x2e2c30);
    // 홈
    const gx0 = nx < cx ? x1 + 4 : cx + mR + 8, gx1 = nx < cx ? cx - mR - 8 : x0 - 4;
    for (let x = gx0; x <= gx1; x++) P.put(x, ny - 2, 0x0e0806), P.put(x, ny - 1, 0x1a100c), P.put(x, ny, 0x1a100c), P.put(x, ny + 1, 0x5a4a3e);
  }
  // 8) 도가니: 숯불 바닥 + 세발 받침 + 쇠 솥
  const [px, py] = G.pot;
  for (let y = py + 16; y <= py + 24; y++) for (let x = px - 34; x <= px + 34; x++) {
    if (Math.abs(x - px) > 34 - (y - py - 16) * 0.3 + (y < py + 18 ? -6 : 0)) continue;
    const n = vn(x * 0.5, y * 0.6, 7);
    P.put(x, y, n > 0.62 ? mixN(0xff7a20, 0xffd060, (n - 0.62) * 3) : n > 0.5 ? 0x8a2a10 : mixN(0x2a1a14, 0x120a08, hs(x, y, 3)));
  }
  for (const lx of [-20, 0, 20]) line(px + lx * 0.7, py + 8, px + lx, py + 22, 0x3e3a36, 2, 0x76726a);
  for (let y = py - 14; y <= py + 12; y++) for (let x = px - 24; x <= px + 24; x++) {
    const e = ((x - px) / 24) ** 2 + ((y - py + 2) / 16) ** 2;
    if (y < py - 10 || e > 1) continue;
    const rim = y <= py - 8, inner = y > py - 10 && Math.abs(x - px) < 15 && y < py + 6;
    let col = rim ? (y === py - 10 ? 0xc8c2b8 : 0x6a6670) : mixN(0x58544e, 0x1c1a20, (x - px + 24) / 48 * 0.7 + (y - py) / 30);
    inner && !rim && (col = 0x0e0c10);
    col = mixN(col, 0xff8a3a, Math.max(0, (y - py) / 14) * 0.35);
    P.put(x, y, col);
  }
  for (const sx of [-25, 24]) for (let j = -2; j <= 2; j++) P.put(px + sx, py - 8 + j, 0x2e2c30), P.put(px + sx + (sx < 0 ? -1 : 1), py - 8 + j, j === 0 ? 0x9a968c : 0x46424c);
  // 9) 바깥 테
  for (let x = 0; x < W; x++) P.put(x, 0, 0x0a0808), P.put(x, H - 1, 0x0a0808);
  for (let y = 0; y < H; y++) P.put(0, y, 0x0a0808), P.put(W - 1, y, 0x0a0808);
  P.done();
  return key;
}

// ── 불: 상태마다 8장 (입구 모양 그대로, 위 왼쪽 = 입구 왼쪽 위) ──
//   idle 빈 화덕(숯불만) · low 재료 하나 · warm 조합 맞음(융합석 없음) · lit 준비 완료 · legend 전설 · bad 안 맞는 조합 · flare 융합하는 순간
const PAL = {
  fire: [0x1a0806, 0x3a1008, 0x6a1a0c, 0xa8300e, 0xe0601a, 0xff9a30, 0xffd060, 0xfff4c0],
  legend: [0x0a0818, 0x1a1040, 0x30208a, 0x5a4ad8, 0x8a9aff, 0xb8e0ff, 0xe8f8ff, 0xffffff],
  bad: [0x0e0a08, 0x1a1210, 0x2a1c16, 0x4a2618, 0x6a321c, 0x8a4626, 0x9a6448, 0xb08a70],
};
const STATE = { idle: [0.12, "fire"], low: [0.42, "fire"], warm: [0.66, "fire"], lit: [0.92, "fire"], legend: [0.95, "legend"], bad: [0.38, "bad"], flare: [1.25, "fire"], flareL: [1.25, "legend"] };
export const FIRE_W = G.mR * 2 + 1, FIRE_H = G.mBot - G.mTop + 1, FIRE_N = 8;
export function fireKey(h, state) {
  const key = `fz2_fire_${state}`;
  if (h.textures.exists(key)) return key;
  const [heat, pk] = STATE[state] ?? STATE.idle, pal = PAL[pk];
  const P = cvs(h, key, FIRE_W * FIRE_N, FIRE_H), x0 = G.cx - G.mR, { mTop, mBot } = G;
  for (let f = 0; f < FIRE_N; f++)
    for (let y = mTop; y <= mBot; y++)
      for (let x = x0; x <= G.cx + G.mR; x++) {
        if (!inMouth(x, y)) continue;
        const v = (y - mTop) / (mBot - mTop), hz = 1 - Math.abs(x + 0.5 - G.cx) / G.mR;
        // 위로 흐르는 잡음 (프레임마다 올라간다) — 불 혀 모양
        const ph = (f / FIRE_N) * 6;
        const n = vn(x * 0.16 + Math.sin(y * 0.09 + ph) * 0.6, y * 0.11 + ph, 5) * 0.65 + vn(x * 0.4, y * 0.3 + ph * 2, 9) * 0.35;
        let I = v * 1.05 + hz * 0.5 - 0.95 + heat * 0.95 + (n - 0.5) * 0.75;
        // 바닥 숯: 늘 덩어리 + 갈라진 틈이 빛난다
        let col;
        if (y > mBot - 9) {
          const c = vn(x * 0.45, y * 0.6, 12), crack = c > 0.58 - heat * 0.08;
          col = crack ? pal[Math.min(7, 3 + Math.floor((c - 0.5) * 10 + heat * 2 + (f % 3 === 0 ? 1 : 0)))] : mixN(0x1a100c, 0x2e1a12, hs(x, y, 2));
        } else if (I <= 0.02) col = mixN(0x0c0606, 0x2a0e08, v);
        else col = pal[Math.max(0, Math.min(7, Math.floor(I * 7.2)))];
        P.put(x - x0 + f * FIRE_W, y - mTop, col);
      }
  P.done();
  const tex = h.textures.get(key);
  for (let f = 0; f < FIRE_N; f++) tex.add(f, 0, f * FIRE_W, 0, FIRE_W, FIRE_H);
  return key;
}
export function fireAnim(h, state) {
  const key = fireKey(h, state), ak = `${key}_a`;
  h.anims.exists(ak) || h.anims.create({ key: ak, frames: Array.from({ length: FIRE_N }, (_, f) => ({ key, frame: f })), frameRate: state === "flare" || state === "flareL" ? 18 : state === "idle" ? 6 : 11, repeat: -1 });
  return ak;
}

// ── 풀무: 4장 (0 벌어짐 → 3 눌림). 오른쪽 끝 쇠 주둥이가 숯불을 향한다 ──
export const BEL_W = 70, BEL_H = 50;
export function bellowsKey(h) {
  const key = "fz2_bellows";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, BEL_W * 4, BEL_H);
  for (let f = 0; f < 4; f++) {
    const ox = f * BEL_W, k = f / 3, hx = 52, hy = 34, L = 48, a = 0.42 * (1 - k) + 0.06;
    const tx = hx - Math.cos(a) * L, ty = hy - Math.sin(a) * L;
    // 가죽 (주름)
    const leather = [[hx, hy - 1], [tx, ty + 3], [tx - 1, hy + 2], [hx, hy + 2]];
    for (let y = 0; y < BEL_H; y++) for (let x = 0; x < BEL_W; x++) {
      if (!inPoly(leather, x + 0.5, y + 0.5)) continue;
      const u = (hx - x) / L, pleat = Math.sin(u * 22) > 0.55;
      P.put(ox + x, y, pleat ? 0x3a2214 : mixN(0x8a5a36, 0x5a3820, (y - ty) / (hy - ty + 4)));
    }
    // 윗판 · 아랫판 (나무) + 쇠 장식
    const board = (x0, y0, x1, y1) => {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
        P.put(ox + x, y - 1, 0xc8945a), P.put(ox + x, y, 0x9a6a3a), P.put(ox + x, y + 1, 0x6a4424), P.put(ox + x, y + 2, 0x2a1a10);
        i % 12 === 6 && P.put(ox + x, y, 0xd8d4cc);
      }
    };
    board(hx, hy - 1, tx, ty);
    board(hx, hy + 3, tx - 1, hy + 3);
    // 손잡이 (위·아래)
    for (let i = 0; i < 9; i++) P.put(ox + tx - i * 0.8, ty - i * 0.5, 0x6a4424), P.put(ox + tx - i * 0.8 + 1, ty - i * 0.5, 0x9a6a3a);
    for (let i = 0; i < 9; i++) P.put(ox + tx - 1 - i * 0.8, hy + 3 + i * 0.3, 0x6a4424), P.put(ox + tx - i * 0.8, hy + 3 + i * 0.3, 0x9a6a3a);
    // 쇠 주둥이
    for (let x = hx; x <= hx + 16; x++) {
      const w = x < hx + 4 ? 3 : 2;
      for (let j = -w; j <= w; j++) P.put(ox + x, hy + 1 + j, j === -w ? 0x9a968c : j === w ? 0x1c1a20 : 0x58544e);
    }
    P.put(ox + hx + 2, hy - 1, 0xd8d4cc);
  }
  P.done();
  const tex = h.textures.get(key);
  for (let f = 0; f < 4; f++) tex.add(f, 0, f * BEL_W, 0, BEL_W, BEL_H);
  return key;
}
// ── 모루 (나무 그루터기 위) ──
export const ANV_W = 74, ANV_H = 46;
export function anvilKey(h) {
  const key = "fz2_anvil";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, ANV_W, ANV_H);
  // 그루터기
  for (let y = 30; y < 46; y++) for (let x = 20; x <= 54; x++) {
    const ed = x === 20 || x === 54 || y === 45;
    P.put(x, y, ed ? 0x1a100a : y === 30 ? 0xc8945a : mixN(0x7a5432, 0x4a2e1a, (x - 20) / 34) + (hs(x, y) > 0.8 ? 0 : 0));
    !ed && y > 31 && (x - 20) % 7 === 3 && P.put(x, y, 0x3a2414);
  }
  for (let x = 22; x <= 52; x++) P.put(x, 31, 0x8a5a32);
  // 모루: 뿔(왼쪽) · 윗면 · 허리 · 받침
  const body = [[4, 10], [16, 7], [62, 7], [66, 9], [66, 15], [54, 16], [48, 20], [48, 24], [56, 29], [18, 29], [26, 24], [26, 20], [20, 16], [12, 15]];
  for (let y = 0; y < ANV_H; y++) for (let x = 0; x < ANV_W; x++) {
    if (!inPoly(body, x + 0.5, y + 0.5)) continue;
    let col = y <= 8 ? 0xd8d8e0 : y <= 10 ? 0x9a9aa6 : mixN(0x6a6a76, 0x26262e, (x - 4) / 62 * 0.5 + (y - 10) / 19 * 0.5);
    y > 16 && x > 27 && x < 47 && (col = mixN(col, 0x1a1a20, 0.25));
    P.put(x, y, col);
  }
  for (let x = 16; x <= 62; x++) P.put(x, 6, 0x1a1a20);
  for (let x = 6; x <= 16; x++) P.put(x, Math.round(10 - (x - 6) * 0.3) - 1, 0x1a1a20);
  P.put(58, 9, 0x1a1a20), P.put(59, 9, 0x1a1a20), P.put(58, 10, 0x1a1a20); // 구멍
  P.done();
  return key;
}
// ── 망치 (자루 끝이 회전 중심) ──
export const HAM_W = 34, HAM_H = 12;
export function hammerKey(h) {
  const key = "fz2_hammer";
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, HAM_W, HAM_H);
  for (let x = 0; x <= 24; x++) P.put(x, 5, 0xb07a44), P.put(x, 6, 0x7a5030), P.put(x, 7, 0x4a2e1a);
  for (let x = 2; x <= 5; x++) P.put(x, 6, 0x3a2414);
  for (let y = 0; y < 12; y++) for (let x = 23; x < 34; x++) {
    const ed = y === 0 || y === 11 || x === 23 || x === 33;
    P.put(x, y, ed ? 0x16161c : y < 3 ? 0xc8c8d0 : x > 30 ? 0x46464e : 0x76767e);
  }
  P.put(31, 2, 0xffffff);
  P.done();
  return key;
}
