// 티어가 오를수록 공격이 실제로 세진다 (12/21): 사거리 · 범위 · 투사체 속도 · 크기 · 개수 · 관통 · 돌진 거리 · 도약 높이 · 넉백 · 색 · 바람 가르는 꼬리
//   숫자는 balance.js TIER_POW. 지금 티어는 fxtier.js CUR.g (run · cap으로 이어진다). 몬스터 = 0 = 손대지 않음
//   색: 1 칙칙 · 2~3 본색 · 4~5 밝게 · 6~7 뜨거운 덧색 · 8 덧색이 주인 · 9 금빛
import { TIER_POW as B } from "./balance.js";
import * as FXT from "./fxtier.js";
import { TCOL } from "./fxtiercol.js";

const U = (g) => (g ? Math.max(0, Math.min(8, (g | 0) - 1)) : 0);
const at = (L, g) => L[Math.max(0, Math.min(9, g | 0))] ?? 0;
const cur = (g) => (g === void 0 ? FXT.CUR.g : g);
// 한 티어마다 같은 비율로 (낮은 티어든 높은 티어든 한 칸 차이가 똑같이 느껴지게)
export const range = (g) => B.range ** U(cur(g));
export const tall = (g) => B.tall ** U(cur(g));
export const speed = (g) => B.speed ** U(cur(g));
export const psize = (g) => B.psize ** U(cur(g));
export const area = (g) => B.area ** U(cur(g));
export const knock = (g) => B.knock ** U(cur(g));
export const extra = (g, magic) => at(magic ? B.extraM : B.extraW, cur(g));
export const pierce = (g) => at(B.pierce, cur(g));

// 덧붙는 투사체가 내는 피해는 sideDmg배 (engine/scenes/run.js hitTarget이 곱한다)
export const W = { k: 1, quiet: 0 };
export function weak(f, k = B.sideDmg) {
  return f && function (...a) { const o = W.k; W.k = o * k; try { return f.apply(this, a); } finally { W.k = o; } };
}
// 나눠지지 않게 (끝날 때 생기는 것 · 되돌아오는 것)
export function quiet(f) { W.quiet++; try { return f(); } finally { W.quiet--; } }

// ── 움직임: 특수 · 기술 · 융합 동작이 도는 동안 큰 움직임(돌진 · 도약)만 티어만큼 멀리 · 높이 ──
//   주인공 이동 한 번(engine/player.js collider.move)을 감싼다. 걷기 · 스스로 한 점프 · 맞아 밀림 · 장치는 그대로
export function act(p, g, dur) { g >= 2 && p && (p.__tpa = { g, t: dur }); }
function moveG(p) {
  const W2 = p.weapons, fr = p.host?.fr, A = p.__tpa;
  if (W2?.sp || W2?.cur) { const g = FXT.tierOf(W2.def?.frItem); if (g >= 2) return g; }
  if (fr?.dash) return FXT.tierOf(fr.dash.it);
  if (fr?.slam) return FXT.tierOf(fr.slam.it);
  return A && A.t > 0 ? A.g : 0;
}
export function move(p, b, dt, f) {
  p.__tpa && (p.__tpa.t -= dt);
  p.selfJumpT > 0 && (p.selfJumpT -= dt);
  const g = moveG(p);
  if (g < 2 || p.hurtT > 0 || b.inWater) return f();
  const kx = B.dash ** U(g), ky = B.jump ** U(g), walk = Math.max(170, (p.moveSpeed?.() ?? 150) * 1.15);
  const vx = b.vx, vy = b.vy, sx = Math.abs(vx) > walk ? vx * kx : vx, sy = vy < -150 && !(p.selfJumpT > 0) ? vy * ky : vy;
  (b.vx = sx), (b.vy = sy);
  try { return f(); } finally { b.vx === sx && (b.vx = vx), b.vy === sy && (b.vy = vy); }
}

// ── 색 ──
const ACC = { fire: 0x8ad8ff, ice: 0xc8a0ff, lightning: 0xff7ad8, poison: 0x5cffc8, dark: 0xff4a8a, light: 0xffffff, earth: 0xffa030, wind: 0x9af0ff, arcane: 0xff8ef0, phys: 0x8cc8ff };
const GOLD = [0xffffff, 0xfff0b4, 0xffcf50, 0xc88a28, 0x4a3210];
const mix = (a, b, k) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
const PALC = new Map();
// 속성 · 티어 → 다섯 색 [밝음 → 어둠] (2~3티어는 null = 본래 그림)
export function palOf(el, g = FXT.CUR.g) {
  if (!g || g === 2 || g === 3) return null;
  const k = `${el}|${g}`;
  if (PALC.has(k)) return PALC.get(k);
  const c = TCOL[el] ?? TCOL.phys, a = ACC[el] ?? ACC.phys;
  // 어두운 두 색(속이 비치는 자리)은 본색 그대로 — 밝은 쪽만 바꾼다 (어두운 쪽을 밝히면 원판처럼 칠해진다)
  const P = g === 1 ? [mix(c[1], 0x808080, 0.35), mix(c[2], 0x606060, 0.4), mix(c[3], 0x404040, 0.4), c[4], mix(c[4], 0, 0.5)]
    : g <= 5 ? [0xffffff, mix(c[0], 0xffffff, g === 5 ? 0.5 : 0.25), mix(c[1], c[0], g === 5 ? 0.5 : 0.25), c[3], c[4]]
    : g <= 7 ? [0xffffff, mix(c[0], a, g === 7 ? 0.4 : 0.25), mix(c[1], a, g === 7 ? 0.45 : 0.3), mix(c[3], a, 0.25), c[4]]
    : g === 8 ? [0xffffff, mix(a, 0xffffff, 0.45), a, mix(c[3], a, 0.45), c[4]]
    : [GOLD[0], GOLD[1], GOLD[2], mix(c[3], GOLD[3], 0.45), c[4]];
  return PALC.set(k, P), P;
}
// 다섯 색이 주어진 것(띠 그림)을 티어 색으로
export function shiftPal(pal, g) {
  if (!g || g === 2 || g === 3 || !Array.isArray(pal)) return pal;
  const el = nearest(pal[2]);
  return palOf(el, g) ?? pal;
}
const gap = (a, b) => Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
const NEAR = new Map();
function nearest(c) {
  if (NEAR.has(c)) return NEAR.get(c);
  const hi = Math.max((c >> 16) & 255, (c >> 8) & 255, c & 255), lo = Math.min((c >> 16) & 255, (c >> 8) & 255, c & 255);
  const e = hi - lo < hi * 0.2 ? "phys" : Object.keys(TCOL).reduce((b, k) => { const d = Math.min(gap(TCOL[k][1], c), gap(TCOL[k][2], c)); return d < b[1] ? [k, d] : b; }, ["phys", 1e9])[0];
  return NEAR.size > 300 && NEAR.clear(), NEAR.set(c, e), e;
}

// ── 바람 가르는 꼬리: 주인공 투사체가 날아가는 뒤로 바람 줄 · 앞머리 충격 갈매기 · 나선 바람 ──
//   줄 수 · 길이는 티어마다 늘고 · 4~ 굵은 심 · 6~ 앞머리 갈매기 · 7~ 나선 · 8 겹 갈매기 · 9 금빛. 장면마다 그림판 하나를 매 장 다시 그린다
const elCol = (el) => (TCOL[el] ? el : "phys");
export function trails(sc) {
  if (!sc.add || !sc.sys?.isActive?.()) return;
  let G = sc.__tpg;
  if (!G || !G.active) G = sc.__tpg = sc.add.graphics().setDepth(27.5);
  G.clear();
  const now = sc.time.now / 1000, L = [];
  for (const t of sc.projectiles?.list ?? []) t.active && t.g9 >= 2 && t.owner === "player" && L.push([t.x, t.y, t.vx, t.vy, t.g9, t.hit?.element, t.trailSeed ?? (t.trailSeed = Math.random() * 9)]);
  for (const P of sc.frv?.ps ?? []) !P.dead && P.g >= 2 && L.push([P.x, P.y, P.vx, P.vy, P.g, P.el, P.trailSeed ?? (P.trailSeed = Math.random() * 9)]);
  if (L.length > 40) L.length = 40;
  for (const [x, y, vx, vy, g, el0, seed] of L) {
    const v = Math.hypot(vx, vy);
    if (v < 60) continue;
    const dx = vx / v, dy = vy / v, nx = -dy, ny = dx, el = elCol(String(el0 ?? "").split(/[+_]/)[0]);
    const P = palOf(el, g) ?? TCOL[el], hi = g >= 9 ? GOLD[1] : P[0], mid = g >= 9 ? GOLD[2] : P[1];
    const n = [0, 0, 2, 2, 3, 3, 4, 4, 5, 5][g], spread = 2 + g * 0.7, len = 9 * 1.2 ** (g - 2) + 6, ph = now * 18 + seed; // 2 두 줄 · 4 세 줄 · 6 네 줄 · 8 다섯 줄, 길이는 칸마다 1.2배
    for (let i = 0; i < n; i++) {
      const o = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2 * spread, far = Math.abs(o) / (spread || 1);
      const l = len * (1 - far * 0.45) * (0.8 + 0.2 * Math.sin(ph + i * 1.7)), s = 3 + far * 4 + (Math.sin(ph * 0.7 + i) + 1) * 2;
      const x0 = x - dx * s + nx * o, y0 = y - dy * s + ny * o;
      G.lineStyle(g >= 4 && far < 0.3 ? 2 : 1, i % 2 ? mid : hi, 0.9 - far * 0.35).lineBetween(Math.round(x0), Math.round(y0), Math.round(x0 - dx * l), Math.round(y0 - dy * l));
    }
    if (g >= 6) {
      const tip = 4 + g * 0.6, back = 5 + g * 1.1, w = 4 + g * 0.9;
      for (let k = 0; k < (g >= 8 ? 2 : 1); k++) {
        const bx = x + dx * (tip - k * 6), by = y + dy * (tip - k * 6);
        G.lineStyle(1, k ? mid : hi, 0.9 - k * 0.3);
        G.lineBetween(Math.round(bx), Math.round(by), Math.round(bx - dx * back + nx * w), Math.round(by - dy * back + ny * w));
        G.lineBetween(Math.round(bx), Math.round(by), Math.round(bx - dx * back - nx * w), Math.round(by - dy * back - ny * w));
      }
    }
    if (g >= 7) {
      const amp = 2 + g * 0.6, LL = len * 1.3, pts = [];
      for (let s = 0; s <= LL; s += 3) { const a = Math.sin(s * 0.35 - ph) * amp * (1 - s / LL * 0.5); pts.push({ x: Math.round(x - dx * s + nx * a), y: Math.round(y - dy * s + ny * a) }); }
      G.lineStyle(1, mid, 0.6).strokePoints(pts);
    }
  }
}

// 쏘는 순간 공기가 터지는 고리 (4티어 작게 · 6티어 크게 · 8티어부터 두 겹): 날아가는 쪽으로 납작하게 선 고리
export function muzzle(sc, play, x, y, ang, g, el) {
  if (g < 4 || !sc.add) return;
  for (let k = 0; k < (g >= 8 ? 2 : 1); k++) {
    const d = 6 + k * 9, sp = FXT.run(0, () => play(sc, "core", `ring${Math.min(3, ((g - 4) >> 1) + k)}`, x + Math.cos(ang) * d, y + Math.sin(ang) * d, { depth: 27.6, rate: 1.8, tint: (palOf(elCol(String(el).split(/[+_]/)[0]), g) ?? TCOL.phys)[1] }));
    sp && sp.setScale(0.35 + g * 0.03, 0.9 + g * 0.08 - k * 0.2).setRotation(ang);
  }
}
