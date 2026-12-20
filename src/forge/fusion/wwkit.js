// 무기+무기 융합 부품 (5단계 WW): 혼 무기가 실제 모습으로 나타나 제 동작을 한다 — 찌르기 · 휘두르기 · 내려찍기 · 던지기 · 채찍질 · 사슬 걸기 · 주먹 · 화살비 · 볼트 · 원반 · 룬 · 책장 · 달군 날 · 폭풍
//   바탕 무기의 동작(언제 · 어디서)에 혼 무기의 동작(무엇을 · 어떻게)을 얹는 것이 아니라, 바탕이 휘두른 그 자리에서 혼 무기가 이어받아 움직인다
//   A = 주문 도구(spells.js mkA) · K = run.js 무기 문맥 · 수치는 balance.js FUSE_FX.wm
import * as FXL from "../fxline.js";
import * as U from "./wmkit.js";
import * as ICON from "../icons.js";

const { PI, rnd, tx, ty } = U;
// 혼 무기 그림 (아이콘은 손잡이 왼아래 → 끝 오른위, 45°)
export const wtex = (A, id) => ICON.tierIcon(A.sc, id, 4, !0);
export const rotFor = (ang) => ang + PI / 4;
// 무기 그림 하나 (빛 테두리 · 그림자 없이 진짜 무기처럼)
export function wspr(A, id, x, y, ang, o = {}) {
  const s = A.sc.add.image(x, y, wtex(A, id)).setDepth(o.depth ?? 27.5).setScale(o.scale ?? 1.4).setRotation(rotFor(ang));
  o.flip && s.setFlipX(!0);
  o.alpha !== void 0 && s.setAlpha(o.alpha);
  return s;
}
const after = (A, s, ms) => A.sc.tweens.add({ targets: s, alpha: 0, duration: ms, onComplete: () => s.destroy() });
// 지나간 자리 잔상 (무기 그림이 남기는 흐린 그림자 몇 장)
function ghostTrail(A, s, n = 1) { if ((s._g = (s._g ?? 0) + 1) % 2) return; for (let i = 0; i < n; i++) { const g = A.sc.add.image(s.x, s.y, s.texture.key).setDepth(s.depth - 0.1).setScale(s.scaleX).setRotation(s.rotation).setAlpha(0.35).setTint(0xd8e0f0); after(A, g, 160); } }
// 타격 (같은 적은 한 번)
const hitIn = (A, x, y, r, m, o, seen) => A.K.tin(x, y, r).forEach((t) => { if (seen?.has(t)) return; seen?.add(t); A.hit(t, m, o); o.each?.(t); });

// ── 찌르기: (x, y)에서 ang 방향으로 len만큼 쭉 뻗었다 돌아옴 ──
export function thrust(A, id, x, y, ang, o = {}) {
  const len = o.len ?? 70, ms = o.ms ?? 110, s = wspr(A, id, x, y, ang, { scale: o.scale ?? 1.6 }), seen = new Set();
  let u = 0;
  A.K.ent({ dur: ms / 1000 * 2 + 0.2, upd: (e, dt) => {
    u += (dt * 1000) / ms;
    const k = u < 1 ? u : Math.max(0, 2 - u), px = x + Math.cos(ang) * len * k, py = y + Math.sin(ang) * len * k;
    s.setPosition(px, py); u < 1 && ghostTrail(A, s);
    u < 1.2 && hitIn(A, px + Math.cos(ang) * 10, py + Math.sin(ang) * 10, o.r ?? 12, o.m ?? 0.3, { el: o.el, kb: o.kb ?? 160, dir: Math.sign(Math.cos(ang)) || 1, st: o.st, each: o.each }, seen);
    u >= 1 && !s._tip && ((s._tip = 1), A.puff("spark", px + Math.cos(ang) * 14, py + Math.sin(ang) * 14, 4, o.el), o.tip?.(px + Math.cos(ang) * 14, py + Math.sin(ang) * 14, seen));
    u >= 2 && ((e.t = 0), s.destroy());
  }, end: () => s.active && s.destroy() });
}
// ── 휘두르기: 중심(cx, cy) 둘레 반지름 r로 a0 → a1 (바라보는 쪽 기준 각은 호출 쪽이 맞춤) ──
export function swing(A, id, cx, cy, a0, a1, o = {}) {
  const r = o.r ?? 34, ms = o.ms ?? 160, s = wspr(A, id, cx, cy, a0, { scale: o.scale ?? 1.6 }), seen = new Set();
  let u = 0;
  A.slash(cx, cy, r + 8, a0, a1, o.el ?? "phys", o.w ?? 6, ms + 120);
  A.K.ent({ dur: ms / 1000 + 0.3, upd: (e, dt) => {
    u = Math.min(1, u + (dt * 1000) / ms);
    const a = a0 + (a1 - a0) * u, px = cx + Math.cos(a) * r * 0.5, py = cy + Math.sin(a) * r * 0.5;
    s.setPosition(px, py).setRotation(rotFor(a)); ghostTrail(A, s);
    hitIn(A, cx + Math.cos(a) * r, cy + Math.sin(a) * r, o.hr ?? 14, o.m ?? 0.3, { el: o.el, kb: o.kb ?? 200, dir: Math.sign(Math.cos(a)) || 1, st: o.st, each: o.each }, seen);
    u >= 1 && ((e.t = 0), (s._a = 1), after(A, s, 120), o.then?.(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, seen));
  }, end: () => s.active && !s._a && s.destroy() });
}
// ── 내려찍기: 하늘에서 무기가 떨어져 (x, gy) 땅에 꽂히며 충격 ──
export function slam(A, id, x, gy, o = {}) {
  const h = o.h ?? 90, s = wspr(A, id, x, gy - h, PI / 2, { scale: o.scale ?? 2 });
  A.sc.tweens.add({ targets: s, y: gy - 10 * (o.scale ?? 2), duration: o.ms ?? 160, ease: "Quad.easeIn", onComplete: () => {
    A.shake(o.shake ?? 4), A.snd("thud", 1.2), A.puff("rock", x, gy, 8, "earth"), A.crack(x, gy, o.crack ?? 40, o.el ?? "earth");
    A.K.trect(x - (o.w ?? 34), x + (o.w ?? 34), gy - 40, gy + 4).forEach((t) => A.hit(t, o.m ?? 0.6, { el: o.el, up: o.up ?? 260, kb: 60, st: o.st }));
    o.then?.(x, gy);
    A.later(o.stay ?? 300, () => after(A, s, 200));
  } });
}
// ── 던지기: 무기가 돌며 날아감 (o.back이면 손으로 돌아옴) ──
export function toss(A, K, id, x, y, ang, o = {}) {
  const s = wspr(A, id, x, y, ang, { scale: o.scale ?? 1.5 }), sp = o.speed ?? 420, d0 = Math.cos(ang) >= 0 ? 1 : -1;
  return U.fly(A, { s, x, y, ang, speed: sp, life: o.life ?? (o.back ? 1.2 : 0.7), r: o.r ?? 10, m: o.m ?? 0.3, el: o.el, pierce: o.pierce ?? 9, cd: o.cd ?? 0.35, spinV: o.spin === 0 ? 0 : d0 * (o.spin ?? 18), face: o.spin === 0, grav: o.grav ?? 0, kb: o.kb ?? 160, trail: 0,
    tick: (P, dt) => { Math.random() < 0.6 && ghostTrail(A, P.s); if (o.back && P.age > (o.turn ?? 0.35)) { const dx = K.p.cx - P.x, dy = K.p.body.y - 22 - P.y, L = Math.hypot(dx, dy) || 1; P.vx = (dx / L) * sp, P.vy = (dy / L) * sp; L < 14 && P.kill("home"); } o.tick?.(P, dt); },
    hit: o.hit, end: (px, py, P, why) => o.end?.(px, py, P, why) });
}
// ── 채찍질: (x, y)에서 ang으로 길게 뻗는 가죽 줄 + 끝 '딱' ──
export function lash(A, x, y, ang, o = {}) {
  const L = o.len ?? 120, sc = A.sc, g = FXL.g(sc).setDepth(27.4), ex = x + Math.cos(ang) * L, ey = y + Math.sin(ang) * L, seen = new Set();
  let u = 0;
  A.K.ent({ dur: 0.5, upd: (e, dt) => {
    u = Math.min(1.6, u + dt / 0.1);
    const k = Math.min(1, u), sag = (1 - k) * 10;
    g.clear().lineStyle(2, 0x4a3020, 1).beginPath().moveTo(x, y);
    for (let i = 1; i <= 12; i++) { const v = (i / 12) * k; g.lineTo(x + (ex - x) * v, y + (ey - y) * v + Math.sin(v * PI) * sag); }
    g.strokePath();
    if (u >= 1 && !g._c) { g._c = 1; A.slash(ex, ey, 10, 0, PI * 2, o.el ?? "phys", 2, 140); A.puff("spark", ex, ey, 5, o.el); A.snd("crit", 1.4); for (let i = 0; i <= 8; i++) hitIn(A, x + ((ex - x) * i) / 8, y + ((ey - y) * i) / 8, 10, i === 8 ? o.m ?? 0.35 : (o.m ?? 0.35) * 0.4, { el: o.el, kb: o.kb ?? 120, st: o.st, each: o.each }, seen); o.tip?.(ex, ey, seen); }
    u >= 1.6 && ((e.t = 0), g.destroy());
  }, end: () => g.scene && g.destroy() });
}
// ── 사슬 걸기: 갈고리가 날아가 처음 걸린 적을 (끌 수 있으면) 내 앞으로 끌어옴 ──
export function chain(A, K, x, y, ang, o = {}) {
  const L = o.len ?? 150, sc = A.sc, g = FXL.g(sc).setDepth(27.4);
  let u = 0, t = null, k2 = 0;
  A.K.ent({ dur: 1, upd: (e, dt) => {
    const h = { x: K.p.cx + U.fd(K) * 6, y: K.p.body.y - 22 };
    if (!t) {
      u = Math.min(1, u + dt / 0.12);
      const ex = x + Math.cos(ang) * L * u, ey = y + Math.sin(ang) * L * u;
      g.clear().lineStyle(1, 0x8a8a94, 1).lineBetween(h.x, h.y, ex, ey).fillStyle(0xc8c8d0, 1).fillRect(ex - 2, ey - 2, 4, 4);
      t = A.K.tin(ex, ey, 12)[0] ?? null;
      t && (A.hit(t, o.m ?? 0.3, { el: o.el, kb: 0, st: { stun: 0.4 } }), A.puff("spark", tx(t), ty(t), 4, o.el), o.hook?.(t));
      !t && u >= 1 && ((e.t = 0), g.destroy(), o.miss?.(ex, ey));
      return;
    }
    k2 += dt;
    if (t.dead || k2 > 0.3) return void ((e.t = 0), g.destroy(), o.pulled?.(t));
    t.kind !== "boss" && !U.isBoss(t) && ((t.body.x += (h.x + U.fd(K) * 20 - t.body.x) * 0.25), (t.body.vx = 0));
    g.clear().lineStyle(1, 0x8a8a94, 1).lineBetween(h.x, h.y, tx(t), ty(t));
  }, end: () => g.scene && g.destroy() });
}
// ── 주먹: 커다란 건틀릿이 앞으로 내질러짐 (맞은 적 크게 밀림) ──
export function punch(A, id, x, y, dir, o = {}) {
  const s = wspr(A, id, x, y, dir > 0 ? 0 : PI, { scale: o.scale ?? 1.8 }), seen = new Set();
  A.sc.tweens.add({ targets: s, x: x + dir * (o.len ?? 36), duration: 70, ease: "Quad.easeOut", onUpdate: () => hitIn(A, s.x + dir * 10, s.y, o.r ?? 14, o.m ?? 0.4, { el: o.el, kb: o.kb ?? 380, up: o.up ?? 60, dir, st: o.st, each: o.each }, seen), onComplete: () => { A.shake(2), A.snd("thud", 1.1), A.puff("smoke", s.x + dir * 12, s.y, 4, "phys"); o.then?.(s.x + dir * 12, s.y, seen); after(A, s, 160); } });
}
// ── 화살비: (x, y)에서 ang 쪽으로 화살 n발 부채 ──
export function arrows(A, x, y, ang, o = {}) {
  const n = o.n ?? 3;
  for (let i = 0; i < n; i++) A.later(i * (o.gap ?? 40), () => U.fly(A, { key: o.key ?? "p_arrow", x, y, ang: ang + (i - (n - 1) / 2) * (o.spread ?? 0.1), speed: o.speed ?? 560, grav: o.grav ?? 300, life: 0.9, r: 5, m: o.m ?? 0.2, el: o.el, pierce: o.pierce ?? 0, face: !0, trail: o.trail ?? 0, kb: 80, hit: o.hit, end: o.end }));
}
// ── 볼트: 무겁게 꿰뚫어 박힘 (박힌 자리 o.end) ──
export const bolt = (A, x, y, ang, o = {}) => U.fly(A, { key: "p_bolt", x, y, ang, speed: o.speed ?? 820, grav: 60, life: 0.8, r: 5, m: o.m ?? 0.4, el: o.el, pierce: o.pierce ?? 3, face: !0, trail: 0, kb: o.kb ?? 260, hit: o.hit, end: (px, py) => (A.puff("spark", px, py, 4, "phys"), o.end?.(px, py)) });
// ── 원반: 차크람이 벽 · 바닥에 튕기며 날아감 ──
export function disc(A, K, x, y, ang, o = {}) {
  let n = 0;
  return toss(A, K, "W13", x, y, ang, { ...o, spin: 26, life: o.life ?? 1.2, tick: (P) => {
    if (A.sc.collider?.solidAtPx?.(P.x + Math.sign(P.vx) * 6, P.y)) (P.vx = -P.vx), n++, A.puff("spark", P.x, P.y, 3, "phys"), o.bounce?.(P.x, P.y, n);
    if (A.sc.collider?.solidAtPx?.(P.x, P.y + Math.sign(P.vy) * 6)) (P.vy = -P.vy), n++, A.puff("spark", P.x, P.y, 3, "phys"), o.bounce?.(P.x, P.y, n);
  } });
}
// ── 룬 원: 땅에 보라 룬 원이 새겨져 맥박마다 원 안을 친다 ──
export function rune(A, x, gy, o = {}) {
  const R = o.R ?? 40, g = FXL.g(A.sc).setDepth(9.6);
  let t = 0, k = 0;
  const dur = o.dur ?? 1.6, n = o.n ?? 3;
  A.K.ent({ dur: dur + 0.1, upd: (e, dt) => {
    t += dt;
    const f = Math.min(1, t / 0.2, (dur - t) / 0.3);
    g.clear().lineStyle(1, 0xa878e0, 0.7 * f).strokeEllipse(x, gy - 1, R * 2, R * 0.5).lineStyle(1, 0xf0dcff, 0.5 * f).strokeEllipse(x, gy - 1, R * 1.5, R * 0.36);
    for (let i = 0; i < 10; i++) { const a = t * 1.5 + (i / 10) * PI * 2; g.fillStyle(0xd8b8ff, 0.8 * f).fillRect(x + Math.cos(a) * R * 0.9 - 1, gy - 1 + Math.sin(a) * R * 0.23, 2, 2); }
    if (t > ((k + 0.5) * dur) / n && k < n) { k++; A.K.trect(x - R, x + R, gy - 40, gy + 4).forEach((u) => A.hit(u, o.m ?? 0.15, { el: o.el ?? "dark", kb: 0, st: o.st })); A.puff("wisp", x + rnd(-R, R) * 0.6, gy - 4, 4, "dark"); o.pulse?.(x, gy, k); }
  }, end: () => g.destroy() });
}
// ── 책장: 책장 n장이 부채로 흩날리며 벤다 ──
export function pageKey(A) {
  if (A.sc.textures.exists("ww_page")) return "ww_page";
  const c = document.createElement("canvas"); c.width = 7, (c.height = 9);
  const x = c.getContext("2d");
  x.fillStyle = "#3a2a1a", x.fillRect(0, 0, 7, 9), (x.fillStyle = "#e8dcc0"), x.fillRect(1, 1, 5, 7), (x.fillStyle = "#8a6a4a");
  for (let i = 0; i < 3; i++) x.fillRect(2, 2 + i * 2, 3, 1);
  A.sc.textures.addCanvas("ww_page", c);
  return "ww_page";
}
export function pages(A, x, y, ang, o = {}) {
  const n = o.n ?? 5;
  for (let i = 0; i < n; i++) U.fly(A, { key: pageKey(A), x, y, ang: ang + (i - (n - 1) / 2) * (o.spread ?? 0.16), speed: rnd(260, 320), life: o.life ?? 0.6, r: 6, m: o.m ?? 0.12, el: o.el, pierce: 2, spinV: rnd(-8, 8), trail: 0, kb: 40, hit: o.hit, end: o.end });
}
// ── 달군 날: 지나간 자리에 쇳물 불씨가 떨어져 잠깐 탄다 ──
export function embers(A, x, y, n = 4, o = {}) {
  for (let i = 0; i < n; i++) U.fly(A, { key: U.orbKey(A.sc, "fire", 0), x: x + rnd(-6, 6), y, vx: rnd(-90, 90), vy: -rnd(80, 200), grav: 700, life: 0.7, r: 4, m: o.m ?? 0.06, el: "fire", st: { burn: 1 }, trail: "fire", end: (px, py) => A.pool(px, 8, 1.2, { m: 0.04, el: "fire", st: { burn: 1 }, y: A.gy(px, py - 6) - 3 }) });
}
// ── 폭풍: 작은 회오리 + 흰 바람 줄기 ──
export function storm(A, x, o = {}) { return A.tornado(x, { dir: o.dir, vx: o.vx ?? 80, dur: o.dur ?? 1, scale: o.scale ?? 0.6, m: o.m ?? 0.08, force: o.force ?? 900, lift: o.lift ?? -100 }); }
