// 무기+무기 융합 형태 특수 15판 (12/13 밤, docs/plan/ww-remake-1213b.md): 마도서 · 사슬낫 · 용암검 · 폭풍 깃털 줄 — 유령 기사 · 책장 회오리 · 불 글씨 고리 · 바람 정령 · 사슬 그물 · 불의 원 · 그네 도약 · 용암 강 · 불 회오리 · 천둥새 비상
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as FXL from "./fxline.js";
import * as SKF from "./skillfx.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });
const GHOST = [0xeaf6ff, 0xb8dcff, 0x6ab0d8, 0x2e5a80, 0x162a40];

export function formSpecials15(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, VFX, streak, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const inBox = (X, x, y, w, h) => alive(X).filter((t) => t.body.x + 6 > x && t.body.x - 6 < x + w && t.body.y > y && t.body.y - t.body.h < y + h);
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.8, add = 0) => { const g = FXL.g(X.sc).setDepth(depth); add && g.setBlendMode(1); return g; };
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };
  const near = (X, x, y, r) => { let best = null, bd = r; for (const t of alive(X)) { const [tx, ty] = cen(t), L = Math.hypot(tx - x, ty - y); L < bd && ((bd = L), (best = t)); } return best; };
  const timed = (X, life, tick, shift, add = 0) => { const g = gfx(X, 20.9, add); let T = 0; addItem(X, { tick(dt) { T += dt; g.clear(); return tick(g, T, dt) !== !1 && T < life; }, kill() { g.destroy(); }, shift: shift ?? (() => {}) }); };
  // 작은 탄 하나 (직선 · 맞으면 사라짐)
  const bolt = (X, x, y, a, spd, life, onHit, draw) => {
    let T = 0;
    timed(X, life, (g, t, dt) => {
      T = t, (x += Math.cos(a) * spd * dt), (y += Math.sin(a) * spd * dt);
      draw(g, x, y);
      for (const o of alive(X)) { const [ox, oy] = cen(o); if (Math.abs(ox - x) < 8 && Math.abs(oy - y) < 6 + o.body.h / 2) return onHit(o, x, y), !1; }
      return !solid(X, x, y);
    }, (S) => (x -= S), 1);
    return T;
  };

  // ── 대마법서 · 유령 기사: 푸른 유령 기사가 앞으로 내달리며 세 번 크게 베고 사라짐 ──
  const summonKnight = (F, B) => ({
    dur: 0.9,
    start(X, c) { X.snd("magic", 0.6); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.3 && !c.set) {
        c.set = 1;
        let x = p.cx + d * 14, n = 0;
        const y0 = p.body.y;
        VFX.puff(sc, "mist", "none", x, y0 - 16, 10);
        timed(X, B.life, (g, T, dt) => {
          const gy = groundY(X, x, y0 - 10), run = T > 0.2 && n < 3;
          run && !solid(X, x + d * 12, gy - 16) && (x += d * B.spd * dt);
          const a = Math.min(1, T / 0.2) * (T > B.life - 0.3 ? (B.life - T) / 0.3 : 1), bob = Math.sin(T * 10) * 1;
          // 몸 · 투구 · 망토 · 큰 칼 (반투명 푸른빛)
          g.fillStyle(0x2e5a80, 0.45 * a).fillTriangle(x - d * 10, gy, x + d * 2, gy - 26, x + d * 4, gy);
          g.fillStyle(0x6ab0d8, 0.6 * a).fillRect(x - 5, gy - 26 + bob, 10, 18).fillStyle(0xb8dcff, 0.7 * a).fillRect(x - 4, gy - 34 + bob, 8, 8).fillStyle(0xeaf6ff, 0.9 * a).fillRect(x + d * 1, gy - 31 + bob, d * 3, 1);
          g.fillStyle(0x6ab0d8, 0.5 * a).fillRect(x - 4, gy - 8, 3, 8).fillRect(x + 1, gy - 8, 3, 8);
          const sw = n < 3 ? Math.sin(T * 14) : 0;
          g.lineStyle(3, 0xeaf6ff, 0.8 * a).lineBetween(x + d * 4, gy - 20, x + d * (14 + sw * 6), gy - 36 + sw * 20);
          if (n < 3 && T > 0.3 + n * B.gap) {
            n++;
            X.W.hitRect(d > 0 ? x : x - 40, gy - 44, 40, 46, new Set(), P(X, B.cut * (n === 3 ? 1.6 : 1), { knock: n === 3 ? 220 : 60, stagger: 1 }, d));
            SKF.slash(sc, x + d * 10, gy - 22, 24, d > 0 ? -1.6 : Math.PI + 1.6, d > 0 ? 1.0 : Math.PI - 1.0, { w: 6, ry: 22, d: 0.2, pal: GHOST });
            X.snd(n === 3 ? "crit" : "swingHeavy", 1.2), n === 3 && X.fx.shake(4);
          }
          Math.random() < 0.3 && VFX.puff(sc, "mist", "none", x - d * 6, gy - 10, 1);
        }, (S) => (x -= S), 1);
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.3 ? 1 : c.t < 0.4 ? 3 : c.t < 0.55 ? 4 : 5),
  });

  // ── 사슬 마도서 · 책장 회오리: 책을 머리 위로 1.5초 돌림 → 책장이 소용돌이로 사방에 흩어져 벰 ──
  const pageCyclone = (F, B) => ({
    dur: 2.0,
    start(X, c) { (c.cf = { a: -Math.PI / 2, len: 26, lag: 0.003, slack: 0 }), (c.n = 0), X.snd("magic", 1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, d = c.dir, cx = p.cx, cy = b.y - 34;
      if (c.t < B.time) {
        const a = c.t * B.spin * d - Math.PI / 2;
        (c.cf.a = Math.sin(a) * 0.6 - Math.PI / 2 + Math.cos(a) * 1.2), (c.cf.len = 26);
        const hx = cx + Math.cos(a) * 26, hy = cy + Math.sin(a) * 8;
        if (c.t > c.n * B.every) {
          c.n++;
          const q = a + Math.PI / 2 * d, hs = new Set();
          let x = hx, y = hy, r = 0;
          timed(X, 0.7, (g, T, dt) => {
            r += dt * 3;
            const qq = q + r * d;
            (x += Math.cos(qq) * B.spd * dt), (y += Math.sin(qq) * B.spd * dt * 0.7);
            g.fillStyle(0xf0e6cc, 1).fillRect(x - 2, y - 1.5, 4, 3).fillStyle(0x6a4a2a, 1).fillRect(x - 1, y - 0.5, 2, 1);
            for (const t of alive(X)) { const [tx, ty] = cen(t); !hs.has(t) && Math.abs(tx - x) < 8 && Math.abs(ty - y) < 6 + t.body.h / 2 && (hs.add(t), hit(X, t, P(X, B.page, { knock: 30, stagger: 0.3 }, Math.sign(tx - cx) || d))); }
            return !solid(X, x, y);
          }, (S) => (x -= S));
          X.snd("swing", 1.8);
        }
      } else { c.t3 ??= c.t; const k = Math.min(1, (c.t - c.t3) / 0.25); (c.cf.len = 26 * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.t < B_PC ? 1 + (Math.floor(c.t / 0.15) % 3) : 5),
  });
  const B_PC = 1.5;

  // ── 화염의 서 · 불 글씨 고리: 둘레에 불 글씨 여덟 → 고리가 돌며 차례로 바깥으로 불덩이 ──
  const fireScript = (F, B) => ({
    dur: 2.0,
    start(X, c) { (c.n = 0), X.snd("fire", 0.8); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, ox = p.cx, oy = p.body.y - 22, g = (c.g ??= gfx(X, 21, 1)), rot = c.t * 2.5;
      g.clear();
      const k = Math.min(1, c.t / 0.3);
      for (let i = c.n; i < 8; i++) { const q = rot + (i / 8) * TAU, x = ox + Math.cos(q) * B.r * k, y = oy + Math.sin(q) * B.r * 0.7 * k; g.fillStyle(0xff8a30, 0.9).fillRect(x - 2, y - 3, 4, 6).fillStyle(0xfff0c0, 1).fillRect(x - 1, y - 2, 1, 4).fillRect(x, y - 1, 2, 1); }
      if (c.t > 0.4 && c.n < 8 && c.t > 0.4 + c.n * B.gap) {
        const i = c.n++, q = rot + (i / 8) * TAU, x = ox + Math.cos(q) * B.r, y = oy + Math.sin(q) * B.r * 0.7;
        bolt(X, x, y, q, B.spd, 0.9, (t, bx, by) => { hit(X, t, { ...P(X, B.ball, { knock: 80, stagger: 0.5 }, Math.cos(q) >= 0 ? 1 : -1), status: BURN(B.burn, 3) }), VFX.puff(sc, "flame", "fire", bx, by, 4); }, (gg, bx, by) => { gg.fillStyle(0xc04a18, 0.8).fillCircle(bx, by, 4).fillStyle(0xffd890, 1).fillCircle(bx, by, 2); Math.random() < 0.3 && VFX.puff(sc, "ember", "fire", bx, by, 1); });
        X.snd("fire", 1.2 + i * 0.05);
      }
      c.n >= 8 && c.t > 0.4 + 8 * B.gap + 0.2 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < 0.4 ? 1 : c.n < 8 ? 2 + (c.n % 2) : 5),
  });

  // ── 바람의 서 · 바람 정령: 4초 동안 어깨 위를 떠다니며 가장 가까운 적에게 돌풍 탄 ──
  const windSpirit = (F, B) => ({
    dur: 0.7,
    start(X, c) { X.snd("wind", 1.1); },
    move: lock(0.4),
    tick(X, c) {
      const sc = X.sc;
      if (c.t > 0.25 && !c.set) {
        c.set = 1;
        let cd = 0.2;
        timed(X, B.life, (g, T, dt) => {
          const x = X.p.cx - X.p.facing * 10 + Math.sin(T * 3) * 4, y = X.p.body.y - 46 + Math.sin(T * 5) * 3;
          cd -= dt;
          // 정령: 흰 바람 머리 + 소용돌이 꼬리
          g.fillStyle(0xc8f4e4, 0.6).fillCircle(x, y, 6).fillStyle(0xf0fff8, 0.9).fillCircle(x, y - 1, 3.5).fillStyle(0x2a7a68, 1).fillRect(x - 2, y - 2, 1, 1).fillRect(x + 1, y - 2, 1, 1);
          for (let i = 0; i < 6; i++) { const q = T * 8 + i * 0.7; g.fillStyle(0x5ac0a0, 0.7 - i * 0.1).fillCircle(x + Math.cos(q) * (3 + i), y + 5 + i * 2, 2 - i * 0.2); }
          const tg = near(X, x, y, B.range);
          if (tg && cd <= 0) {
            cd = B.rate;
            const [tx, ty] = cen(tg), a = Math.atan2(ty - y, tx - x);
            bolt(X, x, y, a, 420, 0.7, (t, bx, by) => { hit(X, t, P(X, B.gust, { knock: 160, stagger: 0.5 }, Math.cos(a) >= 0 ? 1 : -1)), VFX.puff(sc, "leaf", "wind", bx, by, 3); }, (gg, bx, by) => gg.fillStyle(0xc8f4e4, 0.7).fillCircle(bx, by, 3).fillStyle(0xf0fff8, 1).fillCircle(bx, by, 1.5));
            X.snd("wind", 1.6);
          }
        }, null, 1);
        VFX.puff(sc, "leaf", "wind", X.p.cx, X.p.body.y - 40, 8);
      }
      c.t > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.25 ? 1 : c.t < 0.35 ? 3 : c.t < 0.5 ? 4 : 5),
  });

  // ── 쌍 사슬낫 · 사슬 그물: 그물처럼 펼쳐 던져 안의 적을 묶고 → 한꺼번에 끌어와 → 크게 벰 ──
  const chainNet = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.ph = 0), (c.cf = { a: c.dir > 0 ? 0 : Math.PI, len: 12, lag: 0.002, slack: 0 }), (c.caught = []), X.snd("swing", 1.1); },
    move: lock(0.4),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, g = (c.g ??= gfx(X, 20.9));
      g.clear();
      if (c.ph === 0) {
        const k = Math.min(1, c.t / 0.3), far = 14 + (B.reach - 14) * k;
        (c.cf.a = d > 0 ? -0.1 : Math.PI + 0.1), (c.cf.len = far);
        if (k >= 1) {
          (c.ph = 1), (c.t1 = c.t);
          c.caught = inBox(X, d > 0 ? cx + B.reach - B.w : cx - B.reach, b.y - 50, B.w, 54);
          for (const t of c.caught) hit(X, t, P(X, B.net, { knock: 0, stagger: 1 }, d)), stun(t, B.pullT + 0.4);
          X.snd("punch", 1);
        }
        c.nx = cx + d * far;
      }
      if (c.ph === 1) {
        const u = Math.min(1, (c.t - c.t1) / B.pullT), nx = cx + d * (B.reach - (B.reach - 24) * u);
        c.nx = nx, (c.cf.len = Math.abs(nx - cx));
        for (const t of c.caught) if (!t.dead) { const w = isLight(X, t) ? 1 : 0.3; (t.body.x += (nx + d * 6 - t.body.x) * Math.min(1, dt * 12) * w), (t.body.vx = 0); }
        u >= 1 && ((c.ph = 2), (c.t2 = c.t));
      }
      if (c.ph <= 1) {
        // 그물: 사슬 격자
        const x1 = c.nx, top = b.y - 48;
        for (let i = 0; i <= 4; i++) { const yy = top + i * 12; g.lineStyle(1, 0x9e998e, 1).lineBetween(x1 - 4, yy, x1 + 4, yy + 6); }
        g.lineStyle(1.5, 0x787470, 1).lineBetween(x1, top, x1, b.y);
      }
      if (c.ph === 2 && !c.cut) {
        c.cut = 1;
        X.W.hitRect(d > 0 ? cx - 6 : cx - 50, b.y - 46, 56, 48, new Set(), P(X, B.reap, { knock: 220, stagger: 1, arc: "heavy" }, d));
        SKF.slash(sc, cx + d * 8, b.y - 22, 30, d > 0 ? -1.8 : Math.PI + 1.8, d > 0 ? 1.0 : Math.PI - 1.0, { w: 7, ry: 24, d: 0.24 });
        X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.9);
      }
      if (c.ph === 2) { const k = Math.min(1, (c.t - c.t2) / 0.25); (c.cf.len = 24 * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.ph === 1 ? 2 : c.t - c.t2 < 0.12 ? 3 : c.t - c.t2 < 0.25 ? 4 : 5),
  });

  // ── 불사슬 · 불의 원: 추를 몸 둘레로 2초 돌려 불 고리 — 닿는 적을 태우며 바깥으로 튕김 ──
  const fireCircle = (F, B) => ({
    dur: 2.4,
    start(X, c) { (c.cf = { a: 0, len: B.r, lag: 0.002, slack: 0 }), (c.hs = new Map()), X.snd("fire", 0.9); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20, g = (c.g ??= gfx(X, 20.6, 1));
      g.clear();
      if (c.t < B.time) {
        const a = c.t * B.spin * d;
        (c.cf.a = a), (c.cf.len = B.r);
        const k = Math.min(1, c.t / 0.3);
        for (let i = 0; i < 24; i++) { const q = (i / 24) * TAU + c.t * 3, x = cx + Math.cos(q) * B.r, y = cy + Math.sin(q) * B.r * 0.55, f = 4 + Math.sin(c.t * 20 + i) * 2; g.fillStyle(0xc04a18, 0.6 * k).fillTriangle(x - 3, y + 2, x + 3, y + 2, x, y - f - 2).fillStyle(0xffd890, 0.8 * k).fillTriangle(x - 1.5, y + 2, x + 1.5, y + 2, x, y - f); }
        for (const t of alive(X)) {
          const [tx, ty] = cen(t), L = Math.hypot(tx - cx, (ty - cy) / 0.55);
          if (Math.abs(L - B.r) > 10 + t.body.h * 0.3 && L > B.r) continue;
          const l = c.hs.get(t) ?? -9, s = Math.sign(tx - cx) || 1;
          c.t - l > B.every && (c.hs.set(t, c.t), hit(X, t, { ...P(X, B.burnHit, { knock: 200, stagger: 0.6 }, s), status: BURN(B.burn, 3) }), (t.body.vx = s * (isLight(X, t) ? 300 : 100)), VFX.puff(sc, "flame", "fire", tx, ty, 3));
        }
      } else { c.t3 ??= c.t; const k = Math.min(1, (c.t - c.t3) / 0.25); (c.cf.len = B.r * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < B_FC ? 1 + (Math.floor(c.t / 0.12) % 3) : 5),
  });
  const B_FC = 2.0;

  // ── 돌풍 사슬 · 그네 도약: 앞 위 허공에 갈고리 → 그네처럼 날며 걷어차고 → 놓고 앞으로 내려섬 (무적) ──
  const swingLeap = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), (c.cf = { a: c.dir > 0 ? -0.9 : Math.PI + 0.9, len: 12, lag: 0.002, slack: 0 }), (c.hs = new Set()), X.snd("swing", 1.3); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 1) {
        const u = Math.min(1, (c.t - c.t1) / B.time), q = -c.dir * (B.arc * (1 - 2 * u)), x = c.ax + Math.sin(q) * -c.L, y = c.ay + Math.cos(q) * c.L;
        (b.vx = (x - X.p.cx) / Math.max(dt, 1e-3)), (b.vy = (y - (b.y - 20)) / Math.max(dt, 1e-3));
        (b.vx = Math.max(-900, Math.min(900, b.vx))), (b.vy = Math.max(-900, Math.min(900, b.vy)));
      } else if (c.ph === 2) (b.vx = c.dir * 220), (b.vy = Math.min(500, b.vy + 1500 * dt));
      else (b.vx *= 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      if (c.ph === 0) {
        const k = Math.min(1, c.t / 0.2);
        (c.ax = cx + d * B.fwd), (c.ay = cy - B.up);
        (c.cf.a = Math.atan2(c.ay - cy, c.ax - cx)), (c.cf.len = 12 + (Math.hypot(c.ax - cx, c.ay - cy) - 12) * k);
        if (k >= 1) { (c.ph = 1), (c.t1 = c.t), (c.L = Math.hypot(c.ax - cx, c.ay - cy)), VFX.puff(sc, "leaf", "wind", c.ax, c.ay, 6), X.snd("jump", 1.1); }
      }
      if (c.ph === 1) {
        p.iframes = Math.max(p.iframes ?? 0, 0.08);
        (c.cf.a = Math.atan2(c.ay - cy, c.ax - cx)), (c.cf.len = Math.hypot(c.ax - cx, c.ay - cy));
        for (const t of inBox(X, cx - 14, b.y - 30, 28, 34)) c.hs.has(t) || (c.hs.add(t), hit(X, t, P(X, B.kick, { knock: 240, stagger: 1 }, d)), sparks(sc, t.body.x, t.body.y - 10, 5), X.fx.shake(3), X.snd("punch", 0.9));
        streak(sc, cx - d * 16, cy, cx, cy, 0xc8f4e4, 1, 70);
        c.t - c.t1 >= B.time && ((c.ph = 2), (c.t2 = c.t), X.snd("wind", 1.4));
      }
      if (c.ph === 2) { const k = Math.min(1, (c.t - c.t2) / 0.25); (c.cf.len = c.cf.len * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && c.t - c.t2 > 0.35 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.ph === 1 ? (c.t - c.t1 < B_SL * 0.5 ? 2 : 3) : c.t - c.t2 < 0.2 ? 4 : 5),
  });
  const B_SL = 0.55;

  // ── 대용암검 · 용암 강: 땅에 꽂으면 앞으로 용암이 흘러 2초 — 닿는 적을 태우며 밀어냄 (벽에서 멈춤) ──
  const lavaRiver = (F, B) => ({
    dur: 1.2,
    start(X, c) { X.snd("swingHeavy", 0.7); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.35 && !c.set) {
        c.set = 1;
        let x0 = p.cx + d * 14, head = 0, stop = 0;
        const y0 = p.body.y, hs = new Map();
        dust(sc, x0, y0, 10), X.fx.shake(5), X.snd("thud", 0.7), X.snd("fire", 0.7);
        timed(X, B.life, (g, T, dt) => {
          if (!stop) { const nx = head + B.spd * dt; solid(X, x0 + d * (nx + 6), y0 - 10) ? (stop = 1) : (head = nx); }
          for (let s = 0; s < head; s += 5) { const x = x0 + d * s, gy = groundY(X, x, y0 - 10), w = 3 + Math.sin(T * 10 + s * 0.3) * 1.5; g.fillStyle(0x5a1a08, 1).fillRect(x - 3, gy - w, 6, w).fillStyle(0xff8a30, 0.95).fillRect(x - 3, gy - w + 1, 6, w - 1).fillStyle(0xfff0c0, 0.9).fillRect(x - 1, gy - w + 1, 2, 1); }
          const hx = x0 + d * head, hgy = groundY(X, hx, y0 - 10);
          g.fillStyle(0xc04a18, 1).fillCircle(hx, hgy - 4, 6).fillStyle(0xffd890, 1).fillCircle(hx, hgy - 5, 3);
          Math.random() < 0.5 && VFX.puff(sc, "ember", "fire", hx, hgy - 6, 1);
          for (const t of alive(X)) {
            const s = (t.body.x - x0) * d;
            if (s < -4 || s > head + 6 || Math.abs(t.body.y - groundY(X, t.body.x, y0 - 10)) > 10) continue;
            const l = hs.get(t) ?? -9;
            T - l > B.every && (hs.set(t, T), hit(X, t, { ...P(X, B.burnHit, { knock: 60, stagger: 0.3 }, d), status: BURN(B.burn, 3) }));
            Math.abs(s - head) < 14 && (t.body.vx = d * (isLight(X, t) ? B.push : B.push * 0.4));
          }
        }, (S) => (x0 -= S), 1);
      }
      c.t > 0.9 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < 0.35 ? 1 : c.t < 0.5 ? 3 : c.t < 0.8 ? 4 : 5),
  });

  // ── 화염 폭풍검 · 불 회오리: 1.5초 팽이처럼 돌며 불 회오리 — 빨아들여 태우고 → 위로 날림 ──
  const fireTornado = (F, B) => ({
    dur: 2.0,
    start(X, c) { (c.hs = new Map()), X.snd("fire", 0.8), X.snd("wind", 0.9); },
    move: lock(0.3),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, g = (c.g ??= gfx(X, 20.8, 1));
      g.clear();
      if (c.t < B.time) {
        p.facing = Math.sin(c.t * 25) >= 0 ? d : -d;
        for (let i = 0; i < 7; i++) { const yy = b.y - 4 - i * 9, rw = 8 + i * 3.5, ph = c.t * 20 + i; g.lineStyle(3, i % 2 ? 0xff8a30 : 0xc8f4e4, 0.55).strokeEllipse(cx + Math.sin(ph) * 2, yy, rw * 2, 6); }
        for (const t of alive(X)) {
          const dx = t.body.x - cx;
          if (Math.abs(dx) > B.pull || Math.abs(t.body.y - b.y) > 60) continue;
          isLight(X, t) && (t.body.vx = -Math.sign(dx) * B.suck);
          if (Math.abs(dx) < B.r) { const l = c.hs.get(t) ?? -9; c.t - l > B.every && (c.hs.set(t, c.t), hit(X, t, { ...P(X, B.cut, { knock: 0, stagger: 0.4 }, Math.sign(dx) || d), status: BURN(B.burn, 3) })); }
        }
        Math.random() < dt * 30 && VFX.puff(sc, "ember", "fire", cx + rnd(-20, 20), b.y - rnd(0, 60), 1);
        Math.random() < dt * 12 && X.snd("swing", 1.6);
      } else if (!c.up) {
        c.up = 1, (p.facing = d);
        X.W.hitRect(cx - B.r - 6, b.y - 70, (B.r + 6) * 2, 72, new Set(), { ...P(X, B.launch, { knock: 0, stagger: 1 }, d), status: BURN(B.burn, 3) });
        for (const t of inBox(X, cx - B.r - 6, b.y - 70, (B.r + 6) * 2, 72)) t.body.vy = isLight(X, t) ? -B.lift : -B.lift * 0.3;
        VFX.puff(sc, "flame", "fire", cx, b.y - 30, 14), X.fx.shake(6), X.fx.stop(0.08), X.snd("crit", 0.9);
      }
      c.up && c.t > B.time + 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < B_FT ? 1 + (Math.floor(c.t / 0.1) % 3) : c.t < B_FT + 0.15 ? 4 : 5),
  });
  const B_FT = 1.5;

  // ── 천둥새 활 · 천둥새 비상: 높이 날아올라 떠서 → 아래로 무거운 화살 다섯 부채꼴 · 박힌 자리 돌풍 ──
  const skyVolley = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.n = 0), X.snd("jump", 1); },
    move(X, c, dt) {
      const b = X.p.body;
      c.t < 0.25 ? (b.vy = -B.jump) : c.t < 0.25 + B.hang ? (b.vy = Math.min(b.vy + 2000 * dt, 0) * 0.5) : (b.vy = Math.min(600, b.vy + 1500 * dt));
      b.vx *= 0.7;
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      c.t < 0.25 + B.hang && (p.iframes = Math.max(p.iframes ?? 0, 0.06));
      if (c.t > 0.3 && c.n < 5 && c.t > 0.3 + c.n * B.gap) {
        const i = c.n++, a = Math.PI / 2 - d * (0.25 + i * 0.22), x0 = p.cx + d * 6, y0 = b.y - 20;
        let x = x0, y = y0;
        timed(X, 0.8, (g, T, dt) => {
          (x += Math.cos(a) * 700 * dt), (y += Math.sin(a) * 700 * dt);
          const ca = Math.cos(a), sa = Math.sin(a);
          g.lineStyle(2, 0xc8f4e4, 1).lineBetween(x - ca * 14, y - sa * 14, x, y).fillStyle(0xf0fff8, 1).fillTriangle(x + ca * 4, y + sa * 4, x - sa * 3, y + ca * 3, x + sa * 3, y - ca * 3);
          const gy = solid(X, x, y + 2) ? groundY(X, x, y - 8) : 1e9;
          let hitT = null;
          for (const t of alive(X)) { const [tx, ty] = cen(t); if (Math.abs(tx - x) < 8 && Math.abs(ty - y) < 6 + t.body.h / 2) { hitT = t; break; } }
          if (hitT || y >= gy - 1 || solid(X, x, y)) {
            hitT && hit(X, hitT, P(X, B.arrow, { knock: 40, stagger: 0.6 }, d));
            X.W.hitRadius(x, Math.min(y, gy - 4), B.r, new Set(hitT ? [hitT] : []), P(X, B.gust, { knock: 160, stagger: 0.6 }, d));
            flash(X, 0.3, (gg, q) => gg.lineStyle(2, 0xc8f4e4, 1 - q).strokeEllipse(x, Math.min(y, gy - 2), B.r * 2 * (0.4 + q * 0.6), 8));
            VFX.puff(sc, "leaf", "wind", x, Math.min(y, gy - 4), 6), dust(sc, x, Math.min(y, gy), 3), X.snd("crit", 1.4);
            return !1;
          }
        }, (S) => (x -= S));
        X.snd("bow", 1.1 + i * 0.05);
      }
      c.n >= 5 && c.t > 0.3 + 5 * B.gap + 0.4 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.25 ? 0 : c.n < 5 ? 1 + (c.n % 3) : c.t < 1.3 ? 4 : 5),
  });

  return { summonKnight, pageCyclone, fireScript, windSpirit, chainNet, fireCircle, swingLeap, lavaRiver, fireTornado, skyVolley };
}
