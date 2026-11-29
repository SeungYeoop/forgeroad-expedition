// 구역 이동 문 (2026-11-29 고급판) — 캔버스 픽셀 그림, 빛은 왼쪽 위
//   옆문: 마름돌 기둥 + 쐐기돌 아치 + 빛나는 이맛돌 문양 + 안쪽 소용돌이 문 (색은 위험도 빛이 덧씌운다)
//   위 문: 흰 하늘돌 아치 + 날개 이맛돌 + 안쪽에서 위로 오르는 빛 계단
//   아래 문: 바위 동굴 입구 + 통나무 문틀(기둥·인방) + 아래로 내려가는 돌계단 + 걸린 등불
const hx = (n) => "#" + (n >>> 0).toString(16).padStart(6, "0").slice(-6);
const mixC = (a, b, t) => {
  t = Math.max(0, Math.min(1, t));
  const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
const hs = (x, y, k = 0) => {
  let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
function canvas(sc, key, w, h, fn) {
  if (sc.textures.exists(key)) return key;
  const cv = sc.textures.createCanvas(key, w, h), c = cv.getContext();
  const put = (x, y, col, a = 1) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    c.globalAlpha = a;
    c.fillStyle = hx(col);
    c.fillRect(Math.round(x), Math.round(y), 1, 1);
    c.globalAlpha = 1;
  };
  fn(put, w, h);
  cv.refresh();
  return key;
}
// 5단 팔레트에서 밝기 v(-1~1)로 고르기
const T5 = (P, v) => P[v > 0.55 ? 0 : v > 0.18 ? 1 : v > -0.2 ? 2 : v > -0.58 ? 3 : 4];
const STONE = [0xb8b0a4, 0x948c80, 0x726a60, 0x544e46, 0x34302a];
const SKY = [0xf4f4f0, 0xd8dce4, 0xb0b8c8, 0x848ea4, 0x565e74];
const ROCK = [0x9a8a72, 0x7a6a54, 0x5c4e3c, 0x403628, 0x261e16];
const BARK = [0xb08458, 0x8a643e, 0x6a4a2c, 0x4a321c, 0x2c1c10];
const IRON = [0x9a968c, 0x76726a, 0x58544e, 0x3e3a36, 0x26241f];

// 공용: 아치 문 (pal 돌 색, deco 이맛돌 장식)
function archGate(put, W, H, pal, opts) {
  const cx = W / 2, base = H - 1, top = 10, pw = 10, iR = W / 2 - pw - 2, oR = W / 2 - 2, ay = top + oR;
  const inner = (x, y) => (y >= ay ? Math.abs(x + 0.5 - cx) <= iR && y <= base - 6 : Math.hypot(x + 0.5 - cx, y - ay) <= iR);
  // 안쪽 문 (소용돌이 / 계단) — 먼저
  for (let y = top; y <= base; y++)
    for (let x = 0; x < W; x++) {
      if (!inner(x, y)) continue;
      const dx = x + 0.5 - cx, dy = y - (ay + (base - 6 - ay) * 0.45), r = Math.hypot(dx, dy * 0.8), a = Math.atan2(dy, dx);
      const sw = Math.sin(a * 3 + r * 0.42) * 0.5 + 0.5;
      let col = mixC(0x0a0812, 0x3a3456, Math.max(0, 1 - r / (iR * 1.3)) * 0.8);
      col = mixC(col, 0xe8e0ff, sw * Math.max(0, 1 - r / (iR * 1.1)) * 0.45);
      r < 3.5 && (col = mixC(col, 0xffffff, 0.8 - r / 6));
      put(x, y, col);
    }
  opts.inside?.(put, inner, cx, ay, iR, base);
  // 기둥: 8px 마름돌 (아래 넓은 받침돌)
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? 2 : W - 2 - pw, x1 = x0 + pw - 1;
    for (let y = ay; y <= base - 6; y++)
      for (let x = x0; x <= x1; x++) {
        const row = Math.floor((base - 6 - y) / 8), ry = (base - 6 - y) % 8, u = (x - x0) / (pw - 1);
        let v = 0.45 - u * 0.9 + (hs(row, s, 3) - 0.5) * 0.3 + (hs(x, y, 4) - 0.5) * 0.12;
        ry === 7 && (v = -0.95), ry === 6 && (v += 0.35), ry === 0 && (v -= 0.25);
        (x === x0 || x === x1) && (v -= 0.35);
        put(x, y, T5(pal, v));
      }
    // 받침돌
    for (let y = base - 5; y <= base; y++) for (let x = x0 - 2; x <= x1 + 2; x++) put(x, y, T5(pal, y === base - 5 ? 0.4 : y === base ? -0.95 : -0.1 - (x - x0) / 18));
  }
  // 아치 쐐기돌
  for (let y = top - 1; y <= ay + 1; y++)
    for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - cx, dy = y - ay, r = Math.hypot(dx, dy);
      if (r > oR || r < iR || dy > 1) continue;
      const a = Math.atan2(dy, dx), seg = Math.floor((a + Math.PI) / 0.33), fr = ((a + Math.PI) / 0.33) % 1;
      let v = 0.35 - (dx / oR) * 0.5 - (dy / oR) * 0.35 + (hs(seg, 9) - 0.5) * 0.3;
      fr < 0.1 && (v = -0.95);
      r > oR - 1.2 && (v -= 0.5);
      r < iR + 1.2 && (v = 0.85);
      put(x, y, T5(pal, v));
    }
  // 이맛돌
  for (let j = 0; j < 11; j++) for (let i = -5 + Math.floor(j / 4); i <= 5 - Math.floor(j / 4); i++) put(cx + i - 0.5, top - 1 + j, T5(pal, j === 0 ? 0.9 : 0.5 - i * 0.12));
  opts.key?.(put, cx, top);
  // 이끼 · 금
  if (opts.moss) for (let k = 0; k < 26; k++) { const a = Math.PI + (k / 26) * 1.2, r = oR - 1 - hs(k, 7) * 3; put(cx + Math.cos(a) * r, ay + Math.sin(a) * r, hs(k, 8) > 0.5 ? 0x5a7a3a : 0x3e5a2a); }
  for (let k = 0; k < 6; k++) put(W - 6 - (k >> 1), ay + 14 + k, 0x1e1a16);
}
export function gateTextures(sc) {
  // 옆문: 회색 마름돌, 이맛돌에 빛나는 마름모 문양
  canvas(sc, "fg_gate_side", 52, 80, (put, W, H) => archGate(put, W, H, STONE, {
    moss: 1,
    key: (p, cx, top) => { for (let j = -3; j <= 3; j++) for (let i = -(3 - Math.abs(j)); i <= 3 - Math.abs(j); i++) p(cx + i - 0.5, top + 4 + j, Math.abs(i) + Math.abs(j) < 2 ? 0xffffff : 0xffe6a0); },
  }));
  // 위 문: 흰 하늘돌, 날개 이맛돌, 안쪽 빛 계단
  canvas(sc, "fg_gate_up", 52, 80, (put, W, H) => archGate(put, W, H, SKY, {
    inside: (p, inner, cx, ay, iR, base) => {
      for (let k = 0; k < 6; k++) {
        const y = base - 8 - k * 7, hw = iR - 2 - k * 2.2;
        for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) for (let j = 0; j < 3; j++) inner(x, y + j) && p(x, y + j, j === 0 ? 0xffffff : 0xc8d8f0, 0.9 - k * 0.1);
      }
    },
    key: (p, cx, top) => {
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 4 - (i >> 2); j++) p(cx + s * (3 + i) - 0.5, top + 3 + j + (i >> 1) * 0.5, j === 0 ? 0xffffff : 0xd8e4f4);
      for (let j = -2; j <= 2; j++) p(cx - 0.5, top + 4 + j, 0xfff4c0);
    },
  }));
  // 아래 문: 바위 굴 + 통나무 문틀 + 내려가는 돌계단 + 등불
  canvas(sc, "fg_gate_down", 64, 64, (put, W, H) => {
    const cx = W / 2, base = H - 1;
    const mouth = (x, y) => { const t = (base - y) / 44; return t >= 0 && t <= 1 && Math.abs(x + 0.5 - cx) <= 15 * Math.sqrt(1 - t * t * 0.85); };
    const rock = (x, y) => { const t = (base - y) / 58; return t >= 0 && t <= 1 && Math.abs(x + 0.5 - cx) <= 31 * Math.sqrt(Math.max(0, 1 - t * t)) + (hs(y >> 2, 1) - 0.5) * 3; };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!rock(x, y)) continue;
        if (mouth(x, y)) {
          // 굴 안: 아래로 갈수록 깊은 어둠 + 돌계단
          const d = (y - (base - 44)) / 44;
          let col = mixC(0x241c16, 0x060404, d);
          const step = Math.floor((base - y) / 5);
          (base - y) % 5 === 0 && step < 7 && Math.abs(x + 0.5 - cx) < 13 - step && (col = mixC(T5(ROCK, 0.5), 0x060404, d * 0.8));
          put(x, y, col);
          continue;
        }
        // 바위 덩이: 둥근 돌 무늬
        const bx = Math.floor((x + (Math.floor(y / 9) % 2) * 6) / 12), by = Math.floor(y / 9);
        const u = ((x + (by % 2) * 6) % 12) / 11 - 0.5, w2 = (y % 9) / 8 - 0.5;
        let v = 0.3 - (x - cx) / 40 - (y - 30) / 70 + (hs(bx, by, 5) - 0.5) * 0.4 - (u * u + w2 * w2) * 1.1;
        Math.abs(u) > 0.46 || Math.abs(w2) > 0.44 ? (v = -0.9) : 0;
        put(x, y, T5(ROCK, v));
      }
    // 통나무 문틀: 기둥 둘 + 인방
    for (const s of [-1, 1]) for (let y = base - 40; y <= base; y++) for (let i = 0; i < 4; i++) put(cx + s * 16 + (s < 0 ? -i : i) - (s < 0 ? 0 : 3), y, T5(BARK, 0.55 - i * 0.35 + (hs(i, y >> 2, 6) - 0.5) * 0.25));
    for (let x = cx - 21; x <= cx + 21; x++) for (let j = 0; j < 5; j++) put(x, base - 44 + j, T5(BARK, j === 0 ? 0.8 : j === 4 ? -0.8 : 0.2 - (x - cx) / 60 + (hs(x >> 2, j, 7) - 0.5) * 0.3));
    for (const s of [-1, 1]) put(cx + s * 17, base - 42, 0xd8d4cc), put(cx + s * 17, base - 41, 0x26241f);
    // 걸린 등불
    const lx = cx + 12, ly = base - 38;
    for (let j = 0; j < 4; j++) put(lx, ly + j, IRON[2]);
    for (let j = 0; j < 7; j++) for (let i = -2; i <= 2; i++) put(lx + i, ly + 4 + j, Math.abs(i) === 2 || j === 0 || j === 6 ? IRON[3] : j < 3 ? 0xfff0b0 : 0xffc060);
    // 아래 화살 문양 (문틀 위)
    for (let j = 0; j < 4; j++) for (let i = -3 + j; i <= 3 - j; i++) put(cx + i - 0.5, base - 51 + j, j === 0 ? 0xfff0c0 : 0xffd890);
  });
  // 문 안 빛 (위험도 색으로 물든다)
  canvas(sc, "fg_gate_glow", 32, 52, (put, W, H) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - W / 2 + 0.5) / (W / 2), dy = (y - H * 0.55) / (H * 0.5), d = dx * dx + dy * dy;
      d < 1 && put(x, y, 0xffffff, (1 - d) * 0.85);
    }
  });
}
