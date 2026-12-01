// 모든 구역 달밤 확인: 구역마다 한 장   node --import ./tools/json-hook.mjs tools/allzones.mjs <폴더> [구역,…]
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
import { BESTIARY } from "../src/forge/bestiary.js";
const out = process.argv[2] ?? "shots/zones", ids = process.argv[3]?.split(",") ?? Object.keys(BESTIARY);
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 200) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
await send("Runtime.enable"); await send("Page.bringToFront");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(9000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
await sleep(3000);
for (const zid of ids) {
  const z = ZONES.find((q) => q.id === zid), t = Date.now();
  await ev(`(() => { const s = window.__run; s.player.hurt = () => {}; s.player.hp = s.player.maxHp; s.travelTo(${z.c0} * 32 + 90, 1, null, null); })()`);
  await sleep(2500);
  for (let i = 0; i < 130 && !(await ev("!window.__run.frLoad && !!window.__run.world")); i++) await sleep(1000);
  for (let i = 0; i < 25; i++) { await sleep(1000); if (i > 3 && (await ev("(() => { let p = 0; for (const ch of window.__run.world.loaded.values()) for (const B of ch.bands?.values() ?? []) B.rt && B.rt._frJob && p++; return p; })()")) === 0) break; }
  await ev("for (const e of window.__run.enemies) e.aggro = false"); await sleep(1500); await shot(zid);
  console.log(zid, await ev(`(() => { const s = window.__run; return s.currentRegion().name + " 달밤 " + !!s.mnObjs?.length + " 보정 " + s.cameras.main.postPipelines.map(p => (p.cave ?? "").toString().slice(0,4)).join("/"); })()`), Math.round((Date.now() - t) / 1000) + "s");
}
console.log("errors", errors.length, errors.slice(0, 3).join("\n"));
await send("Page.close"); process.exit(0);
