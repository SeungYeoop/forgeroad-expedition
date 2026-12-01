// 달밤 분위기 확인: 거점 · 길드 홀 · 가방 · 구역들   node --import ./tools/json-hook.mjs tools/moonshot.mjs <폴더> [구역,구역…]
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
const [out = "shots/moon", zs = "g1_0,g0_m1,g0_1"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); else if (d.method === "Runtime.consoleAPICalled" && /moon|shader|Shader|GL/.test(JSON.stringify(d.params.args))) errors.push(JSON.stringify(d.params.args).slice(0, 400)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); console.log("shot", n); };
const key = async (k, code, vk) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await sleep(120); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(1500); };
await send("Runtime.enable"); await send("Page.bringToFront");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(9000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Hub")');
for (let i = 0; i < 60 && !(await ev("!!(window.__hub && window.__hub.player)")); i++) await sleep(400);
await sleep(9000); await shot("hub");
await key("Tab", "Tab", 9); await sleep(1500); await shot("hub_bag"); await key("Tab", "Tab", 9);
await ev('window.__game.scene.start("Hub", { hall: 1 })'); await sleep(7000); await shot("hall");
if (zs !== "-") {
  await ev('window.__game.scene.stop("Hub"); window.__game.scene.start("Run")');
  for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
  await sleep(4000);
  for (const zid of zs.split(",")) {
    const z = ZONES.find((q) => q.id === zid);
    console.log(zid, await ev(`(() => { const s = window.__run; s.player.iframes = 1e9; s.player.hurt = () => {}; if (${zid !== "g1_0"}) s.travelTo(${z.c0} * 32 + 70, 1, null, null); return 1; })()`));
    await sleep(2500);
    for (let i = 0; i < 120; i++) { if (await ev("!window.__run.frLoad && !!window.__run.world")) break; if (i === 4) await shot("load_" + zid); await sleep(1000); }
    await sleep(26000); await shot(zid);
  }
}
console.log("errors", errors.length, errors.slice(0, 4).join("\n"));
await send("Page.close"); process.exit(0);
