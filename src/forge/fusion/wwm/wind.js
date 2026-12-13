// 2차 융합 마법 규칙 — 바람: 바람 칼날(풍인) · 회오리(선풍) · 돌풍(돌개) · 상승 기류(솟바람)
import { U, MG, PI, rnd, tx, ty, cool, hitTs, first, throwPath, lashEnd, gyAt, pull, push, clearShots, lift } from "./kit.js";
const EL = "wind";

// ── 바람 칼날: 날이 떨어져 나가 날아간다 ──
const blade = (A, x, y, ang, m, o = {}) => MG.windBlade(A, x, y, ang, { m, speed: o.speed ?? 460, life: o.life ?? 0.45, scale: o.scale, pierce: 9 });
const M13 = {
  cut: ["벤 궤적이 바람 칼날로 떨어져 날아간다", (A, K, c) => cool(K, "m13c", 200) && blade(A, c.x, c.y, c.d > 0 ? 0.05 : PI - 0.05, c.m * 0.7)],
  thrust: ["칼끝에서 가는 바람 칼날이 빠르게 뻗는다", (A, K, c) => blade(A, c.x, c.y, c.ang, c.m * 0.7, { speed: 640, life: 0.45, scale: 0.8 })],
  slam: ["찍은 자리에서 바람 칼날 둘이 땅을 스쳐 양쪽으로 난다", (A, K, c) => [0, PI].forEach((a) => blade(A, c.x, c.gy - 10, a, c.m * 0.6, { speed: 420 }))],
  rise: ["올려친 궤적이 위로 바람 칼날을 날린다", (A, K, c) => blade(A, c.x, c.y, c.d > 0 ? -1.1 : PI + 1.1, c.m * 0.7)],
  hook: ["끌어당긴 줄을 따라 바람 칼날이 내 쪽으로 베고 지나간다", (A, K, c) => { const t = first(c); t && blade(A, tx(t) + c.d * 30, ty(t), c.d > 0 ? PI : 0, c.m * 0.6, { life: Math.abs(tx(t) - c.px) / 460 + 0.1 }); }],
  sweep: ["도는 몸에서 바람 칼날이 넷으로 흩어진다", (A, K, c) => cool(K, "m13s", 400) && [0.3, 1.9, 3.4, 5.0].forEach((a) => blade(A, c.px, c.py, a, c.m * 0.45, { life: 0.35 }))],
  lash: ["줄 끝이 터지는 소리가 바람 칼날이 되어 날아간다", (A, K, c) => { const q = lashEnd(c); blade(A, q.x, q.y, c.ang, c.m * 0.7); }],
  throw: ["도는 무기에서 바람 칼날이 떨어져 나간다", (A, K, c) => { for (let i = 0; i < 3; i++) { const q = throwPath(c, i, 3); A.later(q.ms, () => blade(A, q.x, q.y, c.ang + rnd(-0.3, 0.3), c.m * 0.4, { life: 0.35 })); } }],
  shot: ["화살 뒤를 바람 칼날이 바짝 따라간다", { trail: EL, start: (A, K, pr, c) => A.later(70, () => blade(A, A.p.cx + c.d * 10, A.p.cy - 6, Math.atan2(pr.vy, pr.vx), c.m * 0.6, { speed: Math.hypot(pr.vx, pr.vy) * 0.9, life: 0.5 })) }],
  sp: ["단계마다 바람 칼날이 날고 끝에 큰 칼날이 난다", {
    ph: (A, K, q) => blade(A, A.p.cx, A.p.cy, q.d > 0 ? 0 : PI, q.m * 0.5),
    end: (A, K, q) => blade(A, A.p.cx, A.p.cy, q.d > 0 ? 0 : PI, q.m * 1.3, { scale: 1.8, speed: 380, life: 0.8 }),
  }],
};

// ── 회오리: 한 점으로 빨아들인다 ──
const eye = (A, K, x, y, r, m, str = 260) => { A.spiral(x, y, r * 0.6, EL); MG.windStreak(A, x, y, rnd(0, PI), 1.2); A.later(90, () => A.spiral(x, y, r * 0.4, EL)); const ts = pull(A, K, x, y, r, str, { lift: 60 }); ts.forEach((t) => A.hit(t, m, { el: EL, kb: 0 })); return ts; };
const twister = (A, x, o = {}) => A.tornado(x, { dur: o.dur ?? 1.2, scale: o.scale ?? 0.7, vx: o.vx ?? 0, dir: o.dir, m: o.m, el: EL });
const M14 = {
  cut: ["벤 자리로 둘레 적이 빨려 든다", (A, K, c) => cool(K, "m14c", 300) && eye(A, K, c.x, c.y, 70, c.m * 0.3)],
  thrust: ["찌른 끝 한 점으로 앞줄 적이 빨려 든다", (A, K, c) => eye(A, K, c.x + c.d * 20, c.y, 90, c.m * 0.35, 320)],
  slam: ["찍은 자리로 양옆 적이 휘말려 모인다", (A, K, c) => cool(K, "m14s", 400) && eye(A, K, c.x, c.gy - 14, 110, c.m * 0.4, 360)],
  rise: ["올려친 자리 위 한 점으로 적이 감겨 떠오른다", (A, K, c) => { const ts = eye(A, K, c.x, c.y - 30, 70, c.m * 0.35); ts.forEach((t) => lift(t, 300)); }],
  hook: ["끌려오는 적이 회오리를 끌고 와 곁의 적까지 휘만다", (A, K, c) => { const t = first(c); t && A.later(120, () => t.dead || eye(A, K, tx(t), ty(t), 80, c.m * 0.3)); }],
  sweep: ["도는 몸이 회오리의 눈이 되어 둘레를 빨아들인다", (A, K, c) => cool(K, "m14w", 450) && eye(A, K, c.px, c.py, c.reach + 50, c.m * 0.3, 280)],
  lash: ["줄 끝자리에서 회오리가 일어 둘레를 모은다", (A, K, c) => { const q = lashEnd(c); cool(K, "m14l", 350) && eye(A, K, q.x, q.y, 80, c.m * 0.35); }],
  throw: ["날아가는 무기를 따라 회오리가 적을 끌고 간다", (A, K, c) => { for (let i = 0; i < 2; i++) { const q = throwPath(c, i, 2); A.later(q.ms, () => eye(A, K, q.x, q.y, 70, c.m * 0.25)); } }],
  shot: ["박힌 자리에서 작은 회오리가 일어난다", { trail: EL, end: (A, K, x, y, c) => cool(K, "m14sh", 600) && twister(A, x, { dur: 1.1, m: c.m * 0.15 }) }],
  sp: ["특수 내내 둘레를 빨아들이고 끝에 회오리를 앞으로 보낸다", {
    tick: (A, K, q) => cool(K, "m14sp", 220) && pull(A, K, A.p.cx, A.p.cy, 130, 200),
    end: (A, K, q) => twister(A, A.p.cx + q.d * 30, { dur: 2, scale: 1, vx: 120, dir: q.d, m: q.m * 0.2 }),
  }],
};

// ── 돌풍: 밀어내고 투사체를 날린다 ──
const blast = (A, K, x, y, r, m, dir = 0, str = 380) => { A.spiral(x, y, r * 0.5, EL); for (let i = 0; i < 5; i++) MG.windStreak(A, x + (dir || rnd(-1, 1)) * i * 10, y + rnd(-10, 10), dir < 0 ? PI : 0, 1.4); clearShots(A, x, y, r); const ts = push(A, K, x, y, r, str, dir); ts.forEach((t) => A.hit(t, m, { el: EL, kb: str })); return ts; };
const M15 = {
  cut: ["벤 적이 돌풍에 밀려나고 앞의 투사체가 날아간다", (A, K, c) => cool(K, "m15c", 250) && blast(A, K, c.x, c.y, 50, c.m * 0.4, c.d, 300)],
  thrust: ["칼끝에서 압축한 바람이 터져 앞줄을 멀리 밀어낸다", (A, K, c) => blast(A, K, c.x, c.y, 80, c.m * 0.5, c.d, 460)],
  slam: ["찍은 충격이 양쪽 돌풍이 되어 퍼진다", (A, K, c) => cool(K, "m15s", 400) && blast(A, K, c.x, c.gy - 12, 100, c.m * 0.5, 0, 420)],
  rise: ["올려친 돌풍이 적과 투사체를 위로 날린다", (A, K, c) => blast(A, K, c.x, c.y, 60, c.m * 0.4, c.d, 140).forEach((t) => lift(t, 420))],
  hook: ["빨아들였다가 한 박자 뒤 돌풍으로 내뱉는다", (A, K, c) => { pull(A, K, c.x, c.y, 90, 260); A.later(320, () => blast(A, K, A.p.cx + c.d * 20, A.p.cy, 90, c.m * 0.5, c.d, 420)); }],
  sweep: ["도는 몸에서 돌풍이 사방으로 터진다", (A, K, c) => cool(K, "m15w", 500) && blast(A, K, c.px, c.py, c.reach + 30, c.m * 0.4, 0, 360)],
  lash: ["줄 끝에서 공기가 펑 터진다", (A, K, c) => { const q = lashEnd(c); cool(K, "m15l", 300) && blast(A, K, q.x, q.y, 60, c.m * 0.5, 0, 380); }],
  throw: ["날아가는 무기가 길 위의 적을 바람으로 쓸어낸다", (A, K, c) => { const q = throwPath(c, 0, 1); A.later(q.ms * 0.5, () => blast(A, K, (c.px + q.x) / 2, c.py, c.reach * 0.5, c.m * 0.4, c.d, 360)); }],
  shot: ["맞은 적이 크게 날아가고 끝자리에서 공기가 터진다", { trail: EL, hit: (A, K, t, x, y, c) => U.light(t) && ((t.body.vx = c.d * 520), (t.body.vy = -160)), end: (A, K, x, y, c) => blast(A, K, x, y, 50, c.m * 0.3) }],
  sp: ["시작에 둘레 투사체를 지우고 끝에 큰 돌풍이 터진다", {
    start: (A, K, q) => clearShots(A, q.px, q.py, 160),
    end: (A, K, q) => blast(A, K, A.p.cx, A.p.cy, 150, q.m * 0.6, 0, 520),
  }],
};

// ── 상승 기류: 띄운다 (나도 뜬다) ──
const column = (A, K, x, gy, w, m, vy = 380) => { for (let i = 0; i < 6; i++) A.later(i * 30, () => MG.windStreak(A, x + rnd(-w / 2, w / 2), gy - i * 14, -PI / 2, 1.3)); A.spiral(x, gy - 20, w * 0.6, EL); const ts = A.K.trect(x - w / 2, x + w / 2, gy - 90, gy + 4); ts.forEach((t) => (lift(t, vy), A.hit(t, m, { el: EL, kb: 0 }))); return ts; };
const M16 = {
  cut: ["벤 적이 발밑 바람에 떠오른다", (A, K, c) => hitTs(c, 3).forEach((t) => cool(K, "m16c", 200) && column(A, K, tx(t), t.body.y, 30, c.m * 0.4, 300))],
  thrust: ["찌른 끝자리에서 바람 기둥이 솟는다", (A, K, c) => column(A, K, c.x + c.d * 16, c.gy, 34, c.m * 0.5)],
  slam: ["찍은 자리 양옆으로 바람 기둥이 솟는다", (A, K, c) => cool(K, "m16s", 400) && [-1, 1].forEach((s) => column(A, K, c.x + s * 26, c.gy, 30, c.m * 0.4))],
  rise: ["큰 바람 기둥이 적을 하늘 높이 띄우고 나도 뜬다", (A, K, c) => { column(A, K, c.x, c.gy, 44, c.m * 0.5, 520); A.p.body.vy = Math.min(A.p.body.vy, -240); }],
  hook: ["끌려온 적이 내 앞에서 바람에 떠오른다", (A, K, c) => { const t = first(c); t && A.later(180, () => t.dead || column(A, K, tx(t), t.body.y, 30, c.m * 0.4)); }],
  sweep: ["몸 둘레에 바람 기둥이 둥글게 솟는다", (A, K, c) => cool(K, "m16w", 500) && [-1, 1].forEach((s) => column(A, K, c.px + s * c.reach * 0.7, A.p.body.y, c.reach * 0.7, c.m * 0.35))],
  lash: ["줄 끝자리에서 바람 기둥이 솟는다", (A, K, c) => { const q = lashEnd(c); column(A, K, q.x, gyAt(A, q.x, A.p.body.y), 34, c.m * 0.45); }],
  throw: ["날아간 길 아래에서 바람 기둥이 솟는다", (A, K, c) => { for (let i = 0; i < 2; i++) { const q = throwPath(c, i, 2); A.later(q.ms, () => column(A, K, q.x, A.p.body.y, 30, c.m * 0.35)); } }],
  shot: ["박힌 자리에서 바람 기둥이 솟아 적을 띄운다", { trail: EL, end: (A, K, x, y, c) => column(A, K, x, gyAt(A, x, y + 20), 34, c.m * 0.4), hit: (A, K, t, x, y, c) => column(A, K, tx(t), t.body.y, 30, c.m * 0.4) }],
  sp: ["시작에 내가 떠오르고 끝에 앞에 큰 바람 기둥이 솟는다", {
    start: (A, K) => (A.p.body.vy = Math.min(A.p.body.vy, -300)),
    end: (A, K, q) => column(A, K, A.p.cx + q.d * 50, gyAt(A, A.p.cx + q.d * 50, A.p.body.y), 70, q.m * 0.6, 560),
  }],
};

export const WIND = { M13: { el: EL, ...M13 }, M14: { el: EL, ...M14 }, M15: { el: EL, ...M15 }, M16: { el: EL, ...M16 } };
