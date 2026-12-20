// Made for Everholt: what a moonlit blade leaves where it bites. cut = direction of the blow, big = a heavy one.
import { Particles, P, Rng, fit, clamp, ease } from "../../core/index.js";
import { VIOLET, GILT, lens } from "./_moon.js";

export const meta = {
  name: "Moon hit",
  desc: "A sword bite: one short white cut across the target and a few gold sparks thrown along the blow.",
  tags: ["melee", "impact", "hit", "slash", "moon", "directional", "one-shot"],
  size: [130, 100], origin: [50, 55], duration: 0.45, loop: false, fps: 30, bg: "dark",
  options: { palette: VIOLET, sparks: GILT, cut: 0.6, big: 1, seed: 2 },
};
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), b = o.big ? 1 : 0, L = b ? 29 : 19, ps = new Particles({ rng: R, sparks: o.sparks });
  for (let i = 0; i < (b ? 11 : 5); i++) { const a = R.range(-0.7, 0.45) - 0.15, sp = R.range(70, b ? 230 : 170); ps.spawn(P.SPARK, 0, 0, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.1, b ? 0.3 : 0.22)); }
  let t = 0;
  return {
    update(dt) { t += dt; ps.update(dt); },
    draw(p) {
      const k = clamp(t / (b ? 0.2 : 0.15));
      lens(p, 0, 0, o.cut, L * (0.8 + 0.3 * ease.outCubic(k)) * Math.min(1, 1.7 * (1 - k)), b ? 2.8 : 1.9, Math.min(1, t / 0.02) * Math.pow(1 - k, 1.4), C);
      ps.draw(p);
    },
  };
}
