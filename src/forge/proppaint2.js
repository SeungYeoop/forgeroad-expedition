// 큰 세트 소품 (2026-12-03, 거점 화풍 2D) — 구역마다 다른 "자리 잡는 물건": 무너진 아치·벽, 선돌 탑, 거대 버섯, 유리 나무,
//   맹그로브, 거대 갈비뼈·해골, 토템, 천막, 모닥불, 무기 무덤, 고치, 모래시계, 거울, 우물, 주상절리 기둥, 이정 깃대
// 빛은 왼쪽 위 · 재질마다 5단 · 테두리는 공용(selOut). 짝: proppaint.js (같은 틀), natprops.js (등록)
import { mix, sh, hash, vn } from "./bgart.js";
import { R5 } from "./proppaint.js";
const mute = (c, k = 0.25) => mix(c, 0x6e5e48, k);
const T5 = (p, v) => p[v > 0.55 ? 0 : v > 0.18 ? 1 : v > -0.22 ? 2 : v > -0.58 ? 3 : 4];
const tx = (x, y, s = 1, k = 0) => ((hash(x >> 1, y >> 1, 77 + k) - 0.5) * 0.55 + (vn(x, y, 8, 78 + k) - 0.5) * 0.7) * s;
const BARK = R5(0x6e4e32), BONE = R5(0xcabf9f), IRON = R5(0x6a6866), CANVAS = R5(0xb8a280), RED = R5(0x8e3c30);
const ell = (B, cx, cy, rx, ry, P, sd = 1, k = 0.5) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry; u * u + v * v <= 1 && B.put(x, y, T5(P, 0.12 - u * 0.5 - v * 0.7 + tx(x, y, k, sd))); } };
const limb = (B, x0, y0, x1, y1, w0, w1, P, sd = 1) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L; for (let s = 0; s <= L; s += 0.5) { const t = s / L, r = (w0 + (w1 - w0) * t) / 2, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; for (let q = -r; q <= r; q += 0.5) { const u = q / Math.max(0.5, r), lit = -(nx * 0.6 + ny * 0.8) * u, X = Math.round(x + nx * q), Y = Math.round(y + ny * q); B.put(X, Y, T5(P, 0.08 + lit * 0.75 + tx(X, Y >> 1, 0.45, sd))); } } };
// 돌 쌓기: 켜마다 길이가 다른 돌, 모서리 빛·그늘, 군데군데 이끼
function masonry(B, x0, y0, x1, y1, P, sd, inside, MP) {
  for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) {
    if (inside && !inside(x, y)) continue;
    const row = Math.floor((y - y0) / 7), len = 9 + Math.floor(hash(row, sd) * 5), off = Math.floor(hash(row, sd, 2) * 9), bx = (x - Math.floor(x0) + off) % len, by = Math.floor(y - y0) % 7, id = Math.floor((x - Math.floor(x0) + off) / len);
    let v = (hash(id, row, sd) - 0.5) * 0.6 + tx(x, y, 0.35, sd);
    by === 6 || bx === len - 1 ? (v = -0.9) : by === 0 || bx === 0 ? (v += 0.4) : by === 5 && (v -= 0.25);
    v -= ((x - x0) / (x1 - x0) - 0.4) * 0.5;
    B.put(x, y, MP && vn(x, y, 9, sd + 5) > 0.68 && by < 4 ? T5(MP, v + 0.1) : T5(P, v));
  }
}
const ivy = (B, x, y, L, P, sd) => { for (let j = 0; j < L; j++) { const X = x + Math.round(Math.sin(j * 0.22 + sd) * 2); B.put(X, y + j, P[3]); if (j % 3 === 1) { const d = j % 6 < 3 ? 1 : -1; B.put(X + d, y + j, P[1]), B.put(X + d * 2, y + j, P[0]), B.put(X + d * 2, y + j + 1, P[2]); } } };
const gem = (B, x, y, a, L, w, P) => { const ca = Math.cos(a), sa = Math.sin(a); for (let s = 0; s <= L; s += 0.5) { const t = s / L, hw = (w / 2) * (t > 0.7 ? (1 - t) / 0.3 : 0.8 + t * 0.28); for (let q = -hw; q <= hw; q += 0.5) B.put(x + ca * s - sa * q, y + sa * s + ca * q, P[q < -hw * 0.25 ? (t > 0.6 ? 0 : 1) : q < hw * 0.4 ? 2 : 3]); } };
const skull = (B, x, y, s, P) => { ell(B, x, y - 4 * s, 5 * s, 4.4 * s, P, 3, 0.35); for (let j = 0; j < 3 * s; j++) for (let i = -2.8 * s; i <= 2.8 * s; i++) B.put(x + i, y - 0.6 * s + j, T5(P, 0.1 - i * 0.1 / s)); const D = 0x1a1410; for (let k = 0; k < 3; k++) { let x2 = x + (hash(k, 5) - 0.5) * 6 * s, y2 = y - 8 * s; for (let j = 0; j < 3 * s; j++) { B.has(Math.round(x2), Math.round(y2)) && B.put(x2, y2, P[3]); x2 += (hash(k, j, 6) - 0.5) * 2; y2 += 1; } } for (const d of [-1, 1]) ell(B, x + d * 2.2 * s, y - 3.4 * s, 1.5 * s, 1.5 * s, [D, D, D, D, D]); for (let j = 0; j < 1.6 * s; j++) for (let i = -j * 0.4; i <= j * 0.4; i++) B.put(x + i, y - 1.8 * s + j, D); for (let i = -2; i <= 2; i++) for (let j = 0; j < 1.4 * s; j++) B.put(x + i * 1.2 * s, y + 1 * s + j, P[4]); };
const FIRE = [0xfff2c0, 0xffc860, 0xff9038, 0xd85a20];
export const VEG2 = {
  // 무너진 돌 아치 (담쟁이)
  p_arch(s, R, c) {
    const W = [58, 76, 96][s], H = [54, 70, 88][s], sd = Math.floor(R() * 999), br = R() > 0.5;
    return { W: W + 6, H: H + 4, p2: (B) => {
      const g = H + 3, P = R5(mute(mix(c.rock, 0xb8b0a0, 0.3), 0.1)), MP = R5(mute(c.top)), cx = W / 2 + 3, r1 = W / 2, r0 = W / 2 - 12, sy = g - H + r1;
      masonry(B, cx - r1, sy, cx - r0, g, P, sd, null, MP), masonry(B, cx + r0, br ? sy + 16 : sy, cx + r1, g, P, sd + 1, (x, y) => !br || y > sy + 18 + hash(x >> 2, sd) * 10, MP);
      for (let y = g - H; y <= sy; y++) for (let x = cx - r1; x <= cx + r1; x++) { const d = Math.hypot(x - cx, y - sy), a = Math.atan2(y - sy, x - cx); if (d > r1 || d < r0 || (br && a > -0.75 - hash(Math.round(d / 3), sd) * 0.4)) continue; const k = Math.floor(((a + 3.15) / 3.15) * 11), f = (((a + 3.15) / 3.15) * 11) % 1; B.put(x, y, f < 0.1 || d < r0 + 1 ? P[4] : T5(P, (hash(k, sd) - 0.5) * 0.5 + (d > r1 - 2 ? 0.4 : 0) - Math.cos(a) * 0.3 + tx(Math.round(x), y, 0.35, sd))); }
      for (let x = cx - r1 - 2; x <= cx - r0 + 2; x++) for (let j = 0; j < 4; j++) B.put(x, sy + j, P[j === 0 ? 0 : j === 3 ? 4 : 1]);
      ivy(B, cx - r1 + 2, sy - 8, H * 0.5, MP, sd), ivy(B, cx - r0 - 2, sy + 6, H * 0.35, MP, sd + 2);
    } };
  },
  // 부서진 벽 + 창
  p_wallruin(s, R, c) {
    const W = [44, 62, 82][s], H = [34, 48, 60][s], sd = Math.floor(R() * 999);
    return { W, H, p2: (B) => {
      const g = H - 1, P = R5(mute(mix(c.rock, 0xb8b0a0, 0.25), 0.1)), MP = R5(mute(c.top)), wx = W * 0.4;
      const top = (x) => g - H + 4 + Math.floor((vn(x, 3, 14, sd) * 0.7 + Math.pow(x / W, 2) * 0.7) * H * 0.8 / 4) * 4;
      masonry(B, 2, g - H + 2, W - 2, g + 1, P, sd, (x, y) => y >= top(x) && !(s > 0 && Math.abs(x - wx) < 6 && y > g - H * 0.62 && y < g - H * 0.24 && !(y < g - H * 0.5 && Math.hypot(x - wx, y - (g - H * 0.5)) > 7)), MP);
      for (let i = 0; i < 5; i++) { const x = W * 0.55 + hash(i, sd) * W * 0.4; for (let j = 0; j < 4; j++) for (let q = 0; q < 6; q++) B.put(x + q, g - j, P[j === 3 ? 0 : q > 4 ? 4 : 2]); }
      ivy(B, 6, top(6) + 1, H * 0.45, MP, sd), ivy(B, W * 0.6, top(Math.round(W * 0.6)) + 1, H * 0.2, MP, sd + 3);
    } };
  },
  // 글자 새긴 선돌 탑
  p_obelisk(s, R, c) {
    const H = [38, 54, 72][s], w = [6, 7.5, 9][s], W = w * 2 + 14, sd = Math.floor(R() * 999);
    return { W, H: H + 2, p2: (B) => {
      const g = H + 1, P = R5(mute(mix(c.rock, 0x8a8894, 0.3), 0.1)), cx = W / 2;
      for (let j = 0; j < 6; j++) for (let x = cx - w - 5 + (j >> 1); x <= cx + w + 5 - (j >> 1); x++) B.put(x, g - j, j === 5 || j === 2 ? P[0] : T5(P, 0.1 - (x - cx) / w * 0.4 + tx(x | 0, j, 0.4, sd)));
      for (let y = 6; y < H; y++) { const hw = y > H - 8 ? (w * 0.72 * (H - y)) / 8 : w * (1 - (y / H) * 0.28); for (let x = -hw; x <= hw; x++) B.put(cx + x, g - y, T5(P, (x < -hw * 0.1 ? 0.35 : -0.3) + tx((cx + x) | 0, y, 0.45, sd) - (hash((y / 7) | 0, sd) > 0.8 && x > hw * 0.5 ? 0.5 : 0))); }
      const G = [[[0, 0], [0, 1], [0, 2], [0, 3], [1, 1], [2, 2]], [[-2, 0], [-1, 1], [0, 2], [1, 1], [2, 0], [0, 3]], [[-1, 0], [-1, 1], [-1, 2], [1, 0], [1, 1], [1, 2], [0, 1]]], gc = mix(c.acc, 0xffffff, 0.15);
      for (let k = 0; k < Math.floor((H - 24) / 7); k++) for (const [a, b] of G[Math.floor(hash(k, sd) * 3)]) B.put(cx - 1 + a, g - 14 - k * 7 + b, gc);
    } };
  },
  // 거대 버섯 (주름·점박이·치마)
  p_bigshroom(s, R, c) {
    const H = [48, 74, 104][s], r = [20, 30, 42][s], W = r * 2 + 10, sd = Math.floor(R() * 999);
    return { W, H: H + 3, p2: (B) => {
      const g = H + 2, cx = W / 2, SP = R5(0xd4c8ae), cap = [mute(c.acc, 0.15), 0xb84a6a, 0x4aa896, 0x9a62b8][Math.floor(hash(sd, 4) * 4)], P = R5(cap), ch = r * 0.72, cy = g - H + ch, sw = 3 + r * 0.14;
      for (let y = 0; y < H - ch; y++) { const t = y / (H - ch), hw = sw * (1 + Math.pow(1 - t, 3) * 0.8), bx = cx + Math.sin(t * 2 + sd) * 3; for (let x = -hw; x <= hw; x++) B.put(bx + x, g - y, T5(SP, 0.3 - (x / hw) * 0.75 + ((x + 40) % 4 < 1 ? -0.25 : 0) + tx((bx + x) | 0, y >> 2, 0.35, sd))); }
      for (let x = -sw * 2; x <= sw * 2; x++) for (let j = 0; j < 4 + hash((x + 40) | 0, sd) * 3; j++) B.put(cx + x, cy + 8 + j - Math.abs(x) * -0.2, SP[j === 0 ? 1 : 3]);
      for (let y = 0; y < 6; y++) { const hw = r * (0.95 - y * 0.09); for (let x = -hw; x <= hw; x++) B.put(cx + x, cy + y, (Math.round(x) + 90) % 3 === 0 ? SP[4] : mix(SP[3], cap, 0.25)); }
      for (let y = Math.floor(-ch); y <= 1; y++) { const t = 1 + y / ch, hw = r * Math.sqrt(Math.max(0, 1 - Math.pow(1 - t, 2))); for (let x = -Math.floor(hw); x <= hw; x++) B.put(cx + x, cy + y, y === 1 ? P[4] : T5(P, 0.15 - (x / r) * 0.55 - (y / ch + 0.5) * 0.75 + tx((cx + x) | 0, Math.floor(cy + y), 0.45, sd))); }
      for (let k = 0; k < 5 + s * 3; k++) { const a = hash(k, sd) * 1.7 - 0.85, q = 1.6 + hash(k, sd, 2) * (1.6 + s), y = -ch * (0.2 + hash(k, sd, 3) * 0.6); Math.abs(a) < Math.sqrt(1 - (y / ch) ** 2) && ell(B, cx + a * r, cy + y, q * 1.2, q, R5(mix(0xd8ccb0, cap, 0.25)), k, 0.2); }
    } };
  },
  // 유리 나무 (가지마다 결정 꽃)
  p_glasstree(s, R, c) {
    const H = [50, 76, 104][s], W = Math.round(H * 1.2) + 12, sd = Math.floor(R() * 999);
    return { W, H: H + 3, p2: (B) => {
      const g = H + 2, cx = W / 2, TP = R5(0x7a6ea0), cols = [0xd8a8ff, 0x9ad4ff, 0xffb4e0];
      const grow = (x, y, a, L, w, d) => { const x1 = x + Math.cos(a) * L, y1 = y + Math.sin(a) * L; limb(B, x, y, x1, y1, w, w * 0.6, TP, sd + d); if (d >= 3 + (s > 1 ? 1 : 0)) { const P = R5(cols[Math.floor(hash(Math.round(x1), Math.round(y1)) * 3)]); for (const q of [-0.9, -0.3, 0.3, 0.9]) gem(B, x1, y1, a + q, 6 + s * 2, 3, P); return; } for (const q of [-0.55, 0.45]) grow(x1, y1, a + q + (hash(Math.round(x1), d, sd) - 0.5) * 0.35, L * 0.74, w * 0.62, d + 1); };
      grow(cx, g, -1.57, H * 0.32, 5 + s * 2, 0);
      for (const d of [-1, 1]) limb(B, cx, g - 4, cx + d * (7 + s * 2), g, 4, 1.5, TP, sd);
    } };
  },
  // 맹그로브 (드러난 뿌리 다리 + 늘어진 이끼)
  p_mangrove(s, R, c) {
    const H = [54, 80, 108][s], W = H * 0.95 + 8, sd = Math.floor(R() * 999);
    return { W, H: H + 3, p2: (B) => {
      const g = H + 2, cx = W / 2, P = R5(0x5e4a38), LP = R5(mute(mix(c.top, 0x4a6030, 0.4))), ry = g - H * 0.3, ty = g - H * 0.66;
      for (let k = 0; k < 7; k++) { const u = (k - 3) / 3; let px = cx + u * 2, py = ry; for (let q = 1; q <= 8; q++) { const t = q / 8, x = cx + u * (4 + t * (W * 0.26)) * (0.6 + t * 0.5), y = ry + (g - ry) * Math.pow(t, 1.5); limb(B, px, py, x, y, 3.6 - t * 1.4, 3.2 - t * 1.6, P, sd + k); (px = x), (py = y); } }
      limb(B, cx, ry + 3, cx + 3, ty, 8 + s * 2, 6 + s, P, sd);
      for (const [d, a] of [[-1, 0.5], [1, 0.42], [-1, 0.2], [1, 0.12]]) limb(B, cx + 2, ty + 8 * a, cx + d * W * (0.2 + a * 0.35), ty - H * (0.1 + (0.5 - a) * 0.22), 4, 1.6, P, sd + 7);
      for (let k = 0; k < 16 + s * 10; k++) { const a = hash(k, sd) * 6.28, q = Math.sqrt(hash(k, sd, 2)), r = 5 + hash(k, sd, 3) * 4; ell(B, cx + Math.cos(a) * q * W * 0.36, ty - H * 0.1 + Math.sin(a) * q * H * 0.14, r * 1.25, r * 0.8, LP, k, 0.8); }
      for (let k = 0; k < 12 + s * 5; k++) { const x = cx + (hash(k, sd, 5) - 0.5) * W * 0.76, L = 8 + hash(k, sd, 6) * H * 0.26; for (let j = 0; j < L; j++) (j % 5 || 1) && B.put(x + Math.sin(j * 0.2 + k), ty - 2 + j, LP[j > L - 3 ? 1 : k % 2 ? 3 : 2]); }
    } };
  },
  // 거대 갈비뼈
  p_ribarch(s, R, c) {
    const W = [56, 80, 110][s], H = [34, 48, 64][s], sd = Math.floor(R() * 999);
    return { W, H: H + 2, p2: (B) => {
      const g = H + 1, n = 4 + s;
      for (let k = 0; k < n; k++) { const x0 = 6 + (k * (W - 22)) / (n - 1), h = H * (0.65 + 0.35 * Math.sin(((k + 0.6) / n) * 3.1)); let px = x0, py = g; for (let q = 1; q <= 14; q++) { const t = q / 14, x = x0 + Math.sin(t * 2.5) * (9 + s * 3), y = g - t * h; limb(B, px, py, x, y, 4.4 - t * 2.6, 4.2 - t * 2.6, BONE, sd + k); (px = x), (py = y); } }
      for (let x = 2; x < W - 4; x += 7) ell(B, x, g - 1, 3.5, 2.6, BONE, x, 0.4);
    } };
  },
  // 반쯤 묻힌 거대 해골
  p_giantskull(s, R, c) {
    const q = [2.6, 3.6, 4.8][s], W = Math.ceil(q * 14), H = Math.ceil(q * 10);
    return { W, H, p2: (B) => { skull(B, W / 2, H - 1 - q * 1.4, q, BONE); for (let x = 2; x < W - 2; x++) vn(x, 2, 5, 3) > 0.5 && B.put(x, H - 1 - hash(x, 3) * 3, R5(mute(c.top))[2]); limb(B, W * 0.3, H - q * 7, W * 0.42, H - q * 4.6, 1, 1, [BONE[4], BONE[4], BONE[4], BONE[4], BONE[4]]); } };
  },
  // 나무 토템
  p_totem(s, R, c) {
    const H = [40, 54, 68][s], W = 34, sd = Math.floor(R() * 999);
    return { W, H, p2: (B) => {
      const g = H - 1, cx = W / 2, P = R5(0x7a5636), D = 0x22160e, n = 2 + s;
      for (let y = 0; y < H - 2; y++) for (let x = -6; x <= 6; x++) B.put(cx + x, g - y, T5(P, 0.3 - x * 0.11 + tx((cx + x) | 0, y >> 1, 0.4, sd)));
      for (let k = 0; k < n; k++) { const y = g - 8 - k * 15; for (let x = -7; x <= 7; x++) (B.put(cx + x, y + 6, P[4]), B.put(cx + x, y + 5, P[1])); for (const d of [-1, 1]) { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) B.put(cx + d * 3 + i - 1, y - 5 + j, i === 1 && j === 1 ? c.acc : D); limb(B, cx + d * 6, y - 2, cx + d * 13, y - 7 + (k % 2) * 4, 4, 2, k % 2 ? R5(0x8a4a34) : P, sd + k); } for (let x = -4; x <= 4; x++) for (let j = 0; j < 3; j++) B.put(cx + x, y + j, j === 1 && (x + 9) % 2 ? 0xe0d4b8 : D); }
    } };
  },
  // 천막 (줄무늬 자락)
  p_tent(s, R, c) {
    const W = [48, 62, 78][s], H = [32, 40, 50][s], sd = Math.floor(R() * 999);
    return { W, H, p2: (B) => {
      const g = H - 1, cx = W / 2;
      for (let y = 0; y < H - 5; y++) { const hw = 2 + (W / 2 - 4) * Math.pow(1 - y / (H - 5), 0.85); for (let x = -hw; x <= hw; x++) { const u = x / hw, k = Math.floor((u + 1) * 4), door = Math.abs(x + 2) < (1 - y / (H * 0.62)) * W * 0.12; B.put(cx + x, g - y, door ? (x + 2 < 0 ? 0x1c1410 : 0x2c2018) : T5(k % 2 ? CANVAS : RED, 0.25 - u * 0.7 - ((u + 1) * 4 - k > 0.8 ? 0.4 : 0) + tx((cx + x) | 0, y, 0.35, sd))); } for (const d of [-1, 1]) y < 3 && B.put(cx + d * hw, g - y, CANVAS[4]); }
      limb(B, cx, g - H + 10, cx + 1, g - H + 2, 1.6, 1.4, BARK); for (let j = 0; j < 4; j++) for (let i = 0; i < 8 - j; i++) B.put(cx + 2 + i, g - H + 2 + j, T5(RED, 0.3 - i * 0.1));
      for (const d of [-1, 1]) for (let q = 0; q < 8; q++) B.put(cx + d * (W / 2 - 6 + q * 0.6), g - 8 + q, 0x5a4a36);
    } };
  },
  // 모닥불 (돌 테 + 장작 + 불꽃)
  p_campfire(s, R, c) {
    return { W: 34, H: 30, p2: (B) => {
      const g = 29, cx = 17, P = R5(mute(c.rock, 0.1));
      for (let j = 0; j < 18; j++) { const hw = 5 * Math.sin(((18 - j) / 18) * 1.9) * (1 - j / 26), sx = Math.sin(j * 0.6) * 1.4; for (let x = -hw; x <= hw; x++) { const q = Math.abs(x) / Math.max(1, hw) + j / 24; B.put(cx + x + sx, g - 4 - j, FIRE[q < 0.5 ? 0 : q < 0.85 ? 1 : q < 1.2 ? 2 : 3]); } }
      for (const d of [-1, 1]) limb(B, cx - d * 9, g - 1, cx + d * 5, g - 7, 3.4, 3, BARK, d + 3);
      for (let k = 0; k < 7; k++) ell(B, 4 + k * 4.4, g - 1 - (k % 2), 3, 2.4, P, k, 0.4);
    } };
  },
  // 무기 무덤 (꽂힌 칼·창·방패)
  p_wargrave(s, R, c) {
    const W = 46 + s * 10, H = 34, sd = Math.floor(R() * 999);
    return { W, H, p2: (B) => {
      const g = H - 1, SO = R5(mute(0x5a4632, 0.1));
      for (let x = 2; x < W - 2; x++) { const h = 3 + Math.sin((x / W) * 3.14) * 5 + vn(x, 1, 8, sd) * 2; for (let j = 0; j < h; j++) B.put(x, g - j, T5(SO, 0.2 - j * -0.04 - (x / W - 0.5) + tx(x, j, 0.5, sd))); }
      for (let k = 0; k < 4 + s; k++) { const x = 7 + (k * (W - 14)) / (3 + s), ln = (hash(k, sd) - 0.5) * 8, h = 18 + hash(k, sd, 2) * 8; if (k % 2) { limb(B, x, g - 4, x + ln, g - h - 4, 1.8, 1.6, BARK); for (let j = 0; j < 6; j++) for (let i = -2 + j * 0.3; i <= 2 - j * 0.3; i++) B.put(x + ln + i, g - h - 4 - j, IRON[i < 0 ? 0 : 3]); } else { limb(B, x, g - 4, x + ln * 0.6, g - h, 2.6, 2.6, IRON); for (let i = -4; i <= 4; i++) (B.put(x + ln * 0.6 + i, g - h, 0xa88a50), B.put(x + ln * 0.6 + i, g - h + 1, 0x5e4a28)); limb(B, x + ln * 0.6, g - h, x + ln * 0.7, g - h - 5, 1.6, 1.6, BARK); } }
      const x = W * 0.62; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i, j); d <= 7 && B.put(x + i, g - 8 + j, d > 5.8 ? T5(IRON, 0.2 - i * 0.07 - j * 0.07) : d < 2 ? IRON[0] : T5(i * j > 0 ? RED : CANVAS, 0.15 - i * 0.07 - j * 0.07)); }
    } };
  },
  // 큰 고치 무더기
  p_cocoons(s, R, c) {
    const W = 44 + s * 12, H = 40 + s * 10, sd = Math.floor(R() * 999);
    return { W, H, p2: (B) => {
      const g = H - 1, P = R5(0xc8c4c6), n = 3 + s;
      for (let k = 0; k < n; k++) { const x = 9 + (k * (W - 18)) / (n - 1), h = 9 + hash(k, sd) * (6 + s * 4), r = 5 + hash(k, sd, 2) * 2; ell(B, x, g - h, r, h, P, sd + k, 0.4); for (let j = -h; j < h; j += 4) for (let i = -r; i <= r; i++) B.has(Math.round(x + i), Math.round(g - h + j + i * 0.4)) && B.put(x + i, g - h + j + i * 0.4, P[3]); }
      for (let k = 0; k < 9; k++) { const x0 = hash(k, sd, 5) * W, x1 = x0 + (hash(k, sd, 6) - 0.5) * 22; for (let t = 0; t < 1; t += 0.03) B.put(x0 + (x1 - x0) * t, g - t * H * 0.8, (k + Math.round(t * 30)) % 3 ? P[1] : P[0]); }
    } };
  },
  // 돌 모래시계
  p_hourglass(s, R, c) {
    const H = [36, 48, 62][s], W = H * 0.62 + 6;
    return { W, H, p2: (B) => {
      const g = H - 1, cx = W / 2, P = R5(mute(mix(c.rock, 0xc8a878, 0.4), 0.1)), hw = W / 2 - 4;
      for (const y0 of [g, g - H + 6]) for (let j = 0; j < 5; j++) for (let x = -hw; x <= hw; x++) B.put(cx + x, y0 - j, j === 4 ? P[0] : j === 0 ? P[4] : T5(P, 0.2 - (x / hw) * 0.5));
      for (const d of [-1, 1]) for (let y = 5; y < H - 5; y++) for (let i = -1; i <= 1; i++) B.put(cx + d * (hw - 2) + i, g - y, P[i < 0 ? 1 : i ? 4 : 2]);
      for (let y = 5; y < H - 7; y++) { const t = Math.abs((y - 5) / (H - 12) - 0.5) * 2, w = 1 + (hw - 5) * Math.pow(t, 0.7), up = y > H / 2; for (let x = -w; x <= w; x++) { const sand = up ? t < 0.55 : t > 0.45 + Math.abs(x / w) * 0.4; B.put(cx + x, g - y, Math.abs(x) > w - 1 ? 0xbcd4dc : sand ? T5(R5(0xd8ac60), 0.25 - (x / w) * 0.5) : x < -w * 0.4 ? 0x8aa4b0 : 0x5a727e); } }
      for (let y = 8; y < H / 2; y++) B.put(cx, g - y, 0xf0d090);
    } };
  },
  // 거울 틀
  p_mirror(s, R, c) {
    const H = [40, 54, 68][s], W = H * 0.56 + 8;
    return { W, H, p2: (B) => {
      const g = H - 1, cx = W / 2, P = R5(0x8a8098), rx = W / 2 - 3, ry = H * 0.42, cy = g - H * 0.54;
      for (const d of [-1, 1]) limb(B, cx, cy + ry * 0.8, cx + d * rx * 0.9, g, 3, 3, P);
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = Math.hypot(x / rx, y / ry); if (d > 1) continue; const q = x + y * 0.8; B.put(cx + x, cy + y, d > 0.82 ? T5(P, 0.25 - x / rx * 0.5 - y / ry * 0.5) : (q > -4 && q < 0) || (q > 4 && q < 6) ? 0x9ab8d8 : mix(0x1e2c48, 0x5a7ca8, Math.max(0, 0.45 - y / ry * 0.4 + (vn(x + 40, y + 60, 9, 4) - 0.5) * 0.3))); }
      for (let k = 0; k < 12; k++) B.put(cx + Math.cos(k * 0.52) * rx * 0.9, cy + Math.sin(k * 0.52) * ry * 0.9, P[0]);
      gem(B, cx, cy - ry + 1, -1.57, 6, 4, R5(c.acc));
    } };
  },
  // 우물
  p_well(s, R, c) {
    return { W: 42, H: 46, p2: (B) => {
      const g = 45, P = R5(mute(mix(c.rock, 0xb0a898, 0.3), 0.1)), MP = R5(mute(c.top));
      for (const x of [8, 33]) limb(B, x, g - 12, x, g - 36, 2.6, 2.6, BARK);
      for (let j = 0; j < 11; j++) for (let x = 3 + j * 1.0; x <= 39 - j * 1.0; x++) B.put(x, g - 35 - j, T5(R5(0x8a5a3a), 0.3 - (x - 21) * 0.02 - (j % 4 === 0 ? 0.6 : 0) + tx(x | 0, j, 0.4, 3)));
      for (let x = 9; x < 33; x++) (B.put(x, g - 30, BARK[1]), B.put(x, g - 29, BARK[3])); for (let j = 0; j < 12; j++) B.put(21, g - 29 + j, 0xb8985c); for (let j = 0; j < 5; j++) for (let x = 18; x <= 24; x++) B.put(x, g - 18 + j, T5(BARK, 0.3 - (x - 18) * 0.12));
      masonry(B, 4, g - 13, 38, g + 1, P, 7, null, MP); for (let x = 2; x <= 39; x++) (B.put(x, g - 14, P[0]), B.put(x, g - 13, P[1]));
    } };
  },
  // 주상절리 기둥 무리
  p_basalt(s, R, c) {
    const n = 4 + s * 2, W = n * 8 + 8, H = [40, 58, 80][s], sd = Math.floor(R() * 999);
    return { W, H, p2: (B) => {
      const g = H - 1, P = R5(mute(mix(c.rock, 0x4a4446, 0.55), 0.05));
      for (let k = 0; k < n; k++) { const x0 = 4 + k * 8, u = Math.abs((k - n / 2 + 0.5) / (n / 2)), h = H * (0.3 + (1 - u) * 0.55 + hash(k, sd) * 0.14); for (let y = 0; y < h; y++) for (let x = 0; x < 8; x++) { if (y > h - 3 && x > 5 - (h - y) * 0 + 2) continue; B.put(x0 + x, g - y, y > h - 3 ? P[0] : x === 7 ? P[4] : (y + Math.floor(hash(k, sd, 3) * 20)) % (13 + k % 5) === 0 ? P[4] : T5(P, (x < 3 ? 0.4 : x < 5 ? 0 : -0.4) + tx(x0 + x, y, 0.35, sd))); } }
      for (let k = 0; k < 5; k++) B.put(6 + hash(k, sd, 8) * (W - 14), g - 2 - hash(k, sd, 9) * H * 0.4, 0xff8a40);
    } };
  },
  // 깃대 (찢긴 깃발)
  p_pennant(s, R, c) {
    const H = [44, 58, 72][s], W = 34, sd = Math.floor(R() * 999);
    return { W, H, p2: (B) => {
      const g = H - 1, P = R5(mute([0x8e3c30, 0x3c5074, 0x5a6c3a, 0x94742c][Math.floor(hash(sd, 1) * 4)], 0.1));
      limb(B, 7, g, 8, 3, 2.4, 1.8, BARK, sd); ell(B, 8, 3, 2.4, 2.4, R5(0xb89a50), 2, 0.2);
      for (let j = 0; j < 22 + s * 4; j++) { const w = (22 - j * 0.35) * (0.86 + vn(1, j, 5, sd) * 0.24); for (let x = 0; x < w; x++) B.put(9 + x, 7 + j + Math.sin(x * 0.3) * 1.6, x > 6 && x < 12 && j > 5 && j < 16 && (x + j) % 2 ? 0xd8b868 : T5(P, 0.2 + Math.sin(x * 0.55) * 0.4 - j * 0.012)); }
      for (let k = 0; k < 3; k++) ell(B, 4 + k * 4, g - 1, 2.6, 2, R5(mute(c.rock)), k, 0.3);
    } };
  },
};
