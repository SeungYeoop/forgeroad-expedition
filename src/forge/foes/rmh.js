// 미스트혼 몬스터 12종 행동 (그림은 px_mh.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_mh.js";
import { DT, STUN, CHILL, BURN, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const MC = 0xc8d8d8, LC = 0xffc060, WC = 0xd8c8a0, FC = 0xd0f0ff;
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 발밑 뿌리 찌르기 (예고 자리 → 솟음)
function* root(e, A, o = {}) {
  const x = o.x ?? A.p.cx, gy = groundY(e, x), w = o.w ?? 24;
  A.tele(o.tele ?? 0.6, { bar: [x, w] });
  for (let t = 0; t < (o.tele ?? 0.6); t += DT) (Math.random() < 0.4 && e.host.fx.burst("dust", x + (Math.random() - 0.5) * w, gy - 2, 1, 0x6a5030), yield 0);
  A.sound("thud", 0.5), e.host.fx.burst("chunk", x, gy - 4, 6, 0x6a5030);
  yield* window(e, () => [x - w / 2, gy - (o.h ?? 44), w, o.h ?? 44], () => e.hit(o.mult ?? 0.8, !1, "phys", o.st ?? STUN(0.3), 0.6, !0), 0.14);
}

// ════ 등불 허수아비 ════ 근접 — 등불이 커지면 물러나라
//   ★기둥째 깡충 덮치기: 0.45 → 뛰어 내려찍음 · 녹슨 낫 휘두르기 둘 0.45/0.35 (출혈) · ★등불 키우기: 0.6 → 불씨 다섯 흩뿌림 (불 웅덩이) · 기둥 돌기: 0.4 → 둘레 낫
//   30%: 등불이 터져 머리가 타오름 — 불씨 둘 연속
register("mh_scarecrow", {
  ...X.pxScarecrow, speed: 40, sight: 240, atkMul: 1,
  *brain(e, A) {
    const embers = (K, o = {}) => K.toss({ tele: 0.6, wind: "glow", atk: "glow", sprite: "p_orb", g: 460, n: 5, gap: 0.06, spread: 70, mult: 0.35, el: "fire", st: BURN(0.04, 1.5), tint: LC, scale: 0.6, recT: 0.6, onLand: (x, y) => K.A.zone(x, y, 18, 2.5, 0.04, { el: "fire", st: BURN(0.03, 1), kind: "fire" }), ...o });
    yield* duel(e, A, {
      keep: [40, 80], seen: "glow", idle: { speed: 12, range: 40 },
      moves: {
        hop: { w: (c) => (c.d > 40 && c.d < 160 ? 1.8 : 0), cd: [3, 4], run: (K) => K.pounce({ tele: 0.45, vy: 360, r: 30, mult: 0.9, knock: 0.8, recT: 0.6 }) },
        scythe: { w: (c) => (c.d < 60 && c.ay < 30 ? 2.2 : 0), cd: [2.2, 3], *run(K) { yield* K.strike({ tele: 0.45, fw: 50, fh: 30, mult: 0.6, st: BLEED(0.03, 1), knock: 0.1, fx: "slash", tint: MC, recT: 0.08 }); yield* K.strike({ tele: 0.35, fw: 50, fh: 30, mult: 0.7, st: BLEED(0.03, 1), knock: 1.2, fx: "slash", tint: MC, recT: 0.6 }); } },
        embers: { w: (c) => (c.d < 220 ? 1.6 : 0), cd: [4, 5], kind: "ranged", run: (K) => embers(K) },
        spin: { w: (c) => (c.d < 50 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.4, r: 46, h: 34, mult: 0.7, st: BLEED(0.03, 1), knock: 1.4, tint: MC, recT: 0.6 }) },
      },
      *low(K) { glowOn(e, LC, 99), K.A.sound("explosion", 0.5); yield* embers(K, { tele: 0.5, recT: 0.1 }); yield* embers(K, { tele: 0.35 }); },
    });
  },
});

// ════ 흰 족제비 ════ 아주 빠른 근접 — 일어서면 방향이 바뀐다
//   ★물결 달려들기 목덜미 물기: 0.4 → 낮게 내달려 문다 (출혈) · ★두리번 꺾기: 뒷발로 섬(0.5) → 갑자기 반대쪽으로 꺾어 물기 · 할퀴고 튀기 0.3 · 몸 휘감아 물기 0.4 (묶임)
//   반응: 3타 연속이면 두리번 · 30%: 달려들기 셋
register("mh_stoat", {
  ...X.pxStoat, speed: 104, sight: 240, atkMul: 0.8,
  *brain(e, A) {
    const dart = (K, o = {}) => K.strike({ tele: 0.4, dash: 300, fw: 30, fh: 14, mult: 0.6, st: BLEED(0.03, 1), knock: 0.8, win: 0.16, recT: 0.5, ...o });
    const feint = function* (K) {
      K.A.stop(1), K.A.play("rear"), K.A.tele(0.5);
      yield 0.5;
      const s = Math.random() < 0.5 ? 1 : -1;
      for (let t = 0; t < 0.25; t += DT) (e.body.vx = s * 260, K.A.play("move"), yield 0);
      e.facing = dirTo(K.A);
      yield* dart(K, { tele: 0.2 });
    };
    yield* duel(e, A, {
      keep: [50, 110], seen: "rear", idle: { speed: 40, range: 80 },
      moves: {
        dart: { w: (c) => (c.d < 180 && c.ay < 20 ? 2.2 : 0), cd: [2.2, 3], run: (K) => dart(K) },
        feint: { w: (c) => (c.d < 160 ? 1.4 : 0), cd: [4, 5], run: feint },
        claw: { w: (c) => (c.d < 34 ? 1.4 : 0), cd: [2.2, 3], *run(K) { yield* K.strike({ tele: 0.3, fw: 24, fh: 16, mult: 0.4, knock: 0.4, recT: 0.05 }); for (let t = 0; t < 0.25; t += DT) (e.body.vx = -e.facing * 280, yield 0); K.A.stop(1); yield 0.3; } },
        wrap: { w: (c) => (c.d < 40 && c.ay < 20 ? 1 : 0), cd: [5, 6.5], run: (K) => K.strike({ tele: 0.4, fw: 26, fh: 20, mult: 0.5, st: STUN(0.6), knock: 0.2, recT: 0.6 }) },
      },
      react: { spam: "feint" }, reactCd: [5, 6.5],
      *low(K) { for (let k = 0; k < 3; k++) (e.facing = dirTo(K.A)), yield* dart(K, { tele: k ? 0.3 : 0.4, recT: k < 2 ? 0.12 : 0.6 }); },
    });
  },
});

// ════ 덫사냥꾼 ════ 원거리 — 덫을 밟지 말고 파고들어라
//   ★석궁: 겨눔(0.55) → 빠른 볼트 · ★쇠 덫 깔기: 내 앞길에 둘 던짐 (밟으면 묶이고 출혈) · 개머리 치기 0.35 → 물러남 · 그물 던지기 0.5 (느려짐)
//   반응: 붙으면 개머리 · 30%: 볼트 셋 연사
register("mh_trapper", {
  ...X.pxTrapper, speed: 50, sight: 320, atkMul: 1,
  *brain(e, A) {
    const bolt = (K, o = {}) => K.volley({ tele: 0.55, sprite: "p_arrow", speed: 420, mult: 0.8, lead: 0.4, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [140, 200], seen: "wind", idle: { speed: 16, range: 50 },
      moves: {
        bolt: { w: (c) => (c.d > 60 && c.d < 320 ? 2.2 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => bolt(K) },
        traps: { w: (c) => (c.d > 50 && c.d < 240 ? 1.4 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => K.toss({ tele: 0.45, wind: "throw", atk: "throw", sprite: "p_rock", g: 520, n: 2, gap: 0.1, spread: 40, mult: 0.2, tint: 0x808890, scale: 0.6, recT: 0.5, onLand: (x, y) => K.A.zone(x, y, 18, 5, 0.08, { el: "phys", st: STUN(0.8), kind: "slime" }) }) },
        butt: { w: (c) => (c.d < 40 ? 1.4 : 0), cd: [3, 4], *run(K) { yield* K.strike({ tele: 0.35, fw: 30, fh: 26, mult: 0.6, knock: 1.8, recT: 0.1 }); for (let t = 0; t < 0.3; t += DT) (e.body.vx = -e.facing * 220, yield 0); K.A.stop(1); yield 0.3; } },
        net: { w: (c) => (c.d < 200 ? 1 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => K.volley({ tele: 0.5, wind: "throw", atk: "throw", sprite: "sl_glob", speed: 220, g: 300, mult: 0.25, st: CHILL(0.6, 1.8), tint: 0xa09070, scale: 0.9, recT: 0.5 }) },
      },
      react: { close: "butt" }, closeD: 34, reactCd: [5, 6],
      *low(K) { yield* bolt(K, { n: 3, gaps: [0.18], tele: 0.5 }); },
    });
  },
});

// ════ [정예] 목 없는 기사 ════ 기병 — 머리가 울면 얼어붙는다
//   ★죽은 말 돌진: 안개를 가르며(0.7) 일직선 · 쇠사슬 철퇴 크게 휘두르기 0.6 (넓게) · ★머리의 비명: 옆구리 머리가 입을 벌림(0.8 끊김) → 둘레 얼어붙음 · 말 앞발 내려찍기 0.55
//   철퇴 던져 당기기: 0.55 → 끌려와 짓밟힘 · 말 뒷발 차기 0.4
//   반응 2: 등 뒤엔 뒷발 · 3타 연속이면 철퇴 휘두르기 · 자세(50%): ★갑옷이 깨져 돌진 뒤 되돌아 한 번 더 · 30%: 돌진 셋 → 2초 숨참
register("mh_dullahan", {
  ...X.pxDullahan, speed: 70, sight: 360, atkMul: 1.9, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const gallop = function* (K, o = {}) {
      yield* K.rush({ tele: 0.7, wind: "rear", run: "gallop", v: 340, dur: 1.1, mult: 1.3, knock: 2.2, fw: 50, fh: 44, stunT: 1.2, dust: MC, recT: M.broke ? 0.15 : 0.9, ...o });
      if (M.broke && !o.once) { e.facing = dirTo(K.A); yield* K.rush({ tele: 0.4, run: "gallop", v: 340, dur: 1, mult: 1.2, knock: 2, fw: 50, fh: 44, stunT: 1.2, dust: MC, recT: 0.9 }); }
    };
    const flail = (K, o = {}) => K.strike({ tele: 0.6, fw: 90, fh: 50, back: -20, mult: 1.3, knock: 1.8, fx: "heavy", tint: 0x808890, recT: 0.9, ...o });
    yield* duel(e, A, {
      keep: [70, 160], seen: "rear", seenSound: "bossRoar", idle: { speed: 18, range: 60 },
      moves: {
        gallop: { w: (c) => (c.d > 80 && c.d < 320 && c.ay < 30 ? 2 : 0), cd: [4, 5], run: (K) => gallop(K) },
        flail: { w: (c) => (c.d < 100 && c.ay < 40 ? 2.2 : 0), cd: [2.8, 3.6], run: (K) => flail(K) },
        wail: {
          w: (c) => (c.d < 130 ? 1 : 0), cd: [8, 10],
          *run(K) {
            if (!(yield* K.channel({ tele: 0.8, col: FC }))) return;
            K.A.sound("shriek", 0.9);
            yield* K.area({ tele: 0, r: 100, h: 70, mult: 0.6, el: "ice", st: CHILL(0.7, 2), knock: 0.6, tint: FC, dust: FC, recT: 0.5 });
          },
        },
        rear: { w: (c) => (c.d < 70 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.55, wind: "rear", atk: "atk", r: 40, fwd: 30, h: 34, mult: 1.2, st: STUN(0.4), shake: 3, tint: MC, dust: MC, recT: 0.9 }) },
        chain: {
          w: (c) => (c.d > 90 && c.d < 200 && c.ay < 30 ? 1 : 0), cd: [5.5, 7],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.55, fw: 200, fh: 16, y: -8, mult: 0.4, knock: 0, tint: 0x808890, recT: 0.05 });
            if (!hit) return void (yield 0.7);
            for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 40 - K.A.p.cx) * 6, yield 0);
            yield* K.area({ tele: 0.35, wind: "rear", atk: "atk", r: 40, fwd: 30, h: 34, mult: 1.1, shake: 2, tint: MC, dust: MC, recT: 0.8 });
          },
        },
        kick: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 44, fh: 30, back: -56, mult: 0.9, knock: 2, recT: 0.6 }) },
      },
      react: { behind: "kick", spam: "flail" }, reactCd: [5, 6],
      posture: { at: 0.5, *run(K) { M.broke = 1; K.A.play("rear"), K.A.sound("breakHit", 0.9); glowOn(e, FC, 99); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) (e.facing = dirTo(K.A)), yield* gallop(K, { tele: k ? 0.45 : 0.7, recT: k < 2 ? 0.15 : 2, once: 1 }); },
    });
  },
});

// ════ 입 벌린 그루터기 ════ 매복 — 그루터기를 함부로 지나지 마라
//   ★그루터기인 척 (0.3배) · ★입 쩍 벌려 물기: 가까우면 껍질이 들썩(0.45) → 크게 문다 · 뿌리 발 휘감기: 내 발밑(0.6) → 묶임 · 느릿 쫓아와 들이받기 0.5
//   반응: 3타 연속이면 다시 숨기 · 30%: 물기 둘
register("mh_stump", {
  ...X.pxStump, speed: 26, sight: 180, atkMul: 1.1, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.hidden ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const chomp = function* (K, tl = 0.45) { M.hidden = 0; yield* K.strike({ tele: tl, fw: 40, fh: 40, mult: 1.1, knock: 1.4, fx: "heavy", tint: 0x6a5030, recT: 0.6 }); };
    yield* duel(e, A, {
      keep: [0, 50], seen: "hide", hide: !0, hideAnim: "hide", idle: { speed: 8 },
      moves: {
        chomp: { w: (c) => (c.d < 60 && c.ay < 34 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => chomp(K) },
        roots: { w: (c) => (c.d < 200 ? 1.4 : 0), cd: [4, 5], kind: "ranged", *run(K) { M.hidden = 0, K.A.stop(1); yield* root(e, K.A, { st: STUN(0.8), mult: 0.5 }); yield 0.5; } },
        butt: { w: (c) => (c.d > 40 && c.d < 120 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], *run(K) { M.hidden = 0; yield* K.rush({ tele: 0.5, v: 160, dur: 0.6, mult: 0.9, knock: 1.4, fw: 30, fh: 34, stun: !1, recT: 0.7 }); } },
        hide: { w: () => 0, cd: [4, 5], *run(K) { M.hidden = 1, K.A.play("hide"), K.A.stop(1), K.A.sound("thud", 0.3); yield 1.2; } },
      },
      react: { spam: "hide" }, reactCd: [3.5, 4.5],
      *low(K) { yield* chomp(K, 0.45); yield* chomp(K, 0.35); },
    });
  },
});

// ════ 통곡하는 드라이어드 ════ 원거리 — 울음을 피해 다가가라
//   ★울부짖음 부채꼴: 입을 벌림(0.6) → 앞으로 퍼짐 (느려짐·밀려남) · ★발밑 뿌리: 예고 0.6 → 찌름 · 가지 손 할퀴기 0.4 · 가시 잎 셋 0.45
//   반응: 붙으면 할퀴기 · 30%: 뿌리 셋 줄지어
register("mh_dryad", {
  ...X.pxDryad, speed: 30, sight: 300, atkMul: 0.9,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [120, 180], seen: "wail", idle: { speed: 8, range: 30 },
      moves: {
        wail: { w: (c) => (c.d < 180 && c.ay < 50 ? 2 : 0), cd: [3.5, 4.5], kind: "ranged", *run(K) { yield* K.strike({ tele: 0.6, wind: "wail", atk: "wail", fw: 170, fh: 60, y: -10, mult: 0.5, el: "ice", st: CHILL(0.6, 1.8), knock: 2, sound: "shriek", tint: MC, recT: 0.6 }); } },
        roots: { w: (c) => (c.d < 260 ? 1.8 : 0), cd: [3, 4], kind: "ranged", *run(K) { K.A.stop(1), K.A.play("wind"); yield* root(e, K.A); yield 0.5; } },
        claw: { w: (c) => (c.d < 50 ? 1.4 : 0), cd: [2.6, 3.4], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 34, mult: 0.7, st: BLEED(0.03, 1), knock: 1.4, fx: "slash", tint: 0x6a5030, recT: 0.5 }) },
        leaves: { w: (c) => (c.d < 260 ? 1.4 : 0), cd: [2.8, 3.6], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_thorn", n: 3, gaps: [0.14], speed: 240, mult: 0.4, tint: 0x90a060, recT: 0.5 }) },
      },
      react: { close: "claw" }, closeD: 34, reactCd: [3, 4],
      *low(K) { K.A.stop(1), K.A.play("wail"); const p = K.A.p.cx, d = dirTo(K.A); for (let k = 0; k < 3; k++) yield* root(e, K.A, { x: p - d * 40 + d * k * 40, tele: k ? 0.3 : 0.6 }); yield 0.6; },
    });
  },
});

// ════ 대벌레 ════ 매복 — 마른 가지가 움직인다
//   ★마른 가지인 척: 맞기 전엔 가만히 (가까이 와도) · ★낫 앞다리 길게 내리치기: 0.5 → 길게 · 성큼 물러났다 다시 다가오기 · 몸 흔들어 흉내: 0.6 동안 흔들 → 갑자기 두 번 내리치기
//   30%: 내리치기 셋
register("mh_stick", {
  ...X.pxStick, speed: 44, sight: 160, atkMul: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const chop = (K, o = {}) => K.strike({ tele: 0.5, fw: 70, fh: 30, y: -6, mult: 0.9, knock: 1.2, fx: "slash", tint: WC, recT: 0.6, ...o });
    while (!M.woke && e.hp >= e.maxHp) (A.play("idle"), A.stop(1), yield 0.1);
    M.woke = 1;
    yield* duel(e, A, {
      keep: [60, 80], seen: "wind", idle: { speed: 12, range: 30 },
      moves: {
        chop: { w: (c) => (c.d < 80 && c.ay < 30 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => chop(K) },
        step: { w: (c) => (c.d < 50 ? 1.4 : 0), cd: [3, 4], *run(K) { for (let t = 0; t < 0.4; t += DT) (e.body.vx = -dirTo(K.A) * 180, K.A.play("move"), yield 0); K.A.stop(1); yield 0.3; e.facing = dirTo(K.A); yield* chop(K, { tele: 0.4, dash: 120 }); } },
        sway: { w: (c) => (c.d < 100 ? 1.2 : 0), cd: [4.5, 6], *run(K) { K.A.stop(1); for (let t = 0; t < 0.6; t += DT) (e.body.x += Math.sin(t * 20) * 0.5, K.A.play("idle"), yield 0); yield* chop(K, { tele: 0.25, recT: 0.06 }); yield* chop(K, { tele: 0.3 }); } },
      },
      *low(K) { for (let k = 0; k < 3; k++) yield* chop(K, { tele: k ? 0.32 : 0.45, recT: k < 2 ? 0.06 : 0.7 }); },
    });
  },
});

// ════ [정예] 웬디고 ════ 사냥꾼 — 안개가 짙어지면 등 뒤
//   ★긴 팔 할퀴기 둘: 0.5/0.35 (출혈) · 네 발 덮치기 0.55 · ★서리 울부짖음: 0.8 끊김 → 둘레 서리 (느려짐) · ★굶주림: 맞힐 때마다 체력 조금 회복 · 물어뜯기: 0.45 → 물리면 1초 뜯김
//   뿔 들이받기 0.45 · 뒷발 차기(뒤) 0.4
//   반응 2: 등 뒤엔 뒷발 · 3타 연속이면 울부짖음 · 자세(50%): ★안개 걸음 — 안개 속으로 사라졌다(0.6) 등 뒤에서 덮침 · 30%: 안개 걸음 셋 → 2초 숨참
register("mh_wendigo", {
  ...X.pxWendigo, speed: 74, sight: 360, atkMul: 1.9,
  *brain(e, A) {
    const M = e.fz.mem;
    e.sprite?.setAlpha?.(1);
    const feed = () => (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.015));
    const claws = function* (K, end = 0.8) {
      (yield* K.strike({ tele: 0.5, fw: 56, fh: 40, mult: 0.8, st: BLEED(0.04, 1.5), knock: 0.1, fx: "slash", tint: FC, recT: 0.08 })) && feed();
      (yield* K.strike({ tele: 0.35, fw: 56, fh: 40, mult: 1, st: BLEED(0.04, 1.5), knock: 1.4, fx: "slash", tint: FC, recT: end })) && feed();
    };
    const fogStep = function* (K, o = {}) {
      K.A.play("howl"), e.host.fx.burst("dust", e.cx, e.cy, 14, MC), K.A.sound("howl", 0.5);
      e.sprite?.setAlpha?.(0.12);
      yield 0.6;
      const s = -(K.A.p.facing ?? 1) || 1;
      e.body.x = K.A.p.cx + s * 50 - e.body.w / 2, e.body.vx = 0, e.facing = -s;
      e.sprite?.setAlpha?.(1), e.host.fx.burst("dust", e.cx, e.cy, 10, MC);
      (yield* K.strike({ tele: o.tele ?? 0.45, wind: "leap", atk: "atk", fw: 50, fh: 40, mult: 1.1, st: BLEED(0.04, 1.5), knock: 1.4, fx: "slash", tint: FC, recT: o.recT ?? 0.8 })) && feed();
    };
    yield* duel(e, A, {
      keep: [50, 120], seen: "howl", seenSound: "howl", idle: { speed: 18, range: 60 },
      moves: {
        claws: { w: (c) => (c.d < 70 && c.ay < 40 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => claws(K) },
        pounce: { w: (c) => (c.d > 60 && c.d < 240 ? 1.8 : 0), cd: [3.5, 4.5], run: (K) => K.pounce({ tele: 0.55, crouch: "wind", air: "leap", land: "atk", vy: 400, r: 40, mult: 1.2, knock: 1.2, recT: 0.8 }) },
        howl: { w: (c) => (c.d < 130 ? 1 : 0), cd: [8, 10], *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "howl", col: FC }))) return; K.A.sound("howl", 1); yield* K.area({ tele: 0, r: 110, h: 70, mult: 0.6, el: "ice", st: CHILL(0.7, 2.2), knock: 1, tint: FC, dust: FC, recT: 0.5 }); } },
        maul: {
          w: (c) => (c.d < 50 && c.ay < 30 ? 1 : 0), cd: [6, 8],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.45, fw: 34, fh: 34, mult: 0.5, knock: 0, recT: 0.05 });
            if (!hit) return void (yield 0.7);
            used(e, "maulHit");
            for (let t = 0, z = 0; t < 1 && !K.A.p.dead; t += DT) { if (K.A.p.iframes > 0 && t > 0.2) break; K.A.p.body.vx = 0; (z -= DT) <= 0 && ((z = 0.3), e.hit(0.3, !1, "phys", void 0, 0), feed()); yield 0; }
            K.A.p.body.vx = e.facing * 300;
            yield 0.6;
          },
        },
        fog: { w: (c) => (M.fog && c.d < 260 ? 1.6 : 0), cd: [5, 6.5], run: (K) => fogStep(K) },
        gore: { w: (c) => (c.d > 50 && c.d < 140 && c.ay < 24 ? 1 : 0), cd: [3.5, 4.5], run: (K) => K.strike({ tele: 0.45, dash: 200, fw: 40, fh: 40, mult: 1, knock: 1.8, fx: "heavy", tint: FC, win: 0.16, recT: 0.7 }) },
        kick: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 30, back: -46, mult: 0.8, knock: 1.8, recT: 0.6 }) },
      },
      react: { behind: "kick", spam: "gore" }, reactCd: [4.5, 6],
      posture: { at: 0.5, *run(K) { M.fog = 1; K.A.play("howl"), K.A.sound("howl", 1); e.host.fx.burst("dust", e.cx, e.cy, 20, MC); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* fogStep(K, { tele: k ? 0.36 : 0.45, recT: k < 2 ? 0.1 : 0.3 }); K.A.play("hurt"), K.A.stop(1); yield 2; },
    });
  },
});

// ════ 낙엽 덩이 ════ 매복 — 낙엽 더미가 부풀면 물러나라
//   ★낙엽 더미 숨기 (0.3배) · ★잎 소용돌이: 덮쳐(0.45) 1초 둘레 할퀴기 · 잎사귀 흩날려 쏘기 다섯 0.45 · 바람 불어 밀기 0.5
//   반응: 3타 연속이면 다시 숨기 · 30%: 소용돌이가 커짐 (2초)
register("mh_leaves", {
  ...X.pxLeaves, speed: 50, sight: 200, atkMul: 0.8,
  damage(e, dmg) {
    return e.fz?.mem.hidden ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const whirl = function* (K, o = {}) {
      M.hidden = 0;
      yield* K.pounce({ tele: o.tele ?? 0.45, vy: 300, r: 26, mult: 0.4, knock: 0.2, recT: 0.05 });
      K.A.sound("swing", 0.6);
      const r = o.r ?? 40;
      for (let t = 0, z = 0; t < (o.dur ?? 1); t += DT) { (z -= DT) <= 0 && e.playerInRect(e.cx - r, e.body.y - 40, r * 2, 40) && !(K.A.p.iframes > 0) && (e.hit(0.25, !1, "phys", BLEED(0.02, 1), 0.3), (z = 0.3)); Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * r * 2, e.body.y - Math.random() * 40, 1, 0xc08040); yield 0; }
      yield 0.6;
    };
    yield* duel(e, A, {
      keep: [30, 80], seen: "hide", hide: !0, hideAnim: "hide", idle: { speed: 10 },
      moves: {
        whirl: { w: (c) => (c.d < 120 ? 2.2 : 0), cd: [3.5, 4.5], run: (K) => whirl(K) },
        leaves: { w: (c) => (c.d < 240 ? 1.8 : 0), cd: [2.8, 3.6], kind: "ranged", *run(K) { M.hidden = 0; yield* K.volley({ tele: 0.45, sprite: "p_thorn", fan: 5, spread: 0.2, speed: 220, mult: 0.35, tint: 0xc08040, recT: 0.5 }); } },
        gust: { w: (c) => (c.d < 100 && c.ay < 30 ? 1.2 : 0), cd: [4, 5], *run(K) { M.hidden = 0; yield* K.strike({ tele: 0.5, fw: 110, fh: 40, mult: 0.2, knock: 2.6, tint: 0xc08040, recT: 0.5 }); } },
        hide: { w: () => 0, cd: [4, 5], *run(K) { M.hidden = 1, K.A.play("hide"), K.A.stop(1); yield 1.2; } },
      },
      react: { spam: "hide" }, reactCd: [3.5, 4.5],
      *low(K) { yield* whirl(K, { r: 60, dur: 2 }); },
    });
  },
});

// ════ 미친 나무꾼 ════ 광전사 — 세 번째 도끼 뒤가 빈틈
//   ★도끼 높이 들어 내려찍기: 0.6 → 땅울림 · ★미친 세 연타: 0.4/0.25/0.25 → 크게 헐떡 (1초 빈틈) · 도끼 던졌다 주우러 달려가기 0.5 (주우러 가는 동안 빈틈) · 어깨 들이받기 0.4
//   30%: 세 연타 둘
register("mh_woodcutter", {
  ...X.pxWoodcutter, speed: 62, sight: 260, atkMul: 1.1,
  *brain(e, A) {
    const chop = (K, o = {}) => K.area({ tele: 0.6, r: 34, fwd: 30, h: 34, mult: 1.1, shake: 2, tint: WC, dust: 0x6a5030, recT: 0.8, ...o });
    const frenzy = function* (K, end = 1) { for (let k = 0; k < 3; k++) yield* K.strike({ tele: k ? 0.25 : 0.4, dash: 70, fw: 44, fh: 34, mult: 0.6, st: BLEED(0.03, 1), knock: k === 2 ? 1.4 : 0.05, fx: "slash", tint: WC, recT: k === 2 ? end : 0.04 }); };
    yield* duel(e, A, {
      keep: [30, 70], seen: "wind", idle: { speed: 20, range: 50 },
      moves: {
        chop: { w: (c) => (c.d < 80 && c.ay < 30 ? 2 : 0), cd: [2.6, 3.4], run: (K) => chop(K) },
        frenzy: { w: (c) => (c.d < 60 && c.ay < 30 ? 1.3 : 0), cd: [3.5, 4.5], run: (K) => frenzy(K) },
        hurl: {
          w: (c) => (c.d > 80 && c.d < 260 ? 1.4 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            K.A.face(), K.A.tele(0.5), K.A.play("wind");
            yield 0.5;
            K.A.once("atk"), K.A.sound("swing", 0.8);
            const a = Math.atan2(K.A.p.cy - e.cy, K.A.p.cx - e.cx), tx = e.cx + Math.cos(a) * 200;
            K.A.shoot({ sprite: "p_bigrock", speed: 300, life: 0.7, radius: 9 }, e.cx, e.cy, a, 0.9, { st: BLEED(0.04, 1.5), opts: { tint: WC } });
            yield 0.7;
            for (let t = 0; t < 1.2 && Math.abs(e.cx - tx) > 8; t += DT) (e.body.vx = Math.sign(tx - e.cx) * 160, K.A.play("move"), yield 0);
            K.A.stop(1), K.A.play("rec");
            yield 0.5;
          },
        },
        shoulder: { w: (c) => (c.d > 40 && c.d < 140 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.4, v: 240, dur: 0.6, mult: 0.8, knock: 1.6, fw: 26, fh: 34, stun: !1, recT: 0.6 }) },
      },
      *low(K) { yield* frenzy(K, 0.15); yield* frenzy(K, 1.2); },
    });
  },
});

// ════ 회색 너구리 ════ 도둑 원거리 — 겁먹으면 쫓아가라
//   도토리·돌 던지기 셋 0.4 · ★할퀴고 달아나기: 0.35 → 할퀴고 뒤로 내뺌 · ★겁먹기: 맞으면 등을 보이고 도망 (0.8 빈틈) · 독 버섯 던지기 0.5 (구름)
//   반응: 3타 연속이면 겁먹기 · 30%: 던지기 다섯 난사
register("mh_raccoon", {
  ...X.pxRaccoon, speed: 80, sight: 240, atkMul: 0.8,
  *brain(e, A) {
    const nuts = (K, o = {}) => K.toss({ tele: 0.4, wind: "throw", atk: "throw", sprite: "p_rock", g: 520, n: 3, gap: 0.12, spread: 30, mult: 0.35, scale: 0.6, tint: 0x8a6a40, recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [100, 160], seen: "throw", idle: { speed: 24, range: 60 },
      moves: {
        nuts: { w: (c) => (c.d > 40 && c.d < 240 ? 2.2 : 0), cd: [2.2, 3], kind: "ranged", run: (K) => nuts(K) },
        swipe: { w: (c) => (c.d < 60 && c.ay < 20 ? 1.8 : 0), cd: [2.6, 3.4], *run(K) { yield* K.strike({ tele: 0.35, dash: 140, fw: 26, fh: 18, mult: 0.6, st: BLEED(0.02, 1), knock: 0.6, recT: 0.05 }); for (let t = 0; t < 0.4; t += DT) (e.body.vx = -e.facing * 260, K.A.play("move"), yield 0); K.A.stop(1); yield 0.2; } },
        shroom: { w: (c) => (c.d < 220 ? 1 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, wind: "throw", atk: "throw", sprite: "sl_glob", g: 500, mult: 0.2, tint: 0xb090c0, scale: 0.6, recT: 0.5, onLand: (x, y) => K.A.zone(x, y, 34, 3, 0.04, { el: "poison", st: CHILL(0.5, 1), kind: "gas" }) }) },
        scared: { w: () => 0, cd: [4, 5], *run(K) { K.A.play("hurt"), K.A.sound("shriek", 0.4); for (let t = 0; t < 0.6; t += DT) (e.facing = -dirTo(K.A), (e.body.vx = e.facing * 200), K.A.play("move"), yield 0); K.A.stop(1); yield 0.8; } },
      },
      react: { spam: "scared" }, reactCd: [3.5, 4.5],
      *low(K) { yield* nuts(K, { n: 5, gap: 0.1, spread: 60, tele: 0.45, recT: 0.8 }); },
    });
  },
});

// ════ [정예] 외눈 거인 ════ 거구 — 몽둥이가 올라가면 멀리
//   ★고사목 몽둥이 내려치기: 0.7 → 넓은 땅울림 · 옆으로 크게 휩쓸기 0.6 · ★맨발 구르기: 0.55 → 돌이 튕김 · 바위 뽑아 던지기 0.7 · 미친 나무꾼 부르기 0.9 끊김
//   ★외눈 노려보기: 0.6 → 내 자리를 찍어 두고 바위 셋이 차례로 · 무릎 찍기 0.4
//   반응 2: 등 뒤엔 무릎 · 3타 연속이면 휩쓸기 · 자세(50%): ★눈이 핏발 서 내려치기 뒤 구르기 · 30%: 내려치기 셋 → 2초 숨참
register("mh_cyclops", {
  ...X.pxCyclops, speed: 38, sight: 340, atkMul: 1.9, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const stomp = (K, o = {}) => K.area({ tele: 0.55, wind: "stomp", atk: "stomp", r: 70, h: 24, ground: 1, mult: 0.9, st: STUN(0.4), shake: 3, tint: WC, dust: 0x6a5030, recT: 0.8, after: function* (h, x, y) { for (let k = 0; k < 4; k++) K.A.shoot({ sprite: "p_rock", speed: 180 + k * 20, gravity: 500, life: 2, radius: 4 }, x, y - 8, -Math.PI / 2 + (k - 1.5) * 0.4, 0.4, { opts: { scale: 0.7 } }); }, ...o });
    const club = function* (K, o = {}) {
      yield* K.area({ tele: 0.7, r: 60, fwd: 50, h: 44, mult: 1.6, shake: 4, tint: WC, dust: 0x6a5030, recT: M.rage ? 0.12 : 1.1, ...o });
      M.rage && (yield* stomp(K, { tele: 0.4 }));
    };
    yield* duel(e, A, {
      keep: [50, 120], seen: "stomp", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        club: { w: (c) => (c.d < 120 && c.ay < 40 ? 2.2 : 0), cd: [3, 4], run: (K) => club(K) },
        sweep: { w: (c) => (c.d < 110 && c.ay < 40 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => K.strike({ tele: 0.6, fw: 110, fh: 50, back: -20, mult: 1.3, knock: 2.2, fx: "heavy", tint: WC, recT: 0.9 }) },
        stomp: { w: (c) => (c.d < 90 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => stomp(K) },
        boulder: { w: (c) => (c.d > 120 && c.d < 320 ? 1.4 : 0), cd: [4.5, 6], kind: "ranged", run: (K) => K.toss({ tele: 0.7, wind: "throw", atk: "throw", sprite: "p_bigrock", g: 500, mult: 1.1, radius: 12, chunk: 0x807060, recT: 0.8 }) },
        workers: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "stomp", col: WC }))) return; K.A.sound("bossRoar", 0.6); yield* K.summon({ id: "mh_woodcutter", n: 1, max: 2, dx: 70, col: WC, tele: 0 }); } },
        glare: {
          w: (c) => (c.d < 300 ? 1 : 0), cd: [6, 8], kind: "ranged",
          *run(K) {
            const p = K.A.p.cx, xs = [p, p + dirTo(K.A) * 50, p - dirTo(K.A) * 50];
            K.A.stop(1), K.A.play("wind"), K.A.sound("warn", 0.6);
            for (const x of xs) K.A.tele(0.6, { bar: [x, 30] });
            yield 0.6;
            for (const x of xs) {
              const gy = groundY(e, x);
              K.A.shoot({ sprite: "p_bigrock", speed: 0, gravity: 900, life: 1.5, radius: 10 }, x, gy - 160, Math.PI / 2, 0.8, { opts: { tint: 0x807060 } });
              yield 0.3;
            }
            yield 0.6;
          },
        },
        knee: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.area({ tele: 0.4, r: 50, h: 30, fwd: -24, mult: 0.9, knock: 1.6, tint: WC, dust: 0x6a5030, recT: 0.6 }) },
      },
      react: { behind: "knee", spam: "sweep" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.rage = 1; K.A.play("stomp"), K.A.sound("bossRoar", 1); glowOn(e, 0xff4040, 99); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* K.area({ tele: k ? 0.5 : 0.7, r: 60, fwd: 50, h: 44, mult: 1.6, shake: 4, tint: WC, dust: 0x6a5030, recT: k < 2 ? 0.15 : 2 }); },
    });
  },
});
