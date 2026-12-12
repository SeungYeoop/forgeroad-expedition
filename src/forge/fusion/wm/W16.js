// 무기+마법 조합책: 사슬낫(W16) 줄 — 빠른 4연 낫질 · 특수 「사슬 던지기」(낫을 던져 건다 — 가벼운 적은 끌어오고, 무거운 적 · 벽이면 내가 끌려가 걷어찬다)
//   사슬낫 = 걸고 · 감아 당기고 · 걷어찬다 — 걸린 자리에 마법이 붙고, 감기는 동안 끌려오는 몸(적이든 나든)이 마법을 끌고, 걷어차는 발에서 터진다
//   특수: c.kind = pull(적을 끌어옴) · zip(적에게 날아감) · wall(벽으로 날아감) · miss — c.tgt · c.ex · c.ey · ph 1 = 걸림 · ph 2 = 걷어참
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const fwd = (K, a = 0) => (fd(K) > 0 ? a : PI - a);
const ground = (A, x, y) => A.gy(x, y - 10);
const hook = (ph) => ph === 1;
const kick = (ph) => ph === 2;
const reel = (c) => c.ph === 1;
const endOf = (c) => (c.tgt && !c.tgt.dead ? { x: tx(c.tgt), y: ty(c.tgt) } : { x: c.ex ?? 0, y: c.ey ?? 0 });
const foot = (K) => ({ x: K.p.cx + fd(K) * 16, y: K.p.body.y - 14 }); // 걷어찬 발 끝
const blade = (K) => U.tip(K, 0.9, -20); // 좌클릭 낫 끝
// 감기는 동안 움직이는 쪽 (끌려오는 적 · 날아가는 나)
const mover = (K, c) => (c.kind === "pull" && c.tgt ? { x: tx(c.tgt), y: ty(c.tgt) } : { x: K.p.cx, y: K.p.body.y - 18 });

export const W16 = {
  "W16+M01": {
    n: "불씨 사슬낫",
    d: "낫질마다 낫 끝에서 불씨가 튀어 닿은 자리를 태우고, 네 번째 낫질에 불씨가 모여 작은 화염구로 터진다. 특수: 걸린 자리에 화염구가 붙어 감기는 동안 불꼬리를 끌며 따라오고, 걷어차는 순간 발끝에서 크게 터진다",
    strike(A, K, C) { const q = blade(K); A.puff("flame", q.x, q.y, 3, "fire"); A.area(q.x, q.y, 12, N.tick, { el: "fire", st: { burn: 1 } }); U.lastHit(C, K) && M.pop(A, "fire", q.x + fd(K) * 8, q.y, 1, N.md); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c); c._s = U.spr(A.sc, U.orbKey(A.sc, "fire", 2), e.x, e.y, { depth: 28 }); M.pop(A, "fire", e.x, e.y, 0, N.lt); }
        if (kick(ph)) { c._s?.destroy(); c._s = null; const f = foot(K); M.pop(A, "fire", f.x + fd(K) * 10, f.y, 2, N.big); A.shake(3); }
      },
      tick(A, K, c) { if (reel(c) && c._s) { const q = mover(K, c); c._s.setPosition(q.x, q.y); A.puff("flame", q.x, q.y, 2, "fire"); } },
      end(A, K, c) { c._s?.destroy(); },
    },
  },
  "W16+M02": {
    n: "불고리 사슬낫",
    d: "네 번째 낫질에 사슬이 불꽃 고리가 되어 내 둘레를 한 바퀴 휘돌며 태운다. 특수: 걸린 적을 불꽃 고리가 칭칭 감아 함께 끌려오고, 걷어차면 고리가 굴러 나가며 태운다",
    strike(A, K, C) { U.lastHit(C, K) ? M.flameRing(A, () => ({ x: K.p.cx, y: K.p.body.y - 20 }), { n: 10, R: 34, dur: 0.35, m: N.lt, spd: 18 }) : A.puff("flame", blade(K).x, blade(K).y, 2, "fire"); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) c._r = M.flameRing(A, () => (c.tgt && !c.tgt.dead ? { x: tx(c.tgt), y: ty(c.tgt) } : mover(K, c)), { n: 7, R: 16, dur: 1.4, m: N.tick, spd: 12 });
        if (kick(ph)) { c._r && (c._r.t = 0); const f = foot(K); M.rollRing(A, f.x, ground(A, f.x, K.p.body.y), fd(K), { n: 8, R: 16, dur: 1.4, m: N.lt, speed: 220 }); }
      },
      end(A, K, c) { c._r && (c._r.t = 0); },
    },
  },
  "W16+M03": {
    n: "불사슬낫",
    d: "낫질마다 낫 끝을 따라 불길이 짧게 쓸리고, 네 번째 낫질엔 불길이 앞으로 길게 뿜어진다. 특수: 던진 사슬이 불타올라 걸린 쪽으로 불길이 사슬을 타고 달려가고, 걷어차는 발에서 불길이 앞으로 뿜어진다",
    strike(A, K, C) { M.flame(A, () => blade(K), fwd(K, 0.2), { n: U.lastHit(C, K) ? 6 : 2, dur: U.lastHit(C, K) ? 0.25 : 0.08, len: U.lastHit(C, K) ? 80 : 34, m: N.tick }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c), h = { x: K.p.cx, y: K.p.body.y - 22 }; for (let i = 1; i <= 6; i++) A.later(i * 15, () => { const x = h.x + ((e.x - h.x) * i) / 6, y = h.y + ((e.y - h.y) * i) / 6; A.puff("flame", x, y, 3, "fire"); A.K.tin(x, y, 12).forEach((t) => A.st(t, { burn: 2 })); }); }
        if (kick(ph)) M.flame(A, () => foot(K), fwd(K, -0.1), { n: 10, dur: 0.35, len: 110, m: N.lt });
      },
    },
  },
  "W16+M04": {
    n: "유성 사슬낫",
    d: "네 번째 낫질이 하늘을 걸면 작은 운석이 끌려 내려와 앞에 떨어진다. 특수: 걸린 자리 위 하늘에 운석이 걸려 감기는 동안 따라 내려오고, 걷어차는 순간 걷어찬 자리에 내리꽂힌다",
    strike(A, K, C) { U.lastHit(C, K) && M.meteor(A, blade(K).x + fd(K) * 24, { s: 0, m: N.md, delay: 60, h: 170, dx: -fd(K) * 80, speed: 760, poolT: 1 }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c); c._m = U.spr(A.sc, ART.meteor(A.sc, 2), e.x, e.y - 130, { depth: 27, rot: PI / 2 }); }
        if (kick(ph)) { c._m?.destroy(); c._m = null; const x = foot(K).x + fd(K) * 24; M.meteor(A, x, { s: 2, m: N.big, delay: 0, h: 90, dx: -fd(K) * 30, speed: 1000, warn: 0 }); }
      },
      tick(A, K, c) { if (reel(c) && c._m) { const q = mover(K, c); c._m.setPosition(c._m.x + (q.x - c._m.x) * 0.2, c._m.y + (q.y - 90 - c._m.y) * 0.2); A.puff("smoke", c._m.x, c._m.y, 1, "fire"); } },
      end(A, K, c) { c._m?.destroy(); },
    },
  },
  "W16+B05": {
    n: "심장 사슬낫",
    d: "낫이 벤 적의 몸에서 불씨가 튀어 사슬에 매달린 작은 불꽃 심장이 고동친다(네 번째 낫질에 심장이 그 적에게 박힘). 특수: 걸린 적의 가슴에 불꽃 심장을 박아 끌어오고, 걷어차서 날려 보낸 적이 날아가며 고동치다 터진다",
    L(A, t, C, K) { once(C, "h") && A.puff("flame", tx(t), ty(t), 3, "fire"); U.lastHit(C, K) && once(C, "hh") && !(t._wzHt > U.now()) && ((t._wzHt = U.now() + 1600), M.heart(A, K, tx(t), ty(t), { s: 0, n: 3, every: 0.35, m: N.lt, R: 24, follow: () => ({ x: tx(t), y: ty(t) }) })); },
    sp: { ph(A, K, c, ph) { const t = c.tgt; if (hook(ph) && t) M.heart(A, K, tx(t), ty(t), { s: 2, n: 3, every: 0.4, m: N.md, R: 40, follow: () => ({ x: tx(t), y: ty(t) }) }); if (hook(ph) && !t) M.heart(A, K, c.ex, c.ey, { s: 1, n: 3, every: 0.35, m: N.lt, R: 30 }); } },
  },
  "W16+M05": {
    n: "얼음 송곳 사슬낫",
    d: "낫질마다 낫 끝에 얼음 송곳이 돋아 찌르고, 네 번째 낫질에 얼음 송곳 셋이 앞으로 흩어져 날아간다. 특수: 걸린 적을 얼려 끌어오고, 걷어차는 순간 얼어붙은 적이 깨지며 얼음 조각이 앞으로 쏟아진다",
    strike(A, K, C) { const q = blade(K); A.puff("shard", q.x, q.y, 2, "ice"); if (U.lastHit(C, K)) for (let i = -1; i <= 1; i++) M.iceLance(A, q.x, q.y, fwd(K, i * 0.2), { m: N.lt, speed: 460, life: 0.35 }); },
    sp: {
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (hook(ph) && t) (t.statuses.apply({ type: "freeze", chance: 1, dur: 1 }, 0), A.puff("shard", tx(t), ty(t), 10, "ice"));
        if (kick(ph)) { const f = foot(K); U.shardKey(A.sc); for (let i = 0; i < 8; i++) U.fly(A, { key: "fz_shard", x: f.x, y: f.y - 6 + i * 2, ang: fwd(K, -0.4 + i * 0.1), speed: rnd(340, 420), life: 0.4, r: 6, pierce: 2, grav: 300, m: N.lt, el: "ice", face: !0, trail: 0 }); U.burst(A.sc, "ice", 1, f.x + fd(K) * 10, f.y); }
      },
    },
  },
  "W16+M06": {
    n: "서리 사슬낫",
    d: "네 번째 낫질에 낫 끝이 땅을 긁어 서리 가시가 앞으로 번진다. 특수: 감기는 동안 끌려오는 몸이 지나간 땅에 서리 자국이 길게 남아 가시가 돋고, 걷어찬 자리에서 서리가 사방으로 번진다",
    strike(A, K, C) { U.lastHit(C, K) ? M.frostWave(A, blade(K).x, K.p.body.y, fd(K), { n: 4, m: N.lt, gap: 14 }) : A.puff("shard", blade(K).x, blade(K).y, 2, "ice"); },
    sp: {
      tick(A, K, c) { if (reel(c) && U.every(K, "fr", 50)) { const q = mover(K, c), g = ground(A, q.x, q.y + 18); A.spikeAt(q.x, g, 7, !0); A.K.trect(q.x - 8, q.x + 8, g - 24, g + 4).forEach((t) => t !== c.tgt && (A.hit(t, N.tick, { el: "ice", kb: 0 }), U.chill(t, 0.4, 1.6))); } },
      ph(A, K, c, ph) { if (kick(ph)) for (const d of [-1, 1]) M.frostWave(A, foot(K).x, K.p.body.y, d, { n: 5, m: N.md, gap: 16 }); },
    },
  },
  "W16+M07": {
    n: "빙벽 사슬낫",
    d: "네 번째 낫질 끝자리에 빙벽이 솟는다. 특수: 걸린 적 바로 뒤에 빙벽이 솟아 끌려가던 적이 벽에 받히고, 걷어차서 날린 적이 내 앞에 솟은 빙벽에 처박힌다",
    strike(A, K, C) { U.lastHit(C, K) && M.iceWall(A, K, blade(K).x + fd(K) * 16, K.p.body.y, { life: 3, rise: N.lt }); },
    sp: {
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (hook(ph) && t) M.iceWall(A, K, tx(t) + fd(K) * 16, gy(t), { life: 2, rise: N.lt, cap: 8 });
        if (kick(ph)) { const W = M.iceWall(A, K, K.p.cx + fd(K) * 70, K.p.body.y, { life: 2.5, rise: 0, cap: 8 }); t && A.K.ent({ dur: 0.8, upd: (e) => { if (W.dead || t.dead) return void (e.t = 0); if (Math.abs(tx(t) - W.x) < 14) { e.t = 0; A.hit(t, N.sp, { el: "ice", st: { stun: 0.6 } }); M.shatter(A, W, fd(K), { shard: N.md, shards: 7 }); } } }); }
      },
    },
  },
  "W16+M08": {
    n: "서리구 사슬낫",
    d: "사슬 끝에 서리 구슬이 달려 낫질마다 함께 휘둘리며 둘레를 얼리고, 네 번째 낫질에 떨어져 나가 앞으로 날아간다. 특수: 걸린 자리에서 서리 구가 부풀어 감기는 몸을 따라오고, 걷어차는 순간 앞으로 차 보낸다",
    strike(A, K, C) { const q = blade(K); A.K.tin(q.x, q.y, 18).forEach((t) => U.chill(t, 0.35, 1.4)); U.lastHit(C, K) && M.frostOrb(A, q.x, q.y, fwd(K, 0), { s: 1, speed: 180, life: 1.2, m: N.lt, R: 26, dm: N.tick }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c); c._s = U.spr(A.sc, U.orbKey(A.sc, "ice", 2), e.x, e.y, { depth: 28 }); }
        if (kick(ph)) { c._s?.destroy(); c._s = null; const f = foot(K); M.frostOrb(A, f.x, f.y, fwd(K, 0), { s: 3, speed: 220, life: 1.4, m: N.md, R: 40, dm: N.lt }); }
      },
      tick(A, K, c) { if (reel(c) && c._s) { const q = mover(K, c); c._s.setPosition(q.x, q.y); U.every(K, "fo", 120) && A.K.tin(q.x, q.y, 30).forEach((t) => U.chill(t, 0.5, 2)); } },
      end(A, K, c) { c._s?.destroy(); },
    },
  },
  "W16+M09": {
    n: "번개 사슬낫",
    d: "낫질마다 사슬을 타고 번개가 흘러 낫 끝에서 짧게 튀고, 네 번째 낫질엔 앞으로 번개 화살이 뻗는다. 특수: 던진 사슬이 통째로 번개가 되어 걸린 적을 지지며 끌어오고, 걷어차는 발에서 번개가 앞으로 뻗는다",
    strike(A, K, C) { const q = blade(K); M.zapLine(A, q.x, q.y, fwd(K, rnd(-0.2, 0.2)), { len: U.lastHit(C, K) ? 140 : 40, m: U.lastHit(C, K) ? N.lt : N.tick, w: U.lastHit(C, K) ? 3 : 1 }); },
    sp: {
      tick(A, K, c) { if (reel(c) && U.every(K, "zl", 50)) { const e = endOf(c); A.bolt(K.p.cx, K.p.body.y - 22, e.x, e.y, "lightning", 2, 70); c.tgt && A.hit(c.tgt, N.tick, { el: "lightning", kb: 0 }); } },
      ph(A, K, c, ph) { kick(ph) && M.zapLine(A, foot(K).x, foot(K).y, fwd(K, 0), { len: 200, m: N.sp, w: 4, st: { stun: 0.5 } }); },
    },
  },
  "W16+M10": {
    n: "피뢰 사슬낫",
    d: "네 번째 낫질 끝자리로 하늘에서 벼락이 떨어진다. 특수: 걸린 자리로 벼락이 떨어져 사슬을 타고 내게까지 흐르고, 걷어차는 순간 걷어찬 자리에 다시 벼락이 친다",
    strike(A, K, C) { U.lastHit(C, K) && M.thunder(A, blade(K).x + fd(K) * 10, { m: N.md, delay: 80, y: K.p.body.y, cloud: 0 }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c); A.bolt(e.x + rnd(-6, 6), e.y - 200, e.x, e.y, "lightning", 4, 200); A.nova(e.x, e.y, 26, N.md, { el: "lightning", snd: "lightning" }); A.later(80, () => A.bolt(e.x, e.y, K.p.cx, K.p.body.y - 22, "lightning", 2, 160)); }
        if (kick(ph)) M.thunder(A, foot(K).x + fd(K) * 20, { m: N.sp, delay: 0, y: K.p.body.y, cloud: 0, st: { stun: 0.5 } });
      },
    },
  },
  "W16+M11": {
    n: "번개 튀는 사슬낫",
    d: "낫에 베인 적에서 번개가 곁의 적에게 튄다(네 번째 낫질엔 셋까지). 특수: 걸린 적에서 번개가 둘레 적들로 튀었다가 사슬을 타고 내게 돌아오고, 걷어찬 적에서 다시 사방으로 튄다",
    L(A, t, C, K) { once(C, "c") && A.chain(tx(t), ty(t), U.lastHit(C, K) ? 3 : 1, { el: "lightning", m: N.lt, r: 100 }); },
    sp: {
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (hook(ph) && t) A.chain(tx(t), ty(t), 3, { el: "lightning", m: N.lt, r: 110 });
        if (kick(ph) && t && !t.dead) A.later(60, () => A.chain(tx(t), ty(t), 4, { el: "lightning", m: N.md, r: 130 }));
      },
    },
  },
  "W16+M12": {
    n: "뇌구 사슬낫",
    d: "사슬 끝에 번개 구슬이 달려 낫질마다 가까운 적에게 번개를 튀기고, 네 번째 낫질에 구슬을 놓아 앞에 띄운다. 특수: 걸린 자리에 큰 번개 구슬이 박혀 사슬로 이어진 동안 지지고, 걷어찬 자리에 구슬이 떨어져 오래 지진다",
    strike(A, K, C) { const q = blade(K), t = A.K.near(q.x, q.y, 50, 1)[0]; t && (A.bolt(q.x, q.y, tx(t), ty(t), "lightning", 1, 90), A.hit(t, N.tick, { el: "lightning", kb: 0 })); U.lastHit(C, K) && M.sparkOrb(A, q.x + fd(K) * 20, q.y, { s: 1, dur: 1.6, every: 0.3, m: N.tick * 1.5, r: 70 }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c); c._o = M.sparkOrb(A, e.x, e.y, { s: 2, dur: 1.4, every: 0.2, m: N.tick * 1.5, r: 70, follow: () => mover(K, c) }); }
        if (kick(ph)) M.sparkOrb(A, foot(K).x + fd(K) * 20, foot(K).y, { s: 3, dur: 2.4, every: 0.22, m: N.lt, r: 100, n: 3 });
      },
    },
  },
  "W16+M13": {
    n: "바람 사슬낫",
    d: "낫질마다 낫 끝에서 작은 바람 칼날이 떨어져 나가고, 네 번째 낫질엔 큰 칼날이 날아간다. 특수: 감기는 동안 사슬이 바람을 휘감아 내 둘레에 바람 칼날이 돌고, 걷어차는 순간 그 칼날들이 앞으로 날아간다",
    strike(A, K, C) { const q = blade(K), big = U.lastHit(C, K), P = M.windBlade(A, q.x, q.y, fwd(K, 0), { m: big ? N.lt : N.tick, speed: 420, life: big ? 0.45 : 0.2, scale: big ? 1.3 : 0.8 }); P.r = big ? 12 : 7; },
    sp: {
      tick(A, K, c) { if (reel(c) && U.every(K, "wr", 40)) { const a = A.sc.time.now / 60; for (let i = 0; i < 2; i++) M.windStreak(A, K.p.cx + Math.cos(a + i * PI) * 22, K.p.body.y - 20 + Math.sin(a + i * PI) * 10, a + i * PI + PI / 2, 1); } },
      ph(A, K, c, ph) { if (kick(ph)) for (let i = -1; i <= 1; i++) { const P = M.windBlade(A, foot(K).x, foot(K).y + i * 8, fwd(K, i * 0.15), { m: N.md, speed: 460, life: 0.5, scale: 1.5 }); P.r = 13; } },
    },
  },
  "W16+M14": {
    n: "회오리 사슬낫",
    d: "네 번째 낫질에 사슬을 빙빙 돌려 작은 회오리를 앞으로 보낸다. 특수: 걸린 자리에서 회오리가 일어 끌려오는 쪽을 따라오고, 걷어차는 순간 회오리를 앞으로 차 보낸다",
    strike(A, K, C) { const q = blade(K); A.spiral(q.x, q.y, 10, "wind"); U.lastHit(C, K) && A.tornado(q.x, { dir: fd(K), vx: 140, dur: 1, scale: 0.6, m: N.tick, force: 800, lift: -80 }); },
    sp: { ph(A, K, c, ph) { if (hook(ph)) A.tornado(endOf(c).x, { vx: 0, dur: 0.5, scale: 0.7, m: N.tick, force: 1000, lift: -100 }); if (kick(ph)) A.tornado(foot(K).x, { dir: fd(K), vx: 200, dur: 1.4, scale: 1, m: N.dot * 2, force: 1200, lift: -200 }); } },
  },
  "W16+M15": {
    n: "돌풍 사슬낫",
    d: "네 번째 낫질에 사슬을 휘두른 바람이 돌풍이 되어 앞의 적을 밀쳐 낸다. 특수: 걷어차는 순간 발끝에서 공기포가 터져 걷어찬 적과 그 뒤 적들까지 멀리 날려 버린다",
    strike(A, K, C) { const q = blade(K); A.spiral(q.x, q.y, 8, "wind"); U.lastHit(C, K) && A.gust({ x: q.x, y: K.p.body.y - 14, dir: fd(K), w: 100, m: N.tick, kb: 420, up: 80 }); },
    sp: { ph(A, K, c, ph) { if (kick(ph)) { A.spiral(foot(K).x, foot(K).y, 24, "wind"); A.gust({ x: foot(K).x, y: K.p.body.y - 14, dir: fd(K), w: 180, m: N.md, kb: 820, up: 180 }); } } },
  },
  "W16+M16": {
    n: "솟바람 사슬낫",
    d: "네 번째 낫질 끝자리에서 바람 기둥이 솟아 적을 띄운다. 특수: 걸린 자리에서 바람 기둥이 솟고, 걷어차는 순간 걷어찬 적을 바람 기둥이 하늘 높이 띄운다",
    strike(A, K, C) { U.lastHit(C, K) && A.updraft({ x: blade(K).x + fd(K) * 10, gy: K.p.body.y, self: 0, m: N.lt, up: 440, r: 24 }); },
    sp: { ph(A, K, c, ph) { if (hook(ph)) { const e = endOf(c); A.updraft({ x: e.x, gy: ground(A, e.x, e.y + 20), self: 0, m: N.lt, up: 300, r: 22 }); } if (kick(ph)) A.updraft({ x: foot(K).x + fd(K) * 14, gy: K.p.body.y, self: 0, m: N.sp, up: 640, r: 30 }); } },
  },
  "W16+M17": {
    n: "돌 사슬낫",
    d: "네 번째 낫질에 낫 끝이 땅의 돌을 걸어 앞으로 내던진다. 특수: 걸린 자리에서 바위가 솟아 사슬에 감겨 끌려오고, 걷어차는 순간 그 바위를 앞으로 차 굴린다",
    strike(A, K, C) { const q = blade(K), g = ground(A, q.x, K.p.body.y); A.puff("rock", q.x, g, 3, "earth"); U.lastHit(C, K) && M.rockFly(A, q.x, g - 8, fwd(K, -0.4), { speed: 340, m: N.md, scale: 0.6 }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c); c._s = U.spr(A.sc, ART.boulder(A.sc), e.x, e.y, { depth: 28 }); A.puff("rock", e.x, e.y, 8, "earth"); }
        if (kick(ph)) { c._s?.destroy(); c._s = null; const f = foot(K), g = ground(A, f.x, K.p.body.y); const P = U.fly(A, { key: ART.boulder(A.sc), x: f.x + fd(K) * 10, y: g - 12, vx: fd(K) * 280, vy: 0, life: 1.4, r: 12, m: N.sp, el: "earth", pierce: 9, cd: 0.5, kb: 320, up: 160, spinV: fd(K) * 10, terrain: !1, tick: (P) => { P.y = A.gy(P.x, P.y) - 12; A.sc.collider?.solidAtPx?.(P.x + fd(K) * 14, P.y) && P.kill("wall"); }, end: (px, py) => A.boom(px, py, 26, N.md, { el: "earth", snd: "thud" }) }); P.s.setScale(1.2); }
      },
      tick(A, K, c) { if (reel(c) && c._s) { const q = mover(K, c); c._s.setPosition(q.x, q.y + 4).setRotation(c._s.rotation + 0.3); } },
      end(A, K, c) { c._s?.destroy(); },
    },
  },
  "W16+M18": {
    n: "가시 사슬낫",
    d: "네 번째 낫질 끝자리에서 돌가시가 솟는다. 특수: 감기는 동안 끌려오는 몸이 지나간 땅에서 돌가시가 뒤따라 솟고, 걷어찬 자리에서 큰 가시 다발이 솟는다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = blade(K).x + fd(K) * 10, g = ground(A, x, K.p.body.y); A.spikeAt(x, g, 16); A.K.trect(x - 10, x + 10, g - 30, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 260 })); } },
    sp: {
      tick(A, K, c) { if (reel(c) && U.every(K, "sk", 60)) { const q = mover(K, c), g = ground(A, q.x, q.y + 18); A.spikeAt(q.x, g, 12); A.K.trect(q.x - 8, q.x + 8, g - 26, g + 4).forEach((t) => t !== c.tgt && A.hit(t, N.tick * 2, { el: "earth", up: 200 })); } },
      ph(A, K, c, ph) { if (kick(ph)) { const x = foot(K).x + fd(K) * 16, g = ground(A, x, K.p.body.y); for (let i = -2; i <= 2; i++) A.spikeAt(x + i * 10, g, 26 - Math.abs(i) * 6); A.K.trect(x - 30, x + 30, g - 50, g + 4).forEach((t) => A.hit(t, N.md, { el: "earth", up: 340 })); } },
    },
  },
  "W16+M19": {
    n: "땅 끄는 사슬낫",
    d: "네 번째 낫질이 땅을 걸어 당겨 금이 가고 그 위 적이 튀어 오른다. 특수: 걸린 쪽에서 내 쪽으로 땅이 갈라지며 끌려오고, 걷어차는 순간 걷어찬 자리에서 땅이 앞으로 크게 갈라진다",
    strike(A, K, C) { U.lastHit(C, K) && M.fissure(A, blade(K).x + fd(K) * 20, K.p.body.y, -fd(K), { n: 3, m: N.lt, gap: 14, shake: 3 }); },
    sp: { ph(A, K, c, ph) { if (hook(ph)) { const e = endOf(c); A.crack(e.x, ground(A, e.x, e.y + 20), Math.abs(e.x - K.p.cx), "earth", e.x > K.p.cx ? -1 : 1); } if (kick(ph)) M.fissure(A, foot(K).x, K.p.body.y, fd(K), { n: 6, m: N.md, gap: 20, shake: 6 }); } },
  },
  "W16+M20": {
    n: "돌손 사슬낫",
    d: "네 번째 낫질 끝자리 땅에서 돌손이 솟아 그 위 적을 움켜쥔다. 특수: 걸린 적을 땅에서 솟은 돌손이 움켜쥐어 내 앞에 내려놓고, 걷어차는 순간 커다란 돌주먹이 함께 솟아 친다",
    strike(A, K, C) { U.lastHit(C, K) && A.hand(blade(K).x + fd(K) * 10, { m: N.lt, grab: 0.6 }); },
    sp: {
      ph(A, K, c, ph) {
        const t = c.tgt;
        if (hook(ph) && t) A.hand(tx(t), { t, m: N.lt, grab: 0.3, hold: 200 });
        if (kick(ph)) { const x = foot(K).x + fd(K) * 10, g = ground(A, x, K.p.body.y), s = A.img("vt_hand", x, g + 30, { el: "earth", origin: [0.5, 1], depth: 24, life: 2 }).setScale(1.5); A.puff("rock", x, g, 8, "earth"); A.sc.tweens.add({ targets: s, y: g + 4, duration: 110, ease: "Back.easeOut", yoyo: !0, hold: 200, onComplete: () => s.destroy() }); A.K.trect(x - 24, x + 24, g - 50, g + 4).forEach((u) => A.hit(u, N.sp, { el: "earth", kb: 360, up: 220 })); }
      },
    },
  },
  "W16+M21": {
    n: "독침 사슬낫",
    d: "낫질마다 낫 끝에서 독침이 튀고, 네 번째 낫질엔 독침이 부채꼴로 흩뿌려진다. 특수: 사슬에 독침이 줄지어 돋아 감기는 동안 양옆으로 쏘아지고, 걷어찬 적의 몸에서 독침이 터져 나온다",
    strike(A, K, C) { const q = blade(K), n = U.lastHit(C, K) ? 5 : 1; for (let i = 0; i < n; i++) M.thorn(A, q.x, q.y, fwd(K, (i - (n - 1) / 2) * 0.25), { m: N.tick, p: 1, life: 0.3 }); },
    sp: {
      tick(A, K, c) { if (reel(c) && U.every(K, "tk", 70)) { const e = endOf(c), u = rnd(0.2, 0.9), x = K.p.cx + (e.x - K.p.cx) * u, y = K.p.body.y - 22 + (e.y - K.p.body.y + 22) * u; for (const s of [-1, 1]) M.thorn(A, x, y, s * PI / 2 + rnd(-0.3, 0.3), { m: N.tick * 1.5, p: 1, speed: 300, life: 0.3 }); } },
      ph(A, K, c, ph) { const t = c.tgt; if (kick(ph)) { const x = t ? tx(t) : foot(K).x, y = t ? ty(t) : foot(K).y; for (let i = 0; i < 8; i++) M.thorn(A, x, y, (i / 8) * PI * 2, { m: N.lt, p: 2, speed: 360, life: 0.35 }); } },
    },
  },
  "W16+M22": {
    n: "독김 사슬낫",
    d: "네 번째 낫질에 사슬을 휘돌린 자리에 독구름이 남는다. 특수: 감기는 동안 사슬을 따라 독 김이 피어 줄지은 독구름이 되고, 걷어찬 자리에 짙은 독구름이 터진다",
    strike(A, K, C) { U.lastHit(C, K) ? A.cloud(K.p.cx, K.p.body.y - 20, 30, 2.2, { m: N.tick * 0.6, el: "poison", st: { poison: 1 } }) : A.puff("smoke", blade(K).x, blade(K).y, 2, "poison"); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c); for (let i = 1; i <= 4; i++) A.cloud(K.p.cx + ((e.x - K.p.cx) * i) / 4, K.p.body.y - 22 + ((e.y - K.p.body.y + 22) * i) / 4, 16, 2.6, { m: N.dot * 0.6, el: "poison", st: { poison: 1 } }); }
        if (kick(ph)) A.cloud(foot(K).x + fd(K) * 20, foot(K).y, 36, 3.5, { m: N.dot, el: "poison", st: { poison: 2 } });
      },
    },
  },
  "W16+M23": {
    n: "썩은 사슬낫",
    d: "낫에 베인 상처가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 걸린 적이 사슬을 타고 번진 썩음에 온몸이 썩어 들고, 걷어찬 순간 파리 떼가 둘레 적들에게 흩어진다",
    L: (A, t, C) => once(C, "r") && M.rot(A, t, { p: 0.12 }),
    sp: { ph(A, K, c, ph) { const t = c.tgt; if (hook(ph) && t) M.rot(A, t, { p: 0.5, poison: 2 }); if (kick(ph) && t) A.K.near(tx(t), ty(t), 90, 4, new Set([t])).forEach((u) => (M.rot(A, u, { p: 0.3 }), A.puff("drop", tx(u), ty(u), 4, "poison"))); } },
  },
  "W16+M24": {
    n: "독즙 사슬낫",
    d: "네 번째 낫질 끝자리에 독즙이 튀어 독 웅덩이가 고인다. 특수: 감기는 동안 끌려오는 몸이 지나간 땅에 독즙이 길게 끌리고, 걷어찬 자리에 독 늪이 번진다",
    strike(A, K, C) { U.lastHit(C, K) && A.pool(blade(K).x + fd(K) * 10, 18, 2.5, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: K.p.body.y - 4 }); },
    sp: {
      tick(A, K, c) { if (reel(c) && U.every(K, "pl", 70)) { const q = mover(K, c); A.pool(q.x, 12, 3, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: ground(A, q.x, q.y + 18) - 4 }); } },
      ph(A, K, c, ph) { kick(ph) && A.pool(foot(K).x + fd(K) * 20, 40, 4, { m: N.dot * 1.2, el: "poison", fx: "bubble", slow: 1, st: { poison: 2 }, y: K.p.body.y - 4 }); },
    },
  },
  "W16+B04": {
    n: "주머니 사슬낫",
    d: "네 번째 낫질에 사슬 끝에 매단 역병 주머니가 휘둘려 앞으로 날아가 터진다. 특수: 걸린 적에게 주머니가 씌워져 함께 끌려오고, 걷어차는 순간 주머니가 터져 독이 쏟아진다",
    strike(A, K, C) { U.lastHit(C, K) && M.sack(A, blade(K).x, blade(K).y, fwd(K, -0.5), { speed: 300, m: N.md, r: 34, dur: 3 }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c); c._s = U.spr(A.sc, ART.sack(A.sc), e.x, e.y - 8, { depth: 29, scale: 1.3 }); }
        if (kick(ph)) { const s = c._s; c._s = null; const x = s ? s.x : foot(K).x, y = s ? s.y : foot(K).y; s?.destroy(); M.sackBurst(A, x + fd(K) * 10, y, { m: N.sp, r: 56, dur: 4 }); }
      },
      tick(A, K, c) { if (reel(c) && c._s) { const q = mover(K, c); c._s.setPosition(q.x, q.y - 8); } },
      end(A, K, c) { c._s?.destroy(); },
    },
  },
  "W16+M25": {
    n: "빛 사슬낫",
    d: "낫질마다 낫 끝에서 빛 바늘이 튀고, 네 번째 낫질엔 빛의 창이 앞으로 날아간다(죽지 않는 것에게 두 배). 특수: 던진 사슬이 하얗게 빛나며 걸린 쪽으로 빛의 창이 사슬을 타고 날아가고, 걷어찬 자리에 빛의 창이 하늘에서 내리꽂힌다",
    strike(A, K, C) { const q = blade(K), big = U.lastHit(C, K), P = M.lightLance(A, q.x, q.y, fwd(K, 0), { m: big ? N.md : N.tick, speed: 600, life: big ? 0.4 : 0.15 }); big || P.s.setScale(0.5); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const e = endOf(c); A.bolt(K.p.cx, K.p.body.y - 22, e.x, e.y, "light", 2, 300); M.lightLance(A, K.p.cx, K.p.body.y - 22, Math.atan2(e.y - K.p.body.y + 22, e.x - K.p.cx), { m: N.md, speed: 800, life: 0.3 }); }
        if (kick(ph)) for (let i = 0; i < 3; i++) A.later(i * 50, () => M.lightLance(A, foot(K).x + fd(K) * (20 + i * 14), K.p.body.y - 150, PI / 2, { m: N.md, speed: 900, life: 0.18 }));
      },
    },
  },
  "W16+M26": {
    n: "빛 거두는 사슬낫",
    d: "낫에 베인 적에게서 빛 알갱이가 떨어져 나와 내게 날아와 체력을 채운다. 특수: 걸린 적의 빛이 사슬을 타고 쭉 빨려 들어 크게 회복된다",
    L(A, t, C) { once(C, "m") && M.motes(A, tx(t), ty(t), 1, N.heal * 0.6); },
    sp: { tick(A, K, c) { if (reel(c) && c.tgt && U.every(K, "lm", 60)) { const t = c.tgt; A.puff("star", tx(t), ty(t), 2, "light"); M.motes(A, tx(t), ty(t), 1, N.heal * 0.8); } }, ph(A, K, c, ph) { hook(ph) && c.tgt && A.hit(c.tgt, N.md, { el: "light", undead: 2 }); } },
  },
  "W16+M27": {
    n: "섬광 사슬낫",
    d: "네 번째 낫질 끝에서 하얗게 번쩍여 앞의 적이 멈칫한다. 특수: 걸린 자리에서 섬광이 터져 둘레 적들이 눈이 멀고, 걷어찬 자리에서 한 번 더 번쩍인다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = blade(K); A.flash(q.x, q.y, 22, "light", 180); A.K.tin(q.x, q.y, 34).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0)); } },
    sp: { ph(A, K, c, ph) { if (hook(ph)) { const e = endOf(c); A.flashAll({ x: e.x, y: e.y, r: 90, stun: 1.2, m: N.md }); } if (kick(ph)) A.flash(foot(K).x + fd(K) * 10, foot(K).y, 24, "light", 200); } },
  },
  "W16+M28": {
    n: "심판 사슬낫",
    d: "네 번째 낫질 끝자리에 빛기둥이 내리꽂힌다. 특수: 걸린 자리에 빛기둥이 내리꽂히고, 걷어찬 자리에 굵은 기둥이 한 번 더 떨어진다",
    strike(A, K, C) { U.lastHit(C, K) && A.pillar(blade(K).x + fd(K) * 14, { m: N.md, delay: 80, w: 9, y: K.p.body.y, warn: 0 }); },
    sp: { ph(A, K, c, ph) { if (hook(ph)) { const e = endOf(c); A.pillar(e.x, { m: N.md, delay: 0, w: 10, gy: ground(A, e.x, e.y + 20), warn: 0 }); } if (kick(ph)) A.pillar(foot(K).x + fd(K) * 24, { m: N.sp, delay: 120, w: 16, y: K.p.body.y, warn: 0 }); } },
  },
  "W16+M29": {
    n: "그림자 사슬낫",
    d: "네 번째 낫질에 낫이 벤 자리에서 그림자 구가 떠올라 가까운 적을 쫓는다. 특수: 걸린 적의 그림자를 사슬로 뜯어내 끌어오고, 걷어차는 순간 그 그림자가 큰 그림자 구가 되어 앞으로 날아간다",
    strike(A, K, C) { U.lastHit(C, K) && M.shadowBall(A, blade(K).x, blade(K).y, fwd(K, -0.4), { s: 1, speed: 200, m: N.md, home: 4 }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const t = c.tgt; c._s = U.spr(A.sc, U.orbKey(A.sc, "dark", 1), t ? tx(t) : c.ex, t ? gy(t) - 4 : c.ey, { depth: 28 }); t && A.hit(t, N.lt, { el: "dark", st: { curse: 1 } }); }
        if (kick(ph)) { c._s?.destroy(); c._s = null; M.shadowBall(A, foot(K).x, foot(K).y, fwd(K, 0), { s: 3, speed: 240, life: 2, m: N.sp, home: 2.5 }); }
      },
      tick(A, K, c) { if (reel(c) && c._s) { const q = mover(K, c); c._s.setPosition(c._s.x + (q.x - c._s.x) * 0.25, c._s.y + (q.y - c._s.y) * 0.25); } },
      end(A, K, c) { c._s?.destroy(); },
    },
  },
  "W16+M30": {
    n: "넋 낚는 사슬낫",
    d: "낫에 베인 적의 넋이 빠져나와 내게 날아와 체력을 채운다. 특수: 걸린 적의 넋을 사슬낫으로 낚아 뽑아 끌어오고 — 넋은 내게 들어오고, 넋 빠진 적은 걷어차여 날아간다",
    L(A, t, C) { once(C, "s") && M.souls(A, t, 1, N.heal * 0.6); },
    sp: { ph(A, K, c, ph) { const t = c.tgt; if (hook(ph) && t) { A.hit(t, N.md, { el: "dark", stag: 1 }); const s = U.spr(A.sc, ART.soul(A.sc), tx(t), ty(t), { depth: 29 }).setScale(1.6); A.sc.tweens.add({ targets: s, x: K.p.cx, y: K.p.body.y - 22, duration: 300, onUpdate: () => A.puff("wisp", s.x, s.y, 1, "dark"), onComplete: () => (s.destroy(), A.healAmt(K.p.maxHp * N.heal * 4)) }); } } },
  },
  "W16+M31": {
    n: "낙인 사슬낫",
    d: "낫에 베일 때마다 적의 머리 위에 저주 낙인이 새겨진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 사슬을 타고 저주가 흘러 걸린 적에게 낙인이 세 겹 새겨지고, 걷어차는 순간 그 낙인이 터진다",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: { ph(A, K, c, ph) { const t = c.tgt; if (hook(ph) && t) M.brand(A, t, 3); if (kick(ph) && t && !t.dead) A.later(60, () => M.brandPop(A, t, N.md)); } },
  },
  "W16+M32": {
    n: "어둠손 사슬낫",
    d: "네 번째 낫질 끝자리 땅에서 그림자 손이 솟아 그 위 적을 붙잡는다. 특수: 걸린 적을 그림자 손들이 함께 붙잡아 끌어오고, 걷어찬 자리에 어둠의 점이 생겨 둘레를 빨아들인다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = blade(K).x + fd(K) * 10, g = ground(A, x, K.p.body.y), t = A.K.trect(x - 16, x + 16, g - 40, g + 4)[0]; t ? M.shadowHand(A, t, { m: N.lt, hold: 0.5 }) : A.puff("wisp", x, g, 4, "dark"); },
    sp: { ph(A, K, c, ph) { const t = c.tgt; if (hook(ph) && t) M.shadowHand(A, t, { m: N.lt, hold: 0.3 }); if (kick(ph)) A.vortex(foot(K).x + fd(K) * 40, K.p.body.y - 20, { r: 110, dur: 1.1, m: N.tick, every: 0.35, force: 900, boom: 44, bm: N.md }); } },
  },
};
