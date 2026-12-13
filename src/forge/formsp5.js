// 무기+무기 융합 형태 특수 5판 (12/13 밤, docs/plan/ww-remake-1213b.md): 쌍단검 줄 — 송곳 회전 · 흘려 찌르기 · 투창 세례 · 토마호크 비 · 정 박기 · 휘감아 지나기 …
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as SKF from "./skillfx.js";
import { ropeLine } from "./flexwpn.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const STEEL = [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e];
const PAL = { fire: [0xfff0c0, 0xffd890, 0xff8a30, 0xc04a18, 0x5a1a08], wind: [0xf0fff8, 0xc8f4e4, 0x5ac0a0, 0x2a7a68, 0x123a30], arcane: [0xfff4ff, 0xe0c8ff, 0xa878e0, 0x5a3890, 0x2a1848] };
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });
const BLEED = (p = 0.2, d = 4) => ({ type: "bleed", chance: 1, dur: d, power: p });
const POISON = (p = 0.25, d = 4) => ({ type: "poison", chance: 1, dur: d, power: p });

export function formSpecials5(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, VFX, streak, glint, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const front = (X, d, reach, up = 60) => { const p = X.p, b = p.body; let best = null, bd = reach; for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > -6 && dx < bd && t.body.y > b.y - up && t.body.y - t.body.h < b.y + 6 && ((bd = dx), (best = t)); } return best; };
  const fronts = (X, d, reach, n) => alive(X).filter((t) => { const dx = (t.body.x - X.p.cx) * d; return dx > -6 && dx < reach && Math.abs(t.body.y - X.p.body.y) < 70; }).sort((a, z) => Math.abs(a.body.x - X.p.cx) - Math.abs(z.body.x - X.p.cx)).slice(0, n);
  const inBox = (X, x, y, w, h) => alive(X).filter((t) => t.body.x + 6 > x && t.body.x - 6 < x + w && t.body.y > y && t.body.y - t.body.h < y + h);
  const boxF = (cx, d, near, far) => (d > 0 ? cx + near : cx - far);
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.6, add = 0) => { const g = X.sc.add.graphics().setDepth(depth); add && g.setBlendMode(1); return g; };
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };
  // 던진 물건: 중력 · 맞으면 (pierce 없으면) 멈춤 · 땅에 닿으면 꽂히거나 튐 — draw(g, x, y, rot, stuck)
  const toss = (X, o) => {
    const g = gfx(X, 20.8), hs = new Set();
    let { x, y, vx, vy } = o, T = 0, rot = 0, stuck = 0, bounced = 0;
    addItem(X, {
      tick(dt) {
        T += dt, g.clear();
        if (!stuck) {
          (vy += (o.grav ?? 900) * dt), (x += vx * dt), (y += vy * dt), (rot += (o.spin ?? 0) * dt);
          for (const t of alive(X)) if (!hs.has(t) && Math.abs(t.body.x - x) < (o.r ?? 8) + 6 && y > t.body.y - t.body.h - 4 && y < t.body.y + 2) {
            hs.add(t), hit(X, t, o.prm), sparks(X.sc, x, y, 3), o.onHit?.(t, x, y);
            if (!o.pierce) { stuck = 1, (T = 0); break; }
          }
          if (!stuck && solid(X, x, y)) {
            if (o.bounce && !bounced) (bounced = 1), (vy = -Math.abs(vy) * 0.55), (y -= 3), sparks(X.sc, x, y, 2);
            else (stuck = 1), (T = 0), dust(X.sc, x, y, 3), o.onGround?.(x, y);
          }
        }
        o.draw(g, x, y, stuck ? o.stuckRot ?? rot : o.face ? Math.atan2(vy, vx) : rot, stuck);
        return stuck ? T < (o.stay ?? 0.4) : T < (o.life ?? 2);
      },
      kill() { g.destroy(); },
      shift(S) { x -= S; },
    });
  };
  // 그림자 (주인공 모습을 한 색으로)
  const shade = (X, x, col, al = 0.6) => { const sp = X.p.sprite; return X.sc.add.image(x, sp.y, sp.texture.key, sp.frame.name).setOrigin(sp.originX, sp.originY).setScale(sp.scaleX, sp.scaleY).setFlipX(sp.flipX).setDepth(sp.depth - 0.1).setTintFill(col).setAlpha(al); };

  // ── 쌍 쿠크리 · 송곳 회전: 뛰어들며 몸을 눕혀 세 바퀴 돌아 지나는 적을 베고, 두 날을 땅에 꽂음 ──
  const drillSpin = (F, B) => ({
    dur: 1.4,
    start(X, c) { const b = X.p.body; b.onGround && ((b.vy = -220), (b.onGround = !1)); (c.turn = -1), X.snd("swing", 1.1); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < B.time ? c.dir * B.speed : b.vx * 0.6), (b.vy = Math.min(600, b.vy + (c.t < B.time ? 500 : 1600) * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 18, i = Math.floor(c.t / (B.time / 3));
      if (i !== c.turn && i < 3) {
        c.turn = i;
        SKF.slash(sc, cx + d * 6, cy, 20, 0, TAU, { w: 2, ry: 12, d: 0.14, pal: STEEL, sweep: 0.9 });
        X.W.hitRect(cx - 18, cy - 16, 36, 32, new Set(), P(X, B.spin, { knock: 30, stagger: 0.4, arc: "spin" }, d));
        X.snd("swing_quick", 1.3 + i * 0.1), streak(sc, cx - d * 30, cy, cx, cy, 0xe0dcd4, 2, 120);
      }
      if (c.t > B.time && !c.plant && b.onGround) {
        c.plant = 1, (c.tp = c.t);
        X.W.hitRadius(cx, b.y - 8, B.r, new Set(), P(X, B.plant, { knock: 140, stagger: 0.7 }, d));
        SKF.shock(sc, cx, b.y, B.r, { flat: 1, w: 2, d: 0.3, pal: STEEL }), crackFx(sc, cx, b.y, 14, d), crackFx(sc, cx, b.y, 14, -d), dust(sc, cx, b.y, 8), X.fx.shake(3), X.snd("thud", 1.1);
      }
      ((c.plant && c.t - c.tp > 0.25) || c.t > 1.2) && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, !c.plant ? (c.t < 0.06 ? 0 : 1 + (Math.floor(c.t / 0.06) % 3)) : c.t - c.tp < 0.12 ? 4 : 5),
  });

  // ── 맹고슈 · 흘려 찌르기: 뒤로 반걸음 (무적 · 투사체 쳐 냄) → 튀어 나가 세 번 찌름 ──
  const riposte = (F, B) => ({
    dur: 1.2,
    start(X, c) { (c.n = 0), (X.p.iframes = Math.max(X.p.iframes ?? 0, B.parry)), X.snd("swing_quick", 1.5); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < 0.14 ? -c.dir * 160 : c.t > B.parry && c.t < B.parry + 0.12 ? c.dir * B.dash : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (c.t < B.parry) {
        const PJ = X.h.projectiles;
        for (const pr of PJ?.list ?? []) if (pr.active && pr.owner === "enemy" && Math.abs(pr.x - cx) < 40 && Math.abs(pr.y - cy) < 30) sparks(sc, pr.x, pr.y, 5), PJ.kill(pr), X.snd("crit", 2), glint(sc, cx + d * 10, cy, 2);
        Math.random() < 0.3 && glint(sc, cx + d * 8, cy - 4, 1);
      }
      if (c.t > B.parry && c.n < 3 && c.t > B.parry + 0.06 + c.n * 0.09) {
        const i = c.n++;
        SKF.thrust(sc, cx + d * 8, cy + [-4, 2, -1][i], d > 0 ? 0 : Math.PI, 46, { w: 2, d: 0.12, pal: STEEL });
        X.W.hitRect(boxF(cx, d, 0, 52), cy - 12, 52, 24, new Set(), P(X, B.stab * (i === 2 ? 1.6 : 1), { knock: i === 2 ? 130 : 10, stagger: 0.5 }, d));
        X.snd("swing_quick", 1.4 + i * 0.15), i === 2 && X.fx.stop(0.05);
      }
      c.t > B.parry + 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < B_PAR ? (c.t < 0.1 ? 0 : 1) : c.n < 3 ? 2 + (c.n % 2) : c.t < B_PAR + 0.4 ? 4 : 5),
  });
  const B_PAR = 0.3;

  // ── 투창 다발 · 투창 세례: 앞 적들을 겨눠 투창 셋을 높이 포물선으로 차례로 던짐 ──
  const javelinRain = (F, B) => ({
    dur: 1.2,
    start(X, c) { (c.n = 0), (c.ts = fronts(X, c.dir, B.range, 3)), X.snd("swing", 0.9); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, d = c.dir;
      if (c.n < 3 && c.t > 0.12 + c.n * 0.16) {
        const i = c.n++, t = c.ts[i % Math.max(1, c.ts.length)], tx = t && !t.dead ? t.body.x : p.cx + d * (70 + i * 40), x0 = p.cx + d * 6, y0 = b.y - 34, T = 0.55, dx = tx - x0;
        const ty = t && !t.dead ? cen(t)[1] : groundY(X, tx, b.y - 6);
        toss(X, { x: x0, y: y0, vx: dx / T, vy: (ty - y0 - 0.5 * 900 * T * T) / T, face: 1, prm: P(X, B.jav, { knock: 60, stagger: 0.6 }, d), stay: 0.8, stuckRot: d > 0 ? 1.1 : Math.PI - 1.1,
          draw: (g, x, y, r) => { const ca = Math.cos(r), sa = Math.sin(r); g.lineStyle(2, 0x8a6a44, 1).lineBetween(x - ca * 16, y - sa * 16, x, y), g.lineStyle(3, 0xc4beb2, 1).lineBetween(x, y, x + ca * 5, y + sa * 5), g.fillStyle(0xfaf4e8, 1).fillRect(x + ca * 5 - 1, y + sa * 5 - 1, 2, 2); } });
        X.snd("swingHeavy", 1.3 + i * 0.08);
      }
      c.t > 0.8 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.n < 3 ? 1 + (Math.floor(c.t / 0.08) % 2) * 2 : c.t < 0.65 ? 4 : 5),
  });

  // ── 토마호크 · 토마호크 비: 뛰어올라 앞 아래로 손도끼 넷을 부채꼴로 내리던짐 ──
  const tomahawkRain = (F, B) => ({
    dur: 1.3,
    start(X, c) { const b = X.p.body; b.onGround && ((b.vy = -B.jump), (b.onGround = !1)); (c.n = 0), X.snd("jump"); },
    move(X, c, dt) { const b = X.p.body; (b.vx *= 0.9), (b.vy = Math.min(500, b.vy + (c.t < 0.5 ? 900 : 1500) * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, d = c.dir;
      if (c.n < 4 && c.t > 0.22 + c.n * 0.07) {
        const i = c.n++, a = 0.35 + i * 0.22;
        toss(X, { x: p.cx + d * 6, y: b.y - 26, vx: d * Math.cos(a) * B.speed, vy: Math.sin(a) * B.speed, grav: 600, spin: d * 22, prm: P(X, B.axe, { knock: 50, stagger: 0.6 }, d), stay: 0.7, stuckRot: d > 0 ? 0.6 : Math.PI - 0.6,
          draw: (g, x, y, r) => { const ca = Math.cos(r), sa = Math.sin(r); g.lineStyle(2, 0x8a6a44, 1).lineBetween(x - ca * 8, y - sa * 8, x + ca * 4, y + sa * 4); g.fillStyle(0xc4beb2, 1).fillTriangle(x + ca * 4 - sa * 1, y + sa * 4 + ca * 1, x + ca * 4 - sa * 7, y + sa * 4 + ca * 7, x + ca * 8 - sa * 5, y + sa * 8 + ca * 5); g.fillStyle(0xfaf4e8, 1).fillRect(x + ca * 7 - sa * 6, y + sa * 7 + ca * 6, 1, 1); },
          onGround: (x, y) => sparks(X.sc, x, y, 2) });
        X.snd("swing_quick", 1.2 + i * 0.1);
      }
      c.t > 0.5 && b.onGround && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.22 ? 0 : c.n < 4 ? 1 + (c.n % 3) : 4),
  });

  // ── 정과 망치 · 정 박기: 앞 적에 정을 박아 묶고, 망치로 정 머리를 세 번 점점 세게 ──
  const chiselDrive = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.t0 = front(X, c.dir, B.reach)), (c.n = 0), X.snd("swing_quick", 1.2); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, t = c.t0 && !c.t0.dead ? c.t0 : null;
      if (!c.stab && c.t > 0.14) {
        c.stab = 1;
        SKF.thrust(sc, cx + d * 8, cy, d > 0 ? 0 : Math.PI, B.reach, { w: 2, d: 0.14, pal: STEEL });
        if (t) hit(X, t, P(X, B.stab, { knock: 0, stagger: 1 }, d)), (c.px = t.body.x), sparks(sc, t.body.x - d * 6, cy, 4);
        X.snd("swing_quick", 1.4);
      }
      t && c.stab && c.t < 1.0 && ((t.body.x = c.px), (t.body.vx = 0));
      if (c.stab && c.n < 3 && c.t > 0.36 + c.n * 0.2) {
        const i = c.n++, x = t ? t.body.x - d * 8 : cx + d * 30;
        flash(X, 0.12, (g, k) => g.fillStyle(0xfff0c0, 1 - k).fillCircle(x, cy, 4 + i * 2 + k * 6));
        t && (hit(X, t, P(X, B.hammer * (1 + i * 0.5), { knock: i === 2 ? 220 : 0, stagger: 0.8, arc: i === 2 ? "heavy" : void 0 }, d)), i === 2 && stun(t, B.stun));
        sparks(sc, x, cy, 4 + i * 3), X.fx.shake(1.5 + i * 1.5), i === 2 && X.fx.stop(0.08), X.snd(i === 2 ? "crit" : "punch", 0.9 + i * 0.1);
      }
      c.t > 1.1 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.14 ? 0 : c.t < 0.32 ? 1 : c.n < 3 ? 2 + (Math.floor((c.t - 0.36) / 0.1) % 2) : c.t < 1.0 ? 4 : 5),
  });

  // ── 카람빗 · 휘감아 지나기: 앞 적을 스치며 등 뒤로 · 다시 앞으로 세 번 빠져나가며 벰 (무적) ──
  const karambitWeave = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.tg = front(X, c.dir, B.reach)), (c.n = 0), (c.side = c.dir), X.snd("swing_quick", 1.3); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.pass ? c.side * B.speed : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, cx = p.cx, cy = b.y - 20, t = c.tg && !c.tg.dead ? c.tg : null, ax = t ? t.body.x : (c.ax ??= cx + c.dir * 40);
      if (!c.pass && c.n < 3 && c.t > 0.08 + c.n * 0.22) (c.pass = 1), (c.n++), (p.iframes = Math.max(p.iframes ?? 0, 0.2)), (c.cut = 0), X.snd("dash", 1.4);
      if (c.pass) {
        p.facing = c.side;
        streak(sc, cx - c.side * 20, cy + rnd(-6, 6), cx, cy + rnd(-6, 6), 0xe0dcd4, 1, 100);
        if (!c.cut && (cx - ax) * c.side > -4) {
          c.cut = 1;
          SKF.cut(sc, ax - 14, cy - 12 * c.side, ax + 14, cy + 12 * c.side, { w: 2, d: 0.2, pal: STEEL });
          t ? hit(X, t, { ...P(X, B.cut * (c.n === 3 ? 1.6 : 1), { knock: c.n === 3 ? 150 : 0, stagger: 0.6 }, c.side), status: BLEED(B.bleed) }) : X.W.hitRect(ax - 14, cy - 18, 28, 36, new Set(), P(X, B.cut, { knock: 0, stagger: 0.5 }, c.side));
          X.snd("swing_quick", 1.5 + c.n * 0.1);
        }
        if ((cx - ax) * c.side > B.over || solid(X, cx + c.side * 10, cy)) (c.pass = 0), (c.side = -c.side), (b.vx = 0);
      }
      c.n >= 3 && !c.pass && c.t > 0.95 && (c.done = !0);
    },
    end(X, c) { X.p.facing = c.side === c.dir ? c.dir : -c.dir; },
    pose: (Fm, c) => spF(Fm, c.pass ? 1 + (Math.floor(c.t / 0.05) % 2) : c.n >= 3 ? 5 : c.t < 0.08 ? 0 : 3),
  });

  // ── 바그나크 · 범 덮치기: 앞 적에게 뛰어 덮쳐 다섯 번 할퀴고, 걷어차며 뒤로 뛰어 물러남 ──
  const tigerPounce = (F, B) => ({
    dur: 1.5,
    start(X, c) { const b = X.p.body, t = front(X, c.dir, B.reach); (c.tg = t), (c.n = 0); b.onGround && ((b.vy = -260), (b.onGround = !1)); X.snd("jump"); },
    move(X, c, dt) {
      const b = X.p.body, t = c.tg && !c.tg.dead ? c.tg : null;
      if (c.ph === 2) (b.vx = -c.dir * 200), (b.vy = Math.min(400, b.vy + 1500 * dt));
      else if (!c.ph) (b.vx = t ? Math.max(-400, Math.min(400, (t.body.x - c.dir * 14 - X.p.cx) * 6)) : c.dir * 150), (b.vy = Math.min(500, b.vy + 1400 * dt));
      else (b.vx = 0), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20, t = c.tg && !c.tg.dead ? c.tg : null;
      if (!c.ph && (c.t > 0.3 || (t && Math.abs(t.body.x - cx) < 18 && b.vy > 0))) (c.ph = 1), (c.t1 = c.t);
      if (c.ph === 1 && c.n < 5 && c.t - c.t1 > c.n * 0.08) {
        const i = c.n++, x = cx + d * 14, up = i % 2 ? 1 : -1;
        for (const o of [-5, 0, 5]) SKF.cut(sc, x - 8, cy - 10 * up + o, x + 8, cy + 10 * up + o, { w: 1, d: 0.16, pal: STEEL });
        X.W.hitRect(boxF(cx, d, -4, 30), cy - 18, 34, 36, new Set(), { ...P(X, B.rake, { knock: 0, stagger: 0.35 }, d), status: BLEED(B.bleed) });
        VFX.puff(sc, "blood", "none", x, cy, 2), X.snd("swing_quick", 1.4 + i * 0.06);
      }
      if (c.ph === 1 && c.n >= 5 && c.t - c.t1 > 0.45) {
        (c.ph = 2), (c.t2 = c.t), (b.vy = -220), (b.onGround = !1);
        X.W.hitRect(boxF(cx, d, -4, 30), cy - 18, 34, 36, new Set(), P(X, B.kick, { knock: 200, stagger: 0.7 }, d));
        dust(sc, cx, b.y, 6), X.fx.shake(3), X.snd("punch", 0.9);
      }
      c.ph === 2 && c.t - c.t2 > 0.3 && b.onGround && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, !c.ph ? 0 : c.ph === 1 ? 1 + (c.n % 3) : c.t - c.t2 < 0.12 ? 4 : 5),
  });

  // ── 기마 단궁 · 구르며 쏘기: 앞으로 굴러 빠져나가고 (무적), 돌아서서 화살 넷 ──
  const rollShot = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.n = 0), (X.p.iframes = Math.max(X.p.iframes ?? 0, B.roll + 0.05)), X.snd("dash", 1.1); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < B.roll ? c.dir * B.speed : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, e = -c.dir, cy = b.y - 20;
      c.t < B.roll && dust(sc, p.cx - c.dir * 6, b.y, 1);
      if (c.t > B.roll) p.facing = e;
      if (c.t > B.roll + 0.06 && c.n < 4 && c.t > B.roll + 0.06 + c.n * 0.1) {
        const i = c.n++, t = fronts(X, e, B.range, 4)[i] ?? fronts(X, e, B.range, 1)[0], [tx, ty] = t ? cen(t) : [p.cx + e * B.range, cy];
        let ex = tx;
        for (let s = 0; s < Math.abs(tx - p.cx); s += 8) if (solid(X, p.cx + e * s, cy + ((ty - cy) * s) / Math.max(1, Math.abs(tx - p.cx)))) { ex = p.cx + e * s; break; }
        streak(sc, p.cx + e * 10, cy, ex, cy + (ty - cy) * Math.min(1, Math.abs(ex - p.cx) / Math.max(1, Math.abs(tx - p.cx))), 0xfaf4e8, 1, 120);
        t && ex === tx && (hit(X, t, P(X, B.arrow, { knock: 60, stagger: 0.4 }, e)), sparks(sc, tx, ty, 3));
        X.snd("bow", 1.2 + i * 0.06);
      }
      c.n >= 4 && c.t > B.roll + 0.6 && (c.done = !0);
    },
    end(X, c) { X.p.facing = -c.dir; },
    pose: (Fm, c) => spF(Fm, c.t < B_ROLL ? 0 : c.n < 4 ? 1 + (c.n % 3) : 5),
  });
  const B_ROLL = 0.32;

  // ── 소매 쇠뇌 · 숨은 칼날: 독침 셋 → 파고들어 숨은 칼날로 깊게 찌름 ──
  const hiddenBlade = (F, B) => ({
    dur: 1.2,
    start(X, c) { (c.n = 0), (c.tg = front(X, c.dir, B.range, 50)), X.snd("bow", 1.4); },
    move(X, c, dt) { const b = X.p.body, t = c.tg && !c.tg.dead ? c.tg : null; (b.vx = c.t > 0.4 && c.t < 0.55 ? (t ? Math.max(-500, Math.min(500, (t.body.x - c.dir * 18 - X.p.cx) * 9)) : c.dir * 300) : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cy = b.y - 20, t = c.tg && !c.tg.dead ? c.tg : null;
      if (c.n < 3 && c.t > 0.08 + c.n * 0.08) {
        c.n++;
        const [tx, ty] = t ? cen(t) : [p.cx + d * 120, cy];
        streak(sc, p.cx + d * 8, cy, tx, ty, 0x9ad070, 1, 100);
        t && hit(X, t, { ...P(X, B.dart, { knock: 0, stagger: 0.2 }, d), status: POISON(B.poison) });
        X.snd("bow", 1.6 + c.n * 0.05);
      }
      if (!c.stab && c.t > 0.56) {
        c.stab = 1;
        SKF.thrust(sc, p.cx + d * 8, cy + 3, d > 0 ? 0 : Math.PI, 36, { w: 3, d: 0.18, pal: STEEL });
        X.W.hitRect(boxF(p.cx, d, 0, 38), cy - 12, 38, 26, new Set(), P(X, B.stab, { knock: 120, stagger: 0.9 }, d));
        sparks(sc, p.cx + d * 24, cy, 6), X.fx.stop(0.07), X.fx.shake(3), X.snd("crit", 1.3);
      }
      c.t > 0.85 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : c.t < 0.4 ? 1 + (c.n % 2) : c.t < 0.56 ? 3 : c.t < 0.72 ? 4 : 5),
  });

  // ── 표창 · 표창 폭풍: 부채꼴로 여덟 — 땅에 닿으면 한 번 튐 ──
  const shurikenStorm = (F, B) => ({
    dur: 1.0,
    start(X, c) { (c.n = 0), X.snd("swing", 1.4); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, d = c.dir;
      if (c.n < 8 && c.t > 0.12 + c.n * 0.035) {
        const i = c.n++, a = -0.55 + i * 0.16;
        toss(X, { x: p.cx + d * 8, y: b.y - 24, vx: d * Math.cos(a) * B.speed, vy: Math.sin(a) * B.speed, grav: 300, spin: 30, pierce: 1, bounce: 1, r: 6, life: 0.9, stay: 0.3, prm: P(X, B.star, { knock: 30, stagger: 0.3 }, d),
          draw: (g, x, y, r) => { g.lineStyle(1, 0xe0dcd4, 1); for (let k = 0; k < 4; k++) { const q = r + (k * Math.PI) / 2; g.lineBetween(x, y, x + Math.cos(q) * 4, y + Math.sin(q) * 4); } g.fillStyle(0x3a383e, 1).fillRect(x - 1, y - 1, 2, 2); } });
        i % 2 && X.snd("swing_quick", 1.7 + i * 0.03);
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.n < 8 ? 1 + (Math.floor(c.t / 0.07) % 3) : c.t < 0.5 ? 4 : 5),
  });

  // ── 의식 단검 · 그림자 분신: 그림자 셋이 차례로 앞으로 뛰쳐나가 지나는 적을 꿰뚫음 ──
  const shadowClones = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.n = 0), X.snd("magic", 0.7); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.n < 3 && c.t > 0.18 + c.n * 0.16) {
        const i = c.n++, img = shade(X, p.sprite.x - d * 6, 0x5a3890, 0.75), hs = new Set(), y0 = b.y - 18;
        let x = p.cx, T = 0;
        X.snd("dash", 1.2 + i * 0.1), VFX.puff(sc, "star", "none", x, y0, 3);
        addItem(X, {
          tick(dt) {
            T += dt, (x += d * B.speed * dt);
            img.setPosition(img.x + d * B.speed * dt, img.y).setAlpha(0.75 * (1 - T / B.life));
            X.W.hitRect(x - 12, y0 - 20, 24, 40, hs, P(X, B.pierce, { knock: 80, stagger: 0.5 }, d));
            Math.random() < 0.5 && streak(sc, x - d * 20, y0 + rnd(-14, 10), x, y0 + rnd(-14, 10), 0xa878e0, 1, 120);
            return T < B.life && !solid(X, x + d * 10, y0);
          },
          kill() { img.destroy(); },
          shift(S) { (x -= S), (img.x -= S); },
        });
      }
      c.t > 0.9 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.18 ? 0 : c.n < 3 ? 1 + (c.n % 2) : c.t < 0.75 ? 3 : 5),
  });

  // ── 부적 단검 · 부적 꽂기: 단검 넷을 가까운 앞 적들에게 꽂고, 잠시 뒤 부적이 한꺼번에 불타 터짐 ──
  const talismanBurst = (F, B) => ({
    dur: 1.7,
    start(X, c) { (c.n = 0), (c.stuck = []), (c.ts = fronts(X, c.dir, B.range, 4)), X.snd("swing", 1.2); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.n < 4 && c.t > 0.1 + c.n * 0.07) {
        const i = c.n++, t = c.ts.length ? c.ts[i % c.ts.length] : null, x0 = p.cx + d * 8, y0 = b.y - 24, [tx, ty] = t && !t.dead ? cen(t) : [p.cx + d * (50 + i * 22), groundY(X, p.cx + d * (50 + i * 22), b.y - 6) - 4], T = 0.18;
        toss(X, { x: x0, y: y0, vx: (tx - x0) / T, vy: (ty - y0) / T, grav: 0, face: 1, r: 6, stay: B.at + 0.2, prm: P(X, B.stick, { knock: 0, stagger: 0.3 }, d),
          onHit: (tt) => c.stuck.push({ t: tt }), onGround: (x, y) => c.stuck.push({ x, y }),
          draw: (g, x, y, r, st) => { const ca = Math.cos(r), sa = Math.sin(r); g.lineStyle(2, 0xc4beb2, 1).lineBetween(x - ca * 6, y - sa * 6, x + ca * 4, y + sa * 4); g.fillStyle(st && Math.floor(c.t * 12) % 2 ? 0xff8a30 : 0xf0e6cc, 1).fillRect(x - ca * 2 - 2, y - sa * 2 - 3, 4, 6); g.fillStyle(0xc04a18, 1).fillRect(x - ca * 2 - 1, y - sa * 2 - 1, 2, 2); } });
        X.snd("swing_quick", 1.4 + i * 0.08);
      }
      if (!c.boom && c.t > B.at) {
        c.boom = 1;
        for (const s of c.stuck) {
          const x = s.t ? s.t.body.x : s.x, y = s.t ? cen(s.t)[1] : s.y;
          if (s.t && s.t.dead) continue;
          X.W.hitRadius(x, y, B.r, new Set(), { ...P(X, B.burst, { knock: 120, stagger: 0.7 }, d), status: BURN(B.burn) });
          flash(X, 0.3, (g, k) => g.fillStyle(0xff8a30, 0.7 * (1 - k)).fillCircle(x, y, B.r * (0.5 + k * 0.6)).fillStyle(0xfff0c0, 1 - k).fillCircle(x, y, B.r * 0.4 * (1 - k)));
          VFX.puff(sc, "flame", "fire", x, y, 6);
        }
        X.fx.shake(c.stuck.length ? 4 : 1), X.snd("fire", 0.8);
      }
      c.t > B.at + 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.n < 4 ? 1 + (c.n % 2) : c.t < B_TAL ? 3 : c.t < B_TAL + 0.2 ? 4 : 5),
  });
  const B_TAL = 0.95;

  // ── 사슬 비수 · 쌍사슬 회전: 사슬 비수 둘을 몸 둘레로 반대로 돌리며 걸어 나가고, 끝에 앞으로 곧게 내던짐 ──
  const twinChains = (F, B) => ({
    dur: 1.9,
    start(X, c) { (c.g = gfx(X, 20.7)), (c.hi = -1), X.snd("swing", 1.1); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < B.time ? c.dir * B.walk : b.vx * 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      c.g.clear();
      const knife = (x, y, a) => { const ca = Math.cos(a), sa = Math.sin(a); c.g.lineStyle(3, 0x3a383e, 1).lineBetween(x - ca * 5, y - sa * 5, x + ca * 5, y + sa * 5), c.g.lineStyle(1, 0xfaf4e8, 1).lineBetween(x - ca * 4, y - sa * 4, x + ca * 6, y + sa * 6); };
      if (c.t < B.time) {
        const q = c.t * 15;
        for (const s of [1, -1]) {
          const a = s * q, x = cx + Math.cos(a) * B.r, y = cy + Math.sin(a) * B.r * 0.55;
          ropeLine(c.g, cx, cy, x, y, 1, "chain", X.W), knife(x, y, a + s * Math.PI / 2);
          c.g.lineStyle(1, 0x9e998e, 1).lineBetween(cx, cy, x, y);
        }
        const i = Math.floor(c.t / 0.1);
        i !== c.hi && ((c.hi = i), X.W.hitRadius(cx, cy, B.r + 6, new Set(), P(X, B.spin, { knock: 30, stagger: 0.3, arc: "spin" }, d)), i % 2 && X.snd("swing_quick", 1.5 + (i % 4) * 0.05));
      } else {
        if (!c.out) (c.out = 1), (c.t2 = c.t), (c.hs = new Set()), X.snd("swingHeavy", 1.2);
        const k = Math.min(1, (c.t - c.t2) / 0.14), back = c.t - c.t2 > 0.3 ? Math.min(1, (c.t - c.t2 - 0.3) / 0.16) : 0, L = B.reach * k * (1 - back);
        for (const s of [-5, 5]) { const x = cx + d * L, y = cy + s; c.g.lineStyle(1, 0x9e998e, 1).lineBetween(cx, cy, x, y), knife(x, y, d > 0 ? 0 : Math.PI); }
        X.W.hitRect(boxF(cx, d, 0, L), cy - 10, Math.max(1, L), 20, c.hs, P(X, B.throw, { knock: 160, stagger: 0.6 }, d));
        back >= 1 && (c.done = !0);
      }
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < B_TC ? 1 + (Math.floor(c.t / 0.07) % 3) : c.t < B_TC + 0.3 ? 4 : 5),
  });
  const B_TC = 1.1;

  // ── 불씨 쿠나이 · 불꽃 질주: 위아래로 꺾으며 세 번 내달려 베고, 지나간 땅에 1초 불길 ──
  const emberDash = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.leg = -1), (c.hs = new Set()), (X.p.iframes = Math.max(X.p.iframes ?? 0, 0.1)), X.snd("dash", 1.2); },
    move(X, c, dt) {
      const b = X.p.body, i = Math.floor(c.t / B.leg);
      if (i < 3) (b.vx = c.dir * B.speed), (b.vy = i === 1 ? -120 : i === 2 ? 160 : 0);
      else (b.vx *= 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 18, i = Math.floor(c.t / B.leg);
      if (i < 3) {
        i !== c.leg && ((c.leg = i), (c.hs = new Set()), X.snd("swing_quick", 1.3 + i * 0.1));
        X.W.hitRect(cx - 14, cy - 16, 28, 32, c.hs, { ...P(X, B.cut, { knock: 40, stagger: 0.4 }, d), status: BURN(B.burn) });
        streak(sc, cx - d * 22, cy + rnd(-6, 6), cx, cy + rnd(-6, 6), 0xff8a30, 2, 120), VFX.puff(sc, "flame", "fire", cx - d * 6, cy, 1);
        const gx = cx, gy = groundY(X, gx, b.y - 4);
        if (Math.abs(gy - b.y) < 30 && (c.lastFire ?? -99) < c.t - 0.05) {
          c.lastFire = c.t;
          let T = 0, next = 0, x = gx;
          const g = gfx(X, 20.3, 1);
          addItem(X, { tick(dt) { T += dt, g.clear(); const a = T < 0.2 ? T / 0.2 : 1 - Math.max(0, T - 0.8) / 0.2; g.fillStyle(0xff8a30, 0.6 * a).fillTriangle(x - 6, gy, x + 6, gy, x + rnd(-2, 2), gy - 10 - rnd(0, 6)).fillStyle(0xfff0c0, 0.8 * a).fillTriangle(x - 2, gy, x + 2, gy, x, gy - 6); if (T > next) (next += 0.25), X.W.hitRect(x - 8, gy - 12, 16, 14, new Set(), { ...P(X, B.fire, { knock: 0, stagger: 0.1 }, d), status: BURN(B.burn) }); return T < 1; }, kill() { g.destroy(); }, shift(S) { x -= S; } });
        }
      }
      c.t > B.leg * 3 + 0.25 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.3 ? 1 + (Math.floor(c.t / 0.05) % 2) * 2 : c.t < 0.42 ? 4 : 5),
  });

  // ── 바람 비수 · 질풍 연격: 둘레 적 다섯까지 차례로 날아가 하나씩 베고 (무적), 처음 자리로 돌아옴 ──
  const galeChain = (F, B) => ({
    dur: 2.0,
    start(X, c) {
      const p = X.p;
      (c.home = [p.cx, p.body.y]), (c.ts = alive(X).filter((t) => Math.hypot(t.body.x - p.cx, t.body.y - p.body.y) < B.r).sort((a, z) => Math.abs(a.body.x - p.cx) - Math.abs(z.body.x - p.cx)).slice(0, 5)), (c.k = 0), (c.tk = 0);
      X.snd("dash", 1.4);
    },
    move(X, c) { X.p.body.vx = 0, (X.p.body.vy = 0); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc;
      p.iframes = Math.max(p.iframes ?? 0, 0.1);
      if (c.k < c.ts.length && c.t > c.tk) {
        const t = c.ts[c.k++];
        if (t.dead) return;
        const from = [p.cx, b.y - 18], side = Math.random() < 0.5 ? 1 : -1, tx = t.body.x + side * 16, ty = t.body.y;
        streak(sc, from[0], from[1], tx, ty - 18, 0xc8f4e4, 2, 180);
        (b.x = tx), (b.y = ty), (p.facing = -side), (c.tk = c.t + B.every);
        const [ex, ey] = cen(t);
        SKF.cut(sc, ex - 14, ey - 12, ex + 14, ey + 12, { w: 2, d: 0.18, pal: PAL.wind });
        hit(X, t, P(X, B.cut, { knock: 60, stagger: 0.6 }, -side)), VFX.puff(sc, "leaf", "wind", ex, ey, 3), X.snd("swing_quick", 1.4 + c.k * 0.06);
      }
      if (c.k >= c.ts.length && c.t > c.tk && !c.back) {
        c.back = 1;
        streak(sc, p.cx, b.y - 18, c.home[0], c.home[1] - 18, 0xc8f4e4, 2, 200);
        if (!solid(X, c.home[0], c.home[1] - 10)) (b.x = c.home[0]), (b.y = c.home[1]);
        (p.facing = c.dir), (c.tb = c.t), X.snd("dash", 1.6);
        c.ts.length || SKF.cut(sc, p.cx + c.dir * 10, b.y - 30, p.cx + c.dir * 40, b.y - 8, { w: 2, d: 0.2, pal: PAL.wind });
      }
      c.back && c.t - c.tb > 0.2 && (c.done = !0);
    },
    end(X, c) { X.p.facing = c.dir; },
    pose: (Fm, c) => spF(Fm, c.back ? 5 : 1 + (c.k % 3)),
  });

  return { drillSpin, riposte, javelinRain, tomahawkRain, chiselDrive, karambitWeave, tigerPounce, rollShot, hiddenBlade, shurikenStorm, shadowClones, talismanBurst, twinChains, emberDash, galeChain };
}
