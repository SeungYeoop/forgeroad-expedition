// "// ── 제목" 줄마다 그 뒤 첫 최상위 선언 이름과 줄 수 (나누기 계획 만들 때 씀)
//   node tools/refactor/sections.mjs src/forge/glue.js
import fs from "node:fs";
import * as espree from "espree";
const file = process.argv[2];
const src = fs.readFileSync(file, "utf8");
const lines = src.split("\n");
const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", loc: true });
const firstName = (st) => {
  const d = st.type === "ExportNamedDeclaration" ? st.declaration : st;
  if (!d) return null;
  if (d.id?.name) return d.id.name;
  if (d.type === "VariableDeclaration") return d.declarations[0].id.name ?? null;
  return null;
};
const heads = [];
lines.forEach((l, i) => /^\/\/ ── /.test(l) && heads.push(i + 1));
for (let k = 0; k < heads.length; k++) {
  const h = heads[k], next = heads[k + 1] ?? lines.length + 1;
  const st = ast.body.find((s) => s.loc.start.line > h && s.loc.start.line < next && firstName(s));
  console.log(`${h}\t${next - h}줄\t${st ? firstName(st) : "-"}\t${lines[h - 1].slice(0, 70)}`);
}
