// 설정창 · 미니맵 찍기: node --import ./tools/json-hook.mjs tools/_setmini.mjs <폴더> [구역id,x칸,y칸;...]
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
const [out = "shots/setmini", spec = ""] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n, clip) => { const s = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); console.log("shot", n); };
const wheel = async (x, y, dy) => { await send("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY: dy }); await sleep(300); };
try {
  await send("Runtime.enable"); await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  const parts = (process.env.ONLY ?? "hub,pause,mini").split(",");
  if (parts.includes("hub")) {
    await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Hub", {})'); await sleep(8000);
    await ev("window.__hub.openSettings()"); await sleep(1500);
    await shot("hub_set");
    await wheel(640, 360, 300); await wheel(640, 360, 300); await sleep(500); await shot("hub_set_scrolled");
    await ev("window.__hub.panelOpen?.close?.(); window.__hub.panelOpen = null"); await sleep(500);
  }
  await ev('window.__game.scene.stop("Hub"); window.__game.scene.start("Run")');
  for (let i = 0; i < 200; i++) { await sleep(300); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.hud && window.__run.hud())")) break; }
  await sleep(2500);
  if (parts.includes("pause")) {
    await ev('window.__run.hud().openPause("settings")'); await sleep(1200);
    await shot("pause_set");
    await wheel(640, 360, 300); await wheel(640, 360, 300); await sleep(500); await shot("pause_set_scrolled");
    await ev("window.__run.hud().closeModal(!0)"); await sleep(800);
  }
  if (parts.includes("mini")) {
    const pts = spec.split(";").filter(Boolean);
    if (!pts.length) pts.push("");
    for (const p of pts) {
      if (p) {
        const [zid, xc, yc] = p.split(","), C0 = ZONES.find((q) => q.id === zid).c0, x = xc * 8, y = yc * 8;
        await ev(`(() => { const sc = window.__run; sc.player.iframes = 1e9; sc.travelTo(${C0} * 32 + Math.floor(${x} / 16), 1, null, ${y}); })()`);
        await sleep(1500);
        for (let i = 0; i < 28 && !(await ev("!!window.__run.player.body?.onGround")); i++) await sleep(250);
      }
      await sleep(2500);
      const nm = p ? p.split(",")[0] : "start";
      await shot(`mini_${nm}`);
      await shot(`mini_${nm}_crop`, { x: 1280 - 300, y: 720 - 300, width: 300, height: 300 });
      for (const [zi, tag] of [[3, "all"], [0, "in"]]) {
        await ev(`(() => { const h = window.__run.hud(), M = h.frMini; M.zi = ${zi}; M.cx = -1e9; M.t = 0; })()`); await sleep(600);
        await shot(`mini_${nm}_${tag}`, { x: 1280 - 300, y: 720 - 300, width: 300, height: 300 });
      }
      await ev(`(() => { const h = window.__run.hud(), M = h.frMini; M.zi = 1; M.cx = -1e9; M.t = 0; })()`);
    }
  }
} finally { console.log("errors", errors.slice(0, 4)); await send("Page.close"); process.exit(0); }
