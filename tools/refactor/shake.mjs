// 프로젝트 전체 "안 쓰는 코드" 찾기 (트리 셰이킹처럼): 진입점에서 닿지 않는 최상위 선언 · export
//   node tools/refactor/shake.mjs [--json out.json]
// 진입점: src/main.js · terrlab.js · soundlab.js · tools/에 남은 .mjs (개발 도구도 쓰는 것으로 친다)
// window.__X = 이름공간 은 "통째로 씀"으로 치지 않는다 (디버그 손잡이). 대신 tools 안 문자열의 __FG.이름 은 쓰임으로 친다.
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

const ROOT = process.cwd();
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const list = (d, re, deep = true) => { const o = []; const w = (x) => { for (const f of fs.readdirSync(x, { withFileTypes: true })) { const p = path.join(x, f.name); if (f.isDirectory()) { if (deep && !/node_modules|guard|refactor/.test(p)) w(p); } else if (re.test(f.name)) o.push(p); } }; w(d); return o; };
const SRC = list(path.join(ROOT, "src"), /\.js$/);
const TOOLS = list(path.join(ROOT, "tools"), /\.(mjs|js)$/, true);
const resolve = (from, spec) => { if (!spec.startsWith(".")) return null; let p = path.resolve(path.dirname(from), spec); if (!fs.existsSync(p) && fs.existsSync(p + ".js")) p += ".js"; return fs.existsSync(p) && /\.(m?js)$/.test(p) ? p : null; };

const PURE_CALLS = new Set(["fromEntries", "keys", "values", "entries", "map", "filter", "freeze", "assign", "concat", "flat", "flatMap", "reduce", "slice", "from", "fill", "join", "split"]);
const pure = (n) => {
  if (!n) return true;
  switch (n.type) {
    case "Literal": case "Identifier": case "ArrowFunctionExpression": case "FunctionExpression": case "ClassExpression": case "ThisExpression": return true;
    case "TemplateLiteral": return n.expressions.every(pure);
    case "UnaryExpression": return n.operator !== "delete" && pure(n.argument);
    case "BinaryExpression": case "LogicalExpression": return pure(n.left) && pure(n.right);
    case "ConditionalExpression": return pure(n.test) && pure(n.consequent) && pure(n.alternate);
    case "ArrayExpression": return n.elements.every((e) => !e || pure(e.type === "SpreadElement" ? e.argument : e));
    case "ObjectExpression": return n.properties.every((p) => (p.type === "SpreadElement" ? pure(p.argument) : (!p.computed || pure(p.key)) && pure(p.value)));
    case "MemberExpression": return pure(n.object) && (!n.computed || pure(n.property));
    case "CallExpression": return n.callee.type === "MemberExpression" && !n.callee.computed && PURE_CALLS.has(n.callee.property.name) && pure(n.callee.object) && n.arguments.every((a) => pure(a.type === "SpreadElement" ? a.argument : a));
    case "NewExpression": return n.callee.type === "Identifier" && /^(Map|Set|WeakMap|WeakSet|Uint8Array|Uint16Array|Int8Array|Int16Array|Int32Array|Float32Array|Float64Array|Uint32Array|Array)$/.test(n.callee.name) && n.arguments.every(pure);
    default: return false;
  }
};

const MODS = new Map();
function load(file, isTool) {
  const src = fs.readFileSync(file, "utf8");
  let ast;
  try { ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true, comment: true }); } catch (e) { if (!isTool) console.error("parse fail", rel(file), e.message); return; }
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
  const mod = sm.globalScope.childScopes[0];
  const M = { file, src, ast, isTool, units: [], byName: new Map(), exports: new Map(), imports: new Map(), ns: new Map(), deps: new Set(), reexportAll: [], wholesale: new Set(), mod };
  for (const st of ast.body) {
    if (st.type === "ImportDeclaration") {
      const f = resolve(file, st.source.value);
      if (f) M.deps.add(f);
      for (const s of st.specifiers) {
        if (s.type === "ImportSpecifier") M.imports.set(s.local.name, [f, s.imported.name]);
        else if (s.type === "ImportDefaultSpecifier") M.imports.set(s.local.name, [f, "default"]);
        else M.ns.set(s.local.name, f);
      }
      continue;
    }
    if (st.type === "ExportAllDeclaration") { const f = resolve(file, st.source.value); f && (M.deps.add(f), M.reexportAll.push(f)); continue; }
    const d = st.type === "ExportNamedDeclaration" || st.type === "ExportDefaultDeclaration" ? st.declaration : st;
    if (st.type === "ExportNamedDeclaration" && !st.declaration) {
      const f = st.source && resolve(file, st.source.value);
      const u = { M, node: st, stmt: st, names: [], root: false, reexport: true };
      M.units.push(u);
      for (const s of st.specifiers) {
        if (f) { M.deps.add(f); M.exports.set(s.exported.name, { fwd: [f, s.local.name] }); }
        else M.exports.set(s.exported.name, { local: s.local.name });
      }
      continue;
    }
    if (d && (d.type === "FunctionDeclaration" || d.type === "ClassDeclaration") && d.id) {
      const u = { M, node: st === d ? d : st, stmt: st, names: [d.id.name], root: false };
      M.units.push(u); M.byName.set(d.id.name, u);
      if (st !== d) M.exports.set(st.type === "ExportDefaultDeclaration" ? "default" : d.id.name, { unit: u });
    } else if (d && d.type === "VariableDeclaration") {
      for (const v of d.declarations) {
        const names = [];
        const collect = (p) => { if (!p) return; if (p.type === "Identifier") names.push(p.name); else if (p.type === "ObjectPattern") p.properties.forEach((q) => collect(q.value ?? q.argument)); else if (p.type === "ArrayPattern") p.elements.forEach(collect); else if (p.type === "AssignmentPattern") collect(p.left); else if (p.type === "RestElement") collect(p.argument); };
        collect(v.id);
        const u = { M, node: v, stmt: st, decl: d, names, root: v.id.type !== "Identifier" || !pure(v.init) };
        M.units.push(u);
        for (const n of names) { M.byName.set(n, u); if (st !== d) M.exports.set(n, { unit: u }); }
      }
    } else {
      M.units.push({ M, node: st, stmt: st, names: [], root: true });
      if (st.type === "ExportDefaultDeclaration") M.exports.set("default", { unit: M.units.at(-1) });
    }
  }
  // 몸통: new URL("./x.js") · import("./x") → 그 모듈 통째로
  (function v(n, p) {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "NewExpression" && n.callee.name === "URL" && n.arguments[0]?.type === "Literal" && /\.m?js$/.test(n.arguments[0].value)) { const f = resolve(file, n.arguments[0].value); f && (M.deps.add(f), M.wholesale.add(f)); }
    if (n.type === "ImportExpression" && n.source.type === "Literal") { const f = resolve(file, n.source.value); f && (M.deps.add(f), M.wholesale.add(f)); }
    for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => v(x, n)); else if (c && typeof c.type === "string") v(c, n); }
  })(ast, null);
  MODS.set(file, M);
}
for (const f of SRC) load(f, false);
for (const f of TOOLS) load(f, true);

const unitAt = (M, range) => M.units.find((u) => u.node.range[0] <= range[0] && range[1] <= u.node.range[1]);
// 이름공간 쓰임: 이름 접근 → 그 export, 통째 → 전부 (window.__X = NS 대입은 뺌)
const nsUses = new Map(); // M → [[unitFrom, file, name|"*"]]
function edgesOf(M) {
  const out = []; // [fromUnit, kind, payload]
  const parent = new Map();
  (function link(n, p) { if (!n || typeof n.type !== "string") return; parent.set(n, p); for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => link(x, n)); else if (c && typeof c.type === "string") link(c, n); } })(M.ast, null);
  for (const v of M.mod.variables) {
    const target = M.byName.get(v.name);
    const imp = M.imports.get(v.name);
    const nsf = M.ns.get(v.name);
    for (const r of v.references) {
      const from = unitAt(M, r.identifier.range);
      if (!from) continue;
      if (target && from !== target) out.push([from, "local", target]);
      if (imp) out.push([from, "import", imp]);
      if (nsf) {
        const p = parent.get(r.identifier);
        if (p && p.type === "MemberExpression" && p.object === r.identifier && !p.computed) out.push([from, "import", [nsf, p.property.name]]);
        else if (p && p.type === "AssignmentExpression" && p.right === r.identifier && p.left.type === "MemberExpression" && /^__/.test(p.left.property?.name ?? "")) {}
        else out.push([from, "import", [nsf, "*"]]);
      }
    }
  }
  // export { a as b } 는 지역 이름 a의 단위로
  for (const [name, e] of M.exports) if (e.local) e.unit = M.byName.get(e.local) ?? (M.imports.has(e.local) ? { importFwd: M.imports.get(e.local) } : null);
  return out;
}
const EDGES = new Map();
for (const M of MODS.values()) EDGES.set(M, edgesOf(M));
const byUnit = new Map();
for (const [M, es] of EDGES) for (const [from, kind, p] of es) { if (!byUnit.has(from)) byUnit.set(from, []); byUnit.get(from).push([kind, p]); }

// tools 안 문자열에서 __FG.이름 · __FG["이름"] 은 glue export 쓰임
const glue = path.join(ROOT, "src/forge/glue.js");
const strUses = new Set();
for (const f of [...TOOLS, ...list(path.join(ROOT, "tools"), /\.js$/)]) for (const m of fs.readFileSync(f, "utf8").matchAll(/__FG\.([A-Za-z_$][\w$]*)/g)) strUses.add(m[1]);

const liveU = new Set(), liveM = new Set(), allExp = new Set();
const queue = [];
const markU = (u) => { if (!u || liveU.has(u)) return; liveU.add(u); queue.push(u); };
const markExport = (file, name) => {
  const M = MODS.get(file);
  if (!M) return;
  markM(file);
  if (name === "*") { if (allExp.has(file)) return; allExp.add(file); for (const n of M.exports.keys()) markExport(file, n); for (const f of M.reexportAll) markExport(f, "*"); return; }
  const e = M.exports.get(name);
  if (!e) { for (const f of M.reexportAll) markExport(f, name); return; }
  if (e.fwd) return markExport(e.fwd[0], e.fwd[1]);
  if (e.local && M.ns.has(e.local)) return markExport(M.ns.get(e.local), "*");
  if (e.unit?.importFwd) return markExport(e.unit.importFwd[0], e.unit.importFwd[1]);
  markU(e.unit);
};
function markM(file) {
  if (liveM.has(file)) return;
  liveM.add(file);
  const M = MODS.get(file);
  if (!M) return;
  for (const u of M.units) if (u.root) markU(u);
  for (const d of M.deps) markM(d);
  for (const f of M.wholesale) markExport(f, "*");
  // export { a, b } · export { a } from "./x" 문장은 살아 있는 모듈에선 지우지 않으므로, 가리키는 것도 산 것으로 (지우면 import가 깨짐)
  for (const u of M.units) if (u.reexport) RE_ROOTS.push([file, u]);
}
const RE_ROOTS = [];
function markReexports() {
  while (RE_ROOTS.length) {
    const [file, u] = RE_ROOTS.pop();
    const M = MODS.get(file);
    for (const s of u.node.specifiers) {
      const e = M.exports.get(s.exported.name);
      if (e?.fwd) markExport(e.fwd[0], e.fwd[1]);
      else if (e?.local) {
        if (M.ns.has(e.local)) markExport(M.ns.get(e.local), "*");
        else if (M.imports.has(e.local)) { const [f, n] = M.imports.get(e.local); f && markExport(f, n); }
        else markU(M.byName.get(e.local));
      }
    }
  }
}
const entries = ["src/main.js", "src/forge/terrlab.js", "src/forge/soundlab.js"].map((p) => path.join(ROOT, p)).concat(TOOLS);
for (const e of entries) markM(e);
for (const n of strUses) markExport(glue, n);
while (queue.length || RE_ROOTS.length) {
  markReexports();
  const u = queue.pop();
  if (!u) continue;
  for (const [kind, p] of byUnit.get(u) ?? []) {
    if (kind === "local") markU(p);
    else if (kind === "import" && p[0]) markExport(p[0], p[1]);
  }
}
// 결과: 게임 소스 파일만
const report = [];
let total = 0;
for (const f of SRC) {
  const M = MODS.get(f);
  if (!M) continue;
  if (!liveM.has(f)) { const n = M.src.split("\n").length; report.push({ file: rel(f), whole: true, lines: n }); total += n; continue; }
  const dead = M.units.filter((u) => !liveU.has(u) && !u.reexport && u.names.length);
  if (!dead.length) continue;
  const items = dead.map((u) => ({ names: u.names, a: u.node.loc.start.line, b: u.node.loc.end.line }));
  const n = items.reduce((s, x) => s + x.b - x.a + 1, 0);
  total += n;
  report.push({ file: rel(f), lines: n, items });
}
report.sort((a, b) => b.lines - a.lines);
for (const r of report) console.log(`${String(r.lines).padStart(5)}  ${r.file}${r.whole ? "  (파일 통째)" : "  " + r.items.map((i) => i.names.join(",")).join(" ").slice(0, 160)}`);
console.log(`\n합계 약 ${total}줄 · 파일 ${report.length}`);
const j = process.argv.indexOf("--json");
if (j > 0) fs.writeFileSync(process.argv[j + 1], JSON.stringify(report, null, 1));
