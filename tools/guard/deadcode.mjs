// 안 쓰는 코드 찾기: 어디서도 안 불리는 파일 · 아무도 안 가져가는 export
//   node tools/guard/deadcode.mjs [--tools]   (--tools: tools/ 스크립트가 쓰는 것도 "쓰임"으로 친다)
// 진입점: index.html(main.js) · terrain-lab · sound-lab + new Worker(new URL(...)) · import()
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as espree from "espree";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const withTools = process.argv.includes("--tools");
const files = [];
const walk = (d, ext) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p, ext); else if (ext.test(f.name)) files.push(p); } };
walk(path.join(ROOT, "src"), /\.js$/);
const toolFiles = [];
if (withTools) { const t = []; for (const f of fs.readdirSync(path.join(ROOT, "tools"), { withFileTypes: true })) if (f.isFile() && /\.mjs$/.test(f.name)) t.push(path.join(ROOT, "tools", f.name)); toolFiles.push(...t); }
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, "/");
const resolve = (from, spec) => { if (!spec.startsWith(".")) return null; let p = path.resolve(path.dirname(from), spec); if (!fs.existsSync(p) && fs.existsSync(p + ".js")) p += ".js"; return fs.existsSync(p) ? p : null; };

const MOD = new Map(); // file → { exports:Set, imports:[{file, names:Set|"*"}], ns:Map(local → file) }
function scan(file) {
  const src = fs.readFileSync(file, "utf8");
  let ast;
  try { ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true }); } catch (e) { console.log("parse fail", rel(file), e.message); return; }
  const M = { exports: new Set(), deps: [], used: new Map(), nsLocals: new Map() };
  MOD.set(file, M);
  const use = (f, name) => { if (!f) return; if (!M.used.has(f)) M.used.set(f, new Set()); M.used.get(f).add(name); };
  for (const n of ast.body) {
    if (n.type === "ImportDeclaration") {
      const f = resolve(file, n.source.value);
      if (f) M.deps.push(f);
      for (const s of n.specifiers) {
        if (s.type === "ImportSpecifier") use(f, s.imported.name);
        else if (s.type === "ImportDefaultSpecifier") use(f, "default");
        else if (s.type === "ImportNamespaceSpecifier") M.nsLocals.set(s.local.name, f);
      }
    } else if (n.type === "ExportNamedDeclaration") {
      if (n.source) { const f = resolve(file, n.source.value); f && M.deps.push(f); for (const s of n.specifiers) use(f, s.local.name), M.exports.add(s.exported.name); }
      else if (n.declaration) {
        const d = n.declaration;
        if (d.declarations) for (const v of d.declarations) { if (v.id.type === "Identifier") M.exports.add(v.id.name); else for (const p of v.id.properties ?? v.id.elements ?? []) p && M.exports.add((p.value ?? p).name); }
        else if (d.id) M.exports.add(d.id.name);
      } else for (const s of n.specifiers) M.exports.add(s.exported.name);
    } else if (n.type === "ExportDefaultDeclaration") M.exports.add("default");
    else if (n.type === "ExportAllDeclaration") { const f = resolve(file, n.source.value); f && (M.deps.push(f), use(f, "*")); }
  }
  // 몸통 훑기: 이름공간 사용(NS.x / NS 통째) · new URL("./x.js") · import("./x.js")
  const visit = (node, parent) => {
    if (!node || typeof node.type !== "string") return;
    if (node.type === "MemberExpression" && node.object.type === "Identifier" && M.nsLocals.has(node.object.name)) {
      const f = M.nsLocals.get(node.object.name);
      if (!node.computed) use(f, node.property.name); else use(f, "*");
      return visit(node.property, node);
    }
    if (node.type === "Identifier" && M.nsLocals.has(node.name) && !(parent && parent.type === "ImportNamespaceSpecifier")) use(M.nsLocals.get(node.name), "*");
    if (node.type === "NewExpression" && node.callee.name === "URL" && node.arguments[0]?.type === "Literal" && /\.js$/.test(node.arguments[0].value)) { const f = resolve(file, node.arguments[0].value); f && (M.deps.push(f), use(f, "*")); }
    if (node.type === "ImportExpression" && node.source.type === "Literal") { const f = resolve(file, node.source.value); f && (M.deps.push(f), use(f, "*")); }
    for (const k of Object.keys(node)) {
      if (k === "parent" || k === "range") continue;
      const v = node[k];
      if (Array.isArray(v)) for (const c of v) visit(c, node);
      else if (v && typeof v.type === "string") visit(v, node);
    }
  };
  visit(ast, null);
}
for (const f of [...files, ...toolFiles]) scan(f);

// 닿는 파일
const entries = ["src/main.js", "src/forge/terrlab.js", "src/forge/soundlab.js"].map((p) => path.join(ROOT, p));
const reach = new Set();
const go = (f) => { if (reach.has(f) || !MOD.has(f)) return; reach.add(f); for (const d of MOD.get(f).deps) go(d); };
entries.forEach(go);
const toolReach = new Set();
if (withTools) { const g = (f) => { if (toolReach.has(f) || !MOD.has(f)) return; toolReach.add(f); for (const d of MOD.get(f).deps) g(d); }; toolFiles.forEach(g); }

const unreached = files.filter((f) => !reach.has(f));
console.log(`\n■ 게임에서 안 닿는 파일 ${unreached.length}`);
for (const f of unreached) console.log("  " + rel(f) + (toolReach.has(f) ? "   (tools가 씀)" : "") + "  " + fs.readFileSync(f, "utf8").split("\n").length + "줄");

// 아무도 안 가져가는 export (게임 쪽 파일만, 사용처는 게임 파일 기준 · --tools면 tools 포함)
const usedBy = new Map();
for (const [file, M] of MOD) {
  if (!reach.has(file) && !(withTools && toolReach.has(file))) continue;
  for (const [f, names] of M.used) { if (!usedBy.has(f)) usedBy.set(f, new Set()); for (const n of names) usedBy.get(f).add(n); }
}
let total = 0;
const rows = [];
for (const f of files) {
  if (!reach.has(f)) continue;
  const U = usedBy.get(f) ?? new Set();
  if (U.has("*")) continue;
  const dead = [...MOD.get(f).exports].filter((e) => !U.has(e));
  if (dead.length) rows.push([rel(f), dead]), (total += dead.length);
}
console.log(`\n■ 아무도 안 가져가는 export ${total} (파일 ${rows.length})`);
for (const [f, d] of rows) console.log("  " + f + ": " + d.join(" "));
