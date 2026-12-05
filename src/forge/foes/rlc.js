// 리프크라운 몬스터 12종 행동 (그림은 px_lc.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-9, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_lc.js";
import { DT, POIS, CHILL, STUN, BLEED, hop, dirTo, groundY, used, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

// 한 번 맞히는 판정 창 (기본 0.12초)
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 앞으로 부는 바람 (밀어냄). 구르는 중엔 안 밀림
function* gust(e, A, o = {}) {
  let hit = !1;
  for (let t = 0; t < (o.dur ?? 0.7); t += DT) {
    const p = A.p, inF = Math.sign(p.cx - e.cx) === e.facing && Math.abs(p.cx - e.cx) < (o.len ?? 240) && Math.abs(p.body.y - e.body.y) < (o.h ?? 90);
    inF && !(p.iframes > 0) && ((p.body.vx += e.facing * (o.push ?? 950) * DT), !hit && o.mult && ((hit = !0), e.hit(o.mult, !1, "wind", void 0, 0.2)));
    Math.random() < 0.5 && e.host.fx.burst("dust", e.cx + e.facing * (30 + Math.random() * (o.len ?? 240) * 0.6), e.body.y + (Math.random() - 0.5) * 40, 1, 0xf0fff0);
    yield 0;
  }
}

// ════ 실 타는 애벌레 ════ 매복(매달림) — 머리 위를 봐라
//   ★실 타고 내려와 물기: 바로 아래 오면 0.35 흔들리다 내려와 묾 (독) · 실 뱉기 0.4/—/0.5 (느려짐) · ★그네 타기: 실에 매달려 크게 흔들며 부딪침 0.45/0.6/0.6
//   반응: 붙으면 실 감아 올라감 · 30%: 고치를 짜 2초 0.3배로 버티며 회복
register("lc_larva", {
  ...X.pxLarva, speed: 40, sight: 200, atkMul: 0.8,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.cocoonT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const top = () => e._hy ?? e.homeY ?? e.body.y;
    const up = function* (K) { for (let t = 0; t < 1 && Math.abs(top() - e.body.y) > 3; t += DT) (K.A.play("climb"), K.A.flyTo(e.cx, top(), 90), yield 0); };
    yield* duel(e, A, {
      fly: !0, keep: [0, 30], get alt() { return Math.max(20, A.p.body.y - top()); }, seen: "wind", idle: { rx: 0, ry: 0, speed: 0 },
      moves: {
        drop: {
          w: (c) => (c.d < 30 && A.dy > 8 && A.dy < 160 ? 3 : 0), cd: [1.8, 2.6],
          *run(K) {
            K.A.tele(0.35, { bar: [e.cx, 24] });
            for (let t = 0; t < 0.35; t += DT) (e.body.x += Math.sin(t * 60) * 0.5, yield 0);
            K.A.play("drop");
            const ty = K.A.p.body.y - 12;
            for (let t = 0; t < 1 && e.body.y < ty; t += DT) (e.body.vy = 380, (e.body.vx = 0), yield 0);
            e.body.vy = 0;
            K.A.once("atk"), K.A.sound("punch", 0.4);
            yield* window(e, () => [e.cx - 10, e.body.y - 6, 20, 24], () => e.hit(0.9, !0, "poison", POIS(0.1, 2.5), 0.3));
            yield 0.5;
            yield* up(K);
          },
        },
        silk: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "sl_glob", speed: 200, mult: 0.3, st: CHILL(0.5, 1.5), tint: 0xf0f8ff, scale: 0.6, recT: 0.5 }) },
        swing: {
          w: (c) => (c.d < 100 && A.dy > 0 ? 1.4 : 0), cd: [3.5, 4.5],
          *run(K) {
            const ax = e.cx, ay = top(), L = Math.min(120, Math.max(40, K.A.p.body.y - 12 - ay)), s = e.cx < K.A.p.cx ? -1 : 1;
            K.A.tele(0.45), K.A.play("wind");
            for (let t = 0; t < 0.45; t += DT) (K.A.flyTo(ax + s * L * 0.7, ay + L * 0.7, 160), yield 0);
            K.A.once("atk"), K.A.sound("swing", 0.5);
            let hit = !1;
            for (let t = 0; t < 0.6; t += DT) {
              const a = s * (1 - (t / 0.6) * 2) * 0.9, tx = ax + Math.sin(a) * L, ty = ay + Math.cos(a) * L;
              e.body.vx = (tx - e.cx) * 20, e.body.vy = (ty - e.body.y) * 20;
              !hit && e.playerInRect(e.cx - 12, e.body.y - 14, 24, 24) && ((hit = !0), e.hit(0.8, !0, "phys", void 0, 1.2));
              yield 0;
            }
            yield* up(K);
            yield 0.4;
          },
        },
        climb: { w: () => 0, cd: [2.5, 3.5], run: up },
      },
      react: { close: "climb" }, closeD: 18,
      *low(K) {
        K.A.play("climb"), K.A.sound("block", 0.4), e.host.fx.burst("glow", e.cx, e.cy, 10, 0xf0f8ff);
        M.cocoonT = e.host.time.now + 2000;
        for (let t = 0; t < 2; t += 0.25) (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03), (e.body.vx = e.body.vy = 0), yield 0.25);
      },
    });
  },
});

// ════ 잎 카멜레온 ════ 매복 — 혀를 읽어라
//   몸을 감춤(덜 아픔) · ★긴 혀로 낚아 당기기 0.45/0.12/0.7 (150px까지) · 물기 0.3/0.12/0.5 · ★색 바꾸기: 다시 감춰 다른 자리로 0.6
//   꼬리 감아 매달려 치기 0.4/0.12/0.6 · 반응: 3타 연속이면 색 바꾸기 · 30%: 혀를 세 번 연달아
register("lc_chameleon", {
  ...X.pxChameleon, speed: 50, sight: 200, atkMul: 1,
  damage(e, dmg) {
    return e.fz?.mem.hidden || e.host.time.now < (e.fz?.mem.camoT ?? 0) ? dmg * 0.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const tongue = (K, o = {}) => K.strike({ tele: 0.45, fw: 150, fh: 22, mult: 0.8, knock: 0, recT: 0.7, sound: "swing", onHit: () => ((A.p.body.vx = -e.facing * 440), (A.p.body.vy = -140)), ...o });
    yield* duel(e, A, {
      keep: [50, 110], hide: !0, seen: "wind",
      moves: {
        tongue: { w: (c) => (c.d < 150 && c.ay < 30 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => tongue(K) },
        bite: { w: (c) => (c.d < 34 && c.ay < 20 ? 2.4 : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.3, fw: 18, fh: 12, dash: 120, mult: 0.8, knock: 0.6, recT: 0.5 }) },
        tail: { w: (c) => (c.d < 44 && c.ay < 24 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.4, fw: 34, fh: 18, back: -20, mult: 0.9, knock: 1.4, recT: 0.6 }) },
        camo: {
          w: () => 0.6, cd: [5, 6.5], kind: "ranged",
          *run(K) {
            M.camoT = e.host.time.now + 1400;
            K.A.play("hide"), K.A.sound("magic", 0.2);
            e.host.fx.burst("glow", e.cx, e.cy, 6, 0x80c050);
            const s = Math.random() < 0.5 ? -1 : 1;
            for (let t = 0; t < 0.6; t += DT) (K.A.play("hide"), K.A.walk(s, e.speed * 2), yield 0);
            K.A.face();
            yield 0.3;
          },
        },
      },
      react: { spam: "camo" }, reactCd: [5.5, 7],
      *low(K) { for (let k = 0; k < 3; k++) yield* tongue(K, { tele: k ? 0.36 : 0.45, recT: k < 2 ? 0.15 : 0.8 }); },
    });
  },
});

// ════ 가시 고슴도치 ════ 돌격 — 가시 사이를 읽어라
//   ★가시 부채: 몸을 말아 위쪽 반원으로 가시 여덟 0.5/—/0.6 (0.6배) · 공처럼 굴러 들이받기 0.5/1.0/0.6 · 코 들이밀기 0.32/0.12/0.4
//   ★가시 세우기: 3타 연속이면 0.8초 가시를 세움 — 그때 치면 되받는 피해 · 30%: 굴러가며 가시를 흩뿌림
register("lc_hedgehog", {
  ...X.pxHedgehog, speed: 70, sight: 220, atkMul: 0.9,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && e.host.time.now < (M.spikeT ?? 0)) {
      const p = e.host.player;
      !p.dead && Math.abs(p.cx - e.cx) < 50 && e.hit(0.4, !1, "phys", BLEED(0.05, 1.5), 0.8);
      return dmg * 0.6;
    }
    return e.host.time.now < (M?.curlT ?? 0) ? dmg * 0.6 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const curl = (t) => (M.curlT = e.host.time.now + t * 1000);
    const fan = function* (K) {
      curl(1.2), K.A.stop(1), K.A.tele(0.5);
      yield K.A.once("wind");
      K.A.once("atk"), K.A.sound("shoot", 0.5);
      for (let k = 0; k < 8; k++) K.A.shoot({ sprite: "p_thorn", speed: 200, life: 1.2, radius: 4 }, e.cx, e.cy - 2, -Math.PI + (k / 7) * Math.PI, 0.45, { el: "phys", st: BLEED(0.06, 2), opts: { scale: 0.7 } });
      yield 0.6;
    };
    yield* duel(e, A, {
      keep: [50, 100], seen: "wind", idle: { speed: 18, range: 50 },
      moves: {
        fan: { w: (c) => (c.d < 160 ? 1.8 : 0), cd: [3.5, 4.5], kind: "ranged", run: fan },
        roll: { w: (c) => (c.d < 200 && c.ay < 24 ? 2.2 : 0), cd: [2.6, 3.4], *run(K) { curl(1.6); yield* K.rush({ wind: "wind", run: "roll", tele: 0.5, v: 240, dur: 1, mult: 0.9, knock: 1.2, fw: 18, fh: 16, stun: !1, recT: 0.6 }); M.curlT = 0; } },
        nose: { w: (c) => (c.d < 34 && c.ay < 18 ? 2 : 0), cd: [1.4, 2], run: (K) => K.strike({ tele: 0.32, fw: 18, fh: 12, dash: 100, mult: 0.7, recT: 0.4 }) },
        spikes: {
          w: () => 0, cd: [3.5, 4.5],
          *run(K) {
            K.A.play("wind"), K.A.stop(1), K.A.sound("block", 0.5);
            e.host.fx.burst("spark", e.cx, e.cy - 6, 8, 0xe8d8b0);
            M.spikeT = e.host.time.now + 800;
            yield 0.8;
          },
        },
      },
      react: { spam: "spikes" }, reactCd: [3, 4],
      *low(K) {
        curl(2);
        K.A.face(), K.A.tele(0.5), K.A.play("wind");
        yield 0.5;
        const dir = e.facing;
        K.A.play("roll", 20), K.A.sound("dash", 0.6);
        let hit = !1, z = 0;
        for (let t = 0; t < 1.2; t += DT) {
          e.body.vx = dir * 220;
          if ((z -= DT) <= 0) (z = 0.3), K.A.shoot({ sprite: "p_thorn", speed: 180, life: 1, radius: 4 }, e.cx, e.cy - 4, -Math.PI / 2 + (Math.random() - 0.5) * 1.6, 0.35, { st: BLEED(0.05, 1.5), opts: { scale: 0.7 } });
          !hit && e.playerInRect(e.cx - 12, e.body.y - 18, 24, 18) && ((hit = !0), e.hit(0.8, !0, "phys", void 0, 1.2));
          if (K.A.ground && e.host.world.wallAhead(e.body, dir)) break;
          yield 0;
        }
        M.curlT = 0;
        K.A.stop(1), K.A.play("rec");
        yield 0.8;
      },
    });
  },
});

// ════ [정예] 수관 거미 ════ 사냥꾼 거구 — 거미줄 덫을 피하라
//   ★거미줄 덫: 떨어진 자리에 끈끈한 그물(크게 느려짐) 0.4/—/0.6 · 독 거미줄 세 갈래 0.45/—/0.6 · 뛰어 덮쳐 물기 0.5/착지/0.8 · 물기 0.4/0.12/0.6
//   ★줄 타고 오르기: 위로 실을 쏘아 올라갔다 내 머리 위로 떨어짐 0.5/착지/0.8 · 다리 휘두르기 0.45/0.12/0.6 (양옆)
//   반응 2: 등 뒤엔 다리 · 덫에 걸린 상대엔 곧장 덮치기 · 자세(50%): ★알주머니를 터뜨려 새끼 거미 둘(한 번) + 거미줄이 둘 · 30%: 덫 셋 + 덮치기 → 2초 숨참
register("lc_spider", {
  ...X.pxSpider, speed: 90, sight: 300, atkMul: 1.6, heavy: 0.7,
  *brain(e, A) {
    const M = e.fz.mem;
    const web = (K, o = {}) => K.toss({
      tele: 0.4, wind: "web", atk: "web", sprite: "sl_glob", g: 420, ox: -20, oy: 24, mult: 0.3, sound: "blub", scale: 1.3, foes: !1, n: M.eggs ? 2 : 1, gap: 0.1, spread: 80, recT: 0.6,
      onLand: (x) => {
        const gy = groundY(e, x);
        e.host.fx.burst("glow", x, gy - 4, 8, 0xf0f8ff);
        !e.dead && A.zone(x, gy, 56, 5, 0.02, { el: "phys", st: CHILL(0.7, 1.2), kind: "slime" });
      },
      ...o,
    });
    const pounce = (K, o = {}) => K.pounce({ tele: 0.5, vy: 360, r: 34, mult: 1.3, st: POIS(0.18, 3), knock: 1, recT: 0.8, ...o });
    const slowed = () => (A.p.statuses?.get?.("chill")?.power ?? 0) >= 0.6;
    yield* duel(e, A, {
      keep: [40, 90], seen: "wind", seenSound: "warn", idle: { speed: 20, range: 60 },
      moves: {
        web: { w: (c) => (c.d > 60 && c.d < 260 ? 2 : 0), cd: [4, 5], kind: "ranged", run: (K) => web(K) },
        spray: { w: (c) => (c.d < 200 ? 1.6 : 0), cd: [3.5, 5], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "sl_glob", fan: 3, spread: 0.25, speed: 220, mult: 0.5, el: "poison", st: POIS(0.14, 3), ox: 14, oy: 16, sound: "blub", scale: 0.8, recT: 0.6 }) },
        pounce: { w: (c) => (c.d > 50 && c.d < 200 ? (slowed() ? 4 : 1.6) : 0), cd: [3.5, 5], run: (K) => pounce(K) },
        bite: { w: (c) => (c.d < 50 && c.ay < 24 ? 2.2 : 0), cd: [1.6, 2.2], run: (K) => K.strike({ tele: 0.4, dash: 160, fw: 30, fh: 18, mult: 1.2, st: POIS(0.16, 3), knock: 0.9, fx: "slash", tint: 0xd0ff90, recT: 0.6 }) },
        legs: { w: (c) => (c.d < 60 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.45, fw: 60, fh: 22, back: -60, mult: 1, knock: 1.6, recT: 0.6 }) },
        ceiling: {
          w: (c) => (c.d < 220 ? 1 : 0), cd: [6, 8],
          *run(K) {
            K.A.face(), K.A.tele(0.3), K.A.play("web"), K.A.sound("blub", 0.5);
            yield 0.3;
            const y0 = e.body.y;
            for (let t = 0; t < 0.5; t += DT) (K.A.play("hang"), (e.body.vy = -420), (e.body.vx = (K.A.p.cx - e.cx) * 3), yield 0);
            K.A.tele(0.5, { bar: [K.A.p.cx, 40] });
            for (let t = 0; t < 0.5; t += DT) (K.A.play("hang"), (e.body.vy = 0), (e.body.vx = (K.A.p.cx - e.cx) * 2), yield 0);
            K.A.once("atk");
            for (let t = 0; t < 1 && !(t > 0.1 && K.A.ground); t += DT) (e.body.vy = 560, (e.body.vx = 0), yield 0);
            void y0;
            K.A.shake(2.5), K.A.sound("thud", 0.8), e.host.fx.anim("ring", e.cx, e.body.y - 3, { scale: 1.8, tint: 0xd0ff90 });
            yield* window(e, () => [e.cx - 34, e.body.y - 30, 68, 30], () => e.hit(1.2, !1, "poison", POIS(0.14, 3), 1.2));
            K.A.play("rec");
            yield 0.8;
          },
        },
        lunge: { w: () => 0, cd: [3, 4], run: (K) => pounce(K, { tele: 0.4 }) },
      },
      react: { behind: "legs" },
      posture: {
        at: 0.5,
        *run(K) {
          M.eggs = 1;
          K.A.play("web"), K.A.sound("splat", 0.8), e.host.fx.burst("glow", e.cx, e.cy, 14, 0xf0f8ff);
          yield 0.5;
          yield* K.summon({ id: "lc_larva", n: 2, max: 2, anim: "web", col: 0xd0ff90, tele: 0 });
        },
      },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* web(K, { tele: k ? 0.32 : 0.45, n: 1, recT: 0.1 });
        yield* pounce(K, { recT: 2 });
      },
    });
  },
});

// ════ 까치 도둑 ════ 비행 — 훔친 것을 되찾아라
//   ★낚아채기: 덮쳐 맞으면 골드를 물고 달아남(잡으면 떨어뜨림) 0.35/—/0.6 · 쪼기 0.34/—/0.5 · 반짝이 던지기(눈부심) 0.4/—/0.5
//   ★놀리기: 훔친 채 멀리서 깍깍(일부러 멈춤 — 잡을 틈) · 반응: 붙으면 위로 · 30%: 훔친 게 없으면 미친 듯 쪼기 셋
register("lc_magpie", {
  ...X.pxMagpie, speed: 140, sight: 280, atkMul: 0.6, altCap: 150,
  die(e) {
    e.fz?.mem.loot && e.host.dropGold?.(e.cx, e.cy, 120);
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const peck = (K, o = {}) => K.plunge({ tele: 0.34, v: 360, mult: 0.6, stuckT: 0.5, ...o });
    yield* duel(e, A, {
      fly: !0, get keep() { return M.loot ? [160, 220] : [80, 120]; }, get alt() { return M.loot ? 90 : 70; }, seen: "wind", idle: { rx: 60, speed: 50 },
      moves: {
        snatch: {
          w: (c) => (!M.loot && c.d < 200 ? 2.4 : 0), cd: [3, 4],
          *run(K) {
            let hit = !1;
            yield* K.plunge({ tele: 0.35, v: 400, mult: 0.6, stuckT: 0.6, onHit: () => (hit = !0) });
            hit && ((M.loot = 1), e.host.fx.burst("glow", e.cx, e.cy, 8, 0xffd040), K.A.sound("coin", 0.6), used(e, "stole"));
          },
        },
        peck: { w: (c) => (c.d < 180 ? 1.6 : 0), cd: [2, 2.8], run: (K) => peck(K) },
        glint: { w: (c) => (c.d < 240 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.toss({ tele: 0.4, sprite: "p_orb", g: 400, n: 2, gap: 0.08, spread: 40, mult: 0.25, tint: 0xffd040, scale: 0.5, foes: !1, recT: 0.5, onLand: (x, y) => (e.host.fx.burst("glow", x, y - 4, 6, 0xffd040), Math.hypot(K.A.p.cx - x, K.A.p.body.y - y) < 30 && K.A.blind(0.8)) }) },
        taunt: {
          w: () => (M.loot ? 2 : 0), cd: [3, 4], kind: "ranged",
          *run(K) {
            K.A.play("idle"), K.A.sound("warn", 0.4), K.A.face();
            for (let t = 0; t < 1.2; t += DT) (e.body.vx *= 0.85, e.body.vy *= 0.85, yield 0);
            (M.tauntN = (M.tauntN ?? 0) + 1) >= 3 && ((M.loot = 0), (M.tauntN = 0));
          },
        },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) {
        if (M.loot) return void (yield 0.1);
        for (let k = 0; k < 3; k++) yield* peck(K, { tele: k ? 0.34 : 0.45, stuckT: k < 2 ? 0.15 : 0.8 });
      },
    });
  },
});

// ════ 최면 나비 ════ 지원(비행) — 가루를 피하라
//   ★최면 가루: 둘레에 0.5 예고 뒤 퍼져 닿으면 눈앞이 어지럽고 느려짐 · 날개 가루 탄 셋 0.45/—/0.5 · ★꿈결 날갯짓: 동료를 조금 고치고 3초 빠르게
//   스치기 0.34/0.5/0.4 · 반응: 붙으면 가루 · 30%: 커다란 가루 구름 0.7 → 1.5초 쉼
register("lc_butterfly", {
  ...X.pxButterfly, speed: 60, sight: 240, atkMul: 0.6, altCap: 120,
  *brain(e, A) {
    const dust = function* (K, r = 100, tl = 0.5) {
      K.A.tele(tl);
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), e.body.vx *= 0.8, e.body.vy *= 0.8, Math.random() < 0.3 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * r, e.cy + (Math.random() - 0.5) * r * 0.6, 1, 0xf0d8ff), yield 0);
      K.A.once("atk"), K.A.sound("magic", 0.4);
      e.host.fx.anim("ring", e.cx, e.cy, { scale: r / 42, tint: 0xd8a0ff }), e.host.fx.burst("glow", e.cx, e.cy + 10, 12, 0xf0d8ff);
      yield* window(e, () => [e.cx - r, e.cy - r * 0.7, r * 2, r * 1.4], () => (K.A.blind(1.4), K.A.afflict(CHILL(0.5, 1.5)), e.hit(0.3, !1, "arcane", void 0, 0)));
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [60, 100], alt: 50, seen: "wind", idle: { rx: 40, ry: 14, speed: 30 },
      moves: {
        dust: { w: (c) => (c.d < 110 ? 2.2 : 0), cd: [3.5, 5], run: (K) => dust(K) },
        motes: { w: (c) => (c.d < 240 ? 1.6 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_spore", n: 3, gaps: [0.18], speed: 160, mult: 0.35, el: "arcane", tint: 0xd8a0ff, scale: 0.6, recT: 0.5 }) },
        dream: {
          w: () => (allies(e, 180).some((q) => !q.fz?.mem.dreamT || e.host.time.now > q.fz.mem.dreamT) ? 1.4 : 0), cd: [6, 8], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 0.6, anim: "wind", col: 0xd8a0ff }))) return;
            K.A.sound("buff", 0.5);
            for (const q of allies(e, 180)) q.fz && ((q.fz.mem.dreamT = e.host.time.now + 2000), (q._rallyT = 3), (q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.1)), e.host.fx.burst("glow", q.cx, q.cy, 8, 0xd8a0ff));
          },
        },
        graze: { w: (c) => (c.d < 160 ? 1 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.34, v: 260, mult: 0.5, el: "arcane" }) },
      },
      react: { close: "dust" }, closeD: 40, reactCd: [3.5, 4.5],
      *low(K) {
        yield* dust(K, 150, 0.7);
        yield 1.5;
      },
    });
  },
});

// ════ 아기새 떼 ════ 무리 — 하나씩 걷어내라
//   쪼기 0.3/0.12/0.4 · 깡충 뛰어 쪼기 0.34/착지/0.4 · ★짹짹 부르기: 맞으면 엄마를 부름(근처 어미가 있으면 빨라짐) · 30%: 날갯짓하며 도망
register("lc_chick", {
  ...X.pxChicks, speed: 90, sight: 200, atkMul: 0.5,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [0, 22], seen: "wind", idle: { speed: 0, range: 0 },
      moves: {
        peck: { w: (c) => (c.d < 30 && c.ay < 16 ? 2.6 : 0), cd: [1, 1.5], run: (K) => K.strike({ tele: 0.3, dash: 100, fw: 18, fh: 12, mult: 0.45, knock: 0.3, recT: 0.4 }) },
        hop: { w: (c) => (c.d > 20 && c.d < 120 ? 1.6 : 0), cd: [1.8, 2.6], run: (K) => K.pounce({ tele: 0.34, vy: 240, r: 16, mult: 0.45, recT: 0.4 }) },
        cheep: {
          w: () => 0, cd: [4, 5], kind: "ranged",
          *run(K) {
            K.A.play("wind"), K.A.sound("warn", 0.3);
            for (const q of allies(e, 300)) q.def.id === "lc_mother" && ((q._rallyT = 3), e.host.fx.burst("glow", q.cx, q.cy, 4, 0xf8d050));
            yield 0.4;
          },
        },
      },
      react: { spam: "cheep" }, reactCd: [3, 4],
      *low(K) {
        for (let t = 0; t < 1.2; t += DT) (K.A.play("move"), K.A.walk(-dirTo(K.A), e.speed * 1.4), yield 0);
      },
    });
  },
});

// ════ [정예] 거대 어미새 ════ 비행 거구 — 바람을 읽어라
//   깃털 탄막 다섯 0.45/—/0.6 · ★날개 돌풍: 멀리 밀어냄(구르면 버팀) 0.45/0.7/0.6 · 발톱 급강하 0.5/—/1.0 (출혈) · 아기새 부르기 0.8 끊김
//   ★둥지 낚아채기: 낚아 둥지(높이) 쪽으로 데려가 떨어뜨림 0.55/0.14 · 스치기 날갯짓 0.4/0.6/0.5
//   반응 2: 붙으면 돌풍 · 시전엔 깃털 · 자세(50%): ★분노 — 깃털이 두 줄, 돌풍 뒤 바로 급강하 · 30%: 깃털 비(하늘에서 셋 줄) → 2초 내려앉음
register("lc_mother", {
  ...X.pxMother, speed: 120, sight: 330, atkMul: 1.6, altCap: 150,
  *brain(e, A) {
    const M = e.fz.mem;
    const feathers = (K, o = {}) => K.volley({ tele: 0.45, wind: "wind", atk: "volley", sprite: "p_thorn", fan: 5, spread: 0.2, speed: 240, mult: 0.55, el: "wind", ox: 20, oy: 26, sound: "shoot", scale: 0.9, recT: 0.6, ...o });
    const dive = (K, o = {}) => K.plunge({ tele: 0.5, v: 380, mult: 1.3, st: BLEED(0.12, 2.5), stuckT: 1, ...o });
    const blow = function* (K) {
      K.A.face(), K.A.tele(0.45);
      yield K.A.once("gust") * 0.5;
      K.A.sound("dash", 0.6);
      yield* gust(e, K.A, { dur: 0.7, len: 240, h: 90 });
      yield 0.6;
      M.angry && (yield* dive(K, { tele: 0.36 }));
    };
    yield* duel(e, A, {
      fly: !0, keep: [100, 140], alt: 90, seen: "call", seenSound: "bossRoar", idle: { rx: 70 },
      moves: {
        feathers: { w: (c) => (c.d < 280 ? 2 : 0), cd: [3, 4], kind: "ranged", *run(K) { yield* feathers(K, M.angry ? { recT: 0.1 } : {}); M.angry && (yield* feathers(K, { tele: 0.34, spread: 0.12 })); } },
        gust: { w: (c) => (c.d < 220 ? 1.4 : 0), cd: [5, 7], run: blow },
        dive: { w: (c) => (c.d < 220 ? 1.8 : 0), cd: [3.5, 5], run: (K) => dive(K) },
        call: { w: () => 1, cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "call", col: 0xf8d050 }))) return; yield* K.summon({ id: "lc_chick", n: 1, max: 2, anim: "call", col: 0xf8d050, dy: -20, tele: 0 }); } },
        nest: {
          w: (c) => (c.d < 200 ? 1 : 0), cd: [7, 9],
          *run(K) {
            K.A.face(), K.A.tele(0.55);
            for (let t = 0; t < 0.55; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, K.A.play("wind"), yield 0);
            K.A.once("atk"), K.A.sound("dash", 0.5);
            const p = K.A.p, dx = p.cx - e.cx, dy = p.body.y - 14 - e.body.y, L = Math.hypot(dx, dy) || 1;
            let got = !1;
            for (let t = 0; t < 0.6 && !got; t += DT) (e.body.vx = (dx / L) * 400, e.body.vy = (dy / L) * 400, (got = e.playerInRect(e.cx - 14, e.body.y - 20, 28, 30) && !(p.iframes > 0) && !p.dead), yield 0);
            if (!got) return void (K.A.play("move"), yield 0.8);
            used(e, "nestHit");
            for (let t = 0; t < 0.7 && !p.dead; t += DT) (e.body.vx = -e.facing * 120, e.body.vy = -150, (p.body.x = e.cx - p.body.w / 2), (p.body.y = e.body.y + 26), (p.body.vx = p.body.vy = 0), yield 0);
            p.body.vy = 100;
            e.hit(0.6, !1, "phys", BLEED(0.08, 2), 0.3);
            yield 0.6;
          },
        },
        graze: { w: (c) => (c.d < 200 ? 1.2 : 0), cd: [3, 4], run: (K) => K.strafe({ tele: 0.4, v: 330, mult: 1 }) },
      },
      react: { close: "gust", cast: "feathers" }, closeD: 40, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.angry = 1; K.A.play("call"), K.A.sound("bossRoar", 0.6); e.host.fx.burst("glow", e.cx, e.cy, 12, 0xf8d050); yield 0.9; } },
      *low(K) {
        for (let k = 0; k < 3; k++) {
          const x0 = K.A.p.cx + (k - 1) * 60, gy = groundY(e, x0);
          K.A.tele(0.5, { bar: [x0, 30] }), K.A.play("volley");
          for (let t = 0; t < 0.5; t += DT) (Math.random() < 0.4 && e.host.fx.burst("dust", x0 + (Math.random() - 0.5) * 30, gy - 3, 1, 0xf0fff0), yield 0);
          for (let j = 0; j < 4; j++) K.A.shoot({ sprite: "p_thorn", speed: 320, life: 1.4, radius: 4 }, x0 - 18 + j * 12, gy - 220, Math.PI / 2, 0.45, { el: "wind" });
          K.A.sound("shoot", 0.5);
          yield 0.2;
        }
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = Math.min(200, e.body.vy + 20)), yield 0);
      },
    });
  },
});

// ════ 호박 정령 ════ 원거리(비행) — 끈적임을 피하라
//   수액 덩이 0.45/—/0.6 (맞으면 잠깐 굳음 · 떨어진 자리 끈끈) · ★호박 가두기: 내 둘레에 0.6 빛나다 굳는 호박 틀(구르면 빠짐) · 수액 비 0.5/—/0.6 (작은 셋)
//   ★굳은 몸: 맞을 때마다 단단해져(최대 0.6배) 잠시 뒤 풀림 · 반응: 붙으면 뒤로 · 30%: 수액 덩이 셋 연달아
register("lc_amber", {
  ...X.pxAmber, speed: 50, sight: 260, atkMul: 0.8, altCap: 110,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (!M) return dmg;
    const now = e.host.time.now;
    M.hard = now - (M.hardAt ?? 0) > 1500 ? 0 : M.hard ?? 0;
    const k = 1 - Math.min(0.4, M.hard * 0.1);
    M.hard++, (M.hardAt = now);
    return dmg * k;
  },
  *brain(e, A) {
    const resin = (K, o = {}) => K.toss({
      tele: 0.45, sprite: "sl_glob", g: 420, ox: 8, oy: 22, mult: 0.6, el: "earth", st: STUN(0.6), sound: "blub", scale: 1.2, foes: !1, recT: 0.6,
      onLand: (x) => {
        const gy = groundY(e, x);
        e.host.fx.burst("glow", x, gy - 4, 8, 0xf0a028);
        !e.dead && A.zone(x, gy, 40, 3.5, 0.02, { el: "earth", st: CHILL(0.6, 1), kind: "sand" });
      },
      ...o,
    });
    yield* duel(e, A, {
      fly: !0, keep: [110, 160], alt: 60, seen: "wind", idle: { rx: 24, ry: 8, speed: 18 },
      moves: {
        resin: { w: (c) => (c.d < 240 ? 2.2 : 0), cd: [2.4, 3.4], kind: "ranged", run: (K) => resin(K) },
        trap: {
          w: (c) => (c.d < 220 ? 1.4 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            const p = K.A.p, x = p.cx, y = p.body.y;
            K.A.tele(0.6), K.A.play("wind");
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.5 && e.host.fx.burst("glow", x + Math.cos(t * 20) * 22, y - 18 + Math.sin(t * 20) * 22, 1, 0xf0a028), yield 0);
            K.A.once("atk"), K.A.sound("block", 0.5), e.host.fx.anim("ring", x, y - 16, { scale: 1.2, tint: 0xf0a028 });
            yield* window(e, () => [x - 18, y - 36, 36, 36], () => e.hit(0.4, !1, "earth", STUN(1), 0));
            yield 0.6;
          },
        },
        rain: { w: (c) => (c.d < 200 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => resin(K, { tele: 0.5, n: 3, gap: 0.08, spread: 70, mult: 0.35, scale: 0.7, st: void 0 }) },
      },
      react: { close: "hopBack" }, closeD: 50,
      *low(K) { for (let k = 0; k < 3; k++) yield* resin(K, { tele: k ? 0.36 : 0.5, recT: k < 2 ? 0.1 : 0.6 }); },
    });
  },
});

// ════ 나뭇잎 요정 궁수 ════ 원거리 — 거리 좁히기
//   덩굴 화살 0.45/—/0.5 · ★높이 쏘기: 하늘로 셋을 쏘아 0.8초 뒤 내 자리에 떨어짐 · 세 발 연사 0.4/—/0.6
//   ★덩굴 덫 화살: 맞은 자리에서 덩굴이 솟아 묶음 0.5/—/0.6 · 반응: 붙으면 뒤로 깡충 · 30%: 나무 위로 뛰어올라 연사
register("lc_archer", {
  ...X.pxArcher, speed: 90, sight: 300, atkMul: 0.9,
  *brain(e, A) {
    const shot = (K, o = {}) => K.volley({ tele: 0.45, sprite: "p_arrow", speed: 320, mult: 0.75, ox: 12, oy: 22, sound: "bow", recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [120, 200], seen: "wind", idle: { speed: 20 },
      moves: {
        shot: { w: (c) => (c.d < 300 && c.ay < 120 ? 2.2 : 0), cd: [1.8, 2.6], kind: "ranged", run: (K) => shot(K) },
        triple: { w: (c) => (c.d < 280 && c.ay < 80 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => shot(K, { tele: 0.4, n: 3, gaps: [0.16], jitter: 0, mult: 0.45, recT: 0.6 }) },
        rain: {
          w: (c) => (c.d > 80 && c.d < 280 ? 1.4 : 0), cd: [4.5, 6], kind: "ranged",
          *run(K) {
            K.A.face(), K.A.tele(0.45), K.A.play("wind");
            yield 0.45;
            K.A.once("atk"), K.A.sound("bow", 0.6);
            const xs = [-24, 0, 24].map((d) => K.A.p.cx + d);
            for (const x of xs) e.host.fx.anim("ring", x, groundY(e, x) - 3, { scale: 0.6, tint: 0xc8f090 });
            yield 0.8;
            for (const x of xs) K.A.shoot({ sprite: "p_arrow", speed: 380, life: 1, radius: 4 }, x, groundY(e, x) - 220, Math.PI / 2, 0.5);
            yield 0.4;
          },
        },
        vine: {
          w: (c) => (c.d < 260 ? 1 : 0), cd: [5, 6.5], kind: "ranged",
          run: (K) => shot(K, { tele: 0.5, mult: 0.4, st: STUN(0.7), tint: 0x80c050, recT: 0.6 }),
        },
      },
      react: { close: "hopBack" }, closeD: 60,
      *low(K) {
        K.A.face(), hop(e, -e.facing, 120, 420);
        yield* land(e, K.A);
        for (let k = 0; k < 4; k++) yield* shot(K, { tele: k ? 0.32 : 0.45, recT: 0.08 });
        yield 0.6;
      },
    });
  },
});

// ════ 딱따구리 기사 ════ 근접 — 연타의 끝을 읽어라
//   ★송곳 연타: 쪼기 네 번 + 끝에 세게 한 번 0.4/0.11×5/0.7 · 부리 찌르기 돌진 0.45/—/0.6 · 나무 두드려 가지 떨구기 0.5 (머리 위)
//   ★부리 박힘: 찌르기가 빗나가 벽에 박히면 1.2초 빠지지 않음 · 반응: 등 뒤엔 날개 치기 · 30%: 연타가 일곱 번
register("lc_woodpecker", {
  ...X.pxWoodpecker, speed: 80, sight: 230, atkMul: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const flurry = function* (K, n = 5) {
      K.A.face(), K.A.stop(1), K.A.tele(0.4);
      yield K.A.once("wind");
      K.A.play("atk");
      for (let k = 0; k < n; k++) {
        const last = k === n - 1;
        e.body.vx = e.facing * 50;
        yield* window(e, () => [e.facing > 0 ? e.cx : e.cx - 26, e.body.y - 16, 26, 16], () => (e.hit(last ? 0.9 : 0.35, !0, "phys", void 0, last ? 1.2 : 0.15), K.A.burst("chunk", 22, -14, 2, 0x7a5434)), 0.06);
        K.A.sound("punch", 0.25);
        yield last ? 0.05 : 0.05;
      }
      K.A.play("rec");
      yield 0.7;
    };
    yield* duel(e, A, {
      keep: [0, 30], seen: "wind", seenSound: "warn", idle: { speed: 20 },
      moves: {
        flurry: { w: (c) => (c.d < 40 && c.ay < 24 ? 2.4 : 0), cd: [2, 2.8], run: (K) => flurry(K, M.seven ? 7 : 5) },
        lunge: {
          w: (c) => (c.d > 50 && c.d < 180 && c.ay < 24 ? 1.6 : 0), cd: [3, 4],
          *run(K) {
            const r = yield* K.rush({ tele: 0.45, v: 320, dur: 0.6, mult: 1, knock: 1, fw: 24, fh: 14, stunAnim: "hurt", stunT: 1.2, recT: 0.6 });
            r === "wall" && used(e, "stuckBeak");
          },
        },
        branch: {
          w: (c) => (c.d < 160 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            const x = K.A.p.cx, cy = K.A.p.body.y - 150;
            K.A.face(), K.A.tele(0.5, { bar: [x, 40] }), K.A.play("atk", 22), K.A.sound("punch", 0.5);
            for (let t = 0; t < 0.5; t += DT) (Math.random() < 0.4 && e.host.fx.burst("chunk", x + (Math.random() - 0.5) * 30, cy, 1, 0x7a5434), yield 0);
            K.A.shoot({ sprite: "p_bigrock", speed: 30, gravity: 900, life: 1.4, radius: 7 }, x, cy, Math.PI / 2, 0.7, { opts: { tint: 0x7a5434 } });
            K.A.play("rec");
            yield 0.6;
          },
        },
        wing: { w: () => 0, cd: [1.8, 2.6], run: (K) => K.strike({ tele: 0.36, fw: 26, fh: 22, back: -20, mult: 0.6, knock: 1.6, recT: 0.4 }) },
      },
      react: { behind: "wing" },
      *low(K) { M.seven = 1; yield* flurry(K, 7); },
    });
  },
});

// ════ [정예] 고목 수호 정령 ════ 버티기 거구 — 뿌리를 읽어라
//   가지 팔 내려치기 0.65/0.1/1.0 (넓게) · ★뿌리 셋: 내 발밑을 따라 0.45씩 솟음 · ★잎 폭풍: 2초 사방 잎 + 밀어냄 (가까울수록 셈)
//   가지 휘두르기 0.5/0.12/0.8 · 도토리 떨구기(머리 위 넷) 0.6 · 뿌리 휘감기: 앞 땅에서 뿌리가 감아 묶음 0.55/0.12
//   반응 2: 등 뒤엔 휘두르기 · 3타 연속이면 뿌리 휘감기 · 자세(50%): ★꽃이 피어 매초 조금씩 회복(맞으면 1초 멈춤) · 30%: 폭풍 + 뿌리 → 2초 숨참
register("lc_guardian", {
  ...X.pxGuardian, speed: 34, sight: 300, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const roots = function* (K) {
      K.A.face(), K.A.stop(1);
      yield K.A.once("roots") * 0.5;
      for (let k = 0; k < 3; k++) {
        const x = K.A.p.cx + (K.A.p.body.vx ?? 0) * 0.2, gy = groundY(e, x);
        K.A.tele(0.45, { bar: [x, 34] });
        for (let t = 0; t < 0.45; t += DT) (Math.random() < 0.4 && e.host.fx.burst("chunk", x + (Math.random() - 0.5) * 16, gy - 1, 1, 0x5a3e28), yield 0);
        e.host.fx.burst("chunk", x, gy - 6, 8, 0x5a3e28), e.host.fx.anim("ring", x, gy - 4, { scale: 1.2, tint: 0xc8f090 });
        K.A.sound("punch", 0.5);
        yield* window(e, () => [x - 14, gy - 40, 28, 40], () => (e.hit(1, !0, "earth", void 0, 0.4), (K.A.p.body.vy = -420)));
        yield 0.12;
      }
      K.A.play("rec");
      yield 0.6;
    };
    const storm = function* (K) {
      K.A.stop(1), K.A.tele(0.6);
      for (let t = 0; t < 0.6; t += DT) (K.A.play("storm"), yield 0);
      K.A.sound("magic", 0.6);
      for (let t = 0, k = 0; t < 2; t += DT) {
        if (t > k * 0.25) {
          k++;
          for (let j = 0; j < 3; j++) K.A.shoot({ sprite: "p_thorn", speed: 180, life: 1.4, radius: 4 }, e.cx, e.cy - 10, k * 0.9 + j * 2.1, 0.4, { el: "wind", opts: { scale: 0.8 } });
        }
        const p = K.A.p;
        Math.abs(K.A.dx) < 160 && !(p.iframes > 0) && (p.body.vx += Math.sign(K.A.dx) * 300 * DT);
        yield 0;
      }
      K.A.play("rec");
      yield 0.8;
    };
    yield* duel(e, A, {
      keep: [30, 60], seen: "roots", seenSound: "bossRoar", idle: { speed: 10, range: 30 },
      moves: {
        whip: { w: (c) => (c.d < 80 && c.ay < 50 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => K.area({ tele: 0.65, r: 64, fwd: 30, h: 34, mult: 1.5, shake: 3, tint: 0xd8f0a0, dust: 0x6a4a30, recT: 1 }) },
        roots: { w: (c) => (c.d < 260 ? 1.8 : 0), cd: [4.5, 6], run: roots },
        storm: { w: (c) => (c.d < 200 ? 1.2 : 0), cd: [7, 9], run: storm },
        swing: { w: (c) => (c.d < 70 && c.ay < 40 ? 1.8 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.5, fw: 60, fh: 34, back: -10, mult: 1.2, knock: 1.8, fx: "heavy", tint: 0xd8f0a0, recT: 0.8 }) },
        acorns: {
          w: (c) => (c.d < 200 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.stop(1), K.A.tele(0.6), K.A.play("roots");
            const xs = [-45, -15, 15, 45].map((d) => K.A.p.cx + d);
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.4 && e.host.fx.burst("dust", xs[Math.floor(Math.random() * 4)], K.A.p.body.y - 160, 1, 0x7a5434), yield 0);
            for (const x of xs) (K.A.shoot({ sprite: "p_rock", speed: 30, gravity: 900, life: 1.4, radius: 5 }, x, K.A.p.body.y - 160, Math.PI / 2, 0.5, { opts: { tint: 0x9a6a30 } }), yield 0.1);
            yield 0.6;
          },
        },
        bind: { w: () => 0, cd: [4, 5], run: (K) => K.spike({ tele: 0.55, wind: "roots", h: 30, w: 20, mult: 0.7, st: STUN(0.6), col: [0x1a120a, 0x3e5a20, 0x6a8a3a, 0xa8d070], tell: "chunk", tellC: 0x5a3e28, recT: 0.6 }) },
      },
      react: { behind: "swing", spam: "bind" }, reactCd: [3, 4],
      posture: {
        at: 0.5,
        *run(K) {
          M.bloom = 1;
          K.A.play("storm"), K.A.sound("buff", 0.8), e.host.fx.burst("glow", e.cx, e.cy - 20, 16, 0xffc0e0);
          const ev = e.host.time.addEvent({ delay: 1000, loop: !0, callback: () => (e.dead || !e.host.world ? ev.remove() : e.sinceHit > 1 && ((e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.01)), e.host.fx.burst("glow", e.cx, e.cy - 20, 2, 0xffc0e0))) });
          yield 0.9;
        },
      },
      *low(K) {
        yield* storm(K);
        yield* roots(K);
        K.A.play("rec");
        yield 2;
      },
    });
  },
});
