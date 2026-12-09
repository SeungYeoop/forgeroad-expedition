// main.js 이름을 바꾼 뒤, FG.bind로 넘긴 엔진 참조(R)의 키를 받는 모듈들에서도 바꾼다
//   node tools/refactor/refkeys.mjs <표.json> [--dry]
// 바꾸는 곳: R.키 (모든 모듈) · R_.키 (guildui) · R0.키 (hero) · refs.키 (atmo) — 키가 표에 있고 FG.bind로 넘긴 것만
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";

const MAP = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const dry = process.argv.includes("--dry");
const ROOT = process.cwd();
const main = fs.readFileSync(path.join(ROOT, "src/main.js"), "utf8");
// 바뀌기 전 키 목록은 표의 옛 이름 중 bind에 들어간 것 (bind 줄이 이미 새 이름이면 표의 새 이름으로 대조)
const bindLine = main.match(/^FG\.bind\(\{([^}]*)\}/m)[1].split(",").map((s) => s.trim().split(":")[0].trim()).filter(Boolean);
const inv = Object.fromEntries(Object.entries(MAP).map(([a, b]) => [b, a]));
const KEYS = new Map();
for (const k of bindLine) { const old = inv[k] ?? (MAP[k] ? k : null); if (old && MAP[old] && old !== MAP[old]) KEYS.set(old, MAP[old]); }
const HOLD = { "*": ["R"], "src/forge/guildui.js": ["R", "R_"], "src/forge/hero.js": ["R", "R0"], "src/forge/atmo.js": ["R", "refs"] };
const files = [];
const w = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) w(p); else if (f.name.endsWith(".js")) files.push(p); } };
w(path.join(ROOT, "src/forge"));
let total = 0;
for (const f of files) {
  const rel = path.relative(ROOT, f).split(path.sep).join("/");
  const hold = new Set(HOLD[rel] ?? HOLD["*"]);
  let src = fs.readFileSync(f, "utf8");
  const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true });
  const edits = [];
  (function v(n) {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "MemberExpression" && !n.computed && n.object.type === "Identifier" && hold.has(n.object.name) && KEYS.has(n.property.name)) edits.push([n.property.range[0], n.property.range[1], KEYS.get(n.property.name)]);
    for (const k of Object.keys(n)) { if (k === "range") continue; const c = n[k]; if (Array.isArray(c)) c.forEach(v); else if (c && typeof c.type === "string") v(c); }
  })(ast);
  if (!edits.length) continue;
  edits.sort((a, b) => b[0] - a[0]);
  for (const [a, b, t] of edits) src = src.slice(0, a) + t + src.slice(b);
  total += edits.length;
  console.log(`${rel}: ${edits.length}`);
  if (!dry) fs.writeFileSync(f, src);
}
console.log(`키 ${KEYS.size}개 · 고친 자리 ${total}`);
