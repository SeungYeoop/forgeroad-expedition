// 무기+마법 조합책: 지팡이(W14) 줄 — 마력탄 쏘기 · 특수 「마나 집중」(지팡이를 땅에 꽂아 룬 원을 새김 — 원이 맥박칠 때마다 원 안을 친다)
//   지팡이 = 마법을 불러내는 도구 — 마력탄이 날아가 그 마법으로 피어나고, 꽂은 룬 원이 그 마법의 마법진이 되어 맥박마다 마법이 솟는다
//   특수: ph 1(0.25초)에 c.circle = { x, y, R(62), alive, k(맥박 수) } — 엔티티로 따라가며 맥박(k가 늘 때)마다 그 마법
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, rnd } = U;
const ground = (A, x, y) => A.gy(x, y - 10);
// 룬 원 따라가기: o.plant(x, y, R)(꽂은 순간) · o.pulse(x, y, R, k) · o.tick(x, y, R, dt) · o.end(x, y, R)
function rune(A, K, c, o) {
  const C = c.circle;
  if (!C) return;
  o.plant?.(C.x, C.y, C.R);
  let k = 0;
  A.K.ent({ dur: 8, upd: (e, dt) => {
    if (!C.alive) return void ((e.t = 0), o.end?.(C.x, C.y, C.R));
    o.tick?.(C.x, C.y, C.R, dt);
    while (C.k > k) k++, o.pulse?.(C.x, C.y, C.R, k);
  } });
}
const inR = (A, x, y, R) => A.K.trect(x - R, x + R, y - 40, y + 6);
const plant = (ph) => ph === 1;
// 원 안 아무 자리
const spot = (x, R) => x + rnd(-R, R) * 0.8;

export const W14 = {
  "W14+M01": {
    n: "화구 지팡이",
    d: "마력탄이 날아가며 점점 부풀어 화염구가 되고, 닿은 자리에서 터진다. 특수: 꽂은 룬 원이 불의 마법진이 되어, 맥박칠 때마다 원 안에서 화염구가 솟아올라 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: U.orbKey(A.sc, "fire", 0), el: "fire", hide: 1, frame: (R) => { const k = Math.min(2, Math.floor((R.age = (R.age ?? 0) + 0.016) * 4)); R._k !== k && ((R._k = k), R.s.setTexture(U.orbKey(A.sc, "fire", k))); }, hit: (t, x, y, R) => M.pop(A, "fire", x, y, R._k ?? 1, N.md), end: (x, y, R) => M.pop(A, "fire", x, y, R._k ?? 1, N.md) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R) => { for (let i = 0; i < 2; i++) { const xx = spot(x, R); U.fly(A, { key: U.orbKey(A.sc, "fire", 1), x: xx, y: y - 2, vx: 0, vy: -260, grav: 500, life: 0.6, r: 7, m: 0, el: "fire", trail: "fire", end: (px, py) => M.pop(A, "fire", px, py, 1, N.lt) }); } } }); } },
  },
  "W14+M02": {
    n: "불고리 지팡이",
    d: "마력탄이 불꽃 고리가 되어 굴러가듯 돌며 날아가고, 닿은 적의 몸에 감겨 태운다. 특수: 룬 원 둘레를 따라 불꽃 고리가 돌며 원 가장자리를 지키고, 맥박마다 원 안쪽으로 조여들며 태운다",
    shot(A, K, C, pr) { const o = { x: pr.x, y: pr.y }, e = M.flameRing(A, () => o, { n: 6, R: 10, dur: 1.5, m: N.tick, spd: 16 }); U.ride(A, K, pr, { el: "fire", hide: 1, frame: (R) => ((o.x = R.x), (o.y = R.y)), hit: (t) => (e.t = 0, M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 6, R: 13, dur: 1.4, m: N.tick, spd: 11 })), end: () => (e.t = 0) }); },
    sp: { ph(A, K, c, ph) { if (plant(ph)) { let e = null; rune(A, K, c, { plant: (x, y, R) => (e = M.flameRing(A, () => ({ x, y: y - 10 }), { n: 16, R: R * 0.95, dur: 6, m: N.tick, spd: 3 })), pulse: (x, y, R) => M.flameRing(A, () => ({ x, y: y - 10 }), { n: 10, R: R * 0.5, dur: 0.5, m: N.lt, spd: 8 }), end: () => e && (e.t = 0) }); } } },
  },
  "W14+M03": {
    n: "불길 지팡이",
    d: "지팡이 끝에서 마력탄 대신 불길이 길게 뿜어져 나간다. 특수: 룬 원 가운데에 꽂힌 지팡이에서 불길이 맥박마다 사방으로 뿜어져 원 안을 휩쓴다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.flame(A, () => ({ x, y }), a, { n: 6, dur: 0.25, len: 90, m: N.tick * 1.5 }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R, k) => { for (let i = 0; i < 4; i++) M.flame(A, () => ({ x, y: y - 20 }), k * 0.4 + (i * PI) / 2, { n: 3, dur: 0.2, len: R, m: N.tick }); } }); } },
  },
  "W14+M04": {
    n: "별 부르는 지팡이",
    d: "마력탄이 닿은 자리에 마법진이 그려지고, 한 박자 뒤 하늘에서 운석이 그 자리로 떨어진다. 특수: 룬 원 위 하늘이 열려, 맥박마다 원 안으로 운석이 하나씩 떨어진다",
    shot(A, K, C, pr) { const go = (x, y) => (A.img("vt_sigil", x, ground(A, x, y + 20), { tint: 0xff8a24, alpha: 0.5, life: 1 }).setScale(0.5, 0.15), M.meteor(A, x, { s: 1, m: N.md, delay: 280, gy: ground(A, x, y + 20), h: 200, warn: 0, poolT: 1 })); U.ride(A, K, pr, { el: "fire", hit: (t, x, y) => go(x, gy(t) - 10), end: go }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y, R) => A.img("vt_sigil", x, y - 140, { tint: 0xff8a24, alpha: 0.4, life: 5 }).setScale(R / 16, R / 60), pulse: (x, y, R) => M.meteor(A, spot(x, R), { s: 1, m: N.md, delay: 0, gy: y, h: 160, dx: rnd(-40, 40), speed: 800, warn: 0, poolT: 1 }) }); } },
  },
  "W14+B05": {
    n: "심장 지팡이",
    d: "마력탄 속에서 불꽃 심장이 고동치며 날아가, 닿은 자리에 박혀 세 번 고동치다 터진다. 특수: 룬 원 한가운데에 큰 불꽃 심장이 떠오르고, 원이 맥박칠 때마다 함께 고동쳐 원 안을 불 파동으로 친다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: ART.heart(A.sc, 0), el: "fire", hide: 1, hit: (t, x, y) => M.heart(A, K, x, y, { s: 0, n: 3, every: 0.35, m: N.lt, R: 24 }), end: (x, y) => M.heart(A, K, x, y, { s: 0, n: 3, every: 0.35, m: N.lt, R: 24 }) }); },
    sp: { ph(A, K, c, ph) { if (plant(ph)) { let s = null; rune(A, K, c, { plant: (x, y) => (s = U.spr(A.sc, ART.heart(A.sc, 2), x, y - 30, { depth: 27 })), tick: (x, y) => s?.setPosition(x, y - 30 + Math.sin(A.sc.time.now / 200) * 3), pulse: (x, y, R) => { s && A.sc.tweens.add({ targets: s, scale: 1.4, duration: 80, yoyo: !0 }); A.nova(x, y - 20, R * 0.8, N.lt, { el: "fire", st: { burn: 1 }, snd: "thud" }); }, end: (x, y) => { s?.destroy(); M.pop(A, "fire", x, y - 30, 2, N.md); } }); } } },
  },
  "W14+M05": {
    n: "얼음 창 지팡이",
    d: "마력탄이 길게 늘어나 얼음 창이 되어 날아가며 줄지어 선 적을 꿰뚫는다. 특수: 룬 원 둘레에서 얼음 창들이 솟아 맥박마다 원 한가운데를 향해 일제히 쏘아진다",
    shot(A, K, C, pr) { pr.pierce = Math.max(pr.pierce, 3); U.ride(A, K, pr, { key: ART.iceLance(A.sc), el: "ice", hide: 1, face: 1, once: !1, hit: (t) => U.chill(t, 0.4, 1.8) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, sx = x + Math.cos(a) * R, sy = y - 16 + Math.sin(a) * 18; M.iceLance(A, sx, sy, Math.atan2(y - 16 - sy, x - sx), { m: N.lt, speed: 420, life: R / 420 }); } } }); } },
  },
  "W14+M06": {
    n: "서리 지팡이",
    d: "마력탄이 땅에 닿은 자리에서 서리가 퍼져 양쪽으로 서리 가시가 번진다. 특수: 룬 원 안 땅이 얼어붙고, 맥박마다 원 안에서 얼음 가시가 무리 지어 솟는다",
    shot(A, K, C, pr) { const go = (x, y) => [-1, 1].forEach((d) => M.frostWave(A, x, ground(A, x, y + 20), d, { n: 3, m: N.tick * 2, gap: 14 })); U.ride(A, K, pr, { el: "ice", hit: (t, x) => go(x, gy(t) - 10), end: go }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y, R) => A.pool(x, R, 5, { m: 0, el: "ice", fx: "shard", slow: 1, y: y - 4 }), pulse: (x, y, R) => { for (let i = 0; i < 5; i++) { const xx = spot(x, R); A.later(i * 30, () => A.spikeAt(xx, ground(A, xx, y), 12, !0)); } inR(A, x, y, R).forEach((t) => (A.hit(t, N.lt, { el: "ice", up: 140 }), U.chill(t, 0.5, 2))); } }); } },
  },
  "W14+M07": {
    n: "빙벽 지팡이",
    d: "마력탄이 닿은 자리(적에게 맞으면 그 적 뒤)에 빙벽이 솟는다. 특수: 룬 원 양 끝에 빙벽이 솟아 원을 감싸고, 맥박마다 벽에서 얼음 조각이 원 안으로 쏟아진다",
    shot(A, K, C, pr) { const d = Math.sign(pr.vx) || fd(K); U.ride(A, K, pr, { el: "ice", hit: (t) => M.iceWall(A, K, tx(t) + d * 14, gy(t), { life: 3, rise: N.lt, cap: 4 }), end: (x, y) => M.iceWall(A, K, x, ground(A, x, y + 20), { life: 3, rise: N.lt, cap: 4 }) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y, R) => [-1, 1].forEach((d) => M.iceWall(A, K, x + d * R, y, { life: 5, rise: N.md, cap: 8 })), pulse: (x, y, R) => { U.shardKey(A.sc); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) U.fly(A, { key: "fz_shard", x: x + d * R, y: y - 14 - i * 10, ang: d > 0 ? PI : 0, speed: 340, life: R / 340, r: 6, pierce: 2, m: N.lt, el: "ice", face: !0, trail: 0 }); } }); } },
  },
  "W14+M08": {
    n: "서리구 지팡이",
    d: "마력탄이 서리 구로 부풀어 천천히 날아가며 지나는 둘레를 얼리고, 끝에서 터진다. 특수: 룬 원 위에 서리 구가 떠올라 원을 따라 돌고, 맥박마다 원 안에 냉기를 쏟아 얼린다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.frostOrb(A, x, y, a, { s: 1, speed: 200, life: 1.2, m: N.md, R: 28, dm: N.tick }); },
    sp: { ph(A, K, c, ph) { if (plant(ph)) { let s = null; rune(A, K, c, { plant: (x, y) => (s = U.spr(A.sc, U.orbKey(A.sc, "ice", 2), x, y - 30, { depth: 27 })), tick: (x, y, R) => { const a = A.sc.time.now / 400; s?.setPosition(x + Math.cos(a) * R * 0.7, y - 24 + Math.sin(a) * 8); }, pulse: (x, y, R) => { s && A.nova(s.x, s.y, R * 0.7, N.lt, { el: "ice", snd: 0 }).forEach?.((t) => U.chill(t, 0.6, 2)); }, end: () => s?.destroy() }); } } },
  },
  "W14+M09": {
    n: "번개 지팡이",
    d: "지팡이 끝에서 마력탄 대신 번개 화살이 곧게 뻗어 줄 위의 적을 모두 지진다. 특수: 룬 원 가운데 꽂힌 지팡이에서 맥박마다 번개 화살이 사방으로 뻗는다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.zapLine(A, x, y, a, { len: 180, m: N.md, w: 3 }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R, k) => { for (let i = 0; i < 6; i++) M.zapLine(A, x, y - 24, k * 0.3 + (i / 6) * PI * 2, { len: R * 1.1, m: N.lt, w: 2 }); } }); } },
  },
  "W14+M10": {
    n: "벼락 지팡이",
    d: "마력탄이 닿은 자리로 하늘에서 벼락이 떨어진다. 특수: 룬 원 위로 먹구름이 끼고, 맥박마다 원 안의 적에게 벼락이 하나씩 내리꽂힌다",
    shot(A, K, C, pr) { const go = (x, y) => M.thunder(A, x, { m: N.md, delay: 100, y: ground(A, x, y + 20), cloud: 0 }); U.ride(A, K, pr, { el: "lightning", hit: (t, x) => go(x, gy(t) - 10), end: go }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y, R) => A.cloud(x, y - 120, R, 5, { m: 0, el: "lightning", fx: "smoke" }), pulse: (x, y, R) => { const t = inR(A, x, y, R)[0]; M.thunder(A, t ? tx(t) : spot(x, R), { m: N.md, delay: 0, y, cloud: 0, st: { stun: 0.3 } }); } }); } },
  },
  "W14+M11": {
    n: "번개 사슬 지팡이",
    d: "마력탄이 닿은 적에서 번개가 곁의 적들에게 꺾여 튄다(셋까지). 특수: 맥박마다 룬 원 안의 적들이 지팡이와 번개 사슬로 이어져 함께 지져진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "lightning", hit: (t, x, y) => A.chain(x, y, 3, { el: "lightning", m: N.lt, r: 110 }) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R) => { let px = x, py = y - 30; inR(A, x, y, R).forEach((t) => { A.bolt(px, py, tx(t), ty(t), "lightning", 2, 200); A.hit(t, N.lt, { el: "lightning", kb: 0 }); (px = tx(t)), (py = ty(t)); }); } }); } },
  },
  "W14+M12": {
    n: "뇌구 지팡이",
    d: "마력탄이 번개 구슬로 바뀌어 날아가며 지나는 적에게 번개를 튀기고, 끝자리에 떠서 잠시 지진다. 특수: 룬 원 위에 번개 구슬 셋이 떠서 원을 따라 돌며, 맥박마다 원 안 적들에게 번개를 튀긴다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: U.orbKey(A.sc, "lightning", 1), el: "lightning", hide: 1, frame: (R) => { if (!U.every(K, "lz", 100)) return; const t = A.K.near(R.x, R.y, 40, 1)[0]; t && (A.bolt(R.x, R.y, tx(t), ty(t), "lightning", 1, 80), A.hit(t, N.tick, { el: "lightning", kb: 0 })); }, end: (x, y) => M.sparkOrb(A, x, y, { s: 1, dur: 1.4, every: 0.3, m: N.tick * 1.5, r: 70 }) }); },
    sp: { ph(A, K, c, ph) { if (plant(ph)) { const ss = []; rune(A, K, c, { plant: (x, y) => { for (let i = 0; i < 3; i++) ss.push(U.spr(A.sc, U.orbKey(A.sc, "lightning", 1), x, y - 30, { depth: 27 })); }, tick: (x, y, R) => { const a = A.sc.time.now / 300; ss.forEach((s, i) => s.setPosition(x + Math.cos(a + i * 2.1) * R * 0.75, y - 26 + Math.sin(a + i * 2.1) * 8)); }, pulse: (x, y, R) => ss.forEach((s) => { const t = A.K.near(s.x, s.y, R, 1)[0]; t && (A.bolt(s.x, s.y, tx(t), ty(t), "lightning", 2, 140), A.hit(t, N.lt, { el: "lightning", kb: 0 })); }), end: () => ss.forEach((s) => s.destroy()) }); } } },
  },
  "W14+M13": {
    n: "바람 칼날 지팡이",
    d: "마력탄이 회전하는 바람 칼날로 바뀌어 날아가 줄지어 선 적을 벤다. 특수: 룬 원 안에서 바람 칼날들이 원을 따라 빙빙 돌며 원 안의 적을 계속 벤다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); const P = M.windBlade(A, x, y, a, { m: N.md, speed: 440, life: 0.55, scale: 1.3 }); P.r = 12, (P.o.face = !1), (P.o.spinV = 18); },
    sp: { ph(A, K, c, ph) { if (plant(ph)) { const ss = []; rune(A, K, c, { plant: (x, y) => { for (let i = 0; i < 3; i++) ss.push(U.spr(A.sc, ART.windBlade(A.sc), x, y - 20, { depth: 27, scale: 1.4 })); }, tick: (x, y, R) => { const a = A.sc.time.now / 140; ss.forEach((s, i) => { const aa = a + i * 2.1; s.setPosition(x + Math.cos(aa) * R * 0.8, y - 18 + Math.sin(aa) * 10).setRotation(aa + PI / 2); M.windStreak(A, s.x, s.y, aa + PI / 2, 0.6); }); U.every(K, "wr", 150) && ss.forEach((s) => A.K.tin(s.x, s.y, 16).forEach((t) => A.hit(t, N.tick * 2, { el: "wind", kb: 40 }))); }, end: () => ss.forEach((s) => s.destroy()) }); } } },
  },
  "W14+M14": {
    n: "회오리 지팡이",
    d: "마력탄이 닿은 자리에서 작은 회오리가 일어 둘레 적을 빨아들인다. 특수: 룬 원 한가운데에 큰 회오리가 일어나 원 밖의 적까지 원 안으로 빨아들인다",
    shot(A, K, C, pr) { const go = (x) => A.tornado(x, { vx: 0, dur: 1, scale: 0.6, m: N.tick, force: 900, lift: -80 }); U.ride(A, K, pr, { el: "wind", hit: (t, x) => go(x), end: go }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x) => A.tornado(x, { vx: 0, dur: 2.6, scale: 1, m: N.dot * 2, force: 1300, lift: -160 }) }); } },
  },
  "W14+M15": {
    n: "돌풍 지팡이",
    d: "마력탄이 닿는 순간 공기가 터져 둘레 적을 사방으로 밀쳐 낸다. 특수: 맥박마다 룬 원 가운데에서 돌풍이 터져 원 안의 적과 투사체를 원 밖으로 날려 버린다",
    shot(A, K, C, pr) { const go = (x, y) => { A.spiral(x, y, 16, "wind"); for (const d of [-1, 1]) A.gust({ x, y: y + 6, dir: d, w: 50, m: N.tick, kb: 320, up: 100 }); }; U.ride(A, K, pr, { el: "wind", hit: (t, x, y) => go(x, y), end: go }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R) => { A.spiral(x, y - 20, R * 0.6, "wind"); for (const d of [-1, 1]) A.gust({ x, y: y - 14, dir: d, w: R, m: N.lt, kb: 480, up: 140 }); for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.abs(pr.x - x) < R && Math.abs(pr.y - y) < 60 && A.sc.projectiles.kill(pr); } }); } },
  },
  "W14+M16": {
    n: "솟바람 지팡이",
    d: "마력탄이 닿은 자리(적에게 맞으면 그 발밑)에서 바람 기둥이 솟아 적을 띄운다. 특수: 룬 원 안에서 맥박마다 바람 기둥이 솟아 적들을 띄우고, 원 안에 선 나는 바람을 타고 높이 뛸 수 있다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "wind", hit: (t) => A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.lt, up: 440, r: 22 }), end: (x, y) => A.updraft({ x, gy: ground(A, x, y + 20), self: 0, m: N.lt, up: 440, r: 22 }) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { tick: (x, y, R) => { Math.random() < 0.3 && M.windStreak(A, spot(x, R), y - rnd(0, 50), -PI / 2, 0.8); Math.abs(K.p.cx - x) < R && !K.p.body.onGround && K.p.body.vy > 0 && (K.p.body.vy *= 0.9); }, pulse: (x, y, R) => A.updraft({ x: spot(x, R * 0.6), gy: y, self: 0, m: N.lt, up: 480, r: 28 }) }); } },
  },
  "W14+M17": {
    n: "바위 지팡이",
    d: "마력탄이 무거운 돌덩이가 되어 포물선을 그리며 날아가, 떨어진 자리에서 부서진다. 특수: 맥박마다 룬 원 안 땅에서 바위가 튀어 올라 둘레 적을 친다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.rockFly(A, x, y, a - fd(K) * 0.2, { speed: 360, m: N.md, grav: 600, scale: 0.7 }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R) => { const xx = spot(x, R); A.puff("rock", xx, y, 6, "earth"); M.rockFly(A, xx, y - 8, -PI / 2 + rnd(-0.4, 0.4), { speed: 300, m: N.lt, mEnd: N.lt, grav: 800, scale: 0.7 }); A.K.trect(xx - 18, xx + 18, y - 34, y + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 300 })); } }); } },
  },
  "W14+M18": {
    n: "가시 지팡이",
    d: "마력탄이 닿은 자리 땅에서 돌가시가 솟는다. 특수: 룬 원 가장자리를 따라 돌가시가 빙 둘러 솟아 울타리가 되고, 맥박마다 원 안 땅에서 가시가 찌른다",
    shot(A, K, C, pr) { const go = (x, g) => { A.spikeAt(x, g, 16); A.K.trect(x - 10, x + 10, g - 30, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 280 })); }; U.ride(A, K, pr, { el: "earth", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y, R) => { for (const d of [-1, 1]) for (let i = 0; i < 3; i++) A.spikeAt(x + d * (R - i * 6), ground(A, x + d * (R - i * 6), y), 22 - i * 4); }, pulse: (x, y, R) => { const xx = spot(x, R); A.spikeAt(xx, ground(A, xx, y), 18); A.K.trect(xx - 12, xx + 12, y - 34, y + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 280 })); } }); } },
  },
  "W14+M19": {
    n: "땅 울리는 지팡이",
    d: "마력탄이 닿은 자리 땅이 울려 둘레 적이 튀어 오른다. 특수: 지팡이를 꽂은 자리에서 땅이 울리고, 맥박마다 룬 원 안 땅 전체가 들썩여 적들이 튀어 오른다",
    shot(A, K, C, pr) { const go = (x, g) => { A.crack(x, g, 30, "earth"); A.K.trect(x - 30, x + 30, g - 40, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 240 })); }; U.ride(A, K, pr, { el: "earth", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y) => A.crack(x, y, 60, "earth"), pulse: (x, y, R) => { A.shake(3); for (let i = 0; i < 4; i++) A.puff("rock", spot(x, R), y, 3, "earth"); inR(A, x, y, R).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 280 })); } }); } },
  },
  "W14+M20": {
    n: "돌손 지팡이",
    d: "마력탄에 맞은 적을 땅에서 솟은 돌손이 붙잡아 묶어 둔다. 특수: 맥박마다 룬 원 안 땅에서 돌손이 솟아 원 안의 적을 하나씩 움켜쥔다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", hit: (t) => !(t._wzHd > U.now()) && ((t._wzHd = U.now() + 1500), A.hand(tx(t), { t, m: N.tick, grab: 0.9 })) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R, k) => { const ts = inR(A, x, y, R), t = ts[k % Math.max(1, ts.length)]; t ? A.hand(tx(t), { t, m: N.lt, grab: 0.8 }) : A.hand(spot(x, R), { m: N.lt, grab: 0.8, y }); } }); } },
  },
  "W14+M21": {
    n: "독침 지팡이",
    d: "마력탄이 닿는 순간 터지며 독침이 사방으로 흩뿌려진다. 특수: 룬 원 가운데에 꽂힌 지팡이에서 맥박마다 독침이 빙 둘러 쏘아진다",
    shot(A, K, C, pr) { const go = (x, y) => { for (let i = 0; i < 6; i++) M.thorn(A, x, y - 4, -PI + (i / 5) * PI, { m: N.tick * 1.5, p: 1, speed: 320, life: 0.3 }); }; U.ride(A, K, pr, { el: "poison", hit: (t, x, y) => go(x, y), end: go }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R, k) => { for (let i = 0; i < 8; i++) M.thorn(A, x, y - 24, k * 0.2 + (i / 8) * PI * 2, { m: N.lt, p: 1, speed: 340, life: R / 340 }); } }); } },
  },
  "W14+M22": {
    n: "독구름 지팡이",
    d: "마력탄이 닿은 자리에서 독구름이 피어오른다. 특수: 룬 원 안을 짙은 독안개가 가득 채우고, 맥박마다 안개가 짙어져 원 안의 적을 중독시킨다",
    shot(A, K, C, pr) { const go = (x, y) => A.cloud(x, y, 24, 2.4, { m: N.tick * 0.6, el: "poison", st: { poison: 1 } }); U.ride(A, K, pr, { el: "poison", hit: (t, x, y) => go(x, y), end: go }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y, R) => A.cloud(x, y - 18, R, 5, { m: N.dot * 0.6, el: "poison", st: { poison: 1 } }), pulse: (x, y, R) => { for (let i = 0; i < 6; i++) A.puff("smoke", spot(x, R), y - rnd(4, 30), 2, "poison"); inR(A, x, y, R).forEach((t) => A.st(t, { poison: 1 })); } }); } },
  },
  "W14+M23": {
    n: "부패 지팡이",
    d: "마력탄에 맞은 적이 썩어 파리가 꼬이고 방어가 깎인다. 특수: 룬 원 안의 땅이 검게 썩어 들고, 맥박마다 원 안의 적들에게 파리 떼가 몰려들어 썩음이 깊어진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "poison", hit: (t) => M.rot(A, t, { p: 0.2 }) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y, R) => A.pool(x, R, 5, { m: 0, el: "poison", fx: "drop", y: y - 4 }), pulse: (x, y, R) => inR(A, x, y, R).forEach((t) => (M.rot(A, t, { p: 0.3 }), A.puff("drop", tx(t), ty(t), 3, "poison"))) }); } },
  },
  "W14+M24": {
    n: "독 늪 지팡이",
    d: "마력탄이 닿은 자리에 독 웅덩이가 고인다. 특수: 룬 원이 통째로 독 늪이 되어, 맥박마다 늪이 부글거리며 원 안의 적을 끌어당기고 중독시킨다",
    shot(A, K, C, pr) { const go = (x, g) => A.pool(x, 18, 2.5, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: g - 4 }); U.ride(A, K, pr, { el: "poison", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y, R) => A.pool(x, R, 5, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: y - 4 }), pulse: (x, y, R) => inR(A, x, y, R).forEach((t) => (t.kind !== "boss" && (t.body.vx += Math.sign(x - tx(t)) * 120), A.st(t, { poison: 1 }), A.puff("bubble", tx(t), gy(t) - 2, 3, "poison"))) }); } },
  },
  "W14+B04": {
    n: "주머니 지팡이",
    d: "마력탄이 역병 주머니로 바뀌어 포물선을 그리며 날아가 떨어진 자리에서 터진다. 특수: 맥박마다 룬 원 위 허공에서 역병 주머니가 하나씩 떨어져 원 안에서 터진다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.sack(A, x, y, a - fd(K) * 0.4, { speed: 320, m: N.md, r: 36, dur: 3 }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R) => U.fly(A, { key: ART.sack(A.sc), x: spot(x, R), y: y - 120, vx: 0, vy: 120, grav: 600, life: 1, r: 8, m: 0, el: "poison", spinV: 6, terrain: !0, trail: "poison", tick: (P) => P.y >= y - 8 && P.kill("land"), end: (px, py) => M.sackBurst(A, px, py, { m: N.lt, r: 30, dur: 2 }) }) }); } },
  },
  "W14+M25": {
    n: "빛 창 지팡이",
    d: "마력탄이 빛의 창으로 바뀌어 곧게 날아가 줄지어 선 적을 꿰뚫는다(죽지 않는 것에게 두 배). 특수: 룬 원 위 하늘에 빛의 창들이 늘어서 맥박마다 원 안으로 내리꽂힌다",
    shot(A, K, C, pr) { pr.pierce = Math.max(pr.pierce, 3); U.ride(A, K, pr, { key: ART.lightLance(A.sc), el: "light", hide: 1, face: 1, once: !1, hit: (t) => A.hit(t, N.lt, { el: "light", undead: 2, kb: 0 }) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R) => { for (let i = 0; i < 3; i++) A.later(i * 40, () => M.lightLance(A, spot(x, R), y - 150, PI / 2, { m: N.lt, speed: 900, life: 0.18 })); } }); } },
  },
  "W14+M26": {
    n: "치유 지팡이",
    d: "마력탄에 맞은 적에게서 빛 알갱이가 떨어져 나와 내게 날아와 체력을 채운다. 특수: 룬 원이 빛나는 성소가 되어, 원 안에 서 있으면 맥박마다 체력이 차고 원 안의 적에게서 빛을 거둔다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "light", hit: (t) => M.motes(A, tx(t), ty(t), 2, N.heal * 0.7) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { tick: (x, y, R) => Math.random() < 0.3 && A.puff("star", spot(x, R), y - rnd(0, 30), 1, "light"), pulse: (x, y, R) => { Math.abs(K.p.cx - x) < R && (A.healAmt(K.p.maxHp * N.heal * 2), A.puff("star", K.p.cx, K.p.cy, 4, "light")); inR(A, x, y, R).forEach((t) => (A.hit(t, N.tick * 2, { el: "light", undead: 2, kb: 0 }), M.motes(A, tx(t), ty(t), 1, N.heal * 0.5))); } }); } },
  },
  "W14+M27": {
    n: "섬광 지팡이",
    d: "마력탄이 닿는 순간 하얗게 번쩍여 둘레 적이 멈칫한다. 특수: 룬 원을 꽂는 순간 큰 섬광이 터져 둘레 적들이 눈이 멀고, 맥박마다 원 안에서 빛이 번쩍인다",
    shot(A, K, C, pr) { const go = (x, y) => { A.flash(x, y, 20, "light", 160); A.K.tin(x, y, 30).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0)); }; U.ride(A, K, pr, { el: "light", hit: (t, x, y) => go(x, y), end: go }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y, R) => A.flashAll({ x, y: y - 20, r: R * 1.6, stun: 1.2, m: N.md }), pulse: (x, y, R) => { const xx = spot(x, R); A.flash(xx, y - 20, 18, "light", 160); A.K.tin(xx, y - 20, 28).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.3 }, 0)); } }); } },
  },
  "W14+M28": {
    n: "심판 지팡이",
    d: "마력탄이 닿은 자리에 빛의 표식이 그려지고 한 박자 뒤 빛기둥이 내리꽂힌다. 특수: 맥박마다 룬 원 안의 적에게 빛기둥이 하나씩 내리꽂힌다",
    shot(A, K, C, pr) { const go = (x, g) => A.pillar(x, { m: N.md, delay: 300, w: 9, gy: g }); U.ride(A, K, pr, { el: "light", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y, R) => { const t = inR(A, x, y, R)[0]; A.pillar(t ? tx(t) : spot(x, R), { m: N.md, delay: 80, w: 10, gy: y, warn: 0 }); } }); } },
  },
  "W14+M29": {
    n: "그림자 구 지팡이",
    d: "마력탄이 그림자 구로 바뀌어 휘어지며 가까운 적을 쫓아간다. 특수: 룬 원 가운데에서 맥박마다 그림자 구가 하나씩 솟아 원 안팎의 적을 쫓아간다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.shadowBall(A, x, y, a, { s: 1, speed: 300, life: 1.4, m: N.md, home: 5 }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { pulse: (x, y) => M.shadowBall(A, x, y - 30, -PI / 2 + rnd(-0.6, 0.6), { s: 1, speed: 180, m: N.md, home: 5 }) }); } },
  },
  "W14+M30": {
    n: "흡혼 지팡이",
    d: "마력탄에 맞은 적의 넋이 빠져나와 내게 날아와 체력을 채운다. 특수: 맥박마다 룬 원 안 적들의 넋이 조금씩 빠져나와 꽂힌 지팡이로 빨려 들고, 원이 사라질 때 모은 넋이 내게 들어온다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", hit: (t) => M.souls(A, t, 1, N.heal * 0.7) }); },
    sp: { ph(A, K, c, ph) { if (plant(ph)) { let n = 0; rune(A, K, c, { pulse: (x, y, R) => inR(A, x, y, R).forEach((t) => { n++; A.hit(t, N.tick * 2, { el: "dark", kb: 0 }); const s = U.spr(A.sc, ART.soul(A.sc), tx(t), ty(t), { depth: 29 }); A.sc.tweens.add({ targets: s, x, y: y - 30, duration: 260, onComplete: () => s.destroy() }); }), end: (x, y) => { A.puff("wisp", x, y - 30, 10, "dark"); A.healAmt(K.p.maxHp * N.heal * Math.min(8, 1 + n * 0.5)); } }); } } },
  },
  "W14+M31": {
    n: "낙인 지팡이",
    d: "마력탄에 맞은 적의 머리 위에 저주 낙인이 두 겹 새겨진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 맥박마다 룬 원 안의 적들에게 낙인이 한 겹씩 새겨지고, 원이 사라지는 순간 모든 낙인이 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", hit: (t) => M.brand(A, t, 2) }); },
    sp: { ph(A, K, c, ph) { if (plant(ph)) { const ts = new Set(); rune(A, K, c, { pulse: (x, y, R) => inR(A, x, y, R).forEach((t) => (ts.add(t), M.brand(A, t, 1))), end: () => [...ts].forEach((t, i) => A.later(i * 50, () => !t.dead && M.brandPop(A, t, N.md))) }); } } },
  },
  "W14+M32": {
    n: "어둠손 지팡이",
    d: "마력탄이 닿은 자리 땅에서 그림자 손이 솟아 그 위 적을 붙잡는다. 특수: 룬 원 한가운데에 어둠의 점이 생겨 둘레를 빨아들이고, 맥박마다 원 안 땅에서 그림자 손이 솟는다",
    shot(A, K, C, pr) { const go = (x, g) => { const t = A.K.trect(x - 18, x + 18, g - 40, g + 4)[0]; t ? M.shadowHand(A, t, { m: N.lt, hold: 0.6 }) : A.puff("wisp", x, g, 4, "dark"); }; U.ride(A, K, pr, { el: "dark", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { ph(A, K, c, ph) { plant(ph) && rune(A, K, c, { plant: (x, y) => A.vortex(x, y - 24, { r: 100, dur: 2.6, m: N.tick, every: 0.4, force: 700, boom: 44, bm: N.md }), pulse: (x, y, R) => { const t = inR(A, x, y, R)[0]; t && M.shadowHand(A, t, { m: N.lt, hold: 0.5 }); } }); } },
  },
};
