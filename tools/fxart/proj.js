// 날아가는 것 · 바닥 장판 · 바위. 모두 이음매 없이 되풀이된다 (cycle = 주기마다 똑같이 태어나는 알갱이)
//   발사체는 오른쪽을 보고, 머리가 원점. s = 크기 (머리 반지름)
import { TAU, clamp, Rng, rand, noise } from "../pixelfx/core/math.js";
import { hex, WHITE, mix } from "../pixelfx/core/color.js";
import { cycle } from "../pixelfx/core/particles.js";
import { bolt } from "../pixelfx/core/shapes.js";
import { sparkle, crystal } from "../pixelfx/core/sim.js";

const loop = (size, origin, D, draw) => { let t = 0; return { meta: { size, origin, duration: D, loop: true }, update(dt) { t += dt; }, draw(p) { draw(p, t % D); } }; };
const box = (s, L) => [[Math.ceil(L + s * 4 + 12), Math.ceil(s * 8 + 14)], [Math.ceil(L + s + 4), Math.ceil(s * 4 + 7)]];
// 흔들리는 꼬리: 뒤로 갈수록 가늘고 어둡다
function tail(p, t, D, L, w, C, wob = 1, lo = 2) {
  for (let x = 0; x < L; x++) {
    const u = x / L, oy = Math.sin(u * 8 - (t / D) * TAU * 2) * u * w * 0.6 * wob, h = w * Math.pow(1 - u, 0.8) * (0.8 + 0.3 * Math.sin(u * 15 - (t / D) * TAU * 3));
    for (let y = -h; y <= h; y++) { const k = Math.abs(y) / Math.max(0.6, h), i = Math.round(6 - u * 3.4 - k * 2); p.dot(-x, oy + y, C[Math.max(lo, i)], 1.5 - u * 1.25 - k * 0.25); }
  }
}
const motes = (p, t, D, n, L, s, C, sp = 1) => cycle(t, D, n, 7, (r) => r.range(0.2, 0.45), (a, l, r) => { const u = a / l, y = r.range(-1, 1) * s * 1.3; p.dot(-u * L * r.range(0.6, 1.15) * sp - s * 0.5, y * (1 + u * 0.7), C[u < 0.4 ? 6 : u < 0.7 ? 5 : 4], 1.3 - u); });
export const PROJ = {
  poison: (s, C) => { const L = s * 5; return loop(...box(s, L), 0.5, (p, t) => { // 일렁이는 독 방울 + 떨어지는 물방울
    tail(p, t, 0.5, L, s * 0.75, C, 1.5);
    cycle(t, 0.5, 7, 3, 0.32, (a, l, r) => { const u = a / l, x = -r.range(0.3, 1) * L - u * s, y = r.range(-0.5, 0.5) * s + u * u * s * 2.2, q = s * 0.26 * (1 - u * 0.6); p.circle(x, y, q + 0.6, C[2]), p.circle(x, y, q, C[4]); });
    const w = Math.sin((t / 0.5) * TAU) * 0.12;
    p.ellipse(0, 0, s * (1.08 + w) + 1, s * (1 - w) + 1, C[1]), p.ellipse(0, 0, s * (1.08 + w), s * (1 - w), (d, a) => (d > 0.72 ? C[3] : Math.sin(a + 0.8) < -0.2 ? C[6] : C[4])), p.circle(-s * 0.2, s * 0.3, s * 0.22, C[6]), p.circle(s * 0.3, -s * 0.36, Math.max(0.6, s * 0.2), WHITE);
    p.glow(0, 0, s * 2.6, C[3], 0.3);
  }); },
  lightning: (s, C) => { const L = s * 6; return loop(...box(s, L), 0.4, (p, t) => { // 들쭉날쭉한 번개 화살
    const k = Math.floor(t / 0.05), r = new Rng(k * 13 + 4);
    for (let j = 0; j < 3; j++) { const pts = bolt(r, -L * (j ? r.range(0.5, 0.9) : 1), r.range(-1, 1) * s * (j ? 1.2 : 0.3), 0, 0, { jag: 0.26, depth: 4 }); if (!j) for (const d of [-1, 1]) p.polyline(pts.map(([x, y]) => [x, y + d]), C[4]); p.polyline(pts, j ? C[2] : WHITE); p.glowLine(-L * 0.7, 0, 0, 0, s * 1.4, C[2], 0.14); }
    const pts = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, q = s * (i % 2 ? 0.75 : r.range(1.15, 1.75)); pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
    p.poly(pts, C[4]), p.circle(0, 0, s * 0.85, C[6]), p.circle(0, 0, s * 0.5, WHITE), p.glow(0, 0, s * 3, C[2], 0.5);
    motes(p, t, 0.4, 5, L, s, C);
  }); },
  dark: (s, C) => { const L = s * 5.4, BLK = hex("#050109"); return loop(...box(s, L), 0.6, (p, t) => { // 검은 알 + 보라 테 + 감기는 줄기
    tail(p, t, 0.6, L, s * 1.05, C.map((c, i) => C[Math.max(0, i - 2)]), 1.3, 1);
    for (let k = 0; k < 3; k++) for (let v = 0; v < 1; v += 0.05) { const a = (t / 0.6) * TAU + k * (TAU / 3) + v * 2.2, d = s * (1.05 + v * 0.95); p.dot(Math.cos(a) * d - v * v * s * 1.4, Math.sin(a) * d * 0.9, v < 0.4 ? C[6] : C[4], 1.2 - v); }
    p.circle(0, 0, s + 1, C[4]), p.circle(0, 0, s, C[2]), p.circle(0.3, 0.3, s * 0.82, BLK), p.arc(0, 0, s + 1, 1.2, 3.5, 5.3, WHITE), p.glow(0, 0, s * 2.8, C[3], 0.45);
    motes(p, t, 0.6, 6, L, s, C);
  }); },
  light: (s, C) => { const L = s * 6.5; return loop(...box(s, L), 0.5, (p, t) => { // 곧은 빛 창
    for (let x = -L; x <= s * 1.6; x++) { const u = (x + L) / (L + s * 1.6), h = s * 0.62 * Math.pow(u, 1.4) * (u > 0.86 ? (1 - u) / 0.14 : 1); for (let y = -h; y <= h; y++) { const k = Math.abs(y) / Math.max(0.5, h); p.dot(x, y, k < 0.4 && u > 0.4 ? WHITE : k < 0.7 ? C[6] : C[4], u * 2); } }
    for (const d of [-1, 1]) for (let i = 0; i < s * 1.7; i++) p.dot(-s * 0.4 - i * 0.8, d * (i * 0.75 + 0.5), i < s ? C[5] : C[4]); // 날개
    const g = ((t / 0.5) * 1.3 - 0.15) * L; p.dot(-L + g, 0, WHITE), p.glowLine(-L * 0.6, 0, s, 0, s * 1.5, C[4], 0.3);
    sparkle(p, s * 1.1, 0, s * (0.75 + 0.25 * Math.sin((t / 0.5) * TAU)), C[6], C[4], 0.45), motes(p, t, 0.5, 6, L, s, C);
  }); },
  earth: (s, C) => { const L = s * 4; return loop(...box(s, L), 0.6, (p, t) => { // 구르는 바위 + 먼지
    cycle(t, 0.6, 9, 5, 0.42, (a, l, r) => { const u = a / l; p.disc(-s * 0.5 - u * L * r.range(0.5, 1.1), r.range(-0.7, 0.7) * s, s * r.range(0.25, 0.5) * (1 + u * 0.6), C[3], 0.55 * (1 - u)); });
    cycle(t, 0.6, 5, 2, 0.4, (a, l, r) => { const u = a / l; p.rect(-s - u * L, r.range(-0.8, 0.8) * s + u * u * s, 2, 2, C[4]); });
    rock(p, s, C, (t / 0.6) * TAU, 2);
  }); },
  wind: (s, C) => { const L = s * 3.4; return loop([Math.ceil(L + s * 4 + 12), Math.ceil(s * 8 + 14)], [Math.ceil(L + s * 2 + 4), Math.ceil(s * 4 + 7)], 0.4, (p, t) => { // 초승달 바람 날
    const R = s * 2.3, cx = -R * 0.72, B = R + 2;
    p.shade(cx - B, -B, cx + B, B, (x, y, o) => { const a = Math.atan2(y, x - cx), d = Math.hypot(x - cx, y); if (Math.abs(a) > 1.35 || d > R) return; const w = s * 1.05 * Math.pow(Math.cos((a / 1.35) * 1.5708), 0.8), v = (R - d) / Math.max(0.5, w); if (v > 1) return; o.c = v < 0.18 ? WHITE : v < 0.42 ? C[6] : v < 0.7 ? C[5] : C[3]; o.l = C[4]; o.k = 0.12; });
    for (let j = 0; j < 4; j++) { const y = (j - 1.5) * s * 0.95, off = ((t / 0.4 + rand(j, 3)) % 1) * s * 1.6; p.line(-L * 0.35 - off - s * 1.8, y, -s * 0.5 - off, y, (u) => C[u > 0.6 ? 6 : u > 0.3 ? 4 : 3], (u) => u * 1.3); }
  }); },
  arcane: (s, C) => { const L = s * 6; return loop(...box(s, L), 0.6, (p, t) => { // 별 심 혜성 + 감는 고리
    tail(p, t, 0.6, L, s * 0.8, C);
    for (const b of [0, Math.PI]) for (let x = 0; x < L * 0.9; x++) { const a = (x / L) * 9 - (t / 0.6) * TAU + b, u = x / L; p.dot(-x, Math.sin(a) * s * (1.25 - u * 0.5), Math.cos(a) > 0 ? C[6] : C[3], 1.2 - u); }
    p.circle(0, 0, s + 0.8, C[3]), p.circle(0, 0, s, C[5]), p.circle(0.3, 0, s * 0.6, WHITE), p.glow(0, 0, s * 3, C[3], 0.45), sparkle(p, 0, 0, s * 1.8, C[6], C[4], 0.2), motes(p, t, 0.6, 7, L, s, C);
  }); },
  phys: (s, C) => { const L = s * 6; return loop(...box(s, L), 0.4, (p, t) => { tail(p, t, 0.4, L, s * 0.6, C, 0.5), p.ellipse(0, 0, s * 1.3, s * 0.7, (d) => (d < 0.5 ? WHITE : C[5])), motes(p, t, 0.4, 5, L, s, C); }); },
};
// 모난 바위: 왼쪽 위에서 빛을 받는다 (돌아도 빛은 그대로)
export function rock(p, s, C, rot, seed) {
  const k = 8, rad = (a) => { const f = (((a - rot) / TAU) * k) % k, v = f < 0 ? f + k : f, i = Math.floor(v), u = v - i; return s * (0.82 + 0.3 * (rand(i, seed) * (1 - u) + rand((i + 1) % k, seed) * u)); };
  p.shade(-s * 1.2 - 1, -s * 1.2 - 1, s * 1.2 + 1, s * 1.2 + 1, (x, y, o) => {
    const a = Math.atan2(y, x), d = Math.hypot(x, y), r = rad(a); if (d > r + 0.8) return;
    if (d > r - 0.2) return void (o.c = C[0]);
    const c = Math.cos(-rot), n = Math.sin(-rot), lx = x * c - y * n, ly = x * n + y * c, facet = rand(Math.floor((Math.atan2(ly, lx) + 4) * 1.6), seed + 3) * 0.5, lit = (-x * 0.7 - y) / (s * 1.3) + facet - 0.2 + (noise(lx * 0.5 + 20, seed) + noise(ly * 0.5, seed + 2)) * 0.12;
    o.c = lit > 0.62 ? C[6] : lit > 0.3 ? C[5] : lit > -0.05 ? C[4] : lit > -0.4 ? C[3] : C[2];
  });
  for (let i = 0; i < 3; i++) { const a = rot + i * 2.2, b = a + 0.7; p.line(Math.cos(a) * s * 0.25, Math.sin(a) * s * 0.25, Math.cos(b) * s * 0.75, Math.sin(b) * s * 0.75, C[1]); }
}
export const rockSheet = (s, C) => { const z = Math.ceil(s * 1.3 + 3); return loop([z * 2, z * 2], [z, z], 0.1, (p) => rock(p, s, C, 0.4, 5)); };

// ── 바닥 장판: 너비 W, 원점 = 바닥 가운데 ──
const FB = (W, up, D, draw) => loop([W + 10, up + 8], [W / 2 + 5, up + 2], D, draw);
const edge = (x, W) => clamp((W / 2 - Math.abs(x)) / (W * 0.16));
export const FIELD = {
  fire: (W, C) => FB(W, 30, 0.8, (p, t) => {
    for (let x = -W / 2; x < W / 2; x++) p.dot(x, rand(x | 0, 4) < 0.4 ? 1 : 0, C[rand(x | 0, Math.floor(t * 10)) < 0.5 ? 3 : 2], edge(x, W) * 1.6);
    cycle(t, 0.8, Math.round(W * 1.5), 4, (r) => r.range(0.28, 0.55), (a, l, r) => { const x0 = r.range(-0.5, 0.5) * W, e = edge(x0, W), u = a / l, x = x0 + Math.sin(a * 13 + x0) * 1.6, y = -u * r.range(12, 30) * (0.4 + e * 0.6), q = (r.range(2, 4) * (0.4 + 0.6 * e)) * (1 - u); p.circle(x, y, q, C[Math.max(1, Math.round(6.3 - u * 5.6))]), u < 0.6 && p.glow(x, y, q * 2.4 + 2, C[3], 0.1); });
    cycle(t, 0.8, 5, 9, 0.6, (a, l, r) => { const u = a / l; p.dot(r.range(-0.4, 0.4) * W + Math.sin(a * 9) * 2, -8 - u * 20, C[u < 0.5 ? 6 : 4], 1.3 - u); });
  }),
  ice: (W, C) => FB(W, 18, 1.6, (p, t) => {
    for (let x = -W / 2; x < W / 2; x++) { const e = edge(x, W); p.dot(x, -1, C[6], e * 2), p.dot(x, 0, C[4], e * 2), p.dot(x, 1, C[2], e * 1.5), rand(x | 0, 8) < 0.4 && p.dot(x, -2, C[7], e); }
    for (let i = 0, n = Math.round(W / 8); i < n; i++) { const x = ((i + 0.5) / n - 0.5) * W * 0.94 + rand(i, 2) * 3, e = edge(x, W); crystal(p, x, 0, (3 + rand(i, 5) * 8) * (0.4 + e * 0.6), 3 + rand(i, 6) * 2, (rand(i, 7) - 0.5) * 5, C, { glint: ((t / 1.6 + i * 0.13) % 1) * 1.6 }); }
    cycle(t, 1.6, Math.round(W / 9), 3, 0.9, (a, l, r) => { const u = a / l; p.disc(r.range(-0.5, 0.5) * W + u * 6, -2 - u * 5, 2.5 + u * 3, C[5], 0.16 * Math.sin(Math.PI * u)); });
    p.glow(0, 0, W * 0.4, C[3], 0.1);
  }),
  lightning: (W, C) => FB(W, 18, 0.8, (p, t) => {
    const k = Math.floor(t / 0.08);
    for (let i = 0, n = Math.max(2, Math.round(W / 18)); i < n; i++) { if (rand(i, k, 2) < 0.35) continue; const r = new Rng(i * 17 + k), x = ((i + 0.5) / n - 0.5) * W * 0.9, w = r.range(8, 16), pts = bolt(r, x - w / 2, 0, x + w / 2, r.range(-9, 0), { jag: 0.5, depth: 4 }); p.polyline(pts.map(([a, b]) => [a, b + 1]), C[2]), p.polyline(pts, r.chance(0.5) ? WHITE : C[5]), p.glowLine(x - w / 2, 0, x + w / 2, -3, 6, C[2], 0.28); }
    for (let x = -W / 2; x < W / 2; x++) rand(x | 0, k) < 0.5 && p.dot(x, 0, C[rand(x | 0, k, 4) < 0.2 ? 6 : 2], edge(x, W));
  }),
  poison: (W, C) => FB(W, 18, 1.6, (p, t) => {
    p.ellipse(0, 0.5, W / 2, 4, (d) => (d > 0.9 ? C[1] : d > 0.72 ? C[3] : C[2])), p.ellipse(0, -0.5, W * 0.42, 2.4, (d, a) => (Math.sin(a) < -0.3 && d > 0.6 ? C[5] : C[4]));
    cycle(t, 1.6, Math.round(W / 6), 6, 0.6, (a, l, r) => { const u = a / l, x = r.range(-0.42, 0.42) * W, q = r.range(1.4, 3.4) * Math.min(1, u * 2); u < 0.8 ? (p.circle(x, -q * 0.6, q + 0.6, C[2]), p.circle(x, -q * 0.6, q, C[4]), p.px(x - q * 0.4, -q - 0.5, C[7])) : [-1, 0, 1].forEach((d) => p.px(x + d * 3, -3 - (u - 0.8) * 20 + Math.abs(d), C[6])); });
    cycle(t, 1.6, Math.round(W / 12), 8, 1, (a, l, r) => { const u = a / l; p.disc(r.range(-0.4, 0.4) * W + Math.sin(a * 3) * 3, -3 - u * 13, 2 + u * 3.5, C[3], 0.28 * Math.sin(Math.PI * u)); });
    p.glow(0, 0, W * 0.42, C[3], 0.14);
  }),
  dark: (W, C) => FB(W, 24, 1.2, (p, t) => {
    p.ellipse(0, 0.5, W / 2, 4, (d) => (d > 0.88 ? C[3] : d > 0.7 ? C[1] : C[0]));
    for (let i = 0, n = Math.round(W / 9); i < n; i++) { const x = ((i + 0.5) / n - 0.5) * W * 0.84, H = (7 + rand(i, 3) * 11) * (0.5 + 0.5 * edge(x, W)) * (0.75 + 0.25 * Math.sin((t / 1.2) * TAU + i)); for (let y = 0; y < H; y++) { const u = y / H, xx = x + Math.sin(u * 4 + (t / 1.2) * TAU + i * 1.7) * 3 * u; p.px(xx, -y, u > 0.8 ? C[5] : C[2]), u < 0.6 && (p.px(xx + 1, -y, C[1]), p.px(xx - 1, -y, C[3])); } }
    cycle(t, 1.2, Math.round(W / 8), 5, 0.8, (a, l, r) => { const u = a / l; p.dot(r.range(-0.45, 0.45) * W, -u * 20, C[u < 0.5 ? 6 : 4], 1.3 - u); });
    p.glow(0, -2, W * 0.42, C[2], 0.26);
  }),
  light: (W, C) => FB(W, 26, 1.2, (p, t) => {
    const n = Math.ceil(W * 2.4); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; p.px(Math.cos(a) * W * 0.49, Math.sin(a) * 3.4, Math.sin(a * 6 + (t / 1.2) * TAU) > 0 ? C[6] : C[4]), i % 3 && p.px(Math.cos(a) * W * 0.38, Math.sin(a) * 2.2, C[3]); }
    for (let x = -W * 0.48; x < W * 0.48; x++) { const h = 5 + 9 * (0.5 + 0.5 * Math.sin(x * 0.7 + (t / 1.2) * TAU)) * edge(x, W); for (let y = 0; y < h; y += 1) p.light(x, -y, C[4], 0.3 * (1 - y / h)); }
    cycle(t, 1.2, Math.round(W / 6), 5, 0.9, (a, l, r) => { const u = a / l, x = r.range(-0.45, 0.45) * W, y = -u * 22; r.chance(0.3) ? sparkle(p, x, y, 2.6 * Math.sin(Math.PI * u), C[6], C[4], 0.3) : p.dot(x, y, C[6], 1.3 - u); });
  }),
  earth: (W, C) => FB(W, 16, 0.8, (p, t) => {
    for (let x = -W / 2; x < W / 2; x++) { const e = edge(x, W), h = Math.round((1 + rand(x | 0, 3) * 2.6) * e); for (let y = 0; y <= h; y++) p.dot(x, -y, y === h ? C[5] : y ? C[3] : C[1], e * 3); }
    cycle(t, 0.8, Math.round(W / 7), 4, 0.5, (a, l, r) => { const u = a / l, x = r.range(-0.45, 0.45) * W, y = -Math.sin(Math.PI * u) * r.range(4, 12); p.rect(x, y - 2, 2, 2, C[4]), p.px(x, y - 2, C[6]); });
    cycle(t, 0.8, Math.round(W / 10), 8, 0.6, (a, l, r) => { const u = a / l; p.disc(r.range(-0.45, 0.45) * W, -2 - u * 5, 2 + u * 3, C[3], 0.4 * (1 - u)); });
  }),
  wind: (W, C) => FB(W, 22, 0.8, (p, t) => {
    for (let j = 0; j < 4; j++) { const y = -2 - j * 4.4, rx = W * (0.46 - j * 0.07), a0 = (t / 0.8) * TAU + j * 1.6; for (let k = 0; k < 2; k++) for (let v = 0; v < 1; v += 0.5 / rx) { const a = a0 + k * Math.PI + v * 1.9; p.dot(Math.cos(a) * rx, y + Math.sin(a) * 2.6, v > 0.75 ? WHITE : v > 0.4 ? C[5] : C[3], v * 1.8); } }
    cycle(t, 0.8, Math.round(W / 10), 4, 0.6, (a, l, r) => { const u = a / l, b = a * 8 + r.range(0, 6); p.dot(Math.cos(b) * W * 0.4, -2 - u * 16 + Math.sin(b) * 2, C[6], 1.3 - u); });
  }),
  arcane: (W, C) => FB(W, 24, 1.2, (p, t) => {
    const rot = (t / 1.2) * TAU / 6;
    for (const [m, c] of [[0.49, 6], [0.4, 4]]) { const n = Math.ceil(W * 2.6); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; p.px(Math.cos(a) * W * m, Math.sin(a) * 7.4 * m, C[c]); } }
    for (let i = 0; i < 6; i++) { const a = rot + (i / 6) * TAU, b = a + TAU / 3; p.line(Math.cos(a) * W * 0.4, Math.sin(a) * 3, Math.cos(b) * W * 0.4, Math.sin(b) * 3, C[3]), p.px(Math.cos(a) * W * 0.445, Math.sin(a) * 3.3, WHITE); }
    cycle(t, 1.2, Math.round(W / 6), 5, 0.9, (a, l, r) => { const u = a / l; p.dot(r.range(-0.45, 0.45) * W, -u * 20, C[u < 0.5 ? 6 : 4], 1.3 - u); });
    p.glow(0, 0, W * 0.4, C[3], 0.24);
  }),
  phys: (W, C) => FB(W, 10, 0.8, (p, t) => { p.ellipse(0, 0.5, W / 2, 3.6, (d) => (d > 0.88 ? C[0] : C[1])), p.ellipse(0, 0, W * 0.4, 2, C[2]), p.line(-W * 0.2, -1, W * 0.05, -1, C[4]); cycle(t, 0.8, 4, 3, 0.4, (a, l, r) => p.ring(r.range(-0.3, 0.3) * W, 0, 1 + a * 8, 1, C[3], 1 - a / l)); }),
};
// 떠 있는 알: 소용돌이가 도는 유리 알 + 기운 고리 둘 (dark = 검은 알)
export const orb = (s, C, dark) => { const z = Math.ceil(s * 2.6 + 8), BLK = hex("#050109"); return loop([z * 2, z * 2], [z, z], 1, (p, t) => {
  const w = t * TAU, rings = (far) => { for (const [tilt, rr, sp] of [[0.5, 1.75, 1], [-0.7, 2.05, -1]]) { const n = Math.ceil(s * 14), c = Math.cos(tilt), q = Math.sin(tilt); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (Math.sin(a) < 0 !== far) continue; const x = Math.cos(a) * s * rr, y = Math.sin(a) * s * rr * 0.32, b = 0.5 + 0.5 * Math.cos(a * 1 - w * sp); p.dot(x * c - y * q, x * q + y * c, b > 0.85 ? WHITE : b > 0.5 ? C[6] : C[4], 0.25 + b * 1.1); } } };
  rings(!0);
  p.circle(0, 0, s + 1, C[dark ? 5 : 2]);
  p.shade(-s, -s, s, s, (x, y, o) => { const d = Math.hypot(x, y) / s; if (d > 1) return; const a = Math.atan2(y, x), v = Math.sin(a * 2 + d * 5 - w * 2) * 0.5 + 0.5; if (dark) o.c = d > 0.86 ? C[4] : d > 0.7 ? C[v > 0.5 ? 3 : 1] : BLK; else o.c = d < 0.26 ? WHITE : d < 0.42 ? C[7] : d > 0.88 ? C[6] : v > 0.66 ? C[6] : v > 0.35 ? C[4] : C[3]; });
  p.arc(0, 0, s, 1.2, 3.5, 5, WHITE), p.glow(0, 0, s * 2.6, C[3], 0.4), rings(!1);
  cycle(t, 1, 7, 3, 0.5, (a, l, r) => { const u = a / l, b = r.range(0, TAU) + u * 1.4, d = s * (dark ? 2.5 - u * 1.4 : 1.1 + u * 1.3); p.dot(Math.cos(b) * d, Math.sin(b) * d, C[6], dark ? u * 1.6 : 1.4 - u); });
}); };
// 떨어지는 유성: 달군 바위 + 긴 불꼬리 (오른쪽을 본다)
export const meteor = (s, C, F) => { const L = s * 7; return loop([Math.ceil(L + s * 3.4), Math.ceil(s * 5 + 10)], [Math.ceil(L + s * 1.4), Math.ceil(s * 2.5 + 5)], 0.5, (p, t) => {
  cycle(t, 0.5, 12, 9, 0.46, (a, l, r) => { const u = a / l; p.disc(-s * 2 - u * L * 0.72, r.range(-0.8, 0.8) * s, s * r.range(0.4, 0.7) * (1 + u * 0.5), C[0], 0.4 * (1 - u)); });
  cycle(t, 0.5, 46, 5, (r) => r.range(0.2, 0.46), (a, l, r) => { const u = a / l, y = r.range(-1, 1) * s * (1 - u * 0.6), x = s * 0.3 - u * L * r.range(0.55, 0.95), q = s * r.range(0.3, 0.66) * (1 - u * 0.75); p.circle(x, y, q, C[Math.max(1, Math.round(6.6 - u * 5 - Math.abs(y / s) * 1.2))]); });
  p.ellipse(0, 0, s * 1.35, s * 1.12, (d) => (d > 0.84 ? C[5] : C[6])), rock(p, s * 0.86, F, (t / 0.5) * TAU, 6);
  for (let i = 0; i < 4; i++) { const a = (t / 0.5) * TAU + i * 1.57; p.line(0, 0, Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62, C[4]); }
  p.arc(0, 0, s * 1.3, s * 0.34, -1.2, 1.2, C[7]), p.glow(0, 0, s * 2.4, C[4], 0.4), p.glowLine(-L * 0.6, 0, 0, 0, s * 1.6, C[3], 0.2);
}); };
// 솟는 결정 무리 (얼음 · 땅 마법 전용): 터져 나와 머물다 부서진다
export const spike = (h, C, seed = 1) => { const W = Math.ceil(h * 1.1 + 26), D = 0.75, r = new Rng(seed), S = [[0, 1, 0.2], [-0.3, 0.62, 0.17], [0.3, 0.7, 0.17], [-0.52, 0.36, 0.14], [0.54, 0.42, 0.14]].slice(0, h < 18 ? 3 : 5).map(([x, m, w]) => [x * h * 0.75, m * h, Math.max(3, w * h * 1.35), x * h * 0.5]);
  const sh = Array.from({ length: Math.round(6 + h * 0.4) }, () => [r.range(-0.45, 0.45) * h, -r.range(0.1, 0.85) * h, r.range(-70, 70), r.range(-90, 10), r.range(1.5, 3.4), r.range(0, 6)]), ds = Array.from({ length: 8 }, () => [r.range(-1, 1), r.range(0.4, 1), r.range(1.6, 3.6)]);
  let t = 0; return { meta: { size: [W * 2, Math.ceil(h * 1.5 + 22)], origin: [W, Math.ceil(h * 1.5 + 12)], duration: D }, update(dt) { t += dt; }, draw(p) {
    const g = t < 0.09 ? Math.pow(t / 0.09, 0.5) * 1.12 : 1.12 - 0.12 * clamp((t - 0.09) / 0.08), br = t - 0.5;
    for (const [d, v, q] of ds) { const u = t / 0.45; u < 1 && p.disc(d * h * 0.6 * (0.4 + Math.sqrt(u)), -2 - u * 4 * v, q * (1 + u), C[3], 0.55 * (1 - u)); }
    if (br < 0) for (const [x, H, w, l] of [...S].reverse()) crystal(p, x, 1, H * g, w, l, C, { white: t < 0.045, glint: t * 2.4 });
    else for (const [x, y, vx, vy, s, a] of sh) { const b = a + br * 9, X = x + vx * br, Y = y + vy * br + 420 * br * br; Y < 1 && p.line(X - Math.cos(b) * s, Y - Math.sin(b) * s, X + Math.cos(b) * s, Y + Math.sin(b) * s, (u) => C[u > 0.6 ? 7 : 5], 1.3 - br / 0.25); }
    t < 0.16 && p.glow(0, -h * 0.4, h, C[4], 0.35 * (1 - t / 0.16));
  } }; };
// 덩굴 · 검은 촉수: 땅에서 휘어 올라와 감기고 내려간다
export const whip = (h, C, thorn, seed = 2) => { const D = 0.6; let t = 0; return { meta: { size: [50, h + 24], origin: [25, h + 14], duration: D }, update(dt) { t += dt; }, draw(p) {
  const q = t / D, g = Math.sin(Math.PI * Math.min(1, q * 1.15 + 0.06)) ** 0.5, H = h * g;
  for (const [x0, m, s] of [[-7, 0.6, 1.4], [8, 0.72, 4.2], [0, 1, 2.6]]) for (let y = 0; y < H * m; y++) { const u = y / (h * m), w = (h * 0.09 * m + 0.6) * (1 - u * 0.85), x = x0 + Math.sin(u * 4.2 + s + q * 5) * h * 0.13 * u; for (let j = -w; j <= w; j++) p.dot(x + j, -y, j < -w * 0.3 ? C[5] : j > w * 0.45 ? C[1] : C[3]); p.px(x - w - 1, -y, C[0]), p.px(x + w + 1, -y, C[0]); thorn && y % 6 === 3 && (p.px(x + w + 1, -y - 1, C[6]), p.px(x - w - 2, -y, C[5])); }
  for (let i = 0; i < 8; i++) { const a = rand(i, seed) * 2 - 1, u = q * 1.6; u < 1 && p.rect(a * 16 * u, -Math.sin(u * 3.1) * (5 + rand(i, 4) * 9), 2, 2, C[2], 1.4 - u); }
} }; };
// 떠 있는 구름(독구름 · 안개 장판): 위에서 빛 받는 둥근 덩이들이 부풀었다 꺼진다. 비쳐 보여서 안의 적이 읽힌다
export const cloud = (R, C) => loop([R * 2 + 24, Math.ceil(R * 1.3 + 24)], [R + 12, Math.ceil(R * 0.65 + 12)], 2, (p, t) => {
  const w = (t / 2) * TAU, B = Array.from({ length: Math.round(8 + R / 5) }, (_, i) => { const a = rand(i, 1) * TAU, d = Math.sqrt(rand(i, 2)) * 0.74, s = i % 2 ? 1 : -1; return [Math.cos(a) * d * R + Math.sin(w * s + i) * 4, Math.sin(a) * d * R * 0.5 + Math.cos(w * s + i * 2) * 2.5, R * (0.2 + rand(i, 3) * 0.16) * (1 + 0.14 * Math.sin(w + i * 1.9))]; });
  p.shade(-R - 10, -R * 0.65 - 10, R + 10, R * 0.65 + 10, (x, y, o) => {
    let z = 0, q = null; for (const b of B) { const dx = x - b[0], dy = y - b[1], h = b[2] * b[2] - dx * dx - dy * dy; h > z && ((z = h), (q = b)); } if (!q) return;
    const n = Math.sqrt(z) / q[2], l = clamp(0.5 - (y - q[1]) / q[2] * 0.5 - (x - q[0]) / q[2] * 0.18) * 0.75 + (0.5 - y / R) * 0.25, d = ((x | 0) + (y | 0)) & 1 ? 0.35 : -0.35;
    (o.c = C[Math.max(1, Math.min(6, Math.round(1.6 + l * 4.2 + d)))]), (o.a = n < 0.3 ? 0.3 : n < 0.55 ? 0.42 : 0.5);
  });
  cycle(t, 2, Math.round(R / 5), 9, 1, (a, l, r) => { const u = a / l, x = r.range(-0.8, 0.8) * R, y = r.range(-0.1, 0.35) * R - u * 16, m = Math.sin(Math.PI * u); r.chance(0.5) ? p.ring(x, y, 1 + u * 2, 1, C[6], m) : p.dot(x, y, C[6], m * 1.3); });
  p.glow(0, 0, R * 0.8, C[3], 0.12);
});
// 빙벽: 수정 기둥 묶음, 빛줄기가 훑고 지나간다
export const wall = (h, C) => loop([64, h + 20], [32, h + 12], 1.6, (p, t) => {
  for (const [x, H, w, l] of [[-17, 0.42, 14, -7], [18, 0.5, 15, 7], [-10, 0.74, 19, -3], [11, 0.82, 20, 3], [0, 1, 26, 0]]) crystal(p, x, 2, h * H, w, l, C, { glint: (t / 1.6) * 2.6 - 0.4 });
  cycle(t, 1.6, 7, 3, 1, (a, l, r) => { const u = a / l; sparkle(p, r.range(-18, 18), -r.range(0.1, 0.9) * h, 2.6 * Math.sin(Math.PI * u), WHITE, C[5], 0.2); });
  cycle(t, 1.6, 8, 4, 1.2, (a, l, r) => { const u = a / l; p.disc(r.range(-24, 24), -1 - u * 5, 2 + u * 3, C[5], 0.22 * Math.sin(Math.PI * u)); });
  p.glow(0, -h * 0.4, h * 0.6, C[4], 0.14);
});
// 대지의 손: 바위 마디로 된 손이 솟아 움켜쥐었다가 부서져 내린다
export const hand = (C) => { const D = 1.25, r = new Rng(4); let t = 0;
  const ball = (p, x, y, R, i, al = 1) => p.shade(x - R - 1, y - R - 1, x + R + 1, y + R + 1, (X, Y, o) => { const dx = X - x, dy = Y - y, d = Math.hypot(dx, dy) / R + (noise(X * 0.5 - x * 0.5 + i * 9, Y * 0.5 - y * 0.5) - 0.5) * 0.28; if (d > 1.06) return; if (d > 0.9) return void ((o.c = C[0]), (o.a = al)); const l = -dx * 0.5 - dy * 0.8, cr = Math.abs(noise((X - x) * 0.4 + i * 3, (Y - y) * 0.4 + 5) - 0.5) < 0.035; (o.c = C[cr ? 1 : Math.max(1, Math.min(6, Math.round(3 + (l / R) * 2.6 + (rand(X | 0, Y | 0) - 0.5) * 0.9)))]), (o.a = al); });
  const L = []; for (let i = 0; i < 30; i++) L.push([r.range(-14, 14), -r.range(2, 46), r.range(-60, 60), r.range(-70, 10), r.range(1, 2.6), i]);
  return { meta: { size: [100, 84], origin: [50, 68], duration: D }, update(dt) { t += dt; }, draw(p) {
    const up = t < 0.14 ? 1 - Math.pow(1 - t / 0.14, 3) : 1, sink = (1 - up) * 44, cl = clamp((t - 0.1) / 0.16), br = t - 0.95, k = cl * cl * (3 - 2 * cl);
    if (br < 0) { // 마디 = 둥근 막대 (테두리 짙게 · 왼쪽 위에서 빛)
      const cap = (x0, y0, x1, y1, r0, r1, i) => { const dx = x1 - x0, dy = y1 - y0, LL = dx * dx + dy * dy || 1, m = Math.max(r0, r1) + 1.5; p.shade(Math.min(x0, x1) - m, Math.min(y0, y1) - m + sink, Math.max(x0, x1) + m, Math.max(y0, y1) + m + sink, (X, Yy, o) => { if (Yy > 1) return; const Y = Yy - sink, u = clamp(((X - x0) * dx + (Y - y0) * dy) / LL), qx = X - x0 - dx * u, qy = Y - y0 - dy * u, R = r0 + (r1 - r0) * u + (noise(X * 0.45 + i * 7, Y * 0.45) - 0.5) * 1.3, d = Math.hypot(qx, qy); if (d > R + 0.9) return; if (d > R - 0.15) return void (o.c = C[0]); const l = (-qx * 0.55 - qy * 0.75) / R, cr = Math.abs(noise(X * 0.28 + i * 5, Y * 0.28 + 3) - 0.5) < 0.03; o.c = C[cr ? 1 : Math.max(1, Math.min(6, Math.round(3.1 + l * 2.4 + (rand(X | 0, Y | 0) - 0.5) * 0.8)))]; }); };
      cap(0, 4, 0, -10, 9, 10.5, 1), cap(-6, -15, 7, -15, 7, 7, 2);
      for (const i of [0, 3, 1, 2]) { const s = i - 1.5, x0 = s * 5.6, y0 = -20 + Math.abs(s) * 1.6, sp = s * (0.62 - 0.2 * k), x1 = x0 + Math.sin(sp) * 13, y1 = y0 - Math.cos(sp) * 13, b = sp - Math.sign(s) * (0.2 + 1.15 * k) * (Math.abs(s) > 1 ? 1 : 0.75), x2 = x1 + Math.sin(b) * 11, y2 = y1 - Math.cos(b) * 11; cap(x1, y1, x2, y2, 3, 1.5, i + 5), cap(x0, y0, x1, y1, 3.6, 3.3, i + 10); }
      const a1 = 1.05 - 0.2 * k, tx = 11 + Math.sin(a1) * 11, ty = -12 - Math.cos(a1) * 11, a2 = -0.1 - 0.9 * k; cap(11, -12, tx, ty, 3.8, 3.2, 20), cap(tx, ty, tx + Math.sin(a2) * 10, ty - Math.cos(a2) * 10, 3, 1.6, 21);
    } else for (const [x, y, vx, vy, s, i] of L) { const X = x + vx * br, Y = Math.min(0, y + vy * br + 420 * br * br); ball(p, X, Y, s + 0.8, i, clamp(1.3 - br / 0.24)); }
    for (let i = 0; i < 12; i++) { const u = t / 0.5; u < 1 && p.disc((rand(i, 2) * 2 - 1) * (12 + u * 22), -2 - u * 8 * rand(i, 3), 3 + u * 4, C[3], 0.5 * (1 - u)); const q = t / 0.4; if (q < 1) { const b = -Math.PI * rand(i, 5), v = 30 + rand(i, 6) * 40; p.rect(Math.cos(b) * v * q, Math.sin(b) * v * q + 46 * q * q, 2, 2, C[4], 1.4 - q); } }
    for (let x = -16; x <= 16; x++) { const h = rand(x + 20, 8) * 4 * (1 - Math.abs(x) / 18) * up; for (let y = 0; y <= h; y++) p.dot(x, -y, C[y > h - 1 ? 5 : 2], br > 0 ? 1.2 - br / 0.25 : 1.2); }
  } }; };
