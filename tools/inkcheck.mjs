// 외곽선 검사: 몬스터 장마다 가장자리 반투명 칸 = 0, 가장자리의 진한 선 비율   node tools/inkcheck.mjs [모듈,…]
import fs from "node:fs";
import { renderSheet } from "../src/forge/foes/sheet.js";
import { inkCheck } from "../src/forge/ink.js";
const mods = process.argv[2] ? process.argv[2].split(",") : fs.readdirSync(new URL("../src/forge/foes/", import.meta.url)).filter((f) => /\.js$/.test(f) && !/worker|sheet|core|regions/.test(f)).map((f) => f.slice(0, -3));
let n = 0, semi = 0, edge = 0, ink = 0;
const bad = [];
for (const m of mods) {
  let M; try { M = await import(`../src/forge/foes/${m}.js`); } catch (e) { console.log("skip", m, e.message.slice(0, 80)); continue; }
  for (const [k, spec] of Object.entries(M)) {
    if (!spec?.anims || !spec.fw || !spec.fh) continue;
    let sh; try { sh = renderSheet(spec, k); } catch (e) { bad.push(`${m}.${k} ${e.message.slice(0, 60)}`); continue; }
    let s = 0, ed = 0, i2 = 0;
    for (let f = 0; f < sh.total; f++) {
      const fr = new Uint32Array(sh.fw * sh.fh), ox = (f % sh.cols) * sh.fw, oy = Math.floor(f / sh.cols) * sh.fh;
      for (let y = 0; y < sh.fh; y++) fr.set(sh.buf.subarray((oy + y) * sh.W + ox, (oy + y) * sh.W + ox + sh.fw), y * sh.fw);
      const r = inkCheck(fr, sh.fw, sh.fh);
      (s += r.semi), (ed += r.edge), (i2 += r.ink);
    }
    n++, (semi += s), (edge += ed), (ink += i2);
    (s || i2 / Math.max(1, ed) < 0.6) && bad.push(`${m}.${k} 반투명 ${s} 선 ${Math.round((i2 / Math.max(1, ed)) * 100)}%`);
  }
}
console.log(`몬스터 ${n} · 가장자리 ${edge} · 진한 선 ${((ink / edge) * 100).toFixed(1)}% · 반투명 ${semi}`);
console.log(bad.length, bad.slice(0, 30).join("\n"));
