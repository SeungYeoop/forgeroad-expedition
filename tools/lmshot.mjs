// 랜드마크 자리에서 한 장씩 (⑥ 6-5)   node --import ./tools/json-hook.mjs tools/lmshot.mjs <폴더> [구역,…]
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
import { BESTIARY } from "../src/forge/bestiary.js";
const out = process.argv[2] ?? "shots/lm", ids = process.argv[3]?.split(",") ?? Object.keys(BESTIARY);
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(8000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
await sleep(2000);
const waitPaint = async () => { for (let i = 0; i < 25; i++) { await sleep(1000); if (i > 2 && (await ev("(() => { let p = 0; for (const ch of window.__run.world.loaded.values()) for (const B of ch.bands?.values() ?? []) B.rt && B.rt._frJob && p++; return p; })()")) === 0) break; } };
for (const zid of ids) {
  const z = ZONES.find((q) => q.id === zid);
  await ev(`(() => { const s = window.__run; s.player.hurt = () => {}; s.player.hp = s.player.maxHp; s.travelTo(${z.c0} * 32 + 90, 1, null, null); })()`);
  await sleep(2500);
  for (let i = 0; i < 130 && !(await ev("!window.__run.frLoad && !!window.__run.world")); i++) await sleep(1000);
  const lm = await ev(`(async () => { const s = window.__run, w = s.world, N = await import("/src/forge/natgen.js"), Z = await import("/src/forge/zones.js"), z = Z.ZONES.find((q) => q.id === "${zid}");
    const P = N.planOf(z, { seed: w.gen.seed, Ft: 528, up: Z.upChunk(z), down: Z.downChunk(z) }), p = P.props.find((q) => q.k === "p_lm");
    return p ? { x: p.x + w.lx(${z.c0} * 32), y: p.y, h: p.s } : null; })()`);
  if (!lm) { console.log(zid, "랜드마크 없음"); continue; }
  await ev(`(() => { const s = window.__run, b = s.player.body; b.x = ${lm.x} - 150; b.y = ${lm.y} - 4; b.vx = b.vy = 0; for (const e of s.enemies) e.aggro = false; })()`);
  await waitPaint(); await sleep(1200);
  await ev(`(() => { const s = window.__run, b = s.player.body; b.x = ${lm.x} - 150; b.y = ${lm.y} - 4; })()`);
  await sleep(1500);
  const sh = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${out}/${zid}.png`, Buffer.from(sh.result.data, "base64"));
  const info = process.env.DBG ? await ev(`(() => { const s = window.__run, w = s.world, b = s.player.body, gx = Math.round(${lm.x}) + w.originChunk * 512, C = Math.floor(gx / 512); const f = w.gen.get(C)?.fine; return JSON.stringify({ C, has: !!f, lm: f?.props?.filter((q) => q.k === "p_lm").length, px: b.x, py: b.y, cam: [s.cameras.main.scrollX, s.cameras.main.scrollY] }); })()`) : "";
  console.log(zid, JSON.stringify(lm), info);
}
console.log("errors", errors.length, errors.slice(0, 3).join("\n"));
await send("Page.close"); process.exit(0);
