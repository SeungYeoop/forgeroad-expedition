// 물리 타격 · 칼빛 · 먼지 · 고리. 색을 입혀 쓰는 것(옛 anim 자리)은 강철색으로 굽는다
import { TAU, clamp, ease, Rng, rand, noise } from "../pixelfx/core/math.js";
import { hex, WHITE } from "../pixelfx/core/color.js";
import { Particles, Bits, P, B, sparkle, flare, band } from "../pixelfx/core/sim.js";

const out = (q) => ease.outCubic(clamp(q));
const one = (size, origin, D, f) => { let t = 0; const o = f(); return { meta: { size, origin, duration: D }, update(dt) { (t += dt), o.step?.(dt); }, draw(p) { o.draw(p, t); } }; };
// 초승달 칼빛: 바깥 흰 선 · 안쪽은 올올이 풀리는 빛 · 꼬리부터 찢어지며 사라진다
export function blade(p, s, u, C) {
  if (u <= 0 || u >= 1) return;
  const span = Math.abs(s.a1 - s.a0), dir = Math.sign(s.a1 - s.a0), head = out(u / 0.3) * span, gone = clamp((u - 0.34) / 0.66), R = s.R * (1 + 0.06 * out(u)), B2 = R + 2, sy = s.sy ?? 1;
  p.shade(-B2, -B2, B2, B2, (x, y, o) => {
    const ly = y / sy, r = Math.hypot(x, ly); if (r > R + 0.5 || r < R - s.W * 1.5) return;
    let a = (dir * (Math.atan2(ly, x) - s.a0)) % TAU; a < 0 && (a += TAU); if (a > head) return;
    const v = a / span, w = s.W * Math.pow(Math.sin(Math.PI * Math.pow(clamp(v), 1.6)), 0.7), q = (R - r) / Math.max(0.5, w); if (q > 1.35 || w < 0.5) return;
    const st = rand(Math.floor(r * 1.1), 3, s.seed ?? 1), torn = noise(r * 0.8, 4) * 0.5 + 0.5;
    if (gone > 0 && v < gone * 1.5 - (1 - q) * 0.22 + (torn - 0.5) * 0.5 * Math.min(1, gone * 4)) return;
    if (q > 0.8 && st > 0.5) return;
    o.c = R - r < 1.1 ? WHITE : q < 0.34 ? (st > 0.45 ? C[6] : C[5]) : q < 0.62 ? (st > 0.7 ? C[6] : st > 0.3 ? C[5] : C[4]) : st > 0.5 ? C[4] : C[3];
    o.a = clamp(v / 0.2) * (q > 1 ? 0.55 : 1), R - r < 4 && ((o.l = C[4]), (o.k = 0.12 * (1 - gone)));
  });
}
const tip = (s) => [Math.cos(s.a1) * (s.R - 1), Math.sin(s.a1) * (s.R - 1) * (s.sy ?? 1)];
// fx_slash · fx_heavy · fx_twin · fx_spin 자리
export const swing = (C, L, D, rg0 = 3) => { const M = Math.max(...L.map((s) => s.R)); return one([Math.ceil(M * 2 + 36), Math.ceil(M * 2 + 36)], [Math.ceil(M + 18), Math.ceil(M + 18)], D, () => {
  const rg = new Rng(rg0), ps = new Particles({ seed: 4, sparks: [WHITE, C[6], C[5], C[4]] }); let t = 0; const done = new Set();
  return { step(dt) { t += dt; L.forEach((s, i) => { if (t > (s.t ?? 0) + s.d * 0.22 && !done.has(i)) { done.add(i); const [x, y] = tip(s), a = s.a1 + (Math.sign(s.a1 - s.a0) * Math.PI) / 2; for (let k = 0; k < 4 + s.W * 0.7; k++) { const b = a + rg.range(-0.7, 0.7), v = rg.range(60, 190); ps.spawn(k % 3 ? P.SPARK : P.STAR, x, y, Math.cos(b) * v, Math.sin(b) * v, rg.range(0.1, 0.26), C[6], 1); } } }); ps.update(dt); },
    draw(p) { for (const s of L) { const u = (t - (s.t ?? 0)) / s.d; blade(p, s, u, C); const q = (u - 0.2) / 0.35, [x, y] = tip(s); q > 0 && q < 1 && sparkle(p, x, y, (2 + s.W * 0.35) * (1 - q), C[6], C[4], 0.3); } ps.draw(p); } };
}); };
// 벤 자국 렌즈
export function lens(p, x, y, ang, L, W, k, C) {
  if (k <= 0) return; const ca = Math.cos(ang), sa = Math.sin(ang), b = L + 2;
  p.shade(x - b, y - b, x + b, y + b, (px, py, o) => { const dx = px - x, dy = py - y, u = (dx * ca + dy * sa) / L, v = Math.abs(-dx * sa + dy * ca), w = W * Math.pow(Math.max(0, 1 - Math.abs(u)), 1.3) * k + 0.35; if (Math.abs(u) > 1 || v > w + 1) return; (o.c = v < w * 0.5 ? WHITE : v < w ? C[6] : C[4]), (o.a = v > w ? 0.7 * k : 1); });
}
export const stab = (C, L, W, n, D = 0.22) => one([Math.ceil(L * 2 + 40), 60], [Math.ceil(L + 14), 30], D, () => {
  const rg = new Rng(7), ps = new Particles({ seed: 2, sparks: [WHITE, C[6], C[5], C[4]] }); for (let i = 0; i < n; i++) { const a = rg.range(-0.5, 0.5), v = rg.range(80, 260); ps.spawn(P.SPARK, L * 0.6, 0, Math.cos(a) * v, Math.sin(a) * v, rg.range(0.08, 0.2)); }
  return { step: (dt) => ps.update(dt), draw(p, t) { const q = clamp(t / (D * 0.8)), k = Math.pow(1 - q, 1.2); lens(p, L * (0.1 + 0.3 * out(q)), 0, 0, L * 0.85 * (1 - q * 0.35), W, k, C); for (const s of [-1, 1]) lens(p, L * (-0.1 + 0.25 * out(q)), s * (W + 3), s * 0.04, L * 0.45 * (1 - q * 0.5), W * 0.3, k * 0.8, C); q < 0.8 && sparkle(p, L * 0.85, 0, (3 + W) * (1 - q), C[6], C[4], 0.4); ps.draw(p); } };
});
// 맞은 불꽃: 별 터짐 + 앞으로 튀는 불티 (오른쪽으로 친 것)
export const spark = (C, R, n, D = 0.26) => one([Math.ceil(R * 6 + 30), Math.ceil(R * 5 + 30)], [Math.ceil(R * 2.6 + 15), Math.ceil(R * 2.5 + 15)], D, () => {
  const rg = new Rng(5), ps = new Particles({ seed: 6, sparks: [WHITE, C[6], C[5], C[4]] }); for (let i = 0; i < n; i++) { const a = rg.chance(0.7) ? rg.range(-0.8, 0.6) : rg.range(0, TAU), v = rg.range(6, 20) * R; ps.spawn(P.SPARK, 0, 0, Math.cos(a) * v, Math.sin(a) * v, rg.range(0.1, 0.24)); }
  const S = Array.from({ length: 8 }, (_, i) => [(i / 8) * TAU + rg.range(-0.2, 0.2), rg.range(0.5, 1)]);
  return { step: (dt) => ps.update(dt), draw(p, t) { const q = t / 0.11; if (q < 1) for (const [c, m] of [[C[4], 1], [C[6], 0.7], [WHITE, 0.45]]) { const pts = [], r = R * 1.5 * (1 - q * 0.6) * m; S.forEach(([a, l]) => pts.push([Math.cos(a) * r * l, Math.sin(a) * r * l], [Math.cos(a + 0.39) * r * 0.32, Math.sin(a + 0.39) * r * 0.32])); p.poly(pts, c); } q < 1 && p.glow(0, 0, R * 2.4, C[4], 0.35 * (1 - q)); const k = clamp((t - 0.03) / 0.16), m = Math.ceil(R * 12); if (k > 0 && k < 1) for (let i = 0; i < m; i++) { const a = (i / m) * TAU, r = R * (0.7 + 1.1 * out(k)); rand(Math.floor(a * 3), 4) > k * 1.2 && p.dot(Math.cos(a) * r, Math.sin(a) * r, C[5], 1.3 - k); } ps.draw(p); } };
});
// 땅 충격: 납작한 고리(뒤 · 앞 한 장에) + 흙먼지 + 돌 조각. 솟는 가시 없음
export const slam = (C, R, D = 0.6, body = 1) => one([Math.ceil(R * 2.6 + 30), Math.ceil(R * 1.2 + 34)], [Math.ceil(R * 1.3 + 15), Math.ceil(R * 1.2 + 24)], D, () => {
  const rg = new Rng(R), ps = new Particles({ seed: 3, ground: () => 0, sparks: [WHITE, C[6], C[5], C[4]] }), bits = new Bits({ ground: () => 0 }), E = ["#3a322a", "#4e443a", "#665a4c", "#84745f"].map(hex);
  for (let i = 0; i < R * 0.42; i++) { const d = rg.chance(0.5) ? 1 : -1, v = rg.range(0.6, 3.4) * R; ps.spawn(P.DUST, d * rg.range(0, R * 0.25), -rg.range(1, 4), d * v, -rg.range(2, R * 0.7), rg.range(0.28, 0.58), rg.pick(E), rg.range(0.08, 0.17) * R + 1.2, 0, 0); }
  for (let i = 0; i < R * 0.2 * body; i++) { const a = rg.range(-2.5, -0.6), v = rg.range(80, 130 + R * 3); bits.add({ kind: B.CHUNK, x: rg.range(-4, 4), y: -2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: rg.range(0, 6), va: rg.range(-9, 9), s: rg.range(1.2, 1.6 + R * 0.04), ramp: ["#17120e", ...["#3a322a", "#5a4e42", "#84745f", "#b8a68c"]], g: 0.75, bounce: 0.3, life: rg.range(0.3, D) }); }
  for (let i = 0; i < R * 0.25 * body; i++) { const a = rg.range(-2.7, -0.44), v = rg.range(90, 150 + R * 5); ps.spawn(P.SPARK, 0, -2, Math.cos(a) * v, Math.sin(a) * v, rg.range(0.14, 0.34)); }
  return { step: (dt) => (ps.update(dt), bits.update(dt)), draw(p, t) { const q = clamp(t / 0.3), r = R * (0.25 + 0.95 * out(q)); ps.draw(p, "back"), q < 1 && (band(p, 0, 0, r, 0.2, Math.max(1, R * 0.1 * (1 - q)), 1 - q * 0.9, C.slice(3)), t > 0.05 && band(p, 0, 0, r * 0.62, 0.2, 1, 0.8 - q, C.slice(2, 6))); const f = t / 0.1; if (f < 1 && body) { const n = 9, pts = []; for (let i = 0; i <= n; i++) { const a = -Math.PI + (i / n) * Math.PI, m = R * 0.55 * (1 - f * 0.5); pts.push([Math.cos(a) * m * (0.6 + rand(i, 3) * 0.5), Math.sin(a) * m * (0.6 + rand(i, 5) * 0.5)]); i < n && pts.push([Math.cos(a + 0.17) * m * 0.36, Math.sin(a + 0.17) * m * 0.36]); } p.poly(pts, C[5]), p.poly(pts.map(([x, y]) => [x * 0.6, y * 0.6]), WHITE); } f < 1 && p.glow(0, 0, R * 0.8, C[4], 0.3 * (1 - f)), bits.draw(p), ps.draw(p, "front"); } };
});
// 흙먼지만
export const dust = (R, D = 0.55) => one([Math.ceil(R * 3 + 20), Math.ceil(R * 1.3 + 14)], [Math.ceil(R * 1.5 + 10), Math.ceil(R * 1.3 + 8)], D, () => {
  const rg = new Rng(R + 1), ps = new Particles({ seed: 3, ground: () => 0 }), E = ["#3a322a", "#4a4036", "#5e5246", "#76684f"].map(hex);
  for (let i = 0; i < 5 + R * 0.55; i++) { const d = i % 2 ? 1 : -1, v = rg.range(0.8, 4) * R; ps.spawn(P.DUST, d * rg.range(0, 4), -rg.range(0, 3), d * v, -rg.range(1, R * 0.9), rg.range(0.25, D), rg.pick(E), rg.range(0.1, 0.2) * R + 1); }
  return { step: (dt) => ps.update(dt), draw: (p) => ps.draw(p) };
});
// 고리 충격파 (색을 입힌다)
export const ringWave = (C, R, D = 0.36) => one([Math.ceil(R * 2 + 12), Math.ceil(R * 2 + 12)], [Math.ceil(R + 6), Math.ceil(R + 6)], D, () => ({ draw(p, t) {
  const q = clamp(t / D), r = R * (0.22 + 0.78 * out(q)), w = Math.max(0.6, Math.min(3, R * 0.05) * (1 - q)), n = Math.ceil(r * 7);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, cut = rand(Math.floor(a * 9), 6); if (cut < q * 1.5 - 0.55) continue; for (let o = 0; o <= w; o += 0.6) p.dot(Math.cos(a) * (r - o), Math.sin(a) * (r - o), o < 0.6 ? C[cut > 0.75 ? 6 : 5] : C[4], (o < 0.6 ? 0.95 : 0.5) - q * 0.7); }
  p.glowRing(0, 0, r, 4 + w, C[4], 0.26 * (1 - q));
} }));
