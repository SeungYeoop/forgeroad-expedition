// ④ 애쉬펠 보스 · 잿날개 모르드 (그림 pmord.js) — 품질 계획 6-3
//   방: 잿더미 섬 꼭대기. 그을린 나무 발판 둘(높이 46 · 한 번 뛰어 오름) — 불에 두 번 닿으면 타서 무너짐, 새 단계에 다시 놓임
//   모르드는 대부분 떠 있음(0.5배로 아픔) · 내려앉은 뒤 잠깐 땅에 서 있음(1배 · 박힌 동안 1.3배)
//   공격
//     불 훑기  : 방 한쪽 높이 떠서 목이 달아오름(0.8) → 땅을 구르는 불벽이 방을 건너감(2.5초) — 피하기: 뛰어넘기 · 발판 위(발판은 탐)
//     내려앉기 : 내 위로 높이 솟음(0.8, 떨어질 자리 표시) → 두 발로 찍음 · 양옆으로 불씨 물결(뛰어넘기) · 1.2초 박힘
//     꼬리     : 땅에 있을 때 내가 등 뒤면 꼬리를 듦(0.7) → 뒤 190px 를 휘두름
//     재 폭풍  : (2단계) 가운데 높이 떠 날개를 세게 침(0.9) → 3초 동안 불씨가 그림자 자리로 떨어짐
//   3단계 (30%): 불 훑기가 갔다가 되돌아옴
import { register } from "./core.js";
import { pxMord } from "./pmord.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_mord";
const PL_U = [0.27, 0.73], PL_W = 96, PL_H = 46;
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const px = (d, w, x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y * w * 4 >= d.length) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
// 그을린 나무 발판 (st 0 성함 · 1 타는 중: 숯 · 불씨 금)
function platTex(sc, st) {
  const key = `br_mordplat_${st}`;
  if (sc.textures.exists(key)) return key;
  const w = PL_W + 10, h = PL_H + 4, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const R = st ? [0x050403, 0x100c0a, 0x1c1612, 0x2a221c, 0x3a3028, 0x4a3e34] : [0x0a0705, 0x1c140e, 0x2e2216, 0x40301e, 0x544028, 0x6a5234];
  // 널빤지 셋
  for (let k = 0; k < 3; k++) for (let x = 3; x < w - 3; x++) for (let t = 0; t < 4; t++) { const y = 3 + k * 4 + t; let l = t === 0 ? 5 : t === 3 ? 1 : 3; hs(x, k, 2) > 0.9 && (l -= 1); (x + k * 13) % 31 === 0 && (l = 0); px(d, w, x, y, R[l]); }
  // 받침 기둥 둘 · 엇댄 버팀목
  for (const bx of [12, w - 14]) for (let y = 15; y < h; y++) { px(d, w, bx, y, R[1]), px(d, w, bx + 1, y, R[3]), px(d, w, bx + 2, y, R[2]); }
  for (let y = 15; y < h - 2; y++) { const x = 14 + Math.round(((y - 15) / (h - 17)) * (w - 30)); px(d, w, x, y, R[2]), px(d, w, x + 1, y, R[3]); }
  if (st) for (let i = 0; i < 26; i++) { const x = 4 + hs(i, 3, 5) * (w - 8), y = 3 + hs(i, 4, 5) * 12; px(d, w, x, y, i % 3 ? 0xe86a18 : 0xffd870); }
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) px(d, w, x, y, 0x050403);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
function setup(sc, S) {
  if (S.mord) return S.mord;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.mord = { plats: PL_U.map((u) => ({ x: b.x0 + W * u, burn: 0, gone: 0, spr: sc.add.image(0, 0, platTex(sc, 0)).setOrigin(0.5, 0).setDepth(9) })) };
  return S.mord;
}
// 발판이 불에 닿음
function scorch(sc, S, q) {
  if (q.gone) return;
  q.burn++;
  const ox = S.ox ?? 0, b = S.rm.b;
  sc.fx.burst("glow", ox + q.x, b.y - PL_H, 10, 0xe86a18);
  if (q.burn === 1) q.spr.setTexture(platTex(sc, 1));
  else {
    q.gone = 1;
    q.spr.setVisible(!1);
    sc.fx.burst("chunk", ox + q.x, b.y - PL_H + 6, 16, 0x2a221c), sc.fx.burst("dust", ox + q.x, b.y - PL_H, 10, 0x4a3e34);
    sc.cameras.main.shake(160, 0.004);
  }
}
const BOSS = {
  id: ID,
  name: "잿날개 모르드",
  phases: [0.6, 0.3],
  spawnIn: 220,
  hp: 13,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, W = sc.world;
    const R = setup(sc, S), dyn = W ? (W.dyn ??= []) : null;
    for (const q of R.plats) {
      q.spr.setPosition(Math.round(ox + q.x), b.y - PL_H - 2);
      !q.gone && dyn && dyn.push({ on: 1, x0: gx + q.x - PL_W / 2, x1: gx + q.x + PL_W / 2, y0: b.y - PL_H, y1: b.y - PL_H + 8 });
    }
    sc._bossPlats = R.plats.filter((q) => !q.gone).map((q) => ({ x: ox + q.x, w: PL_W, y: b.y - PL_H, on: !0 }));
  },
  phase(sc, e, n, S) {
    // 새 단계: 발판을 다시 놓음
    for (const q of S.mord?.plats ?? []) (q.burn = 0), (q.gone = 0), q.spr.setVisible(!0).setTexture(platTex(sc, 0));
    e.fz && (e.fz.sfx = n >= 2 ? "_c2" : "_c1");
    sc.cameras.main.shake(400, 0.006);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    for (const q of S.mord?.plats ?? []) q.spr.destroy();
    S.mord = null;
    sc._bossPlats = sc._bossSafe = null;
  },
};
BOSS_OF.g1_m2 = BOSS;

register(ID, {
  ...pxMord,
  speed: 140, sight: 900, heavy: 1, flying: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return M?.stuck ? dmg * 1.3 : M?.grounded ? dmg : dmg * 0.5;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host, B = e.body;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const rb = () => { const s = S(); if (!s) return { x0: e.cx - 400, x1: e.cx + 400, y: B.y + 150 }; const ox = s.ox ?? 0; return { x0: ox + s.rm.b.x0, x1: ox + s.rm.b.x1, y: s.rm.b.y }; };
    const bx = (x, m = 60) => { const r = rb(); return Math.max(r.x0 + m, Math.min(r.x1 - m, x)); };
    function* flyTo(x, y, sp, maxT = 2, anim = "fly") {
      M.grounded = 0;
      A.play(anim);
      for (let t = 0; t < maxT; t += DT) {
        const dx = x - e.cx, dy = y - B.y, d = Math.hypot(dx, dy);
        if (d < 10) break;
        B.vx = (dx / d) * sp, B.vy = (dy / d) * sp;
        Math.abs(dx) > 6 && (e.facing = dx > 0 ? 1 : -1);
        yield 0;
      }
      B.vx *= 0.3, B.vy *= 0.3;
    }
    function* hover(t, anim = "fly") {
      A.play(anim);
      for (let k = 0; k < t; k += DT) (A.stop(0.15), (B.vy = Math.sin(k * 5) * 12), yield 0);
    }
    // 땅으로 내려섬
    function* settle() {
      yield* flyTo(e.cx, rb().y - 2, 260, 1, "glide");
      B.vx = B.vy = 0;
      M.grounded = 1;
    }
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.8), A.shake(4);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    M.grounded = 1;
    const wave = (x, d) => A.shoot({ sprite: "p_fire", speed: 0, gravity: 0, life: 1.4, radius: 7 }, x, rb().y - 9, d > 0 ? 0 : Math.PI, 0.9, { opts: { vx: d * 300, vy: 0, scale: 1.6, tint: 0xfaa030 } });
    // ── 불 훑기 ──
    function* breath(back) {
      M.used.push(back ? "breath2" : "breath");
      const r = rb(), side = back ? (e.cx < (r.x0 + r.x1) / 2 ? -1 : 1) : A.p.cx < (r.x0 + r.x1) / 2 ? 1 : -1;
      const sx = side > 0 ? r.x1 - 50 : r.x0 + 50, gy = r.y;
      if (!back) yield* flyTo(sx, gy - 150, 320, 1.8);
      e.facing = -side;
      const tl = back ? 0.6 : 0.8;
      A.tele(tl);
      A.sound("growl", 0.8);
      A.once("fireW");
      for (let t = 0; t < tl; t += DT) (A.stop(0.2), yield 0);
      A.play("fire");
      A.sound("fireball", 1);
      const x0 = e.cx - side * 70, x1 = side > 0 ? r.x0 + 30 : r.x1 - 30, T = 2.5, s = S();
      // 땅을 구르는 불벽(높이 20): 뛰어넘거나 발판 위로 — 불벽 앞머리가 실제 판정
      A.shoot({ sprite: "p_fire", speed: 0, gravity: 0, life: T, radius: 10 }, x0, gy - 9, side > 0 ? Math.PI : 0, 1.3, { opts: { vx: (x1 - x0) / T, vy: 0, scale: 2.2, tint: 0xfaa030 } });
      const hitPl = new Set();
      for (let t = 0; t < T; t += DT) {
        const fx = x0 + (x1 - x0) * (t / T);
        B.vx = ((x1 - x0) / T) * 0.35, B.vy = 0;
        host.fx.burst("glow", fx + (Math.random() - 0.5) * 30, gy - 4 - Math.random() * 24, 2, Math.random() < 0.5 ? 0xfaa030 : 0xe86a18);
        Math.random() < 0.4 && host.fx.burst("rise", fx, gy - 8, 1, 0x3a3028);
        if (s?.mord) for (const q of s.mord.plats) { const qx = (s.ox ?? 0) + q.x; !hitPl.has(q) && Math.abs(qx - fx) < PL_W / 2 && (hitPl.add(q), scorch(host, s, q)); }
        yield 0;
      }
      B.vx = 0;
      yield 0.35;
      if (!back && P() >= 2) return yield* breath(1);
    }
    // ── 내려앉기 ──
    function* land() {
      M.used.push("land");
      const r = rb();
      yield* flyTo(bx(A.p.cx), r.y - 190, 340, 1.5);
      A.face();
      const tl = 0.8, tx = bx(A.p.cx);
      A.tele(tl);
      A.sound("bossRoar", 0.5);
      A.once("landW");
      warn(tx, 150, 0, tl + 0.6);
      for (let t = 0; t < tl; t += DT) { B.vx = (tx - e.cx) * 3, B.vy = 0; yield 0; }
      A.play("fly");
      for (let t = 0; t < 0.8 && B.y < r.y - 4; t += DT) { B.vx = (tx - e.cx) * 4, B.vy = 760; yield 0; }
      B.vx = B.vy = 0;
      M.grounded = 1;
      A.once("land");
      A.shake(9), A.sound("thud", 1), A.sound("heavyHit", 0.6);
      A.burst("dust", 0, -2, 18, 0x4a3e34), A.burst("glow", 0, -4, 12, 0xe86a18);
      e.playerInRect(e.cx - 75, r.y - 90, 150, 90) && e.hit(1.6, !0, void 0, void 0, 1.5);
      for (const d of [-1, 1]) wave(e.cx + d * 70, d);
      M.stuck = 1;
      for (let t = 0; t < (P() >= 1 ? 1.0 : 1.2); t += DT) (A.stop(1), yield 0);
      M.stuck = 0;
      A.play("idle");
      // 등 뒤에 있으면 꼬리
      if (ready(e, "tail") && (A.p.cx - e.cx) * e.facing < 0 && Math.abs(A.dx) < 200) (yield* tail(), cool(e, "tail", 3, 4));
      yield 0.3;
    }
    // ── 꼬리 (땅에서) ──
    function* tail() {
      M.used.push("tail");
      A.stop(1);
      const tl = 0.7;
      A.tele(tl);
      A.sound("growl", 0.6);
      A.once("tailW");
      warn(e.cx - e.facing * 110, 170, 0, tl + 0.3);
      for (let t = 0; t < tl; t += DT) (A.stop(1), yield 0);
      A.once("tail");
      A.sound("swing", 1);
      let hit = !1;
      for (let t = 0; t < 0.3; t += DT) {
        !hit && e.playerInRect(e.facing > 0 ? e.cx - 200 : e.cx + 10, B.y - 70, 190, 70) && ((hit = !0), e.hit(1.3, !0, void 0, void 0, 1.6), A.sound("heavyHit", 0.8));
        A.stop(1);
        yield 0;
      }
      yield 0.5;
    }
    // ── 재 폭풍 ──
    function* storm() {
      M.used.push("storm");
      const r = rb(), cx = (r.x0 + r.x1) / 2, gy = r.y;
      yield* flyTo(cx, gy - 200, 320, 1.6);
      A.face();
      A.tele(0.9);
      A.sound("bossRoar", 0.6);
      A.once("stormW");
      for (let t = 0; t < 0.9; t += DT) (A.stop(0.2), yield 0);
      A.play("storm");
      A.shake(3);
      const n = P() >= 2 ? 12 : 9;
      for (let i = 0; i < n; i++) {
        const tx = bx(i % 3 === 0 ? A.p.cx + (Math.random() - 0.5) * 30 : r.x0 + 60 + Math.random() * (r.x1 - r.x0 - 120), 40), Tf = 0.9;
        warn(tx, 40, 0, Tf + 0.1);
        const em = host.add.circle(tx, gy - 260, 5, 0xfaa030).setDepth(12), shd = host.add.ellipse(tx, gy - 1, 8, 3, 0x000000, 0.35).setDepth(10);
        e.fz.temp?.push(em, shd);
        host.tweens.add({ targets: em, y: gy - 6, duration: Tf * 1000, ease: "Quad.easeIn", onUpdate: () => shd.active && shd.setSize(8 + 20 * ((em.y - gy + 260) / 254), 3) , onComplete: () => {
          em.destroy(), shd.destroy();
          if (e.dead) return;
          host.fx.burst("glow", tx, gy - 4, 6, 0xe86a18);
          const p = A.p;
          !p.dead && Math.abs(p.cx - tx) < 18 && p.body.y > gy - 34 && e.hit(0.8, !1, void 0, void 0, 0.4);
        } });
        for (let t = 0; t < 0.3; t += DT) (A.stop(0.2), yield 0);
      }
      yield 0.6;
    }
    cool(e, "breath", 1, 2), cool(e, "land", 2, 3), cool(e, "tail", 1, 2), cool(e, "storm", 5, 6);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      e.aggro = !0;
      const k = P() >= 2 ? 0.8 : 1, d = Math.abs(A.dx);
      const pick = (() => {
        const opt = [];
        ready(e, "breath") && opt.push(["breath", 2]);
        ready(e, "land") && opt.push(["land", 2.2]);
        ready(e, "tail") && M.grounded && d < 190 && (A.p.cx - e.cx) * e.facing < 0 && opt.push(["tail", 3]);
        ready(e, "storm") && P() >= 1 && opt.push(["storm", 1.5]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      if (pick === "breath") (yield* breath(), cool(e, "breath", 5 * k, 7 * k));
      else if (pick === "land") (yield* land(), cool(e, "land", 4.5 * k, 6 * k));
      else if (pick === "tail") (yield* tail(), cool(e, "tail", 3 * k, 4 * k));
      else if (pick === "storm") (yield* storm(), cool(e, "storm", 10 * k, 12 * k));
      else {
        // 쉬는 동안: 땅에 내려 걷거나 서 있음 (칠 수 있음)
        if (!M.grounded) yield* settle();
        A.face();
        if (d > 140) (A.play("move"), (B.vx = Math.sign(A.dx) * e.speed * 0.5), (B.vy = 0));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      if (!M.grounded) yield* settle();
      A.play("idle");
      yield P() >= 2 ? 0.5 : 0.7;
    }
  },
});
