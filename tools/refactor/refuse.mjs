// main.js가 FG.bind로 넘기는 이름(R.키)이 어느 모듈에서 어떤 변수 이름으로 쓰이는지 센다
//   node tools/refactor/refuse.mjs
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";
const ROOT = process.cwd();
const main = fs.readFileSync(path.join(ROOT, "src/main.js"), "utf8");
const keys = new Set(main.match(/^FG\.bind\(\{([^}]*)\}/m)[1].split(",").map((s) => s.trim()).filter(Boolean));
const files = [];
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith(".js")) files.push(p); } };
walk(path.join(ROOT, "src/forge"));
const out = {};
for (const f of files) {
  const ast = espree.parse(fs.readFileSync(f, "utf8"), { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
  const seen = {};
  (function v(n) {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "MemberExpression" && !n.computed && n.object.type === "Identifier" && keys.has(n.property.name)) { const k = n.object.name; seen[k] = seen[k] ?? {}; seen[k][n.property.name] = (seen[k][n.property.name] ?? 0) + 1; }
    for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach(v); else if (c && typeof c.type === "string") v(c); }
  })(ast);
  if (Object.keys(seen).length) out[path.relative(ROOT, f).split(path.sep).join("/")] = seen;
}
for (const [f, s] of Object.entries(out)) console.log(f, Object.entries(s).map(([o, ks]) => o + "{" + Object.entries(ks).map(([k, n]) => k + (n > 1 ? "×" + n : "")).join(" ") + "}").join("  "));
