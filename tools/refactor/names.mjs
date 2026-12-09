// main.js 같은 파일의 모듈 최상위 이름 목록: 이름 · 줄 · 종류 · 쓰인 횟수 · 첫 줄 모양
//   node tools/refactor/names.mjs src/main.js [최소길이 이하만=3]
import fs from "node:fs";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";
const file = process.argv[2], maxLen = +(process.argv[3] ?? 3);
const src = fs.readFileSync(file, "utf8");
const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
const mod = sm.globalScope.childScopes[0];
const lines = src.split("\n");
const rows = [];
for (const v of mod.variables) {
  const d = v.defs[0];
  if (!d || d.type === "ImportBinding") continue;
  if (v.name.length > maxLen) continue;
  const ln = d.name.loc.start.line;
  rows.push([v.name, ln, d.type === "Variable" ? d.parent.kind : d.type, v.references.length, lines[ln - 1].trim().slice(0, 110)]);
}
rows.sort((a, b) => a[1] - b[1]);
for (const r of rows) console.log(r.join("\t"));
console.error(rows.length, "names");
