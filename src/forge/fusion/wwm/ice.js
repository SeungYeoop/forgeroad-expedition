// 2차 융합 마법 규칙 — 얼음: 얼음 창(빙창) · 냉기 파동(서릿결) · 빙벽 · 서리 구체(서리별)
import { U, MG, PI, rnd, tx, ty, cool, hitTs, first, throwPath, lashEnd, stashAround, gyAt } from "./kit.js";

// ── 얼음 창: 줄지은 적을 꿰뚫는 창 ──
const lance = (A, x, y, ang, m, o = {}) => MG.iceLance(A, x, y, ang, { m, speed: o.speed ?? 500, life: o.life ?? 0.55, pierce: o.pierce ?? 9 });
const M05 = {
  cut: ["궤적 끝에서 얼음 창이 날아간다", (A, K, c) => cool(K, "m05c", 260) && lance(A, c.x, c.y, c.d > 0 ? 0.12 : PI - 0.12, c.m * 0.8, { life: 0.4 })],
  thrust: ["얼음 창이 칼끝 너머 멀리까지 꿴다", (A, K, c) => lance(A, c.x, c.y, c.ang, c.m, { speed: 620, life: 0.7 })],
  slam: ["찍은 땅에서 얼음 창이 비스듬히 솟구친다", (A, K, c) => [-0.5, -0.85, -1.2].forEach((a, i) => A.later(i * 50, () => lance(A, c.x, c.gy - 4, c.d > 0 ? a : PI - a, c.m * 0.6, { life: 0.45 })))],
  rise: ["올려친 자리에서 얼음 창이 하늘로 쏘아진다", (A, K, c) => [-1.35, -1.75].forEach((a) => lance(A, c.x, c.gy - 4, c.d > 0 ? a : PI - a, c.m * 0.7, { life: 0.5 }))],
  hook: ["끌려온 적을 얼음 창이 뒤에서 꿴다", (A, K, c) => hitTs(c, 2).forEach((t) => lance(A, tx(t) + c.d * 40, ty(t), c.d > 0 ? PI : 0, c.m * 0.8, { life: 0.25, speed: 520 }))],
  sweep: ["몸 둘레로 얼음 창이 사방으로 쏘아진다", (A, K, c) => cool(K, "m05s", 500) && [0, 1, 2, 3, 4, 5].forEach((i) => lance(A, c.px, c.py, (i / 6) * PI * 2 + 0.26, c.m * 0.5, { life: 0.4 }))],
  lash: ["줄 끝에서 얼음 창이 앞으로 이어 날아간다", (A, K, c) => { const q = lashEnd(c); lance(A, q.x, q.y, c.ang, c.m, { life: 0.55 }); }],
  throw: ["날아가는 무기가 아래로 얼음 창을 떨군다", (A, K, c) => { for (let i = 0; i < 3; i++) { const q = throwPath(c, i, 3); A.later(q.ms, () => lance(A, q.x, q.y, PI / 2, c.m * 0.5, { life: 0.35, speed: 420 })); } }],
  shot: ["화살이 얼음 창이 되어 줄 선 적을 꿴다", { key: (A) => U.ART.iceLance(A.sc), hide: !0, trail: "ice", once: !1, hit: (A, K, t, x, y, c) => (U.chill(t, 0.45, 2), A.hit(t, c.m * 0.6, { el: "ice" })), end: (A, K, x, y) => A.puff("shard", x, y, 10, "ice") }],
  sp: ["단계마다 얼음 창이 머리 위에 늘고 끝에 적에게 쏘아진다", {
    ph: (A, K) => stashAround(A, K, "m05", U.ART.iceLance(A.sc), "ice", 5).add(1),
    end: (A, K, q) => { const S = stashAround(A, K, "m05", U.ART.iceLance(A.sc), "ice", 5); S.take((s, x, y, i) => { s.destroy(); const t = A.K.near(x, y, 300, 5)[i % 5]; A.later(i * 60, () => lance(A, x, y, t ? Math.atan2(ty(t) - y, tx(t) - x) : q.d > 0 ? 0 : PI, q.m * 0.6, { life: 0.8, speed: 600 })); }); },
  }],
};

// ── 냉기 파동: 서리가 땅을 타고 번진다 ──
const wave = (A, x, gy, dir, m, n) => MG.frostWave(A, x, gy, dir, { n, m, step: 45, gap: 16 });
const M06 = {
  cut: ["벤 자리에서 서리가 앞으로 번진다", (A, K, c) => cool(K, "m06c", 250) && wave(A, c.x, c.gy, c.d, c.m * 0.4, 3)],
  thrust: ["찌른 끝부터 서리가 땅을 길게 달린다", (A, K, c) => wave(A, c.x, c.gy, c.d, c.m * 0.35, 6)],
  slam: ["찍은 자리에서 서리가 양쪽으로 번진다", (A, K, c) => [-1, 1].forEach((s) => wave(A, c.x, c.gy, s, c.m * 0.4, 5))],
  rise: ["적의 발밑에서 얼음 가시가 솟아 띄운다", (A, K, c) => hitTs(c, 3).forEach((t) => { A.spikeAt(tx(t), t.body.y, 18, !0); A.hit(t, c.m * 0.6, { el: "ice", up: 320 }); U.chill(t, 0.4, 1.6); })],
  hook: ["끌려온 길을 따라 서리 자국이 남는다", (A, K, c) => { const t = first(c); if (!t) return; const L = Math.abs(tx(t) - c.px); wave(A, tx(t), t.body.y, -c.d, c.m * 0.3, Math.max(2, Math.round(L / 16))); }],
  sweep: ["몸 둘레 땅이 서리로 하얗게 언다", (A, K, c) => cool(K, "m06s", 500) && [-1, 1].forEach((s) => wave(A, c.px, A.p.body.y, s, c.m * 0.35, 4))],
  lash: ["줄 아래 땅을 따라 서리가 번진다", (A, K, c) => wave(A, c.px + c.d * 14, A.p.body.y, c.d, c.m * 0.3, Math.max(3, Math.round(c.reach / 18)))],
  throw: ["날아간 길 아래 땅에 서리 가시가 돋는다", (A, K, c) => { for (let i = 0; i < 4; i++) { const q = throwPath(c, i, 4); A.later(q.ms, () => wave(A, q.x, A.p.body.y, c.d, c.m * 0.25, 1)); } }],
  shot: ["날아간 길 아래에 서리가 깔리고 박힌 자리에서 번진다", { trail: "ice", frame: (A, K, R) => { R._g = (R._g ?? 0) + 1; if (R._g % 6) return; const g = gyAt(A, R.x, R.y + 30); g - R.y < 50 && A.spikeAt(R.x, g, 8, !0); }, end: (A, K, x, y, c) => [-1, 1].forEach((s) => wave(A, x, gyAt(A, x, y + 20), s, c.m * 0.35, 3)) }],
  sp: ["특수 내내 발밑이 얼고 끝에 서리가 양쪽으로 달린다", {
    tick: (A, K) => cool(K, "m06sp", 150) && (A.spikeAt(A.p.cx + rnd(-10, 10), A.p.body.y, 8, !0), A.area(A.p.cx, A.p.body.y - 10, 30, 0, { st: { chill: 1 } })),
    end: (A, K, q) => [-1, 1].forEach((s) => wave(A, q.px, A.p.body.y, s, q.m * 0.4, 7)),
  }],
};

// ── 빙벽: 벽이 솟아 막고, 무기로 치면 부서져 파편이 쏟아진다 ──
const wall = (A, K, x, gy, m, o = {}) => MG.iceWall(A, K, x, gy, { rise: m, life: o.life ?? 3, sx: o.sx ?? 0.8, sy: o.sy ?? 0.8, cap: 4, shard: m * 0.6 });
const M07 = {
  cut: ["마지막 타에 빙벽이 솟고, 벽을 베면 부서져 쏟아진다", (A, K, c) => { c.last ? wall(A, K, c.x + c.d * 26, c.gy, c.m * 0.6) : hitTs(c, 2).forEach((t) => U.chill(t, 0.3, 1)); }],
  thrust: ["찔린 적 등 뒤에 빙벽이 솟아 못 물러난다", (A, K, c) => { const t = first(c); t && cool(K, "m07t", 700) && wall(A, K, tx(t) + c.d * (t.body.w / 2 + 14), t.body.y, 0); }],
  slam: ["찍은 자리에서 빙벽이 솟구쳐 적을 띄운다", (A, K, c) => cool(K, "m07s", 600) && wall(A, K, c.x, c.gy, c.m, { sy: 1 })],
  rise: ["적의 발밑에서 빙벽이 솟아 높이 띄운다", (A, K, c) => { const t = first(c); t && cool(K, "m07r", 700) && wall(A, K, tx(t), t.body.y, c.m, { sy: 1 }); }],
  hook: ["끌려온 적 뒤에 빙벽이 솟아 가둔다", (A, K, c) => { const t = first(c); t && cool(K, "m07h", 700) && A.later(200, () => wall(A, K, tx(t) + c.d * (t.body.w / 2 + 16), t.body.y, 0)); }],
  sweep: ["몸 양옆에 빙벽이 솟아 둘레를 가둔다", (A, K, c) => cool(K, "m07w", 1200) && [-1, 1].forEach((s) => wall(A, K, c.px + s * (c.reach + 10), A.p.body.y, c.m * 0.5))],
  lash: ["줄 끝자리에 빙벽이 솟는다", (A, K, c) => { const q = lashEnd(c); cool(K, "m07l", 700) && wall(A, K, q.x, A.p.body.y, c.m * 0.6); }],
  throw: ["무기가 돌아서는 자리에 빙벽이 솟는다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m07x", 700) && A.later(q.ms, () => wall(A, K, q.x, A.p.body.y, c.m * 0.6)); }],
  shot: ["박힌 자리에 빙벽이 솟는다", { trail: "ice", hit: (A, K, t, x, y, c) => cool(K, "m07sh", 600) && wall(A, K, tx(t) + c.d * (t.body.w / 2 + 14), t.body.y, 0), end: (A, K, x, y, c) => cool(K, "m07sh", 600) && wall(A, K, x, gyAt(A, x, y + 20), c.m * 0.5) }],
  sp: ["시작에 앞에 빙벽이 서고 끝에 모든 빙벽이 앞으로 부서진다", {
    start: (A, K, q) => wall(A, K, q.px + q.d * 50, A.p.body.y, q.m * 0.5, { sy: 1, life: 5 }),
    end: (A, K, q) => { for (const P of [...(K.st.props ?? [])]) P.o?.strike && !P.dead && MG.shatter(A, P, q.d, { shard: q.m * 0.5, shards: 9 }); },
  }],
};

// ── 서리 구체: 느린 구슬이 떠다니며 둘레를 얼린다 ──
const orb = (A, x, y, ang, m, o = {}) => MG.frostOrb(A, x, y, ang, { s: o.s ?? 0, speed: o.speed ?? 90, life: o.life ?? 1.4, m, R: o.R ?? 26, dm: 0.04, home: o.home });
const M08 = {
  cut: ["벤 자리에서 서리 구슬이 천천히 떠간다", (A, K, c) => cool(K, "m08c", 380) && orb(A, c.x, c.y, c.ang, c.m * 0.5)],
  thrust: ["칼끝에 밀린 서리 구슬이 앞으로 굴러간다", (A, K, c) => cool(K, "m08t", 300) && orb(A, c.x, c.y, c.ang, c.m * 0.6, { s: 1, speed: 170, life: 1.2 })],
  slam: ["찍은 자리에서 서리 구슬 셋이 튀어 오른다", (A, K, c) => cool(K, "m08s", 500) && [-2.2, -PI / 2, -0.9].forEach((a) => orb(A, c.x, c.gy - 10, a, c.m * 0.4, { speed: 70, life: 1.2 }))],
  rise: ["올려친 자리에서 서리 구슬이 위로 떠오른다", (A, K, c) => cool(K, "m08r", 400) && orb(A, c.x, c.y, -PI / 2, c.m * 0.5, { s: 1, speed: 60, life: 1.6 })],
  hook: ["서리 구슬이 끌려온 적을 따라붙어 얼린다", (A, K, c) => { const t = first(c); t && cool(K, "m08h", 500) && orb(A, c.px, c.py, c.ang, c.m * 0.5, { home: 4, speed: 120, life: 1.6 }); }],
  sweep: ["서리 구슬 셋이 몸 둘레에서 소용돌이쳐 퍼진다", (A, K, c) => cool(K, "m08w", 900) && [0, 2.1, 4.2].forEach((a) => orb(A, c.px + Math.cos(a) * 20, c.py + Math.sin(a) * 12, a, c.m * 0.35, { speed: 80, life: 1.5 }))],
  lash: ["줄 끝에 서리 구슬이 떨어져 떠돈다", (A, K, c) => { const q = lashEnd(c); cool(K, "m08l", 400) && orb(A, q.x, q.y, c.ang, c.m * 0.5, { s: 1, speed: 40, life: 2 }); }],
  throw: ["날아간 길에 서리 구슬을 떨궈 둔다", (A, K, c) => { if (!cool(K, "m08x", 600)) return; for (let i = 0; i < 2; i++) { const q = throwPath(c, i, 2); A.later(q.ms, () => orb(A, q.x, q.y, c.ang, c.m * 0.35, { speed: 15, life: 2 })); } }],
  shot: ["화살 끝 서리 구슬이 박힌 자리에서 천천히 떠간다", { key: (A) => U.orbKey(A.sc, "ice", 0), trail: "ice", end: (A, K, x, y, c) => orb(A, x, y, c.d > 0 ? 0 : PI, c.m * 0.5, { s: 1, speed: 50, life: 1.8 }) }],
  sp: ["단계마다 서리 구슬이 모이고 끝에 한꺼번에 퍼진다", {
    ph: (A, K) => stashAround(A, K, "m08", U.orbKey(A.sc, "ice", 1), "ice", 5).add(1),
    end: (A, K, q) => stashAround(A, K, "m08", U.orbKey(A.sc, "ice", 1), "ice", 5).take((s, x, y, i) => { s.destroy(); orb(A, x, y, (q.d > 0 ? 0 : PI) + (i - 2) * 0.3, q.m * 0.4, { s: 1, speed: 110, life: 1.8 }); }),
  }],
};

export const ICE = { M05: { el: "ice", ...M05 }, M06: { el: "ice", ...M06 }, M07: { el: "ice", ...M07 }, M08: { el: "ice", ...M08 } };
