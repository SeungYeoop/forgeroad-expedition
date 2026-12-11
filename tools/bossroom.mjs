// ④ 4-1 보스 방 검사: 구역마다 방이 있고, 입구에서 방·출구까지 길이 있고, 방 안이 비었고 바닥이 평평한가
//   node --import ./tools/json-hook.mjs tools/bossroom.mjs [구역id...]   (OUT=폴더 → 방 둘레 그림)
import { ZONES, upChunk, downChunk } from "../src/forge/zones.js";
import { planOf, makePlan, bossBox } from "../src/forge/natgen.js";
import { savePNG } from "./png.mjs";
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ZONES.filter((z) => z.kind === "zone" && z.ring <= 2).map((z) => z.id);
const OUT = process.env.OUT;
let fails = 0;
for (const id of ids) {
  const z = ZONES.find((q) => q.id === id);
  const t0 = performance.now();
  const P = planOf(z, { seed: Number(process.env.SEED ?? 1), Ft: 528, up: upChunk(z), down: downChunk(z), fe: 1, ze: 0 });
  const ms = Math.round(performance.now() - t0);
  const b = P.boss, F = P.F, bad = [];
  if (!b) { console.log(id, "보스 방 없음"); fails++; continue; }
  const solid = (x, y) => F.solid(x, y);
  // 길: R(출구 = 방 끝) 목표에 닿는가, 방 바닥 마디가 닿는가
  const A = P.A;
  P.check?.miss?.length && bad.push("길 끊김 " + P.check.miss.join(","));
  P.check?.traps && bad.push("갇힘 " + P.check.traps + " " + (A.traps ?? []).slice(0, 4).map((n) => `${A.nC[n] * 8 + 4},${A.nY[n]}`).join(" "));
  let inRoom = 0, reachRoom = 0;
  for (let n = 0; n < A.NN; n++) {
    const x = A.nC[n] * 8 + 4, y = A.nY[n];
    if (x > b.x0 + 40 && x < b.x1 - 40 && Math.abs(y - b.y) < 6) (inRoom++, A.reach[n] && reachRoom++);
  }
  reachRoom < inRoom * 0.95 && bad.push(`방 바닥 도달 ${reachRoom}/${inRoom}`);
  // 방 안 공기: 바닥 위 몸 높이 3줄 (방 가운데 80%)
  let blk = 0, tot = 0;
  const onShelf = (x) => (b.shelves ?? []).some(([a, c]) => x > a - 8 && x < c + 8);
  for (let x = b.x0 + 40; x < b.x1 - 40; x += 8) for (const dy of [8, 60, 140, 240]) !(onShelf(x) && dy === 60) && (tot++, solid(x, b.y - dy) && blk++);
  blk > tot * 0.02 && bad.push(`방 안 막힘 ${blk}/${tot}`);
  // 바닥: 평평하고 단단
  let hole = 0;
  const hx = [];
  for (let x = b.x0; x < b.x1; x += 8) !solid(x, b.y + 4) && (hole++, hx.push(x));
  hole && bad.push("바닥 구멍 " + hx.join(","));
  // 천장 높이
  const hmin = b.y - b.top;
  hmin < 300 && bad.push("천장 낮음 " + hmin);
  // 방에 장치·적 자리가 남았나
  const BB = bossBox(P), inB = (x, y) => x > BB.x0 && x < BB.x1 && y > b.top - 40 && y < b.y + 40;
  const sp = (P.spots ?? []).filter((p) => inB(p.x, p.y)).length, sx = (P.spec ?? []).filter((r) => inB((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2)).length;
  sp && bad.push("적 자리 " + sp);
  sx && bad.push("장치 " + sx);
  // 거점에서 먼 쪽인가 (동 = 오른쪽 · 서 = 왼쪽 · 위/아래 = 문이 방 끝 칸 안)
  const zx = Math.sign(z.x), sy = Math.sign(z.y), mid = (b.x0 + b.x1) / 2;
  zx > 0 && mid < P.WP * 0.75 && bad.push("동쪽인데 방이 오른쪽 끝 아님");
  zx < 0 && mid > P.WP * 0.25 && bad.push("서쪽인데 방이 왼쪽 끝 아님");
  const door = sy < 0 ? P.peak : sy > 0 ? P.deep : null;
  sy && !(door && door.y === b.y && door.x > BB.x0 && door.x < BB.x1) && bad.push("문이 방 끝 칸에 없음 " + JSON.stringify(door));
  sy && door && A && (() => { let ok = 0; for (let n = 0; n < A.NN; n++) if (A.reach[n] && Math.abs(A.nC[n] * 8 + 4 - door.x) < 24 && Math.abs(A.nY[n] - door.y) < 8) ok = 1; ok || bad.push("문에 못 닿음"); })();
  // 방을 넣기 전보다 닿는 자리가 줄었나 (방·껍질 둘레 밖에서)
  if (!process.env.FAST) {
    const o = { seed: Number(process.env.SEED ?? 1), Ft: 528, up: upChunk(z), down: downChunk(z), fe: 1, ze: 0 };
    const P0 = makePlan(z, { ...o, noBoss: 1 }, P.attempt), A0 = P0.A, bx = bossBox(P);
    const out = (x, y) => !(x > bx.x0 - 40 && x < bx.x1 + 40 && y > bx.y0 - 300 && y < bx.y1 + 40);
    let r0 = 0, r1 = 0;
    for (let n = 0; n < A0.NN; n++) A0.reach[n] && out(A0.nC[n] * 8 + 4, A0.nY[n]) && r0++;
    for (let n = 0; n < A.NN; n++) A.reach[n] && out(A.nC[n] * 8 + 4, A.nY[n]) && r1++;
    const lost = (r0 - r1) / r0;
    lost > 0.01 && bad.push(`닿는 자리 줄어듦 ${(lost * 100).toFixed(1)}%`);
    b.lost = lost;
  }
  bad.length && fails++;
  console.log(id.padEnd(7), z.name.padEnd(6), P.kind.padEnd(6), `${ms}ms`, `방 ${b.x0}~${b.x1} 바닥 ${b.y}${b.door ? ' 문' + b.door : ''} ${b.roof} 높이 ${hmin} 턱 ${b.shelves.length} 복도 ${b.L}/${b.a}~ 단 ${b.steps.length}(${b.yA - b.y})${b.lost != null ? ' 잃음 ' + (b.lost * 100).toFixed(1) + '%' : ''}`, bad.length ? "✗ " + bad.join(" · ") : "✓");
  if (OUT) {
    const ox = Math.max(0, BB.x0 - 200), oy = Math.min(b.top, b.yA - 140) - 300, cw = Math.min(P.WP, BB.x1 + 200) - ox, chh = Math.max(b.y, b.yA) + 200 - oy, D = 2;
    const W = Math.ceil(cw / D), H = Math.ceil(chh / D), img = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4, s = F.solid(ox + x * D + 1, oy + y * D + 1);
      img[k] = s ? 110 : 20; img[k + 1] = s ? 100 : 26; img[k + 2] = s ? 95 : 40; img[k + 3] = 255;
    }
    const dot = (px, py, r, g, bb, rad = 1) => { const X = Math.round((px - ox) / D), Y = Math.round((py - oy) / D); for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const x = X + dx, y = Y + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const k = (y * W + x) * 4; img[k] = r; img[k + 1] = g; img[k + 2] = bb; } };
    for (let n = 0; n < A.NN; n++) A.reach[n] && dot(A.nC[n] * 8 + 4, A.nY[n] - 2, 60, 200, 90, 0);
    for (const p of P.props ?? []) if (p.x > ox && p.y > oy && p.y < oy + chh) dot(p.x, p.y - 4, 255, 200, 60, 2);
    for (const x of [b.x0, b.x1]) for (let y = b.y - 120; y < b.y; y += 2) dot(x, y, 255, 80, 80, 0);
    savePNG(`${OUT}/br_${id}.png`, W, H, img);
  }
}
console.log("실패", fails);
