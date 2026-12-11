// 구역별 채집 노드 (3단계 3-1, 2026-12-11): 층마다 나오는 자원 · 지역 성격에 따른 배율 · 구역 하나의 노드 배치(탐험마다 바뀜)
//   지상 · 하늘 띠 = 나무 · 섬유 · 약초 · 돌 / 지하 · 동굴 = 광석 · 돌 · 버섯(약초) · 깊은 층에만 강화석 원석 / 물웅덩이 = 물고기
//   티어 = 구역 단계(balance.js tierOf) + 깊은 층(하늘 맨 위 · 지하 맨 아래) GATHER.deepPlus
import * as BAL from "./balance.js";

// 층 갈래 → 자원 무게
const LAYER_W = {
  open: { wood: 3, fiber: 3, herb: 2.4, stone: 1.2 },
  under: { ore: 4, stone: 2.6, herb: 1.6, gem: 0 },
  deepUnder: { ore: 4, stone: 2, herb: 1.2, gem: 1.4 },
  skyHigh: { fiber: 3, herb: 2.6, wood: 1.6, stone: 1.6, gem: 0.8 },
};
// 지역(구역 id 앞부분) 성격: 자원 배율
const REGION_MUL = {
  g0: { fiber: 1.4, herb: 1.2 }, // 그래스메어 · 하늘 정원 · 철 갱도
  g1: { stone: 1.6, ore: 1.4, wood: 0.8 }, // 돌다리 · 잿빛 폐허 · 종유 동굴
  g2: { wood: 0.3, stone: 1.8, ore: 1.3, fiber: 0.7 }, // 유리 모래톱 · 사막
  gm1: { wood: 2, herb: 1.3, fiber: 0.9 }, // 이끼 거목 숲 · 뿌리 굴
  gm2: { fiber: 1.6, herb: 1.7, wood: 1.1, stone: 0.5 }, // 늪
};
const regionOf = (zid) => String(zid).replace(/^d_/, "").split("_")[0];
const hsh = (a, b) => { let h = (a ^ Math.imul(b + 0x9e37, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

function layerKind(P, layerAt, p) {
  const L = layerAt(P, p.x, p.y);
  if (P.kind === "ground") return L === "under" ? (p.y > (P.h?.[Math.round(p.x / 4)] ?? 0) + 420 ? "deepUnder" : "under") : L === "sky" ? "skyHigh" : "open";
  if (P.kind === "sky") return L === "high" ? "skyHigh" : "open";
  return L === "bot" ? "deepUnder" : "under";
}
const deepOf = (k) => k === "deepUnder" || k === "skyHigh";

// 구역 하나의 노드 [{ x, y, fam, t, fish? }] — 탐험 씨앗(rs)마다 다르다. 바닥 자리(P.spots) · 물웅덩이(P.spec) 위에
export function planNodes(P, z, rs, layerAt, bossBox) {
  if (!P?.spots || z.kind === "dungeon") return [];
  const G = BAL.GATHER, tz = BAL.tierOf(z.id), mul = REGION_MUL[regionOf(z.id)] ?? {};
  const seed = ((P.seed ?? 1) ^ Math.imul((rs >>> 0) + 7, 0x27d4eb2d)) >>> 0;
  let k = 0;
  const R = () => hsh(seed, k++);
  const bb = bossBox?.(P), inB = (p) => bb && p.x > bb.x0 && p.x < bb.x1 && p.y > bb.y0 && p.y < bb.y1;
  const doors = [P.peak, P.deep].filter(Boolean);
  const nearDoor = (p) => doors.some((d) => Math.abs(d.x - p.x) < 90 && Math.abs(d.y - p.y) < 90);
  const ends = 520; // 입구 · 출구 앞은 비운다
  const stand = (p) => P.F.solid(p.x, p.y + 3) && !P.F.solid(p.x, p.y - 6) && !P.F.solid(p.x - 8, p.y - 20) && !P.F.solid(p.x + 8, p.y - 20);
  const cand = P.spots.filter((p) => p.x > ends && p.x < P.WP - ends && !inB(p) && !nearDoor(p) && stand(p));
  // 섞기
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const want = Math.round((P.WP / 640) * (G.perScreen[0] + R() * (G.perScreen[1] - G.perScreen[0])));
  const out = [];
  const far = (p, fam) => out.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 110 && (q.fam !== fam || Math.abs(q.x - p.x) > G.gap || Math.abs(q.y - p.y) > 200));
  for (const p of cand) {
    if (out.length >= want) break;
    const lk = layerKind(P, layerAt, p), W = LAYER_W[lk];
    const ent = Object.entries(W).map(([f, w]) => [f, w * (mul[f] ?? 1)]).filter(([, w]) => w > 0);
    let r = R() * ent.reduce((s, [, w]) => s + w, 0), fam = ent[0][0];
    for (const [f, w] of ent) if ((r -= w) <= 0) { fam = f; break; }
    if (!far(p, fam)) continue;
    out.push({ x: p.x, y: p.y, fam, t: BAL.tierClamp(tz + (deepOf(lk) ? G.deepPlus : 0) + (fam === "gem" ? 1 : 0)), n: G.charges[0] + Math.floor(R() * (G.charges[1] - G.charges[0] + 1)) });
  }
  // 물고기: 넓은 물웅덩이마다 하나 (수면 가운데)
  for (const w of P.spec ?? []) {
    if (!(w.t === 3 || w.t === 11 || w.t === 12) || w.x1 - w.x0 < 40 || w.x0 < ends || w.x1 > P.WP - ends || inB({ x: (w.x0 + w.x1) / 2, y: w.y0 })) continue;
    const p = { x: Math.round((w.x0 + w.x1) / 2), y: w.y0 };
    out.every((q) => q.fam !== "fish" || Math.abs(q.x - p.x) > G.gap) && out.push({ ...p, fam: "fish", t: BAL.tierClamp(tz), n: G.charges[1], fish: 1, w: w.x1 - w.x0 });
  }
  return out;
}
