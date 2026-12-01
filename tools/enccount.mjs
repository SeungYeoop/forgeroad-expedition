// 구역별 무리·적·상자 수(실제 배치): node --import ./tools/json-hook.mjs tools/enccount.mjs [구역…]
import { ZONES, upChunk, downChunk } from "../src/forge/zones.js";
import { BESTIARY } from "../src/forge/bestiary.js";
import * as NG from "../src/forge/natgen.js";
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(BESTIARY);
for (const id of ids) {
  const z = ZONES.find((q) => q.id === id), o = { seed: 1, Ft: 528, up: upChunk(z), down: downChunk(z), fe: 1, ze: 0, biome: "drip", noRepair: true, patterns: z.y === 0 ? z.reg?.patterns : null };
  const t = Date.now();
  try {
    const P = NG.planOf(z, o);
    const E = NG.encounters?.(P, z, 7) ?? null;
    let sp = [], ch = [];
    for (let S = z.c0; S < z.c1; S++) { const c = NG.drawChunk(P, z, S, new Uint8Array(32 * 528), new Array(32), new Array(32), { ...o, arena: false, runSeed: 7, rs: 7 }); sp.push(...c.spawns), ch.push(...c.chests); }
    const by = {}; for (const s of sp) by[s.layer] = (by[s.layer] ?? 0) + 1; const ct = [0, 0, 0, 0]; for (const c of ch) ct[c.tier ?? 0]++;
    console.log(id, "적", sp.length, JSON.stringify(by), "무리", new Set(sp.map((s) => s.camp)).size, "정예지기", sp.filter((s) => s.lead && s.elite > 0).length, "상자", JSON.stringify(ct), Date.now() - t + "ms");
  } catch (e) { console.log(id, "ERR", e.message); }
}
