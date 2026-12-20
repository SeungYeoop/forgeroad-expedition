// 전설 32종 시전 문양: 이름 그대로의 그림(forge/legendfx.js EMB)을 1.35배 촘촘하게 다시 찍고 빛 · 그늘 · 테두리를 입혀
//   ① 빛살과 도는 고리 위에 달아오르며 그려짐 → ② 전설마다 제 속성이 문양을 감쌈 + 빛이 한 번 훑음 → ③ 불티로 흩어져 올라감
import { TAU, clamp, ease, Rng, rand, noise } from "../pixelfx/core/math.js";
import { hex, WHITE, mix, red, green, blue } from "../pixelfx/core/color.js";
import { createFrame } from "../pixelfx/core/index.js";
import { Painter } from "../pixelfx/core/painter.js";
import { bolt } from "../pixelfx/core/shapes.js";
import { Particles, P, sparkle } from "../pixelfx/core/sim.js";

const Z = 1.35, N = 76, M = N / 2, h6 = (v) => hex("#" + (v & 0xffffff).toString(16).padStart(6, "0"));
// 옛 그리기 판(pfx.js Buf)과 같은 이름의 도구: 같은 그림을 촘촘한 칸에 찍는다
function hires(draw, pal) {
  const f = createFrame(N, N), p = new Painter(f), c = (v) => h6(v), q = (v) => v * Z + (N - 48 * Z) / 2;
  const B = { w: 48, h: 48,
    px: (x, y, v) => v != null && p.rect(q(x), q(y), Z, Z, c(v)),
    line: (a, b, d, e, v) => p.beam(q(a) + 0.6, q(b) + 0.6, q(d) + 0.6, q(e) + 0.6, 1.7, c(v)),
    disc: (x, y, r, v) => p.circle(q(x) + 0.6, q(y) + 0.6, r * Z + 0.3, c(v)),
    ring: (x, y, r, w, v) => p.ring(q(x) + 0.6, q(y) + 0.6, r * Z + 0.6, w * Z, c(v)),
    ell: (x, y, a, b, v) => p.ellipse(q(x) + 0.6, q(y) + 0.6, a * Z, b * Z, c(v)),
    tri: (a, b, d, e, g, i, v) => p.tri(q(a) + 0.6, q(b) + 0.6, q(d) + 0.6, q(e) + 0.6, q(g) + 0.6, q(i) + 0.6, c(v)),
  };
  draw(B, pal);
  const S = f.color, O = new Uint32Array(N * N), at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : S[y * N + x] >>> 0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = at(x, y);
    if (!v) { O[y * N + x] = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? mix(h6(pal[4]), hex("#08060c"), 0.5) >>> 0 : 0; continue; }
    const up = !at(x, y - 1) || !at(x - 1, y), dn = !at(x, y + 1) || !at(x + 1, y), g = 0.5 - y / N + (rand(x, y) - 0.5) * 0.12;
    O[y * N + x] = (up && !dn ? mix(v, WHITE, 0.55) : dn && !up ? mix(v, hex("#0a0610"), 0.42) : g > 0 ? mix(v, WHITE, g * 0.3) : mix(v, hex("#140a20"), -g * 0.45)) >>> 0;
  }
  return O;
}
export const legend = ([pal, draw], el, seed) => () => {
  const C = [pal[4], pal[4], pal[3], pal[3], pal[2], pal[1], pal[0], pal[0]].map(h6), S = hires(draw, pal), D = 1.05, r = new Rng(seed), cnt = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) S[y * N + x] && cnt.push([x, y]);
  const ps = new Particles({ seed, sparks: [WHITE, C[6], C[5], C[4]] });
  let t = 0, acc = 0, out = !1;
  return { meta: { size: [116, 112], origin: [58, 60], duration: D }, update(dt) {
    t += dt;
    if (t < 0.22) for (acc += dt * 90; acc > 1; acc--) { const a = r.range(0, TAU), R = 6 + (t / 0.22) * 34; ps.spawn(P.SPARK, Math.cos(a) * R, Math.sin(a) * R, Math.cos(a) * r.range(20, 90), Math.sin(a) * r.range(20, 90), r.range(0.1, 0.28)); }
    if (t > 0.72 && !out) { out = !0; for (let i = 0; i < 46; i++) { const [x, y] = r.pick(cnt); ps.spawn(i % 4 ? P.MOTE : P.STAR, x - M, y - M, r.range(-16, 16), -r.range(12, 60), r.range(0.14, 0.36), i % 3 ? C[6] : C[5], r.range(1, 2)); } }
    ps.update(dt);
  }, draw(p) {
    const on = ease.outCubic(clamp(t / 0.22)), off = clamp((t - 0.72) / 0.28), k = on * (1 - off), w = t * 1.5;
    // 뒤: 부챗살 빛 · 도는 고리 둘 · 새김
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + w * 0.5 + rand(i, seed) * 0.2, L = (36 + (i % 2) * 13) * on, e = 0.1; p.poly([[0, 0], [Math.cos(a - e) * L, Math.sin(a - e) * L], [Math.cos(a + e) * L, Math.sin(a + e) * L]], C[3], (x, y) => 0.34 * k * (1 - Math.hypot(x, y) / (L + 1)) * 2); }
    for (const [R, n, s, c] of [[40, 9, 1, 5], [36, 18, -1.6, 4]]) for (let i = 0; i < R * 7; i++) { const a = (i / (R * 7)) * TAU, seg = ((((a + w * s) / TAU) * n) % 1 + 1) % 1; seg < 0.78 && p.dot(Math.cos(a) * R * on, Math.sin(a) * R * on, C[seg < 0.14 ? 6 : c], k * 1.15); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU - w, x = Math.cos(a) * 45 * on, y = Math.sin(a) * 45 * on; k > 0.3 && (p.px(x, y, C[6]), p.px(x + 1, y, C[5]), p.px(x, y + 1, C[5])); }
    p.glow(0, 0, 46, C[4], 0.34 * k);
    // 문양: 안에서 밖으로 달아오르며 드러남 → 빛이 훑음 → 위로 흩어짐
    const R = on * 52, hot = clamp(1 - (t - 0.1) / 0.16), band = ((t - 0.34) / 0.22) * 150 - 20;
    for (const [x, y] of cnt) {
      const dx = x - M, dy = y - M, d = Math.hypot(dx, dy); if (d > R) continue;
      const g = noise(x * 0.22, y * 0.22 + 7) * 0.75 + (y / N) * 0.35; if (off > 0 && g < off * 1.25) continue;
      let v = S[y * N + x]; const b = x + y - band;
      if (d > R - 4 && on < 1) v = WHITE; else if (hot > 0) v = mix(v, WHITE, hot * 0.75); else if (Math.abs(b) < 5) v = mix(v, WHITE, 0.85); else if (off > 0 && g < off * 1.25 + 0.14) v = C[6];
      p.px(dx, dy - off * 10 * (1 - y / N), v);
    }
    // 앞: 전설마다 제 속성
    if (k > 0.25) {
      const f = Math.floor(t * 20), q = new Rng(f * 31 + seed);
      if (el === "lightning") for (let i = 0; i < 3; i++) { const a = q.range(0, TAU), b = a + q.range(0.6, 1.5), pts = bolt(q, Math.cos(a) * 34, Math.sin(a) * 34, Math.cos(b) * 40, Math.sin(b) * 40, { jag: 0.4, depth: 4 }); p.polyline(pts.map(([x, y]) => [x + 1, y]), C[3]), p.polyline(pts, i ? C[5] : WHITE); }
      else for (let i = 0; i < 20; i++) {
        const u = (t * (el === "ice" || el === "earth" ? 0.9 : 1.7) + rand(i, seed)) % 1, a = rand(i, 4) * TAU, R2 = 27 + rand(i, 5) * 13, x = Math.cos(a) * R2, y = Math.sin(a) * R2 * 0.9;
        if (el === "fire") p.circle(x * (1 - u * 0.25) + Math.sin(u * 8 + i) * 1.5, y + 10 - u * 22, 2.8 * (1 - u), C[Math.round(6 - u * 4)]);
        else if (el === "ice") i % 2 ? sparkle(p, x, y + u * 8, 3.2 * Math.sin(Math.PI * u), WHITE, C[5], 0.25) : p.line(x, y + u * 8, x + 1.5, y + 1.5 + u * 8, C[6], Math.sin(Math.PI * u) * 1.4);
        else if (el === "poison") (p.circle(x, y + 8 - u * 16, 1.2 + rand(i, 6) * 1.8 * u, C[u > 0.85 ? 6 : 4], 1.5 - u), p.px(x - 1, y + 7 - u * 16, C[6]));
        else if (el === "dark" || el === "arcane") { const b = a + u * 2.4, d = 46 - u * 20; for (let j = 0; j < 5; j++) p.dot(Math.cos(b - j * 0.06) * d, Math.sin(b - j * 0.06) * d, C[j ? 4 : 6], 1.2 - j * 0.2); }
        else if (el === "light" || el === "gold") i % 2 ? sparkle(p, x, y - u * 12, 3.6 * Math.sin(Math.PI * u), WHITE, C[5], 0.3) : p.line(x, y - u * 14, x, y - 3 - u * 14, C[6], 1.3 - u);
        else if (el === "wind") { const b = a + u * 3; for (let j = 0; j < 9; j++) p.dot(Math.cos(b - j * 0.045) * 41, Math.sin(b - j * 0.045) * 15, C[j < 3 ? 6 : 4], 1.3 - j * 0.12); }
        else if (el === "earth") p.rect(x, y + 6 - Math.sin(u * Math.PI) * 10, 1.5 + rand(i, 7) * 1.6, 2, C[i % 3 ? 4 : 5]);
        else if (i < 10) { const b = a + u * 0.5; p.line(Math.cos(b) * (30 + u * 12), Math.sin(b) * (30 + u * 12), Math.cos(b) * (36 + u * 12), Math.sin(b) * (36 + u * 12), C[i % 2 ? 6 : 5], 1.3 - u); }
      }
    }
    ps.draw(p), t < 0.1 && p.glow(0, 0, 40, WHITE, 0.4 * (1 - t / 0.1));
  } };
};
