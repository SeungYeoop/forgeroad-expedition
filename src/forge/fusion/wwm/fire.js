// 2차 융합 마법 규칙 — 불: 화염구(불씨) · 불꽃 고리(화륜) · 화염 방사(불혀) · 유성 낙하(유성)
//   규칙 = [설명창 한 줄, 동작] · 유형 cut thrust slam rise hook sweep lash throw shot sp (fusion/wwm.js)
import { U, MG, PI, rnd, tx, ty, cool, hitTs, first, seed, throwPath, lashEnd, stashAround, gyAt } from "./kit.js";

// ── 화염구: 박힌 불씨가 한 박자 늦게 터진다 · 같은 적에 겹치면 더 크게 ──
function emberOn(A, t, m, ms = 450) {
  if (!t || t.dead) return;
  const E = (t._wwEm ??= { n: 0 });
  E.n = Math.min(3, E.n + 1);
  if (E.live) return;
  E.live = 1;
  seed(A, tx(t), ty(t), U.orbKey(A.sc, "fire", 0), ms, (x, y) => { const n = E.n; E.n = 0; E.live = 0; MG.pop(A, "fire", x, y, n, m * (0.6 + n * 0.4)); }, { follow: t });
}
const emberAt = (A, x, y, m, s = 1, ms = 450) => seed(A, x, y, U.orbKey(A.sc, "fire", Math.min(1, s)), ms, (X, Y) => MG.pop(A, "fire", X, Y, s, m));
const fling = (A, x, y, ang, m, sp = 220) => U.fly(A, { key: U.orbKey(A.sc, "fire", 0), x, y, ang, speed: sp, grav: 700, life: 1.2, r: 4, m: 0, el: "fire", end: (px, py) => emberAt(A, px, py, m, 1, 300) });

const M01 = {
  cut: ["벤 적에 불씨가 박혀 늦게 터진다", (A, K, c) => { const ts = hitTs(c, 3); ts.length ? ts.forEach((t) => emberOn(A, t, c.m)) : cool(K, "m01c", 300) && emberAt(A, c.x, c.y, c.m * 0.6, 0); }],
  thrust: ["찌른 끝에 불씨가 깊이 박혀 크게 터진다", (A, K, c) => { const t = first(c); t ? (emberOn(A, t, c.m), emberOn(A, t, c.m)) : emberAt(A, c.x + c.d * 14, c.y, c.m, 2, 600); }],
  slam: ["짓눌린 불씨가 양옆으로 튀어 터진다", (A, K, c) => { for (const a of [-0.6, -1.0, -2.1, -2.5]) fling(A, c.x, c.gy - 6, a, c.m * 0.6, rnd(180, 240)); hitTs(c, 3).forEach((t) => emberOn(A, t, c.m)); }],
  rise: ["띄운 적에 불씨가 붙어 공중에서 터진다", (A, K, c) => hitTs(c, 3).forEach((t) => emberOn(A, t, c.m * 1.2, 650))],
  hook: ["끌려온 적의 불씨가 내 앞에서 터진다", (A, K, c) => hitTs(c, 3).forEach((t) => (emberOn(A, t, c.m, 550), emberOn(A, t, c.m, 550)))],
  sweep: ["둘레에 불씨가 둥글게 박혀 차례로 터진다", (A, K, c) => { if (!cool(K, "m01s", 400)) return; for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; emberAt(A, c.px + Math.cos(a) * c.reach * 0.8, c.py + Math.sin(a) * 18, c.m * 0.6, 1, 380 + i * 60); } }],
  lash: ["줄 끝에서 튄 불씨가 끝자리에 박힌다", (A, K, c) => { const q = lashEnd(c), t = first(c); t ? emberOn(A, t, c.m * 1.2) : emberAt(A, q.x, q.y, c.m, 2, 450); }],
  throw: ["날아가는 무기가 불씨를 흩뿌린다", (A, K, c) => { for (let i = 0; i < 4; i++) { const q = throwPath(c, i, 4); A.later(q.ms, () => emberAt(A, q.x, q.y + rnd(-6, 6), c.m * 0.5, 1, 420)); } }],
  shot: ["박힌 불씨가 꽂힌 자리에서 늦게 터진다", { trail: "fire", hit: (A, K, t, x, y, c) => emberOn(A, t, c.m * 1.1), end: (A, K, x, y, c) => emberAt(A, x, y, c.m, 1, 450) }],
  sp: ["단계마다 불씨가 쌓이고 끝에 한꺼번에 터진다", {
    ph: (A, K) => stashAround(A, K, "m01", U.orbKey(A.sc, "fire", 1), "fire", 5).add(1),
    end: (A, K, q) => { const S = stashAround(A, K, "m01", U.orbKey(A.sc, "fire", 1), "fire", 5), n = S.n; S.take((s, x, y, i) => { s.destroy(); A.later(i * 70, () => MG.pop(A, "fire", x + q.d * 30, y, 1, q.m * 0.5)); }); A.later(n * 70 + 80, () => MG.pop(A, "fire", q.px + q.d * 40, q.py, 2 + (n >= 4 ? 1 : 0), q.m * (0.8 + n * 0.2))); },
  }],
};

// ── 불꽃 고리: 고리가 남아 돌거나 굴러간다 ──
const ringAt = (A, x, y, o = {}) => MG.flameRing(A, () => ({ x, y }), { n: o.n ?? 4, R: o.R ?? 14, dur: o.dur ?? 1.2, m: o.m ?? 0.12 });
const M02 = {
  cut: ["벤 자리에 불꽃 고리가 남아 돈다", (A, K, c) => cool(K, "m02c", 350) && ringAt(A, c.x, c.y, { m: c.m * 0.3 })],
  thrust: ["칼끝에서 불꽃 고리가 빠져 앞으로 굴러간다", (A, K, c) => MG.rollRing(A, c.x, c.gy, c.d, { R: 12, dur: 1.2, speed: 210, m: c.m * 0.35 })],
  slam: ["불꽃 고리 둘이 양옆으로 굴러 나간다", (A, K, c) => [-1, 1].forEach((s) => MG.rollRing(A, c.x, c.gy, s, { R: 13, dur: 1.3, speed: 180, m: c.m * 0.3 }))],
  rise: ["불꽃 고리가 적을 감고 위로 솟는다", (A, K, c) => { const t0 = U.now(), x = c.x, y = c.y; MG.flameRing(A, () => ({ x, y: y - ((U.now() - t0) / 1000) * 140 }), { n: 5, R: 16, dur: 1, m: c.m * 0.35 }); }],
  hook: ["끌려오는 적을 불꽃 고리가 감아 태운다", (A, K, c) => hitTs(c, 2).forEach((t) => MG.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 4, R: 13, dur: 1.4, m: c.m * 0.3 }))],
  sweep: ["몸 둘레를 큰 불꽃 고리가 따라 돈다", (A, K, c) => cool(K, "m02s", 1200) && MG.flameRing(A, () => ({ x: A.p.cx, y: A.p.cy }), { n: 6, R: c.reach * 0.8, dur: 1.8, m: c.m * 0.3, spd: 6 })],
  lash: ["줄 끝에 떨어진 고리가 앞으로 구른다", (A, K, c) => { const q = lashEnd(c); MG.rollRing(A, q.x, gyAt(A, q.x, A.p.body.y), c.d, { R: 12, dur: 1.2, speed: 200, m: c.m * 0.35 }); }],
  throw: ["불꽃 고리가 날아가는 무기를 따라 돈다", (A, K, c) => { const t0 = U.now(), L = c.reach * 0.82; MG.flameRing(A, () => { const u = (U.now() - t0) / 440; return { x: c.px + c.d * L * Math.sin(Math.min(1, u) * PI), y: c.py - 4 }; }, { n: 5, R: 14, dur: 0.45, m: c.m * 0.4 }); }],
  shot: ["불꽃 고리를 감고 날아가 떨어진 자리에서 구른다", { trail: "fire", frame: (A, K, R) => { if (R._r) return; R._r = 1; MG.flameRing(A, () => ({ x: R.x, y: R.y }), { n: 3, R: 9, dur: 1, m: 0.05 }); }, end: (A, K, x, y, c) => MG.rollRing(A, x, gyAt(A, x, y), c.d, { R: 12, dur: 1.2, speed: 190, m: c.m * 0.35 }) }],
  sp: ["단계마다 불꽃 고리가 늘고 끝에 바깥으로 굴러간다", {
    ph: (A, K, q, n) => n <= 3 && MG.flameRing(A, () => ({ x: A.p.cx, y: A.p.cy }), { n: 4, R: 18 + n * 8, dur: 3, m: q.m * 0.12, spd: 7 - n }),
    end: (A, K, q, n) => { for (let i = 0; i < Math.max(1, Math.min(3, n)); i++) [-1, 1].forEach((s) => A.later(i * 120, () => MG.rollRing(A, q.px, q.gy, s, { R: 14, dur: 1.4, speed: 220, m: q.m * 0.3 }))); },
  }],
};

// ── 화염 방사: 동작 방향으로 불을 뿜는다 ──
const at = (x, y) => () => ({ x, y });
const M03 = {
  cut: ["벤 방향으로 불길이 부채꼴로 쏟아진다", (A, K, c) => cool(K, "m03c", 220) && MG.flame(A, () => ({ x: A.p.cx + c.d * 10, y: A.p.cy - 4 }), (i) => (c.d > 0 ? -0.6 + i * 0.3 : PI + 0.6 - i * 0.3), { n: 6, len: 70, dur: 0.22, m: c.m * 0.18 })],
  thrust: ["찌른 끝에서 불길이 곧게 길게 뿜어진다", (A, K, c) => MG.flame(A, at(c.x, c.y), c.ang, { n: 8, len: 120, dur: 0.3, m: c.m * 0.16 })],
  slam: ["찍은 자리에서 불길이 땅을 타고 양쪽으로 번진다", (A, K, c) => [0, PI].forEach((a) => MG.flame(A, at(c.x, c.gy - 6), a + (a ? 0.12 : -0.12), { n: 6, len: 80, dur: 0.35, m: c.m * 0.15 }))],
  rise: ["올려친 자리에서 불기둥이 위로 뿜어진다", (A, K, c) => MG.flame(A, at(c.x, c.gy - 6), -PI / 2 + c.d * 0.15, { n: 8, len: 100, dur: 0.3, m: c.m * 0.16 })],
  hook: ["끌려오는 적 뒤로 불꼬리가 길게 남는다", (A, K, c) => hitTs(c, 2).forEach((t) => MG.flame(A, () => ({ x: tx(t), y: ty(t) }), c.d > 0 ? 0 : PI, { n: 6, len: 70, dur: 0.5, m: c.m * 0.12 }))],
  sweep: ["도는 몸에서 불길이 사방으로 뿜어진다", (A, K, c) => cool(K, "m03s", 300) && MG.flame(A, () => ({ x: A.p.cx, y: A.p.cy }), (i) => i * 0.95, { n: 10, len: 64, dur: 0.35, m: c.m * 0.12 })],
  lash: ["줄 끝에서 불길이 앞으로 터져 나온다", (A, K, c) => { const q = lashEnd(c); MG.flame(A, at(q.x, q.y), c.ang, { n: 6, len: 80, dur: 0.25, m: c.m * 0.16 }); }],
  throw: ["도는 무기가 둘레로 불을 뿌린다", (A, K, c) => { for (let i = 0; i < 3; i++) { const q = throwPath(c, i, 3); A.later(q.ms, () => MG.flame(A, at(q.x, q.y), (k) => rnd(0, PI * 2) + k, { n: 4, len: 50, dur: 0.15, m: c.m * 0.12 })); } }],
  shot: ["날아간 길에 불이 남고 끝에서 불길이 뻗는다", { trail: "fire", frame: (A, K, R) => { R._f = (R._f ?? 0) + 1; R._f % 5 === 0 && A.pool(R.x, 12, 0.8, { m: 0.03, st: { burn: 1 }, y: R.y }); }, end: (A, K, x, y, c) => MG.flame(A, at(x, y), c.d > 0 ? 0 : PI, { n: 6, len: 70, dur: 0.25, m: c.m * 0.15 }) }],
  sp: ["특수 내내 앞으로 불을 뿜고 끝에 크게 내뿜는다", {
    tick: (A, K, q) => cool(K, "m03sp", 130) && MG.flame(A, () => ({ x: A.p.cx + q.d * 12, y: A.p.cy - 4 }), q.d > 0 ? 0 : PI, { n: 2, len: 60, dur: 0.1, m: q.m * 0.06 }),
    end: (A, K, q) => MG.flame(A, () => ({ x: A.p.cx + q.d * 12, y: A.p.cy - 4 }), q.d > 0 ? 0 : PI, { n: 12, len: 150, dur: 0.45, m: q.m * 0.16 }),
  }],
};

// ── 유성 낙하: 표식 자리에 하늘에서 운석이 떨어진다 ──
const fall = (A, x, gy, s, m, delay = 350) => MG.meteor(A, x, { s, gy, m, delay, r: 22 + s * 10, pool: s >= 1 ? 1 : 0, poolT: 1.2 });
const M04 = {
  cut: ["벤 적 위로 작은 운석이 떨어진다", (A, K, c) => { const t = first(c); t && cool(K, "m04c", 700) && fall(A, tx(t), t.body.y, 0, c.m * 1.6); }],
  thrust: ["찌른 끝자리에 운석이 떨어진다", (A, K, c) => cool(K, "m04t", 600) && fall(A, c.x + c.d * 20, c.gy, 1, c.m * 1.6)],
  slam: ["찍은 자리에 운석이 뒤따라 내리꽂힌다", (A, K, c) => cool(K, "m04s", 600) && fall(A, c.x, c.gy, 1, c.m * 1.8, 250)],
  rise: ["띄운 적에게 운석이 떨어진다", (A, K, c) => { const t = first(c); t && cool(K, "m04r", 700) && MG.meteor(A, tx(t), { s: 0, gy: ty(t) - 30, m: c.m * 1.6, delay: 380, pool: 0, r: 22 }); }],
  hook: ["끌어낸 자리에 운석이 떨어진다", (A, K, c) => { const t = first(c); t && cool(K, "m04h", 700) && fall(A, tx(t), t.body.y, 1, c.m * 1.4, 300); }],
  sweep: ["둘레 세 곳에 운석이 차례로 떨어진다", (A, K, c) => { if (!cool(K, "m04w", 1200)) return; [-1, 1, 0].forEach((s, i) => fall(A, c.px + s * c.reach, gyAt(A, c.px + s * c.reach, A.p.body.y), 0, c.m * 1.2, 250 + i * 180)); }],
  lash: ["줄 끝자리에 운석이 떨어진다", (A, K, c) => { const q = lashEnd(c); cool(K, "m04l", 600) && fall(A, q.x, gyAt(A, q.x, A.p.body.y), 1, c.m * 1.6); }],
  throw: ["무기가 닿은 끝자리에 운석이 떨어진다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m04x", 600) && fall(A, q.x, gyAt(A, q.x, A.p.body.y), 1, c.m * 1.6, 300); }],
  shot: ["꽂힌 자리에 운석이 떨어진다", { trail: "fire", end: (A, K, x, y, c) => cool(K, "m04sh", 500) && fall(A, x, gyAt(A, x, y), 1, c.m * 1.5), hit: (A, K, t, x, y, c) => cool(K, "m04sh", 500) && fall(A, tx(t), t.body.y, 1, c.m * 1.5) }],
  sp: ["단계마다 하늘에 운석이 맺히고 끝에 적들 위로 떨어진다", {
    ph: (A, K, q, n) => n <= 4 && stashAround(A, K, "m04", U.ART.meteor(A.sc, 0), "fire", 4).add(1),
    end: (A, K, q) => { const S = stashAround(A, K, "m04", U.ART.meteor(A.sc, 0), "fire", 4), n = Math.max(1, S.n), ts = A.K.near(q.px + q.d * 80, q.py, 260, n); S.take((s) => s.destroy()); for (let i = 0; i < n; i++) { const t = ts[i % Math.max(1, ts.length)], x = t ? tx(t) : q.px + q.d * (60 + i * 40); fall(A, x, gyAt(A, x, t ? t.body.y : A.p.body.y), i === n - 1 ? 2 : 1, q.m * 1.2, 200 + i * 160); } },
  }],
};

export const FIRE = { M01: { el: "fire", ...M01 }, M02: { el: "fire", ...M02 }, M03: { el: "fire", ...M03 }, M04: { el: "fire", ...M04 } };
