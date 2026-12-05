// 듄미스트 몬스터 12종 행동 (그림은 px_dm.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_dm.js";
import { DT, POIS, STUN, CHILL, BURN, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const SANDC = 0xd8b880, TURQC = 0x50e0d0, SUNC = 0xffd070;
const dust = (e, x, y, n = 8) => { for (let k = 0; k < n; k++) e.host.fx.burst("dust", x + (Math.random() - 0.5) * 30, y - Math.random() * 8, 1, SANDC); };
// 모래 속에 있으면 덜 아프다 (시각으로 — 두뇌가 다시 시작돼도 남지 않게)
const under = (e) => e.host.time.now < (e.fz?.mem.underT ?? 0);
const sandDmg = (k) => (e, dmg) => (under(e) ? dmg * k : dmg);
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 모래 속으로 파고들어 내 발밑까지 와서 솟음
function* burrow(K, o = {}) {
  const { e, A, M } = K;
  A.stop(1);
  yield A.once(o.down ?? "hide");
  M.underT = e.host.time.now + ((o.dur ?? 1.6) + 0.2) * 1000;
  A.sound("thud", 0.5), dust(e, e.cx, e.body.y, 8);
  for (let t = 0; t < (o.dur ?? 1.6) && Math.abs(A.dx) > 12; t += DT) {
    A.play(o.down ?? "hide"), A.walk(dirTo(A), e.speed * (o.v ?? 2), { climb: !1 });
    Math.random() < 0.3 && dust(e, e.cx, e.body.y, 1);
    yield 0;
  }
  A.stop(1);
  M.underT = e.host.time.now + (o.tele ?? 0.5) * 1000;
  A.tele(o.tele ?? 0.5, { bar: [e.cx, 70] });
  for (let t = 0; t < (o.tele ?? 0.5); t += DT) (Math.random() < 0.5 && dust(e, e.cx, e.body.y, 1), yield 0);
  M.underT = 0;
  A.once(o.rise ?? "rise");
  A.sound("explosion", 0.5), A.shake(2), dust(e, e.cx, e.body.y, 14);
  const w = o.w ?? 34;
  yield* window(e, () => [e.cx - w, e.body.y - 50, w * 2, 50], () => (e.hit(o.mult ?? 1.2, !0, "phys", o.st, 1.2), (A.p.body.vy = -(o.up ?? 380))));
  A.play("rec");
  yield o.recT ?? 0.7;
}

// ════ 신기루 여우 ════ 빠른 근접 — 사라지면 뒤를 보라
//   ★신기루 넘기: 아지랑이로 일렁이다(0.45) 머리 위로 넘어가 뒤에서 물기 · 물기 0.36/0.12/0.5 · 연속 할퀴기 둘 0.36 · ★분신: 일렁이는 가짜를 남기고 옆으로 0.4 (가짜가 터지면 눈부심)
//   반응: 3타 연속이면 분신 · 30%: 넘기 둘
register("dm_fox", {
  ...X.pxFox, speed: 90, sight: 260, atkMul: 0.9,
  *brain(e, A) {
    const vault = (K, o = {}) => K.pounce({ crouch: "blink", tele: 0.45, over: 60, vy: 340, r: 22, mult: 0.9, st: BLEED(0.05, 2), recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [50, 90], seen: "blink", idle: { speed: 24 },
      moves: {
        vault: { w: (c) => (c.d < 140 ? 2 : 0), cd: [3, 4], run: (K) => vault(K) },
        bite: { w: (c) => (c.d < 44 && c.ay < 24 ? 2.2 : 0), cd: [1.6, 2.2], run: (K) => K.strike({ tele: 0.36, dash: 140, fw: 26, fh: 16, mult: 0.9, knock: 0.8, fx: "slash", tint: SANDC, sound: "punch", recT: 0.5 }) },
        claws: { w: (c) => (c.d < 50 && c.ay < 24 ? 1.4 : 0), cd: [2.6, 3.4], *run(K) { yield* K.strike({ tele: 0.36, dash: 80, fw: 26, fh: 20, mult: 0.5, knock: 0.2, recT: 0.08 }); yield* K.strike({ tele: 0.32, dash: 100, fw: 28, fh: 20, mult: 0.6, knock: 1, st: BLEED(0.04, 2), fx: "slash", tint: SANDC, recT: 0.6 }); } },
        decoy: {
          w: () => 0, cd: [4, 5],
          *run(K) {
            K.A.tele(0.4), K.A.play("blink");
            yield 0.4;
            const x = e.cx, y = e.cy;
            e.host.fx.burst("glow", x, y, 10, TURQC), K.A.sound("magic", 0.4);
            e.body.x += -dirTo(K.A) * 90 * (Math.random() < 0.5 ? 1 : -1), e.body.vx = 0;
            yield 0.5;
            e.host.fx.anim("ring", x, y, { scale: 1.6, tint: SUNC }), K.A.sound("explosion", 0.3);
            Math.hypot(K.A.p.cx - x, K.A.p.cy - y) < 50 && !(K.A.p.iframes > 0) && (e.hit(0.3, !1, "fire"), K.A.blind(1));
            yield 0.3;
          },
        },
      },
      react: { spam: "decoy" }, reactCd: [3.5, 4.5],
      *low(K) { yield* vault(K, { recT: 0.1 }); yield* vault(K, { tele: 0.36 }); },
    });
  },
});

// ════ 모래공 쇠똥구리 ════ 원거리 근접 — 공을 다시 빚는 틈
//   ★모래공 차기: 뒷발로 힘껏 차 굴려 보냄(뛰어넘어라) 0.55 → 공 빚기 1.2초 (빈틈) · 머리 삽 떠올리기 0.4/0.12/0.6 · 공 위로 올라 굴러 오기 0.5/0.9
//   ★모래 끼얹기: 뒷발로 모래를 끼얹어 눈 흐림 0.4 · 30%: 큰 공 — 굴러가다 터져 모래 셋
register("dm_beetle", {
  ...X.pxDungBeetle, speed: 40, sight: 240, atkMul: 0.9,
  *brain(e, A) {
    const ball = function* (K, o = {}) {
      e.facing = dirTo(K.A), K.A.stop(1), K.A.tele(o.tele ?? 0.55, { bar: [e.cx + e.facing * 80, 160] });
      yield K.A.once("wind");
      K.A.once("atk"), K.A.sound("thud", 0.6);
      K.A.shoot({ sprite: "p_bigrock", speed: o.v ?? 230, gravity: 0, life: 1.4, radius: o.r ?? 10 }, e.cx + e.facing * 12, e.body.y - (o.r ?? 10), e.facing > 0 ? 0 : Math.PI, o.mult ?? 0.9, { opts: { tint: SANDC, scale: o.scale ?? 1, onDone: o.onDone } });
      yield 0.3;
      K.A.play("rec");
      for (let t = 0; t < (o.rebuild ?? 1.2); t += DT) (Math.random() < 0.2 && dust(e, e.cx - e.facing * 12, e.body.y, 1), yield 0);
    };
    yield* duel(e, A, {
      keep: [90, 150], seen: "wind", idle: { speed: 14 },
      moves: {
        ball: { w: (c) => (c.d > 60 && c.d < 260 && c.ay < 30 ? 2.2 : 0), cd: [3, 4], kind: "ranged", run: (K) => ball(K) },
        scoop: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.4, dash: 90, fw: 26, fh: 18, mult: 0.8, up: 320, knock: 0.5, fx: "heavy", tint: SANDC, recT: 0.6 }) },
        roll: { w: (c) => (c.d > 50 && c.d < 200 && c.ay < 24 ? 1.2 : 0), cd: [4.5, 6], run: (K) => K.rush({ tele: 0.5, v: 240, dur: 0.9, mult: 0.9, knock: 1.4, fw: 24, fh: 30, stunT: 1.2, dust: SANDC, recT: 0.6 }) },
        kick: { w: (c) => (c.d < 70 ? 0.8 : 0), cd: [5, 6.5], run: (K) => K.strike({ tele: 0.4, fw: 50, fh: 26, back: -40, mult: 0.3, knock: 0.3, tint: SANDC, recT: 0.5, onHit: () => K.A.blind(1.2) }) },
      },
      *low(K) { yield* ball(K, { tele: 0.7, r: 16, scale: 1.6, mult: 1.2, v: 200, rebuild: 1.5, onDone: (q) => { for (let k = 0; k < 3; k++) K.A.shoot({ sprite: "p_rock", speed: 160, gravity: 500, life: 1, radius: 5 }, q.x, q.y - 6, -Math.PI / 2 + (k - 1) * 0.6, 0.4, { opts: { tint: SANDC } }); } }); },
    });
  },
});

// ════ 뿔 독사 ════ 매복 — 모래가 들썩이면
//   ★모래 속 다가와 솟구쳐 물기: 들썩임 0.5 → (독, 위로 띄움) · 물고 나면 다시 파고듦 · 독니 물기 0.36/0.12/0.6 · 독 뱉기 0.4 · ★꼬리 방울: 0.5 흔들어 둘레 굳힘
//   모래 속에선 0.2배 · 30%: 파고들어 솟기 둘
register("dm_viper", {
  ...X.pxViper, speed: 50, sight: 220, atkMul: 0.9,
  damage: sandDmg(0.2),
  *brain(e, A) {
    const rise = (K, o = {}) => burrow(K, { dur: 1.4, tele: 0.5, w: 26, mult: 1, st: POIS(0.14, 3), up: 300, recT: 0.7, ...o });
    yield* duel(e, A, {
      keep: [30, 60], seen: "rise", idle: { speed: 18, range: 50 },
      moves: {
        rise: { w: (c) => (c.d > 50 ? 2 : 0.6), cd: [3.5, 4.5], run: (K) => rise(K) },
        bite: { w: (c) => (c.d < 46 && c.ay < 24 ? 2.2 : 0), cd: [1.6, 2.2], run: (K) => K.strike({ tele: 0.36, dash: 150, fw: 26, fh: 16, mult: 0.9, knock: 0.8, st: POIS(0.12, 3), fx: "slash", tint: 0xc8a878, sound: "punch", recT: 0.6 }) },
        spit: { w: (c) => (c.d > 50 && c.d < 200 ? 1.2 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "sl_glob", speed: 240, mult: 0.5, el: "poison", st: POIS(0.1, 2.5), scale: 0.6, tint: 0x90c050, oy: 8, recT: 0.5 }) },
        rattle: { w: (c) => (c.d < 60 ? 1 : 0), cd: [4.5, 6], run: (K) => K.area({ tele: 0.5, r: 50, h: 34, mult: 0.2, st: STUN(0.5), knock: 0.3, tint: SANDC, sound: "block", shake: 1, recT: 0.5 }) },
      },
      *low(K) { yield* rise(K, { recT: 0.1, dur: 1 }); yield* rise(K, { dur: 1, tele: 0.45 }); },
    });
  },
});

// ════ [정예] 오아시스 악어 ════ 매복 거구 — 물결을 읽어라
//   ★모래 속 접근 → 솟구쳐 크게 물기 0.6 (출혈) · 턱 낚아채기 0.5/0.12 (물면 흔들고 던짐) · 꼬리 휘두르기(뒤까지) 0.5/0.1/0.8 · 몸 굴리기(죽음의 회전) 0.6/0.8
//   ★진흙 웅덩이: 둘레를 진흙으로 (느려짐) 0.6 · 턱 내리찍기 0.55/0.1/0.9
//   반응 2: 등 뒤엔 꼬리 · 3타 연속이면 파고들기 · 자세(50%): ★비늘이 갈라져 빨라지고 솟구친 뒤 바로 꼬리 · 30%: 솟구치기 셋 → 2초 숨참 · 모래 속 0.2배
register("dm_croc", {
  ...X.pxCroc, speed: 44, sight: 280, atkMul: 1.7, heavy: 1,
  damage: sandDmg(0.2),
  *brain(e, A) {
    const M = e.fz.mem;
    const tail = (K, o = {}) => K.strike({ wind: "sweep", atk: "sweep", tele: 0.5, fw: 60, fh: 26, back: -40, mult: 1.1, knock: 2, fx: "heavy", tint: SANDC, recT: 0.8, ...o });
    const rise = function* (K, o = {}) {
      yield* burrow(K, { dur: 1.6, tele: 0.6, w: 40, mult: 1.5, st: BLEED(0.08, 2.5), up: 420, recT: M.cracked ? 0.1 : 0.9, ...o });
      M.cracked && (yield* tail(K, { tele: 0.4 }));
    };
    yield* duel(e, A, {
      keep: [0, 50], seen: "rise", seenSound: "bossRoar", idle: { speed: 12, range: 50 },
      moves: {
        rise: { w: (c) => (c.d > 70 ? 2 : 0.6), cd: [4, 5], run: (K) => rise(K) },
        snap: {
          w: (c) => (c.d < 56 && c.ay < 30 ? 2 : 0), cd: [3, 4],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.5, dash: 120, fw: 40, fh: 24, mult: 0.8, knock: 0, fx: "heavy", tint: SANDC, recT: 0.05 });
            if (!hit) return void (yield 0.8);
            used(e, "snapHit");
            for (let t = 0; t < 0.5 && !K.A.p.dead; t += DT) ((K.A.p.body.x = e.cx + e.facing * 26 - K.A.p.body.w / 2), (K.A.p.body.vx = 0), yield 0);
            e.hit(0.6, !1, "phys", BLEED(0.06, 2), 0), K.A.p.body.vx = -e.facing * 300, K.A.p.body.vy = -220;
            yield 0.7;
          },
        },
        tail: { w: (c) => (c.d < 70 ? 1.2 : 0), cd: [3, 4], run: (K) => tail(K) },
        roll: { w: (c) => (c.d > 40 && c.d < 180 && c.ay < 30 ? 1.2 : 0), cd: [5, 6.5], run: (K) => K.rush({ tele: 0.6, v: 220, dur: 0.8, mult: 1.2, knock: 1.6, fw: 36, fh: 26, stun: !1, dust: SANDC, recT: 0.9 }) },
        mud: { w: (c) => (c.d < 120 ? 1 : 0), cd: [6, 8], run: (K) => K.area({ tele: 0.6, r: 70, h: 24, mult: 0.4, st: CHILL(0.5, 1.5), knock: 0.4, tint: 0x8a7050, dust: 0x8a7050, sound: "splat", recT: 0.6, after: function* (h, x) { for (const d of [-50, 0, 50]) K.A.zone(x + d, groundY(e, x + d), 50, 3, 0.02, { el: "earth", st: CHILL(0.5, 1.2), kind: "slime" }); } }) },
        jaw: { w: (c) => (c.d < 70 && c.ay < 30 ? 1.4 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.55, r: 36, fwd: 34, h: 30, mult: 1.4, shake: 3, tint: SANDC, recT: 0.9 }) },
      },
      react: { behind: "tail", spam: "rise" }, reactCd: [3.5, 4.5],
      posture: { at: 0.5, *run(K) { M.cracked = 1, (e.speed *= 1.25); K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.cy, 14, 0x6a7a4a); yield 0.8; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* burrow(K, { dur: 1, tele: k ? 0.45 : 0.6, w: 40, mult: 1.3, st: BLEED(0.06, 2), up: 400, recT: k < 2 ? 0.1 : 2 }); },
    });
  },
});

// ════ 모래 약탈자 ════ 근접 — 모래가 날면 막아라
//   ★치켜들어 달려 베기: 0.5 → 앞으로 미끄러지며 큰 베기 · 언월도 두 번 베기 0.4 · ★모래 뿌리기: 한 줌 (눈 흐림 + 느려짐) 0.4 → 바로 찌르기 · 단검 던지기 0.45
//   반응: 등 뒤엔 돌아 베기 · 30%: 모래 뿌리고 베기 셋
register("dm_raider", {
  ...X.pxRaider, speed: 70, sight: 260, atkMul: 1,
  *brain(e, A) {
    const sand = function* (K) {
      yield* K.strike({ wind: "throw", atk: "throw", tele: 0.4, fw: 56, fh: 30, mult: 0.2, st: CHILL(0.4, 1.5), knock: 0, tint: SANDC, recT: 0.1, onHit: () => K.A.blind(1.2) });
      dust(e, e.cx + e.facing * 30, e.body.y - 10, 8);
    };
    yield* duel(e, A, {
      keep: [40, 70], seen: "wind", idle: { speed: 20 },
      moves: {
        rush: { w: (c) => (c.d > 50 && c.d < 160 && c.ay < 24 ? 1.8 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.5, dash: 360, fw: 40, fh: 28, mult: 1.2, knock: 1.4, fx: "heavy", tint: SUNC, win: 0.2, recT: 0.8 }) },
        twin: { w: (c) => (c.d < 56 && c.ay < 24 ? 2.2 : 0), cd: [1.8, 2.6], *run(K) { yield* K.strike({ tele: 0.4, dash: 80, fw: 36, fh: 26, mult: 0.6, knock: 0.2, fx: "slash", tint: SUNC, recT: 0.1 }); yield* K.strike({ tele: 0.32, dash: 80, fw: 36, fh: 26, mult: 0.7, knock: 1.1, fx: "slash", tint: SUNC, recT: 0.6 }); } },
        sand: { w: (c) => (c.d < 70 && c.ay < 30 ? 1.2 : 0), cd: [4.5, 6], *run(K) { yield* sand(K); yield* K.strike({ tele: 0.32, dash: 160, fw: 36, fh: 14, mult: 0.8, knock: 1, recT: 0.6 }); } },
        knife: { w: (c) => (c.d > 70 && c.d < 240 ? 1.2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ wind: "throw", atk: "throw", tele: 0.45, sprite: "p_thorn", speed: 320, mult: 0.6, st: BLEED(0.04, 1.5), tint: 0xd0d0d0, recT: 0.5 }) },
        turn: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.36, fw: 36, fh: 26, mult: 0.8, knock: 1, fx: "slash", tint: SUNC, recT: 0.6 }) },
      },
      react: { behind: "turn" },
      *low(K) { yield* sand(K); for (let k = 0; k < 3; k++) yield* K.strike({ tele: k ? 0.32 : 0.36, dash: 100, fw: 36, fh: 26, mult: 0.6, knock: k === 2 ? 1.4 : 0.2, fx: "slash", tint: SUNC, recT: k === 2 ? 0.8 : 0.08 }); },
    });
  },
});

// ════ 메뚜기 떼 ════ 무리(비행) — 뒤덮이면 굴러라
//   ★뒤덮어 갉기: 0.4 → 1.2초 따라붙어 조금씩 (구르면 떨어짐) · 떼 돌진 스치기 0.36/0.5 · ★흩어졌다 모이기: 맞으면 흩어졌다 양쪽에서 0.5 · 날개 소리(둘레 밀어냄) 0.45
//   30%: 둘로 갈라져 양쪽에서 스치기
register("dm_locust", {
  ...X.pxLocusts, speed: 80, sight: 260, atkMul: 0.6, altCap: 100,
  *brain(e, A) {
    const swarm = function* (K) {
      K.A.face(), K.A.tele(0.4), K.A.play("wind");
      for (let t = 0; t < 0.4; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, yield 0);
      K.A.sound("splat", 0.2);
      for (let t = 0, z = 0; t < 1.2; t += DT) {
        K.A.play("atk"), K.A.flyTo(K.A.p.cx, K.A.p.body.y - 18, e.speed * 1.5);
        (z -= DT) <= 0 && e.playerInRect(e.cx - 16, e.body.y - 26, 32, 30) && !(K.A.p.iframes > 0) && (e.hit(0.18, !1, "phys", void 0, 0), (z = 0.2));
        if (K.A.p.iframes > 0 && t > 0.2) break;
        yield 0;
      }
      K.A.play("rec"), (e.body.vx = -dirTo(K.A) * 120), (e.body.vy = -80);
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [70, 110], alt: 20, seen: "wind", idle: { rx: 40, ry: 14, speed: 40 },
      moves: {
        swarm: { w: (c) => (c.d < 160 ? 2.2 : 0), cd: [3, 4], run: swarm },
        graze: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.strafe({ tele: 0.36, v: 300, mult: 0.5 }) },
        scatter: {
          w: () => 0, cd: [4, 5],
          *run(K) {
            K.A.sound("splat", 0.3), e.host.fx.burst("dust", e.cx, e.cy, 12, 0x8a8a40);
            const s = Math.random() < 0.5 ? -1 : 1;
            for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(K.A.p.cx + s * 120, K.A.p.body.y - 30, e.speed * 2), yield 0);
            yield* K.strafe({ tele: 0.4, v: 320, mult: 0.5 });
          },
        },
        buzz: { w: (c) => (c.d < 70 ? 1.2 : 0), cd: [4, 5], run: (K) => K.area({ tele: 0.45, r: 46, h: 60, mult: 0.3, knock: 1.8, tint: 0xc0c060, sound: "dash", shake: 0, recT: 0.5 }) },
      },
      react: { spam: "scatter" }, reactCd: [3, 4],
      *low(K) { for (const s of [-1, 1]) { for (let t = 0; t < 0.4; t += DT) (K.A.flyTo(K.A.p.cx + s * 110, K.A.p.body.y - 20, e.speed * 2), yield 0); yield* K.strafe({ tele: 0.36, v: 320, mult: 0.5 }); } },
    });
  },
});

// ════ 모래시계 정령 ════ 원거리(비행) — 모래를 거꾸로 돌리기 전에
//   ★느린 모래 웅덩이: 내 발밑 0.5 → 느려짐 · 모래알 셋 0.4/—/0.5 · ★시간 멈춤: 0.7 모래가 멈췄다 → 둘레 굳힘(구르면 안전) · 유리 부딪치기 0.4/0.12
//   반응: 붙으면 시간 멈춤 · 30%: ★모래를 거꾸로 돌려 체력을 되돌림 (1.2초 끊김 — 맞으면 반만)
register("dm_glass", {
  ...X.pxHourglass, speed: 44, sight: 280, atkMul: 0.8, altCap: 110,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [120, 170], alt: 50, seen: "wind", idle: { rx: 24, ry: 10, speed: 20 },
      moves: {
        pool: {
          w: (c) => (c.d < 240 ? 1.6 : 0), cd: [4, 5], kind: "ranged",
          *run(K) {
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.stop(1), K.A.tele(0.5, { bar: [x, 64] });
            for (let t = 0; t < 0.5; t += DT) (Math.random() < 0.5 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 60, gy - 3, 1, TURQC), yield 0);
            K.A.once("atk"), K.A.sound("magic", 0.4);
            K.A.zone(x, gy, 64, 3.2, 0.02, { el: "arcane", st: CHILL(0.55, 1.2), kind: "slime" });
            yield 0.6;
          },
        },
        grains: { w: (c) => (c.d < 260 ? 2.2 : 0), cd: [2.2, 3], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_orb", fan: 3, spread: 0.2, speed: 170, mult: 0.55, el: "earth", tint: SANDC, scale: 0.7, recT: 0.5 }) },
        stop: { w: (c) => (c.d < 80 ? 1.2 : 0), cd: [4.5, 6], run: (K) => K.area({ tele: 0.7, r: 60, h: 80, mult: 0.3, el: "arcane", st: STUN(0.7), knock: 0, tint: TURQC, sound: "magic", shake: 1, recT: 0.6 }) },
        bump: { w: (c) => (c.d < 40 && c.ay < 40 ? 1.4 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.4, fw: 26, fh: 30, mult: 0.7, knock: 1.2, tint: TURQC, recT: 0.5 }) },
      },
      react: { close: "stop" }, closeD: 40, reactCd: [3.5, 4.5],
      *low(K) {
        K.A.stop(1), K.A.play("wind"), K.A.tele(1.2), K.A.sound("magic", 0.6);
        const n0 = e._hitLog?.length ?? 0;
        for (let k = 0; k < 6; k++) (e.host.fx.anim("ring", e.cx, e.cy, { scale: 2 - k * 0.3, tint: TURQC }), yield 0.2);
        const cut = (e._hitLog?.length ?? 0) > n0;
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (cut ? 0.2 : 0.4)), glowOn(e, TURQC, 3);
      },
    });
  },
});

// ════ [정예] 사암 스핑크스 ════ 버티기 거구 — 눈빛 줄을 보라
//   덮치는 도약 0.55 · 앞발 휘두르기 0.45/0.12/0.7 · ★청록 빛줄기: 눈에서 예고된 줄(0.7) → 가로로 길게 · 포효: 가까우면 굳음 0.6 · 뿔 독사 깨우기 0.9 끊김
//   ★수수께끼 고리: 둘레 모래 상형문자 셋이 빛나다 차례로 터짐 (빛나는 곳을 피하라) · 앞발 내려찍기 0.6/0.1/1.0
//   반응 2: 등 뒤엔 꼬리(앞발 뒤로) · 3타 연속이면 포효 · 자세(50%): ★얼굴이 금 가 빛줄기가 위아래 둘 · 30%: 빛줄기 둘 + 도약 → 2초 숨참
register("dm_sphinx", {
  ...X.pxSphinx, speed: 36, sight: 300, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const beam = function* (K, tl = 0.7) {
      K.A.face(), K.A.stop(1);
      const ys = M.crack ? [28, 6] : [16];
      K.A.tele(tl, { bar: [e.cx + e.facing * 140, 280] });
      for (let t = 0; t < tl; t += DT) (K.A.play("beam"), Math.random() < 0.5 && e.host.fx.burst("glow", e.cx + e.facing * (20 + Math.random() * 260), e.body.y - ys[Math.floor(Math.random() * ys.length)], 1, TURQC), yield 0);
      K.A.once("atk"), K.A.sound("magic", 0.8), K.A.shake(2);
      for (const y of ys) for (let k = 0; k < 10; k++) e.host.fx.burst("spark", e.cx + e.facing * (20 + k * 28), e.body.y - y, 1, TURQC);
      let hit = !1;
      for (let t = 0; t < 0.12; t += DT) {
        for (const y of ys) !hit && e.playerInRect(e.facing > 0 ? e.cx : e.cx - 300, e.body.y - y - 8, 300, 16) && ((hit = !0), e.hit(1.1, !1, "arcane", BURN(0.08, 2), 0.8));
        yield 0;
      }
      K.A.play("rec");
      yield 0.8;
    };
    const leap = (K, o = {}) => K.pounce({ tele: 0.55, vy: 330, r: 40, mult: 1.4, recT: 0.9, ...o });
    yield* duel(e, A, {
      keep: [40, 90], seen: "beam", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        leap: { w: (c) => (c.d > 60 && c.d < 220 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => leap(K) },
        paw: { w: (c) => (c.d < 60 && c.ay < 34 ? 2.2 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.45, dash: 60, fw: 44, fh: 34, mult: 1.2, knock: 1.4, fx: "heavy", tint: SANDC, recT: 0.7 }) },
        beam: { w: (c) => (c.d > 50 && c.d < 300 && c.ay < 40 ? 1.8 : 0), cd: [4, 5], kind: "ranged", run: (K) => beam(K) },
        roar: { w: (c) => (c.d < 80 ? 0.8 : 0), cd: [5, 6.5], run: (K) => K.area({ tele: 0.6, r: 64, h: 60, mult: 0.3, st: STUN(0.6), knock: 0.6, tint: SUNC, sound: "bossRoar", shake: 2, recT: 0.6 }) },
        wake: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, col: TURQC }))) return; yield* K.summon({ id: "dm_viper", n: 2, max: 3, dx: 60, col: SANDC, tele: 0 }); } },
        glyphs: {
          w: (c) => (c.d < 200 ? 1.2 : 0), cd: [6, 8], kind: "ranged",
          *run(K) {
            K.A.stop(1), K.A.play("beam");
            const xs = [-70, 0, 70].map((d) => K.A.p.cx + d).sort(() => Math.random() - 0.5);
            for (const x of xs) K.A.tele(0.6, { bar: [x, 40] });
            yield 0.3;
            for (const x of xs) {
              const gy = groundY(e, x);
              for (let t = 0; t < 0.35; t += DT) (Math.random() < 0.6 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 36, gy - 3, 1, TURQC), yield 0);
              K.A.sound("explosion", 0.4), e.host.fx.anim("ring", x, gy - 6, { scale: 1.2, tint: TURQC });
              yield* window(e, () => [x - 20, gy - 50, 40, 50], () => e.hit(0.8, !1, "arcane", void 0, 0.6), 0.1);
            }
            yield 0.6;
          },
        },
        stomp: { w: (c) => (c.d < 70 && c.ay < 40 ? 1.2 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.6, r: 46, fwd: 30, h: 30, mult: 1.5, shake: 3, tint: SANDC, dust: SANDC, recT: 1 }) },
        back: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.45, fw: 50, fh: 30, back: -40, mult: 1, knock: 1.8, recT: 0.7 }) },
      },
      react: { behind: "back", spam: "roar" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.crack = 1; K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx + e.facing * 20, e.body.y - 50, 14, SANDC); yield 0.9; } },
      *low(K) { yield* beam(K, 0.6); yield* beam(K, 0.5); yield* leap(K, { recT: 2 }); },
    });
  },
});

// ════ 신기루 정령 ════ 원거리(비행) — 진짜를 찾아라
//   ★작은 태양 던지기 0.5 (화상, 땅에 불) · ★흩어지기: 다가오면 아지랑이로 흩어져 멀리 다시 나타남 0.35 · 열기 물결 셋 0.4 · ★신기루 둘: 가짜 둘과 함께 쏨 (가짜 탄은 안 아픔)
//   반응: 붙으면 흩어지기 · 30%: 태양 셋
register("dm_mirage", {
  ...X.pxMirage, speed: 60, sight: 300, atkMul: 0.9, altCap: 110,
  *brain(e, A) {
    const sun = (K, o = {}) => K.toss({ tele: 0.5, sprite: "p_fire", g: 400, mult: 0.7, el: "fire", st: BURN(0.06, 2), tint: SUNC, scale: 1, chunk: SUNC, foes: !1, onLand: (x) => K.A.zone(x, groundY(e, x), 36, 2, 0.04, { el: "fire", st: BURN(0.05, 1.5) }), recT: 0.6, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [140, 190], alt: 50, seen: "blink", idle: { rx: 30, ry: 10, speed: 24 },
      moves: {
        sun: { w: (c) => (c.d < 300 ? 2 : 0), cd: [2.8, 3.6], kind: "ranged", run: (K) => sun(K) },
        waves: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_wave", n: 3, gaps: [0.18], speed: 200, mult: 0.4, el: "fire", tint: SUNC, scale: 0.7, recT: 0.5 }) },
        ghosts: {
          w: (c) => (c.d < 260 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            K.A.tele(0.5), K.A.play("blink");
            const pos = [-50, 50].map((d) => [e.cx + d, e.cy - 10]);
            for (const [x, y] of pos) e.host.fx.burst("glow", x, y, 8, TURQC);
            yield 0.5;
            K.A.once("atk"), K.A.sound("shoot", 0.5);
            const p = K.A.p;
            const real = Math.floor(Math.random() * 3), src = [[e.cx, e.cy], ...pos];
            src.forEach(([x, y], k) => K.A.shoot({ sprite: "p_orb", speed: 220, life: 1.6, radius: 5 }, x, y, Math.atan2(p.cy - y, p.cx - x), k === real ? 0.6 : 0.01, { el: "fire", opts: { tint: k === real ? SUNC : 0xa0f0f0, scale: 0.8 } }));
            yield 0.6;
          },
        },
        blink: {
          w: () => 0, cd: [3, 4], kind: "ranged",
          *run(K) {
            K.A.tele(0.35), K.A.play("blink"), e.host.fx.burst("glow", e.cx, e.cy, 10, TURQC);
            yield 0.35;
            e.body.x += -dirTo(K.A) * 150, e.body.vx = e.body.vy = 0;
            e.host.fx.burst("glow", e.cx, e.cy, 10, TURQC), K.A.sound("magic", 0.3);
            yield 0.4;
          },
        },
      },
      react: { close: "blink" }, closeD: 60, reactCd: [2.5, 3.5],
      *low(K) { yield* sun(K, { n: 3, gap: 0.18, spread: 120, recT: 0.8 }); },
    });
  },
});

// ════ 사막 날치 ════ 비행 돌격 — 튀어 오를 때
//   ★모래 물결 타기: 모래에 잠겼다(0.5 물결) 튀어 올라 들이받기 · 지느러미 들이받기 0.4 직선 · 스치기 0.36/0.5 · 비늘 셋 쏘기 0.4
//   반응: 붙으면 위로 · 30%: 튀어 오르기 셋
register("dm_fish", {
  ...X.pxFlyfish, speed: 120, sight: 260, atkMul: 0.8, altCap: 110,
  *brain(e, A) {
    const leap = function* (K, tl = 0.5) {
      const x = K.A.p.cx, gy = groundY(e, x);
      for (let t = 0; t < 0.35; t += DT) (K.A.flyTo(x - dirTo(K.A) * 60, gy - 8, e.speed * 2), yield 0);
      K.A.tele(tl, { bar: [x, 60] });
      for (let t = 0; t < tl; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, Math.random() < 0.5 && dust(e, e.cx + e.facing * (Math.random() * 60), gy, 1), yield 0);
      K.A.once("atk"), K.A.sound("dash", 0.5), dust(e, e.cx, gy, 8);
      const d = dirTo(K.A);
      let hit = !1;
      for (let t = 0; t < 0.45; t += DT) (e.body.vx = d * 220, e.body.vy = -320, !hit && e.playerInRect(e.cx - 14, e.body.y - 22, 28, 26) && ((hit = !0), e.hit(0.8, !0, "phys", void 0, 1.2)), yield 0);
      yield 0.4;
    };
    yield* duel(e, A, {
      fly: !0, keep: [80, 120], alt: 40, seen: "wind", idle: { rx: 60, ry: 18, speed: 50 },
      moves: {
        leap: { w: (c) => (c.d < 200 ? 2 : 0), cd: [3, 4], run: (K) => leap(K) },
        ram: { w: (c) => (c.d < 180 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.plunge({ tele: 0.4, v: 400, mult: 0.8, stuckT: 0.7 }) },
        graze: { w: (c) => (c.d < 180 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.strafe({ tele: 0.36, v: 340, mult: 0.6 }) },
        scales: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_thorn", fan: 3, spread: 0.2, speed: 240, mult: 0.35, tint: TURQC, recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { yield* leap(K, 0.45); yield* leap(K, 0.36); yield* leap(K, 0.36); },
    });
  },
});

// ════ 해시계 원반 ════ 원거리(비행) — 그림자 바늘이 멈추면
//   ★햇빛 기둥: 바늘 그림자가 돌다 멈춘 자리(내 자리) 0.7 → 화상 기둥 · 원반 굴려 던지기(돌아옴) 0.45 · 햇살 셋 0.4 · ★정오: 0.8 → 둘레 전부 빛 (가까우면 크게, 멀면 안전)
//   반응: 붙으면 정오 · 30%: 기둥 셋 차례로
register("dm_disc", {
  ...X.pxSundial, speed: 50, sight: 300, atkMul: 0.9, altCap: 120,
  *brain(e, A) {
    const pillar = function* (K, tl = 0.7, xs) {
      xs ??= [K.A.p.cx];
      for (const x of xs) K.A.tele(tl, { bar: [x, 30] });
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), Math.random() < 0.5 && e.host.fx.burst("glow", xs[Math.floor(Math.random() * xs.length)] + (Math.random() - 0.5) * 20, groundY(e, xs[0]) - 3, 1, SUNC), yield 0);
      K.A.once("atk"), K.A.sound("explosion", 0.5);
      for (const x of xs) { const gy = groundY(e, x); for (let k = 0; k < 6; k++) e.host.fx.burst("spark", x, gy - k * 25, 1, SUNC); }
      let hit = !1;
      for (let t = 0; t < 0.12; t += DT) { for (const x of xs) !hit && e.playerInRect(x - 15, groundY(e, x) - 160, 30, 160) && ((hit = !0), e.hit(0.8, !1, "fire", BURN(0.08, 2), 0.3)); yield 0; }
      yield 0.5;
    };
    yield* duel(e, A, {
      fly: !0, keep: [130, 180], alt: 60, seen: "wind", idle: { rx: 30, ry: 10, speed: 20 },
      moves: {
        pillar: { w: (c) => (c.d < 300 ? 2 : 0), cd: [3, 4], kind: "ranged", run: (K) => pillar(K) },
        disc: {
          w: (c) => (c.d < 220 && c.ay < 60 ? 1.4 : 0), cd: [4, 5], kind: "ranged",
          *run(K) {
            K.A.face(), K.A.tele(0.45);
            yield K.A.once("wind");
            K.A.once("atk"), K.A.sound("swing", 0.6);
            const p = K.A.p, a = Math.atan2(p.cy - e.cy, p.cx - e.cx);
            K.A.shoot({ sprite: "p_bigrock", speed: 260, life: 0.8, radius: 8 }, e.cx, e.cy, a, 0.6, { opts: { tint: SUNC } });
            yield 0.8;
            K.A.shoot({ sprite: "p_bigrock", speed: 260, life: 0.8, radius: 8 }, e.cx + Math.cos(a) * 208, e.cy + Math.sin(a) * 208, a + Math.PI, 0.5, { opts: { tint: SUNC } });
            yield 0.6;
          },
        },
        rays: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_orb", fan: 3, spread: 0.22, speed: 220, mult: 0.4, el: "fire", tint: SUNC, scale: 0.6, recT: 0.5 }) },
        noon: { w: () => 0, cd: [5, 6.5], run: (K) => K.area({ tele: 0.8, r: 70, h: 100, mult: 0.8, el: "fire", st: BURN(0.06, 2), knock: 1.4, tint: SUNC, sound: "explosion", shake: 2, recT: 0.6 }) },
      },
      react: { close: "noon" }, closeD: 50, reactCd: [3.5, 4.5],
      *low(K) { const p = K.A.p.cx, s = Math.random() < 0.5 ? -1 : 1; for (let k = 0; k < 3; k++) yield* pillar(K, k ? 0.45 : 0.6, [p + s * (k - 1) * 60]); },
    });
  },
});

// ════ [정예] 신기루 진 ════ 원거리 거구(비행) — 회오리 사이로
//   ★언월도 둘 덮치며 베기 0.5 · 불덩이 셋 0.5/—/0.6 · ★모래 회오리 둘: 양쪽에서 나를 향해 천천히 (닿으면 아프고 느려짐) 0.6 · 신기루 정령 부르기 0.9 끊김
//   ★소원 들어주기: 0.8 → 세 개의 빛 중 하나는 진짜 불 (내 자리 셋에 표시, 하나만 터짐 — 어느 것인지 마지막에 밝아짐) · 순간이동 0.35
//   반응 2: 붙으면 순간이동 · 시전엔 불덩이 · 자세(50%): ★램프가 깨져 회오리가 넷 · 30%: 불덩이 둘 + 덮치기 → 2초 연기
register("dm_djinn", {
  ...X.pxDjinn, speed: 70, sight: 320, atkMul: 1.6, altCap: 120,
  *brain(e, A) {
    const M = e.fz.mem;
    const fire = (K, o = {}) => K.volley({ wind: "cast", atk: "cast", tele: 0.5, sprite: "p_fire", n: 3, gaps: [0.16], speed: 240, mult: 0.55, el: "fire", st: BURN(0.06, 2), recT: 0.6, ...o });
    const slash = function* (K, o = {}) {
      for (let t = 0; t < 0.35; t += DT) (K.A.flyTo(K.A.p.cx - dirTo(K.A) * 50, K.A.p.body.y - 30, e.speed * 2), yield 0);
      yield* K.strike({ tele: 0.5, dash: 200, fw: 50, fh: 40, mult: 0.7, knock: 0.3, fx: "slash", tint: SUNC, recT: 0.08 });
      yield* K.strike({ tele: 0.32, dash: 200, fw: 50, fh: 40, mult: 0.8, knock: 1.4, fx: "slash", tint: SUNC, recT: 0.6, ...o });
    };
    yield* duel(e, A, {
      fly: !0, keep: [120, 170], alt: 40, seen: "storm", seenSound: "magic", idle: { rx: 40, ry: 10, speed: 24 },
      moves: {
        slash: { w: (c) => (c.d < 200 ? 1.8 : 0), cd: [3, 4], run: (K) => slash(K) },
        fire: { w: (c) => (c.d < 300 ? 2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => fire(K) },
        twisters: {
          w: (c) => (c.d < 260 ? 1.4 : 0), cd: [6, 8], kind: "ranged",
          *run(K) {
            K.A.stop(1), K.A.tele(0.6), K.A.play("storm");
            yield 0.6;
            K.A.sound("dash", 0.7);
            const p = K.A.p, gy = groundY(e, p.cx), n = M.lamp ? 4 : 2;
            for (let k = 0; k < n; k++) {
              const s = k % 2 ? 1 : -1, x = p.cx + s * (k < 2 ? 180 : 260);
              K.A.shoot({ sprite: "p_wave", speed: 90, life: 3.5, radius: 14 }, x, gy - 20, s > 0 ? Math.PI : 0, 0.5, { el: "wind", st: CHILL(0.4, 1.5), opts: { tint: SANDC, scale: 1.6 } });
            }
            yield 0.6;
          },
        },
        call: { w: () => (allies(e, 240).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "cast", col: TURQC }))) return; yield* K.summon({ id: "dm_mirage", n: 2, max: 3, dx: 60, anim: "cast", col: TURQC, tele: 0 }); } },
        wish: {
          w: (c) => (c.d < 260 ? 1 : 0), cd: [7, 9], kind: "ranged",
          *run(K) {
            K.A.stop(1), K.A.play("cast");
            const p = K.A.p.cx, xs = [p - 60, p, p + 60], real = xs[Math.floor(Math.random() * 3)];
            for (const x of xs) K.A.tele(0.8, { bar: [x, 40] });
            for (let t = 0; t < 0.8; t += DT) {
              for (const x of xs) Math.random() < (x === real && t > 0.45 ? 0.7 : 0.25) && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 30, groundY(e, x) - 3, 1, x === real && t > 0.45 ? 0xff6030 : SUNC);
              yield 0;
            }
            const gy = groundY(e, real);
            K.A.sound("explosion", 0.8), K.A.shake(2), e.host.fx.anim("ring", real, gy - 10, { scale: 1.6, tint: 0xff6030 });
            yield* window(e, () => [real - 30, gy - 60, 60, 60], () => e.hit(1.2, !1, "fire", BURN(0.1, 2.5), 1));
            yield 0.6;
          },
        },
        blink: {
          w: () => 0, cd: [3, 4], kind: "ranged",
          *run(K) {
            K.A.tele(0.35), K.A.play("cast"), e.host.fx.burst("glow", e.cx, e.cy, 12, TURQC);
            yield 0.35;
            e.body.x += -dirTo(K.A) * 160, e.body.vx = e.body.vy = 0;
            e.host.fx.burst("glow", e.cx, e.cy, 12, TURQC), K.A.sound("magic", 0.4);
            yield 0.3;
          },
        },
      },
      react: { close: "blink", cast: "fire" }, closeD: 40, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.lamp = 1; K.A.play("storm"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.cy, 14, SUNC); yield 0.9; } },
      *low(K) { yield* fire(K, { recT: 0.1 }); yield* fire(K, { tele: 0.4, recT: 0.1 }); yield* slash(K, { recT: 0.2 }); K.A.play("hurt"); for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = Math.min(120, e.body.vy + 12)), yield 0); },
    });
  },
});
