// 무기+무기 융합 형태 특수 10판 (12/13 밤, docs/plan/ww-remake-1213b.md): 대낫 줄 — 수확의 춤 · 움켜 갈기 · 초승 회귀 · 낫 덫 · 낫 궤도 · 영혼 수확 · 명부 묶기 · 거둬 감기 · 들불 · 돌개 거두기
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as FXL from "./fxline.js";
import * as SKF from "./skillfx.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const STEEL = [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e];
const PAL = { fire: [0xfff0c0, 0xffd890, 0xff8a30, 0xc04a18, 0x5a1a08], wind: [0xf0fff8, 0xc8f4e4, 0x5ac0a0, 0x2a7a68, 0x123a30], arcane: [0xfff4ff, 0xe0c8ff, 0xa878e0, 0x5a3890, 0x2a1848] };
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });
const BLEED = (p = 0.2, d = 4) => ({ type: "bleed", chance: 1, dur: d, power: p });

export function formSpecials10(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, VFX, streak, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const front = (X, d, reach, up = 60) => { const p = X.p, b = p.body; let best = null, bd = reach; for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > -6 && dx < bd && t.body.y > b.y - up && t.body.y - t.body.h < b.y + 6 && ((bd = dx), (best = t)); } return best; };
  const inBox = (X, x, y, w, h) => alive(X).filter((t) => t.body.x + 6 > x && t.body.x - 6 < x + w && t.body.y > y && t.body.y - t.body.h < y + h);
  const boxF = (cx, d, near, far) => (d > 0 ? cx + near : cx - far);
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const gfx = (X, depth = 20.6, add = 0) => { const g = FXL.g(X.sc).setDepth(depth); add && g.setBlendMode(1); return g; };
  const flash = (X, T, draw, depth = 20.7, add = 1) => { const g = gfx(X, depth, add); let t = 0; addItem(X, { tick(dt) { t += dt; g.clear(); draw(g, Math.min(1, t / T)); return t < T; }, kill() { g.destroy(); }, shift() {} }); };
  const wallAt = (X, x0, y, d, reach) => { for (let s = 8; s < reach; s += 6) if (solid(X, x0 + d * s, y)) return s - 4; return reach; };
  // 적을 (x, y발)로 끌어당김 — 무거운 적·보스는 k배만
  const tug = (X, t, x, y, k, dt) => { const w = isLight(X, t) ? 1 : 0.25; (t.body.vx = (x - t.body.x) * k * w), y != null && w === 1 && (t.body.vy = (y - t.body.y) * k * w); t.body.vx = Math.max(-500, Math.min(500, t.body.vx)); return dt; };
  // 초승달 낫날 하나 그리기 (중심 x,y · 크기 r · 각 a)
  const crescent = (g, x, y, r, a, col = 0xe0dcd4, edge = 0xfaf4e8) => {
    g.fillStyle(col, 1);
    for (let i = 0; i <= 10; i++) { const q = a - 1.3 + (i / 10) * 2.6, w = 3.2 * Math.sin((i / 10) * Math.PI) + 0.6; g.fillCircle(x + Math.cos(q) * r, y + Math.sin(q) * r, w); }
    g.fillStyle(edge, 1);
    for (let i = 1; i < 10; i++) { const q = a - 1.3 + (i / 10) * 2.6; g.fillCircle(x + Math.cos(q) * (r - 2), y + Math.sin(q) * (r - 2), 0.9); }
  };
  // 크게 거둬 베기 한 번 (앞 상자) — 반달 칼자국
  const reap = (X, d, w, h, mult, prm, pal = STEEL, st) => {
    const p = X.p, b = p.body, cx = p.cx;
    X.W.hitRect(boxF(cx, d, -6, w), b.y - h, w + 6, h + 4, new Set(), { ...P(X, mult, prm, d), ...(st ? { status: st } : {}) });
    SKF.slash(X.sc, cx + d * 6, b.y - h * 0.5, w * 0.8, d > 0 ? -1.9 : Math.PI + 1.9, d > 0 ? 1.0 : Math.PI - 1.0, { w: 7, ry: h * 0.55, d: 0.24, pal });
  };

  // ── 쌍날 대낫 · 수확의 춤: 둘레로 두 바퀴 돌며 끌어 모으고 → 가로로 크게 거둠 (체력 1/4 아래 두 배) ──
  const reaperWaltz = (F, B) => ({
    dur: 1.7,
    start(X, c) { (c.n = 0), (c.ang = 0), X.snd("swing", 0.9); },
    move: lock(0.5),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      if (c.t < B.time) {
        c.ang += (TAU * 2 / B.time) * dt;
        const turn = Math.floor(c.ang / Math.PI);
        if (turn > c.n - 1 && c.n < 4) {
          c.n++;
          X.W.hitRadius(cx, cy, B.r, new Set(), P(X, B.spin, { knock: 0, stagger: 0.4, arc: "spin" }, d));
          SKF.slash(sc, cx, cy, B.r - 8, c.n % 2 ? 0 : Math.PI, c.n % 2 ? Math.PI : TAU, { w: 4, ry: 14, d: 0.2, pal: STEEL, sweep: 0.9 });
          X.snd("swing", 1 + c.n * 0.08);
        }
        for (const t of alive(X)) { const dx = t.body.x - cx; Math.abs(dx) < B.pull && Math.abs(t.body.y - b.y) < 50 && Math.abs(dx) > 14 && tug(X, t, cx + Math.sign(dx) * 14, null, 4, dt); }
        p.facing = Math.cos(c.ang) >= 0 ? d : -d;
      } else if (!c.cut) {
        (c.cut = 1), (p.facing = d);
        const x0 = boxF(cx, d, -10, B.w), hs = inBox(X, x0, b.y - 40, B.w + 10, 44);
        for (const t of hs) { const low = t.hp / t.maxHp < 0.25; hit(X, t, P(X, B.reap * (low ? 2 : 1), { knock: 160, stagger: 1, arc: "heavy" }, d)), low && (sparks(sc, t.body.x, t.body.y - 10, 10), VFX.puff(sc, "blood", "none", t.body.x, t.body.y - 10, 6)); }
        SKF.slash(sc, cx, b.y - 18, B.w * 0.6, d > 0 ? Math.PI - 0.3 : 0.3, d > 0 ? 0.3 : Math.PI - 0.3, { w: 8, ry: 12, d: 0.28, pal: STEEL });
        X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.8);
      }
      c.t > B.time + 0.4 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < B_RW ? 1 + (Math.floor(c.t / (B_RW / 6)) % 3) : c.t < B_RW + 0.12 ? 4 : 5),
  });
  const B_RW = 0.9;

  // ── 갈퀴손 · 움켜 갈기: 앞 적을 움켜 들고 다섯 번 긁어 피 → 땅에 내던짐 (무거우면 제자리에서 긁기) ──
  const harvestClaw = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.tg = front(X, c.dir, B.reach, 50)), (c.n = 0), X.snd("swing", 1.4); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, t = c.tg && !c.tg.dead ? c.tg : null;
      if (!t) { if (c.t > 0.15 && !c.miss) { c.miss = 1; X.W.hitRect(boxF(cx, d, 0, 40), b.y - 30, 40, 30, new Set(), { ...P(X, B.claw, { knock: 40, stagger: 0.5 }, d), status: BLEED(B.bleed, 4) }), SKF.slash(sc, cx + d * 18, b.y - 16, 18, -1, 1, { w: 4, d: 0.18, pal: STEEL }); } c.t > 0.5 && (c.done = !0); return; }
      const lift = isLight(X, t);
      if (c.t > 0.12 && !c.grab) (c.grab = 1), (c.lift = lift), hit(X, t, P(X, B.claw, { knock: 0, stagger: 1 }, d)), X.snd("punch", 1);
      if (c.grab && !c.thrown) {
        const hx = cx + d * 16, hy = c.lift ? b.y - 22 : t.body.y;
        c.lift && ((t.body.x = hx), (t.body.y = Math.min(t.body.y, hy + t.body.h * 0.4)), (t.body.vx = 0), (t.body.vy = 0));
        stun(t, 0.15);
        if (c.n < 5 && c.t > 0.25 + c.n * 0.17) {
          const i = c.n++;
          hit(X, t, { ...P(X, B.claw, { knock: 0, stagger: 0.5 }, d), status: BLEED(B.bleed, 4) });
          const [tx, ty] = cen(t);
          SKF.slash(sc, tx - d * 4, ty, 14, i % 2 ? -1.2 : 1.2, i % 2 ? 1.2 : -1.2, { w: 3, ry: 10, d: 0.14, pal: STEEL });
          VFX.puff(sc, "blood", "none", tx, ty, 3), X.snd("swing", 1.5 + i * 0.05);
        }
        if (c.n >= 5 && c.t > 0.25 + 5 * 0.17) {
          c.thrown = 1;
          if (c.lift) (t.body.vx = d * 60), (t.body.vy = 520);
          const gy = groundY(X, t.body.x, b.y - 6);
          hit(X, t, P(X, B.slam, { knock: 60, stagger: 1, arc: "heavy" }, d)), dust(sc, t.body.x, gy, 10), X.fx.shake(5), X.fx.stop(0.07), X.snd("thud", 0.8);
        }
      }
      c.t > 1.45 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : !c.grab ? 1 : !c.thrown ? 2 + (c.n % 2) : c.t < 1.3 ? 4 : 5),
  });

  // ── 초승 낫활 · 초승 회귀: 낫날 하나를 떼어 앞으로 크게 호를 그려 날리고 → 되돌아오며 다시 벰 ──
  const crescentReturn = (F, B) => ({
    dur: 0.7,
    start(X, c) { X.snd("swing", 1.3); },
    move: lock(0.5),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.t > 0.18 && !c.thrown) {
        c.thrown = 1;
        const oy = b.y - 26, g = gfx(X, 21), h1 = new Set(), h2 = new Set();
        let T = 0, ox = p.cx;
        addItem(X, {
          tick(dt) {
            T += dt;
            const u = Math.min(1, T / B.time), q = u * TAU, x = ox + d * B.range * 0.5 * (1 - Math.cos(q)), y = oy - Math.sin(q) * B.lift;
            const hs = u < 0.5 ? h1 : h2;
            for (const t of alive(X)) { const [tx, ty] = cen(t); !hs.has(t) && Math.hypot(tx - x, ty - y) < 16 + t.body.h * 0.3 && (hs.add(t), hit(X, t, { ...P(X, u < 0.5 ? B.out : B.back, { knock: 60, stagger: 0.6 }, u < 0.5 ? d : -d), status: BLEED(B.bleed, 3) }), sparks(sc, tx, ty, 4)); }
            g.clear(), crescent(g, x, y, 9, T * 22 * d), streak(sc, x, y, x - d * 6, y, 0xe0dcd4, 1, 60);
            return u < 1;
          },
          kill() { g.destroy(); },
          shift(S) { ox -= S; },
        });
        X.snd("swingHeavy", 1.5);
      }
      c.t > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : c.t < 0.18 ? 2 : c.t < 0.3 ? 3 : c.t < 0.42 ? 4 : 5),
  });

  // ── 덫낫 쇠뇌 · 낫 덫: 앞 땅 세 곳에 낫 덫 볼트를 박음 → 6초 동안 밟은 적을 베어 묶고 덫은 부서짐 ──
  const sickleTrap = (F, B) => ({
    dur: 1.0,
    start(X, c) { (c.n = 0), X.snd("shoot", 0.9); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.n < 3 && c.t > 0.12 + c.n * 0.2) {
        const i = c.n++, gy0 = b.y - 10, g = gfx(X, 20.5);
        let T = 0, gone = 0, x = p.cx + d * wallAt(X, p.cx, gy0, d, B.gap * (i + 1));
        const gy = groundY(X, x, gy0);
        streak(sc, p.cx + d * 12, b.y - 18, x, gy - 2, 0xc4beb2, 2, 120), dust(sc, x, gy, 3), X.snd("thud", 1.4);
        addItem(X, {
          tick(dt) {
            T += dt;
            if (!gone) for (const t of alive(X)) if (Math.abs(t.body.x - x) < 10 && Math.abs(t.body.y - gy) < 10) {
              gone = T;
              hit(X, t, { ...P(X, B.snap, { knock: 0, stagger: 1 }, d), status: BLEED(B.bleed, 4) }), stun(t, B.root);
              (t.body.vx = 0), sparks(sc, x, gy - 6, 8), VFX.puff(sc, "blood", "none", x, gy - 6, 4), X.snd("crit", 1.3);
              break;
            }
            g.clear();
            if (gone) { const k = (T - gone) / 0.3; g.fillStyle(0x787470, 1 - k).fillRect(x - 6 - k * 6, gy - 3, 3, 2).fillRect(x + 3 + k * 6, gy - 3, 3, 2); return k < 1; }
            const blink = Math.sin(T * 6) > 0.6 ? 0xfaf4e8 : 0xc4beb2;
            g.fillStyle(0x6a4a2a, 1).fillRect(x - 0.5, gy - 8, 1.5, 8);
            g.lineStyle(1.5, blink, 1).beginPath().arc(x - 5, gy - 2, 5, -1.4, 0.2).strokePath().beginPath().arc(x + 5, gy - 2, 5, Math.PI - 0.2, Math.PI + 1.4).strokePath();
            return T < B.life;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
      }
      c.t > 0.8 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.n <= 1 ? 1 : c.n === 2 ? 2 : c.t < 0.6 ? 3 : c.t < 0.72 ? 4 : 5),
  });

  // ── 궤도 낫 · 낫 궤도: 낫날 둘을 풀어 3초 동안 내 둘레를 돌게 함 (나는 자유롭게 움직임) ──
  const sickleOrbit = (F, B) => ({
    dur: 0.45,
    start(X, c) { X.snd("swing", 1.2); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, sc = X.sc;
      if (c.t > 0.15 && !c.rel) {
        c.rel = 1;
        const g = gfx(X, 21), hs = new Map();
        let T = 0;
        addItem(X, {
          tick(dt) {
            T += dt;
            const b = X.p.body, ox = X.p.cx, oy = b.y - 20;
            g.clear();
            for (let k = 0; k < 2; k++) {
              const a = T * B.spin + k * Math.PI, x = ox + Math.cos(a) * B.r, y = oy + Math.sin(a) * B.r * 0.55;
              crescent(g, x, y, 8, a + Math.PI / 2);
              for (const t of alive(X)) { const [tx, ty] = cen(t), last = hs.get(t) ?? -9; T - last > B.every && Math.hypot(tx - x, ty - y) < 12 + t.body.h * 0.3 && (hs.set(t, T), hit(X, t, P(X, B.cut, { knock: 30, stagger: 0.3 }, Math.sign(tx - ox) || 1)), sparks(sc, tx, ty, 2), X.snd("swing", 1.7)); }
            }
            return T < B.life;
          },
          kill() { g.destroy(); },
          shift() {},
        });
        X.snd("swingHeavy", 1.3), VFX.puff(sc, "spark", "none", p.cx, p.body.y - 20, 6);
      }
      c.t > 0.4 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.08 ? 0 : c.t < 0.15 ? 1 : c.t < 0.25 ? 3 : 5),
  });

  // ── 영혼 낫 · 영혼 수확: 크게 거둬 베면 베인 적마다 영혼이 앞 허공 한 점에 모여 → 모인 수만큼 커진 구슬이 터짐 ──
  const soulHarvest = (F, B) => ({
    dur: 1.7,
    start(X, c) { (c.souls = []), X.snd("magic", 0.8); },
    move: lock(0.4),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (c.t > 0.25 && !c.cut) {
        c.cut = 1;
        (c.ox = cx + d * B.at), (c.oy = b.y - 50);
        const hs = inBox(X, boxF(cx, d, -10, B.w), b.y - 50, B.w + 10, 54);
        reap(X, d, B.w, 50, B.reap, { knock: 60, stagger: 0.8, arc: "heavy" }, PAL.arcane);
        for (const t of hs) { const [tx, ty] = cen(t); c.souls.push({ x: tx, y: ty, T: 0 }); }
        (c.g = gfx(X, 21, 1)), X.fx.shake(3), X.snd("swingHeavy", 0.9);
      }
      if (c.cut && !c.boom) {
        const g = c.g, n = c.souls.length, rr = 4 + n * B.grow;
        g.clear();
        for (const s of c.souls) { s.T += dt; const k = Math.min(1, s.T / 0.5); s.x += (c.ox - s.x) * k * 0.2, s.y += (c.oy - s.y) * k * 0.2 - Math.sin(s.T * 8) * 0.6; g.fillStyle(0xe0c8ff, 0.8).fillCircle(s.x, s.y, 3).fillStyle(0xa878e0, 0.4).fillCircle(s.x, s.y + 3, 2); }
        const grow = Math.min(1, (c.t - 0.25) / 0.9);
        g.fillStyle(0x5a3890, 0.5).fillCircle(c.ox, c.oy, rr * grow + 2).fillStyle(0xe0c8ff, 0.85).fillCircle(c.ox, c.oy, (rr * grow) * 0.6 + 1);
        if (c.t > 1.25) {
          c.boom = 1, g.destroy();
          const R = B.r + n * B.grow * 3;
          X.W.hitRadius(c.ox, c.oy, R, new Set(), P(X, B.boom * (1 + n * B.per), { knock: 160, stagger: 1 }, d));
          flash(X, 0.35, (gg, k) => gg.fillStyle(0xa878e0, 0.5 * (1 - k)).fillCircle(c.ox, c.oy, R * (0.4 + k * 0.6)).lineStyle(2, 0xfff4ff, 1 - k).strokeCircle(c.ox, c.oy, R * (0.5 + k * 0.5)));
          VFX.puff(sc, "wisp", "arcane", c.ox, c.oy, 8 + n * 2), X.fx.shake(4 + n), X.snd("explode", 1.2);
        }
      }
      c.t > 1.5 && (c.done = !0);
    },
    end(X, c) { c.boom || c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.25 ? 1 : c.t < 0.45 ? 2 : c.t < 1.25 ? 3 : c.t < 1.35 ? 4 : 5),
  });

  // ── 명부 낫 · 명부 묶기: 책장이 앞 적들을 감아 내 앞 한곳으로 끌어 묶고 (1초) → 무더기를 크게 거둠 ──
  const ledgerBind = (F, B) => ({
    dur: 1.9,
    start(X, c) { (c.tg = alive(X).filter((t) => { const dx = (t.body.x - X.p.cx) * c.dir; return dx > -6 && dx < B.reach && Math.abs(t.body.y - X.p.body.y) < 70; })), X.snd("magic", 1.1); },
    move: lock(0.4),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, px = cx + d * B.at, gy = groundY(X, px, b.y - 6);
      if (c.t < 0.9) {
        const g = (c.g ??= gfx(X, 21));
        g.clear();
        for (const t of c.tg) {
          if (t.dead) continue;
          const [tx, ty] = cen(t);
          c.t > 0.2 && (tug(X, t, px, null, 6, dt), stun(t, 0.15));
          for (let i = 0; i < 3; i++) { const q = c.t * 10 + i * 2.1, ex = tx + Math.cos(q) * 9, ey = ty + Math.sin(q) * 6; g.fillStyle(0xf0e6cc, 1).fillRect(ex - 2, ey - 1.5, 4, 3).fillStyle(0x3a2a1a, 1).fillRect(ex - 1, ey - 0.5, 2, 1); }
          c.t > 0.2 && g.lineStyle(1, 0xf0e6cc, 0.5).lineBetween(tx, ty, px, gy - 12);
        }
      } else if (!c.bound) {
        c.bound = 1, c.g?.destroy(), (c.g = null);
        for (const t of c.tg) t.dead || (stun(t, B.bind), hit(X, t, P(X, B.bindHit, { knock: 0, stagger: 1 }, d)));
        flash(X, 0.4, (g, k) => g.lineStyle(2, 0xf0e6cc, 1 - k).strokeEllipse(px, gy - 14, 40 - k * 10, 30 - k * 8)), X.snd("magic", 0.7);
      } else if (c.t > 1.15 && !c.cut) {
        c.cut = 1;
        X.W.hitRect(px - 30, gy - 50, 60, 52, new Set(), P(X, B.reap, { knock: 180, stagger: 1, arc: "heavy" }, d));
        SKF.slash(sc, px - d * 10, gy - 24, 36, d > 0 ? -1.9 : Math.PI + 1.9, d > 0 ? 1.0 : Math.PI - 1.0, { w: 8, ry: 28, d: 0.26, pal: STEEL });
        VFX.puff(sc, "leaf", "none", px, gy - 20, 8), X.fx.shake(6), X.fx.stop(0.08), X.snd("crit", 0.8);
      }
      c.t > 1.6 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.9 ? 1 + (Math.floor(c.t / 0.2) % 2) : c.t < 1.15 ? 3 : c.t < 1.35 ? 4 : 5),
  });

  // ── 쇄겸 대낫 · 거둬 감기: 낫을 적 너머로 던져 등에 걸고 → 감아 들이며 끌어옴 (길 위 적도 벰) → 손에서 크게 거둠 ──
  const reapLasso = (F, B) => ({
    dur: 2.0,
    start(X, c) { (c.ph = 0), (c.cf = { a: c.dir > 0 ? 0 : Math.PI, len: 12, lag: 0.002, slack: 0 }), (c.tg = front(X, c.dir, B.reach, 70)), (c.hs = new Set()), X.snd("swing", 1.1); },
    move: lock(0.4),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20, t = c.tg && !c.tg.dead ? c.tg : null;
      if (c.ph === 0) {
        const far = t ? Math.abs(t.body.x - cx) + 16 : B.reach * 0.7, k = Math.min(1, c.t / 0.25);
        (c.cf.a = d > 0 ? -0.25 + k * 0.4 : Math.PI + 0.25 - k * 0.4), (c.cf.len = 12 + (far - 12) * k);
        if (k >= 1) { (c.ph = t ? 1 : 3), (c.t1 = c.t); t && (hit(X, t, { ...P(X, B.hook, { knock: 0, stagger: 1 }, -d), status: BLEED(B.bleed, 4) }), sparks(sc, t.body.x + d * 6, t.body.y - 10, 6), X.snd("punch", 1)); }
      }
      if (c.ph === 1) {
        const want = cx + d * 22, k = Math.min(1, (c.t - c.t1) / B.reel);
        if (t) {
          const w = isLight(X, t) ? 1 : 0.35, nx = t.body.x + (want - t.body.x) * Math.min(1, dt * 10) * w;
          (t.body.x = nx), (t.body.vx = 0), stun(t, 0.15);
          (c.cf.len = Math.max(14, Math.abs(nx - cx) + 10)), (c.cf.a = Math.atan2(t.body.y - 10 - cy, nx + d * 10 - cx));
          const x0 = Math.min(cx, nx), x1 = Math.max(cx, nx);
          for (const o of alive(X)) o !== t && !c.hs.has(o) && o.body.x > x0 && o.body.x < x1 && Math.abs(o.body.y - b.y) < 40 && (c.hs.add(o), hit(X, o, P(X, B.drag, { knock: 30, stagger: 0.6 }, -d)), sparks(sc, o.body.x, o.body.y - 10, 3));
          streak(sc, nx, t.body.y - 10, nx + d * 10, t.body.y - 10, 0xc4beb2, 1, 60);
        }
        (k >= 1 || !t) && ((c.ph = 2), (c.t2 = c.t));
      }
      if (c.ph === 2 && !c.cut && c.t - c.t2 > 0.1) {
        c.cut = 1;
        (c.cf.len = 18), (c.cf.a = d > 0 ? 0.3 : Math.PI - 0.3);
        reap(X, d, 46, 44, B.reap, { knock: 200, stagger: 1, arc: "heavy" });
        X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.9);
      }
      if (c.ph === 3 || (c.ph === 2 && c.cut)) { c.t3 ??= c.t; const k = Math.min(1, (c.t - c.t3) / 0.25); (c.cf.len = c.cf.len * (1 - k) + 12 * k), (c.cf.slack = k * 0.5); k >= 1 && (c.done = !0); }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.ph === 1 ? 2 : c.ph === 2 && !c.cut ? 3 : c.ph === 2 ? 4 : 5),
  });

  // ── 들불 대낫 · 들불: 땅을 낮게 앞뒤로 거둬 벰 → 날이 지난 땅에 4초 불길 ──
  const wildfireReap = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.n = 0), X.snd("swing", 0.9); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (c.n < 2 && c.t > 0.2 + c.n * 0.35) {
        const i = c.n++, s = i ? -d : d;
        X.W.hitRect(boxF(cx, s, -8, B.w), b.y - 22, B.w + 8, 24, new Set(), { ...P(X, B.cut, { knock: 60, stagger: 0.7 }, s), status: BURN(B.burn, 3) });
        SKF.slash(sc, cx, b.y - 8, B.w * 0.8, s > 0 ? Math.PI - 0.2 : 0.2, s > 0 ? 0.2 : Math.PI - 0.2, { w: 6, ry: 8, d: 0.22, pal: PAL.fire });
        X.snd("fire", 1 + i * 0.1);
        const g = gfx(X, 20.5, 1), hs = new Map();
        let T = 0, x0 = boxF(cx, s, 0, B.w);
        addItem(X, {
          tick(dt) {
            T += dt;
            const k = Math.min(1, T / 0.25), w = B.w * k, xs = s > 0 ? x0 : x0 + B.w - w;
            g.clear();
            for (let xx = xs; xx < xs + w; xx += 6) { const gy = groundY(X, xx, b.y - 10), f = 5 + Math.sin(T * 14 + xx) * 2.5; g.fillStyle(0xc04a18, 0.7).fillTriangle(xx - 3, gy, xx + 3, gy, xx, gy - f - 3).fillStyle(0xffd890, 0.8).fillTriangle(xx - 1.5, gy, xx + 1.5, gy, xx, gy - f); }
            Math.random() < dt * 8 && VFX.puff(sc, "ember", "fire", xs + Math.random() * w, b.y - 6, 1);
            for (const t of inBox(X, xs, b.y - 30, w, 34)) { const last = hs.get(t) ?? -9; T - last > 0.5 && (hs.set(t, T), hit(X, t, { ...P(X, B.tick, { knock: 0, stagger: 0.1 }, s), status: BURN(B.burn, 3) })); }
            return T < B.life;
          },
          kill() { g.destroy(); },
          shift(S) { x0 -= S; },
        });
      }
      c.t > 1.0 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.45 ? 1 : c.t < 0.55 ? 2 : c.t < 0.8 ? 3 : c.t < 0.9 ? 4 : 5),
  });

  // ── 돌개 대낫 · 돌개 거두기: 머리 위로 휘돌려 돌개바람 → 1초 동안 빨아들이며 잇달아 벰 → 위로 날려 보냄 ──
  const galeReap = (F, B) => ({
    dur: 1.7,
    start(X, c) { (c.n = 0), X.snd("wind", 1); },
    move: lock(0.3),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, wx = cx + d * B.at, gy = groundY(X, wx, b.y - 6);
      if (c.t > 0.25 && c.t < 0.25 + B.time) {
        const g = (c.g ??= gfx(X, 20.8, 1)), u = c.t - 0.25;
        g.clear();
        for (let i = 0; i < 7; i++) { const yy = gy - 4 - i * 9, rw = 8 + i * 4, ph = u * 18 + i; g.lineStyle(2, 0xc8f4e4, 0.6).strokeEllipse(wx + Math.sin(ph) * 3, yy, rw * 2, 6); }
        for (const t of alive(X)) { const dx = t.body.x - wx; Math.abs(dx) < B.pull && Math.abs(t.body.y - b.y) < 60 && tug(X, t, wx, null, 5, dt); }
        if (c.n < B.hits && u > (c.n * B.time) / B.hits) { c.n++; X.W.hitRect(wx - 24, gy - 64, 48, 66, new Set(), P(X, B.cut, { knock: 0, stagger: 0.4 }, d)), X.snd("swing", 1.4 + c.n * 0.05); }
        Math.random() < dt * 20 && VFX.puff(sc, "leaf", "wind", wx + rnd(-20, 20), gy - rnd(0, 50), 1);
      } else if (c.t >= 0.25 + B.time && !c.up) {
        c.up = 1, c.g?.destroy(), (c.g = null);
        X.W.hitRect(wx - 28, gy - 70, 56, 72, new Set(), P(X, B.launch, { knock: 0, stagger: 1 }, d));
        for (const t of inBox(X, wx - 28, gy - 70, 56, 72)) (t.body.vy = isLight(X, t) ? -B.lift : -B.lift * 0.3);
        VFX.puff(sc, "leaf", "wind", wx, gy - 30, 12), X.fx.shake(5), X.snd("crit", 1.1);
      }
      c.t > 0.25 + B.time + 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.25 ? 1 : !c.up ? 2 + (Math.floor(c.t / 0.12) % 2) : c.t < 0.25 + B_GR + 0.15 ? 4 : 5),
  });
  const B_GR = 1.0;

  return { reaperWaltz, harvestClaw, crescentReturn, sickleTrap, sickleOrbit, soulHarvest, ledgerBind, reapLasso, wildfireReap, galeReap };
}
