// 무기+마법 조합책: 장검(W01) 줄 — 3연 베기 · 특수 「하늘 가르기」(뛰어올라 비스듬히 내려 베며 떨어지고, 땅에 닿을 때 크게 벰)
//   장검 = 깨끗한 베기 궤적. 마법을 베어 가르고 · 쳐 날리고 · 궤적이 그 마법이 된다 (설계표 docs/plan/wm-design.md) — W01+M01 화구 참도는 run.js 견본
//   특수 단계: ph 0 뛰어오름(땅에서 시작할 때만) → 1 내려 베며 떨어짐 → 2 착지 베기
import { FUSE_FX } from "../../balance.js";
import * as U from "../wmkit.js";
import * as M from "../wmmagic.js";
import * as ART from "../wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, once, rnd } = U;
const front = (K, k = 0.9) => U.tip(K, k, -20);
const ang = (K) => (fd(K) > 0 ? 0 : PI);
const land = (ph) => ph === 2;
const at = (K) => ({ x: K.p.cx + fd(K) * 22, g: K.p.body.y });

export const W01 = {
  "W01+M02": {
    n: "화륜 장검",
    d: "벨 때마다 칼이 그린 궤적이 불꽃 고리 조각으로 남아 타오르고, 세 번째 베기에 조각들이 이어져 온전한 불꽃 고리가 되어 3초 동안 몸 둘레를 돈다. 특수: 뛰어올라 그린 원이 그대로 커다란 불꽃 고리가 되어 내려 벤 자리 둘레에 떨어져, 안에 갇힌 적을 태운다",
    strike(A, K, C) {
      U.arc(A, K, C, "fire", { w: 9, dur: 520 });
      A.area(front(K).x, front(K).y, 22, N.tick, { st: { burn: 1 }, el: "fire" });
      U.lastHit(C, K) && M.flameRing(A, () => ({ x: K.p.cx, y: K.p.cy }), { n: 8, R: 30, dur: 3, m: N.lt, spd: 6 });
    },
    sp: {
      tick(A, K, c) { c.ph === 1 && Math.random() < 0.7 && A.puff("flame", K.p.cx + rnd(-14, 14), K.p.body.y - rnd(10, 40), 2, "fire"); },
      ph(A, K, c, ph) {
        if (!land(ph)) return;
        const { x, g } = at(K);
        M.flameRing(A, () => ({ x, y: g - 26 }), { n: 12, R: 56, dur: 2.5, m: N.md, spd: 4, hr: 14 });
        A.later(2300, () => A.nova(x, g - 20, 60, N.md, { el: "fire", st: { burn: 1 }, snd: "explosion" }));
      },
    },
  },
  "W01+M03": {
    n: "불혀 장검",
    d: "칼날이 불을 뿜는 혀가 된다 — 휘두른 방향으로 불길이 부채꼴로 흩뿌려진다. 특수: 내려 베며 떨어지는 동안 칼끝이 발아래로 불을 뿜어, 착지한 자리가 불바다가 된다",
    strike(A, K, C) {
      const q = front(K, 0.6), a = ang(K) + (C.idx === 1 ? 0.25 : -0.25) * fd(K);
      M.flame(A, () => front(K, 0.6), a, { n: 5, dur: 0.18, len: 62, m: N.tick });
      A.puff("flame", q.x, q.y, 5, "fire");
    },
    sp: {
      tick(A, K, c) { c.ph === 1 && U.every(K, "dj", 90) && M.flame(A, () => ({ x: K.p.cx + fd(K) * 8, y: K.p.body.y - 10 }), PI / 2 + fd(K) * 0.3, { n: 2, dur: 0.1, len: 50, m: N.tick }); },
      ph(A, K, c, ph) { if (land(ph)) { const { x, g } = at(K); A.pool(x, 50, 3, { m: N.dot, st: { burn: 1 }, y: g - 4 }); U.burst(A.sc, "fire", 2, x, g - 14); A.area(x, g - 14, 46, N.md, { el: "fire", st: { burn: 2 } }); } },
    },
  },
  "W01+M04": {
    n: "유성 쳐내기 장검",
    d: "세 번째 베기에 하늘에서 작은 운석이 칼 앞으로 떨어져 내려오고, 칼이 그 운석을 정통으로 쳐서 앞으로 날려 보낸다 — 닿은 곳에서 터진다. 특수: 내려 베는 몸이 운석이 되어 불꼬리를 끌며 내리꽂히고, 착지한 자리가 불타는 구덩이가 된다",
    swing(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const d = fd(K), q = front(K, 0.8), s = U.spr(A.sc, ART.meteor(A.sc, 0), q.x + d * 30, q.y - 110, { depth: 27, rot: PI / 2 + 0.3 * d });
      A.sc.tweens.add({ targets: s, x: q.x + d * 8, y: q.y, duration: 150, onComplete: () => {
        const x = s.x, y = s.y;
        s.destroy();
        A.puff("ember", x, y, 10, "fire"), A.shake(2), A.snd("thud", 1);
        U.fly(A, { key: ART.meteor(A.sc, 0), x, y, ang: d > 0 ? 0.05 : PI - 0.05, speed: 520, life: 0.8, r: 9, m: N.lt, el: "fire", face: !0, trail: "fire",
          end: (px, py) => (A.boom(px, py, 34, N.hv, { el: "fire", st: { burn: 1 } }), A.pool(px, 20, 1.2, { m: N.tick, st: { burn: 1 }, y: py + 10 })) });
      } });
    },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 1) return;
        const H = U.held(A, K, "met", { el: "fire", at: (K) => ({ x: K.p.cx, y: K.p.body.y - 18 }), key: () => ART.meteor(A.sc, 1), bob: 0 });
        H.s.setRotation(fd(K) > 0 ? 1.0 : PI - 1.0);
        A.puff("flame", K.p.cx - fd(K) * 10, K.p.body.y - 30, 3, "fire"), A.puff("smoke", K.p.cx - fd(K) * 14, K.p.body.y - 36, 1, "fire");
      },
      ph(A, K, c, ph) {
        if (!land(ph)) return;
        K.st.met?.drop();
        const { x, g } = at(K);
        A.boom(x, g - 10, 60, N.big, { el: "fire", st: { burn: 2 }, cam: 1 });
        A.crack(x, g, 70), A.pool(x, 40, 3, { m: N.dot, st: { burn: 1 }, y: g - 4 });
      },
      end(A, K) { K.st.met?.drop(); },
    },
  },
  "W01+B05": {
    n: "심장 가르는 장검",
    d: "세 번째 베기 앞에 불꽃 심장이 떠올라 고동치고, 칼이 그 심장을 둘로 갈라 두 쪽이 양옆으로 튀어 나가 터진다. 특수: 뛰어오른 정점에서 심장이 칼에 꽂히고, 내려 벤 자리에 박힌 심장이 세 번 크게 고동치다 불바다로 터진다",
    swing(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = front(K, 0.9), s = U.spr(A.sc, ART.heart(A.sc, 1), q.x, q.y - 4, { depth: 28 });
      A.sc.tweens.add({ targets: s, scale: 1.25, duration: 60, yoyo: !0, repeat: 1 });
      A.later(170, () => {
        const x = s.x, y = s.y;
        s.destroy();
        A.slash(x, y, 16, -1.4, 1.4, "fire", 4, 200);
        for (const dd of [-1, 1]) {
          const h = U.spr(A.sc, ART.heart(A.sc, 0), x, y, { depth: 28 }).setCrop(dd < 0 ? 0 : 16, 0, 16, 32);
          U.fly(A, { s: h, x, y, vx: fd(K) * 120 + dd * 60, vy: dd * 160 - 60, grav: 600, life: 0.5, r: 8, m: N.tick, el: "fire", spinV: dd * 8, terrain: !1,
            end: (px, py) => A.boom(px, py, 30, N.md, { el: "fire", st: { burn: 1 } }) });
        }
      });
    },
    sp: {
      tick(A, K, c) { c.ph === 1 && U.held(A, K, "hrt", { el: "fire", at: (K) => front(K, 0.5), key: () => ART.heart(A.sc, 1), bob: 0 }); },
      ph(A, K, c, ph) {
        if (!land(ph)) return;
        K.st.hrt?.drop();
        const { x, g } = at(K);
        M.heart(A, K, x, g - 14, { s: 2, n: 3, every: 0.45, m: N.md, R: 50 });
      },
      end(A, K) { K.st.hrt?.drop(); },
    },
  },
  "W01+M05": {
    n: "빙창 쳐내기 장검",
    d: "벨 때마다 궤적을 따라 얼음 창이 맺혀 공중에 멈춰 선다. 세 번째 베기가 멈춰 선 창들을 한꺼번에 쳐서 앞으로 날린다 — 창은 늘어선 적을 꿰어 얼린다. 특수: 뛰어오른 정점에서 휘두른 칼에서 아래로 얼음 창 비가 쏟아진다",
    strike(A, K, C) {
      const L = (K.st.ln = (K.st.ln ?? []).filter((s) => s.active));
      if (!U.lastHit(C, K)) {
        if (L.length >= 4) return;
        const d = fd(K), q = front(K, 0.7), s = U.spr(A.sc, ART.iceLance(A.sc), q.x, q.y + (C.idx ? 8 : -10), { depth: 27, flip: d < 0, alpha: 0 });
        A.sc.tweens.add({ targets: s, alpha: 1, duration: 80 });
        A.puff("shard", s.x, s.y, 4, "ice");
        L.push(s);
        A.later(1800, () => s.active && (A.puff("mist", s.x, s.y, 3, "ice"), s.destroy()));
        return;
      }
      L.forEach((s, i) => { const x = s.x, y = s.y; s.destroy(); A.later(i * 50, () => M.iceLance(A, x, y, ang(K), { m: N.lt * 1.4, speed: 600 })); });
      K.st.ln = [];
      L.length && (A.snd("ice", 0.8), A.shake(2));
    },
    sp: {
      ph(A, K, c, ph) {
        if (ph !== 1 || c._r) return;
        c._r = 1;
        const x0 = K.p.cx + fd(K) * 30;
        for (let i = 0; i < 6; i++) A.later(i * 50, () => M.iceLance(A, x0 + fd(K) * (i * 14 - 20) + rnd(-6, 6), K.p.body.y - 20, PI / 2 + fd(K) * 0.15, { m: N.md, speed: 520, life: 0.6, pierce: 2 }));
      },
      tick(A, K, c) { c.ph === 1 && !c._r && W01["W01+M05"].sp.ph(A, K, c, 1); },
    },
  },
  "W01+M06": {
    n: "서릿발 장검",
    d: "칼끝이 땅을 스칠 때마다 서리가 바닥을 타고 앞으로 번져, 작은 얼음 가시가 돋은 자리를 밟은 적이 굼떠진다. 특수: 착지 충격이 세 겹 서리 파동이 되어 퍼진다",
    strike(A, K, C) { M.frostWave(A, K.p.cx + fd(K) * 18, K.p.body.y, fd(K), { n: C.idx === 2 ? 6 : 3, m: N.tick, gap: 15 }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) { const { x, g } = at(K); [0, 150, 300].forEach((ms, i) => A.later(ms, () => A.nova(x, g - 10, 50 + i * 30, N.md, { el: "ice", st: { chill: 2 }, snd: i ? 0 : "ice" }))); } } },
  },
  "W01+M07": {
    n: "빙벽 가르기 장검",
    d: "세 번째 베기가 앞에 얼음벽을 세운다(적과 투사체를 막음). 그 벽을 칼로 베면 벽이 두 쪽으로 갈라져 앞으로 미끄러지며 적을 밀어낸다. 특수: 내려 베기 직전 착지 자리 앞에 얼음벽이 솟고, 착지 베기가 벽째 갈라 얼음 파편이 앞으로 쏟아진다",
    strike(A, K, C) {
      if (!U.lastHit(C, K) || (K.st.props ?? []).some((P) => !P.dead)) return;
      M.iceWall(A, K, K.p.cx + fd(K) * 46, K.p.body.y, { life: 5, rise: N.lt, strike: (A2, K2, P, dir) => splitWall(A2, P, dir) });
    },
    sp: {
      ph(A, K, c, ph) {
        if (ph === 1 || (ph === 2 && !c._w)) c._w = M.iceWall(A, K, K.p.cx + fd(K) * 44, K.p.body.y, { life: 4, rise: 0 });
        if (land(ph)) A.later(40, () => c._w && !c._w.dead && M.shatter(A, c._w, fd(K), { shard: N.md, shards: 9 }));
      },
    },
  },
  "W01+M08": {
    n: "서리별 장검",
    d: "벨 때마다 칼에서 서리 구슬이 떨어져 몸 둘레를 돈다(최대 셋). 세 번째 베기가 모인 구슬을 하나씩 쳐서 앞으로 날린다 — 천천히 날며 둘레를 얼린다. 특수: 내려 베는 길을 따라 서리 구슬을 줄줄이 흘리고, 착지하는 순간 흘린 구슬이 모두 터진다",
    strike(A, K, C) {
      const S = U.stash(A, K, "orb", { el: "ice", max: 3, life: 4, key: () => U.orbKey(A.sc, "ice", 1), pos: (K, i, n) => { const a = A.sc.time.now / 300 + (i / Math.max(1, n)) * PI * 2; return { x: K.p.cx + Math.cos(a) * 26, y: K.p.cy + Math.sin(a) * 18 }; } });
      if (!U.lastHit(C, K)) return void S.add(1);
      S.take((s, x, y, i) => (s.destroy(), A.later(i * 90, () => M.frostOrb(A, front(K).x, front(K).y, ang(K) + (i - 1) * 0.12, { s: 1, speed: 230, life: 1.3, m: N.md, R: 30, dm: N.tick }))));
    },
    sp: {
      tick(A, K, c) {
        if (c.ph !== 1 || !U.every(K, "fo", 70)) return;
        const s = U.spr(A.sc, U.orbKey(A.sc, "ice", 0), K.p.cx, K.p.body.y - 20, { depth: 27 });
        (c._fo ??= []).push(s);
      },
      ph(A, K, c, ph) { if (land(ph)) (c._fo ?? []).forEach((s, i) => A.later(60 + i * 40, () => { const x = s.x, y = s.y; s.destroy(); M.pop(A, "ice", x, y, 1, N.lt * 1.5); })), (c._fo = []); },
      end(A, K, c) { (c._fo ?? []).forEach((s) => s.destroy()); },
    },
  },
  "W01+M09": {
    n: "섬광 궤적 장검",
    d: "벨 때마다 궤적 끝에서 번개 화살이 베기 방향 그대로 튀어 나가 늘어선 적을 꿰뚫는다. 특수: 하늘에서 내려 벤 대각선 그대로 번개 화살 하나가 땅까지 꽂혀, 그 줄 위의 적을 모두 지진다",
    strike(A, K, C) { const q = front(K, 0.8), a = ang(K) + fd(K) * (C.idx === 1 ? -0.18 : C.idx === 2 ? 0.12 : 0.05); M.zapLine(A, q.x, q.y, a, { len: 150, m: N.lt, w: 2 }); },
    sp: {
      tick(A, K, c) { if (c.ph === 1) (c.x0 ??= K.p.cx), (c.y0 ??= K.p.body.y - 30); },
      ph(A, K, c, ph) {
        if (!land(ph)) return;
        const x0 = c.x0 ?? K.p.cx - fd(K) * 60, y0 = (c.y0 ?? K.p.body.y - 90) - 60, x1 = K.p.cx + fd(K) * 50, y1 = K.p.body.y;
        M.zapLine(A, x0 - fd(K) * 30, y0, Math.atan2(y1 - y0, x1 - x0 + fd(K) * 30), { len: Math.hypot(x1 - x0, y1 - y0) + 40, m: N.sp, w: 5, st: { stun: 0.4 } });
        U.burst(A.sc, "lightning", 2, x1, y1 - 10), A.shake(4);
      },
    },
  },
  "W01+M10": {
    n: "벼락받이 장검",
    d: "세 번째 베기에 칼을 치켜들면 하늘에서 벼락이 칼에 떨어지고, 휘둘러 내린 칼에서 그 벼락이 앞의 적에게 꺾여 내리친다. 특수: 뛰어오른 정점에서 벼락을 칼로 받아 내려 베면, 착지 자리 앞으로 벼락 세 줄기가 연달아 내리친다",
    swing(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = U.tip(K, 0.3, -44);
      A.bolt(q.x + rnd(-6, 6), q.y - 150, q.x, q.y, "lightning", 4, 200), A.puff("spark", q.x, q.y, 10, "lightning"), A.snd("lightning", 0.6);
    },
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const t = U.nearFoe(A, front(K).x + fd(K) * 20, K.p.cy, 80), q = front(K, 0.9);
      t ? (A.bolt(q.x, q.y, tx(t), ty(t), "lightning", 3, 200), A.hit(t, N.hv, { el: "lightning", st: { stun: 0.3 } }), U.burst(A.sc, "lightning", 1, tx(t), ty(t))) : A.bolt(q.x, q.y, q.x + fd(K) * 50, K.p.body.y, "lightning", 3, 200);
    },
    sp: {
      tick(A, K, c) { if (c.ph === 1 && !c._b) { c._b = 1; const q = U.tip(K, 0.2, -40); A.bolt(q.x, q.y - 160, q.x, q.y, "lightning", 5, 240), A.snd("lightning", 0.8), A.shake(2); } },
      ph(A, K, c, ph) { if (land(ph)) for (let i = 0; i < 3; i++) M.thunder(A, K.p.cx + fd(K) * (30 + i * 34), { m: N.md, delay: 80 + i * 120, y: K.p.body.y, cloud: 0, st: { stun: 0.3 } }); },
    },
  },
  "W01+M11": {
    n: "연뇌 장검",
    d: "벤 적에게서 번개가 꺾여 곁의 적 하나에게 옮아간다. 특수: 착지 베기에서 번개가 땅을 타고 둘레 적들 사이를 다섯 번 튀어 다닌다",
    L(A, t, C) { once(C, "c") && A.chain(tx(t), ty(t), 1, { el: "lightning", m: N.lt, r: 90 }); },
    sp: { ph(A, K, c, ph) { land(ph) && A.chain(K.p.cx + fd(K) * 20, K.p.body.y - 10, 5, { el: "lightning", m: N.md, gap: 70, r: 150 }); } },
  },
  "W01+M12": {
    n: "뇌구 타구 장검",
    d: "벤 자리에 번개 구슬이 맺혀 떠서 가까운 적을 지진다. 그 구슬을 칼로 베면 쳐 날려져, 날아가는 동안 지나는 적을 지지고 끝에서 터진다. 특수: 착지 자리에 큰 번개 구슬이 박혀 2.5초 동안 둘레를 지진다",
    L(A, t, C, K) {
      if (!once(C, "o") || (K.st.props ?? []).filter((P) => !P.dead && P.o.kind === "orb").length >= 2) return;
      const s = U.spr(A.sc, U.orbKey(A.sc, "lightning", 1), tx(t), ty(t) - 10, { depth: 27 });
      U.prop(A, K, { s, kind: "orb", x: tx(t), y: ty(t) - 10, w: 20, h: 20, origin: [0.5, 0.5], life: 3, cap: 6,
        tick: (P) => { if (U.every(K, "oz" + P.x.toFixed(0), 450)) { const e = U.nearFoe(A, P.x, P.y, 60); e && (A.bolt(P.x, P.y, tx(e), ty(e), "lightning", 1, 120), A.hit(e, N.tick, { el: "lightning", kb: 20 })); } },
        strike: (A2, K2, P, dir) => { P.kill("bat"); U.fly(A2, { key: U.orbKey(A2.sc, "lightning", 1), x: P.x, y: P.y, vx: dir * 420, vy: -30, life: 0.8, r: 10, m: N.md, el: "lightning", pierce: 9, cd: 0.3,
          tick: (Q) => U.every(K2, "bz", 80) && A2.bolt(Q.x, Q.y, Q.x + rnd(-20, 20), Q.y + rnd(-16, 16), "lightning", 1, 90), end: (px, py) => M.pop(A2, "lightning", px, py, 2, N.md) }); A2.snd("crit", 1.2); } });
    },
    sp: { ph(A, K, c, ph) { land(ph) && M.sparkOrb(A, K.p.cx + fd(K) * 24, K.p.body.y - 22, { s: 2, dur: 2.5, every: 0.25, m: N.lt, r: 90, n: 2 }); } },
  },
  "W01+M13": {
    n: "풍인 장검",
    d: "휘두를 때마다 초승달 모양 바람 칼날이 앞으로 날아가 늘어선 적을 벤다(세 번째는 크게). 특수: 착지 베기에서 양쪽으로 바람 칼날이 땅을 스치며 날아간다",
    strike(A, K, C) { const q = front(K, 0.7); M.windBlade(A, q.x, q.y + (C.idx === 1 ? -4 : 2), ang(K), { m: U.lastHit(C, K) ? N.md : N.lt, speed: 440, life: U.lastHit(C, K) ? 0.6 : 0.4 }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) A.later(i * 80, () => M.windBlade(A, K.p.cx + d * 10, K.p.body.y - 10, d > 0 ? 0 : PI, { m: N.md, speed: 420, life: 0.6 })); } },
  },
  "W01+M14": {
    n: "선풍 장검",
    d: "세 번째 베기가 칼날 앞에 회오리를 세워, 둘레의 적을 그 회오리 속으로 끌어당긴다. 특수: 회오리를 감고 떨어져, 착지한 자리에서 회오리가 일어 앞으로 나아가며 적을 휘말아 간다",
    strike(A, K, C) { U.lastHit(C, K) && A.tornado(front(K, 1.1).x, { vx: 0, dur: 1.2, scale: 0.75, m: N.tick, force: 900, lift: -80 }); },
    sp: {
      tick(A, K, c) { c.ph === 1 && A.spiral(K.p.cx, K.p.body.y - 20, 22, "wind"); },
      ph(A, K, c, ph) { land(ph) && A.tornado(K.p.cx + fd(K) * 16, { vx: 140, dur: 2, scale: 1.05, m: N.dot * 2, force: 1100, lift: -140 }); },
    },
  },
  "W01+M15": {
    n: "칼바람 장검",
    d: "베기마다 넓은 칼면으로 바람을 쳐, 맞은 적이 돌풍에 크게 밀려 나간다. 특수: 착지 순간 앞으로 큰 돌풍이 몰아쳐 적과 날아오던 투사체를 멀리 날려 버린다",
    strike(A, K, C) { A.gust({ x: K.p.cx, y: K.p.body.y - 10, dir: fd(K), w: U.lastHit(C, K) ? 90 : 56, m: N.tick, kb: 380, up: 80 }); },
    sp: { ph(A, K, c, ph) { land(ph) && A.gust({ x: K.p.cx, y: K.p.body.y - 10, dir: fd(K), w: 190, m: N.sp, kb: 720, up: 220 }); } },
  },
  "W01+M16": {
    n: "솟바람 장검",
    d: "세 번째 올려베기에 베인 적의 발밑에서 바람 기둥이 솟아 높이 띄운다. 특수: 발밑 기류를 타고 더 높이 솟구치고, 내려 벨 때 아래의 적들을 바람으로 띄워 올린다",
    L(A, t, C, K) { U.lastHit(C, K) && once(C, "u") && A.updraft({ x: tx(t), gy: gy(t), self: 0, m: N.lt, up: 480, r: 32 }); },
    sp: {
      start(A, K, c) { if (c.ph === 0) (K.p.body.vy = -560), A.updraft({ x: K.p.cx, gy: K.p.body.y, self: 0, m: 0, r: 30 }); },
      ph(A, K, c, ph) { land(ph) && A.updraft({ x: K.p.cx + fd(K) * 20, gy: K.p.body.y, self: 0, m: N.sp, up: 560, r: 64 }); },
    },
  },
  "W01+M17": {
    n: "바위 쳐내기 장검",
    d: "세 번째 베기가 땅을 긁어 바윗덩이를 퍼 올리고, 그대로 쳐서 앞으로 날린다. 특수: 착지 베기에 앞의 땅에서 바위가 솟는다 — 그 바위를 칼로 베면 앞으로 날아간다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = front(K, 0.8);
      A.puff("rock", q.x, K.p.body.y, 10, "earth"), A.shake(2);
      M.rockFly(A, q.x, K.p.body.y - 14, fd(K) > 0 ? -0.35 : PI + 0.35, { speed: 400, m: N.md, mEnd: N.lt, grav: 800 });
    },
    sp: {
      ph(A, K, c, ph) {
        if (!land(ph)) return;
        const x = K.p.cx + fd(K) * 40;
        A.spikes(x, fd(K), 1, { m: N.md, s: 1.2, step: 0 });
        M.boulder(A, K, x, K.p.body.y, { life: 5, strike: (A2, K2, P, dir) => (P.kill("bat"), A2.shake(2), M.rockFly(A2, P.x, P.y - 12, dir > 0 ? -0.2 : PI + 0.2, { speed: 520, m: N.sp, mEnd: N.md, grav: 500, pierce: 3 })) });
      },
    },
  },
  "W01+M18": {
    n: "가시 긋기 장검",
    d: "세 번째 베기에 칼끝이 땅을 긋고, 그 자국을 따라 돌가시가 줄지어 솟는다. 특수: 착지 자리 양옆으로 돌가시가 차례로 솟아 오른다",
    strike(A, K, C) { U.lastHit(C, K) && A.spikes(K.p.cx + fd(K) * 20, fd(K), 4, { m: N.lt, gap: 18, step: 40, s: 1 }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (const d of [-1, 1]) A.spikes(K.p.cx + d * 18, d, 5, { m: N.md, gap: 22, step: 50 }); } },
  },
  "W01+M19": {
    n: "땅울림 장검",
    d: "베기마다 칼끝이 땅을 때린 자리가 울려, 둘레의 적이 튀어 오른다. 특수: 착지 베기로 땅이 양쪽으로 크게 갈라지며 금을 따라 돌이 튄다",
    strike(A, K, C) {
      const x = front(K, 0.9).x, g = K.p.body.y;
      A.puff("rock", x, g, 3, "earth"), A.crack(x, g, 14 + C.idx * 8, "earth");
      A.K.trect(x - 26, x + 26, g - 30, g + 4).forEach((t) => A.hit(t, N.tick, { el: "earth", up: 200 + C.idx * 60, kb: 20 }));
    },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (const d of [-1, 1]) M.fissure(A, K.p.cx, K.p.body.y, d, { n: 6, m: N.md, gap: 22, shake: 5 }); } },
  },
  "W01+M20": {
    n: "돌손 장검",
    d: "세 번째 베기에 땅에서 돌손이 솟아, 베인 적을 움켜쥐고 높이 던져 올린다. 특수: 착지 순간 둘레의 땅에서 돌손들이 솟아 가까운 적들을 붙잡는다",
    L(A, t, C, K) {
      if (!U.lastHit(C, K) || !once(C, "h")) return;
      A.hand(tx(t), { t, m: N.lt, grab: 0.2, scale: 1 });
      A.later(180, () => t.kind !== "boss" && !t.dead && ((t.body.vy = -520), (t.body.vx = fd(K) * 60)));
    },
    sp: { ph(A, K, c, ph) { if (land(ph)) A.K.near(K.p.cx, K.p.body.y - 20, 120, 4).forEach((t, i) => A.later(i * 60, () => A.hand(tx(t), { t, m: N.md, grab: 1.5 }))); } },
  },
  "W01+M21": {
    n: "독침 흩뿌리는 장검",
    d: "벨 때마다 칼날에서 독침이 짧은 부채꼴로 흩뿌려져 박힌다. 특수: 내려 베며 떨어지는 동안 발아래로 독침이 비처럼 쏟아진다",
    strike(A, K, C) { const q = front(K, 0.6); for (let i = 0; i < 3; i++) M.thorn(A, q.x, q.y, ang(K) + (i - 1) * 0.22 + (C.idx === 1 ? -0.1 : 0.1) * fd(K), { m: N.tick, p: 1, life: 0.35 }); },
    sp: { tick(A, K, c) { c.ph === 1 && U.every(K, "tr", 60) && M.thorn(A, K.p.cx + rnd(-10, 10), K.p.body.y - 10, PI / 2 + rnd(-0.4, 0.4), { m: N.lt, p: 2, speed: 420, life: 0.4 }); } },
  },
  "W01+M22": {
    n: "독무 장검",
    d: "휘두른 궤적에 독안개가 남아 잠시 떠 있으며 그 안의 적을 중독시킨다. 특수: 착지 베기로 독구름이 크게 퍼져 오래 남는다",
    strike(A, K, C) { const q = front(K, 0.7); U.every(K, "cl", 500) && A.cloud(q.x, q.y, 18 + C.idx * 4, 1.4, { m: N.tick * 0.5, el: "poison", st: { poison: 1 } }); },
    sp: { ph(A, K, c, ph) { land(ph) && (A.cloud(K.p.cx + fd(K) * 20, K.p.body.y - 20, 56, 4, { m: N.dot, el: "poison", st: { poison: 1 } }), U.burst(A.sc, "poison", 2, K.p.cx + fd(K) * 20, K.p.body.y - 16)); } },
  },
  "W01+M23": {
    n: "부패 궤적 장검",
    d: "세 번째 베기 궤적이 썩은 초록 호로 남아 1초 동안 떠 있고, 닿는 적의 몸이 썩어 파리가 꼬이며 방어가 깎인다. 특수: 착지한 자리 땅이 썩어 들어가 둘레 적에게 썩음이 번진다",
    strike(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = front(K, 0.6);
      U.arc(A, K, C, "poison", { w: 10, dur: 900 });
      A.K.ent({ dur: 1, tk: 0, upd: (e, dt) => { if ((e.tk -= dt) > 0) return; e.tk = 0.3; A.puff("drop", q.x + rnd(-14, 14), q.y + rnd(-14, 10), 2, "poison"); A.K.tin(q.x, q.y, 28).forEach((t) => M.rot(A, t, { p: 0.3 })); } });
    },
    L: (A, t) => M.rot(A, t, { p: 0.15 }),
    sp: { ph(A, K, c, ph) { if (land(ph)) { const { x, g } = at(K); A.pool(x, 54, 3, { m: N.dot, el: "poison", fx: "drop", st: { poison: 1 }, y: g - 4, each: (t) => M.rot(A, t, { p: 0.35 }) }); A.K.tin(x, g - 16, 60).forEach((t) => (M.rot(A, t, { p: 0.4 }), A.hit(t, N.md, { el: "poison" }))); } } },
  },
  "W01+M24": {
    n: "늪 긋기 장검",
    d: "세 번째 베기에 칼끝이 땅을 그은 자국에 독 늪이 고여, 밟은 적이 둔해지고 중독된다. 특수: 착지 자리에 넓은 독 늪이 깔린다",
    strike(A, K, C) { U.lastHit(C, K) && A.pool(K.p.cx + fd(K) * 34, 34, 3, { m: N.tick, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }); },
    sp: { ph(A, K, c, ph) { land(ph) && A.pool(K.p.cx + fd(K) * 10, 70, 5, { m: N.dot, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: K.p.body.y - 4 }); } },
  },
  "W01+B04": {
    n: "역병 가르는 장검",
    d: "세 번째 베기 앞에 역병 주머니가 떠오르고, 칼이 그 주머니를 갈라 독이 앞으로 쏟아진다. 특수: 주머니를 쥐고 뛰어올라, 착지 자리에 내리찍어 터뜨린다 — 독 늪과 독 김이 퍼진다",
    swing(A, K, C) {
      if (!U.lastHit(C, K)) return;
      const q = front(K, 0.9), s = U.spr(A.sc, ART.sack(A.sc), q.x, q.y - 4, { depth: 28 });
      A.later(150, () => { const x = s.x, y = s.y; s.destroy(); A.slash(x, y, 12, -1.3, 1.3, "poison", 4, 200); U.burst(A.sc, "poison", 1, x, y); A.stream({ n: 6, dur: 0.4, len: 80, m: N.lt * 0.6, st: { poison: 2 }, from: () => ({ x, y }), ang: ang(K), el: "poison", fx: "drop" }); });
    },
    sp: {
      tick(A, K, c) { c.ph < 2 && U.held(A, K, "sk", { el: "poison", at: (K) => front(K, 0.5), key: () => ART.sack(A.sc) }); },
      ph(A, K, c, ph) { if (land(ph)) { K.st.sk?.drop(); M.sackBurst(A, K.p.cx + fd(K) * 20, K.p.body.y - 10, { m: N.sp, r: 60, dur: 4 }); } },
      end(A, K) { K.st.sk?.drop(); },
    },
  },
  "W01+M25": {
    n: "광검",
    d: "베기마다 칼이 지나간 자리에 빛의 궤적이 남아, 한 박자 늦게 같은 자리를 한 번 더 벤다(죽지 않는 것에게 두 배). 특수: 하늘에서 내려 벤 궤적이 빛의 창이 되어 사선으로 땅에 꽂힌다",
    strike(A, K, C) {
      const q = front(K, 0.6);
      A.later(160, () => { U.arc(A, K, C, "light", { w: 8, dur: 260 }); A.area(q.x, q.y, 26, N.lt, { el: "light", undead: 2 }); });
    },
    sp: {
      tick(A, K, c) { c.ph === 1 && ((c.x0 ??= K.p.cx), (c.y0 ??= K.p.body.y - 30)); },
      ph(A, K, c, ph) {
        if (!land(ph)) return;
        const x0 = (c.x0 ?? K.p.cx) - fd(K) * 40, y0 = (c.y0 ?? K.p.body.y - 80) - 50;
        M.lightLance(A, x0, y0, Math.atan2(K.p.body.y - y0, K.p.cx + fd(K) * 40 - x0), { m: N.sp, speed: 700, life: 0.5 });
        A.later(150, () => (A.rays(K.p.cx + fd(K) * 40, K.p.body.y - 8, 50, "light", 12), A.area(K.p.cx + fd(K) * 40, K.p.body.y - 10, 40, N.md, { el: "light", undead: 2 })));
      },
    },
  },
  "W01+M26": {
    n: "은총 장검",
    d: "벤 적에게서 빛 알갱이가 빠져나와 내 몸으로 날아와 체력을 조금씩 채운다. 특수: 착지 자리에서 빛이 터지고, 둘레의 모든 적에게서 빛 알갱이가 날아와 크게 회복된다",
    L(A, t, C) { once(C, "m") && M.motes(A, tx(t), ty(t), 1, N.heal); },
    sp: { ph(A, K, c, ph) { if (land(ph)) { const x = K.p.cx + fd(K) * 20; A.rays(x, K.p.body.y - 14, 60, "light", 12); A.K.tin(x, K.p.body.y - 14, 80).forEach((t) => (A.hit(t, N.md, { el: "light", undead: 2 }), M.motes(A, tx(t), ty(t), 2, N.heal))); } } },
  },
  "W01+M27": {
    n: "섬광 장검",
    d: "칼날이 번쩍여 벤 적이 이따금 눈이 멀어 멈칫한다. 특수: 뛰어오른 정점에서 칼이 해처럼 빛나고, 내려 베는 순간 큰 섬광이 터져 둘레의 적들이 눈이 먼다",
    L(A, t) { if (t._wzFl > U.now()) return; t._wzFl = U.now() + 2400; A.flash(tx(t), ty(t), 18, "light", 160); t.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0); },
    sp: {
      tick(A, K, c) { if (c.ph === 1) { const q = U.tip(K, 0.4, -36); A.rays(q.x, q.y, 18, "light", 6); } },
      ph(A, K, c, ph) { land(ph) && A.flashAll({ x: K.p.cx + fd(K) * 20, y: K.p.body.y - 20, r: 130, stun: 1.4, m: N.md }); },
    },
  },
  "W01+M28": {
    n: "심판 장검",
    d: "세 번째 베기에 칼끝이 가리킨 앞자리로 심판의 빛기둥이 내리꽂힌다. 특수: 착지 자리 앞으로 빛기둥 셋이 차례로 내리꽂힌다",
    strike(A, K, C) { U.lastHit(C, K) && A.pillar(K.p.cx + fd(K) * 50, { m: N.md, delay: 200, w: 10, y: K.p.body.y }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (let i = 0; i < 3; i++) A.pillar(K.p.cx + fd(K) * (30 + i * 36), { m: N.md, delay: 120 + i * 120, w: 11, y: K.p.body.y }); } },
  },
  "W01+M29": {
    n: "그림자 장검",
    d: "세 번째 베기 궤적에서 그림자 구가 떨어져 나가 가까운 적을 쫓아가 문다. 특수: 착지 자리 땅에서 그림자 구 둘이 솟아올라 적들을 쫓아다닌다",
    strike(A, K, C) { U.lastHit(C, K) && M.shadowBall(A, front(K).x, front(K).y, ang(K), { s: 1, speed: 220, m: N.md, home: 4 }); },
    sp: { ph(A, K, c, ph) { if (land(ph)) for (const a of [-PI / 2 - 0.6, -PI / 2 + 0.6]) M.shadowBall(A, K.p.cx + fd(K) * 20, K.p.body.y - 12, a, { s: 2, speed: 200, life: 2.2, m: N.sp, home: 3.5 }); } },
  },
  "W01+M30": {
    n: "흡혼 장검",
    d: "벤 적의 넋이 조금씩 빠져나와 내 몸으로 날아들어 체력을 채운다. 특수: 착지 베기에 둘레 적들의 넋이 한꺼번에 뽑혀 날아온다",
    L(A, t, C) { once(C, "s") && M.souls(A, t, 1, N.heal * 0.8); },
    sp: { ph(A, K, c, ph) { if (land(ph)) A.K.tin(K.p.cx, K.p.body.y - 16, 90).forEach((t) => (A.hit(t, N.md, { el: "dark" }), M.souls(A, t, 2, N.heal))); } },
  },
  "W01+M31": {
    n: "낙인 장검",
    d: "벨 때마다 벤 적의 머리 위에 저주 낙인이 겹겹이 새겨진다(5겹 · 겹마다 받는 피해 증가). 특수: 착지 베기가 둘레 적들의 낙인을 한꺼번에 터뜨린다 — 낙인이 많을수록 크게",
    L(A, t, C) { once(C, "b") && M.brand(A, t, 1); },
    sp: { ph(A, K, c, ph) { if (land(ph)) A.K.tin(K.p.cx, K.p.body.y - 16, 110).forEach((t, i) => A.later(i * 70, () => M.brandPop(A, t, N.md) || M.brand(A, t, 1))); } },
  },
  "W01+M32": {
    n: "어둠손 장검",
    d: "벤 적을 땅에서 솟은 그림자 손이 붙잡아 칼 앞으로 끌어당긴다. 특수: 착지 자리에 어둠의 점이 생겨 둘레의 적을 빨아들이고, 다 모이면 터진다",
    L(A, t, C, K) { once(C, "h") && !(t._wzSh > U.now()) && ((t._wzSh = U.now() + 900), M.shadowHand(A, t, { m: N.lt, hold: 0.35, pullTo: K.p.cx + fd(K) * 24 })); },
    sp: { ph(A, K, c, ph) { land(ph) && A.vortex(K.p.cx + fd(K) * 30, K.p.body.y - 20, { r: 130, dur: 1.4, m: N.tick, every: 0.35, force: 1000, boom: 50, bm: N.sp }); } },
  },
};
// 얼음벽 가르기: 두 쪽으로 갈라져 앞으로 미끄러짐
function splitWall(A, P, dir) {
  const x = P.x, y = P.y - 24;
  P.kill("split");
  A.slash(x, y, 20, -1.5, 1.5, "ice", 4, 200), A.snd("ice", 0.9), A.shake(2);
  for (const k of [0, 1]) {
    const s = U.spr(A.sc, "fz_icewall", x + (k ? 6 : -6), y, { depth: 24 }); s.setCrop((k * s.width) / 2, 0, s.width / 2, s.height);
    U.fly(A, { s, x: x + (k ? 6 : -6), y, vx: dir * (220 + k * 60), vy: k ? -120 : 0, grav: k ? 500 : 0, life: 0.7, r: 14, m: N.md, el: "ice", pierce: 9, kb: 320, spinV: k ? dir * 4 : 0, trail: "ice",
      end: (px, py) => (A.puff("shard", px, py, 10, "ice"), U.burst(A.sc, "ice", 1, px, py)) });
  }
}
