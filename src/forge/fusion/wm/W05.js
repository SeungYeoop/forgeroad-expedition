// 무기+마법 조합책: 창(W05) 줄 — 3연 찌르기(세 번째 관통) · 특수 「장대 도약」(창을 짚고 넘어 올라 → 아래로 내리꽂고 → 착지)
//   창 = 마법을 창대에 꿰어 들고, 던지고, 위에서 내리꽂는다 (설계표 docs/plan/wm-design.md) — W05+M11 뇌전 꿰창은 run.js 견본
//   특수 단계: ph 0 짚기(0.12초) → 1 넘어 오름 → 2 정점에서 내리꽂기 → 3 착지
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const tipOf = (K, k = 0.95) => U.tip(K, k, -22);
const fwd = (K, a = 0) => (fd(K) > 0 ? a : PI - a);
const under = (K) => ({ x: K.p.cx + fd(K) * 4, y: K.p.body.y + 4 }); // 내리꽂는 창끝 (발밑)
const apex = (ph) => ph === 2;
const land = (ph) => ph === 3;
const lx = (K) => K.p.cx; // 착지 자리
const lg = (K) => K.p.body.y;
// 창끝이 닿은 줄 위의 적 (관통 찌르기)
const lineFoes = (A, K, len) => A.K.trect(Math.min(K.p.cx, K.p.cx + fd(K) * len), Math.max(K.p.cx, K.p.cx + fd(K) * len), K.p.body.y - 40, K.p.body.y + 4);

export const W05 = {
  "W05+M01": {
    n: "화구 꼬치 창",
    d: "앞의 두 번 찌르기가 창끝에 화염구를 하나씩 꿰어 창대에 줄줄이 든다. 세 번째 찌르기에 꿰인 화염구들이 창끝에서 차례로 미끄러져 앞으로 날아간다. 특수: 정점에서 아래를 겨눈 창끝에 큰 화염구가 맺히고, 내리꽂으며 땅에 박아 터뜨린다 — 그 자리에서 불기둥이 솟는다",
    strike(A, K, C) {
      const S = U.stash(A, K, "kb", { el: "fire", max: 2, life: 3, key: () => U.orbKey(A.sc, "fire", 0), pos: (K, i) => U.onBlade(K, i + 1, 2, 11) });
      if (!U.lastHit(C, K)) return void S.add(1);
      S.add(0);
      S.take((s, x, y, i) => (s.destroy(), A.later(i * 90, () => M.ball(A, "fire", tipOf(K).x, tipOf(K).y, fwd(K, 0), { s: 1, speed: 420, life: 0.6, m: N.md, end: (px, py) => M.pop(A, "fire", px, py, 1, N.md) }))));
    },
    sp: {
      tick(A, K, c) { c.ph === 2 && U.held(A, K, "fb", { el: "fire", at: under, key: () => U.orbKey(A.sc, "fire", 2), bob: 0 }); },
      ph(A, K, c, ph) {
        if (!land(ph)) return;
        K.st.fb?.drop();
        const x = lx(K), g = lg(K);
        A.boom(x, g - 10, 46, N.big, { el: "fire", st: { burn: 2 }, cam: 1 });
        A.pillar(x, { m: N.md, delay: 80, w: 14, y: g, el: "fire", snd: "explosion", fx: "flame" });
        A.pool(x, 30, 2.5, { m: N.dot, st: { burn: 1 }, y: g - 4 });
      },
      end(A, K) { K.st.fb?.drop(); },
    },
  },
  "W05+M02": {
    n: "굴렁쇠 창",
    d: "창끝에 불꽃 고리를 걸어 굴렁쇠처럼 돌리며 찌른다 — 고리가 닿는 적이 탄다. 세 번째 찌르기에 고리를 앞으로 던져, 고리가 땅에 떨어져 굴러간다. 특수: 착지하며 땅에 박은 창 둘레를 큰 불꽃 고리가 2.5초 동안 돌며 태운다",
    strike(A, K, C) {
      const S = (K.st.hoop ??= {});
      if (!S.e || S.e.t <= 0) S.e = M.flameRing(A, () => tipOf(K, 0.9), { n: 6, R: 12, dur: 2.5, m: N.tick, spd: 12, scale: 0.6 });
      else S.e.t = 2.5;
      if (!U.lastHit(C, K)) return;
      S.e.t = 0, (S.e = null);
      const q = tipOf(K, 1), t0 = U.now();
      M.flameRing(A, () => { const u = (U.now() - t0) / 1000, x = q.x + fd(K) * Math.min(u, 0.35) * 420 + fd(K) * Math.max(0, u - 0.35) * 170, g = A.gy(x, q.y) - 14; return { x, y: Math.min(g, q.y + u * 160) }; }, { n: 6, R: 14, dur: 1.6, m: N.lt, spd: 12 * fd(K), scale: 0.8 });
    },
    sp: { ph(A, K, c, ph) { if (land(ph)) { const x = lx(K) + fd(K) * 6, g = lg(K); M.flameRing(A, () => ({ x, y: g - 26 }), { n: 10, R: 34, dur: 2.5, m: N.lt, spd: 6, hr: 12 }); A.puff("flame", x, g - 10, 8, "fire"); } } },
  },
  "W05+M03": {
    n: "불줄기 창",
    d: "찌르는 창대를 따라 가늘고 긴 불줄기가 앞으로 곧게 뻗는다(세 번째는 더 멀리). 특수: 내리꽂는 동안 창끝이 발밑으로 불을 뿜고, 착지하면 땅을 타고 양쪽으로 불이 번진다",
    strike(A, K, C) { M.flame(A, () => tipOf(K, 0.8), fwd(K, 0), { n: U.lastHit(C, K) ? 6 : 3, dur: 0.2, len: U.lastHit(C, K) ? 110 : 70, m: N.tick }); },
    sp: {
      tick(A, K, c) { c.ph === 2 && U.every(K, "df", 50) && M.flame(A, () => under(K), PI / 2 + rnd(-0.15, 0.15), { n: 1, dur: 0.05, len: 40, m: N.tick }); },
      ph(A, K, c, ph) { if (land(ph)) for (const d of [-1, 1]) M.flame(A, () => ({ x: lx(K), y: lg(K) - 6 }), d > 0 ? 0.02 : PI - 0.02, { n: 8, dur: 0.5, len: 100, m: N.tick * 1.5 }); },
    },
  },
  "W05+M04": {
    n: "유성 가리키는 창",
    d: "세 번째 찌르기가 닿는 맨 끝자리에 하늘에서 작은 운석이 떨어진다. 특수: 정점에서 창으로 하늘을 가리키면, 착지한 뒤 그 둘레에 운석 셋이 차례로 따라 떨어진다",
    strike(A, K, C) { U.lastHit(C, K) && M.meteor(A, K.p.cx + fd(K) * (U.reach(K) + 24), { s: 0, m: N.md, h: 200, dx: -fd(K) * 60 }); },
    sp: {
      ph(A, K, c, ph) {
        if (apex(ph)) A.rays(K.p.cx, K.p.body.y - 50, 24, "fire", 8), A.puff("ember", K.p.cx, K.p.body.y - 50, 8, "fire");
        if (land(ph)) [-1, 1, 0].forEach((k, i) => M.meteor(A, lx(K) + k * 46 + fd(K) * 20, { s: i === 2 ? 1 : 0, m: N.md, delay: 160 + i * 160, dx: -fd(K) * 100 }));
      },
    },
  },
  "W05+B05": {
    n: "심장 뽑는 창",
    d: "세 번째 찌르기가 꿰뚫은 적에게서 불꽃 심장을 꿰어 뽑아 든다 — 창끝에서 심장이 세 번 고동치며 불 파동을 낸다. 특수: 창끝에 든 심장을 착지 자리에 박아 넣는다 — 고동치다 크게 터진다",
    L(A, t, C, K) {
      if (!U.lastHit(C, K) || !once(C, "h")) return;
      A.puff("flame", tx(t), ty(t), 6, "fire");
      M.heart(A, K, tipOf(K).x, tipOf(K).y, { s: 0, n: 3, every: 0.35, m: N.lt, R: 28, follow: () => tipOf(K) });
    },
    sp: {
      tick(A, K, c) { c.ph === 2 && U.held(A, K, "hp", { el: "fire", at: under, key: () => ART.heart(A.sc, 1), bob: 0 }); },
      ph(A, K, c, ph) { if (land(ph)) { K.st.hp?.drop(); M.heart(A, K, lx(K), lg(K) - 12, { s: 2, n: 3, every: 0.4, m: N.md, R: 50 }); } },
      end(A, K) { K.st.hp?.drop(); },
    },
  },
  "W05+M05": {
    n: "빙창 투척 창",
    d: "세 번째 찌르기에 창과 같은 모양의 얼음 투창을 멀리 던진다 — 줄 선 적을 꿰뚫고 굼뜨게 한다. 특수: 정점에서 앞 아래로 얼음 투창 셋을 내리던지고, 그 뒤를 따라 내리꽂는다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = tipOf(K, 0.7), P = M.iceLance(A, q.x, q.y, fwd(K, 0), { m: N.md, speed: 620, life: 0.6 }); P.s.setScale(1.5, 1.2); P.r = 9; } else A.puff("shard", tipOf(K).x, tipOf(K).y, 2, "ice"); },
    sp: { ph(A, K, c, ph) { if (apex(ph)) for (let i = 0; i < 3; i++) A.later(i * 60, () => { const P = M.iceLance(A, K.p.cx, K.p.body.y - 20, PI / 2 - fd(K) * (0.55 - i * 0.22), { m: N.md, speed: 560, life: 0.6, end: (px, py) => (U.burst(A.sc, "ice", 0, px, py), A.spikeAt(px, A.gy(px, py - 10), 12, !0)) }); P.s.setScale(1.3, 1.1); }); } },
  },
  "W05+M06": {
    n: "서리김 창",
    d: "찌를 때마다 창끝에서 서리 김이 짧게 뿜어져 닿은 적이 굼떠진다. 특수: 착지하며 땅에 박은 창에서 서리가 둥글게 번지고, 그 둘레에 얼음 가시가 돋는다",
    strike(A, K, C) { const q = tipOf(K); for (let i = 0; i < 4; i++) A.puff("mist", q.x + fd(K) * rnd(0, 26), q.y + rnd(-6, 6), 1, "ice"); A.puff("shard", q.x, q.y, 2, "ice"); A.K.trect(Math.min(q.x, q.x + fd(K) * 30), Math.max(q.x, q.x + fd(K) * 30), q.y - 12, q.y + 12).forEach((t) => (A.hit(t, N.tick, { el: "ice", kb: 30 }), U.chill(t, 0.35, 1.4))); },
    sp: { ph(A, K, c, ph) { if (land(ph)) { const x = lx(K), g = lg(K); A.nova(x, g - 8, 70, N.md, { el: "ice" }).forEach((t) => U.chill(t, 0.5, 2.2)); for (let i = 0; i < 8; i++) { const xx = x + (i - 3.5) * 16; A.later(Math.abs(i - 3.5) * 40, () => A.spikeAt(xx, A.gy(xx, g - 10), 8 + (i % 2) * 5, !0)); } } } },
  },
  "W05+M07": {
    n: "빙벽 넘는 창",
    d: "세 번째 찌르기가 앞에 빙벽을 세운다(적과 투사체를 막음). 빙벽을 창으로 찌르면 벽이 앞으로 미끄러져 나가며 적을 밀어낸다. 특수: 창을 짚은 자리에 빙벽이 솟고 그 벽을 장대 삼아 넘어간다 — 착지하는 순간 뒤의 벽이 앞으로 부서져 얼음 파편이 쏟아진다",
    strike(A, K, C) {
      if (!U.lastHit(C, K) || (K.st.props ?? []).some((P) => !P.dead)) return;
      M.iceWall(A, K, K.p.cx + fd(K) * (U.reach(K) + 16), K.p.body.y, { life: 5, rise: N.lt, strike: (A2, K2, P, dir) => slideWall(A2, K2, P, dir) });
    },
    sp: {
      start(A, K, c) { c._w = M.iceWall(A, K, K.p.cx + fd(K) * 26, K.p.body.y, { life: 2.5, rise: N.lt, cap: 8 }); },
      ph(A, K, c, ph) { if (land(ph) && c._w && !c._w.dead) { const W = c._w; A.later(60, () => !W.dead && M.shatter(A, W, fd(K), { shard: N.md, shards: 9, spread: 0.1 })); } },
    },
  },
  "W05+M08": {
    n: "서리 퍼 올리는 창",
    d: "세 번째 찌르기가 창끝으로 서리 구슬을 퍼 올려 앞으로 높이 던진다 — 떨어진 자리가 얼어붙어 둘레 적이 굼떠진다. 특수: 서리 구슬을 창끝에 달고 내리꽂아, 착지 자리에서 얼음 둥지가 터진다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = tipOf(K);
      U.fly(A, { key: U.orbKey(A.sc, "ice", 1), x: q.x, y: q.y, vx: fd(K) * 220, vy: -320, grav: 900, life: 1.4, r: 7, m: N.lt, el: "ice", trail: "ice",
        end: (px, py) => { const g = A.gy(px, py - 6); U.burst(A.sc, "ice", 1, px, g - 10); A.pool(px, 30, 2, { m: N.tick * 0.5, el: "ice", fx: "shard", slow: 1, y: g - 4 }); A.nova(px, g - 8, 34, N.lt, { el: "ice" }).forEach((t) => U.chill(t, 0.5, 2)); } });
    },
    sp: {
      tick(A, K, c) { c.ph === 2 && U.held(A, K, "fo", { el: "ice", at: under, key: () => U.orbKey(A.sc, "ice", 2), bob: 0 }); },
      ph(A, K, c, ph) { if (land(ph)) { K.st.fo?.drop(); const x = lx(K), g = lg(K); U.burst(A.sc, "ice", 2, x, g - 12); A.nova(x, g - 10, 60, N.sp, { el: "ice" }).forEach((t) => U.chill(t, 0.6, 2.5)); for (let i = 0; i < 6; i++) A.spikeAt(x + (i - 2.5) * 12, A.gy(x + (i - 2.5) * 12, g - 10), 14 - Math.abs(i - 2.5) * 3, !0); } },
      end(A, K) { K.st.fo?.drop(); },
    },
  },
  "W05+M09": {
    n: "번개 투창",
    d: "세 번째 찌르기에 번개 투창이 창끝에서 떨어져 나가 멀리 곧게 날아간다 — 줄 위의 적을 모두 지진다. 특수: 정점에서 착지할 자리까지 번개가 먼저 꽂히고, 착지하는 순간 양쪽 땅으로 번개가 달린다",
    strike(A, K, C) { const q = tipOf(K, 0.6); U.lastHit(C, K) ? M.zapLine(A, q.x, q.y, fwd(K, 0), { len: 260, m: N.md, w: 4 }) : A.puff("spark", tipOf(K).x, tipOf(K).y, 3, "lightning"); },
    sp: {
      ph(A, K, c, ph) {
        if (apex(ph)) { const x = K.p.cx + fd(K) * 10, g = A.gy(x, K.p.body.y + 20); A.bolt(K.p.cx, K.p.body.y, x, g, "lightning", 3, 400), A.snd("lightning", 0.6); }
        if (land(ph)) for (const d of [-1, 1]) M.zapLine(A, lx(K), lg(K) - 5, d > 0 ? 0 : PI, { len: 130, m: N.md, w: 3 });
      },
    },
  },
  "W05+M10": {
    n: "벼락 받는 창",
    d: "세 번째 찌르기에 꿰뚫린 적들 위로 벼락이 떨어진다. 특수: 정점에서 치켜든 창에 벼락을 받아 그대로 내리꽂으면, 착지 자리에 큰 벼락이 떨어지고 둘레로 벼락 넷이 따라 친다",
    strike(A, K, C) { if (U.lastHit(C, K)) lineFoes(A, K, U.reach(K) + 10).slice(0, 3).forEach((t, i) => M.thunder(A, tx(t), { m: N.md, delay: 100 + i * 60, y: gy(t), cloud: 0 })); },
    sp: {
      ph(A, K, c, ph) {
        if (apex(ph)) { const q = { x: K.p.cx, y: K.p.body.y - 40 }; A.bolt(q.x, q.y - 160, q.x, q.y, "lightning", 4, 220), A.puff("spark", q.x, q.y, 10, "lightning"), A.snd("lightning", 0.8); }
        if (land(ph)) { M.thunder(A, lx(K), { m: N.sp, delay: 0, y: lg(K), cloud: 0, st: { stun: 0.5 } }); [-60, 60, -110, 110].forEach((dx, i) => M.thunder(A, lx(K) + dx, { m: N.md, delay: 140 + i * 80, y: lg(K) })); }
      },
    },
  },
  "W05+M12": {
    n: "뇌구 꿴 창",
    d: "창끝에 번개 구슬을 꿰고 다니며 가까운 적을 지지고, 세 번째 찌르기에 구슬을 앞으로 날려 보낸다 — 날아가며 지나는 적을 지진다. 특수: 착지하며 그 자리에 번개 구슬을 박아 둔다",
    strike(A, K, C) {
      const H = U.held(A, K, "ob", { el: "lightning", at: (K) => tipOf(K, 1.02), key: () => U.orbKey(A.sc, "lightning", 1), life: 3 });
      if (U.every(K, "oz", 200)) { const t = U.nearFoe(A, H.x, H.y, 60); t && (A.bolt(H.x, H.y, tx(t), ty(t), "lightning", 1, 120), A.hit(t, N.tick, { el: "lightning", kb: 10 })); }
      U.lastHit(C, K) && H.launch({ ang: fwd(K, 0), speed: 300, life: 0.9, r: 9, m: N.md, el: "lightning", pierce: 9, cd: 0.3, tick: (P) => U.every(K, "bz", 90) && A.bolt(P.x, P.y, P.x + rnd(-20, 20), P.y + rnd(-14, 14), "lightning", 1, 90), end: (px, py) => M.pop(A, "lightning", px, py, 1, N.md) });
    },
    sp: { ph(A, K, c, ph) { land(ph) && M.sparkOrb(A, lx(K), lg(K) - 20, { s: 2, dur: 2.5, every: 0.25, m: N.lt, r: 100, n: 2 }); } },
  },
  "W05+M13": {
    n: "부메랑 바람 창",
    d: "세 번째 찌르기가 날린 바람 칼날이 멀리 날아갔다가 다시 돌아오며 한 번 더 벤다. 특수: 착지 충격에서 바람 칼날이 양쪽 땅을 스치며 날아간다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = tipOf(K, 0.8), d = fd(K);
      U.fly(A, { key: ART.windBlade(A.sc), x: q.x, y: q.y, vx: d * 420, vy: 0, life: 1.3, r: 11, m: N.lt, el: "wind", pierce: 99, cd: 0.4, spinV: d * 14, kb: 120,
        tick: (P, dt) => { P.vx -= d * 640 * dt; P.age > 0.6 && Math.abs(P.x - K.p.cx) < 14 && P.kill("back"); } });
    },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (const d of [-1, 1]) M.windBlade(A, lx(K) + d * 8, lg(K) - 10, d > 0 ? 0 : PI, { m: N.md, speed: 420, life: 0.6 }); } },
  },
  "W05+M14": {
    n: "회오리 창",
    d: "세 번째 찌르기에 창을 손안에서 돌려, 작은 회오리를 앞으로 날려 보낸다 — 지나는 적을 휘말아 간다. 특수: 창을 짚은 자리에 회오리가 남고 착지한 자리에도 회오리가 일어, 둘이 사이의 적을 휘말며 서로를 향해 다가간다",
    strike(A, K, C) { U.lastHit(C, K) && A.tornado(tipOf(K).x, { vx: 170, dur: 1, scale: 0.6, m: N.tick, force: 700, lift: -90 }); },
    sp: {
      start(A, K, c) { c._x0 = K.p.cx + fd(K) * 26; },
      ph(A, K, c, ph) { if (land(ph)) { const a = c._x0 ?? K.p.cx, b = lx(K), dd = Math.sign(b - a) || fd(K); A.tornado(a, { dir: dd, vx: 90, dur: 1.4, scale: 0.8, m: N.dot * 2, force: 1000, lift: -140 }); A.tornado(b, { dir: -dd, vx: 90, dur: 1.4, scale: 0.8, m: N.dot * 2, force: 1000, lift: -140 }); } },
    },
  },
  "W05+M15": {
    n: "공기포 창",
    d: "세 번째 찌르기가 창끝에서 압축한 공기를 쏘아, 앞으로 멀리까지 적을 밀어낸다. 특수: 내리꽂는 충격이 양쪽으로 돌풍이 되어 둘레 적과 투사체를 날린다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = tipOf(K); A.spiral(q.x, q.y, 14, "wind"); A.gust({ x: q.x - fd(K) * 10, y: K.p.body.y - 12, dir: fd(K), w: 150, m: N.lt, kb: 520, up: 60, fx: "leaf" }); } },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (const d of [-1, 1]) A.gust({ x: lx(K), y: lg(K) - 12, dir: d, w: 130, m: N.md, kb: 620, up: 180 }); } },
  },
  "W05+M16": {
    n: "솟바람 창",
    d: "세 번째 찌르기가 닿는 끝자리에서 바람 기둥이 솟아 적을 띄운다. 특수: 창을 짚은 자리에서 기류가 솟아 훨씬 높이 넘어 오르고, 착지 자리 양옆으로 바람 기둥이 솟는다",
    strike(A, K, C) { U.lastHit(C, K) && A.updraft({ x: tipOf(K).x + fd(K) * 10, gy: K.p.body.y, self: 0, m: N.lt, up: 460, r: 28 }); },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1) { K.p.body.vy = -760; A.updraft({ x: K.p.cx + fd(K) * 26, gy: K.p.body.y, self: 0, m: N.lt, up: 400, r: 26 }); }
        if (land(ph)) for (const d of [-1, 1]) A.updraft({ x: lx(K) + d * 40, gy: lg(K), self: 0, m: N.md, up: 500, r: 26 });
      },
    },
  },
  "W05+M17": {
    n: "바위 퍼 던지는 창",
    d: "세 번째 찌르기가 땅의 바위를 창끝으로 퍼 올려 앞으로 포물선을 그리며 던진다. 특수: 내리꽂은 충격에 둘레 땅에서 돌덩이들이 튀어 올랐다가 쏟아진다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const x = tipOf(K).x; A.puff("rock", x, K.p.body.y, 6, "earth"); M.rockFly(A, x, K.p.body.y - 10, fwd(K, -0.75), { speed: 380, m: N.md, mEnd: N.md, grav: 900 }); } },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * 0.4; A.later(i * 30, () => { const P = M.rockFly(A, lx(K), lg(K) - 10, a, { speed: rnd(300, 380), m: N.lt, mEnd: N.lt, grav: 900 }); P.s.setScale(0.7); }); } } },
  },
  "W05+M18": {
    n: "가시 꿰는 창",
    d: "세 번째 찌르기에 꿰뚫린 적들 발밑에서 돌가시가 솟는다. 특수: 착지 자리 둘레로 돌가시가 둥글게 솟아 오른다",
    strike(A, K, C) { if (U.lastHit(C, K)) lineFoes(A, K, U.reach(K) + 10).slice(0, 4).forEach((t, i) => A.later(i * 50, () => A.spikes(tx(t), fd(K), 1, { m: N.lt, s: 1, step: 0 }))); },
    sp: { ph(A, K, c, ph) { land(ph) && A.spikeRing(lx(K), 44, 8, { m: N.md, s: 1.2 }); } },
  },
  "W05+M19": {
    n: "땅 찍는 창",
    d: "세 번째 찌르기가 앞 땅을 찍어, 금이 앞으로 곧게 달리며 그 위의 적을 띄운다. 특수: 내리꽂은 자리에서 양쪽으로 땅이 크게 갈라진다",
    strike(A, K, C) { U.lastHit(C, K) && M.fissure(A, tipOf(K).x, K.p.body.y, fd(K), { n: 5, m: N.lt, gap: 18, shake: 3 }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (const d of [-1, 1]) M.fissure(A, lx(K), lg(K), d, { n: 7, m: N.md, gap: 20, shake: 6 }); } },
  },
  "W05+M20": {
    n: "돌손 꿰는 창",
    d: "세 번째 찌르기에 꿰뚫린 적을 땅에서 솟은 돌손이 붙잡아 세운다. 특수: 착지 둘레 땅에서 돌손들이 솟아 가까운 적을 붙잡는다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "h") && A.hand(tx(t), { t, m: N.lt, grab: 1.2 }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) A.K.near(lx(K), lg(K) - 20, 120, 4).forEach((t, i) => A.later(i * 60, () => A.hand(tx(t), { t, m: N.md, grab: 1.5 }))); } },
  },
  "W05+M21": {
    n: "쌍독침 창",
    d: "찌를 때마다 창대 위아래로 독침 둘이 나란히 날아가 박힌다. 특수: 정점에서 아래로 독침 비를 흩뿌린다",
    strike(A, K, C) { const q = tipOf(K, 0.5); for (const dy of [-7, 7]) M.thorn(A, q.x, q.y + dy, fwd(K, 0), { m: N.tick, p: 1, life: U.lastHit(C, K) ? 0.5 : 0.3 }); },
    sp: { ph(A, K, c, ph) { if (apex(ph)) for (let i = 0; i < 12; i++) A.later(i * 25, () => M.thorn(A, K.p.cx + rnd(-10, 10), K.p.body.y - 10, PI / 2 + rnd(-0.6, 0.6), { m: N.lt, p: 1, speed: 420, life: 0.5 })); } },
  },
  "W05+M22": {
    n: "독김 창",
    d: "찌른 줄을 따라 독 김이 가늘게 남아, 그 안의 적이 중독된다. 특수: 착지 자리 둘레에 독구름이 고리처럼 피어난다",
    strike(A, K, C) { const q = tipOf(K); for (let i = 0; i < 4; i++) A.puff("smoke", K.p.cx + fd(K) * (14 + i * 12), q.y + rnd(-3, 3), 1, "poison"); U.every(K, "pc", 500) && A.cloud(q.x, q.y, 16, 1.2, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (const dx of [-44, 0, 44]) A.cloud(lx(K) + dx, lg(K) - 18, 26, 3, { m: N.dot * 0.7, el: "poison", st: { poison: 1 } }); } },
  },
  "W05+M23": {
    n: "썩은 창",
    d: "꿰뚫린 상처가 썩어 파리가 꼬이고 방어가 깎인다. 특수: 내리꽂은 자리에서 썩은 즙이 튀어, 둘레 적들이 썩는다",
    L: (A, t, C) => once(C, "r") && M.rot(A, t, { p: 0.15 }),
    sp: { ph(A, K, c, ph) { if (land(ph)) { A.puff("drop", lx(K), lg(K) - 6, 14, "poison"); A.K.tin(lx(K), lg(K) - 16, 70).forEach((t) => (M.rot(A, t, { p: 0.4 }), A.hit(t, N.md, { el: "poison" }))); } } },
  },
  "W05+M24": {
    n: "독방울 창",
    d: "창끝에서 독이 떨어져, 찌른 앞자리에 독 웅덩이가 고인다(세 번째 찌르기). 특수: 착지 자리에 넓은 독 늪이 깔린다",
    strike(A, K, C) { U.lastHit(C, K) ? A.pool(tipOf(K).x, 24, 2.5, { m: N.tick, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }) : A.puff("drop", tipOf(K).x, tipOf(K).y, 2, "poison"); },
    sp: { ph(A, K, c, ph) { land(ph) && A.pool(lx(K), 60, 4.5, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: lg(K) - 4 }); } },
  },
  "W05+B04": {
    n: "주머니 퉁기는 창",
    d: "세 번째 찌르기가 역병 주머니를 창끝에 꿰어 앞으로 퉁겨 던진다 — 떨어진 자리에서 터져 독 늪과 독 김이 퍼진다. 특수: 주머니를 창끝에 꿰고 내리꽂아 착지 자리에서 터뜨린다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = tipOf(K); M.sack(A, q.x, q.y, fwd(K, -0.6), { speed: 330, m: N.md, r: 36, dur: 3 }); } },
    sp: {
      tick(A, K, c) { c.ph === 2 && U.held(A, K, "sk", { el: "poison", at: under, key: () => ART.sack(A.sc), bob: 0 }); },
      ph(A, K, c, ph) { if (land(ph)) { K.st.sk?.drop(); M.sackBurst(A, lx(K), lg(K) - 8, { m: N.sp, r: 56, dur: 4 }); } },
      end(A, K) { K.st.sk?.drop(); },
    },
  },
  "W05+M25": {
    n: "빛 투창",
    d: "세 번째 찌르기에 빛의 투창을 멀리 던진다 — 줄 선 적을 꿰뚫는다(죽지 않는 것에게 두 배). 특수: 정점에서 앞 아래로 빛의 창이 비처럼 쏟아진다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = tipOf(K, 0.6), P = M.lightLance(A, q.x, q.y, fwd(K, 0), { m: N.md, speed: 640, life: 0.6 }); P.s.setScale(1.4, 1.1); } },
    sp: { ph(A, K, c, ph) { if (apex(ph)) for (let i = 0; i < 5; i++) A.later(i * 50, () => M.lightLance(A, K.p.cx + fd(K) * (i * 12 - 10), K.p.body.y - 10, PI / 2 - fd(K) * (0.6 - i * 0.12), { m: N.md, speed: 600, life: 0.5 })); } },
  },
  "W05+M26": {
    n: "은총 창",
    d: "꿰뚫린 적에게서 빛 알갱이가 빠져나와 창대를 타고 내 몸으로 날아온다. 특수: 착지 자리에서 빛이 터지고, 둘레 적들에게서 빛 알갱이가 몰려와 크게 회복된다",
    L(A, t, C) { once(C, "m") && M.motes(A, tx(t), ty(t), 1, N.heal); },
    sp: { ph(A, K, c, ph) { if (land(ph)) { A.rays(lx(K), lg(K) - 14, 60, "light", 12); A.K.tin(lx(K), lg(K) - 14, 90).forEach((t) => (A.hit(t, N.md, { el: "light", undead: 2 }), M.motes(A, tx(t), ty(t), 2, N.heal))); } } },
  },
  "W05+M27": {
    n: "섬광 창",
    d: "세 번째 찌르기 끝에서 창끝이 번쩍여, 꿰뚫린 적이 눈이 부셔 멈칫한다. 특수: 정점에서 아래를 겨눈 창끝이 해처럼 번쩍여, 아래의 적들이 눈이 먼다",
    strike(A, K, C) { if (U.lastHit(C, K)) { const q = tipOf(K, 1.05); A.flash(q.x, q.y, 26, "light", 200), A.rays(q.x, q.y, 24, "light", 8); lineFoes(A, K, U.reach(K) + 10).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.45 }, 0)); } },
    sp: { ph(A, K, c, ph) { apex(ph) && A.flashAll({ x: K.p.cx, y: K.p.body.y + 30, r: 140, stun: 1.4, m: N.md }); } },
  },
  "W05+M28": {
    n: "심판 창",
    d: "세 번째 찌르기가 닿는 끝자리로 심판의 빛기둥이 내리꽂힌다. 특수: 착지 자리 양옆으로 빛기둥이 차례로 내리꽂힌다",
    strike(A, K, C) { U.lastHit(C, K) && A.pillar(K.p.cx + fd(K) * (U.reach(K) + 10), { m: N.md, delay: 140, w: 10, y: K.p.body.y }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) [-1, 1, -2, 2].forEach((k, i) => A.pillar(lx(K) + k * 34, { m: N.md, delay: 80 + i * 100, w: 11, y: lg(K) })); } },
  },
  "W05+M29": {
    n: "그림자 창",
    d: "세 번째 찌르기에 창 그림자가 땅에서 떨어져 나와 그림자 구가 되어 적을 쫓는다. 특수: 착지 충격에 그림자 구 넷이 사방으로 튀어나가 적들을 쫓는다",
    strike(A, K, C) { U.lastHit(C, K) && M.shadowBall(A, tipOf(K).x, K.p.body.y - 4, fwd(K, -0.4), { s: 1, speed: 220, m: N.md, home: 4 }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (let i = 0; i < 4; i++) M.shadowBall(A, lx(K), lg(K) - 14, -PI / 2 + (i - 1.5) * 0.7, { s: 1, speed: 220, life: 2, m: N.md, home: 3.5 }); } },
  },
  "W05+M30": {
    n: "흡혼 창",
    d: "꿰뚫린 적의 넋이 창대를 타고 빨려 들어 체력을 채운다. 특수: 착지 둘레 적들의 넋이 한꺼번에 뽑혀 날아온다",
    L(A, t, C) { once(C, "s") && M.souls(A, t, 1, N.heal * 0.8); },
    sp: { ph(A, K, c, ph) { if (land(ph)) A.K.tin(lx(K), lg(K) - 16, 90).forEach((t) => (A.hit(t, N.md, { el: "dark" }), M.souls(A, t, 2, N.heal))); } },
  },
  "W05+M31": {
    n: "낙인 창",
    d: "찌를 때마다 찔린 적 머리 위에 저주 낙인이 새겨진다(5겹 · 겹마다 받는 피해 증가). 특수: 내리꽂는 충격이 둘레 적들의 낙인을 한꺼번에 터뜨린다",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: { ph(A, K, c, ph) { if (land(ph)) A.K.tin(lx(K), lg(K) - 16, 110).forEach((t, i) => A.later(i * 60, () => M.brandPop(A, t, N.md) || M.brand(A, t, 2))); } },
  },
  "W05+M32": {
    n: "어둠손 창",
    d: "그림자 손이 꿰뚫린 적을 붙잡아 창끝 앞으로 끌어온다. 특수: 착지 자리에 어둠의 점이 생겨 둘레 적을 빨아들이고, 다 모이면 터진다",
    L(A, t, C, K) { once(C, "h") && !(t._wzSh > U.now()) && ((t._wzSh = U.now() + 1000), M.shadowHand(A, t, { m: N.tick, hold: 0.35, pullTo: tipOf(K).x })); },
    sp: { ph(A, K, c, ph) { land(ph) && A.vortex(lx(K), lg(K) - 20, { r: 130, dur: 1.3, m: N.tick, every: 0.35, force: 1000, boom: 50, bm: N.sp }); } },
  },
};
// 빙벽 밀기: 찔린 벽이 앞으로 미끄러지며 적을 밀어냄
function slideWall(A, K, P, dir) {
  if (P.sliding) return;
  P.sliding = !0;
  P.o.strike = null;
  A.snd("ice", 0.8);
  let d = 0;
  const T = P.o.tick;
  P.e.t = Math.max(P.e.t, 1.2);
  P.o.tick = (P2) => {
    T?.(P2);
    if (d > 150 || A.sc.collider?.solidAtPx?.(P.x + dir * 14, P.y - 20)) return M.shatter(A, P, dir, { shard: N.lt, shards: 6 });
    const v = 6;
    P.x += dir * v, (d += v);
    A.puff("shard", P.x - dir * 10, P.y - 2, 1, "ice");
    for (const t of A.K.trect(P.x - 14, P.x + 14, P.y - 46, P.y + 2)) t.kind !== "boss" && ((t.body.x = P.x + dir * (16 + t.body.w / 2)), (t.body.vx = dir * 200)), U.every(K, "sl" + (t.id ?? tx(t) | 0), 300) && A.hit(t, N.lt, { el: "ice", kb: 0 });
  };
}
