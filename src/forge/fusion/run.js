// 융합 동작 (5단계): 혼이 바탕의 동작 자체를 바꾼다 — "N타에 발사" 같은 덧붙이기가 아니다
//   무기: 엔진 weaponset가 부르는 고리 fzSwing(휘두름 시작) · fzStrike(판정 시작) · fzHit(맞힘) · fzTick(매 장면)
//   스킬: fzSkill(시전) — 스킬 도구(S, skills.js) 위에서 · 방어구: fzHurt(맞을 때, runstate hurtMod)
//   상태는 무기 묶음(ws._fz)에 융합 키별로 — 무기를 바꾸면 남은 연출을 치운다
import * as FXT from "../fxtier.js";
import * as FXP from "../fxp.js";
import * as VFX from "../vfx.js";
import * as FXL from "../fxline.js";
import { FUSE_DEFS, fuseDefOf } from "./defs.js";
import * as FX from "./fxart.js";
import * as PFX from "../pfx.js";
import { FUSE_FX } from "../balance.js";

import { R } from "../glue/base.js";
import { WMBOOK } from "./wmbook.js";
import { AMBOOK, armorHurt, armorDash } from "./am.js";
import { AABOOK } from "./aabook.js";
import * as AX from "./aakit.js";
import * as KIT from "./wmkit.js";
import { mkA } from "../spells.js";
import { makeK } from "../glue/cast.js";
const now = () => performance.now();
const rnd = (a, b) => a + Math.random() * (b - a);
const alive = (t) => t && !t.dead && !t.removed;
const foes = (sc) => (sc.enemies ?? []).filter(alive);

// 번개 한 줄기: 들쭉날쭉 두 겹(굵은 보라 + 가는 흰 노랑) · 0.15초에 사라짐
function zap(sc, x0, y0, x1, y1, w = 1) {
  const g = FXL.g(sc).setDepth(27).setBlendMode(1), n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9)), pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? rnd(-6, 6) : 0; pts.push([x0 + (x1 - x0) * u + j * 0.4, y0 + (y1 - y0) * u + j]); }
  for (const [c, lw] of [[0x8a5cff, 2 + w], [0xfffbb0, 1]]) { g.lineStyle(lw, c, 1).beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.strokePath(); }
  sc.tweens.add({ targets: g, alpha: 0, duration: 150, onComplete: () => g.destroy() });
}

// ══ 무기 ══ (좌클릭 = 바탕 콤보 그대로 + 혼의 성질 하나 · 우클릭 = 바탕 특수를 혼이 바꾼 큰 한 방 — 수치 balance.js FUSE_FX)
const W = {
  // 장검 + 화염구 — 좌: 베인 자리에 불씨가 박혀 부풀다 터짐(겹칠수록 큼) · 우: 칼끝 불덩이를 키워 쳐 날림, 지나는 길의 불씨 상처를 함께 터뜨림
  emberBlade: {
    hit(K, t, C) {
      const E = FUSE_FX.ember, m = (t._fzEm ??= { n: 0 });
      m.n = Math.min(E.max, m.n + 1), (m.at = now() + E.delay * 1000), (m.step = C?.step ?? K.ws.def.combo[0]), (m.dir = C?.dir ?? K.p.facing);
      if (!m.o?.active) { FX.fireBall(K.sc); m.o = K.sc.add.sprite(t.cx, t.cy, "fz_fireball", 0).setDepth(24).play("fz_fireball_anim").setScale(0.2); }
      (K.st.em ??= new Set()).add(t);
    },
    tick(K, dt) {
      const { ws, sc, st } = K, E = FUSE_FX.ember;
      // 날아가는 불덩이: 커지고, 지나는 길의 불씨 상처를 바로 터뜨림
      for (const pr of sc.projectiles?.list ?? []) {
        if (!pr.active || pr.owner !== "player" || pr.sprite.texture.key !== "fz_fireball" || !pr.fzG) continue;
        pr.fzS = Math.min(pr.fzG, (pr.fzS ?? pr.sprite.scaleX) + dt * 0.9);
        pr.sprite.setScale(pr.fzS), (pr.radius = pr.fzR * pr.fzS), (pr.aoe = pr.fzA * pr.fzS);
        for (const t of st.em ?? []) alive(t) && Math.hypot(t.cx - pr.x, t.cy - pr.y) < 40 * pr.fzS && t._fzEm && (t._fzEm.at = 0);
      }
      for (const t of [...(st.em ?? [])]) {
        const m = t._fzEm;
        if (!m || !alive(t)) { m?.o?.destroy(); st.em.delete(t); continue; }
        const u = Math.max(0, 1 - (m.at - now()) / (E.delay * 1000));
        m.o.setPosition(t.cx, t.cy).setScale(0.18 + m.n * 0.08 + u * 0.12);
        if (now() < m.at) continue;
        // 터짐: 그 적 + 둘레
        const r = E.r + E.rPer * m.n, k = E.dmg + E.per * m.n;
        PFX.play(sc, "fire", "burst", m.n >= 3 ? 1 : 0, t.cx, t.cy);
        for (const o of foes(sc)) {
          const d = Math.hypot(o.cx - t.cx, o.cy - t.cy);
          (o === t || d < r + o.body.w / 2) && sc.hitTarget(o, { ...ws.hitParams(o === t ? k : k * E.side, m.step, m.dir), element: "fire", source: "aoe", noReact: !0 });
        }
        m.o.destroy(), (t._fzEm = null), st.em.delete(t);
      }
    },
    cleanup(K) { for (const t of K.st.em ?? []) t._fzEm?.o?.destroy(), t && (t._fzEm = null); },
    // 우클릭: 누르는 동안 칼끝 불덩이가 자람 → 떼면 휘둘러 쳐 날림
    special: (base) => ({
      dur: 2.6,
      start(X, c) { c.ph = 0, c.ch = 0; FX.fireBall(X.sc); c.ball = X.sc.add.sprite(X.p.cx, X.p.cy, "fz_fireball", 0).setDepth(24).play("fz_fireball_anim").setScale(0.3); X.snd("magic", 0.5); },
      move(X, c, dt) { const b = X.p.body; (b.vx *= 0.82), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
      tick(X, c, dt, I) {
        const F = FUSE_FX.fireball, p = X.p, tipX = p.cx + c.dir * 18, tipY = p.body.y - 30;
        if (c.ph === 0) {
          c.ch = Math.min(F.maxT, c.t);
          const u = c.ch / F.maxT;
          c.ball.setPosition(tipX, tipY).setScale(0.3 + u * 0.6);
          Math.random() < 0.4 && X.fx.burst("rise", tipX + rnd(-6, 6), tipY, 1, 0xff9a40);
          if ((!I?.specialHeld && c.t > 0.15) || c.t >= F.maxT) {
            c.ph = 1, (c.t1 = c.t), c.ball.destroy();
            const pr = X.sc.projectiles.spawn({ sprite: "fz_fireball", speed: F.speed, life: 1.4, radius: 10, pierce: 0, aoe: F.r + (F.rMax - F.r) * u }, tipX, tipY, c.dir > 0 ? 0 : Math.PI, "player",
              { hit: { ...X.W.hitParams((F.dmg + (F.dmgMax - F.dmg) * u) * X.scale(), { knockback: 200, stagger: 0.6, arc: "heavy" }, c.dir, "special"), element: "fire", status: { type: "burn", chance: 1, dur: 3, power: 0.15 } } }, { scale: 0.3 + u * 0.6 });
            pr && ((pr.fzG = (0.3 + u * 0.6) * F.grow), (pr.fzR = 10 / (0.3 + u * 0.6)), (pr.fzA = (F.r + (F.rMax - F.r) * u) / (0.3 + u * 0.6)));
            X.snd("swingHeavy"), X.fx.shake(2);
          }
        } else c.t - c.t1 > 0.28 && (c.done = !0);
      },
      end(X, c) { c.ball?.active && c.ball.destroy(); },
      pose: (F, c) => (c.ph === 0 ? F.charge?.[0] ?? F.special?.[0] : (F.hits?.[2] ?? F.hits?.[0])?.[3] ?? F.special?.[1]),
    }),
  },
  // 창 + 연쇄 번개 — 좌: 꿰뚫은 찌르기가 번개로 꺾여 가까운 다음 적에게 옮겨 붙음 · 우: 내리꽂은 뒤 몸째 번개가 되어 적 사이를 튀며 찌름
  chainSpear: {
    hit(K, t, C) {
      if (!C || C._fzArc) return;
      C._fzArc = 1;
      const A = FUSE_FX.arc, { ws, sc } = K;
      let from = t, k = 1;
      const done = new Set([t, ...(C.hits ?? [])]);
      for (let j = 0; j < A.jumps; j++) {
        const nx = foes(sc).filter((o) => !done.has(o) && Math.hypot(o.cx - from.cx, o.cy - from.cy) < A.range).sort((a, b) => Math.hypot(a.cx - from.cx, a.cy - from.cy) - Math.hypot(b.cx - from.cx, b.cy - from.cy))[0];
        if (!nx) break;
        k *= A.decay, done.add(nx), C.hits?.add(nx);
        zap(sc, from.cx, from.cy, nx.cx, nx.cy, 1);
        sc.hitTarget(nx, { ...ws.hitParams((C.step.power ?? 1) * k, C.step, Math.sign(nx.cx - from.cx) || 1), element: "lightning", source: "aoe" });
        from = nx;
      }
      j0Sound(K);
    },
    special: (base) => ({
      ...base,
      tick(X, c, dt, I) {
        const ph0 = c.ph;
        base.tick(X, c, dt, I);
        if (ph0 !== 3 && c.ph === 3) stormHops(X, c);
      },
    }),
  },
  // 전투망치 + 빙벽 — 좌: 서리로 둔하게 · 휘두름이 얼음 기둥에 닿으면 부서져 파편 · 우: 내려찍으면 앞으로 얼음 기둥이 줄지어 솟아 성벽
  iceWall: {
    strike(K, C) {
      const { p, st } = K, dir = C.dir, reach = C.step.range ?? 50;
      st.walls = (st.walls ?? []).filter((w) => w.o.active);
      const x0 = dir > 0 ? p.cx : p.cx - reach - 8, x1 = dir > 0 ? p.cx + reach + 8 : p.cx;
      for (const w of st.walls.filter((w) => w.x > x0 && w.x < x1 && Math.abs(w.y - p.body.y) < 60)) shatter(K, w, dir, C);
    },
    hit(K, t) { const F = FUSE_FX.frost; t.statuses?.has?.("chill") || t.statuses?.apply({ type: "chill", chance: 1, dur: F.dur, power: F.power }, 0); }, // 이미 둔하면 다시 안 걸어 상태 글자가 겹치지 않게
    tick(K) {
      const { sc, st } = K, L = FUSE_FX.wall.life * 1000;
      for (const w of st.walls ?? []) {
        if (!w.o.active) continue;
        if (now() - w.t > L) { crumble(sc, w); continue; }
        for (const e of foes(sc)) {
          const b = e.body;
          if (Math.abs(e.cx - w.x) < 10 + b.w / 2 && b.y > w.y - 46 && b.y - b.h < w.y) (b.x = w.x + (e.cx < w.x ? -1 : 1) * (11 + b.w / 2)), (b.vx = 0);
        }
        for (const pr of sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.abs(pr.x - w.x) < 12 && pr.y > w.y - 48 && pr.y < w.y && sc.projectiles.kill(pr);
      }
      st.walls = (st.walls ?? []).filter((w) => w.o.active);
    },
    cleanup(K) { for (const w of K.st.walls ?? []) w.o.active && w.o.destroy(); K.st.walls = []; },
    // 우클릭: 지진 강타 몸동작 그대로, 솟는 것이 바위 대신 얼음 기둥(성벽)
    special: (base) => ({
      ...base,
      tick(X, c, dt, I) {
        const p = X.p, b = p.body;
        if (c.ph === 1 && b.onGround) {
          c.ph = 2, (c.t2 = c.t);
          const Wl = FUSE_FX.wall, gy = b.y, x0 = p.cx + c.dir * 18, k = K(X.W);
          X.W.hitRadius(x0, gy - 10, 40, new Set(), { ...X.W.hitParams(1 * X.scale(), { knockback: 200, stagger: 0.9, arc: "smash" }, c.dir, "special"), element: "ice", knockUp: 160 });
          PFX.play(X.sc, "ice", "burst", 1, x0, gy - 8), X.fx.shake(5), X.fx.stop(0.07), X.snd("thud", 1);
          for (let i = 0; i < Wl.n; i++) X.sc.time.delayedCall(70 * (i + 1), () => k && !X.p.dead && raiseWall(k, x0 + c.dir * (22 + i * Wl.gap), gy, c.dir));
        }
        c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
      },
    }),
  },
};
const j0Sound = (K) => R?.sound.play("lightning", 0.3);
// 뇌전 꿰창 우클릭: 착지점에서 가까운 적부터 번개로 튀며 찌름, 주인공도 따라 옮겨 감 · 끝나면 지나온 길이 한 번 더 터짐
function stormHops(X, c) {
  const S = FUSE_FX.storm, sc = X.h, p = X.p, done = new Set(), path = [[p.cx, p.cy]];
  let at = { x: p.cx, y: p.cy };
  const hop = (i) => {
    if (p.dead || i >= S.hops) return finish();
    const nx = foes(sc).filter((o) => !done.has(o) && Math.hypot(o.cx - at.x, o.cy - at.y) < S.range).sort((a, b) => Math.hypot(a.cx - at.x, a.cy - at.y) - Math.hypot(b.cx - at.x, b.cy - at.y))[0];
    if (!nx) return finish();
    done.add(nx);
    zap(sc, at.x, at.y, nx.cx, nx.cy, 2);
    sc.hitTarget(nx, { ...X.W.hitParams(S.dmg * X.scale(), { knockback: 80, stagger: 0.5 }, Math.sign(nx.cx - at.x) || 1, "special"), element: "lightning", status: { type: "stun", chance: 0.5, dur: 0.3 } });
    // 몸째 번개: 그 적 옆으로
    const side = Math.sign(nx.cx - at.x) || 1;
    p.body.x = nx.cx - side * (nx.body.w / 2 + 8), (p.body.vx = 0), (p.facing = side), (p.iframes = Math.max(p.iframes, 0.2));
    at = { x: nx.cx, y: nx.cy }, path.push([at.x, at.y]);
    R?.sound.play("lightning", 0.4);
    sc.time.delayedCall(S.gap * 1000, () => hop(i + 1));
  };
  const finish = () => {
    if (path.length < 2) return;
    sc.time.delayedCall(120, () => {
      for (let i = 1; i < path.length; i++) zap(sc, ...path[i - 1], ...path[i], 3);
      for (const t of done) alive(t) && sc.hitTarget(t, { ...X.W.hitParams(S.final * X.scale(), { knockback: 60, stagger: 0.3 }, 1, "special"), element: "lightning", source: "aoe", noReact: !0 });
      PFX.play(sc, "lightning", "burst", 1, ...path[path.length - 1]), sc.fx.shake(3);
    });
  };
  hop(0);
}
function raiseWall(K, gx, gy0, dir) {
  const { sc, st, ws } = K, Wl = FUSE_FX.wall, gy = groundAt(sc, gx, gy0);
  FX.iceWall(sc);
  const o = sc.add.image(gx, gy + 2, "fz_icewall").setOrigin(0.5, 1).setDepth(9.5).setScale(1, 0.05);
  sc.tweens.add({ targets: o, scaleY: 1, duration: 150, ease: "Back.easeOut" });
  PFX.play(sc, "ice", "burst", 0, gx, gy - 10), R?.sound.play("ice", 0.5);
  for (const e of foes(sc)) Math.abs(e.cx - gx) < 14 + e.body.w / 2 && Math.abs(e.body.y - gy) < 30 && sc.hitTarget(e, { ...ws.hitParams(Wl.rise, ws.def.combo[0], dir, "special"), element: "ice", knockUp: 260, source: "aoe" });
  (st.walls ??= []).push({ o, x: gx, y: gy, t: now() });
  while (st.walls.length > Wl.n) crumble(sc, st.walls.shift());
}
function groundAt(sc, x, y) {
  const s = (px, py) => sc.collider?.solidAtPx?.(px, py);
  for (let yy = Math.round(y - 30); yy < y + 80; yy++) if (s(x, yy)) return yy;
  return y;
}
function crumble(sc, w) {
  if (!w?.o.active) return;
  PFX.play(sc, "ice", "burst", 0, w.x, w.y - 20);
  sc.tweens.add({ targets: w.o, alpha: 0, scaleY: 0.2, duration: 200, onComplete: () => w.o.destroy() });
}
// 기둥을 휘둘러 부숨: 파편이 앞으로 쏟아짐 (얼리는 건 가운데 파편만 — 상태 글자가 겹겹이 뜨지 않게)
function shatter(K, w, dir, C) {
  const { ws, sc } = K;
  FX.iceShard(sc);
  for (let i = 0; i < 7; i++) {
    const a = (dir > 0 ? 0 : Math.PI) + (i - 3) * 0.13 + rnd(-0.04, 0.04);
    sc.projectiles.spawn({ sprite: "fz_shard", speed: rnd(340, 420), life: 0.45, radius: 6, pierce: 2, gravity: 200 }, w.x, w.y - 10 - i * 4, a, "player",
      { hit: { ...ws.hitParams(FUSE_FX.wall.shard, C.step, dir), element: "ice", status: i === 3 ? { type: "chill", chance: 1, dur: 2.2, power: 0.45 } : void 0 } }, {});
  }
  PFX.play(sc, "ice", "burst", 2, w.x, w.y - 22);
  R?.sound.play("ice", 0.9), sc.fx.shake(3);
  w.o.destroy();
}

// 엔진 고리 — 무기 묶음(ws)마다 상태
// 무기+마법 조합책 (fusion/wm/W*.js): 쌍마다 { n, d, swing, strike, L, shot, tick, sp: { start, ph, tick, hit, end, move } } — 부품 fusion/wmkit.js
//   주문 도구 A = 마법 융합과 같은 spells.js mkA (장비한 무기 아이템으로 만든 K) — 0.8초마다 · 방향이 바뀌면 새로 (능력치 반영)
// 융합 마법의 타격은 속성 상태(빙결 · 기절 · 빛 표식 …)를 타격 세기에 비례한 확률로만 붙인다
//   — 자잘한 타격이 무기 원래 타격 위에 겹겹이 쌓여 빙결 · 기절 글자가 화면을 덮지 않게 (한 대 세기 1 이상이면 언제나)
export function elSoft(A) {
  const h = A.hit;
  A.hit = (t, m = 1, o = {}) => h(t, m, o.elCh === void 0 ? { ...o, elCh: Math.min(1, m * FUSE_FX.wm.elPer) } : o);
  // 회오리: 달밤 배경에 묻히지 않게 흰 바람 고리를 덧그린다 (융합 도구에서만)
  const tor = A.tornado;
  A.tornado = (x, o = {}) => {
    const e = tor(x, o), sc = A.sc, g = FXL.g(sc).setDepth(27.5), sz = o.scale ?? 1;
    A.K.ent({ dur: (o.dur ?? 2.8) + 0.2, upd: (q) => {
      if (!(e.t > 0) || e.gy === void 0) return void g.clear();
      g.clear();
      const T = sc.time.now / 1000;
      for (let k = 0; k < 8; k++) {
        const u = k / 8, w = 5 + u * 20 * sz, y = e.gy - u * e.H, a0 = T * 9 + k * 0.7;
        for (let j = 0; j < 9; j++) { const a = a0 + j * 0.26; g.fillStyle(j < 3 ? 0xffffff : 0xd8f4ea, 0.85 - u * 0.35).fillRect(Math.round(e.x + Math.cos(a) * w), Math.round(y + Math.sin(a) * w * 0.22), 2, 1); }
      }
      Math.random() < 0.4 && A.puff("smoke", e.x + rnd(-10, 10) * sz, e.gy - 2, 1, "earth");
    }, end: () => g.destroy() });
    return e;
  };
  return A;
}
function toolOf(K) {
  const it = K.ws.def.frItem, z = K.st;
  if (!z.A || now() - z.At > 800 || z.Ait !== it || z.Ad !== K.p.facing) (z.A = elSoft(mkA(makeK(K.sc, it, { mult: 1, el: it?.el ?? null }, !1)))), (z.At = now()), (z.Ait = it), (z.Ad = K.p.facing);
  return z.A;
}
const bookOf = (K) => WMBOOK[K.ws.def.fuse];
W.book = {
  swing(K, C) { const B = bookOf(K); B?.swing?.(toolOf(K), K, C); },
  strike(K, C) {
    const B = bookOf(K);
    if (!B) return;
    const A = toolOf(K);
    if (K.st.props?.length) { const [x0, x1, y0, y1] = KIT.swingBox(K, C); KIT.strikeProps(A, K, x0, x1, y0, y1, C.dir, C); }
    B.strike?.(A, K, C);
  },
  hit(K, t, C, src, hp) {
    const B = bookOf(K);
    if (!B || !t) return;
    const A = toolOf(K);
    hp?.fzRide && hp.fzRide.pr?._fzTok === hp.fzRide.tok && hp.fzRide.onHit(t);
    if (K.ws.sp || src === "special") {
      const seen = K.ws.sp ? (K.ws.sp._fzSeen ??= new Set()) : (K.st.pSeen = now() - (K.st.pT ?? 0) > 1500 ? new Set() : K.st.pSeen ?? new Set());
      K.ws.sp || (K.st.pT = now());
      if (seen.has(t) || seen.size >= 8) return;
      seen.add(t);
      return void B.sp?.hit?.(A, K, t, K.ws.sp ?? {});
    }
    B.L?.(A, t, C ?? {}, K);
  },
  shot(K, C, pr) { const B = bookOf(K); B?.shot?.(toolOf(K), K, C, pr); },
  tick(K, dt) { const B = bookOf(K); B?.tick && B.tick(toolOf(K), K, dt); },
  cleanup(K) { for (const P of [...(K.st.props ?? [])]) P.kill("swap"); for (const k of Object.keys(K.st)) K.st[k]?.gone === !1 && K.st[k].drop(); },
  // 우클릭: 바탕 특수 몸동작 그대로 + 단계가 바뀔 때마다(ph) 그 쌍의 마법
  special: (base, key) => {
    const E = WMBOOK[key]?.sp;
    if (!E) return base;
    const ctx = (X) => { const k = K(X.W); return [k ? toolOf(k) : null, k]; };
    return {
      ...base,
      dur: E.dur ?? base.dur,
      start(X, c, I) { base.start(X, c, I); c._ph = c.ph; const [A, k] = ctx(X); A && E.start?.(A, k, c, X, I); },
      move: E.move ? (X, c, dt) => E.move(X, c, dt) ?? base.move(X, c, dt) : base.move,
      tick(X, c, dt, I) {
        base.tick(X, c, dt, I);
        const [A, k] = ctx(X);
        if (!A) return;
        if (c.ph !== c._ph) (c._ph = c.ph), E.ph?.(A, k, c, c.ph, X);
        E.tick?.(A, k, c, dt, X, I);
      },
      end(X, c) { base.end?.(X, c); const [A, k] = ctx(X); A && E.end?.(A, k, c, X); },
      pose: E.pose ? (F, c, p) => E.pose(F, c, p) ?? base.pose(F, c, p) : base.pose,
    };
  },
};
function K(ws) {
  const k = ws.def?.fuse, beh = k && W[FUSE_DEFS[k]?.beh];
  const z = (ws._fz ??= { key: null, st: {} });
  if (z.key !== k) (z.beh?.cleanup?.({ ws, p: ws.p, sc: ws.p.host, st: z.st }), (z.key = k), (z.st = {}), (z.beh = beh));
  return beh ? { ws, p: ws.p, sc: ws.p.host, st: z.st, beh } : null;
}
export const fzSwing = (ws, C) => { const k = K(ws); k?.beh.swing?.(k, C); };
export const fzStrike = (ws, C) => { const k = K(ws); k?.beh.strike?.(k, C); };
export const fzHit = (ws, t) => { const k = K(ws); k?.beh.hit?.(k, t, ws.cur); };
// 무기 · 특수 투사체가 맞힘 (활 · 석궁 · 지팡이 · 차크람 …) — 혼이 만든 투사체(fzNo)는 다시 부르지 않는다
export const fzProjHit = (sc, t, hit) => { const ws = sc.player?.weapons; if (!ws || hit?.fzNo) return; const k = K(ws); k?.beh.hit?.(k, t, null, hit?.source, hit); };
// 원거리 무기가 쏜 투사체 하나 (활 · 석궁 · 지팡이 · 마도서 · 차크람) — 조합책이 그 투사체에 마법을 싣는다
export const fzShot = (ws, C, pr) => { const k = K(ws); k?.beh.shot?.(k, C, pr); };
export const fzTick = (ws, dt) => { const k = K(ws); k?.beh.tick?.(k, dt); };
// 우클릭: 바탕 특수(specials.js)를 혼이 바꾼 것 — 몸동작 · 자세는 바탕 것을 쓴다
const SPC = new Map();
export function fzSpecial(def, base) {
  const k = def?.fuse, beh = k && W[FUSE_DEFS[k]?.beh];
  if (!beh?.special || !base) return base;
  SPC.has(k) || SPC.set(k, beh.special(base, k));
  return SPC.get(k);
}

// ══ 스킬 ══ (S = skills.js 스킬 도구)
const SKILL = {
  // 회전베기 + 회오리: 몸이 회오리의 눈 — 끌어당겨 돌리며 베다가 마지막에 하늘로
  eyeOfStorm(S) {
    const { sc, p } = S, n = 7, dur = n * 0.12;
    FX.vortex(sc);
    const v = sc.add.sprite(p.cx, p.cy, "fz_vortex", 0).setDepth(21).setAlpha(0.95).play("fz_vortex_anim");
    sc.tweens.add({ targets: v, alpha: 0, delay: dur * 1000, duration: 250, onComplete: () => v.destroy() });
    const ev = sc.time.addEvent({ delay: 16, repeat: Math.round((dur * 1000 + 250) / 16), callback: () => v.active && v.setPosition(p.cx, p.cy) });
    R?.sound.play("dash", 0.6);
    S.spin({
      n, r: 50, m: 0.45, kb: 0,
      each: (x, y, i) => {
        for (const t of foes(sc)) {
          if (t.kind === "boss") continue;
          const dx = x - t.cx, d = Math.hypot(dx, y - t.cy);
          if (d > 170) continue;
          if (i < n - 1) (t.body.vx = Math.sign(dx) * Math.min(340, 120 + d * 1.6)), (t.body.vy = Math.min(t.body.vy, -70)); // 끌려 들어와 떠오름
          else if (d < 90) (t.body.vy = -560), (t.body.vx = -Math.sign(dx) * 200), S.hit(t, 1.2, { kb: 0, stag: 0.6 });
        }
        i === n - 1 && (PFX.play(sc, "wind", "burst", 2, x, y), sc.fx.shake(3), R?.sound.play("swingHeavy", 0.8), ev.remove());
      },
    });
  },
};
export function fzSkill(it) {
  const D = fuseDefOf(it), f = D && SKILL[D.beh];
  return f ?? null;
}

// ══ 방어구 ══
// 방어구+마법: 대시 (engine run.js → FG.perkDash → hits.js)
const armorCast = (sc) => { const el = sc.fr.equip.armor.el; FXT.castFx(sc, FXP.play, sc.player, FXP.colOf(el ? VFX.pfxEl(el) : "phys")); }; // 방어구 효과가 터질 때 발밑 원진 (티어)
export function fzDash(sc) {
  const D = fuseDefOf(sc.fr?.equip?.armor);
  D && AMBOOK[D.key] && FXT.run(FXT.tierOf(sc.fr.equip.armor), () => (armorCast(sc), armorDash(armorTool(sc), armorK(sc), D.key)));
  // 방어구+방어구: 대시 시작 · 끝 (fusion/aa*.js)
  if (D && AABOOK[D.key] && sc.player) { const x0 = sc.player.cx; fzArmor(sc, "dashS", { x0 }); sc.time.delayedCall(AX.N.dashE * 1000, () => fzArmor(sc, "dashE", { x0 })); }
}
// 방어구+방어구: 그 쌍의 순간(ev)이면 동작 — 같은 방어구는 balance.js FUSE_FX.aa.cd 초마다 한 번
export function fzArmor(sc, ev, c0 = {}) {
  const p = sc.player, D = p && !p.dead && fuseDefOf(sc.fr?.equip?.armor), E = D && AABOOK[D.key];
  if (!E || E.on !== ev) return;
  const K = armorK(sc), now = sc.time.now;
  if ((K.st._aaT ?? 0) > now) return;
  K.st._aaT = now + (AX.N.cd[ev] ?? AX.N.cd.hurt) * 1000;
  const c = { x: p.cx, y: p.cy, dir: p.facing, x0: p.cx };
  for (const k in c0) c0[k] !== void 0 && (c[k] = c0[k]);
  try { FXT.run(FXT.tierOf(sc.fr.equip.armor), () => (armorCast(sc), E.f(armorTool(sc), K, AX, c))); } catch (e) { console.warn("[방어구 융합]", D.key, e); }
}
// 매 프레임: 착지(높은 데서) · 공중 점프 알아채기 (tick.js)
export function fzArmorTick(sc) {
  const p = sc.player;
  if (!p || !p.body) return;
  const D = fuseDefOf(sc.fr?.equip?.armor);
  if (!D || !AABOOK[D.key]) return;
  const st = (sc.__aaTk ??= { g: !0, vy: 0, aj: p.airJumps ?? 0 }), on = !!p.body.onGround;
  on && !st.g && st.vy > AX.N.landVy && fzArmor(sc, "land");
  !on && (p.airJumps ?? 0) < st.aj && fzArmor(sc, "jump");
  st.g = on, st.vy = p.body.vy, st.aj = p.airJumps ?? 0;
}
const armorK = (sc) => ({ p: sc.player, sc, ws: sc.player.weapons, st: (sc.__amSt ??= {}) });
const armorTool = (sc) => elSoft(mkA(makeK(sc, sc.fr.equip.armor, { mult: 1, el: sc.fr.equip.armor?.el ?? null }, !1)));
const ARMOR = {
  // 판금 + 가시 방패: 막는 순간 판이 일어서 가시 — 때린 적 찌르고 밀침 · 투사체는 튕겨 돌려보냄 · 안 막아도 세게 맞으면 가끔
  spikePlate(sc, p, S, C) {
    const guard = !!sc.fr?.guard, heavy = C > p.maxHp * 0.06;
    if (!guard && !(heavy && Math.random() < 0.3)) return C;
    bristle(sc, p);
    const at = S?.attacker, dmg = p.stats.atk * (guard ? 0.9 : 0.5);
    if (at && alive(at) && Math.abs(at.cx - p.cx) < 80) sc.hitTarget(at, { dmg, element: null, knock: 280, stagger: 0.5, dir: Math.sign(at.cx - p.cx) || 1, source: "aoe", noReact: !1 });
    else if (guard && S && S.melee === !1) {
      // 날아온 것을 튕겨 돌려보냄
      FX.spike(sc);
      const d = S.srcX != null ? Math.sign(S.srcX - p.cx) || p.facing : p.facing;
      sc.projectiles.spawn({ sprite: "fz_spike", speed: 420, life: 0.7, radius: 6, pierce: 1 }, p.cx + d * 10, p.cy - 4, d > 0 ? 0 : Math.PI, "player", { hit: { dmg: dmg * 1.2, element: null, knock: 160, stagger: 0.3, dir: d, source: "aoe" } }, {});
    }
    return guard ? C * 0.7 : C;
  },
};
function bristle(sc, p) {
  FX.spike(sc);
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI + (i / 9) * Math.PI, x = p.cx + Math.cos(a) * 8, y = p.cy - 2 + Math.sin(a) * 12;
    const s = sc.add.image(x, y, "fz_spike").setDepth(22).setRotation(a + Math.PI / 2).setScale(0.2, 0.2);
    sc.tweens.add({ targets: s, scaleX: 1, scaleY: 1, x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6, duration: 90, ease: "Back.easeOut", yoyo: !0, hold: 160, onComplete: () => s.destroy() });
  }
  R?.sound.play("block", 0.8);
}
export function fzHurt(sc, p, S, C) {
  const D = fuseDefOf(sc.fr?.equip?.armor), f = D && ARMOR[D.beh];
  D && AMBOOK[D.key] && armorHurt(armorTool(sc), armorK(sc), D.key, S, !!sc.fr?.guard); // 방어구+마법 (fusion/am.js)
  if (D && AABOOK[D.key]) {
    // 방어구+방어구: 막음 · 투사체에 맞음 · 맞음 (그 쌍이 고른 순간 하나)
    const at = S?.attacker && alive(S.attacker) ? S.attacker : null, sx = S?.srcX ?? at?.cx, dir = sx != null ? Math.sign(sx - p.cx) || p.facing : p.facing, c = { dir, at };
    sc.fr?.guard ? fzArmor(sc, "guard", c) : (S?.melee === !1 && fzArmor(sc, "shot", c), fzArmor(sc, "hurt", c));
  }
  return f ? f(sc, p, S, C) : C;
}
