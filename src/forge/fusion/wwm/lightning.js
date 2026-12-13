// 2차 융합 마법 규칙 — 번개: 번개 화살(섬전) · 낙뢰(벼락) · 연쇄 번개(연뇌) · 구형 번개(뇌구)
import { U, MG, PI, tx, ty, cool, hitTs, first, throwPath, lashEnd, gyAt } from "./kit.js";
const EL = "lightning";

// ── 번개 화살: 동작 방향으로 곧은 번개 ──
const zap = (A, x, y, ang, m, len, w = 3) => MG.zapLine(A, x, y, ang, { m, len, w });
const M09 = {
  cut: ["벤 방향으로 번개가 곧게 튀어 나간다", (A, K, c) => cool(K, "m09c", 200) && zap(A, c.px + c.d * 8, c.py - 6, c.d > 0 ? 0.18 : PI - 0.18, c.m * 0.6, 100, 2)],
  thrust: ["찌른 줄 그대로 번개가 멀리 뻗는다", (A, K, c) => zap(A, c.px + c.d * 10, c.y, c.ang, c.m * 0.8, 230)],
  slam: ["찍은 자리에서 번개가 땅을 타고 양쪽으로 달린다", (A, K, c) => [0, PI].forEach((a) => zap(A, c.x, c.gy - 4, a, c.m * 0.5, 130, 2))],
  rise: ["올려친 자리에서 번개가 하늘로 꽂힌다", (A, K, c) => zap(A, c.x, c.gy - 4, c.d > 0 ? -1.25 : PI + 1.25, c.m * 0.7, 160)],
  hook: ["내 손과 끌려온 적이 번개 줄로 이어져 지진다", (A, K, c) => hitTs(c, 2).forEach((t) => zap(A, c.px, c.py - 4, Math.atan2(ty(t) - c.py + 4, tx(t) - c.px), c.m * 0.6, Math.hypot(tx(t) - c.px, ty(t) - c.py) + 10, 2))],
  sweep: ["도는 몸에서 번개가 십자로 뻗는다", (A, K, c) => cool(K, "m09s", 350) && [0, PI / 2, PI, -PI / 2].forEach((a) => zap(A, c.px, c.py, a + 0.4, c.m * 0.35, 80, 2))],
  lash: ["줄 끝에서 번개가 이어 앞으로 뻗는다", (A, K, c) => { const q = lashEnd(c); zap(A, q.x, q.y, c.ang, c.m * 0.7, 130); }],
  throw: ["날아간 무기와 내 손이 번개로 이어진다", (A, K, c) => { const q = throwPath(c, 0, 1); A.later(q.ms, () => zap(A, c.px, c.py - 4, c.ang, c.m * 0.6, Math.abs(q.x - c.px) + 20)); }],
  shot: ["맞은 자리에서 번개가 그 방향으로 뚫고 나간다", { trail: EL, hit: (A, K, t, x, y, c, R) => zap(A, x, y, Math.atan2(R.pr.vy, R.pr.vx), c.m * 0.6, 140, 2), end: (A, K, x, y, c, R) => zap(A, x, y, Math.atan2(R.pr.vy || 0, R.pr.vx || c.d), c.m * 0.4, 70, 2) }],
  sp: ["단계마다 앞으로 번개가 뻗고 끝에 굵은 번개를 쏜다", {
    ph: (A, K, q) => zap(A, A.p.cx + q.d * 8, A.p.cy - 4, q.d > 0 ? 0 : PI, q.m * 0.4, 160, 2),
    end: (A, K, q) => zap(A, A.p.cx + q.d * 8, A.p.cy - 4, q.d > 0 ? 0 : PI, q.m * 1.2, 280, 5),
  }],
};

// ── 낙뢰: 하늘에서 벼락 ──
const bolt = (A, x, gy, m, o = {}) => MG.thunder(A, x, { m, y: gy - 10, delay: o.delay ?? 200, r: o.r ?? 26, cloud: o.cloud });
const M10 = {
  cut: ["벤 적 위로 벼락이 떨어진다", (A, K, c) => { const t = first(c); t && cool(K, "m10c", 500) && bolt(A, tx(t), t.body.y, c.m * 1.2); }],
  thrust: ["찌른 끝자리로 벼락이 떨어진다", (A, K, c) => cool(K, "m10t", 450) && bolt(A, c.x + c.d * 16, c.gy, c.m * 1.2)],
  slam: ["찍은 자리와 양옆으로 벼락 셋이 떨어진다", (A, K, c) => cool(K, "m10s", 600) && [0, -1, 1].forEach((s, i) => bolt(A, c.x + s * 34, gyAt(A, c.x + s * 34, A.p.body.y), c.m * (i ? 0.6 : 1.2), { delay: 150 + i * 90 }))],
  rise: ["띄운 적에게 공중에서 벼락이 꽂힌다", (A, K, c) => { const t = first(c); t && cool(K, "m10r", 500) && bolt(A, tx(t), ty(t) - 20, c.m * 1.2, { delay: 260 }); }],
  hook: ["끌려온 적이 내 앞에서 벼락을 맞는다", (A, K, c) => { const t = first(c); t && cool(K, "m10h", 500) && A.later(220, () => t.dead || bolt(A, tx(t), t.body.y, c.m * 1.2, { delay: 120 })); }],
  sweep: ["몸 둘레 세 곳에 벼락이 떨어진다", (A, K, c) => cool(K, "m10w", 900) && [-1, 1, 0].forEach((s, i) => bolt(A, c.px + s * c.reach, A.p.body.y, c.m * 0.7, { delay: 150 + i * 120 }))],
  lash: ["줄 끝자리로 벼락이 떨어진다", (A, K, c) => { const q = lashEnd(c); cool(K, "m10l", 450) && bolt(A, q.x, gyAt(A, q.x, A.p.body.y), c.m * 1.2); }],
  throw: ["날아간 무기가 피뢰침이 되어 벼락을 받는다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m10x", 500) && bolt(A, q.x, gyAt(A, q.x, A.p.body.y), c.m * 1.2, { delay: q.ms }); }],
  shot: ["박힌 자리로 벼락이 떨어진다", { trail: EL, hit: (A, K, t, x, y, c) => cool(K, "m10sh", 400) && bolt(A, tx(t), t.body.y, c.m * 1.1), end: (A, K, x, y, c) => cool(K, "m10sh", 400) && bolt(A, x, gyAt(A, x, y + 20), c.m * 1.1) }],
  sp: ["단계마다 가까운 적에게 벼락이 떨어지고 끝에 셋이 친다", {
    ph: (A, K, q) => { const t = A.K.near(q.px, q.py, 220, 1)[0]; t && bolt(A, tx(t), t.body.y, q.m * 0.6); },
    end: (A, K, q) => A.K.near(q.px + q.d * 60, q.py, 260, 3).forEach((t, i) => bolt(A, tx(t), t.body.y, q.m, { delay: 150 + i * 120 })),
  }],
};

// ── 연쇄 번개: 적에서 적으로 튄다 ──
const chain = (A, x, y, n, m) => A.chain(x, y, n, { el: EL, m, r: 120 });
const M11 = {
  cut: ["벤 적에서 번개가 곁의 적 둘에게 튄다", (A, K, c) => { const t = first(c); t && cool(K, "m11c", 250) && chain(A, tx(t), ty(t), 2, c.m * 0.5); }],
  thrust: ["찔린 적에서 번개가 앞줄로 세 번 튄다", (A, K, c) => { const t = first(c); t && chain(A, tx(t), ty(t), 3, c.m * 0.5); }],
  slam: ["찍은 자리에서 번개가 둘레 적 넷에게 튄다", (A, K, c) => cool(K, "m11s", 500) && chain(A, c.x, c.gy - 10, 4, c.m * 0.5)],
  rise: ["띄운 적들끼리 공중에서 번개로 이어진다", (A, K, c) => { const ts = hitTs(c, 3); ts.forEach((t, i) => ts[i + 1] && (A.bolt(tx(t), ty(t), tx(ts[i + 1]), ty(ts[i + 1]), EL, 2, 200), A.hit(ts[i + 1], c.m * 0.5, { el: EL }))); ts[0] && chain(A, tx(ts[0]), ty(ts[0]), 1, c.m * 0.5); }],
  hook: ["끌려온 적에서 번개가 둘레로 번진다", (A, K, c) => { const t = first(c); t && A.later(150, () => t.dead || chain(A, tx(t), ty(t), 3, c.m * 0.5)); }],
  sweep: ["벤 적마다 번개가 한 번씩 튄다", (A, K, c) => cool(K, "m11w", 400) && hitTs(c, 4).forEach((t) => chain(A, tx(t), ty(t), 1, c.m * 0.4))],
  lash: ["줄 끝에서 번개가 세 번 튄다", (A, K, c) => { const q = lashEnd(c); cool(K, "m11l", 300) && chain(A, q.x, q.y, 3, c.m * 0.5); }],
  throw: ["날아간 무기에서 번개가 적들에게 튄다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m11x", 400) && A.later(q.ms, () => chain(A, q.x, q.y, 3, c.m * 0.5)); }],
  shot: ["맞은 적에서 번개가 세 번 튄다", { trail: EL, hit: (A, K, t, x, y, c) => chain(A, tx(t), ty(t), 3, c.m * 0.45) }],
  sp: ["단계마다 번개가 튀고 끝에 화면의 적들을 거쳐 튄다", {
    ph: (A, K, q) => chain(A, A.p.cx, A.p.cy, 2, q.m * 0.4),
    end: (A, K, q) => A.chain(A.p.cx, A.p.cy, 7, { el: EL, m: q.m * 0.5, r: 160, repeat: 1 }),
  }],
};

// ── 구형 번개: 떠서 지지는 구슬을 남긴다 ──
const orb = (A, x, y, m, o = {}) => MG.sparkOrb(A, x, y, { s: o.s ?? 0, dur: o.dur ?? 1.6, every: 0.35, r: 80, m, follow: o.follow, ox: o.ox, oy: o.oy, vx: o.vx, move: o.move });
const M12 = {
  cut: ["벤 자리에 번개 구슬이 떠서 지진다", (A, K, c) => cool(K, "m12c", 600) && orb(A, c.x, c.y, c.m * 0.3)],
  thrust: ["칼끝에서 번개 구슬이 밀려 앞으로 떠간다", (A, K, c) => cool(K, "m12t", 500) && orb(A, c.x, c.y, c.m * 0.3, { vx: c.d * 70 })],
  slam: ["찍은 땅에 큰 번개 구슬이 박혀 오래 지진다", (A, K, c) => cool(K, "m12s", 800) && orb(A, c.x, c.gy - 14, c.m * 0.35, { s: 1, dur: 2.4 })],
  rise: ["올려친 자리에서 번개 구슬이 떠올라 위를 지진다", (A, K, c) => cool(K, "m12r", 600) && orb(A, c.x, c.y - 30, c.m * 0.3, { dur: 1.8 })],
  hook: ["끌려온 적 몸에 번개 구슬이 붙어 둘레를 지진다", (A, K, c) => { const t = first(c); t && cool(K, "m12h", 700) && orb(A, tx(t), ty(t), c.m * 0.3, { move: (e) => t.dead || ((e.x = tx(t)), (e.y = ty(t) - 14)) }); }],
  sweep: ["번개 구슬이 몸을 따라다니며 둘레를 지진다", (A, K, c) => cool(K, "m12w", 1400) && orb(A, c.px, c.py - 26, c.m * 0.25, { dur: 2.2, follow: 1, ox: 0, oy: -26 })],
  lash: ["줄 끝에 번개 구슬이 떨어져 떠 있다", (A, K, c) => { const q = lashEnd(c); cool(K, "m12l", 600) && orb(A, q.x, q.y, c.m * 0.3, { dur: 2 }); }],
  throw: ["무기가 돌아선 자리에 번개 구슬을 남긴다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m12x", 700) && A.later(q.ms, () => orb(A, q.x, q.y, c.m * 0.3, { dur: 2 })); }],
  shot: ["번개 구슬을 싣고 날아가 박힌 자리에 남긴다", { key: (A) => U.orbKey(A.sc, EL, 0), trail: EL, end: (A, K, x, y, c) => cool(K, "m12sh", 500) && orb(A, x, y - 6, c.m * 0.3, { dur: 2 }) }],
  sp: ["번개 구슬이 몸에 붙어 지지고 끝에 앞으로 박힌다", {
    start: (A, K, q) => (K.st.m12sp = orb(A, A.p.cx, A.p.cy - 24, q.m * 0.15, { dur: 1.2, follow: 1, ox: 0, oy: -24 })),
    end: (A, K, q) => orb(A, A.p.cx + q.d * 60, A.p.cy - 10, q.m * 0.35, { s: 1, dur: 2.5 }),
  }],
};

export const LIGHTNING = { M09: { el: EL, ...M09 }, M10: { el: EL, ...M10 }, M11: { el: EL, ...M11 }, M12: { el: EL, ...M12 } };
