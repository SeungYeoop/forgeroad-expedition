// 미러딥 몬스터 12종 행동 (그림은 px_md.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_md.js";
import { DT, POIS, STUN, BLEED, dirTo, groundY, glowOn, used } from "./bkit.js";
import { duel, allies } from "./roles.js";

const LC = 0xc8e8ff, LV = 0xc8b0f0, PR = [0xff8080, 0xffd080, 0xa0ff90, 0x80c0ff, 0xd090ff];
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}
// 빛줄기: 예고 막대 → 일직선 판정 (눈부심 = 잠깐 묶임)
function* beam(e, A, o = {}) {
  A.face(), A.stop(1);
  const len = o.len ?? 240, y = e.body.y - (o.oy ?? 20), tl = o.tele ?? 0.6;
  A.tele(tl, { bar: [e.cx + e.facing * len * 0.5, len] });
  for (let t = 0; t < tl; t += DT) (A.play(o.wind ?? "wind"), Math.random() < 0.4 && e.host.fx.burst("glow", e.cx + e.facing * Math.random() * len, y, 1, o.col ?? LC), yield 0);
  A.once(o.atk ?? "atk"), A.sound("magic", 0.6);
  A.shoot({ sprite: "p_ebolt", speed: 620, gravity: 0, life: len / 620, radius: 6 }, e.cx + e.facing * 10, y, e.facing > 0 ? 0 : Math.PI, 0.01, { el: "arcane", opts: { scale: 1.2, tint: o.col ?? LC } });
  yield* window(e, () => [e.cx + (e.facing > 0 ? 0 : -len), y - (o.h ?? 12), len, (o.h ?? 12) * 2], () => e.hit(o.mult ?? 0.9, !1, "arcane", o.st ?? STUN(0.35), 0.4));
  A.play("rec");
  yield o.recT ?? 0.6;
}
// 섬광: 가까우면 눈이 부심 (예고 동안 등을 돌리거나 물러나면 피함)
function* flash(e, A, o = {}) {
  A.stop(1), A.tele(o.tele ?? 0.6);
  for (let t = 0; t < (o.tele ?? 0.6); t += DT) (A.play(o.anim ?? "wind"), Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 20, e.cy + (Math.random() - 0.5) * 20, 1, o.col ?? LC), yield 0);
  A.once(o.atk ?? o.anim ?? "atk"), A.sound("magic", 0.8);
  for (let k = 0; k < 12; k++) e.host.fx.burst("spark", e.cx + Math.cos(k) * 30, e.cy + Math.sin(k) * 20, 1, o.col ?? LC);
  const p = A.p, r = o.r ?? 90, facing = Math.sign(e.cx - p.cx) === (p.facing ?? 1);
  if (Math.abs(p.cx - e.cx) < r && Math.abs(p.cy - e.cy) < 60 && !(p.iframes > 0) && facing) e.hit(o.mult ?? 0.3, !1, "arcane", STUN(o.stun ?? 0.8), 0), used(e, "flashHit");
  yield o.recT ?? 0.6;
}

// ════ 거울 도마뱀붙이 ════ 빠른 근접 — 등이 빛나면 고개를 돌려라
//   ★등 비늘 섬광: 빛을 모음(0.6) → 가까우면 눈부셔 묶임 (등을 돌리면 안 묶임) · 달려와 물기 0.4 · ★벽 타듯 뛰어올라 덮치기 0.45 · 꼬리 끊고 달아나기 (맞으면 — 꼬리가 반짝이며 남음)
//   반응: 3타 연속이면 꼬리 끊기 · 30%: 섬광 → 물기 둘
register("md_gecko", {
  ...X.pxGecko, speed: 72, sight: 230, atkMul: 0.9,
  *brain(e, A) {
    const bite = (K, o = {}) => K.strike({ tele: 0.4, dash: 200, fw: 28, fh: 18, mult: 0.7, knock: 0.8, win: 0.16, recT: 0.5, ...o });
    yield* duel(e, A, {
      keep: [40, 90], seen: "flash", idle: { speed: 22, range: 60 },
      moves: {
        flash: { w: (c) => (c.d < 90 ? 1.8 : 0), cd: [4, 5], run: (K) => flash(e, K.A, { anim: "flash" }) },
        bite: { w: (c) => (c.d < 130 && c.ay < 20 ? 2.2 : 0), cd: [2.2, 3], run: (K) => bite(K) },
        vault: { w: (c) => (c.d > 50 && c.d < 180 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.pounce({ tele: 0.45, vy: 420, r: 26, mult: 0.8, knock: 0.6, recT: 0.6 }) },
        tail: { w: () => 0, cd: [5, 6.5], *run(K) { e.host.fx.burst("chunk", e.cx, e.cy, 4, LC); K.A.zone(e.cx, groundY(e, e.cx), 20, 2, 0.02, { el: "arcane", st: STUN(0.3), kind: "slime" }); for (let t = 0; t < 0.4; t += DT) (e.body.vx = -dirTo(K.A) * 300, yield 0); K.A.stop(1); yield 0.3; } },
      },
      react: { spam: "tail" }, reactCd: [3.5, 4.5],
      *low(K) { yield* flash(e, K.A, { anim: "flash", tele: 0.5, recT: 0.1 }); yield* bite(K, { tele: 0.3, recT: 0.06 }); yield* bite(K, { tele: 0.3 }); },
    });
  },
});

// ════ 거울 방패병 ════ 버티기 — 등 뒤로 돌아가라
//   ★거울 방패: 앞에서 오는 공격을 막음 (등 뒤·위는 뚫림) · 방패 밀치기 0.45 (멀리 날림) · 방패 뒤 짧은 칼 찌르기 0.35 · ★막은 빛 되쏘기: 방패로 막을 때마다 빛이 차고, 셋이면 빛줄기 0.5
//   반응 2: 등 뒤엔 돌아서며 칼 · 3타 연속이면 밀치기
register("md_shield", {
  ...X.pxShieldbearer, speed: 40, sight: 260, atkMul: 1,
  blocks(e, S) {
    const M = e.fz?.mem, b = !!M?.guard && e.stunT <= 0 && S.dir === -e.facing && !S.pierceShield;
    b && M && (M.charge = (M.charge ?? 0) + 1);
    return b;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const guarded = (mv) => { for (const k of Object.keys(mv)) { const r = mv[k].run; mv[k].run = function* (K, c) { M.guard = 0; yield* r(K, c); M.guard = 1; }; } return mv; };
    M.guard = 1;
    yield* duel(e, A, {
      keep: [30, 60], seen: "guard", seenSound: "block", idle: { speed: 12, range: 40 }, stance: "guard",
      moves: guarded({
        bash: { w: (c) => (c.d < 50 && c.ay < 30 ? 2 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.45, wind: "guard", atk: "bash", dash: 160, fw: 28, fh: 36, mult: 0.8, knock: 2.2, sound: "block", tint: LC, recT: 0.6 }) },
        stab: { w: (c) => (c.d < 60 && c.ay < 24 ? 2 : 0), cd: [2, 2.8], run: (K) => K.strike({ tele: 0.35, fw: 44, fh: 14, y: 10, dash: 80, mult: 0.8, knock: 0.8, fx: "slash", tint: LC, recT: 0.5 }) },
        reflect: { w: () => ((M.charge ?? 0) >= 3 ? 4 : 0), cd: [3, 4], kind: "ranged", *run(K) { M.charge = 0; yield* beam(e, K.A, { tele: 0.5, wind: "guard", atk: "bash", mult: 1, len: 220 }); } },
        turn: { w: () => 0, cd: [2, 3], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 30, mult: 0.7, knock: 1.2, fx: "slash", tint: LC, recT: 0.5 }) },
      }),
      react: { behind: "turn", spam: "bash" }, reactCd: [5, 6],
      *low(K) { M.charge = 3; yield* K.strike({ tele: 0.4, wind: "guard", atk: "bash", dash: 160, fw: 28, fh: 36, mult: 0.8, knock: 2.2, recT: 0.1 }); M.charge = 0; yield* beam(e, K.A, { tele: 0.45, wind: "guard", atk: "bash", mult: 1.1 }); },
    });
  },
});

// ════ 프리즘 투구게 ════ 느린 원거리 — 뒤집히면 때려라
//   꼬리 가시 찌르기 0.4 · ★무지개 빛줄기: 등딱지를 기울임(0.6) → 다섯 색 줄기가 흩어짐 · 엉금 돌진 0.5 · ★뒤집힘: 크게 맞으면(3타) 1.4초 버둥댐 (빈틈, 1.5배)
//   30%: 무지개 빛줄기 둘
register("md_horseshoe", {
  ...X.pxHorseshoe, speed: 34, sight: 220, atkMul: 0.9,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.flipT ?? 0) ? dmg * 1.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const prism = (K, o = {}) => K.volley({ tele: 0.6, sprite: "p_ebolt", fan: 5, spread: 0.16, speed: 260, mult: 0.35, el: "arcane", tint: PR[Math.floor(Math.random() * 5)], recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [60, 120], seen: "wind", idle: { speed: 8, range: 30 },
      moves: {
        tail: { w: (c) => (c.d < 50 && c.ay < 24 ? 2 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 16, back: -10, mult: 0.7, st: BLEED(0.03, 1), knock: 1, recT: 0.5 }) },
        prism: { w: (c) => (c.d < 260 ? 2 : 0), cd: [3, 4], kind: "ranged", run: (K) => prism(K) },
        crawl: { w: (c) => (c.d > 40 && c.d < 140 && c.ay < 20 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.5, v: 160, dur: 0.7, mult: 0.7, knock: 1.2, fw: 26, fh: 16, stun: !1, recT: 0.6 }) },
        flip: { w: () => 0, cd: [6, 8], *run(K) { M.flipT = e.host.time.now + 1400; K.A.play("hurt"), K.A.stop(1), K.A.sound("thud", 0.5); yield 1.4; } },
      },
      react: { spam: "flip" }, reactCd: [6, 8],
      *low(K) { yield* prism(K, { recT: 0.15 }); yield* prism(K, { tele: 0.4, aim: [20] }); },
    });
  },
});

// ════ [정예] 거울 마녀 ════ 순간이동 원거리 — 거울이 깨지는 소리를 들어라
//   ★손거울 빛줄기: 0.6 (예고 막대) · ★거울 속으로: 사라졌다(0.5) 내 곁 다른 곳에서 나와 0.45 → 거울 조각 · 거울 조각 부채꼴 0.5 (출혈) · 거울 방패병 부르기 0.9 끊김
//   ★거울 감옥: 내 둘레 네 거울(0.8) → 거울끼리 빛이 오감 · 가까우면 섬광 0.5
//   반응 2: 붙으면 섬광 · 시전엔 거울 속으로 · 자세(50%): ★거울이 갈라져 빛줄기가 둘(위·아래) · 30%: 거울 속으로 셋 → 2초 주저앉음
register("md_witch", {
  ...X.pxWitch, speed: 50, sight: 340, atkMul: 1.8,
  *brain(e, A) {
    const M = e.fz.mem;
    e.sprite?.setAlpha?.(1);
    const shards = (K, o = {}) => K.volley({ tele: 0.5, sprite: "p_thorn", fan: 5, spread: 0.2, speed: 260, mult: 0.45, st: BLEED(0.04, 1.5), tint: LC, recT: 0.6, ...o });
    const hand = function* (K, o = {}) { yield* beam(e, K.A, { tele: o.tele ?? 0.6, mult: 1.1, recT: M.split ? 0.1 : 0.6 }); M.split && (yield* beam(e, K.A, { tele: 0.4, oy: 4, mult: 1.1, col: LV })); };
    const step = function* (K, o = {}) {
      K.A.once("fade"), K.A.sound("breakHit", 0.4), e.host.fx.burst("chunk", e.cx, e.cy, 8, LC);
      e.sprite?.setAlpha?.(0.15);
      yield 0.5;
      const s = Math.random() < 0.5 ? 1 : -1;
      e.body.x = K.A.p.cx + s * 110 - e.body.w / 2, e.body.vx = 0, e.facing = -s;
      e.sprite?.setAlpha?.(1), K.A.once("appear"), e.host.fx.burst("glow", e.cx, e.cy, 10, LC);
      yield* shards(K, { tele: o.tele ?? 0.45, recT: o.recT ?? 0.6 });
    };
    yield* duel(e, A, {
      keep: [120, 180], seen: "appear", seenSound: "magic", idle: { speed: 14, range: 40 },
      air: !0, moves: {
        beam: { w: (c) => (c.d < 260 && c.ay < 40 ? 2 : 0), cd: [3, 4], kind: "ranged", run: (K) => hand(K) },
        step: { w: (c) => (c.d < 300 ? 1.4 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => step(K) },
        shards: { w: (c) => (c.d < 260 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => shards(K) },
        guard: { w: () => (allies(e, 220).length < 2 ? 0.8 : 0), cd: [11, 14], kind: "ranged", *run(K) { if (!(yield* K.channel({ tele: 0.9, anim: "summon", col: LC }))) return; yield* K.summon({ id: "md_shield", n: 1, max: 2, dx: 50, anim: "summon", col: LC, tele: 0 }); } },
        prison: {
          w: (c) => (c.d < 260 ? 1 : 0), cd: [7, 9], kind: "ranged",
          *run(K) {
            const p = K.A.p.cx, gy = groundY(e, p), xs = [p - 70, p + 70];
            K.A.stop(1), K.A.play("summon");
            for (const x of xs) K.A.tele(0.8, { bar: [x, 16] });
            for (let t = 0; t < 0.8; t += DT) (Math.random() < 0.5 && e.host.fx.burst("glow", xs[Math.floor(Math.random() * 2)], gy - 20 - Math.random() * 30, 1, LC), yield 0);
            K.A.sound("magic", 0.8);
            for (const y of [14, 40]) {
              for (let k = 0; k < 8; k++) e.host.fx.burst("spark", p - 70 + k * 20, gy - y, 1, LC);
              yield* window(e, () => [p - 70, gy - y - 8, 140, 16], () => e.hit(0.7, !1, "arcane", STUN(0.4), 0.3), 0.1);
              yield 0.35;
            }
            yield 0.5;
          },
        },
        flash: { w: () => 0, cd: [3, 4], run: (K) => flash(e, K.A, { tele: 0.5, mult: 0.5 }) },
      },
      react: { close: "flash", cast: "step" }, closeD: 40, reactCd: [5, 6],
      posture: { at: 0.5, *run(K) { M.split = 1; K.A.play("summon"), K.A.sound("breakHit", 0.9); e.host.fx.burst("chunk", e.cx, e.cy, 14, LC); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) yield* step(K, { tele: k ? 0.35 : 0.45, recT: 0.1 }); K.A.play("hurt"), K.A.stop(1); yield 2; },
    });
  },
});

// ════ 수정뿔 엘크 ════ 돌진 — 뿔이 숙여지면 옆으로
//   ★수정 뿔 들이받기: 고개 숙임(0.6) → 일직선 돌진 · ★앞발 구르기: 앞발 듦(0.55) → 뿔에서 빛이 터짐 (둘레, 눈부심) · 뒷발 차기 0.35 (뒤) · 뿔 올려치기 0.45
//   반응: 등 뒤엔 뒷발 · 30%: 돌진 → 구르기 → 돌진
register("md_elk", {
  ...X.pxElk, speed: 64, sight: 260, atkMul: 1.1, heavy: 1,
  *brain(e, A) {
    const ram = (K, o = {}) => K.rush({ tele: 0.6, v: 300, dur: 1, mult: 1, knock: 2, fw: 34, fh: 34, stunT: 1.2, dust: LC, recT: 0.8, ...o });
    const stomp = (K, o = {}) => K.area({ tele: 0.55, wind: "rear", atk: "stomp", r: 60, h: 50, mult: 0.8, el: "arcane", st: STUN(0.5), knock: 1.4, tint: LC, dust: LC, shake: 2, recT: 0.7, ...o });
    yield* duel(e, A, {
      keep: [60, 130], seen: "rear", idle: { speed: 20, range: 60 },
      moves: {
        ram: { w: (c) => (c.d > 70 && c.d < 260 && c.ay < 24 ? 2.2 : 0), cd: [3.5, 4.5], run: (K) => ram(K) },
        stomp: { w: (c) => (c.d < 70 ? 2 : 0), cd: [3, 4], run: (K) => stomp(K) },
        toss: { w: (c) => (c.d < 60 && c.ay < 24 ? 1.4 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.45, fw: 40, fh: 40, y: -10, up: 1, mult: 0.8, knock: 1, fx: "heavy", tint: LC, recT: 0.6 }) },
        kick: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.35, fw: 40, fh: 26, back: -46, mult: 0.8, knock: 1.8, recT: 0.5 }) },
      },
      react: { behind: "kick" },
      *low(K) { yield* ram(K, { recT: 0.1 }); e.facing = dirTo(K.A); yield* stomp(K, { tele: 0.4, recT: 0.1 }); e.facing = dirTo(K.A); yield* ram(K, { tele: 0.45 }); },
    });
  },
});

// ════ 반딧불 하늘오징어 ════ 비행 — 몸이 쭉 펴지면 비켜라
//   ★빛 먹물 뿜기: 0.5 → 맞으면 눈부심 (화면 흐림) · ★쏜살 들이받기: 몸을 쭉 폄(0.55) → 일직선으로 날아듦 · 촉수 휘감기 0.4 · 빛 방울 떨구기 셋 0.45
//   반응: 붙으면 먹물 · 30%: 쏜살 셋
register("md_squid", {
  ...X.pxSquid, speed: 66, sight: 260, atkMul: 0.8,
  *brain(e, A) {
    const dart = (K, o = {}) => K.strafe({ tele: 0.55, v: 360, mult: 0.8, el: "arcane", ...o });
    const ink = function* (K) { const hit = yield* K.strike({ tele: 0.5, fw: 70, fh: 40, mult: 0.3, el: "arcane", knock: 0.4, tint: LC, recT: 0.5 }); hit && K.A.blind(1.5); };
    yield* duel(e, A, {
      fly: !0, keep: [80, 140], alt: 60, seen: "wind", idle: { rx: 40, ry: 12, speed: 24 },
      moves: {
        ink: { w: (c) => (c.d < 80 ? 1.6 : 0), cd: [3.5, 4.5], run: ink },
        dart: { w: (c) => (c.d < 240 ? 2.2 : 0), cd: [3, 4], run: (K) => dart(K) },
        wrap: { w: (c) => (c.d < 40 ? 1.4 : 0), cd: [3, 4], run: (K) => K.strike({ tele: 0.4, fw: 30, fh: 36, mult: 0.6, st: STUN(0.4), knock: 0.4, recT: 0.5 }) },
        drops: { w: (c) => (c.d < 160 ? 1.2 : 0), cd: [4, 5], kind: "ranged", *run(K) { K.A.flyTo(K.A.p.cx, K.A.p.body.y - 90, 140); yield 0.3; K.A.stop(1), K.A.tele(0.45); yield 0.45; for (let k = 0; k < 3; k++) (K.A.shoot({ sprite: "p_orb", speed: 0, gravity: 420, life: 2, radius: 5 }, e.cx + (k - 1) * 20, e.cy + 8, Math.PI / 2, 0.4, { el: "arcane", opts: { tint: LC, scale: 0.6 } }), yield 0.15); yield 0.4; } },
      },
      react: { close: "ink" }, closeD: 36, reactCd: [3, 4],
      *low(K) { for (let k = 0; k < 3; k++) yield* dart(K, { tele: k ? 0.4 : 0.55 }); },
    });
  },
});

// ════ 렌즈 술사 ════ 원거리 — 렌즈가 모일 때 파고들어라
//   ★렌즈 집광 빛줄기: 빛을 모음(0.8) → 길고 굵게 (맞으면 크게) · 렌즈 빛 구슬 흩뿌리기 셋 0.45 · ★섬광 물러나기: 가까우면 0.45 → 눈부심 + 뒤로 · ★초점 맞추기: 내 발밑 빛 원(0.7) → 타오름
//   반응: 붙으면 섬광 · 30%: 빛줄기 셋 (높이 다르게)
register("md_lensmage", {
  ...X.pxLensMage, speed: 34, sight: 320, atkMul: 0.9,
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [140, 200], seen: "wind", idle: { speed: 10, range: 40 },
      moves: {
        beam: { w: (c) => (c.d < 300 && c.ay < 40 ? 1.8 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => beam(e, K.A, { tele: 0.8, len: 300, h: 16, mult: 1.2 }) },
        orbs: { w: (c) => (c.d < 280 ? 2 : 0), cd: [2.6, 3.4], kind: "ranged", run: (K) => K.volley({ tele: 0.45, sprite: "p_orb", n: 3, gaps: [0.14], speed: 220, mult: 0.45, el: "arcane", tint: LC, scale: 0.7, recT: 0.5 }) },
        focus: {
          w: (c) => (c.d < 280 ? 1.2 : 0), cd: [4.5, 6], kind: "ranged",
          *run(K) {
            const x = K.A.p.cx, gy = groundY(e, x);
            K.A.stop(1), K.A.tele(0.7, { bar: [x, 40] });
            for (let t = 0; t < 0.7; t += DT) (K.A.play("wind"), Math.random() < 0.6 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * (40 - t * 40), gy - 2, 1, 0xfff0a0), yield 0);
            K.A.once("atk"), K.A.sound("magic", 0.6);
            yield* window(e, () => [x - 20, gy - 50, 40, 50], () => e.hit(0.9, !1, "fire", void 0, 0.3), 0.14);
            yield 0.6;
          },
        },
        flash: { w: () => 0, cd: [3, 4], *run(K) { yield* flash(e, K.A, { tele: 0.45, recT: 0.05 }); for (let t = 0; t < 0.35; t += DT) (e.body.vx = -dirTo(K.A) * 220, yield 0); K.A.stop(1); yield 0.3; } },
      },
      react: { close: "flash" }, closeD: 40, reactCd: [3, 4],
      *low(K) { for (const [k, oy] of [[0, 20], [1, 4], [2, 36]]) yield* beam(e, K.A, { tele: k ? 0.4 : 0.6, oy, len: 300, recT: k < 2 ? 0.1 : 0.7 }); },
    });
  },
});

// ════ [정예] 수정 갈기 사자 ════ 사냥꾼 — 웅크림이 길면 크게 온다
//   ★낮게 웅크렸다 덮치기: 0.6 → 크게 뛰어 덮침 · 앞발 두 번 할퀴기 0.4/0.32 (출혈) · ★갈기 포효: 0.8 끊김 → 눈부심 + 수정 가시 사방 · 옆으로 맴돌다 달려들기 0.4
//   꼬리 후려치기 0.35 · 물어 흔들기: 0.45 → 물리면 흔들려 던져짐
//   반응 2: 등 뒤엔 꼬리 · 3타 연속이면 포효 · 자세(50%): ★갈기가 깨져 빛남, 덮친 자리에 수정 가시가 솟음 · 30%: 덮치기 셋 → 2초 숨참
register("md_lion", {
  ...X.pxLion, speed: 70, sight: 340, atkMul: 1.9, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    const pounce = function* (K, o = {}) {
      yield* K.pounce({ tele: 0.6, crouch: "wind", air: "pounce", land: "atk", vy: 400, r: 44, mult: 1.3, knock: 1.4, recT: M.cracked ? 0.1 : 0.9, ...o });
      if (M.cracked) yield* K.spike({ tele: 0.35, n: 3, gap: 0.1, h: 40, w: 18, mult: 0.7, col: LC, tellC: LV });
    };
    const roar = function* (K, tl = 0.8) {
      if (!(yield* K.channel({ tele: tl, anim: "roar", col: LC }))) return;
      K.A.sound("bossRoar", 0.9), K.A.shake(2);
      const p = K.A.p;
      Math.abs(p.cx - e.cx) < 120 && !(p.iframes > 0) && (e.hit(0.4, !1, "arcane", STUN(0.6), 0.6), used(e, "roarHit"));
      for (let k = 0; k < 8; k++) K.A.shoot({ sprite: "p_thorn", speed: 220, life: 1.2, radius: 4 }, e.cx, e.cy, (k / 8) * Math.PI * 2, 0.45, { st: BLEED(0.03, 1), opts: { tint: LC } });
      yield 0.6;
    };
    yield* duel(e, A, {
      keep: [60, 130], seen: "roar", seenSound: "bossRoar", idle: { speed: 20, range: 60 },
      moves: {
        pounce: { w: (c) => (c.d > 60 && c.d < 240 ? 2 : 0), cd: [3.5, 4.5], run: (K) => pounce(K) },
        claws: { w: (c) => (c.d < 60 && c.ay < 34 ? 2.2 : 0), cd: [2.4, 3.2], *run(K) { yield* K.strike({ tele: 0.4, fw: 44, fh: 34, mult: 0.7, st: BLEED(0.04, 1.5), knock: 0.1, fx: "slash", tint: LC, recT: 0.08 }); yield* K.strike({ tele: 0.32, fw: 44, fh: 34, mult: 0.9, st: BLEED(0.04, 1.5), knock: 1.4, fx: "slash", tint: LC, recT: 0.7 }); } },
        roar: { w: (c) => (c.d < 140 ? 1 : 0), cd: [8, 10], run: (K) => roar(K) },
        circle: { w: (c) => (c.d < 160 ? 1.2 : 0), cd: [4, 5], *run(K) { const d = Math.random() < 0.5 ? 1 : -1; for (let t = 0; t < 0.6; t += DT) (e.body.vx = d * 120, K.A.play("move"), yield 0); e.facing = dirTo(K.A); yield* K.strike({ tele: 0.4, dash: 260, fw: 40, fh: 34, mult: 1, knock: 1.4, win: 0.16, fx: "slash", tint: LC, recT: 0.7 }); } },
        maul: {
          w: (c) => (c.d < 50 && c.ay < 30 ? 1 : 0), cd: [6, 8],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.45, fw: 36, fh: 34, mult: 0.6, knock: 0, recT: 0.05 });
            if (!hit) return void (yield 0.7);
            used(e, "maulHit");
            for (let t = 0, z = 0; t < 0.8 && !K.A.p.dead; t += DT) { if (K.A.p.iframes > 0 && t > 0.2) break; K.A.p.body.x = e.cx + e.facing * 24 - K.A.p.body.w / 2, K.A.p.body.vx = 0; (z -= DT) <= 0 && ((z = 0.3), e.hit(0.3, !1, "phys", void 0, 0)); yield 0; }
            K.A.p.body.vx = e.facing * 360, K.A.p.body.vy = -200;
            yield 0.6;
          },
        },
        tail: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.35, fw: 44, fh: 24, back: -44, mult: 0.7, knock: 1.6, recT: 0.5 }) },
      },
      react: { behind: "tail", spam: "roar" }, reactCd: [4, 5],
      posture: { at: 0.5, *run(K) { M.cracked = 1; K.A.play("roar"), K.A.sound("breakHit", 0.9); glowOn(e, LC, 99); yield 0.9; } },
      *low(K) { for (let k = 0; k < 3; k++) (e.facing = dirTo(K.A)), yield* pounce(K, { tele: k ? 0.45 : 0.6, recT: k < 2 ? 0.1 : 2 }); },
    });
  },
});

// ════ 은거울 코브라 ════ 중거리 — 두건이 펴지면 고개를 돌려라
//   ★두건 거울 섬광: 두건을 폄(0.6) → 눈부셔 묶임 (등을 돌리면 안 묶임) · ★독니 내리꽂기: 고개 쳐듦(0.5) → 길게 내리꽂음 (독) · 독 뱉기 0.4 · 꼬리 휘감아 당기기 0.45
//   30%: 섬광 → 내리꽂기 둘
register("md_cobra", {
  ...X.pxCobra, speed: 44, sight: 240, atkMul: 1,
  *brain(e, A) {
    const strike = (K, o = {}) => K.strike({ tele: 0.5, dash: 160, fw: 44, fh: 24, mult: 0.9, el: "poison", st: POIS(0.06, 2), knock: 1, fx: "slash", tint: 0x90e070, win: 0.16, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [60, 110], seen: "hood", idle: { speed: 14, range: 50 },
      moves: {
        hood: { w: (c) => (c.d < 100 ? 1.6 : 0), cd: [4, 5], run: (K) => flash(e, K.A, { anim: "hood", r: 110 }) },
        strike: { w: (c) => (c.d < 130 && c.ay < 24 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => strike(K) },
        spit: { w: (c) => (c.d > 60 && c.d < 240 ? 1.6 : 0), cd: [3, 4], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "sl_glob", speed: 260, g: 200, mult: 0.45, el: "poison", st: POIS(0.05, 2), tint: 0x90e070, scale: 0.6, recT: 0.5 }) },
        coil: {
          w: (c) => (c.d > 40 && c.d < 110 && c.ay < 20 ? 1 : 0), cd: [4.5, 6],
          *run(K) {
            const hit = yield* K.strike({ tele: 0.45, fw: 110, fh: 14, mult: 0.2, knock: 0, recT: 0.05 });
            if (!hit) return void (yield 0.6);
            for (let t = 0; t < 0.3; t += DT) (K.A.p.body.vx = (e.cx + e.facing * 30 - K.A.p.cx) * 7, yield 0);
            yield* strike(K, { tele: 0.3, dash: 0 });
          },
        },
      },
      *low(K) { yield* flash(e, K.A, { anim: "hood", tele: 0.5, recT: 0.1 }); yield* strike(K, { tele: 0.35, recT: 0.06 }); yield* strike(K, { tele: 0.32 }); },
    });
  },
});

// ════ 프리즘 점액 ════ 통통 튀는 원거리 — 무지개 사이로
//   ★무지개 다섯 줄기: 몸이 빛남(0.55) → 부채꼴로 · 통통 튀어 덮치기 0.4 · ★맞으면 빛 조각이 튐 (가까우면 따끔) · 쪼개지기: 체력 30%에 작은 빛 둘로 흩어짐 (빛 구슬)
register("md_prism", {
  ...X.pxPrismSlime, speed: 40, sight: 220, atkMul: 0.8,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M && e.host.time.now - (M.chipAt ?? 0) > 700) (M.chipAt = e.host.time.now), e.host.fx.burst("spark", e.cx, e.cy, 5, PR[Math.floor(Math.random() * 5)]), e.playerInRect(e.cx - 30, e.body.y - 30, 60, 30) && e.hit(0.12, !1, "arcane", void 0, 0.2);
    return dmg;
  },
  *brain(e, A) {
    yield* duel(e, A, {
      keep: [60, 120], seen: "wind", idle: { speed: 14, range: 50 },
      air: !0, moves: {
        rainbow: { w: (c) => (c.d < 240 ? 2.2 : 0), cd: [2.8, 3.6], kind: "ranged", *run(K) { K.A.face(), K.A.stop(1), K.A.tele(0.55); for (let t = 0; t < 0.55; t += DT) (K.A.play("wind"), glowOn(e, PR[Math.floor(t * 9) % 5], 0.1), yield 0); K.A.once("atk"), K.A.sound("magic", 0.6); const a = Math.atan2(K.A.p.cy - e.cy, K.A.p.cx - e.cx); for (let k = 0; k < 5; k++) K.A.shoot({ sprite: "p_ebolt", speed: 260, life: 1.2, radius: 5 }, e.cx, e.cy, a + (k - 2) * 0.18, 0.35, { el: "arcane", opts: { tint: PR[k] } }); yield 0.6; } },
        bounce: { w: (c) => (c.d > 30 && c.d < 150 ? 1.8 : 0), cd: [2.6, 3.4], run: (K) => K.pounce({ tele: 0.4, vy: 340, r: 26, mult: 0.7, knock: 0.6, recT: 0.6 }) },
      },
      *low(K) { K.A.play("hurt"), K.A.sound("splat", 0.8); K.A.tele(0.5); yield 0.5; for (let k = 0; k < 8; k++) K.A.shoot({ sprite: "p_orb", speed: 160, life: 1.4, radius: 5 }, e.cx, e.cy, (k / 8) * Math.PI * 2, 0.35, { el: "arcane", opts: { tint: PR[k % 5], scale: 0.6 } }); yield 0.6; },
    });
  },
});

// ════ 눈가린 수도사 ════ 맞받아치는 근접 — 함부로 치지 마라
//   ★재빠른 주먹 셋 0.35/0.25/0.25 · ★돌려차기: 몸을 날림(0.5) → 멀리 날림 · ★맞받아치기: 연속으로 치면 곧장 막고 반격 (0.2 — 매우 빠름) · 발 쓸기 0.4 (넘어뜨림)
//   눈부심에 안 홀림 · 30%: 주먹 셋 → 돌려차기
register("md_monk", {
  ...X.pxMonk, speed: 78, sight: 260, atkMul: 1,
  *brain(e, A) {
    const jabs = function* (K, end = 0.6) { for (let k = 0; k < 3; k++) yield* K.strike({ tele: k ? 0.25 : 0.35, fw: 28, fh: 26, dash: 60, mult: 0.45, knock: k === 2 ? 1.2 : 0.05, recT: k === 2 ? end : 0.04 }); };
    const kick = (K, o = {}) => K.strike({ tele: 0.5, wind: "wind", atk: "kick", dash: 180, fw: 40, fh: 30, mult: 1, knock: 2.4, fx: "heavy", tint: 0xf0e0c0, win: 0.16, recT: 0.7, ...o });
    yield* duel(e, A, {
      keep: [30, 70], seen: "wind", idle: { speed: 20, range: 50 },
      moves: {
        jabs: { w: (c) => (c.d < 50 && c.ay < 30 ? 2.2 : 0), cd: [2.2, 3], run: (K) => jabs(K) },
        kick: { w: (c) => (c.d < 140 && c.ay < 30 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => kick(K) },
        sweep: { w: (c) => (c.d < 50 && c.ay < 20 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.strike({ tele: 0.4, fw: 44, fh: 12, mult: 0.6, st: STUN(0.5), knock: 0.4, recT: 0.6 }) },
        counter: { w: () => 0, cd: [3, 4], *run(K) { K.A.play("rec"), K.A.sound("block", 0.6), e.host.fx.burst("spark", e.cx + e.facing * 12, e.cy, 6, 0xffffff); yield* K.strike({ tele: 0.2, fw: 34, fh: 30, mult: 0.8, knock: 1.6, recT: 0.5 }); } },
      },
      react: { spam: "counter" }, reactCd: [3, 4],
      *low(K) { yield* jabs(K, 0.06); yield* kick(K, { tele: 0.35 }); },
    });
  },
});

// ════ [정예] 수정 용거북 ════ 요새 — 첨탑이 빛을 모으면 움직여라
//   ★첨탑 빛기둥: 하늘로 쏨(0.8) → 내 둘레 다섯 자리에 차례로 빛줄기 · 용머리 물어뜯기 0.55 · 땅 구르기 0.65 → 수정 파편 · ★등딱지 숨기: 1.6초 (0.3배) 그동안 첨탑에서 빛 구슬 사방
//   꼬리 휩쓸기(뒤) 0.45 · 목 길게 빼 물기 0.5
//   반응 2: 등 뒤엔 꼬리 · 3타 연속이면 숨기 · 자세(50%): ★첨탑이 깨져 빛기둥이 둘씩, 구르기마다 파편 두 배 · 30%: 숨기 → 빛기둥 → 구르기 → 2초 숨참
register("md_turtle", {
  ...X.pxTurtle, speed: 22, sight: 340, atkMul: 1.9, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.shellT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const pillars = function* (K, tl = 0.8) {
      K.A.stop(1), K.A.play("glow"), K.A.sound("magic", 0.6);
      const p = K.A.p.cx, xs = [-100, -50, 0, 50, 100].map((d) => p + d).sort(() => Math.random() - 0.5);
      for (const x of xs) K.A.tele(tl, { bar: [x, 22] });
      yield tl * 0.5;
      for (const x of xs) {
        const gy = groundY(e, x);
        for (let t = 0; t < (M.cracked ? 0.18 : 0.26); t += DT) (Math.random() < 0.6 && e.host.fx.burst("glow", x, gy - Math.random() * 80, 1, LC), yield 0);
        K.A.sound("magic", 0.3);
        yield* window(e, () => [x - 11, gy - 100, 22, 100], () => e.hit(0.9, !1, "arcane", STUN(0.3), 0.3), 0.1);
      }
      yield 0.6;
    };
    const roll = (K, o = {}) => K.area({ tele: 0.65, wind: "stomp", atk: "stomp", r: 70, h: 26, ground: 1, mult: 1.2, shake: 3, tint: LC, dust: LV, recT: 1, after: function* (h, x, y) { const n = M.cracked ? 8 : 4; for (let k = 0; k < n; k++) K.A.shoot({ sprite: "p_thorn", speed: 200 + k * 15, gravity: 480, life: 2, radius: 4 }, x, y - 10, -Math.PI / 2 + (k - (n - 1) / 2) * 0.3, 0.4, { st: BLEED(0.03, 1), opts: { tint: LC } }); }, ...o });
    const shell = function* (K) {
      M.shellT = e.host.time.now + 1600;
      K.A.play("hurt"), K.A.stop(1), K.A.sound("block", 0.7);
      for (let k = 0; k < 3; k++) { K.A.tele(0.5); yield 0.5; for (let j = 0; j < 6; j++) K.A.shoot({ sprite: "p_orb", speed: 150, life: 1.5, radius: 5 }, e.cx, e.body.y - e.body.h, (j / 6) * Math.PI * 2 + k * 0.5, 0.35, { el: "arcane", opts: { tint: LC, scale: 0.6 } }); }
      yield 0.2;
    };
    yield* duel(e, A, {
      keep: [40, 140], seen: "glow", seenSound: "bossRoar", idle: { speed: 6, range: 30 },
      moves: {
        pillars: { w: (c) => (c.d < 300 ? 1.8 : 0), cd: [5, 6.5], kind: "ranged", *run(K) { yield* pillars(K); M.cracked && (yield* pillars(K, 0.5)); } },
        bite: { w: (c) => (c.d < 80 && c.ay < 34 ? 2.2 : 0), cd: [2.6, 3.4], run: (K) => K.strike({ tele: 0.55, fw: 50, fh: 34, mult: 1.3, knock: 1.4, fx: "heavy", tint: LC, recT: 0.8 }) },
        roll: { w: (c) => (c.d < 110 ? 1.6 : 0), cd: [3.5, 4.5], run: (K) => roll(K) },
        shell: { w: (c) => (c.d < 160 ? 0.8 : 0), cd: [8, 10], run: shell },
        neck: { w: (c) => (c.d > 70 && c.d < 140 && c.ay < 24 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.strike({ tele: 0.5, fw: 110, fh: 20, mult: 1, knock: 1, fx: "slash", tint: LC, recT: 0.8 }) },
        tail: { w: () => 0, cd: [2.5, 3.5], run: (K) => K.strike({ tele: 0.45, fw: 50, fh: 26, back: -60, mult: 0.9, knock: 1.8, recT: 0.6 }) },
      },
      react: { behind: "tail", spam: "shell" }, reactCd: [5, 6],
      posture: { at: 0.5, *run(K) { M.cracked = 1; K.A.play("glow"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.body.y - e.body.h, 14, LC); yield 0.9; } },
      *low(K) { yield* shell(K); yield* pillars(K, 0.6); yield* roll(K, { tele: 0.5, recT: 2 }); },
    });
  },
});
