// 이름 바꾸기 (범위 분석 기반 · 서식 그대로): 모듈 최상위 이름을 모든 쓰임과 함께 바꾼다
//   node tools/refactor/rename.mjs <파일> <표.json> [--dry]
//   표: { "옛이름": "새이름", … }   (그 파일의 모듈 최상위 이름만)
// - 축약 속성 { it } 은 { it: save } 로 바꿔 받는 쪽 키를 지킨다 (BIND_CALL 안은 키도 바꿈 → refkeys.mjs로 받는 모듈 고침)
// - 새 이름이 쓰임 자리에서 다른 이름에 가려지거나 이미 있으면 멈춘다
import fs from "node:fs";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

const [file, mapFile] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const dry = process.argv.includes("--dry");
const MAP = JSON.parse(fs.readFileSync(mapFile, "utf8"));
const src = fs.readFileSync(file, "utf8");
const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module", childVisitorKeys: null });
const mod = sm.globalScope.childScopes[0];

// 부모 연결
const parent = new Map();
(function link(n, p) {
  if (!n || typeof n.type !== "string") return;
  parent.set(n, p);
  for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const v = n[k]; if (Array.isArray(v)) v.forEach((c) => link(c, n)); else if (v && typeof v.type === "string") link(v, n); }
})(ast, null);
// FG.bind({ … }) 같은 "받는 쪽 키도 바꾸는" 호출: 축약 속성 키까지 새 이름으로
const isBindArg = (obj) => { const c = parent.get(obj); return c && c.type === "CallExpression" && c.callee.type === "MemberExpression" && c.callee.property.name === "bind" && c.callee.object.name === "FG"; };

const errs = [], edits = [];
const modNames = new Set(mod.variables.map((v) => v.name));
const globalsUsed = new Set(sm.globalScope.through.map((r) => r.identifier.name));
const newNames = Object.values(MAP);
if (new Set(newNames).size !== newNames.length) errs.push("새 이름 중복: " + newNames.filter((n, i) => newNames.indexOf(n) !== i).join(","));
for (const [from, to] of Object.entries(MAP)) {
  const v = mod.variables.find((x) => x.name === from);
  if (!v) { console.log(`  (없는 이름 건너뜀: ${from})`); continue; }
  // 별칭 지우기: const zt = Phaser 처럼 import 이름을 그대로 가리키는 선언이면 선언을 지우고 쓰임을 원래 이름으로
  const d0 = v.defs[0];
  const alias = modNames.has(to) && d0?.type === "Variable" && d0.node.init?.type === "Identifier" && d0.node.init.name === to && mod.variables.find((x) => x.name === to)?.defs[0]?.type === "ImportBinding";
  if (alias) {
    const decl = d0.parent, i = decl.declarations.indexOf(d0.node);
    if (decl.declarations.length === 1) edits.push([decl.range[0], decl.range[1], ""]);
    else if (i < decl.declarations.length - 1) edits.push([d0.node.range[0], decl.declarations[i + 1].range[0], ""]);
    else edits.push([decl.declarations[i - 1].range[1], d0.node.range[1], ""]);
    for (const r of v.references) if (r.identifier !== d0.node.id) {
      const p = parent.get(r.identifier);
      if (p && p.type === "Property" && p.shorthand && p.value === r.identifier) edits.push([r.identifier.range[0], r.identifier.range[1], isBindArg(parent.get(p)) ? to : `${from}: ${to}`]);
      else edits.push([r.identifier.range[0], r.identifier.range[1], to]);
    }
    continue;
  }
  if (modNames.has(to) && !MAP[to]) errs.push(`${from}→${to}: 이미 있는 최상위 이름`);
  if (globalsUsed.has(to)) errs.push(`${from}→${to}: 전역(${to})을 이미 씀`);
  // 가림 검사: 쓰임 자리부터 모듈까지 사이 범위에 같은 이름
  for (const r of v.references) {
    for (let s = r.from; s && s !== mod; s = s.upper) if (s.set.has(to)) { errs.push(`${from}→${to}: ${r.identifier.loc.start.line}줄에서 가려짐`); break; }
  }
  const ids = new Set([...v.identifiers, ...v.references.map((r) => r.identifier)]);
  // 클래스 몸통 안에서 자기 이름을 부르는 곳 (클래스 범위의 같은 이름 변수)
  if (d0?.type === "ClassName") {
    const cs = sm.scopes.find((s) => s.type === "class" && s.block === d0.node);
    const inner = cs?.variables.find((x) => x.name === from);
    if (inner) {
      for (const r of inner.references) ids.add(r.identifier);
      for (const r of inner.references) for (let s = r.from; s && s !== cs; s = s.upper) if (s.set.has(to)) { errs.push(`${from}→${to}: ${r.identifier.loc.start.line}줄에서 가려짐(클래스 안)`); break; }
    }
  }
  for (const id of ids) {
    const p = parent.get(id);
    if (p && p.type === "Property" && p.shorthand && p.value === id) {
      const obj = parent.get(p);
      if (obj.type === "ObjectExpression" && isBindArg(obj)) edits.push([id.range[0], id.range[1], to]);
      else edits.push([id.range[0], id.range[1], `${from}: ${to}`]);
    } else if (p && p.type === "Property" && p.shorthand && p.value.type === "AssignmentPattern" && p.value.left === id) {
      edits.push([id.range[0], id.range[1], `${from}: ${to}`]);
    } else if (p && p.type === "ExportSpecifier") edits.push([id.range[0], id.range[1], `${to} as ${from}`]);
    else edits.push([id.range[0], id.range[1], to]);
  }
}
if (errs.length) { console.log("멈춤:\n  " + [...new Set(errs)].join("\n  ")); process.exit(1); }
edits.sort((a, b) => b[0] - a[0]);
for (let i = 1; i < edits.length; i++) if (edits[i][1] > edits[i - 1][0]) { console.log("겹치는 편집", edits[i], edits[i - 1]); process.exit(1); }
let out = src;
for (const [a, b, t] of edits) out = out.slice(0, a) + t + out.slice(b);
console.log(`${file}: 이름 ${Object.keys(MAP).length}개 · 고친 자리 ${edits.length}`);
if (!dry) fs.writeFileSync(file, out);
