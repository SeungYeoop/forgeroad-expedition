// 무기+무기 융합 형태 특수 6판 (12/13 밤, docs/plan/ww-remake-1213b.md): 레이피어 줄 — 플레쉬 · 창 돌격 · 끌어 베기 · 갑옷 쪼개기 · 발 걸기 · 천 번 찌르기 · 저격 …
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as FXL from "./fxline.js";
import * as SKF from "./skillfx.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const STEEL = [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e];
const PAL = { fire: [0xfff0c0, 0xffd890, 0xff8a30, 0xc04a18, 0x5a1a08], wind: [0xf0fff8, 0xc8f4e4, 0x5ac0a0, 0x2a7a68, 0x123a30], arcane: [0xfff4ff, 0xe0c8ff, 0xa878e0, 0x5a3890, 0x2a1848] };
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });
const BLEED = (p = 0.2, d = 4) => ({ type: "bleed", chance: 1, dur: d, power: p });

export function formSpecials6(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, VFX, streak, glint, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const front = (X, d, reach, up = 60) => { const p = X.p, b = p.body; let best = null, bd = reach; for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > -6 && dx < bd && t.body.y > b.y - up && t.body.y - t.body.h < b.y + 6 && ((bd = dx), (best = t)); } return best; };
  const inBox = (X, x, y, w, h) => alive(X).filter((t) => t.body.x + 6 > x && t.body.x - 6 < x + w && t.body.y > y && t.body.y - t.body.h < y + h);
  const boxF = (cx, d, near, far) => (d > 0 ? cx + near : cx - far);
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.6, add = 0) => { const g = FXL.g(X.sc).setDepth(depth); add && g.setBlendMode(1); return g; };
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };
  const wallAt = (X, x0, y, d, reach) => { for (let s = 8; s < reach; s += 6) if (solid(X, x0 + d * s, y)) return s - 4; return reach; };
  // 선분 위 적 (선 굵기 w)
  const onSeg = (X, x0, y0, x1, y1, w) => alive(X).filter((t) => { const [tx, ty] = cen(t), dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((tx - x0) * dx + (ty - y0) * dy) / L2)); return Math.hypot(tx - x0 - dx * u, ty - y0 - dy * u) < w + t.body.h / 2; });

  // ── 스몰소드 · 플레쉬: 화살처럼 멀리 뛰어들어 지나는 적을 꿰뚫고 (첫 적 치명타) 너머에 내려섬 ──
  const fleche = (F, B) => ({
    dur: 1.1,
    start(X, c) { (c.hs = new Set()), (c.first = !0), X.snd("swing_quick", 1.2); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t > 0.12 && c.t < 0.12 + B.time ? c.dir * B.speed : b.vx * 0.6), (b.vy = c.t > 0.12 && c.t < 0.12 + B.time ? 0 : Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      c.t < 0.12 && Math.random() < 0.6 && glint(sc, cx + d * 30, cy, 1);
      if (c.t > 0.12 && c.t < 0.12 + B.time) {
        p.iframes = Math.max(p.iframes ?? 0, 0.06);
        for (const t of inBox(X, boxF(cx, d, -6, 40), cy - 12, 46, 24)) if (!c.hs.has(t)) { c.hs.add(t); hit(X, t, { ...P(X, B.pierce * (c.first ? 1.5 : 1), { knock: 60, stagger: 0.6 }, d), ...(c.first ? { critBonus: 1 } : {}) }), sparks(sc, t.body.x, cy, c.first ? 8 : 4), c.first && (X.fx.stop(0.06), X.snd("crit", 1.3)), (c.first = !1); }
        streak(sc, cx - d * 40, cy + rnd(-3, 3), cx + d * 10, cy + rnd(-3, 3), 0xfaf4e8, 1, 140);
        solid(X, cx + d * 12, cy) && (c.t = 0.12 + B.time);
      }
      if (!c.trail && c.t >= 0.12 + B.time) { c.trail = 1; SKF.thrust(sc, cx, cy, d > 0 ? 0 : Math.PI, 40, { w: 2, d: 0.2, pal: STEEL }), SKF.speed(sc, p, d); }
      c.t > 0.12 + B.time + 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.38 ? 1 + (Math.floor(c.t / 0.06) % 2) : c.t < 0.5 ? 3 : 5),
  });

  // ── 기사 창 · 창 돌격: 0.7초 내달려 창끝에 닿는 적을 연달아 찌르며 밀고, 끝에 크게 들이받음 ──
  const lanceCharge = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.ph = 0), (c.next = 0), X.snd("swing", 0.7); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.ph === 1 ? c.dir * B.speed : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      if (c.ph === 0 && c.t > 0.15) (c.ph = 1), (c.t1 = c.t), X.snd("dash", 0.8);
      if (c.ph === 1) {
        const box = [boxF(cx, d, 8, 60), cy - 10, 52, 22];
        if (c.t > c.next) { c.next = c.t + 0.1; X.W.hitRect(...box, new Set(), P(X, B.poke, { knock: 0, stagger: 0.4 }, d)); }
        for (const t of inBox(X, ...box)) !t.dead && ((t.body.x = cx + d * 50), (t.body.vx = b.vx));
        Math.random() < 0.8 && dust(sc, cx - d * 8, b.y, 1), streak(sc, cx - d * 28, cy + rnd(-8, 6), cx, cy + rnd(-8, 6), 0xd8d0c0, 1, 100);
        (c.t - c.t1 > B.time || solid(X, cx + d * 30, cy)) && ((c.ph = 2), (c.t2 = c.t));
      }
      if (c.ph === 2 && !c.ram) {
        c.ram = 1;
        X.W.hitRect(boxF(cx, d, 0, 64), cy - 16, 64, 32, new Set(), P(X, B.ram, { knock: 340, stagger: 1, arc: "heavy" }, d));
        SKF.thrust(sc, cx + d * 10, cy, d > 0 ? 0 : Math.PI, 60, { w: 4, d: 0.22, pal: STEEL }), sparks(sc, cx + d * 50, cy, 10), X.fx.shake(6), X.fx.stop(0.09), X.snd("crit", 0.7);
      }
      c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 + (Math.floor(c.t / 0.08) % 2) : c.t - c.t2 < 0.15 ? 3 : 5),
  });

  // ── 바르디슈 · 끌어 베기: 날을 낮게 멀리 걸어 적들을 끌어당기며 베고 (출혈), 다가온 적을 쳐올림 ──
  const bardicheDrag = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.ts = []), X.snd("swing", 0.8); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (!c.hook && c.t > 0.18) {
        c.hook = 1;
        const x0 = boxF(cx, d, 20, B.reach);
        c.ts = inBox(X, x0, b.y - 40, B.reach - 20, 42).map((t) => ({ t, x0: t.body.x }));
        for (const o of c.ts) hit(X, o.t, { ...P(X, B.drag, { knock: 0, stagger: 0.8 }, d), status: BLEED(B.bleed) });
        SKF.slash(sc, cx + d * B.reach * 0.6, b.y - 8, B.reach * 0.5, d > 0 ? 0 : Math.PI, d > 0 ? Math.PI * 0.9 : Math.PI * 0.1, { w: 3, ry: 8, d: 0.3, pal: STEEL });
        X.snd("swingHeavy", 0.9);
      }
      if (c.hook && c.t < 0.5) for (const o of c.ts) { if (o.t.dead) continue; const k = Math.min(1, (c.t - 0.18) / 0.3), dest = cx + d * 34; isLight(X, o.t) && ((o.t.body.x = o.x0 + (dest - o.x0) * k), (o.t.body.vx = 0)); Math.random() < 0.3 && dust(sc, o.t.body.x, o.t.body.y, 1); }
      if (!c.up && c.t > 0.56) {
        c.up = 1;
        const cy = b.y - 22;
        SKF.slash(sc, cx + d * 8, cy, 46, d > 0 ? 1.3 : Math.PI - 1.3, d > 0 ? -1.6 : Math.PI + 1.6, { w: 4, ry: 46, d: 0.25, pal: STEEL });
        X.W.hitRect(boxF(cx, d, -6, 60), cy - 40, 66, 62, new Set(), P(X, B.rise, { knock: 100, stagger: 0.8 }, d));
        for (const t of inBox(X, boxF(cx, d, -6, 60), cy - 40, 66, 62)) isLight(X, t) && (t.body.vy = -400);
        X.fx.shake(4), X.snd("crit", 1);
      }
      c.t > 0.95 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.18 ? 0 : c.t < 0.35 ? 1 : c.t < 0.56 ? 2 : c.t < 0.7 ? 3 : c.t < 0.85 ? 4 : 5),
  });

  // ── 워픽 · 갑옷 쪼개기: 앞 적을 부리로 세 번 — 점점 깊이 (셋째 꿰뚫어 기절) ──
  const armorPick = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.n = 0), (c.tg = front(X, c.dir, B.reach)), X.snd("swing", 1); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, t = c.tg && !c.tg.dead ? c.tg : null;
      if (c.n < 3 && c.t > 0.18 + c.n * 0.22) {
        const i = c.n++, [tx, ty] = t ? cen(t) : [cx + d * 30, cy];
        SKF.cut(sc, tx + d * 4, ty - 20, tx - d * 2, ty + 2, { w: 2 + i, d: 0.2, pal: STEEL });
        t ? hit(X, t, P(X, B.pick * (1 + i * 0.6), { knock: i === 2 ? 150 : 0, stagger: 0.7, arc: i === 2 ? "heavy" : void 0 }, d)) : X.W.hitRect(boxF(cx, d, 0, 40), cy - 20, 40, 40, new Set(), P(X, B.pick, {}, d));
        i === 2 && t && stun(t, B.stun);
        sparks(sc, tx, ty - 6, 3 + i * 3), X.fx.shake(1 + i * 1.5), i === 2 && X.fx.stop(0.08);
        for (let k = 0; k < i + 1; k++) flash(X, 0.25, (g, q) => g.lineStyle(1, 0xfaf4e8, 1 - q).lineBetween(tx, ty, tx + rnd(-10, 10) * (1 + q), ty + rnd(-10, 10) * (1 + q)), 20.8, 0);
        X.snd(i === 2 ? "crit" : "punch", 0.8 + i * 0.15);
      }
      c.t > 1.0 && (c.done = !0);
    },
    pose: (Fm, c) => { const k = (c.t - 0.06) % 0.22; return spF(Fm, c.t < 0.06 ? 0 : c.n >= 3 && c.t > 0.8 ? 5 : k < 0.1 ? 1 : k < 0.16 ? 3 : 4); },
  });

  // ── 구겸창 · 발 걸기: 갈고리로 발목을 걸어 당겨 넘어뜨리고 (가벼운 적) 위에서 내리찍음 ──
  const legHook = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.tg = front(X, c.dir, B.reach)), X.snd("swing", 1); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, t = c.tg && !c.tg.dead ? c.tg : null;
      if (!c.hook && c.t > 0.2) {
        c.hook = 1;
        const tx = t ? t.body.x : cx + d * B.reach * 0.7, gy = t ? t.body.y : b.y;
        SKF.slash(sc, tx - d * 6, gy - 4, 14, d > 0 ? 0.2 : Math.PI - 0.2, d > 0 ? Math.PI - 0.2 : 0.2, { w: 2, ry: 6, d: 0.2, pal: STEEL });
        if (t) {
          hit(X, t, P(X, B.hook, { knock: 0, stagger: 1 }, d));
          if (isLight(X, t)) (c.trip = 1), (c.x0 = t.body.x), stun(t, B.down), dust(sc, t.body.x, gy, 8), X.snd("thud", 1);
          else stun(t, 0.4);
        }
        X.snd("swingHeavy", 1.1);
      }
      if (c.trip && t && c.t < 0.45) { const k = (c.t - 0.2) / 0.25; (t.body.x = c.x0 + (cx + d * 40 - c.x0) * Math.min(1, k)), (t.body.vx = 0); }
      if (!c.stab && c.t > 0.6) {
        c.stab = 1;
        const tx = t ? t.body.x : cx + d * 40, gy = groundY(X, tx, b.y - 6);
        SKF.thrust(sc, tx - d * 6, gy - 40, Math.PI / 2, 40, { w: 3, d: 0.2, pal: STEEL });
        X.W.hitRect(tx - 16, gy - 30, 32, 32, new Set(), P(X, B.stab * (c.trip ? 1.5 : 1), { knock: 40, stagger: 0.8 }, d));
        sparks(sc, tx, gy - 6, 6), crackFx(sc, tx, gy, 12, d), X.fx.shake(3), X.snd("crit", 1.1);
      }
      c.t > 0.95 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.45 ? 1 : c.t < 0.6 ? 2 : c.t < 0.75 ? 3 : c.t < 0.85 ? 4 : 5),
  });

  // ── 푸시 대거 · 천 번 찌르기: 한 걸음씩 나아가며 1초 동안 열두 번 ──
  const thousandJabs = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.n = 0), X.snd("swing_quick", 1.3); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < B.time ? c.dir * B.walk : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      if (c.n < B.n && c.t > 0.05 + (c.n * B.time) / B.n) {
        const i = c.n++, last = i === B.n - 1, yo = rnd(-8, 6);
        SKF.thrust(sc, cx + d * 8, cy + yo, d > 0 ? rnd(-0.12, 0.12) : Math.PI + rnd(-0.12, 0.12), last ? 40 : 26, { w: last ? 3 : 2, d: 0.08, pal: STEEL });
        X.W.hitRect(boxF(cx, d, 0, 36), cy - 16, 36, 30, new Set(), P(X, B.jab * (last ? 4 : 1), { knock: last ? 200 : 0, stagger: last ? 0.8 : 0.2 }, d));
        X.snd("punch", 1.2 + (i % 4) * 0.08), last && (X.fx.shake(4), X.fx.stop(0.07), sparks(sc, cx + d * 30, cy, 8));
      }
      c.t > B.time + 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.05 ? 0 : c.t < B_JAB ? 1 + (Math.floor(c.t / 0.04) % 3) : c.t < B_JAB + 0.15 ? 4 : 5),
  });
  const B_JAB = 1.0;

  // ── 저격 장궁 · 저격: 0.6초 조준선 → 눈에 안 보이게 빠른 화살 (치명타 · 꿰뚫음) ──
  const snipe = (F, B) => ({
    dur: 1.2,
    start(X, c) {
      const p = X.p;
      c.tg = alive(X).filter((t) => (t.body.x - p.cx) * c.dir > 0 && Math.abs(t.body.y - p.body.y) < 90).sort((a, z) => Math.abs(z.body.x - p.cx) - Math.abs(a.body.x - p.cx))[0] ?? null;
      (c.g = gfx(X, 20.9, 1)), X.snd("bow", 0.6);
    },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, sx = p.cx + d * 10, sy = b.y - 22, t = c.tg && !c.tg.dead ? c.tg : null;
      const [tx, ty] = t ? cen(t) : [sx + d * B.range, sy];
      const L = Math.hypot(tx - sx, ty - sy) || 1, ux = (tx - sx) / L, uy = (ty - sy) / L;
      let ex = sx + ux * B.range, ey = sy + uy * B.range;
      for (let s = 10; s < B.range; s += 6) if (solid(X, sx + ux * s, sy + uy * s)) { (ex = sx + ux * s), (ey = sy + uy * s); break; }
      c.g.clear();
      if (c.t < B.aim) {
        const k = c.t / B.aim;
        c.g.lineStyle(1, 0xff4040, 0.3 + k * 0.5).lineBetween(sx, sy, ex, ey);
        t && c.g.lineStyle(1, 0xff4040, 0.9).strokeCircle(tx, ty, 10 - k * 6);
      } else if (!c.shot) {
        c.shot = 1;
        for (const e of onSeg(X, sx, sy, ex, ey, 6)) hit(X, e, { ...P(X, B.arrow, { knock: 180, stagger: 0.9 }, d), critBonus: 1 }), sparks(sc, cen(e)[0], cen(e)[1], 8);
        flash(X, 0.3, (g, k) => g.lineStyle(3 * (1 - k) + 1, 0xffffff, 1 - k).lineBetween(sx, sy, ex, ey));
        sparks(sc, ex, ey, 6), X.fx.shake(4), X.fx.stop(0.08), X.snd("crit", 0.8), (b.vx = -d * 140);
      }
      c.shot && c.t > B.aim + 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < B_AIM ? 2 : c.t < B_AIM + 0.1 ? 3 : c.t < B_AIM + 0.2 ? 4 : 5),
  });
  const B_AIM = 0.6;

  // ── 제갈노 · 연노 난사: 1초 동안 볼트 열 발을 위아래로 흩뿌림 ──
  const repeaterBurst = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.n = 0), X.snd("bow", 1); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, sx = p.cx + d * 12, sy = b.y - 20;
      if (c.n < B.n && c.t > 0.08 + (c.n * B.time) / B.n) {
        const i = c.n++, a = (d > 0 ? 0 : Math.PI) + Math.sin(i * 1.7) * 0.22 * d, ex = sx + Math.cos(a) * B.range, ey = sy + Math.sin(a) * B.range;
        let hx = ex, hy = ey;
        for (let s = 10; s < B.range; s += 6) if (solid(X, sx + Math.cos(a) * s, sy + Math.sin(a) * s)) { (hx = sx + Math.cos(a) * s), (hy = sy + Math.sin(a) * s); break; }
        const e = onSeg(X, sx, sy, hx, hy, 4).sort((q, z) => Math.abs(q.body.x - sx) - Math.abs(z.body.x - sx))[0];
        if (e) { const [ex2, ey2] = cen(e); (hx = ex2), (hy = ey2), hit(X, e, P(X, B.bolt, { knock: 40, stagger: 0.3 }, d)), sparks(sc, hx, hy, 2); }
        streak(sc, sx, sy, hx, hy, 0xe0dcd4, 1, 90), X.snd("bow", 1.3 + (i % 3) * 0.08), (b.vx -= d * 12);
      }
      c.t > 0.08 + B.time + 0.25 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : c.t < B_REP + 0.08 ? 1 + (Math.floor(c.t / 0.05) % 3) : c.t < B_REP + 0.2 ? 4 : 5),
  });
  const B_REP = 1.0;

  // ── 나선 송곳 · 드릴 관통: 박고 0.6초 돌려 여덟 번 갈며 밀어붙이고, 꿰뚫어 터뜨림 ──
  const drillPierce = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.n = 0), (c.g = gfx(X, 20.8)), X.snd("swing_quick", 1.1); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t > 0.12 && c.t < 0.12 + B.time ? c.dir * B.push : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 21, tip = cx + d * 36;
      c.g.clear();
      if (c.t > 0.12 && c.t < 0.12 + B.time) {
        for (let k = 0; k < 4; k++) { const ph = c.t * 40 + k * 1.6, r = 2 + k * 1.2; c.g.lineStyle(1, 0xfaf4e8, 0.8).strokeEllipse(tip - d * k * 6, cy, 3, r * 2 * Math.abs(Math.sin(ph))); }
        if (c.n < B.n && c.t > 0.12 + (c.n * B.time) / B.n) {
          c.n++;
          X.W.hitRect(boxF(cx, d, 10, 46), cy - 10, 36, 20, new Set(), P(X, B.grind, { knock: 0, stagger: 0.3 }, d));
          for (const t of inBox(X, boxF(cx, d, 10, 46), cy - 10, 36, 20)) !t.dead && ((t.body.x = tip + d * 6), (t.body.vx = d * B.push)), sparks(sc, tip, cy + rnd(-4, 4), 2);
          X.snd("swing_quick", 1.7 + (c.n % 2) * 0.1);
        }
      }
      if (!c.end && c.t > 0.12 + B.time) {
        c.end = 1;
        X.W.hitRect(boxF(cx, d, 0, 80), cy - 12, 80, 24, new Set(), P(X, B.burst, { knock: 260, stagger: 0.9, arc: "heavy" }, d));
        SKF.thrust(sc, cx + d * 10, cy, d > 0 ? 0 : Math.PI, 80, { w: 4, d: 0.22, pal: STEEL }), sparks(sc, tip + d * 10, cy, 10), X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 1);
      }
      c.t > 0.12 + B.time + 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < B_DR + 0.12 ? 1 + (Math.floor(c.t / 0.05) % 2) : c.t < B_DR + 0.25 ? 3 : 5),
  });
  const B_DR = 0.6;

  // ── 별자리 세검 · 별자리 찌르기: 앞 허공 다섯 곳에 별을 새기고, 별끼리 빛줄기로 이어 벰 ──
  const constellation = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.stars = []), (c.g = gfx(X, 20.8, 1)), X.snd("magic", 1); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 26;
      if (c.stars.length < 5 && c.t > 0.08 + c.stars.length * 0.07) {
        const i = c.stars.length, x = cx + d * (24 + i * 18 + rnd(-4, 4)), y = cy + [0, -22, 10, -14, 4][i];
        c.stars.push([x, y]), SKF.thrust(sc, cx + d * 8, cy, Math.atan2(y - cy, x - cx - d * 8), Math.hypot(x - cx, y - cy), { w: 1, d: 0.1, pal: PAL.arcane });
        X.W.hitRadius(x, y, 10, new Set(), P(X, B.star, { knock: 0, stagger: 0.3 }, d)), X.snd("swing_quick", 1.6 + i * 0.08);
      }
      c.g.clear();
      for (const [x, y] of c.stars) { const s = 3 + Math.sin(c.t * 20) * 1; c.g.fillStyle(0xf6eaff, 1).fillRect(x - 1, y - s, 2, s * 2).fillRect(x - s, y - 1, s * 2, 2); }
      if (c.stars.length === 5 && c.t > 0.55) {
        const k = Math.min(1, (c.t - 0.55) / 0.2);
        for (let i = 0; i < 4; i++) { const [x0, y0] = c.stars[i], [x1, y1] = c.stars[i + 1]; c.g.lineStyle(3, 0xa878e0, 0.5).lineBetween(x0, y0, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k).lineStyle(1, 0xffffff, 1).lineBetween(x0, y0, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); }
        if (k >= 1 && !c.cut) {
          c.cut = 1;
          const got = new Set();
          for (let i = 0; i < 4; i++) for (const t of onSeg(X, ...c.stars[i], ...c.stars[i + 1], 5)) got.add(t);
          for (const t of got) hit(X, t, P(X, B.line, { knock: 80, stagger: 0.7 }, d)), VFX.puff(sc, "star", "none", ...cen(t), 4);
          X.fx.shake(3), X.snd("crit", 1.4);
        }
      }
      c.t > 1.0 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : c.t < 0.45 ? 1 + (Math.floor(c.t / 0.07) % 2) : c.t < 0.75 ? 3 : c.t < 0.9 ? 4 : 5),
  });

  // ── 깃펜 세검 · 서명: 앞 허공에 필기체 서명을 휘갈기고, 잠시 뒤 선을 따라 터짐 ──
  const signature = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.pts = []), (c.g = gfx(X, 20.8, 1)), X.snd("swing", 1.3); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 26;
      if (c.t < B.write) {
        const u = c.t / B.write, x = cx + d * (20 + u * B.len), y = cy + Math.sin(u * 14) * 12 + Math.sin(u * 5) * 6;
        c.pts.push({ x, y });
      }
      c.g.clear();
      if (c.pts.length > 1) { const a = c.boom ? Math.max(0, 1 - (c.t - c.tb) / 0.3) : 1; c.g.lineStyle(3, 0x2a1848, 0.7 * a).strokePoints(c.pts).lineStyle(1, 0xe0c8ff, a).strokePoints(c.pts); }
      if (!c.boom && c.t > B.at) {
        c.boom = 1, (c.tb = c.t);
        const got = new Set();
        for (let i = 0; i < c.pts.length - 1; i += 2) for (const t of onSeg(X, c.pts[i].x, c.pts[i].y, c.pts[i + 1].x, c.pts[i + 1].y, 6)) got.add(t);
        for (const t of got) hit(X, t, P(X, B.burst, { knock: 120, stagger: 0.8 }, d));
        for (let i = 0; i < c.pts.length; i += 4) VFX.puff(sc, "star", "none", c.pts[i].x, c.pts[i].y, 1);
        X.fx.shake(4), X.snd("crit", 1.1);
      }
      c.boom && c.t - c.tb > 0.35 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.5 ? 1 + (Math.floor(c.t / 0.08) % 3) : c.t < 0.8 ? 4 : 5),
  });

  // ── 승표 · 승표 꿰기: 표를 곧게 던져 줄지은 적을 꿰고, 꿴 채로 몸 둘레 두 바퀴 휘돌린 뒤 거둠 ──
  const dartWhirl = (F, B) => ({
    dur: 2.0,
    start(X, c) { (c.ph = 0), (c.cf = { a: 0, len: 12, lag: 0.002, slack: 0 }), (c.hs = new Set()), (c.got = []), X.snd("swing", 1); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      if (c.ph === 0) {
        const k = Math.min(1, c.t / 0.18);
        (c.cf.a = d > 0 ? 0 : Math.PI), (c.cf.len = 12 + (B.reach - 12) * k);
        const ex = cx + d * c.cf.len;
        for (const t of inBox(X, Math.min(cx, ex), cy - 10, Math.abs(ex - cx), 20)) if (!c.hs.has(t)) c.hs.add(t), hit(X, t, P(X, B.pierce, { knock: 0, stagger: 0.8 }, d)), isLight(X, t) && c.got.push(t);
        k >= 1 && ((c.ph = 1), (c.t1 = c.t), (c.turn = -1), X.snd("swingHeavy", 1));
      }
      if (c.ph === 1) {
        const u = (c.t - c.t1) / 0.36, i = Math.floor(u), a = (d > 0 ? 0 : Math.PI) - d * u * TAU, R = B.r;
        (c.cf.a = a), (c.cf.len = R);
        c.got.forEach((t, k) => !t.dead && ((t.body.x = cx + Math.cos(a) * (R - k * 8)), (t.body.y = Math.min(groundY(X, t.body.x, b.y - 20), cy + 10 + Math.sin(a) * R * 0.6 + t.body.h / 2)), (t.body.vx = 0), (t.body.vy = 0)));
        if (i !== c.turn && i < 2) { c.turn = i; X.W.hitRadius(cx, cy, R + 8, new Set(), P(X, B.whirl, { knock: 90, stagger: 0.5, arc: "spin" }, d)); SKF.slash(sc, cx, cy, R, 0, TAU, { w: 2, ry: R * 0.6, d: 0.3, pal: STEEL, sweep: 0.9 }); X.snd("swing", 1.1 + i * 0.15); }
        if (u >= 2) { (c.ph = 2), (c.t2 = c.t); for (const t of c.got) !t.dead && ((t.body.vx = d * 260), (t.body.vy = -200)); X.snd("swing_quick", 1.4); }
      }
      if (c.ph === 2) { const k = Math.min(1, (c.t - c.t2) / 0.2); (c.cf.len = B.r * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.08 ? 0 : 1) : c.ph === 1 ? 2 + (Math.floor(c.t / 0.08) % 3) : 5),
  });

  // ── 불새 세검 · 불새 찌르기: 멀리 뛰어들며 찌르고, 지나온 길의 불새 날개 불길이 잠시 뒤 터짐 ──
  const phoenixLunge = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.hs = new Set()), (c.x0 = X.p.cx), X.snd("swing_quick", 1); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t > 0.1 && c.t < 0.1 + B.time ? c.dir * B.speed : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (c.t > 0.1 && c.t < 0.1 + B.time) {
        p.iframes = Math.max(p.iframes ?? 0, 0.06);
        X.W.hitRect(boxF(cx, d, -6, 40), cy - 12, 46, 24, c.hs, { ...P(X, B.lunge, { knock: 80, stagger: 0.6 }, d), status: BURN(B.burn) });
        VFX.puff(sc, "flame", "fire", cx - d * 8, cy, 1), streak(sc, cx - d * 30, cy, cx, cy, 0xff8a30, 2, 140);
        solid(X, cx + d * 12, cy) && (c.t = 0.1 + B.time);
      }
      if (!c.wing && c.t >= 0.1 + B.time) {
        c.wing = 1;
        const x0 = c.x0, x1 = cx, y = cy;
        flash(X, B.delay + 0.3, (g, k) => {
          const a = k < 0.7 ? 0.5 + k * 0.5 : 1 - (k - 0.7) / 0.3, s = Math.min(1, k * 3);
          for (const sgn of [-1, 1]) { g.lineStyle(3, 0xff8a30, 0.7 * a).beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12, x = x0 + (x1 - x0) * u, yy = y + sgn * Math.sin(u * Math.PI) * 26 * s * (1 - u * 0.3); i ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.strokePath(); }
          g.lineStyle(2, 0xfff0c0, a).lineBetween(x0, y, x1, y);
        });
        X.sc.time.delayedCall(B.delay * 1000, () => {
          X.W.hitRect(Math.min(x0, x1) - 10, y - 30, Math.abs(x1 - x0) + 20, 60, new Set(), { ...P(X, B.burst, { knock: 120, stagger: 0.7 }, d), status: BURN(B.burn) });
          for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x += 14) VFX.puff(sc, "flame", "fire", x, y + rnd(-14, 14), 2);
          X.fx.shake(4), X.snd("fire", 0.8);
        });
      }
      c.t > 0.1 + B.time + B.delay + 0.1 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.4 ? 1 + (Math.floor(c.t / 0.06) % 2) : c.t < 0.6 ? 3 : 5),
  });

  // ── 바람 세검 · 바람 구멍: 바람 굴을 뚫어 둘레 적을 굴 한가운데 줄로 빨아들이고, 돌풍이 꿰뚫음 ──
  const windTunnel = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.g = gfx(X, 20.5, 1)), X.snd("swing", 1.4); },
    move: lock(0.5),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, L = (c.L ??= wallAt(X, cx, cy, d, B.len)), x1 = cx + d * L;
      c.g.clear();
      if (c.t > 0.1 && c.t < 0.1 + B.pull) {
        const k = (c.t - 0.1) / B.pull;
        for (let i = 0; i < 6; i++) { const u = (i / 6 + c.t * 2) % 1, x = cx + d * (14 + u * (L - 14)); c.g.lineStyle(1, 0xc8f4e4, 0.6).strokeEllipse(x, cy, 6, 30 * (1 - k * 0.5)); }
        for (const t of alive(X)) { const [tx, ty] = cen(t); if ((tx - cx) * d > 0 && (tx - cx) * d < L && Math.abs(ty - cy) < 70) { t.body.vy += (cy - ty) * 6 * dt * 60 * 0.1; t.body.vx *= 0.7; } }
        Math.random() < 0.3 && VFX.puff(sc, "leaf", "wind", cx + d * rnd(20, L), cy + rnd(-30, 30), 1);
      }
      if (!c.gust && c.t > 0.1 + B.pull) {
        c.gust = 1;
        for (const t of onSeg(X, cx, cy, x1, cy, 10)) hit(X, t, P(X, B.gust, { knock: 220, stagger: 0.8 }, d));
        flash(X, 0.3, (g, k) => g.lineStyle(10 * (1 - k) + 2, 0xc8f4e4, 0.7 * (1 - k)).lineBetween(cx, cy, x1, cy).lineStyle(2, 0xffffff, 1 - k).lineBetween(cx, cy, x1, cy));
        for (let i = 0; i < 4; i++) streak(sc, cx + d * 10, cy + rnd(-6, 6), x1, cy + rnd(-6, 6), 0xf0fff8, 1, 160);
        X.fx.shake(4), X.snd("crit", 1.3);
      }
      c.gust && c.t > 0.1 + B.pull + 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.7 ? 1 : c.t < 0.8 ? 3 : c.t < 0.95 ? 4 : 5),
  });

  return { fleche, lanceCharge, bardicheDrag, armorPick, legHook, thousandJabs, snipe, repeaterBurst, drillPierce, constellation, signature, dartWhirl, phoenixLunge, windTunnel };
}
