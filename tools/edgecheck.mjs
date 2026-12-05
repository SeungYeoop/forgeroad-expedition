// ⑥ 지형 그림 검사 (노드에서, 2026-12-05)
//   node --import ./tools/json-hook.mjs tools/edgecheck.mjs [구역,…]   SEED=1
// 검사:
//   slope45  보이는 윤곽(outline.js)에서 45도 곧은 비탈이 3칸(24px) 넘게 이어지는 곳
//   foot     평평한 바닥(블록 윗면이 좌우 16px 같은 높이)에서 보이는 윤곽이 충돌보다 1px 넘게 다른 곳 (발이 뜨거나 묻힘)
//   prop     무거운 소품(큰 바위·기둥·석상…) 밑 16px 받침이 폭 60% 안 되는 것
//   lm       랜드마크가 없거나 발밑이 평평하지 않은 구역
import { ZONES, upChunk, downChunk } from "../src/forge/zones.js";
import { BESTIARY } from "../src/forge/bestiary.js";
import { planOf } from "../src/forge/natgen.js";
import { visAt, OB } from "../src/forge/outline.js";
import { propSize } from "../src/forge/natprops.js";
const ids = process.argv[2]?.split(",") ?? Object.keys(BESTIARY), seed = +(process.env.SEED ?? 1);
const HEAVY = new Set(["p_boulder", "p_brokencol", "p_statue", "p_sarcoph", "p_menhir", "p_obelisk", "p_basalt", "p_cairn", "p_altar"]);
let fails = 0;
for (const id of ids) {
  const z = ZONES.find((q) => q.id === id), P = planOf(z, { seed, Ft: 528, up: upChunk(z), down: downChunk(z) });
  const { F, WP, HP } = P, NX = Math.floor(WP / OB), NY = Math.floor(HP / OB);
  const blk = (bx, by) => bx >= 0 && by >= 0 && bx < NX && by < NY && F.solid(bx * OB + 4, by * OB + 4);
  const vis = (x, y) => visAt(blk, x, y);
  // 블록 윗면마다 보이는 윗선 높이 (x 1px마다)
  let slope45 = 0, foot = 0, worst = 0;
  const tops = new Map(); // by → 블록 줄의 윗면 x 목록
  for (let bx = 1; bx < NX - 1; bx++)
    for (let by = 1; by < NY; by++) if (blk(bx, by) && !blk(bx, by - 1)) (tops.get(by) ?? tops.set(by, []).get(by)).push(bx);
  // 뜬 발: 평평한 곳(좌우 2블록 같은 높이)의 픽셀마다
  for (const [by, xs] of tops) {
    const S = new Set(xs);
    for (const bx of xs) {
      if (!(S.has(bx - 2) && S.has(bx - 1) && S.has(bx + 1) && S.has(bx + 2))) continue;
      for (let x = bx * OB; x < bx * OB + OB; x += 2) {
        const y = by * OB;
        let d = 0;
        if (vis(x, y)) { while (d > -4 && vis(x, y + d - 1)) d--; } else { while (d < 4 && !vis(x, y + d)) d++; }
        Math.abs(d) > 1 && foot++;
        worst = Math.max(worst, Math.abs(d));
      }
    }
  }
  // 45도: 윗선을 따라가며 (x, 보이는 윗선) — 블록 윗면 근처에서만 찾는다
  const surf = new Map();
  for (const [by, xs] of tops) for (const bx of xs) for (let x = bx * OB; x < bx * OB + OB; x++) {
    let y = by * OB - 6;
    while (y < by * OB + 6 && !vis(x, y)) y++;
    if (y < by * OB + 6) (surf.get(x) ?? surf.set(x, []).get(x)).push(y);
  }
  // 곧은 대각선: 같은 방향 1px씩 오르내림이 24px 넘게 (가운데 끊김 없이)
  for (let x0 = 0; x0 < WP; x0++) {
    for (const y0 of surf.get(x0) ?? []) {
      for (const dir of [1, -1]) {
        let n = 0, y = y0;
        while (n < 40 && (surf.get(x0 + n + 1) ?? []).includes(y + dir)) (n++, (y += dir));
        if (n > 24 && !(surf.get(x0 - 1) ?? []).includes(y0 - dir)) slope45++;
      }
    }
  }
  // 받침
  let prop = 0;
  for (const p of P.props) {
    if (!HEAVY.has(p.k) || p.hang || p.bg) continue;
    const w = propSize(p.k, p.s)[0] * (p.sc ?? 1);
    if (w > 26 && [-0.3, 0, 0.3].some((f) => !F.solid(p.x + w * f, p.y + 14))) prop++;
  }
  const L = P.props.find((p) => p.k === "p_lm");
  const lm = L ? 0 : 1;
  const bad = slope45 + (foot > 40 ? 1 : 0) + prop + lm;
  fails += bad;
  console.log(JSON.stringify({ id, name: z.name, slope45, foot, footWorst: worst, prop, lm: L ? `${L.s}px@${L.x},${L.y}` : "없음", ok: bad === 0 }));
}
console.log("실패 합", fails);
