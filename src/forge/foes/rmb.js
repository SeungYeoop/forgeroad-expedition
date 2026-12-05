// 모스바크 몬스터 12종 행동 (그림은 px_mb.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-4, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). 종마다 고유 기술 2개(★)는 다른 구역과 겹치지 않는다
import { register } from "./core.js";
import * as X from "./px_mb.js";
import { DT, POIS, CHILL, STUN, BLEED, hop, dirTo, groundY, used, live, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

// 붙잡아 내던지기 (사슴벌레 · 두꺼비 왕 삼키기에 씀): 판정에 걸리면 hold초 붙잡았다가 뒤(back) 또는 앞으로 날린다
function* grab(K, o) {
  const { e, A } = K;
  A.face(), A.stop(1);
  A.tele(Math.max(0.4, o.tele ?? 0.45));
  yield A.once(K.an(o.wind, "wind"));
  A.once(K.an(o.atk, "atk"));
  o.dash && (e.body.vx = e.facing * o.dash);
  A.sound("swing", 0.5);
  let got = !1;
  const fw = o.fw ?? 26;
  for (let t = 0; t < 0.14 && !got; t += DT) (got = e.playerInRect(e.facing > 0 ? e.cx : e.cx - fw, e.body.y - (o.fh ?? 24), fw, o.fh ?? 24) && !(A.p.iframes > 0) && !A.p.dead), yield 0;
  A.stop(1);
  if (!got) return A.play(K.an("rec", "idle")), yield o.missT ?? 0.9, !1;
  used(e, o.tag ?? "grabHit");
  const p = A.p;
  A.play(K.an(o.holdAnim, "atk"));
  for (let t = 0; t < (o.hold ?? 0.4); t += DT) (p.body.x = e.cx + e.facing * (o.hx ?? 14), p.body.y = e.body.y - (o.hy ?? 8), p.body.vx = p.body.vy = 0, yield 0);
  A.once(K.an(o.throwAnim, "atk"));
  A.sound(o.sound ?? "punch", 0.7), A.shake(2);
  e.hit(o.mult ?? 0.9, !1, o.el ?? "phys", o.st, 0.1);
  p.body.vx = (o.back ? -1 : 1) * e.facing * (o.vx ?? 380), p.body.vy = -(o.vy ?? 380);
  yield o.recT ?? 0.5;
  return !0;
}
// 숨어 버팀 (껍질 · 덤불 · 갑각): dur초 동안 M[key] = 1 (피해가 줄어든다)
function* guard(K, key, anim, dur) {
  K.M[key] = 1;
  K.A.play(K.an(anim, "idle")), K.A.stop(1);
  yield dur;
  K.M[key] = 0;
}

// ════ 이끼 거북 ════ 버티기 — 무거운 공격으로 껍질을 깨라
//   껍질째 구르기 0.55/달림/0.9 (벽에 박으면 뒤집혀 2초 버둥, 1.6배 피해) · 물기 0.36/0.12/0.5 · 짓누르기(뛰어 내려앉음) 0.45/착지/0.7
//   ★이끼 뿜기: 등 이끼에서 포자 셋 (땅에 끈적한 자리 2초, 느려짐) 0.5/—/0.6 · 반응: 3타 연속이면 껍질 속으로 1.2초 · 30%: 두 번 연달아 구르기
register("mb_turtle", {
  ...X.pxTurtle, speed: 30, sight: 200, atkMul: 1.1, heavy: 0.7,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return M?.dizzy ? dmg * 1.6 : M?.shell ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const roll = (K, o = {}) => K.rush({ tele: 0.55, wind: "wind", run: "atk", v: 240, dur: 1.3, mult: 1.1, knock: 1.6, fw: 24, fh: 18, stunAnim: "flip", stunT: 2, dust: 0x6a8a4a, ...o });
    yield* duel(e, A, {
      keep: [40, 90], seen: "hide", idle: { speed: 10, range: 40 },
      moves: {
        roll: { w: (c) => (c.d > 50 && c.d < 220 && c.ay < 30 ? 2.4 : 0), cd: [2.5, 3.5], run: (K) => roll(K) },
        bite: { w: (c) => (c.d < 40 && c.ay < 24 ? 2.2 : 0), cd: [1.2, 1.8], run: (K) => K.strike({ tele: 0.36, wind: "rec", atk: "idle", fw: 20, fh: 14, dash: 70, mult: 0.9, recT: 0.5 }) },
        crush: { w: (c) => (c.d < 110 && c.ay < 50 ? 1.6 : 0), cd: [3, 4], run: (K) => K.pounce({ tele: 0.45, crouch: "hide", air: "hide", vy: 330, r: 30, mult: 1.2, recT: 0.7 }) },
        moss: {
          w: (c) => (c.d > 40 && c.d < 180 ? 1.4 : 0), cd: [4, 5.5], kind: "ranged",
          run: (K) => K.toss({ tele: 0.5, wind: "wind", atk: "rec", sprite: "p_spore", g: 480, n: 3, gap: 0.1, spread: 70, mult: 0.4, el: "poison", scale: 0.8, chunk: 0x6a8a4a, foes: !1, onLand: (x) => live(e) && A.zone(x, groundY(e, x), 26, 2, 0.04, { el: "poison", st: CHILL(0.4, 1), kind: "slime" }), recT: 0.6 }),
        },
        shell: { w: () => 0, cd: [3, 4], run: (K) => guard(K, "shell", "hide", 1.2) },
      },
      react: { spam: "shell" }, reactCd: [3, 4],
      *low(K) {
        for (let k = 0; k < 2; k++) {
          K.A.face();
          const r = yield* roll(K, { tele: k ? 0.45 : 0.55 });
          if (r === "wall" || r === "broken") break;
        }
      },
    });
  },
});

// ════ 가시덩굴 ════ 매복(제자리) — 낌새 읽기
//   덩굴 채찍 0.42/0.12/0.6 (넓게, 출혈) · 가시 뿌리 줄 0.55/0.12×3/0.55 · 가시 셋 쏘기 0.45/—/0.5
//   ★덩굴 감아 당기기: 가까이 끌어온다 0.5/0.12/0.4 · 반응: 붙으면 땅속으로 1초 (덜 아픔) · 30%: 사방 가시 터짐(출혈) 0.6/0.1/1.2
register("mb_thorn", {
  ...X.pxThorn, speed: 0, sight: 200, atkMul: 1, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.hidden ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [0, 999], hide: !0, seen: "rise", seenSound: "warn",
      moves: {
        whip: { w: (c) => (c.d < 60 && c.ay < 40 ? 2.4 : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.42, fw: 54, fh: 30, mult: 1, st: BLEED(0.08, 2), knock: 0.9, fx: "slash", tint: 0xa0e070, recT: 0.6 }) },
        roots: { w: (c) => (c.d > 50 && c.d < 200 ? 2 : 0), cd: [3.5, 4.5], run: (K) => K.spike({ tele: 0.55, n: 3, gap: 30, h: 26, mult: 0.9, st: BLEED(0.06, 2), col: [0x1a2a0a, 0x2e4a1a, 0x4a6a2a, 0x7a9a4a], tellC: 0x4a6a2a, recT: 0.55 }) },
        thorns: { w: (c) => (c.d > 40 && c.d < 220 ? 1.6 : 0), cd: [2.5, 3.5], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_thorn", fan: 3, spread: 0.18, speed: 240, mult: 0.5, st: BLEED(0.05, 2), oy: 26, recT: 0.5 }) },
        pull: {
          w: (c) => (c.d > 60 && c.d < 140 && c.ay < 30 ? 1.6 : 0), cd: [4, 5],
          run: (K) => K.strike({ tele: 0.5, fw: 140, fh: 18, mult: 0.4, knock: 0, recT: 0.4, sound: "swing", onHit: () => ((A.p.body.vx = -e.facing * 420), (A.p.body.vy = -80)) }),
        },
        sink: { w: () => 0, cd: [3, 4], run: (K) => guard(K, "hidden", "hide", 1) },
      },
      react: { close: "sink" }, closeD: 26, reactCd: [3.5, 5],
      *low(K) {
        yield* K.area({ tele: 0.6, r: 64, h: 40, mult: 1.1, st: BLEED(0.1, 3), tint: 0xa0e070, dust: 0x6a8a3a, recT: 1.2 });
      },
    });
  },
});

// ════ 사슴벌레 기사 ════ 사냥꾼 — 등 보이지 않기
//   ★집어 던지기: 집게로 붙잡아 등 뒤로 0.45/0.14/0.9 · 날아 덮치기 0.42/몸통/0.6 · 뿔 쓸기 0.38/0.12/0.6 · 날개 돌진 0.5/달림/0.8
//   반응: 등 뒤에 붙으면 돌아서며 집게 · 30%: 뿔이 붉어지고 빨라짐 + 바로 날아 덮치기
register("mb_beetle", {
  ...X.pxStag, speed: 70, sight: 230, atkMul: 1.2,
  *brain(e, A) {
    const fly = (K) => K.pounce({ tele: 0.42, crouch: "wind", air: "fly", vy: 380, body: !0, mult: 1, recT: 0.6 });
    yield* duel(e, A, {
      keep: [30, 70], seen: "wind", seenSound: "warn", idle: { speed: 22 },
      moves: {
        grab: { w: (c) => (c.d < 40 && c.ay < 26 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => grab(K, { tele: 0.45, dash: 110, atk: "atk", holdAnim: "toss", throwAnim: "toss", back: 1, mult: 1, vx: 360, vy: 420 }) },
        fly: { w: (c) => (c.d > 60 && c.d < 200 ? 2 : 0), cd: [3, 4.5], run: fly },
        sweep: { w: (c) => (c.d < 52 && c.ay < 26 ? 2 : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.38, fw: 34, fh: 20, dash: 60, mult: 1, knock: 1.4, fx: "slash", tint: 0xd0c0a0, recT: 0.6 }) },
        buzz: { w: (c) => (c.d > 70 && c.d < 240 && c.ay < 30 ? 1.4 : 0), cd: [4, 5], run: (K) => K.rush({ tele: 0.5, wind: "wind", run: "fly", v: 280, dur: 0.9, mult: 1, knock: 1.6, stun: !1, recT: 0.8 }) },
        pivot: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.34, fw: 30, fh: 20, mult: 1, knock: 1.6, recT: 0.5 }) },
      },
      react: { behind: "pivot" },
      *low(K) {
        e.speed *= 1.4;
        e.host.fx.burst("glow", e.cx, e.cy - 10, 10, 0xff6040);
        K.A.sound("warn", 0.6);
        yield 0.3;
        yield* fly(K);
      },
    });
  },
});

// ════ [정예] 이끼 트롤 ════ 버티기 + 재생 — 몰아쳐 재생을 끊어라
//   통나무 내려찍기 0.65/0.1/1.0 (넓게) · 늦게 내려찍기 1.0/0.1/1.2 · 통나무 쓸기 0.55/0.12/0.8 (낮게, 점프로 넘음) · 바위 던지기 0.6/—/0.8
//   어깨 들이받기 0.55/달림/1.0 · ★이끼 덮기(재생): 3초 안 맞으면 1.4초 동안 회복(맞으면 끊김) · 발 구르기 0.5/0.1/0.9 (땅 위만)
//   반응 2: 등 뒤 손등치기 · 시전엔 바위 · 자세(60%): ★이끼 갑옷 — 몸에 이끼가 덮여 받는 피해 0.75배, 대신 느려짐 · 30%: 포효 → 세 번 찍기 → 숨참 2초
register("mb_troll", {
  ...X.pxTroll, speed: 42, sight: 280, atkMul: 1.8, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.moss ? dmg * 0.75 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const slam = (K, o = {}) => K.area({ tele: 0.65, r: 60, fwd: 34, h: 30, mult: 1.5, shake: 4, tint: 0xd8f0a0, dust: 0x7a6a4a, foes: !0, recT: 1, ...o });
    yield* duel(e, A, {
      keep: [30, 60], seen: "wind", seenSound: "bossRoar", idle: { speed: 14, range: 50 },
      moves: {
        slam: { w: (c) => (c.d < 80 && c.ay < 40 ? 2.2 : 0), cd: [2, 3], run: (K) => slam(K) },
        late: { w: (c) => (c.d < 80 && c.ay < 40 ? 1 : 0), cd: [4, 5], run: (K) => slam(K, { tele: 1, recT: 1.2 }) },
        sweep: { w: (c) => (c.d < 70 && c.ay < 30 ? 1.8 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.55, fw: 64, fh: 20, back: -14, mult: 1.3, knock: 2.4, sound: "swing", recT: 0.8, foes: !0 }) },
        rock: { w: (c) => (c.d > 90 && c.d < 300 ? 2 : 0), cd: [4, 5.5], kind: "ranged", run: (K) => K.toss({ tele: 0.6, wind: "throw", atk: "throw", sprite: "p_bigrock", g: 520, ox: -10, oy: 60, mult: 1.3, el: "earth", scale: 1.4, radius: 9, recT: 0.8 }) },
        shoulder: { w: (c) => (c.d > 80 && c.d < 220 && c.ay < 30 ? 1.4 : 0), cd: [4.5, 6], run: (K) => K.rush({ tele: 0.55, v: 260, dur: 1, mult: 1.3, knock: 2.4, run: "move", recT: 1 }) },
        stomp: { w: (c) => (c.d < 90 && c.ay < 30 ? 1.2 : 0), cd: [4, 5], run: (K) => K.area({ tele: 0.5, wind: "wind", atk: "atk", r: 100, h: 14, ground: 1, mult: 0.9, st: STUN(0.5), tint: 0xb0a080, recT: 0.9 }) },
        regen: {
          w: () => (e.sinceHit > 3 && e.hp < e.maxHp * 0.95 ? 3 : 0), cd: [3, 4], kind: "ranged",
          *run(K) {
            K.A.play("regen"), K.A.stop(1), K.A.sound("buff", 0.4);
            K.A.tele(0.3);
            for (let t = 0; t < 1.4 && e.sinceHit > 0.1; t += DT) {
              e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.05 * DT);
              Math.random() < 0.2 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 30, e.cy, 1, 0xb0ff70);
              yield 0;
            }
            e.sinceHit <= 0.1 && used(e, "cut");
          },
        },
        backhand: { w: () => 0, cd: [1.6, 2.4], run: (K) => K.strike({ tele: 0.36, wind: "rec", atk: "atk", fw: 40, fh: 40, mult: 1.1, knock: 2, recT: 0.5 }) },
      },
      react: { behind: "backhand", cast: "rock" },
      posture: {
        at: 0.6,
        *run(K) {
          M.moss = 1;
          e.speed *= 0.85;
          K.A.play("regen"), K.A.sound("buff", 0.6);
          for (let k = 0; k < 12; k++) (e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 34, e.cy + (Math.random() - 0.5) * 30, 2, 0x7ab040), yield 0.06);
        },
      },
      *low(K) {
        K.A.stop(1), K.A.face(), K.A.tele(1), K.A.once("wind", 4), K.A.sound("bossRoar", 0.6), K.A.shake(4);
        yield 1;
        for (let k = 0; k < 3; k++) {
          for (let t = 0; t < 0.25 && Math.abs(K.A.dx) > 40; t += DT) (K.A.walk(dirTo(K.A), e.speed * 2.2), yield 0);
          yield* slam(K, { tele: 0.5, recT: 0.25 });
        }
        K.A.play("idle");
        yield 2;
      },
    });
  },
});

// ════ 숲 올빼미 ════ 비행 — 내려올 때 쳐라
//   소리 없는 급강하 0.4/—/1.0 (빗나가면 땅에서 버둥) · 스쳐 할퀴기 0.36/0.5/0.4 (출혈) · 깃털 셋 0.45/—/0.5
//   ★부엉 울음: 머리를 크게 돌려 울면 가까이 있던 나는 잠깐 굳음 0.6/0.1/0.8 · 반응: 붙으면 위로 빠짐 · 30%: 세 번 연달아 스치기
register("mb_owl", {
  ...X.pxOwl, speed: 120, sight: 260, atkMul: 1, altCap: 140,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [60, 110], alt: 70, seen: "wind", idle: { idle: "perch", rx: 4, ry: 2, speed: 40 },
      moves: {
        plunge: { w: (c) => (c.d < 200 ? 2.4 : 0), cd: [2.6, 3.6], run: (K) => K.plunge({ tele: 0.4, v: 400, mult: 1.1, st: BLEED(0.1, 2), stuckT: 1 }) },
        strafe: { w: (c) => (c.d < 200 ? 2 : 0), cd: [2, 3], run: (K) => K.strafe({ tele: 0.36, v: 330, mult: 0.9, st: BLEED(0.06, 2) }) },
        feathers: { w: (c) => (c.d > 50 && c.d < 220 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_thorn", n: 3, gaps: [0.25, 0.35], speed: 260, mult: 0.45, tint: 0xd8c8a8, recT: 0.5 }) },
        hoot: { w: (c) => (c.d < 90 ? 1.4 : 0), cd: [5, 6.5], run: (K) => K.area({ tele: 0.6, r: 80, h: 90, mult: 0.4, st: STUN(0.6), el: "wind", tint: 0xe8e0ff, dust: 0xe8e0ff, shake: 1, sound: "shriek", recT: 0.8 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) {
        for (let k = 0; k < 3; k++) yield* K.strafe({ tele: k ? 0.34 : 0.4, v: 360, mult: 0.9 });
        yield 0.6;
      },
    });
  },
});

// ════ 도토리 다람쥐 ════ 원거리 — 거리 좁히기
//   도토리 던지기 0.4/—/0.5 · 도토리 세 발(위·가운데·아래 순서 바뀜) 0.5/—/0.6 · 깨물고 뒤로 뛰기 0.32/0.12/—
//   ★솔방울 폭탄: 떨어지면 조각 셋으로 튐 0.55/—/0.6 · 반응: 붙으면 뒤로 깡충 · 30%: 볼이 부푼 채 다섯 발 난사 → 1.4초 헐떡
register("mb_squirrel", {
  ...X.pxSquirrel, speed: 120, sight: 240, atkMul: 0.7,
  *brain(e, A) {
    const acorn = { sprite: "p_rock", g: 520, ox: 4, oy: 14, mult: 0.6, scale: 0.8, chunk: 0x8a5a2a, foes: !1 };
    yield* duel(e, A, {
      keep: [90, 170], seen: "wind", idle: { speed: 40, range: 70 },
      moves: {
        acorn: { w: (c) => (c.d > 50 && c.d < 240 ? 2.2 : 0), cd: [1.6, 2.4], kind: "ranged", run: (K) => K.toss({ tele: 0.4, ...acorn, recT: 0.5 }) },
        triple: { w: (c) => (c.d > 70 && c.d < 260 ? 1.8 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_rock", n: 3, aim: [26, 12, 2], gaps: [0.3, 0.34], speed: 280, g: 120, mult: 0.45, scale: 0.7, recT: 0.6 }) },
        bite: { w: (c) => (c.d < 34 && c.ay < 20 ? 2.4 : 0), cd: [1.2, 1.8], run: (K) => K.strike({ tele: 0.32, fw: 16, fh: 12, dash: 140, mult: 0.7, knock: 0.4, fx: "slash", tint: 0xf0d8b0, recT: 0.1, after: function* () { hop(e, -e.facing, 180, 220); yield* land(e, A); } }) },
        cone: {
          w: (c) => (c.d > 60 && c.d < 220 ? 1.4 : 0), cd: [4, 5], kind: "ranged",
          run: (K) => K.toss({ tele: 0.55, ...acorn, scale: 1.1, mult: 0.5, onLand: (x, y) => { for (const a of [-2.4, -1.6, -0.8]) A.shoot({ sprite: "p_rock", speed: 180, gravity: 500, life: 1, radius: 3 }, x, y - 6, a, 0.3, { opts: { scale: 0.5 } }); }, recT: 0.6 }),
        },
      },
      react: { close: "hopBack" }, closeD: 40,
      *low(K) {
        yield* K.volley({ tele: 0.5, sprite: "p_rock", n: 5, gaps: [0.18, 0.24, 0.16, 0.26], speed: 300, g: 150, mult: 0.4, scale: 0.7, recT: 0.2 });
        K.A.play("idle");
        yield 1.4;
      },
    });
  },
});

// ════ 잎사귀 나방 ════ 비행 지원 — 먼저 끊어라
//   ★인분 뿌리기: 머리 위에서 날갯짓 1초(때리면 끊김) → 바닥 3초 느려짐 · 날갯바람 0.5/0.3/0.6 (밀어냄) · 인분 덩이 둘 0.45/—/0.5
//   몸통 박치기 0.4/—/0.8 · 반응: 시전을 보면 옆으로 비킴 · 30%: 넓은 인분 구름 → 위로 달아남
register("mb_moth", {
  ...X.pxMoth, speed: 70, sight: 240, atkMul: 0.7, altCap: 140,
  *brain(e, A) {
    const dust = function* (K, w = 70) {
      if (!(yield* K.channel({ tele: 1, anim: "atk", fx: "rise", col: 0xe8e8a0 }))) return;
      A.zone(e.cx, groundY(e, e.cx), w, 3, 0.05, { el: "poison", st: CHILL(0.45, 1.5), kind: "sand" });
    };
    yield* duel(e, A, {
      fly: !0, keep: [0, 50], alt: 70, seen: "wind", idle: { rx: 50, speed: 30 },
      moves: {
        dust: { w: (c) => (c.d < 60 ? 2.4 : 0), cd: [4, 5.5], kind: "ranged", run: (K) => dust(K) },
        gust: {
          w: (c) => (c.d < 110 ? 1.6 : 0), cd: [3, 4],
          *run(K) {
            K.A.face(), K.A.tele(0.5), K.A.play("wind");
            yield 0.5;
            K.A.once("atk"), K.A.sound("dash", 0.4);
            let hit = !1;
            for (let t = 0; t < 0.3; t += DT) (!hit && e.playerInRect(e.facing > 0 ? e.cx : e.cx - 90, e.body.y - 20, 90, 100) && ((hit = !0), e.hit(0.3, !1, "wind", void 0, 0.2), (A.p.body.vx = e.facing * 380))), yield 0;
            yield 0.6;
          },
        },
        scale: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [2.5, 3.5], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_spore", n: 2, gaps: [0.35], speed: 150, mult: 0.45, el: "poison", st: CHILL(0.3, 1), recT: 0.5 }) },
        bump: { w: (c) => (c.d < 140 ? 1.4 : 0), cd: [3, 4], run: (K) => K.plunge({ tele: 0.4, v: 300, mult: 0.7, stuckT: 0.8 }) },
        dodge: { w: () => 0, cd: [1.5, 2], run: (K) => K.hopBack() },
      },
      react: { cast: "dodge" },
      *low(K) {
        yield* dust(K, 130);
        for (let t = 0; t < 0.8; t += DT) (K.A.flyTo(e.cx, A.p.body.y - 120, e.speed * 1.5), yield 0);
      },
    });
  },
});

// ════ [정예] 거대 사마귀 ════ 사냥꾼 + 매복
//   잎 위장 → 튀어나와 베기 0.4/0.12/0.6 · 두 번 베기 0.4/0.12+0.12/0.7 · 날아드는 베기 0.45/몸통/0.7 · 긴 찌르기 0.42/0.12/0.6
//   낮게 쓸기 0.4/0.12/0.6 (점프로 넘음) · ★받아치기 자세: 0.8초 낫을 엇갈려 듦 — 그때 때리면 바로 되받아 벰 · ★잎 던지기(낫으로 잎을 잘라 셋)
//   반응 2: 같은 공격만 하면 받아치기 · 붙으면 뒤로 뜀 · 자세(50%): 날개를 펴 더 빠르게 · 30%: 네 번 베기 → 지쳐 1.6초
register("mb_mantis", {
  ...X.pxMantis, speed: 90, sight: 260, atkMul: 1.6,
  damage(e, dmg) {
    return e.fz?.mem.hidden ? dmg * 0.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const cut = (K, o = {}) => K.strike({ tele: 0.4, fw: 34, fh: 28, dash: 160, mult: 1.1, st: BLEED(0.1, 2.5), fx: "slash", tint: 0xe8ffc8, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [30, 70], hide: !0, seen: "wind", seenSound: "warn", closeD: 26,
      moves: {
        ambush: { w: (c) => (!M.popped && c.d < 120 ? 9 : 0), cd: [99, 99], run: (K) => ((M.popped = 1), cut(K, { dash: 260, mult: 1.3 })) },
        double: { w: (c) => (c.d < 50 && c.ay < 34 ? 2 : 0), cd: [2, 3], *run(K) { yield* cut(K, { recT: 0.05 }); yield* cut(K, { tele: 0.32, recT: 0.7 }); } },
        leap: { w: (c) => (c.d > 70 && c.d < 220 ? 1.8 : 0), cd: [3.5, 5], run: (K) => K.pounce({ tele: 0.45, crouch: "wind", air: "leap", vy: 300, body: !0, mult: 1.3, st: BLEED(0.12, 3), recT: 0.7 }) },
        thrust: { w: (c) => (c.d < 70 && c.ay < 30 ? 1.6 : 0), cd: [2.2, 3], run: (K) => cut(K, { tele: 0.42, fw: 50, fh: 16, y: 10, dash: 200, mult: 1.2 }) },
        lowcut: { w: (c) => (c.d < 56 && c.ay < 24 ? 1.4 : 0), cd: [2.6, 3.4], run: (K) => cut(K, { tele: 0.4, fw: 44, fh: 14, dash: 120, mult: 1 }) },
        leaves: { w: (c) => (c.d > 80 && c.d < 240 ? 1.4 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_thorn", fan: 3, spread: 0.16, speed: 280, mult: 0.5, st: BLEED(0.05, 1.5), tint: 0x9ad070, oy: 24, recT: 0.5 }) },
        parry: {
          w: () => 0, cd: [3, 4],
          *run(K) {
            K.A.face(), K.A.stop(1), K.A.hold("wind", 2);
            const n0 = e._hitLog?.length ?? 0;
            for (let t = 0; t < 0.8; t += DT) {
              if ((e._hitLog?.length ?? 0) > n0) {
                used(e, "riposte");
                K.A.sound("breakHit", 0.6), e.host.fx.burst("spark", e.cx + e.facing * 14, e.cy, 8, 0xffffff);
                return yield* cut(K, { tele: 0.32, dash: 120, mult: 1.4 });
              }
              yield 0;
            }
            K.A.play("idle");
            yield 0.2;
          },
        },
      },
      react: { spam: "parry", close: "hopBack" },
      posture: {
        at: 0.5,
        *run(K) {
          e.speed *= 1.35;
          K.A.once("leap"), K.A.sound("dash", 0.6);
          e.host.fx.burst("glow", e.cx, e.cy - 10, 10, 0xc8ff90);
          yield 0.6;
        },
      },
      *low(K) {
        for (let k = 0; k < 4; k++) yield* cut(K, { tele: k ? 0.32 : 0.45, recT: k < 3 ? 0.05 : 0.2 });
        K.A.play("idle");
        yield 1.6;
      },
    });
  },
});

// ════ 독두꺼비 ════ 원거리 — 거리 좁히기
//   ★혀 끌어당기기: 멀리서 끌어온다 0.45/0.12/0.6 · 독 거품 0.45/—/0.6 · 뛰어 짓누르기 0.42/착지/0.6 · 울음 파동 0.5/0.1/0.7
//   반응: 붙으면 뒤로 깡충 · 30%: 몸을 부풀렸다 독 거품을 사방으로(셋) → 1.4초 쭈그러짐
register("mb_toad", {
  ...X.pxToad, speed: 80, sight: 220, atkMul: 0.9,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [70, 140], seen: "wind", idle: { speed: 16, range: 40 },
      moves: {
        tongue: { w: (c) => (c.d > 40 && c.d < 150 && c.ay < 24 ? 2.2 : 0), cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.45, fw: 150, fh: 14, y: 4, mult: 0.6, el: "poison", st: POIS(0.1, 2), knock: 0, recT: 0.6, onHit: () => ((A.p.body.vx = -e.facing * 420), (A.p.body.vy = -120)) }) },
        spit: { w: (c) => (c.d < 220 ? 1.8 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, wind: "spit", atk: "spit", sprite: "sl_glob", g: 420, ox: 12, oy: 12, mult: 0.6, el: "poison", st: POIS(0.14, 3), foes: !1, sound: "blub", recT: 0.6 }) },
        hop: { w: (c) => (c.d < 140 ? 1.4 : 0), cd: [3, 4], run: (K) => K.pounce({ tele: 0.42, vy: 360, r: 26, mult: 1, recT: 0.6 }) },
        croak: { w: (c) => (c.d < 70 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.5, wind: "wind", atk: "atk", r: 46, h: 30, mult: 0.7, el: "wind", tint: 0xc8e0a0, recT: 0.7, sound: "blub" }) },
      },
      react: { close: "hopBack" }, closeD: 40,
      *low(K) {
        yield* K.toss({ tele: 0.6, wind: "spit", atk: "spit", sprite: "sl_glob", g: 420, n: 3, gap: 0.12, spread: 120, mult: 0.5, el: "poison", st: POIS(0.12, 2.5), foes: !1, recT: 0.2 });
        K.A.play("idle");
        yield 1.4;
      },
    });
  },
});

// ════ 반딧불 무리 ════ 비행 — 낌새 읽기
//   ★눈부신 빛: 한데 모여 0.6 → 터짐(가까우면 2.2초 시야 좁아짐) · 몸통 박치기 0.38/—/0.8 · 불티 둘 0.4/—/0.5 · 흩어져 스치기 0.36/0.5/0.4
//   반응: 시전을 보면 흩어짐(옆으로) · 30%: 반딧불 하나를 더 부른다
register("mb_firefly", {
  ...X.pxFirefly, speed: 80, sight: 240, atkMul: 0.6, altCap: 120,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [50, 90], alt: 40, seen: "wind", idle: { rx: 40, ry: 14, speed: 30 },
      moves: {
        flash: {
          w: (c) => (c.d < 110 ? 2.2 : 0), cd: [4.5, 6], kind: "ranged",
          *run(K) {
            K.A.tele(0.6), K.A.play("wind");
            for (let t = 0; t < 0.6; t += DT) (e.body.vx *= 0.85, e.body.vy *= 0.85, Math.random() < 0.4 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 40, e.cy + (Math.random() - 0.5) * 30, 1, 0xffffa0), yield 0);
            K.A.once("atk"), K.A.sound("magic", 0.5);
            e.host.fx.anim("ring", e.cx, e.cy, { scale: 2.6, tint: 0xffffa0 });
            e.host.fx.burst("glow", e.cx, e.cy, 20, 0xffffa0);
            e.playerInRect(e.cx - 110, e.cy - 110, 220, 220) && (A.blind(2.2), e.hit(0.4, !1, "light", void 0, 0.3));
            yield 0.6;
          },
        },
        bump: { w: (c) => (c.d < 130 ? 1.8 : 0), cd: [2, 3], run: (K) => K.plunge({ tele: 0.38, v: 300, mult: 0.6, stuckT: 0.8 }) },
        sparks: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [2.5, 3.5], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_orb", n: 2, gaps: [0.3], speed: 200, mult: 0.4, el: "light", tint: 0xffff80, scale: 0.6, recT: 0.5 }) },
        swirl: { w: (c) => (c.d < 160 ? 1.4 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.36, v: 300, mult: 0.6 }) },
        scatter: { w: () => 0, cd: [2, 3], run: (K) => K.hopBack() },
      },
      react: { cast: "scatter" },
      *low(K) {
        yield* K.summon({ id: "mb_firefly", n: 1, max: 1, anim: "wind", col: 0xffffa0, tele: 0.5 });
      },
    });
  },
});

// ════ 개울 가재 ════ 근접 + 버팀
//   집게 0.35/0.12/0.5 (출혈) · 물 쏘기 0.4/—/0.5 (느려짐) · ★집게 조이기: 붙잡아 1초 조였다 놓음 0.45/0.14/0.8 · 옆걸음 돌진 0.45/달림/0.7
//   반응: 3타 연속이면 집게를 들어 막음 1초(덜 아픔) · 30%: ★허물 벗기 — 0.8초 무방비 뒤 빨라지고 집게 세 번
register("mb_crayfish", {
  ...X.pxCrayfish, speed: 70, sight: 200, atkMul: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return M?.guard ? dmg * 0.35 : M?.molt ? dmg * 1.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const pinch = (K, o = {}) => K.strike({ tele: 0.35, fw: 22, fh: 16, dash: 120, up: 120, mult: 1, st: BLEED(0.1, 2.5), knock: 0.7, fx: "slash", tint: 0xffc0a0, recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [0, 34], seen: "wind", idle: { speed: 20, range: 50 },
      moves: {
        pinch: { w: (c) => (c.d < 40 && c.ay < 22 ? 2.4 : 0), cd: [1.2, 1.8], run: (K) => pinch(K) },
        squirt: { w: (c) => (c.d > 50 && c.d < 170 ? 1.8 : 0), cd: [2.5, 3.5], kind: "ranged", run: (K) => K.volley({ tele: 0.4, atk: "squirt", sprite: "sl_glob", speed: 240, g: 300, mult: 0.5, el: "ice", st: CHILL(0.4, 1.5), ox: 14, oy: 14, scale: 0.8, sound: "blub", recT: 0.5 }) },
        clamp: { w: (c) => (c.d < 36 && c.ay < 22 ? 1.4 : 0), cd: [4, 5], run: (K) => grab(K, { tele: 0.45, dash: 80, hold: 1, hx: 16, hy: 4, mult: 1.1, st: BLEED(0.12, 3), vx: 160, vy: 160, recT: 0.8 }) },
        scuttle: { w: (c) => (c.d > 60 && c.d < 200 && c.ay < 24 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.45, v: 230, dur: 0.8, mult: 0.9, knock: 1.2, stun: !1, run: "move", runFps: 20, recT: 0.7 }) },
        guard: { w: () => 0, cd: [3, 4], run: (K) => guard(K, "guard", "wind", 1) },
      },
      react: { spam: "guard" }, reactCd: [3, 4],
      *low(K) {
        M.molt = 1;
        K.A.play("hurt"), K.A.sound("breakHit", 0.5);
        e.host.fx.burst("chunk", e.cx, e.cy, 8, 0xc06040);
        yield 0.8;
        M.molt = 0;
        e.speed *= 1.4;
        for (let k = 0; k < 3; k++) yield* pinch(K, { tele: k ? 0.32 : 0.35, recT: k < 2 ? 0.1 : 0.6 });
      },
    });
  },
});

// ════ [정예] 늪 두꺼비 왕 ════ 무게와 삼킴
//   높이 뛰어 짓누르기 0.6/착지 0.12/0.9 (넓게) · ★삼켰다 뱉기: 혀로 감아 1초 입에 물고 독에 젖혀 멀리 뱉음 0.5/0.12/1.0
//   혀 채찍 0.45/0.12/0.6 (길게 낮게) · 배치기 파동 0.55/0.1 + 양옆 파도/0.9 · 독 거품 셋 0.5/—/0.6 · 새끼 토해내기(한 번, 끊김) 0.8
//   반응 2: 등 뒤엔 뛰어 돌아앉기(짓누르기) · 시전엔 혀 · 자세(50%): ★몸이 부풀어 짓누르기가 넓어지고 느려짐 · 30%: 세 번 연달아 뛰기 → 2초 헐떡
register("mb_toadking", {
  ...X.pxToadKing, speed: 50, sight: 300, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const jump = (K, o = {}) => K.pounce({ tele: 0.6, crouch: "wind", air: "air", land: "atk", vy: 560, r: M.big ? 90 : 72, mult: 1.6, st: STUN(0.4), knock: 1.5, recT: 0.9, maxV: 320, ...o });
    yield* duel(e, A, {
      keep: [40, 90], seen: "wind", seenSound: "bossRoar", idle: { speed: 0 },
      moves: {
        jump: { w: (c) => (c.d < 260 ? 2.2 : 0), cd: [3, 4], run: (K) => jump(K) },
        swallow: { w: (c) => (c.d < 150 && c.ay < 30 ? 1.6 : 0), cd: [6, 8], run: (K) => grab(K, { tele: 0.5, wind: "wind", atk: "swallow", holdAnim: "swallow", throwAnim: "spit", fw: 150, fh: 30, hold: 1, hx: 22, hy: 6, mult: 1, el: "poison", st: POIS(0.2, 3), vx: 480, vy: 300, sound: "splat", missT: 1 }) },
        lash: { w: (c) => (c.d < 130 && c.ay < 24 ? 1.8 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.45, atk: "swallow", fw: 130, fh: 14, y: 2, mult: 1, el: "poison", knock: 1.2, recT: 0.6 }) },
        belly: {
          w: (c) => (c.d < 90 && c.ay < 30 ? 1.4 : 0), cd: [4, 5],
          run: (K) => K.area({ tele: 0.55, r: 56, h: 28, mult: 1.2, tint: 0xc8d890, dust: 0x8a8a5a, recT: 0.9, after: function* (hit, x, y) { for (const d of [0, Math.PI]) A.shoot({ sprite: "p_wave", speed: 220, life: 0.9, radius: 9 }, x, y - 8, d, 0.6, { el: "earth", opts: { tint: 0xa8b870 } }); } }),
        },
        bubbles: { w: (c) => (c.d > 60 && c.d < 240 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, wind: "spit", atk: "spit", sprite: "sl_glob", g: 420, n: 3, gap: 0.14, spread: 80, mult: 0.55, el: "poison", st: POIS(0.12, 2.5), foes: !1, recT: 0.6 }) },
        brood: {
          w: () => (!M.brooded ? 2.4 : 0), cd: [99, 99], kind: "ranged",
          *run(K) {
            M.brooded = 1;
            if (!(yield* K.channel({ tele: 0.8, anim: "spit", col: 0xc8d890 }))) return;
            yield* K.summon({ id: "mb_toad", n: 2, max: 2, anim: "spit", col: 0xc8d890, dx: 30, tele: 0 });
          },
        },
        turnJump: { w: () => 0, cd: [3, 4], run: (K) => jump(K, { tele: 0.45, vy: 420 }) },
      },
      react: { behind: "turnJump", cast: "lash" },
      posture: {
        at: 0.5,
        *run(K) {
          M.big = 1;
          e.speed *= 0.8;
          K.A.once("swallow"), K.A.sound("blub", 0.9);
          yield 0.8;
        },
      },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* jump(K, { tele: k ? 0.45 : 0.6, recT: k < 2 ? 0.2 : 2 });
      },
    });
  },
});
