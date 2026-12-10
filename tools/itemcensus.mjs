// 아이템 전수 조사 (2026-12-10 · 계획서 2-0): 종류 · 개수 · 지금 등급 · 그림 출처를 표로
//   node --import ./tools/json-hook.mjs tools/itemcensus.mjs [md]   (md = 마크다운 표)
import * as IT from "../src/forge/items.js";
import * as LT from "../src/forge/loot.js";
import FUSIONS from "../src/forge/fusions.json" with { type: "json" };

const md = process.argv[2] === "md";
const base = Object.values(IT.BASE);
const by = (arr, f) => arr.reduce((m, x) => ((m[f(x)] = (m[f(x)] ?? 0) + 1), m), {});
const loot = Object.values(LT.LOOT);
const fus = FUSIONS;
const rows = [];
const kinds = by(base, (b) => b.kind + (b.id.startsWith("B") ? "(보스 유물)" : ""));
for (const [k, n] of Object.entries(kinds)) rows.push(["기본 아이템", k, n]);
rows.push(["융합 결과(레시피)", "전체", fus.length]);
for (const [k, n] of Object.entries(by(fus, (f) => f.cat ?? "?"))) rows.push(["융합 결과", k, n]);
rows.push(["몬스터 전리품", "전체", loot.filter((l) => !l.pouch).length]);
for (const [k, n] of Object.entries(by(loot.filter((l) => !l.pouch), (l) => l.rar))) rows.push(["몬스터 전리품", k, n]);
rows.push(["골드 주머니", "전체", loot.filter((l) => l.pouch).length]);
rows.push(["지역 재료", "전체", IT.MAT_LIST.length]);
// 전리품 그림 틀(부위) 종류
const shapes = by(loot.filter((l) => !l.pouch), (l) => l.shape ?? l.part ?? "?");
const total = base.length + fus.length + loot.length + IT.MAT_LIST.length;
if (md) {
  console.log("| 묶음 | 종류 | 개수 |\n|---|---|---|");
  for (const r of rows) console.log(`| ${r.join(" | ")} |`);
  console.log(`| **합계(티어 빼고)** | | **${total}** |`);
  console.log(`\n전리품 그림 틀: ${Object.entries(shapes).map(([k, n]) => `${k} ${n}`).join(" · ")}`);
} else {
  for (const r of rows) console.log(r.join("\t"));
  console.log("합계(티어 빼고)\t\t" + total);
  console.log("전리품 그림 틀", JSON.stringify(shapes));
  console.log("예시 전리품", JSON.stringify(loot.slice(0, 2)));
  console.log("예시 융합", JSON.stringify(fus.slice(0, 1)));
  console.log("예시 기본", JSON.stringify(base.slice(0, 1)));
}
