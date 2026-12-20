// 무기+무기 융합 형태 특수 11판 (12/13 밤, docs/plan/ww-remake-1213b.md): 주먹 줄 — 공중 연타 · 코앞 사격 · 갈고리 주먹 · 톱니 돌진 · 장심 폭발 · 부적 터뜨리기 · 거인 돌리기 · 분화권 · 돌풍 질주
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as FXL from "./fxline.js";
import * as SKF from "./skillfx.js";

const TAU = Math.PI * 2;
const STEEL = [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e];
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });
const BLEED = (p = 0.2, d = 4) => ({ type: "bleed", chance: 1, dur: d, power: p });

export function formSpecials11(H) {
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
  const punchFx = (X, x, y, big) => { sparks(X.sc, x, y, big ? 8 : 3), flash(X, 0.12, (g, k) => g.fillStyle(0xfaf4e8, 0.8 * (1 - k)).fillCircle(x, y, (big ? 10 : 5) * (0.5 + k))); };

  // ── 가시 철권 · 공중 연타: 쳐올려 띄우고 → 뒤따라 뛰어 허공에서 세 번 → 두 주먹으로 내리꽂음 ──
  const airJuggle = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.tg = front(X, c.dir, B.reach, 50)), (c.n = 0), X.snd("swing", 1.3); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 1) (b.vx = 0), (b.vy = Math.min(b.vy + 1500 * dt, c.n < 3 ? 40 : 700));
      else if (c.ph === 2) (b.vx *= 0.8), (b.vy = Math.max(b.vy, 650));
      else (b.vx *= 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, t = c.tg && !c.tg.dead ? c.tg : null;
      if (!c.up && c.t > 0.12) {
        c.up = 1;
        if (!t) { X.W.hitRect(boxF(cx, d, 0, 36), b.y - 40, 36, 40, new Set(), P(X, B.upper, { knock: 40, stagger: 0.6 }, d)); return; }
        (c.air = isLight(X, t)), hit(X, t, P(X, B.upper, { knock: 0, stagger: 1 }, d)), punchFx(X, t.body.x, t.body.y - 10, 1);
        c.air && ((t.body.vy = -B.up), (t.body.vx = d * 20), (b.vy = -B.jump), (c.ph = 1)), X.snd("swingHeavy", 1.2);
      }
      if (c.up && !t && c.t > 0.5) return void (c.done = !0);
      if (t && c.up && c.n < 3 && c.t > 0.32 + c.n * 0.12) {
        const i = c.n++;
        c.air && ((t.body.x = p.cx + d * 14), (t.body.vy = -40), (t.body.y = Math.min(t.body.y, b.y - 4)));
        hit(X, t, P(X, B.jab, { knock: 0, stagger: 0.6 }, d)), stun(t, 0.2);
        const [tx, ty] = cen(t);
        punchFx(X, tx - d * 4, ty, 0), X.snd("punch", 1.2 + i * 0.1);
      }
      if (t && c.n >= 3 && !c.slam && c.t > 0.75) {
        (c.slam = 1), (c.ph = c.air ? 2 : 0);
        c.air && (t.body.vy = 900);
        SKF.slash(sc, cx + d * 8, b.y - 20, 18, -1.6, 1.6, { w: 6, ry: 18, d: 0.18, pal: STEEL });
      }
      if (c.slam && !c.land && (c.ph === 0 || (c.t > 0.85 && b.y >= groundY(X, cx, b.y - 8) - 2) || c.t > 1.2)) {
        c.land = 1, (c.ph = 0);
        const gy = groundY(X, cx + d * 14, b.y - 6);
        X.W.hitRect(cx - 30, gy - 40, 60, 42, new Set(), P(X, B.slam, { knock: 120, stagger: 1, arc: "heavy" }, d));
        dust(sc, cx + d * 14, gy, 12), crackFx(sc, cx + d * 14, gy, 16, d), X.fx.shake(6), X.fx.stop(0.08), X.snd("crit", 0.8);
      }
      c.land && c.t > 1.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, !c.up ? 0 : c.n === 0 ? 1 : !c.slam ? 2 + (c.n % 2) : !c.land ? 4 : 5),
  });

  // ── 활팔찌 · 코앞 사격: 앞 적에게 뛰어들어 쳐올리고 → 뜬 적에게 아래에서 화살 셋 ──
  const pointBlank = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.tg = front(X, c.dir, B.reach, 60)), (c.n = 0), X.snd("dash", 1.1); },
    move(X, c, dt) {
      const b = X.p.body, t = c.tg && !c.tg.dead ? c.tg : null;
      if (!c.up && t && Math.abs(t.body.x - X.p.cx) > 18 && c.t < 0.3) b.vx = c.dir * B.dash;
      else b.vx *= 0.5;
      b.vy = Math.min(400, b.vy + 1500 * dt);
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, t = c.tg && !c.tg.dead ? c.tg : null;
      if (!c.up && (c.t > 0.3 || (t && Math.abs(t.body.x - cx) <= 18))) {
        (c.up = 1), (c.t1 = c.t);
        if (t) { hit(X, t, P(X, B.upper, { knock: 0, stagger: 1 }, d)), punchFx(X, t.body.x, t.body.y - 8, 1); isLight(X, t) && (t.body.vy = -B.up); }
        else X.W.hitRect(boxF(cx, d, 0, 30), b.y - 36, 30, 36, new Set(), P(X, B.upper, { knock: 60, stagger: 0.6 }, d));
        X.snd("punch", 0.9);
      }
      if (c.up && c.n < 3 && c.t > c.t1 + 0.15 + c.n * 0.1) {
        c.n++;
        const [tx, ty] = t ? cen(t) : [cx + d * 40, b.y - 50], x0 = cx + d * 6, y0 = b.y - 24;
        streak(sc, x0, y0, tx, ty, 0xe0dcd4, 2, 120), VFX.puff(sc, "spark", "none", tx, ty, 3);
        t ? hit(X, t, { ...P(X, B.arrow, { knock: 30, stagger: 0.5 }, d), critBonus: c.n === 3 ? 1 : 0 }) : X.W.hitRect(tx - 10, ty - 10, 20, 20, new Set(), P(X, B.arrow, { knock: 30, stagger: 0.5 }, d));
        X.snd("bow", 1.3 + c.n * 0.1);
      }
      c.n >= 3 && c.t > c.t1 + 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, !c.up ? (c.t < 0.1 ? 0 : 1) : c.n === 0 ? 2 : c.n < 3 ? 3 : c.t < c.t1 + 0.5 ? 4 : 5),
  });

  // ── 갈고리 쇠뇌권 · 갈고리 주먹: 갈고리를 쏘아 적·벽에 박고 → 밧줄 감아 날아가 → 주먹으로 크게 ──
  const hookZip = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), (c.hx = X.p.cx), (c.hy = X.p.body.y - 14), X.snd("shoot", 0.8); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 1) { const dx = c.ax - X.p.cx, dy = c.ay - (b.y - 20), L = Math.hypot(dx, dy) || 1; (b.vx = (dx / L) * B.fly), (b.vy = (dy / L) * B.fly - 40); }
      else (b.vx *= 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, g = (c.g ??= gfx(X, 20.9));
      g.clear();
      if (c.ph === 0) {
        c.hx += d * B.shot * dt;
        const far = Math.abs(c.hx - cx);
        const t = alive(X).find((o) => Math.abs(o.body.x - c.hx) < 10 && c.hy > o.body.y - o.body.h - 8 && c.hy < o.body.y + 4);
        if (t) (c.tg = t), (c.ph = 1), (c.t1 = c.t), hit(X, t, P(X, B.hook, { knock: 0, stagger: 1 }, d)), stun(t, 0.6), sparks(sc, c.hx, c.hy, 5), X.snd("punch", 1.3);
        else if (solid(X, c.hx, c.hy)) (c.ph = 1), (c.t1 = c.t), (c.hx -= d * 4), dust(sc, c.hx, c.hy, 4), X.snd("thud", 1.4);
        else if (far > B.range) (c.ph = 3), (c.t1 = c.t);
        if (c.ph === 1) (c.ax = c.hx - d * 14), (c.ay = c.hy);
      }
      if (c.ph === 1) {
        p.iframes = Math.max(p.iframes ?? 0, 0.06);
        const t = c.tg && !c.tg.dead ? c.tg : null;
        t && ((c.hx = t.body.x), (c.hy = t.body.y - t.body.h / 2), (c.ax = c.hx - d * 16), (c.ay = c.hy));
        streak(sc, cx - d * 14, b.y - 20, cx, b.y - 20, 0xc4beb2, 1, 80);
        if (Math.abs(c.ax - cx) < 14 || c.t - c.t1 > 0.6) {
          (c.ph = 2), (c.t2 = c.t);
          X.W.hitRect(boxF(cx, d, -4, 36), b.y - 40, 40, 42, new Set(), P(X, B.punch, { knock: 260, stagger: 1, arc: "heavy" }, d));
          punchFx(X, cx + d * 18, b.y - 20, 1), X.fx.shake(6), X.fx.stop(0.08), X.snd("crit", 0.9);
        }
      }
      if (c.ph === 3) { c.hx -= d * B.shot * dt; (c.hx - cx) * d < 8 && (c.done = !0); }
      if (c.ph === 2) c.t - c.t2 > 0.35 && (c.done = !0);
      else {
        // 밧줄 + 갈고리
        const x0 = cx + d * 8, y0 = b.y - 22;
        g.lineStyle(1, 0xc4b494, 1).lineBetween(x0, y0, c.hx, c.hy).fillStyle(0xe0dcd4, 1).fillTriangle(c.hx + d * 4, c.hy, c.hx - d * 2, c.hy - 4, c.hx - d * 2, c.hy + 4);
      }
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.06 ? 0 : 1) : c.ph === 1 ? 2 : c.ph === 2 ? (c.t - c.t2 < 0.12 ? 3 : 4) : 5),
  });

  // ── 톱니 너클 · 톱니 돌진: 톱니를 돌리며 밀고 나가 걸린 적을 끌며 갈아 피 → 크게 밀침 ──
  const sawRush = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.hs = new Map()), (c.carry = new Set()), X.snd("charge", 1.2); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t > 0.1 && c.t < 0.1 + B.time ? c.dir * B.spd : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, fx = cx + d * 20, fy = b.y - 20, g = (c.g ??= gfx(X, 21));
      g.clear();
      if (c.t > 0.1 && c.t < 0.1 + B.time) {
        for (const t of inBox(X, boxF(cx, d, 4, 24), b.y - 40, 24, 42)) {
          c.carry.add(t);
          const last = c.hs.get(t) ?? -9;
          c.t - last > B.every && (c.hs.set(t, c.t), hit(X, t, { ...P(X, B.grind, { knock: 0, stagger: 0.4 }, d), status: BLEED(B.bleed, 3) }), sparks(sc, fx, fy, 3), VFX.puff(sc, "blood", "none", t.body.x, t.body.y - 10, 1), X.snd("swing", 1.8));
        }
        for (const t of c.carry) !t.dead && isLight(X, t) && ((t.body.x = cx + d * 24), (t.body.vx = d * B.spd), (t.body.vy = 0));
        const a = c.t * 40;
        for (let i = 0; i < 10; i++) { const q = a + (i / 10) * TAU; g.fillStyle(i % 2 ? 0xfaf4e8 : 0x787470, 1).fillRect(fx + Math.cos(q) * 9 - 1, fy + Math.sin(q) * 9 - 1, 2, 2); }
        Math.random() < dt * 30 && sparks(sc, fx + d * 4, fy + 4, 1);
      } else if (c.t >= 0.1 + B.time && !c.push) {
        c.push = 1, g.clear();
        X.W.hitRect(boxF(cx, d, 0, 34), b.y - 40, 34, 42, new Set(), P(X, B.push, { knock: 320, stagger: 1, arc: "heavy" }, d));
        for (const t of c.carry) t.dead || ((t.body.vx = d * 340), (t.body.vy = -160));
        punchFx(X, fx, fy, 1), X.fx.shake(5), X.snd("crit", 1);
      }
      c.push && c.t > 0.1 + B.time + 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : !c.push ? 1 + (Math.floor(c.t / 0.08) % 2) : c.t < 0.2 + B_SR ? 4 : 5),
  });
  const B_SR = 0.6;

  // ── 마력 장갑 · 장심 폭발: 손바닥에 모았다가 밀어 냄 → 부채꼴 마력 물결 (가까울수록 셈 · 잠시 기절) ──
  const palmBurst = (F, B) => ({
    dur: 1.2,
    start(X, c) { X.snd("magic", 0.7); },
    move: lock(0.4),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, px = cx + d * 14, py = b.y - 22;
      if (c.t < 0.4) {
        Math.random() < dt * 40 && (() => { const q = Math.random() * TAU, r = 24; VFX.puff(sc, "star", "arcane", px + Math.cos(q) * r, py + Math.sin(q) * r, 1); })();
        const g = (c.g ??= gfx(X, 21, 1)), k = c.t / 0.4;
        g.clear().fillStyle(0xa878e0, 0.4).fillCircle(px, py, 3 + k * 6).fillStyle(0xfff4ff, 0.9).fillCircle(px, py, 1 + k * 3);
      } else if (!c.boom) {
        c.boom = 1, c.g?.destroy(), (c.g = null);
        for (const t of alive(X)) {
          const [tx, ty] = cen(t), dx = tx - px, dy = ty - py, L = Math.hypot(dx, dy), a = Math.atan2(dy, dx * d);
          if (L > B.range || Math.abs(a) > 0.65 || dx * d < -6) continue;
          const near = 1 - L / B.range;
          hit(X, t, P(X, B.burst * (1 + near * B.near), { knock: 200 + near * 260, stagger: 1 }, d)), stun(t, B.stun * (0.4 + near * 0.6));
          (t.body.vx = d * (220 + near * 260)), isLight(X, t) && (t.body.vy = -120 - near * 120);
        }
        flash(X, 0.4, (g, k) => {
          const R = B.range * (0.2 + k * 0.8), a0 = d > 0 ? -0.65 : Math.PI - 0.65, a1 = a0 + 1.3;
          g.lineStyle(4 * (1 - k) + 1, 0xa878e0, 0.9 * (1 - k)).beginPath().arc(px, py, R, a0, a1).strokePath();
          g.lineStyle(2, 0xfff4ff, 0.8 * (1 - k)).beginPath().arc(px, py, R * 0.8, a0 + 0.1, a1 - 0.1).strokePath();
        });
        VFX.puff(sc, "wisp", "arcane", px + d * 20, py, 10), X.fx.shake(5), X.fx.stop(0.06), X.snd("explode", 1.3);
      }
      c.t > 0.8 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < 0.4 ? 1 : c.t < 0.5 ? 3 : c.t < 0.65 ? 4 : 5),
  });

  // ── 부적 권갑 · 부적 터뜨리기: 걸어가며 네 번 → 맞은 적마다 부적 한 장 → 주먹 쥐어 한꺼번에 (많을수록 크게) ──
  const sealBurst = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.n = 0), (c.tags = new Map()), X.snd("swing", 1.3); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.n < 4 && c.t > 0.1 ? c.dir * B.walk : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, g = (c.g ??= gfx(X, 21));
      if (c.n < 4 && c.t > 0.15 + c.n * 0.18) {
        const i = c.n++;
        for (const t of inBox(X, boxF(cx, d, 0, 32), b.y - 40, 32, 42)) hit(X, t, P(X, B.jab, { knock: 10, stagger: 0.5 }, d)), c.tags.set(t, (c.tags.get(t) ?? 0) + 1);
        punchFx(X, cx + d * 20, b.y - 22 + (i % 2 ? 4 : -4), 0), X.snd("punch", 1.1 + i * 0.08);
      }
      g.clear();
      if (!c.boom) for (const [t, n] of c.tags) { if (t.dead) continue; const [tx, ty] = cen(t); for (let k = 0; k < n; k++) { const x = tx - 6 + k * 4, y = ty - 4 + (k % 2) * 4; g.fillStyle(0xf0e6cc, 1).fillRect(x, y, 3, 6).fillStyle(0xa8443a, 1).fillRect(x + 1, y + 1, 1, 4); } }
      if (c.n >= 4 && !c.boom && c.t > 0.15 + 4 * 0.18 + 0.2) {
        c.boom = 1;
        for (const [t, n] of c.tags) {
          if (t.dead) continue;
          const [tx, ty] = cen(t), r = 10 + n * 6;
          hit(X, t, P(X, B.boom * n, { knock: 60 + n * 40, stagger: 1 }, d)), X.W.hitRadius(tx, ty, r, new Set([t]), P(X, B.boom * n * 0.4, { knock: 80, stagger: 0.6 }, d));
          flash(X, 0.3, (gg, k) => gg.fillStyle(0xff8a50, 0.6 * (1 - k)).fillCircle(tx, ty, r * (0.4 + k * 0.6)).lineStyle(2, 0xf0e6cc, 1 - k).strokeCircle(tx, ty, r));
          VFX.puff(sc, "ember", "fire", tx, ty, 3 + n * 2);
        }
        X.fx.shake(3 + c.tags.size * 2), X.snd("explode", 1.1);
      }
      c.boom && c.t > 1.4 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.n < 4 ? 1 + (c.n % 2) : !c.boom ? 3 : c.t < 1.2 ? 4 : 5),
  });

  // ── 사슬 주먹 · 거인 돌리기: 쇠 주먹으로 움켜쥐고 → 몸 둘레로 두 바퀴 휘둘러 → 앞으로 내던짐 ──
  const giantSwing = (F, B) => ({
    dur: 2.2,
    start(X, c) { (c.ph = 0), (c.cf = { a: c.dir > 0 ? 0 : Math.PI, len: 12, lag: 0.002, slack: 0 }), (c.tg = front(X, c.dir, B.reach, 70)), (c.hs = new Map()), X.snd("swing", 1.2); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 26, t = c.tg && !c.tg.dead ? c.tg : null;
      if (c.ph === 0) {
        const far = t ? Math.abs(t.body.x - cx) : B.reach * 0.6, k = Math.min(1, c.t / 0.2);
        (c.cf.a = d > 0 ? 0.1 : Math.PI - 0.1), (c.cf.len = 12 + (far - 12) * k);
        if (k >= 1) {
          (c.t1 = c.t), (c.ph = !t ? 4 : isLight(X, t) ? 1 : 3);
          t && (hit(X, t, P(X, B.grab, { knock: 0, stagger: 1 }, d)), punchFx(X, t.body.x, t.body.y - 10, 0), X.snd("punch", 1));
        }
      }
      if (c.ph === 1 && t) {
        const u = Math.min(1, (c.t - c.t1) / B.time), a = (d > 0 ? 0 : Math.PI) - d * u * TAU * 2, L = B.len;
        const tx = cx + Math.cos(a) * L, ty = Math.min(cy + Math.sin(a) * 18 + t.body.h / 2, b.y - 2);
        (t.body.x = tx), (t.body.y = ty), (t.body.vx = 0), (t.body.vy = 0), stun(t, 0.2);
        (c.cf.a = Math.atan2(ty - t.body.h / 2 - cy, tx - cx)), (c.cf.len = L);
        p.facing = Math.cos(a) >= 0 ? 1 : -1;
        for (const o of alive(X)) { if (o === t) continue; const [ox, oy] = cen(o), last = c.hs.get(o) ?? -9; c.t - last > B.time / 2 && Math.hypot(ox - tx, oy - (ty - t.body.h / 2)) < 18 + o.body.h * 0.3 && (c.hs.set(o, c.t), hit(X, o, P(X, B.bash, { knock: 200, stagger: 1 }, Math.sign(ox - cx) || d)), hit(X, t, P(X, B.bash * 0.5, { knock: 0, stagger: 0.4 }, d)), punchFx(X, ox, oy, 1), X.snd("thud", 1)); }
        streak(sc, tx, ty - 10, tx - Math.cos(a + Math.PI / 2) * d * 12, ty - 10, 0xc4beb2, 1, 60);
        if (u >= 1) { (c.ph = 2), (c.t2 = c.t), (p.facing = d), (t.body.vx = d * B.throw), (t.body.vy = -260), hit(X, t, P(X, B.toss, { knock: 0, stagger: 1, arc: "heavy" }, d)), X.fx.shake(5), X.snd("swingHeavy", 0.8); }
      }
      if (c.ph === 3 && t) {
        // 무거운 적: 끌어당겨 때림
        (t.body.vx = (cx + d * 20 - t.body.x) * 6), (c.cf.len = Math.max(12, Math.abs(t.body.x - cx))), (c.cf.a = d > 0 ? 0.1 : Math.PI - 0.1);
        if (c.t - c.t1 > 0.4) { (c.ph = 2), (c.t2 = c.t), hit(X, t, P(X, B.toss, { knock: 160, stagger: 1, arc: "heavy" }, d)), punchFx(X, t.body.x, t.body.y - 12, 1), X.fx.shake(5), X.snd("crit", 0.9); }
      }
      if ((c.ph === 1 || c.ph === 3) && !t) (c.ph = 2), (c.t2 = c.t);
      if (c.ph === 2 || c.ph === 4) { c.t2 ??= c.t; const k = Math.min(1, (c.t - c.t2) / 0.25); (c.cf.len = c.cf.len * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.08 ? 0 : 1) : c.ph === 1 ? 2 + (Math.floor((c.t - c.t1) / 0.15) % 2) : c.ph === 3 ? 3 : c.t - (c.t2 ?? 0) < 0.15 ? 4 : 5),
  });

  // ── 분화 건틀릿 · 분화권: 땅을 내리치면 앞으로 한 걸음씩 불기둥 넷 (위 적을 띄우고 태움 · 벽에서 멈춤) ──
  const eruptionFist = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.n = 0), X.snd("swingHeavy", 1); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (!c.hitG && c.t > 0.25) {
        (c.hitG = 1), (c.reach = wallAt(X, cx, b.y - 10, d, 24 + 4 * B.step)), (c.x0 = cx);
        const gy = groundY(X, cx + d * 12, b.y - 6);
        dust(sc, cx + d * 12, gy, 8), crackFx(sc, cx + d * 12, gy, 14, d), X.fx.shake(4), X.snd("thud", 0.8);
      }
      if (c.hitG && c.n < 4 && c.t > 0.3 + c.n * 0.14) {
        const i = c.n++, off = 24 + i * B.step;
        if (off > c.reach) return void (c.n = 4);
        const x = c.x0 + d * off, gy = groundY(X, x, b.y - 10);
        X.W.hitRect(x - 12, gy - 60, 24, 62, new Set(), { ...P(X, B.pillar * (1 + i * 0.15), { knock: 20, stagger: 0.8 }, d), status: BURN(B.burn, 3) });
        for (const t of inBox(X, x - 12, gy - 60, 24, 62)) isLight(X, t) && (t.body.vy = -B.lift);
        flash(X, 0.5, (g, k) => {
          const h = 60 * Math.min(1, k * 4) * (1 - Math.max(0, k - 0.6) / 0.4), w = 10 * (1 - k * 0.4);
          g.fillStyle(0xc04a18, 0.8).fillRect(x - w, gy - h, w * 2, h).fillStyle(0xff8a30, 0.9).fillRect(x - w * 0.6, gy - h * 0.95, w * 1.2, h * 0.95).fillStyle(0xfff0c0, 0.9).fillRect(x - w * 0.25, gy - h * 0.85, w * 0.5, h * 0.85);
        });
        VFX.puff(sc, "flame", "fire", x, gy - 20, 6), VFX.puff(sc, "ember", "fire", x, gy - 50, 4), dust(sc, x, gy, 4), X.fx.shake(3), X.snd("fire", 0.9 + i * 0.1);
      }
      c.t > 1.1 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.25 ? 1 : c.t < 0.4 ? 3 : c.t < 0.9 ? 4 : 5),
  });

  // ── 돌풍 너클 · 돌풍 질주: 앞으로 세 번 내달리며 지르고 (무적) → 돌아서며 돌풍으로 밀어냄 ──
  const galeDash = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.n = 0), (c.run = 0), X.snd("wind", 1.2); },
    move(X, c, dt) {
      const b = X.p.body;
      c.run ? ((b.vx = c.dir * B.spd), (b.vy = 0)) : ((b.vx *= 0.4), (b.vy = Math.min(400, b.vy + 1500 * dt)));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      const T0 = 0.1, seg = B.dash + 0.1;
      if (c.n < 3 && c.t > T0 + c.n * seg) { c.n++, (c.run = 1), (c.x0 = cx), (c.hs = new Set()), X.snd("dash", 1.2 + c.n * 0.1); }
      if (c.run) {
        p.iframes = Math.max(p.iframes ?? 0, 0.08);
        X.W.hitRect(Math.min(c.x0, cx) - 10, b.y - 40, Math.abs(cx - c.x0) + 20, 42, c.hs, P(X, B.jab, { knock: 30, stagger: 0.6 }, d));
        streak(sc, cx - d * 30, b.y - 20, cx, b.y - 20, 0xc8f4e4, 2, 90), VFX.puff(sc, "leaf", "wind", cx - d * 10, b.y - 10, 1);
        (c.t > T0 + (c.n - 1) * seg + B.dash || solid(X, cx + d * 12, b.y - 20)) && ((c.run = 0), punchFx(X, cx + d * 16, b.y - 20, 0));
      }
      if (c.n >= 3 && !c.run && !c.gust) {
        c.gust = 1, (p.facing = -d);
        X.W.hitRect(boxF(cx, -d, 0, B.gw), b.y - 44, B.gw, 46, new Set(), P(X, B.gust, { knock: 320, stagger: 1 }, -d));
        for (const t of inBox(X, boxF(cx, -d, 0, B.gw), b.y - 44, B.gw, 46)) (t.body.vx = -d * (isLight(X, t) ? 380 : 120)), isLight(X, t) && (t.body.vy = -140);
        flash(X, 0.35, (g, k) => { for (let i = 0; i < 4; i++) g.lineStyle(2, 0xc8f4e4, 0.8 * (1 - k)).lineBetween(cx - d * (10 + k * B.gw), b.y - 36 + i * 9, cx - d * (30 + k * B.gw), b.y - 36 + i * 9); });
        VFX.puff(sc, "leaf", "wind", cx - d * 30, b.y - 20, 10), X.fx.shake(4), X.snd("crit", 1.2);
      }
      c.gust && c.t > T0 + 3 * seg + 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : !c.gust ? (c.run ? 1 + (c.n % 2) : 3) : 4 + (c.t > 1.2 ? 1 : 0)),
  });

  return { airJuggle, pointBlank, hookZip, sawRush, palmBurst, sealBurst, giantSwing, eruptionFist, galeDash };
}
