// 무기+마법 조합책: 채찍(W09) 줄 — 3연 휘두르기 · 특수 「갈고리 채찍」(겨눈 쪽으로 채찍을 던져 적 · 벽 · 허공에 건다)
//   채찍 = 끝에 마법을 묶어 휘두르다 '딱' 하고 날려 보내고, 던진 채찍 줄을 타고 마법이 달려가 끝에서 터지며, 걸린 것을 감아 끌어온다
//   특수: start 에서 c.kind(foe · wall · air) · c.ex · c.ey(채찍 끝) · c.tgt(걸린 적) · c.ang(겨눈 각) — ph 1 = 채찍 끝이 닿은 순간
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const fwd = (K, a = 0) => (fd(K) > 0 ? a : PI - a);
const hand = (K) => ({ x: K.p.cx + fd(K) * 8, y: K.p.body.y - 26 });
const tipW = (K, k = 1) => U.tip(K, k * 1.1, -20); // 좌클릭 채찍 끝
const hitP = (ph) => ph === 1; // 채찍 끝이 닿음
const ground = (A, x, y) => A.gy(x, y - 10);
// 채찍 줄 위 점들 (손 → 끝)
const along = (K, c, n, fn) => { const h = hand(K); for (let i = 1; i <= n; i++) { const u = i / n; fn(h.x + (c.ex - h.x) * u, h.y + (c.ey - h.y) * u, u, i); } };
// 채찍 줄을 타고 달림 (손 → 끝, 거꾸로면 끝 → 손)
function run(A, K, c, ms, fn, then, rev) {
  const h = hand(K), a = rev ? { x: c.ex, y: c.ey } : h, b = rev ? h : { x: c.ex, y: c.ey };
  let u = 0, done = !1;
  A.K.ent({ dur: ms / 1000 + 0.2, upd: (e, dt) => {
    if (done) return;
    u = Math.min(1, u + (dt * 1000) / ms);
    fn(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, u);
    u >= 1 && ((done = !0), (e.t = 0), then?.(b.x, b.y));
  } });
}
// 채찍 끝 '딱' (작은 터짐 선)
const crack = (A, x, y, el, r = 8) => { A.slash(x, y, r, rnd(0, PI), rnd(PI, PI * 2), el, 2, 120); A.puff("spark", x, y, 3, el); };
// 채찍 끝에 묶인 그림 (좌클릭 동안 끝을 따라다님 → 3타에 떼어 날림)
function tied(A, K, name, key, el) {
  const H = U.held(A, K, name, { el, at: (K) => tipW(K, K.ws.cur ? 1 : 0.3), key: () => key, life: 2.5, bob: 0 });
  return H;
}
// 감아 휘두르기: 그림 s를 손 둘레 반원으로 돌려 앞으로 내던짐
function whirl(A, K, s, r, ms, then) {
  const d = fd(K), cx = K.p.cx, cy = K.p.body.y - 26;
  let u = 0, done = !1;
  A.K.ent({ dur: ms / 1000 + 0.2, upd: (e, dt) => {
    if (done || !s.active) return;
    u = Math.min(1, u + (dt * 1000) / ms);
    const a = PI + u * PI * 1.25; // 뒤 → 위 → 앞
    s.setPosition(cx + d * Math.cos(a) * -r, cy + Math.sin(a) * r * 0.8);
    u >= 1 && ((done = !0), (e.t = 0), then?.(s.x, s.y));
  } });
}

export const W09 = {
  "W09+M01": {
    n: "불채찍",
    d: "채찍 끝에 화염구가 묶여 휘둘릴 때마다 끝에서 불꽃이 터지고, 세 번째 휘두르기에 '딱' 하고 떨어져 나가 앞으로 날아가 터진다. 특수: 던진 채찍 줄을 타고 불길이 손에서 끝까지 달려가, 걸린 자리에서 크게 터진다",
    swing(A, K) { tied(A, K, "wf", U.orbKey(A.sc, "fire", 1), "fire"); },
    strike(A, K, C) {
      const H = K.st.wf, q = tipW(K);
      crack(A, q.x, q.y, "fire"), A.area(q.x, q.y, 14, N.tick, { el: "fire", st: { burn: 1 } });
      U.lastHit(C, K) && H && !H.gone && H.launch({ ang: fwd(K, -0.15), speed: 380, grav: 300, life: 0.9, r: 8, m: N.tick, trail: "fire", end: (px, py) => M.pop(A, "fire", px, py, 1, N.md) });
    },
    sp: { ph(A, K, c, ph) { if (hitP(ph)) run(A, K, c, 120, (x, y) => A.puff("flame", x, y, 2, "fire"), (x, y) => (M.pop(A, "fire", x, y, 2, N.big), A.shake(3))); } },
  },
  "W09+M02": {
    n: "불올가미 채찍",
    d: "채찍 끝에 불꽃 고리가 걸려 돌다가, 세 번째 휘두르기에 올가미처럼 앞의 적에게 던져 씌워져 몸 둘레를 돌며 태운다. 특수: 채찍이 걸린 적을 불꽃 고리가 칭칭 감아 조이고, 벽 · 허공에 걸면 끝자리에서 불꽃 고리가 굴러 나간다",
    strike(A, K, C) {
      const q = tipW(K);
      if (!U.lastHit(C, K)) return void M.flameRing(A, () => tipW(K), { n: 5, R: 10, dur: 0.3, m: N.tick, spd: 14 });
      const t = A.K.near(q.x, q.y, 70, 1)[0];
      if (t) M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 7, R: 16, dur: 1.6, m: N.tick, spd: 10 });
      else M.rollRing(A, q.x, ground(A, q.x, K.p.body.y), fd(K), { n: 6, R: 14, dur: 1.2, m: N.tick });
    },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const t = c.tgt;
        if (c.kind === "foe" && t) { M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 10, R: 22, dur: 0.4, m: N.lt, spd: 16 }); A.later(380, () => !t.dead && M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 8, R: 12, dur: 1.6, m: N.lt, spd: 12 })); }
        else M.rollRing(A, c.ex, ground(A, c.ex, c.ey + 20), Math.cos(c.ang) >= 0 ? 1 : -1, { n: 8, R: 18, dur: 1.6, m: N.lt });
      },
    },
  },
  "W09+M03": {
    n: "불줄기 채찍",
    d: "채찍이 휘두른 곡선을 따라 불길이 남아 잠깐 타오르고, 세 번째 휘두르기 끝에서 불길이 앞으로 뿜어진다. 특수: 던진 채찍이 통째로 불 채찍이 되어 줄 전체에서 불길이 일고, 끝에서 겨눈 쪽으로 불길이 더 길게 뻗는다",
    strike(A, K, C) {
      U.arc(A, K, C, "fire", { w: 5, dur: 420, r: U.reach(K) * 1.05 });
      U.lastHit(C, K) && M.flame(A, () => tipW(K), fwd(K, 0.1), { n: 6, dur: 0.25, len: 70, m: N.tick });
    },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        along(K, c, 8, (x, y, u, i) => A.later(i * 14, () => (A.puff("flame", x, y, 3, "fire"), A.K.tin(x, y, 12).forEach((t) => A.hit(t, N.lt, { el: "fire", st: { burn: 1 }, kb: 0 })))));
        M.flame(A, () => ({ x: c.ex, y: c.ey }), c.ang, { n: 8, dur: 0.35, len: 90, m: N.tick });
      },
    },
  },
  "W09+M04": {
    n: "별 끌어내리는 채찍",
    d: "세 번째 휘두르기가 하늘을 후려치면 작은 운석이 끌려 내려와 채찍 끝자리에 떨어진다. 특수: 채찍을 하늘로 던져 걸면 커다란 운석이 걸려 끌려 내려와, 겨눈 자리에 비스듬히 내리꽂힌다",
    strike(A, K, C) { const q = tipW(K); crack(A, q.x, q.y, "fire"); U.lastHit(C, K) && M.meteor(A, q.x + fd(K) * 16, { s: 0, m: N.lt, delay: 60, h: 180, dx: fd(K) * 60, speed: 700, poolT: 1 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const x = c.ex, g = ground(A, x, Math.max(c.ey, K.p.body.y));
        const sx = x + Math.cos(c.ang) * 90, sy = Math.min(c.ey, K.p.body.y - 60) - 120;
        const s = U.spr(A.sc, ART.meteor(A.sc, 2), sx, sy, { depth: 27 });
        A.bolt(hand(K).x, hand(K).y, sx, sy, "fire", 1, 260);
        A.sc.tweens.add({ targets: s, x: x, y: g - 10, rotation: Math.atan2(g - sy, x - sx), duration: 260, ease: "Quad.easeIn", onUpdate: () => A.puff("smoke", s.x, s.y, 1, "fire"), onComplete: () => { s.destroy(); A.boom(x, g - 8, 48, N.big, { el: "fire", st: { burn: 2 }, cam: 1 }); A.crack(x, g, 60); A.pool(x, 26, 2.5, { m: N.dot, st: { burn: 1 }, y: g - 4 }); } });
      },
    },
  },
  "W09+B05": {
    n: "심장 매단 채찍",
    d: "채찍 끝에 불꽃 심장이 매달려 휘두를 때마다 고동치며 끝에서 불 파동을 낸다. 특수: 채찍으로 심장을 휘감아 겨눈 자리로 던져 박으면, 거기서 세 번 고동치다 터진다 — 적에게 걸면 적 몸에 붙어 고동친다",
    swing(A, K) { tied(A, K, "wh", ART.heart(A.sc, 0), "fire"); },
    strike(A, K, C) { const q = tipW(K); A.nova(q.x, q.y, U.lastHit(C, K) ? 30 : 20, U.lastHit(C, K) ? N.lt : N.tick, { el: "fire", st: { burn: 1 }, snd: "thud" }); K.st.wh && A.sc.tweens.add({ targets: K.st.wh.s, scale: 1.4, duration: 70, yoyo: !0 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        K.st.wh?.drop();
        const t = c.kind === "foe" ? c.tgt : null;
        M.heart(A, K, c.ex, c.ey, { s: 2, n: 3, every: 0.35, m: N.md, R: 44, follow: t ? () => ({ x: tx(t), y: ty(t) }) : null });
      },
    },
  },
  "W09+M05": {
    n: "얼음 창 던지는 채찍",
    d: "채찍 끝이 터질 때마다 얼음 조각이 튀고, 세 번째 휘두르기에 채찍이 땅에서 얼음 창을 감아 앞으로 휙 던진다. 특수: 던진 채찍 줄을 따라 얼음 창 세 자루가 날아가 걸린 자리에 꽂힌다 — 적에게 걸면 그 적을 꿰어 붙잡는다",
    strike(A, K, C) {
      const q = tipW(K);
      A.puff("shard", q.x, q.y, 4, "ice");
      if (U.lastHit(C, K)) { const s = U.spr(A.sc, ART.iceLance(A.sc), K.p.cx - fd(K) * 10, K.p.body.y - 6, { depth: 28 }); whirl(A, K, s, 22, 140, (x, y) => (s.destroy(), M.iceLance(A, x, y, fwd(K, 0.05), { m: N.md, speed: 520, life: 0.5 }))); }
    },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const h = hand(K);
        for (let i = 0; i < 3; i++) A.later(i * 50, () => M.iceLance(A, h.x, h.y - 4 + i * 4, Math.atan2(c.ey - h.y, c.ex - h.x), { m: N.md, speed: 700, life: 0.4, pierce: 2 }));
        c.kind === "foe" && c.tgt && A.later(160, () => !c.tgt.dead && (c.tgt.statuses.apply({ type: "freeze", chance: 1, dur: 1.2 }, 0), A.puff("shard", tx(c.tgt), ty(c.tgt), 10, "ice")));
      },
    },
  },
  "W09+M06": {
    n: "서리 채찍",
    d: "채찍 끝이 땅을 때린 자리부터 서리 가시가 앞으로 번져 나간다(세 번째는 길게). 특수: 던진 채찍 줄이 통째로 얼어붙었다가 산산이 깨지며, 줄 아래 땅에서 얼음 가시가 줄지어 솟는다",
    strike(A, K, C) { const q = tipW(K); M.frostWave(A, q.x, K.p.body.y, fd(K), { n: U.lastHit(C, K) ? 5 : 2, m: N.tick, gap: 14 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        along(K, c, 8, (x, y) => A.puff("shard", x, y, 2, "ice"));
        A.later(120, () => { along(K, c, 8, (x, y, u, i) => { A.puff("shard", x, y, 4, "ice"); const g = ground(A, x, Math.max(y, K.p.body.y)); A.later(i * 20, () => A.spikeAt(x, g, 10 + (i % 2) * 5, !0)); A.K.trect(x - 10, x + 10, g - 34, g + 4).forEach((t) => (A.hit(t, N.lt, { el: "ice", up: 160 }), U.chill(t, 0.5, 2))); }); A.snd("ice", 1); });
      },
    },
  },
  "W09+M07": {
    n: "빙벽 휘두르는 채찍",
    d: "세 번째 휘두르기 끝자리에 빙벽이 솟는다. 특수: 채찍으로 빙벽을 감아 끌어당겨 머리 위로 크게 휘둘러 적에게 내던진다 — 벽이 부딪힌 자리에서 산산이 부서진다(앞에 빙벽이 없으면 채찍 끝자리에서 솟은 빙벽을 감는다)",
    strike(A, K, C) { U.lastHit(C, K) && M.iceWall(A, K, tipW(K).x + fd(K) * 14, K.p.body.y, { life: 4, rise: N.lt }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const W = (K.st.props ?? []).filter((P) => !P.dead && P.s?.texture?.key === "fz_icewall").sort((a, b) => Math.hypot(a.x - c.ex, a.y - c.ey) - Math.hypot(b.x - c.ex, b.y - c.ey))[0];
        const x0 = W ? W.x : c.ex, y0 = W ? W.y - 23 : ground(A, c.ex, c.ey + 20) - 23;
        W ? W.kill("grab") : A.puff("shard", x0, y0 + 20, 8, "ice");
        U.icewall(A.sc); const s = U.spr(A.sc, "fz_icewall", x0, y0, { depth: 28 });
        A.bolt(hand(K).x, hand(K).y, x0, y0, "ice", 1, 200);
        whirl(A, K, s, 46, 300, (x, y) => {
          const d = fd(K);
          U.fly(A, { s, x, y, vx: d * 380, vy: 60, grav: 500, life: 0.9, r: 16, m: N.sp, el: "ice", pierce: 9, cd: 0.5, kb: 300, spinV: d * 10, trail: "ice",
            end: (px, py) => { M.shatter(A, { x: px, y: py + 20, kill: () => {} }, d, { shard: N.md, shards: 7 }); } });
        });
      },
    },
  },
  "W09+M08": {
    n: "서리구 휘두르는 채찍",
    d: "채찍 끝에 서리 구슬이 묶여 휘둘리며 지나는 자리를 얼리고, 세 번째 휘두르기에 떨어져 나가 앞으로 천천히 날아가며 둘레를 얼린다. 특수: 던진 채찍 줄을 타고 서리 구슬이 굴러가 끝자리에서 커다란 서리 폭발이 된다",
    swing(A, K) { tied(A, K, "wo", U.orbKey(A.sc, "ice", 1), "ice"); },
    strike(A, K, C) {
      const H = K.st.wo, q = tipW(K);
      A.K.tin(q.x, q.y, 16).forEach((t) => U.chill(t, 0.4, 1.6));
      if (U.lastHit(C, K) && H && !H.gone) { const x = H.x, y = H.y; H.drop(); M.frostOrb(A, x, y, fwd(K, 0), { s: 1, speed: 140, life: 1.4, m: N.md, R: 30, dm: N.tick }); }
    },
    sp: { ph(A, K, c, ph) { if (hitP(ph)) { K.st.wo?.drop(); const s = U.spr(A.sc, U.orbKey(A.sc, "ice", 2), hand(K).x, hand(K).y, { depth: 28 }); run(A, K, c, 140, (x, y) => (s.setPosition(x, y), A.puff("shard", x, y, 1, "ice")), (x, y) => { s.destroy(); M.pop(A, "ice", x, y, 3, N.big); A.nova(x, y, 60, N.tick, { el: "ice", snd: 0 }).forEach?.((t) => U.chill(t, 0.6, 2.4)); }); } } },
  },
  "W09+M09": {
    n: "번개 채찍",
    d: "채찍 끝이 '딱' 터질 때마다 번개가 앞으로 짧게 튀어나가고(세 번째는 길게). 특수: 던진 채찍 줄이 통째로 번개가 되어 번쩍이고, 끝에서 겨눈 쪽으로 번개가 한참 더 뻗어 나간다",
    strike(A, K, C) { const q = tipW(K); M.zapLine(A, q.x, q.y, fwd(K, rnd(-0.15, 0.15)), { len: U.lastHit(C, K) ? 140 : 60, m: N.tick * 1.5, w: U.lastHit(C, K) ? 3 : 1 }); },
    sp: { ph(A, K, c, ph) { if (!hitP(ph)) return; const h = hand(K); A.bolt(h.x, h.y, c.ex, c.ey, "lightning", 3, 260), A.bolt(h.x, h.y, c.ex, c.ey, "lightning", 1, 200); M.zapLine(A, c.ex, c.ey, c.ang, { len: 220, m: N.sp, w: 4, st: { stun: 0.5 } }); } },
  },
  "W09+M10": {
    n: "벼락 받는 채찍",
    d: "세 번째 휘두르기에 채찍 끝자리로 벼락이 내리꽂힌다. 특수: 채찍을 던진 순간 하늘에서 벼락이 내 손에 떨어져 채찍 줄을 타고 달려가, 끝자리에서 다시 큰 벼락이 되어 내리친다",
    strike(A, K, C) { const q = tipW(K); crack(A, q.x, q.y, "lightning"); U.lastHit(C, K) && M.thunder(A, q.x + fd(K) * 10, { m: N.lt, delay: 80, y: K.p.body.y, cloud: 0 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const h = hand(K);
        A.bolt(h.x + rnd(-6, 6), h.y - 180, h.x, h.y, "lightning", 4, 200), A.flash(h.x, h.y, 14, "lightning", 120);
        run(A, K, c, 110, (x, y) => A.puff("spark", x, y, 2, "lightning"), (x, y) => M.thunder(A, x, { m: N.big, delay: 0, y: Math.max(y, K.p.body.y - 20), cloud: 0, st: { stun: 0.6 } }));
      },
    },
  },
  "W09+M11": {
    n: "번개 튕기는 채찍",
    d: "채찍 끝에 맞은 적에서 번개가 '딱 딱' 채찍질하듯 꺾이며 곁의 적들에게 튄다(세 번째는 셋까지). 특수: 걸린 적에서 번개가 둘레 적들을 모두 거쳐 튀고, 마지막에 채찍 줄을 타고 되돌아와 손에서 터진다",
    L(A, t, C, K) { if (!once(C, "c")) return; crack(A, tx(t), ty(t), "lightning", 10); A.chain(tx(t), ty(t), U.lastHit(C, K) ? 3 : 1, { el: "lightning", m: N.lt, r: 100 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        let px = c.ex, py = c.ey;
        const ts = A.K.near(c.ex, c.ey, 150, 5, c.tgt ? new Set([c.tgt]) : void 0);
        ts.forEach((t, i) => A.later(i * 70, () => { A.bolt(px, py, tx(t), ty(t), "lightning", 2, 200); crack(A, tx(t), ty(t), "lightning", 10); A.hit(t, N.md, { el: "lightning", st: { stun: 0.4 } }); (px = tx(t)), (py = ty(t)); }));
        A.later(ts.length * 70 + 40, () => { const h = hand(K); A.bolt(px, py, c.ex, c.ey, "lightning", 2, 160); A.bolt(c.ex, c.ey, h.x, h.y, "lightning", 2, 200); A.nova(K.p.cx, K.p.body.y - 20, 40, N.md, { el: "lightning", st: { stun: 0.3 } }); });
      },
    },
  },
  "W09+M12": {
    n: "뇌구 매단 채찍",
    d: "채찍 끝에 번개 구슬이 매달려 휘둘릴 때마다 가까운 적에게 번개를 튀기고, 세 번째 휘두르기에 놓아 보내면 그 자리에 떠서 둘레를 지진다. 특수: 던진 채찍 끝에 큰 번개 구슬이 실려 날아가 걸린 자리에 박혀 오래 지지직거린다",
    swing(A, K) { tied(A, K, "wl", U.orbKey(A.sc, "lightning", 0), "lightning"); },
    strike(A, K, C) {
      const H = K.st.wl, q = tipW(K), t = A.K.near(q.x, q.y, 60, 1)[0];
      t && (A.bolt(q.x, q.y, tx(t), ty(t), "lightning", 1, 120), A.hit(t, N.tick, { el: "lightning", kb: 0 }));
      if (U.lastHit(C, K) && H && !H.gone) { const x = H.x, y = H.y; H.drop(); M.sparkOrb(A, x + fd(K) * 10, y, { s: 1, dur: 1.8, every: 0.3, m: N.tick * 1.5, r: 80 }); }
    },
    sp: { ph(A, K, c, ph) { if (!hitP(ph)) return; K.st.wl?.drop(); M.pop(A, "lightning", c.ex, c.ey, 1, N.md); M.sparkOrb(A, c.ex, c.ey, { s: 3, dur: 2.8, every: 0.22, m: N.lt, r: 100, n: 3, follow: c.kind === "foe" && c.tgt ? () => ({ x: tx(c.tgt), y: ty(c.tgt) - 16 }) : null }); } },
  },
  "W09+M13": {
    n: "음속 채찍",
    d: "채찍 끝이 '딱' 터질 때마다 그 소리가 작은 바람 칼날이 되어 앞으로 날아간다(세 번째는 크게). 특수: 채찍 끝이 공기를 찢는 순간 커다란 바람 칼날이 겨눈 쪽으로 계속 날아가고, 지나간 채찍 줄 자리에 바람 줄기가 남는다",
    strike(A, K, C) { const q = tipW(K), big = U.lastHit(C, K), P = M.windBlade(A, q.x, q.y, fwd(K, 0), { m: big ? N.lt : N.tick * 1.5, speed: 420, life: big ? 0.45 : 0.25, scale: big ? 1.4 : 0.8 }); P.r = big ? 12 : 7; A.spiral(q.x, q.y, 8, "wind"); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        along(K, c, 6, (x, y) => { const s = A.img("vx_px", x, y, { el: "wind", shade: 0, life: 1 }).setScale(10, 0.8).setRotation(c.ang); A.sc.tweens.add({ targets: s, alpha: 0, scaleX: 16, duration: 300, onComplete: () => s.destroy() }); });
        A.spiral(c.ex, c.ey, 22, "wind");
        const P = M.windBlade(A, c.ex, c.ey, c.ang, { m: N.sp, speed: 460, life: 0.6, scale: 2.2 }); P.r = 20;
      },
    },
  },
  "W09+M14": {
    n: "회오리 채찍",
    d: "채찍을 빙빙 돌리면 끝에 작은 소용돌이가 일고, 세 번째 휘두르기에 떨어져 나가 회오리가 되어 앞으로 나아간다. 특수: 채찍 끝이 닿은 자리에 회오리가 일어 둘레 적들을 휘말아 띄우고, 채찍 줄을 따라 내 쪽으로 끌려온다",
    strike(A, K, C) { const q = tipW(K); A.spiral(q.x, q.y, 12, "wind"); U.lastHit(C, K) && A.tornado(q.x, { dir: fd(K), vx: 120, dur: 1, scale: 0.6, m: N.tick, force: 800, lift: -90 }); },
    sp: { ph(A, K, c, ph) { if (hitP(ph)) A.tornado(c.ex, { dir: c.ex < K.p.cx ? 1 : -1, vx: 130, dur: Math.min(1.4, Math.abs(c.ex - K.p.cx) / 130 + 0.3), scale: 0.95, m: N.dot * 2, force: 1200, lift: -200 }); } },
  },
  "W09+M15": {
    n: "공기 터뜨리는 채찍",
    d: "채찍 끝이 터지는 소리가 돌풍이 되어 앞의 적을 밀쳐 낸다(세 번째는 멀리). 특수: 채찍 끝이 걸린 자리에서 공기가 '펑' 터져 둘레 모든 적과 투사체를 사방으로 날린다",
    strike(A, K, C) { const q = tipW(K), big = U.lastHit(C, K); A.spiral(q.x, q.y, big ? 16 : 9, "wind"); A.gust({ x: q.x - fd(K) * 10, y: K.p.body.y - 14, dir: fd(K), w: big ? 120 : 50, m: N.tick, kb: big ? 480 : 220, up: 60 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        U.burst(A.sc, "wind", 2, c.ex, c.ey), A.spiral(c.ex, c.ey, 34, "wind"), A.snd("dash", 1);
        for (const d of [-1, 1]) A.gust({ x: c.ex, y: c.ey + 10, dir: d, w: 90, m: N.md, kb: 620, up: 220 });
        for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.hypot(pr.x - c.ex, pr.y - c.ey) < 90 && A.sc.projectiles.kill(pr);
      },
    },
  },
  "W09+M16": {
    n: "솟바람 채찍",
    d: "세 번째 휘두르기에 채찍 끝자리에서 바람 기둥이 솟아 그 위 적을 띄운다. 특수: 걸린 자리에서 바람 기둥이 솟는다 — 적에게 걸면 채찍으로 끌어 올려 높이 띄우고, 벽 · 허공에 걸면 내가 바람을 타고 더 높이 솟는다",
    strike(A, K, C) { U.lastHit(C, K) && A.updraft({ x: tipW(K).x, gy: K.p.body.y, self: 0, m: N.lt, up: 440, r: 24 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const g = ground(A, c.ex, Math.max(c.ey + 20, K.p.body.y));
        if (c.kind === "foe") A.updraft({ x: c.ex, gy: g, self: 0, m: N.sp, up: 620, r: 34 });
        else (A.updraft({ x: c.ex, gy: g, self: 0, m: N.md, up: 500, r: 30 }), A.later(200, () => { K.p.body.vy = Math.min(K.p.body.vy, -620); A.spiral(K.p.cx, K.p.body.y, 20, "wind"); }));
      },
    },
  },
  "W09+M17": {
    n: "돌 감아 던지는 채찍",
    d: "채찍 끝이 땅을 때리면 돌 부스러기가 튀고, 세 번째 휘두르기에 채찍이 땅의 돌덩이를 감아 머리 위로 돌려 앞으로 내던진다. 특수: 채찍 끝자리에서 바위가 솟고 채찍이 그것을 감아 크게 휘둘러 내리친다",
    strike(A, K, C) {
      const q = tipW(K), g = ground(A, q.x, K.p.body.y);
      A.puff("rock", q.x, g, 4, "earth");
      if (U.lastHit(C, K)) { const s = U.spr(A.sc, ART.boulder(A.sc), q.x, g - 8, { depth: 28, scale: 0.6 }); whirl(A, K, s, 30, 200, (x, y) => (s.destroy(), M.rockFly(A, x, y, fwd(K, -0.2), { speed: 380, m: N.md, scale: 0.6 }))); }
    },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const g = ground(A, c.ex, Math.max(c.ey + 20, K.p.body.y)), s = U.spr(A.sc, ART.boulder(A.sc), c.ex, g - 10, { depth: 28 });
        A.puff("rock", c.ex, g, 10, "earth"), A.shake(3);
        whirl(A, K, s, 50, 320, (x, y) => { s.destroy(); const P = M.rockFly(A, x, y, fwd(K, 0.5), { speed: 460, m: N.sp, mEnd: N.md, r: 36, grav: 900 }); P.s.setScale(1.3); });
      },
    },
  },
  "W09+M18": {
    n: "가시 채찍",
    d: "채찍 끝이 땅을 때린 자리에서 돌가시가 솟고(세 번째는 앞으로 줄지어). 특수: 던진 채찍 줄 아래 땅을 따라 손에서 끝까지 돌가시가 차례로 솟아오른다",
    strike(A, K, C) { const q = tipW(K); U.lastHit(C, K) ? A.spikes(q.x, fd(K), 3, { m: N.lt, gap: 18, step: 50, s: 1 }) : A.spikeAt(q.x, ground(A, q.x, K.p.body.y), 10); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        along(K, c, 7, (x, y, u, i) => A.later(i * 35, () => { const g = ground(A, x, Math.max(y + 20, K.p.body.y)); A.spikeAt(x, g, 16 + (i % 2) * 6); A.puff("rock", x, g, 3, "earth"); A.K.trect(x - 10, x + 10, g - 36, g + 4).forEach((t) => A.hit(t, N.md, { el: "earth", up: 340, kb: 20 })); }));
      },
    },
  },
  "W09+M19": {
    n: "땅 걷어 올리는 채찍",
    d: "세 번째 휘두르기가 땅을 후려쳐 금이 가고 그 위 적이 튀어 오른다. 특수: 채찍 끝이 땅에 걸리면 땅을 홱 잡아당겨, 끝자리에서 내 쪽으로 땅이 갈라지며 그 위 적들이 차례로 튀어 오른다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = tipW(K); M.fissure(A, q.x, K.p.body.y, fd(K), { n: 3, m: N.lt, gap: 16, shake: 3 }); } },
    sp: { ph(A, K, c, ph) { if (hitP(ph)) { const g = ground(A, c.ex, Math.max(c.ey + 20, K.p.body.y)); M.fissure(A, c.ex, g, c.ex > K.p.cx ? -1 : 1, { n: Math.max(3, Math.round(Math.abs(c.ex - K.p.cx) / 20)), m: N.md, gap: 20, shake: 6 }); } } },
  },
  "W09+M20": {
    n: "돌손 채찍",
    d: "세 번째 휘두르기 끝자리에서 돌손이 솟아 채찍과 함께 그 자리를 내리친다. 특수: 채찍에 걸린 적을 땅에서 솟은 돌손이 움켜쥐고, 채찍을 당기는 순간 땅에 메다꽂는다",
    strike(A, K, C) { if (U.lastHit(C, K)) A.hand(tipW(K).x + fd(K) * 8, { m: N.lt, grab: 0.4, hold: 250 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const t = c.kind === "foe" ? c.tgt : null;
        if (!t) return void A.hand(c.ex, { m: N.md, grab: 0.8, scale: 1.3, y: c.ey + 20 });
        A.hand(tx(t), { t, m: N.lt, grab: 0.5, scale: 1.3, hold: 300, then: () => A.later(280, () => { if (t.dead) return; t.kind !== "boss" && (t.body.vy = 520); A.later(120, () => (A.hit(t, N.sp, { el: "earth", kb: 40, st: { stun: 0.6 } }), A.shake(5), A.puff("rock", tx(t), gy(t), 10, "earth"), A.crack(tx(t), gy(t), 30, "earth"))); }) });
      },
    },
  },
  "W09+M21": {
    n: "독침 채찍",
    d: "채찍 끝이 터질 때마다 독침 둘이 앞으로 튀고(세 번째는 다섯 부채). 특수: 던진 채찍 줄 전체에서 독침이 양옆으로 일제히 돋아 쏘아진다",
    strike(A, K, C) { const q = tipW(K), n = U.lastHit(C, K) ? 5 : 2; for (let i = 0; i < n; i++) M.thorn(A, q.x, q.y, fwd(K, (i - (n - 1) / 2) * 0.22), { m: N.tick, p: 1, life: 0.35 }); },
    sp: { ph(A, K, c, ph) { if (hitP(ph)) along(K, c, 6, (x, y, u, i) => A.later(i * 15, () => { for (const s of [-1, 1]) M.thorn(A, x, y, c.ang + s * PI / 2 + rnd(-0.2, 0.2), { m: N.lt, p: 2, speed: 380, life: 0.35 }); })); } },
  },
  "W09+M22": {
    n: "독김 채찍",
    d: "채찍 끝이 터질 때마다 작은 독 김이 피어나고, 세 번째 휘두르기에는 끝자리에 독구름이 남는다. 특수: 던진 채찍 줄을 따라 독 김이 길게 피어올라 한 줄의 독구름 벽이 된다",
    strike(A, K, C) { const q = tipW(K); A.puff("smoke", q.x, q.y, 4, "poison"); U.lastHit(C, K) && A.cloud(q.x, q.y, 24, 2, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }); },
    sp: { ph(A, K, c, ph) { if (hitP(ph)) along(K, c, 5, (x, y, u, i) => A.later(i * 30, () => A.cloud(x, y, 20, 3, { m: N.dot, el: "poison", st: { poison: 1 } }))); } },
  },
  "W09+M23": {
    n: "썩은 채찍",
    d: "채찍에 맞은 자리가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 걸린 적에게 채찍을 타고 파리 떼가 몰려가 온몸이 썩어 들고, 둘레 적에게도 번진다",
    L(A, t, C) { once(C, "r") && M.rot(A, t, { p: 0.15 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        run(A, K, c, 220, (x, y) => { const s = A.sc.add.rectangle(x + rnd(-5, 5), y + rnd(-5, 5), 1.5, 1.5, 0x1a1410).setDepth(29); A.sc.tweens.add({ targets: s, x: s.x + rnd(-6, 6), y: s.y + rnd(-6, 6), alpha: 0, duration: 400, onComplete: () => s.destroy() }); }, (x, y) => A.K.tin(x, y, 60).forEach((t) => (M.rot(A, t, { p: 0.4 }), A.hit(t, N.md, { el: "poison" }), A.puff("drop", tx(t), ty(t), 6, "poison"))));
      },
    },
  },
  "W09+M24": {
    n: "독즙 채찍",
    d: "채찍이 땅을 때린 자리에 독즙이 튀어 작은 웅덩이가 고인다. 특수: 던진 채찍 줄에서 독즙이 뚝뚝 떨어져, 줄 아래 땅을 따라 독 늪이 길게 깔린다",
    strike(A, K, C) { const q = tipW(K); A.puff("drop", q.x, q.y, 3, "poison"); U.lastHit(C, K) && A.pool(q.x, 18, 2.5, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: K.p.body.y - 4 }); },
    sp: { ph(A, K, c, ph) { if (hitP(ph)) along(K, c, 5, (x, y, u, i) => { A.puff("drop", x, y, 3, "poison"); A.later(120 + i * 30, () => A.pool(x, 18, 4, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: Math.max(y + 20, K.p.body.y) - 4 })); }); } },
  },
  "W09+B04": {
    n: "주머니 매단 채찍",
    d: "채찍 끝에 역병 주머니가 묶여 휘둘리고, 세 번째 휘두르기에 '딱' 하고 끝에서 터져 독이 앞에 쏟아진다. 특수: 채찍 끝에 실린 큰 주머니가 걸린 자리까지 날아가 거기서 터진다",
    swing(A, K) { tied(A, K, "wb", ART.sack(A.sc), "poison"); },
    strike(A, K, C) { const H = K.st.wb; if (U.lastHit(C, K) && H && !H.gone) { const x = H.x, y = H.y; H.drop(); M.sackBurst(A, x + fd(K) * 8, y, { m: N.md, r: 34, dur: 3 }); } },
    sp: { ph(A, K, c, ph) { if (!hitP(ph)) return; K.st.wb?.drop(); const s = U.spr(A.sc, ART.sack(A.sc), hand(K).x, hand(K).y, { depth: 28 }); run(A, K, c, 120, (x, y) => s.setPosition(x, y), (x, y) => (s.destroy(), M.sackBurst(A, x, y, { m: N.sp, r: 56, dur: 4 }))); } },
  },
  "W09+M25": {
    n: "빛 바늘 채찍",
    d: "채찍 끝이 터질 때마다 빛의 바늘이 앞으로 쏘아지고(세 번째는 빛의 창), 죽지 않는 것에게 두 배로 아프다. 특수: 던진 채찍 줄이 하얗게 빛나고, 줄 위 하늘에서 빛의 창들이 줄을 따라 차례로 내리꽂힌다",
    strike(A, K, C) { const q = tipW(K), P = M.lightLance(A, q.x, q.y, fwd(K, 0), { m: U.lastHit(C, K) ? N.md : N.tick * 1.5, speed: 600, life: U.lastHit(C, K) ? 0.4 : 0.2 }); U.lastHit(C, K) || P.s.setScale(0.5); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const h = hand(K); A.bolt(h.x, h.y, c.ex, c.ey, "light", 2, 400);
        along(K, c, 5, (x, y, u, i) => A.later(i * 50, () => { const g = ground(A, x, Math.max(y + 20, K.p.body.y)); M.lightLance(A, x - 30, g - 140, Math.atan2(140, 30), { m: N.md, speed: 800, life: 0.25 }); }));
      },
    },
  },
  "W09+M26": {
    n: "빛 빨아들이는 채찍",
    d: "채찍에 맞은 적에게서 빛 알갱이가 떨어져 나와 내게 날아와 체력을 채운다. 특수: 걸린 적에게서 빛을 채찍 줄을 타고 쭉 빨아들인다 — 줄을 따라 빛 알갱이가 흘러와 크게 회복된다",
    L(A, t, C) { once(C, "m") && M.motes(A, tx(t), ty(t), 1, N.heal * 0.7); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        c.kind === "foe" && c.tgt && A.hit(c.tgt, N.md, { el: "light", undead: 2 });
        for (let k = 0; k < 6; k++) A.later(k * 50, () => run(A, K, c, 160, (x, y) => Math.random() < 0.6 && A.puff("star", x, y, 1, "light"), k === 5 ? () => A.healAmt(K.p.maxHp * N.heal * 4) : null, !0));
      },
    },
  },
  "W09+M27": {
    n: "섬광 채찍",
    d: "채찍 끝이 터질 때마다 하얗게 번쩍이고, 세 번째 휘두르기의 섬광에 앞의 적이 멈칫한다. 특수: 채찍 끝이 걸린 자리에서 섬광이 크게 터져 둘레 적들이 눈이 먼다",
    strike(A, K, C) { const q = tipW(K); A.flash(q.x, q.y, U.lastHit(C, K) ? 22 : 10, "light", 140); U.lastHit(C, K) && (A.rays(q.x, q.y, 22, "light", 8), A.K.tin(q.x, q.y, 36).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0))); },
    sp: { ph(A, K, c, ph) { hitP(ph) && A.flashAll({ x: c.ex, y: c.ey, r: 110, stun: 1.4, m: N.md }); } },
  },
  "W09+M28": {
    n: "심판 채찍",
    d: "세 번째 휘두르기 끝자리에 빛기둥이 내리꽂힌다. 특수: 던진 채찍 줄을 따라 손에서 끝까지 빛기둥들이 차례로 내리꽂히고, 끝자리에는 굵은 기둥이 떨어진다",
    strike(A, K, C) { U.lastHit(C, K) && A.pillar(tipW(K).x, { m: N.lt, delay: 80, w: 9, y: K.p.body.y, warn: 0 }); },
    sp: { ph(A, K, c, ph) { if (hitP(ph)) { along(K, c, 4, (x, y, u, i) => i < 4 && A.pillar(x, { m: N.lt, delay: i * 70, w: 8, y: Math.max(y + 20, K.p.body.y), warn: 0 })); A.pillar(c.ex, { m: N.sp, delay: 300, w: 16, y: Math.max(c.ey + 20, K.p.body.y), warn: 0 }); } } },
  },
  "W09+M29": {
    n: "그림자 구 채찍",
    d: "세 번째 휘두르기에 채찍 끝에서 그림자 구가 떨어져 나와 가까운 적을 쫓는다. 특수: 걸린 적의 그림자를 채찍으로 땅에서 뜯어내 커다란 그림자 구로 뭉쳐 둘레 적에게 보낸다",
    strike(A, K, C) { const q = tipW(K); A.puff("wisp", q.x, q.y, 3, "dark"); U.lastHit(C, K) && M.shadowBall(A, q.x, q.y, fwd(K, -0.3), { s: 1, speed: 200, m: N.md, home: 4 }); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const t = c.kind === "foe" ? c.tgt : null, x = t ? tx(t) : c.ex, g = t ? gy(t) : ground(A, c.ex, c.ey + 20);
        const s = A.img("vx_px", x, g - 1, { tint: 0x140a20, life: 1 }).setScale(t ? t.body.w : 20, 2);
        A.sc.tweens.add({ targets: s, y: g - 30, scaleX: 8, scaleY: 8, alpha: 0.3, duration: 200, onComplete: () => { s.destroy(); M.shadowBall(A, x, g - 30, -PI / 2, { s: 3, speed: 150, life: 2.4, m: N.sp, home: 3 }); } });
        t && A.hit(t, N.md, { el: "dark", st: { curse: 1 } });
      },
    },
  },
  "W09+M30": {
    n: "넋 낚는 채찍",
    d: "채찍에 맞은 적의 넋이 빠져나와 내게 날아와 체력을 채운다. 특수: 걸린 적의 넋을 채찍으로 낚아채 몸 밖으로 끌어내고 — 넋이 채찍 줄을 타고 손으로 끌려와 크게 회복되며, 넋을 잃은 적은 휘청인다",
    L(A, t, C) { once(C, "s") && M.souls(A, t, 1, N.heal * 0.7); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        const t = c.kind === "foe" ? c.tgt : null;
        if (!t) return void A.puff("wisp", c.ex, c.ey, 6, "dark");
        A.hit(t, N.md, { el: "dark", stag: 1 }), t.statuses.apply({ type: "stun", chance: 1, dur: 0.8 }, 0);
        const s = U.spr(A.sc, ART.soul(A.sc), tx(t), ty(t), { depth: 29 }).setScale(1.6);
        run(A, K, c, 260, (x, y) => (s.setPosition(x, y), A.puff("wisp", x, y, 1, "dark")), () => (s.destroy(), A.healAmt(K.p.maxHp * N.heal * 4), A.puff("wisp", K.p.cx, K.p.cy, 8, "dark")), !0);
      },
    },
  },
  "W09+M31": {
    n: "낙인 채찍",
    d: "채찍이 스친 적의 머리 위에 저주 낙인이 하나씩 새겨진다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 걸린 적에게 채찍 줄을 타고 저주가 달려가 낙인이 한꺼번에 새겨졌다가 터지고, 둘레 적들에게도 낙인이 옮는다",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        run(A, K, c, 140, (x, y) => A.puff("wisp", x, y, 2, "dark"), (x, y) => {
          const t = c.kind === "foe" ? c.tgt : A.K.near(x, y, 50, 1)[0];
          if (t) { M.brand(A, t, 3); A.later(300, () => M.brandPop(A, t, N.md)); }
          A.K.near(x, y, 100, 3, t ? new Set([t]) : void 0).forEach((u) => (A.bolt(x, y, tx(u), ty(u), "dark", 1, 200), M.brand(A, u, 1)));
        });
      },
    },
  },
  "W09+M32": {
    n: "어둠손 채찍",
    d: "세 번째 휘두르기 끝자리에서 그림자 손이 솟아 그 자리 적을 붙잡는다. 특수: 던진 채찍 줄 아래 땅에서 그림자 손들이 줄지어 솟아 위의 적들을 붙잡고, 걸린 적은 내 쪽으로 끌어온다",
    strike(A, K, C) { if (!U.lastHit(C, K)) return; const q = tipW(K), t = A.K.near(q.x, q.y, 30, 1)[0]; t && !(t._wzSh > U.now()) && ((t._wzSh = U.now() + 1200), M.shadowHand(A, t, { m: N.tick, hold: 0.5 })); },
    sp: {
      ph(A, K, c, ph) {
        if (!hitP(ph)) return;
        along(K, c, 4, (x, y, u, i) => A.later(i * 50, () => { const g = ground(A, x, Math.max(y + 20, K.p.body.y)), s = U.spr(A.sc, ART.shadowHand(A.sc), x, g + 22, { depth: 24, origin: [0.5, 1] }); A.sc.tweens.add({ targets: s, y: g + 4, duration: 130, yoyo: !0, hold: 400, onComplete: () => s.destroy() }); A.K.trect(x - 12, x + 12, g - 40, g + 4).forEach((t) => M.shadowHand(A, t, { m: N.lt, hold: 0.6 })); }));
        c.kind === "foe" && c.tgt && M.shadowHand(A, c.tgt, { m: N.md, hold: 0.4, pullTo: K.p.cx + fd(K) * 20 });
      },
    },
  },
};
