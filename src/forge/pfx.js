// 속성 이펙트 묶음 (품질 계획 ② 2-4): 도트로 한 장씩 그려 굽는 발사체 · 터짐 · 장판
//   2026-12-20: 그림은 pixelfx로 미리 구운 것(fxp.js)을 쓰고, 이 파일의 그리기는 그 파일이 아직 안 왔을 때만 쓴다
//   (같은 결과물: 발사체 · 터짐 · 장판, 크기 3단계는 늘리지 않고 다시 그림. 터짐은 구운 쪽에 3 · 4단계도 있다)
//   속성마다 5단계 색 [가장 밝음, 밝음, 본색, 어둠, 가장 어두움]. 밝은 중심은 넓이의 15% 이하
//   절대 안 쓰는 것: 둥근 빛 번짐만(불) · 파란 원(얼음) · 곧은 선(번개) · 초록 안개만(독) · 보라 빛(어둠) · 화면 전체 하양(빛) · 갈색 원(땅) · 반투명 원(바람)
//   쓰는 법: play(sc, el, part, size, x, y, o) — part = "burst" | "field" | "proj", size = 0 작은 · 1 보통 · 2 큰
import * as FXP from "./fxp.js";
import * as FXT from "./fxtier.js";
export const PAL5 = {
  fire: [0xfff6d8, 0xffd25a, 0xff8a24, 0xc8401a, 0x5a1a10],
  ice: [0xf4fdff, 0xc8f0ff, 0x78c8f0, 0x3a80c8, 0x1c3a78],
  lightning: [0xffffff, 0xfff6a8, 0xffe03a, 0xc8a0ff, 0x5a3ab8],
  poison: [0xf0ffc0, 0xc0f058, 0x78c030, 0x3e7a28, 0x3a1e4a],
  dark: [0xe8d0ff, 0xa070e0, 0x6a2ab8, 0x3a1470, 0x12061e],
  light: [0xfffbe8, 0xffe9a0, 0xffd060, 0xe0a030, 0x8a5a18], // 빛: 흰색에 가깝지 않게 한 단계 금빛으로 (12/04, 섬광이 흰 기둥처럼 보이던 것)
  earth: [0xf0dcb0, 0xc8a070, 0x8a6a42, 0x5a4028, 0x2e2014],
  wind: [0xf4fff8, 0xc8f4e0, 0x80d8b0, 0x40a080, 0x1e5a48],
  arcane: [0xf4f0ff, 0xc8c0ff, 0x8a88f0, 0x4a48c0, 0x221e5a],
  phys: [0xe8c8b8, 0xb84a3a, 0x8a2a26, 0x5a1418, 0x2a0a0c],
};
export const ELS = Object.keys(PAL5);
// 한 색 → 5단계 [가장 밝음, 밝음, 본색, 어둠, 가장 어두움] (구역 색 구슬 등)
export function pal5Of(col) {
  const m = (a, b, k) => { const f = (sh) => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
  return [m(col, 0xffffff, 0.75), m(col, 0xffffff, 0.35), col, m(col, 0x101018, 0.45), m(col, 0x08080c, 0.78)];
}
const SMOKE = [0x6a5e56, 0x4a403a, 0x2e2622];
const RS = [10, 17, 28]; // 크기 3단계: 터짐 반지름

// ── 도트 버퍼 ──
export class Buf {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  px(x, y, c, a = 1) {
    x = Math.round(x), y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const A = Math.round(Math.min(1, a) * 255);
    this.d[y * this.w + x] = ((A << 24) | ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255)) >>> 0;
  }
  disc(cx, cy, r, c, a = 1) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) (x - cx) ** 2 + (y - cy) ** 2 <= r * r && this.px(x, y, c, a); }
  ring(cx, cy, r, w, c, a = 1) { for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) { const d = Math.hypot(x - cx, y - cy); d <= r && d > r - w && this.px(x, y, c, a); } }
  line(x0, y0, x1, y1, c, a = 1) {
    x0 = Math.round(x0), y0 = Math.round(y0), x1 = Math.round(x1), y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (let i = 0; i < 400; i++) { this.px(x0, y0, c, a); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; e2 >= dy && ((e += dy), (x0 += sx)); e2 <= dx && ((e += dx), (y0 += sy)); }
  }
  tri(ax, ay, bx, by, cx, cy, c, a = 1) {
    const x0 = Math.floor(Math.min(ax, bx, cx)), x1 = Math.ceil(Math.max(ax, bx, cx)), y0 = Math.floor(Math.min(ay, by, cy)), y1 = Math.ceil(Math.max(ay, by, cy));
    const s = (px, py, qx, qy, rx, ry) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5, Y = y + 0.5, d1 = s(X, Y, ax, ay, bx, by), d2 = s(X, Y, bx, by, cx, cy), d3 = s(X, Y, cx, cy, ax, ay);
      !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) && this.px(x, y, c, a);
    }
  }
  ell(cx, cy, rx, ry, c, a = 1) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && this.px(x, y, c, a); }
  // 외곽선: 칠한 칸 옆 빈 칸에 짙은 색 (선택)
  outline(c, a = 0.85) {
    const s = this.d.slice(), W = this.w;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < W; x++) {
      if (s[y * W + x] >>> 24) continue;
      const n = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < this.h && s[Y * W + X] >>> 24 > 140;
      (n(x + 1, y) || n(x - 1, y) || n(x, y + 1) || n(x, y - 1)) && this.px(x, y, c, a);
    }
  }
}
// 씨앗 있는 난수 · 값 잡음
const hash = (a, b = 0, c = 0) => { let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const srnd = (seed) => { let s = seed | 0; return () => ((s = (s + 0x6d2b79f5) | 0), hash(s, 7)); };
function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const eo = (u) => 1 - (1 - u) * (1 - u);
// 디더 투명: (x+y)로 체크무늬 — 도트 느낌을 지키며 옅어짐
const dither = (x, y, a) => (a >= 1 ? 1 : a <= 0 ? 0 : hash(x, y, 99) < a ? 1 : 0);
// 들쭉날쭉한 번개 줄 (중간점 흔들기)
function zig(B, x0, y0, x1, y1, rough, seed, c1, c2, depth = 4) {
  let pts = [[x0, y0], [x1, y1]];
  const r = srnd(seed);
  for (let d = 0; d < depth; d++) {
    const np = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / (L || 1), ny = (bx - ax) / (L || 1), k = (r() - 0.5) * rough * L * 0.5;
      np.push([(ax + bx) / 2 + nx * k, (ay + by) / 2 + ny * k], pts[i]);
    }
    pts = np;
  }
  for (let i = 1; i < pts.length; i++) c2 != null && B.line(pts[i - 1][0], pts[i - 1][1] + 1, pts[i][0], pts[i][1] + 1, c2, 0.8);
  for (let i = 1; i < pts.length; i++) B.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c1);
  return pts;
}

// ── 터짐 (12장) — B는 (2R+12)², 가운데 (cx, cy) ──
const BURST = {
  fire(B, f, n, R, P, cx, cy) {
    const u = f / (n - 1);
    // 검은 연기 (뒤): 6장부터 위로 오르며 커짐
    if (f >= 5) {
      const r = srnd(11);
      for (let i = 0; i < 5; i++) {
        const k = (f - 5) / (n - 5), px = cx + (r() - 0.5) * R * 0.9, py = cy - R * 0.2 - k * R * (0.5 + r() * 0.4), rr = R * (0.18 + 0.2 * k) * (0.7 + r() * 0.5);
        for (let y = Math.floor(py - rr); y <= py + rr; y++) for (let x = Math.floor(px - rr); x <= px + rr; x++) {
          const d = Math.hypot(x - px, y - py) / rr;
          d <= 1 && dither(x, y, (1 - k * 0.8) * (1.15 - d)) && B.px(x, y, d < 0.5 ? SMOKE[1] : d < 0.8 ? SMOKE[2] : SMOKE[0], 1);
        }
      }
    }
    // 불꽃: 잡음으로 깎은 덩이, 위로 치우침
    if (f >= 1 && f <= 9) {
      const k = (f - 1) / 8, Rf = R * (0.5 + 0.45 * Math.sin(Math.PI * Math.min(1, k * 1.4))) * (1 - k * 0.35), lift = k * R * 0.35;
      for (let y = Math.floor(cy - R * 1.2); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const dx = (x - cx) / Rf, dy = (y - (cy - lift)) / Rf, d = Math.hypot(dx, dy * (dy < 0 ? 0.75 : 1.3));
        let v = 1 - d + (noise(x * 0.28, y * 0.28 + f * 1.3, 3) - 0.5) * 0.9 - k * 0.25;
        if (v < 0.12) continue;
        B.px(x, y, v > 0.82 && k < 0.5 ? P[0] : v > 0.62 ? P[1] : v > 0.38 ? P[2] : v > 0.22 ? P[3] : P[4]);
      }
    }
    // 고리 (0~3장)
    f <= 3 && B.ring(cx, cy, R * (0.25 + 0.75 * eo(f / 3)), f < 2 ? 2 : 1, f < 2 ? P[1] : P[3]);
    f === 0 && (B.disc(cx, cy, R * 0.22, P[1]), B.disc(cx, cy, Math.max(1, R * 0.1), P[0]));
    // 불티
    const r = srnd(5);
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.6, s = R * (0.3 + r() * 0.9) * eo(u); u > 0.15 && r() < 0.85 && B.px(cx + Math.cos(a) * s, cy + Math.sin(a) * s - u * R * 0.3, u < 0.6 ? P[1] : P[3]); }
  },
  ice(B, f, n, R, P, cx, cy) {
    const r = srnd(21), K = 7, grow = eo(Math.min(1, f / 4)), brk = f >= 7 ? (f - 7) / (n - 7) : 0;
    f <= 1 && B.ring(cx, cy, R * (0.3 + f * 0.25), 1, P[1]);
    for (let i = 0; i < K; i++) {
      const a = -Math.PI / 2 + (i - (K - 1) / 2) * 0.42 + (r() - 0.5) * 0.25 + (i % 2 ? 0 : Math.PI) * 0, L = R * (0.55 + r() * 0.45) * grow, w = 2 + r() * 1.5;
      const off = brk * R * 0.5, ox = Math.cos(a) * off, oy = Math.sin(a) * off + brk * brk * R * 0.6;
      const bx = cx + ox, by = cy + oy, tx = bx + Math.cos(a) * L * (1 - brk * 0.4), ty = by + Math.sin(a) * L * (1 - brk * 0.4), nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
      if (brk > 0.75) continue;
      B.tri(bx + nx, by + ny, bx - nx, by - ny, tx, ty, P[3]);
      B.tri(bx + nx * 0.4, by + ny * 0.4, bx - nx * 0.6, by - ny * 0.6, tx, ty, P[2]);
      B.line(bx, by, tx, ty, P[1]);
      brk === 0 && f >= 3 && B.px(tx, ty, P[0]);
      // 금 (깨지기 직전)
      f >= 6 && B.px(bx + Math.cos(a) * L * 0.5 + nx * 0.3, by + Math.sin(a) * L * 0.5 + ny * 0.3, P[4]);
    }
    // 아래로 낮은 가시 (꽃 받침)
    for (const s of [-1, 1]) { const L = R * 0.45 * grow, a = s < 0 ? Math.PI + 0.25 : -0.25; B.tri(cx, cy - 2, cx, cy + 2, cx + Math.cos(a) * L, cy + Math.sin(a) * L, P[3]); }
    B.disc(cx, cy, Math.max(1.5, R * 0.14 * (1 - brk)), P[2]);
    // 서리 가루
    for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2, s = R * (0.2 + r() * 0.8) * (0.4 + f / n); r() < 0.7 && f >= 2 && B.px(cx + Math.cos(a) * s, cy + Math.sin(a) * s + f * 0.3, (i + f) % 3 ? P[1] : P[0]); }
  },
  lightning(B, f, n, R, P, cx, cy) {
    // 십자 섬광 (0~1장) + 가지 (1~7) + 잔전류
    if (f <= 1) {
      const L = R * (f ? 1 : 0.7);
      B.line(cx - L, cy, cx + L, cy, P[2]), B.line(cx, cy - L, cx, cy + L, P[2]);
      B.line(cx - L * 0.6, cy, cx + L * 0.6, cy, P[0]), B.line(cx, cy - L * 0.6, cx, cy + L * 0.6, P[0]);
      B.disc(cx, cy, 1.5, P[0]);
    }
    if (f >= 1 && f <= 8) {
      const k = (f - 1) / 7, nb = f < 5 ? 5 : 3;
      for (let i = 0; i < nb; i++) {
        const r = srnd(f * 31 + i), a = (i / nb) * Math.PI * 2 + r() * 0.8, L = R * (0.6 + r() * 0.4) * (1 - k * 0.4);
        const pts = zig(B, cx, cy, cx + Math.cos(a) * L, cy + Math.sin(a) * L, 0.9, f * 7 + i, f < 6 ? P[1] : P[3], P[4], 3);
        f < 5 && r() < 0.6 && zig(B, ...pts[3], pts[3][0] + Math.cos(a + 0.9) * L * 0.4, pts[3][1] + Math.sin(a + 0.9) * L * 0.4, 1, f * 13 + i, P[2], null, 2);
      }
      f < 4 && B.disc(cx, cy, 1, P[0]);
    }
    const r = srnd(f * 5 + 3);
    for (let i = 0; i < 6; i++) { const a = r() * 6.28, s = R * (0.2 + r() * 0.8); f >= 2 && r() < 0.6 && B.px(cx + Math.cos(a) * s, cy + Math.sin(a) * s, i % 2 ? P[1] : P[3]); }
  },
  poison(B, f, n, R, P, cx, cy) {
    const r = srnd(41), u = f / (n - 1), gy = cy + R * 0.55;
    // 왕관 튐 (0~3)
    if (f <= 3) {
      const w = R * (0.3 + 0.3 * f), h = R * 0.3 * (1 - f / 4);
      B.ell(cx, cy + 2, w, Math.max(1, h * 0.5), P[3]);
      for (let i = -2; i <= 2; i++) B.tri(cx + i * w * 0.4 - 1.5, cy + 2, cx + i * w * 0.4 + 1.5, cy + 2, cx + i * w * 0.45, cy - h * (1.2 - Math.abs(i) * 0.25), P[2]);
    }
    // 덩이: 위로 튀었다가 떨어져 납작해짐
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.4, sp = R * (1.6 + r() * 1.4), t = u * 1.1, x = cx + Math.cos(a) * sp * t, yy = cy + Math.sin(a) * sp * t + R * 3.2 * t * t, rr = 1.2 + r() * 1.6;
      if (yy >= gy) { B.ell(x, gy, rr * 1.8, Math.max(0.8, rr * 0.45), P[3]); B.px(x - 1, gy - 1, P[2]); continue; }
      const vy = Math.sin(a) * sp + R * 6.4 * t;
      B.ell(x, yy, rr, rr * (vy > 0 ? 1.35 : 1), P[2]);
      B.px(x - 0.5, yy - rr * 0.5, P[1]);
      B.px(x, yy + rr, P[4], 0.9);
    }
    // 방울 (거품)
    for (let i = 0; i < 4; i++) { const t = (u * 2 + r()) % 1, x = cx + (r() - 0.5) * R, y = cy - t * R * 0.6; f >= 3 && B.ring(x, y, 1.6, 1, t > 0.8 ? P[0] : P[1]); }
  },
  dark(B, f, n, R, P, cx, cy) {
    const r = srnd(51);
    if (f <= 4) {
      // 빨아들임: 둘레 조각이 가운데로
      const k = f / 4;
      for (let i = 0; i < 14; i++) { const a = r() * 6.28 + k * 1.2, s = R * (1 - k) * (0.6 + r() * 0.4); B.line(cx + Math.cos(a) * s, cy + Math.sin(a) * s, cx + Math.cos(a - 0.15) * (s + 3), cy + Math.sin(a - 0.15) * (s + 3), i % 3 ? P[3] : P[2]); }
      B.disc(cx, cy, R * 0.12 + k * R * 0.18, P[4]);
      B.ring(cx, cy, R * 0.12 + k * R * 0.18 + 1, 1, P[2]);
    } else {
      // 터짐: 검은 촉수가 굽으며 뻗었다 가늘어짐
      const k = (f - 5) / (n - 5);
      for (let i = 0; i < 7; i++) {
        const a0 = (i / 7) * 6.28 + r() * 0.5, L = R * (0.6 + r() * 0.5) * eo(Math.min(1, k * 2)), bend = (r() - 0.5) * 1.6, w0 = 3.2 * (1 - k * 0.7);
        let px = cx, py = cy;
        for (let s = 0; s <= 1; s += 0.08) {
          const a = a0 + bend * s, x = cx + Math.cos(a) * L * s, y = cy + Math.sin(a) * L * s, w = Math.max(0.5, w0 * (1 - s));
          B.disc(x, y, w, s > 0.8 ? P[3] : P[4]);
          s > 0 && w > 1 && B.px(x - Math.sin(a), y + Math.cos(a) - 1, P[2]);
          px = x, py = y;
        }
        k < 0.6 && B.px(px, py, P[1]);
      }
      B.disc(cx, cy, R * 0.28 * (1 - k), P[4]);
      k < 0.3 && B.ring(cx, cy, R * (0.3 + k * 2), 1, P[2]);
    }
  },
  light(B, f, n, R, P, cx, cy) {
    // 세로 기둥: 가늘게 → 넓게 → 가늘게 사라짐, 땅에 무늬 고리
    const H = R * 2.2, top = cy + R * 0.6 - H, gy = cy + R * 0.6;
    const w0 = f <= 4 ? R * 0.34 * eo(f / 4) + 1 : R * 0.34 * (1 - (f - 4) / (n - 4)) + 0.5, fade = f <= 6 ? 1 : 1 - (f - 6) / (n - 6);
    for (let y = Math.floor(top); y <= gy; y++) for (let x = Math.floor(cx - w0 - 2); x <= cx + w0 + 2; x++) {
      const tt = (y - top) / H, w = w0 * (0.35 + 0.65 * Math.min(1, tt / 0.35)) * (1 + 0.25 * Math.max(0, tt - 0.8) / 0.2), d = Math.abs(x - cx) / Math.max(1, w);
      if (d > 1.1) continue;
      const a = fade * (tt < 0.4 ? (tt / 0.4) ** 1.5 : 1) * (d > 0.8 ? 0.6 : 1);
      if (!dither(x, y, a)) continue;
      B.px(x, y, d < 0.15 ? P[0] : d < 0.45 ? P[1] : d < 0.8 ? P[2] : P[3]);
    }
    // 땅 무늬 고리 (납작한 타원 + 눈금)
    const rr = R * (0.5 + 0.4 * eo(Math.min(1, f / 5))), al = fade;
    for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.28, x = cx + Math.cos(a) * rr, y = gy + Math.sin(a) * rr * 0.3; dither(Math.round(x), Math.round(y), al) && B.px(x, y, i % 5 ? P[3] : P[1]); }
    // 오르는 빛 알갱이
    const r = srnd(61);
    for (let i = 0; i < 8; i++) { const x = cx + (r() - 0.5) * R * 1.4, y = gy - ((f / n + r()) % 1) * H; f >= 2 && r() < 0.8 && B.px(x, y, i % 3 ? P[2] : P[1]); }
  },
  earth(B, f, n, R, P, cx, cy) {
    const gy = cy + R * 0.6, r = srnd(71), rise = eo(Math.min(1, f / 3)), crum = f >= 8 ? (f - 8) / (n - 8) : 0;
    // 먼지 (발밑)
    if (f <= 6) for (let i = 0; i < 6; i++) { const x = cx + (r() - 0.5) * R * 2, rr = R * 0.15 * (1 + f * 0.25), y = gy - rr * 0.6; for (let yy = Math.floor(y - rr); yy <= y + rr; yy++) for (let xx = Math.floor(x - rr); xx <= x + rr; xx++) Math.hypot(xx - x, yy - y) <= rr && dither(xx, yy, 0.6 - f * 0.08) && B.px(xx, yy, P[1]); }
    // 돌기둥 셋 (가운데가 높음)
    for (const [dx, hk, wk] of [[-0.55, 0.55, 0.22], [0, 1, 0.3], [0.5, 0.7, 0.24]]) {
      const H = R * 1.3 * hk * rise * (1 - crum * 0.6), w = R * wk, bx = cx + dx * R;
      if (crum > 0.85) continue;
      const tip = gy - H, lean = dx * R * 0.15;
      B.tri(bx - w, gy, bx + w, gy, bx + lean, tip, P[4]);
      B.tri(bx - w + 1, gy, bx + w - 1, gy, bx + lean, tip + 1, P[2]);
      B.tri(bx - w + 1, gy, bx - 0.5, gy, bx + lean, tip + 1, P[1]); // 왼쪽 밝음
      B.tri(bx + w * 0.4, gy, bx + w - 1, gy, bx + lean, tip + 2, P[3]);
      // 금
      H > 6 && B.line(bx + 1, gy - H * 0.3, bx - 1, gy - H * 0.55, P[4]);
    }
    // 무너진 돌 조각
    if (crum > 0) for (let i = 0; i < 8; i++) { const x = cx + (r() - 0.5) * R * 1.4 + (r() - 0.5) * crum * R, y = gy - R * (0.4 + r() * 0.6) + crum * crum * R * 1.2; B.disc(Math.min(x, B.w - 2), Math.min(y, gy - 1), 1 + r() * 1.2, i % 2 ? P[2] : P[3]); }
    // 땅 금
    B.line(cx - R * rise, gy, cx + R * rise, gy, P[4]);
  },
  wind(B, f, n, R, P, cx, cy) {
    // 소용돌이: 반지름이 다른 호 셋이 돌며 조여든다
    const k = f / (n - 1);
    for (let j = 0; j < 4; j++) {
      const rr = R * (1 - k * 0.45) * (0.45 + j * 0.2), a0 = f * 0.55 * (j % 2 ? -1 : 1) + j * 1.7, span = 2.2 - k * 0.8, al = 1 - k * 0.7;
      for (let s = 0; s <= 1; s += 0.03) {
        const a = a0 + span * s, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.55 - j * 1.5;
        dither(Math.round(x), Math.round(y), al) && B.px(x, y, s > 0.75 ? P[1] : s > 0.3 ? P[2] : P[3]);
      }
    }
    // 잎 · 먼지가 따라 돈다
    const r = srnd(81);
    for (let i = 0; i < 6; i++) { const a = r() * 6.28 + f * 0.6, rr = R * (0.4 + r() * 0.6) * (1 - k * 0.4), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.55; B.px(x, y, 0x5a8a3a), B.px(x + 1, y, 0x7aa84a); }
  },
  arcane(B, f, n, R, P, cx, cy) {
    const k = f / (n - 1), rr = R * (0.3 + 0.7 * eo(k)), al = 1 - k * 0.8, rot = k * 0.9;
    // 마름모 고리 (도는 사각) + 안쪽 반대로 도는 사각 + 꼭짓점 알갱이
    for (const [r0, ro, c] of [[rr, rot, P[2]], [rr * 0.6, -rot * 1.5, P[1]]]) {
      const pts = [0, 1, 2, 3].map((i) => [cx + Math.cos(ro + (i * Math.PI) / 2) * r0, cy + Math.sin(ro + (i * Math.PI) / 2) * r0]);
      for (let i = 0; i < 4; i++) { const [a, b] = pts[i], [c2, d] = pts[(i + 1) % 4]; for (let s = 0; s <= 1; s += 1 / Math.max(4, r0 * 1.5)) dither(Math.round(a + (c2 - a) * s), Math.round(b + (d - b) * s), al) && B.px(a + (c2 - a) * s, b + (d - b) * s, c); }
      f < n - 2 && pts.forEach(([x, y]) => B.px(x, y, P[0]));
    }
    f <= 2 && B.disc(cx, cy, R * 0.18 * (1 - f / 3), P[1]);
    const r = srnd(91);
    for (let i = 0; i < 6; i++) { const a = r() * 6.28, s = rr * (0.4 + r() * 0.9); r() < al && B.px(cx + Math.cos(a) * s, cy + Math.sin(a) * s, P[3]); }
  },
  phys(B, f, n, R, P, cx, cy) {
    // 짙은 방울 튐 (작게)
    const r = srnd(101), u = f / (n - 1);
    for (let i = 0; i < 8; i++) { const a = (r() - 0.5) * 2.2 - Math.PI / 2 + (r() < 0.5 ? 0.6 : -0.6), sp = R * (1 + r()), x = cx + Math.cos(a) * sp * u, y = cy + Math.sin(a) * sp * u + R * 2 * u * u; u < 0.9 && B.disc(x, y, 0.8 + r() * 0.7, i % 3 ? P[3] : P[2]); }
    f <= 1 && B.line(cx - R * 0.4, cy - R * 0.2, cx + R * 0.4, cy + R * 0.2, P[1]);
  },
};

// ── 장판 (8장, 반복) — B는 (W)×(H), 바닥 줄 gy ──
const FIELD = {
  fire(B, f, n, W, H, P) {
    const gy = H - 2;
    for (let x = 0; x < W; x++) {
      const edge = Math.min(1, Math.min(x, W - 1 - x) / (W * 0.15)), h = (H - 4) * edge * (0.35 + 0.65 * noise(x * 0.22, f * 0.9, 5)) * (0.6 + 0.4 * noise(x * 0.07, 3, 6));
      for (let y = 0; y < h; y++) { const t = y / Math.max(1, h); B.px(x, gy - y, t > 0.85 ? P[3] : t > 0.55 ? P[2] : t > 0.2 ? P[1] : x % 7 === f % 7 ? P[0] : P[1]); }
      B.px(x, gy + 1, P[4]);
    }
  },
  ice(B, f, n, W, H, P) {
    const gy = H - 3;
    for (let x = 1; x < W - 1; x++) { B.px(x, gy - 1, P[2]), B.px(x, gy, P[3]), B.px(x, gy + 1, P[4]); x % 3 === 0 && B.px(x, gy - 2, P[1]); }
    const r = srnd(23);
    for (let i = 0; i < 4; i++) { const x = r() * W; B.line(x, gy - 1, x + (r() - 0.5) * 6, gy + 1, P[4]); }
    // 지나가는 반짝임
    const gx = ((f / n) * (W + 10)) - 5;
    for (let d = -1; d <= 1; d++) B.px(gx + d, gy - 1, P[0]);
    B.px(gx, gy - 2, P[1]);
    // 얼음 송곳 몇 개
    for (let i = 0; i < 3; i++) { const x = W * (0.2 + i * 0.3) + r() * 4; B.tri(x - 1.5, gy - 1, x + 1.5, gy - 1, x, gy - 4 - r() * 3, P[2]); B.px(x, gy - 3, P[1]); }
  },
  lightning(B, f, n, W, H, P) {
    const gy = H - 2, r = srnd(f * 17 + 1);
    for (let x = 0; x < W; x += 2) r() < 0.4 && B.px(x, gy, P[4]);
    for (let i = 0; i < 3; i++) { const x0 = r() * W, x1 = x0 + (r() - 0.3) * W * 0.4, ym = gy - 2 - r() * (H - 5); zig(B, x0, gy, (x0 + x1) / 2, ym, 1.2, f * 9 + i, P[1], P[4], 2); zig(B, (x0 + x1) / 2, ym, x1, gy, 1.2, f * 11 + i, P[2], null, 2); }
  },
  poison(B, f, n, W, H, P) {
    const gy = H - 3;
    B.ell(W / 2, gy, W / 2 - 1, 2.2, P[4]), B.ell(W / 2, gy - 0.5, W / 2 - 2, 1.6, P[3]), B.ell(W / 2 - W * 0.1, gy - 1, W * 0.25, 0.8, P[2]);
    const r = srnd(43);
    for (let i = 0; i < 6; i++) {
      const x = W * (0.12 + r() * 0.76), ph = (f / n + r()) % 1, y = gy - 1 - ph * (H - 5);
      ph < 0.75 ? B.ring(x, y, 1 + ph * 1.2, 1, ph > 0.5 ? P[1] : P[2]) : (B.px(x - 1, y, P[0]), B.px(x + 1, y, P[0]));
    }
  },
  dark(B, f, n, W, H, P) {
    const gy = H - 2;
    B.ell(W / 2, gy, W / 2 - 1, 2, P[4]);
    // 손: 손가락 셋이 오르내림
    const r = srnd(53);
    for (let i = 0; i < 3; i++) {
      const x = W * (0.2 + i * 0.3) + (r() - 0.5) * 4, ph = Math.sin(((f / n) + i / 3) * Math.PI * 2) * 0.5 + 0.5, h = (H - 6) * (0.3 + 0.7 * ph);
      for (let y = 0; y < h; y++) { const w = 1.6 * (1 - y / h) + 0.6; B.line(x - w, gy - y, x + w, gy - y, y > h - 2 ? P[3] : P[4]); }
      for (const dx of [-2, 0, 2]) B.line(x + dx * 0.8, gy - h, x + dx * 1.2, gy - h - 2 - (dx ? 0 : 1), P[3]);
      B.px(x, gy - h - 3, P[2]);
    }
  },
  light(B, f, n, W, H, P) {
    const cx = W / 2, gy = H - 4, rx = W / 2 - 2, ry = 3;
    for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.28; B.px(cx + Math.cos(a) * rx, gy + Math.sin(a) * ry, P[3]); }
    for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.28; B.px(cx + Math.cos(a) * rx * 0.7, gy + Math.sin(a) * ry * 0.7, P[2]); }
    // 눈금이 돈다
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28 + (f / n) * (6.28 / 8); B.px(cx + Math.cos(a) * rx * 0.85, gy + Math.sin(a) * ry * 0.85, P[1]); Math.sin(a) > 0 && B.px(cx + Math.cos(a) * rx * 0.85, gy + Math.sin(a) * ry * 0.85 - 1, P[0]); }
  },
  earth(B, f, n, W, H, P) {
    const gy = H - 2, r = srnd(73);
    for (let x = 0; x < W; x++) r() < 0.5 && B.px(x, gy, P[3]);
    for (let i = 0; i < 4; i++) { let x = W * (0.1 + i * 0.25), y = gy; for (let s = 0; s < 5; s++) { const nx = x + 2 + r() * 2, ny = gy + (r() < 0.5 ? 0 : -1); B.line(x, y, nx, ny, P[4]); (x = nx), (y = ny); } }
    for (let i = 0; i < 5; i++) { const ph = (f / n + r()) % 1, x = r() * W, y = gy - 1 - ph * (H - 4); B.px(x, y, ph < 0.5 ? P[1] : P[2]); }
    for (let i = 0; i < 3; i++) { const x = W * (0.25 + i * 0.25) + r() * 3; B.disc(x, gy - 1, 1.2, P[2]), B.px(x - 1, gy - 2, P[1]); }
  },
  wind(B, f, n, W, H, P) {
    const cx = W / 2, gy = H - 4, rx = W / 2 - 2, ry = H / 2 - 3;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.28 + (f / n) * 6.28, x = cx + Math.cos(a) * rx * (0.6 + (i % 3) * 0.2), y = gy - ry + Math.sin(a) * ry * 0.5 - (i % 3);
      i % 3 ? (B.px(x, y, 0x5a8a3a), B.px(x + 1, y, 0x7aa84a)) : B.line(x - 2, y, x + 1, y - 1, P[1]);
    }
    for (let s = 0; s <= 1; s += 0.04) { const a = (f / n) * 6.28 + s * 2.4; B.px(cx + Math.cos(a) * rx, gy - ry + Math.sin(a) * ry * 0.5, s > 0.6 ? P[1] : P[3]); }
  },
  arcane(B, f, n, W, H, P) {
    const cx = W / 2, gy = H - 4, rx = W / 2 - 2, ry = 3;
    for (let i = 0; i < 56; i++) { const a = (i / 56) * 6.28; B.px(cx + Math.cos(a) * rx, gy + Math.sin(a) * ry, P[3]); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 - (f / n) * (6.28 / 6), x = cx + Math.cos(a) * rx * 0.75, y = gy + Math.sin(a) * ry * 0.75; B.px(x, y, P[1]), B.px(x, y - 1, P[2]), B.px(x + 1, y - 1, P[3]); }
    const k = Math.sin((f / n) * 6.28) * 0.5 + 0.5;
    B.line(cx - rx * 0.4, gy, cx + rx * 0.4, gy, k > 0.5 ? P[2] : P[3]);
  },
  phys(B, f, n, W, H, P) {
    const gy = H - 2;
    B.ell(W / 2, gy, W / 3, 1.2, P[4]), B.ell(W / 2 - 2, gy - 0.5, W / 5, 0.7, P[3]);
  },
};

// ── 발사체 (6장, 반복, 오른쪽을 봄) — B는 L×Hh, 머리 (hx, cy) ──
const PROJ = {
  fire(B, f, n, L, Hh, P) {
    const cy = Hh / 2, hx = L - Hh / 2 - 1;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < L; x++) {
      const dx = (hx - x) / (L * 0.8), dy = (y - cy) / (Hh / 2), tail = Math.max(0, dx);
      const w = 1 - tail * 0.9;
      let v = 1 - Math.hypot(Math.max(0, -dx) * 3, dy / Math.max(0.15, w)) + (noise(x * 0.4 + f * 1.7, y * 0.4, 9) - 0.5) * 0.7 * tail * 2;
      if (v < 0.15 || dx > 1) continue;
      B.px(x, y, v > 0.8 && dx < 0.15 ? P[0] : v > 0.6 ? P[1] : v > 0.35 ? P[2] : v > 0.22 ? P[3] : P[4]);
    }
  },
  ice(B, f, n, L, Hh, P) {
    const cy = Hh / 2;
    B.tri(0, cy, L * 0.55, cy - Hh * 0.3, L * 0.55, cy + Hh * 0.3, P[3]);
    B.tri(L * 0.45, cy - Hh * 0.38, L - 1, cy, L * 0.45, cy + Hh * 0.38, P[3]);
    B.tri(L * 0.48, cy - Hh * 0.22, L - 2, cy, L * 0.48, cy + Hh * 0.1, P[2]);
    B.line(2, cy, L - 2, cy - 0.4, P[1]);
    B.px(L - 1, cy, P[0]);
    const gx = ((f / n) * L * 0.8) + L * 0.1;
    B.px(gx, cy - 1, P[0]);
    for (let i = 0; i < 3; i++) B.px(hash(f, i) * L * 0.4, cy + (hash(i, f) - 0.5) * Hh * 0.8, P[1]);
  },
  lightning(B, f, n, L, Hh, P) {
    const cy = Hh / 2;
    zig(B, 0, cy, L - 1, cy, 1.1, f * 19 + 2, P[1], P[4], 3);
    zig(B, L * 0.3, cy, L - 1, cy, 0.8, f * 23 + 5, P[2], null, 2);
    B.disc(L - 2, cy, 1.2, P[0]);
  },
  poison(B, f, n, L, Hh, P) {
    const cy = Hh / 2, hx = L - Hh / 2 - 1, r = Hh / 2 - 1;
    B.disc(hx, cy, r, P[3]); B.disc(hx - 0.5, cy - 0.5, r - 1, P[2]); B.px(hx - r * 0.4, cy - r * 0.5, P[1]); B.px(hx - r * 0.4 + 1, cy - r * 0.5, P[0]);
    // 거품이 표면에서 부푼다
    const a = (f / n) * 6.28, bx = hx + Math.cos(a) * r, by = cy + Math.sin(a) * r;
    B.ring(bx, by, 1.4, 1, P[1]);
    // 떨어지는 방울 꼬리
    for (let i = 0; i < 3; i++) { const t = (f / n + i / 3) % 1; B.px(hx - r - 2 - t * L * 0.4, cy + t * 3 + i, P[2]); }
  },
  dark(B, f, n, L, Hh, P) {
    const cx = L - Hh / 2 - 1, cy = Hh / 2, r = Hh / 2 - 1;
    B.disc(cx, cy, r, P[4]);
    // 안으로 말리는 팔 셋
    for (let j = 0; j < 3; j++) for (let s = 0; s <= 1; s += 0.06) { const a = (f / n) * 6.28 + j * 2.09 + s * 3, rr = r * (1.25 - s); B.px(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, s < 0.3 ? P[2] : P[3]); }
    B.px(cx, cy, P[1]);
    // 검은 실 꼬리
    for (let i = 0; i < 2; i++) for (let x = 0; x < cx - r; x++) { const y = cy + Math.sin(x * 0.5 + f + i * 2) * (1 + x * 0.1) * 0.8; hash(x, i, f) < 0.7 && B.px(x, y, P[3 + (x % 2)]); }
  },
  light(B, f, n, L, Hh, P) {
    const cy = Hh / 2;
    B.line(0, cy, L - 4, cy, P[2]); B.line(L * 0.3, cy, L - 3, cy, P[1]);
    B.tri(L - 6, cy - 2, L - 1, cy, L - 6, cy + 2, P[1]); B.px(L - 2, cy, P[0]);
    for (let i = 0; i < 3; i++) { const t = (f / n + i / 3) % 1; B.px(L * 0.6 * (1 - t), cy + (i - 1) * 2, P[3]); }
  },
  earth(B, f, n, L, Hh, P) {
    const cx = L / 2, cy = Hh / 2, r = Math.min(L, Hh) / 2 - 1, rot = (f / n) * 6.28;
    const pts = Array.from({ length: 7 }, (_, i) => { const a = rot + (i / 7) * 6.28, rr = r * (0.8 + hash(i, 3) * 0.25); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; });
    for (let i = 0; i < 7; i++) B.tri(cx, cy, ...pts[i], ...pts[(i + 1) % 7], P[2]);
    for (let i = 0; i < 7; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % 7]; B.line(a, b, c, d, (a + c) / 2 < cx && (b + d) / 2 < cy ? P[1] : P[4]); }
    B.line(cx + Math.cos(rot) * r * 0.5, cy + Math.sin(rot) * r * 0.5, cx - Math.cos(rot + 0.5) * r * 0.3, cy - Math.sin(rot + 0.5) * r * 0.3, P[3]);
  },
  wind(B, f, n, L, Hh, P) {
    // 앞으로 부푼 초승달 + 뒤로 휘는 줄
    const cy = Hh / 2, cx = L * 0.45, R = Hh / 2 - 1;
    for (let a = -1.25; a <= 1.25; a += 0.04) { const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, th = 2.2 * Math.cos(a); for (let k = 0; k < th; k += 0.7) B.px(x - k, y, k < 0.8 ? P[1] : P[2]); }
    for (let i = 0; i < 3; i++) for (let s = 0; s < 1; s += 0.08) { const x = cx - 3 - s * L * 0.45, y = cy + (i - 1) * R * 0.6 + Math.sin(s * 4 + f + i) * 1; hash(i, f, Math.round(s * 10)) < 0.75 && B.px(x, y, P[3]); }
  },
  arcane(B, f, n, L, Hh, P) {
    const cx = L - Hh / 2 - 1, cy = Hh / 2, r = Hh / 2 - 2;
    B.disc(cx, cy, r, P[3]); B.disc(cx, cy, r - 1, P[2]); B.px(cx - 1, cy - 1, P[0]);
    for (let i = 0; i < 3; i++) { const a = (f / n) * 6.28 + i * 2.09; B.px(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2), P[1]); }
    for (let x = 0; x < cx - r - 1; x += 2) B.px(x, cy + ((x + f) % 3) - 1, P[3]);
  },
  phys(B, f, n, L, Hh, P) {
    const cy = Hh / 2;
    B.line(0, cy, L - 2, cy, P[3]); B.px(L - 1, cy, P[1]);
  },
};

// ── 굽기: 장들을 한 띠 캔버스로 → Phaser 스프라이트 시트 + 애니메이션 ──
const SPEC = {
  burst: (s) => { const R = RS[s]; return { w: 2 * R + 12, h: 2 * R + 12, n: 12, fps: 20, loop: 0 }; },
  field: (s) => { const W = [28, 48, 76][s]; return { w: W, h: [10, 14, 18][s], n: 8, fps: 10, loop: -1 }; },
  proj: (s) => ({ w: [14, 20, 28][s], h: [7, 9, 13][s], n: 6, fps: 14, loop: -1 }),
};
export const keyOf = (el, part, size) => `pfx_${el}_${part}_${size}`;
export function frames(el, part, size, pal) {
  const S = SPEC[part](size), P = pal ?? PAL5[el] ?? PAL5.phys, out = [];
  for (let f = 0; f < S.n; f++) {
    const B = new Buf(S.w, S.h);
    if (part === "burst") BURST[el](B, f, S.n, RS[size], P, S.w / 2, S.h / 2);
    else if (part === "field") FIELD[el](B, f, S.n, S.w, S.h, P);
    else PROJ[el](B, f, S.n, S.w, S.h, P);
    out.push(B);
  }
  return { S, out };
}
// pal · tag: 다른 색 5단계로 같은 그림을 굽는다 (② 2-9 몬스터 구슬 = 구역 색). 키에 tag가 붙는다
export function ensure(sc, el, part, size = 1, pal, tag) {
  el = PAL5[el] ? el : "phys";
  // 구운 pixelfx 그림이 왔으면 그것을 (키 = "묶음.이름", 색이 다르면 다시 칠한 벌). 아직이면 아래의 예전 그림
  if (FXP.need(sc, el)) return pal ? FXP.tinted(sc, `${el}.${part}${size}`, pal[2]) : `${el}.${part}${size}`;
  const key = keyOf(el, part, size) + (tag ? `_${tag}` : "");
  if (sc.textures.exists(key)) return key;
  const { S, out } = frames(el, part, size, pal);
  const c = document.createElement("canvas");
  c.width = S.w * S.n, c.height = S.h;
  const g = c.getContext("2d"), img = g.createImageData(c.width, c.height), v = new Uint32Array(img.data.buffer);
  out.forEach((B, f) => { for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) v[y * c.width + f * S.w + x] = B.d[y * S.w + x]; });
  g.putImageData(img, 0, 0);
  sc.textures.addSpriteSheet(key, c, { frameWidth: S.w, frameHeight: S.h });
  sc.anims.exists(key) || sc.anims.create({ key, frames: sc.anims.generateFrameNumbers(key, { start: 0, end: S.n - 1 }), frameRate: S.fps, repeat: S.loop });
  return key;
}
// 재생: 터짐은 한 번, 장판 · 발사체는 o.dur 초 동안 반복 후 옅어짐. o = { depth, flip, rot, dur, alpha, follow }
// 그림 키로 스프라이트 만들기 (구운 그림은 큰 그림 한 장 속의 장이라 texture 이름이 다르다)
export const sprite = (sc, key, x, y) => (FXP.has(key) ? sc.add.sprite(x, y, FXP.texOf(key), `${key}.0`) : sc.add.sprite(x, y, key, 0));
export function play(sc, el, part, size, x, y, o = {}) {
  if (part === "burst" && FXP.need(sc, PAL5[el] ? el : "phys")) return FXP.play(sc, PAL5[el] ? el : "phys", `burst${size}`, x, y, o);
  size = Math.min(2, size);
  const key = ensure(sc, el, part, size);
  const sp = sprite(sc, key, x, y).setDepth(o.depth ?? (part === "field" ? 9.8 : 29)).setFlipX(!!o.flip).setRotation(o.rot ?? 0).setAlpha(o.alpha ?? 1);
  part === "field" && sp.setOrigin(0.5, 1);
  sp.play(key);
  FXT.CUR.g && sc.__fxt && part !== "burst" && FXP.has(key) && FXT.dress(sc, FXP.play, sp, part, x, y, sp.width * (part === "field" ? 0.45 : 0.3), FXP.colOf(el), o);
  if (part === "burst") sp.once("animationcomplete", () => sp.destroy());
  else sc.time.delayedCall((o.dur ?? 2) * 1000, () => sp.active && sc.tweens.add({ targets: sp, alpha: 0, duration: 250, onComplete: () => sp.destroy() }));
  return sp;
}
// 검사: 밝은 중심(가장 밝음 색) 넓이 비율 — 계획 기준 15% 이하
export function coreShare(el, part, size) {
  const { out } = frames(el, part, size), core = PAL5[el][0], C = ((core & 255) << 16) | (core & 0xff00) | ((core >> 16) & 255);
  let n = 0, k = 0;
  for (const B of out) for (const v of B.d) if (v >>> 24) (n++, (v & 0xffffff) === C && k++);
  return n ? k / n : 0;
}

// ── 섞인 속성 전용 터짐 28종 (품질 계획 ② 2-7) ──
//   두 속성의 터짐을 그대로 겹치지 않고: 섞인 색(5단계)으로 그린 주 속성 터짐 + 2장 늦게 작게 터지는 둘째 속성 + 그 조합만의 덧그림 하나
//   덧그림 8가지: 김(오르는 뭉게) · 호(짧은 전류 고리) · 덩이(포물선으로 떨어지는 무거운 방울) · 결정(바깥으로 튀는 모난 조각)
//                 빛살(세로 · 방사) · 소용돌이(세 갈래 나선) · 촉수(안으로 말리는 검은 줄) · 반짝(네 갈래 별)
const ACC = {
  steam(B, f, n, R, P, cx, cy, seed) {
    if (f < 2) return;
    const r = srnd(seed), k = (f - 2) / (n - 2);
    for (let i = 0; i < 6; i++) {
      const px = cx + (r() - 0.5) * R * 1.4, py = cy - k * R * (0.6 + r() * 0.6), rr = R * (0.12 + 0.18 * k) * (0.7 + r() * 0.6);
      for (let y = Math.floor(py - rr); y <= py + rr; y++) for (let x = Math.floor(px - rr); x <= px + rr; x++) {
        const d = Math.hypot(x - px, y - py) / rr;
        d <= 1 && dither(x, y, (1 - k * 0.85) * (1.2 - d)) && B.px(x, y, d < 0.5 ? P[1] : P[2]);
      }
    }
  },
  arcs(B, f, n, R, P, cx, cy, seed) {
    if (f > n - 3) return;
    const r = srnd(seed + f * 7);
    for (let i = 0; i < 3; i++) {
      const a = r() * Math.PI * 2, d0 = R * (0.4 + r() * 0.4), d1 = d0 + R * 0.35;
      zig(B, cx + Math.cos(a) * d0, cy + Math.sin(a) * d0, cx + Math.cos(a + 0.5) * d1, cy + Math.sin(a + 0.5) * d1, 0.8, seed + f * 13 + i, P[0], P[2], 3);
    }
  },
  blobs(B, f, n, R, P, cx, cy, seed) {
    if (f < 1) return;
    const r = srnd(seed), t = f / (n - 1);
    for (let i = 0; i < 7; i++) {
      const vx = (r() - 0.5) * 2.2, vy = -0.8 - r() * 1.1, x = cx + vx * R * t, y = cy + (vy * t + 1.9 * t * t) * R, s = Math.max(1, R * 0.09 * (1.2 - t));
      B.disc(x, y, s, P[2]);
      B.px(x - 1, y - 1, P[1]);
    }
  },
  shards(B, f, n, R, P, cx, cy, seed) {
    const r = srnd(seed), t = eo(f / (n - 1));
    for (let i = 0; i < 8; i++) {
      const a = r() * Math.PI * 2, d = R * (0.2 + 0.9 * t) * (0.6 + r() * 0.5), L = R * 0.18 * (1 - t * 0.6), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      if (f > n - 2) continue;
      B.tri(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, x + Math.cos(a + 1.6) * L * 0.4, y + Math.sin(a + 1.6) * L * 0.4, P[1]);
      B.px(x + Math.cos(a) * L, y + Math.sin(a) * L, P[0]);
    }
  },
  rays(B, f, n, R, P, cx, cy, seed) {
    if (f > n - 4) return;
    const k = Math.sin((Math.PI * f) / (n - 3)), r = srnd(seed);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + r() * 0.2, L = R * (i % 2 ? 0.7 : 1.15) * k;
      B.line(cx + Math.cos(a) * R * 0.3, cy + Math.sin(a) * R * 0.3, cx + Math.cos(a) * L, cy + Math.sin(a) * L, i % 2 ? P[2] : P[1]);
    }
    for (let y = 0; y < R * 1.4 * k; y++) dither(cx, y, 1 - y / (R * 1.4)) && (B.px(cx, cy - y, P[0]), B.px(cx + 1, cy - y, P[1]));
  },
  swirl(B, f, n, R, P, cx, cy, seed) {
    const t = f / (n - 1);
    for (let k = 0; k < 3; k++) for (let i = 2; i < 18; i++) {
      const v = i / 18, a = k * 2.09 + v * 4 + t * 7, rr = R * v * (0.5 + t * 0.8);
      (i + f) % 2 && t < 0.9 && B.px(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.6, v > 0.6 ? P[1] : P[2]);
    }
  },
  tendrils(B, f, n, R, P, cx, cy, seed) {
    const r = srnd(seed), t = f / (n - 1);
    for (let i = 0; i < 5; i++) {
      const a0 = r() * Math.PI * 2, d0 = R * (1.1 - t * 0.7);
      let x = cx + Math.cos(a0) * d0, y = cy + Math.sin(a0) * d0;
      for (let s = 0; s < 8; s++) { const a = a0 + Math.PI + Math.sin(s * 0.8 + i) * 0.7, nx = x + Math.cos(a) * R * 0.08, ny = y + Math.sin(a) * R * 0.08; B.line(x, y, nx, ny, s < 3 ? P[4] : P[3]); (x = nx), (y = ny); }
    }
  },
  sparkle(B, f, n, R, P, cx, cy, seed) {
    const r = srnd(seed + Math.floor(f / 2));
    for (let i = 0; i < 6; i++) {
      const x = cx + (r() - 0.5) * R * 1.8, y = cy + (r() - 0.5) * R * 1.6, L = 1 + Math.floor(r() * 2);
      if (r() < 0.3) continue;
      B.line(x - L, y, x + L, y, P[1]), B.line(x, y - L, x, y + L, P[1]), B.px(x, y, P[0]);
    }
  },
};
// 조합 → [주 속성, 둘째 속성, 덧그림, 섞인 색 비율(0 = 주 속성 색 · 1 = 둘째 색)]
export const MIX = {
  steam: ["fire", "ice", "steam", 0.6], plasma: ["lightning", "fire", "arcs", 0.4], heatwave: ["fire", "wind", "swirl", 0.3], lava: ["earth", "fire", "blobs", 0.65],
  sulfur: ["fire", "poison", "steam", 0.55], solar: ["light", "fire", "rays", 0.45], hellfire: ["fire", "dark", "tendrils", 0.55], crystal: ["ice", "lightning", "shards", 0.35],
  blizzard: ["wind", "ice", "swirl", 0.6], permafrost: ["earth", "ice", "shards", 0.6], frostbite: ["ice", "poison", "blobs", 0.45], aurora: ["light", "ice", "sparkle", 0.5],
  abyssice: ["ice", "dark", "tendrils", 0.55], storm: ["wind", "lightning", "arcs", 0.5], magnet: ["earth", "lightning", "arcs", 0.45], neurotoxin: ["poison", "lightning", "arcs", 0.4],
  judgment: ["light", "lightning", "rays", 0.4], blackbolt: ["lightning", "dark", "tendrils", 0.55], sandstorm: ["wind", "earth", "swirl", 0.55], miasma: ["poison", "wind", "steam", 0.35],
  divinewind: ["wind", "light", "rays", 0.5], wraithwind: ["wind", "dark", "tendrils", 0.55], bog: ["poison", "earth", "blobs", 0.5], crystalE: ["earth", "light", "sparkle", 0.45],
  grave: ["earth", "dark", "tendrils", 0.5], transmute: ["poison", "light", "sparkle", 0.55], curse: ["dark", "poison", "tendrils", 0.4], void: ["dark", "light", "rays", 0.35],
};
FXP.mixOf(MIX);
const mixPal = (a, b, k) => a.map((c, i) => {
  const f = (s) => Math.round(((c >> s) & 255) * (1 - k) + ((b[i] >> s) & 255) * k);
  return (f(16) << 16) | (f(8) << 8) | f(0);
});
export function mixFrames(id, size) {
  const [a, b, acc, k] = MIX[id], R = RS[size], S = SPEC.burst(size), Pa = PAL5[a], Pb = PAL5[b], Pm = mixPal(Pa, Pb, k), out = [], seed = [...id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) | 0;
  for (let f = 0; f < S.n; f++) {
    const B = new Buf(S.w, S.h), cx = S.w / 2, cy = S.h / 2;
    BURST[a](B, f, S.n, R * 0.9, Pm, cx, cy);
    f >= 2 && BURST[b](B, Math.min(S.n - 1, Math.round((f - 2) * 1.2)), S.n, R * 0.55, Pb, cx + (seed % 3) - 1, cy - R * 0.15);
    ACC[acc](B, f, S.n, R, mixPal(Pm, Pb, 0.3), cx, cy, seed);
    out.push(B);
  }
  return { S, out };
}
export function ensureMix(sc, id, size = 1) {
  if (FXP.need(sc, `mx_${id}`)) return `mx_${id}.burst${size}`;
  const key = `pfx_mix_${id}_${size}`;
  if (sc.textures.exists(key)) return key;
  const { S, out } = mixFrames(id, size);
  const c = document.createElement("canvas");
  (c.width = S.w * S.n), (c.height = S.h);
  const g = c.getContext("2d"), img = g.createImageData(c.width, c.height), v = new Uint32Array(img.data.buffer);
  out.forEach((B, f) => { for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) v[y * c.width + f * S.w + x] = B.d[y * S.w + x]; });
  g.putImageData(img, 0, 0);
  sc.textures.addSpriteSheet(key, c, { frameWidth: S.w, frameHeight: S.h });
  sc.anims.exists(key) || sc.anims.create({ key, frames: sc.anims.generateFrameNumbers(key, { start: 0, end: S.n - 1 }), frameRate: S.fps, repeat: 0 });
  return key;
}
export function playMix(sc, id, size, x, y, o = {}) {
  if (!MIX[id]) return null;
  if (FXP.need(sc, `mx_${id}`)) return FXP.play(sc, `mx_${id}`, `burst${Math.min(3, size)}`, x, y, o);
  size = Math.min(2, size);
  const key = ensureMix(sc, id, size);
  const sp = sc.add.sprite(x, y, key, 0).setDepth(o.depth ?? 29);
  sp.play(key);
  sp.once("animationcomplete", () => sp.destroy());
  return sp;
}
