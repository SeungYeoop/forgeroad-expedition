// 무기+마법 조합책: 폭풍 깃(B10) 줄 — 폭풍을 두른 화살 · 특수 「폭풍 화살」(뒤로 뛰며 두 발 — 마지막 화살 자리에 회오리)
//   폭풍 깃 = 바람이 그 마법을 휘감아 몰아친다 — 화살 둘레를 마법이 휘돌며 날아가고, 박힌 자리에서 그 마법의 폭풍(회오리에 휘말린 불꽃 · 얼음 · 번개 …)이 인다
//   좌클릭: shot(pr) · 특수: c.prs 두 발 — 첫 화살은 마법을 감고, 마지막 화살 자리에서 바탕 회오리와 함께 그 마법이 휘돌다 흩뿌려진다
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, rnd } = U;
const ground = (A, x, y) => A.gy(x, y - 10);
// 마법이 휘감긴 화살 (둘레를 그림 n개가 휘돎) — o.end(x, y) · o.hit(t, x, y)
function wound(A, K, pr, key, o = {}) {
  const n = o.n ?? 2, ss = [];
  for (let i = 0; i < n; i++) ss.push(U.spr(A.sc, key, pr.x, pr.y, { depth: 27, scale: o.scale ?? 0.8 }));
  return U.ride(A, K, pr, { el: o.el, once: o.once ?? !0, frame: (R) => { const T = A.sc.time.now / 1000; M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.7); ss.forEach((s, i) => s.setPosition(R.x + Math.cos(T * 18 + (i * PI * 2) / n) * 9, R.y + Math.sin(T * 18 + (i * PI * 2) / n) * 6)); o.frame?.(R); }, hit: (t, x, y) => o.hit?.(t, x, y), end: (x, y) => { ss.forEach((s) => s.destroy()); o.end?.(x, y); } });
}
// 그 마법의 폭풍: (x, y)를 중심으로 그림 n개가 회오리처럼 휘돌며 둘레를 치다가 바깥으로 흩뿌려짐(o.fling(x, y, ang))
function storm(A, x, y, key, o = {}) {
  const n = o.n ?? 6, ss = [], dur = o.dur ?? 1.4;
  for (let i = 0; i < n; i++) ss.push(U.spr(A.sc, key, x, y, { depth: 27, scale: o.scale ?? 0.8 }));
  let age = 0, k = 0;
  A.K.ent({ dur: dur + 0.1, upd: (e, dt) => {
    age += dt;
    const T = age * 9, R = 10 + Math.min(1, age * 2) * (o.R ?? 34);
    ss.forEach((s, i) => { const a = T + (i * PI * 2) / n, h = ((i % 3) / 2) * 50; s.setPosition(x + Math.cos(a) * R * (0.6 + (i % 3) * 0.2), y - h + Math.sin(a) * 6); });
    if ((k -= dt) <= 0) { k = 0.25; A.K.trect(x - R, x + R, y - 60, y + 6).forEach((t) => A.hit(t, o.m ?? N.tick * 2, { el: o.el, st: o.st, kb: 0 })); o.tick?.(x, y, R); }
  }, end: () => ss.forEach((s, i) => { const a = (i / n) * PI * 2; o.fling?.(s.x, s.y, a); s.destroy(); }) });
}
// 특수 화살 두 발: 첫 화살 = first(pr) · 마지막 화살이 박힌 자리 = last(x, y)
function pair(A, K, c, o) { (c.prs ?? []).forEach((pr, i) => { if (!pr || pr._wzI === c) return; pr._wzI = c; i === 0 ? o.first?.(pr) : U.ride(A, K, pr, { el: o.el, frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 1), hit: (t, x) => o.last(x, gy(t) - 20), end: (x, y) => o.last(x, ground(A, x, y + 20) - 20) }); }); }

export const B10 = {
  "B10+M01": {
    n: "불폭풍 깃",
    d: "화살 둘레를 작은 화염구 둘이 바람에 휘감겨 돌며 날아가고, 박힌 자리에서 터진다. 특수: 마지막 화살 자리에 회오리가 일며 화염구들이 회오리에 휘말려 빙빙 돌다가 사방으로 흩뿌려져 터진다",
    shot(A, K, C, pr) { wound(A, K, pr, U.orbKey(A.sc, "fire", 0), { el: "fire", end: (x, y) => M.pop(A, "fire", x, y, 1, N.md), hit: (t, x, y) => M.pop(A, "fire", x, y, 1, N.md) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "fire", first: (pr) => wound(A, K, pr, U.orbKey(A.sc, "fire", 0), { el: "fire", end: (x, y) => M.pop(A, "fire", x, y, 0, N.lt) }), last: (x, y) => storm(A, x, y, U.orbKey(A.sc, "fire", 1), { el: "fire", st: { burn: 1 }, fling: (sx, sy, a) => U.fly(A, { key: U.orbKey(A.sc, "fire", 0), x: sx, y: sy, ang: a, speed: 260, grav: 400, life: 0.6, r: 6, m: 0, el: "fire", trail: "fire", end: (px, py) => M.pop(A, "fire", px, py, 1, N.lt) }) }) }); } },
  },
  "B10+M02": {
    n: "불고리 폭풍 깃",
    d: "화살이 불꽃 고리를 두르고 바람을 타 날아가, 박힌 자리에서 고리가 굴러 나간다. 특수: 마지막 화살 자리의 회오리에 불꽃 고리들이 겹겹이 휘감겨 불기둥처럼 돌다가, 양쪽으로 굴러 나간다",
    shot(A, K, C, pr) { const o = { x: pr.x, y: pr.y }, e = M.flameRing(A, () => o, { n: 6, R: 10, dur: 1.4, m: N.tick, spd: 16 }); U.ride(A, K, pr, { el: "fire", frame: (R) => ((o.x = R.x), (o.y = R.y)), end: (x, y) => ((e.t = 0), M.rollRing(A, x, ground(A, x, y + 20), Math.sign(pr.vx) || fd(K), { n: 6, R: 12, dur: 1, m: N.tick })) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "fire", last: (x, y) => { [12, 22, 32].forEach((R, i) => M.flameRing(A, () => ({ x, y: y - i * 16 }), { n: 6 + i * 2, R, dur: 1.3, m: N.tick, spd: 10 - i * 2 })); A.later(1300, () => [-1, 1].forEach((d) => M.rollRing(A, x, ground(A, x, y + 20), d, { n: 7, R: 14, dur: 1.2, m: N.lt }))); } }); } },
  },
  "B10+M03": {
    n: "불바람 깃",
    d: "화살이 지나간 길로 불길이 바람에 실려 휘날리며 아래 땅에 불씨를 떨어뜨린다. 특수: 마지막 화살 자리에 불 회오리가 일어나 둘레로 불길을 뿜어 댄다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "fire", frame: (R, dt) => { A.puff("flame", R.x, R.y, 1, "fire"); M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6); (k -= dt) <= 0 && ((k = 0.1), A.pool(R.x, 8, 1, { m: N.tick, el: "fire", st: { burn: 1 }, y: ground(A, R.x, R.y + 30) - 4 })); } }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "fire", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.4, scale: 0.9, m: N.dot * 2, force: 900, lift: -120, fx: "flame", fxEl: "fire", st: { burn: 1 } }); for (let k = 0; k < 6; k++) A.later(k * 200, () => M.flame(A, () => ({ x, y: y + 10 }), k * 1.1, { n: 2, dur: 0.15, len: 50, m: N.tick })); } }); } },
  },
  "B10+M04": {
    n: "유성우 깃",
    d: "화살이 박힌 자리 위로 폭풍 구름이 일고, 그 속에서 작은 운석이 떨어진다. 특수: 마지막 화살 자리 위 하늘이 폭풍으로 뒤틀리며 운석들이 회오리를 따라 여러 개 쏟아진다",
    shot(A, K, C, pr) { const go = (x, y) => M.meteor(A, x, { s: 0, m: N.md, delay: 220, gy: ground(A, x, y + 20), h: 180, dx: rnd(-60, 60), poolT: 1 }); U.ride(A, K, pr, { el: "fire", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.7), hit: (t, x) => go(x, gy(t) - 10), end: go }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "fire", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.4, scale: 0.8, m: N.tick, force: 900, lift: -100 }); for (let k = 0; k < 4; k++) A.later(150 + k * 200, () => M.meteor(A, x + Math.cos(k * 1.7) * 30, { s: 1, m: N.md, delay: 0, gy: ground(A, x, y + 20), h: 200, dx: Math.cos(k * 1.7 + 1) * 80, speed: 800, warn: 0, pool: k === 3 ? 1 : 0 })); } }); } },
  },
  "B10+B05": {
    n: "심장 폭풍 깃",
    d: "화살 끝에 불꽃 심장이 꿰여 바람을 타고 날아가, 박힌 자리에서 고동치다 터진다. 특수: 마지막 화살 자리 회오리 한가운데에 큰 불꽃 심장이 떠올라, 고동칠 때마다 회오리를 따라 불 파동이 휘몰아친다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: ART.heart(A.sc, 0), el: "fire", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), end: (x, y) => M.heart(A, K, x, y, { s: 0, n: 3, every: 0.35, m: N.lt, R: 24 }), hit: (t, x, y) => M.heart(A, K, x, y, { s: 0, n: 3, every: 0.35, m: N.lt, R: 24 }) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "fire", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.4, scale: 0.8, m: N.tick, force: 900, lift: -100 }); M.heart(A, K, x, y - 20, { s: 2, n: 3, every: 0.4, m: N.md, R: 46 }); } }); } },
  },
  "B10+M05": {
    n: "눈보라 깃",
    d: "화살 둘레를 얼음 조각이 휘돌며 날아가 지나는 적을 할퀴고 얼린다. 특수: 마지막 화살 자리에 눈보라 회오리가 일어 얼음 조각들이 휘몰아치다가 사방으로 쏘아진다",
    shot(A, K, C, pr) { wound(A, K, pr, U.shardKey(A.sc), { el: "ice", n: 3, scale: 1, once: !1, hit: (t) => U.chill(t, 0.4, 1.6) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "ice", first: (pr) => wound(A, K, pr, U.shardKey(A.sc), { el: "ice", n: 3, scale: 1 }), last: (x, y) => storm(A, x, y, U.shardKey(A.sc), { n: 10, scale: 1, el: "ice", tick: (xx, yy, R) => A.K.trect(xx - R, xx + R, yy - 60, yy + 6).forEach((t) => U.chill(t, 0.5, 2)), fling: (sx, sy, a) => U.fly(A, { key: "fz_shard", x: sx, y: sy, ang: a, speed: 380, life: 0.4, r: 6, pierce: 2, m: N.lt, el: "ice", face: !0, trail: 0 }) }) }); } },
  },
  "B10+M06": {
    n: "서리 바람 깃",
    d: "화살이 지나간 아래 땅에 서리 바람이 쓸고 가 얼음 가시가 줄지어 돋는다. 특수: 마지막 화살 자리의 회오리가 서리를 휘감아, 회오리 둘레 땅이 넓게 얼고 얼음 가시가 빙 둘러 솟는다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "ice", frame: (R, dt) => { M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6); if ((k -= dt) > 0) return; k = 0.06; const g = ground(A, R.x, K.p.body.y); Math.abs(g - R.y) < 90 && (A.spikeAt(R.x, g, 6, !0), A.K.trect(R.x - 8, R.x + 8, g - 24, g + 4).forEach((t) => (A.hit(t, N.tick, { el: "ice", kb: 0 }), U.chill(t, 0.35, 1.6)))); } }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "ice", last: (x, y) => { const g = ground(A, x, y + 20); A.pool(x, 60, 3, { m: 0, el: "ice", fx: "shard", slow: 1, y: g - 4 }); for (let i = 0; i < 10; i++) A.later(i * 40, () => { const xx = x + Math.cos((i / 10) * PI * 2) * 50; A.spikeAt(xx, ground(A, xx, g), 14, !0); }); A.later(200, () => A.K.trect(x - 60, x + 60, g - 40, g + 4).forEach((t) => (A.hit(t, N.md, { el: "ice", up: 160 }), U.chill(t, 0.6, 2.4)))); } }); } },
  },
  "B10+M07": {
    n: "얼음 장벽 깃",
    d: "화살이 박힌 자리에 바람이 얼어붙어 빙벽이 솟는다. 특수: 마지막 화살 자리의 회오리 둘레에 빙벽 둘이 솟아 회오리를 가두고, 회오리가 다하면 두 벽이 함께 부서져 조각이 쏟아진다",
    shot(A, K, C, pr) { const d = Math.sign(pr.vx) || fd(K); U.ride(A, K, pr, { el: "ice", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => M.iceWall(A, K, tx(t) + d * 14, gy(t), { life: 3, rise: N.lt, cap: 4 }), end: (x, y) => M.iceWall(A, K, x, ground(A, x, y + 20), { life: 3, rise: N.lt, cap: 4 }) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "ice", last: (x, y) => { const g = ground(A, x, y + 20), ws = [-1, 1].map((d) => M.iceWall(A, K, x + d * 44, g, { life: 2.5, rise: N.md, cap: 8 })); A.later(1400, () => ws.forEach((W, i) => !W.dead && M.shatter(A, W, i ? -1 : 1, { shard: N.md, shards: 6 }))); } }); } },
  },
  "B10+M08": {
    n: "서리구 폭풍 깃",
    d: "화살 둘레를 서리 구슬 둘이 휘돌며 날아가 지나는 둘레를 얼린다. 특수: 마지막 화살 자리 회오리에 서리 구슬들이 휘말려 돌며 둘레를 얼리다가, 사방으로 굴러 나간다",
    shot(A, K, C, pr) { wound(A, K, pr, U.orbKey(A.sc, "ice", 0), { el: "ice", frame: (R) => U.every(K, "fo", 120) && A.K.tin(R.x, R.y, 24).forEach((t) => U.chill(t, 0.4, 1.6)) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "ice", last: (x, y) => storm(A, x, y, U.orbKey(A.sc, "ice", 1), { n: 5, el: "ice", tick: (xx, yy, R) => A.K.trect(xx - R, xx + R, yy - 60, yy + 6).forEach((t) => U.chill(t, 0.5, 2)), fling: (sx, sy, a) => M.frostOrb(A, sx, sy, Math.cos(a) >= 0 ? 0 : PI, { s: 0, speed: 120, life: 1, m: N.lt, R: 20, dm: N.tick }) }) }); } },
  },
  "B10+M09": {
    n: "뇌우 깃",
    d: "화살 둘레에 번개가 휘감겨 날아가며 지나는 적에게 번개를 튀긴다. 특수: 마지막 화살 자리에 뇌우 회오리가 일어 회오리 속에서 번개가 사방으로 쉴 새 없이 뻗는다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "lightning", frame: (R) => { M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6); if (!U.every(K, "lz", 70)) return; const a = A.sc.time.now / 40; A.bolt(R.x, R.y, R.x + Math.cos(a) * 12, R.y + Math.sin(a) * 12, "lightning", 1, 60); const t = A.K.near(R.x, R.y, 36, 1)[0]; t && (A.bolt(R.x, R.y, tx(t), ty(t), "lightning", 1, 80), A.hit(t, N.tick, { el: "lightning", kb: 0 })); } }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "lightning", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.4, scale: 0.9, m: N.tick, force: 900, lift: -100 }); for (let k = 0; k < 10; k++) A.later(k * 130, () => M.zapLine(A, x, y - rnd(0, 40), rnd(0, PI * 2), { len: 70, m: N.lt, w: 2 })); } }); } },
  },
  "B10+M10": {
    n: "벼락 폭풍 깃",
    d: "화살이 박힌 자리 위로 폭풍 구름이 끼어 벼락이 떨어진다. 특수: 마지막 화살 자리 위 하늘에 먹구름이 소용돌이치며, 회오리 둘레로 벼락이 연거푸 내리꽂힌다",
    shot(A, K, C, pr) { const go = (x, y) => M.thunder(A, x, { m: N.md, delay: 140, y: ground(A, x, y + 20), cloud: 1 }); U.ride(A, K, pr, { el: "lightning", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t, x) => go(x, gy(t) - 10), end: go }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "lightning", last: (x, y) => { const g = ground(A, x, y + 20); A.cloud(x, g - 130, 60, 1.6, { m: 0, el: "lightning", fx: "smoke" }); for (let k = 0; k < 5; k++) A.later(100 + k * 220, () => M.thunder(A, x + Math.cos(k * 2.2) * 40, { m: N.md, delay: 0, y: g, cloud: 0 })); } }); } },
  },
  "B10+M11": {
    n: "번개 소용돌이 깃",
    d: "화살에 맞은 적에서 번개가 바람을 타고 곁의 적들에게 휘어 튄다(셋까지). 특수: 마지막 화살 자리 회오리에 휘말린 적들끼리 번개로 이어져, 회오리가 돌 때마다 함께 지져진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "lightning", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t, x, y) => A.chain(x, y, 3, { el: "lightning", m: N.lt, r: 120 }) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "lightning", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.4, scale: 0.9, m: N.tick, force: 1100, lift: -120 }); for (let k = 0; k < 5; k++) A.later(150 + k * 250, () => { const ts = A.K.near(x, y, 90, 6); ts.forEach((t, i) => i && A.bolt(tx(ts[i - 1]), ty(ts[i - 1]), tx(t), ty(t), "lightning", 2, 160)); ts.forEach((t) => A.hit(t, N.lt, { el: "lightning", kb: 0 })); }); } }); } },
  },
  "B10+M12": {
    n: "뇌구 폭풍 깃",
    d: "화살 둘레를 번개 구슬 둘이 휘돌며 날아가, 박힌 자리에 구슬 하나가 떠서 잠시 지진다. 특수: 마지막 화살 자리 회오리에 번개 구슬들이 휘말려 돌며 둘레 적에게 번개를 튀기다가 흩어져 떠 있는다",
    shot(A, K, C, pr) { wound(A, K, pr, U.orbKey(A.sc, "lightning", 0), { el: "lightning", end: (x, y) => M.sparkOrb(A, x, y - 10, { s: 0, dur: 1.2, every: 0.3, m: N.tick * 1.5, r: 60 }) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "lightning", last: (x, y) => storm(A, x, y, U.orbKey(A.sc, "lightning", 1), { n: 4, el: "lightning", tick: (xx, yy, R) => { const t = A.K.near(xx, yy - 20, R + 30, 1)[0]; t && A.bolt(xx, yy - 20, tx(t), ty(t), "lightning", 2, 120); }, fling: (sx, sy, a) => M.sparkOrb(A, sx + Math.cos(a) * 20, sy, { s: 1, dur: 1.4, every: 0.3, m: N.tick * 1.5, r: 70 }) }) }); } },
  },
  "B10+M13": {
    n: "칼바람 깃",
    d: "화살 양옆에 바람 칼날 둘이 붙어 함께 날아가 화살보다 넓게 벤다. 특수: 마지막 화살 자리 회오리에서 바람 칼날들이 사방으로 휘몰아쳐 날아간다",
    shot(A, K, C, pr) { wound(A, K, pr, ART.windBlade(A.sc), { el: "wind", scale: 1, frame: (R) => U.every(K, "wb", 80) && A.K.tin(R.x, R.y, 18).forEach((t) => A.hit(t, N.tick * 1.5, { el: "wind", kb: 60 })) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "wind", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.2, scale: 0.9, m: N.tick, force: 1000, lift: -120 }); for (let k = 0; k < 8; k++) A.later(150 + k * 110, () => { const P = M.windBlade(A, x, y - rnd(0, 40), (k / 8) * PI * 2, { m: N.lt, speed: 380, life: 0.4, scale: 1.1 }); P.r = 10; }); } }); } },
  },
  "B10+M14": {
    n: "쌍회오리 깃",
    d: "화살이 박힌 자리에 작은 회오리가 일어 둘레 적을 빨아들인다. 특수: 첫 화살 자리와 마지막 화살 자리에 회오리가 하나씩 일어나 서로를 향해 다가가며 사이의 적을 휘말고, 만나는 순간 하나로 합쳐 크게 솟는다",
    shot(A, K, C, pr) { const go = (x) => A.tornado(x, { vx: 0, dur: 1, scale: 0.6, m: N.tick, force: 900, lift: -80 }); U.ride(A, K, pr, { el: "wind", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t, x) => go(x), end: go }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "wind", first: (pr) => U.ride(A, K, pr, { el: "wind", end: (x) => (c._x1 = x) }), last: (x) => { const a = c._x1 ?? x - fd(K) * 60, d = Math.sign(x - a) || 1, t = Math.max(0.3, Math.abs(x - a) / 2 / 120); A.tornado(a, { dir: d, vx: 120, dur: t, scale: 0.7, m: N.dot * 2, force: 1000, lift: -120 }); A.tornado(x, { dir: -d, vx: 120, dur: t, scale: 0.7, m: N.dot * 2, force: 1000, lift: -120 }); A.later(t * 1000, () => A.tornado((a + x) / 2, { vx: 0, dur: 1.2, scale: 1.2, m: N.dot * 2, force: 1300, lift: -240 })); } }); } },
  },
  "B10+M15": {
    n: "광풍 깃",
    d: "화살이 지나간 길로 광풍이 휘몰아쳐 양옆 적들을 날려 버린다. 특수: 마지막 화살 자리에서 회오리가 터지며 사방으로 광풍이 몰아쳐 둘레 적과 투사체를 모두 날린다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "wind", frame: (R) => { M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 1); U.every(K, "gs", 60) && A.K.tin(R.x, R.y, 30).forEach((t) => t.kind !== "boss" && ((t.body.vx += Math.sign(pr.vx) * 140), (t.body.vy = Math.min(t.body.vy, -160)))); } }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "wind", last: (x, y) => { A.later(500, () => { U.burst(A.sc, "wind", 2, x, y), A.spiral(x, y, 40, "wind"); for (const d of [-1, 1]) A.gust({ x, y: y + 10, dir: d, w: 120, m: N.md, kb: 700, up: 240 }); for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.hypot(pr.x - x, pr.y - y) < 120 && A.sc.projectiles.kill(pr); }); } }); } },
  },
  "B10+M16": {
    n: "용오름 깃",
    d: "화살이 박힌 자리에서 바람 기둥이 솟아 그 위 적을 띄운다. 특수: 마지막 화살 자리의 회오리가 하늘로 길게 치솟는 용오름이 되어 휘말린 적들을 높이 띄워 올린다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "wind", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.lt, up: 440, r: 22 }), end: (x, y) => A.updraft({ x, gy: ground(A, x, y + 20), self: 0, m: N.lt, up: 440, r: 22 }) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "wind", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.6, scale: 1, hgrow: 1.5, m: N.tick, force: 1100, lift: -420 }); A.later(300, () => A.updraft({ x, gy: ground(A, x, y + 20), self: 0, m: N.md, up: 680, r: 32 })); } }); } },
  },
  "B10+M17": {
    n: "모래폭풍 깃",
    d: "화살이 박힌 자리에서 흙과 돌 부스러기가 바람에 휘말려 솟구친다. 특수: 마지막 화살 자리에 모래폭풍 회오리가 일어 돌덩이들이 휘돌며 둘레를 치다가 사방으로 흩뿌려진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), end: (x, y) => { A.puff("rock", x, y, 6, "earth"); A.spiral(x, y, 16, "earth"); A.K.tin(x, y, 24).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 160 })); } }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "earth", last: (x, y) => storm(A, x, y, ART.boulder(A.sc), { n: 6, scale: 0.45, el: "earth", m: N.lt, tick: (xx, yy) => A.puff("smoke", xx + rnd(-30, 30), yy + rnd(-30, 10), 2, "earth"), fling: (sx, sy, a) => M.rockFly(A, sx, sy, a, { speed: 300, m: N.lt, mEnd: N.tick, grav: 600, scale: 0.45 }) }) }); } },
  },
  "B10+M18": {
    n: "가시 폭풍 깃",
    d: "화살이 박힌 자리 땅에서 돌가시가 솟는다. 특수: 마지막 화살 자리 회오리 둘레 땅에서 돌가시가 빙 둘러 차례로 솟아, 회오리에 휘말린 적을 찌른다",
    shot(A, K, C, pr) { const go = (x, g) => { A.spikeAt(x, g, 14); A.K.trect(x - 10, x + 10, g - 30, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 260 })); }; U.ride(A, K, pr, { el: "earth", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "earth", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.3, scale: 0.8, m: N.tick, force: 1000, lift: -100 }); const g = ground(A, x, y + 20); for (let i = 0; i < 10; i++) A.later(100 + i * 70, () => { const xx = x + Math.cos(i * 1.3) * (20 + i * 4); A.spikeAt(xx, ground(A, xx, g), 16); A.K.trect(xx - 10, xx + 10, g - 34, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 240 })); }); } }); } },
  },
  "B10+M19": {
    n: "땅 흔드는 폭풍 깃",
    d: "화살이 땅에 박히는 순간 땅이 울려 둘레 적이 튀어 오른다. 특수: 마지막 화살 자리의 회오리가 땅을 비틀어, 회오리 둘레로 땅이 소용돌이치듯 갈라진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), end: (x, y) => { const g = ground(A, x, y + 20); A.crack(x, g, 24, "earth"); A.K.trect(x - 24, x + 24, g - 36, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 220 })); } }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "earth", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.2, scale: 0.8, m: N.tick, force: 900, lift: -100 }); const g = ground(A, x, y + 20); A.later(300, () => { for (const d of [-1, 1]) M.fissure(A, x, g, d, { n: 4, m: N.md, gap: 18, shake: 5 }); }); } }); } },
  },
  "B10+M20": {
    n: "돌손 폭풍 깃",
    d: "화살에 맞은 적을 땅에서 솟은 돌손이 붙잡는다. 특수: 마지막 화살 자리 회오리에 휘말려 날아오른 적들을 땅에서 솟은 돌손들이 낚아채 땅에 메친다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => !(t._wzHd > U.now()) && ((t._wzHd = U.now() + 1500), A.hand(tx(t), { t, m: N.tick, grab: 0.8 })) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "earth", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1, scale: 0.9, m: N.tick, force: 1100, lift: -260 }); A.later(900, () => A.K.near(x, y, 100, 4).forEach((t, i) => A.later(i * 60, () => !t.dead && (t.kind !== "boss" && (t.body.vy = 500), A.hand(tx(t), { t, m: N.md, grab: 0.8, scale: 1.2 }))))); } }); } },
  },
  "B10+M21": {
    n: "독침 폭풍 깃",
    d: "날아가는 화살 둘레에서 바람에 흩날린 독침이 사방으로 뿌려진다. 특수: 마지막 화살 자리 회오리에 독침들이 휘말려 돌다가 사방으로 쏟아진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "poison", frame: (R) => { M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6); U.every(K, "pt", 80) && M.thorn(A, R.x, R.y, rnd(0, PI * 2), { m: N.tick, p: 1, speed: 260, life: 0.3 }); } }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "poison", last: (x, y) => storm(A, x, y, ART.thorn(A.sc), { n: 10, scale: 1, el: "poison", st: { poison: 1 }, fling: (sx, sy, a) => M.thorn(A, sx, sy, a, { m: N.lt, p: 2, speed: 380, life: 0.4 }) }) }); } },
  },
  "B10+M22": {
    n: "독폭풍 깃",
    d: "화살이 지나간 길에 바람에 실린 독 김이 길게 흩날린다. 특수: 마지막 화살 자리 회오리가 독안개를 빨아올려 독 회오리가 되고, 다하면 짙은 독구름이 넓게 퍼진다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "poison", frame: (R, dt) => (k -= dt) <= 0 && ((k = 0.1), A.cloud(R.x, R.y, 12, 1.4, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } })) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "poison", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.3, scale: 0.9, m: N.dot, force: 1000, lift: -100, fx: "smoke", fxEl: "poison", st: { poison: 1 } }); A.later(1300, () => A.cloud(x, y, 56, 3.5, { m: N.dot, el: "poison", st: { poison: 2 } })); } }); } },
  },
  "B10+M23": {
    n: "썩은 바람 깃",
    d: "화살에 맞은 상처가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 마지막 화살 자리 회오리에 파리 떼가 휘말려 회오리 둘레 적들에게 썩음을 흩뿌린다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "poison", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => M.rot(A, t, { p: 0.2 }) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "poison", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.3, scale: 0.9, m: N.tick, force: 1000, lift: -100, fx: "drop", fxEl: "poison" }); for (let k = 0; k < 4; k++) A.later(150 + k * 280, () => A.K.near(x, y, 90, 6).forEach((t) => M.rot(A, t, { p: 0.3 }))); } }); } },
  },
  "B10+M24": {
    n: "독비 깃",
    d: "화살이 박힌 자리 위로 바람이 독즙을 흩뿌려 독 웅덩이가 고인다. 특수: 마지막 화살 자리 회오리가 독즙을 빨아올렸다가 독비로 흩뿌려, 둘레 땅에 독 늪이 번진다",
    shot(A, K, C, pr) { const go = (x, g) => A.pool(x, 18, 2.5, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: g - 4 }); U.ride(A, K, pr, { el: "poison", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "poison", last: (x, y) => { const g = ground(A, x, y + 20); A.tornado(x, { vx: 0, dur: 1.2, scale: 0.9, m: N.tick, force: 900, lift: -100 }); for (let k = 0; k < 14; k++) A.later(200 + k * 60, () => { const xx = x + rnd(-60, 60); A.puff("drop", xx, g - 60, 2, "poison"); k % 4 === 0 && A.pool(xx, 18, 3.5, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: ground(A, xx, g) - 4 }); }); } }); } },
  },
  "B10+B04": {
    n: "역병 폭풍 깃",
    d: "화살에 역병 주머니가 매달려 바람을 타고 날아가, 박힌 자리에서 터진다. 특수: 마지막 화살 자리 회오리에 역병 주머니들이 휘말려 돌다가 사방으로 흩어져 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: ART.sack(A.sc), el: "poison", spinV: 10, frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), end: (x, y) => M.sackBurst(A, x, y, { m: N.md, r: 34, dur: 3 }), hit: (t, x, y) => M.sackBurst(A, x, y, { m: N.md, r: 34, dur: 3 }) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "poison", last: (x, y) => storm(A, x, y, ART.sack(A.sc), { n: 4, scale: 1, el: "poison", fling: (sx, sy, a) => M.sack(A, sx, sy, a, { speed: 200, grav: 500, m: N.lt, r: 30, dur: 2.5 }) }) }); } },
  },
  "B10+M25": {
    n: "빛 폭풍 깃",
    d: "화살이 바람을 두른 빛의 창이 되어 줄지어 선 적을 꿰뚫는다(죽지 않는 것에게 두 배). 특수: 마지막 화살 자리 회오리에서 빛의 창들이 휘돌다 사방으로 쏘아진다",
    shot(A, K, C, pr) { pr.pierce = Math.max(pr.pierce, 3); U.ride(A, K, pr, { key: ART.lightLance(A.sc), el: "light", hide: 1, face: 1, once: !1, frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => A.hit(t, N.lt, { el: "light", undead: 2, kb: 0 }) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "light", last: (x, y) => storm(A, x, y, ART.lightLance(A.sc), { n: 6, scale: 0.8, el: "light", fling: (sx, sy, a) => M.lightLance(A, sx, sy, a, { m: N.md, speed: 560, life: 0.35 }) }) }); } },
  },
  "B10+M26": {
    n: "은총 바람 깃",
    d: "화살에 맞은 적에게서 빛 알갱이가 떨어져 바람을 타고 내게 날아와 체력을 채운다. 특수: 마지막 화살 자리 회오리에 휘말린 적들에게서 빛이 뽑혀 나와 바람을 타고 내게 몰려온다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "light", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => M.motes(A, tx(t), ty(t), 2, N.heal * 0.7) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "light", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.3, scale: 0.9, m: N.tick, force: 1000, lift: -100, fx: "star", fxEl: "light" }); for (let k = 0; k < 3; k++) A.later(200 + k * 350, () => A.K.near(x, y, 90, 6).forEach((t) => M.motes(A, tx(t), ty(t), 1, N.heal))); } }); } },
  },
  "B10+M27": {
    n: "번개빛 폭풍 깃",
    d: "화살이 박힌 자리에서 하얗게 번쩍여 둘레 적이 멈칫한다. 특수: 마지막 화살 자리 회오리 한가운데에서 빛이 번쩍이며 터져 둘레 적들이 눈이 먼다",
    shot(A, K, C, pr) { const go = (x, y) => { A.flash(x, y, 18, "light", 160); A.K.tin(x, y, 28).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.35 }, 0)); }; U.ride(A, K, pr, { el: "light", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t, x, y) => go(x, y), end: go }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "light", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1, scale: 0.9, m: N.tick, force: 1000, lift: -100 }); A.later(500, () => A.flashAll({ x, y, r: 110, stun: 1.3, m: N.md })); } }); } },
  },
  "B10+M28": {
    n: "빛기둥 폭풍 깃",
    d: "화살이 박힌 자리에 빛의 표식이 그려지고 한 박자 뒤 빛기둥이 내리꽂힌다. 특수: 마지막 화살 자리 회오리 둘레로 빛기둥들이 빙 돌며 차례로 내리꽂힌다",
    shot(A, K, C, pr) { const go = (x, g) => A.pillar(x, { m: N.md, delay: 300, w: 9, gy: g }); U.ride(A, K, pr, { el: "light", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "light", last: (x, y) => { const g = ground(A, x, y + 20); A.tornado(x, { vx: 0, dur: 1.3, scale: 0.8, m: N.tick, force: 900, lift: -100 }); for (let k = 0; k < 6; k++) A.pillar(x + Math.cos(k * 1.05) * 46, { m: N.lt, delay: 120 + k * 110, w: 8, gy: g, warn: 0 }); } }); } },
  },
  "B10+M29": {
    n: "그림자 폭풍 깃",
    d: "화살이 그림자 구로 바뀌어 바람을 타고 휘어지며 가까운 적을 쫓는다. 특수: 마지막 화살 자리 회오리에 그림자 구들이 휘말려 돌다가 각자 적을 쫓아 흩어진다",
    shot(A, K, C, pr) { pr.sprite?.setAlpha?.(0); M.shadowBall(A, pr.x, pr.y, Math.atan2(pr.vy, pr.vx), { s: 0, speed: 360, life: 1, m: N.md, home: 5 }); pr.life = 0.01; },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "dark", last: (x, y) => storm(A, x, y, U.orbKey(A.sc, "dark", 1), { n: 4, el: "dark", fling: (sx, sy, a) => M.shadowBall(A, sx, sy, a, { s: 1, speed: 200, m: N.md, home: 5 }) }) }); } },
  },
  "B10+M30": {
    n: "넋 폭풍 깃",
    d: "화살에 맞은 적의 넋이 빠져나와 바람을 타고 내게 날아와 체력을 채운다. 특수: 마지막 화살 자리 회오리가 둘레 적들의 넋을 빨아들여 휘돌리다가 내게 보낸다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => M.souls(A, t, 1, N.heal * 0.7) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "dark", last: (x, y) => { A.tornado(x, { vx: 0, dur: 1.3, scale: 0.9, m: N.tick, force: 1000, lift: -100, fx: "wisp", fxEl: "dark" }); A.later(700, () => A.K.near(x, y, 100, 6).forEach((t) => (A.hit(t, N.lt, { el: "dark", stag: 0.5 }), M.souls(A, t, 2, N.heal)))); } }); } },
  },
  "B10+M31": {
    n: "저주 바람 깃",
    d: "화살에 맞은 적의 머리 위에 저주 낙인이 새겨진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 마지막 화살 자리 회오리에 휘말린 적들에게 낙인이 회오리가 돌 때마다 한 겹씩 새겨지고, 회오리가 다하면 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => M.brand(A, t, 1) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "dark", last: (x, y) => { const ts = new Set(); A.tornado(x, { vx: 0, dur: 1.3, scale: 0.9, m: N.tick, force: 1000, lift: -100 }); for (let k = 0; k < 3; k++) A.later(150 + k * 350, () => A.K.near(x, y, 90, 6).forEach((t) => (ts.add(t), M.brand(A, t, 1)))); A.later(1400, () => [...ts].forEach((t, i) => A.later(i * 60, () => !t.dead && M.brandPop(A, t, N.md)))); } }); } },
  },
  "B10+M32": {
    n: "어둠 폭풍 깃",
    d: "화살이 박힌 자리 땅에서 그림자 손이 솟아 그 위 적을 붙잡는다. 특수: 마지막 화살 자리의 회오리가 검게 물들어 어둠의 점이 되고, 둘레를 빨아들이다 터진다",
    shot(A, K, C, pr) { const go = (x, g) => { const t = A.K.trect(x - 16, x + 16, g - 40, g + 4)[0]; t ? M.shadowHand(A, t, { m: N.lt, hold: 0.5 }) : A.puff("wisp", x, g, 4, "dark"); }; U.ride(A, K, pr, { el: "dark", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { tick(A, K, c) { pair(A, K, c, { el: "dark", last: (x, y) => A.vortex(x, y, { r: 120, dur: 1.4, m: N.tick, every: 0.35, force: 1000, boom: 48, bm: N.md }) }); } },
  },
};
