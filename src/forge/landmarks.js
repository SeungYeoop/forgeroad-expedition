// 구역 랜드마크 (⑥ 6-5, 2026-12-05): 구역마다 화면 1~2개 높이의 큰 구조물 하나 — 길잡이
//   놀이 띠 뒤(뒷벽 층)에 서고, 먼 배경 겹에도 작게 보인다 (scape.js)
//   그리는 법: 2D 거리 함수 도형을 겹쳐 쌓고 (뒤 → 앞), 도형마다 가장자리 둥근 입체 명암(달빛 왼쪽 위) · 같은 계열 짙은 테 · 재질 결
//   단위: 높이 100 = 그림 높이. x는 가운데 0, y는 위 0 → 아래 100 (땅)
import { H } from "./terrpal.js";

// ── 색 ──
const mix = (a, b, t) => {
  const g = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (g(16) << 16) | (g(8) << 8) | g(0);
};
// 5단 + 테: 그늘은 푸른 쪽으로
const rampOf = (c) => [mix(c, 0xf4f0ff, 0.42), mix(c, 0xe8f0ff, 0.2), c, mix(mix(c, 0x1a2040, 0.38), c, 0.15), mix(c, 0x101430, 0.62), mix(c, 0x080a18, 0.8)];
const vn = (x, y, s) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = H(i, j, s), b = H(i + 1, j, s), c = H(i, j + 1, s), e = H(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;
};

// ── 재질: 색 + 결 (픽셀 좌표 x, y → 단 차이 -1 · 0 · +1, null = 결 없음) ──
// q = 그림 크기 배율 (높이 220px 기준 1): 큰 그림은 결도 크게 (1px 점이 지글거리지 않게, 선은 1px 그대로)
const MAT = {
  stone: { c: 0x8c8678, tex: (x, y, q) => { const bh = Math.round(9 * q), bw = Math.round(15 * q), r = Math.floor(y / bh), xo = x + (r & 1) * (bw >> 1), bx = xo % bw; return y % bh === bh - 1 || bx === bw - 1 ? 2 : y % bh === 0 || bx === 0 ? -1 : H(Math.floor(xo / bw), r, 3) > 0.72 ? -1 : H(Math.floor(xo / bw), r, 4) < 0.2 ? 1 : vn(x / (5 * q), y / (5 * q), 2) > 0.78 ? 1 : 0; } },
  rock: { c: 0x7a7468, tex: (x, y, q) => { const n = vn(x / (11 * q), y / (11 * q), 5) * 0.75 + vn(x / (4 * q), y / (4 * q), 6) * 0.25; return n > 0.72 ? -1 : n < 0.34 ? 1 : 0; } },
  dark: { c: 0x4a4650, tex: (x, y, q) => (vn(x / (6 * q), y / (6 * q), 7) > 0.7 ? 1 : 0) },
  wood: { c: 0x7a5434, tex: (x, y, q) => { const p = Math.round(5 * q), g = (x + Math.round(vn(y / (14 * q), Math.floor(x / (8 * q)), 8) * 3 * q)) % p; return g === 0 ? 1 : g === 2 ? -1 : 0; } },
  plank: { c: 0x6e4c30, tex: (x, y, q) => { const ph = Math.round(6 * q); return y % ph === ph - 1 ? 2 : y % ph === 0 ? -1 : (x + Math.floor(y / ph) * 11) % Math.round(23 * q) === 0 ? 1 : 0; } },
  bark: { c: 0x5a4432, tex: (x, y, q) => { const p = 6 * q, u = x + vn(y / (20 * q), 1, 11) * 6 * q, f = ((u % p) + p) % p; return f < 1.2 * q ? 2 : f < 2.2 * q ? -1 : H(Math.floor(u / p), Math.floor(y / (8 * q)), 12) > 0.85 ? 1 : 0; } },
  leaf: { c: 0x3e6a34, tex: (x, y, q) => { const g = 7 * q, cx = Math.floor(x / g), cy = Math.floor(y / g); let best = 9, lx = 0, ly = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const px = (cx + i + H(cx + i, cy + j, 13) * 0.8) * g, py = (cy + j + H(cx + i, cy + j, 14) * 0.8) * g, d = Math.hypot(x - px, y - py) / (g * 0.72); d < best && ((best = d), (lx = x - px), (ly = y - py)); } return best > 1 ? 2 : lx + ly < -3 * q ? -1 : lx + ly > 3 * q ? 1 : 0; } },
  moss: { c: 0x4e7a3c, tex: (x, y, q) => (vn(x / (3 * q), y / (3 * q), 15) > 0.72 ? -1 : vn(x / (3 * q), y / (3 * q), 16) < 0.22 ? 1 : 0) },
  metal: { c: 0x5c6470, tex: (x, y, q) => { const g = Math.round(12 * q); return x % g === g >> 1 && y % g === g >> 1 ? -2 : vn(x / (4 * q), y / (16 * q), 17) > 0.78 ? 1 : 0; } },
  rust: { c: 0x7a4a30, tex: (x, y, q) => (vn(x / (5 * q), y / (5 * q), 18) > 0.66 ? 1 : vn(x / (3 * q), y / (3 * q), 19) > 0.8 ? -1 : 0) },
  glass: { c: 0x8ab8cc, tex: (x, y, q) => { const p = Math.round(19 * q), s = ((x + y) % p + p) % p; return s < 2 ? -2 : s < 2 + 2 * q ? -1 : 0; } },
  bone: { c: 0xcfc4a8, tex: (x, y, q) => (vn(x / (7 * q), y / (7 * q), 20) > 0.78 ? 1 : 0) },
  cloth: { c: 0x8a3a32, tex: (x, y, q) => { const f = Math.sin(x * 0.5 / q + vn(y / (12 * q), 2, 22) * 4); return f > 0.6 ? -1 : f < -0.6 ? 1 : 0; } },
  sand: { c: 0xc8a46a, tex: (x, y, q) => ((y + Math.round(vn(x / (30 * q), 3, 25) * 6 * q)) % Math.round(7 * q) === 0 ? 1 : vn(x / (4 * q), y / (4 * q), 23) > 0.8 ? -1 : 0) },
  ice: { c: 0xb4dcf0, tex: (x, y, q) => { const p = Math.round(23 * q), s = ((x - y * 2) % p + p) % p; return s < 2 ? -2 : 0; } },
  snow: { c: 0xe8f0fa, tex: (x, y, q) => (vn(x / (3 * q), y / (3 * q), 27) > 0.78 ? 1 : 0) },
  web: { c: 0xd8dce4, tex: null },
  shroom: { c: 0x8a4aa0, tex: (x, y, q) => { const g = 11 * q, cx = Math.floor(x / g), cy = Math.floor(y / g), px = (cx + 0.5) * g + (H(cx, cy, 28) - 0.5) * 4 * q, py = (cy + 0.5) * g; return Math.hypot(x - px, y - py) < 2.4 * q && H(cx, cy, 29) > 0.4 ? -3 : 0; } },
  stem: { c: 0xd8ccb4, tex: (x, y, q) => (x % Math.round(5 * q) === 0 ? 1 : 0) },
  gold: { c: 0xc89a3a, tex: (x, y, q) => (vn(x / (2 * q), y / (2 * q), 30) > 0.8 ? -2 : 0) },
  water: { c: 0x2a4a5a, tex: (x, y, q) => (y % Math.round(4 * q) === 0 && H(Math.floor(x / (8 * q)), y, 31) > 0.5 ? -2 : 0), flat: 1 },
  void: { c: 0x0c0a12, tex: null, flat: 1, noline: 1 },
  glow: { c: 0xffd890, tex: null, flat: 1, noline: 1, emit: 1 },
};
const RAMPS = {};
const rampFor = (m, tint, k) => {
  const key = m + ":" + tint + ":" + k;
  return (RAMPS[key] ??= rampOf(tint != null ? mix(MAT[m].c, tint, k) : MAT[m].c));
};

// ── 도형 (단위 공간 거리, 안쪽 음수) ──
const len = (x, y) => Math.sqrt(x * x + y * y);
export const G = {
  circ: (cx, cy, r) => (x, y) => len(x - cx, y - cy) - r,
  ell: (cx, cy, rx, ry) => (x, y) => { const k = len((x - cx) / rx, (y - cy) / ry); return (k - 1) * Math.min(rx, ry); },
  box: (cx, cy, hw, hh, r = 0) => (x, y) => { const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r; return len(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; },
  seg: (ax, ay, bx, by, r0, r1 = r0) => (x, y) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, h = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy))); return len(px - dx * h, py - dy * h) - (r0 + (r1 - r0) * h); },
  // 볼록·오목 다각형 (점 [[x,y],…])
  poly: (P) => (x, y) => {
    let d = Infinity, s = 1;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, ay] = P[j], [bx, by] = P[i], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, h = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, len(wx - ex * h, wy - ey * h));
      const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * d;
  },
  // 고리 (속 빈 원)
  ring: (cx, cy, r, w) => (x, y) => Math.abs(len(x - cx, y - cy) - r) - w,
  // 돌려 쓰기 (중심 cx, cy 둘레 a 라디안)
  rot: (f, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y) => { const dx = x - cx, dy = y - cy; return f(cx + dx * c + dy * s, cy - dx * s + dy * c); }; },
  sub: (f, g) => (x, y) => Math.max(f(x, y), -g(x, y)),
  uni: (...F) => (x, y) => { let d = Infinity; for (const f of F) d = Math.min(d, f(x, y)); return d; },
  isect: (f, g) => (x, y) => Math.max(f(x, y), g(x, y)),
  // 거친 가장자리 (단위 a만큼, 결 크기 s)
  rough: (f, a, s = 4, sd = 1) => (x, y) => f(x, y) + (vn(x / s, y / s, 40 + sd) - 0.5) * 2 * a,
};

// ── 그리기 ──
//   shapes: [{ f, m, bev(단위, 기본 3), tint, k }] 앞의 것이 뒤. glows: [{ x, y, r, c }] (빛 번짐 정보, 그림엔 안 들어감)
export function sculpt(Hp, wU, shapes, o = {}) {
  // 땅 아래로 30% 더 그린다 (지형이 덮는다 — 밑동이 잘린 납작한 바닥이 보이지 않게). ay = 땅선
  const k = Hp / 100, TQ = Math.max(1, Hp / 220), W = Math.ceil(wU * k) + 4, Hh = Math.ceil(Hp * 1.3) + 2;
  const top = new Int16Array(W * Hh).fill(-1), dd = new Float32Array(W * Hh);
  const U = (px) => (px - W / 2) / k, V = (py) => py / k;
  for (let py = 0; py < Hh; py++)
    for (let px = 0; px < W; px++) {
      const x = U(px + 0.5), y = V(py + 0.5);
      for (let i = shapes.length - 1; i >= 0; i--) {
        const d = shapes[i].f(x, y);
        if (d < 0) {
          top[py * W + px] = i;
          dd[py * W + px] = -d * k;
          break;
        }
      }
    }
  const data = new Uint8ClampedArray(W * Hh * 4), lx = -0.6, ly = -0.8, e = 0.6 / k;
  for (let py = 0; py < Hh; py++)
    for (let px = 0; px < W; px++) {
      const i = top[py * W + px];
      if (i < 0) continue;
      const S = shapes[i], M = MAT[S.m], R = rampFor(S.m, S.tint ?? o.tint, S.k ?? o.tk ?? 0.18), din = dd[py * W + px];
      let c;
      // 테: 공기와 닿으면 가장 짙게, 다른 도형과 닿으면 한 단 짙게
      const nb = [px > 0 ? top[py * W + px - 1] : -1, px < W - 1 ? top[py * W + px + 1] : -1, py > 0 ? top[(py - 1) * W + px] : -1, py < Hh - 1 ? top[(py + 1) * W + px] : -1];
      if (!M.noline && nb.includes(-1)) c = R[5];
      else if (!M.noline && nb.some((q) => q >= 0 && q < i)) c = R[4];
      else if (M.emit) {
        c = mix(M.c, 0xffffff, Math.min(0.7, din / (6 * k)));
      } else {
        let L = 2 + (M.tex ? (M.tex(px, py, TQ) ?? 0) : 0);
        if (!M.flat) {
          const x = U(px + 0.5), y = V(py + 0.5), f = S.f, gx = f(x + e, y) - f(x - e, y), gy = f(x, y + e) - f(x, y - e), gl = len(gx, gy) || 1;
          const dot = (gx / gl) * lx + (gy / gl) * ly, bev = (S.bev ?? 3) * k * 1.6, t = Math.max(0, 1 - din / bev) ** 0.8;
          if (t > 0) L += dot > 0.25 ? -Math.round(2 * t * dot + 0.3) : dot < -0.2 ? Math.round(2 * t * -dot + 0.3) : 0;
          // 아래로 갈수록 땅 그늘
          // 아래로 갈수록 땅 그늘 (부드러운 경계)
          py > Hp * (0.84 + (vn(px / (9 * TQ), 3, 33) - 0.5) * 0.08) && L++;
        }
        c = R[Math.max(0, Math.min(4, L))];
      }
      const o4 = (py * W + px) * 4;
      (data[o4] = (c >> 16) & 255), (data[o4 + 1] = (c >> 8) & 255), (data[o4 + 2] = c & 255), (data[o4 + 3] = 255);
    }
  return { w: W, h: Hh, ay: Math.round(Hp), data, glows: (o.glows ?? []).map((g) => ({ x: W / 2 + g.x * k, y: g.y * k, r: g.r * k, c: g.c })) };
}

// ── 24구역 ──
const { circ, ell, box, seg, poly, ring, rot, sub, uni, rough } = G;
const S = (f, m, o = {}) => ({ f, m, ...o });
// 사슬: (ax,ay)→(bx,by) 고리 n개
const chain = (ax, ay, bx, by, r = 1.1) => {
  const out = [], n = Math.max(2, Math.round(len(bx - ax, by - ay) / (r * 2.6)));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
    out.push(S(i & 1 ? seg(x, y - r * 0.9, x, y + r * 0.9, r * 0.45) : ring(x, y, r, r * 0.32), "metal", { bev: 0.6 }));
  }
  return out;
};
// 잎 뭉치 덩어리: 가운데 (cx,cy), 크기 r, 뭉치 n개
const canopy = (cx, cy, rx, ry, n, sd, m = "leaf") => {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = H(i, sd, 50) * 6.283, d = Math.sqrt(H(i, sd, 51)), x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, r = (rx + ry) * (0.16 + H(i, sd, 52) * 0.12);
    out.push(S(rough(circ(x, y, r), r * 0.12, 3, i), m, { bev: r * 0.8 }));
  }
  // 아래(앞) 뭉치가 위를 덮게
  return out.sort((a, b) => 0);
};
// 바위 둔덕
const mound = (w, h, m = "rock", sd = 1) => S(rough(ell(0, 100, w, h), 2.5, 7, sd), m, { bev: 6 });

const D = {
  // 그래스메어: 언덕 위 기운 거석
  g1_0: { w: 110, hp: 0.95, sh: () => [
    mound(44, 12, "rock", 1), S(rough(ell(0, 101, 40, 8), 1.5, 5, 2), "moss", { bev: 3 }),
    S(rough(rot(box(-22, 82, 8, 9, 3), -22, 90, 0.3), 1.2, 4, 3), "rock"),
    S(rough(rot(box(4, 52, 11, 40, 4), 4, 92, 0.2), 1.8, 6, 4), "rock", { bev: 5 }),
    S(rough(rot(ell(4, 18, 9, 5), 4, 92, 0.2), 1, 3, 5), "moss", { bev: 2 }),
    S(rough(rot(box(24, 84, 6, 8, 3), 24, 92, -0.15), 1, 4, 6), "rock"),
    S(rot(seg(6, 40, 12, 62, 0.5), 4, 92, 0.2), "dark", { bev: 0.3 }),
  ] },
  // 모스바크: 속 빈 천년 고목
  gm1_0: { w: 130, hp: 1.1, sh: () => [
    ...canopy(-20, 24, 38, 14, 14, 1), ...canopy(26, 21, 32, 13, 12, 2),
    S(seg(0, 40, -30, 18, 4, 2), "bark"), S(seg(4, 36, 34, 16, 4, 2), "bark"), S(seg(-2, 30, 6, 6, 3, 1.5), "bark"),
    S(rough(poly([[-20, 100], [-14, 30], [16, 30], [22, 100]]), 1.5, 6, 7), "bark", { bev: 6 }),
    S(seg(-18, 92, -46, 100, 5, 3), "bark"), S(seg(20, 92, 48, 100, 5, 3), "bark"), S(seg(-6, 96, -24, 100, 4, 3), "bark"),
    S(rough(ell(1, 78, 8, 17), 1.2, 3, 8), "void"),
    S(rough(ell(-10, 60, 5, 10), 1, 3, 9), "moss", { bev: 2 }),
    ...canopy(0, 26, 26, 10, 9, 3),
  ] },
  // 그린스텝: 하늘 사슬로 묶인 바람탑
  g0_m1: { w: 120, hp: 1.2, sh: () => [
    ...chain(-6, 10, -54, -2), ...chain(6, 10, 54, -2),
    S(poly([[-10, 100], [-7, 22], [7, 22], [10, 100]]), "stone", { bev: 4 }),
    S(poly([[-12, 26], [0, 10], [12, 26]]), "plank", { bev: 3 }),
    S(box(0, 40, 2.4, 3.4), "void"), S(box(0, 64, 2.4, 3.4), "void"),
    ...[0, 1, 2, 3].map((q) => S(rot(box(0, 18, 2.6, 18, 0.8), 0, 34, q * 1.571 + 0.35), "cloth", { bev: 1.5 })),
    S(circ(0, 34, 3), "wood"),
  ] },
  // 스톤브리지: 끊어진 큰 다리의 기사상
  g1_m1: { w: 150, hp: 1.0, sh: () => [
    S(rough(sub(sub(box(-10, 74, 62, 26), ell(-10, 100, 34, 32)), poly([[40, 40], [56, 46], [52, 70], [62, 100], [80, 100], [80, 40]])), 1.4, 5, 10), "stone", { bev: 4 }),
    S(box(-10, 48, 64, 2.4), "stone", { bev: 1.5, tint: 0x40404c, k: 0.25 }),
    S(box(-14, 40, 9, 7, 1), "stone"),
    S(box(-14, 20, 6.5, 13, 2), "rock"), S(circ(-14, 4, 4.5), "rock"), S(box(-14, 2, 5, 1.4), "rock"),
    S(ell(-22, 22, 5, 7), "metal"), S(seg(-6, 30, -4, -8, 1, 0.6), "metal"), S(box(-5, 6, 4, 0.8), "metal"),
  ] },
  // 리프크라운: 잎으로 된 왕관 나무
  gm1_m1: { w: 130, hp: 1.05, sh: () => [
    S(rough(poly([[-10, 100], [-6, 50], [6, 50], [10, 100]]), 1.2, 5, 11), "bark", { bev: 4 }),
    S(seg(-4, 62, -26, 40, 2.5, 1.5), "bark"), S(seg(4, 60, 26, 38, 2.5, 1.5), "bark"),
    ...canopy(0, 42, 46, 10, 16, 4),
    ...[-36, -18, 0, 18, 36].map((x, i) => S(rough(poly([[x - 10, 40], [x, 8 + (i % 2) * 10 - (i === 2 ? 6 : 0)], [x + 10, 40]]), 1.4, 3, 12 + i), "leaf", { bev: 4 })),
    ...[-36, 0, 36].map((x, i) => S(circ(x, 14 + (i % 2) * 10 - (i === 1 ? 6 : 0), 2.4), "gold", { bev: 1 })),
  ] },
  // 아이언베인: 멈춘 거대 양수기
  g0_1: { w: 150, hp: 0.9, sh: () => [
    S(seg(-40, 100, -6, 18, 3), "wood"), S(seg(40, 100, 6, 18, 3), "wood"), S(box(0, 70, 42, 2.4), "wood"),
    S(ring(-26, 56, 24, 2.6), "rust"), ...[0, 1, 2, 3, 4, 5].map((q) => S(rot(box(-26, 56, 1.1, 23), -26, 56, q * 0.524), "rust", { bev: 0.8 })),
    S(circ(-26, 56, 4), "metal"),
    S(box(32, 72, 11, 26, 2), "metal", { bev: 3 }), S(box(32, 46, 13, 2.4), "rust"), S(box(32, 94, 14, 3), "rust"),
    S(rot(box(10, 20, 36, 2.6), 0, 18, 0.18), "wood"), S(circ(0, 18, 3.5), "metal"),
    S(seg(43, 90, 66, 90, 3), "rust"), S(seg(32, 46, 32, 24, 2.2), "metal"),
  ] },
  // 드립스톤: 천장에 닿은 쌍둥이 석순
  g1_1: { w: 110, hp: 1.15, sh: () => [
    ...[[-20, 0], [22, 1]].flatMap(([x, s]) => [
      S(rough(poly([[x - 16, 100], [x - 5, 46], [x - 3, 0], [x + 4, 0], [x + 5, 46], [x + 16, 100]]), 1.6, 5, 20 + s), "rock", { bev: 5, tint: 0xd0c8b0, k: 0.3 }),
      ...[30, 62, 80].map((y, i) => S(rough(ell(x, y, 7 + i * 3, 2.4), 0.8, 3, 23 + s * 3 + i), "rock", { bev: 1.5, tint: 0xf0ecdc, k: 0.45 })),
    ]),
    S(rough(ell(0, 100, 50, 7), 1.4, 5, 26), "rock", { bev: 3 }),
  ] },
  // 루트홀로우: 뿌리에 감긴 옛 제단
  gm1_1: { w: 130, hp: 0.85, sh: () => [
    S(rough(box(0, 40, 16, 32, 2), 1, 5, 30), "stone", { bev: 4 }), S(box(0, 12, 19, 3), "stone"),
    ...[22, 34, 46, 58].map((y, i) => S(box((i % 2 ? 4 : -4), y, 4 + (i % 3), 1.1), "glow")),
    S(box(0, 82, 38, 8, 1), "stone", { bev: 3 }), S(box(0, 94, 46, 6, 1), "stone", { bev: 3 }), S(box(0, 72, 30, 2.4), "stone"),
    S(seg(-50, 100, -30, 60, 4, 2.4), "bark"), S(seg(-30, 60, -8, 20, 2.4, 1.6), "bark"), S(seg(-8, 20, 18, 34, 1.6, 1.2), "bark"),
    S(seg(52, 100, 26, 66, 4, 2.4), "bark"), S(seg(26, 66, 14, 48, 2.4, 1.4), "bark"), S(seg(-40, 86, 20, 78, 2.2, 1.4), "bark"),
    S(seg(14, 48, -16, 56, 1.4, 1), "bark"),
  ], glows: [{ x: 0, y: 40, r: 30, c: 0x80f0c0 }] },
  // 섀도웰: 가라앉은 배
  g0_2: { w: 170, hp: 0.8, sh: () => [
    S(rot(seg(10, 74, 20, 4, 1.8, 1.2), 0, 80, 0.25), "wood"),
    S(rot(rough(poly([[12, 14], [40, 22], [36, 46], [14, 52]]), 1.4, 3, 31), 0, 80, 0.25), "cloth", { bev: 2, tint: 0x504a40, k: 0.5 }),
    S(rot(sub(rough(poly([[-74, 62], [70, 58], [52, 100], [-56, 100]]), 1.2, 5, 32), poly([[-10, 66], [10, 64], [6, 84], [-14, 88]])), 0, 80, 0.25), "plank", { bev: 4 }),
    ...[-40, -24, -8].map((x) => S(rot(seg(x, 70, x + 4, 100, 1.4), 0, 80, 0.25), "bone", { tint: 0x605040, k: 0.4 })),
    S(rot(box(-50, 60, 22, 2.4), 0, 80, 0.25), "wood"),
  ] },
  // 애쉬펠: 매달린 부러진 성문
  g1_m2: { w: 130, hp: 1.1, nobase: 1, sh: () => [
    ...chain(-30, 0, -24, 30), ...chain(30, 0, 24, 30),
    S(rough(sub(sub(box(0, 60, 40, 30, 1), box(0, 70, 18, 26, 0)), poly([[-44, 88], [-20, 80], [-6, 92], [12, 84], [30, 94], [44, 86], [44, 100], [-44, 100]])), 1.2, 4, 33), "stone", { bev: 4, tint: 0x606068, k: 0.35 }),
    S(sub(circ(0, 52, 18), box(0, 44, 30, 8)), "void"),
    ...[-14, -7, 0, 7, 14].map((x, i) => S(box(x, 64 + (i % 2) * 4, 1.2, 14 + (i % 3) * 3), "metal", { bev: 0.8 })),
    ...[56, 66, 76].map((y) => S(box(0, y, 17, 1), "metal", { bev: 0.6 })),
    S(box(0, 32, 44, 4), "stone", { tint: 0x505058, k: 0.4 }),
  ] },
  // 블랙펜: 물에 잠긴 종탑
  gm2_0: { w: 90, hp: 1.15, sh: () => [
    S(rot(uni(box(0, 60, 14, 42), poly([[-17, 22], [0, 0], [17, 22]])), 0, 100, 0.08), "stone", { bev: 4, tint: 0x40504a, k: 0.3 }),
    S(rot(poly([[-17, 22], [0, 0], [17, 22]]), 0, 100, 0.08), "plank", { bev: 3, tint: 0x203028, k: 0.3 }),
    S(rot(sub(box(0, 34, 9, 9, 1), box(0, 38, 9, 5)), 0, 100, 0.08), "void"),
    S(rot(ell(0, 36, 5, 6), 0, 100, 0.08), "rust"), S(rot(box(0, 30, 6, 1), 0, 100, 0.08), "rust"),
    S(rot(box(0, 60, 3, 5, 2), 0, 100, 0.08), "void"),
    S(rough(box(0, 94, 46, 6), 0.6, 4, 34), "water"),
    S(rough(ell(-12, 88, 8, 3), 0.6, 3, 35), "moss", { bev: 1 }),
  ] },
  // 보그플로트: 섬에 걸린 난파선
  gm2_m1: { w: 170, hp: 0.9, sh: () => [
    S(rough(poly([[-60, 70], [-20, 58], [30, 62], [64, 72], [40, 92], [-4, 100], [-46, 90]]), 3, 8, 36), "rock", { bev: 6, tint: 0x304038, k: 0.35 }),
    S(rot(seg(-4, 56, 6, -4, 1.8, 1.1), 0, 60, -0.3), "wood"),
    S(rot(rough(poly([[6, 6], [32, 16], [30, 38], [6, 42]]), 1.6, 3, 37), 0, 60, -0.3), "cloth", { bev: 2, tint: 0x6a6450, k: 0.4 }),
    S(rot(sub(rough(poly([[-58, 44], [54, 42], [40, 70], [-44, 72]]), 1.2, 5, 38), circ(20, 60, 9)), 0, 60, -0.3), "plank", { bev: 4 }),
    S(rot(box(-36, 42, 16, 2.2), 0, 60, -0.3), "wood"),
    ...[-30, 0, 30].map((x, i) => S(seg(x, 74 + i * 3, x + 4, 100, 1.2, 0.5), "bark", { tint: 0x203020, k: 0.3 })),
  ] },
  // 앰버홀드: 무너진 왕좌
  g2_m2: { w: 120, hp: 0.95, sh: () => [
    S(box(0, 96, 52, 4), "stone", { bev: 2 }), S(box(0, 89, 44, 4), "stone", { bev: 2 }),
    S(rough(sub(uni(box(0, 40, 24, 36, 2), ...[-18, -6, 6, 18].map((x, i) => poly([[x - 5, 6], [x, -6 + (i % 2) * 6], [x + 5, 6]]))), poly([[10, -10], [30, -10], [30, 30], [16, 22]])), 1, 4, 39), "stone", { bev: 5, tint: 0xd8a860, k: 0.35 }),
    S(box(0, 66, 30, 6, 1), "stone", { bev: 3, tint: 0xd8a860, k: 0.3 }),
    S(box(-30, 62, 5, 12, 1.5), "stone", { tint: 0xd8a860, k: 0.3 }), S(box(30, 62, 5, 12, 1.5), "stone", { tint: 0xd8a860, k: 0.3 }),
    S(box(0, 40, 14, 24, 1), "cloth", { bev: 2 }),
    S(rough(poly([[24, 84], [40, 78], [46, 86], [30, 88]]), 1, 3, 40), "stone"), S(rough(poly([[36, 8], [44, 4], [48, 14]]), 1, 3, 41), "stone"),
  ] },
  // 듄미스트: 모래에 묻힌 거상
  g2_m1: { w: 160, hp: 0.95, sh: () => [
    S(rough(sub(ell(-8, 48, 30, 36), poly([[-60, 70], [60, 70], [60, 120], [-60, 120]])), 1.2, 6, 42), "rock", { bev: 7, tint: 0xd8b880, k: 0.4 }),
    S(rough(poly([[-38, 22], [-28, 4], [-16, 14], [-8, 0], [0, 14], [12, 4], [22, 22]]), 1, 4, 43), "gold", { bev: 2 }),
    S(ell(-20, 42, 5, 3), "void"), S(ell(4, 42, 5, 3), "void"),
    S(poly([[-8, 44], [-12, 58], [-4, 58]]), "rock", { tint: 0xd8b880, k: 0.4 }), S(box(-8, 64, 8, 1.2), "dark"),
    S(rough(uni(box(46, 56, 8, 20, 3), ...[0, 1, 2, 3].map((q) => box(40 + q * 4.5, 32, 1.8, 6, 1.5))), 1, 4, 44), "rock", { bev: 3, tint: 0xd8b880, k: 0.4 }),
    S(rough(ell(0, 102, 56, 16), 1.4, 7, 45), "sand", { bev: 5 }),
  ] },
  // 글리머샌즈: 벼락 맞은 유리 나무
  g2_0: { w: 120, hp: 1.0, sh: () => [
    S(seg(-2, 100, -6, 40, 6, 3), "glass", { bev: 3 }), S(seg(2, 100, 8, 44, 5, 2.4), "glass", { bev: 3 }),
    S(seg(-6, 40, -32, 14, 2.6, 0.8), "glass"), S(seg(-14, 30, -18, 4, 2, 0.6), "glass"), S(seg(8, 44, 30, 18, 2.4, 0.8), "glass"), S(seg(20, 28, 40, 26, 1.6, 0.5), "glass"),
    S(seg(8, 44, 14, 6, 2, 0.6), "glass"),
    S(poly([[0, 100], [-2, 70], [2, 60], [-1, 46], [3, 46], [5, 62], [2, 72], [4, 100]]), "dark", { tint: 0x201810, k: 0.6 }),
    S(poly([[-24, 8], [-16, 24], [-12, 22], [-4, 40], [-8, 26], [-12, 28]]), "glow"),
    S(rough(ell(0, 100, 30, 6), 1, 4, 46), "sand"),
  ], glows: [{ x: -10, y: 26, r: 24, c: 0xd0c0ff }] },
  // 샌드글래스: 깨진 큰 모래시계
  g2_1: { w: 110, hp: 1.0, sh: () => [
    S(sub(ell(0, 30, 22, 22), ell(4, 30, 20, 20)), "glass"),
    S(rough(sub(ell(0, 30, 20, 20), poly([[-30, 0], [30, 0], [30, 26], [-30, 30]])), 0.8, 3, 47), "sand", { bev: 2 }),
    S(sub(ell(0, 72, 22, 22), poly([[6, 50], [26, 56], [24, 72], [10, 64]])), "glass"),
    S(rough(sub(ell(0, 72, 20, 20), box(0, 62, 30, 12)), 0.8, 3, 48), "sand", { bev: 2 }),
    S(seg(0, 46, 0, 54, 2), "glass"), S(seg(0, 50, 0, 70, 0.6), "sand"),
    S(box(0, 6, 30, 4, 1), "wood", { bev: 2 }), S(box(0, 96, 32, 4, 1), "wood", { bev: 2 }),
    S(box(-27, 51, 2.2, 42), "wood", { bev: 1.5 }), S(box(27, 51, 2.2, 42), "wood", { bev: 1.5 }),
    S(rough(poly([[14, 60], [40, 76], [56, 100], [10, 100]]), 1.2, 4, 49), "sand", { bev: 3 }),
    S(poly([[16, 58], [24, 62], [20, 68]]), "dark"),
  ] },
  // 글래스블룸: 유리 온실
  g0_m2: { w: 150, hp: 0.85, sh: () => [
    S(sub(ell(0, 74, 58, 60), box(0, 120, 70, 34)), "glass", { bev: 2, tint: 0xd8e8f8, k: 0.3 }),
    ...canopy(-20, 70, 20, 8, 8, 5), ...canopy(22, 66, 16, 10, 7, 6),
    S(seg(0, 74, 0, 22, 1.2), "stem"), S(circ(0, 20, 5), "shroom", { tint: 0xf0a0d0, k: 0.6 }),
    ...[-1, -0.6, -0.2, 0.2, 0.6, 1].map((t) => S(sub(ring(0, 74, 58 * Math.abs(t) + 0.0001, 0.9), box(0, 120, 70, 34)), "metal", { bev: 0.6 })),
    S(sub(ring(0, 74, 58, 1.6), box(0, 120, 70, 34)), "metal", { bev: 0.8 }),
    S(box(0, 92, 62, 8, 1), "stone", { bev: 3 }), S(circ(0, 12, 3), "gold"),
  ] },
  // 마이어루트: 뿌리 위 등대
  gm2_1: { w: 110, hp: 1.15, sh: () => [
    ...[-40, -24, -8, 8, 24, 40].map((x, i) => S(seg(x, 100, x * 0.25, 64, 2.6, 1.8), "bark", { tint: 0x2a3020, k: 0.3 })),
    S(seg(-30, 84, 30, 84, 1.6), "bark"), S(box(0, 64, 14, 3), "plank"),
    S(poly([[-10, 62], [-7, 20], [7, 20], [10, 62]]), "stone", { bev: 4, tint: 0xd0c8b8, k: 0.3 }),
    ...[30, 44].map((y) => S(box(0, y, 8.5, 2.6), "cloth", { tint: 0x8a2a24, k: 0.3 })),
    S(box(0, 15, 9, 5), "glow"), S(box(0, 15, 9.5, 5.5), "metal", { bev: 0.5 }), S(box(0, 15, 6, 3.4), "glow"),
    S(poly([[-11, 10], [0, 1], [11, 10]]), "metal"),
  ], glows: [{ x: 0, y: 15, r: 40, c: 0xffe0a0 }] },
  // 섀도웰은 위, 본디프: 벽의 용 머리뼈
  g1_2: { w: 170, hp: 0.75, sh: () => [
    S(seg(-30, 20, -66, -6, 4, 1), "bone"), S(seg(-12, 14, -30, -10, 3.4, 0.8), "bone"),
    S(rough(uni(ell(-20, 44, 34, 30), poly([[0, 30], [62, 48], [60, 64], [4, 66]])), 1.2, 5, 50), "bone", { bev: 7 }),
    S(rough(poly([[-10, 74], [58, 70], [56, 82], [-8, 90]]), 1, 4, 51), "bone", { bev: 4 }),
    S(rough(ell(-14, 42, 9, 7), 0.8, 3, 52), "void"), S(ell(50, 52, 3, 2), "void"), S(rough(ell(-34, 60, 9, 12), 1, 3, 53), "void"),
    ...[8, 18, 28, 38, 48].map((x, i) => S(poly([[x - 2.6, 64 + i * 0.3], [x, 74 - (i % 2) * 2], [x + 2.6, 64 + i * 0.3]]), "bone", { bev: 1, tint: 0xfff8e0, k: 0.3 })),
    S(seg(-40, 26, -6, 30, 0.6), "dark"),
  ] },
  // 미러딥: 금 간 달 거울
  g2_2: { w: 110, hp: 1.0, sh: () => [
    S(box(0, 94, 22, 6, 1), "stone", { bev: 3 }), S(seg(0, 92, 0, 70, 4, 3), "metal"),
    S(ring(0, 38, 34, 4), "gold", { bev: 2 }),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((q) => S(rot(poly([[-3, -2], [0, -8], [3, -2]]), 0, 38, q * 0.785), "gold")),
    S(circ(0, 38, 30.5), "glass", { tint: 0x203050, k: 0.55 }),
    S(sub(circ(-6, 32, 12), circ(-1, 28, 11)), "glow"),
    S(poly([[10, 10], [6, 26], [12, 34], [4, 50], [8, 66], [6, 66], [2, 50], [9, 34], [3, 26], [8, 10]]), "void"),
  ], glows: [{ x: -6, y: 32, r: 30, c: 0xc8d8ff }] },
  // 미스트혼: 종 달린 고목
  gm2_2: { w: 130, hp: 1.05, sh: () => [
    S(rough(poly([[-12, 100], [-6, 40], [6, 40], [12, 100]]), 1.4, 5, 54), "bark", { bev: 4 }),
    S(seg(-4, 44, -40, 20, 3, 1.4), "bark"), S(seg(-30, 26, -50, 32, 1.4, 0.6), "bark"), S(seg(4, 42, 44, 16, 3, 1.2), "bark"),
    S(seg(32, 22, 56, 26, 1.4, 0.6), "bark"), S(seg(0, 42, 4, 6, 2.4, 0.8), "bark"), S(seg(2, 20, -14, 6, 1.2, 0.5), "bark"),
    S(seg(-16, 92, -36, 100, 3, 2), "bark"), S(seg(14, 92, 34, 100, 3, 2), "bark"),
    ...[[-36, 22, 18], [-48, 32, 12], [36, 20, 22], [52, 26, 14], [-10, 8, 16]].flatMap(([x, y, l], i) => [
      S(seg(x, y, x, y + l, 0.35), "cloth", { tint: 0xa09070, k: 0.6 }),
      S(uni(ell(x, y + l + 3, 3.4, 4), box(x, y + l + 6.4, 4.4, 0.9)), "gold", { bev: 1.2, tint: 0x7a6a40, k: 0.25 }),
    ]),
  ] },
  // 모스스파이어: 얼어붙은 종루
  gm1_m2: { w: 90, hp: 1.15, sh: () => [
    S(box(0, 64, 15, 38, 1), "stone", { bev: 4 }),
    S(sub(box(0, 30, 13, 9), box(0, 34, 9, 7)), "stone"), S(box(0, 34, 9, 7), "void"),
    S(ell(0, 33, 6, 6.5), "metal", { tint: 0x7a6a40, k: 0.4 }), S(box(0, 38.5, 7.6, 1), "metal", { tint: 0x7a6a40, k: 0.4 }),
    S(poly([[-19, 22], [0, 0], [19, 22]]), "plank", { bev: 3 }),
    S(rough(poly([[-20, 23], [-14, 16], [0, 2], [14, 16], [20, 23], [12, 20], [0, 8], [-12, 20]]), 0.6, 2, 55), "snow", { bev: 1.5 }),
    ...[-16, -11, -6, -1, 5, 10, 15].map((x, i) => S(poly([[x - 1.4, 22], [x, 27 + (i % 3) * 3], [x + 1.4, 22]]), "ice", { bev: 0.8 })),
    ...[-12, -4, 6, 13].map((x, i) => S(poly([[x - 1.2, 40], [x, 44 + (i % 2) * 3], [x + 1.2, 40]]), "ice", { bev: 0.6 })),
    S(box(0, 60, 3, 5, 2), "void"), S(box(0, 80, 3, 5, 2), "void"),
    S(rough(ell(0, 101, 30, 6), 0.8, 3, 56), "snow", { bev: 2 }),
  ] },
  // 웹크로프트: 고치 매달린 큰 나무
  gm1_2: { w: 140, hp: 1.05, sh: () => [
    S(seg(-46, 4, 40, 30, 0.25), "web"), S(seg(-40, 30, 30, 4, 0.25), "web"), S(seg(-50, 18, 52, 18, 0.25), "web"),
    S(rough(poly([[-14, 100], [-8, 36], [8, 36], [14, 100]]), 1.6, 5, 57), "bark", { bev: 4, tint: 0x30283a, k: 0.35 }),
    S(seg(-4, 40, -46, 14, 3, 1.2), "bark", { tint: 0x30283a, k: 0.35 }), S(seg(4, 38, 48, 10, 3, 1.2), "bark", { tint: 0x30283a, k: 0.35 }),
    S(seg(0, 38, -6, 2, 2.4, 0.8), "bark", { tint: 0x30283a, k: 0.35 }), S(seg(-26, 24, -34, 4, 1.2, 0.5), "bark", { tint: 0x30283a, k: 0.35 }),
    ...[[-38, 18, 14], [-22, 28, 22], [30, 18, 16], [44, 12, 10], [16, 28, 26]].flatMap(([x, y, l], i) => [
      S(seg(x, y, x, y + l, 0.3), "web"),
      S(rough(ell(x, y + l + 6, 3.6, 7), 0.5, 2, 58 + i), "bone", { bev: 2, tint: 0xe8e4d8, k: 0.4 }),
    ]),
    S(seg(-20, 100, -40, 100, 3, 2), "bark", { tint: 0x30283a, k: 0.35 }),
  ] },
  // 스포어캡: 삼층 갓 버섯
  gm2_m2: { w: 130, hp: 1.1, sh: () => [
    S(rough(poly([[-9, 100], [-6, 10], [6, 10], [9, 100]]), 0.8, 5, 59), "stem", { bev: 4 }),
    S(rough(ell(0, 102, 22, 6), 1, 4, 60), "stem"),
    ...[[70, 46, 9], [42, 34, 8], [16, 22, 7]].flatMap(([y, rx, ry], i) => [
      S(box(0, y + 1.6, rx * 0.8, 1.6), "stem", { tint: 0x8a6a7a, k: 0.4 }),
      S(rough(sub(ell(0, y, rx, ry * 1.6), box(0, y + ry * 1.6, rx + 4, ry * 1.6)), 0.8, 4, 61 + i), "shroom", { bev: ry * 0.8 }),
    ]),
  ], glows: [{ x: 0, y: 66, r: 40, c: 0xd090ff }] },
};
export const LANDMARK_ZONES = Object.keys(D);
export const lmDesign = (id) => D[id] ?? null;
// 구역 id · 그림 높이(px) → { w, h, data, glows }
const CACHE = new Map();
export function landmark(id, hp, tint = null) {
  const d = D[id];
  if (!d) return null;
  const key = id + ":" + hp + ":" + tint;
  if (CACHE.has(key)) return CACHE.get(key);
  // 밑동: 땅 아래로 묻히는 흙·바위 (비탈에서 땅이 낮아도 밑이 떠 보이지 않게)
  const r = sculpt(hp, d.w, d.sh(), { glows: d.glows, tint, tk: 0.16 });
  CACHE.set(key, r);
  return r;
}
