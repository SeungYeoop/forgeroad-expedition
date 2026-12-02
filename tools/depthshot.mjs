// 풍경 깊이 확인: 구역마다 걸어가며 여러 장   node --import ./tools/json-hook.mjs tools/depthshot.mjs <폴더> <구역,…> [장수=2]
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
const [out = "shots/depth", zs = "g1_0", nShots = "2"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400)); else if (d.method === "Runtime.consoleAPICalled" && ["warning", "error"].includes(d.params.type)) errors.push(d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 500)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
await send("Runtime.enable"); await send("Page.enable"); await send("Page.bringToFront");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 240 && !(await ev("!!(window.__game && window.__game.scene.isActive('Title'))")); i++) await sleep(500);
await sleep(1500);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
await sleep(2000);
for (const zid of zs.split(",")) {
  const z = ZONES.find((q) => q.id === zid), t = Date.now();
  await ev(`(() => { const s = window.__run; s.player.hurt = () => {}; s.player.hp = s.player.maxHp; s.travelTo(${z.c0} * 32 + 90, 1, null, null); })()`);
  await sleep(2500);
  for (let i = 0; i < 130 && !(await ev("!window.__run.frLoad && !!window.__run.world")); i++) await sleep(1000);
  for (let k = 0; k < +nShots; k++) {
    if (k) await ev(`(() => { const s = window.__run, b = s.player.body; let x = b.x + 620, col = s.world.gtx(x), y = Math.floor(b.y / 16); let best = null; for (let d = 0; d < 60 && best == null; d++) for (const r of [y - d, y + d]) if (r > 3 && s.world.code(col, r) === 1 && s.world.code(col, r - 1) === 0 && s.world.code(col, r - 2) === 0) { best = r; break; } if (best != null) { b.x = x; b.y = best * 16 - 1; b.vx = b.vy = 0; } })()`);
    await sleep(1200);
    for (let i = 0; i < 25; i++) { await sleep(700); if (i > 2 && (await ev("(() => { let p = 0; for (const ch of window.__run.world.loaded.values()) for (const B of ch.bands?.values() ?? []) B.rt && B.rt._frJob && p++; return p; })()")) === 0) break; }
    await ev("for (const e of window.__run.enemies) e.aggro = false");
    await sleep(900);
    await shot(zid + (k ? "_" + k : ""));
  }
  console.log(zid, await ev(`(() => { const s = window.__run; return s.currentRegion().name + " fps " + Math.round(s.game.loop.actualFps) + " 겹 " + s.bg.layers.length + " 앞 " + (s._spFg?.pool.size ?? 0) + " 빛 " + (s._na?.vis?.length ?? 0); })()`), Math.round((Date.now() - t) / 1000) + "s");
}
console.log("errors", errors.length, [...new Set(errors)].slice(0, 6).join("\n"));
await send("Page.close"); process.exit(0);
