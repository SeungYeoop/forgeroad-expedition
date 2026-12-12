// 스킬+스킬 융합 부품 (5단계 SS): 두 기술이 화면에 내놓는 것(돌아가는 칼날 · 초승달 검기 · 사슬 · 덫 · 단검 · 잔상 · 균열 · 섬광 …)을 실제로 그리고 다루는 도구
//   S = 스킬 도구(skills.js mkS: mkA + 회전 · 돌진 · 내려찍기 …) · 무기 그림은 지금 든 무기 · 수치는 balance.js FUSE_FX.ss
import * as V from "../vfx.js";
import * as U from "./wmkit.js";
import * as G from "./wwkit.js";
import { BASE } from "../items.js";
import { FUSE_FX } from "../balance.js";

export const N = FUSE_FX.ss;
export const { PI, rnd, tx, ty, alive, isBoss, light } = U;
// 든 무기 그림 id (융합 무기면 바탕)
export function wid(S) {
  const w = S.sc.fr?.equip?.weapon;
  const id = w ? (w.tier ? w.primary ?? w.mats?.[0] : w.id) : null;
  return id && BASE[id]?.kind === "weapon" ? id : "W01";
}
export const me = (S) => ({ x: S.p.cx, y: S.p.cy });
export const fwd = (S) => (S.p.facing > 0 ? 0 : PI);
export const front = (S, r = 260, n = 1) => S.K.near(S.p.cx + S.p.facing * r * 0.4, S.p.cy, r, n);
export const gnd = (S, x, y) => S.gy(x, y ?? S.p.body.y - 8);
export const canMove = (t) => alive(t) && !isBoss(t) && light(t);
// 무기 그림 동작 (든 무기)
export const thrust = (S, x, y, ang, o = {}) => G.thrust(S, wid(S), x, y, ang, { m: N.lt, ...o });
export const swing = (S, cx, cy, a0, a1, o = {}) => G.swing(S, wid(S), cx, cy, a0, a1, { m: N.lt, ...o });
export const slam = (S, x, gy, o = {}) => G.slam(S, wid(S), x, gy, { m: N.md, ...o });
export const toss = (S, x, y, ang, o = {}) => G.toss(S, S.K, wid(S), x, y, ang, { m: N.lt, ...o });
export const wspr = (S, x, y, ang, o = {}) => G.wspr(S, wid(S), x, y, ang, o);

// ── 회전: 든 무기가 (움직여도 따라가는) 중심 둘레를 turns바퀴 돈다 — 칼날 자리를 지나는 적을 벰 ──
//   o: turns · per(한 바퀴 초) · r(수 또는 u → 수, u = 0~1 진행) · at(u) → 중심 · flat(세로 납작) · m · cd(같은 적 다시 벨 때까지 초)
//      tip(x, y, 접선각, u) 칼끝 매 순간 · turn(i, c, r) 한 바퀴 끝날 때마다 · each(t, x, y) · end(x, y, r)
export function whirl(S, o = {}) {
  const sc = S.sc, turns = o.turns ?? 4, per = o.per ?? 0.18, dur = turns * per, d = o.dir ?? S.p.facing, cd = new Map();
  const s = wspr(S, S.p.cx, S.p.cy, 0, { scale: o.scale ?? 1.5 });
  let a = o.a0 ?? -PI / 2, acc = 0, t = 0, k = 0;
  const R = (u) => (typeof o.r === "function" ? o.r(u) : o.r ?? 40), C = (u) => (o.at ? o.at(u) : me(S));
  S.K.ent({ dur: dur + 0.02, upd: (e, dt) => {
    t = Math.min(dur, t + dt);
    const u = t / dur, c = C(u), r = R(u), fl = o.flat ?? 1;
    a += d * ((PI * 2) / per) * dt;
    const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r * fl;
    s.setPosition(c.x + Math.cos(a) * r * 0.55, c.y + Math.sin(a) * r * 0.55 * fl).setRotation(G.rotFor(a));
    if ((acc += dt) > 0.035) ((acc = 0), S.slash(c.x, c.y, r + 6, a - d * 1.1, a, o.el ?? "phys", o.w ?? 5, 150));
    for (const [q, v] of cd) cd.set(q, v - dt);
    for (const v of S.K.tin(x, y, o.hr ?? 16)) {
      if ((cd.get(v) ?? 0) > 0) continue;
      cd.set(v, o.cd ?? 0.16);
      S.hit(v, o.m ?? N.tick, { kb: o.kb ?? 90, dir: Math.sign(v.body.x - c.x) || 1, ...(o.ho ?? {}) });
      o.each?.(v, x, y);
    }
    o.tip?.(x, y, a + (d * PI) / 2, u);
    if (t >= (k + 1) * per - 1e-6 && k < turns) (o.turn?.(k, c, r), k++, S.snd("swing", 1 + k * 0.04));
    t >= dur && (e.t = 0);
  }, end: () => {
    sc.tweens.add({ targets: s, alpha: 0, duration: 120, onComplete: () => s.destroy() });
    const c = C(1);
    o.end?.(c.x, c.y, R(1));
  } });
  S.snd("swing", 1);
  o.iframes !== 0 && (S.p.iframes = Math.max(S.p.iframes, dur));
}

// ── 이빨 덫: 땅에 벌어진 쇠 이빨 — 밟은 적을 물어 묶는다 ──
export function trapAt(S, x, o = {}) {
  const sc = S.sc, g0 = o.gy ?? gnd(S, x), g = sc.add.graphics().setDepth(9.7);
  const draw = (k) => {
    g.clear().fillStyle(0x2a2428, 1).fillRect(x - 8, g0 - 2, 16, 2).fillStyle(0x6a6470, 1).fillRect(x - 1, g0 - 3, 2, 1);
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 4; i++) {
      const bx = x + s * (2 + i * 2), h = 2 + (i % 2);
      g.fillStyle(i % 2 ? 0xd8d8e0 : 0xa8a8b4, 1).fillRect(bx - (s < 0 ? 1 : 0), g0 - 2 - h * (1 - k) - k * 4, 1, h);
    }
    k > 0 && g.fillStyle(0x8a8490, 1).fillRect(x - 6, g0 - 6, 12, 2);
  };
  draw(0);
  sc.tweens.add({ targets: g, alpha: { from: 0, to: 1 }, duration: 120 });
  let done = !1;
  const T = { x, gy: g0, g, snap: null };
  S.K.ent({ dur: o.life ?? 8, upd: (e) => {
    if (done) return;
    const t = S.K.trect(x - 9, x + 9, g0 - 34, g0 + 4)[0];
    if (!t) return;
    done = !0;
    draw(1);
    S.hit(t, o.m ?? N.md, { kb: 0, st: { stun: o.hold ?? N.hold } });
    S.puff("spark", x, g0 - 4, 8, "phys");
    S.snd("crit", 1.2);
    o.snap?.(t, x, g0);
    S.later(600, () => sc.tweens.add({ targets: g, alpha: 0, duration: 300 }));
    e.t = Math.min(e.t, 1);
  }, end: () => g.destroy() });
  return T;
}

// ── 급소 별빛: 적 몸에 금빛 네 갈래 별이 맺혔다가 그 자리를 치명타로 ──
export function star(S, x, y, s = 1, ms = 260) {
  const g = S.sc.add.graphics().setDepth(31).setBlendMode(1);
  let u = 0;
  S.K.ent({ dur: ms / 1000, upd: (e, dt) => {
    u += (dt * 1000) / ms;
    const k = Math.sin(Math.min(1, u) * PI) * s, L = 10 * k, W = 2 * k + 0.5;
    g.clear().fillStyle(0xfff0a0, 0.9).fillTriangle(x - L, y, x, y - W, x, y + W).fillTriangle(x + L, y, x, y - W, x, y + W).fillTriangle(x, y - L, x - W, y, x + W, y).fillTriangle(x, y + L, x - W, y, x + W, y);
    g.fillStyle(0xffffff, 1).fillRect(x - 1, y - 1, 2, 2);
  }, end: () => g.destroy() });
}
export function gleam(S, t, m = N.hv, o = {}) {
  if (!alive(t)) return;
  const [x, y] = S.tp(t);
  star(S, x + rnd(-3, 3), y - 3, o.s ?? 1.2, o.ms ?? 260);
  S.later((o.ms ?? 260) * 0.7, () => {
    if (!alive(t)) return;
    S.flash(tx(t), ty(t), 12, "light", 160);
    S.rays(tx(t), ty(t), 18, "light", 6);
    S.hit(t, m, { crit: 1, kb: o.kb ?? 80, stag: 0.5 });
    S.snd("crit", 1.1);
    o.then?.(t);
  });
}

// ── 처형 내려치기: 든 무기가 적 머리 위에서 목으로 떨어진다 (체력이 적으면 그대로 끝) ──
export function chop(S, t, o = {}) {
  if (!alive(t)) return;
  const x = tx(t), y0 = t.body.y - t.body.h - 34, s = wspr(S, x, y0, PI / 2, { scale: o.scale ?? 1.7 });
  S.sc.tweens.add({ targets: s, y: t.body.y - t.body.h + 4, duration: o.ms ?? 110, ease: "Quad.easeIn", onComplete: () => {
    S.slash(x, t.body.y - t.body.h + 2, 16, -PI / 2 - 0.3, PI / 2 + 0.3, "fire", 5, 220);
    S.puff("spark", x, t.body.y - t.body.h + 4, 6, "fire");
    S.shake(3);
    const dead = S.tryExec(t, o.th ?? N.exec, o.m ?? N.big, { reset: o.reset ?? 0 });
    o.then?.(t, dead);
    S.sc.tweens.add({ targets: s, alpha: 0, delay: 120, duration: 160, onComplete: () => s.destroy() });
  } });
}

// ── 사슬 갈고리 돌리기: 갈고리가 걸린 적(또는 빈 갈고리)을 사슬째 내 둘레로 돌려 부딪히는 적을 치고, 끝에 던진다 ──
export function flail(S, o = {}) {
  const sc = S.sc, p = S.p, R = o.R ?? 64, turns = o.turns ?? 2, dur = o.dur ?? 0.9, g = sc.add.graphics().setDepth(27.4);
  const t = o.t && canMove(o.t) ? o.t : null, seen = new Map();
  let a = o.a0 ?? (p.facing > 0 ? 0 : PI), u = 0;
  const d = p.facing;
  S.K.ent({ dur: dur + 0.05, upd: (e, dt) => {
    u += dt / dur;
    a += d * ((turns * PI * 2) / dur) * dt;
    const c = o.at ? o.at() : me(S), hx = c.x + Math.cos(a) * R, hy = c.y + Math.sin(a) * R * 0.75;
    g.clear().lineStyle(2, 0x9a9aa6, 1).lineBetween(c.x, c.y, hx, hy);
    for (let i = 1; i < 7; i++) g.fillStyle(0xc8c8d0, 1).fillRect(c.x + ((hx - c.x) * i) / 7 - 1, c.y + ((hy - c.y) * i) / 7 - 1, 2, 2);
    g.fillStyle(0xd8d8e0, 1).fillRect(hx - 3, hy - 3, 6, 6);
    if (t && alive(t)) ((t.body.x = hx), (t.body.y = hy + t.body.h / 2), (t.body.vx = t.body.vy = 0));
    for (const [k, v] of seen) seen.set(k, v - dt);
    for (const v of S.K.tin(hx, hy, t ? 20 : 12)) {
      if (v === t || (seen.get(v) ?? 0) > 0) continue;
      seen.set(v, 0.3);
      S.hit(v, o.m ?? N.lt, { kb: 220, dir: Math.sign(v.body.x - c.x) || 1, stag: 0.4 });
      S.puff("spark", hx, hy, 5, "phys");
      t && alive(t) && S.hit(t, o.m ?? N.lt, { kb: 0 });
      o.knock?.(v, hx, hy);
    }
    o.tick?.(hx, hy, u);
    u >= 1 && (e.t = 0);
  }, end: () => {
    g.destroy();
    const c = me(S), hx = c.x + Math.cos(a) * R, hy = c.y + Math.sin(a) * R * 0.75;
    if (t && alive(t)) ((t.body.vx = Math.cos(a + d * PI / 2) * 520), (t.body.vy = -240), S.hit(t, o.fling ?? N.md, { kb: 0 }));
    o.end?.(hx, hy, t, a + d * PI / 2);
  } });
  S.snd("swing", 0.9);
  return t;
}

// ── 함성 고리: 소리 물결 세 겹이 퍼지며 닿은 적이 겁에 질려 굳는다 ──
export function roar(S, x, y, R = 90, o = {}) {
  const g = S.sc.add.graphics().setDepth(27);
  let u = 0;
  S.K.ent({ dur: 0.5, upd: (e, dt) => {
    u = Math.min(1, u + dt / 0.45);
    g.clear();
    for (let k = 0; k < 3; k++) { const v = Math.max(0, u - k * 0.18) / (1 - k * 0.18); v > 0 && g.lineStyle(2 - k * 0.5, 0xf0d8a0, (1 - v) * 0.9).strokeEllipse(x, y, R * 2 * v, R * 1.4 * v); }
  }, end: () => g.destroy() });
  S.shake(3);
  S.snd("thud", 0.7);
  const ts = S.K.tin(x, y, R);
  for (const t of ts) (o.m !== 0 && S.hit(t, o.m ?? N.tick, { kb: o.kb ?? 140, dir: Math.sign(t.body.x - x) || 1 }), S.fear(t, o.fear ?? N.fear), o.hit?.(t));
  return ts;
}

// ── 섬광 한 줄: 발도의 흰 일섬 (그 줄 위 적을 벰) ──
export function cut(S, x0, y0, x1, y1, m = N.big, o = {}) {
  V.beam(S.sc, x0, y0, x1, y1, o.pal ?? [0xffffff, 0xfff8e0, 0xfff0d0, 0x908060], o.w ?? 4, o.ms ?? 280);
  const ts = new Set(), L = Math.hypot(x1 - x0, y1 - y0);
  for (let dd = 0; dd <= L; dd += 10) S.K.tin(x0 + ((x1 - x0) * dd) / L, y0 + ((y1 - y0) * dd) / L, o.r ?? 16).forEach((t) => ts.add(t));
  for (const t of ts) (S.hit(t, m, { stag: 0.8, kb: 200, heavy: 1, dir: Math.sign(x1 - x0) || 1 }), o.hit?.(t));
  S.snd("crit");
  return [...ts];
}

// ── 잔상 하나: 내 모습 복사본이 그 자리에 서서 든 무기로 한 번 벤다 ──
export function shade(S, x, o = {}) {
  const d = o.dir ?? S.p.facing, y = o.y ?? S.p.body.y;
  S.ghost(x, y, d < 0, o.dur ?? 500, o.col ?? 0x8090ff);
  o.swing !== 0 && S.later(o.delay ?? 40, () => swing(S, x, y - 22, d > 0 ? -1.3 : PI + 1.3, d > 0 ? 1.1 : PI - 1.1, { r: o.r ?? 30, ms: 120, m: o.m ?? N.lt, scale: 1.3 }));
}

// ── 적 투사체 지우기 / 되받아치기 ──
export function eat(S, x, y, r, o = {}) {
  let n = 0;
  for (const pr of S.sc.projectiles?.list ?? []) {
    if (!pr.active || pr.owner !== "enemy" || Math.hypot(pr.x - x, pr.y - y) > r) continue;
    n++;
    S.puff("spark", pr.x, pr.y, 4, "phys");
    o.back && S.daggers({ n: 1, x: pr.x, y: pr.y, ang: Math.atan2(pr.y - y, pr.x - x), m: o.m ?? N.md, speed: 520 });
    S.sc.projectiles.kill(pr);
  }
  return n;
}
// 내 몸 옮기기 (벽 속은 피함)
export function moveTo(S, x, y) {
  const p = S.p;
  if (S.sc.collider?.solidAtPx?.(x, (y ?? p.body.y) - 8)) return !1;
  p.body.x = x;
  y !== void 0 && (p.body.y = y);
  return !0;
}
export const blink = (S, x, y) => (S.puff("wisp", S.p.cx, S.p.cy, 8, "dark"), S.ghost(S.p.body.x, S.p.body.y, S.p.facing < 0, 300, 0x9060d0), moveTo(S, x, y), S.puff("wisp", S.p.cx, S.p.cy, 8, "dark"));
// 적 등 뒤 자리
export const behind = (S, t) => { const s = t.body.x > S.p.cx ? 1 : -1; return { x: t.body.x + s * (t.body.w / 2 + 10), s }; };
// ── 둥근 섬광: 몸 둘레에 흰 원이 그어지고 그 안 적을 한꺼번에 벰 ──
export function flashRing(S, x, y, r, m = N.big, o = {}) {
  const g = S.sc.add.graphics().setDepth(30).setBlendMode(1);
  g.lineStyle(o.w ?? 4, 0xffffff, 1).strokeEllipse(x, y, r * 2, r * 1.6).lineStyle(1, 0xfff0c0, 0.8).strokeEllipse(x, y, r * 2 + 6, r * 1.6 + 5);
  S.sc.tweens.add({ targets: g, alpha: 0, duration: o.ms ?? 320, onComplete: () => g.destroy() });
  S.sc.cameras.main.flash(70, 255, 255, 255);
  S.shake(4);
  S.snd("crit");
  const ts = S.K.tin(x, y, r);
  for (const t of ts) (S.hit(t, m, { stag: 0.8, kb: 220, heavy: 1, dir: Math.sign(t.body.x - x) || 1 }), o.hit?.(t));
  return ts;
}
// ── 덫 던지기: 이빨 덫이 포물선으로 날아가 (x) 땅에 박힘 ──
export function trapToss(S, x0, y0, x, o = {}) {
  const gy = gnd(S, x), g = S.sc.add.graphics().setDepth(27);
  g.fillStyle(0x6a6470, 1).fillRect(-5, -1, 10, 2).fillStyle(0xd8d8e0, 1).fillRect(-4, -3, 1, 2).fillRect(-1, -3, 1, 2).fillRect(2, -3, 1, 2);
  g.setPosition(x0, y0);
  let u = 0;
  const T = o.ms ?? 260;
  S.K.ent({ dur: T / 1000 + 0.05, upd: (e, dt) => {
    u = Math.min(1, u + (dt * 1000) / T);
    g.setPosition(x0 + (x - x0) * u, y0 + (gy - y0) * u - Math.sin(u * PI) * (o.h ?? 30)).setRotation(u * 8);
    u >= 1 && (e.t = 0);
  }, end: () => (g.destroy(), S.puff("rock", x, gy, 3, "earth"), trapAt(S, x, { gy, ...o })) });
}
// ── 든 무기를 몸 앞에 겨눠 들고 있기 (돌진 · 낙하 동안) ──
export function hold(S, dur, o = {}) {
  const s = wspr(S, S.p.cx, S.p.cy, 0, { scale: o.scale ?? 1.6 });
  S.K.ent({ dur, upd: () => {
    const a = o.ang ? o.ang() : fwd(S);
    s.setPosition(S.p.cx + Math.cos(a) * (o.off ?? 16), S.p.cy - 2 + Math.sin(a) * (o.off ?? 16)).setRotation(G.rotFor(a));
    if (Math.random() < 0.5) { const q = S.sc.add.image(s.x, s.y, s.texture.key).setDepth(s.depth - 0.1).setScale(s.scaleX).setRotation(s.rotation).setAlpha(0.3).setTint(0xd8e0f0); S.sc.tweens.add({ targets: q, alpha: 0, duration: 140, onComplete: () => q.destroy() }); }
  }, end: () => S.sc.tweens.add({ targets: s, alpha: 0, duration: 100, onComplete: () => s.destroy() }) });
  return s;
}
