// 무기+무기 융합 형태 특수 7판 (12/13 밤, docs/plan/ww-remake-1213b.md): 창 줄 — 창벽 · 좋은 아침 · 팔자 베기 · 창 사출 · 투창 세례 · 창 박기 · 달 삽 · 삼지 낙뢰 · 군기 꽂기 · 꿰어 날기 · 불꽃 투창 · 회오리 창
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as FXL from "./fxline.js";
import * as SKF from "./skillfx.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const STEEL = [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e];
const PAL = { fire: [0xfff0c0, 0xffd890, 0xff8a30, 0xc04a18, 0x5a1a08], wind: [0xf0fff8, 0xc8f4e4, 0x5ac0a0, 0x2a7a68, 0x123a30], arcane: [0xfff4ff, 0xe0c8ff, 0xa878e0, 0x5a3890, 0x2a1848] };
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });
const SLOW = (d = 1) => ({ type: "chill", chance: 1, dur: d, power: 0.5 }); // 느리게 = chill (status.js slowMult)

export function formSpecials7(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, VFX, streak, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const front = (X, d, reach, up = 60) => { const p = X.p, b = p.body; let best = null, bd = reach; for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > -6 && dx < bd && t.body.y > b.y - up && t.body.y - t.body.h < b.y + 6 && ((bd = dx), (best = t)); } return best; };
  const inBox = (X, x, y, w, h) => alive(X).filter((t) => t.body.x + 6 > x && t.body.x - 6 < x + w && t.body.y > y && t.body.y - t.body.h < y + h);
  const boxF = (cx, d, near, far) => (d > 0 ? cx + near : cx - far);
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.6, add = 0) => { const g = FXL.g(X.sc).setDepth(depth); add && g.setBlendMode(1); return g; };
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };
  const wallAt = (X, x0, y, d, reach) => { for (let s = 8; s < reach; s += 6) if (solid(X, x0 + d * s, y)) return s - 4; return reach; };
  const onSeg = (X, x0, y0, x1, y1, w) => alive(X).filter((t) => { const [tx, ty] = cen(t), dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((tx - x0) * dx + (ty - y0) * dy) / L2)); return Math.hypot(tx - x0 - dx * u, ty - y0 - dy * u) < w + t.body.h / 2; });
  // 창 한 자루 그리기 (자루 + 잎날) — 날아가는 투창 · 박힌 창
  const spear = (g, x, y, a, L, col = 0x8a5a34, tip = 0xe0dcd4) => { const ux = Math.cos(a), uy = Math.sin(a); g.lineStyle(2, col, 1).lineBetween(x - ux * L, y - uy * L, x, y).fillStyle(tip, 1).fillTriangle(x + ux * 6, y + uy * 6, x - uy * 3, y + ux * 3, x + uy * 3, y - ux * 3); };
  // 번개 한 줄기 (위에서 아래로 꺾이며)
  const bolt = (g, x, y0, y1, w, col) => { g.lineStyle(w, col, 1).beginPath().moveTo(x, y0); for (let y = y0 + 12; y < y1; y += 12) g.lineTo(x + rnd(-7, 7), y); g.lineTo(x, y1).strokePath(); };

  // ── 장창 · 창벽: 1.2초 버티고 서서 다가오는 적을 멈춰 세우며 잇달아 찌르고, 끝에 크게 밀어냄 ──
  const pikeWall = (F, B) => ({
    dur: B.time + 0.5,
    start(X, c) { (c.next = 0.1), X.snd("swing", 0.7); },
    move(X, c, dt) { const b = X.p.body; (b.vx = 0), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 16, x0 = boxF(cx, d, 20, B.reach);
      if (c.t < B.time) {
        // 창끝 앞 띠: 다가오는 적은 그 자리에 멈춘다
        for (const t of inBox(X, x0, cy - 20, B.reach - 20, 34)) { t.body.vx * d < 0 && (t.body.vx = 0); (t.body.x - cx) * d < 30 && (t.body.x = cx + d * 30); }
        if (c.t > c.next) {
          c.next = c.t + B.gap;
          const yo = rnd(-6, 4);
          SKF.thrust(sc, cx + d * 14, cy + yo, d > 0 ? 0 : Math.PI, B.reach - 10, { w: 2, d: 0.12, pal: STEEL });
          X.W.hitRect(x0, cy - 20, B.reach - 20, 34, new Set(), P(X, B.poke, { knock: 0, stagger: 0.4 }, d)), X.snd("swing_quick", 1.3 + rnd(0, 0.2));
        }
        Math.random() < 0.15 && dust(sc, cx - d * 6, b.y, 1);
      } else if (!c.push) {
        c.push = 1;
        X.W.hitRect(x0 - d * 10, cy - 24, B.reach - 10, 40, new Set(), P(X, B.shove, { knock: 340, stagger: 1, arc: "heavy" }, d));
        SKF.thrust(sc, cx + d * 10, cy, d > 0 ? 0 : Math.PI, B.reach + 10, { w: 4, d: 0.22, pal: STEEL }), X.fx.shake(5), X.fx.stop(0.07), X.snd("crit", 0.8);
      }
      c.t > B.time + 0.35 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < B_PIKE ? 1 + (Math.floor(c.t / 0.09) % 2) : c.t < B_PIKE + 0.15 ? 4 : 5),
  });
  const B_PIKE = 1.2;

  // ── 고덴닥 · 좋은 아침: 곤봉으로 내리쳐 기절 (가벼운 적은 땅에 처박힘) → 송곳으로 깊게 꿰찔러 밀어냄 ──
  const goedendag = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.tg = front(X, c.dir, B.reach)), X.snd("swing", 0.7); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, t = c.tg && !c.tg.dead ? c.tg : null;
      if (!c.club && c.t > 0.3) {
        c.club = 1;
        const tx = t ? t.body.x : cx + d * 40, gy = groundY(X, tx, b.y - 6);
        SKF.slash(sc, cx + d * 6, b.y - 30, 40, d > 0 ? -1.8 : Math.PI + 1.8, d > 0 ? 0.6 : Math.PI - 0.6, { w: 5, ry: 34, d: 0.2, pal: STEEL });
        X.W.hitRect(tx - 22, gy - 44, 44, 46, new Set(), P(X, B.club, { knock: 0, stagger: 1, arc: "heavy" }, d));
        for (const e of inBox(X, tx - 22, gy - 44, 44, 46)) stun(e, B.stun), isLight(X, e) && ((e.body.vy = 520), (e.body.vx = 0));
        dust(sc, tx, gy, 12), crackFx(sc, tx, gy, 16, d), X.fx.shake(6), X.fx.stop(0.08), X.snd("thud", 0.8);
      }
      if (!c.stab && c.t > 0.62) {
        c.stab = 1;
        const cy = b.y - 18;
        SKF.thrust(sc, cx + d * 8, cy, d > 0 ? 0.1 : Math.PI - 0.1, 64, { w: 3, d: 0.2, pal: STEEL });
        X.W.hitRect(boxF(cx, d, 0, 66), cy - 16, 66, 30, new Set(), P(X, B.stab, { knock: 300, stagger: 1 }, d));
        sparks(sc, cx + d * 50, cy, 8), X.fx.shake(4), X.snd("crit", 0.9);
      }
      c.t > 0.95 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < 0.3 ? 1 : c.t < 0.45 ? 2 : c.t < 0.62 ? 3 : c.t < 0.8 ? 4 : 5),
  });

  // ── 글레이브 · 팔자 베기: 몸 앞에서 8자로 두 바퀴 (위아래 네 번) → 길게 찔러 꿰뚫음 ──
  const figureEight = (F, B) => ({
    dur: 0.1 + B.time + 0.5,
    start(X, c) { (c.n = 0), (c.g = gfx(X, 20.8)), (c.pts = []), X.snd("swing", 1); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 26;
      c.g.clear();
      if (c.t > 0.1 && c.t < 0.1 + B.time) {
        const u = ((c.t - 0.1) / B.time) * TAU * 2, x = cx + d * (34 + 24 * Math.sin(u)), y = cy + 22 * Math.sin(u) * Math.cos(u) * 1.6;
        c.pts.push({ x, y }), c.pts.length > 14 && c.pts.shift();
        const q = Math.floor(((c.t - 0.1) / B.time) * 4);
        if (q > c.n - 1 && c.n < 4) {
          c.n++;
          X.W.hitRect(boxF(cx, d, 6, 62), cy - 26, 56, 52, new Set(), P(X, B.cut, { knock: 30, stagger: 0.5 }, d)), X.snd("swing_quick", 1.1 + c.n * 0.08);
        }
      }
      if (c.pts.length > 1) { c.g.lineStyle(4, 0xc4beb2, 0.5).strokePoints(c.pts).lineStyle(1, 0xfaf4e8, 1).strokePoints(c.pts); }
      if (!c.stab && c.t > 0.1 + B.time) {
        (c.stab = 1), (c.pts = []);
        const yy = b.y - 20;
        SKF.thrust(sc, cx + d * 10, yy, d > 0 ? 0 : Math.PI, B.reach, { w: 4, d: 0.22, pal: STEEL });
        X.W.hitRect(boxF(cx, d, 0, B.reach + 6), yy - 12, B.reach + 6, 24, new Set(), P(X, B.stab, { knock: 240, stagger: 0.9, arc: "heavy" }, d));
        X.fx.shake(4), X.fx.stop(0.07), X.snd("crit", 1.1);
      }
      c.t > 0.1 + B.time + 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.1 + B_EIGHT ? 1 + (Math.floor(c.t / 0.09) % 3) : c.t < 0.25 + B_EIGHT ? 4 : 5),
  });
  const B_EIGHT = 0.8;

  // ── 팔창 · 창 사출: 용수철로 창을 쏘아 줄지은 적을 꿰고, 되감아 가벼운 적을 끌어와 주먹으로 쳐 날림 ──
  const springSpear = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.g = gfx(X, 20.8)), (c.got = []), (c.L = 0), X.snd("shoot", 1.2); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, sx = cx + d * 12, M = (c.M ??= wallAt(X, sx, cy, d, B.reach));
      if (c.t < 0.1) c.L = 0;
      else if (c.t < 0.22) c.L = M * ((c.t - 0.1) / 0.12);
      else if (!c.shot) {
        (c.shot = 1), (c.L = M);
        for (const t of onSeg(X, sx, cy, sx + d * M, cy, 5)) hit(X, t, P(X, B.pierce, { knock: 0, stagger: 0.8 }, d)), sparks(sc, t.body.x, cy, 4), isLight(X, t) && c.got.push(t);
        X.fx.shake(2), X.snd("punch", 1.4);
      } else if (c.t < 0.55) {
        const k = Math.min(1, (c.t - 0.3) / 0.25);
        c.t > 0.3 && (c.L = M * (1 - k) + 10 * k);
        for (const t of c.got) !t.dead && ((t.body.x = sx + d * Math.max(20, c.L)), (t.body.vx = 0));
      } else if (!c.punch) {
        c.punch = 1;
        X.W.hitRect(boxF(cx, d, 0, 44), cy - 18, 44, 36, new Set(), P(X, B.punch, { knock: 320, stagger: 1, arc: "heavy" }, d));
        for (const t of c.got) !t.dead && (t.body.vy = -260);
        SKF.thrust(sc, cx + d * 6, cy, d > 0 ? 0 : Math.PI, 36, { w: 5, d: 0.18, pal: STEEL }), sparks(sc, cx + d * 30, cy, 8), X.fx.shake(5), X.fx.stop(0.07), X.snd("crit", 0.9);
      }
      c.g.clear();
      if (c.L > 4 && !c.punch) {
        const ex = sx + d * c.L;
        c.g.lineStyle(1, 0x5a5464, 1).lineBetween(sx, cy - 1, ex, cy - 1);
        spear(c.g, ex, cy, d > 0 ? 0 : Math.PI, 18, 0x8a5a34, 0xfaf4e8);
      }
      c.t > 0.85 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.3 ? 1 : c.t < 0.55 ? 2 : c.t < 0.7 ? 3 : c.t < 0.8 ? 4 : 5),
  });

  // ── 던져 날리는 것 (투창 · 돌): 포물선으로 날아가 땅이나 적에 닿으면 on(x, y, 적) ──
  const fly = (X, o) => {
    const g = gfx(X, 20.8);
    let { x, y } = o, T = 0;
    const { x1, y1, time: TT, h } = o, x0 = x, y0 = y;
    addItem(X, {
      tick(dt) {
        T += dt;
        const k = Math.min(1, T / TT), px = x, py = y;
        (x = x0 + (x1 - x0) * k), (y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * h);
        g.clear(), o.draw(g, x, y, Math.atan2(y - py, x - px));
        let e = null;
        for (const t of alive(X)) if (Math.abs(t.body.x - x) < 8 && y > t.body.y - t.body.h && y < t.body.y + 2) { e = t; break; }
        if (k >= 1 || (k > 0.3 && (e || solid(X, x, y)))) return o.on(x, y, e), !1;
        return !0;
      },
      kill() { g.destroy(); },
      shift(S) { x -= S; },
    });
  };

  // ── 아틀아틀 · 투창 세례: 다트 셋을 차례로 높이 던져 앞 적들 머리 위로 내리꽂음 (멈칫 · 마지막이 가장 큼) ──
  const atlatlVolley = (F, B) => ({
    dur: 1.4,
    start(X, c) {
      const p = X.p;
      (c.n = 0), (c.tg = alive(X).filter((t) => (t.body.x - p.cx) * c.dir > 10 && (t.body.x - p.cx) * c.dir < B.range && Math.abs(t.body.y - p.body.y) < 80).sort((a, z) => Math.abs(a.body.x - p.cx) - Math.abs(z.body.x - p.cx)));
      X.snd("swing", 1.1);
    },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 30;
      if (c.n < 3 && c.t > 0.15 + c.n * 0.22) {
        const i = c.n++, last = i === 2, t = c.tg.length ? c.tg[i % c.tg.length] : null;
        const x1 = t && !t.dead ? t.body.x : cx + d * (60 + i * 40), y1 = t && !t.dead ? t.body.y - t.body.h / 2 : groundY(X, cx + d * (60 + i * 40), b.y - 6) - 4;
        fly(X, {
          x: cx + d * 8, y: cy, x1, y1, time: 0.42, h: 70 + i * 10,
          draw: (g, x, y, a) => spear(g, x, y, a, last ? 26 : 20, 0x9a6c44, 0xf0dcb0),
          on: (x, y, e) => {
            X.W.hitRadius(x, y, last ? 26 : 16, new Set(), P(X, B.dart * (last ? 2 : 1), { knock: last ? 160 : 20, stagger: 0.9 }, d));
            for (const o of alive(X)) Math.hypot(o.body.x - x, o.body.y - o.body.h / 2 - y) < (last ? 26 : 16) && stun(o, B.pin);
            const gy = groundY(X, x, y - 4);
            flash(X, 0.5, (g, k) => spear(g, x, gy - 2, Math.PI / 2 - d * 0.3, last ? 26 : 20, 0x9a6c44, 0xf0dcb0), 20.6, 0);
            dust(sc, x, gy, last ? 10 : 4), sparks(sc, x, y, last ? 8 : 3), X.fx.shake(last ? 5 : 2), X.snd(last ? "crit" : "thud", last ? 0.9 : 1.4);
          },
        });
        X.snd("swing_quick", 1.2 + i * 0.1);
      }
      c.t > 1.1 && (c.done = !0);
    },
    pose: (Fm, c) => { const k = (c.t - 0.15) % 0.22; return spF(Fm, c.t < 0.15 ? 0 : c.n >= 3 && c.t > 0.75 ? 5 : k < 0.08 ? 1 : k < 0.15 ? 2 : 3); },
  });

  // ── 창 쇠뇌 · 창 박기: 창을 쏘아 처음 맞은 적을 벽이나 땅에 박아 두고 (1.5초), 뽑히며 한 번 더 침 ──
  const spearBolt = (F, B) => ({
    dur: 1.0,
    start(X, c) { X.snd("bow", 0.6); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, sx = p.cx + d * 14, sy = b.y - 20;
      if (c.shot || c.t < 0.2) return void (c.t > 0.6 && (c.done = !0));
      c.shot = 1;
      const W = wallAt(X, sx, sy, d, B.range), e = onSeg(X, sx, sy, sx + d * W, sy, 4).sort((q, z) => Math.abs(q.body.x - sx) - Math.abs(z.body.x - sx))[0];
      let px = sx + d * W, py = sy;
      if (e) {
        hit(X, e, P(X, B.bolt, { knock: 0, stagger: 1 }, d)), stun(e, B.pin);
        // 박을 자리: 적 뒤로 벽이 가까우면 벽에, 아니면 그 자리 땅에
        const back = wallAt(X, e.body.x, sy, d, 60);
        e.body.x += back < 60 ? d * Math.max(0, back - 8) : 0, (px = e.body.x), (py = e.body.y - e.body.h / 2);
      }
      streak(sc, sx, sy, px, py, 0xe0dcd4, 2, 120), sparks(sc, px, py, 6), X.fx.shake(4), X.fx.stop(0.06), X.snd("crit", 0.7), (b.vx = -d * 160);
      const g = gfx(X, 20.9);
      let T = 0, x = px;
      const y0 = py;
      addItem(X, {
        tick(dt) {
          T += dt, g.clear();
          if (e && !e.dead && T < B.pin) (e.body.x = x), (e.body.vx = 0), (e.body.vy = Math.max(0, e.body.vy));
          spear(g, x + d * 8, y0, d > 0 ? 0 : Math.PI, 30, 0x6a4a2c, 0xfaf4e8);
          if (T >= B.pin) {
            e && !e.dead && hit(X, e, P(X, B.rip, { knock: 160, stagger: 0.8 }, -d));
            sparks(X.sc, x, y0, 6), X.snd("punch", 1.1);
            return !1;
          }
          return !0;
        },
        kill() { g.destroy(); },
        shift(S) { x -= S; },
      });
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.3 ? 3 : c.t < 0.45 ? 4 : 5),
  });

  // ── 월아산 · 달 삽: 초승달날로 앞 적을 걸어 밀어붙이고 → 몸을 돌려 삽날로 앞 땅을 퍼 올려 돌을 흩뿌림 ──
  const moonSpade = (F, B) => ({
    dur: 1.4,
    start(X, c) { X.snd("swing", 0.9); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t > 0.12 && c.t < 0.4 ? c.dir * B.walk : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (c.t > 0.12 && c.t < 0.4) {
        const box = [boxF(cx, d, 10, 56), cy - 18, 46, 34];
        c.pushHit || ((c.pushHit = 1), X.W.hitRect(...box, new Set(), P(X, B.push, { knock: 0, stagger: 0.8 }, d)), SKF.slash(sc, cx + d * 36, cy, 18, d > 0 ? -1.3 : Math.PI + 1.3, d > 0 ? 1.3 : Math.PI - 1.3, { w: 3, ry: 18, d: 0.25, pal: STEEL }));
        for (const t of inBox(X, ...box)) isLight(X, t) && ((t.body.x = cx + d * 44), (t.body.vx = d * B.walk));
        Math.random() < 0.5 && dust(sc, cx - d * 6, b.y, 1);
      }
      if (!c.scoop && c.t > 0.6) {
        c.scoop = 1;
        const gx = cx + d * 20, gy = groundY(X, gx, b.y - 6);
        SKF.slash(sc, cx, cy + 6, 30, d > 0 ? 2.4 : Math.PI - 2.4, d > 0 ? -0.6 : Math.PI + 0.6, { w: 4, ry: 22, d: 0.25, pal: STEEL });
        for (let i = 0; i < B.rocks; i++) {
          const far = 40 + i * (B.range - 40) / Math.max(1, B.rocks - 1) + rnd(-8, 8), x1 = cx + d * far;
          fly(X, {
            x: gx, y: gy - 4, x1, y1: groundY(X, x1, b.y - 6) - 3, time: 0.3 + i * 0.03, h: 30 + rnd(0, 30),
            draw: (g, x, y) => g.fillStyle(0x6a5a4a, 1).fillRect(x - 2, y - 2, 4, 4).fillStyle(0x9a8a74, 1).fillRect(x - 2, y - 2, 2, 2),
            on: (x, y, e) => { e && hit(X, e, P(X, B.rock, { knock: 90, stagger: 0.5 }, d)); VFX.puff(sc, "rock", "earth", x, y, 2); },
          });
        }
        dust(sc, gx, gy, 12), crackFx(sc, gx, gy, 14, d), X.fx.shake(4), X.snd("thud", 1.1);
      }
      c.t > 1.05 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.4 ? 1 : c.t < 0.6 ? 2 : c.t < 0.75 ? 3 : c.t < 0.9 ? 4 : 5),
  });

  // ── 삼지 뇌창 · 삼지 낙뢰: 앞 세 곳에 차례로 벼락 → 세 자리가 빛줄기로 이어져 한 번 더 ──
  const tridentBolt = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.n = 0), (c.pts = []), X.snd("magic", 0.8); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (c.n < 3 && c.t > 0.25 + c.n * 0.15) {
        const i = c.n++, x = cx + d * (40 + i * B.step), gy = groundY(X, x, b.y - 6);
        c.pts.push([x, gy - 12]);
        flash(X, 0.25, (g, k) => { bolt(g, x, gy - 140, gy, 4 * (1 - k) + 1, 0xa878e0); bolt(g, x, gy - 140, gy, 1, 0xffffff); });
        X.W.hitRect(x - 14, gy - 70, 28, 70, new Set(), P(X, B.bolt, { knock: 40, stagger: 0.8 }, d));
        VFX.puff(sc, "spark", "arcane", x, gy - 6, 6), X.fx.shake(3), X.snd("lightning", 1 + i * 0.1);
      }
      if (c.n === 3 && !c.link && c.t > 0.85) {
        c.link = 1;
        const got = new Set();
        for (let i = 0; i < 2; i++) for (const t of onSeg(X, ...c.pts[i], ...c.pts[i + 1], 8)) got.add(t);
        for (const t of got) hit(X, t, P(X, B.link, { knock: 90, stagger: 0.7 }, d));
        flash(X, 0.3, (g, k) => { g.lineStyle(5 * (1 - k) + 1, 0xa878e0, 0.8 * (1 - k)).strokePoints(c.pts.map(([x, y]) => ({ x, y }))).lineStyle(1, 0xffffff, 1 - k).strokePoints(c.pts.map(([x, y]) => ({ x, y }))); });
        X.fx.shake(3), X.snd("crit", 1.3);
      }
      c.t > 1.1 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.25 ? 1 : c.t < 0.85 ? 2 : c.t < 0.95 ? 3 : 5),
  });

  // ── 군기창 · 군기 꽂기: 깃발을 앞 땅에 꽂으면 3초 동안 펄럭일 때마다 둘레를 치고 느리게, 끝에 크게 밀어냄 ──
  const warBanner = (F, B) => ({
    dur: 0.8,
    start(X, c) { X.snd("swing", 0.8); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (!c.plant && c.t > 0.3) {
        c.plant = 1;
        let x = p.cx + d * 30;
        const gy = groundY(X, x, b.y - 6), g = gfx(X, 20.4);
        let T = 0, next = 0.5;
        dust(sc, x, gy, 10), X.fx.shake(3), X.snd("thud", 0.9);
        addItem(X, {
          tick(dt) {
            T += dt, g.clear();
            const wv = Math.sin(T * 9);
            // 깃대 + 펄럭이는 붉은 깃발 (금빛 테)
            g.lineStyle(2, 0x6a4a2c, 1).lineBetween(x, gy, x, gy - 52).fillStyle(0xe0dcd4, 1).fillTriangle(x - 2, gy - 52, x + 2, gy - 52, x, gy - 58);
            const fx = (u, v) => [x + d * (2 + u * 24), gy - 50 + v * 18 + Math.sin(T * 9 + u * 3) * 3 * u];
            g.fillStyle(0xa01822, 1).beginPath();
            const pts = [fx(0, 0), fx(1, 0), fx(0.82, 0.5), fx(1, 1), fx(0, 1)];
            g.moveTo(...pts[0]); for (const q of pts.slice(1)) g.lineTo(...q); g.closePath().fillPath();
            g.lineStyle(1, 0xf0c050, 1).strokePoints(pts.map(([px, py]) => ({ x: px, y: py })), !0);
            g.lineStyle(1, 0xd8303a, 0.25 + 0.15 * wv).strokeCircle(x, gy - 20, B.r);
            if (T > next && T < B.time) {
              next += B.gap;
              X.W.hitRadius(x, gy - 20, B.r, new Set(), { ...P(X, B.pulse, { knock: 30, stagger: 0.3 }, d), status: SLOW(1) });
              VFX.puff(X.sc, "spark", "none", x, gy - 44, 3), X.snd("swing_quick", 0.8);
            }
            if (T >= B.time) {
              X.W.hitRadius(x, gy - 20, B.r + 10, new Set(), P(X, B.burst, { knock: 300, stagger: 1, arc: "heavy" }, d));
              flash(X, 0.3, (q, k) => q.lineStyle(4 * (1 - k) + 1, 0xf0c050, 1 - k).strokeCircle(x, gy - 20, B.r * (0.4 + k * 0.8)));
              X.fx.shake(5), X.snd("crit", 0.8);
              return !1;
            }
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.3 ? 1 : c.t < 0.4 ? 2 : c.t < 0.5 ? 3 : 5),
  });

  // ── 쇄창 · 꿰어 날기: 창날을 던져 앞 적을 땅에 꿰어 박고 (기절) → 사슬을 당겨 몸을 날려 짓밟음 ──
  const pinChain = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), (c.cf = { a: c.dir > 0 ? 0 : Math.PI, len: 12, lag: 0.002, slack: 0 }), (c.tg = front(X, c.dir, B.reach, 80)), X.snd("swing", 1.1); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 1) { const t = c.tg && !c.tg.dead ? c.tg : null, tx = t ? t.body.x - c.dir * 14 : c.tx; (b.vx = Math.sign(tx - X.p.cx) * B.fly), (b.vy = Math.min(b.vy, -30)); Math.abs(tx - X.p.cx) < 12 && ((c.ph = 2), (c.t2 = c.t)); c.t - c.t1 > 0.5 && ((c.ph = 2), (c.t2 = c.t)); }
      else (b.vx *= 0.6), (b.vy = Math.min(500, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20, t = c.tg && !c.tg.dead ? c.tg : null;
      if (c.ph === 0) {
        const k = Math.min(1, c.t / 0.2), far = t ? Math.abs(t.body.x - cx) : B.reach * 0.6;
        (c.cf.a = t ? Math.atan2(t.body.y - 8 - cy, t.body.x - cx) : d > 0 ? 0.3 : Math.PI - 0.3), (c.cf.len = 12 + (far - 12) * k);
        if (k >= 1) {
          (c.ph = t ? 1 : 3), (c.t1 = c.t), (c.tx = cx + d * far);
          if (t) hit(X, t, P(X, B.pin, { knock: 0, stagger: 1 }, d)), stun(t, B.stun), sparks(sc, t.body.x, t.body.y - 8, 6), X.snd("punch", 1);
          X.snd("swingHeavy", 1.2);
        }
      }
      if (c.ph === 1) { p.iframes = Math.max(p.iframes ?? 0, 0.06); t && ((c.cf.a = Math.atan2(t.body.y - 8 - cy, t.body.x - cx)), (c.cf.len = Math.max(10, Math.hypot(t.body.x - cx, t.body.y - 8 - cy)))); streak(sc, cx - d * 20, cy, cx, cy, 0xc4beb2, 1, 90); }
      if (c.ph === 2 && !c.stomp) {
        c.stomp = 1;
        const gy = groundY(X, cx + d * 8, b.y - 6);
        X.W.hitRect(cx - 26, gy - 40, 52, 42, new Set(), P(X, B.stomp, { knock: 180, stagger: 1, arc: "heavy" }, d));
        (b.vy = -220), dust(sc, cx, gy, 12), crackFx(sc, cx, gy, 14, d), X.fx.shake(6), X.fx.stop(0.08), X.snd("thud", 0.8), X.snd("crit", 1);
      }
      if (c.ph >= 2 || c.ph === 3) { c.t3 ??= c.t; const k = Math.min(1, (c.t - c.t3) / 0.25); (c.cf.len = c.cf.len * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.08 ? 0 : 1) : c.ph === 1 ? 2 : c.ph === 2 && c.t - c.t2 < 0.15 ? 3 : c.ph === 2 ? 4 : 5),
  });

  // ── 불꽃 투창 · 불꽃 투창: 높이 던져 앞 땅에 꽂으면 불기둥 → 땅을 따라 앞뒤로 번지는 불길 (투창은 되돌아옴) ──
  const flameJavelin = (F, B) => ({
    dur: 1.6,
    start(X, c) { c.tg = front(X, c.dir, B.range, 80); X.snd("swing", 0.9); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (!c.thrown && c.t > 0.22) {
        (c.thrown = 1), (p.wThrown = !0);
        const x1 = c.tg && !c.tg.dead ? c.tg.body.x : cx + d * B.range * 0.7, y1 = groundY(X, x1, b.y - 6) - 2;
        fly(X, {
          x: cx + d * 8, y: b.y - 34, x1, y1, time: 0.4, h: 60,
          draw: (g, x, y, a) => { spear(g, x, y, a, 28, 0x4a3020, 0xff8a30); Math.random() < 0.6 && VFX.puff(sc, "flame", "fire", x, y, 1); },
          on: (x, y) => {
            const gy = groundY(X, x, y - 4);
            X.W.hitRect(x - 16, gy - 70, 32, 70, new Set(), { ...P(X, B.pillar, { knock: 120, stagger: 0.9 }, d), status: BURN(B.burn) });
            flash(X, 0.5, (g, k) => { const h = 80 * Math.sin(Math.min(1, k * 2) * Math.PI * 0.5) * (1 - k * 0.5); g.fillStyle(0xff8a30, 0.6 * (1 - k)).fillRect(x - 8, gy - h, 16, h).fillStyle(0xfff0c0, 0.8 * (1 - k)).fillRect(x - 3, gy - h, 6, h); });
            for (let i = 0; i < 8; i++) VFX.puff(sc, "flame", "fire", x + rnd(-6, 6), gy - i * 8, 2);
            X.fx.shake(5), X.snd("fire", 0.8);
            // 땅을 따라 앞뒤로 번지는 불길 (마디마다 한 번)
            for (let s = 1; s <= B.spread; s++) for (const sg of [-1, 1]) X.sc.time.delayedCall(s * 90, () => {
              const fx = x + sg * s * 20, fy = groundY(X, fx, gy - 6);
              X.W.hitRect(fx - 10, fy - 24, 20, 26, new Set(), { ...P(X, B.fire, { knock: 0, stagger: 0.3 }, d), status: BURN(B.burn) });
              VFX.puff(sc, "flame", "fire", fx, fy - 4, 3);
            });
          },
        });
      }
      c.t > 0.22 + 0.4 + 0.35 && p.wThrown && ((p.wThrown = !1), X.snd("punch", 1.4));
      c.t > 1.1 && (c.done = !0);
    },
    end(X) { X.p.wThrown = !1; },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.22 ? 1 : c.t < 0.35 ? 2 : c.t < 0.97 ? 3 : 5),
  });

  // ── 회오리 창 · 회오리 창: 머리 위로 돌려 회오리를 앞으로 천천히 보내 가벼운 적을 휘말아 띄우고, 끝에 회오리째 꿰뚫음 ──
  const spiralSpear = (F, B) => ({
    dur: 1.6,
    start(X, c) { X.snd("swing", 1.4); },
    move: lock(0.5),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (!c.tw && c.t > 0.3) {
        const gy0 = groundY(X, cx + d * 24, b.y - 6), tw = (c.tw = { x: cx + d * 24, gy: gy0, T: 0, next: 0, end: 0 }), g = gfx(X, 20.7, 1);
        addItem(X, {
          tick(dt2) {
            tw.T += dt2, g.clear();
            if (tw.end || tw.T > B.life) return !1;
            !solid(X, tw.x + d * 10, tw.gy - 10) && (tw.x += d * B.speed * dt2);
            tw.gy = groundY(X, tw.x, tw.gy - 8);
            for (let i = 0; i < 7; i++) { const yy = tw.gy - i * 9, r = 6 + i * 3.2, ph = tw.T * 14 + i; g.lineStyle(1, i % 2 ? 0xc8f4e4 : 0x5ac0a0, 0.7).strokeEllipse(tw.x + Math.sin(ph) * 2, yy, r * 2, 5); }
            for (const t of alive(X)) if (Math.abs(t.body.x - tw.x) < 26 && t.body.y > tw.gy - 70 && isLight(X, t)) (t.body.x += (tw.x - t.body.x) * 0.2), (t.body.vy = -140), (t.body.vx = d * B.speed);
            if (tw.T > tw.next) { tw.next += B.gap; X.W.hitRect(tw.x - 24, tw.gy - 66, 48, 66, new Set(), P(X, B.spin, { knock: 0, stagger: 0.4 }, d)); Math.random() < 0.8 && VFX.puff(X.sc, "leaf", "wind", tw.x, tw.gy - rnd(0, 50), 1); }
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { tw.x -= S; },
        });
        X.snd("swing", 1.1);
      }
      if (c.tw && !c.stab && c.t > 0.3 + B.life * 0.85) {
        c.stab = 1;
        const cy = b.y - 22, x1 = c.tw.x;
        for (const t of onSeg(X, cx, cy, x1 + d * 20, c.tw.gy - 30, 14)) hit(X, t, P(X, B.stab, { knock: 260, stagger: 1, arc: "heavy" }, d));
        c.tw.end = 1;
        flash(X, 0.3, (g, k) => g.lineStyle(8 * (1 - k) + 1, 0xc8f4e4, 0.8 * (1 - k)).lineBetween(cx, cy, x1 + d * 20, c.tw.gy - 30).lineStyle(1, 0xffffff, 1 - k).lineBetween(cx, cy, x1 + d * 20, c.tw.gy - 30));
        SKF.thrust(sc, cx + d * 8, cy, Math.atan2(c.tw.gy - 30 - cy, x1 - cx), 40, { w: 4, d: 0.2, pal: PAL.wind });
        X.fx.shake(5), X.fx.stop(0.07), X.snd("crit", 1.2);
      }
      c.stab && c.t > 0.3 + B.life * 0.85 + 0.25 && (c.done = !0);
    },
    end(X, c) { c.tw && (c.tw.end = 1); },
    pose: (Fm, c) => spF(Fm, c.t < 0.3 ? 1 + (Math.floor(c.t / 0.08) % 2) : !c.stab ? 2 : c.t < 0.3 + B_SPI * 0.85 + 0.12 ? 4 : 5),
  });
  const B_SPI = 1.0;

  return { pikeWall, goedendag, figureEight, springSpear, atlatlVolley, spearBolt, moonSpade, tridentBolt, warBanner, pinChain, flameJavelin, spiralSpear };
}
