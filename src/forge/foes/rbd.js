// 본디프 몬스터 12종 행동 (그림은 px_bd.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_bd.js";
import { DT, POIS, STUN, CHILL, BURN, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const BC = 0xe8dcc0, BN = 0xb8a888, GC = 0xb8e070;
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 발밑 뼈 가시 (예고 자리 → 솟음)
function* boneSpike(e, A, o = {}) {
  const x = o.x ?? A.p.cx, gy = groundY(e, x), w = o.w ?? 26;
  A.tele(o.tele ?? 0.55, { bar: [x, w] });
  for (let t = 0; t < (o.tele ?? 0.55); t += DT) (Math.random() < 0.4 && e.host.fx.burst("dust", x + (Math.random() - 0.5) * w, gy - 2, 1, BN), yield 0);
  A.sound("bite", 0.5), e.host.fx.burst("chunk", x, gy - 4, 6, BC);
  yield* window(e, () => [x - w / 2, gy - (o.h ?? 40), w, o.h ?? 40], () => e.hit(o.mult ?? 0.8, !1, "phys", o.st ?? BLEED(0.04, 1.5), 0.6), 0.14);
}
// 움켜쥐기 → 조이기 → 던지기 (구르면 빠져나감)
function* grabHold(e, K, o = {}) {
  used(e, o.tag ?? "grabHit");
  let z = 0;
  for (let t = 0; t < (o.dur ?? 1) && !K.A.p.dead; t += DT) {
    if (K.A.p.iframes > 0 && t > 0.2) break;
    K.A.p.body.x = e.cx + e.facing * (o.dx ?? 22) - K.A.p.body.w / 2, K.A.p.body.y = e.body.y - (o.up ?? 40), K.A.p.body.vx = K.A.p.body.vy = 0;
    (z -= DT) <= 0 && ((z = 0.35), e.hit(o.tick ?? 0.3, !1, o.el ?? "phys", o.st, 0));
    yield 0;
  }
  K.A.p.body.vx = e.facing * (o.vx ?? 380), K.A.p.body.vy = -(o.vy ?? 240);
}

// ════ 대머리황새 ════ 근접 — 부리 끝을 보라
//   ★부리 내리찍기: 고개를 뒤로(0.5) → 길게 찍음 (출혈) · 뼈 물어 던지기 0.45 · 날개 펴 뒤로 훌쩍 0.3 → 곧장 찍기 · ★뼈 더미 뒤지기: 멈춰 고개를 박음(빈틈) → 갑자기 쪼아 올리기
//   반응: 붙으면 날개 훌쩍 · 30%: 찍기 셋
register("bd_stork", {
  ...X.pxStork, speed: 46, sight: 240, atkMul: 1,
  *brain(e, A) {
    const peck = (K, o = {}) => K.strike({ tele: 0.5, fw: 60, fh: 16, y: 8, dash: 60, mult: 0.9, st: BLEED(0.04, 1.5), knock: 1, fx: "slash", tint: BC, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [40, 70], seen: "flap", idle: { speed: 14, range: 50 },
      air: !0, moves: {
        peck: { w: (c) => (c.d < 80 && c.ay < 30 ? 2.2 : 0), cd: [2.2, 3], run: (K) => peck(K) },
        bone: { w: (c) => (c.d > 60 && c.d < 240 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, wind: "toss", atk: "toss", sprite: "p_rock", g: 520, mult: 0.6, tint: BC, scale: 0.8, recT: 0.5 }) },
        flapPeck: { w: () => 0, cd: [3.5, 4.5], *run(K) { K.A.play("flap"), K.A.sound("jump", 0.5); for (let t = 0; t < 0.3; t += DT) (e.body.vx = -dirTo(K.A) * 220, yield 0); yield* peck(K, { tele: 0.36, dash: 160 }); } },
        root: { w: (c) => (c.d < 120 ? 1 : 0), cd: [5, 6.5], *run(K) { K.A.stop(1), K.A.play("rec"); yield 0.7 + Math.random() * 0.4; e.facing = dirTo(K.A); yield* K.strike({ tele: 0.25, fw: 46, fh: 40, y: -10, mult: 1, up: 1, knock: 1.2, tint: BC, recT: 0.7 }); } },
      },
      react: { close: "flapPeck" }, closeD: 30, reactCd: [3, 4],
      *low(K) { for (let k = 0; k < 3; k++) yield* peck(K, { tele: k ? 0.32 : 0.45, recT: k < 2 ? 0.08 : 0.7 }); },
    });
  },
});

// ════ 뼈 가면 사냥꾼 ════ 원거리 — 투창 사이로 파고들어라
//   ★뼈 촉 투창: 겨눔(0.55) → 빠르게 (출혈) · 창 찌르기 0.4 → 뒤로 물러남 · ★뼈 덫 던지기: 발밑에 덫 (밟으면 묶임·출혈) · 뼈 피리: 0.8 끊김 → 1.5초 동료 빠르게
//   반응: 붙으면 찌르고 물러남 · 30%: 투창 둘 (높게·낮게)
register("bd_hunter", {
  ...X.pxHunter, speed: 58, sight: 320, atkMul: 1,
  *brain(e, A) {
    const spear = (K, o = {}) => K.volley({ tele: 0.55, wind: "aim", atk: "throw", sprite: "p_arrow", speed: 360, g: 200, mult: 0.9, st: BLEED(0.04, 1.5), lead: 0.5, recT: 0.6, ...o });
    const stab = function* (K) { yield* K.strike({ tele: 0.4, fw: 50, fh: 14, y: 12, dash: 80, mult: 0.8, knock: 1.4, fx: "slash", tint: BC, recT: 0.1 }); for (let t = 0; t < 0.3; t += DT) (e.body.vx = -e.facing * 240, yield 0); K.A.stop(1); yield 0.4; };
    yield* duel(e, A, {
      keep: [130, 200], seen: "aim", idle: { speed: 18, range: 60 },
      moves: {
        spear: { w: (c) => (c.d > 70 && c.d < 320 ? 2.2 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => spear(K) },
        stab: { w: (c) => (c.d < 70 && c.ay < 24 ? 1.8 : 0), cd: [2.6, 3.4], run: stab },
        trap: {
          w: (c) => (c.d < 260 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged",
          run: (K) => K.toss({ tele: 0.45, wind: "aim", atk: "throw", sprite: "p_rock", g: 520, mult: 0.2, tint: BN, scale: 0.6, recT: 0.5, onLand: (x, y) => K.A.zone(x, y, 22, 4, 0.06, { el: "phys", st: STUN(0.6), kind: "slime" }) }),
        },
        horn: { w: () => (allies(e, 200).length ? 0.8 : 0), cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "aim", col: BC }))) return; K.A.sound("bossRoar", 0.3); for (const f of allies(e, 200)) f._rallyT = e.host.time.now + 1500; } },
      },
      react: { close: "stab" }, closeD: 40, reactCd: [5, 6],
      *low(K) { yield* spear(K, { aim: [30], recT: 0.12 }); yield* spear(K, { tele: 0.4, aim: [0] }); },
    });
  },
});

// ════ 벌거숭이 두더지쥐 ════ 숨는 것 — 튀어나올 때를 노려라
//   ★땅속 잠행: 흙 속을 다님 (0.3배) · ★튀어나와 앞니 물기: 흙이 솟음(0.45) → 문다 · 앞니 두 번 갉기 0.35 · 흙 뿌리기 0.4 (눈부심)
//   반응: 3타 연속이면 파고들기 · 30%: 땅속에서 세 번 연속 튀어나옴
register("bd_molerat", {
  ...X.pxMoleRat, speed: 60, sight: 200, atkMul: 0.9,
  damage(e, dmg) {
    return e.fz?.mem.under ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    M.under = 0;
    const pop = function* (K, tl = 0.45) {
      M.under = 1, K.A.play("dig"), K.A.sound("thud", 0.5);
      for (let t = 0; t < 0.9 && Math.abs(K.A.p.cx - e.cx) > 12; t += DT) (K.A.play("hide"), (e.body.vx = dirTo(K.A) * 150), Math.random() < 0.3 && e.host.fx.burst("dust", e.cx, e.body.y - 2, 1, BN), yield 0);
      K.A.stop(1);
      const x = e.cx, gy = groundY(e, x);
      K.A.tele(tl, { bar: [x, 30] });
      for (let t = 0; t < tl; t += DT) (Math.random() < 0.5 && e.host.fx.burst("dust", x + (Math.random() - 0.5) * 30, gy - 2, 1, BN), yield 0);
      M.under = 0, K.A.once("pop"), K.A.sound("bite", 0.6);
      yield* window(e, () => [x - 18, gy - 34, 36, 34], () => e.hit(0.9, !1, "phys", BLEED(0.03, 1), 1.2, !0), 0.14);
      yield 0.6;
    };
    yield* duel(e, A, {
      keep: [30, 60], seen: "pop", idle: { speed: 16 },
      moves: {
        pop: { w: (c) => (c.d < 200 ? 2 : 0), cd: [3.5, 4.5], run: (K) => pop(K) },
        gnaw: { w: (c) => (c.d < 40 && c.ay < 20 ? 2 : 0), cd: [2, 2.8], *run(K) { yield* K.strike({ tele: 0.35, fw: 26, fh: 18, mult: 0.5, knock: 0.1, recT: 0.06 }); yield* K.strike({ tele: 0.3, fw: 26, fh: 18, mult: 0.6, st: BLEED(0.03, 1), knock: 1, recT: 0.5 }); } },
        dirt: { w: (c) => (c.d < 90 ? 1.2 : 0), cd: [4, 5], *run(K) { const hit = yield* K.strike({ tele: 0.4, wind: "dig", fw: 60, fh: 24, mult: 0.2, knock: 0.2, tint: BN, recT: 0.5 }); hit && K.A.blind(1.2); } },
        burrow: { w: () => 0, cd: [4, 5], *run(K) { M.under = 1, K.A.play("dig"); for (let t = 0; t < 0.6; t += DT) (e.body.vx = -dirTo(K.A) * 160, yield 0); M.under = 0, K.A.stop(1); } },
      },
      react: { spam: "burrow" }, reactCd: [3.5, 4.5],
      *low(K) { for (let k = 0; k < 3; k++) yield* pop(K, k ? 0.35 : 0.45); },
    });
  },
});

// ════ [정예] 뼈 갑주 매머드 ════ 거구 — 앞발이 들리면 뛰어라
//   ★앞발 땅 구르기: 앞발을 듦(0.7) → 넓은 땅울림 (기절) · 코 휩쓸기 0.5 · 엄니 돌진 0.7 (벽에 박히면 1.4초 기절) · ★코로 바위 집어 던지기 0.6
//   엄니 올려치기 0.45 (위로 띄움) · 뒷발 차기 0.4
//   반응 2: 등 뒤엔 뒷발 · 3타 연속이면 코 휩쓸기 · 자세(50%): ★뼈 갑주가 갈라져 구른 자리에서 뼈 파편이 튐, 돌진 뒤 바로 구르기 · 30%: 구르기 셋 → 2초 숨참
register("bd_mammoth", {
  ...X.pxMammoth, speed: 36, sight: 320, atkMul: 1.9, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const stomp = (K, o = {}) => K.area({ tele: 0.7, wind: "rear", atk: "stomp", r: 80, h: 26, ground: 1, mult: 1.3, st: STUN(0.6), shake: 4, tint: BC, dust: BN, sound: "thud", recT: 1, after: function* (h, x, y) { if (M.cracked) for (let k = 0; k < 6; k++) K.A.shoot({ sprite: "p_rock", speed: 180 + k * 20, gravity: 500, life: 2, radius: 4 }, x, y - 10, -Math.PI / 2 + (k - 2.5) * 0.35, 0.4, { st: BLEED(0.03, 1), opts: { tint: BC, scale: 0.7 } }); }, ...o });
    yield* duel(e, A, {
      keep: [40, 100], seen: "rear", seenSound: "bossRoar", idle: { speed: 10, range: 50 },
      moves: {
        stomp: { w: (c) => (c.d < 120 && c.ay < 40 ? 2 : 0), cd: [3, 4], run: (K) => stomp(K) },
        trunk: { w: (c) => (c.d < 90 && c.ay < 40 ? 1.8 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.5, fw: 80, fh: 40, mult: 1.1, knock: 1.8, fx: "heavy", tint: BC, recT: 0.8 }) },
        charge: { w: (c) => (c.d > 80 && c.d < 280 && c.ay < 30 ? 1.6 : 0), cd: [4.5, 6], *run(K) { const r = yield* K.rush({ tele: 0.7, v: 300, dur: 1.2, mult: 1.4, knock: 2.2, fw: 50, fh: 44, stunT: 1.4, dust: BN, recT: M.cracked ? 0.1 : 0.9 }); M.cracked && r !== "wall" && r !== "broken" && (e.facing = dirTo(K.A), yield* stomp(K, { tele: 0.5 })); } },
        hurl: { w: (c) => (c.d > 100 && c.d < 300 ? 1.4 : 0), cd: [4.5, 6], kind: "ranged", run: (K) => K.toss({ tele: 0.6, wind: "grab", atk: "hurl", sprite: "p_bigrock", g: 500, mult: 1, radius: 10, chunk: BN, recT: 0.7 }) },
        tusk: { w: (c) => (c.d < 60 && c.ay < 30 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.strike({ tele: 0.45, fw: 50, fh: 44, y: -10, up: 1, mult: 1, knock: 1.2, fx: "heavy", tint: BC, recT: 0.7 }) },
        kick: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 30, back: -50, mult: 0.9, knock: 2, recT: 0.6 }) },
      },
      react: { behind: "kick", spam: "trunk" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.cracked = 1; K.A.play("rear"), K.A.sound("bossRoar", 0.8); e.host.fx.burst("chunk", e.cx, e.cy, 14, BC); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* stomp(K, { tele: k ? 0.5 : 0.7, recT: k < 2 ? 0.15 : 2 }); },
    });
  },
});

// ════ 골수 점액 ════ 느린 것 — 웅덩이를 피해라
//   녹은 뼛조각 뱉기 셋 0.5 (독) · ★녹아붙기: 몸을 부풀렸다(0.5) 덮쳐 붙음 → 1초 녹임 (구르면 떨어짐) · ★골수 웅덩이: 지나간 자리에 독 웅덩이 · 몸 터뜨리기(둘레) 0.45
//   30%: 웅덩이 셋 흩뿌리기
register("bd_marrow", {
  ...X.pxMarrow, speed: 26, sight: 220, atkMul: 0.9,
  *brain(e, A) {
    const M = e.fz.mem;
    const trail = (mv) => { for (const k of Object.keys(mv)) { const r = mv[k].run; mv[k].run = function* (K, c) { yield* r(K, c); const now = e.host.time.now; now - (M.trailAt ?? 0) > 1500 && ((M.trailAt = now), K.A.zone(e.cx, groundY(e, e.cx), 22, 4, 0.04, { el: "poison", st: POIS(0.03, 1), kind: "slime" })); }; } return mv; };
    yield* duel(e, A, {
      keep: [30, 80], seen: "wind", idle: { speed: 8, range: 30 },
      moves: trail({
        spit: { w: (c) => (c.d < 240 ? 2 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => K.toss({ tele: 0.5, sprite: "sl_glob", g: 500, n: 3, gap: 0.12, spread: 40, mult: 0.4, st: POIS(0.06, 2), tint: GC, scale: 0.7, recT: 0.5 }) },
        melt: {
          w: (c) => (c.d < 80 && c.ay < 24 ? 1.8 : 0), cd: [4, 5],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.5, dash: 160, fw: 30, fh: 26, mult: 0.4, knock: 0, tint: GC, recT: 0.05 });
            if (!hit) return void (yield 0.6);
            used(e, "meltHit");
            let z = 0;
            for (let t = 0; t < 1 && !K.A.p.dead; t += DT) { if (K.A.p.iframes > 0 && t > 0.2) break; e.body.x = K.A.p.cx - e.body.w / 2; (z -= DT) <= 0 && ((z = 0.3), e.hit(0.2, !1, "poison", POIS(0.04, 1), 0)); yield 0; }
            yield 0.5;
          },
        },
        burst: { w: (c) => (c.d < 50 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.45, r: 40, h: 30, mult: 0.7, st: POIS(0.05, 2), knock: 1.4, tint: GC, dust: GC, recT: 0.6 }) },
      }),
      *low(K) { for (let k = 0; k < 3; k++) K.A.zone(K.A.p.cx + (k - 1) * 50, groundY(e, K.A.p.cx), 26, 4, 0.05, { el: "poison", st: POIS(0.04, 1), kind: "slime" }); K.A.tele(0.4); yield 0.8; },
    });
  },
});

// ════ 척추 뱀 ════ 빠른 근접 — 고개가 서면 물러나라
//   ★고개 쳐들었다 덮치기: 0.5 → 길게 덮침 · ★꼬리 뼈방울: 흔들면(0.45) 뼛조각 다섯 흩뿌림 · 미끄러져 휘감기 0.4 (휘감겨 조임) · 꼬리 후려치기 0.35
//   반응: 등 뒤엔 꼬리 · 30%: 덮치기 둘
register("bd_spine", {
  ...X.pxSpine, speed: 74, sight: 240, atkMul: 1,
  *brain(e, A) {
    const lunge = (K, o = {}) => K.strike({ tele: 0.5, dash: 260, fw: 40, fh: 20, mult: 0.9, knock: 1.2, fx: "slash", tint: BC, win: 0.16, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [50, 90], seen: "rattle", idle: { speed: 24, range: 70 },
      moves: {
        lunge: { w: (c) => (c.d < 140 && c.ay < 24 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => lunge(K) },
        rattle: { w: (c) => (c.d < 220 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged", *run(K) { K.A.stop(1), K.A.tele(0.45), K.A.play("rattle"), K.A.sound("buzz", 0.6); yield 0.45; for (let k = 0; k < 5; k++) K.A.shoot({ sprite: "p_thorn", speed: 220, gravity: 300, life: 1.4, radius: 4 }, e.cx, e.body.y - 10, -Math.PI / 2 + (k - 2) * 0.35 + (dirTo(K.A) > 0 ? 0.3 : -0.3), 0.4, { opts: { tint: BC } }); yield 0.5; } },
        coil: { w: (c) => (c.d < 50 && c.ay < 20 ? 1.4 : 0), cd: [4, 5], *run(K) { const hit = yield* K.strike({ tele: 0.4, fw: 30, fh: 24, mult: 0.4, knock: 0, recT: 0.05 }); if (!hit) return void (yield 0.5); yield* grabHold(e, K, { dx: 8, up: 0, dur: 0.9, tick: 0.2, vx: 200, vy: 120, tag: "coilHit" }); yield 0.5; } },
        tail: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.35, fw: 40, fh: 18, back: -40, mult: 0.7, knock: 1.4, recT: 0.5 }) },
      },
      react: { behind: "tail" },
      *low(K) { yield* lunge(K, { recT: 0.1 }); e.facing = dirTo(K.A); yield* lunge(K, { tele: 0.36 }); },
    });
  },
});

// ════ 뼈 점술사 ════ 지원 원거리 — 의식을 끊어라
//   ★공기뼈 셋 던지기: 떨어진 자리에서 터짐 0.5 · ★발밑 뼈 가시: 예고 0.55 → 솟음 (출혈) · 척추 뱀 일으키기 0.9 끊김 · 가까우면 뼈 지팡이 밀치기 0.4 → 물러남
//   반응: 붙으면 밀치기 · 30%: 뼈 가시 세 줄 차례로
register("bd_seer", {
  ...X.pxSeer, speed: 30, sight: 300, atkMul: 0.9,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [130, 190], seen: "ritual", idle: { speed: 8, range: 30 },
      moves: {
        bones: { w: (c) => (c.d < 300 ? 2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.toss({ tele: 0.5, wind: "ritual", sprite: "p_rock", g: 480, n: 3, gap: 0.15, spread: 50, mult: 0.5, tint: BC, scale: 0.7, recT: 0.5, onLand: (x, y) => (e.host.fx.burst("chunk", x, y, 5, BC), e.playerInRect(x - 20, y - 24, 40, 24) && e.hit(0.3, !1, "phys", void 0, 0.6)) }) },
        spike: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged", *run(K) { K.A.stop(1), K.A.play("ritual"); yield* boneSpike(e, K.A); yield 0.5; } },
        raise: { w: () => (allies(e, 200).length < 2 ? 1 : 0), cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "ritual", col: BC }))) return; yield* K.summon({ id: "bd_spine", n: 1, max: 2, dx: 40, anim: "ritual", col: BC, tele: 0 }); } },
        shove: { w: (c) => (c.d < 40 ? 1.2 : 0), cd: [3, 4], *run(K) { yield* K.strike({ tele: 0.4, fw: 34, fh: 30, mult: 0.5, knock: 2, recT: 0.1 }); for (let t = 0; t < 0.3; t += DT) (e.body.vx = -e.facing * 200, yield 0); K.A.stop(1); yield 0.3; } },
      },
      react: { close: "shove" }, closeD: 34, reactCd: [3, 4],
      *low(K) { K.A.stop(1), K.A.play("ritual"); const p = K.A.p.cx, d = dirTo(K.A); for (let k = 0; k < 3; k++) yield* boneSpike(e, K.A, { x: p - d * 40 + d * k * 40, tele: k ? 0.3 : 0.55 }); yield 0.6; },
    });
  },
});

// ════ [정예] 뼈무더기 거인 ════ 거구 — 가슴 불씨가 커지면 물러나라
//   ★넓적다리뼈 내려치기: 0.65 → 땅울림 · 옆으로 크게 휩쓸기 0.6 · ★갈비 우리: 움켜쥐어(0.6) 갈비 속에 가둠 → 1초 조이고 내던짐 (구르면 빠져나감)
//   ★가슴 불씨 포효: 0.9 끊김 → 둘레 불 터짐 + 불 웅덩이 · 척추 뱀 일으키기 0.9 끊김 · 뼈 던지기 0.5 · 무릎 찍기 0.4
//   반응 2: 등 뒤엔 무릎 · 3타 연속이면 휩쓸기 · 자세(50%): ★갈비가 벌어져 불씨가 드러남, 내려치기마다 불 웅덩이 · 30%: 포효 → 내려치기 둘 → 2초 숨참
register("bd_colossus", {
  ...X.pxColossus, speed: 40, sight: 320, atkMul: 1.9, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem, EC = 0xff8030;
    const club = (K, o = {}) => K.area({ tele: 0.65, r: 50, fwd: 40, h: 40, mult: 1.5, shake: 3, tint: BC, dust: BN, recT: 1, after: function* (h, x) { M.open && K.A.zone(x, groundY(e, x), 50, 3, 0.05, { el: "fire", st: BURN(0.05, 2), kind: "fire" }); }, ...o });
    const roar = function* (K, tl = 0.9) {
      if (!(yield* K.channel({ tele: tl, anim: "roar", col: EC }))) return;
      K.A.sound("bossRoar", 0.8), K.A.shake(2);
      yield* K.area({ tele: 0, r: 90, h: 70, mult: 1, el: "fire", st: BURN(0.06, 2.5), knock: 1.6, tint: EC, dust: EC, recT: 0.3, after: function* (h, x) { K.A.zone(x, groundY(e, x), 80, 3, 0.04, { el: "fire", st: BURN(0.04, 1.5), kind: "fire" }); } });
    };
    yield* duel(e, A, {
      keep: [40, 100], seen: "roar", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        club: { w: (c) => (c.d < 110 && c.ay < 40 ? 2.2 : 0), cd: [2.8, 3.6], run: (K) => club(K) },
        sweep: { w: (c) => (c.d < 100 && c.ay < 40 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => K.strike({ tele: 0.6, dash: 60, fw: 96, fh: 50, back: -20, mult: 1.3, knock: 2, fx: "heavy", tint: BC, recT: 0.9 }) },
        cage: {
          w: (c) => (c.d < 70 && c.ay < 40 ? 1.2 : 0), cd: [6, 8],
          *run(K) { const hit = yield* K.strike({ tele: 0.6, wind: "grab", atk: "grab", fw: 50, fh: 50, mult: 0.5, knock: 0, recT: 0.05 }); if (!hit) return void (yield 0.8); yield* grabHold(e, K, { up: 50, el: "fire", st: BURN(0.03, 1), tag: "cageHit" }); yield 0.7; },
        },
        roar: { w: (c) => (c.d < 140 ? 1 : 0), cd: [8, 10], run: (K) => roar(K) },
        raise: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "roar", col: BC }))) return; yield* K.summon({ id: "bd_spine", n: 2, max: 3, dx: 50, col: BC, tele: 0 }); } },
        bone: { w: (c) => (c.d > 120 && c.d < 300 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, wind: "grab", atk: "atk", sprite: "p_bigrock", g: 500, mult: 0.8, tint: BC, radius: 9, chunk: BC, recT: 0.6 }) },
        knee: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.area({ tele: 0.4, r: 50, h: 30, fwd: -20, mult: 0.9, knock: 1.6, tint: BC, dust: BN, recT: 0.6 }) },
      },
      react: { behind: "knee", spam: "sweep" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.open = 1; K.A.play("roar"), K.A.sound("bossRoar", 0.8); glowOn(e, EC, 99); e.host.fx.burst("chunk", e.cx, e.cy, 12, BC); yield 0.9; } },
      *low(K) { yield* roar(K, 0.7); yield* club(K, { tele: 0.5, recT: 0.12 }); yield* club(K, { tele: 0.45, recT: 2 }); },
    });
  },
});

// ════ 시체 구더기 ════ 약한 근접 — 무리의 졸개
//   꿈틀 물기 0.4 (독) · ★썩은 즙 뱉기 0.45 (독 웅덩이) · ★몸 부풀려 터지기: 체력 30% → 0.8 예고 뒤 터짐 (독, 스스로 죽음) · 기어 들이받기 0.4
register("bd_maggot", {
  ...X.pxMaggot, speed: 30, sight: 180, atkMul: 0.8,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [20, 50], seen: "wind", idle: { speed: 10, range: 40 },
      moves: {
        bite: { w: (c) => (c.d < 36 && c.ay < 20 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.4, fw: 24, fh: 16, mult: 0.7, st: POIS(0.05, 2), knock: 0.6, recT: 0.5 }) },
        spit: { w: (c) => (c.d > 40 && c.d < 180 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "sl_glob", g: 500, mult: 0.4, st: POIS(0.05, 2), tint: GC, scale: 0.6, recT: 0.5, onLand: (x, y) => K.A.zone(x, y, 22, 3, 0.04, { el: "poison", st: POIS(0.03, 1), kind: "slime" }) }) },
        butt: { w: (c) => (c.d > 30 && c.d < 100 && c.ay < 20 ? 1.2 : 0), cd: [3, 4], run: (K) => K.rush({ tele: 0.4, v: 160, dur: 0.6, mult: 0.6, knock: 1, fw: 18, fh: 14, stun: !1, recT: 0.5 }) },
      },
      *low(K) {
        K.A.stop(1), K.A.tele(0.8), glowOn(e, GC, 1);
        for (let t = 0; t < 0.8; t += DT) (K.A.play("hurt"), e.sprite?.setScale?.(1 + t * 0.3), yield 0);
        e.sprite?.setScale?.(1);
        yield* K.area({ tele: 0, r: 46, h: 40, mult: 1, el: "poison", st: POIS(0.08, 2.5), knock: 1.4, tint: GC, dust: GC, sound: "explosion", recT: 0 });
        K.A.zone(e.cx, groundY(e, e.cx), 40, 4, 0.04, { el: "poison", st: POIS(0.03, 1), kind: "slime" });
        e.hp = 0, e.die?.();
      },
    });
  },
});

// ════ 구울 ════ 빠른 근접 — 덮친 뒤가 빈틈
//   ★네 발 덮치기: 웅크림(0.45) → 길게 뛰어 덮침 · 갈고리 손톱 두 번 0.36/0.3 (출혈) · ★피 빨기: 덮쳐 맞으면 물어뜯으며 체력 회복 (구르면 떨어짐) · 시체 먹기: 멀면 멈춰 뜯어 먹음 → 체력 조금 (빈틈)
//   30%: 덮치기 → 할퀴기 → 덮치기
register("bd_ghoul", {
  ...X.pxGhoul, speed: 84, sight: 260, atkMul: 1,
  *brain(e, A) {
    const claws = function* (K, end = 0.5) { yield* K.strike({ tele: 0.36, fw: 34, fh: 26, mult: 0.5, st: BLEED(0.03, 1), knock: 0.1, fx: "slash", tint: 0xa04040, recT: 0.06 }); yield* K.strike({ tele: 0.3, fw: 34, fh: 26, mult: 0.6, st: BLEED(0.03, 1), knock: 1.1, fx: "slash", tint: 0xa04040, recT: end }); };
    const leap = (K, o = {}) => K.pounce({ tele: 0.45, crouch: "wind", air: "leap", land: "atk", vy: 340, r: 30, mult: 0.9, knock: 0.4, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [40, 90], seen: "leap", idle: { speed: 18, range: 50, anim: "feed" },
      moves: {
        leap: { w: (c) => (c.d > 50 && c.d < 200 ? 2 : 0), cd: [3, 4], run: (K) => leap(K) },
        claws: { w: (c) => (c.d < 50 && c.ay < 30 ? 2.2 : 0), cd: [2, 2.8], run: (K) => claws(K) },
        suck: {
          w: (c) => (c.d < 40 && c.ay < 24 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.45, dash: 120, fw: 26, fh: 26, mult: 0.4, knock: 0, recT: 0.05 });
            if (!hit) return void (yield 0.6);
            used(e, "suckHit");
            let z = 0;
            for (let t = 0; t < 1 && !K.A.p.dead; t += DT) { if (K.A.p.iframes > 0 && t > 0.2) break; K.A.p.body.vx = 0; (z -= DT) <= 0 && ((z = 0.3), e.hit(0.2, !1, "phys", void 0, 0), (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03)), e.host.fx.burst("glow", e.cx, e.cy, 3, 0xc03030)); K.A.play("feed"); yield 0; }
            K.A.p.body.vx = e.facing * 160;
            yield 0.5;
          },
        },
        feed: { w: (c) => (c.d > 180 && e.hp < e.maxHp ? 0.8 : 0), cd: [7, 9], *run(K) { K.A.stop(1); for (let t = 0; t < 1.2; t += DT) (K.A.play("feed"), (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.04 * DT)), yield 0); } },
      },
      *low(K) { yield* leap(K, { recT: 0.1 }); yield* claws(K, 0.1); e.facing = dirTo(K.A); yield* leap(K, { tele: 0.35 }); },
    });
  },
});

// ════ 부패 쉬파리 ════ 비행 — 배가 부풀면 비켜라
//   ★내리꽂기: 0.45 → 사선으로 내리꽂음 (독) · ★독 구름 떨구기: 배를 짜(0.5) → 떨어진 자리에 독 구름 · 윙윙 맴돌며 물기 0.35 · 알 뿌리기 셋 0.5 (구더기 웅덩이)
//   반응: 붙으면 위로 · 30%: 내리꽂기 셋
register("bd_bloatfly", {
  ...X.pxBloatfly, speed: 70, sight: 260, atkMul: 0.8,
  *brain(e, A) {
    const dive = (K, o = {}) => K.plunge({ tele: 0.45, v: 300, mult: 0.8, st: POIS(0.05, 2), el: "poison", stuckT: 0.5, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [60, 120], alt: 70, seen: "wind", idle: { rx: 30, ry: 10, speed: 30 },
      moves: {
        dive: { w: (c) => (c.d < 160 ? 2 : 0), cd: [3, 4], run: (K) => dive(K) },
        cloud: { w: (c) => (c.d < 100 ? 1.6 : 0), cd: [4, 5], kind: "ranged", *run(K) { K.A.flyTo(K.A.p.cx, K.A.p.body.y - 80, 120); yield 0.3; K.A.stop(1), K.A.tele(0.5), K.A.play("wind"); yield 0.5; K.A.shoot({ sprite: "sl_glob", speed: 0, gravity: 500, life: 2, radius: 6 }, e.cx, e.cy + 6, Math.PI / 2, 0.5, { el: "poison", st: POIS(0.05, 2), opts: { tint: GC, onDone: (pr) => A.zone(pr.x, pr.y, 40, 3.5, 0.05, { el: "poison", st: POIS(0.04, 1), kind: "gas" }) } }); yield 0.6; } },
        bite: { w: (c) => (c.d < 40 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.35, fw: 26, fh: 26, mult: 0.6, st: POIS(0.04, 1.5), knock: 0.6, recT: 0.5 }) },
        eggs: { w: (c) => (c.d < 220 ? 1 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, sprite: "sl_glob", g: 500, n: 3, gap: 0.1, spread: 60, mult: 0.2, tint: 0xf0f0d0, scale: 0.4, recT: 0.5, onLand: (x, y) => K.A.zone(x, y, 18, 3, 0.04, { el: "poison", st: POIS(0.03, 1), kind: "slime" }) }) },
      },
      *low(K) { for (let k = 0; k < 3; k++) yield* dive(K, { tele: k ? 0.35 : 0.45, stuckT: k < 2 ? 0.1 : 0.6 }); },
    });
  },
});

// ════ [정예] 무덤지기 거인 ════ 거구 — 등롱이 빛나면 옆으로
//   ★무덤 삽 내려찍기: 0.65 → 땅울림 · 삽으로 흙·뼈 퍼 던지기 0.5 (셋) · ★해골 등롱 도깨비불: 들어 올림(0.6) → 부채꼴 다섯 (독불) · 땅 파 구울 부르기 0.9 끊김
//   ★무덤 파기: 내 발밑을 파 구덩이(0.6) → 빠지면 묶임 · 삽자루 밀치기 0.4
//   반응 2: 등 뒤엔 삽자루 · 시전엔 도깨비불 · 자세(50%): ★등롱이 깨져 불이 번짐, 찍은 자리에 독불 웅덩이 · 30%: 구덩이 셋 → 내려찍기 → 2초 숨참
register("bd_keeper", {
  ...X.pxKeeper, speed: 36, sight: 320, atkMul: 1.9, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem, WC = 0x90ff90;
    const shovel = (K, o = {}) => K.area({ tele: 0.65, r: 46, fwd: 40, h: 40, mult: 1.5, shake: 3, tint: BC, dust: BN, recT: 1, after: function* (h, x) { M.broke && K.A.zone(x, groundY(e, x), 50, 3, 0.05, { el: "poison", st: POIS(0.05, 2), kind: "fire" }); }, ...o });
    const wisps = (K, o = {}) => K.volley({ tele: 0.6, wind: "lamp", atk: "lamp", sprite: "p_orb", fan: 5, spread: 0.2, speed: 190, mult: 0.45, el: "poison", st: POIS(0.04, 1.5), tint: WC, scale: 0.7, recT: 0.6, ...o });
    const pit = function* (K, o = {}) {
      const x = o.x ?? K.A.p.cx, gy = groundY(e, x);
      K.A.play("dig"), K.A.tele(o.tele ?? 0.6, { bar: [x, 40] });
      for (let t = 0; t < (o.tele ?? 0.6); t += DT) (Math.random() < 0.5 && e.host.fx.burst("dust", x + (Math.random() - 0.5) * 40, gy - 2, 1, BN), yield 0);
      K.A.sound("thud", 0.7), e.host.fx.burst("dust", x, gy - 2, 10, BN);
      yield* window(e, () => [x - 20, gy - 30, 40, 30], () => e.hit(0.5, !1, "phys", STUN(0.8), 0), 0.14);
    };
    yield* duel(e, A, {
      keep: [40, 110], seen: "lamp", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        shovel: { w: (c) => (c.d < 100 && c.ay < 40 ? 2.2 : 0), cd: [2.8, 3.6], run: (K) => shovel(K) },
        fling: { w: (c) => (c.d > 80 && c.d < 280 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, wind: "dig", atk: "atk", sprite: "p_rock", g: 520, n: 3, gap: 0.08, spread: 50, mult: 0.5, tint: BN, recT: 0.6 }) },
        wisps: { w: (c) => (c.d < 280 ? 1.6 : 0), cd: [4, 5], kind: "ranged", run: (K) => wisps(K) },
        ghouls: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "dig", col: BN }))) return; yield* K.summon({ id: "bd_ghoul", n: 1, max: 2, dx: 60, anim: "dig", col: BN, tele: 0 }); } },
        pit: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged", *run(K) { yield* pit(K); yield 0.6; } },
        butt: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 34, back: -36, mult: 0.8, knock: 1.6, recT: 0.6 }) },
      },
      react: { behind: "butt", cast: "wisps" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.broke = 1; K.A.play("lamp"), K.A.sound("breakHit", 0.8); glowOn(e, WC, 99); e.host.fx.burst("glow", e.cx, e.cy, 14, WC); yield 0.9; } },
      *low(K) { const p = K.A.p.cx; for (let k = 0; k < 3; k++) yield* pit(K, { x: p + (k - 1) * 50, tele: k ? 0.3 : 0.6 }); yield* shovel(K, { tele: 0.5, recT: 2 }); },
    });
  },
});
