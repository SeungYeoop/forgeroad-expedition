// 무기+무기 융합 형태 특수 12판 (12/13 밤, docs/plan/ww-remake-1213b.md): 활 줄 — 만궁 관통 · 도르래 속사 · 튕김 화살 · 별 사냥꾼 · 예언의 비 · 볼라 사격 · 불새 화살 · 회오리 화살
import * as FXL from "./fxline.js";
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });

export function formSpecials12(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, VFX, streak, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.8, add = 0) => { const g = FXL.g(X.sc).setDepth(depth); add && g.setBlendMode(1); return g; };
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };
  const touching = (t, x, y, r) => { const [tx, ty] = cen(t); return Math.abs(tx - x) < r + 6 && Math.abs(ty - y) < r + t.body.h / 2; };
  // 화살 하나 (그림 · 움직임 · 맞힘을 직접): o = { x, y, a, spd, grav, life, pierce, r, col, len, w, onHit(t, n, A), onEnd(A), step(A, dt), draw(g, A) }
  const arrow = (X, o) => {
    const g = gfx(X, 20.9, o.add ?? 0), hs = new Set(), A = { x: o.x, y: o.y, vx: Math.cos(o.a) * o.spd, vy: Math.sin(o.a) * o.spd, T: 0, n: 0, hs, dead: 0 };
    addItem(X, {
      tick(dt) {
        A.T += dt;
        o.step?.(A, dt);
        (A.vy += (o.grav ?? 0) * dt), (A.x += A.vx * dt), (A.y += A.vy * dt);
        for (const t of alive(X)) if (!hs.has(t) && touching(t, A.x, A.y, o.r ?? 4)) { hs.add(t), A.n++, o.onHit?.(t, A.n, A); if (A.n > (o.pierce ?? 0)) return o.onEnd?.(A), !1; }
        if (A.T > (o.life ?? 1) || solid(X, A.x, A.y)) return o.onEnd?.(A), !1;
        g.clear();
        if (o.draw) o.draw(g, A);
        else { const a = Math.atan2(A.vy, A.vx), L = o.len ?? 12, ca = Math.cos(a), sa = Math.sin(a); g.lineStyle(o.w ?? 1.5, o.col ?? 0xc8bca4, 1).lineBetween(A.x - ca * L, A.y - sa * L, A.x, A.y).fillStyle(0xe0dcd4, 1).fillTriangle(A.x + ca * 3, A.y + sa * 3, A.x - sa * 2, A.y + ca * 2, A.x + sa * 2, A.y - ca * 2); }
        return !A.dead;
      },
      kill() { g.destroy(); },
      shift(S) { A.x -= S; },
    });
    return A;
  };
  const aimY = (X) => X.p.body.y - 22;

  // ── 쌍현 대궁 · 만궁 관통: 두 줄 시위를 끝까지 당겼다 → 벽까지 일직선으로 꿰뚫고 가장 먼 적을 박아 둠 ──
  const pierceDraw = (F, B) => ({
    dur: 1.4,
    start(X, c) { X.snd("charge", 0.8); },
    move: lock(0.3),
    tick(X, c, dt) {
      const p = X.p, sc = X.sc, d = c.dir, x0 = p.cx + d * 12, y0 = aimY(X);
      if (c.t < B.draw) { Math.random() < dt * 30 && VFX.puff(sc, "leaf", "wind", x0 + d * rnd(10, 30), y0 + rnd(-12, 12), 1); }
      else if (!c.shot) {
        c.shot = 1;
        let L = 8;
        while (L < B.range && !solid(X, x0 + d * L, y0)) L += 4;
        const x1 = x0 + d * L, hits = alive(X).filter((t) => { const [tx, ty] = cen(t); return (tx - x0) * d > -4 && (tx - x0) * d < L + 6 && Math.abs(ty - y0) < 10 + t.body.h / 2; });
        hits.sort((a, b) => (a.body.x - b.body.x) * d);
        hits.forEach((t, i) => { hit(X, t, P(X, B.shot, { knock: 80, stagger: 1 }, d)), sparks(sc, t.body.x, y0, 4); i === hits.length - 1 && (stun(t, B.pin), (t.body.vx = 0), VFX.puff(sc, "spark", "none", t.body.x + d * 6, y0, 6)); });
        flash(X, 0.35, (g, k) => g.lineStyle(5 * (1 - k) + 1, 0xc8f4e4, 0.9 * (1 - k)).lineBetween(x0, y0, x1, y0).lineStyle(2, 0xffffff, 1 - k).lineBetween(x0, y0, x1, y0));
        dust(sc, x1, y0, 4), X.fx.shake(4), X.fx.stop(0.06), X.snd("bow", 0.7), X.snd("crit", 1.2), (p.body.vx -= d * 120);
      }
      c.t > B.draw + 0.4 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < B_PD * 0.6 ? 1 : c.t < B_PD ? 2 : c.t < B_PD + 0.12 ? 3 : c.t < B_PD + 0.3 ? 4 : 5),
  });
  const B_PD = 0.75;

  // ── 도르래 활 · 도르래 속사: 화살 여덟 대를 쏟아 내며 겨눔이 위에서 아래로 훑음 ──
  const pulleyStream = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.n = 0), X.snd("bow", 1.4); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, d = c.dir;
      if (c.n < 8 && c.t > 0.12 + c.n * B.gap) {
        const i = c.n++, u = i / 7, a = (d > 0 ? 0 : Math.PI) + d * (-B.sweep + u * B.sweep * 2);
        arrow(X, { x: p.cx + d * 10, y: aimY(X), a, spd: 600, life: 0.6, pierce: 1, onHit: (t) => (hit(X, t, P(X, B.arrow, { knock: 20, stagger: 0.4 }, d)), sparks(X.sc, t.body.x, t.body.y - 10, 2)) });
        X.snd("bow", 1.5 + (i % 2) * 0.1), (p.body.vx -= d * 10);
      }
      c.t > 0.12 + 8 * B.gap + 0.25 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.n < 8 ? 1 + (c.n % 3) : c.t < 0.12 + 8 * B_PS + 0.12 ? 4 : 5),
  });
  const B_PS = 0.08;

  // ── 고리날 활 · 튕김 화살: 맞은 적에서 가장 가까운 다른 적으로 다섯 번까지 튕김 (튕길수록 셈) ──
  const ricochet = (F, B) => ({
    dur: 0.8,
    start(X, c) { X.snd("bow", 1.1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, d = c.dir;
      if (c.t > 0.15 && !c.shot) {
        c.shot = 1;
        const done = new Set();
        const draw = (g, A) => { const q = A.T * 30; g.lineStyle(2, 0xe0dcd4, 1).beginPath().arc(A.x, A.y, 4, q, q + 4).strokePath().fillStyle(0xfaf4e8, 1).fillCircle(A.x, A.y, 1.5); };
        const fly = (x, y, a, k) => arrow(X, {
          x, y, a, spd: 560, life: 0.6, r: 5, draw,
          onHit: (t, n, A) => {
            done.add(t), hit(X, t, P(X, B.hit * (1 + k * B.grow), { knock: 40, stagger: 0.5 }, Math.sign(A.vx) || d)), sparks(X.sc, A.x, A.y, 4), X.snd("punch", 1.3 + k * 0.1);
            if (k + 1 >= B.max) return;
            let best = null, bd = B.jump;
            for (const o of alive(X)) { if (done.has(o)) continue; const [ox, oy] = cen(o), L = Math.hypot(ox - A.x, oy - A.y); L < bd && ((bd = L), (best = o)); }
            if (best) { const [ox, oy] = cen(best); fly(A.x, A.y, Math.atan2(oy - A.y, ox - A.x), k + 1), streak(X.sc, A.x, A.y, ox, oy, 0xe0dcd4, 1, 60); }
          },
        });
        fly(p.cx + d * 10, aimY(X), d > 0 ? 0 : Math.PI, 0);
        X.snd("bow", 1.2);
      }
      c.t > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.06 ? 0 : c.t < 0.15 ? 2 : c.t < 0.25 ? 3 : c.t < 0.4 ? 4 : 5),
  });

  // ── 별빛 활 · 별 사냥꾼: 둘레에 별빛 화살 여섯을 고리로 띄움 → 한 대씩 풀어 가장 가까운 적에게 휘어 꽂힘 ──
  const starSeekers = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.n = 0), (c.g = gfx(X, 21, 1)), X.snd("magic", 0.9); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir, ox = p.cx, oy = p.body.y - 26, g = c.g;
      g.clear();
      const k = Math.min(1, c.t / 0.4);
      for (let i = c.n; i < 6; i++) { const q = c.t * 3 + (i / 6) * TAU, x = ox + Math.cos(q) * 22 * k, y = oy + Math.sin(q) * 14 * k; g.fillStyle(0xe0c8ff, 0.9).fillCircle(x, y, 2).fillStyle(0xa878e0, 0.4).fillCircle(x, y, 4); }
      if (c.t > 0.5 && c.n < 6 && c.t > 0.5 + c.n * B.gap) {
        const i = c.n++, q = c.t * 3 + (i / 6) * TAU, x = ox + Math.cos(q) * 22, y = oy + Math.sin(q) * 14;
        let tg = null, bd = B.seek;
        for (const t of alive(X)) { const [tx, ty] = cen(t), L = Math.hypot(tx - x, ty - y); L < bd && ((bd = L), (tg = t)); }
        arrow(X, {
          x, y, a: q, spd: 300, life: 1.4, r: 5, add: 1,
          step: (A, dt) => { if (!tg || tg.dead) return; const [tx, ty] = cen(tg), want = Math.atan2(ty - A.y, tx - A.x), cur = Math.atan2(A.vy, A.vx); let dA = want - cur; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); const na = cur + Math.max(-B.turn * dt, Math.min(B.turn * dt, dA)), sp = Math.min(520, Math.hypot(A.vx, A.vy) + 500 * dt); (A.vx = Math.cos(na) * sp), (A.vy = Math.sin(na) * sp); },
          draw: (gg, A) => { gg.fillStyle(0xa878e0, 0.5).fillCircle(A.x, A.y, 4).fillStyle(0xfff4ff, 1).fillCircle(A.x, A.y, 1.8).lineStyle(1, 0xe0c8ff, 0.7).lineBetween(A.x, A.y, A.x - A.vx * 0.02, A.y - A.vy * 0.02); },
          onHit: (t, n, A) => (hit(X, t, P(X, B.star, { knock: 40, stagger: 0.5 }, Math.sign(A.vx) || d)), VFX.puff(sc, "star", "arcane", A.x, A.y, 4)),
        });
        X.snd("magic", 1.3 + i * 0.05);
      }
      c.n >= 6 && c.t > 0.5 + 6 * B.gap + 0.2 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.5 ? 1 : c.n < 6 ? 2 + (c.n % 2) : c.t < 1.5 ? 4 : 5),
  });

  // ── 예언 활 · 예언의 비: 앞 적에게 낙인 화살 → 2초 동안 그 적 머리 위로 화살 여섯이 차례로 떨어짐 ──
  const markedRain = (F, B) => ({
    dur: 0.8,
    start(X, c) { X.snd("bow", 1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.15 && !c.shot) {
        c.shot = 1;
        arrow(X, {
          x: p.cx + d * 10, y: aimY(X), a: d > 0 ? 0 : Math.PI, spd: 620, life: 0.6, col: 0xa8443a,
          onHit: (t) => {
            hit(X, t, P(X, B.mark, { knock: 0, stagger: 0.6 }, d)), X.snd("magic", 1.4);
            const g = gfx(X, 21);
            let T = 0, n = 0;
            addItem(X, {
              tick(dt) {
                T += dt;
                const tx = t.body.x, top = t.body.y - t.body.h;
                g.clear().fillStyle(0xf0e6cc, 1).fillRect(tx - 3, top - 12, 6, 8).fillStyle(0xa8443a, 1).fillRect(tx - 1, top - 11, 2, 6);
                if (n < 6 && T > 0.25 + n * (B.time / 6)) {
                  n++;
                  const x = tx + rnd(-4, 4);
                  arrow(X, { x, y: top - 110, a: Math.PI / 2, spd: 700, life: 0.5, r: 6, onHit: (o) => (hit(X, o, P(X, B.rain, { knock: 0, stagger: 0.5 }, d)), sparks(sc, x, o.body.y - o.body.h, 3)) });
                  X.snd("bow", 1.6);
                }
                return !t.dead && T < 0.3 + B.time;
              },
              kill() { g.destroy(); },
              shift() {},
            });
          },
        });
      }
      c.t > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.06 ? 0 : c.t < 0.15 ? 2 : c.t < 0.25 ? 3 : c.t < 0.4 ? 4 : 5),
  });

  // ── 볼라 활 · 볼라 사격: 사슬로 이은 화살 둘을 위아래로 벌려 쏨 → 걸린 적을 모두 묶음 (1.2초) ──
  const bolaShot = (F, B) => ({
    dur: 0.9,
    start(X, c) { X.snd("bow", 0.9); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.18 && !c.shot) {
        c.shot = 1;
        const g = gfx(X, 20.9), hs = new Set();
        let x = p.cx + d * 10, T = 0, ok = 1;
        const yc = aimY(X) - 4;
        addItem(X, {
          tick(dt) {
            T += dt, (x += d * B.spd * dt);
            const half = Math.min(B.span, 4 + T * 120), y1 = yc - half, y2 = yc + half;
            g.clear();
            for (let yy = y1; yy < y2; yy += 3) g.fillStyle((yy / 3) % 2 < 1 ? 0x9e998e : 0x56545a, 1).fillRect(x - 1 + Math.sin(yy * 0.3 + T * 20), yy, 2, 2);
            for (const yy of [y1, y2]) g.fillStyle(0x787470, 1).fillCircle(x, yy, 2.5).fillStyle(0xc4beb2, 1).fillRect(x - 1, yy - 1, 1, 1);
            for (const t of alive(X)) if (!hs.has(t) && Math.abs(t.body.x - x) < 8 && t.body.y > y1 && t.body.y - t.body.h < y2) {
              hs.add(t), hit(X, t, P(X, B.hit, { knock: 0, stagger: 1 }, d)), stun(t, B.bind), (t.body.vx = 0);
              const ww = gfx(X, 21);
              let q = 0;
              addItem(X, { tick(dt2) { q += dt2; ww.clear(); if (t.dead) return !1; const [tx, ty] = cen(t); for (let i = 0; i < 3; i++) ww.lineStyle(1.5, 0x9e998e, 1).strokeEllipse(tx, ty - 4 + i * 5, 16, 5); return q < B.bind; }, kill() { ww.destroy(); }, shift() {} });
              sparks(sc, t.body.x, t.body.y - 10, 4), X.snd("punch", 1.1);
            }
            ok = T < B.life && !solid(X, x, yc);
            return ok;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
        X.snd("swing", 1.3);
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.06 ? 0 : c.t < 0.18 ? 2 : c.t < 0.28 ? 3 : c.t < 0.45 ? 4 : 5),
  });

  // ── 불새 활 · 불새 화살: 지나간 땅에 3초 불길 · 적을 꿰뚫고 → 벽·끝에서 크게 터짐 ──
  const phoenixArrow = (F, B) => ({
    dur: 1.0,
    start(X, c) { X.snd("fire", 0.8); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.3 && !c.shot) {
        c.shot = 1;
        const marks = [];
        let last = null;
        arrow(X, {
          x: p.cx + d * 10, y: aimY(X), a: d > 0 ? 0 : Math.PI, spd: 420, life: B.range / 420, pierce: 99, r: 7,
          draw: (g, A) => { const w = Math.sin(A.T * 30) * 3; g.fillStyle(0xc04a18, 0.9).fillTriangle(A.x - d * 4, A.y, A.x - d * 14, A.y - 9 - w, A.x - d * 10, A.y).fillTriangle(A.x - d * 4, A.y, A.x - d * 14, A.y + 9 + w, A.x - d * 10, A.y).fillStyle(0xff8a30, 1).fillTriangle(A.x + d * 5, A.y, A.x - d * 8, A.y - 4, A.x - d * 8, A.y + 4).fillStyle(0xfff0c0, 1).fillCircle(A.x + d * 2, A.y, 2); },
          step: (A) => { if (!last || Math.abs(A.x - last) > 10) { last = A.x; const gy = groundY(X, A.x, A.y); gy - A.y < 60 && marks.push([A.x, gy]); VFX.puff(sc, "ember", "fire", A.x, A.y, 1); } },
          onHit: (t, n, A) => (hit(X, t, { ...P(X, B.pierce, { knock: 40, stagger: 0.6 }, d), status: BURN(B.burn, 3) }), sparks(sc, A.x, A.y, 4)),
          onEnd: (A) => {
            X.W.hitRadius(A.x, A.y, B.r, new Set(), { ...P(X, B.boom, { knock: 200, stagger: 1 }, d), status: BURN(B.burn, 3) });
            flash(X, 0.4, (g, k) => g.fillStyle(0xff8a30, 0.7 * (1 - k)).fillCircle(A.x, A.y, B.r * (0.4 + k * 0.6)).fillStyle(0xfff0c0, 0.8 * (1 - k)).fillCircle(A.x, A.y, B.r * 0.4 * (1 - k)));
            VFX.puff(sc, "flame", "fire", A.x, A.y, 12), X.fx.shake(5), X.snd("explode", 1);
            // 지나간 땅 불길 3초
            const g = gfx(X, 20.5, 1), hs = new Map();
            let T = 0;
            addItem(X, {
              tick(dt) {
                T += dt;
                g.clear();
                for (const [mx, gy] of marks) { const f = 5 + Math.sin(T * 14 + mx) * 2; g.fillStyle(0xc04a18, 0.7).fillTriangle(mx - 4, gy, mx + 4, gy, mx, gy - f - 3).fillStyle(0xffd890, 0.8).fillTriangle(mx - 2, gy, mx + 2, gy, mx, gy - f); }
                for (const t of alive(X)) for (const [mx, gy] of marks) if (Math.abs(t.body.x - mx) < 8 && Math.abs(t.body.y - gy) < 8) { const l = hs.get(t) ?? -9; T - l > 0.5 && (hs.set(t, T), hit(X, t, { ...P(X, B.ground, { knock: 0, stagger: 0.1 }, d), status: BURN(B.burn, 3) })); break; }
                return T < B.life;
              },
              kill() { g.destroy(); },
              shift(S) { for (const m of marks) m[0] -= S; },
            });
          },
        });
        X.snd("bow", 0.8), X.snd("fire", 1.2);
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.3 ? 1 : c.t < 0.38 ? 3 : c.t < 0.5 ? 4 : 5),
  });

  // ── 회오리 활 · 회오리 화살: 천천히 나아가는 회오리 → 휘말아 끌고 가며 잇달아 벰 → 끝에 위로 날림 ──
  const cycloneArrow = (F, B) => ({
    dur: 0.8,
    start(X, c) { X.snd("wind", 1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.18 && !c.shot) {
        c.shot = 1;
        const g = gfx(X, 20.8, 1), hs = new Map(), held = new Set();
        let x = p.cx + d * 16, T = 0;
        const y0 = p.body.y;
        addItem(X, {
          tick(dt) {
            T += dt, (x += d * B.spd * dt);
            const gy = groundY(X, x, y0 - 10), end = T > B.life || solid(X, x + d * 10, gy - 20);
            g.clear();
            for (let i = 0; i < 6; i++) { const yy = gy - 4 - i * 8, rw = 5 + i * 3; g.lineStyle(2, 0xc8f4e4, 0.6).strokeEllipse(x + Math.sin(T * 16 + i) * 2, yy, rw * 2, 5); }
            Math.random() < dt * 20 && VFX.puff(sc, "leaf", "wind", x + rnd(-14, 14), gy - rnd(0, 44), 1);
            for (const t of alive(X)) {
              if (Math.abs(t.body.x - x) > 22 || t.body.y < gy - 60 || t.body.y - t.body.h > gy + 4) continue;
              held.add(t);
              const l = hs.get(t) ?? -9;
              T - l > B.every && (hs.set(t, T), hit(X, t, P(X, B.cut, { knock: 0, stagger: 0.4 }, d)));
            }
            for (const t of held) !t.dead && isLight(X, t) && Math.abs(t.body.x - x) < 30 && ((t.body.x += (x - t.body.x) * 0.3), (t.body.vx = d * B.spd), (t.body.vy = Math.min(t.body.vy, -20)));
            if (end) {
              for (const t of held) if (!t.dead && Math.abs(t.body.x - x) < 30) { hit(X, t, P(X, B.launch, { knock: 0, stagger: 1 }, d)); t.body.vy = isLight(X, t) ? -B.lift : -B.lift * 0.3; }
              VFX.puff(sc, "leaf", "wind", x, gy - 30, 12), X.snd("crit", 1.2), X.fx.shake(3);
              return !1;
            }
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
        X.snd("bow", 1.1);
      }
      c.t > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.06 ? 0 : c.t < 0.18 ? 2 : c.t < 0.28 ? 3 : c.t < 0.45 ? 4 : 5),
  });

  return { pierceDraw, pulleyStream, ricochet, starSeekers, markedRain, bolaShot, phoenixArrow, cycloneArrow };
}
