// Moonfall: made for Everholt's moonlit night. A crescent draws itself in the air, then its light comes down like a blade.
import { Particles, Bits, Lights, P, PF, B, Rng, fit, sparkle, flare, band, clamp, smooth, seg, lerp, ease, noise, rand, TAU, WHITE, hex, mix, scale } from "../../core/index.js";

export const meta = {
  name: "Moonfall",
  desc: "A crescent moon draws itself high in the air while silver dust gathers, then its light drops like a blade: flash, floor rings, shards of light, mist.",
  tags: ["holy", "moon", "light", "strike", "spell", "impact", "one-shot"],
  size: [240, 220],
  origin: [120, 194],
  duration: 3,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#151b40", "#283a78", "#4264b0", "#7099dc", "#a8c8f4", "#dceaff", "#ffffff"], stone: "#4c4a6c", seed: 4 },
};

const HIT = 0.56, MOON = -150, MR = 23, HOLD = 1.1, SY = 0.16, OUTLINE = hex("#12122a");

export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), st = hex(o.stone), S = o.seed * 7;
  const ps = new Particles({ rng: R, ground: () => 0, sparks: [WHITE, C[5], C[4], C[2]], haze: C[3] });
  const bits = new Bits({ ground: () => 0 }), lights = new Lights();
  // shards of light that stand where the beam struck: [x, height, width, lean, birth, death]
  const shards = [[-31, 13, 5, -5], [-21, 23, 6, -6], [-12, 15, 5, -2], [10, 18, 5, 2], [19, 29, 7, 7], [30, 16, 5, 6], [40, 8, 4, 4], [-41, 9, 4, -4]].map(([x, h, w, l]) => ({ x, h, w, l, t0: HIT + Math.abs(x) * 0.0022, t1: R.range(1.75, 2.35), broke: false }));
  let t = 0, hit = false;

  // the crescent: a disc bitten by a second one; it draws itself tip to tip, then dissolves from the top
  function moon(p) {
    const grow = ease.inOutCubic(seg(t, 0.02, 0.4)), gone = seg(t, 1.45, 2.3), hot = t >= HIT && t < HIT + 0.07;
    if (gone >= 1) return;
    const cy = MOON + (1 - ease.outCubic(seg(t, 0, 0.5))) * -5;
    p.shade(-MR - 2, cy - MR - 2, MR + 2, cy + MR + 2, (x, y, out) => {
      const dx = x, dy = y - cy, d = Math.hypot(dx, dy);
      if (d > MR) return;
      const bx = dx - 10, by = dy + 5, e = Math.hypot(bx, by) - 19.5; // > 0: lit side
      const a = (((Math.atan2(dy, dx) + 0.9) % TAU) + TAU) % TAU / TAU; // along the crescent
      if (e <= 0) return;
      if (a > grow * 1.02) return;
      if (gone > 0 && rand(Math.floor(x), Math.floor(y), S) < gone * 1.25 - (y - cy + MR) / (MR * 2) * 0.35) return;
      let crater = 0; // dents in the lit face: dark floor, bright far lip
      for (const [qx, qy, qr] of [[-15, -4, 3.4], [-11.5, 7, 2.6], [-17, 5, 1.6], [-6, 15.5, 2.8], [-12, -13, 2.2], [3, 18, 1.7]]) {
        const q = Math.hypot(dx - qx, dy - qy) - qr;
        if (q < 0) crater = dx - qx + dy - qy < -qr * 0.5 ? 2 : 1;
        else if (q < 1 && dx - qx + dy - qy > 0) crater = 3;
      }
      const edge = MR - d;
      if (hot) return WHITE;
      out.c = edge < 1.4 ? WHITE : e < 1.1 ? C[3] : crater === 3 ? C[6] : crater === 2 ? C[3] : crater || e < 2.6 ? C[4] : edge < 3.5 ? C[6] : C[5];
      out.a = 1;
    });
    // a spark rides the drawing tip
    if (grow < 1 && t > 0.03) {
      const a = grow * TAU - 0.9;
      sparkle(p, Math.cos(a) * (MR - 1), cy + Math.sin(a) * (MR - 1), 4, C[5], C[3], 0.5);
    }
    const k = grow * (1 - gone);
    p.glow(-5, cy + 3, 48, C[3], 0.34 * k + (hot ? 0.3 : 0));
    p.glow(-8, cy + 4, 24, C[4], 0.3 * k);
  }

  // the beam: a slanted-edge column, white only at the heart, with slow veils of light moving in it
  function beam(p) {
    const fall = ease.inQuad(seg(t, HIT - 0.07, HIT)), end = seg(t, HOLD, 1.9);
    if (fall <= 0 || end >= 1) return;
    const a = t - HIT, y1 = lerp(MOON + 18, 0, fall), punch = a < 0 ? 0.5 : 1 - ease.outCubic(clamp(a / 0.34)), w0 = a < 0 ? 5 : 12 + 14 * punch;
    const thin = Math.pow(1 - end, 1.5);
    p.shade(-34, MOON + 14, 34, y1, (x, y, out) => {
      const u = (y - MOON - 14) / -(MOON + 14), w = w0 * (0.55 + 0.45 * u) * (0.3 + 0.7 * thin), v = Math.abs(x) / w;
      if (v > 1.5) return;
      const veil = noise(x * 0.5 + t * 1.3, S + 4) * 0.5 + noise(x * 1.1 - t * 1.9, S + 5) * 0.5; // -1..1, upright folds of light
      const dash = noise(y * 0.05 - t * 9 + Math.floor(x) * 3.7, S + 6); // streaks running down inside it
      // fades from the top down as it lets go
      const keep = clamp(1.6 - end * 2.4 + u * 0.8), soft = clamp(1.5 - v * 1.2);
      const k = (0.2 + 0.28 * (veil + 0.6) + (dash > 0.45 ? 0.22 : 0) + punch * 0.5) * soft * (0.5 + 0.5 * u) * keep;
      out.l = v < 0.4 ? C[5] : C[4];
      out.k = Math.max(0, k);
      if (punch > 0.6 && v < 0.62) out.c = v < 0.42 ? WHITE : C[5], out.a = 1;
      else if (v < (0.1 + 0.14 * punch) && keep > 0.3) out.c = WHITE, out.a = 0.9 * keep * (0.4 + 0.6 * u);
    });
    // hard edges: two hairlines of light
    if (a > 0.05) for (const s of [-1, 1]) p.line(s * w0 * 0.42 * thin, MOON + 16, s * w0 * thin, 0, C[4], (u) => (0.1 + 0.4 * u) * (1 - end));
    p.glowLine(0, MOON + 26, 0, y1, 12 + 16 * punch, C[3], (0.26 + 0.5 * punch) * (1 - end));
  }

  const ring = (p, near) => {
    for (const [t0, r, th] of [[HIT, 100, 5], [HIT + 0.11, 66, 3]]) {
      const k = seg(t, t0, t0 + 0.55);
      if (t >= t0 && k < 1) band(p, 0, 0, 8 + (r - 8) * ease.outCubic(k), SY, Math.max(1, th * (1 - k)), 1.15 - k, C.slice(2), (g) => Math.sin(g) >= 0 === near, k < 0.15);
    }
    // before the fall: a thin ring of light closing on the spot
    if (t < HIT) {
      const u = seg(t, 0, HIT), rr = lerp(46, 12, ease.inOutCubic(u));
      for (let i = 0; i < 90; i++) {
        const g = (i / 90) * TAU;
        if (Math.sin(g) >= 0 !== near || (i + Math.floor(t * 30)) % 9 < 3) continue;
        p.dot(Math.cos(g) * rr, Math.sin(g) * rr * SY, u > 0.7 ? C[5] : C[3], 0.3 + 0.7 * u);
      }
      if (near) p.glow(0, 0, 16 + 18 * u, C[3], 0.35 * u);
    }
  };

  // one blade of light: dark outline, lit left face, deep right face, a white ridge
  function shard(p, s) {
    if (t < s.t0 || t > s.t1) return;
    const g = ease.outBack(clamp((t - s.t0) / 0.1)), h = s.h * g, age = clamp((t - s.t0) / (s.t1 - s.t0)), white = t - s.t0 < 0.07;
    for (let y = 0; y < h; y++) {
      const u = y / h, hw = (s.w / 2) * Math.min(1, (1 - u) * 1.5) * (0.75 + 0.25 * Math.min(1, u * 5)), cx = s.x + s.l * u;
      for (let x = Math.floor(cx - hw - 1); x <= Math.ceil(cx + hw); x++) {
        const d = x + 0.5 - cx;
        if (Math.abs(d) > hw + 0.9) continue;
        const gl = Math.abs(u - ((t * 1.1 + s.x * 0.03) % 1.6)) < 0.07;
        p.px(x, -1 - y, white ? WHITE : Math.abs(d) > hw ? (d < 0 ? C[2] : C[0]) : gl ? WHITE : Math.abs(d + 0.6) < 0.6 ? C[6] : d < 0 ? mix(C[4], C[3], age) : mix(C[3], C[1], 0.35 + age * 0.4));
      }
    }
    p.glow(s.x + s.l * 0.5, -h * 0.5, h * 0.8, C[3], 0.22 * (1 - age * 0.6));
  }

  return {
    update(dt) {
      t += dt;
      // silver dust drawn up to the moon
      if (t < HIT - 0.08 && R.chance(0.45)) {
        const x = R.range(-46, 46), y = R.range(-60, -6);
        ps.spawn(P.MOTE, x, y, -x * 1.1, -R.range(60, 150), R.range(0.3, 0.55), R.pick([C[3], C[4], C[5]]), 0.7);
      }
      if (t < HIT && R.chance(0.2)) ps.spawn(P.STAR, R.range(-26, 26), MOON + R.range(-22, 22), 0, 0, R.range(0.25, 0.5), R.pick([WHITE, C[5]]), R.range(0.6, 1.8));
      if (!hit && t >= HIT) {
        hit = true;
        lights.add(0, -30, 104, C[3], 0.9, 0.8);
        lights.add(0, -10, 46, WHITE, 0.9, 0.12);
        for (let i = 0; i < 64; i++) {
          const a = -Math.PI / 2 + R.range(-1.35, 1.35), sp = R.range(110, 320);
          ps.spawn(P.SPARK, R.range(-5, 5), -2, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.25, 0.7));
        }
        for (let i = 0; i < 20; i++) {
          const a = -Math.PI / 2 + R.range(-1.1, 1.1), sp = R.range(50, 170);
          ps.spawn(P.STAR, R.range(-6, 6), -6, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.5, 1.1), R.pick([WHITE, C[5], C[4]]), R.range(0.8, 2.6));
        }
        for (let i = 0; i < 24; i++) {
          const s = i % 2 ? 1 : -1;
          ps.spawn(i % 3 ? P.VAPOUR : P.SMOKE, s * R.range(3, 16), -R.range(1, 6), s * R.range(40, 150), -R.range(1, 12), R.range(1, 1.9), mix(C[2], C[3], R.range(0, 0.8)), R.range(4, 8), R.range(0, 0.08), R.chance(0.4) ? PF.BACK : 0);
        }
        for (let i = 0; i < 30; i++) {
          const a = -Math.PI / 2 + R.range(-1.1, 1.1), sp = R.range(70, 250);
          ps.spawn(P.GRIT, R.range(-6, 6), -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.9, 1.5), R.pick([st, scale(st, 0.7), mix(st, C[4], 0.35)]), R.chance(0.4) ? 2 : 1);
        }
      }
      // in the column: dust sinking through the light, then everything lifting off
      if (t > HIT + 0.1 && t < HOLD && R.chance(0.35)) ps.spawn(P.FLAKE, R.range(-9, 9), R.range(-118, -26), R.range(-3, 3), R.range(10, 26), R.range(0.5, 0.9), R.pick([WHITE, C[5]]), R.range(0.5, 1.4));
      if (t > HOLD && t < 1.95 && R.chance(0.75)) ps.spawn(R.chance(0.25) ? P.STAR : P.MOTE, R.range(-10, 10), R.range(-132, -4) * (1 - seg(t, HOLD, 1.95) * 0.5), R.range(-14, 14), -R.range(20, 60), R.range(0.4, 0.8), R.pick([WHITE, C[5], C[4]]), R.range(0.5, 1.4));
      for (const s of shards)
        if (!s.broke && t >= s.t1) {
          s.broke = true;
          for (let i = 0; i < 4 + s.h * 0.35; i++) {
            const u = R.next ? R.range(0, 1) : 0.5;
            ps.spawn(P.MOTE, s.x + s.l * u + R.range(-2, 2), -s.h * u, R.range(-22, 22), -R.range(8, 46), R.range(0.3, 0.6), R.pick([WHITE, C[5], C[4], C[3]]), 0.7);
          }
        }
      bits.update(dt), ps.update(dt), lights.update(dt);
    },
    drawBack(p) {
      ring(p, false);
      ps.draw(p, "back");
      for (const s of shards.filter((q, i) => i % 3 === 0)) shard(p, s);
    },
    draw(p) {
      beam(p);
      moon(p);
      // the lit pool on the floor
      const pool = t >= HIT ? 1 - smooth(HOLD, 2.5, t) : 0;
      if (pool > 0)
        for (let x = -44; x <= 44; x++) {
          const u = Math.abs(x) / 44, k = (1 - u) * pool - rand(x, S + 8) * 0.3;
          if (k > 0) p.dot(x, 0, k > 0.55 ? WHITE : k > 0.3 ? C[5] : C[3], 1), k > 0.35 && p.dot(x, 1, C[2], 0.8);
          if (k > 0 && x % 6 === 0) p.glow(x, 0, 9, C[3], 0.28 * k);
        }
      for (const s of shards.filter((q, i) => i % 3)) shard(p, s);
      ring(p, true);
      ps.draw(p, "front");
      const f = (t - HIT) / 0.26;
      if (f >= 0 && f < 1) {
        if (f < 0.27) p.circle(0, -6, 17, C[5]), p.circle(0, -6, 14, WHITE);
        flare(p, 0, -7, 52 * Math.pow(1 - f, 1.4), 1 - f, C.slice(2));
      }
      lights.draw(p);
    },
  };
}
