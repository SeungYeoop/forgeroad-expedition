// 무기+마법 조합책: 건틀릿(W10) 줄 — 빠른 연타 · 특수 「붙잡아 던지기」(앞의 적을 잡아 머리 위로 들었다가 내던짐 · 못 잡으면 곧은 주먹)
//   건틀릿 = 주먹으로 마법을 쳐 날리고 · 쥐어 터뜨리고 · 잡은 적에게 마법을 입혀 통째로 던진다
//   특수: c.tgt 있으면 ph 1 들어 올림(0.3초, 머리 위) → ph 2 던짐(적이 dir·560으로 날아감) · 없으면 잽 둘 → c.punched(곧은 주먹 순간, 단계 안 바뀜)
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const fwd = (K, a = 0) => (fd(K) > 0 ? a : PI - a);
const fist = (K, k = 1) => ({ x: K.p.cx + fd(K) * 20 * k, y: K.p.body.y - 20 });
const over = (K) => ({ x: K.p.cx, y: K.p.body.y - 52 }); // 머리 위로 든 적 자리
const ground = (A, x, y) => A.gy(x, y - 10);
// 단계: 들어 올림 · 던짐 · 곧은 주먹(한 번)
const lift = (ph) => ph === 1;
const toss = (ph) => ph === 2;
const punch = (c) => c.punched && !c._pd && (c._pd = 1);
// 던진 적을 따라다님: fn(x, y, dt) · 떨어지면(또는 시간) land(x, g)
function fly(A, t, o = {}) {
  let age = 0, done = !1;
  A.K.ent({ dur: o.dur ?? 1, upd: (e, dt) => {
    if (done) return;
    age += dt;
    if (t.dead) return void ((done = !0), (e.t = 0), o.land?.(tx(t), gy(t)));
    o.fn?.(tx(t), ty(t), dt, age);
    if (age > 0.15 && t.body.onGround) (done = !0), (e.t = 0), o.land?.(tx(t), gy(t));
  }, end: () => done || ((done = !0), o.land?.(tx(t), gy(t))) });
}
// 든 적을 따라다니는 그림 (들어 올린 동안)
function wrap(A, K, c, key, o = {}) {
  const t = c.tgt, s = U.spr(A.sc, key, tx(t), ty(t), { depth: 29, scale: o.scale, alpha: o.alpha });
  c._w = s;
  A.K.ent({ dur: 2, upd: (e) => { if (!s.active || t.dead) return void (e.t = 0); s.setPosition(tx(t) + (o.dx ?? 0), ty(t) + (o.dy ?? 0)); o.spin && s.setRotation(s.rotation + o.spin); }, end: () => o.keep || s.destroy() });
  return s;
}
const unwrap = (c) => (c._w?.destroy(), (c._w = null));
// 주먹 앞에 맺혔다 쳐 날림
function knock(A, K, key, o) {
  const q = fist(K, 0.6), s = U.spr(A.sc, key, q.x, q.y, { depth: 28, alpha: 0.4 });
  A.sc.tweens.add({ targets: s, alpha: 1, x: fist(K, 1.1).x, duration: 70, onComplete: () => { s.destroy(); A.shake(2); o.go(fist(K, 1.2).x, q.y); } });
}

export const W10 = {
  "W10+M01": {
    n: "화구 주먹",
    d: "주먹이 닿을 때마다 너클에서 불꽃이 터지고, 마지막 주먹 앞에 맺힌 화염구를 그대로 쳐서 곧게 날려 보낸다. 특수: 잡아 든 적의 몸이 불길에 휩싸여 커다란 불덩이가 되고, 던지면 불덩이째 날아가 떨어진 곳에서 폭발한다 — 못 잡으면 주먹에서 큰 화염구가 곧게 날아간다",
    strike(A, K, C) {
      const q = fist(K);
      A.puff("flame", q.x, q.y, 3, "fire");
      U.lastHit(C, K) && knock(A, K, U.orbKey(A.sc, "fire", 1), { go: (x, y) => U.fly(A, { key: U.orbKey(A.sc, "fire", 1), x, y, ang: fwd(K, 0), speed: 520, life: 0.6, r: 8, m: N.tick, el: "fire", trail: "fire", end: (px, py) => M.pop(A, "fire", px, py, 1, N.md) }) });
    },
    sp: {
      tick(A, K, c) { punch(c) && U.fly(A, { key: U.orbKey(A.sc, "fire", 2), x: fist(K, 1.4).x, y: fist(K).y, ang: fwd(K, 0), speed: 460, life: 0.8, r: 12, m: N.lt, el: "fire", trail: "fire", end: (px, py) => M.pop(A, "fire", px, py, 2, N.big) }); },
      ph(A, K, c, ph) {
        if (lift(ph) && c.tgt) wrap(A, K, c, U.orbKey(A.sc, "fire", 3), { spin: 0.1 });
        if (toss(ph) && c.tgt) fly(A, c.tgt, { fn: (x, y) => A.puff("flame", x, y, 2, "fire"), land: (x, g) => (unwrap(c), M.pop(A, "fire", x, g - 12, 3, N.big), A.pool(x, 26, 2, { m: N.dot, st: { burn: 1 }, y: g - 4 })) });
      },
      end(A, K, c) { c.ph < 2 && unwrap(c); },
    },
  },
  "W10+M02": {
    n: "불고리 팔찌",
    d: "주먹을 지를 때마다 팔목에 불꽃 고리가 하나씩 감기고(셋까지), 마지막 주먹에 고리들이 원반처럼 앞으로 쏘아져 굴러간다. 특수: 잡아 든 적을 불꽃 고리 여러 겹에 가둬 들고, 던지면 고리가 함께 돌며 날아가 태운다 — 못 잡으면 고리 셋을 앞으로 굴린다",
    strike(A, K, C) {
      const S = U.stash(A, K, "rg", { el: "fire", max: 3, life: 3, key: () => ART.orb(A.sc, "fire", 0), pos: (K, i) => { const a = A.sc.time.now / 90 + i * 2.1; return { x: fist(K, 0.5).x + Math.cos(a) * 6, y: fist(K).y + Math.sin(a) * 3 }; } });
      if (!U.lastHit(C, K)) return void S.add(1);
      const n = Math.max(1, S.n); S.take((s) => s.destroy());
      for (let i = 0; i < n; i++) A.later(i * 70, () => M.rollRing(A, fist(K).x, ground(A, fist(K).x, K.p.body.y), fd(K), { n: 6, R: 12, dur: 1, m: N.tick, speed: 220 }));
    },
    sp: {
      tick(A, K, c) { if (punch(c)) for (let i = 0; i < 3; i++) A.later(i * 80, () => M.rollRing(A, fist(K).x, ground(A, fist(K).x, K.p.body.y), fd(K), { n: 7, R: 16, dur: 1.4, m: N.lt, speed: 200 })); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) c._r = [14, 22].map((R, i) => M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 5 + i * 3, R, dur: 1.6, m: N.tick, spd: i ? -9 : 12 }));
        if (toss(ph) && t) fly(A, t, { land: (x, g) => { (c._r ?? []).forEach((e) => (e.t = 0)); A.nova(x, g - 14, 44, N.md, { el: "fire", st: { burn: 2 }, snd: "explosion" }); M.rollRing(A, x, g, 1, { n: 6, R: 14, dur: 1, m: N.lt }); M.rollRing(A, x, g, -1, { n: 6, R: 14, dur: 1, m: N.lt }); } });
      },
    },
  },
  "W10+M03": {
    n: "불뿜는 주먹",
    d: "주먹을 지를 때마다 주먹 끝에서 짧은 불길이 뿜어지고, 마지막 주먹에는 불길이 길게 뻗는다. 특수: 잡아 든 적을 손바닥에서 뿜는 불길로 지지고, 던지면 날아가는 적 뒤로 불꼬리가 길게 남는다 — 못 잡으면 주먹에서 큰 불길을 내뿜는다",
    strike(A, K, C) { const big = U.lastHit(C, K); M.flame(A, () => fist(K), fwd(K, 0), { n: big ? 6 : 2, dur: big ? 0.3 : 0.08, len: big ? 80 : 36, m: N.tick }); },
    sp: {
      tick(A, K, c) { punch(c) && M.flame(A, () => fist(K), fwd(K, 0), { n: 12, dur: 0.5, len: 120, m: N.lt }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) M.flame(A, () => ({ x: K.p.cx, y: K.p.body.y - 34 }), -PI / 2, { n: 8, dur: 0.3, len: 40, m: N.lt });
        if (toss(ph) && t) fly(A, t, { fn: (x, y) => A.pool(x, 10, 1.2, { m: N.tick, el: "fire", st: { burn: 1 }, y: ground(A, x, y + 20) - 4 }), land: (x, g) => A.boom(x, g - 10, 30, N.md, { el: "fire", st: { burn: 1 } }) });
      },
    },
  },
  "W10+M04": {
    n: "운석 받아치는 주먹",
    d: "마지막 주먹에 하늘에서 작은 운석이 떨어져 내리고, 주먹이 그것을 받아쳐 앞으로 낮게 튕겨 보낸다. 특수: 잡은 적을 머리 위로 들면 하늘에서 운석이 떨어져 적과 부딪히고, 적과 운석을 함께 내던진다 — 못 잡으면 떨어진 운석을 주먹으로 받아쳐 일직선으로 날린다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = fist(K, 1.2), s = U.spr(A.sc, ART.meteor(A.sc, 0), q.x - fd(K) * 30, q.y - 110, { depth: 28, rot: fwd(K, 1.2) });
      A.sc.tweens.add({ targets: s, x: q.x, y: q.y, duration: 160, ease: "Quad.easeIn", onComplete: () => { s.destroy(); A.shake(3); A.puff("rock", q.x, q.y, 6, "fire"); U.fly(A, { key: ART.meteor(A.sc, 0), x: q.x, y: q.y, ang: fwd(K, 0.05), speed: 560, life: 0.6, r: 7, m: N.md, el: "fire", face: !0, trail: "fire", pierce: 2, end: (px, py) => A.boom(px, py, 24, N.lt, { el: "fire" }) }); } });
    },
    sp: {
      tick(A, K, c) {
        if (!punch(c)) return;
        const q = fist(K, 1.3), s = U.spr(A.sc, ART.meteor(A.sc, 1), q.x - fd(K) * 40, q.y - 140, { depth: 28, rot: fwd(K, 1.2) });
        A.sc.tweens.add({ targets: s, x: q.x, y: q.y, duration: 120, ease: "Quad.easeIn", onComplete: () => { s.destroy(); A.shake(4); U.fly(A, { key: ART.meteor(A.sc, 1), x: q.x, y: q.y, ang: fwd(K, 0), speed: 620, life: 0.7, r: 10, m: N.sp, el: "fire", face: !0, trail: "fire", pierce: 9, cd: 1, end: (px, py) => A.boom(px, py, 40, N.md, { el: "fire", cam: 1 }) }); } });
      },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) A.later(150, () => { const q = over(K); M.meteor(A, q.x, { s: 1, m: N.lt, delay: 0, gy: q.y + 10, h: 150, dx: -fd(K) * 60, speed: 900, pool: 0, warn: 0 }); A.later(160, () => c.tgt && !c.tgt.dead && wrap(A, K, c, ART.meteor(A.sc, 1), { dy: -8 })); });
        if (toss(ph) && t) fly(A, t, { fn: (x, y) => A.puff("smoke", x, y, 1, "fire"), land: (x, g) => (unwrap(c), M.meteor(A, x, { s: 2, m: N.big, delay: 0, h: 40, dx: -fd(K) * 20, speed: 900, warn: 0 })) });
      },
      end(A, K, c) { c.ph < 2 && unwrap(c); },
    },
  },
  "W10+B05": {
    n: "심장 박는 주먹",
    d: "주먹 안에서 불꽃 심장이 고동쳐, 주먹이 닿을 때마다 작은 불 파동이 인다. 마지막 주먹은 심장을 적 몸에 박아 넣어 그 적에게서 세 번 고동치다 터진다. 특수: 잡아 든 적의 가슴에 커다란 불꽃 심장을 쑤셔 넣고 던지면, 날아가는 동안 고동치다 떨어진 곳에서 터진다",
    L(A, t, C, K) {
      if (!once(C, "h")) return;
      A.nova(tx(t), ty(t), 16, N.tick, { el: "fire", snd: 0 });
      U.lastHit(C, K) && !(t._wzHt > U.now()) && ((t._wzHt = U.now() + 2000), M.heart(A, K, tx(t), ty(t), { s: 0, n: 3, every: 0.4, m: N.lt, R: 26, follow: () => ({ x: tx(t), y: ty(t) }) }));
    },
    sp: {
      tick(A, K, c) { punch(c) && M.heart(A, K, fist(K, 1.6).x, fist(K).y, { s: 2, n: 3, every: 0.3, m: N.md, R: 40 }); },
      ph(A, K, c, ph) { const t = c.tgt; lift(ph) && t && M.heart(A, K, tx(t), ty(t), { s: 2, n: 3, every: 0.35, m: N.md, R: 44, follow: () => ({ x: tx(t), y: ty(t) }) }); },
    },
  },
  "W10+M05": {
    n: "얼음 송곳 주먹",
    d: "주먹을 지를 때마다 너클 앞에 얼음 송곳이 돋아 함께 찌르고, 마지막 주먹에는 주먹에서 얼음 창이 길게 뻗어 나간다. 특수: 잡아 든 적을 얼려 얼음 창처럼 곧게 내던져, 지나는 적들을 꿰뚫는다 — 못 잡으면 주먹에서 얼음 창 다발이 쏘아진다",
    strike(A, K, C) {
      const q = fist(K, 1.1);
      if (!U.lastHit(C, K)) { const s = U.spr(A.sc, ART.iceLance(A.sc), q.x, q.y, { depth: 28, rot: fwd(K, 0), scale: 0.5 }); A.sc.tweens.add({ targets: s, alpha: 0, x: q.x + fd(K) * 8, duration: 120, onComplete: () => s.destroy() }); return void A.K.tin(q.x + fd(K) * 8, q.y, 10).forEach((t) => (A.hit(t, N.tick, { el: "ice", kb: 0 }), U.chill(t, 0.3, 1.2))); }
      M.iceLance(A, q.x, q.y, fwd(K, 0), { m: N.md, speed: 520, life: 0.4 });
    },
    sp: {
      tick(A, K, c) { if (punch(c)) for (let i = -1; i <= 1; i++) M.iceLance(A, fist(K).x, fist(K).y + i * 6, fwd(K, i * 0.08), { m: N.md, speed: 560, life: 0.5 }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) (t.statuses.apply({ type: "freeze", chance: 1, dur: 1.5 }, 0), A.puff("shard", tx(t), ty(t), 10, "ice"), wrap(A, K, c, ART.iceLance(A.sc), { scale: 1.8 }).setRotation(fwd(K, 0)));
        if (toss(ph) && t) { t.body.vy = -40; const hs = new Set([t]); fly(A, t, { fn: (x, y) => { A.puff("shard", x, y, 1, "ice"); A.K.tin(x, y, 18, hs).forEach((u) => (hs.add(u), A.hit(u, N.md, { el: "ice", kb: 200 }), U.chill(u, 0.5, 2))); }, land: (x, g) => (unwrap(c), M.pop(A, "ice", x, g - 12, 2, N.md)) }); }
      },
      end(A, K, c) { c.ph < 2 && unwrap(c); },
    },
  },
  "W10+M06": {
    n: "서리 내려치는 주먹",
    d: "주먹이 닿은 자리에 서리가 엉기고, 마지막 주먹으로 땅을 내려쳐 양쪽으로 서리 가시가 번져 나간다. 특수: 던진 적이 떨어진 자리에서 사방으로 서리 물결이 번지고 — 못 잡으면 주먹으로 땅을 쳐 서리 가시가 앞으로 길게 달린다",
    strike(A, K, C) {
      const q = fist(K);
      A.puff("shard", q.x, q.y, 2, "ice");
      if (U.lastHit(C, K)) for (const d of [-1, 1]) M.frostWave(A, q.x, K.p.body.y, d, { n: 3, m: N.lt, gap: 14 });
    },
    sp: {
      tick(A, K, c) { punch(c) && (M.frostWave(A, fist(K).x, K.p.body.y, fd(K), { n: 8, m: N.md, gap: 16, step: 40 }), A.shake(3)); },
      ph(A, K, c, ph) { const t = c.tgt; toss(ph) && t && fly(A, t, { land: (x, g) => { for (const d of [-1, 1]) M.frostWave(A, x, g, d, { n: 5, m: N.md, gap: 16 }); A.puff("shard", x, g - 6, 12, "ice"); A.shake(3); } }); },
    },
  },
  "W10+M07": {
    n: "빙벽 미는 주먹",
    d: "마지막 주먹 앞에 빙벽이 솟고, 서 있는 빙벽을 주먹으로 치면 벽이 앞으로 미끄러져 나가며 적을 밀어붙인다. 특수: 앞에 빙벽이 솟고 던진 적이 그 벽에 처박혀 벽과 함께 산산이 부서진다 — 못 잡으면 빙벽을 솟게 해 주먹으로 쳐서 앞으로 밀어 보낸다",
    strike(A, K, C) {
      const W = (K.st.props ?? []).find((P) => !P.dead && P._g && Math.abs(P.x - (K.p.cx + fd(K) * 36)) < 30);
      if (W) return void ram(A, K, W, N.md);
      if (U.lastHit(C, K)) { const P = M.iceWall(A, K, K.p.cx + fd(K) * 40, K.p.body.y, { life: 4, rise: N.lt, strike: () => {} }); P._g = 1; }
    },
    sp: {
      tick(A, K, c) { if (punch(c)) { const P = M.iceWall(A, K, K.p.cx + fd(K) * 34, K.p.body.y, { life: 4, rise: 0, strike: () => {} }); A.later(90, () => ram(A, K, P, N.sp)); } },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) c._wl = M.iceWall(A, K, K.p.cx + fd(K) * 90, K.p.body.y, { life: 3, rise: N.lt });
        if (toss(ph) && t) { const W = c._wl; A.K.ent({ dur: 0.9, upd: (e) => { if (!W || W.dead || t.dead) return void (e.t = 0); if (Math.abs(tx(t) - W.x) < 14) { e.t = 0; t.body.vx = 0; A.hit(t, N.sp, { el: "ice", st: { stun: 0.8 } }); M.shatter(A, W, fd(K), { shard: N.md, shards: 8 }); } } }); }
      },
    },
  },
  "W10+M08": {
    n: "얼음 공 던지는 주먹",
    d: "주먹이 닿을 때마다 작은 서리 구슬이 튀어 나가 둘레를 얼리고, 마지막 주먹으로 서리 구를 곧게 쳐 보낸다. 특수: 잡아 든 적을 서리 구 속에 가둬 커다란 얼음 공으로 만들고, 던지면 굴러가며 길을 얼린다 — 못 잡으면 큰 서리 구를 쳐서 보낸다",
    strike(A, K, C) {
      const q = fist(K, 1.1);
      if (!U.lastHit(C, K)) return void A.nova(q.x, q.y, 14, N.tick, { el: "ice", snd: 0 }).forEach?.((t) => U.chill(t, 0.3, 1.2));
      knock(A, K, U.orbKey(A.sc, "ice", 1), { go: (x, y) => M.frostOrb(A, x, y, fwd(K, 0), { s: 1, speed: 260, life: 1, m: N.md, R: 26, dm: N.tick }) });
    },
    sp: {
      tick(A, K, c) { punch(c) && knock(A, K, U.orbKey(A.sc, "ice", 3), { go: (x, y) => M.frostOrb(A, x, y, fwd(K, 0), { s: 3, speed: 200, life: 1.6, m: N.sp, R: 44, dm: N.lt }) }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) (wrap(A, K, c, U.orbKey(A.sc, "ice", 3), { alpha: 0.8 }), t.statuses.apply({ type: "freeze", chance: 1, dur: 1.4 }, 0));
        if (toss(ph) && t) { t.body.vy = 0; fly(A, t, { dur: 1.2, fn: (x, y) => { (t._wzK = (t._wzK ?? 0) + 1) % 4 || A.spikeAt(x, ground(A, x, y + 20), 6, !0); A.K.tin(x, y, 22, new Set([t])).forEach((u) => (A.hit(u, N.lt, { el: "ice", kb: 220 }), U.chill(u, 0.5, 2))); }, land: (x, g) => (unwrap(c), M.pop(A, "ice", x, g - 12, 2, N.md)) }); }
      },
      end(A, K, c) { c.ph < 2 && unwrap(c); },
    },
  },
  "W10+M09": {
    n: "번개 너클",
    d: "주먹을 지를 때마다 너클에서 번개가 앞으로 짧게 튀고, 마지막 주먹은 굵은 번개 한 줄기를 내지른다. 특수: 잡아 든 적에게 번개를 흘려 지지는 동안 그 적 몸에서 사방으로 번개가 뻗고, 던지면 번개를 끌며 날아간다 — 못 잡으면 주먹에서 굵은 번개가 멀리 뻗는다",
    strike(A, K, C) { const q = fist(K), big = U.lastHit(C, K); M.zapLine(A, q.x, q.y, fwd(K, rnd(-0.1, 0.1)), { len: big ? 140 : 50, m: big ? N.lt : N.tick, w: big ? 3 : 1 }); },
    sp: {
      tick(A, K, c) {
        punch(c) && M.zapLine(A, fist(K).x, fist(K).y, fwd(K, 0), { len: 240, m: N.sp, w: 5, st: { stun: 0.5 } });
        const t = c.tgt;
        if (c.ph === 1 && t && U.every(K, "zz", 70)) { const a = rnd(0, PI * 2); M.zapLine(A, tx(t), ty(t), a, { len: 70, m: N.tick, w: 1 }); A.bolt(K.p.cx, K.p.body.y - 30, tx(t), ty(t), "lightning", 1, 70); }
      },
      ph(A, K, c, ph) { const t = c.tgt; toss(ph) && t && fly(A, t, { fn: (x, y) => A.bolt(x, y, x - fd(K) * 20, y + rnd(-8, 8), "lightning", 2, 80), land: (x, g) => M.pop(A, "lightning", x, g - 12, 2, N.md) }); },
    },
  },
  "W10+M10": {
    n: "벼락 어퍼",
    d: "마지막 주먹을 하늘로 치켜올리는 순간, 주먹 앞자리로 벼락이 내리꽂힌다. 특수: 잡아 든 적에게 하늘에서 벼락이 떨어져 꿰뚫고, 던진 적이 떨어진 자리에 한 번 더 벼락이 친다 — 못 잡으면 주먹 앞으로 벼락 두 줄기",
    strike(A, K, C) { U.lastHit(C, K) && (A.bolt(fist(K).x, fist(K).y, fist(K).x, fist(K).y - 40, "lightning", 2, 140), M.thunder(A, fist(K, 1.6).x, { m: N.md, delay: 60, y: K.p.body.y, cloud: 0 })); },
    sp: {
      tick(A, K, c) { punch(c) && [1.6, 3].forEach((k, i) => M.thunder(A, fist(K, k).x, { m: N.md, delay: 40 + i * 90, y: K.p.body.y, cloud: 0 })); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) A.later(200, () => !t.dead && (A.bolt(tx(t) + rnd(-6, 6), ty(t) - 200, tx(t), ty(t), "lightning", 4, 220), A.flash(tx(t), ty(t), 18, "lightning", 160), A.hit(t, N.md, { el: "lightning" }), A.snd("lightning", 0.9)));
        if (toss(ph) && t) fly(A, t, { land: (x) => M.thunder(A, x, { m: N.sp, delay: 0, y: K.p.body.y, cloud: 0, st: { stun: 0.6 } }) });
      },
    },
  },
  "W10+M11": {
    n: "방전 주먹",
    d: "주먹을 맞힐 때마다 너클에 번개가 한 겹씩 지지직 쌓이고(넷까지), 마지막 주먹에 한꺼번에 방전되어 적에서 적으로 튄다. 특수: 던진 적이 번개 덩어리가 되어 날아가며 지나는 둘레 적들에게 번개를 튀긴다 — 못 잡으면 주먹에서 방전이 둘레 적 모두에게 튄다",
    L(A, t, C, K) {
      if (!once(C, "z")) return;
      K.st.zc = Math.min(4, (K.st.zc ?? 0) + 1);
      const q = fist(K);
      for (let i = 0; i < K.st.zc; i++) A.bolt(q.x, q.y, q.x + rnd(-8, 8), q.y + rnd(-8, 8), "lightning", 1, 90);
      if (U.lastHit(C, K)) { A.chain(tx(t), ty(t), K.st.zc, { el: "lightning", m: N.lt * (1 + K.st.zc * 0.2), r: 110 }); K.st.zc = 0; }
    },
    sp: {
      tick(A, K, c) { if (punch(c)) A.K.near(fist(K).x, fist(K).y, 140, 6).forEach((t, i) => A.later(i * 40, () => (A.bolt(fist(K).x, fist(K).y, tx(t), ty(t), "lightning", 2, 160), A.hit(t, N.md, { el: "lightning", st: { stun: 0.3 } })))); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (toss(ph) && t) { const seen = new Set([t]); fly(A, t, { fn: (x, y) => { A.puff("spark", x, y, 1, "lightning"); A.K.near(x, y, 60, 2, seen).forEach((u) => (seen.add(u), A.bolt(x, y, tx(u), ty(u), "lightning", 2, 160), A.hit(u, N.md, { el: "lightning", st: { stun: 0.3 } }))); }, land: (x, g) => A.nova(x, g - 12, 30, N.lt, { el: "lightning" }) }); }
      },
    },
  },
  "W10+M12": {
    n: "뇌구 쥔 주먹",
    d: "주먹에 번개 구슬을 쥐고 칠 때마다 닿은 자리에 번개가 튀고, 마지막 주먹으로 구슬을 쳐서 앞에 띄워 둔다. 특수: 잡아 든 적 몸에 번개 구슬을 붙여 던지면, 떨어진 자리에서 구슬이 떠올라 둘레를 오래 지진다 — 못 잡으면 큰 구슬을 쳐 날려 박는다",
    swing(A, K) { U.held(A, K, "gl", { el: "lightning", at: (K) => fist(K, 0.7), key: () => U.orbKey(A.sc, "lightning", 0), life: 2.5, bob: 0 }); },
    strike(A, K, C) {
      const q = fist(K, 1.2);
      A.bolt(fist(K, 0.7).x, q.y, q.x, q.y + rnd(-6, 6), "lightning", 1, 90); A.area(q.x, q.y, 12, N.tick, { el: "lightning", kb: 0 });
      if (U.lastHit(C, K) && K.st.gl && !K.st.gl.gone) { K.st.gl.drop(); M.sparkOrb(A, fist(K, 2.2).x, q.y - 6, { s: 1, dur: 1.8, every: 0.28, m: N.tick * 1.5, r: 80 }); }
    },
    sp: {
      tick(A, K, c) { punch(c) && knock(A, K, U.orbKey(A.sc, "lightning", 2), { go: (x, y) => U.fly(A, { key: U.orbKey(A.sc, "lightning", 2), x, y, ang: fwd(K, 0), speed: 420, life: 0.4, r: 10, m: N.md, el: "lightning", trail: "lightning", end: (px, py) => M.sparkOrb(A, px, py, { s: 3, dur: 2.4, every: 0.22, m: N.lt, r: 100, n: 3 }) }) }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) wrap(A, K, c, U.orbKey(A.sc, "lightning", 2), { dy: -16 });
        if (toss(ph) && t) fly(A, t, { land: (x, g) => (unwrap(c), M.sparkOrb(A, x, g - 30, { s: 3, dur: 2.6, every: 0.22, m: N.lt, r: 100, n: 3 })) });
      },
      end(A, K, c) { c.ph < 2 && unwrap(c); K.st.gl?.drop(); },
    },
  },
  "W10+M13": {
    n: "바람 가르는 주먹",
    d: "주먹을 지를 때마다 주먹바람이 작은 바람 칼날이 되어 앞으로 날아가고, 마지막 주먹은 큰 칼날을 내보낸다. 특수: 던진 적이 바람 칼날을 두르고 빙글빙글 돌며 날아가 지나는 적들을 벤다 — 못 잡으면 주먹 세 번의 바람 칼날이 연달아 날아간다",
    strike(A, K, C) { const big = U.lastHit(C, K), P = M.windBlade(A, fist(K).x, fist(K).y, fwd(K, 0), { m: big ? N.lt : N.tick, speed: 420, life: big ? 0.45 : 0.22, scale: big ? 1.4 : 0.8 }); P.r = big ? 12 : 7; },
    sp: {
      tick(A, K, c) { if (punch(c)) for (let i = 0; i < 3; i++) A.later(i * 70, () => { const P = M.windBlade(A, fist(K).x, fist(K).y + (i - 1) * 8, fwd(K, 0), { m: N.md, speed: 460, life: 0.5, scale: 1.6 }); P.r = 14; }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (toss(ph) && t) { const s = wrap(A, K, c, ART.windBlade(A.sc), { spin: 0.5, scale: 1.8 }); const hs = new Set([t]); fly(A, t, { fn: (x, y) => A.K.tin(x, y, 24, hs).forEach((u) => (hs.add(u), A.hit(u, N.md, { el: "wind", kb: 240 }))), land: () => (A.spiral(s.x, s.y, 20, "wind"), unwrap(c)) }); }
      },
      end(A, K, c) { c.ph < 2 && unwrap(c); },
    },
  },
  "W10+M14": {
    n: "회오리 휘두르는 주먹",
    d: "마지막 주먹을 비틀어 지르면 주먹 끝에서 작은 회오리가 일어 앞으로 나아간다. 특수: 잡아 든 적을 머리 위에서 빙빙 돌리면 둘레에 회오리가 일어 적들을 빨아들이고, 던지면 회오리째 날아간다 — 못 잡으면 회오리 주먹",
    strike(A, K, C) { const q = fist(K); A.spiral(q.x, q.y, 8, "wind"); U.lastHit(C, K) && A.tornado(q.x, { dir: fd(K), vx: 150, dur: 0.9, scale: 0.6, m: N.tick, force: 800, lift: -80 }); },
    sp: {
      tick(A, K, c) { punch(c) && A.tornado(fist(K).x, { dir: fd(K), vx: 170, dur: 1.4, scale: 1, m: N.dot * 2, force: 1200, lift: -200 }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) A.tornado(K.p.cx, { vx: 0, dur: 0.35, scale: 0.9, m: N.tick, force: 1300, lift: -100 });
        if (toss(ph) && t) A.tornado(K.p.cx + fd(K) * 20, { dir: fd(K), vx: 520, dur: 0.7, scale: 0.9, m: N.dot * 2, force: 1200, lift: -160 });
      },
    },
  },
  "W10+M15": {
    n: "공기포 주먹",
    d: "주먹을 지를 때마다 압축된 공기가 터져 앞의 적을 밀어내고, 마지막 주먹은 공기포가 되어 멀리 날린다. 특수: 던지는 순간 등 뒤에서 큰 돌풍이 몰아쳐 적이 훨씬 멀리 날아가 부딪힌다 — 못 잡으면 거대한 공기포",
    strike(A, K, C) { const big = U.lastHit(C, K), q = fist(K); A.spiral(q.x, q.y, big ? 14 : 7, "wind"); A.gust({ x: q.x, y: K.p.body.y - 16, dir: fd(K), w: big ? 120 : 40, m: N.tick, kb: big ? 480 : 160, up: 40 }); },
    sp: {
      tick(A, K, c) { punch(c) && (A.spiral(fist(K).x, fist(K).y, 26, "wind"), A.gust({ x: fist(K).x, y: K.p.body.y - 16, dir: fd(K), w: 200, m: N.md, kb: 820, up: 160 })); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (toss(ph) && t) { t.body.vx = fd(K) * 900; A.gust({ x: K.p.cx - fd(K) * 20, y: K.p.body.y - 20, dir: fd(K), w: 140, m: N.tick, kb: 300, up: 40 }); const hs = new Set([t]); fly(A, t, { fn: (x, y) => A.K.tin(x, y, 20, hs).forEach((u) => (hs.add(u), A.hit(u, N.md, { el: "wind", kb: 420, up: 120 }))) }); }
      },
    },
  },
  "W10+M16": {
    n: "솟바람 어퍼",
    d: "마지막 주먹을 위로 올려치면 맞은 자리에서 바람 기둥이 솟아 적을 높이 띄운다. 특수: 잡은 적을 위로 내던지면 바람 기둥이 함께 솟아 하늘 높이 띄우고, 떨어지는 자리에 쿵 하고 내려앉는다 — 못 잡으면 바람 기둥 어퍼",
    strike(A, K, C) { U.lastHit(C, K) && A.updraft({ x: fist(K, 1.3).x, gy: K.p.body.y, self: 0, m: N.lt, up: 460, r: 24 }); },
    sp: {
      tick(A, K, c) { punch(c) && A.updraft({ x: fist(K, 1.6).x, gy: K.p.body.y, self: 0, m: N.md, up: 600, r: 34 }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (toss(ph) && t) { t.body.vx = fd(K) * 120, (t.body.vy = -720); A.updraft({ x: tx(t), gy: K.p.body.y, self: 0, m: N.tick, up: 200, r: 26 }); fly(A, t, { dur: 2, land: (x, g) => (A.boom(x, g - 8, 34, N.sp, { el: "wind", snd: "thud" }), A.shake(4), A.puff("smoke", x, g, 10, "wind")) }); }
      },
    },
  },
  "W10+M17": {
    n: "돌주먹",
    d: "주먹을 맞힐 때마다 돌 부스러기가 튀고, 마지막 주먹이 땅에서 바위를 뜯어내 앞으로 던진다. 특수: 잡아 든 적을 바위로 감싸 커다란 돌덩이로 만들고, 던지면 땅을 구르며 지나는 적을 깔아뭉갠다 — 못 잡으면 땅에서 큰 바위를 뜯어 던진다",
    strike(A, K, C) {
      const q = fist(K);
      A.puff("rock", q.x, q.y, 2, "earth");
      if (U.lastHit(C, K)) { const g = ground(A, q.x, K.p.body.y); A.puff("rock", q.x, g, 6, "earth"); M.rockFly(A, q.x, g - 10, fwd(K, -0.35), { speed: 360, m: N.md, scale: 0.7 }); }
    },
    sp: {
      tick(A, K, c) { if (punch(c)) { const q = fist(K), g = ground(A, q.x, K.p.body.y); A.puff("rock", q.x, g, 10, "earth"), A.shake(3); const P = M.rockFly(A, q.x, g - 12, fwd(K, -0.25), { speed: 420, m: N.sp, mEnd: N.md, r: 36 }); P.s.setScale(1.4); } },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) wrap(A, K, c, ART.boulder(A.sc), { scale: 1.3 });
        if (toss(ph) && t) { const hs = new Set([t]); fly(A, t, { dur: 1.4, fn: (x, y) => A.K.tin(x, y, 22, hs).forEach((u) => (hs.add(u), A.hit(u, N.md, { el: "earth", kb: 300, up: 140 }))), land: (x, g) => (unwrap(c), A.boom(x, g - 10, 30, N.md, { el: "earth", snd: "thud" }), A.puff("rock", x, g, 12, "earth")) }); }
      },
      end(A, K, c) { c.ph < 2 && unwrap(c); },
    },
  },
  "W10+M18": {
    n: "가시 솟구는 주먹",
    d: "마지막 주먹으로 땅을 내려치면 앞으로 돌가시가 줄지어 솟는다. 특수: 던진 적이 떨어질 자리 땅에서 돌가시가 솟아 그 적을 꿰뚫고 둘레를 찌른다 — 못 잡으면 땅을 쳐 돌가시가 앞으로 길게 달린다",
    strike(A, K, C) { U.lastHit(C, K) ? A.spikes(fist(K).x, fd(K), 3, { m: N.lt, gap: 18, step: 40, s: 1 }) : A.puff("rock", fist(K).x, fist(K).y, 2, "earth"); },
    sp: {
      tick(A, K, c) { punch(c) && A.spikes(fist(K).x, fd(K), 6, { m: N.md, gap: 22, step: 45, s: 1.3 }); },
      ph(A, K, c, ph) { const t = c.tgt; toss(ph) && t && fly(A, t, { land: (x, g) => { for (let i = -2; i <= 2; i++) A.spikeAt(x + i * 12, ground(A, x + i * 12, g), 26 - Math.abs(i) * 6); A.K.trect(x - 34, x + 34, g - 50, g + 4).forEach((u) => A.hit(u, N.sp, { el: "earth", up: 320 })); } }); },
    },
  },
  "W10+M19": {
    n: "땅 울리는 주먹",
    d: "마지막 주먹으로 땅을 내려치면 땅이 울리며 둘레 적이 튀어 오른다. 특수: 던진 적이 땅에 처박히는 순간 땅이 크게 갈라져 양쪽으로 금이 달린다 — 못 잡으면 주먹으로 땅을 쳐 앞으로 금이 달린다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = fist(K); A.quake({ m: N.tick, shake: 3 }); A.crack(q.x, K.p.body.y, 40, "earth"); A.K.trect(q.x - 50, q.x + 50, K.p.body.y - 40, K.p.body.y + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 260, kb: 20 })); } },
    sp: {
      tick(A, K, c) { punch(c) && M.fissure(A, fist(K).x, K.p.body.y, fd(K), { n: 7, m: N.md, gap: 20, shake: 6 }); },
      ph(A, K, c, ph) { const t = c.tgt; toss(ph) && t && fly(A, t, { land: (x, g) => { A.hit(t, N.md, { el: "earth" }); for (const d of [-1, 1]) M.fissure(A, x, g, d, { n: 4, m: N.md, gap: 20, shake: 7 }); } }); },
    },
  },
  "W10+M20": {
    n: "거인 주먹",
    d: "주먹을 지를 때마다 땅에서 거대한 돌주먹이 함께 솟아 같은 방향으로 내지른다(마지막은 크게). 특수: 땅에서 솟은 거대한 돌손이 내 손과 함께 적을 움켜쥐어 들어 올리고 함께 내던진다 — 못 잡으면 거대한 돌주먹이 앞을 내지른다",
    strike(A, K, C) { stoneFist(A, K, U.lastHit(C, K) ? 1.3 : 0.8, U.lastHit(C, K) ? N.md : N.tick * 2); },
    sp: {
      tick(A, K, c) { punch(c) && stoneFist(A, K, 1.8, N.sp); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) { const s = A.img("vt_hand", tx(t), gy(t) + 40, { el: "earth", origin: [0.5, 1], depth: 24, life: 2 }).setScale(1.6); c._w = s; A.K.ent({ dur: 1.2, upd: (e) => { if (!s.active || t.dead) return void (e.t = 0); s.setPosition(tx(t), Math.min(s.y, gy(t) + 22)); s.y > gy(t) + 22 && (s.y -= 8); } }); A.puff("rock", tx(t), K.p.body.y, 8, "earth"); }
        if (toss(ph) && t) { const s = c._w; c._w = null; s && A.sc.tweens.add({ targets: s, angle: fd(K) * 80, y: s.y + 40, alpha: 0, duration: 300, onComplete: () => s.destroy() }); t.body.vx = fd(K) * 720; fly(A, t, { land: (x, g) => (A.boom(x, g - 8, 30, N.md, { el: "earth", snd: "thud" }), A.shake(3)) }); }
      },
      end(A, K, c) { c.ph < 2 && unwrap(c); },
    },
  },
  "W10+M21": {
    n: "독침 너클",
    d: "주먹이 닿을 때마다 너클의 독침이 적 몸에 박히고, 마지막 주먹에는 독침이 산탄처럼 앞으로 흩뿌려진다. 특수: 잡아 든 적에게 독침을 잔뜩 박아 던지면, 떨어진 자리에서 박힌 독침이 사방으로 터져 나간다 — 못 잡으면 독침 산탄",
    L(A, t, C) { once(C, "p") && (A.st(t, { poison: 1 }), A.puff("drop", tx(t), ty(t), 2, "poison")); },
    strike(A, K, C) { if (U.lastHit(C, K)) for (let i = 0; i < 6; i++) M.thorn(A, fist(K).x, fist(K).y, fwd(K, rnd(-0.35, 0.35)), { m: N.tick * 1.5, p: 1, speed: rnd(420, 520), life: 0.35 }); },
    sp: {
      tick(A, K, c) { if (punch(c)) for (let i = 0; i < 12; i++) M.thorn(A, fist(K).x, fist(K).y, fwd(K, rnd(-0.5, 0.5)), { m: N.lt, p: 2, speed: rnd(420, 540), life: 0.4 }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) { c._ts = []; for (let i = 0; i < 8; i++) A.later(i * 25, () => { const a = rnd(0, PI * 2), s = U.spr(A.sc, ART.thorn(A.sc), tx(t) + Math.cos(a) * 8, ty(t) + Math.sin(a) * 8, { depth: 29, rot: a + PI }); c._ts.push([s, a]); }); A.K.ent({ dur: 2, upd: (e) => { if (t.dead || !c._ts) return void (e.t = 0); c._ts.forEach(([s, a]) => s.active && s.setPosition(tx(t) + Math.cos(a) * 8, ty(t) + Math.sin(a) * 8)); } }); }
        if (toss(ph) && t) fly(A, t, { land: (x, g) => { (c._ts ?? []).forEach(([s, a]) => { s.destroy(); M.thorn(A, x, g - 14, a, { m: N.lt, p: 2, speed: 420, life: 0.4 }); }); c._ts = null; A.st(t, { poison: 3 }); } });
      },
      end(A, K, c) { c.ph < 2 && ((c._ts ?? []).forEach(([s]) => s.destroy()), (c._ts = null)); },
    },
  },
  "W10+M22": {
    n: "독 공기 주먹",
    d: "주먹을 지를 때마다 주먹바람이 독 김을 앞으로 밀어내고, 마지막 주먹 앞에는 독구름이 피어난다. 특수: 잡아 든 적이 독구름에 휩싸이고, 던지면 날아가는 길을 따라 독구름 꼬리가 남는다 — 못 잡으면 독구름을 주먹으로 쳐서 앞으로 밀어 보낸다",
    strike(A, K, C) { const q = fist(K, 1.2); A.puff("smoke", q.x, q.y, 3, "poison"); U.lastHit(C, K) && A.cloud(fist(K, 2).x, q.y, 24, 2, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }); },
    sp: {
      tick(A, K, c) { if (punch(c)) for (let i = 0; i < 4; i++) A.later(i * 60, () => A.cloud(fist(K, 1.6 + i * 1.3).x, fist(K).y, 22, 3, { m: N.dot, el: "poison", st: { poison: 1 } })); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) A.cloud(over(K).x, over(K).y, 26, 1, { m: N.dot, el: "poison", st: { poison: 1 } });
        if (toss(ph) && t) { let k = 0; fly(A, t, { fn: (x, y, dt) => (k -= dt) <= 0 && ((k = 0.1), A.cloud(x, y, 18, 2.5, { m: N.dot, el: "poison", st: { poison: 1 } })) }); }
      },
    },
  },
  "W10+M23": {
    n: "썩은 주먹",
    d: "주먹에 맞은 자리가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 움켜쥔 손에서 썩음이 번져 들어 올린 적이 썩어 들고, 던진 적이 부딪힌 적들에게도 썩음이 옮는다 — 못 잡으면 썩은 주먹이 앞을 친다",
    L(A, t, C) { once(C, "r") && M.rot(A, t, { p: 0.12 }); },
    sp: {
      tick(A, K, c) { punch(c) && A.K.trect(K.p.cx, K.p.cx + fd(K) * 60, K.p.body.y - 40, K.p.body.y + 4).forEach((t) => (M.rot(A, t, { p: 0.4 }), A.hit(t, N.md, { el: "poison" }))); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) (M.rot(A, t, { p: 0.5, poison: 2 }), A.puff("drop", tx(t), ty(t), 10, "poison"));
        if (toss(ph) && t) { const hs = new Set([t]); fly(A, t, { fn: (x, y) => A.K.tin(x, y, 26, hs).forEach((u) => (hs.add(u), M.rot(A, u, { p: 0.4 }), A.hit(u, N.lt, { el: "poison" }))) }); }
      },
    },
  },
  "W10+M24": {
    n: "독즙 주먹",
    d: "마지막 주먹으로 땅을 내려치면 독즙이 튀어 독 웅덩이가 고인다. 특수: 던진 적이 떨어진 자리에서 독 늪이 터지듯 넓게 번진다 — 못 잡으면 땅을 쳐 앞으로 독 늪이 길게 깔린다",
    strike(A, K, C) { U.lastHit(C, K) && (A.puff("drop", fist(K).x, K.p.body.y - 6, 6, "poison"), A.pool(fist(K).x, 20, 2.5, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: K.p.body.y - 4 })); },
    sp: {
      tick(A, K, c) { if (punch(c)) for (let i = 0; i < 3; i++) A.later(i * 60, () => A.pool(fist(K, 1 + i * 1.8).x, 22, 4, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 })); },
      ph(A, K, c, ph) { const t = c.tgt; toss(ph) && t && fly(A, t, { land: (x, g) => (A.pool(x, 50, 5, { m: N.dot * 1.2, el: "poison", fx: "bubble", slow: 1, st: { poison: 2 }, y: g - 4 }), U.burst(A.sc, "poison", 1, x, g - 8), A.puff("drop", x, g - 10, 12, "poison")) }); },
    },
  },
  "W10+B04": {
    n: "주머니 터뜨리는 주먹",
    d: "마지막 주먹 앞에 역병 주머니가 나타나고, 주먹이 그것을 쳐서 터뜨려 독이 앞으로 쏟아진다. 특수: 잡아 든 적의 머리에 역병 주머니를 씌워 던지면, 떨어진 자리에서 터져 독 늪이 번진다 — 못 잡으면 주머니를 쳐서 멀리 날린다",
    strike(A, K, C) { U.lastHit(C, K) && knock(A, K, ART.sack(A.sc), { go: (x, y) => M.sackBurst(A, x, y, { m: N.md, r: 34, dur: 3 }) }); },
    sp: {
      tick(A, K, c) { punch(c) && knock(A, K, ART.sack(A.sc), { go: (x, y) => M.sack(A, x, y, fwd(K, -0.2), { speed: 420, grav: 500, m: N.sp, r: 56, dur: 4 }) }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) wrap(A, K, c, ART.sack(A.sc), { dy: -t.body.h / 2, scale: 1.3 });
        if (toss(ph) && t) fly(A, t, { land: (x, g) => (unwrap(c), M.sackBurst(A, x, g - 12, { m: N.sp, r: 56, dur: 4 })) });
      },
      end(A, K, c) { c.ph < 2 && unwrap(c); },
    },
  },
  "W10+M25": {
    n: "빛 바늘 주먹",
    d: "주먹을 지를 때마다 너클에서 빛 바늘이 쏘아지고, 마지막 주먹은 빛의 창을 내지른다(죽지 않는 것에게 두 배). 특수: 잡아 든 적에게 하늘에서 빛의 창들이 내리꽂히고, 던진 적이 떨어진 자리에도 빛의 창이 쏟아진다 — 못 잡으면 빛의 창 세 자루가 곧게 날아간다",
    strike(A, K, C) { const big = U.lastHit(C, K), P = M.lightLance(A, fist(K).x, fist(K).y, fwd(K, 0), { m: big ? N.md : N.tick, speed: 620, life: big ? 0.4 : 0.18 }); big || P.s.setScale(0.5); },
    sp: {
      tick(A, K, c) { if (punch(c)) for (let i = -1; i <= 1; i++) A.later((i + 1) * 50, () => M.lightLance(A, fist(K).x, fist(K).y + i * 8, fwd(K, 0), { m: N.md, speed: 680, life: 0.45 })); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) for (let i = 0; i < 3; i++) A.later(80 + i * 60, () => !t.dead && M.lightLance(A, tx(t) + (i - 1) * 30, ty(t) - 130, Math.atan2(130, -(i - 1) * 30), { m: N.lt, speed: 800, life: 0.2 }));
        if (toss(ph) && t) fly(A, t, { land: (x, g) => { for (let i = 0; i < 4; i++) A.later(i * 50, () => M.lightLance(A, x + (i - 1.5) * 16, g - 140, PI / 2, { m: N.md, speed: 900, life: 0.2 })); } });
      },
    },
  },
  "W10+M26": {
    n: "빛 짜내는 주먹",
    d: "주먹에 맞은 적에게서 빛 알갱이가 튀어나와 내게 날아와 체력을 채운다. 특수: 움켜쥔 적에게서 빛을 쥐어짜 듯 빛이 줄줄 흘러나와 크게 회복된다 — 못 잡으면 빛 주먹이 앞을 치고 조금 회복된다",
    L(A, t, C) { once(C, "m") && M.motes(A, tx(t), ty(t), 1, N.heal * 0.6); },
    sp: {
      tick(A, K, c) {
        punch(c) && (A.flash(fist(K, 1.3).x, fist(K).y, 20, "light", 200), A.area(fist(K, 1.3).x, fist(K).y, 24, N.md, { el: "light", undead: 2 }), M.motes(A, fist(K, 1.3).x, fist(K).y, 2, N.heal));
        const t = c.tgt;
        c.ph === 1 && t && U.every(K, "sq", 60) && (A.puff("star", tx(t), ty(t), 2, "light"), M.motes(A, tx(t), ty(t), 1, N.heal * 0.8));
      },
      ph(A, K, c, ph) { const t = c.tgt; lift(ph) && t && (A.hit(t, N.md, { el: "light", undead: 2 }), A.rays(tx(t), ty(t), 20, "light", 8)); },
    },
  },
  "W10+M27": {
    n: "섬광 주먹",
    d: "마지막 주먹이 닿는 순간 하얗게 번쩍여 앞의 적이 멈칫한다. 특수: 잡아 든 적이 번쩍 빛나며 터져 둘레 적들이 눈이 멀고, 던진 적은 멀리 날아간다 — 못 잡으면 주먹 앞에서 큰 섬광",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = fist(K, 1.2); A.flash(q.x, q.y, 24, "light", 200), A.rays(q.x, q.y, 22, "light", 8); A.K.tin(q.x, q.y, 36).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.5 }, 0)); } },
    sp: {
      tick(A, K, c) { punch(c) && A.flashAll({ x: fist(K, 1.5).x, y: fist(K).y, r: 100, stun: 1.2, m: N.md }); },
      ph(A, K, c, ph) { const t = c.tgt; lift(ph) && t && A.later(150, () => A.flashAll({ x: tx(t), y: ty(t), r: 120, stun: 1.4, m: N.md })); },
    },
  },
  "W10+M28": {
    n: "심판 주먹",
    d: "마지막 주먹이 닿은 자리에 빛기둥이 내리꽂힌다. 특수: 던진 적이 떨어진 자리에 굵은 빛기둥이 내리꽂히고 — 못 잡으면 주먹 앞으로 빛기둥이 셋 차례로 내리꽂힌다",
    strike(A, K, C) { U.lastHit(C, K) && A.pillar(fist(K, 1.6).x, { m: N.md, delay: 60, w: 10, y: K.p.body.y, warn: 0 }); },
    sp: {
      tick(A, K, c) { if (punch(c)) [1.8, 3.2, 4.6].forEach((k, i) => A.pillar(fist(K, k).x, { m: N.md, delay: i * 90, w: 11, y: K.p.body.y, warn: 0 })); },
      ph(A, K, c, ph) { const t = c.tgt; toss(ph) && t && fly(A, t, { land: (x, g) => A.pillar(x, { m: N.sp, delay: 0, w: 18, gy: g, warn: 0 }) }); },
    },
  },
  "W10+M29": {
    n: "그림자 뜯는 주먹",
    d: "마지막 주먹이 적의 그림자를 땅에서 뜯어내, 그림자 구로 뭉쳐 다른 적을 쫓게 한다. 특수: 움켜쥔 적의 그림자를 통째로 뜯어내 커다란 그림자 구로 뭉쳐 던진 적과 함께 날려 보낸다 — 못 잡으면 주먹으로 큰 그림자 구를 쳐 보낸다",
    L(A, t, C, K) { if (!U.lastHit(C, K) || !once(C, "s")) return; const g = gy(t), s = A.img("vx_px", tx(t), g - 1, { tint: 0x140a20, life: 1 }).setScale(t.body.w, 2); A.sc.tweens.add({ targets: s, y: g - 20, scaleX: 6, scaleY: 6, alpha: 0.2, duration: 180, onComplete: () => (s.destroy(), M.shadowBall(A, tx(t), g - 20, -PI / 2, { s: 0, speed: 160, m: N.lt, home: 5 })) }); },
    sp: {
      tick(A, K, c) { punch(c) && knock(A, K, U.orbKey(A.sc, "dark", 2), { go: (x, y) => M.shadowBall(A, x, y, fwd(K, 0), { s: 2, speed: 260, m: N.sp, home: 2 }) }); },
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) { const g = gy(t), s = A.img("vx_px", tx(t), K.p.body.y - 1, { tint: 0x140a20, life: 1 }).setScale(t.body.w, 2); A.sc.tweens.add({ targets: s, x: over(K).x, y: over(K).y - 20, scaleX: 8, scaleY: 8, duration: 260, onComplete: () => s.destroy() }); A.hit(t, N.lt, { el: "dark", st: { curse: 1 } }); void g; }
        if (toss(ph) && t) M.shadowBall(A, over(K).x, over(K).y - 20, fwd(K, -0.1), { s: 3, speed: 300, life: 2, m: N.sp, home: 2.5 });
      },
    },
  },
  "W10+M30": {
    n: "넋 쥐어뽑는 주먹",
    d: "주먹에 맞은 적의 넋이 빠져나와 내게 날아와 체력을 채운다. 특수: 움켜쥔 적의 넋을 손으로 쥐어 몸 밖으로 뽑아낸다 — 커다란 넋이 손에 붙잡혀 들어와 크게 회복되고, 넋을 잃은 적은 휘청이며 내던져진다",
    L(A, t, C) { once(C, "s") && M.souls(A, t, 1, N.heal * 0.6); },
    sp: {
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (!lift(ph) || !t) return;
        const s = U.spr(A.sc, ART.soul(A.sc), tx(t), ty(t), { depth: 29 }).setScale(1.8);
        A.sc.tweens.add({ targets: s, x: K.p.cx + fd(K) * 6, y: K.p.body.y - 26, duration: 260, ease: "Quad.easeIn", onUpdate: () => A.puff("wisp", s.x, s.y, 1, "dark"), onComplete: () => (s.destroy(), A.healAmt(K.p.maxHp * N.heal * 4), A.puff("wisp", K.p.cx, K.p.cy, 10, "dark")) });
        A.hit(t, N.md, { el: "dark", stag: 1 });
      },
    },
  },
  "W10+M31": {
    n: "낙인 지지는 주먹",
    d: "주먹이 닿을 때마다 적 머리 위에 저주 낙인이 하나씩 새겨진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 움켜쥔 손바닥으로 낙인을 지져 한꺼번에 세 겹 새기고, 던진 적이 떨어지는 순간 낙인이 터지며 둘레 적에게도 옮는다",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: {
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) (M.brand(A, t, 3), A.puff("wisp", tx(t), ty(t), 8, "dark"));
        if (toss(ph) && t) fly(A, t, { land: (x, g) => { M.brandPop(A, t, N.md); A.K.near(x, g - 14, 90, 3, new Set([t])).forEach((u) => (A.bolt(x, g - 14, tx(u), ty(u), "dark", 1, 200), M.brand(A, u, 2))); } });
      },
    },
  },
  "W10+M32": {
    n: "그림자 손 주먹",
    d: "마지막 주먹을 따라 그림자 손이 길게 뻗어 나가 앞의 적을 움켜쥐고 내 앞으로 끌어온다. 특수: 땅에서 솟은 거대한 그림자 손이 내 손과 함께 적을 움켜쥐어 던지고, 떨어진 자리에 어둠의 점이 생겨 둘레를 빨아들인다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = fist(K), t = A.K.trect(K.p.cx, K.p.cx + fd(K) * 110, K.p.body.y - 40, K.p.body.y + 4).sort((a, b) => Math.abs(tx(a) - K.p.cx) - Math.abs(tx(b) - K.p.cx))[1];
      t ? (A.bolt(q.x, q.y, tx(t), ty(t), "dark", 2, 200), M.shadowHand(A, t, { m: N.lt, hold: 0.3, pullTo: K.p.cx + fd(K) * 24 })) : A.puff("wisp", q.x, q.y, 4, "dark");
    },
    sp: {
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (lift(ph) && t) { const s = U.spr(A.sc, ART.shadowHand(A.sc), tx(t), K.p.body.y + 30, { depth: 24, origin: [0.5, 1], scale: 1.8 }); A.sc.tweens.add({ targets: s, y: K.p.body.y + 6, duration: 160, yoyo: !0, hold: 200, onComplete: () => s.destroy() }); }
        if (toss(ph) && t) fly(A, t, { land: (x, g) => A.vortex(x, g - 20, { r: 110, dur: 1, m: N.tick, every: 0.35, force: 900, boom: 44, bm: N.md }) });
      },
    },
  },
};
// 빙벽을 주먹으로 쳐서 앞으로 미끄러뜨림
function ram(A, K, W, m) {
  const d = fd(K), hs = new Set();
  W.o.strike = null;
  A.shake(3), A.puff("shard", W.x, W.y - 20, 8, "ice"), A.snd("thud", 1);
  A.K.ent({ dur: 0.6, upd: (e, dt) => {
    if (W.dead) return void (e.t = 0);
    W.x += d * 360 * dt;
    A.K.trect(W.x - 14, W.x + 14, W.y - 46, W.y + 4).forEach((t) => { if (hs.has(t)) return void (t.body.x = W.x + d * (14 + t.body.w / 2)); hs.add(t); A.hit(t, m, { el: "ice", kb: 200 }); });
    if (A.sc.collider?.solidAtPx?.(W.x + d * 14, W.y - 20)) { e.t = 0; M.shatter(A, W, d, { shard: N.lt, shards: 6 }); }
  }, end: () => !W.dead && M.shatter(A, W, d, { shard: N.lt, shards: 6 }) });
}
// 땅에서 솟은 거대한 돌주먹이 앞으로 내지름
function stoneFist(A, K, s, m) {
  const x = K.p.cx + fd(K) * 16, g = ground(A, x, K.p.body.y), img = A.img("vt_hand", x, g + 10, { el: "earth", origin: [0.2, 0.5], depth: 24, life: 2 }).setScale(s).setRotation(fwd(K, 0) + PI / 2 * fd(K));
  A.puff("rock", x, g, 4 + s * 3, "earth");
  A.sc.tweens.add({ targets: img, x: x + fd(K) * 40 * s, y: g - 18, duration: 110, ease: "Quad.easeOut", onComplete: () => A.sc.tweens.add({ targets: img, alpha: 0, y: g + 10, duration: 200, delay: 80, onComplete: () => img.destroy() }) });
  A.later(80, () => A.K.trect(Math.min(x, x + fd(K) * 50 * s), Math.max(x, x + fd(K) * 50 * s), g - 40, g + 4).forEach((t) => A.hit(t, m, { el: "earth", kb: 320, up: 100 })));
}
