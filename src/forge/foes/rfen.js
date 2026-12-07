// ④ 미스트혼 보스 · 안개 어미 펜 (그림 pfen.js) — 품질 계획 6-3
//   방: 짙은 안개가 깔린 숲 속 빈터. 나무 기둥에 매단 종 셋 (gb_fenbell — 때리면 울리고 부서짐, 셋뿐)
//       안개 속의 펜은 흐릿하게만 보이고 덜 아프다(50%). 종을 치면 안개가 8초 걷히고 그동안 더 아프다(125%)
//   공격
//     안개 물기 : 안개 속으로 물러나 흐려짐 → 양옆 어딘가에서 눈빛 두 점 · 으르렁(0.55) → 낮게 뛰어 물음 (판정 낮음) — 피하기: 뛰어넘기
//     후려치기  : 가까우면 몸을 틀어 앞발로(0.42) 앞 150px → 반대 앞발로 한 걸음 디디며 한 번 더(0.3) — 피하기: 물러나기
//     덮치기    : 웅크려(0.7) 높이 뛰어 내 자리로 내리꽂음 (그림자) — 피하기: 그림자 밖
//     울음      : 고개를 들고 길게 울어(0.9) 안개가 다시 짙어짐 · 울음 결이 땅을 타고 양쪽으로 (뛰어넘기)
//   2단계 (50%): 물기 두 번 잇달아 · 울음 결 두 겹 · 울음 뒤 곧바로 물기
//   물기 뒤 내려선 자리가 가까우면 몸을 돌려 곧바로 후려침(0.38)
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxFen, pxFenBell } from "./pfen.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_fen", BELL = "gb_fenbell";
const BELL_U = [0.2, 0.5, 0.8], CLEAR = 8;
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;

// 안개 그림: 방을 덮는 흰 막 + 흘러가는 안개 덩이
function mist(sc, S) {
  if (S.mist) return S.mist;
  const b = S.rm.b, ox = S.ox ?? 0, W = b.x1 - b.x0;
  const veil = sc.add.rectangle(ox + b.x0 - 40, b.y - 260, W + 80, 280, 0xd8e2e8, 0).setOrigin(0, 0).setDepth(14);
  const puffs = Array.from({ length: 14 }, (_, i) => sc.add.ellipse(ox + b.x0 + (i / 14) * W, b.y - 30 - (i % 4) * 46, 220, 70, 0xe4ecf0, 0).setDepth(14));
  S.mist = { veil, puffs, k: 1, clear: 0 };
  return S.mist;
}

const BOSS = {
  id: ID,
  name: "안개 어미 펜",
  phases: [0.5],
  spawnIn: 240,
  hp: 9.5,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, e = S.boss;
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    const Mi = mist(sc, S);
    // 종 셋 (처음 한 번)
    if (!S.bells && e && S.locked && !sc.bossIntro) {
      S.bells = [];
      for (const u of BELL_U) {
        const k = sc.spawnEnemy(BELL, Math.round(ox + b.x0 + (b.x1 - b.x0) * u), b.y - 2, { summoned: !0, noGold: !0, force: !0 });
        k && ((k.maxHp = k.hp = Math.max(1, Math.round(k.maxHp * 0.3))), (k.heavy = 1), S.bells.push(k));
      }
    }
    for (const k of S.bells ?? []) {
      if (k.dead && !k._rung) {
        // 종이 울림: 안개가 걷힘
        k._rung = 1;
        Mi.clear = CLEAR;
        sc.cameras.main.flash(160, 230, 236, 240);
        sc.fx.burst("rise", k.cx, k.body.y - 50, 14, 0xe8f0d0);
      }
      !k.dead && ((k.body.vx = 0), (k.aggro = !1));
    }
    Mi.clear = Math.max(0, Mi.clear - dt);
    const want = Mi.clear > 0 ? 0 : (S.phase ?? 0) >= 1 ? 1.15 : 1;
    Mi.k += (want - Mi.k) * Math.min(1, dt * 1.5);
    Mi.veil.setFillStyle(0xd8e2e8, 0.32 * Mi.k);
    Mi.puffs.forEach((q, i) => { q.x += Math.sin(sc.time.now / 3000 + i) * 0.25 + 0.15; q.x > ox + b.x1 + 60 && (q.x = ox + b.x0 - 60); q.setFillStyle(0xe4ecf0, 0.18 * Mi.k); });
    // 펜: 안개가 짙으면 흐릿하게 (공격 직전 · 공격 중엔 조금 더 보임)
    if (e?.sprite && !e.dead) e.sprite.setAlpha(1 - Mi.k * (e.fz?.mem.hide ? 0.78 : 0.45));
    sc._bossMist = Mi.k > 0.5 ? 1 : 0;
    sc._bossBells = (S.bells ?? []).filter((k) => !k.dead).map((k) => ({ x: k.cx, y: k.body.y - 30, e: k }));
  },
  phase(sc, e, n, S) {
    sc.cameras.main.shake(300, 0.005);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    for (const k of S.bells ?? []) !k.dead && k.remove?.();
    S.mist && (S.mist.veil.destroy(), S.mist.puffs.forEach((q) => q.destroy()));
    S.mist = S.bells = null;
    sc._bossMist = sc._bossBells = null;
  },
};
BOSS_OF.gm2_2 = BOSS;

// 종: 움직이지도 때리지도 않는다
register(BELL, {
  ...pxFenBell,
  speed: 0, sight: 0, heavy: 1,
  *brain(e, A) {
    for (;;) (A.play("idle"), (e.body.vx = 0), yield 0.2);
  },
});

register(ID, {
  ...pxFen,
  speed: 120, sight: 900, heavy: 1,
  damage(e, dmg) {
    const k = room(e)?.mist?.k ?? 0;
    return dmg * (k > 0.5 ? 0.5 : 1.25);
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 40, ox + s.rm.b.x1 - 40]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.6), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 안개 물기 ──
    function* bite() {
      M.used.push("bite");
      const [L0, L1] = lim();
      for (let r = 0; r < (P() >= 1 ? 2 : 1); r++) {
        // 안개 속으로 물러나 옆으로 돌아감
        M.hide = 1;
        const side = Math.random() < 0.5 ? -1 : 1, tx = Math.max(L0, Math.min(L1, A.p.cx + side * 260));
        A.play("prowl");
        for (let t = 0; t < 1.6 && Math.abs(e.cx - tx) > 12; t += DT) (A.walk(Math.sign(tx - e.cx), 230, { climb: !1 }), yield 0);
        A.stop(1), A.face();
        // 눈빛 두 점 · 으르렁
        M.hide = 0;
        const tl = r ? 0.45 : 0.55;
        A.tele(tl);
        A.sound("growl", 0.8);
        A.burst("rise", 90, -54, 4, 0x8ad0e8);
        yield A.once("biteW") * 0 + tl;
        A.once("bite");
        A.sound("dash", 0.8);
        const dir = e.facing;
        let hit = !1;
        for (let t = 0; t < 0.55; t += DT) {
          e.body.vx = dir * 600;
          !hit && e.playerInRect(e.cx + dir * 30 - 40, e.body.y - 46, 80, 46) && ((hit = !0), e.hit(1.3, !0, void 0, void 0, 1.3), A.sound("heavyHit", 0.8));
          if ((dir > 0 && e.cx >= L1) || (dir < 0 && e.cx <= L0)) break;
          yield 0;
        }
        e.body.vx = 0;
        yield A.once("land") * 0 + 0.3;
        // 내려선 자리에서 가까우면 몸을 돌려 곧바로 후려침
        if (Math.abs(A.dx) < 170 && !r) { A.face(); yield* paw(0.38, 2.0); }
        else yield 0.15;
      }
      M.hide = 0;
      A.play("idle");
      yield 0.5;
    }
    function* paw(tl, mult) {
      A.stop(1), A.tele(tl), A.sound("snort", 0.6);
      yield A.once("sweepW") * 0 + tl;
      A.once("sweep");
      yield 0.08;
      A.sound("swing", 0.9);
      A.melee(150, 60, mult, { knock: 1.4, back: -10 }) && A.sound("heavyHit", 0.7);
    }
    // ── 후려치기 ──
    function* sweep() {
      M.used.push("sweep");
      A.face(), A.stop(1);
      A.tele(0.42);
      A.sound("snort", 0.6);
      yield A.once("sweepW") * 0 + 0.42;
      A.once("sweep");
      yield 0.08;
      A.sound("swing", 0.9);
      A.melee(150, 60, 2.3, { knock: 1.4, back: -10 }) && A.sound("heavyHit", 0.7);
      // 반대 앞발로 한 번 더: 한 걸음 디디며 (2단계는 늘, 1단계는 가끔)
      if ((P() >= 1 || Math.random() < 0.5) && Math.abs(A.dx) < 230) {
        yield 0.2;
        A.face(), A.tele(0.3), A.once("sweepW");
        for (let t = 0; t < 0.3; t += DT) (A.walk(e.facing, 160, { climb: !1 }), yield 0);
        A.stop(1), A.once("sweep");
        yield 0.08;
        A.sound("swing", 0.9);
        A.melee(150, 60, 2.0, { knock: 1.4, back: -10 }) && A.sound("heavyHit", 0.7);
      }
      yield 0.5;
      A.play("idle");
      yield 0.4;
    }
    // ── 덮치기 ──
    function* leap() {
      M.used.push("leap");
      A.face(), A.stop(1);
      const [L0, L1] = lim(), tx = Math.max(L0, Math.min(L1, A.p.cx)), x0 = e.cx;
      A.tele(0.7);
      A.sound("growl", 0.7);
      warn(tx, 120, 0, 1.5);
      const shd = host.add.ellipse(tx, gy() - 1, 20, 5, 0x000000, 0.35).setDepth(10);
      e.fz.temp.push(shd);
      yield A.once("leapW") * 0 + 0.7;
      A.play("leap");
      A.sound("dash", 0.8);
      const T0 = 0.75, y0 = e.body.y;
      for (let t = 0; t < T0; t += DT) {
        const u = t / T0;
        e.body.x = x0 + (tx - x0) * u, e.body.y = y0 - Math.sin(u * Math.PI) * 140, e.body.vy = 0, e.body.vx = 0;
        shd.active && shd.setSize(20 + 50 * u, 5 + 3 * u);
        yield 0;
      }
      e.body.x = tx, e.body.y = y0;
      shd.destroy();
      A.once("land");
      A.shake(6), A.sound("thud", 1);
      A.burst("dust", 0, -2, 12, 0xc8d0d4);
      e.playerInRect(tx - 60, y0 - 50, 120, 50) && (e.hit(1.5, !0, void 0, void 0, 1.5), A.sound("heavyHit", 0.9));
      yield 0.8;
      A.play("idle");
      yield 0.4;
    }
    // ── 울음: 안개가 짙어지고 울음 결이 땅을 타고 ──
    function* howl() {
      M.used.push("howl");
      A.stop(1);
      A.tele(0.9);
      yield A.once("howlW") * 0 + 0.9;
      A.play("howl");
      A.sound("bossRoar", 0.8), A.shake(4);
      const s = S();
      s?.mist && (s.mist.clear = Math.min(s.mist.clear, 0.5));
      const ring = () => { for (const d of [-1, 1]) A.shoot({ sprite: "p_arrow", speed: 0, gravity: 0, life: 1.6, radius: 7 }, e.cx + d * 50, gy() - 8, d > 0 ? 0 : Math.PI, 0.8, { opts: { vx: d * 300, vy: 0, scale: 1.8, tint: 0xe4ecf0 } }); };
      ring();
      if (P() >= 1) (yield 0.6), ring();
      yield 0.6;
      // 2단계: 울음 결이 땅을 타는 동안 안개 속에서 물러 옴
      if (P() >= 1) { yield* bite(); return; }
      yield 0.4;
      A.play("idle");
      yield 0.5;
    }
    cool(e, "bite", 1, 2), cool(e, "sweep", 0.5, 1), cool(e, "leap", 3, 4), cool(e, "howl", 6, 8);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      if (!A.ground) { yield 0; continue; }
      e.aggro = !0;
      const d = Math.abs(A.dx);
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "sweep") && d < 120 && opt.push(["sweep", 3]);
        ready(e, "bite") && opt.push(["bite", d > 150 ? 2.4 : 1.2]);
        ready(e, "leap") && d > 60 && opt.push(["leap", 1.6]);
        ready(e, "howl") && opt.push(["howl", 1]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.8 : 1;
      if (pick === "sweep") (yield* sweep(), cool(e, "sweep", 2.2 * k, 3 * k));
      else if (pick === "bite") (yield* bite(), cool(e, "bite", 4.5 * k, 6 * k));
      else if (pick === "leap") (yield* leap(), cool(e, "leap", 5 * k, 7 * k));
      else if (pick === "howl") (yield* howl(), cool(e, "howl", 14 * k, 18 * k));
      else {
        if (d > 100) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.4 : 0.6;
    }
  },
});
