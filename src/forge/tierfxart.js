// 근접 이펙트 그림 (2026-12-20): 무기 티어(1~9)가 오를수록 크고 화려한 칼빛 · 찌르기 · 맞은 자리 · 내려찍기. 게임과 이어 쓰는 곳은 tierfx.js
//   낮은 티어 = 얇은 칼빛 한 줄 · T4 안쪽 줄 · T5 칼끝 반짝임 · T6 바깥 줄과 빛 · T7 고리 · T8 별 터짐 · T9 전부
//   지킬 것: 땅에서 솟는 가시 · 칼날은 없다 (사용자 결정 12/20)
import { TAU, clamp, ease, noise, rand, Rng } from "./pfxcore/math.js";
import { hex, mix, WHITE } from "./pfxcore/color.js";
import { Particles, Lights, P, PF, sparkle, flare, band } from "./pfxcore/sim.js";

const GILT = ["#ffffff", "#fff0b0", "#ffc65a", "#e0702c"];
const STEEL = ["#1a1e2c", "#3a4258", "#66708c", "#98a4bc", "#c8d2e2", "#eef4fa", "#ffffff"].map(hex);
const PAL = { // 무기 종류마다 제 색 (속성 무기는 속성 색)
  sword: ["#1c0f45", "#40209a", "#7a3fe0", "#b27cff", "#dcbcff", "#f6ecff", "#ffffff"],
  greatsword: ["#3a0d12", "#7d1a1c", "#d63a1e", "#ff8a35", "#ffd08a", "#fff2d8", "#ffffff"],
  dual: ["#0c2a4a", "#1a5a90", "#3a9ad0", "#6ccdf4", "#b8ecff", "#ecfbff", "#ffffff"],
  spear: ["#0e2f3a", "#1c6a74", "#38a8a0", "#78dcc8", "#c0f6e8", "#effffa", "#ffffff"],
  hammer: ["#3a2208", "#7a4a14", "#c8862a", "#f4bc4c", "#ffe09a", "#fff6dc", "#ffffff"],
  scythe: ["#2a0a3a", "#5e1a78", "#a03ac0", "#d878f0", "#f0b8ff", "#fdeaff", "#ffffff"],
  gauntlet: ["#3a1010", "#8a2a1c", "#e05a30", "#ff9858", "#ffd0a0", "#fff2e4", "#ffffff"],
};
export const MELEE = (id) => !!PAL[id];
// 낮은 티어는 쇠빛이 섞여 수수하고, 오를수록 제 색이 짙어진다. el5 = 속성 다섯 색 [밝음 → 어둠]
export function palette(id, g, el5) {
  const n = (v) => hex("#" + v.toString(16).padStart(6, "0"));
  const C = el5 ? [n(el5[4]), n(el5[3]), mix(n(el5[3]), n(el5[2]), 0.5), n(el5[2]), n(el5[1]), n(el5[0]), WHITE] : PAL[id].map(hex), q = (1 - (g - 1) / 8) * (el5 ? 0.2 : 0.5);
  const D = C.map((c, i) => mix(c, STEEL[i], q));
  // 티어 색 (tierpow.js와 같은 흐름): 6~8 푸른 흰빛이 점점 · 9 금빛
  return g >= 9 ? D.map((c, i) => mix(c, hex(GOLD7[i]), 0.7)) : g >= 6 ? D.map((c, i) => mix(c, hex(ICE7[i]), (g - 5) * 0.17)) : D;
}
const GOLD7 = ["#3a2408", "#7a4a10", "#b8781c", "#e0a030", "#ffd060", "#fff0b4", "#ffffff"], ICE7 = ["#101a3a", "#24406a", "#4a7ab0", "#78b4e8", "#a8dcff", "#e0f4ff", "#ffffff"];

const onArc = (s, r, a) => {
  const x = Math.cos(a) * r, y = Math.sin(a) * r * s.sy, c = Math.cos(s.rot), n = Math.sin(s.rot);
  return [s.cx + x * c - y * n, s.cy + x * n + y * c];
};
// 초승달: 바깥은 단단한 흰 선, 안쪽은 올올이 빗긴 빛이 하나씩 풀린다. half = "far" | "near" (몸 뒤 · 앞)
function crescent(p, s, t, C, half) {
  const u = t - s.t0, all = s.sweep + s.hold + s.trail;
  if (u < 0 || u > all) return;
  const span = Math.abs(s.a1 - s.a0), dir = Math.sign(s.a1 - s.a0), head = ease.outCubic(clamp(u / s.sweep)) * span;
  const out0 = clamp((u - s.sweep - s.hold) / s.trail), R = s.R * (1 + 0.07 * ease.outCubic(clamp(u / all)));
  const c = Math.cos(s.rot), n = Math.sin(s.rot), B = R + 3;
  p.shade(s.cx - B, s.cy - B, s.cx + B, Math.min(2, s.cy + B), (x, y, out) => {
    if (y > 2) return; // 땅 아래로는 그리지 않는다
    const dx = x - s.cx, dy = y - s.cy, lx = dx * c + dy * n, ly = (-dx * n + dy * c) / s.sy, r = Math.hypot(lx, ly);
    if (r > R + 0.6 || r < R - s.W * 1.5 || (half && ly < 0 !== (half === "far"))) return;
    let a = (dir * (Math.atan2(ly, lx) - s.a0)) % TAU;
    a < 0 && (a += TAU);
    if (a > head) return;
    const v = a / span, w = s.W * Math.pow(Math.sin(Math.PI * Math.pow(clamp(v), 1.7)), 0.7), q = (R - r) / Math.max(0.5, w);
    if (q > 1.35 || w < 0.5) return;
    const strand = rand(Math.floor(r * 1.05), 3, s.seed), torn = noise(r * 0.8, s.seed + 1) * 0.5 + 0.5;
    if (out0 > 0 && v < clamp(out0 * 1.5 - (1 - q) * 0.22 + (torn - 0.5) * 0.5 * Math.min(1, out0 * 4))) return;
    if (q > 0.8 && strand > 0.5) return;
    const edge = R - r;
    if (edge < 1.1) out.c = out0 > 0.55 ? C[5] : WHITE;
    else if (q < 0.34) out.c = strand > 0.45 ? C[5] : C[4];
    else if (q < 0.62) out.c = strand > 0.7 ? C[5] : strand > 0.3 ? C[4] : C[3];
    else out.c = strand > 0.7 ? C[4] : strand > 0.35 ? C[3] : C[2];
    out.a = clamp(v / 0.25) * (q > 1 ? 0.55 : 1) * (q > 0.62 ? 0.85 : 1);
    edge < 5 && ((out.l = C[3]), (out.k = s.lit * 0.3 * (1 - out0)));
  });
  if (s.lit) for (let a = Math.max(0, out0 * span); a < head; a += 0.2) {
    const [x, y] = onArc(s, R - s.W * 0.3, s.a0 + dir * a);
    if (half && Math.sin(s.a0 + dir * a) < 0 !== (half === "far")) continue;
    p.glow(x, y, 4 + s.W * 0.8, C[3], 0.2 * s.lit * (a / span) * (1 - out0));
  }
}
const tipOf = (s) => {
  const [x, y] = onArc(s, s.R - 2, s.a1), [x2, y2] = onArc(s, s.R - 2, s.a1 + Math.sign(s.a1 - s.a0) * 0.06);
  return { x, y, a: Math.atan2(y2 - y, x2 - x) };
};
// 벤 자국: 가운데 흰 길고 얇은 렌즈꼴
function lens(p, x, y, ang, L, W, k, C, lit) {
  if (k <= 0) return;
  const ca = Math.cos(ang), sa = Math.sin(ang), B = L + 2;
  p.shade(x - Math.abs(ca) * B - 4, y - Math.abs(sa) * B - 4, x + Math.abs(ca) * B + 4, y + Math.abs(sa) * B + 4, (px, py, out) => {
    const dx = px - x, dy = py - y, u = (dx * ca + dy * sa) / L, v = Math.abs(-dx * sa + dy * ca), w = W * Math.pow(Math.max(0, 1 - Math.abs(u)), 1.3) * k + 0.35;
    if (Math.abs(u) > 1 || v > w + 1) return;
    (out.c = v < w * 0.55 ? WHITE : v < w ? C[5] : C[3]), (out.a = v > w ? 0.7 * k : 1);
  });
  lit && p.glowLine(x - ca * L * 0.7, y - sa * L * 0.7, x + ca * L * 0.7, y + sa * L * 0.7, 5 + W, C[3], 0.3 * lit * k);
}
const ring = (p, x, r, k, th, C, far) => k < 1 && band(p, x, 0, r * ease.outCubic(k), 0.16, Math.max(1, th * (1 - k)), 1 - k, C.slice(2), (q) => Math.sin(q) < 0 === far);

const CUTS = {
  down: { cx: 5, cy: -19, R: 36, sy: 0.74, rot: -0.5, a0: -2.1, a1: 1.0 },
  up: { cx: 5, cy: -20, R: 37, sy: 0.76, rot: 0.42, a0: 1.9, a1: -1.2 },
  fin: { cx: 4, cy: -18, R: 47, sy: 0.5, rot: -0.2, a0: -2.5, a1: 0.95 },
  land: { cx: 0, cy: -21, R: 43, sy: 0.86, rot: 0, a0: -2.0, a1: 0.55 },
};
// 칼빛 반지름 = 실제 사거리와 같은 비율(칸마다 1.085배), 굵기는 칸마다 1.2배 — 크기는 몸에 붙어 있고 화려함은 굵기 · 겹 · 빛으로 (12/21)
const CREST = (kind) => (o) => {
  const { C, g } = o, k = (g - 1) / 8, K = 0.85 * 1.085 ** (g - 1) * o.len, big = kind === "fin" || kind === "land", c0 = CUTS[kind], R = new Rng(g * 31 + kind.length);
  const A = { ...c0, R: c0.R * K, cy: c0.cy - (K > 1 && kind !== "fin" ? (K - 1) * 10 : 0), W: (big ? 6 : 4.2) * 1.2 ** (g - 1), t0: 0, sweep: big ? 0.065 : 0.055, hold: 0.02 + 0.03 * k, trail: (big ? 0.17 : 0.13) + 0.1 * k, seed: 15 + g, lit: g >= 6 ? 0.5 + (g - 6) * 0.17 : g >= 3 ? 0.3 : 0 };
  const L = [A];
  g >= 4 && L.unshift({ ...A, R: A.R * 0.76, W: A.W * 0.38, t0: 0.02, rot: A.rot + 0.1, trail: A.trail * 0.8, seed: A.seed + 9, lit: 0 });
  g >= 6 && L.push({ ...A, R: A.R * 1.12, W: A.W * 0.2, t0: 0.03, rot: A.rot - 0.07, a0: A.a0 + Math.sign(A.a1 - A.a0) * 0.6, trail: A.trail * 0.9, seed: A.seed + 17, lit: 0 });
  const ps = new Particles({ rng: R, ground: () => 0, sparks: GILT }), lights = new Lights(), tip = tipOf(A), d = Math.sign(A.a1 - A.a0), n = Math.round(big ? 3 + g * 2.6 : 1 + g * 1.4), far = kind === "fin";
  let t = 0, shed = 0, done = !1;
  g >= 6 && lights.add(16, -20, A.R * (0.9 + 0.4 * k), C[3], 0.14 + 0.2 * k, 0.25);
  return {
    dur: A.sweep + A.hold + A.trail + (big ? 0.16 : 0.08), w: A.R * 1.2 + 34, up: A.R * 1.2 + 44,
    step(dt) {
      t += dt;
      while (shed < ease.outCubic(clamp(t / A.sweep)) * n) { // 날이 지난 자리에 남는 알갱이
        const [x, y] = onArc(A, A.R - 1, A.a0 + (A.a1 - A.a0) * (0.3 + (0.7 * shed++) / n)), dx = x - A.cx, dy = y - A.cy, l = Math.hypot(dx, dy) || 1, sp = R.range(15, 40 + 50 * k);
        y < 0 && ps.spawn(g >= 5 && R.chance(0.1 + 0.03 * g) ? P.STAR : P.MOTE, x, y, (dx / l) * sp - (dy / l) * d * 25, (dy / l) * sp * 0.7 + (dx / l) * d * 25, R.range(0.15, 0.3 + 0.25 * k), R.pick(g >= 5 ? [WHITE, C[5], C[4], C[3]] : [C[4], C[3]]), R.range(0.5, 1 + 0.8 * k), 0, far && y < A.cy - 8 ? PF.BACK : 0);
      }
      if (!done && t >= A.sweep * 0.9) {
        done = !0;
        const m = Math.round(big ? 3 + g * 2.4 : (g - 2) * 1.5);
        for (let i = 0; i < m; i++) { const a = (kind === "land" ? -0.9 : tip.a) + R.range(-0.6, 0.6) * (kind === "land" ? 1.6 : 1), sp = R.range(80, 190 + 190 * k); ps.spawn(P.SPARK, kind === "land" ? 34 : tip.x, kind === "land" ? -3 : Math.min(-1, tip.y), Math.cos(a) * sp, Math.sin(a) * sp - 15, R.range(0.1, 0.22 + 0.22 * k)); }
      }
      ps.update(dt), lights.update(dt);
    },
    back(p) { ps.draw(p, "back"), far && L.forEach((s) => crescent(p, s, t, C, "far")), big && g >= 7 && ring(p, kind === "land" ? 26 : 6, A.R * 1.15, clamp(t / 0.34), 3, C, !0); },
    front(p) {
      L.forEach((s) => crescent(p, s, t, C, far ? "near" : void 0));
      big && g >= 7 && ring(p, kind === "land" ? 26 : 6, A.R * 1.15, clamp(t / 0.34), 3, C, !1);
      const q = (t - A.sweep * 0.7) / 0.2;
      g >= 5 && q > 0 && q < 1 && sparkle(p, tip.x, Math.min(-2, tip.y), (big ? 6 : 4) * (0.8 + k) * (1 - q), C[5], C[3], 0.5);
      kind === "land" && g >= 9 && t < 0.2 && flare(p, 34, -4, 30 * (1 - t / 0.2), 1 - t / 0.2, C.slice(2));
      ps.draw(p, "front"), lights.draw(p);
    },
  };
};
// 찌르기 · 주먹: 앞으로 곧게 뻗는 빛. T4부터 위아래 곁줄, T7부터 끝에 고리
const THRUST = (big) => (o) => {
  const { C, g } = o, k = (g - 1) / 8, L = (big ? 40 : 31) * 0.85 * 1.085 ** (g - 1) * o.len, W = (big ? 2.2 : 1.6) + (big ? 5.5 : 4) * k, R = new Rng(g * 17 + (big ? 5 : 0)), ps = new Particles({ rng: R, sparks: GILT }), x0 = 8, y0 = -21, lit = g >= 6 ? 0.5 + (g - 6) * 0.17 : 0, dur = 0.13 + 0.07 * k;
  let t = 0, done = !1;
  return {
    dur: dur + 0.14, w: L * 1.35 + 40, up: 70,
    step(dt) {
      t += dt;
      if (!done) { done = !0; for (let i = 0; i < Math.round((big ? 2 : 0) + g * (big ? 2.2 : 1.3)); i++) { const a = R.range(-0.45, 0.45), sp = R.range(90, 190 + 200 * k); ps.spawn(i % 3 ? P.SPARK : g >= 5 ? P.STAR : P.MOTE, x0 + L * 1.1, y0, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.1, 0.2 + 0.2 * k), R.pick([C[5], C[4], C[3]]), R.range(0.5, 1.2 + k)); } }
      ps.update(dt);
    },
    front(p) {
      const q = clamp(t / dur), o2 = Math.pow(1 - q, 1.3), xx = x0 + L * (0.45 + 0.35 * ease.outCubic(q));
      lens(p, xx, y0, 0, L * 0.62 * (1 - q * 0.4), W, o2, C, lit);
      if (g >= 4) for (const s of [-1, 1]) lens(p, xx - 6, y0 + s * (4 + W), s * 0.05, L * 0.36 * (1 - q * 0.5), W * 0.35, o2 * 0.8, C, 0);
      if (g >= 7 && q < 1) { const r = (4 + (big ? 14 : 9) * ease.outCubic(q)) * (0.7 + 0.5 * k), cx = x0 + L * 0.95; for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU; p.dot(cx + Math.cos(a) * r * 0.35, y0 + Math.sin(a) * r, q < 0.3 ? WHITE : C[4], 1 - q); } }
      g >= 5 && q < 1 && sparkle(p, x0 + L * 1.05, y0, (big ? 7 : 5) * (0.8 + k) * (1 - q), C[5], C[3], 0.5);
      ps.draw(p);
    },
  };
};
// 맞은 자리: 벤 자국 + 불티. 크게 맞힌 타는 T6 십자 · T7 끊어진 고리 · T8 별 터짐
const HIT = (big) => (o) => {
  const { C, g } = o, k = (g - 1) / 8, R = new Rng(g * 13 + (big ? 3 : 0)), L = big ? 20 + 36 * k : 13 + 15 * k, W = big ? 2 + 3.4 * k : 1.4 + 2.2 * k, cut = big ? -0.15 : 0.6, lit = g >= 6 ? 0.5 + (g - 6) * 0.15 : 0, dur = (big ? 0.17 : 0.13) + 0.07 * k, ps = new Particles({ rng: R, sparks: GILT });
  for (let i = 0; i < Math.round(big ? 5 + g * 2.6 : 2 + g * 1.2); i++) { const a = R.range(-0.7, 0.45) - 0.15, sp = R.range(70, (big ? 200 : 150) + 160 * k); ps.spawn(P.SPARK, 0, 0, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.1, (big ? 0.26 : 0.2) + 0.16 * k)); }
  if (g >= 5) for (let i = 0; i < Math.round((g - 3) * (big ? 1.4 : 0.7)); i++) { const a = R.range(-1.4, 0.9), sp = R.range(30, 110); ps.spawn(P.STAR, 0, 0, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.2, 0.45), R.pick([WHITE, C[5], C[4]]), R.range(0.7, 1 + k)); }
  const spikes = Array.from({ length: 8 }, (_, i) => [(i / 8) * TAU + R.range(-0.2, 0.2), R.range(0.55, 1)]);
  let t = 0;
  return {
    dur: dur + 0.12, w: L * 1.2 + 40, up: L + 44, mid: 1,
    step(dt) { (t += dt), ps.update(dt); },
    front(p) {
      const q = clamp(t / dur), s = t / 0.11;
      if (big && g >= 8 && s < 1) for (const [c, m] of [[C[3], 1], [C[5], 0.7], [WHITE, 0.42]]) { const r = (g >= 9 ? 16 : 13) * (1 - s * 0.5) * m, pts = []; spikes.forEach(([a, l]) => pts.push([Math.cos(a) * r * l, Math.sin(a) * r * l], [Math.cos(a + TAU / 16) * r * 0.36, Math.sin(a + TAU / 16) * r * 0.36])); p.poly(pts, c); }
      const sh = Math.min(1, 1.7 * (1 - q)), f = Math.pow(1 - q, 1.4);
      lens(p, 0, 0, cut, L * (0.8 + 0.3 * ease.outCubic(q)) * sh, W, f, C, lit);
      big && g >= 6 && lens(p, 0, 0, cut - 1.7, L * 0.6 * sh, W * 0.65, f, C, 0);
      if (big && g >= 7 && q < 1) { const r = 8 + (12 + 10 * k) * ease.outCubic(q), m = Math.ceil(r * 7); for (let i = 0; i < m; i++) { const a = (i / m) * TAU; Math.sin(a * 7 + 1) < q * 2.2 - 1.1 || p.dot(Math.cos(a) * r, Math.sin(a) * r, q < 0.3 ? WHITE : C[4], 1); } }
      ps.draw(p);
    },
  };
};
// 굽는 차례 = 자주 쓰는 것 먼저. pre = 첫 장에 이미 지나 있을 시간(맞는 순간 화면이 멈추므로 모양이 잡힌 장에서 시작)
export const ART = {
  down: { make: CREST("down"), pre: 0.05 }, up: { make: CREST("up"), pre: 0.05 }, fin: { make: CREST("fin"), pre: 0.055 },
  jab: { make: THRUST(!1), pre: 0.03 }, lunge: { make: THRUST(!0), pre: 0.03 }, hit: { make: HIT(!1), pre: 0.035 }, hitB: { make: HIT(!0), pre: 0.035 }, land: { make: CREST("land"), pre: 0.05 },
};
