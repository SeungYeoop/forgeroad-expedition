// 무기+무기 융합 형태의 우클릭 특수 (12/13, fusion/wwform.js SPA): specials.js가 도구 묶음(H)을 넘겨 S에 붙인다 — 키 = 융합 그림 F_키
//   갈래 15가지(뱀 회오리 · 뱀 물기 · 걸어 메치기 · 낙하 강타 · 사슬 맷돌 · 꿰뚫어 당기기 · 선풍 · 도약 지진 · 검우 · 회귀 · 섬광 연격 · 띄워 메치기 · 받아치기 · 뒤로 뛰며 일제 사격 · 룬 진)
//   153쌍마다 제 갈래를 쓰고, 그림 · 날 빛(el) · 쏘는 것(shot)은 그 형태 것. 수치 balance.js FORM_SP[갈래] (견본 셋은 SPECIAL[융합 키])
//   몸 장: heroatk4.js SPF가 갈래마다 고른 특수 6장 · 줄 · 사슬 그림은 flexwpn.js가 c.snk(사복검 날) · c.cf(사슬 형태 머리) · c.mt(유성추 공)를 읽어 그린다
import { formSpecials2 } from "./formsp2.js";
import { formSpecials3 } from "./formsp3.js";
import { formSpecials4 } from "./formsp4.js";
import { formSpecials5 } from "./formsp5.js";
import { formSpecials6 } from "./formsp6.js";
import { formSpecials7 } from "./formsp7.js";
import { formSpecials8 } from "./formsp8.js";
import { formSpecials9 } from "./formsp9.js";
import { formSpecials10 } from "./formsp10.js";
import { formSpecials11 } from "./formsp11.js";
import { formSpecials12 } from "./formsp12.js";
import { formSpecials13 } from "./formsp13.js";
import { formSpecials14 } from "./formsp14.js";
import { formSpecials15 } from "./formsp15.js";
import { WW_FORM } from "./fusion/wwform.js";
import { FORM_SP } from "./balance.js";
const TAU = Math.PI * 2;
// 날 빛: 궤적 색 (arcFx) · 입자
const ELC = {
  fire: { edge: 0x8a2a10, mid: 0xff8a30, core: 0xffd890, puff: ["flame", "fire"], ring: 0xff9a40 },
  wind: { edge: 0x2a7a68, mid: 0x5ac0a0, core: 0xe0fff0, puff: ["leaf", "wind"], ring: 0x5ac0a0 },
  arcane: { edge: 0x5a3890, mid: 0xa878e0, core: 0xf6eaff, puff: ["star", "none"], ring: 0xa878e0 },
};
const SHOT_SPR = { arrow3: ["p_arrow", 520, 0], storm: ["p_arrow", 640, 0x8ff0d0], bolt: ["p_bolt", 600, 0], fan3: ["p_bolt", 600, 0], arcane: ["p_arcane", 340, 0xc8a0ff], pages: ["p_orb", 380, 0xf0e6cc], disc: ["p_orb", 440, 0xc4beb2] };

export function formSpecials(H) {
  const { P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, arcFx, SB, VFX, streak, glint, addItem, solid } = H;
  const S = {};
  const lock = (k = 0.8) => (X, c, dt) => { const b = X.p.body; (b.vx *= k), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; };
  const elOf = (F) => ELC[F.el] ?? null;
  const arcO = (F, o = {}) => { const e = elOf(F); return e ? { ...o, edge: e.edge, mid: e.mid, core: e.core } : o; };
  const elPuff = (X, F, x, y, n) => { const e = elOf(F); e && VFX.puff(X.sc, e.puff[0], e.puff[1], x, y, n); };
  const front = (X, d, reach, up = 56) => { const p = X.p, b = p.body; let best = null, bd = reach; for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > 0 && dx < bd && t.body.y > b.y - up && t.body.y - t.body.h < b.y + 4 && ((bd = dx), (best = t)); } return best; };

  // ── 뱀 회오리 (사복검): 날을 풀어 머리 위로 두 바퀴 휘돌려 둘레를 베고, 앞으로 길게 뻗어 꿰뚫은 뒤 다시 맞물린다 ──
  //   몸 장: 0 듦 · 1·2 휘돌림 · 3·4 뻗음 · 5 거둠
  const snakeSpin = (F, B) => ({
    dur: 1.7,
    start(X, c) { c.ph = 0, c.turn = -1, c.snk = { a: -Math.PI / 2, len: 26, lag: 0.004, slack: 0 }, X.snd("swing", 0.8); },
    move: lock(),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 22, T0 = 0.14, TT = 0.3;
      if (c.ph === 0) (c.snk.a = -Math.PI / 2), (c.snk.len = 26 + (B.r - 26) * Math.min(1, c.t / T0)), c.t >= T0 && (c.ph = 1);
      if (c.ph === 1) {
        const u = (c.t - T0) / TT, i = Math.floor(u);
        (c.snk.a = -Math.PI / 2 + d * u * TAU), (c.snk.len = B.r), (c.snk.lag = 0.0025);
        if (i !== c.turn && i < B.turns) {
          (c.turn = i), X.snd("swing", 1.1 + i * 0.15);
          arcFx(sc, cx, cy, B.r + 6, -Math.PI / 2, Math.PI / 2, d, arcO(F, { w: 7, dur: 220 })), arcFx(sc, cx, cy, B.r + 6, Math.PI / 2, Math.PI * 1.5, d, arcO(F, { w: 7, dur: 220 }));
          X.W.hitRadius(cx, cy, B.r + 10, new Set(), P(X, B.spin, { knock: 90, stagger: 0.5, arc: "spin" }));
          elPuff(X, F, cx + d * B.r * 0.7, cy, 4);
        }
        u >= B.turns && ((c.ph = 2), (c.t2 = c.t), X.snd("swingHeavy", 1.3));
      }
      if (c.ph === 2) {
        const k = Math.min(1, (c.t - c.t2) / 0.1);
        (c.snk.a = d > 0 ? 0.02 : Math.PI - 0.02), (c.snk.len = B.r + (B.reach - B.r) * k), (c.snk.lag = 0.002);
        if (k >= 1 && !c.lashed) {
          c.lashed = 1;
          const hy = X.W.ws.y, x0 = d > 0 ? cx : cx - B.reach;
          X.W.hitRect(x0, hy - 10, B.reach, 20, new Set(), P(X, B.lash, { knock: 200, stagger: 0.8, arc: "whip" }));
          sparks(sc, cx + d * B.reach, hy, 6), X.fx.shake(3), X.fx.stop(0.05), X.snd("crit", 1.2), elPuff(X, F, cx + d * B.reach, hy, 6);
        }
        c.t - c.t2 > 0.22 && ((c.ph = 3), (c.t3 = c.t));
      }
      if (c.ph === 3) {
        const k = Math.min(1, (c.t - c.t3) / 0.22);
        (c.snk.len = B.reach - (B.reach - 26) * k), (c.snk.slack = k * 0.3), (c.snk.lag = 0.004);
        k >= 1 && ((c.done = !0), X.snd("swing", 1.6));
      }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 + (Math.floor(c.t / 0.08) % 2) : c.ph === 2 ? (c.t - c.t2 < 0.08 ? 3 : 4) : 5),
  });

  // ── 뱀 물기 (사복검): 풀린 날을 앞으로 던져 처음 걸린 적을 휘감아 끌어오고, 감긴 채로 조여 여러 번 벤다 ──
  //   몸 장: 0 감기 · 1 던짐 · 2 뻗음 · 3 잡아챔 · 4 조임 · 5 거둠
  const snakeHook = (F, B) => ({
    dur: 2.0,
    start(X, c) { c.ph = 0, c.snk = { a: c.dir > 0 ? 0 : Math.PI, len: 26, lag: 0.003, slack: 0 }, X.snd("swing", 0.9); },
    move: lock(0.75),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, hx = X.W.ws.x, hy = X.W.ws.y;
      if (c.ph === 0 && c.t > 0.1) (c.ph = 1), (c.t1 = c.t), X.snd("swingHeavy", 1.2);
      if (c.ph === 1) {
        // 날이 곧게 뻗어 나가다 처음 닿은 적을 문다
        const k = Math.min(1, (c.t - c.t1) / 0.18), L = 26 + (B.reach - 26) * k;
        (c.snk.a = d > 0 ? 0 : Math.PI), (c.snk.len = L);
        const tip = hx + d * L;
        for (const t of alive(X)) {
          if (Math.abs(t.body.x - tip) < t.body.w / 2 + 6 && hy > t.body.y - t.body.h - 4 && hy < t.body.y + 4) { c.tgt = t; break; }
        }
        if (c.tgt || k >= 1) {
          (c.ph = 2), (c.t2 = c.t);
          if (c.tgt) {
            hit(X, c.tgt, P(X, B.lash, { knock: 0, stagger: 1.2, arc: "whip" })), sparks(sc, c.tgt.body.x, c.tgt.body.y - c.tgt.body.h / 2, 5), X.snd("crit", 1.4);
            (c.lift = isLight(X, c.tgt)), (c.x0 = c.tgt.body.x), (c.y0 = c.tgt.body.y);
          }
        }
      }
      if (c.ph === 2) {
        const T = c.tgt && !c.tgt.dead ? c.tgt : null, k = Math.min(1, (c.t - c.t2) / 0.26), e = 1 - (1 - k) * (1 - k);
        if (T && c.lift) {
          const tx = p.cx + d * 34;
          (T.body.x = c.x0 + (tx - c.x0) * e), (T.body.y = c.y0 - Math.sin(Math.PI * k) * 14), (T.body.vx = 0), (T.body.vy = 0);
        }
        // 날은 적까지 (감긴 채 따라옴)
        const L = T ? Math.max(20, Math.abs(T.body.x - hx)) : B.reach - (B.reach - 26) * k;
        (c.snk.len = L), (c.snk.slack = 0.1);
        if (k >= 1) (c.ph = T ? 3 : 4), (c.t3 = c.t), (c.bit = 0);
      }
      if (c.ph === 3) {
        // 조임: 감긴 날이 조였다 풀며 여러 번 벤다
        const T = c.tgt && !c.tgt.dead ? c.tgt : null, i = Math.floor((c.t - c.t3) / 0.11);
        if (T) (c.snk.len = Math.max(18, Math.abs(T.body.x - hx)) + Math.sin(c.t * 40) * 2), c.lift && ((T.body.vx = 0), (T.body.vy = 0));
        if (T && i >= c.bit && c.bit < B.bites) {
          c.bit++, hit(X, T, P(X, B.bite, { knock: 20, stagger: 0.4, arc: "slash" })), sparks(sc, T.body.x + (Math.random() - 0.5) * 10, T.body.y - T.body.h / 2, 3), X.snd("swing", 1.5 + c.bit * 0.1), elPuff(X, F, T.body.x, T.body.y - 10, 2);
          c.bit === B.bites && (X.fx.shake(3), X.snd("crit", 1.1), T.body && (T.body.vx = d * 220));
        }
        (!T || c.bit >= B.bites) && c.t - c.t3 > 0.11 * B.bites + 0.08 && ((c.ph = 4), (c.t4 = c.t));
      }
      if (c.ph === 4) {
        const k = Math.min(1, (c.t - (c.t4 ?? c.t3)) / 0.2);
        (c.snk.len = c.snk.len + (26 - c.snk.len) * k), (c.snk.slack = 0.3 * k);
        k >= 1 && (c.done = !0);
      }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 : c.ph === 2 ? (c.tgt ? 3 : 2) : c.ph === 3 ? (Math.floor(c.t / 0.055) % 2 ? 4 : 3) : 5),
  });

  // ── 걸어 메치기 (미늘창 · 장대): 멀리 있는 적을 걸어 내 앞 공중으로 끌어 올리고, 땅에 메친다 ──
  //   몸 장(halb 특수): 0 걸기 · 1 잡아챔 · 2 넘김 · 3 메침 · 4 박힘
  const hookSlam = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.ph = 0), (c.tgt = front(X, c.dir, B.reach)), X.snd("swing", 0.9); },
    move: lock(0.75),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, T = c.tgt && !c.tgt.dead ? c.tgt : null;
      if (c.ph === 0 && c.t > 0.12) {
        (c.ph = 1), (c.t1 = c.t);
        if (T) hit(X, T, P(X, B.hook, { knock: 0, stagger: 1.4, arc: "heavy" })), sparks(sc, T.body.x, T.body.y - T.body.h / 2, 4), X.snd("crit", 1.6), X.fx.shake(2), (c.lift = isLight(X, T)), (c.x0 = T.body.x), (c.y0 = T.body.y);
      }
      if (c.ph === 1) {
        const k = Math.min(1, (c.t - c.t1) / 0.24), e = 1 - (1 - k) * (1 - k);
        if (T && c.lift) {
          const tx = p.cx + d * 30, ty = b.y - 34;
          (T.body.x = c.x0 + (tx - c.x0) * e), (T.body.y = c.y0 + (ty - c.y0) * e - Math.sin(Math.PI * k) * 18), (T.body.vx = 0), (T.body.vy = 0);
        }
        k >= 1 && ((c.ph = 2), (c.t2 = c.t), X.snd("swingHeavy", 0.8));
      }
      if (c.ph === 2) {
        T && c.lift && ((T.body.vx = 0), (T.body.vy = 0), (T.body.y -= 0.3));
        if (c.t - c.t2 > 0.14) {
          (c.ph = 3), (c.t3 = c.t);
          const gx = p.cx + d * 46, gy = groundY(X, gx, b.y - 10), hs = new Set();
          T && c.lift && ((T.body.x = gx), (T.body.vy = 900));
          X.W.hitRect(d > 0 ? p.cx : p.cx - 72, b.y - 64, 72, 66, hs, P(X, B.slam, { knock: 120, stagger: 1.0, arc: "smash" }));
          arcFx(sc, p.cx, b.y - 22, 52, -2.2, 0.5, d, arcO(F, { w: 12, dur: 220 }));
          dust(sc, gx, gy - 1, 14), sparks(sc, gx, gy - 2, 5), crackFx(sc, gx - d * 10, gy, 44, d), elPuff(X, F, gx, gy - 4, 8);
          X.fx.shake(6), X.fx.stop(0.09), X.snd("thud", 0.9);
          for (const s of [-1, 1])
            sc.time.delayedCall(90, () => {
              if (X.p.dead) return;
              const x = gx + s * 34;
              dust(sc, x, groundY(X, x, gy - 10), 5);
              for (const t of alive(X)) !hs.has(t) && Math.abs(t.body.x - x) < 26 + t.body.w / 2 && t.body.y > gy - 40 && t.body.y - t.body.h < gy + 4 && (hs.add(t), hit(X, t, P(X, B.wave, { knock: 160, stagger: 0.6 }, s), { knockUp: 260 }));
            });
        }
      }
      c.ph === 3 && c.t - c.t3 > 0.32 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 : c.ph === 2 ? 2 : c.t - c.t3 < 0.1 ? 3 : 4),
  });

  // ── 낙하 강타 (사슬 형태) · 유성 낙하 (유성추 견본): 머리 위에서 돌린 끝을 하늘로 던져 올려 겨눈 자리에 떨어뜨린다 ──
  //   몸 장(meteor 특수): 0·1 돌림 · 2 던져 올림 · 3 겨눔 · 4 끌어 들임 · key = c.mt(유성추) | c.cf(사슬 형태)
  const meteorDrop = (F, B, key) => ({
    dur: 2.0,
    start(X, c) {
      const p = X.p, b = p.body, d = c.dir;
      let best = null, bd = B.reach;
      for (const t of alive(X)) { const dx = (t.body.x - p.cx) * d; dx > 10 && dx < bd && Math.abs(t.body.y - b.y) < 80 && ((bd = dx), (best = t)); }
      (c.tx = best ? best.body.x : p.cx + d * 96), (c.ty = groundY(X, c.tx, (best ? best.body.y : b.y) - 30));
      (c.ph = 0), (c[key] = { a: -Math.PI / 2, len: 26, lag: 0.008, slack: 0 }), (c.sp0 = 0);
    },
    move: lock(0.75),
    tick(X, c, dt) {
      const sc = X.sc, d = c.dir, hx = X.W.ws.x, hy = X.W.ws.y, M = () => c[key];
      if (c.ph === 0) {
        const w = 10 + c.t * 40;
        (c.sp0 += w * dt), (M().a = -Math.PI / 2 + d * c.sp0), (M().len = 28);
        Math.floor(c.sp0 / TAU) !== c.lt && ((c.lt = Math.floor(c.sp0 / TAU)), X.snd("swing", 0.7 + c.lt * 0.2));
        c.t > 0.45 && ((c.ph = 1), (c.t1 = c.t), (c[key] = { free: 1, x: hx, y: hy - 28 }), X.snd("swingHeavy", 0.6));
      }
      if (c.ph === 1) {
        const k = Math.min(1, (c.t - c.t1) / 0.16);
        (M().x = hx + d * 30 * k), (M().y = hy - 28 - 260 * k * k), (M().ang = -Math.PI / 2);
        k >= 1 && ((c.ph = 2), (c.t2 = c.t));
      }
      if (c.ph === 2) {
        const k = Math.min(1, (c.t - c.t2) / 0.32), e = k * k;
        (M().x = c.tx + d * 40 * (1 - e)), (M().y = c.ty - 6 - 300 * (1 - e)), (M().hot = 1), (M().ang = Math.PI / 2);
        k > 0.2 && Math.random() < 0.7 && VFX.puff(sc, "spark", F.el === "wind" ? "wind" : "fire", M().x, M().y - 6, 1);
        if (k >= 1) {
          (c.ph = 3), (c.t3 = c.t), (M().hot = 0);
          const x = c.tx, y = c.ty, hs = new Set();
          X.W.hitRadius(x, y - 12, B.r, hs, { ...P(X, B.drop, { knock: 260, stagger: 1.2, arc: "smash" }), knockUp: 320 });
          X.fx.anim("fx_smash", x, y - 14, { scale: 1.6 }), dust(sc, x, y - 1, 18), sparks(sc, x, y - 4, 8), elPuff(X, F, x, y - 6, 10);
          crackFx(sc, x, y, 40, 1), crackFx(sc, x, y, 40, -1);
          X.fx.shake(8), X.fx.stop(0.1), X.snd("thud", 0.7), X.snd("punch", 0.6);
          sc.time.delayedCall(100, () => {
            if (X.p.dead) return;
            for (const s of [-1, 1]) dust(sc, x + s * B.r, groundY(X, x + s * B.r, y - 10), 6);
            X.W.hitRadius(x, y - 12, B.r * 1.8, hs, { ...P(X, B.splash, { knock: 180, stagger: 0.6 }), knockUp: 220 });
          });
        }
      }
      if (c.ph === 3) (M().x = c.tx), (M().y = c.ty - 5), c.t - c.t3 > 0.24 && ((c.ph = 4), (c.t4 = c.t), X.snd("swing", 1.2));
      if (c.ph === 4) {
        const k = Math.min(1, (c.t - c.t4) / 0.26);
        (M().x = c.tx + (hx - c.tx) * k), (M().y = c.ty - 5 + (hy + 10 - c.ty + 5) * k - Math.sin(Math.PI * k) * 20), (M().ang = Math.atan2(M().y - hy, M().x - hx));
        k < 0.5 && Math.random() < 0.5 && dust(sc, M().x, c.ty - 1, 1);
        k >= 1 && (c.done = !0);
      }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? Math.floor(c.t / 0.08) % 2 : c.ph === 1 ? 2 : c.ph <= 3 ? 3 : 4),
  });

  // ── 사슬 맷돌 (사슬 형태): 사슬을 길게 풀어 몸 둘레로 세 바퀴 — 바퀴마다 둘레를 치고 안으로 끌어모은다 ──
  //   몸 장(kusari 3타): 1~4 돌림 · 5 거둠
  const chainSweep = (F, B) => ({
    dur: 1.9,
    start(X, c) { (c.ph = 0), (c.turn = -1), (c.cf = { a: -Math.PI / 2, len: 20, lag: 0.004, slack: 0 }), X.snd("swing", 0.7); },
    move: lock(0.7),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20, T0 = 0.16, TT = 0.34;
      if (c.ph === 0) (c.cf.a = -Math.PI / 2 + d * (c.t / T0) * 1.5), (c.cf.len = 20 + (B.r - 20) * Math.min(1, c.t / T0)), c.t >= T0 && (c.ph = 1);
      if (c.ph === 1) {
        const u = (c.t - T0) / TT, i = Math.floor(u);
        (c.cf.a = -Math.PI / 2 + d * (1.5 + u * TAU)), (c.cf.len = B.r), (c.cf.lag = 0.003);
        if (i !== c.turn && i < B.turns) {
          (c.turn = i), X.snd("swingHeavy", 1.0 + i * 0.12), X.fx.shake(1.5);
          arcFx(sc, cx, cy, B.r + 4, -Math.PI, 0, d, arcO(F, { w: 6, dur: 260 })), arcFx(sc, cx, cy, B.r + 4, 0, Math.PI, d, arcO(F, { w: 6, dur: 260 }));
          const hs = new Set();
          X.W.hitRadius(cx, cy, B.r + 8, hs, P(X, B.hit, { knock: 0, stagger: 0.5, arc: "spin" }));
          // 끌어모음: 둘레의 가벼운 적이 안쪽으로
          for (const t of hs) !t.dead && isLight(X, t) && ((t.body.vx = Math.sign(cx - t.body.x) * B.pull), (t.body.vy = Math.min(t.body.vy, -80)));
          for (const s of [-1, 1]) dust(X.sc, cx + s * B.r * 0.8, b.y - 1, 3);
        }
        u >= B.turns && ((c.ph = 2), (c.t2 = c.t));
      }
      if (c.ph === 2) {
        const k = Math.min(1, (c.t - c.t2) / 0.25);
        (c.cf.len = B.r - (B.r - 14) * k), (c.cf.slack = k * 0.6);
        k >= 1 && (c.done = !0);
      }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 2 ? 5 : [1, 2, 3, 4][Math.floor(c.t / 0.06) % 4]),
  });

  // ── 꿰뚫어 당기기 (사슬 형태): 끝을 곧게 던져 줄지은 적을 꿰뚫고, 가장 먼 적을 내 앞으로 끌어온다 ──
  //   몸 장(kusari 4타): 0·1 감기 · 2·3 던짐 · 4 당김 · 5 거둠
  const ropeDart = (F, B) => ({
    dur: 1.4,
    start(X, c) { (c.ph = 0), (c.cf = { a: -Math.PI / 2, len: 24, lag: 0.006, slack: 0 }), X.snd("swing", 0.8); },
    move: lock(0.7),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, hx = X.W.ws.x, hy = X.W.ws.y;
      if (c.ph === 0) (c.cf.a = -Math.PI / 2 + d * c.t * 30), c.t > 0.2 && ((c.ph = 1), (c.t1 = c.t), X.snd("swingHeavy", 1.3));
      if (c.ph === 1) {
        const k = Math.min(1, (c.t - c.t1) / 0.14);
        (c.cf.a = d > 0 ? -0.03 : Math.PI + 0.03), (c.cf.len = 24 + (B.reach - 24) * k), (c.cf.lag = 0.002);
        if (k >= 1) {
          (c.ph = 2), (c.t2 = c.t);
          const hs = new Set(), x0 = d > 0 ? hx : hx - B.reach;
          X.W.hitRect(x0, hy - 9, B.reach, 18, hs, P(X, B.pierce, { knock: 40, stagger: 0.8, arc: "thrust" }));
          streak(sc, hx, hy, hx + d * B.reach, hy, elOf(F)?.mid ?? 0xe8e0d0, 2, 200), sparks(sc, hx + d * B.reach, hy, 5), X.fx.shake(2), X.snd("crit", 1.3);
          let far = null, fd = 0;
          for (const t of hs) { const dx = Math.abs(t.body.x - hx); !t.dead && isLight(X, t) && dx > fd && ((fd = dx), (far = t)); }
          (c.far = far), far && ((c.x0 = far.body.x), (c.y0 = far.body.y));
        }
      }
      if (c.ph === 2) {
        const k = Math.min(1, (c.t - c.t2) / 0.3), e = 1 - (1 - k) * (1 - k), T = c.far && !c.far.dead ? c.far : null;
        if (T) {
          const tx = p.cx + d * 28;
          (T.body.x = c.x0 + (tx - c.x0) * e), (T.body.y = c.y0 - Math.sin(Math.PI * k) * 16), (T.body.vx = 0), (T.body.vy = 0);
          (c.cf.len = Math.max(16, Math.abs(T.body.x - hx))), k < 0.2 && Math.random() < 0.6 && dust(sc, T.body.x, T.body.y - 1, 1);
        } else c.cf.len = B.reach - (B.reach - 16) * k;
        c.cf.slack = 0.15;
        if (k >= 1) {
          T && (hit(X, T, P(X, B.yank, { knock: 120, stagger: 0.7, arc: "heavy" }), { knockUp: 160 }), X.fx.shake(3), X.snd("punch", 1.1));
          (c.ph = 3), (c.t3 = c.t);
        }
      }
      c.ph === 3 && ((c.cf.len = 14), (c.cf.slack = 1), c.t - c.t3 > 0.2 && (c.done = !0));
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? Math.floor(c.t / 0.08) % 2 : c.ph === 1 ? (c.t - c.t1 < 0.07 ? 2 : 3) : c.ph === 2 ? 4 : 5),
  });

  // ── 선풍: 무기를 쥔 채 몸째 다섯 바퀴 돌며 앞으로 밀고 나가고, 마지막 바퀴에 둘레를 크게 날려 보낸다 ──
  //   몸 장(fin.spin): 0·1 감기 · 2 앞 · 3 등 뒤 · 4 앞 · 5 거둠
  const whirlwind = (F, B) => ({
    dur: 2.0,
    start(X, c) { (c.ph = 0), (c.turn = -1), X.snd("swing", 0.8); },
    move(X, c, dt) { const b = X.p.body; c.ph === 1 ? (b.vx = c.dir * B.speed) : (b.vx *= 0.75); b.vy = Math.min(400, b.vy + 1500 * dt); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir, cx = p.cx, cy = b.y - 20, T0 = 0.14, TT = 0.2;
      if (c.ph === 0 && c.t >= T0) c.ph = 1;
      if (c.ph === 1) {
        const u = (c.t - T0) / TT, i = Math.floor(u);
        if (i !== c.turn && i < B.turns) {
          (c.turn = i), X.snd("swing", 1.0 + i * 0.12);
          arcFx(sc, cx, cy, B.r, -Math.PI, 0, d, arcO(F, { w: 6, dur: 180 })), arcFx(sc, cx, cy, B.r, 0, Math.PI, -d, arcO(F, { w: 6, dur: 180 }));
          X.W.hitRadius(cx, cy, B.r + 4, new Set(), P(X, B.hit, { knock: 40, stagger: 0.35, arc: "spin" }));
          dust(sc, cx - d * 8, b.y - 1, 2), elPuff(X, F, cx + d * 10, cy, 3);
        }
        if (u >= B.turns) {
          (c.ph = 2), (c.t2 = c.t);
          X.W.hitRadius(cx, cy, B.r + 18, new Set(), { ...P(X, B.last, { knock: 300, stagger: 0.9, arc: "heavy" }), knockUp: 200 });
          arcFx(sc, cx, cy, B.r + 14, -Math.PI, Math.PI, d, arcO(F, { w: 12, dur: 260 }));
          for (const s of [-1, 1]) dust(sc, cx + s * 24, b.y - 1, 6);
          X.fx.shake(4), X.fx.stop(0.06), X.snd("swingHeavy", 0.8), X.snd("thud", 1.2), elPuff(X, F, cx, cy, 10);
        }
      }
      c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.07 ? 0 : 1) : c.ph === 1 ? [2, 3, 4, 3][Math.floor(c.t / 0.05) % 4] : c.t - c.t2 < 0.1 ? 4 : 5),
  });

  // ── 도약 지진: 앞으로 높이 뛰어 내려찍고, 찍은 자리부터 앞으로 땅이 차례로 솟구친다 ──
  //   몸 장(fin.leap): 0 웅크림 · 1 솟음 · 2 떨어짐 · 3 찍음 · 4 박힘 · 5 거둠
  const pillar = (sc, x, y, h, F) => {
    const g = sc.add.graphics().setDepth(9.6), e = elOf(F), top = e ? e.mid : 0x8a7e70;
    g.fillStyle(0x120c08, 1).fillTriangle(x - 7, y + 1, x + 7, y + 1, x + 1, y - h - 2);
    g.fillStyle(0x6a5e52, 1).fillTriangle(x - 5, y, x + 5, y, x + 1, y - h);
    g.fillStyle(top, 1).fillTriangle(x - 1, y - h * 0.55, x + 3, y - h * 0.5, x + 1, y - h);
    g.setScale(1, 0.1).setPosition(0, y * 0.9);
    sc.tweens.add({ targets: g, scaleY: 1, y: 0, duration: 90, ease: "Back.easeOut" });
    sc.tweens.add({ targets: g, alpha: 0, delay: 420, duration: 260, onComplete: () => g.destroy() });
  };
  const leapQuake = (F, B) => ({
    dur: 2.2,
    start(X, c) { const b = X.p.body; (c.ph = 0), b.onGround && (b.vy = -440), (b.vx = c.dir * 150), X.snd("jump"); },
    move(X, c, dt) { const b = X.p.body; c.ph === 0 ? ((b.vy += 1500 * dt), (b.vx = c.dir * 150)) : ((b.vx *= 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt))); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.ph === 0 && c.t > 0.1 && b.onGround) {
        (c.ph = 1), (c.t1 = c.t);
        const x = p.cx + d * 30, gy = b.y, hs = new Set();
        X.W.hitRect(d > 0 ? p.cx - 10 : p.cx - 64, gy - 48, 74, 50, hs, { ...P(X, B.land, { knock: 220, stagger: 0.8, arc: "smash" }), knockUp: 180 });
        arcFx(sc, p.cx, gy - 18, 44, -2.0, 0.9, d, arcO(F, { w: 11, dur: 220 })), dust(sc, x, gy - 2, 12), sparks(sc, x, gy - 2, 4), crackFx(sc, x, gy, 30, d), elPuff(X, F, x, gy - 4, 8);
        X.fx.shake(6), X.fx.stop(0.08), X.snd("thud", 0.8);
        for (let i = 0; i < B.pillars; i++)
          sc.time.delayedCall(80 + i * 85, () => {
            if (X.p.dead) return;
            const px = x + d * (28 + i * B.gap), py = groundY(X, px, gy - 20);
            pillar(sc, px, py, 16 + i * 3, F), dust(sc, px, py - 1, 4), X.fx.shake(2), X.snd("thud", 1.3 + i * 0.08);
            for (const t of alive(X)) !hs.has(t) && Math.abs(t.body.x - px) < 12 + t.body.w / 2 && t.body.y > py - 30 && t.body.y - t.body.h < py + 4 && (hs.add(t), hit(X, t, P(X, B.pillar, { knock: 60, stagger: 0.7 }, d), { knockUp: 300 }));
          });
      }
      c.ph === 1 && c.t - c.t1 > 0.3 + B.pillars * 0.085 && (c.done = !0);
    },
    pose: (Fm, c, p) => spF(Fm, c.ph === 0 ? (c.t < 0.06 ? 0 : p.body.vy < 0 ? 1 : 2) : c.t - c.t1 < 0.12 ? 3 : c.t - c.t1 < 0.4 ? 4 : 5),
  });

  // ── 검우: 무기와 똑같은 날 여섯 자루가 하늘에서 앞쪽 땅에 차례로 내리꽂힌다 ──
  //   몸 장: 0·1 들기 · 2 하늘로 · 3·4 앞을 겨눔 · 5 거둠
  const skyRain = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), (c.n = 0), X.snd("swing", 0.7); },
    move: lock(0.7),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.ph === 0 && c.t > 0.22) (c.ph = 1), (c.t1 = c.t), glint(sc, X.W.ws.x, X.W.ws.y - 16, 1.4, elOf(F)?.core ?? 0xfff4dc), X.snd("magic", 0.9);
      if (c.ph === 1) {
        const i = Math.floor((c.t - c.t1) / 0.09);
        while (c.n <= i && c.n < B.n) {
          const k = c.n++, x = p.cx + d * (34 + k * B.gap), gy = groundY(X, x, b.y - 20), key = X.W.ws.texture.key;
          const img = sc.add.image(x, gy - 160, key).setDepth(21).setRotation(Math.PI / 2).setFlipY(d < 0).setOrigin(0.85, 0.5);
          const e = elOf(F);
          e && img.setTint(e.core);
          sc.tweens.add({
            targets: img, y: gy - 4, duration: 150, ease: "Quad.easeIn",
            onComplete: () => {
              if (X.p.dead) return void img.destroy();
              X.W.hitRadius(x, gy - 10, B.r, new Set(), { ...P(X, B.blade, { knock: 90, stagger: 0.6, arc: "thrust" }, d), knockUp: 140 });
              dust(sc, x, gy - 1, 5), sparks(sc, x, gy - 3, 3), elPuff(X, F, x, gy - 6, 4), X.fx.shake(2), X.snd("thud", 1.2 + k * 0.06);
              sc.tweens.add({ targets: img, alpha: 0, delay: 360, duration: 240, onComplete: () => img.destroy() });
            },
          });
          streak(sc, x, gy - 160, x, gy - 30, e?.mid ?? 0xe8e0d0, 1, 180);
        }
        c.n >= B.n && c.t - c.t1 > B.n * 0.09 + 0.3 && (c.done = !0);
      }
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.t - c.t1 < 0.2 ? 2 : c.n < 6 ? (Math.floor(c.t / 0.09) % 2 ? 3 : 4) : 5),
  });

  // ── 회귀: 무기를 회전시켜 앞으로 던지면 멀리 날아갔다가 되돌아오며, 오갈 때 모두 벤다 ──
  //   몸 장(fin.throw): 0·1 감기 · 2 던짐 · 3·4 빈손 · 5 받음 · 던진 동안 손의 무기는 숨김(p.wThrown)
  const boomerang = (F, B) => ({
    dur: 2.2,
    start(X, c) { (c.ph = 0), X.snd("swing", 0.8); },
    move: lock(0.7),
    tick(X, c, dt) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.ph === 0 && c.t > 0.18) {
        (c.ph = 1), (c.t1 = c.t), (p.wThrown = !0), X.snd("swingHeavy", 1.1);
        const ws = X.W.ws;
        (c.img = sc.add.image(ws.x, ws.y, ws.texture.key).setDepth(21).setOrigin(0.5, 0.5)), (c.x = ws.x), (c.y = ws.y), (c.hsO = new Set()), (c.hsB = new Set()), (c.rot = 0);
      }
      if (c.ph >= 1 && c.img) {
        const k = (c.t - c.t1) / 0.55, out = c.ph === 1;
        if (out) {
          const e = Math.sin(Math.min(1, k) * Math.PI / 2);
          (c.x = p.cx + d * (12 + (B.reach - 12) * e)), (c.y = b.y - 24 - Math.sin(Math.min(1, k) * Math.PI) * 10);
          (k >= 1 || solid(X, c.x + d * 6, c.y)) && ((c.ph = 2), (c.t2 = c.t), (c.bx = c.x), (c.by = c.y), X.snd("swing", 1.4));
        } else {
          const q = Math.min(1, (c.t - c.t2) / 0.45), hx = p.cx + d * 8, hy = b.y - 22;
          (c.x = c.bx + (hx - c.bx) * q * q), (c.y = c.by + (hy - c.by) * q + Math.sin(q * Math.PI) * 10);
          q >= 1 && ((c.ph = 3), (c.t3 = c.t), c.img.destroy(), (c.img = null), (p.wThrown = !1), X.snd("punch", 1.5));
        }
        if (c.img) {
          (c.rot += dt * 26 * d), c.img.setPosition(Math.round(c.x), Math.round(c.y)).setRotation(c.rot);
          const hs = out ? c.hsO : c.hsB, r = Math.max(10, Math.max(X.W.ws.width, X.W.ws.height) * 0.45);
          X.W.hitRadius(c.x, c.y, r, hs, P(X, out ? B.out : B.back, { knock: 90, stagger: 0.4, arc: "spin" }, out ? d : -d));
          Math.random() < 0.5 && streak(sc, c.x - d * 6, c.y, c.x + d * 6, c.y, elOf(F)?.mid ?? 0xd8d0c0, 1, 100), elPuff(X, F, c.x, c.y, 1);
        }
      }
      c.ph === 3 && c.t - c.t3 > 0.14 && (c.done = !0);
    },
    end(X, c) { c.img?.destroy(), (X.p.wThrown = !1); },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.09 ? 0 : 1) : c.ph === 1 && c.t - c.t1 < 0.08 ? 2 : c.ph < 3 ? (Math.floor(c.t / 0.2) % 2 ? 3 : 4) : 5),
  });

  // ── 섬광 연격: 앞으로 순식간에 꿰뚫고 지나간 뒤, 지나온 길의 적들에게 베인 자국이 차례로 터진다 ──
  //   몸 장: 0 감기 · 1 꿰뚫기 · 2 뻗음 · 3·4 털기 · 5 거둠
  const dashFlurry = (F, B) => ({
    dur: 1.5,
    start(X, c) { (c.ph = 0), (c.x0 = X.p.cx), X.snd("dash", 1.1); },
    move(X, c, dt) { const b = X.p.body; c.ph === 1 ? ((b.vx = c.dir * 900), (b.vy = 0)) : ((b.vx *= 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt))); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.ph === 0 && c.t > 0.1) (c.ph = 1), (c.t1 = c.t), (c.hs = new Set());
      if (c.ph === 1) {
        p.iframes = Math.max(p.iframes, 0.1);
        X.W.hitRect(p.cx - 14, b.y - 34, 28, 36, c.hs, P(X, B.pass, { knock: 0, stagger: 0.9, arc: "thrust" }));
        if (Math.abs(p.cx - c.x0) >= B.dist || c.t - c.t1 > 0.2 || solid(X, p.cx + d * 10, b.y - 12)) {
          (c.ph = 2), (c.t2 = c.t);
          streak(sc, c.x0, b.y - 20, p.cx, b.y - 20, elOf(F)?.core ?? 0xf4ecdc, 3, 260), X.snd("crit", 1.5);
          // 베인 자국: 지나온 순서대로 터진다
          [...c.hs].forEach((t, i) =>
            sc.time.delayedCall(140 + i * 70, () => {
              if (X.p.dead || t.dead) return;
              const x = t.body.x, y = t.body.y - t.body.h / 2;
              hit(X, t, P(X, B.cut, { knock: 140, stagger: 0.5, arc: "slash" }, d));
              arcFx(sc, x, y, 14, -2.4, 0.7, i % 2 ? d : -d, arcO(F, { w: 4, dur: 140 })), sparks(sc, x, y, 3), elPuff(X, F, x, y, 2), X.fx.shake(1.5), X.snd("swing", 1.6 + i * 0.05);
            }),
          );
        }
      }
      c.ph === 2 && c.t - c.t2 > 0.2 + c.hs.size * 0.07 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? 1 : c.t - c.t2 < 0.1 ? 2 : c.t - c.t2 < 0.3 ? (Math.floor(c.t / 0.07) % 2 ? 3 : 4) : 5),
  });

  // ── 띄워 메치기: 앞의 적을 올려 쳐 띄우고 뒤따라 뛰어올라 공중에서 땅으로 내리친다 ──
  //   몸 장: 0 웅크림 · 1 올려 벰 · 2 뻗음 · 3 공중 들기 · 4 메침 · 5 거둠
  const launchSlam = (F, B) => ({
    dur: 1.8,
    start(X, c) { (c.ph = 0), X.snd("swing", 0.9); },
    move(X, c, dt) {
      const b = X.p.body;
      if (c.ph === 2) (b.vy += 1500 * dt), (b.vx = c.dir * 60);
      else if (c.ph === 3) (b.vy = 720), (b.vx *= 0.8);
      else (b.vx *= 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.ph === 0 && c.t > 0.12) {
        (c.ph = 1), (c.t1 = c.t), (c.ups = new Set());
        X.W.hitRect(d > 0 ? p.cx : p.cx - 50, b.y - 56, 50, 58, c.ups, { ...P(X, B.up, { knock: 30, stagger: 1.0, arc: "heavy" }), knockUp: 420 });
        arcFx(sc, p.cx, b.y - 22, 38, 1.3, -1.6, d, arcO(F, { w: 9, dur: 200 })), dust(sc, p.cx + d * 18, b.y - 1, 5), X.fx.shake(2), X.snd("swingHeavy", 1.2);
      }
      if (c.ph === 1 && c.t - c.t1 > 0.14) (c.ph = 2), (c.t2 = c.t), (b.vy = -480), X.snd("jump");
      if (c.ph === 2 && (b.vy > -40 || c.t - c.t2 > 0.4)) (c.ph = 3), (c.t3 = c.t), X.snd("swing", 0.8);
      if (c.ph === 3) {
        // 내리침: 떨어지는 동안 몸 아래의 적을 함께 끌고 내려간다
        for (const t of c.ups) !t.dead && isLight(X, t) && Math.abs(t.body.x - p.cx) < 50 && ((t.body.vy = 760), (t.body.x += (p.cx + d * 16 - t.body.x) * 0.3));
        if (b.onGround && c.t - c.t3 > 0.03) {
          (c.ph = 4), (c.t4 = c.t);
          const x = p.cx + d * 16, gy = b.y;
          X.W.hitRadius(x, gy - 16, B.r, new Set(), { ...P(X, B.down, { knock: 220, stagger: 1.0, arc: "smash" }), knockUp: 120 });
          X.fx.anim("fx_smash", x, gy - 12, { scale: 1.3 }), dust(sc, x, gy - 1, 14), crackFx(sc, x, gy, 30, 1), crackFx(sc, x, gy, 30, -1), elPuff(X, F, x, gy - 4, 8);
          X.fx.shake(6), X.fx.stop(0.08), X.snd("thud", 0.8);
        }
      }
      c.ph === 4 && c.t - c.t4 > 0.26 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.ph === 1 ? (c.t - c.t1 < 0.06 ? 1 : 2) : c.ph === 2 ? 3 : c.ph === 3 ? 3 : c.t - c.t4 < 0.14 ? 4 : 5),
  });

  // ── 받아치기: 무기를 세워 잠깐 막는 자세를 잡고, 그사이 맞으면 크게 되받아 베며, 아니어도 끝에 앞으로 검기를 날린다 ──
  //   몸 장: 0·1 막음 · 2 감기 · 3 벰 · 4 멈춤 · 5 거둠 · 막는 동안 들어온 공격은 glue/foes.js dodgeHit이 p._guard에 받아 둔다
  const counter = (F, B) => ({
    dur: 1.6,
    start(X, c) { (c.ph = 0), (c.g = {}), (X.p._guard = c.g), X.snd("swing", 1.6), glint(X.sc, X.W.ws.x, X.W.ws.y - 10, 1, elOf(F)?.core ?? 0xfff4dc); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.ph === 0) {
        p.iframes = Math.max(p.iframes, 0.08);
        if (c.g.hit || c.t > 0.55) {
          (c.ph = 1), (c.t1 = c.t), (c.parried = !!c.g.hit), (p._guard = null), (p.iframes = Math.max(p.iframes, 0.3));
          c.parried && (sparks(sc, p.cx + d * 10, b.y - 26, 10), X.fx.stop(0.12), X.fx.shake(3), X.snd("crit", 0.9), glint(sc, p.cx + d * 10, b.y - 26, 2.2));
          X.snd("swingHeavy", c.parried ? 0.8 : 1.1);
        }
      }
      if (c.ph === 1 && c.t - c.t1 > (c.parried ? 0.06 : 0.1)) {
        (c.ph = 2), (c.t2 = c.t);
        if (c.parried) {
          X.W.hitRect(d > 0 ? p.cx - 10 : p.cx - 76, b.y - 54, 86, 56, new Set(), { ...P(X, B.riposte, { knock: 320, stagger: 1.2, arc: "heavy" }), knockUp: 160 });
          arcFx(sc, p.cx, b.y - 22, 56, -2.4, 1.0, d, arcO(F, { w: 14, dur: 260 })), dust(sc, p.cx + d * 30, b.y - 1, 8), elPuff(X, F, p.cx + d * 30, b.y - 20, 10);
          X.fx.shake(6), X.fx.stop(0.08), X.snd("thud", 1.0);
        } else {
          X.W.hitRect(d > 0 ? p.cx : p.cx - 50, b.y - 44, 50, 46, new Set(), P(X, B.parry, { knock: 120, stagger: 0.4, arc: "slash" }));
          arcFx(sc, p.cx, b.y - 22, 42, -2.0, 0.9, d, arcO(F, { w: 9, dur: 200 }));
          X.h.projectiles.spawn({ sprite: "p_swordwave", speed: 380, life: 0.55, radius: 11, pierce: 3 }, p.cx + d * 16, b.y - 22, d > 0 ? 0 : Math.PI, "player", { hit: P(X, B.wave, { knock: 140, stagger: 0.4 }) }, { scale: 1.1, tint: elOf(F)?.mid });
          X.snd("swing", 0.9);
        }
      }
      c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
    },
    end(X) { X.p._guard = null; },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? Math.floor(c.t / 0.1) % 2 : c.ph === 1 ? 2 : c.t - c.t2 < 0.1 ? 3 : c.t - c.t2 < 0.2 ? 4 : 5),
  });

  // ── 뒤로 뛰며 일제 사격: 뒤로 뛰어 물러나며 공중에서 부채꼴로 다섯 발을 한꺼번에 쏜다 (쏘는 것 = 그 형태의 발사) ──
  //   몸 장(fin.shot): 0 물러섬 · 1 당김 · 2 놓음 · 3 멈춤 · 4 내림 · 5 거둠
  const volley = (F, B) => ({
    dur: 1.2,
    start(X, c) { const b = X.p.body; (c.ph = 0), (b.vy = -300), (b.vx = -c.dir * 220), X.snd("jump"); },
    move(X, c, dt) { const b = X.p.body; (b.vy += 1500 * dt), c.ph < 2 && (b.vx = -c.dir * 220 * (1 - c.t * 1.5)); b.onGround && c.t > 0.1 && (b.vx *= 0.7); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc, d = c.dir;
      if (c.ph === 0 && c.t > 0.18) {
        (c.ph = 1), (c.t1 = c.t);
        const [spr, sp, tint] = SHOT_SPR[F.shot] ?? SHOT_SPR.arrow3, x = p.cx + d * 10, y = b.y - 22;
        for (let i = 0; i < B.n; i++) {
          const a = (d > 0 ? 0 : Math.PI) + d * (i - (B.n - 1) / 2) * 0.13 + d * 0.06;
          X.h.projectiles.spawn({ sprite: spr, speed: sp, life: 0.75, radius: 6, pierce: F.shot === "bolt" ? 2 : 0, homing: F.shot === "arcane" ? 2 : 0 }, x, y, a, "player", { hit: P(X, B.arrow, { knock: F.shot === "storm" ? 220 : 80, stagger: 0.3 }) }, tint ? { tint, scale: spr === "p_orb" ? 0.6 : 1 } : {});
        }
        X.snd(F.shot === "arcane" || F.shot === "pages" ? "magic" : F.shot === "bolt" || F.shot === "fan3" ? "shoot" : "bow", 0.9), X.fx.shake(2), elPuff(X, F, x, y, 6);
      }
      c.ph === 1 && b.onGround && c.t - c.t1 > 0.15 && ((c.ph = 2), (c.t2 = c.t), dust(sc, p.cx, b.y - 1, 4));
      c.ph === 2 && c.t - c.t2 > 0.16 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? (c.t < 0.1 ? 0 : 1) : c.ph === 1 ? (c.t - c.t1 < 0.08 ? 2 : 3) : c.t - c.t2 < 0.08 ? 4 : 5),
  });

  // ── 룬 진: 무기를 땅에 꽂아 둘레에 룬 원을 새기고, 원이 네 번 맥박치며 안의 적을 치고 느리게 한다 ──
  //   몸 장: 0 들기 · 1 꽂기 · 2 박힘 · 3·4 맥박 · 5 거둠 — 원은 특수가 끝난 뒤에도 남아 맥박친다 (장면 물건)
  const runeField = (F, B) => ({
    dur: 1.0,
    start(X, c) { (c.ph = 0), X.snd("swing", 0.9); },
    move: lock(0.6),
    tick(X, c) {
      const p = X.p, b = p.body, sc = X.sc;
      if (c.ph === 0 && c.t > 0.16) {
        (c.ph = 1), (c.t1 = c.t);
        const x = p.cx, y = b.y, col = elOf(F)?.ring ?? 0xa878e0, g = sc.add.graphics().setDepth(9.7).setBlendMode(1);
        dust(sc, x + c.dir * 8, y - 1, 6), X.fx.shake(3), X.snd("thud", 1.0), X.snd("magic", 0.8);
        let t = 0, n = 0, gx = x;
        const draw = (pulse) => {
          g.clear();
          const r = B.r, al = 0.55 + pulse * 0.4;
          g.lineStyle(2, col, al).strokeEllipse(gx, y - 1, r * 2, r * 0.5);
          g.lineStyle(1, col, al * 0.7).strokeEllipse(gx, y - 1, r * 1.6, r * 0.38);
          for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.6, rx = Math.cos(a) * r * 0.9, ry = Math.sin(a) * r * 0.225; g.fillStyle(col, al).fillRect(Math.round(gx + rx) - 1, Math.round(y - 1 + ry) - 1, i % 3 ? 2 : 3, 2); }
          pulse > 0 && g.lineStyle(1, 0xffffff, pulse * 0.6).strokeEllipse(gx, y - 1, r * 2 * (1 + (1 - pulse) * 0.2), r * 0.5 * (1 + (1 - pulse) * 0.2));
        };
        draw(0);
        addItem(X, {
          tick(dt) {
            t += dt;
            const i = Math.floor(t / 0.42);
            if (i >= B.pulses) return t < B.pulses * 0.42 + 0.3 ? (g.setAlpha(1 - (t - B.pulses * 0.42) / 0.3), !0) : !1;
            if (i >= n && t > 0.12) {
              n++;
              const hs = new Set();
              X.W.hitRect(gx - B.r, y - 46, B.r * 2, 48, hs, { ...P(X, B.pulse, { knock: 30, stagger: 0.7 }), status: { type: "chill", chance: 1, dur: 1.2, power: 0.5 } }); // 느리게: 냉기 상태(이동 40% 느림)
              for (let k = 0; k < 4; k++) VFX.puff(sc, elOf(F)?.puff[0] ?? "star", elOf(F)?.puff[1] ?? "none", gx + (Math.random() - 0.5) * B.r * 1.6, y - 4, 1);
              X.snd("magic", 1.2 + n * 0.08);
            }
            draw(Math.max(0, 1 - ((t - 0.12) % 0.42) / 0.2));
            return !0;
          },
          kill() { g.destroy(); },
          shift(T) { gx -= T; },
        });
      }
      c.ph === 1 && c.t - c.t1 > 0.5 && (c.done = !0);
    },
    pose: (Fm, c) => spF(Fm, c.ph === 0 ? 0 : c.t - c.t1 < 0.12 ? 1 : c.t - c.t1 < 0.24 ? 2 : c.t - c.t1 < 0.4 ? (Math.floor(c.t / 0.07) % 2 ? 3 : 4) : 5),
  });

  const MAKE = { snakeSpin, snakeHook, hookSlam, meteorDrop, chainSweep, ropeDart, whirlwind, leapQuake, skyRain, boomerang, dashFlurry, launchSlam, counter, volley, runeField, ...formSpecials2(H), ...formSpecials3(H), ...formSpecials4(H), ...formSpecials5(H), ...formSpecials6(H), ...formSpecials7(H), ...formSpecials8(H), ...formSpecials9(H), ...formSpecials10(H), ...formSpecials11(H), ...formSpecials12(H), ...formSpecials13(H), ...formSpecials14(H), ...formSpecials15(H) };
  for (const [key, F] of Object.entries(WW_FORM)) {
    const B = SB[key] ?? FORM_SP[F.sp];
    // 견본 유성추는 쇠공(c.mt, flexwpn meteor) · 다른 사슬 형태는 제 머리(c.cf, flexwpn chainForm)
    S["F_" + key] = F.sp === "meteorDrop" ? meteorDrop(F, B, key === "W07+W16" ? "mt" : "cf") : MAKE[F.sp](F, B);
  }
  return S;
}
