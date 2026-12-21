// 티어 칼빛 궤적 (12/21): 무기 끝이 실제로 지나간 길을 매 장면 기록해 그 길을 따라 칼빛(검기) 띠를 그린다 — 위치가 늘 휘두름과 맞는다
//   선협풍: 티어마다 크게 벌어진다 — 남는 시간 · 칼끝 너머 길이 · 빛무리 · 흰 심 · 겹 검기(2~) · 불티 · 떠오르는 빛가루(4~) · 끝 섬광(3~) · 색(2 하늘빛 → 9 금)
//   휘두르는 무기 = hero.js drawSmear(칼 · 손 위치) · 줄 무기(채찍 · 사슬낫 · 쇠공 · 사복검) = flexwpn.js flexDraw(줄 끝)
import * as FXL from "./fxline.js";
import * as FXT from "./fxtier.js";
import * as FXP from "./fxp.js";
import * as HFX from "./hitfeel.js";
import { palOf } from "./tierpow.js";
import { TCOL } from "./fxtiercol.js";

const clampG = (g) => Math.max(1, Math.min(9, g | 0));
// 한 티어 = 예전 두 티어 넘게 (2티어가 예전 4티어만큼)
export const LOOK = (g) => ({
  life: [0, 0.07, 0.12, 0.15, 0.18, 0.21, 0.24, 0.27, 0.3, 0.34][g], // 띠가 남는 시간(초)
  band: [0, 0.3, 0.38, 0.42, 0.46, 0.5, 0.54, 0.58, 0.62, 0.66][g], // 띠 두께(칼 길이 비율) — 칼끝 쪽만 두껍고 꼬리로 갈수록 가는 초승달
  reach: [0, 1, 1.18, 1.3, 1.42, 1.55, 1.68, 1.82, 1.96, 2.1][g], // 칼끝 너머로 뻗는 검기 (실제 사거리도 티어만큼 늘어난다)
  rope: [0, 2.5, 5, 6.5, 8, 9.5, 11, 12.5, 14, 16][g], // 줄 무기 끝 띠 굵기
  glow: [0, 0, 0.35, 0.42, 0.5, 0.56, 0.62, 0.68, 0.74, 0.8][g], // 빛무리 진하기
  core: g >= 2, echo: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4][g], // 겹 검기 수
  sparks: [0, 0, 2, 3, 4, 5, 6, 8, 10, 12][g], motes: [0, 0, 0, 0, 2, 3, 4, 5, 6, 8][g], flare: g >= 3,
});
// 띠 색 [밝음 → 어둠]: T1 날 재질 색 · 물리 = 검기 하늘빛(2~5) → 보랏빛 덧색(6~8) → 금(9) · 속성 = 2~3 본색 · 4~ 티어 색
function pal5(g, el, blade) {
  if (g <= 1) return blade;
  const e = el === "phys" ? (g <= 5 ? "ice" : g <= 8 ? "arcane" : "light") : el, P = (g >= 4 && palOf(e, g)) || TCOL[e] || TCOL.ice;
  return [0xffffff, P[0], P[1], P[2], P[3]];
}
const mixc = (a, b, t) => [16, 8, 0].reduce((s, k) => s | (Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k), 0);

// 한 장면 기록. 칼 = 손 위치 + 각도(사이는 호를 따라 메운다), 줄 = 끝 점
function rec(st, now, q1) {
  const L = st.pts, q = L[L.length - 1];
  if (q && now - q.t < 0.06) {
    if (q1.a != null) {
      let d = q1.a - q.a;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      q1.a = q.a + d;
      const n = Math.min(14, Math.floor(Math.abs(d) / 0.08));
      for (let k = 1; k <= n; k++) { const u = k / (n + 1); L.push({ t: q.t + (now - q.t) * u, a: q.a + d * u, h: [q.h[0] + (q1.h[0] - q.h[0]) * u, q.h[1] + (q1.h[1] - q.h[1]) * u], r: q.r + (q1.r - q.r) * u, w: q1.w }); }
    } else {
      const dd = Math.hypot(q1.p[0] - q.p[0], q1.p[1] - q.p[1]), n = Math.min(8, Math.floor(dd / 5));
      for (let k = 1; k <= n; k++) { const u = k / (n + 1); L.push({ t: q.t + (now - q.t) * u, p: [q.p[0] + (q1.p[0] - q.p[0]) * u, q.p[1] + (q1.p[1] - q.p[1]) * u], w: q1.w }); }
    }
  }
  L.push({ t: now, ...q1 });
}
function gfx(W, sc, key, depth) {
  const g = W[key];
  return g?.scene ? g : (W[key] = FXT.run(0, () => FXL.g(sc).setDepth(depth)));
}
// 기록 → 띠. k = 칼끝 너머 배율(겹 검기는 더 멀리) · th = 두께 배율 · old = 겹 검기가 따라오는 늦음(초)
function strip(L, now, look, rope, k = 1, th = 1, old = 0) {
  const out = [];
  for (let j = 0; j < L.length; j++) {
    const q = L[j], age = (now - q.t + old) / look.life;
    if (age > 1) continue;
    const taper = (1 - age) ** 1.6;
    if (rope) {
      const a = L[Math.max(0, j - 1)], b = L[Math.min(L.length - 1, j + 1)], dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], d = Math.hypot(dx, dy) || 1;
      out.push({ x: q.p[0], y: q.p[1], nx: -dy / d, ny: dx / d, w: Math.max(1, q.w * taper * th) });
      continue;
    }
    const c = Math.cos(q.a), s = Math.sin(q.a), r1 = q.r * k, w = q.r * look.band * th * taper;
    out.push({ x: q.h[0] + c * (r1 - w / 2), y: q.h[1] + s * (r1 - w / 2), nx: c, ny: s, w: Math.max(1, w) });
  }
  return out;
}
function paint(G, st, now, look, P, rope, g) {
  st.pts = st.pts.filter((q) => now - q.t <= look.life);
  const L = st.pts;
  if (L.length < 2) return;
  const M = strip(L, now, look, rope);
  if (M.length < 2) return;
  FXT.run(0, () => {
    // 빛무리 → 겹 검기(바깥으로 · 조금 늦게) → 본 띠 → 흰 심
    look.glow && FXL.ribbon(G, strip(L, now, look, rope, rope ? 1 : 1.03, rope ? 2.4 : 1.4), "haze", [P[1], P[2], P[3], P[4], mixc(P[4], 0, 0.5)], 0.15, look.glow);
    for (let e = 1; e <= look.echo; e++) {
      const S = strip(L, now, look, rope, rope ? 1 : 1 + e * 0.1, rope ? 1 + e * 0.3 : 0.45, e * 0.025);
      S.length > 1 && FXL.ribbon(G, S, "blade", [0xffffff, P[0], P[1], P[2], P[3]], 0.2 + e * 0.1, Math.max(0.25, 0.6 - e * 0.09));
    }
    if (!FXL.ribbon(G, M, "blade", P, 0, 1)) fallback(G, M, P);
    look.core && FXL.ribbon(G, M.map((q) => ({ ...q, x: q.x + q.nx * q.w * (rope ? 0 : 0.32), y: q.y + q.ny * q.w * (rope ? 0 : 0.32), w: Math.max(1, q.w * (g >= 6 ? 0.34 : 0.26)) })), "thin", [0xffffff, 0xffffff, P[0], P[1], P[2]], 0, 1);
  });
}
// WebGL이 아닐 때: 채운 띠
function fallback(G, M, P) {
  G.fillStyle(P[2], 0.6).beginPath();
  M.forEach((q, k) => (k ? G.lineTo(q.x + (q.nx * q.w) / 2, q.y + (q.ny * q.w) / 2) : G.moveTo(q.x + (q.nx * q.w) / 2, q.y + (q.ny * q.w) / 2)));
  for (let k = M.length - 1; k >= 0; k--) G.lineTo(M[k].x - (M[k].nx * M[k].w) / 2, M[k].y - (M[k].ny * M[k].w) / 2);
  G.closePath().fillPath();
}
// 칼끝 불티 · 떠오르는 빛가루(선협) · 휘두름 끝 섬광
function extras(sc, st, look, P, tip, ang, g, swingEnd) {
  look.sparks && Math.random() < 0.85 && HFX.spawnBits(sc, tip[0], tip[1], ang + Math.PI, 0.8, { cols: [0xffffff, P[0], P[1]], sp: [30, 60 + g * 12], g: 40, drag: 2, life: [0.12, 0.2 + g * 0.03], wh: [[1, 1], [2, 1], [1, 1]] }, Math.ceil(look.sparks / 3), { spark: 1 });
  look.motes && Math.random() < 0.6 && HFX.spawnBits(sc, tip[0], tip[1], -Math.PI / 2, 2.4, { cols: [P[0], P[1], P[2]], sp: [6, 22], g: -30, drag: 1.2, life: [0.4, 0.6 + g * 0.06], wh: [[1, 1], [1, 1], [2, 2]] }, Math.ceil(look.motes / 3), { spark: 1 });
  if (look.flare && swingEnd && !st.flared) {
    st.flared = 1;
    FXP.need(sc, "core");
    const s = FXT.run(0, () => FXP.play(sc, "core", `star${g >= 8 ? 2 : g >= 5 ? 1 : 0}`, tip[0], tip[1], { depth: 21.2, tint: P[1], pal: P }));
    s && s.setScale(0.7 + 0.06 * g);
  }
}

// 휘두르는 무기: hx, hy = 손 · a = 지금 날 각도(화면 기준) · len = 날 길이 · swinging = 휘두르는 중 · u = 휘두름 진행(끝 섬광)
export function blade(W, sc, g, el, blade5, hx, hy, a, len, swinging, u) {
  g = clampG(g);
  const st = (W.__trail ??= { pts: [] }), look = LOOK(g), now = sc.time.now / 1000, P = pal5(g, el, blade5);
  if (swinging) {
    const r = len * look.reach;
    rec(st, now, { a, h: [hx, hy], r, w: 0 });
    extras(sc, st, look, P, [hx + Math.cos(a) * r, hy + Math.sin(a) * r], a + Math.PI / 2, g, u > 0.85);
  } else st.flared = 0;
  const G = gfx(W, sc, "trailG", 20.62);
  G.clear();
  paint(G, st, now, look, P, !1, g);
}
// 줄 무기: tip = 줄 끝(날 · 공) · active = 치는 중
export function rope(W, sc, g, el, blade5, tip, active) {
  g = clampG(g);
  const st = (W.__rtrail ??= { pts: [] }), look = LOOK(g), now = sc.time.now / 1000, P = pal5(g, el, blade5);
  if (active && tip) {
    const q = st.pts[st.pts.length - 1];
    rec(st, now, { p: [tip[0], tip[1]], w: look.rope });
    q?.p && extras(sc, st, look, P, tip, Math.atan2(tip[1] - q.p[1], tip[0] - q.p[0]), g, !1);
  }
  const G = gfx(W, sc, "rtrailG", 20.4);
  G.clear();
  paint(G, st, now, look, P, !0, g);
}
// 낀 무기의 칼빛 색을 싸움 전에 칠해 둔다 (처음 휘두를 때 색칠로 끊기지 않게) — glue/fields.js gearArt. 장면마다 한 색씩 나눠서
export function warm(sc, g, el) {
  g = clampG(g);
  if (g < 2 || !sc.time) return;
  const P = pal5(g, el === "phys" || !el ? "phys" : el, null), jobs = [["blade", P], ["haze", [P[1], P[2], P[3], P[4], mixc(P[4], 0, 0.5)]], ["thin", [0xffffff, 0xffffff, P[0], P[1], P[2]]]];
  jobs.forEach(([name, pal], i) => sc.time.delayedCall(60 * (i + 1), () => FXP.has(`core.s_${name}`) && FXP.tinted(sc, `core.s_${name}`, pal[2], pal)));
}
