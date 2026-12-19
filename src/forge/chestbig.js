// 철 · 황금 · 전설 상자 그림 (12/19 새로): 소박한 궤짝이지만 멀리서도 구별되게 색과 뚜껑 모양이 다르다 — 철 = 푸른 잿빛 철판 · 납작 뚜껑 / 황금 = 붉은 나무 · 노란 놋쇠 띠 · 둥근 뚜껑 / 전설 = 보라 나무 · 은빛 띠 셋 · 높은 뚜껑
//   철 30×26 · 황금 33×28 · 전설 36×31 (나무 상자는 화면에서 26×22). 프레임 5장(0 닫힘 · 1 틈 · 2 열림+내용물 · 3 빈 상자 · 4 사슬 잠김) — chests.js와 같은 순서
//   보석 · 덩굴 · 왕관 · 룬 장식은 쓰지 않는다 (사용자: 너무 고급지지 않게)
const hh = (a, b, c = 0) => { let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

// wood: 그늘 · 본색 · 밝음 · 결 / iron: 어둠 · 본색 · 밝음 / lock: 자물쇠 / in: 안에서 새는 빛
export const BIG = {
  1: { W: 30, H: 26, wood: [0x3a434e, 0x596675, 0x7c8b9a, 0x48535f], iron: [0x1f2328, 0x3a4149, 0x68727d], lock: [0x5c431a, 0xa58038, 0xd0b060], in: 0xe8d8a8, o: 0x0e1116, lh: 0.28, dome: [[0, 1]], st: 2 },
  2: { W: 33, H: 28, wood: [0x56201a, 0x873528, 0xa64c39, 0x6a2a20], iron: [0x7c5614, 0xd09a2e, 0xf2d068], lock: [0x7c5614, 0xd8a638, 0xf6dc80], in: 0xf0d890, o: 0x180a08, lh: 0.37, dome: [[0, 5], [1, 3], [2, 2], [3, 1]], st: 2 },
  3: { W: 36, H: 31, wood: [0x2e1d55, 0x4c328a, 0x6a4cb0, 0x3a266c], iron: [0x565870, 0xa4a6c0, 0xdcdeee], lock: [0x565870, 0xb4b6cc, 0xeceef8], in: 0xdcc8e8, o: 0x0e0818, lh: 0.42, dome: [[0, 7], [1, 5], [2, 3], [3, 2], [4, 1]], st: 3 },
};

function draw(t, f) {
  const S = BIG[t], { W, H } = S, px = new Int32Array(W * H).fill(-1);
  const set = (x, y, c) => x >= 0 && y >= 0 && x < W && y < H && (px[y * W + x] = c);
  const rect = (x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, c); };
  const [w0, w1, w2, wg] = S.wood, [m0, m1, m2] = S.iron, [l0, l1, l2] = S.lock;
  const open = f === 2 || f === 3, lift = f === 1 ? 3 : 0;
  const X0 = 3, X1 = W - 4, BW = X1 - X0 + 1, BB = H - 2, BT = H - 2 - Math.round(H * 0.43), LH = Math.round(H * S.lh); // 몸 BT…BB · 뚜껑 높이 LH
  const straps = S.st === 3 ? [X0 + 3, Math.floor(W / 2) - 2, X1 - 5] : [X0 + 3, X1 - 5];
  // 널빤지: 판마다 밝기가 조금씩 다르고, 짧은 결과 옹이가 있다
  const planks = (x0, y0, w, h, n, seed, dark = 0) => {
    for (let y = 0; y < h; y++) {
      const k = Math.min(n - 1, Math.floor((y * n) / h)), first = k !== Math.floor(((y - 1) * n) / h) || y === 0, tone = hh(k, seed, t);
      for (let x = 0; x < w; x++) {
        const g = hh(x >> 2, y, seed + k) ;
        let c = first ? (dark ? w1 : w2) : g > 0.86 ? wg : tone > 0.6 && g < 0.2 ? w2 : w1;
        if (dark && c !== w1) c = wg;
        if (dark && !first) c = w0;
        set(x0 + x, y0 + y, c);
      }
      const nextK = Math.floor(((y + 1) * n) / h);
      nextK !== k && y + 1 < h && rect(x0, y0 + y, w, 1, w0); // 판 사이 틈
    }
    if (!dark) { const kx = x0 + 9 + Math.floor(hh(seed, 5, t) * (w - 18)), ky = y0 + Math.floor(h * 0.7); set(kx, ky, w0), set(kx + 1, ky, wg), set(kx, ky - 1, wg); }
  };
  const strap = (x, y, h) => { rect(x, y, 3, h, m1), rect(x, y, 1, h, m2), rect(x + 2, y, 1, h, m0); for (let q = y + 2; q < y + h - 1; q += 4) set(x + 1, q, m2), set(x + 1, q + 1, m0); };

  // 열린 뚜껑: 몸 뒤로 젖혀 안쪽이 보인다
  if (open) {
    const ly = 1, lh = BT - 5;
    planks(X0 + 1, ly, BW - 2, lh, 2, 7, 1);
    for (const x of straps) rect(x, ly, 3, lh, m0), rect(x, ly, 1, lh, m1);
    rect(X0, ly + lh, BW, 2, m0), rect(X0, ly + lh, BW, 1, m1);
    rect(X0 + 1, ly + lh + 2, BW - 2, BT - (ly + lh + 2), S.o); // 안쪽 어둠
    if (f === 2) {
      // 내용물: 천 꾸러미와 동전 몇 닢이 테두리 위로 조금 보인다
      for (let x = X0 + 3; x < X1 - 2; x++) {
        const h = 1 + Math.round(1.4 * Math.sin(((x - X0) / BW) * Math.PI) + hh(x >> 1, 3, t));
        for (let y = 0; y < h; y++) set(x, BT - 1 - y, y === h - 1 ? (hh(x, 9, t) > 0.6 ? S.in : 0xc09a48) : 0x86642c);
      }
      const bx = X0 + 8; rect(bx, BT - 4, 6, 4, 0x7a5c46), rect(bx + 1, BT - 5, 4, 1, 0x9a7a5e), rect(bx + 2, BT - 4, 1, 4, 0x5a4230);
    }
  }
  // 몸
  planks(X0, BT, BW, BB - BT, 3, 1);
  rect(X0, BT, 1, BB - BT, w2), rect(X1, BT, 1, BB - BT, w0);
  for (const x of straps) strap(x, BT, BB - BT);
  t === 1 && (rect(X0, BT + 5, BW, 2, m0), rect(X0, BT + 5, BW, 1, m2)); // 철: 가로 띠 하나 더
  rect(X0, BB - 2, BW, 2, m0), rect(X0, BB - 2, BW, 1, m1); // 아래 쇠테
  rect(X0 + 1, BB, 3, 1, w0), rect(X1 - 3, BB, 3, 1, w0); // 굽
  // 철 이상: 모서리 쇠 (단계가 오를수록 한 칸씩 길다)
  for (const [x, s] of [[X0, 1], [X1, -1]]) for (let k = 0; k < t + 1; k++) set(x, BT + k, m1), set(x + s * Math.min(k, 2), BT, m2), set(x, BB - 3 - k, m1);
  // 닫힌 뚜껑: 낮은 둥근 지붕
  if (!open) {
    const ly = BT - LH - lift;
    planks(X0 + 1, ly + 1, BW - 2, LH - 2, 2, 4);
    for (const [k, n] of S.dome) rect(X0, ly + k, n, 1, -1), rect(X1 - n + 1, ly + k, n, 1, -1);
    rect(X0 + S.dome[0][1], ly, BW - 2 * S.dome[0][1], 1, w2);
    S.dome[1] && rect(X0 + S.dome[1][1], ly + 1, BW - 2 * S.dome[1][1], 1, w2);
    for (const x of straps) strap(x, ly + (S.dome.find(([, n]) => n <= 3)?.[0] ?? 0) * (x > X0 + 3 && x < X1 - 5 ? 0 : 1), LH - 2 - (S.dome.find(([, n]) => n <= 3)?.[0] ?? 0) * (x > X0 + 3 && x < X1 - 5 ? 0 : 1));
    rect(X0, BT - 2 - lift, BW, 2, m0), rect(X0, BT - 2 - lift, BW, 1, m1); // 뚜껑 테
    lift && rect(X0 + 1, BT - lift, BW - 2, lift, S.in);
    // 자물쇠: 네모난 쇠판 + 열쇠 구멍
    const lx = Math.floor(W / 2) - 3, lt = BT - 2 - lift;
    rect(lx, lt, 6, 7, l1), rect(lx, lt, 6, 1, l2), rect(lx, lt, 1, 7, l2), rect(lx + 5, lt, 1, 7, l0), rect(lx, lt + 6, 6, 1, l0);
    rect(lx + 2, lt + 2, 2, 2, S.o), set(lx + 2, lt + 4, S.o);
  } else rect(Math.floor(W / 2) - 2, BT, 4, 3, l0);
  // 사슬 (지키는 적이 살아 있을 때): X자 + 붉은 봉인 자물통
  if (f === 4) {
    for (let k = 0; k < BW; k++) {
      const y = 8 + Math.round((k * (BB - 12)) / BW), c = k % 3 ? 0x9a9aa4 : 0x5a5a62;
      for (const x of [X0 + k, X1 - k]) set(x, y, c), set(x, y + 1, 0x4a4a52);
    }
    const cx = Math.floor(W / 2) - 3, cy = BT - 1;
    rect(cx + 1, cy - 2, 4, 2, 0x9a9aa4), rect(cx + 2, cy - 1, 2, 1, S.o);
    rect(cx, cy, 6, 6, 0x5a1414), rect(cx + 1, cy + 1, 4, 4, 0xa83030), set(cx + 1, cy + 1, 0xd87070);
  }
  // 외곽선
  const out = new Int32Array(px), at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? px[y * W + x] : -1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[y * W + x] === -1 && (at(x + 1, y) !== -1 || at(x - 1, y) !== -1 || at(x, y + 1) !== -1 || at(x, y - 1) !== -1)) out[y * W + x] = S.o;
  return out;
}

export const bigChestFrame = (t, f) => ({ W: BIG[t].W, H: BIG[t].H, px: draw(t, f) });
// fr_chest1 ~ fr_chest3 (chests.js chestTextures가 부른다)
export function bigChestTexture(scene, t, key) {
  const { W, H } = BIG[t], N = 5, cv = document.createElement("canvas");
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
