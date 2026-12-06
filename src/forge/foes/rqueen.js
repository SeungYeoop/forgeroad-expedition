// ④ 리프크라운 보스 · 잎날 여왕 (그림 pqueen.js) — 품질 계획 6-3
//   방: 넓은 마른 잎 발판 셋(밟고 있으면 천천히 가라앉고, 내려서면 다시 떠오름) · 바닥에 낙엽 더미 둘(여왕이 숨는 곳)
//   1단계 (100~50%)
//     두 낫 교차 : 낫을 높이 펼쳐 듦(0.75) → 앞 120px X자로 내리그음 — 피하기: 물러나기
//     순간 베기  : 낮게 웅크려 낫을 뒤로(0.7) · 낫 끝이 번쩍 → 땅을 스치듯 나를 지나쳐 반대편까지 (높이 40) — 피하기: 뛰어넘기
//     잎 칼날    : 날개를 활짝 펼쳐 떪(0.8) → 잎 칼날 다섯이 내 둘레에 떨어짐 — 피하기: 떨어질 자리 사이로
//     숨기       : 낙엽 더미로 뛰어들어 숨음 → 내가 다가오면 더미가 들썩임(0.7) → 튀어나와 덮침 — 피하기: 들썩이면 물러나기
//   2단계 (50% 아래): 잎이 다 져서 발판과 더미가 사라짐 (숨을 곳 없음) · 낫 교차 뒤 곧바로 순간 베기 · 잎 칼날 일곱
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxQueen } from "./pqueen.js";
import { DT, ready, cool, hop } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_queen";
const LF_W = 84, LF_H = 8; // 잎 발판 폭 · 두께
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };

// ── 그림: 마른 잎 발판 (넓은 잎 한 장 · 잎맥 · 끝이 말림) ──
function leafTex(sc, k) {
  const key = `br_qleaf_${k}`;
  if (sc.textures.exists(key)) return key;
  const w = LF_W + 8, h = 22, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
  const C = [0x1a0a04, 0x3a1a08, 0x5e2e0e, 0x844616, 0xa8601e, 0xc8802c, 0xe4a446];
  const S2 = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1), th = Math.sin(u * Math.PI) ** 0.7 * 9 + (hs(x, 1, k) - 0.5) * 1.4, top = 4 - Math.sin(u * Math.PI) * 2 + (u > 0.9 ? (u - 0.9) * 40 : 0);
    for (let y = Math.max(0, Math.round(top)); y < Math.min(h, top + th); y++) S2[y * w + x] = 1;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!S2[y * w + x]) continue;
    const up = !S2[(y - 1) * w + x], vein = y === 6 || (Math.abs((x % 12) - (y - 4) * 1.2) < 0.6 && y > 4);
    let lv = up ? 5 : 4 - Math.floor(y / 5) + (hs(x, y, k) > 0.85 ? -1 : 0);
    vein && (lv -= 2);
    (x < 6 || x > w - 8) && (lv -= 1); // 끝이 검게 탐
    put(x, y, C[Math.max(0, Math.min(6, lv))]);
  }
  // 벌레 먹은 구멍 하나
  const hx = 20 + Math.floor(hs(k, 3) * (w - 40));
  for (let y = 5; y < 8; y++) for (let x = hx; x < hx + 3; x++) d[(y * w + x) * 4 + 3] = 0;
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x0c0604);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
// ── 그림: 낙엽 더미 (쌓인 잎 여럿 · 위가 둥근 무더기) ──
function pileTex(sc, k) {
  const key = `br_qpile_${k}`;
  if (sc.textures.exists(key)) return key;
  const w = 96, h = 44, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
  const P = [[0x3a1a08, 0x844616, 0xc8802c], [0x2e1408, 0x6c3412, 0xae6426], [0x3a2a08, 0x7a6418, 0xb8a030], [0x22100a, 0x5a2a12, 0x8a4a1a]];
  for (let i = 0; i < 70; i++) {
    const a = hs(i, 1, k) * Math.PI, r = Math.sqrt(hs(i, 2, k)), cx = w / 2 + Math.cos(a) * r * (w / 2 - 6) * (hs(i, 3, k) > 0.5 ? 1 : -1), cy = h - 2 - Math.sin(a) * r * (h - 8), pal = P[Math.floor(hs(i, 4, k) * 4)], ang = hs(i, 5, k) * 3, L = 5 + hs(i, 6, k) * 4;
    for (let t = -L; t <= L; t++) for (let s = -2; s <= 2; s++) { if (Math.abs(s) > (1 - Math.abs(t) / L) * 2.6) continue; put(cx + Math.cos(ang) * t - Math.sin(ang) * s, cy + Math.sin(ang) * t + Math.cos(ang) * s, pal[s < 0 ? 2 : s > 0 ? 0 : 1]); }
  }
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x0c0604);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}

function setup(sc, S) {
  if (S.lv) return S.lv;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.lv = {
    leaves: [[0.22, 66], [0.5, 100], [0.78, 66]].map(([u, y], i) => ({ x: b.x0 + W * u, y, dy: 0, on: 1, fade: 1, spr: sc.add.image(0, 0, leafTex(sc, i)).setOrigin(0.5, 0).setDepth(9) })),
    piles: [0.34, 0.68].map((u, i) => ({ x: b.x0 + W * u, on: 1, rust: 0, spr: sc.add.image(0, 0, pileTex(sc, i)).setOrigin(0.5, 1).setDepth(12.5) })),
  };
  return S.lv;
}

const BOSS = {
  id: ID,
  name: "잎날 여왕",
  phases: [0.5],
  spawnIn: 220,
  hp: 8,
  tick(sc, S) {
    const W = sc.world, b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1), p = sc.player;
    const L = setup(sc, S);
    for (const q of L.leaves) {
      // 밟고 있으면 가라앉음 (최대 34px), 내려서면 떠오름
      const top = b.y - q.y + q.dy, stand = q.on && p?.body.onGround && Math.abs(p.cx - (ox + q.x)) < LF_W / 2 + 4 && Math.abs(p.body.y - top) < 3;
      q.dy = stand ? Math.min(34, q.dy + 22 * dt) : Math.max(0, q.dy - 30 * dt);
      if (!q.on) q.fade = Math.max(0, q.fade - dt * 0.8), (q.dy += 40 * dt);
      q.spr.setVisible(q.fade > 0).setAlpha(q.fade).setPosition(Math.round(ox + q.x), Math.round(top - 3)).setAngle(!q.on ? q.dy * 0.4 : 0);
      q.on && W && (W.dyn ??= []).push({ on: 1, x0: gx + q.x - LF_W / 2, x1: gx + q.x + LF_W / 2, y0: Math.round(top), y1: Math.round(top) + LF_H });
      // 서 있는 사람을 발판과 함께 내림
      stand && (p.body.y = Math.round(top));
    }
    for (const q of L.piles) {
      q.rust = Math.max(0, q.rust - dt);
      const sh = q.rust > 0 ? (Math.random() - 0.5) * 3 : 0;
      q.spr.setVisible(q.on).setPosition(Math.round(ox + q.x + sh), b.y + 2);
      q.rust > 0 && Math.random() < 0.3 && sc.fx.burst("rise", ox + q.x + (Math.random() - 0.5) * 60, b.y - 20, 1, 0xc8802c);
    }
    // 무릎 꿇으면 숨은 것도 드러난다
    const e = S.boss;
    e && e.stunT > 0 && e.fz?.mem.hid && ((e.fz.mem.hid = 0), e.sprite?.setAlpha(1));
    sc._bossPlats = L.leaves.map((q) => ({ x: ox + q.x, w: LF_W, y: b.y - q.y + q.dy, on: !!q.on }));
  },
  // 2단계: 잎이 다 짐 — 발판은 흔들리며 떨어지고, 더미는 흩어진다
  phase(sc, e, n, S) {
    if (n !== 1) return;
    const L = setup(sc, S), b = S.rm.b, ox = S.ox ?? 0;
    for (const q of L.leaves) q.on = 0;
    for (const q of L.piles) (q.on = 0), sc.fx.burst("chunk", ox + q.x, b.y - 10, 14, 0xae6426), sc.fx.burst("rise", ox + q.x, b.y - 10, 10, 0xc8802c);
    for (let k = 0; k < 20; k++) sc.time.delayedCall(k * 60, () => sc.fx.burst("rise", ox + b.x0 + Math.random() * (b.x1 - b.x0), b.y - 120 - Math.random() * 120, 1, 0xc8802c));
    e.sprite?.setAlpha(1);
  },
  intro(sc, e) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const L = S.lv;
    if (L) for (const q of [...L.leaves, ...L.piles]) q.spr.destroy();
    S.lv = null;
    sc._bossPlats = null;
  },
};
BOSS_OF.gm1_m1 = BOSS;

register(ID, {
  ...pxQueen,
  speed: 90, sight: 900, heavy: 1,
  // 숨은 동안은 맞아도 덜 아프다 (더미가 막아 줌)
  damage(e, dmg) {
    return e.fz?.mem.hid ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const rb = () => { const s = S(); if (!s) return { x0: e.cx - 400, x1: e.cx + 400, y: e.body.y }; const ox = s.ox ?? 0; return { x0: ox + s.rm.b.x0, x1: ox + s.rm.b.x1, y: s.rm.b.y, ox }; };
    const bx = (x, m = 40) => { const r = rb(); return Math.max(r.x0 + m, Math.min(r.x1 - m, x)); };
    const show = (a) => e.sprite?.setAlpha(a);
    M.used = M.used ?? [];
    show(1), (M.hid = 0);
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.6), A.shake(2);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 두 낫 교차 ──
    function* cross() {
      M.used.push("cross");
      A.face(), A.stop(1);
      A.tele(0.75);
      A.sound("growl", 0.5);
      A.once("crossW");
      yield 0.75;
      A.once("cross");
      A.sound("swing", 1);
      yield 0.08;
      A.melee(120, 80, 2.5, { knock: 1.2, back: -16 }) && A.sound("heavyHit", 0.8);
      A.fxSlash(70, -50, 1.4, 0xe4a446);
      yield 0.12;
      A.fxSlash(70, -40, 1.4, 0xc8802c);
      yield 0.5;
      A.play("idle");
      yield P() >= 1 ? 0.4 : 0.7;
    }
    // ── 순간 베기 ──
    function* dash() {
      M.used.push("dash");
      A.face(), A.stop(1);
      A.tele(0.7);
      A.sound("snort", 0.5);
      A.once("dashW");
      host.time.delayedCall(400, () => !e.dead && A.burst("glow", 40, -30, 3, 0xfff0c0));
      yield 0.7;
      A.play("dash");
      A.sound("dash", 1);
      const dir = e.facing, r = rb(), end = dir > 0 ? Math.min(r.x1 - 50, A.p.cx + 170) : Math.max(r.x0 + 50, A.p.cx - 170);
      let hit = !1;
      for (let t = 0; t < 1.2; t += DT) {
        e.body.vx = dir * 820;
        !hit && e.playerInRect(e.cx - 30, e.body.y - 40, 60, 40) && ((hit = !0), e.hit(2.4, !0, void 0, void 0, 1.2));
        Math.random() < 0.6 && A.burst("rise", -30, -6, 1, 0xc8802c);
        if ((e.cx - end) * dir >= 0) break;
        yield 0;
      }
      e.body.vx = 0;
      A.once("dashEnd");
      // 멈춰 선 뒤 빈틈
      for (let t = 0; t < 0.9; t += DT) (A.stop(0.4), yield 0);
      A.face();
    }
    // ── 잎 칼날 ──
    function* leaves() {
      M.used.push("leaf");
      A.face(), A.stop(1);
      A.tele(0.8);
      A.sound("rattle", 0.6);
      A.once("leafW");
      yield 0.8;
      A.once("leaf");
      A.sound("swing", 0.8);
      const r = rb(), n = P() >= 1 ? 7 : 5, c = A.p.cx, sp = 76; // 사이 빈틈 ≈ 몸 둘
      const sh0 = (Math.random() < 0.5 ? -1 : 1) * (22 + Math.random() * 14); // 내 자리는 두 잎 사이, 한쪽에 치우침 (조금 비켜야 함)
      for (let k = 0; k < n; k++) {
        const tx = bx(c + (k - (n - 1) / 2) * sp + sh0, 20), ox = e.cx + e.facing * 10, oy = e.body.y - 100, T0 = 0.85 + Math.random() * 0.15, g = 520;
        { const n0 = host.time.now / 1000; (host._bossWarn ??= []).push({ x: tx, w: 36, t0: n0, t1: n0 + T0 + 0.05 }); const sh = host.add.ellipse(tx, r.y - 1, 6, 2, 0x000000, 0.4).setDepth(9); host.tweens.add({ targets: sh, width: 20, height: 4, duration: T0 * 1000, onComplete: () => sh.destroy() }); } // 떨어질 자리: 잎 그림자가 커짐
        A.shoot({ sprite: "p_arrow", speed: 0, gravity: g, life: T0 + 0.04, radius: 5 }, ox, oy, 0, 2.2, { opts: { vx: (tx - ox) / T0, vy: (r.y - 6 - oy - 0.5 * g * T0 * T0) / T0, scale: 1.3, tint: 0xc8802c, spin: 10, onDone: (pr) => host.fx.burst("rise", pr.x, pr.y, 3, 0xc8802c) } });
        yield 0.04;
      }
      yield 0.9;
      A.play("idle");
      yield P() >= 1 ? 0.4 : 0.6;
    }
    // ── 숨기 → 덮치기 ──
    function* hide() {
      const L = S()?.lv, ox = S()?.ox ?? 0;
      const piles = (L?.piles ?? []).filter((q) => q.on);
      if (!piles.length) return;
      M.used.push("hide");
      // 나에게서 먼 더미로
      const pl = piles.sort((a, c) => Math.abs(ox + c.x - A.p.cx) - Math.abs(ox + a.x - A.p.cx))[0], px = ox + pl.x;
      A.face();
      hop(e, Math.sign(px - e.cx) || 1, 0, 420);
      for (let t = 0; t < 1.2; t += DT) { e.body.vx = (px - e.cx) * 3; if (t > 0.15 && A.ground && Math.abs(px - e.cx) < 12) break; yield 0; }
      e.body.vx = 0;
      A.once("hide");
      host.fx.burst("rise", px, rb().y - 12, 10, 0xc8802c);
      yield 0.4;
      show(0.12), (M.hid = 1);
      A.play("hidden");
      // 숨어 기다림: 내가 가까이 오거나 4초가 지나면 들썩임 → 덮침
      for (let t = 0; t < 4 && Math.abs(A.dx) > 150; t += DT) (A.stop(0.5), yield 0);
      pl.rust = 0.75;
      A.tele(0.75);
      A.sound("rattle", 0.7);
      const tx = bx(A.p.cx);
      warn(tx, 110, 0, 1.6);
      yield 0.75;
      show(1), (M.hid = 0);
      A.once("pounce");
      A.sound("dash", 0.9);
      A.face();
      hop(e, Math.sign(tx - e.cx) || 1, 0, 520);
      let hit = !1;
      for (let t = 0; t < 1.4; t += DT) {
        e.body.vx = (tx - e.cx) * 3.2;
        !hit && e.playerInRect(e.cx - 34, e.body.y - 60, 68, 60) && ((hit = !0), e.hit(1.8, !0, void 0, void 0, 1.3));
        if (t > 0.2 && A.ground) break;
        yield 0;
      }
      e.body.vx = 0;
      A.shake(3), A.sound("thud", 0.8), A.burst("rise", 0, -4, 8, 0xc8802c);
      !hit && !e.dead && e.playerInRect(e.cx - 50, e.body.y - 30, 100, 30) && e.hit(1.5, !0, void 0, void 0, 1.1);
      A.play("idle");
      yield 0.8;
    }
    cool(e, "cross", 0.5, 1), cool(e, "dash", 1.5, 2.5), cool(e, "leaf", 2.5, 3.5), cool(e, "hide", 7, 9);
    for (;;) {
      if (host.bossIntro) {
        show(1), (M.hid = 0);
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      if (!A.ground) { yield 0; continue; }
      e.aggro = !0;
      const d = Math.abs(A.dx), k2 = P() >= 1 ? 0.8 : 1;
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "cross") && d < 130 && opt.push(["cross", 3]);
        ready(e, "dash") && d > 140 && opt.push(["dash", 2.4]);
        ready(e, "leaf") && opt.push(["leaf", 1.4]);
        P() < 1 && ready(e, "hide") && opt.push(["hide", 1.2]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      if (pick === "cross") {
        yield* cross();
        cool(e, "cross", 3 * k2, 4 * k2);
        if (P() >= 1 && Math.abs(A.dx) > 60) (yield* dash(), cool(e, "dash", 3, 4));
      } else if (pick === "dash") (yield* dash(), cool(e, "dash", 4.5 * k2, 6 * k2));
      else if (pick === "leaf") (yield* leaves(), cool(e, "leaf", 6 * k2, 8 * k2));
      else if (pick === "hide") (yield* hide(), cool(e, "hide", 12, 15));
      else {
        if (d > 90) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P() >= 1 ? 1.3 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.45 : 0.7;
    }
  },
});
