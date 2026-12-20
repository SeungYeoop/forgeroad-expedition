// 티어 이펙트 그림: 이펙트 위에 얹는 빛 (g = 티어 2~9, 티어마다 따로 굽는다). 한 티어 오를 때마다 크기 · 수가 늘고 모양이 하나씩 더해진다 — 게임은 forge/fxtier.js가 튼다
//   crown = 터질 때 · orbit = 날아가는 것 둘레(되풀이) · cast = 쓰는 사람 발밑 · rim = 장판 둘레(되풀이)
import { TAU, clamp, ease, rand } from "../pixelfx/core/math.js";
import { WHITE } from "../pixelfx/core/color.js";
import { sparkle } from "../pixelfx/core/sim.js";

const out = (q) => ease.outCubic(clamp(q)), cos = Math.cos, sin = Math.sin;
const mk = (w, h, ox, oy, D, draw) => { let t = 0; return { meta: { size: [Math.ceil(w), Math.ceil(h)], origin: [Math.ceil(ox), Math.ceil(oy)], duration: D }, update(dt) { t += dt; }, draw(p) { draw(p, t / D, t); } }; };
// 점선 타원 고리: gap = 빈 칸 비율, gone = 흩어진 비율
function hoop(p, r, sy, c, rot = 0, seg = 0, gone = 0, seed = 1) {
  const n = Math.ceil(TAU * r * 1.1);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (seg && ((i / n) * seg) % 1 > 0.62) continue; if (gone > 0 && rand(i >> 1, seed) < gone) continue; p.px(cos(a + rot) * r, sin(a + rot) * r * sy, c); }
}
// 바깥으로 가늘어지는 빛살
function spike(p, a, r0, r1, w, C, sy = 1) {
  const L = r1 - r0; if (L < 2) return;
  for (let s = 0; s <= L; s += 0.6) { const u = s / L, h = w * (u < 0.25 ? u * 4 : 1 - (u - 0.25) / 0.75), r = r0 + s; for (let k = -h; k <= h; k += 0.7) p.px(cos(a) * r - sin(a) * k, (sin(a) * r + cos(a) * k) * sy, u > 0.8 ? C[6] : C[Math.abs(k) < h * 0.3 ? 5 : Math.abs(k) < h * 0.66 ? 4 : 3]); }
}
// 룬 글자 하나 (3 × 5)
const GLY = ["101110101011101", "010111010101010", "111100111001111", "101010111010101", "110101011101100", "011110011010111"];
const glyph = (p, x, y, i, c) => { const G = GLY[i % GLY.length]; for (let k = 0; k < 15; k++) G[k] === "1" && p.px(x - 1 + (k % 3), y - 2 + Math.floor(k / 3), c); };

// 터질 때: 2 불티 · 3 둘레 빛 · 4 물결 고리 · 5 빛살 · 6 바깥 고리 · 7 룬 원진 · 8 겹 원진과 오르는 빛 · 9 금빛 왕관
export const crown = (g, R, C) => { const z = R * (g >= 9 ? 1.85 : g >= 7 ? 1.6 : g >= 5 ? 1.45 : 1.2) + 8; return mk(z * 2, z * 2, z, z, 0.26 + g * 0.05, (p, q) => {
  const o = out(q * 1.3), gg = clamp((q - 0.45) / 0.55);
  for (let i = 0, n = 2 + g * 2; i < n; i++) { const a = (i / n) * TAU + rand(i, 2) * 0.7, v = 0.7 + rand(i, 3) * 0.6, r = R * (0.3 + (0.5 + g * 0.07) * o * v), l = R * (0.18 + g * 0.025) * (1 - q) * v; for (let s = 0; s < l; s += 0.7) p.px(cos(a) * (r - s), sin(a) * (r - s), s < 1.5 ? WHITE : C[s < l * 0.5 ? 6 : 4]); }
  g >= 3 && p.glow(0, 0, R * (0.45 + 0.05 * g), C[4], (0.05 + 0.014 * g) * (1 - q));
  if (g >= 4) { const k = clamp(q / 0.6), r = R * (0.3 + (0.55 + g * 0.05) * out(k)); for (let a = 0; a < TAU; a += 0.8 / r) { const w = (1 - k) * R * (0.04 + g * 0.011) * (0.35 + 0.65 * Math.abs(sin(a * 1.5 + 1))); for (let m = 0; m < w; m++) p.px(cos(a) * (r - m), sin(a) * (r - m), C[m < 1 ? 5 : m < w * 0.6 ? 4 : 3]); } }
  if (g >= 5) { const n = 2 * g - 3; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (rand(i, 21) - 0.5) * 0.75, L = (0.3 + g * 0.06) + rand(i, 22) * (0.4 + g * 0.06), d = rand(i, 23) * 0.14, u = clamp((q - d) / (1 - d)); u > 0 && spike(p, a, R * (0.12 + 0.95 * L * out(u * 0.9) * u), R * (0.2 + L * out(u * 2.2)), (1 - u) * (0.5 + R * (0.006 * g) * (0.6 + rand(i, 24))), C); } }
  if (g >= 6) { const k = clamp((q - 0.08) / 0.7); k > 0 && k < 1 && (hoop(p, R * (0.45 + (0.6 + g * 0.06) * out(k)), 1, C[5], k, 6 + g, k * 0.9, 4), g >= 8 && hoop(p, R * (0.45 + (0.6 + g * 0.06) * out(k)) - 2, 1, C[3], -k, 6 + g, k, 11)); }
  if (g >= 7) {
    const r = R * (0.75 + 0.2 * out(q * 3)), w = q * 1.3; hoop(p, r, 1, C[5], w, 9, gg, 5); g >= 8 && hoop(p, r - 5, 1, C[4], -w, 7, gg, 6);
    for (let i = 0, n = g >= 8 ? 8 : 6; i < n; i++) { const a = (i / n) * TAU + w; gg < 0.75 && glyph(p, cos(a) * (r - 2.5), sin(a) * (r - 2.5), i, gg > 0.4 ? C[4] : WHITE); }
  }
  if (g >= 8) for (let i = 0; i < 14; i++) { const u = clamp(q * 1.5 - rand(i, 8) * 0.5), x = (rand(i, 9) - 0.5) * R * 1.9; u > 0 && u < 1 && (p.px(x, R * 0.5 - u * R * 1.4, WHITE), p.px(x, R * 0.5 - u * R * 1.4 + 1, C[5]), p.px(x, R * 0.5 - u * R * 1.4 + 2, C[4])); }
  if (g >= 9) {
    for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * 0.27 + (rand(i + 5, 31) - 0.5) * 0.16, L = 1.65 - Math.abs(i) * 0.17 + (rand(i + 5, 32) - 0.5) * 0.3; spike(p, a, R * (0.55 + gg * 0.7), R * (0.6 + (L - 0.6) * out((q - 0.06) * 2.6)), (1 - q) * (2 + R * 0.06), C); }
    const k = clamp((q - 0.18) / 0.6); k > 0 && k < 1 && (hoop(p, R * (0.5 + 1.2 * out(k)), 1, C[6], 0, 5, k * 0.8, 9), hoop(p, R * (0.5 + 1.2 * out(k)) - 1.5, 1, C[5], 0, 5, k, 8));
    for (let i = 0; i < 11; i++) { const a = rand(i, 12) * TAU, r = R * (0.5 + rand(i, 13) * 0.9), u = (q * 1.5 + rand(i, 14)) % 1; sparkle(p, cos(a) * r, sin(a) * r + q * 5, (1 + R * 0.07) * sin(u * Math.PI) * (1 - gg * 0.5), WHITE, C[5], 0); }
  }
}); };

// 날아가는 것 둘레: 2 빛 알 하나 · 한 티어마다 알과 꼬리가 늘고 · 5 기울어짐 · 6 고리 · 8 겹 고리 · 9 십자 별빛
export const orbit = (g, R, C) => { const z = R + 12; return mk(z * 2, z * 2, z, z, 0.8, (p, q) => {
  const n = [0, 0, 1, 2, 2, 3, 4, 5, 6, 8][g], tail = 3 + g;
  g >= 6 && (hoop(p, R, 0.4, C[4], q * TAU, 14), hoop(p, R - 1, 0.4, C[3], q * TAU, 14));
  g >= 8 && hoop(p, R + 3, 0.4, C[5], -q * TAU, 10);
  for (let i = 0; i < n; i++) { const a0 = q * TAU + (i / n) * TAU, tilt = g >= 9 ? (i % 2 ? 0.7 : -0.7) : g >= 5 ? (i % 2 ? 0.3 : -0.3) : 0; for (let k = tail; k >= 0; k--) { const a = a0 - k * 0.11, x0 = cos(a) * R, y0 = sin(a) * R * 0.42, x = x0 * cos(tilt) - y0 * sin(tilt), y = x0 * sin(tilt) + y0 * cos(tilt), c = k === 0 ? WHITE : C[k < tail * 0.3 ? 6 : k < tail * 0.6 ? 5 : 4]; p.px(x, y, c); k < (g >= 7 ? 3 : g >= 4 ? 2 : 1) && (p.px(x + 1, y, C[5]), p.px(x, y + 1, C[5]), p.px(x, y - 1, C[6])); } }
  if (g >= 9) { const s = R * (0.8 + 0.25 * sin(q * TAU * 2)); for (const [a, m] of [[0, 1], [Math.PI / 2, 0.8]]) for (let r = -s * m; r <= s * m; r++) Math.abs(r) > R * 0.35 && p.px(cos(a) * r, sin(a) * r, C[Math.abs(r) > s * m * 0.75 ? 4 : 6]); }
  p.glow(0, 0, R, C[4], 0.02 * g);
}); };

// 쓰는 사람 발밑: 원이 티어마다 넓어지고 오르는 빛이 많고 높아진다 · 4 안쪽 원 · 6 끊기지 않는 원 · 7 룬 · 8 빛기둥 둘 · 9 셋 + 퍼지는 금빛 원
export const cast = (g, C) => { const R = 8 + g * 4.5, sy = 0.27, H = 14 + g * 5.5; return mk(R * 2 + 24, H + R * sy + 18, R + 12, H + 8, 0.3 + g * 0.06, (p, q) => {
  const o = out(q * 2), gg = clamp((q - 0.5) / 0.5), r = R * (0.4 + 0.6 * o);
  hoop(p, r, sy, C[5], q, g >= 6 ? 0 : 10, gg, 2), g >= 3 && hoop(p, r - 1, sy, C[3], q, g >= 6 ? 0 : 10, gg, 3);
  g >= 4 && hoop(p, r * 0.68, sy, C[4], -q * 2, 8, gg, 4);
  if (g >= 7) for (let i = 0, n = g >= 8 ? 10 : 8; i < n; i++) { const a = (i / n) * TAU + q * 1.5; gg < 0.8 && glyph(p, cos(a) * r * 0.84, sin(a) * r * 0.84 * sy, i, gg > 0.4 ? C[4] : C[6]); }
  for (let i = 0, n = g * 3; i < n; i++) { const u = clamp(q * 1.45 - rand(i, 5) * 0.45); if (u <= 0 || u >= 1) continue; const a = rand(i, 6) * TAU, x = cos(a) * R * (0.4 + rand(i, 7) * 0.6), y = sin(a) * R * sy - u * H * (0.5 + rand(i, 8) * 0.5), l = (1 + g * 0.8) * (1 - u); for (let s = 0; s < l; s++) p.px(x, y + s, s < 1 ? WHITE : C[s < l / 2 ? 6 : 4]); }
  if (g >= 8) { g >= 9 && hoop(p, R * (0.5 + 0.8 * out(q * 1.4)), sy, C[5], 0, 0, q, 7); for (const s of [-1, 1]) for (let k = 0; k < (g >= 9 ? 3 : 2); k++) { const L = H * (0.9 - k * 0.2) * out(q * 2.2) * (1 - gg); for (let y = 0; y < L; y++) { const u = y / L, x = s * (R * (0.62 + k * 0.2) + sin(u * 2.6) * (5 + k * 4)), w = (1 - u) * 1.6; for (let j = 0; j <= w; j++) p.px(x + s * j, -y, j ? C[3] : u > 0.75 ? C[3] : C[5]); } } }
}); };

// 장판 둘레(되풀이): 4 두 겹 · 7 룬 · 오르는 빛이 티어마다 늘고 높아진다
export const rim = (g, R, C) => mk(R * 2 + 14, R * 0.5 + 34, R + 7, R * 0.24 + 28, 1.2, (p, q) => {
  hoop(p, R, 0.2, C[g >= 5 ? 6 : 5], (q * TAU) / 12, 12), g >= 4 && hoop(p, R - 4, 0.2, C[4], (-q * TAU) / 8, 8), g >= 8 && hoop(p, R + 3, 0.2, C[3], (q * TAU) / 6, 6);
  if (g >= 7) for (let i = 0; i < 8; i++) { const a = ((i + q) / 8) * TAU; glyph(p, cos(a) * R * 0.86, sin(a) * R * 0.86 * 0.2 - 3, i, sin(a) > 0 ? WHITE : C[5]); }
  for (let i = 0, n = g * 2 + 1; i < n; i++) { const u = (q + rand(i, 1)) % 1, a = rand(i, 2) * TAU, x = cos(a) * R * 0.95, y = sin(a) * R * 0.2 - u * (4 + g * 2.6), l = (g * 0.6) * (1 - u); for (let s = 0; s < l; s++) p.px(x, y + s, s ? C[4] : g >= 9 && i % 2 ? WHITE : C[6]); }
});
