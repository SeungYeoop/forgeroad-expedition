// 아이언베인 몬스터 12종 행동 (그림은 px_iv.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-8, 2026-12-05)
//   지하 입문 지역이라 예고를 넉넉히. 시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_iv.js";
import { DT, POIS, BURN, BLEED, STUN, hop, dirTo, groundY, used, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

// 한 번 맞히는 판정 창 (기본 0.12초)
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 땅속으로 파고들어 내 발밑까지 와서 솟음 (굴착기 · 웜). 땅속에선 거의 안 맞는다(M.under)
function* burrow(K, o = {}) {
  const { e, A, M } = K;
  A.stop(1);
  yield A.once(o.down ?? "burrow");
  M.under = 1;
  A.sound("thud", 0.6), A.shake(1.5);
  for (let t = 0; t < (o.dur ?? 2.2) && Math.abs(A.dx) > 12; t += DT) {
    A.play(o.under ?? "under");
    A.walk(dirTo(A), e.speed * (o.v ?? 2.2), { climb: !1 });
    Math.random() < 0.3 && e.host.fx.burst("chunk", e.cx, e.body.y - 2, 1, o.col ?? 0x6a6460);
    o.tick?.(t);
    yield 0;
  }
  A.stop(1);
  A.tele(o.tele ?? 0.5, { bar: [e.cx, 80] });
  for (let t = 0; t < (o.tele ?? 0.5); t += DT) (Math.random() < 0.5 && e.host.fx.burst("dust", e.cx + (Math.random() - 0.5) * 50, e.body.y - 2, 1, o.col ?? 0x6a6460), yield 0);
  M.under = 0;
  A.once(o.rise ?? "rise");
  A.sound("explosion", 0.6), A.shake(3);
  e.host.fx.burst("chunk", e.cx, e.body.y - 6, 14, o.col ?? 0x6a6460);
  const w = o.w ?? 40;
  yield* window(e, () => [e.cx - w, e.body.y - 56, w * 2, 56], () => (e.hit(o.mult ?? 1.5, !0, "earth", o.st, 1.4), (A.p.body.vy = -(o.up ?? 460))));
  o.after && (yield* o.after());
  A.play("rec");
  yield o.recT ?? 0.8;
}

// ════ 광석 쥐 떼 ════ 무리(돌격) — 흩어졌다 모인다
//   갉기 세 번 0.3/0.1×3/0.5 · ★흩어지기: 맞으면 사방으로 흩어졌다 0.8초 뒤 양쪽에서 다시 달려듦 · 덮치기 0.36/착지/0.5
//   ★광석 부스러기 차기: 뒷발로 돌가루를 차 올림 0.36/—/0.4 · 30%: 미친 듯 갉기 다섯 번
register("iv_rat", {
  ...X.pxRats, speed: 125, sight: 220, atkMul: 0.6,
  *brain(e, A) {
    const gnaw = function* (K, n = 3) {
      K.A.face(), K.A.tele(0.3);
      yield K.A.once("wind");
      K.A.play("atk");
      for (let k = 0; k < n; k++) {
        yield* window(e, () => [e.facing > 0 ? e.cx : e.cx - 20, e.body.y - 14, 20, 14], () => e.hit(0.35, !0, "phys", void 0, 0.1), 0.06);
        K.A.sound("punch", 0.2), K.A.burst("spark", 8, -4, 2, 0xd88a8a);
        e.body.vx = e.facing * 40;
        yield 0.06;
      }
      K.A.play("rec");
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [0, 24], seen: "wind", idle: { speed: 36, range: 70 },
      moves: {
        gnaw: { w: (c) => (c.d < 34 && c.ay < 16 ? 2.6 : 0), cd: [1.2, 1.8], run: (K) => gnaw(K) },
        pounce: { w: (c) => (c.d > 40 && c.d < 140 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.pounce({ tele: 0.36, vy: 300, r: 18, mult: 0.7, recT: 0.5 }) },
        kick: { w: (c) => (c.d < 80 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.toss({ tele: 0.36, sprite: "p_rock", g: 520, n: 3, gap: 0.04, spread: 40, mult: 0.25, scale: 0.4, foes: !1, recT: 0.4 }) },
        scatter: {
          w: () => 0, cd: [3, 4],
          *run(K) {
            const s = Math.random() < 0.5 ? -1 : 1;
            for (let t = 0; t < 0.5; t += DT) (K.A.play("move"), K.A.walk(s, e.speed * 1.2), yield 0);
            K.A.play("idle");
            yield 0.3;
            K.A.face();
            yield* K.rush({ tele: 0.45, v: 240, dur: 0.6, mult: 0.6, knock: 0.6, fw: 18, fh: 12, stun: !1, recT: 0.4 });
          },
        },
      },
      react: { spam: "scatter" }, reactCd: [3, 4],
      *low(K) { yield* gnaw(K, 5); },
    });
  },
});

// ════ 곡괭이 코볼트 ════ 근접 — 내려찍기를 읽어라
//   곡괭이 내려찍기 0.45/0.12/0.6 · 광석 던지기 0.35/—/0.5 · ★늦은 내려찍기: 머리 위로 든 채 0.3 더 버팀(구르기 유혹) · ★갱도 받침목 걷어차기: 앞에 돌 셋 떨어짐 0.5
//   반응: 등 뒤엔 곡괭이 뒤로 휘두름 · 30%: 곡괭이를 던지고 맨손으로 덤빔(빨라짐)
register("iv_kobold", {
  ...X.pxKobold, speed: 85, sight: 230, atkMul: 0.9,
  *brain(e, A) {
    const M = e.fz.mem;
    const pick = (K, o = {}) => K.strike({ tele: 0.45, fw: 24, fh: 26, dash: 100, mult: 1, knock: 0.9, fx: "heavy", tint: 0xd8d8e0, sound: "punch", recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [0, 34], seen: "wind", seenSound: "warn", idle: { speed: 22 },
      moves: {
        pick: { w: (c) => (c.d < 42 && c.ay < 26 ? 2.4 : 0), cd: [1.4, 2], run: (K) => pick(K, M.bare ? { fw: 18, mult: 0.7, tele: 0.34, recT: 0.4 } : {}) },
        late: { w: (c) => (!M.bare && c.d < 42 && c.ay < 26 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => pick(K, { late: 0.3 }) },
        throw: { w: (c) => (c.d > 70 && c.d < 240 ? 1.8 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.toss({ tele: 0.35, wind: "throw", atk: "throw", sprite: "p_rock", ox: -6, oy: 20, mult: 0.7, scale: 1.1, foes: !1, recT: 0.5 }) },
        prop: {
          w: (c) => (c.d > 40 && c.d < 160 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.face(), K.A.tele(0.5), K.A.play("wind");
            const xs = [0, 1, 2].map((k) => K.A.p.cx + (k - 1) * 28);
            for (const x of xs) e.host.fx.burst("dust", x, K.A.p.body.y - 140, 2, 0x8a8078);
            yield 0.5;
            K.A.once("atk"), K.A.sound("thud", 0.6);
            for (const x of xs) (K.A.shoot({ sprite: "p_rock", speed: 30, gravity: 900, life: 1.4, radius: 5 }, x, K.A.p.body.y - 140, Math.PI / 2, 0.5, { el: "earth" }), yield 0.12);
            yield 0.5;
          },
        },
        back: { w: () => 0, cd: [1.6, 2.4], run: (K) => pick(K, { tele: 0.36, dash: 0, recT: 0.5 }) },
      },
      react: { behind: "back" },
      *low(K) {
        yield* K.toss({ tele: 0.4, wind: "throw", atk: "throw", sprite: "p_rock", ox: -6, oy: 20, mult: 1, scale: 1.4, tint: 0x8a8a96, foes: !1, recT: 0.3 });
        M.bare = 1, e.speed *= 1.3;
      },
    });
  },
});

// ════ 램프 나방 ════ 비행 — 불씨를 피하라
//   불씨 몸통박치기 0.35/—/0.8 (화상) · 스치기 0.34/0.5/0.4 · ★불씨 가루: 날개를 털어 아래로 불씨 비 0.45/0.8/0.5
//   ★불빛 쫓기: 내가 불 기술을 쓰면 빨려 듦 · 반응: 붙으면 위로 · 30%: 몸에 불이 붙어 1.5초 둘레 화상 후 떨어져 버둥
register("iv_moth", {
  ...X.pxLampMoth, speed: 110, sight: 240, atkMul: 0.7, altCap: 120,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [50, 90], alt: 40, seen: "wind", idle: { rx: 40, ry: 16, speed: 40 },
      moves: {
        ram: { w: (c) => (c.d < 160 ? 2.4 : 0), cd: [1.8, 2.6], run: (K) => K.plunge({ tele: 0.35, v: 300, mult: 0.7, st: BURN(0.1, 2), el: "fire", stuckT: 0.8 }) },
        graze: { w: (c) => (c.d < 160 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.strafe({ tele: 0.34, v: 300, mult: 0.6, el: "fire", st: BURN(0.08, 1.5) }) },
        dust: {
          w: (c) => (c.d < 70 ? 1.6 : 0), cd: [3.5, 4.5],
          *run(K) {
            for (let t = 0; t < 0.3; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 80, e.speed * 1.2), yield 0);
            K.A.tele(0.45), K.A.play("wind");
            for (let t = 0; t < 0.45; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, Math.random() < 0.3 && e.host.fx.burst("spark", e.cx, e.cy, 1, 0xffb040), yield 0);
            K.A.play("atk"), K.A.sound("magic", 0.3);
            let z = 0;
            for (let t = 0; t < 0.8; t += DT) (e.body.vx *= 0.9, e.body.vy *= 0.9, Math.random() < 0.6 && e.host.fx.burst("spark", e.cx + (Math.random() - 0.5) * 40, e.cy + Math.random() * 60, 1, 0xffb040), (z -= DT) <= 0 && e.playerInRect(e.cx - 22, e.cy, 44, 90) && (e.hit(0.35, !1, "fire", BURN(0.08, 1.5), 0.1), (z = 0.5)), yield 0);
            yield 0.5;
          },
        },
        lure: { w: (c) => (c.pCast ? 3 : 0), cd: [3, 4], run: (K) => K.plunge({ tele: 0.35, v: 360, mult: 0.8, el: "fire", st: BURN(0.1, 2), stuckT: 0.6 }) },
      },
      react: { close: "hopBack" }, closeD: 26,
      *low(K) {
        K.A.tele(0.4), K.A.play("wind"), K.A.sound("magic", 0.5);
        yield 0.4;
        let z = 0;
        for (let t = 0; t < 1.5; t += DT) (K.A.play("move"), K.A.flyTo(K.A.p.cx, K.A.p.body.y - 30, e.speed * 0.7), Math.random() < 0.5 && e.host.fx.burst("glow", e.cx, e.cy, 1, 0xff8a30), (z -= DT) <= 0 && e.playerInRect(e.cx - 26, e.cy - 26, 52, 52) && (e.hit(0.4, !1, "fire", BURN(0.1, 2), 0.3), (z = 0.6)), yield 0);
        K.A.play("hurt");
        for (let t = 0; t < 1.2; t += DT) (e.body.vx *= 0.9, (e.body.vy = 60), yield 0);
      },
    });
  },
});

// ════ [정예] 코볼트 십장 ════ 지원 근접 — 폭약을 읽어라
//   긴 채찍 0.45/0.12/0.6 (출혈) · ★다이너마이트: 떨어진 자리에서 0.7초 뒤 폭발 0.45 · 호루라기(코볼트 부름·독려) 0.8 끊김 · 채찍 휘감아 당기기 0.5/0.12/0.6
//   ★갱도 폭파: 내 머리 위 천장을 폭파 — 1.0초 예고 뒤 돌무더기 · 채찍 두 번 0.45/0.1/0.12/0.6
//   반응 2: 붙으면 발로 밀쳐냄 · 시전엔 다이너마이트 · 자세(50%): ★폭약 띠를 둘러 다이너마이트가 셋씩 · 30%: 폭약 비 → 2초 숨참
register("iv_foreman", {
  ...X.pxForeman, speed: 60, sight: 280, atkMul: 1.5, heavy: 0.6,
  *brain(e, A) {
    const M = e.fz.mem;
    const boom = (x) => {
      const gy = groundY(e, x);
      e.host.fx.burst("spark", x, gy - 4, 6, 0xffd060);
      e.host.time.delayedCall(700, () => {
        if (!e.host.world) return;
        e.host.fx.anim("ring", x, gy - 8, { scale: 3, tint: 0xff8a30 });
        e.host.fx.burst("chunk", x, gy - 6, 10, 0x6a6460), e.host.fx.burst("glow", x, gy - 8, 14, 0xff8a30);
        A.shake(3), A.sound("explosion", 0.7);
        const p = A.p;
        !p.dead && !(p.iframes > 0) && e.playerInRect(x - 50, gy - 50, 100, 50) && e.hit(1.6, !1, "fire", BURN(0.15, 2), 1.8);
      });
    };
    const dyn = (K, o = {}) => K.toss({ tele: 0.45, wind: "dyn", atk: "dyn", sprite: "p_bomb", g: 500, ox: -8, oy: 50, mult: 0.2, n: M.belt ? 3 : 1, gap: 0.1, spread: 90, foes: !1, sound: "swing", onLand: (x) => boom(x), recT: 0.6, ...o });
    const whip = (K, o = {}) => K.strike({ tele: 0.45, fw: 52, fh: 20, dash: 60, mult: 1.2, st: BLEED(0.12, 3), knock: 1, fx: "slash", tint: 0xd8b080, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [30, 60], seen: "whistle", seenSound: "warn", idle: { speed: 18, range: 60 },
      moves: {
        whip: { w: (c) => (c.d < 64 && c.ay < 30 ? 2.2 : 0), cd: [1.8, 2.6], run: (K) => whip(K) },
        double: { w: (c) => (c.d < 64 && c.ay < 30 ? 1.4 : 0), cd: [3, 4], *run(K) { yield* whip(K, { recT: 0.1 }); yield* whip(K, { tele: 0.34, dash: 30 }); } },
        dyn: { w: (c) => (c.d > 60 && c.d < 260 ? 2 : 0), cd: [4.5, 6], kind: "ranged", run: (K) => dyn(K) },
        pull: { w: (c) => (c.d > 60 && c.d < 110 && c.ay < 30 ? 1.2 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.5, fw: 100, fh: 18, mult: 0.6, knock: 0, recT: 0.6, onHit: () => (A.p.body.vx = -e.facing * 420) }) },
        whistle: {
          w: () => (allies(e, 260).length < 2 ? 1.4 : 0.4), cd: [10, 13], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 0.8, anim: "whistle", col: 0xffd060 }))) return;
            K.A.sound("buff", 0.6), e.host.fx.anim("ring", e.cx, e.body.y - 30, { scale: 2.6, tint: 0xffd060 });
            for (const q of allies(e, 220)) (q._rallyT = 6), (q.aggro = !0), e.host.fx.burst("glow", q.cx, q.cy, 6, 0xffd060);
            yield* K.summon({ id: "iv_kobold", n: 1, max: 2, anim: "whistle", col: 0xffd060, tele: 0 });
          },
        },
        cavein: {
          w: (c) => (c.d < 200 ? 1 : 0), cd: [7, 9], kind: "ranged",
          *run(K) {
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.face(), K.A.tele(1, { bar: [x, 60] }), K.A.play("dyn");
            for (let t = 0; t < 1; t += DT) (Math.random() < 0.4 && e.host.fx.burst("dust", x + (Math.random() - 0.5) * 60, gy - 150, 1, 0x8a8078), yield 0);
            K.A.sound("explosion", 0.6), K.A.shake(3);
            for (let k = 0; k < 4; k++) K.A.shoot({ sprite: "p_bigrock", speed: 20, gravity: 900, life: 1.4, radius: 7 }, x - 30 + k * 20, gy - 150, Math.PI / 2, 0.6, { el: "earth" });
            yield 0.8;
          },
        },
        shove: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.34, fw: 24, fh: 30, mult: 0.6, knock: 2.4, recT: 0.4 }) },
      },
      react: { close: "shove", cast: "dyn" }, closeD: 28,
      posture: { at: 0.5, *run(K) { M.belt = 1; K.A.play("dyn"), K.A.sound("warn", 0.8); e.host.fx.burst("spark", e.cx, e.cy, 12, 0xffd060); yield 0.8; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* dyn(K, { tele: k ? 0.35 : 0.5, n: 2, recT: 0.15 });
        K.A.play("rec");
        yield 2;
      },
    });
  },
});

// ════ 쇠껍질 공벌레 ════ 돌격 — 벽에 박게 하라
//   ★말아 굴러 돌진: 말린 동안 0.25배 · 벽에 박히면 풀려 어지러움(1.4배) 0.5/1.4/1.2 · 몸 튕기기(말린 채 뛰어 덮침) 0.45/착지/0.7
//   ★말아 버티기: 3타 연속이면 0.8초 말려 버팀 → 굴러 밀쳐냄 · 다리 할퀴기 0.34/0.12/0.5 · 30%: 벽 사이를 두 번 튕기며 구름
register("iv_pillbug", {
  ...X.pxPillbug, speed: 50, sight: 200, atkMul: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return M?.dizzy ? dmg * 1.4 : e.host.time.now < (M?.curlT ?? 0) ? dmg * 0.25 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const curl = (t) => (M.curlT = e.host.time.now + t * 1000);
    const roll = (K, o = {}) => (curl(2), K.rush({ wind: "wind", run: "atk", tele: 0.5, v: 260, dur: 1.4, mult: 1, knock: 1.4, fw: 20, fh: 18, stunT: 1.2, recT: 0.6, ...o }));
    yield* duel(e, A, {
      keep: [40, 90], seen: "wind", idle: { speed: 14, range: 60 },
      moves: {
        roll: { w: (c) => (c.d < 220 && c.ay < 30 ? 2.4 : 0), cd: [2.4, 3.2], *run(K) { yield* roll(K); M.curlT = 0; } },
        bounce: { w: (c) => (c.d > 40 && c.d < 160 ? 1.4 : 0), cd: [3, 4], *run(K) { curl(1.5); yield* K.pounce({ tele: 0.45, crouch: "wind", air: "atk", land: "atk", vy: 360, r: 22, mult: 0.9, recT: 0.7 }); M.curlT = 0; } },
        claw: { w: (c) => (c.d < 36 && c.ay < 20 ? 2 : 0), cd: [1.6, 2.4], run: (K) => K.strike({ tele: 0.34, fw: 20, fh: 14, dash: 60, mult: 0.8, recT: 0.5 }) },
        brace: {
          w: () => 0, cd: [3.5, 4.5],
          *run(K) {
            curl(1.2), K.A.play("wind"), K.A.stop(1), K.A.sound("block", 0.5);
            yield 0.8;
            yield* roll(K, { tele: 0.45, dur: 0.5 });
            M.curlT = 0;
          },
        },
      },
      react: { spam: "brace" }, reactCd: [3, 4],
      *low(K) {
        for (let k = 0; k < 2; k++) { const r = yield* roll(K, { tele: k ? 0.45 : 0.55, stun: !1, recT: 0.1 }); void r; e.facing = dirTo(K.A); }
        M.curlT = 0;
        K.A.play("hurt");
        yield 1.2;
      },
    });
  },
});

// ════ 녹 먹는 벌레 ════ 사냥꾼(떼) — 갑옷을 지켜라
//   ★녹 갉기: 달라붙어 갉으면 4초 방어 깎임 0.3/0.12/0.5 · 녹 침 뱉기 0.4/—/0.5 · 뛰어 붙기 0.36/착지/0.5
//   ★녹 냄새: 방어 깎인 상대에겐 더 빨리 달려듦 · 반응: 붙으면 물러나기 · 30%: 몸을 터뜨려 둘레 녹가루(방어 깎임) 0.5
register("iv_rustbug", {
  ...X.pxRustbug, speed: 95, sight: 200, atkMul: 0.6,
  *brain(e, A) {
    const rust = () => (A.afflict({ type: "armorBreak", chance: 1, dur: 4 }), e.host.fx.burst("chunk", A.p.cx, A.p.cy, 5, 0xb8642e), A.sound("punch", 0.3));
    const smell = () => A.p.statuses?.has?.("armorBreak");
    yield* duel(e, A, {
      keep: [20, 50], seen: "wind", idle: { speed: 26, range: 60 },
      moves: {
        gnaw: { w: (c) => (c.d < 40 && c.ay < 14 ? (smell() ? 3 : 2.2) : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.3, fw: 14, fh: 10, dash: 160, mult: 0.5, knock: 0.2, onHit: rust, recT: 0.5 }) },
        spit: { w: (c) => (c.d > 40 && c.d < 180 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_spore", speed: 200, mult: 0.3, st: { type: "armorBreak", chance: 1, dur: 3 }, tint: 0xb8642e, scale: 0.6, recT: 0.5 }) },
        hop: { w: (c) => (c.d > 30 && c.d < 120 ? (smell() ? 2 : 1.2) : 0), cd: [2.4, 3.2], run: (K) => K.pounce({ tele: 0.36, vy: 280, r: 16, mult: 0.5, recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 16,
      *low(K) {
        yield* K.area({ tele: 0.5, r: 40, h: 30, mult: 0.4, st: { type: "armorBreak", chance: 1, dur: 4 }, tint: 0xb8642e, dust: 0xb8642e, recT: 0.6 });
      },
    });
  },
});

// ════ 꼬마 광석 골렘 ════ 버티기 — 무거운 주먹
//   주먹 내려찍기 0.55/0.1/0.8 · 휘두르기 0.45/0.12/0.6 · ★광석 박기: 몸의 광석을 떼어 던짐 0.5/—/0.7 (줄 때마다 가벼워져 빨라짐)
//   ★굴러오기: 몸을 공처럼 말아 굴러옴 0.5/0.8/0.8 · 반응: 3타 연속이면 몸으로 밀침 · 30%: 광석이 빛나며 터질 듯 → 둘레 폭발 0.7/0.1 (부서지면 사방 조각)
register("iv_oregolem", {
  ...X.pxOreGolem, speed: 36, sight: 200, atkMul: 1.2, heavy: 0.7,
  die(e) {
    e.host.fx.burst("chunk", e.cx, e.cy, 14, 0x6a6460);
    e.host.fx.burst("glow", e.cx, e.cy, 8, 0xd8803a);
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      keep: [0, 36], seen: "wind", idle: { speed: 12, range: 40 },
      moves: {
        smash: { w: (c) => (c.d < 50 && c.ay < 30 ? 2.4 : 0), cd: [2, 2.8], run: (K) => K.area({ tele: 0.55, r: 36, fwd: 16, mult: 1.2, shake: 1.6, tint: 0xd8c8b0, dust: 0x6a6460, recT: 0.8 }) },
        swing: { w: (c) => (c.d < 40 && c.ay < 26 ? 1.8 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.45, fw: 30, fh: 24, dash: 60, mult: 1, knock: 1.4, fx: "heavy", tint: 0xd8c8b0, recT: 0.6 }) },
        ore: {
          w: (c) => ((M.ore ?? 0) < 3 && c.d > 60 && c.d < 220 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged",
          *run(K) {
            yield* K.toss({ tele: 0.5, sprite: "p_rock", g: 520, mult: 0.8, scale: 1, tint: 0xd8803a, foes: !1, recT: 0.7 });
            M.ore = (M.ore ?? 0) + 1, (e.speed *= 1.12);
            e.host.fx.burst("glow", e.cx, e.cy, 4, 0xd8803a);
          },
        },
        roll: { w: (c) => (c.d > 60 && c.d < 200 && c.ay < 26 ? 1.2 : 0), cd: [4, 5], run: (K) => K.rush({ tele: 0.5, v: 220, dur: 0.8, mult: 1, knock: 1.4, fw: 22, fh: 22, recT: 0.8 }) },
        shove: { w: () => 0, cd: [3, 4], run: (K) => K.strike({ tele: 0.4, fw: 26, fh: 30, mult: 0.7, knock: 2.2, recT: 0.5 }) },
      },
      react: { spam: "shove" }, reactCd: [3, 4],
      *low(K) {
        K.A.tele(0.7), K.A.stop(1);
        for (let t = 0; t < 0.7; t += DT) (K.A.play("wind"), Math.random() < 0.4 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 20, e.cy, 1, 0xff8a30), yield 0);
        yield* K.area({ tele: 0.4, r: 56, h: 50, mult: 1.2, el: "fire", tint: 0xff8a30, dust: 0x6a6460, shake: 3, sound: "explosion", recT: 1 });
      },
    });
  },
});

// ════ [정예] 증기 굴착 기계 ════ 돌격 거구 — 땅을 읽어라
//   드릴 돌진(연속 타격) 0.65/1.2/1.0 (벽에 박히면 멈춤) · ★땅 파고들기: 발밑에서 솟음(땅속 0.15배) 0.5 · ★증기 뿜기: 밀어내고 화상 0.45/0.6/0.6
//   드릴 찌르기 0.5/0.12/0.6 · 돌 부스러기 튀기기 0.5/—/0.6 · 증기 장막(1.5초 시야 가림 + 위치 이동) 0.4
//   반응 2: 등 뒤엔 증기 뒤로 · 붙으면 증기 · 자세(50%): ★과열 — 몸이 붉어지고 돌진 끝에 증기 폭발 · 30%: 땅 파고들기 둘 → 2초 식힘(김 빠짐)
register("iv_drill", {
  ...X.pxDrill, speed: 50, sight: 300, atkMul: 1.6, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.under ? dmg * 0.15 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const steam = function* (K, dir = e.facing) {
      e.facing = dir, K.A.tele(0.45);
      yield K.A.once("steam");
      K.A.sound("dash", 0.6);
      let hit = !1;
      for (let t = 0; t < 0.6; t += DT) {
        const p = K.A.p, inF = Math.sign(p.cx - e.cx) === dir && Math.abs(p.cx - e.cx) < 140 && Math.abs(p.body.y - e.body.y) < 50;
        inF && !(p.iframes > 0) && (p.body.vx += dir * 900 * DT);
        !hit && inF && t > 0.1 && e.playerInRect(dir > 0 ? e.cx : e.cx - 100, e.body.y - 50, 100, 50) && ((hit = !0), e.hit(0.5, !1, "fire", BURN(0.1, 2), 0.6));
        Math.random() < 0.6 && e.host.fx.burst("dust", e.cx + dir * (30 + Math.random() * 80), e.body.y - 20 - Math.random() * 20, 1, 0xf0f0f0);
        yield 0;
      }
      K.A.play("rec");
      yield 0.6;
    };
    const drill = function* (K) {
      K.A.face(), K.A.stop(1);
      K.A.tele(0.65, { bar: [e.cx + e.facing * 80, 160] });
      yield K.A.once("wind");
      K.A.play("atk"), K.A.sound("dash", 0.7);
      const W = e.host.world;
      let z = 0;
      for (let t = 0; t < 1.2; t += DT) {
        e.body.vx = e.facing * 230;
        if ((z -= DT) <= 0 && e.playerInRect(e.facing > 0 ? e.cx : e.cx - 36, e.body.y - 26, 36, 26)) (e.hit(0.55, !0, "phys", void 0, 0.5), K.A.burst("spark", 40, -16, 4, 0xffe0a0), K.A.shake(0.8), (z = 0.18));
        if (K.A.ground && W.wallAhead(e.body, e.facing)) break;
        Math.random() < 0.3 && K.A.burst("chunk", 44, -10, 1, 0x6a6460);
        yield 0;
      }
      K.A.stop(1);
      if (M.hot) yield* K.area({ tele: 0.4, wind: "steam", atk: "steam", r: 50, h: 50, mult: 0.8, el: "fire", st: BURN(0.1, 2), tint: 0xf0f0f0, dust: 0xf0f0f0, recT: 0.4 });
      K.A.play("rec");
      yield 1;
    };
    yield* duel(e, A, {
      keep: [50, 100], seen: "steam", seenSound: "explosion", idle: { speed: 14, range: 50 },
      moves: {
        drill: { w: (c) => (c.d < 240 && c.ay < 30 ? 2 : 0), cd: [3.5, 4.5], run: drill },
        burrow: { w: (c) => (c.d > 80 ? 1.4 : 0), cd: [7, 9], run: (K) => burrow(K, { mult: 1.5 }) },
        steam: { w: (c) => (c.d < 120 && c.ay < 50 ? 1.6 : 0), cd: [4, 5.5], run: (K) => (K.A.face(), steam(K)) },
        poke: { w: (c) => (c.d < 60 && c.ay < 30 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.5, fw: 40, fh: 22, dash: 80, mult: 1.1, knock: 1.2, fx: "heavy", tint: 0xffe0a0, recT: 0.6 }) },
        chips: { w: (c) => (c.d > 80 && c.d < 240 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, sprite: "p_rock", g: 520, n: 4, gap: 0.06, spread: 80, mult: 0.4, scale: 0.6, foes: !1, recT: 0.6 }) },
        veil: {
          w: (c) => (c.d < 160 ? 0.8 : 0), cd: [8, 10], kind: "ranged",
          *run(K) {
            K.A.tele(0.4), K.A.play("steam"), K.A.sound("dash", 0.5);
            yield 0.4;
            for (let k = 0; k < 20; k++) e.host.fx.burst("dust", e.cx + (Math.random() - 0.5) * 120, e.body.y - Math.random() * 60, 1, 0xf0f0f0);
            K.A.blind(1.5);
            const s = Math.random() < 0.5 ? -1 : 1;
            for (let t = 0; t < 0.8; t += DT) (K.A.play("move"), K.A.walk(s, e.speed * 2), yield 0);
            K.A.face();
            yield 0.3;
          },
        },
        back: { w: () => 0, cd: [3, 4], run: (K) => steam(K, -e.facing) },
      },
      react: { behind: "back", close: "steam" }, closeD: 30, reactCd: [2.6, 3.4],
      posture: { at: 0.5, *run(K) { M.hot = 1; K.A.play("steam"), K.A.sound("explosion", 0.6); e.host.fx.burst("glow", e.cx, e.cy, 14, 0xff6030); yield 0.9; } },
      *low(K) {
        yield* burrow(K, { mult: 1.4, recT: 0.2 });
        yield* burrow(K, { mult: 1.4, tele: 0.45, recT: 0.2 });
        K.A.play("rec");
        for (let t = 0; t < 2; t += 0.2) (e.host.fx.burst("dust", e.cx, e.body.y - 40, 2, 0xf0f0f0), yield 0.2);
      },
    });
  },
});

// ════ 폭발 가스 버섯 ════ 지원(고정) — 불을 조심하라
//   ★가스 터뜨리기: 0.6 부풀었다 3.5초 독 구름 · ★불에 맞으면 크게 폭발(둘레 동료도 다침) · 포자 쏘기 0.45/—/0.5 (작은 독 웅덩이)
//   ★가스 주머니 굴리기: 작은 가스 덩이가 굴러와 0.6초 뒤 터짐 0.5 · 반응: 붙으면 터뜨리기 · 30%: 마지막 큰 구름 + 0.3배로 시들어 버팀 2초
register("iv_gasshroom", {
  ...X.pxGasShroom, speed: 0, sight: 160, atkMul: 0.8, heavy: 1,
  damage(e, dmg, C) {
    const el = C?.element ?? C?.el;
    if (el === "fire" && !e.fz?.mem.boom) {
      e.fz && (e.fz.mem.boom = 1);
      const host = e.host, x = e.cx, y = e.body.y;
      host.fx.anim("ring", x, y - 10, { scale: 3.4, tint: 0xffa040 });
      host.fx.burst("glow", x, y - 10, 18, 0xffa040);
      host.fx.shake?.(3);
      e.fA?.sound("explosion", 0.8);
      const p = host.player;
      !p.dead && Math.hypot(p.cx - x, p.body.y - y) < 70 && e.hit(1.4, !1, "fire", BURN(0.15, 2), 1.6);
      for (const q of host.enemies) q !== e && !q.dead && Math.hypot(q.cx - x, q.cy - y) < 70 && q.receive(q.maxHp * 0.5, 0, { knock: 1, dir: Math.sign(q.cx - x) || 1, stagger: 0.4 });
      return dmg * 4;
    }
    return e.host.time.now < (e.fz?.mem.wiltT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const puff = function* (K, r = 90, tl = 0.6) {
      K.A.tele(tl, { bar: [e.cx, r + 20] });
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), yield 0);
      K.A.once("atk"), K.A.sound("splat", 0.6);
      e.host.fx.burst("glow", e.cx, e.cy, 16, 0xc8e070);
      K.A.zone(e.cx, e.body.y, r, 3.5, 0.12, { el: "poison", st: POIS(0.12, 3), kind: "slime" });
      yield 0.6;
    };
    yield* duel(e, A, {
      keep: [0, 9999], seen: "wind",
      moves: {
        puff: { w: (c) => (c.d < 70 && c.ay < 40 ? 2.4 : 0), cd: [4, 5.5], run: (K) => puff(K) },
        spore: {
          w: (c) => (c.d > 50 && c.d < 200 ? 1.6 : 0), cd: [2.6, 3.4], kind: "ranged",
          run: (K) => K.toss({ tele: 0.45, sprite: "p_spore", g: 420, mult: 0.35, st: POIS(0.08, 2), tint: 0xc8e070, foes: !1, recT: 0.5, onLand: (x) => K.A.zone(x, groundY(e, x), 26, 2, 0.1, { el: "poison", st: POIS(0.08, 2), kind: "slime" }) }),
        },
        sac: {
          w: (c) => (c.d > 40 && c.d < 180 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            K.A.face(), K.A.tele(0.5), K.A.play("wind");
            yield 0.5;
            K.A.once("atk");
            const dir = e.facing;
            let x = e.cx + dir * 14;
            for (let t = 0; t < 0.9 && Math.abs(x - K.A.p.cx) > 10; t += DT) (x += dir * 160 * DT, Math.random() < 0.4 && e.host.fx.burst("glow", x, groundY(e, x) - 6, 1, 0xc8e070), yield 0);
            e.host.fx.anim("ring", x, groundY(e, x) - 6, { scale: 0.8, tint: 0xc8e070 });
            yield 0.6;
            e.host.fx.burst("glow", x, groundY(e, x) - 8, 14, 0xc8e070), K.A.sound("splat", 0.6);
            K.A.zone(x, groundY(e, x), 46, 2.5, 0.12, { el: "poison", st: POIS(0.1, 2), kind: "slime" });
            yield 0.3;
          },
        },
      },
      react: { close: "puff" }, closeD: 36, reactCd: [4, 5],
      *low(K) {
        yield* puff(K, 120, 0.7);
        M.wiltT = e.host.time.now + 2000;
        K.A.play("rec");
        yield 2;
      },
    });
  },
});

// ════ 유령 광부 ════ 매복(떠다님) — 나타나는 자리를 읽어라
//   ★벽 속으로 사라짐(맞지 않음) → 내 곁에 나타나 곡괭이 0.5/0.12/0.6 · 곡괭이 휘두르기 0.42/0.12/0.6 · ★등불 흔들기: 등불 빛이 닿으면 눈부심 0.5/0.1/0.6
//   유령 곡괭이 던지기(돌아옴) 0.45/—/0.6 · 반응: 같은 공격 3번이면 사라짐 · 30%: 사라졌다 세 번 연달아 나타나 찍기
register("iv_ghost", {
  ...X.pxGhostMiner, speed: 60, sight: 260, atkMul: 1.1, altCap: 60,
  damage(e, dmg) {
    return e.fz?.mem.gone ? 0 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    M.gone = 0, e.sprite?.setVisible(!0);
    const pick = (K, o = {}) => K.strike({ tele: 0.5, fw: 26, fh: 30, mult: 1.2, knock: 0.9, fx: "heavy", tint: 0xa0d8f0, sound: "punch", recT: 0.6, ...o });
    const phase = function* (K, o = {}) {
      M.gone = 1;
      yield K.A.once("fade");
      e.sprite?.setVisible(!1);
      yield o.gone ?? 0.8;
      const p = K.A.p, side = Math.random() < 0.5 ? -1 : 1;
      e.body.x = p.cx + side * 34 - e.body.w / 2, e.body.y = p.body.y - 6 - e.body.h, e.body.vx = e.body.vy = 0;
      e.facing = -side;
      e.sprite?.setVisible(!0);
      yield K.A.once("appear") * 0.6;
      M.gone = 0;
      yield* pick(K, o);
    };
    yield* duel(e, A, {
      fly: !0, keep: [50, 80], alt: 6, seen: "appear", idle: { rx: 30, ry: 4, speed: 18 },
      moves: {
        phase: { w: () => 1, cd: [5, 6], run: (K) => phase(K) },
        swing: { w: (c) => (c.d < 44 && c.ay < 30 ? 2.2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.42, fw: 32, fh: 28, dash: 80, mult: 1, knock: 1.2, fx: "slash", tint: 0xa0d8f0, recT: 0.6 }) },
        lamp: {
          w: (c) => (c.d < 120 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.face(), K.A.tele(0.5), K.A.play("wind");
            yield 0.5;
            K.A.once("atk"), K.A.sound("magic", 0.4), e.host.fx.burst("glow", e.cx + e.facing * 30, e.cy, 16, 0xfff0a0);
            yield* window(e, () => [e.facing > 0 ? e.cx : e.cx - 110, e.cy - 40, 110, 80], () => (K.A.blind(1.2), e.hit(0.3, !1, "light", void 0, 0.2)));
            yield 0.6;
          },
        },
        toss: {
          w: (c) => (c.d > 70 && c.d < 220 ? 1.4 : 0), cd: [4, 5], kind: "ranged",
          *run(K) {
            K.A.face(), K.A.tele(0.45);
            yield K.A.once("wind");
            K.A.once("atk"), K.A.sound("swing", 0.6);
            const dir = e.facing, ox = e.cx + dir * 10, oy = e.body.y - 20;
            K.A.shoot({ sprite: "p_rock", speed: 240, life: 0.75, radius: 6 }, ox, oy, dir > 0 ? 0 : Math.PI, 0.7, { opts: { scale: 1, tint: 0xa0d8f0 } });
            yield 0.75;
            K.A.shoot({ sprite: "p_rock", speed: 240, life: 0.75, radius: 6 }, ox + dir * 180, oy, dir > 0 ? Math.PI : 0, 0.5, { opts: { scale: 1, tint: 0xa0d8f0 } });
            yield 0.6;
          },
        },
      },
      react: { spam: "phase" }, reactCd: [5, 6],
      *low(K) {
        for (let k = 0; k < 3; k++) yield* phase(K, { gone: k ? 0.5 : 0.8, tele: k ? 0.42 : 0.5, recT: k < 2 ? 0.15 : 0.8 });
      },
    });
  },
});

// ════ 수정 전갈 ════ 근접 — 꼬리를 읽어라
//   수정 꼬리 찌르기 0.5/0.12/0.6 (독, 높게) · 집게 0.35/0.12/0.5 (출혈) · ★붙잡아 찌르기: 집게로 잡으면 꼬리로 한 번 더(구르면 빠짐) 0.4
//   ★수정 파편: 꼬리를 땅에 박아 앞으로 수정이 솟음 0.55/0.1×3/0.7 · 반응: 등 뒤엔 꼬리를 뒤로 · 30%: 수정 갑옷(0.6배, 3초) + 빨라짐
register("iv_scorpion", {
  ...X.pxCrystalScorp, speed: 80, sight: 220, atkMul: 1.2,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.armorT ?? 0) ? dmg * 0.6 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const sting = (K, o = {}) => K.strike({ tele: 0.5, fw: 30, fh: 34, mult: 1.2, st: POIS(0.16, 3), knock: 0.8, fx: "slash", tint: 0xe0a0ff, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [0, 44], seen: "wind", idle: { speed: 20, range: 60 },
      moves: {
        sting: { w: (c) => (c.d < 54 && c.ay < 34 ? 2.2 : 0), cd: [1.8, 2.6], run: (K) => sting(K) },
        pinch: { w: (c) => (c.d < 36 && c.ay < 20 ? 2 : 0), cd: [1.4, 2], run: (K) => K.strike({ wind: "wind", atk: "pinch", tele: 0.35, dash: 120, fw: 20, fh: 14, mult: 0.9, st: BLEED(0.1, 2.5), knock: 0.6, recT: 0.5 }) },
        grab: {
          w: (c) => (c.d < 36 && c.ay < 20 ? 1.2 : 0), cd: [4, 5],
          *run(K) {
            let got = !1;
            yield* K.strike({ wind: "wind", atk: "pinch", tele: 0.4, dash: 100, fw: 20, fh: 16, mult: 0.5, knock: 0, onHit: () => (got = !(K.A.p.iframes > 0)), recT: 0.05 });
            if (!got) return void (yield 0.5);
            used(e, "grabHit");
            const p = K.A.p;
            K.A.tele(0.4);
            for (let t = 0; t < 0.4; t += DT) (p.iframes > 0 ? (t = 9) : ((p.body.x = e.cx + e.facing * 18 - p.body.w / 2), (p.body.vx = 0)), yield 0);
            yield* sting(K, { tele: 0.32, recT: 0.6 });
          },
        },
        shards: { w: (c) => (c.d > 40 && c.d < 160 && c.ay < 30 ? 1.4 : 0), cd: [4, 5], run: (K) => K.spike({ tele: 0.55, n: 3, gap: 30, h: 26, w: 16, mult: 0.8, el: "earth", col: [0x201030, 0x6030a0, 0xb070ff, 0xf0d0ff], tell: "glow", tellC: 0xe0a0ff, recT: 0.7 }) },
        back: { w: () => 0, cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.4, fw: 30, fh: 34, back: -30, mult: 1, st: POIS(0.12, 2), knock: 1, recT: 0.5 }) },
      },
      react: { behind: "back" },
      *low(K) {
        K.A.play("wind"), K.A.sound("block", 0.6);
        e.host.fx.burst("glow", e.cx, e.cy, 14, 0xe0a0ff);
        M.armorT = e.host.time.now + 3000;
        e.speed *= 1.25;
        yield 0.6;
      },
    });
  },
});

// ════ [정예] 광산 웜 ════ 매복 거구 — 땅 울림을 읽어라
//   ★땅속 헤엄: 다가와 솟구침(땅속 0.15배) 0.55/0.12/0.8 · 바위 셋 토하기 0.5/—/0.7 · 물기 0.5/0.12/0.7 · 몸 휘두르기 0.5/0.12/0.8 (양옆)
//   ★집어삼키기: 솟을 때 바로 위면 삼켰다 0.8초 뒤 뱉음(뱉을 때 피해) · 땅울림(둘레 셋 기둥 솟음) 0.6
//   반응 2: 붙으면 몸 휘두르기 · 시전엔 땅속 · 자세(50%): ★껍질이 벗겨져 땅속에서 바위를 쏘며 다님 · 30%: 연달아 솟구치기 셋 → 2초 숨참
register("iv_worm", {
  ...X.pxMineWorm, speed: 70, sight: 320, atkMul: 1.7, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.under ? dmg * 0.15 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const swallow = function* () {
      const p = A.p;
      if (p.dead || p.iframes > 0 || Math.abs(p.cx - e.cx) > 20 || p.body.y > e.body.y + 4) return;
      used(e, "swallow");
      p.sprite?.setVisible?.(!1);
      A.play("idle");
      for (let t = 0; t < 0.8 && !p.dead; t += DT) (p.body.x = e.cx - p.body.w / 2, (p.body.y = e.body.y - 50), (p.body.vx = p.body.vy = 0), yield 0);
      p.sprite?.setVisible?.(!0);
      A.once("spit"), A.sound("splat", 0.7);
      p.body.vx = e.facing * 300, p.body.vy = -300;
      e.hit(0.8, !1, "poison", POIS(0.12, 2), 0.6);
    };
    const dive = (K, o = {}) => burrow(K, { down: "dive", under: "under", rise: "rise", tele: 0.55, v: 2, dur: 2.6, w: 34, mult: 1.7, st: STUN(0.4), up: 520, col: 0x6a5040, after: swallow, recT: 0.8, tick: (t) => M.shed && (M.rk = (M.rk ?? 0) + DT) > 0.7 && ((M.rk = 0), A.shoot({ sprite: "p_rock", speed: 220, gravity: 600, life: 1.2, radius: 4 }, e.cx, e.body.y - 8, -Math.PI / 2 + (Math.random() - 0.5) * 0.8, 0.4, { el: "earth", opts: { scale: 0.8 } })), ...o });
    yield* duel(e, A, {
      keep: [0, 60], seen: "wind", seenSound: "bossRoar", idle: { speed: 0, range: 0 },
      moves: {
        dive: { w: (c) => (c.d > 60 ? 1.8 : 0.8), cd: [5, 7], run: (K) => dive(K) },
        spit: { w: (c) => (c.d < 260 ? 1.8 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, wind: "wind", atk: "spit", sprite: "p_bigrock", g: 480, ox: 14, oy: 54, n: 3, spread: 70, mult: 0.9, el: "earth", scale: 1.2, sound: "explosion", foes: !1, recT: 0.7 }) },
        bite: { w: (c) => (c.d < 60 && c.ay < 50 ? 2.2 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.5, fw: 34, fh: 40, mult: 1.4, knock: 1.2, fx: "heavy", tint: 0xf0d8c8, recT: 0.7 }) },
        thrash: { w: (c) => (c.d < 70 ? 1.4 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.5, fw: 70, fh: 30, back: -70, mult: 1.1, knock: 2, recT: 0.8 }) },
        quake: { w: (c) => (c.d > 50 && c.d < 220 ? 1.2 : 0), cd: [5, 6.5], run: (K) => K.spike({ tele: 0.6, n: 3, gap: 34, h: 34, w: 20, mult: 1, el: "earth", col: [0x201810, 0x4a3828, 0x8a7058, 0xc8b098], tell: "dust", tellC: 0x6a5040, recT: 0.7 }) },
      },
      react: { close: "thrash", cast: "dive" }, closeD: 30, reactCd: [3, 4],
      posture: {
        at: 0.5,
        *run(K) {
          M.shed = 1;
          K.A.play("hurt"), K.A.sound("breakHit", 1), e.host.fx.burst("chunk", e.cx, e.cy, 14, 0x6a5040);
          e.speed *= 1.3;
          yield 0.9;
        },
      },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* dive(K, { dur: 1.2, tele: k ? 0.45 : 0.55, recT: k < 2 ? 0.2 : 0.4, after: M.shed ? swallow : void 0 });
        K.A.play("rec");
        yield 2;
      },
    });
  },
});
