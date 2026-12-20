// Shared pieces of the moon-blade set: a torn crescent made of filaments, a lens-shaped cut, floor cracks.
import { clamp, smooth, ease, noise, rand, TAU, WHITE } from "../../core/index.js";

export const VIOLET = ["#1c0f45", "#40209a", "#7a3fe0", "#b27cff", "#dcbcff", "#f6ecff", "#ffffff"];
export const GILT = ["#ffffff", "#fff0b0", "#ffc65a", "#e0702c"];

export function onArc(s, r, a) {
  const x = Math.cos(a) * r, y = Math.sin(a) * r * s.sy, c = Math.cos(s.rot), n = Math.sin(s.rot);
  return [s.cx + x * c - y * n, s.cy + x * n + y * c];
}
// s: { cx, cy, R, sy, rot, a0, a1, W, t0, sweep, hold, trail, seed }. half: "far" | "near" | undefined
// The outer edge is a hard white line; inside, light is combed into strands that let go one after another.
export function crescent(p, s, t, C, half) {
  const u = t - s.t0, all = s.sweep + s.hold + s.trail;
  if (u < 0 || u > all) return;
  const span = Math.abs(s.a1 - s.a0), dir = Math.sign(s.a1 - s.a0), head = ease.outCubic(clamp(u / s.sweep)) * span;
  const out0 = clamp((u - s.sweep - s.hold) / s.trail), grow = 1 + 0.07 * ease.outCubic(clamp(u / all)), R = s.R * grow, young = u < s.sweep + s.hold;
  const c = Math.cos(s.rot), n = Math.sin(s.rot), B = R + 3;
  p.shade(s.cx - B, s.cy - B, s.cx + B, s.cy + B, (x, y, out) => {
    if (y > (s.floor ?? 2)) return; // the floor cuts it off
    const dx = x - s.cx, dy = y - s.cy, lx = dx * c + dy * n, ly = (-dx * n + dy * c) / s.sy, r = Math.hypot(lx, ly);
    if (r > R + 0.6 || r < R - s.W * 1.5) return;
    if (half && ly < 0 !== (half === "far")) return;
    let a = (dir * (Math.atan2(ly, lx) - s.a0)) % TAU;
    if (a < 0) a += TAU;
    if (a > head) return;
    const v = a / span; // 0 tail .. 1 where the blade ends
    const w = s.W * Math.pow(Math.sin(Math.PI * Math.pow(clamp(v), 1.7)), 0.7), q = (R - r) / Math.max(0.5, w);
    if (q > 1.35 || w < 0.5) return;
    const strand = rand(Math.floor(r * 1.05), 3, s.seed), torn = noise(r * 0.8, s.seed + 1) * 0.5 + 0.5;
    const tail = clamp(out0 * 1.5 - (1 - q) * 0.22 + (torn - 0.5) * 0.5 * Math.min(1, out0 * 4)); // the strand's tail runs up to the head
    if (out0 > 0 && v < tail) return;
    if (q > 0.8 && strand > 0.5) return; // ragged inside edge
    const edge = R - r;
    if (edge < 1.1) { out.c = out0 > 0.55 ? C[5] : WHITE; }
    else if (q < 0.34) out.c = strand > 0.45 ? C[5] : C[4];
    else if (q < 0.62) out.c = strand > 0.7 ? C[5] : strand > 0.3 ? C[4] : C[3];
    else out.c = strand > 0.7 ? C[4] : strand > 0.35 ? C[3] : C[2];
    out.a = clamp(v / 0.25) * (q > 1 ? 0.55 : 1) * (q > 0.62 ? 0.85 : 1);
    if (edge < 5) (out.l = C[3]), (out.k = 0.15 * (1 - out0));
  });
  // light rides the edge
  for (let a = Math.max(0, out0 * span); a < head; a += 0.16) {
    const v = a / span, [x, y] = onArc(s, R - s.W * 0.3, s.a0 + dir * a);
    if (half && Math.sin(s.a0 + dir * a) < 0 !== (half === "far")) continue;
    p.glow(x, y, 4 + s.W * 0.7, C[3], 0.1 * v * (1 - out0) * (young ? 1.5 : 1));
  }
}
export const tipOf = (s) => {
  const [x, y] = onArc(s, s.R - 2, s.a1), [x2, y2] = onArc(s, s.R - 2, s.a1 + Math.sign(s.a1 - s.a0) * 0.06), l = Math.hypot(x2 - x, y2 - y) || 1;
  return { x, y, dx: (x2 - x) / l, dy: (y2 - y) / l };
};
// a cut: a long thin lens, white at heart, snapping open then closing to a hair
export function lens(p, x, y, ang, L, W, k, C) {
  const ca = Math.cos(ang), sa = Math.sin(ang), B = L + 2;
  if (k <= 0) return;
  p.shade(x - Math.abs(ca) * B - 4, y - Math.abs(sa) * B - 4, x + Math.abs(ca) * B + 4, y + Math.abs(sa) * B + 4, (px, py, out) => {
    const dx = px - x, dy = py - y, u = (dx * ca + dy * sa) / L, v = Math.abs(-dx * sa + dy * ca), w = W * Math.pow(Math.max(0, 1 - Math.abs(u)), 1.3) * k + 0.35;
    if (Math.abs(u) > 1 || v > w + 1) return;
    out.c = v < w * 0.55 ? WHITE : v < w ? C[5] : C[3];
    out.a = v > w ? 0.7 * k : 1;
  });
  p.glowLine(x - ca * L * 0.7, y - sa * L * 0.7, x + ca * L * 0.7, y + sa * L * 0.7, 5 + W, C[3], 0.18 * k);
}
export { smooth };
