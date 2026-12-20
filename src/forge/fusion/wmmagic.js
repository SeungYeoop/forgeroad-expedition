// 무기+마법 융합: 마법 34종의 '물체' 부품 (5단계) — 화염구 · 불꽃 고리 · 운석 · 얼음 창 · 빙벽 · 번개 구슬 · 바람 칼날 · 바위 · 독 주머니 · 넋 · 낙인 …
//   무기와 상관없이 그 마법이 화면에 실제로 나타나는 모습만 만든다. 무기가 그것을 어떻게 다루는지는 조합책(fusion/wm/W*.js)이 정한다
//   피해 배수 m은 조합책이 balance.js FUSE_FX.wm 에서 골라 넘긴다
import * as FXL from "../fxline.js";
import * as U from "./wmkit.js";
import * as ART from "./wmart.js";
import * as PFX from "../pfx.js";

const { PI, rnd, tx, ty, fd } = U;
const ELP = (el) => (PFX.PAL5[el] ? el : "arcane");

// ── 원소 구가 터지는 모습 (구 크기 s 0~3) — 원소마다 다르게 ──
export function pop(A, el, x, y, s = 1, m = 0.5, o = {}) {
  const R = 18 + s * 12;
  switch (el) {
    case "fire": return A.boom(x, y, R, m, { el, st: { burn: 1 }, snd: s > 1 ? "explosion" : "magic", ...o });
    case "ice":
      A.radial(5 + s * 2, { spr: "shard", el, x, y, speed: 240 + s * 40, life: 0.32, m: m * 0.35, st: { chill: 1 }, scale: 1, r: 6 }, rnd(0, 1));
      U.burst(A.sc, "ice", Math.min(2, s), x, y), A.snd("ice", 0.7);
      return A.area(x, y, R, m, { el, st: { chill: 2 }, kb: 120, ...o });
    case "lightning":
      U.burst(A.sc, "lightning", Math.min(2, s), x, y);
      for (let i = 0; i < 3 + s; i++) { const a = rnd(0, PI * 2); A.bolt(x, y, x + Math.cos(a) * R, y + Math.sin(a) * R, el, 1, 160); }
      A.snd("lightning", 0.6);
      A.area(x, y, R, m, { el, st: { stun: 0.2 }, ...o });
      return s >= 2 ? A.chain(x, y, s, { el, m: m * 0.4, r: 110 }) : null;
    case "poison":
      U.burst(A.sc, "poison", Math.min(2, s), x, y), A.snd("explosion", 0.4);
      A.area(x, y, R, m, { el, st: { poison: 2 }, ...o });
      return A.cloud(x, y, R * 0.8, 1.5 + s * 0.5, { m: 0.06, el, st: { poison: 1 } });
    case "dark":
      A.implode(x, y, R, el), U.burst(A.sc, "dark", Math.min(2, s), x, y), A.snd("magic", 0.8);
      for (const t of A.K.tin(x, y, R * 2)) t.kind !== "boss" && (t.body.vx += Math.sign(x - tx(t)) * 220);
      return A.area(x, y, R, m, { el, st: { curse: 1 }, kb: 0, ...o });
    case "light":
      A.rays(x, y, R * 1.3, el, 10), A.flash(x, y, R, el), U.burst(A.sc, "light", Math.min(2, s), x, y), A.snd("levelup", 0.4);
      return A.area(x, y, R, m, { el, undead: 2, ...o });
    case "earth":
      A.radial(4 + s * 2, { spr: "pebble", el, x, y, speed: 200, life: 0.4, grav: 600, m: m * 0.3, scale: 1.2, r: 6 }, -PI);
      return A.boom(x, y, R, m, { el, snd: "thud", ...o });
    case "wind":
      A.spiral(x, y, R, el), U.burst(A.sc, "wind", Math.min(2, s), x, y), A.snd("dash", 0.7);
      return A.area(x, y, R, m, { el, kb: 380, up: 200, ...o });
    default: return A.boom(x, y, R, m, { el, ...o });
  }
}
// ── 날아가는 원소 구 (화염구 · 서리 구 · 번개 구 · 그림자 구 …): 닿거나 다 가면 pop ──
export function ball(A, el, x, y, ang, o = {}) {
  const s = o.s ?? 1;
  return U.fly(A, {
    key: U.orbKey(A.sc, el, s), x, y, ang, speed: o.speed ?? 360, life: o.life ?? 1.2, r: U.orbR(s) + 2, m: o.m0 ?? 0, el, pierce: o.pierce ?? 0,
    grav: o.grav, home: o.home, homeR: o.homeR, tick: o.tick, hit: o.hit,
    end: (px, py, P, why) => (o.end ? o.end(px, py, P, why) : pop(A, el, px, py, s, o.m ?? 0.6, o.po ?? {})),
  });
}

// ── 불 ──
// 굴러가는 불꽃 고리: 앞으로 굴러가며 지나는 적을 태운다
export function rollRing(A, x, y, dir, o = {}) {
  const t0 = U.now(), sp = o.speed ?? 180;
  return flameRing(A, () => { const u = (U.now() - t0) / 1000; return { x: x + dir * sp * u, y: A.gy(x + dir * sp * u, y) - (o.R ?? 16) - 2 }; }, { n: o.n ?? 6, R: o.R ?? 16, dur: o.dur ?? 1.6, m: o.m ?? 0.2, spd: 10 * dir, scale: 0.8 });
}
// 불꽃 고리: 중심(함수)을 도는 불꽃 n개 — 둘레를 태운다
export function flameRing(A, center, o = {}) {
  return A.orbit(o.n ?? 6, { spr: "flame", el: "fire", scale: o.scale ?? 0.8, R: o.R ?? 22, spd: o.spd ?? 7, m: o.m ?? 0.15, dur: o.dur ?? 2, st: { burn: 1 }, center, ring: 1, cd: 0.4, hr: o.hr ?? 10 });
}
// 화염 방사: 점(from)에서 각도(ang)로 불길을 뿜는다
export function flame(A, from, ang, o = {}) {
  // 불 혀: 불꽃 도트 그림이 불길을 따라 날아가며 사그라든다 (입자만으로는 약해 보여서)
  const key = PFX.ensure(A.sc, "fire", "proj", (o.len ?? 80) > 70 ? 1 : 0), T = Math.max(1, Math.round((o.n ?? 8) / 2));
  for (let i = 0; i < T; i++) A.later(i * ((o.dur ?? 0.5) * 1000 / T), () => {
    const q = from(), a = (typeof ang === "function" ? ang(i) : ang) + rnd(-0.12, 0.12), sp = rnd(260, 340);
    const P = U.fly(A, { key, x: q.x, y: q.y, ang: a, speed: sp, life: (o.len ?? 80) / sp, r: 4, m: 0, el: "fire", face: !0, trail: 0, terrain: !0 });
    A.sc.tweens.add({ targets: P.s, alpha: 0.2, scaleX: 1.4, duration: ((o.len ?? 80) / sp) * 1000 });
  });
  return A.stream({ n: o.n ?? 8, dur: o.dur ?? 0.5, len: o.len ?? 80, m: o.m ?? 0.1, st: { burn: 1 }, from, ang, el: "fire", fx: "flame", end: o.end, each: o.each });
}
// 운석: 하늘 비스듬히 떨어지는 달군 바윗덩이 → 터지고 불 구덩이
export function meteor(A, x, o = {}) {
  const s = o.s ?? 1, gy = o.gy ?? A.gy(x, o.y), dx = o.dx ?? -A.p.facing * 120, h = o.h ?? 260;
  const key = ART.meteor(A.sc, Math.min(2, s)), sx = x + dx, sy = gy - h, ang = Math.atan2(gy - sy, x - sx);
  const warn = o.warn === 0 ? null : A.img("vt_sigil", x, gy, { tint: 0xff8a24, depth: 9, alpha: 0.45, life: 3 }).setScale(0.5 + s * 0.25, 0.12 + s * 0.05);
  const go = () => U.fly(A, {
    key, x: sx, y: sy, ang, speed: o.speed ?? 620, life: 3, r: 6, m: 0, el: "fire", terrain: !1, face: !0, trail: "fire",
    tick: (P) => { Math.random() < 0.6 && A.puff("smoke", P.x, P.y, 1, "fire"); P.y >= gy - 6 && P.kill("land"); },
    end: (px, py) => {
      warn?.destroy();
      A.boom(x, gy - 8, o.r ?? 30 + s * 14, o.m ?? 1, { el: "fire", st: { burn: 1 }, cam: s >= 2 });
      A.crack(x, gy, 30 + s * 20);
      o.pool !== 0 && A.pool(x, 18 + s * 10, o.poolT ?? 2, { m: 0.06, st: { burn: 1 }, y: gy - 4 });
      o.then?.(x, gy);
    },
  });
  o.delay ? A.later(o.delay, go) : go();
}
// 불꽃 심장: 놓인 자리에서 n번 고동 — 고동마다 불 파동
export function heart(A, K, x, y, o = {}) {
  const s = o.s ?? 1, n = o.n ?? 3, key = ART.heart(A.sc, s);
  let k = 0;
  const P = U.prop(A, K, { key, x, y, w: 16 + s * 8, h: 16 + s * 8, origin: [0.5, 0.5], depth: 27, life: o.life ?? n * (o.every ?? 0.5) + 0.3, cap: 10,
    tick: (P, dt) => {
      o.follow && ((P.x = o.follow().x), (P.y = o.follow().y));
      if (P.age > (k + 1) * (o.every ?? 0.5) && k < n) {
        k++;
        const big = k === n;
        A.nova(P.x, P.y, (o.R ?? 40) * (big ? 1.5 : 1), (o.m ?? 0.3) * (big ? 2 : 1), { el: "fire", st: { burn: 1 }, snd: big ? "explosion" : "thud" });
        A.sc.tweens.add({ targets: P.s, scale: 1.3, duration: 70, yoyo: !0 });
        big && (U.burst(A.sc, "fire", 2, P.x, P.y), A.shake(4), P.kill("done"));
      }
    }, strike: o.strike });
  return P;
}

// ── 얼음 ──
export function iceLance(A, x, y, ang, o = {}) {
  return U.fly(A, { key: ART.iceLance(A.sc), x, y, ang, speed: o.speed ?? 520, life: o.life ?? 0.8, r: 7, m: o.m ?? 0.5, el: "ice", st: o.st, pierce: o.pierce ?? 9, face: !0, kb: 160,
    hit: (t, P) => (U.chill(t, 0.45, 2), o.hit?.(t, P)), end: (px, py, P, why) => { A.puff("shard", px, py, 8, "ice"); o.end?.(px, py, P, why); } });
}
// 서리 물결: 땅을 타고 번지는 서리 (작은 얼음 가시가 차례로 돋음)
export function frostWave(A, x, gy, dir, o = {}) {
  const n = o.n ?? 5, seen = new Set();
  for (let i = 0; i < n; i++) A.later(i * (o.step ?? 50), () => {
    const xx = x + dir * i * (o.gap ?? 16), g = A.gy(xx, gy - 10);
    A.spikeAt(xx, g, 8 + (i % 2) * 4, !0), A.puff("shard", xx, g - 3, 3, "ice");
    for (const t of A.K.trect(xx - 10, xx + 10, g - 30, g + 4, seen)) seen.add(t), (A.hit(t, o.m ?? 0.2, { el: "ice", kb: 30 }), U.chill(t, 0.35, 1.6));
  });
  A.snd("ice", 0.5);
}
// 빙벽 (기둥): 적 · 몬스터 투사체를 막고, 무기로 치면 부서져 파편이 그 방향으로 쏟아진다
export function iceWall(A, K, x, gy0, o = {}) {
  U.icewall(A.sc);
  const gy = A.gy(x, gy0 - 10);
  const s = U.spr(A.sc, "fz_icewall", x, gy + 2, { depth: 9.5, origin: [0.5, 1] }).setScale(o.sx ?? 1, 0.05);
  A.sc.tweens.add({ targets: s, scaleY: o.sy ?? 1, duration: 150, ease: "Back.easeOut" });
  A.puff("shard", x, gy - 8, 8, "ice"), A.snd("ice", 0.5);
  o.rise !== 0 && A.K.trect(x - 14, x + 14, gy - 40, gy + 4).forEach((t) => A.hit(t, o.rise ?? 0.4, { el: "ice", up: 260, kb: 80 }));
  const H = 46 * (o.sy ?? 1);
  return U.prop(A, K, {
    s, x, y: gy + 2, w: 22 * (o.sx ?? 1), h: H, life: o.life ?? 4, cap: o.cap ?? 6,
    tick: (P) => {
      for (const t of U.foes(K)) { const b = t.body; if (t.kind !== "boss" && Math.abs(t.body.x - P.x) < 11 + b.w / 2 && b.y > P.y - H && b.y - b.h < P.y) (b.x = P.x + (b.x < P.x ? -1 : 1) * (12 + b.w / 2)), (b.vx = 0); }
      for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.abs(pr.x - P.x) < 12 && pr.y > P.y - H && pr.y < P.y && A.sc.projectiles.kill(pr);
      o.tick?.(P);
    },
    strike: o.strike ?? ((A2, K2, P, dir) => shatter(A2, P, dir, o)),
    end: (P, why) => { why === "time" || why === "cap" ? (A.puff("shard", P.x, P.y - 20, 8, "ice")) : 0; o.end?.(P, why); },
  });
}
export function shatter(A, P, dir, o = {}) {
  U.shardKey(A.sc);
  for (let i = 0; i < (o.shards ?? 7); i++) {
    const a = (dir > 0 ? 0 : PI) + (i - 3) * (o.spread ?? 0.13) + rnd(-0.04, 0.04);
    U.fly(A, { key: "fz_shard", x: P.x, y: P.y - 10 - i * 5, ang: a, speed: rnd(340, 420), life: 0.45, r: 6, pierce: 2, grav: 200, m: o.shard ?? 0.25, el: "ice", st: i === 3 ? { chill: 2 } : void 0, face: !0, trail: 0 });
  }
  U.burst(A.sc, "ice", 2, P.x, P.y - 22), A.snd("ice", 0.9), A.shake(3);
  P.kill("shatter");
}
// 서리 구: 천천히 날며 둘레를 얼린다
export function frostOrb(A, x, y, ang, o = {}) {
  let k = 0;
  return ball(A, "ice", x, y, ang, { s: o.s ?? 1, speed: o.speed ?? 150, life: o.life ?? 1.8, pierce: 99, m: o.m ?? 0.4, home: o.home,
    tick: (P, dt) => { if ((k -= dt) <= 0) { k = 0.25; A.nova(P.x, P.y, o.R ?? 34, o.dm ?? 0.06, { el: "ice", snd: 0, dur: 240 }).forEach?.((t) => U.chill(t, 0.4, 1.6)); } o.tick?.(P, dt); }, end: o.end });
}

// ── 번개 ──
// 번개 화살: 점에서 곧게 뻗는 번개 줄 (벽에서 멈춤) — 줄 위 모든 적
export function zapLine(A, x, y, ang, o = {}) {
  const len = o.len ?? 220;
  let L = len;
  for (let d = 8; d < len; d += 6) if (A.sc.collider?.solidAtPx?.(x + Math.cos(ang) * d, y + Math.sin(ang) * d)) { L = d; break; }
  const x1 = x + Math.cos(ang) * L, y1 = y + Math.sin(ang) * L;
  A.bolt(x, y, x1, y1, "lightning", o.w ?? 3, 200), A.bolt(x, y, x1, y1, "lightning", 1, 140);
  A.puff("spark", x1, y1, 8, "lightning"), A.snd("lightning", 0.7);
  const seen = new Set();
  for (let d = 0; d <= L; d += 10) for (const t of A.K.tin(x + Math.cos(ang) * d, y + Math.sin(ang) * d, 10, seen)) seen.add(t);
  for (const t of seen) A.hit(t, o.m ?? 0.5, { el: "lightning", st: o.st, kb: 80 }), o.each?.(t);
  return { x: x1, y: y1, hit: seen };
}
// 낙뢰: 구름에서 벼락 (A.strike)
export const thunder = (A, x, o = {}) => A.strike(x, { m: o.m ?? 0.8, y: o.y, delay: o.delay ?? 200, cloud: o.cloud, st: o.st, then: o.then, r: o.r });
// 번개 구슬: 떠서 가까운 적에게 번개를 튀긴다
export function sparkOrb(A, x, y, o = {}) {
  const s = o.s ?? 1;
  return A.turret(x, y, { spr: U.orbKey(A.sc, "lightning", s), scale: 1, dur: o.dur ?? 2.5, every: o.every ?? 0.35, follow: o.follow, ox: o.ox, oy: o.oy, vx: o.vx, move: o.move,
    fn: (ex, ey) => { const ts = A.K.near(ex, ey, o.r ?? 90, o.n ?? 1); for (const t of ts) A.bolt(ex, ey, tx(t), ty(t), "lightning", 2, 140), A.hit(t, o.m ?? 0.15, { el: "lightning", kb: 30 }); ts.length && A.snd("lightning", 0.25); },
    end: o.end });
}

// ── 바람 ──
export function windBlade(A, x, y, ang, o = {}) {
  return U.fly(A, { key: ART.windBlade(A.sc), x, y, ang, speed: o.speed ?? 460, life: o.life ?? 0.5, r: 10, m: o.m ?? 0.4, el: "wind", pierce: o.pierce ?? 9, face: !0, kb: o.kb ?? 200, hit: o.hit, end: o.end, scale: o.scale,
    tick: (P, dt) => { Math.random() < 0.8 && windStreak(A, P.x, P.y, Math.atan2(P.vy, P.vx), o.scale ?? 1); o.tick?.(P, dt); } });
}
// 흰 바람 줄기 한 가닥 (달밤 배경에서도 바람이 지나간 자리가 보이게)
export function windStreak(A, x, y, a, s = 1) {
  const q = A.img("vx_px", x + rnd(-3, 3) * s, y + rnd(-6, 6) * s, { tint: 0xf4fff8, life: 1 }).setScale(Math.round(rnd(5, 10) * s), 1).setRotation(a).setAlpha(0.85);
  A.sc.tweens.add({ targets: q, alpha: 0, scaleX: q.scaleX * 0.4, duration: 180, onComplete: () => q.destroy() });
}

// ── 땅 ──
// 바윗덩이: 놓인 바위 (무기로 치면 날아감 · 굴러감)
export function boulder(A, K, x, gy0, o = {}) {
  const gy = A.gy(x, gy0 - 10), key = ART.boulder(A.sc);
  return U.prop(A, K, { key, x, y: gy + 1, w: 24, h: 22, life: o.life ?? 4, cap: o.cap ?? 4, strike: o.strike, depth: 24, end: (P, why) => { why === "time" && A.puff("rock", P.x, P.y - 10, 6, "earth"); o.end?.(P, why); } });
}
// 날아가는 바위 (쳐 날림 · 던짐)
export function rockFly(A, x, y, ang, o = {}) {
  return U.fly(A, { key: ART.boulder(A.sc), x, y, ang, speed: o.speed ?? 420, life: o.life ?? 1.2, r: 11, m: o.m ?? 0.6, el: "earth", grav: o.grav ?? 500, spinV: (Math.cos(ang) >= 0 ? 1 : -1) * 12, pierce: o.pierce ?? 1, kb: 260, up: 120, trail: "earth", scale: o.scale,
    end: (px, py, P, why) => { A.boom(px, py, o.r ?? 26, o.mEnd ?? 0.5, { el: "earth", snd: "thud" }); o.end?.(px, py, P, why); } });
}
// 땅 갈라짐: 한쪽으로 금이 달리며 그 위의 적을 띄움
export function fissure(A, x, gy, dir, o = {}) {
  const n = o.n ?? 6, seen = new Set();
  A.crack(x, gy, (o.gap ?? 20) * n, "earth", dir), A.shake(o.shake ?? 3), A.snd("thud", 0.9);
  for (let i = 0; i < n; i++) A.later(i * 40, () => {
    const xx = x + dir * i * (o.gap ?? 20), g = A.gy(xx, gy - 10);
    A.puff("rock", xx, g, 3, "earth"), A.puff("smoke", xx, g - 2, 2, "earth");
    for (const t of A.K.trect(xx - 12, xx + 12, g - 36, g + 4, seen)) seen.add(t), A.hit(t, o.m ?? 0.35, { el: "earth", up: 280, kb: 40, stag: 0.5 });
  });
}
// 독침
export function thorn(A, x, y, ang, o = {}) {
  return U.fly(A, { key: ART.thorn(A.sc), x, y, ang, speed: o.speed ?? 520, life: o.life ?? 0.6, r: 5, m: o.m ?? 0.15, el: "poison", st: { poison: o.p ?? 1 }, face: !0, pierce: o.pierce ?? 0, grav: o.grav, hit: o.hit, end: o.end, trail: 0 });
}
// 썩음: 적 몸에 파리 떼가 꼬이고 썩은 즙이 떨어짐 (방어 깎임)
export function rot(A, t, o = {}) {
  if (!t || t.dead) return;
  A.st(t, { rot: o.p ?? 0.3, poison: o.poison ?? 0 });
  if (t._wzRot > U.now()) return void (t._wzRot = U.now() + (o.dur ?? 4) * 1000);
  t._wzRot = U.now() + (o.dur ?? 4) * 1000;
  const sc = A.sc, g = FXL.g(sc).setDepth(29);
  A.K.ent({ dur: 30, upd: (e) => {
    if (t.dead || U.now() > t._wzRot) return void (e.t = 0);
    g.clear();
    const T = sc.time.now / 1000;
    for (let i = 0; i < 6; i++) { const a = T * (3 + i * 0.4) + i, x = tx(t) + Math.cos(a) * (8 + (i % 3) * 3), y = t.body.y - t.body.h - 4 + Math.sin(a * 1.7) * 4; g.fillStyle(0x1a1410, 1).fillRect(x, y, 1.5, 1.5); }
    Math.random() < 0.15 && A.puff("drop", tx(t) + rnd(-6, 6), ty(t), 1, "poison");
  }, end: () => g.destroy() });
}
// 독 주머니: 포물선으로 던져져 터지면 독 늪 + 독 김, 늪에서 죽은 적의 독이 곁으로 옮음
export function sack(A, x, y, ang, o = {}) {
  return U.fly(A, { key: ART.sack(A.sc), x, y, ang, speed: o.speed ?? 300, grav: o.grav ?? 700, life: 1.6, r: 9, m: o.m0 ?? 0.1, el: "poison", spinV: 6, trail: "poison",
    end: (px, py) => sackBurst(A, px, py, o) });
}
// 주머니가 그 자리에서 터짐: 독 늪 + 독 김
export function sackBurst(A, px, py, o = {}) {
  const g = A.gy(px, py - 10);
  U.burst(A.sc, "poison", 2, px, py), A.snd("explosion", 0.5);
  A.puff("bubble", px, py, 10, "poison");
  A.area(px, py, 40, o.m ?? 0.4, { el: "poison", st: { poison: 3 } });
  A.pool(px, o.r ?? 50, o.dur ?? 4, { m: 0.08, el: "poison", fx: "bubble", slow: 1, st: { poison: 1 }, y: g - 4 });
  A.cloud(px, g - 20, 34, 2.5, { m: 0.05, el: "poison", st: { poison: 1 } });
  o.then?.(px, g);
}

// ── 빛 ──
export function lightLance(A, x, y, ang, o = {}) {
  return U.fly(A, { key: ART.lightLance(A.sc), x, y, ang, speed: o.speed ?? 560, life: o.life ?? 0.7, r: 7, m: o.m ?? 0.5, el: "light", pierce: o.pierce ?? 9, face: !0, ho: { undead: 2 }, hit: o.hit, end: o.end });
}
// 치유의 빛 알갱이: 적에서 떨어져 나와 내게 날아와 체력을 채운다
export function motes(A, x, y, n = 3, heal = 0.01) {
  for (let i = 0; i < n; i++) {
    const s = U.spr(A.sc, U.orbKey(A.sc, "light", 0), x + rnd(-6, 6), y + rnd(-6, 6), { depth: 29 });
    let vx = rnd(-80, 80), vy = rnd(-120, -40), age = 0;
    A.K.ent({ dur: 2, upd: (e, dt) => {
      age += dt;
      const p = A.p, dx = p.cx - s.x, dy = p.cy - s.y, L = Math.hypot(dx, dy);
      const k = Math.min(1, age * 2.5);
      vx = vx * (1 - k * 0.1) + (dx / L) * 900 * dt * k, vy = vy * (1 - k * 0.1) + (dy / L) * 900 * dt * k;
      s.setPosition(s.x + vx * dt, s.y + vy * dt);
      if (L < 10) (e.t = 0), A.healAmt(p.maxHp * heal), A.puff("star", p.cx, p.cy, 2, "light");
    }, end: () => s.destroy() });
  }
}

// ── 어둠 ──
export function shadowBall(A, x, y, ang, o = {}) {
  return ball(A, "dark", x, y, ang, { s: o.s ?? 1, speed: o.speed ?? 240, life: o.life ?? 1.8, home: o.home ?? 3, homeR: 260, m: o.m ?? 0.6, end: o.end });
}
// 넋: 적에게서 빠져나와 내게 날아옴 → 체력
export function souls(A, t, n = 1, heal = 0.008) {
  for (let i = 0; i < n; i++) {
    const s = U.spr(A.sc, ART.soul(A.sc), tx(t), ty(t), { depth: 29 });
    let vx = rnd(-60, 60), vy = rnd(-140, -60), age = 0;
    A.K.ent({ dur: 2.2, upd: (e, dt) => {
      age += dt;
      const p = A.p, dx = p.cx - s.x, dy = p.cy - s.y, L = Math.hypot(dx, dy), k = Math.min(1, age * 2);
      vx += (dx / L) * 1000 * dt * k, vy += (dy / L) * 1000 * dt * k, vx *= 0.94, vy *= 0.94;
      s.setPosition(s.x + vx * dt, s.y + vy * dt).setRotation(Math.atan2(vy, vx)).setFlipY(vx < 0);
      if (L < 10) (e.t = 0), A.healAmt(p.maxHp * heal), A.puff("wisp", p.cx, p.cy, 3, "dark");
    }, end: () => s.destroy() });
  }
}
// 저주 낙인: 적 머리 위에 겹겹이 박힘 (n겹) — 겹마다 받는 피해 +
export function brand(A, t, add = 1, o = {}) {
  if (!t || t.dead) return 0;
  const B = (t._wzBr ??= { n: 0, s: [] });
  B.n = Math.min(o.max ?? 5, B.n + add);
  A.st(t, { curse: 1 });
  while (B.s.length < B.n) {
    const s = U.spr(A.sc, ART.brand(A.sc), tx(t), t.body.y - t.body.h - 8, { depth: 29 });
    B.s.push(s);
    A.K.ent({ dur: 12, upd: (e) => { if (t.dead || !s.active) return void (e.t = 0); const i = B.s.indexOf(s); s.setPosition(tx(t) + (i - (B.s.length - 1) / 2) * 9, t.body.y - t.body.h - 8); }, end: () => { s.destroy(); B.s = B.s.filter((q) => q !== s); B.n = Math.min(B.n, B.s.length); } });
  }
  return B.n;
}
// 낙인 터뜨리기: 겹 수만큼 세게
export function brandPop(A, t, m = 0.3) {
  const B = t?._wzBr;
  if (!B || !B.n) return 0;
  const n = B.n;
  for (const s of B.s) A.puff("wisp", s.x, s.y, 4, "dark"), s.destroy();
  B.s = [], B.n = 0;
  U.burst(A.sc, "dark", Math.min(2, n - 1), tx(t), ty(t));
  A.hit(t, m * n, { el: "dark", kb: 60, stag: 0.4 });
  A.snd("magic", 0.8);
  return n;
}
// 그림자 손: 땅에서 솟아 붙잡는 검은 손
export function shadowHand(A, t, o = {}) {
  if (!t || t.dead) return;
  const g = t.body.y, s = U.spr(A.sc, ART.shadowHand(A.sc), tx(t), g + 22, { depth: 31, origin: [0.5, 1] });
  A.sc.tweens.add({ targets: s, y: g + 4, duration: 140, ease: "Back.easeOut", yoyo: !0, hold: (o.hold ?? 1) * 1000, onComplete: () => s.destroy() });
  A.puff("wisp", tx(t), g - 4, 6, "dark");
  A.hit(t, o.m ?? 0.3, { el: "dark", kb: 0, st: { stun: o.hold ?? 1 } });
  o.pullTo !== void 0 && t.kind !== "boss" && (t.body.vx = Math.sign(o.pullTo - tx(t)) * Math.min(420, Math.abs(o.pullTo - tx(t)) * 5));
}
export { ELP };
