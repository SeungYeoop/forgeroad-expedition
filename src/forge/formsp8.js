// 무기+무기 융합 형태 특수 8판 (12/13 밤, docs/plan/ww-remake-1213b.md): 전투도끼 줄 — 나비 회전 · 세 얼굴 · 어깨 넘기기 · 곰의 난타 · 튀는 도끼 · 쪼개는 화살 · 바퀴 굴리기 · 룬 쪼개기 · 판결 · 도끼 감기 · 용암 쪼개기 · 돌풍 낙하
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as SKF from "./skillfx.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const STEEL = [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e];
const PAL = { fire: [0xfff0c0, 0xffd890, 0xff8a30, 0xc04a18, 0x5a1a08], wind: [0xf0fff8, 0xc8f4e4, 0x5ac0a0, 0x2a7a68, 0x123a30], arcane: [0xfff4ff, 0xe0c8ff, 0xa878e0, 0x5a3890, 0x2a1848] };
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });
const BLEED = (p = 0.2, d = 4) => ({ type: "bleed", chance: 1, dur: d, power: p });

export function formSpecials8(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, VFX, streak, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const front = (X, d, reach, up = 60) => { const p = X.p, b = p.body; let best = null, bd = reach; for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > -6 && dx < bd && t.body.y > b.y - up && t.body.y - t.body.h < b.y + 6 && ((bd = dx), (best = t)); } return best; };
  const inBox = (X, x, y, w, h) => alive(X).filter((t) => t.body.x + 6 > x && t.body.x - 6 < x + w && t.body.y > y && t.body.y - t.body.h < y + h);
  const boxF = (cx, d, near, far) => (d > 0 ? cx + near : cx - far);
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.6, add = 0) => { const g = X.sc.add.graphics().setDepth(depth); add && g.setBlendMode(1); return g; };
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };
  const wallAt = (X, x0, y, d, reach) => { for (let s = 8; s < reach; s += 6) if (solid(X, x0 + d * s, y)) return s - 4; return reach; };
  // 손의 무기 그림을 띄워 그리는 것 (던진 도끼 · 바퀴날) — 손의 무기는 숨긴다 (p.wThrown)
  const wImg = (X) => X.sc.add.image(0, 0, X.W.ws.texture.key).setDepth(21).setOrigin(0.5, 0.5);
  // 내려찍기 한 번 (땅 금 · 먼지 · 흔들림)
  const chop = (X, x, gy, d, mult, prm, big) => {
    X.W.hitRect(x - 22, gy - 46, 44, 48, new Set(), { ...P(X, mult, prm, d), ...(prm.status ? { status: prm.status } : {}) });
    dust(X.sc, x, gy, big ? 14 : 6), crackFx(X.sc, x, gy, big ? 20 : 10, d), X.fx.shake(big ? 6 : 3), big && X.fx.stop(0.08), X.snd(big ? "thud" : "swingHeavy", big ? 0.8 : 1);
  };

  // ── 라브리스 · 나비 회전: 1초 팽이처럼 돌며 나아가 둘레를 잇달아 베고 → 머리 위에서 내려찍음 ──
  const labrysSpin = (F, B) => ({
    dur: 0.1 + B.time + 0.6,
    start(X, c) { (c.n = 0), X.snd("swing", 0.8); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t > 0.1 && c.t < 0.1 + B.time ? c.dir * B.walk : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (c.t > 0.1 && c.t < 0.1 + B.time) {
        const i = Math.floor((c.t - 0.1) / B.gap);
        if (i >= c.n) {
          c.n = i + 1;
          X.W.hitRadius(cx, cy, B.r, new Set(), P(X, B.spin, { knock: 60, stagger: 0.4, arc: "spin" }, d));
          SKF.slash(sc, cx, cy, B.r - 4, i % 2 ? Math.PI : 0, i % 2 ? Math.PI + TAU * 0.9 : TAU * 0.9, { w: 3, ry: 14, d: 0.16, pal: STEEL, sweep: 0.9 });
          X.snd("swing", 1 + (i % 3) * 0.1);
        }
        Math.random() < 0.4 && dust(sc, cx + rnd(-10, 10), b.y, 1);
      }
      if (!c.drop && c.t > 0.1 + B.time + 0.12) {
        c.drop = 1;
        const x = cx + d * 30;
        SKF.slash(sc, cx + d * 4, cy - 10, 40, d > 0 ? -2 : Math.PI + 2, d > 0 ? 0.6 : Math.PI - 0.6, { w: 5, ry: 40, d: 0.2, pal: STEEL });
        chop(X, x, groundY(X, x, b.y - 6), d, B.drop, { knock: 220, stagger: 1, arc: "heavy" }, 1), X.snd("crit", 0.8);
      }
      c.t > 0.1 + B.time + 0.45 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.1 + B_LAB ? 1 + (Math.floor(c.t / 0.06) % 3) : c.t < 0.25 + B_LAB ? 4 : 5),
  });
  const B_LAB = 1.0;

  // ── 폴액스 · 세 얼굴: 망치로 기절 → 도끼날로 걸어 끌어내림 → 송곳으로 꿰뚫어 밀어냄 (기절한 적에게 더 깊게) ──
  const poleaxeCombo = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.tg = front(X, c.dir, B.reach)), X.snd("swing", 0.8); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, t = c.tg && !c.tg.dead ? c.tg : null;
      const tx = t ? t.body.x : cx + d * 50;
      if (!c.ham && c.t > 0.22) {
        c.ham = 1;
        SKF.slash(sc, cx + d * 6, cy - 10, 44, d > 0 ? -1.9 : Math.PI + 1.9, d > 0 ? 0.4 : Math.PI - 0.4, { w: 5, ry: 40, d: 0.2, pal: STEEL });
        t ? (hit(X, t, P(X, B.ham, { knock: 0, stagger: 1, arc: "heavy" }, d)), stun(t, B.stun), (c.dazed = 1)) : X.W.hitRect(boxF(cx, d, 10, 60), cy - 30, 50, 50, new Set(), P(X, B.ham, {}, d));
        sparks(sc, tx, cy - 8, 6), X.fx.shake(4), X.snd("thud", 1);
      }
      if (!c.hook && c.t > 0.52) {
        c.hook = 1;
        SKF.slash(sc, tx - d * 6, b.y - 10, 20, d > 0 ? -0.4 : Math.PI + 0.4, d > 0 ? Math.PI * 0.8 : Math.PI * 0.2, { w: 3, ry: 10, d: 0.2, pal: STEEL });
        if (t) { hit(X, t, P(X, B.hook, { knock: 0, stagger: 0.8 }, d)); isLight(X, t) && ((c.x0 = t.body.x), (c.drag = 1)); }
        X.snd("swingHeavy", 1.1);
      }
      if (c.drag && t && c.t < 0.72) { const k = Math.min(1, (c.t - 0.52) / 0.18); (t.body.x = c.x0 + (cx + d * 34 - c.x0) * k), (t.body.vx = 0); }
      if (!c.stab && c.t > 0.82) {
        c.stab = 1;
        SKF.thrust(sc, cx + d * 10, cy, d > 0 ? 0 : Math.PI, 70, { w: 4, d: 0.2, pal: STEEL });
        X.W.hitRect(boxF(cx, d, 0, 76), cy - 14, 76, 28, new Set(), P(X, B.spike * (c.dazed ? 1.6 : 1), { knock: 300, stagger: 1 }, d));
        sparks(sc, cx + d * 50, cy, 8), X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.9);
      }
      c.t > 1.15 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.22 ? 0 : c.t < 0.4 ? 1 : c.t < 0.52 ? 2 : c.t < 0.82 ? 3 : c.t < 1.0 ? 4 : 5),
  });

  // ── 수염 도끼 · 어깨 넘기기: 앞 적을 걸어 머리 위로 넘겨 뒤 땅에 메치고 (무거운 적은 제자리) → 돌아서며 내려찍음 ──
  const beardHook = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.tg = front(X, c.dir, B.reach)), X.snd("swing", 0.9); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, t = c.tg && !c.tg.dead ? c.tg : null;
      if (!c.hook && c.t > 0.2) {
        c.hook = 1;
        if (t) {
          hit(X, t, P(X, B.hook, { knock: 0, stagger: 1 }, d));
          isLight(X, t) ? ((c.fl = 1), (c.x0 = t.body.x), (c.y0 = t.body.y)) : stun(t, 0.5);
          sparks(sc, t.body.x, t.body.y - 10, 4);
        }
        SKF.slash(sc, cx + d * 20, b.y - 20, 30, d > 0 ? 0.6 : Math.PI - 0.6, d > 0 ? -1.8 : Math.PI + 1.8, { w: 3, ry: 26, d: 0.22, pal: STEEL });
        X.snd("swingHeavy", 1);
      }
      // 머리 위 반원으로 넘김 (0.2~0.55) → 내 뒤 땅에 메침
      if (c.fl && t && c.t < 0.55) {
        const k = Math.min(1, (c.t - 0.2) / 0.35), a = Math.PI * k, R = Math.abs(c.x0 - cx) || 30;
        (t.body.x = cx + d * Math.cos(a) * R), (t.body.y = Math.min(c.y0, b.y - Math.sin(a) * (R + 16))), (t.body.vx = 0), (t.body.vy = 0);
      }
      if (c.fl && t && !c.slam && c.t >= 0.55) {
        c.slam = 1;
        const gy = groundY(X, t.body.x, b.y - 6);
        (t.body.y = gy), (t.body.vy = 300), hit(X, t, P(X, B.slam, { knock: 0, stagger: 1, arc: "heavy" }, -d)), stun(t, B.stun);
        dust(sc, t.body.x, gy, 12), X.fx.shake(6), X.fx.stop(0.08), X.snd("thud", 0.7);
      }
      if (!c.chop && c.t > 0.78) {
        c.chop = 1;
        const back = c.fl ? -d : d, x = cx + back * 30;
        p.facing = back;
        SKF.slash(sc, cx + back * 4, b.y - 32, 40, back > 0 ? -2 : Math.PI + 2, back > 0 ? 0.6 : Math.PI - 0.6, { w: 5, ry: 40, d: 0.2, pal: STEEL });
        chop(X, x, groundY(X, x, b.y - 6), back, B.chop, { knock: 160, stagger: 1, arc: "heavy" }, 1), X.snd("crit", 0.9);
      }
      c.t > 1.1 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.4 ? 1 : c.t < 0.6 ? 2 : c.t < 0.78 ? 3 : c.t < 0.95 ? 4 : 5),
  });

  // ── 곰발 장갑 · 곰의 난타: 좌우로 번갈아 네 번 내리 할퀴고 (출혈) → 두 주먹 모아 내리쳐 땅을 울림 ──
  const bearMaul = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.n = 0), X.snd("swing_quick", 1); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < 0.7 ? c.dir * B.walk : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (c.n < 4 && c.t > 0.1 + c.n * 0.14) {
        const i = c.n++, s = i % 2 ? 1 : -1, x = cx + d * 22;
        for (let k = 0; k < 3; k++) SKF.cut(sc, x + s * 8 + k * 4 * d, cy - 18, x - s * 8 + k * 4 * d, cy + 14, { w: 1, d: 0.18, pal: STEEL });
        X.W.hitRect(boxF(cx, d, 0, 42), cy - 22, 42, 40, new Set(), { ...P(X, B.claw, { knock: 20, stagger: 0.4 }, d), status: BLEED(B.bleed, 4) });
        VFX.puff(sc, "blood", "none", x + rnd(0, 10) * d, cy, 2), X.snd("swing_quick", 1.2 + i * 0.06);
      }
      if (!c.slam && c.t > 0.8) {
        c.slam = 1;
        const x = cx + d * 22, gy = groundY(X, x, b.y - 6);
        X.W.hitRect(x - 34, gy - 40, 68, 42, new Set(), P(X, B.slam, { knock: 140, stagger: 1, arc: "heavy" }, d));
        for (const t of inBox(X, x - 60, gy - 30, 120, 32)) isLight(X, t) && (t.body.vy = -260);
        SKF.shock?.(sc, x, gy, 50, { pal: STEEL }), dust(sc, x, gy, 14), crackFx(sc, x, gy, 18, d), X.fx.shake(7), X.fx.stop(0.08), X.snd("thud", 0.7);
      }
      c.t > 1.1 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.66 ? 1 + (Math.floor((c.t - 0.1) / 0.14) % 2) : c.t < 0.8 ? 3 : c.t < 0.95 ? 4 : 5),
  });

  // ── 프란키스카 · 튀는 도끼: 낮게 던지면 땅에 세 번 튀며 나아가 튈 때마다 둘레를 찍고 → 손으로 돌아옴 ──
  const franciscaBounce = (F, B) => ({
    dur: 2.2,
    start(X, c) { X.snd("swing", 1.1); },
    move: lock(0.5),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (!c.ax && c.t > 0.2) {
        p.wThrown = !0;
        c.ax = { x: cx + d * 10, y: b.y - 30, vx: d * B.speed, vy: -60, rot: 0, hops: 0, back: 0, img: wImg(X) };
        X.snd("swingHeavy", 1.2);
      }
      const A = c.ax;
      if (!A) return;
      A.rot += dt * 22 * d;
      if (!A.back) {
        (A.vy += 900 * dt), (A.x += A.vx * dt), (A.y += A.vy * dt);
        const gy = groundY(X, A.x, A.y - 10);
        if (A.y >= gy - 4 && A.vy > 0) {
          A.hops++, (A.y = gy - 4), (A.vy = -B.hop * (1 - A.hops * 0.12));
          X.W.hitRadius(A.x, gy - 10, B.r, new Set(), P(X, B.bite * (A.hops === 3 ? 1.5 : 1), { knock: 80, stagger: 0.7 }, d));
          dust(sc, A.x, gy, 6), sparks(sc, A.x, gy - 4, 4), X.fx.shake(2), X.snd("thud", 1.3 + A.hops * 0.1);
          A.hops >= 3 && (A.back = 1);
        }
        solid(X, A.x + d * 6, A.y) && (A.back = 1);
      } else {
        const tx = p.cx, ty = b.y - 24, L = Math.hypot(tx - A.x, ty - A.y);
        (A.x += ((tx - A.x) / (L || 1)) * B.speed * 1.4 * dt), (A.y += ((ty - A.y) / (L || 1)) * B.speed * 1.4 * dt);
        X.W.hitRadius(A.x, A.y, 10, (A.hs ??= new Set()), P(X, B.bite * 0.5, { knock: 40, stagger: 0.3 }, -d));
        if (L < 14) { A.img.destroy(), (c.ax = null), (p.wThrown = !1), (c.done = !0), X.snd("punch", 1.4); return; }
      }
      A.img.setPosition(A.x, A.y).setRotation(A.rot);
      Math.random() < 0.5 && streak(sc, A.x - (A.vx ? Math.sign(A.vx) : d) * 12, A.y, A.x, A.y, 0xc4beb2, 1, 80);
    },
    end(X, c) { c.ax?.img?.destroy(), (X.p.wThrown = !1); },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.2 ? 1 : c.t < 0.32 ? 2 : c.ax ? 3 : 5),
  });

  // ── 반달 쇠뇌 · 쪼개는 화살: 큰 반달 날이 느리게 돌며 날아가 가벼운 적을 실어 밀고 → 벽이나 끝에 박히며 터짐 ──
  const cleaveBolt = (F, B) => ({
    dur: 0.8,
    start(X, c) { X.snd("bow", 0.5); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (!c.shot && c.t > 0.2) {
        c.shot = 1;
        const g = gfx(X, 20.8), hs = new Set(), carried = [];
        let x = p.cx + d * 14, y = b.y - 20, T = 0, rot = 0;
        (b.vx = -d * 140), X.fx.shake(3), X.snd("swingHeavy", 0.8);
        addItem(X, {
          tick(dt) {
            T += dt, (rot += dt * 10), (x += d * B.speed * dt), g.clear();
            // 돌며 날아가는 반달 날 (초승달 두 줄)
            for (let i = 0; i < 2; i++) { const a = rot + i * Math.PI; g.lineStyle(3 - i, i ? 0xfaf4e8 : 0x787470, 1).beginPath().arc(x, y, 12 - i * 2, a - 1.2, a + 1.2).strokePath(); }
            for (const t of inBox(X, x - 14, y - 18, 28, 36)) {
              if (!hs.has(t)) hs.add(t), hit(X, t, P(X, B.cut, { knock: 0, stagger: 0.8 }, d)), sparks(sc, x, y, 4), isLight(X, t) && carried.push(t);
            }
            for (const t of carried) !t.dead && ((t.body.x = x + d * 6), (t.body.vx = 0), (t.body.vy = Math.min(t.body.vy, 0)));
            if (T > B.life || solid(X, x + d * 12, y)) {
              X.W.hitRadius(x, y, B.r, new Set(), P(X, B.burst, { knock: 240, stagger: 1, arc: "heavy" }, d));
              flash(X, 0.3, (q, k) => q.lineStyle(4 * (1 - k) + 1, 0xfaf4e8, 1 - k).strokeCircle(x, y, B.r * (0.3 + k)));
              sparks(sc, x, y, 12), X.fx.shake(5), X.fx.stop(0.06), X.snd("crit", 0.8);
              return !1;
            }
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
      }
      c.t > 0.55 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.3 ? 3 : c.t < 0.45 ? 4 : 5),
  });

  // ── 바퀴날 도끼 · 바퀴 굴리기: 바퀴날을 땅에 굴려 보내 지나는 적을 갈고, 벽에 부딪히면 되굴러 돌아옴 ──
  const wheelRoll = (F, B) => ({
    dur: 2.4,
    start(X, c) { X.snd("swing", 1); },
    move: lock(0.5),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (!c.wh && c.t > 0.25) {
        const x = p.cx + d * 20;
        c.wh = { x, gy: groundY(X, x, b.y - 6), dir: d, dist: 0, next: 0, back: 0, rot: 0, g: gfx(X, 20.8) };
        (p.wThrown = !0), X.snd("thud", 1.2), dust(sc, x, c.wh.gy, 6);
      }
      const W = c.wh;
      if (!W) return;
      W.x += W.dir * B.speed * dt, (W.dist += B.speed * dt), (W.rot += dt * 18 * W.dir);
      W.gy = groundY(X, W.x, W.gy - 10);
      if (!W.back && (W.dist > B.range || solid(X, W.x + W.dir * 12, W.gy - 10))) (W.back = 1), (W.dir = -W.dir), sparks(sc, W.x, W.gy - 10, 8), X.snd("punch", 0.9), X.fx.shake(2);
      if (c.t > W.next) { W.next = c.t + B.gap; X.W.hitRect(W.x - 12, W.gy - 26, 24, 26, new Set(), P(X, B.grind, { knock: 30, stagger: 0.3 }, W.dir)); }
      Math.random() < 0.7 && VFX.puff(sc, "spark", "none", W.x - W.dir * 8, W.gy - 2, 1);
      const r = 11, g = W.g;
      g.clear().lineStyle(3, 0xc4beb2, 1).strokeCircle(W.x, W.gy - r, r).lineStyle(1, 0xfaf4e8, 1).strokeCircle(W.x, W.gy - r, r + 1);
      for (let s = 0; s < 4; s++) { const a = W.rot + (s * TAU) / 4; g.lineStyle(1, 0xc8903a, 1).lineBetween(W.x, W.gy - r, W.x + Math.cos(a) * (r - 2), W.gy - r + Math.sin(a) * (r - 2)); }
      if (W.back && (W.x - p.cx) * W.dir > -6) { g.destroy(), (c.wh = null), (p.wThrown = !1), (c.done = !0), X.snd("punch", 1.4); }
    },
    end(X, c) { c.wh?.g?.destroy(), (X.p.wThrown = !1); },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.25 ? 1 : c.t < 0.4 ? 2 : c.wh ? 3 : 5),
  });

  // ── 룬 도끼 · 룬 쪼개기: 땅을 찍으면 룬 금이 앞으로 달려 세 곳에서 보랏빛 가시가 솟아 적을 띄움 ──
  const runeSplitter = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.n = 0), X.snd("swing", 0.8); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (!c.hit0 && c.t > 0.25) {
        c.hit0 = 1;
        const x = cx + d * 24, gy = groundY(X, x, b.y - 6);
        (c.x0 = x), (c.gy = gy);
        chop(X, x, gy, d, B.chop, { knock: 60, stagger: 0.6 }, 0), VFX.puff(sc, "spark", "arcane", x, gy - 4, 6);
      }
      if (c.hit0 && c.n < 3 && c.t > 0.4 + c.n * 0.13) {
        const i = c.n++, x = c.x0 + d * (i + 1) * B.step, gy = groundY(X, x, c.gy - 8);
        crackFx(sc, x - d * B.step * 0.5, gy, B.step, d);
        flash(X, 0.4, (g, k) => { const h = 40 * Math.sin(Math.min(1, k * 3) * Math.PI * 0.5) * (1 - Math.max(0, k - 0.6) / 0.4); g.fillStyle(0xa878e0, 0.8).fillTriangle(x - 7, gy, x + 7, gy, x, gy - h).fillStyle(0xf6eaff, 1).fillTriangle(x - 2, gy, x + 2, gy, x, gy - h * 0.9); });
        X.W.hitRect(x - 14, gy - 44, 28, 44, new Set(), P(X, B.spike, { knock: 30, stagger: 0.9 }, d));
        for (const t of inBox(X, x - 14, gy - 44, 28, 44)) isLight(X, t) && (t.body.vy = -380);
        VFX.puff(sc, "star", "arcane", x, gy - 20, 4), X.fx.shake(2), X.snd("magic", 1.2 + i * 0.12);
      }
      c.t > 1.0 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.25 ? 1 : c.t < 0.4 ? 3 : c.t < 0.8 ? 4 : 5),
  });

  // ── 판결 도끼 · 판결: 앞 적 셋까지 머리 위에 판결 문양 → 0.6초 뒤 빛의 도끼가 각자에게 떨어짐 (반드시 치명타) ──
  const verdict = (F, B) => ({
    dur: 1.5,
    start(X, c) {
      const p = X.p;
      c.ts = alive(X).filter((t) => (t.body.x - p.cx) * c.dir > -10 && Math.abs(t.body.x - p.cx) < B.range && Math.abs(t.body.y - p.body.y) < 100).sort((a, z) => Math.abs(a.body.x - p.cx) - Math.abs(z.body.x - p.cx)).slice(0, 3);
      (c.g = gfx(X, 20.9, 1)), X.snd("magic", 0.7);
    },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      c.g.clear();
      if (c.t > 0.2 && !c.fall) for (const t of c.ts) { if (t.dead) continue; const [x, y] = cen(t), yy = y - t.body.h / 2 - 16, s = 6 + Math.sin(c.t * 18) * 1; c.g.lineStyle(1, 0xd8303a, 1).strokeCircle(x, yy, s).lineBetween(x - s, yy, x + s, yy).lineBetween(x, yy - s, x, yy + s); }
      if (!c.fall && c.t > 0.2 + B.delay) {
        c.fall = 1;
        for (const t of c.ts) {
          if (t.dead) continue;
          const [x, y] = cen(t), top = y - 120;
          flash(X, 0.25, (g, k) => { const yy = top + (y - top) * Math.min(1, k * 2.5); g.lineStyle(2, 0xf0c050, 1 - k * 0.5).lineBetween(x, top, x, yy).fillStyle(0xfff4d0, 1 - k * 0.6).fillTriangle(x - 10, yy - 8, x + 10, yy - 8, x, yy + 4); });
          hit(X, t, { ...P(X, B.axe, { knock: 120, stagger: 1, arc: "heavy" }, d), critBonus: 1 }), sparks(sc, x, y, 8);
        }
        X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.8);
      }
      c.t > 0.2 + B.delay + 0.4 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 1 : c.t < 0.2 + B_VER ? 2 : c.t < 0.35 + B_VER ? 3 : c.t < 0.5 + B_VER ? 4 : 5),
  });
  const B_VER = 0.6;

  // ── 사슬 도끼 · 도끼 감기: 도끼를 던져 앞 적에 박고 머리 위로 크게 휘둘러 내 뒤 땅에 내리꽂음 (무거운 적은 크게 베임) ──
  const axeReel = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), (c.cf = { a: c.dir > 0 ? 0 : Math.PI, len: 12, lag: 0.002, slack: 0 }), (c.tg = front(X, c.dir, B.reach, 70)), X.snd("swing", 1); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20, t = c.tg && !c.tg.dead ? c.tg : null;
      if (c.ph === 0) {
        const k = Math.min(1, c.t / 0.18), far = t ? Math.abs(t.body.x - cx) : B.reach * 0.7;
        (c.cf.a = d > 0 ? 0 : Math.PI), (c.cf.len = 12 + (far - 12) * k);
        if (k >= 1) {
          (c.ph = 1), (c.t1 = c.t);
          if (t) { hit(X, t, P(X, B.bite, { knock: 0, stagger: 1 }, d)), sparks(sc, t.body.x, cy, 6); isLight(X, t) ? (c.swing = 1) : (hit(X, t, { ...P(X, B.heavy, { knock: 60, stagger: 1 }, d), status: BLEED(0.3, 4) }), VFX.puff(sc, "blood", "none", t.body.x, cy, 5)); }
          X.snd("punch", 1.1);
        }
      }
      if (c.ph === 1) {
        const k = Math.min(1, (c.t - c.t1) / 0.4), a = (d > 0 ? 0 : Math.PI) - d * Math.PI * k, R = Math.max(30, c.cf.len);
        (c.cf.a = a), (c.cf.len = R);
        c.swing && t && ((t.body.x = cx + Math.cos(a) * R), (t.body.y = Math.min(b.y, cy + 10 + Math.sin(a) * R)), (t.body.vx = 0), (t.body.vy = 0));
        if (k >= 1) {
          (c.ph = 2), (c.t2 = c.t);
          const x = cx - d * R, gy = groundY(X, x, b.y - 6);
          if (c.swing && t) (t.body.y = gy), (t.body.vy = 300), hit(X, t, P(X, B.slam, { knock: 0, stagger: 1, arc: "heavy" }, -d)), stun(t, 0.6);
          chop(X, x, gy, -d, B.slam * 0.5, { knock: 120, stagger: 0.8 }, 1);
        }
      }
      if (c.ph === 2) { const k = Math.min(1, (c.t - c.t2) / 0.25); (c.cf.len = c.cf.len * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.08 ? 0 : 1) : c.ph === 1 ? 2 + Math.min(2, Math.floor((c.t - c.t1) / 0.14)) : 5),
  });

  // ── 용암 도끼 · 용암 쪼개기: 내려찍어 용암 틈을 앞으로 벌리고 → 틈을 따라 차례로 용암이 솟아 태우며 띄움 ──
  const magmaSplit = (F, B) => ({
    dur: 1.6,
    start(X, c) { X.snd("swing", 0.7); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (!c.split && c.t > 0.3) {
        c.split = 1;
        const x0 = cx + d * 24, gy0 = groundY(X, x0, b.y - 6), L = wallAt(X, x0, gy0 - 10, d, B.len);
        chop(X, x0, gy0, d, B.chop, { knock: 80, stagger: 0.8, status: BURN(B.burn) }, 1);
        flash(X, B.delay + B.n * 0.08 + 0.3, (g, k) => { const len = L * Math.min(1, k * 4); g.lineStyle(3, 0xff8a30, 0.9 * (1 - Math.max(0, k - 0.8) / 0.2)).lineBetween(x0, gy0 - 1, x0 + d * len, gy0 - 1).lineStyle(1, 0xfff0c0, 1).lineBetween(x0, gy0 - 1, x0 + d * len, gy0 - 1); });
        for (let i = 0; i < B.n; i++) X.sc.time.delayedCall((B.delay + i * 0.08) * 1000, () => {
          const x = x0 + d * (L * (i + 1)) / B.n, gy = groundY(X, x, gy0 - 8);
          X.W.hitRect(x - 12, gy - 50, 24, 50, new Set(), { ...P(X, B.erupt, { knock: 30, stagger: 0.8 }, d), status: BURN(B.burn) });
          for (const t of inBox(X, x - 12, gy - 50, 24, 50)) isLight(X, t) && (t.body.vy = -360);
          flash(X, 0.35, (g, k) => { const h = 46 * Math.sin(Math.min(1, k * 2.5) * Math.PI * 0.5) * (1 - k * 0.6); g.fillStyle(0xc04a18, 0.9).fillRect(x - 6, gy - h, 12, h).fillStyle(0xffd890, 1).fillRect(x - 2, gy - h, 4, h); });
          VFX.puff(sc, "flame", "fire", x, gy - 10, 4), VFX.puff(sc, "ember", "fire", x, gy - 20, 3), X.fx.shake(2), X.snd("fire", 0.9 + i * 0.05);
        });
      }
      c.t > 1.2 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.3 ? 1 : c.t < 0.45 ? 3 : c.t < 0.9 ? 4 : 5),
  });

  // ── 폭풍 도끼 · 돌풍 낙하: 회오리 기둥으로 앞 적들을 띄우고 → 함께 날아올라 공중의 적을 베며 땅에 내려찍음 ──
  const galeDrop = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), (c.ts = []), X.snd("swing", 1.3); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 1) (b.vy = -B.jump), (b.vx = c.dir * 60);
      else if (c.ph === 2) (b.vy = B.dive), (b.vx = c.dir * 40);
      else (b.vx *= 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (c.ph === 0 && c.t > 0.2) {
        const x = cx + d * 36, gy = groundY(X, x, b.y - 6);
        c.ts = inBox(X, x - 34, gy - 60, 68, 62);
        X.W.hitRect(x - 34, gy - 60, 68, 62, new Set(), P(X, B.lift, { knock: 0, stagger: 0.8 }, d));
        for (const t of c.ts) isLight(X, t) && ((t.body.vy = -B.jump * 1.05), (t.body.vx = 0));
        flash(X, 0.5, (g, k) => { for (let i = 0; i < 8; i++) { const yy = gy - i * 10 - k * 20, r = 8 + i * 3; g.lineStyle(1, i % 2 ? 0xc8f4e4 : 0x5ac0a0, 0.8 * (1 - k)).strokeEllipse(x + Math.sin(k * 20 + i) * 3, yy, r * 2, 5); } });
        VFX.puff(sc, "leaf", "wind", x, gy - 10, 6), (c.ph = 1), (c.t1 = c.t), X.snd("swing", 1.5);
      }
      if (c.ph === 1) {
        p.iframes = Math.max(p.iframes ?? 0, 0.06);
        if (c.t - c.t1 > B.rise) {
          (c.ph = 2), (c.t2 = c.t);
          const cy = b.y - 22;
          SKF.slash(sc, cx + d * 10, cy, 40, d > 0 ? -1.6 : Math.PI + 1.6, d > 0 ? 1.2 : Math.PI - 1.2, { w: 4, ry: 36, d: 0.2, pal: PAL.wind });
          X.W.hitRect(boxF(cx, d, -10, 70), cy - 40, 80, 70, new Set(), P(X, B.air, { knock: 0, stagger: 0.8 }, d));
          for (const t of c.ts) !t.dead && isLight(X, t) && (t.body.vy = B.dive);
          X.snd("swingHeavy", 1.2);
        }
      }
      if (c.ph === 2 && (b.onGround || c.t - c.t2 > 0.5)) {
        c.ph = 3;
        const x = cx + d * 20, gy = groundY(X, x, b.y - 6);
        chop(X, x, gy, d, B.slam, { knock: 200, stagger: 1, arc: "heavy" }, 1);
        VFX.puff(sc, "leaf", "wind", x, gy - 6, 8), X.snd("crit", 0.8);
      }
      c.ph === 3 && ((c.t3 ??= c.t), c.t - c.t3 > 0.3 && (c.done = !0));
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.ph === 1 ? 2 : c.ph === 2 ? 3 : c.t - (c.t3 ?? c.t) < 0.15 ? 4 : 5),
  });

  return { labrysSpin, poleaxeCombo, beardHook, bearMaul, franciscaBounce, cleaveBolt, wheelRoll, runeSplitter, verdict, axeReel, magmaSplit, galeDrop };
}
