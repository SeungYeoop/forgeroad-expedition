// ④ 섀도웰 보스 · 등불 삼킨 자 (그림 pmaw.js) — 품질 계획 6-3
//   방: 빛이 닿지 않는 우물 바닥. 화로 넷 — 처음엔 모두 꺼져 있어 방이 거의 안 보임
//   화로를 치면 불이 붙음(켜진 수만큼 방이 밝아지고, 아귀가 더 잘 다침: 0.45 → 1.15배)
//   아귀는 켜진 화로로 헤엄쳐 가서 불꽃을 삼킴(1.2초 · 그동안 1.3배로 아픔) — 삼킨 불로 등불이 주황이 됨
//   공격
//     삼키기 : 입을 활짝 벌림(0.65, 앞 표시) → 1.2초 빨아들임 → 콱 다묾 (앞 150px)
//     어둠 물기: 등불이 깜빡이다 꺼짐 → 어둠 속으로 사라져 내 옆으로 → 자리 표시 0.6 뒤 튀어나와 묾
//     꼬리   : 내가 등 뒤면 꼬리를 휘두름(0.55)
import { register } from "./core.js";
import { pxMaw, pxBrazier } from "./pmaw.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_maw", BRZ = "gb_mawbrazier";
const BR_U = [0.12, 0.38, 0.62, 0.88];
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const litN = (S) => (S?.maw?.br ?? []).filter((q) => q.lit).length;
function plantBr(sc, S, q) {
  const b = S.rm.b, ox = S.ox ?? 0;
  const k = sc.spawnEnemy(BRZ, Math.round(ox + q.x), b.y - 2, { summoned: !0, noGold: !0, force: !0 });
  k && ((k.maxHp = k.hp = Math.max(1, Math.round(k.maxHp * 0.3))), (q.dev = k));
  q.lit = 0;
  q.fire?.setVisible(!1);
}
function setup(sc, S) {
  if (S.maw) return S.maw;
  const b = S.rm.b, W = b.x1 - b.x0, ox = S.ox ?? 0;
  S.maw = {
    br: BR_U.map((u) => ({ x: b.x0 + W * u, lit: 0, dev: null, glow: sc.add.circle(0, 0, 60, 0xffa040, 0.12).setDepth(13.1).setVisible(!1) })),
    dark: sc.add.rectangle(ox + b.x0 - 200, b.y + 40, W + 400, 900, 0x020306, 0.8).setOrigin(0, 1).setDepth(13),
    lureG: sc.add.circle(0, 0, 40, 0x7ab8d0, 0.18).setDepth(13.2),
  };
  for (const q of S.maw.br) plantBr(sc, S, q);
  return S.maw;
}
function light(sc, S, q) {
  q.lit = 1, q.dev = null;
  sc.fx.burst("glow", (S.ox ?? 0) + q.x, S.rm.b.y - 40, 12, 0xffa040);
}
const BOSS = {
  id: ID,
  name: "등불 삼킨 자",
  phases: [0.6, 0.3],
  spawnIn: 230,
  hp: 38,
  atk: 6.5,
  tick(sc, S) {
    const e = S.boss, b = S.rm.b, ox = S.ox ?? 0;
    // 문이 닫힌 뒤에 세움 (닫힐 때 방 안 다른 적은 치워짐)
    if (!S.locked || !e) return;
    const R = setup(sc, S), n = litN(S);
    for (const q of R.br) {
      if (!q.lit && q.dev && q.dev.dead) light(sc, S, q);
      if (!q.lit && q.dev && !q.dev.dead) q.dev.body.vx = 0;
      const x = ox + q.x;
      q.glow.setVisible(!!q.lit).setPosition(x, b.y - 40).setAlpha(0.1 + Math.sin(sc.time.now / 90 + q.x) * 0.03);
      if (q.lit && Math.random() < 0.5) sc.fx.burst("rise", x + (Math.random() - 0.5) * 16, b.y - 38, 1, Math.random() < 0.5 ? 0xffa040 : 0xffd870);
    }
    // 어둠: 켜진 화로 수만큼 걷힘
    const want = [0.82, 0.68, 0.52, 0.36, 0.2][n];
    R.dark.setPosition(ox + b.x0 - 200, b.y + 40).setAlpha(R.dark.alpha + (want - R.dark.alpha) * 0.05);
    // 등불 빛 (꺼지면 안 보임)
    if (e && !e.dead) {
      const M = e.fz?.mem, lx = e.cx + e.facing * 70, ly = e.body.y - 70;
      R.lureG.setVisible(!M?.dark).setPosition(lx, ly).setFillStyle(M?.ember ? 0xffa040 : 0x7ab8d0, 0.2);
      e.sprite && e.sprite.setAlpha(M?.dark ? 0.12 : 1);
    } else R.lureG.setVisible(!1);
    sc._bossKnots = R.br.filter((q) => !q.lit && q.dev && !q.dev.dead).map((q) => ({ x: q.dev.cx, y: q.dev.body.y, e: q.dev }));
  },
  phase(sc, e, n, S) {
    e.fz && (e.fz.sfx = n >= 2 ? "_c2" : "_c1");
    sc.cameras.main.shake(300, 0.005);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
    e.body.y = S.rm.b.y - 60;
  },
  teardown(sc, S) {
    const R = S.maw;
    if (R) {
      for (const q of R.br) (q.dev && !q.dev.dead && q.dev.remove?.(), q.glow.destroy());
      R.dark.destroy(), R.lureG.destroy();
    }
    S.maw = null;
    sc._bossKnots = null;
  },
};
BOSS_OF.g0_2 = BOSS;

register(BRZ, {
  ...pxBrazier,
  speed: 0, sight: 0, heavy: 1,
  *brain(e, A) {
    for (;;) (A.play("idle"), (e.body.vx = 0), yield 0.2);
  },
});

register(ID, {
  ...pxMaw,
  speed: 120, sight: 900, heavy: 1, flying: 1,
  damage(e, dmg) {
    const M = e.fz?.mem, n = litN(room(e));
    return dmg * (M?.snuff ? 1.3 : 0.45 + n * 0.175);
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host, B = e.body;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const rb = () => { const s = S(); if (!s) return { x0: e.cx - 400, x1: e.cx + 400, y: B.y + 60 }; const ox = s.ox ?? 0; return { x0: ox + s.rm.b.x0, x1: ox + s.rm.b.x1, y: s.rm.b.y }; };
    const bx = (x, m = 60) => { const r = rb(); return Math.max(r.x0 + m, Math.min(r.x1 - m, x)); };
    const HY = () => rb().y - 30; // 헤엄치는 높이 (몸 아래 끝)
    function* swimTo(x, y, sp, maxT = 2, anim = "swim") {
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
    function* hover(t, anim = "idle") {
      A.play(anim);
      for (let k = 0; k < t; k += DT) (A.stop(0.15), (B.vy = Math.sin(k * 3) * 10), yield 0);
    }
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.6), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 불 삼키기 ──
    function* snuff() {
      const s = S(), R = s?.maw;
      if (!R) return;
      const ox = s.ox ?? 0, q = R.br.filter((c) => c.lit).sort((a, c) => Math.abs(ox + a.x - e.cx) - Math.abs(ox + c.x - e.cx))[0];
      if (!q) return;
      M.used.push("snuff");
      const x = ox + q.x;
      yield* swimTo(x - Math.sign(x - e.cx || 1) * 70, rb().y - 10, 260, 2.2);
      e.facing = x > e.cx ? 1 : -1;
      A.play("snuff");
      A.sound("growl", 0.5);
      M.snuff = 1;
      for (let t = 0; t < 1.2; t += DT) { A.stop(1); Math.random() < 0.6 && host.fx.burst("glow", x + (e.cx - x) * Math.random(), rb().y - 40, 1, 0xffa040); yield 0; }
      M.snuff = 0;
      if (q.lit) (M.ember = 1), plantBr(host, s, q), A.sound("fireball", 0.5);
      yield 0.3;
    }
    // ── 삼키기 ──
    function* gulp() {
      M.used.push("gulp");
      A.face(), A.stop(1);
      const tl = 0.65;
      A.tele(tl);
      A.sound("growl", 0.8);
      A.once("gulpW");
      warn(e.cx + e.facing * 110, 180, 0, tl + 1.5);
      for (let t = 0; t < tl; t += DT) (A.stop(1), yield 0);
      A.play("inhale");
      A.sound("rattle", 0.6);
      for (let t = 0; t < 1.2; t += DT) {
        const p = A.p;
        !p.dead && (p.cx - e.cx) * e.facing > 0 && Math.abs(p.cx - e.cx) < 380 && (p.body.x -= e.facing * 80 * DT);
        Math.random() < 0.4 && host.fx.burst("dust", e.cx + e.facing * (100 + Math.random() * 200), B.y - Math.random() * 60, 1, 0x26323e);
        A.stop(1);
        yield 0;
      }
      A.once("gulp");
      A.sound("heavyHit", 0.8), A.shake(6);
      e.playerInRect(e.facing > 0 ? e.cx + 20 : e.cx - 170, B.y - 80, 150, 84) && e.hit(1.7, !0, void 0, void 0, 1.5);
      yield 0.7;
    }
    // ── 어둠 물기 ──
    function* dark() {
      M.used.push("dark");
      A.face(), A.stop(1);
      A.once("darkW");
      A.sound("rattle", 0.4);
      for (let t = 0; t < 0.7; t += DT) (A.stop(1), yield 0);
      M.dark = 1, M.ember = 0;
      // 어둠 속에서 내 옆으로
      const side = Math.random() < 0.5 ? -1 : 1, tx = bx(A.p.cx + side * 150);
      yield* swimTo(tx, HY(), 320, 1.4);
      e.facing = A.p.cx > e.cx ? 1 : -1;
      const tl = P() >= 2 ? 0.5 : 0.6, aim = A.p.cx;
      warn(aim, 110, 0, tl + 0.3);
      for (let t = 0; t < tl; t += DT) (A.stop(1), yield 0);
      M.dark = 0;
      A.once("bite");
      A.sound("swing", 1);
      let hit = !1;
      for (let t = 0; t < 0.22; t += DT) {
        B.vx = Math.sign(aim - e.cx) * 620, B.vy = 0;
        !hit && e.playerInRect(e.cx + e.facing * 20 - 50, B.y - 70, 100, 74) && ((hit = !0), e.hit(1.5, !0, void 0, void 0, 1.3));
        yield 0;
      }
      B.vx = 0;
      A.shake(4);
      yield 0.6;
    }
    // ── 꼬리 ──
    function* tail() {
      M.used.push("tail");
      A.stop(1);
      A.tele(0.55);
      A.once("tailW");
      warn(e.cx - e.facing * 120, 150, 0, 0.85);
      for (let t = 0; t < 0.55; t += DT) (A.stop(1), yield 0);
      A.once("tail");
      A.sound("swing", 1);
      let hit = !1;
      for (let t = 0; t < 0.25; t += DT) { !hit && e.playerInRect(e.facing > 0 ? e.cx - 200 : e.cx + 20, B.y - 80, 180, 84) && ((hit = !0), e.hit(1.2, !0, void 0, void 0, 1.4)); A.stop(1); yield 0; }
      yield 0.5;
    }
    cool(e, "gulp", 1, 2), cool(e, "dark", 3, 4), cool(e, "tail", 1, 2), cool(e, "snuff", 6, 8);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      e.aggro = !0;
      const k = P() >= 2 ? 0.8 : 1, d = Math.abs(A.dx), n = litN(S());
      const behind = (A.p.cx - e.cx) * e.facing < 0;
      const pick = (() => {
        const opt = [];
        ready(e, "snuff") && n >= 2 && opt.push(["snuff", 2.5 + n]);
        ready(e, "gulp") && d < 280 && !behind && opt.push(["gulp", 2.5]);
        ready(e, "dark") && opt.push(["dark", 1.8]);
        ready(e, "tail") && behind && d < 190 && opt.push(["tail", 3]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      if (pick === "snuff") (yield* snuff(), cool(e, "snuff", 9 * k, 12 * k));
      else if (pick === "gulp") (yield* gulp(), cool(e, "gulp", 4 * k, 5.5 * k));
      else if (pick === "dark") (yield* dark(), cool(e, "dark", 6 * k, 8 * k));
      else if (pick === "tail") (yield* tail(), cool(e, "tail", 3 * k, 4 * k));
      else {
        A.face();
        if (d > 170 || Math.abs(B.y - HY()) > 20) yield* swimTo(bx(A.p.cx - Math.sign(A.dx || 1) * 140), HY(), e.speed, 0.8);
        else yield* hover(0.3);
        continue;
      }
      yield* hover(P() >= 2 ? 0.5 : 0.8);
    }
  },
});
