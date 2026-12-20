// 무기+무기 융합 형태 특수 14판 (12/13 밤, docs/plan/ww-remake-1213b.md): 차크람 줄 + 마력 지팡이 줄 — 교차 쌍륜 · 행성 고리 · 봉인 고리 · 타고 오르는 륜 · 불바퀴 굴대 · 돌풍 부메랑 / 마력 광선 · 멈춘 시간 · 구슬 씨앗 · 용암 분수 · 폭풍의 눈
import * as FXL from "./fxline.js";
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });

export function formSpecials14(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, VFX, streak, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const front = (X, d, reach, up = 60) => { const p = X.p, b = p.body; let best = null, bd = reach; for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > -6 && dx < bd && t.body.y > b.y - up && t.body.y - t.body.h < b.y + 6 && ((bd = dx), (best = t)); } return best; };
  const inBox = (X, x, y, w, h) => alive(X).filter((t) => t.body.x + 6 > x && t.body.x - 6 < x + w && t.body.y > y && t.body.y - t.body.h < y + h);
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.8, add = 0) => { const g = FXL.g(X.sc).setDepth(depth); add && g.setBlendMode(1); return g; };
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };
  const near = (X, x, y, r) => { let best = null, bd = r; for (const t of alive(X)) { const [tx, ty] = cen(t), L = Math.hypot(tx - x, ty - y); L < bd && ((bd = L), (best = t)); } return best; };
  const ring = (g, x, y, r, rot, col = 0xe0dcd4, edge = 0xfaf4e8) => { g.lineStyle(2.5, col, 1).strokeCircle(x, y, r); for (let i = 0; i < 6; i++) { const q = rot + (i / 6) * TAU; g.fillStyle(edge, 1).fillTriangle(x + Math.cos(q) * r, y + Math.sin(q) * r, x + Math.cos(q + 0.35) * (r + 3), y + Math.sin(q + 0.35) * (r + 3), x + Math.cos(q + 0.5) * r, y + Math.sin(q + 0.5) * r); } };
  const timed = (X, life, tick, shift) => { const g = gfx(X, 20.9); let T = 0; addItem(X, { tick(dt) { T += dt; g.clear(); return tick(g, T, dt) !== !1 && T < life; }, kill() { g.destroy(); }, shift: shift ?? (() => {}) }); };

  // ── 쌍륜 · 교차 쌍륜: 높은 호 · 낮은 호로 던져 앞에서 엇갈려 벰 → 엇갈린 자리 칼바람 → 되돌아옴 ──
  const twinRings = (F, B) => ({
    dur: 1.4,
    start(X, c) { X.snd("swing", 1.2); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.15 && !c.rel) {
        c.rel = 1, (p.wThrown = !0);
        const hs = [new Set(), new Set()];
        let burst = 0;
        timed(X, B.time + 0.05, (g, T) => {
          const u = Math.min(1, T / B.time), q = u * TAU, x = X.p.cx + d * B.range * 0.5 * (1 - Math.cos(q)), cy = X.p.body.y - 22;
          for (let k = 0; k < 2; k++) {
            const s = k ? 1 : -1, y = cy + s * Math.sin(q) * B.arc;
            ring(g, x, y, k ? 6 : 8, T * 25 * d);
            for (const t of alive(X)) { const [tx, ty] = cen(t); !hs[k].has(t) && Math.hypot(tx - x, ty - y) < 12 + t.body.h * 0.3 && (hs[k].add(t), hit(X, t, P(X, B.cut, { knock: 40, stagger: 0.5 }, d)), sparks(sc, tx, ty, 3)); }
          }
          if (!burst && u >= 0.5) {
            (burst = 1), hs[0].clear(), hs[1].clear();
            const bx = X.p.cx + d * B.range, by = cy;
            X.W.hitRadius(bx, by, B.r, new Set(), P(X, B.cross, { knock: 120, stagger: 1 }, d));
            flash(X, 0.25, (gg, k) => gg.lineStyle(3 * (1 - k) + 1, 0xfaf4e8, 1 - k).lineBetween(bx - B.r, by - B.r * 0.6, bx + B.r, by + B.r * 0.6).lineBetween(bx - B.r, by + B.r * 0.6, bx + B.r, by - B.r * 0.6));
            VFX.puff(sc, "spark", "none", bx, by, 8), X.fx.shake(3), X.snd("crit", 1.3);
          }
          if (u >= 1) return (X.p.wThrown = !1), X.snd("punch", 1.4), !1;
        });
        X.snd("swingHeavy", 1.3);
      }
      c.t > 0.15 + B.time && (c.done = !0);
    },
    end(X) { X.p.wThrown = !1; },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : c.t < 0.15 ? 1 : c.t < 0.3 ? 2 : c.t < 0.15 + B_TR - 0.15 ? 3 : c.t < 0.15 + B_TR ? 4 : 5),
  });
  const B_TR = 0.9;

  // ── 성환 지팡이 · 행성 고리: 앞 허공 한 점을 도는 고리 셋이 점점 넓게 퍼지며 벰 (2초) ──
  const planetRings = (F, B) => ({
    dur: 0.9,
    start(X, c) { X.snd("magic", 0.9); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.3 && !c.set) {
        c.set = 1;
        let cx = p.cx + d * B.at;
        const cy = p.body.y - 26, hs = new Map();
        VFX.puff(sc, "star", "arcane", cx, cy, 8);
        timed(X, B.life, (g, T) => {
          const R = 10 + (B.r - 10) * Math.min(1, T / B.life);
          g.fillStyle(0xa878e0, 0.6).fillCircle(cx, cy, 4).fillStyle(0xfff4ff, 1).fillCircle(cx, cy, 2);
          for (let i = 0; i < 3; i++) {
            const q = T * B.spin + (i / 3) * TAU, x = cx + Math.cos(q) * R, y = cy + Math.sin(q) * R * 0.6;
            ring(g, x, y, 5, T * 30);
            for (const t of alive(X)) { const [tx, ty] = cen(t), l = hs.get(t) ?? -9; T - l > B.every && Math.hypot(tx - x, ty - y) < 10 + t.body.h * 0.3 && (hs.set(t, T), hit(X, t, P(X, B.cut, { knock: 30, stagger: 0.3 }, Math.sign(tx - cx) || d)), sparks(sc, tx, ty, 2)); }
          }
        }, (S) => (cx -= S));
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.3 ? 1 : c.t < 0.4 ? 3 : c.t < 0.5 ? 4 : 5),
  });

  // ── 봉인 고리서 · 봉인 고리: 고리를 앞 땅에 던져 큰 봉인 원 → 안의 적 1.5초 묶고 잇달아 깎음 ──
  const sealRing = (F, B) => ({
    dur: 1.0,
    start(X, c) { X.snd("magic", 1.1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.25 && !c.set) {
        c.set = 1;
        const tg = front(X, d, B.reach, 70);
        let cx = tg ? tg.body.x : p.cx + d * 60;
        const gy = groundY(X, cx, p.body.y - 8), hs = new Map(), held = new Set();
        dust(sc, cx, gy, 6), X.snd("thud", 1.3);
        timed(X, B.life, (g, T) => {
          const k = Math.min(1, T / 0.2);
          g.lineStyle(2, 0xa878e0, 0.9).strokeEllipse(cx, gy - 2, B.r * 2 * k, B.r * 0.5 * k).lineStyle(1, 0xfff4ff, 0.8).strokeEllipse(cx, gy - 2, B.r * 1.6 * k, B.r * 0.4 * k);
          for (let i = 0; i < 6; i++) { const q = T * 2 + (i / 6) * TAU; g.fillStyle(0xe0c8ff, 1).fillRect(cx + Math.cos(q) * B.r * 0.9 * k - 1, gy - 2 + Math.sin(q) * B.r * 0.22 * k - 1, 2, 2); }
          for (const t of inBox(X, cx - B.r, gy - 60, B.r * 2, 64)) {
            if (!held.has(t)) held.add(t), stun(t, B.life - T);
            (t.body.vx = 0);
            const l = hs.get(t) ?? -9;
            T - l > B.every && (hs.set(t, T), hit(X, t, P(X, B.tick, { knock: 0, stagger: 0.2 }, d)), VFX.puff(sc, "star", "arcane", t.body.x, t.body.y - t.body.h, 1));
            for (let y = gy - 2; y > t.body.y - t.body.h - 4; y -= 6) g.fillStyle(0xa878e0, 0.5).fillRect(t.body.x - 8, y, 16, 1);
          }
        }, (S) => (cx -= S));
      }
      c.t > 0.7 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.25 ? 1 : c.t < 0.35 ? 3 : c.t < 0.55 ? 4 : 5),
  });

  // ── 사슬 요요륜 · 타고 오르는 륜: 바닥으로 굴려 → 앞 적 몸을 타고 오르며 네 번 → 위로 걷어 올리고 되감음 ──
  const yoyoLift = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.ph = 0), (c.cf = { a: c.dir > 0 ? 0.6 : Math.PI - 0.6, len: 12, lag: 0.002, slack: 0 }), (c.tg = front(X, c.dir, B.reach, 60)), (c.n = 0), X.snd("swing", 1.4); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, t = c.tg && !c.tg.dead ? c.tg : null;
      const far = t ? Math.abs(t.body.x - cx) - 4 : B.reach * 0.6;
      if (c.ph === 0) {
        const k = Math.min(1, c.t / 0.3), x = cx + d * far * k, y = b.y - 4;
        (c.cf.a = Math.atan2(y - cy, x - cx)), (c.cf.len = Math.hypot(x - cx, y - cy));
        Math.random() < 0.5 && sparks(sc, x, y + 2, 1);
        k >= 1 && ((c.ph = t ? 1 : 3), (c.t1 = c.t));
      }
      if (c.ph === 1 && t) {
        const u = Math.min(1, (c.t - c.t1) / B.climb), x = t.body.x - d * 6, y = t.body.y - 4 - u * t.body.h;
        (c.cf.a = Math.atan2(y - cy, x - cx)), (c.cf.len = Math.hypot(x - cx, y - cy)), stun(t, 0.2), (t.body.vx = 0);
        if (c.n < 4 && u >= (c.n + 1) / 4 - 0.01) { c.n++; hit(X, t, P(X, B.grind, { knock: 0, stagger: 0.5 }, d)), sparks(sc, x, y, 4), X.snd("swing", 1.6 + c.n * 0.1); }
        if (u >= 1) { (c.ph = 2), (c.t2 = c.t), hit(X, t, P(X, B.lift, { knock: 0, stagger: 1 }, d)), (t.body.vy = isLight(X, t) ? -B.up : -B.up * 0.3), VFX.puff(sc, "spark", "none", x, y, 6), X.fx.shake(3), X.snd("crit", 1.3); }
      }
      if (c.ph === 1 && !t) (c.ph = 3), (c.t1 = c.t);
      if (c.ph >= 2) { c.t3 ??= c.t; const k = Math.min(1, (c.t - c.t3) / 0.3); (c.cf.len = c.cf.len * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.ph === 1 ? 2 + (c.n % 2) : c.ph === 2 ? 4 : 5),
  });

  // ── 불바퀴 · 불바퀴 굴대: 앞 허공에 세운 바퀴가 돌며 바퀴살마다 불줄기 1.2초 → 터짐 ──
  const fireWheel = (F, B) => ({
    dur: 0.8,
    start(X, c) { X.snd("swing", 1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.2 && !c.rel) {
        c.rel = 1, (p.wThrown = !0);
        let x = p.cx + d * 12;
        const x1 = p.cx + d * B.at, y = p.body.y - 30, hs = new Map();
        timed(X, B.time + 0.3, (g, T) => {
          x += (x1 - x) * 0.2;
          const rot = T * 6 * d;
          g.fillStyle(0xb84a1c, 1).fillCircle(x, y, 7).fillStyle(0xffd890, 1).fillCircle(x, y, 2.5);
          for (let i = 0; i < 6; i++) {
            const q = rot + (i / 6) * TAU, L = T > 0.3 ? B.len : 10, ex = x + Math.cos(q) * L, ey = y + Math.sin(q) * L;
            g.lineStyle(4, 0xc04a18, 0.8).lineBetween(x, y, ex, ey).lineStyle(2, 0xffd890, 0.9).lineBetween(x, y, ex, ey);
            if (T > 0.3 && T < 0.3 + B.time) for (const t of alive(X)) { const [tx, ty] = cen(t), dx = tx - x, dy = ty - y, u = Math.max(0, Math.min(1, (dx * Math.cos(q) + dy * Math.sin(q)) / L)); if (Math.hypot(dx - Math.cos(q) * L * u, dy - Math.sin(q) * L * u) > 6 + t.body.h * 0.3) continue; const l = hs.get(t) ?? -9; T - l > B.every && (hs.set(t, T), hit(X, t, { ...P(X, B.spoke, { knock: 20, stagger: 0.3 }, Math.sign(dx) || d), status: BURN(B.burn, 3) })); }
          }
          Math.random() < 0.4 && VFX.puff(sc, "ember", "fire", x + rnd(-B.len, B.len), y + rnd(-B.len, B.len), 1);
          if (T >= 0.3 + B.time) {
            X.W.hitRadius(x, y, B.r, new Set(), { ...P(X, B.boom, { knock: 200, stagger: 1 }, d), status: BURN(B.burn, 3) });
            flash(X, 0.35, (gg, k) => gg.fillStyle(0xff8a30, 0.7 * (1 - k)).fillCircle(x, y, B.r * (0.4 + k * 0.6)));
            VFX.puff(sc, "flame", "fire", x, y, 12), X.fx.shake(5), X.snd("explode", 1.1), (X.p.wThrown = !1);
            return !1;
          }
        });
        X.snd("fire", 1.1);
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.2 ? 1 : c.t < 0.3 ? 3 : c.t < 0.45 ? 4 : 5),
  });

  // ── 바람개비 륜 · 돌풍 부메랑: 멀리 던져 벰 → 되돌아오며 둘레 적을 끌고 옴 → 받는 순간 돌풍으로 띄움 ──
  const galeBoomerang = (F, B) => ({
    dur: 2.0,
    start(X, c) { X.snd("wind", 1.2); },
    move: lock(0.5),
    tick(X, c, dt) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.15 && !c.rel) {
        c.rel = 1, (p.wThrown = !0);
        const h1 = new Set(), dragged = new Set();
        let x = p.cx + d * 10, back = 0, gone = 0;
        const y = p.body.y - 24, x1 = p.cx + d * B.range;
        timed(X, 3, (g, T) => {
          if (!back) { x += d * B.spd * dt; ((x - x1) * d >= 0 || solid(X, x + d * 8, y)) && (back = 1); }
          else x += Math.sign(X.p.cx - x) * B.spd * dt;
          ring(g, x, y, 7, T * 30, 0x5ac0a0, 0xc8f4e4);
          Math.random() < 0.5 && VFX.puff(sc, "leaf", "wind", x, y, 1);
          for (const t of alive(X)) {
            const [tx, ty] = cen(t);
            if (!back) { !h1.has(t) && Math.hypot(tx - x, ty - y) < 12 + t.body.h * 0.3 && (h1.add(t), hit(X, t, P(X, B.cut, { knock: 30, stagger: 0.5 }, d)), sparks(sc, tx, ty, 3)); }
            else if (Math.hypot(tx - x, ty - y) < B.pull) dragged.add(t);
          }
          if (back) for (const t of dragged) !t.dead && isLight(X, t) ? ((t.body.x += (x - t.body.x) * 0.25), (t.body.vx = 0)) : !t.dead && (t.body.vx = Math.sign(x - t.body.x) * 60);
          if (back && Math.abs(X.p.cx - x) < 12 && !gone) {
            gone = 1, (X.p.wThrown = !1);
            const cx = X.p.cx, by = X.p.body.y;
            X.W.hitRadius(cx + d * 16, by - 20, B.r, new Set(), P(X, B.gust, { knock: 60, stagger: 1 }, d));
            for (const t of inBox(X, cx - B.r, by - 50, B.r * 2, 54)) t.body.vy = isLight(X, t) ? -B.lift : -B.lift * 0.3;
            VFX.puff(sc, "leaf", "wind", cx, by - 20, 12), X.fx.shake(4), X.snd("crit", 1.2);
            return !1;
          }
        });
        X.snd("swingHeavy", 1.4);
      }
      c.t > 0.5 && !X.p.wThrown && (c.done = !0);
    },
    end(X) { X.p.wThrown = !1; },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : c.t < 0.15 ? 1 : c.t < 0.3 ? 2 : c.t < 1.5 ? 3 : c.t < 1.7 ? 4 : 5),
  });

  // ── 쌍구 지팡이 · 마력 광선: 굵은 광선 1.2초 · 겨눔이 위에서 아래로 훑음 (벽에서 끊김) ──
  const arcaneBeam = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.hs = new Map()), X.snd("charge", 1.1); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir, x0 = p.cx + d * 18, y0 = p.body.y - 26;
      if (c.t > 0.25 && c.t < 0.25 + B.time) {
        const u = (c.t - 0.25) / B.time, a = (d > 0 ? 0 : Math.PI) + d * (-B.sweep + u * B.sweep * 2), ca = Math.cos(a), sa = Math.sin(a);
        let L = 8;
        while (L < B.range && !solid(X, x0 + ca * L, y0 + sa * L)) L += 4;
        const x1 = x0 + ca * L, y1 = y0 + sa * L, g = (c.g ??= gfx(X, 21, 1));
        g.clear().lineStyle(8, 0x5a3890, 0.5).lineBetween(x0, y0, x1, y1).lineStyle(4, 0xa878e0, 0.9).lineBetween(x0, y0, x1, y1).lineStyle(1.5, 0xfff4ff, 1).lineBetween(x0, y0, x1, y1);
        g.fillStyle(0xfff4ff, 0.9).fillCircle(x0, y0, 4 + Math.sin(c.t * 40)).fillStyle(0xe0c8ff, 0.6).fillCircle(x1, y1, 5);
        for (const t of alive(X)) { const [tx, ty] = cen(t), dx = tx - x0, dy = ty - y0, v = dx * ca + dy * sa; if (v < 0 || v > L) continue; if (Math.abs(dx * sa - dy * ca) > 6 + t.body.h * 0.4) continue; const l = c.hs.get(t) ?? -9; c.t - l > B.every && (c.hs.set(t, c.t), hit(X, t, P(X, B.burn, { knock: 10, stagger: 0.2 }, d))); }
        Math.random() < 0.6 && VFX.puff(sc, "star", "arcane", x1, y1, 1);
        X.fx.shake(1);
      } else if (c.t >= 0.25 + B.time) { c.g?.destroy(), (c.g = null), (c.done = !0); }
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.25 ? 1 : c.t < 0.25 + B_AB * 0.5 ? 2 : c.t < 0.25 + B_AB ? 3 : 5),
  });
  const B_AB = 1.2;

  // ── 현자의 지팡이 · 멈춘 시간: 시계 문장 안 적이 1.5초 멈춤 → 멈춘 동안 받은 피해의 절반을 풀릴 때 한 번 더 ──
  const timeGlyph = (F, B) => ({
    dur: 0.9,
    start(X, c) { X.snd("magic", 0.7); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.3 && !c.set) {
        c.set = 1;
        let cx = p.cx + d * B.at;
        const gy = groundY(X, cx, p.body.y - 8), frozen = new Map();
        for (const t of inBox(X, cx - B.r, gy - 70, B.r * 2, 74)) frozen.set(t, t.hp), stun(t, B.time);
        timed(X, B.time + 0.05, (g, T) => {
          g.lineStyle(2, 0xe0c8ff, 0.9).strokeCircle(cx, gy - 30, B.r * 0.7).lineStyle(1, 0xa878e0, 0.8).strokeCircle(cx, gy - 30, B.r * 0.6);
          for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; g.fillStyle(0xfff4ff, 1).fillRect(cx + Math.cos(q) * B.r * 0.65 - 1, gy - 30 + Math.sin(q) * B.r * 0.65 - 1, 2, 2); }
          const h = -Math.PI / 2 + (T / B.time) * TAU;
          g.lineStyle(2, 0xfff4ff, 1).lineBetween(cx, gy - 30, cx + Math.cos(h) * B.r * 0.5, gy - 30 + Math.sin(h) * B.r * 0.5);
          for (const t of frozen.keys()) t.dead || ((t.body.vx = 0), (t.body.vy = Math.max(0, t.body.vy)));
          if (T >= B.time) {
            for (const [t, hp0] of frozen) {
              if (t.dead) continue;
              const taken = Math.max(0, hp0 - t.hp);
              taken > 0 && hit(X, t, X.W.hitParams(taken * 0.5, { knockback: 80, stagger: 1 }, d, "special"));
              VFX.puff(sc, "star", "arcane", t.body.x, t.body.y - t.body.h / 2, 6);
            }
            flash(X, 0.3, (gg, k) => gg.lineStyle(3, 0xfff4ff, 1 - k).strokeCircle(cx, gy - 30, B.r * (0.7 + k * 0.5)));
            X.snd("crit", 1.4);
            return !1;
          }
        }, (S) => (cx -= S));
        X.snd("magic", 0.5);
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.3 ? 1 : c.t < 0.4 ? 3 : c.t < 0.55 ? 4 : 5),
  });

  // ── 구슬 사슬 · 구슬 씨앗: 크게 휘두르며 지나는 길 세 곳에 씨앗 → 떨군 차례대로 터짐 ──
  const orbMines = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.cf = { a: -Math.PI / 2, len: 30, lag: 0.003, slack: 0 }), (c.n = 0), (c.seeds = []), X.snd("swing", 1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 26;
      if (c.t < B.time) {
        const u = c.t / B.time, a = (d > 0 ? Math.PI : 0) + d * u * Math.PI * 1.2, L = B.len;
        (c.cf.a = a), (c.cf.len = L);
        if (c.n < 3 && u > 0.45 + c.n * 0.2) {
          c.n++;
          const sx = cx + Math.cos(a) * L, gy = groundY(X, sx, b.y - 8) - 3;
          let sy = Math.min(cy + Math.sin(a) * L, gy), vy = 0;
          c.seeds.push([sx, sy]);
          const idx = c.n;
          timed(X, 5, (g, T, dt) => {
            sy < gy && ((vy += 900 * dt), (sy = Math.min(gy, sy + vy * dt)), sy >= gy && dust(sc, sx, gy + 3, 2));
            const k = Math.sin(T * 12) * 0.5 + 0.5;
            g.fillStyle(0xa878e0, 0.5 + k * 0.4).fillCircle(sx, sy, 3 + k).fillStyle(0xfff4ff, 1).fillCircle(sx, sy, 1.2);
            if (T > B.delay + idx * B.gap) {
              X.W.hitRadius(sx, sy, B.r, new Set(), P(X, B.boom, { knock: 140, stagger: 1 }, d));
              flash(X, 0.3, (gg, q) => gg.fillStyle(0xa878e0, 0.6 * (1 - q)).fillCircle(sx, sy, B.r * (0.4 + q * 0.6)).lineStyle(2, 0xfff4ff, 1 - q).strokeCircle(sx, sy, B.r));
              VFX.puff(sc, "wisp", "arcane", sx, sy, 6), X.fx.shake(3), X.snd("explode", 1.3 + idx * 0.1);
              return !1;
            }
          });
          X.snd("magic", 1.3 + c.n * 0.1);
        }
        streak(sc, cx + Math.cos(a) * L, cy + Math.sin(a) * L, cx + Math.cos(a - d * 0.3) * L, cy + Math.sin(a - d * 0.3) * L, 0xa878e0, 1, 60);
      } else { c.t3 ??= c.t; const k = Math.min(1, (c.t - c.t3) / 0.25); (c.cf.len = B.len * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.t < B_OM * 0.3 ? 1 : c.t < B_OM * 0.6 ? 2 : c.t < B_OM ? 3 : 5),
  });
  const B_OM = 0.8;

  // ── 용암 지팡이 · 용암 분수: 가장 가까운 적 발밑에서 세 번 솟구침 (적을 따라감) · 띄우고 태움 ──
  const lavaGeyser = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.n = 0), (c.tg = near(X, X.p.cx, X.p.body.y - 20, B.range)), X.snd("thud", 0.8); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.25 && !c.cr) (c.cr = 1), crackFx(sc, p.cx + d * 10, groundY(X, p.cx + d * 10, p.body.y - 6), 10, d);
      if (c.n < 3 && c.t > 0.35 + c.n * B.gap) {
        const i = c.n++;
        const t = c.tg && !c.tg.dead ? c.tg : near(X, p.cx, p.body.y - 20, B.range), x = t ? t.body.x : p.cx + d * (40 + i * 20), gy = groundY(X, x, (t ? t.body.y : p.body.y) - 8);
        crackFx(sc, x, gy, 10, 1), crackFx(sc, x, gy, 10, -1);
        X.W.hitRect(x - 12, gy - 54, 24, 56, new Set(), { ...P(X, B.geyser, { knock: 0, stagger: 1 }, d), status: BURN(B.burn, 3) });
        for (const o of inBox(X, x - 12, gy - 54, 24, 56)) o.body.vy = isLight(X, o) ? -B.lift : -B.lift * 0.3;
        flash(X, 0.6, (g, k) => { const h = 54 * Math.min(1, k * 5) * (1 - Math.max(0, k - 0.5) / 0.5), w = 9; g.fillStyle(0xb84a1c, 0.9).fillRect(x - w, gy - h, w * 2, h).fillStyle(0xff8a30, 1).fillRect(x - w * 0.6, gy - h, w * 1.2, h).fillStyle(0xfff0c0, 1).fillCircle(x, gy - h, w * 0.6); for (let j = 0; j < 4; j++) g.fillStyle(0xff8a30, 1 - k).fillCircle(x + Math.sin(j * 2 + k * 9) * 12, gy - h - 4 - k * 14 * j, 2); });
        VFX.puff(sc, "flame", "fire", x, gy - 30, 6), dust(sc, x, gy, 4), X.fx.shake(4), X.snd("fire", 0.8 + i * 0.1), X.snd("thud", 1);
      }
      c.n >= 3 && c.t > 0.35 + 3 * B.gap && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.25 ? 1 : c.n < 2 ? 3 : c.n < 3 ? 4 : 5),
  });

  // ── 폭풍 지팡이 · 폭풍의 눈: 2초 동안 내 둘레 바람 벽 — 다가오는 적을 거듭 밀어내고 벰 ──
  const stormEye = (F, B) => ({
    dur: 0.6,
    start(X, c) { X.snd("wind", 0.8); },
    move: lock(0.4),
    tick(X, c) {
      const sc = X.sc;
      if (c.t > 0.2 && !c.set) {
        c.set = 1;
        const hs = new Map();
        timed(X, B.life, (g, T) => {
          const ox = X.p.cx, oy = X.p.body.y - 20;
          for (let i = 0; i < 3; i++) g.lineStyle(2, 0xc8f4e4, 0.5 - i * 0.12).strokeEllipse(ox, oy, (B.r + i * 4) * 2, (B.r * 0.8 + i * 3) * 2);
          for (let i = 0; i < 10; i++) { const q = T * 6 + (i / 10) * TAU; g.fillStyle(0xf0fff8, 0.8).fillRect(ox + Math.cos(q) * B.r - 1, oy + Math.sin(q) * B.r * 0.8 - 1, 3, 1.5); }
          for (const t of alive(X)) {
            const [tx, ty] = cen(t), dx = tx - ox, dy = ty - oy, L = Math.hypot(dx, dy * 1.2);
            if (L > B.r + 8) continue;
            const s = Math.sign(dx) || 1, l = hs.get(t) ?? -9;
            (t.body.vx = s * (isLight(X, t) ? B.push : B.push * 0.4));
            T - l > B.every && (hs.set(t, T), hit(X, t, P(X, B.cut, { knock: 160, stagger: 0.6 }, s)), VFX.puff(sc, "leaf", "wind", tx, ty, 3), X.snd("swing", 1.6));
          }
          Math.random() < 0.3 && VFX.puff(sc, "leaf", "wind", ox + rnd(-B.r, B.r), oy + rnd(-B.r, B.r) * 0.8, 1);
        });
        X.snd("wind", 1.3);
      }
      c.t > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.2 ? 1 : c.t < 0.3 ? 3 : c.t < 0.4 ? 4 : 5),
  });

  return { twinRings, planetRings, sealRing, yoyoLift, fireWheel, galeBoomerang, arcaneBeam, timeGlyph, orbMines, lavaGeyser, stormEye };
}
