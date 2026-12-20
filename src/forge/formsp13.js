// 무기+무기 융합 형태 특수 13판 (12/13 밤, docs/plan/ww-remake-1213b.md): 쇠뇌 줄 — 벽 박기 · 구르는 톱날 · 중력 구슬 · 주문 포탑 · 덫줄 · 달라붙는 단지 · 반동 돌풍
import * as FXL from "./fxline.js";
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
const TAU = Math.PI * 2;
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });
const BLEED = (p = 0.2, d = 4) => ({ type: "bleed", chance: 1, dur: d, power: p });

export function formSpecials13(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, VFX, streak, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.8, add = 0) => { const g = FXL.g(X.sc).setDepth(depth); add && g.setBlendMode(1); return g; };
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };
  const near = (X, x, y, r, skip) => { let best = null, bd = r; for (const t of alive(X)) { if (skip?.has(t)) continue; const [tx, ty] = cen(t), L = Math.hypot(tx - x, ty - y); L < bd && ((bd = L), (best = t)); } return best; };
  const boltAt = (g, x, y, a, L = 12, col = 0x8a6a42) => { const ca = Math.cos(a), sa = Math.sin(a); g.lineStyle(2, col, 1).lineBetween(x - ca * L, y - sa * L, x, y).fillStyle(0xe0dcd4, 1).fillTriangle(x + ca * 4, y + sa * 4, x - sa * 3, y + ca * 3, x + sa * 3, y - ca * 3); };
  const aimY = (X) => X.p.body.y - 22;

  // ── 공성 아르발레스트 · 벽 박기: 공성 볼트가 맞은 적을 끌고 날아가 → 벽에 박아 크게 · 묶음 (1.5초) ──
  const wallPin = (F, B) => ({
    dur: 1.2,
    start(X, c) { X.snd("charge", 0.7); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > B.wind && !c.shot) {
        c.shot = 1;
        const g = gfx(X);
        let x = p.cx + d * 14, T = 0, tg = null;
        const y = aimY(X);
        addItem(X, {
          tick(dt) {
            T += dt;
            const step = d * B.spd * dt;
            x += step;
            if (!tg) { for (const t of alive(X)) if (Math.abs(t.body.x - x) < 8 && y > t.body.y - t.body.h && y < t.body.y + 2) { (tg = t), hit(X, t, P(X, B.hit, { knock: 0, stagger: 1 }, d)), sparks(sc, x, y, 6), X.snd("punch", 0.8); break; } }
            if (tg && !tg.dead) { (tg.body.x = x - d * 4), (tg.body.vx = 0), (tg.body.vy = 0), stun(tg, 0.2); }
            const wall = solid(X, x + d * 6, y);
            g.clear(), boltAt(g, x, y, d > 0 ? 0 : Math.PI, 18, 0x56545a), streak(sc, x - d * 30, y, x, y, 0xc4beb2, 1, 60);
            if (wall || T > B.life) {
              if (wall && tg && !tg.dead) { hit(X, tg, { ...P(X, B.wall, { knock: 0, stagger: 1, arc: "heavy" }, d), critBonus: 0.5 }), stun(tg, B.pin), crackFx(sc, x + d * 4, y, 12, -d), dust(sc, x, y, 8), X.fx.shake(6), X.fx.stop(0.1), X.snd("crit", 0.7); }
              // 박힌 볼트가 잠시 남음
              const keep = gfx(X), bx = x, by = y;
              let q = 0;
              addItem(X, { tick(d2) { q += d2; keep.clear(); boltAt(keep, bx, by, d > 0 ? 0 : Math.PI, 18, 0x56545a); return q < (wall ? B.pin : 0.2); }, kill() { keep.destroy(); }, shift() {} });
              return !1;
            }
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
        X.fx.shake(3), X.snd("shoot", 0.6), (p.body.vx -= d * 160);
      }
      c.t > B.wind + 0.4 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < B_WP ? 1 + (Math.floor(c.t / 0.12) % 2) : c.t < B_WP + 0.12 ? 3 : c.t < B_WP + 0.3 ? 4 : 5),
  });
  const B_WP = 0.5;

  // ── 톱날 원반 쇠뇌 · 구르는 톱날: 원반이 바닥을 따라 구르며 갈고 · 벽에서 튕겨 되돌아옴 (3초) ──
  const sawDisc = (F, B) => ({
    dur: 0.8,
    start(X, c) { X.snd("shoot", 1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc;
      if (c.t > 0.18 && !c.shot) {
        c.shot = 1;
        const g = gfx(X), hs = new Map();
        let x = p.cx + c.dir * 16, dir = c.dir, T = 0, y = p.body.y - B.r;
        addItem(X, {
          tick(dt) {
            T += dt;
            const nx = x + dir * B.spd * dt;
            if (solid(X, nx + dir * B.r, y)) { (dir = -dir), sparks(sc, x + dir * -B.r, y, 6), X.snd("punch", 1.4); }
            else x = nx;
            const gy = groundY(X, x, y - 4);
            y = gy - B.r;
            for (const t of alive(X)) {
              if (Math.abs(t.body.x - x) > B.r + 6 || t.body.y < y - B.r || t.body.y - t.body.h > y + B.r) continue;
              const l = hs.get(t) ?? -9;
              T - l > B.every && (hs.set(t, T), hit(X, t, { ...P(X, B.grind, { knock: 30, stagger: 0.4 }, dir), status: BLEED(B.bleed, 3) }), sparks(sc, x, y + B.r - 2, 3), X.snd("swing", 1.8));
            }
            Math.random() < dt * 25 && sparks(sc, x - dir * 4, gy - 1, 1);
            g.clear();
            const rot = T * 20 * dir;
            g.fillStyle(0x787470, 1).fillCircle(x, y, B.r).fillStyle(0x9e998e, 1).fillCircle(x, y, B.r - 2).fillStyle(0x3a383e, 1).fillCircle(x, y, 2);
            for (let i = 0; i < 10; i++) { const q = rot + (i / 10) * TAU; g.fillStyle(0xfaf4e8, 1).fillTriangle(x + Math.cos(q) * B.r, y + Math.sin(q) * B.r, x + Math.cos(q + 0.3) * (B.r + 3), y + Math.sin(q + 0.3) * (B.r + 3), x + Math.cos(q + 0.4) * B.r, y + Math.sin(q + 0.4) * B.r); }
            return T < B.life;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
        X.snd("swingHeavy", 1.4);
      }
      c.t > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.06 ? 0 : c.t < 0.18 ? 2 : c.t < 0.28 ? 3 : c.t < 0.45 ? 4 : 5),
  });

  // ── 마력 포노 · 중력 구슬: 느린 무거운 구슬이 둘레를 빨아들이다가 → 1.5초 뒤 안으로 무너지며 터짐 ──
  const gravityOrb = (F, B) => ({
    dur: 0.9,
    start(X, c) { X.snd("magic", 0.6); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.25 && !c.shot) {
        c.shot = 1;
        const g = gfx(X, 21, 1);
        let x = p.cx + d * 18, T = 0;
        const y = aimY(X) - 4;
        addItem(X, {
          tick(dt) {
            T += dt;
            !solid(X, x + d * 10, y) && (x += d * B.spd * Math.max(0, 1 - T / B.time) * dt);
            for (const t of alive(X)) { const [tx, ty] = cen(t), dx = x - tx, dy = y - ty, L = Math.hypot(dx, dy); if (L > B.pull || L < 6) continue; const w = isLight(X, t) ? 1 : 0.3; (t.body.vx = (dx / L) * B.suck * w), isLight(X, t) && (t.body.vy = (dy / L) * B.suck * 0.6); }
            g.clear();
            const k = T / B.time, r = 6 + Math.sin(T * 20) * 1;
            g.lineStyle(1, 0xa878e0, 0.5).strokeCircle(x, y, B.pull * (1 - ((T * 2) % 1)));
            g.fillStyle(0x2a1848, 1).fillCircle(x, y, r + 2).fillStyle(0xa878e0, 0.9).fillCircle(x, y, r).fillStyle(0xfff4ff, 1).fillCircle(x - 1, y - 1, 2 + k);
            Math.random() < dt * 30 && (() => { const q = Math.random() * TAU; VFX.puff(sc, "star", "arcane", x + Math.cos(q) * B.pull * 0.8, y + Math.sin(q) * B.pull * 0.8, 1); })();
            if (T >= B.time) {
              X.W.hitRadius(x, y, B.r, new Set(), P(X, B.boom, { knock: 40, stagger: 1 }, d));
              flash(X, 0.35, (gg, q) => gg.fillStyle(0xa878e0, 0.6 * (1 - q)).fillCircle(x, y, B.r * (1 - q * 0.8)).lineStyle(3, 0xfff4ff, 1 - q).strokeCircle(x, y, B.r * (1 - q * 0.7)));
              VFX.puff(sc, "wisp", "arcane", x, y, 12), X.fx.shake(6), X.fx.stop(0.08), X.snd("explode", 0.8);
              return !1;
            }
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
        X.snd("magic", 0.8), (p.body.vx -= d * 60);
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.25 ? 1 : c.t < 0.35 ? 3 : c.t < 0.5 ? 4 : 5),
  });

  // ── 주문 포탑 쇠뇌 · 주문 포탑: 쇠뇌 한 틀을 세워 두면 5초 동안 가장 가까운 적에게 스스로 쏨 ──
  const autoTurret = (F, B) => ({
    dur: 0.9,
    start(X, c) { X.snd("thud", 1.2); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.3 && !c.set) {
        c.set = 1;
        const tx = p.cx + d * 18, gy = groundY(X, tx, p.body.y - 8), g = gfx(X, 20.5);
        let T = 0, cd = 0.3, x = tx, aim = d > 0 ? 0 : Math.PI;
        dust(sc, x, gy, 6), VFX.puff(sc, "star", "arcane", x, gy - 14, 6);
        addItem(X, {
          tick(dt) {
            T += dt, (cd -= dt);
            const tg = near(X, x, gy - 14, B.range);
            tg && (() => { const [ex, ey] = cen(tg); aim = Math.atan2(ey - (gy - 14), ex - x); })();
            if (tg && cd <= 0) {
              cd = B.rate;
              const a = aim;
              let bx = x, by = gy - 14, q = 0;
              const bg = gfx(X);
              addItem(X, {
                tick(d2) {
                  q += d2, (bx += Math.cos(a) * 560 * d2), (by += Math.sin(a) * 560 * d2);
                  bg.clear(), boltAt(bg, bx, by, a, 8);
                  for (const t of alive(X)) if (Math.abs(t.body.x - bx) < 7 && by > t.body.y - t.body.h && by < t.body.y + 2) return hit(X, t, P(X, B.bolt, { knock: 30, stagger: 0.5 }, Math.cos(a) >= 0 ? 1 : -1)), sparks(sc, bx, by, 2), !1;
                  return q < 0.5 && !solid(X, bx, by);
                },
                kill() { bg.destroy(); },
                shift(S) { bx -= S; },
              });
              X.snd("shoot", 1.4);
            }
            g.clear();
            // 세발 다리 + 몸통 + 둥실 뜬 주문서
            g.lineStyle(1.5, 0x56545a, 1).lineBetween(x, gy - 12, x - 7, gy).lineBetween(x, gy - 12, x + 7, gy).lineBetween(x, gy - 12, x, gy);
            const ca = Math.cos(aim), sa = Math.sin(aim);
            g.lineStyle(3, 0x8a6a42, 1).lineBetween(x - ca * 8, gy - 14 - sa * 8, x + ca * 8, gy - 14 + sa * 8);
            g.lineStyle(1.5, 0xc4beb2, 1).lineBetween(x + ca * 5 - sa * 7, gy - 14 + sa * 5 + ca * 7, x + ca * 5 + sa * 7, gy - 14 + sa * 5 - ca * 7);
            const bob = Math.sin(T * 4) * 2;
            g.fillStyle(0xa8443a, 1).fillRect(x - 4, gy - 30 + bob, 8, 6).fillStyle(0xf0e6cc, 1).fillRect(x - 3, gy - 29 + bob, 6, 4);
            return T < B.life;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
        X.snd("magic", 1.1);
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.3 ? 1 : c.t < 0.4 ? 3 : c.t < 0.55 ? 4 : 5),
  });

  // ── 덫줄 쇠뇌 · 덫줄: 앞 땅에 사슬 볼트 → 내 발밑부터 볼트까지 6초 정강이 줄 (지나는 적 넘어짐 0.8초) ──
  const tripwire = (F, B) => ({
    dur: 0.8,
    start(X, c) { X.snd("shoot", 0.9); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.2 && !c.set) {
        c.set = 1;
        let x0 = p.cx, x1 = p.cx + d * 8;
        const y0 = p.body.y;
        for (let s = 8; s < B.len; s += 4) { if (solid(X, p.cx + d * s, y0 - 8)) break; x1 = p.cx + d * s; }
        const g0 = groundY(X, x0, y0 - 8), g1 = groundY(X, x1, y0 - 8), hs = new Map(), g = gfx(X, 20.6);
        streak(sc, p.cx + d * 10, y0 - 20, x1, g1 - 6, 0xc4beb2, 1, 100), dust(sc, x1, g1, 4), X.snd("thud", 1.4);
        let T = 0;
        addItem(X, {
          tick(dt) {
            T += dt;
            const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
            for (const t of alive(X)) {
              if (t.body.x < lo || t.body.x > hi) continue;
              const u = (t.body.x - x0) / (x1 - x0 || 1), wy = g0 + (g1 - g0) * u - 6;
              if (t.body.y < wy - 2 || t.body.y - t.body.h > wy) continue;
              const l = hs.get(t) ?? -9;
              if (T - l < 1.2) continue;
              hs.set(t, T), hit(X, t, P(X, B.trip, { knock: 0, stagger: 1 }, d)), stun(t, B.down), (t.body.vx = 0);
              sparks(sc, t.body.x, wy, 4), dust(sc, t.body.x, wy + 6, 4), X.snd("thud", 1.1);
            }
            g.clear();
            const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 4));
            for (let i = 0; i <= n; i++) { const u = i / n, xx = x0 + (x1 - x0) * u, yy = g0 + (g1 - g0) * u - 6; g.fillStyle(i % 2 ? 0x9e998e : 0x56545a, 1).fillRect(xx - 1, yy - 1, 2.5, 2); }
            g.fillStyle(0x56545a, 1).fillRect(x0 - 1, g0 - 8, 2, 8).fillRect(x1 - 1, g1 - 8, 2, 8);
            return T < B.life;
          },
          kill() { g.destroy(); },
          shift(S) { (x0 -= S), (x1 -= S); },
        });
      }
      c.t > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : c.t < 0.2 ? 2 : c.t < 0.3 ? 3 : c.t < 0.45 ? 4 : 5),
  });

  // ── 화약단지 쇠뇌 · 달라붙는 단지: 적에 박힌 단지 심지가 1.5초 타들어 간 뒤 크게 터져 둘레를 태움 ──
  const stickyBomb = (F, B) => ({
    dur: 0.8,
    start(X, c) { X.snd("shoot", 0.8); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, sc = X.sc, d = c.dir;
      if (c.t > 0.2 && !c.shot) {
        c.shot = 1;
        const g = gfx(X, 21);
        let x = p.cx + d * 14, y = aimY(X), T = 0, tg = null, lit = -1, ox = 0, oy = 0;
        const boom = () => {
          X.W.hitRadius(x, y, B.r, new Set(), { ...P(X, B.boom, { knock: 220, stagger: 1 }, d), status: BURN(B.burn, 4) });
          flash(X, 0.45, (gg, k) => gg.fillStyle(0xff8a30, 0.7 * (1 - k)).fillCircle(x, y, B.r * (0.3 + k * 0.7)).fillStyle(0xfff0c0, 0.9 * (1 - k)).fillCircle(x, y, B.r * 0.4 * (1 - k)));
          VFX.puff(sc, "flame", "fire", x, y, 14), VFX.puff(sc, "smoke", "none", x, y - 10, 6), X.fx.shake(7), X.fx.stop(0.1), X.snd("explode", 0.9);
        };
        addItem(X, {
          tick(dt) {
            T += dt;
            if (lit < 0) {
              (x += d * 560 * dt), (y += 40 * dt);
              for (const t of alive(X)) if (Math.abs(t.body.x - x) < 8 && y > t.body.y - t.body.h && y < t.body.y + 2) { (tg = t), (lit = T), (ox = x - t.body.x), (oy = y - t.body.y), hit(X, t, P(X, B.hit, { knock: 0, stagger: 0.6 }, d)), X.snd("thud", 1.3); break; }
              if (lit < 0 && (solid(X, x, y) || T > 0.6)) (lit = T), (y = Math.min(y, groundY(X, x, y - 6) - 3));
            } else {
              tg && !tg.dead && ((x = tg.body.x + ox), (y = tg.body.y + oy));
              Math.random() < dt * 30 && VFX.puff(sc, "ember", "fire", x, y - 5, 1);
              if (T - lit >= B.fuse) return boom(), !1;
            }
            g.clear();
            g.fillStyle(0x74502e, 1).fillCircle(x, y, 3.5).fillStyle(0xe0c48c, 1).fillRect(x - 2, y - 1, 4, 2);
            const f = lit < 0 ? 1 : 1 - (T - lit) / B.fuse;
            g.lineStyle(1, 0xb84a1c, 1).lineBetween(x, y - 3, x + 1, y - 3 - 5 * f).fillStyle(Math.sin(T * 40) > 0 ? 0xffe0a0 : 0xff9a40, 1).fillCircle(x + 1, y - 3 - 5 * f, 1.5);
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
      }
      c.t > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : c.t < 0.2 ? 2 : c.t < 0.3 ? 3 : c.t < 0.45 ? 4 : 5),
  });

  // ── 돌풍 쇠뇌 · 반동 돌풍: 앞으로 넓은 돌풍 → 앞 적을 모두 멀리 밀고, 반동으로 나는 뒤로 미끄러짐 (무적) ──
  const recoilBlast = (F, B) => ({
    dur: 1.0,
    start(X, c) { X.snd("wind", 0.9); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.shot && c.t - c.t1 < B.slide) (b.vx = -c.dir * B.back * (1 - (c.t - c.t1) / B.slide)), (b.vy = Math.min(400, b.vy + 1500 * dt));
      else (b.vx *= 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (c.t > 0.2 && !c.shot) {
        (c.shot = 1), (c.t1 = c.t);
        const x0 = d > 0 ? cx : cx - B.len;
        X.W.hitRect(x0, b.y - 50, B.len, 52, new Set(), P(X, B.gust, { knock: 0, stagger: 1 }, d));
        for (const t of alive(X)) { const dx = (t.body.x - cx) * d; if (dx < -4 || dx > B.len || Math.abs(t.body.y - b.y) > 50) continue; const k = 1 - dx / B.len; (t.body.vx = d * (B.push * (0.5 + k * 0.5)) * (isLight(X, t) ? 1 : 0.35)), isLight(X, t) && (t.body.vy = -120); }
        flash(X, 0.4, (g, k) => { for (let i = 0; i < 6; i++) { const yy = b.y - 44 + i * 8, s = cx + d * (10 + k * B.len * 0.8); g.lineStyle(2, 0xc8f4e4, 0.8 * (1 - k)).lineBetween(s - d * 30, yy, s, yy + Math.sin(i) * 2); } });
        VFX.puff(sc, "leaf", "wind", cx + d * 40, b.y - 20, 14), dust(sc, cx, b.y, 6), X.fx.shake(5), X.snd("shoot", 0.6), X.snd("crit", 1.3);
      }
      c.shot && c.t - c.t1 < B.slide && ((p.iframes = Math.max(p.iframes ?? 0, 0.06)), Math.random() < 0.5 && dust(sc, cx, b.y, 1));
      c.shot && c.t - c.t1 > B.slide + 0.1 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.2 ? 1 : !c.shot ? 2 : c.t - c.t1 < 0.12 ? 3 : c.t - c.t1 < 0.4 ? 4 : 5),
  });

  return { wallPin, sawDisc, gravityOrb, autoTurret, tripwire, stickyBomb, recoilBlast };
}
