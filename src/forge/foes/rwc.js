// 웹크로프트 몬스터 12종 행동 (그림은 px_wc.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_wc.js";
import { DT, POIS, STUN, CHILL, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const SC = 0xe8e8f4, DC = 0xb8e8ff, VC = 0x90d060;
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 거미줄 덩이: 맞으면 느려지고, 떨어진 자리에 끈적이 웅덩이
const web = (K, o = {}) => K.toss({ tele: 0.45, sprite: "sl_glob", g: 420, mult: 0.3, st: CHILL(0.5, 1.6), tint: SC, scale: 0.7, recT: 0.5, onLand: (x, y) => K.A.zone(x, y, o.r ?? 30, o.zt ?? 3, 0.02, { el: "phys", st: CHILL(0.5, 1), kind: "slime" }), ...o });
// 실로 감기 (구르면 빠져나감)
function* bind(e, K, o = {}) {
  used(e, o.tag ?? "bindHit");
  let z = 0;
  for (let t = 0; t < (o.dur ?? 1) && !K.A.p.dead; t += DT) {
    if (K.A.p.iframes > 0 && t > 0.2) break;
    K.A.p.body.vx = 0, o.lift && ((K.A.p.body.x = e.cx + e.facing * 22 - K.A.p.body.w / 2), (K.A.p.body.y = e.body.y - o.lift), (K.A.p.body.vy = 0));
    Math.random() < 0.3 && e.host.fx.burst("glow", K.A.p.cx, K.A.p.cy, 1, SC);
    (z -= DT) <= 0 && ((z = 0.35), e.hit(o.tick ?? 0.25, !1, "phys", o.st, 0));
    yield 0;
  }
  o.throw && ((K.A.p.body.vx = e.facing * 380), (K.A.p.body.vy = -240));
}

// ════ 깡충거미 ════ 빠른 근접 — 웅크리면 옆으로
//   ★웅크렸다 훌쩍 덮치기: 0.45 → 높게 뛰어 덮침 (독) · 물고 뒤로 튀기 0.35 · ★실 타고 위로: 내 머리 위로 실을 쏘고 매달렸다(0.5) 내리꽂힘 · 거미줄 뱉기 0.4
//   반응: 붙으면 물고 튀기 · 30%: 덮치기 셋
register("wc_jumper", {
  ...X.pxJumper, speed: 66, sight: 220, atkMul: 0.9,
  *brain(e, A) {
    const leap = (K, o = {}) => K.pounce({ tele: 0.45, vy: 380, r: 26, mult: 0.8, st: POIS(0.04, 1.5), knock: 0.4, recT: 0.6, ...o });
    const bite = function* (K) { yield* K.strike({ tele: 0.35, fw: 26, fh: 20, mult: 0.6, st: POIS(0.04, 1.5), knock: 0.6, recT: 0.05 }); for (let t = 0; t < 0.25; t += DT) (e.body.vx = -e.facing * 260, (e.body.vy = Math.min(e.body.vy, -120)), yield 0); yield 0.4; };
    yield* duel(e, A, {
      keep: [50, 100], seen: "wind", idle: { speed: 20, range: 60 },
      moves: {
        leap: { w: (c) => (c.d > 40 && c.d < 180 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => leap(K) },
        bite: { w: (c) => (c.d < 36 && c.ay < 20 ? 1.8 : 0), cd: [2, 2.8], run: bite },
        drop: {
          w: (c) => (c.d < 160 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.play("wind"), K.A.sound("shoot", 0.4);
            const x0 = K.A.p.cx, top = K.A.p.body.y - 110;
            for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(x0, top, 260), yield 0);
            e.body.vx = 0, e.body.vy = 0;
            const x = K.A.p.cx;
            K.A.tele(0.5, { bar: [x, 28] });
            for (let t = 0; t < 0.5; t += DT) (K.A.flyTo(x, top, 140), yield 0);
            yield* K.plunge({ tele: 0, v: 420, mult: 0.9, st: POIS(0.04, 1.5), stuckT: 0.6 });
          },
        },
        spit: { w: (c) => (c.d > 60 && c.d < 220 ? 1 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => web(K, { tele: 0.4 }) },
      },
      react: { close: "bite" }, closeD: 30, reactCd: [3, 4],
      *low(K) { for (let k = 0; k < 3; k++) (e.facing = dirTo(K.A)), yield* leap(K, { tele: k ? 0.35 : 0.45, recT: k < 2 ? 0.1 : 0.7 }); },
    });
  },
});

// ════ 고치 망자 ════ 느린 근접 — 입이 벌어지면 굴러라
//   뼈 손 할퀴기 둘 0.45/0.35 · ★거미줄 토하기: 입을 벌림(0.55) → 앞으로 길게 (묶임 1초) · 비틀 들이받기 0.5 · ★고치 터짐: 체력 30%에 고치가 찢겨 거미 새끼 둘
//   반응: 3타 연속이면 들이받기
register("wc_husk", {
  ...X.pxHusk, speed: 30, sight: 220, atkMul: 1,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [30, 60], seen: "spit", idle: { speed: 10, range: 40 },
      moves: {
        claws: { w: (c) => (c.d < 50 && c.ay < 30 ? 2.2 : 0), cd: [2.2, 3], *run(K) { yield* K.strike({ tele: 0.45, fw: 32, fh: 30, mult: 0.6, knock: 0.1, fx: "slash", tint: SC, recT: 0.08 }); yield* K.strike({ tele: 0.35, fw: 32, fh: 30, mult: 0.7, knock: 1.1, fx: "slash", tint: SC, recT: 0.6 }); } },
        vomit: {
          w: (c) => (c.d < 140 && c.ay < 30 ? 1.8 : 0), cd: [4, 5], kind: "ranged",
          *run(K) { const hit = yield* K.strike({ tele: 0.55, wind: "spit", atk: "spit", fw: 140, fh: 22, mult: 0.3, st: CHILL(0.6, 1.5), knock: 0, tint: SC, recT: 0.05 }); hit && (yield* bind(e, K, { dur: 1, tick: 0.2 })); yield 0.6; },
        },
        butt: { w: (c) => (c.d < 80 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.5, v: 180, dur: 0.6, mult: 0.8, knock: 1.4, fw: 24, fh: 30, stun: !1, recT: 0.7 }) },
      },
      react: { spam: "butt" }, reactCd: [5, 6.5],
      *low(K) { K.A.play("hurt"), K.A.sound("splat", 0.8), e.host.fx.burst("glow", e.cx, e.cy, 10, SC); yield 0.4; yield* K.summon({ id: "wc_jumper", n: 2, max: 3, dx: 30, col: SC, tele: 0 }); yield 0.5; },
    });
  },
});

// ════ 매달린 번데기 ════ 매복(천장) — 밑을 지날 땐 서두르지 마라
//   ★실 타고 툭 떨어져 물기: 바로 아래면 흔들림(0.4) → 떨어져 문다 → 올라감 · 거미줄 뱉기 0.45 · ★흔들어 그네 차기: 크게 흔들려(0.5) 옆으로 걷어참 · 독 방울 떨구기 0.4
//   30%: 실이 끊겨 땅에서 마구 물기
register("wc_pupa", {
  ...X.pxPupa, speed: 40, sight: 240, atkMul: 0.9,
  *brain(e, A) {
    const M = e.fz.mem;
    const top = () => e._hy ?? e.homeY ?? e.body.y;
    const up = function* (K) { for (let t = 0; t < 1 && Math.abs(top() - e.body.y) > 3; t += DT) (K.A.flyTo(e.cx, top(), 90), yield 0); };
    yield* duel(e, A, {
      fly: !0, keep: [0, 40], get alt() { return M.cut ? 0 : Math.max(20, A.p.body.y - top()); }, seen: "wind", idle: { rx: 6, ry: 4, speed: 10 },
      moves: {
        drop: {
          w: (c) => (!M.cut && c.d < 30 && A.dy > 8 && A.dy < 160 ? 3 : 0), cd: [2, 2.8],
          *run(K) {
            K.A.tele(0.4, { bar: [e.cx, 24] });
            for (let t = 0; t < 0.4; t += DT) (e.body.x += Math.sin(t * 60) * 0.6, yield 0);
            const ty = K.A.p.body.y - 12;
            for (let t = 0; t < 1 && e.body.y < ty; t += DT) (e.body.vy = 380, (e.body.vx = 0), yield 0);
            e.body.vy = 0, K.A.once("atk"), K.A.sound("bite", 0.6);
            yield* window(e, () => [e.cx - 12, e.body.y - 6, 24, 26], () => e.hit(0.9, !0, "poison", POIS(0.06, 2), 0.3));
            yield 0.5;
            yield* up(K);
          },
        },
        spit: { w: (c) => (c.d < 220 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => web(K) },
        swing: {
          w: (c) => (!M.cut && c.d < 90 && A.dy > -10 && A.dy < 80 ? 1.4 : 0), cd: [4, 5],
          *run(K) {
            const d = dirTo(K.A), x0 = e.cx;
            K.A.tele(0.5);
            for (let t = 0; t < 0.5; t += DT) (e.body.vx = -d * 80, yield 0);
            K.A.once("atk"), K.A.sound("swing", 0.6);
            let hit = !1;
            for (let t = 0; t < 0.45; t += DT) (e.body.vx = d * 320, e.body.vy = 40, !hit && e.playerInRect(e.cx - 16, e.body.y - 10, 32, 30) && ((hit = !0), e.hit(0.8, !1, "phys", void 0, 1.6)), yield 0);
            e.body.vx = 0;
            for (let t = 0; t < 0.6 && Math.abs(e.cx - x0) > 3; t += DT) (K.A.flyTo(x0, top(), 100), yield 0);
          },
        },
        drip: { w: (c) => (!M.cut && c.d < 60 ? 1 : 0), cd: [3.5, 4.5], kind: "ranged", *run(K) { K.A.tele(0.4), K.A.play("wind"); yield 0.4; K.A.shoot({ sprite: "sl_glob", speed: 0, gravity: 500, life: 2, radius: 5 }, e.cx, e.cy + 8, Math.PI / 2, 0.5, { el: "poison", st: POIS(0.05, 2), opts: { tint: VC, onDone: (pr) => A.zone(pr.x, pr.y, 26, 3, 0.04, { el: "poison", st: POIS(0.03, 1), kind: "slime" }) } }); yield 0.5; } },
        gnaw: { w: (c) => (M.cut && c.d < 36 ? 2.4 : 0), cd: [1.2, 1.8], run: (K) => K.strike({ tele: 0.3, fw: 24, fh: 20, mult: 0.6, st: POIS(0.03, 1), knock: 0.6, recT: 0.4 }) },
      },
      *low(K) { M.cut = 1; K.A.sound("splat", 0.6), K.A.play("hurt"); for (let t = 0; t < 1 && !e.body.blocked?.down; t += DT) (e.body.vy = 300, yield 0); yield 0.5; },
    });
  },
});

// ════ [정예] 드라이더 기사 ════ 기병 — 창끝과 다리를 같이 봐라
//   ★실 감은 창 꿰뚫기: 0.55 → 길게 (출혈) · 여덟 다리 일직선 돌진 0.7 · ★뒤로 높이 뛰며 그물: 0.45 → 뒤로 뛰고 공중에서 넓은 거미줄 그물 · 앞다리 내려찍기 0.6 (둘레)
//   깡충거미 부르기 0.9 끊김 · 창 휘두르기(뒤) 0.4
//   반응 2: 등 뒤엔 창 휘두르기 · 붙으면 그물 뛰기 · 자세(50%): ★투구가 깨져 꿰뚫기가 둘, 돌진 뒤 내려찍기 · 30%: 그물 → 돌진 → 꿰뚫기 → 2초 숨참
register("wc_drider", {
  ...X.pxDrider, speed: 62, sight: 340, atkMul: 1.9, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const lance = (K, o = {}) => K.strike({ tele: 0.55, fw: 80, fh: 18, y: 10, dash: 120, mult: 1.3, st: BLEED(0.06, 2), knock: 1.4, fx: "slash", tint: SC, recT: 0.8, ...o });
    const stomp = (K, o = {}) => K.area({ wind: "rear", tele: 0.6, r: 60, h: 30, mult: 1.2, st: STUN(0.4), shake: 3, tint: SC, dust: 0x807060, recT: 0.9, ...o });
    const net = function* (K, o = {}) {
      K.A.face(), K.A.tele(o.tele ?? 0.45), K.A.play("wind");
      yield o.tele ?? 0.45;
      K.A.play("web"), K.A.sound("jump", 0.6);
      e.body.vx = -e.facing * 240, e.body.vy = -420;
      yield 0.3;
      K.A.sound("shoot", 0.6);
      for (let k = 0; k < 3; k++) K.A.shoot({ sprite: "sl_glob", speed: 200, gravity: 360, life: 1.6, radius: 8 }, e.cx, e.cy, Math.atan2(K.A.p.cy - e.cy, K.A.p.cx - e.cx) + (k - 1) * 0.25, 0.4, { st: CHILL(0.55, 1.8), opts: { tint: SC, onDone: (pr) => A.zone(pr.x, pr.y, 34, 3, 0.02, { el: "phys", st: CHILL(0.5, 1), kind: "slime" }) } });
      yield 0.6;
    };
    yield* duel(e, A, {
      keep: [60, 130], seen: "rear", seenSound: "bossRoar", idle: { speed: 18, range: 50 },
      air: !0, moves: {
        lance: { w: (c) => (c.d < 110 && c.ay < 30 ? 2.2 : 0), cd: [2.6, 3.4], *run(K) { yield* lance(K, M.broke ? { recT: 0.1 } : {}); M.broke && (yield* lance(K, { tele: 0.36 })); } },
        charge: { w: (c) => (c.d > 90 && c.d < 300 && c.ay < 30 ? 1.6 : 0), cd: [4.5, 6], *run(K) { const r = yield* K.rush({ tele: 0.7, v: 320, dur: 1.1, mult: 1.3, knock: 2, fw: 44, fh: 40, stunT: 1.4, dust: 0x807060, recT: M.broke ? 0.1 : 0.9 }); M.broke && r !== "wall" && r !== "broken" && (e.facing = dirTo(K.A), yield* stomp(K, { tele: 0.45 })); } },
        net: { w: (c) => (c.d < 160 ? 1.4 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => net(K) },
        stomp: { w: (c) => (c.d < 70 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => stomp(K) },
        brood: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "rear", col: SC }))) return; yield* K.summon({ id: "wc_jumper", n: 2, max: 3, dx: 40, col: SC, tele: 0 }); } },
        spin: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 50, fh: 34, back: -50, mult: 0.8, knock: 1.6, recT: 0.6 }) },
      },
      react: { behind: "spin", close: "net" }, closeD: 34, reactCd: [5, 6],
      posture: { at: 0.5, *run(K) { M.broke = 1; K.A.play("rear"), K.A.sound("breakHit", 0.8); glowOn(e, DC, 99); yield 0.9; } },
      *low(K) { yield* net(K, { tele: 0.4 }); yield* K.rush({ tele: 0.45, v: 320, dur: 1, mult: 1.3, knock: 2, fw: 44, fh: 40, stunT: 1.4, recT: 0.1 }); e.facing = dirTo(K.A); yield* lance(K, { tele: 0.4, recT: 2 }); },
    });
  },
});

// ════ 실 채집꾼 ════ 중거리 — 갈고리가 걸리면 구르라
//   ★갈고리 끌어당기기: 0.55 → 길게 걸어 끌어옴 → 장대 내려치기 · 장대 휘두르기 0.45 (넓게) · ★끈적 실 던지기: 셋 0.5 (웅덩이) · 실 감개 돌리기: 0.6 → 1초 둘레 실 (느려짐)
//   반응: 붙으면 장대 휘두르기 · 30%: 갈고리 둘
register("wc_harvester", {
  ...X.pxHarvester, speed: 48, sight: 280, atkMul: 1,
  *brain(e, A) {
    const hook = function* (K, tl = 0.55) {
      const hit = yield* K.strike({ tele: tl, wind: "hook", atk: "hook", fw: 160, fh: 18, mult: 0.4, knock: 0, tint: SC, recT: 0.05 });
      if (!hit) return void (yield 0.6);
      used(e, "hookHit");
      for (let t = 0; t < 0.35; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 34 - K.A.p.cx) * 7, yield 0);
      yield* K.strike({ tele: 0.3, fw: 44, fh: 40, mult: 0.8, knock: 1.4, fx: "heavy", tint: SC, recT: 0.6 });
    };
    yield* duel(e, A, {
      keep: [70, 140], seen: "hook", idle: { speed: 14, range: 50 },
      moves: {
        hook: { w: (c) => (c.d > 50 && c.d < 170 && c.ay < 30 ? 2 : 0), cd: [3.5, 4.5], run: (K) => hook(K) },
        pole: { w: (c) => (c.d < 70 && c.ay < 34 ? 1.8 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.45, fw: 64, fh: 34, back: -10, mult: 0.8, knock: 1.4, fx: "heavy", tint: SC, recT: 0.6 }) },
        silk: { w: (c) => (c.d > 60 && c.d < 260 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => web(K, { tele: 0.5, n: 3, gap: 0.12, spread: 40, r: 22 }) },
        reel: {
          w: (c) => (c.d < 80 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.stop(1), K.A.tele(0.6), K.A.play("wind");
            yield 0.6;
            K.A.sound("swing", 0.5);
            for (let t = 0, z = 0; t < 1; t += DT) { (z -= DT) <= 0 && e.playerInRect(e.cx - 50, e.body.y - 40, 100, 40) && !(K.A.p.iframes > 0) && (e.hit(0.25, !1, "phys", CHILL(0.6, 1.2), 0.3), (z = 0.35)); Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + Math.cos(t * 20) * 46, e.cy + Math.sin(t * 20) * 20, 1, SC); yield 0; }
            yield 0.6;
          },
        },
      },
      react: { close: "pole" }, closeD: 34, reactCd: [4.5, 6],
      *low(K) { yield* hook(K, 0.5); yield* hook(K, 0.4); },
    });
  },
});

// ════ 통거미 ════ 빠른 근접 — 다리가 높이 들리면 물러나라
//   ★높이 든 다리로 내리찌르기: 0.5 → 위에서 내리찍음 (둘) · 성큼 돌진 지르기 0.4 · ★다리 떼고 도망: 맞으면 다리 하나 남기고 물러남 (꿈틀대는 다리 — 밟으면 느려짐) · 몸 흔들기: 0.45 → 둘레 다리 휩쓸기
//   반응: 3타 연속이면 다리 떼기 · 30%: 내리찌르기 넷
register("wc_harvestman", {
  ...X.pxHarvestman, speed: 76, sight: 220, atkMul: 0.9,
  *brain(e, A) {
    const stab = (K, o = {}) => K.strike({ tele: 0.5, fw: 30, fh: 50, y: -20, dash: 60, mult: 0.7, knock: 0.4, tint: 0x908060, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [40, 80], seen: "wind", idle: { speed: 26, range: 70 },
      moves: {
        stab: { w: (c) => (c.d < 60 ? 2.2 : 0), cd: [2.2, 3], *run(K) { yield* stab(K, { recT: 0.08 }); yield* stab(K, { tele: 0.34 }); } },
        stride: { w: (c) => (c.d > 50 && c.d < 160 && c.ay < 24 ? 1.6 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.4, dash: 260, fw: 34, fh: 30, mult: 0.7, knock: 1.2, win: 0.16, recT: 0.6 }) },
        sway: { w: (c) => (c.d < 60 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.45, r: 50, h: 24, mult: 0.6, knock: 1.4, tint: 0x908060, recT: 0.6 }) },
        shed: { w: () => 0, cd: [4.5, 6], *run(K) { e.host.fx.burst("chunk", e.cx, e.cy, 4, 0x908060); K.A.zone(e.cx, groundY(e, e.cx), 22, 3, 0.02, { el: "phys", st: CHILL(0.5, 1), kind: "slime" }); for (let t = 0; t < 0.45; t += DT) (e.body.vx = -dirTo(K.A) * 280, yield 0); K.A.stop(1); } },
      },
      react: { spam: "shed" }, reactCd: [3.5, 4.5],
      *low(K) { for (let k = 0; k < 4; k++) yield* stab(K, { tele: k ? 0.3 : 0.45, recT: k < 3 ? 0.06 : 0.7 }); },
    });
  },
});

// ════ 거미알 주머니 ════ 포대(못 움직임) — 붙어서 치면 터진다
//   ★깨어나기: 가까우면 알이 꿈틀(0.8) → 깡충거미 하나 · ★터지는 독 거미줄: 맞을 때 가끔 알이 터져 둘레 독 (덜 맞으려면 원거리) · 숨쉬기 독 안개: 0.6 → 둘레 독 구름 · 실 뻗기: 0.5 → 앞으로 묶는 실
//   30%: 알 셋 한꺼번에 깨어남
register("wc_eggsac", {
  ...X.pxEggsac, speed: 0, sight: 200, atkMul: 0.8, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && e.host.time.now - (M.popAt ?? 0) > 1500) {
      M.popAt = e.host.time.now;
      e.host.fx.burst("glow", e.cx, e.cy, 8, VC);
      e.playerInRect(e.cx - 40, e.body.y - 40, 80, 40) && e.hit(0.35, !1, "poison", POIS(0.05, 2), 0.6);
    }
    return dmg;
  },
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [0, 999], seen: "wind", idle: { speed: 0, range: 0 },
      moves: {
        hatch: { w: () => (allies(e, 200).length < 2 ? 2 : 0), cd: [5, 6.5], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.8, anim: "wind", col: VC }))) return; yield* K.summon({ id: "wc_jumper", n: 1, max: 2, dx: 20, col: VC, tele: 0 }); } },
        breath: { w: (c) => (c.d < 90 ? 1.8 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.6, r: 60, h: 50, mult: 0.5, el: "poison", st: POIS(0.05, 2), knock: 0.6, tint: VC, dust: VC, recT: 0.6 }) },
        strand: { w: (c) => (c.d < 160 && c.ay < 30 ? 1.4 : 0), cd: [4, 5], kind: "ranged", *run(K) { const hit = yield* K.strike({ tele: 0.5, fw: 150, fh: 16, mult: 0.2, st: CHILL(0.6, 1.5), knock: 0, tint: SC, recT: 0.05 }); hit && (yield* bind(e, K, { dur: 0.8, tick: 0.15 })); yield 0.6; } },
      },
      *low(K) { if (!(yield* K.channel({ tele: 0.8, anim: "wind", col: VC }))) return; yield* K.summon({ id: "wc_jumper", n: 3, max: 4, dx: 30, col: VC, tele: 0 }); },
    });
  },
});

// ════ [정예] 실에 감긴 거인 ════ 거구 — 등의 다리가 꿈틀하면 물러나라
//   ★실 덩이 주먹 내려치기: 0.6 → 땅울림 · ★기생 거미 다리 연속 찌르기: 등이 꿈틀(0.5) → 넷 · 움켜쥐어 실로 감아 던지기 0.6 · 정수리 거미의 거미줄 덩이 셋 0.5
//   실 끌어당기기: 0.55 → 끌려와 주먹 · 어깨 밀치기 0.4
//   반응 2: 등 뒤엔 어깨 · 3타 연속이면 다리 찌르기 · 자세(50%): ★실이 찢겨 빨라지고 주먹이 둘씩 · 30%: 다리 찌르기 → 움켜쥐기 → 주먹 → 2초 숨참
register("wc_bound", {
  ...X.pxBound, speed: 34, sight: 320, atkMul: 1.9, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const fist = (K, o = {}) => K.area({ tele: 0.6, r: 46, fwd: 36, h: 36, mult: 1.5, shake: 3, tint: SC, dust: 0x807060, recT: 1, ...o });
    const legs = function* (K, tl = 0.5) { for (let k = 0; k < 4; k++) yield* K.strike({ wind: "stab", atk: "stab", tele: k ? 0.22 : tl, fw: 56, fh: 30, y: -10, mult: 0.45, knock: k === 3 ? 1.4 : 0.05, fx: "slash", tint: 0x606050, recT: k === 3 ? 0.7 : 0.04 }); };
    const grab = function* (K, tl = 0.6) { const hit = yield* K.strike({ wind: "grab", atk: "grab", tele: tl, fw: 50, fh: 44, mult: 0.5, knock: 0, recT: 0.05 }); if (!hit) return void (yield 0.8); yield* bind(e, K, { lift: 40, tick: 0.3, throw: 1, tag: "grabHit" }); yield 0.6; };
    yield* duel(e, A, {
      keep: [30, 90], seen: "grab", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        fist: { w: (c) => (c.d < 100 && c.ay < 40 ? 2.2 : 0), cd: [2.6, 3.4], *run(K) { yield* fist(K, M.torn ? { recT: 0.12 } : {}); M.torn && (yield* fist(K, { tele: 0.42 })); } },
        legs: { w: (c) => (c.d < 70 && c.ay < 40 ? 1.1 : 0), cd: [4.5, 5.5], run: (K) => legs(K) },
        grab: { w: (c) => (c.d < 60 && c.ay < 40 ? 1.2 : 0), cd: [5.5, 7], run: (K) => grab(K) },
        webs: { w: (c) => (c.d > 80 && c.d < 280 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => web(K, { tele: 0.5, n: 3, gap: 0.15, spread: 50 }) },
        haul: {
          w: (c) => (c.d > 90 && c.d < 200 && c.ay < 30 ? 1 : 0), cd: [5, 6.5],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.55, fw: 190, fh: 16, mult: 0.3, knock: 0, tint: SC, recT: 0.05 });
            if (!hit) return void (yield 0.7);
            for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 40 - K.A.p.cx) * 6, yield 0);
            yield* fist(K, { tele: 0.4 });
          },
        },
        shoulder: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 40, back: -40, mult: 0.8, knock: 1.8, recT: 0.6 }) },
      },
      react: { behind: "shoulder", spam: "legs" }, reactCd: [5, 6],
      posture: { at: 0.5, *run(K) { M.torn = 1, (e.speed *= 1.3); K.A.play("hurt"), K.A.sound("bossRoar", 0.7); e.host.fx.burst("glow", e.cx, e.cy, 14, SC); yield 0.9; } },
      *low(K) { yield* legs(K, 0.45); yield* grab(K, 0.5); yield* fist(K, { tele: 0.45, recT: 2 }); },
    });
  },
});

// ════ 은빛 좀벌레 ════ 아주 빠른 것 — 갈지자 끝을 노려라
//   ★갈지자 질주 물기: 0.35 → 지그재그로 내달려 물고 지나감 · ★맞으면 재빨리 달아남 (그 뒤 0.6초 멈춤 — 빈틈) · 꼬리털 튕기기 0.3 · 몸 말아 굴러 받기 0.4
//   반응: 3타 연속이면 달아나기 · 30%: 갈지자 셋
register("wc_silverfish", {
  ...X.pxSilverfish, speed: 110, sight: 220, atkMul: 0.7,
  *brain(e, A) {
    const zig = function* (K, tl = 0.35) {
      K.A.face(), K.A.tele(tl), K.A.play("wind");
      yield tl;
      K.A.sound("dash", 0.5);
      const d = dirTo(K.A);
      let hit = !1;
      for (let t = 0; t < 0.6; t += DT) { e.body.vx = d * 340, e.body.vy = Math.sin(t * 30) * 60; K.A.play("move"); !hit && e.playerInRect(e.cx - 14, e.body.y - 16, 28, 16) && !(K.A.p.iframes > 0) && ((hit = !0), e.hit(0.6, !1, "phys", BLEED(0.03, 1), 0.6)); yield 0; }
      K.A.stop(1), (e.facing = dirTo(K.A));
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [60, 120], seen: "wind", idle: { speed: 40, range: 80 },
      moves: {
        zig: { w: (c) => (c.d < 200 && c.ay < 24 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => zig(K) },
        flick: { w: (c) => (c.d < 40 ? 1.4 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.3, fw: 26, fh: 14, back: -26, mult: 0.5, knock: 1, recT: 0.4 }) },
        curl: { w: (c) => (c.d > 40 && c.d < 140 && c.ay < 20 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.4, v: 260, dur: 0.6, mult: 0.7, knock: 1.2, fw: 18, fh: 14, stun: !1, recT: 0.6 }) },
        flee: { w: () => 0, cd: [3.5, 4.5], *run(K) { for (let t = 0; t < 0.45; t += DT) (e.body.vx = -dirTo(K.A) * 320, K.A.play("move"), yield 0); K.A.stop(1); yield 0.6; } },
      },
      react: { spam: "flee" }, reactCd: [3, 4],
      *low(K) { for (let k = 0; k < 3; k++) yield* zig(K, k ? 0.28 : 0.35); },
    });
  },
});

// ════ 문짝거미 ════ 매복 — 뚜껑이 들썩이면 물러나라
//   ★흙 뚜껑 밑 숨기 (0.3배) · ★뚜껑 젖혀 튀어나오기: 들썩(0.45) → 문다 (잠깐 묶임) → 다시 숨음 · 굴 밖 물기 둘 0.35 · 굴에서 실 당기기: 0.55 → 끌려옴
//   반응: 3타 연속이면 굴로 · 30%: 튀어나오기 둘
register("wc_trapdoor", {
  ...X.pxTrapdoor, speed: 56, sight: 200, atkMul: 1.1,
  damage(e, dmg) {
    return e.fz?.mem.hid ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    M.hid = 1;
    const pop = function* (K, tl = 0.45) {
      M.hid = 1, K.A.play("hide");
      K.A.tele(tl, { bar: [e.cx + e.facing * 20, 50] });
      for (let t = 0; t < tl; t += DT) (e.body.x += Math.sin(t * 50) * 0.4, yield 0);
      M.hid = 0, K.A.once("pop"), K.A.sound("bite", 0.7);
      yield* window(e, () => [e.cx - 26 + e.facing * 10, e.body.y - 30, 52, 30], () => e.hit(0.9, !1, "phys", STUN(0.5), 0.6), 0.14);
      yield 0.7;
      K.A.once("sink"), (M.hid = 1);
      yield 0.3;
    };
    yield* duel(e, A, {
      keep: [0, 60], seen: "pop", hide: !0, hideAnim: "hide", idle: { speed: 0 },
      moves: {
        pop: { w: (c) => (c.d < 70 && c.ay < 30 ? 2.4 : 0), cd: [2.6, 3.4], run: (K) => pop(K) },
        bites: { w: (c) => (c.d < 40 && c.ay < 20 ? 1.4 : 0), cd: [2.4, 3.2], *run(K) { M.hid = 0; yield* K.strike({ tele: 0.35, fw: 26, fh: 20, mult: 0.5, knock: 0.1, recT: 0.06 }); yield* K.strike({ tele: 0.3, fw: 26, fh: 20, mult: 0.6, knock: 1, recT: 0.5 }); M.hid = 1, K.A.once("sink"); yield 0.3; } },
        line: {
          w: (c) => (c.d > 60 && c.d < 170 && c.ay < 24 ? 1.4 : 0), cd: [4.5, 6],
          *run(K) {
            M.hid = 0;
            const hit = yield* K.strike({ tele: 0.55, wind: "pop", atk: "atk", fw: 170, fh: 14, mult: 0.2, knock: 0, tint: SC, recT: 0.05 });
            if (hit) for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 30 - K.A.p.cx) * 6, yield 0);
            hit ? yield* pop(K, 0.3) : ((M.hid = 1), K.A.once("sink"), yield 0.6);
          },
        },
        sink: { w: () => 0, cd: [4, 5], *run(K) { M.hid = 1, K.A.once("sink"), K.A.sound("thud", 0.3); yield 1; } },
      },
      react: { spam: "sink" }, reactCd: [3.5, 4.5],
      *low(K) { yield* pop(K, 0.45); yield* pop(K, 0.35); },
    });
  },
});

// ════ 거미 무녀 ════ 지원 원거리 — 올가미를 피해 다가가라
//   ★거미줄 그물 날리기: 0.5 (느려짐) · ★발밑 올가미: 표시(0.65) → 묶임 1초 · 은빛 좀벌레 부르기 0.9 끊김 · 독 송곳니 단검 0.35 → 물러남
//   반응: 붙으면 단검 · 시전에 맞으면 끊김 · 30%: 올가미 셋 + 그물
register("wc_priestess", {
  ...X.pxPriestess, speed: 34, sight: 300, atkMul: 0.9,
  *brain(e, A) {
    const snare = function* (K, o = {}) {
      const x = o.x ?? K.A.p.cx, gy = groundY(e, x);
      K.A.play("summon"), K.A.tele(o.tele ?? 0.65, { bar: [x, 34] });
      for (let t = 0; t < (o.tele ?? 0.65); t += DT) (Math.random() < 0.4 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 34, gy - 2, 1, SC), yield 0);
      K.A.sound("magic", 0.4);
      const hit = yield* window(e, () => [x - 17, gy - 30, 34, 30], () => e.hit(0.3, !1, "phys", STUN(1), 0), 0.14);
      hit && used(e, "snareHit");
    };
    yield* duel(e, A, {
      keep: [130, 190], seen: "summon", idle: { speed: 10, range: 40 },
      moves: {
        net: { w: (c) => (c.d < 280 ? 2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "sl_glob", speed: 220, mult: 0.35, st: CHILL(0.55, 1.6), tint: SC, scale: 0.8, recT: 0.5 }) },
        snare: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [4, 5], kind: "ranged", *run(K) { K.A.stop(1); yield* snare(K); yield 0.5; } },
        call: { w: () => (allies(e, 200).length < 2 ? 1 : 0), cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "summon", col: SC }))) return; yield* K.summon({ id: "wc_silverfish", n: 1, max: 2, dx: 40, anim: "summon", col: SC, tele: 0 }); } },
        dagger: { w: (c) => (c.d < 40 ? 1.2 : 0), cd: [3, 4], *run(K) { yield* K.strike({ tele: 0.35, fw: 26, fh: 24, mult: 0.6, st: POIS(0.05, 2), knock: 0.8, recT: 0.1 }); for (let t = 0; t < 0.3; t += DT) (e.body.vx = -e.facing * 220, yield 0); K.A.stop(1); yield 0.3; } },
      },
      react: { close: "dagger" }, closeD: 34, reactCd: [3, 4],
      *low(K) { K.A.stop(1); const p = K.A.p.cx; for (let k = 0; k < 3; k++) yield* snare(K, { x: p + (k - 1) * 46, tele: k ? 0.25 : 0.6 }); yield* K.volley({ tele: 0.3, sprite: "sl_glob", speed: 220, mult: 0.35, st: CHILL(0.55, 1.6), tint: SC, scale: 0.8, recT: 0.6 }); },
    });
  },
});

// ════ [정예] 알 품은 타란툴라 ════ 거구 — 앞다리가 들리면 물러나라
//   ★송곳니 내리꽂기: 앞다리를 쳐듦(0.65) → 내리꽂음 (독) · 내달려 들이받기 0.6 · ★가시털 날리기: 배를 비빔(0.55) → 독 구름 부채꼴 · 새끼 거미 쏟기 0.9 끊김
//   앞다리 두 번 후려치기 0.4/0.32 · 엉덩이 실 뿌리기(뒤) 0.4
//   반응 2: 등 뒤엔 실 뿌리기 · 3타 연속이면 후려치기 · 자세(50%): ★알 주머니가 찢겨 맞을 때마다 새끼가 떨어짐, 내리꽂기 뒤 독 웅덩이 · 30%: 내리꽂기 셋 → 2초 숨참
register("wc_tarantula", {
  ...X.pxTarantula, speed: 44, sight: 320, atkMul: 1.9, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M?.torn && e.host.time.now - (M.dropAt ?? 0) > 2500 && (M.kids ?? 0) < 4) (M.dropAt = e.host.time.now), (M.kids = (M.kids ?? 0) + 1), (M.wantKid = 1);
    return dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const fang = (K, o = {}) => K.area({ tele: 0.65, wind: "rear", r: 36, fwd: 40, h: 40, mult: 1.4, el: "poison", st: POIS(0.08, 2.5), shake: 2, tint: VC, dust: 0x807060, recT: 1, after: function* (h, x) { M.torn && K.A.zone(x, groundY(e, x), 46, 3, 0.04, { el: "poison", st: POIS(0.04, 1), kind: "slime" }); }, ...o });
    const kid = function* (K) { M.wantKid = 0; yield* K.summon({ id: "wc_jumper", n: 1, max: 4, dx: 20, col: VC, tele: 0 }); };
    const wrapKid = (mv) => { for (const k of Object.keys(mv)) { const r = mv[k].run; mv[k].run = function* (K, c) { yield* r(K, c); M.wantKid && (yield* kid(K)); }; } return mv; };
    yield* duel(e, A, {
      keep: [40, 100], seen: "rear", seenSound: "bossRoar", idle: { speed: 12, range: 40 },
      moves: wrapKid({
        fang: { w: (c) => (c.d < 100 && c.ay < 40 ? 2.2 : 0), cd: [2.8, 3.6], run: (K) => fang(K) },
        ram: { w: (c) => (c.d > 80 && c.d < 260 && c.ay < 30 ? 1.6 : 0), cd: [4, 5], run: (K) => K.rush({ tele: 0.6, v: 280, dur: 1, mult: 1.2, knock: 2, fw: 44, fh: 40, stunT: 1.2, dust: 0x807060, recT: 0.9 }) },
        hairs: { w: (c) => (c.d < 220 ? 1.6 : 0), cd: [4.5, 5.5], kind: "ranged", run: (K) => K.volley({ tele: 0.55, wind: "flick", atk: "flick", sprite: "p_thorn", fan: 5, spread: 0.2, speed: 200, mult: 0.4, el: "poison", st: POIS(0.05, 2), tint: 0xa08060, recT: 0.6 }) },
        brood: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "rear", col: VC }))) return; yield* K.summon({ id: "wc_jumper", n: 2, max: 3, dx: 40, col: VC, tele: 0 }); } },
        legs: { w: (c) => (c.d < 70 && c.ay < 34 ? 1.4 : 0), cd: [3, 4], *run(K) { yield* K.strike({ tele: 0.4, fw: 50, fh: 34, mult: 0.7, knock: 0.1, fx: "slash", tint: 0x807060, recT: 0.08 }); yield* K.strike({ tele: 0.32, fw: 50, fh: 34, mult: 0.8, knock: 1.4, fx: "slash", tint: 0x807060, recT: 0.7 }); } },
        silk: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 60, fh: 24, back: -60, mult: 0.4, st: CHILL(0.6, 1.5), knock: 0.6, tint: SC, recT: 0.5 }) },
      }),
      react: { behind: "silk", spam: "legs" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.torn = 1; K.A.play("hurt"), K.A.sound("bossRoar", 0.7); e.host.fx.burst("glow", e.cx, e.cy, 12, VC); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* fang(K, { tele: k ? 0.45 : 0.65, recT: k < 2 ? 0.12 : 2 }); },
    });
  },
});
