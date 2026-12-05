// 스포어캡 몬스터 12종 행동 (그림은 px_sc.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_sc.js";
import { DT, POIS, STUN, CHILL, dirTo, groundY, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const SPORE = 0xb8f0d8, PINK = 0xf0a0e0, CAPC = 0x9a5a8a, STEMC = 0xd8ccb0;
// 포자 구름: 바닥에 독 웅덩이 + 피어오르는 포자 알갱이
const cloud = (e, A, x, w = 50, dur = 2.6) => {
  const gy = groundY(e, x);
  A.zone(x, gy, w, dur, 0.05, { el: "poison", st: POIS(0.1, 2.5), kind: "slime" });
  for (let k = 0; k < 10; k++) e.host.fx.burst("glow", x + (Math.random() - 0.5) * w, gy - 6 - Math.random() * 30, 1, k % 2 ? SPORE : PINK);
};
// 한 번 맞히는 판정 창
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 땅 표시 → 터짐 (여러 자리)
function* marks(e, A, xs, o = {}) {
  for (const x of xs) A.tele(o.tele ?? 0.7, { bar: [x, o.w ?? 50] });
  for (let t = 0; t < (o.tele ?? 0.7); t += DT) (Math.random() < 0.5 && e.host.fx.burst("glow", xs[Math.floor(Math.random() * xs.length)] + (Math.random() - 0.5) * 30, groundY(e, xs[0]) - 4, 1, o.col ?? SPORE), yield 0);
  A.sound(o.sound ?? "splat", 0.7), A.shake(1);
  let hit = !1;
  for (let t = 0; t < 0.12; t += DT) {
    for (const x of xs) !hit && e.playerInRect(x - (o.w ?? 50) / 2, groundY(e, x) - (o.h ?? 60), o.w ?? 50, o.h ?? 60) && ((hit = !0), e.hit(o.mult ?? 0.8, !1, o.el ?? "poison", o.st ?? POIS(0.12, 3), 0.3));
    yield 0;
  }
  for (const x of xs) o.cloud !== !1 && cloud(e, A, x, o.w ?? 50, o.dur ?? 2.4);
  return hit;
}

// ════ 퍼프볼 ════ 몸 터뜨리기 — 부풀면 물러나라
//   ★퍽 터뜨림: 0.6 부풀었다 둘레 포자(구름 남김) · 통통 박치기 0.36/0.4/0.4 · 포자 재채기(앞 짧게) 0.4/0.12 · ★굴러 와 터짐: 0.5 웅크려 굴러와서 터짐
//   맞으면 작은 포자 · 30%: 크게 부풀어 0.9 → 두 배 둘레로 터져 쓰러짐
register("sc_puff", {
  ...X.pxPuff, speed: 34, sight: 200, atkMul: 0.7,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && e.host.time.now - (M.puffAt ?? 0) > 900) (M.puffAt = e.host.time.now), e.host.fx.burst("glow", e.cx, e.cy, 4, SPORE);
    return dmg;
  },
  *brain(e, A) {
    const pop = (K, o = {}) => K.area({ tele: 0.6, r: 40, h: 50, mult: 0.7, el: "poison", st: POIS(0.12, 3), tint: SPORE, dust: PINK, shake: 1, sound: "splat", recT: 0.8, after: function* (h, x) { cloud(e, K.A, x, 60, 2.2); }, ...o });
    yield* duel(e, A, {
      keep: [0, 30], seen: "wind", idle: { speed: 14, range: 40 },
      moves: {
        pop: { w: (c) => (c.d < 50 && c.ay < 30 ? 2.2 : 0), cd: [2.8, 3.6], run: (K) => pop(K) },
        bump: { w: (c) => (c.d < 70 && c.ay < 24 ? 1.8 : 0), cd: [1.6, 2.2], run: (K) => K.pounce({ tele: 0.36, vy: 220, r: 18, mult: 0.6, recT: 0.4 }) },
        sneeze: { w: (c) => (c.d < 70 && c.ay < 24 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.4, fw: 46, fh: 22, mult: 0.5, el: "poison", st: POIS(0.08, 2), knock: 0.4, sound: "splat", tint: SPORE, recT: 0.5 }) },
        roll: { w: (c) => (c.d > 50 && c.d < 170 && c.ay < 24 ? 1.2 : 0), cd: [4, 5], *run(K) { const r = yield* K.rush({ tele: 0.5, v: 200, dur: 0.7, mult: 0.5, knock: 0.6, fw: 18, fh: 18, stun: !1, recT: 0.05 }); r !== "broken" && (yield* pop(K, { tele: 0.4 })); } },
      },
      *low(K) { yield* pop(K, { tele: 0.9, r: 80, mult: 1.1, recT: 1.4 }); },
    });
  },
});

// ════ 포자 민달팽이 ════ 느림보 원거리 — 자국을 밟지 마라
//   ★끈적 자국: 지나간 자리에 독 웅덩이 · 독액 덩이 던지기 0.4/—/0.6 (땅에 구름) · 몸 늘여 물기 0.4/0.12/0.5 · ★껍질 숨기: 1.2초 0.3배
//   반응: 3타 연속이면 껍질 · 30%: 사방으로 독액 셋
register("sc_slug", {
  ...X.pxSporeSlug, speed: 22, sight: 220, atkMul: 0.8,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return e.host.time.now < (M?.shellT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const glob = (K, o = {}) => K.toss({ tele: 0.4, sprite: "sl_glob", g: 520, mult: 0.7, el: "poison", st: POIS(0.12, 3), scale: 0.8, chunk: 0xa898c0, sound: "splat", foes: !1, onLand: (x) => cloud(e, K.A, x, 40, 2), recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [70, 140], seen: "wind", idle: { speed: 10, range: 40 },
      moves: {
        glob: { w: (c) => (c.d > 40 && c.d < 240 ? 2.2 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => glob(K) },
        bite: { w: (c) => (c.d < 50 && c.ay < 24 ? 2 : 0), cd: [1.6, 2.2], run: (K) => K.strike({ tele: 0.4, dash: 60, fw: 34, fh: 14, mult: 0.8, knock: 0.6, el: "poison", st: POIS(0.1, 2), fx: "slash", tint: 0xa898c0, sound: "splat", recT: 0.5 }) },
        trail: {
          w: (c) => (c.d < 160 ? 1 : 0), cd: [4, 5],
          *run(K) {
            K.A.play("move");
            const d = -dirTo(K.A);
            for (let t = 0; t < 1; t += DT) (e.body.vx = d * 50, Math.floor(t / 0.25) !== Math.floor((t - DT) / 0.25) && K.A.zone(e.cx, groundY(e, e.cx), 26, 3.5, 0.03, { el: "poison", st: POIS(0.08, 2), kind: "slime" }), yield 0);
            K.A.stop(1);
          },
        },
        shell: { w: () => 0, cd: [4, 5], *run(K) { M.shellT = e.host.time.now + 1200; K.A.stop(1), K.A.play("hurt"), K.A.sound("block", 0.4); yield 1.2; } },
      },
      react: { spam: "shell" }, reactCd: [3.5, 4.5],
      *low(K) { yield* glob(K, { n: 3, gap: 0.15, spread: 120, recT: 0.8 }); },
    });
  },
});

// ════ 갓 꼬마병사 ════ 방패 근접 — 방패 뒤를 노려라
//   ★껍질 방패: 들고 다니며 앞쪽을 막음 · 잔가지 창 찌르기 0.4/0.12/0.6 (방패 내림) · 방패 밀치기 0.36/0.12/0.6 · 창 세 번 찌르기 0.45 (셋째 멀리)
//   반응: 등 뒤엔 돌아 찌르기 · 30%: ★방패를 던짐 (돌아오지 않음, 그 뒤 방패 없음)
register("sc_capling", {
  ...X.pxCapling, speed: 50, sight: 230, atkMul: 0.9,
  blocks(e, S) {
    const M = e.fz?.mem;
    return !!M && !M.noShield && e.host.time.now > (M.openT ?? 0) && e.stunT <= 0 && S.dir === -e.facing && !S.pierceShield;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const open = (o) => (K) => ((M.openT = e.host.time.now + 1400), K.strike(o));
    yield* duel(e, A, {
      keep: [30, 50], seen: "wind", idle: { speed: 18 },
      get stance() { return M.noShield ? "idle" : "guard"; },
      moves: {
        poke: { w: (c) => (c.d < 60 && c.ay < 24 ? 2.4 : 0), cd: [1.4, 2], run: open({ tele: 0.4, dash: 110, fw: 36, fh: 14, mult: 0.9, knock: 1, fx: "slash", tint: STEMC, recT: 0.6 }) },
        bash: { w: (c) => (!M.noShield && c.d < 40 && c.ay < 24 ? 1.6 : 0), cd: [2.6, 3.4], run: (K) => K.strike({ wind: "guard", atk: "guard", tele: 0.36, dash: 140, fw: 24, fh: 22, mult: 0.6, st: STUN(0.4), knock: 1.6, sound: "block", recT: 0.6 }) },
        triple: {
          w: (c) => (c.d < 80 && c.ay < 24 ? 1.2 : 0), cd: [4, 5],
          *run(K) {
            M.openT = e.host.time.now + 2200;
            yield* K.strike({ tele: 0.45, dash: 60, fw: 34, fh: 14, mult: 0.6, knock: 0.3, recT: 0.12 });
            yield* K.strike({ tele: 0.32, dash: 60, fw: 34, fh: 14, mult: 0.6, knock: 0.3, recT: 0.12 });
            yield* K.strike({ tele: 0.4, dash: 200, fw: 44, fh: 14, mult: 0.9, knock: 1.4, fx: "slash", tint: STEMC, recT: 0.8 });
          },
        },
        turn: { w: () => 0, cd: [2, 3], run: open({ tele: 0.36, fw: 34, fh: 16, mult: 0.8, knock: 1, recT: 0.6 }) },
      },
      react: { behind: "turn" },
      *low(K) {
        if (M.noShield) return;
        yield* K.volley({ tele: 0.5, wind: "guard", sprite: "p_bigrock", speed: 260, mult: 0.8, st: STUN(0.5), tint: 0x8a6038, scale: 0.9, recT: 0.6 });
        M.noShield = 1;
      },
    });
  },
});

// ════ [정예] 거대 버섯 어미 ════ 버티기 거구 — 구름 사이로
//   갓 내려찍기 0.6/0.1/1.0 (앞에 구름) · ★포자 세 곳: 내 둘레 세 자리 표시 0.8 → 독 구름 · 퍼프볼 낳기 0.9 끊김 · 몸 흔들기(둘레 포자) 0.5/0.1/0.8
//   ★뿌리 내리기: 1.5초 땅에 뿌리를 내려 둘레 구름 위에서 회복(구름을 밟으면 끊김 없음, 때려서 끊어라 — 맞으면 끊김) · 갓 들이받기 돌진 0.6
//   반응 2: 등 뒤엔 몸 흔들기 · 3타 연속이면 몸 흔들기 · 자세(50%): ★갓이 갈라져 포자 자리가 다섯 · 30%: 포자 자리 두 번 + 내려찍기 → 2초 숨참
register("sc_matriarch", {
  ...X.pxMatriarch, speed: 26, sight: 280, atkMul: 1.6, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const slam = (K, o = {}) => K.area({ tele: 0.6, r: 56, fwd: 26, h: 34, mult: 1.5, shake: 3, tint: PINK, dust: 0xb8a8b8, recT: 1, after: function* () { cloud(e, K.A, e.cx + e.facing * 30, 50, 2); }, ...o });
    const spots = function* (K, tl = 0.8) {
      K.A.face(), K.A.stop(1), K.A.play("puff");
      const p = K.A.p.cx, xs = M.split ? [-120, -60, 0, 60, 120].map((d) => p + d) : [p - 60, p, p + 60];
      yield* marks(e, K.A, xs, { tele: tl, mult: 0.8, dur: 2.6 });
      K.A.play("rec");
      yield 0.6;
    };
    yield* duel(e, A, {
      keep: [0, 56], seen: "puff", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        slam: { w: (c) => (c.d < 80 && c.ay < 44 ? 2.2 : 0), cd: [2.2, 3], run: (K) => slam(K) },
        spots: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [4, 5.5], kind: "ranged", run: (K) => spots(K) },
        brood: { w: () => (allies(e, 200).length < 2 ? 1 : 0), cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "puff", col: SPORE }))) return; yield* K.summon({ id: "sc_puff", n: 2, max: 3, dx: 40, anim: "puff", col: SPORE, tele: 0 }); } },
        shake: { w: (c) => (c.d < 60 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.area({ wind: "puff", atk: "puff", tele: 0.5, r: 60, h: 60, mult: 0.9, el: "poison", st: POIS(0.1, 2.5), knock: 1.4, tint: SPORE, dust: PINK, sound: "splat", shake: 1, recT: 0.8 }) },
        root: {
          w: (c) => (c.hp < 0.7 && c.d > 70 ? 0.9 : 0), cd: [9, 12], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 0.5, anim: "puff", col: 0x8ad070 }))) return;
            const n0 = e._hitLog?.length ?? 0;
            K.A.sound("buff", 0.4);
            for (let t = 0; t < 1.5 && (e._hitLog?.length ?? 0) === n0; t += 0.25) (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.02), e.host.fx.burst("glow", e.cx, e.body.y - 4, 3, 0x8ad070), yield 0.25);
          },
        },
        ram: { w: (c) => (c.d > 80 && c.d < 220 && c.ay < 30 ? 1 : 0), cd: [5, 6.5], run: (K) => K.rush({ tele: 0.6, v: 240, dur: 0.9, mult: 1.2, knock: 1.8, fw: 30, fh: 34, stunT: 1.4, dust: 0xb8a8b8, recT: 0.8 }) },
      },
      react: { behind: "shake", spam: "shake" }, reactCd: [3.5, 4.5],
      posture: { at: 0.5, *run(K) { M.split = 1; K.A.play("puff"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.body.y - 40, 14, CAPC); yield 0.9; } },
      *low(K) { yield* spots(K, 0.7); yield* spots(K, 0.6); yield* slam(K, { recT: 2 }); },
    });
  },
});

// ════ 갓 딱정벌레 ════ 돌격 — 긁는 소리를 들어라
//   ★땅 긁고 뿔 돌진 0.6 (벽에 박으면 어지러움) · 뿔로 떠올리기 0.4/0.12/0.6 · 갓 가루 털기(둘레 포자) 0.45/0.1/0.6 · 짧은 뛰어 덮치기 0.4
//   반응: 등 뒤엔 가루 털기 · 30%: 돌진 왕복 둘
register("sc_beetle", {
  ...X.pxCapBeetle, speed: 56, sight: 240, atkMul: 1, heavy: 0.5,
  *brain(e, A) {
    const charge = (K, o = {}) => K.rush({ tele: 0.6, v: 290, dur: 1, mult: 1.1, knock: 1.8, fw: 24, fh: 20, stunT: 1.3, dust: 0x9a8a7a, recT: 0.7, ...o });
    yield* duel(e, A, {
      keep: [50, 100], seen: "wind", idle: { speed: 18 },
      moves: {
        charge: { w: (c) => (c.d < 230 && c.ay < 26 ? 2.4 : 0), cd: [2.8, 3.6], run: (K) => charge(K) },
        toss: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.4, dash: 90, fw: 28, fh: 20, mult: 0.9, up: 340, knock: 0.5, fx: "heavy", tint: CAPC, recT: 0.6 }) },
        dust: { w: (c) => (c.d < 60 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.45, r: 46, h: 40, mult: 0.6, el: "poison", st: POIS(0.08, 2), knock: 0.8, tint: SPORE, dust: PINK, sound: "splat", shake: 1, recT: 0.6 }) },
        hop: { w: (c) => (c.d > 40 && c.d < 120 ? 1.2 : 0), cd: [3, 4], run: (K) => K.pounce({ tele: 0.4, vy: 260, r: 22, mult: 0.9, recT: 0.6 }) },
      },
      react: { behind: "dust" },
      *low(K) { yield* charge(K, { stun: !1, recT: 0.1 }); e.facing = dirTo(K.A); yield* charge(K, { tele: 0.45 }); },
    });
  },
});

// ════ 포자 정령 ════ 원거리(비행) — 알이 터지기 전에
//   ★포자 알 셋: 느리게 떠가다 땅에 닿으면 구름 0.45/—/0.6 · 부풀어 뿜기(가까이) 0.5/0.1 · 포자 줄기(빠른 셋) 0.4/—/0.5 · ★포자 커튼: 내 위에 표시 0.7 → 포자가 비처럼
//   반응: 붙으면 뿜기 · 30%: 터지며 사방 포자 여덟
register("sc_spore", {
  ...X.pxSpore, speed: 60, sight: 260, atkMul: 0.8, altCap: 110,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [110, 160], alt: 50, seen: "wind", idle: { rx: 40, ry: 14, speed: 30 },
      moves: {
        eggs: { w: (c) => (c.d < 260 ? 2 : 0), cd: [2.8, 3.6], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "p_orb", g: 300, n: 3, gap: 0.18, spread: 90, mult: 0.5, el: "poison", st: POIS(0.08, 2), tint: SPORE, scale: 0.9, chunk: SPORE, foes: !1, onLand: (x) => cloud(e, K.A, x, 36, 1.8), recT: 0.6 }) },
        puff: { w: (c) => (c.d < 60 ? 1.6 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.5, r: 50, h: 80, mult: 0.7, el: "poison", st: POIS(0.1, 2.5), knock: 1, tint: SPORE, dust: PINK, sound: "splat", shake: 1, recT: 0.6 }) },
        stream: { w: (c) => (c.d < 240 ? 1.4 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_orb", n: 3, gaps: [0.14], speed: 220, mult: 0.35, el: "poison", tint: PINK, scale: 0.6, recT: 0.5 }) },
        curtain: {
          w: (c) => (c.d < 200 ? 1 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) { K.A.stop(1), K.A.play("wind"); yield* marks(e, K.A, [K.A.p.cx], { tele: 0.7, w: 70, h: 160, mult: 0.6, dur: 1.8 }); yield 0.5; },
        },
      },
      react: { close: "puff" }, closeD: 34, reactCd: [3, 4],
      *low(K) { K.A.tele(0.5), K.A.play("wind"); yield 0.5; K.A.sound("splat", 0.7); for (let k = 0; k < 8; k++) K.A.shoot({ sprite: "p_orb", speed: 150, life: 1.4, radius: 5 }, e.cx, e.cy, (k / 8) * Math.PI * 2, 0.35, { el: "poison", st: POIS(0.06, 2), opts: { scale: 0.7, tint: SPORE } }); yield 0.7; },
    });
  },
});

// ════ 독버섯 개구리 ════ 뛰는 것 — 혀 끝을 피하라
//   ★혀 당기기: 길게 뻗어 맞으면 끌려옴(독) 0.4/0.1/0.6 · 덮치듯 뛰어오르기 0.32 · 독 침 뱉기 0.4/—/0.5 · ★배 부풀려 울기: 0.6 → 둘레 음파(밀어냄)
//   반응: 3타 연속이면 뒤로 뛰기 · 30%: 높이 뛰어 내리찍기 둘
register("sc_frog", {
  ...X.pxFrog, speed: 70, sight: 240, atkMul: 0.8,
  *brain(e, A) {
    const slam = (K, o = {}) => K.pounce({ tele: 0.4, vy: 360, r: 30, mult: 1, recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [60, 110], seen: "wind", idle: { speed: 20 },
      moves: {
        tongue: {
          w: (c) => (c.d > 40 && c.d < 130 && c.ay < 30 ? 2.2 : 0), cd: [2.6, 3.4],
          *run(K) {
            K.A.face(), K.A.stop(1), K.A.tele(0.4, { bar: [e.cx + e.facing * 60, 120] });
            yield K.A.once("wind");
            K.A.once("atk"), K.A.sound("swing", 0.5);
            const hit = yield* window(e, () => [e.cx + (e.facing > 0 ? 0 : -130), e.body.y - 26, 130, 22], () => e.hit(0.6, !1, "poison", POIS(0.1, 2.5), 0), 0.1);
            hit && ((K.A.p.body.vx = -e.facing * 320), (K.A.p.body.vy = -120));
            K.A.play("rec");
            yield 0.6;
          },
        },
        leap: { w: (c) => (c.d < 110 ? 2 : 0), cd: [1.8, 2.6], run: (K) => slam(K, { tele: 0.32, vy: 280, r: 20, mult: 0.8 }) },
        spit: { w: (c) => (c.d > 60 && c.d < 240 ? 1.4 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "sl_glob", speed: 240, mult: 0.5, el: "poison", st: POIS(0.1, 2), scale: 0.6, recT: 0.5 }) },
        croak: { w: (c) => (c.d < 80 ? 1.2 : 0), cd: [4, 5], run: (K) => K.area({ tele: 0.6, r: 60, h: 50, mult: 0.5, knock: 2.2, tint: SPORE, sound: "splat", shake: 1, recT: 0.6 }) },
      },
      react: { spam: "hopBack" }, reactCd: [3, 4],
      *low(K) { yield* slam(K, { vy: 420, recT: 0.12 }); yield* slam(K, { vy: 420, tele: 0.36 }); },
    });
  },
});

// ════ [정예] 버섯 마녀 ════ 원거리 거구 — 솥이 끓으면 움직여라
//   독 화살 셋 0.5/—/0.6 · ★솥 휘젓기 → 약병 셋 던짐(웅덩이) 0.6 · 개구리 부르기 0.9 끊김 · ★약 마시기: 0.8 끊김 → 3초 빨라지고 공격이 독 두 배
//   지팡이 휘두르기 0.45/0.12/0.6 · ★버섯 가시 줄: 내 발밑으로 버섯이 셋 솟음 0.5
//   반응 2: 붙으면 지팡이 · 시전엔 독 화살 · 자세(50%): ★솥을 엎어 둘레가 독 웅덩이, 약병이 다섯 · 30%: 약병 두 번 + 가시 줄 → 2초 숨참
register("sc_witch", {
  ...X.pxWitch, speed: 40, sight: 300, atkMul: 1.6,
  *brain(e, A) {
    const M = e.fz.mem;
    const hot = () => e.host.time.now < (M.brewT ?? 0);
    const bolts = (K, o = {}) => K.volley({ tele: 0.5, sprite: "p_thorn", n: 3, gaps: [0.16], speed: 260, mult: 0.55, el: "poison", st: POIS(hot() ? 0.2 : 0.1, 2.5), tint: 0xa0e060, recT: 0.6, ...o });
    const bottles = (K, o = {}) => K.toss({ tele: 0.6, wind: "brew", atk: "atk", sprite: "sl_glob", n: M.spill ? 5 : 3, gap: 0.14, spread: 140, mult: 0.6, el: "poison", st: POIS(0.1, 2.5), tint: 0x80d060, chunk: 0x80d060, sound: "splat", foes: !1, onLand: (x) => cloud(e, K.A, x, 44, 2.4), recT: 0.6, ...o });
    const shrooms = (K) => K.spike({ tele: 0.5, n: 3, gap: 0.22, h: 40, w: 22, mult: 0.8, el: "poison", st: POIS(0.1, 2), col: CAPC, tellC: PINK });
    yield* duel(e, A, {
      keep: [120, 170], seen: "brew", seenSound: "magic", idle: { speed: 12, range: 40 },
      air: !0, moves: {
        bolts: { w: (c) => (c.d < 300 ? 2 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => bolts(K) },
        bottles: { w: (c) => (c.d < 280 ? 1.8 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => bottles(K) },
        call: { w: () => (allies(e, 200).length < 2 ? 0.9 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "brew", col: SPORE }))) return; yield* K.summon({ id: "sc_frog", n: 2, max: 3, dx: 40, anim: "brew", col: SPORE, tele: 0 }); } },
        drink: { w: () => (hot() ? 0 : 0.9), cd: [9, 12], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "brew", col: 0x80d060 }))) return; M.brewT = e.host.time.now + 3000; e._rallyT = e.host.time.now + 3000; K.A.sound("buff", 0.6), e.host.fx.burst("glow", e.cx, e.cy, 12, 0x80d060); } },
        staff: { w: (c) => (c.d < 50 && c.ay < 40 ? 1.6 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.45, fw: 36, fh: 30, mult: 1, knock: 1.6, fx: "heavy", tint: PINK, recT: 0.6 }) },
        shrooms: { w: (c) => (c.d < 260 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged", run: shrooms },
      },
      react: { close: "staff", cast: "bolts" }, closeD: 40, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.spill = 1; K.A.play("brew"), K.A.sound("splat", 1); for (const d of [-60, 0, 60]) cloud(e, K.A, e.cx + d, 60, 4); yield 0.9; } },
      *low(K) { yield* bottles(K, { recT: 0.1 }); yield* bottles(K, { tele: 0.5, recT: 0.1 }); yield* shrooms(K); K.A.play("hurt"); yield 2; },
    });
  },
});

// ════ 하늘 가오리 ════ 비행 — 꼬리 가시를 읽어라
//   ★꼬리 가시 덮치기: 비스듬히 0.45/—/0.9 (독, 빗나가면 땅에 박힘) · 지느러미 스치기 0.36/0.5 · 날개로 바람 덮기(아래 넓게) 0.5/0.1 · 가시 셋 쏘기 0.45
//   반응: 붙으면 위로 · 30%: 덮치기 셋
register("sc_ray", {
  ...X.pxRay, speed: 110, sight: 280, atkMul: 0.9, altCap: 140,
  *brain(e, A) {
    const sting = (K, o = {}) => K.plunge({ tele: 0.45, v: 380, mult: 1, el: "poison", st: POIS(0.1, 2.5), stuckT: 0.9, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [90, 130], alt: 70, seen: "wind", idle: { rx: 80, ry: 16, speed: 50 },
      moves: {
        sting: { w: (c) => (c.d < 220 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => sting(K) },
        glide: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [2.6, 3.4], run: (K) => K.strafe({ tele: 0.36, v: 340, mult: 0.7 }) },
        smother: {
          w: (c) => (c.d < 90 && c.dy > 0 ? 1.2 : 0), cd: [4, 5],
          *run(K) {
            K.A.face(), K.A.tele(0.5), K.A.play("wind");
            for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 60, e.speed), yield 0);
            K.A.once("atk"), K.A.sound("dash", 0.5), e.host.fx.burst("dust", e.cx, e.body.y + 40, 8, 0xd0e8f0);
            yield* window(e, () => [e.cx - 50, e.body.y, 100, 80], () => e.hit(0.7, !1, "phys", void 0, 1.4), 0.1);
            yield 0.6;
          },
        },
        barbs: { w: (c) => (c.d < 260 ? 1.2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_thorn", fan: 3, spread: 0.25, speed: 230, mult: 0.4, el: "poison", tint: CAPC, recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { yield* sting(K, { stuckT: 0.15 }); yield* sting(K, { tele: 0.36, stuckT: 0.15 }); yield* sting(K, { tele: 0.36 }); },
    });
  },
});

// ════ 포자 해파리 ════ 비행 원거리 — 위를 보라
//   ★포자 비: 내 위로 와서 0.6 오므렸다 방울을 비처럼 · 촉수 휘두르기(아래) 0.4/0.12 (독) · ★촉수 감기: 휘감아 0.8 묶음 0.5 · 방울 셋(느림) 0.45
//   반응: 붙으면 촉수 · 30%: 쪼개져 작은 방울 여섯을 떨굼
register("sc_jelly", {
  ...X.pxSporeJelly, speed: 50, sight: 260, atkMul: 0.8, altCap: 140,
  *brain(e, A) {
    const lash = (K) => K.strike({ tele: 0.4, fw: 40, fh: 40, y: -40, mult: 0.7, el: "poison", st: POIS(0.1, 2), knock: 0.6, fx: "slash", tint: SPORE, recT: 0.5 });
    yield* duel(e, A, {
      fly: !0, keep: [60, 110], alt: 90, seen: "wind", idle: { rx: 30, ry: 12, speed: 20 },
      moves: {
        rain: {
          w: (c) => (c.d < 220 ? 2 : 0), cd: [3.5, 4.5], kind: "ranged",
          *run(K) {
            for (let t = 0; t < 0.6; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 110, e.speed * 2), yield 0);
            K.A.stop(1), K.A.tele(0.6);
            yield K.A.once("wind");
            K.A.once("atk"), K.A.sound("splat", 0.5);
            for (let k = 0; k < 5; k++) (K.A.shoot({ sprite: "sl_glob", speed: 40, gravity: 600, life: 1.2, radius: 5 }, e.cx + (k - 2) * 18, e.body.y + 6, Math.PI / 2, 0.4, { el: "poison", st: POIS(0.08, 2), opts: { scale: 0.6, tint: SPORE } }), yield 0.08);
            yield 0.6;
          },
        },
        lash: { w: (c) => (c.d < 60 && c.ay < 60 ? 2 : 0), cd: [1.8, 2.6], run: lash },
        wrap: { w: (c) => (c.d < 60 && c.ay < 60 ? 1.2 : 0), cd: [4.5, 6], run: (K) => K.strike({ tele: 0.5, fw: 36, fh: 44, y: -40, mult: 0.4, st: STUN(0.8), knock: 0, tint: SPORE, recT: 0.7 }) },
        drops: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_orb", n: 3, gaps: [0.2], speed: 150, mult: 0.4, el: "poison", tint: PINK, scale: 0.7, recT: 0.5 }) },
      },
      react: { close: "lash" }, closeD: 34, reactCd: [2.5, 3.5],
      *low(K) { K.A.tele(0.5), K.A.play("wind"); yield 0.5; K.A.sound("splat", 0.8); for (let k = 0; k < 6; k++) K.A.shoot({ sprite: "sl_glob", speed: 120, gravity: 500, life: 1.4, radius: 5 }, e.cx, e.cy, -Math.PI / 2 + (k - 2.5) * 0.4, 0.4, { el: "poison", opts: { scale: 0.7, tint: SPORE } }); yield 0.7; },
    });
  },
});

// ════ 균사 도깨비불 ════ 원거리(비행) — 실을 끊어라
//   ★균사 실: 묶는 가시 0.55/—/0.6 · 포자 가루 넷(부채) 0.4 · ★실 잇기: 다른 몬스터와 실로 이어 그쪽을 0.6배로 (맞으면 끊김) · 깜빡 옮겨가기 0.35
//   반응: 붙으면 깜빡 · 30%: 둘로 갈라져 작은 불 하나를 부름
register("sc_wisp", {
  ...X.pxMycWisp, speed: 60, sight: 280, atkMul: 0.8, altCap: 110,
  *brain(e, A) {
    const blink = function* (K) {
      K.A.tele(0.35), e.host.fx.burst("glow", e.cx, e.cy, 8, SPORE);
      yield 0.35;
      const d = -dirTo(K.A);
      e.body.x += d * 90, e.body.vx = e.body.vy = 0;
      e.host.fx.burst("glow", e.cx, e.cy, 8, SPORE), K.A.sound("magic", 0.3);
      yield 0.3;
    };
    yield* duel(e, A, {
      fly: !0, keep: [120, 170], alt: 60, seen: "wind", idle: { rx: 40, ry: 16, speed: 30 },
      moves: {
        snare: { w: (c) => (c.d < 240 ? 2 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.55, sprite: "p_thorn", speed: 260, mult: 0.6, el: "earth", st: STUN(0.6), scale: 0.9, recT: 0.6 }) },
        dust: { w: (c) => (c.d < 200 ? 1.8 : 0), cd: [2.2, 3], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_orb", fan: 4, spread: 0.25, speed: 140, mult: 0.45, el: "poison", st: POIS(0.06, 2), scale: 0.6, recT: 0.5 }) },
        link: {
          w: () => (allies(e, 200).length ? 1 : 0), cd: [8, 10], kind: "ranged",
          *run(K) {
            const q = allies(e, 200)[0];
            if (!(yield* K.channel({ tele: 0.6, col: SPORE })) || !q) return;
            K.A.sound("buff", 0.4);
            const n0 = e._hitLog?.length ?? 0;
            for (let t = 0; t < 4 && (e._hitLog?.length ?? 0) === n0 && q.hp > 0; t += 0.2) {
              for (let k = 0; k < 4; k++) e.host.fx.burst("glow", e.cx + (q.cx - e.cx) * (k / 4), e.cy + (q.cy - e.cy) * (k / 4), 1, SPORE);
              q._rallyT = Math.max(q._rallyT ?? 0, e.host.time.now + 300);
              yield 0.2;
            }
          },
        },
        blink: { w: () => 0, cd: [3, 4], kind: "ranged", run: blink },
      },
      react: { close: "blink" }, closeD: 50, reactCd: [2.5, 3.5],
      *low(K) { if (!(yield* K.channel({ tele: 0.6, col: SPORE }))) return; yield* K.summon({ id: "sc_wisp", n: 1, max: 2, dx: 40, col: SPORE, tele: 0 }); },
    });
  },
});

// ════ [정예] 균사 거미 여왕 ════ 돌격 거구 — 그물 사이로
//   엄니 물기 0.45/0.12/0.6 (독) · ★앞다리 들고 덮치기 0.55 · 균사 그물 셋 (느려짐) 0.5/—/0.6 · 도깨비불 부르기 0.9 끊김
//   ★거미줄 천장 매달리기: 위로 올라갔다 내 머리 위로 떨어짐 0.7 표시 · 다리 휩쓸기(둘레) 0.5/0.1/0.8
//   반응 2: 등 뒤엔 다리 휩쓸기 · 3타 연속이면 덮치기 · 자세(50%): ★알주머니가 터져 새끼 거미(=도깨비불) 둘 + 그물이 다섯 · 30%: 덮치기 둘 + 그물 → 2초 숨참
register("sc_queen", {
  ...X.pxSpiderQueen, speed: 60, sight: 300, atkMul: 1.6, heavy: 0.9,
  *brain(e, A) {
    const M = e.fz.mem;
    const leap = (K, o = {}) => K.pounce({ tele: 0.55, vy: 320, r: 34, mult: 1.4, knock: 1.4, recT: 0.8, ...o });
    const web = (K, o = {}) => K.volley({ wind: "spit", atk: "spit", tele: 0.5, sprite: "p_orb", fan: M.sac ? 5 : 3, spread: 0.22, speed: 200, mult: 0.5, el: "poison", st: CHILL(0.5, 2), ox: 30, scale: 1, sound: "splat", recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [0, 50], seen: "wind", seenSound: "bossRoar", idle: { speed: 16, range: 60 },
      moves: {
        bite: { w: (c) => (c.d < 60 && c.ay < 34 ? 2.2 : 0), cd: [1.6, 2.2], run: (K) => K.strike({ tele: 0.45, dash: 140, fw: 38, fh: 26, mult: 1.4, knock: 1.2, el: "poison", st: POIS(0.15, 3), fx: "heavy", tint: PINK, sound: "punch", recT: 0.6 }) },
        leap: { w: (c) => (c.d > 60 && c.d < 230 ? 1.8 : 0), cd: [3, 4], run: (K) => leap(K) },
        web: { w: (c) => (c.d > 60 && c.d < 280 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => web(K) },
        call: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "spit", col: SPORE }))) return; yield* K.summon({ id: "sc_wisp", n: 2, max: 3, dx: 40, anim: "spit", col: SPORE, tele: 0 }); } },
        drop: {
          w: (c) => (c.d < 200 ? 1 : 0), cd: [7, 9],
          *run(K) {
            K.A.play("move"), K.A.sound("swing", 0.4);
            for (let t = 0; t < 0.4; t += DT) (e.body.vy = -500, e.body.vx = 0, yield 0);
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.tele(0.7, { bar: [x, 60] });
            for (let t = 0; t < 0.7; t += DT) (e.body.vy = 0, (e.body.x = x - e.body.w / 2), Math.random() < 0.4 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 50, gy - 4, 1, SPORE), yield 0);
            K.A.once("atk");
            for (let t = 0; t < 0.6 && gy - e.body.y > 8; t += DT) (e.body.vy = 700, yield 0);
            K.A.sound("thud", 0.9), K.A.shake(3), e.host.fx.burst("dust", e.cx, gy - 2, 12, 0x8a7a7a);
            yield* window(e, () => [x - 40, gy - 40, 80, 40], () => e.hit(1.3, !1, "phys", void 0, 1.6));
            K.A.play("rec");
            yield 0.9;
          },
        },
        sweep: { w: (c) => (c.d < 60 ? 1 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.5, r: 60, h: 34, mult: 1, knock: 1.8, tint: PINK, dust: 0x8a7a7a, recT: 0.8 }) },
      },
      react: { behind: "sweep", spam: "leap" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.sac = 1; K.A.play("spit"), K.A.sound("splat", 1); e.host.fx.burst("chunk", e.cx, e.cy, 12, SPORE); yield* K.summon({ id: "sc_wisp", n: 2, max: 3, dx: 40, anim: "spit", col: SPORE, tele: 0 }); yield 0.5; } },
      *low(K) { yield* leap(K, { recT: 0.12 }); yield* leap(K, { tele: 0.45, recT: 0.12 }); yield* web(K, { recT: 2 }); },
    });
  },
});
