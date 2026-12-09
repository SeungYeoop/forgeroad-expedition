// 안전망: 고치기 전 기준을 저장하고, 고친 뒤 같은지 비교한다 (동작이 바뀌면 안 되는 정리 작업용)
//   node --import ./tools/json-hook.mjs tools/guard/guard.mjs save  [부분,…]   기준 저장 (게임은 두 번 돌려 흔들리는 값은 뺀다)
//   node --import ./tools/json-hook.mjs tools/guard/guard.mjs check [부분,…]   지금 상태를 기준과 비교 (다르면 종료 코드 1)
//   부분: lint · build · data · maps · game   (기본: 전부)   MAPS=all 이면 지형 97곳 전부(약 4분)
//   game은 Vite(5173)와 디버깅 크롬(9333)이 켜져 있어야 한다 — tools/README.md
//   COV=1 이면 game 흐름의 함수 실행 횟수를 shots/guard/coverage.json에 남긴다 (안 쓰는 코드 찾기용)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dataSnap, mapSnap } from "./node.mjs";
import { runGame } from "./game.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BASE = path.join(ROOT, "tools/guard/base");
const WORK = path.join(ROOT, "shots/guard");
const [mode = "check", only = "lint,build,data,maps,game"] = process.argv.slice(2);
const parts = only.split(",");
fs.mkdirSync(BASE, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });
const say = (...a) => console.log(...a);
const fails = [];
const fail = (part, msg) => (fails.push(`[${part}] ${msg}`), say(`  ✗ ${msg}`));
const readBase = (n) => { try { return JSON.parse(fs.readFileSync(path.join(BASE, n + ".json"), "utf8")); } catch { return null; } };
const writeBase = (n, v) => fs.writeFileSync(path.join(BASE, n + ".json"), JSON.stringify(v, null, 1) + "\n");

// 객체를 "경로 → 값" 평평한 표로 (글자 목록은 집합으로)
function flat(o, pre = "", out = {}) {
  if (Array.isArray(o) && o.every((x) => typeof x === "string") && /texts|menu|facilities|spawned|foes$/.test(pre)) { for (const s of o) out[pre + "∋" + s] = true; return out; }
  if (o && typeof o === "object") { for (const k of Object.keys(o)) flat(o[k], pre ? pre + "." + k : k, out); if (!Object.keys(o).length) out[pre] = Array.isArray(o) ? "[]" : "{}"; return out; }
  out[pre] = o;
  return out;
}
const norm = (s) => s.replace(/\d+(\.\d+)?/g, "#");

// ── lint: 정의 안 된 이름 · 문법 (ESLint가 있을 때) ──
async function lint() {
  const bin = path.join(ROOT, "node_modules/eslint/bin/eslint.js");
  if (!fs.existsSync(bin)) return say("  (eslint 없음 — 건너뜀)"), null;
  let out = "";
  try { out = execFileSync(process.execPath, [bin, "--format", "json", "src"], { cwd: ROOT, maxBuffer: 1 << 28, encoding: "utf8" }); } catch (e) { out = e.stdout; }
  const res = JSON.parse(out);
  const errs = [];
  for (const f of res) for (const m of f.messages) if (m.severity === 2) errs.push(`${path.relative(ROOT, f.filePath).replace(/\\/g, "/")}:${m.line} ${m.ruleId ?? "parse"} ${m.message}`);
  return { errors: errs.length, list: errs.slice(0, 40) };
}
// ── build ──
function build() {
  const t = Date.now();
  const out = path.join(WORK, "dist");
  try { execFileSync(process.execPath, [path.join(ROOT, "node_modules/vite/bin/vite.js"), "build", "--outDir", out, "--emptyOutDir", "--logLevel", "error"], { cwd: ROOT, stdio: "pipe", maxBuffer: 1 << 26 }); }
  catch (e) { return { ok: false, err: String(e.stderr ?? e.message).slice(0, 2000) }; }
  const sizes = {};
  for (const f of fs.readdirSync(path.join(out, "assets"))) if (f.endsWith(".js")) sizes[f.replace(/-[\w-]{8}\.js$/, ".js")] = (sizes[f.replace(/-[\w-]{8}\.js$/, ".js")] ?? 0) + fs.statSync(path.join(out, "assets", f)).size;
  return { ok: true, ms: Date.now() - t, sizes };
}

async function measure(part, n = 1) {
  if (part === "lint") return lint();
  if (part === "build") return build();
  if (part === "data") {
    const { hashes, dump, failed } = await dataSnap({ full: true });
    fs.writeFileSync(path.join(WORK, mode === "save" ? "data_base.json" : "data_now.json"), JSON.stringify(dump));
    return { hashes, failed };
  }
  if (part === "maps") return mapSnap({ all: process.env.MAPS === "all" });
  if (part === "game") {
    const runs = [];
    for (let i = 0; i < n; i++) {
      const shots = path.join(WORK, mode === "save" ? `base${i}` : "now");
      fs.rmSync(shots, { recursive: true, force: true }); fs.mkdirSync(shots, { recursive: true });
      say(`  게임 ${i + 1}/${n} …`);
      const r = await runGame({ shots, coverage: !!process.env.COV, log: (...a) => process.env.VERBOSE && say("   ", ...a) });
      if (r.coverage) fs.writeFileSync(path.join(WORK, "coverage.json"), JSON.stringify(r.coverage)), delete r.coverage;
      say(`    ${r.fatal ? "중단: " + r.fatal : "완료"} · 오류 ${r.errors.length} · 경고 ${r.warns.length} · 네트워크 ${r.net.length} · 타이틀 ${r.timings.title}ms · 탐험 ${r.timings.run}ms · 힙 ${r.heapMB}MB`);
      runs.push(r);
    }
    return runs;
  }
}

// 게임 두 번 → 둘이 같은 값만 기준으로
function stableGame(runs) {
  const A = runs.map((r) => ({ cp: flat(r.cp), tex: r.textures ?? {} }));
  const keep = (key) => { const v = A[0][key]; const o = {}; for (const k of Object.keys(v)) if (A.every((a) => JSON.stringify(a[key][k]) === JSON.stringify(v[k]))) o[k] = v[k]; return o; };
  const cp = keep("cp"), tex = keep("tex");
  const errs = [...new Set(runs.flatMap((r) => r.errors.map(norm)))], warns = [...new Set(runs.flatMap((r) => r.warns.map(norm)))], net = [...new Set(runs.flatMap((r) => r.net.map(norm)))];
  return { fatal: runs.map((r) => r.fatal).filter(Boolean), cp, tex, errors: errs, warns, net, dropped: { cp: Object.keys(A[0].cp).length - Object.keys(cp).length, tex: Object.keys(A[0].tex).length - Object.keys(tex).length }, timings: runs.map((r) => r.timings), heapMB: runs.map((r) => r.heapMB) };
}

function compare(part, base, now) {
  if (part === "lint") {
    if (!now) return;
    if (base && now.errors > base.errors) fail(part, `ESLint 오류 ${base.errors} → ${now.errors}\n    ` + now.list.join("\n    "));
    else say(`  ✓ ESLint 오류 ${now.errors}${base ? " (기준 " + base.errors + ")" : ""}`);
    // 줄인 글꼴(tools/fonts/chars.txt)에 없는 글자가 src에 생겼나 → 화면에서 깨져 보임
    const cf = path.join(ROOT, "tools/fonts/chars.txt");
    if (fs.existsSync(cf)) {
      const have = new Set(fs.readFileSync(cf, "utf8")), miss = new Map();
      const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|json|css|html)$/.test(e.name)) for (const ch of fs.readFileSync(p, "utf8")) ch.codePointAt(0) >= 0x20 && !have.has(ch) && !miss.has(ch) && miss.set(ch, path.relative(ROOT, p).replace(/\\/g, "/")); } };
      walk(path.join(ROOT, "src"));
      if (miss.size) fail(part, `글꼴에 없는 글자 ${miss.size}개 → npm run fonts: ` + [...miss].slice(0, 12).map(([c, f]) => `${c}(${f})`).join(" "));
      else say("  ✓ 글꼴에 모든 글자 있음");
    }
  } else if (part === "build") {
    if (!now.ok) return fail(part, "빌드 실패\n" + now.err);
    const tb = Object.values(base?.sizes ?? {}).reduce((a, b) => a + b, 0), tn = Object.values(now.sizes).reduce((a, b) => a + b, 0);
    say(`  ✓ 빌드 ${now.ms}ms · JS ${(tn / 1048576).toFixed(2)}MB${tb ? " (기준 " + (tb / 1048576).toFixed(2) + "MB)" : ""}`);
  } else if (part === "data") {
    const bk = Object.keys(base.hashes), nk = new Set(Object.keys(now.hashes));
    const changed = bk.filter((k) => nk.has(k) && base.hashes[k] !== now.hashes[k]), gone = bk.filter((k) => !nk.has(k)), added = [...nk].filter((k) => !(k in base.hashes));
    // 기준에 있던 모듈이 새로 못 불러와지면 실패 · 새로 생긴 모듈(phaser를 쓰는 엔진 모듈 등)은 알림만
    const modOf = (s) => s.split(" :: ")[0], baseMods = new Set([...bk.map((k) => k.slice(0, k.lastIndexOf(":"))), ...base.failed.map(modOf)]), baseFailed = new Set(base.failed.map(modOf));
    const newFail = now.failed.filter((s) => baseMods.has(modOf(s)) && !baseFailed.has(modOf(s))), newModFail = now.failed.filter((s) => !baseMods.has(modOf(s)));
    if (newFail.length) fail(part, "불러오기 실패 모듈 늘어남: " + newFail.join(" / "));
    if (newModFail.length) say(`  · 새 모듈 중 Node에서 못 불러오는 것 ${newModFail.length} (phaser 등): ` + newModFail.map(modOf).slice(0, 12).join(" "));
    if (changed.length) fail(part, `값이 바뀐 export ${changed.length}: ` + changed.slice(0, 25).join(" "));
    if (gone.length) say(`  ! 없어진 export ${gone.length} (지운 거면 정상): ` + gone.slice(0, 40).join(" "));
    if (added.length) say(`  · 새 export ${added.length}: ` + added.slice(0, 30).join(" "));
    if (!changed.length) say(`  ✓ 데이터 export ${bk.length - gone.length}개 같음`);
  } else if (part === "maps") {
    const bad = Object.keys(base).filter((id) => id in now && JSON.stringify(base[id]) !== JSON.stringify(now[id]));
    if (bad.length) for (const id of bad) fail(part, `지형 ${id}: ` + Object.keys(base[id]).filter((k) => base[id][k] !== now[id][k]).join(","));
    else say(`  ✓ 지형 ${Object.keys(now).filter((id) => id in base).length}곳 같음`);
  } else if (part === "game") {
    const r = now[0];
    if (r.fatal) fail(part, "흐름 중단: " + r.fatal);
    const cp = flat(r.cp), tex = r.textures ?? {};
    const newErr = r.errors.filter((e) => !base.errors.includes(norm(e)));
    if (newErr.length) fail(part, `새 오류 ${newErr.length}:\n    ` + [...new Set(newErr)].slice(0, 15).join("\n    "));
    const newWarn = [...new Set(r.warns.filter((e) => !base.warns.includes(norm(e))))];
    if (newWarn.length) say(`  ! 새 경고 ${newWarn.length}:\n    ` + newWarn.slice(0, 10).join("\n    "));
    const newNet = [...new Set(r.net.filter((e) => !base.net.includes(norm(e))))];
    if (newNet.length) fail(part, "새 네트워크 실패: " + newNet.slice(0, 10).join(" / "));
    const diff = Object.keys(base.cp).filter((k) => JSON.stringify(cp[k]) !== JSON.stringify(base.cp[k]));
    if (diff.length) fail(part, `화면·저장·값 다름 ${diff.length}:\n    ` + diff.slice(0, 30).map((k) => `${k}: ${JSON.stringify(base.cp[k])?.slice(0, 80)} → ${JSON.stringify(cp[k])?.slice(0, 80)}`).join("\n    "));
    const newTexts = Object.keys(cp).filter((k) => k.includes("∋") && !(k in base.cp));
    if (newTexts.length > 12) say(`  ! 기준에 없던 글자 ${newTexts.length} (흔들리는 값일 수 있음): ` + newTexts.slice(0, 12).join(" | "));
    const tdiff = Object.keys(base.tex).filter((k) => tex[k] !== base.tex[k]);
    if (tdiff.length) fail(part, `텍스처 다름 ${tdiff.length}: ` + tdiff.slice(0, 20).map((k) => `${k} ${base.tex[k]}→${tex[k] ?? "없음"}`).join(" "));
    if (!diff.length && !tdiff.length && !newErr.length && !r.fatal) say(`  ✓ 게임 흐름 같음 (확인 ${Object.keys(base.cp).length}값 · 텍스처 ${Object.keys(base.tex).length}개) · 타이틀 ${r.timings.title}ms · 탐험 ${r.timings.run}ms · 힙 ${r.heapMB}MB`);
  }
}

for (const part of parts) {
  const t = Date.now();
  say(`■ ${part}`);
  if (mode === "save") {
    const v = await measure(part, part === "game" ? 2 : 1);
    if (part === "game") {
      const s = stableGame(v);
      writeBase("game", s);
      say(`  기준 저장: 값 ${Object.keys(s.cp).length} (흔들려 뺀 것 ${s.dropped.cp}) · 텍스처 ${Object.keys(s.tex).length} (뺀 것 ${s.dropped.tex}) · 오류 ${s.errors.length} · 중단 ${s.fatal.length}`);
      if (s.fatal.length) fails.push("game 흐름 중단: " + s.fatal.join(" / "));
    } else if (part === "data") writeBase("data", v), say(`  기준 저장: export ${Object.keys(v.hashes).length} · 불러오기 실패 ${v.failed.length}`);
    else if (v !== null) writeBase(part, v), say("  기준 저장", part === "maps" ? Object.keys(v).length + "곳" : part === "lint" ? "오류 " + v.errors : v.ok ? "ok" : "실패");
  } else if (mode === "learn" && part === "game") {
    // 바꾸지 않은 코드에서만: 한 바퀴 더 돌려 기준과 다른 값(흔들리는 값)을 기준에서 뺀다
    const base = readBase("game");
    const [r] = await measure("game", 1);
    if (r.fatal) { fail(part, "흐름 중단: " + r.fatal); continue; }
    const cp = flat(r.cp), tex = r.textures ?? {};
    let n = 0, m = 0;
    for (const k of Object.keys(base.cp)) if (JSON.stringify(cp[k]) !== JSON.stringify(base.cp[k])) delete base.cp[k], n++;
    for (const k of Object.keys(base.tex)) if (tex[k] !== base.tex[k]) delete base.tex[k], m++;
    for (const e of r.warns.map(norm)) base.warns.includes(e) || base.warns.push(e);
    writeBase("game", base);
    say(`  흔들리는 값 ${n} · 텍스처 ${m} 뺌 → 값 ${Object.keys(base.cp).length} · 텍스처 ${Object.keys(base.tex).length}`);
  } else {
    const base = readBase(part);
    if (!base && part !== "lint" && part !== "build") { fail(part, "기준 없음 — save 먼저"); continue; }
    compare(part, base, await measure(part, 1));
  }
  say(`  (${Math.round((Date.now() - t) / 1000)}초)`);
}
say(fails.length ? `\n✗ ${fails.length}건 다름` : "\n✓ 전부 같음");
process.exit(fails.length ? 1 : 0);
