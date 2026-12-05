// 유리정원 몬스터 12종 행동 (그림은 px_gb.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-11, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_gb.js";
import { DT, POIS, STUN, BLEED, CHILL, groundY, hop, dirTo, used, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

const SHARD = 0xd8c8ff, GLASSC = 0xc8e8f0;
// 한 번 맞히는 판정 창 (기본 0.12초)
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 유리 파편이 양옆 위로 튄다
const shards = (A, x, y, n = 4, sp = 200) => {
  for (let k = 0; k < n; k++) {
    const a = -Math.PI / 2 + (k - (n - 1) / 2) * 0.42;
    A.shoot({ sprite: "p_icicle", speed: 0, gravity: 520, life: 2, radius: 4 }, x, y - 10, 0, 0.5, { el: "phys", opts: { vx: Math.cos(a) * sp, vy: Math.sin(a) * 260 - 60, scale: 0.8 } });
  }
};

// ════ 수정껍질 달팽이 ════ 버티기 — 껍질 뒤를 노려라
//   ★껍질 막기: 앞에서 치면 껍질에 숨어 막음(등 뒤는 뚫림) 1~1.6초 · 결정 가시 내지르기 0.45/0.12/0.6 (출혈) · 결정 뱉기 0.45/—/0.6
//   ★껍질 회전: 숨은 채 제자리 돌며 둘레 가시 0.5/0.1 · 반응: 3타 연속이면 숨기 · 30%: 껍질이 깨져 막기 없음, 빨라짐
register("gb_snail", {
  ...X.pxSnail, speed: 22, sight: 180, atkMul: 1, heavy: 0.6,
  blocks(e, S) {
    const M = e.fz?.mem;
    return !!M && !M.broken && e.host.time.now < (M.shellT ?? 0) && S.dir === -e.facing && !S.pierceShield;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const hide = function* (K, t = 1.2) { M.shellT = e.host.time.now + t * 1000; K.A.stop(1), K.A.play("hide"), K.A.sound("block", 0.4); yield t; };
    yield* duel(e, A, {
      keep: [0, 30], seen: "wind", idle: { speed: 10, range: 40 },
      moves: {
        spike: { w: (c) => (c.d < 44 && c.ay < 22 ? 2.4 : 0), cd: [1.6, 2.4], run: (K) => K.strike({ tele: 0.45, dash: 60, fw: 30, fh: 20, mult: 1, st: BLEED(0.1, 2), fx: "slash", tint: SHARD, recT: 0.6 }) },
        spit: { w: (c) => (c.d > 50 && c.d < 180 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_icicle", speed: 200, mult: 0.5, tint: SHARD, scale: 0.7, oy: 10, recT: 0.6 }) },
        spin: { w: (c) => (!M.broken && c.d < 50 ? 1.2 : 0), cd: [4, 5], *run(K) { M.shellT = e.host.time.now + 1000; yield* K.area({ tele: 0.5, wind: "hide", atk: "hide", r: 36, h: 24, mult: 0.8, st: BLEED(0.08, 2), tint: SHARD, dust: GLASSC, recT: 0.5 }); } },
        hide: { w: (c) => (!M.broken && c.pAtk && c.d < 40 ? 1.4 : 0), cd: [2.5, 4], run: (K) => hide(K, 1 + Math.random() * 0.6) },
      },
      react: { spam: "hide" }, reactCd: [3, 4],
      *low(K) { M.broken = 1, M.shellT = 0, (e.speed *= 1.6); K.A.play("hurt"), K.A.sound("breakHit", 0.7); e.host.fx.burst("chunk", e.cx, e.cy, 10, SHARD); yield 0.6; },
    });
  },
});

// ════ 정원 자동인형 ════ 근접 — 가위 두 번을 읽어라
//   ★전지가위 두 번: 0.4/0.12 → 0.3/0.12/0.6 · 물뿌리개: 미끄러운 물웅덩이(느려짐) 0.45 · ★울타리 다듬기: 앞으로 걸으며 가위질 셋 0.5/0.1×3/0.7
//   삽 내려찍기 0.55/0.1/0.8 · 반응: 등 뒤엔 가위 뒤로 · 30%: 태엽이 빨라져 가위 네 번
register("gb_gardener", {
  ...X.pxGardener, speed: 58, sight: 220, atkMul: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const snip = (K, tl, last) => K.strike({ tele: tl, dash: 90, fw: 28, fh: 22, mult: 0.7, st: BLEED(0.06, 1.5), fx: "slash", tint: GLASSC, recT: last ? 0.6 : 0.03 });
    yield* duel(e, A, {
      keep: [0, 34], seen: "wind", idle: { speed: 20 },
      moves: {
        snip: { w: (c) => (c.d < 44 && c.ay < 24 ? 2.4 : 0), cd: [1.8, 2.6], *run(K) { const n = M.fast ? 4 : 2; for (let k = 0; k < n; k++) yield* snip(K, k ? 0.32 : 0.4, k === n - 1); } },
        spray: {
          w: (c) => (c.d > 50 && c.d < 200 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged",
          run: (K) => K.toss({ tele: 0.45, wind: "spray", atk: "spray", sprite: "sl_glob", g: 420, mult: 0.3, el: "ice", tint: 0x80c8ff, scale: 0.8, foes: !1, recT: 0.5, onLand: (x) => K.A.zone(x, groundY(e, x), 46, 3.5, 0.02, { el: "ice", st: CHILL(0.4, 1.2), kind: "ice" }) }),
        },
        hedge: {
          w: (c) => (c.d < 100 && c.ay < 24 ? 1.2 : 0), cd: [4.5, 5.5],
          *run(K) {
            K.A.face(), K.A.tele(0.5);
            yield K.A.once("wind");
            for (let k = 0; k < 3; k++) {
              K.A.once("atk"), K.A.sound("swing", 0.4), (e.body.vx = e.facing * 120);
              yield* window(e, () => [e.facing > 0 ? e.cx : e.cx - 30, e.body.y - 24, 30, 24], () => e.hit(0.5, !0, "phys", BLEED(0.05, 1.5), 0.4), 0.1);
              yield 0.12;
            }
            K.A.play("rec");
            yield 0.7;
          },
        },
        shovel: { w: (c) => (c.d < 50 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.55, r: 30, fwd: 22, h: 24, mult: 1.1, tint: 0xc8b090, dust: 0x8a7050, recT: 0.8 }) },
        back: { w: () => 0, cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.36, fw: 28, fh: 22, mult: 0.8, fx: "slash", tint: GLASSC, recT: 0.5 }) },
      },
      react: { behind: "back" },
      *low(K) { M.fast = 1, (e.speed *= 1.3); K.A.sound("warn", 0.5); yield 0.3; },
    });
  },
});

// ════ 가시 화분 ════ 원거리(고정) — 부채 사이로
//   수정 가시 세 발 부채 0.45/—/0.6 (출혈) · ★움츠리기: 붙으면 화분 속으로 숨음(0.4배) · ★뿌리 가시: 내 발밑에서 가시 솟음 0.55/0.1
//   흙 튀기기(둘레) 0.4/0.1/0.5 · 30%: 가시 다섯 발 둘 연달아
register("gb_pot", {
  ...X.pxPot, speed: 0, sight: 260, atkMul: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.duckT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const fan = (K, n = 3, o = {}) => K.volley({ tele: 0.45, sprite: "p_thorn", fan: n, spread: 0.26, speed: 210, mult: 0.6, oy: 26, st: BLEED(0.06, 2), recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [0, 9999], seen: "wind",
      moves: {
        fan: { w: (c) => (c.d < 260 ? 2.2 : 0), cd: [2, 3], kind: "ranged", run: (K) => fan(K) },
        root: { w: (c) => (c.d > 40 && c.d < 220 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => K.spike({ tele: 0.55, h: 26, w: 16, mult: 0.8, st: BLEED(0.06, 2), col: [0x201030, 0x6050a0, 0xa090e0, 0xe8e0ff], tell: "glow", tellC: SHARD, recT: 0.5 }) },
        dirt: { w: (c) => (c.d < 50 ? 1.6 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.4, r: 40, h: 30, mult: 0.6, knock: 1.4, tint: 0xc8b090, dust: 0x8a7050, recT: 0.5 }) },
        duck: { w: () => 0, cd: [3, 4], *run(K) { M.duckT = e.host.time.now + 1200; K.A.play("duck"), K.A.sound("block", 0.3); yield 1.2; } },
      },
      react: { close: "duck" }, closeD: 30, reactCd: [3, 4],
      *low(K) { yield* fan(K, 5, { recT: 0.1 }); yield* fan(K, 5, { tele: 0.4, spread: 0.2 }); },
    });
  },
});

// ════ [정예] 온실 유리 골렘 ════ 버티기 거구 — 금 간 곳을 노려라
//   두 팔 내려찍기 0.6/0.1/0.9 (파편이 양옆 위로) · 수정 덩이 던지기 0.4/—/0.8 · ★유리 비: 온실 천장을 쳐서 내 둘레로 유리가 쏟아짐 0.7 · 휘두르기 0.5/0.12/0.8
//   ★빛 굴절: 몸을 빛나게 해 1.2초 눈부심 둘레 + 반사(투사체 되튕김) · 몸통 박치기 0.55/0.7/1.0
//   반응 2: 등 뒤엔 휘두르기 · 시전엔 빛 굴절 · 자세(50%): ★금이 가 사나워짐 — 예고 짧아지고 파편이 여섯, 덩이 둘 · 30%: 내려찍기 셋 → 2초 숨참(1.4배)
register("gb_golem", {
  ...X.pxGolem, speed: 36, sight: 260, atkMul: 1.6, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.openT ?? 0) ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const slam = (K, o = {}) => K.area({ tele: M.rage ? 0.45 : 0.6, r: 50, fwd: 16, h: 30, mult: 1.4, shake: 3, tint: GLASSC, dust: 0xc8c0e0, recT: 0.9, after: function* (hit, x, y) { shards(K.A, x, y, M.rage ? 6 : 4); }, ...o });
    yield* duel(e, A, {
      keep: [0, 46], seen: "wind", seenSound: "bossRoar", idle: { speed: 12, range: 50 },
      moves: {
        slam: { w: (c) => (c.d < 60 && c.ay < 40 ? 2.4 : 0), cd: [2.2, 3], run: (K) => slam(K) },
        throw: { w: (c) => (c.d > 80 && c.d < 300 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.4, wind: "throw", atk: "throw", sprite: "p_bigrock", mult: 1.1, oy: 46, ox: 10, scale: 1.2, tint: SHARD, n: M.rage ? 2 : 1, gap: 0.2, spread: 50, foes: !1, recT: 0.8 }) },
        rain: {
          w: (c) => (c.d < 220 ? 1.2 : 0), cd: [6, 8],
          *run(K) {
            K.A.stop(1), K.A.tele(0.7), K.A.play("wind");
            const xs = [-50, -20, 10, 40].map((d) => K.A.p.cx + d + Math.random() * 10);
            for (let t = 0; t < 0.7; t += DT) (Math.random() < 0.4 && e.host.fx.burst("glow", xs[Math.floor(Math.random() * 4)], K.A.p.body.y - 170, 1, GLASSC), yield 0);
            K.A.once("atk"), K.A.shake(2), K.A.sound("breakHit", 0.6);
            for (const x of xs) (K.A.shoot({ sprite: "p_icicle", speed: 40, gravity: 900, life: 1.4, radius: 5 }, x, K.A.p.body.y - 170, Math.PI / 2, 0.5), yield 0.1);
            K.A.play("rec");
            yield 0.7;
          },
        },
        swing: { w: (c) => (c.d < 70 && c.ay < 40 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.5, fw: 50, fh: 34, mult: 1.2, knock: 1.8, fx: "heavy", tint: GLASSC, recT: 0.8 }) },
        glare: {
          w: (c) => (c.d < 130 ? 0.8 : 0), cd: [6, 8],
          *run(K) {
            K.A.stop(1), K.A.tele(0.45), K.A.play("wind");
            yield 0.45;
            K.A.sound("magic", 0.6);
            for (let t = 0; t < 1.2; t += DT) {
              Math.random() < 0.5 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 50, e.cy + (Math.random() - 0.5) * 60, 1, 0xffffff);
              for (const q of e.host.projectiles.list) q.active && q.owner !== "enemy" && Math.hypot(q.x - e.cx, q.y - e.cy) < 50 && ((q.vx = -(q.vx ?? 0)), (q.vy = -(q.vy ?? 0)), (q.owner = "enemy"));
              yield 0;
            }
            yield* window(e, () => [e.cx - 90, e.cy - 70, 180, 140], () => K.A.blind(1.2));
            yield 0.4;
          },
        },
        ram: { w: (c) => (c.d > 60 && c.d < 200 && c.ay < 30 ? 1.2 : 0), cd: [4, 5], run: (K) => K.rush({ tele: 0.55, v: 240, dur: 0.7, mult: 1.3, knock: 2, fw: 30, fh: 40, recT: 1 }) },
        turn: { w: () => 0, cd: [2.2, 3], run: (K) => K.strike({ tele: 0.42, fw: 44, fh: 34, mult: 1, knock: 1.6, recT: 0.6 }) },
      },
      react: { behind: "turn", cast: "glare" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.rage = 1; K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.cy, 14, SHARD); yield 0.8; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* slam(K, { tele: k ? 0.42 : 0.55, recT: k < 2 ? 0.15 : 0.2 });
        M.openT = e.host.time.now + 2000;
        K.A.play("rec");
        yield 2;
      },
    });
  },
});

// ════ 수정 날개 나방 ════ 비행 — 머리 위를 읽어라
//   ★빛가루: 머리 위로 와서 뿌림(맞으면 잠깐 굳음) 0.5/0.8/0.6 → 물러남 · 날개 수정 탄 둘 0.45/—/0.5 · 스치기 0.34/0.5/0.4
//   ★거울 날개: 날개를 펴 1초 투사체를 튕겨냄 · 반응: 붙으면 위로 · 시전엔 거울 날개 · 30%: 빛가루가 둘레 넓게
register("gb_moth", {
  ...X.pxMoth, speed: 70, sight: 260, atkMul: 0.8, altCap: 130,
  *brain(e, A) {
    const M = e.fz.mem;
    const dust = function* (K, w = 44) {
      for (let t = 0; t < 0.6; t += DT) (K.A.play("move"), K.A.flyTo(K.A.p.cx, K.A.p.body.y - 90, e.speed * 1.6), yield 0);
      K.A.tele(0.5), K.A.play("wind");
      for (let t = 0; t < 0.5; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, yield 0);
      K.A.once("atk"), K.A.sound("magic", 0.4);
      let hit = !1;
      for (let t = 0; t < 0.8; t += DT) (e.body.vx *= 0.9, e.body.vy *= 0.9, Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * w * 2, e.cy + Math.random() * 90, 1, 0xf0e8ff), !hit && t > 0.15 && e.playerInRect(e.cx - w, e.cy, w * 2, 100) && ((hit = !0), e.hit(0.4, !1, "arcane", STUN(0.6), 0)), yield 0);
      yield* K.hopBack();
      yield 0.4;
    };
    yield* duel(e, A, {
      fly: !0, keep: [100, 150], alt: 70, seen: "wind", idle: { rx: 40, ry: 12, speed: 30 },
      moves: {
        dust: { w: (c) => (c.d < 220 ? 2 : 0), cd: [3.5, 4.5], run: (K) => dust(K, M.wide ? 80 : 44) },
        shards: { w: (c) => (c.d < 240 ? 1.6 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_icicle", n: 2, gaps: [0.22], speed: 230, mult: 0.45, tint: SHARD, scale: 0.7, recT: 0.5 }) },
        graze: { w: (c) => (c.d < 180 ? 1.2 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.34, v: 280, mult: 0.6 }) },
        mirror: {
          w: () => 0, cd: [4, 5], kind: "ranged",
          *run(K) {
            K.A.play("wind"), K.A.sound("block", 0.4);
            for (let t = 0; t < 1; t += DT) {
              e.body.vx *= 0.9, e.body.vy *= 0.9;
              for (const q of e.host.projectiles.list) q.active && q.owner !== "enemy" && Math.hypot(q.x - e.cx, q.y - e.cy) < 40 && ((q.vx = -(q.vx ?? 0)), (q.vy = -(q.vy ?? 0)), (q.owner = "enemy"), e.host.fx.burst("glow", q.x, q.y, 4, 0xffffff));
              yield 0;
            }
          },
        },
      },
      react: { close: "hopBack", cast: "mirror" }, closeD: 30,
      *low(K) { M.wide = 1; yield* dust(K, 80); },
    });
  },
});

// ════ 유리 벌 ════ 비행(무리) — 급강하를 읽어라
//   ★침 급강하: 독침을 앞세워 내리꽂음 0.4/—/0.8 (빗나가면 침이 박혀 잠깐 멈춤) · 침 쏘기 0.4/—/0.5 · 맴돌며 스치기 0.34/0.5/0.4
//   ★윙윙 신호: 맞으면 둘레 벌들이 빨라짐 · 반응: 붙으면 위로 · 30%: 마지막 침(크게) 후 떨어짐
register("gb_bee", {
  ...X.pxBee, speed: 120, sight: 260, atkMul: 0.8, altCap: 120,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [70, 110], alt: 60, seen: "wind", idle: { rx: 40, ry: 12, speed: 50 },
      moves: {
        dive: { w: (c) => (c.d < 180 ? 2.4 : 0), cd: [2, 3], run: (K) => K.plunge({ tele: 0.4, v: 380, mult: 0.8, st: POIS(0.1, 2.5), stuckT: 0.8 }) },
        sting: { w: (c) => (c.d < 220 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_thorn", speed: 260, mult: 0.4, st: POIS(0.08, 2), tint: 0xf8e070, scale: 0.6, recT: 0.5 }) },
        graze: { w: (c) => (c.d < 160 ? 1.2 : 0), cd: [2.6, 3.4], run: (K) => K.strafe({ tele: 0.34, v: 320, mult: 0.5 }) },
        buzz: { w: () => 0, cd: [4, 5], kind: "ranged", *run(K) { K.A.sound("warn", 0.3); for (const q of allies(e, 200)) (q._rallyT = 3), e.host.fx.burst("glow", q.cx, q.cy, 3, 0xf8e070); yield 0.3; } },
      },
      react: { close: "hopBack", spam: "buzz" }, closeD: 28,
      *low(K) {
        yield* K.plunge({ tele: 0.5, v: 420, mult: 1.3, st: POIS(0.14, 3), stuckT: 0.2 });
        K.A.play("hurt");
        for (let t = 0; t < 1.5; t += DT) (e.body.vx *= 0.9, (e.body.vy = 80), yield 0);
      },
    });
  },
});

// ════ 유리 덩굴 ════ 매복(고정) — 사거리 끝에서
//   땅속에 잎만 내놓고 숨음(0.4배) · ★긴 채찍: 넉넉한 사거리 0.45/0.12/0.6 · 휘감아 당기기 0.5/0.12/0.6 · ★유리 가시 솟기: 앞으로 셋 0.5
//   반응: 같은 공격 3번이면 땅속으로 숨었다 다시 솟음 · 30%: 채찍 세 번 휘몰아치기
register("gb_vine", {
  ...X.pxVine, speed: 0, sight: 140, atkMul: 1.1,
  damage(e, dmg) {
    return e.fz?.mem.hidden ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const whip = (K, o = {}) => K.strike({ tele: 0.45, fw: 90, fh: 20, mult: 1, knock: 1, fx: "slash", tint: GLASSC, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [0, 9999], hide: !0, seen: "rise", seenSound: "thud",
      moves: {
        whip: { w: (c) => (c.d < 100 && c.ay < 30 ? 2.4 : 0), cd: [1.8, 2.6], run: (K) => whip(K) },
        pull: { w: (c) => (c.d > 40 && c.d < 110 && c.ay < 30 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => whip(K, { tele: 0.5, mult: 0.5, knock: 0, onHit: () => (A.p.body.vx = -e.facing * 380) }) },
        spikes: { w: (c) => (c.d > 30 && c.d < 160 && c.ay < 30 ? 1.2 : 0), cd: [4, 5], run: (K) => K.spike({ tele: 0.5, n: 3, gap: 28, h: 24, w: 14, mult: 0.7, col: [0x103020, 0x3a8a6a, 0x90e0c0, 0xe0fff0], tell: "glow", tellC: GLASSC, recT: 0.6 }) },
        burrow: {
          w: () => 0, cd: [4, 5],
          *run(K) { M.hidden = 1; K.A.play("hide"), K.A.sound("thud", 0.3); yield 1; M.hidden = 0; yield K.A.once("rise") * 0.6; yield* whip(K, { tele: 0.36 }); },
        },
      },
      react: { spam: "burrow" }, reactCd: [3.5, 4.5],
      *low(K) { for (let k = 0; k < 3; k++) yield* whip(K, { tele: k ? 0.32 : 0.45, recT: k < 2 ? 0.08 : 0.7 }); },
    });
  },
});

// ════ [정예] 거대 파리지옥 ════ 고정 거구 — 입을 읽어라
//   ★덥석 물기: 앞으로 뻗어 물면 묶임 0.55/0.12/0.8 · 씨앗 뱉기 셋 0.35/—/0.6 (독) · 덩굴 졸개 부르기 0.8 끊김 · ★달콤한 꿀: 앞에 꿀웅덩이 — 밟으면 끌려옴
//   뿌리 휘두르기(양옆) 0.5/0.12/0.6 · 소화액 토하기(앞 웅덩이) 0.6
//   반응 2: 붙으면 뿌리 휘두르기 · 시전엔 씨앗 · 자세(50%): ★두 번째 입이 열려 물기가 둘 · 30%: 연달아 물기 셋 → 2초 숨참(1.4배)
register("gb_flytrap", {
  ...X.pxFlytrap, speed: 0, sight: 280, atkMul: 1.6, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.openT ?? 0) ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const bite = (K, o = {}) => K.strike({ tele: 0.55, fw: 60, fh: 36, mult: 1.5, st: STUN(0.7), knock: 0.4, fx: "heavy", tint: 0xf0a0a0, sound: "punch", recT: 0.8, ...o });
    yield* duel(e, A, {
      keep: [0, 9999], seen: "wind", seenSound: "bossRoar",
      moves: {
        bite: { w: (c) => (c.d < 80 && c.ay < 50 ? 2.4 : 0), cd: [2, 2.8], *run(K) { yield* bite(K, M.two ? { recT: 0.08 } : {}); M.two && (yield* bite(K, { tele: 0.4, fw: 50 })); } },
        spit: { w: (c) => (c.d < 300 ? 1.8 : 0), cd: [2.8, 3.6], kind: "ranged", run: (K) => K.toss({ tele: 0.35, wind: "spit", atk: "spit", sprite: "sl_glob", n: 3, gap: 0.14, spread: 50, mult: 0.7, el: "poison", st: POIS(0.12, 3), ox: 30, oy: 40, scale: 0.9, foes: !1, recT: 0.6 }) },
        call: { w: () => (e.hp < e.maxHp * 0.8 ? 1 : 0), cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "spit", col: 0xa0e0a0 }))) return; yield* K.summon({ id: "gb_vine", n: 2, max: 2, dx: 40, anim: "spit", col: 0xa0e0a0, tele: 0 }); } },
        honey: {
          w: (c) => (c.d > 90 && c.d < 260 ? 1.2 : 0), cd: [6, 8], kind: "ranged",
          *run(K) {
            K.A.tele(0.5), K.A.play("spit");
            yield 0.5;
            const x = e.cx + e.facing * 70, gy = groundY(e, x);
            e.host.fx.burst("glow", x, gy - 4, 10, 0xffc040), K.A.sound("blub", 0.5);
            for (let t = 0; t < 3; t += DT) {
              Math.random() < 0.1 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 50, gy - 3, 1, 0xffc040);
              const p = K.A.p;
              Math.abs(p.cx - x) < 30 && Math.abs(p.body.y - gy) < 14 && !(p.iframes > 0) && (p.body.vx += Math.sign(e.cx - p.cx) * 600 * DT);
              yield 0;
            }
          },
        },
        roots: { w: (c) => (c.d < 70 ? 1.4 : 0), cd: [2.6, 3.4], run: (K) => K.strike({ tele: 0.5, fw: 70, fh: 22, back: -70, mult: 1, knock: 1.8, recT: 0.6 }) },
        acid: { w: (c) => (c.d < 140 ? 1 : 0), cd: [5, 6.5], run: (K) => K.toss({ tele: 0.6, wind: "spit", atk: "spit", sprite: "sl_glob", g: 500, mult: 0.4, el: "poison", scale: 1.4, foes: !1, recT: 0.6, onLand: (x) => K.A.zone(x, groundY(e, x), 60, 3, 0.1, { el: "poison", st: POIS(0.14, 2), kind: "slime" }) }) },
      },
      react: { close: "roots", cast: "spit" }, closeD: 40, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.two = 1; K.A.play("wind"), K.A.sound("bossRoar", 0.5); e.host.fx.burst("glow", e.cx, e.cy, 12, 0xf0a0a0); yield 0.8; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* bite(K, { tele: k ? 0.42 : 0.55, recT: k < 2 ? 0.1 : 0.2 });
        M.openT = e.host.time.now + 2000;
        K.A.play("rec");
        yield 2;
      },
    });
  },
});

// ════ 프리즘 정령 ════ 원거리(비행) — 마지막 한 발을 읽어라
//   ★세 갈래 빛살 + 겨눈 한 발: 0.55/—/0.6 · ★빛 갈라짐: 빛줄기가 땅에서 셋으로 갈라짐 0.5/0.1 · 반사 방패 1초 · 무지개 고리 0.5/0.1/0.6
//   반응: 붙으면 뒤로 · 30%: 빛살을 다섯 갈래로
register("gb_prism", {
  ...X.pxPrism, speed: 50, sight: 300, atkMul: 0.9, altCap: 120,
  *brain(e, A) {
    const M = e.fz.mem;
    const rays = function* (K) {
      yield* K.volley({ tele: 0.55, sprite: "p_orb", fan: M.five ? 5 : 3, spread: 0.3, speed: 190, mult: 0.6, el: "arcane", oy: 22, scale: 0.85, recT: 0.15 });
      yield* K.volley({ tele: 0.35, sprite: "p_orb", speed: 260, mult: 0.7, el: "arcane", oy: 22, recT: 0.6 });
    };
    yield* duel(e, A, {
      fly: !0, keep: [130, 180], alt: 60, seen: "wind", idle: { rx: 24, ry: 8, speed: 24 },
      moves: {
        rays: { w: (c) => (c.d < 300 ? 2.2 : 0), cd: [2.6, 3.4], kind: "ranged", run: rays },
        split: { w: (c) => (c.d < 260 ? 1.4 : 0), cd: [4, 5], run: (K) => K.spike({ tele: 0.5, n: 3, gap: 30, h: 40, w: 12, mult: 0.6, el: "arcane", col: [0x301040, 0xa040ff, 0x40c0ff, 0xffffff], tell: "glow", tellC: 0xd0a0ff, recT: 0.6 }) },
        ring: { w: (c) => (c.d < 90 ? 1.4 : 0), cd: [4, 5], run: (K) => K.area({ tele: 0.5, r: 56, h: 60, mult: 0.6, el: "arcane", tint: 0xd0a0ff, dust: 0xffffff, recT: 0.6 }) },
      },
      react: { close: "hopBack" }, closeD: 60,
      *low(K) { M.five = 1; yield* rays(K); },
    });
  },
});

// ════ 벌새 떼 ════ 사냥꾼(비행) — 연타 뒤 빈틈
//   ★부리 연타: 휙 다가와 세 번 찌르고 빠짐 0.32/0.08×3/0.5 (출혈) · 맴돌며 스치기 0.3/0.5/0.4 · ★잔상: 맞으면 잔상을 남기고 뒤로 순간이동
//   꿀 침 0.36/—/0.4 · 30%: 둘레를 빙빙 돌다 등 뒤에서 연타
register("gb_hummer", {
  ...X.pxHummer, speed: 170, sight: 280, atkMul: 0.7, altCap: 110,
  *brain(e, A) {
    const peck = function* (K) {
      for (let t = 0; t < 0.3; t += DT) (K.A.flyTo(K.A.p.cx - dirTo(K.A) * 20, K.A.p.body.y - 18, e.speed * 1.4), yield 0);
      K.A.face(), K.A.tele(0.32), K.A.play("wind");
      for (let t = 0; t < 0.32; t += DT) (e.body.vx *= 0.7, e.body.vy *= 0.7, yield 0);
      K.A.play("atk");
      for (let k = 0; k < 3; k++) (yield* window(e, () => [e.facing > 0 ? e.cx : e.cx - 22, e.body.y - 16, 22, 18], () => e.hit(0.35, !0, "phys", BLEED(0.05, 1.5), 0.1), 0.05), K.A.sound("punch", 0.2), yield 0.05);
      yield* K.hopBack();
      yield 0.5;
    };
    yield* duel(e, A, {
      fly: !0, keep: [70, 110], alt: 40, seen: "wind", idle: { rx: 60, ry: 16, speed: 80 },
      moves: {
        peck: { w: (c) => (c.d < 180 ? 2.4 : 0), cd: [2, 2.8], run: peck },
        graze: { w: (c) => (c.d < 180 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.strafe({ tele: 0.3, v: 380, mult: 0.5, st: BLEED(0.04, 1.5) }) },
        nectar: { w: (c) => (c.d < 220 ? 1 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.36, sprite: "sl_glob", speed: 240, mult: 0.35, tint: 0xffc040, scale: 0.5, recT: 0.4 }) },
        blink: {
          w: () => 0, cd: [3, 4], kind: "ranged",
          *run(K) {
            e.host.fx.burst("glow", e.cx, e.cy, 8, 0x80ffd0), K.A.sound("dash", 0.3);
            e.body.x += -dirTo(K.A) * 90, e.body.y -= 20;
            e.host.fx.burst("glow", e.cx, e.cy, 6, 0x80ffd0);
            yield 0.3;
          },
        },
      },
      react: { spam: "blink" }, reactCd: [2.5, 3.5],
      *low(K) {
        for (let t = 0; t < 1; t += DT) (K.A.play("move"), K.A.flyTo(K.A.p.cx + Math.cos(t * 8) * 70, K.A.p.body.y - 30 + Math.sin(t * 8) * 30, e.speed * 1.5), yield 0);
        e.body.x = K.A.p.cx - (K.A.p.facing ?? 1) * 40;
        yield* peck(K);
      },
    });
  },
});

// ════ 파편 정령 ════ 원거리(비행) — 모일 때 쳐라
//   ★모았다 흩뿌리기: 조각을 모아 굳었다(1.0배) 여덟 방향 0.55/—/0.6, 흩어진 동안 0.5배 · 파편 셋 겨누기 0.45/—/0.5 · 날 조각 휘감기 0.45/0.6
//   반응: 붙으면 흩어져 뒤로 · 30%: 열여섯 방향 두 번
register("gb_shard", {
  ...X.pxShard, speed: 60, sight: 240, atkMul: 0.8, altCap: 120,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.scatterT ?? 0) ? dmg * 0.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const burst = function* (K, n = 8, tl = 0.55) {
      K.A.tele(tl);
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), e.body.vx *= 0.8, e.body.vy *= 0.8, yield 0);
      K.A.once("atk"), K.A.sound("breakHit", 0.4);
      for (let k = 0; k < n; k++) K.A.shoot({ sprite: "p_icicle", speed: 180, life: 1.4, radius: 4 }, e.cx, e.cy, (k / n) * Math.PI * 2, 0.55, { opts: { scale: 0.7 } });
      M.scatterT = e.host.time.now + 1500;
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [90, 140], alt: 40, seen: "wind", idle: { rx: 30, ry: 10, speed: 30 },
      moves: {
        burst: { w: (c) => (c.d < 200 ? 2 : 0), cd: [3, 4], run: (K) => burst(K) },
        aim: { w: (c) => (c.d < 240 ? 1.8 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_icicle", n: 3, gaps: [0.15], jitter: 0, speed: 240, mult: 0.4, tint: SHARD, scale: 0.7, recT: 0.5 }) },
        swirl: { w: (c) => (c.d < 140 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.strafe({ tele: 0.45, v: 280, mult: 0.6, st: BLEED(0.05, 1.5) }) },
      },
      react: { close: "hopBack" }, closeD: 40,
      *low(K) { yield* burst(K, 16, 0.6); yield* burst(K, 16, 0.45); },
    });
  },
});

// ════ [정예] 수정 공작 ════ 원거리 거구 — 부채를 읽어라
//   ★꼬리 부채: 수정 깃 다섯 0.5/—/0.6 · 날갯짓 돌풍(밀어냄) 0.45/0.5/0.6 · 부리 연타 둘 0.3/0.12/0.15/0.12/0.5 · ★눈알 무늬: 꼬리 눈알이 빛나 1초 뒤 겨눈 빛 다섯
//   깃 회오리(둘레 깃 여덟) 0.6 · 뛰어 발차기 0.45/착지/0.7
//   반응 2: 붙으면 돌풍 · 시전엔 눈알 · 자세(50%): ★꼬리가 활짝 — 부채가 둘, 눈알이 일곱 · 30%: 부채 셋 → 2초 숨참
register("gb_peacock", {
  ...X.pxPeacock, speed: 70, sight: 280, atkMul: 1.5,
  *brain(e, A) {
    const M = e.fz.mem;
    const fan = (K, o = {}) => K.volley({ tele: 0.5, wind: "fan", atk: "fan", sprite: "p_icicle", fan: 5, spread: 0.2, speed: 230, mult: 0.6, ox: -10, oy: 44, scale: 0.9, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [40, 80], seen: "fan", seenSound: "bossRoar", idle: { speed: 22, range: 60 },
      air: !0, moves: {
        fan: { w: (c) => (c.d < 280 ? 2 : 0), cd: [2.6, 3.4], kind: "ranged", *run(K) { yield* fan(K, M.full ? { recT: 0.1 } : {}); M.full && (yield* fan(K, { tele: 0.36, spread: 0.12 })); } },
        gust: {
          w: (c) => (c.d < 120 && c.ay < 40 ? 1.4 : 0), cd: [5, 7],
          *run(K) {
            K.A.face(), K.A.stop(1), K.A.tele(0.45, { bar: [e.cx + e.facing * 60, 120] });
            yield K.A.once("gust");
            K.A.sound("dash", 0.5);
            for (let t = 0; t < 0.5; t += DT) (!(K.A.p.iframes > 0) && e.playerInRect(e.cx + (e.facing > 0 ? 0 : -130), e.body.y - 50, 130, 50) && (K.A.p.body.vx = e.facing * 320), Math.random() < 0.3 && K.A.burst("dust", 20, -20, 1, 0xd8d0f0), yield 0);
            yield 0.6;
          },
        },
        peck: { w: (c) => (c.d < 46 && c.ay < 30 ? 2.2 : 0), cd: [1.6, 2.4], *run(K) { yield* K.strike({ tele: 0.32, dash: 140, fw: 26, fh: 24, mult: 0.9, fx: "slash", tint: SHARD, recT: 0.15 }); yield* K.strike({ tele: 0.32, dash: 100, fw: 26, fh: 24, mult: 0.9, fx: "slash", tint: SHARD, recT: 0.5 }); } },
        eyes: {
          w: (c) => (c.d < 260 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            const n = M.full ? 7 : 5;
            K.A.face(), K.A.stop(1), K.A.tele(1), K.A.play("fan"), K.A.sound("magic", 0.5);
            for (let t = 0; t < 1; t += DT) (Math.random() < 0.3 && e.host.fx.burst("glow", e.cx - e.facing * 10 + (Math.random() - 0.5) * 50, e.body.y - 40 - Math.random() * 30, 1, 0x60e0ff), yield 0);
            for (let k = 0; k < n; k++) {
              const ox = e.cx - e.facing * 10 + (k - (n - 1) / 2) * 10, oy = e.body.y - 50;
              K.A.shoot({ sprite: "p_orb", speed: 240, life: 1.6, radius: 4 }, ox, oy, Math.atan2(K.A.p.body.y - 12 - oy, K.A.p.cx - ox), 0.4, { el: "arcane", opts: { scale: 0.6, tint: 0x60e0ff } });
              yield 0.08;
            }
            yield 0.6;
          },
        },
        swirl: {
          w: (c) => (c.d < 100 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.stop(1), K.A.tele(0.6), K.A.play("fan");
            yield 0.6;
            K.A.sound("shoot", 0.6);
            for (let k = 0; k < 8; k++) K.A.shoot({ sprite: "p_icicle", speed: 200, life: 1.2, radius: 4 }, e.cx, e.body.y - 30, (k / 8) * Math.PI * 2, 0.5, { opts: { scale: 0.8 } });
            yield 0.6;
          },
        },
        kick: { w: (c) => (c.d > 40 && c.d < 150 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.pounce({ tele: 0.45, vy: 380, r: 26, mult: 1.1, recT: 0.7 }) },
      },
      react: { close: "gust", cast: "eyes" }, closeD: 34, reactCd: [5, 6],
      posture: { at: 0.5, *run(K) { M.full = 1; K.A.play("fan"), K.A.sound("bossRoar", 0.6); e.host.fx.burst("glow", e.cx, e.cy - 30, 16, 0x60e0ff); yield 0.9; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* fan(K, { tele: k ? 0.36 : 0.5, recT: k < 2 ? 0.1 : 0.2 });
        K.A.play("rec");
        yield 2;
      },
    });
  },
});
