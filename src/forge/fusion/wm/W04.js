// 무기+마법 조합책: 레이피어(W04) 줄 — 4연 찌르기 · 특수 「박자 찌르기」(겨누는 동안 박자마다 칼끝이 반짝, 떼면 길게 찌름)
//   레이피어 = 가늘고 곧은 한 점. 마법은 칼끝 한 점에 맺히고, 찌르기로 꿰고 · 날리고 · 새긴다 (설계표 docs/plan/wm-design.md)
//   특수 단계: ph 0 겨눔(c.k = 박자 수) → 1 찌르며 나감(c.perfect = 박자 맞춤) → 2 멈춤
import * as FXL from "../../fxline.js";
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
// 찌르는 순간 칼끝이 앞으로 나간 자리
const tipAt = (K) => U.tip(K, K.ws.cur || K.ws.sp?.ph === 1 ? 1.1 : 0.85, -22);
const ang = (K) => (fd(K) > 0 ? 0 : PI);
// 새 박자가 왔으면 그 박자 수
const beat = (c) => (c.ph === 0 && c.k && c.k !== c._bk ? (c._bk = c.k) : 0);
const nb = (c) => Math.min(4, c._bk ?? 0);
const perTarget = (t, k, ms) => { const n = U.now(); return n - (t[k] ?? -1e9) < ms ? !1 : ((t[k] = n), !0); };

export const W04 = {
  "W04+M01": {
    n: "화침 세검",
    d: "찌를 때마다 칼끝에 화염구가 맺혀 한 단계씩 커진다. 네 번째 찌르기가 그 화염구를 꿰어 앞으로 날리고, 키운 만큼 크게 터진다. 특수: 겨누는 박자마다 칼끝 화염구가 부풀고, 찌르며 밀고 나간 끝에 쏘아 보낸다 — 박자를 맞추면 터진 자리가 불바다가 된다",
    strike(A, K, C) {
      const H = U.held(A, K, "fb", { el: "fire", at: tipAt, life: 1.6 });
      H.set(C.idx);
      A.snd("magic", 0.25 + C.idx * 0.08);
      if (!U.lastHit(C, K)) return;
      const l = H.lvl;
      H.launch({ vx: fd(K) * (380 + l * 40), vy: 0, life: 0.9, r: 6 + l * 2, m: N.lt, el: "fire",
        end: (x, y) => A.boom(x, y, 22 + l * 12, N.pop + N.popPer * l, { el: "fire", st: { burn: 1 }, snd: l > 1 ? "explosion" : "magic" }) });
      A.snd("swingHeavy", 0.6);
    },
    L: (A, t, C, K) => K.st.fb && !K.st.fb.gone && A.st(t, { burn: 1 }),
    sp: {
      start(A, K) { U.held(A, K, "sfb", { el: "fire", at: tipAt }).set(0); },
      tick(A, K, c) {
        const H = K.st.sfb;
        if (!H || H.gone) return;
        beat(c) && H.set(Math.min(3, c._bk));
        c.ph === 0 && Math.random() < 0.3 && A.puff("flame", H.x, H.y - 4, 1, "fire");
      },
      hit(A, K, t) { A.st(t, { burn: 2 }); U.burst(A.sc, "fire", 0, tx(t), ty(t)); },
      ph(A, K, c, ph) {
        const H = K.st.sfb;
        if (ph !== 2 || !H || H.gone) return;
        const big = !!c.perfect, l = big ? 3 : H.lvl;
        big && H.set(3);
        H.launch({ vx: fd(K) * 560, vy: 0, life: 1.1, r: 8 + l * 2, m: N.md, el: "fire", pierce: big ? 2 : 0,
          hit: (t, P) => big && A.boom(P.x, P.y, 30, N.md, { el: "fire", st: { burn: 1 } }),
          end: (x, y) => {
            A.boom(x, y, 30 + l * 14 + (big ? 16 : 0), N.sp + N.popPer * l, { el: "fire", st: { burn: 2 }, cam: big });
            big && A.pool(x, 56, 3, { m: N.dot, st: { burn: 1 }, y: y + 10 });
          } });
        A.snd("explosion", 0.4);
      },
      end(A, K) { K.st.sfb?.drop(); },
    },
  },
  "W04+M02": {
    n: "화환 세검",
    d: "찌른 적의 몸에 불꽃 고리가 감겨 2초 동안 돌며 곁에 붙은 적까지 태운다. 특수: 겨누는 박자마다 칼날에 불꽃 고리가 하나씩 꿰이고, 찌르면 꿰인 고리들이 칼끝에서 빠져나가 앞으로 굴러가며 지나는 적을 태운다",
    L(A, t) {
      if (!perTarget(t, "_wzRing", 1800)) return A.st(t, { burn: 1 });
      M.flameRing(A, () => ({ x: tx(t), y: ty(t) }), { n: 5, R: 14 + t.body.w * 0.3, dur: 2, m: N.tick, spd: 8 });
    },
    sp: {
      start(A, K) { U.stash(A, K, "rings", { el: "fire", max: 4, key: () => U.orbKey(A.sc, "fire", 0), pos: (K, i) => U.onBlade(K, i, 0, 8, -22) }); },
      tick(A, K, c) {
        const S = K.st.rings;
        S && beat(c) && (S.add(1), A.snd("magic", 0.3));
        S && c.ph === 0 && S.n && Math.random() < 0.5 && A.puff("flame", U.onBlade(K, rnd(0, S.n)).x, K.p.body.y - 24, 1, "fire");
      },
      hit: (A, K, t) => A.st(t, { burn: 1 }),
      ph(A, K, c, ph) {
        const S = K.st.rings;
        if (ph !== 2 || !S) return;
        const n = Math.max(1, S.n), d = fd(K);
        S.clear();
        for (let i = 0; i < n + (c.perfect ? 1 : 0); i++) A.later(i * 90, () => M.rollRing(A, K.p.cx + d * 20, K.p.body.y - 18, d, { speed: 200 + i * 20, dur: 1.6, m: N.md * 0.6, R: 15 }));
        A.snd("magic", 0.7);
      },
      end(A, K) { K.st.rings?.drop(); },
    },
  },
  "W04+M03": {
    n: "화염 주둥이 세검",
    d: "칼끝이 불을 뿜는 주둥이가 된다 — 찌를 때마다 칼끝에서 짧은 불길이 앞으로 쏟아진다. 특수: 겨누는 동안 칼끝에서 불길을 길게 뿜고, 찌르면 그 불길째 꿰뚫고 지나가 지나간 길에 불이 남는다",
    strike(A, K) { const q = tipAt(K); M.flame(A, () => tipAt(K), ang(K), { n: 6, dur: 0.2, len: 64, m: N.tick }); A.puff("flame", q.x, q.y, 6, "fire"); },
    sp: {
      tick(A, K, c, dt) {
        if (c.ph !== 0 || c.t < 0.1 || !U.every(K, "jet", 140)) return;
        M.flame(A, () => tipAt(K), ang(K), { n: 2, dur: 0.12, len: 60 + nb(c) * 12, m: N.tick });
      },
      ph(A, K, c, ph) {
        if (ph === 1) c.x0 = K.p.cx;
        if (ph !== 2 || c.x0 === void 0) return;
        const d = Math.sign(K.p.cx - c.x0) || fd(K), L = Math.abs(K.p.cx - c.x0);
        for (let x = 0; x < L; x += 26) A.later(x * 0.8, () => A.pool(c.x0 + d * x, 16, 2.5, { m: N.dot, st: { burn: 1 }, y: K.p.body.y - 6 }));
        M.flame(A, () => tipAt(K), ang(K), { n: 5, dur: 0.3, len: 90, m: N.lt });
      },
      hit: (A, K, t) => A.st(t, { burn: 2 }),
    },
  },
  "W04+M04": {
    n: "별똥 세검",
    d: "네 번째 찌르기에 칼끝을 하늘로 치켜들면, 찌른 적 머리 위로 작은 운석이 떨어진다. 특수: 겨누는 박자마다 하늘에 운석이 하나씩 맺히고, 찌르면 찌른 길 앞에 차례로 떨어진다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const t = U.nearFoe(A, K.p.cx + fd(K) * 50, K.p.cy, 90), x = t ? tx(t) : K.p.cx + fd(K) * 60;
      M.meteor(A, x, { s: 0, m: N.hv, r: 26, poolT: 1.2, y: t ? gy(t) : K.p.body.y, h: 200 });
    },
    sp: {
      start(A, K) { U.stash(A, K, "sky", { el: "fire", max: 4, key: () => ART.meteor(A.sc, 0), pos: (K, i) => ({ x: K.p.cx + fd(K) * (30 + i * 26), y: K.p.body.y - 120 - (i % 2) * 10, rot: fd(K) > 0 ? 1.1 : PI - 1.1 }) }).add(1); },
      tick(A, K, c) { const S = K.st.sky; S && beat(c) && (S.add(1), A.snd("magic", 0.3)); },
      ph(A, K, c, ph) {
        const S = K.st.sky;
        if (ph !== 2 || !S) return;
        const d = fd(K), x0 = K.p.cx;
        S.take((s, x, y, i) => (s.destroy(), M.meteor(A, x0 + d * (30 + i * 34), { s: c.perfect ? 2 : 1, m: N.sp * 0.7, delay: i * 120, dx: -d * 60, h: 170, y: K.p.body.y })));
      },
      end(A, K) { K.st.sky?.drop(); },
    },
  },
  "W04+B05": {
    n: "심장 꿰는 세검",
    d: "칼끝에 불꽃 심장이 꽂혀 있다 — 찌를 때마다 심장이 한 번 고동치며 칼끝에서 불 파동이 터진다(네 번째는 크게). 특수: 겨누는 동안 심장이 점점 빨리 뛰고, 찌르면 심장을 적 몸에 박아 넣는다 — 박힌 심장이 세 번 고동치다 터진다",
    strike(A, K, C) {
      const H = U.held(A, K, "hrt", { el: "fire", at: tipAt, key: () => ART.heart(A.sc, 0), life: 2 });
      H.set(0);
      const big = U.lastHit(C, K);
      A.sc.tweens.add({ targets: H.s, scale: big ? 1.6 : 1.3, duration: 70, yoyo: !0 });
      A.nova(H.x, H.y, big ? 44 : 26, big ? N.hv : N.lt * 0.7, { el: "fire", st: { burn: 1 }, snd: big ? "explosion" : "thud" });
    },
    sp: {
      start(A, K) { U.held(A, K, "shrt", { el: "fire", at: tipAt, key: () => ART.heart(A.sc, 1) }).set(0); },
      tick(A, K, c) {
        const H = K.st.shrt;
        if (!H || H.gone || c.ph !== 0) return;
        if (U.every(K, "hb", Math.max(140, 420 - c.t * 260))) A.sc.tweens.add({ targets: H.s, scale: 1.25, duration: 60, yoyo: !0 }), A.snd("thud", 0.3), A.puff("flame", H.x, H.y, 3, "fire");
      },
      hit(A, K, t) {
        const H = K.st.shrt;
        if (!H || H.gone) return A.st(t, { burn: 1 });
        H.drop();
        M.heart(A, K, tx(t), ty(t), { s: 1, n: 3, every: 0.45, m: N.md, R: 44, follow: () => (t.dead ? { x: K.st._hx ?? tx(t), y: ty(t) } : { x: tx(t), y: ty(t) }) });
      },
      ph(A, K, c, ph) { const H = K.st.shrt; ph === 2 && H && !H.gone && (H.drop(), M.heart(A, K, tipAt(K).x, tipAt(K).y, { s: 1, n: 3, every: 0.4, m: N.md, R: 40 })); },
      end(A, K) { K.st.shrt?.drop(); },
    },
  },
  "W04+M05": {
    n: "빙창 세검",
    d: "찌를 때마다 칼날 앞으로 얼음 창날이 길게 자라나 칼이 닿지 않는 거리의 적까지 꿴다. 네 번째 찌르기에 그 창날이 부러져 앞으로 날아간다. 특수: 겨누는 동안 칼날이 얼음으로 덮이고, 찌르면 그 얼음 창을 통째로 쏘아 늘어선 적을 꿰어 얼린다",
    strike(A, K, C) {
      const q = tipAt(K), d = fd(K);
      if (U.lastHit(C, K)) return void M.iceLance(A, q.x, q.y, ang(K), { m: N.md, speed: 560 });
      const s = U.spr(A.sc, ART.iceLance(A.sc), q.x + d * 20, q.y, { depth: 27, flip: d < 0 });
      A.sc.tweens.add({ targets: s, alpha: 0, delay: 120, duration: 140, onComplete: () => s.destroy() });
      A.rect(Math.min(q.x, q.x + d * 42), Math.max(q.x, q.x + d * 42), q.y - 10, q.y + 10, N.lt, { el: "ice" }).forEach((t) => U.chill(t));
      A.puff("shard", q.x + d * 40, q.y, 3, "ice");
    },
    sp: {
      start(A, K) { U.held(A, K, "lance", { el: "ice", at: (K) => U.tip(K, 0.5, -22), key: () => ART.iceLance(A.sc), flip: !0, bob: 0 }); },
      tick(A, K, c) { const H = K.st.lance; H && !H.gone && c.ph === 0 && Math.random() < 0.3 && A.puff("mist", H.x, H.y, 1, "ice"); },
      ph(A, K, c, ph) {
        const H = K.st.lance;
        if (ph !== 2 || !H || H.gone) return;
        H.drop();
        const q = tipAt(K);
        M.iceLance(A, q.x, q.y, ang(K), { m: c.perfect ? N.big : N.sp, speed: 620, life: 0.9, hit: (t) => c.perfect && A.encase(t, 1.2) });
      },
      hit: (A, K, t) => A.st(t, { chill: 2 }),
      end(A, K) { K.st.lance?.drop(); },
    },
  },
  "W04+M06": {
    n: "서리점 세검",
    d: "찌른 점에서 서리 고리가 번져 곁의 적까지 굼떠진다. 특수: 겨누는 박자마다 칼끝에 서리 고리가 한 겹씩 생기고, 찌르며 꿰뚫은 자리에서 모은 고리들이 한꺼번에 퍼진다",
    L: (A, t, C) => once(C, "fw") && A.nova(tx(t), ty(t), 34, N.tick, { el: "ice", snd: 0, dur: 260 }).forEach((o) => U.chill(o)),
    sp: {
      tick(A, K, c) { if (beat(c)) { const q = tipAt(K); A.ring(q.x, q.y, 8 + nb(c) * 4, "ice", 500), A.puff("star", q.x, q.y, 3, "ice"), A.snd("ice", 0.25); } },
      hit(A, K, t, c) { c._fx ??= tx(t); },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        const n = Math.max(1, nb(c)) + (c.perfect ? 1 : 0), x = c._fx ?? tipAt(K).x, y = K.p.body.y - 16;
        for (let i = 0; i < n; i++) A.later(i * 110, () => A.nova(x, y, 40 + i * 22, N.md, { el: "ice", st: { chill: 2 }, snd: i ? 0 : "ice" }));
      },
    },
  },
  "W04+M07": {
    n: "빙주 세검",
    d: "네 번째 찌르기가 땅을 찔러 앞에 얼음 기둥을 세운다(적과 투사체를 막음). 그 기둥을 찌르면 기둥이 쪼개져 얼음 송곳이 한 줄로 곧게 쏘아진다. 특수: 찌르며 지나간 길에 얼음 기둥들이 줄지어 솟는다",
    strike(A, K, C) {
      if (!U.lastHit(C, K) || K.st.props?.some((P) => !P.dead && Math.abs(P.x - (K.p.cx + fd(K) * 40)) < 30)) return;
      M.iceWall(A, K, K.p.cx + fd(K) * 44, K.p.body.y, { life: 4, rise: N.lt, strike: (A2, K2, P, dir) => M.shatter(A2, P, dir, { spread: 0.03, shard: N.md }) });
    },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1) c.x0 = K.p.cx;
        if (ph !== 2 || c.x0 === void 0) return;
        const d = Math.sign(K.p.cx - c.x0) || fd(K), L = Math.abs(K.p.cx - c.x0);
        for (let i = 0, x = 16; x < L - 8 && i < 4; x += 34, i++) { const xx = c.x0 + d * x; A.later(i * 70, () => M.iceWall(A, K, xx, K.p.body.y, { life: 4, rise: N.md, strike: (A2, K2, P, dir) => M.shatter(A2, P, dir, { spread: 0.03, shard: N.md }) })); }
      },
      hit: (A, K, t) => U.chill(t, 0.5, 2),
    },
  },
  "W04+M08": {
    n: "서리 염주 세검",
    d: "찌를 때마다 칼날에 서리 구슬이 하나씩 꿰여 줄지어 늘어난다(최대 3). 네 번째 찌르기에 꿰인 구슬들이 차례로 칼끝을 떠나 천천히 날며 둘레를 얼린다. 특수: 박자마다 구슬이 꿰이고, 찌른 첫 적에게 꿰인 구슬이 모두 몰려 그 적을 얼음 속에 가둔다",
    strike(A, K, C) {
      const S = U.stash(A, K, "beads", { el: "ice", max: 3, life: 3, key: () => U.orbKey(A.sc, "ice", 0), pos: (K, i) => U.onBlade(K, i, 0, 9, -22) });
      if (!U.lastHit(C, K)) return void (S.add(1), A.snd("ice", 0.25));
      const d = fd(K);
      S.take((s, x, y, i) => (s.destroy(), A.later(i * 120, () => M.frostOrb(A, tipAt(K).x, tipAt(K).y, d > 0 ? 0 : PI, { s: 0, speed: 200, life: 1.2, m: N.lt, R: 26, dm: N.tick * 0.6 }))));
    },
    sp: {
      start(A, K) { U.stash(A, K, "sbeads", { el: "ice", max: 4, key: () => U.orbKey(A.sc, "ice", 1), pos: (K, i) => U.onBlade(K, i, 0, 10, -22) }).add(1); },
      tick(A, K, c) { const S = K.st.sbeads; S && beat(c) && (S.add(1), A.snd("ice", 0.3)); },
      hit(A, K, t) {
        const S = K.st.sbeads;
        if (!S || !S.n) return U.chill(t, 0.5, 2);
        const n = S.n;
        S.take((s) => A.sc.tweens.add({ targets: s, x: tx(t), y: ty(t), duration: 120, onComplete: () => (s.destroy(), A.puff("shard", tx(t), ty(t), 4, "ice")) }));
        A.later(130, () => (A.encase(t, 0.8 + n * 0.35), A.hit(t, N.md * n * 0.5, { el: "ice" })));
      },
      end(A, K) { K.st.sbeads?.drop(); },
    },
  },
  "W04+M09": {
    n: "섬전 세검",
    d: "찌를 때마다 칼끝에서 가는 번개 화살이 곧게 뻗어 칼끝 너머의 적까지 꿴다. 특수: 박자마다 칼에 번개가 모이고, 찌르는 순간 몸째 번개 화살이 되어 날아간다 — 지나간 줄이 번개로 남아 한 번 더 지진다",
    strike(A, K) { const q = tipAt(K); M.zapLine(A, q.x, q.y, ang(K), { len: 100, m: N.lt, w: 2 }); },
    sp: {
      tick(A, K, c) {
        const q = tipAt(K);
        if (c.ph === 0 && Math.random() < 0.25 + nb(c) * 0.1) A.bolt(q.x - fd(K) * 20, q.y + rnd(-4, 4), q.x, q.y, "lightning", 1, 90);
        if (c.ph === 1) { c.x0 ??= K.p.cx; A.bolt(c.x0, K.p.body.y - 20, K.p.cx, K.p.body.y - 20 + rnd(-3, 3), "lightning", 2, 80); }
      },
      ph(A, K, c, ph) {
        if (ph !== 2 || c.x0 === void 0) return;
        const y = K.p.body.y - 20, a = K.p.cx >= c.x0 ? 0 : PI;
        A.later(120, () => M.zapLine(A, c.x0, y, a, { len: Math.abs(K.p.cx - c.x0) + 20, m: c.perfect ? N.sp : N.md, w: 4, st: { stun: 0.4 } }));
      },
      hit: (A, K, t) => A.st(t, { stun: 0.2 }),
    },
  },
  "W04+M10": {
    n: "피뢰 세검",
    d: "칼끝이 피뢰침이 된다 — 찌르는 순간 하늘에서 칼끝으로 벼락이 떨어졌다가, 찌른 적의 몸으로 옮아간다. 특수: 박자마다 칼에 벼락이 하나씩 쌓이고, 찌르면 찌른 적들에게 쌓인 벼락이 차례로 내리꽂힌다",
    strike(A, K, C) { const q = tipAt(K); once(C, "sky") && (A.bolt(q.x + rnd(-6, 6), q.y - 150, q.x, q.y, "lightning", 2, 160), A.puff("spark", q.x, q.y, 6, "lightning")); },
    L(A, t, C, K) { if (!once(C, "rod")) return; const q = tipAt(K); A.bolt(q.x, q.y, tx(t), ty(t), "lightning", 2, 150); A.hit(t, N.lt, { el: "lightning", st: { stun: 0.15 } }); },
    sp: {
      tick(A, K, c) { if (beat(c)) { const q = tipAt(K); A.bolt(q.x + rnd(-8, 8), q.y - 160, q.x, q.y, "lightning", 3, 200), A.puff("spark", q.x, q.y, 8, "lightning"), A.snd("lightning", 0.4), A.shake(1); } },
      hit(A, K, t, c) { (c._hit ??= []).push(t); },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        const n = Math.max(1, nb(c)) + (c.perfect ? 1 : 0), ts = (c._hit ?? []).filter(U.alive);
        for (let i = 0; i < n; i++) { const t = ts[i % Math.max(1, ts.length)]; A.later(i * 110, () => M.thunder(A, t ? tx(t) : K.p.cx + fd(K) * (40 + i * 20), { m: N.md, delay: 60, y: t ? gy(t) : K.p.body.y, st: { para: 0.3 } })); }
      },
    },
  },
  "W04+M11": {
    n: "뇌사 세검",
    d: "찌른 적들이 번개 실로 꿰매어진다 — 실로 이어진 적들은 함께 지져진다(최대 셋, 2.5초). 특수: 찌르며 지나간 적을 모두 번개 실로 꿰고, 멈춘 끝에서 실을 당기면 꿰인 적들이 한가운데로 끌려 모이며 크게 지져진다",
    L(A, t, C, K) {
      const L = (K.st.stitch = (K.st.stitch ?? []).filter((q) => U.alive(q.t) && U.now() - q.at < 2500 && q.t !== t));
      L.push({ t, at: U.now() });
      while (L.length > 3) L.shift();
      if (K.st.stG) return;
      const g = (K.st.stG = FXL.g(A.sc).setDepth(28));
      A.K.ent({ dur: 30, tk: 0, upd: (e, dt) => {
        const ts = (K.st.stitch = (K.st.stitch ?? []).filter((q) => U.alive(q.t) && U.now() - q.at < 2500));
        g.clear();
        if (ts.length < 2) return void (ts.length || (e.t = 0));
        for (let i = 1; i < ts.length; i++) {
          const a = ts[i - 1].t, b = ts[i].t, n = 6;
          g.lineStyle(1, 0xfff6a8, 0.9).beginPath().moveTo(tx(a), ty(a));
          for (let k = 1; k <= n; k++) g.lineTo(tx(a) + (tx(b) - tx(a)) * (k / n) + (k < n ? rnd(-3, 3) : 0), ty(a) + (ty(b) - ty(a)) * (k / n) + (k < n ? rnd(-4, 4) : 0));
          g.strokePath();
        }
        if ((e.tk -= dt) <= 0) { e.tk = 0.45; for (const q of ts) A.hit(q.t, N.tick, { el: "lightning", kb: 0, noCrit: !0 }), A.puff("spark", tx(q.t), ty(q.t), 3, "lightning"); }
      }, end: () => (g.destroy(), (K.st.stG = null)) });
    },
    sp: {
      hit(A, K, t, c) { (c._hit ??= []).push(t); A.bolt(K.p.cx, K.p.body.y - 20, tx(t), ty(t), "lightning", 1, 200); },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        const ts = (c._hit ?? []).filter(U.alive);
        if (!ts.length) return;
        const mx = ts.reduce((s, t) => s + tx(t), 0) / ts.length;
        A.later(100, () => {
          for (const t of ts) { A.bolt(K.p.cx, K.p.body.y - 20, tx(t), ty(t), "lightning", 2, 220); t.kind !== "boss" && (t.body.vx = (mx - tx(t)) * 6); }
          A.later(160, () => (A.area(mx, K.p.body.y - 18, 40, c.perfect ? N.big : N.sp, { el: "lightning", st: { stun: 0.5 } }), U.burst(A.sc, "lightning", 2, mx, K.p.body.y - 18), A.snd("lightning", 0.9)));
        });
      },
    },
  },
  "W04+M12": {
    n: "뇌구 세검",
    d: "찌를 때마다 칼끝에서 작은 번개 구슬이 떨어져 그 자리에 둥둥 떠 가까운 적을 지진다(최대 셋). 특수: 겨누는 동안 칼끝 구슬이 커지고, 찌르면 그 구슬을 찌른 적의 몸에 박아 넣는다 — 박힌 구슬이 그 적 둘레를 계속 지진다",
    strike(A, K, C) {
      if (!once(C, "b")) return;
      K.st.orbs = (K.st.orbs ?? []).filter((e) => e.t > 0);
      if (K.st.orbs.length >= 3) return;
      const q = tipAt(K);
      K.st.orbs.push(M.sparkOrb(A, q.x, q.y, { s: 0, dur: 2.2, m: N.tick * 1.5, r: 70 }));
    },
    sp: {
      start(A, K) { U.held(A, K, "sorb", { el: "lightning", at: tipAt }).set(0); },
      tick(A, K, c) { const H = K.st.sorb; H && !H.gone && beat(c) && (H.grow(1), A.snd("lightning", 0.3)); },
      hit(A, K, t) {
        const H = K.st.sorb;
        if (!H || H.gone) return;
        const s = H.lvl;
        H.drop();
        M.sparkOrb(A, tx(t), ty(t), { s: Math.min(3, s + 1), dur: 2.5 + s * 0.5, every: 0.25, m: N.lt, r: 80, n: 2, move: (e) => { U.alive(t) && ((e.x = tx(t)), (e.y = ty(t) - 4)); } });
      },
      ph(A, K, c, ph) { const H = K.st.sorb; ph === 2 && H && !H.gone && (H.drop(), M.sparkOrb(A, tipAt(K).x, tipAt(K).y, { s: 2, dur: 2.5, m: N.lt, n: 2 })); },
      end(A, K) { K.st.sorb?.drop(); },
    },
  },
  "W04+M13": {
    n: "풍침 세검",
    d: "찌를 때마다 칼끝에서 바람 송곳이 곧게 날아가 늘어선 적을 꿰뚫는다. 특수: 박자마다 칼끝에 바람이 감겨 돌고, 찌르면 회전하는 바람 송곳이 줄지어 쏟아져 앞을 굴처럼 뚫으며 적을 그 줄로 빨아들인다",
    strike(A, K) { const q = tipAt(K); U.fly(A, { key: U.orbKey(A.sc, "wind", 0), x: q.x, y: q.y, ang: ang(K), speed: 520, life: 0.45, r: 7, m: N.lt, el: "wind", pierce: 9, spinV: 30, kb: 120 }); },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const q = tipAt(K); Math.random() < 0.6 && A.spiral(q.x, q.y, 6 + nb(c) * 3, "wind"); } },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        const n = 3 + nb(c) + (c.perfect ? 2 : 0), d = fd(K), y = K.p.body.y - 22;
        for (let i = 0; i < n; i++) A.later(i * 50, () => U.fly(A, { key: U.orbKey(A.sc, "wind", 2), x: tipAt(K).x, y, ang: d > 0 ? 0 : PI, speed: 560, life: 0.6, r: 11, m: N.md * 0.5, el: "wind", pierce: 9, spinV: 30, kb: 60,
          tick: (P) => { for (const t of A.K.tin(P.x, P.y, 40)) t.kind !== "boss" && (t.body.vy += (y - ty(t)) * 0.5); } }));
        A.snd("dash", 0.8);
      },
    },
  },
  "W04+M14": {
    n: "선풍 세검",
    d: "찌른 자리에 작은 회오리가 꽂혀 돌며 둘레의 적을 그 한 점으로 빨아들인다. 특수: 겨누는 동안 칼끝으로 회오리를 감아 키우고, 찔러 보내면 회오리가 앞으로 나아가며 지나는 적을 휘말아 끌고 간다",
    L(A, t, C, K) { once(C, "tw") && U.every(K, "tw", 600) && A.tornado(tx(t), { vx: 0, dur: 0.9, scale: 0.55, m: N.tick, force: 700, lift: -60 }); },
    sp: {
      start(A, K) { U.held(A, K, "tw", { el: "wind", at: tipAt }).set(0); },
      tick(A, K, c) { const H = K.st.tw; H && !H.gone && beat(c) && H.grow(1); H && !H.gone && Math.random() < 0.4 && A.puff("leaf", H.x + rnd(-10, 10), H.y + rnd(-8, 8), 1, "wind"); },
      ph(A, K, c, ph) {
        const H = K.st.tw;
        if (ph !== 2 || !H || H.gone) return;
        const l = H.lvl;
        H.drop();
        A.tornado(tipAt(K).x, { vx: 150, dur: 1.6 + l * 0.3, scale: 0.8 + l * 0.15 + (c.perfect ? 0.2 : 0), m: N.dot * 2, force: 1100, lift: -160 });
      },
      end(A, K) { K.st.tw?.drop(); },
    },
  },
  "W04+M15": {
    n: "압풍 세검",
    d: "찌르기마다 칼끝에서 공기가 터져 찔린 적을 뒤로 밀어낸다. 특수: 박자마다 칼끝에 공기를 눌러 담고(고리가 좁아짐), 찌르면 한 점에서 큰 돌풍이 터져 앞의 적과 날아오던 투사체를 멀리 날려 버린다",
    strike(A, K) { const q = tipAt(K); A.gust({ x: q.x - fd(K) * 6, y: K.p.body.y - 10, dir: fd(K), w: 46, m: N.tick, kb: 300, up: 60 }); },
    sp: {
      tick(A, K, c) { if (beat(c)) { const q = tipAt(K); A.ring(q.x, q.y, 30 - nb(c) * 5, "wind", 300), A.puff("streak", q.x, q.y, 4, "wind"), A.snd("dash", 0.3); } },
      ph(A, K, c, ph) { if (ph === 1) A.gust({ x: K.p.cx, y: K.p.body.y - 10, dir: fd(K), w: 150 + nb(c) * 20, m: c.perfect ? N.big : N.sp, kb: 700, up: 200 }), A.shake(3); },
    },
  },
  "W04+M16": {
    n: "솟바람 세검",
    d: "네 번째 찌르기는 위로 찔러 올려, 찌른 적의 발밑에서 바람 기둥이 솟아 적을 높이 띄운다. 특수: 겨누는 동안 발밑 기류에 몸이 떠오르고, 공중에서 비스듬히 내리꽂듯 찌른다 — 닿은 땅에서 바람이 터져 둘레를 띄운다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "up") && A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.lt, up: 460, r: 30 }); },
    sp: {
      move(X, c, dt) {
        const b = X.p.body;
        if (c.ph === 0) return (b.vx *= 0.85), (b.vy = Math.max(-90, Math.min(b.vy - 900 * dt, -30 + c.t * 40))), !0;
        if (c.ph === 1) return (b.vx = c.dir * 520), (b.vy = 380), !0;
      },
      tick(A, K, c) { c.ph === 0 && Math.random() < 0.5 && A.puff("streak", K.p.cx + rnd(-10, 10), K.p.body.y + 4, 1, "wind"); },
      ph(A, K, c, ph) { ph === 2 && A.updraft({ x: K.p.cx, gy: A.gy(K.p.cx, K.p.body.y - 6), self: 0, m: c.perfect ? N.big : N.sp, up: 520, r: 60 }); },
    },
  },
  "W04+M17": {
    n: "돌튕김 세검",
    d: "찌를 때마다 칼끝 앞 땅에서 돌멩이가 튀어 올라, 칼끝에 맞아 앞으로 튕겨 나간다. 네 번째 찌르기는 큰 바위를 튕겨 굴린다. 특수: 겨누는 동안 바위가 땅에서 솟아 칼끝 위에 뜨고, 찔러 깨뜨리면 돌조각이 산탄처럼 앞으로 쏟아진다",
    strike(A, K, C) {
      const q = tipAt(K), d = fd(K), g = A.gy(q.x, K.p.body.y - 8);
      A.puff("rock", q.x, g, 4, "earth");
      if (U.lastHit(C, K)) return void M.rockFly(A, q.x, q.y, d > 0 ? -0.15 : PI + 0.15, { speed: 380, m: N.md, mEnd: N.lt, grav: 700 });
      A.shot({ spr: "pebble", el: "earth", x: q.x, y: q.y, ang: (d > 0 ? 0 : PI) + rnd(-0.08, 0.04) * d, speed: 460, life: 0.4, m: N.lt, scale: 1.6, grav: 200, r: 5 });
    },
    sp: {
      start(A, K) {
        const H = U.held(A, K, "rk", { el: "earth", at: (K) => U.tip(K, 1.0, -34), key: () => ART.boulder(A.sc), bob: 0 });
        A.sc.tweens.add({ targets: H.s, scale: { from: 0.4, to: 1 }, duration: 220 });
        A.puff("rock", H.x, K.p.body.y, 8, "earth"), A.snd("thud", 0.6);
      },
      ph(A, K, c, ph) {
        const H = K.st.rk;
        if (ph !== 1 || !H || H.gone) return;
        const x = H.x, y = H.y, d = fd(K);
        H.drop();
        A.puff("rock", x, y, 14, "earth"), A.shake(3), A.snd("thud", 1);
        for (let i = 0; i < 7 + nb(c); i++) A.shot({ spr: "pebble", el: "earth", x, y, ang: (d > 0 ? 0 : PI) + (i - 3) * 0.11 + rnd(-0.03, 0.03), speed: rnd(420, 520), life: 0.5, m: c.perfect ? N.md : N.lt, scale: 1.8, grav: 260, r: 6, pierce: 1 });
      },
      end(A, K) { K.st.rk?.drop(); },
    },
  },
  "W04+M18": {
    n: "돌가시 세검",
    d: "칼끝이 가리킨 곳에서 땅이 대신 찌른다 — 찌른 적의 발밑에서 돌가시가 솟아 꿰뚫는다. 특수: 찌르며 나아가는 길을 따라 돌가시가 줄지어 솟아 오른다",
    L(A, t, C) { once(C, "sp") && A.spikes(tx(t), 1, 1, { m: N.lt, s: 1, step: 0 }); },
    sp: { ph(A, K, c, ph) { ph === 1 && A.spikes(K.p.cx + fd(K) * 18, fd(K), 6 + nb(c), { m: c.perfect ? N.sp : N.md, gap: 22, step: 45 }); } },
  },
  "W04+M19": {
    n: "단층 세검",
    d: "네 번째 찌르기가 땅을 찔러, 찌른 점에서 앞으로 금이 곧게 달려 그 위의 적을 띄운다. 특수: 박자마다 칼을 땅에 박아 진동을 모으고, 찌르는 순간 앞으로 땅이 길게 갈라진다(모은 만큼 길게)",
    strike(A, K, C) { U.lastHit(C, K) && M.fissure(A, tipAt(K).x, K.p.body.y, fd(K), { n: 5, m: N.md, gap: 18 }); },
    sp: {
      tick(A, K, c) { if (beat(c)) { const x = tipAt(K).x, g = K.p.body.y; A.crack(x, g, 12 + nb(c) * 8, "earth"), A.puff("rock", x, g, 4, "earth"), A.shake(1.5), A.snd("thud", 0.5); } },
      ph(A, K, c, ph) { ph === 1 && M.fissure(A, K.p.cx + fd(K) * 16, K.p.body.y, fd(K), { n: 5 + nb(c) * 2, m: c.perfect ? N.big : N.sp, gap: 22, shake: 5 }); },
    },
  },
  "W04+M20": {
    n: "돌손 세검",
    d: "찌른 적을 땅에서 솟은 돌손이 움켜쥐어, 다음 찌르기까지 꼼짝 못 하게 붙든다. 특수: 겨누는 동안 앞의 땅에서 돌손들이 솟아 적들을 붙잡아 줄 세우고, 찌르면 붙잡힌 적들을 한 줄로 꿰뚫는다",
    L(A, t) { perTarget(t, "_wzHand", 1600) && A.hand(tx(t), { t, m: N.lt, grab: 0.7, scale: 0.9 }); },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 0 || c.t < 0.25 || c._hands) return;
        c._hands = 1;
        const d = fd(K);
        for (const t of A.K.trect(K.p.cx + Math.min(0, d * 150), K.p.cx + Math.max(0, d * 150), K.p.body.y - 50, K.p.body.y + 6).slice(0, 4)) A.hand(tx(t), { t, m: N.lt, grab: 1.4, scale: 1 });
      },
      hit: (A, K, t, c) => A.hit(t, c.perfect ? N.md : N.lt, { el: "earth", stag: 0.6 }),
    },
  },
  "W04+M21": {
    n: "독침 세검",
    d: "찌를 때마다 칼끝에서 독침이 한 발씩 튀어 나가 박힌다. 특수: 겨누는 박자마다 칼날 위에 독침이 하나씩 장전되고, 찌르면 장전된 독침이 부채꼴로 한꺼번에 쏟아진다",
    strike(A, K) { const q = tipAt(K); M.thorn(A, q.x, q.y, ang(K), { m: N.tick * 1.5, p: 1 }); },
    sp: {
      start(A, K) { U.stash(A, K, "thorns", { el: "poison", max: 6, key: () => ART.thorn(A.sc), pos: (K, i) => ({ ...U.onBlade(K, i, 0, 6, -26 - (i % 2) * 3), flip: K.p.facing < 0 }) }).add(1); },
      tick(A, K, c) { const S = K.st.thorns; S && beat(c) && (S.add(1), A.snd("swing", 2)); },
      ph(A, K, c, ph) {
        const S = K.st.thorns;
        if (ph !== 2 || !S) return;
        const n = S.n + (c.perfect ? 2 : 0), d = fd(K), q = tipAt(K);
        S.clear();
        for (let i = 0; i < n; i++) M.thorn(A, q.x, q.y, (d > 0 ? 0 : PI) + (i - (n - 1) / 2) * 0.09, { m: N.lt, p: 2, pierce: 1 });
        A.snd("shoot", 0.7);
      },
      end(A, K) { K.st.thorns?.drop(); },
    },
  },
  "W04+M22": {
    n: "독연 세검",
    d: "찌른 구멍에서 독 연기가 새어 나와 그 적 둘레에 작은 독구름이 낀다. 특수: 겨누는 동안 칼끝으로 독안개를 감아 모으고(칼에 감긴 구름), 찌른 끝에서 큰 독구름이 터져 오래 남는다",
    L(A, t) { perTarget(t, "_wzCl", 1200) && A.cloud(tx(t), ty(t), 18, 1.6, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }); },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const q = tipAt(K), a = c.t * 9; A.puff("mist", q.x + Math.cos(a) * (6 + nb(c) * 2), q.y + Math.sin(a) * 4, 1, "poison"); } },
      ph(A, K, c, ph) { if (ph === 2) { const q = tipAt(K), r = 34 + nb(c) * 6 + (c.perfect ? 10 : 0); A.cloud(q.x, q.y, r, 4, { m: N.dot, el: "poison", st: { poison: 1 } }); U.burst(A.sc, "poison", 1, q.x, q.y); } },
    },
  },
  "W04+M23": {
    n: "부식 세검",
    d: "찌른 상처가 썩어 들어가 파리가 꼬이고, 그 적의 방어가 깎인다. 특수: 찌르며 꿰뚫은 적들의 몸에서 썩은 독이 터져 둘레의 적에게까지 썩음이 번진다",
    L: (A, t) => M.rot(A, t, { p: 0.25 }),
    sp: {
      hit(A, K, t, c) { M.rot(A, t, { p: 0.4, poison: 1 }); (c._hit ??= []).push(t); },
      ph(A, K, c, ph) {
        if (ph !== 2) return;
        for (const t of (c._hit ?? []).filter(U.alive)) {
          U.burst(A.sc, "poison", 1, tx(t), ty(t)), A.puff("drop", tx(t), ty(t), 8, "poison");
          for (const o of A.K.tin(tx(t), ty(t), 60)) M.rot(A, o, { p: 0.3, poison: 1 }), A.hit(o, c.perfect ? N.md : N.lt, { el: "poison" });
        }
      },
    },
  },
  "W04+M24": {
    n: "독늪 세검",
    d: "칼끝에서 독이 똑똑 떨어져, 찌른 적의 발밑에 작은 독 웅덩이가 고인다(밟으면 둔해짐). 특수: 겨누는 동안 발 앞에 독 늪이 고여 넓어지고, 찌르면 늪이 칼끝을 따라 앞으로 길게 쏟아진다",
    L(A, t) { perTarget(t, "_wzPl", 1400) && A.pool(tx(t), 20, 2.2, { m: N.tick * 0.6, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: gy(t) - 4 }); },
    strike(A, K) { const q = tipAt(K); A.puff("drop", q.x, q.y, 2, "poison"); },
    sp: {
      tick(A, K, c) { if (beat(c)) { A.pool(K.p.cx + fd(K) * 22, 16 + nb(c) * 6, 1.4, { m: N.tick * 0.5, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }); A.puff("drop", tipAt(K).x, tipAt(K).y, 3, "poison"); } },
      ph(A, K, c, ph) {
        if (ph !== 1) return;
        const d = fd(K), x0 = K.p.cx;
        for (let i = 0; i < 4 + (c.perfect ? 2 : 0); i++) A.later(i * 60, () => A.pool(x0 + d * (30 + i * 34), 22, 3.5, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }));
      },
    },
  },
  "W04+B04": {
    n: "역병 꿰매기 세검",
    d: "찌른 적의 몸에 역병 주머니가 꿰매어 달린다 — 그 적이 쓰러지면 주머니가 터져 둘레에 독 늪과 독 김이 퍼진다. 특수: 겨누는 동안 칼끝의 역병 주머니가 부풀고, 찌르면 주머니를 꿰뚫어 독을 앞으로 길게 뿜는다",
    L(A, t, C, K) {
      if (t._wzSack || !U.every(K, "sk", 500)) return;
      const s = U.spr(A.sc, ART.sack(A.sc), tx(t), ty(t), { depth: 29 });
      t._wzSack = s;
      A.K.ent({ dur: 8, upd: (e) => { if (!s.active) return void (e.t = 0); if (t.dead) return void ((e.t = 0), M.sackBurst(A, s.x, s.y, { m: N.md, dur: 3 })); s.setPosition(tx(t) - fd(K) * 4, ty(t) + 2); }, end: () => (s.destroy(), (t._wzSack = null)) });
    },
    sp: {
      start(A, K) { U.held(A, K, "sack", { el: "poison", at: tipAt, key: () => ART.sack(A.sc) }); },
      tick(A, K, c) { const H = K.st.sack; H && !H.gone && beat(c) && A.sc.tweens.add({ targets: H.s, scale: 1 + nb(c) * 0.12, duration: 90 }); },
      ph(A, K, c, ph) {
        const H = K.st.sack;
        if (ph !== 2 || !H || H.gone) return;
        H.drop();
        U.burst(A.sc, "poison", 1, tipAt(K).x, tipAt(K).y);
        A.stream({ n: 8, dur: 0.6, len: 100 + nb(c) * 10, m: N.lt * 0.6, st: { poison: 2 }, from: () => tipAt(K), ang: ang(K), el: "poison", fx: "drop", pel: "poison" });
      },
      end(A, K) { K.st.sack?.drop(); },
    },
  },
  "W04+M25": {
    n: "광창 세검",
    d: "찌를 때마다 칼끝 너머로 빛의 창날이 한 번 더 뻗어 같은 줄을 두 번 찌른다(죽지 않는 것에게 두 배). 특수: 박자마다 칼에 빛이 모이고, 찌르면 빛의 창을 쏘아 보낸다 — 박자를 맞추면 굵은 빛줄기가 화면 끝까지 뚫는다",
    strike(A, K) { const q = tipAt(K); A.beam(q.x, q.y, ang(K), 70, { el: "light", m: N.lt, w: 3, undead: 2, snd: 0 }); },
    sp: {
      start(A, K) { U.held(A, K, "lo", { el: "light", at: tipAt }).set(0); },
      tick(A, K, c) { const H = K.st.lo; H && !H.gone && beat(c) && (H.grow(1), A.snd("buff", 0.3)); },
      ph(A, K, c, ph) {
        const H = K.st.lo;
        if (ph !== 2 || !H || H.gone) return;
        H.drop();
        const q = tipAt(K);
        c.perfect ? A.beam(q.x, q.y, ang(K), 640, { el: "light", m: N.big, w: 9, undead: 2, stop: 1 }) : M.lightLance(A, q.x, q.y, ang(K), { m: N.sp });
      },
      end(A, K) { K.st.lo?.drop(); },
    },
  },
  "W04+M26": {
    n: "은총 세검",
    d: "찌른 상처에서 빛 알갱이가 빠져나와 내 몸으로 날아와 체력을 조금씩 채운다. 특수: 찌르며 꿰뚫은 적들에게서 빛이 한꺼번에 빠져나와 나를 크게 치유한다",
    L(A, t, C) { once(C, "mo") && M.motes(A, tx(t), ty(t), 1, N.heal); },
    sp: {
      tick(A, K, c) { c.ph === 0 && Math.random() < 0.3 && A.puff("star", tipAt(K).x, tipAt(K).y, 1, "light"); },
      hit(A, K, t, c) { M.motes(A, tx(t), ty(t), c.perfect ? 4 : 3, N.heal); A.hit(t, N.lt, { el: "light", undead: 2 }); },
    },
  },
  "W04+M27": {
    n: "섬광 세검",
    d: "찌를 때마다 칼끝이 번쩍여, 찔린 적이 잠깐 눈이 멀어 멈칫한다(같은 적은 이따금). 특수: 겨누는 동안 칼끝으로 빛이 빨려 들어 응축되고, 찌르는 순간 칼끝에서 큰 섬광이 터져 앞의 적들이 눈이 먼다",
    L(A, t) { if (!perTarget(t, "_wzFl", 2200)) return; A.flash(tx(t), ty(t), 18, "light", 160), A.rays(tx(t), ty(t), 20, "light", 6); t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0); },
    sp: {
      tick(A, K, c) { if (c.ph === 0) { const q = tipAt(K), a = rnd(0, PI * 2), r = rnd(16, 34); const s = A.img("vx_px", q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, { el: "light", shade: 1, life: 1 }); A.sc.tweens.add({ targets: s, x: q.x, y: q.y, duration: 220, onComplete: () => s.destroy() }); } },
      ph(A, K, c, ph) { if (ph === 1) { const q = tipAt(K); A.flashAll({ x: q.x, y: q.y, r: 110 + nb(c) * 10, stun: c.perfect ? 1.8 : 1.1, m: N.md }); } },
    },
  },
  "W04+M28": {
    n: "심판 세검",
    d: "네 번째 찌르기에 칼끝을 하늘로 들면, 찌른 적 위로 심판의 빛기둥이 내리꽂힌다. 특수: 박자마다 하늘에 빛 표적이 하나씩 늘고, 찌르면 찌른 길을 따라 빛기둥이 차례로 내리꽂힌다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "pl") && A.pillar(tx(t), { m: N.md, delay: 220, w: 10, y: gy(t) }); },
    sp: {
      start(A, K) { U.stash(A, K, "marks", { el: "light", max: 5, key: () => U.orbKey(A.sc, "light", 0), pos: (K, i) => ({ x: K.p.cx + fd(K) * (24 + i * 26), y: K.p.body.y - 110 }) }).add(1); },
      tick(A, K, c) { const S = K.st.marks; S && beat(c) && (S.add(1), A.snd("buff", 0.3)); },
      ph(A, K, c, ph) {
        const S = K.st.marks;
        if (ph !== 2 || !S) return;
        const d = fd(K), x0 = K.p.cx;
        S.take((s, x, y, i) => (s.destroy(), A.pillar(x0 + d * (10 + i * 30), { m: c.perfect ? N.sp : N.md, delay: 100 + i * 90, w: 11, y: K.p.body.y })));
      },
      end(A, K) { K.st.marks?.drop(); },
    },
  },
  "W04+M29": {
    n: "그림자 송곳 세검",
    d: "찌를 때마다 칼끝에서 작은 그림자 구가 떨어져 나와 찔린 적을 따라가 한 번 더 문다. 특수: 겨누는 동안 칼끝에 어둠이 맺혀 커지고, 찌르면 큰 그림자 구가 떨어져 나가 적들을 쫓아다니며 문다",
    strike(A, K, C) { once(C, "sb") && M.shadowBall(A, tipAt(K).x, tipAt(K).y, ang(K), { s: 0, speed: 200, life: 1.2, m: N.lt, home: 4 }); },
    sp: {
      start(A, K) { U.held(A, K, "sh", { el: "dark", at: tipAt }).set(0); },
      tick(A, K, c) { const H = K.st.sh; H && !H.gone && beat(c) && H.grow(1); },
      ph(A, K, c, ph) {
        const H = K.st.sh;
        if (ph !== 2 || !H || H.gone) return;
        const l = H.lvl;
        H.drop();
        const q = tipAt(K);
        M.shadowBall(A, q.x, q.y, ang(K), { s: Math.min(3, l + 1), speed: 230, life: 2.2, m: N.sp + l * N.popPer * 0.5, home: 3.5 });
        c.perfect && M.shadowBall(A, q.x, q.y, ang(K) + 0.5, { s: 1, speed: 230, life: 2, m: N.md, home: 4 });
      },
      end(A, K) { K.st.sh?.drop(); },
    },
  },
  "W04+M30": {
    n: "넋 꿰는 세검",
    d: "찌른 적의 넋이 조금씩 빠져나와 내 몸으로 날아들어 체력을 채운다. 특수: 찌르며 꿰뚫은 적들의 넋을 칼에 꿰어 한꺼번에 뽑아낸다 — 뽑힌 넋이 날아와 크게 회복된다",
    L(A, t, C) { once(C, "so") && M.souls(A, t, 1, N.heal * 0.8); },
    sp: { hit(A, K, t, c) { A.hit(t, N.lt, { el: "dark" }); M.souls(A, t, c.perfect ? 3 : 2, N.heal); A.bolt(K.p.cx, K.p.body.y - 20, tx(t), ty(t), "dark", 1, 260); } },
  },
  "W04+M31": {
    n: "낙인 세검",
    d: "찌를 때마다 찌른 자리에 저주 낙인이 새겨져 머리 위에 겹겹이 쌓인다(5겹 · 겹마다 받는 피해 증가). 특수: 찌르기가 낙인들을 꿰뚫어 한꺼번에 터뜨린다 — 낙인이 많을수록 크게",
    L(A, t, C) { once(C, "br") && M.brand(A, t, 1); },
    sp: { hit(A, K, t, c) { M.brandPop(A, t, c.perfect ? N.md : N.lt * 1.5) || M.brand(A, t, 2); } },
  },
  "W04+M32": {
    n: "어둠 손 세검",
    d: "찔린 적을 땅에서 솟은 그림자 손이 붙잡아 칼끝 앞으로 끌어당긴다. 특수: 겨누는 동안 칼끝에 어둠의 점이 생겨 둘레의 적을 빨아들이고, 찌르면 그 점을 꿰뚫어 모인 적들 한가운데서 어둠이 터진다",
    L(A, t, C, K) { once(C, "hd") && perTarget(t, "_wzSh", 900) && M.shadowHand(A, t, { m: N.lt, hold: 0.4, pullTo: K.p.cx + fd(K) * 26 }); },
    sp: {
      start(A, K, c) { const q = tipAt(K); c._v = A.vortex(q.x, q.y, { r: 110, dur: 2.2, m: N.tick, every: 0.4, force: 900, move: (e) => { const p = tipAt(K); e.x = p.x + fd(K) * 18, e.y = p.y; } }); },
      ph(A, K, c, ph) {
        if (ph !== 2 || !c._v) return;
        const q = { x: c._v.x, y: c._v.y };
        c._v.t = 0;
        A.later(60, () => pop(A, q.x, q.y, c.perfect));
      },
      end(A, K, c) { c._v && (c._v.t = 0); },
    },
  },
};
const pop = (A, x, y, big) => M.pop(A, "dark", x, y, big ? 3 : 2, big ? FUSE_FX.wm.big : FUSE_FX.wm.sp);
