// oxygen bubbles on 1st / 2nd / 3rd sortie: node tools/oxytest.mjs  (vite 5173, chrome 9333)
import fs from "node:fs";
fs.mkdirSync("shots/oxy", { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const G = (b) => ev(`(async () => { const m = await import("/src/forge/glue.js"); ${b} })()`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await send("Runtime.enable"); await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(2000); await ev("localStorage.clear(), location.reload()"); await sleep(3000);
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(4000);
  await ev('window.__game.scene.stop("Title"), window.__game.scene.start("Hub", {})'); await sleep(5000);
  for (const n of [1, 2, 3]) {
    await G('m.setHubDest("R"); window.__hub.scene.start("Run");'); await sleep(2500);
    for (let i = 0; i < 90; i++) { await sleep(1000); if (await ev("(() => { const s = window.__run; return !!(s && s.player && !s.frLoad && s.player.body.y > 0 && !s.cleaned); })()")) break; }
    await sleep(1500);
    // force "head under water" (physics rewrites it every frame)
    console.log(n, await G(`const s = window.__run; s.player.maxHp = s.player.hp = 1e5; Object.defineProperty(s.player.body, "headWater", { get: () => true, set() {}, configurable: true }); await new Promise(r => setTimeout(r, 4000)); return JSON.stringify({ oxy: +s.fr.oxy.toFixed(2), alive: !!s.frOxyG?.active, inList: s.children.list.includes(s.frOxyG), cmds: s.frOxyG?.commandBuffer?.length });`));
    const sh = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`shots/oxy/${n}.png`, Buffer.from(sh.result.data, "base64"));
    await G('const s = window.__run; m.settleLoot(s, true); s.cleanup(); s.scene.stop("Hud"); s.scene.start("Hub", {});'); await sleep(4500);
  }
} finally { console.log(JSON.stringify({ errors })); ws.close(); await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {}); }
