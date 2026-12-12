// 무기+마법 조합책: 대낫(W08) 줄 — 2연 넓게 휘두르기 · 특수 「수확」(낫을 뒤로 걸어 → 머리 위로 크게 걸어 당겨 모으고 → 내려 벰)
//   대낫 = 날 끝이 그리는 큰 호 위에서 마법을 걸고 · 끌고 · 휘둘러 던진다 (설계표 docs/plan/wm-design.md)
//   특수 단계: ph 0 뒤로 걸기(0.22초) → 1 걸어 당김(0.24초, 머리 위 큰 호 · 둘레 적이 앞으로) → 2 내려 벰(0.28초)
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const fwd = (K, a = 0) => (fd(K) > 0 ? a : PI - a);
const cy = (K) => K.p.body.y - 22;
// 호 위의 점 (a: 앞 = 0, 위 = -π/2, 뒤 = π — 바라보는 쪽 기준)
const ap = (K, r, a) => ({ x: K.p.cx + fd(K) * Math.cos(a) * r, y: cy(K) + Math.sin(a) * r });
const RL = (K) => U.reach(K) * 0.95;
const SW = { a0: -1.3, a1: 1.0, ms: 150 }; // 좌클릭 휘두름
const HK = { r: 74, a0: PI + 0.6, a1: -0.2, ms: 240 }; // 걸어 당김
const RP = { r: 58, a0: -1.6, a1: 1.1, ms: 130 }; // 내려 벰
const back = (K) => ap(K, HK.r, HK.a0); // 뒤로 건 날 끝
const fx = (K) => K.p.cx + fd(K) * 26; // 모인 자리
const near = (A, K, r = 60) => A.K.tin(fx(K), K.p.body.y - 18, r);
const ground = (A, x, K) => A.gy(x, K.p.body.y - 10);
// 날 끝이 호를 따라 움직이는 동안 fn(x, y, u, a) — 마지막(u = 1)은 꼭 한 번
function sweep(A, K, o, fn) {
  const r = o.r ?? RL(K), a0 = o.a0 ?? SW.a0, a1 = o.a1 ?? SW.a1, T = o.ms ?? SW.ms;
  let u = 0, done = !1;
  A.K.ent({ dur: T / 1000 + 0.2, upd: (e, dt) => {
    if (done) return;
    u = Math.min(1, u + (dt * 1000) / T);
    const a = a0 + (a1 - a0) * u, q = ap(K, r, a);
    fn(q.x, q.y, u, a);
    u >= 1 && ((done = !0), (e.t = 0));
  } });
}
// 호를 따라 그림 하나를 끌고 감 → 끝에서 then(x, y)
const drag = (A, K, o, s, then) => sweep(A, K, o, (x, y, u) => { s.active && s.setPosition(x, y); u >= 1 && then?.(x, y); });
// 뒤로 건 날 끝에 매단 그림 (뒤로 걸기 동안 따라다님 → 걸어 당김에 호를 따라 끌려옴)
const hang = (A, K, c, key) => (c._hb = U.spr(A.sc, key, back(K).x, back(K).y, { depth: 28 }));
const hangTick = (K, c) => c.ph === 0 && c._hb?.active && c._hb.setPosition(back(K).x, back(K).y);
// 바람에 밀려 흘러가는 구름 (그 자리 독 · 둥실둥실)
function drift(A, x, y, vx, o = {}) {
  let k = 0, X = x;
  A.K.ent({ dur: o.dur ?? 2.4, upd: (e, dt) => {
    X += vx * dt, (vx *= 0.985);
    Math.random() < 0.7 && A.puff("smoke", X + rnd(-o.r, o.r) * 0.7, y + rnd(-o.r, o.r) * 0.4, 1, o.el ?? "poison");
    if ((k -= dt) <= 0) { k = 0.3; A.K.tin(X, y, o.r).forEach((t) => A.hit(t, o.m ?? N.dot, { el: o.el ?? "poison", st: o.st ?? { poison: 1 }, kb: 0 })); }
  } });
}
// 땅을 굴러가는 구슬
function roll(A, o) {
  return U.fly(A, { ...o, terrain: !1, grav: 0, vy: 0,
    tick: (P, dt) => {
      const g = A.gy(P.x, P.y);
      P.y = g - P.r;
      if (A.sc.collider?.solidAtPx?.(P.x + Math.sign(P.vx) * (P.r + 2), P.y)) return P.kill("wall");
      o.tick2?.(P, dt, g);
    } });
}
// 빙벽이 앞으로 쓰러짐 (깔린 적)
function topple(A, P, dir) {
  if (P.toppling) return;
  P.toppling = !0, (P.o.strike = null);
  A.snd("swingHeavy", 0.8);
  A.sc.tweens.add({ targets: P.s, angle: dir * 90, duration: 220, ease: "Quad.easeIn", onComplete: () => {
    const x0 = P.x, g = P.y, L = 46 * (P.s.scaleY || 1);
    A.shake(4), A.snd("ice", 1);
    A.K.trect(Math.min(x0, x0 + dir * L), Math.max(x0, x0 + dir * L), g - 28, g + 4).forEach((t) => A.hit(t, N.sp, { el: "ice", kb: 60, st: { stun: 0.6 } }));
    for (let i = 0; i < 6; i++) A.puff("shard", x0 + dir * (i * L / 6), g - 6, 3, "ice");
    U.burst(A.sc, "ice", 1, x0 + dir * L / 2, g - 10);
    P.kill("topple");
  } });
}
// 날 위 자리 (손잡이 쪽 → 날 끝) — 날에 붙은 것들
const onBlade = (K, i, n) => { const k = n <= 1 ? 1 : 0.55 + (i / (n - 1)) * 0.45; return { x: K.p.cx + fd(K) * U.reach(K) * 0.9 * k, y: K.p.body.y - 34 + (1 - k) * 14 }; };
// 파리 떼가 날아 옮겨 감
function flies(A, x0, y0, x1, y1, n = 7, ms = 260) {
  for (let i = 0; i < n; i++) {
    const s = A.sc.add.rectangle(x0 + rnd(-6, 6), y0 + rnd(-6, 6), 1.5, 1.5, 0x1a1410).setDepth(29);
    A.sc.tweens.add({ targets: s, x: x1 + rnd(-6, 6), y: y1 + rnd(-8, 4), duration: ms + rnd(0, 120), ease: "Sine.easeInOut", onComplete: () => s.destroy() });
  }
}

export const W08 = {
  "W08+M01": {
    n: "불씨 뿌리는 대낫",
    d: "낫 끝에 화염구가 걸려 함께 휘둘리다가 원심력으로 앞으로 포물선을 그리며 날아가 터진다(두 번째는 더 크게). 특수: 뒤로 건 낫 끝에 맺힌 화염구가 머리 위 큰 호를 따라 끌려오며 부풀고, 내려 베는 순간 불 초승달로 풀려 앞으로 날아가 터진다",
    strike(A, K, C) {
      const s1 = U.lastHit(C, K) ? 1 : 0, s = U.spr(A.sc, U.orbKey(A.sc, "fire", s1), 0, 0, { depth: 28 });
      drag(A, K, { ...SW, a1: -0.4, ms: 90 }, s, (x, y) => {
        s.destroy();
        U.fly(A, { key: U.orbKey(A.sc, "fire", s1), x, y, ang: fwd(K, -0.55), speed: 300, grav: 620, life: 1, r: 6 + s1 * 3, m: N.tick, el: "fire", trail: "fire", end: (px, py) => M.pop(A, "fire", px, py, s1, s1 ? N.md : N.lt) });
      });
    },
    sp: {
      start(A, K, c) { hang(A, K, c, U.orbKey(A.sc, "fire", 1)); A.puff("flame", c._hb.x, c._hb.y, 6, "fire"); },
      tick: (A, K, c) => hangTick(K, c),
      ph(A, K, c, ph) {
        const s = c._hb;
        if (ph === 1 && s) { s.setTexture(U.orbKey(A.sc, "fire", 2)); drag(A, K, HK, s, () => s.setTexture(U.orbKey(A.sc, "fire", 3))); }
        if (ph === 2 && s) {
          const x = s.x, y = s.y; c._hb = null; s.destroy();
          A.slash(K.p.cx, cy(K), RP.r, fwd(K, RP.a0), fwd(K, RP.a1), "fire", 12, 300);
          const P = U.fly(A, { key: U.orbKey(A.sc, "fire", 3), x, y, ang: fwd(K, 0.15), speed: 280, life: 0.55, r: 16, m: N.md, el: "fire", pierce: 9, cd: 0.5, st: { burn: 2 },
            tick: (P) => { P.age % 0.06 < 0.017 && A.slash(P.x - fd(K) * 10, P.y, 22, fwd(K, -1.2), fwd(K, 1.2), "fire", 6, 200); },
            end: (px, py) => (M.pop(A, "fire", px, py, 3, N.big), A.shake(4)) });
          P.s.setScale(1.2);
        }
      },
      end(A, K, c) { c._hb?.destroy(); },
    },
  },
  "W08+M02": {
    n: "불고리 굴리는 대낫",
    d: "휘두르는 낫 끝에 불꽃 고리가 걸려 따라 돌다가, 휘두르기가 끝나면 땅에 떨어져 앞으로 굴러가며 태운다. 특수: 낫 끝에 걸린 불꽃 고리가 머리 위 호를 따라 돌며 끌려오는 적을 지지고, 내려 베는 순간 모인 적들 둘레로 던져져 크게 퍼졌다가 조여든다",
    strike(A, K, C) {
      const big = U.lastHit(C, K), o = { x: 0, y: 0 }, R = big ? 18 : 13;
      const e = M.flameRing(A, () => o, { n: big ? 8 : 6, R, dur: 0.6, m: N.tick, spd: 12 });
      sweep(A, K, SW, (x, y, u) => { o.x = x, (o.y = y); if (u >= 1) { e.t = 0; M.rollRing(A, x, ground(A, x, K), fd(K), { n: big ? 8 : 6, R, dur: big ? 1.4 : 0.9, m: N.tick, speed: 170 }); } });
    },
    sp: {
      start(A, K, c) { c._o = back(K); c._r = M.flameRing(A, () => c._o, { n: 8, R: 18, dur: 1.2, m: N.tick, spd: 14 }); },
      ph(A, K, c, ph) {
        if (ph === 1) sweep(A, K, HK, (x, y) => { c._o = { x, y }; });
        if (ph === 2) {
          c._r && (c._r.t = 0);
          const x = fx(K), y = K.p.body.y - 20;
          A.nova(x, y, 46, N.md, { el: "fire", st: { burn: 2 }, snd: "explosion" });
          M.flameRing(A, () => ({ x, y }), { n: 14, R: 46, dur: 0.35, m: N.lt, spd: 6 });
          A.later(330, () => M.flameRing(A, () => ({ x, y }), { n: 10, R: 22, dur: 1.2, m: N.lt, spd: 9 }));
        }
      },
      end(A, K, c) { c._r && (c._r.t = 0); },
    },
  },
  "W08+M03": {
    n: "불길 쓰는 대낫",
    d: "휘두르는 낫 끝에서 불길이 뿜어져 나와, 낫이 그리는 호를 따라 앞을 위에서 아래로 쓸고 지나간다. 특수: 뒤로 건 낫날에 불이 붙고, 걸어 당기는 동안 끌려오는 적 발밑에 불 자국이 그어지며, 내려 베는 순간 머리 위에서 앞 아래로 큰 불 폭포가 쏟아진다",
    strike(A, K, C) {
      const big = U.lastHit(C, K), q = { x: K.p.cx, y: cy(K) }, n = big ? 8 : 5;
      sweep(A, K, { ...SW, ms: 200 }, (x, y) => ((q.x = x), (q.y = y)));
      M.flame(A, () => q, (i) => fwd(K, SW.a0 + ((SW.a1 - SW.a0) * i) / (n - 1)), { n, dur: 0.2, len: big ? 64 : 44, m: N.tick });
    },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const q = back(K); A.puff("flame", q.x + rnd(-4, 4), q.y + rnd(-4, 4), 1, "fire"); } },
      ph(A, K, c, ph) {
        if (ph === 1) for (let i = 0; i < 4; i++) { const x = K.p.cx + fd(K) * (-80 + i * 30); A.later(i * 50, () => A.pool(x, 16, 1.6, { m: N.tick, el: "fire", st: { burn: 1 }, y: K.p.body.y - 4 })); }
        if (ph === 2) {
          const q = { x: K.p.cx, y: cy(K) };
          sweep(A, K, { ...RP, ms: 260 }, (x, y) => ((q.x = x), (q.y = y)));
          M.flame(A, () => q, (i) => fwd(K, RP.a0 + ((RP.a1 - RP.a0) * i) / 11), { n: 12, dur: 0.26, len: 110, m: N.lt });
        }
      },
    },
  },
  "W08+M04": {
    n: "별 걸어 내리는 대낫",
    d: "낫이 하늘을 걸어 당기듯 휘둘러지면 등 뒤 하늘에서 운석이 끌려 내려와 낫이 벤 앞자리에 떨어진다(두 번째는 크고 불 구덩이를 남김). 특수: 뒤로 건 낫 끝 위 하늘에 커다란 운석이 걸리고, 머리 위 호를 따라 앞으로 끌려오다가, 내려 베는 순간 모인 자리에 내리꽂힌다",
    strike(A, K, C) {
      const big = U.lastHit(C, K);
      M.meteor(A, K.p.cx + fd(K) * U.reach(K) * (big ? 1.2 : 0.9), { s: big ? 1 : 0, m: big ? N.md : N.lt, delay: 40, h: 190, dx: -fd(K) * 120, speed: 760, pool: big ? 1 : 0, poolT: 1.2 });
    },
    sp: {
      start(A, K, c) { const q = back(K); c._mt = A.img("vt_sigil", q.x, q.y - 120, { tint: 0xff8a24, alpha: 0.5, life: 3 }).setScale(0.8, 0.8); c._m = U.spr(A.sc, ART.meteor(A.sc, 2), q.x, q.y - 120, { depth: 27, rot: fwd(K, 0.9) }); },
      tick(A, K, c) { c._m?.active && Math.random() < 0.6 && A.puff("smoke", c._m.x, c._m.y, 1, "fire"); },
      ph(A, K, c, ph) {
        if (ph === 1 && c._m) sweep(A, K, { ...HK, r: 150 }, (x, y) => { c._m.setPosition(x, y - 30); c._mt?.setPosition(x, y - 30); });
        if (ph === 2 && c._m) { const s = c._m; c._m = null; s.destroy(); c._mt?.destroy(); M.meteor(A, fx(K) + fd(K) * 8, { s: 2, m: N.big, delay: 0, h: 120, dx: -fd(K) * 50, speed: 1100, r: 50, warn: 0 }); }
      },
      end(A, K, c) { c._m?.destroy(); c._mt?.destroy(); },
    },
  },
  "W08+B05": {
    n: "불씨 거두는 대낫",
    d: "벤 적에게서 튀어 나온 불씨가 낫날에 달라붙어 날이 점점 타오르고(최대 다섯), 두 번째 휘두르기에 날에 붙은 불씨들이 원심력으로 앞으로 흩뿌려진다. 특수: 낫날의 불씨를 모아 끝에 불꽃 심장을 꿰어 들고, 내려 베며 모인 적들 한가운데 꽂아 세 번 고동치다 터뜨린다",
    L(A, t, C, K) {
      if (!once(C, "e")) return;
      const S = U.stash(A, K, "em", { el: "fire", max: 5, life: 4, key: () => U.orbKey(A.sc, "fire", 0), pos: (K, i, n) => onBlade(K, i, n) });
      const s = U.spr(A.sc, U.orbKey(A.sc, "fire", 0), tx(t), ty(t), { depth: 28 }), q = onBlade(K, S.n, S.n + 1);
      A.sc.tweens.add({ targets: s, x: q.x, y: q.y, duration: 140, onComplete: () => (s.destroy(), S.add(1)) });
    },
    strike(A, K, C) {
      const S = K.st.em;
      if (!U.lastHit(C, K) || !S?.n) return;
      S.take((s, x, y, i) => { s.destroy(); U.fly(A, { key: U.orbKey(A.sc, "fire", 0), x, y, ang: fwd(K, -0.5 + i * 0.22), speed: 320, grav: 500, life: 0.8, r: 6, m: N.lt, el: "fire", st: { burn: 1 }, trail: "fire", end: (px, py) => A.puff("flame", px, py, 6, "fire") }); });
    },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1) { const n = K.st.em?.n ?? 0; K.st.em?.take((s) => s.destroy()); c._hs = Math.min(2, 1 + Math.floor(n / 2)); c._h = U.spr(A.sc, ART.heart(A.sc, c._hs), 0, 0, { depth: 28 }); drag(A, K, HK, c._h); }
        if (ph === 2 && c._h) { const s = c._h; c._h = null; s.destroy(); M.heart(A, K, fx(K), K.p.body.y - 20, { s: c._hs, n: 3, every: 0.34, m: N.md, R: 40 + c._hs * 6 }); }
      },
      end(A, K, c) { c._h?.destroy(); },
    },
  },
  "W08+M05": {
    n: "얼음 이삭 대낫",
    d: "낫이 지나간 호를 따라 얼음 창들이 바깥을 향해 맺혀 멈췄다가, 한 박자 뒤 일제히 부채꼴로 쏘아진다(두 번째는 넷). 특수: 둘레 땅에서 얼음 창들이 솟아, 걸어 당기면 안쪽으로 쓰러지며 적을 끌어오고, 내려 베는 순간 낫이 창들을 한꺼번에 베어 부러뜨려 얼음 조각이 앞으로 쏟아진다",
    strike(A, K, C) {
      const n = U.lastHit(C, K) ? 4 : 2, key = ART.iceLance(A.sc);
      for (let i = 0; i < n; i++) {
        const a = SW.a0 + 0.2 + ((SW.a1 - SW.a0 - 0.4) * i) / Math.max(1, n - 1), q = ap(K, RL(K) + 4, a), w = fwd(K, a);
        A.later(i * 35, () => {
          const s = U.spr(A.sc, key, q.x, q.y, { depth: 28, rot: w, alpha: 0 });
          A.sc.tweens.add({ targets: s, alpha: 1, duration: 60 });
          A.puff("shard", q.x, q.y, 2, "ice");
          A.later(200 - i * 35, () => { s.destroy(); M.iceLance(A, q.x, q.y, w, { m: N.lt, speed: 440, life: 0.35, pierce: 1 }); });
        });
      }
    },
    sp: {
      start(A, K, c) {
        const key = ART.iceLance(A.sc);
        c._ls = [-1, 1].flatMap((d) => [0.9, 1.25].map((k) => { const x = K.p.cx + d * 80 * k, g = ground(A, x, K); A.spikeAt(x, g, 6, !0); return U.spr(A.sc, key, x, g - 16, { depth: 27, rot: -PI / 2 }); }));
        A.snd("ice", 0.6);
      },
      ph(A, K, c, ph) {
        if (ph === 1) (c._ls ?? []).forEach((s) => { const d = s.x < K.p.cx ? 1 : -1; A.sc.tweens.add({ targets: s, rotation: d > 0 ? 0 : PI, x: s.x + d * 26, y: s.y + 6, duration: 200, ease: "Quad.easeIn", onComplete: () => A.puff("shard", s.x, s.y, 3, "ice") }); });
        if (ph === 2) {
          (c._ls ?? []).forEach((s) => (A.puff("shard", s.x, s.y, 6, "ice"), s.destroy())); c._ls = [];
          U.shardKey(A.sc);
          for (let i = 0; i < 9; i++) U.fly(A, { key: "fz_shard", x: K.p.cx + fd(K) * 20, y: K.p.body.y - 34 + i * 3, ang: fwd(K, -0.4 + i * 0.1), speed: rnd(340, 420), life: 0.4, r: 6, pierce: 2, grav: 300, m: N.lt, el: "ice", face: !0, trail: 0, hit: (t) => U.chill(t, 0.5, 2) });
          U.burst(A.sc, "ice", 1, K.p.cx + fd(K) * 30, K.p.body.y - 24), A.snd("ice", 1);
        }
      },
      end(A, K, c) { (c._ls ?? []).forEach((s) => s.destroy()); },
    },
  },
  "W08+M06": {
    n: "서리 긁는 대낫",
    d: "낫 끝이 땅을 긁고 지나간 자리를 따라 뒤에서 앞으로 서리 가시가 차례로 돋는다. 특수: 뒤로 건 낫이 땅에 박혀 얼음판이 넓게 깔리고, 걸어 당기면 적들이 얼음판 위를 미끄러져 끌려오며, 내려 베는 순간 얼음판 전체에서 가시가 솟는다",
    strike(A, K, C) { M.frostWave(A, K.p.cx - fd(K) * 24, K.p.body.y, fd(K), { n: U.lastHit(C, K) ? 6 : 4, m: N.tick, gap: 14, step: 24 }); },
    sp: {
      start(A, K, c) { c._ix = K.p.cx - fd(K) * 10; A.pool(c._ix, 80, 1.4, { m: 0, el: "ice", fx: "shard", slow: 1, y: K.p.body.y - 4 }); A.puff("shard", back(K).x, K.p.body.y - 4, 8, "ice"); A.snd("ice", 0.6); },
      tick(A, K, c) { if (c.ph === 1) A.K.trect(K.p.cx - 100, K.p.cx + 100, K.p.body.y - 40, K.p.body.y + 4).forEach((t) => Math.random() < 0.5 && A.puff("shard", tx(t), gy(t) - 2, 1, "ice")); },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        for (let i = 0; i < 9; i++) { const x = c._ix + (i - 4) * 18; A.later(Math.abs(i - 4) * 30, () => A.spikeAt(x, ground(A, x, K), 10 + (4 - Math.abs(i - 4)) * 3, !0)); }
        A.K.trect(c._ix - 85, c._ix + 85, K.p.body.y - 40, K.p.body.y + 4).forEach((t) => (A.hit(t, N.sp, { el: "ice", up: 220, kb: 20 }), U.chill(t, 0.6, 2.4)));
        U.burst(A.sc, "ice", 1, c._ix, K.p.body.y - 10), A.snd("ice", 1);
      },
    },
  },
  "W08+M07": {
    n: "빙벽 넘기는 대낫",
    d: "두 번째 휘두르기에 낫이 땅에서 빙벽을 베어 올리고, 앞에 빙벽이 서 있으면 낫으로 걸어 앞으로 쓰러뜨려 그 아래 적을 깔아뭉갠다. 특수: 양옆 빙벽이 낫에 걸려 미끄러져 들어와 모인 적을 가두고, 내려 베는 순간 두 벽이 함께 부서져 조각이 쏟아진다",
    strike(A, K, C) {
      const W = (K.st.props ?? []).find((P) => !P.dead && P._w8 && Math.abs(P.x - (K.p.cx + fd(K) * 40)) < 50);
      if (W) return topple(A, W, fd(K));
      if (U.lastHit(C, K)) { const P = M.iceWall(A, K, K.p.cx + fd(K) * (U.reach(K) + 24), K.p.body.y, { life: 4, rise: N.lt, strike: () => {} }); P._w8 = 1; }
    },
    sp: {
      start(A, K, c) { c._w = [-1, 1].map((d) => M.iceWall(A, K, K.p.cx + d * 96, K.p.body.y, { life: 2, rise: 0, cap: 8 })); },
      ph(A, K, c, ph) {
        if (ph === 1) (c._w ?? []).forEach((W, i) => !W.dead && A.sc.tweens.add({ targets: W, x: fx(K) + (i ? 34 : -34), duration: 220, ease: "Quad.easeIn", onUpdate: () => Math.random() < 0.3 && A.puff("shard", W.x, W.y - 2, 1, "ice") }));
        if (ph === 2) (c._w ?? []).forEach((W, i) => !W.dead && M.shatter(A, W, i ? -1 : 1, { shard: N.md, shards: 6, spread: 0.1 }));
      },
    },
  },
  "W08+M08": {
    n: "눈덩이 대낫",
    d: "낫이 땅을 쓸며 서리 구슬을 볼링 공처럼 앞으로 굴려 보낸다 — 지나간 땅에 서리 가시가 돋는다(두 번째는 큰 구슬). 특수: 서리 구슬이 낫 끝을 타고 머리 위 호를 따라 돌며 눈덩이처럼 불어나고, 내려 베는 순간 낫에 맞아 크게 굴러가며 길을 얼린다",
    strike(A, K, C) {
      const s = U.lastHit(C, K) ? 1 : 0, x = K.p.cx + fd(K) * 20;
      roll(A, { key: U.orbKey(A.sc, "ice", s), x, y: K.p.body.y - 8, vx: fd(K) * 190, r: U.orbR(s) + 1, life: 1.1, m: N.lt, el: "ice", pierce: 9, cd: 0.5, kb: 80, spinV: fd(K) * 8, trail: 0,
        tick2: (P, dt, g) => { (P._k = (P._k ?? 0) - dt) <= 0 && ((P._k = 0.09), A.spikeAt(P.x - fd(K) * P.r, g, 4 + s * 2, !0)); }, hit: (t) => U.chill(t, 0.4, 1.6), end: (px, py) => M.pop(A, "ice", px, py, s, N.lt) });
    },
    sp: {
      start(A, K, c) { hang(A, K, c, U.orbKey(A.sc, "ice", 0)); },
      tick: (A, K, c) => hangTick(K, c),
      ph(A, K, c, ph) {
        if (ph === 1 && c._hb) { const s = c._hb; c._hb = null; c._s = s; let k = 0; sweep(A, K, HK, (x, y, u) => { s.setPosition(x, y); const l = Math.min(3, Math.floor(u * 3.5)); l !== k && ((k = l), s.setTexture(U.orbKey(A.sc, "ice", l)), A.puff("shard", x, y, 4, "ice")); }); }
        if (ph === 2 && c._s) {
          const s = c._s; c._s = null; s.destroy();
          roll(A, { key: U.orbKey(A.sc, "ice", 3), x: fx(K), y: K.p.body.y - 14, vx: fd(K) * 170, r: 14, life: 1.8, m: N.md, el: "ice", pierce: 9, cd: 0.5, kb: 160, up: 80, spinV: fd(K) * 6, trail: 0,
            tick2: (P, dt, g) => { (P._k = (P._k ?? 0) - dt) <= 0 && ((P._k = 0.07), A.spikeAt(P.x - fd(K) * 14, g, 8, !0), A.puff("shard", P.x, g - 4, 2, "ice")); }, hit: (t) => U.chill(t, 0.6, 2.4), end: (px, py) => M.pop(A, "ice", px, py, 2, N.md) });
        }
      },
      end(A, K, c) { c._s?.destroy(); c._hb?.destroy(); },
    },
  },
  "W08+M09": {
    n: "번개 부채 대낫",
    d: "휘두르는 낫 끝에서 번개 화살이 호의 바깥쪽으로 차례로 튀어나가 앞을 부채꼴로 쓴다(두 번째는 셋). 특수: 걸어 당기는 동안 낫 끝과 둘레 적들이 번개 줄로 이어져 끌려오고, 내려 베는 순간 낫 궤적을 따라 번개 화살 다섯 줄기가 쏟아진다",
    strike(A, K, C) {
      const n = U.lastHit(C, K) ? 3 : 1;
      for (let i = 0; i < n; i++) { const a = n === 1 ? -0.3 : -0.9 + i * 0.6; A.later(i * 45, () => { const q = ap(K, RL(K), a); M.zapLine(A, q.x, q.y, fwd(K, a), { len: 110, m: N.lt, w: 2 }); }); }
    },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 1 || !U.every(K, "tz", 50)) return;
        const q = ap(K, HK.r, HK.a0 + (HK.a1 - HK.a0) * Math.min(1, (c.t - (c.t1 ?? c.t)) / 0.24));
        A.K.trect(K.p.cx - 100, K.p.cx + 100, K.p.body.y - 50, K.p.body.y + 4).forEach((t) => A.bolt(q.x, q.y, tx(t), ty(t), "lightning", 1, 70));
      },
      ph(A, K, c, ph) { if (ph === 2) for (let i = 0; i < 5; i++) A.later(i * 40, () => { const a = RP.a0 + 0.5 + i * 0.45, q = ap(K, RP.r, a); M.zapLine(A, q.x, q.y, fwd(K, a + 0.2), { len: 160, m: N.md, w: 3, st: { stun: 0.3 } }); }); },
    },
  },
  "W08+M10": {
    n: "피뢰 대낫",
    d: "치켜든 낫에 하늘에서 벼락이 떨어지고, 내려 휘두르면 낫날에 실린 번개가 앞 땅으로 내리꽂힌다(두 번째는 굵게). 특수: 뒤로 건 낫이 피뢰침처럼 벼락을 받아 날에 번개가 감기고, 내려 베는 순간 낫이 그은 방향으로 벼락 세 줄기가 차례로 내리친다",
    strike(A, K, C) {
      const big = U.lastHit(C, K), q = ap(K, RL(K), SW.a0), x1 = K.p.cx + fd(K) * U.reach(K) * 1.1, g = ground(A, x1, K);
      A.bolt(q.x + rnd(-10, 10), q.y - 170, q.x, q.y, "lightning", big ? 3 : 2, 180), A.puff("spark", q.x, q.y, 5, "lightning"), A.snd("lightning", 0.5);
      A.later(90, () => { A.bolt(q.x, q.y, x1, g, "lightning", big ? 4 : 2, 200); A.puff("spark", x1, g - 4, 8, "lightning"); A.area(x1, g - 14, big ? 30 : 20, big ? N.md : N.lt, { el: "lightning", st: { stun: 0.2 } }); });
    },
    sp: {
      start(A, K) { const q = back(K); A.bolt(q.x, q.y - 190, q.x, q.y, "lightning", 4, 240), A.flash(q.x, q.y, 18, "lightning", 160), A.snd("lightning", 0.9); },
      tick(A, K, c) { if (c.ph < 2 && U.every(K, "lc", 45)) { const a = c.ph === 0 ? HK.a0 : HK.a0 + (HK.a1 - HK.a0) * Math.min(1, (c.t - (c.t1 ?? c.t)) / 0.24), q = ap(K, HK.r, a); A.bolt(q.x, q.y, q.x + rnd(-14, 14), q.y + rnd(-14, 14), "lightning", 1, 60); } },
      ph(A, K, c, ph) { if (ph === 2) [0, 34, 68].forEach((d, i) => M.thunder(A, fx(K) + fd(K) * d, { m: i === 1 ? N.sp : N.md, delay: i * 80, y: K.p.body.y, cloud: 0, st: { stun: 0.4 } })); },
    },
  },
  "W08+M11": {
    n: "번개 사슬 대낫",
    d: "한 번 휘두르기에 벤 적들끼리 번개로 이어져 함께 지져진다 — 혼자 베이면 곁의 적 하나에게 튄다. 특수: 걸어 당긴 적들이 번개 사슬에 줄줄이 꿰여 낫 앞으로 끌려오고, 내려 베는 순간 사슬 끝에서부터 차례로 터진다",
    L(A, t, C) {
      (C._ch ??= []).push(t);
      once(C, "cl") && A.later(40, () => {
        const ts = C._ch.filter((u) => !u.dead).sort((a, b) => tx(a) - tx(b));
        if (ts.length === 1) return void A.chain(tx(ts[0]), ty(ts[0]), 1, { el: "lightning", m: N.lt, r: 90 });
        ts.forEach((u, i) => { i && A.bolt(tx(ts[i - 1]), ty(ts[i - 1]), tx(u), ty(u), "lightning", 2, 200); A.hit(u, N.lt * (1 + ts.length * 0.15), { el: "lightning", kb: 0 }); });
        A.snd("lightning", 0.6);
      });
    },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 1 || !U.every(K, "ch", 50)) return;
        const ts = A.K.trect(K.p.cx - 110, K.p.cx + 110, K.p.body.y - 50, K.p.body.y + 4).sort((a, b) => Math.abs(tx(a) - K.p.cx) - Math.abs(tx(b) - K.p.cx));
        let px = K.p.cx + fd(K) * 20, py = K.p.body.y - 30;
        ts.forEach((t) => { A.bolt(px, py, tx(t), ty(t), "lightning", 2, 70); (px = tx(t)), (py = ty(t)); });
        c._ts = ts;
      },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        const ts = [...(c._ts ?? near(A, K, 70))].reverse();
        ts.forEach((t, i) => A.later(i * 70, () => { if (t.dead) return; M.pop(A, "lightning", tx(t), ty(t), 1, 0); A.hit(t, N.md * (1 + ts.length * 0.15), { el: "lightning", st: { stun: 0.4 } }); }));
      },
    },
  },
  "W08+M12": {
    n: "뇌구 매단 대낫",
    d: "휘두르는 낫 끝에 번개 구슬이 매달려 호를 그리다가, 휘두르기가 끝난 자리에 떨어져 떠서 가까운 적을 지진다. 특수: 낫 끝에 매달린 번개 구슬이 머리 위 호를 따라 돌며 지나는 적을 지지고, 내려 베는 순간 모인 자리 땅에 박혀 크게 지지직거린다",
    strike(A, K, C) {
      const s = U.lastHit(C, K) ? 1 : 0, sp = U.spr(A.sc, U.orbKey(A.sc, "lightning", s), 0, 0, { depth: 28 });
      drag(A, K, SW, sp, (x, y) => { sp.destroy(); M.sparkOrb(A, x, y, { s, dur: s ? 1.8 : 1.2, every: 0.3, m: N.tick * 1.5, r: 70 }); });
    },
    sp: {
      start(A, K, c) { hang(A, K, c, U.orbKey(A.sc, "lightning", 1)); },
      tick: (A, K, c) => hangTick(K, c),
      ph(A, K, c, ph) {
        if (ph === 1 && c._hb) { const s = c._hb; c._hb = null; c._s = s; sweep(A, K, HK, (x, y) => { s.setPosition(x, y); if (U.every(K, "oz", 60)) { const t = A.K.near(x, y, 50, 1)[0]; t && (A.bolt(x, y, tx(t), ty(t), "lightning", 2, 80), A.hit(t, N.tick, { el: "lightning", kb: 0 })); } }); }
        if (ph === 2 && c._s) { const s = c._s; c._s = null; s.destroy(); const x = fx(K) + fd(K) * 8; M.pop(A, "lightning", x, K.p.body.y - 10, 1, N.md); M.sparkOrb(A, x, K.p.body.y - 16, { s: 3, dur: 2.4, every: 0.22, m: N.lt, r: 100, n: 3 }); }
      },
      end(A, K, c) { c._s?.destroy(); c._hb?.destroy(); },
    },
  },
  "W08+M13": {
    n: "바람 낫",
    d: "휘두를 때마다 낫날 모양 그대로의 초승달 바람 칼날이 떨어져 나가 앞으로 날아간다(두 번째는 크게). 특수: 걸어 당기는 동안 바람이 낫으로 빨려 들고, 내려 베는 순간 거대한 바람 낫날이 돌며 날아갔다가 부메랑처럼 되돌아와 한 번 더 벤다",
    strike(A, K, C) { const big = U.lastHit(C, K), P = M.windBlade(A, K.p.cx + fd(K) * 14, cy(K), fwd(K, 0.1), { m: N.lt, speed: 340, life: 0.5, scale: big ? 1.7 : 1.2 }); P.r = big ? 16 : 11; },
    sp: {
      tick(A, K, c) { if (c.ph === 1) for (let i = 0; i < 2; i++) { const a = rnd(0, PI * 2), x = K.p.cx + Math.cos(a) * 90, y = cy(K) + Math.sin(a) * 40, s = A.img("vx_px", x, y, { el: "wind", shade: 1, life: 1 }).setScale(4, 0.6).setRotation(a); A.sc.tweens.add({ targets: s, x: K.p.cx + fd(K) * 20, y: cy(K), alpha: 0, duration: 200, onComplete: () => s.destroy() }); } },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        const x0 = K.p.cx + fd(K) * 20, d = fd(K);
        const P = M.windBlade(A, x0, cy(K) - 4, fwd(K, 0), { m: N.md, speed: 360, life: 1.3, scale: 2.6 });
        P.r = 26, (P.o.cd = 0.35), (P.o.face = !1), (P.o.spinV = d * 18), (P.o.tick = ((t0) => (P, dt) => { t0(P, dt); P.vx -= d * 720 * dt; d * (P.x - x0) < -60 && P.kill("back"); })(P.o.tick));
      },
    },
  },
  "W08+M14": {
    n: "회오리 대낫",
    d: "휘두르는 낫 끝에 작은 바람 소용돌이가 일고, 두 번째 휘두르기에 그것이 떨어져 나가 회오리가 되어 앞으로 천천히 나아가며 적을 빨아들인다. 특수: 낫을 머리 위로 크게 돌리는 동안 내 둘레에 회오리가 일어 적들을 빨아 띄우고, 내려 베는 순간 그 회오리를 앞으로 쳐 보낸다",
    strike(A, K, C) {
      const q = ap(K, RL(K), 0.2);
      A.spiral(q.x, q.y, 14, "wind");
      U.lastHit(C, K) && A.tornado(q.x, { dir: fd(K), vx: 50, dur: 1.2, scale: 0.6, m: N.tick, force: 800, lift: -80 });
    },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1) A.tornado(K.p.cx, { vx: 0, dur: 0.3, scale: 0.9, m: N.tick, force: 1400, lift: -160 });
        if (ph === 2) A.tornado(fx(K), { dir: fd(K), vx: 150, dur: 1.5, scale: 1.1, m: N.dot * 2, force: 1200, lift: -220 });
      },
    },
  },
  "W08+M15": {
    n: "돌풍 대낫",
    d: "크게 휘두른 낫이 부채질하듯 돌풍을 일으켜 앞의 적을 밀어내고 바람 줄기가 쓸려 간다(두 번째는 멀리). 특수: 걸어 당기는 동안 바람이 거꾸로 불어 둘레의 공기와 적이 낫 앞으로 빨려 들고, 내려 베는 순간 모인 바람이 한꺼번에 앞으로 터진다",
    strike(A, K, C) {
      const big = U.lastHit(C, K);
      A.gust({ x: K.p.cx, y: K.p.body.y - 14, dir: fd(K), w: big ? 110 : 70, m: N.tick, kb: big ? 420 : 260, up: 80 });
      for (let i = 0; i < (big ? 8 : 5); i++) { const s = A.img("vx_px", K.p.cx + fd(K) * rnd(10, 30), K.p.body.y - rnd(6, 44), { el: "wind", shade: 1, life: 1 }).setScale(Math.round(rnd(4, 9)), 0.6); A.sc.tweens.add({ targets: s, x: s.x + fd(K) * rnd(60, 120), alpha: 0, duration: 260, onComplete: () => s.destroy() }); }
    },
    sp: {
      tick(A, K, c) { if (c.ph === 1) for (const d of [-1, 1]) { const s = A.img("vx_px", K.p.cx + d * rnd(60, 120), K.p.body.y - rnd(4, 50), { el: "wind", shade: 1, life: 1 }).setScale(Math.round(rnd(3, 8)), 0.5); A.sc.tweens.add({ targets: s, x: fx(K), alpha: 0, duration: 200, onComplete: () => s.destroy() }); } },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        A.gust({ x: K.p.cx, y: K.p.body.y - 14, dir: fd(K), w: 180, m: N.md, kb: 760, up: 220 });
        for (let i = 0; i < 14; i++) { const s = A.img("vx_px", fx(K), K.p.body.y - rnd(4, 50), { el: "wind", shade: i % 2 ? 1 : 2, life: 1 }).setScale(Math.round(rnd(5, 12)), 0.6); A.sc.tweens.add({ targets: s, x: s.x + fd(K) * rnd(120, 200), alpha: 0, duration: 300, onComplete: () => s.destroy() }); }
      },
    },
  },
  "W08+M16": {
    n: "솟바람 대낫",
    d: "두 번째 휘두르기가 지나간 앞자리에서 바람 기둥이 솟아, 그 위의 적들이 함께 떠오른다. 특수: 끌어 모은 적들을 낫으로 퍼 올리듯 큰 바람 기둥이 솟아 높이 띄우고, 곧이어 낫이 공중으로 바람 칼날을 쳐 올린다",
    strike(A, K, C) { U.lastHit(C, K) && A.updraft({ x: K.p.cx + fd(K) * U.reach(K) * 0.7, gy: K.p.body.y, self: 0, m: N.lt, up: 440, r: 30 }); },
    sp: {
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        A.updraft({ x: fx(K), gy: K.p.body.y, self: 0, m: N.sp, up: 640, r: 56 });
        A.later(260, () => { const P = M.windBlade(A, fx(K), K.p.body.y - 20, fwd(K, -1.3), { m: N.md, speed: 420, life: 0.5, scale: 1.8 }); P.r = 18; });
      },
    },
  },
  "W08+M17": {
    n: "흙 퍼 올리는 대낫",
    d: "낫 끝이 땅을 파고 지나가며 흙과 돌을 퍼 올려 앞으로 흩뿌린다(두 번째는 큰 돌덩이 하나가 더 날아감). 특수: 둘레 땅의 돌들이 낫에 걸려 앞으로 쓸려 모여 큰 바위가 되고, 내려 베는 순간 낫이 바위를 걸어 굴려 보낸다",
    strike(A, K, C) {
      const big = U.lastHit(C, K), x = K.p.cx + fd(K) * U.reach(K) * 0.6, g = ground(A, x, K);
      A.puff("rock", x, g, 6, "earth"), A.puff("smoke", x, g - 2, 4, "earth");
      for (let i = 0; i < (big ? 4 : 3); i++) { const P = M.rockFly(A, x, g - 6, fwd(K, -0.9 + i * 0.18), { speed: 280, m: N.tick * 2, mEnd: 0, grav: 900, r: 6 }); P.s.setScale(0.35); P.r = 4; }
      big && M.rockFly(A, x, g - 8, fwd(K, -0.6), { speed: 300, m: N.lt, mEnd: N.lt, grav: 800, scale: 0.7 });
    },
    sp: {
      start(A, K, c) { c._r = [-1, 1].flatMap((d) => [0.9, 1.3].map((k) => { const x = K.p.cx + d * 78 * k, g = ground(A, x, K); A.puff("rock", x, g, 4, "earth"); return U.spr(A.sc, ART.boulder(A.sc), x, g - 6, { depth: 27, scale: 0.45 }); })); },
      ph(A, K, c, ph) {
        if (ph === 1) (c._r ?? []).forEach((s) => A.sc.tweens.add({ targets: s, x: fx(K), y: ground(A, fx(K), K) - 12, angle: (s.x < K.p.cx ? 1 : -1) * 360, duration: 220, ease: "Quad.easeIn", onUpdate: () => Math.random() < 0.3 && A.puff("smoke", s.x, s.y + 4, 1, "earth") }));
        if (ph === 2) {
          (c._r ?? []).forEach((s) => s.destroy()); c._r = [];
          A.puff("rock", fx(K), K.p.body.y - 8, 10, "earth"), A.shake(3);
          const P = roll(A, { key: ART.boulder(A.sc), x: fx(K), y: K.p.body.y - 14, vx: fd(K) * 230, r: 14, life: 1.4, m: N.sp, el: "earth", pierce: 9, cd: 0.5, kb: 320, up: 160, spinV: fd(K) * 9, trail: "earth", end: (px, py) => A.boom(px, py, 30, N.md, { el: "earth", snd: "thud" }) });
          P.s.setScale(1.3);
        }
      },
      end(A, K, c) { (c._r ?? []).forEach((s) => s.destroy()); },
    },
  },
  "W08+M18": {
    n: "가시 긁는 대낫",
    d: "낫 끝이 땅을 긁은 자리를 따라 돌가시가 뒤에서 앞으로 차례로 솟는다(두 번째는 높게). 특수: 땅에 박아 건 낫을 당기면 양옆 바깥에서 안쪽으로 돌가시가 차례로 솟아 적을 낫 앞으로 몰아오고, 내려 베는 순간 모인 자리에서 큰 돌가시 다발이 솟는다",
    strike(A, K, C) {
      const big = U.lastHit(C, K), n = big ? 6 : 4;
      for (let i = 0; i < n; i++) A.later(i * 28, () => { const x = K.p.cx + fd(K) * (-30 + i * (U.reach(K) + 30) / (n - 1)), g = ground(A, x, K); A.spikeAt(x, g, big ? 14 : 9); A.puff("rock", x, g, 2, "earth"); A.K.trect(x - 8, x + 8, g - 20, g + 4).forEach((t) => A.hit(t, N.tick * 2, { el: "earth", up: 120, kb: 20 })); });
    },
    sp: {
      start(A, K) { for (const d of [-1, 1]) A.spikes(K.p.cx + d * 104, -d, 4, { m: N.lt, gap: 20, step: 60, s: 1.1 }); },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        for (let i = -2; i <= 2; i++) A.later(Math.abs(i) * 30, () => { const x = fx(K) + i * 12; A.spikeAt(x, ground(A, x, K), 24 - Math.abs(i) * 5); });
        A.K.trect(fx(K) - 34, fx(K) + 34, K.p.body.y - 50, K.p.body.y + 4).forEach((t) => A.hit(t, N.md, { el: "earth", up: 360, kb: 30 }));
      },
    },
  },
  "W08+M19": {
    n: "땅 끄는 대낫",
    d: "두 번째 휘두르기에 낫 끝이 앞 땅에 걸려 당겨지며 땅이 쩍 갈라지고 그 위의 적이 튀어 오른다. 특수: 뒤로 건 낫이 땅에 깊이 박혀, 걸어 당기는 동안 금이 뒤에서 앞으로 달리며 땅째로 적들을 끌어오고, 내려 베는 순간 모인 자리에서 땅이 양쪽으로 갈라진다",
    strike(A, K, C) {
      const x = K.p.cx + fd(K) * U.reach(K) * 0.9, g = ground(A, x, K);
      A.puff("smoke", x, g, 4, "earth");
      if (!U.lastHit(C, K)) return;
      A.crack(x, g, 50, "earth", -fd(K)), A.shake(3);
      A.K.trect(Math.min(x, x - fd(K) * 50), Math.max(x, x - fd(K) * 50), g - 40, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 320, kb: 20, dir: -fd(K) }));
    },
    sp: {
      start(A, K) { const x = K.p.cx - fd(K) * 90; A.puff("rock", x, ground(A, x, K), 6, "earth"); },
      ph(A, K, c, ph) {
        if (ph === 1) { A.crack(K.p.cx - fd(K) * 100, K.p.body.y, 120, "earth", fd(K)); for (let i = 0; i < 5; i++) A.later(i * 45, () => A.puff("rock", K.p.cx + fd(K) * (-100 + i * 25), K.p.body.y - 2, 3, "earth")); A.shake(3); }
        if (ph === 2) for (const d of [-1, 1]) M.fissure(A, fx(K), K.p.body.y, d, { n: 4, m: N.md, gap: 18, shake: 6 });
      },
    },
  },
  "W08+M20": {
    n: "돌손 대낫",
    d: "낫을 휘두르면 앞 땅에서 커다란 돌손이 솟아 낫질을 흉내 내듯 같은 방향으로 한 번 더 휩쓴다. 특수: 양옆 땅에서 돌손들이 솟아 적을 움켜쥐고 낫 앞으로 내던져 모아 준다",
    strike(A, K, C) {
      const x = K.p.cx + fd(K) * U.reach(K) * 0.8, g = ground(A, x, K), big = U.lastHit(C, K);
      const s = A.img("vt_hand", x, g + 26, { el: "earth", origin: [0.5, 1], depth: 24, life: 2 }).setScale(big ? 1.2 : 0.9).setFlipX(fd(K) < 0);
      A.puff("rock", x, g, 6, "earth");
      A.sc.tweens.add({ targets: s, y: g + 4, duration: 110, ease: "Back.easeOut", onComplete: () => {
        A.sc.tweens.add({ targets: s, angle: fd(K) * 70, x: x + fd(K) * 24, duration: 140, ease: "Quad.easeIn", onComplete: () => A.sc.tweens.add({ targets: s, y: g + 30, alpha: 0, duration: 200, onComplete: () => s.destroy() }) });
        A.K.trect(x - 16, x + 40 * fd(K), g - 40, g + 4).forEach((t) => A.hit(t, big ? N.md : N.lt, { el: "earth", kb: 280, up: 140 }));
      } });
    },
    sp: {
      ph(A, K, c, ph) {
        if (ph !== 1) return;
        A.K.trect(K.p.cx - 120, K.p.cx + 120, K.p.body.y - 50, K.p.body.y + 4).filter((t) => Math.abs(tx(t) - fx(K)) > 20).slice(0, 5).forEach((t) => A.hand(tx(t), { t, m: N.lt, grab: 0.3, hold: 200, then: () => t.kind !== "boss" && ((t.body.vx = Math.sign(fx(K) - tx(t)) * 380), (t.body.vy = -200)) }));
      },
    },
  },
  "W08+M21": {
    n: "가시 돋은 대낫",
    d: "휘두를 때마다 낫날에 독침이 둘씩 돋아(최대 여덟), 두 번째 휘두르기에 날에 돋은 독침들이 원심력으로 앞으로 부채처럼 흩뿌려진다. 특수: 걸어 당기는 동안 낫날 전체에 독침이 가득 돋고, 내려 베는 순간 앞뒤로 넓게 쏟아진다",
    swing(A, K, C) {
      const S = U.stash(A, K, "th", { el: "poison", max: 8, life: 4, key: () => ART.thorn(A.sc), pos: (K, i, n) => { const q = onBlade(K, i, n); return { ...q, y: q.y - 4, rot: fwd(K, -PI / 2 + (i - n / 2) * 0.12) }; } });
      if (!U.lastHit(C, K)) return void S.add(2);
      S.add(2);
      S.take((s, x, y, i) => { s.destroy(); M.thorn(A, x, y, fwd(K, -0.4 + i * 0.1), { m: N.tick * 1.5, p: 1, life: 0.4 }); });
    },
    sp: {
      start(A, K) { U.stash(A, K, "th", { el: "poison", max: 8, life: 4, key: () => ART.thorn(A.sc), pos: (K, i, n) => { const q = onBlade(K, i, n); return { ...q, y: q.y - 4, rot: fwd(K, -PI / 2 + (i - n / 2) * 0.12) }; } }).add(8); },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        K.st.th?.take((s) => s.destroy());
        for (let i = 0; i < 14; i++) A.later((i % 7) * 20, () => M.thorn(A, K.p.cx, K.p.body.y - 26, (i < 7 ? fwd(K, -0.6 + (i % 7) * 0.18) : fwd(K, PI + 0.6 - (i % 7) * 0.18)), { m: N.lt, p: 2, speed: 460, life: 0.4 }));
      },
    },
  },
  "W08+M22": {
    n: "독안개 모는 대낫",
    d: "휘두른 낫의 바람이 독안개를 일으켜 앞으로 밀어 보내고, 안개는 둥실둥실 흘러가며 닿는 적을 중독시킨다(두 번째는 짙고 멀리). 특수: 낫을 크게 돌리는 동안 둘레의 독안개가 낫 끝으로 감겨 들고, 내려 베는 순간 짙은 독구름으로 뭉쳐 앞으로 천천히 밀려간다",
    strike(A, K, C) { const big = U.lastHit(C, K); U.every(K, "pc", 300) && drift(A, K.p.cx + fd(K) * 30, K.p.body.y - 20, fd(K) * (big ? 110 : 70), { r: big ? 26 : 18, dur: big ? 2.6 : 1.8, m: N.dot }); },
    sp: {
      tick(A, K, c) { if (c.ph === 1) for (let i = 0; i < 3; i++) { const a = rnd(0, PI * 2), x = K.p.cx + Math.cos(a) * 80, y = cy(K) + Math.sin(a) * 30; A.puff("smoke", x, y, 1, "poison"); } },
      ph(A, K, c, ph) { if (ph === 2) { drift(A, fx(K), K.p.body.y - 22, fd(K) * 50, { r: 44, dur: 4, m: N.dot * 1.5, st: { poison: 2 } }); A.puff("smoke", fx(K), K.p.body.y - 22, 16, "poison"); } },
    },
  },
  "W08+M23": {
    n: "썩은 대낫",
    d: "벤 적에게 파리 떼가 꼬여 살이 썩고, 낫을 휘두르면 썩은 적의 파리 떼가 낫바람을 타고 곁의 적에게 옮아 붙는다. 특수: 걸어 당긴 적들 위의 파리 떼를 낫이 한데 휘감아 큰 떼로 만들고, 내려 베는 순간 모인 적 모두에게 흩뿌린다",
    L: (A, t, C) => once(C, "r") && M.rot(A, t, { p: 0.15 }),
    strike(A, K) {
      const ts = A.K.trect(K.p.cx - 60, K.p.cx + 60, K.p.body.y - 50, K.p.body.y + 4);
      ts.filter((t) => t._wzRot > U.now()).slice(0, 2).forEach((a) => {
        const b = A.K.near(tx(a) + fd(K) * 30, ty(a), 80, 3).find((u) => u !== a && !(u._wzRot > U.now()));
        b && (flies(A, tx(a), ty(a), tx(b), ty(b)), A.later(280, () => M.rot(A, b, { p: 0.15 })));
      });
    },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1) near(A, K, 100).forEach((t) => flies(A, tx(t), ty(t), fx(K), K.p.body.y - 40, 6, 220));
        if (ph === 2) near(A, K, 70).forEach((t) => (flies(A, fx(K), K.p.body.y - 40, tx(t), ty(t), 10, 200), A.later(200, () => (M.rot(A, t, { p: 0.45 }), A.puff("drop", tx(t), ty(t), 8, "poison"), A.hit(t, N.md, { el: "poison" })))));
      },
    },
  },
  "W08+M24": {
    n: "독즙 긋는 대낫",
    d: "낫 끝이 땅을 긁고 지나간 자국에 독즙이 고여 줄지어 거품을 낸다(두 번째는 길게). 특수: 걸어 당기는 동안 양옆 독 늪이 낫에 쓸려 앞으로 끌려오고, 내려 베는 순간 모인 자리에 깊은 독 늪이 터지듯 번진다",
    strike(A, K, C) {
      const n = U.lastHit(C, K) ? 3 : 2;
      for (let i = 0; i < n; i++) A.later(i * 35, () => { const x = K.p.cx + fd(K) * (10 + i * 22), g = ground(A, x, K); A.puff("drop", x, g - 6, 3, "poison"); A.pool(x, 12, 2, { m: N.tick, el: "poison", fx: "bubble", st: { poison: 1 }, y: g - 4 }); });
    },
    sp: {
      start(A, K, c) { c._p = [-1, 1].map((d) => K.p.cx + d * 90); c._p.forEach((x) => A.pool(x, 22, 0.5, { m: 0, el: "poison", fx: "bubble", y: K.p.body.y - 4 })); },
      ph(A, K, c, ph) {
        if (ph === 1) (c._p ?? []).forEach((x0) => [0.66, 0.33].forEach((k, i) => A.later(i * 80, () => A.pool(fx(K) + (x0 - fx(K)) * k, 18, 0.5, { m: 0, el: "poison", fx: "bubble", y: K.p.body.y - 4 }))));
        if (ph === 2) { A.pool(fx(K), 50, 5, { m: N.dot * 1.2, el: "poison", fx: "bubble", slow: 1, st: { poison: 2 }, y: K.p.body.y - 4 }); U.burst(A.sc, "poison", 1, fx(K), K.p.body.y - 8); A.puff("drop", fx(K), K.p.body.y - 10, 12, "poison"); }
      },
    },
  },
  "W08+B04": {
    n: "주머니 거는 대낫",
    d: "두 번째 휘두르기에 낫 끝에 역병 주머니가 걸려 함께 휘둘리다가 앞으로 포물선을 그리며 날아가 터진다. 특수: 양옆에 놓인 주머니들이 낫에 걸려 머리 위 호를 따라 끌려오고, 내려 베는 순간 낫이 한꺼번에 찢어 독이 쏟아진다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const s = U.spr(A.sc, ART.sack(A.sc), 0, 0, { depth: 28 });
      drag(A, K, { ...SW, a1: -0.4, ms: 90 }, s, (x, y) => { s.destroy(); M.sack(A, x, y, fwd(K, -0.6), { speed: 300, m: N.md, r: 36, dur: 3 }); });
    },
    sp: {
      start(A, K, c) { c._s = [-1, 1].map((d) => { const x = K.p.cx + d * 80; return U.spr(A.sc, ART.sack(A.sc), x, ground(A, x, K) - 8, { depth: 27 }); }); },
      ph(A, K, c, ph) {
        if (ph === 1) (c._s ?? []).forEach((s, i) => A.sc.tweens.add({ targets: s, x: fx(K) + (i ? 6 : -6), y: K.p.body.y - 34, angle: 200, duration: 230, ease: "Sine.easeIn" }));
        if (ph === 2) { (c._s ?? []).forEach((s) => (A.puff("bubble", s.x, s.y, 6, "poison"), s.destroy())); c._s = []; M.sackBurst(A, fx(K), K.p.body.y - 24, { m: N.sp, r: 60, dur: 4 }); }
      },
      end(A, K, c) { (c._s ?? []).forEach((s) => s.destroy()); },
    },
  },
  "W08+M25": {
    n: "빛창 던지는 대낫",
    d: "휘두르는 낫 끝에 빛의 창이 걸려 날아가고(두 번째는 세 자루가 호를 따라 차례로 앞 땅에 꽂힘), 죽지 않는 것에게 두 배로 아프다. 특수: 머리 위 하늘에 빛의 창이 둥글게 늘어서고, 내려 베는 순간 낫이 그은 방향을 따라 모인 자리로 차례로 꽂힌다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) { const q = ap(K, RL(K), -0.8); return void M.lightLance(A, q.x, q.y, fwd(K, 0.1), { m: N.lt, speed: 560, life: 0.4 }); }
      [-0.9, -0.3, 0.3].forEach((a, i) => A.later(i * 40, () => { const q = ap(K, RL(K), a); M.lightLance(A, q.x, q.y, fwd(K, 0.6 + i * 0.15), { m: N.lt, speed: 600, life: 0.3 }); }));
    },
    sp: {
      start(A, K, c) { const key = ART.lightLance(A.sc); c._l = []; for (let i = 0; i < 6; i++) { const a = -PI + 0.3 + i * 0.5, x = K.p.cx + Math.cos(a) * 60, y = K.p.body.y - 110 + Math.sin(a) * 16, s = U.spr(A.sc, key, x, y, { depth: 28, rot: PI / 2, alpha: 0 }); A.sc.tweens.add({ targets: s, alpha: 1, duration: 120, delay: i * 25 }); c._l.push(s); } },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        const ls = (c._l ?? []).sort((a, b) => fd(K) * (a.x - b.x)); c._l = [];
        ls.forEach((s, i) => A.later(i * 45, () => { const x = s.x, y = s.y; s.destroy(); const X = fx(K) + fd(K) * (i - 2.5) * 12; M.lightLance(A, x, y, Math.atan2(K.p.body.y - 10 - y, X - x), { m: N.md, speed: 760, life: 0.3 }); }));
      },
      end(A, K, c) { (c._l ?? []).forEach((s) => s.destroy()); },
    },
  },
  "W08+M26": {
    n: "빛 거두는 대낫",
    d: "벤 적에게서 빛 알갱이가 떨어져 나와 낫날을 타고 손으로 흘러들어 체력을 채운다. 특수: 걸어 당긴 적들에게서 빛 이삭이 솟아오르고, 내려 베는 순간 낫이 한 번에 베어 거둬 빛이 터지며 크게 회복된다",
    L(A, t, C) { once(C, "m") && (A.flash(tx(t), ty(t), 10, "light", 140), M.motes(A, tx(t), ty(t), 2, N.heal * 0.6)); },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1) near(A, K, 100).forEach((t) => { A.puff("star", tx(t), t.body.y - t.body.h - 4, 4, "light"); A.rays(tx(t), t.body.y - t.body.h - 8, 14, "light", 5); });
        if (ph === 2) { A.slash(K.p.cx, cy(K) - 20, RP.r, fwd(K, RP.a0), fwd(K, RP.a1 - 0.6), "light", 10, 260); near(A, K, 70).forEach((t) => (A.flash(tx(t), ty(t) - 10, 16, "light", 220), A.hit(t, N.md, { el: "light", undead: 2 }), M.motes(A, tx(t), t.body.y - t.body.h, 3, N.heal))); }
      },
    },
  },
  "W08+M27": {
    n: "달빛 대낫",
    d: "휘두른 낫 궤적이 달빛처럼 하얗게 번쩍이고, 두 번째 휘두르기 끝의 섬광에 앞의 적이 멈칫한다. 특수: 뒤로 건 낫 끝에 초승달 빛이 맺혀 점점 밝아지고, 내려 베는 순간 크게 번쩍여 모인 적들이 눈이 먼다",
    strike(A, K, C) {
      U.arc(A, K, C, "light", { w: 5, dur: 260, r: RL(K) });
      if (U.lastHit(C, K)) { const q = ap(K, RL(K), SW.a1); A.later(100, () => { A.flash(q.x, q.y, 26, "light", 200), A.rays(q.x, q.y, 26, "light", 8); A.K.tin(q.x, q.y, 40).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0)); }); }
    },
    sp: {
      tick(A, K, c) { if (c.ph < 2 && U.every(K, "mn", 60)) { const q = c.ph === 0 ? back(K) : ap(K, HK.r, HK.a0 + (HK.a1 - HK.a0) * Math.min(1, (c.t - (c.t1 ?? c.t)) / 0.24)); A.slash(q.x, q.y, 10 + (c.t ?? 0) * 12, -1.2, 1.2, "light", 3, 120); } },
      ph(A, K, c, ph) { ph === 2 && A.flashAll({ x: fx(K), y: K.p.body.y - 20, r: 120, stun: 1.4, m: N.md }); },
    },
  },
  "W08+M28": {
    n: "심판 대낫",
    d: "낫 끝이 그은 땅을 따라 빛기둥이 뒤에서 앞으로 차례로 내리꽂힌다(두 번째는 다섯). 특수: 양옆 바깥에 선 빛기둥들이 낫에 끌리듯 안쪽으로 차례로 다가와, 내려 베는 순간 모인 자리에 굵은 기둥 하나로 겹쳐 내리꽂힌다",
    strike(A, K, C) {
      const n = U.lastHit(C, K) ? 5 : 3;
      for (let i = 0; i < n; i++) A.pillar(K.p.cx + fd(K) * (-24 + (i * (U.reach(K) + 30)) / (n - 1)), { m: N.tick * 2, delay: 60 + i * 40, w: 7, y: K.p.body.y, warn: 0 });
    },
    sp: {
      start(A, K) { for (const d of [-1, 1]) A.pillar(K.p.cx + d * 110, { m: N.lt, delay: 0, w: 9, y: K.p.body.y, warn: 0 }); },
      ph(A, K, c, ph) {
        if (ph === 1) for (const d of [-1, 1]) [0.75, 0.45].forEach((k, i) => A.pillar(fx(K) + d * 110 * k, { m: N.lt, delay: i * 90, w: 9, y: K.p.body.y, warn: 0 }));
        if (ph === 2) A.pillar(fx(K), { m: N.sp, delay: 0, w: 18, y: K.p.body.y, warn: 0 });
      },
    },
  },
  "W08+M29": {
    n: "그림자 베는 대낫",
    d: "두 번째 휘두르기가 벤 적의 그림자를 땅에서 베어 떼어 내고, 떨어진 그림자는 그림자 구로 뭉쳐 떠올라 다른 적을 쫓는다. 특수: 걸어 당긴 적들의 그림자가 낫 끝으로 빨려 들어 큰 그림자 구로 뭉치고, 내려 베는 순간 그것을 앞으로 날려 보낸다",
    L(A, t, C, K) {
      if (!U.lastHit(C, K) || !once(C, "sh")) return;
      const g = gy(t), s = A.img("vx_px", tx(t), g - 1, { tint: 0x140a20, life: 1 }).setScale(t.body.w, 2);
      A.sc.tweens.add({ targets: s, y: g - 20, scaleX: 6, scaleY: 6, alpha: 0.2, duration: 180, onComplete: () => { s.destroy(); M.shadowBall(A, tx(t), g - 20, -PI / 2, { s: 0, speed: 160, m: N.lt, home: 5 }); } });
    },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1) near(A, K, 100).forEach((t) => { const s = A.img("vx_px", tx(t), gy(t) - 1, { tint: 0x140a20, life: 1 }).setScale(t.body.w, 2); A.sc.tweens.add({ targets: s, x: fx(K), y: K.p.body.y - 30, scaleX: 3, scaleY: 3, duration: 220, onComplete: () => s.destroy() }); A.puff("wisp", tx(t), gy(t) - 2, 4, "dark"); });
        if (ph === 2) M.shadowBall(A, fx(K), K.p.body.y - 26, fwd(K, 0), { s: 3, speed: 170, life: 2.4, m: N.sp, home: 2.5 });
      },
    },
  },
  "W08+M30": {
    n: "넋 거두는 대낫",
    d: "벤 적의 넋이 몸에서 빠져나와 낫 끝에 걸려 끌려오다가 손으로 빨려 들어 체력을 채운다. 특수: 걸어 당긴 적들의 넋이 몸 밖으로 길게 뽑혀 나와 낫 끝에 매달리고, 내려 베는 순간 그 줄이 끊기며 적들은 휘청이고 넋은 모두 내게 들어온다",
    L(A, t, C, K) {
      if (!once(C, "s")) return;
      const q = ap(K, RL(K), 0.4), s = U.spr(A.sc, ART.soul(A.sc), tx(t), ty(t), { depth: 29 });
      A.sc.tweens.add({ targets: s, x: q.x, y: q.y, duration: 120, onComplete: () => { s.destroy(); M.souls(A, { body: { x: q.x, y: q.y + 4, h: 8 } }, 1, N.heal * 0.8); } });
    },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 1) return;
        const q = ap(K, HK.r, HK.a0 + (HK.a1 - HK.a0) * Math.min(1, (c.t - (c.t1 ?? c.t)) / 0.24));
        U.every(K, "sl", 50) && near(A, K, 110).forEach((t) => (A.bolt(tx(t), ty(t), q.x, q.y, "dark", 1, 60), A.puff("wisp", tx(t), ty(t), 1, "dark")));
      },
      ph(A, K, c, ph) { if (ph === 2) near(A, K, 70).forEach((t) => (A.hit(t, N.md, { el: "dark", stag: 0.6 }), A.puff("wisp", tx(t), ty(t), 6, "dark"), M.souls(A, t, 2, N.heal))); },
    },
  },
  "W08+M31": {
    n: "낙인 새기는 대낫",
    d: "벨 때마다 낫 끝이 적의 머리 위에 저주 낙인을 하나씩 새긴다(다섯 겹까지 · 겹마다 받는 피해 증가). 특수: 걸어 당긴 적들 머리 위로 커다란 저주 문양이 낫이 그은 호 모양으로 새겨지고, 내려 베는 순간 그 문양이 내리꽂혀 새겨진 낙인들을 함께 터뜨린다",
    L(A, t, C) { once(C, "b") && (A.slash(tx(t), t.body.y - t.body.h - 8, 8, -1.2, 1.2, "dark", 2, 160), M.brand(A, t, 1)); },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1) { c._g = A.img("vt_sigil", fx(K), K.p.body.y - 70, { el: "dark", shade: 1, alpha: 0.8, life: 2 }).setScale(1.6, 0.4); A.slash(K.p.cx, K.p.body.y - 60, 60, -PI + 0.3, -0.3, "dark", 4, 300); }
        if (ph === 2) {
          const s = c._g; c._g = null;
          s && A.sc.tweens.add({ targets: s, y: K.p.body.y - 4, duration: 120, ease: "Quad.easeIn", onComplete: () => { s.destroy(); U.burst(A.sc, "dark", 2, fx(K), K.p.body.y - 10); near(A, K, 70).forEach((t, i) => A.later(i * 40, () => M.brandPop(A, t, N.md) || (M.brand(A, t, 2), A.hit(t, N.md, { el: "dark" })))); } });
        }
      },
      end(A, K, c) { c._g?.destroy(); },
    },
  },
  "W08+M32": {
    n: "어둠손 대낫",
    d: "휘두른 낫 끝이 지나간 땅을 따라 그림자 손들이 뒤에서 앞으로 솟아 그 자리의 적을 잠깐 붙잡는다. 특수: 모인 자리에 어둠의 점이 생겨 둘레를 빨아들이고, 그 둘레 땅에서 그림자 손들이 솟아 붙잡았다가 다 모이면 터진다",
    strike(A, K, C) {
      const n = U.lastHit(C, K) ? 3 : 2;
      for (let i = 0; i < n; i++) A.later(i * 45, () => {
        const x = K.p.cx + fd(K) * (-10 + (i * U.reach(K)) / Math.max(1, n - 1)), g = ground(A, x, K), t = A.K.trect(x - 14, x + 14, g - 40, g + 4)[0];
        if (t && !(t._wzSh > U.now())) return void ((t._wzSh = U.now() + 1200), M.shadowHand(A, t, { m: N.tick, hold: 0.3 }));
        const s = U.spr(A.sc, ART.shadowHand(A.sc), x, g + 22, { depth: 24, origin: [0.5, 1] }); A.sc.tweens.add({ targets: s, y: g + 6, duration: 120, yoyo: !0, hold: 160, onComplete: () => s.destroy() }); A.puff("wisp", x, g - 2, 3, "dark");
      });
    },
    sp: {
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        A.vortex(fx(K), K.p.body.y - 20, { r: 130, dur: 1.2, m: N.tick, every: 0.35, force: 1000, boom: 50, bm: N.sp });
        A.K.trect(fx(K) - 110, fx(K) + 110, K.p.body.y - 50, K.p.body.y + 4).slice(0, 4).forEach((t, i) => A.later(i * 60, () => M.shadowHand(A, t, { m: N.tick, hold: 0.5, pullTo: fx(K) })));
      },
    },
  },
};
