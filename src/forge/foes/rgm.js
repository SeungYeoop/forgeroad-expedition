// 그래스메어 추가 4종 행동: 하늘 염소 · [정예] 말벌 여왕 · 고블린 주술사 · 굴파기 두더지 (그림은 pgm3.js)
//   역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05). 시간은 예고 / 판정 / 빈틈(초)
import { register } from "./core.js";
import { pxGoat, pxQueen, pxShaman, pxMole } from "./pgm3.js";
import { DT, POIS, BURN, dirTo, groundY, used, live } from "./bkit.js";
import { duel, allies } from "./roles.js";

// ════ 하늘 염소 ════ 돌격 — 섬 가장자리에서 밀어내기
//   들이받기 0.55/달림/0.9 (아주 멀리 밀어냄, 벽에 박으면 1.4초 어지러움) · 뿔 올려치기 0.38/0.12/0.6 (띄움)
//   뛰어 짓밟기 0.42/착지 0.12/0.6 (턱 위로도) · 뒷발 차기(등 뒤 반응) 0.34/0.1/0.5
//   30%: 울고 들이받기 두 번 이어서 → 1.5초 헐떡
register("gm_goat", {
  ...pxGoat, speed: 95, sight: 260, atkMul: 1.1,
  damage(e, dmg) {
    return e.fz?.mem.dizzy ? dmg * 1.5 : dmg;
  },
  *brain(e, A) {
    const ram = (K, o = {}) => K.rush({ tele: 0.55, v: 280, dur: 0.9, past: 0.25, mult: 1.1, knock: 3.2, fw: 24, fh: 20, run: "atk", stunT: 1.4, dust: 0xe0d8c8, ...o });
    yield* duel(e, A, {
      keep: [80, 130], seen: "wind", seenSound: "warn", idle: { speed: 26 },
      moves: {
        ram: { w: (c) => (c.d > 50 && c.d < 240 && c.ay < 30 ? 3 : 0), cd: [2, 3], run: (K) => ram(K) },
        horn: { w: (c) => (c.d < 44 && c.ay < 30 ? 1.4 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.38, wind: "wind", atk: "atk", fw: 28, fh: 22, dash: 90, up: 380, mult: 1, knock: 0.6, recT: 0.6 }) },
        stomp: { w: (c) => (c.d < 150 && (c.ay > 30 || c.d > 50) ? 1.6 : 0), cd: [2.4, 3.4], run: (K) => K.pounce({ tele: 0.42, crouch: "wind", air: "leap", vy: 500, r: 24, mult: 1.1, recT: 0.6 }) },
        buck: { w: () => 0, cd: [1.4, 2], run: (K) => K.strike({ tele: 0.34, wind: "rec", atk: "atk", fw: 30, fh: 20, mult: 1, knock: 2.4, recT: 0.5 }) },
      },
      react: { behind: "buck" },
      *low(K) {
        K.A.stop(1), K.A.face();
        K.A.once("wind", 6), K.A.sound("warn", 0.7);
        yield 0.6;
        for (let k = 0; k < 2; k++) {
          K.A.face();
          const r = yield* ram(K, { tele: k ? 0.45 : 0.55 });
          if (r === "wall" || r === "broken") break;
        }
        K.A.play("idle");
        yield 1.5;
      },
    });
  },
});

// ════ [정예] 말벌 여왕 ════ 비행 + 부르기
//   말벌 부르기 0.8(때리면 끊김) · 독침 부채 0.5/—/0.6 · 내리꽂기 0.5/—/1.0(빗나가면 박힘) · 스치기 0.36/0.5/0.4
//   독 빗방울 0.6/—/0.6 (머리 위 세 곳에 차례로) · 왕실 꿀(동료 치유) 1.0(끊김)
//   반응 2: 붙으면 위로 빠짐 · 시전을 보면 부채 · 자세: 50% 날개가 찢겨 낮게, 빠르게 · 30%: 말벌 둘 + 일곱 갈래 → 땅에 내려 1.8초 헐떡
register("gm_queen", {
  ...pxQueen, speed: 110, sight: 320, atkMul: 1.5, altCap: 130,
  *brain(e, A) {
    const M = e.fz.mem;
    const call = function* (K, n) {
      if (!(yield* K.channel({ tele: 0.8, anim: "call", col: 0xffd040 }))) return;
      yield* K.summon({ id: "gm_wasp", n, max: M.low ? 3 : 2, anim: "call", col: 0xffd040, dy: 10, tele: 0 });
    };
    const fan = (K, n = 5) => K.volley({ tele: 0.5, wind: "wind", atk: "volley", sprite: "p_thorn", fan: n, spread: 0.2, speed: 230, mult: 0.5, st: POIS(0.12, 2.5), ox: -6, oy: 4, recT: 0.6 });
    yield* duel(e, A, {
      fly: !0, keep: [50, 90], get alt() { return M.torn ? 34 : 58; }, seen: "call", seenSound: "bossRoar", idle: { rx: 60 },
      moves: {
        call: { w: (c) => (!M.called && (M.called = 1) ? 3 : 0), cd: [99, 99], first: [1.5, 2.5], kind: "ranged", run: (K) => call(K, 2) },
        fan: { w: (c) => (c.d < 260 ? 2.2 : 0), cd: [2.8, 3.8], kind: "ranged", run: (K) => fan(K) },
        plunge: { w: (c) => (c.d < 200 ? 2.6 : 0), cd: [2.4, 3.4], run: (K) => K.plunge({ tele: 0.5, v: 400, mult: 1.3, st: POIS(0.2, 3), stuckT: 1 }) },
        strafe: { w: (c) => (c.d < 220 ? 1.6 : 0), cd: [2.2, 3], run: (K) => K.strafe({ tele: 0.36, v: 340, mult: 1 }) },
        rain: {
          w: (c) => (c.d < 240 ? 1.4 : 0), cd: [4, 5.5], kind: "ranged",
          *run(K) {
            // 플레이어 머리 위 세 곳에 차례로 독 방울 (떨어지는 자리에 낌새: 그림자 같은 먼지)
            K.A.face(), K.A.tele(0.6), K.A.once("wind", 6);
            const p = K.A.p, xs = [0, -40, 40].map((d) => p.cx + d + (Math.random() - 0.5) * 16);
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.3 && e.host.fx.burst("dust", xs[Math.floor(Math.random() * 3)], groundY(e, p.cx) - 1, 1, 0x9ac040), yield 0);
            for (const x of xs) {
              K.A.once("volley");
              K.A.shoot({ sprite: "p_spore", speed: 260, gravity: 300, life: 1.6, radius: 5 }, x, p.body.y - 150, Math.PI / 2, 0.6, { el: "poison", st: POIS(0.1, 2) });
              K.A.sound("shoot", 0.3);
              yield 0.28;
            }
            yield 0.6;
          },
        },
        jelly: {
          w: () => (allies(e, 260).some((o) => o.hp < o.maxHp * 0.7) ? 1.6 : 0), cd: [8, 10], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 1, anim: "call", col: 0xffe070 }))) return;
            for (const o of allies(e, 260)) (o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.3)), e.host.fx.burst("glow", o.cx, o.cy, 10, 0xffe070);
            K.A.sound("buff", 0.5);
            yield 0.4;
          },
        },
      },
      react: { close: "hopBack", cast: "fan" }, closeD: 40,
      posture: {
        at: 0.5,
        *run(K) {
          // 날개가 찢김: 낮게 날고 빨라진다
          M.torn = 1;
          e.speed *= 1.3;
          K.A.play("hurt"), K.A.sound("breakHit", 0.8);
          e.host.fx.burst("chunk", e.cx, e.body.y - 16, 8, 0xd8e0e8);
          yield 0.8;
        },
      },
      *low(K) {
        yield* call(K, 2);
        yield* fan(K, 7);
        // 지쳐서 땅에 내림
        used(e, "tired");
        K.A.play("hurt");
        for (let t = 0; t < 1.8; t += DT) (e.body.vx *= 0.9, e.body.vy = Math.min(220, e.body.vy + 20), yield 0);
      },
    });
  },
});

// ════ 고블린 주술사 ════ 지원 — 먼저 끊기
//   불덩이 0.45/—/0.6 (떨어진 자리 불길 2.2초) · 저주 화살 두 발 0.4/—/0.5 · 불꽃 고리(붙으면) 0.5/0.1/0.8
//   북(동료 빠르게) 0.8 끊김 · 치유(다친 동료) 1.0 끊김 · 반응: 붙으면 물러남 · 30%: 고블린 둘을 불러 숨음
register("gm_shaman", {
  ...pxShaman, speed: 80, sight: 280, atkMul: 0.9,
  *brain(e, A) {
    const pals = () => allies(e, 170).filter((q) => /goblin|shaman/.test(q.def.id));
    yield* duel(e, A, {
      keep: [110, 200], seen: "drum", seenSound: "magic", idle: { speed: 20 },
      moves: {
        fire: {
          w: (c) => (c.d < 280 && c.ay < 140 ? 2.2 : 0), cd: [2.2, 3], kind: "ranged",
          run: (K) => K.toss({ tele: 0.45, wind: "wind", atk: "atk", sprite: "p_fire", g: 420, ox: 8, oy: 22, mult: 0.75, el: "fire", st: BURN(0.12, 2), scale: 1, sound: "magic", foes: !1, onLand: (x) => { const gy = groundY(e, x); e.host.fx.burst("glow", x, gy - 4, 10, 0xff8a2a); live(e) && A.zone(x, gy, 22, 1.4, 0.08, { el: "fire", kind: "fire" }); } }),
        },
        hex: { w: (c) => (c.d < 260 ? 1.8 : 0), cd: [2, 3], kind: "ranged", run: (K) => K.volley({ tele: 0.4, n: 2, gaps: [0.3], sprite: "p_orb", speed: 240, mult: 0.55, el: "dark", tint: 0xa060ff, recT: 0.5 }) },
        ring: { w: (c) => (c.d < 50 && c.ay < 30 ? 2 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.5, wind: "drum", atk: "atk", r: 48, h: 30, mult: 0.9, el: "fire", st: BURN(0.1, 1.5), tint: 0xff8a2a, dust: 0xff9a40, recT: 0.8 }) },
        drum: {
          w: () => (pals().length ? 1.8 : 0), cd: [8, 11], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 0.8, anim: "drum", col: 0xffb040 }))) return;
            K.A.sound("buff", 0.5);
            e.host.fx.anim("ring", e.cx, e.body.y - 10, { scale: 2.2, tint: 0xffb040 });
            for (const q of pals()) (q._rallyT = 5), e.host.fx.burst("glow", q.cx, q.cy, 8, 0xffb040);
            yield 0.3;
          },
        },
        heal: {
          w: () => (pals().some((q) => q.hp < q.maxHp * 0.6) ? 2 : 0), cd: [7, 9], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 1, anim: "drum", col: 0x90ff90 }))) return;
            for (const q of pals()) (q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.25)), e.host.fx.burst("glow", q.cx, q.cy, 8, 0x90ff90);
            yield 0.3;
          },
        },
      },
      react: { close: "hopBack" }, closeD: 60,
      *low(K) {
        yield* K.summon({ id: "gm_goblin", n: 2, max: 2, anim: "drum", tele: 0.8, col: 0xffb040, dx: 40 });
        yield* K.hopBack(240);
      },
    });
  },
});

// ════ 굴파기 두더지 ════ 매복 — 낌새 읽기
//   파고들어 솟구치기: 땅속으로 → 내 발밑 흙이 들썩(0.45) → 솟음 0.12 → 착지 빈틈 0.6 · 흙 뿌리기 0.35/—/0.5 (가까이 맞으면 시야 좁아짐)
//   발톱 0.32/0.12/0.5 · 땅굴 가시 셋 0.55/0.12×3/0.55 · 반응: 붙으면 땅으로 숨어 옆에서 나옴 · 30%: 세 번 연달아 솟구침 → 1.5초 헐떡
register("gm_mole", {
  ...pxMole, speed: 70, sight: 230, atkMul: 1,
  damage(e, dmg) {
    return e.fz?.mem.under ? dmg * 0.2 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    // 땅속으로 들어가 목표(플레이어 발밑 또는 옆)까지 → 낌새 → 솟음
    function* emerge(K, side = 0, tell = 0.45) {
      K.A.stop(1);
      yield K.A.once("burrow");
      M.under = 1;
      K.A.sound("thud", 0.3);
      for (let t = 0; t < 2.4 && Math.abs(K.A.dx + side) > 10; t += DT) {
        K.A.play("under");
        K.A.walk(Math.sign(K.A.dx + side) || 1, e.speed * 1.6, { climb: !1 });
        Math.random() < 0.2 && K.A.burst("dust", 0, -1, 1, 0x8a6a40);
        yield 0;
      }
      K.A.stop(1);
      K.A.tele(tell);
      for (let t = 0; t < tell; t += DT) (Math.random() < 0.35 && e.host.fx.burst("chunk", e.cx + (Math.random() - 0.5) * 18, groundY(e, e.cx) - 1, 1, 0x7a5a3a), yield 0);
      M.under = 0;
      K.A.once("rise");
      e.body.vy = -260;
      K.A.sound("punch", 0.5);
      e.host.fx.burst("chunk", e.cx, e.body.y - 4, 8, 0x7a5a3a);
      let hit = !1;
      for (let t = 0; t < 0.12; t += DT) (!hit && e.playerInRect(e.cx - 18, e.body.y - 30, 36, 30) && ((hit = !0), e.hit(1.15, !0, "earth", void 0, 1.2))), yield 0;
      for (let t = 0; t < 1 && !K.A.ground; t += DT) yield 0;
      K.A.play("idle");
      yield 0.6;
    }
    yield* duel(e, A, {
      keep: [0, 36], seen: "wind", seenSound: "warn", idle: { speed: 18 },
      moves: {
        emerge: { w: (c) => (c.d > 60 && c.ay < 60 ? 2.4 : 0), cd: [3, 4.5], run: (K) => emerge(K) },
        dirt: {
          w: (c) => (c.d > 50 && c.d < 170 ? 1.6 : 0), cd: [3, 4.5], kind: "ranged",
          run: (K) => K.toss({ tele: 0.35, wind: "dirt", atk: "dirt", sprite: "p_rock", g: 500, ox: 10, oy: 8, n: 3, gap: 0.1, spread: 40, mult: 0.35, scale: 0.7, chunk: 0x7a5a3a, foes: !1, onLand: (x, y) => (e.host.fx.burst("dust", x, y, 4, 0x8a6a40), Math.hypot(A.p.cx - x, A.p.body.y - y) < 30 && A.blind(1)), recT: 0.5 }),
        },
        claw: { w: (c) => (c.d < 42 && c.ay < 24 ? 2.4 : 0), cd: [1, 1.6], run: (K) => K.strike({ tele: 0.32, fw: 22, fh: 18, dash: 140, mult: 1, knock: 0.8, fx: "slash", tint: 0xe8d8c0, recT: 0.5 }) },
        tunnel: { w: (c) => (c.d > 70 && c.d < 200 ? 1.4 : 0), cd: [4, 5.5], run: (K) => K.spike({ tele: 0.55, wind: "dirt", atk: "atk", n: 3, gap: 30, step: 0.14, h: 22, mult: 0.9, recT: 0.55 }) },
        dodgeDig: { w: () => 0, cd: [4, 6], run: (K) => emerge(K, 80 * (Math.random() < 0.5 ? 1 : -1), 0.5) },
      },
      react: { close: "dodgeDig", spam: "dodgeDig" }, closeD: 30, reactCd: [4, 6],
      *low(K) {
        for (let k = 0; k < 3; k++) yield* emerge(K, 0, k ? 0.4 : 0.45);
        K.A.play("idle");
        yield 1.5;
      },
    });
  },
});
