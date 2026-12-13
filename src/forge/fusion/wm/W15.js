// 무기+마법 조합책: 마도서(W15) 줄 — 마력탄 연타 · 특수 「책장 폭풍」(책장이 뜯겨 몸 둘레를 돌다 부채꼴로 날아가 베고, 마법 재사용 대기가 준다)
//   마도서 = 책장에 적힌 주문이 풀려나온다 — 마력탄이 그 마법의 글자가 되어 날아가고, 뜯긴 책장마다 그 마법이 적혀 있다가 날아가며 · 다 타며 풀린다
//   특수: c.pages = [{ x, y, alive, hs(벤 적) }] 를 엔티티로 따라감 — 책장마다 o.fly(pg, i, dt) · 사라질 때 o.burn(x, y, i)
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, rnd } = U;
const ground = (A, x, y) => A.gy(x, y - 10);
// 책장 따라가기
function pages(A, K, c, o) {
  const ps = c.pages ?? [];
  const last = ps.map((p) => ({ x: p.x, y: p.y })), done = ps.map(() => !1);
  let k = 0;
  A.K.ent({ dur: 1.4, upd: (e, dt) => {
    k -= dt;
    const tickNow = k <= 0 && ((k = o.every ?? 0.06), !0);
    let live = 0;
    ps.forEach((p, i) => {
      if (done[i]) return;
      if (!p.alive) return void ((done[i] = !0), o.burn?.(last[i].x, last[i].y, i, ps.length));
      live++, (last[i].x = p.x), (last[i].y = p.y);
      tickNow && o.fly?.(p, i, dt);
    });
    !live && (e.t = 0);
  }, end: () => ps.forEach((p, i) => done[i] || ((done[i] = !0), o.burn?.(last[i].x, last[i].y, i, ps.length))) });
}
// 책장에 적힌 글자: 날아가는 책장 위에 그 마법의 작은 그림을 겹쳐 그림
function inscribe(A, c, key, o = {}) {
  const ss = (c.pages ?? []).map((p) => U.spr(A.sc, key, p.x, p.y, { depth: 22, scale: o.scale ?? 0.6, alpha: 0.9 }));
  A.K.ent({ dur: 1.4, upd: (e) => { let live = 0; (c.pages ?? []).forEach((p, i) => { const s = ss[i]; if (!s?.active) return; if (!p.alive) return void s.destroy(); live++, s.setPosition(p.x, p.y); }); !live && (e.t = 0); }, end: () => ss.forEach((s) => s?.destroy()) });
}
// 마력탄 → 그 마법 (U.ride)
const glyph = (A, K, pr, o) => U.ride(A, K, pr, { hide: o.key ? 1 : 0, face: o.face, ...o });

export const W15 = {
  "W15+M01": {
    n: "불씨 주문서",
    d: "마력탄이 작은 화염구가 되어 날아가 닿은 자리에서 톡 터진다. 특수: 뜯겨 날아가는 책장마다 불꽃 글자가 타오르다, 책장이 다 타서 사라지는 자리에서 화염구로 터진다",
    shot(A, K, C, pr) { glyph(A, K, pr, { key: U.orbKey(A.sc, "fire", 0), el: "fire", hit: (t, x, y) => M.pop(A, "fire", x, y, 0, N.lt), end: (x, y) => M.pop(A, "fire", x, y, 0, N.lt) }); },
    sp: { start(A, K, c) { inscribe(A, c, U.orbKey(A.sc, "fire", 0)); pages(A, K, c, { fly: (p) => A.puff("flame", p.x, p.y, 1, "fire"), burn: (x, y) => M.pop(A, "fire", x, y, 1, N.md) }); } },
  },
  "W15+M02": {
    n: "불고리 주문서",
    d: "마력탄 둘레를 작은 불꽃 고리가 감고 날아가, 닿은 적의 몸에 감겨 돈다. 특수: 뜯긴 책장들이 불꽃 고리를 그리며 날아가고, 책장이 사라진 자리마다 불꽃 고리가 남아 돈다",
    shot(A, K, C, pr) { const o = { x: pr.x, y: pr.y }, e = M.flameRing(A, () => o, { n: 4, R: 7, dur: 1.2, m: 0, spd: 16 }); glyph(A, K, pr, { el: "fire", frame: (R) => ((o.x = R.x), (o.y = R.y)), hit: (t) => ((e.t = 0), M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 5, R: 12, dur: 1.2, m: N.tick, spd: 11 })), end: () => (e.t = 0) }); },
    sp: { start(A, K, c) { pages(A, K, c, { every: 0.05, fly: (p) => A.puff("flame", p.x + Math.cos(A.sc.time.now / 40) * 6, p.y + Math.sin(A.sc.time.now / 40) * 6, 1, "fire"), burn: (x, y) => M.flameRing(A, () => ({ x, y }), { n: 6, R: 12, dur: 1.4, m: N.tick, spd: 10 }) }); } },
  },
  "W15+M03": {
    n: "불길 주문서",
    d: "책을 펼친 자리에서 마력탄 대신 짧은 불길이 앞으로 뿜어진다. 특수: 뜯겨 날아가는 책장마다 꽁무니에서 불길이 뿜어져 부채꼴의 불길 자국을 남긴다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.flame(A, () => ({ x, y }), a, { n: 4, dur: 0.15, len: 60, m: N.tick }); },
    sp: { start(A, K, c) { pages(A, K, c, { every: 0.07, fly: (p) => { A.puff("flame", p.x, p.y, 2, "fire"); A.K.tin(p.x, p.y, 14).forEach((t) => A.st(t, { burn: 1 })); A.pool(p.x, 8, 1.2, { m: N.tick, el: "fire", st: { burn: 1 }, y: ground(A, p.x, p.y + 40) - 4 }); } }); } },
  },
  "W15+M04": {
    n: "별똥 주문서",
    d: "마력탄이 닿은 자리에 불타는 글자가 새겨지고, 한 박자 뒤 그 자리로 작은 운석이 떨어진다. 특수: 책장들이 사라진 자리마다 하늘에서 작은 운석이 차례로 떨어진다",
    shot(A, K, C, pr) { const go = (x, y) => M.meteor(A, x, { s: 0, m: N.md, delay: 250, gy: ground(A, x, y + 20), h: 180, poolT: 0.8 }); glyph(A, K, pr, { el: "fire", hit: (t, x) => go(x, gy(t) - 10), end: go }); },
    sp: { start(A, K, c) { pages(A, K, c, { burn: (x, y, i) => M.meteor(A, x, { s: 0, m: N.md, delay: 100 + i * 80, gy: ground(A, x, y + 30), h: 200, pool: 0 }) }); } },
  },
  "W15+B05": {
    n: "심장 주문서",
    d: "마력탄 속에서 작은 불꽃 심장이 고동치며 날아가, 닿은 적에게 박혀 고동치다 터진다. 특수: 뜯긴 책장들이 한데 모여 불타며 커다란 불꽃 심장이 되어, 그 자리에서 세 번 고동치다 터진다",
    shot(A, K, C, pr) { glyph(A, K, pr, { key: ART.heart(A.sc, 0), el: "fire", hit: (t, x, y) => !(t._wzHt > U.now()) && ((t._wzHt = U.now() + 1400), M.heart(A, K, x, y, { s: 0, n: 2, every: 0.35, m: N.lt, R: 22, follow: () => ({ x: tx(t), y: ty(t) }) })) }); },
    sp: { start(A, K, c) { const at = []; pages(A, K, c, { burn: (x, y, i, n) => { at.push({ x, y }); if (at.length < n) return; const cx = at.reduce((s, q) => s + q.x, 0) / n, cy = at.reduce((s, q) => s + q.y, 0) / n; at.forEach((q) => { const s = U.spr(A.sc, U.orbKey(A.sc, "fire", 0), q.x, q.y, { depth: 28 }); A.sc.tweens.add({ targets: s, x: cx, y: cy, duration: 180, onComplete: () => s.destroy() }); }); A.later(200, () => M.heart(A, K, cx, cy, { s: 2, n: 3, every: 0.35, m: N.md, R: 42 })); } }); } },
  },
  "W15+M05": {
    n: "얼음 창 주문서",
    d: "마력탄이 길쭉한 얼음 바늘이 되어 날아가 적을 꿰뚫는다. 특수: 뜯긴 책장들이 날아가다 얼어붙어 얼음 창으로 바뀌고, 그대로 앞으로 쏘아져 꿰뚫는다",
    shot(A, K, C, pr) { glyph(A, K, pr, { key: ART.iceLance(A.sc), el: "ice", face: 1, hit: (t) => U.chill(t, 0.35, 1.4) }); },
    sp: { start(A, K, c) { (c.pages ?? []).forEach((p, i) => A.later(120 + i * 20, () => { if (!p.alive) return; A.puff("shard", p.x, p.y, 4, "ice"); M.iceLance(A, p.x, p.y, fd(K) > 0 ? rnd(-0.15, 0.15) : PI + rnd(-0.15, 0.15), { m: N.md, speed: 520, life: 0.45 }); })); } },
  },
  "W15+M06": {
    n: "서리 주문서",
    d: "마력탄이 닿은 자리에서 서리가 퍼져 땅에 얼음 가시가 돋는다. 특수: 뜯긴 책장들이 날아간 아래 땅을 따라 서리가 깔리고 얼음 가시가 솟는다",
    shot(A, K, C, pr) { const go = (x, y) => { const g = ground(A, x, y + 20); A.spikeAt(x, g, 10, !0); A.K.trect(x - 12, x + 12, g - 30, g + 4).forEach((t) => (A.hit(t, N.tick * 2, { el: "ice", kb: 0 }), U.chill(t, 0.4, 1.6))); }; glyph(A, K, pr, { el: "ice", hit: (t, x) => go(x, gy(t) - 10), end: go }); },
    sp: { start(A, K, c) { pages(A, K, c, { every: 0.08, fly: (p) => { const g = ground(A, p.x, K.p.body.y); Math.abs(g - p.y) < 80 && (A.spikeAt(p.x, g, 8, !0), A.K.trect(p.x - 8, p.x + 8, g - 26, g + 4).forEach((t) => (A.hit(t, N.tick, { el: "ice", kb: 0 }), U.chill(t, 0.4, 1.6)))); } }); } },
  },
  "W15+M07": {
    n: "빙벽 주문서",
    d: "마력탄이 닿은 자리(적에게 맞으면 그 적 뒤)에 낮은 빙벽이 솟는다. 특수: 뜯긴 책장들이 땅에 떨어진 자리마다 빙벽이 솟아 줄지은 얼음 울타리가 된다",
    shot(A, K, C, pr) { const d = Math.sign(pr.vx) || fd(K); glyph(A, K, pr, { el: "ice", hit: (t) => M.iceWall(A, K, tx(t) + d * 14, gy(t), { life: 2.5, rise: N.lt, cap: 4, sy: 0.7 }), end: (x, y) => M.iceWall(A, K, x, ground(A, x, y + 20), { life: 2.5, rise: N.lt, cap: 4, sy: 0.7 }) }); },
    sp: { start(A, K, c) { pages(A, K, c, { burn: (x, y, i) => i % 2 === 0 && M.iceWall(A, K, x, ground(A, x, y + 40), { life: 3, rise: N.md, cap: 8, sy: 0.8 }) }); } },
  },
  "W15+M08": {
    n: "서리구 주문서",
    d: "마력탄이 서리 구슬이 되어 날아가며 둘레를 얼리고 닿은 자리에서 터진다. 특수: 뜯긴 책장들이 서리 구슬로 말려 들어, 천천히 날아가며 둘레를 얼린다",
    shot(A, K, C, pr) { glyph(A, K, pr, { key: U.orbKey(A.sc, "ice", 0), el: "ice", end: (x, y) => M.pop(A, "ice", x, y, 0, N.lt), hit: (t, x, y) => M.pop(A, "ice", x, y, 0, N.lt) }); },
    sp: { start(A, K, c) { (c.pages ?? []).forEach((p, i) => i % 2 === 0 && A.later(100, () => p.alive && M.frostOrb(A, p.x, p.y, fd(K) > 0 ? rnd(-0.2, 0.2) : PI + rnd(-0.2, 0.2), { s: 1, speed: 140, life: 1.2, m: N.lt, R: 26, dm: N.tick }))); } },
  },
  "W15+M09": {
    n: "번개 주문서",
    d: "책을 펼친 자리에서 마력탄 대신 번개 화살이 곧게 뻗는다. 특수: 뜯겨 날아가는 책장들 사이를 번개가 이어 그물처럼 쓸고 간다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.zapLine(A, x, y, a, { len: 140, m: N.lt, w: 2 }); },
    sp: { start(A, K, c) { A.K.ent({ dur: 0.9, tk: 0, upd: (e, dt) => { if ((e.tk -= dt) > 0) return; e.tk = 0.05; const ps = (c.pages ?? []).filter((p) => p.alive); for (let i = 1; i < ps.length; i++) { A.bolt(ps[i - 1].x, ps[i - 1].y, ps[i].x, ps[i].y, "lightning", 1, 60); A.K.tin((ps[i - 1].x + ps[i].x) / 2, (ps[i - 1].y + ps[i].y) / 2, 14).forEach((t) => A.hit(t, N.tick, { el: "lightning", kb: 0 })); } } }); } },
  },
  "W15+M10": {
    n: "벼락 주문서",
    d: "마력탄이 닿은 자리로 하늘에서 벼락이 떨어진다. 특수: 책장들이 사라진 자리마다 벼락이 차례로 내리꽂힌다",
    shot(A, K, C, pr) { const go = (x, y) => M.thunder(A, x, { m: N.lt, delay: 100, y: ground(A, x, y + 20), cloud: 0 }); glyph(A, K, pr, { el: "lightning", hit: (t, x) => go(x, gy(t) - 10), end: go }); },
    sp: { start(A, K, c) { pages(A, K, c, { burn: (x, y, i) => i % 2 === 0 && M.thunder(A, x, { m: N.md, delay: i * 50, y: ground(A, x, y + 40), cloud: 0 }) }); } },
  },
  "W15+M11": {
    n: "사슬 번개 주문서",
    d: "마력탄에 맞은 적에서 번개가 곁의 적에게 튄다. 특수: 책장에 베인 적마다 번개가 튀어, 책장에 베인 적들끼리 번개로 이어진다",
    shot(A, K, C, pr) { glyph(A, K, pr, { el: "lightning", hit: (t, x, y) => A.chain(x, y, 2, { el: "lightning", m: N.lt, r: 100 }) }); },
    sp: { start(A, K, c) { const seen = []; pages(A, K, c, { every: 0.05, fly: (p) => p.hs.forEach((t) => !seen.includes(t) && (seen.push(t), seen.length > 1 && A.bolt(tx(seen[seen.length - 2]), ty(seen[seen.length - 2]), tx(t), ty(t), "lightning", 2, 200), A.hit(t, N.lt, { el: "lightning", st: { stun: 0.3 } }))) }); } },
  },
  "W15+M12": {
    n: "뇌구 주문서",
    d: "마력탄이 번개 구슬이 되어 날아가 끝자리에 떠서 잠시 지진다. 특수: 뜯긴 책장 하나가 번개 구슬로 말려 앞에 떠오르고, 날아가는 다른 책장들에게 번개를 튀기며 둘레를 지진다",
    shot(A, K, C, pr) { glyph(A, K, pr, { key: U.orbKey(A.sc, "lightning", 0), el: "lightning", end: (x, y) => M.sparkOrb(A, x, y, { s: 0, dur: 1, every: 0.3, m: N.tick * 1.5, r: 60 }) }); },
    sp: { start(A, K, c) { const p = (c.pages ?? [])[Math.floor((c.pages?.length ?? 1) / 2)]; p && A.later(150, () => M.sparkOrb(A, p.x, p.y, { s: 2, dur: 2.2, every: 0.22, m: N.lt, r: 100, n: 2 })); } },
  },
  "W15+M13": {
    n: "바람 주문서",
    d: "마력탄이 작은 바람 칼날이 되어 회전하며 날아간다. 특수: 뜯긴 책장들이 모두 바람 칼날로 바뀌어 빙글빙글 돌며 부채꼴로 날아간다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); const P = M.windBlade(A, x, y, a, { m: N.lt, speed: 440, life: 0.4, scale: 0.9 }); P.r = 8; },
    sp: { start(A, K, c) { (c.pages ?? []).forEach((p, i) => { const a = Math.atan2(p.y - (K.p.body.y - 22), p.x - K.p.cx); A.later(60 + i * 15, () => { if (!p.alive) return; const P = M.windBlade(A, p.x, p.y, a, { m: N.md, speed: 420, life: 0.45, scale: 1.2 }); P.r = 11, (P.o.face = !1), (P.o.spinV = 20); }); }); } },
  },
  "W15+M14": {
    n: "회오리 주문서",
    d: "마력탄이 닿은 자리에 작은 소용돌이가 일어 둘레 적을 끌어당긴다. 특수: 뜯긴 책장들이 회오리에 휘말려 앞에서 빙빙 돌다가, 그 자리에서 회오리가 일어난다",
    shot(A, K, C, pr) { glyph(A, K, pr, { el: "wind", end: (x, y) => (A.spiral(x, y, 14, "wind"), A.K.tin(x, y, 50).forEach((t) => t.kind !== "boss" && (t.body.vx += Math.sign(x - tx(t)) * 160))) }); },
    sp: { start(A, K, c) { A.later(180, () => A.tornado(K.p.cx + fd(K) * 60, { dir: fd(K), vx: 60, dur: 1.6, scale: 1, m: N.dot * 2, force: 1200, lift: -200 })); } },
  },
  "W15+M15": {
    n: "돌풍 주문서",
    d: "책을 펼친 자리에서 바람이 일어 앞의 적을 밀쳐 낸다. 특수: 책장을 뜯는 순간 큰 돌풍이 일어 책장들이 돌풍을 타고 더 빠르고 멀리 날아가며 적을 밀어낸다",
    shot(A, K, C, pr) { glyph(A, K, pr, { el: "wind", frame: (R) => M.windStreak(A, R.x, R.y, Math.atan2(pr.vy, pr.vx), 0.6), hit: (t) => t.kind !== "boss" && (t.body.vx += Math.sign(pr.vx) * 200) }); },
    sp: { start(A, K, c) { A.gust({ x: K.p.cx, y: K.p.body.y - 18, dir: fd(K), w: 160, m: N.lt, kb: 560, up: 120 }); pages(A, K, c, { every: 0.03, fly: (p) => M.windStreak(A, p.x, p.y, fd(K) > 0 ? 0 : PI, 0.8) }); } },
  },
  "W15+M16": {
    n: "솟바람 주문서",
    d: "마력탄이 닿은 자리(적에게 맞으면 그 발밑)에서 바람 기둥이 솟는다. 특수: 책장들이 위로 솟구치는 바람을 타고 날아오르고, 책장이 지나간 아래에서 바람 기둥이 솟아 적들을 띄운다",
    shot(A, K, C, pr) { glyph(A, K, pr, { el: "wind", hit: (t) => A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.lt, up: 400, r: 20 }), end: (x, y) => A.updraft({ x, gy: ground(A, x, y + 20), self: 0, m: N.lt, up: 400, r: 20 }) }); },
    sp: { start(A, K, c) { (c.pages ?? []).forEach((p, i) => i % 2 === 0 && A.later(120 + i * 30, () => p.alive && A.updraft({ x: p.x, gy: ground(A, p.x, K.p.body.y), self: 0, m: N.md, up: 500, r: 24 }))); } },
  },
  "W15+M17": {
    n: "돌 주문서",
    d: "마력탄이 무거운 돌멩이가 되어 날아가 닿은 자리에서 부서진다. 특수: 책장들이 떨어진 자리 땅에서 바위 조각이 솟구쳐 둘레 적을 친다",
    shot(A, K, C, pr) { glyph(A, K, pr, { key: ART.boulder(A.sc), el: "earth", spinV: 10, frame: (R) => R.s?.setScale(0.35), end: (x, y) => A.puff("rock", x, y, 5, "earth"), hit: (t, x, y) => (A.hit(t, N.tick * 2, { el: "earth", kb: 120 }), A.puff("rock", x, y, 5, "earth")) }); },
    sp: { start(A, K, c) { pages(A, K, c, { burn: (x, y, i) => { if (i % 2) return; const g = ground(A, x, y + 40); A.puff("rock", x, g, 6, "earth"); M.rockFly(A, x, g - 8, -PI / 2 + rnd(-0.4, 0.4), { speed: 280, m: N.lt, mEnd: N.lt, grav: 800, scale: 0.6 }); A.K.trect(x - 16, x + 16, g - 30, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 260 })); } }); } },
  },
  "W15+M18": {
    n: "가시 주문서",
    d: "마력탄이 닿은 자리 땅에서 돌가시가 솟는다. 특수: 책장들이 날아간 아래 땅을 따라 돌가시가 줄지어 솟는다",
    shot(A, K, C, pr) { const go = (x, g) => { A.spikeAt(x, g, 12); A.K.trect(x - 10, x + 10, g - 26, g + 4).forEach((t) => A.hit(t, N.tick * 2, { el: "earth", up: 200 })); }; glyph(A, K, pr, { el: "earth", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { start(A, K, c) { pages(A, K, c, { every: 0.09, fly: (p) => { const g = ground(A, p.x, K.p.body.y); Math.abs(g - p.y) < 80 && (A.spikeAt(p.x, g, 14), A.K.trect(p.x - 8, p.x + 8, g - 30, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 260 }))); } }); } },
  },
  "W15+M19": {
    n: "지진 주문서",
    d: "마력탄이 닿은 자리 땅이 울려 둘레 적이 튀어 오른다. 특수: 책장을 뜯는 순간 책에서 땅울림이 퍼져 앞으로 땅이 쩍 갈라진다",
    shot(A, K, C, pr) { const go = (x, g) => { A.crack(x, g, 24, "earth"); A.K.trect(x - 24, x + 24, g - 36, g + 4).forEach((t) => A.hit(t, N.tick * 2, { el: "earth", up: 200 })); }; glyph(A, K, pr, { el: "earth", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { start(A, K, c) { M.fissure(A, K.p.cx + fd(K) * 14, K.p.body.y, fd(K), { n: 6, m: N.md, gap: 20, shake: 5 }); } },
  },
  "W15+M20": {
    n: "돌손 주문서",
    d: "마력탄에 맞은 적을 땅에서 솟은 돌손이 붙잡는다. 특수: 책장에 베인 적들을 땅에서 솟은 돌손들이 하나씩 움켜쥔다",
    shot(A, K, C, pr) { glyph(A, K, pr, { el: "earth", hit: (t) => !(t._wzHd > U.now()) && ((t._wzHd = U.now() + 1500), A.hand(tx(t), { t, m: N.tick, grab: 0.7 })) }); },
    sp: { start(A, K, c) { const seen = new Set(); pages(A, K, c, { every: 0.05, fly: (p) => p.hs.forEach((t) => !seen.has(t) && (seen.add(t), A.hand(tx(t), { t, m: N.lt, grab: 1 }))) }); } },
  },
  "W15+M21": {
    n: "독침 주문서",
    d: "마력탄이 독침이 되어 날아가 박힌다. 특수: 뜯긴 책장들에서 독침이 사방으로 튀어 나가고, 책장이 사라진 자리에서도 독침이 터진다",
    shot(A, K, C, pr) { glyph(A, K, pr, { key: ART.thorn(A.sc), el: "poison", face: 1, hit: (t) => A.st(t, { poison: 1 }) }); },
    sp: { start(A, K, c) { pages(A, K, c, { every: 0.12, fly: (p) => M.thorn(A, p.x, p.y, rnd(0, PI * 2), { m: N.tick, p: 1, speed: 300, life: 0.3 }), burn: (x, y) => { for (let i = 0; i < 3; i++) M.thorn(A, x, y, rnd(0, PI * 2), { m: N.tick * 2, p: 1, speed: 320, life: 0.3 }); } }); } },
  },
  "W15+M22": {
    n: "독김 주문서",
    d: "마력탄이 지나간 길에 독 김이 남는다. 특수: 뜯긴 책장들이 지나간 부채꼴 자리에 독구름이 피어난다",
    shot(A, K, C, pr) { let k = 0; glyph(A, K, pr, { el: "poison", frame: (R, dt) => (k -= dt) <= 0 && ((k = 0.12), A.cloud(R.x, R.y, 10, 1.4, { m: N.tick * 0.4, el: "poison", st: { poison: 1 } })) }); },
    sp: { start(A, K, c) { pages(A, K, c, { every: 0.12, fly: (p) => A.cloud(p.x, p.y, 16, 2.4, { m: N.dot * 0.6, el: "poison", st: { poison: 1 } }) }); } },
  },
  "W15+M23": {
    n: "부패 주문서",
    d: "마력탄에 맞은 적이 썩어 파리가 꼬이고 방어가 깎인다. 특수: 책장에 베인 적들이 모두 썩어 든다",
    shot(A, K, C, pr) { glyph(A, K, pr, { el: "poison", hit: (t) => M.rot(A, t, { p: 0.15 }) }); },
    sp: { start(A, K, c) { const seen = new Set(); pages(A, K, c, { every: 0.05, fly: (p) => p.hs.forEach((t) => !seen.has(t) && (seen.add(t), M.rot(A, t, { p: 0.4 }), A.puff("drop", tx(t), ty(t), 6, "poison"))) }); } },
  },
  "W15+M24": {
    n: "독 늪 주문서",
    d: "마력탄이 닿은 자리에 독 웅덩이가 고인다. 특수: 책장들이 떨어진 자리마다 독 웅덩이가 고여 번진다",
    shot(A, K, C, pr) { const go = (x, g) => A.pool(x, 14, 2, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: g - 4 }); glyph(A, K, pr, { el: "poison", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { start(A, K, c) { pages(A, K, c, { burn: (x, y, i) => i % 2 === 0 && A.pool(x, 22, 3.5, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: ground(A, x, y + 40) - 4 }) }); } },
  },
  "W15+B04": {
    n: "역병 주문서",
    d: "마력탄이 작은 역병 주머니가 되어 포물선을 그리며 날아가 터진다. 특수: 뜯긴 책장들이 한데 뭉쳐 커다란 역병 주머니가 되어 앞으로 날아가 터진다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.sack(A, x, y, a - fd(K) * 0.4, { speed: 300, m: N.lt, r: 26, dur: 2 }); },
    sp: { start(A, K, c) { A.later(140, () => { const x = K.p.cx + fd(K) * 30, y = K.p.body.y - 26; (c.pages ?? []).forEach((p) => p.alive && A.puff("bubble", p.x, p.y, 3, "poison")); M.sack(A, x, y, fd(K) > 0 ? -0.4 : PI + 0.4, { speed: 320, m: N.sp, r: 56, dur: 4 }); }); } },
  },
  "W15+M25": {
    n: "빛 주문서",
    d: "마력탄이 빛 바늘이 되어 곧게 날아가 꿰뚫는다(죽지 않는 것에게 두 배). 특수: 책장들이 사라진 자리에서 빛의 창이 위로 솟았다가 둘레 적에게 내리꽂힌다",
    shot(A, K, C, pr) { pr.pierce = Math.max(pr.pierce, 2); glyph(A, K, pr, { key: ART.lightLance(A.sc), el: "light", face: 1, once: !1, frame: (R) => R.s?.setScale(0.6), hit: (t) => A.hit(t, N.tick * 2, { el: "light", undead: 2, kb: 0 }) }); },
    sp: { start(A, K, c) { pages(A, K, c, { burn: (x, y, i) => i % 2 === 0 && A.later(100, () => { const t = A.K.near(x, y, 120, 1)[0]; M.lightLance(A, x, y - 60, t ? Math.atan2(ty(t) - (y - 60), tx(t) - x) : PI / 2, { m: N.md, speed: 700, life: 0.3 }); }) }); } },
  },
  "W15+M26": {
    n: "치유 주문서",
    d: "마력탄에 맞은 적에게서 빛 알갱이가 떨어져 내게 날아와 체력을 채운다. 특수: 책장에 베인 적마다 빛이 솟아 내게 몰려오고, 사라지는 책장들도 빛이 되어 내게 돌아온다",
    shot(A, K, C, pr) { glyph(A, K, pr, { el: "light", hit: (t) => M.motes(A, tx(t), ty(t), 1, N.heal * 0.6) }); },
    sp: { start(A, K, c) { const seen = new Set(); pages(A, K, c, { every: 0.05, fly: (p) => p.hs.forEach((t) => !seen.has(t) && (seen.add(t), M.motes(A, tx(t), ty(t), 2, N.heal))), burn: (x, y) => M.motes(A, x, y, 1, N.heal * 0.5) }); } },
  },
  "W15+M27": {
    n: "섬광 주문서",
    d: "마력탄이 닿는 순간 번쩍여 둘레 적이 잠깐 멈칫한다. 특수: 책을 펼치는 순간 책장 사이에서 큰 섬광이 터져 앞의 적들이 눈이 먼다",
    shot(A, K, C, pr) { const go = (x, y) => { A.flash(x, y, 14, "light", 140); A.K.tin(x, y, 22).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.25 }, 0)); }; glyph(A, K, pr, { el: "light", hit: (t, x, y) => go(x, y), end: go }); },
    sp: { start(A, K, c) { A.flashAll({ x: K.p.cx + fd(K) * 30, y: K.p.body.y - 22, r: 110, stun: 1.2, m: N.md }); } },
  },
  "W15+M28": {
    n: "심판 주문서",
    d: "마력탄이 닿은 자리에 빛의 표식이 그려지고 한 박자 뒤 가는 빛기둥이 떨어진다. 특수: 책장들이 사라진 자리마다 빛기둥이 차례로 내리꽂힌다",
    shot(A, K, C, pr) { const go = (x, g) => A.pillar(x, { m: N.lt, delay: 300, w: 7, gy: g }); glyph(A, K, pr, { el: "light", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { start(A, K, c) { pages(A, K, c, { burn: (x, y, i) => i % 2 === 0 && A.pillar(x, { m: N.md, delay: i * 50, w: 9, gy: ground(A, x, y + 40), warn: 0 }) }); } },
  },
  "W15+M29": {
    n: "그림자 주문서",
    d: "마력탄이 그림자 구가 되어 휘어지며 가까운 적을 쫓는다. 특수: 책장들이 검게 물들어 그림자 구로 말려, 각자 가까운 적을 쫓아간다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx), x = pr.x, y = pr.y; pr.life = 0.01; pr.sprite?.setAlpha?.(0); M.shadowBall(A, x, y, a, { s: 0, speed: 300, life: 1, m: N.lt, home: 5 }); },
    sp: { start(A, K, c) { (c.pages ?? []).forEach((p, i) => i % 2 === 0 && A.later(120, () => p.alive && M.shadowBall(A, p.x, p.y, fd(K) > 0 ? 0 : PI, { s: 1, speed: 220, m: N.md, home: 5 }))); } },
  },
  "W15+M30": {
    n: "흡혼 주문서",
    d: "마력탄에 맞은 적의 넋이 빠져나와 내게 날아와 체력을 채운다. 특수: 책장에 베인 적들의 넋이 빠져나와 책 속으로 빨려 들어와 크게 회복된다",
    shot(A, K, C, pr) { glyph(A, K, pr, { el: "dark", hit: (t) => M.souls(A, t, 1, N.heal * 0.6) }); },
    sp: { start(A, K, c) { const seen = new Set(); pages(A, K, c, { every: 0.05, fly: (p) => p.hs.forEach((t) => !seen.has(t) && (seen.add(t), M.souls(A, t, 2, N.heal))) }); } },
  },
  "W15+M31": {
    n: "낙인 주문서",
    d: "마력탄에 맞은 적의 머리 위에 저주 낙인이 새겨진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 책장에 베인 적들에게 낙인이 두 겹씩 새겨지고, 책장이 사라지는 순간 그 낙인이 터진다",
    shot(A, K, C, pr) { glyph(A, K, pr, { el: "dark", hit: (t) => M.brand(A, t, 1) }); },
    sp: { start(A, K, c) { const seen = new Set(); pages(A, K, c, { every: 0.05, fly: (p) => p.hs.forEach((t) => !seen.has(t) && (seen.add(t), M.brand(A, t, 2))) }); A.later(1000, () => [...seen].forEach((t) => !t.dead && M.brandPop(A, t, N.md))); } },
  },
  "W15+M32": {
    n: "어둠손 주문서",
    d: "마력탄이 닿은 자리 땅에서 그림자 손이 솟아 그 위 적을 붙잡는다. 특수: 책장들이 떨어진 자리마다 땅에서 그림자 손이 솟아 붙잡는다",
    shot(A, K, C, pr) { const go = (x, g) => { const t = A.K.trect(x - 16, x + 16, g - 40, g + 4)[0]; t ? M.shadowHand(A, t, { m: N.lt, hold: 0.5 }) : A.puff("wisp", x, g, 3, "dark"); }; glyph(A, K, pr, { el: "dark", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 20)) }); },
    sp: { start(A, K, c) { pages(A, K, c, { burn: (x, y, i) => { if (i % 2) return; const g = ground(A, x, y + 40), t = A.K.trect(x - 18, x + 18, g - 40, g + 4)[0]; if (t) return void M.shadowHand(A, t, { m: N.lt, hold: 0.6 }); const s = U.spr(A.sc, ART.shadowHand(A.sc), x, g + 22, { depth: 24, origin: [0.5, 1] }); A.sc.tweens.add({ targets: s, y: g + 6, duration: 120, yoyo: !0, hold: 250, onComplete: () => s.destroy() }); } }); } },
  },
};
