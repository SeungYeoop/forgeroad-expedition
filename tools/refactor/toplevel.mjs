// 파일 최상위에서 바로 실행되는 문장(선언 아님)과 초기값에서 함수를 부르는 선언을 나열 — 나누기 전에 실행 순서 위험 보기
//   node tools/refactor/toplevel.mjs src/main.js
import fs from "node:fs";
import * as espree from "espree";
const file = process.argv[2];
const src = fs.readFileSync(file, "utf8");
const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
for (const st of ast.body) {
  if (st.type === "ImportDeclaration" || st.type === "FunctionDeclaration" || st.type === "ClassDeclaration") continue;
  if (st.type === "VariableDeclaration") {
    // 초기값 안에 호출이 있는 것 (함수 본문 안은 빼고)
    const calls = [];
    const v = (n, inFn) => {
      if (!n || typeof n.type !== "string") return;
      if (/Function/.test(n.type)) return;
      if ((n.type === "CallExpression" || n.type === "NewExpression") && !inFn) calls.push(src.slice(n.callee.range[0], n.callee.range[1]).slice(0, 40));
      if (n.type === "AssignmentExpression" || n.type === "UpdateExpression") calls.push("ASSIGN " + src.slice(n.range[0], n.range[1]).slice(0, 50));
      for (const k of Object.keys(n)) { if (k === "range" || k === "loc") continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => v(x)); else if (c && typeof c.type === "string") v(c); }
    };
    for (const d of st.declarations) v(d.init);
    const uniq = [...new Set(calls)].filter((c) => !/^(Object\.(fromEntries|freeze|assign|keys|entries|values)|Math\.\w+|new Map|new Set|Array\.from|String|Number|\w+\.map|\w+\.filter|\w+\.reduce|\w+\.flatMap|\w+\.slice|\w+\.concat|\w+\.join|\w+\.split|\w+\.find|\w+\.sort|\w+\.repeat|\w+\.padStart|\w+\.toString)$/.test(c));
    if (uniq.length) console.log(st.loc.start.line, "VAR", st.declarations.map((d) => d.id.name ?? "?").join(",").slice(0, 60), "|", uniq.slice(0, 6).join(" ; "));
    continue;
  }
  console.log(st.loc.start.line, st.type, src.slice(st.range[0], st.range[1]).replace(/\s+/g, " ").slice(0, 140));
}
