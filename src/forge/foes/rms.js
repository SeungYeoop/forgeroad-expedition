// 모스스파이어 몬스터 12종 행동 (그림은 px_ms.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-13, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_ms.js";
import { DT, STUN, BLEED, POIS, hop, dirTo, groundY, used, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

const GOLD = 0xffe090, MOSSC = 0x6a9a4a, STONEC = 0x9a9284;
// 한 번 맞히는 판정 창 (기본 0.12초)
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 울림 고리 n겹 (고리 사이 빈칸은 안전, 구르면 안전)
function* rings(e, A, o = {}) {
  const cx = o.x ?? e.cx, cy = o.y ?? e.body.y - 20;
  for (let k = 0; k < (o.n ?? 3); k++) {
    A.sound("block", 0.7), A.shake(1.2);
    const r = (o.r0 ?? 50) + k * (o.step ?? 34);
    e.host.fx.anim("ring", cx, cy, { scale: r / 22, tint: GOLD });
    const p = A.p, d = Math.hypot(p.cx - cx, p.cy - cy);
    d < r && d > r - 30 && !(p.iframes > 0) && e.hit(o.mult ?? 0.6, !1, "phys", k === 0 ? o.st : void 0, 0.8);
    yield o.gap ?? 0.25;
  }
}

// ════ 이끼 수도승 ════ 지원 근접 — 기도를 끊어라
//   지팡이 내려치기 0.45/0.12/0.6 · ★기도: 다치면 멈춰 자기와 둘레 몬스터를 채움 0.9 끊김 · 지팡이 찌르기 돌진 0.4/—/0.6 · ★염주 휘감기: 염주를 던져 휘감아 묶음 0.5/—/0.6
//   반응: 3타 연속이면 지팡이 회전(둘레) · 30%: 마지막 기도(크게) 후 0.5배로 명상 1.5초
register("ms_monk", {
  ...X.pxMonk, speed: 52, sight: 240, atkMul: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.calmT ?? 0) ? dmg * 0.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const pray = function* (K, amt = 0.15, tl = 0.9) {
      if (!(yield* K.channel({ tele: tl, anim: "pray", col: GOLD }))) return;
      K.A.sound("buff", 0.5), e.host.fx.anim("ring", e.cx, e.cy, { scale: 2.4, tint: GOLD });
      for (const q of [e, ...allies(e, 160)]) (q.hp = Math.min(q.maxHp, q.hp + q.maxHp * amt)), e.host.fx.burst("glow", q.cx, q.cy, 6, GOLD);
    };
    yield* duel(e, A, {
      keep: [0, 36], seen: "wind", idle: { speed: 18 },
      moves: {
        staff: { w: (c) => (c.d < 46 && c.ay < 26 ? 2.4 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.45, dash: 80, fw: 30, fh: 26, mult: 1, knock: 1, fx: "heavy", tint: GOLD, recT: 0.6 }) },
        pray: { w: (c) => (c.hp < 0.8 && c.d > 50 ? 1.6 : 0), cd: [7, 9], kind: "ranged", run: (K) => pray(K) },
        thrust: { w: (c) => (c.d > 40 && c.d < 150 && c.ay < 24 ? 1.4 : 0), cd: [3, 4], run: (K) => K.rush({ tele: 0.4, v: 280, dur: 0.5, mult: 0.9, knock: 1.2, fw: 30, fh: 14, stun: !1, recT: 0.6 }) },
        beads: { w: (c) => (c.d > 50 && c.d < 200 ? 1.2 : 0), cd: [4.5, 6], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_orb", speed: 220, mult: 0.4, st: STUN(0.6), tint: 0x8a6038, scale: 0.7, recT: 0.6 }) },
        spin: { w: () => 0, cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.4, r: 44, h: 40, mult: 0.8, knock: 1.6, tint: GOLD, dust: STONEC, recT: 0.6 }) },
      },
      react: { spam: "spin" }, reactCd: [3, 4],
      *low(K) { yield* pray(K, 0.25, 1); M.calmT = e.host.time.now + 1500; K.A.play("pray"); yield 1.5; },
    });
  },
});

// ════ 바위 야크 ════ 돌격 — 땅 긁기를 읽어라
//   ★땅 긁고 돌진: 머리를 숙이고 앞발로 긁다(0.7) 일직선 돌진, 벽에 박으면 어지러움 · 뿔 치받기 0.4/0.12/0.6 (띄움) · 엉덩이 들이받기(뒤) 0.36
//   ★눈사태 울음: 크게 울어 둘레에 돌이 떨어짐 셋 0.6 · 30%: 돌진 왕복 둘
register("ms_yak", {
  ...X.pxYak, speed: 46, sight: 260, atkMul: 1.2, heavy: 0.7,
  *brain(e, A) {
    const charge = (K, o = {}) => K.rush({ tele: 0.7, v: 280, dur: 1.2, mult: 1.3, knock: 2, fw: 28, fh: 26, stunT: 1.4, dust: STONEC, recT: 0.8, ...o });
    yield* duel(e, A, {
      keep: [60, 110], seen: "wind", idle: { speed: 14, range: 60 },
      moves: {
        charge: { w: (c) => (c.d < 240 && c.ay < 30 ? 2.4 : 0), cd: [3, 4], run: (K) => charge(K) },
        horn: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.4, fw: 28, fh: 24, dash: 80, mult: 1, up: 360, knock: 0.6, fx: "heavy", tint: STONEC, recT: 0.6 }) },
        rump: { w: () => 0, cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.36, fw: 28, fh: 24, back: -28, mult: 0.9, knock: 1.8, recT: 0.5 }) },
        bellow: {
          w: (c) => (c.d < 200 ? 1 : 0), cd: [6, 8],
          *run(K) {
            K.A.stop(1), K.A.tele(0.6), K.A.play("wind"), K.A.sound("bossRoar", 0.3);
            const xs = [-40, 0, 40].map((d) => K.A.p.cx + d);
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.4 && e.host.fx.burst("dust", xs[Math.floor(Math.random() * 3)], K.A.p.body.y - 160, 1, STONEC), yield 0);
            for (const x of xs) (K.A.shoot({ sprite: "p_rock", speed: 30, gravity: 900, life: 1.4, radius: 6 }, x, K.A.p.body.y - 160, Math.PI / 2, 0.6, { el: "earth" }), yield 0.12);
            yield 0.6;
          },
        },
      },
      react: { behind: "rump" },
      *low(K) { yield* charge(K, { stun: !1, recT: 0.1 }); e.facing = dirTo(K.A); yield* charge(K, { tele: 0.5 }); },
    });
  },
});

// ════ 종 껍질 딱정벌레 ════ 버티기 — 종이 울린 뒤에
//   ★종 숨기: 종 속에 숨으면 어디서 쳐도 막고 0.9초 뒤 "땡" — 가까우면 잠깐 굳음 · 뿔 떠받기 0.35/0.12/0.5 · 종 굴리기: 종째로 굴러옴 0.5/0.8/0.8
//   ★종 울림 고리 둘 0.5 · 반응: 3타 연속이면 종 숨기 · 30%: 종이 깨져 막기 없음, 빨라짐
register("ms_beetle", {
  ...X.pxBellBeetle, speed: 40, sight: 200, atkMul: 1, heavy: 0.6,
  blocks(e, S) {
    const M = e.fz?.mem;
    return !!M && !M.broken && e.host.time.now < (M.shellT ?? 0) && !S.pierceShield;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const shell = function* (K) {
      M.shellT = e.host.time.now + 900;
      K.A.stop(1), K.A.play("hide"), K.A.tele(0.9);
      yield 0.9;
      K.A.once("ring"), K.A.sound("block", 0.6), K.A.shake(1);
      e.host.fx.anim("ring", e.cx, e.body.y - 10, { scale: 1.8, tint: GOLD });
      yield* window(e, () => [e.cx - 40, e.body.y - 40, 80, 40], () => e.hit(0.4, !1, "phys", STUN(0.5), 0.6));
      yield 0.4;
    };
    yield* duel(e, A, {
      keep: [0, 30], seen: "wind", idle: { speed: 14, range: 40 },
      moves: {
        horn: { w: (c) => (c.d < 44 && c.ay < 24 ? 2.4 : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.35, dash: 140, fw: 26, fh: 18, mult: 1, knock: 1.2, fx: "slash", tint: 0xd8c8a0, recT: 0.5 }) },
        shell: { w: (c) => (!M.broken && c.d < 40 ? 1.2 : 0), cd: [3, 4.5], run: shell },
        roll: { w: (c) => (c.d > 50 && c.d < 200 && c.ay < 24 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.5, wind: "hide", run: "hide", v: 240, dur: 0.8, mult: 0.9, knock: 1.4, fw: 22, fh: 20, recT: 0.8 }) },
        chime: { w: (c) => (c.d < 120 ? 1 : 0), cd: [5, 6.5], *run(K) { K.A.stop(1), K.A.tele(0.5); yield K.A.once("ring"); yield* rings(e, K.A, { n: 2, r0: 40, step: 30, mult: 0.5 }); yield 0.5; } },
      },
      react: { spam: "shell" }, reactCd: [3.5, 4.5],
      *low(K) { M.broken = 1, M.shellT = 0, (e.speed *= 1.5); K.A.play("hurt"), K.A.sound("breakHit", 0.7); e.host.fx.burst("chunk", e.cx, e.cy, 10, GOLD); yield 0.6; },
    });
  },
});

// ════ [정예] 석상 수도원장 ════ 버티기 거구 — 손바닥을 읽어라
//   ★손바닥 내려찍기: 땅울림이 앞으로 퍼짐 0.6/0.1/1.0 · 돌 염주 던지기(셋) 0.5/—/0.7 · 이끼 꼬마 부르기 0.8 끊김 · 합장 박수(둘레) 0.55/0.1/0.8
//   ★명상: 1.5초 돌이 되어 0.3배 + 둘레 동료 회복 · 손날 치기 0.45/0.12/0.6
//   반응 2: 등 뒤엔 손날 · 3타 연속이면 명상 · 자세(50%): ★석상이 깨져 팔이 넷 — 손바닥이 둘 · 30%: 손바닥 셋 → 2초 숨참
register("ms_abbot", {
  ...X.pxAbbot, speed: 30, sight: 260, atkMul: 1.7, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.zenT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const palm = (K, o = {}) => K.area({
      tele: 0.6, r: 40, fwd: 30, h: 30, mult: 1.4, shake: 3, tint: GOLD, dust: STONEC, recT: 1,
      after: function* (hit, x, y) { K.A.shoot({ sprite: "p_wave", speed: 230, life: 0.9, radius: 9 }, x, y - 8, e.facing > 0 ? 0 : Math.PI, 0.6, { el: "earth", opts: { tint: GOLD } }); }, ...o,
    });
    yield* duel(e, A, {
      keep: [0, 50], seen: "wind", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        palm: { w: (c) => (c.d < 160 && c.ay < 40 ? 2.2 : 0), cd: [2.8, 3.6], *run(K) { yield* palm(K, M.four ? { recT: 0.12 } : {}); M.four && (yield* palm(K, { tele: 0.45 })); } },
        beads: { w: (c) => (c.d > 70 && c.d < 260 ? 1.6 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, wind: "throw", atk: "throw", sprite: "p_rock", g: 480, n: 3, gap: 0.12, spread: 70, mult: 0.6, tint: 0x8a6038, scale: 0.8, foes: !1, recT: 0.7 }) },
        call: { w: () => (allies(e, 200).length < 2 ? 1 : 0), cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "wind", col: MOSSC }))) return; yield* K.summon({ id: "ms_mossling", n: 2, max: 3, anim: "wind", col: MOSSC, tele: 0 }); } },
        clap: { w: (c) => (c.d < 70 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.55, r: 56, h: 50, mult: 1.1, knock: 1.6, tint: GOLD, dust: STONEC, sound: "block", recT: 0.8 }) },
        zen: {
          w: () => 0, cd: [6, 7],
          *run(K) {
            M.zenT = e.host.time.now + 1500;
            K.A.play("idle"), K.A.stop(1), K.A.sound("buff", 0.5), e.host.fx.burst("glow", e.cx, e.cy, 10, GOLD);
            for (const q of allies(e, 180)) (q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.15)), e.host.fx.burst("glow", q.cx, q.cy, 5, GOLD);
            yield 1.5;
          },
        },
        chop: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.45, fw: 40, fh: 34, mult: 1, knock: 1.6, fx: "heavy", tint: GOLD, recT: 0.6 }) },
      },
      react: { behind: "chop", spam: "zen" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.four = 1; K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.cy, 14, STONEC); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* palm(K, { tele: k ? 0.45 : 0.6, recT: k < 2 ? 0.12 : 2 }); },
    });
  },
});

// ════ 산 학 ════ 비행 — 비스듬한 찌르기를 읽어라
//   ★비스듬히 찔러 내려오기: 긴 부리를 앞세워 0.45/—/0.9 (출혈, 빗나가면 땅에 박힘) · 날개 치기 0.4/0.12/0.5 · 한 발로 서서 노려보기(빈틈 유인) → 바로 찌르기 0.3
//   ★물고기 잡기: 낮게 스치며 부리로 집어 위로 던짐 0.4/0.5 · 반응: 붙으면 위로 · 30%: 찌르기 왕복 둘
register("ms_crane", {
  ...X.pxCrane, speed: 110, sight: 280, atkMul: 0.9, altCap: 140,
  *brain(e, A) {
    const stab = (K, o = {}) => K.plunge({ tele: 0.45, v: 400, mult: 1, st: BLEED(0.1, 2.5), stuckT: 0.9, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [90, 130], alt: 80, seen: "wind", idle: { rx: 70, ry: 14, speed: 50 },
      moves: {
        stab: { w: (c) => (c.d < 220 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => stab(K) },
        wing: { w: (c) => (c.d < 50 && c.ay < 40 ? 1.6 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.4, fw: 34, fh: 30, mult: 0.7, knock: 1.4, recT: 0.5 }) },
        stare: {
          w: (c) => (c.d < 160 ? 1 : 0), cd: [5, 6.5],
          *run(K) { K.A.play("idle"), K.A.face(); for (let t = 0; t < 0.9; t += DT) (e.body.vx *= 0.85, e.body.vy *= 0.85, yield 0); yield* stab(K, { tele: 0.32 }); },
        },
        scoop: { w: (c) => (c.d < 180 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.strafe({ tele: 0.4, v: 320, mult: 0.6, st: void 0 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { yield* stab(K, { stuckT: 0.2 }); yield* stab(K, { tele: 0.4 }); },
    });
  },
});

// ════ 기도 깃발 정령 ════ 비행 — 바람을 타라
//   깃발 줄 채찍 0.4/0.12/0.6 · ★바람 밀기: 앞쪽을 크게 밀어냄 0.5/0.6 · ★깃발 감기: 휘감아 1초 묶고 당김 0.5 · 글자 날리기 셋 0.45/—/0.5
//   반응: 붙으면 바람 · 30%: 깃발이 찢겨 조각 다섯을 사방으로
register("ms_flag", {
  ...X.pxFlag, speed: 90, sight: 260, atkMul: 0.8, altCap: 110,
  *brain(e, A) {
    const push = function* (K) {
      K.A.face(), K.A.tele(0.5), K.A.play("wind");
      yield 0.5;
      K.A.once("atk"), K.A.sound("dash", 0.5);
      for (let t = 0; t < 0.6; t += DT) {
        const p = K.A.p;
        Math.sign(p.cx - e.cx) === e.facing && Math.abs(p.cx - e.cx) < 180 && Math.abs(p.body.y - e.body.y) < 80 && !(p.iframes > 0) && (p.body.vx += e.facing * 900 * DT);
        Math.random() < 0.5 && e.host.fx.burst("dust", e.cx + e.facing * (30 + Math.random() * 120), e.cy + (Math.random() - 0.5) * 40, 1, 0xf0f0e0);
        yield 0;
      }
      yield 0.5;
    };
    yield* duel(e, A, {
      fly: !0, keep: [60, 100], alt: 30, seen: "wind", idle: { rx: 50, ry: 12, speed: 40 },
      moves: {
        lash: { w: (c) => (c.d < 70 && c.ay < 40 ? 2.2 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.4, fw: 56, fh: 22, mult: 0.8, knock: 1, fx: "slash", tint: 0xf0d080, recT: 0.6 }) },
        push: { w: (c) => (c.d < 160 ? 1.4 : 0), cd: [4.5, 6], run: push },
        wrap: { w: (c) => (c.d < 60 && c.ay < 40 ? 1.2 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.5, fw: 40, fh: 30, mult: 0.5, st: STUN(1), knock: 0, recT: 0.6, onHit: () => (A.p.body.vx = (e.cx - A.p.cx) * 3) }) },
        glyphs: { w: (c) => (c.d < 240 ? 1.6 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_orb", n: 3, gaps: [0.16], speed: 200, mult: 0.4, el: "arcane", tint: GOLD, scale: 0.6, recT: 0.5 }) },
      },
      react: { close: "push" }, closeD: 34, reactCd: [3, 4],
      *low(K) { K.A.tele(0.5), K.A.play("wind"); yield 0.5; K.A.sound("breakHit", 0.4); for (let k = 0; k < 5; k++) K.A.shoot({ sprite: "p_thorn", speed: 220, life: 1, radius: 4 }, e.cx, e.cy, -Math.PI / 2 + (k - 2) * 0.6 + Math.PI / 2 * (k % 2 ? 1 : 0), 0.35, { opts: { tint: 0xf0d080 } }); yield 0.6; },
    });
  },
});

// ════ 이끼 꼬마 ════ 무리 — 하나씩
//   통통 몸통 박치기 0.36/0.4/0.4 · 굴러 오기 0.4/0.6/0.5 · ★이끼 뭉치기: 셋 이상 모이면 서로 붙어 크게 굴러옴 · ★포자 퐁: 맞으면 작은 포자를 튀김
//   30%: 땅에 붙어 이끼로 변해 0.4배 2초 회복
register("ms_mossling", {
  ...X.pxMossling, speed: 60, sight: 200, atkMul: 0.7,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && e.host.time.now - (M.puffAt ?? 0) > 800) (M.puffAt = e.host.time.now), e.host.fx.burst("glow", e.cx, e.cy, 4, MOSSC);
    return e.host.time.now < (M?.rootT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      keep: [0, 26], seen: "wind", idle: { speed: 20 },
      moves: {
        bump: { w: (c) => (c.d < 80 && c.ay < 24 ? 1.8 : 0), cd: [2, 2.8], run: (K) => K.pounce({ tele: 0.36, vy: 260, r: 18, mult: 0.7, recT: 0.4 }) },
        spore: { w: (c) => (c.d < 60 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.45, r: 36, h: 30, mult: 0.5, el: "poison", st: POIS(0.04, 1.5), knock: 0.8, tint: MOSSC, dust: MOSSC, recT: 0.6 }) },
        roll: { w: (c) => (c.d > 40 && c.d < 180 && c.ay < 24 ? 1.4 : 0), cd: [3, 4], run: (K) => K.rush({ tele: 0.4, v: 220, dur: 0.6, mult: 0.7, knock: 1, fw: 18, fh: 16, stun: !1, recT: 0.5 }) },
        ball: { w: (c) => (allies(e, 70).filter((q) => q.def.id === "ms_mossling").length >= 2 && c.d < 200 ? 2 : 0), cd: [6, 8], run: (K) => K.rush({ tele: 0.5, v: 240, dur: 1, mult: 1.1, knock: 1.6, fw: 26, fh: 24, stun: !1, recT: 0.7 }) },
      },
      *low(K) { M.rootT = e.host.time.now + 2000; K.A.play("idle"), K.A.stop(1); for (let t = 0; t < 2; t += 0.25) (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03), e.host.fx.burst("glow", e.cx, e.cy, 1, MOSSC), yield 0.25); },
    });
  },
});

// ════ [정예] 종지기 거인 ════ 버티기 거구 — 고리 사이로
//   종망치 내려치기 0.6/0.1/1.0 (땅울림) · ★울림 고리 세 겹: 등의 종을 쳐 가까울수록 아프고 첫 고리는 굳음 0.6/0.25씩 · 망치 휘둘러 밀어내기 0.5/0.12/0.8
//   ★종 떨구기: 망치로 종을 쳐서 내 머리 위로 종이 떨어짐 0.7 (맞으면 갇혀 1초) · 망치 던지기(돌아옴) 0.5
//   반응 2: 등 뒤엔 휘두르기 · 3타 연속이면 고리 · 자세(50%): ★종이 금 가 고리가 다섯 겹 · 30%: 고리 + 내려치기 둘 → 2초 숨참
register("ms_bellguard", {
  ...X.pxBellguard, speed: 38, sight: 280, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const ring = function* (K, tl = 0.6) { K.A.face(), K.A.stop(1), K.A.tele(tl); yield K.A.once("ring"); yield* rings(e, K.A, { n: M.crack ? 5 : 3, x: e.cx - e.facing * 18, y: e.body.y - 40, st: STUN(0.5) }); K.A.play("rec"); yield 0.6; };
    const smash = (K, o = {}) => K.area({ tele: 0.6, r: 50, fwd: 34, h: 30, mult: 1.6, shake: 3, tint: GOLD, dust: 0xa89a88, recT: 1, ...o });
    const swing = (K) => K.strike({ tele: 0.5, fw: 60, fh: 34, mult: 1.2, knock: 2, fx: "heavy", tint: GOLD, recT: 0.8 });
    yield* duel(e, A, {
      keep: [0, 60], seen: "ring", seenSound: "block", idle: { speed: 12, range: 50 },
      moves: {
        smash: { w: (c) => (c.d < 80 && c.ay < 40 ? 2.2 : 0), cd: [2.2, 3], run: (K) => smash(K) },
        ring: { w: (c) => (c.d < 160 ? 1.6 : 0), cd: [5, 7], run: (K) => ring(K) },
        swing: { w: (c) => (c.d < 70 && c.ay < 40 ? 1.4 : 0), cd: [3, 4], run: swing },
        bell: {
          w: (c) => (c.d < 220 ? 1 : 0), cd: [6, 8],
          *run(K) {
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.face(), K.A.stop(1), K.A.tele(0.7, { bar: [x, 40] }), K.A.play("ring"), K.A.sound("block", 0.5);
            for (let t = 0; t < 0.7; t += DT) (Math.random() < 0.4 && e.host.fx.burst("dust", x + (Math.random() - 0.5) * 30, gy - 150, 1, GOLD), yield 0);
            K.A.sound("thud", 0.9), K.A.shake(3), e.host.fx.anim("ring", x, gy - 20, { scale: 1.4, tint: GOLD });
            yield* window(e, () => [x - 20, gy - 40, 40, 40], () => e.hit(0.9, !1, "phys", STUN(1), 0));
            yield 0.6;
          },
        },
        hammer: {
          w: (c) => (c.d > 80 && c.d < 220 && c.ay < 30 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            K.A.face(), K.A.tele(0.5);
            yield K.A.once("wind");
            K.A.once("atk"), K.A.sound("swing", 0.7);
            const dir = e.facing, ox = e.cx + dir * 14, oy = e.body.y - 30;
            K.A.shoot({ sprite: "p_bigrock", speed: 240, life: 0.8, radius: 9 }, ox, oy, dir > 0 ? 0 : Math.PI, 1, { opts: { tint: 0x8a6038 } });
            yield 0.8;
            K.A.shoot({ sprite: "p_bigrock", speed: 240, life: 0.8, radius: 9 }, ox + dir * 190, oy, dir > 0 ? Math.PI : 0, 0.8, { opts: { tint: 0x8a6038 } });
            yield 0.7;
          },
        },
      },
      react: { behind: "swing", spam: "ring" }, reactCd: [3.5, 4.5],
      posture: { at: 0.5, *run(K) { M.crack = 1; K.A.play("ring"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx - e.facing * 18, e.body.y - 40, 14, GOLD); yield 0.9; } },
      *low(K) { yield* ring(K, 0.5); yield* smash(K, { recT: 0.12 }); yield* smash(K, { tele: 0.45, recT: 2 }); },
    });
  },
});

// ════ 산수리 ════ 비행 — 낚아채기를 읽어라
//   ★발톱 낚아채기: 내리꽂아 잡으면 들어 올렸다 떨어뜨림 0.5/0.14 · 급강하 0.45/—/0.9 · 날개 쳐 돌 날리기 0.45/—/0.5 · 스치기 0.36/0.5/0.4
//   반응: 붙으면 위로 · 30%: 높이 올라 급강하 둘
register("ms_eagle", {
  ...X.pxEagle, speed: 130, sight: 320, atkMul: 1, altCap: 150,
  *brain(e, A) {
    const snatch = function* (K) {
      K.A.face(), K.A.tele(0.5);
      for (let t = 0; t < 0.5; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, K.A.play("wind"), yield 0);
      K.A.once("atk"), K.A.sound("dash", 0.5);
      const p = K.A.p, dx = p.cx - e.cx, dy = p.body.y - 14 - e.body.y, L = Math.hypot(dx, dy) || 1;
      let got = !1;
      for (let t = 0; t < 0.6 && !got; t += DT) (e.body.vx = (dx / L) * 400, e.body.vy = (dy / L) * 400, (got = e.playerInRect(e.cx - 12, e.body.y - 18, 24, 26) && !(p.iframes > 0) && !p.dead), yield 0);
      if (!got) return void (K.A.play("move"), yield 0.8);
      used(e, "snatchHit");
      for (let t = 0; t < 0.6 && !p.dead; t += DT) ((e.body.vx = e.facing * 50), (e.body.vy = -170), (p.body.x = e.cx - p.body.w / 2), (p.body.y = e.body.y + 24), (p.body.vx = p.body.vy = 0), yield 0);
      p.body.vy = 100;
      e.hit(0.5, !1, "phys", BLEED(0.06, 2), 0.3);
      yield 0.5;
    };
    const dive = (K, o = {}) => K.plunge({ tele: 0.45, v: 400, mult: 1, stuckT: 0.9, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [100, 140], alt: 90, seen: "wind", idle: { rx: 80, ry: 16, speed: 60 },
      moves: {
        snatch: { w: (c) => (c.d < 200 ? 1.8 : 0), cd: [5, 6.5], run: snatch },
        dive: { w: (c) => (c.d < 220 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => dive(K) },
        gust: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_rock", fan: 2, spread: 0.3, speed: 220, mult: 0.4, scale: 0.6, recT: 0.5 }) },
        graze: { w: (c) => (c.d < 180 ? 1.2 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.36, v: 340, mult: 0.7 }) },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) { for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 170, e.speed * 1.5), yield 0); yield* dive(K, { stuckT: 0.2 }); yield* dive(K, { tele: 0.4 }); },
    });
  },
});

// ════ 연 정령 ════ 비행 — 왕복을 읽어라
//   ★모서리 베기 왕복: 바람에 기울며 베고 지나갔다 돌아옴 0.4/0.5/0.3/0.5/0.6 (출혈) · 연줄 휘감기 0.5/0.12 (묶음) · 꼬리 리본 탄 셋 0.45/—/0.5
//   ★돌풍 타기: 1초 바람을 타고 높이 올라 피함 · 반응: 붙으면 돌풍 타기 · 30%: 왕복 베기 셋
register("ms_kite", {
  ...X.pxKite, speed: 120, sight: 280, atkMul: 0.8, altCap: 130,
  *brain(e, A) {
    const pass = function* (K, n = 2) {
      for (let k = 0; k < n; k++) yield* K.strafe({ tele: k ? 0.3 : 0.4, v: 360, mult: 0.7, st: BLEED(0.06, 2) });
      yield 0.3;
    };
    yield* duel(e, A, {
      fly: !0, keep: [90, 130], alt: 50, seen: "wind", idle: { rx: 60, ry: 20, speed: 50 },
      moves: {
        pass: { w: (c) => (c.d < 220 ? 1.6 : 0), cd: [3.2, 4.2], run: (K) => pass(K) },
        string: { w: (c) => (c.d < 70 && c.ay < 50 ? 1.4 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.5, fw: 50, fh: 40, mult: 0.4, st: STUN(0.8), knock: 0, recT: 0.6 }) },
        ribbon: { w: (c) => (c.d < 240 ? 1.4 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_thorn", n: 3, gaps: [0.14], speed: 240, mult: 0.35, tint: 0xf06060, recT: 0.5 }) },
        rise: { w: () => 0, cd: [3, 4], kind: "ranged", *run(K) { for (let t = 0; t < 1; t += DT) (K.A.play("move"), (e.body.vx = -dirTo(K.A) * 80), (e.body.vy = -140), yield 0); } },
      },
      react: { close: "rise" }, closeD: 34, reactCd: [3, 4],
      *low(K) { yield* pass(K, 3); },
    });
  },
});

// ════ 경전 두루마리 ════ 원거리(비행) — 글자 사이로
//   빛 글자 다섯 부채 0.55/—/0.6 · ★봉인 글자: 내 발밑에 글자가 0.6 빛나다 묶음 · 글자 줄(한 줄로 일곱) 0.5/—/0.6 · ★말아 막기: 두루마리를 말아 1초 0.3배
//   반응: 붙으면 뒤로 · 3타 연속이면 말아 막기 · 30%: 펼쳐 둘레 글자 고리(열둘)
register("ms_scroll", {
  ...X.pxScroll, speed: 50, sight: 300, atkMul: 0.9, altCap: 110,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.rollT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      fly: !0, keep: [130, 180], alt: 50, seen: "wind", idle: { rx: 24, ry: 8, speed: 24 },
      moves: {
        fan: { w: (c) => (c.d < 300 ? 2.2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.55, sprite: "p_orb", fan: 5, spread: 0.18, speed: 180, mult: 0.55, el: "arcane", oy: 18, scale: 0.75, recT: 0.6 }) },
        seal: {
          w: (c) => (c.d < 260 ? 1.4 : 0), cd: [4.5, 6], kind: "ranged",
          *run(K) {
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.tele(0.6), K.A.play("wind");
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.5 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 40, gy - 3, 1, GOLD), yield 0);
            K.A.once("atk"), K.A.sound("magic", 0.5), e.host.fx.anim("ring", x, gy - 3, { scale: 1.2, tint: GOLD });
            yield* window(e, () => [x - 22, gy - 30, 44, 30], () => e.hit(0.4, !1, "arcane", STUN(0.8), 0));
            yield 0.6;
          },
        },
        line: { w: (c) => (c.d < 280 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_orb", n: 7, gaps: [0.07], jitter: 0, speed: 240, mult: 0.25, el: "arcane", tint: GOLD, scale: 0.5, recT: 0.6 }) },
        roll: { w: () => 0, cd: [3.5, 4.5], *run(K) { M.rollT = e.host.time.now + 1000; K.A.play("hurt"), K.A.sound("block", 0.4); for (let t = 0; t < 1; t += DT) (e.body.vx *= 0.9, e.body.vy *= 0.9, yield 0); } },
      },
      react: { close: "hopBack", spam: "roll" }, closeD: 60,
      *low(K) { K.A.tele(0.6), K.A.play("wind"); yield 0.6; K.A.once("atk"), K.A.sound("magic", 0.7); for (let k = 0; k < 12; k++) K.A.shoot({ sprite: "p_orb", speed: 150, life: 1.6, radius: 5 }, e.cx, e.cy, (k / 12) * Math.PI * 2, 0.4, { el: "arcane", opts: { scale: 0.6, tint: GOLD } }); yield 0.7; },
    });
  },
});

// ════ [정예] 구름 현자 ════ 원거리 거구(비행) — 번개 자리를 읽어라
//   ★번개 셋: 부채로 위치를 예고(0.7)하고 세 줄기 · 염주 알 여섯 부채 0.5/—/0.6 · 산수리 부르기 0.8 끊김 · ★구름 타기: 구름 위로 올라가 1.5초 비를 뿌림(느려짐)
//   부채 바람(밀어냄) 0.45/0.5 · 지팡이 내려치기 0.5/0.12/0.6
//   반응 2: 붙으면 부채 바람 · 시전엔 염주 · 자세(50%): ★구름이 짙어져 번개가 다섯, 내 자리를 따라감 · 30%: 번개 둘 + 염주 → 2초 내려앉음
register("ms_sage", {
  ...X.pxSage, speed: 60, sight: 320, atkMul: 1.6, altCap: 110,
  *brain(e, A) {
    const M = e.fz.mem;
    const bolts = function* (K) {
      const n = M.storm ? 5 : 3, p = K.A.p;
      const xs = Array.from({ length: n }, (_, k) => p.cx + (k - (n - 1) / 2) * 40);
      K.A.stop(1), K.A.tele(0.7), K.A.play("wind");
      for (let t = 0; t < 0.7; t += DT) (Math.random() < 0.5 && e.host.fx.burst("spark", xs[Math.floor(Math.random() * n)], groundY(e, p.cx) - 4, 1, 0xfff070), yield 0);
      K.A.once("atk");
      for (const x0 of xs) {
        const x = M.storm ? x0 + (K.A.p.cx - p.cx) * 0.5 : x0, gy = groundY(e, x);
        K.A.sound("explosion", 0.35), e.host.fx.burst("spark", x, gy - 6, 10, 0xfff070);
        yield* window(e, () => [x - 14, gy - 160, 28, 160], () => e.hit(0.8, !1, "lightning", STUN(0.3), 0.3), 0.1);
        yield 0.12;
      }
      yield 0.6;
    };
    const beads = (K, o = {}) => K.volley({ tele: 0.5, sprite: "p_orb", fan: 6, spread: 0.22, speed: 160, mult: 0.5, el: "arcane", tint: 0x8a6038, recT: 0.6, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [130, 180], alt: 40, seen: "call", seenSound: "magic", idle: { rx: 40, ry: 8, speed: 20 },
      moves: {
        bolts: { w: (c) => (c.d < 300 ? 2 : 0), cd: [4, 5.5], kind: "ranged", run: bolts },
        beads: { w: (c) => (c.d < 300 ? 1.8 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => beads(K) },
        call: { w: () => 0.8, cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "call", col: 0xfff070 }))) return; yield* K.summon({ id: "ms_eagle", n: 1, max: 1, anim: "call", col: 0xfff070, tele: 0 }); } },
        cloud: {
          w: (c) => (c.d < 220 ? 1 : 0), cd: [7, 9], kind: "ranged",
          *run(K) {
            for (let t = 0; t < 0.6; t += DT) (K.A.flyTo(K.A.p.cx, K.A.p.body.y - 130, e.speed * 2), yield 0);
            K.A.tele(0.5), K.A.play("wind");
            yield 0.5;
            K.A.sound("magic", 0.4);
            let z = 0;
            for (let t = 0; t < 1.5; t += DT) (e.body.vx = (K.A.p.cx - e.cx) * 1.5, (e.body.vy *= 0.8), Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 60, e.cy + 20 + Math.random() * 100, 1, 0x90c0ff), (z -= DT) <= 0 && e.playerInRect(e.cx - 34, e.cy, 68, 140) && (K.A.afflict({ type: "chill", chance: 1, dur: 1.5, power: 0.5 }), (z = 0.5)), yield 0);
            yield 0.4;
          },
        },
        fan: {
          w: (c) => (c.d < 110 ? 1.2 : 0), cd: [4, 5.5],
          *run(K) {
            K.A.face(), K.A.tele(0.45), K.A.play("wind");
            yield 0.45;
            K.A.once("atk"), K.A.sound("dash", 0.5);
            for (let t = 0; t < 0.5; t += DT) (Math.sign(K.A.p.cx - e.cx) === e.facing && Math.abs(K.A.p.cx - e.cx) < 160 && !(K.A.p.iframes > 0) && (K.A.p.body.vx += e.facing * 1000 * DT), Math.random() < 0.4 && e.host.fx.burst("dust", e.cx + e.facing * (20 + Math.random() * 120), e.cy, 1, 0xf0f0f0), yield 0);
            yield 0.5;
          },
        },
        staff: { w: (c) => (c.d < 50 && c.ay < 40 ? 1.6 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.5, fw: 34, fh: 34, mult: 1, knock: 1.4, fx: "heavy", tint: 0xfff070, recT: 0.6 }) },
      },
      react: { close: "fan", cast: "beads" }, closeD: 40, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.storm = 1; K.A.play("call"), K.A.sound("bossRoar", 0.4); e.host.fx.burst("spark", e.cx, e.cy, 16, 0xfff070); yield 0.8; } },
      *low(K) {
        yield* bolts(K);
        yield* bolts(K);
        yield* beads(K);
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = Math.min(150, e.body.vy + 15)), yield 0);
      },
    });
  },
});
