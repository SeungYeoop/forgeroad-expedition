// 띠 그림: 칼빛 · 베기 줄 · 광선 · 사슬 · 밧줄 · 땅 금. 게임이 선을 그을 때 이 그림을 선을 따라 씌운다 (forge/fxline.js)
//   가로 = 선을 따라(0 → W, 이어 붙는 것은 이음매 없음) · 세로 = 두께(위 = 앞 날) · 장 = 사라지는 차례 또는 되풀이
import { TAU, clamp, rand, noise } from "../pixelfx/core/math.js";
import { hex, WHITE } from "../pixelfx/core/color.js";
import { sparkle } from "../pixelfx/core/sim.js";

const S = (W, H, n, draw) => ({ n, f: () => { let t = 0; return { meta: { size: [W, H], origin: [0, 0], duration: n / 10 }, update(dt) { t += dt; }, draw(p) { const i = Math.round(t * 10); draw(p, i / n, i, W, H); } }; } });
const per = (x, W, seed, m = 1) => Math.sin((x / W) * TAU * m + seed) * 0.6 + Math.sin((x / W) * TAU * (m * 2 + 1) + seed * 2.7) * 0.4; // 이음매 없는 물결
export const strips = (C) => ({
  // 초승달 칼빛: 앞 날 흰 줄 · 안쪽은 올올이 풀리는 빛 · 꼬리(왼쪽)부터 찢어진다
  blade: S(128, 24, 8, (p, q, i, W, H) => p.shade(0, 0, W, H, (x, y, o) => {
    const u = x / W, v = y / H, row = Math.floor(v * 13), st = rand(row, 3), torn = noise(u * 9 + row * 3.1, row * 0.7);
    if (u < q * 1.25 * (0.45 + 0.95 * torn) * (0.55 + v * 0.75)) return;
    if (v > 0.62 && (st > 0.55 || noise(u * 14, row + 9) < v - 0.45)) return;
    const hot = 1 - q * 0.7;
    o.c = v < 0.12 ? (hot > 0.5 ? WHITE : C[6]) : v < 0.26 ? C[st > 0.5 ? 6 : 5] : v < 0.5 ? C[st > 0.75 ? 6 : st > 0.35 ? 5 : 4] : v < 0.74 ? C[st > 0.4 ? 4 : 3] : C[st > 0.3 ? 3 : 2];
    (o.a = clamp(u / 0.16) * (v > 0.74 ? 0.7 : 1) * 1.1), v < 0.3 && ((o.l = C[4]), (o.k = 0.1 * hot));
  })),
  // 곧은 베기 · 찌르기: 가운데가 희고 올이 갈라지는 줄
  lens: S(96, 15, 6, (p, q, i, W, H) => p.shade(0, 0, W, H, (x, y, o) => {
    const u = x / W, v = Math.abs((y / H) * 2 - 1), row = Math.floor(y), tn = noise(u * 12 + row * 5, row);
    if (v > 0.45 && tn < q * 0.95 + (v - 0.6) * 0.5) return;
    if (q > 0.5 && tn < (q - 0.5) * 1.1) return;
    o.c = v < 0.3 - q * 0.12 ? WHITE : v < 0.55 ? C[6] : v < 0.78 ? C[tn > 0.5 ? 5 : 4] : C[3]; o.a = v > 0.8 ? 0.8 : 1; v < 0.4 && ((o.l = C[4]), (o.k = 0.12));
  })),
  // 흐르는 빛줄기 (굵은 선): 흰 심이 출렁이고 겉이 불길처럼 갈라진다
  beam: S(48, 21, 6, (p, q, i, W, H) => {
    const m = H / 2, sh = q * W;
    p.shade(0, 0, W, H, (x, y, o) => {
      const X = x - sh, c = per(X, W, 1) * 1.4, d = Math.abs(y - m - c), e = 6.6 + per(X, W, y < m ? 2 : 5, 2) * 2.2, core = 1.7 + per(X, W, 4, 2) * 0.9;
      if (d > e) return; o.c = d < core * 0.8 ? WHITE : d < core + 0.9 ? C[6] : d < e * 0.58 ? C[5] : d < e - 1.1 ? C[4] : C[3];
      (o.a = d > e - 1.1 ? 0.75 : 1), (o.l = C[4]), (o.k = 0.08);
    });
    for (let k = 0; k < 5; k++) { const x = (rand(k, 2) * W + sh * (k % 2 ? 2 : 1)) % W, y = m + (rand(k, 3) - 0.5) * 17; p.px(x, y, C[6]), p.px((x + W - 1) % W, y, C[4]); }
  }),
  // 가는 빛줄기: 흰 심 한 줄 + 흐르는 빛 알 + 옅은 둘레
  thin: S(36, 7, 6, (p, q, i, W) => {
    for (let x = 0; x < W; x++) {
      const w = (((x / W - q) % 1) + 1) % 1, b = w > 0.82 ? 2 : w > 0.6 ? 1 : 0;
      p.px(x, 3, b ? WHITE : C[6]);
      for (const d of [-1, 1]) (b === 2 ? p.px(x, 3 + d, C[6]) : p.dot(x, 3 + d, C[4], b ? 0.95 : 0.62)), b && p.dot(x, 3 + d * 2, C[3], b === 2 ? 0.7 : 0.35);
      p.light(x, 3, C[4], 0.2);
    }
  }),
  // 끝이 뾰족한 짧은 획
  dash: S(24, 7, 1, (p, q, i, W) => { for (let x = 0; x < W; x++) { const k = Math.sin(Math.PI * Math.pow((x + 0.5) / W, 0.8)), h = k * 2.4; for (let y = 0; y < 7; y++) { const d = Math.abs(y - 3); d <= h && p.px(x, y, d < h * 0.4 ? WHITE : d < h * 0.8 ? C[6] : C[4]); } } }),
  // 옅은 번짐
  haze: S(32, 21, 1, (p, q, i, W, H) => p.each(0, 0, W, H, (x, y, sx, sy) => { const v = 1 - Math.abs((y / H) * 2 - 1); p.blendPx(sx, sy, C[4], Math.round(v * v * 5) / 5); })),
  // 쇠사슬: 누운 고리와 선 고리가 번갈아 맞물린다
  chain: S(12, 7, 1, (p) => p.sprite([".aaaaa......", "a12221a.aaa.", "a2aaa21a121a", "12a.a322221b", "a3aaa31a332a", "a34443a.aaa.", ".aaaaa......"], { a: "#14161e", b: "#14161e", 1: "#f2f6fb", 2: "#aeb8c8", 3: "#76809a", 4: "#4a5268" }, 0, 0)),
  // 꼰 밧줄 · 가죽
  rope: S(8, 5, 1, (p) => p.sprite(["kkkkkkkk", "abckabck", "bcdbbcdb", "cdkbcdkb", "kkkkkkkk"], { k: "#1c110a", a: "#e0b47c", b: "#b07c48", c: "#84562e", d: "#553419" }, 0, 0)),
  // 땅 금: 검은 틈 안에서 달아오른 속이 비친다
  crack: S(64, 13, 4, (p, q, i, W, H) => {
    for (let x = 0; x < W; x++) {
      const y = 6 + Math.round(per(x, W, 3, 2) * 2 + (rand(x >> 2, 4) - 0.5) * 2), h = 1 + Math.round(rand(x >> 1, 6) * 1.6), gl = 0.5 + 0.5 * Math.sin((x / W) * TAU * 2 + q * TAU);
      for (let k = -h; k <= h; k++) p.px(x, y + k, k === -h ? C[1] : C[0]);
      p.px(x, y, C[gl > 0.6 ? 6 : 5]), h > 1 && p.px(x, y + 1, C[3]), p.light(x, y, C[4], 0.35), rand(x, 11) < 0.12 && (p.px(x, y - h - 1, C[0]), p.px(x + 1, y - h - 2, C[0]));
    }
  }),
  // 뾰족한 조각(가시 · 불혀 · 빛살): 왼쪽 = 밑동, 오른쪽 = 끝. 위 면은 밝고 아래 면은 어둡다
  shard: S(40, 15, 1, (p, q, i, W, H) => p.shade(0, 0, W, H, (x, y, o) => { const u = x / W, v = (y / H) * 2 - 1, e = 1 - u + (rand(x >> 2, v > 0 ? 3 : 4) - 0.5) * 0.14 * (1 - u); if (Math.abs(v) > e) return; const k = v / Math.max(0.05, e); o.c = Math.abs(k) > 0.84 ? C[k < 0 ? 5 : 1] : Math.abs(k + 0.1) < 0.13 ? WHITE : k < 0 ? C[u > 0.7 ? 6 : 5] : C[k > 0.45 ? 2 : 3]; })),
  // 번지는 빛 웅덩이(장판 · 보호막 속): 가장자리가 밝고 안은 비쳐 보인다
  pool: S(48, 48, 6, (p, q) => p.each(0, 0, 48, 48, (x, y, sx, sy) => { const dx = x - 24, dy = y - 24, d = Math.hypot(dx, dy) / 23.5; if (d > 1) return; const w = Math.sin(Math.atan2(dy, dx) * 3 + d * 9 - q * TAU) * 0.5 + 0.5; p.blendPx(sx, sy, C[d > 0.92 ? 6 : w > 0.7 ? 5 : 4], d > 0.92 ? 1 : Math.round((0.35 + d * 0.3 + (w > 0.7 ? 0.25 : 0)) * 8) / 8); })),
  // 안에서 도는 빛 알
  ball: S(28, 28, 6, (p, q) => p.shade(0, 0, 28, 28, (x, y, o) => { const dx = x - 14, dy = y - 14, d = Math.hypot(dx, dy) / 13; if (d > 1) return; const v = Math.sin(Math.atan2(dy, dx) * 2 + d * 5 - q * TAU * 2) * 0.5 + 0.5, hi = Math.hypot(dx + 4.5, dy + 5) < 2.6; o.c = hi ? WHITE : d > 0.9 ? C[2] : d > 0.78 ? C[5] : d < 0.3 ? C[7] : v > 0.66 ? C[6] : v > 0.35 ? C[4] : C[3]; })),
});
// 네 갈래 반짝임 (날 끝 · 눈)
export const star = (R, C) => { let t = 0; const D = 0.3, z = Math.ceil(R * 1.5 + 4); return { meta: { size: [z * 2, z * 2], origin: [z, z], duration: D }, update(dt) { t += dt; }, draw(p) {
  const q = t / D, k = q < 0.3 ? 0.5 + q / 0.6 : 1 - (q - 0.3) / 0.7, L = R * k;
  for (const [a, m] of [[0, 1], [Math.PI / 2, 1], [0.785, 0.45], [2.356, 0.45]]) for (let i = -L * m; i <= L * m; i += 0.5) { const u = Math.abs(i) / (L * m || 1), w = m === 1 ? (1 - u) * Math.max(0.5, R * 0.13) : 0; for (let j = -w; j <= w; j += 0.5) p.px(Math.cos(a) * i - Math.sin(a) * j, Math.sin(a) * i + Math.cos(a) * j, u < 0.35 ? WHITE : u < 0.7 ? C[6] : C[4]); }
  sparkle(p, 0, 0, L * 0.5, WHITE, C[6], 0.4), p.glow(0, 0, R * 1.2, C[4], 0.35 * k);
} }; };
// 빨려드는 빛 (기 모으기): 사방에서 휘어 들어와 가운데 알로 뭉친다
export const charge = (R, C) => { let t = 0; const D = 0.8, z = R + 6; return { meta: { size: [z * 2, z * 2], origin: [z, z], duration: D }, update(dt) { t += dt; }, draw(p) {
  const T = t % D;
  for (let i = 0; i < 18; i++) { const a0 = (T / D + rand(i, 1)) % 1, a = rand(i, 2) * TAU + a0 * 1.6, r = R * (1 - a0 * a0) * (0.7 + rand(i, 3) * 0.3), l = 0.13 + a0 * 0.2; for (let k = 0; k < 5; k++) { const r1 = r + k * 1.3, b = a - k * 0.05; r1 < R && p.dot(Math.cos(b) * r1, Math.sin(b) * r1, C[k < 1 ? 7 : k < 3 ? 6 : 4], (a0 + l) * 3 * (1 - k * 0.15)); } }
  const s = 2.2 + Math.sin((T / D) * TAU * 2) * 0.6; p.circle(0, 0, s + 1.4, C[4]), p.circle(0, 0, s, C[6]), p.circle(0, 0, s * 0.5, WHITE), p.glow(0, 0, R * 0.7, C[4], 0.35), sparkle(p, 0, 0, s + 3, C[6], C[4], 0.2);
} }; };
// 함성 물결: 앞으로 겹겹이 퍼지는 괄호 모양 소리 물결 (오른쪽 · 왼쪽 함께)
export const roar = (R, C) => { let t = 0; const D = 0.55; return { meta: { size: [R * 2 + 16, Math.ceil(R * 1.5) + 12], origin: [R + 8, Math.ceil(R * 0.75) + 6], duration: D }, update(dt) { t += dt; }, draw(p) {
  for (let k = 0; k < 3; k++) { const q = (t - k * 0.085) / 0.36; if (q <= 0 || q >= 1) continue; const r = 8 + (R - 8) * (1 - (1 - q) ** 2.2), w = (1 - q) * R * 0.09 + 1; for (const d of [1, -1]) for (let a = -0.72; a <= 0.72; a += 0.6 / r) { const e = 1 - Math.abs(a) / 0.72, br = rand(Math.floor((a + 1) * 14), k); if (br < q * 0.85) continue; for (let o = 0; o <= w * e; o += 0.6) p.px(d * Math.cos(a) * (r - o), Math.sin(a) * (r - o) * 0.95, o < 0.7 ? (q < 0.4 ? WHITE : C[6]) : o < w * 0.5 ? C[5] : C[3]); } }
} }; };
// 몸을 감고 오르는 기운 (버프): 앞뒤로 솟는 불꽃 올
export const aura = (C) => { let t = 0; const D = 0.8; return { meta: { size: [52, 60], origin: [26, 54], duration: D }, update(dt) { t += dt; }, draw(p) {
  const T = (t % D) / D;
  for (let i = 0; i < 22; i++) { const a = (T + rand(i, 1)) % 1, x0 = (rand(i, 2) - 0.5) * 34, y = -a * (22 + rand(i, 3) * 24), x = x0 * (1 - a * 0.35) + Math.sin(a * 7 + i) * 2.4, h = (3 + rand(i, 4) * 6) * (1 - a), e = Math.abs(x0) / 17; if (e < 0.3 && a < 0.6) continue; for (let k = 0; k < h; k++) p.dot(x + Math.sin((a + k * 0.03) * 7 + i) * 0.6, y - k, C[k < h * 0.35 ? 6 : k < h * 0.7 ? 5 : 3], 1.5 - a); }
  const n = 60; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = 0.5 + 0.5 * Math.sin(a * 3 + T * TAU); p.dot(Math.cos(a) * 18, Math.sin(a) * 4, C[b > 0.7 ? 6 : 4], 0.25 + b * 0.8); }
  p.glow(0, -6, 20, C[4], 0.16);
} }; };
