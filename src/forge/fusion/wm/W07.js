// 무기+마법 조합책: 전투망치(W07) 줄 — 2연 내려치기 · 특수 「지진 강타」(살짝 뛰어 → 내려찍고 앞으로 충격이 달림)
//   망치 = 앞에 뜬 마법을 공처럼 쳐 날리고, 뛰어오를 때 망치머리에 얹은 마법을 땅에 짓뭉개 양쪽으로 터뜨린다 (설계표 docs/plan/wm-design.md)
//   W07+M07 서리 성벽 망치는 run.js 견본. 특수 단계: ph 0 뛰어오름 → 1 떨어짐 → 2 내려찍음(앞 18px, 충격 x0 + dir·(22 + i·24))
import { FUSE_FX, SPECIAL } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const fwd = (K, a = 0) => (fd(K) > 0 ? a : PI - a);
const head = (K) => ({ x: K.p.cx - fd(K) * 4, y: K.p.body.y - 54 }); // 치켜든 망치머리 위
const smX = (K) => K.p.cx + fd(K) * 18; // 내려찍은 자리
const hitX = (K) => K.p.cx + fd(K) * U.reach(K) * 0.85; // 좌클릭 내려친 자리
const slam = (ph) => ph === 2;
const segs = (K) => { const n = SPECIAL.W07.segs, out = []; for (let i = 0; i < n; i++) out.push(smX(K) + fd(K) * (22 + i * 24)); return out; };
// 망치머리에 얹기 (뛰어오름 · 떨어짐 동안)
const carry = (A, K, c, key, el) => c.ph < 2 && U.held(A, K, "hd", { el, at: head, key: () => key, bob: 0 });
const drop = (K) => { const H = K.st.hd; if (!H || H.gone) return null; const q = { x: H.x, y: H.y }; H.drop(); return q; };
// 좌클릭: 앞에 뜬 물체 (swing에서 띄우고 strike에서 쳐 날림)
const tee = (A, K, key, o = {}) => { const s = U.spr(A.sc, key, hitX(K) + fd(K) * 4, K.p.body.y - (o.h ?? 26), { depth: 28, alpha: 0 }); A.sc.tweens.add({ targets: s, alpha: 1, y: s.y - 4, duration: 90 }); K.st._tee = s; return s; };
function bat(A, K, o) {
  const s = K.st._tee;
  K.st._tee = null;
  if (!s?.active) return null;
  A.flash(s.x, s.y, 14, o.el, 120), A.snd("crit", 1.1), A.shake(2);
  return U.fly(A, { s, x: s.x, y: s.y, ang: fwd(K, o.a ?? -0.05), speed: o.speed ?? 560, life: o.life ?? 0.6, r: o.r ?? 9, m: o.m ?? N.md, el: o.el, pierce: o.pierce ?? 2, spinV: fd(K) * (o.spin ?? 14), grav: o.grav ?? 0, kb: 260, trail: o.el, tick: o.tick, end: o.end });
}
// 짓뭉갬: 납작하게 퍼지는 그림 + 양쪽 물결 (fn(x, 거리, 방향))
function flatten(A, K, el, fn, o = {}) {
  const x = smX(K), g = K.p.body.y;
  U.burst(A.sc, el, 2, x, g - 10), A.flash(x, g - 6, 40, el, 260);
  for (const d of [-1, 1]) for (let i = 0; i < (o.n ?? 5); i++) A.later(i * (o.step ?? 55), () => fn(x + d * (16 + i * (o.gap ?? 22)), d, i));
}

export const W07 = {
  "W07+M01": {
    n: "화구 치는 망치",
    d: "두 번째 내려치기 앞에 화염구가 떠오르고, 망치가 그것을 정통으로 쳐서 곧게 멀리 날려 보낸다 — 닿은 곳에서 터진다. 특수: 뛰어오를 때 망치머리에 화염구를 얹고 내려와 땅에 짓뭉갠다 — 납작해진 불이 양쪽으로 물결처럼 달린다",
    swing(A, K, C) { U.lastHit(C, K) && tee(A, K, U.orbKey(A.sc, "fire", 1)); },
    strike(A, K, C) { U.lastHit(C, K) && bat(A, K, { el: "fire", m: N.md, end: (px, py) => M.pop(A, "fire", px, py, 1, N.md) }); },
    sp: {
      tick(A, K, c) { carry(A, K, c, U.orbKey(A.sc, "fire", 2), "fire"); },
      ph(A, K, c, ph) { if (slam(ph)) { drop(K); flatten(A, K, "fire", (x) => { const g = A.gy(x, K.p.body.y - 8); A.puff("flame", x, g - 6, 6, "fire"); A.K.trect(x - 12, x + 12, g - 30, g + 4).forEach((t) => A.hit(t, N.md, { el: "fire", st: { burn: 1 }, up: 160 })); }); } },
      end: (A, K) => drop(K),
    },
  },
  "W07+M02": {
    n: "고리 던지는 망치",
    d: "망치머리에 불꽃 고리가 걸려 돌고, 두 번째 내려치기에 그 고리를 고리 던지기처럼 쳐 보낸다 — 돌며 날아가 지나는 적을 태운다. 특수: 망치머리의 고리를 땅에 짓뭉개 — 땅 위로 큰 불 고리가 둥글게 퍼졌다 사그라든다",
    tick(A, K) { if (!K.st.rg || K.st.rg.t <= 0) K.st.rg = M.flameRing(A, () => U.tip(K, 0.75, -30), { n: 5, R: 9, dur: 99, m: N.tick * 0.5, spd: 10, scale: 0.5 }); },
    strike(A, K, C) {
      if (!U.lastHit(C, K) || !K.st.rg) return;
      K.st.rg.t = 0, (K.st.rg = null);
      const q = U.tip(K, 0.8, -26), t0 = U.now();
      M.flameRing(A, () => { const u = (U.now() - t0) / 1000; return { x: q.x + fd(K) * u * 380, y: q.y - Math.sin(Math.min(1, u * 1.6) * PI) * 16 }; }, { n: 7, R: 14, dur: 0.7, m: N.md, spd: 16 * fd(K), scale: 0.8, hr: 12 });
    },
    sp: {
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const x = smX(K), g = K.p.body.y, t0 = U.now();
        A.later(10, () => M.flameRing(A, () => ({ x, y: g - 12 }), { n: 14, R: 20, dur: 0.9, m: N.md, spd: 4, hr: 12 }));
        A.K.ent({ dur: 0.9, upd: () => { const u = (U.now() - t0) / 900, R = 20 + u * 70; for (const d of [-1, 1]) Math.random() < 0.8 && A.puff("flame", x + d * R, A.gy(x + d * R, g - 8) - 4, 2, "fire"); A.K.trect(x - R - 6, x + R + 6, g - 30, g + 4).forEach((t) => Math.abs(tx(t) - x) > R - 14 && U.every(K, "fr" + (tx(t) | 0), 300) && A.hit(t, N.lt, { el: "fire", st: { burn: 1 } })); } });
      },
    },
  },
  "W07+M03": {
    n: "풀무 망치",
    d: "망치머리가 풀무가 된다 — 내려칠 때마다 양옆으로 불이 확 뿜어져 나온다. 특수: 짓뭉갠 자리에서 불벽이 솟아 앞으로 밀려가며 적을 태운다",
    strike(A, K, C) { const q = { x: hitX(K), y: K.p.body.y - 8 }; for (const d of [-1, 1]) M.flame(A, () => q, d > 0 ? -0.15 : PI + 0.15, { n: U.lastHit(C, K) ? 3 : 2, dur: 0.12, len: 44, m: N.tick }); },
    sp: {
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        let x = smX(K);
        const d = fd(K), seen = new Set();
        A.K.ent({ dur: 0.9, upd: (e, dt) => { x += d * 200 * dt; const g = A.gy(x, K.p.body.y - 8); for (let k = 0; k < 3; k++) A.puff("flame", x + rnd(-4, 4), g - rnd(0, 40), 1, "fire"); A.K.trect(x - 10, x + 10, g - 46, g + 4, seen).forEach((t) => (seen.add(t), A.hit(t, N.md, { el: "fire", st: { burn: 2 }, kb: 240, dir: d }))); }, onShift: (T) => (x -= T) });
      },
    },
  },
  "W07+M04": {
    n: "운석 받아치는 망치",
    d: "두 번째 내려치기에 하늘에서 떨어지는 작은 운석을 망치로 받아쳐, 앞으로 땅을 스치며 튀어 날아가게 한다. 특수: 뛰어오른 정점에서 운석을 망치머리로 받아 함께 떨어져 땅에 짓뭉갠다 — 큰 폭발과 불 구덩이",
    swing(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const x = hitX(K), y = K.p.body.y - 24, s = U.spr(A.sc, ART.meteor(A.sc, 0), x + fd(K) * 30, y - 100, { depth: 28, rot: PI / 2 + 0.3 * fd(K) });
      A.sc.tweens.add({ targets: s, x, y, duration: 130 });
      K.st._tee = s;
    },
    strike(A, K, C) { U.lastHit(C, K) && bat(A, K, { el: "fire", m: N.md, a: 0.15, speed: 460, grav: 600, life: 0.8, spin: 0, end: (px, py) => (A.boom(px, py, 30, N.md, { el: "fire", st: { burn: 1 } }), A.pool(px, 16, 1.5, { m: N.tick, st: { burn: 1 }, y: A.gy(px, py - 6) - 4 })) }); },
    sp: {
      tick(A, K, c) {
        if (c.ph === 1 && !c._m) { c._m = 1; const q = head(K), s = U.spr(A.sc, ART.meteor(A.sc, 1), q.x + 40, q.y - 120, { depth: 28, rot: 2 }); A.sc.tweens.add({ targets: s, x: q.x, y: q.y, duration: 120, onComplete: () => { s.destroy(); c.ph < 2 && U.held(A, K, "hd", { el: "fire", at: head, key: () => ART.meteor(A.sc, 1), bob: 0 }); } }); } // 정점에서 운석을 망치머리로 받음
        const H = K.st.hd; H && !H.gone && A.puff("flame", H.x, H.y, 2, "fire");
      },
      ph(A, K, c, ph) { if (slam(ph)) { drop(K); const x = smX(K), g = K.p.body.y; A.boom(x, g - 10, 64, N.big, { el: "fire", st: { burn: 2 }, cam: 1 }); A.crack(x, g, 90); A.pool(x, 40, 3, { m: N.dot, st: { burn: 1 }, y: g - 4 }); } },
      end: (A, K) => drop(K),
    },
  },
  "W07+B05": {
    n: "심장 박는 망치",
    d: "두 번째 내려치기 앞에 불꽃 심장이 떠오르고, 망치가 그것을 쳐서 날린다 — 날아가며 고동칠 때마다 불 파동이 인다. 특수: 망치머리의 심장을 땅에 박아 넣는다 — 앞으로 달리는 충격을 따라 고동이 차례로 터진다",
    swing(A, K, C) { U.lastHit(C, K) && tee(A, K, ART.heart(A.sc, 0)); },
    strike(A, K, C) { if (U.lastHit(C, K)) { let k = 0; bat(A, K, { el: "fire", m: N.lt, speed: 260, life: 1, pierce: 9, spin: 0, tick: (P) => { if (P.age > (k + 1) * 0.3) { k++; A.nova(P.x, P.y, 26, N.lt, { el: "fire", st: { burn: 1 }, snd: "thud", dur: 220 }); A.sc.tweens.add({ targets: P.s, scale: 1.3, duration: 60, yoyo: !0 }); } }, end: (px, py) => M.pop(A, "fire", px, py, 1, N.md) }); } },
    sp: {
      tick(A, K, c) { carry(A, K, c, ART.heart(A.sc, 1), "fire"); },
      ph(A, K, c, ph) { if (slam(ph)) { drop(K); const s = U.spr(A.sc, ART.heart(A.sc, 1), smX(K), K.p.body.y - 6, { depth: 9.7 }); A.later(1200, () => s.destroy()); segs(K).forEach((x, i) => A.later(120 + i * 120, () => { A.sc.tweens.add({ targets: s, scale: 1.3, duration: 60, yoyo: !0 }); const g = A.gy(x, K.p.body.y - 8); A.nova(x, g - 12, 24, N.lt, { el: "fire", st: { burn: 1 }, snd: i % 2 ? 0 : "thud", dur: 220 }); A.puff("flame", x, g - 4, 4, "fire"); })); } },
      end: (A, K) => drop(K),
    },
  },
  "W07+M05": {
    n: "빙창 말뚝 망치",
    d: "두 번째 내려치기가 얼음 창을 말뚝처럼 땅에 박는다 — 박힌 자리 앞으로 얼음 가시 셋이 차례로 솟는다. 특수: 망치머리의 얼음을 땅에 짓뭉개면, 깨진 얼음이 사방으로 얼음 창이 되어 튀어 나간다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const x = hitX(K), g = A.gy(x, K.p.body.y - 8), s = U.spr(A.sc, ART.iceLance(A.sc), x, g - 40, { depth: 24, rot: PI / 2 });
      A.sc.tweens.add({ targets: s, y: g - 4, duration: 70, onComplete: () => { A.puff("shard", x, g, 6, "ice"), A.snd("ice", 0.7); A.spikes(x + fd(K) * 18, fd(K), 3, { m: N.lt, gap: 18, step: 60, s: 0.9, ice: !0, el: "ice" }); A.later(800, () => s.destroy()); } });
    },
    sp: {
      tick(A, K, c) { carry(A, K, c, ART.iceLance(A.sc), "ice"); K.st.hd?.s?.setRotation?.(PI / 2); },
      ph(A, K, c, ph) { if (slam(ph)) { drop(K); const x = smX(K), g = K.p.body.y - 8; U.burst(A.sc, "ice", 2, x, g); for (let i = 0; i < 8; i++) M.iceLance(A, x, g, -PI + (i / 7) * PI, { m: N.md, speed: 460, life: 0.4, pierce: 2 }); } },
      end: (A, K) => drop(K),
    },
  },
  "W07+M06": {
    n: "서리 망치",
    d: "내려친 자리에서 서리 고리가 땅을 따라 번져 둘레 적이 굼떠진다. 특수: 짓뭉갠 자리부터 땅이 하얗게 얼며, 양쪽으로 얼음 가시 물결이 달린다",
    strike(A, K, C) { const x = hitX(K), g = K.p.body.y; A.nova(x, g - 6, U.lastHit(C, K) ? 44 : 26, N.tick, { el: "ice", snd: 0, dur: 280 }).forEach((t) => U.chill(t, 0.4, 1.6)); A.puff("shard", x, g - 2, 4, "ice"); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) for (const d of [-1, 1]) M.frostWave(A, smX(K), K.p.body.y, d, { n: 7, m: N.md, gap: 18 }); } },
  },
  "W07+M08": {
    n: "서리공 망치",
    d: "두 번째 내려치기 앞에 서리 구슬이 떠오르고, 망치가 그것을 쳐서 날린다 — 땅에 통통 튀며 닿는 곳을 얼린다. 특수: 망치머리의 서리 구슬을 땅에 짓뭉개면 작은 구슬 넷이 튀어 나가 둘레를 얼린다",
    swing(A, K, C) { U.lastHit(C, K) && tee(A, K, U.orbKey(A.sc, "ice", 1)); },
    strike(A, K, C) { U.lastHit(C, K) && bat(A, K, { el: "ice", m: N.lt, a: -0.3, speed: 320, grav: 900, life: 1.4, pierce: 9, tick: (P) => { const g = A.gy(P.x, P.y - 6); if (P.y > g - 8 && P.vy > 0) { P.vy = -Math.max(160, P.vy * 0.6); A.nova(P.x, g - 8, 24, N.tick, { el: "ice", snd: 0, dur: 200 }).forEach((t) => U.chill(t, 0.45, 1.6)); } } }); },
    sp: {
      tick(A, K, c) { carry(A, K, c, U.orbKey(A.sc, "ice", 2), "ice"); },
      ph(A, K, c, ph) { if (slam(ph)) { drop(K); const x = smX(K), g = K.p.body.y - 10; U.burst(A.sc, "ice", 2, x, g); A.nova(x, g, 40, N.md, { el: "ice" }).forEach((t) => U.chill(t, 0.5, 2)); for (let i = 0; i < 4; i++) M.frostOrb(A, x, g, -PI / 2 + (i - 1.5) * 0.7, { s: 0, speed: 220, life: 0.8, m: N.lt, R: 24, dm: N.tick }); } },
      end: (A, K) => drop(K),
    },
  },
  "W07+M09": {
    n: "번개 망치",
    d: "내려칠 때마다 망치머리에서 번개가 앞으로 두 줄기로 꺾여 튄다. 특수: 짓뭉갠 번개가 땅을 타고 양쪽으로 번개 화살이 되어 달린다",
    strike(A, K, C) { const q = U.tip(K, 0.8, -16); for (const a of [-0.25, 0.15]) M.zapLine(A, q.x, q.y, fwd(K, a), { len: U.lastHit(C, K) ? 110 : 70, m: N.tick * 1.5, w: 1 }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) for (const d of [-1, 1]) M.zapLine(A, smX(K), K.p.body.y - 5, d > 0 ? 0 : PI, { len: 170, m: N.md, w: 3, st: { stun: 0.3 } }); } },
  },
  "W07+M10": {
    n: "벼락 망치",
    d: "두 번째 내려치기에 치켜든 망치로 벼락이 떨어지고, 내려친 자리로 흘러 들어가 둘레 적을 지진다. 특수: 뛰어오른 정점에서 망치에 벼락을 받아 내려찍으면, 충격을 따라 앞으로 벼락이 차례로 떨어진다",
    swing(A, K, C) { if (U.lastHit(C, K)) { const q = U.tip(K, 0.2, -50); A.bolt(q.x, q.y - 150, q.x, q.y, "lightning", 3, 200), A.snd("lightning", 0.5); } },
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = hitX(K); A.puff("spark", x, K.p.body.y - 4, 8, "lightning"); A.K.tin(x, K.p.body.y - 14, 44).forEach((t) => (A.bolt(x, K.p.body.y - 4, tx(t), ty(t), "lightning", 2, 160), A.hit(t, N.md, { el: "lightning", st: { stun: 0.3 } }))); } },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1) { const q = head(K); A.bolt(q.x, q.y - 150, q.x, q.y, "lightning", 4, 220), A.puff("spark", q.x, q.y, 8, "lightning"), A.snd("lightning", 0.7); }
        if (slam(ph)) segs(K).filter((x, i) => i % 2 === 0).forEach((x, i) => M.thunder(A, x, { m: N.md, delay: 80 + i * 100, y: K.p.body.y }));
      },
    },
  },
  "W07+M11": {
    n: "번개 퍼지는 망치",
    d: "맞은 적에게서 번개가 꺾여 곁의 적에게 튄다. 특수: 짓뭉갠 자리에서 둘레 적들에게 번개가 퍼져 서로 이어지며 지진다",
    L(A, t, C) { once(C, "c") && A.chain(tx(t), ty(t), 1, { el: "lightning", m: N.lt, r: 90 }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) { const x = smX(K), g = K.p.body.y - 6, ts = A.K.near(x, g, 150, 6); ts.forEach((t, i) => A.later(i * 60, () => (A.bolt(i ? tx(ts[i - 1]) : x, i ? ty(ts[i - 1]) : g, tx(t), ty(t), "lightning", 3, 200), A.hit(t, N.md, { el: "lightning", st: { stun: 0.3 } })))); } } },
  },
  "W07+M12": {
    n: "뇌구 치는 망치",
    d: "두 번째 내려치기 앞에 번개 구슬이 떠오르고, 망치가 쳐서 날린다 — 날아가며 곁의 적에게 번개를 튀긴다. 특수: 망치머리의 번개 구슬을 땅에 박는다 — 박힌 구슬이 둘레를 지진다",
    swing(A, K, C) { U.lastHit(C, K) && tee(A, K, U.orbKey(A.sc, "lightning", 1)); },
    strike(A, K, C) { U.lastHit(C, K) && bat(A, K, { el: "lightning", m: N.lt, speed: 360, life: 0.9, pierce: 9, tick: (P) => { if (U.every(K, "bz", 140)) { const t = U.nearFoe(A, P.x, P.y, 70); t && (A.bolt(P.x, P.y, tx(t), ty(t), "lightning", 1, 120), A.hit(t, N.tick, { el: "lightning", kb: 10 })); } }, end: (px, py) => M.pop(A, "lightning", px, py, 1, N.lt) }); },
    sp: {
      tick(A, K, c) { carry(A, K, c, U.orbKey(A.sc, "lightning", 2), "lightning"); },
      ph(A, K, c, ph) { if (slam(ph)) { drop(K); M.sparkOrb(A, smX(K), K.p.body.y - 14, { s: 2, dur: 2.5, every: 0.25, m: N.lt, r: 100, n: 2 }); } },
      end: (A, K) => drop(K),
    },
  },
  "W07+M13": {
    n: "바람 망치",
    d: "내려친 망치가 일으킨 바람이 땅을 스치는 바람 칼날이 되어 앞으로 날아간다. 특수: 짓뭉갠 바람이 양쪽으로 큰 바람 칼날 둘이 되어 날아간다",
    strike(A, K, C) { const P = M.windBlade(A, hitX(K), K.p.body.y - 10, fwd(K, 0), { m: U.lastHit(C, K) ? N.lt : N.tick * 1.5, speed: 380, life: 0.4, scale: 0.9 }); P.r = 9; },
    sp: { ph(A, K, c, ph) { if (slam(ph)) for (const d of [-1, 1]) M.windBlade(A, smX(K), K.p.body.y - 14, d > 0 ? 0 : PI, { m: N.md, speed: 400, life: 0.6, scale: 1.5 }); } },
  },
  "W07+M14": {
    n: "회오리 망치",
    d: "두 번째 내려치기 자리에서 작은 회오리가 솟아 둘레 적을 빨아들인다. 특수: 충격이 달려간 끝에서 큰 회오리가 일어 적을 휘말며 되돌아온다",
    strike(A, K, C) { U.lastHit(C, K) && A.tornado(hitX(K), { vx: 0, dur: 0.8, scale: 0.6, m: N.tick, force: 800, lift: -60 }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) { const S = segs(K); A.later(400, () => A.tornado(S[S.length - 1], { dir: -fd(K), vx: 120, dur: 1.4, scale: 0.9, m: N.dot * 2, force: 1100, lift: -140 })); } } },
  },
  "W07+M15": {
    n: "공기포 망치",
    d: "내려칠 때 공기 충격이 터져 맞은 적이 크게 밀려 나간다. 특수: 내려찍는 순간 양쪽으로 큰 공기 충격이 퍼져 적과 날아오던 투사체를 날린다",
    L(A, t, C, K) { once(C, "g") && (A.hit(t, N.tick, { el: "wind", kb: U.lastHit(C, K) ? 520 : 300, up: 100 }), A.spiral(tx(t), ty(t), 14, "wind")); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) for (const d of [-1, 1]) A.gust({ x: smX(K), y: K.p.body.y - 12, dir: d, w: 170, m: N.md, kb: 700, up: 200 }); } },
  },
  "W07+M16": {
    n: "솟바람 망치",
    d: "두 번째 내려치기에 맞은 적 발밑에서 바람 기둥이 솟아 띄운다. 특수: 앞으로 달리는 충격이 지나는 자리마다 바람 기둥이 솟는다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "u") && A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.lt, up: 460, r: 26 }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) segs(K).filter((x, i) => i % 2 === 1).forEach((x, i) => A.later(100 + i * 110, () => A.updraft({ x, gy: K.p.body.y, self: 0, m: N.md, up: 520, r: 24 }))); } },
  },
  "W07+M17": {
    n: "바위 치는 망치",
    d: "두 번째 내려치기가 땅에서 바위를 퍼 올려 그대로 쳐서 포물선으로 날린다. 특수: 짓뭉갠 충격으로 둘레 땅에서 바위들이 튀어 올라 앞으로 쏟아진다",
    swing(A, K, C) { if (U.lastHit(C, K)) { tee(A, K, ART.boulder(A.sc), { h: 18 }); A.puff("rock", hitX(K), K.p.body.y, 6, "earth"); } },
    strike(A, K, C) { U.lastHit(C, K) && bat(A, K, { el: "earth", m: N.md, a: -0.45, speed: 420, grav: 800, life: 1.2, spin: 10, end: (px, py) => A.boom(px, py, 28, N.md, { el: "earth", snd: "thud" }) }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) for (let i = 0; i < 5; i++) A.later(i * 50, () => { const P = M.rockFly(A, smX(K) + rnd(-30, 30), K.p.body.y - 8, fwd(K, -0.9 + i * 0.12), { speed: rnd(320, 420), m: N.md, mEnd: N.lt, grav: 900 }); P.s.setScale(0.75); }); } },
  },
  "W07+M18": {
    n: "가시 망치",
    d: "내려친 자리 둘레로 돌가시가 둥글게 솟는다(두 번째 내려치기). 특수: 짓뭉갠 자리 양쪽으로 큰 돌가시가 두 줄로 솟는다",
    strike(A, K, C) { U.lastHit(C, K) && A.spikeRing(hitX(K), 24, 5, { m: N.lt, s: 0.9 }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) for (const d of [-1, 1]) A.spikes(smX(K) + d * 16, d, 5, { m: N.md, gap: 22, step: 50, s: 1.4 }); } },
  },
  "W07+M19": {
    n: "지진 망치",
    d: "두 번째 내려치기에 그 자리에서 양쪽으로 땅이 짧게 갈라진다. 특수: 내려찍는 순간 화면이 크게 흔들리며, 땅을 딛고 선 적이 모두 튀어 오른다",
    strike(A, K, C) { if (U.lastHit(C, K)) for (const d of [-1, 1]) M.fissure(A, hitX(K), K.p.body.y, d, { n: 3, m: N.lt, gap: 16, shake: 3 }); },
    sp: { ph(A, K, c, ph) { slam(ph) && A.quake({ m: N.md, shake: 12 }); } },
  },
  "W07+M20": {
    n: "돌주먹 망치",
    d: "두 번째 내려치기 자리에서 돌주먹이 앞으로 뻗어 나와 적을 친다. 특수: 충격이 달려간 끝에서 큰 돌손이 솟아올라 위에서 내리친다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const x = hitX(K), g = A.gy(x, K.p.body.y - 8), h = A.img("vt_hand", x, g + 10, { tint: 0x8a7a64, depth: 24, origin: [0.5, 1], life: 2 }).setAngle(fd(K) * 80);
      A.puff("rock", x, g, 6, "earth");
      A.sc.tweens.add({ targets: h, x: x + fd(K) * 34, y: g, duration: 100, yoyo: !0, hold: 120, onComplete: () => h.destroy() });
      A.K.trect(Math.min(x, x + fd(K) * 50), Math.max(x, x + fd(K) * 50), g - 34, g + 4).forEach((t) => A.hit(t, N.md, { el: "earth", kb: 380, up: 120, dir: fd(K) }));
    },
    sp: {
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const S = segs(K), x = S[S.length - 2] ?? S[0], g = A.gy(x, K.p.body.y - 8);
        A.later(300, () => { const h = A.img("vt_hand", x, g + 40, { tint: 0x8a7a64, depth: 24, origin: [0.5, 1], life: 3 }).setScale(1.6); A.sc.tweens.add({ targets: h, y: g - 30, duration: 160, ease: "Back.easeOut", onComplete: () => A.sc.tweens.add({ targets: h, angle: fd(K) * -100, duration: 140, ease: "Quad.easeIn", onComplete: () => { A.shake(6), A.snd("thud", 1.3), A.puff("rock", x - fd(K) * 30, g, 12, "earth"); A.K.trect(x - 50, x + 10, g - 50, g + 4).concat(A.K.trect(x - 10, x + 50, g - 50, g + 4)).forEach((t) => U.every(K, "hd" + (tx(t) | 0), 500) && A.hit(t, N.sp, { el: "earth", kb: 0, st: { stun: 0.8 } })); A.sc.tweens.add({ targets: h, alpha: 0, duration: 300, delay: 200, onComplete: () => h.destroy() }); } }) }); });
      },
    },
  },
  "W07+M21": {
    n: "독침 분수 망치",
    d: "내려친 땅에서 독침이 분수처럼 튀어 올라 둘레에 박힌다. 특수: 망치머리에 묻은 독을 땅에 짓뭉개면, 독이 사방으로 독침이 되어 튄다",
    strike(A, K, C) { const x = hitX(K), n = U.lastHit(C, K) ? 5 : 2; for (let i = 0; i < n; i++) M.thorn(A, x, K.p.body.y - 6, -PI / 2 + rnd(-0.7, 0.7), { m: N.tick, p: 1, speed: rnd(240, 340), grav: 900, life: 0.9 }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) { const x = smX(K); for (let i = 0; i < 16; i++) M.thorn(A, x, K.p.body.y - 8, -PI + (i / 15) * PI, { m: N.lt, p: 1, speed: 380, grav: 300, life: 0.7, pierce: 1 }); } } },
  },
  "W07+M22": {
    n: "독김 망치",
    d: "내려친 자리에서 독 김이 확 피어올라 잠시 머문다. 특수: 짓뭉갠 자리에서 독구름이 양쪽으로 밀려 퍼진다",
    strike(A, K, C) { U.every(K, "pc", 400) && A.cloud(hitX(K), K.p.body.y - 16, U.lastHit(C, K) ? 26 : 16, 1.4, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) A.later(i * 120, () => A.cloud(smX(K) + d * (30 + i * 44), K.p.body.y - 18, 26, 3, { m: N.dot * 0.7, el: "poison", st: { poison: 1 } })); } },
  },
  "W07+M23": {
    n: "썩은 망치",
    d: "맞은 적의 살이 썩어 파리가 꼬이고 방어가 깎인다. 특수: 짓뭉갠 자리 둘레 땅과 그 위의 적들이 썩어 든다",
    L: (A, t, C) => once(C, "r") && M.rot(A, t, { p: 0.2 }),
    sp: { ph(A, K, c, ph) { if (slam(ph)) { const x = smX(K), g = K.p.body.y; A.pool(x, 60, 3, { m: N.dot * 0.6, el: "poison", fx: "drop", st: { poison: 1 }, y: g - 4, each: (t) => M.rot(A, t, { p: 0.3 }) }); A.K.tin(x, g - 16, 70).forEach((t) => (M.rot(A, t, { p: 0.45 }), A.hit(t, N.md, { el: "poison" }))); } } },
  },
  "W07+M24": {
    n: "독 튀기는 망치",
    d: "내려친 자리에 독이 튀어 웅덩이가 고인다(두 번째 내려치기). 특수: 짓뭉갠 독이 양쪽으로 넓게 튀어 독 늪이 된다",
    strike(A, K, C) { U.lastHit(C, K) && (A.puff("bubble", hitX(K), K.p.body.y - 4, 6, "poison"), A.pool(hitX(K), 24, 2.5, { m: N.tick, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 })); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) { A.puff("bubble", smX(K), K.p.body.y - 6, 14, "poison"); A.pool(smX(K), 80, 4.5, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }); } } },
  },
  "W07+B04": {
    n: "주머니 치는 망치",
    d: "두 번째 내려치기 앞에 역병 주머니가 떠오르고, 망치가 쳐서 날린다 — 떨어진 자리에서 터져 독 늪과 독 김이 퍼진다. 특수: 망치머리의 주머니를 땅에 짓뭉개 독이 사방으로 튄다",
    swing(A, K, C) { U.lastHit(C, K) && tee(A, K, ART.sack(A.sc)); },
    strike(A, K, C) { U.lastHit(C, K) && bat(A, K, { el: "poison", m: N.tick, a: -0.4, speed: 360, grav: 800, life: 1.4, spin: 8, end: (px, py) => M.sackBurst(A, px, py, { m: N.md, r: 40, dur: 3 }) }); },
    sp: {
      tick(A, K, c) { carry(A, K, c, ART.sack(A.sc), "poison"); },
      ph(A, K, c, ph) { if (slam(ph)) { drop(K); M.sackBurst(A, smX(K), K.p.body.y - 8, { m: N.sp, r: 60, dur: 4 }); for (let i = 0; i < 8; i++) M.thorn(A, smX(K), K.p.body.y - 8, -PI + (i / 7) * PI, { m: 0, speed: 260, grav: 700, life: 0.6 }); } },
      end: (A, K) => drop(K),
    },
  },
  "W07+M25": {
    n: "빛창 솟는 망치",
    d: "두 번째 내려치기 자리에서 빛의 창이 위로 솟구친다. 특수: 짓뭉갠 빛이 사방으로 빛의 창이 되어 튀어 나간다",
    strike(A, K, C) { U.lastHit(C, K) && (M.lightLance(A, hitX(K), K.p.body.y + 4, -PI / 2, { m: N.md, speed: 520, life: 0.35 }), A.rays(hitX(K), K.p.body.y - 4, 26, "light", 8)); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) { const x = smX(K), g = K.p.body.y - 8; A.rays(x, g, 50, "light", 12); for (let i = 0; i < 7; i++) M.lightLance(A, x, g, -PI + (i / 6) * PI, { m: N.md, speed: 540, life: 0.35 }); } } },
  },
  "W07+M26": {
    n: "은총 망치",
    d: "맞은 적에게서 빛 알갱이가 빠져나와 내 몸으로 날아온다. 특수: 짓뭉갠 빛이 퍼져, 둘레 적들에게서 빛 알갱이를 끌어내 크게 회복한다",
    L(A, t, C) { once(C, "m") && M.motes(A, tx(t), ty(t), 1, N.heal); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) { A.rays(smX(K), K.p.body.y - 14, 60, "light", 12); A.K.tin(smX(K), K.p.body.y - 14, 90).forEach((t) => (A.hit(t, N.md, { el: "light", undead: 2 }), M.motes(A, tx(t), ty(t), 2, N.heal))); } } },
  },
  "W07+M27": {
    n: "섬광 망치",
    d: "두 번째 내려치기 자리에서 번쩍여 앞의 적이 멈칫한다. 특수: 뛰어오른 정점에서 망치머리가 해처럼 빛나고, 내려찍는 순간 큰 섬광이 터진다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = hitX(K); A.flash(x, K.p.body.y - 16, 30, "light", 200); A.K.tin(x, K.p.body.y - 16, 40).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0)); } },
    sp: {
      tick(A, K, c) { if (c.ph < 2) { carry(A, K, c, U.orbKey(A.sc, "light", 2), "light"); U.every(K, "rs", 100) && A.rays(head(K).x, head(K).y, 22, "light", 8); } },
      ph(A, K, c, ph) { if (slam(ph)) { drop(K); A.flashAll({ x: smX(K), y: K.p.body.y - 20, r: 140, stun: 1.4, m: N.md }); } },
      end: (A, K) => drop(K),
    },
  },
  "W07+M28": {
    n: "심판 망치",
    d: "두 번째 내려치기 자리로 심판의 빛기둥이 내리꽂힌다. 특수: 앞으로 달리는 충격이 지나는 자리마다 빛기둥이 내리꽂힌다",
    strike(A, K, C) { U.lastHit(C, K) && A.pillar(hitX(K), { m: N.md, delay: 150, w: 10, y: K.p.body.y }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) segs(K).filter((x, i) => i % 2 === 0).forEach((x, i) => A.pillar(x, { m: N.md, delay: 100 + i * 120, w: 11, y: K.p.body.y })); } },
  },
  "W07+M29": {
    n: "그림자공 망치",
    d: "두 번째 내려치기 앞에 그림자 구가 떠오르고, 망치가 쳐서 날린다 — 날아가다 가까운 적을 쫓아가 문다. 특수: 짓뭉갠 그림자가 구 넷으로 튀어 나가 적들을 쫓는다",
    swing(A, K, C) { U.lastHit(C, K) && tee(A, K, U.orbKey(A.sc, "dark", 1)); },
    strike(A, K, C) { U.lastHit(C, K) && bat(A, K, { el: "dark", m: N.md, speed: 380, life: 1.4, pierce: 0, spin: 0, home: 4, homeAfter: 0.25, end: (px, py) => M.pop(A, "dark", px, py, 1, N.lt) }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) for (let i = 0; i < 4; i++) M.shadowBall(A, smX(K), K.p.body.y - 12, -PI / 2 + (i - 1.5) * 0.7, { s: 1, speed: 220, life: 2, m: N.md, home: 3.5 }); } },
  },
  "W07+M30": {
    n: "흡혼 망치",
    d: "맞은 적의 넋이 빠져나와 내 몸으로 날아든다. 특수: 내려찍는 충격이 둘레 적들의 넋을 한꺼번에 뽑아낸다",
    L(A, t, C) { once(C, "s") && M.souls(A, t, 1, N.heal * 0.8); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) A.K.tin(smX(K), K.p.body.y - 16, 90).forEach((t) => (A.hit(t, N.md, { el: "dark" }), M.souls(A, t, 2, N.heal))); } },
  },
  "W07+M31": {
    n: "낙인 망치",
    d: "맞을 때마다 적의 머리 위에 저주 낙인이 새겨진다(5겹 · 겹마다 받는 피해 증가). 특수: 내려찍는 충격이 둘레 적들의 낙인을 한꺼번에 터뜨린다",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) A.K.tin(smX(K), K.p.body.y - 16, 110).forEach((t, i) => A.later(i * 50, () => M.brandPop(A, t, N.md) || M.brand(A, t, 2))); } },
  },
  "W07+M32": {
    n: "어둠손 망치",
    d: "그림자 손이 앞의 적을 붙잡아 두 번째 내려치기가 떨어질 자리로 끌어온다. 특수: 짓뭉갠 자리에 어둠의 점이 생겨 둘레 적을 빨아들이고, 다 모이면 터진다",
    swing(A, K, C) { if (!U.lastHit(C, K)) return; const t = U.nearFoe(A, K.p.cx + fd(K) * 70, K.p.cy, 70); t && !(t._wzSh > U.now()) && ((t._wzSh = U.now() + 900), M.shadowHand(A, t, { m: N.tick, hold: 0.3, pullTo: hitX(K) })); },
    sp: { ph(A, K, c, ph) { slam(ph) && A.vortex(smX(K) + fd(K) * 10, K.p.body.y - 20, { r: 130, dur: 1.2, m: N.tick, every: 0.35, force: 1000, boom: 50, bm: N.sp }); } },
  },
};
