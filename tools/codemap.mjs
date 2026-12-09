// 코드 지도 만들기: src 아래 모든 모듈의 줄 수 + 첫 설명 주석 한 줄 → docs/CODEMAP.md
//   npm run codemap        (파일을 나누거나 새로 만든 뒤 다시 돌린다)
// 설명은 파일 맨 위 주석에서 가져온다. 새 파일은 첫 줄에 "// 무엇을 하는 파일인지" 한 줄을 꼭 쓴다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "docs", "CODEMAP.md");

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");

// 첫 설명: 맨 위 주석 덩어리에서 글자가 있는 첫 줄 (═══ 같은 줄 · import 앞 빈 줄은 건너뜀)
function describe(text) {
  const lines = text.split(/\r?\n/).slice(0, 40);
  for (const ln of lines) {
    const t = ln.trim();
    if (!t) continue;
    if (t.startsWith("//") || t.startsWith("/*") || t.startsWith("*")) {
      const s = t.replace(/^\/\*+|\*+\/$|^\/\/+|^\*+/g, "").trim();
      if (/[0-9A-Za-z가-힣]/.test(s)) return s.length > 120 ? s.slice(0, 118) + "…" : s;
      continue;
    }
    if (t.startsWith("import ") || t.startsWith("export {") || t === '"use strict";') continue;
    break;
  }
  return "";
}

const files = walk(SRC).sort((a, b) => rel(a).localeCompare(rel(b)));
const groups = new Map();
let total = 0;
for (const f of files) {
  const text = fs.readFileSync(f, "utf8");
  const n = text.split("\n").length;
  total += n;
  const dir = rel(path.dirname(f));
  if (!groups.has(dir)) groups.set(dir, []);
  groups.get(dir).push({ name: path.basename(f), n, desc: describe(text) });
}

const order = ["src", "src/engine", "src/engine/data", "src/engine/art", "src/engine/scenes", "src/forge", "src/forge/glue", "src/forge/foes"];
const dirs = [...groups.keys()].sort((a, b) => ((order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99)) || a.localeCompare(b));

const out = [];
out.push("# 코드 지도 (자동 생성)");
out.push("");
out.push(`\`npm run codemap\`으로 만든다. 손으로 고치지 말 것 — 설명은 각 파일 첫 주석 줄에서 온다. 모듈 ${files.length}개 · ${total.toLocaleString("en")}줄.`);
out.push("");
for (const d of dirs) {
  const g = groups.get(d);
  const sum = g.reduce((s, x) => s + x.n, 0);
  out.push(`## ${d}/ — ${g.length}개 · ${sum.toLocaleString("en")}줄`);
  out.push("");
  out.push("| 파일 | 줄 | 하는 일 |");
  out.push("|---|---:|---|");
  for (const x of g) out.push(`| ${x.name} | ${x.n} | ${x.desc.replace(/\|/g, "/")} |`);
  out.push("");
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, out.join("\n"));
const blank = [...groups.values()].flat().filter((x) => !x.desc).length;
console.log(`docs/CODEMAP.md: 모듈 ${files.length}개 · ${total}줄 · 설명 없는 파일 ${blank}개`);
