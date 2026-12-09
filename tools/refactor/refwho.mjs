// R.키 (bind 키 이름)로 쓰인 곳마다 그 R이 어디서 선언됐는지 보여 준다 — 엔진 참조가 아닌 R(난수·사각형 등)을 가려내기
//   node tools/refactor/refwho.mjs
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

const ROOT = process.cwd();
const main = fs.readFileSync(path.join(ROOT, "src/main.js"), "utf8");
const BIND = new Set(main.match(/^FG\.bind\(\{([^}]*)\}/m)[1].split(",").map((s) => s.trim().split(":")[0].trim()).filter(Boolean));
const HOLD = new Set(["R", "R_", "R0", "refs"]);
const files = [];
const w = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) w(p); else if (f.name.endsWith(".js")) files.push(p); } };
w(path.join(ROOT, "src/forge"));
for (const f of files) {
  const rel = path.relative(ROOT, f).split(path.sep).join("/");
  const src = fs.readFileSync(f, "utf8");
  const lines = src.split("\n");
  const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
  const parent = new Map();
  (function v(n, p) { if (!n || typeof n.type !== "string") return; parent.set(n, p); for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => v(x, n)); else if (c && typeof c.type === "string") v(c, n); } })(ast, null);
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
  const byVar = new Map();
  for (const sc of sm.scopes) for (const r of sc.references) {
    const id = r.identifier;
    if (!HOLD.has(id.name)) continue;
    let p = parent.get(id), m = null;
    if (p?.type === "MemberExpression" && p.object === id) m = p;
    else if (p?.type === "CallExpression" && p.callee === id) { const pp = parent.get(p); if (pp?.type === "MemberExpression" && pp.object === p) m = pp; }
    if (!m || m.computed || !BIND.has(m.property.name)) continue;
    const vr = r.resolved, key = vr ? vr.name + "@" + (vr.defs[0]?.name.loc.start.line ?? "?") : id.name + "@전역";
    if (!byVar.has(key)) byVar.set(key, { vr, keys: new Map() });
    const e = byVar.get(key);
    e.keys.set(m.property.name, (e.keys.get(m.property.name) ?? 0) + 1);
  }
  for (const [key, { vr, keys }] of byVar) {
    const d = vr?.defs[0];
    const kind = d ? d.type + (d.type === "Parameter" ? "" : "") : "?";
    const at = d ? lines[d.name.loc.start.line - 1].trim().slice(0, 110) : "";
    console.log(`${rel} ${key} [${kind}] ${[...keys].map(([k, n]) => k + "×" + n).join(" ")}\n    ${at}`);
  }
}
