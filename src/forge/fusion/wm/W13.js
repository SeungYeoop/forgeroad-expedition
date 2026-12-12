// 무기+마법 조합책: 차크람(W13) 줄 — 곧게 던져 돌아오게 하기 · 특수 「벽에 튕기는 투척」(벽 · 바닥에서 네 번 튕기며 베고 손으로 돌아옴)
//   차크람 = 도는 날 둘레에 마법을 감아 던진다 — 지나간 길에 흩뿌리고, 튕길 때마다 그 자리에서 터뜨리고, 돌아올 때 모아 온다
//   좌클릭: shot(pr) — 날아가는 차크람(투사체)에 U.ride · 특수: c.ck = { x, y, n(튕긴 수), back(돌아오는 중), alive } 를 엔티티로 따라감
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, fd, rnd } = U;
const ground = (A, x, y) => A.gy(x, y - 10);
// 특수 차크람 따라가기: o.trail(x, y, dt) · o.bounce(x, y, n) · o.back(x, y) · o.home(x, y)(손에 돌아옴)
function track(A, K, c, o) {
  const ck = c.ck;
  if (!ck) return;
  let n = 0, back = !1, k = 0;
  A.K.ent({ dur: 3, upd: (e, dt) => {
    if (!ck.alive) return void ((e.t = 0), o.home?.(K.p.cx, K.p.body.y - 18));
    o.trail && (k -= dt) <= 0 && ((k = o.every ?? 0.05), o.trail(ck.x, ck.y, dt, back));
    while (ck.n > n) n++, o.bounce?.(ck.x, ck.y, n);
    ck.back && !back && ((back = !0), o.back?.(ck.x, ck.y, n));
  } });
}
// 차크람 둘레를 도는 마법 (좌클릭 ride용 그림 여럿)
function orbit(A, K, pr, key, n, r, o = {}) {
  const ss = [];
  for (let i = 0; i < n; i++) ss.push(U.spr(A.sc, key, pr.x, pr.y, { depth: 27, scale: o.scale }));
  return U.ride(A, K, pr, { el: o.el, frame: (R, dt) => { const T = A.sc.time.now / 1000; ss.forEach((s, i) => s.setPosition(R.x + Math.cos(T * 14 + (i * PI * 2) / n) * r, R.y + Math.sin(T * 14 + (i * PI * 2) / n) * r)); o.frame?.(R, dt); }, hit: o.hit, end: (x, y, R) => { ss.forEach((s) => s.destroy()); o.end?.(x, y, R); }, once: !1 });
}

export const W13 = {
  "W13+M01": {
    n: "불바퀴 차크람",
    d: "도는 차크람 둘레를 작은 화염구 둘이 맴돌며 날아가, 닿는 적을 태우고 끝에서 터진다. 특수: 벽에 튕길 때마다 그 자리에서 화염구가 터지고, 손으로 돌아오는 길에 불꽃이 흩날린다",
    shot(A, K, C, pr) { orbit(A, K, pr, U.orbKey(A.sc, "fire", 0), 2, 9, { el: "fire", hit: (t, x, y) => A.area(x, y, 16, N.tick * 2, { el: "fire", st: { burn: 1 } }), end: (x, y) => M.pop(A, "fire", x, y, 1, N.lt) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y, n) => M.pop(A, "fire", x, y, n >= 4 ? 2 : 1, n >= 4 ? N.big : N.md), trail: (x, y, dt, b) => b && A.puff("flame", x, y, 2, "fire") }); } },
  },
  "W13+M02": {
    n: "불고리 차크람",
    d: "차크람이 불꽃 고리를 두른 채 돌며 날아가, 지나는 적을 고리가 핥고 지나간다. 특수: 벽에 튕길 때마다 그 자리에 불꽃 고리가 떨어져 바닥을 굴러가고, 마지막 튕김에선 큰 고리가 남는다",
    shot(A, K, C, pr) { const o = { x: pr.x, y: pr.y }, e = M.flameRing(A, () => o, { n: 7, R: 13, dur: 2, m: N.tick, spd: 14 }); U.ride(A, K, pr, { el: "fire", once: !1, frame: (R) => ((o.x = R.x), (o.y = R.y)), end: () => (e.t = 0) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y, n) => (n >= 4 ? M.flameRing(A, () => ({ x, y }), { n: 12, R: 26, dur: 2.4, m: N.lt, spd: 8 }) : M.rollRing(A, x, ground(A, x, y + 20), rnd(0, 1) < 0.5 ? -1 : 1, { n: 6, R: 13, dur: 1.2, m: N.lt, speed: 170 })) }); } },
  },
  "W13+M03": {
    n: "불꽃 바람개비 차크람",
    d: "도는 차크람에서 불길이 바람개비처럼 사방으로 뿜어지며 날아간다. 특수: 튕기는 동안 내내 차크람이 불길을 사방으로 내뿜고, 튕긴 자리마다 불이 붙어 탄다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "fire", once: !1, frame: (R) => { if (!U.every(K, "fw", 60)) return; const a = A.sc.time.now / 40; M.flame(A, () => ({ x: R.x, y: R.y }), a, { n: 1, dur: 0.05, len: 26, m: N.tick }); M.flame(A, () => ({ x: R.x, y: R.y }), a + PI, { n: 1, dur: 0.05, len: 26, m: N.tick }); } }); },
    sp: { start(A, K, c) { track(A, K, c, { every: 0.07, trail: (x, y) => { const a = A.sc.time.now / 40; for (let i = 0; i < 3; i++) M.flame(A, () => ({ x, y }), a + (i * PI * 2) / 3, { n: 1, dur: 0.05, len: 30, m: N.tick }); }, bounce: (x, y) => A.pool(x, 16, 2, { m: N.tick, el: "fire", st: { burn: 1 }, y: ground(A, x, y + 20) - 4 }) }); } },
  },
  "W13+M04": {
    n: "별똥 차크람",
    d: "차크람이 날아간 끝자리에 표식이 남고, 돌아오는 순간 그 자리로 작은 운석이 떨어진다. 특수: 벽에 튕긴 자리마다 표식이 남고, 차크람이 손에 돌아오는 순간 표식 자리들로 운석이 한꺼번에 쏟아진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "fire", end: (x, y) => M.meteor(A, x, { s: 0, m: N.md, delay: 150, gy: ground(A, x, y + 20), h: 180, poolT: 1 }) }); },
    sp: { start(A, K, c) { const at = []; track(A, K, c, { bounce: (x, y) => (at.push({ x, y }), A.img("vt_sigil", x, ground(A, x, y + 20), { tint: 0xff8a24, alpha: 0.5, life: 2 }).setScale(0.6, 0.2)), home: () => at.forEach((q, i) => M.meteor(A, q.x, { s: 1, m: N.md, delay: 100 + i * 120, gy: ground(A, q.x, q.y + 20), h: 220, warn: 0 })) }); } },
  },
  "W13+B05": {
    n: "심장 매단 차크람",
    d: "차크람 한가운데 불꽃 심장이 박혀 날아가며 고동칠 때마다 불 파동을 낸다. 특수: 튕길 때마다 심장이 고동쳐 튕긴 자리에 불 파동이 터지고, 네 번째 튕김에서 심장이 떨어져 나가 그 자리에서 크게 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: ART.heart(A.sc, 0), el: "fire", once: !1, frame: (R) => U.every(K, "hb", 300) && A.nova(R.x, R.y, 22, N.tick * 2, { el: "fire", snd: 0 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y, n) => (n >= 4 ? M.heart(A, K, x, y, { s: 2, n: 2, every: 0.3, m: N.md, R: 44 }) : A.nova(x, y, 34, N.lt, { el: "fire", st: { burn: 1 }, snd: "thud" })) }); } },
  },
  "W13+M05": {
    n: "얼음 날 차크람",
    d: "차크람 둘레에 얼음 칼날이 돋아 돌며 날아가, 닿는 적을 베고 얼린다. 특수: 벽에 튕길 때마다 튕긴 자리에서 얼음 창 셋이 튕겨 나간 쪽으로 부채꼴로 쏘아진다",
    shot(A, K, C, pr) { orbit(A, K, pr, U.shardKey(A.sc), 3, 8, { el: "ice", hit: (t) => U.chill(t, 0.4, 1.6) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { const a = Math.atan2(c.ck.vy ?? 0, c.ck.vx ?? 1); for (let i = -1; i <= 1; i++) M.iceLance(A, x, y, a + i * 0.35, { m: N.md, speed: 460, life: 0.35 }); } }); } },
  },
  "W13+M06": {
    n: "서리 바퀴 차크람",
    d: "차크람이 지나간 아래 땅에 서리가 깔려 얼음 가시가 돋는다. 특수: 벽 · 바닥에 튕길 때마다 그 자리에서 서리 물결이 양쪽으로 번진다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "ice", once: !1, frame: (R, dt) => { if ((k -= dt) > 0) return; k = 0.07; const g = ground(A, R.x, K.p.body.y); Math.abs(g - R.y) < 70 && (A.spikeAt(R.x, g, 6, !0), A.K.trect(R.x - 8, R.x + 8, g - 24, g + 4).forEach((t) => (A.hit(t, N.tick, { el: "ice", kb: 0 }), U.chill(t, 0.35, 1.6)))); } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { const g = ground(A, x, y + 30); Math.abs(g - y) < 60 ? [-1, 1].forEach((d) => M.frostWave(A, x, g, d, { n: 4, m: N.lt, gap: 16 })) : A.puff("shard", x, y, 10, "ice"); } }); } },
  },
  "W13+M07": {
    n: "빙벽 튕기는 차크람",
    d: "차크람이 날아가다 끝자리(벽에 닿으면 그 앞)에 빙벽을 세우고 돌아온다. 특수: 차크람이 튕긴 바닥마다 빙벽이 솟아, 차크람이 그 벽들 사이를 튕기며 갇힌 적들을 벤다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "ice", end: (x, y) => M.iceWall(A, K, x, ground(A, x, y + 20), { life: 3, rise: N.lt, cap: 4 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y, n) => n <= 3 && Math.abs(ground(A, x, y + 30) - y) < 60 && M.iceWall(A, K, x, ground(A, x, y + 30), { life: 3, rise: N.md, cap: 8 }) }); } },
  },
  "W13+M08": {
    n: "서리구 차크람",
    d: "차크람 한가운데 서리 구슬이 박혀 돌며 날아가, 지나는 둘레를 얼린다. 특수: 튕길 때마다 서리 구슬 하나가 떨어져 나가 그 자리에서 천천히 굴러가며 얼린다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: U.orbKey(A.sc, "ice", 0), el: "ice", once: !1, frame: (R) => U.every(K, "fz", 120) && A.K.tin(R.x, R.y, 24).forEach((t) => U.chill(t, 0.4, 1.6)) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => M.frostOrb(A, x, y, rnd(0, PI * 2), { s: 1, speed: 80, life: 1.4, m: N.lt, R: 30, dm: N.tick }) }); } },
  },
  "W13+M09": {
    n: "번개 바퀴 차크람",
    d: "도는 차크람에서 번개 줄기가 바퀴살처럼 뻗어 지나는 둘레 적을 지진다. 특수: 튕길 때마다 튕긴 자리에서 사방으로 번개가 터지고, 튕긴 자리끼리 번개로 이어진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "lightning", once: !1, frame: (R) => { if (!U.every(K, "sp", 60)) return; const a = A.sc.time.now / 50; for (let i = 0; i < 3; i++) A.bolt(R.x, R.y, R.x + Math.cos(a + i * 2.1) * 16, R.y + Math.sin(a + i * 2.1) * 16, "lightning", 1, 60); A.K.tin(R.x, R.y, 18).forEach((t) => A.hit(t, N.tick, { el: "lightning", kb: 0 })); } }); },
    sp: { start(A, K, c) { let p = null; track(A, K, c, { bounce: (x, y) => { for (let i = 0; i < 6; i++) M.zapLine(A, x, y, (i / 6) * PI * 2, { len: 40, m: N.lt, w: 1 }); p && (A.bolt(p.x, p.y, x, y, "lightning", 3, 300), A.K.tin((p.x + x) / 2, (p.y + y) / 2, 30).forEach((t) => A.hit(t, N.lt, { el: "lightning" }))); p = { x, y }; } }); } },
  },
  "W13+M10": {
    n: "피뢰 차크람",
    d: "차크람이 날아간 끝자리로 하늘에서 벼락이 떨어진다. 특수: 튕길 때마다 그 자리로 벼락이 내리꽂히고, 차크람이 손에 돌아오는 순간 내 앞에 큰 벼락이 친다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "lightning", end: (x, y) => M.thunder(A, x, { m: N.md, delay: 60, y: ground(A, x, y + 20), cloud: 0 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => M.thunder(A, x, { m: N.md, delay: 0, y: ground(A, x, y + 20), cloud: 0 }), home: (x) => M.thunder(A, x + fd(K) * 40, { m: N.sp, delay: 0, y: K.p.body.y, cloud: 0, st: { stun: 0.5 } }) }); } },
  },
  "W13+M11": {
    n: "번개 튕기는 차크람",
    d: "차크람에 맞은 적에서 번개가 꺾여 곁의 적에게 튄다. 특수: 튕길 때마다 차크람이 번개로 바뀌어 가장 가까운 적들에게 차례로 튀었다가 다시 차크람으로 돌아온다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "lightning", once: !1, hit: (t, x, y) => A.chain(x, y, 1, { el: "lightning", m: N.lt, r: 90 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { let px = x, py = y; A.K.near(x, y, 120, 3).forEach((t, i) => A.later(i * 50, () => { A.bolt(px, py, tx(t), ty(t), "lightning", 2, 160); A.hit(t, N.md, { el: "lightning", st: { stun: 0.3 } }); (px = tx(t)), (py = ty(t)); })); } }); } },
  },
  "W13+M12": {
    n: "뇌구 남기는 차크람",
    d: "차크람이 날아간 끝자리에 번개 구슬을 떨어뜨려 두고 돌아온다 — 구슬이 떠서 둘레를 지진다. 특수: 튕길 때마다 그 자리에 번개 구슬이 하나씩 남아, 구슬들이 서로 번개로 이어진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: U.orbKey(A.sc, "lightning", 0), el: "lightning", end: (x, y) => M.sparkOrb(A, x, y, { s: 1, dur: 1.6, every: 0.3, m: N.tick * 1.5, r: 70 }) }); },
    sp: { start(A, K, c) { const at = []; track(A, K, c, { bounce: (x, y, n) => { if (n > 4) return; at.push({ x, y }); M.sparkOrb(A, x, y, { s: 1, dur: 2.2, every: 0.3, m: N.tick * 1.5, r: 70 }); } }); A.K.ent({ dur: 3, tk: 0, upd: (e, dt) => { if ((e.tk -= dt) > 0 || at.length < 2) return; e.tk = 0.16; for (let i = 1; i < at.length; i++) { A.bolt(at[i - 1].x, at[i - 1].y, at[i].x, at[i].y, "lightning", 1, 120); A.K.tin((at[i - 1].x + at[i].x) / 2, (at[i - 1].y + at[i].y) / 2, 22).forEach((t) => A.hit(t, N.tick, { el: "lightning", kb: 0 })); } } }); } },
  },
  "W13+M13": {
    n: "쌍날 바람 차크람",
    d: "차크람 양옆에 바람 칼날이 붙어 함께 돌며 날아가, 차크람보다 넓게 벤다. 특수: 튕길 때마다 튕긴 자리에서 바람 칼날 둘이 갈라져 양쪽으로 날아간다",
    shot(A, K, C, pr) { orbit(A, K, pr, ART.windBlade(A.sc), 2, 12, { el: "wind", frame: (R) => { M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6); U.every(K, "wb", 80) && A.K.tin(R.x, R.y, 20).forEach((t) => A.hit(t, N.tick * 1.5, { el: "wind", kb: 60 })); } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { for (const d of [-1, 1]) { const P = M.windBlade(A, x, y, d > 0 ? 0 : PI, { m: N.md, speed: 420, life: 0.45, scale: 1.3 }); P.r = 12; } } }); } },
  },
  "W13+M14": {
    n: "회오리 차크람",
    d: "도는 차크람이 작은 회오리를 일으키며 날아가, 지나는 적을 끌어당겼다 놓는다. 특수: 튕길 때마다 회오리가 일고, 차크람이 손에 돌아오면 내 앞에서 큰 회오리가 일어난다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "wind", once: !1, frame: (R) => { Math.random() < 0.5 && A.spiral(R.x, R.y, 10, "wind"); A.K.tin(R.x, R.y, 40).forEach((t) => t.kind !== "boss" && (t.body.vx += Math.sign(R.x - tx(t)) * 30)); } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => Math.abs(ground(A, x, y + 30) - y) < 70 && A.tornado(x, { vx: 0, dur: 0.8, scale: 0.6, m: N.tick, force: 900, lift: -80 }), home: (x) => A.tornado(x + fd(K) * 30, { dir: fd(K), vx: 120, dur: 1.4, scale: 1, m: N.dot * 2, force: 1200, lift: -200 }) }); } },
  },
  "W13+M15": {
    n: "돌풍 차크람",
    d: "차크람이 지나간 길로 바람이 휘몰아쳐 양옆의 적들을 밀어낸다. 특수: 튕길 때마다 튕긴 자리에서 공기가 '펑' 터져 둘레 적과 투사체를 날린다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "wind", once: !1, frame: (R) => { M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 1); U.every(K, "gs", 70) && A.K.tin(R.x, R.y, 30).forEach((t) => t.kind !== "boss" && ((t.body.vx += Math.sign(pr.vx) * 120), (t.body.vy = Math.min(t.body.vy, -120)))); } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { A.spiral(x, y, 22, "wind"); for (const d of [-1, 1]) A.gust({ x, y: y + 6, dir: d, w: 60, m: N.lt, kb: 420, up: 160 }); for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.hypot(pr.x - x, pr.y - y) < 60 && A.sc.projectiles.kill(pr); } }); } },
  },
  "W13+M16": {
    n: "솟바람 차크람",
    d: "차크람이 날아간 끝자리 땅에서 바람 기둥이 솟는다. 특수: 바닥에 튕길 때마다 그 자리에서 바람 기둥이 솟아 그 위 적을 띄우고, 공중에 뜬 적을 돌아오는 차크람이 벤다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "wind", end: (x, y) => A.updraft({ x, gy: ground(A, x, y + 20), self: 0, m: N.lt, up: 440, r: 22 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { const g = ground(A, x, y + 30); Math.abs(g - y) < 60 && A.updraft({ x, gy: g, self: 0, m: N.md, up: 520, r: 26 }); }, trail: (x, y, dt, b) => b && A.K.tin(x, y, 18).forEach((t) => !t.body.onGround && A.hit(t, N.tick * 2, { el: "wind", kb: 40 })) }); } },
  },
  "W13+M17": {
    n: "돌 깨는 차크람",
    d: "차크람이 땅이나 벽에 닿은 끝자리에서 돌이 깨져 돌 부스러기가 사방으로 튄다. 특수: 튕길 때마다 튕긴 자리의 돌이 깨져 돌덩이들이 튀어나와 둘레 적을 친다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", end: (x, y) => { A.puff("rock", x, y, 8, "earth"); for (let i = 0; i < 3; i++) { const P = M.rockFly(A, x, y - 4, -PI / 2 + (i - 1) * 0.6, { speed: 240, m: N.tick * 2, mEnd: 0, grav: 900 }); P.s.setScale(0.4); P.r = 5; } } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { A.puff("rock", x, y, 8, "earth"), A.shake(2); for (let i = 0; i < 2; i++) M.rockFly(A, x, y - 6, -PI / 2 + (i ? 0.5 : -0.5), { speed: 300, m: N.md, mEnd: N.tick, grav: 900, scale: 0.6 }); } }); } },
  },
  "W13+M18": {
    n: "가시 일으키는 차크람",
    d: "차크람이 땅을 스치며 지나간 자리에 돌가시가 줄지어 솟는다. 특수: 바닥에 튕길 때마다 그 자리에서 돌가시 다발이 솟고, 벽에 튕기면 벽에서 가시가 옆으로 돋는다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "earth", once: !1, frame: (R, dt) => { if ((k -= dt) > 0) return; k = 0.08; const g = ground(A, R.x, K.p.body.y); Math.abs(g - R.y) < 50 && (A.spikeAt(R.x, g, 10), A.K.trect(R.x - 8, R.x + 8, g - 26, g + 4).forEach((t) => A.hit(t, N.tick * 2, { el: "earth", up: 160 }))); } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { const g = ground(A, x, y + 30); if (Math.abs(g - y) < 60) { for (let i = -1; i <= 1; i++) A.spikeAt(x + i * 10, g, 22 - Math.abs(i) * 6); A.K.trect(x - 20, x + 20, g - 40, g + 4).forEach((t) => A.hit(t, N.md, { el: "earth", up: 320 })); } else A.spikes(x, (c.ck.vx ?? 1) > 0 ? 1 : -1, 2, { m: N.lt, gap: 16, step: 30, s: 0.8 }); } }); } },
  },
  "W13+M19": {
    n: "땅 흔드는 차크람",
    d: "차크람이 땅에 닿은 끝자리에서 땅이 울려 둘레 적이 튀어 오른다. 특수: 튕길 때마다 땅이 울리고, 차크람이 손에 돌아오는 순간 내 앞으로 땅이 쩍 갈라진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", end: (x, y) => { const g = ground(A, x, y + 20); A.crack(x, g, 30, "earth"); A.K.trect(x - 30, x + 30, g - 40, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 240 })); } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { const g = ground(A, x, y + 30); A.shake(3); A.K.trect(x - 34, x + 34, g - 40, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 260 })); A.puff("rock", x, g, 5, "earth"); }, home: (x) => M.fissure(A, x + fd(K) * 10, K.p.body.y, fd(K), { n: 6, m: N.md, gap: 20, shake: 6 }) }); } },
  },
  "W13+M20": {
    n: "돌손 받는 차크람",
    d: "차크람이 날아간 끝자리 땅에서 돌손이 솟아 그 둘레 적을 움켜쥔다. 특수: 튕길 때마다 그 자리 땅에서 돌손이 솟아, 차크람을 받아 쳐 다음 쪽으로 튕겨 주며 둘레 적을 움켜쥔다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", end: (x, y) => A.hand(x, { m: N.lt, grab: 0.8, y: y + 20 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { const g = ground(A, x, y + 30); Math.abs(g - y) < 70 && A.hand(x, { m: N.md, grab: 0.8, y: g, scale: 1.2 }); } }); } },
  },
  "W13+M21": {
    n: "독침 뿌리는 차크람",
    d: "도는 차크람에서 독침이 사방으로 흩뿌려지며 날아간다. 특수: 튕길 때마다 튕긴 자리에서 독침이 부채꼴로 쏟아진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "poison", once: !1, frame: (R) => U.every(K, "th", 90) && M.thorn(A, R.x, R.y, A.sc.time.now / 50, { m: N.tick, p: 1, speed: 300, life: 0.3 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { const a = Math.atan2(c.ck.vy ?? 0, c.ck.vx ?? 1); for (let i = -2; i <= 2; i++) M.thorn(A, x, y, a + i * 0.3, { m: N.lt, p: 2, speed: 380, life: 0.35 }); } }); } },
  },
  "W13+M22": {
    n: "독안개 차크람",
    d: "도는 차크람이 독 김을 휘저으며 날아가 지나간 길에 독안개가 남는다. 특수: 튕기는 길 내내 독안개를 남기고, 튕긴 자리마다 짙은 독구름이 피어난다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "poison", once: !1, frame: (R, dt) => (k -= dt) <= 0 && ((k = 0.1), A.cloud(R.x, R.y, 12, 1.6, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } })) }); },
    sp: { start(A, K, c) { track(A, K, c, { every: 0.1, trail: (x, y) => A.cloud(x, y, 14, 2.4, { m: N.dot * 0.6, el: "poison", st: { poison: 1 } }), bounce: (x, y) => A.cloud(x, y, 28, 3, { m: N.dot, el: "poison", st: { poison: 2 } }) }); } },
  },
  "W13+M23": {
    n: "썩은 차크람",
    d: "차크람에 베인 상처가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 튕기며 벤 적들 모두가 썩어 들고, 돌아오는 차크람이 썩은 적들의 파리 떼를 끌고 온다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "poison", once: !1, hit: (t) => M.rot(A, t, { p: 0.15 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { every: 0.08, trail: (x, y, dt, b) => { A.K.tin(x, y, 18).forEach((t) => M.rot(A, t, { p: 0.35 })); b && A.puff("drop", x, y, 1, "poison"); } }); } },
  },
  "W13+M24": {
    n: "독즙 차크람",
    d: "도는 차크람에서 독즙이 떨어져 지나간 아래 땅에 독 웅덩이가 줄지어 고인다. 특수: 튕긴 자리마다 독즙이 튀어 독 늪이 번진다",
    shot(A, K, C, pr) { let k = 0; U.ride(A, K, pr, { el: "poison", once: !1, frame: (R, dt) => { if ((k -= dt) > 0) return; k = 0.14; const g = ground(A, R.x, K.p.body.y); Math.abs(g - R.y) < 80 && A.pool(R.x, 10, 2, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: g - 4 }); } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { const g = ground(A, x, y + 40); Math.abs(g - y) < 90 && A.pool(x, 26, 4, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 2 }, y: g - 4 }); A.puff("drop", x, y, 6, "poison"); } }); } },
  },
  "W13+B04": {
    n: "주머니 단 차크람",
    d: "차크람에 역병 주머니가 매달려 돌며 날아가, 끝자리에서 주머니가 떨어져 터진다. 특수: 튕길 때마다 주머니 하나씩이 떨어져 나가 그 자리에서 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: ART.sack(A.sc), el: "poison", spinV: 20, end: (x, y) => M.sackBurst(A, x, y, { m: N.md, r: 34, dur: 3 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y, n) => n <= 4 && M.sackBurst(A, x, y, { m: N.md, r: 40, dur: 3 }) }); } },
  },
  "W13+M25": {
    n: "빛 바퀴 차크람",
    d: "차크람이 빛 고리를 두르고 날아가 닿는 적을 태운다(죽지 않는 것에게 두 배). 특수: 튕길 때마다 튕긴 자리에서 빛의 창이 튕겨 나간 쪽으로 쏘아진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "light", once: !1, frame: (R) => U.every(K, "lr", 70) && A.slash(R.x, R.y, 10, 0, PI * 2, "light", 2, 100), hit: (t) => A.hit(t, N.tick * 2, { el: "light", undead: 2, kb: 0 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => M.lightLance(A, x, y, Math.atan2(c.ck.vy ?? 0, c.ck.vx ?? 1), { m: N.md, speed: 640, life: 0.35 }) }); } },
  },
  "W13+M26": {
    n: "빛 거두는 차크람",
    d: "차크람에 베인 적에게서 빛 알갱이가 떨어져, 돌아오는 차크람에 실려 내게 온다. 특수: 튕기며 벤 적들의 빛을 모두 싣고 돌아와, 손에 닿는 순간 크게 회복된다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "light", once: !1, hit: (t) => M.motes(A, tx(t), ty(t), 1, N.heal * 0.6) }); },
    sp: { start(A, K, c) { let n = 0; track(A, K, c, { every: 0.06, trail: (x, y) => A.K.tin(x, y, 18).forEach((t) => !(t._wzLm === c) && ((t._wzLm = c), n++, A.puff("star", tx(t), ty(t), 3, "light"))), home: (x, y) => (A.rays(x, y, 22, "light", 8), A.healAmt(K.p.maxHp * N.heal * (1 + n * 1.5))) }); } },
  },
  "W13+M27": {
    n: "섬광 차크람",
    d: "차크람이 날아간 끝자리에서 하얗게 번쩍여 둘레 적이 멈칫한다. 특수: 튕길 때마다 섬광이 터져 그 둘레 적들이 눈이 먼다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "light", end: (x, y) => { A.flash(x, y, 20, "light", 160); A.K.tin(x, y, 30).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0)); } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => A.flashAll({ x, y, r: 60, stun: 0.8, m: N.lt }) }); } },
  },
  "W13+M28": {
    n: "심판 차크람",
    d: "차크람이 날아간 끝자리 땅에 빛기둥이 내리꽂힌다. 특수: 바닥에 튕긴 자리마다 빛기둥이 내리꽂히고, 돌아온 순간 내 앞에 굵은 기둥이 떨어진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "light", end: (x, y) => A.pillar(x, { m: N.md, delay: 200, w: 9, gy: ground(A, x, y + 20) }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => { const g = ground(A, x, y + 40); Math.abs(g - y) < 90 && A.pillar(x, { m: N.lt, delay: 60, w: 9, gy: g, warn: 0 }); }, home: (x) => A.pillar(x + fd(K) * 40, { m: N.sp, delay: 0, w: 16, y: K.p.body.y, warn: 0 }) }); } },
  },
  "W13+M29": {
    n: "그림자 차크람",
    d: "차크람이 지나간 길에 그림자 조각이 떨어지고, 끝자리에서 그림자 구로 뭉쳐 가까운 적을 쫓는다. 특수: 튕길 때마다 그림자 구가 하나씩 떨어져 나와 각자 적을 쫓는다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", once: !1, frame: (R) => Math.random() < 0.4 && A.puff("wisp", R.x, R.y, 1, "dark"), end: (x, y) => M.shadowBall(A, x, y, -PI / 2, { s: 0, speed: 160, m: N.lt, home: 5 }) }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y) => M.shadowBall(A, x, y, rnd(0, PI * 2), { s: 1, speed: 180, m: N.md, home: 5 }) }); } },
  },
  "W13+M30": {
    n: "넋 실어 오는 차크람",
    d: "차크람에 베인 적의 넋이 빠져나와 돌아오는 차크람에 실려 내게 온다. 특수: 튕기며 벤 적들의 넋을 차크람이 줄줄이 끌고 돌아와 크게 회복된다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", once: !1, hit: (t) => M.souls(A, t, 1, N.heal * 0.6) }); },
    sp: { start(A, K, c) { const ss = []; track(A, K, c, { every: 0.04, trail: (x, y) => { A.K.tin(x, y, 18).forEach((t) => !(t._wzSl === c) && ((t._wzSl = c), A.hit(t, N.lt, { el: "dark", stag: 0.4 }), ss.push(U.spr(A.sc, ART.soul(A.sc), tx(t), ty(t), { depth: 29 })))); ss.forEach((s, i) => s.setPosition(s.x + (x - s.x) * 0.3 - (i + 1) * 3, s.y + (y - s.y) * 0.3)); }, home: () => { ss.forEach((s) => s.destroy()); A.healAmt(K.p.maxHp * N.heal * (1 + ss.length * 1.5)); A.puff("wisp", K.p.cx, K.p.cy, 8, "dark"); } }); } },
  },
  "W13+M31": {
    n: "낙인 차크람",
    d: "차크람에 베인 적의 머리 위에 저주 낙인이 새겨진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 튕기며 지날 때마다 낙인이 새겨지고, 차크람이 손에 돌아오는 순간 새겨진 낙인들이 한꺼번에 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", once: !1, hit: (t) => M.brand(A, t, 1) }); },
    sp: { start(A, K, c) { const ts = new Set(); track(A, K, c, { every: 0.04, trail: (x, y) => A.K.tin(x, y, 18).forEach((t) => !ts.has(t) && (ts.add(t), M.brand(A, t, 2))), home: () => [...ts].forEach((t, i) => A.later(i * 60, () => !t.dead && M.brandPop(A, t, N.md))) }); } },
  },
  "W13+M32": {
    n: "그림자 손 차크람",
    d: "차크람이 날아간 끝자리 땅에서 그림자 손이 솟아 그 위 적을 붙잡는다. 특수: 튕긴 자리마다 그림자 손이 솟아 붙잡고, 네 번째 튕김 자리에 어둠의 점이 생겨 둘레를 빨아들인다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", end: (x, y) => { const g = ground(A, x, y + 20), t = A.K.trect(x - 18, x + 18, g - 40, g + 4)[0]; t ? M.shadowHand(A, t, { m: N.lt, hold: 0.6 }) : A.puff("wisp", x, g, 4, "dark"); } }); },
    sp: { start(A, K, c) { track(A, K, c, { bounce: (x, y, n) => { if (n === 4) return void A.vortex(x, y, { r: 100, dur: 1, m: N.tick, every: 0.35, force: 900, boom: 40, bm: N.md }); const g = ground(A, x, y + 30), t = A.K.trect(x - 20, x + 20, g - 40, g + 4)[0]; t ? M.shadowHand(A, t, { m: N.lt, hold: 0.6 }) : A.puff("wisp", x, y, 4, "dark"); } }); } },
  },
};
