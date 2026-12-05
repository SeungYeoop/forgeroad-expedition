// 그린스텝 몬스터 12종 행동 (그림은 px_gs.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-5, 2026-12-05)
//   하늘 입문 지역이라 예고를 넉넉히. 시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_gs.js";
import { DT, POIS, CHILL, STUN, hop, dirTo, groundY, used, live, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

// 밀어내는 바람 (바람개비 · 고래 숨): 앞 w×h 안에 있으면 dur초 동안 밀어냄 (판정은 playerInRect 한 번 + 이어서 밀기)
function* gust(K, o) {
  const { e, A } = K;
  A.face();
  A.tele(Math.max(0.45, o.tele ?? 0.5));
  A.play(K.an(o.wind, "wind"));
  yield Math.max(0.45, o.tele ?? 0.5);
  A.play(K.an(o.atk, "atk"));
  A.sound("dash", 0.5);
  let caught = !1;
  for (let t = 0; t < (o.dur ?? 0.8); t += DT) {
    const x = e.facing > 0 ? e.cx : e.cx - (o.w ?? 200);
    !caught && e.playerInRect(x, e.body.y - (o.h ?? 60) / 2 - 10, o.w ?? 200, o.h ?? 60) && ((caught = !0), o.mult && e.hit(o.mult, !1, "wind", o.st, 0.2));
    caught && Math.abs(A.dx) < (o.w ?? 200) + 20 && (A.p.body.vx += e.facing * (o.push ?? 820) * DT);
    Math.random() < 0.5 && e.host.fx.burst("dust", e.cx + e.facing * (20 + Math.random() * (o.w ?? 200) * 0.6), e.cy + (Math.random() - 0.5) * 30, 1, 0xe8f8ff);
    yield 0;
  }
  A.play(K.an("rec", "idle"));
  yield o.recT ?? 0.6;
}

// ════ 솜털 구름양 ════ 돌격(약) — 무리로 몰려와 민다
//   들이받기 0.6/달림/0.8 (밀어냄) · 솜털 부풀려 튀기 0.5/0.1/0.7 (둘레를 밀어냄) · 머리 박기 0.4/0.12/0.5
//   ★솜털 구름: 맞으면 솜털이 흩날려 잠깐 시야가 흐려짐(0.6초) · 반응: 같은 공격 3번이면 솜털에 숨어 뒤로 굴러남 · 30%: 겁먹고 무리 쪽으로 달아남 2초
register("gs_sheep", {
  ...X.pxSheep, speed: 60, sight: 200, atkMul: 0.7,
  damage(e, dmg) {
    Math.random() < 0.35 && e.host.fx.burst("glow", e.cx, e.cy, 4, 0xffffff);
    return dmg;
  },
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [40, 90], seen: "wind", seenSound: "warn", idle: { speed: 16, range: 50 },
      moves: {
        butt: { w: (c) => (c.d > 40 && c.d < 160 && c.ay < 24 ? 2.4 : 0), cd: [2, 3], run: (K) => K.rush({ tele: 0.6, v: 200, dur: 0.8, past: 0.2, mult: 0.8, knock: 2, fw: 20, fh: 16, stun: !1, dust: 0xf0ecf4, recT: 0.8 }) },
        puff: { w: (c) => (c.d < 50 && c.ay < 30 ? 1.8 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.5, r: 40, h: 26, mult: 0.5, knock: 2.2, tint: 0xffffff, dust: 0xf0f0f8, shake: 1, sound: "blub", recT: 0.7, after: function* (hit) { hit && A.blind(0.6); } }) },
        head: { w: (c) => (c.d < 36 && c.ay < 20 ? 2 : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.4, fw: 20, fh: 16, dash: 90, mult: 0.7, knock: 1.2, recT: 0.5 }) },
        hopAway: { w: () => 0, cd: [3, 4], run: (K) => K.hopBack(160) },
      },
      react: { spam: "hopAway" },
      *low(K) {
        used(e, "flee");
        for (let t = 0; t < 2; t += DT) (K.A.play("move"), K.A.walk(-dirTo(K.A), e.speed * 1.4), yield 0);
        K.A.face();
      },
    });
  },
});

// ════ 풀섬 토끼 ════ 사냥꾼(약) — 등 보이지 않기
//   ★돌아서 뒷발 차기 0.38/0.1/0.5 (멀리 날림) · 뛰어 덮치기 0.4/착지/0.5 · 깨물기 0.32/0.12/0.4 · 도움닫기 박치기 0.45/달림/0.6
//   반응: 붙으면 높이 뛰어 뒤로 · 30%: 겁나서 높이 뛰어 달아났다 다시 옴
register("gs_rabbit", {
  ...X.pxRabbit, speed: 100, sight: 220, atkMul: 0.7,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [30, 70], seen: "hop", idle: { speed: 30, range: 60 },
      moves: {
        kick: {
          w: (c) => (c.d < 40 && c.ay < 20 ? 2.4 : 0), cd: [1.6, 2.4],
          *run(K) {
            // 등을 돌리고 뒷발
            K.A.stop(1);
            e.facing = -dirTo(K.A);
            K.A.tele(0.38);
            yield K.A.once("wind");
            K.A.once("atk"), K.A.sound("punch", 0.4);
            let hit = !1;
            for (let t = 0; t < 0.1; t += DT) (!hit && e.playerInRect(e.facing > 0 ? e.cx - 34 : e.cx, e.body.y - 18, 34, 18) && ((hit = !0), e.hit(0.9, !0, "phys", void 0, 2))), yield 0;
            yield 0.5;
            K.A.face();
          },
        },
        pounce: { w: (c) => (c.d > 40 && c.d < 140 ? 1.8 : 0), cd: [2.4, 3.2], run: (K) => K.pounce({ tele: 0.4, crouch: "wind", air: "hop", vy: 360, r: 22, mult: 0.8, recT: 0.5 }) },
        bite: { w: (c) => (c.d < 32 && c.ay < 18 ? 1.6 : 0), cd: [1.2, 1.8], run: (K) => K.strike({ tele: 0.32, fw: 16, fh: 12, dash: 100, mult: 0.6, recT: 0.4 }) },
        dash: { w: (c) => (c.d > 60 && c.d < 200 && c.ay < 20 ? 1.4 : 0), cd: [3, 4], run: (K) => K.rush({ tele: 0.45, run: "hop", v: 260, dur: 0.7, past: 0.15, mult: 0.7, knock: 1.2, stun: !1, brace: !1, recT: 0.6 }) },
      },
      react: { close: "hopBack" }, closeD: 22,
      *low(K) {
        used(e, "flee");
        K.A.play("hop");
        hop(e, -dirTo(K.A), 220, 460);
        yield* land(e, K.A);
        yield 1.2;
      },
    });
  },
});

// ════ 새싹 정령 ════ 원거리(제자리) — 거리 좁히기
//   씨앗 세 발 0.45/—/0.6 · ★덩굴손 올가미: 내 발밑에서 덩굴이 솟아 0.6초 묶음(굳음) 0.55/0.12/0.6 · 잎 회오리(붙으면) 0.45/0.1/0.7
//   ★꽃가루 치유: 둘레 동료 회복 0.9(끊김) · 반응: 붙으면 땅속으로 몸을 낮춤(덜 아픔 0.8초) · 30%: 씨앗 다섯 발 부채
register("gs_sprout", {
  ...X.pxSprout, speed: 0, sight: 240, atkMul: 0.6, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.duck ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      keep: [0, 999], seen: "wind",
      moves: {
        seeds: { w: (c) => (c.d < 230 && c.ay < 100 ? 2.4 : 0), cd: [2, 3], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_thorn", fan: 3, spread: 0.22, speed: 190, mult: 0.55, el: "earth", ox: 4, oy: 22, scale: 0.7, recT: 0.6 }) },
        snare: { w: (c) => (c.d > 40 && c.d < 200 ? 1.8 : 0), cd: [4, 5], run: (K) => K.spike({ tele: 0.55, h: 20, w: 20, mult: 0.4, up: 0, st: STUN(0.6), col: [0x1a3a0a, 0x2e5a1a, 0x4a8a2a, 0x8ac04a], tellC: 0x6aa03a, recT: 0.6 }) },
        whirl: { w: (c) => (c.d < 50 && c.ay < 30 ? 2 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.45, r: 42, h: 30, mult: 0.6, el: "wind", tint: 0xa0e070, dust: 0x8ac04a, recT: 0.7 }) },
        pollen: {
          w: () => (allies(e, 180).some((o) => o.hp < o.maxHp * 0.7) ? 1.6 : 0), cd: [7, 9], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 0.9, col: 0xfff080 }))) return;
            for (const o of allies(e, 180)) (o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.25)), e.host.fx.burst("glow", o.cx, o.cy, 8, 0xfff080);
          },
        },
        duck: { w: () => 0, cd: [3, 4], *run(K) { M.duck = 1; K.A.play("hurt"); yield 0.8; M.duck = 0; } },
      },
      react: { close: "duck" }, closeD: 26,
      *low(K) {
        yield* K.volley({ tele: 0.55, sprite: "p_thorn", fan: 5, spread: 0.2, speed: 200, mult: 0.5, el: "earth", ox: 4, oy: 22, scale: 0.7, recT: 0.8 });
      },
    });
  },
});

// ════ [정예] 숫양 대장 ════ 돌격 우두머리
//   ★발 구르고 긴 돌진: 앞발을 두 번 구름 0.75/달림 1.4/1.0 (벽에 박으면 1.6초 어지러움) · 뿔 걷어 올리기 0.42/0.12/0.6 (높이 띄움)
//   되돌아 돌진 0.45/0.8/1.2 · 앞발 짓밟기 0.5/0.1/0.8 · 뛰어 박기 0.5/착지/0.7 · ★무리 부르기(한 번, 끊김): 구름양 둘
//   반응 2: 등 뒤 뒷발 · 시전엔 돌진 · 자세(50%): 뿔이 갈라지며 흥분 — 돌진이 빨라짐 · 30%: 돌진 세 번(매번 반대쪽에서) → 2초 헐떡
register("gs_ram", {
  ...X.pxRam, speed: 70, sight: 280, atkMul: 1.5, heavy: 0.8,
  damage(e, dmg) {
    return e.fz?.mem.dizzy ? dmg * 1.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const run = (K, o = {}) => K.rush({ tele: 0.75, v: M.hot ? 350 : 300, dur: 1.4, past: 0.35, mult: 1.3, knock: 2.4, fw: 28, fh: 24, stunT: 1.6, recT: 1, ...o });
    yield* duel(e, A, {
      keep: [60, 110], seen: "wind", seenSound: "bossRoar", idle: { speed: 18, range: 60 },
      moves: {
        charge: {
          w: (c) => (c.d > 60 && c.d < 280 && c.ay < 30 ? 2.4 : 0), cd: [3, 4],
          *run(K) {
            const r = yield* run(K);
            if (r === "miss" && Math.abs(K.A.dx) > 60 && K.A.chance(0.5)) (used(e, "recharge"), (e.facing = dirTo(K.A)), yield* run(K, { tele: 0.45, dur: 0.8, recT: 1.2 }));
          },
        },
        toss: { w: (c) => (c.d < 46 && c.ay < 26 ? 2.2 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.42, atk: "toss", fw: 40, fh: 30, mult: 1.1, knock: 0.6, up: 520, recT: 0.6 }) },
        stomp: { w: (c) => (c.d < 70 && c.ay < 30 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.5, r: 56, h: 16, ground: 1, mult: 0.9, st: STUN(0.4), tint: 0xd8d0b0, recT: 0.8 }) },
        leap: { w: (c) => (c.d > 50 && c.d < 180 ? 1.4 : 0), cd: [4, 5], run: (K) => K.pounce({ tele: 0.5, vy: 420, r: 30, mult: 1.2, knock: 1.6, recT: 0.7 }) },
        call: {
          w: () => (!M.called ? 3 : 0), cd: [99, 99], kind: "ranged",
          *run(K) {
            M.called = 1;
            if (!(yield* K.channel({ tele: 0.8, anim: "wind", col: 0xffffff }))) return;
            yield* K.summon({ id: "gs_sheep", n: 2, max: 2, anim: "wind", col: 0xffffff, dx: 34, tele: 0 });
          },
        },
        buck: { w: () => 0, cd: [1.6, 2.4], run: (K) => K.strike({ tele: 0.36, wind: "rec", atk: "atk", fw: 34, fh: 24, mult: 1, knock: 2.2, recT: 0.5 }) },
      },
      react: { behind: "buck", cast: "charge" },
      posture: { at: 0.5, *run(K) { M.hot = 1; K.A.once("wind", 6), K.A.sound("bossRoar", 0.5); e.host.fx.burst("chunk", e.cx + e.facing * 10, e.cy - 16, 6, 0xe8e0c8); yield 0.8; } },
      *low(K) {
        for (let k = 0; k < 3; k++) {
          const side = k % 2 ? -1 : 1, gx = K.A.p.cx + side * 180;
          for (let t = 0; t < 1.1 && Math.abs(e.cx - gx) > 20; t += DT) (K.A.walk(Math.sign(gx - e.cx) || 1, e.speed * 1.6), K.A.play("move"), yield 0);
          K.A.face();
          yield* run(K, { tele: 0.55, recT: 0.2 });
        }
        K.A.play("idle");
        yield 2;
      },
    });
  },
});

// ════ 참새 떼 ════ 비행(무리) — 내려올 때 쳐라
//   번갈아 쪼기 0.36 → 두 번 내리꽂기 · 스쳐 쪼기 0.34/0.5/0.4 · 깃털 흩뿌리기 0.4/—/0.5 · ★떼 흩어짐: 맞으면 흩어졌다 다른 쪽에서 모임(무적 아님)
//   반응: 붙으면 흩어짐 · 30%: 소리 질러 다른 참새 떼를 깨움
register("gs_sparrow", {
  ...X.pxSparrows, speed: 130, sight: 240, atkMul: 0.6, altCap: 120,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [50, 90], alt: 50, seen: "wind", idle: { rx: 40, speed: 40 },
      moves: {
        peck: { w: (c) => (c.d < 160 ? 2.4 : 0), cd: [2.4, 3.2], *run(K) { yield* K.plunge({ tele: 0.36, v: 320, mult: 0.5, stuckT: 0.15 }); yield* K.plunge({ tele: 0.34, v: 320, mult: 0.5, stuckT: 0.6 }); } },
        graze: { w: (c) => (c.d < 180 ? 1.8 : 0), cd: [2, 3], run: (K) => K.strafe({ tele: 0.34, v: 320, mult: 0.5 }) },
        feathers: { w: (c) => (c.d < 200 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_thorn", fan: 3, spread: 0.3, speed: 220, mult: 0.35, tint: 0xc8a878, scale: 0.6, recT: 0.5 }) },
        scatter: {
          w: () => 0, cd: [2, 3],
          *run(K) {
            const s = Math.random() < 0.5 ? -1 : 1;
            for (let t = 0; t < 0.6; t += DT) (K.A.flyTo(K.A.p.cx + s * 110, K.A.p.body.y - 60, e.speed * 1.6), Math.random() < 0.3 && e.host.fx.burst("chunk", e.cx, e.cy, 1, 0xa88858), yield 0);
          },
        },
      },
      react: { close: "scatter", spam: "scatter" }, closeD: 30,
      *low(K) {
        K.A.sound("shriek", 0.4);
        for (const o of e.host.enemies) o !== e && live(o) && o.def.id === "gs_sparrow" && Math.abs(o.cx - e.cx) < 400 && (o.aggro = !0);
        yield 0.5;
      },
    });
  },
});

// ════ 꽃 해파리 ════ 비행 지원
//   꽃가루 침 넷 0.5/—/0.6 (중독) · ★촉수 늘어뜨리기: 밑으로 촉수를 길게 0.5/0.6/0.6 (아래에 있으면 쏘임) · 꽃잎 회전 0.45/0.1/0.7
//   ★꽃 향기(동료를 빠르게) 0.9 끊김 · 반응: 시전을 보면 위로 떠오름 · 30%: 꽃잎을 흩뿌리며 터질 듯 부풂 → 꽃가루 여덟 갈래
register("gs_jelly", {
  ...X.pxJelly, speed: 45, sight: 240, atkMul: 0.7, altCap: 130,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [30, 70], alt: 80, seen: "wind", idle: { rx: 26, ry: 12, speed: 18 },
      moves: {
        pollen: { w: (c) => (c.d < 180 ? 2.2 : 0), cd: [2.4, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_thorn", fan: 4, spread: 0.28, speed: 150, mult: 0.45, el: "poison", st: POIS(0.1, 2.5), ox: 0, oy: -4, scale: 0.6, recT: 0.6 }) },
        tendril: {
          w: (c) => (c.d < 40 ? 2 : 0), cd: [3, 4],
          *run(K) {
            K.A.tele(0.5), K.A.play("wind");
            for (let t = 0; t < 0.5; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, yield 0);
            K.A.play("atk"), K.A.sound("blub", 0.4);
            let hit = !1;
            for (let t = 0; t < 0.6; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, !hit && e.playerInRect(e.cx - 10, e.body.y, 20, 110) && ((hit = !0), e.hit(0.8, !1, "poison", POIS(0.12, 2), 0.3)), Math.random() < 0.3 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 8, e.body.y + Math.random() * 100, 1, 0xff90c8), yield 0);
            yield 0.6;
          },
        },
        spin: { w: (c) => (c.d < 70 ? 1.4 : 0), cd: [3, 4], run: (K) => K.area({ tele: 0.45, r: 44, h: 60, mult: 0.6, tint: 0xffb0d8, dust: 0xffc0e0, recT: 0.7 }) },
        scent: {
          w: () => (allies(e, 200).length ? 1.4 : 0), cd: [8, 10], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 0.9, col: 0xffb0d8 }))) return;
            for (const o of allies(e, 200)) (o._rallyT = 4), e.host.fx.burst("glow", o.cx, o.cy, 6, 0xffb0d8);
          },
        },
        rise: { w: () => 0, cd: [2, 3], *run(K) { for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(e.cx, K.A.p.body.y - 120, e.speed * 2), yield 0); } },
      },
      react: { cast: "rise" },
      *low(K) {
        yield* K.volley({ tele: 0.7, sprite: "p_thorn", fan: 8, spread: 0.4, speed: 150, mult: 0.4, el: "poison", st: POIS(0.1, 2), oy: -4, scale: 0.6, recT: 0.8 });
      },
    });
  },
});

// ════ 민들레 기사 ════ 근접 + 공중
//   창 찌르기 0.4/0.12/0.6 (길게) · ★홀씨 타고 떠올라 내려찍기: 위에서 떠다니다 바로 위에서 0.4 → 곧장 아래로 · 창 휘두르기 0.4/0.12/0.6
//   ★홀씨 뿌리기: 솜털 셋이 천천히 떠와 터짐 0.45/—/0.5 · 반응: 붙으면 뒤로 뜀 · 30%: 투구가 벗겨져 연속 찌르기 셋
register("gs_knight", {
  ...X.pxKnight, speed: 85, sight: 230, atkMul: 0.9,
  *brain(e, A) {
    const thrust = (K, o = {}) => K.strike({ tele: 0.4, fw: 40, fh: 12, y: 6, dash: 200, mult: 0.9, knock: 0.9, fx: "slash", tint: 0xfff080, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [40, 70], seen: "wind", idle: { speed: 24 },
      moves: {
        thrust: { w: (c) => (c.d < 70 && c.ay < 20 ? 2.4 : 0), cd: [1.4, 2], run: (K) => thrust(K) },
        float: {
          w: (c) => (c.d < 200 ? 1.6 : 0), cd: [4, 6],
          *run(K) {
            K.A.face(), K.A.play("float");
            hop(e, dirTo(K.A), Math.min(140, Math.abs(K.A.dx)), 420);
            K.A.sound("jump", 0.4);
            for (let t = 0; t < 1.6; t += DT) {
              e.body.vy = Math.min(e.body.vy, 50);
              e.body.vx += (Math.sign(K.A.dx) * 140 - e.body.vx) * 0.05;
              if (t > 0.5 && Math.abs(K.A.dx) < 16 && K.A.dy > 10) break;
              yield 0;
            }
            K.A.tele(0.4);
            for (let t = 0; t < 0.4; t += DT) (e.body.vy = Math.min(e.body.vy, 20), e.body.vx *= 0.9, yield 0);
            K.A.once("atk");
            e.body.vy = 460, e.body.vx = 0;
            let hit = !1;
            for (let t = 0; t < 1 && !K.A.ground; t += DT) (!hit && e.playerInRect(e.cx - 10, e.body.y - 6, 20, 30) && ((hit = !0), e.hit(1.2, !0, "wind", void 0, 0.8))), yield 0;
            K.A.burst("dust", 0, -1, 6, 0xf8f8f0);
            K.A.play("rec");
            yield 0.7;
          },
        },
        swing: { w: (c) => (c.d < 50 && c.ay < 26 ? 1.6 : 0), cd: [2, 3], run: (K) => K.strike({ tele: 0.4, fw: 34, fh: 26, dash: 60, mult: 0.9, knock: 1.4, fx: "slash", tint: 0xfff080, recT: 0.6 }) },
        fluff: { w: (c) => (c.d > 60 && c.d < 220 ? 1.4 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_spore", fan: 3, spread: 0.25, speed: 90, mult: 0.45, el: "wind", tint: 0xffffff, oy: 24, life: 3, recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 24,
      *low(K) {
        e.host.fx.burst("chunk", e.cx, e.cy - 18, 5, 0xe8d860);
        for (let k = 0; k < 3; k++) yield* thrust(K, { tele: k ? 0.32 : 0.45, recT: k < 2 ? 0.08 : 0.7 });
      },
    });
  },
});

// ════ [정예] 거대 무당벌레 ════ 버티기 + 비행
//   날아올라 몸통 박치기 0.5/몸통/0.8 · 딱지 굴리기 0.55/달림/0.9 · ★딱지 막기: 맞기 시작하면 1.2초 딱지를 닫음(0.25배) · 뿔 들이받기 0.4/0.12/0.6
//   ★점 폭탄: 등의 점 셋이 떨어져 2초 뒤 터짐 0.55/—/0.7 · 내려앉기(높이서 쿵) 0.55/착지/0.9
//   반응 2: 3타 연속이면 딱지 · 등 뒤엔 날아올라 박치기 · 자세(50%): ★딱지가 깨져 막기 없음 대신 날며 싸움(빨라짐) · 30%: 굴리기 세 번 → 뒤집혀 2초 버둥
register("gs_ladybug", {
  ...X.pxLadybug, speed: 70, sight: 270, atkMul: 1.4, heavy: 0.7,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return M?.guard ? dmg * 0.25 : M?.flip ? dmg * 1.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const fly = (K, o = {}) => K.pounce({ tele: 0.5, crouch: "wind", air: "fly", vy: 420, body: !0, mult: 1.2, knock: 1.6, recT: 0.8, ...o });
    const roll = (K, o = {}) => (M.guard = 1, K.rush({ tele: 0.55, wind: "guard", run: "guard", v: 230, dur: 1.1, mult: 1.1, knock: 1.6, fw: 26, fh: 20, stunT: 1.2, recT: 0.9, ...o }));
    yield* duel(e, A, {
      keep: [40, 80], seen: "wind", seenSound: "buff", idle: { speed: 16, range: 50 },
      moves: {
        fly: { w: (c) => (c.d < 220 ? 2 : 0), cd: [3, 4], run: (K) => fly(K) },
        roll: { w: (c) => (c.d > 50 && c.d < 200 && c.ay < 30 ? 1.8 : 0), cd: [3.5, 4.5], *run(K) { yield* roll(K); M.guard = 0; } },
        horn: { w: (c) => (c.d < 44 && c.ay < 26 ? 2 : 0), cd: [1.6, 2.4], run: (K) => K.strike({ tele: 0.4, fw: 28, fh: 22, dash: 80, mult: 1.1, knock: 1.4, recT: 0.6 }) },
        spots: {
          w: (c) => (c.d < 160 ? 1.4 : 0), cd: [5, 6.5], kind: "ranged",
          run: (K) => K.toss({ tele: 0.55, wind: "guard", atk: "fly", sprite: "p_orb", g: 500, n: 3, gap: 0.1, spread: 90, mult: 0.2, tint: 0x200808, scale: 0.8, foes: !1, recT: 0.7, onLand: (x) => { const gy = groundY(e, x); e.host.time.delayedCall(2000, () => { if (!live(e)) return; e.host.fx.anim("ring", x, gy - 6, { scale: 1.2, tint: 0xff4030 }); e.host.fx.burst("chunk", x, gy - 4, 6, 0x301010); e.playerInRect(x - 26, gy - 30, 52, 32) && e.hit(0.9, !1, "fire", void 0, 1.2); }); } }),
        },
        drop: { w: (c) => (c.d < 120 ? 1.2 : 0), cd: [4.5, 6], run: (K) => fly(K, { tele: 0.55, vy: 560, r: 44, body: !1, mult: 1.3, recT: 0.9 }) },
        shell: { w: () => 0, cd: [4, 5], *run(K) { M.guard = 1; K.A.play("guard"), K.A.stop(1), K.A.sound("block", 0.5); yield 1.2; M.guard = 0; } },
        hopFly: { w: () => 0, cd: [3, 4], run: (K) => fly(K, { tele: 0.4 }) },
      },
      get react() { return M.cracked ? { behind: "hopFly" } : { spam: "shell", behind: "hopFly" }; },
      posture: {
        at: 0.5,
        *run(K) {
          M.cracked = 1, M.guard = 0;
          e.speed *= 1.3;
          K.A.play("hurt"), K.A.sound("breakHit", 0.9);
          e.host.fx.burst("chunk", e.cx, e.cy - 10, 10, 0xc03020);
          yield 0.8;
        },
      },
      *low(K) {
        for (let k = 0; k < 3; k++) {
          K.A.face();
          const r = yield* roll(K, { tele: k ? 0.45 : 0.55, recT: 0.15 });
          M.guard = 0;
          if (r === "wall" || r === "broken") break;
        }
        M.flip = 1;
        K.A.play("hurt");
        yield 2;
        M.flip = 0;
      },
    });
  },
});

// ════ 하늘 매 ════ 비행(빠름) — 내려올 때 쳐라
//   ★날개 접고 내리꽂기: 높이서 0.45 → 아주 빠르게 (빗나가면 땅에 박힘 1초) · 발톱 스치기 0.36/0.5/0.4 · 날개치기 바람 0.5/0.3/0.6
//   ★채 올리기: 발톱으로 잡아 위로 들었다 떨어뜨림 0.5/0.14/0.8 · 반응: 붙으면 위로 · 30%: 연속 내리꽂기 둘
register("gs_hawk", {
  ...X.pxHawk, speed: 140, sight: 320, atkMul: 1, altCap: 170,
  *brain(e, A) {
    const stoop = (K, o = {}) => K.plunge({ tele: 0.45, v: 480, mult: 1, stuckT: 1, ...o });
    yield* duel(e, A, {
      fly: !0, keep: [80, 130], alt: 110, seen: "wind", idle: { rx: 90, ry: 14, speed: 60 },
      moves: {
        stoop: { w: (c) => (c.d < 220 ? 2.4 : 0), cd: [2.6, 3.4], run: (K) => stoop(K) },
        rake: { w: (c) => (c.d < 200 ? 1.8 : 0), cd: [2, 3], run: (K) => K.strafe({ tele: 0.36, v: 360, mult: 0.9 }) },
        beat: { w: (c) => (c.d < 140 ? 1.2 : 0), cd: [4, 5], run: (K) => gust(K, { tele: 0.5, w: 140, h: 120, dur: 0.3, push: 1400, mult: 0.3 }) },
        snatch: {
          w: (c) => (c.d < 160 ? 1.2 : 0), cd: [6, 8],
          *run(K) {
            K.A.face(), K.A.tele(0.5);
            for (let t = 0; t < 0.5; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, K.A.play("wind"), yield 0);
            K.A.once("atk"), K.A.sound("dash", 0.5);
            const p = K.A.p, dx = p.cx - e.cx, dy = p.body.y - 14 - e.body.y, L = Math.hypot(dx, dy) || 1;
            let got = !1;
            for (let t = 0; t < 0.6 && !got; t += DT) (e.body.vx = (dx / L) * 380, e.body.vy = (dy / L) * 380, (got = e.playerInRect(e.cx - 12, e.body.y - 18, 24, 26) && !(p.iframes > 0) && !p.dead), yield 0);
            if (!got) return void (yield 0.6);
            used(e, "snatchHit");
            for (let t = 0; t < 0.6; t += DT) (e.body.vx = 0, e.body.vy = -140, p.body.x = e.cx, p.body.y = e.body.y + 20, p.body.vx = p.body.vy = 0, yield 0);
            e.hit(0.8, !1, "phys", void 0, 0.2);
            yield 0.6;
          },
        },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) {
        yield* stoop(K, { stuckT: 0.2 });
        yield* stoop(K, { tele: 0.4, stuckT: 1.2 });
      },
    });
  },
});

// ════ 비구름 정령 ════ 비행 지원 — 머리 위를 떠나라
//   ★비 뿌리기: 머리 위를 따라오며 바닥 2.4초 느려짐 · 작은 번개 0.5/0.1/0.8 (바로 밑) · 우박 셋 0.45/—/0.6
//   ★천둥 울림: 둘레를 흔들어 잠깐 굳음 0.7/0.1/1.0 · 반응: 시전을 보면 옆으로 비킴 · 30%: 소나기 — 넓은 비 + 번개 둘
register("gs_raincloud", {
  ...X.pxRainCloud, speed: 60, sight: 280, atkMul: 0.7, altCap: 140,
  *brain(e, A) {
    const zap = function* (K, dx = 0) {
      const x = e.cx + dx;
      K.A.tele(0.5), K.A.play("zap");
      for (let t = 0; t < 0.5; t += DT) (e.body.vx *= 0.8, Math.random() < 0.3 && e.host.fx.burst("spark", x + (Math.random() - 0.5) * 10, e.body.y + 10, 1, 0xfff070), yield 0);
      K.A.sound("explosion", 0.3);
      e.host.fx.burst("spark", x, groundY(e, x) - 6, 10, 0xfff070);
      let hit = !1;
      for (let t = 0; t < 0.1; t += DT) (!hit && e.playerInRect(x - 14, e.body.y, 28, 150) && ((hit = !0), e.hit(0.8, !1, "lightning", STUN(0.3), 0.3))), yield 0;
      yield 0.8;
    };
    yield* duel(e, A, {
      fly: !0, keep: [0, 30], alt: 96, seen: "wind", idle: { rx: 50, speed: 25 },
      moves: {
        rain: { w: () => 2, cd: [2.6, 3.4], kind: "ranged", *run(K) { K.A.play("atk"); K.A.zone(e.cx, groundY(e, e.cx), 60, 2.4, 0.03, { el: "ice", st: CHILL(0.4, 1.2), kind: "ice" }); yield 0.4; } },
        zap: { w: (c) => (c.d < 24 ? 2.2 : 0), cd: [3.5, 5], run: (K) => zap(K) },
        hail: { w: (c) => (c.d < 160 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_orb", n: 3, gaps: [0.25, 0.3], speed: 260, g: 300, mult: 0.4, el: "ice", tint: 0xd8f0ff, scale: 0.6, recT: 0.6 }) },
        thunder: { w: (c) => (c.d < 80 ? 1.2 : 0), cd: [6, 8], run: (K) => K.area({ tele: 0.7, wind: "zap", atk: "zap", r: 70, h: 160, mult: 0.4, st: STUN(0.5), el: "lightning", tint: 0xfff070, dust: 0xd8d8ff, shake: 3, sound: "explosion", recT: 1 }) },
        drift: { w: () => 0, cd: [2, 3], run: (K) => K.hopBack() },
      },
      react: { cast: "drift" },
      *low(K) {
        K.A.zone(e.cx, groundY(e, e.cx), 130, 3, 0.03, { el: "ice", st: CHILL(0.5, 1.5), kind: "ice" });
        yield* zap(K, -30);
        yield* zap(K, 30);
      },
    });
  },
});

// ════ 바람개비 요정 ════ 비행 원거리 — 거리 좁히기
//   ★돌풍: 바람개비를 힘껏 돌려 멀리 밀어냄 0.5/0.9/0.6 · 바람 칼날 둘 0.42/—/0.5 · ★회오리 놓기: 천천히 다가오는 작은 회오리(맞으면 띄움) 0.55/—/0.6
//   몸통 회전 박치기 0.4/—/0.8 · 반응: 붙으면 뒤로 날아감 · 30%: 바람개비가 빨개지도록 돌려 돌풍 두 번
register("gs_pinwheel", {
  ...X.pxPinwheel, speed: 70, sight: 260, atkMul: 0.6, altCap: 120,
  *brain(e, A) {
    yield* duel(e, A, {
      fly: !0, keep: [100, 150], alt: 30, seen: "wind", idle: { rx: 40, speed: 30 },
      moves: {
        gust: { w: (c) => (c.d < 200 && c.ay < 70 ? 2.2 : 0), cd: [3, 4.5], run: (K) => gust(K, { tele: 0.5, w: 220, h: 70, dur: 0.9 }) },
        blades: { w: (c) => (c.d < 240 ? 1.8 : 0), cd: [2.2, 3], kind: "ranged", run: (K) => K.volley({ tele: 0.42, sprite: "p_wave", n: 2, gaps: [0.3], speed: 260, mult: 0.45, el: "wind", tint: 0xe8f8ff, recT: 0.5 }) },
        twister: { w: (c) => (c.d < 220 ? 1.4 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => K.volley({ tele: 0.55, sprite: "p_orb", speed: 70, life: 3.5, radius: 9, mult: 0.4, el: "wind", tint: 0xd8f0ff, scale: 1.6, recT: 0.6 }) },
        spin: { w: (c) => (c.d < 140 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.plunge({ tele: 0.4, v: 300, mult: 0.7, stuckT: 0.8 }) },
      },
      react: { close: "hopBack" }, closeD: 50,
      *low(K) {
        for (let k = 0; k < 2; k++) yield* gust(K, { tele: k ? 0.45 : 0.6, w: 240, h: 80, dur: 0.9, push: 1000, recT: 0.3 });
        yield 0.8;
      },
    });
  },
});

// ════ [정예] 구름 고래 새끼 ════ 비행 거구
//   몸통 박치기 0.55/—/1.0 · ★숨구멍 물줄기: 물방울 셋이 포물선(느려짐) 0.45/—/0.6 · 꼬리 내리치기 0.45/0.1/0.7 (가까이 아래)
//   ★노래: 길게 울어 둘레를 밀어내고 0.5초 굳음 0.8/0.1/1.0 · 물 뿜어 내리기: 머리 위 물기둥 0.6/0.6/0.6 · 스쳐 헤엄 0.45/0.6/0.6
//   반응 2: 붙으면 꼬리 · 시전엔 물줄기 · 자세(50%): ★구름 몸이 흩어져 낮게 헤엄 (빨라지고 꼬리가 넓어짐) · 30%: 물줄기 아홉 → 2초 가라앉음
register("gs_whale", {
  ...X.pxWhale, speed: 80, sight: 320, atkMul: 1.5, altCap: 150,
  *brain(e, A) {
    const M = e.fz.mem;
    const spout = (K, o = {}) => K.toss({ tele: 0.45, wind: "wind", atk: "spout", sprite: "sl_glob", g: 380, ox: 8, oy: 40, n: 3, gap: 0.12, spread: 60, mult: 0.6, el: "ice", st: CHILL(0.4, 1.6), scale: 1.3, foes: !1, sound: "blub", recT: 0.6, ...o });
    const tail = (K) => K.area({ tele: 0.45, wind: "wind", atk: "tail", r: M.low2 ? 90 : 70, h: 60, fwd: 0, mult: 1.1, knock: 1.8, tint: 0xd8f0ff, dust: 0xe8f8ff, sound: "splat", recT: 0.7 });
    yield* duel(e, A, {
      fly: !0, keep: [70, 120], get alt() { return M.low2 ? 40 : 70; }, seen: "spout", seenSound: "blub", idle: { rx: 80, ry: 12, speed: 30 },
      moves: {
        ram: { w: (c) => (c.d < 240 ? 2 : 0), cd: [3.5, 5], run: (K) => K.plunge({ tele: 0.55, v: 300, mult: 1.3, knock: 1.8, stuckT: 1 }) },
        spout: { w: (c) => (c.d < 260 ? 2 : 0), cd: [3, 4], kind: "ranged", run: (K) => spout(K) },
        tail: { w: (c) => (c.d < 70 ? 2 : 0), cd: [2.2, 3], run: tail },
        song: { w: (c) => (c.d < 120 ? 1.2 : 0), cd: [6, 8], run: (K) => K.area({ tele: 0.8, wind: "spout", atk: "spout", r: 110, h: 140, mult: 0.4, knock: 2.6, st: STUN(0.5), el: "wind", tint: 0xc8e8ff, dust: 0xe8f8ff, shake: 2, sound: "bossRoar", recT: 1 }) },
        column: {
          w: (c) => (c.d < 60 ? 1.4 : 0), cd: [4, 5],
          *run(K) {
            const x = K.A.p.cx;
            K.A.tele(0.6), K.A.play("wind");
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.4 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 20, groundY(e, x) - 2, 1, 0x9ad8ff), yield 0);
            K.A.once("spout"), K.A.sound("splat", 0.6);
            let hit = !1;
            for (let t = 0; t < 0.6; t += DT) (!hit && e.playerInRect(x - 16, e.body.y, 32, 200) && ((hit = !0), e.hit(0.9, !1, "ice", CHILL(0.4, 1.5), 0.6)), Math.random() < 0.6 && e.host.fx.burst("rise", x + (Math.random() - 0.5) * 24, e.body.y + Math.random() * 140, 1, 0xc8e8ff), yield 0);
            yield 0.6;
          },
        },
        swim: { w: (c) => (c.d < 200 ? 1.4 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.45, v: 260, mult: 1 }) },
      },
      react: { close: "tail", cast: "spout" }, closeD: 40,
      posture: { at: 0.5, *run(K) { M.low2 = 1; e.speed *= 1.25; K.A.once("spout"), K.A.sound("blub", 0.8); e.host.fx.burst("glow", e.cx, e.cy, 16, 0xffffff); yield 0.8; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* spout(K, { tele: k ? 0.4 : 0.6, recT: 0.15 });
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, e.body.vy = 30, yield 0);
      },
    });
  },
});
