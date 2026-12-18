// 거점 작은 지도 그림: 진짜 건물 · 나무 · 땅을 줄여 찍은 달밤 풍경 (hubhud.js가 나를 따라 흘려 보여 준다)
import { MINI_H, MINI_W } from "./hud.js";

const Z0 = 7; // 지도 한 점 = 거점 몇 px
const FLOOR_AT = 0.7; // 땅선 높이 (지도 높이 비율)
const hs = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mk = (w, h) => { const c = document.createElement("canvas"); (c.width = w), (c.height = h); return [c, c.getContext("2d")]; };
const put = (sc, key, c) => (sc.textures.exists(key) && sc.textures.remove(key), sc.textures.addCanvas(key, c), key);

// 뒤: 달 · 별 · 먼 산 두 겹 (지하는 바위 굴)
function backdrop(under) {
  const [c, g] = mk(MINI_W, MINI_H), gy = Math.round(MINI_H * FLOOR_AT);
  const B = under ? ["#15121c", "#1c1824", "#251f2c", "#2e2632"] : ["#0e1534", "#172450", "#24386e", "#37528c"], n = 12;
  for (let y = 0; y < MINI_H; y++) {
    const t = Math.min(0.999, y / gy) * (B.length - 1), i = Math.floor(t), f = t - i;
    for (let x = 0; x < MINI_W; x++) (g.fillStyle = B[Math.min(B.length - 1, i + (f > 0.35 + (((x + y) & 1) ? 0.3 : 0) ? 1 : 0))]), g.fillRect(x, y, 1, 1);
  }
  if (under) {
    for (let x = 0; x < MINI_W; x++) { const h = 6 + Math.round(5 * Math.abs(Math.sin(x * 0.21)) + 5 * hs(x >> 2, 3)); (g.fillStyle = "#0d0b12"), g.fillRect(x, 0, 1, h), (g.fillStyle = "#3a3240"), g.fillRect(x, h, 1, 1); }
    return c;
  }
  for (let i = 0; i < n * 3; i++) (g.fillStyle = hs(i, 9) > 0.75 ? "#e8f0ff" : "#7f96cc"), g.fillRect(Math.floor(hs(i, 1) * MINI_W), Math.floor(hs(i, 2) * gy * 0.62), 1, 1);
  const mx = MINI_W - 25, my = 15;
  for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
    const d = Math.hypot(x, y);
    if (d > 10) continue;
    g.fillStyle = d < 6.3 ? (Math.hypot(x + 2, y + 1) < 1.6 || Math.hypot(x - 2, y - 2) < 1.3 ? "#cdd8f2" : "#f2f5ff") : d < 8 ? "rgba(170,195,245,.22)" : "rgba(170,195,245,.1)";
    g.fillRect(mx + x, my + y, 1, 1);
  }
  for (const [col, hi, y0, a, f, p] of [["#2b4179", "#43609e", gy - 21, 8, 0.09, 1], ["#1e2f5c", "#304a80", gy - 11, 5, 0.17, 4]])
    for (let x = 0; x < MINI_W; x++) { const y = Math.round(y0 - a * Math.sin(x * f + p) - a * 0.4 * Math.sin(x * f * 2.7)); (g.fillStyle = col), g.fillRect(x, y, 1, MINI_H - y), (g.fillStyle = hi), g.fillRect(x, y, 1, 1); }
  return c;
}

// 앞: 거점에 실제로 놓인 그림을 줄여 찍고 → 또렷한 점으로 → 달빛 윗선 · 어두운 바깥선
export function hubMini(sc) {
  const bw = sc.cameras.main._bounds?.width || 640, floor = sc.player?.body?.bottom ?? 252, under = sc.hubFloor === "under";
  const z = Math.min(Z0, bw / MINI_W), W = Math.max(MINI_W, Math.ceil(bw / z)), H = MINI_H, gy = Math.round(H * FLOOR_AT);
  const [c, g] = mk(W, H);
  g.imageSmoothingEnabled = !0, (g.imageSmoothingQuality = "high");
  const L = sc.children.list.filter((o) => o.type === "Image" && o.visible && o.scrollFactorX === 1 && o.blendMode === 0 && o.depth >= 0.5 && o.depth < 2 && o.alpha > 0.8 && !o.flipY && o.frame?.source?.image);
  for (const o of L.sort((a, b) => a.depth - b.depth)) {
    const f = o.frame, w = o.displayWidth / z, h = o.displayHeight / z;
    g.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, (o.x - o.displayOriginX * o.scaleX) / z, gy + (o.y - o.displayOriginY * o.scaleY - floor) / z, w, h);
  }
  const im = g.getImageData(0, 0, W, H), d = im.data, A = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) A[i] = d[i * 4 + 3] > 105 && Math.floor(i / W) < gy ? 1 : 0;
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && A[y * W + x];
  const set = (x, y, r, gg, b) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const k = (y * W + x) * 4; (d[k] = r), (d[k + 1] = gg), (d[k + 2] = b), (d[k + 3] = 255); };
  for (let y = 0; y < gy; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * 4;
    if (!A[y * W + x]) {
      on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ? set(x, y, 13, 14, 32) : (d[k + 3] = 0);
      continue;
    }
    const up = on(x, y - 1) ? 1 : 1.45, q = (v, m) => Math.min(255, Math.round((v * 1.2 + 14) * m * up));
    set(x, y, q(d[k], 0.6), q(d[k + 1], 0.68), q(d[k + 2], 0.95));
  }
  // 땅: 풀선 → 흙 → 깊은 흙 (지하는 돌)
  const G = under ? [[150, 138, 150], [92, 82, 98], [62, 54, 70], [42, 37, 52]] : [[136, 190, 138], [70, 118, 92], [70, 58, 74], [44, 38, 58]];
  for (let x = 0; x < W; x++) for (let y = gy; y < H; y++) {
    const t = y - gy, n = hs(x, y), b = t === 0 ? 0 : t < 2 + (hs(x >> 1, 5) > 0.5 ? 1 : 0) ? 1 : t < 11 + Math.round(2 * Math.sin(x * 0.3)) ? 2 : 3, m = n > 0.93 ? 1.3 : n < 0.07 ? 0.75 : 1;
    set(x, y, G[b][0] * m, G[b][1] * m, G[b][2] * m);
  }
  g.putImageData(im, 0, 0);
  // 시설 = 지붕 위 금빛 마름모 · 다른 층 문 = 위아래 화살 · 바깥 출구 = 하늘빛 화살
  const dot = (x, y, col) => ((g.fillStyle = col), g.fillRect(x, y, 1, 1));
  const glyph = (rows, cx, cy, col) => {
    const P = [];
    rows.forEach((r, j) => [...r].forEach((q, i) => q !== " " && P.push([cx - (r.length >> 1) + i, cy + j])));
    for (const [x, y] of P) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(x + a, y + b, "#0b0c1c");
    for (const [x, y] of P) dot(x, y, col);
  };
  for (const f of sc.facilities ?? []) {
    const x = Math.round(f.x / z);
    let top = gy;
    for (let y = gy - 1; y > 8; y--) if (on(x, y) || on(x - 1, y) || on(x + 1, y)) top = y;
    const y = Math.max(5, Math.min(gy - 11, top - 8));
    if (/^(exit|hallExit)/.test(f.id)) f.x < bw * 0.25 ? glyph(["  # ", " ## ", "### ", " ## ", "  # "], Math.max(5, x), gy - 12, "#8fe6ff") : f.x > bw * 0.75 ? glyph([" #  ", " ## ", " ###", " ## ", " #  "], Math.min(W - 5, x), gy - 12, "#8fe6ff") : glyph(["  #  ", " ### ", "#####"], x, y, "#8fe6ff");
    else if (f.floorTo) glyph(f.id === "toUnder" || (f.floorTo === "ground" && sc.hubFloor === "sky") ? ["#####", " ### ", "  #  "] : ["  #  ", " ### ", "#####"], x, y + 1, "#b9a8ff");
    else glyph(["  #  ", " ### ", "  #  "], x, y + 1, "#ffd66e");
  }
  return { back: put(sc, under ? "hub_mini_bk_u" : "hub_mini_bk", backdrop(under)), front: put(sc, "hub_mini_fr", c), W, z, gy, floor };
}
