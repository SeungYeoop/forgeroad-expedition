// 무기+마법 조합책: 장궁(W11) 줄 — 한 발씩 쏘기 · 특수 「뒤로 뛰며 쏘기」(뒤로 몸을 날리며 겨눈 쪽으로 세 발)
//   장궁 = 화살에 마법을 실어 쏜다 — 화살촉에 꿰고 · 꼬리에 끌고 · 박힌 자리에 심는다. 특수의 세 발은 서로 이어지거나 차례로 커진다
//   좌클릭: shot(A, K, C, pr) 에서 화살 pr에 U.ride · 특수: c.prs(쏜 화살 목록)에 새 화살이 생길 때마다 실음 (i = 0, 1, 2)
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, rnd } = U;
const ground = (A, x, y) => A.gy(x, y - 10);
const angOf = (pr) => Math.atan2(pr.vy, pr.vx);
// 특수 화살 셋: 새로 쏜 화살마다 fn(pr, i) 한 번 — 박힌 자리 기록은 c._at[i]
function trio(c, fn) { (c.prs ?? []).forEach((pr, i) => { if (!pr || pr._wzI === c) return; pr._wzI = c; fn(pr, i); }); }
const mark = (c, i, x, y) => ((c._at ??= [])[i] = { x, y });
// 세 화살이 다 박힌 뒤 한 번
const allIn = (A, c, fn) => { c._all || (c._at ?? []).filter(Boolean).length < 3 || ((c._all = 1), fn(c._at)); };

export const W11 = {
  "W11+M01": {
    n: "화구 화살",
    d: "화살촉에 화염구가 꿰여 불꼬리를 끌며 날아가고, 맞거나 박힌 자리에서 터진다. 특수: 뒤로 뛰며 쏜 세 화살마다 화염구가 꿰여 날아가는데 한 발씩 더 커져, 마지막 화살은 큰 불덩이로 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: U.orbKey(A.sc, "fire", 0), el: "fire", hit: (t, x, y) => M.pop(A, "fire", x, y, 1, N.md), end: (x, y) => M.pop(A, "fire", x, y, 1, N.md) }); },
    sp: { tick(A, K, c) { trio(c, (pr, i) => U.ride(A, K, pr, { key: U.orbKey(A.sc, "fire", i + 1), el: "fire", hit: (t, x, y) => M.pop(A, "fire", x, y, i + 1, i === 2 ? N.big : N.md), end: (x, y) => M.pop(A, "fire", x, y, i + 1, i === 2 ? N.big : N.md) })); } },
  },
  "W11+M02": {
    n: "불고리 화살",
    d: "화살이 불꽃 고리를 꿰고 날아가, 맞은 적의 몸 둘레에 고리가 감겨 돌며 태운다. 특수: 세 화살이 박힌 자리마다 불꽃 고리가 땅에 떨어져 앞으로 굴러간다",
    shot(A, K, C, pr) {
      const o = { x: pr.x, y: pr.y }, e = M.flameRing(A, () => o, { n: 5, R: 9, dur: 1.2, m: 0, spd: 16 });
      U.ride(A, K, pr, { el: "fire", frame: (R) => ((o.x = R.x), (o.y = R.y)), hit: (t) => { e.t = 0; M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 6, R: 14, dur: 1.6, m: N.tick, spd: 10 }); }, end: () => (e.t = 0) });
    },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { key: U.orbKey(A.sc, "fire", 0), el: "fire", once: !1, hit: (t, x, y) => M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 6, R: 14, dur: 1.2, m: N.tick, spd: 10 }), end: (x, y) => M.rollRing(A, x, ground(A, x, y), Math.sign(pr.vx) || fd(K), { n: 7, R: 14, dur: 1.4, m: N.lt, speed: 170 }) })); } },
  },
  "W11+M03": {
    n: "불꼬리 화살",
    d: "화살 꼬리에서 불길이 뒤로 뿜어져 로켓처럼 날아가고, 지나간 아래 땅에 불씨가 떨어져 잠깐 탄다. 특수: 세 화살이 지나간 길마다 불길이 땅에 길게 남아 타오른다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "fire", frame: (R, dt) => { A.puff("flame", R.x - Math.sign(pr.vx) * 6, R.y, 1, "fire"); (k -= dt) <= 0 && ((k = 0.08), A.pool(R.x, 8, 1, { m: N.tick, el: "fire", st: { burn: 1 }, y: ground(A, R.x, R.y + 30) - 4 })); } }); },
    sp: { tick(A, K, c) { trio(c, (pr) => { let k = 0; U.ride(A, K, pr, { el: "fire", frame: (R, dt) => { A.puff("flame", R.x, R.y, 2, "fire"); (k -= dt) <= 0 && ((k = 0.05), A.pool(R.x, 12, 2.4, { m: N.tick, el: "fire", st: { burn: 1 }, y: ground(A, R.x, R.y + 40) - 4 })); } }); }); } },
  },
  "W11+M04": {
    n: "별 부르는 화살",
    d: "화살이 맞거나 박힌 자리에 표식이 새겨지고, 한 박자 뒤 하늘에서 작은 운석이 그 자리로 떨어진다. 특수: 세 화살이 박힌 세 자리에 운석이 차례로 내리꽂히고, 마지막 자리엔 큰 운석이 떨어진다",
    shot(A, K, C, pr) { const go = (x, y) => M.meteor(A, x, { s: 0, m: N.md, delay: 260, gy: ground(A, x, y + 10), h: 200, poolT: 1 }); U.ride(A, K, pr, { el: "fire", hit: (t, x, y) => go(x, gy(t)), end: go }); },
    sp: { tick(A, K, c) { trio(c, (pr, i) => { const go = (x, y) => M.meteor(A, x, { s: i === 2 ? 2 : 1, m: i === 2 ? N.big : N.md, delay: 200 + i * 160, gy: ground(A, x, y + 10), h: 220 }); U.ride(A, K, pr, { el: "fire", hit: (t, x) => go(x, gy(t)), end: go }); }); } },
  },
  "W11+B05": {
    n: "심장 꽂는 화살",
    d: "화살촉에 불씨가 꿰여 날아가, 맞은 적의 몸에 작은 불꽃 심장이 박혀 세 번 고동치다 터진다. 특수: 마지막 화살에 커다란 불꽃 심장이 꿰여 날아가, 박힌 자리에서 크게 고동치며 터진다 — 앞의 두 화살은 불씨를 흩뿌린다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: ART.heart(A.sc, 0), el: "fire", hit: (t) => !(t._wzHt > U.now()) && ((t._wzHt = U.now() + 1600), M.heart(A, K, tx(t), ty(t), { s: 0, n: 3, every: 0.4, m: N.lt, R: 24, follow: () => ({ x: tx(t), y: ty(t) }) })) }); },
    sp: { tick(A, K, c) { trio(c, (pr, i) => i < 2 ? U.ride(A, K, pr, { key: U.orbKey(A.sc, "fire", 0), el: "fire", end: (x, y) => A.boom(x, y, 20, N.lt, { el: "fire" }) }) : U.ride(A, K, pr, { key: ART.heart(A.sc, 2), el: "fire", hit: (t, x, y) => M.heart(A, K, x, y, { s: 2, n: 3, every: 0.35, m: N.md, R: 44 }), end: (x, y) => M.heart(A, K, x, y - 8, { s: 2, n: 3, every: 0.35, m: N.md, R: 44 }) })); } },
  },
  "W11+M05": {
    n: "얼음 창 화살",
    d: "화살이 얼음 창으로 바뀌어 날아가며 줄지어 선 적들을 꿰뚫는다. 특수: 세 화살이 모두 얼음 창이 되어 날아가고, 박힌 자리마다 얼음 가시 다발이 솟는다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: ART.iceLance(A.sc), el: "ice", hide: 1, face: 1, once: !1, hit: (t) => U.chill(t, 0.4, 1.8), end: (x, y) => A.puff("shard", x, y, 8, "ice") }); pr.pierce = Math.max(pr.pierce, 3); },
    sp: { tick(A, K, c) { trio(c, (pr) => { pr.pierce = Math.max(pr.pierce, 4); U.ride(A, K, pr, { key: ART.iceLance(A.sc), el: "ice", hide: 1, face: 1, once: !1, hit: (t) => U.chill(t, 0.5, 2), end: (x, y) => { const g = ground(A, x, y + 10); for (let i = -1; i <= 1; i++) A.spikeAt(x + i * 10, g, 16 - Math.abs(i) * 5, !0); A.K.trect(x - 20, x + 20, g - 30, g + 4).forEach((t) => A.hit(t, N.md, { el: "ice", up: 200 })); } }); }); } },
  },
  "W11+M06": {
    n: "서리 그림자 화살",
    d: "날아가는 화살 아래 땅을 따라 서리 가시가 그림자처럼 줄지어 돋는다. 특수: 세 화살이 박힌 자리에서 서리 물결이 양쪽으로 번져 나간다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "ice", frame: (R, dt) => { if ((k -= dt) > 0) return; k = 0.06; const g = ground(A, R.x, K.p.body.y); Math.abs(g - R.y) < 90 && (A.spikeAt(R.x, g, 6, !0), A.K.trect(R.x - 8, R.x + 8, g - 24, g + 4).forEach((t) => (A.hit(t, N.tick, { el: "ice", kb: 0 }), U.chill(t, 0.35, 1.6)))); } }); },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "ice", hit: (t, x) => { for (const d of [-1, 1]) M.frostWave(A, x, gy(t), d, { n: 4, m: N.lt, gap: 16 }); }, end: (x, y) => { for (const d of [-1, 1]) M.frostWave(A, x, ground(A, x, y + 10), d, { n: 4, m: N.lt, gap: 16 }); } })); } },
  },
  "W11+M07": {
    n: "빙벽 세우는 화살",
    d: "화살이 박힌 자리(적에게 맞으면 그 적 바로 뒤)에서 빙벽이 솟아 길을 막는다. 특수: 세 화살이 박힌 세 자리에 빙벽이 솟고, 벽과 벽 사이로 얼음 다리가 이어져 사이의 적을 가둔다",
    shot(A, K, C, pr) { const go = (x, y) => M.iceWall(A, K, x, y, { life: 3, rise: N.lt, cap: 4 }); U.ride(A, K, pr, { el: "ice", key: U.shardKey(A.sc), face: 1, hit: (t) => go(tx(t) + Math.sign(pr.vx) * 14, gy(t)), end: (x, y) => go(x - Math.sign(pr.vx) * 6, y + 10) }); },
    sp: {
      tick(A, K, c) {
        trio(c, (pr, i) => U.ride(A, K, pr, { el: "ice", key: U.shardKey(A.sc), face: 1, hit: (t) => (mark(c, i, tx(t), gy(t)), M.iceWall(A, K, tx(t) + Math.sign(pr.vx) * 14, gy(t), { life: 3.5, rise: N.md, cap: 8 })), end: (x, y) => (mark(c, i, x, y + 10), M.iceWall(A, K, x, y + 10, { life: 3.5, rise: N.md, cap: 8 })) }));
        allIn(A, c, (at) => { const xs = at.map((q) => q.x).sort((a, b) => a - b); for (let x = xs[0]; x <= xs[2]; x += 14) A.spikeAt(x, ground(A, x, at[1].y), 6, !0); A.K.trect(xs[0], xs[2], at[1].y - 40, at[1].y + 4).forEach((t) => (A.hit(t, N.lt, { el: "ice", kb: 0 }), U.chill(t, 0.6, 2.4))); });
      },
    },
  },
  "W11+M08": {
    n: "서리구 화살",
    d: "화살촉에 서리 구슬이 꿰여 날아가며 지나는 둘레를 얼리고, 박힌 자리에서 서리가 터진다. 특수: 마지막 화살이 커다란 서리 구를 끌고 천천히 날아가 지나는 길을 모두 얼린다 — 앞의 두 화살은 서리 구슬을 꿴다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: U.orbKey(A.sc, "ice", 0), el: "ice", frame: (R) => U.every(K, "fo", 120) && A.K.tin(R.x, R.y, 22).forEach((t) => U.chill(t, 0.35, 1.4)), end: (x, y) => M.pop(A, "ice", x, y, 1, N.lt), hit: (t, x, y) => M.pop(A, "ice", x, y, 1, N.lt) }); },
    sp: { tick(A, K, c) { trio(c, (pr, i) => { if (i < 2) return void U.ride(A, K, pr, { key: U.orbKey(A.sc, "ice", 1), el: "ice", end: (x, y) => M.pop(A, "ice", x, y, 1, N.lt) }); pr.vx *= 0.5, (pr.vy *= 0.5); M.frostOrb(A, pr.x, pr.y, angOf(pr), { s: 3, speed: 200, life: 1.6, m: N.md, R: 40, dm: N.lt }); pr.sprite?.setAlpha?.(0); }); } },
  },
  "W11+M09": {
    n: "번개 꿰는 화살",
    d: "번개를 두른 화살이 적을 맞히면, 번개가 화살 방향 그대로 적을 뚫고 나가 뒤의 적들까지 지진다. 특수: 세 화살이 날아가는 동안 화살과 화살 사이를 번개가 이어 그물처럼 쓸고 간다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "lightning", frame: (R) => Math.random() < 0.5 && A.bolt(R.x, R.y, R.x - Math.sign(pr.vx) * 12, R.y + rnd(-5, 5), "lightning", 1, 60), hit: (t, x, y) => M.zapLine(A, x, y, angOf(pr), { len: 120, m: N.lt, w: 2 }) }); },
    sp: {
      tick(A, K, c) {
        trio(c, (pr) => U.ride(A, K, pr, { el: "lightning", once: !1 }));
        const ps = (c.prs ?? []).filter((p) => p?.active && p._wzI === c);
        if (ps.length > 1 && U.every(K, "net", 50)) for (let i = 1; i < ps.length; i++) { A.bolt(ps[i - 1].x, ps[i - 1].y, ps[i].x, ps[i].y, "lightning", 2, 70); const mx = (ps[i - 1].x + ps[i].x) / 2, my = (ps[i - 1].y + ps[i].y) / 2; A.K.tin(mx, my, 20).forEach((t) => A.hit(t, N.tick * 1.5, { el: "lightning", kb: 0 })); }
      },
    },
  },
  "W11+M10": {
    n: "피뢰 화살",
    d: "화살이 맞거나 박힌 자리로 하늘에서 벼락이 떨어진다 — 화살이 피뢰침이 된다. 특수: 세 화살이 박힌 세 자리에 벼락이 차례로 떨어지고, 박힌 화살들끼리 번개로 이어져 사이의 적을 지진다",
    shot(A, K, C, pr) { const go = (x, y) => M.thunder(A, x, { m: N.md, delay: 120, y, cloud: 0 }); U.ride(A, K, pr, { el: "lightning", hit: (t, x) => go(x, gy(t)), end: (x, y) => go(x, y + 10) }); },
    sp: {
      tick(A, K, c) {
        trio(c, (pr, i) => U.ride(A, K, pr, { el: "lightning", hit: (t, x) => (mark(c, i, x, gy(t)), M.thunder(A, x, { m: N.md, delay: 80 + i * 90, y: gy(t), cloud: 0 })), end: (x, y) => (mark(c, i, x, y + 10), M.thunder(A, x, { m: N.md, delay: 80 + i * 90, y: y + 10, cloud: 0 })) }));
        allIn(A, c, (at) => A.later(400, () => { for (let i = 1; i < 3; i++) { A.bolt(at[i - 1].x, at[i - 1].y - 10, at[i].x, at[i].y - 10, "lightning", 3, 300); A.K.trect(Math.min(at[i - 1].x, at[i].x), Math.max(at[i - 1].x, at[i].x), at[i].y - 40, at[i].y + 4).forEach((t) => A.hit(t, N.md, { el: "lightning", st: { stun: 0.4 } })); } }));
      },
    },
  },
  "W11+M11": {
    n: "튕기는 번개 화살",
    d: "화살이 적을 맞히는 순간 번개로 바뀌어 다음 적에게 꺾여 튀고, 또 다음 적에게 튄다(셋까지). 특수: 세 화살이 각각 맞힌 적에서 번개가 둘레 적들로 퍼져 나간다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "lightning", hit: (t, x, y) => A.chain(x, y, 3, { el: "lightning", m: N.lt, r: 120 }) }); },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "lightning", once: !1, hit: (t, x, y) => A.chain(x, y, 4, { el: "lightning", m: N.md, r: 130 }) })); } },
  },
  "W11+M12": {
    n: "뇌구 화살",
    d: "화살촉에 번개 구슬이 꿰여 날아가며 지나는 적에게 번개를 튀기고, 박힌 자리에서 구슬이 떠올라 잠시 둘레를 지진다. 특수: 세 화살이 박힌 자리마다 번개 구슬이 떠오르고, 구슬끼리 번개로 이어진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: U.orbKey(A.sc, "lightning", 0), el: "lightning", frame: (R) => { if (!U.every(K, "lz", 90)) return; const t = A.K.near(R.x, R.y, 40, 1)[0]; t && (A.bolt(R.x, R.y, tx(t), ty(t), "lightning", 1, 80), A.hit(t, N.tick, { el: "lightning", kb: 0 })); }, end: (x, y) => M.sparkOrb(A, x, y - 14, { s: 1, dur: 1.4, every: 0.3, m: N.tick * 1.5, r: 70 }) }); },
    sp: {
      tick(A, K, c) {
        trio(c, (pr, i) => U.ride(A, K, pr, { key: U.orbKey(A.sc, "lightning", 1), el: "lightning", end: (x, y) => (mark(c, i, x, y - 16), M.sparkOrb(A, x, y - 16, { s: 2, dur: 2.2, every: 0.26, m: N.lt, r: 80 })) }));
        allIn(A, c, (at) => A.K.ent({ dur: 2, tk: 0, upd: (e, dt) => { if ((e.tk -= dt) > 0) return; e.tk = 0.15; for (let i = 1; i < 3; i++) { A.bolt(at[i - 1].x, at[i - 1].y, at[i].x, at[i].y, "lightning", 1, 120); A.K.tin((at[i - 1].x + at[i].x) / 2, (at[i - 1].y + at[i].y) / 2, 24).forEach((t) => A.hit(t, N.tick, { el: "lightning", kb: 0 })); } } }));
      },
    },
  },
  "W11+M13": {
    n: "바람 칼날 화살",
    d: "화살 뒤를 바람 칼날이 바짝 따라 날아가 같은 적을 한 번 더 벤다. 특수: 뒤로 뛰며 쏜 세 화살이 모두 빙글빙글 도는 바람 칼날로 바뀌어 날아간다",
    shot(A, K, C, pr) { const a = angOf(pr); A.later(70, () => { const P = M.windBlade(A, pr.x - Math.cos(a) * 10, pr.y - Math.sin(a) * 10, a, { m: N.lt, speed: 520, life: 0.6, scale: 1 }); P.r = 9; }); },
    sp: { tick(A, K, c) { trio(c, (pr) => { pr.sprite?.setAlpha?.(0); const P = M.windBlade(A, pr.x, pr.y, angOf(pr), { m: N.md, speed: 500, life: 0.7, scale: 1.5 }); P.r = 13, (P.o.face = !1), (P.o.spinV = 20); A.K.ent({ dur: 0.1, end: () => pr.active && pr.sprite?.setAlpha?.(0) }); }); } },
  },
  "W11+M14": {
    n: "회오리 화살",
    d: "화살이 소용돌이를 감고 날아가 박힌 자리에 작은 회오리가 일어 둘레 적을 빨아들인다. 특수: 마지막 화살이 박힌 자리에 큰 회오리가 일어나고, 앞의 두 화살 자리의 바람이 그리로 빨려 든다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "wind", frame: (R) => Math.random() < 0.5 && M.windStreak(A, R.x, R.y, angOf(pr) + rnd(-1, 1), 0.6), end: (x, y) => A.tornado(x, { vx: 0, dur: 1, scale: 0.6, m: N.tick, force: 900, lift: -80 }), hit: (t, x) => A.tornado(x, { vx: 0, dur: 1, scale: 0.6, m: N.tick, force: 900, lift: -80 }) }); },
    sp: { tick(A, K, c) { trio(c, (pr, i) => U.ride(A, K, pr, { el: "wind", end: (x, y) => (i === 2 ? A.tornado(x, { vx: 0, dur: 2, scale: 1.1, m: N.dot * 2, force: 1300, lift: -220 }) : A.spiral(x, y, 18, "wind")) })); } },
  },
  "W11+M15": {
    n: "바람 가르는 화살",
    d: "화살이 공기를 찢으며 지나가, 그 길 양옆의 적들이 바람에 밀려난다. 특수: 뒤로 뛰는 순간 앞으로 돌풍이 터져 가까운 적을 밀어내고, 세 화살이 그 돌풍을 타고 더 빠르게 날아간다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "wind", frame: (R) => { Math.random() < 0.7 && M.windStreak(A, R.x, R.y, angOf(pr), 0.8); U.every(K, "wg", 60) && A.K.tin(R.x, R.y, 26).forEach((t) => t.kind !== "boss" && (t.body.vy = Math.min(t.body.vy, -140), (t.body.vx += Math.sign(pr.vx) * 60))); } }); },
    sp: {
      start(A, K) { A.gust({ x: K.p.cx, y: K.p.body.y - 14, dir: fd(K), w: 120, m: N.lt, kb: 520, up: 120 }); },
      tick(A, K, c) { trio(c, (pr) => { pr.vx *= 1.4, (pr.vy *= 1.4); U.ride(A, K, pr, { el: "wind", frame: (R) => M.windStreak(A, R.x, R.y, angOf(pr), 1) }); }); },
    },
  },
  "W11+M16": {
    n: "솟바람 화살",
    d: "화살이 땅에 꽂힌 자리(적에게 맞으면 그 발밑)에서 바람 기둥이 솟아 적을 띄운다. 특수: 뒤로 뛰는 발밑에서 바람 기둥이 솟아 나를 훨씬 높이 띄우고, 높은 곳에서 세 화살을 내리꽂는다",
    shot(A, K, C, pr) { const go = (x, g) => A.updraft({ x, gy: g, self: 0, m: N.lt, up: 440, r: 22 }); U.ride(A, K, pr, { el: "wind", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 10)) }); },
    sp: {
      start(A, K) { K.p.body.vy = -620; A.updraft({ x: K.p.cx, gy: K.p.body.y, self: 0, m: N.lt, up: 300, r: 30 }); },
      tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "wind", frame: (R) => M.windStreak(A, R.x, R.y, angOf(pr), 0.8), hit: (t) => A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.md, up: 500, r: 24 }) })); },
    },
  },
  "W11+M17": {
    n: "돌촉 화살",
    d: "화살촉에 돌덩이가 달려 무겁게 포물선을 그리며 날아가고, 맞은 적을 크게 밀쳐 내며 돌이 부서진다. 특수: 세 화살이 박힌 자리마다 땅에서 바위가 튀어 올라 둘레 적을 띄운다",
    shot(A, K, C, pr) { pr.vy -= 60; U.ride(A, K, pr, { key: ART.boulder(A.sc), el: "earth", spinV: 10, frame: (R) => R.s?.setScale(0.4), hit: (t, x, y) => (A.hit(t, N.md, { el: "earth", kb: 360, up: 120 }), A.puff("rock", x, y, 8, "earth")), end: (x, y) => A.boom(x, y, 22, N.lt, { el: "earth", snd: "thud" }) }); },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "earth", end: (x, y) => { const g = ground(A, x, y + 10); A.puff("rock", x, g, 10, "earth"); M.rockFly(A, x, g - 8, -PI / 2 + rnd(-0.3, 0.3), { speed: 320, m: N.md, grav: 800, scale: 0.8 }); A.K.trect(x - 26, x + 26, g - 40, g + 4).forEach((t) => A.hit(t, N.md, { el: "earth", up: 360 })); } })); } },
  },
  "W11+M18": {
    n: "가시 심는 화살",
    d: "화살이 박힌 자리에서 돌가시가 솟아오른다(적에게 맞으면 그 발밑에서). 특수: 세 화살이 박힌 자리마다 돌가시가 땅을 타고 화살이 날아간 쪽으로 줄지어 달려 나간다",
    shot(A, K, C, pr) { const go = (x, g) => (A.spikeAt(x, g, 16), A.K.trect(x - 10, x + 10, g - 30, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 280 }))); U.ride(A, K, pr, { el: "earth", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 10)) }); },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "earth", end: (x) => A.spikes(x, Math.sign(pr.vx) || fd(K), 4, { m: N.md, gap: 18, step: 45, s: 1.1 }), hit: (t) => A.spikes(tx(t), Math.sign(pr.vx) || fd(K), 4, { m: N.md, gap: 18, step: 45, s: 1.1 }) })); } },
  },
  "W11+M19": {
    n: "땅 가르는 화살",
    d: "화살이 땅에 깊이 박히는 순간 박힌 자리에서 땅이 짧게 갈라져 그 위 적이 튀어 오른다. 특수: 세 화살이 박힌 자리 사이의 땅이 한꺼번에 쩍 갈라지며 그 위 적들이 튀어 오른다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", end: (x, y) => M.fissure(A, x, ground(A, x, y + 10), Math.sign(pr.vx) || fd(K), { n: 3, m: N.lt, gap: 16, shake: 2 }) }); },
    sp: {
      tick(A, K, c) {
        trio(c, (pr, i) => U.ride(A, K, pr, { el: "earth", hit: (t) => mark(c, i, tx(t), gy(t)), end: (x, y) => mark(c, i, x, ground(A, x, y + 10)) }));
        allIn(A, c, (at) => { const xs = at.map((q) => q.x).sort((a, b) => a - b), g = at[1].y; A.crack(xs[0], g, xs[2] - xs[0] + 20, "earth", 1); A.shake(6); for (let x = xs[0]; x <= xs[2]; x += 18) A.puff("rock", x, g, 3, "earth"); A.K.trect(xs[0] - 10, xs[2] + 10, g - 40, g + 4).forEach((t) => A.hit(t, N.sp, { el: "earth", up: 360 })); });
      },
    },
  },
  "W11+M20": {
    n: "돌손 화살",
    d: "화살에 맞은 적을 땅에서 솟은 돌손이 붙잡아 그 자리에 묶어 둔다. 특수: 세 화살이 박힌 자리마다 돌손이 솟아 둘레 적을 움켜쥐고 땅에 메친다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", hit: (t) => !(t._wzHd > U.now()) && ((t._wzHd = U.now() + 1500), A.hand(tx(t), { t, m: N.tick, grab: 0.8 })) }); },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "earth", end: (x, y) => A.hand(x, { m: N.md, grab: 1, scale: 1.3, y: y + 10 }), hit: (t) => A.hand(tx(t), { t, m: N.md, grab: 1, scale: 1.3 }) })); } },
  },
  "W11+M21": {
    n: "독침 뿌리는 화살",
    d: "날아가는 화살에서 독침이 아래로 흩뿌려져 지나가는 길의 적들에게 박힌다. 특수: 마지막 화살이 박히는 순간 터지며 독침이 사방으로 쏟아진다 — 앞의 두 화살은 독을 바른다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "poison", frame: () => U.every(K, "pt", 70) && M.thorn(A, pr.x, pr.y, PI / 2 + rnd(-0.4, 0.4), { m: N.tick, p: 1, speed: 260, life: 0.4 }) }); },
    sp: { tick(A, K, c) { trio(c, (pr, i) => U.ride(A, K, pr, { el: "poison", hit: (t) => A.st(t, { poison: 2 }), end: (x, y) => { if (i < 2) return; for (let k = 0; k < 12; k++) M.thorn(A, x, y - 6, -PI + k * (PI / 11), { m: N.lt, p: 2, speed: 380, life: 0.4 }); } })); } },
  },
  "W11+M22": {
    n: "독김 화살",
    d: "화살 꼬리에서 독 김이 피어올라 날아간 길을 따라 독구름이 길게 남는다. 특수: 세 화살의 꼬리마다 짙은 독구름이 남아 독구름 벽 셋이 된다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "poison", frame: (R, dt) => (k -= dt) <= 0 && ((k = 0.1), A.cloud(R.x, R.y, 12, 1.6, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } })) }); },
    sp: { tick(A, K, c) { trio(c, (pr) => { let k = 0; U.ride(A, K, pr, { el: "poison", frame: (R, dt) => (k -= dt) <= 0 && ((k = 0.06), A.cloud(R.x, R.y, 18, 3, { m: N.dot, el: "poison", st: { poison: 1 } })) }); }); } },
  },
  "W11+M23": {
    n: "썩은 화살",
    d: "화살에 맞은 상처가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 세 화살에 맞은 적들 위로 파리 떼가 몰려들어 썩음이 둘레 적들에게 번진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "poison", hit: (t) => M.rot(A, t, { p: 0.2 }) }); },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "poison", once: !1, hit: (t) => { M.rot(A, t, { p: 0.4 }); A.K.near(tx(t), ty(t), 70, 3, new Set([t])).forEach((u) => M.rot(A, u, { p: 0.25 })); A.puff("drop", tx(t), ty(t), 8, "poison"); } })); } },
  },
  "W11+M24": {
    n: "독즙 화살",
    d: "화살이 박힌 자리(적에게 맞으면 그 발밑)에 독즙이 퍼져 독 웅덩이가 고인다. 특수: 세 화살이 박힌 자리의 웅덩이가 서로 번져 이어져 넓은 독 늪이 된다",
    shot(A, K, C, pr) { const go = (x, g) => A.pool(x, 18, 2.5, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: g - 4 }); U.ride(A, K, pr, { el: "poison", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 10)) }); },
    sp: {
      tick(A, K, c) {
        trio(c, (pr, i) => U.ride(A, K, pr, { el: "poison", hit: (t) => mark(c, i, tx(t), gy(t)), end: (x, y) => (mark(c, i, x, ground(A, x, y + 10)), A.pool(x, 20, 1, { m: 0, el: "poison", fx: "bubble", y: ground(A, x, y + 10) - 4 })) }));
        allIn(A, c, (at) => { const xs = at.map((q) => q.x).sort((a, b) => a - b), cx = (xs[0] + xs[2]) / 2; A.pool(cx, Math.max(40, (xs[2] - xs[0]) / 2 + 20), 5, { m: N.dot * 1.2, el: "poison", fx: "bubble", slow: 1, st: { poison: 2 }, y: at[1].y - 4 }); });
      },
    },
  },
  "W11+B04": {
    n: "주머니 매단 화살",
    d: "화살에 역병 주머니가 매달려 무겁게 날아가, 박힌 자리에서 주머니가 터져 독이 쏟아진다. 특수: 마지막 화살에 커다란 주머니가 매달려 날아가 박힌 자리에서 크게 터진다 — 앞의 두 화살은 독 방울을 흘린다",
    shot(A, K, C, pr) { pr.vy -= 40; U.ride(A, K, pr, { key: ART.sack(A.sc), el: "poison", spinV: 6, end: (x, y) => M.sackBurst(A, x, y, { m: N.md, r: 34, dur: 3 }), hit: (t, x, y) => M.sackBurst(A, x, y, { m: N.md, r: 34, dur: 3 }) }); },
    sp: { tick(A, K, c) { trio(c, (pr, i) => i < 2 ? U.ride(A, K, pr, { el: "poison", frame: (R) => Math.random() < 0.4 && A.puff("drop", R.x, R.y, 1, "poison") }) : U.ride(A, K, pr, { key: ART.sack(A.sc), el: "poison", spinV: 6, frame: (R) => R.s?.setScale(1.5), end: (x, y) => M.sackBurst(A, x, y, { m: N.sp, r: 60, dur: 4 }), hit: (t, x, y) => M.sackBurst(A, x, y, { m: N.sp, r: 60, dur: 4 }) })); } },
  },
  "W11+M25": {
    n: "빛 창 화살",
    d: "화살이 빛의 창으로 바뀌어 곧게 날아가며 앞의 적들을 꿰뚫는다(죽지 않는 것에게 두 배). 특수: 세 화살이 하늘로 솟구쳤다가 빛의 창이 되어 박힌 자리들로 쏟아져 내린다",
    shot(A, K, C, pr) { pr.pierce = Math.max(pr.pierce, 3); U.ride(A, K, pr, { key: ART.lightLance(A.sc), el: "light", hide: 1, face: 1, once: !1, hit: (t) => A.hit(t, N.lt, { el: "light", undead: 2, kb: 0 }) }); },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "light", end: (x, y) => { for (let k = 0; k < 3; k++) A.later(120 + k * 70, () => M.lightLance(A, x + (k - 1) * 14, y - 150, PI / 2, { m: N.md, speed: 900, life: 0.2 })); } })); } },
  },
  "W11+M26": {
    n: "빛 거두는 화살",
    d: "화살에 맞은 적에게서 빛 알갱이가 떨어져 나와 화살이 날아온 길을 거슬러 내게 날아와 체력을 채운다. 특수: 세 화살에 맞은 적들 모두에게서 빛이 크게 솟아 내게 몰려온다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "light", hit: (t) => M.motes(A, tx(t), ty(t), 2, N.heal * 0.7) }); },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "light", once: !1, hit: (t) => (A.rays(tx(t), ty(t), 18, "light", 6), M.motes(A, tx(t), ty(t), 4, N.heal)) })); } },
  },
  "W11+M27": {
    n: "섬광 화살",
    d: "화살이 맞거나 박힌 자리에서 하얗게 번쩍여 둘레 적이 잠깐 멈칫한다. 특수: 마지막 화살이 섬광탄이 되어 박힌 자리에서 크게 터져 둘레 적들이 눈이 먼다",
    shot(A, K, C, pr) { const go = (x, y) => { A.flash(x, y, 20, "light", 160); A.K.tin(x, y, 30).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.35 }, 0)); }; U.ride(A, K, pr, { el: "light", hit: (t, x, y) => go(x, y), end: go }); },
    sp: { tick(A, K, c) { trio(c, (pr, i) => i === 2 && U.ride(A, K, pr, { key: U.orbKey(A.sc, "light", 1), el: "light", end: (x, y) => A.flashAll({ x, y, r: 110, stun: 1.4, m: N.md }), hit: (t, x, y) => A.flashAll({ x, y, r: 110, stun: 1.4, m: N.md }) })); } },
  },
  "W11+M28": {
    n: "심판 화살",
    d: "화살이 박힌 자리에 빛의 표식이 그려지고, 한 박자 뒤 그 자리에 빛기둥이 내리꽂힌다. 특수: 세 화살이 박힌 세 자리에 빛기둥이 한꺼번에 내리꽂힌다",
    shot(A, K, C, pr) { const go = (x, g) => A.pillar(x, { m: N.md, delay: 300, w: 9, gy: g }); U.ride(A, K, pr, { el: "light", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 10)) }); },
    sp: {
      tick(A, K, c) {
        trio(c, (pr, i) => U.ride(A, K, pr, { el: "light", hit: (t) => mark(c, i, tx(t), gy(t)), end: (x, y) => mark(c, i, x, ground(A, x, y + 10)) }));
        allIn(A, c, (at) => at.forEach((q) => A.pillar(q.x, { m: N.sp, delay: 200, w: 13, gy: q.y })));
      },
    },
  },
  "W11+M29": {
    n: "그림자 화살",
    d: "화살이 그림자 구로 바뀌어 날아가며 가까운 적에게 휘어 들어간다. 특수: 세 화살이 모두 그림자 구가 되어 각자 다른 적을 쫓아간다",
    shot(A, K, C, pr) { pr.sprite?.setAlpha?.(0); M.shadowBall(A, pr.x, pr.y, angOf(pr), { s: 0, speed: 360, life: 1, m: N.md, home: 5 }); pr.life = 0.01; },
    sp: { tick(A, K, c) { trio(c, (pr) => { pr.sprite?.setAlpha?.(0); M.shadowBall(A, pr.x, pr.y, angOf(pr), { s: 1, speed: 320, life: 1.4, m: N.md, home: 5 }); pr.life = 0.01; }); } },
  },
  "W11+M30": {
    n: "넋 끄는 화살",
    d: "화살에 맞은 적의 넋이 빠져나와 화살이 날아온 길을 거슬러 내게 날아와 체력을 채운다. 특수: 세 화살에 맞은 적들의 넋이 한꺼번에 뽑혀 나와 내게 몰려든다 — 넋을 잃은 적은 휘청인다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", hit: (t) => M.souls(A, t, 1, N.heal * 0.7) }); },
    sp: { tick(A, K, c) { trio(c, (pr) => U.ride(A, K, pr, { el: "dark", once: !1, hit: (t) => (M.souls(A, t, 2, N.heal), A.hit(t, N.lt, { el: "dark", stag: 0.6 })) })); } },
  },
  "W11+M31": {
    n: "낙인 화살",
    d: "화살에 맞은 적의 머리 위에 저주 낙인이 새겨진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 세 화살이 각각 낙인을 두 겹씩 새기고, 마지막 화살에 맞은 적의 낙인은 그 자리에서 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", hit: (t) => M.brand(A, t, 1) }); },
    sp: { tick(A, K, c) { trio(c, (pr, i) => U.ride(A, K, pr, { el: "dark", hit: (t) => (M.brand(A, t, 2), i === 2 && A.later(200, () => M.brandPop(A, t, N.md))) })); } },
  },
  "W11+M32": {
    n: "그림자 손 화살",
    d: "화살이 박힌 자리 땅에서 그림자 손이 솟아 그 위 적을 붙잡는다. 특수: 세 화살이 박힌 자리 가운데에 어둠의 점이 생겨 둘레를 빨아들이고, 화살 자리마다 그림자 손이 솟는다",
    shot(A, K, C, pr) { const go = (x, g) => { const t = A.K.trect(x - 16, x + 16, g - 40, g + 4)[0]; t ? M.shadowHand(A, t, { m: N.lt, hold: 0.6 }) : A.puff("wisp", x, g - 2, 4, "dark"); }; U.ride(A, K, pr, { el: "dark", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 10)) }); },
    sp: {
      tick(A, K, c) {
        trio(c, (pr, i) => U.ride(A, K, pr, { el: "dark", hit: (t) => (mark(c, i, tx(t), gy(t)), M.shadowHand(A, t, { m: N.lt, hold: 0.6 })), end: (x, y) => mark(c, i, x, ground(A, x, y + 10)) }));
        allIn(A, c, (at) => { const cx = (Math.min(...at.map((q) => q.x)) + Math.max(...at.map((q) => q.x))) / 2; A.vortex(cx, at[1].y - 20, { r: 120, dur: 1.2, m: N.tick, every: 0.35, force: 1000, boom: 46, bm: N.md }); });
      },
    },
  },
};
