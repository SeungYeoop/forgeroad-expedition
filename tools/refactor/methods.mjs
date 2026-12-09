// 아무 데서도 이름이 안 나오는 클래스 메서드 찾기 (src 전체에서 .이름 · "이름" · 이름: 을 찾아본다)
//   node tools/refactor/methods.mjs src/main.js [src/forge/x.js …]
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";

const ROOT = process.cwd();
const all = [];
const w = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) w(p); else if (/\.(js|mjs)$/.test(f.name)) all.push(p); } };
w(path.join(ROOT, "src"));
w(path.join(ROOT, "tools"));
const text = all.map((f) => fs.readFileSync(f, "utf8")).join("\n");
// 이름이 "정의" 말고 쓰인 횟수
const uses = (name) => {
  const re = new RegExp(`(\\.${name}\\b|["'\`]${name}["'\`]|\\b${name}\\s*:|\\[\\s*["']${name})`, "g");
  return (text.match(re) ?? []).length;
};
const LIFE = new Set(["constructor", "create", "update", "preload", "init", "render", "build", "destroy", "close", "toString"]);
let total = 0;
for (const file of process.argv.slice(2)) {
  const src = fs.readFileSync(file, "utf8");
  const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
  const out = [];
  (function v(n, cls) {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "ClassDeclaration" || n.type === "ClassExpression") cls = n.id?.name ?? "?";
    if (n.type === "MethodDefinition" && !n.computed && n.key.type === "Identifier" && !LIFE.has(n.key.name) && !n.static) {
      const nm = n.key.name;
      if (uses(nm) === 0) { const l = n.loc.end.line - n.loc.start.line + 1; out.push(`${cls}.${nm} ${n.loc.start.line} (${l}줄)`); total += l; }
    }
    for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => v(x, cls)); else if (c && typeof c.type === "string") v(c, cls); }
  })(ast, null);
  console.log(`■ ${path.relative(ROOT, file)} — ${out.length}개`);
  for (const o of out) console.log("  " + o);
}
console.log(`합계 ${total}줄`);
