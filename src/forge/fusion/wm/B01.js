// 무기+마법 조합책: 녹은 검(B01) 줄 — 2연 내려치기 · 특수 「녹은 충전 강타」(누르는 동안 시뻘겋게 달구고, 떼면 내려쳐 땅을 가르며 잔불 줄기를 남김)
//   녹은 검 = 달군 칼날이 그 마법을 녹이고 달군다 — 얼음은 김이 되어 터지고 · 바위는 용암이 되고 · 번개는 녹은 쇳물 불똥이 되고 · 바람은 불바람이 된다
//   특수 단계: ph 0 모으기(c.ch 초, 최대 1.2) → 1 → 2 내려침(앞으로 금: x0 + dir·(14 + i·22), i < 2 + 5u) — 대검(W02)과 같은 몸동작
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const fwd = (K, a = 0) => (fd(K) > 0 ? a : PI - a);
const u = (c) => Math.min(1, (c.ch ?? 0) / 1.2);
const lv = (c) => Math.min(3, Math.floor(u(c) * 3.2));
const over = (K) => ({ x: K.p.cx - fd(K) * 8, y: K.p.body.y - 60 }); // 치켜든 날 위
const slamX = (K, k = 0.85) => K.p.cx + fd(K) * U.reach(K) * k;
const cracks = (K, c) => { const n = 2 + Math.round(5 * u(c)), x0 = K.p.cx + fd(K) * 26, out = []; for (let i = 0; i < n; i++) out.push(x0 + fd(K) * (14 + i * 22)); return out; };
const slam = (ph) => ph === 2;
const ground = (A, x, y) => A.gy(x, y - 10);
// 녹는 모습: 그 자리에서 김 · 쇳물 방울이 피어오름
const melt = (A, x, y, n = 4) => { A.puff("smoke", x, y, n, "fire"); for (let i = 0; i < n; i++) A.puff("flame", x + rnd(-6, 6), y + rnd(-4, 4), 1, "fire"); };
// 날 위에 든 것을 모으는 동안 달굼 (그림 단계 = 모은 정도, 붉게 물듦)
function heat(A, K, c, key, el) {
  const H = U.held(A, K, "ch", { el, at: over, key: key ? () => key : void 0, bob: 0 });
  H.set(lv(c));
  H.s.setTint(Phaser_lerp(0xffffff, 0xff7030, u(c)));
  Math.random() < 0.4 && melt(A, H.x, H.y, 1);
  return H;
}
function Phaser_lerp(a, b, t) { const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255; return ((ar + (br - ar) * t) << 16) | ((ag + (bg - ag) * t) << 8) | (ab + (bb - ab) * t); }
const drop = (K) => K.st.ch?.drop();

export const B01 = {
  "B01+M01": {
    n: "용광로 검",
    d: "두 번째 내려치기가 화염구를 땅에 짓눌러 녹은 쇳물처럼 퍼뜨리고, 쇳물이 양옆으로 흘러 탄다. 특수: 치켜든 시뻘건 날 위에서 화염구가 모은 만큼 부풀어 녹아내리고, 내려치면 갈라진 금마다 쇳물이 솟구친다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K), g = ground(A, x, K.p.body.y); M.pop(A, "fire", x, g - 10, 1, N.md); for (const d of [-1, 1]) for (let i = 1; i <= 2; i++) A.later(i * 60, () => A.pool(x + d * i * 16, 12, 2, { m: N.tick, el: "fire", st: { burn: 1 }, y: g - 4 })); },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const H = heat(A, K, c, null, "fire"); Math.random() < 0.3 && A.puff("drop", H.x, H.y + 8, 1, "fire"); } },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const s = K.st.ch?.lvl ?? lv(c); drop(K);
        M.pop(A, "fire", slamX(K, 0.5), K.p.body.y - 10, s, N.md);
        cracks(K, c).forEach((x, i) => A.later(40 + i * 45, () => { const g = ground(A, x, K.p.body.y); U.fly(A, { key: U.orbKey(A.sc, "fire", 0), x, y: g - 4, vx: rnd(-40, 40), vy: -260 - s * 40, grav: 700, life: 0.8, r: 6, m: N.lt, el: "fire", trail: "fire", end: (px, py) => A.pool(px, 12, 2, { m: N.tick, el: "fire", st: { burn: 1 }, y: ground(A, px, py) - 4 }) }); A.area(x, g - 12, 16, N.lt, { el: "fire", st: { burn: 1 } }); }));
      },
      end: (A, K) => drop(K),
    },
  },
  "B01+M02": {
    n: "녹은 고리 검",
    d: "두 번째 내려치기에 달군 날이 불꽃 고리를 땅에 지져 박아, 고리가 벌겋게 달아오른 채 땅에서 돈다. 특수: 모으는 동안 날 둘레를 도는 불꽃 고리가 점점 빨라지며 달아오르고, 내려치면 갈라진 금을 따라 고리들이 굴러 나간다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = slamX(K), g = ground(A, x, K.p.body.y); M.flameRing(A, () => ({ x, y: g - 14 }), { n: 8, R: 16, dur: 1.6, m: N.tick, spd: 10 }); melt(A, x, g, 4); } },
    sp: {
      start(A, K, c) { c._o = over(K); c._r = M.flameRing(A, () => c._o, { n: 8, R: 18, dur: 3, m: N.tick, spd: 6 }); },
      tick(A, K, c) { if (c.ph === 0) { c._o = over(K); Math.random() < u(c) && melt(A, c._o.x + rnd(-14, 14), c._o.y + rnd(-14, 14), 1); } },
      ph(A, K, c, ph) { if (!slam(ph)) return; c._r && (c._r.t = 0); const xs = cracks(K, c); xs.filter((x, i) => i % 2 === 0).forEach((x, i) => A.later(i * 60, () => M.rollRing(A, x, ground(A, x, K.p.body.y), fd(K), { n: 7, R: 15, dur: 1.2, m: N.lt, speed: 200 }))); },
      end(A, K, c) { c._r && (c._r.t = 0); },
    },
  },
  "B01+M03": {
    n: "풀무질 검",
    d: "내려칠 때마다 달군 날 끝에서 불길이 앞으로 확 뿜어진다(두 번째는 길게). 특수: 모으는 동안 날이 풀무질하듯 불길을 위로 뿜으며 달아오르고, 내려치면 갈라진 금을 따라 불길이 땅에서 치솟는다",
    strike(A, K, C) { const big = U.lastHit(C, K); M.flame(A, () => ({ x: slamX(K, 0.8), y: K.p.body.y - 10 }), fwd(K, 0.1), { n: big ? 6 : 3, dur: big ? 0.25 : 0.12, len: big ? 80 : 46, m: N.tick }); },
    sp: {
      tick(A, K, c) { if (c.ph === 0 && U.every(K, "bf", 90)) M.flame(A, () => over(K), -PI / 2 + rnd(-0.2, 0.2), { n: 1, dur: 0.05, len: 20 + u(c) * 30, m: 0 }); },
      ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => A.later(30 + i * 40, () => M.flame(A, () => ({ x, y: ground(A, x, K.p.body.y) }), -PI / 2, { n: 4, dur: 0.25, len: 50 + u(c) * 30, m: N.lt }))); },
    },
  },
  "B01+M04": {
    n: "운석 녹이는 검",
    d: "두 번째 내려치기 앞에 작은 운석이 떨어지고, 달군 날이 그것을 내려쳐 녹은 바위 조각이 앞으로 튄다. 특수: 모은 만큼 커진 운석이 하늘에서 떨어져 치켜든 날에 걸리고, 내려치면 운석이 녹아 갈라진 금마다 용암이 차오른다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K, 1.1); M.meteor(A, x, { s: 0, m: N.lt, delay: 0, h: 150, speed: 900, pool: 0, then: (xx, g) => { for (let i = 0; i < 3; i++) U.fly(A, { key: U.orbKey(A.sc, "fire", 0), x: xx, y: g - 8, ang: fwd(K, -0.6 + i * 0.25), speed: 300, grav: 700, life: 0.8, r: 5, m: N.tick * 2, el: "fire", trail: "fire" }); } }); },
    sp: {
      tick(A, K, c) { c.ph === 0 && heat(A, K, c, ART.meteor(A.sc, Math.min(2, lv(c))), "fire"); },
      ph(A, K, c, ph) { if (!slam(ph)) return; const s = K.st.ch?.lvl ?? lv(c); drop(K); A.boom(slamX(K, 0.5), K.p.body.y - 10, 30 + s * 10, N.big, { el: "fire", st: { burn: 1 }, cam: 1 }); cracks(K, c).forEach((x, i) => A.later(i * 40, () => A.pool(x, 14, 3, { m: N.dot, el: "fire", st: { burn: 2 }, y: ground(A, x, K.p.body.y) - 4 }))); },
      end: (A, K) => drop(K),
    },
  },
  "B01+B05": {
    n: "심장 단조 검",
    d: "벤 적의 몸에 달군 날이 닿은 자리마다 불씨가 박히고, 두 번째 내려치기에 그 불씨들이 한꺼번에 타오른다. 특수: 모으는 동안 치켜든 날 위에서 불꽃 심장이 망치질하듯 고동치며 커지고, 내려치면 갈라진 금 끝에 박혀 금을 따라 불 파동을 보낸다",
    L(A, t, C, K) { if (!once(C, "e")) return; t._wzEm = (t._wzEm ?? 0) + 1; A.puff("flame", tx(t), ty(t), 3, "fire"); if (U.lastHit(C, K) && t._wzEm > 1) { A.boom(tx(t), ty(t), 16 + t._wzEm * 4, N.lt * t._wzEm * 0.5, { el: "fire", st: { burn: 2 } }); t._wzEm = 0; } },
    sp: {
      tick(A, K, c) { if (c.ph !== 0) return; const H = heat(A, K, c, ART.heart(A.sc, Math.min(2, lv(c))), "fire"); U.every(K, "hb", 350) && A.sc.tweens.add({ targets: H.s, scale: 1.3, duration: 70, yoyo: !0 }); },
      ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c), s = Math.min(2, K.st.ch?.lvl ?? lv(c)); drop(K); const x = xs[xs.length - 1]; M.heart(A, K, x, ground(A, x, K.p.body.y) - 16, { s, n: 3, every: 0.35, m: N.md, R: 36 }); for (let k = 0; k < 3; k++) A.later(350 * (k + 1), () => xs.forEach((xx, i) => A.later(i * 25, () => (A.puff("flame", xx, K.p.body.y - 4, 2, "fire"), A.K.trect(xx - 10, xx + 10, K.p.body.y - 30, K.p.body.y + 4).forEach((t) => A.hit(t, N.tick * 2, { el: "fire", kb: 0 })))))); },
      end: (A, K) => drop(K),
    },
  },
  "B01+M05": {
    n: "김 터뜨리는 검",
    d: "두 번째 내려치기에 달군 날이 얼음 창을 땅에서 솟게 했다가 그대로 내려쳐 녹이고, 녹는 얼음이 뜨거운 김이 되어 터진다. 특수: 모으는 동안 날 위에 얼음 창이 맺혀 녹아내리며 김을 뿜고, 내려치면 갈라진 금마다 얼음이 솟았다가 한꺼번에 김 폭발로 터진다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K), g = ground(A, x, K.p.body.y); A.spikeAt(x, g, 16, !0); A.later(120, () => { A.puff("smoke", x, g - 10, 10, "ice"); A.boom(x, g - 10, 26, N.md, { el: "ice", snd: "explosion" }); }); },
    sp: {
      tick(A, K, c) { if (c.ph !== 0) return; const H = heat(A, K, c, ART.iceLance(A.sc), "ice"); H.s.setRotation(-PI / 2); Math.random() < 0.5 && A.puff("smoke", H.x, H.y, 1, "ice"); },
      ph(A, K, c, ph) { if (!slam(ph)) return; drop(K); const xs = cracks(K, c); xs.forEach((x, i) => A.later(i * 35, () => A.spikeAt(x, ground(A, x, K.p.body.y), 14 + u(c) * 8, !0))); A.later(xs.length * 35 + 120, () => xs.forEach((x, i) => A.later(i * 20, () => { const g = ground(A, x, K.p.body.y); A.puff("smoke", x, g - 10, 6, "ice"); A.boom(x, g - 12, 18, N.md, { el: "ice", snd: i ? 0 : "explosion" }); }))); },
      end: (A, K) => drop(K),
    },
  },
  "B01+M06": {
    n: "서리 끓이는 검",
    d: "두 번째 내려치기가 땅을 치면 서리가 퍼져 나가다 달군 날의 열에 끓어올라 김이 피어오른다 — 김 속의 적은 데이고 굼떠진다. 특수: 내려친 금을 따라 서리 물결이 번지고, 그 뒤를 잔불이 쫓아가며 얼음을 끓여 김 기둥이 줄지어 솟는다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K), g = ground(A, x, K.p.body.y); M.frostWave(A, x, g, fd(K), { n: 3, m: N.tick, gap: 14 }); A.later(200, () => { A.cloud(x + fd(K) * 20, g - 16, 22, 1.4, { m: N.tick, el: "fire", fx: "smoke", st: { chill: 1 } }); }); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c); M.frostWave(A, xs[0], K.p.body.y, fd(K), { n: xs.length, m: N.lt, gap: 22, step: 40 }); xs.forEach((x, i) => A.later(220 + i * 50, () => { const g = ground(A, x, K.p.body.y); A.puff("smoke", x, g - 4, 8, "ice"); A.puff("flame", x, g - 2, 3, "fire"); A.K.trect(x - 12, x + 12, g - 50, g + 4).forEach((t) => (A.hit(t, N.lt, { el: "fire", st: { burn: 1 } }), U.chill(t, 0.5, 2))); })); } },
  },
  "B01+M07": {
    n: "빙벽 녹이는 검",
    d: "두 번째 내려치기 앞에 빙벽이 솟고, 서 있는 빙벽을 달군 날로 내려치면 벽이 녹아 무너지며 뜨거운 김과 얼음물이 앞으로 쏟아진다. 특수: 갈라진 금 끝에 빙벽들이 솟았다가, 금을 따라 달려온 잔불에 한꺼번에 녹아 김 폭발을 일으킨다",
    strike(A, K, C) {
      const W = (K.st.props ?? []).find((P) => !P.dead && P._b1 && Math.abs(P.x - slamX(K)) < 40);
      if (W) { A.puff("smoke", W.x, W.y - 30, 14, "ice"); A.boom(W.x, W.y - 20, 30, N.md, { el: "ice", snd: "explosion" }); W.kill("melt"); return void M.frostWave(A, W.x, W.y, fd(K), { n: 4, m: N.lt, gap: 16 }); }
      if (U.lastHit(C, K)) { const P = M.iceWall(A, K, slamX(K, 1.3), K.p.body.y, { life: 4, rise: N.lt, strike: () => {} }); P._b1 = 1; }
    },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c), ws = xs.filter((x, i) => i % 2 === 1).map((x) => M.iceWall(A, K, x, K.p.body.y, { life: 2, rise: N.lt, cap: 10, sy: 0.8 })); A.later(380, () => ws.forEach((W, i) => A.later(i * 40, () => { if (W.dead) return; A.puff("smoke", W.x, W.y - 24, 10, "ice"); A.boom(W.x, W.y - 18, 26, N.md, { el: "ice", snd: i ? 0 : "explosion" }); W.kill("melt"); }))); } },
  },
  "B01+M08": {
    n: "끓는 서리구 검",
    d: "두 번째 내려치기가 서리 구슬을 땅에 짓눌러, 구슬이 달군 날에 끓어 김을 뿜으며 앞으로 미끄러진다. 특수: 모으는 동안 날 위 서리 구가 달궈지며 김을 내뿜고, 내려치면 끓는 서리 구가 금을 따라 굴러가며 김을 뿜는다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; M.frostOrb(A, slamX(K), K.p.body.y - 10, fwd(K, 0), { s: 1, speed: 170, life: 1, m: N.lt, R: 24, dm: N.tick, tick: (P) => Math.random() < 0.5 && A.puff("smoke", P.x, P.y - 6, 1, "ice") }); },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const H = heat(A, K, c, null, "ice"); Math.random() < 0.5 && A.puff("smoke", H.x, H.y - 4, 1, "ice"); } },
      ph(A, K, c, ph) { if (!slam(ph)) return; const s = K.st.ch?.lvl ?? lv(c); drop(K); M.frostOrb(A, slamX(K, 0.6), K.p.body.y - 12, fwd(K, 0), { s: Math.max(1, s), speed: 160, life: 1.6, m: N.md, R: 30 + s * 6, dm: N.lt, tick: (P) => { A.puff("smoke", P.x, P.y - 8, 2, "ice"); A.puff("flame", P.x, P.y + 6, 1, "fire"); } }); },
      end: (A, K) => drop(K),
    },
  },
  "B01+M09": {
    n: "쇳물 번개 검",
    d: "내려칠 때마다 달군 날에서 번개가 녹은 쇳물 불똥과 함께 튀어 앞으로 짧게 뻗는다. 특수: 모으는 동안 날에 번개가 감겨 쇳물 불똥이 튀고, 내려치면 갈라진 금을 따라 번개가 땅을 타고 달리며 불똥을 흩뿌린다",
    strike(A, K, C) { const x = slamX(K), y = K.p.body.y - 10; M.zapLine(A, x, y, fwd(K, 0), { len: U.lastHit(C, K) ? 110 : 50, m: N.tick * 2, w: 2 }); for (let i = 0; i < 3; i++) A.puff("flame", x + rnd(-6, 6), y, 1, "fire"); },
    sp: {
      tick(A, K, c) { if (c.ph === 0 && U.every(K, "lz", 60)) { const q = over(K); A.bolt(q.x, q.y, q.x + rnd(-16, 16), q.y + rnd(-16, 16), "lightning", 1, 60); A.puff("flame", q.x, q.y, 1, "fire"); } },
      ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c); xs.forEach((x, i) => A.later(i * 30, () => { const g = ground(A, x, K.p.body.y); i && A.bolt(xs[i - 1], g - 2, x, g - 2, "lightning", 3, 160); A.puff("flame", x, g - 2, 2, "fire"); A.K.trect(x - 12, x + 12, g - 34, g + 4).forEach((t) => A.hit(t, N.md, { el: "lightning", st: { stun: 0.3 } })); })); },
    },
  },
  "B01+M10": {
    n: "벼락 담금질 검",
    d: "두 번째 내려치기 순간 치켜든 달군 날에 벼락이 떨어지고, 그 기운이 내려친 자리로 터져 나온다. 특수: 모으는 동안 하늘에서 벼락이 연거푸 날에 떨어져 담금질하고, 내려치면 갈라진 금 끝마다 벼락이 내리친다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const q = over(K); A.bolt(q.x, q.y - 160, q.x, q.y, "lightning", 3, 160); A.later(100, () => { A.nova(slamX(K), K.p.body.y - 10, 30, N.md, { el: "lightning", snd: "lightning" }); A.puff("flame", slamX(K), K.p.body.y - 6, 4, "fire"); }); },
    sp: {
      tick(A, K, c) { if (c.ph === 0 && U.every(K, "tq", 300)) { const q = over(K); A.bolt(q.x + rnd(-6, 6), q.y - 180, q.x, q.y, "lightning", 3, 160); A.puff("smoke", q.x, q.y, 3, "fire"); } },
      ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => i % 2 === 0 && M.thunder(A, x, { m: N.md, delay: 60 + i * 40, y: K.p.body.y, cloud: 0 })); },
    },
  },
  "B01+M11": {
    n: "불똥 사슬 검",
    d: "달군 날에 베인 적에서 번개가 쇳물 불똥을 튀기며 곁의 적에게 꺾여 튄다. 특수: 내려친 금 위의 적들끼리 번개 사슬로 이어지고, 사슬이 지나는 자리마다 쇳물 불똥이 떨어져 탄다",
    L(A, t, C) { if (!once(C, "c")) return; A.chain(tx(t), ty(t), 2, { el: "lightning", m: N.lt, r: 100 }); A.puff("flame", tx(t), ty(t), 3, "fire"); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c), ts = A.K.trect(Math.min(xs[0], xs[xs.length - 1]) - 20, Math.max(xs[0], xs[xs.length - 1]) + 20, K.p.body.y - 50, K.p.body.y + 4); ts.forEach((t, i) => A.later(i * 50, () => { const p = i ? ts[i - 1] : null; A.bolt(p ? tx(p) : slamX(K), p ? ty(p) : K.p.body.y - 10, tx(t), ty(t), "lightning", 3, 220); A.hit(t, N.md * (1 + ts.length * 0.15), { el: "lightning", st: { stun: 0.4 } }); A.pool(tx(t), 10, 1.4, { m: N.tick, el: "fire", st: { burn: 1 }, y: gy(t) - 4 }); })); } },
  },
  "B01+M12": {
    n: "쇳물 뇌구 검",
    d: "두 번째 내려치기 자리에 번개 구슬이 박혀, 녹은 쇳물 방울을 튀기며 둘레를 지진다. 특수: 모은 만큼 날 위 번개 구슬이 달아올라 커지고, 내려치면 금 끝에 박혀 오래 지지며 쇳물 불똥을 흩뿌린다",
    strike(A, K, C) { U.lastHit(C, K) && M.sparkOrb(A, slamX(K), K.p.body.y - 14, { s: 1, dur: 1.6, every: 0.3, m: N.tick * 1.5, r: 70, fn: (x, y) => A.puff("flame", x, y, 1, "fire") }); },
    sp: {
      tick(A, K, c) { c.ph === 0 && heat(A, K, c, null, "lightning"); },
      ph(A, K, c, ph) { if (!slam(ph)) return; const s = K.st.ch?.lvl ?? lv(c), xs = cracks(K, c); drop(K); const x = xs[xs.length - 1]; M.sparkOrb(A, x, K.p.body.y - 18, { s: Math.max(1, s), dur: 2.6, every: 0.22, m: N.lt, r: 100, n: 2 }); A.K.ent({ dur: 2.6, tk: 0, upd: (e, dt) => (e.tk -= dt) <= 0 && ((e.tk = 0.2), U.fly(A, { key: U.orbKey(A.sc, "fire", 0), x, y: K.p.body.y - 18, vx: rnd(-120, 120), vy: -rnd(120, 220), grav: 700, life: 0.6, r: 4, m: N.tick, el: "fire", trail: 0 })) }); },
      end: (A, K) => drop(K),
    },
  },
  "B01+M13": {
    n: "불바람 검",
    d: "내려칠 때마다 달군 날에서 불붙은 바람 칼날이 앞으로 날아가 지나는 적을 베고 태운다. 특수: 모으는 동안 날 둘레에 뜨거운 바람이 휘돌아 불꽃이 날리고, 내려치면 거대한 불바람 칼날이 갈라진 금을 따라 날아간다",
    strike(A, K, C) { const big = U.lastHit(C, K), P = M.windBlade(A, slamX(K, 0.6), K.p.body.y - 16, fwd(K, 0), { m: big ? N.lt : N.tick * 2, speed: 380, life: big ? 0.5 : 0.3, scale: big ? 1.5 : 1, hit: (t) => A.st(t, { burn: 1 }) }); P.r = big ? 13 : 9; P.s.setTint(0xffb070); P.o.trail = "fire"; },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const q = over(K), a = A.sc.time.now / 60; M.windStreak(A, q.x + Math.cos(a) * 18, q.y + Math.sin(a) * 10, a + PI / 2, 0.8); A.puff("flame", q.x + Math.cos(a + PI) * 18, q.y + Math.sin(a + PI) * 10, 1, "fire"); } },
      ph(A, K, c, ph) { if (!slam(ph)) return; const P = M.windBlade(A, K.p.cx + fd(K) * 24, K.p.body.y - 20, fwd(K, 0), { m: N.sp, speed: 360, life: 0.4 + u(c) * 0.4, scale: 2 + u(c), hit: (t) => A.st(t, { burn: 2 }) }); P.r = 22, (P.o.trail = "fire"); P.s.setTint(0xffa060); },
    },
  },
  "B01+M14": {
    n: "불기둥 회오리 검",
    d: "두 번째 내려치기 자리에서 불꽃을 머금은 회오리가 일어 앞으로 나아가며 적을 휘말아 태운다. 특수: 내려치는 순간 갈라진 금 끝에서 거대한 불 회오리가 치솟아 금을 따라 내 쪽으로 쓸고 온다",
    strike(A, K, C) { U.lastHit(C, K) && A.tornado(slamX(K), { dir: fd(K), vx: 90, dur: 1.2, scale: 0.7, m: N.tick, force: 800, lift: -100, fx: "flame", fxEl: "fire", st: { burn: 1 } }); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c); A.tornado(xs[xs.length - 1], { dir: -fd(K), vx: 120, dur: 1 + u(c) * 0.6, scale: 1 + u(c) * 0.3, m: N.dot * 2, force: 1200, lift: -200, fx: "flame", fxEl: "fire", st: { burn: 1 } }); } },
  },
  "B01+M15": {
    n: "열풍 검",
    d: "내려칠 때마다 달군 날에서 뜨거운 열풍이 확 불어 앞의 적을 밀어내고 데게 한다. 특수: 내려치는 순간 갈라진 금에서 열풍이 폭발하듯 솟구쳐 앞의 적들을 날리고 불을 붙인다",
    strike(A, K, C) { const big = U.lastHit(C, K); A.gust({ x: slamX(K, 0.5), y: K.p.body.y - 14, dir: fd(K), w: big ? 110 : 60, m: N.tick, kb: big ? 400 : 220, up: 60, fx: "flame", fxEl: "fire", st: { burn: 1 } }); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; A.gust({ x: K.p.cx + fd(K) * 20, y: K.p.body.y - 14, dir: fd(K), w: 140 + u(c) * 80, m: N.md, kb: 720, up: 220, fx: "flame", fxEl: "fire", st: { burn: 2 } }); cracks(K, c).forEach((x) => A.puff("flame", x, K.p.body.y - 4, 3, "fire")); } },
  },
  "B01+M16": {
    n: "상승 열기 검",
    d: "두 번째 내려치기 자리에서 뜨거운 공기가 솟구쳐 적을 띄우고, 떠오른 적이 불붙는다. 특수: 내려친 금마다 뜨거운 기둥이 차례로 솟아 위의 적들을 하늘 높이 띄우고 태운다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = slamX(K); A.updraft({ x, gy: K.p.body.y, self: 0, m: N.lt, up: 460, r: 26 }); A.K.trect(x - 26, x + 26, K.p.body.y - 60, K.p.body.y + 4).forEach((t) => A.st(t, { burn: 1 })); A.puff("flame", x, K.p.body.y - 10, 6, "fire"); } },
    sp: { ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => i % 2 === 0 && A.later(i * 40, () => { A.updraft({ x, gy: K.p.body.y, self: 0, m: N.md, up: 560, r: 22 }); A.K.trect(x - 22, x + 22, K.p.body.y - 60, K.p.body.y + 4).forEach((t) => A.st(t, { burn: 2 })); for (let k = 0; k < 5; k++) A.puff("flame", x + rnd(-8, 8), K.p.body.y - k * 10, 1, "fire"); })); } },
  },
  "B01+M17": {
    n: "용암 검",
    d: "두 번째 내려치기가 땅의 바위를 녹여, 내려친 자리에서 녹은 바위 덩어리가 앞으로 튀어 떨어진 곳을 태운다. 특수: 모으는 동안 날 위 바위가 시뻘겋게 녹아내리고, 내려치면 갈라진 금마다 용암이 솟구쳐 흐른다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K), g = ground(A, x, K.p.body.y); A.puff("rock", x, g, 6, "earth"); const P = M.rockFly(A, x, g - 8, fwd(K, -0.5), { speed: 320, m: N.md, mEnd: N.lt, grav: 800, scale: 0.6, end: (px, py) => A.pool(px, 14, 2, { m: N.tick, el: "fire", st: { burn: 1 }, y: ground(A, px, py) - 4 }) }); P.s.setTint(0xff8040); P.o.trail = "fire"; },
    sp: {
      tick(A, K, c) { if (c.ph !== 0) return; const H = heat(A, K, c, ART.boulder(A.sc), "earth"); Math.random() < 0.3 && A.puff("drop", H.x, H.y + 10, 1, "fire"); },
      ph(A, K, c, ph) { if (!slam(ph)) return; drop(K); A.shake(5); cracks(K, c).forEach((x, i) => A.later(i * 40, () => { const g = ground(A, x, K.p.body.y); A.puff("rock", x, g, 3, "earth"); A.puff("flame", x, g - 4, 4, "fire"); A.pool(x, 14, 3, { m: N.dot, el: "fire", st: { burn: 2 }, y: g - 4 }); A.K.trect(x - 12, x + 12, g - 34, g + 4).forEach((t) => A.hit(t, N.md, { el: "earth", up: 260 })); })); },
      end: (A, K) => drop(K),
    },
  },
  "B01+M18": {
    n: "흑요석 가시 검",
    d: "두 번째 내려치기 자리에서 달군 돌가시가 솟는다 — 가시 끝이 벌겋게 녹아 닿은 적을 태운다. 특수: 갈라진 금을 따라 시뻘건 흑요석 가시가 차례로 솟아 위의 적을 찌르고 태운다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K), g = ground(A, x, K.p.body.y); A.spikeAt(x, g, 18); A.puff("flame", x, g - 16, 3, "fire"); A.K.trect(x - 10, x + 10, g - 34, g + 4).forEach((t) => (A.hit(t, N.lt, { el: "earth", up: 280 }), A.st(t, { burn: 1 }))); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => A.later(i * 40, () => { const g = ground(A, x, K.p.body.y); A.spikeAt(x, g, 16 + u(c) * 10); A.puff("flame", x, g - 18, 2, "fire"); A.K.trect(x - 10, x + 10, g - 40, g + 4).forEach((t) => (A.hit(t, N.md, { el: "earth", up: 320 }), A.st(t, { burn: 2 }))); })); } },
  },
  "B01+M19": {
    n: "화산 검",
    d: "두 번째 내려치기가 땅을 울려 금이 가고, 금 사이로 불길이 새어 나온다. 특수: 내려치는 순간 땅이 크게 갈라지며 금이 양쪽으로 달리고, 금마다 용암 불길이 터져 나온다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K); A.crack(x, K.p.body.y, 40, "earth"); A.shake(3); for (let i = 0; i < 3; i++) A.later(i * 60, () => A.puff("flame", x + rnd(-20, 20), K.p.body.y - 2, 3, "fire")); A.K.trect(x - 40, x + 40, K.p.body.y - 40, K.p.body.y + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 220 })); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const n = 2 + Math.round(u(c) * 4); for (const d of [-1, 1]) M.fissure(A, slamX(K, 0.5), K.p.body.y, d, { n, m: N.md, gap: 20, shake: 7 }); for (let i = 0; i < n * 2; i++) A.later(80 + i * 40, () => { const x = slamX(K, 0.5) + (i % 2 ? -1 : 1) * (Math.floor(i / 2) + 1) * 20; M.flame(A, () => ({ x, y: K.p.body.y - 2 }), -PI / 2, { n: 2, dur: 0.15, len: 40, m: N.tick }); }); } },
  },
  "B01+M20": {
    n: "용암 손 검",
    d: "두 번째 내려치기 자리에서 녹은 바위 손이 솟아 그 자리 적을 움켜쥐고 지진다. 특수: 갈라진 금 끝에서 커다란 용암 손이 솟아 금 위의 적들을 움켜쥐고 태운다",
    strike(A, K, C) { U.lastHit(C, K) && A.hand(slamX(K), { m: N.lt, grab: 0.6, tint: 0xd85020, fx: "flame", st: { burn: 2 } }); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c); A.hand(xs[xs.length - 1], { m: N.md, grab: 1, scale: 1.3 + u(c) * 0.4, tint: 0xd85020, fx: "flame", st: { burn: 2 } }); A.K.trect(Math.min(xs[0], xs[xs.length - 1]), Math.max(xs[0], xs[xs.length - 1]), K.p.body.y - 40, K.p.body.y + 4).slice(0, 3).forEach((t, i) => A.later(80 + i * 60, () => !t.dead && A.hand(tx(t), { t, m: N.lt, grab: 0.8, tint: 0xd85020, fx: "flame", st: { burn: 1 } }))); } },
  },
  "B01+M21": {
    n: "끓는 독침 검",
    d: "내려칠 때마다 달군 날에 닿은 독침이 끓어 터지며 뜨거운 독 방울이 사방으로 튄다. 특수: 갈라진 금마다 끓어오른 독 거품이 터져 독침이 위로 솟구쳐 흩어진다",
    strike(A, K, C) { const x = slamX(K), y = K.p.body.y - 10; for (let i = 0; i < (U.lastHit(C, K) ? 5 : 2); i++) M.thorn(A, x, y, fwd(K, -0.4 + rnd(-0.4, 0.4)), { m: N.tick * 1.5, p: 1, speed: rnd(260, 360), life: 0.35, grav: 500 }); A.puff("smoke", x, y, 2, "poison"); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => A.later(i * 40, () => { const g = ground(A, x, K.p.body.y); A.puff("bubble", x, g - 4, 4, "poison"); A.puff("smoke", x, g - 8, 3, "fire"); for (let k = 0; k < 3; k++) M.thorn(A, x, g - 6, -PI / 2 + rnd(-0.6, 0.6), { m: N.lt, p: 2, speed: rnd(260, 360), life: 0.4, grav: 600 }); })); } },
  },
  "B01+M22": {
    n: "독연기 검",
    d: "내려칠 때마다 달군 날이 독을 태워 매캐한 독 연기가 피어오른다. 특수: 모으는 동안 날 위에서 독이 끓어 연기가 치솟고, 내려치면 갈라진 금을 따라 짙은 독 연기 벽이 솟는다",
    strike(A, K, C) { U.every(K, "sm", 300) && A.cloud(slamX(K), K.p.body.y - 20, U.lastHit(C, K) ? 28 : 18, 1.8, { m: N.tick * 0.6, el: "poison", fx: "smoke", st: { poison: 1 } }); },
    sp: {
      tick(A, K, c) { if (c.ph === 0 && Math.random() < 0.5) A.puff("smoke", over(K).x + rnd(-6, 6), over(K).y - 6, 1, "poison"); },
      ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => A.later(i * 40, () => A.cloud(x, K.p.body.y - 22, 18, 3.5, { m: N.dot, el: "poison", fx: "smoke", st: { poison: 1 } }))); },
    },
  },
  "B01+M23": {
    n: "썩어 타는 검",
    d: "달군 날에 베인 상처가 썩으며 타들어 가 파리 떼가 꼬이고 방어가 깎인다. 특수: 내려친 금 위의 적들이 썩어 들며 불붙고, 썩은 살에서 독 연기가 피어오른다",
    L(A, t, C) { if (once(C, "r")) { M.rot(A, t, { p: 0.15 }); A.st(t, { burn: 1 }); } },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c); A.K.trect(Math.min(xs[0], xs[xs.length - 1]) - 14, Math.max(xs[0], xs[xs.length - 1]) + 14, K.p.body.y - 50, K.p.body.y + 4).forEach((t) => { M.rot(A, t, { p: 0.45 }); A.st(t, { burn: 2, poison: 2 }); A.puff("smoke", tx(t), ty(t), 6, "poison"); }); } },
  },
  "B01+M24": {
    n: "끓는 늪 검",
    d: "두 번째 내려치기 자리에 독 웅덩이가 고여 달군 날의 열에 부글부글 끓는다 — 끓는 늪은 데게 하고 중독시킨다. 특수: 갈라진 금마다 독즙이 차올라 끓는 독 늪이 금을 따라 길게 번진다",
    strike(A, K, C) { U.lastHit(C, K) && A.pool(slamX(K), 20, 2.5, { m: N.tick * 1.5, el: "poison", fx: "bubble", st: { poison: 1, burn: 1 }, y: K.p.body.y - 4 }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => A.later(i * 40, () => { A.pool(x, 16, 4, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1, burn: 1 }, y: K.p.body.y - 4 }); A.puff("smoke", x, K.p.body.y - 6, 2, "fire"); })); } },
  },
  "B01+B04": {
    n: "역병 굽는 검",
    d: "두 번째 내려치기가 역병 주머니를 땅에 짓눌러 터뜨리고, 쏟아진 독이 달군 열에 끓어 독 연기가 치솟는다. 특수: 모으는 동안 날 위 주머니가 부풀어 오르고, 내려치면 금 끝마다 주머니가 터지며 끓는 독이 쏟아진다",
    strike(A, K, C) { if (U.lastHit(C, K)) { M.sackBurst(A, slamX(K), K.p.body.y - 10, { m: N.md, r: 34, dur: 3 }); A.puff("smoke", slamX(K), K.p.body.y - 20, 8, "fire"); } },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const H = heat(A, K, c, ART.sack(A.sc), "poison"); H.s.setScale(1 + u(c) * 0.6); } },
      ph(A, K, c, ph) { if (!slam(ph)) return; drop(K); cracks(K, c).forEach((x, i) => i % 2 === 1 && A.later(i * 40, () => (M.sackBurst(A, x, K.p.body.y - 10, { m: N.md, r: 30, dur: 3 }), A.puff("smoke", x, K.p.body.y - 20, 6, "fire")))); },
      end: (A, K) => drop(K),
    },
  },
  "B01+M25": {
    n: "백열 검",
    d: "내려칠 때마다 달군 날이 하얗게 빛나며 빛 창이 앞으로 날아간다(죽지 않는 것에게 두 배). 특수: 모으는 동안 날이 시뻘건 빛에서 새하얀 빛으로 달아오르고, 내려치면 갈라진 금마다 하얀 빛 창이 하늘에서 내리꽂힌다",
    strike(A, K, C) { M.lightLance(A, slamX(K, 0.6), K.p.body.y - 14, fwd(K, 0), { m: U.lastHit(C, K) ? N.md : N.lt, speed: 560, life: 0.35 }); },
    sp: {
      tick(A, K, c) { if (c.ph === 0 && U.every(K, "wh", 80)) { const q = over(K); A.flash(q.x, q.y, 8 + u(c) * 12, u(c) > 0.6 ? "light" : "fire", 100); } },
      ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => A.later(i * 40, () => M.lightLance(A, x - fd(K) * 20, K.p.body.y - 140, Math.atan2(140, fd(K) * 20), { m: N.md, speed: 900, life: 0.18 }))); },
    },
  },
  "B01+M26": {
    n: "정화의 불 검",
    d: "달군 날에 베인 적에게서 빛 알갱이가 떨어져 나와 내게 날아와 체력을 채운다. 특수: 내려친 금 위가 정화의 불로 타오르며, 그 위 적들에게서 빛이 솟아 크게 회복된다",
    L(A, t, C) { once(C, "m") && M.motes(A, tx(t), ty(t), 1, N.heal * 0.7); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c); xs.forEach((x, i) => A.later(i * 30, () => (A.puff("flame", x, K.p.body.y - 4, 2, "fire"), A.puff("star", x, K.p.body.y - 10, 2, "light")))); A.K.trect(Math.min(xs[0], xs[xs.length - 1]) - 14, Math.max(xs[0], xs[xs.length - 1]) + 14, K.p.body.y - 50, K.p.body.y + 4).forEach((t) => (A.hit(t, N.md, { el: "light", undead: 2 }), M.motes(A, tx(t), ty(t), 3, N.heal))); } },
  },
  "B01+M27": {
    n: "용광 섬광 검",
    d: "두 번째 내려치기가 땅에 닿는 순간 녹은 쇳물이 튀며 눈부시게 번쩍여 앞의 적이 멈칫한다. 특수: 모은 만큼 날이 하얗게 달아오르고, 내려치는 순간 용광로 같은 큰 섬광이 터져 둘레 적들이 눈이 먼다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K), y = K.p.body.y - 10; A.flash(x, y, 24, "light", 200); A.puff("flame", x, y, 6, "fire"); A.K.tin(x, y, 36).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.5 }, 0)); },
    sp: { ph(A, K, c, ph) { slam(ph) && A.flashAll({ x: slamX(K, 0.6), y: K.p.body.y - 16, r: 80 + u(c) * 60, stun: 0.8 + u(c), m: N.md }); } },
  },
  "B01+M28": {
    n: "심판의 불 검",
    d: "두 번째 내려치기 자리에 빛기둥이 내리꽂히고, 기둥이 닿은 땅이 녹아 불길이 인다. 특수: 갈라진 금 끝마다 빛기둥이 차례로 내리꽂혀, 기둥 자리마다 녹은 땅이 불탄다",
    strike(A, K, C) { U.lastHit(C, K) && A.pillar(slamX(K), { m: N.md, delay: 80, w: 10, y: K.p.body.y, warn: 0, then: (x, g) => A.pool(x, 14, 2, { m: N.tick, el: "fire", st: { burn: 1 }, y: g - 4 }) }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => i % 2 === 0 && A.pillar(x, { m: N.md, delay: 60 + i * 50, w: 11, y: K.p.body.y, warn: 0, then: (xx, g) => A.pool(xx, 14, 2.4, { m: N.tick, el: "fire", st: { burn: 1 }, y: g - 4 }) })); } },
  },
  "B01+M29": {
    n: "그을음 검",
    d: "두 번째 내려치기 자리에서 검게 그을린 연기가 뭉쳐 그림자 구가 되어 가까운 적을 쫓는다. 특수: 내려친 금마다 검은 그을음이 피어올라 하나로 뭉쳐 큰 그림자 구가 되어 날아간다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K); A.puff("smoke", x, K.p.body.y - 10, 6, "dark"); M.shadowBall(A, x, K.p.body.y - 20, -PI / 2, { s: 1, speed: 180, m: N.md, home: 4 }); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c), cx = xs[Math.floor(xs.length / 2)]; xs.forEach((x) => { A.puff("smoke", x, K.p.body.y - 6, 4, "dark"); const s = A.img("vx_px", x, K.p.body.y - 6, { tint: 0x140a20, life: 1 }).setScale(6, 6); A.sc.tweens.add({ targets: s, x: cx, y: K.p.body.y - 40, duration: 260, onComplete: () => s.destroy() }); }); A.later(280, () => M.shadowBall(A, cx, K.p.body.y - 40, fwd(K, 0), { s: 2 + Math.round(u(c)), speed: 170, life: 2.2, m: N.sp, home: 3 })); } },
  },
  "B01+M30": {
    n: "넋 녹이는 검",
    d: "달군 날에 베인 적의 넋이 빠져나와 내게 날아와 체력을 채운다. 특수: 내려친 금 위 적들의 넋이 열기에 녹아 흘러나와 금을 따라 내게 모여든다",
    L(A, t, C) { once(C, "s") && M.souls(A, t, 1, N.heal * 0.7); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c); A.K.trect(Math.min(xs[0], xs[xs.length - 1]) - 14, Math.max(xs[0], xs[xs.length - 1]) + 14, K.p.body.y - 50, K.p.body.y + 4).forEach((t, i) => A.later(i * 50, () => !t.dead && (A.hit(t, N.md, { el: "dark", stag: 0.5 }), M.souls(A, t, 2, N.heal)))); } },
  },
  "B01+M31": {
    n: "낙인 지지는 검",
    d: "달군 날에 베일 때마다 적의 머리 위에 저주 낙인이 지져진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 내려친 금 위의 적들에게 시뻘건 낙인이 한꺼번에 세 겹 지져지고, 잠시 뒤 차례로 터진다",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c), ts = A.K.trect(Math.min(xs[0], xs[xs.length - 1]) - 14, Math.max(xs[0], xs[xs.length - 1]) + 14, K.p.body.y - 50, K.p.body.y + 4); ts.forEach((t) => (M.brand(A, t, 3), A.puff("flame", tx(t), t.body.y - t.body.h - 6, 3, "fire"))); ts.forEach((t, i) => A.later(400 + i * 70, () => !t.dead && M.brandPop(A, t, N.md))); } },
  },
  "B01+M32": {
    n: "검은 불꽃 손 검",
    d: "두 번째 내려치기 자리 땅에서 검은 불꽃의 그림자 손이 솟아 그 자리 적을 붙잡는다. 특수: 갈라진 금마다 그림자 손이 솟아 위의 적들을 붙잡고, 금 끝에 어둠의 점이 생겨 빨아들인다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = slamX(K), t = A.K.trect(x - 18, x + 18, K.p.body.y - 40, K.p.body.y + 4)[0]; t ? M.shadowHand(A, t, { m: N.lt, hold: 0.5 }) : A.puff("wisp", x, K.p.body.y - 4, 4, "dark"); A.puff("flame", x, K.p.body.y - 4, 3, "fire"); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c); xs.forEach((x, i) => A.later(i * 40, () => { const t = A.K.trect(x - 12, x + 12, K.p.body.y - 40, K.p.body.y + 4)[0]; t && M.shadowHand(A, t, { m: N.lt, hold: 0.6 }); A.puff("wisp", x, K.p.body.y - 4, 3, "dark"); })); A.later(xs.length * 40, () => A.vortex(xs[xs.length - 1], K.p.body.y - 20, { r: 100, dur: 1, m: N.tick, every: 0.35, force: 900, boom: 44, bm: N.md })); } },
  },
};
