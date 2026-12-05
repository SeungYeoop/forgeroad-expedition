// 루트홀로우 몬스터 12종 행동 (그림은 px_rh.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-10, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_rh.js";
import { DT, POIS, CHILL, STUN, BLEED, hop, dirTo, groundY, used, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

// 한 번 맞히는 판정 창 (기본 0.12초)
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 발밑에서 뿌리가 솟는다 (내 자리를 따라감, 예고 바 → 솟음) — 곰 · 심장
function* rootSpikes(e, A, n = 3, o = {}) {
  for (let k = 0; k < n; k++) {
    const x = A.p.cx + (A.p.body.vx ?? 0) * 0.2 + (o.spread ? (Math.random() - 0.5) * o.spread : 0), gy = groundY(e, x), tl = o.tele ?? 0.45;
    A.tele(tl, { bar: [x, 34] });
    for (let t = 0; t < tl; t += DT) (Math.random() < 0.4 && e.host.fx.burst("chunk", x + (Math.random() - 0.5) * 16, gy - 1, 1, 0x6a4a30), yield 0);
    e.host.fx.burst("chunk", x, gy - 6, 8, 0x6a4a30), e.host.fx.anim("ring", x, gy - 4, { scale: 1.2, tint: 0xa0f0b0 });
    A.sound("punch", 0.5);
    yield* window(e, () => [x - 14, gy - 42, 28, 42], () => (e.hit(o.mult ?? 1, !0, "earth", o.st, 0.4), (A.p.body.vy = -420)));
    yield o.gap ?? 0.15;
  }
}

// ════ 뿌리 손 ════ 매복(고정) — 솟는 자리를 피하라
//   땅속에 숨음(0.3배) · ★붙잡아 끌기: 0.45/0.12 잡히면 묶이고 끌려옴 · 내려치기 0.5/0.1/0.7 · ★땅속 옮기기: 땅속으로 사라져 내 발밑에서 솟음 0.5
//   반응: 같은 공격 3번이면 땅속 옮기기 · 30%: 손가락 뿌리 셋이 연달아 솟음
register("rh_hand", {
  ...X.pxRootHand, speed: 0, sight: 160, atkMul: 0.8, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.hidden ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      keep: [0, 9999], hide: !0, seen: "rise", seenSound: "thud",
      moves: {
        grab: { w: (c) => (c.d < 48 && c.ay < 30 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.45, fw: 30, fh: 34, mult: 0.6, st: STUN(0.8), knock: 0, recT: 0.6, onHit: () => (A.p.body.vx = -e.facing * 140) }) },
        smash: { w: (c) => (c.d < 60 && c.ay < 30 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.area({ tele: 0.5, r: 36, fwd: 14, h: 26, mult: 0.9, tint: 0xa0f0b0, dust: 0x6a4a30, recT: 0.7 }) },
        move: {
          w: (c) => (c.d > 70 && c.d < 200 ? 1.4 : 0), cd: [4, 5],
          *run(K) {
            M.hidden = 1;
            K.A.play("hide"), K.A.sound("thud", 0.4);
            yield 0.4;
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.tele(0.5, { bar: [x, 30] });
            for (let t = 0; t < 0.5; t += DT) (Math.random() < 0.5 && e.host.fx.burst("chunk", x + (Math.random() - 0.5) * 20, gy - 1, 1, 0x6a4a30), yield 0);
            e.body.x = x - e.body.w / 2, e.body.y = gy - e.body.h;
            M.hidden = 0;
            K.A.once("rise"), K.A.sound("punch", 0.6);
            yield* window(e, () => [x - 16, gy - 40, 32, 40], () => (e.hit(0.8, !0, "earth", STUN(0.5), 0.4), (K.A.p.body.vy = -360)));
            K.A.play("rec");
            yield 0.7;
          },
        },
      },
      react: { spam: "move" }, reactCd: [3, 4],
      *low(K) { yield* rootSpikes(e, K.A, 3, { tele: 0.45, mult: 0.8 }); yield 0.6; },
    });
  },
});

// ════ 노움 도둑 ════ 사냥꾼 — 재료를 지켜라
//   ★재료 훔치기: 맞으면 재료를 훔쳐 줄행랑(쓰러뜨리면 돌려받음) 0.3/0.12 · 단검 찌르기 0.32/0.12/0.4 · 연막 구슬(눈부심 + 자리 옮김) 0.4
//   ★발 걸기: 낮게 미끄러져 넘어뜨림 0.4/0.5/0.5 · 반응: 붙으면 물러나기 · 30%: 훔친 게 있으면 땅굴로 숨어 회복
register("rh_gnome", {
  ...X.pxGnome, speed: 110, sight: 230, atkMul: 0.5,
  die(e) {
    const M = e.fz?.mem, fr = e.host.fr;
    if (!M?.stolen || !fr) return;
    fr.mats = fr.mats ?? {};
    fr.mats[M.stolen.id] = (fr.mats[M.stolen.id] ?? 0) + M.stolen.n;
    e.host.fx.text?.(e.cx, e.cy - 20, `재료 ${M.stolen.n}개를 되찾았다`, "#ffd060");
    e.host.fx.burst("glow", e.cx, e.cy, 12, 0xffd060);
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const steal = () => {
      const fr = e.host.fr;
      if (M.stolen || !fr?.mats) return;
      const have = Object.entries(fr.mats).filter(([, n]) => n > 0);
      if (!have.length) return;
      const [id, n] = have[Math.floor(Math.random() * have.length)], take = Math.min(n, 1 + (Math.random() < 0.4 ? 1 : 0));
      fr.mats[id] -= take;
      M.stolen = { id, n: take };
      e.host.fx.text?.(e.cx, e.cy - 20, "재료를 훔쳤다!", "#ff9070");
      A.sound("coin", 0.6), used(e, "stole");
    };
    yield* duel(e, A, {
      get keep() { return M.stolen ? [180, 240] : [0, 24]; }, seen: "wind", idle: { speed: 24, range: 60 },
      moves: {
        steal: { w: (c) => (!M.stolen && c.d < 34 && c.ay < 18 ? 2.4 : 0), cd: [2, 3], run: (K) => K.strike({ tele: 0.3, fw: 16, fh: 14, dash: 140, mult: 0.3, knock: 0.1, onHit: steal, recT: 0.4 }) },
        stab: { w: (c) => (c.d < 30 && c.ay < 18 ? 1.8 : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.32, fw: 18, fh: 14, dash: 100, mult: 0.7, st: BLEED(0.06, 2), fx: "slash", tint: 0xe0e0e0, recT: 0.4 }) },
        smoke: {
          w: (c) => (c.d < 100 ? 1 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            K.A.tele(0.4), K.A.play("wind");
            yield 0.4;
            for (let k = 0; k < 14; k++) e.host.fx.burst("dust", e.cx + (Math.random() - 0.5) * 70, e.body.y - Math.random() * 40, 1, 0xb0b0b0);
            K.A.sound("splat", 0.4);
            yield* window(e, () => [e.cx - 40, e.body.y - 40, 80, 40], () => K.A.blind(1));
            const s = Math.random() < 0.5 ? -1 : 1;
            for (let t = 0; t < 0.5; t += DT) (K.A.play("flee"), K.A.walk(s, e.speed * 1.5), yield 0);
          },
        },
        trip: { w: (c) => (c.d > 30 && c.d < 130 && c.ay < 18 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.4, v: 300, dur: 0.5, fw: 22, fh: 10, mult: 0.5, st: STUN(0.5), knock: 0.4, stun: !1, run: "flee", recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 14,
      *low(K) {
        if (!M.stolen) return void (yield 0.1);
        K.A.play("flee"), K.A.sound("thud", 0.4);
        e.host.fx.burst("chunk", e.cx, e.body.y - 4, 8, 0x6a4a30);
        e.sprite?.setVisible(!1);
        yield 1.5;
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.25);
        e.sprite?.setVisible(!0);
        e.host.fx.burst("chunk", e.cx, e.body.y - 4, 8, 0x6a4a30);
      },
    });
  },
});

// ════ 뿌리 벌레 떼 ════ 무리 — 땅속에서 나온다
//   갉기 셋 0.3/0.1×3/0.5 · ★파고들기: 땅속에 들어갔다 내 발밑에서 튀어나옴 0.45 · 실 뱉기 0.4/—/0.5 (느려짐)
//   ★한데 뭉치기: 근처 벌레가 셋 이상이면 공처럼 뭉쳐 굴러옴 · 30%: 땅속으로 달아나 다른 자리
register("rh_grub", {
  ...X.pxGrubs, speed: 70, sight: 200, atkMul: 0.5,
  damage(e, dmg) {
    return e.fz?.mem.under ? dmg * 0.2 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const burrow = function* (K, toPlayer = !0) {
      M.under = 1, K.A.play("wind"), e.sprite && (e.sprite.alpha = 0.3);
      const tx = toPlayer ? K.A.p.cx : e.cx + (Math.random() < 0.5 ? -1 : 1) * 120;
      for (let t = 0; t < 1 && Math.abs(tx - e.cx) > 8; t += DT) (K.A.walk(Math.sign(tx - e.cx), e.speed * 2), Math.random() < 0.3 && e.host.fx.burst("chunk", e.cx, e.body.y - 2, 1, 0x6a4a30), yield 0);
      K.A.stop(1), K.A.tele(0.45, { bar: [e.cx, 20] });
      yield 0.45;
      M.under = 0, e.sprite && (e.sprite.alpha = 1);
      K.A.once("atk"), K.A.sound("punch", 0.4), hop(e, 0, 0, 220);
      toPlayer && (yield* window(e, () => [e.cx - 14, e.body.y - 26, 28, 26], () => e.hit(0.6, !0, "earth", void 0, 0.5)));
      yield* land(e, K.A);
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [0, 22], seen: "wind", idle: { speed: 16, range: 50 },
      moves: {
        gnaw: {
          w: (c) => (c.d < 30 && c.ay < 14 ? 2 : 0), cd: [1.8, 2.4],
          *run(K) {
            K.A.face(), K.A.tele(0.3);
            yield K.A.once("wind");
            K.A.play("atk");
            for (let k = 0; k < 3; k++) (yield* window(e, () => [e.facing > 0 ? e.cx : e.cx - 20, e.body.y - 10, 20, 10], () => e.hit(0.3, !0, "phys", void 0, 0.1), 0.06), K.A.sound("punch", 0.2), yield 0.07);
            K.A.play("rec");
            yield 0.5;
          },
        },
        burrow: { w: (c) => (c.d > 50 && c.d < 200 ? 1.4 : 0), cd: [4, 5], run: (K) => burrow(K) },
        silk: { w: (c) => (c.d > 40 && c.d < 160 ? 1.2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "sl_glob", speed: 180, mult: 0.25, st: CHILL(0.4, 1.2), tint: 0xf0f0e0, scale: 0.5, oy: 6, recT: 0.5 }) },
        ball: {
          w: (c) => (allies(e, 80).filter((q) => q.def.id === "rh_grub").length >= 2 && c.d < 200 ? 2 : 0), cd: [6, 8],
          run: (K) => K.rush({ tele: 0.5, v: 220, dur: 1, mult: 0.9, knock: 1.4, fw: 22, fh: 18, stun: !1, recT: 0.6 }),
        },
      },
      *low(K) { yield* burrow(K, !1); },
    });
  },
});

// ════ [정예] 뿌리 갑옷 곰 ════ 버티기 거구 — 일어서는 순간을 읽어라
//   앞발 연타 둘 0.4/0.12/—/0.12/0.8 (출혈) · ★일어서 내려찍기: 넓은 충격 0.6/0.12/1.0 · ★포효: 둘레에서 뿌리 셋 솟음 · 돌진 0.55/0.9/1.0
//   물어 흔들기: 물면 들어 흔들어 던짐 0.45/0.12 · 뿌리 갑옷 세우기(0.4배 1.5초) · 나무 뽑아 던지기 0.6/—/0.8
//   반응 2: 등 뒤엔 몸 돌려 휘두르기 · 3타 연속이면 갑옷 · 자세(50%): ★갑옷이 벗겨져 빨라지고 연타가 셋 · 30%: 포효 + 일어서 내려찍기 둘 → 2초 숨참
register("rh_bear", {
  ...X.pxRootBear, speed: 70, sight: 290, atkMul: 1.8, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.barkT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const stand = function* (K, tl = 0.6) {
      K.A.face(), K.A.stop(1);
      K.A.tele(tl, { bar: [e.cx + e.facing * 34, 140] });
      K.A.once("stand");
      yield tl;
      K.A.once("slam");
      yield 0.05;
      const x = e.cx + e.facing * 34, y = e.body.y;
      e.host.fx.anim("ring", x, y - 4, { scale: 3.2, tint: 0xb0e090 }), e.host.fx.burst("chunk", x, y - 4, 12, 0x6a4a30);
      K.A.shake(3.5), K.A.sound("thud", 0.9);
      yield* window(e, () => [x - 70, y - 34, 140, 34], () => e.hit(1.6, !0, "earth", STUN(0.4), 1.6));
      K.A.play("rec");
      yield 1;
    };
    const paws = function* (K) {
      const n = M.bare ? 3 : 2;
      for (let k = 0; k < n; k++) yield* K.strike({ tele: k ? 0.32 : 0.4, dash: 140, fw: 34, fh: 30, mult: 1.2, st: BLEED(0.12, 3), knock: k === n - 1 ? 1.4 : 0.6, fx: "slash", tint: 0xe8d8b0, recT: k === n - 1 ? 0.8 : 0.05 });
    };
    const roar = function* (K) {
      K.A.face(), K.A.stop(1);
      yield K.A.once("roar");
      K.A.sound("bossRoar", 0.5), K.A.shake(2);
      yield* rootSpikes(e, K.A, 3, { tele: 0.4, spread: 60, mult: 1 });
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [0, 44], seen: "roar", seenSound: "bossRoar", idle: { speed: 18, range: 50 },
      moves: {
        paws: { w: (c) => (c.d < 50 && c.ay < 34 ? 2.4 : 0), cd: [2, 2.8], run: paws },
        stand: { w: (c) => (c.d < 80 && c.ay < 40 ? 1.8 : 0), cd: [3.5, 5], run: (K) => stand(K) },
        roar: { w: (c) => (c.d < 240 ? 1.4 : 0), cd: [6, 8], run: roar },
        charge: { w: (c) => (c.d > 80 && c.d < 240 && c.ay < 30 ? 1.4 : 0), cd: [4, 5.5], run: (K) => K.rush({ tele: 0.55, v: 300, dur: 0.9, mult: 1.4, knock: 2, fw: 30, fh: 30, recT: 1 }) },
        maul: {
          w: (c) => (c.d < 44 && c.ay < 30 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            let got = !1;
            yield* K.strike({ tele: 0.45, fw: 30, fh: 30, dash: 120, mult: 0.6, knock: 0, onHit: () => (got = !(K.A.p.iframes > 0)), recT: 0.05 });
            if (!got) return void (yield 0.7);
            used(e, "maulHit");
            const p = K.A.p;
            for (let t = 0; t < 0.6 && !p.dead; t += DT) (p.body.x = e.cx + e.facing * 22 - p.body.w / 2 + Math.sin(t * 40) * 4, (p.body.y = e.body.y - 50), (p.body.vx = p.body.vy = 0), yield 0);
            p.body.vx = e.facing * 360, p.body.vy = -260;
            e.hit(0.9, !1, "phys", BLEED(0.1, 2), 1.2);
            yield 0.8;
          },
        },
        tree: {
          w: (c) => (c.d > 90 && c.d < 260 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged",
          run: (K) => K.toss({ tele: 0.6, wind: "stand", atk: "slam", sprite: "p_bigrock", g: 480, mult: 1.2, scale: 1.4, tint: 0x6a4a30, foes: !1, recT: 0.8 }),
        },
        bark: { w: () => 0, cd: [5, 6], *run(K) { M.barkT = e.host.time.now + 1500; K.A.play("roar"), K.A.stop(1), K.A.sound("block", 0.7); e.host.fx.burst("chunk", e.cx, e.cy, 8, 0x6a4a30); yield 1.5; } },
        turn: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 30, mult: 1, knock: 1.6, fx: "slash", tint: 0xe8d8b0, recT: 0.6 }) },
      },
      react: { behind: "turn", spam: "bark" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.bare = 1; e.speed *= 1.25; K.A.play("roar"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.cy, 14, 0x6a4a30); yield 0.9; } },
      *low(K) {
        yield* roar(K);
        yield* stand(K, 0.5);
        yield* stand(K, 0.45);
        K.A.play("rec");
        yield 2;
      },
    });
  },
});

// ════ 발광 버섯 꼬마 ════ 원거리 — 거리 좁히기
//   빛 포자 던지기 0.4/—/0.5 (떨어진 자리 독) · ★포자 방귀: 붙으면 뒤로 독 구름 뿜으며 도망 0.36 · ★반짝 깜빡: 머리 빛을 번쩍 0.5 (눈부심)
//   박치기 0.32/0.12/0.4 · 30%: 땅에 주저앉아 포자 셋 빙 둘러 뿌림
register("rh_shroom", {
  ...X.pxShroomKid, speed: 70, sight: 220, atkMul: 0.5,
  *brain(e, A) {
    const spore = (K, o = {}) => K.toss({
      tele: 0.4, sprite: "sl_glob", g: 380, ox: 4, oy: 22, mult: 0.35, el: "poison", st: POIS(0.08, 2), sound: "blub", scale: 0.8, foes: !1, recT: 0.5,
      onLand: (x) => { const gy = groundY(e, x); e.host.fx.burst("glow", x, gy - 4, 8, 0x7af0d0); !e.dead && A.zone(x, gy, 40, 3, 0.06, { el: "poison", st: POIS(0.08, 2), kind: "slime" }); },
      ...o,
    });
    yield* duel(e, A, {
      keep: [80, 150], seen: "wind", idle: { speed: 18, range: 50 },
      moves: {
        spore: { w: (c) => (c.d < 200 ? 2.2 : 0), cd: [2.6, 3.6], kind: "ranged", run: (K) => spore(K) },
        flash: { w: (c) => (c.d < 100 ? 1.2 : 0), cd: [5, 6.5], *run(K) { K.A.tele(0.5), K.A.play("wind"); yield 0.5; K.A.once("atk"), e.host.fx.burst("glow", e.cx, e.cy - 14, 14, 0x7af0d0), K.A.sound("magic", 0.3); yield* window(e, () => [e.cx - 90, e.cy - 60, 180, 100], () => K.A.blind(1)); yield 0.5; } },
        butt: { w: (c) => (c.d < 30 && c.ay < 16 ? 1.6 : 0), cd: [1.6, 2.4], run: (K) => K.strike({ tele: 0.32, fw: 16, fh: 14, dash: 100, mult: 0.6, recT: 0.4 }) },
        puff: {
          w: () => 0, cd: [3, 4],
          *run(K) {
            K.A.tele(0.36), K.A.play("wind");
            yield 0.36;
            K.A.sound("splat", 0.4), e.host.fx.burst("glow", e.cx, e.body.y - 6, 10, 0x7af0d0);
            K.A.zone(e.cx, e.body.y, 34, 2, 0.08, { el: "poison", st: POIS(0.08, 2), kind: "slime" });
            for (let t = 0; t < 0.5; t += DT) (K.A.play("move"), K.A.walk(-dirTo(K.A), e.speed * 1.3), yield 0);
          },
        },
      },
      react: { close: "puff" }, closeD: 36,
      *low(K) {
        K.A.stop(1), K.A.tele(0.5), K.A.play("wind");
        yield 0.5;
        for (let k = 0; k < 3; k++) (K.A.shoot({ sprite: "sl_glob", speed: 160, gravity: 380, life: 1.6, radius: 5 }, e.cx, e.body.y - 20, -Math.PI / 2 + (k - 1) * 0.7, 0.3, { el: "poison", st: POIS(0.08, 2), opts: { scale: 0.8, tint: 0x7af0d0 } }), yield 0.1);
        yield 0.8;
      },
    });
  },
});

// ════ 포자 풍선 ════ 비행(자폭) — 터지기 전에 쳐라 / 물러나라
//   ★부풀어 터지기: 다가와 0.6 부풀었다 터져 독 구름(자기도 사라짐) · 포자 떨구기 0.4/—/0.5 · 몸 부딪기 0.36/0.5/0.4 (밀어냄)
//   ★바람 타기: 맞으면 튕겨 멀어졌다 다시 둥실 · 30%: 곧장 터지기(짧은 예고 0.45)
register("rh_balloon", {
  ...X.pxBalloon, speed: 45, sight: 220, atkMul: 0.9, altCap: 100,
  *brain(e, A) {
    const pop = function* (K, tl = 0.6) {
      K.A.stop(1), (e.body.vx = e.body.vy = 0);
      K.A.tele(tl);
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), (e.body.vx = e.body.vy = 0), yield 0);
      K.A.once("atk"), K.A.sound("splat", 0.8);
      e.host.fx.anim("ring", e.cx, e.cy, { scale: 2.6, tint: 0xd8b8f0 }), e.host.fx.burst("glow", e.cx, e.cy, 16, 0xc8a0e8);
      yield* window(e, () => [e.cx - 56, e.cy - 56, 112, 112], () => e.hit(1.1, !1, "poison", POIS(0.15, 3), 0.6));
      K.A.zone(e.cx, groundY(e, e.cx), 70, 4, 0.1, { el: "poison", st: POIS(0.12, 2.5), kind: "slime" });
      used(e, "popped");
      e.hp = 0, e.die?.();
      yield 99;
    };
    yield* duel(e, A, {
      fly: !0, keep: [0, 30], alt: 14, seen: "wind", idle: { rx: 30, ry: 10, speed: 16 },
      moves: {
        pop: { w: (c) => (Math.hypot(A.dx, A.dy) < 44 ? 4 : 0), cd: [1, 1], run: (K) => pop(K) },
        drop: { w: (c) => (c.d < 160 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.4, sprite: "p_spore", g: 400, mult: 0.3, st: POIS(0.08, 2), tint: 0xc8a0e8, foes: !1, recT: 0.5 }) },
        bump: { w: (c) => (c.d < 120 ? 1.2 : 0), cd: [2.6, 3.4], run: (K) => K.strafe({ tele: 0.36, v: 220, mult: 0.4 }) },
        drift: {
          w: () => 0, cd: [2.5, 3.5], kind: "ranged",
          *run(K) { const s = -dirTo(K.A); for (let t = 0; t < 0.6; t += DT) (K.A.play("move"), (e.body.vx = s * 140), (e.body.vy = -40), yield 0); },
        },
      },
      react: { spam: "drift" }, reactCd: [2.5, 3.5],
      *low(K) {
        for (let t = 0; t < 1 && Math.hypot(K.A.dx, K.A.dy) > 40; t += DT) (K.A.play("move"), K.A.flyTo(K.A.p.cx, K.A.p.body.y - 14, e.speed * 2), yield 0);
        yield* pop(K, 0.45);
      },
    });
  },
});

// ════ 균사 사슴 ════ 돌격 — 뿔 돌진을 읽어라
//   뿔 돌진 0.6/1.1/1.2 (벽에 박히면 어지러움) · ★몸 털기: 둘레 포자 구름 0.4/3초 · 뒷발 차기 0.34/0.12/0.5 · ★뿔 걸어 던지기: 뿔로 떠올려 뒤로 넘김 0.45/0.12/0.6
//   반응: 등 뒤엔 뒷발 · 30%: 돌진 왕복 둘
register("rh_deer", {
  ...X.pxMycoDeer, speed: 90, sight: 260, atkMul: 1.2,
  *brain(e, A) {
    const charge = (K, o = {}) => K.rush({ tele: 0.6, v: 280, dur: 1.1, mult: 1.2, knock: 1.8, fw: 26, fh: 22, stunT: 1.2, recT: 0.8, ...o });
    yield* duel(e, A, {
      keep: [60, 110], seen: "shake", seenSound: "warn", idle: { speed: 22, range: 60 },
      moves: {
        charge: { w: (c) => (c.d < 230 && c.ay < 30 ? 2.4 : 0), cd: [2.8, 3.6], run: (K) => charge(K) },
        shake: {
          w: (c) => (c.d < 70 ? 1.6 : 0), cd: [4, 5.5],
          *run(K) {
            K.A.stop(1), K.A.tele(0.4);
            yield K.A.once("shake");
            e.host.fx.burst("glow", e.cx, e.cy, 14, 0x9affe0);
            K.A.zone(e.cx, e.body.y, 90, 3, 0.08, { el: "poison", st: POIS(0.1, 2), kind: "slime" });
            yield 0.4;
          },
        },
        kick: { w: () => 0, cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.34, fw: 28, fh: 18, back: -24, mult: 0.9, knock: 1.8, recT: 0.5 }) },
        toss: { w: (c) => (c.d < 40 && c.ay < 24 ? 1.8 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.45, fw: 28, fh: 24, dash: 80, mult: 0.9, knock: 0, recT: 0.6, onHit: () => ((A.p.body.vx = -e.facing * 260), (A.p.body.vy = -380)) }) },
      },
      react: { behind: "kick" },
      *low(K) {
        yield* charge(K, { stun: !1, recT: 0.1 });
        e.facing = dirTo(K.A);
        yield* charge(K, { tele: 0.45 });
      },
    });
  },
});

// ════ [정예] 버섯 왕 ════ 지원 거구 — 꼬마부터 / 비를 피하라
//   버섯 꼬마 부르기 0.8 끊김 · ★포자 비: 내 둘레에 넷이 차례로 떨어져 독 웅덩이 0.5씩 · 거대한 갓 내려찍기 0.7/0.1/1.0 · 지팡이 휘두르기 0.5/0.12/0.7
//   ★갓 그늘: 갓을 펴 둘레 꼬마들을 고치고 자기는 0.5배 1.5초 · 포자 덩이 셋 0.5/—/0.6
//   반응 2: 등 뒤엔 휘두르기 · 3타 연속이면 갓 그늘 · 자세(50%): ★갓이 갈라져 포자 비가 여섯, 웅덩이가 더 오래 · 30%: 포자 비 + 내려찍기 → 2초 숨참
register("rh_king", {
  ...X.pxMushKing, speed: 34, sight: 300, atkMul: 1.6, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.shadeT ?? 0) ? dmg * 0.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const rain = function* (K) {
      K.A.stop(1), K.A.play("rain"), K.A.sound("magic", 0.6);
      const n = M.split ? 6 : 4;
      for (let k = 0; k < n; k++) {
        const x = K.A.p.cx + (Math.random() - 0.5) * 120, gy = groundY(e, x);
        K.A.tele(0.5, { bar: [x, 50] });
        for (let t = 0; t < 0.5; t += DT) (Math.random() < 0.4 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 30, gy - 60 - Math.random() * 40, 1, 0x9affe0), yield 0);
        e.host.fx.burst("glow", x, gy - 30, 8, 0x9affe0);
        K.A.zone(x, gy, 44, M.split ? 3 : 2, 0.05, { el: "poison", st: POIS(0.12, 2.5), kind: "slime" });
        yield* window(e, () => [x - 25, gy - 40, 50, 40], () => e.hit(0.6, !1, "poison", POIS(0.12, 2.5), 0.2));
        yield 0.05;
      }
      K.A.play("rec");
      yield 0.6;
    };
    const cap = (K, o = {}) => K.area({ tele: 0.7, r: 66, fwd: 30, h: 34, mult: 1.6, shake: 3, tint: 0x9affe0, dust: 0x48c8b0, recT: 1, ...o });
    yield* duel(e, A, {
      keep: [40, 70], seen: "call", seenSound: "bossRoar", idle: { speed: 10, range: 30 },
      moves: {
        call: { w: () => 1.2, cd: [9, 12], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "call", col: 0x9affe0 }))) return; yield* K.summon({ id: "rh_shroom", n: 2, max: 3, anim: "call", col: 0x9affe0, dx: 34, tele: 0 }); } },
        rain: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [6, 8], kind: "ranged", run: rain },
        cap: { w: (c) => (c.d < 80 && c.ay < 44 ? 2.2 : 0), cd: [2.6, 3.6], run: (K) => cap(K) },
        staff: { w: (c) => (c.d < 70 && c.ay < 40 ? 1.8 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.5, fw: 50, fh: 30, mult: 1.1, knock: 1.6, fx: "heavy", tint: 0x9affe0, recT: 0.7 }) },
        globs: { w: (c) => (c.d > 80 && c.d < 260 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, sprite: "sl_glob", g: 400, n: 3, gap: 0.1, spread: 80, mult: 0.5, el: "poison", st: POIS(0.1, 2), tint: 0x9affe0, foes: !1, recT: 0.6 }) },
        shade: {
          w: () => 0, cd: [5, 6],
          *run(K) {
            M.shadeT = e.host.time.now + 1500;
            K.A.play("call"), K.A.stop(1), K.A.sound("buff", 0.5);
            e.host.fx.anim("ring", e.cx, e.cy, { scale: 2.6, tint: 0x9affe0 });
            for (const q of allies(e, 160)) (q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.2)), e.host.fx.burst("glow", q.cx, q.cy, 6, 0x9affe0);
            yield 1.5;
          },
        },
        swing: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.42, fw: 44, fh: 30, mult: 1, knock: 1.6, recT: 0.6 }) },
      },
      react: { behind: "swing", spam: "shade" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.split = 1; K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("glow", e.cx, e.cy - 30, 16, 0x9affe0); yield 0.9; } },
      *low(K) {
        yield* rain(K);
        yield* cap(K, { recT: 2 });
      },
    });
  },
});

// ════ 흙덩이 정령 ════ 버티기 — 합쳐지기 전에
//   흙 주먹 0.5/0.12/0.6 · ★합쳐지기: 다른 흙덩이와 만나면 흡수해 커짐(체력·힘) · 흙덩이 던지기 0.45/—/0.6 · ★진흙 늪: 발밑에 끈적 늪 0.5
//   몸통 박치기 0.5/0.6/0.8 · 반응: 3타 연속이면 몸을 흐트러뜨려(0.3배) 0.8초 · 30%: 몸이 갈라져 작은 흙덩이 하나를 떨굼(한 번)
register("rh_clod", {
  ...X.pxClod, speed: 40, sight: 200, atkMul: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.looseT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const mate = () => !M.merged && e.host.enemies.find((q) => q !== e && !q.dead && q.def.id === "rh_clod" && !q.fz?.mem.merged && Math.hypot(q.cx - e.cx, q.cy - e.cy) < 50);
    yield* duel(e, A, {
      keep: [0, 34], seen: "wind", idle: { speed: 12, range: 40 },
      moves: {
        merge: {
          w: () => (mate() ? 5 : 0), cd: [2, 2],
          *run(K) {
            const q = mate();
            if (!q) return;
            M.merged = 1, q.fz && (q.fz.mem.merged = 1);
            K.A.stop(1), e.host.fx.burst("chunk", q.cx, q.cy, 10, 0x6a5038);
            q.remove?.(), (q.dead = !0);
            yield K.A.once("grow");
            e.maxHp = Math.round(e.maxHp * 1.6), (e.hp = e.maxHp), (e.atk *= 1.4);
            e.host.fx.burst("glow", e.cx, e.cy, 12, 0xc8ff90), K.A.sound("thud", 0.6);
          },
        },
        punch: { w: (c) => (c.d < 44 && c.ay < 30 ? 2.4 : 0), cd: [1.6, 2.2], run: (K) => K.strike({ tele: 0.5, dash: 80, fw: 26, fh: 24, mult: 1.1, knock: 1, fx: "heavy", tint: 0xc8b090, sound: "punch", recT: 0.6 }) },
        clod: { w: (c) => (c.d > 60 && c.d < 220 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "p_rock", g: 520, mult: 0.7, scale: 1.1, tint: 0x6a5038, foes: !1, recT: 0.6 }) },
        mud: {
          w: (c) => (c.d < 120 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.tele(0.5, { bar: [x, 40] }), K.A.play("wind");
            for (let t = 0; t < 0.5; t += DT) (Math.random() < 0.4 && e.host.fx.burst("chunk", x + (Math.random() - 0.5) * 40, gy - 1, 1, 0x6a5038), yield 0);
            K.A.once("atk"), K.A.sound("splat", 0.5);
            K.A.zone(x, gy, 44, 3, 0.03, { el: "earth", st: CHILL(0.6, 1), kind: "sand" });
            yield 0.6;
          },
        },
        ram: { w: (c) => (c.d > 40 && c.d < 160 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.5, v: 200, dur: 0.6, mult: 0.9, knock: 1.6, fw: 22, fh: 24, recT: 0.8 }) },
        loose: { w: () => 0, cd: [3.5, 4.5], *run(K) { M.looseT = e.host.time.now + 800; K.A.play("hurt"), K.A.stop(1); e.host.fx.burst("chunk", e.cx, e.cy, 8, 0x6a5038); yield 0.8; } },
      },
      react: { spam: "loose" }, reactCd: [3, 4],
      *low(K) {
        if (e.opts?.summoned) return void (yield 0.1);
        M.merged = 1;
        K.A.play("hurt"), K.A.sound("thud", 0.6);
        yield* K.summon({ id: "rh_clod", n: 1, max: 1, anim: "grow", col: 0xc8b090, tele: 0.4 });
      },
    });
  },
});

// ════ 썩은 뿌리 망령 ════ 매복(떠다님) — 등 뒤를 봐라
//   ★등 뒤로: 뿌리 사이로 사라져(맞지 않음) 내 등 뒤에 나타나 할큄 0.4/0.12/0.6 (출혈) · 할퀴기 둘 0.38/0.12/0.12/0.6 · 썩은 숨 0.5/0.8/0.6 (독)
//   ★뿌리 사슬: 앞으로 뿌리 사슬을 뻗어 당김 0.5/0.12 · 반응: 같은 공격 3번이면 사라짐 · 30%: 사라졌다 양옆에서 번갈아 둘
register("rh_wraith", {
  ...X.pxWraith, speed: 60, sight: 260, atkMul: 1.1, altCap: 60,
  damage(e, dmg) {
    return e.fz?.mem.gone ? 0 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    M.gone = 0, e.sprite?.setVisible(!0);
    const claw = (K, o = {}) => K.strike({ tele: 0.4, fw: 24, fh: 26, mult: 1.1, st: BLEED(0.12, 3), knock: 0.8, fx: "slash", tint: 0xd890ff, recT: 0.6, ...o });
    const blink = function* (K, side, o = {}) {
      M.gone = 1;
      yield K.A.once("fade");
      e.sprite?.setVisible(!1);
      yield o.gone ?? 0.6;
      const p = K.A.p, s = side ?? (-(p.facing ?? 1) || 1);
      e.body.x = p.cx + s * 34 - e.body.w / 2, e.body.y = p.body.y - 6 - e.body.h, e.body.vx = e.body.vy = 0;
      e.facing = -s;
      e.sprite?.setVisible(!0);
      yield K.A.once("appear") * 0.6;
      M.gone = 0;
      yield* claw(K, o);
    };
    yield* duel(e, A, {
      fly: !0, keep: [60, 90], alt: 6, seen: "appear", idle: { rx: 26, ry: 4, speed: 16 },
      moves: {
        blink: { w: () => 1, cd: [4.5, 5.5], run: (K) => blink(K) },
        claws: { w: (c) => (c.d < 40 && c.ay < 30 ? 2 : 0), cd: [2, 2.8], *run(K) { yield* claw(K, { tele: 0.38, recT: 0.05 }); yield* claw(K, { tele: 0.32 }); } },
        breath: {
          w: (c) => (c.d < 100 ? 1.2 : 0), cd: [4.5, 6],
          *run(K) {
            K.A.face(), K.A.tele(0.5);
            yield K.A.once("wind");
            K.A.play("atk"), K.A.sound("splat", 0.5);
            let z = 0;
            for (let t = 0; t < 0.8; t += DT) (Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + e.facing * (20 + Math.random() * 70), e.cy + (Math.random() - 0.5) * 20, 1, 0x8a6a9a), (z -= DT) <= 0 && e.playerInRect(e.facing > 0 ? e.cx + 10 : e.cx - 90, e.cy - 24, 80, 40) && (e.hit(0.35, !1, "poison", POIS(0.1, 2), 0.2), (z = 0.4)), yield 0);
            K.A.play("rec");
            yield 0.6;
          },
        },
        chain: { w: (c) => (c.d > 50 && c.d < 140 && c.ay < 30 ? 1.2 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.5, fw: 130, fh: 16, mult: 0.5, knock: 0, recT: 0.6, onHit: () => (A.p.body.vx = -e.facing * 400) }) },
      },
      react: { spam: "blink" }, reactCd: [5, 6],
      *low(K) {
        yield* blink(K, -1, { gone: 0.5, recT: 0.15 });
        yield* blink(K, 1, { gone: 0.4, tele: 0.36 });
      },
    });
  },
});

// ════ 돌껍질 달팽이 ════ 원거리(느림) — 껍질 틈을 노려라
//   산성 침 0.45/—/0.6 (독) · ★점액 자국: 기어간 자리 미끄러운 점액 · ★껍질 숨기: 맞으면 1.4초 숨음(0.3배) · 촉수 휘두르기 0.4/0.12/0.6
//   산성 웅덩이 뱉기 0.5 (넓게) · 반응: 3타 연속이면 껍질 · 30%: 껍질 속에서 굴러 돌진
register("rh_snail", {
  ...X.pxSnail, speed: 24, sight: 220, atkMul: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.hideT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const trail = () => (M.tr = (M.tr ?? 0) + 1) % 40 === 0 && Math.abs(e.body.vx) > 4 && A.zone(e.cx - e.facing * 10, e.body.y, 28, 3, 0.01, { el: "poison", st: CHILL(0.45, 1), kind: "slime" });
    yield* duel(e, A, {
      get keep() { trail(); return [60, 140]; }, seen: "wind", idle: { speed: 8, range: 40 },
      moves: {
        spit: { w: (c) => (c.d < 200 ? 2.2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.toss({ tele: 0.45, sprite: "sl_glob", g: 420, ox: 14, oy: 10, mult: 0.7, el: "poison", st: POIS(0.15, 3), sound: "blub", foes: !1, recT: 0.6 }) },
        pool: { w: (c) => (c.d > 50 && c.d < 180 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => K.toss({ tele: 0.5, sprite: "sl_glob", g: 420, mult: 0.3, el: "poison", scale: 1.5, foes: !1, recT: 0.6, onLand: (x) => K.A.zone(x, groundY(e, x), 60, 3.5, 0.1, { el: "poison", st: POIS(0.12, 2), kind: "slime" }) }) },
        feel: { w: (c) => (c.d < 40 && c.ay < 24 ? 1.8 : 0), cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.4, fw: 26, fh: 18, mult: 0.8, knock: 1, recT: 0.6 }) },
        shell: { w: () => 0, cd: [3, 4], *run(K) { M.hideT = e.host.time.now + 1400; K.A.play("hide"), K.A.stop(1), K.A.sound("block", 0.5); yield 1.4; } },
      },
      react: { spam: "shell" }, reactCd: [3, 4],
      *low(K) {
        M.hideT = e.host.time.now + 1600;
        yield* K.rush({ tele: 0.5, wind: "hide", run: "hide", v: 220, dur: 1, mult: 1, knock: 1.4, fw: 22, fh: 18, recT: 0.6 });
      },
    });
  },
});

// ════ [정예] 고대 뿌리 심장 ════ 고정 거구 — 맥박 사이에 쳐라
//   ★발밑 뿌리 넷: 내 자리를 따라 솟음 0.4씩 · ★맥박: 둘레를 크게 밀어냄 0.7/0.1×2/0.8 · 뿌리 손 부르기 0.8 끊김 · 가시 덩굴 채찍(앞뒤) 0.5/0.12/0.6
//   씨앗 탄 다섯 0.5/—/0.6 · 피 뿌리 흡수: 둘레 뿌리 손에게서 체력을 빨아들임 1.0 끊김
//   반응 2: 붙으면 맥박 · 시전엔 씨앗 · 자세(50%): ★껍질이 갈라져 맥박이 셋, 뿌리가 둘씩 · 30%: 뿌리 넷 + 맥박 → 2초 멈춤(심장 드러남 1.4배)
register("rh_heart", {
  ...X.pxRootHeart, speed: 0, sight: 320, atkMul: 1.7, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.openT ?? 0) ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const pulse = function* (K, tl = 0.7) {
      K.A.stop(1), K.A.tele(tl);
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), yield 0);
      K.A.play("pulse");
      for (let k = 0; k < (M.split ? 3 : 2); k++) {
        K.A.sound("thud", 0.8), K.A.shake(2.5);
        e.host.fx.anim("ring", e.cx, e.cy, { scale: 4.2, tint: 0x8af0a0 });
        yield* window(e, () => [e.cx - 130, e.cy - 100, 260, 200], () => (e.hit(0.8, !1, "earth", void 0, 0), (K.A.p.body.vx = Math.sign(K.A.dx || 1) * 520), (K.A.p.body.vy = -260)));
        // 다음 맥박까지 구르기가 다시 찰 만큼 쉼 (0.8초)
        k < (M.split ? 2 : 1) && (K.A.tele(0.8), yield 0.8);
      }
      K.A.play("rec");
      yield 0.8;
    };
    const spikes = function* (K, n = 4) {
      yield K.A.once("atk") * 0.5;
      for (let k = 0; k < n; k++) {
        yield* rootSpikes(e, K.A, 1, { tele: 0.4, gap: 0.02, mult: 1.2 });
        M.split && (yield* rootSpikes(e, K.A, 1, { tele: 0.3, gap: 0.02, spread: 90, mult: 0.9 }));
      }
      yield 0.6;
    };
    yield* duel(e, A, {
      keep: [0, 9999], seen: "pulse", seenSound: "bossRoar",
      moves: {
        spikes: { w: (c) => (c.d < 320 ? 2 : 0), cd: [3.5, 4.5], run: (K) => spikes(K) },
        pulse: { w: (c) => (Math.hypot(A.dx, A.dy) < 140 ? 1.8 : 0), cd: [4.5, 6], run: (K) => pulse(K) },
        hands: { w: () => 1, cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "wind", col: 0x8af0a0 }))) return; yield* K.summon({ id: "rh_hand", n: 2, max: 2, anim: "wind", col: 0x8af0a0, dx: 60, tele: 0 }); } },
        whip: { w: (c) => (c.d < 90 ? 1.6 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.5, fw: 90, fh: 26, back: -90, mult: 1.1, st: BLEED(0.1, 2), knock: 1.6, recT: 0.6 }) },
        seeds: { w: (c) => (c.d > 60 && c.d < 300 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_thorn", fan: 5, spread: 0.18, speed: 220, mult: 0.45, el: "earth", tint: 0xa0f0b0, recT: 0.6 }) },
        drain: {
          w: () => (allies(e, 260).length ? 0.8 : 0), cd: [8, 10], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 1, anim: "pulse", col: 0xc83040 }))) return;
            for (const q of allies(e, 260)) {
              const take = q.maxHp * 0.3;
              q.hp = Math.max(1, q.hp - take), (e.hp = Math.min(e.maxHp, e.hp + take));
              e.host.fx.burst("glow", q.cx, q.cy, 6, 0xc83040);
            }
            K.A.sound("buff", 0.6);
            yield 0.4;
          },
        },
      },
      react: { close: "pulse", cast: "seeds" }, closeD: 50, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.split = 1; K.A.play("pulse"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.cy, 14, 0x6a4a30); yield 0.9; } },
      *low(K) {
        yield* spikes(K, 4);
        yield* pulse(K, 0.6);
        M.openT = e.host.time.now + 2000;
        K.A.play("hurt"), e.host.fx.burst("glow", e.cx, e.cy, 12, 0xc83040);
        yield 2;
      },
    });
  },
});
