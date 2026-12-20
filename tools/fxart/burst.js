// 속성 터짐: 속성마다 몸통이 다르다 (불덩이 · 얼음 결정 · 번개 매듭 · 독 물방울 · 검은 알 · 빛살 · 돌 조각 · 바람 날 · 마력 고리 · 피)
//   R = 반지름, C = 8단계 색, 가운데가 원점
import { TAU, clamp, ease, Rng, rand, noise2 } from "../pixelfx/core/math.js";
import { hex, mix, WHITE } from "../pixelfx/core/color.js";
import { Particles, Bits, Lights, P, PF, B, sparkle, flare, band } from "../pixelfx/core/sim.js";
import { bolt, forks } from "../pixelfx/core/shapes.js";

const out = (q) => ease.outCubic(clamp(q));
// 끊어지며 퍼지는 고리
function ring(p, r, w, c, q, seed, sy = 1) {
  if (q >= 1 || r < 2) return;
  const n = Math.ceil(r * 7);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, cut = rand(Math.floor(a * 3.2 + seed), 5, seed);
    if (cut < q * 1.35 - 0.3) continue;
    for (let o = 0; o < w * (1 - q) + 0.5; o += 0.6) p.dot(Math.cos(a) * (r - o), Math.sin(a) * (r - o) * sy, o < 0.6 ? c[0] : c[1], 1.3 - q);
  }
}
// 뾰족한 별 (첫 두세 장)
function pop(p, r, C, q, seed, n = 8) {
  if (q >= 1) return;
  const R = new Rng(seed), a0 = R.range(0, TAU), L = Array.from({ length: n }, () => R.range(0.55, 1));
  for (const [c, m] of [[C[4], 1], [C[6], 0.72], [WHITE, 0.45]]) {
    const pts = [], rr = r * (1 - q * 0.6) * m;
    L.forEach((l, i) => { const a = a0 + (i / n) * TAU, b = a + TAU / n / 2; pts.push([Math.cos(a) * rr * l, Math.sin(a) * rr * l], [Math.cos(b) * rr * 0.34, Math.sin(b) * rr * 0.34]); });
    p.poly(pts, c);
  }
  p.glow(0, 0, r * 1.5, C[4], 0.35 * (1 - q));
}
const BODY = {
  fire(o) {
    const { R, C, rg, ps } = o, n = Math.round(7 + R * 0.6);
    for (let i = 0; i < n; i++) { const a = rg.range(0, TAU), d = rg.range(0, R * 0.35), sp = rg.range(1.2, 4.2) * R; ps.spawn(P.FIRE, Math.cos(a) * d, Math.sin(a) * d, Math.cos(a) * sp, Math.sin(a) * sp * 0.85 - R * 0.6, rg.range(0.2, 0.46), 0, R * rg.range(0.12, 0.26), rg.range(0, 0.05), rg.chance(0.45) ? PF.SMOKES : 0); }
    for (let i = 0; i < 3 + R * 0.25; i++) { const a = rg.range(-Math.PI, 0.2), sp = rg.range(3, 8) * R; ps.spawn(P.SPARK, 0, 0, Math.cos(a) * sp, Math.sin(a) * sp, rg.range(0.25, 0.5)); }
    return (p, t) => (pop(p, R * 0.75, C, t / 0.09, 3), t > 0.05 && ring(p, R * (0.75 + 0.5 * out((t - 0.05) / 0.2)), R * 0.04 + 0.6, [C[6], C[3]], (t - 0.05) / 0.2 + 0.15, 2));
  },
  ice(o) {
    const { R, C, rg, ps, bits } = o, n = R < 14 ? 6 : 8, S = Array.from({ length: n }, (_, i) => [(i / n) * TAU + rg.range(-0.22, 0.22) + 0.2, R * rg.range(0.62, 1.12), R * rg.range(0.1, 0.17) + 0.8]);
    let broke = !1;
    return (p, t) => {
      const g = out(t / 0.09), die = clamp((t - 0.2) / 0.12);
      if (t > 0.2 && !broke) { broke = !0; for (const [a, l] of S) for (let i = 0; i < 2 + R / 12; i++) { const d = l * rg.range(0.2, 0.95), sp = rg.range(25, 70) + R; bits.add({ kind: B.SHARD, x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 25, a, va: rg.range(-9, 9), s: rg.range(2, 3 + R * 0.12), c: rg.pick([C[4], C[5], C[6]]), g: 0.35, life: rg.range(0.2, 0.42) }); } for (let i = 0; i < R * 0.4; i++) ps.spawn(P.FLAKE, rg.range(-R, R) * 0.6, rg.range(-R, R) * 0.6, rg.range(-25, 25), rg.range(-20, 15), rg.range(0.2, 0.4), C[6]); }
      t < 0.2 && R > 12 && p.disc(0, 0, R * 0.75 * g, C[3], 0.3);
      if (die < 1) for (const [a, l, w] of S) { // 모난 결정: 밝은 면 · 어두운 면 · 흰 끝
        const L = l * g * (1 - die * 0.5), x = Math.cos(a), y = Math.sin(a), nx = -y * w * (1 - die), ny = x * w * (1 - die), k = L * 0.38;
        p.tri(0, 0, x * k + nx, y * k + ny, x * L, y * L, C[2]), p.tri(0, 0, x * k + nx * 0.8, y * k + ny * 0.8, x * L, y * L, C[5]);
        p.tri(0, 0, x * k - nx, y * k - ny, x * L, y * L, C[3]);
        p.line(0, 0, x * L, y * L, (u) => (u > 0.55 ? WHITE : C[6]));
      }
      pop(p, R * 0.5, C, t / 0.1, 5, 6), ring(p, R * (0.3 + 0.85 * out(t / 0.26)), 1.5, [C[6], C[3]], t / 0.26, 8);
      t < 0.2 && p.glow(0, 0, R * 1.2, C[3], 0.3 * (1 - t / 0.2));
    };
  },
  lightning(o) {
    const { R, C, rg, ps } = o, n = R < 14 ? 4 : R < 22 ? 5 : 7;
    for (let i = 0; i < 4 + R * 0.4; i++) { const a = rg.range(0, TAU), sp = rg.range(4, 10) * R; ps.spawn(P.SPARK, 0, 0, Math.cos(a) * sp, Math.sin(a) * sp, rg.range(0.12, 0.32)); }
    return (p, t) => {
      const q = t / 0.36, k = Math.floor(t / 0.045), g = out(t / 0.06);
      if (q < 1) for (let i = 0; i < n; i++) {
        const r = new Rng(i * 31 + k * 7 + 5), a = (i / n) * TAU + i * 0.7 + r.range(-0.25, 0.25), l = R * r.range(0.65, 1.2) * g;
        if (q > 0.45 && r.next() < (q - 0.45) * 1.8) continue;
        const path = bolt(r, 0, 0, Math.cos(a) * l, Math.sin(a) * l, { jag: 0.34, depth: R < 14 ? 3 : 4 });
        for (const pts of [path, ...(R > 14 ? forks(r, path, { count: 2, len: R * 0.4 }) : [])]) { if (q < 0.6) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0]]) p.polyline(pts.map(([x, y]) => [x + dx, y + dy]), pts === path ? C[4] : C[2]); p.polyline(pts, q < 0.6 && pts === path ? WHITE : C[q < 0.6 ? 5 : 2]); }
        p.glowLine(0, 0, Math.cos(a) * l, Math.sin(a) * l, 5, C[2], 0.3 * (1 - q));
      }
      pop(p, R * 0.6, C, t / 0.12, 4 + k, 7), ring(p, R * (0.3 + 0.8 * out(t / 0.2)), 1, [C[6], C[2]], t / 0.2, 6);
    };
  },
  poison(o) {
    const { R, C, rg } = o, D = Array.from({ length: Math.round(7 + R * 0.4) }, () => { const a = rg.range(-Math.PI * 0.98, 0.05), v = R * rg.range(1.6, 4.4); return { vx: Math.cos(a) * v * 0.8, vy: Math.sin(a) * v, r: R * rg.range(0.07, 0.2) + 0.7, L: rg.range(0.3, 0.56) }; });
    const bub = Array.from({ length: Math.round(2 + R * 0.16) }, () => ({ x: rg.range(-R, R) * 0.65, y: rg.range(-R, R) * 0.4, r: rg.range(1.6, 2 + R * 0.1), d: rg.range(0.1, 0.3) }));
    return (p, t) => {
      const q = t / 0.3, rr = R * (0.35 + 0.5 * out(q));
      t < 0.5 && p.disc(0, 0, R * (0.5 + 0.5 * out(t / 0.4)), C[3], 0.26 * (1 - t / 0.5));
      if (q < 1) p.shade(-R, -R, R, R, (x, y, s) => { const d = Math.hypot(x, y) / rr, a = Math.atan2(y, x), w = 0.8 + 0.25 * Math.sin(a * 5 + 1) + 0.15 * Math.sin(a * 9); if (d > w || d < q * 1.25 * w) return; s.c = d > w - 0.16 ? C[1] : y < -x * 0.4 && d > w - 0.36 ? C[6] : d > w * 0.6 ? C[4] : C[3]; });
      for (const b of D) { const u = t / b.L; if (u >= 1) continue; const x = b.vx * t * (1 - u * 0.3), y = b.vy * t + 190 * t * t, r = b.r * (1 - u * 0.65); p.circle(x, y, r + 0.7, C[1]), p.circle(x, y, r, C[4]), p.px(x - r * 0.4, y - r * 0.4, C[7]); }
      for (const b of bub) { const u = (t - b.d) / 0.26; if (u <= 0 || u >= 1) continue; const y = b.y - u * R * 0.5; u < 0.8 ? (p.ring(b.x, y, b.r, 1, C[5]), p.px(b.x - 1, y - 1, WHITE)) : [0, 1.57, 3.14, 4.71].forEach((a) => p.px(b.x + Math.cos(a) * b.r * 1.5, y + Math.sin(a) * b.r * 1.5, C[6])); }
      pop(p, R * 0.45, C, t / 0.07, 9), p.glow(0, 0, R * 1.2, C[3], 0.24 * clamp(1 - t / 0.35));
    };
  },
  dark(o) {
    const { R, C, rg, ps } = o, BLK = hex("#050109");
    for (let i = 0; i < 5 + R * 0.35; i++) { const a = rg.range(0, TAU), sp = rg.range(1.5, 4.5) * R; ps.spawn(i % 2 ? P.MOTE : P.SMOKE, Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, Math.cos(a) * sp, Math.sin(a) * sp, rg.range(0.25, 0.5), i % 2 ? C[5] : C[1], i % 2 ? 1 : R * 0.15, 0.05); }
    return (p, t) => {
      const g = out(t / 0.1), die = clamp((t - 0.22) / 0.2), r = R * 0.52 * g * (1 - die);
      for (let k = 0; k < 5; k++) for (let v = 0; v < 1; v += 0.02) { // 감겨 드는 다섯 갈래
        const a = k * (TAU / 5) + v * 2.1 + t * 9, d = r + (R * 1.15 * (1 - die * 0.6) - r) * v, w = (1 - v) * R * 0.09 + 0.4;
        if (t > 0.44 || v > 1.15 - t * 2) continue;
        for (let j = -w; j <= w; j++) p.dot(Math.cos(a) * (d + j), Math.sin(a) * (d + j), v < 0.3 ? C[5] : v < 0.6 ? C[4] : C[2], 1.25 - v);
      }
      if (r > 1) p.circle(0, 0, r + 1.6, C[5]), p.circle(0, 0, r + 0.6, C[3]), p.circle(0, 0, r, BLK), p.arc(0, 0, r + 1.6, 1.4, 3.3, 5.2, WHITE);
      t > 0.3 && t < 0.42 && flare(p, 0, 0, R * 0.7 * (1 - (t - 0.3) / 0.12), 1, C.slice(3));
      ring(p, R * (0.4 + 0.75 * out(t / 0.3)), 1.5, [C[6], C[3]], t / 0.3, 4), p.glow(0, 0, R * 1.3, C[3], 0.34 * clamp(1 - t / 0.45));
    };
  },
  light(o) {
    const { R, C, rg, ps } = o;
    for (let i = 0; i < 4 + R * 0.35; i++) { const a = rg.range(0, TAU), sp = rg.range(1, 4) * R; ps.spawn(P.STAR, Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, Math.cos(a) * sp, Math.sin(a) * sp, rg.range(0.25, 0.5), rg.pick([C[5], C[6]]), rg.chance(0.35) ? 2 : 0.8); }
    const ray = Array.from({ length: 14 }, (_, i) => [(i / 14) * TAU + rg.range(-0.1, 0.1), rg.range(0.7, 1.2)]);
    return (p, t) => {
      const q = t / 0.34;
      if (q < 1) for (const [a, l] of ray) { const r0 = R * (0.2 + 0.75 * out(q)), r1 = Math.max(r0, R * l * (0.55 + 0.6 * out(q * 1.5))); p.line(Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1, (u) => (u < 0.4 ? C[6] : C[4]), 1.25 - q); }
      q < 0.7 && flare(p, 0, 0, R * 1.45 * (1 - q), 1 - q, C.slice(2));
      pop(p, R * 0.8, C, t / 0.13, 12, 10), t > 0.07 && ring(p, R * (0.6 + 0.5 * out((t - 0.07) / 0.28)), 0.8, [C[6], C[4]], (t - 0.07) / 0.28 + 0.1, 7);
      p.glow(0, 0, R * 1.35, C[4], 0.34 * clamp(1 - t / 0.32));
    };
  },
  earth(o) {
    const { R, C, rg, ps, bits } = o;
    for (let i = 0; i < 4 + R * 0.3; i++) { const a = rg.range(-Math.PI, 0), sp = rg.range(2.6, 6) * R; bits.add({ kind: B.CHUNK, x: 0, y: 0, vx: Math.cos(a) * sp * 0.75, vy: Math.sin(a) * sp, a: rg.range(0, 6), va: rg.range(-10, 10), s: R * rg.range(0.06, 0.15) + 0.9, ramp: C.slice(0, 7), g: 0.6, life: rg.range(0.32, 0.6) }); }
    for (let i = 0; i < 6 + R * 0.3; i++) { const a = rg.range(0, TAU), sp = rg.range(1.5, 4) * R; ps.spawn(P.DUST, Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2, Math.cos(a) * sp, Math.sin(a) * sp * 0.7, rg.range(0.3, 0.55), rg.pick([C[2], C[3], C[4]]), R * rg.range(0.16, 0.3)); }
    return (p, t) => (pop(p, R * 0.8, C, t / 0.11, 6, 7), t > 0.06 && ring(p, R * (0.7 + 0.45 * out((t - 0.06) / 0.2)), 0.8, [C[6], C[4]], (t - 0.06) / 0.2 + 0.3, 5, 0.8));
  },
  wind(o) {
    const { R, C, rg } = o, W = Array.from({ length: R < 14 ? 4 : 6 }, (_, i) => ({ a: i * 2.2 + rg.range(0, 0.5), r: R * rg.range(0.45, 1.05), w: R * rg.range(0.1, 0.19) + 0.9, d: rg.range(0, 0.07), sy: rg.range(0.55, 1) }));
    const lf = Array.from({ length: Math.round(2 + R * 0.16) }, () => [rg.range(0, TAU), rg.range(0.6, 1.2), rg.range(3, 6)]);
    return (p, t) => {
      for (const s of W) { // 감겨 도는 바람 날
        const u = clamp((t - s.d) / 0.38); if (u <= 0 || u >= 1) continue;
        const r = s.r * (0.5 + 0.6 * out(u)), span = 2.3 * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.15)), a0 = s.a + u * 5.5;
        for (let v = 0; v < 1; v += 0.6 / (r * 2 + 1)) { const a = a0 + v * span, w = s.w * Math.sin(Math.PI * v) * (1 - u * 0.6); for (let j = 0; j <= w; j += 0.6) p.dot(Math.cos(a) * (r - j), Math.sin(a) * (r - j) * s.sy, j < 0.7 ? C[7] : j < w * 0.5 ? C[5] : C[3], j < 0.7 ? 1 : 1.2 - u); }
      }
      for (const [a, k, sp] of lf) { const u = t / 0.5; if (u > 1) continue; const b = a + u * sp * 0.5, r = R * k * out(u); p.line(Math.cos(b) * r, Math.sin(b) * r * 0.8, Math.cos(b + 0.12) * (r + 2), Math.sin(b + 0.12) * (r + 2) * 0.8, u < 0.5 ? C[5] : C[3]); }
      pop(p, R * 0.42, C, t / 0.08, 2, 6), p.glow(0, 0, R * 1.1, C[3], 0.2 * clamp(1 - t / 0.3));
    };
  },
  arcane(o) {
    const { R, C, rg, ps } = o, S = Array.from({ length: R < 14 ? 4 : 7 }, (_, i) => [i * 0.9 * 2.4, R * rg.range(0.55, 1.05), 0.08 + i * 0.035]);
    for (let i = 0; i < 4 + R * 0.4; i++) { const a = rg.range(0, TAU), sp = rg.range(1.5, 5) * R; ps.spawn(P.MOTE, 0, 0, Math.cos(a) * sp, Math.sin(a) * sp, rg.range(0.2, 0.45), rg.pick([C[5], C[4], WHITE])); }
    return (p, t) => {
      const q = t / 0.36, r = R * (0.3 + 0.65 * out(t / 0.2));
      if (q < 1) { // 눈금이 돌며 퍼지는 마법 고리
        const n = 12, rot = t * 4;
        ring(p, r, 1.6, [WHITE, C[4]], q * 0.85, 3), ring(p, r * 0.66, 1, [C[5], C[3]], q, 9);
        for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; q < 0.8 && p.line(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, Math.cos(a) * r * (i % 3 ? 0.84 : 0.95), Math.sin(a) * r * (i % 3 ? 0.84 : 0.95), i % 3 ? C[3] : C[6]); }
      }
      for (const [a, d, t0] of S) { const u = (t - t0) / 0.16; u > 0 && u < 1 && sparkle(p, Math.cos(a) * d, Math.sin(a) * d, (1 + R * 0.14) * Math.sin(Math.PI * u), C[6], C[4], 0.35); }
      pop(p, R * 0.6, C, t / 0.11, 7, 8), p.glow(0, 0, R * 1.3, C[3], 0.36 * clamp(1 - t / 0.36));
    };
  },
  phys(o) {
    const { R, C, rg } = o, D = Array.from({ length: Math.round(8 + R * 0.5) }, () => { const a = rg.range(0, TAU), v = R * rg.range(2, 6); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - R * 0.7, L: rg.range(0.22, 0.48), s: rg.chance(0.35) ? 1 : 0 }; });
    const sp = Array.from({ length: 9 }, (_, i) => [(i / 9) * TAU + rg.range(-0.2, 0.2), rg.range(0.5, 1)]);
    return (p, t) => {
      const q = t / 0.2;
      if (q < 1) for (const [c, m] of [[C[2], 1], [C[3], 0.7]]) { const pts = []; sp.forEach(([a, l]) => { const r = R * (0.5 + 0.5 * out(q * 1.6)) * (1 - q * 0.5) * l * m; pts.push([Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + 0.35) * r * 0.36, Math.sin(a + 0.35) * r * 0.36]); }); p.poly(pts, c); }
      for (const b of D) { const u = t / b.L; if (u >= 1) continue; const x = b.vx * t * (1 - u * 0.35), y = b.vy * t + 170 * t * t, l = Math.hypot(b.vx, b.vy) || 1, k = 3 * (1 - u); p.line(x - (b.vx / l) * k, y - (b.vy / l) * k, x, y, u < 0.4 ? C[4] : C[3]); b.s && p.px(x + 1, y, C[3]), b.s && p.px(x, y + 1, C[2]); }
      pop(p, R * 0.4, C, t / 0.07, 1, 6);
    };
  },
};
const ITS = { fire: 1, ice: 1, lightning: 1, poison: 1, dark: 1, light: 1, earth: 1, wind: 1, arcane: 1, phys: 1 };
export const EL_LIST = Object.keys(ITS);
// 섞인 속성: 앞 속성의 몸통을 섞인 색으로 + 조금 늦게 작은 둘째 터짐
export function make({ el, R, pal, el2, pal2, fire }) {
  const C = pal.map(hex), dur = 0.6, rg = new Rng(el.length * 37 + R + (el2 ? el2.length * 11 : 0)), ps = new Particles({ seed: R + 3, sparks: [C[7], C[6], C[4], C[3]] }), bits = new Bits(), lights = new Lights();
  const body = BODY[el]({ R, C, rg, ps, bits }), sub = el2 && make({ el: el2, R: Math.round(R * 0.58), pal: pal2 });
  let t = 0;
  return {
    meta: { size: [Math.ceil(R * 4 + 34), Math.ceil(R * 4 + 34)], origin: [Math.ceil(R * 2 + 17), Math.ceil(R * 2 + 17)], duration: dur },
    update(dt) { (t += dt), ps.update(dt), bits.update(dt), lights.update(dt), t > 0.09 && sub?.update(dt); },
    draw(p) { ps.draw(p, "back"), body(p, t), bits.draw(p), ps.draw(p, "front"), lights.draw(p), t > 0.09 && sub?.draw(p); },
  };
}
