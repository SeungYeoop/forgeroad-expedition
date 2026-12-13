// 2차 융합 마법 규칙 — 빛: 빛의 창(광창) · 치유의 빛(은총) · 섬광 · 심판의 기둥(심판)
import { U, MG, WWM, PI, tx, ty, cool, hitTs, first, throwPath, lashEnd, stashAround, gyAt } from "./kit.js";
const EL = "light";

// ── 광창: 꿰뚫는 빛의 창이 곧게 날아간다 ──
const lance = (A, x, y, ang, m, o = {}) => MG.lightLance(A, x, y, ang, { m, speed: o.speed, life: o.life ?? 0.5, pierce: o.pierce });
const M25 = {
  cut: ["벤 방향으로 빛의 창 하나가 꿰뚫고 나간다", (A, K, c) => cool(K, "m25c", 320) && lance(A, c.px + c.d * 10, c.y, c.ang, c.m * 0.5)],
  thrust: ["찌른 끝에서 긴 빛의 창이 앞줄을 모두 꿰뚫는다", (A, K, c) => cool(K, "m25t", 260) && lance(A, c.x, c.y, c.ang, c.m * 0.7, { speed: 700, life: 0.6 })],
  slam: ["찍은 자리 양옆으로 빛의 창이 땅을 스치며 뻗는다", (A, K, c) => cool(K, "m25s", 450) && [0, PI].forEach((a) => lance(A, c.x, c.gy - 8, a, c.m * 0.5, { speed: 520, life: 0.4 }))],
  rise: ["올려친 끝에서 빛의 창 셋이 비스듬히 하늘로 솟는다", (A, K, c) => cool(K, "m25r", 400) && [-0.25, 0, 0.25].forEach((u) => lance(A, c.x, c.y, -PI / 2 + c.d * (0.5 + u), c.m * 0.35))],
  hook: ["끌려온 적의 뒤에서 빛의 창이 등을 꿰뚫는다", (A, K, c) => { const t = first(c); t && cool(K, "m25h", 400) && A.later(160, () => t.dead || lance(A, tx(t) + c.d * 90, ty(t), c.d > 0 ? PI : 0, c.m * 0.6, { speed: 600, life: 0.35 })); }],
  sweep: ["도는 몸에서 빛의 창 넷이 십자로 뻗는다", (A, K, c) => cool(K, "m25w", 700) && [0, 1, 2, 3].forEach((i) => lance(A, c.px, c.py, (i * PI) / 2 + PI / 4, c.m * 0.35, { life: 0.4 }))],
  lash: ["줄 끝에서 빛의 창이 꺾여 가장 가까운 적을 꿰뚫는다", (A, K, c) => { const q = lashEnd(c), t = A.K.near(q.x, q.y, 200, 1)[0]; cool(K, "m25l", 350) && lance(A, q.x, q.y, t ? Math.atan2(ty(t) - q.y, tx(t) - q.x) : c.ang, c.m * 0.5); }],
  throw: ["날아가는 무기가 빛의 창 셋을 아래로 내리꽂는다", (A, K, c) => { if (!cool(K, "m25x", 600)) return; for (let i = 0; i < 3; i++) { const q = throwPath(c, i, 3); A.later(q.ms, () => lance(A, q.x, q.y - 40, PI / 2, c.m * 0.35, { speed: 600, life: 0.25 })); } }],
  shot: ["화살이 빛의 창이 되고 맞은 적 뒤로 창이 꿰뚫고 나간다", { key: (A) => U.ART.lightLance(A.sc), hide: !0, trail: EL, hit: (A, K, t, x, y, c) => cool(K, "m25sh", 200) && lance(A, tx(t) + c.d * (t.body.w / 2 + 4), y, c.d > 0 ? 0 : PI, c.m * 0.5, { speed: 640, life: 0.45 }) }],
  sp: ["단계마다 빛의 창이 머리 위에 서고 끝에 한꺼번에 내리꽂힌다", {
    ph: (A, K) => stashAround(A, K, "m25", U.ART.lightLance(A.sc), EL, 5).add(1),
    end: (A, K, q) => { const S = stashAround(A, K, "m25", U.ART.lightLance(A.sc), EL, 5), ts = A.K.near(q.px + q.d * 60, q.py, 260, Math.max(1, S.n)); S.take((s, x, y, i) => { s.destroy(); const t = ts[i % Math.max(1, ts.length)]; A.later(i * 80, () => lance(A, x, y, t ? Math.atan2(ty(t) - y, tx(t) - x) : (q.d > 0 ? 0 : PI), q.m * 0.6, { speed: 680 })); }); },
  }],
};

// ── 은총: 때린 만큼 빛 알갱이가 돌아와 체력을 채운다 ──
const heal = (A, x, y, n) => MG.motes(A, x, y, n, WWM.heal);
const M26 = {
  cut: ["벤 적에게서 빛 알갱이가 돌아와 체력을 채운다", (A, K, c) => cool(K, "m26c", 300) && hitTs(c, 2).forEach((t) => heal(A, tx(t), ty(t), 1))],
  thrust: ["찌른 적에게서 빛 알갱이 둘이 돌아온다", (A, K, c) => { const t = first(c); t && cool(K, "m26t", 300) && heal(A, tx(t), ty(t), 2); }],
  slam: ["찍은 자리에 빛 고리가 퍼지고 맞은 수만큼 알갱이가 돌아온다", (A, K, c) => { if (!cool(K, "m26s", 500)) return; A.flash(c.x, c.gy - 10, 50, EL); const ts = A.K.trect(c.x - 50, c.x + 50, c.gy - 50, c.gy + 6); ts.forEach((t) => A.hit(t, c.m * 0.2, { el: EL })); heal(A, c.x, c.gy - 10, Math.min(4, ts.length)); }],
  rise: ["올려친 적에게서 빛 알갱이가 솟아 내게 떨어진다", (A, K, c) => hitTs(c, 2).forEach((t) => cool(K, "m26r", 300) && heal(A, tx(t), ty(t) - 20, 2))],
  hook: ["끌려오는 적에게서 빛이 끌려 나와 체력을 채운다", (A, K, c) => { const t = first(c); t && cool(K, "m26h", 400) && (A.hit(t, c.m * 0.2, { el: EL }), heal(A, tx(t), ty(t), 3)); }],
  sweep: ["둘레에 빛의 고리가 돌아 나를 조금씩 채운다", (A, K, c) => { if (!cool(K, "m26w", 700)) return; A.flash(c.px, c.py, c.reach + 20, EL); A.healAmt(A.p.maxHp * WWM.heal * 0.5); hitTs(c, 3).forEach((t) => heal(A, tx(t), ty(t), 1)); }],
  lash: ["줄 끝에 맞은 적에게서 빛이 줄을 타고 돌아온다", (A, K, c) => { const q = lashEnd(c); A.K.near(q.x, q.y, 40, 1).forEach((t) => cool(K, "m26l", 350) && heal(A, tx(t), ty(t), 2)); }],
  throw: ["돌아오는 무기가 빛 알갱이를 주워 온다", (A, K, c) => { const q = throwPath(c, 0, 1); A.later(q.ms, () => { const ts = A.K.trect(Math.min(c.px, q.x), Math.max(c.px, q.x), c.py - 30, c.py + 30); ts.length && cool(K, "m26x", 500) && heal(A, q.x, q.y, Math.min(3, ts.length)); }); }],
  shot: ["맞은 적에게서 빛 알갱이가 나에게 되돌아온다", { trail: EL, hit: (A, K, t, x, y, c) => cool(K, "m26sh", 300) && heal(A, tx(t), ty(t), 1) }],
  sp: ["단계마다 빛 알갱이가 모이고 끝에 크게 체력을 채운다", {
    ph: (A, K, q) => { A.flash(q.px, q.py, 40, EL); A.K.near(q.px, q.py, 90, 3).forEach((t) => (A.hit(t, q.m * 0.2, { el: EL }), heal(A, tx(t), ty(t), 1))); },
    end: (A, K, q) => { A.flash(A.p.cx, A.p.cy, 70, EL, 400); A.puff("star", A.p.cx, A.p.cy, 12, EL); A.healAmt(A.p.maxHp * WWM.heal * 4); },
  }],
};

// ── 섬광: 눈부신 빛에 적이 멈춘다 ──
const blind = (A, x, y, r, m, stun) => { A.flash(x, y, r, EL, 260); A.puff("star", x, y, 6, EL); A.K.tin(x, y, r).forEach((t) => A.hit(t, m, { el: EL, kb: 0, st: { stun } })); };
const M27 = {
  cut: ["벤 순간 번쩍여 앞의 적이 잠깐 멈춘다", (A, K, c) => cool(K, "m27c", 900) && blind(A, c.x, c.y, 30, c.m * 0.2, 0.4)],
  thrust: ["찌른 적의 눈앞에서 섬광이 터져 오래 멈춘다", (A, K, c) => { const t = first(c); t && cool(K, "m27t", 900) && blind(A, tx(t), ty(t) - 6, 22, c.m * 0.3, 0.8); }],
  slam: ["찍은 자리에서 큰 섬광이 터져 둘레가 모두 멈춘다", (A, K, c) => cool(K, "m27s", 1400) && (blind(A, c.x, c.gy - 20, 64, c.m * 0.25, 0.7), A.shake?.(2))],
  rise: ["올려친 적의 머리 위에서 섬광이 터진다", (A, K, c) => { const t = first(c); t && cool(K, "m27r", 900) && blind(A, tx(t), ty(t) - 24, 30, c.m * 0.25, 0.6); }],
  hook: ["끌려온 적이 내 앞에서 섬광에 굳는다", (A, K, c) => { const t = first(c); t && cool(K, "m27h", 1000) && A.later(180, () => t.dead || blind(A, tx(t), ty(t), 26, c.m * 0.2, 1)); }],
  sweep: ["몸 둘레가 번쩍여 다가온 적이 모두 멈춘다", (A, K, c) => cool(K, "m27w", 1600) && blind(A, c.px, c.py, c.reach + 26, c.m * 0.2, 0.6)],
  lash: ["줄 끝이 섬광처럼 터진다", (A, K, c) => { const q = lashEnd(c); cool(K, "m27l", 900) && blind(A, q.x, q.y, 30, c.m * 0.25, 0.5); }],
  throw: ["날아간 끝자리에서 섬광이 터진다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m27x", 1000) && A.later(q.ms, () => blind(A, q.x, q.y, 40, c.m * 0.25, 0.6)); }],
  shot: ["박힌 자리에서 섬광이 터져 둘레가 멈춘다", { trail: EL, end: (A, K, x, y, c) => cool(K, "m27sh", 900) && blind(A, x, y, 34, c.m * 0.2, 0.6) }],
  sp: ["단계마다 번쩍이고 끝에 화면을 덮는 섬광이 모두를 멈춘다", {
    ph: (A, K, q) => blind(A, A.p.cx + q.d * 30, A.p.cy, 34, q.m * 0.15, 0.3),
    end: (A, K, q) => { A.flash(A.p.cx, A.p.cy, 260, EL, 500); A.K.near(A.p.cx, A.p.cy, 260, 12).forEach((t) => A.hit(t, q.m * 0.4, { el: EL, kb: 0, st: { stun: 1.4 } })); },
  }],
};

// ── 심판: 하늘에서 빛기둥이 내리꽂힌다 (늦게 · 세게) ──
const pillar = (A, x, gy, m, w = 5, delay = 260) => A.strike(x, { el: EL, cloud: 0, gy, m, w, delay, r: 22 + w * 2 });
const M28 = {
  cut: ["벤 적 위로 잠시 뒤 빛기둥이 떨어진다", (A, K, c) => { const t = first(c); t && cool(K, "m28c", 600) && pillar(A, tx(t), t.body.y, c.m * 0.5, 4); }],
  thrust: ["찌른 끝 너머에 빛기둥이 떨어진다", (A, K, c) => { const x = c.x + c.d * 30; cool(K, "m28t", 600) && pillar(A, x, gyAt(A, x, A.p.body.y), c.m * 0.5, 4); }],
  slam: ["찍은 자리 앞으로 빛기둥 셋이 차례로 떨어진다", (A, K, c) => { if (!cool(K, "m28s", 900)) return; for (let i = 0; i < 3; i++) { const x = c.x + c.d * i * 40; pillar(A, x, gyAt(A, x, c.gy), c.m * 0.5, 5, 200 + i * 140); } }],
  rise: ["띄운 적에게 빛기둥이 내리꽂혀 땅에 박는다", (A, K, c) => { const t = first(c); t && cool(K, "m28r", 700) && A.later(200, () => t.dead || (pillar(A, tx(t), gyAt(A, tx(t), t.body.y + 40), c.m * 0.6, 5, 80), U.light(t) && (t.body.vy = 500))); }],
  hook: ["끌려온 적이 선 자리에 빛기둥이 떨어진다", (A, K, c) => { const t = first(c); t && cool(K, "m28h", 700) && A.later(200, () => pillar(A, c.px + c.d * 24, A.p.body.y, c.m * 0.6, 5, 120)); }],
  sweep: ["몸 양옆에 빛기둥이 함께 떨어진다", (A, K, c) => cool(K, "m28w", 1000) && [-1, 1].forEach((u) => { const x = c.px + u * (c.reach + 10); pillar(A, x, gyAt(A, x, A.p.body.y), c.m * 0.5, 4); })],
  lash: ["줄 끝이 닿은 자리에 빛기둥이 떨어진다", (A, K, c) => { const q = lashEnd(c); cool(K, "m28l", 700) && pillar(A, q.x, gyAt(A, q.x, A.p.body.y), c.m * 0.5, 4); }],
  throw: ["무기가 닿은 가장 먼 자리에 큰 빛기둥이 떨어진다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m28x", 900) && pillar(A, q.x, gyAt(A, q.x, A.p.body.y), c.m * 0.7, 6, q.ms + 200); }],
  shot: ["박힌 자리에 빛기둥이 떨어진다", { trail: EL, end: (A, K, x, y, c) => cool(K, "m28sh", 700) && pillar(A, x, gyAt(A, x, y + 20), c.m * 0.6, 5) }],
  sp: ["단계마다 적 위에 표식이 서고 끝에 모두에게 빛기둥이 떨어진다", {
    ph: (A, K, q) => A.K.near(q.px, q.py, 220, 2).forEach((t) => A.puff("star", tx(t), t.body.y - t.body.h - 10, 5, EL)),
    end: (A, K, q) => A.K.near(q.px, q.py, 260, 5).forEach((t, i) => pillar(A, tx(t), t.body.y, q.m * 0.9, 7, 200 + i * 120)),
  }],
};

export const LIGHT = { M25: { el: EL, ...M25 }, M26: { el: EL, ...M26 }, M27: { el: EL, ...M27 }, M28: { el: EL, ...M28 } };
