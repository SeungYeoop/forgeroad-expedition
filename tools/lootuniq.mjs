// 전리품 아이콘 검사: 모든 전리품에 그림이 있는지 · 같은 그림을 쓰는 것이 없는지 · 너무 비슷한 쌍
//   node --import ./tools/json-hook.mjs tools/lootuniq.mjs
const root = new URL("../src/forge/", import.meta.url).href;
const { LOOT } = await import(root + "loot.js");
const { drawLoot, partOf } = await import(root + "icons/lootart.js");
const miss = [], seen = new Map(), dup = [];
let n = 0, near = 0;
const arts = [];
for (const [lid, L] of Object.entries(LOOT)) {
  if (L.pouch) continue;
  n++;
  if (!partOf(L.name)) { miss.push(L.name); continue; }
  const d = drawLoot(L), k = Buffer.from(new Int32Array(d).buffer).toString("base64");
  seen.has(k) ? dup.push(L.name + " = " + seen.get(k)) : seen.set(k, L.name);
  arts.push([L.name, partOf(L.name)[0], d]);
}
// 같은 부위끼리 칸 차이가 20칸 미만이면 "너무 비슷"
const by = {};
for (const a of arts) (by[a[1]] ??= []).push(a);
const close = [];
for (const list of Object.values(by)) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
  let df = 0;
  const A = list[i][2], B = list[j][2];
  for (let p = 0; p < A.length; p++) { const a = A[p], b = B[p]; if ((a < 0) !== (b < 0)) df++; else if (a >= 0) { const e = Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255)); e > 40 && df++; } }
  df < 20 && (near++, close.length < 15 && close.push(`${list[i][0]} ~ ${list[j][0]} (${df})`));
}
console.log(JSON.stringify({ loot: n, missing: miss.length, dup: dup.length, near }, null, 0));
miss.length && console.log("missing:", miss.slice(0, 20).join(" / "));
dup.length && console.log("dup:", dup.slice(0, 20).join(" / "));
close.length && console.log("near:", close.join(" / "));
