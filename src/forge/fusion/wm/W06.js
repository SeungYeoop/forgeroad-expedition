// 무기+마법 조합책: 전투도끼(W06) 줄 — 2연 베기(두 번째가 무겁게 내려찍음) · 특수 「도끼 걸기」(수염으로 앞을 걸어 끌어당기고 → 내려찍음)
//   도끼 = 마법 물체를 장작 패듯 쪼개고, 멀리 있는 마법을 수염으로 걸어 끌어온다 (설계표 docs/plan/wm-design.md)
//   특수 단계: ph 0 겨눔(0.18초) → 1 걸기(c.caught = 걸려 끌려온 적) → 2 내려찍기(앞 26px)
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const fwd = (K, a = 0) => (fd(K) > 0 ? a : PI - a);
const chopX = (K) => K.p.cx + fd(K) * 26; // 내려찍는 자리
const frontX = (K, k = 0.9) => K.p.cx + fd(K) * U.reach(K) * k;
const hook = (ph) => ph === 1;
const chop = (ph) => ph === 2;
const caught = (c) => (c.caught ?? []).filter((t) => t && !t.dead);
// 앞에 맺혀 쪼개질 물체: 두 번째 베기 앞(swing에서 만들고 strike에서 쪼갬)
const toSplit = (A, K, key, o = {}) => { const x = frontX(K, 0.95), y = K.p.body.y - (o.h ?? 22), s = U.spr(A.sc, key, x, y, { depth: 28, alpha: 0, scale: o.scale }); A.sc.tweens.add({ targets: s, alpha: 1, duration: 70 }); K.st._sp = s; return s; };
const takeSplit = (K) => { const s = K.st._sp; K.st._sp = null; if (!s?.active) return null; const q = { x: s.x, y: s.y, key: s.texture.key }; s.destroy(); return q; };
// 반쪽 둘 (위 · 아래로 갈라져 날아감)
function halves(A, K, q, o = {}) {
  A.slash(q.x, q.y, 14, -1.5, 1.5, o.el, 4, 180), A.snd("crit", 0.9);
  const out = [];
  for (const k of [0, 1]) {
    const s = U.spr(A.sc, q.key, q.x, q.y, { depth: 28, scale: o.scale });
    s.setCrop(0, k ? s.height / 2 : 0, s.width, s.height / 2); // 위 반쪽 · 아래 반쪽
    out.push(U.fly(A, { s, x: q.x, y: q.y, vx: fd(K) * (o.sp ?? 260), vy: k ? 140 : -200, grav: o.grav ?? 500, life: o.life ?? 0.6, r: 8, m: o.m ?? N.lt, el: o.el, spinV: (k ? 1 : -1) * 6, pierce: 3, trail: o.el, end: o.end }));
  }
  return out;
}
// 걸어 끌어오기: 앞쪽 멀리 물체가 생겨 내려찍는 자리로 끌려온다 (o.ground = 땅을 끌며)
function drag(A, K, key, o = {}) {
  const d = fd(K), x0 = K.p.cx + d * (o.far ?? 110), x1 = chopX(K) + d * 6;
  const y0 = o.ground ? A.gy(x0, K.p.body.y - 10) - (o.h ?? 12) : K.p.body.y - (o.h ?? 22);
  const s = U.spr(A.sc, key, x0, y0, { depth: 28, scale: o.scale });
  A.puff(o.fx ?? "spark", x0, y0, 6, o.el), A.bolt(K.p.cx + d * 18, K.p.body.y - 26, x0, y0, o.el ?? "arcane", 1, 220);
  A.sc.tweens.add({ targets: s, x: x1, y: o.ground ? A.gy(x1, K.p.body.y - 10) - (o.h ?? 12) : K.p.body.y - (o.h ?? 22), duration: o.dur ?? 240, ease: "Quad.easeIn",
    onUpdate: () => o.trail?.(s.x, s.y) });
  return s;
}
const done = (s) => { if (!s?.active) return null; const q = { x: s.x, y: s.y }; s.destroy(); return q; };

export const W06 = {
  "W06+M01": {
    n: "화구 쪼개는 도끼",
    d: "두 번째 베기 앞에 화염구가 맺히고, 도끼가 그것을 장작 패듯 둘로 쪼갠다 — 반쪽들이 위아래로 갈라져 날아가 터진다. 특수: 앞쪽 멀리 큰 화염구를 수염으로 걸어 땅을 끌며 당겨 오고(끌려온 땅이 탄다), 내려찍어 쪼개면 양쪽으로 불이 쏟아진다",
    swing(A, K, C) { U.lastHit(C, K) && toSplit(A, K, U.orbKey(A.sc, "fire", 2)); },
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const q = takeSplit(K); q && halves(A, K, q, { el: "fire", m: N.lt, end: (px, py) => M.pop(A, "fire", px, py, 1, N.md) }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) c._o = drag(A, K, U.orbKey(A.sc, "fire", 3), { ground: 1, h: 16, el: "fire", fx: "flame", trail: (x, y) => Math.random() < 0.6 && (A.puff("flame", x, y + 10, 2, "fire"), A.pool(x, 8, 1.5, { m: N.dot * 0.5, st: { burn: 1 }, y: y + 12 })) });
        if (chop(ph)) { const q = done(c._o); if (!q) return; U.burst(A.sc, "fire", 2, q.x, q.y); A.boom(q.x, q.y, 44, N.big, { el: "fire", st: { burn: 2 } }); for (const d of [-1, 1]) M.flame(A, () => ({ x: q.x, y: K.p.body.y - 6 }), d > 0 ? 0.05 : PI - 0.05, { n: 6, dur: 0.35, len: 90, m: N.tick * 1.5 }); }
      },
      end(A, K, c) { c._o?.destroy(); },
    },
  },
  "W06+M02": {
    n: "고리 가르는 도끼",
    d: "두 번째 베기가 맞은 적 둘레에 불꽃 고리를 씌웠다가 쪼개, 두 반원이 양쪽으로 땅을 굴러간다. 특수: 걸려 끌려온 적들 둘레로 불꽃 고리가 갇히듯 둘러싸고, 내려찍는 순간 고리가 조여들며 터진다",
    L(A, t, C, K) { if (U.lastHit(C, K) && once(C, "r")) { A.flash(tx(t), ty(t), 22, "fire", 160); for (const d of [-1, 1]) M.rollRing(A, tx(t), gy(t), d, { m: N.tick * 2, dur: 1.2, speed: 160, R: 14 }); } },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) c._r = M.flameRing(A, () => ({ x: chopX(K), y: K.p.body.y - 26 }), { n: 10, R: 40, dur: 0.6, m: N.tick, spd: 5 });
        if (chop(ph)) { c._r && (c._r.t = 0); const x = chopX(K), y = K.p.body.y - 24; for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; A.later(i * 10, () => U.fly(A, { key: PFX_FIRE(A), x: x + Math.cos(a) * 40, y: y + Math.sin(a) * 40, vx: -Math.cos(a) * 160, vy: -Math.sin(a) * 160, life: 0.22, r: 6, m: 0, el: "fire", face: !0 })); } A.later(220, () => A.boom(x, y, 46, N.sp, { el: "fire", st: { burn: 2 } })); }
      },
    },
  },
  "W06+M03": {
    n: "불부채 도끼",
    d: "내려찍는 도끼날에서 불이 앞 아래로 부채처럼 쏟아져 땅을 핥는다. 특수: 걸어 당기는 줄을 따라 불길이 땅을 타고 끌려오고, 내려찍으면 그 불이 앞으로 되쏟아진다",
    strike(A, K, C) { const q = U.tip(K, 0.7, -16); for (const a of [0.2, 0.5, 0.8]) M.flame(A, () => q, fwd(K, a), { n: U.lastHit(C, K) ? 3 : 2, dur: 0.15, len: 56, m: N.tick }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) for (let i = 0; i < 6; i++) A.later(i * 40, () => { const x = K.p.cx + fd(K) * (110 - i * 16); A.puff("flame", x, A.gy(x, K.p.body.y - 8) - 4, 4, "fire"); A.K.trect(x - 10, x + 10, K.p.body.y - 40, K.p.body.y + 4).forEach((t) => A.hit(t, N.tick, { el: "fire", st: { burn: 1 }, kb: 0 })); });
        if (chop(ph)) M.flame(A, () => ({ x: chopX(K), y: K.p.body.y - 8 }), fwd(K, 0.05), { n: 10, dur: 0.5, len: 120, m: N.tick * 1.5 });
      },
    },
  },
  "W06+M04": {
    n: "유성 패는 도끼",
    d: "두 번째 베기에 하늘에서 떨어지는 작은 운석을 도끼가 쪼개, 불똥 조각들이 앞으로 흩어져 박힌다. 특수: 하늘의 운석을 수염으로 걸어 비스듬히 끌어내리고, 내려찍어 깨뜨려 불똥이 사방으로 터진다",
    swing(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const x = frontX(K, 0.9), y = K.p.body.y - 24, s = U.spr(A.sc, ART.meteor(A.sc, 0), x + fd(K) * 20, y - 90, { depth: 28, rot: PI / 2 });
      A.sc.tweens.add({ targets: s, x, y, duration: 140, onComplete: () => { K.st._sp = s; } });
    },
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      A.later(10, () => { const s = K.st._sp; K.st._sp = null; const q = s?.active ? { x: s.x, y: s.y } : { x: frontX(K), y: K.p.body.y - 24 }; s?.destroy(); A.slash(q.x, q.y, 14, -1.5, 1.5, "fire", 4, 180); for (let i = 0; i < 5; i++) U.fly(A, { key: PFX_FIRE(A), x: q.x, y: q.y, ang: fwd(K, -0.5 + i * 0.25), speed: rnd(260, 340), grav: 600, life: 0.5, r: 5, m: N.tick * 1.5, el: "fire", st: { burn: 1 }, face: !0, end: (px, py) => A.puff("ember", px, py, 3, "fire") }); });
    },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const x = chopX(K), g = K.p.body.y, s = U.spr(A.sc, ART.meteor(A.sc, 2), x + fd(K) * 150, g - 160, { depth: 28 }); s.setRotation(Math.atan2(140, -fd(K) * 150)); A.bolt(K.p.cx, g - 30, s.x, s.y, "fire", 1, 260); A.sc.tweens.add({ targets: s, x, y: g - 24, duration: 260, ease: "Quad.easeIn", onUpdate: () => A.puff("smoke", s.x, s.y, 1, "fire") }); c._o = s; }
        if (chop(ph)) { const q = done(c._o); if (!q) return; A.boom(q.x, q.y, 54, N.big, { el: "fire", st: { burn: 2 }, cam: 1 }); A.crack(q.x, K.p.body.y, 60); for (let i = 0; i < 9; i++) U.fly(A, { key: PFX_FIRE(A), x: q.x, y: q.y, ang: -PI / 2 + (i - 4) * 0.33, speed: rnd(220, 320), grav: 700, life: 0.7, r: 5, m: N.lt, el: "fire", st: { burn: 1 }, face: !0, end: (px, py) => A.pool(px, 8, 1.2, { m: N.dot * 0.5, st: { burn: 1 }, y: A.gy(px, py - 6) - 3 }) }); }
      },
      end(A, K, c) { c._o?.destroy(); },
    },
  },
  "W06+B05": {
    n: "심장 박은 도끼",
    d: "도끼머리에 불꽃 심장이 박혀 있어, 두 번째 베기마다 심장이 고동치며 날을 따라 불 파동이 앞으로 퍼진다. 특수: 내려찍기가 걸려 온 적의 몸에 심장을 박아 넣는다 — 그 적이 세 번 고동치다 불덩이로 터진다",
    tick(A, K) { U.held(A, K, "hx", { el: "fire", at: (K) => U.tip(K, 0.55, -26), key: () => ART.heart(A.sc, 0), bob: 0 }); },
    strike(A, K, C) { if (U.lastHit(C, K)) { const H = K.st.hx; H && A.sc.tweens.add({ targets: H.s, scale: 1.5, duration: 60, yoyo: !0 }); A.nova(frontX(K, 0.8), K.p.body.y - 18, 34, N.lt, { el: "fire", st: { burn: 1 }, snd: "thud" }); } },
    sp: {
      ph(A, K, c, ph) {
        if (!chop(ph)) return;
        const ts = caught(c), t = ts[0] ?? U.nearFoe(A, chopX(K), K.p.cy, 50);
        if (!t) return void M.heart(A, K, chopX(K), K.p.body.y - 14, { s: 1, n: 3, every: 0.4, m: N.md, R: 44 });
        M.heart(A, K, tx(t), ty(t), { s: 1, n: 3, every: 0.4, m: N.md, R: 46, follow: () => (t.dead ? { x: tx(t), y: ty(t) } : { x: tx(t), y: ty(t) }) });
      },
    },
  },
  "W06+M05": {
    n: "얼음 장작 도끼",
    d: "두 번째 베기 앞 땅에서 얼음 창이 솟고, 도끼가 그것을 장작 패듯 쪼개 얼음 쪼가리 넷이 앞으로 부채꼴로 날아간다. 특수: 걸려 끌려온 적 위로 얼음 창이 내리꽂혀 그 자리에 못 박는다",
    swing(A, K, C) { if (U.lastHit(C, K)) { const s = toSplit(A, K, ART.iceLance(A.sc), { h: 20 }); s.setRotation(-PI / 2); A.puff("shard", s.x, K.p.body.y, 5, "ice"); } },
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const q = takeSplit(K); if (!q) return; A.slash(q.x, q.y, 14, -1.5, 1.5, "ice", 4, 180), A.snd("ice", 0.9); for (let i = 0; i < 4; i++) { const P = M.iceLance(A, q.x, q.y, fwd(K, -0.3 + i * 0.2), { m: N.lt, speed: 460, life: 0.35, pierce: 1 }); P.s.setScale(0.55); } },
    sp: { ph(A, K, c, ph) { if (chop(ph)) { const ts = caught(c); (ts.length ? ts : U.near(A, chopX(K), K.p.cy, 60, 2)).slice(0, 4).forEach((t, i) => A.later(i * 50, () => M.iceLance(A, tx(t) + rnd(-4, 4), ty(t) - 100, PI / 2, { m: N.md, speed: 700, life: 0.25, pierce: 0, end: (px, py) => (U.burst(A.sc, "ice", 0, px, py), t.dead || t.statuses.apply({ type: "freeze", chance: 1, dur: 1 }, 0)) }))); } } },
  },
  "W06+M06": {
    n: "서리 날 도끼",
    d: "도끼날에 서리가 앉아, 맞은 적이 서리 껍질을 뒤집어쓰고 굼떠진다. 특수: 끌려온 땅이 하얗게 얼어붙고, 내려찍으면 얼음 땅이 앞으로 갈라지며 서리 파동이 달린다",
    L(A, t, C) { once(C, "f") && (A.puff("shard", tx(t), ty(t), 4, "ice"), U.chill(t, 0.4, 1.8)); },
    tick(A, K) { U.every(K, "fx", 160) && A.puff("mist", U.tip(K, 0.85, -26).x, U.tip(K, 0.85, -26).y, 1, "ice"); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) for (let i = 0; i < 6; i++) A.later(i * 35, () => { const x = K.p.cx + fd(K) * (110 - i * 16); A.spikeAt(x, A.gy(x, K.p.body.y - 8), 6, !0); A.puff("mist", x, K.p.body.y - 4, 1, "ice"); });
        if (chop(ph)) M.frostWave(A, chopX(K), K.p.body.y, fd(K), { n: 7, m: N.md, gap: 18 });
      },
    },
  },
  "W06+M07": {
    n: "빙벽 패는 도끼",
    d: "두 번째 베기가 앞에 빙벽을 세운다(적과 투사체를 막음). 빙벽을 도끼로 치면 얼음덩이 셋으로 쪼개져 앞으로 굴러 떨어지며 적을 친다. 특수: 앞의 빙벽을 수염으로 걸어 끌어오며 그 앞의 적까지 밀어오고, 내려찍어 벽째 앞으로 부숴 버린다",
    strike(A, K, C) {
      if (!U.lastHit(C, K) || (K.st.props ?? []).some((P) => !P.dead)) return;
      M.iceWall(A, K, frontX(K, 1.3), K.p.body.y, { life: 5, rise: N.lt, strike: (A2, K2, P, dir) => chopWall(A2, P, dir) });
    },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) {
          const d = fd(K), x0 = K.p.cx + d * 110, W = M.iceWall(A, K, x0, K.p.body.y, { life: 2, rise: 0, cap: 8 });
          c._w = W;
          A.bolt(K.p.cx + d * 18, K.p.body.y - 26, x0, K.p.body.y - 30, "ice", 1, 240);
          A.sc.tweens.add({ targets: W, x: chopX(K) + d * 16, duration: 240, ease: "Quad.easeIn", onUpdate: () => { for (const t of A.K.trect(W.x - 30, W.x + 30, W.y - 46, W.y + 2)) t.kind !== "boss" && (d > 0 ? tx(t) < W.x : tx(t) > W.x) && (t.body.x = W.x - d * (14 + t.body.w / 2)); A.puff("shard", W.x, W.y - 2, 1, "ice"); } });
        }
        if (chop(ph) && c._w && !c._w.dead) M.shatter(A, c._w, fd(K), { shard: N.md, shards: 9 });
      },
    },
  },
  "W06+M08": {
    n: "서리구 쪼개는 도끼",
    d: "두 번째 베기 앞에 뜬 서리 구슬을 쪼개, 두 쪽이 위아래로 날아가며 지나는 곳을 얼린다. 특수: 멀리 있는 큰 서리 구슬을 걸어 당겨 오고, 내려찍어 쪼개면 작은 서리 구슬들이 사방으로 흩어진다",
    swing(A, K, C) { U.lastHit(C, K) && toSplit(A, K, U.orbKey(A.sc, "ice", 2)); },
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const q = takeSplit(K); q && halves(A, K, q, { el: "ice", m: N.lt, sp: 200, end: (px, py) => A.nova(px, py, 26, N.tick, { el: "ice", snd: 0, dur: 220 }).forEach((t) => U.chill(t, 0.45, 1.8)) }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) c._o = drag(A, K, U.orbKey(A.sc, "ice", 3), { el: "ice", fx: "shard", trail: (x, y) => Math.random() < 0.4 && A.puff("shard", x, y, 1, "ice") });
        if (chop(ph)) { const q = done(c._o); if (!q) return; U.burst(A.sc, "ice", 2, q.x, q.y); for (let i = 0; i < 6; i++) M.frostOrb(A, q.x, q.y, -PI / 2 + (i - 2.5) * 0.45, { s: 0, speed: 200, life: 0.9, m: N.lt, R: 22, dm: N.tick }); }
      },
      end(A, K, c) { c._o?.destroy(); },
    },
  },
  "W06+M09": {
    n: "번개 쐐기 도끼",
    d: "두 번째 베기가 앞 아래로 V자 모양의 번개 화살 둘을 내던진다. 특수: 걸려 끌려온 적들과 도끼가 번개 줄로 이어져 지지직거리다가, 내려찍는 순간 줄째 크게 방전된다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = U.tip(K, 0.6, -30); for (const a of [0.25, 0.65]) M.zapLine(A, q.x, q.y, fwd(K, a), { len: 110, m: N.lt, w: 2 }); } },
    sp: {
      tick(A, K, c) { if (c.ph === 1 && U.every(K, "lk", 60)) caught(c).forEach((t) => A.bolt(K.p.cx + fd(K) * 14, K.p.body.y - 26, tx(t), ty(t), "lightning", 1, 80)); },
      ph(A, K, c, ph) { if (chop(ph)) { const ts = caught(c); ts.forEach((t) => (A.bolt(chopX(K), K.p.body.y - 20, tx(t), ty(t), "lightning", 4, 220), A.hit(t, N.sp, { el: "lightning", st: { stun: 0.5 } }), U.burst(A.sc, "lightning", 1, tx(t), ty(t)))); ts.length || M.zapLine(A, chopX(K), K.p.body.y - 6, fwd(K, 0), { len: 120, m: N.md, w: 3 }); } },
    },
  },
  "W06+M10": {
    n: "벼락 도끼",
    d: "두 번째 베기에 치켜든 도끼머리로 벼락이 떨어지고, 내려친 날을 타고 맞은 적에게 흘러 들어간다. 특수: 내려찍는 순간 걸려 온 적들에게 벼락이 하나씩 내리꽂힌다",
    swing(A, K, C) { if (U.lastHit(C, K)) { const q = U.tip(K, 0.2, -48); A.bolt(q.x, q.y - 150, q.x, q.y, "lightning", 3, 200), A.snd("lightning", 0.5); } },
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "b") && (A.bolt(K.p.cx, K.p.body.y - 30, tx(t), ty(t), "lightning", 2, 160), A.hit(t, N.md, { el: "lightning", st: { stun: 0.3 } })); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) { const ts = caught(c); (ts.length ? ts.map(tx) : [chopX(K) + fd(K) * 20]).forEach((x, i) => M.thunder(A, x, { m: N.sp, delay: 30 + i * 60, y: K.p.body.y, cloud: 0 })); } } },
  },
  "W06+M11": {
    n: "번개 사슬 도끼",
    d: "맞은 적에게서 번개가 꺾여 곁의 적 하나에게 튄다. 특수: 걸려 끌려온 적들끼리 번개로 이어져, 내려찍는 순간 서로를 지진다",
    L(A, t, C) { once(C, "c") && A.chain(tx(t), ty(t), 1, { el: "lightning", m: N.lt, r: 90 }); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) { const ts = caught(c); ts.forEach((t, i) => ts.slice(i + 1).forEach((u) => A.bolt(tx(t), ty(t), tx(u), ty(u), "lightning", 2, 240))); ts.forEach((t) => A.hit(t, N.md * (1 + ts.length * 0.2), { el: "lightning", st: { stun: 0.4 } })); ts.length || A.chain(chopX(K), K.p.cy, 3, { el: "lightning", m: N.md }); } } },
  },
  "W06+M12": {
    n: "뇌구 쪼개는 도끼",
    d: "두 번째 베기가 앞에 뜬 번개 구슬을 쪼개, 작은 구슬 둘로 나뉘어 날아가며 지나는 적을 지진다. 특수: 번개 구슬을 걸어 당겨 와 내려찍어 셋으로 쪼갠다 — 셋이 떠서 둘레를 지진다",
    swing(A, K, C) { U.lastHit(C, K) && toSplit(A, K, U.orbKey(A.sc, "lightning", 2)); },
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const q = takeSplit(K); q && halves(A, K, q, { el: "lightning", m: N.lt, sp: 220, grav: 200, life: 0.8, end: (px, py) => M.pop(A, "lightning", px, py, 0, N.lt) }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) c._o = drag(A, K, U.orbKey(A.sc, "lightning", 3), { el: "lightning" });
        if (chop(ph)) { const q = done(c._o); if (!q) return; U.burst(A.sc, "lightning", 1, q.x, q.y); [-34, 0, 34].forEach((dx) => M.sparkOrb(A, q.x + dx, q.y - 4, { s: 1, dur: 2, every: 0.3, m: N.lt, r: 70 })); }
      },
      end(A, K, c) { c._o?.destroy(); },
    },
  },
  "W06+M13": {
    n: "바람 도끼",
    d: "두 번째 베기가 빙글빙글 도는 바람 도끼날을 던진다 — 포물선을 그리며 날아가 지나는 적을 벤다. 특수: 내려찍는 도끼에서 큰 세로 바람 칼날이 앞으로 땅을 스치며 날아간다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = U.tip(K, 0.6, -30); U.fly(A, { key: ART.windBlade(A.sc), x: q.x, y: q.y, vx: fd(K) * 300, vy: -200, grav: 500, life: 1, r: 11, m: N.md, el: "wind", pierce: 9, spinV: fd(K) * 18, kb: 160 }); } },
    sp: { ph(A, K, c, ph) { if (chop(ph)) { const P = M.windBlade(A, chopX(K), K.p.body.y - 24, fwd(K, 0), { m: N.sp, speed: 340, life: 0.7, scale: 2 }); P.r = 20; P.o.face = !1; P.s.setRotation(fd(K) > 0 ? 0 : PI); } } },
  },
  "W06+M14": {
    n: "회오리 도끼",
    d: "두 번째 베기에 몸을 한 바퀴 돌려, 둘레에 작은 회오리를 일으킨다. 특수: 앞쪽 멀리 일어난 회오리가 앞의 적들을 휘감은 채 내게로 끌려오고, 내려찍어 흩어 버린다",
    strike(A, K, C) { U.lastHit(C, K) && A.tornado(K.p.cx, { follow: 1, dur: 0.6, scale: 0.6, m: N.tick, force: 600, lift: -60 }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) c._tw = A.tornado(K.p.cx + fd(K) * 120, { dir: -fd(K), vx: 400, dur: 0.26, scale: 0.85, m: N.tick, force: 1400, lift: -60 });
        if (chop(ph)) { A.gust({ x: chopX(K) - fd(K) * 10, y: K.p.body.y - 12, dir: fd(K), w: 90, m: N.md, kb: 420, up: 200 }); A.spiral(chopX(K), K.p.body.y - 20, 40, "wind"); }
      },
    },
  },
  "W06+M15": {
    n: "바람몰이 도끼",
    d: "베기마다 넓은 도끼날이 바람을 일으켜 맞은 적을 밀어낸다. 특수: 걸어 당길 때 바람이 거꾸로 빨아들여 앞의 적과 투사체를 당겨 오고, 내려찍으면 앞으로 돌풍이 터진다",
    L(A, t, C, K) { once(C, "g") && (A.hit(t, N.tick, { el: "wind", kb: U.lastHit(C, K) ? 420 : 240 }), A.puff("leaf", tx(t), ty(t), 3, "wind")); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { A.K.trect(Math.min(K.p.cx, K.p.cx + fd(K) * 140), Math.max(K.p.cx, K.p.cx + fd(K) * 140), K.p.body.y - 60, K.p.body.y + 4).forEach((t) => t.kind !== "boss" && (t.body.vx = -fd(K) * 380)); for (let i = 0; i < 12; i++) A.puff("leaf", K.p.cx + fd(K) * rnd(40, 140), K.p.body.y - rnd(0, 50), 1, "wind"); A.spiral(K.p.cx + fd(K) * 30, K.p.body.y - 20, 30, "wind"); }
        if (chop(ph)) A.gust({ x: chopX(K) - fd(K) * 16, y: K.p.body.y - 12, dir: fd(K), w: 170, m: N.md, kb: 700, up: 160 });
      },
    },
  },
  "W06+M16": {
    n: "솟바람 도끼",
    d: "두 번째 베기에 맞은 적 발밑에서 바람 기둥이 솟아 띄운다. 특수: 내려찍는 충격에 걸려 온 적들 발밑에서 바람 기둥이 솟아 높이 날려 버린다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "u") && A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.lt, up: 460, r: 26 }); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) { const ts = caught(c); (ts.length ? ts.map(tx) : [chopX(K) + fd(K) * 10]).forEach((x) => A.updraft({ x, gy: K.p.body.y, self: 0, m: N.md, up: 600, r: 26 })); } } },
  },
  "W06+M17": {
    n: "바위 패는 도끼",
    d: "두 번째 베기가 땅의 바위를 쪼개 돌조각 셋이 앞으로 튄다. 특수: 앞에서 굴러오는 바위를 수염으로 걸어 당기고, 내려찍어 반으로 쪼개면 두 쪽이 앞으로 굴러가며 적을 깔아뭉갠다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const x = frontX(K), g = K.p.body.y; A.puff("rock", x, g, 8, "earth"); for (let i = 0; i < 3; i++) { const P = M.rockFly(A, x, g - 8, fwd(K, -0.2 - i * 0.3), { speed: 320, m: N.lt, mEnd: N.tick, grav: 900 }); P.s.setScale(0.5); P.r = 6; } },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) c._o = drag(A, K, ART.boulder(A.sc), { ground: 1, h: 11, el: "earth", fx: "rock", scale: 1.2, trail: (x, y) => Math.random() < 0.5 && A.puff("smoke", x, y + 10, 1, "earth") });
        if (chop(ph)) { const q = done(c._o); if (!q) return; A.slash(q.x, q.y, 16, -1.5, 1.5, "earth", 5, 180), A.shake(4), A.snd("thud", 1.2); for (const k of [0, 1]) A.later(k * 90, () => { const g = K.p.body.y, P = U.fly(A, { key: ART.boulder(A.sc), x: q.x, y: g - 10, vx: fd(K) * (200 + k * 60), vy: 0, life: 1.2, r: 10, m: N.md, el: "earth", pierce: 9, cd: 0.5, kb: 280, up: 140, spinV: fd(K) * 10, terrain: !1, tick: (P) => { P.y = A.gy(P.x, P.y) - 10; } }); P.s.setCrop(k ? 12 : 0, 0, 12, 24); }); }
      },
      end(A, K, c) { c._o?.destroy(); },
    },
  },
  "W06+M18": {
    n: "가시 몰이 도끼",
    d: "내려찍은 자리에서 돌가시가 솟는다. 특수: 걸려 온 적들 등 뒤에서 돌가시가 솟아 그들을 내 앞으로 밀어붙이고, 내려찍는다",
    strike(A, K, C) { U.lastHit(C, K) && A.spikes(frontX(K, 0.8), fd(K), 2, { m: N.lt, gap: 16, step: 40, s: 1 }); },
    sp: { ph(A, K, c, ph) { if (hook(ph)) A.spikes(K.p.cx + fd(K) * 100, -fd(K), 3, { m: N.lt, gap: 20, step: 50, s: 1.2, kb: 300, dir: -fd(K) }); } },
  },
  "W06+M19": {
    n: "땅 패는 도끼",
    d: "두 번째 베기가 땅을 찍어 앞으로 짧은 금이 달린다. 특수: 내려찍은 자리에서 앞으로 땅이 크게 쪼개지며 금 위의 적이 튀어 오른다",
    strike(A, K, C) { U.lastHit(C, K) && M.fissure(A, frontX(K, 0.8), K.p.body.y, fd(K), { n: 3, m: N.lt, gap: 16, shake: 2 }); },
    sp: { ph(A, K, c, ph) { chop(ph) && M.fissure(A, chopX(K), K.p.body.y, fd(K), { n: 8, m: N.md, gap: 22, shake: 7 }); } },
  },
  "W06+M20": {
    n: "돌주먹 도끼",
    d: "두 번째 베기에 땅에서 돌주먹이 솟아 맞은 적을 올려친다. 특수: 걸려 끌려온 적을 돌손이 붙잡아 내려찍기 앞에 세워 둔다",
    L(A, t, C, K) { if (U.lastHit(C, K) && once(C, "h")) { A.hand(tx(t), { t, m: N.lt, grab: 0.1 }); A.later(150, () => t.kind !== "boss" && !t.dead && (t.body.vy = -460)); } },
    sp: { ph(A, K, c, ph) { if (hook(ph)) A.later(200, () => caught(c).forEach((t) => A.hand(tx(t), { t, m: N.lt, grab: 0.8 }))); } },
  },
  "W06+M21": {
    n: "독침 도끼",
    d: "베기 궤적에서 독침이 흩뿌려져 앞의 적에게 박힌다. 특수: 내려찍기가 걸려 온 적들에게 독침 다발을 깊이 박아 넣는다",
    strike(A, K, C) { const q = U.tip(K, 0.6, -26); for (let i = 0; i < (U.lastHit(C, K) ? 4 : 2); i++) M.thorn(A, q.x, q.y, fwd(K, -0.3 + i * 0.2), { m: N.tick, p: 1, life: 0.35 }); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) caught(c).forEach((t) => { for (let i = 0; i < 4; i++) A.later(i * 40, () => M.thorn(A, tx(t) - fd(K) * 30, ty(t) - 30, Math.atan2(30, fd(K) * 30) + rnd(-0.1, 0.1), { m: N.lt, p: 2, speed: 400, life: 0.15 })); }); } },
  },
  "W06+M22": {
    n: "독구름 도끼",
    d: "두 번째 베기 자리에 독 김이 피어올라 잠시 머문다. 특수: 멀리 있는 독구름을 수염으로 걸어 끌어오고, 내려찍어 둘레로 흩어 깐다",
    strike(A, K, C) { U.lastHit(C, K) && A.cloud(frontX(K), K.p.body.y - 18, 22, 1.6, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) { const x0 = K.p.cx + fd(K) * 110; for (let i = 0; i < 6; i++) A.later(i * 40, () => A.puff("smoke", x0 + (chopX(K) - x0) * (i / 5), K.p.body.y - 24, 6, "poison")); }
        if (chop(ph)) for (const dx of [-36, 0, 36]) A.cloud(chopX(K) + dx, K.p.body.y - 18, 26, 3, { m: N.dot * 0.7, el: "poison", st: { poison: 1 } });
      },
    },
  },
  "W06+M23": {
    n: "썩은 도끼",
    d: "맞은 상처가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 걸려 끌려온 적들이 한꺼번에 썩어 들고 파리 떼가 들끓는다",
    L: (A, t, C) => once(C, "r") && M.rot(A, t, { p: 0.2 }),
    sp: { ph(A, K, c, ph) { if (chop(ph)) caught(c).forEach((t) => (M.rot(A, t, { p: 0.45 }), A.puff("drop", tx(t), ty(t), 8, "poison"), A.hit(t, N.md, { el: "poison" }))); } },
  },
  "W06+M24": {
    n: "독 튀기는 도끼",
    d: "내려찍은 자리에 독이 튀어 웅덩이가 고인다(두 번째 베기). 특수: 걸려 끌려온 땅 자국이 그대로 독 늪이 된다",
    strike(A, K, C) { U.lastHit(C, K) && (A.puff("bubble", frontX(K), K.p.body.y - 4, 6, "poison"), A.pool(frontX(K), 22, 2.5, { m: N.tick, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 })); },
    sp: { ph(A, K, c, ph) { if (hook(ph)) { const x0 = K.p.cx + fd(K) * 110, x1 = chopX(K); A.pool((x0 + x1) / 2, Math.abs(x0 - x1) / 2 + 10, 4, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }); } } },
  },
  "W06+B04": {
    n: "주머니 패는 도끼",
    d: "두 번째 베기 앞에 역병 주머니가 떠오르고, 도끼가 쪼개 독이 앞으로 쏟아진다. 특수: 앞쪽 멀리 주머니를 수염으로 걸어 끌어오고, 내려찍어 터뜨린다 — 독 늪과 독 김이 퍼진다",
    swing(A, K, C) { U.lastHit(C, K) && toSplit(A, K, ART.sack(A.sc)); },
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const q = takeSplit(K); if (!q) return; A.slash(q.x, q.y, 12, -1.4, 1.4, "poison", 4, 180); A.stream({ n: 6, dur: 0.35, len: 80, m: N.lt * 0.6, st: { poison: 2 }, from: () => q, ang: fwd(K, 0.3), el: "poison", fx: "drop" }); A.pool(q.x + fd(K) * 30, 22, 2, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: K.p.body.y - 4 }); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) c._o = drag(A, K, ART.sack(A.sc), { el: "poison", fx: "bubble" });
        if (chop(ph)) { const q = done(c._o); q && M.sackBurst(A, q.x, q.y, { m: N.sp, r: 50, dur: 4 }); }
      },
      end(A, K, c) { c._o?.destroy(); },
    },
  },
  "W06+M25": {
    n: "빛 도끼",
    d: "두 번째 베기 궤적이 빛으로 남아 한 박자 늦게 같은 자리를 한 번 더 내려친다(죽지 않는 것에게 두 배). 특수: 내려찍는 순간 걸려 온 적들 위로 빛의 창이 내리꽂힌다",
    strike(A, K, C) { if (U.lastHit(C, K)) A.later(150, () => { U.arc(A, K, C, "light", { w: 10, dur: 260 }); A.area(frontX(K, 0.6), K.p.body.y - 22, 30, N.md, { el: "light", undead: 2 }); }); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) { const ts = caught(c); (ts.length ? ts.map(tx) : [chopX(K) + fd(K) * 20]).forEach((x, i) => A.later(i * 50, () => M.lightLance(A, x, K.p.body.y - 140, PI / 2, { m: N.sp, speed: 800, life: 0.3, end: (px, py) => A.rays(px, py, 26, "light", 8) }))); } } },
  },
  "W06+M26": {
    n: "은총 도끼",
    d: "맞은 적에게서 빛 알갱이가 빠져나와 내 몸으로 날아온다. 특수: 걸려 끌려온 적들에게서 빛 알갱이가 한꺼번에 몰려와 크게 회복된다",
    L(A, t, C) { once(C, "m") && M.motes(A, tx(t), ty(t), 1, N.heal); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) caught(c).forEach((t) => (A.flash(tx(t), ty(t), 16, "light", 200), A.hit(t, N.md, { el: "light", undead: 2 }), M.motes(A, tx(t), ty(t), 3, N.heal))); } },
  },
  "W06+M27": {
    n: "섬광 도끼",
    d: "두 번째 베기에 도끼날이 번쩍여 앞의 적이 멈칫한다. 특수: 내려찍는 순간 큰 섬광이 터져 둘레 적들이 눈이 먼다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = frontX(K); A.flash(x, K.p.body.y - 20, 30, "light", 200), A.rays(x, K.p.body.y - 20, 28, "light", 8); A.K.tin(x, K.p.body.y - 20, 40).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0)); } },
    sp: { ph(A, K, c, ph) { chop(ph) && A.flashAll({ x: chopX(K), y: K.p.body.y - 20, r: 130, stun: 1.3, m: N.md }); } },
  },
  "W06+M28": {
    n: "심판 도끼",
    d: "두 번째 베기 자리로 심판의 빛기둥이 내리꽂힌다. 특수: 걸려 끌려온 적마다 빛기둥이 하나씩 내리꽂힌다",
    strike(A, K, C) { U.lastHit(C, K) && A.pillar(frontX(K), { m: N.md, delay: 150, w: 10, y: K.p.body.y }); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) { const ts = caught(c); (ts.length ? ts.map(tx) : [chopX(K) + fd(K) * 20]).forEach((x, i) => A.pillar(x, { m: N.md, delay: 80 + i * 90, w: 11, y: K.p.body.y })); } } },
  },
  "W06+M29": {
    n: "그림자 도끼",
    d: "두 번째 베기에 도끼 그림자가 떨어져 나와 그림자 구가 되어 적을 쫓는다. 특수: 걸려 끌려온 적들의 그림자가 땅에서 떨어져 구가 되어 떠올라 적을 쫓는다",
    strike(A, K, C) { U.lastHit(C, K) && M.shadowBall(A, frontX(K), K.p.body.y - 6, fwd(K, -0.5), { s: 1, speed: 200, m: N.md, home: 4 }); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) { const ts = caught(c); (ts.length ? ts : [null, null]).slice(0, 4).forEach((t, i) => M.shadowBall(A, t ? tx(t) : chopX(K), t ? gy(t) - 4 : K.p.body.y - 4, -PI / 2 + (i - 1) * 0.6, { s: 1, speed: 180, life: 2, m: N.md, home: 3.5 })); } } },
  },
  "W06+M30": {
    n: "흡혼 도끼",
    d: "맞은 적의 넋이 빠져나와 내 몸으로 날아든다. 특수: 걸려 끌려온 적들의 넋이 한꺼번에 뽑혀 온다",
    L(A, t, C) { once(C, "s") && M.souls(A, t, 1, N.heal * 0.8); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) caught(c).forEach((t) => (A.hit(t, N.md, { el: "dark" }), M.souls(A, t, 2, N.heal))); } },
  },
  "W06+M31": {
    n: "낙인 도끼",
    d: "맞을 때마다 적의 머리 위에 저주 낙인이 새겨진다(5겹 · 겹마다 받는 피해 증가). 특수: 내려찍기가 걸려 끌려온 적들의 낙인을 한꺼번에 터뜨린다",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: { ph(A, K, c, ph) { if (chop(ph)) { const ts = caught(c); (ts.length ? ts : A.K.tin(chopX(K), K.p.cy, 60)).forEach((t, i) => A.later(i * 50, () => M.brandPop(A, t, N.md) || M.brand(A, t, 2))); } } },
  },
  "W06+M32": {
    n: "어둠손 도끼",
    d: "그림자 손이 맞은 적을 붙잡아 다음 베기 앞에 세운다. 특수: 그림자 손들이 수염이 닿지 않는 먼 적까지 끌어오고, 내려찍은 자리에 어둠의 점이 생겨 빨아들였다 터진다",
    L(A, t, C, K) { once(C, "h") && !(t._wzSh > U.now()) && ((t._wzSh = U.now() + 1000), M.shadowHand(A, t, { m: N.tick, hold: 0.3, pullTo: K.p.cx + fd(K) * 24 })); },
    sp: {
      ph(A, K, c, ph) {
        if (hook(ph)) A.K.trect(Math.min(K.p.cx, K.p.cx + fd(K) * 180), Math.max(K.p.cx, K.p.cx + fd(K) * 180), K.p.body.y - 60, K.p.body.y + 4).slice(0, 4).forEach((t) => M.shadowHand(A, t, { m: N.tick, hold: 0.25, pullTo: chopX(K) + fd(K) * 14 }));
        if (chop(ph)) A.vortex(chopX(K) + fd(K) * 10, K.p.body.y - 20, { r: 110, dur: 1, m: N.tick, every: 0.35, force: 1000, boom: 46, bm: N.sp });
      },
    },
  },
};
// 불똥 그림 (속성 도트 발사체)
function PFX_FIRE(A) { return ART.orb(A.sc, "fire", 0); }
// 빙벽 패기: 얼음덩이 셋으로 쪼개져 앞으로 굴러 떨어짐
function chopWall(A, P, dir) {
  const x = P.x, y = P.y;
  P.kill("chop");
  A.slash(x, y - 24, 18, -1.5, 1.5, "ice", 4, 200), A.snd("ice", 1), A.shake(3);
  for (let i = 0; i < 3; i++) {
    const s = U.spr(A.sc, "fz_icewall", x, y - 8 - i * 15, { depth: 24 }); s.setCrop(0, ((2 - i) * s.height) / 3, s.width, s.height / 3);
    U.fly(A, { s, x, y: y - 8 - i * 15, vx: dir * (120 + i * 70), vy: -60 - i * 60, grav: 900, life: 0.8, r: 10, m: N.md, el: "ice", pierce: 9, cd: 0.5, kb: 200, spinV: dir * (3 + i * 2), trail: 0, end: (px, py) => (A.puff("shard", px, py, 8, "ice"), U.burst(A.sc, "ice", 0, px, py)) });
  }
}
