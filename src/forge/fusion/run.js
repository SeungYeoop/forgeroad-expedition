// 융합 동작 (5단계): 혼이 바탕의 동작 자체를 바꾼다 — "N타에 발사" 같은 덧붙이기가 아니다
//   무기: 엔진 weaponset가 부르는 고리 fzSwing(휘두름 시작) · fzStrike(판정 시작) · fzHit(맞힘) · fzTick(매 장면)
//   스킬: fzSkill(시전) — 스킬 도구(S, skills.js) 위에서 · 방어구: fzHurt(맞을 때, runstate hurtMod)
//   상태는 무기 묶음(ws._fz)에 융합 키별로 — 무기를 바꾸면 남은 연출을 치운다
import { FUSE_DEFS, fuseDefOf } from "./defs.js";
import * as FX from "./fxart.js";
import * as PFX from "../pfx.js";

import { R } from "../glue/base.js";
const now = () => performance.now();
const rnd = (a, b) => a + Math.random() * (b - a);
const alive = (t) => t && !t.dead && !t.removed;
const foes = (sc) => (sc.enemies ?? []).filter(alive);

// 번개 한 줄기: 들쭉날쭉 두 겹(굵은 보라 + 가는 흰 노랑) · 0.15초에 사라짐
function zap(sc, x0, y0, x1, y1, w = 1) {
  const g = sc.add.graphics().setDepth(27).setBlendMode(1), n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9)), pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? rnd(-6, 6) : 0; pts.push([x0 + (x1 - x0) * u + j * 0.4, y0 + (y1 - y0) * u + j]); }
  for (const [c, lw] of [[0x8a5cff, 2 + w], [0xfffbb0, 1]]) { g.lineStyle(lw, c, 1).beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.strokePath(); }
  sc.tweens.add({ targets: g, alpha: 0, duration: 150, onComplete: () => g.destroy() });
}

// ══ 무기 ══
const W = {
  // 장검 + 화염구: 궤적이 불길로 굳어 날아감 · 열 3단 · 마지막 베기는 말린 불덩이
  flameArc: {
    strike(K, C) {
      const { ws, p, sc, st } = K, dir = C.dir, last = C.idx === ws.def.combo.length - 1;
      st.heat = Math.min(3, (st.heat ?? 0) + 1), (st.lt = now());
      const h = st.heat, P = sc.projectiles, x = p.cx + dir * 14, y = p.cy - 3;
      if (!last) {
        FX.flameArc(sc);
        P.spawn({ sprite: "fz_flamearc", speed: 300 + h * 45, life: 0.3 + h * 0.07, radius: 11 + h * 2, pierce: 99, trail: 0 }, x, y, dir > 0 ? 0 : Math.PI, "player",
          { hit: { ...ws.hitParams(0.42 + h * 0.14, C.step, dir), element: "fire", status: { type: "burn", chance: 0.35, dur: 2, power: 0.12 } } }, { scale: 0.85 + h * 0.14 });
      } else {
        FX.fireBall(sc);
        P.spawn({ sprite: "fz_fireball", speed: 260, life: 0.9, radius: 12, pierce: 0, aoe: 30 + h * 9, trail: 0 }, x, y, dir > 0 ? 0 : Math.PI, "player",
          { hit: { ...ws.hitParams(0.8 + h * 0.3, C.step, dir), element: "fire", status: { type: "burn", chance: 1, dur: 3, power: 0.18 } } }, { scale: 0.8 + h * 0.15 });
        st.heat = 0;
        R?.sound.play("explosion", 0.35);
      }
      sc.fx.burst("rise", x, y, 3 + h * 2, 0xff9a40);
    },
    tick(K, dt) {
      const { p, sc, st } = K;
      st.heat > 0 && now() - (st.lt ?? 0) > 1300 && (st.heat = Math.max(0, st.heat - dt * 2));
      // 달아오른 칼에서 이는 불티 (열만큼)
      if ((st.heat ?? 0) > 0.2 && (st.et = (st.et ?? 0) - dt) <= 0) {
        st.et = 0.12 / st.heat;
        sc.fx.burst("rise", p.cx + p.facing * rnd(6, 20), p.cy - rnd(2, 10), 1, st.heat > 2 ? 0xffe0a0 : 0xff7a30);
      }
    },
  },
  // 창 + 연쇄 번개: 꿰인 적 = 전도체(4초) · 전도체끼리 번개가 이어져 탐 · 마지막 찌르기로 전도체를 꿰면 한꺼번에 방전
  conductor: {
    strike(K, C) {
      const { p, sc } = K, tip = p.cx + C.dir * ((C.step.range ?? 50) * 0.85);
      sc.fx.anim?.("ring", tip, p.cy - 2, { scale: 0.55, tint: 0xfff6a0 });
      R?.sound.play("lightning", 0.25);
    },
    hit(K, t, C) {
      const { ws, sc } = K, last = C && C.idx === ws.def.combo.length - 1, was = (t._fzCond ?? 0) > now();
      t._fzCond = now() + 4000;
      if (last && was) {
        const L = foes(sc).filter((o) => (o._fzCond ?? 0) > now() && Math.hypot(o.cx - t.cx, o.body.y - t.body.y) < 260);
        for (const o of L) {
          zap(sc, t.cx, t.body.y - t.body.h / 2, o.cx, o.body.y - o.body.h / 2, 2);
          sc.hitTarget(o, { ...ws.hitParams(0.9, C.step, C.dir), element: "lightning", source: "aoe", noReact: o !== t, status: { type: "stun", chance: 1, dur: 0.35 } });
          o._fzCond = 0;
        }
        PFX.play(sc, "lightning", "burst", 1, t.cx, t.body.y - t.body.h / 2);
        sc.fx.shake(3), R?.sound.play("lightning", 0.6);
      }
    },
    tick(K, dt) {
      const { ws, sc, st } = K, L = foes(sc).filter((o) => (o._fzCond ?? 0) > now());
      if (!L.length) return;
      // 머금은 번개: 몸 둘레 잔 불티
      if ((st.ct = (st.ct ?? 0) - dt) <= 0) {
        st.ct = 0.12;
        for (const o of L) { const y = o.body.y - o.body.h * rnd(0.2, 0.9), x = o.cx + rnd(-o.body.w, o.body.w) * 0.6; zap(sc, x, y, x + rnd(-6, 6), y + rnd(-6, 6), 0); }
      }
      // 전도체끼리 이어짐 (0.6초마다)
      if ((st.lt = (st.lt ?? 0) - dt) <= 0) {
        st.lt = 0.6;
        const step = ws.def.combo[0];
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
          const a = L[i], b = L[j];
          if (Math.hypot(a.cx - b.cx, a.body.y - b.body.y) > 170) continue;
          zap(sc, a.cx, a.body.y - a.body.h / 2, b.cx, b.body.y - b.body.h / 2, 1);
          for (const o of [a, b]) sc.hitTarget(o, { ...ws.hitParams(0.22, step, Math.sign(o.cx - a.cx) || 1), element: "lightning", source: "aoe", noReact: !0 });
        }
      }
    },
  },
  // 전투망치 + 빙벽: 마지막 내려찍기 자리에 얼음 기둥(벽, 최대 2 · 4초) · 다음 타로 벽을 부수면 파편이 앞으로 쏟아짐
  iceWall: {
    strike(K, C) {
      const { ws, p, sc, st } = K, dir = C.dir, last = C.idx === ws.def.combo.length - 1, reach = C.step.range ?? 50;
      st.walls = (st.walls ?? []).filter((w) => w.o.active);
      // 부수기: 휘두름 범위 안의 벽
      const x0 = dir > 0 ? p.cx : p.cx - reach - 8, x1 = dir > 0 ? p.cx + reach + 8 : p.cx;
      const hitW = st.walls.find((w) => w.x > x0 && w.x < x1 && Math.abs(w.y - p.body.y) < 60);
      if (hitW) return void shatter(K, hitW, dir, C);
      if (!last) return;
      const gx = p.cx + dir * reach * 0.8, gy = groundAt(sc, gx, p.body.y);
      FX.iceWall(sc);
      const o = sc.add.image(gx, gy + 2, "fz_icewall").setOrigin(0.5, 1).setDepth(9.5).setScale(1, 0.05);
      sc.tweens.add({ targets: o, scaleY: 1, duration: 160, ease: "Back.easeOut" });
      PFX.play(sc, "ice", "burst", 1, gx, gy - 10);
      R?.sound.play("ice", 0.6), sc.fx.shake(2);
      const w = { o, x: gx, y: gy, t: now() };
      st.walls.push(w);
      st.walls.length > 2 && crumble(sc, st.walls.shift());
    },
    tick(K) {
      const { sc, st } = K;
      for (const w of st.walls ?? []) {
        if (!w.o.active) continue;
        if (now() - w.t > 4000) { crumble(sc, w); continue; }
        // 적 · 적 투사체를 막는다
        for (const e of foes(sc)) {
          const b = e.body;
          if (Math.abs(e.cx - w.x) < 10 + b.w / 2 && b.y > w.y - 46 && b.y - b.h < w.y) (b.x = w.x + (e.cx < w.x ? -1 : 1) * (11 + b.w / 2)), (b.vx = 0);
        }
        for (const pr of sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.abs(pr.x - w.x) < 12 && pr.y > w.y - 48 && pr.y < w.y && sc.projectiles.kill(pr);
      }
      st.walls = (st.walls ?? []).filter((w) => w.o.active);
    },
    cleanup(K) { for (const w of K.st.walls ?? []) w.o.active && w.o.destroy(); K.st.walls = []; },
  },
};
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
function shatter(K, w, dir, C) {
  const { ws, sc } = K;
  FX.iceShard(sc);
  for (let i = 0; i < 7; i++) {
    const a = (dir > 0 ? 0 : Math.PI) + (i - 3) * 0.13 + rnd(-0.04, 0.04);
    sc.projectiles.spawn({ sprite: "fz_shard", speed: rnd(340, 420), life: 0.45, radius: 6, pierce: 2, gravity: 200 }, w.x, w.y - 10 - i * 4, a, "player",
      { hit: { ...ws.hitParams(0.6, C.step, dir), element: "ice", status: i === 3 ? { type: "chill", chance: 1, dur: 2.2, power: 0.45 } : void 0 } }, {}); // 얼리는 건 가운데 파편만 (상태 글자가 겹겹이 뜨지 않게)
  }
  PFX.play(sc, "ice", "burst", 2, w.x, w.y - 22);
  R?.sound.play("ice", 0.9), sc.fx.shake(3);
  w.o.destroy();
}

// 엔진 고리 — 무기 묶음(ws)마다 상태
function K(ws) {
  const k = ws.def?.fuse, beh = k && W[FUSE_DEFS[k]?.beh];
  const z = (ws._fz ??= { key: null, st: {} });
  if (z.key !== k) (z.beh?.cleanup?.({ ws, p: ws.p, sc: ws.p.host, st: z.st }), (z.key = k), (z.st = {}), (z.beh = beh));
  return beh ? { ws, p: ws.p, sc: ws.p.host, st: z.st, beh } : null;
}
export const fzSwing = (ws, C) => { const k = K(ws); k?.beh.swing?.(k, C); };
export const fzStrike = (ws, C) => { const k = K(ws); k?.beh.strike?.(k, C); };
export const fzHit = (ws, t) => { const k = K(ws); k?.beh.hit?.(k, t, ws.cur); };
export const fzTick = (ws, dt) => { const k = K(ws); k?.beh.tick?.(k, dt); };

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
  return f ? f(sc, p, S, C) : C;
}
