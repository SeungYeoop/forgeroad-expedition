// 이펙트 굽기: tools/fxlist.mjs 목록 → public/baked/fx/<묶음>-<지문>.webp + .json, 목록표 = src/forge/fxsheets.json
//   node tools/fxbake.mjs            전부 (2분쯤)
//   node tools/fxbake.mjs fire core  그 묶음만
//   그림은 pixelfx(MIT, tools/pixelfx)의 엔진과 이펙트로 그린다. 게임은 구운 그림만 받는다 (폰에서 계산하지 않음)
import fs from "node:fs";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { createFrame, clearFrame, composite } from "./pixelfx/core/index.js";
import { Painter } from "./pixelfx/core/painter.js";
import { list } from "./fxlist.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// 모양만 줄이는 붓: cs = k 로 두면 자리 계산이 통째로 줄고, 되돌리는 계산과 빛 반지름만 맞춰 주면 된다
class Small extends Painter {
  scale(k, x, y) { (this.k = k), (this.tx = x), (this.ty = y), (this.cs = k); return this; }
  fromX(sx, sy) { return super.fromX(sx, sy) / (this.k * this.k); }
  fromY(sx, sy) { return super.fromY(sx, sy) / (this.k * this.k); }
  glow(x, y, r, c, k) { super.glow(x, y, r * this.k, c, k); }
  glowLine(a, b, c, d, r, col, k) { super.glowLine(a, b, c, d, r * this.k, col, k); }
  glowRing(x, y, R, r, c, k) { super.glowRing(x, y, R * this.k, r * this.k, c, k); }
}
export function render(q) {
  const { meta, fx } = q.m(), k = q.k ?? 1, sp = q.sp ?? 1, W = Math.ceil(meta.size[0] * k), H = Math.ceil(meta.size[1] * k), ox = Math.round(meta.origin[0] * k), oy = Math.round(meta.origin[1] * k);
  const D = q.D ?? meta.duration, t0 = q.loop ? 0 : (q.t0 ?? 0), t1 = q.loop ? D : (q.t1 ?? D), n = q.n ?? Math.max(1, Math.round(((t1 - t0) / sp) * q.fps)), dt = (t1 - t0) / n;
  const f = createFrame(W, H), px = new Uint8ClampedArray(W * H * 4), out = [];
  const step = (s) => { while (s > 1e-6) { const d = Math.min(1 / 60, s); fx.update(d), (s -= d); } };
  step(q.loop ? (q.warm ?? 0) : t0);
  for (let i = 0; i < n; i++) {
    clearFrame(f);
    const p = new Small(f).scale(k, ox, oy);
    if (fx.options) { // pixelfx 이펙트: 제 붓을 쓰므로 자리를 우리가 잡아 준다
      const im = fx.__impl; p.lightK = q.light ?? 0.8, im.drawBack?.(p, fx.tt(), fx.options), im.draw(p, fx.tt(), fx.options);
    } else (p.lightK = q.light ?? 0.8), fx.draw(p);
    composite(f, px, null);
    let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j += 4) {
      let a = q.clip && y > q.clip ? 0 : px[j + 3]; a = a > 246 ? 255 : Math.round(a / 15) * 15, a < 20 && (a = 0), (px[j + 3] = a);
      if (!a) { px[j] = px[j + 1] = px[j + 2] = 0; continue; }
      if (a < 255) for (let c = 0; c < 3; c++) px[j + c] = Math.min(255, Math.round(px[j + c] / 12) * 12);
      x < x0 && (x0 = x), x > x1 && (x1 = x), y < y0 && (y0 = y), (y1 = y);
    }
    if (x1 < 0) out.push(null);
    else { const w = x1 - x0 + 1, h = y1 - y0 + 1, b = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) b.set(px.subarray(((y0 + y) * W + x0) * 4, ((y0 + y) * W + x1 + 1) * 4), y * w * 4); out.push({ w, h, x0, y0, b }); }
    step(dt);
  }
  while (!q.loop && out.length > 1 && !out[out.length - 1]) out.pop();
  return { w: W, h: H, ox, oy, fps: q.fps, loop: q.loop ? 1 : 0, f: out };
}
if (!isMainThread) {
  const L = await list();
  parentPort.on("message", (pack) => {
    if (pack === null) return void process.exit(0);
    const S = Object.fromEntries(Object.entries(L[pack]).map(([n, q]) => { try { return [n, render(q)]; } catch (e) { throw new Error(`${pack}/${n}: ${e.stack}`); } }));
    // 높이 순으로 줄 세워 담는다. 똑같은 장은 한 번만
    const cells = [], seen = new Map();
    for (const s of Object.values(S)) for (const c of s.f) if (c) { const key = `${c.w}x${c.h}:${Buffer.from(c.b.buffer).toString("latin1")}`; seen.has(key) ? (c.same = seen.get(key)) : (seen.set(key, c), cells.push(c)); }
    cells.sort((a, b) => b.h - a.h);
    const area = cells.reduce((a, c) => a + (c.w + 1) * (c.h + 1), 0), MW = area > 1.7e6 ? 2048 : 1024;
    let x = 0, y = 0, rh = 0;
    for (const c of cells) { x + c.w > MW && ((x = 0), (y += rh + 1), (rh = 0)), (c.x = x), (c.y = y), (x += c.w + 1), (rh = Math.max(rh, c.h)); }
    const MH = y + rh, buf = new Uint8Array(MW * MH * 4);
    for (const c of cells) for (let r = 0; r < c.h; r++) buf.set(c.b.subarray(r * c.w * 4, (r + 1) * c.w * 4), ((c.y + r) * MW + c.x) * 4);
    const J = {};
    for (const [n, s] of Object.entries(S)) J[n] = [s.w, s.h, s.ox, s.oy, s.fps, s.loop, ...s.f.flatMap((c) => { if (!c) return [0, 0, 0, 0, 0, 0]; const o = c.same ?? c; return [o.x, o.y, c.w, c.h, c.x0, c.y0]; })];
    fs.writeFileSync(`${workerData.tmp}/${pack}.raw`, buf), fs.writeFileSync(`${workerData.tmp}/${pack}.json`, JSON.stringify(J));
    parentPort.postMessage([pack, MW, MH]);
  });
} else if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const some = process.argv.slice(2), L = await list(), ids = Object.keys(L).filter((k) => !some.length || some.includes(k)), t0 = Date.now(), tmp = fs.mkdtempSync(resolve(os.tmpdir(), "fxbake-")), dims = [];
  await Promise.all(Array.from({ length: Math.min(ids.length, 7) }, () => new Promise((ok, bad) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { tmp } }), next = () => w.postMessage(ids.length ? ids.shift() : null);
    w.on("message", (d) => (dims.push(d), next())), w.on("error", bad), w.on("exit", (c) => (c ? bad(new Error("일꾼 " + c)) : ok())), next();
  })));
  const out = resolve(ROOT, "public/baked/fx"), MF = resolve(ROOT, "src/forge/fxsheets.json"), old = some.length && fs.existsSync(MF) ? JSON.parse(fs.readFileSync(MF, "utf8")) : {};
  fs.mkdirSync(out, { recursive: true }), fs.writeFileSync(`${tmp}/dims.json`, JSON.stringify(dims));
  for (const f of fs.readdirSync(out)) (!some.length || dims.some(([p]) => f.startsWith(p + "-"))) && fs.rmSync(`${out}/${f}`);
  const r = spawnSync("python", [resolve(ROOT, "tools/bake_webp.py"), tmp, out], { encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" }, maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error("webp: " + (r.error ?? r.stderr));
  const { map, bytes } = JSON.parse(r.stdout);
  for (const [p, h] of Object.entries(map)) fs.copyFileSync(`${tmp}/${p}.json`, `${out}/${p}-${h}.json`);
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(MF, JSON.stringify(Object.fromEntries(Object.entries({ ...old, ...map }).sort())) + "\n");
  for (const [p, w, h] of dims.sort((a, b) => b[1] * b[2] - a[1] * a[2])) console.log(p, `${w}x${h}`, (fs.statSync(`${out}/${p}-${map[p]}.webp`).size / 1024).toFixed(0) + "KB");
  console.log(`${dims.length}묶음 · ${(bytes / 1048576).toFixed(2)}MB · ${((Date.now() - t0) / 1000).toFixed(0)}초`);
  console.log("개발 서버를 켜 두었다면 다시 켜야 새 그림이 보인다 (파일 이름이 바뀜)");
}
