// 무기+무기 융합 형태 특수 4판 (12/13 밤, docs/plan/ww-remake-1213b.md): 대검 줄 — 하일랜드 돌격 · 칠지 번개 · 나선 찌르기 · 청룡 언월 · 단두대 · 쐐기 박기 …
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as FXL from "./fxline.js";
import * as SKF from "./skillfx.js";
import { ropeLine } from "./flexwpn.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const STEEL = [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e];
const PAL = { fire: [0xfff0c0, 0xffd890, 0xff8a30, 0xc04a18, 0x5a1a08], wind: [0xf0fff8, 0xc8f4e4, 0x5ac0a0, 0x2a7a68, 0x123a30], arcane: [0xfff4ff, 0xe0c8ff, 0xa878e0, 0x5a3890, 0x2a1848], bolt: [0xffffff, 0xfff6c0, 0xffd860, 0xb08a20, 0x4a3a10] };
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });

export function formSpecials4(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, VFX, streak, glint, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const front = (X, d, reach, up = 60) => { const p = X.p, b = p.body; let best = null, bd = reach; for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > -6 && dx < bd && t.body.y > b.y - up && t.body.y - t.body.h < b.y + 6 && ((bd = dx), (best = t)); } return best; };
  const inBox = (X, x, y, w, h) => alive(X).filter((t) => t.body.x + 6 > x && t.body.x - 6 < x + w && t.body.y > y && t.body.y - t.body.h < y + h);
  const boxF = (cx, d, near, far) => (d > 0 ? cx + near : cx - far);
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.6, add = 0) => { const g = FXL.g(X.sc).setDepth(depth); add && g.setBlendMode(1); return g; };
  const wallAt = (X, x0, y, d, reach) => { for (let s = 8; s < reach; s += 6) if (solid(X, x0 + d * s, y)) return s - 4; return reach; };
  // 잠깐 그려지는 것 (T초 동안 draw(g, k) — k = 0→1)
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };

  // ── 클레이모어 · 하일랜드 돌격: 낮게 내달려 부딪는 적을 날 위에 걸어 밀고 가다 하늘로 퍼 올림 ──
  const highlandCharge = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), (c.got = new Set()), X.snd("swing", 0.7); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.ph === 1 ? c.dir * B.speed : b.vx * 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 16;
      if (c.ph === 0 && c.t > 0.14) (c.ph = 1), (c.t1 = c.t), X.snd("dash", 0.9);
      if (c.ph === 1) {
        for (const t of inBox(X, boxF(cx, d, 0, 30), b.y - 40, 30, 42)) if (!c.got.has(t)) c.got.add(t), hit(X, t, P(X, B.ram, { knock: 0, stagger: 0.8 }, d)), sparks(sc, t.body.x, cy, 3), X.snd("punch", 1);
        let k = 0;
        for (const t of c.got) if (!t.dead) (t.body.x = cx + d * (22 + k++ * 10)), (t.body.vx = b.vx), (t.body.vy = 0);
        Math.random() < 0.7 && dust(sc, cx - d * 6, b.y, 2), Math.random() < 0.5 && streak(sc, cx - d * 26, cy + rnd(-8, 8), cx, cy + rnd(-8, 8), 0xd8d0c0, 1, 100);
        (c.t - c.t1 > B.time || solid(X, cx + d * 16, cy)) && ((c.ph = 2), (c.t2 = c.t), X.snd("swingHeavy", 0.8));
      }
      if (c.ph === 2 && !c.fling && c.t - c.t2 > 0.1) {
        c.fling = 1;
        SKF.slash(sc, cx + d * 8, cy - 6, 44, d > 0 ? 1.2 : Math.PI - 1.2, d > 0 ? -1.6 : Math.PI + 1.6, { w: 4, ry: 44, d: 0.25, pal: STEEL });
        X.W.hitRect(boxF(cx, d, -6, 60), b.y - 70, 66, 72, new Set(), P(X, B.fling, { knock: 120, stagger: 1, arc: "heavy" }, d));
        for (const t of [...c.got, ...inBox(X, boxF(cx, d, -6, 60), b.y - 70, 66, 72)]) !t.dead && isLight(X, t) && (t.body.vy = -B.lift);
        X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.9), dust(sc, cx + d * 20, b.y, 10);
      }
      c.ph === 2 && c.t - c.t2 > 0.45 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 + (Math.floor(c.t / 0.08) % 2) : c.t - c.t2 < 0.1 ? 3 : c.t - c.t2 < 0.3 ? 4 : 5),
  });

  // ── 칠지도 · 칠지 번개: 칼을 높이 들면 가지 여섯에서 번개가 갈라져 둘레 적들에게 차례로 떨어짐 ──
  const sevenBranch = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.n = 0), X.snd("swing", 0.8); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, cx = p.cx, hy = b.y - 56;
      c.t < 0.3 && Math.random() < 0.5 && glint(sc, cx + rnd(-10, 10), hy + rnd(-10, 6), 1);
      if (c.t > 0.3 && c.n < 6 && c.t > 0.3 + c.n * B.every) {
        const ts = alive(X).filter((t) => Math.hypot(t.body.x - cx, t.body.y - b.y) < B.r).sort((a, z) => Math.abs(a.body.x - cx) - Math.abs(z.body.x - cx));
        const i = c.n++, t = ts.length ? ts[i % ts.length] : null, [tx, ty] = t ? cen(t) : [cx + c.dir * (30 + i * 18), groundY(X, cx + c.dir * (30 + i * 18), b.y - 6)];
        const sx = cx + (i % 2 ? 1 : -1) * 6 + c.dir * 4, sy = hy + (i % 3) * 3;
        flash(X, 0.2, (g, k) => {
          const pts = [[sx, sy]];
          for (let s = 1; s < 6; s++) pts.push([sx + ((tx - sx) * s) / 6 + rnd(-6, 6), sy + ((ty - sy) * s) / 6 + rnd(-4, 4)]);
          pts.push([tx, ty]);
          g.lineStyle(4, 0xffd860, 0.35 * (1 - k)).strokePoints(pts.map(([x, y]) => ({ x, y }))), g.lineStyle(1.5, 0xffffff, 1 - k).strokePoints(pts.map(([x, y]) => ({ x, y })));
        });
        t && (hit(X, t, P(X, B.bolt, { knock: 30, stagger: 0.6 }, c.dir)), stun(t, B.stun));
        sparks(sc, tx, ty, 5), X.fx.shake(1.5), X.snd("crit", 1.6 + i * 0.05);
      }
      c.t > 0.3 + 6 * B.every + 0.2 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < 0.3 ? 1 : c.n < 6 ? 2 + (c.n % 2) : c.t < 1.2 ? 4 : 5),
  });

  // ── 파타 · 나선 찌르기: 뛰어들며 꿰뚫고 → 한 바퀴 돌아 둘레를 베고 → 더 멀리 한 번 더 꿰뚫음 ──
  const pataSpiral = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.ph = 0), (c.hs = new Set()), X.snd("swing_quick", 1.1); },
    move(X, c, dt) { const b = X.p.body, ph = c.ph; (b.vx = ph === 1 ? c.dir * B.dash : ph === 3 ? c.dir * B.dash * 1.3 : b.vx * 0.55), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      const go = (ph, at) => c.ph === ph - 1 && c.t > at && ((c.ph = ph), (c.tp = c.t), (c.hs = new Set()), (p.iframes = Math.max(p.iframes ?? 0, 0.12)));
      go(1, 0.1), go(3, 0.62);
      if (c.ph === 1 || c.ph === 3) {
        X.W.hitRect(boxF(cx, d, -8, 46), cy - 10, 54, 22, c.hs, P(X, c.ph === 3 ? B.lunge2 : B.lunge, { knock: 90, stagger: 0.5 }, d));
        streak(sc, cx - d * 22, cy + rnd(-6, 6), cx + d * 8, cy + rnd(-6, 6), 0xe0dcd4, 1, 110);
        if (c.t - c.tp > 0.14) { SKF.thrust(sc, cx, cy, d > 0 ? 0 : Math.PI, 58, { w: 2, d: 0.16, pal: STEEL }), X.snd("swing_quick", c.ph === 3 ? 1.5 : 1.3), (c.ph = c.ph === 1 ? 2 : 4), (c.tp = c.t); }
      }
      if (c.ph === 2 && !c.spun && c.t - c.tp > 0.08) {
        c.spun = 1;
        SKF.slash(sc, cx, cy, B.r, 0, TAU, { w: 3, ry: B.r * 0.6, d: 0.25, pal: STEEL, sweep: 0.9 });
        X.W.hitRadius(cx, cy, B.r, new Set(), P(X, B.spin, { knock: 110, stagger: 0.5, arc: "spin" }, d)), X.snd("swingHeavy", 1.2);
      }
      c.ph === 4 && c.t - c.tp > 0.25 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 : c.ph === 2 ? 2 + (Math.floor(c.t / 0.07) % 2) : c.ph === 3 ? 4 : 5),
  });

  // ── 언월도 · 청룡 언월: 반달 칼바람을 앞으로 날려 보냄 (지나는 적 모두 · 벽에서 흩어짐) ──
  const crescentMoon = (F, B) => ({
    dur: 1.3,
    start(X, c) { X.snd("swing", 0.7); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (!c.go && c.t > 0.28) {
        c.go = 1;
        SKF.slash(sc, cx + d * 10, cy, 40, d > 0 ? -1.4 : Math.PI + 1.4, d > 0 ? 1.4 : Math.PI - 1.4, { w: 4, ry: 40, d: 0.22, pal: STEEL });
        X.snd("swingHeavy", 0.8), X.fx.shake(2);
        const g = gfx(X, 20.7, 1), hs = new Set();
        let x = cx + d * 20, T = 0;
        const y = cy;
        addItem(X, {
          tick(dt) {
            T += dt, (x += d * B.speed * dt);
            const k = T / B.life, wall = solid(X, x + d * 10, y);
            g.clear();
            const R = B.r * (0.8 + k * 0.4), a = 1 - k * 0.6;
            for (const [w, col, al] of [[9, 0x787470, 0.3], [5, 0xe0dcd4, 0.6], [2, 0xffffff, 0.95]]) g.lineStyle(w, col, al * a).beginPath().arc(x - d * R * 0.6, y, R, d > 0 ? -1.15 : Math.PI - 1.15, d > 0 ? 1.15 : Math.PI + 1.15).strokePath();
            X.W.hitRect(x - 14, y - R, 28, R * 2, hs, P(X, B.wave, { knock: 140, stagger: 0.6 }, d));
            Math.random() < 0.5 && streak(sc, x - d * 30, y + rnd(-R, R), x - d * 8, y + rnd(-R, R), 0xe0dcd4, 1, 120);
            if (wall || k >= 1) { sparks(sc, x, y, 6), dust(sc, x, y, 4); return !1; }
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
      }
      c.t > 0.7 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.28 ? 1 : c.t < 0.36 ? 2 : c.t < 0.5 ? 3 : c.t < 0.6 ? 4 : 5),
  });

  // ── 처형인의 대검 · 단두대: 뛰어오르면 앞 적 위 하늘에서 빛의 칼날이 떨어지고, 나도 함께 찍음 ──
  const guillotine = (F, B) => ({
    dur: 1.6,
    start(X, c) { const b = X.p.body, t = front(X, c.dir, B.reach); c.x = t ? t.body.x : X.p.cx + c.dir * 50; b.onGround && ((b.vy = -B.jump), (b.onGround = !1)); X.snd("jump"); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.drop ? b.vx * 0.6 : c.dir * 40), (b.vy = Math.min(c.drop ? 700 : 500, b.vy + (c.drop ? 2600 : 1300) * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, gy = groundY(X, c.x, b.y - 6);
      if (!c.blade && c.t > 0.12) {
        c.blade = 1;
        const top = gy - 150;
        flash(X, 0.42, (g, k) => {
          const f = Math.min(1, k / 0.55), y = top + (gy - 40 - top) * f * f, a = k < 0.55 ? 0.9 : 0.9 * (1 - (k - 0.55) / 0.45);
          g.fillStyle(0xfff0c0, a * 0.3).fillRect(c.x - 14, y - 46, 28, 86);
          if (FXL.ray(g, c.x, y - 44, c.x, y + 42, "shard", [0xffffff, 0xfff0c0, 0xe0b45c, 0x8a6228, 0x2c1c0c], 24, 24, a)) return void FXL.ray(g, c.x, y - 100, c.x, y - 34, "lens", 0xffd98a, 3, 14, a * 0.8);
          g.fillStyle(0xfaf4e8, a).fillRect(c.x - 8, y - 40, 16, 78), g.fillStyle(0xc4beb2, a).fillRect(c.x + 2, y - 40, 6, 78), g.fillStyle(0xffffff, a).fillRect(c.x - 8, y + 36, 16, 3);
        });
        X.snd("swing", 0.6);
      }
      if (!c.chop && c.t > 0.36) {
        c.chop = 1;
        X.W.hitRect(c.x - 20, gy - 80, 40, 82, new Set(), P(X, B.blade, { knock: 60, stagger: 1, arc: "heavy" }, d));
        for (const t of inBox(X, c.x - 20, gy - 80, 40, 82)) stun(t, B.stun);
        SKF.shock(sc, c.x, gy, 40, { flat: 1, w: 3, d: 0.4, pal: STEEL }), crackFx(sc, c.x, gy, 30, d), dust(sc, c.x, gy, 12), sparks(sc, c.x, gy - 10, 10);
        X.fx.shake(7), X.fx.stop(0.1), X.snd("crit", 0.7), (c.drop = 1);
      }
      if (c.drop && !c.land && (b.onGround || c.t > 1.1)) {
        c.land = 1;
        const x = p.cx + d * 24, y = groundY(X, x, b.y - 6);
        X.W.hitRect(boxF(p.cx, d, -6, 44), y - 36, 50, 38, new Set(), P(X, B.land, { knock: 140, stagger: 0.6 }, d));
        SKF.shock(sc, x, y, 24, { flat: 1, w: 2, d: 0.3, pal: STEEL }), dust(sc, x, y, 8), X.fx.shake(3), X.snd("thud", 0.9), (c.tl = c.t);
      }
      c.land && c.t - c.tl > 0.25 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, !c.blade ? 0 : !c.chop ? 1 : !c.land ? 2 : c.t - c.tl < 0.12 ? 3 : c.t - c.tl < 0.2 ? 4 : 5),
  });

  // ── 쐐기 대검 · 쐐기 박기: 날을 박아 앞 땅을 바위벽으로 솟구침 (적을 치고 띄움 · 1.5초 동안 투사체를 막음) ──
  const wedgeWall = (F, B) => ({
    dur: 1.2,
    start(X, c) { X.snd("swing", 0.6); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (!c.go && c.t > 0.3) {
        c.go = 1;
        const gx0 = p.cx + d * 22, gy0 = groundY(X, gx0, b.y - 6);
        SKF.shock(sc, gx0, gy0, 26, { flat: 1, w: 3, d: 0.35, pal: STEEL }), crackFx(sc, gx0, gy0, 40, d), X.fx.shake(5), X.fx.stop(0.07), X.snd("thud", 0.6);
        const dist = Math.min(B.at, wallAt(X, p.cx, b.y - 14, d, B.at + 10));
        let x = p.cx + d * dist;
        const gy = groundY(X, x, b.y - 6), g = gfx(X, 20.3), W = B.w, Hh = B.h;
        X.W.hitRect(x - W / 2 - 4, gy - Hh, W + 8, Hh + 2, new Set(), P(X, B.rise, { knock: 80, stagger: 0.8 }, d));
        for (const t of inBox(X, x - W / 2 - 4, gy - Hh, W + 8, Hh + 2)) isLight(X, t) && (t.body.vy = -380);
        dust(sc, x, gy, 14), VFX.puff(sc, "rock", "earth", x, gy - 10, 8);
        let T = 0;
        addItem(X, {
          tick(dt) {
            T += dt;
            const up = Math.min(1, T / 0.12), down = T > B.last ? (T - B.last) / 0.25 : 0, h = Hh * up * (1 - down);
            g.clear().fillStyle(0x5a4a3e, 1).fillRect(x - W / 2, gy - h, W, h).fillStyle(0x7a6654, 1).fillRect(x - W / 2, gy - h, W, 4).fillStyle(0x3a2e26, 1).fillRect(x + W / 2 - 4, gy - h, 4, h);
            for (let yy = 8; yy < h; yy += 10) g.fillStyle(0x4a3c32, 1).fillRect(x - W / 2 + ((yy / 10) % 2 ? 2 : 6), gy - h + yy, 6, 2);
            const PJ = X.h.projectiles;
            if (h > 10) for (const pr of PJ?.list ?? []) if (pr.active && pr.owner === "enemy" && Math.abs(pr.x - x) < W / 2 + 3 && pr.y > gy - h && pr.y < gy) sparks(sc, pr.x, pr.y, 4), VFX.puff(sc, "rock", "earth", pr.x, pr.y, 2), PJ.kill(pr);
            down >= 1 && dust(sc, x, gy, 6);
            return down < 1;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
      }
      c.t > 0.75 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.14 ? 0 : c.t < 0.3 ? 1 : c.t < 0.42 ? 2 : c.t < 0.62 ? 3 : 5),
  });

  // ── 하르페 · 하르페 낚기: 갈고리로 앞 가벼운 적들을 걸어 머리 위로 넘겨 등 뒤에 메치고, 돌아서며 벰 ──
  const harpeReap = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.ts = []), X.snd("swing", 0.8); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (!c.hook && c.t > 0.2) {
        c.hook = 1;
        SKF.slash(sc, cx, b.y - 22, B.reach * 0.7, d > 0 ? -0.3 : Math.PI + 0.3, d > 0 ? -2.4 : Math.PI + 2.4, { w: 3, ry: 34, d: 0.25, pal: STEEL });
        for (const t of inBox(X, boxF(cx, d, -4, B.reach), b.y - 50, B.reach + 4, 54)) {
          hit(X, t, P(X, B.hook, { knock: 0, stagger: 0.9 }, d));
          if (isLight(X, t)) c.ts.push({ t, x0: t.body.x, y0: t.body.y, x1: cx - d * (26 + c.ts.length * 10) });
          else stun(t, B.kneel), sparks(sc, t.body.x, t.body.y - 10, 4);
        }
        X.snd("swingHeavy", 0.9);
      }
      // 머리 위로 넘김 (0.2 → 0.55)
      if (c.hook && c.t < 0.56) for (const o of c.ts) { if (o.t.dead) continue; const k = Math.min(1, (c.t - 0.2) / 0.34); (o.t.body.x = o.x0 + (o.x1 - o.x0) * k), (o.t.body.y = o.y0 - Math.sin(k * Math.PI) * 70), (o.t.body.vx = 0), (o.t.body.vy = 0); }
      if (!c.slam && c.t >= 0.56) {
        c.slam = 1;
        for (const o of c.ts) if (!o.t.dead) { const gy = groundY(X, o.t.body.x, o.t.body.y - 20); (o.t.body.y = gy), (o.t.body.vy = 300), hit(X, o.t, P(X, B.slam, { knock: 40, stagger: 0.8 }, -d)), dust(sc, o.t.body.x, gy, 8), crackFx(sc, o.t.body.x, gy, 14, -d); }
        c.ts.length && (X.fx.shake(5), X.fx.stop(0.07), X.snd("thud", 0.7));
        (p.facing = -d), (c.back = -d);
      }
      if (c.slam && !c.cut && c.t > 0.72) {
        c.cut = 1;
        const e = c.back, cy = b.y - 22;
        SKF.slash(sc, cx, cy, 46, e > 0 ? -1.3 : Math.PI + 1.3, e > 0 ? 1.1 : Math.PI - 1.1, { w: 4, ry: 46, d: 0.25, pal: STEEL });
        X.W.hitRect(boxF(cx, e, -6, 56), cy - 36, 62, 60, new Set(), P(X, B.cut, { knock: 200, stagger: 0.8, arc: "heavy" }, e));
        X.snd("crit", 1.0), X.fx.shake(3);
      }
      c.t > 1.05 && (c.done = !0);
    },
    end(X, c) { c.back && (X.p.facing = c.back); },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.4 ? 1 : c.t < 0.56 ? 2 : c.t < 0.72 ? 3 : c.t < 0.9 ? 4 : 5),
  });

  // ── 투검권 · 던지고 주먹: 대검을 던져 박고 → 달려가 권갑으로 세 번 → 뽑아 올려 벰 ──
  const swordToss = (F, B) => ({
    dur: 2.2,
    start(X, c) { (c.ph = 0), X.snd("swing", 0.8); },
    move(X, c, dt) { const b = X.p.body; c.ph === 2 ? (b.vx = c.dir * B.run) : (b.vx *= 0.6); b.vy = Math.min(400, b.vy + 1500 * dt); return !0; },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (c.ph === 0 && c.t > 0.2) {
        (c.ph = 1), (p.wThrown = !0);
        const ws = X.W.ws;
        (c.img = sc.add.image(ws.x, ws.y, ws.texture.key).setDepth(21)), (c.x = ws.x), (c.y = ws.y), (c.rot = 0), (c.hs = new Set()), X.snd("swingHeavy", 1);
        const t = front(X, d, B.reach), reach = wallAt(X, cx, cy, d, B.reach);
        (c.tx = t ? t.body.x : cx + d * reach), (c.ty = t ? cen(t)[1] : groundY(X, c.tx, b.y - 6) - 8), (c.tgt = t);
      }
      if (c.ph === 1) {
        const dx = c.tx - c.x, dy = c.ty - c.y, L = Math.hypot(dx, dy), s = Math.min(L, 620 * dt);
        (c.x += (dx / (L || 1)) * s), (c.y += (dy / (L || 1)) * s), (c.rot += d * 26 * dt), c.img.setPosition(c.x, c.y).setRotation(c.rot);
        X.W.hitRadius(c.x, c.y, 16, c.hs, P(X, B.toss, { knock: 40, stagger: 0.8 }, d));
        if (L < 4) { (c.ph = 2), c.img.setRotation(d > 0 ? 1.2 : -1.2), sparks(sc, c.x, c.y, 6), X.snd("thud", 1.3), X.fx.shake(2); }
      }
      if (c.ph === 2 && (Math.abs(c.x - cx) < 28 || solid(X, cx + d * 14, cy))) (c.ph = 3), (c.t3 = c.t), (c.n = 0);
      if (c.ph === 2 && c.t > 1.4) (c.ph = 3), (c.t3 = c.t), (c.n = 0);
      if (c.ph === 3 && c.n < 3 && c.t - c.t3 > c.n * 0.12) {
        const i = c.n++;
        SKF.thrust(sc, cx + d * 8, cy + [-4, 4, -2][i], d > 0 ? 0 : Math.PI, 26, { w: 3, d: 0.12, pal: STEEL });
        X.W.hitRect(boxF(cx, d, 0, 34), cy - 16, 34, 32, new Set(), P(X, B.punch * (i === 2 ? 1.5 : 1), { knock: i === 2 ? 120 : 10, stagger: 0.4 }, d));
        X.snd("punch", 1.1 + i * 0.1), i === 2 && X.fx.shake(3);
      }
      if (c.ph === 3 && c.t - c.t3 > 0.42) {
        (c.ph = 4), (c.t4 = c.t), c.img.destroy(), (c.img = null), (p.wThrown = !1);
        SKF.slash(sc, cx + d * 8, cy, 44, d > 0 ? 1.3 : Math.PI - 1.3, d > 0 ? -1.5 : Math.PI + 1.5, { w: 4, ry: 44, d: 0.25, pal: STEEL });
        X.W.hitRect(boxF(cx, d, -6, 54), cy - 46, 60, 66, new Set(), P(X, B.rip, { knock: 160, stagger: 0.8, arc: "heavy" }, d));
        for (const t of inBox(X, boxF(cx, d, -6, 54), cy - 46, 60, 66)) isLight(X, t) && (t.body.vy = -320);
        X.fx.shake(4), X.fx.stop(0.07), X.snd("crit", 0.9);
      }
      c.ph === 4 && c.t - c.t4 > 0.25 && (c.done = !0);
    },
    end(X, c) { c.img?.destroy(), (X.p.wThrown = !1); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.ph === 1 ? 2 : c.ph === 2 ? 3 : c.ph === 3 ? 3 + (c.n % 2) : 5),
  });

  // ── 발검궁 · 대검 화살: 메긴 대검을 쏘아 벽까지 줄지은 적을 모두 꿰뚫고 땅에 칼자국 ──
  const greatArrow = (F, B) => ({
    dur: 1.3,
    start(X, c) { X.snd("bow", 0.7); },
    move: lock(0.5),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cy = b.y - 22;
      c.t < 0.4 && Math.random() < 0.4 && glint(sc, p.cx + d * rnd(10, 40), cy + rnd(-3, 3), 1);
      if (!c.go && c.t > 0.4) {
        (c.go = 1), (c.x = p.cx + d * 14), (c.x0 = c.x), (c.hs = new Set()), (c.g = gfx(X, 20.7)), X.snd("crit", 0.8), X.fx.shake(3);
        b.vx = -d * 120;
      }
      if (c.go && c.g) {
        c.x += d * B.speed * dt;
        const end = Math.abs(c.x - c.x0) > B.range || solid(X, c.x + d * 20, cy);
        c.g.clear().fillStyle(0x3a383e, 1).fillRect(Math.min(c.x, c.x - d * 60), cy - 3, 60, 7).fillStyle(0xe0dcd4, 1).fillRect(Math.min(c.x, c.x - d * 58), cy - 2, 56, 4).fillStyle(0xfaf4e8, 1).fillRect(Math.min(c.x, c.x - d * 56), cy - 2, 52, 1).fillStyle(0xc09a38, 1).fillRect(c.x - d * 62 - 2, cy - 6, 4, 13);
        X.W.hitRect(c.x - 16, cy - 12, 32, 24, c.hs, P(X, B.blade, { knock: 160, stagger: 0.7 }, d));
        streak(sc, c.x - d * 90, cy + rnd(-5, 5), c.x - d * 60, cy + rnd(-5, 5), 0xe0dcd4, 1, 140);
        if (end) {
          sparks(sc, c.x + d * 14, cy, 10), X.snd("thud", 1), c.g.destroy(), (c.g = null);
          const x0 = c.x0, x1 = c.x, gy = groundY(X, (x0 + x1) / 2, b.y - 6);
          flash(X, 0.6, (g, k) => g.lineStyle(2, 0xfff0c0, 0.8 * (1 - k)).lineBetween(x0, gy - 1, x1, gy - 1), 20.2);
        }
      }
      c.go && !c.g && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.4 ? 1 : c.t < 0.5 ? 2 : c.t < 0.7 ? 3 : c.t < 0.9 ? 4 : 5),
  });

  // ── 노포 · 노포 발사: 무릎 꿇고 감아 당겨, 셋까지 꿰는 창 볼트 — 마지막 꿴 적은 박혀 멈춤 ──
  const ballista = (F, B) => ({
    dur: 1.5,
    start(X, c) { X.snd("bow", 0.6); },
    move: lock(0.4),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cy = b.y - 18;
      if (!c.go && c.t > 0.5) {
        (c.go = 1), (c.x = p.cx + d * 18), (c.n = 0), (c.hs = new Set()), (c.g = gfx(X, 20.7)), (c.last = null), X.snd("crit", 0.6), X.fx.shake(4), (b.vx = -d * 160);
      }
      if (!c.go && Math.random() < 0.3) glint(sc, p.cx + d * 20, cy, 1);
      if (c.g) {
        c.x += d * B.speed * dt;
        for (const t of inBox(X, c.x - 10, cy - 14, 20, 28)) if (!c.hs.has(t) && c.n < 3) c.hs.add(t), c.n++, hit(X, t, P(X, B.bolt, { knock: 40, stagger: 0.8 }, d)), sparks(sc, t.body.x, cy, 6), (c.last = t);
        for (const t of c.hs) !t.dead && t === c.last && ((t.body.x = c.x - d * 6), (t.body.vx = 0));
        c.g.clear().fillStyle(0x8a6a44, 1).fillRect(Math.min(c.x, c.x - d * 44), cy - 1, 44, 3).fillStyle(0xc4beb2, 1).fillRect(c.x - (d > 0 ? 0 : 8), cy - 3, 8, 7).fillStyle(0xfaf4e8, 1).fillRect(c.x + (d > 0 ? 6 : -8), cy - 1, 2, 3);
        Math.random() < 0.6 && streak(sc, c.x - d * 60, cy, c.x - d * 44, cy, 0xd8d0c0, 1, 120);
        if (solid(X, c.x + d * 8, cy) || Math.abs(c.x - p.cx) > B.range) {
          c.g.destroy(), (c.g = null), sparks(sc, c.x, cy, 10), VFX.puff(sc, "wood", "none", c.x, cy, 8), X.snd("thud", 0.8), X.fx.shake(3);
          c.last && !c.last.dead && (stun(c.last, B.pin), hit(X, c.last, P(X, B.pin_hit, { knock: 0, stagger: 1 }, d)));
        }
      }
      c.go && !c.g && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.25 ? 0 : c.t < 0.5 ? 1 : c.t < 0.6 ? 2 : c.t < 0.8 ? 3 : c.t < 1 ? 4 : 5),
  });

  // ── 회전톱 대검 · 톱날 갈기: 원반을 돌려 날을 내밀고 1초 동안 밀고 나가며 여덟 번 ──
  const sawGrind = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.n = 0), X.snd("swing", 1.2); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t > 0.15 && c.t < 0.15 + B.time ? c.dir * B.walk : b.vx * 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      if (c.t > 0.15 && c.n < B.n && c.t > 0.15 + (c.n * B.time) / B.n) {
        const i = c.n++, last = i === B.n - 1, x0 = boxF(cx, d, 0, 52);
        X.W.hitRect(x0, cy - 14, 52, 28, new Set(), P(X, B.grind * (last ? 2 : 1), { knock: last ? 200 : 26, stagger: 0.4 }, d));
        for (const t of inBox(X, x0, cy - 14, 52, 28)) sparks(sc, t.body.x - d * 4, cy + rnd(-6, 6), 3);
        SKF.slash(sc, cx + d * 12, cy, 9, 0, TAU, { w: 2, ry: 9, d: 0.08, pal: STEEL });
        sparks(sc, cx + d * 14, cy + 4, 2), X.snd("swing_quick", 1.6 + (i % 2) * 0.1), X.fx.shake(1), last && (X.fx.shake(4), X.snd("crit", 1));
      }
      c.t > 0.15 + B.time + 0.25 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < 0.15 + B_SAW ? 1 + (Math.floor(c.t / 0.05) % 3) : c.t < 1.35 ? 4 : 5),
  });
  const B_SAW = 1.0;

  // ── 마정 대검 · 마력 해방: 세 배 크기 빛의 대검이 머리 위에서 앞으로 내리쳐 앞 땅을 길게 벰 ──
  const spectralBlade = (F, B) => ({
    dur: 1.5,
    start(X, c) { X.snd("magic", 0.6); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, gy = b.y;
      c.t < 0.4 && Math.random() < 0.5 && VFX.puff(sc, "star", "none", cx + rnd(-10, 10), gy - 60 + rnd(-10, 10), 1);
      if (!c.go && c.t > 0.3) {
        c.go = 1;
        const L = Math.min(B.len, wallAt(X, cx, gy - 12, d, B.len + 10)), ox = cx + d * 6, oy = gy - 30;
        flash(X, 0.5, (g, k) => {
          const f = Math.min(1, k / 0.35), al = k < 0.6 ? 0.9 : 0.9 * (1 - (k - 0.6) / 0.4);
          const ang = d > 0 ? -Math.PI / 2 + (Math.PI / 2 + 0.08) * f * f : -Math.PI / 2 - (Math.PI / 2 + 0.08) * f * f;
          const ex = ox + Math.cos(ang) * L, ey = oy + Math.sin(ang) * L;
          g.lineStyle(16, 0x5a3890, al * 0.35).lineBetween(ox, oy, ex, ey), g.lineStyle(9, 0xa878e0, al * 0.8).lineBetween(ox, oy, ex, ey), g.lineStyle(3, 0xf6eaff, al).lineBetween(ox, oy, ex, ey);
        }, 20.8);
        X.snd("swingHeavy", 0.6);
      }
      if (c.go && !c.hit && c.t > 0.48) {
        c.hit = 1;
        const L = Math.min(B.len, wallAt(X, cx, gy - 12, d, B.len + 10)), x0 = boxF(cx, d, 0, L);
        X.W.hitRect(x0, gy - 36, L, 38, new Set(), P(X, B.blade, { knock: 180, stagger: 0.9, arc: "heavy" }, d));
        for (let x = 10; x < L; x += 18) VFX.puff(sc, "star", "none", cx + d * x, gy - 6, 1), dust(sc, cx + d * x, gy, 2);
        SKF.shock(sc, cx + d * L * 0.6, gy, L * 0.5, { flat: 1, w: 2, d: 0.35, pal: PAL.arcane }), X.fx.shake(6), X.fx.stop(0.09), X.snd("crit", 0.7);
      }
      c.t > 0.95 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < 0.3 ? 1 : c.t < 0.4 ? 2 : c.t < 0.6 ? 3 : c.t < 0.8 ? 4 : 5),
  });

  // ── 금서 대검 · 봉인 해제: 앞 땅에 봉인 진 — 둘레 적을 가운데로 끌어모으고, 뛰어들어 가운데를 내려찍음 ──
  const sealBreak = (F, B) => ({
    dur: 1.8,
    start(X, c) {
      const p = X.p, b = p.body, d = c.dir, at = Math.min(B.at, wallAt(X, p.cx, b.y - 14, d, B.at + 10));
      (c.x = p.cx + d * at), (c.gy = groundY(X, c.x, b.y - 6)), (c.g = gfx(X, 20.2, 1)), X.snd("magic", 0.7);
    },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 1) b.vx = (c.x - X.p.cx) * 7;
      else b.vx *= 0.6;
      b.vy = Math.min(600, b.vy + 1500 * dt);
      return !0;
    },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, R = B.r;
      c.g.clear();
      if (!c.ph) {
        const k = Math.min(1, c.t / 0.2);
        c.g.lineStyle(2, 0xa878e0, 0.8).strokeEllipse(c.x, c.gy - 2, R * 2 * k, R * 0.5 * k).lineStyle(1, 0xf6eaff, 0.9).strokeEllipse(c.x, c.gy - 2, R * 1.4 * k, R * 0.35 * k);
        for (let i = 0; i < 6; i++) { const a = c.t * 3 + (i * TAU) / 6; c.g.fillStyle(0xe0c8ff, 0.9).fillRect(c.x + Math.cos(a) * R * k - 1, c.gy - 2 + Math.sin(a) * R * 0.25 * k - 3, 3, 5); }
        for (const t of alive(X)) { const dx = c.x - t.body.x; Math.abs(dx) < R + 30 && Math.abs(t.body.y - c.gy) < 50 && (t.body.vx = dx * B.pull * dt * 60 * 0.1); }
        Math.random() < 0.4 && VFX.puff(sc, "star", "none", c.x + rnd(-R, R), c.gy - rnd(4, 30), 1);
        if (c.t > B.hold) { (c.ph = 1), (b.vy = -360), (b.onGround = !1), X.snd("jump"); }
      }
      if (c.ph === 1 && b.vy > 0 && !c.slam && (b.onGround || c.t > B.hold + 0.6)) {
        c.slam = 1, (c.ts = c.t);
        X.W.hitRadius(c.x, c.gy - 14, R, new Set(), P(X, B.slam, { knock: 200, stagger: 0.9, arc: "heavy" }, d));
        SKF.shock(sc, c.x, c.gy, R + 10, { flat: 1, w: 3, d: 0.4, pal: PAL.arcane }), crackFx(sc, c.x, c.gy, 30, d), VFX.puff(sc, "star", "none", c.x, c.gy - 10, 10);
        X.fx.shake(6), X.fx.stop(0.09), X.snd("crit", 0.8);
      }
      c.slam && c.t - c.ts > 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, !c.ph ? (c.t < 0.2 ? 0 : 1) : !c.slam ? 2 : c.t - c.ts < 0.12 ? 3 : c.t - c.ts < 0.22 ? 4 : 5),
  });

  // ── 사슬 대검 · 사슬 당기기: 대검을 사슬째 던져 박고 — 가벼운 적은 끌어와 찍고, 무거운 적 · 벽이면 내가 날아가 찍음 ──
  const chainYank = (F, B) => ({
    dur: 2.0,
    start(X, c) { (c.ph = 0), (c.g = gfx(X, 20.6)), X.snd("swing", 0.8); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 3) { const dx = c.x - X.p.cx; (b.vx = Math.sign(dx) * Math.min(520, Math.abs(dx) * 9)), (b.vy = -40); }
      else (b.vx *= 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, hx = p.cx + d * 6, hy = b.y - 24;
      if (c.ph === 0 && c.t > 0.18) {
        (c.ph = 1), (p.wThrown = !0);
        const ws = X.W.ws;
        (c.img = sc.add.image(ws.x, ws.y, ws.texture.key).setDepth(21)), (c.x = ws.x), (c.y = ws.y), (c.rot = 0), X.snd("swingHeavy", 1);
        const t = front(X, d, B.reach), reach = wallAt(X, hx, hy, d, B.reach);
        (c.tgt = t), (c.tx = t ? t.body.x : hx + d * reach), (c.ty = t ? cen(t)[1] : hy), (c.wall = !t && reach < B.reach);
      }
      if (c.ph === 1) {
        const dx = c.tx - c.x, dy = c.ty - c.y, L = Math.hypot(dx, dy), s = Math.min(L, 700 * dt);
        (c.x += (dx / (L || 1)) * s), (c.y += (dy / (L || 1)) * s), (c.rot += d * 22 * dt);
        if (L < 4) {
          const t = c.tgt;
          t && !t.dead && (hit(X, t, P(X, B.stick, { knock: 0, stagger: 1 }, d)), sparks(sc, c.x, c.y, 6));
          (c.light = t && !t.dead && isLight(X, t)), (c.ph = c.light ? 2 : t || c.wall ? 3 : 5), (c.tp = c.t), X.snd("thud", 1.2), (c.x0 = t?.body.x);
        }
      }
      if (c.ph === 2) {
        const k = Math.min(1, (c.t - c.tp) / 0.25), t = c.tgt, dest = p.cx + d * 30;
        if (t && !t.dead) (t.body.x = c.x0 + (dest - c.x0) * k), (t.body.vx = 0), (t.body.vy = 0), (c.x = t.body.x), (c.y = t.body.y - t.body.h / 2);
        else (c.x += (hx - c.x) * k);
        k >= 1 && ((c.ph = 4), (c.tp = c.t));
      }
      if (c.ph === 3 && (Math.abs(c.x - p.cx) < 26 || c.t - c.tp > 0.6)) (c.ph = 4), (c.tp = c.t);
      if (c.ph === 5) { const k = Math.min(1, (c.t - c.tp) / 0.25); (c.x += (hx - c.x) * k), (c.y += (hy - c.y) * k); k >= 1 && ((c.ph = 6), (c.tp = c.t)); }
      if (c.ph === 4 && !c.slam) {
        c.slam = 1, c.img?.destroy(), (c.img = null), (p.wThrown = !1), c.g.clear();
        const x = p.cx + d * 26, gy = groundY(X, x, b.y - 6);
        X.W.hitRect(boxF(p.cx, d, -6, 50), gy - 50, 56, 52, new Set(), P(X, B.slam, { knock: 180, stagger: 0.9, arc: "heavy" }, d));
        SKF.shock(sc, x, gy, 34, { flat: 1, w: 3, d: 0.35, pal: STEEL }), crackFx(sc, x, gy, 24, d), dust(sc, x, gy, 10), X.fx.shake(6), X.fx.stop(0.08), X.snd("crit", 0.8);
      }
      if (c.ph === 6) c.img?.destroy(), (c.img = null), (p.wThrown = !1), c.g.clear(), (c.ph = 7);
      if (c.img) { c.ph > 1 ? c.img.setRotation(d > 0 ? 1.3 : -1.3) : c.img.setRotation(c.rot); c.img.setPosition(Math.round(c.x), Math.round(c.y)); ropeLine(c.g, hx, hy, c.x, c.y, c.ph === 1 ? 0.6 : 1, "chain", X.W); }
      ((c.ph === 4 && c.t - c.tp > 0.3) || (c.ph === 7)) && (c.done = !0);
    },
    end(X, c) { c.img?.destroy(), c.g?.destroy(), (X.p.wThrown = !1); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 : c.ph === 2 || c.ph === 5 ? 2 : c.ph === 3 ? 3 : c.ph === 4 ? 4 : 5),
  });

  // ── 화산 대검 · 분화: 칼을 꽂으면 앞으로 다섯 군데 땅에서 차례로 용암이 솟구침 (치고 띄우고 태움) ──
  const eruption = (F, B) => ({
    dur: 1.8,
    start(X, c) { X.snd("swing", 0.6); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (!c.go && c.t > 0.28) {
        c.go = 1;
        const gx = p.cx + d * 22, gy0 = groundY(X, gx, b.y - 6);
        SKF.shock(sc, gx, gy0, 24, { flat: 1, w: 3, d: 0.3, pal: PAL.fire }), crackFx(sc, gx, gy0, 50, d), X.fx.shake(4), X.snd("thud", 0.7);
        let stop = !1;
        for (let j = 0; j < 5; j++) {
          const x = gx + d * (20 + j * B.gap);
          X.sc.time.delayedCall(100 + j * 110, () => {
            if (stop) return;
            const gy = groundY(X, x, b.y - 6);
            if (solid(X, x, gy - 14)) return void (stop = !0);
            flash(X, 0.45, (g, k) => { const h = 70 * Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * (1 - Math.max(0, k - 0.6) / 0.4); g.fillStyle(0xc04a18, 0.8).fillRect(x - 9, gy - h, 18, h).fillStyle(0xff8a30, 0.9).fillRect(x - 6, gy - h, 12, h).fillStyle(0xfff0c0, 1).fillRect(x - 2, gy - h, 4, h); });
            X.W.hitRect(x - 14, gy - 70, 28, 72, new Set(), { ...P(X, B.geyser, { knock: 40, stagger: 0.7 }, d), status: BURN(B.burn) });
            for (const t of inBox(X, x - 14, gy - 70, 28, 72)) isLight(X, t) && (t.body.vy = -380);
            VFX.puff(sc, "flame", "fire", x, gy - 20, 8), dust(sc, x, gy, 5), X.fx.shake(2), X.snd("fire", 0.9 + j * 0.08);
          });
        }
      }
      c.t > 1.0 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.14 ? 0 : c.t < 0.28 ? 1 : c.t < 0.5 ? 2 : c.t < 0.9 ? 3 : 5),
  });

  // ── 태풍 대검 · 태풍 베기: 세 바퀴 돌아 둘레를 베고, 앞에 1.2초 회오리 (빨아들이며 연달아 벰) ──
  const typhoonCut = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.turn = -1), X.snd("swing", 1); },
    move: lock(0.7),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20, u = c.t / B.every, i = Math.floor(u);
      if (i !== c.turn && i < 3) {
        c.turn = i;
        SKF.slash(sc, cx, cy, B.r, 0, TAU, { w: 3, ry: B.r * 0.55, d: 0.22, pal: PAL.wind, sweep: 0.9 });
        X.W.hitRadius(cx, cy, B.r + 4, new Set(), P(X, B.spin, { knock: 60, stagger: 0.4, arc: "spin" }, d));
        VFX.puff(sc, "leaf", "wind", cx + rnd(-B.r, B.r), cy, 3), X.snd("swing_quick", 1.1 + i * 0.12);
      }
      if (!c.tw && c.t > B.every * 3) {
        c.tw = 1;
        let x = p.cx + d * Math.min(B.at, wallAt(X, cx, cy, d, B.at + 10));
        const gy = groundY(X, x, b.y - 6), g = gfx(X, 20.6, 1);
        let T = 0, next = 0;
        addItem(X, {
          tick(dt) {
            T += dt, g.clear();
            for (let k = 0; k < 7; k++) { const yy = gy - 6 - k * 9, w = 8 + k * 3.5, ph = T * 14 + k; g.lineStyle(2, k % 2 ? 0x5ac0a0 : 0xc8f4e4, 0.7).strokeEllipse(x + Math.sin(ph) * 3, yy, w * 2, 6); }
            for (const t of alive(X)) { const dx = x - t.body.x; Math.abs(dx) < 70 && Math.abs(t.body.y - gy) < 60 && (t.body.vx += dx * 0.6); }
            if (T > next) { next += 0.15; X.W.hitRect(x - 18, gy - 66, 36, 68, new Set(), P(X, B.cyc, { knock: 0, stagger: 0.3 }, d)); for (const t of inBox(X, x - 18, gy - 66, 36, 68)) isLight(X, t) && (t.body.vy = Math.min(t.body.vy, -120)); }
            Math.random() < 0.4 && VFX.puff(sc, "leaf", "wind", x + rnd(-12, 12), gy - rnd(10, 60), 1);
            return T < B.life;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
        X.snd("swingHeavy", 1.3);
      }
      c.t > B.every * 3 + 0.25 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.05 ? 0 : c.t < 0.75 ? 1 + (Math.floor(c.t / 0.06) % 3) : c.t < 0.85 ? 4 : 5),
  });

  return { highlandCharge, sevenBranch, pataSpiral, crescentMoon, guillotine, wedgeWall, harpeReap, swordToss, greatArrow, ballista, sawGrind, spectralBlade, sealBreak, chainYank, eruption, typhoonCut };
}
