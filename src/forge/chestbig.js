// 황금 · 전설 상자 큰 그림 (12/11): 작은 32×28 그림을 늘리면 픽셀이 굵어져 어색했다 → 보이는 크기 그대로 다시 찍는다
//   황금 46×40 · 전설 54×46 (12/19 줄임), 프레임 5장(0 닫힘 · 1 틈 · 2 열림+보물 · 3 빈 상자 · 4 사슬 잠김) — chests.js와 같은 순서
//   황금: 붉은 칠 나무판 · 금도금 띠와 덩굴 모서리 장식 · 둥근 뚜껑 · 에메랄드 자물쇠판
//   전설: 흑자색 흑단 · 두꺼운 금 틀 · 앞면과 뚜껑에 빛나는 청록 룬 · 뚜껑 위 왕관 문장과 자수정 · 짐승 발 다리
const hh = (a, b, c = 0) => { let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); const g = (k) => Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t); return (g(16) << 16) | (g(8) << 8) | g(0); };

export const BIG = {
  2: { W: 46, H: 40, wood: [0x3e0e16, 0x6a1a24, 0x8e2a32, 0xb04448], grain: 0x4e1219, gold: [0x5a3a0c, 0x9a6a18, 0xd8a432, 0xf6dc7a, 0xfff6cc], gem: [0x0e4a2a, 0x1e8a50, 0x58e898, 0xd8fff0], glow: 0xfff0a8, o: 0x160406, coin: [0xa87418, 0xf0c040, 0xfff2a0] },
  3: { W: 54, H: 46, wood: [0x140a22, 0x24143c, 0x382258, 0x4e3478], grain: 0x1c0f30, gold: [0x5a3a0c, 0x9a6a18, 0xd8a432, 0xf6dc7a, 0xfff6cc], gem: [0x3a0a6a, 0x7a2ab8, 0xd070ff, 0xf8e0ff], glow: 0xf0d0ff, o: 0x08040e, rune: [0x1a6a7a, 0x3ad0e8, 0xb8fcff], coin: [0xa87418, 0xf0c040, 0xfff2a0] },
};

function draw(t, f) {
  const S = BIG[t], W = S.W, H = S.H, px = new Int32Array(W * H).fill(-1);
  const set = (x, y, c) => { x = Math.round(x), y = Math.round(y); x >= 0 && y >= 0 && x < W && y < H && c != null && (px[y * W + x] = c); };
  const get = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? px[y * W + x] : -1);
  const rect = (x, y, w, h, c) => { for (let yy = Math.round(y); yy < Math.round(y + h); yy++) for (let xx = Math.round(x); xx < Math.round(x + w); xx++) set(xx, yy, c); };
  const [w0, w1, w2, w3] = S.wood, [g0, g1, g2, g3, g4] = S.gold, L = t === 3;
  const open = f === 2 || f === 3, lift = f === 1 ? Math.round(H * 0.07) : 0;
  const X0 = Math.round(W * 0.07), X1 = W - 1 - X0, BW = X1 - X0 + 1;
  const BT = Math.round(H * 0.5), BB = H - (L ? 6 : 3); // 몸 위 · 아래
  const strapX = [Math.round(X0 + BW * 0.2), Math.round(X1 - BW * 0.2)], SW = Math.max(4, Math.round(BW * 0.075));
  const rivet = (x, y) => (set(x, y, g4), set(x + 1, y, g2), set(x, y + 1, g2), set(x + 1, y + 1, g0));
  // 금속 띠(가로): 위 밝음 · 가운데 · 아래 어둠 + 못
  const hband = (y, h, x0 = X0, x1 = X1, riv = 0) => {
    rect(x0, y, x1 - x0 + 1, h, g2);
    rect(x0, y, x1 - x0 + 1, 1, g3);
    rect(x0, y + h - 1, x1 - x0 + 1, 1, g0);
    h > 3 && rect(x0, y + 1, x1 - x0 + 1, 1, g4);
    if (riv) for (let x = x0 + 3; x < x1 - 2; x += riv) rivet(x, y + Math.floor(h / 2) - 1);
  };
  // 나무 면: 판자 결 + 빛(왼쪽 위 밝음) + 결 무늬
  const woodFill = (x0, y0, x1, y1, planks) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / Math.max(1, x1 - x0), v = (y - y0) / Math.max(1, y1 - y0);
      const n = hh(x >> 2, y, t) * 0.5 + hh(x, y >> 1, t + 3) * 0.5, lit = 0.62 - u * 0.35 - v * 0.25 + (n - 0.5) * 0.25;
      set(x, y, lit > 0.55 ? w3 : lit > 0.32 ? w2 : lit > 0.08 ? w1 : w0);
      Math.sin(x * 0.45 + hh(0, y >> 2, t) * 9) > 0.93 && set(x, y, S.grain);
    }
    for (const py of planks) (rect(x0, py, x1 - x0 + 1, 1, w0), rect(x0, py + 1, x1 - x0 + 1, 1, mix(w2, w3, 0.4)));
  };
  // ── 열린 뚜껑: 몸 뒤로 젖혀져 안쪽 면이 보임 ──
  const LT = Math.round(H * 0.06), LB = Math.round(H * 0.34);
  if (open) {
    woodFill(X0 + 2, LT + 1, X1 - 2, LB - 1, [Math.round((LT + LB) / 2)]);
    for (let y = LT + 2; y < LB - 1; y++) for (let x = X0 + 4; x < X1 - 3; x++) set(x, y, mix(get(x, y), S.o, 0.45)); // 안쪽은 어둡게
    hband(LT, 3), hband(LB - 2, 3);
    for (const sx of strapX) (rect(sx, LT, SW, LB - LT, g1), rect(sx, LT, 1, LB - LT, g3));
    if (L) for (let k = 0; k < 7; k++) set(X0 + BW * (0.3 + k * 0.07), LT + (LB - LT) * 0.5 + (k % 2 ? 2 : -2), S.rune[1]);
  }
  // ── 몸 ──
  woodFill(X0, BT, X1, BB, [BT + Math.round((BB - BT) * 0.36), BT + Math.round((BB - BT) * 0.68)]);
  rect(X0, BT, 1, BB - BT + 1, mix(w3, 0xffffff, 0.12)); // 왼쪽 모서리 빛
  rect(X1, BT, 1, BB - BT + 1, w0);
  // 아래 금 테 · 위 금 테
  hband(BB - Math.round(H * 0.07), Math.round(H * 0.07) + 1, X0, X1, L ? 6 : 5);
  hband(BT, Math.max(3, Math.round(H * 0.05)), X0, X1, 0);
  // 세로 금띠 + 못 줄
  for (const sx of strapX) {
    rect(sx, BT, SW, BB - BT, g2);
    rect(sx, BT, 1, BB - BT, g4), rect(sx + 1, BT, 1, BB - BT, g3), rect(sx + SW - 1, BT, 1, BB - BT, g0);
    for (let y = BT + 4; y < BB - 4; y += L ? 6 : 5) rivet(sx + Math.floor(SW / 2) - 1, y);
  }
  // 모서리 덩굴 장식 (금 꺾쇠 + 말린 끝)
  const corner = (cx, cy, sx, sy) => {
    const n = Math.round(H * (L ? 0.17 : 0.15));
    for (let k = 0; k < n; k++) (set(cx + sx * k, cy, g3), set(cx + sx * k, cy + sy, g1), set(cx, cy + sy * k, g3), set(cx + sx, cy + sy * k, g1));
    // 덩굴 말림 (작은 나선)
    for (let a = 0; a < 5.5; a += 0.35) {
      const r = 1 + a * (L ? 0.75 : 0.55);
      set(cx + sx * (n * 0.55 + Math.cos(a) * r * 0.6), cy + sy * (n * 0.55 + Math.sin(a) * r * 0.6), a > 4.5 ? g4 : g2);
    }
  };
  corner(X0, BT + 3, 1, 1), corner(X1, BT + 3, -1, 1), corner(X0, BB - 2, 1, -1), corner(X1, BB - 2, -1, -1);
  // 전설: 앞면 룬 (금띠 사이) + 짐승 발 다리
  if (L) {
    const R = S.rune, ry = Math.round((BT + BB) / 2) - 1;
    const glyphs = [[[0, 0], [1, -1], [2, 0], [1, 1], [1, 2]], [[0, -1], [0, 0], [0, 1], [1, 0], [2, -1], [2, 1]], [[0, 1], [1, 0], [2, -1], [1, -1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, -1], [1, 2]]];
    const span = [[strapX[0] + SW + 3, strapX[1] - 3]];
    for (const [a, b] of span) {
      for (let k = 0, x = a; x + 3 < b; k++, x += 5) {
        if (x > W / 2 - 7 && x < W / 2 + 5) continue; // 자물쇠 자리
        for (const [dx, dy] of glyphs[k % 4]) (set(x + dx, ry + dy, R[1]), set(x + dx, ry + dy + 1, R[0]));
        hh(k, 3) < 0.5 && set(x + 1, ry - 1, R[2]);
      }
    }
    for (const [fx, s] of [[X0 + 1, 1], [X1 - 1, -1]]) {
      for (let k = 0; k < 6; k++) rect(fx + (s > 0 ? 0 : -5), BB + k * 0 + 1, 6, 5, g1);
      rect(fx + (s > 0 ? 0 : -5), BB + 1, 6, 1, g3);
      for (let c = 0; c < 3; c++) set(fx + s * (c * 2), H - 1, g0), set(fx + s * (c * 2), H - 2, g2);
    }
  }
  // ── 안쪽 (열림): 어둠 → 빛 · 보물 더미 ──
  if (open) {
    const iy0 = LB + 1, iy1 = BT - 1;
    rect(X0 + 1, iy0, BW - 2, iy1 - iy0 + 1, S.o);
    if (f === 2) {
      // 빛
      for (let y = iy0; y <= iy1 + 2; y++) for (let x = X0 + 2; x < X1 - 1; x++) {
        const d = Math.abs(x - W / 2) / (BW / 2);
        hh(x, y, 5) < 1 - d * 0.7 && set(x, y, mix(S.glow, 0xffffff, 0.3 - d * 0.3));
      }
      // 금화 · 보석 더미 (둥근 언덕)
      const [c0, c1, c2] = S.coin, cy = iy1 + 1, rx = BW * 0.4, ry = (iy1 - iy0) * 1.2 + 3;
      for (let y = Math.round(cy - ry); y <= cy; y++) for (let x = Math.round(W / 2 - rx); x <= W / 2 + rx; x++) {
        const q = ((x - W / 2) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (q > 1) continue;
        const n = hh(x, y, 11);
        set(x, y, n > 0.82 ? c2 : n > 0.4 ? c1 : c0);
      }
      for (let k = 0; k < (L ? 6 : 4); k++) {
        const gx = W / 2 + (hh(k, 7) - 0.5) * rx * 1.4, gy = cy - ry * 0.5 + hh(k, 8) * ry * 0.4;
        set(gx, gy, S.gem[2]), set(gx + 1, gy, S.gem[1]), set(gx, gy + 1, S.gem[1]), set(gx + 1, gy + 1, S.gem[0]), set(gx, gy - 1, S.gem[3]);
      }
      for (let k = 0; k < (L ? 6 : 4); k++) { const sx = W / 2 + (hh(k, 21) - 0.5) * BW * 0.8, sy = iy0 + hh(k, 22) * 5; set(sx, sy, 0xffffff), set(sx - 1, sy, S.glow), set(sx + 1, sy, S.glow), set(sx, sy - 1, S.glow), set(sx, sy + 1, S.glow); }
    } else for (let k = 0; k < 4; k++) rect(X0 + 6 + k * (BW / 4), BT - 2, 3, 1, w0);
  }
  // ── 닫힌 뚜껑 (둥근 지붕) ──
  if (!open) {
    const top = Math.round(H * 0.12) - lift, bot = BT - 1 - lift, hgt = bot - top;
    const domeY = (x) => top + Math.round(hgt * 0.42 * (1 - Math.sqrt(Math.max(0, 1 - ((x - W / 2) / (BW / 2)) ** 2))));
    for (let x = X0; x <= X1; x++) {
      const y0 = domeY(x);
      for (let y = y0; y <= bot; y++) {
        const v = (y - y0) / Math.max(1, bot - y0), u = (x - X0) / BW, n = hh(x >> 2, y, t + 1);
        const lit = 0.75 - v * 0.55 - u * 0.25 + (n - 0.5) * 0.2;
        set(x, y, lit > 0.6 ? w3 : lit > 0.35 ? w2 : lit > 0.12 ? w1 : w0);
      }
      set(x, y0, mix(w3, 0xffffff, 0.2));
    }
    // 뚜껑 위 금띠 (곡면을 따라)
    for (const sx of strapX) for (let x = sx; x < sx + SW; x++) {
      for (let y = domeY(x); y <= bot; y++) set(x, y, x === sx ? g4 : x === sx + 1 ? g3 : x === sx + SW - 1 ? g0 : g2);
    }
    for (const sx of strapX) for (let y = domeY(sx) + 3; y < bot - 2; y += L ? 6 : 5) rivet(sx + Math.floor(SW / 2) - 1, y);
    // 뚜껑 테
    hband(bot - Math.round(H * 0.06), Math.round(H * 0.06) + 1, X0, X1, L ? 7 : 6);
    // 틈으로 새는 빛
    if (lift) {
      rect(X0 + 1, bot + 1, BW - 2, lift, S.glow);
      for (let k = 0; k < 6; k++) { const x = X0 + 4 + hh(k, 31) * (BW - 8); for (let y = bot - 6; y > bot - 12 - hh(k, 32) * 8; y--) get(x, y) === -1 && set(x, y, mix(S.glow, 0xffffff, 0.5)); }
    }
    // 장식: 황금 = 가운데 금 꼭지 · 전설 = 왕관 문장 + 자수정 + 뚜껑 룬
    const cxm = Math.round(W / 2), ty = domeY(cxm);
    if (!L) (rect(cxm - 2, ty - 2, 4, 3, g2), rect(cxm - 2, ty - 2, 4, 1, g4), set(cxm - 1, ty - 3, g3), set(cxm, ty - 3, g3));
    else {
      // 왕관: 세 뾰족 + 띠 + 보석
      rect(cxm - 9, ty - 3, 18, 4, g2), rect(cxm - 9, ty - 3, 18, 1, g4), rect(cxm - 9, ty, 18, 1, g0);
      for (const [dx, h] of [[-8, 5], [-1, 8], [6, 5]]) for (let k = 0; k < h; k++) rect(cxm + dx, ty - 3 - k, 3 - (k > h - 3 ? 1 : 0), 1, k === h - 1 ? g4 : g2);
      for (const dx of [-7, 0, 7]) set(cxm + dx, ty - 9 + (dx ? 4 : 0), S.gem[2]);
      rect(cxm - 2, ty - 2, 4, 3, S.gem[1]), set(cxm - 1, ty - 2, S.gem[3]), set(cxm + 1, ty, S.gem[0]);
      const R = S.rune, ry = Math.round((ty + bot) / 2) + 2;
      for (let x = strapX[0] + SW + 3; x < strapX[1] - 3; x += 4) Math.abs(x - cxm) > 5 && (set(x, ry + ((x >> 2) % 2 ? 1 : -1), R[1]), set(x + 1, ry, R[0]), hh(x, 9) < 0.3 && set(x, ry - 2, R[2]));
    }
  }
  // ── 자물쇠판 (방패꼴) ──
  const lw = Math.round(BW * (L ? 0.17 : 0.2)), lh = Math.round(H * (L ? 0.2 : 0.22)), lx = Math.round(W / 2 - lw / 2), ly = open ? BT : BT - Math.round(lh * 0.45) - lift;
  if (!open) {
    for (let y = 0; y < lh; y++) {
      const nar = y > lh * 0.6 ? Math.round(((y - lh * 0.6) / (lh * 0.4)) * lw * 0.4) : 0;
      for (let x = nar; x < lw - nar; x++) set(lx + x, ly + y, x === nar ? g4 : x === lw - nar - 1 ? g0 : y === 0 ? g3 : g2);
    }
    // 보석 (마름모) + 열쇠 구멍
    const gx = Math.round(W / 2), gy = ly + Math.round(lh * 0.32), gr = L ? 3 : 2;
    for (let dy = -gr; dy <= gr; dy++) for (let dx = -gr + Math.abs(dy); dx <= gr - Math.abs(dy); dx++) set(gx + dx - 1, gy + dy, dx + dy < -1 ? S.gem[3] : dx + dy < 1 ? S.gem[2] : S.gem[1]);
    set(gx - 1, gy + gr + 1, S.gem[0]);
    rect(gx - 1, ly + Math.round(lh * 0.62), 2, 2, S.o), set(gx - 1, ly + Math.round(lh * 0.62) + 2, S.o);
  } else rect(lx + 2, BT, lw - 4, 3, g1);
  // ── 사슬 (지키는 적이 살아 있을 때): 두 줄이 X로 · 붉은 봉인 자물통 ──
  if (f === 4) {
    const C0 = 0x4a4a52, C1 = 0xa8a8b2, C2 = 0xe0e0ea;
    for (const s of [1, -1]) {
      const n = Math.round(BW * 1.02);
      for (let k = 0; k < n; k += 1) {
        const x = s > 0 ? X0 + k : X1 - k, y = Math.round(H * 0.2) + Math.round(k * ((BB - H * 0.2) / n));
        const ring = Math.floor(k / 3) % 2;
        set(x, y, ring ? C2 : C1), set(x, y + 1, C0), ring && set(x, y - 1, C1);
      }
    }
    const pw = L ? 12 : 9, cx = Math.round(W / 2 - pw / 2), cy = Math.round(H * 0.52);
    rect(cx + 2, cy - 4, pw - 4, 4, C1), rect(cx + 4, cy - 2, pw - 8, 2, -1);
    rect(cx, cy, pw, pw, 0x5a0c0c), rect(cx + 1, cy + 1, pw - 2, pw - 2, 0xc82424), rect(cx + 1, cy + 1, pw - 2, 1, 0xff7070), set(cx + pw / 2, cy + pw / 2, 0x2a0606);
  }
  // ── 외곽선 ──
  const out = new Int32Array(px);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (px[y * W + x] !== -1) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (get(x + dx, y + dy) !== -1) { out[y * W + x] = S.o; break; }
  }
  return out;
}

// fr_chest2 · fr_chest3 을 큰 그림으로 (chests.js chestTextures가 부른다)
export function bigChestTexture(scene, t, key) {
  const S = BIG[t], W = S.W, H = S.H, N = 5;
  const cv = document.createElement("canvas");
  cv.width = W * N, cv.height = H;
  const cx = cv.getContext("2d"), im = cx.createImageData(cv.width, H), d = im.data;
  for (let f = 0; f < N; f++) {
    const px = draw(t, f);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = px[y * W + x];
      if (c < 0) continue;
      const k = (y * cv.width + f * W + x) * 4;
      d[k] = (c >> 16) & 255, d[k + 1] = (c >> 8) & 255, d[k + 2] = c & 255, d[k + 3] = 255;
    }
  }
  cx.putImageData(im, 0, 0);
  const tex = scene.textures.addCanvas(key, cv);
  for (let f = 0; f < N; f++) tex.add(f, 0, f * W, 0, W, H);
}
