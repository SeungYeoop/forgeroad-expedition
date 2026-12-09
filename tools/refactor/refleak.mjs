// 엔진 참조(R 등)가 "R.키" 말고 다른 모양으로 쓰이는 곳을 찾는다: 구조 분해 · 다른 이름에 담기 · 함수에 넘기기 · R()
//   node tools/refactor/refleak.mjs        (refkeys로 키 이름을 바꾸기 전후에 빠진 곳이 없는지 본다)
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

const ROOT = process.cwd();
const HOLD = new Set(["R", "R_", "R0", "refs"]);
const main = fs.readFileSync(path.join(ROOT, "src/main.js"), "utf8");
const BIND = new Set(main.match(/^FG\.bind\(\{([^}]*)\}/m)[1].split(",").map((s) => s.trim().split(":")[0].trim()).filter((k) => k.length > 3));
const files = [];
const w = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) w(p); else if (f.name.endsWith(".js")) files.push(p); } };
w(path.join(ROOT, "src/forge"));
for (const f of files) {
  const rel = path.relative(ROOT, f).split(path.sep).join("/");
  const src = fs.readFileSync(f, "utf8");
  if (!/\b(R|R_|R0|refs)\b/.test(src)) continue;
  const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
  const parent = new Map();
  (function v(n, p) {
    if (!n || typeof n.type !== "string") return;
    parent.set(n, p);
    for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => v(x, n)); else if (c && typeof c.type === "string") v(c, n); }
  })(ast, null);
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
  const out = [];
  for (const sc of sm.scopes) for (const vr of sc.variables) {
    if (!HOLD.has(vr.name)) continue;
    // 진짜 엔진 참조만: .키 중 하나라도 bind 키(새 이름)면 참조 그릇으로 본다
    const isRefs = vr.references.some((r) => { const p = parent.get(r.identifier); const m = p?.type === "MemberExpression" && p.object === r.identifier ? p : p?.type === "CallExpression" && p.callee === r.identifier ? parent.get(p) : null; return m?.type === "MemberExpression" && !m.computed && BIND.has(m.property.name); });
    if (!isRefs) continue;
    for (const r of vr.references) {
      const id = r.identifier, p = parent.get(id);
      if (r.isWrite()) continue;
      if (p?.type === "MemberExpression" && p.object === id && !p.computed) continue;
      if (p?.type === "ExportSpecifier") continue;
      // R() → 그 결과의 .키
      if (p?.type === "CallExpression" && p.callee === id) { const pp = parent.get(p); if (pp?.type === "MemberExpression" && pp.object === p && !pp.computed) continue; }
      const line = src.split("\n")[id.loc.start.line - 1].trim();
      out.push(`  ${id.loc.start.line}: ${p?.type} · ${line.slice(0, 150)}`);
    }
  }
  if (out.length) console.log(rel + "\n" + out.join("\n"));
}
