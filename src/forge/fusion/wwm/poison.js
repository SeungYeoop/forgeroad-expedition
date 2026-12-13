// 2차 융합 마법 규칙 — 독: 독침 · 독구름(독무) · 부패 · 독 늪(독늪)
import { U, MG, PI, rnd, tx, ty, cool, hitTs, first, throwPath, lashEnd, stashAround, gyAt } from "./kit.js";
const EL = "poison";

// ── 독침: 흩뿌려져 박힌다 ──
const needle = (A, x, y, ang, m, o = {}) => MG.thorn(A, x, y, ang, { m, speed: o.speed ?? 480, life: o.life ?? 0.45, grav: o.grav, p: 1 });
const fan = (A, x, y, ang, n, spread, m, o) => { for (let i = 0; i < n; i++) needle(A, x, y, ang + (i - (n - 1) / 2) * spread, m, o); };
const ring = (A, x, y, n, m, off = 0, speed = 360) => { for (let i = 0; i < n; i++) needle(A, x, y, off + (i / n) * PI * 2, m, { speed, life: 0.35 }); };
const M21 = {
  cut: ["벤 궤적에서 독침 셋이 부채꼴로 튄다", (A, K, c) => cool(K, "m21c", 220) && fan(A, c.x, c.y, c.ang, 3, 0.22, c.m * 0.3)],
  thrust: ["칼끝에서 독침 다발이 곧게 쏘아진다", (A, K, c) => { for (let i = 0; i < 3; i++) A.later(i * 40, () => needle(A, c.x, c.y + rnd(-3, 3), c.ang, c.m * 0.3, { speed: 560 })); }],
  slam: ["찍은 땅에서 독침이 분수처럼 솟아 쏟아진다", (A, K, c) => cool(K, "m21s", 400) && fan(A, c.x, c.gy - 8, -PI / 2, 7, 0.32, c.m * 0.25, { speed: 300, grav: 700, life: 1 })],
  rise: ["올려친 자리에서 독침이 위로 흩뿌려진다", (A, K, c) => fan(A, c.x, c.y, c.d > 0 ? -1.1 : PI + 1.1, 4, 0.25, c.m * 0.28)],
  hook: ["끌려오는 적 몸에 독침이 줄줄이 박힌다", (A, K, c) => hitTs(c, 2).forEach((t) => { for (let i = 0; i < 3; i++) A.later(i * 60, () => t.dead || (A.hit(t, c.m * 0.2, { el: EL, st: { poison: 1 }, kb: 0 }), A.puff("drop", tx(t), ty(t), 2, EL))); })],
  sweep: ["도는 몸에서 독침이 사방으로 흩뿌려진다", (A, K, c) => cool(K, "m21w", 400) && ring(A, c.px, c.py, 8, c.m * 0.2, 0.2)],
  lash: ["줄 끝이 터질 때 독침이 앞으로 흩어진다", (A, K, c) => { const q = lashEnd(c); fan(A, q.x, q.y, c.ang, 3, 0.25, c.m * 0.3); }],
  throw: ["날아가는 무기에서 독침이 아래로 떨어진다", (A, K, c) => { for (let i = 0; i < 4; i++) { const q = throwPath(c, i, 4); A.later(q.ms, () => needle(A, q.x, q.y, PI / 2 + rnd(-0.2, 0.2), c.m * 0.25, { speed: 300 })); } }],
  shot: ["맞은 적 몸에서 독침이 사방으로 터져 나온다", { trail: EL, hit: (A, K, t, x, y, c) => cool(K, "m21sh", 300) && ring(A, tx(t), ty(t), 5, c.m * 0.15, rnd(0, 1), 300) }],
  sp: ["단계마다 독침이 장전되고 끝에 부채꼴로 쏟아진다", {
    ph: (A, K) => stashAround(A, K, "m21", U.ART.thorn(A.sc), EL, 6).add(2),
    end: (A, K, q) => { const S = stashAround(A, K, "m21", U.ART.thorn(A.sc), EL, 6), n = Math.max(3, S.n); S.take((s) => s.destroy()); fan(A, A.p.cx, A.p.cy - 4, q.d > 0 ? 0 : PI, n + 2, 0.12, q.m * 0.25, { speed: 520 }); },
  }],
};

// ── 독구름: 구름이 남아 떠 있다 ──
const cloud = (A, x, y, r, dur, m) => (A.cloud(x, y, r, dur, { m, el: EL, st: { poison: 1 } }), A.puff("mist", x, y, 6, EL));
const M22 = {
  cut: ["벤 궤적에 독안개가 남아 떠 있다", (A, K, c) => cool(K, "m22c", 350) && cloud(A, c.x, c.y, 22, 2, c.m * 0.08)],
  thrust: ["찌른 줄을 따라 독 김이 가늘게 남는다", (A, K, c) => cool(K, "m22t", 350) && [0.4, 0.9].forEach((u) => cloud(A, c.px + c.d * c.reach * u, c.y, 16, 2, c.m * 0.06))],
  slam: ["찍은 자리에서 독구름이 넓게 피어오른다", (A, K, c) => cool(K, "m22s", 500) && cloud(A, c.x, c.gy - 16, 40, 2.6, c.m * 0.1)],
  rise: ["올려친 독구름이 머리 높이에 떠 머문다", (A, K, c) => cool(K, "m22r", 400) && cloud(A, c.x, c.y - 26, 26, 2.4, c.m * 0.08)],
  hook: ["끌려온 길을 따라 독구름이 이어진다", (A, K, c) => { const t = first(c); if (!t || !cool(K, "m22h", 500)) return; const n = 3; for (let i = 0; i < n; i++) cloud(A, c.px + (tx(t) - c.px) * ((i + 1) / (n + 1)), ty(t), 16, 2, c.m * 0.06); }],
  sweep: ["몸 둘레에 독구름 고리가 남는다", (A, K, c) => cool(K, "m22w", 800) && [-1, -0.4, 0.4, 1].forEach((u) => cloud(A, c.px + u * c.reach, c.py, 18, 2.2, c.m * 0.06))],
  lash: ["줄 끝자리에 독구름이 피어난다", (A, K, c) => { const q = lashEnd(c); cool(K, "m22l", 400) && cloud(A, q.x, q.y, 26, 2.2, c.m * 0.08); }],
  throw: ["날아간 길에 독구름이 줄지어 남는다", (A, K, c) => { if (!cool(K, "m22x", 600)) return; for (let i = 0; i < 3; i++) { const q = throwPath(c, i, 3); A.later(q.ms, () => cloud(A, q.x, q.y, 18, 2, c.m * 0.06)); } }],
  shot: ["날아간 길에 독 김이 남고 박힌 자리에 구름이 핀다", { trail: EL, frame: (A, K, R, dt, c) => { R._c = (R._c ?? 0) + 1; R._c % 8 === 0 && cloud(A, R.x, R.y, 12, 1.4, c.m * 0.04); }, end: (A, K, x, y, c) => cloud(A, x, y, 26, 2.2, c.m * 0.08) }],
  sp: ["특수 내내 지나간 자리에 독구름이 남고 끝에 크게 피어난다", {
    tick: (A, K, q) => cool(K, "m22sp", 220) && cloud(A, A.p.cx, A.p.cy, 18, 1.8, q.m * 0.05),
    end: (A, K, q) => cloud(A, A.p.cx + q.d * 30, A.p.cy - 6, 52, 3, q.m * 0.1),
  }],
};

// ── 부패: 썩어서 방어가 깎이고 곁으로 옮는다 ──
const rot = (A, t, m, p = 0.3) => t && !t.dead && (MG.rot(A, t, { p, poison: 1, dur: 4 }), A.hit(t, m, { el: EL, kb: 0 }));
const spread = (A, t, n, m) => t && A.K.near(tx(t), ty(t), 90, n, new Set([t])).forEach((u) => (A.bolt(tx(t), ty(t), tx(u), ty(u), EL, 1, 160), rot(A, u, m)));
const M23 = {
  cut: ["벤 상처가 썩어 방어가 깎인다", (A, K, c) => hitTs(c, 3).forEach((t) => rot(A, t, c.m * 0.2))],
  thrust: ["깊이 찔린 상처가 크게 썩는다", (A, K, c) => { const t = first(c); t && rot(A, t, c.m * 0.4, 0.45); }],
  slam: ["찍은 땅이 썩어 둘레 적이 모두 썩는다", (A, K, c) => { if (!cool(K, "m23s", 400)) return; A.puff("bubble", c.x, c.gy - 4, 10, EL); A.K.trect(c.x - 50, c.x + 50, c.gy - 50, c.gy + 6).forEach((t) => rot(A, t, c.m * 0.25)); }],
  rise: ["띄운 적이 썩고 떨어지며 곁으로 옮긴다", (A, K, c) => hitTs(c, 2).forEach((t) => (rot(A, t, c.m * 0.25), A.later(600, () => spread(A, t, 2, c.m * 0.15))))],
  hook: ["끌려온 적의 썩음이 내 앞의 적들에게 번진다", (A, K, c) => { const t = first(c); t && (rot(A, t, c.m * 0.3), A.later(220, () => spread(A, t, 3, c.m * 0.15))); }],
  sweep: ["둘레 적이 모두 썩어 든다", (A, K, c) => cool(K, "m23w", 400) && A.K.near(c.px, c.py, c.reach + 30, 6).forEach((t) => rot(A, t, c.m * 0.2))],
  lash: ["줄 끝에 맞은 적이 썩고 파리 떼가 곁으로 옮는다", (A, K, c) => { const q = lashEnd(c), t = A.K.near(q.x, q.y, 40, 1)[0]; t && (rot(A, t, c.m * 0.3), spread(A, t, 1, c.m * 0.15)); }],
  throw: ["날아간 길의 적들이 썩는다", (A, K, c) => { const q = throwPath(c, 0, 1); A.later(q.ms, () => A.K.trect(Math.min(c.px, q.x), Math.max(c.px, q.x), c.py - 30, c.py + 30).forEach((t) => rot(A, t, c.m * 0.2))); }],
  shot: ["맞은 적이 썩고 곁의 적에게 옮는다", { trail: EL, hit: (A, K, t, x, y, c) => (rot(A, t, c.m * 0.3), spread(A, t, 1, c.m * 0.15)) }],
  sp: ["단계마다 둘레가 썩고 끝에 썩은 적들이 터진다", {
    ph: (A, K, q) => A.K.near(q.px, q.py, 120, 5).forEach((t) => rot(A, t, q.m * 0.15)),
    end: (A, K, q) => A.K.near(q.px, q.py, 240, 8).filter((t) => t._wzRot > U.now()).forEach((t, i) => A.later(i * 60, () => t.dead || (U.burst(A.sc, EL, 1, tx(t), ty(t)), A.area(tx(t), ty(t), 30, q.m * 0.5, { el: EL, st: { poison: 2 } })))),
  }],
};

// ── 독 늪: 바닥에 늪이 고인다 ──
const pool = (A, x, gy, r, dur, m) => (A.pool(x, r, dur, { m, el: EL, fx: "bubble", slow: 1, st: { poison: 1 }, y: gy - 4 }), A.puff("bubble", x, gy - 4, 6, EL));
const M24 = {
  cut: ["벤 자리 아래 작은 독 늪이 고인다", (A, K, c) => cool(K, "m24c", 450) && pool(A, c.x, c.gy, 20, 2.4, c.m * 0.06)],
  thrust: ["찌른 끝자리에 독 늪이 고인다", (A, K, c) => cool(K, "m24t", 400) && pool(A, c.x + c.d * 16, c.gy, 24, 2.6, c.m * 0.07)],
  slam: ["찍은 자리에 넓은 독 늪이 깔린다", (A, K, c) => cool(K, "m24s", 600) && pool(A, c.x, c.gy, 46, 3, c.m * 0.08)],
  rise: ["띄운 적이 떨어질 자리에 독 늪이 고인다", (A, K, c) => { const t = first(c); t && cool(K, "m24r", 500) && pool(A, tx(t), t.body.y, 28, 2.6, c.m * 0.07); }],
  hook: ["끌려온 자국이 그대로 독 늪이 된다", (A, K, c) => { const t = first(c); t && cool(K, "m24h", 600) && pool(A, (tx(t) + c.px) / 2, A.p.body.y, Math.abs(tx(t) - c.px) / 2 + 12, 2.6, c.m * 0.07); }],
  sweep: ["몸 둘레에 독 늪이 번진다", (A, K, c) => cool(K, "m24w", 900) && pool(A, c.px, A.p.body.y, c.reach + 20, 2.6, c.m * 0.07)],
  lash: ["줄 끝자리에 독 늪이 고인다", (A, K, c) => { const q = lashEnd(c); cool(K, "m24l", 450) && pool(A, q.x, gyAt(A, q.x, A.p.body.y), 26, 2.6, c.m * 0.07); }],
  throw: ["날아가는 무기에서 떨어진 독이 웅덩이로 고인다", (A, K, c) => { if (!cool(K, "m24x", 700)) return; for (let i = 0; i < 2; i++) { const q = throwPath(c, i, 2); A.later(q.ms, () => pool(A, q.x, A.p.body.y, 18, 2.2, c.m * 0.06)); } }],
  shot: ["박힌 자리에 독 늪이 고인다", { trail: EL, end: (A, K, x, y, c) => cool(K, "m24sh", 400) && pool(A, x, gyAt(A, x, y + 20), 26, 2.6, c.m * 0.07) }],
  sp: ["특수 내내 발자국마다 독 늪이 남고 끝에 넓게 번진다", {
    tick: (A, K, q) => cool(K, "m24sp", 260) && pool(A, A.p.cx, A.p.body.y, 16, 2, q.m * 0.05),
    end: (A, K, q) => pool(A, A.p.cx + q.d * 30, A.p.body.y, 64, 3.5, q.m * 0.09),
  }],
};

export const POISON = { M21: { el: EL, ...M21 }, M22: { el: EL, ...M22 }, M23: { el: EL, ...M23 }, M24: { el: EL, ...M24 } };
