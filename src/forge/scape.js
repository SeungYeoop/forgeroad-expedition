// 풍경 깊이 (2026-12-02): 구역 배경을 여러 겹으로 — 2D에 공간감을 준다
//   1) 구역 색: 밝기 → 그라디언트 (먼 겹은 안개색에 묻혀 옅게, 가까운 겹은 짙고 대비 크게)
//   2) 겹 늘리기: 아주 먼 큰 풍경 · 겹 사이 안개 · 가까운 나무/바위 줄 (원래 세 겹 사이에 끼운다)
//   3) 앞 풍경(캐릭터 앞을 가리는 어두운 풍경)은 scapefg.js
import * as G3 from "./bg3d.js";
import { mass, mix, hash, vn, fbm } from "./bgart.js";
import * as FGR from "./scapefg.js";
import { pixelizeData } from "./bgpix.js";
import { landmark } from "./landmarks.js";
const W = 640, H = 360, LH = 600;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ── 구역 색: sky [위, 가운데, 지평선] · haze 먼 안개 · deep 가까운 그늘 · lit 달빛 받은 면 · far 아주 먼 풍경 · near 가까운 줄 · fg 앞 풍경 · aur 오로라 · ms 달 크기 · mc 달빛
//   하늘 구역(clouds)은 흰 구름이 많아 낮처럼 뜨므로 안개 · 빛을 한 단 눌러 밤을 지킨다
const dim = (c, k) => (Math.round((c >> 16) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
const M = (sky, haze, deep, lit, far, near, fg, o = {}) => ({ sky, haze: near === "clouds" ? dim(haze, 0.82) : haze, deep, lit: near === "clouds" ? dim(lit, 0.84) : lit, far, near, fg, aur: 0, ms: 1, mc: 0xd8e2ff, ...o });
const MOODS = {
  // 지상
  g1_0: M([0x0a1030, 0x24407e, 0x86b6c8], 0x6f9cc0, 0x0c1a2c, 0xb4dcd0, "peaks", "pines", ["grass", "bush", "canopy", "trunk", "rock"], { aur: 0.28 }),
  gm1_0: M([0x061418, 0x12444c, 0x6cae96], 0x5c9a90, 0x06181a, 0xb8e8b0, "worldtree", "broad", ["fern", "bush", "canopy", "trunk", "vines"], { mc: 0xd4f4e4, ms: 0.85 }),
  gm2_0: M([0x070b0e, 0x1c3430, 0x7c9450], 0x56704e, 0x070d0c, 0xc4d878, "deadwood", "reeds", ["reeds", "deadtree", "moss", "trunk", "fern"], { mc: 0xe8f0b0, ms: 1.15 }),
  g2_0: M([0x150e34, 0x583a78, 0xe0987c], 0xb07a8c, 0x1c1228, 0xffd8a8, "mesas", "dunes", ["rock", "deadtree", "bones", "column"], { mc: 0xffe8d0, ms: 1.2 }),
  // 하늘
  g0_m1: M([0x191242, 0x584488, 0xe8a4a0], 0xb08aac, 0x1c1430, 0xffdcc0, "isles", "clouds", ["grass", "vines", "rock", "column"], { mc: 0xffe6d8 }),
  g1_m1: M([0x0a1440, 0x345a9c, 0xb4d2ea], 0x86a8d0, 0x0e1a36, 0xe4f2ff, "castle", "clouds", ["column", "vines", "chains", "bush"], { aur: 0.2 }),
  gm1_m1: M([0x0a1c2c, 0x2c6060, 0xd8c880], 0x8eac88, 0x0c1c1c, 0xfff0b0, "worldtree", "clouds", ["canopy", "vines", "bush", "fern"], { mc: 0xfff2cc, ms: 1.1 }),
  gm2_m1: M([0x0a1216, 0x2c4a44, 0x98a878], 0x6a8468, 0x0a1210, 0xd4e8a8, "isles", "clouds", ["moss", "reeds", "deadtree", "vines"], { mc: 0xe4f0c8 }),
  g2_m1: M([0x141440, 0x5a5a9c, 0xf0c8a0], 0xb89c9c, 0x1e1a2c, 0xffecc8, "mesas", "clouds", ["rock", "column", "bones"], { mc: 0xfff0d8, ms: 1.15 }),
  g0_m2: M([0x141040, 0x5a4a98, 0xd8b4e0], 0xa08cc8, 0x161230, 0xf8e8ff, "crystals", "clouds", ["crystal", "fern", "column", "vines"], { aur: 0.45, mc: 0xf0e0ff }),
  g1_m2: M([0x120c18, 0x4a2c38, 0xd87848], 0x8e5c54, 0x140c12, 0xffc890, "castle", "clouds", ["chains", "deadtree", "rock", "spikes"], { mc: 0xffc8a8, ms: 1.3 }),
  gm1_m2: M([0x081830, 0x24586c, 0xa4c8a0], 0x6e9c98, 0x0a1c20, 0xe0f4cc, "spires", "clouds", ["canopy", "moss", "column", "bush"], { mc: 0xe4f8e8 }),
  gm2_m2: M([0x140a30, 0x4a2c78, 0xc488c0], 0x8a62a4, 0x140a24, 0x9cf0d8, "shrooms", "clouds", ["shroom", "fern", "vines"], { aur: 0.3, mc: 0xe8d4ff }),
  g2_m2: M([0x1a0e1c, 0x643a3c, 0xf0a858], 0xa8745c, 0x1c1012, 0xffdc98, "castle", "clouds", ["column", "chains", "bush", "spikes"], { mc: 0xffe0b0, ms: 1.2 }),
  // 땅속
  g0_1: M([0x0c0a10, 0x2a2228, 0x7a4a30], 0x584438, 0x0a0808, 0xe0a070, "pillars", "stones", ["beam", "chains", "rock", "stalac"]),
  g1_1: M([0x06101a, 0x143444, 0x2e7480], 0x2c6070, 0x050c12, 0x8ce4ec, "pillars", "stones", ["stalac", "stalag", "rock"]),
  gm1_1: M([0x0c0814, 0x2a1c38, 0x4a6a58], 0x4a4a62, 0x08060c, 0x9cf0b8, "pillars", "stones", ["roots", "shroom", "rock", "stalac"]),
  gm2_1: M([0x060c0c, 0x163430, 0x3c7054], 0x305c4c, 0x050a0a, 0x98f0b4, "pillars", "stones", ["roots", "fern", "stalac", "moss"]),
  g2_1: M([0x100a06, 0x3c2a18, 0x946a38], 0x6c5030, 0x0c0806, 0xf4cc88, "pillars", "stones", ["rock", "column", "stalac", "bones"]),
  g0_2: M([0x05040c, 0x1c1438, 0x463a84], 0x362c62, 0x040308, 0xc0b4ff, "pillars", "stones", ["stalac", "chains", "column", "spikes"]),
  g1_2: M([0x0c0908, 0x302620, 0x705c4c], 0x564638, 0x090706, 0xf0dcc0, "pillars", "stones", ["bones", "stalac", "rock"]),
  gm1_2: M([0x08080e, 0x22222e, 0x50506c], 0x3e3e54, 0x060608, 0xe0dce8, "pillars", "stones", ["web", "stalac", "rock"]),
  gm2_2: M([0x070c0c, 0x1c302e, 0x4c6c60], 0x3a544c, 0x060909, 0xd0ecc8, "pillars", "stones", ["moss", "stalac", "column", "roots"]),
  g2_2: M([0x060a18, 0x1a2c54, 0x4a78b4], 0x34548a, 0x050812, 0xcce8ff, "pillars", "stones", ["crystal", "stalac", "column"]),
};
// 나머지(빨강 바깥 구역)는 그림 바탕(bgId)으로
const X = {
  thunderspire: M([0x0c0a28, 0x342c6c, 0x8478c0], 0x6460a0, 0x0c0a20, 0xd8d0ff, "spires", "clouds", ["chains", "spikes", "column"], { mc: 0xe0d8ff }),
  frostgorge: M([0x081430, 0x2c548c, 0xb8dcf0], 0x88b0d8, 0x0c1830, 0xf4fcff, "peaks", "pines", ["snowpine", "icicle", "rock", "trunk"], { aur: 0.6, mc: 0xe8f6ff, ms: 1.1 }),
  blazefort: M([0x14080c, 0x50201c, 0xe06a2c], 0x8c4430, 0x140808, 0xffb870, "castle", "stones", ["spikes", "chains", "rock"], { mc: 0xffb090, ms: 1.2 }),
  forgeheart: M([0x100608, 0x481c14, 0xd86424], 0x80402a, 0x0e0606, 0xffc078, "pillars", "stones", ["chains", "spikes", "stalac", "rock"]),
};
const BY_ART = { skyruins: "g1_m1", crystalsanctum: "g0_m2", echomine: "g1_1", shadowcapital: "g0_2", rotmarsh: "gm2_0", mistwood: "gm1_0", glassdesert: "g2_0" };
export function moodOf(reg) {
  const z = reg?.zone?.id ?? "", art = reg?.look ?? reg?.bgId ?? "", src = /^d_(.+)$/.exec(z)?.[1];
  return MOODS[z] ?? MOODS[src] ?? X[art] ?? MOODS[BY_ART[art]] ?? MOODS.g1_0;
}
export const rgbOf = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

// ── 1) 그라디언트 입히기 ──
//   d = 0(가장 먼 겹) ~ 1(가장 가까운 겹). 멀수록 안개색에 가깝고 명암 폭이 좁다
function stops(m, d) {
  const air = (1 - d) * 0.72;
  // 가까운 겹일수록 그늘로 눌러 캐릭터가 앞에 선다
  const sink = Math.max(0, d - 0.3) * 0.62;
  return [mix(m.deep, m.haze, air * 0.95), mix(mix(mix(m.deep, m.haze, 0.42), m.haze, air * 0.8), m.deep, sink * 0.8), mix(mix(mix(m.haze, m.lit, 0.34), m.haze, air * 0.55), m.deep, sink), mix(mix(m.lit, m.haze, 0.12 + air * 0.5), m.deep, sink)];
}
const at4 = (S, t) => { t = clamp(t) * 3; const i = Math.min(2, Math.floor(t)); return mix(S[i], S[i + 1], t - i); };
const DEPTHS = (m) => (m.far === "isles" ? [0.14, 0.38, 0.66] : [0.22, 0.52, 0.78]);
// 뒤 스레드(bgworker)가 다 칠해 보낸 겹 그림: 구역 → { g: [세 겹], far, near } (w × h RGBA)
const READY = new Map();
export const hasScape = (sc, id) => READY.has(id) || sc.textures.exists(`bg_${id}_2__${id}`);
export function keepScape(id, P) {
  READY.delete(id), READY.set(id, P);
  while (READY.size > 5) READY.delete(READY.keys().next().value);
}
const addData = (sc, key, D, w, h) => {
  if (D.getContext) return sc.textures.addCanvas(key, D), key; // 미리 구운 그림 (baked.js)은 캔버스로 온다
  const c = document.createElement("canvas");
  (c.width = w), (c.height = h);
  c.getContext("2d").putImageData(new ImageData(D, w, h), 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
};
// 원래 세 겹(raws = RGBA 바이트)과 구역 색으로 다섯 겹을 칠한다 (DOM 없이 — 뒤 스레드용)
export function scapeData(m, raws, w, h) {
  const D = DEPTHS(m), t = (T, s, n) => { if (!T) return null; const B = G3.buffer(W, LH, !0); T(B, s, m); const o = B.toData(); pixelizeData(o, W, LH, n); return o; };
  return { g: raws.map((r, i) => gradData(r, w, h, m, D[i])), far: t(FAR[m.far], stops(m, 0.02), 12), near: t(NEAR[m.near], stops(m, m.near === "clouds" ? 0.72 : 0.97), 20) };
}
function gradTex(sc, key, m, i, id) {
  const k2 = `${key}__${id}`;
  if (sc.textures.exists(k2)) return k2;
  const im = sc.textures.get(key).getSourceImage(), w = im.width, h = im.height, P = READY.get(id)?.g[i];
  if (P && (P.getContext || P.length === w * h * 4)) return addData(sc, k2, P, w, h);
  const c = document.createElement("canvas");
  (c.width = w), (c.height = h);
  const g = c.getContext("2d", { willReadFrequently: !0 });
  g.drawImage(im, 0, 0);
  return addData(sc, k2, gradData(g.getImageData(0, 0, w, h).data, w, h, m, DEPTHS(m)[i]), w, h);
}
function gradData(D, w, h, m, d) {
  const hist = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < D.length; i += 16) if (D[i + 3] > 60) hist[(D[i] * 77 + D[i + 1] * 150 + D[i + 2] * 29) >> 8]++, n++;
  const pct = (p) => { let s = 0; for (let v = 0; v < 256; v++) if ((s += hist[v]) >= n * p) return v; return 255; };
  const lo = pct(0.03), hi = Math.max(lo + 24, pct(0.97)), S = stops(m, d), LUT = [], hz = rgbOf(m.haze).map((q) => q * 255), ch = 0.16 + d * 0.16, con = 0.56 + Math.min(1, d / 0.7) * 0.44; // 멀수록 명암 폭이 좁다
  for (let v = 0; v < 256; v++) LUT.push(rgbOf(at4(S, 0.42 + ((v - lo) / (hi - lo) - 0.42) * con)).map((q) => q * 255));
  for (let y = 0; y < h; y++) {
    // 겹 아래로 갈수록 골짜기 안개에 묻힌다
    const pool = clamp((y - 250) / 210) * (0.5 - d * 0.28);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!D[i + 3]) continue;
      const r = D[i], gg = D[i + 1], b = D[i + 2], l = (r * 77 + gg * 150 + b * 29) >> 8, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      // 불빛·창·수정 같은 진하고 밝은 색은 남긴다
      const glow = clamp((mx - 170) / 60) * clamp(((mx - mn) / Math.max(1, mx) - 0.5) / 0.25) * (0.35 + d * 0.65), Q = LUT[l];
      for (let k = 0; k < 3; k++) {
        const v0 = D[i + k];
        // 원래 색상도 조금 남겨 한 톤으로 밋밋해지지 않게
        let v = Q[k] + (v0 - l) * ch;
        v += (hz[k] - v) * pool;
        D[i + k] = v + (v0 - v) * glow;
      }
    }
  }
  pixelizeData(D, w, h, d < 0.3 ? 12 : d < 0.6 ? 16 : 20); // ⑥ 6-3: 겹마다 색 수 · 반투명 가장자리 없앰
  return D;
}

// ── 2) 겹 그림 ──
const tile = (sc, key, f, n, P) => { if (!sc.textures.exists(key)) { if (P) return addData(sc, key, P, W, LH); const B = G3.buffer(W, LH, !0); f(B); const D = B.toData(); pixelizeData(D, W, LH, n); addData(sc, key, D, W, LH); } return key; };
const each = (x, f) => f(x); // 버퍼가 가로로 감긴다 (이음매 없음)
const rampOf = (S) => [at4(S, 1), at4(S, 0.78), at4(S, 0.58), at4(S, 0.4), at4(S, 0.22), at4(S, 0.06)];
// 능선 f(x) 아래를 채우고, 왼쪽 위를 바라보는 면은 밝게
function ridge(B, f, S, o = {}) {
  for (let x = 0; x < W; x++) {
    const y0 = Math.round(f(x)), sl = f(x + 2) - f(x - 2);
    for (let y = Math.max(0, y0); y < B.h; y++) {
      const d = y - y0, n = fbm(x + d * 0.7, y * 0.6, o.sc ?? 26, o.seed ?? 3, 3) - 0.5;
      let t = 0.5 - sl * 0.09 * Math.exp(-d / 26) + n * 1.1 - d / 380;
      d < 2 && (t += 0.22);
      B.put(x, y, at4(S, Math.round(clamp(t) * 6) / 6));
    }
  }
}
const peakF = (base, amp, sc, seed, sharp = 1.6) => (x) => { let p = 0, w = 0.6, f = 1; for (let q = 0; q < 4; q++) { p += Math.pow(1 - Math.abs(2 * vn(x, 0, sc / f, seed + q) - 1), sharp) * w; w *= 0.48; f *= 2.2; } return base - amp * p; };
function tower(B, x, gy, w, h, S, lit, roof) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = 0.62 - (i / w) * 0.5 + (hash((x + i) >> 1, (gy - j) >> 1, 5) - 0.5) * 0.14 - (1 - j / h) * 0.12; B.put(x + i, gy - j, at4(S, Math.round(clamp(v) * 6) / 6)); }
  if (roof) for (let j = 0; j < w * 1.9; j++) { const hw = (w / 2 + 2) * (1 - j / (w * 1.9)); for (let i = -hw; i <= hw; i++) B.put(x + w / 2 + i, gy - h - j, at4(S, i < 0 ? 0.5 : 0.2)); }
  else for (let i = 0; i < w; i++) (i >> 1) % 2 || (B.put(x + i, gy - h, at4(S, 0.5)), B.put(x + i, gy - h - 1, at4(S, 0.5)));
  for (let k = 0; k < h / 22; k++) if (hash(x, k, 9) > 0.55) { const wx = x + w * 0.3 + hash(x, k, 3) * w * 0.4, wy = gy - h + 8 + k * 20; B.put(wx, wy, lit), B.put(wx, wy + 1, lit), B.put(wx, wy + 2, mix(lit, at4(S, 0.4), 0.5)); }
}
// 잎 뭉치
export function puff(B, x, y, r, S, seed, sq = 0.82) {
  for (let j = -r; j <= r; j++) for (let i = -r * 1.1; i <= r * 1.1; i++) {
    const a = Math.atan2(j, i), re = r * (0.86 + 0.2 * hash(Math.round(a * r * 0.4), seed, 3)), d = Math.hypot(i, j / sq) / re;
    if (d > 1) continue;
    const px = Math.round(x + i), py = Math.round(y + j), v = 0.5 - (i / r) * 0.22 - (j / r) * 0.4 + (hash(px >> 1, py >> 1, seed) - 0.5) * 0.42;
    B.put(px, py, at4(S, Math.round(clamp(v) * 5) / 5));
  }
}
const FAR = {
  peaks(B, S) { ridge(B, peakF(292, 190, 210, 41), S, { sc: 34, seed: 8 }); },
  spires(B, S) {
    ridge(B, peakF(330, 70, 160, 21), S);
    for (let k = 0; k < 9; k++) { const x = hash(k, 3) * W, h = 120 + hash(k, 4) * 150, w = 12 + hash(k, 5) * 18; each(x, (xx) => mass(B, xx - w, 330 - h, w * 2, h + 30, (a, b) => Math.abs(a - xx - Math.sin(b * 0.02 + k) * 5) < w * Math.pow(clamp((b - 330 + h) / h + 0.04), 0.7), { R: rampOf(S), round: w * 0.7, bump: 0.5, sc: 10, seed: k })); }
  },
  castle(B, S, m) {
    ridge(B, peakF(320, 60, 180, 77, 1.2), S);
    const cx = 330;
    for (let k = 0; k < 13; k++) { const u = (k - 6) / 6, x = cx + u * 120 + (hash(k, 1) - 0.5) * 12, w = 10 + hash(k, 2) * 12, h = (1 - Math.abs(u)) * 120 + 60 + hash(k, 3) * 50; tower(B, Math.round(x), 310, Math.round(w), Math.round(h), S, mix(m.lit, 0xffd080, 0.5), hash(k, 4) > 0.3); }
    for (let x = cx - 130; x < cx + 130; x++) for (let y = 252; y < 312; y++) { const v = 0.42 + (hash(x >> 1, y >> 1, 6) - 0.5) * 0.12 - (y - 252) / 300; (y > 256 || (x >> 2) % 2) && !B.has(x, y) && B.put(x, y, at4(S, clamp(v))); }
    ridge(B, (x) => 302 - 22 * vn(x, 1, 70, 5), S);
  },
  worldtree(B, S) {
    ridge(B, (x) => 300 - 40 * vn(x, 0, 120, 61) - 12 * vn(x, 0, 30, 62), S);
    const cx = 420;
    mass(B, cx - 70, 60, 140, 270, (a, b) => { const t = (b - 60) / 260, w = 15 + 8 * (1 - t) + Math.pow(clamp(t), 5) * 44 + 5 * Math.sin(b * 0.04); return Math.abs(a - cx - Math.sin(b * 0.018) * 10) < w; }, { R: rampOf(S), round: 14, bump: 0.6, sc: 14, grooves: 0.5, seed: 4 });
    for (let k = 0; k < 8; k++) { const d = k % 2 ? 1 : -1, y0 = 90 + k * 12, L = 60 + hash(k, 7) * 70; for (let s = 0; s < L; s++) { const r = 5 * (1 - s / L) + 1.5; for (let q = -r; q <= r; q++) B.put(cx + d * s, y0 - s * 0.55 + q + Math.sin(s * 0.06) * 4, at4(S, q < 0 ? 0.5 : 0.2)); } }
    for (let k = 0; k < 26; k++) { const a = hash(k, 11) * 6.28, r0 = Math.sqrt(hash(k, 12)), px = cx + Math.cos(a) * r0 * 165, py = 70 + Math.sin(a) * r0 * 62, r = 24 + hash(k, 13) * 24; each(px, (xx) => puff(B, xx, py, r, S, k)); }
  },
  deadwood(B, S) {
    ridge(B, (x) => 306 - 24 * vn(x, 0, 90, 31) - 10 * vn(x, 0, 24, 32), S);
    for (let k = 0; k < 11; k++) { const x = hash(k, 21) * W, h = 90 + hash(k, 22) * 130; each(x, (xx) => FGR.deadTree(B, xx, 316, h, 3 + hash(k, 23) * 5, (t) => at4(S, t), k)); }
  },
  mesas(B, S) {
    const f = (x) => { const v = vn(x, 0, 120, 17), t = v > 0.62 ? 1 : v > 0.5 ? (v - 0.5) / 0.12 : 0; return 300 - 26 * vn(x, 0, 60, 18) - t * (90 + 46 * vn(x, 2, 160, 19)) - 2 * vn(x, 0, 4, 20); };
    ridge(B, f, S, { sc: 18, seed: 12 });
    for (let x = 0; x < W; x++) for (let y = Math.ceil(f(x)); y < 300; y++) ((y + Math.round(vn(x, 0, 60, 5) * 8)) % 13 < 2) && B.put(x, y, at4(S, 0.22), 90);
  },
  isles(B, S) {
    for (let k = 0; k < 9; k++) {
      const x = hash(k, 51) * W, y = 70 + hash(k, 52) * 190, w = 26 + hash(k, 53) * 62;
      each(x, (xx) => {
        mass(B, xx - w, y - 6, w * 2, w * 1.5, (a, b) => { const u = (a - xx) / w, d = b - y; return d > -3 * vn(a, 1, 8, k) && d < w * 1.1 * Math.pow(Math.max(0, 1 - u * u), 0.8) * (0.55 + 0.6 * vn(a, 3, w * 0.28, k + 3)); }, { R: rampOf(S), round: 8, bump: 0.7, sc: 9, seed: k });
        for (let q = 0; q < w / 9; q++) puff(B, xx + (hash(q, k) - 0.5) * w * 1.3, y - 5, 5 + hash(k, q) * 7, S, q + k);
      });
    }
  },
  crystals(B, S) {
    ridge(B, peakF(325, 80, 150, 91), S);
    for (let k = 0; k < 14; k++) { const x = hash(k, 61) * W, h = 50 + hash(k, 62) * 150, w = 8 + hash(k, 63) * 16, ln = (hash(k, 64) - 0.5) * 0.4; each(x, (xx) => { for (let j = 0; j < h; j++) { const t = j / h, hw = w * (t > 0.78 ? (1 - t) / 0.22 : 0.75 + t * 0.3); for (let i = -hw; i <= hw; i++) B.put(xx + i + j * ln, 325 - j, at4(S, i < -hw * 0.25 ? 0.95 - t * 0.15 : i < hw * 0.4 ? 0.6 : 0.28)); } }); }
  },
  shrooms(B, S) {
    ridge(B, (x) => 308 - 30 * vn(x, 0, 100, 71), S);
    for (let k = 0; k < 9; k++) {
      const x = hash(k, 72) * W, h = 80 + hash(k, 73) * 150, r = 26 + hash(k, 74) * 46;
      each(x, (xx) => {
        mass(B, xx - 14, 312 - h, 28, h, (a, b) => Math.abs(a - xx - Math.sin(b * 0.03 + k) * 4) < 4 + r * 0.06 + Math.pow(clamp((b - 312 + h) / h), 4) * 6, { R: rampOf(S), round: 6, bump: 0.4 });
        mass(B, xx - r - 2, 312 - h - r * 0.75, r * 2 + 4, r, (a, b) => { const u = (a - xx) / r, v = (312 - h + r * 0.12 - b) / (r * 0.78); return v > -0.1 * (1 - u * u) && u * u + v * v < 1; }, { R: rampOf(S), round: r * 0.5, bump: 0.5, sc: 8, seed: k });
      });
    }
  },
  pillars(B, S) {
    for (let k = 0; k < 12; k++) { const x = hash(k, 81) * W, w = 9 + hash(k, 82) * 24; each(x, (xx) => mass(B, xx - w * 3, 0, w * 6, B.h, (a, b) => { const t = Math.abs(b - 240 - (hash(k, 83) - 0.5) * 120) / 260, hw = w * (0.4 + Math.pow(t, 2.2) * 2.6) * (0.8 + 0.4 * vn(a * 0.2, b, 26, k)); return Math.abs(a - xx - Math.sin(b * 0.014 + k) * 8) < hw; }, { R: rampOf(S), round: w, bump: 0.5, sc: 12, strata: 0.14, seed: k })); }
  },
};
function pineT(B, x, gy, h, S, seed) {
  const w = h * 0.34, n = 7;
  for (let j = 0; j < h * 0.2; j++) for (let i = -1; i <= 1; i++) B.put(x + i, gy - j, at4(S, 0.1));
  for (let k = n - 1; k >= 0; k--) {
    const t0 = k / n, yT = gy - h + t0 * h * 0.9, hh = (h / n) * 1.75, hw = (w / 2) * (0.16 + t0 * 0.95);
    for (let j = 0; j < hh; j++) {
      const ww = hw * Math.pow(j / hh, 0.8);
      for (let i = -ww; i <= ww; i++) {
        const qx = Math.round(x + i), qy = Math.round(yT + j);
        if (j > hh - hash(qx >> 1, k, seed) * 4 + Math.abs(i / hw)) continue;
        const v = 0.42 - (i / hw) * 0.26 - (j / hh) * 0.3 + (hash(qx >> 1, qy >> 1, seed) - 0.5) * 0.3;
        B.put(qx, qy, at4(S, Math.round(clamp(v) * 5) / 5));
      }
    }
  }
}
const NEAR = {
  pines(B, S) { const f = (x) => 330 - 16 * vn(x, 0, 80, 5); for (let k = 0; k < 22; k++) { const x = (k + hash(k, 1)) * (W / 22), h = 44 + hash(k, 2) * 74; hash(k, 4) > 0.25 && each(x, (xx) => pineT(B, xx, f(x) + 6, h, S, k)); } ridge(B, f, S, { seed: 7 }); },
  broad(B, S) {
    const f = (x) => 336 - 18 * vn(x, 0, 90, 6);
    for (let k = 0; k < 13; k++) { const x = (k + hash(k, 1)) * (W / 13), h = 50 + hash(k, 2) * 60; each(x, (xx) => { for (let j = 0; j < h; j++) for (let i = -3; i <= 3; i++) B.put(xx + i + Math.sin(j * 0.05 + k) * 3, f(x) - j, at4(S, i < 0 ? 0.3 : 0.08)); for (let q = 0; q < 6; q++) puff(B, xx + (hash(q, k) - 0.5) * 56, f(x) - h - hash(k, q) * 26, 15 + hash(q, k, 3) * 13, S, q + k * 9); }); }
    ridge(B, f, S, { seed: 9 });
  },
  reeds(B, S) {
    const f = (x) => 344 - 8 * vn(x, 0, 60, 3);
    for (let k = 0; k < 220; k++) { const x = hash(k, 1) * W, h = 14 + hash(k, 2) * 46, ln = (hash(k, 3) - 0.5) * 0.35; each(x, (xx) => { for (let j = 0; j < h; j++) B.put(xx + j * ln * (j / h), f(x) - j, at4(S, 0.15 + (j / h) * 0.35)); if (hash(k, 4) > 0.6) for (let j = 0; j < 7; j++) for (let i = 0; i < 2; i++) B.put(xx + h * ln + i, f(x) - h + j - 2, at4(S, 0.3)); }); }
    ridge(B, f, S);
  },
  dunes(B, S) { ridge(B, (x) => 338 - 34 * Math.pow(vn(x, 0, 150, 4), 1.5) - 3 * vn(x, 0, 20, 5), S, { sc: 60 }); for (let x = 0; x < W; x++) for (let y = 300; y < LH; y++) B.has(x, y) && (y + Math.round(6 * vn(x, 0, 50, 6))) % 9 === 0 && B.put(x, y, at4(S, 0.35), 60); },
  stones(B, S) {
    const f = (x) => 352 - 26 * Math.pow(vn(x, 0, 44, 8), 1.4) - 4 * vn(x, 0, 9, 9);
    ridge(B, f, S, { sc: 14 });
    for (let k = 0; k < 26; k++) { const x = hash(k, 1) * W, h = 18 + hash(k, 2) * 62, w = 4 + hash(k, 3) * 7; each(x, (xx) => { for (let j = 0; j < h; j++) { const hw = w * (1 - j / h) + 0.4; for (let i = -hw; i <= hw; i++) B.put(xx + i, f(x) - j + 3, at4(S, i < -hw * 0.2 ? 0.45 : 0.15)); } }); }
  },
  clouds(B, S, m) { for (let k = 0; k < 13; k++) { const x = (k + hash(k, 1)) * (W / 13), y = 372 + hash(k, 2) * 46, s = 0.9 + hash(k, 3) * 1.3; each(x, (xx) => G3.cloud(B, xx, y, s, mix(m.haze, m.lit, 0.3), mix(m.haze, m.sky[1], 0.55), 150, 900 + k)); } },
};
function veilTex(sc) {
  const k = "sp_veil";
  if (sc.textures.exists(k)) return k;
  const c = sc.textures.createCanvas(k, 4, LH), g = c.context, gr = g.createLinearGradient(0, 0, 0, LH);
  for (const [p, a] of [[0, 0], [0.28, 0.05], [0.5, 0.75], [0.62, 1], [1, 1]]) gr.addColorStop(p, `rgba(255,255,255,${a})`);
  (g.fillStyle = gr), g.fillRect(0, 0, 4, LH), c.refresh();
  return k;
}

const KEEP = []; // 최근 구역 그림만 남긴다
function recycle(sc, id) {
  const i = KEEP.indexOf(id);
  i >= 0 && KEEP.splice(i, 1);
  KEEP.push(id);
  while (KEEP.length > 3) {
    const old = KEEP.shift(), used = new Set(), walk = (L) => { for (const o of L) (o.texture && used.add(o.texture.key), o.list && walk(o.list)); };
    walk(sc.children.list);
    for (const k of sc.textures.getTextureKeys()) k.endsWith("__" + old) && !used.has(k) && sc.textures.remove(k);
  }
}
// 구역 배경에 겹을 끼운다 (sc.bg.layers에 넣으면 엔진이 시차·사라짐을 맡는다)
function layers(sc, reg, m) {
  const b = sc.bg;
  if (!b?.layers || b._sp) return;
  b._sp = 1;
  const id = reg.id;
  recycle(sc, id);
  const base = b.layers.slice(), a0 = base[0]?.alpha ?? 1;
  base.forEach((l, i) => l.setTexture(gradTex(sc, l.displayTexture?.key ?? l.texture.key, m, i, id)).clearTint());
  const put = (key, f, depth, o = {}) => {
    const t = sc.add.tileSprite(W / 2, H / 2, W, LH, key).setOrigin(0.5, H / 2 / LH).setScrollFactor(0).setDepth(depth).setAlpha(a0 >= 1 ? o.a ?? 1 : 0).setData("f", f);
    o.tint != null && t.setTint(o.tint);
    a0 < 1 && sc.tweens.add({ targets: t, alpha: o.a ?? 1, duration: 1500 });
    b.layers.push(t);
  };
  FAR[m.far] && put(tile(sc, `sp_far__${id}`, (B) => FAR[m.far](B, stops(m, 0.02), m), 12, READY.get(id)?.far), 0.045, -99.2);
  put(veilTex(sc), 0.06, -99.1, { tint: m.haze, a: 0.34 });
  put(veilTex(sc), 0.16, -98.5, { tint: m.haze, a: 0.3 });
  put(veilTex(sc), 0.34, -97.5, { tint: m.haze, a: 0.2 });
  NEAR[m.near] && put(tile(sc, `sp_near__${id}`, (B) => NEAR[m.near](B, stops(m, m.near === "clouds" ? 0.72 : 0.97), m), 20, READY.get(id)?.near), 0.66, -96.7, { a: m.near === "clouds" ? 0.8 : 1 });
  READY.delete(id); // 텍스처가 됐으니 바이트는 놓아준다
}
export function region(sc, reg) {
  const m = (sc._mood = moodOf(reg));
  try {
    layers(sc, reg, m);
    FGR.build(sc, reg, m);
  } catch (e) {
    console.warn("scape", e);
  }
  return m;
}

// ── (⑥ 6-5) 먼 겹의 랜드마크: 구역 랜드마크를 작게 (실루엣 두 톤) — 길잡이 ──
//   src = { P, ox } (glue natAnimSrc): 랜드마크 소품의 구역 x로, 카메라가 그 아래 올 때 화면 가운데에 오게 시차 0.07
const LM_F = 0.07;
export function farLandmark(sc, src) {
  const b = sc.bg, m = sc._mood;
  if (!b?.layers || !m || !src?.P) return;
  const key = (src.P.z?.id ?? "") + ":" + src.P.seed;
  if (sc._lmFar?.key !== key) {
    sc._lmFar?.img?.destroy();
    sc._lmFar = { key, img: null };
    const p = src.P.props?.find((q) => q.k === "p_lm"), id = src.P.z?.id;
    if (!p || !id) return;
    const tk = `lmfar__${id}`;
    if (!sc.textures.exists(tk)) {
      const L = landmark(id, 84);
      if (!L) return;
      const S = stops(m, 0.1), dark = rgbOf(at4(S, 0.28)).map((q) => q * 255), lit = rgbOf(at4(S, 0.5)).map((q) => q * 255);
      const cv = document.createElement("canvas");
      (cv.width = L.w), (cv.height = L.ay);
      const g = cv.getContext("2d"), I = g.createImageData(L.w, L.ay);
      for (let i = 0; i < L.w * L.ay; i++) {
        if (!L.data[i * 4 + 3]) continue;
        const l = (L.data[i * 4] * 0.3 + L.data[i * 4 + 1] * 0.59 + L.data[i * 4 + 2] * 0.11) / 255, c = l > 0.5 ? lit : dark;
        (I.data[i * 4] = c[0]), (I.data[i * 4 + 1] = c[1]), (I.data[i * 4 + 2] = c[2]), (I.data[i * 4 + 3] = 255);
      }
      g.putImageData(I, 0, 0);
      sc.textures.addCanvas(tk, cv);
    }
    sc._lmFar.img = sc.add.image(0, 0, tk).setOrigin(0.5, 1).setScrollFactor(0).setDepth(-99.15);
    sc._lmFar.x = p.x;
  }
  const o = sc._lmFar;
  if (!o.img) return;
  const cam = sc.cameras.main, cx = cam.scrollX + W / 2 - src.ox;
  o.img.setPosition(Math.round(W / 2 + (o.x - cx) * LM_F), Math.round(H * 0.7)).setAlpha(b.layers[0]?.alpha ?? 1).setVisible((sc.mnObjs?.k ?? 0) < 0.5);
}
