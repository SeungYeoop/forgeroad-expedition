// 무기+마법 조합책: 쌍단검(W03) 줄 — 두 손 번갈아 빠른 찌르기 · 특수 「칼날 회오리」(앞을 꿰뚫고 지나가며 베고 → 솟구쳐 두 번 돎)
//   쌍단검 = 두 칼로 마법을 주고받고, 잘게 흩뿌리고, 지나간 길에 남긴다 (설계표 docs/plan/wm-design.md)
//   특수 단계: ph 0 돌진(c.x0 출발점, 0.2초) → 1 솟구쳐 돎 → 2 떨어짐. 돌진 중 벤 적 = c._cut
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const hand = (C) => ((C?.idx ?? 0) % 2 ? -16 : -26); // 두 손 번갈아: 아래 · 위
const jab = (K, C, k = 0.95) => ({ x: K.p.cx + fd(K) * U.reach(K) * k, y: K.p.body.y + hand(C) });
const fwd = (K, a = 0) => (fd(K) > 0 ? a : PI - a);
// 돌진 길: 출발점 → 솟구치기 시작한 자리
const path = (K, c) => { const x0 = c.x0 ?? K.p.cx, x1 = c.x1 ?? K.p.cx; return { x0, x1, lo: Math.min(x0, x1), hi: Math.max(x0, x1), d: Math.sign(x1 - x0) || fd(K) }; };
const along = (K, c, n) => { const P = path(K, c), out = []; for (let i = 0; i < n; i++) out.push(P.x0 + (P.x1 - P.x0) * ((i + 0.5) / n)); return out; };
const cut = (c) => (c._cut ?? []).filter((t) => t && !t.dead);
const rise = (ph) => ph === 1;
// 돌진 중 남기기 (지나간 자리마다)
const trailEvery = (K, c, ms, fn) => c.ph === 0 && U.every(K, "tr", ms) && fn(K.p.cx, K.p.body.y);
const base = {
  hit(A, K, t, c) { (c._cut ??= []).push(t); },
  ph(A, K, c, ph) { ph === 1 && (c.x1 = K.p.cx); },
};
// 특수 정의 묶기: 돌진 기록(base) + 마법별
const SP = (o) => ({
  ...o,
  hit(A, K, t, c) { base.hit(A, K, t, c); o.hit?.(A, K, t, c); },
  ph(A, K, c, ph, X) { base.ph(A, K, c, ph); o.ph?.(A, K, c, ph, X); },
});

export const W03 = {
  "W03+M01": {
    n: "불씨 튕기는 쌍단검",
    d: "찌를 때마다 칼끝이 작은 불씨 구슬을 튕겨 보낸다 — 두 손이 번갈아 위아래로. 특수: 꿰뚫고 지나간 길에 작은 화염구가 줄지어 떠 있다가, 솟구쳐 도는 순간 차례로 터진다",
    strike(A, K, C) { const q = jab(K, C, 0.7); M.ball(A, "fire", q.x, q.y, fwd(K, (C.idx % 2 ? 0.12 : -0.12) * 1), { s: 0, speed: 360, life: 0.5, m: N.lt, end: (px, py) => M.pop(A, "fire", px, py, 0, N.tick) }); },
    sp: SP({
      tick(A, K, c) { trailEvery(K, c, 45, (x, g) => (c._fb ??= []).push(U.spr(A.sc, U.orbKey(A.sc, "fire", 0), x, g - 20 + rnd(-6, 6), { depth: 27 }))); },
      ph(A, K, c, ph) { if (rise(ph)) (c._fb ?? []).forEach((s, i) => A.later(80 + i * 60, () => { const x = s.x, y = s.y; s.destroy(); M.pop(A, "fire", x, y, 1, N.md); })), (c._fb = []); },
      end(A, K, c) { (c._fb ?? []).forEach((s) => s.destroy()); },
    }),
  },
  "W03+M02": {
    n: "불꽃 띠 쌍단검",
    d: "찌를 때마다 몸 둘레에 불꽃이 하나씩 더해져 돈다(최대 여섯, 2초) — 가까이 붙은 적이 탄다. 특수: 솟구쳐 도는 몸이 큰 불꽃 고리가 되고, 땅으로 떨어지며 고리가 양쪽으로 퍼진다",
    strike(A, K) {
      const S = (K.st.fr ??= { n: 0, e: null });
      S.e && !S.e.done && S.e.t > 0 && (S.e.t = 0);
      S.n = Math.min(6, (U.now() - (S.at ?? 0) < 2200 ? S.n : 0) + 1), (S.at = U.now());
      S.e = M.flameRing(A, () => ({ x: K.p.cx, y: K.p.cy }), { n: S.n, R: 22, dur: 2, m: N.tick, spd: 9, scale: 0.7 });
    },
    sp: SP({
      ph(A, K, c, ph) {
        if (rise(ph)) c._r = M.flameRing(A, () => ({ x: K.p.cx, y: K.p.cy }), { n: 10, R: 30, dur: 0.6, m: N.lt, spd: 14, hr: 12 });
        if (ph === 2) for (const d of [-1, 1]) A.later(120, () => M.rollRing(A, K.p.cx, K.p.body.y, d, { m: N.tick * 2, dur: 1.6, speed: 190, R: 18 }));
      },
    }),
  },
  "W03+M03": {
    n: "부싯불 쌍단검",
    d: "두 칼이 엇갈리며 부싯돌처럼 부딪쳐, 짧은 불길이 위아래로 번갈아 튄다. 특수: 꿰뚫고 지나간 길이 불타오르고, 솟구쳐 도는 몸에서 불길이 소용돌이친다",
    strike(A, K, C) { const q = jab(K, C, 0.6); A.puff("spark", q.x, q.y, 4, "fire"); M.flame(A, () => q, fwd(K, C.idx % 2 ? 0.35 : -0.35), { n: 2, dur: 0.1, len: 46, m: N.tick }); },
    sp: SP({
      tick(A, K, c) { trailEvery(K, c, 40, (x, g) => A.puff("flame", x, g - 4, 3, "fire")); c.ph === 1 && U.every(K, "sw", 60) && M.flame(A, () => ({ x: K.p.cx, y: K.p.cy }), (A.sc.time.now / 60) % (PI * 2), { n: 1, dur: 0.05, len: 50, m: N.tick }); },
      ph(A, K, c, ph) { if (rise(ph)) { const P = path(K, c); A.pool((P.lo + P.hi) / 2, (P.hi - P.lo) / 2 + 10, 2.5, { m: N.dot, st: { burn: 1 }, y: K.p.body.y - 4 }); } },
    }),
  },
  "W03+M04": {
    n: "유성 흩뿌리는 쌍단검",
    d: "마지막 찌르기가 하늘을 찔러, 작은 운석 셋이 앞에 흩어져 떨어진다. 특수: 솟구친 정점에서, 꿰뚫고 지나온 길 위로 작은 운석이 줄지어 쏟아진다",
    strike(A, K, C) { if (U.lastHit(C, K)) for (let i = 0; i < 3; i++) M.meteor(A, K.p.cx + fd(K) * (40 + i * 26 + rnd(-6, 6)), { s: 0, m: N.lt, delay: 120 + i * 90, h: 160, dx: rnd(-30, 30), pool: 0, warn: 0 }); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) along(K, c, 5).forEach((x, i) => M.meteor(A, x, { s: 0, m: N.md, delay: 140 + i * 70, h: 200, dx: -path(K, c).d * 60, poolT: 1 })); } }),
  },
  "W03+B05": {
    n: "심장 주고받는 쌍단검",
    d: "두 칼 사이로 불꽃 심장을 주고받는다 — 칼이 받을 때마다 심장이 고동쳐 작은 불 파동을 낸다. 특수: 솟구친 정점에서 심장을 지나온 길 끝으로 내던져 땅에 박는다 — 세 번 고동치다 터진다",
    strike(A, K, C) {
      const H = U.held(A, K, "hrt", { el: "fire", key: () => ART.heart(A.sc, 0), at: (K) => jab(K, K.st._hc, 0.55), life: 2, bob: 0 });
      K.st._hc = C;
      A.sc.tweens.add({ targets: H.s, scale: 1.3, duration: 60, yoyo: !0 });
      A.nova(H.x, H.y, 22, N.tick * 2, { el: "fire", st: { burn: 1 }, snd: "thud", dur: 200 });
    },
    sp: SP({
      start(A, K) { K.st.hrt?.drop(); },
      ph(A, K, c, ph) { if (rise(ph)) { const P = path(K, c); A.later(120, () => M.heart(A, K, P.x1 + P.d * 30, A.gy(P.x1 + P.d * 30, K.p.body.y) - 12, { s: 1, n: 3, every: 0.4, m: N.md, R: 44 })); } },
    }),
  },
  "W03+M05": {
    n: "빙침 쌍단검",
    d: "찌를 때마다 칼끝에서 가는 얼음 바늘이 짧게 날아가 박힌다. 특수: 꿰뚫고 지나간 길 바닥에서 얼음 창이 위로 솟았다가, 솟구쳐 도는 순간 하늘로 쏘아 올려진다",
    strike(A, K, C) { const q = jab(K, C, 0.7), P = M.iceLance(A, q.x, q.y, fwd(K, 0), { m: N.tick * 1.5, speed: 560, life: 0.22, pierce: 1 }); P.s.setScale(0.6); },
    sp: SP({
      tick(A, K, c) { trailEvery(K, c, 50, (x, g) => { const s = U.spr(A.sc, ART.iceLance(A.sc), x, A.gy(x, g - 8) - 8, { depth: 27, rot: -PI / 2 }); (c._il ??= []).push(s); A.puff("shard", x, s.y + 6, 3, "ice"); A.K.trect(x - 8, x + 8, s.y - 30, s.y + 10).forEach((t) => A.hit(t, N.tick, { el: "ice", up: 200 })); }); },
      ph(A, K, c, ph) { if (rise(ph)) (c._il ?? []).forEach((s, i) => A.later(i * 40, () => { const x = s.x, y = s.y; s.destroy(); M.iceLance(A, x, y, -PI / 2 + rnd(-0.1, 0.1), { m: N.md, speed: 520, life: 0.5 }); })), (c._il = []); },
      end(A, K, c) { (c._il ?? []).forEach((s) => s.destroy()); },
    }),
  },
  "W03+M06": {
    n: "서리꽃 쌍단검",
    d: "찌른 자리마다 서리꽃이 피어, 찔린 적이 굼떠진다. 특수: 꿰뚫고 지나간 길에 서리가 깔리고(밟으면 굼떠짐), 솟구쳐 도는 몸에서 서리 고리가 퍼진다",
    strike(A, K, C) { const q = jab(K, C, 0.9); A.puff("shard", q.x, q.y, 3, "ice"), A.flash(q.x, q.y, 8, "ice", 140); A.K.tin(q.x, q.y, 16).forEach((t) => U.chill(t, 0.35, 1.4)); },
    sp: SP({
      tick(A, K, c) { trailEvery(K, c, 40, (x, g) => (A.spikeAt(x, A.gy(x, g - 8), 6, !0), A.puff("mist", x, g - 4, 1, "ice"))); },
      ph(A, K, c, ph) {
        if (!rise(ph)) return;
        const P = path(K, c);
        A.pool((P.lo + P.hi) / 2, (P.hi - P.lo) / 2 + 10, 3, { m: N.dot * 0.5, el: "ice", fx: "shard", slow: 1, y: K.p.body.y - 4 });
        A.later(130, () => A.nova(K.p.cx, K.p.cy, 56, N.md, { el: "ice" }).forEach((t) => U.chill(t, 0.5, 2)));
      },
    }),
  },
  "W03+M07": {
    n: "빙옥 쌍단검",
    d: "마지막 찌르기가 찔린 적 등 뒤에 얼음벽을 세워 물러나지 못하게 막는다. 특수: 출발한 자리와 도착한 자리에 얼음벽이 솟아 그 사이에 적을 가두고, 솟구쳐 도는 순간 두 벽이 안쪽으로 부서져 쏟아진다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "w") && !(K.st.props ?? []).some((P) => !P.dead && Math.abs(P.x - tx(t)) < 40) && M.iceWall(A, K, tx(t) + fd(K) * (t.body.w / 2 + 14), gy(t), { life: 3, rise: 0, cap: 4 }); },
    sp: SP({
      start(A, K, c) { c._w0 = M.iceWall(A, K, (c.x0 ?? K.p.cx) - fd(K) * 18, K.p.body.y, { life: 2, rise: 0, cap: 8 }); },
      ph(A, K, c, ph) {
        if (!rise(ph)) return;
        const P = path(K, c);
        c._w1 = M.iceWall(A, K, P.x1 + P.d * 30, K.p.body.y, { life: 2, rise: N.lt, cap: 8 });
        A.later(220, () => { c._w0 && !c._w0.dead && M.shatter(A, c._w0, P.d, { shard: N.md, shards: 7, spread: 0.08 }); c._w1 && !c._w1.dead && M.shatter(A, c._w1, -P.d, { shard: N.md, shards: 7, spread: 0.08 }); });
      },
    }),
  },
  "W03+M08": {
    n: "서리 공놀이 쌍단검",
    d: "두 칼 사이를 서리 구슬이 오가며 튄다 — 칼에 닿을 때마다 둘레를 얼리고, 마지막 찌르기가 구슬을 앞으로 쳐 보낸다. 특수: 꿰뚫고 지나간 길에 서리 구슬 셋을 떨궈 놓아, 떠서 둘레를 얼린다",
    strike(A, K, C) {
      const H = U.held(A, K, "fo", { el: "ice", key: () => U.orbKey(A.sc, "ice", 0), at: (K) => jab(K, K.st._fc, 0.5), life: 2 });
      K.st._fc = C;
      A.puff("shard", H.x, H.y, 3, "ice");
      A.K.tin(H.x, H.y, 26).forEach((t) => U.chill(t, 0.4, 1.4));
      U.lastHit(C, K) && H.launch({ ang: fwd(K, 0), speed: 300, life: 1, r: 7, m: N.md, el: "ice", pierce: 9, cd: 0.4, end: (px, py) => M.pop(A, "ice", px, py, 1, N.lt) });
    },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) along(K, c, 3).forEach((x, i) => A.later(i * 60, () => M.frostOrb(A, x, K.p.body.y - 18, 0, { s: 1, speed: 0, life: 2, m: N.tick, R: 34, dm: N.tick }))); } }),
  },
  "W03+M09": {
    n: "뇌침 쌍단검",
    d: "찌를 때마다 칼끝에서 짧은 번개 화살이 곧게 뻗는다. 특수: 꿰뚫고 지나간 자취가 번개 줄로 남아 지지직거리다가, 솟구쳐 도는 순간 그 줄이 한 번 더 크게 지진다",
    strike(A, K, C) { const q = jab(K, C, 0.6); M.zapLine(A, q.x, q.y, fwd(K, 0), { len: 70, m: N.tick * 1.5, w: 1 }); },
    sp: SP({
      tick(A, K, c) { c.ph === 0 && U.every(K, "zz", 40) && A.bolt((c.x0 ?? K.p.cx), K.p.body.y - 16, K.p.cx, K.p.body.y - 16 + rnd(-3, 3), "lightning", 1, 100); },
      ph(A, K, c, ph) { if (rise(ph)) { const P = path(K, c); A.later(100, () => M.zapLine(A, P.x0, K.p.body.y - 14, P.d > 0 ? 0 : PI, { len: Math.abs(P.x1 - P.x0) + 10, m: N.sp, w: 4, st: { stun: 0.3 } })); } },
    }),
  },
  "W03+M10": {
    n: "엇걸이 낙뢰 쌍단검",
    d: "마지막 찌르기에 두 칼을 엇걸어 치켜들면, 찔린 적에게 벼락이 떨어진다. 특수: 솟구쳐 도는 순간, 꿰뚫고 지나가며 벤 적마다 벼락이 하나씩 내리꽂힌다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "b") && M.thunder(A, tx(t), { m: N.md, delay: 120, y: gy(t), cloud: 0 }); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) { const ts = cut(c); (ts.length ? ts.map(tx) : along(K, c, 2)).forEach((x, i) => M.thunder(A, x, { m: N.md, delay: 80 + i * 70, y: K.p.body.y })); } } }),
  },
  "W03+M11": {
    n: "번개실 쌍단검",
    d: "찔린 적에게서 번개가 곁의 적 하나에게 실처럼 이어져 함께 지진다. 특수: 꿰뚫고 지나가며 벤 적들이 번개 실 한 줄로 이어져, 솟구쳐 도는 순간 차례로 지져진다",
    L(A, t, C) { once(C, "c") && A.chain(tx(t), ty(t), 1, { el: "lightning", m: N.tick * 2, r: 80 }); },
    sp: SP({
      ph(A, K, c, ph) {
        if (!rise(ph)) return;
        const ts = cut(c).sort((a, b) => tx(a) - tx(b));
        let px = K.p.cx, py = K.p.cy;
        ts.forEach((t, i) => A.later(i * 70, () => { A.bolt(px, py, tx(t), ty(t), "lightning", 2, 200), A.hit(t, N.md, { el: "lightning", st: { stun: 0.3 } }), U.burst(A.sc, "lightning", 0, tx(t), ty(t)); (px = tx(t)), (py = ty(t)); }));
      },
    }),
  },
  "W03+M12": {
    n: "뇌구 거느린 쌍단검",
    d: "찌를 때마다 작은 번개 구슬이 생겨 몸 둘레에 붙어 돈다(최대 셋 · 3초) — 가까운 적에게 번개를 튀긴다. 특수: 꿰뚫고 지나간 길에 번개 구슬을 떨궈 놓아, 떠서 둘레를 지진다",
    strike(A, K) {
      const S = U.stash(A, K, "so", { el: "lightning", max: 3, life: 3, key: () => U.orbKey(A.sc, "lightning", 0), pos: (K, i, n) => { const a = A.sc.time.now / 260 + (i / n) * PI * 2; return { x: K.p.cx + Math.cos(a) * 22, y: K.p.cy + Math.sin(a) * 14 }; } });
      S.add(1);
      if (U.every(K, "sz", 300)) S.list.forEach((s) => { const t = U.nearFoe(A, s.x, s.y, 60); t && (A.bolt(s.x, s.y, tx(t), ty(t), "lightning", 1, 120), A.hit(t, N.tick, { el: "lightning", kb: 10 })); });
    },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) along(K, c, 3).forEach((x) => M.sparkOrb(A, x, K.p.body.y - 18, { s: 0, dur: 2, every: 0.3, m: N.tick * 1.5, r: 60 })); } }),
  },
  "W03+M13": {
    n: "풍침 쌍단검",
    d: "찌를 때마다 작은 바람 칼날이 칼끝에서 빠르게 날아간다. 특수: 솟구쳐 도는 몸에서 바람 칼날이 사방으로 흩어져 날아간다",
    strike(A, K, C) { const q = jab(K, C, 0.6), P = M.windBlade(A, q.x, q.y, fwd(K, 0), { m: N.tick * 1.5, speed: 520, life: 0.3, scale: 0.6 }); P.r = 7; },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) for (let k = 0; k < 2; k++) A.later(k * 130, () => { for (let i = 0; i < 6; i++) M.windBlade(A, K.p.cx, K.p.cy, (i / 6) * PI * 2 + k * 0.5, { m: N.lt, speed: 380, life: 0.45, scale: 0.8 }); }); } }),
  },
  "W03+M14": {
    n: "회오리 쌍단검",
    d: "빠른 찌르기가 찔린 자리의 바람을 감아, 작은 회오리가 생겨 둘레 적을 그 점으로 끌어당긴다. 특수: 솟구쳐 도는 몸이 회오리가 되어, 벤 적들을 휘감아 함께 끌어올린다",
    strike(A, K, C) { U.lastHit(C, K) && A.tornado(jab(K, C).x, { vx: 0, dur: 0.9, scale: 0.55, m: N.tick, force: 800, lift: -40 }); },
    sp: SP({
      ph(A, K, c, ph) {
        if (!rise(ph)) return;
        A.tornado(K.p.cx, { follow: 1, dur: 0.7, scale: 0.9, m: N.lt, force: 1200, lift: -320, every: 0.15 });
        cut(c).forEach((t) => t.kind !== "boss" && (t.body.vy = -360));
      },
    }),
  },
  "W03+M15": {
    n: "바람몰이 쌍단검",
    d: "찌를 때마다 칼끝에서 바람이 밀어 적이 조금씩 밀려난다. 특수: 꿰뚫고 지나간 길로 돌풍이 뒤따라 몰아쳐, 길 위의 적을 앞으로 멀리 날려 버린다",
    strike(A, K, C) { const q = jab(K, C, 0.9); A.puff("leaf", q.x, q.y, 2, "wind"); A.K.tin(q.x, q.y, 18).forEach((t) => A.hit(t, N.tick * 0.5, { el: "wind", kb: 220 })); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) { const P = path(K, c); A.later(60, () => A.gust({ x: P.x0 - P.d * 20, y: K.p.body.y - 14, dir: P.d, w: Math.abs(P.x1 - P.x0) + 80, m: N.md, kb: 700, up: 160 })); } } }),
  },
  "W03+M16": {
    n: "솟바람 쌍단검",
    d: "마지막 찌르기가 찔러 올리며 바람 기둥을 세워 적을 높이 띄운다. 특수: 발밑 기류를 타고 훨씬 높이 솟구치며, 벤 적들을 바람으로 함께 끌어올린다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "u") && A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.lt, up: 460, r: 26 }); },
    sp: SP({
      ph(A, K, c, ph) {
        if (!rise(ph)) return;
        A.updraft({ x: K.p.cx, gy: K.p.body.y + 10, self: 1, vy: -520, m: 0, r: 30 });
        cut(c).forEach((t) => (A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.md, up: 520, r: 18 })));
      },
    }),
  },
  "W03+M17": {
    n: "돌팔매 쌍단검",
    d: "찌를 때마다 칼끝이 바닥 돌을 쪼아 돌조각이 앞으로 튄다. 특수: 꿰뚫고 지나간 길에서 돌이 튀어 올랐다가, 솟구쳐 도는 순간 아래로 쏟아진다",
    strike(A, K, C) { const x = jab(K, C, 0.8).x, g = K.p.body.y; A.puff("rock", x, g, 3, "earth"); const P = M.rockFly(A, x, g - 8, fwd(K, -0.25), { speed: 320, m: N.tick * 2, mEnd: 0, grav: 900, r: 8 }); P.s.setScale(0.45); P.r = 4; },
    sp: SP({
      tick(A, K, c) { trailEvery(K, c, 45, (x, g) => { A.puff("rock", x, g, 3, "earth"); const s = U.spr(A.sc, ART.boulder(A.sc), x, g - 4, { depth: 27, scale: 0.5 }); A.sc.tweens.add({ targets: s, y: g - 60 - rnd(0, 20), duration: 260, ease: "Quad.easeOut" }); (c._rk ??= []).push(s); }); },
      ph(A, K, c, ph) { if (rise(ph)) (c._rk ?? []).forEach((s, i) => A.later(60 + i * 40, () => { const x = s.x, y = s.y; s.destroy(); const P = M.rockFly(A, x, y, PI / 2 + rnd(-0.2, 0.2), { speed: 200, m: N.lt, mEnd: N.tick, grav: 900, r: 14 }); P.s.setScale(0.5); })), (c._rk = []); },
      end(A, K, c) { (c._rk ?? []).forEach((s) => s.destroy()); },
    }),
  },
  "W03+M18": {
    n: "가시 뒤쫓는 쌍단검",
    d: "마지막 찌르기에 찔린 적 발밑에서 돌가시가 솟아 띄운다. 특수: 꿰뚫고 지나간 길을 따라 돌가시가 뒤쫓아 줄지어 솟는다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "s") && A.spikes(tx(t), fd(K), 1, { m: N.lt, s: 1, step: 0 }); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) { const P = path(K, c); A.spikes(P.x0, P.d, Math.max(3, Math.round(Math.abs(P.x1 - P.x0) / 20) + 1), { m: N.md, gap: 20, step: 40, s: 1.1 }); } } }),
  },
  "W03+M19": {
    n: "땅울림 쌍단검",
    d: "마지막 찌르기가 두 칼을 땅에 꽂아, 작은 진동이 앞으로 번지며 적이 튀어 오른다. 특수: 회오리를 마치고 땅에 내려서는 순간 양쪽으로 땅이 갈라진다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = jab(K, C).x; A.crack(x, K.p.body.y, 40, "earth", fd(K)); A.shake(2); M.fissure(A, x, K.p.body.y, fd(K), { n: 3, m: N.lt, gap: 16, shake: 2 }); } },
    sp: SP({
      tick(A, K, c) { if (c.ph === 2 && !c._q && (K.p.body.onGround || c.t - (c.t2 ?? c.t) > 0.28)) { c._q = 1; for (const d of [-1, 1]) M.fissure(A, K.p.cx, K.p.body.y, d, { n: 5, m: N.md, gap: 20, shake: 5 }); } },
      end(A, K, c) { if (!c._q) for (const d of [-1, 1]) M.fissure(A, K.p.cx, K.p.body.y, d, { n: 5, m: N.md, gap: 20, shake: 5 }); },
    }),
  },
  "W03+M20": {
    n: "돌손 쌍단검",
    d: "마지막 찌르기에 땅에서 돌손이 솟아 찔린 적을 움켜쥔다. 특수: 꿰뚫고 지나간 길에서 돌손들이 솟아 벤 적들을 붙잡는다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "h") && A.hand(tx(t), { t, m: N.lt, grab: 1 }); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) cut(c).slice(0, 5).forEach((t, i) => A.later(i * 60, () => A.hand(tx(t), { t, m: N.md, grab: 1.4 }))); } }),
  },
  "W03+M21": {
    n: "독침 쌍단검",
    d: "찌를 때마다 칼끝에서 독침이 하나씩 튀어 박힌다. 특수: 솟구쳐 도는 몸에서 독침이 사방으로 흩뿌려진다",
    strike(A, K, C) { const q = jab(K, C, 0.6); M.thorn(A, q.x, q.y, fwd(K, rnd(-0.15, 0.15)), { m: N.tick, p: 1, life: 0.3 }); },
    sp: SP({ tick(A, K, c) { c.ph === 1 && U.every(K, "th", 35) && M.thorn(A, K.p.cx, K.p.cy, (A.sc.time.now / 40) % (PI * 2), { m: N.lt, p: 1, speed: 380, life: 0.45 }); } }),
  },
  "W03+M22": {
    n: "독김 쌍단검",
    d: "찌른 자리마다 독 김이 새어 나와 작게 맴돈다. 특수: 꿰뚫고 지나간 길에 독구름이 길게 남는다",
    strike(A, K, C) { const q = jab(K, C, 0.9); A.puff("smoke", q.x, q.y, 3, "poison"); U.every(K, "pc", 450) && A.cloud(q.x, q.y, 14, 1.2, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) along(K, c, 3).forEach((x) => A.cloud(x, K.p.body.y - 18, 22, 3, { m: N.dot * 0.7, el: "poison", st: { poison: 1 } })); } }),
  },
  "W03+M23": {
    n: "썩은 칼 쌍단검",
    d: "찔린 상처가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 꿰뚫고 지나가며 벤 적들의 몸에서 파리 떼가 터져 나와, 곁의 적에게도 썩음이 번진다",
    L: (A, t, C) => once(C, "r") && M.rot(A, t, { p: 0.12 }),
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) cut(c).forEach((t) => { M.rot(A, t, { p: 0.4 }); A.puff("drop", tx(t), ty(t), 6, "poison"); A.K.tin(tx(t), ty(t), 50).forEach((u) => u !== t && M.rot(A, u, { p: 0.25 })); }); } }),
  },
  "W03+M24": {
    n: "독방울 쌍단검",
    d: "찌를 때마다 칼에서 독이 떨어져 발 앞에 작은 웅덩이가 고인다. 특수: 꿰뚫고 지나간 길이 독 늪이 된다",
    strike(A, K, C) { if (U.lastHit(C, K)) A.pool(jab(K, C).x, 18, 2, { m: N.tick, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }); else A.puff("drop", jab(K, C).x, K.p.body.y - 20, 2, "poison"); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) { const P = path(K, c); A.pool((P.lo + P.hi) / 2, (P.hi - P.lo) / 2 + 12, 4, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }); } } }),
  },
  "W03+B04": {
    n: "주머니 찢는 쌍단검",
    d: "마지막 찌르기 직전에 다른 손이 역병 주머니를 앞으로 던지고, 칼이 그것을 찔러 터뜨린다 — 독이 찔린 적에게 쏟아진다. 특수: 솟구친 정점에서 주머니를 위로 던지고 두 칼로 베어 갈라, 아래로 독비가 쏟아진다",
    swing(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = jab(K, C, 1.1), s = U.spr(A.sc, ART.sack(A.sc), K.p.cx, K.p.body.y - 30, { depth: 28 });
      A.sc.tweens.add({ targets: s, x: q.x, y: q.y, duration: 110, onComplete: () => { const x = s.x, y = s.y; s.destroy(); M.sackBurst(A, x, y, { m: N.md, r: 30, dur: 2 }); } });
    },
    sp: SP({
      ph(A, K, c, ph) {
        if (!rise(ph)) return;
        const s = U.spr(A.sc, ART.sack(A.sc), K.p.cx, K.p.cy, { depth: 28 });
        A.sc.tweens.add({ targets: s, y: K.p.cy - 50, duration: 220, ease: "Quad.easeOut", onComplete: () => {
          const x = s.x, y = s.y;
          s.destroy();
          A.slash(x, y, 14, -1.2, 1.2, "poison", 4, 180), A.slash(x, y, 14, PI - 1.2, PI + 1.2, "poison", 4, 180), U.burst(A.sc, "poison", 1, x, y), A.snd("explosion", 0.5);
          for (let i = 0; i < 12; i++) M.thorn(A, x + rnd(-30, 30), y, PI / 2 + rnd(-0.3, 0.3), { m: N.tick, p: 1, speed: rnd(160, 260), grav: 500, life: 0.9 });
          A.later(500, () => A.pool(x, 44, 3, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: A.gy(x, y) - 4 }));
        } });
      },
    }),
  },
  "W03+M25": {
    n: "빛바늘 쌍단검",
    d: "찌를 때마다 칼끝 너머로 가는 빛 바늘이 한 번 더 뻗는다. 특수: 꿰뚫고 지나간 자취가 빛줄로 남고, 솟구쳐 도는 순간 빛 창이 그 줄 위로 비스듬히 쏟아진다",
    strike(A, K, C) { const q = jab(K, C, 0.9); A.later(60, () => (A.bolt(q.x, q.y, q.x + fd(K) * 40, q.y, "light", 1, 140), A.K.trect(Math.min(q.x, q.x + fd(K) * 40), Math.max(q.x, q.x + fd(K) * 40), q.y - 8, q.y + 8).forEach((t) => A.hit(t, N.tick, { el: "light", undead: 2 })))); },
    sp: SP({
      tick(A, K, c) { c.ph === 0 && U.every(K, "lt", 40) && A.bolt(c.x0 ?? K.p.cx, K.p.body.y - 14, K.p.cx, K.p.body.y - 14, "light", 2, 400); },
      ph(A, K, c, ph) { if (rise(ph)) along(K, c, 4).forEach((x, i) => A.later(60 + i * 50, () => M.lightLance(A, x - fd(K) * 50, K.p.body.y - 110, Math.atan2(100, fd(K) * 50), { m: N.md, speed: 700, life: 0.3 }))); },
    }),
  },
  "W03+M26": {
    n: "은총 쌍단검",
    d: "찔린 적에게서 빛 알갱이가 빠져나와 내 몸으로 날아온다. 특수: 꿰뚫고 지나가며 벤 적 모두에게서 빛 알갱이가 몰려와 크게 회복된다",
    L(A, t, C) { once(C, "m") && Math.random() < 0.6 && M.motes(A, tx(t), ty(t), 1, N.heal * 0.7); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) cut(c).forEach((t) => (A.flash(tx(t), ty(t), 14, "light", 200), M.motes(A, tx(t), ty(t), 3, N.heal))); } }),
  },
  "W03+M27": {
    n: "섬광 쌍단검",
    d: "마지막 찌르기에 두 칼이 엇갈리며 번쩍여, 앞의 적이 눈이 부셔 멈칫한다. 특수: 솟구쳐 도는 몸이 빛 덩이가 되어 큰 섬광을 터뜨린다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = jab(K, C, 0.7); A.flash(q.x, q.y, 30, "light", 200), A.rays(q.x, q.y, 30, "light", 8); A.K.tin(q.x, q.y, 40).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0)); } },
    sp: SP({ tick(A, K, c) { c.ph === 1 && U.every(K, "rl", 60) && A.rays(K.p.cx, K.p.cy, 20, "light", 8); }, ph(A, K, c, ph) { ph === 2 && A.flashAll({ x: K.p.cx, y: K.p.cy, r: 120, stun: 1.2, m: N.md }); } }),
  },
  "W03+M28": {
    n: "심판 쌍단검",
    d: "마지막 찌르기에 찔린 적 위로 심판의 빛기둥이 내리꽂힌다. 특수: 꿰뚫고 지나가며 벤 적마다 빛기둥이 하나씩 내리꽂힌다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "p") && A.pillar(tx(t), { m: N.md, delay: 160, w: 9, y: gy(t) }); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) { const ts = cut(c); (ts.length ? ts.map(tx) : along(K, c, 2)).forEach((x, i) => A.pillar(x, { m: N.md, delay: 100 + i * 90, w: 10, y: K.p.body.y })); } } }),
  },
  "W03+M29": {
    n: "그림자 쌍단검",
    d: "마지막 찌르기에 칼 그림자가 땅에서 떨어져 나와 그림자 구가 되어 적을 쫓는다. 특수: 꿰뚫고 지나간 길에 그림자 구들이 남아 떠올라 적을 쫓는다",
    strike(A, K, C) { U.lastHit(C, K) && M.shadowBall(A, jab(K, C).x, K.p.body.y - 4, -PI / 2 + fd(K) * 0.4, { s: 0, speed: 200, m: N.md, home: 4 }); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) along(K, c, 3).forEach((x, i) => A.later(i * 80, () => M.shadowBall(A, x, K.p.body.y - 6, -PI / 2, { s: 1, speed: 180, life: 2, m: N.md, home: 3.5 }))); } }),
  },
  "W03+M30": {
    n: "흡혼 쌍단검",
    d: "찔린 적의 넋이 조금씩 빠져나와 내 몸으로 날아든다. 특수: 꿰뚫고 지나가며 벤 적 모두의 넋이 한꺼번에 몰려온다",
    L(A, t, C) { once(C, "s") && Math.random() < 0.5 && M.souls(A, t, 1, N.heal * 0.6); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) cut(c).forEach((t) => (A.hit(t, N.lt, { el: "dark" }), M.souls(A, t, 2, N.heal))); } }),
  },
  "W03+M31": {
    n: "낙인 쌍단검",
    d: "찌를 때마다 찔린 적 머리 위에 저주 낙인이 새겨진다(5겹 · 겹마다 받는 피해 증가). 특수: 솟구쳐 도는 칼날이 둘레 적들의 낙인을 한꺼번에 터뜨린다",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) A.K.tin(K.p.cx, K.p.cy, 90).forEach((t, i) => A.later(i * 50, () => M.brandPop(A, t, N.md) || M.brand(A, t, 1))); } }),
  },
  "W03+M32": {
    n: "어둠손 쌍단검",
    d: "그림자 손이 찔린 적을 붙잡아, 다음 찌르기가 닿는 자리로 끌어다 세운다. 특수: 꿰뚫고 지나간 길 끝에 어둠의 점이 생겨 둘레 적을 빨아들이고, 다 모이면 터진다",
    L(A, t, C, K) { once(C, "h") && !(t._wzSh > U.now()) && ((t._wzSh = U.now() + 1200), M.shadowHand(A, t, { m: N.tick, hold: 0.3, pullTo: K.p.cx + fd(K) * 22 })); },
    sp: SP({ ph(A, K, c, ph) { if (rise(ph)) { const P = path(K, c); A.vortex(P.x1 + P.d * 20, K.p.body.y - 20, { r: 120, dur: 1.1, m: N.tick, every: 0.35, force: 1000, boom: 46, bm: N.sp }); } } }),
  },
};
