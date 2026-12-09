// 한 파일 안에서 어디서도 닿지 않는 최상위 선언 찾기 (안 쓰는 것만 쓰는 것까지 줄줄이)
//   node tools/refactor/reach.mjs <파일> [--keep 이름,이름] [--exports]
// 뿌리: 선언이 아닌 최상위 문장 · 부작용이 있을 수 있는 초기값(호출·new) · export(--exports면 export도 뿌리)
import fs from "node:fs";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

const file = process.argv[2];
const keep = new Set((process.argv[process.argv.indexOf("--keep") + 1] ?? "").split(",").filter(Boolean));
const src = fs.readFileSync(file, "utf8");
const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
const mod = sm.globalScope.childScopes[0];

// 최상위 "단위": 함수·클래스 선언 하나, 변수 선언자 하나, 그 밖의 문장 하나
const units = [];
const PURE_CALLS = new Set(["fromEntries", "keys", "values", "entries", "map", "filter", "freeze", "assign", "concat", "flat", "flatMap", "reduce", "slice", "from"]);
const pureInit = (n) => {
  if (!n) return true;
  switch (n.type) {
    case "Literal": case "Identifier": case "ArrowFunctionExpression": case "FunctionExpression": case "ClassExpression": case "TemplateLiteral": return true;
    case "UnaryExpression": return pureInit(n.argument);
    case "BinaryExpression": case "LogicalExpression": return pureInit(n.left) && pureInit(n.right);
    case "ConditionalExpression": return pureInit(n.test) && pureInit(n.consequent) && pureInit(n.alternate);
    case "ArrayExpression": return n.elements.every((e) => !e || (e.type === "SpreadElement" ? pureInit(e.argument) : pureInit(e)));
    case "ObjectExpression": return n.properties.every((p) => p.type === "SpreadElement" ? pureInit(p.argument) : (!p.computed || pureInit(p.key)) && pureInit(p.value));
    case "MemberExpression": return pureInit(n.object) && (!n.computed || pureInit(n.property));
    case "CallExpression": return n.callee.type === "MemberExpression" && !n.callee.computed && PURE_CALLS.has(n.callee.property.name) && pureInit(n.callee.object) && n.arguments.every((a) => pureInit(a.type === "SpreadElement" ? a.argument : a));
    case "NewExpression": return n.callee.type === "Identifier" && /^(Map|Set|Uint8Array|Int16Array|Float32Array|Uint32Array)$/.test(n.callee.name) && n.arguments.every(pureInit);
    default: return false;
  }
};
for (const st of ast.body) {
  const d = st.type === "ExportNamedDeclaration" ? st.declaration : st;
  const exported = st.type === "ExportNamedDeclaration" || st.type === "ExportDefaultDeclaration";
  if (!d) { units.push({ node: st, names: [], root: true }); continue; }
  if (d.type === "FunctionDeclaration" || d.type === "ClassDeclaration") units.push({ node: d, stmt: st, names: [d.id.name], root: exported && process.argv.includes("--exports") });
  else if (d.type === "VariableDeclaration") for (const v of d.declarations) units.push({ node: v, stmt: st, decl: d, names: v.id.type === "Identifier" ? [v.id.name] : [], root: (exported && process.argv.includes("--exports")) || v.id.type !== "Identifier" || !pureInit(v.init) });
  else if (d.type !== "ImportDeclaration") units.push({ node: st, names: [], root: true });
}
const unitOf = (range) => units.find((u) => u.node.range[0] <= range[0] && range[1] <= u.node.range[1]);
const byName = new Map();
for (const u of units) for (const n of u.names) byName.set(n, u);
// 간선: 쓰임 자리를 품은 단위 → 이름의 단위
const edges = new Map(units.map((u) => [u, new Set()]));
for (const v of mod.variables) {
  const target = byName.get(v.name);
  if (!target) continue;
  for (const r of v.references) {
    const from = unitOf(r.identifier.range);
    if (from && from !== target) edges.get(from).add(target);
    // 자기 선언의 초기값 쓰기(const x = …)는 쓰임이 아님
  }
}
const live = new Set();
const go = (u) => { if (live.has(u)) return; live.add(u); for (const t of edges.get(u)) go(t); };
for (const u of units) if (u.root || u.names.some((n) => keep.has(n))) go(u);
const dead = units.filter((u) => !live.has(u));
let lines = 0;
for (const u of dead) {
  const a = u.node.loc.start.line, b = u.node.loc.end.line;
  lines += b - a + 1;
  console.log(`${u.names.join(",")}\t${a}-${b}\t${b - a + 1}줄`);
}
console.error(`닿지 않는 선언 ${dead.length}개 · 약 ${lines}줄 (전체 단위 ${units.length})`);
