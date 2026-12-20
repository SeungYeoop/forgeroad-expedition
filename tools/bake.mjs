// 미리 굽기: 몬스터 시트 330장 · 구역 배경 · 덮개 · 세계 지도(무손실 webp)와 구역 설계(gzip)를 public/baked/에 (게임이 폰에서 굽지 않게)
//   npm run bake            그림 코드가 바뀐 묶음만 (지문 비교)
//   npm run bake -- all     전부 · npm run bake -- foe|bg|map|cover|plan  그 묶음만 (몬스터 전부는 25분쯤 걸린다)
//   npm run bake -- foe gm_goblin gm_wolf   그 몬스터만 다시 굽고 지문을 새로 적는다 (다른 몬스터 그림은 안 바뀌었을 때만)
// 몬스터 · 배경 · 지도 그림이나 지형(natgen · zones)을 고쳤으면 커밋 전에 돌리고 public/baked와 src/forge/baked.json을 같이 커밋한다.
//   안 돌리면: 빌드가 지문이 다른 묶음을 빼고 알려 준다 (게임은 예전처럼 폰에서 굽는다 = 느려짐, 그림은 맞음)
// 파이썬(Pillow)이 있어야 한다 — 배포 서버가 아니라 내 컴퓨터에서만 돈다
import fs from "node:fs";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";
import { createHash } from "node:crypto";
import { deepStrictEqual } from "node:assert";
import { gunzipSync, gzipSync } from "node:zlib";
import { ENTRIES, hashOf } from "./arthash.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const imp = (p) => import(pathToFileURL(resolve(ROOT, p)).href);

async function jobsOf(kind) {
  if (kind === "foe") {
    const { MODELS } = await imp("src/forge/foes/models.js");
    return Object.keys(MODELS).filter((id) => MODELS[id].model || MODELS[id].px);
  }
  if (kind === "plan") return (await imp("src/forge/zones.js")).ZONES.map((z) => z.id);
  if (kind === "map") return ["map"];
  if (kind === "cover") return ["cave", "day"];
  return (await bgMsgs()).map((q) => q.k);
}
async function bgMsgs() {
  const { ZONES } = await imp("src/forge/zones.js"), { bgMsg, bgKey } = await imp("src/forge/bgmsg.js");
  const M = new Map();
  for (const z of ZONES) {
    const msg = z.reg?.id && bgMsg(z.reg);
    msg && M.set(bgKey(msg), msg);
  }
  return [...M].map(([k, msg]) => ({ k, msg }));
}
const join = (parts) => { const n = parts.reduce((a, b) => a + b.length, 0), o = new Uint32Array(n); let i = 0; for (const p of parts) o.set(p, i), (i += p.length); return o; };
const u32 = (a) => new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2);

if (!isMainThread) {
  const { kind, tmp } = workerData;
  const { MODELS } = kind === "foe" ? await imp("src/forge/foes/models.js") : {};
  const { renderSheet } = kind === "foe" ? await imp("src/forge/foes/sheet.js") : {};
  const bgs = kind === "bg" ? new Map((await bgMsgs()).map((q) => [q.k, q.msg])) : null;
  const BJ = kind === "bg" ? await imp("src/forge/bgjob.js") : null;
  parentPort.on("message", async (id) => {
    if (id === null) return void process.exit(0);
    let out, name = id;
    if (kind === "plan") {
      const { planOf, packPlan } = await imp("src/forge/natgen.js"), { BY_ID, upChunk, downChunk } = await imp("src/forge/zones.js"), { WORLD_ROWS } = await imp("src/engine/consts.js"), { packFile, readFile } = await imp("src/forge/planfile.js");
      // 조건은 glue/zonesys.js planOpts와 같다 (씨앗 1 = WORLD_SEED)
      const z = BY_ID[id], zn = z.kind === "zone", o = { seed: 1, Ft: WORLD_ROWS, up: zn ? upChunk(z) : -1, down: zn ? downChunk(z) : -1 };
      const { data } = packPlan(planOf(z, o)), gz = gzipSync(packFile(data, o), { level: 9 });
      // 풀었을 때 값 하나까지 같은지 (없는 값 = undefined는 같은 것으로)
      const clean = (v) => { if (v && typeof v === "object" && !ArrayBuffer.isView(v)) for (const k in v) v[k] === undefined && !Array.isArray(v) ? delete v[k] : clean(v[k]); return v; };
      deepStrictEqual(readFile(new Uint8Array(gunzipSync(gz)), o), clean(data), id);
      fs.writeFileSync(`${tmp}/${id}.bin`, gz);
      return void parentPort.postMessage([id, createHash("sha1").update(gz).digest("hex").slice(0, 8), gz.length]);
    }
    if (kind === "foe") {
      const s = renderSheet(MODELS[id], id);
      out = { w: s.W, h: s.H, buf: s.buf };
    } else if (kind === "bg") {
      // 위에서부터: 하늘 · 세 겹 · 색 입힌 세 겹 · 먼 겹 · 가까운 겹 (engine/art/backgrounds.js가 같은 차례로 자른다)
      const msg = bgs.get(id), { sky, raw } = BJ.bgRaw(msg), keep = raw.map((r) => r.slice()), S = BJ.bgScape(msg, raw);
      const none = new Uint32Array(msg.w * msg.h), parts = [sky, ...keep, ...(S ? S.g.map(u32) : []), ...(S ? [S.far ? u32(S.far) : none, S.near ? u32(S.near) : none] : [])];
      const buf = join(parts);
      out = { w: msg.w, h: buf.length / msg.w, buf };
    } else if (kind === "cover") {
      const L = (await imp("src/forge/coverart.js")).coverArt(id), buf = join(L.map((q) => u32(q.data))); // 폭이 같아 위아래로 쌓는다
      out = { w: L[0].w, h: buf.length / L[0].w, buf };
    } else {
      // 위: 색 · 아래: 지역 번호(빨강 = 번호 + 1)
      const { mapPals } = await imp("src/forge/mappals.js"), { buildStatic } = await imp("src/forge/worldmap_gen.js"), { keyOf } = await imp("src/forge/baked.js");
      const P = mapPals(), s = buildStatic(P), n = s.buf.length, buf = new Uint32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const c = s.buf[i];
        if (c >>> 24 || s.L[i] < -1 || s.L[i] > 250) throw new Error("지도 값이 칸을 넘음");
        buf[i] = (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255)) >>> 0;
        buf[n + i] = (0xff000000 | (s.L[i] + 1)) >>> 0;
      }
      name = keyOf(P);
      fs.writeFileSync(`${tmp}/${name}.json`, JSON.stringify({ box: s.box, anchor: s.anchor, edges: s.edges }));
      out = { w: s.W, h: s.H * 2, buf };
    }
    fs.writeFileSync(`${tmp}/${name}.raw`, new Uint8Array(out.buf.buffer, out.buf.byteOffset, out.buf.byteLength));
    parentPort.postMessage([name, out.w, out.h]);
  });
} else {
  const [arg, ...some] = process.argv.slice(2), MF = resolve(ROOT, "src/forge/baked.json"), man = fs.existsSync(MF) ? JSON.parse(fs.readFileSync(MF, "utf8")) : {};
  for (const kind of Object.keys(ENTRIES)) {
    const art = hashOf(kind, ROOT);
    if (arg && arg !== "all" ? arg !== kind : arg !== "all" && man[kind]?.art === art) continue;
    const t0 = Date.now(), out = resolve(ROOT, "public/baked", kind), tmp = fs.mkdtempSync(resolve(os.tmpdir(), "bake-"));
    const ids = (await jobsOf(kind)).filter((id) => !some.length || some.includes(id)), n = Math.min(ids.length, Math.max(1, Math.min(8, os.cpus().length - 3))), dims = [];
    await Promise.all(Array.from({ length: n }, () => new Promise((ok, bad) => {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { kind, tmp } });
      const next = () => w.postMessage(ids.length ? ids.shift() : null);
      w.on("message", (d) => (dims.push(d), next())), w.on("error", bad), w.on("exit", (c) => (c ? bad(new Error("일꾼 " + c)) : ok()));
      next();
    })));
    const old = some.length ? man[kind]?.map ?? {} : {};
    if (some.length) for (const id of some) old[id] && fs.rmSync(`${out}/${id}-${old[id]}.webp`, { force: true });
    else fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    if (kind === "plan") {
      for (const [id, h] of dims) fs.copyFileSync(`${tmp}/${id}.bin`, `${out}/${id}-${h}.bin`);
      fs.rmSync(tmp, { recursive: true, force: true });
      man.plan = { art, map: { ...old, ...Object.fromEntries(dims.map(([id, h]) => [id, h]).sort()) } };
      fs.writeFileSync(MF, JSON.stringify(man));
      console.log(`plan: ${dims.length}곳 · ${(dims.reduce((a, d) => a + d[2], 0) / 1048576).toFixed(1)}MB · ${((Date.now() - t0) / 1000).toFixed(0)}초`);
      continue;
    }
    fs.writeFileSync(`${tmp}/dims.json`, JSON.stringify(dims));
    const r = spawnSync("python", [resolve(ROOT, "tools/bake_webp.py"), tmp, out], { encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" }, maxBuffer: 1 << 26 });
    if (r.status !== 0) throw new Error("webp: " + (r.error ?? r.stderr));
    const { map, bytes } = JSON.parse(r.stdout);
    man[kind] = { art, map: { ...old, ...map } };
    if (kind === "map") man.map.info = JSON.parse(fs.readFileSync(`${tmp}/${dims[0][0]}.json`, "utf8"));
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.writeFileSync(MF, JSON.stringify(man));
    console.log(`${kind}: ${dims.length}장 · ${(bytes / 1048576).toFixed(1)}MB · ${((Date.now() - t0) / 1000).toFixed(0)}초`);
  }
}
