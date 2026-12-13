// 무기+무기 융합 형태의 우클릭 특수 (12/13 견본, fusion/wwform.js): specials.js가 도구 묶음(H)을 넘겨 S에 붙인다 — 키 = 융합 그림 F_키
//   사복검 「뱀 회오리」 · 미늘창 「걸어 메치기」 · 유성추 「유성 낙하」. 수치 balance.js SPECIAL[융합 키]
//   줄 · 사슬 그림은 flexwpn.js가 c.snk(사복검 날) · c.mt(유성추 공)를 읽어 그린다
const TAU = Math.PI * 2;

export function formSpecials(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, arcFx, SB, VFX } = H;
  const S = {};

  // ── 사복검 · 뱀 회오리: 날을 풀어 머리 위로 두 바퀴 휘돌려 둘레를 베고, 앞으로 길게 뻗어 꿰뚫은 뒤 다시 맞물린다 ──
  S["F_W01+W09"] = {
    dur: 1.7,
    start(X, c) { c.ph = 0, c.turn = -1, c.snk = { a: -Math.PI / 2, len: 26, lag: 0.004, slack: 0 }, X.snd("swing", 0.8); },
    move(X, c, dt) { const b = X.p.body; (b.vx *= 0.8), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, B = SB["W01+W09"], d = c.dir, cx = p.cx, cy = b.y - 22, T0 = 0.14, TT = 0.3;
      if (c.ph === 0) {
        c.snk.a = -Math.PI / 2, c.snk.len = 26 + (B.r - 26) * Math.min(1, c.t / T0);
        c.t >= T0 && (c.ph = 1);
      }
      if (c.ph === 1) {
        const u = (c.t - T0) / TT, i = Math.floor(u);
        c.snk.a = -Math.PI / 2 + d * u * TAU, c.snk.len = B.r, c.snk.lag = 0.0025;
        if (i !== c.turn && i < B.turns) {
          c.turn = i, X.snd("swing", 1.1 + i * 0.15);
          arcFx(sc, cx, cy, B.r + 6, -Math.PI / 2, Math.PI / 2, d, { w: 7, dur: 220 }), arcFx(sc, cx, cy, B.r + 6, Math.PI / 2, Math.PI * 1.5, d, { w: 7, dur: 220 });
          X.W.hitRadius(cx, cy, B.r + 10, new Set(), P(X, B.spin, { knock: 90, stagger: 0.5, arc: "spin" }));
        }
        u >= B.turns && ((c.ph = 2), (c.t2 = c.t), X.snd("swingHeavy", 1.3));
      }
      if (c.ph === 2) {
        const k = Math.min(1, (c.t - c.t2) / 0.1);
        c.snk.a = d > 0 ? 0.02 : Math.PI - 0.02, c.snk.len = B.r + (B.reach - B.r) * k, c.snk.lag = 0.002;
        if (k >= 1 && !c.lashed) {
          c.lashed = 1;
          const hy = X.W.ws.y, x0 = d > 0 ? cx : cx - B.reach;
          X.W.hitRect(x0, hy - 10, B.reach, 20, new Set(), P(X, B.lash, { knock: 200, stagger: 0.8, arc: "whip" }));
          sparks(sc, cx + d * B.reach, hy, 6), X.fx.shake(3), X.fx.stop(0.05), X.snd("crit", 1.2);
        }
        c.t - c.t2 > 0.22 && ((c.ph = 3), (c.t3 = c.t));
      }
      if (c.ph === 3) {
        const k = Math.min(1, (c.t - c.t3) / 0.22);
        c.snk.len = B.reach - (B.reach - 26) * k, c.snk.slack = k * 0.3, c.snk.lag = 0.004;
        k >= 1 && ((c.done = !0), X.snd("swing", 1.6));
      }
    },
    // heroatk3.js SNAKE 특수 장: 0 듦 · 1·2 휘돌림 · 3·4 뻗음 · 5 거둠
    pose: (F, c) => spF(F, c.ph === 0 ? 0 : c.ph === 1 ? 1 + (Math.floor(c.t / 0.08) % 2) : c.ph === 2 ? (c.t - c.t2 < 0.08 ? 3 : 4) : 5),
  };

  // ── 미늘창 · 걸어 메치기: 멀리 있는 적을 미늘로 걸어 내 앞 공중으로 끌어 올리고, 도끼날로 땅에 메친다 ──
  S["F_W05+W06"] = {
    dur: 1.5,
    start(X, c) {
      const p = X.p, b = p.body, B = SB["W05+W06"], d = c.dir;
      c.ph = 0;
      let best = null, bd = B.reach;
      for (const t of alive(X)) {
        const dx = (t.body.x - p.cx) * d, top = t.body.y - t.body.h;
        dx > 0 && dx < bd && top < b.y + 4 && t.body.y > b.y - 56 && ((bd = dx), (best = t));
      }
      c.tgt = best, X.snd("swing", 0.9);
    },
    move(X, c, dt) { const b = X.p.body; (b.vx *= 0.75), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, B = SB["W05+W06"], d = c.dir, T = c.tgt && !c.tgt.dead ? c.tgt : null;
      if (c.ph === 0 && c.t > 0.12) {
        c.ph = 1, c.t1 = c.t;
        if (T) {
          hit(X, T, P(X, B.hook, { knock: 0, stagger: 1.4, arc: "heavy" }));
          sparks(sc, T.body.x, T.body.y - T.body.h / 2, 4), X.snd("crit", 1.6), X.fx.shake(2);
          c.lift = isLight(X, T), c.x0 = T.body.x, c.y0 = T.body.y;
        }
      }
      if (c.ph === 1) {
        // 잡아챔: 가벼운 적은 내 앞 머리 위로 끌려 올라온다
        const k = Math.min(1, (c.t - c.t1) / 0.24), e = 1 - (1 - k) * (1 - k);
        if (T && c.lift) {
          const tx = p.cx + d * 30, ty = b.y - 34;
          T.body.x = c.x0 + (tx - c.x0) * e, T.body.y = c.y0 + (ty - c.y0) * e - Math.sin(Math.PI * k) * 18;
          T.body.vx = 0, T.body.vy = 0;
        }
        k >= 1 && ((c.ph = 2), (c.t2 = c.t), X.snd("swingHeavy", 0.8));
      }
      if (c.ph === 2) {
        T && c.lift && ((T.body.vx = 0), (T.body.vy = 0), (T.body.y -= 0.3));
        if (c.t - c.t2 > 0.14) {
          c.ph = 3, c.t3 = c.t;
          const gx = p.cx + d * 46, gy = groundY(X, gx, b.y - 10), hs = new Set();
          T && c.lift && ((T.body.x = gx), (T.body.vy = 900));
          X.W.hitRect(d > 0 ? p.cx : p.cx - 72, b.y - 64, 72, 66, hs, P(X, B.slam, { knock: 120, stagger: 1.0, arc: "smash" }));
          arcFx(sc, p.cx, b.y - 22, 52, -2.2, 0.5, d, { w: 12, dur: 220 });
          dust(sc, gx, gy - 1, 14), sparks(sc, gx, gy - 2, 5), crackFx(sc, gx - d * 10, gy, 44, d);
          X.fx.shake(6), X.fx.stop(0.09), X.snd("thud", 0.9);
          // 메친 자리 양옆으로 땅이 튄다
          for (const s of [-1, 1]) sc.time.delayedCall(90, () => {
            if (X.p.dead) return;
            const x = gx + s * 34;
            dust(sc, x, groundY(X, x, gy - 10), 5);
            for (const t of alive(X)) !hs.has(t) && Math.abs(t.body.x - x) < 26 + t.body.w / 2 && t.body.y > gy - 40 && t.body.y - t.body.h < gy + 4 && (hs.add(t), hit(X, t, P(X, B.wave, { knock: 160, stagger: 0.6 }, s), { knockUp: 260 }));
          });
        }
      }
      c.ph === 3 && c.t - c.t3 > 0.32 && (c.done = !0);
    },
    // heroatk3.js HALB 특수 장: 0 걸기 · 1 잡아챔 · 2 넘김 · 3 메침 · 4 박힘
    pose: (F, c) => spF(F, c.ph === 0 ? 0 : c.ph === 1 ? 1 : c.ph === 2 ? 2 : c.t - c.t3 < 0.1 ? 3 : 4),
  };

  // ── 유성추 · 유성 낙하: 머리 위에서 돌린 쇠공을 하늘로 던져 올려, 겨눈 자리에 운석처럼 떨어뜨린다 ──
  S["F_W07+W16"] = {
    dur: 2.0,
    start(X, c, I) {
      const p = X.p, b = p.body, B = SB["W07+W16"], d = c.dir;
      let best = null, bd = B.reach;
      for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > 10 && dx < bd && Math.abs(t.body.y - b.y) < 80 && ((bd = dx), (best = t)); }
      c.tx = best ? best.body.x : p.cx + d * 96, c.ty = groundY(X, c.tx, (best ? best.body.y : b.y) - 30);
      c.ph = 0, c.mt = { a: -Math.PI / 2, len: 26, lag: 0.008, slack: 0 }, c.sp0 = 0;
    },
    move(X, c, dt) { const b = X.p.body; (b.vx *= 0.75), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, B = SB["W07+W16"], d = c.dir, hx = X.W.ws.x, hy = X.W.ws.y;
      if (c.ph === 0) {
        // 머리 위에서 점점 빠르게 두 바퀴
        const w = 10 + c.t * 40;
        c.sp0 += w * dt, c.mt.a = -Math.PI / 2 + d * c.sp0, c.mt.len = 28;
        Math.floor(c.sp0 / TAU) !== c.lt && ((c.lt = Math.floor(c.sp0 / TAU)), X.snd("swing", 0.7 + c.lt * 0.2));
        c.t > 0.45 && ((c.ph = 1), (c.t1 = c.t), (c.mt = { free: 1, x: hx, y: hy - 28 }), X.snd("swingHeavy", 0.6));
      }
      if (c.ph === 1) {
        const k = Math.min(1, (c.t - c.t1) / 0.16);
        c.mt.x = hx + d * 30 * k, c.mt.y = hy - 28 - 260 * k * k;
        k >= 1 && ((c.ph = 2), (c.t2 = c.t));
      }
      if (c.ph === 2) {
        // 떨어짐: 하늘 밖에서 겨눈 자리로, 점점 빠르게 + 달군 꼬리
        const k = Math.min(1, (c.t - c.t2) / 0.32), e = k * k;
        c.mt.x = c.tx + d * 40 * (1 - e), c.mt.y = c.ty - 6 - 300 * (1 - e), c.mt.hot = 1;
        k > 0.2 && Math.random() < 0.7 && VFX.puff(sc, "spark", "fire", c.mt.x, c.mt.y - 6, 1);
        if (k >= 1) {
          c.ph = 3, c.t3 = c.t, c.mt.hot = 0;
          const x = c.tx, y = c.ty, hs = new Set();
          X.W.hitRadius(x, y - 12, B.r, hs, { ...P(X, B.drop, { knock: 260, stagger: 1.2, arc: "smash" }), knockUp: 320 });
          X.fx.anim("fx_smash", x, y - 14, { scale: 1.6 }), dust(sc, x, y - 1, 18), sparks(sc, x, y - 4, 8);
          crackFx(sc, x, y, 40, 1), crackFx(sc, x, y, 40, -1);
          X.fx.shake(8), X.fx.stop(0.1), X.snd("thud", 0.7), X.snd("punch", 0.6);
          sc.time.delayedCall(100, () => {
            if (X.p.dead) return;
            for (const s of [-1, 1]) dust(sc, x + s * B.r, groundY(X, x + s * B.r, y - 10), 6);
            X.W.hitRadius(x, y - 12, B.r * 1.8, hs, { ...P(X, B.splash, { knock: 180, stagger: 0.6 }), knockUp: 220 });
          });
        }
      }
      if (c.ph === 3) {
        c.mt.x = c.tx, c.mt.y = c.ty - 5;
        c.t - c.t3 > 0.24 && ((c.ph = 4), (c.t4 = c.t), X.snd("swing", 1.2));
      }
      if (c.ph === 4) {
        // 잡아 끌어 들임: 땅을 긁으며 돌아와 손으로
        const k = Math.min(1, (c.t - c.t4) / 0.26);
        c.mt.x = c.tx + (hx - c.tx) * k, c.mt.y = c.ty - 5 + (hy + 10 - c.ty + 5) * k - Math.sin(Math.PI * k) * 20;
        k < 0.5 && Math.random() < 0.5 && dust(sc, c.mt.x, c.ty - 1, 1);
        k >= 1 && (c.done = !0);
      }
    },
    // heroatk3.js METEOR 특수 장: 0·1 돌림 · 2 던져 올림 · 3 겨눔 · 4 끌어 들임
    pose: (F, c) => spF(F, c.ph === 0 ? Math.floor(c.t / 0.08) % 2 : c.ph === 1 ? 2 : c.ph <= 3 ? 3 : 4),
  };
  return S;
}
