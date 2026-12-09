// 클래스 메서드 지우기 (바로 위 붙은 주석 포함)
//   node tools/refactor/rmmethods.mjs <파일> 클래스.메서드 [클래스.메서드 …]
import fs from "node:fs";
import * as espree from "espree";
const [file, ...targets] = process.argv.slice(2);
let src = fs.readFileSync(file, "utf8");
const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true, comment: true });
const want = new Set(targets);
const cuts = [];
(function v(n, cls) {
  if (!n || typeof n.type !== "string") return;
  if (n.type === "ClassDeclaration" || n.type === "ClassExpression") cls = n.id?.name ?? "?";
  if (n.type === "MethodDefinition" && !n.computed && want.has(`${cls}.${n.key.name}`)) {
    want.delete(`${cls}.${n.key.name}`);
    let s = n.range[0];
    for (;;) {
      const c = ast.comments.filter((c) => c.range[1] <= s).at(-1);
      if (!c || !/^[ \t]*\r?\n?[ \t]*$/.test(src.slice(c.range[1], s))) break;
      const ls = src.lastIndexOf("\n", c.range[0] - 1) + 1;
      if (src.slice(ls, c.range[0]).trim()) break;
      s = ls;
    }
    s = src.lastIndexOf("\n", s - 1) + 1;
    let e = n.range[1];
    if (src[e] === "\n") e++;
    cuts.push([s, e]);
  }
  for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => v(x, cls)); else if (c && typeof c.type === "string") v(c, cls); }
})(ast, null);
if (want.size) { console.log("못 찾음:", [...want].join(" ")); process.exit(1); }
cuts.sort((a, b) => b[0] - a[0]);
for (const [a, b] of cuts) src = src.slice(0, a) + src.slice(b);
fs.writeFileSync(file, src);
console.log(`메서드 ${cuts.length}개 지움`);
