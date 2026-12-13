// 무기+무기 융합 형태 특수 3판 (12/13 밤, docs/plan/ww-remake-1213b.md): 장검 줄 — 십자 결단 · 파도 가르기 · 칼날 꺾기 · 갑옷 꿰기 · 원월 베기 · 도살 연참 …
//   formsp.js formSpecials가 H(도구)를 넘겨 부른다 · 수치 balance.js FORM_SP · 몸 장 heroatk4.js SPF
import * as SKF from "./skillfx.js";

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const STEEL = [0xfaf4e8, 0xe0dcd4, 0xc4beb2, 0x787470, 0x3a383e];
const PAL = { fire: [0xfff0c0, 0xffd890, 0xff8a30, 0xc04a18, 0x5a1a08], wind: [0xf0fff8, 0xc8f4e4, 0x5ac0a0, 0x2a7a68, 0x123a30], arcane: [0xfff4ff, 0xe0c8ff, 0xa878e0, 0x5a3890, 0x2a1848] };
const BLEED = (p = 0.2, d = 4) => ({ type: "bleed", chance: 1, dur: d, power: p });
const BURN = (p = 0.3, d = 3) => ({ type: "burn", chance: 1, dur: d, power: p });

export function formSpecials3(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, VFX, streak, glint, addItem, solid } = H;
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const cen = (t) => [t.body.x, t.body.y - t.body.h / 2];
  const front = (X, d, reach, up = 60) => { const p = X.p, b = p.body; let best = null, bd = reach; for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > -6 && dx < bd && t.body.y > b.y - up && t.body.y - t.body.h < b.y + 6 && ((bd = dx), (best = t)); } return best; };
  // 상자 안 적 (손으로 맞히고 목록이 필요할 때)
  const inBox = (X, x, y, w, h) => alive(X).filter((t) => t.body.x + 6 > x && t.body.x - 6 < x + w && t.body.y > y && t.body.y - t.body.h < y + h);
  const boxF = (cx, d, near, far) => (d > 0 ? cx + near : cx - far);
  const stun = (t, dur) => t.statuses?.apply?.({ type: "stun", chance: 1, dur }, 0);
  const palOf = (F) => PAL[F.el] ?? STEEL;
  const elPuff = (X, F, x, y, n) => F.el === "fire" ? VFX.puff(X.sc, "flame", "fire", x, y, n) : F.el === "wind" ? VFX.puff(X.sc, "leaf", "wind", x, y, n) : F.el === "arcane" ? VFX.puff(X.sc, "star", "none", x, y, n) : null;
  const gfx = (X, depth = 20.6, add = 0) => { const g = X.sc.add.graphics().setDepth(depth); add && g.setBlendMode(1); return g; };

  // ── 바스타드 소드 · 십자 결단: 빛을 모았다가 세로 · 가로로 베어 십자를 새기고, 잠시 뒤 십자가 터짐 ──
  const crossVerdict = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.ph = 0), X.snd("swing", 0.6); },
    move: lock(0.75),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      c.ph === 0 && Math.random() < 0.4 && glint(sc, X.W.ws.x + rnd(-8, 8), X.W.ws.y + rnd(-6, 6), 1);
      if (c.ph === 0 && c.t > 0.32) {
        (c.ph = 1), (c.x = cx + d * 32), (c.y = cy), X.snd("swingHeavy", 0.9);
        SKF.cut(sc, c.x, cy - 34, c.x, b.y + 2, { w: 3, d: 0.25, pal: STEEL });
        X.W.hitRect(c.x - 16, cy - 36, 32, 58, new Set(), P(X, B.cut, { knock: 30, stagger: 0.6 }, d));
      }
      if (c.ph === 1 && c.t > 0.48) {
        (c.ph = 2), X.snd("swingHeavy", 1.1);
        SKF.cut(sc, c.x - 30, cy, c.x + 30, cy, { w: 3, d: 0.25, pal: STEEL });
        X.W.hitRect(c.x - 32, cy - 14, 64, 28, new Set(), P(X, B.cut, { knock: 30, stagger: 0.6 }, d));
        c.g = gfx(X, 20.7, 1);
      }
      if (c.g) {
        const k = Math.min(1, (c.t - 0.48) / 0.42), a = 0.35 + k * 0.6, w = 2 + k * 3;
        c.g.clear().lineStyle(w + 4, 0xfff0c0, a * 0.25).lineBetween(c.x, cy - 32, c.x, b.y).lineBetween(c.x - 28, cy, c.x + 28, cy);
        c.g.lineStyle(w, 0xfffaf0, a).lineBetween(c.x, cy - 32, c.x, b.y).lineBetween(c.x - 28, cy, c.x + 28, cy);
      }
      if (c.ph === 2 && c.t > 0.9) {
        (c.ph = 3), c.g.destroy(), (c.g = null);
        X.W.hitRadius(c.x, cy, B.r, new Set(), P(X, B.burst, { knock: 220, stagger: 0.9, arc: "heavy" }, d));
        SKF.slash(sc, c.x, cy, B.r, 0, TAU, { w: 3, ry: B.r * 0.8, d: 0.3, pal: STEEL });
        sparks(sc, c.x, cy, 12), X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.9);
      }
      c.ph === 3 && c.t > 1.15 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.15 ? 0 : 1) : c.ph === 1 ? 2 : c.ph === 2 ? (c.t < 0.6 ? 3 : 4) : 5),
  });

  // ── 츠바이헨더 · 파도 가르기: 걸어 나가며 위아래로 세 번 휩쓸고, 땅을 내려찍어 앞으로 갈라짐 ──
  const waveCleave = (F, B) => ({
    dur: 2.0,
    start(X, c) { (c.n = 0), X.snd("swing", 0.7); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < B.every * 3 ? c.dir * B.walk : b.vx * 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, i = Math.floor(c.t / B.every), k = (c.t % B.every) / B.every;
      if (i < 3 && k > 0.4 && c.n <= i) {
        c.n = i + 1;
        const up = i % 2 === 1, a0 = up ? 1.1 : -1.3, a1 = up ? -1.3 : 1.1;
        SKF.slash(sc, cx + d * 6, cy, B.r, d > 0 ? a0 : Math.PI - a0, d > 0 ? a1 : Math.PI - a1, { w: 3, ry: B.r, d: 0.2, pal: STEEL });
        X.W.hitRect(boxF(cx, d, -6, B.r + 6), cy - B.r * 0.8, B.r + 12, B.r * 1.4, new Set(), P(X, B.sweep, { knock: 110, stagger: 0.5 }, d));
        X.snd("swingHeavy", 0.9 + i * 0.1), X.fx.shake(1.5);
      }
      if (c.n === 3 && c.t > B.every * 3 + 0.18 && !c.slam) {
        c.slam = 1;
        const gx = cx + d * 34, gy = groundY(X, gx, b.y - 6);
        X.W.hitRect(boxF(cx, d, 4, 60), gy - 40, 56, 42, new Set(), P(X, B.slam, { knock: 200, stagger: 0.8, arc: "heavy" }, d));
        SKF.shock(sc, gx, gy, 46, { flat: 1, w: 3, d: 0.4, pal: STEEL }), crackFx(sc, gx, gy, 60, d), dust(sc, gx, gy, 12);
        // 앞으로 땅이 차례로 갈라짐
        for (let j = 1; j <= 3; j++) X.sc.time.delayedCall(j * 90, () => { const x = gx + d * j * 30, y = groundY(X, x, b.y - 6); if (solid(X, x, y - 10)) return; dust(sc, x, y, 6), crackFx(sc, x, y, 20, d), X.W.hitRect(x - 16, y - 30, 32, 32, new Set(), P(X, B.crack, { knock: 120, stagger: 0.5 }, d)); });
        X.fx.shake(6), X.fx.stop(0.09), X.snd("thud", 0.7);
      }
      c.t > B.every * 3 + 0.55 && (c.done = !0);
    },
    pose: (Fm, c) => { const i = Math.floor(c.t / B_.every), k = (c.t % B_.every) / B_.every; return spF(Fm, i < 3 ? (i % 2 ? (k < 0.4 ? 2 : 3) : k < 0.4 ? 0 : 1) : c.slam ? (c.t > B_.every * 3 + 0.4 ? 5 : 4) : 2); },
  });
  const B_ = { every: 0.34 }; // 파도 가르기 장 고르기 (pose는 B를 못 받음 — FORM_SP.waveCleave.every와 같게)

  // ── 소드브레이커 · 칼날 꺾기: 빗살을 세워 버티며 투사체를 부수고, 끝에 앞 적을 걸어 비틀어 벰 ──
  const combBreak = (F, B) => ({
    dur: 1.2,
    start(X, c) { (c.broke = 0), X.snd("swing", 1.2); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (c.t < B.hold) {
        const PJ = X.h.projectiles;
        for (const pr of PJ?.list ?? []) if (pr.active && pr.owner === "enemy" && (pr.x - cx) * d > -6 && (pr.x - cx) * d < 64 && Math.abs(pr.y - cy) < 34) sparks(sc, pr.x, pr.y, 6), glint(sc, pr.x, pr.y, 2), PJ.kill(pr), (c.broke = Math.min(3, c.broke + 1)), X.snd("crit", 1.8), X.fx.stop(0.04);
        Math.random() < 0.15 && glint(sc, cx + d * 14, cy - 6 + rnd(-6, 6), 1);
      } else if (!c.snap) {
        c.snap = 1;
        const k = 1 + c.broke * 0.5, ts = inBox(X, boxF(cx, d, -4, 56), cy - 30, 60, 52);
        for (const t of ts) { const [tx, ty] = cen(t); hit(X, t, P(X, B.snap * k, { knock: 40, stagger: 0.9 }, d)), stun(t, B.stun), sparks(sc, tx, ty, 6), SKF.slash(sc, tx, ty, 12, 0, TAU * 0.75, { w: 2, ry: 10, d: 0.22, pal: STEEL }); }
        SKF.cut(sc, cx + d * 8, cy + 10, cx + d * 50, cy - 16, { w: 2, d: 0.2, pal: STEEL });
        X.snd(ts.length ? "crit" : "swing_quick", ts.length ? 1.2 : 1.3), ts.length && (X.fx.shake(3), X.fx.stop(0.06));
      }
      c.t > B.hold + 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.7 ? 1 + (Math.floor(c.t / 0.2) % 2) : c.t < 0.82 ? 3 : c.t < 0.92 ? 4 : 5),
  });

  // ── 에스톡 · 갑옷 꿰기: 앞 적을 두 번 점점 세게 찌르고, 셋째에 몸째 뚫고 나가며 줄지은 적을 모두 꿰뚫음 ──
  const pierceTriple = (F, B) => ({
    dur: 1.1,
    start(X, c) { (c.n = 0), X.snd("swing_quick", 1.3); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t > 0.44 && c.t < 0.56 ? c.dir * B.dash : b.vx * 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      for (const [i, at, mul] of [[0, 0.14, 1], [1, 0.3, 1.5]]) if (c.n === i && c.t > at) {
        c.n++;
        SKF.thrust(sc, cx + d * 10, cy, d > 0 ? 0 : Math.PI, B.reach, { w: 2, d: 0.14, pal: STEEL });
        const t = front(X, d, B.reach + 10);
        t && (hit(X, t, P(X, B.stab * mul, { knock: 20, stagger: 0.5 }, d)), sparks(sc, t.body.x - d * 6, cy, 3 + i * 2));
        X.snd("swing_quick", 1.4 + i * 0.2);
      }
      if (c.n === 2 && c.t > 0.44) {
        c.n++, (c.x0 = cx), (c.hs = new Set()), X.snd("crit", 1.4), glint(sc, cx + d * 20, cy, 3);
        p.iframes = Math.max(p.iframes ?? 0, 0.2);
      }
      if (c.n === 3) {
        X.W.hitRect(boxF(cx, d, -10, B.reach), cy - 10, B.reach + 10, 22, c.hs, P(X, B.pierce, { knock: 160, stagger: 0.8 }, d));
        Math.random() < 0.6 && streak(sc, cx - d * 20, cy + rnd(-8, 8), cx + d * 10, cy + rnd(-8, 8), 0xe0dcd4, 1, 120);
        if (c.t > 0.56) { c.n++; SKF.thrust(sc, cx, cy, d > 0 ? 0 : Math.PI, B.reach * 1.4, { w: 3, d: 0.22, pal: STEEL }), SKF.speed(sc, p, d), X.fx.shake(3), X.fx.stop(0.06); for (const t of c.hs) sparks(sc, t.body.x, cy, 4); }
      }
      c.t > 0.85 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.14 ? 0 : c.t < 0.3 ? 1 : c.t < 0.44 ? 2 : c.t < 0.5 ? 3 : c.t < 0.7 ? 4 : 5),
  });

  // ── 나기나타 · 원월 베기: 장대를 짚고 뛰어넘으며 공중에서 두 바퀴 둥글게 베고, 내려서며 발 둘레를 휩쓺 ──
  const moonVault = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), (c.turn = -1), X.snd("swing", 0.8); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 0) (b.vx *= 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt));
      else if (c.ph === 1) (b.vx = c.dir * B.vx), (b.vy = Math.min(600, b.vy + 1250 * dt));
      else (b.vx *= 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      if (c.ph === 0 && c.t > 0.14) { (c.ph = 1), (c.t1 = c.t), (b.vy = -B.jump), (b.onGround = !1), dust(sc, cx + d * 18, b.y, 6), X.snd("jump"); }
      if (c.ph === 1) {
        const u = (c.t - c.t1) / 0.22, i = Math.floor(u);
        if (i !== c.turn && i < 2) {
          (c.turn = i), X.snd("swing", 1.1 + i * 0.15);
          SKF.slash(sc, cx, cy, B.r, -Math.PI / 2, -Math.PI / 2 + d * TAU, { w: 3, ry: B.r, d: 0.22, pal: STEEL, sweep: 0.8 });
          X.W.hitRadius(cx, cy, B.r + 6, new Set(), P(X, B.spin, { knock: 70, stagger: 0.4, arc: "spin" }, d));
        }
        c.t - c.t1 > 0.2 && b.onGround && ((c.ph = 2), (c.t2 = c.t));
        c.t - c.t1 > 0.9 && ((c.ph = 2), (c.t2 = c.t));
      }
      if (c.ph === 2 && !c.land) {
        c.land = 1;
        const gy = b.y;
        SKF.slash(sc, cx, gy - 6, B.r + 8, Math.PI, 0, { w: 3, ry: 8, d: 0.25, pal: STEEL });
        X.W.hitRect(cx - B.r - 8, gy - 22, (B.r + 8) * 2, 24, new Set(), P(X, B.sweep, { knock: 90, stagger: 0.6 }, d));
        for (const t of inBox(X, cx - B.r - 8, gy - 22, (B.r + 8) * 2, 24)) isLight(X, t) && (t.body.vy = -260);
        dust(sc, cx, gy, 10), X.fx.shake(3), X.snd("thud", 1.1);
      }
      c.ph === 2 && c.t - c.t2 > 0.25 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 + (Math.floor((c.t - c.t1) / 0.08) % 3) : c.t - c.t2 < 0.12 ? 4 : 5),
  });

  // ── 팔치온 · 도살 연참: 한 걸음씩 나아가며 점점 빠르게 세 번 내리찍음 (출혈 · 셋째에 넘어뜨림) ──
  const butcher = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.n = 0), X.snd("swing", 0.8); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < 0.7 ? c.dir * B.walk : b.vx * 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, AT = [0.22, 0.44, 0.62];
      if (c.n < 3 && c.t > AT[c.n]) {
        const i = c.n++, last = i === 2;
        SKF.slash(sc, cx + d * 8, cy, 30 + i * 4, d > 0 ? -1.4 : Math.PI + 1.4, d > 0 ? 0.9 : Math.PI - 0.9, { w: 3 + i, ry: 30, d: 0.2, pal: STEEL });
        X.W.hitRect(boxF(cx, d, -4, 46), cy - 26, 50, 46, new Set(), { ...P(X, B.chop * (last ? 1.8 : 1 + i * 0.2), { knock: last ? 230 : 40, stagger: last ? 1 : 0.5, arc: last ? "heavy" : void 0 }, d), status: BLEED(B.bleed, 4) });
        for (let k = 0; k < 3 + i * 2; k++) VFX.puff(sc, "blood", "none", cx + d * rnd(18, 40), cy + rnd(-8, 12), 1);
        X.fx.shake(last ? 5 : 2), last && X.fx.stop(0.08), X.snd(last ? "crit" : "swingHeavy", last ? 0.9 : 1 + i * 0.12);
      }
      c.t > 0.95 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.22 ? (c.t < 0.12 ? 0 : 1) : c.t < 0.44 ? (c.t < 0.33 ? 2 : 1) : c.t < 0.62 ? 3 : c.t < 0.8 ? 4 : 5),
  });

  // ── 까마귀 부리: 부리로 걸어 끌어내리고 (무거운 적은 제자리) → 망치로 기절 → 송곳 찌르기 ──
  const ravenBeak = (F, B) => ({
    dur: 1.5,
    start(X, c) { c.tgt = front(X, c.dir, B.reach); c.tgt && (c.light = isLight(X, c.tgt)); X.snd("swing", 0.9); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, t = c.tgt && !c.tgt.dead ? c.tgt : null;
      if (!c.hooked && c.t > 0.2) {
        c.hooked = 1;
        if (t) {
          const [tx, ty] = cen(t);
          SKF.cut(sc, tx + d * 6, ty - 18, tx - d * 4, ty + 4, { w: 2, d: 0.2, pal: STEEL }), sparks(sc, tx, ty - 6, 4);
          hit(X, t, P(X, B.hook, { knock: 0, stagger: 0.8 }, d)), (c.x0 = t.body.x), (c.dest = cx + d * 34);
        } else SKF.thrust(sc, cx + d * 10, cy, d > 0 ? 0 : Math.PI, B.reach, { w: 2, d: 0.16, pal: STEEL });
        X.snd("swingHeavy", 1.0);
      }
      // 끌어내림 (가벼운 적): 0.2~0.34 동안 내 앞으로 끌고 땅에 처박음
      if (t && c.light && c.t > 0.2 && c.t < 0.36) { const k = (c.t - 0.2) / 0.14; (t.body.x = c.x0 + (c.dest - c.x0) * k), (t.body.vx = 0), (t.body.vy = 500); }
      if (t && c.light && !c.drag && c.t >= 0.36) { c.drag = 1; dust(sc, t.body.x, t.body.y, 8), X.snd("thud", 1.2); }
      if (!c.smash && c.t > 0.58) {
        c.smash = 1;
        const x = t ? t.body.x : cx + d * 40, gy = groundY(X, x, b.y - 6);
        X.W.hitRect(x - 22, gy - 44, 44, 46, new Set(), P(X, B.smash, { knock: 60, stagger: 1, arc: "heavy" }, d));
        for (const e of inBox(X, x - 22, gy - 44, 44, 46)) stun(e, B.stun);
        SKF.shock(sc, x, gy, 30, { flat: 1, w: 2, d: 0.3, pal: STEEL }), crackFx(sc, x, gy, 18, d), sparks(sc, x, gy - 14, 8);
        X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.8);
      }
      if (!c.spike && c.t > 0.86) {
        c.spike = 1;
        SKF.thrust(sc, cx + d * 10, cy, d > 0 ? 0 : Math.PI, B.reach, { w: 3, d: 0.18, pal: STEEL });
        X.W.hitRect(boxF(cx, d, 0, B.reach), cy - 10, B.reach, 20, new Set(), P(X, B.spike, { knock: 180, stagger: 0.6 }, d));
        X.snd("swing_quick", 1.2);
      }
      c.t > 1.12 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.38 ? 1 : c.t < 0.58 ? 2 : c.t < 0.75 ? 3 : c.t < 1.0 ? 4 : 5),
  });

  // ── 전쟁낫 · 추수 행진: 걸어 나가며 발목 높이로 네 번 번갈아 휩쓺 (다리 걸림 · 가벼운 적 뜸) ──
  const harvestMarch = (F, B) => ({
    dur: 2.0,
    start(X, c) { (c.n = 0), X.snd("swing", 0.8); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < B.every * B.n ? c.dir * B.walk : b.vx * 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, gy = b.y, i = Math.floor(c.t / B.every), k = (c.t % B.every) / B.every;
      if (i < B.n && k > 0.45 && c.n <= i) {
        c.n = i + 1;
        const last = c.n === B.n, back = i % 2 === 1;
        SKF.slash(sc, cx, gy - 8, B.r, back ? 0 : Math.PI, back ? Math.PI : 0, { w: 3, ry: 9, d: 0.22, pal: STEEL, sweep: 0.9 });
        const x0 = boxF(cx, d, -24, B.r), ts = inBox(X, x0, gy - 22, B.r + 24, 24);
        X.W.hitRect(x0, gy - 22, B.r + 24, 24, new Set(), P(X, B.cut * (last ? 1.6 : 1), { knock: last ? 200 : 30, stagger: 0.6 }, d));
        for (const t of ts) { stun(t, B.trip); isLight(X, t) && (t.body.vy = -(last ? 280 : 180)); }
        dust(sc, cx + d * B.r * 0.6, gy, 4), X.snd("swing_quick", 1 + i * 0.08), last && (X.fx.shake(3), X.snd("crit", 1.1));
      }
      c.t > B.every * B.n + 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => { const n = Math.floor(c.t / 0.3); return spF(Fm, n >= 4 ? 5 : n % 2 ? (c.t % 0.3 < 0.13 ? 2 : 3) : c.t % 0.3 < 0.13 ? 0 : 1); },
  });

  // ── 카타르 · 가위 카타르: 파고들어 네 번 찌르고, 날을 가위처럼 벌려 X자로 끊어 벰 (출혈) ──
  const scissorKatar = (F, B) => ({
    dur: 1.3,
    start(X, c) { c.tgt = front(X, c.dir, B.reach); (c.n = 0), X.snd("swing_quick", 1.2); },
    move(X, c, dt) {
      const b = X.p.body, t = c.tgt;
      const far = t && !t.dead ? (t.body.x - X.p.cx) * c.dir - 20 : 0;
      (b.vx = c.t < 0.16 ? c.dir * Math.min(B.dash, Math.max(0, far) / 0.16) : b.vx * 0.5), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      c.t < 0.16 && Math.random() < 0.6 && streak(sc, cx - d * 18, cy + rnd(-8, 8), cx, cy + rnd(-8, 8), 0xe0dcd4, 1, 100);
      if (c.n < 4 && c.t > 0.18 + c.n * 0.075) {
        const yo = [-6, 4, -2, 6][c.n];
        c.n++;
        SKF.thrust(sc, cx + d * 8, cy + yo, d > 0 ? 0 : Math.PI, 30, { w: 2, d: 0.1, pal: STEEL });
        X.W.hitRect(boxF(cx, d, 0, 38), cy - 16, 38, 32, new Set(), P(X, B.jab, { knock: 0, stagger: 0.25 }, d));
        X.snd("punch", 1.3 + c.n * 0.06);
      }
      if (!c.snip && c.t > 0.6) {
        c.snip = 1;
        const x = cx + d * 26;
        SKF.cut(sc, x - 18, cy - 18, x + 18, cy + 18, { w: 3, d: 0.25, pal: STEEL }), SKF.cut(sc, x - 18, cy + 18, x + 18, cy - 18, { w: 3, d: 0.25, pal: STEEL });
        X.W.hitRect(x - 22, cy - 22, 44, 44, new Set(), { ...P(X, B.snip, { knock: 150, stagger: 0.9 }, d), status: BLEED(B.bleed, 5) });
        for (let k = 0; k < 6; k++) VFX.puff(sc, "blood", "none", x + rnd(-10, 10), cy + rnd(-10, 10), 1);
        sparks(sc, x, cy, 6), X.fx.shake(4), X.fx.stop(0.07), X.snd("crit", 1.3);
      }
      c.t > 0.9 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.18 ? 0 : c.t < 0.5 ? 1 + (Math.floor(c.t / 0.075) % 2) : c.t < 0.6 ? 3 : c.t < 0.78 ? 4 : 5),
  });

  // ── 칼날 활 · 꽂히는 검: 뒤로 뛰며 칼 화살 넷을 앞 땅에 꽂고, 잠시 뒤 차례로 튀어 올라 벰 ──
  const plantedBlades = (F, B) => ({
    dur: 1.2,
    start(X, c) { const b = X.p.body; b.onGround && ((b.vy = -280), (b.onGround = !1)); (c.n = 0), X.snd("jump"); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.t < 0.4 ? -c.dir * 170 : b.vx * 0.8), (b.vy = Math.min(500, b.vy + 1300 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.n < 4 && c.t > 0.12 + c.n * 0.08) {
        const j = c.n++, hx = p.cx + d * 10, hy = b.y - 24;
        let tx = hx + d * (B.d0 + j * B.gap);
        const ty = groundY(X, tx, b.y + 30);
        const g = gfx(X, 20.5);
        let T = 0, ph = 0, x = hx, y = hy;
        const ang = Math.atan2(ty - hy, tx - hx), hs = new Set();
        X.snd("swing_quick", 1.4 + j * 0.06);
        addItem(X, {
          tick(dt) {
            T += dt, g.clear();
            if (ph === 0) {
              const k = Math.min(1, T / 0.16);
              (x = hx + (tx - hx) * k), (y = hy + (ty - hy) * k);
              X.W.hitRadius(x, y, 8, hs, P(X, B.plant, { knock: 20, stagger: 0.3 }, d));
              k >= 1 && ((ph = 1), (T = 0), dust(sc, tx, ty, 3), X.snd("thud", 1.6));
            }
            if (ph === 1 && T > B.wait + j * 0.07) {
              ph = 2, (T = 0);
              X.W.hitRect(tx - 14, ty - 44, 28, 46, new Set(), P(X, B.burst, { knock: 60, stagger: 0.6 }, d));
              for (const t of inBox(X, tx - 14, ty - 44, 28, 46)) isLight(X, t) && (t.body.vy = -300);
              SKF.cut(sc, tx, ty, tx + d * 4, ty - 46, { w: 2, d: 0.2, pal: STEEL }), sparks(sc, tx, ty - 6, 5), X.snd("swing_quick", 1.1 + j * 0.1);
            }
            const a = ph === 2 ? -Math.PI / 2 + d * 0.15 : ang, L = 13, ex = x + Math.cos(a) * L * (ph === 0 ? 1 : 0.4), ey = y + Math.sin(a) * L * (ph === 0 ? 1 : 0.4);
            const bx = ph === 2 ? tx : x, by = ph === 2 ? ty - T * 300 : y;
            if (ph === 2) { const k = T / 0.25; g.lineStyle(3, 0xe0dcd4, 1 - k).lineBetween(bx, by, bx + Math.cos(a) * L, by + Math.sin(a) * L); return T < 0.25; }
            g.lineStyle(3, 0x3a383e, 1).lineBetween(bx - Math.cos(a) * 9, by - Math.sin(a) * 9, ex, ey), g.lineStyle(1, 0xfaf4e8, 1).lineBetween(bx - Math.cos(a) * 9, by - Math.sin(a) * 9, ex, ey);
            g.fillStyle(0xc09a38, 1).fillRect(bx - Math.cos(a) * 9 - 1, by - Math.sin(a) * 9 - 1, 3, 3);
            return !0;
          },
          kill() { g.destroy(); },
          shift(S) { (x -= S), (tx -= S); },
        });
      }
      c.t > 0.7 && b.onGround && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.44 ? 1 + (Math.floor(c.t / 0.08) % 3) : c.t < 0.6 ? 4 : 5),
  });

  // ── 총검 쇠뇌 · 총검 돌격: 볼트를 쏘고, 총검을 내밀어 돌진해 지나는 적을 꿰고, 코앞에 한 발 더 ──
  const bayonetCharge = (F, B) => ({
    dur: 1.3,
    start(X, c) { (c.ph = 0), X.snd("bow", 0.9); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.ph === 1 ? c.dir * B.speed : b.vx * 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      if (c.ph === 0 && c.t > 0.1 && !c.shot) {
        c.shot = 1;
        let ex = cx + d * B.range;
        for (let s = 0; s < B.range; s += 8) if (solid(X, cx + d * s, cy)) { ex = cx + d * s; break; }
        const t = front(X, d, Math.abs(ex - cx), 40);
        t && ((ex = t.body.x), hit(X, t, P(X, B.bolt, { knock: 120, stagger: 0.6 }, d)), sparks(sc, ex, cy, 5));
        streak(sc, cx + d * 14, cy, ex, cy, 0xfff0c0, 2, 140), X.snd("crit", 1.6);
      }
      if (c.ph === 0 && c.t > 0.24) (c.ph = 1), (c.t1 = c.t), (c.hs = new Set()), (p.iframes = Math.max(p.iframes ?? 0, B.time)), X.snd("dash", 1);
      if (c.ph === 1) {
        X.W.hitRect(boxF(cx, d, -6, 34), cy - 14, 40, 28, c.hs, P(X, B.stab, { knock: 60, stagger: 0.5 }, d));
        for (const t of c.hs) !t.dead && ((t.body.vx = d * B.speed * 0.9), (t.body.x = cx + d * 26));
        Math.random() < 0.7 && streak(sc, cx - d * 24, cy + rnd(-10, 10), cx, cy + rnd(-10, 10), 0xd8d0c0, 1, 110);
        (c.t - c.t1 > B.time || solid(X, cx + d * 14, cy)) && ((c.ph = 2), (c.t2 = c.t));
      }
      if (c.ph === 2 && !c.blast) {
        c.blast = 1;
        X.W.hitRect(boxF(cx, d, 0, 60), cy - 18, 60, 36, new Set(), P(X, B.blast, { knock: 320, stagger: 0.9, arc: "heavy" }, d));
        for (let k = -2; k <= 2; k++) streak(sc, cx + d * 14, cy, cx + d * 64, cy + k * 7, 0xfff0c0, 1, 160);
        sparks(sc, cx + d * 22, cy, 8), X.fx.shake(5), X.fx.stop(0.08), X.snd("crit", 0.9);
      }
      c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.ph === 1 ? 2 + (Math.floor(c.t / 0.06) % 2) : c.t - c.t2 < 0.14 ? 4 : 5),
  });

  // ── 쌍월륜 · 반월 교차: 반달 날 둘을 위 · 아래로 휘어 던져 앞 한 점에서 X자로 엇갈리고 손으로 돌아옴 ──
  const crescentCross = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), X.snd("swing", 0.9); },
    move: lock(0.7),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, hx = p.cx + d * 8, hy = b.y - 22;
      if (c.ph === 0 && c.t > 0.16) {
        (c.ph = 1), (c.t1 = c.t), (p.wThrown = !0), (c.g = gfx(X, 21)), (c.hs = [new Set(), new Set()]), (c.rot = 0), X.snd("swingHeavy", 1.2);
        let r = B.reach;
        for (let s = 10; s < B.reach; s += 8) if (solid(X, hx + d * s, hy)) { r = s - 6; break; }
        (c.tx = hx + d * r), (c.ty = hy);
      }
      if (c.ph >= 1 && c.g) {
        c.rot += dt * 24;
        const out = c.ph === 1, k = out ? Math.min(1, (c.t - c.t1) / 0.32) : Math.min(1, (c.t - c.t2) / 0.28), pts = [];
        for (const s of [-1, 1]) {
          if (out) { const mx = (hx + c.tx) / 2, my = hy + s * B.bow, u = 1 - k; pts.push([u * u * hx + 2 * u * k * mx + k * k * c.tx, u * u * hy + 2 * u * k * my + k * k * c.ty]); }
          else pts.push([c.tx + (hx - c.tx) * k * k, c.ty + (hy - c.ty) * k + s * Math.sin(k * Math.PI) * 6]);
        }
        c.g.clear();
        pts.forEach(([x, y], j) => {
          const s = j ? 1 : -1, r0 = c.rot * s;
          c.g.lineStyle(4, 0x3a383e, 1).beginPath().arc(x, y, 7, r0, r0 + 2.4).strokePath();
          c.g.lineStyle(2, 0xfaf4e8, 1).beginPath().arc(x, y, 7, r0, r0 + 2.4).strokePath();
          X.W.hitRadius(x, y, 10, c.hs[j], P(X, B.pass, { knock: 50, stagger: 0.3, arc: "spin" }, out ? d : -d));
          Math.random() < 0.4 && streak(sc, x - d * 6, y, x + d * 4, y, 0xd8d0c0, 1, 90);
        });
        if (out && k >= 1) {
          (c.ph = 2), (c.t2 = c.t), (c.hs = [new Set(), new Set()]);
          SKF.cut(sc, c.tx - 20, c.ty - 20, c.tx + 20, c.ty + 20, { w: 3, d: 0.25, pal: STEEL }), SKF.cut(sc, c.tx - 20, c.ty + 20, c.tx + 20, c.ty - 20, { w: 3, d: 0.25, pal: STEEL });
          X.W.hitRadius(c.tx, c.ty, B.r, new Set(), P(X, B.cross, { knock: 160, stagger: 0.8 }, d));
          sparks(sc, c.tx, c.ty, 10), X.fx.shake(4), X.fx.stop(0.07), X.snd("crit", 1.1);
        }
        if (!out && k >= 1) { (c.ph = 3), (c.t3 = c.t), c.g.destroy(), (c.g = null), (p.wThrown = !1), X.snd("punch", 1.5); }
      }
      c.ph === 3 && c.t - c.t3 > 0.15 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(), (X.p.wThrown = !1); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.08 ? 0 : 1) : c.ph === 1 && c.t - c.t1 < 0.08 ? 2 : c.ph < 3 ? (Math.floor(c.t / 0.2) % 2 ? 3 : 4) : 5),
  });

  // ── 룬 블레이드 · 룬 새기기: 세 번 베어 벤 적마다 룬 → 잠시 뒤 룬 자리에서 마력 기둥 ──
  const runeCarve = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.n = 0), (c.marks = new Set()), (c.g = gfx(X, 20.8, 1)), X.snd("swing", 1); },
    move: lock(0.75),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, pal = PAL.arcane;
      if (c.n < 3 && c.t > 0.1 + c.n * 0.15) {
        const i = c.n++, a0 = [-1.2, 1.0, -0.3][i], a1 = [1.0, -1.2, 0.3][i];
        SKF.slash(sc, cx + d * 6, cy, 34, d > 0 ? a0 : Math.PI - a0, d > 0 ? a1 : Math.PI - a1, { w: 2, ry: i === 2 ? 10 : 30, d: 0.2, pal });
        const x0 = boxF(cx, d, -4, 44), ts = inBox(X, x0, cy - 28, 48, 50);
        X.W.hitRect(x0, cy - 28, 48, 50, new Set(), P(X, B.cut, { knock: 30, stagger: 0.4 }, d));
        for (const t of ts) c.marks.add(t);
        X.snd("swing_quick", 1.1 + i * 0.1);
      }
      c.g.clear();
      if (c.t < B.at) for (const t of c.marks) {
        if (t.dead) continue;
        const x = t.body.x, y = t.body.y - t.body.h - 8, s = 5 + Math.sin(c.t * 18) * 0.8;
        c.g.lineStyle(1, 0xe0c8ff, 0.9).strokeCircle(x, y, s).lineBetween(x - s, y, x + s, y).lineBetween(x, y - s, x, y + s);
        c.g.fillStyle(0xa878e0, 0.4).fillCircle(x, y, 2);
      }
      if (!c.boom && c.t >= B.at) {
        c.boom = 1;
        let j = 0;
        for (const t of c.marks) {
          if (t.dead) continue;
          const x = t.body.x, gy = t.body.y, k = j++;
          X.sc.time.delayedCall(k * 70, () => {
            const g = gfx(X, 20.8, 1);
            let T = 0;
            addItem(X, { tick(dt) { T += dt; const a = 1 - T / 0.4; g.clear().fillStyle(0xa878e0, a * 0.6).fillRect(x - 8, gy - 70, 16, 70).fillStyle(0xf6eaff, a).fillRect(x - 3, gy - 70, 6, 70); return T < 0.4; }, kill() { g.destroy(); }, shift() {} });
            X.W.hitRect(x - 12, gy - 70, 24, 72, new Set(), P(X, B.pillar, { knock: 40, stagger: 0.7 }, d));
            VFX.puff(sc, "star", "none", x, gy - 30, 6), X.snd("magic", 1 + k * 0.08);
          });
        }
        X.fx.shake(3);
      }
      c.t > B.at + 0.3 && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.1 ? 0 : c.t < 0.25 ? 1 : c.t < 0.4 ? 2 : c.t < 0.55 ? 3 : c.t < B_RUNE ? 4 : 5),
  });
  const B_RUNE = 0.9;

  // ── 서약 검 · 검의 서약: 등 뒤에 빛의 검 다섯을 부채꼴로 불러 차례로 앞 적을 향해 쏨 (꿰뚫음) ──
  const oathBlades = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.n = 0), (c.sw = []), (c.g = gfx(X, 20.7, 1)), X.snd("magic", 0.8); },
    move: lock(0.75),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22;
      // 부르기: 등 뒤 부채꼴 자리 (아직 안 쏜 검은 몸을 따라온다)
      const slot = (i) => { const a = -Math.PI / 2 - d * (0.5 + i * 0.32); return [cx + Math.cos(a) * 26, cy - 6 + Math.sin(a) * 22]; };
      if (c.sw.length < 5 && c.t > c.sw.length * 0.07) c.sw.push({ i: c.sw.length, ph: 0, born: c.t, hs: new Set() }), X.snd("swing_quick", 1.6 + c.sw.length * 0.08);
      for (const s of c.sw) if (s.ph === 0 && c.t > 0.45 + s.i * 0.12) {
        s.ph = 1;
        [s.x, s.y] = slot(s.i);
        const t = front(X, d, B.range, 90), [tx, ty] = t ? cen(t) : [cx + d * B.range, cy];
        (s.a = Math.atan2(ty - s.y, tx - s.x)), (s.T = 0), X.snd("swingHeavy", 1.3 + s.i * 0.06);
      }
      c.g.clear();
      for (const s of c.sw) {
        if (s.ph === 2) continue;
        let x, y, a;
        if (s.ph === 0) { [x, y] = slot(s.i); a = d > 0 ? 0 : Math.PI; y += Math.sin(c.t * 8 + s.i) * 1.5; }
        else {
          (s.T += dt), (s.x += Math.cos(s.a) * B.speed * dt), (s.y += Math.sin(s.a) * B.speed * dt), (x = s.x), (y = s.y), (a = s.a);
          X.W.hitRadius(x, y, 9, s.hs, P(X, B.blade, { knock: 70, stagger: 0.4 }, d));
          (s.T > B.range / B.speed || solid(X, x, y)) && ((s.ph = 2), glint(sc, x, y, 2));
        }
        const al = s.ph === 0 ? Math.min(1, (c.t - s.born) / 0.12) : 1, ca = Math.cos(a), sa = Math.sin(a);
        c.g.lineStyle(4, 0xa878e0, 0.35 * al).lineBetween(x - ca * 10, y - sa * 10, x + ca * 10, y + sa * 10);
        c.g.lineStyle(2, 0xf6eaff, al).lineBetween(x - ca * 8, y - sa * 8, x + ca * 10, y + sa * 10);
        c.g.lineStyle(2, 0xe0c8ff, al).lineBetween(x - ca * 6 - sa * 3, y - sa * 6 + ca * 3, x - ca * 6 + sa * 3, y - sa * 6 - ca * 3);
      }
      c.sw.length === 5 && c.sw.every((s) => s.ph === 2) && (c.done = !0);
    },
    end(X, c) { c.g?.destroy(); },
    pose: (Fm, c) => spF(Fm, c.t < 0.2 ? 0 : c.t < 0.45 ? 1 : c.t < 1.05 ? 2 + (Math.floor(c.t / 0.12) % 3) : 5),
  });

  // ── 플람베르그 · 잉걸 파도: 땅에 내리꽂으면 녹은 땅이 세 번 물결쳐 앞으로 굴러감 (태움) ──
  const emberWave = (F, B) => ({
    dur: 1.6,
    start(X, c) { X.snd("swing", 0.6); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx;
      if (!c.plant && c.t > 0.26) {
        c.plant = 1;
        const gx = cx + d * 24, gy = groundY(X, gx, b.y - 6);
        SKF.shock(sc, gx, gy, 30, { flat: 1, w: 3, d: 0.35, pal: PAL.fire }), crackFx(sc, gx, gy, 22, d), VFX.puff(sc, "flame", "fire", gx, gy - 4, 8);
        X.W.hitRect(gx - 20, gy - 30, 40, 32, new Set(), { ...P(X, B.plant, { knock: 80, stagger: 0.6 }, d), status: BURN(B.burn) });
        X.fx.shake(4), X.snd("thud", 0.8);
        for (let j = 0; j < 3; j++) X.sc.time.delayedCall(120 + j * 170, () => hump(X, c, gx + d * (30 + j * B.gap), d, j, B));
      }
      c.t > 1.1 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.t < 0.12 ? 0 : c.t < 0.26 ? 1 : c.t < 0.5 ? 2 : c.t < 0.9 ? 3 : 5),
  });
  // 물결 한 번: 땅이 솟았다 가라앉는 쇳물 둔덕 — 앞이 벽이면 그 뒤 물결은 없다
  function hump(X, c, x, d, j, B) {
    if (c.wall) return;
    const sc = X.sc, b = X.p.body, gy = groundY(X, x, b.y - 6);
    if (solid(X, x, gy - 12)) return void (c.wall = 1);
    const g = gfx(X, 20.4, 1), w = 22 + j * 4, h = 18 + j * 6;
    let T = 0;
    addItem(X, { tick(dt) { T += dt; const k = T / 0.45, e = Math.sin(Math.min(1, k) * Math.PI); g.clear().fillStyle(0xc04a18, 0.75 * e).fillEllipse(x, gy, w * 2, h * 2 * e).fillStyle(0xffb050, 0.85 * e).fillEllipse(x, gy, w * 1.2, h * 1.2 * e).fillStyle(0xfff0c0, e).fillEllipse(x, gy - 1, w * 0.5, h * 0.5 * e); return k < 1; }, kill() { g.destroy(); }, shift(S) { x -= S; } });
    X.W.hitRect(x - w, gy - h - 10, w * 2, h + 12, new Set(), { ...P(X, B.wave * (1 + j * 0.25), { knock: 90 + j * 40, stagger: 0.6 }, d), status: BURN(B.burn) });
    for (const t of inBox(X, x - w, gy - h - 10, w * 2, h + 12)) isLight(X, t) && (t.body.vy = -(160 + j * 60));
    VFX.puff(sc, "flame", "fire", x, gy - 6, 5 + j * 2), dust(sc, x, gy, 6), X.fx.shake(2 + j), X.snd("fire", 0.9 + j * 0.1);
  }

  // ── 바람 칼 · 진공 참: 숨을 멈췄다가 앞으로 번개처럼 지나가고 (무적), 잠시 뒤 지나온 길의 적마다 X자 진공 칼자국 ──
  const vacuumCut = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.ph = 0), (c.pass = new Set()), X.snd("swing", 1.4); },
    move(X, c, dt) { const b = X.p.body; (b.vx = c.ph === 1 ? c.dir * B.speed : b.vx * 0.5), (b.vy = c.ph === 1 ? 0 : Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20;
      c.ph === 0 && Math.random() < 0.5 && glint(sc, X.W.ws.x + rnd(-6, 6), X.W.ws.y + rnd(-4, 4), 1);
      if (c.ph === 0 && c.t > 0.24) (c.ph = 1), (c.t1 = c.t), (c.x0 = cx), (p.iframes = Math.max(p.iframes ?? 0, 0.4)), X.snd("dash", 1.3);
      if (c.ph === 1) {
        for (const t of inBox(X, cx - 16, cy - 30, 32, 52)) c.pass.add(t);
        streak(sc, cx - d * 30, cy + rnd(-10, 6), cx - d * 4, cy + rnd(-10, 6), 0xc8f4e4, 1, 160);
        (c.t - c.t1 > B.time || solid(X, cx + d * 12, cy)) && ((c.ph = 2), (c.t2 = c.t), streak(sc, c.x0, cy, cx, cy, 0xf0fff8, 2, 260));
      }
      if (c.ph === 2 && !c.cut && c.t - c.t2 > B.delay) {
        c.cut = 1;
        const ts = [...c.pass].filter((t) => !t.dead);
        ts.forEach((t, k) => X.sc.time.delayedCall(k * 50, () => {
          if (t.dead) return;
          const [tx, ty] = cen(t);
          SKF.cut(sc, tx - 16, ty - 16, tx + 16, ty + 16, { w: 2, d: 0.22, pal: PAL.wind }), SKF.cut(sc, tx - 16, ty + 16, tx + 16, ty - 16, { w: 2, d: 0.22, pal: PAL.wind });
          hit(X, t, P(X, B.cut, { knock: 80, stagger: 0.9 }, d)), VFX.puff(sc, "leaf", "wind", tx, ty, 4), X.snd("crit", 1.4 + k * 0.05);
        }));
        ts.length ? X.fx.shake(3) : SKF.cut(sc, cx + d * 10, cy - 14, cx + d * 40, cy + 10, { w: 2, d: 0.2, pal: PAL.wind });
      }
      c.ph === 2 && c.t - c.t2 > B.delay + 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 + (Math.floor(c.t / 0.05) % 2) : c.t - c.t2 < B_VAC ? 3 : c.t - c.t2 < B_VAC + 0.15 ? 4 : 5),
  });
  const B_VAC = 0.35;

  return { crossVerdict, waveCleave, combBreak, pierceTriple, moonVault, butcher, ravenBeak, harvestMarch, scissorKatar, plantedBlades, bayonetCharge, crescentCross, runeCarve, oathBlades, emberWave, vacuumCut };
}
