// 마이어루트 몬스터 12종 행동 (그림은 px_mr.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_mr.js";
import { DT, POIS, STUN, CHILL, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const GLC = 0x9af0c0, BLC = 0x80d8ff, MOSSC = 0x4a7a4a, INKC = 0x202028;
const under = (e) => e.host.time.now < (e.fz?.mem.underT ?? 0);
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 붙잡아 조이기: 맞으면 dur 동안 내 몸을 붙들고 tick마다 조금씩 (구르면 빠져나감)
function* hold(K, o = {}) {
  const { e, A } = K;
  used(e, "holdHit");
  let z = 0;
  for (let t = 0; t < (o.dur ?? 1) && !A.p.dead; t += DT) {
    if (A.p.iframes > 0 && t > 0.2) break;
    A.play(o.anim ?? "atk");
    A.p.body.x = e.cx + e.facing * (o.dx ?? 20) - A.p.body.w / 2, A.p.body.vx = 0;
    (z -= DT) <= 0 && ((z = o.tick ?? 0.3), e.hit(o.mult ?? 0.2, !1, o.el ?? "phys", o.st, 0), o.heal && (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * o.heal)));
    yield 0;
  }
  A.p.body.vx = e.facing * (o.throw ?? 200), A.p.body.vy = -180;
  yield 0.4;
}

// ════ 뿌리 나무늘보 ════ 느림보 근접 — 휘두르기가 길다
//   ★갈고리 발톱 크게 휘두르기: 0.6 → 넓게 (출혈) · 매달려 내려찍기: 뿌리에 매달렸다 떨어지며 0.6 · 느린 두 번 할퀴기 0.5/0.4 · ★잠들기: 1.2초 꾸벅 — 맞으면 깨어나 바로 휘두르기
//   반응: 3타 연속이면 크게 휘두르기 · 30%: 휘두르기 왕복 둘
register("mr_sloth", {
  ...X.pxSloth, speed: 18, sight: 200, atkMul: 1.3, heavy: 0.8,
  *brain(e, A) {
    const swipe = (K, o = {}) => K.strike({ tele: 0.6, fw: 50, fh: 34, back: -10, mult: 1.2, st: BLEED(0.08, 2), knock: 1.6, fx: "heavy", tint: 0xc0a080, recT: 0.9, ...o });
    yield* duel(e, A, {
      keep: [0, 44], seen: "wind", idle: { speed: 6, range: 20 },
      moves: {
        swipe: { w: (c) => (c.d < 60 && c.ay < 30 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => swipe(K) },
        drop: { w: (c) => (c.d > 40 && c.d < 140 ? 1.2 : 0), cd: [4.5, 6], run: (K) => K.pounce({ tele: 0.6, vy: 360, r: 34, mult: 1.1, recT: 0.9 }) },
        claws: { w: (c) => (c.d < 50 && c.ay < 30 ? 1.6 : 0), cd: [2.4, 3.2], *run(K) { yield* K.strike({ tele: 0.5, fw: 40, fh: 30, mult: 0.6, knock: 0.2, recT: 0.1 }); yield* K.strike({ tele: 0.4, fw: 40, fh: 30, mult: 0.7, st: BLEED(0.05, 2), knock: 1.2, fx: "slash", tint: 0xc0a080, recT: 0.8 }); } },
        nap: {
          w: (c) => (c.d > 70 ? 0.8 : 0), cd: [8, 10], kind: "ranged",
          *run(K) {
            K.A.stop(1), K.A.play("idle");
            const n0 = e._hitLog?.length ?? 0;
            for (let t = 0; t < 1.2 && (e._hitLog?.length ?? 0) === n0; t += DT) (Math.random() < 0.05 && e.host.fx.burst("glow", e.cx, e.body.y - 40, 1, BLC), yield 0);
            (e._hitLog?.length ?? 0) > n0 ? yield* swipe(K, { tele: 0.4 }) : (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.06));
          },
        },
        big: { w: () => 0, cd: [3, 4], run: (K) => swipe(K) },
      },
      react: { spam: "big" }, reactCd: [3.5, 4.5],
      *low(K) { yield* swipe(K, { recT: 0.12 }); e.facing = dirTo(K.A); yield* swipe(K, { tele: 0.5 }); },
    });
  },
});

// ════ 꼽등이 ════ 뛰는 것 — 어디로 뛸지 모른다
//   ★크게 뛰어 몸통 덮치기: 높이 뛰었다 0.45 (가끔 머리 너머로) · 뒷다리 차기 0.36/0.12 · ★미친 듯 뛰기: 좌우로 셋 뛰다 마지막에 덮침 · 더듬이 채찍 0.36
//   30%: 덮치기 셋
register("mr_cricket", {
  ...X.pxCricket, speed: 60, sight: 240, atkMul: 0.8,
  *brain(e, A) {
    const leap = (K, o = {}) => K.pounce({ tele: 0.45, vy: 380, r: 24, mult: 0.9, over: Math.random() < 0.3 ? 70 : 0, recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [60, 110], seen: "wind", idle: { speed: 20 },
      moves: {
        leap: { w: (c) => (c.d < 180 ? 2.4 : 0), cd: [2.2, 3], run: (K) => leap(K) },
        kick: { w: (c) => (c.d < 40 && c.ay < 24 ? 1.8 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.36, fw: 34, fh: 20, back: -30, mult: 0.7, knock: 1.8, recT: 0.5 }) },
        frenzy: {
          w: (c) => (c.d < 160 ? 1.2 : 0), cd: [4.5, 6],
          *run(K) {
            for (let k = 0; k < 3; k++) {
              K.A.play("move"), K.A.sound("dash", 0.25);
              e.body.vx = (Math.random() < 0.5 ? -1 : 1) * 160, e.body.vy = -260;
              yield 0.1;
              for (let t = 0; t < 0.8 && !K.A.ground; t += DT) yield 0;
            }
            yield* leap(K, { tele: 0.36 });
          },
        },
        whip: { w: (c) => (c.d < 70 && c.ay < 24 ? 1.2 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.36, fw: 60, fh: 12, y: -14, mult: 0.4, knock: 0.6, tint: 0xc0b080, recT: 0.4 }) },
      },
      *low(K) { for (let k = 0; k < 3; k++) yield* leap(K, { tele: k ? 0.36 : 0.45, recT: k < 2 ? 0.1 : 0.6 }); },
    });
  },
});

// ════ 덩굴뱀 ════ 매복 — 감긴 몸이 풀린다
//   ★번개처럼 머리 뻗기: 감았다(0.45) 길게 물기 (독) → 다시 감음 · 덩굴 매달려 내려오며 물기 0.5 · 꼬리 휘감기 0.5 (묶음) · ★허물 벗기: 맞으면 허물을 남기고 옆으로 (0.5초 0.3배)
//   반응: 3타 연속이면 허물 벗기 · 30%: 머리 뻗기 셋
register("mr_vinesnake", {
  ...X.pxVineSnake, speed: 40, sight: 230, atkMul: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.shedT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const strike = (K, o = {}) => K.strike({ tele: 0.45, fw: 80, fh: 16, y: -4, mult: 0.9, st: POIS(0.12, 3), knock: 0.8, fx: "slash", tint: GLC, win: 0.14, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [60, 80], seen: "wind", idle: { speed: 10 },
      air: !0, moves: {
        strike: { w: (c) => (c.d < 86 && c.ay < 24 ? 2.4 : 0), cd: [2, 2.8], run: (K) => strike(K) },
        drop: { w: (c) => (c.d < 120 ? 1.2 : 0), cd: [4.5, 6], run: (K) => K.pounce({ tele: 0.5, vy: 320, r: 24, mult: 0.8, st: POIS(0.08, 2), recT: 0.6 }) },
        coil: { w: (c) => (c.d < 50 && c.ay < 24 ? 1.2 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.5, fw: 36, fh: 20, back: -20, mult: 0.4, st: STUN(0.8), knock: 0, recT: 0.6 }) },
        shed: { w: () => 0, cd: [4, 5], *run(K) { M.shedT = e.host.time.now + 500; e.host.fx.burst("chunk", e.cx, e.cy, 8, 0x6a8a50), K.A.sound("swing", 0.4); e.body.vx = (Math.random() < 0.5 ? -1 : 1) * 260; yield 0.5; } },
      },
      react: { spam: "shed" }, reactCd: [3, 4],
      *low(K) { for (let k = 0; k < 3; k++) yield* strike(K, { tele: k ? 0.36 : 0.45, recT: k < 2 ? 0.1 : 0.6 }); },
    });
  },
});

// ════ [정예] 실빛 거대 유충 ════ 비행(천장) — 빛 실 사이로
//   ★빛 실 늘어뜨리기: 내 둘레 셋에 실이 내려옴(0.6) → 닿으면 묶여 끌려 올라감 · 빛 방울 떨구기 셋 (독) 0.5 · 덩굴뱀 부르기 0.9 끊김 · ★실 감아올리기: 실에 걸리면 위로 끌어 물기
//   ★몸 부풀려 빛 터뜨리기: 0.6 → 아래쪽 넓게 눈부심 · 천장 기어 옮겨가기 0.4
//   반응 2: 붙으면 빛 터뜨리기 · 시전엔 방울 · 자세(50%): ★실이 다섯 가닥, 방울이 바닥에 독 웅덩이 · 30%: 실 둘 + 방울 → 2초 내려앉음
register("mr_glowworm", {
  ...X.pxGlowworm, speed: 40, sight: 300, atkMul: 1.5, altCap: 160,
  *brain(e, A) {
    const M = e.fz.mem;
    const threads = function* (K, tl = 0.6) {
      const p = K.A.p.cx, n = M.lit ? 5 : 3, xs = Array.from({ length: n }, (_, k) => p + (k - (n - 1) / 2) * 50);
      for (const x of xs) K.A.tele(tl, { bar: [x, 14] });
      for (let t = 0; t < tl; t += DT) { K.A.play("reel"); for (const x of xs) Math.random() < 0.2 && e.host.fx.burst("glow", x, e.body.y + Math.random() * (groundY(e, x) - e.body.y), 1, GLC); yield 0; }
      K.A.sound("swing", 0.5);
      let caught = !1;
      for (let t = 0; t < 0.12; t += DT) { for (const x of xs) !caught && e.playerInRect(x - 8, e.body.y, 16, groundY(e, x) - e.body.y) && ((caught = !0), e.hit(0.4, !1, "phys", STUN(0.6), 0)); yield 0; }
      if (caught) { used(e, "reelHit"); for (let t = 0; t < 0.5 && !K.A.p.dead; t += DT) (K.A.p.body.vy = -220, (K.A.p.body.vx = (e.cx - K.A.p.cx) * 2), yield 0); yield* K.strike({ tele: 0.32, fw: 30, fh: 40, y: -30, mult: 0.8, knock: 1, recT: 0.5 }); }
      else yield 0.5;
    };
    const drops = (K, o = {}) => K.toss({ tele: 0.5, sprite: "sl_glob", n: 3, gap: 0.14, spread: 90, g: 500, mult: 0.5, el: "poison", st: POIS(0.1, 2.5), tint: GLC, chunk: GLC, foes: !1, onLand: (x) => M.lit && K.A.zone(x, groundY(e, x), 36, 2.4, 0.05, { el: "poison", st: POIS(0.08, 2), kind: "slime" }), recT: 0.6, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [0, 80], alt: 120, seen: "reel", seenSound: "bossRoar", idle: { rx: 40, ry: 6, speed: 20 },
      moves: {
        threads: { w: (c) => (c.d < 200 ? 2 : 0), cd: [4, 5], kind: "ranged", run: (K) => threads(K) },
        drops: { w: (c) => (c.d < 240 ? 1.8 : 0), cd: [2.8, 3.6], kind: "ranged", run: (K) => drops(K) },
        call: { w: () => (allies(e, 240).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "reel", col: GLC }))) return; yield* K.summon({ id: "mr_vinesnake", n: 2, max: 3, dx: 50, anim: "reel", col: GLC, tele: 0 }); } },
        flash: { w: (c) => (c.d < 70 ? 1 : 0), cd: [5, 6.5], *run(K) { K.A.stop(1), K.A.tele(0.6), K.A.play("wind"); yield 0.6; K.A.once("atk"), K.A.sound("explosion", 0.5), e.host.fx.anim("ring", e.cx, e.cy + 60, { scale: 3, tint: GLC }); yield* window(e, () => [e.cx - 70, e.cy, 140, 160], () => (e.hit(0.4, !1, "arcane", void 0, 0.4), K.A.blind(1.5))); yield 0.6; } },
        crawl: { w: () => 0.6, cd: [5, 7], kind: "ranged", *run(K) { const tx = K.A.p.cx + (Math.random() < 0.5 ? -1 : 1) * 100; for (let t = 0; t < 0.6; t += DT) (K.A.flyTo(tx, e.body.y, e.speed * 3), yield 0); } },
      },
      react: { close: "flash", cast: "drops" }, closeD: 50, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.lit = 1; K.A.play("reel"), K.A.sound("magic", 0.8); glowOn(e, GLC, 99); yield 0.8; } },
      *low(K) {
        yield* threads(K, 0.55);
        yield* threads(K, 0.5);
        yield* drops(K);
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = Math.min(150, e.body.vy + 15)), yield 0);
      },
    });
  },
});

// ════ 잠자리 유충 ════ 매복 사거리 — 아래턱이 접히면
//   ★아래턱 쭉 뻗기: 진흙에서 0.45 → 아주 길게 (끌어당김) · 진흙 숨기: 0.3배로 기다림 → 가까우면 바로 턱 · 물기 0.36 · 진흙 물 뿜기(분사로 뒤로 물러남) 0.4
//   30%: 턱 뻗기 둘
register("mr_nymph", {
  ...X.pxNymph, speed: 44, sight: 240, atkMul: 1,
  damage(e, dmg) {
    return under(e) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const jaw = (K, o = {}) => K.strike({ tele: 0.45, fw: 100, fh: 16, y: -2, mult: 0.9, knock: 0, tint: 0xc0a060, win: 0.14, recT: 0.6, onHit: () => (K.A.p.body.vx = -e.facing * 360), ...o });
    yield* duel(e, A, {
      keep: [70, 100], seen: "wind", idle: { speed: 12 },
      moves: {
        jaw: { w: (c) => (c.d < 106 && c.ay < 24 ? 2.4 : 0), cd: [2.2, 3], run: (K) => jaw(K) },
        lurk: {
          w: (c) => (c.d > 100 ? 1 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            M.underT = e.host.time.now + 2500;
            K.A.stop(1), K.A.play("hurt"), K.A.sound("splat", 0.4);
            for (let t = 0; t < 2.2 && Math.abs(K.A.dx) > 90; t += DT) (Math.random() < 0.05 && e.host.fx.burst("dust", e.cx, e.body.y - 2, 1, 0x5a4a34), yield 0);
            M.underT = 0;
            Math.abs(K.A.dx) <= 106 && (yield* jaw(K));
          },
        },
        bite: { w: (c) => (c.d < 40 && c.ay < 24 ? 1.8 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.36, fw: 28, fh: 18, mult: 0.7, knock: 1, recT: 0.5 }) },
        jet: { w: (c) => (c.d < 60 ? 1.2 : 0), cd: [3.5, 4.5], *run(K) { K.A.tele(0.4), K.A.play("wind"); yield 0.4; K.A.sound("splat", 0.5); e.host.fx.burst("glow", e.cx - dirTo(K.A) * 10, e.body.y - 6, 8, 0x80a0a0); for (let t = 0; t < 0.4; t += DT) (e.body.vx = -dirTo(K.A) * 260, yield 0); K.A.stop(1); } },
      },
      *low(K) { yield* jaw(K, { recT: 0.1 }); yield* jaw(K, { tele: 0.36 }); },
    });
  },
});

// ════ 큰수달 ════ 무리 돌격 — 미끄러져 온다
//   ★배로 미끄러지기: 0.4 → 낮게 쭉 (발을 걸어 넘어뜨림) · 사나운 물기 둘 0.36 · ★물장구: 0.4 → 앞쪽 물 (밀려남) · 돌 던지기 0.4 (수달은 돌을 쓴다)
//   반응: 3타 연속이면 미끄러져 빠지기 · 30%: 물기 넷
register("mr_otter", {
  ...X.pxOtter, speed: 90, sight: 260, atkMul: 0.9,
  *brain(e, A) {
    const slide = (K, o = {}) => K.rush({ tele: 0.4, v: 320, dur: 0.6, mult: 0.6, st: STUN(0.4), knock: 0.6, fw: 24, fh: 12, stun: !1, recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [50, 90], seen: "wind", idle: { speed: 24 },
      moves: {
        slide: { w: (c) => (c.d > 40 && c.d < 200 && c.ay < 20 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => slide(K) },
        bites: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], *run(K) { yield* K.strike({ tele: 0.36, dash: 80, fw: 26, fh: 18, mult: 0.5, knock: 0.1, recT: 0.06 }); yield* K.strike({ tele: 0.32, dash: 80, fw: 26, fh: 18, mult: 0.6, knock: 1, fx: "slash", tint: 0xd0c0a0, recT: 0.5 }); } },
        splash: { w: (c) => (c.d < 90 ? 1.2 : 0), cd: [3.5, 4.5], *run(K) { K.A.face(), K.A.tele(0.4), K.A.play("wind"); yield 0.4; K.A.sound("splat", 0.6); for (let t = 0; t < 0.4; t += DT) (Math.sign(K.A.p.cx - e.cx) === e.facing && Math.abs(K.A.p.cx - e.cx) < 110 && !(K.A.p.iframes > 0) && (K.A.p.body.vx += e.facing * 900 * DT), Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + e.facing * (10 + Math.random() * 100), e.body.y - Math.random() * 30, 1, BLC), yield 0); yield 0.4; } },
        stone: { w: (c) => (c.d > 70 && c.d < 220 ? 1.2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.toss({ tele: 0.4, sprite: "p_rock", mult: 0.5, scale: 0.8, foes: !1, recT: 0.5 }) },
      },
      react: { spam: "hopBack" }, reactCd: [3, 4],
      *low(K) { for (let k = 0; k < 4; k++) yield* K.strike({ tele: k ? 0.3 : 0.36, dash: 60, fw: 26, fh: 18, mult: 0.4, knock: k === 3 ? 1.2 : 0.05, recT: k === 3 ? 0.6 : 0.05 }); },
    });
  },
});

// ════ 물장군 ════ 붙잡기 근접 — 낫 다리를 보라
//   ★낫 앞다리 움켜쥐기: 0.5 → 붙잡혀 주둥이로 빨기 (독, 구르면 빠져나감) · 낫 휘두르기 0.4/0.12 · 물 위 뛰어오르기 덮치기 0.45 · ★죽은 척: 1초 꼼짝 — 다가오면 움켜쥐기
//   30%: 움켜쥐기 둘
register("mr_waterbug", {
  ...X.pxWaterbug, speed: 54, sight: 240, atkMul: 1,
  *brain(e, A) {
    const grab = function* (K, tl = 0.5) {
      const hit = yield* K.strike({ tele: tl, dash: 80, fw: 34, fh: 24, mult: 0.4, knock: 0, recT: 0.05 });
      if (!hit) return void (yield 0.6);
      yield* hold(K, { anim: "stab", dur: 1, mult: 0.18, el: "poison", st: POIS(0.06, 2), heal: 0.02 });
    };
    yield* duel(e, A, {
      keep: [30, 60], seen: "wind", idle: { speed: 16 },
      moves: {
        grab: { w: (c) => (c.d < 50 && c.ay < 24 ? 2 : 0), cd: [3.5, 4.5], run: (K) => grab(K) },
        scythe: { w: (c) => (c.d < 50 && c.ay < 30 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.4, fw: 38, fh: 26, mult: 0.8, st: BLEED(0.04, 1.5), knock: 1, fx: "slash", tint: 0xa09070, recT: 0.6 }) },
        leap: { w: (c) => (c.d > 50 && c.d < 160 ? 1.4 : 0), cd: [3, 4], run: (K) => K.pounce({ tele: 0.45, vy: 280, r: 24, mult: 0.9, recT: 0.6 }) },
        playdead: {
          w: (c) => (c.d > 60 && c.d < 160 ? 0.8 : 0), cd: [7, 9],
          *run(K) {
            K.A.stop(1), K.A.play("hurt");
            for (let t = 0; t < 1.5 && Math.abs(K.A.dx) > 46; t += DT) yield 0;
            Math.abs(K.A.dx) <= 46 && (yield* grab(K, 0.36));
          },
        },
      },
      *low(K) { yield* grab(K, 0.45); yield* grab(K, 0.4); },
    });
  },
});

// ════ [정예] 아나콘다 ════ 붙잡기 거구 — 감기면 구르라
//   머리 들어 크게 물기 0.55/0.15/0.9 (출혈) · ★휘감아 조이기: 0.6 → 감겨 여러 번 조임 (구르면 빠져나감) · 꼬리 쓸기 0.5 · 물장군 부르기 0.9 끊김
//   ★몸 미끄러져 둘러싸기: 내 뒤로 돌아가 0.5 → 앞뒤 협공 물기 · 독 없는 대신 묵직한 몸통 박치기 0.55
//   반응 2: 등 뒤엔 꼬리 · 3타 연속이면 조이기 · 자세(50%): ★허물을 벗어 빨라지고 조이기가 길어짐 · 30%: 물기 둘 + 조이기 → 2초 숨참
register("mr_anaconda", {
  ...X.pxAnaconda, speed: 46, sight: 300, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const bite = (K, o = {}) => K.strike({ tele: 0.55, dash: 120, fw: 46, fh: 30, mult: 1.4, st: BLEED(0.08, 2.5), knock: 1.4, fx: "heavy", tint: MOSSC, win: 0.15, recT: 0.9, ...o });
    const squeeze = function* (K, tl = 0.6) {
      const hit = yield* K.strike({ wind: "coil", atk: "coil", tele: tl, fw: 44, fh: 36, mult: 0.4, knock: 0, recT: 0.05 });
      if (!hit) return void (yield 0.8);
      yield* hold(K, { anim: "coil", dur: M.shed ? 1.6 : 1.1, tick: 0.35, mult: 0.35, dx: 10, throw: 300 });
    };
    yield* duel(e, A, {
      keep: [30, 80], seen: "coil", seenSound: "bossRoar", idle: { speed: 14, range: 50 },
      moves: {
        bite: { w: (c) => (c.d < 70 && c.ay < 34 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => bite(K) },
        squeeze: { w: (c) => (c.d < 56 && c.ay < 34 ? 1.6 : 0), cd: [4.5, 6], run: (K) => squeeze(K) },
        tail: { w: (c) => (c.d < 80 ? 1.2 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.5, fw: 70, fh: 22, back: -50, mult: 1, knock: 1.8, recT: 0.7 }) },
        call: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "coil", col: MOSSC }))) return; yield* K.summon({ id: "mr_waterbug", n: 2, max: 3, dx: 50, anim: "coil", col: MOSSC, tele: 0 }); } },
        circle: {
          w: (c) => (c.d < 140 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            const tx = K.A.p.cx + dirTo(K.A) * 60;
            K.A.play("move"), K.A.sound("swing", 0.3);
            for (let t = 0; t < 0.6 && Math.abs(e.cx - tx) > 8; t += DT) (K.A.walk(Math.sign(tx - e.cx), e.speed * 3), yield 0);
            yield* bite(K, { tele: 0.5 });
          },
        },
        body: { w: (c) => (c.d > 40 && c.d < 160 && c.ay < 30 ? 1 : 0), cd: [4, 5], run: (K) => K.rush({ tele: 0.55, v: 260, dur: 0.7, mult: 1.2, knock: 1.8, fw: 36, fh: 30, stun: !1, recT: 0.8 }) },
        back: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.45, fw: 60, fh: 22, back: -60, mult: 0.9, knock: 1.8, recT: 0.6 }) },
      },
      react: { behind: "back", spam: "squeeze" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.shed = 1, (e.speed *= 1.3); K.A.play("coil"), K.A.sound("swing", 0.8); e.host.fx.burst("chunk", e.cx, e.cy, 14, 0x8a9a60); yield 0.9; } },
      *low(K) { yield* bite(K, { recT: 0.1 }); yield* bite(K, { tele: 0.45, recT: 0.1 }); yield* squeeze(K, 0.5); yield 2; },
    });
  },
});

// ════ 장님 물고기 떼 ════ 무리(비행) — 소리를 내지 마라
//   ★소리 따라 몰려오기: 내가 휘두르거나 구르면 그쪽으로 빠르게 (0.4) → 휘돌며 뜯기 · 휘돌기 스치기 0.36/0.5 · ★흩어졌다 모이기: 맞으면 흩어졌다 0.5 뒤 양쪽에서 · 뜯어먹기(붙어서 조금씩) 1초
//   30%: 둘레를 휘도는 소용돌이 1.2초
register("mr_cavefish", {
  ...X.pxCavefish, speed: 80, sight: 260, atkMul: 0.6, altCap: 90,
  *brain(e, A) {
    const nibble = function* (K, tl = 0.4) {
      K.A.face(), K.A.tele(tl), K.A.play("wind");
      for (let t = 0; t < tl; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, yield 0);
      for (let t = 0, z = 0; t < 1; t += DT) {
        K.A.play("atk"), K.A.flyTo(K.A.p.cx, K.A.p.body.y - 18, e.speed * 1.5);
        (z -= DT) <= 0 && e.playerInRect(e.cx - 16, e.body.y - 24, 32, 28) && !(K.A.p.iframes > 0) && (e.hit(0.18, !1, "phys", void 0, 0), (z = 0.22));
        if (K.A.p.iframes > 0 && t > 0.2) break;
        yield 0;
      }
      K.A.play("rec"), (e.body.vx = -dirTo(K.A) * 120), (e.body.vy = -80);
      yield 0.5;
    };
    yield* duel(e, A, {
      fly: !0, keep: [70, 110], alt: 20, seen: "wind", idle: { rx: 40, ry: 14, speed: 40 },
      moves: {
        nibble: { w: (c) => (c.d < 160 ? 2 : 0), cd: [2.8, 3.6], run: (K) => nibble(K) },
        hunt: { w: (c) => (c.pAtk || c.pDash ? 2.4 : 0), cd: [3.5, 4.5], run: (K) => nibble(K, 0.36) },
        swirl: { w: (c) => (c.d < 200 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.strafe({ tele: 0.36, v: 300, mult: 0.45 }) },
        scatter: {
          w: () => 0, cd: [4, 5],
          *run(K) {
            K.A.sound("splat", 0.3), e.host.fx.burst("glow", e.cx, e.cy, 10, BLC);
            const s = Math.random() < 0.5 ? -1 : 1;
            for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(K.A.p.cx + s * 110, K.A.p.body.y - 30, e.speed * 2), yield 0);
            yield* K.strafe({ tele: 0.4, v: 300, mult: 0.45 });
          },
        },
      },
      react: { spam: "scatter" }, reactCd: [3, 4],
      *low(K) {
        K.A.tele(0.5), K.A.play("wind");
        yield 0.5;
        for (let t = 0, z = 0; t < 1.2; t += DT) {
          const a = t * 8, p = K.A.p;
          e.body.vx = (p.cx + Math.cos(a) * 40 - e.cx) * 8, e.body.vy = (p.body.y - 20 + Math.sin(a) * 26 - e.body.y) * 8;
          (z -= DT) <= 0 && e.playerInRect(e.cx - 14, e.body.y - 20, 28, 24) && !(p.iframes > 0) && (e.hit(0.15, !1, "phys", void 0, 0), (z = 0.25));
          if (p.iframes > 0 && t > 0.2) break;
          yield 0;
        }
        yield 0.5;
      },
    });
  },
});

// ════ 갑주어 ════ 비행(헤엄) 돌격 — 앞은 단단하다
//   ★뼈 판 머리 들이받기: 0.45 → 일직선 (앞에서 치면 0.4배 — 옆이나 뒤를 노려라) · 칼날 턱판 물어 끊기 0.45/0.12 (출혈) · 꼬리 치기 0.4 · 아래로 덮치기 0.45
//   반응: 등 뒤엔 꼬리 · 30%: 들이받기 왕복 둘
register("mr_placoderm", {
  ...X.pxPlacoderm, speed: 90, sight: 260, atkMul: 1, altCap: 90,
  damage(e, dmg, C) {
    const p = e.host.player;
    return p && Math.sign(p.cx - e.cx) === e.facing ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const ram = (K, o = {}) => K.strafe({ tele: 0.45, v: 360, mult: 0.9, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [80, 120], alt: 20, seen: "wind", idle: { rx: 60, ry: 10, speed: 40 },
      moves: {
        ram: { w: (c) => (c.d < 220 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => ram(K) },
        shear: { w: (c) => (c.d < 50 && c.ay < 40 ? 2 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.45, fw: 32, fh: 26, mult: 1, st: BLEED(0.06, 2), knock: 1, fx: "heavy", tint: 0xa0a0a0, recT: 0.6 }) },
        tail: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 34, fh: 26, back: -34, mult: 0.7, knock: 1.6, recT: 0.5 }) },
        dive: { w: (c) => (c.d < 180 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.plunge({ tele: 0.45, v: 380, mult: 0.9, stuckT: 0.8 }) },
      },
      react: { behind: "tail" },
      *low(K) { yield* ram(K); yield* ram(K, { tele: 0.36 }); },
    });
  },
});

// ════ 놋쇠 잠수 인형 ════ 버티기 — 밸브가 열리면
//   ★팔 끝 드릴 밀고 들어오기: 0.55 → 1초 여러 번 (앞으로 밀며) · ★공기통 밸브: 0.5 → 거품 뿜기 (밀려남) · 무거운 장화 짓밟기 0.5/0.1 · 닻 사슬 던지기(끌어옴) 0.55
//   반응: 3타 연속이면 밸브 · 30%: 과열 — 드릴 두 번 + 증기 터짐
register("mr_diver", {
  ...X.pxDiver, speed: 28, sight: 240, atkMul: 1.1, heavy: 0.9,
  *brain(e, A) {
    const drill = function* (K, tl = 0.55) {
      K.A.face(), K.A.stop(1), K.A.tele(tl);
      yield K.A.once("wind");
      K.A.play("atk"), K.A.sound("block", 0.5);
      let z = 0;
      for (let t = 0; t < 1; t += DT) {
        e.body.vx = e.facing * 60;
        (z -= DT) <= 0 && e.playerInRect(e.facing > 0 ? e.cx : e.cx - 34, e.body.y - 30, 34, 24) && !(K.A.p.iframes > 0) && (e.hit(0.25, !1, "phys", void 0, 0.3), (z = 0.2));
        Math.random() < 0.3 && e.host.fx.burst("spark", e.cx + e.facing * 30, e.body.y - 20, 1, 0xffe0a0);
        yield 0;
      }
      K.A.stop(1), K.A.play("rec");
      yield 0.7;
    };
    const valve = function* (K) {
      K.A.face(), K.A.tele(0.5), K.A.play("wind");
      yield 0.5;
      K.A.sound("splat", 0.6);
      for (let t = 0; t < 0.6; t += DT) (Math.sign(K.A.p.cx - e.cx) === e.facing && Math.abs(K.A.p.cx - e.cx) < 130 && !(K.A.p.iframes > 0) && (K.A.p.body.vx += e.facing * 1000 * DT), Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + e.facing * (10 + Math.random() * 120), e.body.y - 20 - Math.random() * 20, 1, 0xd0f0ff), yield 0);
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [20, 50], seen: "wind", idle: { speed: 8 },
      moves: {
        drill: { w: (c) => (c.d < 50 && c.ay < 30 ? 2.2 : 0), cd: [3, 4], run: (K) => drill(K) },
        valve: { w: (c) => (c.d < 100 ? 1 : 0), cd: [4, 5], run: valve },
        stomp: { w: (c) => (c.d < 60 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.area({ tele: 0.5, r: 36, fwd: 14, h: 24, mult: 1, knock: 1, tint: 0xc0a060, recT: 0.7 }) },
        anchor: {
          w: (c) => (c.d > 70 && c.d < 200 && c.ay < 30 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.55, fw: 180, fh: 16, y: -6, mult: 0.4, knock: 0, tint: 0x908070, recT: 0.1 });
            if (hit) for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 30 - K.A.p.cx) * 5, yield 0);
            yield 0.5;
          },
        },
      },
      react: { spam: "valve" }, reactCd: [3.5, 4.5],
      *low(K) { yield* drill(K, 0.5); yield* drill(K, 0.4); yield* K.area({ tele: 0.5, r: 60, h: 60, mult: 0.8, el: "fire", knock: 1.6, tint: 0xf0f0f0, dust: 0xf0f0f0, sound: "explosion", recT: 1.2 }); },
    });
  },
});

// ════ [정예] 동굴 문어 ════ 거구 — 여덟 팔 중 어느 것이 올라가나
//   ★팔 내리치기: 두 팔이 각각 다른 자리(0.55) · 팔로 감아 끌어당기기 0.55 (묶음) · ★먹물: 0.6 → 앞쪽 넓게 시커멓게 (느려짐 · 눈 흐림) · 맞으면 먹물 뿜으며 물러나기
//   팔 휩쓸기(둘레) 0.55/0.1/0.8 · ★색 바꾸기: 1.2초 벽과 같은 색 — 0.4배, 끝에 바로 내리치기
//   반응 2: 등 뒤엔 휩쓸기 · 3타 연속이면 먹물 물러나기 · 자세(50%): ★팔이 넷씩 내리침 · 30%: 감아 끌기 → 내리치기 둘 → 2초 숨참
register("mr_octopus", {
  ...X.pxOctopus, speed: 36, sight: 300, atkMul: 1.6, heavy: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.hideT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    e.sprite?.setAlpha?.(1);
    const arms = function* (K, tl = 0.55) {
      K.A.face(), K.A.stop(1);
      const p = K.A.p.cx, n = M.eight ? 4 : 2, xs = Array.from({ length: n }, (_, k) => p + (k - (n - 1) / 2) * 50 + (Math.random() - 0.5) * 20);
      for (const x of xs) K.A.tele(tl, { bar: [x, 24] });
      yield K.A.once("wind");
      K.A.once("atk"), K.A.sound("thud", 0.8), K.A.shake(2);
      let hit = !1;
      for (let t = 0; t < 0.12; t += DT) { for (const x of xs) !hit && e.playerInRect(x - 14, groundY(e, x) - 50, 28, 50) && ((hit = !0), e.hit(1.1, !1, "phys", void 0, 1)); yield 0; }
      for (const x of xs) e.host.fx.burst("dust", x, groundY(e, x) - 2, 6, 0x806070);
      K.A.play("rec");
      yield 0.7;
    };
    const grab = function* (K, tl = 0.55) {
      const hit = yield* K.strike({ wind: "grab", atk: "grab", tele: tl, fw: 110, fh: 20, y: -4, mult: 0.4, st: STUN(0.8), knock: 0, recT: 0.05 });
      if (!hit) return void (yield 0.7);
      for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 30 - K.A.p.cx) * 6, yield 0);
    };
    const ink = (K, o = {}) => K.area({ wind: "ink", atk: "ink", tele: 0.6, r: 70, fwd: 50, h: 60, mult: 0.3, st: CHILL(0.5, 2), knock: 0.4, tint: INKC, dust: INKC, sound: "splat", shake: 0, recT: 0.6, after: function* (hit) { hit && K.A.blind(1.5); }, ...o });
    yield* duel(e, A, {
      keep: [40, 100], seen: "grab", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        arms: { w: (c) => (c.d < 220 ? 2 : 0), cd: [3, 4], run: (K) => arms(K) },
        grab: { w: (c) => (c.d > 40 && c.d < 120 && c.ay < 30 ? 1.4 : 0), cd: [4.5, 6], *run(K) { yield* grab(K); Math.abs(K.A.dx) < 50 && (yield* K.area({ tele: 0.36, r: 40, fwd: 20, h: 40, mult: 1, knock: 1.4, tint: 0x806070, recT: 0.8 })); } },
        ink: { w: (c) => (c.d < 140 ? 1.2 : 0), cd: [5, 6.5], run: (K) => ink(K) },
        sweep: { w: (c) => (c.d < 80 ? 1.2 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.55, r: 70, h: 30, mult: 1, knock: 1.8, tint: 0x806070, dust: 0x806070, recT: 0.8 }) },
        camo: { w: (c) => (c.d > 60 ? 0.8 : 0), cd: [8, 10], kind: "ranged", *run(K) { M.hideT = e.host.time.now + 1200; K.A.stop(1), K.A.play("idle"), K.A.sound("magic", 0.3); e.sprite?.setAlpha?.(0.4); yield 1.2; e.sprite?.setAlpha?.(1); yield* arms(K, 0.45); } },
        retreat: { w: () => 0, cd: [4, 5], *run(K) { yield* ink(K, { tele: 0.45, recT: 0.1 }); for (let t = 0; t < 0.5; t += DT) (K.A.walk(-dirTo(K.A), e.speed * 3), yield 0); K.A.stop(1); } },
      },
      react: { behind: "sweep", spam: "retreat" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.eight = 1; K.A.play("grab"), K.A.sound("bossRoar", 0.6); e.host.fx.burst("glow", e.cx, e.cy, 14, INKC); yield 0.9; } },
      *low(K) { yield* grab(K, 0.5); yield* arms(K, 0.45); yield* arms(K, 0.4); yield 2; },
    });
  },
});
