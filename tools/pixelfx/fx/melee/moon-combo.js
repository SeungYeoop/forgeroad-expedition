// Made for Everholt: the three cuts of a moonlit sword. stage 0 cuts down, 1 tears up, 2 is the wider finisher. Kept slim so the fighters stay readable.
import { Particles, P, PF, Rng, fit, clamp, ease } from "../../core/index.js";
import { VIOLET, GILT, crescent, onArc, tipOf } from "./_moon.js";

export const meta = {
  name: "Moon combo",
  desc: "Three cuts of a moonlit blade: a falling crescent, a rising one, and a slightly wider finisher with a few gold sparks.",
  tags: ["melee", "slash", "sword", "combo", "moon", "directional", "one-shot"],
  size: [170, 120], origin: [75, 85], duration: 0.6, loop: false, fps: 30, bg: "ground",
  options: { palette: VIOLET, sparks: GILT, stage: 2, size: 1, seed: 3 },
};
const CUTS = [
  { cx: 5, cy: -19, R: 36, sy: 0.74, rot: -0.5, a0: -2.1, a1: 1.0, W: 7 },
  { cx: 5, cy: -20, R: 37, sy: 0.76, rot: 0.42, a0: 1.9, a1: -1.2, W: 7 },
  { cx: 4, cy: -18, R: 47, sy: 0.5, rot: -0.2, a0: -2.5, a1: 0.95, W: 10 },
];
export function create(o) {
  const C = fit(o.palette, 7), g = clamp(o.stage, 0, 2) | 0, big = g === 2, R = new Rng(o.seed + g), K = o.size, k0 = CUTS[g];
  const A = { ...k0, R: k0.R * K, W: k0.W * K, t0: 0, sweep: big ? 0.065 : 0.055, hold: big ? 0.04 : 0.025, trail: big ? 0.2 : 0.15, seed: o.seed * 5 + g };
  const ps = new Particles({ rng: R, ground: () => 0, sparks: o.sparks }), tip = tipOf(A), d = Math.sign(A.a1 - A.a0), n = big ? 8 : 3;
  let t = 0, shed = 0, done = false;
  return {
    update(dt) {
      t += dt;
      while (shed < ease.outCubic(clamp(t / A.sweep)) * n) { // a few motes left along the edge
        const a = A.a0 + (A.a1 - A.a0) * (0.35 + (0.65 * shed++) / n), [x, y] = onArc(A, A.R - 1, a), dx = x - A.cx, dy = y - A.cy, l = Math.hypot(dx, dy) || 1, sp = R.range(15, 45);
        if (y < 0) ps.spawn(P.MOTE, x, y, (dx / l) * sp - (dy / l) * d * 25, (dy / l) * sp * 0.7 + (dx / l) * d * 25, R.range(0.15, 0.32), R.pick([C[4], C[3]]), R.range(0.5, 1), 0, y < A.cy - 8 ? PF.BACK : 0);
      }
      if (big && !done && t >= A.sweep * 0.9) {
        done = true;
        for (let i = 0; i < 7; i++) { const a = Math.atan2(tip.dy, tip.dx) + R.range(-0.5, 0.5), sp = R.range(80, 200); ps.spawn(P.SPARK, tip.x, Math.min(-1, tip.y), Math.cos(a) * sp, Math.sin(a) * sp - 15, R.range(0.1, 0.25)); }
      }
      ps.update(dt);
    },
    drawBack(p) { ps.draw(p, "back"); if (big) crescent(p, A, t, C, "far"); },
    draw(p) { crescent(p, A, t, C, big ? "near" : undefined); ps.draw(p, "front"); },
  };
}
