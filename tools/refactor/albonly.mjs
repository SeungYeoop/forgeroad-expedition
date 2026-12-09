// 언제나 alb=1인 창의 옛 build 본문(알비온식 이전)을 지운다: build() { if (this.alb) return this.albBuild(); …옛 그리기… } → build() { return this.albBuild(); }
//   node tools/refactor/albonly.mjs <파일> [--dry]
import fs from "node:fs";
import * as espree from "espree";

const file = process.argv[2], dry = process.argv.includes("--dry");
const src = fs.readFileSync(file, "utf8");
const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
const edits = [];
(function v(n) {
  if (!n || typeof n.type !== "string") return;
  if (n.type === "MethodDefinition" && n.key.name === "build") {
    const b = n.value.body.body, s0 = b[0];
    const t = s0 && src.slice(s0.range[0], s0.range[1]);
    if (t === "if (this.alb) return this.albBuild();" && b.length > 1) edits.push([n.value.body.range[0], n.value.body.range[1], n.loc.start.line, b.length]);
  }
  for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach(v); else if (c && typeof c.type === "string") v(c); }
})(ast);
let out = src;
for (const [a, b, line, n] of edits.sort((x, y) => y[0] - x[0])) {
  console.log(`${line}줄 build: 문장 ${n}개 → albBuild만 (${src.slice(a, b).split("\n").length}줄 지움)`);
  out = out.slice(0, a) + "{\n      return this.albBuild();\n    }" + out.slice(b);
}
dry || fs.writeFileSync(file, out);
