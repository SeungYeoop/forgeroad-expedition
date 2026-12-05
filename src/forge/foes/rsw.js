// 섀도웰 몬스터 12종 행동 (그림은 px_sw.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_sw.js";
import { DT, STUN, CHILL, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const VC = 0xc8a0ff, VD = 0x4a2a6a, AMC = 0xb070ff;
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 가로 빛줄기 (ys 높이마다) — 예고 줄을 보고 뛰거나 구른다
function* beam(e, A, o = {}) {
  const ys = o.ys ?? [16], tl = o.tele ?? 0.6, L = o.len ?? 280;
  A.face(), A.stop(1), A.tele(tl, { bar: [e.cx + e.facing * L * 0.5, L] });
  for (let t = 0; t < tl; t += DT) (A.play(o.anim ?? "wind"), Math.random() < 0.5 && e.host.fx.burst("glow", e.cx + e.facing * (20 + Math.random() * L), e.body.y - ys[Math.floor(Math.random() * ys.length)], 1, VC), yield 0);
  A.once("atk"), A.sound("magic", 0.7), A.shake(1);
  for (const y of ys) for (let k = 0; k < 9; k++) e.host.fx.burst("spark", e.cx + e.facing * (20 + (k * L) / 9), e.body.y - y, 1, VC);
  let hit = !1;
  for (let t = 0; t < 0.12; t += DT) { for (const y of ys) !hit && e.playerInRect(e.facing > 0 ? e.cx : e.cx - L, e.body.y - y - 8, L, 16) && ((hit = !0), e.hit(o.mult ?? 0.9, !1, "arcane", o.st, 0.6)); yield 0; }
  A.play("rec");
  yield o.recT ?? 0.6;
}
// 끌어당김 (구르면 끊김)
function* pull(e, A, o = {}) {
  for (let t = 0; t < (o.dur ?? 1.2); t += DT) {
    const p = A.p;
    if (p.iframes > 0 && t > 0.2) break;
    const d = Math.abs(p.cx - e.cx);
    d > 24 && d < (o.r ?? 200) && (p.body.vx += (e.cx > p.cx ? 1 : -1) * (o.f ?? 700) * (1 - d / (o.r ?? 200) * 0.5) * DT);
    Math.random() < 0.5 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * (o.r ?? 200) * 2, e.cy + (Math.random() - 0.5) * 60, 1, VC);
    yield 0;
  }
}

// ════ 심연 감시자 ════ 원거리 — 가운데 눈을 보라
//   ★가운데 눈 빛줄기: 0.6 → 가로 길게 · 작은 눈 구슬 흩뿌리기 다섯 0.45 · ★아홉 눈 노려보기: 0.7 → 내 자리 셋에 시선 기둥 · 눈 감기: 1초 0.3배
//   반응: 3타 연속이면 눈 감기 · 30%: 빛줄기 위·아래 둘
register("sw_watcher", {
  ...X.pxWatcher, speed: 30, sight: 300, atkMul: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.shutT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    yield* duel(e, A, {
      keep: [130, 180], seen: "wind", idle: { speed: 10 },
      air: !0, moves: {
        beam: { w: (c) => (c.d < 280 && c.ay < 40 ? 2 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => beam(e, K.A) },
        orbs: { w: (c) => (c.d < 280 ? 1.8 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_orb", fan: 5, spread: 0.22, speed: 170, mult: 0.4, el: "arcane", tint: VC, scale: 0.7, recT: 0.5 }) },
        gaze: {
          w: (c) => (c.d < 260 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            const p = K.A.p.cx, xs = [p - 50, p, p + 50];
            for (const x of xs) K.A.tele(0.7, { bar: [x, 24] });
            for (let t = 0; t < 0.7; t += DT) (K.A.play("wind"), Math.random() < 0.5 && e.host.fx.burst("glow", xs[Math.floor(Math.random() * 3)], groundY(e, p) - 3, 1, VC), yield 0);
            K.A.once("atk"), K.A.sound("magic", 0.6);
            let hit = !1;
            for (let t = 0; t < 0.12; t += DT) { for (const x of xs) !hit && e.playerInRect(x - 12, groundY(e, x) - 120, 24, 120) && ((hit = !0), e.hit(0.8, !1, "arcane", void 0, 0.3)); yield 0; }
            yield 0.5;
          },
        },
        shut: { w: () => 0, cd: [4.5, 6], *run(K) { M.shutT = e.host.time.now + 1000; K.A.play("hurt"), K.A.sound("block", 0.4); yield 1; } },
      },
      react: { spam: "shut", close: "hopBack" }, closeD: 50, reactCd: [5, 6.5],
      *low(K) { yield* beam(e, K.A, { ys: [28, 4], tele: 0.6 }); },
    });
  },
});

// ════ 그림자 꼭두각시 ════ 근접 — 실이 당겨지면 뛴다
//   칼 두 번 휘두르기 0.4/0.32 · ★실 당김 도약: 실이 팽팽해지면(0.45) 갑자기 크게 뛰어 덮침 · 휘청 찌르기 0.5 (예측 어려운 박자) · ★실 끊기: 맞으면 줄이 끊어져 0.6초 늘어졌다 (빈틈)
//   30%: 실이 모두 끊겨 미친 듯 베기 넷
register("sw_puppet", {
  ...X.pxPuppet, speed: 46, sight: 240, atkMul: 1,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [30, 60], seen: "wind", idle: { speed: 14 },
      moves: {
        twin: { w: (c) => (c.d < 50 && c.ay < 30 ? 2.2 : 0), cd: [2, 2.8], *run(K) { yield* K.strike({ tele: 0.4, dash: 70, fw: 34, fh: 26, mult: 0.6, knock: 0.2, fx: "slash", tint: VC, recT: 0.08 }); yield* K.strike({ tele: 0.32, dash: 70, fw: 34, fh: 26, mult: 0.7, knock: 1.1, fx: "slash", tint: VC, recT: 0.6 }); } },
        yank: { w: (c) => (c.d > 50 && c.d < 180 ? 1.8 : 0), cd: [3, 4], run: (K) => K.pounce({ tele: 0.45, vy: 380, r: 26, mult: 1, recT: 0.6 }) },
        lurch: { w: (c) => (c.d < 80 && c.ay < 24 ? 1.2 : 0), cd: [3, 4], *run(K) { K.A.play("hurt"); yield 0.15 + Math.random() * 0.3; yield* K.strike({ tele: 0.4, dash: 200, fw: 34, fh: 14, mult: 0.9, knock: 1, win: 0.16, recT: 0.6 }); } },
        slack: { w: () => 0, cd: [4, 5], *run(K) { K.A.play("hurt"), K.A.stop(1), K.A.sound("swing", 0.3); yield 0.6; } },
      },
      react: { spam: "slack" }, reactCd: [3.5, 4.5],
      *low(K) { for (let k = 0; k < 4; k++) yield* K.strike({ tele: k ? 0.3 : 0.4, dash: 90, fw: 34, fh: 26, mult: 0.45, knock: k === 3 ? 1.2 : 0.05, fx: "slash", tint: VC, recT: k === 3 ? 0.7 : 0.05 }); },
    });
  },
});

// ════ 심연 촉수 ════ 포대(못 움직임) — 셋째 촉수 뒤가 빈틈
//   ★촉수 셋 후려치기: 0.45 → 앞·가운데·뒤 차례로 · ★갈고리 끌어당기기: 0.55 → 끌려와 조임 · 바위 틈 숨기 0.3배 · 촉수 땅 찌르기: 내 발밑 0.55
//   반응: 3타 연속이면 숨기 · 30%: 촉수 다섯 연속
register("sw_tendril", {
  ...X.pxTendril, speed: 0, sight: 220, atkMul: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.hideT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const lashes = function* (K, n = 3) { for (let k = 0; k < n; k++) yield* K.strike({ tele: k ? 0.32 : 0.45, fw: 40 + (k % 3) * 20, fh: 24, mult: 0.5, knock: k === n - 1 ? 1.4 : 0.1, fx: "slash", tint: VD, recT: k === n - 1 ? 0.7 : 0.06 }); };
    yield* duel(e, A, {
      keep: [0, 999], seen: "wind", idle: { speed: 0, range: 0 },
      moves: {
        lashes: { w: (c) => (c.d < 90 && c.ay < 34 ? 1.8 : 0), cd: [3, 3.8], run: (K) => lashes(K) },
        hook: {
          w: (c) => (c.d > 60 && c.d < 180 && c.ay < 40 ? 1.6 : 0), cd: [4, 5],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.55, fw: 180, fh: 20, mult: 0.4, knock: 0, tint: VD, recT: 0.05 });
            if (!hit) return void (yield 0.6);
            for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 30 - K.A.p.cx) * 6, yield 0);
            yield* K.strike({ tele: 0.32, fw: 36, fh: 30, mult: 0.7, st: STUN(0.5), knock: 1, recT: 0.6 });
          },
        },
        spear: { w: (c) => (c.d < 200 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.spike({ tele: 0.55, n: 1, h: 44, w: 20, mult: 0.8, col: VD, tellC: VC }) },
        hide: { w: () => 0, cd: [4, 5], *run(K) { M.hideT = e.host.time.now + 1200; K.A.play("hurt"), K.A.sound("block", 0.3); yield 1.2; } },
      },
      react: { spam: "hide" }, reactCd: [3.5, 4.5],
      *low(K) { yield* lashes(K, 5); },
    });
  },
});

// ════ [정예] 심연 처형인 ════ 거구 — 도끼가 끌리면 옆으로
//   ★거대 도끼 내려찍기: 0.65 → 땅울림 (출혈) · ★도끼 끌며 일직선 돌진: 0.7 (불꽃 튐) · 쇠사슬 던져 끌어당기기 0.55 → 바로 내려찍기 · 도끼 가로 휩쓸기 0.55
//   ★처형 선고: 0.9 끊김 → 내 머리 위에 표식 — 3초 안에 맞으면 두 배 · 자루 밀치기 0.4
//   반응 2: 등 뒤엔 자루 · 3타 연속이면 휩쓸기 · 자세(50%): ★두건이 벗겨져 내려찍은 자리에 어둠 웅덩이, 돌진 뒤 바로 내려찍기 · 30%: 내려찍기 셋 → 2초 숨참
register("sw_executioner", {
  ...X.pxExecutioner, speed: 34, sight: 300, atkMul: 1.8, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const markOn = () => e.host.time.now < (M.markT ?? 0);
    const chop = (K, o = {}) => K.area({ tele: 0.65, r: 44, fwd: 40, h: 40, mult: markOn() ? 2.4 : 1.5, st: BLEED(0.08, 2.5), shake: 3, tint: VC, dust: VD, recT: 1, after: function* (h, x) { M.unhood && K.A.zone(x, groundY(e, x), 60, 3, 0.04, { el: "arcane", st: CHILL(0.5, 1.5), kind: "slime" }); }, ...o });
    const drag = function* (K, o = {}) {
      const r = yield* K.rush({ tele: 0.7, v: 280, dur: 1.1, mult: 1.3, knock: 2, fw: 36, fh: 34, stunT: 1.4, dust: 0xffc060, recT: M.unhood ? 0.1 : 0.9, ...o });
      M.unhood && r !== "broken" && r !== "wall" && (e.facing = dirTo(K.A), yield* chop(K, { tele: 0.45 }));
    };
    yield* duel(e, A, {
      keep: [30, 80], seen: "wind", seenSound: "bossRoar", idle: { speed: 10, range: 40 },
      moves: {
        chop: { w: (c) => (c.d < 90 && c.ay < 40 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => chop(K) },
        drag: { w: (c) => (c.d > 60 && c.d < 260 && c.ay < 30 ? 1.6 : 0), cd: [4, 5], run: (K) => drag(K) },
        chain: {
          w: (c) => (c.d > 80 && c.d < 200 && c.ay < 30 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.55, fw: 200, fh: 16, y: -8, mult: 0.4, knock: 0, tint: 0x909090, recT: 0.05 });
            if (!hit) return void (yield 0.7);
            for (let t = 0; t < 0.4; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 40 - K.A.p.cx) * 6, yield 0);
            yield* chop(K, { tele: 0.4 });
          },
        },
        sweep: { w: (c) => (c.d < 80 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.strike({ tele: 0.55, fw: 70, fh: 34, back: -20, mult: 1.2, knock: 1.8, fx: "heavy", tint: VC, recT: 0.8 }) },
        sentence: { w: () => (markOn() ? 0 : 0.8), cd: [10, 13], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, col: 0xff3030 }))) return; M.markT = e.host.time.now + 3000; K.A.sound("bossRoar", 0.5); for (let k = 0; k < 8; k++) e.host.fx.burst("glow", K.A.p.cx, K.A.p.body.y - 50, 1, 0xff3030); } },
        pommel: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 36, fh: 34, back: -36, mult: 0.8, knock: 1.6, recT: 0.6 }) },
      },
      react: { behind: "pommel", spam: "sweep" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.unhood = 1; K.A.play("hurt"), K.A.sound("bossRoar", 0.8); glowOn(e, VC, 99); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* chop(K, { tele: k ? 0.45 : 0.65, recT: k < 2 ? 0.12 : 2 }); },
    });
  },
});

// ════ 그림자 분신 ════ 빠른 근접 — 사라지면 등 뒤
//   ★달려들며 두 번 베기: 0.45 → 대시 베기 둘 · ★그림자 흩어지기: 맞으면 흩어졌다 0.5 뒤 등 뒤에서 베기 · 그림자 칼 던지기 0.4 · 바닥 그림자 찌르기 0.5
//   반응: 3타 연속이면 흩어지기 · 30%: 분신 둘로 갈라져 앞뒤에서 동시에 베기
register("sw_double", {
  ...X.pxDouble, speed: 90, sight: 280, atkMul: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const behind = function* (K, tl = 0.45) {
      K.A.play("hurt"), e.host.fx.burst("glow", e.cx, e.cy, 10, VD), K.A.sound("magic", 0.3);
      e.sprite?.setAlpha?.(0.2);
      yield 0.5;
      const s = -(K.A.p.facing ?? 1) || 1;
      e.body.x = K.A.p.cx + s * 30 - e.body.w / 2, e.body.vx = 0, e.facing = -s;
      e.sprite?.setAlpha?.(1), e.host.fx.burst("glow", e.cx, e.cy, 10, VD);
      yield* K.strike({ tele: tl, fw: 34, fh: 28, mult: 0.9, knock: 1.2, fx: "slash", tint: VD, recT: 0.6 });
    };
    e.sprite?.setAlpha?.(1);
    yield* duel(e, A, {
      keep: [40, 80], seen: "wind", idle: { speed: 24 },
      moves: {
        dash: { w: (c) => (c.d < 160 && c.ay < 24 ? 1.6 : 0), cd: [3.2, 4], *run(K) { yield* K.strike({ tele: 0.45, dash: 300, fw: 34, fh: 28, mult: 0.6, knock: 0.2, fx: "slash", tint: VD, win: 0.16, recT: 0.08 }); yield* K.strike({ tele: 0.32, dash: 160, fw: 34, fh: 28, mult: 0.7, knock: 1.1, fx: "slash", tint: VD, recT: 0.6 }); } },
        knife: { w: (c) => (c.d > 70 && c.d < 240 ? 1.4 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_thorn", speed: 320, mult: 0.6, tint: VD, recT: 0.5 }) },
        shade: { w: (c) => (c.d < 200 ? 1.2 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.spike({ tele: 0.5, n: 2, gap: 0.25, h: 34, w: 20, mult: 0.7, col: VD, tellC: VC }) },
        vanish: { w: () => 0, cd: [4, 5], run: (K) => behind(K) },
      },
      react: { spam: "vanish" }, reactCd: [3, 4],
      *low(K) {
        K.A.tele(0.5), K.A.play("wind");
        const x0 = K.A.p.cx;
        e.host.fx.burst("glow", x0 + 30, K.A.p.cy, 10, VD), e.host.fx.burst("glow", x0 - 30, K.A.p.cy, 10, VD);
        yield 0.5;
        K.A.once("atk"), K.A.sound("swing", 0.7);
        yield* window(e, () => [x0 - 50, K.A.p.body.y - 30, 100, 30], () => e.hit(1, !1, "arcane", BLEED(0.05, 2), 0.4));
        yield 0.7;
        void M;
      },
    });
  },
});

// ════ 작은 특이점 ════ 원거리 — 끌어모은 뒤 터진다
//   ★끌어당기기: 0.4 → 1.2초 가까울수록 세게 (구르면 끊김) → ★터지듯 밀어내기 0.4 (가까우면 크게) · 공허 구슬 셋 0.45 · ★중력 우물: 내 발밑 0.6 → 느려짐 웅덩이
//   반응: 붙으면 바로 터뜨리기 · 30%: 끌어당기기 두 배 → 큰 폭발
register("sw_singular", {
  ...X.pxSingular, speed: 30, sight: 280, atkMul: 0.9,
  *brain(e, A) {
    const burst = (K, o = {}) => K.area({ tele: 0.4, r: 56, h: 70, mult: 0.9, el: "arcane", knock: 2.2, tint: VC, dust: VD, sound: "explosion", shake: 2, recT: 0.7, ...o });
    yield* duel(e, A, {
      keep: [110, 160], seen: "wind", idle: { speed: 8 },
      air: !0, moves: {
        pull: { w: (c) => (c.d < 200 ? 2 : 0), cd: [4.5, 6], *run(K) { K.A.stop(1), K.A.tele(0.4), K.A.play("wind"); yield 0.4; K.A.sound("magic", 0.5); yield* pull(e, K.A, { dur: 1.2, f: 800 }); yield* burst(K); } },
        orbs: { w: (c) => (c.d < 280 ? 1.8 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_orb", n: 3, gaps: [0.16], speed: 200, mult: 0.45, el: "arcane", tint: VC, scale: 0.7, recT: 0.5 }) },
        well: {
          w: (c) => (c.d < 260 ? 1.2 : 0), cd: [4.5, 6], kind: "ranged",
          *run(K) {
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.stop(1), K.A.tele(0.6, { bar: [x, 60] });
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.5 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 60, gy - 3, 1, VD), yield 0);
            K.A.once("atk"), K.A.sound("magic", 0.4);
            K.A.zone(x, gy, 60, 3, 0.03, { el: "arcane", st: CHILL(0.55, 1.2), kind: "slime" });
            yield 0.6;
          },
        },
        pop: { w: () => 0, cd: [3, 4], run: (K) => burst(K) },
      },
      react: { close: "pop" }, closeD: 40, reactCd: [4.5, 6],
      *low(K) { K.A.stop(1), K.A.tele(0.5), K.A.play("wind"); yield 0.5; yield* pull(e, K.A, { dur: 2, f: 1100, r: 260 }); yield* burst(K, { tele: 0.5, r: 80, h: 90, mult: 1.3 }); },
    });
  },
});

// ════ 자수정 가시도마뱀 ════ 원거리 근접 — 가시가 서면 엎드려라
//   ★결정 가시 부채: 곤두세웠다(0.5) 다섯 발 (출혈) · 웅크려 가시 찌르기 0.4/0.12 (둘레) · 꼬리 휘두르기 0.4 · ★결정 껍질: 맞을 때 결정 조각이 튐 (가까우면 조금 아픔)
//   반응: 등 뒤엔 꼬리 · 30%: 가시 부채 둘 (위아래)
register("sw_devil", {
  ...X.pxDevil, speed: 60, sight: 260, atkMul: 0.9,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && e.host.time.now - (M.chipAt ?? 0) > 600) (M.chipAt = e.host.time.now), e.host.fx.burst("chunk", e.cx, e.cy, 4, AMC), e.playerInRect(e.cx - 30, e.body.y - 30, 60, 30) && e.hit(0.15, !1, "phys", void 0, 0.2);
    return dmg;
  },
  *brain(e, A) {
    const fan = (K, o = {}) => K.volley({ tele: 0.5, sprite: "p_thorn", fan: 5, spread: 0.18, speed: 240, mult: 0.4, st: BLEED(0.04, 1.5), tint: AMC, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [90, 140], seen: "wind", idle: { speed: 18 },
      moves: {
        fan: { w: (c) => (c.d < 260 ? 2.2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => fan(K) },
        curl: { w: (c) => (c.d < 50 ? 1.8 : 0), cd: [2.4, 3.2], run: (K) => K.area({ tele: 0.4, r: 36, h: 30, mult: 0.7, st: BLEED(0.04, 1.5), knock: 1.2, tint: AMC, recT: 0.6 }) },
        tail: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 20, back: -40, mult: 0.7, knock: 1.6, recT: 0.5 }) },
        dart: { w: (c) => (c.d > 50 && c.d < 160 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.45, v: 280, dur: 0.6, mult: 0.8, knock: 1.2, fw: 24, fh: 18, stun: !1, recT: 0.6 }) },
      },
      react: { behind: "tail" },
      *low(K) { yield* fan(K, { aim: [30], recT: 0.15 }); yield* fan(K, { tele: 0.4, aim: [4] }); },
    });
  },
});

// ════ [정예] 심연 거인의 손 ════ 거구 — 손가락이 펴지면
//   ★주먹 내려치기: 0.6 → 땅울림 · ★움켜쥐기: 0.6 → 조였다 던짐 (구르면 빠져나감) · 손가락 튕겨 바위 0.45 · 그림자 분신 솟기 0.9 끊김
//   ★손바닥 누르기: 내 위에 그림자(0.7) → 넓게 내리누름 · 손등 쓸기(둘레) 0.55
//   반응 2: 등 뒤엔 손등 · 3타 연속이면 손바닥 · 자세(50%): ★손가락이 찢어져 튕기기가 셋, 내려치기 둘씩 · 30%: 손바닥 둘 + 움켜쥐기 → 2초 숨참
register("sw_hand", {
  ...X.pxGiantHand, speed: 30, sight: 300, atkMul: 1.7, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const fist = (K, o = {}) => K.area({ tele: 0.6, r: 46, fwd: 30, h: 34, mult: 1.5, shake: 3, tint: VC, dust: VD, recT: 1, ...o });
    const palm = function* (K, tl = 0.7) {
      const x = K.A.p.cx, gy = groundY(e, x);
      K.A.stop(1), K.A.tele(tl, { bar: [x, 100] });
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), Math.random() < 0.5 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 100, gy - 3, 1, VD), yield 0);
      K.A.once("atk"), K.A.sound("thud", 1), K.A.shake(3), e.host.fx.burst("dust", x, gy - 2, 14, VD);
      yield* window(e, () => [x - 50, gy - 50, 100, 50], () => e.hit(1.3, !1, "phys", STUN(0.4), 0.6));
      yield 0.7;
    };
    const grab = function* (K, tl = 0.6) {
      const hit = yield* K.strike({ wind: "grab", atk: "grab", tele: tl, fw: 50, fh: 40, mult: 0.5, knock: 0, recT: 0.05 });
      if (!hit) return void (yield 0.8);
      used(e, "grabHit");
      let z = 0;
      for (let t = 0; t < 1 && !K.A.p.dead; t += DT) {
        if (K.A.p.iframes > 0 && t > 0.2) break;
        K.A.p.body.x = e.cx + e.facing * 20 - K.A.p.body.w / 2, K.A.p.body.y = e.body.y - 40, K.A.p.body.vx = K.A.p.body.vy = 0;
        (z -= DT) <= 0 && ((z = 0.35), e.hit(0.35, !1, "phys", void 0, 0));
        yield 0;
      }
      K.A.p.body.vx = e.facing * 380, K.A.p.body.vy = -240;
      yield 0.6;
    };
    yield* duel(e, A, {
      keep: [30, 80], seen: "grab", seenSound: "bossRoar", idle: { speed: 8, range: 30 },
      moves: {
        fist: { w: (c) => (c.d < 90 && c.ay < 40 ? 2 : 0), cd: [2.6, 3.4], *run(K) { yield* fist(K, M.torn ? { recT: 0.12 } : {}); M.torn && (yield* fist(K, { tele: 0.45 })); } },
        grab: { w: (c) => (c.d < 60 && c.ay < 40 ? 1.4 : 0), cd: [5, 6.5], run: (K) => grab(K) },
        flick: { w: (c) => (c.d > 70 && c.d < 280 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ wind: "flick", atk: "flick", tele: 0.45, sprite: "p_bigrock", n: M.torn ? 3 : 1, gaps: [0.2], speed: 300, mult: 0.8, tint: VD, recT: 0.6 }) },
        rise: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, col: VD }))) return; yield* K.summon({ id: "sw_double", n: 2, max: 3, dx: 50, col: VD, tele: 0 }); } },
        palm: { w: (c) => (c.d < 220 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => palm(K) },
        back: { w: () => 0, cd: [3, 4], run: (K) => K.area({ tele: 0.55, r: 70, h: 30, mult: 1, knock: 1.8, tint: VC, dust: VD, recT: 0.8 }) },
      },
      react: { behind: "back", spam: "palm" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.torn = 1; K.A.play("hurt"), K.A.sound("bossRoar", 0.6); e.host.fx.burst("chunk", e.cx, e.cy, 14, VD); yield 0.9; } },
      *low(K) { yield* palm(K, 0.6); yield* palm(K, 0.5); yield* grab(K, 0.5); yield 2; },
    });
  },
});

// ════ 공허 성게 ════ 굴러다니는 것 — 맨손으로 만지지 마라
//   ★사방 가시 쏘기: 0.5 → 여덟 갈래 · 굴러 부딪치기 0.45/0.7 · ★가시 몸: 근접으로 치면 가시에 찔림 · 가시 세우기: 1초 맞으면 크게 찔림 (0.5배)
//   반응: 3타 연속이면 가시 세우기 · 30%: 가시 두 번 (엇갈려)
register("sw_urchin", {
  ...X.pxUrchin, speed: 30, sight: 220, atkMul: 0.8,
  damage(e, dmg) {
    const M = e.fz?.mem, up = M && e.host.time.now < (M.upT ?? 0);
    if (M && e.host.time.now - (M.pAt ?? 0) > 500) (M.pAt = e.host.time.now), e.playerInRect(e.cx - 34, e.body.y - 34, 68, 34) && e.hit(up ? 0.5 : 0.15, !1, "phys", BLEED(0.03, 1), 0.4);
    return up ? dmg * 0.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const spray = function* (K, tl = 0.5, off = 0) {
      K.A.stop(1), K.A.tele(tl), K.A.play("wind");
      yield tl;
      K.A.once("atk"), K.A.sound("shoot", 0.6);
      for (let k = 0; k < 8; k++) K.A.shoot({ sprite: "p_thorn", speed: 200, life: 1.2, radius: 4 }, e.cx, e.cy, (k / 8) * Math.PI * 2 + off, 0.4, { opts: { tint: VD } });
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [60, 110], seen: "wind", idle: { speed: 10 },
      moves: {
        spray: { w: (c) => (c.d < 200 ? 2.2 : 0), cd: [2.8, 3.6], kind: "ranged", run: (K) => spray(K) },
        roll: { w: (c) => (c.d > 30 && c.d < 180 && c.ay < 24 ? 1.6 : 0), cd: [3, 4], run: (K) => K.rush({ tele: 0.45, v: 200, dur: 0.7, mult: 0.8, knock: 1.2, fw: 20, fh: 20, stun: !1, recT: 0.6 }) },
        bristle: { w: () => 0, cd: [4.5, 6], *run(K) { M.upT = e.host.time.now + 1000; K.A.stop(1), K.A.play("wind"), K.A.sound("block", 0.4), glowOn(e, VC, 1); yield 1; } },
      },
      react: { spam: "bristle" }, reactCd: [3.5, 4.5],
      *low(K) { yield* spray(K, 0.5); yield* spray(K, 0.36, Math.PI / 8); },
    });
  },
});

// ════ 공허 교단 사제 ════ 지원 원거리 — 마법진을 끊어라
//   공허 구슬 셋 0.5 · ★마법진 부르기: 발밑 마법진(0.9 끊김)에서 공허 성게 · ★어둠 터뜨리기: 가까우면 0.45 → 밀어냄 · ★공허 사슬: 0.6 → 나를 묶는 사슬 (구르면 끊김)
//   반응: 붙으면 어둠 터뜨리기 · 시전에 맞으면 끊김 · 30%: 공허 구슬 고리 열
register("sw_acolyte", {
  ...X.pxAcolyte, speed: 40, sight: 300, atkMul: 0.9,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [130, 180], seen: "summon", idle: { speed: 12 },
      moves: {
        orbs: { w: (c) => (c.d < 300 ? 2.2 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_orb", n: 3, gaps: [0.16], speed: 220, mult: 0.5, el: "arcane", tint: VC, recT: 0.5 }) },
        circle: { w: () => (allies(e, 200).length < 2 ? 1 : 0), cd: [9, 12], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "summon", col: VC }))) return; yield* K.summon({ id: "sw_urchin", n: 1, max: 2, dx: 40, anim: "summon", col: VC, tele: 0 }); } },
        blast: { w: (c) => (c.d < 60 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => K.area({ tele: 0.45, r: 56, h: 60, mult: 0.6, el: "arcane", knock: 2.2, tint: VD, dust: VD, sound: "explosion", shake: 1, recT: 0.6 }) },
        chain: {
          w: (c) => (c.d < 240 ? 1.2 : 0), cd: [5, 6.5], kind: "ranged",
          *run(K) {
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.stop(1), K.A.tele(0.6, { bar: [x, 40] }), K.A.play("summon");
            for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.5 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 40, gy - 3, 1, VC), yield 0);
            K.A.once("atk"), K.A.sound("magic", 0.5);
            yield* window(e, () => [x - 20, gy - 40, 40, 40], () => e.hit(0.4, !1, "arcane", STUN(0.9), 0));
            yield 0.6;
          },
        },
      },
      react: { close: "blast" }, closeD: 40, reactCd: [3, 4],
      *low(K) { K.A.tele(0.6), K.A.play("summon"); yield 0.6; K.A.sound("magic", 0.8); for (let k = 0; k < 10; k++) K.A.shoot({ sprite: "p_orb", speed: 150, life: 1.6, radius: 5 }, e.cx, e.cy, (k / 10) * Math.PI * 2, 0.4, { el: "arcane", opts: { scale: 0.6, tint: VC } }); yield 0.7; },
    });
  },
});

// ════ 그림자 거미불가사리 ════ 빠른 근접 — 팔이 감기면 굴러라
//   ★긴 팔로 빠르게 기어와 감아 조이기: 0.45 → 붙잡혀 조임 (구르면 빠져나감) · 팔 채찍 둘 0.36 · 벽 타고 뛰어 덮치기 0.45 · ★팔 끊고 도망: 맞으면 팔 하나를 남기고 물러남 (남은 팔이 꿈틀 — 밟으면 묶임)
//   30%: 다섯 팔 회전 (둘레 1초)
register("sw_brittle", {
  ...X.pxBrittle, speed: 80, sight: 260, atkMul: 0.9,
  *brain(e, A) {
    const wrap = function* (K, tl = 0.45) {
      const hit = yield* K.strike({ tele: tl, dash: 160, fw: 34, fh: 22, mult: 0.4, knock: 0, recT: 0.05 });
      if (!hit) return void (yield 0.5);
      used(e, "wrapHit");
      let z = 0;
      for (let t = 0; t < 1 && !K.A.p.dead; t += DT) {
        if (K.A.p.iframes > 0 && t > 0.2) break;
        K.A.p.body.x = e.cx + e.facing * 16 - K.A.p.body.w / 2, K.A.p.body.vx = 0;
        (z -= DT) <= 0 && ((z = 0.3), e.hit(0.2, !1, "phys", void 0, 0));
        yield 0;
      }
      K.A.p.body.vx = e.facing * 200;
      yield 0.5;
    };
    yield* duel(e, A, {
      keep: [40, 80], seen: "wind", idle: { speed: 24 },
      moves: {
        wrap: { w: (c) => (c.d < 70 && c.ay < 24 ? 2 : 0), cd: [3.5, 4.5], run: (K) => wrap(K) },
        whips: { w: (c) => (c.d < 56 && c.ay < 30 ? 2 : 0), cd: [1.8, 2.6], *run(K) { yield* K.strike({ tele: 0.36, fw: 44, fh: 18, mult: 0.5, knock: 0.1, recT: 0.06 }); yield* K.strike({ tele: 0.32, fw: 44, fh: 18, back: -20, mult: 0.6, knock: 1.1, recT: 0.5 }); } },
        pounce: { w: (c) => (c.d > 50 && c.d < 170 ? 1.4 : 0), cd: [3, 4], run: (K) => K.pounce({ tele: 0.45, vy: 320, r: 26, mult: 0.9, recT: 0.6 }) },
        shed: { w: () => 0, cd: [4.5, 6], *run(K) { e.host.fx.burst("chunk", e.cx, e.cy, 6, VD); K.A.zone(e.cx, groundY(e, e.cx), 26, 3, 0.02, { el: "arcane", st: STUN(0.4), kind: "slime" }); for (let t = 0; t < 0.4; t += DT) (e.body.vx = -dirTo(K.A) * 260, yield 0); K.A.stop(1); } },
      },
      react: { spam: "shed" }, reactCd: [3.5, 4.5],
      *low(K) {
        K.A.stop(1), K.A.tele(0.5), K.A.play("wind");
        yield 0.5;
        K.A.sound("swing", 0.7);
        for (let t = 0, z = 0; t < 1; t += DT) { (z -= DT) <= 0 && e.playerInRect(e.cx - 46, e.body.y - 30, 92, 30) && !(K.A.p.iframes > 0) && (e.hit(0.35, !1, "phys", void 0, 1), (z = 0.3)); Math.random() < 0.5 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 90, e.body.y - 10, 1, VD); yield 0; }
        yield 0.6;
      },
    });
  },
});

// ════ [정예] 심연의 사신 ════ 비행 거구 — 사라지면 등 뒤에서 낫
//   ★거대 낫 휩쓸기: 0.6 → 넓게 (출혈) · ★어둠 걸음: 사라졌다(0.5) 내 등 뒤에서 나타나 0.45 → 휩쓸기 · 낫 던지기(되돌아옴) 0.55 · 공허 교단 사제 부르기 0.9 끊김
//   ★영혼 거두기: 0.8 → 내 둘레 넷 자리 표시 → 차례로 낫 기둥 · 낫 자루 찌르기 0.4
//   반응 2: 붙으면 자루 · 시전엔 낫 던지기 · 자세(50%): ★두건이 찢겨 어둠 걸음 뒤 휩쓸기 둘 · 30%: 어둠 걸음 셋 연속 → 2초 내려앉음
register("sw_reaper", {
  ...X.pxReaper, speed: 90, sight: 340, atkMul: 1.6, altCap: 110,
  *brain(e, A) {
    const M = e.fz.mem;
    e.sprite?.setAlpha?.(1);
    const reap = (K, o = {}) => K.strike({ tele: 0.6, fw: 70, fh: 50, back: -20, mult: 1.3, st: BLEED(0.08, 2.5), knock: 1.6, fx: "heavy", tint: VC, win: 0.14, recT: 0.8, ...o });
    const step = function* (K, o = {}) {
      K.A.play("blink"), e.host.fx.burst("glow", e.cx, e.cy, 12, VD), K.A.sound("magic", 0.4);
      e.sprite?.setAlpha?.(0.15);
      yield 0.5;
      const s = -(K.A.p.facing ?? 1) || 1;
      e.body.x = K.A.p.cx + s * 50 - e.body.w / 2, e.body.y = K.A.p.body.y - e.body.h - 10, e.body.vx = e.body.vy = 0, e.facing = -s;
      e.sprite?.setAlpha?.(1), e.host.fx.burst("glow", e.cx, e.cy, 12, VD);
      yield* reap(K, { tele: o.tele ?? 0.45, recT: M.torn ? 0.1 : (o.recT ?? 0.8) });
      M.torn && (yield* reap(K, { tele: 0.36, recT: o.recT ?? 0.8 }));
    };
    const throwScythe = function* (K) {
      K.A.face(), K.A.tele(0.55);
      yield K.A.once("wind");
      K.A.once("atk"), K.A.sound("swing", 0.7);
      const p = K.A.p, a = Math.atan2(p.cy - e.cy, p.cx - e.cx), ox = e.cx, oy = e.cy;
      K.A.shoot({ sprite: "p_bigrock", speed: 260, life: 0.8, radius: 10 }, ox, oy, a, 0.8, { st: BLEED(0.05, 2), opts: { tint: VC } });
      yield 0.8;
      K.A.shoot({ sprite: "p_bigrock", speed: 260, life: 0.8, radius: 10 }, ox + Math.cos(a) * 208, oy + Math.sin(a) * 208, a + Math.PI, 0.6, { opts: { tint: VC } });
      yield 0.6;
    };
    yield* duel(e, A, {
      fly: !0, keep: [70, 120], alt: 30, seen: "blink", seenSound: "bossRoar", idle: { rx: 40, ry: 10, speed: 24 },
      moves: {
        reap: { w: (c) => (c.d < 80 && c.ay < 50 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => reap(K) },
        step: { w: (c) => (c.d < 240 ? 1.6 : 0), cd: [4.5, 6], run: (K) => step(K) },
        throw: { w: (c) => (c.d > 70 && c.d < 280 ? 1.4 : 0), cd: [4, 5], kind: "ranged", run: throwScythe },
        call: { w: () => (allies(e, 240).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, col: VC }))) return; yield* K.summon({ id: "sw_acolyte", n: 1, max: 2, dx: 60, col: VC, tele: 0 }); } },
        harvest: {
          w: (c) => (c.d < 260 ? 1 : 0), cd: [6, 8], kind: "ranged",
          *run(K) {
            const p = K.A.p.cx, xs = [-90, -30, 30, 90].map((d) => p + d).sort(() => Math.random() - 0.5);
            K.A.stop(1), K.A.play("wind");
            for (const x of xs) K.A.tele(0.8, { bar: [x, 24] });
            yield 0.4;
            for (const x of xs) {
              const gy = groundY(e, x);
              for (let t = 0; t < 0.3; t += DT) (Math.random() < 0.6 && e.host.fx.burst("glow", x, gy - Math.random() * 60, 1, VC), yield 0);
              K.A.sound("swing", 0.5);
              yield* window(e, () => [x - 14, gy - 90, 28, 90], () => e.hit(0.8, !1, "arcane", BLEED(0.05, 2), 0.3), 0.1);
            }
            yield 0.6;
          },
        },
        poke: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 30, mult: 0.8, knock: 1.6, recT: 0.6 }) },
      },
      react: { close: "poke", cast: "throw" }, closeD: 34, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.torn = 1; K.A.play("blink"), K.A.sound("bossRoar", 0.8); glowOn(e, VC, 99); yield 0.9; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* step(K, { tele: k ? 0.4 : 0.45, recT: 0.12 });
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = Math.min(150, e.body.vy + 15)), yield 0);
      },
    });
  },
});
