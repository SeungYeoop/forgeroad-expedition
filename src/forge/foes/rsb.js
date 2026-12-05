// 스톤브리지 몬스터 12종 행동 (그림은 px_sb.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-6, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_sb.js";
import { DT, BLEED, STUN, hop, dirTo, groundY, used, live, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

// ════ 돌 도마뱀 ════ 사냥꾼 — 물고 빠짐
//   물고 빠지기 0.32/0.12/— (출혈) · ★다리 밑에서 떨어져 물기: 위에서 떨어지며 0.4/착지 · 꼬리 휘두르기 0.36/0.12/0.5 · 모래 뿌리기 0.4/—/0.5
//   반응: 붙으면 뒤로 · 30%: ★꼬리를 끊고 달아남(끊긴 꼬리는 잠깐 꿈틀) → 다시 덤빔
register("sb_lizard", {
  ...X.pxLizard, speed: 120, sight: 220, atkMul: 0.9,
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      keep: [40, 80], seen: "wind", seenSound: "warn", idle: { speed: 40 },
      moves: {
        bite: { w: (c) => (c.d < 50 && c.ay < 22 ? 2.4 : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.32, fw: 24, fh: 12, dash: 230, mult: 0.9, st: BLEED(0.1, 2.5), knock: 0.6, fx: "slash", tint: 0xe0d8c0, recT: 0.05, after: function* () { hop(e, -e.facing, 160, 160); yield* land(e, A); e.facing = dirTo(A); } }) },
        drop: { w: (c) => (c.d < 150 && c.ay < 60 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => K.pounce({ tele: 0.4, vy: 460, r: 22, mult: 1, st: BLEED(0.08, 2), recT: 0.5 }) },
        tail: { w: (c) => (c.d < 46 && c.ay < 22 ? 1.6 : 0), cd: [2, 3], run: (K) => K.strike({ tele: 0.36, wind: "rec", atk: "atk", fw: 34, fh: 16, back: -20, mult: 0.8, knock: 1.6, recT: 0.5 }) },
        sand: { w: (c) => (c.d > 50 && c.d < 160 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.toss({ tele: 0.4, sprite: "p_rock", g: 520, n: 3, gap: 0.06, spread: 50, mult: 0.25, scale: 0.5, chunk: 0xc8b890, foes: !1, onLand: (x, y) => Math.hypot(A.p.cx - x, A.p.body.y - y) < 28 && A.blind(0.8), recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 24,
      *low(K) {
        used(e, "shed");
        const tx = e.cx - e.facing * 12, ty = e.body.y - 6;
        e.host.fx.burst("chunk", tx, ty, 6, 0x8c8a76), K.A.sound("thud", 0.4);
        for (let k = 0; k < 6; k++) e.host.time.delayedCall(k * 120, () => e.host.fx.burst("dust", tx + (k % 2 ? 2 : -2), ty, 1, 0x8c8a76));
        const dir = -dirTo(K.A);
        for (let t = 0; t < 1.3; t += DT) (K.A.play("flee"), K.A.walk(dir, e.speed * 1.6), yield 0);
        e.speed *= 1.15;
      },
    });
  },
});

// ════ 이끼 석상 ════ 매복(버팀) — 무거운 한 방
//   ★깨어나기: 받침 위 석상인 척(맞아도 덜 아픔), 다가오면 깨어나 바로 돌주먹 · 내려찍기 0.6/0.1/1.0 (양옆 충격) · 휘두르기 0.45/0.12/0.7
//   돌 조각 던지기 0.5/—/0.7 · 반응: 3타 연속이면 돌처럼 굳어 버팀(0.3배) 1초 · 30%: ★몸에 금이 가며 조각이 터짐 0.6/0.1 → 이후 빨라짐
register("sb_statue", {
  ...X.pxStatue, speed: 40, sight: 200, atkMul: 1.3, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return !e.aggro || M?.hidden || e.host.time.now < (M?.stoneT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const smash = (K, o = {}) => K.area({ tele: 0.6, r: 46, fwd: 16, h: 28, mult: 1.3, shake: 3, tint: 0xd8d0c0, dust: 0xa89a88, recT: 1, foes: !0, ...o });
    yield* duel(e, A, {
      keep: [0, 40], hide: !0, seen: "wake", seenSound: "warn",
      moves: {
        smash: { w: (c) => (c.d < 60 && c.ay < 30 ? 2.4 : 0), cd: [2.2, 3], run: (K) => smash(K) },
        swing: { w: (c) => (c.d < 44 && c.ay < 30 ? 1.8 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.45, fw: 34, fh: 28, mult: 1.1, knock: 1.8, recT: 0.7 }) },
        chunk: { w: (c) => (c.d > 70 && c.d < 220 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, sprite: "p_rock", g: 540, mult: 0.8, el: "earth", scale: 1.1, recT: 0.7 }) },
        stone: { w: () => 0, cd: [3, 4], *run(K) { M.stoneT = e.host.time.now + 1000; K.A.play("idle"), K.A.stop(1); e.host.fx.burst("dust", e.cx, e.cy, 6, 0xa89a88), K.A.sound("block", 0.5); yield 1; } },
      },
      react: { spam: "stone" }, reactCd: [3.5, 4.5],
      *low(K) {
        yield* K.area({ tele: 0.6, r: 60, h: 40, mult: 1, tint: 0xd8d0c0, dust: 0xa89a88, recT: 0.6, after: function* (hit, x, y) { for (const a of [-2.6, -1.9, -1.2, -0.5]) A.shoot({ sprite: "p_rock", speed: 200, gravity: 520, life: 1.2, radius: 4 }, x, y - 20, a, 0.35, { opts: { scale: 0.7 } }); } });
        e.speed *= 1.4;
      },
    });
  },
});

// ════ 다리 장인 인형 ════ 근접 — 땅 흔들기
//   망치 휘두르기 0.4/0.12/0.6 · ★바닥 두드리기: 발밑 돌을 흔들어 가까우면 휘청 0.6/0.1/0.8 (땅 위만) · 망치 던지기(돌아옴) 0.5/—/0.6
//   ★못 박기: 앞 바닥에 쇠못 셋을 박아 0.4/0.12×3/0.5 · 반응: 등 뒤엔 망치 뒤로 휘두름 · 30%: 태엽이 풀려 미친 듯 세 번 휘두름 → 1.5초 멈춤
register("sb_mason", {
  ...X.pxMason, speed: 70, sight: 230, atkMul: 1,
  *brain(e, A) {
    const swing = (K, o = {}) => K.strike({ tele: 0.4, fw: 30, fh: 24, dash: 90, mult: 1, knock: 1.2, fx: "heavy", tint: 0xd8c8a0, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [0, 40], seen: "wind", idle: { speed: 22 },
      moves: {
        swing: { w: (c) => (c.d < 46 && c.ay < 24 ? 2.4 : 0), cd: [1.4, 2], run: (K) => swing(K) },
        pound: { w: (c) => (c.d < 90 && c.ay < 24 ? 1.8 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.6, wind: "pound", atk: "pound", r: 80, h: 14, ground: 1, mult: 0.7, st: STUN(0.5), tint: 0xb8a890, dust: 0xa89a88, recT: 0.8 }) },
        hammer: {
          w: (c) => (c.d > 60 && c.d < 200 && c.ay < 30 ? 1.6 : 0), cd: [4, 5], kind: "ranged",
          *run(K) {
            K.A.face(), K.A.tele(0.5);
            yield K.A.once("wind");
            K.A.once("atk"), K.A.sound("swing", 0.6);
            const dir = e.facing, ox = e.cx + dir * 10, oy = e.body.y - 14;
            K.A.shoot({ sprite: "p_rock", speed: 260, life: 0.7, radius: 6 }, ox, oy, dir > 0 ? 0 : Math.PI, 0.8, { opts: { scale: 1.1, tint: 0xa89070 } });
            yield 0.75;
            K.A.shoot({ sprite: "p_rock", speed: 260, life: 0.7, radius: 6 }, ox + dir * 180, oy, dir > 0 ? Math.PI : 0, 0.6, { opts: { scale: 1.1, tint: 0xa89070 } });
            yield 0.6;
          },
        },
        nails: { w: (c) => (c.d > 40 && c.d < 150 ? 1.4 : 0), cd: [4.5, 6], run: (K) => K.spike({ tele: 0.4, wind: "pound", atk: "pound", n: 3, gap: 26, h: 16, w: 14, mult: 0.7, st: BLEED(0.06, 2), col: [0x0c0e12, 0x30363e, 0x6c7680, 0xc8d0d8], tell: "spark", tellC: 0xd8d8d8, recT: 0.5 }) },
        back: { w: () => 0, cd: [1.6, 2.4], run: (K) => swing(K, { tele: 0.34, dash: 0, recT: 0.5 }) },
      },
      react: { behind: "back" },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* swing(K, { tele: k ? 0.32 : 0.45, recT: k < 2 ? 0.06 : 0.2 });
        K.A.play("hurt");
        yield 1.5;
      },
    });
  },
});

// ════ [정예] 석조 수문장 ════ 버티기 — 방패 뒤를 노려라
//   ★방패 세우기: 앞에서 오는 공격을 막음(등 뒤·위는 뚫림) · 방패 밀치기 0.42/0.12/0.7 · 높이 뛰어 내려찍기 0.55/착지 0.12/1.0
//   창 찌르기 0.45/0.12/0.6 · 방패 내려찍기 0.55/0.1/0.9 (앞 땅울림 파도) · ★돌 수호(방패를 땅에 꽂아 1.2초 돌벽, 그동안 둘레 돌 조각)
//   반응 2: 등 뒤엔 방패 휘두르기 · 3타 연속이면 밀치기 · 자세(50%): ★방패가 깨져 두 손 창 — 막기 없음, 찌르기가 둘로 · 30%: 내려찍기 세 번 → 2초 숨참
register("sb_warden", {
  ...X.pxWarden, speed: 40, sight: 260, atkMul: 1.7, heavy: 1,
  blocks(e, S) {
    const M = e.fz?.mem;
    return !!M?.guard && !M.broken && e.stunT <= 0 && S.dir === -e.facing && !S.pierceShield;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const off = () => (M.guard = 0);
    const bash = (K, o = {}) => (off(), K.strike({ tele: 0.42, wind: "guard", atk: "bash", fw: 28, fh: 36, dash: 200, mult: 1.2, knock: 2.2, sound: "block", tint: 0xd8f0ff, recT: 0.7, ...o }));
    const leap = (K, o = {}) => (off(), K.pounce({ tele: 0.55, crouch: "wind", air: "jump", land: "atk", vy: 470, r: 64, mult: 1.5, st: STUN(0.4), knock: 1.4, recT: 1, ...o }));
    const thrust = (K, o = {}) => (off(), K.strike({ tele: 0.45, fw: 52, fh: 14, y: 12, dash: 140, mult: 1.2, knock: 1, fx: "slash", tint: 0xd8f0ff, recT: 0.6, ...o }));
    // 기술을 쓰는 동안만 방패를 내린다 (서 있기·걷기는 방패 세움)
    const guarded = (mv) => {
      for (const k of Object.keys(mv)) {
        const r = mv[k].run;
        mv[k].run = function* (K, c) { M.guard = 0; yield* r(K, c); M.guard = M.broken ? 0 : 1; };
      }
      return mv;
    };
    M.guard = M.broken ? 0 : 1;
    yield* duel(e, A, {
      keep: [30, 60], seen: "guard", seenSound: "block", idle: { speed: 14, range: 50 }, get stance() { return M.broken ? "idle" : "guard"; },
      moves: guarded({
        bash: { w: (c) => (!M.broken && c.d < 56 && c.ay < 30 ? 2 : 0), cd: [2, 2.8], run: (K) => bash(K) },
        leap: { w: (c) => (c.d > 70 && c.d < 220 ? 1.8 : 0), cd: [4.5, 6], run: (K) => leap(K) },
        thrust: { w: (c) => (c.d < 70 && c.ay < 24 ? 1.8 : 0), cd: [2, 2.8], *run(K) { yield* thrust(K, M.broken ? { recT: 0.05 } : {}); M.broken && (yield* thrust(K, { tele: 0.34 })); } },
        slam: {
          w: (c) => (c.d < 120 && c.ay < 30 ? 1.4 : 0), cd: [3.5, 4.5],
          run: (K) => (off(), K.area({ tele: 0.55, wind: "guard", atk: "bash", r: 34, fwd: 24, h: 30, mult: 1.1, tint: 0xd8f0ff, dust: 0xb0a690, recT: 0.9, after: function* (hit, x, y) { A.shoot({ sprite: "p_wave", speed: 240, life: 0.9, radius: 9 }, x, y - 8, e.facing > 0 ? 0 : Math.PI, 0.6, { el: "earth", opts: { tint: 0xc8c0b0 } }); } })),
        },
        ward: {
          w: (c) => (!M.broken && c.d < 120 ? 1 : 0), cd: [7, 9],
          *run(K) {
            M.guard = 1;
            K.A.play("guard"), K.A.stop(1), K.A.tele(0.4), K.A.sound("block", 0.6);
            yield 0.4;
            for (let k = 0; k < 4; k++) (K.A.shoot({ sprite: "p_rock", speed: 160 + k * 30, gravity: 500, life: 1.4, radius: 4 }, e.cx, e.body.y - 30, k % 2 ? -1.1 : -2.0, 0.4, { opts: { scale: 0.7 } }), yield 0.2);
            yield 0.4;
          },
        },
        turn: { w: () => 0, cd: [1.6, 2.4], run: (K) => bash(K, { tele: 0.36, dash: 60, recT: 0.5 }) },
      }),
      react: { behind: "turn", spam: "bash" },
      posture: { at: 0.5, *run(K) { M.broken = 1, M.guard = 0; e.speed *= 1.25; K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx + e.facing * 12, e.cy, 12, 0xb0a690); yield 0.9; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* leap(K, { tele: k ? 0.45 : 0.6, recT: k < 2 ? 0.15 : 2 });
      },
    });
  },
});

// ════ 바위 원숭이 ════ 원거리 — 거리 좁히기
//   바위 던지기 0.42/—/0.5 · ★턱 뛰어오르기 후 던지기: 높이 뛰어 공중에서 던짐 0.45/—/0.6 · 할퀴기 0.32/0.12/0.4 · 가슴 두드리기(동료 빠르게) 0.8 끊김
//   반응: 붙으면 뒤로 뛰기 · 30%: 바위 셋 난사 → 1.2초 헐떡
register("sb_monkey", {
  ...X.pxMonkey, speed: 100, sight: 260, atkMul: 0.9,
  *brain(e, A) {
    const rock = { sprite: "p_rock", g: 540, ox: 6, oy: 26, mult: 0.75, scale: 0.9, foes: !1 };
    yield* duel(e, A, {
      keep: [80, 160], seen: "wind", idle: { speed: 30 },
      moves: {
        throw: { w: (c) => (c.d > 50 && c.d < 260 ? 2.2 : 0), cd: [1.8, 2.6], kind: "ranged", run: (K) => K.toss({ tele: 0.42, wind: "throw", atk: "throw", ...rock, recT: 0.5 }) },
        leapThrow: {
          w: (c) => (c.d > 60 && c.d < 220 ? 1.6 : 0), cd: [4, 5], kind: "ranged",
          *run(K) {
            K.A.face(), K.A.tele(0.45);
            yield K.A.once("leap") * 0.5;
            hop(e, -dirTo(K.A), 80, 440);
            yield 0.3;
            K.A.face();
            yield* K.toss({ tele: 0.35, wind: "throw", atk: "throw", ...rock, recT: 0.1 });
            yield* land(e, K.A);
            yield 0.5;
          },
        },
        claw: { w: (c) => (c.d < 36 && c.ay < 24 ? 2.2 : 0), cd: [1.2, 1.8], run: (K) => K.strike({ tele: 0.32, fw: 20, fh: 18, dash: 120, mult: 0.8, fx: "slash", tint: 0xe0d0b0, recT: 0.4 }) },
        drum: {
          w: () => (allies(e, 200).length ? 1.2 : 0), cd: [8, 10], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 0.8, anim: "wind", col: 0xffb040 }))) return;
            for (const o of allies(e, 200)) (o._rallyT = 4), e.host.fx.burst("glow", o.cx, o.cy, 6, 0xffb040);
            K.A.sound("buff", 0.5);
          },
        },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) {
        yield* K.toss({ tele: 0.5, wind: "throw", atk: "throw", ...rock, n: 3, gap: 0.2, spread: 60, recT: 1.2 });
      },
    });
  },
});

// ════ 항아리 미믹 ════ 매복 — 낌새 읽기
//   ★항아리인 척: 맞아도 덜 아픔, 가까이 오면 뚜껑이 들썩(0.45) → 덥석 · 깨물기 0.36/0.12/0.6 · 통통 뛰어 덮치기 0.42/착지/0.6
//   ★동전 뱉기: 반짝이는 동전 셋(맞으면 아픔) 0.45/—/0.5 · 반응: 혼자 한참이면 다시 항아리로 · 30%: 미친 듯 굴러 돌진 → 쓰러져 1.5초
register("sb_jar", {
  ...X.pxJar, speed: 70, sight: 200, atkMul: 1.1,
  damage(e, dmg) {
    return e.fz?.mem.hidden || !e.aggro ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      keep: [0, 34], hide: !0, seen: "wake", seenSound: "warn",
      moves: {
        snap: { w: (c) => (!M.popped && c.d < 110 ? 9 : 0), cd: [99, 99], *run(K) { M.popped = 1; K.A.tele(0.45); for (let t = 0; t < 0.45; t += DT) (Math.random() < 0.3 && e.host.fx.burst("dust", e.cx, e.body.y - 20, 1, 0xa88a60), yield 0); yield* K.strike({ tele: 0.32, wind: "wake", fw: 30, fh: 24, dash: 220, mult: 1.3, recT: 0.6 }); } },
        bite: { w: (c) => (c.d < 40 && c.ay < 24 ? 1.8 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.36, fw: 24, fh: 22, dash: 100, mult: 1, recT: 0.6 }) },
        hop: { w: (c) => (c.d > 40 && c.d < 140 ? 1.6 : 0), cd: [2.6, 3.4], run: (K) => K.pounce({ tele: 0.42, vy: 360, r: 22, mult: 1, recT: 0.6 }) },
        coins: { w: (c) => (c.d > 50 && c.d < 200 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_orb", fan: 3, spread: 0.25, speed: 220, g: 200, mult: 0.45, tint: 0xffd040, scale: 0.6, oy: 20, recT: 0.5 }) },
      },
      *low(K) {
        yield* K.rush({ tele: 0.5, v: 260, dur: 1.2, mult: 1, knock: 1.6, run: "move", runFps: 22, stunT: 1.5, recT: 0.3 });
        K.A.play("hurt");
        yield 1.5;
      },
    });
  },
});

// ════ 칼날 제비 ════ 비행 — 일직선을 읽어라
//   ★꿰뚫는 돌진: 날개를 접고 일직선 0.45/—/0.6 (출혈, 지나간 뒤 빈틈) · 스치기 0.34/0.5/0.4 · 깃털 칼날 둘 0.4/—/0.5 · 내리꽂기 0.42/—/0.9
//   반응: 붙으면 위로 · 30%: 꿰뚫는 돌진 세 번(매번 다른 쪽에서)
register("sb_swallow", {
  ...X.pxSwallow, speed: 150, sight: 280, atkMul: 0.9, altCap: 150,
  *brain(e, A) {
    const pierce = function* (K, tl = 0.45) {
      K.A.face();
      e.body.vx *= 0.2, e.body.vy *= 0.2;
      K.A.tele(tl);
      for (let t = 0; t < tl; t += DT) (e.body.vx *= 0.85, e.body.vy *= 0.85, K.A.play("wind"), yield 0);
      K.A.play("atk"), K.A.sound("dash", 0.6);
      const p = K.A.p, dx = p.cx - e.cx, dy = p.body.y - 12 - e.body.y, L = Math.hypot(dx, dy) || 1;
      let hit = !1;
      for (let t = 0; t < 0.7; t += DT) (e.body.vx = (dx / L) * 460, e.body.vy = (dy / L) * 460, !hit && e.playerInRect(e.cx - 12, e.body.y - 14, 24, 18) && ((hit = !0), e.hit(1, !0, "phys", BLEED(0.1, 2.5), 0.8)), yield 0);
      e.body.vy = -120;
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [100, 150], alt: 90, seen: "wind", idle: { rx: 60, speed: 50 },
      moves: {
        pierce: { w: (c) => (c.d < 240 ? 2.4 : 0), cd: [2.6, 3.4], run: (K) => pierce(K) },
        graze: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [2, 3], run: (K) => K.strafe({ tele: 0.34, v: 360, mult: 0.7, st: BLEED(0.05, 2) }) },
        blades: { w: (c) => (c.d < 240 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_thorn", n: 2, gaps: [0.28], speed: 300, mult: 0.45, st: BLEED(0.05, 1.5), tint: 0xd8e0e8, recT: 0.5 }) },
        dive: { w: (c) => (c.d < 160 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.plunge({ tele: 0.42, v: 420, mult: 0.9, stuckT: 0.9 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) {
        for (let k = 0; k < 3; k++) {
          const s = k % 2 ? -1 : 1;
          for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(K.A.p.cx + s * 140, K.A.p.body.y - 70, e.speed * 1.4), yield 0);
          yield* pierce(K, k ? 0.4 : 0.5);
        }
      },
    });
  },
});

// ════ [정예] 그리폰 ════ 비행 거구 — 낚아채기를 읽어라
//   ★낚아채 떨어뜨리기: 덮쳐 잡으면 높이 끌고 올라갔다 놓음 0.55/0.14/1.0 · 날개 바람 0.5/0.6/0.7 (밀어냄) · 앞발 연타 0.38/0.12×2/0.7
//   내리꽂기 0.5/—/1.0 (빗나가면 박힘) · 깃털 부채 0.5/—/0.6 · ★울음 내리찍기: 높이서 울고 바로 아래로 떨어져 둘레 충격 0.6/착지/1.0
//   반응 2: 붙으면 위로 · 시전엔 날개 바람 · 자세(50%): ★날개 한쪽이 다쳐 낮게 날고 땅에서도 싸움 · 30%: 연속 낚아채기 시도 둘 → 1.8초 내려앉음
register("sb_griffin", {
  ...X.pxGriffin, speed: 120, sight: 320, atkMul: 1.6, altCap: 150,
  *brain(e, A) {
    const M = e.fz.mem;
    const snatch = function* (K, tl = 0.55) {
      K.A.face(), K.A.tele(tl);
      for (let t = 0; t < tl; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, K.A.play("wind"), yield 0);
      K.A.once("atk"), K.A.sound("dash", 0.5);
      const p = K.A.p, dx = p.cx - e.cx, dy = p.body.y - 14 - e.body.y, L = Math.hypot(dx, dy) || 1;
      let got = !1;
      for (let t = 0; t < 0.6 && !got; t += DT) (e.body.vx = (dx / L) * 400, e.body.vy = (dy / L) * 400, (got = e.playerInRect(e.cx - 14, e.body.y - 20, 28, 30) && !(p.iframes > 0) && !p.dead), yield 0);
      if (!got) return void (K.A.play("move"), yield 0.8);
      used(e, "snatchHit");
      K.A.play("carry"), K.A.sound("dash", 0.5);
      for (let t = 0; t < 0.7 && !p.dead; t += DT) (e.body.vx = e.facing * 60, e.body.vy = -170, p.body.x = e.cx + e.facing * 6, p.body.y = e.body.y + 26, p.body.vx = p.body.vy = 0, yield 0);
      p.body.vy = 120;
      e.hit(0.6, !1, "phys", void 0, 0.3);
      yield 0.5;
    };
    const wing = (K) => K.strike({ tele: 0.5, wind: "gust", atk: "gust", fw: 200, fh: 80, y: -30, mult: 0.3, knock: 0.2, recT: 0.7, onHit: () => (A.p.body.vx = e.facing * 520) });
    yield* duel(e, A, {
      fly: !0, keep: [60, 100], get alt() { return M.hurtWing ? 30 : 70; }, seen: "gust", seenSound: "bossRoar", idle: { rx: 70 },
      moves: {
        snatch: { w: (c) => (c.d < 200 ? 2 : 0), cd: [5, 6.5], run: (K) => snatch(K) },
        wing: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [5, 7], run: wing },
        claws: { w: (c) => (c.d < 56 && c.ay < 50 ? 2.2 : 0), cd: [1.8, 2.6], *run(K) { yield* K.strike({ tele: 0.38, fw: 30, fh: 28, dash: 120, mult: 1, fx: "slash", tint: 0xf8e8c0, recT: 0.05 }); yield* K.strike({ tele: 0.32, fw: 30, fh: 28, dash: 80, mult: 1, fx: "slash", tint: 0xf8e8c0, recT: 0.7 }); } },
        dive: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => K.plunge({ tele: 0.5, v: 400, mult: 1.3, stuckT: 1 }) },
        feathers: { w: (c) => (c.d > 60 && c.d < 260 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_thorn", fan: 4, spread: 0.18, speed: 260, mult: 0.45, tint: 0xf0e0c0, recT: 0.6 }) },
        crash: {
          w: (c) => (c.d < 100 ? 1.2 : 0), cd: [5, 6],
          *run(K) {
            K.A.tele(0.6), K.A.play("gust"), K.A.sound("bossRoar", 0.4);
            for (let t = 0; t < 0.6; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 110, e.speed * 1.4), yield 0);
            K.A.once("atk");
            for (let t = 0; t < 1 && groundY(e, e.cx) - e.body.y > 8; t += DT) (e.body.vx = 0, e.body.vy = 480, yield 0);
            e.body.vy = 0;
            K.A.shake(4), K.A.sound("thud", 0.9), e.host.fx.anim("ring", e.cx, e.body.y - 4, { scale: 2.6, tint: 0xf0e0c0 });
            let hit = !1;
            for (let t = 0; t < 0.12; t += DT) (!hit && e.playerInRect(e.cx - 60, e.body.y - 30, 120, 34) && ((hit = !0), e.hit(1.3, !1, "earth", STUN(0.4), 1.4))), yield 0;
            K.A.play("rec");
            yield 1;
          },
        },
      },
      react: { close: "hopBack", cast: "wing" }, closeD: 30,
      posture: { at: 0.5, *run(K) { M.hurtWing = 1; K.A.play("hurt"), K.A.sound("breakHit", 0.8); e.host.fx.burst("chunk", e.cx, e.cy - 10, 10, 0xf0e0c0); yield 0.8; } },
      *low(K) {
        yield* snatch(K, 0.55);
        yield* snatch(K, 0.45);
        K.A.play("hurt");
        for (let t = 0; t < 1.8; t += DT) (e.body.vx *= 0.9, e.body.vy = Math.min(200, e.body.vy + 20), yield 0);
      },
    });
  },
});

// ════ 룬 부유석 ════ 원거리(비행) — 거리 좁히기
//   세 갈래 마력탄 0.55/—/0.6 · ★룬 고리: 발밑에 룬 원이 0.6초 빛나다 터짐 0.6/0.1/0.6 · 마력 줄기(한 줄로 다섯) 0.5/—/0.7
//   ★금 가기: 맞으면 잠깐 금이 가 멈추고 더 아픔(1.4배, 0.8초) · 반응: 붙으면 뒤로 떠감 · 30%: 룬 고리 셋 연달아
register("sb_rune", {
  ...X.pxRune, speed: 50, sight: 300, atkMul: 0.9, altCap: 120,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && !M.crackT) (M.crackT = 1), e.host.time.delayedCall(800, () => (M.crackT = 0)), e.host.fx.burst("chunk", e.cx, e.cy, 3, 0xa0a8c0);
    return M?.crackT ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const ring = (K, o = {}) => K.spike({ tele: 0.6, wind: "wind", atk: "atk", h: 22, w: 40, mult: 0.8, el: "arcane", up: 120, col: [0x101830, 0x3040a0, 0x6080ff, 0xc0d0ff], tell: "glow", tellC: 0x8090ff, recT: 0.6, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [130, 180], alt: 60, seen: "wind", idle: { rx: 20, ry: 6, speed: 20 },
      moves: {
        bolts: { w: (c) => (c.d < 280 ? 2.2 : 0), cd: [2.2, 3.2], kind: "ranged", run: (K) => K.volley({ tele: 0.55, sprite: "p_orb", fan: 3, spread: 0.32, speed: 170, mult: 0.65, el: "arcane", ox: 0, oy: 22, scale: 0.9, recT: 0.6 }) },
        ring: { w: (c) => (c.d < 240 ? 1.8 : 0), cd: [3.5, 4.5], run: (K) => ring(K) },
        beam: { w: (c) => (c.d < 260 ? 1.4 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_orb", n: 5, gaps: [0.08], jitter: 0, speed: 260, mult: 0.3, el: "arcane", oy: 22, scale: 0.6, recT: 0.7 }) },
      },
      react: { close: "hopBack" }, closeD: 60,
      *low(K) {
        for (let k = 0; k < 3; k++) yield* ring(K, { tele: k ? 0.5 : 0.6, recT: 0.1 });
        yield 0.6;
      },
    });
  },
});

// ════ 가고일 ════ 매복(비행) — 낌새 읽기
//   ★석상인 척 앉아 있기(덜 아픔) → 날개를 펴며 바로 덮침 · 내리꽂기 0.45/—/0.9 · 돌 발톱 0.38/0.12/0.6 · 돌가루 숨 0.5/—/0.6 (느려짐)
//   반응: 같은 공격 3번이면 돌로 굳음(0.3배 1초) · 30%: 날개를 접고 위에서 떨어져 둘레 충격
register("sb_gargoyle", {
  ...X.pxGargoyle, speed: 110, sight: 220, atkMul: 1.2, altCap: 140,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return !e.aggro || M?.hidden || e.host.time.now < (M?.stoneT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      fly: !0, keep: [60, 100], alt: 70, hide: !0, seen: "wake", seenSound: "warn",
      moves: {
        ambush: { w: (c) => (!M.popped ? 9 : 0), cd: [99, 99], *run(K) { M.popped = 1; e.host.fx.burst("chunk", e.cx, e.cy, 6, 0x8a8a90); yield* K.plunge({ tele: 0.4, v: 400, mult: 1.2, stuckT: 0.8 }); } },
        dive: { w: (c) => (c.d < 200 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => K.plunge({ tele: 0.45, v: 360, mult: 1.1, stuckT: 0.9 }) },
        talon: { w: (c) => (c.d < 50 && c.ay < 50 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.38, fw: 28, fh: 28, dash: 100, mult: 1, fx: "slash", tint: 0xc0c0c8, recT: 0.6 }) },
        dust: { w: (c) => (c.d < 200 ? 1.4 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_spore", fan: 3, spread: 0.2, speed: 150, mult: 0.35, st: { type: "chill", chance: 1, dur: 1.2, power: 0.4 }, tint: 0xb0b0b8, recT: 0.6 }) },
        stone: { w: () => 0, cd: [3.5, 4.5], *run(K) { M.stoneT = e.host.time.now + 1000; K.A.play("perch"), K.A.sound("block", 0.5); for (let t = 0; t < 1; t += DT) (e.body.vx *= 0.8, e.body.vy = Math.min(e.body.vy + 30, 260), yield 0); } },
      },
      react: { spam: "stone" }, reactCd: [3.5, 4.5],
      *low(K) {
        K.A.tele(0.6), K.A.play("perch");
        for (let t = 0; t < 0.6; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 100, e.speed * 1.3), yield 0);
        for (let t = 0; t < 1 && groundY(e, e.cx) - e.body.y > 8; t += DT) (e.body.vx = 0, e.body.vy = 460, yield 0);
        K.A.shake(3), K.A.sound("thud", 0.8), e.host.fx.anim("ring", e.cx, e.body.y - 4, { scale: 2, tint: 0xc0c0c8 });
        let hit = !1;
        for (let t = 0; t < 0.12; t += DT) (!hit && e.playerInRect(e.cx - 46, e.body.y - 28, 92, 30) && ((hit = !0), e.hit(1.1, !1, "earth", void 0, 1.4))), yield 0;
        yield 1;
      },
    });
  },
});

// ════ 옛 병사 망령 ════ 근접(떠다님) — 흐려짐을 읽어라
//   긴 창 찌르기 0.45/0.12/0.6 · ★흐려져 등 뒤로: 맞은 직후 가끔 사라졌다 등 뒤에 나타나 찌름 · 창 휘두르기 0.42/0.12/0.6 · 망령 울음(잠깐 느려짐) 0.6/0.1/0.8
//   반응: 같은 공격 3번이면 흐려짐 · 30%: ★옛 동료 망령 하나를 부름(한 번, 끊김)
register("sb_ghost", {
  ...X.pxGhost, speed: 70, sight: 260, atkMul: 1.1, altCap: 60,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.fadeT ?? 0) ? 0 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const thrust = (K, o = {}) => K.strike({ tele: 0.45, fw: 40, fh: 14, y: 6, dash: 260, mult: 1.1, knock: 1, fx: "slash", tint: 0xa0f8ff, recT: 0.6, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [40, 70], alt: 8, seen: "wind", idle: { rx: 30, ry: 4, speed: 20 },
      moves: {
        thrust: { w: (c) => (c.d < 74 && c.ay < 30 ? 2.4 : 0), cd: [1.6, 2.4], run: (K) => thrust(K) },
        sweep: { w: (c) => (c.d < 50 && c.ay < 30 ? 1.6 : 0), cd: [2, 3], run: (K) => K.strike({ tele: 0.42, fw: 36, fh: 30, dash: 60, mult: 1, knock: 1.4, fx: "slash", tint: 0xa0f8ff, recT: 0.6 }) },
        wail: { w: (c) => (c.d < 90 ? 1.2 : 0), cd: [5, 6.5], run: (K) => K.area({ tele: 0.6, r: 70, h: 60, mult: 0.4, st: { type: "chill", chance: 1, dur: 1.5, power: 0.5 }, el: "dark", tint: 0xa0f8ff, dust: 0xc8f8ff, shake: 1, sound: "shriek", recT: 0.8 }) },
        fade: {
          w: () => 0, cd: [4, 6],
          *run(K) {
            M.fadeT = e.host.time.now + 700;
            yield K.A.once("fade");
            const p = K.A.p;
            e.body.x = p.cx - (Math.sign(p.facing ?? 1) || 1) * 50;
            e.body.y = p.body.y - 10;
            e.facing = dirTo(K.A);
            yield* thrust(K, { tele: 0.4, dash: 120 });
          },
        },
      },
      react: { spam: "fade" }, reactCd: [4, 6],
      *low(K) {
        if (!(yield* K.channel({ tele: 0.8, anim: "fade", col: 0xa0f8ff }))) return;
        yield* K.summon({ id: "sb_ghost", n: 1, max: 1, anim: "fade", col: 0xa0f8ff, tele: 0 });
      },
    });
  },
});

// ════ [정예] 번개 와이번 ════ 비행 거구 — 숨결 방향을 읽어라
//   ★번개 숨결: 앞으로 이어지는 번개 여섯 0.6/—/0.8 · 급강하 할퀴기 0.5/—/1.0 · 꼬리 가시 0.4/0.1/0.6 (둘레) · 번개 떨구기(내 머리 위 셋) 0.6/0.1×3/0.6
//   스치기 0.4/0.6/0.5 · ★폭풍 두르기: 1.2초 몸에 번개를 둘러 붙으면 감전 0.4/1.2/0.6
//   반응 2: 붙으면 꼬리 · 시전엔 숨결 · 자세(50%): ★뿔에 번개가 모여 숨결이 쓸어감(위→아래) · 30%: 번개 떨구기 둘 + 숨결 → 2초 내려앉음
register("sb_wyvern", {
  ...X.pxWyvern, speed: 120, sight: 340, atkMul: 1.7, altCap: 150,
  *brain(e, A) {
    const M = e.fz.mem;
    const breath = function* (K) {
      K.A.face();
      e.body.vx *= 0.2, e.body.vy *= 0.2;
      K.A.tele(0.6);
      yield K.A.once("wind");
      K.A.play("breath"), K.A.sound("magic", 0.6);
      for (let k = 0; k < 6; k++) {
        const p = K.A.p, ox = e.cx + e.facing * 34, oy = e.body.y - 18;
        const ang = M.sweep ? Math.atan2(p.body.y - 60 + k * 18 - oy, p.cx - ox) : Math.atan2(p.body.y - 10 - oy, p.cx - ox) + (Math.random() - 0.5) * 0.15;
        K.A.shoot({ sprite: "p_ebolt", speed: 300, life: 1.4, radius: 6 }, ox, oy, ang, 0.45, { el: "lightning", st: { type: "stun", chance: 0.25, dur: 0.4 } });
        yield 0.09;
      }
      K.A.play("rec");
      yield 0.8;
    };
    const bolts = function* (K) {
      const p = K.A.p, xs = [p.cx - 36, p.cx, p.cx + 36].sort(() => Math.random() - 0.5);
      K.A.tele(0.6), K.A.play("wind");
      for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.4 && e.host.fx.burst("spark", xs[Math.floor(Math.random() * 3)], groundY(e, p.cx) - 4, 1, 0xfff070), yield 0);
      for (const x of xs) {
        const gy = groundY(e, x);
        K.A.sound("explosion", 0.35), e.host.fx.burst("spark", x, gy - 6, 10, 0xfff070);
        let hit = !1;
        for (let t = 0; t < 0.1; t += DT) (!hit && e.playerInRect(x - 14, gy - 160, 28, 160) && ((hit = !0), e.hit(0.8, !1, "lightning", STUN(0.3), 0.3))), yield 0;
        yield 0.18;
      }
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [110, 150], alt: 90, seen: "wind", seenSound: "bossRoar", idle: { rx: 80 },
      moves: {
        breath: { w: (c) => (c.d < 260 ? 2 : 0), cd: [3.5, 5], kind: "ranged", run: breath },
        dive: { w: (c) => (c.d < 220 ? 1.8 : 0), cd: [3.5, 5], run: (K) => K.plunge({ tele: 0.5, v: 400, mult: 1.4, stuckT: 1 }) },
        tail: { w: (c) => (c.d < 64 ? 2 : 0), cd: [2, 3], run: (K) => K.area({ tele: 0.4, wind: "wind", atk: "tail", r: 60, h: 40, mult: 1.2, el: "lightning", knock: 1.6, tint: 0xfff070, dust: 0xe8e8ff, recT: 0.6 }) },
        bolts: { w: (c) => (c.d < 240 ? 1.4 : 0), cd: [5, 6.5], kind: "ranged", run: bolts },
        graze: { w: (c) => (c.d < 200 ? 1.2 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.4, v: 340, mult: 1 }) },
        storm: {
          w: (c) => (c.d < 90 ? 1 : 0), cd: [6, 8],
          *run(K) {
            K.A.tele(0.4), K.A.play("wind");
            yield 0.4;
            K.A.sound("magic", 0.5);
            let hit = !1;
            for (let t = 0; t < 1.2; t += DT) (e.body.vx *= 0.9, e.body.vy *= 0.9, Math.random() < 0.5 && e.host.fx.burst("spark", e.cx + (Math.random() - 0.5) * 60, e.cy + (Math.random() - 0.5) * 50, 1, 0xfff070), !hit && e.playerInRect(e.cx - 36, e.body.y - 50, 72, 70) && ((hit = !0), e.hit(0.6, !1, "lightning", STUN(0.3), 1)), yield 0);
            yield 0.6;
          },
        },
      },
      react: { close: "tail", cast: "breath" }, closeD: 40,
      posture: { at: 0.5, *run(K) { M.sweep = 1; K.A.once("wind"), K.A.sound("bossRoar", 0.5); e.host.fx.burst("spark", e.cx + e.facing * 20, e.cy - 20, 12, 0xfff070); yield 0.8; } },
      *low(K) {
        yield* bolts(K);
        yield* bolts(K);
        yield* breath(K);
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, e.body.vy = Math.min(200, e.body.vy + 20), yield 0);
      },
    });
  },
});
