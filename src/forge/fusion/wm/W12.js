// 무기+마법 조합책: 석궁(W12) 줄 — 무거운 볼트 · 특수 「볼트 발판」(겨눈 쪽으로 한 발 — 줄 위 적을 모두 꿰뚫고 벽에 박혀 발판이 됨)
//   석궁 = 볼트가 마법을 싣고 꽂혀 박힌 채로 있다가 터진다(꽂힌 자리 = 마법의 심지). 특수는 꿰뚫은 한 줄과 박힌 끝이 그 마법이 된다
//   특수는 순간 동작: start 에서 c.sx · c.sy(쏜 자리) → c.ex · c.ey(박힌 끝) · c.ang · c.stuck(벽에 박힘) · c.wallish(발판)
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, rnd } = U;
const ground = (A, x, y) => A.gy(x, y - 10);
// 꽂힌 볼트: 적 몸(t)이나 그 자리에 박혀 ms 동안 심지처럼 타다가 fn(x, y)
function stick(A, x, y, t, o) {
  const dx = t ? x - tx(t) : 0, dy = t ? y - ty(t) : 0, s = o.key ? U.spr(A.sc, o.key, x, y, { depth: 29, scale: o.scale }) : null;
  let age = 0, done = !1, X = x, Y = y;
  A.K.ent({ dur: (o.ms ?? 500) / 1000 + 0.1, upd: (e, dt) => {
    if (done) return;
    age += dt;
    t && !t.dead && ((X = tx(t) + dx), (Y = ty(t) + dy));
    s?.setPosition(X, Y);
    o.frame?.(X, Y, age);
    if (age * 1000 >= (o.ms ?? 500)) (done = !0), (e.t = 0), s?.destroy(), o.go(X, Y, t);
  }, end: () => { if (!done) (done = !0), s?.destroy(), o.go(X, Y, t); } });
}
// 볼트에 실어 꽂기 (좌클릭)
const bolt = (A, K, pr, o) => U.ride(A, K, pr, { key: o.ride, el: o.el, face: o.face, frame: o.trail, hit: (t, x, y) => stick(A, x, y, t, o), end: (x, y) => stick(A, x, y, null, o) });
// 꿰뚫은 줄 위 점들 (쏜 자리 → 박힌 끝)
const along = (c, n, fn) => { for (let i = 1; i <= n; i++) { const u = i / n; fn(c.sx + (c.ex - c.sx) * u, c.sy + (c.ey - c.sy) * u, u, i); } };
// 줄 위 적들 (가까운 것부터)
const onLine = (A, c) => { const s = new Set(); along(c, 14, (x, y) => A.K.tin(x, y, 12).forEach((t) => s.add(t))); return [...s].sort((a, b) => Math.hypot(tx(a) - c.sx, ty(a) - c.sy) - Math.hypot(tx(b) - c.sx, ty(b) - c.sy)); };
const fizz = (el, fx) => (A) => (x, y) => Math.random() < 0.5 && A.puff(fx, x + rnd(-3, 3), y + rnd(-3, 3), 1, el);

export const W12 = {
  "W12+M01": {
    n: "화약 볼트",
    d: "볼트 끝에 화염구가 꿰여 날아가 적이나 땅에 꽂히고, 꽂힌 채 지글지글 타다가 한 박자 뒤 터진다. 특수: 꿰뚫은 한 줄 전체가 불길로 타오르고, 박힌 볼트 끝에서 큰 폭발이 일어난다",
    shot(A, K, C, pr) { bolt(A, K, pr, { ride: U.orbKey(A.sc, "fire", 0), key: U.orbKey(A.sc, "fire", 1), el: "fire", ms: 450, frame: (x, y) => A.puff("flame", x, y - 4, 1, "fire"), go: (x, y) => M.pop(A, "fire", x, y, 1, N.md) }); },
    sp: { start(A, K, c) { along(c, 10, (x, y, u, i) => A.later(i * 15, () => (A.puff("flame", x, y, 3, "fire"), A.K.tin(x, y, 10).forEach((t) => A.st(t, { burn: 2 }))))); A.later(200, () => (M.pop(A, "fire", c.ex, c.ey, 3, N.big), A.shake(4))); } },
  },
  "W12+M02": {
    n: "불고리 볼트",
    d: "볼트가 꽂힌 자리(적에게 꽂히면 그 몸)를 불꽃 고리가 감고 돌며 둘레를 태운다. 특수: 박힌 볼트 끝을 큰 불꽃 고리가 오래 감고 돌고, 꿰뚫린 적들 몸에도 작은 고리가 감긴다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "fire", key: U.orbKey(A.sc, "fire", 0), hit: (t) => M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 6, R: 13, dur: 1.4, m: N.tick, spd: 11 }), end: (x, y) => M.flameRing(A, () => ({ x, y }), { n: 6, R: 13, dur: 1.4, m: N.tick, spd: 11 }) }); },
    sp: { start(A, K, c) { M.flameRing(A, () => ({ x: c.ex, y: c.ey }), { n: 12, R: 26, dur: 3, m: N.lt, spd: 8 }); onLine(A, c).forEach((t) => M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 5, R: 12, dur: 1.6, m: N.tick, spd: 12 })); } },
  },
  "W12+M03": {
    n: "분사 볼트",
    d: "꽂힌 볼트의 꽁무니에서 불길이 쏟아져 나와 잠깐 동안 불을 뿜는다 — 볼트가 화염 분사기가 된다. 특수: 박힌 볼트에서 불길이 내 쪽으로 거꾸로 길게 뿜어져, 꿰뚫은 줄을 따라 되짚으며 태운다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx); bolt(A, K, pr, { el: "fire", ms: 40, go: (x, y) => M.flame(A, () => ({ x, y }), a + PI + rnd(-0.3, 0.3), { n: 6, dur: 0.6, len: 50, m: N.tick }) }); },
    sp: { start(A, K, c) { A.later(80, () => M.flame(A, () => ({ x: c.ex, y: c.ey }), c.ang + PI, { n: 14, dur: 0.6, len: Math.min(170, Math.hypot(c.ex - c.sx, c.ey - c.sy)), m: N.lt })); } },
  },
  "W12+M04": {
    n: "별 꽂는 볼트",
    d: "꽂힌 볼트가 불빛을 깜박이며 표식이 되고, 한 박자 뒤 그 자리로 하늘에서 작은 운석이 떨어진다. 특수: 박힌 볼트 끝을 향해 하늘에서 큰 운석이 비스듬히 내리꽂힌다",
    shot(A, K, C, pr) { bolt(A, K, pr, { el: "fire", ms: 300, frame: (x, y, a) => (a * 10) % 1 < 0.5 && A.puff("spark", x, y, 1, "fire"), go: (x, y, t) => M.meteor(A, x, { s: 0, m: N.md, delay: 0, gy: t ? gy(t) : ground(A, x, y + 10), h: 180, speed: 800, poolT: 1 }) }); },
    sp: { start(A, K, c) { M.meteor(A, c.ex, { s: 2, m: N.big, delay: 200, gy: c.stuck && !c.wallish ? c.ey : ground(A, c.ex, c.ey + 20), h: 220, dx: -fd(K) * 100, speed: 900 }); } },
  },
  "W12+B05": {
    n: "심장 볼트",
    d: "볼트 끝에 불씨가 꿰여 꽂히면, 꽂힌 자리(적에게 꽂히면 그 몸)에 작은 불꽃 심장이 박혀 세 번 고동치다 터진다. 특수: 박힌 볼트 끝에 커다란 불꽃 심장이 매달려 고동칠 때마다 줄을 따라 불 파동이 번진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "fire", key: U.orbKey(A.sc, "fire", 0), hit: (t) => !(t._wzHt > U.now()) && ((t._wzHt = U.now() + 1600), M.heart(A, K, tx(t), ty(t), { s: 0, n: 3, every: 0.4, m: N.lt, R: 24, follow: () => ({ x: tx(t), y: ty(t) }) })), end: (x, y) => M.heart(A, K, x, y, { s: 0, n: 3, every: 0.4, m: N.lt, R: 24 }) }); },
    sp: { start(A, K, c) { M.heart(A, K, c.ex, c.ey, { s: 2, n: 3, every: 0.4, m: N.md, R: 40 }); for (let k = 1; k <= 3; k++) A.later(k * 400, () => along(c, 6, (x, y, u, i) => A.later(i * 20, () => (A.puff("flame", x, y, 2, "fire"), A.K.tin(x, y, 12).forEach((t) => A.hit(t, N.tick, { el: "fire", kb: 0 })))))); } },
  },
  "W12+M05": {
    n: "얼음 꿰는 볼트",
    d: "볼트가 얼음 창이 되어 날아가 꽂힌 적을 그 자리에 얼려 붙이고, 벽에 꽂히면 얼음 결정이 돋는다. 특수: 꿰뚫은 줄을 따라 얼음 창들이 줄줄이 박혀 꿰인 적들을 얼려 붙이고, 박힌 끝에 큰 얼음 결정이 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { key: ART.iceLance(A.sc), el: "ice", face: 1, hide: 1, hit: (t) => (U.chill(t, 0.7, 1.2), t.statuses.apply({ type: "freeze", chance: 0.5, dur: 0.6 }, 0)), end: (x, y) => A.puff("shard", x, y, 10, "ice") }); },
    sp: {
      start(A, K, c) {
        along(c, 6, (x, y, u, i) => A.later(i * 25, () => { const s = U.spr(A.sc, ART.iceLance(A.sc), x, y, { depth: 28, rot: c.ang }); A.sc.tweens.add({ targets: s, alpha: 0, duration: 400, delay: 600, onComplete: () => s.destroy() }); A.puff("shard", x, y, 2, "ice"); }));
        onLine(A, c).forEach((t) => (A.hit(t, N.md, { el: "ice", kb: 0 }), t.statuses.apply({ type: "freeze", chance: 1, dur: 1.2 }, 0)));
        A.later(180, () => M.pop(A, "ice", c.ex, c.ey, 3, N.md));
      },
    },
  },
  "W12+M06": {
    n: "서리 심지 볼트",
    d: "꽂힌 볼트에서 서리가 퍼져 그 둘레 땅에 얼음 가시가 돋는다. 특수: 꿰뚫은 줄 아래 땅을 따라 얼음 가시가 줄지어 솟고, 박힌 끝에서 서리 물결이 양쪽으로 번진다",
    shot(A, K, C, pr) { bolt(A, K, pr, { el: "ice", key: U.shardKey(A.sc), ms: 200, go: (x, y, t) => { const g = t ? gy(t) : ground(A, x, y + 10); for (const d of [-1, 1]) M.frostWave(A, x, g, d, { n: 2, m: N.lt, gap: 14 }); } }); },
    sp: { start(A, K, c) { along(c, 8, (x, y, u, i) => A.later(i * 25, () => { const g = ground(A, x, Math.max(y + 20, K.p.body.y)); Math.abs(g - y) < 100 && (A.spikeAt(x, g, 12, !0), A.K.trect(x - 10, x + 10, g - 30, g + 4).forEach((t) => (A.hit(t, N.lt, { el: "ice", up: 160 }), U.chill(t, 0.5, 2)))); })); const g = ground(A, c.ex, c.ey + 20); A.later(220, () => { for (const d of [-1, 1]) M.frostWave(A, c.ex, g, d, { n: 5, m: N.md, gap: 16 }); }); } },
  },
  "W12+M07": {
    n: "빙벽 박는 볼트",
    d: "볼트가 땅에 꽂히면 그 자리에서 빙벽이 솟고(적에게 꽂히면 그 적 뒤에서), 벽에 꽂히면 얼음 덩어리가 돋아 발판이 넓어진다. 특수: 박힌 볼트 끝에 빙벽이 솟고, 꿰뚫린 적들이 모두 그 벽 쪽으로 밀려가 처박힌다",
    shot(A, K, C, pr) { const dir = Math.sign(pr.vx) || fd(K); U.ride(A, K, pr, { el: "ice", key: U.shardKey(A.sc), face: 1, hit: (t) => M.iceWall(A, K, tx(t) + dir * 14, gy(t), { life: 3, rise: N.lt, cap: 4 }), end: (x, y) => M.iceWall(A, K, x - dir * 6, y + 10, { life: 3, rise: N.lt, cap: 4 }) }); },
    sp: {
      start(A, K, c) {
        const g = ground(A, c.ex, c.ey + 20), x = c.ex - fd(K) * 8;
        M.iceWall(A, K, x, g, { life: 3.5, rise: N.md, cap: 8, sx: 1.2, sy: 1.2 });
        onLine(A, c).forEach((t) => { if (t.kind === "boss") return; t.body.vx = Math.sign(x - tx(t)) * Math.min(700, Math.abs(x - tx(t)) * 6); A.later(220, () => !t.dead && (A.hit(t, N.md, { el: "ice", st: { stun: 0.6 } }), A.puff("shard", tx(t), ty(t), 6, "ice"))); });
      },
    },
  },
  "W12+M08": {
    n: "서리 맥동 볼트",
    d: "볼트 끝에 서리 구슬이 꿰여 꽂히고, 꽂힌 채 세 번 냉기를 내뿜어 둘레를 얼린다. 특수: 박힌 볼트 끝에 커다란 서리 구가 박혀 오래 냉기를 내뿜고, 꿰뚫린 적들은 얼어붙는다",
    shot(A, K, C, pr) { bolt(A, K, pr, { ride: U.orbKey(A.sc, "ice", 0), key: U.orbKey(A.sc, "ice", 1), el: "ice", ms: 900, frame: (x, y, a) => { const k = Math.floor(a / 0.3); k > (pr._wzK ?? -1) && ((pr._wzK = k), A.nova(x, y, 26, N.tick, { el: "ice", snd: 0 }).forEach?.((t) => U.chill(t, 0.4, 1.6))); }, go: (x, y) => M.pop(A, "ice", x, y, 1, N.lt) }); },
    sp: { start(A, K, c) { onLine(A, c).forEach((t) => t.statuses.apply({ type: "freeze", chance: 1, dur: 1 }, 0)); stick(A, c.ex, c.ey, null, { key: U.orbKey(A.sc, "ice", 3), ms: 2200, frame: (x, y, a) => { const k = Math.floor(a / 0.35); k > (c._k ?? -1) && ((c._k = k), A.nova(x, y, 46, N.lt, { el: "ice", snd: 0 }).forEach?.((t) => U.chill(t, 0.6, 2))); }, go: (x, y) => M.pop(A, "ice", x, y, 3, N.md) }); } },
  },
  "W12+M09": {
    n: "방전 볼트",
    d: "볼트가 번개를 끌고 날아가 꽂히고, 꽂힌 볼트가 두 번 방전해 둘레로 짧은 번개를 뻗는다. 특수: 꿰뚫은 한 줄이 통째로 번개 줄이 되어 번쩍이고, 박힌 끝에서 사방으로 번개가 터져 나간다",
    shot(A, K, C, pr) { bolt(A, K, pr, { el: "lightning", ms: 500, trail: (R) => Math.random() < 0.5 && A.bolt(R.x, R.y, R.x - Math.sign(pr.vx) * 10, R.y + rnd(-4, 4), "lightning", 1, 60), frame: (x, y, a) => { const k = Math.floor(a / 0.24); k > (pr._wzK ?? -1) && ((pr._wzK = k), M.zapLine(A, x, y, rnd(0, PI * 2), { len: 50, m: N.tick * 1.5, w: 1 })); }, go: (x, y) => A.puff("spark", x, y, 6, "lightning") }); },
    sp: { start(A, K, c) { A.bolt(c.sx, c.sy, c.ex, c.ey, "lightning", 4, 300), A.bolt(c.sx, c.sy, c.ex, c.ey, "lightning", 1, 240); onLine(A, c).forEach((t) => A.hit(t, N.md, { el: "lightning", st: { stun: 0.4 } })); for (let i = 0; i < 6; i++) A.later(100, () => M.zapLine(A, c.ex, c.ey, (i / 6) * PI * 2, { len: 70, m: N.lt, w: 2 })); } },
  },
  "W12+M10": {
    n: "피뢰 볼트",
    d: "꽂힌 볼트가 피뢰침이 되어 한 박자 뒤 그 자리로 하늘에서 벼락이 떨어진다. 특수: 박힌 볼트에 벼락이 세 번 연달아 떨어지고, 그때마다 꿰뚫은 줄을 따라 번개가 흐른다",
    shot(A, K, C, pr) { bolt(A, K, pr, { el: "lightning", ms: 350, frame: (x, y, a) => (a * 12) % 1 < 0.3 && A.puff("spark", x, y - 4, 1, "lightning"), go: (x, y, t) => M.thunder(A, x, { m: N.md, delay: 0, y: t ? gy(t) : y + 10, cloud: 0 }) }); },
    sp: { start(A, K, c) { for (let k = 0; k < 3; k++) A.later(150 + k * 220, () => { A.bolt(c.ex + rnd(-6, 6), c.ey - 200, c.ex, c.ey, "lightning", 4, 200), A.flash(c.ex, c.ey, 16, "lightning", 140), A.snd("lightning", 0.8); A.nova(c.ex, c.ey, 34, N.md, { el: "lightning", snd: 0 }); A.bolt(c.ex, c.ey, c.sx, c.sy, "lightning", 2, 160); onLine(A, c).forEach((t) => A.hit(t, N.lt, { el: "lightning", kb: 0 })); }); } },
  },
  "W12+M11": {
    n: "사슬 번개 볼트",
    d: "볼트가 꽂힌 적에게서 번개가 곁의 적들에게 꺾여 튄다(셋까지). 특수: 꿰뚫린 적들끼리 번개 사슬로 줄줄이 이어져 함께 지져지고, 마지막 적에서 둘레로 더 튄다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "lightning", hit: (t, x, y) => A.chain(x, y, 3, { el: "lightning", m: N.lt, r: 110 }) }); },
    sp: {
      start(A, K, c) {
        const ts = onLine(A, c);
        ts.forEach((t, i) => A.later(i * 50, () => { const p = i ? ts[i - 1] : null; A.bolt(p ? tx(p) : c.sx, p ? ty(p) : c.sy, tx(t), ty(t), "lightning", 3, 220); A.hit(t, N.md * (1 + ts.length * 0.15), { el: "lightning", st: { stun: 0.4 } }); }));
        const L = ts[ts.length - 1];
        L && A.later(ts.length * 50 + 60, () => A.chain(tx(L), ty(L), 3, { el: "lightning", m: N.md, r: 120 }));
      },
    },
  },
  "W12+M12": {
    n: "뇌구 볼트",
    d: "볼트 끝에 번개 구슬이 꿰여 꽂히고, 꽂힌 자리에서 구슬이 떠올라 잠시 가까운 적을 지진다. 특수: 박힌 볼트 끝에서 커다란 번개 구슬이 떠올라 오래 둘레를 지지고, 꿰뚫은 줄 쪽 적들에게도 번개를 튀긴다",
    shot(A, K, C, pr) { bolt(A, K, pr, { ride: U.orbKey(A.sc, "lightning", 0), el: "lightning", ms: 60, go: (x, y) => M.sparkOrb(A, x, y - 12, { s: 1, dur: 1.4, every: 0.3, m: N.tick * 1.5, r: 70 }) }); },
    sp: { start(A, K, c) { M.sparkOrb(A, c.ex, c.ey - 16, { s: 3, dur: 3, every: 0.22, m: N.lt, r: Math.min(160, Math.hypot(c.ex - c.sx, c.ey - c.sy)), n: 3 }); } },
  },
  "W12+M13": {
    n: "바람 볼트",
    d: "볼트 뒤로 바람 칼날 둘이 바짝 따라 날아가 같은 길을 연달아 벤다. 특수: 꿰뚫은 줄을 따라 바람 칼날이 연달아 휙휙 날아가 박힌 끝까지 벤다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx); for (let k = 1; k <= 2; k++) A.later(k * 60, () => { const P = M.windBlade(A, pr.x - Math.cos(a) * 12, pr.y - Math.sin(a) * 12, a, { m: N.tick * 2, speed: 560, life: 0.5, scale: 0.9 }); P.r = 8; }); },
    sp: { start(A, K, c) { const L = Math.hypot(c.ex - c.sx, c.ey - c.sy); for (let k = 0; k < 4; k++) A.later(k * 60, () => { const P = M.windBlade(A, c.sx, c.sy, c.ang, { m: N.md, speed: 600, life: Math.max(0.15, L / 600), scale: 1.3 }); P.r = 12; }); } },
  },
  "W12+M14": {
    n: "회오리 볼트",
    d: "볼트가 꽂힌 자리에서 작은 회오리가 일어 둘레 적을 빨아들인다. 특수: 박힌 볼트 끝에서 큰 회오리가 일어나 꿰뚫은 줄을 따라 내 쪽으로 굴러오며 적들을 휘말아 온다",
    shot(A, K, C, pr) { bolt(A, K, pr, { el: "wind", ms: 60, go: (x) => A.tornado(x, { vx: 0, dur: 0.9, scale: 0.6, m: N.tick, force: 900, lift: -80 }) }); },
    sp: { start(A, K, c) { A.tornado(c.ex, { dir: c.ex > c.sx ? -1 : 1, vx: 140, dur: Math.min(1.6, Math.abs(c.ex - c.sx) / 140 + 0.2), scale: 1, m: N.dot * 2, force: 1200, lift: -200 }); } },
  },
  "W12+M15": {
    n: "공기 폭탄 볼트",
    d: "볼트가 꽂히는 순간 공기가 '펑' 터져 둘레 적을 사방으로 밀쳐 낸다. 특수: 쏘는 반동이 뒤로 돌풍을 일으키고, 박힌 볼트 끝에서 공기가 크게 터져 둘레 적과 투사체를 날린다",
    shot(A, K, C, pr) { bolt(A, K, pr, { el: "wind", ms: 30, go: (x, y) => { A.spiral(x, y, 18, "wind"); for (const d of [-1, 1]) A.gust({ x, y: y + 6, dir: d, w: 50, m: N.tick, kb: 320, up: 120 }); } }); },
    sp: {
      start(A, K, c) {
        A.gust({ x: K.p.cx, y: K.p.body.y - 14, dir: -fd(K), w: 80, m: N.tick, kb: 300, up: 60 });
        A.later(60, () => { U.burst(A.sc, "wind", 2, c.ex, c.ey), A.spiral(c.ex, c.ey, 34, "wind"); for (const d of [-1, 1]) A.gust({ x: c.ex, y: c.ey + 8, dir: d, w: 100, m: N.md, kb: 620, up: 220 }); for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.hypot(pr.x - c.ex, pr.y - c.ey) < 100 && A.sc.projectiles.kill(pr); });
      },
    },
  },
  "W12+M16": {
    n: "솟바람 볼트",
    d: "볼트가 꽂힌 자리(적에게 꽂히면 그 발밑)에서 바람 기둥이 솟아 그 위 적을 띄운다. 특수: 박힌 볼트 발판 아래에서 바람 기둥이 솟아, 발판 둘레 적을 띄우고 나도 그 바람을 타고 오를 수 있다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "wind", hit: (t) => A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.lt, up: 440, r: 22 }), end: (x, y) => A.updraft({ x, gy: ground(A, x, y + 10), self: 0, m: N.lt, up: 440, r: 22 }) }); },
    sp: { start(A, K, c) { const x = c.ex - fd(K) * 12, g = ground(A, x, c.ey + 40); A.updraft({ x, gy: g, self: 0, m: N.md, up: 520, r: 30 }); A.K.ent({ dur: 1.6, upd: () => Math.abs(K.p.cx - x) < 24 && K.p.body.y > c.ey - 10 && K.p.body.y < g + 4 && (K.p.body.vy = Math.min(K.p.body.vy, -420)) }); for (let k = 0; k < 6; k++) A.later(k * 160, () => M.windStreak(A, x + rnd(-14, 14), g - rnd(0, 60), -PI / 2, 1)); } },
  },
  "W12+M17": {
    n: "돌 박는 볼트",
    d: "볼트 끝의 돌덩이가 꽂힌 적의 몸에 박혀 무겁게 짓눌러 굼뜨게 하고, 잠시 뒤 부서지며 다시 친다. 특수: 박힌 볼트 끝에서 바위가 튀어나와 꿰뚫은 줄을 따라 내 쪽으로 굴러오며 적들을 깔아뭉갠다",
    shot(A, K, C, pr) { bolt(A, K, pr, { ride: ART.boulder(A.sc), key: ART.boulder(A.sc), scale: 0.5, el: "earth", ms: 700, frame: (x, y) => A.K.tin(x, y, 12).forEach((t) => t.statuses?.apply({ type: "chill", chance: 1, dur: 0.2, power: 0.5 }, 0)), go: (x, y, t) => { A.puff("rock", x, y, 8, "earth"); t ? A.hit(t, N.md, { el: "earth", kb: 120 }) : A.boom(x, y, 20, N.lt, { el: "earth", snd: "thud" }); } }); },
    sp: { start(A, K, c) { const g = ground(A, c.ex, c.ey + 20), d = c.ex > c.sx ? -1 : 1; A.puff("rock", c.ex, g, 10, "earth"); const P = U.fly(A, { key: ART.boulder(A.sc), x: c.ex, y: g - 12, vx: d * 240, vy: 0, life: 1.4, r: 12, m: N.sp, el: "earth", pierce: 9, cd: 0.5, kb: 300, up: 140, spinV: d * 9, terrain: !1, tick: (P) => { P.y = A.gy(P.x, P.y) - 12; Math.abs(P.x - K.p.cx) < 16 && P.kill("me"); }, end: (px, py) => A.boom(px, py, 24, N.lt, { el: "earth", snd: "thud" }) }); P.s.setScale(1.2); } },
  },
  "W12+M18": {
    n: "가시 볼트",
    d: "볼트가 꽂힌 자리(적에게 꽂히면 그 발밑)에서 돌가시 셋이 솟는다. 특수: 꿰뚫은 줄 아래 땅을 따라 돌가시가 쏜 자리에서 박힌 끝까지 차례로 솟는다",
    shot(A, K, C, pr) { const go = (x, g) => { for (let i = -1; i <= 1; i++) A.spikeAt(x + i * 9, g, 14 - Math.abs(i) * 4); A.K.trect(x - 14, x + 14, g - 30, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 260 })); }; U.ride(A, K, pr, { el: "earth", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 10)) }); },
    sp: { start(A, K, c) { along(c, 8, (x, y, u, i) => A.later(i * 30, () => { const g = ground(A, x, Math.max(y + 20, K.p.body.y)); if (Math.abs(g - y) > 110) return; A.spikeAt(x, g, 18 + (i % 2) * 6); A.K.trect(x - 10, x + 10, g - 36, g + 4).forEach((t) => A.hit(t, N.md, { el: "earth", up: 320 })); })); } },
  },
  "W12+M19": {
    n: "쐐기 볼트",
    d: "볼트가 땅에 쐐기처럼 박혀, 박힌 자리에서 땅이 짧게 갈라지고 그 위 적이 튀어 오른다. 특수: 박힌 볼트 끝을 쐐기 삼아 땅이 양쪽으로 크게 갈라진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", end: (x, y) => M.fissure(A, x, ground(A, x, y + 10), Math.sign(pr.vx) || fd(K), { n: 3, m: N.lt, gap: 16, shake: 2 }) }); },
    sp: { start(A, K, c) { const g = ground(A, c.ex, c.ey + 20); A.later(120, () => { for (const d of [-1, 1]) M.fissure(A, c.ex, g, d, { n: 5, m: N.md, gap: 20, shake: 7 }); }); } },
  },
  "W12+M20": {
    n: "돌손 볼트",
    d: "볼트에 꽂힌 적을 땅에서 솟은 돌손이 붙잡아 그 자리에 묶어 둔다. 특수: 박힌 볼트 끝 아래에서 커다란 돌손이 솟고, 꿰뚫린 적들을 그 손이 차례로 움켜쥔다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "earth", hit: (t) => !(t._wzHd > U.now()) && ((t._wzHd = U.now() + 1500), A.hand(tx(t), { t, m: N.tick, grab: 0.9 })) }); },
    sp: { start(A, K, c) { A.hand(c.ex, { m: N.md, grab: 1.2, scale: 1.5, y: c.ey + 20 }); onLine(A, c).forEach((t, i) => A.later(i * 70, () => !t.dead && A.hand(tx(t), { t, m: N.lt, grab: 1 }))); } },
  },
  "W12+M21": {
    n: "산탄 독 볼트",
    d: "볼트가 꽂히는 순간 터지며 독침이 부채꼴로 튀어 둘레 적에게 박힌다. 특수: 꿰뚫은 줄 양옆으로 독침이 일제히 돋아 쏘아진다",
    shot(A, K, C, pr) { const a = Math.atan2(pr.vy, pr.vx); bolt(A, K, pr, { el: "poison", ms: 20, go: (x, y) => { for (let i = 0; i < 6; i++) M.thorn(A, x, y, a + PI + (i - 2.5) * 0.4, { m: N.tick * 1.5, p: 1, speed: 360, life: 0.3 }); } }); },
    sp: { start(A, K, c) { along(c, 6, (x, y, u, i) => A.later(i * 15, () => { for (const s of [-1, 1]) M.thorn(A, x, y, c.ang + s * PI / 2 + rnd(-0.2, 0.2), { m: N.lt, p: 2, speed: 360, life: 0.35 }); })); } },
  },
  "W12+M22": {
    n: "독김 볼트",
    d: "꽂힌 볼트의 구멍에서 독 김이 새어 나와 둘레에 독구름이 피어난다. 특수: 꿰뚫은 한 줄을 따라 독안개가 길게 피어올라 한 줄의 독구름이 된다",
    shot(A, K, C, pr) { bolt(A, K, pr, { el: "poison", ms: 700, frame: fizz("poison", "smoke")(A), go: (x, y) => A.cloud(x, y, 22, 2, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }) }); },
    sp: { start(A, K, c) { along(c, 6, (x, y, u, i) => A.later(i * 30, () => A.cloud(x, y, 20, 3.5, { m: N.dot, el: "poison", st: { poison: 1 } }))); } },
  },
  "W12+M23": {
    n: "썩은 볼트",
    d: "볼트에 꽂힌 상처가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 꿰뚫린 적들이 모두 썩어 들고 파리 떼가 그 위로 몰려든다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "poison", hit: (t) => M.rot(A, t, { p: 0.2 }) }); },
    sp: { start(A, K, c) { onLine(A, c).forEach((t) => (M.rot(A, t, { p: 0.45, poison: 2 }), A.puff("drop", tx(t), ty(t), 8, "poison"))); } },
  },
  "W12+M24": {
    n: "독즙 볼트",
    d: "꽂힌 볼트에서 독즙이 흘러내려 그 아래 땅에 독 웅덩이가 고인다. 특수: 박힌 볼트 끝 아래로 독즙이 쏟아져 넓은 독 늪이 번진다",
    shot(A, K, C, pr) { bolt(A, K, pr, { el: "poison", ms: 300, frame: (x, y) => Math.random() < 0.4 && A.puff("drop", x, y, 1, "poison"), go: (x, y, t) => A.pool(x, 18, 2.5, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: (t ? gy(t) : ground(A, x, y + 10)) - 4 }) }); },
    sp: { start(A, K, c) { const g = ground(A, c.ex, c.ey + 20); for (let k = 0; k < 6; k++) A.later(k * 50, () => A.puff("drop", c.ex + rnd(-6, 6), c.ey + k * 4, 2, "poison")); A.later(300, () => A.pool(c.ex, 48, 5, { m: N.dot * 1.2, el: "poison", fx: "bubble", slow: 1, st: { poison: 2 }, y: g - 4 })); } },
  },
  "W12+B04": {
    n: "주머니 꽂는 볼트",
    d: "볼트에 역병 주머니가 매달려 날아가 꽂히고, 꽂힌 채 부풀다 터져 독이 쏟아진다. 특수: 박힌 볼트 끝에 커다란 주머니가 매달려 부풀다 크게 터진다",
    shot(A, K, C, pr) { bolt(A, K, pr, { ride: ART.sack(A.sc), key: ART.sack(A.sc), el: "poison", ms: 400, go: (x, y) => M.sackBurst(A, x, y, { m: N.md, r: 34, dur: 3 }) }); },
    sp: { start(A, K, c) { stick(A, c.ex, c.ey + 10, null, { key: ART.sack(A.sc), scale: 1.6, ms: 500, frame: (x, y, a) => Math.random() < 0.3 && A.puff("bubble", x, y, 1, "poison"), go: (x, y) => M.sackBurst(A, x, y, { m: N.sp, r: 60, dur: 4 }) }); } },
  },
  "W12+M25": {
    n: "빛 창 볼트",
    d: "볼트가 빛의 창이 되어 곧게 날아가 앞의 적들을 꿰뚫는다(죽지 않는 것에게 두 배). 특수: 겨눈 줄로 거대한 빛의 창이 꿰뚫고 지나가, 박힌 끝에서 빛이 터진다",
    shot(A, K, C, pr) { pr.pierce = Math.max(pr.pierce, 3); U.ride(A, K, pr, { key: ART.lightLance(A.sc), el: "light", hide: 1, face: 1, once: !1, hit: (t) => A.hit(t, N.lt, { el: "light", undead: 2, kb: 0 }) }); },
    sp: { start(A, K, c) { const L = Math.hypot(c.ex - c.sx, c.ey - c.sy), P = M.lightLance(A, c.sx, c.sy, c.ang, { m: N.sp, speed: 900, life: Math.max(0.12, L / 900) }); P.s.setScale(2, 1.6); A.later(Math.max(120, (L / 900) * 1000), () => M.pop(A, "light", c.ex, c.ey, 2, N.md)); } },
  },
  "W12+M26": {
    n: "빛 거두는 볼트",
    d: "볼트에 꽂힌 적에게서 빛 알갱이가 떨어져 나와 내게 날아와 체력을 채운다. 특수: 꿰뚫린 적들 모두에게서 빛이 솟아 줄을 거슬러 내게 몰려온다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "light", hit: (t) => M.motes(A, tx(t), ty(t), 2, N.heal * 0.7) }); },
    sp: { start(A, K, c) { onLine(A, c).forEach((t) => (A.rays(tx(t), ty(t), 16, "light", 6), A.hit(t, N.lt, { el: "light", undead: 2 }), M.motes(A, tx(t), ty(t), 4, N.heal))); } },
  },
  "W12+M27": {
    n: "섬광탄 볼트",
    d: "꽂힌 볼트가 깜박이다가 한 박자 뒤 하얗게 번쩍여 둘레 적이 멈칫한다. 특수: 박힌 볼트 끝이 섬광탄이 되어 크게 터져 둘레 적들이 눈이 먼다",
    shot(A, K, C, pr) { bolt(A, K, pr, { el: "light", ms: 400, frame: (x, y, a) => (a * 10) % 1 < 0.4 && A.puff("star", x, y, 1, "light"), go: (x, y) => { A.flash(x, y, 22, "light", 180); A.K.tin(x, y, 34).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.5 }, 0)); } }); },
    sp: { start(A, K, c) { stick(A, c.ex, c.ey, null, { key: U.orbKey(A.sc, "light", 1), ms: 300, go: (x, y) => A.flashAll({ x, y, r: 120, stun: 1.4, m: N.md }) }); } },
  },
  "W12+M28": {
    n: "심판 볼트",
    d: "꽂힌 볼트 자리에 빛의 표식이 그려지고, 한 박자 뒤 빛기둥이 내리꽂힌다. 특수: 꿰뚫은 줄을 따라 빛기둥이 차례로 내리꽂히고, 박힌 끝에는 굵은 기둥이 떨어진다",
    shot(A, K, C, pr) { const go = (x, g) => A.pillar(x, { m: N.md, delay: 300, w: 9, gy: g }); U.ride(A, K, pr, { el: "light", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 10)) }); },
    sp: { start(A, K, c) { along(c, 4, (x, y, u, i) => i < 4 && A.pillar(x, { m: N.lt, delay: 60 + i * 70, w: 8, gy: ground(A, x, Math.max(y + 20, K.p.body.y)), warn: 0 })); A.pillar(c.ex, { m: N.sp, delay: 340, w: 16, gy: ground(A, c.ex, c.ey + 20), warn: 0 }); } },
  },
  "W12+M29": {
    n: "그림자 볼트",
    d: "볼트에 꽂힌 적의 그림자가 땅에서 떨어져 나와 그림자 구로 뭉쳐 다른 적을 쫓는다. 특수: 꿰뚫린 적들의 그림자가 줄을 따라 박힌 끝으로 빨려 들어 큰 그림자 구로 뭉쳐 날아간다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", hit: (t) => M.shadowBall(A, tx(t), gy(t) - 10, -PI / 2, { s: 0, speed: 160, m: N.lt, home: 5 }) }); },
    sp: { start(A, K, c) { const ts = onLine(A, c); ts.forEach((t) => { const s = A.img("vx_px", tx(t), gy(t) - 1, { tint: 0x140a20, life: 1 }).setScale(t.body.w, 2); A.sc.tweens.add({ targets: s, x: c.ex, y: c.ey, scaleX: 3, scaleY: 3, duration: 240, onComplete: () => s.destroy() }); A.hit(t, N.lt, { el: "dark" }); }); A.later(260, () => M.shadowBall(A, c.ex, c.ey, c.ang + PI, { s: ts.length > 1 ? 3 : 2, speed: 180, life: 2.4, m: N.sp, home: 3 })); } },
  },
  "W12+M30": {
    n: "넋 꿰는 볼트",
    d: "볼트에 꽂힌 적의 넋이 빠져나와 내게 날아와 체력을 채운다. 특수: 꿰뚫린 적들의 넋이 줄줄이 뽑혀 나와 꿰뚫은 줄을 거슬러 내게 들어온다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", hit: (t) => M.souls(A, t, 1, N.heal * 0.7) }); },
    sp: { start(A, K, c) { onLine(A, c).forEach((t, i) => A.later(i * 60, () => !t.dead && (M.souls(A, t, 2, N.heal), A.hit(t, N.lt, { el: "dark", stag: 0.5 })))); } },
  },
  "W12+M31": {
    n: "낙인 볼트",
    d: "볼트에 꽂힌 적의 머리 위에 저주 낙인이 두 겹 새겨진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 꿰뚫린 적들에게 낙인이 세 겹씩 새겨지고, 줄 끝에 가까운 적부터 차례로 터진다",
    shot(A, K, C, pr) { U.ride(A, K, pr, { el: "dark", hit: (t) => M.brand(A, t, 2) }); },
    sp: { start(A, K, c) { const ts = onLine(A, c); ts.forEach((t) => M.brand(A, t, 3)); [...ts].reverse().forEach((t, i) => A.later(300 + i * 90, () => !t.dead && M.brandPop(A, t, N.md))); } },
  },
  "W12+M32": {
    n: "그림자 손 볼트",
    d: "볼트가 꽂힌 자리 땅에서 그림자 손이 솟아 그 위 적을 붙잡는다. 특수: 꿰뚫은 줄 아래 땅에서 그림자 손들이 줄지어 솟아 위의 적들을 붙잡고, 박힌 끝에는 어둠의 점이 생긴다",
    shot(A, K, C, pr) { const go = (x, g) => { const t = A.K.trect(x - 16, x + 16, g - 40, g + 4)[0]; t ? M.shadowHand(A, t, { m: N.lt, hold: 0.6 }) : A.puff("wisp", x, g - 2, 4, "dark"); }; U.ride(A, K, pr, { el: "dark", hit: (t) => go(tx(t), gy(t)), end: (x, y) => go(x, ground(A, x, y + 10)) }); },
    sp: {
      start(A, K, c) {
        along(c, 4, (x, y, u, i) => A.later(i * 50, () => { const g = ground(A, x, Math.max(y + 20, K.p.body.y)), s = U.spr(A.sc, ART.shadowHand(A.sc), x, g + 22, { depth: 24, origin: [0.5, 1] }); A.sc.tweens.add({ targets: s, y: g + 4, duration: 130, yoyo: !0, hold: 400, onComplete: () => s.destroy() }); A.K.trect(x - 12, x + 12, g - 40, g + 4).forEach((t) => M.shadowHand(A, t, { m: N.lt, hold: 0.6 })); }));
        A.later(250, () => A.vortex(c.ex, c.ey, { r: 100, dur: 1, m: N.tick, every: 0.35, force: 900, boom: 40, bm: N.md }));
      },
    },
  },
};
