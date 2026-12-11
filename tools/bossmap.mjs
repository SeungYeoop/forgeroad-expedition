// 보스 방 자리 그림: 구역 지도 전체(축소) + 닿는 자리(초록) + 보스 방 틀(빨강 선) + ▲ 문(파랑) ▼ 문(노랑) · LOST=1 이면 방 때문에 못 닿게 된 자리(빨강 점)   node --import ./tools/json-hook.mjs tools/bossmap.mjs <폴더> <구역…>
import { ZONES, upChunk, downChunk } from "../src/forge/zones.js";
import { planOf, makePlan, bossBox } from "../src/forge/natgen.js";
import { savePNG } from "./png.mjs";
const out = process.argv[2];
for (const id of process.argv.slice(3)) {
  const z = ZONES.find((q) => q.id === id);
  const P = planOf(z, { seed: 1, Ft: 528, up: upChunk(z), down: downChunk(z), fe: 1, ze: 0 });
  const D = 8, W = Math.ceil(P.WP / D), H = Math.ceil(P.HP / D), img = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * 4, s = P.F.solid(x * D + 4, y * D + 4);
    img[k] = s ? 110 : 20; img[k + 1] = s ? 100 : 26; img[k + 2] = s ? 95 : 40; img[k + 3] = 255;
  }
  const dot = (px, py, r, g, b, rad = 0) => { const X = Math.round(px / D), Y = Math.round(py / D); for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const x = X + dx, y = Y + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const k = (y * W + x) * 4; img[k] = r; img[k + 1] = g; img[k + 2] = b; } };
  const A = P.A;
  // 보스 방이 없을 때 닿던 자리 가운데 이제 못 닿는 곳 (빨강)
  if (process.env.LOST) {
    const P0 = makePlan(z, { seed: 1, Ft: 528, up: upChunk(z), down: downChunk(z), fe: 1, ze: 0, noBoss: 1 }, P.attempt), A0 = P0.A, got = new Set();
    for (let n = 0; n < A.NN; n++) A.reach[n] && got.add(`${A.nC[n]},${A.nY[n] >> 3}`);
    for (let n = 0; n < A0.NN; n++) A0.reach[n] && !got.has(`${A0.nC[n]},${A0.nY[n] >> 3}`) && dot(A0.nC[n] * 8 + 4, A0.nY[n] - 2, 255, 40, 40, 1);
  }
  for (let n = 0; n < A.NN; n++) A.reach[n] && dot(A.nC[n] * 8 + 4, A.nY[n] - 2, 60, 200, 90);
  const bb = bossBox(P);
  for (let x = bb.x0; x < bb.x1; x += 8) (dot(x, bb.y0, 255, 80, 80), dot(x, bb.y1, 255, 80, 80));
  P.peak && dot(P.peak.x, P.peak.y - 8, 80, 160, 255, 4);
  P.deep && dot(P.deep.x, P.deep.y - 8, 255, 220, 60, 4);
  savePNG(`${out}/map_${id}.png`, W, H, img);
  console.log(id, "peak", JSON.stringify(P.peak), "deep", JSON.stringify(P.deep), "boss", P.boss.x0, P.boss.y, "rep", P.repairs, P.check?.miss);
}
