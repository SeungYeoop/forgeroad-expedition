// 무기+마법 조합책: 대검(W02) 줄 — 2연 내려치기 · 특수 「충전 강타」(누르는 동안 날을 치켜들어 모으고, 떼면 내려쳐 앞으로 땅을 가름)
//   대검 = 넓은 날에 마법을 얹어 모은 만큼 키우고, 내려쳐 갈라진 땅이 그 마법이 된다 (설계표 docs/plan/wm-design.md)
//   특수 단계: ph 0 모으기(c.ch 초, 최대 1.2) → 1 → 2 내려침(앞으로 금: x0 + dir·(14 + i·22), i < 2 + 5u)
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const u = (c) => Math.min(1, (c.ch ?? 0) / 1.2);
const lv = (c) => Math.min(3, Math.floor(u(c) * 3.2)); // 모은 정도 → 그림 단계 0~3
const over = (K) => ({ x: K.p.cx - fd(K) * 8, y: K.p.body.y - 60 }); // 치켜든 날 위
const slamX = (K, k = 0.85) => K.p.cx + fd(K) * U.reach(K) * k; // 좌클릭 내려친 자리
// 갈라진 금 자리들 (specials.js chargeSlam과 같은 간격)
const cracks = (K, c) => { const n = 2 + Math.round(5 * u(c)), x0 = K.p.cx + fd(K) * 26, out = []; for (let i = 0; i < n; i++) out.push(x0 + fd(K) * (14 + i * 22)); return out; };
// 모으는 동안 날 위 물체를 키움 (그림 단계 = 모은 정도)
const grow = (A, K, c, el, key) => { const H = U.held(A, K, "ch", { el, at: over, key, bob: 0 }); H.set(lv(c)); return H; };
const dropHeld = (K) => K.st.ch?.drop();
const slam = (ph) => ph === 2;

// 땅을 통통 튀며 나아가는 물체
function bounce(A, o) {
  let n = 0;
  return U.fly(A, { ...o, terrain: !1, grav: o.grav ?? 900,
    tick: (P) => {
      const g = A.gy(P.x, P.y - 6);
      if (P.y > g - P.r && P.vy > 0) (P.y = g - P.r), (P.vy = -Math.max(180, P.vy * 0.62)), n++, A.puff(o.dust ?? "smoke", P.x, g, 3, o.el), o.land?.(P, g, n);
      if (n > (o.hops ?? 3) || A.sc.collider?.solidAtPx?.(P.x + Math.sign(P.vx) * 10, P.y - 2)) P.kill("hop");
    } });
}
// 땅을 굴러가는 물체 (바위 · 구슬)
function roll(A, o) {
  return U.fly(A, { ...o, terrain: !1, grav: 0, vy: 0,
    tick: (P, dt) => {
      const g = A.gy(P.x, P.y);
      P.y = g - P.r;
      if (A.sc.collider?.solidAtPx?.(P.x + Math.sign(P.vx) * (P.r + 2), P.y)) return P.kill("wall");
      Math.random() < 0.4 && A.puff("smoke", P.x - Math.sign(P.vx) * P.r, g, 1, o.el);
      o.tick2?.(P, dt);
    } });
}

export const W02 = {
  "W02+M01": {
    n: "화구 튕기는 대검",
    d: "두 번째 내려치기가 땅을 치면 화염구가 튀어 올라 앞으로 통통 튀며 굴러간다 — 튈 때마다 땅에 불꽃이 인다. 특수: 치켜든 날 위에 화염구가 모은 만큼 부풀고, 내려치면 땅에 짓눌러 갈라진 금이 용암 줄이 되어 탄다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const x = slamX(K);
      bounce(A, { key: U.orbKey(A.sc, "fire", 1), x, y: K.p.body.y - 12, vx: fd(K) * 190, vy: -320, r: 7, life: 2, m: N.lt, el: "fire", pierce: 9, cd: 0.4, trail: "fire",
        land: (P, g) => A.area(P.x, g - 8, 20, N.lt, { el: "fire", st: { burn: 1 } }), end: (px, py) => M.pop(A, "fire", px, py, 1, N.md) });
    },
    sp: {
      tick(A, K, c) { c.ph === 0 && grow(A, K, c, "fire"); },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const H = K.st.ch, s = H ? H.lvl : lv(c);
        dropHeld(K);
        U.burst(A.sc, "fire", Math.min(2, s), K.p.cx + fd(K) * 30, K.p.body.y - 10);
        cracks(K, c).forEach((x, i) => A.later(i * 50, () => (A.pool(x, 14, 2.5 + s * 0.5, { m: N.dot, st: { burn: 1 }, y: K.p.body.y - 4 }), A.area(x, A.gy(x, K.p.body.y - 8) - 10, 18, N.lt + s * 0.1, { el: "fire", st: { burn: 1 } }))));
      },
      end: (A, K) => dropHeld(K),
    },
  },
  "W02+M02": {
    n: "화륜 대검",
    d: "내려친 자리에서 불꽃 고리가 땅을 굴러 나간다. 특수: 모으는 동안 날 둘레에 불꽃 고리가 하나씩 늘어나 돌고, 내려치면 고리들이 양쪽으로 굴러 퍼진다",
    strike(A, K, C) { M.rollRing(A, slamX(K), K.p.body.y, fd(K), { m: N.tick * 1.5, dur: U.lastHit(C, K) ? 1.6 : 0.9, speed: 170 }); },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 0) return;
        const n = 1 + Math.floor(u(c) * 3.2);
        c._rings ??= [];
        while (c._rings.length < n) { const k = c._rings.length; c._rings.push(M.flameRing(A, () => ({ x: over(K).x, y: over(K).y + 16 - k * 6 }), { n: 6, R: 12 + k * 5, dur: 3, m: N.tick, spd: 8 - k })); A.snd("magic", 0.4); }
      },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const n = (c._rings ?? []).length || 1;
        (c._rings ?? []).forEach((e) => e && (e.t = 0));
        c._rings = [];
        for (let i = 0; i < n; i++) for (const d of [-1, 1]) A.later(i * 120, () => M.rollRing(A, K.p.cx + d * 20, K.p.body.y, d, { m: N.tick * 2, dur: 2, speed: 150 + i * 30, R: 16 + i * 2 }));
      },
      end(A, K, c) { (c._rings ?? []).forEach((e) => e && (e.t = 0)); },
    },
  },
  "W02+M03": {
    n: "횃불 대검",
    d: "날이 횃불이 된다 — 내려친 궤적 아래로 불길이 쏟아져 앞의 땅을 핥는다. 특수: 치켜든 날이 하늘로 불기둥을 뿜고, 내려치면 불길이 갈라진 금을 따라 앞으로 길게 흘러간다",
    strike(A, K, C) { const x = slamX(K, 0.6); M.flame(A, () => ({ x, y: K.p.body.y - 8 }), ang0(K, 0.12), { n: U.lastHit(C, K) ? 6 : 3, dur: 0.25, len: U.lastHit(C, K) ? 80 : 50, m: N.tick }); },
    sp: {
      tick(A, K, c) { if (c.ph === 0 && U.every(K, "up", 110)) M.flame(A, () => over(K), -PI / 2 + rnd(-0.1, 0.1), { n: 2, dur: 0.1, len: 40 + u(c) * 50, m: N.tick }); },
      ph(A, K, c, ph) { if (slam(ph)) { const L = cracks(K, c); M.flame(A, () => ({ x: K.p.cx + fd(K) * 20, y: K.p.body.y - 6 }), ang0(K, 0.04), { n: 14, dur: 0.9, len: 30 + L.length * 22, m: N.tick * 1.5 }); L.forEach((x) => A.pool(x, 12, 2, { m: N.dot, st: { burn: 1 }, y: K.p.body.y - 4 })); } },
    },
  },
  "W02+M04": {
    n: "운석 부르는 대검",
    d: "두 번째 내려치기를 따라 하늘에서 작은 운석이 날 앞에 떨어진다. 특수: 모은 만큼 앞 땅의 운석 표적이 커지고, 내려치는 순간 큰 운석이 하늘에서 내리꽂힌다 — 가득 모으면 운석 셋",
    strike(A, K, C) { U.lastHit(C, K) && M.meteor(A, slamX(K, 1.1), { s: 0, m: N.md, dx: -fd(K) * 70, h: 180, speed: 700, poolT: 1 }); },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 0) return;
        const x = K.p.cx + fd(K) * 70, g = A.gy(x, K.p.body.y - 10);
        c._mk ??= A.img("vt_sigil", x, g, { tint: 0xff8a24, depth: 9, alpha: 0.5, life: 4 });
        c._mk.setPosition(x, g).setScale(0.5 + u(c) * 0.9, 0.12 + u(c) * 0.15);
        Math.random() < 0.3 && A.puff("ember", x + rnd(-20, 20), g - 4, 1, "fire");
      },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        c._mk?.destroy(), (c._mk = null);
        const x = K.p.cx + fd(K) * 70, s = lv(c) >= 2 ? 2 : 1;
        M.meteor(A, x, { s, m: N.sp + u(c) * 0.6, r: 40 + u(c) * 20, dx: -fd(K) * 140, speed: 760 });
        u(c) >= 0.95 && [-1, 1].forEach((k, i) => M.meteor(A, x + fd(K) * k * 50, { s: 1, m: N.md, delay: 160 + i * 140, dx: -fd(K) * 120 }));
      },
      end(A, K, c) { c._mk?.destroy(); },
    },
  },
  "W02+B05": {
    n: "심장 짓이기는 대검",
    d: "두 번째 내려치기가 땅에 작은 불꽃 심장을 박아 넣고, 심장이 두 번 고동치며 불 파동을 낸다. 특수: 날의 넓은 면에 심장이 얹혀 모은 만큼 커지고 빨리 뛰며, 내려치면 짓눌려 양쪽으로 불 파도가 땅을 타고 달린다",
    strike(A, K, C) { U.lastHit(C, K) && M.heart(A, K, slamX(K), K.p.body.y - 10, { s: 0, n: 2, every: 0.4, m: N.lt, R: 30 }); },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 0) return;
        const H = U.held(A, K, "ch", { el: "fire", at: over, key: (l) => ART.heart(A.sc, Math.min(2, l)), bob: 0 });
        H.set(Math.min(2, Math.floor(u(c) * 2.5)));
        U.every(K, "bt", 520 - u(c) * 300) && (A.sc.tweens.add({ targets: H.s, scale: 1.25, duration: 60, yoyo: !0 }), A.puff("ember", H.x, H.y, 4, "fire"), A.snd("thud", 0.3));
      },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        dropHeld(K);
        const x = K.p.cx + fd(K) * 26, g = K.p.body.y;
        U.burst(A.sc, "fire", 2, x, g - 14), A.boom(x, g - 10, 36, N.md, { el: "fire", st: { burn: 1 } });
        for (const d of [-1, 1]) for (let i = 0; i < 6; i++) A.later(i * 60, () => { const xx = x + d * (16 + i * 20), gg = A.gy(xx, g - 10); A.puff("flame", xx, gg - 6, 5, "fire"), A.flash(xx, gg - 10, 16, "fire", 160); A.K.trect(xx - 12, xx + 12, gg - 34, gg + 4).forEach((t) => A.hit(t, N.md * (0.6 + u(c)), { el: "fire", st: { burn: 1 }, up: 160, kb: 60, dir: d })); });
      },
      end: (A, K) => dropHeld(K),
    },
  },
  "W02+M05": {
    n: "빙창 솟는 대검",
    d: "내려친 자리 땅에서 얼음 창들이 비스듬히 앞으로 솟구쳐 날아간다. 특수: 모으는 동안 머리 위에 얼음 창이 부채꼴로 늘어나고, 내려치면 그 창들이 갈라진 금을 따라 차례로 내리꽂힌다",
    strike(A, K, C) {
      const x = slamX(K), g = K.p.body.y, n = U.lastHit(C, K) ? 3 : 1;
      for (let i = 0; i < n; i++) M.iceLance(A, x + fd(K) * i * 6, g - 4, -PI / 2 + fd(K) * (0.9 - i * 0.25), { m: N.lt, speed: 420, life: 0.45, pierce: 2 });
      A.puff("shard", x, g - 4, 5, "ice");
    },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 0) return;
        const n = 1 + Math.floor(u(c) * 5.5);
        c._ls ??= [];
        while (c._ls.length < n) { const s = U.spr(A.sc, ART.iceLance(A.sc), 0, 0, { depth: 27 }); c._ls.push(s); A.puff("shard", over(K).x, over(K).y, 3, "ice"), A.snd("ice", 0.3); }
        c._ls.forEach((s, i) => { const a = -PI / 2 + (i - (c._ls.length - 1) / 2) * 0.3, q = over(K); s.setPosition(q.x + Math.cos(a) * 22, q.y + 10 + Math.sin(a) * 22).setRotation(a); });
      },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const xs = cracks(K, c);
        (c._ls ?? []).forEach((s, i) => { const x = xs[Math.min(xs.length - 1, i)] + rnd(-4, 4); s.destroy(); A.later(60 + i * 70, () => M.iceLance(A, x - fd(K) * 20, K.p.body.y - 110, PI / 2 - fd(K) * 0.18, { m: N.md, speed: 640, life: 0.5, pierce: 3, end: (px, py) => U.burst(A.sc, "ice", 0, px, py) })); });
        c._ls = [];
      },
      end(A, K, c) { (c._ls ?? []).forEach((s) => s.destroy()); },
    },
  },
  "W02+M06": {
    n: "서리 땅 대검",
    d: "내려친 자리에서 서리 고리가 땅을 따라 납작하게 번져 둘레 적을 굼뜨게 한다. 특수: 모으는 동안 날에 서리 껍질이 자라고, 내려치면 갈라진 금이 얼어붙으며 양쪽으로 서리 파도가 달린다",
    strike(A, K, C) {
      const x = slamX(K), g = K.p.body.y;
      A.nova(x, g - 6, U.lastHit(C, K) ? 46 : 28, N.tick, { el: "ice", snd: 0, dur: 300 }).forEach((t) => U.chill(t, 0.4, 1.8));
      A.puff("shard", x, g - 3, 4, "ice");
    },
    sp: {
      tick(A, K, c) { c.ph === 0 && U.every(K, "fr", 90) && (A.puff("shard", over(K).x + rnd(-8, 8), over(K).y + rnd(0, 30), 1 + lv(c), "ice"), A.puff("mist", over(K).x, over(K).y + 16, 1, "ice")); },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const g = K.p.body.y;
        cracks(K, c).forEach((x, i) => A.later(i * 40, () => A.spikeAt(x, A.gy(x, g - 10), 10 + (i % 2) * 5, !0)));
        for (const d of [-1, 1]) M.frostWave(A, K.p.cx + d * 14, g, d, { n: 4 + lv(c) * 2, m: N.lt, gap: 18 });
      },
    },
  },
  "W02+M07": {
    n: "빙벽 넘어뜨리는 대검",
    d: "두 번째 내려치기가 앞에 빙벽을 세운다(적과 투사체를 막음). 그 빙벽을 내려치면 앞으로 쿵 넘어져 밑에 깔린 적을 짓누르고 부서진다. 특수: 갈라진 금을 따라 빙벽이 줄지어 솟는다 — 모은 만큼 많이",
    strike(A, K, C) {
      if (!U.lastHit(C, K) || (K.st.props ?? []).some((P) => !P.dead && P.o.kind === "iw")) return;
      const P = M.iceWall(A, K, slamX(K, 1.2), K.p.body.y, { life: 5, rise: N.lt, strike: (A2, K2, P, dir) => topple(A2, P, dir) });
      P.o.kind = "iw";
    },
    sp: {
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const xs = cracks(K, c).filter((x, i) => i % 2 === 1 || i === 0);
        xs.forEach((x, i) => A.later(i * 80, () => M.iceWall(A, K, x, K.p.body.y, { life: 3.5, rise: N.md, cap: 8, sy: 0.8 + i * 0.1, strike: (A2, K2, P, dir) => topple(A2, P, dir) })));
      },
    },
  },
  "W02+M08": {
    n: "서리 구슬 튕기는 대검",
    d: "내려친 땅에서 서리 구슬이 튀어나와 앞으로 통통 튀며 둘레를 얼린다. 특수: 치켜든 날 위에 큰 서리 구슬이 자라고, 내려쳐 깨뜨리면 작은 구슬 다섯이 사방으로 흩어져 튄다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      bounce(A, { key: U.orbKey(A.sc, "ice", 1), x: slamX(K), y: K.p.body.y - 12, vx: fd(K) * 150, vy: -300, r: 7, life: 2.2, m: N.lt, el: "ice", pierce: 9, cd: 0.5, dust: "shard",
        land: (P, g) => A.nova(P.x, g - 8, 26, N.tick, { el: "ice", snd: 0, dur: 220 }).forEach((t) => U.chill(t, 0.4, 1.6)) });
    },
    sp: {
      tick(A, K, c) { c.ph === 0 && grow(A, K, c, "ice"); },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const s = K.st.ch?.lvl ?? lv(c), x = K.p.cx + fd(K) * 26, g = K.p.body.y;
        dropHeld(K);
        U.burst(A.sc, "ice", 2, x, g - 14), A.nova(x, g - 10, 40 + s * 10, N.md, { el: "ice" }).forEach((t) => U.chill(t, 0.5, 2));
        for (let i = 0; i < 2 + s; i++) { const a = -PI / 2 + (i - (1 + s) / 2) * 0.5; bounce(A, { key: U.orbKey(A.sc, "ice", 0), x, y: g - 16, vx: Math.cos(a) * 200, vy: Math.sin(a) * 320 - 80, r: 5, life: 2, m: N.lt, el: "ice", pierce: 9, cd: 0.5, hops: 2, dust: "shard", end: (px, py) => M.pop(A, "ice", px, py, 0, N.lt) }); }
      },
      end: (A, K) => dropHeld(K),
    },
  },
  "W02+M09": {
    n: "땅번개 대검",
    d: "내려친 날에서 번개가 땅바닥을 타고 앞으로 곧게 달려 그 위의 적을 지진다. 특수: 모으는 동안 날에 번개가 엉겨 붙고, 내려치면 앞쪽 위로 번개 화살이 부채꼴로 뻗는다(모은 만큼 많이)",
    strike(A, K, C) { const x = slamX(K, 0.7), g = K.p.body.y; M.zapLine(A, x, g - 5, ang0(K, 0), { len: U.lastHit(C, K) ? 170 : 100, m: N.lt, w: 2 }); A.puff("spark", x, g - 3, 5, "lightning"); },
    sp: {
      tick(A, K, c) { if (c.ph === 0 && U.every(K, "z", 90)) { const q = over(K); A.bolt(q.x + rnd(-10, 10), q.y + rnd(-6, 30), q.x + rnd(-10, 10), q.y + rnd(-6, 30), "lightning", 1, 90); } },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const n = 3 + lv(c), x = K.p.cx + fd(K) * 26, g = K.p.body.y - 6;
        for (let i = 0; i < n; i++) A.later(i * 30, () => M.zapLine(A, x, g, ang0(K, 0) - fd(K) * (0.05 + (i / Math.max(1, n - 1)) * 0.9), { len: 170, m: N.md, w: 3 }));
        U.burst(A.sc, "lightning", 1, x, g);
      },
    },
  },
  "W02+M10": {
    n: "피뢰 대검",
    d: "두 번째 내려치기가 닿은 자리로 하늘에서 벼락이 떨어진다. 특수: 치켜든 날이 피뢰침이 된다 — 모으는 동안 벼락이 날에 계속 떨어지고, 내려치면 갈라진 금 위로 벼락이 차례로 내리꽂힌다",
    strike(A, K, C) { U.lastHit(C, K) && M.thunder(A, slamX(K), { m: N.md, delay: 60, y: K.p.body.y }); },
    sp: {
      tick(A, K, c) { if (c.ph === 0 && U.every(K, "lb", 300)) { const q = over(K); A.bolt(q.x + rnd(-8, 8), q.y - 160, q.x, q.y, "lightning", 3, 180), A.puff("spark", q.x, q.y, 6, "lightning"), A.snd("lightning", 0.4), (c._nb = (c._nb ?? 0) + 1); } },
      ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).filter((x, i) => i % 2 === 0).forEach((x, i) => M.thunder(A, x, { m: N.md + (c._nb ?? 0) * 0.04, delay: 60 + i * 90, y: K.p.body.y })); },
    },
  },
  "W02+M11": {
    n: "전도 대검",
    d: "두 번째 내려치기에 땅이 전기를 머금어, 둘레 땅을 딛고 선 적들이 내려친 자리와 번개로 이어져 함께 지져진다. 특수: 갈라진 금을 타고 번개가 달리며 금 위의 적을 차례로 꿰어 튄다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const x = slamX(K), g = K.p.body.y;
      A.puff("spark", x, g - 2, 8, "lightning");
      A.K.near(x, g - 12, 110, 4).filter((t) => Math.abs(gy(t) - g) < 14).forEach((t, i) => A.later(i * 50, () => (A.bolt(x, g - 2, tx(t), gy(t) - 4, "lightning", 2, 160), A.hit(t, N.lt, { el: "lightning", kb: 20 }))));
    },
    sp: {
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const xs = cracks(K, c), g = K.p.body.y, x1 = xs[xs.length - 1];
        let px = K.p.cx + fd(K) * 26, py = g - 4;
        const ts = A.K.trect(Math.min(px, x1) - 10, Math.max(px, x1) + 10, g - 70, g + 6).sort((a, b) => Math.abs(tx(a) - px) - Math.abs(tx(b) - px));
        ts.forEach((t, i) => A.later(i * 80, () => { A.bolt(px, py, tx(t), ty(t), "lightning", 3, 200), A.hit(t, N.md, { el: "lightning", st: { stun: 0.3 } }), U.burst(A.sc, "lightning", 0, tx(t), ty(t)); px = tx(t), py = ty(t); }));
        A.bolt(px, py, x1, g - 2, "lightning", 2, 260);
      },
    },
  },
  "W02+M12": {
    n: "뇌구 굴리는 대검",
    d: "두 번째 내려치기가 번개 구슬을 땅으로 쳐 굴려 보낸다 — 구르며 곁의 적에게 번개를 튀긴다. 특수: 날 위에 번개 구슬이 모은 만큼 커지고, 내려치면 땅에 박혀 큰 번개 구슬이 되어 둘레를 지진다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      roll(A, { key: U.orbKey(A.sc, "lightning", 1), x: slamX(K), y: K.p.body.y - 8, vx: fd(K) * 170, r: 8, life: 1.6, m: N.lt, el: "lightning", pierce: 9, cd: 0.4, spinV: fd(K) * 8,
        tick2: (P) => { if (U.every(K, "rz", 260)) { const t = U.nearFoe(A, P.x, P.y, 70); t && (A.bolt(P.x, P.y, tx(t), ty(t), "lightning", 1, 120), A.hit(t, N.tick, { el: "lightning", kb: 20 })); } },
        end: (px, py) => M.pop(A, "lightning", px, py, 1, N.lt) });
    },
    sp: {
      tick(A, K, c) { c.ph === 0 && grow(A, K, c, "lightning"); },
      ph(A, K, c, ph) { if (!slam(ph)) return; const s = Math.max(1, K.st.ch?.lvl ?? lv(c)); dropHeld(K); M.sparkOrb(A, K.p.cx + fd(K) * 34, K.p.body.y - 18, { s, dur: 1.5 + s * 0.5, every: 0.25, m: N.lt, r: 70 + s * 20, n: 1 + s }); },
      end: (A, K) => dropHeld(K),
    },
  },
  "W02+M13": {
    n: "풍인 대검",
    d: "내려칠 때마다 세로로 선 큰 바람 칼날이 땅을 따라 미끄러져 나아가며 벤다. 특수: 모은 만큼 커진 바람 칼날이 갈라진 금을 따라 길게 날아간다",
    strike(A, K, C) { const x = slamX(K, 0.6), g = K.p.body.y; const P = M.windBlade(A, x, g - 20, ang0(K, 0), { m: N.lt, speed: 300, life: U.lastHit(C, K) ? 0.7 : 0.45, scale: 1.4 }); P.s.setRotation(fd(K) > 0 ? -0.1 : PI + 0.1); P.o.face = !1; },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const s = 1.4 + u(c) * 1.4, P = M.windBlade(A, K.p.cx + fd(K) * 20, K.p.body.y - 22 - u(c) * 10, ang0(K, 0), { m: N.sp, speed: 360, life: 0.5 + u(c) * 0.5, scale: s }); P.r = 12 + u(c) * 14; } },
  },
  "W02+M14": {
    n: "흙회오리 대검",
    d: "두 번째 내려치기의 바람이 양옆으로 작은 흙 회오리 둘을 일으켜 밖으로 밀고 나간다. 특수: 모으는 동안 몸 둘레에 회오리가 감겨 돌고, 내려치면 큰 회오리가 되어 앞으로 나아가며 적을 휘말아 간다",
    strike(A, K, C) { if (U.lastHit(C, K)) for (const d of [-1, 1]) A.tornado(K.p.cx + d * 24, { dir: d, vx: 120, dur: 0.8, scale: 0.5, m: N.tick, force: 500, lift: -60, fx: "rock", fxEl: "earth" }); },
    sp: {
      tick(A, K, c) { c.ph === 0 && U.every(K, "sp", 90) && (A.spiral(K.p.cx, K.p.body.y - 24, 18 + u(c) * 20, "wind"), A.puff("leaf", K.p.cx + rnd(-24, 24), K.p.body.y - rnd(0, 40), 1, "wind")); },
      ph(A, K, c, ph) { slam(ph) && A.tornado(K.p.cx + fd(K) * 26, { vx: 130, dur: 1.4 + u(c), scale: 0.8 + u(c) * 0.5, m: N.dot * 2, force: 1100, lift: -160 }); },
    },
  },
  "W02+M15": {
    n: "바람 누르는 대검",
    d: "넓은 날이 부채처럼 바람을 내리쳐, 앞의 적이 바람에 짓눌려 땅에 붙은 채 굼떠진다. 특수: 내려치는 충격이 양쪽으로 큰 돌풍이 되어 적과 날아오던 투사체를 멀리 날려 버린다(모은 만큼 세게)",
    strike(A, K, C) {
      const x = slamX(K, 0.5), g = K.p.body.y;
      for (let i = 0; i < 10; i++) { const s = A.img("vx_px", x + rnd(-6, 40) * fd(K), g - 60 - rnd(0, 20), { el: "wind", shade: i % 2 ? 1 : 2, life: 2 }).setOrigin(0.5, 0).setScale(0.5, Math.round(rnd(4, 9))); A.sc.tweens.add({ targets: s, y: g - 10, alpha: 0, duration: rnd(160, 260), onComplete: () => s.destroy() }); }
      A.puff("leaf", x + fd(K) * 20, g - 4, U.lastHit(C, K) ? 6 : 3, "wind");
      A.K.trect(K.p.cx, K.p.cx + fd(K) * (U.reach(K) + 20), g - 60, g + 4).forEach((t) => (A.hit(t, N.tick, { el: "wind", kb: 0, up: -200 }), U.chill(t, 0.45, 1.2)));
    },
    sp: { ph(A, K, c, ph) { if (slam(ph)) for (const d of [-1, 1]) A.gust({ x: K.p.cx, y: K.p.body.y - 12, dir: d, w: 120 + u(c) * 100, m: N.md, kb: 500 + u(c) * 400, up: 160 }); } },
  },
  "W02+M16": {
    n: "솟바람 대검",
    d: "두 번째 내려치기 자리에서 바람 기둥이 솟아 그 위의 적을 띄운다. 특수: 갈라진 금을 따라 바람 기둥이 차례로 솟아, 금 위의 적을 모두 띄워 올린다",
    strike(A, K, C) { U.lastHit(C, K) && A.updraft({ x: slamX(K), gy: K.p.body.y, self: 0, m: N.lt, up: 440, r: 30 }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).filter((x, i) => i % 2 === 0).forEach((x, i) => A.later(i * 70, () => A.updraft({ x, gy: K.p.body.y, self: 0, m: N.md, up: 520, r: 28 }))); } },
  },
  "W02+M17": {
    n: "바위 굴리는 대검",
    d: "두 번째 내려치기가 앞의 땅에서 바위를 퍼 올린다. 그 바위를 내려치면 땅을 굴러가며 적을 깔아뭉갠다. 특수: 머리 위 날에 큰 바위가 들러붙어 모은 만큼 커지고, 내려치면 바위를 앞으로 내던져 굴린다",
    strike(A, K, C) {
      if (!U.lastHit(C, K) || (K.st.props ?? []).some((P) => !P.dead)) return;
      const x = slamX(K, 1.2);
      A.puff("rock", x, K.p.body.y, 8, "earth"), A.shake(2);
      M.boulder(A, K, x, K.p.body.y, { life: 5, strike: (A2, K2, P, dir) => (P.kill("bat"), rollRock(A2, P.x, P.y - 11, dir, 1)) });
    },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const H = U.held(A, K, "ch", { el: "earth", at: over, key: () => ART.boulder(A.sc), bob: 0 }); H.s.setScale(0.7 + u(c) * 0.9); U.every(K, "rk", 200) && A.puff("rock", H.x + rnd(-10, 10), H.y + 10, 1, "earth"); } },
      ph(A, K, c, ph) { if (!slam(ph)) return; dropHeld(K); A.shake(4); rollRock(A, K.p.cx + fd(K) * 30, K.p.body.y - 16, fd(K), 0.7 + u(c) * 0.9, N.sp); },
      end: (A, K) => dropHeld(K),
    },
  },
  "W02+M18": {
    n: "가시밭 대검",
    d: "내려친 자리 둘레로 돌가시가 둥글게 솟는다. 특수: 갈라진 금 자리마다 큰 돌가시가 차례로 솟아 금 위의 적을 꿰뚫는다",
    strike(A, K, C) { const x = slamX(K); U.lastHit(C, K) ? A.spikeRing(x, 26, 5, { m: N.lt, s: 0.9 }) : A.spikes(x, fd(K), 1, { m: N.lt, s: 0.8, step: 0 }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).forEach((x, i) => A.later(i * 50, () => A.spikes(x, fd(K), 1, { m: N.md, s: 1.3 + u(c) * 0.4, step: 0 }))); } },
  },
  "W02+M19": {
    n: "지진 대검",
    d: "두 번째 내려치기에 땅이 양쪽으로 짧게 갈라지며 그 위의 적이 튀어 오른다. 특수: 모은 만큼 땅 전체가 크게 흔들려 화면 안 땅 위의 적이 모두 튀어 오른다",
    strike(A, K, C) { if (U.lastHit(C, K)) for (const d of [-1, 1]) M.fissure(A, slamX(K), K.p.body.y, d, { n: 3, m: N.lt, gap: 18, shake: 3 }); },
    sp: { ph(A, K, c, ph) { slam(ph) && A.quake({ m: N.md + u(c) * 0.5, shake: 6 + u(c) * 8 }); } },
  },
  "W02+M20": {
    n: "돌손뼉 대검",
    d: "두 번째 내려치기에 땅에서 돌손이 솟아 앞의 적을 손바닥으로 후려쳐 날린다. 특수: 내려친 자리 양옆에서 큰 돌손 둘이 솟아, 앞에서 손뼉을 마주쳐 그 사이 적을 짓누른다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const x = slamX(K), g = A.gy(x, K.p.body.y - 10), h = A.img("vt_hand", x - fd(K) * 10, g + 30, { tint: 0x8a7a64, depth: 24, origin: [0.5, 1], life: 3 }).setFlipX(fd(K) < 0);
      A.sc.tweens.add({ targets: h, y: g + 4, duration: 120, ease: "Back.easeOut", onComplete: () => { A.sc.tweens.add({ targets: h, angle: fd(K) * 50, duration: 90, yoyo: !0, onComplete: () => A.sc.tweens.add({ targets: h, y: g + 34, duration: 160, onComplete: () => h.destroy() }) }); A.K.trect(x - 10, x + fd(K) * 40, g - 40, g + 4).forEach((t) => A.hit(t, N.md, { el: "earth", kb: 420, up: 160, dir: fd(K) })); A.snd("punch", 0.8); } });
      A.puff("rock", x, g, 6, "earth");
    },
    sp: {
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const x = K.p.cx + fd(K) * 60, g = A.gy(x, K.p.body.y - 10), s = 1.1 + u(c) * 0.6;
        for (const d of [-1, 1]) {
          const h = A.img("vt_hand", x + d * 50, g + 40, { tint: 0x8a7a64, depth: 24, origin: [0.5, 1], life: 3 }).setScale(s).setFlipX(d > 0);
          A.puff("rock", x + d * 50, g, 8, "earth");
          A.sc.tweens.add({ targets: h, y: g + 6, duration: 140, ease: "Back.easeOut", onComplete: () => A.sc.tweens.add({ targets: h, x: x + d * 12, angle: -d * 18, duration: 120, ease: "Quad.easeIn", onComplete: () => A.sc.tweens.add({ targets: h, y: g + 50, alpha: 0, duration: 260, delay: 250, onComplete: () => h.destroy() }) }) });
        }
        A.later(270, () => { A.shake(5), A.snd("thud", 1.2), A.puff("rock", x, g - 30, 12, "earth"), U.burst(A.sc, "earth", 1, x, g - 24); A.K.trect(x - 50, x + 50, g - 70, g + 4).forEach((t) => (t.kind !== "boss" && (t.body.x += (x - t.body.x) * 0.7), A.hit(t, N.sp + u(c) * 0.5, { el: "earth", kb: 0, st: { stun: 0.8 } }))); });
      },
    },
  },
  "W02+M21": {
    n: "독침 분수 대검",
    d: "내려친 땅에서 독침이 분수처럼 튀어 올라 둘레에 쏟아져 박힌다. 특수: 모으는 동안 날에 독침이 하나씩 박혀 늘고, 내려치면 박힌 독침이 사방으로 쏟아진다",
    strike(A, K, C) { const x = slamX(K), g = K.p.body.y - 6, n = U.lastHit(C, K) ? 6 : 3; for (let i = 0; i < n; i++) M.thorn(A, x, g, -PI / 2 + rnd(-0.8, 0.8), { m: N.tick, p: 1, speed: rnd(260, 360), grav: 900, life: 0.9 }); },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 0) return;
        const n = 2 + Math.floor(u(c) * 8);
        const S = U.stash(A, K, "th", { el: "poison", max: 10, key: () => ART.thorn(A.sc), pos: (K, i, nn) => { const q = over(K), a = -PI / 2 + (i - (nn - 1) / 2) * 0.28; return { x: q.x + Math.cos(a) * 10, y: q.y + 24 + Math.sin(a) * 10, rot: a }; } });
        S.n < n && S.add(1);
      },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const S = K.st.th, x = K.p.cx + fd(K) * 26, g = K.p.body.y - 8, n = Math.max(3, S?.n ?? 3) * 2;
        S?.drop();
        for (let i = 0; i < n; i++) M.thorn(A, x, g, -PI + (i / (n - 1)) * PI, { m: N.lt, p: 2, speed: 380, grav: 300, life: 0.8, pierce: 1 });
      },
      end(A, K) { K.st.th?.drop(); },
    },
  },
  "W02+M22": {
    n: "독김 대검",
    d: "내려친 자리에서 독 김이 확 피어올라 잠시 머문다. 특수: 모으는 동안 날 둘레에 독안개가 감겨 모이고, 내려치면 갈라진 금을 따라 독구름이 길게 깔린다",
    strike(A, K, C) { U.every(K, "pc", 400) && A.cloud(slamX(K), K.p.body.y - 16, U.lastHit(C, K) ? 30 : 18, 1.6, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }); },
    sp: {
      tick(A, K, c) { c.ph === 0 && U.every(K, "pg", 80) && (A.spiral(over(K).x, over(K).y + 14, 12 + u(c) * 16, "poison"), A.puff("smoke", over(K).x + rnd(-16, 16), over(K).y + rnd(0, 30), 1, "poison")); },
      ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).filter((x, i) => i % 2 === 0).forEach((x, i) => A.later(i * 60, () => A.cloud(x, K.p.body.y - 18, 28, 3.5, { m: N.dot * 0.8, el: "poison", st: { poison: 1 } }))); },
    },
  },
  "W02+M23": {
    n: "썩은 땅 대검",
    d: "내려친 적과 그 발밑 땅이 썩어 파리 떼가 꼬이고 방어가 깎인다. 특수: 갈라진 금에서 썩은 즙이 배어 나와 금 위의 적이 모두 썩는다",
    L(A, t, C) { once(C, "r") && (M.rot(A, t, { p: 0.25 }), A.puff("drop", tx(t), gy(t) - 2, 4, "poison")); },
    sp: {
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const xs = cracks(K, c), g = K.p.body.y;
        xs.forEach((x, i) => A.later(i * 40, () => (A.puff("drop", x, g - 2, 4, "poison"), A.puff("smoke", x, g - 6, 2, "poison"))));
        A.pool((xs[0] + xs[xs.length - 1]) / 2, Math.abs(xs[xs.length - 1] - xs[0]) / 2 + 14, 3, { m: N.dot * 0.6, el: "poison", fx: "drop", st: { poison: 1 }, y: g - 4, each: (t) => M.rot(A, t, { p: 0.3 }) });
        A.K.trect(Math.min(xs[0], xs[xs.length - 1]) - 12, Math.max(xs[0], xs[xs.length - 1]) + 12, g - 60, g + 6).forEach((t) => (M.rot(A, t, { p: 0.4 }), A.hit(t, N.md, { el: "poison" })));
      },
    },
  },
  "W02+M24": {
    n: "늪 튀기는 대검",
    d: "두 번째 내려치기가 앞에 독 웅덩이를 튀긴다 — 밟은 적이 둔해지고 중독된다. 특수: 갈라진 금에 독 늪이 길게 고인다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = slamX(K); A.puff("bubble", x, K.p.body.y - 4, 8, "poison"); A.pool(x, 30, 3, { m: N.tick, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }); } },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c); A.pool((xs[0] + xs[xs.length - 1]) / 2, Math.abs(xs[xs.length - 1] - xs[0]) / 2 + 20, 5, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }); } },
  },
  "W02+B04": {
    n: "역병 짓이기는 대검",
    d: "첫 베기에 날의 넓은 면에 역병 주머니가 얹히고, 두 번째 내려치기가 그 주머니를 땅에 짓이겨 터뜨린다 — 독이 사방으로 튀고 늪이 고인다. 특수: 날 위 주머니가 모은 만큼 부풀고, 내려치면 크게 터져 독 늪과 독 김이 퍼진다",
    swing(A, K, C) { C.idx === 0 && U.held(A, K, "sk", { el: "poison", at: (K) => U.tip(K, 0.55, -26), key: () => ART.sack(A.sc), life: 1.6 }); },
    strike(A, K, C) {
      if (!U.lastHit(C, K) || !K.st.sk) return;
      K.st.sk.drop();
      const x = slamX(K);
      M.sackBurst(A, x, K.p.body.y - 8, { m: N.md, r: 34, dur: 2.5 });
      for (let i = 0; i < 5; i++) M.thorn(A, x, K.p.body.y - 10, -PI / 2 + rnd(-1, 1), { m: 0, speed: rnd(160, 260), grav: 700, life: 0.6 });
    },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const H = U.held(A, K, "ch", { el: "poison", at: over, key: () => ART.sack(A.sc), bob: 0 }); H.s.setScale(0.8 + u(c) * 1); Math.random() < 0.2 && A.puff("bubble", H.x, H.y, 1, "poison"); } },
      ph(A, K, c, ph) { if (!slam(ph)) return; dropHeld(K); M.sackBurst(A, K.p.cx + fd(K) * 30, K.p.body.y - 8, { m: N.sp * (0.6 + u(c) * 0.6), r: 40 + u(c) * 30, dur: 4 }); },
      end(A, K) { dropHeld(K); K.st.sk?.drop(); },
    },
  },
  "W02+M25": {
    n: "광창 솟는 대검",
    d: "두 번째 내려치기 자리 땅에서 빛 창날들이 위로 솟구친다. 특수: 머리 위에 빛 창이 둘러 늘어나고, 내려치면 갈라진 금 위로 하나씩 내리꽂힌다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = slamX(K), g = K.p.body.y; for (let i = 0; i < 3; i++) A.later(i * 40, () => M.lightLance(A, x + (i - 1) * 12, g + 4, -PI / 2 + (i - 1) * 0.15, { m: N.lt, speed: 520, life: 0.35 })); A.rays(x, g - 4, 30, "light", 8); } },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 0) return;
        const n = 1 + Math.floor(u(c) * 5.5);
        c._ls ??= [];
        while (c._ls.length < n) c._ls.push(U.spr(A.sc, ART.lightLance(A.sc), 0, 0, { depth: 27, rot: PI / 2 })), A.puff("star", over(K).x, over(K).y, 2, "light");
        c._ls.forEach((s, i) => { const a = A.sc.time.now / 400 + (i / c._ls.length) * PI * 2, q = over(K); s.setPosition(q.x + Math.cos(a) * 24, q.y - 6 + Math.sin(a) * 8); });
      },
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const xs = cracks(K, c);
        (c._ls ?? []).forEach((s, i) => { s.destroy(); const x = xs[Math.min(xs.length - 1, i)]; A.later(80 + i * 80, () => M.lightLance(A, x, K.p.body.y - 140, PI / 2, { m: N.md, speed: 800, life: 0.3, end: (px, py) => A.rays(px, py, 24, "light", 8) })); });
        c._ls = [];
      },
      end(A, K, c) { (c._ls ?? []).forEach((s) => s.destroy()); },
    },
  },
  "W02+M26": {
    n: "은총 대검",
    d: "내려친 적에게서 빛 알갱이가 빠져나와 내 몸으로 날아와 체력을 채운다. 특수: 갈라진 금에서 빛이 솟아, 금 위 적들에게서 빛을 끌어내 크게 회복한다",
    L(A, t, C) { once(C, "m") && M.motes(A, tx(t), ty(t), 1, N.heal); },
    sp: {
      ph(A, K, c, ph) {
        if (!slam(ph)) return;
        const xs = cracks(K, c), g = K.p.body.y;
        xs.forEach((x, i) => A.later(i * 40, () => (A.flash(x, g - 8, 14, "light", 300), A.puff("glowp", x, g - 10, 3, "light"))));
        A.K.trect(Math.min(xs[0], xs[xs.length - 1]) - 12, Math.max(xs[0], xs[xs.length - 1]) + 12, g - 60, g + 6).forEach((t) => (A.hit(t, N.md, { el: "light", undead: 2 }), M.motes(A, tx(t), ty(t), 3, N.heal)));
      },
    },
  },
  "W02+M27": {
    n: "섬광 대검",
    d: "두 번째 내려치기가 땅에 닿는 순간 번쩍여, 앞의 적이 눈이 부셔 멈칫한다. 특수: 치켜든 날에 해가 맺혀 모은 만큼 밝아지고, 내려치면 큰 섬광이 터져 둘레 적들이 눈이 먼다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = slamX(K); A.flash(x, K.p.body.y - 14, 34, "light", 220), A.rays(x, K.p.body.y - 10, 30, "light", 10); A.K.tin(x, K.p.body.y - 16, 40).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.35 }, 0)); } },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { grow(A, K, c, "light"); U.every(K, "sn", 160) && A.rays(over(K).x, over(K).y, 10 + u(c) * 20, "light", 6); } },
      ph(A, K, c, ph) { if (!slam(ph)) return; dropHeld(K); A.flashAll({ x: K.p.cx + fd(K) * 20, y: K.p.body.y - 20, r: 90 + u(c) * 80, stun: 0.8 + u(c), m: N.md }); },
      end: (A, K) => dropHeld(K),
    },
  },
  "W02+M28": {
    n: "심판 대검",
    d: "두 번째 내려치기 자리로 하늘에서 심판의 빛기둥이 내리꽂힌다. 특수: 갈라진 금 위로 빛기둥이 차례로 내리꽂힌다 — 모은 만큼 많이",
    strike(A, K, C) { U.lastHit(C, K) && A.pillar(slamX(K), { m: N.md, delay: 140, w: 11, y: K.p.body.y }); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) cracks(K, c).filter((x, i) => i % 2 === 0).forEach((x, i) => A.pillar(x, { m: N.md, delay: 100 + i * 110, w: 12, y: K.p.body.y })); } },
  },
  "W02+M29": {
    n: "그림자 대검",
    d: "내려친 자리 땅에서 그림자 구가 떠올라 가까운 적을 쫓아가 문다. 특수: 치켜든 날 위에 그림자 구가 모은 만큼 커지고, 내려치면 셋으로 쪼개져 적들을 쫓는다",
    strike(A, K, C) { U.lastHit(C, K) && M.shadowBall(A, slamX(K), K.p.body.y - 8, -PI / 2 + fd(K) * 0.5, { s: 1, speed: 160, m: N.md, home: 4 }); },
    sp: {
      tick(A, K, c) { c.ph === 0 && grow(A, K, c, "dark"); },
      ph(A, K, c, ph) { if (!slam(ph)) return; const s = Math.max(1, K.st.ch?.lvl ?? lv(c)); dropHeld(K); for (let i = 0; i < 3; i++) M.shadowBall(A, K.p.cx + fd(K) * 26, K.p.body.y - 14, -PI / 2 + (i - 1) * 0.8, { s: Math.min(2, s), speed: 200, life: 2.2, m: N.md + s * 0.1, home: 3.5 }); },
      end: (A, K) => dropHeld(K),
    },
  },
  "W02+M30": {
    n: "흡혼 대검",
    d: "내려친 적의 넋이 날을 타고 빨려 들어 체력을 채운다. 특수: 갈라진 금 위 적들의 넋이 한꺼번에 뽑혀 날아온다",
    L(A, t, C) { once(C, "s") && M.souls(A, t, 1, N.heal * 0.8); },
    sp: { ph(A, K, c, ph) { if (!slam(ph)) return; const xs = cracks(K, c), g = K.p.body.y; A.K.trect(Math.min(xs[0], xs[xs.length - 1]) - 12, Math.max(xs[0], xs[xs.length - 1]) + 12, g - 60, g + 6).forEach((t) => (A.hit(t, N.md, { el: "dark" }), M.souls(A, t, 2, N.heal))); } },
  },
  "W02+M31": {
    n: "낙인 대검",
    d: "내려칠 때마다 맞은 적의 머리 위에 저주 낙인이 새겨진다(5겹 · 겹마다 받는 피해 증가). 특수: 내려친 충격이 둘레 적들의 낙인을 한꺼번에 터뜨린다 — 낙인이 많을수록 크게",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: { ph(A, K, c, ph) { if (slam(ph)) A.K.tin(K.p.cx + fd(K) * 30, K.p.body.y - 16, 90 + u(c) * 40).forEach((t, i) => A.later(i * 60, () => M.brandPop(A, t, N.md) || M.brand(A, t, 2))); } },
  },
  "W02+M32": {
    n: "어둠손 대검",
    d: "그림자 손이 앞의 적을 붙잡아 대검이 내려칠 자리로 끌어온다. 특수: 내려친 자리에 어둠의 점이 생겨 둘레 적을 빨아들이고, 다 모이면 터진다",
    swing(A, K, C) { if (!U.lastHit(C, K)) return; const t = U.nearFoe(A, K.p.cx + fd(K) * 70, K.p.cy, 70); t && !(t._wzSh > U.now()) && ((t._wzSh = U.now() + 900), M.shadowHand(A, t, { m: N.tick, hold: 0.3, pullTo: slamX(K) })); },
    sp: { ph(A, K, c, ph) { slam(ph) && A.vortex(K.p.cx + fd(K) * 34, K.p.body.y - 20, { r: 110 + u(c) * 50, dur: 1.2, m: N.tick, every: 0.35, force: 1000, boom: 50, bm: N.sp + u(c) * 0.5 }); } },
  },
};
// 앞쪽 각 (살짝 아래로)
function ang0(K, down) { return fd(K) > 0 ? down : PI - down; }
// 빙벽 넘어뜨리기: 앞으로 쿵 쓰러져 깔린 적을 짓누르고 부서짐
function topple(A, P, dir) {
  if (P.toppling) return;
  P.toppling = !0;
  P.o.strike = null;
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
// 바위 굴리기
function rollRock(A, x, y, dir, s = 1, m = N.md) {
  const P = roll(A, { key: ART.boulder(A.sc), x, y, vx: dir * (220 + s * 40), r: 10 * s, life: 1.6, m, el: "earth", pierce: 9, cd: 0.5, kb: 300, up: 160, spinV: dir * 10, trail: "earth",
    end: (px, py) => (A.boom(px, py, 22 + s * 10, N.lt, { el: "earth", snd: "thud" }), A.puff("rock", px, py, 8, "earth")) });
  P.s.setScale(s);
  return P;
}
