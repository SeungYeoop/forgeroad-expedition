// 글리머샌즈 몬스터 12종 행동 (그림은 px_gl.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_gl.js";
import { DT, POIS, STUN, BURN, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const BOLTC = 0xa0e0ff, GLASSC = 0x9ad8d0, SANDC = 0xe0c898, SUNC = 0xffe080;
const under = (e) => e.host.time.now < (e.fz?.mem.underT ?? 0);
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 예고한 자리에 번개 줄기 (xs 마다)
function* strikes(e, A, xs, o = {}) {
  const tl = o.tele ?? 0.75;
  for (const x of xs) A.tele(tl, { bar: [x, 30] });
  for (let t = 0; t < tl; t += DT) (A.play(o.anim ?? "wind"), Math.random() < 0.5 && e.host.fx.burst("glow", xs[Math.floor(Math.random() * xs.length)] + (Math.random() - 0.5) * 16, groundY(e, xs[0]) - 3, 1, BOLTC), yield 0);
  A.once("atk"), A.sound("explosion", 0.45), A.shake(1.5);
  for (const x of xs) { const gy = groundY(e, x); for (let k = 0; k < 6; k++) e.host.fx.burst("glow", x + (Math.random() - 0.5) * 10, gy - k * 22, 1, BOLTC); }
  let hit = !1;
  for (let t = 0; t < 0.12; t += DT) { for (const x of xs) !hit && e.playerInRect(x - 14, groundY(e, x) - 130, 28, 130) && ((hit = !0), e.hit(o.mult ?? 1, !1, "lightning", STUN(0.35), 0.3)); yield 0; }
  yield o.recT ?? 0.5;
  return hit;
}

// ════ 번개유리 하이에나 ════ 무리 돌격 — 웃음 뒤에 온다
//   ★낄낄 웃기: 0.6 → 둘레 동료 회복 + 빨라짐 (끊김) · 웅크렸다 달려들어 물기 0.5 (출혈) · 물고 물러나기 0.36 · ★둘러싸기: 내 뒤로 돌아가 물기 0.45
//   반응: 3타 연속이면 뒤로 · 30%: 웃고 → 달려들기 둘
register("gl_hyena", {
  ...X.pxHyena, speed: 90, sight: 280, atkMul: 0.9,
  *brain(e, A) {
    const lunge = (K, o = {}) => K.pounce({ tele: 0.5, vy: 200, r: 22, mult: 0.9, st: BLEED(0.06, 2), recT: 0.6, ...o });
    const laugh = function* (K) {
      if (!(yield* K.channel({ tele: 0.6, anim: "laugh", col: BOLTC }))) return;
      K.A.once("laugh"), K.A.sound("bossRoar", 0.25);
      for (const q of [e, ...allies(e, 200)]) (q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.06)), (q._rallyT = e.host.time.now + 2500), glowOn(q, BOLTC, 2);
      yield 0.3;
    };
    yield* duel(e, A, {
      keep: [50, 90], seen: "laugh", idle: { speed: 24 },
      moves: {
        lunge: { w: (c) => (c.d > 40 && c.d < 170 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => lunge(K) },
        snap: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.6, 2.2], *run(K) { yield* K.strike({ tele: 0.36, dash: 120, fw: 26, fh: 18, mult: 0.8, knock: 0.6, fx: "slash", tint: GLASSC, recT: 0.1 }); e.body.vx = -e.facing * 180; yield 0.4; } },
        laugh: { w: (c) => (c.d > 60 ? 1 : 0), cd: [7, 9], kind: "ranged", run: laugh },
        flank: {
          w: (c) => (c.d < 120 ? 1.2 : 0), cd: [4, 5.5],
          *run(K) {
            const tx = K.A.p.cx + dirTo(K.A) * 50;
            K.A.play("move"), K.A.sound("dash", 0.3);
            for (let t = 0; t < 0.6 && Math.abs(e.cx - tx) > 8; t += DT) (K.A.walk(Math.sign(tx - e.cx), e.speed * 2.2), yield 0);
            yield* K.strike({ tele: 0.45, dash: 100, fw: 28, fh: 18, mult: 0.9, st: BLEED(0.05, 2), knock: 1, fx: "slash", tint: GLASSC, recT: 0.6 });
          },
        },
      },
      react: { spam: "hopBack" }, reactCd: [3, 4],
      *low(K) { yield* laugh(K); yield* lunge(K, { tele: 0.4, recT: 0.1 }); yield* lunge(K, { tele: 0.36 }); },
    });
  },
});

// ════ 유리턱 개미 ════ 무리 근접 — 몸을 세우면 뒤로
//   유리 큰턱 물기 0.36/0.12/0.5 (출혈) · ★개미산 뿜기: 몸을 세워(0.45) 짧게 앞으로 (독) · 줄지어 돌진 0.45/0.6 · ★페로몬: 맞으면 냄새를 남겨 둘레 개미가 빨라짐
//   30%: 큰턱 세 번
register("gl_ant", {
  ...X.pxAnt, speed: 70, sight: 240, atkMul: 0.8,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && e.host.time.now - (M.phT ?? 0) > 2000) { M.phT = e.host.time.now; for (const q of allies(e, 160)) q.def.id === "gl_ant" && (q._rallyT = e.host.time.now + 1500); }
    return dmg;
  },
  *brain(e, A) {
    const bite = (K, o = {}) => K.strike({ tele: 0.36, dash: 100, fw: 26, fh: 16, mult: 0.8, st: BLEED(0.04, 2), knock: 0.6, fx: "slash", tint: GLASSC, recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [0, 30], seen: "wind", idle: { speed: 20 },
      moves: {
        bite: { w: (c) => (c.d < 44 && c.ay < 24 ? 1.8 : 0), cd: [2, 2.8], run: (K) => bite(K) },
        acid: { w: (c) => (c.d < 80 && c.ay < 30 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.strike({ tele: 0.45, fw: 56, fh: 24, y: 4, mult: 0.5, el: "poison", st: POIS(0.1, 2.5), knock: 0.3, sound: "splat", tint: 0xc0e060, recT: 0.6 }) },
        charge: { w: (c) => (c.d > 40 && c.d < 180 && c.ay < 24 ? 1.4 : 0), cd: [3, 4], run: (K) => K.rush({ tele: 0.45, v: 260, dur: 0.6, mult: 0.7, knock: 1, fw: 20, fh: 16, stun: !1, recT: 0.5 }) },
      },
      *low(K) { for (let k = 0; k < 3; k++) yield* bite(K, { tele: k ? 0.32 : 0.36, knock: k === 2 ? 1.2 : 0.2, recT: k === 2 ? 0.6 : 0.08 }); },
    });
  },
});

// ════ 유리혹 낙타 ════ 원거리 근접 — 목이 젖혀지면
//   ★녹은 유리 뱉기: 목을 젖혔다(0.55) → 화상 + 바닥에 남음 · 뒷발 걷어차기(뒤) 0.36/0.12 · 혹 들이받기 0.45 · ★모래 털기: 0.5 → 둘레 모래 (눈 흐림)
//   반응: 등 뒤엔 뒷발 · 30%: 유리 셋 뱉기
register("gl_camel", {
  ...X.pxCamel, speed: 40, sight: 260, atkMul: 1,
  *brain(e, A) {
    const spit = (K, o = {}) => K.toss({ tele: 0.55, sprite: "sl_glob", g: 500, mult: 0.7, el: "fire", st: BURN(0.06, 2), tint: 0xffa040, chunk: GLASSC, scale: 0.8, sound: "splat", foes: !1, onLand: (x) => K.A.zone(x, groundY(e, x), 40, 2.6, 0.04, { el: "fire", st: BURN(0.05, 1.5) }), recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [80, 140], seen: "wind", idle: { speed: 12 },
      moves: {
        spit: { w: (c) => (c.d > 40 && c.d < 260 ? 2.2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => spit(K) },
        ram: { w: (c) => (c.d < 60 && c.ay < 30 ? 1.8 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.45, dash: 120, fw: 34, fh: 30, mult: 0.9, knock: 1.6, fx: "heavy", tint: SANDC, recT: 0.6 }) },
        shake: { w: (c) => (c.d < 80 ? 1 : 0), cd: [5, 6.5], run: (K) => K.area({ tele: 0.5, r: 60, h: 60, mult: 0.1, knock: 0.3, tint: SANDC, dust: SANDC, sound: "splat", shake: 0, recT: 0.5, after: function* (hit) { hit && K.A.blind(1.3); } }) },
        kick: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.36, fw: 34, fh: 24, back: -34, mult: 0.9, knock: 1.8, recT: 0.5 }) },
      },
      react: { behind: "kick" },
      *low(K) { yield* spit(K, { n: 3, gap: 0.15, spread: 120, recT: 0.8 }); },
    });
  },
});

// ════ [정예] 번개 코뿔소 ════ 돌격 거구 — 뿔이 빛나면 흩어져라
//   ★유리 뿔 돌진: 숙이고 0.7 → 일직선 (크게 날림, 벽에 박으면 어지러움) · 뿔로 떠올리기 0.45/0.12/0.8 · ★뿔 벼락: 뿔에 번개를 모아 내 둘레 세 곳 0.75
//   발 구르기 0.5/0.1/0.8 · 몸통 밀치기 0.4 · ★유리 비늘 터뜨리기: 0.6 → 둘레로 유리 조각 여섯
//   반응 2: 등 뒤엔 밀치기 · 3타 연속이면 비늘 · 자세(50%): ★뿔에 번개가 머물러 돌진 자리에 벼락이 따라옴 · 30%: 벼락 둘 + 돌진 → 2초 숨참
register("gl_rhino", {
  ...X.pxRhino, speed: 40, sight: 300, atkMul: 1.8, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const charge = function* (K, o = {}) {
      const x0 = e.cx;
      const r = yield* K.rush({ wind: "wind", run: "charge", tele: 0.7, v: 320, dur: 1.2, mult: 1.6, knock: 2.4, fw: 36, fh: 34, stunT: 1.6, dust: SANDC, recT: M.charged ? 0.1 : 0.9, ...o });
      if (M.charged && r !== "broken") { const n = 3, xs = Array.from({ length: n }, (_, k) => x0 + ((e.cx - x0) * (k + 1)) / (n + 1)); yield* strikes(e, K.A, xs, { tele: 0.5, mult: 0.8, recT: 0.6 }); }
      return r;
    };
    const bolts = (K, tl = 0.75) => strikes(e, K.A, [-60, 0, 60].map((d) => K.A.p.cx + d), { anim: "storm", tele: tl, mult: 1 });
    yield* duel(e, A, {
      keep: [70, 130], seen: "storm", seenSound: "bossRoar", idle: { speed: 10, range: 50 },
      moves: {
        charge: { w: (c) => (c.d < 280 && c.ay < 30 ? 2.2 : 0), cd: [3.5, 4.5], run: (K) => charge(K) },
        toss: { w: (c) => (c.d < 56 && c.ay < 30 ? 2 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.45, dash: 80, fw: 40, fh: 30, mult: 1.2, up: 380, knock: 0.6, fx: "heavy", tint: GLASSC, recT: 0.8 }) },
        bolts: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [4.5, 6], kind: "ranged", run: (K) => bolts(K) },
        stomp: { w: (c) => (c.d < 70 ? 1.2 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.5, r: 50, h: 26, mult: 1.1, knock: 1.4, tint: SANDC, dust: SANDC, recT: 0.8 }) },
        shards: {
          w: (c) => (c.d < 120 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.stop(1), K.A.tele(0.6), K.A.play("storm");
            yield 0.6;
            K.A.sound("breakHit", 0.7);
            for (let k = 0; k < 6; k++) K.A.shoot({ sprite: "p_thorn", speed: 220, gravity: 300, life: 1, radius: 5 }, e.cx, e.cy - 10, -Math.PI / 2 + (k - 2.5) * 0.5, 0.45, { st: BLEED(0.04, 1.5), opts: { tint: GLASSC } });
            yield 0.7;
          },
        },
        shove: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 34, back: -40, mult: 0.9, knock: 2, recT: 0.6 }) },
      },
      react: { behind: "shove", spam: "shards" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.charged = 1; K.A.play("storm"), K.A.sound("explosion", 0.8); glowOn(e, BOLTC, 99); e.host.fx.burst("spark", e.cx + e.facing * 30, e.body.y - 30, 14, BOLTC); yield 0.9; } },
      *low(K) { yield* bolts(K, 0.6); yield* bolts(K, 0.5); yield* charge(K, { recT: 2 }); },
    });
  },
});

// ════ 번개 구슬 ════ 비행 근접 — 부풀면 물러나라
//   ★방전: 지지직 부풀었다(0.6) 둘레 굳힘 · 전기 화살 0.4/—/0.5 · 튕겨 다니기(벽 튕김 돌진) 0.45 · ★연쇄: 0.5 → 둘레 동료에게 번개가 이어져 그 둘레도 터짐
//   반응: 3타 연속이면 방전 · 30%: 크게 부풀어 0.9 → 큰 방전 후 0.8초 꺼짐
register("gl_orb", {
  ...X.pxOrb, speed: 70, sight: 260, atkMul: 0.8, altCap: 90,
  *brain(e, A) {
    const zap = (K, o = {}) => K.area({ tele: 0.6, r: 46, h: 70, mult: 0.7, el: "lightning", st: STUN(0.4), knock: 0.8, tint: BOLTC, dust: BOLTC, sound: "explosion", shake: 1, recT: 0.6, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [60, 110], alt: 20, seen: "wind", idle: { rx: 30, ry: 12, speed: 30 },
      moves: {
        zap: { w: (c) => (c.d < 56 ? 2 : 0), cd: [2.6, 3.4], run: (K) => zap(K) },
        arrow: { w: (c) => (c.d < 260 ? 2 : 0), cd: [2.2, 3], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_orb", speed: 300, mult: 0.5, el: "lightning", tint: BOLTC, scale: 0.6, recT: 0.5 }) },
        bounce: { w: (c) => (c.d < 200 ? 1.4 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.45, v: 340, mult: 0.6, el: "lightning" }) },
        chain: {
          w: () => (allies(e, 160).length ? 1 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            const qs = allies(e, 160).slice(0, 2);
            K.A.tele(0.5), K.A.play("wind");
            for (let t = 0; t < 0.5; t += DT) { for (const q of qs) Math.random() < 0.4 && e.host.fx.burst("glow", e.cx + (q.cx - e.cx) * Math.random(), e.cy + (q.cy - e.cy) * Math.random(), 1, BOLTC); yield 0; }
            K.A.sound("explosion", 0.5);
            let hit = !1;
            for (let t = 0; t < 0.12; t += DT) { for (const q of qs) !hit && e.playerInRect(q.cx - 40, q.cy - 40, 80, 80) && ((hit = !0), e.hit(0.6, !1, "lightning", STUN(0.3), 0.4)); yield 0; }
            for (const q of qs) e.host.fx.anim("ring", q.cx, q.cy, { scale: 1.6, tint: BOLTC });
            yield 0.5;
          },
        },
      },
      react: { spam: "zap" }, reactCd: [3, 4],
      *low(K) { yield* zap(K, { tele: 0.9, r: 80, h: 100, mult: 1.1, recT: 0.1 }); K.A.play("hurt"), glowOn(e, 0x404040, 0.8); yield 0.8; },
    });
  },
});

// ════ 해골 독수리 ════ 비행 — 높이 오르면 그림자를 보라
//   ★뼈 발톱 내리꽂기: 높이 맴돌다 그림자 표시(0.5) → 내리꽂기 (출혈) → 다시 오름 · 쪼기 둘 0.36 · 뼛조각 떨구기 셋 0.45 · 날개 스치기 0.36
//   반응: 붙으면 위로 · 30%: 내리꽂기 둘
register("gl_vulture", {
  ...X.pxVulture, speed: 120, sight: 300, atkMul: 0.9, altCap: 160,
  *brain(e, A) {
    const talon = function* (K, o = {}) {
      for (let t = 0; t < 0.4; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 150, e.speed * 1.5), yield 0);
      const gy = groundY(e, K.A.p.cx);
      for (let t = 0; t < 0.2; t += DT) (e.host.fx.burst("dust", K.A.p.cx + (Math.random() - 0.5) * 30, gy - 2, 1, 0x403830), yield 0);
      yield* K.plunge({ tele: 0.5, v: 440, mult: 1, st: BLEED(0.06, 2.5), stuckT: 0.8, ...o });
      for (let t = 0; t < 0.4; t += DT) (e.body.vy = -220, yield 0);
    };
    yield* duel(e, A, {
      fly: !0, keep: [100, 140], alt: 110, seen: "wind", idle: { rx: 80, ry: 16, speed: 50 },
      moves: {
        talon: { w: (c) => (c.d < 260 ? 2.4 : 0), cd: [3, 4], run: (K) => talon(K) },
        peck: { w: (c) => (c.d < 46 && c.ay < 40 ? 1.8 : 0), cd: [2, 2.8], *run(K) { yield* K.strike({ tele: 0.36, fw: 28, fh: 26, mult: 0.5, knock: 0.2, recT: 0.08 }); yield* K.strike({ tele: 0.32, fw: 28, fh: 26, mult: 0.6, knock: 1, recT: 0.5 }); } },
        bones: {
          w: (c) => (c.d < 200 ? 1.2 : 0), cd: [4, 5], kind: "ranged",
          *run(K) {
            for (let t = 0; t < 0.4; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 130, e.speed * 1.5), yield 0);
            K.A.tele(0.45), K.A.play("wind");
            yield 0.45;
            K.A.once("atk"), K.A.sound("swing", 0.4);
            for (let k = 0; k < 3; k++) (K.A.shoot({ sprite: "p_rock", speed: 40, gravity: 700, life: 1.2, radius: 5 }, e.cx + (k - 1) * 20, e.body.y + 4, Math.PI / 2, 0.45, { opts: { tint: 0xe8e0d0, scale: 0.7 } }), yield 0.12);
            yield 0.5;
          },
        },
        graze: { w: (c) => (c.d < 180 ? 1.2 : 0), cd: [2.6, 3.4], run: (K) => K.strafe({ tele: 0.36, v: 330, mult: 0.6 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { yield* talon(K, { stuckT: 0.15 }); yield* talon(K, { tele: 0.4 }); },
    });
  },
});

// ════ 태양 렌즈 눈 ════ 원거리(떠다님) — 햇빛 점을 떼어내라
//   ★햇빛 점 좇기: 내 발밑에 뜨거운 점이 1.2초 따라오다(멈추면 0.3) 태움 · 섬광: 0.5 → 앞쪽 굳힘 (등 돌리면 안전) · 빛 화살 셋 0.4 · ★렌즈 닫기: 1초 0.3배 (뒤에서 치면 그대로)
//   반응: 붙으면 섬광 · 3타 연속이면 렌즈 닫기 · 30%: 햇빛 점 둘
register("gl_lens", {
  ...X.pxLens, speed: 44, sight: 300, atkMul: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.shutT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const spot = function* (K, n = 1) {
      K.A.stop(1), K.A.play("wind"), K.A.tele(1.5);
      const xs = Array.from({ length: n }, (_, k) => K.A.p.cx + (k ? 60 : 0));
      for (let t = 0; t < 1.2; t += DT) { for (let k = 0; k < n; k++) (xs[k] += Math.sign(K.A.p.cx + (k ? 40 : 0) - xs[k]) * Math.min(Math.abs(K.A.p.cx - xs[k]), 110 * DT)), Math.random() < 0.6 && e.host.fx.burst("glow", xs[k] + (Math.random() - 0.5) * 14, groundY(e, xs[k]) - 3, 1, SUNC); yield 0; }
      for (let t = 0; t < 0.32; t += DT) { for (const x of xs) e.host.fx.burst("glow", x, groundY(e, x) - 3, 1, 0xffffff); yield 0; }
      K.A.once("atk"), K.A.sound("explosion", 0.5);
      let hit = !1;
      for (let t = 0; t < 0.12; t += DT) { for (const x of xs) !hit && e.playerInRect(x - 16, groundY(e, x) - 40, 32, 40) && ((hit = !0), e.hit(0.9, !1, "fire", BURN(0.08, 2.5), 0.3)); yield 0; }
      for (const x of xs) K.A.zone(x, groundY(e, x), 30, 1.5, 0.04, { el: "fire", st: BURN(0.05, 1.5) });
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [140, 190], seen: "wind", idle: { speed: 14 },
      air: !0, moves: {
        spot: { w: (c) => (c.d < 300 ? 2 : 0), cd: [4, 5], kind: "ranged", run: (K) => spot(K) },
        flash: { w: (c) => (c.d < 120 ? 1.2 : 0), cd: [4.5, 6], run: (K) => K.strike({ tele: 0.5, fw: 120, fh: 60, mult: 0.2, st: STUN(0.6), knock: 0, tint: SUNC, sound: "explosion", recT: 0.5 }) },
        rays: { w: (c) => (c.d < 280 ? 1.8 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_orb", n: 3, gaps: [0.14], speed: 280, mult: 0.4, el: "fire", tint: SUNC, scale: 0.6, recT: 0.5 }) },
        shut: { w: () => 0, cd: [4.5, 6], *run(K) { M.shutT = e.host.time.now + 1000; K.A.play("hurt"), K.A.sound("block", 0.4); yield 1; } },
      },
      react: { close: "flash", spam: "shut" }, closeD: 50, reactCd: [3, 4],
      *low(K) { yield* spot(K, 2); },
    });
  },
});

// ════ [정예] 천둥새 ════ 비행 거구 — 벼락 자리를 읽어라
//   ★벼락 넷: 날개를 펴(0.75) 내 둘레 넷 · 발톱 내리꽂기 0.5 (출혈) · 날갯짓 돌풍 0.5 (밀어냄) · 번개 구슬 낳기 0.9 끊김
//   ★천둥 울음: 0.6 → 둘레 굳힘 · ★번개 타고 날기: 0.4 → 번개처럼 일직선으로 지나감 (빠름, 지나간 줄에 번쩍)
//   반응 2: 붙으면 울음 · 시전엔 돌풍 · 자세(50%): ★폭풍이 짙어져 벼락이 내 자리를 따라 둘씩 · 30%: 벼락 둘 + 번개 타기 → 2초 내려앉음
register("gl_thunder", {
  ...X.pxThunderbird, speed: 120, sight: 340, atkMul: 1.6, altCap: 150,
  *brain(e, A) {
    const M = e.fz.mem;
    const storm = function* (K, tl = 0.75) {
      const p = K.A.p.cx;
      yield* strikes(e, K.A, [-90, -30, 30, 90].map((d) => p + d), { anim: "storm", tele: tl, mult: 1, recT: M.storm ? 0.1 : 0.6 });
      M.storm && (yield* strikes(e, K.A, [K.A.p.cx], { anim: "storm", tele: 0.45, mult: 0.9 }));
    };
    const gust = (K) => K.volley({ tele: 0.5, sprite: "p_wave", fan: 3, spread: 0.25, speed: 240, mult: 0.5, el: "wind", tint: 0xe0f0ff, recT: 0.6 });
    const bolt = function* (K, tl = 0.4) {
      K.A.face(), K.A.tele(tl), K.A.play("wind");
      for (let t = 0; t < tl; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, Math.random() < 0.5 && e.host.fx.burst("spark", e.cx, e.cy, 1, BOLTC), yield 0);
      K.A.once("atk"), K.A.sound("explosion", 0.5);
      const d = dirTo(K.A), ty = K.A.p.body.y - 18;
      let hit = !1;
      for (let t = 0; t < 0.4; t += DT) (e.body.vx = d * 560, e.body.vy = (ty - e.body.y) * 8, e.host.fx.burst("spark", e.cx, e.cy, 1, BOLTC), !hit && e.playerInRect(e.cx - 18, e.body.y - 26, 36, 30) && ((hit = !0), e.hit(1, !0, "lightning", STUN(0.3), 1)), yield 0);
      e.body.vy = -200;
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [120, 170], alt: 80, seen: "storm", seenSound: "bossRoar", idle: { rx: 70, ry: 14, speed: 40 },
      moves: {
        storm: { w: (c) => (c.d < 300 ? 1.8 : 0), cd: [4.5, 6], kind: "ranged", run: (K) => storm(K) },
        talon: { w: (c) => (c.d < 240 ? 2 : 0), cd: [3, 4], run: (K) => K.plunge({ tele: 0.5, v: 440, mult: 1.3, st: BLEED(0.08, 2.5), stuckT: 1 }) },
        gust: { w: (c) => (c.d < 280 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: gust },
        brood: { w: () => (allies(e, 240).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "storm", col: BOLTC }))) return; yield* K.summon({ id: "gl_orb", n: 2, max: 3, dx: 50, anim: "storm", col: BOLTC, tele: 0 }); } },
        roar: { w: (c) => (c.d < 90 ? 0.8 : 0), cd: [5, 6.5], run: (K) => K.area({ tele: 0.6, r: 70, h: 90, mult: 0.3, el: "lightning", st: STUN(0.6), knock: 0.4, tint: BOLTC, sound: "bossRoar", shake: 2, recT: 0.6 }) },
        bolt: { w: (c) => (c.d < 260 ? 1.2 : 0), cd: [4, 5], run: (K) => bolt(K) },
      },
      react: { close: "roar", cast: "gust" }, closeD: 40, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.storm = 1; K.A.play("storm"), K.A.sound("explosion", 1); e.host.fx.burst("spark", e.cx, e.cy, 18, BOLTC); yield 0.9; } },
      *low(K) {
        yield* storm(K, 0.6);
        yield* storm(K, 0.5);
        yield* bolt(K, 0.4);
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = Math.min(150, e.body.vy + 15)), yield 0);
      },
    });
  },
});

// ════ 유리병 소라게 ════ 버티기 — 튀어나올 때
//   ★유리병 숨기: 다가오면 쏙 숨어 0.25배 → 0.6 지나 튀어나와 큰 집게 (가까우면) · 집게 집기 0.4/0.12/0.6 · 병 굴리기 0.5 · ★집게 연타 셋 0.36
//   반응: 3타 연속이면 숨기 · 30%: 병이 깨져 숨기 없음, 빨라짐
register("gl_crab", {
  ...X.pxBottleCrab, speed: 50, sight: 220, atkMul: 0.9,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return M && !M.broken && e.host.time.now < (M.hideT ?? 0) ? dmg * 0.25 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const pinch = (K, o = {}) => K.strike({ wind: "out", tele: 0.4, dash: 80, fw: 30, fh: 20, mult: 0.9, knock: 1, fx: "heavy", tint: GLASSC, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [0, 34], seen: "out", idle: { speed: 16 },
      moves: {
        pinch: { w: (c) => (c.d < 46 && c.ay < 24 ? 2.2 : 0), cd: [1.8, 2.6], run: (K) => pinch(K) },
        hide: {
          w: (c) => (!M.broken && c.d < 50 ? 1.2 : 0), cd: [3.5, 4.5],
          *run(K) {
            M.hideT = e.host.time.now + 1100;
            K.A.stop(1), K.A.play("hide"), K.A.sound("block", 0.4);
            yield 0.6;
            K.A.tele(0.4);
            yield 0.4;
            Math.abs(K.A.dx) < 60 && (yield* pinch(K, { tele: 0.32, dash: 160, mult: 1.1 }));
          },
        },
        roll: { w: (c) => (!M.broken && c.d > 50 && c.d < 180 && c.ay < 24 ? 1.2 : 0), cd: [4, 5], run: (K) => K.rush({ wind: "hide", run: "hide", tele: 0.5, v: 230, dur: 0.8, mult: 0.8, knock: 1.2, fw: 22, fh: 20, recT: 0.7 }) },
        flurry: { w: (c) => (c.d < 46 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], *run(K) { for (let k = 0; k < 3; k++) yield* K.strike({ tele: k ? 0.32 : 0.36, fw: 28, fh: 20, mult: 0.45, knock: k === 2 ? 1.2 : 0.1, recT: k === 2 ? 0.6 : 0.06 }); } },
      },
      react: { spam: "hide" }, reactCd: [5, 6.5],
      *low(K) { M.broken = 1, M.hideT = 0, (e.speed *= 1.5); K.A.play("hurt"), K.A.sound("breakHit", 0.8); e.host.fx.burst("chunk", e.cx, e.cy, 12, GLASSC); yield 0.6; },
    });
  },
});

// ════ 도굴꾼 해골 ════ 근접 — 곡괭이가 올라가면
//   ★곡괭이 내려찍기: 치켜들어(0.55) → 땅을 파며 유리 조각 튐 · 곡괭이 휘두르기 0.4/0.12 · 유리 조각 던지기 0.45 · ★무너짐: 뼈가 흩어졌다 1.2초 뒤 다시 맞춰짐 (흩어진 동안 0.3배, 30%에 한 번)
//   반응: 등 뒤엔 휘두르기
register("gl_skel", {
  ...X.pxGraveSkel, speed: 44, sight: 240, atkMul: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.boneT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      keep: [30, 60], seen: "wind", idle: { speed: 14 },
      moves: {
        pick: { w: (c) => (c.d < 60 && c.ay < 30 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => K.area({ tele: 0.55, r: 30, fwd: 30, h: 30, mult: 1.2, shake: 2, tint: GLASSC, dust: SANDC, recT: 0.8, after: function* (h, x, y) { for (let k = 0; k < 3; k++) K.A.shoot({ sprite: "p_thorn", speed: 170, gravity: 500, life: 1, radius: 4 }, x, y - 6, -Math.PI / 2 + (k - 1) * 0.6, 0.3, { opts: { tint: GLASSC, scale: 0.7 } }); } }) },
        swing: { w: (c) => (c.d < 50 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.4, fw: 36, fh: 28, mult: 0.9, knock: 1.2, fx: "slash", tint: 0xd0d0d0, recT: 0.6 }) },
        shard: { w: (c) => (c.d > 60 && c.d < 240 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "p_thorn", mult: 0.6, st: BLEED(0.04, 1.5), tint: GLASSC, scale: 1, foes: !1, recT: 0.6 }) },
        turn: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.36, fw: 36, fh: 28, mult: 0.8, knock: 1, recT: 0.6 }) },
      },
      react: { behind: "turn" },
      *low(K) {
        M.boneT = e.host.time.now + 1600;
        K.A.play("hurt"), K.A.sound("breakHit", 0.7), e.host.fx.burst("chunk", e.cx, e.cy, 12, 0xe8e0d0);
        yield 1.2;
        K.A.play("wind"), K.A.sound("block", 0.4), K.A.tele(0.4);
        yield 0.4;
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.1);
      },
    });
  },
});

// ════ 낙타거미 ════ 빠른 돌격 — 물고 빠진다
//   ★순식간 돌진 물기: 0.4 → 쭉 달려와 두 겹 턱 (출혈) → 바로 물러남 · 연속 물기 둘 0.36 · ★지그재그: 좌우로 두 번 꺾어 달려듦 0.4 · 모래 차올리기 0.36
//   반응: 3타 연속이면 물러남 · 30%: 돌진 물기 셋
register("gl_solifuge", {
  ...X.pxSolifuge, speed: 130, sight: 280, atkMul: 0.9,
  *brain(e, A) {
    const dart = function* (K, tl = 0.4) {
      const r = yield* K.rush({ tele: tl, v: 380, dur: 0.6, mult: 0.9, st: BLEED(0.06, 2), knock: 0.8, fw: 24, fh: 18, stun: !1, recT: 0.05 });
      e.body.vx = -e.facing * 220;
      yield 0.4;
      return r;
    };
    yield* duel(e, A, {
      keep: [70, 120], seen: "wind", idle: { speed: 30 },
      moves: {
        dart: { w: (c) => (c.d < 220 && c.ay < 24 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => dart(K) },
        bites: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], *run(K) { yield* K.strike({ tele: 0.36, dash: 100, fw: 26, fh: 18, mult: 0.5, knock: 0.2, recT: 0.08 }); yield* K.strike({ tele: 0.32, dash: 100, fw: 26, fh: 18, mult: 0.6, st: BLEED(0.04, 2), knock: 1, fx: "slash", tint: SANDC, recT: 0.5 }); } },
        zig: {
          w: (c) => (c.d > 60 && c.d < 200 ? 1.2 : 0), cd: [4, 5],
          *run(K) {
            K.A.tele(0.4), K.A.play("move");
            for (const s of [1, -1]) { for (let t = 0; t < 0.18; t += DT) (e.body.vx = dirTo(K.A) * 200, e.body.vy = s * -60, yield 0); }
            yield* K.strike({ tele: 0.32, dash: 200, fw: 28, fh: 18, mult: 0.8, knock: 1, fx: "slash", tint: SANDC, recT: 0.6 });
          },
        },
        kick: { w: (c) => (c.d < 70 ? 1 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.36, fw: 50, fh: 24, back: -40, mult: 0.2, knock: 0.3, tint: SANDC, recT: 0.5, onHit: () => K.A.blind(1) }) },
      },
      react: { spam: "hopBack" }, reactCd: [3, 4],
      *low(K) { yield* dart(K, 0.4); yield* dart(K, 0.36); yield* dart(K, 0.36); },
    });
  },
});

// ════ [정예] 개미귀신 ════ 매복 거구 — 깔때기 가장자리에서
//   ★모래 깔때기: 가까우면 모래가 흘러 나를 한가운데로 끌어당김 (1.5초, 구르면 끊김) → 큰턱 · 큰턱 물기 0.5/0.15/0.9 (출혈) · 모래 퍼붓기 셋 0.55
//   ★파고들어 솟기: 모래 속으로 → 내 발밑 0.6 · 유리턱 개미 부르기 0.9 끊김 · 모래 파도: 0.6 → 양쪽으로 모래 물결
//   반응 2: 붙으면 파도 · 3타 연속이면 파고들기 · 자세(50%): ★깔때기가 넓어져 끌어당기기가 세지고 모래 퍼붓기가 다섯 · 30%: 끌어당기기 → 큰턱 둘 → 2초 숨참
register("gl_antlion", {
  ...X.pxAntlion, speed: 30, sight: 300, atkMul: 1.7, heavy: 1,
  damage(e, dmg) {
    return under(e) ? dmg * 0.2 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const jaws = (K, o = {}) => K.strike({ tele: 0.5, dash: 60, fw: 44, fh: 30, mult: 1.4, st: BLEED(0.08, 2.5), knock: 1.4, fx: "heavy", tint: SANDC, win: 0.15, recT: 0.9, ...o });
    const pit = function* (K) {
      K.A.stop(1), K.A.tele(0.5), K.A.play("sink");
      yield 0.5;
      K.A.sound("splat", 0.4);
      const f = M.wide ? 900 : 600, r = M.wide ? 220 : 160;
      for (let t = 0; t < 1.5; t += DT) {
        const p = K.A.p;
        if (p.iframes > 0 && t > 0.2) break;
        Math.abs(p.cx - e.cx) > 30 && Math.abs(p.cx - e.cx) < r && (p.body.vx += (e.cx > p.cx ? 1 : -1) * f * DT);
        Math.random() < 0.5 && e.host.fx.burst("dust", e.cx + (Math.random() - 0.5) * r * 2, e.body.y - 2, 1, SANDC);
        if (Math.abs(p.cx - e.cx) < 40) break;
        yield 0;
      }
    };
    const fling = (K, o = {}) => K.toss({ wind: "fling", atk: "fling", tele: 0.55, sprite: "p_rock", n: M.wide ? 5 : 3, gap: 0.12, spread: 140, mult: 0.6, tint: SANDC, chunk: SANDC, foes: !1, recT: 0.7, ...o });
    yield* duel(e, A, {
      keep: [0, 60], seen: "rise", seenSound: "bossRoar", idle: { speed: 6, range: 20 },
      moves: {
        pit: { w: (c) => (c.d > 50 && c.d < 200 ? 1.8 : 0), cd: [5, 6.5], *run(K) { yield* pit(K); Math.abs(K.A.dx) < 70 && (yield* jaws(K, { tele: 0.4 })); } },
        jaws: { w: (c) => (c.d < 60 && c.ay < 30 ? 2.2 : 0), cd: [2, 2.8], run: (K) => jaws(K) },
        fling: { w: (c) => (c.d < 280 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => fling(K) },
        burrow: {
          w: (c) => (c.d > 80 ? 1 : 0.3), cd: [6, 8],
          *run(K) {
            K.A.stop(1);
            yield K.A.once("sink");
            M.underT = e.host.time.now + 2400;
            for (let t = 0; t < 1.6 && Math.abs(K.A.dx) > 14; t += DT) (K.A.walk(dirTo(K.A), e.speed * 4, { climb: !1 }), Math.random() < 0.3 && e.host.fx.burst("dust", e.cx, e.body.y - 2, 1, SANDC), yield 0);
            K.A.stop(1), K.A.tele(0.6, { bar: [e.cx, 90] });
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.5 && e.host.fx.burst("dust", e.cx + (Math.random() - 0.5) * 70, e.body.y - 2, 1, SANDC), yield 0);
            M.underT = 0;
            K.A.once("rise"), K.A.sound("explosion", 0.7), K.A.shake(3);
            yield* window(e, () => [e.cx - 44, e.body.y - 60, 88, 60], () => (e.hit(1.3, !1, "earth", BLEED(0.06, 2), 1.4), (K.A.p.body.vy = -420)));
            K.A.play("rec");
            yield 0.9;
          },
        },
        call: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "fling", col: GLASSC }))) return; yield* K.summon({ id: "gl_ant", n: 2, max: 3, dx: 50, anim: "fling", col: GLASSC, tele: 0 }); } },
        wave: {
          w: () => 0, cd: [3.5, 4.5],
          *run(K) {
            K.A.stop(1), K.A.tele(0.6), K.A.play("fling");
            yield 0.6;
            K.A.sound("thud", 0.7), K.A.shake(2);
            for (const d of [-1, 1]) K.A.shoot({ sprite: "p_wave", speed: 220, life: 1, radius: 10 }, e.cx + d * 30, e.body.y - 8, d > 0 ? 0 : Math.PI, 0.7, { el: "earth", opts: { tint: SANDC } });
            yield 0.7;
          },
        },
      },
      react: { close: "wave", spam: "burrow" }, closeD: 30, reactCd: [4.5, 6],
      posture: { at: 0.5, *run(K) { M.wide = 1; K.A.play("fling"), K.A.sound("bossRoar", 0.6); e.host.fx.burst("dust", e.cx, e.body.y - 4, 20, SANDC); yield 0.9; } },
      *low(K) { yield* pit(K); yield* jaws(K, { tele: 0.4, recT: 0.1 }); yield* jaws(K, { tele: 0.36, recT: 2 }); },
    });
  },
});
