// 보그플로트 몬스터 12종 행동 (그림은 px_bf.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_bf.js";
import { DT, POIS, STUN, CHILL, BURN, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const BOGC = 0xd8f0a0, MUDC = 0x5a4a34, BLOODC = 0xc03030;
const mudPool = (e, A, x, w = 44, dur = 3) => {
  const gy = groundY(e, x);
  A.zone(x, gy, w, dur, 0.03, { el: "earth", st: CHILL(0.4, 1.2), kind: "slime" });
  for (let k = 0; k < 6; k++) e.host.fx.burst("dust", x + (Math.random() - 0.5) * w, gy - 3, 1, MUDC);
};
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 들러붙어 빨기: 붙으면 tick마다 조금씩 + 회복. 구르면 떨어짐
function* latch(K, o = {}) {
  const { e, A } = K;
  used(e, "latchHit");
  let z = 0;
  for (let t = 0; t < (o.dur ?? 1.2) && !A.p.dead; t += DT) {
    if (A.p.iframes > 0 && t > 0.15) break;
    A.play(o.anim ?? "atk");
    e.body.x = A.p.cx - e.body.w / 2 + e.facing * -8, e.body.y = A.p.body.y - (o.oy ?? 16), e.body.vx = e.body.vy = 0;
    if ((z -= DT) <= 0) (z = o.tick ?? 0.3), e.hit(o.mult ?? 0.15, !1, "phys", void 0, 0), (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (o.heal ?? 0.04))), e.host.fx.burst("glow", e.cx, e.cy, 2, BLOODC);
    yield 0;
  }
  e.body.vx = -dirTo(A) * 140, e.body.vy = -160;
  A.play("rec");
  yield 0.5;
}

// ════ 늪 왜가리 ════ 기다리는 근접 — 목이 움츠러들면
//   ★단검 부리: 꼼짝 않다가 목을 움츠려(0.5) 길게 찌름 (출혈) → 한 걸음 물러섬 · 짧은 쪼기 둘 0.36 · ★물고기 낚아 던지기: 땅을 찍어 진흙 덩이를 던짐 0.45 · 날개 펴 뛰어 물러나기
//   반응: 3타 연속이면 물러나기 · 30%: 긴 찌르기 둘
register("bf_heron", {
  ...X.pxHeron, speed: 40, sight: 240, atkMul: 1,
  *brain(e, A) {
    const lance = function* (K, o = {}) {
      yield* K.strike({ tele: 0.5, dash: 120, fw: 64, fh: 12, y: -10, mult: 1.1, st: BLEED(0.06, 2), knock: 0.8, fx: "slash", tint: 0xe0e0d0, recT: 0.2, ...o });
      e.body.vx = -e.facing * 140;
      yield 0.4;
    };
    yield* duel(e, A, {
      keep: [60, 80], seen: "wind", idle: { speed: 12, range: 40 },
      moves: {
        lance: { w: (c) => (c.d > 30 && c.d < 84 && c.ay < 24 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => lance(K) },
        peck: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.6, 2.2], *run(K) { yield* K.strike({ tele: 0.36, fw: 30, fh: 16, mult: 0.5, knock: 0.2, recT: 0.08 }); yield* K.strike({ tele: 0.32, fw: 30, fh: 16, mult: 0.6, knock: 1, recT: 0.5 }); } },
        fling: { w: (c) => (c.d > 80 && c.d < 240 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "sl_glob", mult: 0.6, el: "earth", st: CHILL(0.4, 1.2), tint: MUDC, chunk: MUDC, scale: 0.8, sound: "splat", foes: !1, onLand: (x) => mudPool(e, K.A, x, 40, 2.4), recT: 0.6 }) },
      },
      react: { spam: "hopBack" }, reactCd: [3, 4],
      *low(K) { yield* lance(K, { recT: 0.1 }); yield* lance(K, { tele: 0.4 }); },
    });
  },
});

// ════ 갈대 인형 ════ 근접 — 울음이 끝나면
//   갈대 손톱 두 번 할퀴기 0.4/0.32 · ★사슴 머리뼈 울음: 0.6 → 둘레 느려짐 · ★갈대 뿌리 휘감기: 내 발밑 0.55 → 묶임 · 몸 던지기(쓰러지듯) 0.5/0.12/1.0
//   반응: 등 뒤엔 울음 · 30%: ★불이 붙어 0.5배 빨라지고 할퀴기에 화상 (몸이 타서 피해 1.3배)
register("bf_effigy", {
  ...X.pxEffigy, speed: 34, sight: 240, atkMul: 1,
  damage(e, dmg) {
    return e.fz?.mem.lit ? dmg * 1.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const st = () => (M.lit ? BURN(0.06, 2) : void 0);
    yield* duel(e, A, {
      keep: [0, 36], seen: "wail", idle: { speed: 12, range: 40 },
      moves: {
        claws: { w: (c) => (c.d < 50 && c.ay < 24 ? 2.4 : 0), cd: [1.8, 2.6], *run(K) { yield* K.strike({ tele: 0.4, dash: 70, fw: 30, fh: 26, mult: 0.6, st: st(), knock: 0.2, fx: "slash", tint: BOGC, recT: 0.08 }); yield* K.strike({ tele: 0.32, dash: 70, fw: 30, fh: 26, mult: 0.7, st: st(), knock: 1, fx: "slash", tint: BOGC, recT: 0.6 }); } },
        wail: { w: (c) => (c.d < 90 ? 1.2 : 0), cd: [5, 6.5], run: (K) => K.area({ wind: "wail", atk: "wail", tele: 0.6, r: 80, h: 70, mult: 0.2, st: CHILL(0.5, 2), knock: 0, tint: 0xd0e0ff, sound: "bossRoar", shake: 1, recT: 0.5 }) },
        roots: { w: (c) => (c.d < 220 ? 1.4 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.spike({ tele: 0.55, n: 1, h: 30, w: 30, mult: 0.4, st: STUN(0.7), col: 0x8a9a50, tellC: MUDC }) },
        fall: { w: (c) => (c.d < 70 && c.ay < 24 ? 1 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.5, dash: 160, fw: 40, fh: 30, mult: 1, st: st(), knock: 1.2, fx: "heavy", tint: MUDC, recT: 1 }) },
      },
      react: { behind: "wail" }, reactCd: [3.5, 4.5],
      *low(K) { M.lit = 1, (e.speed *= 1.5); K.A.play("wail"), K.A.sound("explosion", 0.5); glowOn(e, 0xff8030, 99); e.host.fx.burst("spark", e.cx, e.cy, 12, 0xff8030); yield 0.6; },
    });
  },
});

// ════ 이탄 미라 ════ 느림보 — 붙잡히지 마라
//   ★팔 뻗어 붙잡기: 0.55 → 묶임 1초 + 끌어당겨 박치기 · 늪 진흙 토하기(웅덩이) 0.5 · 내려치기 0.45/0.12/0.7 · ★이탄 굳히기: 1초 0.4배, 끝에 진흙 튐
//   반응: 3타 연속이면 굳히기 · 30%: 진흙 셋 토하고 다가옴
register("bf_mummy", {
  ...X.pxMummy, speed: 24, sight: 220, atkMul: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.peatT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const spit = (K, o = {}) => K.toss({ wind: "spit", atk: "spit", tele: 0.5, sprite: "sl_glob", mult: 0.6, el: "earth", st: CHILL(0.4, 1.2), tint: MUDC, chunk: MUDC, sound: "splat", foes: !1, onLand: (x) => mudPool(e, K.A, x, 44, 3), recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [0, 50], seen: "wind", idle: { speed: 8, range: 30 },
      moves: {
        grab: {
          w: (c) => (c.d < 70 && c.ay < 24 ? 2 : 0), cd: [3.5, 4.5],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.55, fw: 66, fh: 22, mult: 0.3, st: STUN(1), knock: 0, recT: 0.05 });
            if (!hit) return void (yield 0.8);
            for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 20 - K.A.p.cx) * 6, yield 0);
            yield* K.strike({ tele: 0.32, fw: 30, fh: 26, mult: 0.8, knock: 1.4, fx: "heavy", tint: MUDC, recT: 0.6 });
          },
        },
        spit: { w: (c) => (c.d > 50 && c.d < 220 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => spit(K) },
        club: { w: (c) => (c.d < 46 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.45, dash: 60, fw: 34, fh: 28, mult: 1, knock: 1.2, fx: "heavy", tint: MUDC, recT: 0.7 }) },
        peat: {
          w: () => 0, cd: [4.5, 6],
          *run(K) {
            M.peatT = e.host.time.now + 1000;
            K.A.stop(1), K.A.play("hurt"), K.A.sound("block", 0.4), glowOn(e, MUDC, 1);
            yield 1;
            K.A.sound("splat", 0.5);
            for (let k = 0; k < 4; k++) K.A.shoot({ sprite: "sl_glob", speed: 170, gravity: 500, life: 1, radius: 5 }, e.cx, e.cy - 6, -Math.PI / 2 + (k - 1.5) * 0.6, 0.3, { el: "earth", opts: { tint: MUDC, scale: 0.6 } });
            yield 0.4;
          },
        },
      },
      react: { spam: "peat" }, reactCd: [3.5, 4.5],
      *low(K) { yield* spit(K, { n: 3, gap: 0.15, spread: 130, recT: 0.3 }); e.speed *= 1.4; },
    });
  },
});

// ════ [정예] 늪 하마 ════ 돌격 거구 — 땅울림 사이로
//   ★고개 숙이고 돌진: 땅을 울리며 0.7 (벽에 박으면 어지러움) · 입 쩍 벌려 물기 0.6/0.15/0.9 (출혈) · 앞발 내려찍기 → 진흙 물결 둘 0.6 · ★잠수: 진흙에 잠겼다 내 발밑에서 솟음 0.6
//   ★하품 위협: 0.5 → 둘레 굳힘 · 엉덩이 밀치기(뒤) 0.4
//   반응 2: 등 뒤엔 엉덩이 · 3타 연속이면 하품 · 자세(50%): ★화가 나 돌진이 왕복 둘 · 30%: 돌진 셋 → 2초 숨참
register("bf_hippo", {
  ...X.pxHippo, speed: 34, sight: 280, atkMul: 1.8, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.underT ?? 0) ? dmg * 0.2 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const charge = (K, o = {}) => K.rush({ wind: "wind", run: "charge", tele: 0.7, v: 280, dur: 1.2, mult: 1.5, knock: 2.2, fw: 36, fh: 34, stunT: 1.6, dust: MUDC, recT: 0.9, ...o });
    const stomp = (K, o = {}) => K.area({ tele: 0.6, r: 46, h: 30, mult: 1.3, shake: 3, tint: BOGC, dust: MUDC, recT: 0.9, after: function* (h, x, y) { for (const d of [-1, 1]) K.A.shoot({ sprite: "p_wave", speed: 230, life: 1.2, radius: 10 }, x + d * 40, y - 8, d > 0 ? 0 : Math.PI, 0.6, { el: "earth", opts: { tint: MUDC } }); }, ...o });
    yield* duel(e, A, {
      keep: [60, 120], seen: "wind", seenSound: "bossRoar", idle: { speed: 10, range: 50 },
      moves: {
        charge: { w: (c) => (c.d < 260 && c.ay < 30 ? 2 : 0), cd: [3.5, 4.5], *run(K) { const r = yield* charge(K, M.mad ? { stun: !1, recT: 0.1 } : {}); if (M.mad && r !== "broken") (e.facing = dirTo(K.A)), yield* charge(K, { tele: 0.5 }); } },
        bite: { w: (c) => (c.d < 60 && c.ay < 34 ? 2 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.6, dash: 90, fw: 44, fh: 34, mult: 1.5, st: BLEED(0.08, 2.5), knock: 1.4, fx: "heavy", tint: BLOODC, win: 0.15, recT: 0.9 }) },
        stomp: { w: (c) => (c.d < 200 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => stomp(K) },
        dive: {
          w: (c) => (c.d > 80 ? 1 : 0), cd: [7, 9],
          *run(K) {
            K.A.stop(1), K.A.play("hurt"), K.A.sound("splat", 0.8), mudPool(e, K.A, e.cx, 60, 2);
            M.underT = e.host.time.now + 2200;
            for (let t = 0; t < 1.4 && Math.abs(K.A.dx) > 14; t += DT) (K.A.walk(dirTo(K.A), e.speed * 3, { climb: !1 }), Math.random() < 0.3 && e.host.fx.burst("dust", e.cx, e.body.y - 2, 1, MUDC), yield 0);
            K.A.stop(1), K.A.tele(0.6, { bar: [e.cx, 90] });
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.5 && e.host.fx.burst("dust", e.cx + (Math.random() - 0.5) * 70, e.body.y - 2, 1, MUDC), yield 0);
            M.underT = 0;
            K.A.once("atk"), K.A.sound("explosion", 0.7), K.A.shake(3), mudPool(e, K.A, e.cx, 70, 2.5);
            yield* window(e, () => [e.cx - 44, e.body.y - 60, 88, 60], () => (e.hit(1.3, !1, "earth", void 0, 1.4), (K.A.p.body.vy = -420)));
            K.A.play("rec");
            yield 0.9;
          },
        },
        yawn: { w: (c) => (c.d < 80 ? 0.8 : 0), cd: [5, 6.5], run: (K) => K.area({ tele: 0.5, r: 64, h: 60, mult: 0.2, st: STUN(0.6), knock: 0.4, tint: BOGC, sound: "bossRoar", shake: 1, recT: 0.6 }) },
        rump: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 36, fh: 30, back: -40, mult: 1, knock: 2, recT: 0.6 }) },
      },
      react: { behind: "rump", spam: "yawn" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.mad = 1; K.A.play("wind"), K.A.sound("bossRoar", 0.6); glowOn(e, BLOODC, 99); yield 0.8; } },
      *low(K) { for (let k = 0; k < 3; k++) { e.facing = dirTo(K.A); yield* charge(K, { tele: k ? 0.5 : 0.7, stun: !1, recT: k < 2 ? 0.15 : 2 }); } },
    });
  },
});

// ════ 흡혈 모기 ════ 비행 — 배가 부르면 느려진다
//   ★바늘 찌르기 내리꽂기 0.45 → 맞으면 들러붙어 빨기(체력 채움, 구르면 떨어짐) · 앵앵 맴돌기 스치기 0.34/0.5 · 침 셋 쏘기 0.4 · 배 부름: 빨고 나면 4초 느려지고 피해 1.3배
//   반응: 붙으면 위로 · 30%: 마구 찌르기 셋
register("bf_mosquito", {
  ...X.pxMosquito, speed: 100, sight: 260, atkMul: 0.8, altCap: 120,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.fedT ?? 0) ? dmg * 1.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const stab = function* (K, o = {}) {
      e.body.vx *= 0.2, e.body.vy *= 0.2;
      const p = K.A.p;
      K.A.face(), K.A.tele(o.tele ?? 0.45);
      for (let t = 0; t < (o.tele ?? 0.45); t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, K.A.play("wind"), yield 0);
      K.A.once("atk"), K.A.sound("dash", 0.4);
      const dx = p.cx - e.cx, dy = p.body.y - 14 - e.body.y, L = Math.hypot(dx, dy) || 1;
      let hit = !1;
      for (let t = 0; t < 0.6 && !hit; t += DT) (e.body.vx = (dx / L) * 360, e.body.vy = (dy / L) * 360, (hit = e.playerInRect(e.cx - 10, e.body.y - 16, 20, 20) && !(p.iframes > 0)), yield 0);
      if (!hit) return void (K.A.play("move"), yield 0.6);
      e.hit(0.5, !1, "phys", BLEED(0.04, 1.5), 0.2);
      if (o.suck === !1) return void (yield 0.2);
      yield* latch(K, { dur: 1, mult: 0.12, heal: 0.05 });
      M.fedT = e.host.time.now + 4000;
    };
    const fed = () => e.host.time.now < (M.fedT ?? 0);
    yield* duel(e, A, {
      fly: !0, keep: [70, 110], alt: 50, seen: "wind", idle: { rx: 40, ry: 16, speed: 40 },
      get stance() { return fed() ? "fed" : "idle"; },
      moves: {
        stab: { w: (c) => (c.d < 200 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => stab(K, fed() ? { tele: 0.6 } : {}) },
        buzz: { w: (c) => (c.d < 180 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.strafe({ tele: 0.34, v: fed() ? 220 : 320, mult: 0.5 }) },
        darts: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_thorn", n: 3, gaps: [0.14], speed: 240, mult: 0.3, st: BLEED(0.03, 1.5), tint: BLOODC, scale: 0.7, recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { for (let k = 0; k < 3; k++) yield* stab(K, { tele: k ? 0.36 : 0.45, suck: !1 }); },
    });
  },
});

// ════ 안개 아귀 ════ 매복 근접 — 불빛을 따라가지 마라
//   ★등불 흔들기: 0.6 → 나를 앞으로 끌어당김 (구르면 끊김) → 바로 덥석 · 바늘 이빨 덥석 0.45/0.15/0.8 · 등불 터뜨리기(눈부심) 0.5 · 지느러미 뛰어 덮치기 0.5
//   반응: 3타 연속이면 눈부심 · 30%: 끌어당기기 → 덥석 둘
register("bf_angler", {
  ...X.pxAngler, speed: 50, sight: 280, atkMul: 1,
  *brain(e, A) {
    const chomp = (K, o = {}) => K.strike({ tele: 0.45, dash: 80, fw: 40, fh: 30, mult: 1.2, knock: 1.2, fx: "heavy", tint: 0xe0e0c0, sound: "punch", win: 0.15, recT: 0.8, ...o });
    const lure = function* (K) {
      K.A.face(), K.A.stop(1), K.A.tele(0.6), K.A.play("lure");
      yield 0.6;
      K.A.sound("magic", 0.4);
      for (let t = 0; t < 0.9; t += DT) {
        const p = K.A.p;
        if (p.iframes > 0 && t > 0.1) break;
        Math.abs(p.cx - e.cx) > 34 && Math.abs(p.cx - e.cx) < 220 && (p.body.vx += (e.cx > p.cx ? 1 : -1) * 900 * DT);
        Math.random() < 0.4 && e.host.fx.burst("glow", e.cx + e.facing * 16, e.body.y - 40, 1, BOGC);
        yield 0;
      }
    };
    yield* duel(e, A, {
      keep: [60, 110], seen: "lure", idle: { speed: 12, range: 40 },
      air: !0, moves: {
        lure: { w: (c) => (c.d > 50 && c.d < 200 ? 1.8 : 0), cd: [4.5, 6], kind: "ranged", *run(K) { yield* lure(K); yield* chomp(K, { tele: 0.36 }); } },
        chomp: { w: (c) => (c.d < 54 && c.ay < 30 ? 2.4 : 0), cd: [1.8, 2.6], run: (K) => chomp(K) },
        flash: { w: (c) => (c.d < 90 ? 1 : 0), cd: [5, 6.5], run: (K) => K.area({ wind: "lure", atk: "lure", tele: 0.5, r: 70, h: 70, mult: 0.2, knock: 0.3, tint: BOGC, sound: "explosion", shake: 1, recT: 0.5, after: function* (hit) { hit && K.A.blind(1.5); } }) },
        flop: { w: (c) => (c.d > 50 && c.d < 140 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.pounce({ tele: 0.5, vy: 260, r: 26, mult: 0.9, recT: 0.6 }) },
      },
      react: { spam: "flash" }, reactCd: [3.5, 4.5],
      *low(K) { yield* lure(K); yield* chomp(K, { tele: 0.36, recT: 0.1 }); yield* chomp(K, { tele: 0.36 }); },
    });
  },
});

// ════ 늪 검은고니 ════ 비행 — 쉿 소리 뒤의 바람
//   ★쉿 날갯짓 바람: 0.5 → 앞쪽을 크게 밀어냄 · 목 뻗어 쪼며 덮치기 0.45 · 날개 내려치기 0.4/0.12 · ★목 휘감기: 0.5 → 묶고 쪼기
//   반응: 붙으면 날갯짓 · 30%: 바람 → 쪼며 덮치기 둘
register("bf_swan", {
  ...X.pxSwan, speed: 100, sight: 260, atkMul: 0.9, altCap: 110,
  *brain(e, A) {
    const gust = function* (K) {
      K.A.face(), K.A.tele(0.5), K.A.play("hiss"), K.A.sound("bossRoar", 0.2);
      yield 0.5;
      K.A.once("atk"), K.A.sound("dash", 0.5);
      for (let t = 0; t < 0.6; t += DT) {
        const p = K.A.p;
        Math.sign(p.cx - e.cx) === e.facing && Math.abs(p.cx - e.cx) < 170 && Math.abs(p.cy - e.cy) < 90 && !(p.iframes > 0) && (p.body.vx += e.facing * 950 * DT);
        Math.random() < 0.4 && e.host.fx.burst("dust", e.cx + e.facing * (20 + Math.random() * 130), e.cy + (Math.random() - 0.5) * 40, 1, 0xd0d8e0);
        yield 0;
      }
      yield 0.5;
    };
    const peck = (K, o = {}) => K.plunge({ tele: 0.45, v: 380, mult: 0.9, stuckT: 0.8, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [80, 120], alt: 40, seen: "hiss", idle: { rx: 60, ry: 12, speed: 40 },
      moves: {
        gust: { w: (c) => (c.d < 170 ? 1.6 : 0), cd: [4, 5], run: gust },
        peck: { w: (c) => (c.d < 220 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => peck(K) },
        wing: { w: (c) => (c.d < 50 && c.ay < 40 ? 1.8 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.4, fw: 36, fh: 30, mult: 0.8, knock: 1.2, fx: "slash", tint: 0x303030, recT: 0.5 }) },
        coil: { w: (c) => (c.d < 56 && c.ay < 40 ? 1.2 : 0), cd: [4.5, 6], *run(K) { const h = yield* K.strike({ tele: 0.5, fw: 40, fh: 30, mult: 0.3, st: STUN(0.8), knock: 0, recT: 0.1 }); h && (yield* K.strike({ tele: 0.32, fw: 30, fh: 30, mult: 0.7, knock: 1, recT: 0.5 })); } },
      },
      react: { close: "gust" }, closeD: 34, reactCd: [3, 4],
      *low(K) { yield* gust(K); yield* peck(K, { stuckT: 0.15 }); yield* peck(K, { tele: 0.36 }); },
    });
  },
});

// ════ [정예] 늪 히드라 ════ 거구 — 어느 머리가 움직이나
//   ★세 머리 번갈아 물기: 앞(0.45) · 뒤(0.45) 머리가 따로 예고 · 가운데 독 뿜기 → 독 웅덩이 셋 0.6 · 머리 셋 내려찍기 0.6/0.1/1.0 · 꼬리 휩쓸기 0.5
//   ★머리 다시 자람: 맞은 머리가 늘어지면(0.9 끊김) 회복 · 늪 물 끼얹기(밀어냄) 0.5
//   반응 2: 등 뒤엔 뒤 머리 · 3타 연속이면 꼬리 · 자세(50%): ★머리가 하나 더 돋아 셋 연속 물기 · 30%: 세 머리 연속 + 독 → 2초 숨참
register("bf_hydra", {
  ...X.pxHydra, speed: 30, sight: 280, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const bite = (K, k, o = {}) => K.strike({ wind: k ? "bite2" : "bite1", atk: k ? "bite2" : "bite1", tele: 0.45, fw: 50, fh: 34, back: k ? -50 : 0, mult: 1.1, st: POIS(0.1, 2.5), knock: 1, fx: "heavy", tint: BOGC, recT: 0.6, ...o });
    const triple = function* (K, o = {}) { for (let k = 0; k < 3; k++) yield* bite(K, k % 2, { wind: "triple", atk: "triple", tele: k ? 0.36 : 0.5, back: 0, mult: 0.8, recT: k < 2 ? 0.08 : (o.recT ?? 0.9) }); };
    const spit = (K, o = {}) => K.toss({ wind: "spit", atk: "spit", tele: 0.6, sprite: "sl_glob", n: 3, gap: 0.14, spread: 120, mult: 0.6, el: "poison", st: POIS(0.1, 2.5), tint: 0x90d050, chunk: 0x90d050, sound: "splat", foes: !1, onLand: (x) => K.A.zone(x, groundY(e, x), 44, 3, 0.05, { el: "poison", st: POIS(0.1, 2.5), kind: "slime" }), recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [20, 60], seen: "triple", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        bite: { w: (c) => (c.d < 70 && c.ay < 40 ? 2.2 : 0), cd: [2, 2.8], *run(K) { if (M.extra) yield* triple(K); else yield* bite(K, 0); } },
        spit: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => spit(K) },
        slam: { w: (c) => (c.d < 80 && c.ay < 40 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.area({ wind: "triple", atk: "triple", tele: 0.6, r: 60, fwd: 30, h: 34, mult: 1.4, shake: 3, tint: BOGC, dust: MUDC, recT: 1 }) },
        tail: { w: (c) => (c.d < 70 ? 1 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.5, r: 64, h: 26, mult: 1, knock: 1.8, tint: MUDC, recT: 0.7 }) },
        regrow: { w: (c) => (c.hp < 0.7 && c.d > 70 ? 1 : 0), cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, col: 0x90d050 }))) return; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.08); K.A.sound("buff", 0.5), glowOn(e, 0x90d050, 1.5); yield 0.4; } },
        splash: {
          w: (c) => (c.d < 160 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.face(), K.A.tele(0.5), K.A.play("spit");
            yield 0.5;
            K.A.once("atk"), K.A.sound("splat", 0.8);
            for (let t = 0; t < 0.5; t += DT) (Math.sign(K.A.p.cx - e.cx) === e.facing && Math.abs(K.A.p.cx - e.cx) < 160 && !(K.A.p.iframes > 0) && (K.A.p.body.vx += e.facing * 900 * DT), Math.random() < 0.5 && e.host.fx.burst("glow", e.cx + e.facing * (20 + Math.random() * 120), e.body.y - Math.random() * 40, 1, 0x80b0a0), yield 0);
            yield 0.5;
          },
        },
        back: { w: () => 0, cd: [2.5, 3.5], run: (K) => bite(K, 1) },
      },
      react: { behind: "back", spam: "tail" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.extra = 1; K.A.play("triple"), K.A.sound("bossRoar", 0.6); e.host.fx.burst("chunk", e.cx, e.body.y - 50, 12, 0x5a7a4a); yield 0.9; } },
      *low(K) { yield* triple(K, { recT: 0.2 }); yield* spit(K, { tele: 0.5, recT: 2 }); },
    });
  },
});

// ════ 안개 소금쟁이 ════ 비행(물 위) — 미끄러지기 전 멈춤
//   ★순간 미끄러지기: 멈춰 다리를 모았다(0.4) 쭉 미끄러져 와 찌름 · 긴 다리 걷어차기 0.36/0.12 · 물방울 튕기기 셋 0.4 · ★물 위 뛰어넘기: 머리 위로 넘어 뒤에서 찌름 0.45
//   반응: 붙으면 뒤로 · 30%: 미끄러지기 왕복 셋
register("bf_strider", {
  ...X.pxStrider, speed: 110, sight: 260, atkMul: 0.9, altCap: 60,
  *brain(e, A) {
    const skate = (K, o = {}) => K.strafe({ tele: 0.4, v: 400, mult: 0.8, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [90, 130], alt: 10, seen: "wind", idle: { rx: 60, ry: 4, speed: 40 },
      moves: {
        skate: { w: (c) => (c.d < 220 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => skate(K) },
        kick: { w: (c) => (c.d < 46 && c.ay < 30 ? 1.8 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.36, fw: 40, fh: 20, mult: 0.7, knock: 1.4, recT: 0.5 }) },
        drops: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_orb", n: 3, gaps: [0.14], speed: 220, g: 300, mult: 0.35, el: "ice", tint: 0xa0d0f0, scale: 0.6, recT: 0.5 }) },
        vault: {
          w: (c) => (c.d < 140 ? 1.2 : 0), cd: [4, 5],
          *run(K) {
            K.A.face(), K.A.tele(0.45), K.A.play("wind");
            yield 0.45;
            const d = dirTo(K.A), tx = K.A.p.cx + d * 50;
            K.A.sound("dash", 0.4);
            for (let t = 0; t < 0.5 && Math.abs(e.cx - tx) > 8; t += DT) (K.A.flyTo(tx, K.A.p.body.y - 70 + t * 100, e.speed * 3), yield 0);
            e.facing = -d;
            yield* K.strike({ tele: 0.32, dash: 120, fw: 34, fh: 30, mult: 0.8, knock: 1, fx: "slash", tint: 0xa0d0f0, recT: 0.6 });
          },
        },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { for (let k = 0; k < 3; k++) yield* skate(K, { tele: k ? 0.34 : 0.4 }); },
    });
  },
});

// ════ 안개 칠성장어 ════ 비행 — 빨판을 떼어내라
//   ★빨판 들러붙기: 물결치다 0.45 → 들러붙어 조금씩 빨기 (구르면 떨어짐) · 물결 스치기 0.36/0.5 · 이빨 고리 물기 0.4/0.12 (출혈) · ★안개 뿜기: 0.5 → 둘레 눈 흐림
//   반응: 붙으면 안개 · 30%: 들러붙기 둘
register("bf_lamprey", {
  ...X.pxLamprey, speed: 90, sight: 260, atkMul: 0.8, altCap: 110,
  *brain(e, A) {
    const suck = function* (K, tl = 0.45) {
      K.A.face(), K.A.tele(tl);
      for (let t = 0; t < tl; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, K.A.play("wind"), yield 0);
      K.A.once("atk"), K.A.sound("dash", 0.4);
      const p = K.A.p, dx = p.cx - e.cx, dy = p.body.y - 16 - e.body.y, L = Math.hypot(dx, dy) || 1;
      let hit = !1;
      for (let t = 0; t < 0.6 && !hit; t += DT) (e.body.vx = (dx / L) * 340, e.body.vy = (dy / L) * 340, (hit = e.playerInRect(e.cx - 12, e.body.y - 16, 24, 20) && !(p.iframes > 0)), yield 0);
      if (!hit) return void (K.A.play("move"), yield 0.6);
      yield* latch(K, { anim: "latch", dur: 1.4, mult: 0.15, heal: 0.04 });
    };
    yield* duel(e, A, {
      fly: !0, keep: [80, 120], alt: 40, seen: "wind", idle: { rx: 50, ry: 18, speed: 40 },
      moves: {
        suck: { w: (c) => (c.d < 200 ? 2.2 : 0), cd: [3, 4], run: (K) => suck(K) },
        graze: { w: (c) => (c.d < 180 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.strafe({ tele: 0.36, v: 320, mult: 0.6 }) },
        bite: { w: (c) => (c.d < 46 && c.ay < 40 ? 1.8 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.4, fw: 30, fh: 26, mult: 0.7, st: BLEED(0.05, 2), knock: 0.8, fx: "slash", tint: BLOODC, recT: 0.5 }) },
        mist: { w: () => 0, cd: [4.5, 6], run: (K) => K.area({ tele: 0.5, r: 60, h: 70, mult: 0.1, knock: 0.4, tint: 0xc0d0d0, dust: 0xc0d0d0, sound: "splat", shake: 0, recT: 0.5, after: function* (hit) { hit && K.A.blind(1.5); } }) },
      },
      react: { close: "mist" }, closeD: 30, reactCd: [3.5, 4.5],
      *low(K) { yield* suck(K, 0.45); yield* suck(K, 0.36); },
    });
  },
});

// ════ 독 연꽃 ════ 포대(못 움직임) — 꽃잎이 열리면
//   ★독 씨앗 다섯 부채: 꽃잎을 활짝 펴(0.55) · 꽃가루 웅덩이: 내 발밑 0.6 · ★뿌리 채찍: 가까우면 땅에서 덩굴 0.4/0.12 · ★꽃 오므리기: 1.2초 0.25배 (다시 피면 씨앗 셋)
//   반응: 3타 연속이면 오므리기 · 붙으면 덩굴 · 30%: 꽃잎 둘레로 씨앗 열둘
register("bf_lotus", {
  ...X.pxLotus, speed: 0, sight: 280, atkMul: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.closeT ?? 0) ? dmg * 0.25 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const seeds = (K, o = {}) => K.volley({ tele: 0.55, sprite: "p_orb", fan: 5, spread: 0.2, speed: 190, mult: 0.45, el: "poison", st: POIS(0.08, 2), tint: 0xe080c0, oy: 20, scale: 0.7, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [0, 999], seen: "wind", idle: { speed: 0, range: 0 },
      moves: {
        seeds: { w: (c) => (c.d < 300 ? 2.2 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => seeds(K) },
        pollen: {
          w: (c) => (c.d < 260 ? 1.4 : 0), cd: [4, 5], kind: "ranged",
          *run(K) {
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.stop(1), K.A.tele(0.6, { bar: [x, 50] }), K.A.play("wind");
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.5 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 50, gy - 20 - Math.random() * 40, 1, 0xf0e080), yield 0);
            K.A.once("atk"), K.A.sound("splat", 0.4);
            K.A.zone(x, gy, 50, 3, 0.05, { el: "poison", st: POIS(0.1, 2.5), kind: "slime" });
            yield* window(e, () => [x - 25, gy - 40, 50, 40], () => e.hit(0.5, !1, "poison", POIS(0.1, 2), 0));
            yield 0.6;
          },
        },
        vine: { w: (c) => (c.d < 70 ? 2 : 0), cd: [2, 2.8], run: (K) => K.spike({ tele: 0.4, n: 1, h: 36, w: 30, mult: 0.7, knock: 1.4, col: 0x6a9a4a, tellC: MUDC }) },
        close: {
          w: () => 0, cd: [4.5, 6],
          *run(K) {
            M.closeT = e.host.time.now + 1200;
            K.A.play("hurt"), K.A.sound("block", 0.4);
            yield 1.2;
            yield* seeds(K, { fan: 3, tele: 0.35, recT: 0.4 });
          },
        },
      },
      react: { spam: "close", close: "vine" }, closeD: 40, reactCd: [3, 4],
      *low(K) { K.A.tele(0.6), K.A.play("wind"); yield 0.6; K.A.sound("splat", 0.8); for (let k = 0; k < 12; k++) K.A.shoot({ sprite: "p_orb", speed: 150, life: 1.6, radius: 5 }, e.cx, e.body.y - 20, (k / 12) * Math.PI * 2, 0.4, { el: "poison", opts: { scale: 0.6, tint: 0xe080c0 } }); yield 0.7; },
    });
  },
});

// ════ [정예] 닭발 오두막 ════ 버티기 거구 — 문이 열리면
//   ★닭발 껑충 내려찍기: 0.6 → 내 자리로 뛰어 땅울림 · 발톱 걷어차기 0.45/0.12/0.7 · ★문 열어 불씨 토하기 셋 0.6 (땅에 불) · 갈대 인형 뱉기 0.9 끊김
//   ★굴뚝 연기: 0.6 → 둘레 연기 (눈 흐림) · 발 구르기 연속(둘레 셋) 0.5
//   반응 2: 등 뒤엔 걷어차기(뒤) · 3타 연속이면 발 구르기 · 자세(50%): ★지붕에 불이 붙어 불씨가 다섯, 껑충 뒤 불 웅덩이 · 30%: 껑충 셋 → 2초 주저앉음
register("bf_hut", {
  ...X.pxHut, speed: 36, sight: 300, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const hop = function* (K, o = {}) {
      const h = yield* K.pounce({ tele: 0.6, vy: 380, r: 44, mult: 1.5, recT: 0.05, ...o, recT: 0.05 });
      K.A.shake(3), M.fire && K.A.zone(e.cx, groundY(e, e.cx), 60, 2.5, 0.05, { el: "fire", st: BURN(0.06, 2) });
      yield (o.recT ?? 1) - 0.05;
      return h;
    };
    const embers = (K, o = {}) => K.toss({ wind: "spew", atk: "spew", tele: 0.6, sprite: "p_fire", n: M.fire ? 5 : 3, gap: 0.12, spread: 140, mult: 0.6, el: "fire", st: BURN(0.06, 2), chunk: 0xff8030, foes: !1, onLand: (x) => K.A.zone(x, groundY(e, x), 36, 2, 0.04, { el: "fire", st: BURN(0.05, 1.5) }), recT: 0.7, ...o });
    yield* duel(e, A, {
      keep: [30, 90], seen: "spew", seenSound: "bossRoar", idle: { speed: 10, range: 50 },
      moves: {
        hop: { w: (c) => (c.d < 240 ? 2 : 0), cd: [3, 4], run: (K) => hop(K) },
        kick: { w: (c) => (c.d < 60 && c.ay < 40 ? 2 : 0), cd: [2, 2.8], run: (K) => K.strike({ wind: "kick", atk: "kick", tele: 0.45, fw: 46, fh: 26, mult: 1.1, knock: 1.8, fx: "heavy", tint: 0xd0c090, recT: 0.7 }) },
        embers: { w: (c) => (c.d < 280 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => embers(K) },
        spit: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "spew", col: 0xd8c080 }))) return; yield* K.summon({ id: "bf_effigy", n: 2, max: 3, dx: 40, anim: "spew", col: 0xd8c080, tele: 0 }); } },
        smoke: { w: (c) => (c.d < 100 ? 1 : 0), cd: [6, 8], run: (K) => K.area({ tele: 0.6, r: 80, h: 90, mult: 0.1, knock: 0.3, tint: 0x808080, dust: 0x606060, sound: "splat", shake: 0, recT: 0.5, after: function* (hit) { hit && K.A.blind(1.8); } }) },
        stamp: { w: () => 0, cd: [3, 4], *run(K) { for (let k = 0; k < 3; k++) yield* K.area({ wind: "kick", atk: "kick", tele: k ? 0.4 : 0.5, r: 50, h: 26, mult: 0.8, knock: 1.2, tint: 0xd0c090, recT: k < 2 ? 0.1 : 0.8 }); } },
        back: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ wind: "kick", atk: "kick", tele: 0.45, fw: 46, fh: 26, back: -46, mult: 1, knock: 1.8, recT: 0.7 }) },
      },
      react: { behind: "back", spam: "stamp" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.fire = 1; K.A.play("spew"), K.A.sound("explosion", 0.8); e.host.fx.burst("spark", e.cx, e.body.y - 60, 16, 0xff8030); glowOn(e, 0xff8030, 99); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* hop(K, { tele: k ? 0.45 : 0.6, recT: k < 2 ? 0.15 : 2 }); },
    });
  },
});
