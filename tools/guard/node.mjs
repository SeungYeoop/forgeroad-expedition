// 노드에서 바로 보는 두 가지: 모든 모듈의 데이터 export · 지형 설계 결과
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const fnv = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
const fnvU32 = (a) => { const u = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2); let h = 2166136261; for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); for (let i = u.length * 4; i < a.byteLength; i++) h = Math.imul(h ^ new Uint8Array(a.buffer, a.byteOffset)[i], 16777619); return (h >>> 0).toString(36); };

// 값을 순서가 고정된 문자열로 (함수는 ƒ, 순환은 ↺, 타입 배열은 해시)
export function canon(v, seen = new Set(), depth = 0) {
  if (v === null || v === undefined) return String(v);
  const t = typeof v;
  if (t === "number") return Number.isFinite(v) ? String(Math.round(v * 1e6) / 1e6) : String(v);
  if (t === "string") return JSON.stringify(v);
  if (t === "boolean" || t === "bigint") return String(v);
  if (t === "function") return "ƒ";
  if (t === "symbol") return "sym";
  if (seen.has(v)) return "↺";
  if (depth > 14) return "…";
  if (ArrayBuffer.isView(v)) return `${v.constructor.name}(${v.length ?? v.byteLength}:${fnvU32(v)})`;
  seen.add(v);
  let s;
  if (Array.isArray(v)) s = "[" + v.map((x) => canon(x, seen, depth + 1)).join(",") + "]";
  else if (v instanceof Map) s = "Map{" + [...v.entries()].map(([a, b]) => canon(a, seen, depth + 1) + ":" + canon(b, seen, depth + 1)).sort().join(",") + "}";
  else if (v instanceof Set) s = "Set{" + [...v].map((x) => canon(x, seen, depth + 1)).sort().join(",") + "}";
  else if (typeof v.getContext === "function" || typeof v.nodeType === "number") s = "dom";
  else s = "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k], seen, depth + 1)).join(",") + "}";
  seen.delete(v);
  return s;
}

const SKIP = /(worker|soundlab|terrlab)\.js$/;
export function listModules() {
  const out = [];
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith(".js") && !SKIP.test(f.name)) out.push(p); } };
  walk(path.join(ROOT, "src"));
  // phaser를 (간접으로라도) 불러오는 모듈은 Node에서 못 연다 (HTMLVideoElement 없음 → 프로세스가 죽음) → 빼고, 실게임 검사가 맡는다
  const deps = new Map(), IMP = /(?:^|\n)\s*(?:import|export)\s[^;]*?from\s*["']([^"']+)["']/g;
  for (const p of out) deps.set(p, [...fs.readFileSync(p, "utf8").matchAll(IMP)].map((m) => (m[1].startsWith(".") ? path.resolve(path.dirname(p), m[1]) : m[1])));
  const phaserish = new Map();
  const touches = (p, seen = new Set()) => {
    if (phaserish.has(p)) return phaserish.get(p);
    if (seen.has(p)) return false;
    seen.add(p);
    const r = (deps.get(p) ?? []).some((d) => d === "phaser" || (deps.has(d) && touches(d, seen)));
    phaserish.set(p, r);
    return r;
  };
  // 엔진 모듈은 맨 끝: 불러올 때 forge 표를 채우는 실행문(FG.HOOKS.bg = … · frRegisterWorld())이 있어 forge 해시보다 먼저 돌면 안 됨
  const eng = (p) => (p.includes(path.join("src", "engine") + path.sep) ? 1 : 0);
  return out.filter((p) => !p.endsWith(path.join("src", "main.js")) && !touches(p)).sort((a, b) => eng(a) - eng(b) || (a < b ? -1 : a > b ? 1 : 0));
}

// 모듈마다 export별 해시. full=true면 비교용 전체 문자열도 돌려준다
export async function dataSnap({ full = false } = {}) {
  const hashes = {}, dump = {}, failed = [];
  for (const f of listModules()) {
    const rel = path.relative(ROOT, f).replace(/\\/g, "/");
    let m;
    try { m = await import(pathToFileURL(f)); } catch (e) { failed.push(rel + " :: " + String(e.message).slice(0, 120)); continue; }
    for (const k of Object.keys(m).sort()) {
      const c = canon(m[k]);
      hashes[rel + ":" + k] = c === "ƒ" ? "ƒ" : fnv(c) + "/" + c.length;
      if (full && c !== "ƒ") dump[rel + ":" + k] = c;
    }
  }
  return { hashes, dump, failed };
}

// 지형 설계: 구역 몇 개(ALL이면 전부)를 시드 1로 설계해 충돌·지면·장치·소품 해시
export const MAP_SAMPLE = ["g1_0", "gm1_m1", "d_g0_m1", "gm3_0"];
export async function mapSnap({ all = false, ids = null } = {}) {
  const { ZONES, upChunk, downChunk } = await import(pathToFileURL(path.join(ROOT, "src/forge/zones.js")));
  const { planOf } = await import(pathToFileURL(path.join(ROOT, "src/forge/natgen.js")));
  const { biomeOf } = await import(pathToFileURL(path.join(ROOT, "src/forge/terrprof.js")));
  const opt = (z, seed) => ({ seed, Ft: 528, up: z.kind === "zone" ? upChunk(z) : -1, down: z.kind === "zone" ? downChunk(z) : -1, biome: biomeOf(z), patterns: z.y === 0 ? z.reg?.patterns : null });
  let pick = ids ?? (all ? ZONES.map((z) => z.id) : null);
  if (!pick) {
    // 견본: 층마다 첫 구역 + 던전 둘
    const byY = new Map();
    for (const z of ZONES) if (z.kind === "zone" && !byY.has(z.y)) byY.set(z.y, z.id);
    pick = [...new Set([...MAP_SAMPLE, ...byY.values()])].filter((id) => ZONES.some((z) => z.id === id));
  }
  const out = {};
  for (const id of pick) {
    const z = ZONES.find((q) => q.id === id);
    const P = planOf(z, opt(z, 1));
    const part = (v) => fnv(canon(v));
    out[id] = { F: fnvU32(P.F.d), gy: part(P.gy), walls: part(P.walls), spec: part(P.spec), props: part(P.props), rooms: part(P.rooms), trees: part(P.trees), boss: part(P.boss), W: P.W };
  }
  return out;
}
