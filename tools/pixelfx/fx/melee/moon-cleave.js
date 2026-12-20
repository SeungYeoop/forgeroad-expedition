// Made for Everholt: the sky-cleave landing. One heavy crescent falls and a short crack runs ahead.
import { Particles, Bits, P, PF, B, Rng, fit, clamp, smooth, TAU, WHITE, hex, mix, scale } from "../../core/index.js";
import { VIOLET, GILT, crescent } from "./_moon.js";

export const meta = {
  name: "Moon cleave",
  desc: "A heavy crescent comes down in front, a short glowing crack runs ahead, a little rock, dust and a few sparks.",
  tags: ["melee", "slash", "slam", "ground", "moon", "heavy", "directional", "one-shot"],
  size: [210, 140], origin: [75, 110], duration: 1.3, loop: false, fps: 30, bg: "ground",
  options: { palette: VIOLET, sparks: GILT, stone: "#4c4a6c", reach: 62, size: 1, seed: 6 },
};
const X0 = 26;
// o.ground(x) -> floor height there (0 = level with the caster), so it follows slopes
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), st = hex(o.stone), DARK = hex("#120a2a"), G = (x) => Math.round(clamp(o.ground ? o.ground(x) : 0, -70, 30));
  const A = { cx: 0, cy: -21, R: 43 * o.size, sy: 0.86, rot: 0, a0: -2.0, a1: 0.55, W: 10 * o.size, t0: 0, sweep: 0.05, hold: 0.05, trail: 0.18, seed: 31 };
  const ps = new Particles({ rng: R, ground: () => 0, sparks: o.sparks }), bits = new Bits({ ground: G }), at = (x) => 0.03 + ((x - X0) / o.reach) * 0.1;
  const crack = []; let cy = 0; for (let x = X0 - 8; x < X0 + o.reach; x++) { R.chance(0.45) && (cy = clamp(cy + R.sign(), 0, 3)); crack.push([x, cy + G(x)]); }
  let t = 0, hit = false;
  return {
    update(dt) {
      t += dt;
      if (!hit) {
        hit = true;
        for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + R.range(-0.7, 1.2), sp = R.range(80, 230); ps.spawn(P.SPARK, X0 + 8, G(X0 + 8) - 3, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.15, 0.35)); }
        for (let i = 0; i < 9; i++) { const s = i % 3 ? 1 : -1; ps.spawn(P.DUST, X0 + s * R.range(2, 14), -1, s * R.range(30, 90), -R.range(2, 12), R.range(0.35, 0.6), mix(st, C[3], 0.2), R.range(1.5, 3), R.range(0, 0.04), PF.BACK); }
        for (let i = 0; i < 7; i++) { const x = X0 + R.range(0, o.reach * 0.7); bits.add({ kind: B.CHUNK, x, y: G(x) - 2, vx: R.range(-25, 60), vy: -R.range(70, 170), g: 1, drag: 0.4, bounce: 0.3, life: R.range(0.5, 0.85), a: R.range(0, TAU), va: R.range(-14, 14), s: R.int(1, 2), ramp: [DARK, scale(st, 0.6), st, scale(st, 1.4), mix(st, WHITE, 0.4)] }); }
      }
      ps.update(dt); bits.update(dt);
    },
    drawBack(p) { ps.draw(p, "back"); },
    draw(p) {
      const end = 1 - smooth(0.7, 1.15, t);
      for (const [x, y] of crack) { const a = t - at(Math.max(X0, x)); if (a < 0 || end <= 0) continue; const h = clamp(1 - a / 0.6); p.dot(x, y, h > 0.8 ? C[5] : h > 0.45 ? C[4] : h > 0.2 ? C[3] : C[1], end); p.dot(x, y + 1, h > 0.5 ? C[2] : DARK, end); x % 9 === 0 && p.glow(x, y, 6, C[3], 0.2 * h); }
      for (const b of bits.list) { const s = b.s, f = Math.min(1, b.life / 0.3); for (let y = 0; y <= s; y++) for (let x = 0; x <= s; x++) p.dot(b.x + x - s / 2, b.y - y, x + y < s ? scale(st, 1.4) : x === s ? DARK : st, f); }
      crescent(p, A, t, C); ps.draw(p, "front");
    },
  };
}
