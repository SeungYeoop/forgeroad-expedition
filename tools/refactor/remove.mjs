// shake.mjs가 찾은 안 쓰는 선언을 실제로 지운다 (바로 위 붙은 주석 포함) + 안 쓰게 된 import 정리
//   node tools/refactor/shake.mjs --json shots/guard/shake.json && node tools/refactor/remove.mjs shots/guard/shake.json [--only 파일,…] [--skip 파일,…]
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

const ROOT = process.cwd();
const report = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1].split(",") : null);
const only = arg("--only"), skip = arg("--skip") ?? [];
const parse = (src) => espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true, comment: true });

// 문장 앞 주석·빈칸까지 넓히기: 바로 위에 빈 줄 없이 붙은 주석 줄들
function widen(src, ast, a, b) {
  let s = a;
  for (;;) {
    const c = ast.comments.filter((c) => c.range[1] <= s).at(-1);
    if (!c) break;
    const gap = src.slice(c.range[1], s);
    if (!/^[ \t]*\r?\n?[ \t]*$/.test(gap)) break;
    // 주석이 줄 첫머리에서 시작해야 (코드 뒤 꼬리 주석은 남김)
    const lineStart = src.lastIndexOf("\n", c.range[0] - 1) + 1;
    if (src.slice(lineStart, c.range[0]).trim()) break;
    s = lineStart;
  }
  const ls = src.lastIndexOf("\n", s - 1) + 1;
  if (!src.slice(ls, s).trim()) s = ls;
  let e = b;
  const tail = src.slice(b).match(/^[ \t]*;?[ \t]*(\/\/[^\n]*)?\r?\n/);
  if (tail) e = b + tail[0].length;
  return [s, e];
}

function removeFrom(file, deadNames) {
  let src = fs.readFileSync(file, "utf8");
  const ast = parse(src);
  const cuts = [];
  for (const st of ast.body) {
    const d = st.type === "ExportNamedDeclaration" || st.type === "ExportDefaultDeclaration" ? st.declaration : st;
    if (st.type === "ExportNamedDeclaration" && !st.declaration && !st.source) {
      const keep = st.specifiers.filter((s) => !deadNames.has(s.local.name));
      if (keep.length === st.specifiers.length) continue;
      if (!keep.length) cuts.push(widen(src, ast, st.range[0], st.range[1]));
      else cuts.push([st.range[0], st.range[1], "export { " + keep.map((s) => (s.local.name === s.exported.name ? s.local.name : `${s.local.name} as ${s.exported.name}`)).join(", ") + " };"]);
      continue;
    }
    if (!d) continue;
    if ((d.type === "FunctionDeclaration" || d.type === "ClassDeclaration") && d.id && deadNames.has(d.id.name)) cuts.push(widen(src, ast, st.range[0], st.range[1]));
    else if (d.type === "VariableDeclaration") {
      const names = (v) => { const o = []; const c = (p) => { if (!p) return; if (p.type === "Identifier") o.push(p.name); else if (p.type === "ObjectPattern") p.properties.forEach((q) => c(q.value ?? q.argument)); else if (p.type === "ArrayPattern") p.elements.forEach(c); else if (p.type === "AssignmentPattern") c(p.left); else if (p.type === "RestElement") c(p.argument); }; c(v.id); return o; };
      const dead = d.declarations.map((v) => names(v).length > 0 && names(v).every((n) => deadNames.has(n)));
      if (dead.every(Boolean)) { cuts.push(widen(src, ast, st.range[0], st.range[1])); continue; }
      const D = d.declarations;
      for (let i = 0; i < D.length; i++) {
        if (!dead[i]) continue;
        // 앞쪽이 남는 선언자면 "이전 끝 → 이 끝", 아니면 "이 시작 → 다음 시작"
        let j = i;
        while (j + 1 < D.length && dead[j + 1]) j++;
        if (j + 1 < D.length) cuts.push([D[i].range[0], D[j + 1].range[0]]);
        else {
          let k = i - 1;
          cuts.push([D[k].range[1], D[j].range[1]]);
        }
        i = j;
      }
    }
  }
  cuts.sort((a, b) => b[0] - a[0]);
  for (const [a, b, t = ""] of cuts) src = src.slice(0, a) + t + src.slice(b);
  return src;
}

// 안 쓰게 된 import 이름 빼기 (부작용 import는 그대로 · 이름이 다 빠지면 줄을 지움)
function pruneImports(src, file) {
  const ast = parse(src);
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
  const mod = sm.globalScope.childScopes[0];
  const unused = new Set(mod.variables.filter((v) => v.defs[0]?.type === "ImportBinding" && v.references.length === 0).map((v) => v.name));
  const cuts = [];
  for (const st of ast.body) {
    if (st.type !== "ImportDeclaration" || !st.specifiers.length) continue;
    const keep = st.specifiers.filter((s) => !unused.has(s.local.name));
    if (keep.length === st.specifiers.length) continue;
    if (!keep.length) {
      // 가져오던 모듈에 최상위 부작용(식 문장·반복·조건)이 있으면 "import '…';"로 남긴다
      const tgt = path.resolve(path.dirname(file), st.source.value);
      let side = true;
      try { side = parse(fs.readFileSync(fs.existsSync(tgt) ? tgt : tgt + ".js", "utf8")).body.some((n) => !/^(Import|Export(Named|All|Default)|Function|Class|Variable)Declaration$/.test(n.type)); } catch {}
      if (side) cuts.push([st.range[0], st.range[1], `import ${src.slice(st.source.range[0], st.source.range[1])};`]);
      else cuts.push(widen(src, ast, st.range[0], st.range[1]));
      continue;
    }
    const def = keep.find((s) => s.type === "ImportDefaultSpecifier"), ns = keep.find((s) => s.type === "ImportNamespaceSpecifier");
    const named = keep.filter((s) => s.type === "ImportSpecifier").map((s) => (s.imported.name === s.local.name ? s.local.name : `${s.imported.name} as ${s.local.name}`));
    const parts = [def?.local.name, ns && `* as ${ns.local.name}`, named.length && `{ ${named.join(", ")} }`].filter(Boolean);
    cuts.push([st.range[0], st.range[1], `import ${parts.join(", ")} from ${src.slice(st.source.range[0], st.source.range[1])};`]);
  }
  cuts.sort((a, b) => b[0] - a[0]);
  for (const [a, b, t = ""] of cuts) src = src.slice(0, a) + t + src.slice(b);
  return src;
}

let nFiles = 0, nDel = 0, before = 0, after = 0;
for (const r of report) {
  if (only && !only.includes(r.file)) continue;
  if (skip.includes(r.file)) continue;
  const file = path.join(ROOT, r.file);
  const old = fs.readFileSync(file, "utf8");
  before += old.split("\n").length;
  if (r.whole) { fs.unlinkSync(file); nFiles++; console.log("지움(파일)", r.file); continue; }
  const dead = new Set(r.items.flatMap((i) => i.names));
  let src = removeFrom(file, dead);
  src = src.replace(/\n{3,}/g, "\n\n");
  fs.writeFileSync(file, src);
  after += src.split("\n").length;
  nDel += dead.size;
}
// 모든 소스에서 안 쓰게 된 import 정리 (몇 번 반복)
const all = [];
const w = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) w(p); else if (f.name.endsWith(".js")) all.push(p); } };
w(path.join(ROOT, "src"));
let pruned = 0;
for (const f of all) { const s = fs.readFileSync(f, "utf8"); const t = pruneImports(s, f); if (t !== s) fs.writeFileSync(f, t), pruned++; }
console.log(`선언 ${nDel}개 지움 · 파일 ${nFiles}개 지움 · import 정리 ${pruned}파일`);
