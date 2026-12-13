// 2차 융합 마법 규칙 — 어둠: 그림자 구체 · 흡혼 · 저주 낙인(낙인) · 어둠의 손아귀(어둠손)
import { U, MG, WWM, PI, tx, ty, cool, hitTs, first, throwPath, lashEnd, stashAround, pull } from "./kit.js";
const EL = "dark";

// ── 그림자 구체: 느리게 떠서 적을 쫓아간다 ──
const orb = (A, x, y, ang, m, o = {}) => MG.shadowBall(A, x, y, ang, { m, s: o.s ?? 1, speed: o.speed ?? 200, life: o.life ?? 1.6, home: o.home ?? 3 });
const M29 = {
  cut: ["벤 자리에서 그림자 구체가 떠나 적을 쫓는다", (A, K, c) => cool(K, "m29c", 500) && orb(A, c.x, c.y, c.ang, c.m * 0.5)],
  thrust: ["찌른 끝에서 빠른 그림자 구체가 곧게 쫓아간다", (A, K, c) => cool(K, "m29t", 450) && orb(A, c.x, c.y, c.ang, c.m * 0.55, { speed: 300, home: 5 })],
  slam: ["찍은 자리에서 그림자 구체 셋이 솟아 흩어져 쫓는다", (A, K, c) => { if (!cool(K, "m29s", 800)) return; [-0.7, 0, 0.7].forEach((u) => orb(A, c.x, c.gy - 14, -PI / 2 + u, c.m * 0.35, { speed: 160 })); }],
  rise: ["올려친 끝에서 큰 그림자 구체가 위에서 덮쳐 온다", (A, K, c) => cool(K, "m29r", 700) && orb(A, c.x, c.y - 20, -PI / 2, c.m * 0.7, { s: 2, speed: 140, home: 4 })],
  hook: ["끌려온 적의 등 뒤에 그림자 구체가 맺혀 따라붙는다", (A, K, c) => { const t = first(c); t && cool(K, "m29h", 600) && orb(A, tx(t) + c.d * 40, ty(t) - 10, c.d > 0 ? PI : 0, c.m * 0.5, { speed: 120 }); }],
  sweep: ["도는 몸 둘레에서 그림자 구체 넷이 퍼져 나간다", (A, K, c) => cool(K, "m29w", 1000) && [0, 1, 2, 3].forEach((i) => orb(A, c.px, c.py, (i * PI) / 2 + PI / 4, c.m * 0.3, { speed: 150 }))],
  lash: ["줄 끝에서 그림자 구체가 떨어져 나와 맴돌다 쫓는다", (A, K, c) => { const q = lashEnd(c); cool(K, "m29l", 550) && orb(A, q.x, q.y, c.ang + PI, c.m * 0.45, { speed: 120, home: 4 }); }],
  throw: ["날아간 길 위에 그림자 구체가 떨어져 남아 쫓는다", (A, K, c) => { if (!cool(K, "m29x", 900)) return; for (let i = 0; i < 2; i++) { const q = throwPath(c, i, 2); A.later(q.ms, () => orb(A, q.x, q.y, -PI / 2, c.m * 0.35, { speed: 110 })); } }],
  shot: ["박힌 자리에서 그림자 구체가 새로 떠 다른 적을 쫓는다", { trail: EL, end: (A, K, x, y, c) => cool(K, "m29sh", 500) && orb(A, x, y - 6, c.d > 0 ? PI : 0, c.m * 0.45, { speed: 160 }) }],
  sp: ["단계마다 구체가 둘레에 맺히고 끝에 모두 풀려 쫓아간다", {
    ph: (A, K) => stashAround(A, K, "m29", U.orbKey(A.sc, EL, 1), EL, 5).add(1),
    end: (A, K, q) => { const S = stashAround(A, K, "m29", U.orbKey(A.sc, EL, 1), EL, 5); S.take((s, x, y, i) => { s.destroy(); A.later(i * 60, () => orb(A, x, y, -PI / 2 + (i - 2) * 0.4, q.m * 0.6, { speed: 220, home: 5 })); }); },
  }],
};

// ── 흡혼: 넋을 뽑아 비틀거리게 하고 내 체력이 된다 ──
const drain = (A, t, m, n = 1) => { if (!t || t.dead) return; A.hit(t, m, { el: EL, kb: 0, stag: 0.35 }); MG.souls(A, t, n, WWM.heal); };
const M30 = {
  cut: ["벤 적의 넋이 빠져나와 내게 날아온다", (A, K, c) => cool(K, "m30c", 350) && drain(A, first(c), c.m * 0.2)],
  thrust: ["찔린 적이 넋을 크게 뺏겨 휘청인다", (A, K, c) => { const t = first(c); t && cool(K, "m30t", 400) && (drain(A, t, c.m * 0.3, 2), U.light(t) && (t.body.vx = -c.d * 60)); }],
  slam: ["찍힌 둘레 적들의 넋이 한꺼번에 뽑힌다", (A, K, c) => cool(K, "m30s", 700) && A.K.trect(c.x - 46, c.x + 46, c.gy - 50, c.gy + 6).slice(0, 4).forEach((t) => drain(A, t, c.m * 0.2))],
  rise: ["띄운 적의 넋이 몸보다 먼저 위로 빠진다", (A, K, c) => { const t = first(c); t && cool(K, "m30r", 400) && (A.puff("wisp", tx(t), ty(t) - 16, 8, EL), drain(A, t, c.m * 0.25, 2)); }],
  hook: ["끌려오는 적의 넋이 줄을 타고 먼저 넘어온다", (A, K, c) => { const t = first(c); t && cool(K, "m30h", 450) && (A.bolt(tx(t), ty(t), c.px, c.py, EL, 1, 220), drain(A, t, c.m * 0.3, 2)); }],
  sweep: ["둘레 적의 넋이 소용돌이처럼 빨려 든다", (A, K, c) => { if (!cool(K, "m30w", 800)) return; A.implode(c.px, c.py, c.reach + 20, EL); A.K.near(c.px, c.py, c.reach + 20, 4).forEach((t) => drain(A, t, c.m * 0.15)); }],
  lash: ["줄 끝에 맞은 적의 넋을 낚아챈다", (A, K, c) => { const q = lashEnd(c); cool(K, "m30l", 400) && drain(A, A.K.near(q.x, q.y, 40, 1)[0], c.m * 0.25); }],
  throw: ["돌아오는 무기에 넋이 꿰여 함께 돌아온다", (A, K, c) => { const q = throwPath(c, 0, 1); A.later(q.ms, () => cool(K, "m30x", 600) && A.K.trect(Math.min(c.px, q.x), Math.max(c.px, q.x), c.py - 30, c.py + 30).slice(0, 3).forEach((t) => drain(A, t, c.m * 0.2))); }],
  shot: ["맞은 적의 넋이 빠져나와 내게 돌아온다", { trail: EL, hit: (A, K, t, x, y, c) => cool(K, "m30sh", 300) && drain(A, t, c.m * 0.2) }],
  sp: ["특수 내내 둘레 넋을 빨아들이고 끝에 크게 뽑는다", {
    ph: (A, K, q) => A.K.near(q.px, q.py, 120, 2).forEach((t) => drain(A, t, q.m * 0.15)),
    end: (A, K, q) => { A.implode(A.p.cx, A.p.cy, 120, EL); A.K.near(A.p.cx, A.p.cy, 160, 6).forEach((t) => drain(A, t, q.m * 0.35, 2)); },
  }],
};

// ── 낙인: 겹겹이 쌓이다 큰 한 방에 터진다 ──
const mark = (A, t, n = 1) => MG.brand(A, t, n);
const popAll = (A, ts, m) => ts.forEach((t, i) => A.later(i * 60, () => MG.brandPop(A, t, m)));
const M31 = {
  cut: ["벨 때마다 낙인이 한 겹씩 쌓인다", (A, K, c) => hitTs(c, 3).forEach((t) => mark(A, t))],
  thrust: ["찌르면 낙인이 두 겹 깊이 박힌다", (A, K, c) => { const t = first(c); t && mark(A, t, 2); }],
  slam: ["찍으면 둘레 적의 낙인이 모두 터진다", (A, K, c) => { const ts = A.K.trect(c.x - 60, c.x + 60, c.gy - 60, c.gy + 6); ts.forEach((t) => (t._wzBr?.n ? 0 : mark(A, t))); cool(K, "m31s", 300) && popAll(A, ts.filter((t) => t._wzBr?.n >= 2), c.m * 0.5); }],
  rise: ["올려친 적의 낙인이 하늘로 뽑히며 터진다", (A, K, c) => { const t = first(c); if (!t) return; t._wzBr?.n ? MG.brandPop(A, t, c.m * 0.45) : mark(A, t); }],
  hook: ["끌려온 적에게 낙인이 붙고 곁의 적에게도 옮는다", (A, K, c) => { const t = first(c); t && (mark(A, t), A.K.near(tx(t), ty(t), 80, 2, new Set([t])).forEach((u) => mark(A, u))); }],
  sweep: ["둘레 적 모두에게 낙인이 한 겹씩", (A, K, c) => cool(K, "m31w", 300) && A.K.near(c.px, c.py, c.reach + 20, 6).forEach((t) => mark(A, t))],
  lash: ["줄 끝에 맞으면 낙인이 쌓이고 다섯 겹이면 터진다", (A, K, c) => { const q = lashEnd(c), t = A.K.near(q.x, q.y, 40, 1)[0]; t && (mark(A, t) >= 5 ? MG.brandPop(A, t, c.m * 0.5) : 0); }],
  throw: ["날아간 길의 적 모두에게 낙인이 새겨진다", (A, K, c) => { const q = throwPath(c, 0, 1); A.later(q.ms, () => A.K.trect(Math.min(c.px, q.x), Math.max(c.px, q.x), c.py - 30, c.py + 30).forEach((t) => mark(A, t))); }],
  shot: ["맞을 때마다 낙인이 쌓이고 다섯 겹이면 터진다", { trail: EL, hit: (A, K, t) => { mark(A, t) >= 5 && MG.brandPop(A, t, WWM.m.shot * 0.5); } }],
  sp: ["단계마다 둘레에 낙인이 쌓이고 끝에 모든 낙인이 터진다", {
    ph: (A, K, q) => A.K.near(q.px, q.py, 140, 5).forEach((t) => mark(A, t)),
    end: (A, K, q) => popAll(A, A.K.near(q.px, q.py, 260, 10).filter((t) => t._wzBr?.n), q.m * 0.45),
  }],
};

// ── 어둠손: 땅에서 손이 솟아 붙잡고 끌어온다 ──
const hand = (A, t, m, hold = 0.6, to) => MG.shadowHand(A, t, { m, hold, pullTo: to });
const dark = (A, K, x, y, r, m) => { A.implode(x, y, r, EL); pull(A, K, x, y, r, 340); A.later(280, () => (A.area(x, y, r * 0.5, m, { el: EL, stag: 0.4 }), A.puff("wisp", x, y, 10, EL))); };
const M32 = {
  cut: ["벤 적의 발밑에서 손이 솟아 붙잡는다", (A, K, c) => { const t = first(c); t && cool(K, "m32c", 900) && hand(A, t, c.m * 0.2, 0.5); }],
  thrust: ["찌른 끝 너머 적을 손이 붙잡아 칼끝으로 끌어온다", (A, K, c) => { const t = A.K.near(c.x + c.d * 50, c.y, 60, 1)[0]; t && cool(K, "m32t", 900) && hand(A, t, c.m * 0.2, 0.4, c.x); }],
  slam: ["찍은 자리로 둘레 적들이 어둠에 빨려 든다", (A, K, c) => cool(K, "m32s", 1000) && dark(A, K, c.x, c.gy - 14, 70, c.m * 0.4)],
  rise: ["띄우려던 적을 손이 붙잡아 땅에 묶는다", (A, K, c) => { const t = first(c); t && cool(K, "m32r", 900) && hand(A, t, c.m * 0.3, 0.8); }],
  hook: ["끌어오는 갈고리에 그림자 손이 더해져 멀리서도 끌려온다", (A, K, c) => { if (!cool(K, "m32h", 900)) return; A.K.near(c.px + c.d * 90, c.py, 80, 2).forEach((t) => hand(A, t, c.m * 0.2, 0.3, c.px + c.d * 24)); }],
  sweep: ["몸 둘레 적들을 손이 붙잡아 내 쪽으로 끌어온다", (A, K, c) => { if (!cool(K, "m32w", 1200)) return; A.K.near(c.px, c.py, c.reach + 50, 4).forEach((t) => hand(A, t, c.m * 0.15, 0.4, c.px)); }],
  lash: ["줄 끝에 닿은 자리에서 손이 솟아 붙잡는다", (A, K, c) => { const q = lashEnd(c), t = A.K.near(q.x, q.y, 50, 1)[0]; t && cool(K, "m32l", 800) && hand(A, t, c.m * 0.25, 0.6); }],
  throw: ["날아간 끝에 어둠이 맺혀 둘레를 빨아들인다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m32x", 1100) && A.later(q.ms, () => dark(A, K, q.x, q.y, 60, c.m * 0.35)); }],
  shot: ["박힌 자리에 어둠이 맺혀 둘레를 빨아들인다", { trail: EL, end: (A, K, x, y, c) => cool(K, "m32sh", 900) && dark(A, K, x, y, 56, c.m * 0.3) }],
  sp: ["단계마다 손이 적을 붙잡고 끝에 큰 어둠이 모두를 빨아들인다", {
    ph: (A, K, q) => A.K.near(q.px, q.py, 180, 2).forEach((t) => hand(A, t, q.m * 0.15, 0.5, q.px + q.d * 30)),
    end: (A, K, q) => dark(A, K, A.p.cx + q.d * 40, A.p.cy - 6, 110, q.m * 0.7),
  }],
};

export const DARK = { M29: { el: EL, ...M29 }, M30: { el: EL, ...M30 }, M31: { el: EL, ...M31 }, M32: { el: EL, ...M32 } };
