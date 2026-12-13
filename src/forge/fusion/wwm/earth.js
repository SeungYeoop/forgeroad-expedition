// 2차 융합 마법 규칙 — 땅: 바위 투척(투석) · 가시 돌기(가시돌) · 지진(땅울림) · 대지의 손(돌손)
import { U, MG, PI, rnd, tx, cool, hitTs, first, throwPath, lashEnd, stashAround, gyAt, lift } from "./kit.js";
const EL = "earth";

// ── 바위 투척: 무거운 바위가 포물선으로 떨어지고 구른다 ──
const rock = (A, x, y, ang, m, o = {}) => MG.rockFly(A, x, y, ang, { m, speed: o.speed ?? 380, grav: o.grav ?? 600, life: o.life ?? 1.2, r: o.r ?? 22, mEnd: m * 0.8, scale: o.scale });
const drop = (A, x, gy, m, o = {}) => rock(A, x + rnd(-6, 6), gy - (o.h ?? 160), PI / 2, m, { speed: 120, grav: 900, scale: o.scale });
const M17 = {
  cut: ["벤 궤적에서 돌조각이 튀어 날아간다", (A, K, c) => cool(K, "m17c", 300) && rock(A, c.x, c.y, c.d > 0 ? -0.25 : PI + 0.25, c.m * 0.5, { speed: 340, scale: 0.6, r: 16 })],
  thrust: ["칼끝에서 바위가 낮고 빠르게 쏘아진다", (A, K, c) => cool(K, "m17t", 280) && rock(A, c.x, c.y, c.ang, c.m * 0.7, { speed: 460, grav: 200, scale: 0.8 })],
  slam: ["찍은 땅에서 바위가 퍼 올려져 앞으로 튀어 구른다", (A, K, c) => cool(K, "m17s", 500) && rock(A, c.x, c.gy - 12, c.d > 0 ? -0.55 : PI + 0.55, c.m * 0.8, { speed: 300 })],
  rise: ["올려친 바위가 높이 솟았다가 앞에 떨어진다", (A, K, c) => cool(K, "m17r", 450) && rock(A, c.x, c.y, c.d > 0 ? -1.25 : PI + 1.25, c.m * 0.8, { speed: 360 })],
  hook: ["끌려온 적 위로 바위가 떨어진다", (A, K, c) => { const t = first(c); t && cool(K, "m17h", 500) && A.later(150, () => drop(A, tx(t), t.body.y, c.m * 0.8)); }],
  sweep: ["도는 몸에서 돌덩이가 양쪽으로 튄다", (A, K, c) => cool(K, "m17w", 500) && [-1, 1].forEach((s) => rock(A, c.px, c.py, s > 0 ? -0.6 : PI + 0.6, c.m * 0.5, { speed: 280, scale: 0.7, r: 18 }))],
  lash: ["줄 끝자리에 하늘에서 바위가 떨어진다", (A, K, c) => { const q = lashEnd(c); cool(K, "m17l", 450) && drop(A, q.x, gyAt(A, q.x, A.p.body.y), c.m * 0.8); }],
  throw: ["무기를 따라 바위가 날아가 끝자리에 떨어진다", (A, K, c) => cool(K, "m17x", 500) && rock(A, c.px, c.py - 6, c.d > 0 ? -0.35 : PI + 0.35, c.m * 0.8, { speed: c.reach * 3 + 120 })],
  shot: ["화살이 돌덩이를 달고 날아가 박힌 자리에서 부서진다", { key: (A) => U.ART.boulder(A.sc), trail: EL, start: (A, K, pr) => pr.sprite?.setScale?.(1), end: (A, K, x, y, c) => (A.boom(x, y, 24, c.m * 0.6, { el: EL, snd: "thud" }), A.radial(5, { spr: "pebble", el: EL, x, y, speed: 200, life: 0.4, grav: 600, m: c.m * 0.15, scale: 1.2, r: 6 }, -PI)) }],
  sp: ["단계마다 바위가 모이고 끝에 앞으로 쏟아진다", {
    ph: (A, K) => stashAround(A, K, "m17", U.ART.boulder(A.sc), EL, 4).add(1),
    end: (A, K, q) => stashAround(A, K, "m17", U.ART.boulder(A.sc), EL, 4).take((s, x, y, i) => { s.destroy(); A.later(i * 110, () => drop(A, A.p.cx + q.d * (50 + i * 34), gyAt(A, A.p.cx + q.d * (50 + i * 34), A.p.body.y), q.m * 0.6)); }),
  }],
};

// ── 가시 돌기: 땅에서 돌가시가 줄지어 솟는다 ──
function spikes(A, x, gy, dir, n, m, o = {}) {
  const seen = new Set();
  for (let i = 0; i < n; i++) A.later(i * (o.step ?? 45), () => {
    const xx = x + dir * i * (o.gap ?? 18), g = gyAt(A, xx, gy), h = (o.h ?? 18) + (i === n - 1 ? (o.big ?? 0) : 0);
    A.spikeAt(xx, g, h), A.puff("rock", xx, g - 2, 2, EL);
    for (const t of A.K.trect(xx - 10, xx + 10, g - h - 10, g + 4, seen)) seen.add(t), A.hit(t, m, { el: EL, up: o.up ?? 240, kb: 40 });
  });
}
const M18 = {
  cut: ["벤 자리 앞으로 돌가시 둘이 솟는다", (A, K, c) => cool(K, "m18c", 260) && spikes(A, c.x, c.gy, c.d, 2, c.m * 0.5)],
  thrust: ["찌른 끝부터 돌가시가 줄지어 솟아 나간다", (A, K, c) => spikes(A, c.x, c.gy, c.d, 5, c.m * 0.4)],
  slam: ["찍은 자리 양쪽으로 돌가시가 차례로 솟는다", (A, K, c) => cool(K, "m18s", 400) && [-1, 1].forEach((s) => spikes(A, c.x, c.gy, s, 4, c.m * 0.45))],
  rise: ["적의 발밑에서 큰 돌가시가 솟아 꿰어 띄운다", (A, K, c) => hitTs(c, 3).forEach((t) => spikes(A, tx(t), t.body.y, 1, 1, c.m * 0.7, { h: 28, up: 420 }))],
  hook: ["끌려온 적 등 뒤에서 돌가시가 솟아 나에게 밀어붙인다", (A, K, c) => { const t = first(c); t && A.later(160, () => t.dead || (spikes(A, tx(t) + c.d * 14, t.body.y, 1, 1, c.m * 0.6, { h: 24 }), U.light(t) && (t.body.vx = -c.d * 280))); }],
  sweep: ["몸 둘레로 돌가시가 빙 둘러 솟는다", (A, K, c) => cool(K, "m18w", 500) && [-1, 1].forEach((s) => spikes(A, c.px + s * 14, A.p.body.y, s, 3, c.m * 0.4, { gap: 16 }))],
  lash: ["줄 아래 땅을 따라 돌가시가 차례로 솟는다", (A, K, c) => spikes(A, c.px + c.d * 16, A.p.body.y, c.d, Math.max(3, Math.round(c.reach / 20)), c.m * 0.35, { gap: 20, step: 35 })],
  throw: ["날아간 무기 뒤를 따라 돌가시가 솟는다", (A, K, c) => { for (let i = 0; i < 4; i++) { const q = throwPath(c, i, 4); A.later(q.ms + 60, () => spikes(A, q.x, A.p.body.y, c.d, 1, c.m * 0.35)); } }],
  shot: ["박힌 자리에서 돌가시가 화살 쪽으로 달린다", { trail: EL, end: (A, K, x, y, c) => spikes(A, x, gyAt(A, x, y + 20), c.d, 3, c.m * 0.4) }],
  sp: ["단계마다 둘레에 돌가시가 솟고 끝에 앞으로 큰 가시 줄이 달린다", {
    ph: (A, K, q) => [-1, 1].forEach((s) => spikes(A, A.p.cx + s * 20, A.p.body.y, s, 1, q.m * 0.3)),
    end: (A, K, q) => spikes(A, A.p.cx + q.d * 20, A.p.body.y, q.d, 8, q.m * 0.45, { h: 22, big: 12 }),
  }],
};

// ── 지진: 땅이 울려 튀어 오른다 ──
const tremor = (A, K, x, gy, r, m, up = 300) => { A.shake(2); A.crack(x, gy, r * 1.4, EL); A.puff("smoke", x, gy - 2, 6, EL); A.puff("rock", x, gy - 2, 4, EL); const ts = A.K.trect(x - r, x + r, gy - 40, gy + 6).filter((t) => Math.abs(t.body.vy) < 60); ts.forEach((t) => (A.hit(t, m, { el: EL, up, kb: 20, stag: 0.5 }))); return ts; };
const crack = (A, x, gy, dir, m, n) => MG.fissure(A, x, gy, dir, { n, m, gap: 20 });
const M19 = {
  cut: ["벤 자리 땅이 울려 둘레 적이 튀어 오른다", (A, K, c) => cool(K, "m19c", 300) && tremor(A, K, c.x, c.gy, 34, c.m * 0.4, 220)],
  thrust: ["찌른 끝부터 땅이 앞으로 갈라진다", (A, K, c) => crack(A, c.x, c.gy, c.d, c.m * 0.4, 4)],
  slam: ["찍은 자리에서 땅이 양쪽으로 크게 갈라진다", (A, K, c) => cool(K, "m19s", 400) && [-1, 1].forEach((s) => crack(A, c.x, c.gy, s, c.m * 0.45, 5))],
  rise: ["땅이 받쳐 올려 띄운 적이 더 높이 솟는다", (A, K, c) => { tremor(A, K, c.x, c.gy, 30, c.m * 0.3, 200); hitTs(c, 3).forEach((t) => lift(t, 520)); }],
  hook: ["끌려온 길을 따라 땅이 쩍 갈라진다", (A, K, c) => { const t = first(c); t && crack(A, tx(t), t.body.y, -c.d, c.m * 0.35, Math.max(2, Math.round(Math.abs(tx(t) - c.px) / 20))); }],
  sweep: ["몸 둘레 땅이 둥글게 울려 적이 튀어 오른다", (A, K, c) => cool(K, "m19w", 500) && tremor(A, K, c.px, A.p.body.y, c.reach + 30, c.m * 0.4)],
  lash: ["줄 끝에서 땅이 앞으로 갈라진다", (A, K, c) => { const q = lashEnd(c); crack(A, q.x, gyAt(A, q.x, A.p.body.y), c.d, c.m * 0.4, 3); }],
  throw: ["떨어진 무기 자리에서 땅이 울린다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m19x", 500) && A.later(q.ms, () => tremor(A, K, q.x, A.p.body.y, 40, c.m * 0.5)); }],
  shot: ["박힌 자리에서 땅이 울린다", { trail: EL, end: (A, K, x, y, c) => tremor(A, K, x, gyAt(A, x, y + 20), 34, c.m * 0.4) }],
  sp: ["단계마다 땅을 울리고 끝에 화면이 흔들려 땅 위 적이 모두 튄다", {
    ph: (A, K, q) => tremor(A, K, A.p.cx, A.p.body.y, 50, q.m * 0.3),
    end: (A, K, q) => { A.shake(7); tremor(A, K, A.p.cx, A.p.body.y, 220, q.m * 0.6, 380); [-1, 1].forEach((s) => crack(A, A.p.cx, A.p.body.y, s, 0, 6)); },
  }],
};

// ── 대지의 손: 땅에서 솟은 돌손이 붙잡는다 ──
function hand(A, t, o = {}) {
  if (!t || t.dead) return;
  const g = t.body.y, s = U.spr(A.sc, U.ART.shadowHand(A.sc), tx(t), g + 22, { depth: 31, origin: [0.5, 1], scale: o.scale ?? 1.1 }).setTint(0xb08c64);
  A.sc.tweens.add({ targets: s, y: g + 4, duration: 130, ease: "Back.easeOut", yoyo: !0, hold: (o.hold ?? 0.6) * 1000, onComplete: () => s.destroy() });
  A.puff("rock", tx(t), g - 2, 5, EL);
  A.hit(t, o.m ?? 0.3, { el: EL, kb: 0, st: { stun: o.hold ?? 0.6 }, up: o.up });
  o.up && lift(t, o.up);
}
const fist = (A, x, gy, dir, m) => { const s = U.spr(A.sc, U.ART.shadowHand(A.sc), x, gy + 24, { depth: 31, origin: [0.5, 1], scale: 2 }).setTint(0xb08c64).setRotation(dir * 0.5); A.sc.tweens.add({ targets: s, y: gy + 2, x: x + dir * 20, duration: 140, ease: "Back.easeOut", yoyo: !0, hold: 180, onComplete: () => s.destroy() }); A.later(120, () => A.boom(x + dir * 20, gy - 14, 34, m, { el: EL, snd: "thud" })); };
const M20 = {
  cut: ["벤 적을 땅에서 솟은 돌손이 잠깐 붙잡는다", (A, K, c) => { const t = first(c); t && cool(K, "m20c", 450) && hand(A, t, { m: c.m * 0.4, hold: 0.5 }); }],
  thrust: ["찔린 적을 돌손이 그 자리에 붙든다", (A, K, c) => { const t = first(c); t && cool(K, "m20t", 450) && hand(A, t, { m: c.m * 0.5, hold: 1 }); }],
  slam: ["찍은 자리 양옆에서 돌손 둘이 손뼉을 친다", (A, K, c) => { if (!cool(K, "m20s", 500)) return; [-1, 1].forEach((s) => { const sp = U.spr(A.sc, U.ART.shadowHand(A.sc), c.x + s * 26, c.gy + 24, { depth: 31, origin: [0.5, 1], scale: 1.3 }).setTint(0xb08c64).setRotation(-s * 0.6); A.sc.tweens.add({ targets: sp, y: c.gy + 2, x: c.x + s * 8, duration: 150, yoyo: !0, hold: 120, onComplete: () => sp.destroy() }); }); A.later(140, () => A.boom(c.x, c.gy - 14, 30, c.m * 0.6, { el: EL, snd: "thud" })); }],
  rise: ["돌손이 적을 움켜쥐고 위로 던져 올린다", (A, K, c) => hitTs(c, 2).forEach((t) => hand(A, t, { m: c.m * 0.4, hold: 0.2, up: 480 }))],
  hook: ["끌려온 적을 돌손이 받아 내 앞 땅에 메친다", (A, K, c) => { const t = first(c); t && A.later(180, () => t.dead || (hand(A, t, { m: c.m * 0.6, hold: 0.7 }), A.shake(2))); }],
  sweep: ["몸 둘레 땅에서 돌손들이 솟아 적을 붙잡는다", (A, K, c) => cool(K, "m20w", 600) && hitTs(c, 3).forEach((t) => hand(A, t, { m: c.m * 0.35, hold: 0.6 }))],
  lash: ["줄 끝자리에서 돌손이 솟아 붙잡는다", (A, K, c) => { const q = lashEnd(c), t = A.K.near(q.x, q.y, 40, 1)[0]; t ? cool(K, "m20l", 450) && hand(A, t, { m: c.m * 0.5, hold: 0.8 }) : cool(K, "m20l", 450) && fist(A, q.x, gyAt(A, q.x, A.p.body.y), c.d, c.m * 0.4); }],
  throw: ["돌손이 날아온 무기를 받아 쳐 땅을 내리친다", (A, K, c) => { const q = throwPath(c, 0, 1); cool(K, "m20x", 500) && A.later(q.ms, () => fist(A, q.x, A.p.body.y, c.d, c.m * 0.6)); }],
  shot: ["맞은 적을 돌손이 솟아 붙잡는다", { trail: EL, hit: (A, K, t, x, y, c) => cool(K, "m20sh", 400) && hand(A, t, { m: c.m * 0.4, hold: 0.8 }) }],
  sp: ["단계마다 돌손이 가까운 적을 쥐고 끝에 큰 돌주먹이 친다", {
    ph: (A, K, q) => hand(A, A.K.near(q.px, q.py, 160, 1)[0], { m: q.m * 0.3, hold: 0.6 }),
    end: (A, K, q) => fist(A, A.p.cx + q.d * 44, A.p.body.y, q.d, q.m * 1.1),
  }],
};

export const EARTH = { M17: { el: EL, ...M17 }, M18: { el: EL, ...M18 }, M19: { el: EL, ...M19 }, M20: { el: EL, ...M20 } };
