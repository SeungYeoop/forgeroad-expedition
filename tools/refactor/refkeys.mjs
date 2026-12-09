// main.js 이름을 바꾼 뒤, FG.bind로 넘긴 엔진 참조(R)의 키를 받는 모듈들에서도 바꾼다
//   node tools/refactor/refkeys.mjs <표.json> [--dry]
// 바꾸는 곳: R.키 · R().키 (모든 모듈) · R_.키 (guildui) · R0.키 (hero) · refs.키 (atmo) — 키가 표에 있고 FG.bind로 넘긴 것만
//            + 구조 분해 const { ct, ot: W } = R → { mkText, GAME_W: W } (지역 이름까지 바꿈)
// 고친 뒤 node tools/refactor/refleak.mjs 로 R이 다른 모양으로 새는 곳(함수에 넘김 · this.R 등)을 따로 본다
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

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
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
  const edits = [];
  // 그릇: R · R() (guildui의 R = () => R_)
  const isHold = (o) => (o.type === "Identifier" && hold.has(o.name)) || (o.type === "CallExpression" && !o.arguments.length && o.callee.type === "Identifier" && hold.has(o.callee.name));
  const fnStack = [], parent = new Map();
  (function pv(n, p) { if (!n || typeof n.type !== "string") return; parent.set(n, p); for (const k of Object.keys(n)) { if (k === "range") continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => pv(x, n)); else if (c && typeof c.type === "string") pv(c, n); } })(ast, null);
  (function v(n) {
    if (!n || typeof n.type !== "string") return;
    const isFn = /Function/.test(n.type);
    if (isFn) fnStack.push(n);
    if (n.type === "MemberExpression" && !n.computed && isHold(n.object) && KEYS.has(n.property.name)) edits.push([n.property.range[0], n.property.range[1], KEYS.get(n.property.name)]);
    // const { ct, ot: W } = R → { mkText, GAME_W: W } (지역 이름도 새 이름으로: 그 함수 안에 새 이름이 전혀 없을 때만, 아니면 { mkText: ct })
    if (n.type === "VariableDeclarator" && n.id.type === "ObjectPattern" && n.init && isHold(n.init)) {
      const fn = fnStack[fnStack.length - 1] ?? ast, body = src.slice(fn.range[0], fn.range[1]);
      for (const p of n.id.properties) {
        if (p.type !== "Property" || p.computed || p.key.type !== "Identifier" || !KEYS.has(p.key.name)) continue;
        const nk = KEYS.get(p.key.name);
        if (!p.shorthand) { edits.push([p.key.range[0], p.key.range[1], nk]); continue; }
        if (p.value.type !== "Identifier") { edits.push([p.key.range[0], p.key.range[1], nk + ": " + src.slice(p.value.range[0], p.value.range[1])]); continue; }
        const free = !new RegExp("(^|[^\\w$])" + nk.replace(/\$/g, "\\$") + "($|[^\\w$])").test(body);
        const vr = free && sm.getDeclaredVariables(n).find((x) => x.name === p.key.name);
        if (!vr) { edits.push([p.range[0], p.range[1], nk + ": " + p.key.name]); continue; }
        edits.push([p.range[0], p.range[1], nk]);
        // 쓰는 곳이 { ct } 같은 짧은 객체 속성이면 키는 그대로 두고 값만: { ct: mkText }
        for (const r of vr.references) if (r.identifier !== p.value && r.identifier !== p.key) { const pp = parent.get(r.identifier); edits.push([r.identifier.range[0], r.identifier.range[1], pp?.type === "Property" && pp.shorthand && pp.value === r.identifier ? p.key.name + ": " + nk : nk]); }
      }
    }
    for (const k of Object.keys(n)) { if (k === "range") continue; const c = n[k]; if (Array.isArray(c)) c.forEach(v); else if (c && typeof c.type === "string") v(c); }
    if (isFn) fnStack.pop();
  })(ast);
  // 같은 자리를 두 번 고치지 않음 (짧은 속성 { ct }는 key·value가 같은 범위)
  const seen = new Set();
  for (let i = edits.length - 1; i >= 0; i--) { const k = edits[i][0] + ":" + edits[i][1]; if (seen.has(k)) edits.splice(i, 1); else seen.add(k); }
  if (!edits.length) continue;
  edits.sort((a, b) => b[0] - a[0]);
  for (const [a, b, t] of edits) src = src.slice(0, a) + t + src.slice(b);
  total += edits.length;
  console.log(`${rel}: ${edits.length}`);
  if (!dry) fs.writeFileSync(f, src);
}
console.log(`키 ${KEYS.size}개 · 고친 자리 ${total}`);
