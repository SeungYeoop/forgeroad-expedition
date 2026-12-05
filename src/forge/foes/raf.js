// 애쉬펠 몬스터 12종 행동 (그림은 px_af.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-12, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_af.js";
import { DT, BURN, STUN, BLEED, POIS, hop, dirTo, groundY, used, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

const FIRE = 0xff8a3a, ASHC = 0x6a6260;
// 한 번 맞히는 판정 창 (기본 0.12초)
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 불 장판 (떨어진 자리)
const fireAt = (e, A, x, r = 34, dur = 2.5) => {
  const gy = groundY(e, x);
  e.host.fx.burst("glow", x, gy - 4, 8, FIRE);
  !e.dead && A.zone(x, gy, r, dur, 0.06, { el: "fire", st: BURN(0.08, 1.5), kind: "fire" });
};

// ════ 잿불 꼬마 ════ 원거리 — 거리 좁히기
//   불씨 던지기 0.4/—/0.5 (불 장판) · 할퀴고 뒤로 깡충 0.32/0.12 · ★불씨 셋 흩뿌리기 0.5 · ★잿더미 숨기: 재 속에 숨어 덜 아픔, 다가오면 불꽃 튀김
//   30%: 몸에 불이 붙어 빨라지고 닿으면 화상
register("af_ashling", {
  ...X.pxAshling, speed: 70, sight: 240, atkMul: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.ashT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const ember = (K, o = {}) => K.toss({ tele: 0.4, sprite: "p_fire", g: 460, mult: 0.5, el: "fire", st: BURN(0.08, 2), scale: 0.8, foes: !1, recT: 0.5, onLand: (x) => fireAt(e, A, x), ...o });
    yield* duel(e, A, {
      keep: [80, 140], seen: "wind", idle: { speed: 26 },
      moves: {
        ember: { w: (c) => (c.d < 240 ? 2.2 : 0), cd: [2.2, 3], kind: "ranged", run: (K) => ember(K) },
        scatter: { w: (c) => (c.d < 200 ? 1.4 : 0), cd: [4, 5], kind: "ranged", run: (K) => ember(K, { tele: 0.5, n: 3, gap: 0.06, spread: 80, mult: 0.35, scale: 0.6 }) },
        claw: { w: (c) => (c.d < 34 && c.ay < 20 ? 2 : 0), cd: [1.6, 2.4], *run(K) { yield* K.strike({ tele: 0.32, fw: 20, fh: 16, dash: 100, mult: 0.7, el: "fire", fx: "slash", tint: FIRE, recT: 0.05 }); yield* K.hopBack(); } },
        ash: {
          w: (c) => (c.d > 60 && c.d < 140 ? 0.8 : 0), cd: [6, 8],
          *run(K) {
            M.ashT = e.host.time.now + 2000;
            K.A.play("hurt"), K.A.stop(1), e.host.fx.burst("dust", e.cx, e.body.y - 6, 10, ASHC);
            for (let t = 0; t < 2 && K.A.dx * K.A.dx > 40 * 40; t += DT) yield 0;
            yield* K.area({ tele: 0.35, r: 40, h: 30, mult: 0.6, el: "fire", st: BURN(0.08, 1.5), tint: FIRE, dust: ASHC, recT: 0.4 });
            M.ashT = 0;
          },
        },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) {
        e.speed *= 1.4, (K.e.atkMul *= 1.2);
        e.host.fx.burst("glow", e.cx, e.cy, 12, FIRE), K.A.sound("magic", 0.4);
        yield 0.4;
      },
    });
  },
});

// ════ 사슬 사냥개 ════ 무리(사냥꾼) — 사슬 끝까지 피하라
//   ★울부짖기: 둘레 몬스터를 깨우고 빠르게 0.6 · 웅크렸다 덮치기 0.45/착지/0.6 · 물기 0.32/0.12/0.5 · ★사슬 휘두르기: 물러나며 끌리는 사슬이 뒤까지 닿음 0.4/0.12/0.6
//   반응: 등 뒤엔 사슬 · 30%: 사슬을 끊고 미친 듯 덮치기 둘
register("af_hound", {
  ...X.pxChainHound, speed: 130, sight: 280, atkMul: 1,
  *brain(e, A) {
    const pounce = (K, o = {}) => K.pounce({ tele: 0.45, vy: 340, r: 22, mult: 1, st: BLEED(0.08, 2), recT: 0.6, ...o });
    const chain = (K) => K.strike({ tele: 0.4, fw: 60, fh: 16, back: -30, mult: 0.8, knock: 1.2, fx: "slash", tint: 0xa0a0a8, recT: 0.6 });
    yield* duel(e, A, {
      keep: [40, 80], seen: "howl", seenSound: "warn", idle: { speed: 34 },
      moves: {
        howl: {
          w: () => (allies(e, 260).some((q) => !q.aggro || !(q._rallyT > 0)) ? 1 : 0.2), cd: [9, 12], kind: "ranged",
          *run(K) { K.A.stop(1); yield K.A.once("howl"); K.A.sound("warn", 0.6); for (const q of allies(e, 260)) (q.aggro = !0), (q._rallyT = 4), e.host.fx.burst("glow", q.cx, q.cy, 4, FIRE); },
        },
        pounce: { w: (c) => (c.d > 40 && c.d < 180 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => pounce(K) },
        bite: { w: (c) => (c.d < 36 && c.ay < 20 ? 2.2 : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.32, fw: 22, fh: 14, dash: 160, mult: 0.9, fx: "slash", tint: 0xe0d0c0, recT: 0.5 }) },
        chain: { w: (c) => (c.d < 60 ? 1.2 : 0), cd: [3, 4], run: chain },
      },
      react: { behind: "chain" },
      *low(K) {
        e.host.fx.burst("chunk", e.cx, e.cy, 6, 0xa0a0a8), K.A.sound("breakHit", 0.5), (e.speed *= 1.2);
        yield* pounce(K, { recT: 0.1 });
        yield* pounce(K, { tele: 0.36 });
      },
    });
  },
});

// ════ 걸어다니는 화로 ════ 버티기 — 불길 옆으로
//   ★불길 뿜기: 불을 크게 일으켜 앞으로 1초 불길 0.6/1.0/0.8 (불 장판) · 숯 튀기기(맞으면 숯이 튐) · 몸통 부딪기 0.5/0.6/0.8 · ★숯 비: 위로 숯 넷을 뿜어 내 둘레에 떨굼 0.6
//   반응: 3타 연속이면 숯 튀김(둘레) · 30%: 불길이 앞뒤로
register("af_brazier", {
  ...X.pxBrazier, speed: 34, sight: 220, atkMul: 1.1,
  *brain(e, A) {
    const M = e.fz.mem;
    const flame = function* (K, dirs = [e.facing]) {
      K.A.face(), K.A.stop(1), K.A.tele(0.6);
      for (let t = 0; t < 0.6; t += DT) (K.A.play("wind"), Math.random() < 0.4 && e.host.fx.burst("glow", e.cx, e.body.y - 30, 1, FIRE), yield 0);
      K.A.play("atk"), K.A.sound("magic", 0.5);
      let z = 0;
      for (let t = 0; t < 1; t += DT) {
        for (const d of dirs) Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + d * (20 + Math.random() * 90), e.body.y - 16 + (Math.random() - 0.5) * 20, 1, FIRE);
        if ((z -= DT) <= 0 && dirs.some((d) => e.playerInRect(d > 0 ? e.cx + 10 : e.cx - 110, e.body.y - 34, 100, 34))) (e.hit(0.45, !1, "fire", BURN(0.1, 2), 0.3), (z = 0.4));
        yield 0;
      }
      for (const d of dirs) fireAt(e, K.A, e.cx + d * 60, 40, 2);
      K.A.play("rec");
      yield 0.8;
    };
    const coals = (K) => K.area({ tele: 0.4, r: 40, h: 40, mult: 0.6, el: "fire", st: BURN(0.08, 1.5), tint: FIRE, dust: ASHC, recT: 0.5 });
    yield* duel(e, A, {
      keep: [0, 50], seen: "wind", idle: { speed: 12, range: 50 },
      moves: {
        flame: { w: (c) => (c.d < 110 && c.ay < 34 ? 2.2 : 0), cd: [3.5, 4.5], run: (K) => flame(K, M.both ? [1, -1] : [e.facing]) },
        bump: { w: (c) => (c.d < 120 && c.ay < 30 ? 1.4 : 0), cd: [3, 4], run: (K) => K.rush({ tele: 0.5, v: 180, dur: 0.6, mult: 1, el: "fire", knock: 1.6, fw: 22, fh: 30, recT: 0.8 }) },
        rain: {
          w: (c) => (c.d > 60 && c.d < 220 ? 1.4 : 0), cd: [4.5, 6], kind: "ranged",
          run: (K) => K.toss({ tele: 0.6, sprite: "p_fire", g: 500, n: 4, gap: 0.08, spread: 100, mult: 0.35, el: "fire", scale: 0.7, foes: !1, recT: 0.6, onLand: (x) => Math.random() < 0.5 && fireAt(e, A, x, 22, 1.5) }),
        },
        coals: { w: () => 0, cd: [3, 4], run: coals },
      },
      react: { spam: "coals" }, reactCd: [3, 4],
      *low(K) { M.both = 1; yield* flame(K, [1, -1]); },
    });
  },
});

// ════ [정예] 잿빛 간수 ════ 버티기 거구 — 철퇴 회전을 읽어라
//   ★사슬 철퇴 내려치기: 머리 위로 돌리다 내려침(땅울림) 0.65/0.1/1.0 · ★사슬 던져 끌어당기기 0.5/0.12/0.6 (끌려오면 바로 철퇴) · 철퇴 휘두르기(양옆) 0.55/0.12/0.8
//   족쇄 던지기(느려짐) 0.45/—/0.6 · 열쇠 꾸러미 흔들기(망령 부름) 0.8 끊김 · 몸 돌려 어깨치기 0.4/0.12/0.6
//   반응 2: 등 뒤엔 어깨치기 · 시전엔 사슬 던지기 · 자세(50%): ★철퇴에 불이 붙어 연타 둘 + 불 장판 · 30%: 철퇴 회전(둘레 2초) → 2초 숨참
register("af_jailer", {
  ...X.pxJailer, speed: 40, sight: 280, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const smash = (K, o = {}) => K.area({
      tele: 0.65, r: 50, fwd: 30, h: 30, mult: 1.5, shake: 3, el: M.fire ? "fire" : "phys", tint: M.fire ? FIRE : 0xc0c0c8, dust: ASHC, recT: 1,
      after: function* (hit, x) { M.fire && fireAt(e, K.A, x, 40, 2); }, ...o,
    });
    const pull = function* (K) {
      let got = !1;
      yield* K.strike({ tele: 0.5, wind: "pull", atk: "pull", fw: 160, fh: 18, mult: 0.5, knock: 0, onHit: () => ((got = !0), (K.A.p.body.vx = -e.facing * 420)), recT: 0.1 });
      got && (yield 0.25, yield* smash(K, { tele: 0.4 }));
      got || (yield 0.6);
    };
    yield* duel(e, A, {
      keep: [30, 60], seen: "wind", seenSound: "bossRoar", idle: { speed: 14, range: 50 },
      moves: {
        smash: { w: (c) => (c.d < 80 && c.ay < 40 ? 2.2 : 0), cd: [2.4, 3.2], *run(K) { yield* smash(K, M.fire ? { recT: 0.15 } : {}); M.fire && (yield* smash(K, { tele: 0.45 })); } },
        pull: { w: (c) => (c.d > 80 && c.d < 170 && c.ay < 30 ? 1.8 : 0), cd: [4, 5], run: pull },
        sweep: { w: (c) => (c.d < 80 && c.ay < 40 ? 1.4 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.55, fw: 70, fh: 30, back: -70, mult: 1.2, knock: 1.8, fx: "heavy", tint: 0xc0c0c8, recT: 0.8 }) },
        shackle: { w: (c) => (c.d > 60 && c.d < 240 ? 1.2 : 0), cd: [4.5, 6], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_rock", speed: 240, mult: 0.4, st: { type: "chill", chance: 1, dur: 2, power: 0.6 }, tint: 0x8a8a90, scale: 0.8, recT: 0.6 }) },
        keys: { w: () => (allies(e, 240).length < 2 ? 1 : 0), cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "pull", col: 0xd0c080 }))) return; yield* K.summon({ id: "af_shackle", n: 1, max: 2, anim: "pull", col: 0xd0c080, tele: 0 }); } },
        shoulder: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.4, fw: 30, fh: 34, mult: 0.9, knock: 2, recT: 0.6 }) },
      },
      react: { behind: "shoulder", cast: "pull" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.fire = 1; K.A.play("pull"), K.A.sound("bossRoar", 0.6); e.host.fx.burst("glow", e.cx, e.cy - 20, 16, FIRE); yield 0.8; } },
      *low(K) {
        K.A.stop(1), K.A.tele(0.6), K.A.play("wind");
        yield 0.6;
        K.A.sound("swing", 0.7);
        let z = 0;
        for (let t = 0; t < 2; t += DT) {
          K.A.play("atk"), (e.body.vx = dirTo(K.A) * 40);
          e.host.fx.burst(M.fire ? "glow" : "dust", e.cx + Math.cos(t * 12) * 50, e.body.y - 20 + Math.sin(t * 12) * 20, 1, M.fire ? FIRE : ASHC);
          if ((z -= DT) <= 0 && e.playerInRect(e.cx - 56, e.body.y - 44, 112, 44)) (e.hit(0.7, !1, M.fire ? "fire" : "phys", void 0, 1.6), (z = 0.5));
          yield 0;
        }
        K.A.play("rec");
        yield 2;
      },
    });
  },
});

// ════ 잿까마귀 ════ 비행(무리) — 재를 피하라
//   ★급강하 쪼기 0.4/—/0.8 · ★재 흩뿌리기: 위에서 재를 뿌려 잠깐 눈을 가림 0.5/0.1 · 깃털 칼 둘 0.4/—/0.5 · 스치기 0.34/0.5/0.4
//   반응: 붙으면 위로 · 30%: 깍깍 울어 둘레 까마귀를 한꺼번에 급강하시킴
register("af_crow", {
  ...X.pxCrow, speed: 130, sight: 280, atkMul: 0.8, altCap: 130,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [80, 120], alt: 70, seen: "wind", idle: { rx: 60, ry: 16, speed: 60 },
      moves: {
        dive: { w: (c) => (c.d < 200 ? 2.4 : 0), cd: [2.2, 3], run: (K) => K.plunge({ tele: 0.4, v: 380, mult: 0.8, stuckT: 0.8 }) },
        ash: {
          w: (c) => (c.d < 160 ? 1.4 : 0), cd: [4, 5],
          *run(K) {
            for (let t = 0; t < 0.4; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 80, e.speed * 1.2), yield 0);
            K.A.tele(0.5), K.A.play("wind");
            for (let t = 0; t < 0.5; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, yield 0);
            K.A.once("atk"), K.A.sound("splat", 0.3);
            for (let k = 0; k < 12; k++) e.host.fx.burst("dust", e.cx + (Math.random() - 0.5) * 60, e.cy + Math.random() * 80, 1, ASHC);
            yield* window(e, () => [e.cx - 36, e.cy, 72, 90], () => (K.A.blind(1), e.hit(0.2, !1, "fire", void 0, 0)));
            yield 0.5;
          },
        },
        feathers: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_thorn", n: 2, gaps: [0.2], speed: 260, mult: 0.4, tint: 0x3a3a40, recT: 0.5 }) },
        graze: { w: (c) => (c.d < 180 ? 1.2 : 0), cd: [2.6, 3.4], run: (K) => K.strafe({ tele: 0.34, v: 330, mult: 0.6 }) },
      },
      react: { close: "hopBack" }, closeD: 28,
      *low(K) {
        K.A.sound("warn", 0.6);
        for (const q of allies(e, 240)) q.def.id === "af_crow" && (q._rallyT = 3);
        yield* K.plunge({ tele: 0.45, v: 400, mult: 0.9, stuckT: 0.8 });
      },
    });
  },
});

// ════ 불씨 정령 ════ 비행(자폭) — 터지기 전에
//   ★부풀어 터지기: 다가와 0.65 부풀었다 넓은 불 폭발(자기도 사라짐) · 불꽃 튀기기 0.4/—/0.5 · 몸 부딪기 0.36/0.5/0.4 (화상)
//   ★불꽃 꼬리: 지나간 자리에 작은 불 · 30%: 곧장 터지기(짧은 예고 0.5)
register("af_cinder", {
  ...X.pxCinder, speed: 60, sight: 220, atkMul: 1.2, altCap: 100,
  *brain(e, A) {
    const M = e.fz.mem;
    const pop = function* (K, tl = 0.65) {
      K.A.stop(1), (e.body.vx = e.body.vy = 0), K.A.tele(tl);
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), (e.body.vx = e.body.vy = 0), Math.random() < 0.5 && e.host.fx.burst("glow", e.cx, e.cy, 1, FIRE), yield 0);
      K.A.once("atk"), K.A.sound("explosion", 0.7), K.A.shake(2.5);
      e.host.fx.anim("ring", e.cx, e.cy, { scale: 3, tint: FIRE }), e.host.fx.burst("glow", e.cx, e.cy, 18, FIRE);
      yield* window(e, () => [e.cx - 64, e.cy - 64, 128, 128], () => e.hit(1.3, !1, "fire", BURN(0.14, 2.5), 1.2));
      fireAt(e, K.A, e.cx, 50, 3);
      used(e, "popped");
      e.hp = 0, e.die?.();
      yield 99;
    };
    yield* duel(e, A, {
      fly: !0, get keep() { (M.tr = (M.tr ?? 0) + 1) % 50 === 0 && A.dx * A.dx < 200 * 200 && fireAt(e, A, e.cx, 16, 1.2); return [0, 30]; }, alt: 20, seen: "wind", idle: { rx: 30, ry: 10, speed: 30 },
      moves: {
        pop: { w: () => (Math.hypot(A.dx, A.dy) < 46 ? 4 : 0), cd: [1, 1], run: (K) => pop(K) },
        sparks: { w: (c) => (c.d < 200 ? 1.4 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_fire", fan: 2, spread: 0.3, speed: 200, mult: 0.35, el: "fire", st: BURN(0.06, 1.5), scale: 0.6, recT: 0.5 }) },
        bump: { w: (c) => (c.d < 120 ? 1.2 : 0), cd: [2.6, 3.4], run: (K) => K.strafe({ tele: 0.36, v: 260, mult: 0.5, el: "fire", st: BURN(0.08, 1.5) }) },
      },
      *low(K) {
        for (let t = 0; t < 1 && Math.hypot(K.A.dx, K.A.dy) > 40; t += DT) (K.A.play("move"), K.A.flyTo(K.A.p.cx, K.A.p.body.y - 14, e.speed * 2.2), yield 0);
        yield* pop(K, 0.5);
      },
    });
  },
});

// ════ 그을린 망령 ════ 원거리(떠다님) — 다시 모이는 자리를 읽어라
//   등불 불덩이 둘 0.45/—/0.35/—/0.6 (화상) · ★재로 흩어지기: 맞으면 재가 되어 흩어졌다(맞지 않음) 조금 떨어진 곳에 모임 · ★등불 고리: 내 둘레에 불 고리 0.6/0.1
//   손 할퀴기 0.36/0.12/0.5 · 반응: 3타 연속이면 흩어지기 · 30%: 등불을 깨뜨려 넓은 불 장판 + 빨라짐
register("af_wraith", {
  ...X.pxWraith, speed: 60, sight: 280, atkMul: 0.9, altCap: 80,
  damage(e, dmg) {
    return e.fz?.mem.gone ? 0 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    M.gone = 0, e.sprite?.setVisible(!0);
    yield* duel(e, A, {
      fly: !0, keep: [100, 150], alt: 20, seen: "wind", idle: { rx: 30, ry: 8, speed: 24 },
      moves: {
        orbs: { w: (c) => (c.d < 260 ? 2.2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_fire", n: 2, gaps: [0.35], speed: 200, mult: 0.7, el: "fire", st: BURN(0.1, 2), ox: 10, oy: 16, recT: 0.6 }) },
        ring: {
          w: (c) => (c.d < 200 ? 1.4 : 0), cd: [4, 5],
          *run(K) {
            const p = K.A.p, x = p.cx, y = p.body.y - 16;
            K.A.tele(0.6), K.A.play("wind");
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.6 && e.host.fx.burst("glow", x + Math.cos(t * 20) * 30, y + Math.sin(t * 20) * 30, 1, FIRE), yield 0);
            K.A.once("atk"), K.A.sound("magic", 0.5), e.host.fx.anim("ring", x, y, { scale: 1.4, tint: FIRE });
            yield* window(e, () => [x - 30, y - 30, 60, 60], () => e.hit(0.8, !1, "fire", BURN(0.1, 2), 0.4));
            yield 0.6;
          },
        },
        claw: { w: (c) => (c.d < 40 && c.ay < 30 ? 1.8 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.36, fw: 22, fh: 24, dash: 80, mult: 0.8, fx: "slash", tint: FIRE, recT: 0.5 }) },
        scatter: {
          w: () => 0, cd: [3.5, 4.5], kind: "ranged",
          *run(K) {
            M.gone = 1, e.host.fx.burst("dust", e.cx, e.cy, 14, ASHC), e.sprite?.setVisible(!1);
            yield 0.7;
            e.body.x += (Math.random() < 0.5 ? -1 : 1) * 120, (e.body.y -= 10);
            e.host.fx.burst("dust", e.cx, e.cy, 14, ASHC), e.sprite?.setVisible(!0);
            M.gone = 0;
            yield 0.3;
          },
        },
      },
      react: { spam: "scatter" }, reactCd: [3, 4],
      *low(K) {
        K.A.tele(0.5), K.A.play("wind");
        yield 0.5;
        K.A.sound("breakHit", 0.5), fireAt(e, K.A, K.A.p.cx, 60, 3);
        e.speed *= 1.3;
        yield 0.5;
      },
    });
  },
});

// ════ [정예] 잿빛 드레이크 ════ 비행 거구 — 숨결 부채꼴 밖으로
//   ★불 숨결: 목을 젖혀 앞쪽 부채꼴로 불 1초 0.6/1.0/0.8 · 발톱 급강하 0.5/—/1.0 · 꼬리 휘두르기 0.45/0.12/0.6 (둘레) · ★잿불 폭격: 위로 날아 불덩이 넷 떨굼 0.6
//   스치기 0.4/0.6/0.5 · 날개 돌풍(재 · 눈부심) 0.5
//   반응 2: 붙으면 꼬리 · 시전엔 숨결 · 자세(50%): ★몸에 불이 붙어 급강하 끝에 불 장판, 숨결이 길게 · 30%: 폭격 둘 + 숨결 → 2초 내려앉음
register("af_drake", {
  ...X.pxDrake, speed: 110, sight: 320, atkMul: 1.6, altCap: 150,
  *brain(e, A) {
    const M = e.fz.mem;
    const breath = function* (K) {
      K.A.face(), (e.body.vx *= 0.2), (e.body.vy *= 0.2), K.A.tele(0.6);
      for (let t = 0; t < 0.6; t += DT) (K.A.play("wind"), (e.body.vx *= 0.9), (e.body.vy *= 0.9), yield 0);
      K.A.play("breath"), K.A.sound("magic", 0.6);
      const dur = M.burn ? 1.5 : 1;
      for (let t = 0, k = 0; t < dur; t += DT) {
        e.body.vx *= 0.9, e.body.vy *= 0.9;
        if (t > k * 0.1) (k++, K.A.shoot({ sprite: "p_fire", speed: 240, gravity: 120, life: 1.2, radius: 5 }, e.cx + e.facing * 34, e.body.y - 26, Math.atan2(K.A.p.body.y - 12 - (e.body.y - 26), K.A.p.cx - e.cx) + (Math.random() - 0.5) * 0.4, 0.4, { el: "fire", st: BURN(0.08, 2) }));
        yield 0;
      }
      K.A.play("rec");
      yield 0.8;
    };
    const bomb = function* (K) {
      for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 150, e.speed * 1.4), yield 0);
      K.A.tele(0.6), K.A.play("wind");
      for (let t = 0; t < 0.6; t += DT) (e.body.vx *= 0.85, e.body.vy *= 0.85, yield 0);
      K.A.once("atk"), K.A.sound("explosion", 0.4);
      for (let k = 0; k < 4; k++) (K.A.shoot({ sprite: "p_fire", speed: 60, gravity: 700, life: 1.6, radius: 6 }, e.cx, e.body.y, Math.PI / 2 + (k - 1.5) * 0.25, 0.6, { el: "fire", st: BURN(0.1, 2), opts: { scale: 1.2, onDone: (pr) => fireAt(e, K.A, pr.x, 26, 2) } }), yield 0.1);
      yield 0.6;
    };
    const dive = (K, o = {}) => K.plunge({ tele: 0.5, v: 400, mult: 1.4, stuckT: 1, el: "fire", st: BURN(0.1, 2), ...o });
    yield* duel(e, A, {
      fly: !0, keep: [110, 150], alt: 90, seen: "wind", seenSound: "bossRoar", idle: { rx: 80, ry: 18 },
      moves: {
        breath: { w: (c) => (c.d < 260 ? 2 : 0), cd: [3.5, 5], kind: "ranged", run: breath },
        dive: { w: (c) => (c.d < 220 ? 1.8 : 0), cd: [3.5, 5], *run(K) { yield* dive(K); M.burn && fireAt(e, K.A, e.cx, 40, 2); } },
        tail: { w: (c) => (c.d < 64 ? 2 : 0), cd: [2, 3], run: (K) => K.area({ tele: 0.45, r: 60, h: 40, mult: 1.2, knock: 1.6, tint: FIRE, dust: ASHC, recT: 0.6 }) },
        bomb: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [5.5, 7], kind: "ranged", run: bomb },
        graze: { w: (c) => (c.d < 200 ? 1.2 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.4, v: 340, mult: 1, el: "fire" }) },
        gust: {
          w: (c) => (c.d < 150 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.face(), K.A.tele(0.5), K.A.play("wind");
            yield 0.5;
            K.A.sound("dash", 0.6);
            for (let k = 0; k < 14; k++) e.host.fx.burst("dust", e.cx + e.facing * (20 + Math.random() * 120), e.cy + (Math.random() - 0.5) * 60, 1, ASHC);
            yield* window(e, () => [e.facing > 0 ? e.cx : e.cx - 140, e.cy - 60, 140, 120], () => (K.A.blind(1), (K.A.p.body.vx = e.facing * 300)));
            yield 0.5;
          },
        },
      },
      react: { close: "tail", cast: "breath" }, closeD: 40, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.burn = 1; K.A.play("breath"), K.A.sound("bossRoar", 0.6); e.host.fx.burst("glow", e.cx, e.cy, 16, FIRE); yield 0.8; } },
      *low(K) {
        yield* bomb(K);
        yield* bomb(K);
        yield* breath(K);
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = Math.min(200, e.body.vy + 20)), yield 0);
      },
    });
  },
});

// ════ 향로 정령 ════ 지원(비행) — 연기 밖으로
//   ★매캐한 연기: 독 연기 장판이 잠깐 머묾 0.5 · 향 흔들기: 둘레 동료를 독려(빠르게) 0.7 끊김 · 향 덩이 던지기 0.45/—/0.5 · ★연기 장막: 1.5초 눈부심 둘레
//   반응: 붙으면 뒤로 · 30%: 향로를 엎어 넓은 연기
register("af_censer", {
  ...X.pxCenser, speed: 50, sight: 240, atkMul: 0.8, altCap: 100,
  *brain(e, A) {
    const smoke = (x, r = 50, dur = 3) => { const gy = groundY(e, x); e.host.fx.burst("dust", x, gy - 10, 12, 0x9a9080); A.zone(x, gy, r, dur, 0.1, { el: "poison", st: POIS(0.1, 2), kind: "slime" }); };
    yield* duel(e, A, {
      fly: !0, keep: [90, 140], alt: 40, seen: "wind", idle: { rx: 30, ry: 8, speed: 24 },
      moves: {
        smoke: { w: (c) => (c.d < 200 ? 2 : 0), cd: [3.5, 4.5], *run(K) { K.A.tele(0.5), K.A.play("wind"); const x = K.A.p.cx; yield 0.5; K.A.once("atk"), K.A.sound("splat", 0.4); smoke(x); yield 0.5; } },
        sway: {
          w: () => (allies(e, 200).length ? 1.2 : 0), cd: [7, 9], kind: "ranged",
          *run(K) { if (!(yield* K.channel({ tele: 0.7, anim: "wind", col: 0xd0c080 }))) return; K.A.sound("buff", 0.5); for (const q of allies(e, 200)) (q._rallyT = 4), e.host.fx.burst("glow", q.cx, q.cy, 5, 0xd0c080); },
        },
        lump: { w: (c) => (c.d < 240 ? 1.6 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "p_fire", g: 420, mult: 0.45, el: "fire", st: BURN(0.06, 1.5), scale: 0.7, foes: !1, recT: 0.5 }) },
        veil: {
          w: (c) => (c.d < 120 ? 1 : 0), cd: [5, 6.5],
          *run(K) { K.A.tele(0.45), K.A.play("wind"); yield 0.45; K.A.once("atk"); for (let k = 0; k < 16; k++) e.host.fx.burst("dust", e.cx + (Math.random() - 0.5) * 140, e.cy + (Math.random() - 0.5) * 80, 1, 0x9a9080); yield* window(e, () => [e.cx - 80, e.cy - 50, 160, 100], () => K.A.blind(1.5)); yield 0.5; },
        },
      },
      react: { close: "hopBack" }, closeD: 50,
      *low(K) { K.A.tele(0.6), K.A.play("wind"); yield 0.6; K.A.once("atk"), K.A.sound("splat", 0.7); smoke(e.cx, 90, 4); yield 0.6; },
    });
  },
});

// ════ 불박쥐 ════ 비행 — 갈지자를 읽어라
//   ★갈지자 들이받기: 갈지자로 날며 불씨를 흘리고 들이받음 0.4/0.8/0.5 · 불 초음파 0.4/—/0.5 · 내리꽂기 0.4/—/0.8
//   반응: 붙으면 위로 · 30%: 몸에 불을 둘러 맴돌며 들이받기 셋
register("af_bat", {
  ...X.pxFireBat, speed: 140, sight: 260, atkMul: 0.8, altCap: 120,
  *brain(e, A) {
    const zig = function* (K, tl = 0.4) {
      K.A.face(), K.A.tele(tl), K.A.play("wind");
      for (let t = 0; t < tl; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, yield 0);
      K.A.play("atk"), K.A.sound("dash", 0.4);
      const d = dirTo(K.A), ty = K.A.p.body.y - 14;
      let hit = !1, z = 0;
      for (let t = 0; t < 0.8; t += DT) {
        e.body.vx = d * 300, e.body.vy = (ty - e.body.y) * 5 + Math.sin(t * 18) * 160;
        (z -= DT) <= 0 && ((z = 0.15), fireAt(e, K.A, e.cx, 12, 1));
        !hit && e.playerInRect(e.cx - 12, e.body.y - 16, 24, 20) && ((hit = !0), e.hit(0.7, !0, "fire", BURN(0.08, 2), 0.6));
        yield 0;
      }
      e.body.vy = -160;
      yield 0.5;
    };
    yield* duel(e, A, {
      fly: !0, keep: [80, 120], alt: 50, seen: "wind", idle: { rx: 50, ry: 18, speed: 70, f: 1.6 },
      moves: {
        zig: { w: (c) => (c.d < 200 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => zig(K) },
        sonic: { w: (c) => (c.d < 220 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_wave", speed: 200, mult: 0.4, el: "fire", tint: FIRE, recT: 0.5 }) },
        dive: { w: (c) => (c.d < 160 ? 1.4 : 0), cd: [2.6, 3.4], run: (K) => K.plunge({ tele: 0.4, v: 360, mult: 0.8, el: "fire", stuckT: 0.8 }) },
      },
      react: { close: "hopBack" }, closeD: 28,
      *low(K) { for (let k = 0; k < 3; k++) yield* zig(K, k ? 0.34 : 0.45); },
    });
  },
});

// ════ 족쇄 망령 ════ 매복(떠다님) — 손을 피하라
//   ★족쇄 채우기: 손을 뻗어 붙잡으면 묶임 + 저주 피해 0.5/0.12/0.6 · 사슬 휘두르기 0.42/0.12/0.6 · ★사슬 끌기: 묶인 상대를 끌어당김
//   쇠공 던지기 0.45/—/0.6 · 반응: 같은 공격 3번이면 사라졌다 등 뒤로 · 30%: 사슬 셋을 사방으로
register("af_shackle", {
  ...X.pxShackle, speed: 70, sight: 240, atkMul: 0.9, altCap: 70,
  damage(e, dmg) {
    return e.fz?.mem.gone ? 0 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    M.gone = 0, e.sprite?.setVisible(!0);
    yield* duel(e, A, {
      fly: !0, keep: [40, 70], alt: 10, seen: "wind", idle: { rx: 30, ry: 10, speed: 30 },
      moves: {
        shackle: {
          w: (c) => (c.d < 56 && c.ay < 30 ? 2.2 : 0), cd: [3, 4],
          *run(K) {
            let got = !1;
            yield* K.strike({ tele: 0.5, fw: 34, fh: 26, dash: 80, mult: 0.5, st: STUN(0.8), knock: 0, onHit: () => (got = !0), recT: 0.1 });
            if (!got) return void (yield 0.5);
            used(e, "shackled");
            for (let t = 0; t < 0.8 && !K.A.p.dead; t += 0.4) (e.hit(0.2, !1, "dark", void 0, 0), e.host.fx.burst("glow", K.A.p.cx, K.A.p.cy, 4, 0x8a60a0), (K.A.p.body.vx = (e.cx - K.A.p.cx) * 3), yield 0.4);
            yield 0.4;
          },
        },
        chain: { w: (c) => (c.d < 60 && c.ay < 30 ? 1.6 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.42, fw: 50, fh: 20, mult: 0.8, knock: 1, fx: "slash", tint: 0xa0a0a8, recT: 0.6 }) },
        ball: { w: (c) => (c.d > 60 && c.d < 220 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "p_rock", g: 500, mult: 0.6, tint: 0x5a5a60, scale: 1, foes: !1, recT: 0.6 }) },
        blink: {
          w: () => 0, cd: [3.5, 4.5],
          *run(K) {
            M.gone = 1, e.sprite?.setVisible(!1);
            yield 0.6;
            const p = K.A.p, s = -(p.facing ?? 1) || 1;
            e.body.x = p.cx + s * 40 - e.body.w / 2, e.body.y = p.body.y - 6 - e.body.h;
            e.facing = -s, e.sprite?.setVisible(!0), (M.gone = 0);
            yield* K.strike({ tele: 0.4, fw: 30, fh: 26, mult: 0.8, knock: 1, recT: 0.6 });
          },
        },
      },
      react: { spam: "blink" }, reactCd: [3.5, 4.5],
      *low(K) {
        K.A.tele(0.5), K.A.play("wind");
        yield 0.5;
        K.A.once("atk"), K.A.sound("swing", 0.6);
        for (const a of [0, Math.PI, -Math.PI / 2]) K.A.shoot({ sprite: "p_rock", speed: 240, life: 0.8, radius: 5 }, e.cx, e.cy, a, 0.5, { st: STUN(0.4), opts: { tint: 0xa0a0a8, scale: 0.7 } });
        yield 0.6;
      },
    });
  },
});

// ════ [정예] 잿빛 불새 ════ 비행 거구 — 다시 살아난다
//   ★불 깃 비: 위에서 일곱 발 0.5/—/0.6 · 불타는 급강하 0.5/—/1.0 · ★잿더미 부활: 처음 쓰러지면 잿더미에서 체력 절반으로 다시 살아남(부활 중 1.5초 무방비, 1.4배)
//   날개 불꽃 부채 다섯 0.45/—/0.6 · 불 고리(둘레) 0.55/0.1/0.7 · 스치기 0.4/0.6/0.5
//   반응 2: 붙으면 불 고리 · 시전엔 부채 · 자세(부활 뒤): ★푸른 불 — 화상이 세고 비가 아홉 · 30%: 하늘 높이 올라 큰 불덩이 → 2초 내려앉음
register("af_phoenix", {
  ...X.pxPhoenix, speed: 120, sight: 320, atkMul: 1.6, altCap: 150,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && !M.reborn && dmg >= e.hp) {
      M.reborn = 1, (M.ashT = e.host.time.now + 1500);
      e.hp = Math.round(e.maxHp * 0.5);
      e.host.fx.burst("glow", e.cx, e.cy, 24, FIRE), e.host.fx.anim("ring", e.cx, e.cy, { scale: 3, tint: FIRE });
      e.fz.gen = null;
      return 0;
    }
    return M && e.host.time.now < (M.ashT ?? 0) ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const blue = () => !!M.reborn;
    if (M.reborn && !M.rebornShown) {
      M.rebornShown = 1, used(e, "reborn");
      A.play("reborn"), A.stop(1);
      for (let t = 0; t < 1.5; t += DT) ((e.body.vx = 0), (e.body.vy = 60), Math.random() < 0.3 && e.host.fx.burst("glow", e.cx, e.cy, 2, 0x60c0ff), yield 0);
    }
    const col = () => (blue() ? 0x60c0ff : FIRE), burn = () => (blue() ? BURN(0.16, 3) : BURN(0.1, 2));
    const rain = function* (K) {
      K.A.stop(1), K.A.tele(0.5);
      yield K.A.once("rain");
      K.A.sound("magic", 0.5);
      const n = blue() ? 9 : 7;
      for (let k = 0; k < n; k++) (K.A.shoot({ sprite: "p_fire", speed: 0, gravity: 500, life: 2, radius: 5 }, K.A.p.cx + (k - (n - 1) / 2) * 26 + (Math.random() - 0.5) * 10, K.A.p.body.y - 160, 0, 0.55, { el: "fire", st: burn(), opts: { vx: 0, vy: 60, scale: 0.9, tint: col() } }), yield 0.08);
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [110, 150], alt: 100, seen: "wind", seenSound: "bossRoar", idle: { rx: 80, ry: 18 },
      moves: {
        rain: { w: (c) => (c.d < 220 ? 2 : 0), cd: [3.5, 4.5], kind: "ranged", run: rain },
        dive: { w: (c) => (c.d < 260 ? 1.8 : 0), cd: [3.5, 5], run: (K) => K.plunge({ tele: 0.5, v: 440, mult: 1.3, el: "fire", st: burn(), stuckT: 1 }) },
        fan: { w: (c) => (c.d < 260 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_fire", fan: 5, spread: 0.2, speed: 230, mult: 0.5, el: "fire", st: burn(), tint: col(), recT: 0.6 }) },
        ring: { w: (c) => (c.d < 70 ? 1.6 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.55, r: 60, h: 60, mult: 1.1, el: "fire", st: burn(), tint: col(), dust: ASHC, recT: 0.7 }) },
        graze: { w: (c) => (c.d < 200 ? 1.2 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.4, v: 340, mult: 1, el: "fire", st: burn() }) },
      },
      react: { close: "ring", cast: "fan" }, closeD: 40, reactCd: [3, 4],
      *low(K) {
        for (let t = 0; t < 0.7; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 200, e.speed * 1.6), yield 0);
        K.A.tele(0.8), K.A.play("rain"), K.A.sound("bossRoar", 0.5);
        for (let t = 0; t < 0.8; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, Math.random() < 0.5 && e.host.fx.burst("glow", e.cx, e.cy + 20, 2, col()), yield 0);
        K.A.shoot({ sprite: "p_fire", speed: 80, gravity: 600, life: 2, radius: 12 }, e.cx, e.cy + 20, Math.atan2(K.A.p.body.y - e.cy, K.A.p.cx - e.cx), 1.3, { el: "fire", st: burn(), opts: { scale: 2.4, tint: col(), onDone: (pr) => fireAt(e, K.A, pr.x, 60, 3) } });
        yield 0.6;
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = Math.min(200, e.body.vy + 20)), yield 0);
      },
    });
  },
});
