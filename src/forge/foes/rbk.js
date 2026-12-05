// 블랙펜 몬스터 12종 행동 (그림은 px_bk.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_bk.js";
import { DT, POIS, STUN, CHILL, BURN, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const WISPC = 0x90ffb0, MOONC = 0xd8e8ff, FIREC = 0xffb050, MUDC = 0x3a3428, BLOODC = 0xc03030;
const under = (e) => e.host.time.now < (e.fz?.mem.underT ?? 0);
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
const mud = (e, A, x, w = 44, dur = 3) => {
  const gy = groundY(e, x);
  A.zone(x, gy, w, dur, 0.03, { el: "earth", st: CHILL(0.4, 1.2), kind: "slime" });
  for (let k = 0; k < 6; k++) e.host.fx.burst("dust", x + (Math.random() - 0.5) * w, gy - 3, 1, MUDC);
};
// 앞쪽을 미는 물결 (숨 · 늪물 · 비명) — 구르면 안전
function* blast(e, A, o = {}) {
  A.face(), A.stop(1), A.tele(o.tele ?? 0.5);
  yield A.once(o.anim ?? "wind");
  A.once(o.anim ?? "atk"), A.sound(o.sound ?? "splat", 0.6);
  let z = 0;
  for (let t = 0; t < (o.dur ?? 0.6); t += DT) {
    const p = A.p, inFront = Math.sign(p.cx - e.cx) === e.facing && Math.abs(p.cx - e.cx) < (o.r ?? 140) && Math.abs(p.cy - e.cy) < (o.h ?? 50);
    inFront && !(p.iframes > 0) && (o.push && (p.body.vx += e.facing * o.push * DT), (z -= DT) <= 0 && ((z = 0.3), e.hit(o.mult ?? 0.3, !1, o.el, o.st, 0)));
    Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + e.facing * (16 + Math.random() * (o.r ?? 140)), e.cy + (Math.random() - 0.5) * 30, 1, o.col ?? MOONC);
    yield 0;
  }
  A.play("rec");
  yield o.recT ?? 0.6;
}

// ════ 교수목 버드나무 ════ 느린 사거리 근접 — 가지가 늘어지면
//   ★늘어진 가지 후려치기: 길게 0.55/0.12/0.8 · ★올가미 낚아채기: 0.55 → 묶고 끌어옴 → 줄기 박치기 · 뿌리 솟기: 내 발밑 0.55 · 잎 흩뿌리기(둘레) 0.45
//   반응: 바짝 붙으면 잎 흩뿌리기 · 30%: 가지 후려치기 왕복 셋
register("bk_willow", {
  ...X.pxWillow, speed: 22, sight: 240, atkMul: 1.1, heavy: 0.8,
  *brain(e, A) {
    const lash = (K, o = {}) => K.strike({ tele: 0.55, fw: 80, fh: 30, mult: 1, knock: 1.4, fx: "slash", tint: 0x5a6a40, recT: 0.8, ...o });
    yield* duel(e, A, {
      keep: [50, 80], seen: "wind", idle: { speed: 8, range: 30 },
      moves: {
        lash: { w: (c) => (c.d < 86 && c.ay < 34 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => lash(K) },
        snare: {
          w: (c) => (c.d > 60 && c.d < 150 && c.ay < 40 ? 1.6 : 0), cd: [4.5, 6],
          *run(K) {
            K.A.face(), K.A.stop(1), K.A.tele(0.55, { bar: [e.cx + e.facing * 90, 150] });
            yield K.A.once("wind");
            K.A.once("atk"), K.A.sound("swing", 0.6);
            const hit = yield* window(e, () => [e.facing > 0 ? e.cx : e.cx - 150, e.body.y - 50, 150, 50], () => e.hit(0.3, !1, "phys", STUN(0.8), 0));
            if (!hit) return void (K.A.play("rec"), yield 0.8);
            for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 26 - K.A.p.cx) * 6, yield 0);
            yield* K.strike({ tele: 0.32, fw: 34, fh: 40, mult: 0.9, knock: 1.6, fx: "heavy", tint: 0x5a6a40, recT: 0.7 });
          },
        },
        roots: { w: (c) => (c.d < 220 ? 1.2 : 0), cd: [4, 5.5], kind: "ranged", run: (K) => K.spike({ tele: 0.55, n: 2, gap: 0.3, h: 40, w: 22, mult: 0.8, col: 0x4a3a28, tellC: MUDC }) },
        leaves: { w: () => 0, cd: [3, 4], run: (K) => K.area({ tele: 0.45, r: 50, h: 60, mult: 0.6, knock: 1.6, tint: 0x6a8a50, dust: 0x6a8a50, recT: 0.6 }) },
      },
      react: { close: "leaves" }, closeD: 30, reactCd: [3, 4],
      *low(K) { for (let k = 0; k < 3; k++) { e.facing = dirTo(K.A); yield* lash(K, { tele: k ? 0.4 : 0.55, back: k === 1 ? -80 : 0, recT: k < 2 ? 0.1 : 0.9 }); } },
    });
  },
});

// ════ 쥐왕 ════ 무리 근접 — 흩어지면 다시 온다
//   ★여러 입 한꺼번에: 세 번 물기 0.4/0.1×3 (독) · ★흩어졌다 모이기: 맞으면 흩어져 물러났다 0.7 뒤 다시 달려듦 · 굴러 오는 덩어리 0.45 · 꼬리 매듭 휘두르기 0.45
//   반응: 3타 연속이면 흩어지기 · 30%: ★쥐 떼 풀기 — 작은 쥐가 둘레로 퍼지듯 물기 다섯
register("bk_ratking", {
  ...X.pxRatKing, speed: 54, sight: 240, atkMul: 0.9,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [0, 30], seen: "wind", idle: { speed: 18 },
      moves: {
        bites: { w: (c) => (c.d < 46 && c.ay < 24 ? 2.4 : 0), cd: [2, 2.8], *run(K) { for (let k = 0; k < 3; k++) yield* K.strike({ tele: k ? 0.32 : 0.4, dash: 50, fw: 30, fh: 20, mult: 0.4, st: k === 2 ? POIS(0.1, 2.5) : void 0, knock: k === 2 ? 1 : 0.1, recT: k === 2 ? 0.6 : 0.06 }); } },
        roll: { w: (c) => (c.d > 40 && c.d < 180 && c.ay < 24 ? 1.4 : 0), cd: [3, 4], run: (K) => K.rush({ tele: 0.45, v: 230, dur: 0.7, mult: 0.8, knock: 1.2, fw: 24, fh: 22, stun: !1, recT: 0.6 }) },
        tail: { w: (c) => (c.d < 60 ? 1.2 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.45, fw: 40, fh: 20, back: -30, mult: 0.7, knock: 1.4, recT: 0.6 }) },
        scatter: {
          w: () => 0, cd: [4, 5],
          *run(K) {
            K.A.sound("splat", 0.4), e.host.fx.burst("dust", e.cx, e.cy, 10, 0x504038);
            for (let t = 0; t < 0.5; t += DT) (K.A.walk(-dirTo(K.A), e.speed * 2.5), yield 0);
            K.A.stop(1), yield 0.2;
            yield* K.rush({ tele: 0.45, v: 260, dur: 0.6, mult: 0.7, knock: 1, fw: 24, fh: 22, stun: !1, recT: 0.6 });
          },
        },
      },
      react: { spam: "scatter" }, reactCd: [3.5, 4.5],
      *low(K) {
        K.A.stop(1), K.A.tele(0.5), K.A.play("wind");
        yield 0.5;
        K.A.sound("splat", 0.7);
        for (let k = 0; k < 5; k++) K.A.shoot({ sprite: "p_rock", speed: 180, gravity: 400, life: 1.1, radius: 5 }, e.cx, e.body.y - 8, -Math.PI / 2 + (k - 2) * 0.55, 0.35, { el: "poison", st: POIS(0.06, 2), opts: { tint: 0x504038, scale: 0.8 } });
        yield 0.7;
      },
    });
  },
});

// ════ 검은 고양이 ════ 빠른 근접 — 쉿 소리 뒤의 덮치기
//   ★쉿: 등을 세워(0.4) → 바로 낮게 덮쳐 할퀴기 (출혈) · 연속 할퀴기 셋 0.32 · 담 넘기: 머리 위로 뛰어 뒤에서 0.45 · ★목숨 아홉: 30%에 한 번 쓰러졌다가 1초 뒤 체력 25% 채우고 일어남
//   반응: 3타 연속이면 뒤로 뛰기
register("bk_cat", {
  ...X.pxCat, speed: 100, sight: 260, atkMul: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.deadT ?? 0) ? dmg * 0.2 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const pounce = (K, o = {}) => K.pounce({ crouch: "hiss", tele: 0.4, vy: 200, r: 22, mult: 0.9, st: BLEED(0.05, 2), recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [50, 90], seen: "hiss", idle: { speed: 24 },
      moves: {
        pounce: { w: (c) => (c.d > 30 && c.d < 160 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => pounce(K) },
        claws: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [2, 2.8], *run(K) { for (let k = 0; k < 3; k++) yield* K.strike({ tele: k ? 0.32 : 0.36, dash: 60, fw: 26, fh: 20, mult: 0.4, st: k === 2 ? BLEED(0.04, 2) : void 0, knock: k === 2 ? 1 : 0.1, fx: "slash", tint: 0xd0d0e0, recT: k === 2 ? 0.5 : 0.06 }); } },
        vault: { w: (c) => (c.d < 120 ? 1.2 : 0), cd: [4, 5], run: (K) => pounce(K, { crouch: "wind", tele: 0.45, over: 60, vy: 340 }) },
      },
      react: { spam: "hopBack" }, reactCd: [3, 4],
      *low(K) {
        M.deadT = e.host.time.now + 1300;
        K.A.play("hurt"), K.A.stop(1), K.A.sound("hurt", 0.4);
        yield 1;
        K.A.play("hiss"), K.A.sound("bossRoar", 0.2), K.A.tele(0.3);
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.25), glowOn(e, 0xa080ff, 2);
        yield 0.3;
      },
    });
  },
});

// ════ [정예] 늪 늑대인간 ════ 돌격 거구 — 울부짖은 뒤가 가장 빠르다
//   발톱 연타 셋 0.45 (출혈) · ★껑충 덮치기 0.55 · ★달 울부짖기: 0.7 → 가까우면 굳음 + 5초 빨라짐 · 할퀴며 돌진 0.5 · 땅 찍고 뛰어오르기(위로 띄움) 0.5 · 몸 뒤로 돌려 할퀴기 0.4
//   반응 2: 등 뒤엔 돌려 할퀴기 · 3타 연속이면 울부짖기 · 자세(50%): ★짐승이 되어 연타가 다섯, 덮친 뒤 바로 연타 · 30%: 덮치기 셋 → 2초 숨참
register("bk_werewolf", {
  ...X.pxWerewolf, speed: 80, sight: 300, atkMul: 1.6, heavy: 0.9,
  *brain(e, A) {
    const M = e.fz.mem;
    const combo = function* (K, o = {}) {
      const n = M.beast ? 5 : 3;
      for (let k = 0; k < n; k++) yield* K.strike({ tele: k ? 0.32 : (o.tele ?? 0.45), dash: 80, fw: 36, fh: 34, mult: 0.55, st: k === n - 1 ? BLEED(0.08, 2.5) : void 0, knock: k === n - 1 ? 1.4 : 0.1, fx: "slash", tint: BLOODC, recT: k === n - 1 ? (o.recT ?? 0.8) : 0.06 });
    };
    const leap = function* (K, o = {}) {
      yield* K.pounce({ air: "leap", tele: 0.55, vy: 340, r: 34, mult: 1.2, recT: M.beast ? 0.08 : 0.8, ...o });
      M.beast && (yield* combo(K, { tele: 0.32 }));
    };
    yield* duel(e, A, {
      keep: [40, 90], seen: "howl", seenSound: "bossRoar", idle: { speed: 20, range: 60 },
      moves: {
        combo: { w: (c) => (c.d < 56 && c.ay < 34 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => combo(K) },
        leap: { w: (c) => (c.d > 50 && c.d < 220 ? 1.8 : 0), cd: [3.5, 4.5], run: (K) => leap(K) },
        howl: { w: (c) => (c.d < 100 ? 0.9 : 0), cd: [8, 10], *run(K) { yield* K.area({ wind: "howl", atk: "howl", tele: 0.7, r: 70, h: 70, mult: 0.3, st: STUN(0.6), knock: 0.4, tint: MOONC, sound: "bossRoar", shake: 2, recT: 0.2 }); e._rallyT = e.host.time.now + 5000; } },
        rake: { w: (c) => (c.d > 50 && c.d < 180 && c.ay < 30 ? 1.2 : 0), cd: [4, 5], run: (K) => K.rush({ tele: 0.5, v: 320, dur: 0.6, mult: 1, st: BLEED(0.06, 2), knock: 1.6, fw: 30, fh: 34, stun: !1, recT: 0.7 }) },
        upper: { w: (c) => (c.d < 50 && c.ay < 30 ? 1.2 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.5, fw: 34, fh: 40, mult: 1, up: 420, knock: 0.4, fx: "heavy", tint: BLOODC, recT: 0.8 }) },
        turn: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 36, fh: 34, mult: 0.9, knock: 1.4, fx: "slash", tint: BLOODC, recT: 0.6 }) },
      },
      react: { behind: "turn", spam: "howl" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.beast = 1; K.A.play("howl"), K.A.sound("bossRoar", 0.8); glowOn(e, BLOODC, 99); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* K.pounce({ air: "leap", tele: k ? 0.45 : 0.55, vy: 340, r: 34, mult: 1.1, recT: k < 2 ? 0.12 : 2 }); },
    });
  },
});

// ════ 늪 하피 ════ 비행 — 비명 뒤 발톱
//   ★찢어지는 비명: 0.55 → 앞쪽 소리 물결 (굳음) · 갈고리 발톱 내리꽂기 0.45 (출혈) · 깃털 셋 0.4 · ★낚아채 떨구기: 잡으면 들어 올렸다 떨굼 0.5
//   반응: 붙으면 위로 · 30%: 비명 → 내리꽂기 둘
register("bk_harpy", {
  ...X.pxHarpy, speed: 110, sight: 280, atkMul: 0.9, altCap: 140,
  *brain(e, A) {
    const scream = (K) => K.volley({ wind: "scream", atk: "scream", tele: 0.55, sprite: "p_wave", speed: 220, mult: 0.3, el: "wind", st: STUN(0.5), tint: MOONC, recT: 0.5 });
    const dive = (K, o = {}) => K.plunge({ tele: 0.45, v: 400, mult: 0.9, st: BLEED(0.06, 2), stuckT: 0.8, ...o });
    const snatch = function* (K) {
      K.A.face(), K.A.tele(0.5);
      for (let t = 0; t < 0.5; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, K.A.play("wind"), yield 0);
      K.A.once("atk"), K.A.sound("dash", 0.5);
      const p = K.A.p, dx = p.cx - e.cx, dy = p.body.y - 14 - e.body.y, L = Math.hypot(dx, dy) || 1;
      let got = !1;
      for (let t = 0; t < 0.6 && !got; t += DT) (e.body.vx = (dx / L) * 380, e.body.vy = (dy / L) * 380, (got = e.playerInRect(e.cx - 12, e.body.y - 18, 24, 26) && !(p.iframes > 0) && !p.dead), yield 0);
      if (!got) return void (K.A.play("move"), yield 0.8);
      used(e, "snatchHit");
      for (let t = 0; t < 0.5 && !p.dead; t += DT) ((e.body.vx = e.facing * 50), (e.body.vy = -160), (p.body.x = e.cx - p.body.w / 2), (p.body.y = e.body.y + 24), (p.body.vx = p.body.vy = 0), yield 0);
      p.body.vy = 100;
      e.hit(0.5, !1, "phys", BLEED(0.05, 2), 0.3);
      yield 0.5;
    };
    yield* duel(e, A, {
      fly: !0, keep: [90, 130], alt: 70, seen: "scream", idle: { rx: 70, ry: 14, speed: 50 },
      moves: {
        scream: { w: (c) => (c.d < 240 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: scream },
        dive: { w: (c) => (c.d < 220 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => dive(K) },
        feathers: { w: (c) => (c.d < 240 ? 1.4 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_thorn", fan: 3, spread: 0.2, speed: 240, mult: 0.35, tint: 0x605070, recT: 0.5 }) },
        snatch: { w: (c) => (c.d < 200 ? 1 : 0), cd: [6, 8], run: snatch },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { yield* scream(K); yield* dive(K, { stuckT: 0.15 }); yield* dive(K, { tele: 0.36 }); },
    });
  },
});

// ════ 해골 등롱 ════ 원거리 — 촛불이 커지면 물러나라
//   ★불씨 뱉기: 턱을 벌려(0.45) 불씨 셋 (화상, 땅에 불) · ★촛불 키우기: 0.6 → 둘레가 탐 (가까이 크게) · 턱 깨물기 0.36/0.12 · 귀신불 따라오는 탄 0.5
//   반응: 붙으면 촛불 · 30%: 촛불이 꺼질 듯 깜빡 → 불씨 여섯 사방
register("bk_skulllamp", {
  ...X.pxSkullLamp, speed: 44, sight: 280, atkMul: 0.9,
  *brain(e, A) {
    const flare = (K, o = {}) => K.area({ tele: 0.6, r: 56, h: 70, mult: 0.8, el: "fire", st: BURN(0.08, 2), knock: 1.2, tint: FIREC, dust: FIREC, sound: "explosion", shake: 1, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [110, 160], seen: "wind", idle: { speed: 14 },
      air: !0, moves: {
        embers: { w: (c) => (c.d < 280 ? 2.2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "p_fire", n: 3, gap: 0.14, spread: 80, g: 500, mult: 0.5, el: "fire", st: BURN(0.05, 2), chunk: FIREC, foes: !1, onLand: (x) => K.A.zone(x, groundY(e, x), 30, 1.8, 0.04, { el: "fire", st: BURN(0.04, 1.5) }), recT: 0.6 }) },
        flare: { w: (c) => (c.d < 60 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => flare(K) },
        bite: { w: (c) => (c.d < 40 && c.ay < 30 ? 1.6 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.36, fw: 26, fh: 26, mult: 0.7, knock: 1, tint: FIREC, recT: 0.5 }) },
        wisp: { w: (c) => (c.d < 260 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_orb", speed: 150, mult: 0.5, el: "fire", tint: WISPC, lead: 0.4, scale: 0.8, recT: 0.5 }) },
      },
      react: { close: "flare" }, closeD: 40, reactCd: [5, 6],
      *low(K) { K.A.tele(0.6), K.A.play("wind"); yield 0.6; K.A.sound("explosion", 0.6); for (let k = 0; k < 6; k++) K.A.shoot({ sprite: "p_fire", speed: 160, gravity: 300, life: 1.2, radius: 5 }, e.cx, e.cy - 10, -Math.PI / 2 + (k - 2.5) * 0.5, 0.4, { el: "fire", st: BURN(0.04, 1.5) }); yield 0.7; },
    });
  },
});

// ════ 안개 구렁이 ════ 근접 — 몸을 감으면 튄다
//   ★차가운 안개 숨: 길게 뿜기 0.55 → 1.0초 앞쪽 (느려짐, 구르면 빠져나옴) · ★몸 감았다 튕겨 물기: 감기(0.5) → 빠르게 앞으로 · 꼬리 휘감기(묶음) 0.5 · 독니 물기 0.36
//   반응: 등 뒤엔 꼬리 · 30%: 숨 → 튕겨 물기 둘
register("bk_fogsnake", {
  ...X.pxFogSnake, speed: 46, sight: 240, atkMul: 0.9,
  *brain(e, A) {
    const breath = (K) => blast(e, K.A, { anim: "breath", tele: 0.55, dur: 1, r: 130, mult: 0.2, el: "ice", st: CHILL(0.5, 1.5), col: MOONC, sound: "splat" });
    const spring = (K, o = {}) => K.strike({ tele: 0.5, dash: 300, fw: 30, fh: 18, mult: 1, st: POIS(0.1, 2.5), knock: 1, fx: "slash", tint: MOONC, win: 0.18, recT: 0.7, ...o });
    yield* duel(e, A, {
      keep: [40, 80], seen: "breath", idle: { speed: 14 },
      air: !0, moves: {
        breath: { w: (c) => (c.d < 140 && c.ay < 40 ? 1.6 : 0), cd: [4, 5], run: breath },
        spring: { w: (c) => (c.d > 30 && c.d < 110 && c.ay < 24 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => spring(K) },
        coil: { w: (c) => (c.d < 50 && c.ay < 24 ? 1.2 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.5, fw: 36, fh: 20, back: -30, mult: 0.4, st: STUN(0.8), knock: 0, recT: 0.6 }) },
        fang: { w: (c) => (c.d < 40 && c.ay < 24 ? 1.8 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.36, dash: 60, fw: 26, fh: 16, mult: 0.7, st: POIS(0.08, 2), knock: 0.6, recT: 0.5 }) },
        tail: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 18, back: -40, mult: 0.7, knock: 1.4, recT: 0.6 }) },
      },
      react: { behind: "tail" },
      *low(K) { yield* breath(K); yield* spring(K, { recT: 0.1 }); yield* spring(K, { tele: 0.4 }); },
    });
  },
});

// ════ [정예] 흡혈 대박쥐 ════ 비행 거구 — 매달린 곳에서 내려온다
//   ★덮쳐 물고 빨기: 내리꽂아 물면 매달려 피를 빨아 체력을 채움 (구르면 떨어짐) · ★초음파 비명: 0.6 → 둘레 굳힘 · 날개 휩쓸기 0.5/0.12 · 박쥐 떼 부르기 0.9 끊김
//   ★거꾸로 매달리기: 위로 올라가 1.2초 숨고르며 회복 (맞으면 끊김) · 피 방울 셋 0.45 · 스치기 0.36
//   반응 2: 붙으면 비명 · 시전엔 피 방울 · 자세(50%): ★굶주려 덮치기가 둘 연속, 빨기가 두 배 · 30%: 덮치기 셋 → 2초 내려앉음
register("bk_bigbat", {
  ...X.pxBigBat, speed: 120, sight: 320, atkMul: 1.6, altCap: 150,
  *brain(e, A) {
    const M = e.fz.mem;
    const bite = function* (K, o = {}) {
      e.body.vx *= 0.2, e.body.vy *= 0.2;
      K.A.face(), K.A.tele(o.tele ?? 0.5);
      for (let t = 0; t < (o.tele ?? 0.5); t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, K.A.play("wind"), yield 0);
      K.A.once("atk"), K.A.sound("dash", 0.5);
      const p = K.A.p, dx = p.cx - e.cx, dy = p.body.y - 16 - e.body.y, L = Math.hypot(dx, dy) || 1;
      let hit = !1;
      for (let t = 0; t < 0.7 && !hit; t += DT) (e.body.vx = (dx / L) * 420, e.body.vy = (dy / L) * 420, (hit = e.playerInRect(e.cx - 16, e.body.y - 22, 32, 26) && !(p.iframes > 0)), yield 0);
      if (!hit) return void (K.A.play("move"), yield o.miss ?? 0.8);
      e.hit(0.9, !1, "phys", BLEED(0.08, 2.5), 0.3);
      if (o.suck === !1) return void (yield 0.3);
      used(e, "suck");
      let z = 0;
      for (let t = 0; t < 1.2 && !p.dead; t += DT) {
        if (p.iframes > 0 && t > 0.15) break;
        e.body.x = p.cx - e.body.w / 2, e.body.y = p.body.y - 20, e.body.vx = e.body.vy = 0;
        (z -= DT) <= 0 && ((z = 0.3), e.hit(0.15, !1, "phys", void 0, 0), (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (M.hungry ? 0.03 : 0.015))));
        yield 0;
      }
      e.body.vy = -200;
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [110, 160], alt: 90, seen: "screech", seenSound: "bossRoar", idle: { rx: 70, ry: 14, speed: 40 },
      moves: {
        bite: { w: (c) => (c.d < 240 ? 2 : 0), cd: [3.5, 4.5], *run(K) { yield* bite(K, M.hungry ? { miss: 0.1, suck: !1 } : {}); M.hungry && (yield* bite(K, { tele: 0.4 })); } },
        screech: { w: (c) => (c.d < 90 ? 1 : 0), cd: [5, 6.5], run: (K) => K.area({ wind: "screech", atk: "screech", tele: 0.6, r: 70, h: 90, mult: 0.3, st: STUN(0.6), knock: 0.4, tint: MOONC, sound: "bossRoar", shake: 1, recT: 0.6 }) },
        sweep: { w: (c) => (c.d < 56 && c.ay < 40 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.5, fw: 50, fh: 34, mult: 1, knock: 1.4, fx: "slash", tint: 0x403040, recT: 0.6 }) },
        swarm: { w: () => (allies(e, 240).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "screech", col: 0x806080 }))) return; yield* K.summon({ id: "bk_harpy", n: 1, max: 2, dx: 50, anim: "screech", col: 0x806080, tele: 0 }); } },
        hang: {
          w: (c) => (c.hp < 0.7 && c.d > 100 ? 0.9 : 0), cd: [10, 13], kind: "ranged",
          *run(K) {
            for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(e.cx, K.A.p.body.y - 180, e.speed), yield 0);
            if (!(yield* K.channel({ tele: 1.2, anim: "idle", col: BLOODC }))) return;
            e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.06), glowOn(e, BLOODC, 1.5), K.A.sound("buff", 0.5);
          },
        },
        drops: { w: (c) => (c.d < 260 ? 1.2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "sl_glob", fan: 3, spread: 0.25, speed: 200, g: 200, mult: 0.45, st: BLEED(0.04, 1.5), tint: BLOODC, scale: 0.6, recT: 0.5 }) },
        graze: { w: (c) => (c.d < 180 ? 1 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.36, v: 340, mult: 0.7 }) },
      },
      react: { close: "screech", cast: "drops" }, closeD: 40, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.hungry = 1; K.A.play("screech"), K.A.sound("bossRoar", 0.7); glowOn(e, BLOODC, 99); yield 0.8; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* bite(K, { tele: k ? 0.4 : 0.5, suck: !1, miss: 0.1 });
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = Math.min(150, e.body.vy + 15)), yield 0);
      },
    });
  },
});

// ════ 익사자 ════ 느림보 — 토하기 전에 비켜라
//   ★불은 손 붙잡기: 0.55 → 묶임 1초 → 머리 박기 · ★늪물 토하기: 0.55 → 앞쪽 길게 (느려짐 · 밀려남) · 내려치기 0.45/0.12/0.7 · ★물에 가라앉기: 1초 0.3배 → 내 앞에서 솟음
//   반응: 3타 연속이면 가라앉기 · 30%: 토하기 → 붙잡기
register("bk_drowned", {
  ...X.pxDrowned, speed: 24, sight: 220, atkMul: 1,
  damage(e, dmg) {
    return under(e) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const vomit = (K) => blast(e, K.A, { anim: "vomit", tele: 0.55, dur: 0.7, r: 120, mult: 0.35, el: "earth", st: CHILL(0.45, 1.5), push: 700, col: 0x404830, sound: "splat" });
    const grab = function* (K) {
      const hit = yield* K.strike({ tele: 0.55, fw: 56, fh: 26, mult: 0.3, st: STUN(1), knock: 0, recT: 0.05 });
      if (!hit) return void (yield 0.8);
      for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 20 - K.A.p.cx) * 6, yield 0);
      yield* K.strike({ tele: 0.32, fw: 28, fh: 30, mult: 0.9, knock: 1.4, fx: "heavy", tint: 0x506050, recT: 0.6 });
    };
    yield* duel(e, A, {
      keep: [0, 50], seen: "wind", idle: { speed: 8, range: 30 },
      moves: {
        grab: { w: (c) => (c.d < 64 && c.ay < 24 ? 2 : 0), cd: [3.5, 4.5], run: grab },
        vomit: { w: (c) => (c.d < 130 && c.ay < 40 ? 1.6 : 0), cd: [4, 5], run: vomit },
        club: { w: (c) => (c.d < 46 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.45, dash: 60, fw: 32, fh: 28, mult: 1, knock: 1.2, fx: "heavy", tint: 0x506050, recT: 0.7 }) },
        sink: {
          w: () => 0, cd: [5, 6.5],
          *run(K) {
            M.underT = e.host.time.now + 1500;
            K.A.stop(1), K.A.play("hurt"), K.A.sound("splat", 0.6), mud(e, K.A, e.cx, 40, 2);
            for (let t = 0; t < 1; t += DT) (K.A.walk(dirTo(K.A), e.speed * 2.5, { climb: !1 }), yield 0);
            K.A.stop(1), K.A.tele(0.5, { bar: [e.cx, 60] });
            yield 0.5;
            M.underT = 0;
            K.A.once("atk"), K.A.sound("splat", 0.8), mud(e, K.A, e.cx, 50, 2);
            yield* window(e, () => [e.cx - 30, e.body.y - 50, 60, 50], () => (e.hit(0.8, !1, "earth", CHILL(0.4, 1.2), 1), (K.A.p.body.vy = -300)));
            yield 0.7;
          },
        },
      },
      react: { spam: "sink" }, reactCd: [3.5, 4.5],
      *low(K) { yield* vomit(K); yield* grab(K); },
    });
  },
});

// ════ 늪 오소리 ════ 버티기 근접 — 일어서면 세 번
//   ★일어서서 할퀴기 셋: 몸을 세워(0.45) 정신없이 (출혈) · 짧게 들이받기 0.4 · ★땅 파고 흙 차기: 0.4 → 흙덩이 둘 (눈 흐림) · ★웅크려 버티기: 1초 0.4배, 밀리지 않음
//   반응: 3타 연속이면 버티기 · 30%: 할퀴기 다섯
register("bk_badger", {
  ...X.pxBadger, speed: 56, sight: 240, atkMul: 1, heavy: 0.8,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.braceT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const fury = function* (K, n = 3) { for (let k = 0; k < n; k++) yield* K.strike({ tele: k ? 0.3 : 0.45, dash: 40, fw: 28, fh: 26, mult: 0.45, st: k === n - 1 ? BLEED(0.06, 2) : void 0, knock: k === n - 1 ? 1.2 : 0.05, fx: "slash", tint: 0xd0c0a0, recT: k === n - 1 ? 0.7 : 0.05 }); };
    yield* duel(e, A, {
      keep: [0, 34], seen: "wind", idle: { speed: 18 },
      moves: {
        fury: { w: (c) => (c.d < 46 && c.ay < 24 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => fury(K) },
        butt: { w: (c) => (c.d < 90 && c.ay < 24 ? 1.6 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.4, dash: 220, fw: 26, fh: 18, mult: 0.8, knock: 1.6, win: 0.18, recT: 0.6 }) },
        dirt: { w: (c) => (c.d > 50 && c.d < 200 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.toss({ tele: 0.4, sprite: "p_rock", n: 2, gap: 0.15, spread: 40, mult: 0.4, tint: MUDC, chunk: MUDC, foes: !1, recT: 0.5, onLand: (x, y) => Math.abs(K.A.p.cx - x) < 26 && Math.abs(K.A.p.body.y - y) < 30 && K.A.blind(1) }) },
        brace: { w: () => 0, cd: [4.5, 6], *run(K) { M.braceT = e.host.time.now + 1000; K.A.stop(1), K.A.play("wind"), K.A.sound("block", 0.4); yield 1; } },
      },
      react: { spam: "brace" }, reactCd: [3.5, 4.5],
      *low(K) { yield* fury(K, 5); },
    });
  },
});

// ════ 늪지 어인 ════ 사거리 근접 — 그물을 피하면 작살 틈
//   ★뼈 작살 길게 찌르기 0.45/0.12/0.6 · ★젖은 그물 던지기: 0.55 → 묶임 + 느려짐 → 바로 작살 · 작살 던지기 0.5 · 물 튀기며 미끄러지기 0.4
//   반응: 바짝 붙으면 미끄러지기(뒤로) · 30%: 그물 → 찌르기 둘
register("bk_fishfolk", {
  ...X.pxFishfolk, speed: 50, sight: 260, atkMul: 1,
  *brain(e, A) {
    const thrust = (K, o = {}) => K.strike({ tele: 0.45, dash: 80, fw: 64, fh: 14, y: -6, mult: 0.9, knock: 1, fx: "slash", tint: 0xe8e0d0, recT: 0.6, ...o });
    const net = (K) => K.volley({ wind: "net", atk: "net", tele: 0.55, sprite: "p_orb", speed: 220, g: 200, mult: 0.2, st: STUN(0.9), tint: 0x708060, scale: 1.4, recT: 0.3 });
    yield* duel(e, A, {
      keep: [60, 80], seen: "wind", idle: { speed: 16 },
      moves: {
        thrust: { w: (c) => (c.d < 74 && c.ay < 20 ? 2.4 : 0), cd: [1.8, 2.6], run: (K) => thrust(K) },
        net: { w: (c) => (c.d > 50 && c.d < 220 ? 1.4 : 0), cd: [5, 6.5], kind: "ranged", *run(K) { yield* net(K); Math.abs(K.A.dx) < 120 && (yield* K.strike({ tele: 0.36, dash: 240, fw: 60, fh: 14, y: -6, mult: 1, knock: 1, win: 0.18, recT: 0.6 })); } },
        harpoon: { w: (c) => (c.d > 90 && c.d < 260 ? 1.2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_arrow", speed: 360, mult: 0.8, tint: 0xe8e0d0, recT: 0.8 }) },
        slide: { w: () => 0, cd: [3, 4], *run(K) { K.A.play("move"), K.A.sound("splat", 0.4); for (let t = 0; t < 0.4; t += DT) (e.body.vx = -dirTo(K.A) * 260, Math.random() < 0.5 && e.host.fx.burst("glow", e.cx, e.body.y - 2, 1, 0x80a0c0), yield 0); K.A.stop(1); } },
      },
      react: { close: "slide" }, closeD: 28, reactCd: [3, 4],
      *low(K) { yield* net(K); yield* thrust(K, { tele: 0.36, dash: 200, recT: 0.1 }); yield* thrust(K, { tele: 0.32 }); },
    });
  },
});

// ════ [정예] 늪 메기 왕 ════ 매복 거구 — 진흙이 부풀면
//   ★진흙 속 접근 → 쩍 벌린 입으로 삼키듯 물기: 0.6 표시 → 크게 + 묶임 · 긴 수염 휘두르기 0.5/0.12/0.8 · 꼬리로 바닥 쳐 진흙 물결 둘 0.6 · ★진흙 뿜기: 0.6 → 웅덩이 셋
//   ★수염 감지: 등 뒤 가까이 오면 수염으로 감아 앞으로 던짐 0.45 · 배치기(몸 던지기) 0.6/0.12/1.0
//   반응 2: 등 뒤엔 수염 감지 · 3타 연속이면 진흙으로 · 자세(50%): ★진흙이 끓어 물결이 넷, 삼키기 뒤 바로 꼬리 · 30%: 삼키기 둘 + 진흙 → 2초 숨참 · 진흙 속 0.2배
register("bk_catfish", {
  ...X.pxCatfish, speed: 40, sight: 300, atkMul: 1.7, heavy: 1,
  damage(e, dmg) {
    return under(e) ? dmg * 0.2 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const waves = function* (K, o = {}) {
      yield* K.area({ wind: "lash", atk: "lash", tele: 0.6, r: 46, h: 30, mult: 1.2, shake: 3, tint: 0x6a6048, dust: MUDC, recT: 0.8, after: function* (h, x, y) { for (const d of [-1, 1]) K.A.shoot({ sprite: "p_wave", speed: 220, life: 1.2, radius: 10 }, x + d * 30, y - 8, d > 0 ? 0 : Math.PI, 0.6, { el: "earth", opts: { tint: MUDC } }); if (M.boil) yield 0.35, (() => { for (const d of [-1, 1]) K.A.shoot({ sprite: "p_wave", speed: 220, life: 1.2, radius: 10 }, x + d * 30, y - 8, d > 0 ? 0 : Math.PI, 0.6, { el: "earth", opts: { tint: MUDC } }); })(); }, ...o });
    };
    const gulp = function* (K, o = {}) {
      K.A.stop(1);
      yield K.A.once("hide");
      M.underT = e.host.time.now + 2400;
      K.A.sound("splat", 0.6), mud(e, K.A, e.cx, 50, 2);
      for (let t = 0; t < 1.5 && Math.abs(K.A.dx) > 14; t += DT) (K.A.play("hide"), K.A.walk(dirTo(K.A), e.speed * 3, { climb: !1 }), Math.random() < 0.3 && e.host.fx.burst("dust", e.cx, e.body.y - 2, 1, MUDC), yield 0);
      K.A.stop(1), K.A.tele(o.tele ?? 0.6, { bar: [e.cx, 90] });
      for (let t = 0; t < (o.tele ?? 0.6); t += DT) (Math.random() < 0.5 && e.host.fx.burst("dust", e.cx + (Math.random() - 0.5) * 70, e.body.y - 2, 1, MUDC), yield 0);
      M.underT = 0;
      K.A.once("rise"), K.A.sound("explosion", 0.7), K.A.shake(3), mud(e, K.A, e.cx, 60, 2.5);
      yield* window(e, () => [e.cx - 44, e.body.y - 60, 88, 60], () => (e.hit(1.4, !1, "phys", STUN(0.8), 0.4), (K.A.p.body.vy = -300)));
      K.A.play("rec");
      yield o.recT ?? (M.boil ? 0.1 : 0.9);
      M.boil && !o.recT && (yield* waves(K, { tele: 0.45 }));
    };
    yield* duel(e, A, {
      keep: [20, 70], seen: "rise", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        gulp: { w: (c) => (c.d > 70 ? 2 : 0.6), cd: [4.5, 6], run: (K) => gulp(K) },
        whisker: { w: (c) => (c.d < 80 && c.ay < 40 ? 2 : 0), cd: [2.2, 3], run: (K) => K.strike({ wind: "lash", atk: "lash", tele: 0.5, fw: 70, fh: 30, mult: 1.1, knock: 1.4, fx: "slash", tint: 0x6a6048, recT: 0.8 }) },
        waves: { w: (c) => (c.d < 220 ? 1.4 : 0), cd: [4, 5], run: (K) => waves(K) },
        spew: {
          w: (c) => (c.d < 220 ? 1 : 0), cd: [6, 8], kind: "ranged",
          run: (K) => K.toss({ tele: 0.6, sprite: "sl_glob", n: 3, gap: 0.14, spread: 120, mult: 0.5, el: "earth", st: CHILL(0.45, 1.5), tint: MUDC, chunk: MUDC, sound: "splat", foes: !1, onLand: (x) => mud(e, K.A, x, 44, 3), recT: 0.7 }),
        },
        flop: { w: (c) => (c.d < 70 && c.ay < 30 ? 1 : 0), cd: [4.5, 6], run: (K) => K.strike({ tele: 0.6, dash: 200, fw: 50, fh: 40, mult: 1.4, knock: 1.6, fx: "heavy", tint: MUDC, recT: 1 }) },
        feel: {
          w: () => 0, cd: [3, 4],
          *run(K) {
            const hit = yield* K.strike({ wind: "lash", atk: "lash", tele: 0.45, fw: 50, fh: 30, back: -50, mult: 0.5, knock: 0, recT: 0.05 });
            if (hit) (K.A.p.body.vx = e.facing * 380), (K.A.p.body.vy = -260), e.hit(0.3, !1, "phys", void 0, 0);
            yield 0.6;
          },
        },
      },
      react: { behind: "feel", spam: "gulp" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.boil = 1; K.A.play("lash"), K.A.sound("bossRoar", 0.7); for (const d of [-60, 0, 60]) mud(e, K.A, e.cx + d, 60, 4); yield 0.9; } },
      *low(K) { yield* gulp(K, { recT: 0.1 }); yield* gulp(K, { tele: 0.5, recT: 0.1 }); yield* K.toss({ tele: 0.5, sprite: "sl_glob", n: 3, gap: 0.14, spread: 120, mult: 0.5, el: "earth", tint: MUDC, foes: !1, onLand: (x) => mud(e, K.A, x, 44, 3), recT: 2 }); },
    });
  },
});
