// 타이틀 로고 「에버홀트」 (2026-12-01): 달을 등진 영원한 나무 + 나무뿌리처럼 흐르는 글씨 (몽환 · 달빛)
//   글꼴을 쓰지 않고 획을 하나하나 그린다: 세로획은 굵고 끝이 뿌리처럼 가늘어지고, 가로획은 가늘고 끝이 살짝 말린다
//   그림 자료만 만든다 (RGBA 배열) — 도구(tools/logopng.mjs)에서도 그대로 쓴다
import { rng, makeNoise } from "./noise.js";

export const LW = 440, LH = 172;
const CX = LW / 2, LY = 88; // 글씨 위 끝
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const H = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const ramp = (stops, t) => {
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return stops[stops.length - 1][1];
};

// ── 획 ── [점들…, 굵기 [시작, 가운데, 끝]] → 원들의 줄
function stroke(out, pts, w) {
  // Catmull-Rom 곡선
  const P = [pts[0], ...pts, pts[pts.length - 1]], N = pts.length - 1;
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const n = Math.ceil(len * 2.5);
  for (let k = 0; k <= n; k++) {
    const u = (k / n) * N, i = Math.min(N - 1, Math.floor(u)), t = u - i, a = P[i], b = P[i + 1], c = P[i + 2], d = P[i + 3];
    const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    const q = k / n, r = q < 0.5 ? w[0] + (w[1] - w[0]) * Math.sin(q * Math.PI) : w[2] + (w[1] - w[2]) * Math.sin(q * Math.PI);
    out.push([f(0), f(1), r]);
  }
}
// 세로획: 위에 붓머리(왼쪽으로 비스듬한 꺾임), 아래는 뿌리처럼 가늘게 휘어 나간다
function vert(o, x, y0, y1, r, tail = -3) {
  const m = y0 + (y1 - y0) * 0.5;
  stroke(o, [[x - 8, y0 - 1.5], [x - 4.2, y0 + 1.2], [x - 1.2, y0 + 5]], [0.2, r * 0.55, r * 0.8]);
  stroke(o, [[x - 0.4, y0 + 3.5], [x + 0.3, y0 + 10], [x, m + 2]], [r * 0.75, r, r * 0.98]);
  stroke(o, [[x, m], [x - 0.4, m + (y1 - m) * 0.45], [x + tail * 0.25, y1 - 3], [x + tail * 1.5, y1 + 5]], [r, r * 0.72, 0.2]);
}
// 가로획: 실처럼 가늘게 들어와 오른쪽 끝이 잎처럼 맺히고 위로 뾰족하게 빠진다
function horz(o, x0, x1, y, r, lift = 1.2) {
  stroke(o, [[x0 - 1, y + lift * 1.6], [x0 + (x1 - x0) * 0.4, y + 0.2], [x1 - 4, y - lift * 0.5]], [0.2, r * 0.82, r * 0.8]);
  stroke(o, [[x1 - 7, y - lift * 0.3], [x1 - 2.2, y - 0.8], [x1 + 2, y - 2.2], [x1 + 5, y - 5]], [r * 0.6, r * 1.55, 0.15]);
}
function ring(o, x, y, rx, ry, r) {
  for (let a = 0; a < 6.3; a += 0.02) o.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry, r * (0.62 + 0.5 * Math.abs(Math.cos(a + 0.35)))]);
}
function letters() {
  const o = [], y = LY, B = y + 56, V = 4.3, T = 2;
  // 에
  let x = CX - 144;
  ring(o, x + 15, y + 27, 12.5, 14.5, 2.9);
  horz(o, x + 27, x + 43, y + 26, T);
  vert(o, x + 43, y + 3, B - 2, V * 0.9, -3);
  vert(o, x + 57, y - 1, B + 4, V, -4);
  // 버
  x = CX - 72;
  vert(o, x + 6, y + 8, y + 48, V * 0.92, -1);
  vert(o, x + 29, y + 8, y + 48, V * 0.92, 2);
  horz(o, x + 6, x + 29, y + 25, T * 0.95);
  stroke(o, [[x + 5, y + 41.5], [x + 17, y + 43], [x + 29, y + 41]], [T, T * 1.1, T]);
  horz(o, x + 33, x + 50, y + 25, T);
  vert(o, x + 51, y - 1, B + 4, V, -4);
  // 홀
  x = CX + 6;
  stroke(o, [[x + 25, y - 3], [x + 30, y - 0.5], [x + 34, y + 3]], [0.7, 2.4, 0.6]);
  horz(o, x + 11, x + 50, y + 7, T, 1.6);
  ring(o, x + 30, y + 17, 8.6, 5.9, 2.1);
  stroke(o, [[x + 30, y + 23], [x + 30.2, y + 27], [x + 30, y + 30]], [1.8, 2.4, 2.2]);
  horz(o, x + 2, x + 59, y + 31, T * 1.05, 2);
  stroke(o, [[x + 11, y + 38], [x + 28, y + 36.6], [x + 48, y + 37]], [0.6, T, 2.2]);
  stroke(o, [[x + 48, y + 36.8], [x + 48.2, y + 42], [x + 46.5, y + 46]], [2.4, 2.6, 1.6]);
  stroke(o, [[x + 47, y + 46], [x + 28, y + 45.4], [x + 13, y + 46]], [1.6, T * 0.9, 2.2]);
  stroke(o, [[x + 13, y + 45.6], [x + 12, y + 51], [x + 14, y + 55.5]], [2.2, 2.6, 2]);
  stroke(o, [[x + 13.5, y + 55.5], [x + 30, y + 57], [x + 47, y + 55], [x + 52, y + 50]], [2, T * 1.1, 0.4]);
  // 트
  x = CX + 80;
  horz(o, x + 11, x + 49, y + 5, T, 1.6);
  vert(o, x + 12, y + 2, y + 37, V * 0.85, 1);
  horz(o, x + 12, x + 46, y + 19, T * 0.9);
  stroke(o, [[x + 12, y + 34.5], [x + 28, y + 36], [x + 44, y + 34], [x + 50, y + 30]], [2, T * 1.15, 0.4]);
  horz(o, x - 2, x + 62, y + 49, T * 1.15, 2.4);
  return o;
}
// 글씨에서 자라난 덩굴 (가늘다)
function vines() {
  const o = [], y = LY;
  stroke(o, [[CX - 103, y + 60], [CX - 128, y + 52], [CX - 150, y + 54], [CX - 168, y + 58], [CX - 190, y + 52], [CX - 196, y + 38], [CX - 184, y + 32], [CX - 178, y + 40], [CX - 186, y + 44]], [1.6, 1.1, 0.4]);
  stroke(o, [[CX - 170, y + 57], [CX - 182, y + 66], [CX - 204, y + 64]], [0.9, 0.7, 0.3]);
  stroke(o, [[CX - 130, y + 14], [CX - 152, y + 8], [CX - 160, y - 6], [CX - 148, y - 14], [CX - 141, y - 6], [CX - 148, y - 2]], [1.3, 1, 0.3]);
  stroke(o, [[CX + 142, y + 48], [CX + 166, y + 56], [CX + 190, y + 50], [CX + 197, y + 37], [CX + 185, y + 31], [CX + 179, y + 39], [CX + 187, y + 43]], [1.6, 1.1, 0.4]);
  stroke(o, [[CX + 168, y + 56], [CX + 182, y + 65], [CX + 206, y + 64]], [0.9, 0.7, 0.3]);
  stroke(o, [[CX + 128, y + 5], [CX + 150, y + 4], [CX + 160, y - 8], [CX + 148, y - 15], [CX + 141, y - 8], [CX + 148, y - 3]], [1.3, 1, 0.3]);
  return o;
}
const LEAVES = [[-168, 60, 2.4], [-181, 55, 0.8], [-195, 46, -1.9], [-193, 33, -0.9], [-178, 64, 2.2], [-192, 66, 0.4], [-147, 9, 2.6], [-158, 0, -2.4], [-157, -10, -1.2], [166, 59, 0.7], [181, 54, 2.3], [196, 45, -1.2], [193, 33, -2.2], [178, 64, 0.9], [192, 66, 2.7], [150, 7, 0.5], [159, -2, -0.7], [156, -12, -1.9]];
// 나무: 줄기 · 큰 가지 · 글씨 위로 뻗는 뿌리
function tree() {
  const o = [], y = LY;
  stroke(o, [[CX - 1, y + 1], [CX + 1.5, y - 10], [CX - 1.5, y - 22], [CX + 1, y - 34]], [5, 3.6, 2.2]);
  for (const [pts, w] of [
    [[[CX - 1, y - 20], [CX - 9, y - 30], [CX - 22, y - 37], [CX - 33, y - 38]], [2.4, 1.5, 0.4]],
    [[[CX + 1, y - 22], [CX + 10, y - 31], [CX + 22, y - 36], [CX + 34, y - 40]], [2.4, 1.5, 0.4]],
    [[[CX, y - 32], [CX - 6, y - 44], [CX - 15, y - 53]], [2, 1.2, 0.3]],
    [[[CX, y - 32], [CX + 7, y - 45], [CX + 13, y - 56]], [2, 1.2, 0.3]],
    [[[CX - 3, y - 1], [CX - 16, y + 1], [CX - 30, y - 5], [CX - 52, y - 3], [CX - 72, y - 8]], [4, 1.7, 0.3]],
    [[[CX + 3, y - 1], [CX + 14, y + 0], [CX + 27, y - 6], [CX + 48, y - 5], [CX + 74, y - 9]], [4, 1.7, 0.3]],
    [[[CX - 2, y], [CX - 8, y + 8], [CX - 5, y + 20], [CX - 9, y + 34]], [3.4, 1.5, 0.3]],
    [[[CX + 1, y], [CX + 4, y + 10], [CX, y + 24], [CX + 2, y + 44]], [3, 1.2, 0.3]],
    [[[CX - 24, y - 4], [CX - 33, y + 0], [CX - 37, y + 6]], [1.4, 0.8, 0.3]],
    [[[CX + 40, y - 6], [CX + 62, y - 1], [CX + 74, y + 2]], [1.2, 0.8, 0.3]],
  ]) stroke(o, pts, w);
  return o;
}
// 원들 → 거리장 (획 바깥 거리, 안쪽은 음수)
function field(circles, R = 18) {
  const F = new Float32Array(LW * LH).fill(99);
  for (const [cx, cy, r] of circles) {
    const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(LW - 1, Math.ceil(cx + R)), y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(LH - 1, Math.ceil(cy + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - r;
      d < F[y * LW + x] && (F[y * LW + x] = d);
    }
  }
  return F;
}
let MEMO = null;
//   treeOnly: 달과 나무만 (앱 아이콘 — tools/appicon.mjs)
export function logoData(treeOnly = !1) {
  if (MEMO && !treeOnly) return MEMO;
  const FL = field(letters()), FV = field(vines(), 8), FT = field(tree(), 10), R = rng(77), n2 = makeNoise(9);
  const nz = (x, y) => 0.5 + 0.5 * clamp(n2.n2(x, y) * 0.75 + n2.n2(x * 2.1 + 7, y * 2.1) * 0.4, -1, 1);
  const buf = new Float32Array(LW * LH * 4); // 곱하지 않은 색 + 불투명도
  const over = (x, y, c, a) => {
    x |= 0, y |= 0;
    if (x < 0 || y < 0 || x >= LW || y >= LH || a <= 0) return;
    const i = (y * LW + x) * 4, A = buf[i + 3], o = a + A * (1 - a);
    for (let k = 0; k < 3; k++) buf[i + k] = (c[k] * a + buf[i + k] * A * (1 - a)) / o;
    buf[i + 3] = o;
  };
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dith = (x, y) => (bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
  const step = (v, n, x, y) => clamp(Math.floor(v * n + dith(x, y) * 0.9 + 0.5) / n, 0, 1);
  const pack = () => {
    const data = new Uint8ClampedArray(LW * LH * 4);
    for (let i = 0; i < LW * LH; i++) for (let k = 0; k < 4; k++) data[i * 4 + k] = k === 3 ? Math.round(buf[i * 4 + 3] * 255) : Math.round(buf[i * 4 + k]);
    return data;
  };
  // 달 + 달무리
  const MX = CX, MY = 45, MR = 41;
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const d = Math.hypot(x - MX, y - MY);
    if (d > MR) {
      const h = Math.exp(-(d - MR) / 15) * 0.5 + (Math.abs(d - MR - 13) < 0.8 ? 0.16 : 0);
      over(x, y, H(0xb8c8ff), step(h, 14, x, y));
    } else {
      const lit = clamp(0.62 + (MX - x - (y - MY) * 0.9) / (MR * 3.4) * -1 * -1, 0, 1), cr = nz(x * 0.045, y * 0.045);
      let t = step(clamp(lit + (cr - 0.5) * 0.35 + (d > MR - 2 ? 0.12 : 0), 0, 1), 7, x, y);
      over(x, y, ramp([[0, H(0x8a8ad0)], [0.4, H(0xb4b8ec)], [0.7, H(0xdfe4ff)], [1, H(0xfffdf2)]], t), 0.94);
    }
  }
  // 나무 잎: 덩이 여러 개 (뒤 → 앞). 윗면은 달빛 민트, 밑면은 보랏빛
  const clumps = [];
  const add = (x, y, r, z) => clumps.push({ x: CX + x, y: LY + y, r, z });
  for (const c of [[-34, -41, 12, 0], [35, -43, 12, 0], [-20, -55, 13, 0], [19, -58, 13, 0], [0, -66, 13, 0], [-44, -33, 8, 1], [46, -34, 8, 1], [-28, -46, 10, 1], [28, -49, 10, 1], [-9, -62, 11, 1], [11, -64, 10, 1], [-16, -42, 8, 2], [17, -44, 8, 2], [0, -52, 10, 2], [-36, -37, 7, 2], [37, -39, 7, 2], [-5, -71, 7, 2]]) add(...c);
  const trunkAt = () => {
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
      const f = FT[y * LW + x];
      if (f > 1.1) continue;
      if (f > 0) { over(x, y, H(0x15163a), 0.85); continue; }
      const gx = FT[y * LW + x + 1] - FT[y * LW + x - 1], gy = FT[(y + 1) * LW + x] - FT[(y - 1) * LW + x], l = clamp(0.45 - gx * 0.28 - gy * 0.2 + (nz(x * 0.3, y * 0.09) - 0.5) * 0.5, 0, 1);
      over(x, y, ramp([[0, H(0x2a2a60)], [0.45, H(0x4c5a98)], [0.75, H(0x8aa8d0)], [1, H(0xd8f4f0)]], step(l, 5, x, y)), 1);
    }
  };
  let trunkDone = !1;
  for (const c of clumps.sort((a, b) => a.z - b.z)) {
    if (c.z === 1 && !trunkDone) trunkAt(), (trunkDone = !0);
    for (let y = Math.floor(c.y - c.r - 4); y <= c.y + c.r + 4; y++) for (let x = Math.floor(c.x - c.r - 6); x <= c.x + c.r + 6; x++) {
      const u = (x - c.x) / (c.r * 1.25), v = (y - c.y) / c.r, d = Math.hypot(u, v), edge = 1 - (nz(x * 0.22 + c.z * 9, y * 0.22) - 0.5) * 0.9 - (((x * 7 + y * 13) % 5) - 2) * 0.03;
      if (d > edge) continue;
      const leaf = nz(x * 0.45 + 31, y * 0.45 + c.z * 17);
      let t = clamp(0.5 - v * 0.42 - u * 0.12 + (leaf - 0.5) * 0.8 + c.z * 0.06, 0, 1);
      d > edge - 0.1 && (t *= 0.72);
      const col = ramp(c.z === 0 ? [[0, H(0x241f5c)], [0.4, H(0x3a4a94)], [0.75, H(0x4a88a8)], [1, H(0x7ec8c4)]] : [[0, H(0x3a2f80)], [0.3, H(0x3f64a4)], [0.6, H(0x48b0b0)], [0.85, H(0x9af0d8)], [1, H(0xf4fff0)]], step(t, 6, x, y));
      over(x, y, col, 1);
    }
  }
  // 늘어진 빛 실 (버들)
  for (const [sx, sy, len] of [[-40, -28, 17], [-31, -30, 23], [-22, -34, 15], [-12, -33, 11], [13, -35, 12], [24, -36, 18], [33, -32, 24], [43, -29, 16]]) for (let k = 0; k < len; k++) {
    const x = CX + sx + Math.round(Math.sin(k * 0.22 + sx) * 1.3), y = LY + sy + k, a = 1 - k / len;
    over(x, y, mix(H(0xd8c0ff), H(0x9af0e0), a), 0.35 + a * 0.5);
    k % 4 === 2 && over(x + (k % 8 === 2 ? 1 : -1), y, H(0x9af0e0), a * 0.8);
    k === len - 1 && (over(x, y + 1, H(0xffffff), 1), over(x, y + 2, H(0xe8d8ff), 0.8));
  }
  if (treeOnly) return { data: pack() };
  // 글씨 뒤 어스름 (밝은 배경에서도 또렷하게) + 빛 번짐
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const f = FL[y * LW + x];
    if (f <= 0 || f > 17) continue;
    over(x, y, H(0x161038), step(Math.exp(-f / 4.2) * 0.8, 10, x, y));
    f > 2 && over(x, y, mix(H(0x9ae8ff), H(0xd8a8ff), clamp((y - LY) / 56, 0, 1)), step(Math.exp(-(f - 2) / 4.5) * 0.3, 12, x, y));
  }
  // 덩굴 + 잎
  for (let y = 1; y < LH - 1; y++) for (let x = 1; x < LW - 1; x++) {
    const f = FV[y * LW + x];
    f < 1.3 && f > 0.2 && over(x, y, H(0x1a1440), 0.8);
    f <= 0.2 && over(x, y, ramp([[0, H(0x6a7ac8)], [1, H(0xa8f0e0)]], clamp(0.5 - f * 0.5, 0, 1)), 1);
  }
  for (const [lx, ly, a] of LEAVES) {
    const x0 = CX + lx, y0 = LY + ly, L = 8;
    for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
      const u = (x * Math.cos(a) + y * Math.sin(a)) / L, v = -x * Math.sin(a) + y * Math.cos(a);
      if (u < -0.05 || u > 1.08) continue;
      const w = 2.7 * Math.sin(Math.PI * Math.min(1, Math.max(0, u)) ** 0.8);
      const e = Math.abs(v) - w;
      if (e > 1) continue;
      over(x0 + x, y0 + y, e > 0 ? H(0x1a1440) : Math.abs(v) < 0.5 ? H(0xe8fff4) : v < 0 ? H(0x86dcd0) : H(0x4a86b8), e > 0 ? 0.75 : 1);
    }
  }
  // 글씨: 위 달빛 흰색 → 옥빛 → 푸른 → 보라. 왼쪽 위 빛, 안쪽 진주빛 결
  const inside = new Uint8Array(LW * LH);
  for (let y = 1; y < LH - 1; y++) for (let x = 1; x < LW - 1; x++) {
    const i = y * LW + x, f = FL[i];
    if (f > 1.5) continue;
    if (f > 0.15) { over(x, y, f > 0.95 ? H(0x1c1650) : H(0x2c2470), f > 0.95 ? 0.9 : 1); continue; }
    inside[i] = 1;
    const gx = FL[i + 1] - FL[i - 1], gy = FL[i + LW] - FL[i - LW], t = clamp((y - LY + 4) / 64, 0, 1);
    let c = ramp([[0, H(0xfffef4)], [0.22, H(0xd8fff4)], [0.45, H(0x9ae6ee)], [0.68, H(0x92b4f6)], [0.86, H(0xb79cf4)], [1, H(0xe2b4f0)]], clamp(t + dith(x, y) * 0.05 + (nz(x * 0.05, y * 0.05) - 0.5) * 0.12, 0, 1));
    // 수정처럼 두 면으로 깎는다: 왼쪽 위 면은 달빛, 오른쪽 아래 면은 그늘, 가운데 능선은 흰 실
    const g = Math.hypot(gx, gy) || 1, l = (-gx * 0.75 - gy * 0.65) / g;
    c = l > 0.1 ? mix(c, H(0xffffff), 0.12 + 0.3 * l) : l < -0.1 ? mix(c, H(0x4a3ca8), 0.16 - 0.26 * l) : c;
    g < 1.25 && f < -0.9 && (c = mix(c, H(0xffffff), 0.75));
    f > -1 && l > 0.35 && (c = mix(c, H(0xffffff), 0.5));
    over(x, y, c, 1);
  }
  // 이슬 빛 (네 갈래 별)
  for (const [x, y, s] of [[CX - 101, LY + 2, 3], [CX - 43, LY + 12, 2], [CX + 35, LY - 1, 2], [CX + 129, LY + 4, 3], [CX + 142, LY + 47, 2], [CX - 128, LY + 13, 2], [CX + 56, LY + 50, 2]]) {
    over(x, y, H(0xffffff), 1);
    for (let k = 1; k <= s; k++) for (const [dx, dy] of [[k, 0], [-k, 0], [0, k], [0, -k]]) over(x + dx, y + dy, H(0xffffff), 1 - k / (s + 1));
  }
  return (MEMO = { data: pack(), inside });
}
// 글씨 위를 훑는 달빛 한 장 (f 0~1)
export function shimmerData(f) {
  const { inside } = logoData(), d = new Uint8ClampedArray(LW * LH * 4), bx = 30 + f * (LW - 20);
  for (let y = LY - 6; y < LH; y++) for (let x = 0; x < LW; x++) {
    if (!inside[y * LW + x]) continue;
    const k = Math.abs(x - bx + (y - LY) * 0.6), a = k < 3 ? 0.75 : k < 16 ? 0.4 * (1 - (k - 3) / 13) : 0;
    if (a > 0) d.set([240, 255, 255, Math.round(a * 255)], (y * LW + x) * 4);
  }
  return d;
}
