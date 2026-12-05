// 샌드글래스 몬스터 12종 행동 (그림은 px_sg.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_sg.js";
import { DT, STUN, CHILL, BURN, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const SANDC = 0xd8b880, TURQC = 0x50e0d0, AMBC = 0xffb040, CLAYC = 0xb0704a, BONEC = 0xe8dcc0;
const dust = (e, x, y, n = 8) => { for (let k = 0; k < n; k++) e.host.fx.burst("dust", x + (Math.random() - 0.5) * 40, y - Math.random() * 10, 1, SANDC); };
const under = (e) => e.host.time.now < (e.fz?.mem.underT ?? 0);
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 모래 속으로 → 내 발밑에서 솟음
function* surge(K, o = {}) {
  const { e, A, M } = K;
  A.stop(1), A.play(o.down ?? "hurt"), A.sound("thud", 0.5), dust(e, e.cx, e.body.y, 8);
  M.underT = e.host.time.now + ((o.dur ?? 1.4) + (o.tele ?? 0.5) + 0.2) * 1000;
  for (let t = 0; t < (o.dur ?? 1.4) && Math.abs(A.dx) > 12; t += DT) (A.play(o.swim ?? "move"), A.walk(dirTo(A), e.speed * (o.v ?? 2.4), { climb: !1 }), Math.random() < 0.3 && dust(e, e.cx, e.body.y, 1), yield 0);
  A.stop(1), A.tele(o.tele ?? 0.5, { bar: [e.cx, 70] });
  for (let t = 0; t < (o.tele ?? 0.5); t += DT) (Math.random() < 0.5 && dust(e, e.cx, e.body.y, 1), yield 0);
  M.underT = 0;
  A.once("atk"), A.sound("explosion", 0.6), A.shake(2), dust(e, e.cx, e.body.y, 14);
  const w = o.w ?? 34;
  yield* window(e, () => [e.cx - w, e.body.y - 50, w * 2, 50], () => (e.hit(o.mult ?? 1.1, !0, "phys", o.st, 1.2), (A.p.body.vy = -(o.up ?? 360))));
  A.play("rec");
  yield o.recT ?? 0.7;
}

// ════ 모래 진드기 ════ 뛰는 것 — 들러붙으면 굴러라
//   ★뛰어 들러붙기: 0.45 → 붙으면 피를 빨아 회복 (구르면 떨어짐) → 배부르면 4초 굼뜸 · 물기 0.36/0.12 · 모래 튀기며 뛰어 물러나기 · ★떼어낸 자리 알: 떨어질 때 알 하나 (밟으면 터짐)
//   30%: 연속 뛰어 붙기 둘
register("sg_tick", {
  ...X.pxTick, speed: 50, sight: 220, atkMul: 0.8,
  *brain(e, A) {
    const M = e.fz.mem;
    const fed = () => e.host.time.now < (M.fedT ?? 0);
    const latch = function* (K, tl = 0.45) {
      const hit = yield* K.pounce({ tele: fed() ? 0.6 : tl, vy: 280, r: 20, mult: 0.5, st: BLEED(0.04, 2), recT: 0.05 });
      if (!hit) return void (yield 0.5);
      used(e, "latchHit");
      let z = 0;
      for (let t = 0; t < 1.2 && !K.A.p.dead; t += DT) {
        if (K.A.p.iframes > 0 && t > 0.15) break;
        e.body.x = K.A.p.cx - e.body.w / 2, e.body.y = K.A.p.body.y - 18, e.body.vx = e.body.vy = 0;
        K.A.play("atk");
        (z -= DT) <= 0 && ((z = 0.3), e.hit(0.12, !1, "phys", void 0, 0), (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.04)));
        yield 0;
      }
      M.fedT = e.host.time.now + 4000;
      K.A.zone(e.cx, groundY(e, e.cx), 20, 3, 0.05, { el: "poison", kind: "slime" });
      e.body.vx = -dirTo(K.A) * 160, e.body.vy = -180;
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [50, 100], seen: "wind", idle: { speed: 14, range: 40 },
      get stance() { return fed() ? "fed" : "idle"; },
      moves: {
        latch: { w: (c) => (c.d < 130 ? 2.2 : 0), cd: [3, 4], run: (K) => latch(K) },
        bite: { w: (c) => (c.d < 40 && c.ay < 24 ? 2 : 0), cd: [1.6, 2.2], run: (K) => K.strike({ tele: fed() ? 0.5 : 0.36, dash: 60, fw: 24, fh: 16, mult: 0.7, knock: 0.6, st: BLEED(0.04, 1.5), recT: fed() ? 0.8 : 0.5 }) },
        spray: { w: (c) => (c.d < 70 ? 1.2 : 0), cd: [3.5, 4.5], *run(K) { yield* K.strike({ tele: 0.4, fw: 44, fh: 22, back: -30, mult: 0.2, knock: 0.2, tint: SANDC, recT: 0.1, onHit: () => K.A.blind(1) }); e.body.vx = -dirTo(K.A) * 200, e.body.vy = -200; yield 0.4; } },
      },
      *low(K) { yield* latch(K, 0.4); yield* latch(K, 0.36); },
    });
  },
});

// ════ 미라 익룡 ════ 비행 — 비명 뒤 부리
//   ★긴 부리 내리꽂기 0.45 (출혈) · ★쉰 비명: 0.55 → 앞쪽 모래 먼지 (느려짐 · 눈 흐림) · 붕대 풀어 휘감기 0.5 (묶음) · 날개 스치기 0.36
//   반응: 붙으면 위로 · 30%: 붕대가 풀려 날개가 찢어지며 내리꽂기 셋
register("sg_ptero", {
  ...X.pxPtero, speed: 110, sight: 280, atkMul: 0.9, altCap: 140,
  *brain(e, A) {
    const stab = (K, o = {}) => K.plunge({ tele: 0.45, v: 400, mult: 1, st: BLEED(0.06, 2), stuckT: 0.8, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [90, 130], alt: 80, seen: "shriek", idle: { rx: 70, ry: 14, speed: 50 },
      moves: {
        stab: { w: (c) => (c.d < 230 ? 2.4 : 0), cd: [2.6, 3.4], run: (K) => stab(K) },
        shriek: { w: (c) => (c.d < 220 ? 1.4 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.volley({ wind: "shriek", atk: "shriek", tele: 0.55, sprite: "p_wave", speed: 200, mult: 0.25, el: "wind", st: CHILL(0.45, 1.5), tint: SANDC, scale: 1.2, recT: 0.5 }) },
        wrap: { w: (c) => (c.d < 60 && c.ay < 50 ? 1.2 : 0), cd: [4.5, 6], run: (K) => K.strike({ tele: 0.5, fw: 44, fh: 40, mult: 0.3, st: STUN(0.8), knock: 0, tint: BONEC, recT: 0.6 }) },
        graze: { w: (c) => (c.d < 180 ? 1.4 : 0), cd: [2.6, 3.4], run: (K) => K.strafe({ tele: 0.36, v: 330, mult: 0.6 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { for (let k = 0; k < 3; k++) yield* stab(K, { tele: k ? 0.36 : 0.45, stuckT: k < 2 ? 0.15 : 0.9 }); },
    });
  },
});

// ════ 사암 가면 ════ 원거리 — 눈빛이 모이면 옆으로
//   ★청록 빛줄기: 눈빛을 모아(0.6) 가로 한 줄 · ★도는 돌 조각: 둘레를 돌던 조각 넷을 하나씩 날림 0.4 · 가면 박치기 0.4/0.12 · ★가면 바꾸기: 0.5 → 화난 얼굴(빛줄기 둘) / 웃는 얼굴(조각 여섯)
//   반응: 붙으면 박치기 · 30%: 빛줄기 셋 위·가운데·아래
register("sg_mask", {
  ...X.pxMask, speed: 40, sight: 300, atkMul: 0.9,
  *brain(e, A) {
    const M = e.fz.mem;
    const beam = function* (K, ys = [16], tl = 0.6) {
      K.A.face(), K.A.stop(1), K.A.tele(tl, { bar: [e.cx + e.facing * 130, 260] });
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), Math.random() < 0.5 && e.host.fx.burst("glow", e.cx + e.facing * (20 + Math.random() * 240), e.body.y - ys[Math.floor(Math.random() * ys.length)], 1, TURQC), yield 0);
      K.A.once("atk"), K.A.sound("magic", 0.6);
      for (const y of ys) for (let k = 0; k < 8; k++) e.host.fx.burst("spark", e.cx + e.facing * (20 + k * 32), e.body.y - y, 1, TURQC);
      let hit = !1;
      for (let t = 0; t < 0.12; t += DT) { for (const y of ys) !hit && e.playerInRect(e.facing > 0 ? e.cx : e.cx - 280, e.body.y - y - 8, 280, 16) && ((hit = !0), e.hit(0.8, !1, "arcane", void 0, 0.6)); yield 0; }
      K.A.play("rec");
      yield 0.6;
    };
    const shards = (K, n = 4) => K.volley({ tele: 0.4, sprite: "p_rock", n, gaps: [0.16], speed: 230, mult: 0.35, tint: CLAYC, scale: 0.7, recT: 0.5 });
    yield* duel(e, A, {
      keep: [120, 170], seen: "wind", idle: { speed: 12 },
      air: !0, moves: {
        beam: { w: (c) => (c.d < 280 && c.ay < 40 ? 2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => beam(K, M.face === "angry" ? [28, 6] : [16]) },
        shards: { w: (c) => (c.d < 280 ? 1.8 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => shards(K, M.face === "smile" ? 6 : 4) },
        butt: { w: (c) => (c.d < 40 && c.ay < 30 ? 1.6 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.4, dash: 100, fw: 26, fh: 26, mult: 0.7, knock: 1.4, tint: SANDC, recT: 0.5 }) },
        swap: { w: () => 0.8, cd: [8, 10], kind: "ranged", *run(K) { K.A.stop(1), K.A.play("hurt"), K.A.tele(0.5), K.A.sound("block", 0.4); yield 0.5; M.face = M.face === "angry" ? "smile" : "angry"; glowOn(e, M.face === "angry" ? 0xff6040 : TURQC, 8); } },
      },
      react: { close: "butt" }, closeD: 34, reactCd: [4.5, 6],
      *low(K) { yield* beam(K, [30, 16, 2], 0.6); },
    });
  },
});

// ════ [정예] 모래폭포 거인 ════ 버티기 거구 — 모래 더미를 이용하라
//   바위 주먹 내려치기 0.6/0.1/1.0 (땅울림, 모래 더미가 남음) · ★모래 쏟는 숨: 0.6 → 1.2초 앞쪽 길게 (느려짐) · 떨어진 바위 던지기 0.55 · 모래 진드기 털어내기 0.9 끊김
//   ★모래 폭포: 머리 위 모래를 쏟아 내 둘레 셋 0.7 → 기둥 · 팔 휩쓸기(둘레) 0.55/0.1/0.8
//   반응 2: 등 뒤엔 휩쓸기 · 3타 연속이면 숨 · 자세(50%): ★몸이 무너져 내려 작아지고 빨라짐 — 주먹이 둘씩 · 30%: 폭포 둘 + 주먹 → 2초 숨참
register("sg_colossus", {
  ...X.pxColossus, speed: 24, sight: 300, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const fist = (K, o = {}) => K.area({ tele: 0.6, r: 46, fwd: 40, h: 34, mult: 1.5, shake: 3, tint: SANDC, dust: SANDC, recT: 1, after: function* (h, x) { K.A.zone(x, groundY(e, x), 40, 3, 0.02, { el: "earth", st: CHILL(0.4, 1), kind: "slime" }); }, ...o });
    const falls = function* (K, tl = 0.7) {
      const p = K.A.p.cx, xs = [p - 60, p, p + 60];
      for (const x of xs) K.A.tele(tl, { bar: [x, 36] });
      for (let t = 0; t < tl; t += DT) (K.A.play("breath"), Math.random() < 0.6 && dust(e, xs[Math.floor(Math.random() * 3)], groundY(e, p) - 120 + Math.random() * 100, 1), yield 0);
      K.A.sound("explosion", 0.5), K.A.shake(2);
      let hit = !1;
      for (let t = 0; t < 0.12; t += DT) { for (const x of xs) !hit && e.playerInRect(x - 16, groundY(e, x) - 140, 32, 140) && ((hit = !0), e.hit(0.9, !1, "earth", CHILL(0.4, 1.2), 0.3)); yield 0; }
      for (const x of xs) dust(e, x, groundY(e, x), 10);
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [20, 70], seen: "breath", seenSound: "bossRoar", idle: { speed: 8, range: 30 },
      moves: {
        fist: { w: (c) => (c.d < 100 && c.ay < 50 ? 2.2 : 0), cd: [2.6, 3.4], *run(K) { yield* fist(K, M.small ? { recT: 0.12 } : {}); M.small && (yield* fist(K, { tele: 0.45 })); } },
        breath: { w: (c) => (c.d < 160 && c.ay < 50 ? 1.4 : 0), cd: [4.5, 6], *run(K) {
          K.A.face(), K.A.stop(1), K.A.tele(0.6);
          yield K.A.once("breath");
          K.A.sound("splat", 0.6);
          let z = 0;
          for (let t = 0; t < 1.2; t += DT) { const p = K.A.p; Math.sign(p.cx - e.cx) === e.facing && Math.abs(p.cx - e.cx) < 150 && Math.abs(p.cy - e.cy) < 60 && !(p.iframes > 0) && (z -= DT) <= 0 && ((z = 0.3), e.hit(0.3, !1, "earth", CHILL(0.5, 1.5), 0)); Math.random() < 0.6 && dust(e, e.cx + e.facing * (20 + Math.random() * 140), e.cy, 1); yield 0; }
          K.A.play("rec"); yield 0.6;
        } },
        boulder: { w: (c) => (c.d > 80 && c.d < 280 ? 1.4 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.toss({ tele: 0.55, sprite: "p_bigrock", mult: 1, tint: CLAYC, scale: 1.4, radius: 10, foes: !1, recT: 0.8 }) },
        ticks: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, col: SANDC }))) return; yield* K.summon({ id: "sg_tick", n: 2, max: 3, dx: 40, col: SANDC, tele: 0 }); } },
        falls: { w: (c) => (c.d < 260 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => falls(K) },
        sweep: { w: (c) => (c.d < 70 ? 1 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.55, r: 70, h: 40, mult: 1.1, knock: 1.8, tint: SANDC, dust: SANDC, recT: 0.8 }) },
      },
      react: { behind: "sweep", spam: "breath" }, reactCd: [3.5, 4.5],
      posture: { at: 0.5, *run(K) { M.small = 1, (e.speed *= 1.6); K.A.play("hurt"), K.A.sound("breakHit", 1), K.A.shake(3); dust(e, e.cx, e.body.y, 24); yield 0.9; } },
      *low(K) { yield* falls(K, 0.6); yield* falls(K, 0.5); yield* fist(K, { recT: 2 }); },
    });
  },
});

// ════ 모래 상어 ════ 매복 — 지느러미를 보라
//   ★지느러미 헤엄: 모래 속에서 다가와(0.2배) 솟구쳐 물기 0.5 (출혈) · 튀어 올라 덮치기 0.45 · 꼬리 모래 뿌리기 0.4 (눈 흐림) · 물어 흔들기 0.45/0.12
//   30%: 솟구치기 둘
register("sg_shark", {
  ...X.pxShark, speed: 60, sight: 260, atkMul: 1,
  damage(e, dmg) {
    return under(e) ? dmg * 0.2 : dmg;
  },
  *brain(e, A) {
    const rise = (K, o = {}) => surge(K, { dur: 1.4, tele: 0.5, w: 30, mult: 1.1, st: BLEED(0.06, 2), up: 360, ...o });
    yield* duel(e, A, {
      keep: [40, 90], seen: "wind", idle: { speed: 18 },
      moves: {
        rise: { w: (c) => (c.d > 50 ? 2.2 : 0.6), cd: [3.5, 4.5], run: (K) => rise(K) },
        leap: { w: (c) => (c.d > 40 && c.d < 150 ? 1.4 : 0), cd: [3, 4], run: (K) => K.pounce({ tele: 0.45, vy: 300, r: 26, mult: 1, recT: 0.6 }) },
        spray: { w: (c) => (c.d < 70 ? 1.2 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.4, fw: 50, fh: 26, back: -40, mult: 0.2, knock: 0.3, tint: SANDC, recT: 0.5, onHit: () => K.A.blind(1.2) }) },
        thrash: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.45, dash: 80, fw: 30, fh: 20, mult: 0.9, st: BLEED(0.05, 2), knock: 1.2, fx: "slash", tint: SANDC, recT: 0.6 }) },
      },
      *low(K) { yield* rise(K, { recT: 0.1, dur: 1 }); yield* rise(K, { dur: 1, tele: 0.45 }); },
    });
  },
});

// ════ 천산갑 ════ 굴러 돌격 — 말린 동안은 단단하다
//   ★공처럼 말아 굴러 들이받기: 0.5 → 벽에 박으면 풀려 어지러움 (말린 동안 0.3배) · 앞발톱 할퀴기 둘 0.4 · ★비늘 세우기: 1초 맞으면 되받아침 · 혀 채찍 0.4
//   반응: 3타 연속이면 비늘 · 30%: 굴러 왕복 셋
register("sg_pangolin", {
  ...X.pxPangolin, speed: 46, sight: 240, atkMul: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && e.host.time.now < (M.spikeT ?? 0) && e.host.time.now - (M.thornAt ?? 0) > 400) (M.thornAt = e.host.time.now), e.playerInRect(e.cx - 40, e.body.y - 40, 80, 40) && e.hit(0.3, !1, "phys", BLEED(0.03, 1), 0.6);
    return M && e.host.time.now < (M.ballT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const roll = function* (K, o = {}) { M.ballT = e.host.time.now + 2000; const r = yield* K.rush({ wind: "atk", run: "atk", tele: 0.5, v: 280, dur: 1, mult: 1, knock: 1.6, fw: 22, fh: 22, stunT: 1.2, dust: SANDC, recT: 0.6, ...o }); M.ballT = 0; return r; };
    yield* duel(e, A, {
      keep: [60, 110], seen: "wind", idle: { speed: 16 },
      moves: {
        roll: { w: (c) => (c.d < 220 && c.ay < 24 ? 2.2 : 0), cd: [3, 4], run: (K) => roll(K) },
        claws: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], *run(K) { yield* K.strike({ wind: "swipe", atk: "swipe", tele: 0.4, fw: 28, fh: 20, mult: 0.5, knock: 0.1, recT: 0.06 }); yield* K.strike({ wind: "swipe", atk: "swipe", tele: 0.32, fw: 28, fh: 20, mult: 0.6, knock: 1.1, fx: "slash", tint: SANDC, recT: 0.5 }); } },
        spikes: { w: () => 0, cd: [4.5, 6], *run(K) { M.spikeT = e.host.time.now + 1000; K.A.stop(1), K.A.play("wind"), K.A.sound("block", 0.5), glowOn(e, AMBC, 1); yield 1; } },
        tongue: { w: (c) => (c.d < 90 && c.ay < 24 ? 1.2 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.4, fw: 80, fh: 10, y: -8, mult: 0.5, knock: 0.4, tint: 0xd08080, recT: 0.5 }) },
      },
      react: { spam: "spikes" }, reactCd: [3.5, 4.5],
      *low(K) { for (let k = 0; k < 3; k++) { e.facing = dirTo(K.A); yield* roll(K, { tele: k ? 0.45 : 0.5, stun: k === 2, recT: k < 2 ? 0.15 : 0.6 }); } },
    });
  },
});

// ════ 토용 병사 ════ 대열 근접 — 극 끝을 피하라
//   ★극 길게 찌르기 0.45/0.12/0.6 · ★대열 찌르기: 둘레 병사와 함께 한 박자에 0.55 · 극 휘두르기(넓게) 0.5 · 방패처럼 굳기: 1초 0.4배, 밀리지 않음
//   반응: 등 뒤엔 휘두르기 · 30%: 금이 가 호박빛이 새며 찌르기 셋
register("sg_soldier", {
  ...X.pxClaySoldier, speed: 34, sight: 240, atkMul: 1, heavy: 0.7,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.setT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const thrust = (K, o = {}) => K.strike({ tele: 0.45, dash: 60, fw: 66, fh: 14, y: -8, mult: 0.9, knock: 1, fx: "slash", tint: CLAYC, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [56, 76], seen: "wind", idle: { speed: 10 },
      moves: {
        thrust: { w: (c) => (c.d < 80 && c.ay < 20 ? 2.4 : 0), cd: [2, 2.8], run: (K) => thrust(K) },
        line: { w: () => (allies(e, 120).length ? 1.2 : 0), cd: [5, 6.5], *run(K) { for (const q of allies(e, 120)) q.def.id === "sg_soldier" && (q._rallyT = e.host.time.now + 1200); yield* thrust(K, { tele: 0.55 }); } },
        swing: { w: (c) => (c.d < 70 && c.ay < 30 ? 1.4 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.5, fw: 60, fh: 30, back: -20, mult: 0.8, knock: 1.6, recT: 0.7 }) },
        set: { w: (c) => (c.d < 70 ? 0.8 : 0), cd: [5, 6.5], *run(K) { M.setT = e.host.time.now + 1000; K.A.stop(1), K.A.play("idle"), K.A.sound("block", 0.4); yield 1; } },
        turn: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 60, fh: 30, mult: 0.8, knock: 1.4, recT: 0.6 }) },
      },
      react: { behind: "turn" },
      *low(K) { glowOn(e, AMBC, 99); for (let k = 0; k < 3; k++) yield* thrust(K, { tele: k ? 0.32 : 0.45, st: k === 2 ? BURN(0.06, 2) : void 0, recT: k < 2 ? 0.08 : 0.7 }); },
    });
  },
});

// ════ [정예] 토용 장군 ════ 거구 — 칼이 올라가면 땅이 갈라진다
//   ★긴 칼 내려베기: 0.6 → 땅울림 물결 · 가로베기 0.5/0.12/0.8 · 토용 병사 깨우기 0.9 끊김 · ★호명 돌격: 칼을 앞으로 겨눠 0.6 → 둘레 병사와 함께 돌진
//   ★금 간 틈 호박빛 터뜨리기 (50% 뒤): 0.6 → 둘레 태움 · 칼자루 치기 0.4
//   반응 2: 등 뒤엔 칼자루 · 3타 연속이면 호박빛 · 자세(50%): ★갑옷이 깨져 호박빛이 새고 내려베기 뒤 바로 가로베기 · 30%: 내려베기 셋 → 2초 숨참
register("sg_general", {
  ...X.pxGeneral, speed: 32, sight: 300, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const cleave = function* (K, o = {}) {
      yield* K.area({ tele: 0.6, r: 40, fwd: 40, h: 40, mult: 1.5, shake: 3, tint: CLAYC, dust: SANDC, recT: M.cracked ? 0.1 : 1, after: function* (h, x, y) { K.A.shoot({ sprite: "p_wave", speed: 240, life: 0.9, radius: 9 }, x, y - 8, e.facing > 0 ? 0 : Math.PI, 0.6, { el: "earth", opts: { tint: M.cracked ? AMBC : CLAYC } }); }, ...o });
      M.cracked && !o.solo && (yield* K.strike({ tele: 0.4, fw: 64, fh: 34, mult: 1.1, knock: 1.6, fx: "heavy", tint: AMBC, recT: 0.8 }));
    };
    yield* duel(e, A, {
      keep: [30, 80], seen: "call", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        cleave: { w: (c) => (c.d < 200 && c.ay < 40 ? 2 : 0), cd: [2.8, 3.6], run: (K) => cleave(K) },
        slash: { w: (c) => (c.d < 70 && c.ay < 40 ? 1.8 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.5, fw: 64, fh: 34, mult: 1.2, knock: 1.6, fx: "heavy", tint: CLAYC, recT: 0.8 }) },
        wake: { w: () => (allies(e, 220).length < 2 ? 0.9 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "call", col: AMBC }))) return; yield* K.summon({ id: "sg_soldier", n: 2, max: 3, dx: 50, anim: "call", col: AMBC, tele: 0 }); } },
        charge: { w: (c) => (c.d > 60 && c.d < 240 && c.ay < 30 ? 1.2 : 0), cd: [5, 6.5], *run(K) { for (const q of allies(e, 200)) q._rallyT = e.host.time.now + 2000; yield* K.rush({ wind: "call", tele: 0.6, v: 260, dur: 1, mult: 1.3, knock: 2, fw: 40, fh: 40, stunT: 1.4, dust: SANDC, recT: 0.9 }); } },
        burst: { w: (c) => (M.cracked && c.d < 90 ? 1.2 : 0), cd: [5, 6.5], run: (K) => K.area({ tele: 0.6, r: 70, h: 70, mult: 1, el: "fire", st: BURN(0.08, 2), knock: 1.4, tint: AMBC, dust: AMBC, sound: "explosion", recT: 0.8 }) },
        pommel: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 36, fh: 34, back: -36, mult: 0.8, knock: 1.6, recT: 0.6 }) },
      },
      react: { behind: "pommel", spam: "burst" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.cracked = 1; K.A.play("hurt"), K.A.sound("breakHit", 1); glowOn(e, AMBC, 99); e.host.fx.burst("chunk", e.cx, e.cy, 14, CLAYC); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* cleave(K, { solo: 1, tele: k ? 0.45 : 0.6, recT: k < 2 ? 0.12 : 2 }); },
    });
  },
});

// ════ 화석 덩이 ════ 버티기 — 내려찍은 뒤의 틈
//   ★돌덩이 내려찍기: 0.6 → 땅울림 (가까우면 굳음) · 굴러 부딪치기 0.5 · ★껍질 떨구기: 맞을 때마다 조각이 떨어져 점점 빨라짐 (체력 반부터 1.4배) · 화석 뼈 던지기 0.45
//   반응: 3타 연속이면 내려찍기 · 30%: 껍질이 다 떨어져 속뼈가 드러남 — 빠른 할퀴기 셋
register("sg_fossil", {
  ...X.pxFossil, speed: 26, sight: 220, atkMul: 1.1, heavy: 0.9,
  *brain(e, A) {
    const M = e.fz.mem;
    const slam = (K, o = {}) => K.area({ tele: 0.6, r: 46, h: 30, mult: 1.2, st: STUN(0.4), shake: 3, tint: BONEC, dust: SANDC, recT: 0.9, ...o });
    yield* duel(e, A, {
      keep: [0, 40], seen: "wind", idle: { speed: 8, range: 30 },
      moves: {
        slam: { w: (c) => (c.d < 60 && c.ay < 30 ? 1.6 : 0), cd: [3, 3.8], run: (K) => slam(K) },
        roll: { w: (c) => (c.d > 50 && c.d < 180 && c.ay < 24 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.5, v: 220, dur: 0.8, mult: 0.9, knock: 1.4, fw: 24, fh: 24, stunT: 1.2, recT: 0.7 }) },
        bone: { w: (c) => (c.d > 60 && c.d < 240 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "p_rock", mult: 0.6, tint: BONEC, scale: 1, foes: !1, recT: 0.6 }) },
      },
      react: { spam: "slam" }, reactCd: [5, 6],
      *low(K) {
        if (!M.shed) (M.shed = 1), (e.speed *= 1.6), K.A.sound("breakHit", 0.8), e.host.fx.burst("chunk", e.cx, e.cy, 14, BONEC);
        for (let k = 0; k < 3; k++) yield* K.strike({ tele: k ? 0.32 : 0.4, dash: 80, fw: 28, fh: 24, mult: 0.5, knock: k === 2 ? 1.2 : 0.1, fx: "slash", tint: BONEC, recT: k === 2 ? 0.6 : 0.06 });
      },
    });
  },
});

// ════ 살아난 암모나이트 ════ 비행(헤엄) — 분사 직선을 피하라
//   ★모래 분사 돌진: 0.45 → 쏜살같이 일직선 → 촉수로 감아 물기 · ★모래 먹구름: 0.5 → 앞쪽 구름 (느려짐 · 눈 흐림) · 촉수 채찍 0.4/0.12 · 껍데기 회전 박치기 0.5
//   반응: 붙으면 먹구름 · 30%: 분사 셋
register("sg_ammonite", {
  ...X.pxAmmonite, speed: 70, sight: 260, atkMul: 0.9, altCap: 90,
  *brain(e, A) {
    const jet = (K, o = {}) => K.strafe({ wind: "jet", atk: "jet", tele: 0.45, v: 380, mult: 0.8, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [90, 130], alt: 30, seen: "wind", idle: { rx: 50, ry: 12, speed: 30 },
      moves: {
        jet: { w: (c) => (c.d < 220 ? 2.4 : 0), cd: [2.6, 3.4], *run(K) { yield* jet(K); Math.abs(K.A.dx) < 50 && (yield* K.strike({ tele: 0.32, fw: 30, fh: 26, mult: 0.5, st: STUN(0.5), knock: 0.4, recT: 0.5 })); } },
        cloud: { w: (c) => (c.d < 100 ? 1.2 : 0), cd: [4, 5], run: (K) => K.area({ tele: 0.5, r: 60, h: 60, mult: 0.2, st: CHILL(0.45, 1.5), knock: 0.2, tint: SANDC, dust: SANDC, sound: "splat", shake: 0, recT: 0.5, after: function* (hit) { hit && K.A.blind(1.2); } }) },
        lash: { w: (c) => (c.d < 50 && c.ay < 40 ? 1.8 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 30, mult: 0.7, knock: 1, fx: "slash", tint: 0xc0a080, recT: 0.5 }) },
        spin: { w: (c) => (c.d < 160 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.plunge({ tele: 0.5, v: 360, mult: 0.9, stuckT: 0.7 }) },
      },
      react: { close: "cloud" }, closeD: 30, reactCd: [3.5, 4.5],
      *low(K) { for (let k = 0; k < 3; k++) yield* jet(K, { tele: k ? 0.36 : 0.45 }); },
    });
  },
});

// ════ 모래 입 ════ 포대(못 움직임) — 빨려 들어가지 마라
//   ★유사 빨아들이기: 0.5 → 1.4초 나를 끌어당김 (구르면 끊김) → 가까우면 쩍 무는 입 · 입 쩍 물기 0.45/0.15/0.9 · 모래 뱉기 셋 0.45 · ★이빨 가시: 둘레 땅에서 가시 0.55
//   반응: 3타 연속이면 가라앉기(0.25배 1초) · 30%: 깊이 빨아들이기 (더 세게, 2초)
register("sg_maw", {
  ...X.pxMaw, speed: 0, sight: 240, atkMul: 1,
  damage(e, dmg) {
    return under(e) ? dmg * 0.25 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const chomp = (K, o = {}) => K.strike({ tele: 0.45, fw: 40, fh: 34, back: -20, mult: 1.2, st: BLEED(0.06, 2), knock: 1.4, fx: "heavy", tint: SANDC, win: 0.15, recT: 0.9, ...o });
    const suck = function* (K, dur = 1.4, f = 650) {
      K.A.stop(1), K.A.tele(0.5), K.A.play("wind");
      yield 0.5;
      K.A.sound("splat", 0.4);
      for (let t = 0; t < dur; t += DT) {
        const p = K.A.p;
        if (p.iframes > 0 && t > 0.2) break;
        Math.abs(p.cx - e.cx) > 30 && Math.abs(p.cx - e.cx) < 200 && (p.body.vx += (e.cx > p.cx ? 1 : -1) * f * DT);
        Math.random() < 0.5 && dust(e, e.cx + (Math.random() - 0.5) * 300, e.body.y, 1);
        if (Math.abs(p.cx - e.cx) < 40) break;
        yield 0;
      }
      Math.abs(K.A.dx) < 60 && (yield* chomp(K, { tele: 0.36 }));
    };
    yield* duel(e, A, {
      keep: [0, 999], seen: "wind", idle: { speed: 0, range: 0 },
      moves: {
        suck: { w: (c) => (c.d > 40 && c.d < 200 ? 2 : 0), cd: [4, 5], kind: "ranged", run: (K) => suck(K) },
        chomp: { w: (c) => (c.d < 50 && c.ay < 30 ? 2.4 : 0), cd: [1.8, 2.6], run: (K) => chomp(K) },
        spit: { w: (c) => (c.d < 260 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "p_rock", n: 3, gap: 0.14, spread: 80, mult: 0.45, tint: SANDC, chunk: SANDC, foes: !1, recT: 0.6 }) },
        teeth: { w: (c) => (c.d < 140 ? 1.2 : 0), cd: [4, 5], run: (K) => K.spike({ tele: 0.55, n: 2, gap: 0.25, h: 36, w: 22, mult: 0.8, col: BONEC, tellC: SANDC }) },
        sink: { w: () => 0, cd: [4, 5], *run(K) { M.underT = e.host.time.now + 1000; K.A.play("hurt"), K.A.sound("splat", 0.4); yield 1; } },
      },
      react: { spam: "sink" }, reactCd: [3.5, 4.5],
      *low(K) { yield* suck(K, 2, 950); },
    });
  },
});

// ════ [정예] 화석 폭군 ════ 돌격 거구 — 포효 뒤 천장을 보라
//   거대한 턱 물기 0.55/0.15/0.9 (출혈) · ★꼬리뼈 휩쓸기: 뒤쪽까지 0.55 · ★포효: 0.7 → 둘레 굳힘 + 천장에서 돌 셋(표시) · 쿵쿵 짓밟으며 돌진 0.7
//   발 구르기(앞 둘) 0.5 · ★물어 던지기: 물면 들어 올려 옆으로 던짐 0.55
//   반응 2: 등 뒤엔 꼬리 · 3타 연속이면 포효 · 자세(50%): ★갈비뼈가 드러나 빨라지고 돌진이 왕복 둘 · 30%: 포효 + 돌진 둘 → 2초 숨참
register("sg_trex", {
  ...X.pxTyrant, speed: 44, sight: 320, atkMul: 1.8, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const tail = (K, o = {}) => K.strike({ wind: "tail", atk: "tail", tele: 0.55, fw: 70, fh: 30, back: -60, mult: 1.1, knock: 2, fx: "heavy", tint: BONEC, recT: 0.8, ...o });
    const roar = function* (K, tl = 0.7) {
      yield* K.area({ wind: "roar", atk: "roar", tele: tl, r: 70, h: 80, mult: 0.3, st: STUN(0.6), knock: 0.4, tint: BONEC, sound: "bossRoar", shake: 3, recT: 0.1 });
      const p = K.A.p.cx, xs = [p - 70, p, p + 70];
      for (const x of xs) K.A.tele(0.7, { bar: [x, 26] });
      for (let t = 0; t < 0.7; t += DT) (Math.random() < 0.4 && dust(e, xs[Math.floor(Math.random() * 3)], groundY(e, p) - 130, 1), yield 0);
      for (const x of xs) K.A.shoot({ sprite: "p_bigrock", speed: 60, gravity: 900, life: 1, radius: 10 }, x, groundY(e, x) - 150, Math.PI / 2, 0.8, { opts: { tint: CLAYC } });
      yield 0.6;
    };
    const charge = (K, o = {}) => K.rush({ tele: 0.7, v: 300, dur: 1.2, mult: 1.5, knock: 2.2, fw: 40, fh: 40, stunT: 1.6, dust: SANDC, recT: 0.9, ...o });
    yield* duel(e, A, {
      keep: [40, 100], seen: "roar", seenSound: "bossRoar", idle: { speed: 12, range: 50 },
      moves: {
        jaws: { w: (c) => (c.d < 70 && c.ay < 40 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.55, dash: 80, fw: 50, fh: 40, mult: 1.5, st: BLEED(0.08, 2.5), knock: 1.4, fx: "heavy", tint: BONEC, win: 0.15, recT: 0.9 }) },
        tail: { w: (c) => (c.d < 80 ? 1.2 : 0), cd: [3, 4], run: (K) => tail(K) },
        roar: { w: (c) => (c.d < 200 ? 1 : 0), cd: [7, 9], run: (K) => roar(K) },
        charge: { w: (c) => (c.d < 280 && c.ay < 30 ? 1.8 : 0), cd: [3.5, 4.5], *run(K) { const r = yield* charge(K, M.bare ? { stun: !1, recT: 0.1 } : {}); if (M.bare && r !== "broken") (e.facing = dirTo(K.A)), yield* charge(K, { tele: 0.5 }); } },
        stomp: { w: (c) => (c.d < 90 ? 1.2 : 0), cd: [3.5, 4.5], *run(K) { for (let k = 0; k < 2; k++) yield* K.area({ tele: k ? 0.4 : 0.5, r: 40, fwd: 30 + k * 30, h: 26, mult: 1, knock: 1.2, tint: BONEC, dust: SANDC, recT: k ? 0.8 : 0.1 }); } },
        toss: {
          w: (c) => (c.d < 60 && c.ay < 40 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.55, dash: 60, fw: 44, fh: 40, mult: 0.6, knock: 0, recT: 0.05 });
            if (!hit) return void (yield 0.8);
            for (let t = 0; t < 0.4 && !K.A.p.dead; t += DT) ((K.A.p.body.x = e.cx + e.facing * 30 - K.A.p.body.w / 2), (K.A.p.body.y = e.body.y - 50), (K.A.p.body.vx = K.A.p.body.vy = 0), yield 0);
            K.A.p.body.vx = -e.facing * 360, K.A.p.body.vy = -260, e.hit(0.6, !1, "phys", void 0, 0);
            yield 0.7;
          },
        },
      },
      react: { behind: "tail", spam: "roar" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.bare = 1, (e.speed *= 1.25); K.A.play("roar"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.cy, 16, BONEC); yield 0.9; } },
      *low(K) { yield* roar(K, 0.6); yield* charge(K, { stun: !1, recT: 0.15 }); e.facing = dirTo(K.A); yield* charge(K, { tele: 0.5, recT: 2 }); },
    });
  },
});
