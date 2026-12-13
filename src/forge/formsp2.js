// 무기+무기 융합 형태 특수 2판 (12/13 저녁, docs/plan/ww-remake-1213b.md): 채찍 줄 — 무기마다 제 특수 (우르미 강철 꽃 · 작살 · 도리깨 타작 · 포획봉 올가미 …)
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as SKF from "./skillfx.js";
import { ropeLine } from "./flexwpn.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const ELC = { fire: [0x8a2a10, 0xff8a30, 0xffd890], wind: [0x2a7a68, 0x5ac0a0, 0xe0fff0], arcane: [0x5a3890, 0xa878e0, 0xf6eaff] };

export function formSpecials2(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, arcFx, VFX, streak, glint, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const hand = (X) => { const ws = X.W.ws; return [ws.x, ws.y]; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  // 겨눈 줄 위 첫 적 (없으면 겨눈 쪽 ±0.4 안 가장 가까운 적)
  const firstOn = (X, sx, sy, ang, reach) => {
    let best = null, bd = reach;
    for (const t of alive(X)) {
      const [tx, ty] = cen(t), dx = tx - sx, dy = ty - sy, al = dx * Math.cos(ang) + dy * Math.sin(ang), off = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));
      al > 0 && al < bd && off < 10 + t.body.h / 2 && ((bd = al), (best = t));
    }
    if (!best) for (const t of alive(X)) { const [tx, ty] = cen(t), d = Math.hypot(tx - sx, ty - sy), da = Math.abs(Math.atan2(Math.sin(Math.atan2(ty - sy, tx - sx) - ang), Math.cos(Math.atan2(ty - sy, tx - sx) - ang))); d < bd && da < 0.4 && ((bd = d), (best = t)); }
    return best;
  };
  const near = (X, x, y, r, skip) => alive(X).filter((t) => !skip?.has(t) && Math.hypot(t.body.x - x, t.body.y - t.body.h / 2 - y) < r);
  const aimOf = (X, c) => c.ang ?? (c.dir > 0 ? 0 : Math.PI);
  const rope = (g, x0, y0, x1, y1, kind, W, u = 1) => ropeLine(g, x0, y0, x1, y1, u, kind, W);
  const pin = (X, t, dur) => { const x = t.body.x; let T = 0; addItem(X, { tick(dt) { T += dt; if (T > dur || t.dead) return !1; (t.body.x = x), (t.body.vx = 0); return !0; }, shift(S) { void S; } }); };
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);

  // ── 우르미 · 강철 꽃: 몸째 세 바퀴 — 띠 셋이 둘레를 원반처럼 베고, 마지막에 세 갈래로 앞을 후려침 ──
  const ribbonStorm = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.ph = 0), (c.turn = -1), (c.cf = { a: -Math.PI / 2, len: 20, lag: 0.004, slack: 0 }), X.snd("swing", 0.7); },
    move: lock(0.86),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20, T0 = 0.12, TT = 0.26;
      if (c.ph === 0) (c.cf.len = 20 + (B.r - 20) * Math.min(1, c.t / T0)), c.t >= T0 && (c.ph = 1);
      if (c.ph === 1) {
        const u = (c.t - T0) / TT, i = Math.floor(u);
        (c.cf.a = -Math.PI / 2 + d * u * TAU), (c.cf.len = B.r), (c.cf.lag = 0.003);
        if (i !== c.turn && i < B.turns) {
          (c.turn = i), X.snd("swing_quick", 1.0 + i * 0.12);
          for (const k of [0, 1, 2]) arcFx(sc, cx, cy, B.r + 2 - k * 6, -Math.PI / 2, Math.PI * 1.5, d, { w: 2, dur: 200 + k * 40, ry: 0.45, core: 0xfaf4e8, mid: 0xc4beb2, edge: 0x787470 });
          X.W.hitRadius(cx, cy, B.r + 8, new Set(), P(X, B.spin, { knock: 60, stagger: 0.4, arc: "spin" }));
          for (const t of near(X, cx, cy, B.r + 30)) t.body.vx += (cx - t.body.x) * 2.2; // 도는 띠에 휘말려 안으로
        }
        u >= B.turns && ((c.ph = 2), (c.t2 = c.t), X.snd("swingHeavy", 1.2));
      }
      if (c.ph === 2) {
        const k = Math.min(1, (c.t - c.t2) / 0.1);
        (c.cf.a = d > 0 ? 0 : Math.PI), (c.cf.len = B.r + (B.reach - B.r) * k), (c.cf.lag = 0.002);
        if (k >= 1 && !c.lashed) {
          c.lashed = 1;
          for (const o of [-0.16, 0, 0.16]) {
            const a = (d > 0 ? 0 : Math.PI) + o, ex = cx + Math.cos(a) * B.reach, ey = cy + Math.sin(a) * B.reach;
            SKF.cut(sc, cx + d * 10, cy, ex, ey, { w: 2, d: 0.22, pal: [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e] });
            X.W.hitRect(Math.min(cx, ex), Math.min(cy, ey) - 8, Math.abs(ex - cx), Math.abs(ey - cy) + 16, c.lhs ??= new Set(), P(X, B.lash, { knock: 160, stagger: 0.7 }));
          }
          sparks(sc, cx + d * B.reach, cy, 6), X.fx.shake(3), X.fx.stop(0.05), X.snd("crit", 1.3);
        }
        c.t - c.t2 > 0.22 && ((c.ph = 3), (c.t3 = c.t));
      }
      if (c.ph === 3) { const k = Math.min(1, (c.t - c.t3) / 0.2); (c.cf.len = B.reach - (B.reach - 16) * k), (c.cf.slack = k * 0.4), k >= 1 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 + (Math.floor(c.t / 0.07) % 2) : c.ph === 2 ? (c.t - c.t2 < 0.08 ? 3 : 4) : 5),
  });

  // ── 쌍아 끈칼 · 쌍아 돌개: 끈 비수가 몸 둘레를 두 바퀴 돌며 베다가 앞 적에 꽂혀 묶고, 당겨 뽑음 ──
  const fangOrbit = (F, B) => ({
    dur: 1.9,
    start(X, c) { (c.ph = 0), (c.cf = { a: Math.PI / 2, len: 14, lag: 0.002, slack: 0 }), X.snd("swing", 1.1); },
    move: lock(0.85),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 18;
      if (c.ph === 0) {
        const u = c.t / 0.5, q = Math.PI / 2 + d * u * 2 * TAU;
        (c.cf.a = q), (c.cf.len = 14 + Math.min(1, u * 3) * (B.r - 14));
        const hi = Math.floor(u * 4);
        if (hi !== c.hi && hi < 4) { (c.hi = hi), X.W.hitRadius(cx, cy, B.r + 6, new Set(), P(X, B.cut, { knock: 40, stagger: 0.3, arc: "spin" })), X.snd("swing_quick", 1.5 + hi * 0.05), arcFx(sc, cx, cy, B.r, q - d * 1.2, q, d, { w: 3, dur: 120, ry: 0.6 }); }
        if (u >= 1) {
          (c.ph = 1), (c.t1 = c.t);
          const [hx, hy] = hand(X);
          c.tgt = firstOn(X, hx, hy, d > 0 ? 0 : Math.PI, B.reach);
          (c.fx = hx), (c.fy = hy), (c.ex = c.tgt ? c.tgt.body.x : hx + d * B.reach), (c.ey = c.tgt ? c.tgt.body.y - c.tgt.body.h / 2 : hy);
          X.snd("swingHeavy", 1.4);
        }
      }
      if (c.ph === 1) {
        const u = Math.min(1, (c.t - c.t1) / 0.12);
        c.cf = { free: !0, x: c.fx + (c.ex - c.fx) * u, y: c.fy + (c.ey - c.fy) * u };
        if (u >= 1) {
          (c.ph = 2), (c.t2 = c.t);
          if (c.tgt && !c.tgt.dead) { hit(X, c.tgt, P(X, B.bite, { knock: 0, stagger: 1.4 })), stun(c.tgt, B.bind), pin(X, c.tgt, B.bind), glint(sc, c.ex, c.ey, 1.6), sparks(sc, c.ex, c.ey, 5), X.fx.stop(0.05), X.snd("crit", 1.4); }
          else dust(sc, c.ex, c.ey, 3);
        }
      }
      if (c.ph === 2) {
        const t = c.tgt, on = t && !t.dead;
        c.cf = { free: !0, x: on ? t.body.x : c.ex, y: on ? t.body.y - t.body.h / 2 : c.ey };
        if (c.t - c.t2 > 0.35) {
          (c.ph = 3), (c.t3 = c.t);
          on && (hit(X, t, P(X, B.rip, { knock: 140, stagger: 0.6 }, -d)), sparks(sc, t.body.x, t.body.y - 10, 6), X.snd("swing", 1.6));
        }
      }
      if (c.ph === 3) {
        const u = Math.min(1, (c.t - c.t3) / 0.18), [hx, hy] = hand(X), x0 = c.cf.x, y0 = c.cf.y;
        c.cf = { free: !0, x: x0 + (hx - x0) * u, y: y0 + (hy - y0) * u };
        u >= 1 && (c.done = !0);
      }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 1 + (Math.floor(c.t / 0.08) % 2) : c.ph === 1 ? 3 : c.ph === 2 ? 4 : 5),
  });

  // ── 연검 · 꽃잎 찌르기: 휘는 칼날을 부채꼴로 여덟 번 튕겨 찌름 (위 → 아래 → 위 …) ──
  const flickFan = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.n = 0), (c.cf = { a: c.dir > 0 ? 0 : Math.PI, len: 16, lag: 0.0015, slack: 0 }), X.snd("swing", 1.3); },
    move: lock(0.8),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, T0 = 0.1, every = 0.085, i = Math.floor((c.t - T0) / every);
      if (c.t < T0) return;
      const k = ((c.t - T0) % every) / every, o = (i % 2 ? 1 : -1) * (0.15 + 0.5 * ((i * 0.37) % 1)), a = (d > 0 ? 0 : Math.PI) + o * d;
      (c.cf.a = a), (c.cf.len = 16 + (B.reach - 16) * Math.sin(Math.min(1, k * 1.6) * Math.PI));
      if (i < B.n && i >= c.n) {
        c.n = i + 1;
        const [hx, hy] = hand(X), ex = hx + Math.cos(a) * B.reach, ey = hy + Math.sin(a) * B.reach;
        SKF.thrust(sc, hx, hy, a, B.reach, { w: 2, d: 0.12, pal: [0xfaf4e8, 0xe8e0d4, 0xc4beb2, 0x787470, 0x3a383e] });
        const hs = new Set();
        for (let s = 0.4; s <= 1; s += 0.2) X.W.hitRadius(hx + Math.cos(a) * B.reach * s, hy + Math.sin(a) * B.reach * s, 8, hs, P(X, B.flick, { knock: 30, stagger: 0.25 }));
        hs.size && (sparks(sc, ex, ey, 2), glint(sc, ex, ey, 0.8));
        X.snd("swing_quick", 1.6 + (i % 3) * 0.1);
        i === B.n - 1 && X.fx.shake(2);
      }
      c.t > T0 + every * B.n + 0.15 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : 1 + (Math.floor(c.t / 0.085) % 2) * 2),
  });

  // ── 작살 · 작살 던지기: 겨눈 쪽으로 던져 첫 적을 꿰고, 밧줄로 끌어와 내 앞 땅에 내리꽂음 (벽이면 그리로 날아감) ──
  const harpoon = (F, B) => ({
    dur: 2.0,
    start(X, c, I) { (c.ph = 0), (c.ang = X.W.aimAngle(I)), (c.g = X.sc.add.graphics().setDepth(20.6)), X.snd("swing", 0.8); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.zip) { const dx = c.ex - X.p.cx, dy = c.ey + 20 - b.y, L = Math.hypot(dx, dy) || 1; (b.vx = (dx / L) * 520), (b.vy = (dy / L) * 520); return !0; }
      (b.vx *= 0.8), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, [hx, hy] = hand(X);
      if (c.ph === 0 && c.t > 0.14) {
        (c.ph = 1), (c.t1 = c.t), (p.wThrown = !0), (c.x = hx), (c.y = hy), X.snd("swingHeavy", 0.9);
        c.img = sc.add.image(hx, hy, X.W.ws.texture.key).setDepth(21).setOrigin(0.5, 0.5).setRotation(c.ang);
      }
      if (c.ph === 1) {
        const sp = 560 * dt;
        (c.x += Math.cos(c.ang) * sp), (c.y += Math.sin(c.ang) * sp);
        const t = alive(X).find((e) => Math.abs(e.body.x - c.x) < e.body.w / 2 + 4 && c.y > e.body.y - e.body.h - 2 && c.y < e.body.y + 2);
        if (t) {
          (c.ph = 2), (c.t2 = c.t), (c.tgt = t);
          hit(X, t, P(X, B.skewer, { knock: 0, stagger: 1.5 })), sparks(sc, c.x, c.y, 6), glint(sc, c.x, c.y, 1.5), X.fx.stop(0.06), X.snd("crit", 1.2);
          c.heavy = !isLight(X, t);
        } else if (solid(X, c.x, c.y)) { (c.ph = 4), (c.zip = !0), (c.ex = c.x), (c.ey = c.y), (c.t4 = c.t), dust(sc, c.x, c.y, 4), X.snd("thud", 1.6); }
        else if (Math.hypot(c.x - hx, c.y - hy) > B.reach) (c.ph = 5), (c.t5 = c.t);
      }
      if (c.ph === 2) {
        // 끌어옴 (무거운 적은 조금만) → 내 앞에 오면 내리꽂음
        const t = c.tgt, tx = p.cx + d * 24, u = Math.min(1, (c.t - c.t2 - 0.08) / 0.26);
        if (!t.dead && u > 0 && !c.heavy) (t.body.x += (tx - t.body.x) * Math.min(1, u * 0.5 + 0.2)), (t.body.vx = 0);
        (c.x = t.body.x), (c.y = t.body.y - t.body.h / 2);
        if (u >= 1) {
          (c.ph = 3), (c.t3 = c.t);
          const gx = c.heavy ? t.body.x : tx, gy = groundY(X, gx, b.y - 8);
          hit(X, t, P(X, B.slam, { knock: 60, stagger: 1.0, arc: "heavy" }, d), { knockUp: 80 });
          X.W.hitRadius(gx, gy - 10, 30, new Set([t]), P(X, B.slam * 0.4, { knock: 180, stagger: 0.5 }));
          dust(sc, gx, gy, 10), crackFx(sc, gx, gy, 20, d), crackFx(sc, gx, gy, 14, -d), X.fx.shake(5), X.fx.stop(0.08), X.snd("thud", 0.9);
          (c.x = gx), (c.y = gy - 6), c.img.setRotation(Math.PI / 2);
        }
      }
      if (c.ph === 3 && c.t - c.t3 > 0.3) (c.ph = 5), (c.t5 = c.t);
      if (c.ph === 4 && (Math.hypot(c.ex - p.cx, c.ey + 20 - b.y) < 16 || c.t - c.t4 > 0.6)) (c.zip = !1), (b.vy = -240), (c.ph = 5), (c.t5 = c.t);
      if (c.ph === 5) {
        const u = Math.min(1, (c.t - c.t5) / 0.16);
        (c.x += (hx - c.x) * u), (c.y += (hy - c.y) * u);
        u >= 1 && (c.done = !0);
      }
      if (c.img) { c.ph !== 3 && c.img.setRotation(c.ph === 5 ? Math.atan2(c.y - hy, c.x - hx) : c.ang), c.img.setPosition(Math.round(c.x), Math.round(c.y)); rope(c.g, hx, hy, c.x, c.y, "whip", X.W, c.ph === 1 ? 0.6 : 1); }
    },
    end(X, c) { c.img?.destroy(), c.g?.destroy(), (X.p.wThrown = !1); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 2 : c.ph === 2 ? 3 : c.ph === 3 ? 4 : 5),
  });

  // ── 갈고리 도끼 · 도끼 줄타기: 도끼를 던져 박고, 손목 끈을 당겨 그리로 날아가 두 발로 차고 뽑아 듦 ──
  const axeTether = (F, B) => ({
    dur: 2.0,
    start(X, c, I) { (c.ph = 0), (c.ang = X.W.aimAngle(I)), (c.g = X.sc.add.graphics().setDepth(20.6)), X.snd("swing", 0.7); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 2) { const dx = c.x - c.dir * 14 - X.p.cx, dy = c.y + 16 - b.y, L = Math.hypot(dx, dy) || 1; (b.vx = (dx / L) * B.zip), (b.vy = (dy / L) * B.zip * 0.8 - 30); return !0; }
      (b.vx *= 0.8), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, [hx, hy] = hand(X);
      if (c.ph === 0 && c.t > 0.18) { (c.ph = 1), (c.t1 = c.t), (p.wThrown = !0), (c.x = hx), (c.y = hy), (c.rot = 0), (c.img = sc.add.image(hx, hy, X.W.ws.texture.key).setDepth(21)), X.snd("swingHeavy", 1.0); }
      if (c.ph === 1) {
        (c.x += Math.cos(c.ang) * 480 * dt), (c.y += Math.sin(c.ang) * 480 * dt), (c.rot += dt * 22 * d);
        const t = alive(X).find((e) => Math.abs(e.body.x - c.x) < e.body.w / 2 + 6 && c.y > e.body.y - e.body.h - 4 && c.y < e.body.y + 4);
        const wall = solid(X, c.x, c.y), far = Math.hypot(c.x - hx, c.y - hy) > B.reach;
        if (t || wall || far) {
          (c.tgt = t), (c.ph = far && !t && !wall ? 4 : 2), (c.t2 = c.t);
          t && (hit(X, t, P(X, B.bite, { knock: 0, stagger: 1.4 })), stun(t, 0.8), sparks(sc, c.x, c.y, 5), X.fx.stop(0.05), X.snd("thud", 1.3));
          wall && (dust(sc, c.x, c.y, 5), X.snd("thud", 1.4));
          (c.rot = d > 0 ? 0.6 : -0.6), c.ph === 2 && X.snd("swing", 0.7);
        }
      }
      if (c.ph === 2) {
        c.tgt && !c.tgt.dead && ((c.x = c.tgt.body.x), (c.y = c.tgt.body.y - c.tgt.body.h / 2));
        p.iframes = Math.max(p.iframes, 0.1);
        if (Math.hypot(c.x - p.cx, c.y - (b.y - 20)) < 22 || c.t - c.t2 > 0.5) {
          (c.ph = 3), (c.t3 = c.t), (b.vx = -d * 200), (b.vy = -260);
          const t = c.tgt;
          t && !t.dead && hit(X, t, P(X, B.kick, { knock: 320, stagger: 0.9, arc: "heavy" }, d), { knockUp: 160 });
          X.W.hitRadius(c.x, c.y, 26, new Set(t ? [t] : []), P(X, B.kick * 0.5, { knock: 200, stagger: 0.5 }, d));
          dust(sc, c.x, c.y, 6), X.fx.shake(5), X.fx.stop(0.08), X.snd("thud", 1.0), X.snd("punch", 0.8);
        }
      }
      if (c.ph === 3 && c.t - c.t3 > 0.1) (c.ph = 4), (c.t4 = c.t);
      if (c.ph === 4) {
        const u = Math.min(1, (c.t - (c.t4 ?? c.t2)) / 0.18);
        (c.x += (hx - c.x) * u), (c.y += (hy - c.y) * u), (c.rot += dt * 20 * d);
        u >= 1 && (c.done = !0);
      }
      if (c.img) c.img.setPosition(Math.round(c.x), Math.round(c.y)).setRotation(c.rot), rope(c.g, hx, hy, c.x, c.y, "whip", X.W, c.ph === 1 ? 0.5 : 1);
    },
    end(X, c) { c.img?.destroy(), c.g?.destroy(), (X.p.wThrown = !1); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 : c.ph === 2 ? 2 : c.ph === 3 ? 3 : 5),
  });

  // ── 도리깨 · 타작: 앞으로 걸어 나가며 네 번 연달아 넘겨 내리찍음 — 찍을 때마다 앞 땅이 튀고 적이 뜬다 ──
  const thresh = (F, B) => ({
    dur: 2.2,
    start(X, c) { (c.n = 0), (c.per = B.every), (c.nn = B.n), (c.cf = { a: -Math.PI / 2, len: 10, lag: 0.008, slack: 0 }), X.snd("swing", 0.7); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < c.per * c.nn ? c.dir * B.walk : b.vx * 0.8), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, per = B.every, i = Math.floor(c.t / per), k = (c.t % per) / per;
      // 한 번: 머리 위 뒤로 넘겼다(0~0.55) → 앞 땅으로 내리꽂음(0.55~0.75) → 박힘
      const q = k < 0.55 ? -Math.PI / 2 - (1 - k / 0.55) * 1.2 : k < 0.75 ? -Math.PI / 2 + ((k - 0.55) / 0.2) * (Math.PI / 2 + 0.75) : 0.75;
      (c.cf.a = d > 0 ? q : Math.PI - q), (c.cf.len = 12), (c.cf.lag = 0.01);
      if (i < B.n && k >= 0.75 && c.n <= i) {
        c.n = i + 1;
        const gx = p.cx + d * 30, gy = groundY(X, gx, b.y - 6), last = c.n === B.n;
        X.W.hitRect(d > 0 ? p.cx + 6 : p.cx - 46, gy - 30, 40, 32, new Set(), P(X, B.smash * (last ? 1.6 : 1), { knock: last ? 220 : 60, stagger: 0.6, arc: last ? "heavy" : void 0 }, d));
        for (const t of near(X, gx, gy - 12, 30)) isLight(X, t) && (t.body.vy = -(last ? 300 : 200));
        dust(sc, gx, gy, last ? 12 : 6), crackFx(sc, gx, gy, last ? 24 : 12, d), VFX.puff(sc, "rock", "earth", gx, gy - 2, last ? 6 : 3);
        X.fx.shake(last ? 5 : 2.5), last && X.fx.stop(0.07), X.snd("thud", last ? 0.8 : 1.1 + i * 0.05);
      }
      c.t > per * B.n + 0.2 && (c.done = !0);
    },
    pose: (Fm, c) => { const k = (c.t % c.per) / c.per; return spF(Fm, Math.floor(c.t / c.per) >= c.nn ? 5 : k < 0.3 ? 0 : k < 0.55 ? 1 : k < 0.75 ? 2 : 3); },
  });

  // ── 포획봉 · 올가미 휘돌리기: 올가미로 앞 적을 걸어 머리 위로 들어 두 바퀴 돌려 둘레를 치고 앞으로 던짐 ──
  const lassoSpin = (F, B) => ({
    dur: 2.2,
    start(X, c) {
      const p = X.p;
      (c.ph = 0), (c.g = X.sc.add.graphics().setDepth(20.6));
      let best = null, bd = B.reach;
      for (const t of alive(X)) { const dx = (t.body.x - p.cx) * c.dir; dx > 0 && dx < bd && Math.abs(t.body.y - p.body.y) < 40 && ((bd = dx), (best = t)); }
      c.tgt = best && isLight(X, best) ? best : null;
      c.heavy = best && !c.tgt ? best : null;
      X.snd("swing", 0.9);
    },
    move: lock(0.75),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, [hx, hy] = hand(X), t = c.tgt, cx = p.cx, cy = b.y - 30;
      c.g.clear();
      if (c.ph === 0 && c.t > 0.16) {
        (c.ph = 1), (c.t1 = c.t);
        if (t) hit(X, t, P(X, B.catch, { knock: 0, stagger: 2 })), glint(sc, t.body.x, t.body.y - t.body.h, 1.2), X.snd("crit", 1.6);
        else if (c.heavy) hit(X, c.heavy, P(X, B.catch * 2, { knock: 0, stagger: 1.4 })), (c.done = !0), X.snd("punch", 1.2), sparks(sc, c.heavy.body.x, c.heavy.body.y - 20, 5);
        else c.done = !0;
      }
      if (c.ph === 1 && t && !t.dead) {
        // 들어 올림 → 머리 위 두 바퀴 (둘레를 친다) → 앞으로 던짐
        const u = c.t - c.t1, R = B.r;
        let x, y;
        if (u < 0.2) { const e = u / 0.2; (x = t.body.x + (cx + d * R - t.body.x) * e), (y = t.body.y - (t.body.y - (cy + 8)) * e); }
        else if (u < 0.2 + B.turns * 0.3) {
          const q = ((u - 0.2) / 0.3) * TAU * d, i = Math.floor((u - 0.2) / 0.15);
          (x = cx + Math.cos(q) * R), (y = cy + 8 + Math.sin(q) * R * 0.35);
          if (i !== c.hi) { (c.hi = i), X.W.hitRadius(x, y - 8, 26, new Set([t]), P(X, B.swing, { knock: 220, stagger: 0.6 }, Math.sign(x - cx) || d)), X.snd("swing", 1.0 + i * 0.1); }
          Math.random() < 0.5 && VFX.puff(sc, "smoke", "none", x, y - 8, 1);
        } else {
          (c.ph = 2), (c.t2 = c.t);
          hit(X, t, P(X, B.toss, { knock: 0, stagger: 1.2, arc: "heavy" }));
          const x0 = t.body.x, y0 = t.body.y, x1 = cx + d * 110, y1 = groundY(X, x1, b.y - 6);
          let T = 0;
          const hs = new Set([t]);
          addItem(X, {
            tick(dt) {
              T += dt;
              if (t.dead) return !1;
              const v = Math.min(1, T / 0.36);
              (t.body.x = x0 + (x1 - x0) * v), (t.body.y = y0 + (y1 - y0) * v - Math.sin(v * Math.PI) * 30), (t.body.vx = 0), (t.body.vy = 0);
              for (const o of alive(X)) !hs.has(o) && Math.abs(o.body.x - t.body.x) < (o.body.w + t.body.w) / 2 && Math.abs(o.body.y - t.body.y) < 24 && (hs.add(o), hit(X, o, P(X, B.swing, { knock: 260, stagger: 0.7 }, d)));
              if (v >= 1) { dust(X.sc, x1, y1, 10), SKF.shock(X.sc, x1, y1, 32), X.W.hitRadius(x1, y1 - 10, 32, hs, P(X, B.swing, { knock: 160, stagger: 0.5 })), X.fx.shake(5), X.snd("thud", 0.9); return !1; }
              return !0;
            },
          });
          X.snd("swingHeavy", 0.9);
        }
        if (c.ph === 1) (t.body.x = x), (t.body.y = y), (t.body.vx = 0), (t.body.vy = 0), (c.nx = x), (c.ny = y - t.body.h * 0.6);
      }
      // 장대 끝에서 올가미까지 밧줄
      if (c.ph === 1 && t && !t.dead) {
        rope(c.g, hx, hy, c.nx, c.ny, "whip", X.W);
        c.g.lineStyle(1, 0x74502e, 1).strokeEllipse(c.nx, c.ny, t.body.w + 2, 5);
      }
      c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 + (Math.floor(c.t / 0.08) % 2) : c.t - c.t2 < 0.12 ? 3 : 5),
  });

  // ── 가시 장채찍 · 천둥 채찍: 앞 반원에 다섯 번 — 끝이 터질 때마다 공기가 갈라지는 고리 ──
  const thunderCrack = (F, B) => ({
    dur: 1.7,
    start(X, c) { (c.n = 0), X.snd("swing", 0.9); },
    move: lock(0.8),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, every = 0.16, i = Math.floor((c.t - 0.08) / every);
      if (c.t > 0.08 && i < B.n && i >= c.n) {
        c.n = i + 1;
        const a = -1.1 + (i / (B.n - 1)) * 1.35, last = c.n === B.n, R0 = B.reach * (last ? 1.15 : 0.85 + 0.1 * (i % 2));
        const ax = p.cx + Math.cos(a) * R0 * d, ay = b.y - 22 + Math.sin(a) * R0;
        SKF.cut(sc, p.cx + d * 8, b.y - 24, ax, ay, { w: 2, d: 0.16, pal: [0xfff4dc, 0xe0c090, 0x9a6c44, 0x6e4a2c, 0x36261a] });
        SKF.shock(sc, ax, ay + 8, last ? 30 : 20, { flat: 1, w: 2, d: 0.22, pal: [0xffffff, 0xfff4dc, 0xe0dcd4, 0xa8a49c, 0x56545a] });
        glint(sc, ax, ay, last ? 2 : 1.3), sparks(sc, ax, ay, last ? 8 : 4);
        X.W.hitRadius(ax, ay, last ? 26 : 18, new Set(), P(X, B.crack * (last ? 2 : 1), { knock: last ? 260 : 80, stagger: 0.5 }, d));
        X.snd("crit", 1.3 - i * 0.05), X.snd("swing_quick", 1.4), X.fx.shake(last ? 4 : 1.5), last && X.fx.stop(0.06);
      }
      c.t > 0.08 + every * B.n + 0.18 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : 1 + (Math.floor(c.t / 0.08) % 3)),
  });

  // ── 갈고리 권갑 · 갈고리 비행: 닻을 쏘아 걸린 곳(적 · 벽)으로 날아가 내리꽂는 주먹 ──
  const grappleFist = (F, B) => ({
    dur: 1.8,
    start(X, c, I) {
      const [hx, hy] = hand(X), ang = (c.ang = X.W.aimAngle(I));
      (c.ph = 0), (c.g = X.sc.add.graphics().setDepth(20.6)), (c.x = hx), (c.y = hy);
      c.tgt = firstOn(X, hx, hy, ang, B.reach);
      X.snd("shoot", 1.2);
    },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 1) { const dx = c.x - c.dir * 10 - X.p.cx, dy = c.y + 14 - b.y, L = Math.hypot(dx, dy) || 1; (b.vx = (dx / L) * B.zip), (b.vy = (dy / L) * B.zip); return !0; }
      (b.vx *= 0.82), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, [hx, hy] = hand(X), t = c.tgt;
      if (c.ph === 0) {
        const tx = t ? t.body.x : null, ty = t ? t.body.y - t.body.h / 2 : null, a = t ? Math.atan2(ty - c.y, tx - c.x) : c.ang;
        (c.x += Math.cos(a) * 620 * dt), (c.y += Math.sin(a) * 620 * dt);
        const got = t && Math.hypot(tx - c.x, ty - c.y) < 10, wall = !t && solid(X, c.x, c.y), far = Math.hypot(c.x - hx, c.y - hy) > B.reach;
        if (got || wall) { (c.ph = 1), (c.t1 = c.t), X.snd("crit", 1.5), sparks(sc, c.x, c.y, 4), got && hit(X, t, P(X, B.hook, { knock: 0, stagger: 1.2 })); }
        else if (far) (c.ph = 3), (c.t3 = c.t);
      }
      if (c.ph === 1) {
        t && !t.dead && ((c.x = t.body.x), (c.y = t.body.y - t.body.h / 2));
        p.iframes = Math.max(p.iframes, 0.1), Math.random() < 0.6 && streak(sc, p.cx - d * 8, b.y - 20, p.cx - d * 20, b.y - 20, 0xe8dcc0, 1, 90);
        if (Math.hypot(c.x - p.cx, c.y - (b.y - 14)) < 18 || c.t - c.t1 > 0.45) {
          (c.ph = 2), (c.t2 = c.t), (b.vx = 0), (b.vy = 260);
          const gx = c.x, gy = groundY(X, gx, b.y - 4);
          t && !t.dead && hit(X, t, P(X, B.punch, { knock: 260, stagger: 1.0, arc: "heavy" }, d), { knockUp: 120 });
          X.W.hitRadius(gx, gy - 14, 32, new Set(t ? [t] : []), P(X, B.punch * 0.5, { knock: 200, stagger: 0.6 }, d));
          X.fx.anim?.("fx_punch", gx, c.y, { scale: 2 }), SKF.shock(sc, gx, gy, 36), dust(sc, gx, gy, 8), X.fx.shake(6), X.fx.stop(0.08), X.snd("thud", 0.85);
        }
      }
      if (c.ph === 3) { const u = Math.min(1, (c.t - c.t3) / 0.15); (c.x += (hx - c.x) * u), (c.y += (hy - c.y) * u), u >= 1 && (c.done = !0); }
      c.ph === 2 && c.t - c.t2 > 0.25 && (c.done = !0);
      c.ph < 2 || c.ph === 3 ? rope(c.g, hx, hy, c.x, c.y, "whip", X.W, c.ph === 0 ? 0.6 : 1) : c.g.clear();
      if (c.ph < 2 || c.ph === 3) { c.g.fillStyle(0x9e998e, 1).fillRect(Math.round(c.x) - 1, Math.round(c.y) - 2, 3, 1).fillRect(Math.round(c.x), Math.round(c.y) - 1, 1, 3); c.g.fillStyle(0xc4beb2, 1).fillRect(Math.round(c.x) - 2, Math.round(c.y) + 1, 1, 1).fillRect(Math.round(c.x) + 2, Math.round(c.y) + 1, 1, 1); }
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 2 : c.ph === 2 ? (c.t - c.t2 < 0.1 ? 3 : 4) : 5),
  });

  // ── 올무 활 · 포박 사격: 끈 화살 셋이 적을 꿰고, 끈이 한 점으로 당겨져 적들을 묶어 모음 ──
  const tetherVolley = (F, B) => ({
    dur: 1.9,
    start(X, c, I) { (c.ph = 0), (c.ang = X.W.aimAngle(I)), (c.g = X.sc.add.graphics().setDepth(20.6)), (c.ar = []); },
    move: lock(0.8),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, [hx, hy] = hand(X);
      if (c.ph === 0 && c.t > 0.14) {
        c.ph = 1;
        for (const o of [-0.12, 0, 0.12]) c.ar.push({ x: hx, y: hy, a: c.ang + o, t: null, live: !0 });
        X.snd("bow", 1.0), X.snd("bow", 1.25);
      }
      if (c.ph === 1) {
        let flying = 0;
        for (const A of c.ar) {
          if (!A.live || A.t) continue;
          (A.x += Math.cos(A.a) * 620 * dt), (A.y += Math.sin(A.a) * 620 * dt), flying++;
          const t = alive(X).find((e) => Math.abs(e.body.x - A.x) < e.body.w / 2 + 3 && A.y > e.body.y - e.body.h && A.y < e.body.y + 2);
          if (t) (A.t = t), hit(X, t, P(X, B.arrow, { knock: 0, stagger: 1.2 })), sparks(sc, A.x, A.y, 3), X.snd("crit", 1.7);
          else if (solid(X, A.x, A.y) || Math.hypot(A.x - hx, A.y - hy) > B.reach) A.live = !1;
        }
        if (!flying || c.t > 0.6) {
          c.ph = 2, (c.t2 = c.t);
          const ts = [...new Set(c.ar.filter((A) => A.t && !A.t.dead).map((A) => A.t))];
          (c.ts = ts), (c.mx = ts.length ? ts.reduce((s, t) => s + t.body.x, 0) / ts.length : hx), (c.my = ts.length ? ts.reduce((s, t) => s + t.body.y, 0) / ts.length : hy);
          ts.length && X.snd("swing", 0.7);
        }
      }
      if (c.ph === 2) {
        const u = Math.min(1, (c.t - c.t2) / 0.3);
        for (const t of c.ts) !t.dead && isLight(X, t) && ((t.body.x += (c.mx - t.body.x) * u * 0.35), (t.body.vx = 0));
        if (u >= 1 && !c.tied) {
          c.tied = 1;
          for (const t of c.ts) !t.dead && (hit(X, t, P(X, B.bind, { knock: 0, stagger: 1.6 })), stun(t, B.stun));
          c.ts.length > 1 && (SKF.shock(sc, c.mx, c.my, 30), X.fx.shake(3), X.snd("thud", 1.2));
        }
        c.t - c.t2 > 0.55 && (c.done = !0);
      }
      // 끈: 손에서 화살마다 (묶인 적은 서로 이어진다)
      c.g.clear();
      for (const A of c.ar) {
        if (!A.live && !A.t) continue;
        const x = A.t ? A.t.body.x : A.x, y = A.t ? A.t.body.y - A.t.body.h / 2 : A.y;
        c.ph < 2 ? (c.g.lineStyle(1, 0x9a6c44, 1).lineBetween(hx, hy, x, y), c.g.fillStyle(0xe8dcc0, 1).fillRect(Math.round(x) - 1, Math.round(y), 3, 1)) : c.g.lineStyle(1, 0x9a6c44, 1).lineBetween(x, y, c.mx, c.my - 10);
      }
      c.ph === 2 && c.ts.length && c.g.fillStyle(0x74502e, 1).fillCircle(c.mx, c.my - 10, 2);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 1 : c.ph === 1 ? 3 : 4),
  });

  // ── 작살 쇠뇌 · 꿰어 박기: 작살 볼트가 첫 적을 꿰어 뒤로 끌고 날아가 벽 · 땅에 박아 묶음 ──
  const pinShot = (F, B) => ({
    dur: 1.6,
    start(X, c, I) { (c.ph = 0), (c.ang = X.W.aimAngle(I)), (c.g = X.sc.add.graphics().setDepth(20.6)); },
    move: lock(0.75),
    tick(X, c, dt) {
      const p = X.p, sc = X.sc, [hx, hy] = hand(X);
      if (c.ph === 0 && c.t > 0.12) {
        (c.ph = 1), (c.x = hx), (c.y = hy), (c.vx = Math.cos(c.ang) * 760), (c.vy = Math.sin(c.ang) * 760), (c.hs = new Set());
        X.snd("shoot", 0.7), X.fx.shake(2), (p.body.vx -= c.dir * 120);
      }
      if (c.ph === 1) {
        (c.x += c.vx * dt), (c.y += c.vy * dt);
        for (const t of alive(X)) if (!c.hs.has(t) && Math.abs(t.body.x - c.x) < t.body.w / 2 + 3 && c.y > t.body.y - t.body.h && c.y < t.body.y + 2) { c.hs.add(t), hit(X, t, P(X, B.bolt, { knock: 0, stagger: 1.4 })), sparks(sc, c.x, c.y, 4), X.snd("crit", 1.1), isLight(X, t) && (c.car ??= t); }
        // 꿰인 가벼운 적은 볼트에 실려 간다
        c.car && !c.car.dead && ((c.car.body.x = c.x - Math.cos(c.ang) * 4), (c.car.body.y = Math.min(c.car.body.y, c.y + c.car.body.h / 2)), (c.car.body.vx = 0));
        const wall = solid(X, c.x, c.y), far = Math.hypot(c.x - hx, c.y - hy) > B.reach;
        if (wall || far) {
          (c.ph = 2), (c.t2 = c.t);
          dust(sc, c.x, c.y, 6), X.snd("thud", 1.2), X.fx.shake(3);
          if (c.car && !c.car.dead) { hit(X, c.car, P(X, B.pin, { knock: 0, stagger: 2, arc: "heavy" })), stun(c.car, B.stun), pin(X, c.car, B.stun), glint(sc, c.x, c.y, 2); }
        }
      }
      c.ph === 2 && c.t - c.t2 > 0.35 && (c.done = !0);
      c.g.clear();
      if (c.ph >= 1) {
        const tx = c.x - Math.cos(c.ang) * 12, ty = c.y - Math.sin(c.ang) * 12;
        c.g.lineStyle(2, 0x56545a, 1).lineBetween(tx, ty, c.x, c.y), c.g.lineStyle(1, 0xc4beb2, 1).lineBetween(tx, ty - 1, c.x, c.y - 1);
        c.g.fillStyle(0xece4d4, 1).fillTriangle(c.x + Math.cos(c.ang) * 4, c.y + Math.sin(c.ang) * 4, c.x - Math.sin(c.ang) * 3, c.y + Math.cos(c.ang) * 3, c.x + Math.sin(c.ang) * 3, c.y - Math.cos(c.ang) * 3);
        c.ph === 1 && c.g.lineStyle(1, 0x9a6c44, 0.9).lineBetween(hx, hy, tx, ty);
      }
    },
    end(X, c) { c.g && X.sc.tweens.add({ targets: c.g, alpha: 0, delay: 1200, duration: 400, onComplete: () => c.g.destroy() }); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 1 : c.ph === 1 ? 3 : 4),
  });

  // ── 볼라 · 볼라 던지기: 머리 위로 돌리다 던짐 — 첫 적 다리를 감아 넘어뜨려 묶고, 둘레를 쇠공이 침 ──
  const bolaBind = (F, B) => ({
    dur: 1.9,
    start(X, c, I) { (c.ph = 0), (c.ang = X.W.aimAngle(I)), (c.cf = { a: -Math.PI / 2, len: 20, lag: 0.008, slack: 0 }), (c.g = X.sc.add.graphics().setDepth(20.6)), X.snd("swing", 0.9); },
    move: lock(0.8),
    tick(X, c, dt) {
      const p = X.p, sc = X.sc, d = c.dir, [hx, hy] = hand(X);
      if (c.ph === 0) {
        const q = -Math.PI / 2 + d * (c.t / 0.45) * 2 * TAU;
        (c.cf.a = q), (c.cf.len = 22);
        c.t > 0.45 && ((c.ph = 1), (c.x = hx), (c.y = hy - 10), (c.rot = 0), (c.cf = { free: !0, x: hx, y: hy, hide: 1 }), X.snd("swingHeavy", 1.2), (p.wThrown = !0));
      }
      if (c.ph === 1) {
        (c.x += Math.cos(c.ang) * 440 * dt), (c.y += Math.sin(c.ang) * 440 * dt + 60 * dt), (c.rot += dt * 30 * d);
        const t = alive(X).find((e) => Math.abs(e.body.x - c.x) < e.body.w / 2 + 6 && c.y > e.body.y - e.body.h - 4 && c.y < e.body.y + 6);
        if (t || solid(X, c.x, c.y) || Math.hypot(c.x - hx, c.y - hy) > B.reach) {
          (c.ph = 2), (c.t2 = c.t), (c.tgt = t);
          if (t) {
            hit(X, t, P(X, B.wrap, { knock: 0, stagger: 2 })), stun(t, B.stun), pin(X, t, B.stun);
            X.W.hitRadius(c.x, c.y, 34, new Set([t]), P(X, B.splash, { knock: 160, stagger: 0.5 }, d));
            sparks(sc, c.x, c.y, 5), X.fx.shake(3), X.snd("thud", 1.3);
          } else dust(sc, c.x, c.y, 4);
        }
      }
      c.g.clear();
      if (c.ph === 1) for (let k = 0; k < 3; k++) { const a = c.rot + (k * TAU) / 3, bx = c.x + Math.cos(a) * 9, by = c.y + Math.sin(a) * 9; c.g.lineStyle(1, 0x9a6c44, 1).lineBetween(c.x, c.y, bx, by); c.g.fillStyle(0x3a383e, 1).fillCircle(bx, by, 2.2); c.g.fillStyle(0x9e998e, 1).fillRect(Math.round(bx) - 1, Math.round(by) - 1, 1, 1); }
      if (c.ph === 2) {
        const t = c.tgt;
        if (t && !t.dead && c.t - c.t2 < B.stun) {
          // 다리에 감긴 끈 세 바퀴 + 매달린 쇠공
          const x = t.body.x, y = t.body.y - 5;
          for (let k = 0; k < 3; k++) c.g.lineStyle(1, k % 2 ? 0x74502e : 0x9a6c44, 1).strokeEllipse(x, y - k * 3, t.body.w * 0.7, 3);
          for (const o of [-5, 2, 6]) c.g.fillStyle(0x3a383e, 1).fillCircle(x + o, y + 3, 2);
        }
        c.t - c.t2 > 0.4 && !c.back && ((c.back = 1), (p.wThrown = !1), (c.done = !0));
      }
    },
    end(X, c) { const g = c.g, t = c.tgt, T0 = c.t2 ?? 0; X.p.wThrown = !1; if (!g) return; if (t && !t.dead) { let T = c.t - T0; addItem(X, { tick(dt) { T += dt; g.clear(); if (T > B.stun || t.dead) return g.destroy(), !1; const x = t.body.x, y = t.body.y - 5; for (let k = 0; k < 3; k++) g.lineStyle(1, k % 2 ? 0x74502e : 0x9a6c44, 1).strokeEllipse(x, y - k * 3, t.body.w * 0.7, 3); for (const o of [-5, 2, 6]) g.fillStyle(0x3a383e, 1).fillCircle(x + o, y + 3, 2); return !0; }, kill() { g.destroy(); } }); } else g.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 1 + (Math.floor(c.t / 0.08) % 2) : c.ph === 1 ? 3 : 4),
  });

  // ── 투석 지팡이 · 운석 투석: 지팡이를 크게 두 바퀴 돌려 빛나는 큰 돌을 높이 던짐 — 떨어진 자리가 터지고 돌조각이 튄다 ──
  const slingMeteor = (F, B) => ({
    dur: 1.7,
    start(X, c, I) { (c.ph = 0), (c.ang = X.W.aimAngle(I)), (c.g = X.sc.add.graphics().setDepth(21)), X.snd("swing", 0.8); },
    move: lock(0.8),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, [hx, hy] = hand(X);
      c.g.clear();
      if (c.ph === 0) {
        // 끝 주머니가 손 둘레를 두 바퀴 (돌이 빛을 모음)
        const q = -Math.PI / 2 + d * (c.t / 0.5) * 2 * TAU, sx = hx + Math.cos(q) * 16, sy = hy - 6 + Math.sin(q) * 16, k = Math.min(1, c.t / 0.5);
        c.g.fillStyle(0x787470, 1).fillCircle(sx, sy, 3 + k * 2), c.g.fillStyle(0xa878e0, 0.4 + k * 0.5).fillCircle(sx, sy, 1.5 + k * 1.5);
        Math.random() < k && VFX.puff(sc, "star", "none", sx, sy, 1);
        if (c.t > 0.5) {
          (c.ph = 1), (c.t1 = c.t), (c.x = sx), (c.y = sy);
          const tgt = firstOn(X, hx, hy, c.ang, B.reach), tx = tgt ? tgt.body.x : p.cx + d * B.reach * 0.7;
          (c.tx = tx), (c.ty = groundY(X, tx, b.y - 10)), (c.x0 = sx), (c.y0 = sy);
          X.snd("swingHeavy", 0.8);
        }
      }
      if (c.ph === 1) {
        const u = Math.min(1, (c.t - c.t1) / 0.6), x = c.x0 + (c.tx - c.x0) * u, y = c.y0 + (c.ty - c.y0) * u - Math.sin(u * Math.PI) * 90;
        c.g.fillStyle(0x56545a, 1).fillCircle(x, y, 6), c.g.fillStyle(0x9e998e, 1).fillCircle(x - 1, y - 1, 4), c.g.fillStyle(0xd8c0ff, 0.9).fillCircle(x - 2, y - 2, 2);
        streak(sc, c.x, c.y, x, y, 0xa878e0, 2, 220), (c.x = x), (c.y = y);
        if (u >= 1) {
          (c.ph = 2), (c.t2 = c.t);
          X.W.hitRadius(c.tx, c.ty - 12, B.r, new Set(), P(X, B.boom, { knock: 240, stagger: 0.8, arc: "heavy" }));
          SKF.shock(sc, c.tx, c.ty, B.r + 8), dust(sc, c.tx, c.ty, 12), crackFx(sc, c.tx, c.ty, 20, 1), crackFx(sc, c.tx, c.ty, 20, -1);
          for (let k = 0; k < 6; k++) VFX.puff(sc, "rock", "earth", c.tx + rnd(-10, 10), c.ty - 4, 2);
          VFX.puff(sc, "star", "none", c.tx, c.ty - 10, 8), X.fx.shake(6), X.fx.stop(0.08), X.snd("thud", 0.7), X.snd("magic", 0.8);
        }
      }
      c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (Math.floor(c.t / 0.1) % 2 ? 0 : 1) : c.ph === 1 ? 3 : 4),
  });

  // ── 주문끈 마도서 · 결박 주문: 책갈피 끈 셋이 가까운 적 셋에게 날아가 감아 묶고, 묶인 적마다 책장이 베어 지나감 ──
  const ribbonBind = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.ph = 0), (c.g = X.sc.add.graphics().setDepth(20.6)), X.snd("magic", 1.1); },
    move: lock(0.8),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, [hx, hy] = hand(X);
      if (c.ph === 0 && c.t > 0.15) {
        c.ph = 1, (c.t1 = c.t);
        c.ts = alive(X).filter((t) => Math.abs(t.body.x - p.cx) < B.reach && Math.abs(t.body.y - b.y) < 70).sort((a, z) => Math.abs(a.body.x - p.cx) - Math.abs(z.body.x - p.cx)).slice(0, 3);
        c.ts.length || (c.done = !0);
      }
      c.g.clear();
      if (c.ph === 1) {
        const u = Math.min(1, (c.t - c.t1) / 0.2);
        c.ts.forEach((t, i) => {
          if (t.dead) return;
          const [tx, ty] = cen(t), x = hx + (tx - hx) * u, y = hy + (ty - hy) * u - Math.sin(u * Math.PI) * (12 + i * 8);
          // 끈: 붉은 · 보라 · 남빛, 룬 점
          const col = [0xa8443a, 0xa878e0, 0x6ab0d8][i];
          c.g.lineStyle(2, col, 1).beginPath().moveTo(hx, hy);
          for (let s = 1; s <= 8; s++) { const v = s / 8; c.g.lineTo(hx + (x - hx) * v + Math.sin(v * 9 + c.t * 20) * 2, hy + (y - hy) * v - Math.sin(v * Math.PI) * (6 + i * 4)); }
          c.g.strokePath();
          if (u >= 1) for (let k = 0; k < 2; k++) c.g.lineStyle(1, col, 1).strokeEllipse(tx, ty - 2 + k * 5, t.body.w * 0.8, 3);
        });
        if (u >= 1 && !c.bound) {
          c.bound = 1;
          for (const t of c.ts) !t.dead && (hit(X, t, P(X, B.bind, { knock: 0, stagger: 1.5 })), stun(t, B.stun), pin(X, t, B.stun * 0.7), VFX.puff(sc, "star", "none", t.body.x, t.body.y - 14, 4));
          X.snd("magic", 0.8), X.fx.shake(2);
        }
        // 묶인 적마다 책장이 날아가 벰
        if (c.bound && !c.cut && c.t - c.t1 > 0.42) {
          c.cut = 1;
          c.ts.forEach((t, i) => X.sc.time.delayedCall(i * 70, () => { if (t.dead) return; const [tx, ty] = cen(t); SKF.cut(sc, tx - 14, ty - 10, tx + 14, ty + 8, { w: 3, d: 0.2, pal: [0xf6eaff, 0xe8dcc0, 0xc4b494, 0x94846a, 0x4e1c1c] }); hit(X, t, P(X, B.page, { knock: 60, stagger: 0.4 })); X.snd("swing_quick", 1.7); }));
        }
        c.t - c.t1 > 0.75 && (c.done = !0);
      }
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.t - (c.t1 ?? 0) < 0.2 ? 2 : 3),
  });

  // ── 구절편 · 쇠바퀴: 마디를 앞에서 바퀴처럼 세워 돌리며 걸어 나감 — 앞에서 오는 투사체를 쳐 내고 닿는 적을 연달아 침 ──
  const ironWheel = (F, B) => ({
    dur: 1.9,
    start(X, c) { (c.cf = { a: 0, len: 24, lag: 0.004, slack: 0 }), (c.hi = -1), X.snd("swing", 0.8); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.dir * B.walk), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, q = c.t * 22, cx = p.cx + d * 16, cy = b.y - 20;
      (c.cf.a = d > 0 ? q : Math.PI - q), (c.cf.len = B.r);
      const i = Math.floor(c.t / 0.12);
      if (i !== c.hi && c.t < B.time) {
        c.hi = i;
        X.W.hitRadius(cx + d * 8, cy, B.r, new Set(), P(X, B.hit, { knock: 70, stagger: 0.35, arc: "spin" }, d));
        i % 2 && SKF.slash(sc, cx, cy, B.r, 0, TAU, { w: 2, ry: B.r, d: 0.14, sweep: 0.5, pal: [0xece4d4, 0xc4beb2, 0x9e998e, 0x56545a, 0x26242a] });
        X.snd("swing_quick", 1.2 + (i % 3) * 0.08), Math.random() < 0.5 && sparks(sc, cx + d * B.r * 0.7, cy + rnd(-8, 8), 2);
      }
      // 앞에서 날아오는 적 투사체를 쳐 낸다
      const PJ = X.h.projectiles;
      for (const pr of PJ?.list ?? []) if (pr.active && pr.owner === "enemy" && Math.abs(pr.x - cx) < B.r + 4 && Math.abs(pr.y - cy) < B.r + 4) sparks(sc, pr.x, pr.y, 4), PJ.kill(pr), X.snd("crit", 2);
      if (c.t >= B.time && !c.end) {
        c.end = 1;
        X.W.hitRadius(cx + d * 16, cy, B.r + 10, new Set(), P(X, B.last, { knock: 260, stagger: 0.8, arc: "heavy" }, d));
        sparks(sc, cx + d * B.r, cy, 8), X.fx.shake(4), X.fx.stop(0.06), X.snd("crit", 1.0);
      }
      c.t > B.time + 0.22 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t >= 1.4 ? 5 : 1 + (Math.floor(c.t / 0.06) % 3)),
  });

  // ── 불채찍 · 불 올가미: 앞으로 던진 불 고리가 둘레 적들을 감싸고 조여들며 태우다 한데 묶어 터짐 ──
  const fireLasso = (F, B) => ({
    dur: 1.9,
    start(X, c) { (c.ph = 0), (c.g = X.sc.add.graphics().setDepth(20.7).setBlendMode(1)), X.snd("swing", 0.8); },
    move: lock(0.8),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.ph === 0 && c.t > 0.18) {
        (c.ph = 1), (c.t1 = c.t), (c.x = p.cx + d * B.at), (c.y = groundY(X, p.cx + d * B.at, b.y - 6));
        c.ts = alive(X).filter((t) => Math.abs(t.body.x - c.x) < B.r && Math.abs(t.body.y - c.y) < 50);
        X.snd("swingHeavy", 1.0);
      }
      c.g.clear();
      if (c.ph === 1) {
        const u = c.t - c.t1, close = Math.min(1, u / B.time), R = B.r * (1 - close * 0.7), cx = c.x, cy = c.y - 12;
        for (const t of c.ts) !t.dead && isLight(X, t) && ((t.body.x += (cx - t.body.x) * dt * 3.5 * close), (t.body.vx = 0));
        // 불 고리 (도는 불꽃 점 · 안쪽 붉은 테)
        c.g.lineStyle(3, 0xff8a30, 0.5).strokeEllipse(cx, cy + 10, R * 2, R * 0.5), c.g.lineStyle(1, 0xffd890, 0.9).strokeEllipse(cx, cy + 10, R * 2, R * 0.5);
        for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + u * 7, x = cx + Math.cos(a) * R, y = cy + 10 + Math.sin(a) * R * 0.25; c.g.fillStyle(k % 3 ? 0xff8a30 : 0xffd890, 1).fillRect(Math.round(x) - 1, Math.round(y) - 3, 2, 3 + (k % 2)); }
        Math.random() < 0.8 && VFX.puff(sc, "flame", "fire", cx + rnd(-R, R), cy + 8, 1);
        const i = Math.floor(u / 0.25);
        if (i !== c.hi && u < B.time) { c.hi = i; for (const t of c.ts) !t.dead && hit(X, t, { ...P(X, B.burn, { knock: 0, stagger: 0.3 }), status: { type: "burn", chance: 1, dur: 2, power: 0.3 } }); X.snd("fire", 1.2); }
        if (u >= B.time && !c.boom) {
          c.boom = 1, (c.t2 = c.t);
          X.W.hitRadius(cx, cy, B.r * 0.5 + 12, new Set(), P(X, B.boom, { knock: 240, stagger: 0.8, arc: "heavy" }, d));
          VFX.puff(sc, "flame", "fire", cx, cy, 14), SKF.shock(sc, cx, c.y, 36, { el: "fire" }), X.fx.shake(5), X.fx.stop(0.06), X.snd("thud", 0.9);
        }
        c.boom && c.t - c.t2 > 0.2 && (c.done = !0);
      }
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.t - c.t1 < 0.12 ? 2 : 3),
  });

  // ── 회오리 채찍 · 용오름: 머리 위로 채찍을 돌려 회오리를 일으켜 앞으로 보냄 — 지나는 적을 빨아올려 여러 번 벰 ──
  const whipTornado = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), X.snd("swing", 0.8); },
    move: lock(0.8),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.ph === 0) {
        Math.random() < 0.7 && VFX.puff(sc, "leaf", "wind", p.cx + rnd(-14, 14), b.y - 40, 1);
        if (c.t > 0.45) {
          c.ph = 1, (c.t1 = c.t), X.snd("swingHeavy", 1.2);
          let x = p.cx + d * 20, T = 0, k = 0;
          const g = sc.add.graphics().setDepth(21).setBlendMode(1), y0 = b.y;
          addItem(X, {
            tick(dt) {
              T += dt;
              if (T > B.life || !g.scene) return !1;
              x += d * B.speed * dt;
              const gy = groundY(X, x, y0 - 10);
              g.clear();
              for (let r = 0; r < 6; r++) {
                const rr = 6 + r * 4, yy = gy - 4 - r * 8, a = T * (14 - r);
                g.lineStyle(2, 0xc8f4e0, 0.55 - r * 0.06).beginPath();
                for (let i = 0; i <= 12; i++) { const aa = a + (i / 12) * 4; const px = x + Math.cos(aa) * rr, py = yy + Math.sin(aa) * rr * 0.3; i ? g.lineTo(px, py) : g.moveTo(px, py); }
                g.strokePath();
              }
              Math.random() < 0.6 && VFX.puff(X.sc, "leaf", "wind", x + rnd(-12, 12), gy - rnd(0, 44), 1);
              for (const e of alive(X)) { const dx = x - e.body.x; if (Math.abs(dx) < 60 && Math.abs(e.body.y - gy) < 60) { e.body.vx += Math.sign(dx) * 900 * dt * (isLight(X, e) ? 1 : 0.3); isLight(X, e) && Math.abs(dx) < 16 && (e.body.vy = Math.min(e.body.vy, -120)); } }
              if (T > k * (B.life / B.hits)) { k++; X.W.hitRect(x - 18, gy - 50, 36, 50, new Set(), P(X, B.hit, { knock: 20, stagger: 0.3 }, d)); }
              if (solid(X, x + d * 10, gy - 10)) return !1;
              return !0;
            },
            kill() { g.destroy(); },
            shift(S) { x -= S; },
          });
        }
      }
      c.ph === 1 && c.t - c.t1 > 0.25 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 1 + (Math.floor(c.t / 0.07) % 2) : 3),
  });

  return { ribbonStorm, fangOrbit, flickFan, harpoon, axeTether, thresh, lassoSpin, thunderCrack, grappleFist, tetherVolley, pinShot, bolaBind, slingMeteor, ribbonBind, ironWheel, fireLasso, whipTornado };
}
