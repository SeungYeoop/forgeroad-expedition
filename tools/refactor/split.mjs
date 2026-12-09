// 큰 파일을 여러 모듈로 나눈다 (최상위 선언 단위로 옮기고 import/export를 자동으로 붙임)
//   node tools/refactor/split.mjs <파일> <계획.json> [--dry]
//   계획: { "dir": "src/engine", "parts": [ { "file": "consts.js", "from": 18, "to": 53, "head": "한 줄 설명" }, … ] }
//     from/to = 원래 파일의 줄 범위(그 안에서 시작하는 최상위 문장이 그 파일로 감). 남은 문장은 원래 파일에 남는다.
// 검사: ① let 변수에 다른 모듈이 값을 넣으면 멈춤 ② 초기화 때 바로 쓰는 이름(초기값·extends·최상위 실행)이
//       순환 import 안에서 먼저 평가되지 않을 수 있으면 멈춤
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

const [file, planFile] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const dry = process.argv.includes("--dry");
const plan = JSON.parse(fs.readFileSync(planFile, "utf8"));
const src = fs.readFileSync(file, "utf8");
const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true, comment: true });
const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
const mod = sm.globalScope.childScopes[0];
const ROOT = process.cwd();
const srcDir = path.dirname(path.resolve(file));
const outDir = path.resolve(plan.dir);

// 문장 → 조각: 앞 문장 끝부터 (사이 주석·빈 줄 모두 이 문장 몫)
const prevEnd = new Map();
ast.body.forEach((st, i) => prevEnd.set(st, i ? ast.body[i - 1].range[1] : 0));
const SKIP_CH = new Set([10, 13, 59]); // 줄바꿈 · ;
const startOf = (st) => { let s = prevEnd.get(st); while (s < src.length && SKIP_CH.has(src.charCodeAt(s))) s++; return s; };
const imports = ast.body.filter((s) => s.type === "ImportDeclaration");
const stmts = ast.body.filter((s) => s.type !== "ImportDeclaration");
const partOf = (st) => ((st.type === "ExportNamedDeclaration" && !st.declaration) || st.type === "ExportAllDeclaration" || st.type === "ExportDefaultDeclaration" ? null : plan.parts.find((p) => st.loc.start.line >= p.from && st.loc.start.line <= p.to)?.file ?? null); // null = 남음 (export { … } 문장은 늘 원래 파일)
const owner = new Map(); // 최상위 이름 → 파트(null=원래 파일)
const declNames = (st) => {
  const d = st.type === "ExportNamedDeclaration" ? st.declaration : st;
  if (!d) return [];
  if ((d.type === "FunctionDeclaration" || d.type === "ClassDeclaration") && d.id) return [d.id.name];
  if (d.type === "VariableDeclaration") { const o = []; const c = (p) => { if (!p) return; if (p.type === "Identifier") o.push(p.name); else if (p.type === "ObjectPattern") p.properties.forEach((q) => c(q.value ?? q.argument)); else if (p.type === "ArrayPattern") p.elements.forEach(c); else if (p.type === "AssignmentPattern") c(p.left); else if (p.type === "RestElement") c(p.argument); }; d.declarations.forEach((v) => c(v.id)); return o; }
  return [];
};
// 계획의 start(이름) 또는 startText(문장 첫머리) → 줄 범위: 그 이름을 선언한 문장부터 다음 항목 앞까지 · file이 ""이면 원래 파일에 남김
if (plan.parts.some((q) => q.start)) {
  const lineOfName = (nm) => { const st = stmts.find((x) => declNames(x).includes(nm)); if (!st) throw new Error("계획의 start 이름 없음: " + nm); return st.loc.start.line; };
  // startText: 이름 없는 문장(FG.bind(...) 같은 실행문)은 문장 첫머리 글자로 찾는다
  const lineOfText = (t) => { const st = stmts.find((x) => src.startsWith(t, x.range[0])); if (!st) throw new Error("계획의 startText 문장 없음: " + t); return st.loc.start.line; };
  const P = plan.parts.map((q) => ({ ...q, from: q.from ?? (q.startText ? lineOfText(q.startText) : lineOfName(q.start)) }));
  P.forEach((q, i) => (q.to = i + 1 < P.length ? P[i + 1].from - 1 : 1e9));
  for (let i = 1; i < P.length; i++) if (P[i].from <= P[i - 1].from) throw new Error(`계획 순서가 파일 순서와 다름: ${P[i - 1].start} → ${P[i].start}`);
  plan.parts = P.filter((q) => q.file);
}
for (const st of stmts) for (const n of declNames(st)) owner.set(n, partOf(st));
const importOwner = new Map(); // 지역 이름 → import 선언
for (const im of imports) for (const s of im.specifiers) importOwner.set(s.local.name, im);

// "초기화 때 바로" 쓰는지: 함수 몸통(함수·화살표·메서드) 밖이면 바로
const parent = new Map();
(function link(n, p) { if (!n || typeof n.type !== "string") return; parent.set(n, p); for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => link(x, n)); else if (c && typeof c.type === "string") link(c, n); } })(ast, null);
const isEager = (id) => {
  if (parent.get(id)?.type === "ExportSpecifier") return false; // 다시 내보내기는 살아 있는 연결이라 초기화 때 값을 안 읽음
  for (let n = parent.get(id); n; n = parent.get(n)) {
    if (n.type === "FunctionExpression" || n.type === "ArrowFunctionExpression" || n.type === "FunctionDeclaration") return false;
    if (n.type === "MethodDefinition" || (n.type === "PropertyDefinition" && !n.static)) return false;
  }
  return true;
};
const stmtOf = (id) => { let n = id; while (parent.get(n) && parent.get(n).type !== "Program") n = parent.get(n); return n; };

// 쓰임 모으기: 파트별로 필요한 이름(다른 파트의 최상위 · import)
const parts = [null, ...plan.parts.map((p) => p.file)];
const need = new Map(parts.map((p) => [p, new Map()])); // part → name → eager?
const errs = [];
for (const v of mod.variables) {
  const isImp = importOwner.has(v.name);
  const home = isImp ? undefined : owner.get(v.name);
  for (const r of v.references) {
    const st = stmtOf(r.identifier);
    if (st.type === "ImportDeclaration") continue;
    const at = partOf(st);
    if (r.isWrite() && !r.init && !isImp && home !== at) errs.push(`'${v.name}'(${home ?? "원래"})에 ${at ?? "원래"} 파트가 값을 넣음 (${r.identifier.loc.start.line}줄)`);
    if (!isImp && home === at) continue;
    const m = need.get(at);
    m.set(v.name, (m.get(v.name) ?? false) || isEager(r.identifier));
  }
}
// 파트 사이 import 그래프 + 초기화 순서 검사
const graph = new Map(parts.map((p) => [p, new Set()]));
for (const [p, m] of need) for (const n of m.keys()) if (!importOwner.has(n)) graph.get(p).add(owner.get(n));
const reaches = (a, b, seen = new Set()) => { if (a === b) return true; if (seen.has(a)) return false; seen.add(a); for (const c of graph.get(a)) if (reaches(c, b, seen)) return true; return false; };
for (const [p, m] of need) for (const [n, eager] of m) {
  if (!eager || importOwner.has(n)) continue;
  const h = owner.get(n);
  if (reaches(h, p)) {
    const pathTo = (a, b, seen = new Set()) => { if (a === b) return [b]; if (seen.has(a)) return null; seen.add(a); for (const c of graph.get(a)) { const r = pathTo(c, b, seen); if (r) return [a, ...r]; } return null; };
    const why = (a, b) => [...need.get(a).keys()].filter((x) => !importOwner.has(x) && owner.get(x) === b).slice(0, 4).join(",");
    const pth = pathTo(h, p);
    errs.push(`${p ?? "원래"} 가 초기화 때 '${n}'(${h ?? "원래"})를 바로 씀 · 순환: ` + pth.map((x, i) => (x ?? "원래") + (i + 1 < pth.length ? `[${why(x, pth[i + 1])}]` : "")).join(" → "));
  }
}
if (errs.length) { console.log("멈춤:\n  " + [...new Set(errs)].slice(0, 60).join("\n  ") + (errs.length > 60 ? `\n  … ${errs.length}` : "")); process.exit(1); }

// 출력
const relImport = (fromFile, toFile) => { let r = path.relative(path.dirname(fromFile), toFile).split(path.sep).join("/"); return r.startsWith(".") ? r : "./" + r; };
const pathOf = (p) => (p === null ? path.resolve(file) : path.join(outDir, p));
const exportsOf = new Map(parts.map((p) => [p, new Set()]));
for (const [p, m] of need) for (const n of m.keys()) if (!importOwner.has(n)) exportsOf.get(owner.get(n)).add(n);
const imText = (im, names, at) => {
  const spec = im.source.value;
  const target = spec.startsWith(".") ? relImport(pathOf(at), path.resolve(srcDir, spec)) : spec;
  const ss = im.specifiers.filter((s) => names.has(s.local.name));
  if (!ss.length) return null;
  const def = ss.find((s) => s.type === "ImportDefaultSpecifier"), ns = ss.find((s) => s.type === "ImportNamespaceSpecifier");
  const named = ss.filter((s) => s.type === "ImportSpecifier").map((s) => (s.imported.name === s.local.name ? s.local.name : `${s.imported.name} as ${s.local.name}`));
  return `import ${[def?.local.name, ns && `* as ${ns.local.name}`, named.length && `{ ${named.join(", ")} }`].filter(Boolean).join(", ")} from "${target}";`;
};
const out = new Map();
for (const p of parts) {
  const body = [];
  for (const st of stmts) if (partOf(st) === p) {
    let text = src.slice(startOf(st), st.range[1]);
    // export 붙이기 (다른 파트가 쓰는 이름)
    const names = declNames(st);
    if (names.length && names.some((n) => exportsOf.get(p).has(n)) && st.type !== "ExportNamedDeclaration") {
      const lead = src.slice(startOf(st), st.range[0]);
      text = lead + "export " + src.slice(st.range[0], st.range[1]);
    }
    // 파일 위치 기준 경로 (new URL("./x.js", import.meta.url) · 워커 등) → 새 위치에서 같은 파일을 가리키게
    text = text.replace(/new URL\((["'])(\.{1,2}\/[^"']+)\1(\s*,\s*import\.meta\.url\))/g, (all, q, rel, tail) => `new URL(${q}${relImport(pathOf(p), path.resolve(srcDir, rel))}${q}${tail}`);
    body.push(text);
  }
  const m = need.get(p);
  const heads = [];
  // 외부 import (원래 순서 그대로, 쓰는 이름만)
  for (const im of imports) {
    if (p === null) {
      // 원래 파일: 부작용 import(이름 없음)는 그대로 · 이름 있는 것은 쓰는 것만
      if (!im.specifiers.length) { heads.push(src.slice(im.range[0], im.range[1])); continue; }
    }
    const used = new Set([...m.keys()].filter((n) => importOwner.get(n) === im));
    const t = imText(im, used, p);
    t && heads.push(t);
  }
  // 다른 파트에서 가져오기
  const fromParts = new Map();
  for (const n of m.keys()) if (!importOwner.has(n)) { const h = owner.get(n); if (!fromParts.has(h)) fromParts.set(h, []); fromParts.get(h).push(n); }
  for (const [h, ns] of [...fromParts].sort((a, b) => parts.indexOf(a[0]) - parts.indexOf(b[0]))) heads.push(`import { ${ns.sort().join(", ")} } from "${relImport(pathOf(p), pathOf(h))}";`);
  // 원래 파일: 원래 export였는데 파트로 옮긴 이름은 다시 내보낸다 (밖에서 쓰던 경로 그대로)
  if (p === null) for (const q of plan.parts) {
    const names = stmts.filter((st) => partOf(st) === q.file && st.type === "ExportNamedDeclaration").flatMap(declNames);
    if (names.length) body.push(`export { ${names.join(", ")} } from "${relImport(pathOf(null), pathOf(q.file))}";`);
  }
  const info = plan.parts.find((x) => x.file === p);
  const head = info?.head ? `// ${info.head}\n` : "";
  out.set(p, head + heads.join("\n") + (heads.length ? "\n\n" : "") + body.join("\n\n").replace(/\n{3,}/g, "\n\n") + "\n");
}
for (const [p, t] of out) {
  const f = pathOf(p);
  console.log(`${path.relative(ROOT, f)}  ${t.split("\n").length}줄  export ${exportsOf.get(p).size}`);
  if (!dry) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); }
}
