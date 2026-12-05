// 앰버홀드 몬스터 12종 행동 (그림은 px_ah.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_ah.js";
import { DT, STUN, CHILL, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const AMBC = 0xffb048, GOLDC = 0xffe090, STEELC = 0xa8aab0, REDC = 0xc04030;
// 호박 진액 웅덩이: 밟으면 끈적해 느려진다
const resin = (e, A, x, w = 44, dur = 3) => {
  A.zone(x, groundY(e, x), w, dur, 0.03, { el: "earth", st: CHILL(0.45, 1.2), kind: "slime" });
  e.host.fx.burst("glow", x, groundY(e, x) - 4, 6, AMBC);
};
// 깃발·나팔로 주변 아군을 북돋운다: 체력 조금 회복 + 반짝 + 잠깐 빨라짐
const rally = (e, r, k, ms = 0) => {
  for (const o of allies(e, r)) (o.hp = Math.min(o.maxHp, o.hp + o.maxHp * k)), (o.aggro = !0), glowOn(o, GOLDC, 3), ms && (o._rallyT = e.host.time.now + ms);
};
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 앞으로 미는 소리 물결 / 바람 (구르면 안전)
function* push(e, A, o = {}) {
  A.face(), A.tele(o.tele ?? 0.5), A.play(o.anim ?? "wind");
  yield o.tele ?? 0.5;
  A.once("atk"), A.sound(o.sound ?? "dash", 0.5);
  o.shot && A.shoot({ sprite: "p_wave", speed: 240, life: 0.9, radius: 10 }, e.cx + e.facing * 14, e.cy, e.facing > 0 ? 0 : Math.PI, o.mult ?? 0.4, { el: "wind", st: o.st, opts: { tint: o.tint ?? GOLDC } });
  for (let t = 0; t < (o.dur ?? 0.6); t += DT) {
    const p = A.p;
    Math.sign(p.cx - e.cx) === e.facing && Math.abs(p.cx - e.cx) < (o.r ?? 170) && Math.abs(p.cy - e.cy) < 90 && !(p.iframes > 0) && (p.body.vx += e.facing * (o.f ?? 950) * DT);
    Math.random() < 0.4 && e.host.fx.burst("dust", e.cx + e.facing * (20 + Math.random() * 130), e.cy + (Math.random() - 0.5) * 40, 1, o.tint ?? 0xf0e8d0);
    yield 0;
  }
  A.play("rec");
  yield o.recT ?? 0.5;
}

// ════ 성채 경비견 ════ 돌격 — 짖음 뒤 웅크림을 읽어라
//   ★짖기: 가까우면 잠깐 굳음 0.45/0.1 · 웅크렸다 달려들어 물기 0.5 (출혈) · 연속 물기 둘 0.36 · ★목덜미 물고 흔들기: 물면 0.6 붙잡고 흔든 뒤 던짐 0.45
//   반응: 등 뒤엔 돌아 물기 · 30%: 짖고 → 달려들기 둘
register("ah_hound", {
  ...X.pxMastiff, speed: 90, sight: 260, atkMul: 0.9,
  *brain(e, A) {
    const bark = (K) => K.area({ wind: "bark", atk: "bark", tele: 0.45, r: 56, h: 40, mult: 0.2, st: STUN(0.5), knock: 0.4, tint: GOLDC, sound: "bossRoar", shake: 1, recT: 0.4 });
    const lunge = (K, o = {}) => K.pounce({ tele: 0.5, vy: 200, r: 22, mult: 0.9, st: BLEED(0.06, 2), recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [50, 90], seen: "bark", seenSound: "bossRoar", idle: { speed: 24 },
      moves: {
        bark: { w: (c) => (c.d < 60 ? 1.2 : 0), cd: [4, 5], run: bark },
        lunge: { w: (c) => (c.d > 40 && c.d < 170 ? 2.2 : 0), cd: [2.2, 3], run: (K) => lunge(K) },
        bites: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [2, 2.8], *run(K) { yield* K.strike({ tele: 0.36, dash: 90, fw: 26, fh: 18, mult: 0.6, knock: 0.2, recT: 0.1 }); yield* K.strike({ tele: 0.32, dash: 90, fw: 26, fh: 18, mult: 0.7, knock: 1, st: BLEED(0.05, 2), fx: "slash", tint: REDC, recT: 0.6 }); } },
        shake: {
          w: (c) => (c.d < 44 && c.ay < 24 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.45, dash: 120, fw: 26, fh: 20, mult: 0.4, knock: 0, recT: 0.05 });
            if (!hit) return void (yield 0.5);
            used(e, "shakeHit");
            for (let t = 0; t < 0.6 && !K.A.p.dead; t += DT) ((K.A.p.body.x = e.cx + e.facing * 14 - K.A.p.body.w / 2), (K.A.p.body.vx = 0), yield 0);
            e.hit(0.6, !1, "phys", BLEED(0.06, 2), 0), K.A.p.body.vx = -e.facing * 260, K.A.p.body.vy = -200;
            yield 0.6;
          },
        },
        turn: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.36, fw: 26, fh: 18, mult: 0.7, knock: 0.8, recT: 0.5 }) },
      },
      react: { behind: "turn" },
      *low(K) { yield* bark(K); yield* lunge(K, { tele: 0.36, recT: 0.1 }); yield* lunge(K, { tele: 0.36 }); },
    });
  },
});

// ════ 미늘창병 ════ 사거리 근접 — 창 길이를 재라
//   ★치켜들어 내려찍기: 긴 사거리 0.55/0.12/0.9 · 창끝 빠른 찌르기 0.36/0.12/0.5 · ★갈고리 당기기: 미늘로 걸어 끌어옴 0.5 (가까이 끌어와 바로 찌르기) · 자루 휘두르기(둘레) 0.45
//   반응: 바짝 붙으면 자루 휘두르기 · 30%: 내려찍기 → 찌르기 → 휘두르기
register("ah_footman", {
  ...X.pxFootman, speed: 46, sight: 240, atkMul: 1,
  *brain(e, A) {
    const chop = (K, o = {}) => K.strike({ tele: 0.55, fw: 70, fh: 30, mult: 1.2, knock: 1.2, fx: "heavy", tint: STEELC, dust: 0x9a8a6a, recT: 0.9, ...o });
    const poke = (K, o = {}) => K.strike({ tele: 0.36, dash: 60, fw: 56, fh: 12, y: -6, mult: 0.8, knock: 0.6, fx: "slash", tint: STEELC, recT: 0.5, ...o });
    const sweep = (K, o = {}) => K.strike({ tele: 0.45, fw: 40, fh: 26, back: -20, mult: 0.7, knock: 1.8, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [50, 70], seen: "wind", idle: { speed: 18 },
      moves: {
        chop: { w: (c) => (c.d > 36 && c.d < 80 && c.ay < 30 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => chop(K) },
        poke: { w: (c) => (c.d < 66 && c.ay < 20 ? 2 : 0), cd: [1.6, 2.2], run: (K) => poke(K) },
        hook: {
          w: (c) => (c.d > 60 && c.d < 90 && c.ay < 20 ? 1.2 : 0), cd: [4.5, 6],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.5, fw: 80, fh: 16, mult: 0.3, knock: 0, recT: 0.05, onHit: () => (K.A.p.body.vx = -e.facing * 340) });
            if (hit) yield 0.15, yield* poke(K, { tele: 0.32 });
            else yield 0.5;
          },
        },
        sweep: { w: () => 0, cd: [3, 4], run: (K) => sweep(K) },
      },
      react: { close: "sweep" }, closeD: 26, reactCd: [5, 6.5],
      *low(K) { yield* chop(K, { recT: 0.12 }); yield* poke(K, { tele: 0.32, recT: 0.12 }); yield* sweep(K, { tele: 0.36 }); },
    });
  },
});

// ════ 수지 덩어리 ════ 느림보 — 진액을 밟지 마라
//   몸 납작 부딪치기 0.45/0.12/0.6 · ★진액 뱉기: 맞으면 느려지고 땅에 웅덩이 0.45/—/0.6 · ★굳히기: 1.2초 호박처럼 굳어 0.3배 (끝에 조각 튐) · 굴러 오기 0.5
//   반응: 3타 연속이면 굳히기 · 30%: 터져 둘레 웅덩이 + 작은 덩어리 하나
register("ah_ooze", {
  ...X.pxOoze, speed: 26, sight: 200, atkMul: 0.8,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.hardT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      keep: [0, 40], seen: "wind", idle: { speed: 10, range: 40 },
      moves: {
        slap: { w: (c) => (c.d < 46 && c.ay < 24 ? 2.2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.45, dash: 70, fw: 30, fh: 22, mult: 0.9, knock: 1, fx: "heavy", tint: AMBC, sound: "splat", recT: 0.6 }) },
        spit: { w: (c) => (c.d > 40 && c.d < 220 ? 1.8 : 0), cd: [2.8, 3.6], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "sl_glob", mult: 0.6, el: "earth", st: CHILL(0.45, 1.5), tint: AMBC, chunk: AMBC, scale: 0.9, sound: "splat", foes: !1, onLand: (x) => resin(e, K.A, x, 40, 2.6), recT: 0.6 }) },
        harden: {
          w: () => 0, cd: [4.5, 6],
          *run(K) {
            M.hardT = e.host.time.now + 1200;
            K.A.stop(1), K.A.play("hurt"), K.A.sound("block", 0.5), glowOn(e, AMBC, 1.2);
            yield 0.8;
            K.A.tele(0.4);
            yield 0.4;
            K.A.sound("breakHit", 0.4);
            for (let k = 0; k < 4; k++) K.A.shoot({ sprite: "p_rock", speed: 180, gravity: 500, life: 1, radius: 4 }, e.cx, e.cy - 6, -Math.PI / 2 + (k - 1.5) * 0.6, 0.3, { opts: { tint: AMBC, scale: 0.6 } });
            yield 0.4;
          },
        },
        roll: { w: (c) => (c.d > 50 && c.d < 170 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.5, v: 200, dur: 0.7, mult: 0.7, knock: 1, fw: 22, fh: 22, stun: !1, recT: 0.6 }) },
      },
      react: { spam: "harden" }, reactCd: [3.5, 4.5],
      *low(K) {
        yield* K.area({ tele: 0.6, r: 46, h: 40, mult: 0.8, el: "earth", st: CHILL(0.45, 1.5), tint: AMBC, dust: AMBC, sound: "splat", shake: 1, recT: 0.3, after: function* () { for (const d of [-40, 0, 40]) resin(e, K.A, e.cx + d, 40, 3); } });
        if (!e.opts?.summoned) yield* K.summon({ id: "ah_ooze", n: 1, max: 2, dx: 30, col: AMBC, tele: 0 });
      },
    });
  },
});

// ════ [정예] 텅 빈 갑주 거인 ════ 방패 버티기 거구 — 방패를 내릴 때
//   ★탑 방패: 세우고 다니며 앞쪽을 막음 · 대검 내려찍기 0.6/0.1/1.1 (땅울림 물결) · 방패 밀치기 0.45/0.12 (굳음) · 대검 가로베기 0.55/0.12/0.8
//   ★방패 돌진: 방패를 앞세워 0.6 → 벽까지 밀어붙임 (벽에 박으면 크게 아픔, 빗나가면 어지러움) · 빈 투구 울림: 투구 속에서 메아리 둘레 0.6
//   반응 2: 등 뒤엔 가로베기 · 3타 연속이면 밀치기 · 자세(50%): ★방패가 부서져 진액이 새고, 대검 두 번씩 · 30%: 내려찍기 셋 → 2초 숨참
register("ah_bulwark", {
  ...X.pxBulwark, speed: 26, sight: 260, atkMul: 1.7, heavy: 1,
  blocks(e, S) {
    const M = e.fz?.mem;
    return !!M && !M.broken && e.host.time.now > (M.openT ?? 0) && e.stunT <= 0 && S.dir === -e.facing && !S.pierceShield;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const open = (s) => (M.openT = e.host.time.now + s * 1000);
    const smash = (K, o = {}) => (open(1.8), K.area({ tele: 0.6, r: 50, fwd: 34, h: 30, mult: 1.6, shake: 3, tint: AMBC, dust: 0xa89a88, recT: 1.1, after: function* (h, x, y) { K.A.shoot({ sprite: "p_wave", speed: 230, life: 0.9, radius: 9 }, x, y - 8, e.facing > 0 ? 0 : Math.PI, 0.6, { el: "earth", opts: { tint: AMBC } }); M.broken && resin(e, K.A, x, 50, 3); }, ...o }));
    const cut = (K, o = {}) => (open(1.4), K.strike({ tele: 0.55, fw: 64, fh: 34, mult: 1.3, knock: 1.6, fx: "heavy", tint: STEELC, recT: 0.8, ...o }));
    yield* duel(e, A, {
      keep: [0, 50], seen: "wind", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      get stance() { return M.broken ? "idle" : "guard"; },
      moves: {
        smash: { w: (c) => (c.d < 160 && c.ay < 40 ? 2 : 0), cd: [2.8, 3.6], *run(K) { yield* smash(K, M.broken ? { recT: 0.12 } : {}); M.broken && (yield* smash(K, { tele: 0.45 })); } },
        bash: { w: (c) => (!M.broken && c.d < 46 && c.ay < 30 ? 1.6 : 0), cd: [3, 4], run: (K) => K.strike({ wind: "guard", atk: "guard", tele: 0.45, dash: 120, fw: 30, fh: 40, mult: 0.7, st: STUN(0.5), knock: 2, sound: "block", recT: 0.7 }) },
        cut: { w: (c) => (c.d < 70 && c.ay < 40 ? 1.6 : 0), cd: [2.6, 3.4], *run(K) { yield* cut(K, M.broken ? { recT: 0.12 } : {}); M.broken && (yield* cut(K, { tele: 0.4 })); } },
        ram: { w: (c) => (!M.broken && c.d > 60 && c.d < 230 && c.ay < 30 ? 1.2 : 0), cd: [5, 6.5], run: (K) => K.rush({ wind: "guard", run: "guard", tele: 0.6, v: 230, dur: 1.1, mult: 1.3, knock: 2.2, fw: 30, fh: 44, stunT: 1.6, dust: 0xa89a88, recT: 0.8 }) },
        echo: { w: (c) => (c.d < 90 ? 1 : 0), cd: [5, 6.5], run: (K) => (open(1.2), K.area({ tele: 0.6, r: 70, h: 60, mult: 0.8, el: "arcane", st: STUN(0.4), knock: 1.2, tint: GOLDC, dust: STEELC, sound: "block", shake: 2, recT: 0.8 })) },
        sweep: { w: () => 0, cd: [2.5, 3.5], run: (K) => cut(K, { tele: 0.45, back: -30 }) },
      },
      react: { behind: "sweep", spam: "bash" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.broken = 1; K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx + e.facing * 16, e.cy, 14, STEELC); resin(e, K.A, e.cx, 60, 4); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* smash(K, { tele: k ? 0.45 : 0.6, recT: k < 2 ? 0.12 : 2 }); },
    });
  },
});

// ════ 석궁병 ════ 원거리 — 장전 틈을 노려라
//   ★무거운 볼트: 0.6 겨눔 → 아픈 한 발 → 1.2초 장전 (빈틈) · 낮게 쏘기(뛰어 피함) 0.5 · ★진액 볼트: 맞은 자리에 웅덩이 · 개머리 치기 0.36/0.12/0.5
//   반응: 붙으면 뒤로 · 30%: 두 발 연속 (장전 생략) → 2초 장전
register("ah_xbow", {
  ...X.pxCrossbow, speed: 40, sight: 300, atkMul: 1.1,
  *brain(e, A) {
    const bolt = (K, o = {}) => K.volley({ tele: 0.6, sprite: "p_arrow", speed: 400, mult: 1.1, oy: 18, recT: 1.2, ...o });
    yield* duel(e, A, {
      keep: [140, 200], seen: "wind", idle: { speed: 14 },
      moves: {
        bolt: { w: (c) => (c.d < 320 ? 2.2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => bolt(K) },
        low: { w: (c) => (c.d < 300 && c.ay < 20 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => bolt(K, { tele: 0.5, aim: [2], oy: 6, mult: 0.8, recT: 1 }) },
        resin: { w: (c) => (c.d < 260 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => K.toss({ tele: 0.55, sprite: "p_arrow", g: 400, mult: 0.6, tint: AMBC, scale: 1, foes: !1, onLand: (x) => resin(e, K.A, x, 50, 3), recT: 1 }) },
        butt: { w: (c) => (c.d < 40 && c.ay < 24 ? 1.6 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.36, fw: 26, fh: 22, mult: 0.6, knock: 1.6, recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 60, reactCd: [4, 5],
      *low(K) { yield* bolt(K, { recT: 0.2 }); yield* bolt(K, { tele: 0.45, recT: 2 }); },
    });
  },
});

// ════ 호박 왕잠자리 ════ 비행 — 꺾이는 곳을 읽어라
//   ★꺾어 날기: 두 번 순간 방향을 틀고 0.4 → 꼬리로 내리꽂기 · 꼬리 가시 찌르기 0.4/—/0.8 · 날개 스치기 0.34/0.5 · 진액 방울 둘 0.4
//   반응: 붙으면 위로 · 30%: 꺾어 날기 + 내리꽂기 둘
register("ah_dfly", {
  ...X.pxDragonfly, speed: 150, sight: 280, atkMul: 0.8, altCap: 130,
  *brain(e, A) {
    const sting = (K, o = {}) => K.plunge({ tele: 0.4, v: 420, mult: 0.9, st: BLEED(0.05, 2), stuckT: 0.8, ...o });
    const zig = function* (K) {
      for (let k = 0; k < 2; k++) {
        const vx = (Math.random() < 0.5 ? -1 : 1) * 260, vy = (Math.random() - 0.5) * 160;
        K.A.play("move"), K.A.sound("dash", 0.25);
        for (let t = 0; t < 0.22; t += DT) (e.body.vx = vx, e.body.vy = vy, yield 0);
      }
    };
    yield* duel(e, A, {
      fly: !0, keep: [90, 130], alt: 60, seen: "wind", idle: { rx: 80, ry: 20, speed: 60 },
      moves: {
        dart: { w: (c) => (c.d < 220 ? 2 : 0), cd: [3, 4], *run(K) { yield* zig(K); yield* sting(K); } },
        sting: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => sting(K) },
        graze: { w: (c) => (c.d < 180 ? 1.4 : 0), cd: [2.6, 3.4], run: (K) => K.strafe({ tele: 0.34, v: 360, mult: 0.6 }) },
        drops: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "sl_glob", n: 2, gaps: [0.2], speed: 200, g: 200, mult: 0.4, el: "earth", st: CHILL(0.45, 1.2), tint: AMBC, scale: 0.6, recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { yield* zig(K); yield* sting(K, { stuckT: 0.15 }); yield* sting(K, { tele: 0.36 }); },
    });
  },
});

// ════ 깃발 기수 ════ 지원 근접 — 깃발을 흔들 때 때려라
//   ★깃발 흔들기: 0.9 끊김 → 둘레 동료 회복 + 3초 빨라짐 · 깃대 창끝 길게 찌르기 0.45/0.12/0.6 · 깃발 휘감기(휘둘러 시야 가림) 0.45 · 깃대 내려찍기 0.55/0.1/0.8
//   반응: 3타 연속이면 깃발 휘감기 · 30%: 깃발을 땅에 꽂음 → 둘레 동료 크게 회복 + 자기도
register("ah_banner", {
  ...X.pxBearer, speed: 46, sight: 260, atkMul: 0.9,
  *brain(e, A) {
    const wave = function* (K, k = 0.1, tl = 0.9) {
      if (!(yield* K.channel({ tele: tl, anim: "rally", col: GOLDC }))) return;
      K.A.once("rally"), K.A.sound("buff", 0.6), e.host.fx.anim("ring", e.cx, e.cy, { scale: 3, tint: GOLDC });
      rally(e, 180, k, 3000);
      yield 0.4;
    };
    yield* duel(e, A, {
      keep: [40, 70], seen: "rally", idle: { speed: 16 },
      moves: {
        wave: { w: (c) => (allies(e, 180).length && c.d > 50 ? 1.6 : 0), cd: [7, 9], kind: "ranged", run: (K) => wave(K) },
        thrust: { w: (c) => (c.d < 74 && c.ay < 20 ? 2.2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.45, dash: 80, fw: 60, fh: 12, y: -8, mult: 0.9, knock: 1, fx: "slash", tint: GOLDC, recT: 0.6 }) },
        flag: { w: (c) => (c.d < 60 ? 1.2 : 0), cd: [4, 5], run: (K) => K.strike({ wind: "rally", atk: "rally", tele: 0.45, fw: 50, fh: 40, mult: 0.4, knock: 0.4, tint: REDC, recT: 0.5, onHit: () => K.A.blind(1) }) },
        slam: { w: (c) => (c.d < 60 && c.ay < 30 ? 1.4 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.55, r: 36, fwd: 30, h: 26, mult: 1, tint: GOLDC, recT: 0.8 }) },
      },
      react: { spam: "flag" }, reactCd: [3.5, 4.5],
      *low(K) {
        if (!(yield* K.channel({ tele: 1, anim: "rally", col: GOLDC }))) return;
        K.A.sound("buff", 0.8), e.host.fx.anim("ring", e.cx, e.cy, { scale: 4, tint: GOLDC });
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.15), rally(e, 220, 0.2, 4000);
        yield 0.6;
      },
    });
  },
});

// ════ [정예] 기마 창기사 ════ 돌격 거구 — 창끝이 내려오면 뛰어라
//   ★창 낮추고 질주: 0.7 → 일직선 (크게 아프고 멀리 날림, 지나쳐서 돌아옴) · 창 찌르기 0.45/0.12/0.6 · 말발굽 짓밟기 0.5/0.1/0.8 · 미늘창병 부르기 0.9 끊김
//   ★말 앞발 들기: 0.6 일어섰다 내려찍기(둘레 땅울림) · 창 휘두르기(뒤까지) 0.5/0.12/0.7
//   반응 2: 등 뒤엔 휘두르기 · 3타 연속이면 앞발 들기 · 자세(50%): ★투구가 벗겨져 질주 왕복 둘 · 30%: 질주 셋 → 2초 숨참
register("ah_lancer", {
  ...X.pxLancer, speed: 70, sight: 320, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const charge = (K, o = {}) => K.rush({ tele: 0.7, v: 360, dur: 1.2, mult: 1.6, knock: 2.4, fw: 40, fh: 30, stunT: 1.4, dust: 0xa89a88, recT: 0.9, ...o });
    const rear = (K) => K.area({ tele: 0.6, r: 64, h: 30, mult: 1.3, shake: 3, tint: GOLDC, dust: 0xa89a88, recT: 0.9 });
    yield* duel(e, A, {
      keep: [80, 140], seen: "wind", seenSound: "bossRoar", idle: { speed: 18, range: 60 },
      moves: {
        charge: { w: (c) => (c.d < 280 && c.ay < 30 ? 2.2 : 0), cd: [3.5, 4.5], *run(K) { const r = yield* charge(K, M.helm ? { recT: 0.1, stun: !1 } : {}); if (M.helm && r !== "broken") (e.facing = dirTo(K.A)), yield* charge(K, { tele: 0.45 }); } },
        thrust: { w: (c) => (c.d < 70 && c.ay < 30 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.45, dash: 80, fw: 60, fh: 16, y: -10, mult: 1.1, knock: 1.2, fx: "slash", tint: STEELC, recT: 0.6 }) },
        stomp: { w: (c) => (c.d < 50 ? 1.4 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.5, r: 36, fwd: 20, h: 26, mult: 1.1, knock: 1, tint: STEELC, recT: 0.8 }) },
        call: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, col: GOLDC }))) return; yield* K.summon({ id: "ah_footman", n: 2, max: 3, dx: 50, col: GOLDC, tele: 0 }); } },
        rear: { w: (c) => (c.d < 70 ? 1 : 0), cd: [4.5, 6], run: rear },
        sweep: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.5, fw: 60, fh: 30, back: -40, mult: 1, knock: 1.8, fx: "heavy", tint: STEELC, recT: 0.7 }) },
      },
      react: { behind: "sweep", spam: "rear" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.helm = 1; K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.body.y - 40, 12, STEELC); yield 0.8; } },
      *low(K) { for (let k = 0; k < 3; k++) { e.facing = dirTo(K.A); yield* charge(K, { tele: k ? 0.5 : 0.7, stun: !1, recT: k < 2 ? 0.15 : 2 }); } },
    });
  },
});

// ════ 태엽 매 ════ 비행 — 태엽 소리가 멈추면
//   ★태엽 감기: 0.6 높이 올라 째깍 → 칼깃 접고 내리꽂기 (출혈) · 칼깃 날리기 셋(부채) 0.45 · 스치기 0.36/0.5 · ★태엽 풀림: 빠르게 둘레를 세 번 스침
//   반응: 붙으면 위로 · 30%: 태엽 내리꽂기 둘
register("ah_clock", {
  ...X.pxClockFalcon, speed: 130, sight: 300, atkMul: 0.9, altCap: 150,
  *brain(e, A) {
    const wound = function* (K, o = {}) {
      K.A.sound("block", 0.2);
      for (let t = 0; t < 0.6; t += DT) (K.A.flyTo(K.A.p.cx - e.facing * 40, K.A.p.body.y - 160, e.speed * 1.5), Math.random() < 0.3 && e.host.fx.burst("spark", e.cx, e.cy, 1, GOLDC), yield 0);
      yield* K.plunge({ tele: 0.45, v: 440, mult: 1.1, st: BLEED(0.06, 2.5), stuckT: 0.9, ...o });
    };
    yield* duel(e, A, {
      fly: !0, keep: [100, 140], alt: 90, seen: "wind", idle: { rx: 80, ry: 16, speed: 60 },
      moves: {
        dive: { w: (c) => (c.d < 240 ? 2.2 : 0), cd: [3, 4], run: (K) => wound(K) },
        quills: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [2.8, 3.6], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_thorn", fan: 3, spread: 0.22, speed: 260, mult: 0.45, st: BLEED(0.04, 1.5), tint: STEELC, recT: 0.5 }) },
        graze: { w: (c) => (c.d < 180 ? 1.4 : 0), cd: [2.6, 3.4], run: (K) => K.strafe({ tele: 0.36, v: 340, mult: 0.7 }) },
        unwind: { w: (c) => (c.d < 160 ? 1 : 0), cd: [6, 7.5], *run(K) { for (let k = 0; k < 3; k++) yield* K.strafe({ tele: k ? 0.34 : 0.45, v: 380, mult: 0.5 }); yield 0.4; } },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { yield* wound(K, { stuckT: 0.15 }); yield* wound(K); },
    });
  },
});

// ════ 날개 투구 ════ 비행 돌격 — 튕겨 나올 때
//   ★투구 들이받기: 0.45 → 일직선 (맞으면 잠깐 굳음, 맞든 안 맞든 튕겨 나가 다시 날아듦 0.4) · 깃 날개 베기 0.4/0.12 · 빙글 돌기(둘레) 0.45 · 투구 속 울림 0.5 (굳음)
//   반응: 붙으면 빙글 돌기 · 30%: 들이받기 셋 연속
register("ah_helm", {
  ...X.pxWingHelm, speed: 110, sight: 260, atkMul: 0.9, altCap: 110,
  *brain(e, A) {
    const butt = function* (K, tl = 0.45, back = 0.4) {
      K.A.face(), K.A.tele(tl), K.A.play("wind");
      for (let t = 0; t < tl; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, yield 0);
      K.A.once("atk"), K.A.sound("dash", 0.5);
      const p = K.A.p, dx = p.cx - e.cx, dy = p.cy - e.cy, L = Math.hypot(dx, dy) || 1;
      let hit = !1;
      for (let t = 0; t < 0.6 && !hit; t += DT) (e.body.vx = (dx / L) * 380, e.body.vy = (dy / L) * 380, !hit && e.playerInRect(e.cx - 12, e.body.y - 20, 24, 22) && ((hit = !0), e.hit(0.8, !0, "phys", STUN(0.4), 1)), yield 0);
      e.body.vx = -(dx / L) * 260, e.body.vy = -180, K.A.play("hurt"), K.A.sound("block", 0.5);
      yield back;
    };
    yield* duel(e, A, {
      fly: !0, keep: [80, 120], alt: 30, seen: "wind", idle: { rx: 50, ry: 14, speed: 40 },
      moves: {
        butt: { w: (c) => (c.d < 220 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => butt(K) },
        wing: { w: (c) => (c.d < 50 && c.ay < 40 ? 1.8 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.4, fw: 34, fh: 28, mult: 0.7, knock: 1, fx: "slash", tint: STEELC, recT: 0.5 }) },
        spin: { w: () => 0, cd: [3, 4], run: (K) => K.area({ tele: 0.45, r: 40, h: 50, mult: 0.7, knock: 1.6, tint: STEELC, recT: 0.6 }) },
        ring: { w: (c) => (c.d < 80 ? 1 : 0), cd: [4.5, 6], run: (K) => K.area({ tele: 0.5, r: 56, h: 70, mult: 0.3, el: "arcane", st: STUN(0.5), knock: 0.4, tint: GOLDC, sound: "block", shake: 1, recT: 0.6 }) },
      },
      react: { close: "spin" }, closeD: 30, reactCd: [3, 4],
      *low(K) { yield* butt(K, 0.45, 0.25); yield* butt(K, 0.36, 0.25); yield* butt(K, 0.36, 0.6); },
    });
  },
});

// ════ 망령 전령 ════ 지원 원거리(비행) — 나팔 소리 사이로
//   ★나팔 물결: 소리 물결을 보내 밀어냄 0.55 · ★깨우기: 둘레 동료를 북돋음 0.9 끊김 · 혼령 불꽃 셋 0.45/—/0.5 · ★진군 나팔: 0.7 → 내 둘레에 혼령 창 둘이 꽂힘
//   반응: 붙으면 나팔 물결 · 시전에 맞으면 끊김 · 30%: 긴 나팔 — 물결 셋
register("ah_herald", {
  ...X.pxHerald, speed: 60, sight: 300, atkMul: 0.9, altCap: 100,
  *brain(e, A) {
    const horn = (K, o = {}) => push(e, K.A, { tele: 0.55, shot: !0, mult: 0.4, sound: "bossRoar", ...o });
    yield* duel(e, A, {
      fly: !0, keep: [120, 170], alt: 40, seen: "wind", seenSound: "bossRoar", idle: { rx: 40, ry: 10, speed: 24 },
      moves: {
        horn: { w: (c) => (c.d < 200 ? 1.1 : 0), cd: [4.5, 5.5], kind: "ranged", run: (K) => horn(K) },
        wake: { w: () => (allies(e, 200).length ? 1.4 : 0), cd: [7, 9], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, col: GOLDC }))) return; K.A.sound("buff", 0.6), e.host.fx.anim("ring", e.cx, e.cy, { scale: 3, tint: GOLDC }); rally(e, 200, 0.1, 3000); yield 0.4; } },
        flames: { w: (c) => (c.d < 280 ? 2 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_orb", n: 3, gaps: [0.16], speed: 220, mult: 0.45, el: "arcane", tint: 0x90d0ff, scale: 0.7, recT: 0.5 }) },
        spears: { w: (c) => (c.d < 260 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => K.spike({ tele: 0.7, n: 2, gap: 0.25, h: 50, w: 18, mult: 0.7, el: "arcane", col: 0x90d0ff, tellC: GOLDC }) },
      },
      react: { close: "horn" }, closeD: 40, reactCd: [5, 6],
      *low(K) { for (let k = 0; k < 3; k++) yield* horn(K, { tele: k ? 0.4 : 0.6, recT: 0.15 }); yield 0.5; },
    });
  },
});

// ════ [정예] 전투 그리폰 ════ 비행 거구 — 높이 올라가면 표시를 보라
//   ★높이서 발톱 내리꽂기 0.55/—/1.0 (출혈) · 날갯짓 돌풍 세 갈래 0.55 (밀려남) · 울부짖기: 가까우면 굳음 0.6 · 태엽 매 부르기 0.9 끊김
//   ★낚아채 던지기: 잡으면 들어 올렸다 땅에 내던짐 0.5 · 부리 쪼기 셋 0.4 · 꼬리 휘두르기(뒤) 0.4
//   반응 2: 붙으면 꼬리 · 시전엔 돌풍 · 자세(50%): ★갑옷이 떨어져 빨라지고 내리꽂기 뒤 바로 돌풍 · 30%: 내리꽂기 셋 → 2초 내려앉음
register("ah_griffon", {
  ...X.pxGriffon, speed: 120, sight: 340, atkMul: 1.6, altCap: 150,
  *brain(e, A) {
    const M = e.fz.mem;
    const gust = (K, o = {}) => K.volley({ wind: "gust", atk: "gust", tele: 0.55, sprite: "p_wave", fan: 3, spread: 0.3, speed: 240, mult: 0.5, el: "wind", tint: 0xe0f0ff, recT: 0.6, ...o });
    const talon = function* (K, o = {}) {
      yield* K.plunge({ tele: 0.55, v: 440, mult: 1.3, st: BLEED(0.08, 2.5), stuckT: 1, ...o });
      M.bare && (yield* gust(K, { tele: 0.4 }));
    };
    const snatch = function* (K) {
      K.A.face(), K.A.tele(0.5);
      for (let t = 0; t < 0.5; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, K.A.play("wind"), yield 0);
      K.A.once("atk"), K.A.sound("dash", 0.6);
      const p = K.A.p, dx = p.cx - e.cx, dy = p.body.y - 14 - e.body.y, L = Math.hypot(dx, dy) || 1;
      let got = !1;
      for (let t = 0; t < 0.6 && !got; t += DT) (e.body.vx = (dx / L) * 420, e.body.vy = (dy / L) * 420, (got = e.playerInRect(e.cx - 16, e.body.y - 20, 32, 28) && !(p.iframes > 0) && !p.dead), yield 0);
      if (!got) return void (K.A.play("move"), yield 0.9);
      used(e, "snatchHit");
      for (let t = 0; t < 0.6 && !p.dead; t += DT) ((e.body.vx = e.facing * 40), (e.body.vy = -180), (p.body.x = e.cx - p.body.w / 2), (p.body.y = e.body.y + 30), (p.body.vx = p.body.vy = 0), yield 0);
      p.body.vy = 500, p.body.vx = e.facing * 120;
      e.hit(0.9, !1, "phys", STUN(0.4), 0.3);
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [110, 160], alt: 90, seen: "gust", seenSound: "bossRoar", idle: { rx: 80, ry: 16, speed: 50 },
      moves: {
        talon: { w: (c) => (c.d < 260 ? 2 : 0), cd: [3, 4], run: (K) => talon(K) },
        gust: { w: (c) => (c.d < 280 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => gust(K) },
        roar: { w: (c) => (c.d < 90 ? 1 : 0), cd: [5, 6.5], run: (K) => K.area({ tele: 0.6, r: 70, h: 90, mult: 0.3, st: STUN(0.6), knock: 0.6, tint: GOLDC, sound: "bossRoar", shake: 2, recT: 0.6 }) },
        call: { w: () => (allies(e, 240).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, col: GOLDC }))) return; yield* K.summon({ id: "ah_clock", n: 2, max: 3, dx: 50, col: GOLDC, tele: 0 }); } },
        snatch: { w: (c) => (c.d < 200 ? 1.2 : 0), cd: [6, 8], run: snatch },
        peck: { w: (c) => (c.d < 50 && c.ay < 40 ? 1.6 : 0), cd: [2.4, 3.2], *run(K) { for (let k = 0; k < 3; k++) yield* K.strike({ tele: k ? 0.32 : 0.4, fw: 30, fh: 26, mult: 0.5, knock: k === 2 ? 1.2 : 0.2, tint: GOLDC, recT: k === 2 ? 0.6 : 0.08 }); } },
        tail: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 30, back: -36, mult: 0.8, knock: 1.6, recT: 0.6 }) },
      },
      react: { close: "tail", cast: "gust" }, closeD: 34, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.bare = 1, (e.speed *= 1.2); K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.cy, 14, STEELC); yield 0.8; } },
      *low(K) {
        for (let k = 0; k < 3; k++) {
          for (let t = 0; t < 0.4; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 170, e.speed * 1.5), yield 0);
          yield* K.plunge({ tele: k ? 0.45 : 0.55, v: 440, mult: 1.2, st: BLEED(0.06, 2), stuckT: k < 2 ? 0.15 : 2 });
        }
      },
    });
  },
});
