// 무기+무기 융합 형태 특수 9판 (12/13 밤, docs/plan/ww-remake-1213b.md): 전쟁망치 줄 — 지진 삼연타 · 장대 넘기 · 말뚝 박기 · 탄알 비 · 바위 탄 · 포환 던지기 · 모루 낙하 · 정숙 · 담금질 · 진공 강타
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as SKF from "./skillfx.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const STEEL = [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e];
const PAL = { fire: [0xfff0c0, 0xffd890, 0xff8a30, 0xc04a18, 0x5a1a08], wind: [0xf0fff8, 0xc8f4e4, 0x5ac0a0, 0x2a7a68, 0x123a30], arcane: [0xfff4ff, 0xe0c8ff, 0xa878e0, 0x5a3890, 0x2a1848] };
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });

export function formSpecials9(H) {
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
  const onSeg = (X, x0, y0, x1, y1, w) => alive(X).filter((t) => { const [tx, ty] = cen(t), dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((tx - x0) * dx + (ty - y0) * dy) / L2)); return Math.hypot(tx - x0 - dx * u, ty - y0 - dy * u) < w + t.body.h / 2; });
  const wImg = (X) => X.sc.add.image(0, 0, X.W.ws.texture.key).setDepth(21).setOrigin(0.5, 0.5);
  // 땅 울림 고리 (반지름 r · 너비 w) — 고리 안 땅 위의 적을 치고, 가벼운 적은 위로 튐
  const quake = (X, x, gy, r, mult, prm, lift = 0) => {
    X.W.hitRect(x - r, gy - 30, r * 2, 32, new Set(), P(X, mult, prm, prm.dir ?? 1));
    lift && inBox(X, x - r, gy - 30, r * 2, 32).forEach((t) => isLight(X, t) && (t.body.vy = -lift));
    flash(X, 0.3, (g, k) => g.lineStyle(3 * (1 - k) + 1, 0xd8cfc0, 0.8 * (1 - k)).strokeEllipse(x, gy - 1, r * 2 * (0.3 + k * 0.7), 8 * (0.3 + k)));
    dust(X.sc, x - r * 0.6, gy, 4), dust(X.sc, x + r * 0.6, gy, 4), crackFx(X.sc, x, gy, r * 0.5, 1), crackFx(X.sc, x, gy, r * 0.5, -1);
  };

  // ── 공성 메 · 지진 삼연타: 세 번 내려찍을수록 넓고 세게 → 셋째에 둘레 땅에서 바위가 솟아 띄움 ──
  const quakeTriple = (F, B) => ({
    dur: 1.7,
    start(X, c) { (c.n = 0), X.snd("swing", 0.6); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (c.n < 3 && c.t > 0.3 + c.n * 0.38) {
        const i = c.n++, x = cx + d * 26, gy = groundY(X, x, b.y - 6), r = B.r * (1 + i * 0.6);
        SKF.slash(sc, cx + d * 4, b.y - 34, 40, d > 0 ? -2 : Math.PI + 2, d > 0 ? 0.6 : Math.PI - 0.6, { w: 5 + i, ry: 40, d: 0.18, pal: STEEL });
        quake(X, x, gy, r, B.slam * (1 + i * 0.4), { knock: i === 2 ? 160 : 40, stagger: 0.6 + i * 0.2, arc: "heavy", dir: d }, i === 2 ? 0 : 120);
        if (i === 2) for (let k = -2; k <= 2; k++) {
          const rx = x + k * 26, ry = groundY(X, rx, gy - 8);
          flash(X, 0.6, (g, q) => { const h = 24 * Math.sin(Math.min(1, q * 3) * Math.PI * 0.5) * (1 - Math.max(0, q - 0.7) / 0.3); g.fillStyle(0x6a5a4a, 1).fillTriangle(rx - 9, ry, rx + 9, ry, rx + rnd(-2, 2), ry - h).fillStyle(0x9a8a74, 1).fillTriangle(rx - 4, ry, rx + 2, ry, rx - 1, ry - h * 0.8); }, 20.6, 0);
          X.W.hitRect(rx - 10, ry - 30, 20, 30, new Set(), P(X, B.rock, { knock: 40, stagger: 1 }, d));
          for (const t of inBox(X, rx - 10, ry - 30, 20, 30)) isLight(X, t) && (t.body.vy = -460);
        }
        X.fx.shake(3 + i * 2), i === 2 && X.fx.stop(0.1), X.snd(i === 2 ? "crit" : "thud", 0.6 + i * 0.05);
      }
      c.t > 1.4 && (c.done = !0);
    },
    pose: (Fm, c) => { const k = (c.t - 0.1) % 0.38; return spF(Fm, c.t < 0.1 ? 0 : c.n >= 3 && c.t > 1.25 ? 5 : k < 0.15 ? 1 : k < 0.22 ? 2 : k < 0.3 ? 3 : 4); },
  });

  // ── 루체른 해머 · 장대 넘기: 망치를 앞 땅에 짚고 몸을 날려 앞 적 머리 위를 넘어, 적 뒤에 내려서며 등을 내려찍음 ──
  const lucerneVault = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.tg = front(X, c.dir, B.reach, 80)), (c.ph = 0), X.snd("swing", 1); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 1) { const k = Math.min(1, (c.t - c.t1) / B.time); (b.x = c.x0 + (c.x1 - c.x0) * k), (b.y = c.y0 - Math.sin(k * Math.PI) * B.h), (b.vx = 0), (b.vy = 0); k >= 1 && ((c.ph = 2), (c.t2 = c.t)); }
      else (b.vx *= 0.5), (b.vy = Math.min(500, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, t = c.tg && !c.tg.dead ? c.tg : null;
      if (c.ph === 0 && c.t > 0.2) {
        const tx = t ? t.body.x : p.cx + d * 60;
        (c.ph = 1), (c.t1 = c.t), (c.x0 = p.cx), (c.y0 = b.y), (c.x1 = tx + d * B.over), (c.pole = p.cx + d * 30);
        solid(X, c.x1, b.y - 20) && (c.x1 = tx - d * 10);
        dust(sc, c.pole, groundY(X, c.pole, b.y - 6), 6), X.snd("thud", 1.3), X.snd("jump", 1);
      }
      if (c.ph === 1) {
        p.iframes = Math.max(p.iframes ?? 0, 0.06);
        const g = (c.g ??= gfx(X, 20.4)), gy = groundY(X, c.pole, c.y0 - 6);
        g.clear().lineStyle(2, 0x8a5a34, 1).lineBetween(c.pole, gy, p.cx, b.y - 20);
      }
      if (c.ph === 2 && !c.smash) {
        c.smash = 1, c.g?.clear(), (p.facing = -d);
        const x = p.cx - d * 24, gy = groundY(X, x, b.y - 6);
        SKF.slash(sc, p.cx - d * 4, b.y - 34, 40, -d > 0 ? -2 : Math.PI + 2, -d > 0 ? 0.6 : Math.PI - 0.6, { w: 5, ry: 40, d: 0.2, pal: STEEL });
        X.W.hitRect(x - 22, gy - 44, 44, 46, new Set(), { ...P(X, B.smash, { knock: 200, stagger: 1, arc: "heavy" }, -d), critBonus: 0.5 });
        dust(sc, x, gy, 10), crackFx(sc, x, gy, 14, -d), X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.8);
      }
      c.ph === 2 && c.t - c.t2 > 0.35 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.ph === 1 ? 2 : c.t - c.t2 < 0.12 ? 3 : c.t - c.t2 < 0.25 ? 4 : 5),
  });

  // ── 파일 벙커 · 말뚝 박기: 0.5초 화약을 채우고 → 말뚝을 터뜨려 줄지은 적을 꿰뚫어 멀리 날림 (나는 반동으로 밀림) ──
  const pileBunker = (F, B) => ({
    dur: 1.3,
    start(X, c) { X.snd("charge", 1); },
    move(X, c, dt) { const b = X.p.body; c.fired && c.t - c.tf < 0.05 ? (b.vx = -c.dir * B.recoil) : (b.vx *= 0.85); b.vy = Math.min(400, b.vy + 1500 * dt); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 26;
      if (c.t < B.charge) { Math.random() < 0.5 && VFX.puff(sc, "smoke", "none", cx - d * 4, cy - 6, 1); Math.random() < 0.3 && VFX.puff(sc, "spark", "fire", cx, cy - 4, 1); }
      if (!c.fired && c.t >= B.charge) {
        (c.fired = 1), (c.tf = c.t);
        const L = wallAt(X, cx, cy + 4, d, B.reach);
        for (const t of onSeg(X, cx, cy + 4, cx + d * L, cy + 4, 8)) hit(X, t, P(X, B.blast, { knock: B.knock, stagger: 1, arc: "heavy" }, d)), isLight(X, t) && (t.body.vy = -200), sparks(sc, t.body.x, cy, 6);
        flash(X, 0.25, (g, k) => g.fillStyle(0xfff0c0, 1 - k).fillRect(Math.min(cx, cx + d * L * (0.4 + k * 0.6)), cy + 2, Math.abs(L * (0.4 + k * 0.6)), 4).fillStyle(0xff8a30, 0.6 * (1 - k)).fillCircle(cx + d * 14, cy + 4, 10 * (1 - k) + 2));
        VFX.puff(sc, "smoke", "none", cx - d * 6, cy, 6), VFX.puff(sc, "spark", "fire", cx + d * 16, cy + 4, 8);
        X.fx.shake(8), X.fx.stop(0.1), X.snd("crit", 0.6), X.snd("thud", 0.8);
      }
      c.fired && c.t - c.tf > 0.4 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.15 ? 0 : c.t < B_PB ? 1 + (Math.floor(c.t / 0.08) % 2) : c.t < B_PB + 0.12 ? 3 : c.t < B_PB + 0.3 ? 4 : 5),
  });
  const B_PB = 0.5;

  // ── 탄궁 · 탄알 비: 1초 동안 돌 탄 여덟 발을 낮게 튕겨 (땅에 한 번 튐 · 비틀) → 마지막 큰 탄이 크게 밀어냄 ──
  const pelletBarrage = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.n = 0), X.snd("bow", 1.2); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.n < B.n && c.t > 0.1 + (c.n * B.time) / B.n) {
        const i = c.n++, last = i === B.n - 1, r = last ? 4 : 2;
        let x = p.cx + d * 10, y = b.y - 20, vx = d * (B.speed + rnd(-20, 20)), vy = -40 + rnd(-30, 20), T = 0, hop = 0;
        const g = gfx(X, 20.8), hs = new Set();
        addItem(X, {
          tick(dt) {
            T += dt, (vy += 700 * dt), (x += vx * dt), (y += vy * dt), g.clear();
            const gy = groundY(X, x, y - 6);
            if (y >= gy - r && vy > 0) { if (hop) return dust(sc, x, gy, 2), !1; (hop = 1), (vy = -vy * 0.5), (y = gy - r), dust(sc, x, gy, 2); }
            for (const t of alive(X)) if (!hs.has(t) && Math.abs(t.body.x - x) < 8 && y > t.body.y - t.body.h && y < t.body.y + 2) { hs.add(t), hit(X, t, P(X, B.pellet * (last ? 3 : 1), { knock: last ? 260 : 20, stagger: last ? 1 : 0.6 }, d)), sparks(sc, x, y, last ? 8 : 2); if (!last) return !1; }
            g.fillStyle(0x5a4a3a, 1).fillCircle(x, y, r).fillStyle(0x9a8a74, 1).fillRect(x - r * 0.5, y - r * 0.6, Math.max(1, r * 0.6), Math.max(1, r * 0.6));
            return T < 1.2 && !solid(X, x, y);
          },
          kill() { g.destroy(); },
          shift(S) { x -= S; },
        });
        X.snd("bow", 1.4 + (i % 3) * 0.08), (b.vx -= d * 6);
      }
      c.t > 0.1 + B.time + 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.1 + B_PEL ? 1 + (Math.floor(c.t / 0.06) % 3) : c.t < 0.25 + B_PEL ? 4 : 5),
  });
  const B_PEL = 1.0;

  // ── 투석 쇠뇌 · 바위 탄: 큰 바위를 높이 쏘아 떨어뜨려 둘레를 울리고 → 앞으로 굴러가며 지나는 적을 깔아뭉갬 ──
  const boulderShot = (F, B) => ({
    dur: 0.9,
    start(X, c) { c.tg = front(X, c.dir, B.range, 90); X.snd("bow", 0.5); },
    move: lock(0.3),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (!c.shot && c.t > 0.25) {
        c.shot = 1;
        const x0 = p.cx + d * 12, y0 = b.y - 22, x1 = c.tg && !c.tg.dead ? c.tg.body.x : x0 + d * B.range * 0.6, T1 = 0.55;
        const g = gfx(X, 20.8);
        let T = 0, x = x0, y = y0, rolling = 0, rot = 0, gy = 0, hs = new Set(), sx = 0;
        (b.vx = -d * 120), X.fx.shake(3), X.snd("thud", 1.4);
        addItem(X, {
          tick(dt) {
            T += dt, g.clear(), (rot += dt * 8 * d);
            if (!rolling) {
              const k = Math.min(1, T / T1);
              (x = x0 + (x1 - x0 + sx) * k), (y = y0 + (groundY(X, x1, b.y - 6) - B.r - y0) * k - Math.sin(k * Math.PI) * 90);
              if (k >= 1) {
                (rolling = 1), (T = 0), (gy = groundY(X, x, y));
                quake(X, x, gy, B.ring, B.land, { knock: 120, stagger: 1, arc: "heavy", dir: d }, 200);
                X.fx.shake(6), X.fx.stop(0.08), X.snd("crit", 0.6);
              }
            } else {
              if (solid(X, x + d * (B.r + 4), gy - B.r) || T > B.roll) return dust(sc, x, gy, 8), !1;
              (x += d * B.speed * dt), (gy = groundY(X, x, gy - 10)), (y = gy - B.r);
              for (const t of inBox(X, x - B.r, gy - B.r * 2, B.r * 2, B.r * 2)) if (!hs.has(t)) hs.add(t), hit(X, t, P(X, B.crush, { knock: 160, stagger: 1 }, d)), isLight(X, t) && (t.body.vy = -220);
              Math.random() < 0.5 && dust(sc, x - d * B.r, gy, 1);
            }
            // 바위: 짙은 둥근 덩이 · 밝은 모서리 · 도는 금
            g.fillStyle(0x4a3e34, 1).fillCircle(x, y, B.r).fillStyle(0x7a6a58, 1).fillCircle(x - 2, y - 2, B.r - 3).lineStyle(1, 0x2a221c, 1).lineBetween(x + Math.cos(rot) * B.r * 0.8, y + Math.sin(rot) * B.r * 0.8, x - Math.cos(rot) * B.r * 0.5, y - Math.sin(rot) * B.r * 0.5);
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { x -= S, (sx -= S); },
        });
      }
      c.t > 0.6 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.25 ? 0 : c.t < 0.35 ? 3 : c.t < 0.5 ? 4 : 5),
  });

  // ── 포환 망치 · 포환 던지기: 세 바퀴 점점 빠르게 돌며 둘레를 치고 → 던진 포환이 멀리 떨어져 땅을 울린 뒤 굴러 돌아옴 ──
  const hammerThrow = (F, B) => ({
    dur: 3.0,
    start(X, c) { (c.n = 0), (c.ang = 0), X.snd("swing", 0.8); },
    move: lock(0.5),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (!c.rel) {
        const sp = 8 + c.t * 14;
        c.ang += sp * dt;
        const turn = Math.floor(c.ang / TAU);
        if (turn > c.n - 1 && c.n < 3) { c.n++; X.W.hitRadius(cx, cy, B.r, new Set(), P(X, B.spin * (1 + c.n * 0.2), { knock: 80, stagger: 0.5, arc: "spin" }, d)); SKF.slash(sc, cx, cy, B.r - 6, 0, TAU, { w: 2 + c.n, ry: 10, d: 0.2, pal: STEEL, sweep: 0.9 }); X.snd("swing", 1 + c.n * 0.15); }
        p.facing = Math.cos(c.ang) >= 0 ? d : -d;
        if (c.ang >= TAU * 3) {
          (c.rel = 1), (p.facing = d), (p.wThrown = !0);
          const x0 = cx + d * 10, y0 = cy - 10, x1 = cx + d * wallAt(X, cx, cy, d, B.range), A = (c.A = { x: x0, y: y0, T: 0, img: wImg(X), land: 0, back: 0 });
          (A.x0 = x0), (A.y0 = y0), (A.x1 = x1), X.snd("swingHeavy", 0.7);
        }
      } else {
        const A = c.A;
        A.T += dt;
        if (!A.land) {
          const k = Math.min(1, A.T / 0.5), gy = groundY(X, A.x1, b.y - 6);
          (A.x = A.x0 + (A.x1 - A.x0) * k), (A.y = A.y0 + (gy - 8 - A.y0) * k - Math.sin(k * Math.PI) * 70);
          if (k >= 1) { (A.land = 1), (A.T = 0); quake(X, A.x, gy, B.ring, B.land, { knock: 140, stagger: 1, arc: "heavy", dir: d }, 220); X.fx.shake(6), X.fx.stop(0.08), X.snd("crit", 0.6); }
        } else if (A.T > 0.25) {
          const tx = p.cx, gy = groundY(X, A.x, A.y), s = Math.sign(tx - A.x);
          (A.x += s * B.back * dt), (A.y = gy - 8);
          X.W.hitRect(A.x - 10, gy - 18, 20, 18, (A.hs ??= new Set()), P(X, B.spin, { knock: 60, stagger: 0.4 }, s));
          if (Math.abs(tx - A.x) < 12) return A.img.destroy(), (c.A = null), (p.wThrown = !1), (c.done = !0), void X.snd("punch", 1.2);
        }
        A.img?.setPosition(A.x, A.y).setRotation(A.T * 12 * d);
      }
    },
    end(X, c) { c.A?.img?.destroy(), (X.p.wThrown = !1); },
    pose: (Fm, c) => spF(Fm, !c.rel ? 1 + (Math.floor(c.ang / (TAU / 3)) % 3) : c.A && !c.A.land ? 4 : 5),
  });

  // ── 모루 망치 · 모루 낙하: 앞 적 머리 위로 보랏빛 모루가 떨어져 (크게 기절) → 둘레 땅을 울림 ──
  const anvilDrop = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.tg = front(X, c.dir, B.range, 90)), X.snd("magic", 0.6); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, t = c.tg && !c.tg.dead ? c.tg : null;
      const x = t ? t.body.x : (c.ax ??= p.cx + d * 70), gy = groundY(X, x, b.y - 6);
      if (c.t > 0.2 && c.t < 0.2 + B.fall) {
        const k = (c.t - 0.2) / B.fall, y = gy - 140 + 140 * k * k - 14, g = (c.g ??= gfx(X, 20.9, 1));
        g.clear().fillStyle(0xa878e0, 0.85).fillRect(x - 16, y - 6, 32, 6).fillRect(x - 8, y, 16, 6).fillRect(x - 12, y + 6, 24, 6).fillTriangle(x + 16, y - 6, x + 16, y, x + 24, y - 4).lineStyle(1, 0xf6eaff, 1).strokeRect(x - 16, y - 6, 32, 6);
        g.lineStyle(1, 0xe0c8ff, 0.4).strokeEllipse(x, gy, 40 * k, 6 * k);
      }
      if (!c.hit1 && c.t >= 0.2 + B.fall) {
        c.hit1 = 1, c.g?.destroy(), (c.g = null);
        t ? (hit(X, t, P(X, B.anvil, { knock: 0, stagger: 1, arc: "heavy" }, d)), stun(t, B.stun)) : 0;
        quake(X, x, gy, B.ring, B.ringDmg, { knock: 140, stagger: 0.8, dir: d }, 160);
        flash(X, 0.6, (g, k) => g.fillStyle(0xa878e0, 0.7 * (1 - k)).fillRect(x - 16, gy - 18, 32, 6).fillRect(x - 8, gy - 12, 16, 6).fillRect(x - 12, gy - 6, 24, 6));
        VFX.puff(sc, "star", "arcane", x, gy - 10, 8), X.fx.shake(7), X.fx.stop(0.1), X.snd("crit", 0.5), X.snd("thud", 0.6);
      }
      c.t > 0.2 + B.fall + 0.4 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 1 : c.t < 0.2 + B_AN ? 2 : c.t < 0.35 + B_AN ? 4 : 5),
  });
  const B_AN = 0.45;

  // ── 재판봉 · 정숙: 세 번 내려칠 때마다 빛 고리가 넓게 퍼져 치고 → 셋째 고리에 닿은 적은 1.5초 굳음 ──
  const gavelOrder = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.n = 0), X.snd("swing", 1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (c.n < 3 && c.t > 0.2 + c.n * 0.3) {
        const i = c.n++, x = cx + d * 16, gy = groundY(X, x, b.y - 6), r = B.r * (1 + i * 0.5), last = i === 2;
        X.W.hitRadius(x, gy - 16, r, new Set(), P(X, B.ring * (last ? 1.6 : 1), { knock: last ? 0 : 60, stagger: 0.6 }, d));
        if (last) for (const t of alive(X)) Math.hypot(t.body.x - x, t.body.y - t.body.h / 2 - (gy - 16)) < r + 6 && (stun(t, B.freeze), t.sprite?.setTint?.(0xf0e6cc));
        flash(X, 0.4, (g, k) => g.lineStyle(3 * (1 - k) + 1, 0xf0c050, 1 - k).strokeCircle(x, gy - 16, r * (0.2 + k * 0.8)).lineStyle(1, 0xfffbe8, 1 - k).strokeCircle(x, gy - 16, r * (0.15 + k * 0.8)));
        dust(sc, x, gy, 4), X.fx.shake(2 + i), X.snd(last ? "crit" : "thud", last ? 1.4 : 1.6 - i * 0.1);
      }
      c.t > 1.2 && (c.done = !0);
    },
    pose: (Fm, c) => { const k = (c.t - 0.05) % 0.3; return spF(Fm, c.t < 0.05 ? 0 : c.n >= 3 && c.t > 1.0 ? 5 : k < 0.12 ? 1 : k < 0.18 ? 3 : 4); },
  });


  // ── 대장간 망치 · 담금질: 세 번 두드릴 때마다 불똥 부채가 앞으로 튀어 태우고 → 넷째에 크게 내려쳐 불꽃을 터뜨림 ──
  const forgeStrike = (F, B) => ({
    dur: 1.7,
    start(X, c) { (c.n = 0), X.snd("swing", 1); },
    move: lock(0.4),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (c.n < 4 && c.t > 0.2 + c.n * 0.26) {
        const i = c.n++, last = i === 3, x = cx + d * 22, gy = groundY(X, x, b.y - 6);
        if (!last) {
          for (let k = 0; k < 7; k++) { const a = (d > 0 ? 0 : Math.PI) - d * rnd(0.1, 0.9), L = rnd(30, B.range); streak(sc, x, gy - 6, x + Math.cos(a) * L, gy - 6 + Math.sin(a) * L, 0xffb060, 1, 160); }
          X.W.hitRect(boxF(x, d, 0, B.range), gy - B.range * 0.7, B.range, B.range * 0.7, new Set(), { ...P(X, B.spray, { knock: 20, stagger: 0.4 }, d), status: BURN(B.burn) });
          VFX.puff(sc, "ember", "fire", x, gy - 6, 6), sparks(sc, x, gy - 4, 6), X.fx.shake(2), X.snd("thud", 1.8 - i * 0.1);
        } else {
          X.W.hitRadius(x + d * 10, gy - 16, B.r, new Set(), { ...P(X, B.boom, { knock: 260, stagger: 1, arc: "heavy" }, d), status: BURN(B.burn) });
          flash(X, 0.4, (g, k) => g.fillStyle(0xff8a30, 0.7 * (1 - k)).fillCircle(x + d * 10, gy - 16, B.r * (0.4 + k * 0.6)).fillStyle(0xfff0c0, 1 - k).fillCircle(x + d * 10, gy - 16, B.r * 0.4 * (1 - k)));
          for (let k = 0; k < 6; k++) VFX.puff(sc, "flame", "fire", x + d * 10 + rnd(-B.r, B.r) * 0.6, gy - 16 + rnd(-B.r, B.r) * 0.5, 2);
          X.fx.shake(7), X.fx.stop(0.1), X.snd("fire", 0.6), X.snd("crit", 0.7);
        }
      }
      c.t > 1.35 && (c.done = !0);
    },
    pose: (Fm, c) => { const k = (c.t - 0.05) % 0.26; return spF(Fm, c.t < 0.05 ? 0 : c.n >= 4 && c.t > 1.15 ? 5 : k < 0.12 ? 1 : k < 0.18 ? 3 : 4); },
  });

  // ── 폭풍 망치 · 진공 강타: 뛰어 내려찍어 바람 고리로 둘레를 밀어내고 → 고리가 거꾸로 빨아들여 모인 적을 한 번 더 ──
  const vacuumSlam = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.ph = 0), X.snd("jump", 1); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 0) (b.vy = c.t < 0.15 ? -B.jump : B.dive), (b.vx = c.dir * 40), c.t > 0.15 && b.onGround && ((c.ph = 1), (c.t1 = c.t));
      else (b.vx *= 0.5), (b.vy = Math.min(500, b.vy + 1500 * dt));
      c.ph === 0 && c.t > 0.7 && ((c.ph = 1), (c.t1 = c.t));
      return !0;
    },
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (c.ph === 1 && !c.push) {
        c.push = 1;
        const gy = groundY(X, cx, b.y - 6);
        (c.x = cx), (c.gy = gy);
        X.W.hitRadius(cx, gy - 16, B.r, new Set(), P(X, B.slam, { knock: 0, stagger: 0.8, arc: "heavy" }, d));
        for (const t of alive(X)) { const dx = t.body.x - cx; Math.abs(dx) < B.r * 1.6 && Math.abs(t.body.y - gy) < 60 && ((t.body.vx = Math.sign(dx || d) * B.push), isLight(X, t) && (t.body.vy = -160)); }
        flash(X, 0.4, (g, k) => g.lineStyle(4 * (1 - k) + 1, 0xc8f4e4, 1 - k).strokeEllipse(cx, gy - 10, B.r * 4 * k + 10, 26 * k + 4), 20.7, 1);
        dust(sc, cx, gy, 12), X.fx.shake(6), X.snd("crit", 0.8);
      }
      if (c.push && c.t - c.t1 > 0.35 && c.t - c.t1 < 0.75) {
        const k = (c.t - c.t1 - 0.35) / 0.4;
        for (const t of alive(X)) { const dx = t.body.x - c.x; Math.abs(dx) < B.r * 3 && Math.abs(t.body.y - c.gy) < 70 && ((t.body.vx = -Math.sign(dx) * B.pull * (0.5 + k)), Math.abs(dx) < 16 && (t.body.vx = 0)); }
        const g = (c.g ??= gfx(X, 20.7, 1));
        g.clear().lineStyle(2, 0x5ac0a0, 0.8).strokeEllipse(c.x, c.gy - 10, B.r * 4 * (1 - k) + 10, 26 * (1 - k) + 4);
        Math.random() < 0.6 && VFX.puff(sc, "leaf", "wind", c.x + rnd(-B.r * 2, B.r * 2), c.gy - rnd(4, 30), 1);
      }
      if (c.push && !c.slam2 && c.t - c.t1 > 0.8) {
        c.slam2 = 1, c.g?.destroy(), (c.g = null);
        SKF.slash(sc, cx + d * 4, b.y - 34, 40, d > 0 ? -2 : Math.PI + 2, d > 0 ? 0.6 : Math.PI - 0.6, { w: 5, ry: 40, d: 0.2, pal: PAL.wind });
        quake(X, c.x + d * 10, c.gy, 40, B.slam2, { knock: 200, stagger: 1, arc: "heavy", dir: d }, 260);
        X.fx.shake(7), X.fx.stop(0.08), X.snd("crit", 0.7);
      }
      c.slam2 && c.t - c.t1 > 1.1 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.15 ? 1 : 2) : c.t - c.t1 < 0.15 ? 3 : c.t - c.t1 < 0.75 ? 5 : c.t - c.t1 < 0.95 ? 3 : 4),
  });

  return { quakeTriple, lucerneVault, pileBunker, pelletBarrage, boulderShot, hammerThrow, anvilDrop, gavelOrder, forgeStrike, vacuumSlam };
}
