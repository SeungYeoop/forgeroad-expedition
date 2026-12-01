// 상점 진열 목록 끌기 검사: node tools/shopdrag.mjs   (개발 서버 5173 · 크롬 9333)
import fs from "node:fs";
fs.mkdirSync("shots/shopdrag", { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const M = (type, x, y, o = {}) => send("Input.dispatchMouseEvent", { type, x: x * 2, y: y * 2, ...o });
const drag = async (x0, y0, x1, y1) => { await M("mouseMoved", x0, y0); await sleep(150); await M("mousePressed", x0, y0, { button: "left", buttons: 1, clickCount: 1 }); for (let i = 1; i <= 8; i++) { await M("mouseMoved", x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8, { button: "left", buttons: 1 }); await sleep(60); } await M("mouseReleased", x1, y1, { button: "left", clickCount: 1 }); await sleep(250); };
const st = (t) => ev("(() => { const P = window.__hub.panelOpen; return JSON.stringify({ off: P.off, sel: P.sel, n: P.count(), det: P.detOff, detMax: P.detMax }); })()").then((r) => console.log(t, r));
try {
  await send("Runtime.enable"); await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(2000); await ev("localStorage.clear(), location.reload()"); await sleep(3000);
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(4000);
  await ev('window.__game.scene.stop("Title"), window.__game.scene.start("Hub", {})'); await sleep(5000);
  await ev(`(async () => { const m = await import("/src/forge/glue.js"); m._giveGold(99999); const s = m._save(); s.shop = ["W05", "W03", "W06", "W07", "W08", "W09", "W10", "W11", "W12", "W13"].filter(k => m._IT.BASE[k]).map(k => ({ key: k, price: 220 })); const h = window.__hub; h.panelOpen = h.facilities.find(f => f.id === "forge").open(); })()`);
  await sleep(1200); await st("open");
  await drag(200, 270, 200, 150); await st("drag list up 120 (off 4, sel 0)");
  await drag(200, 120, 200, 260); await st("drag list down (off 0)");
  const r = JSON.parse(await ev("JSON.stringify(window.__hub.panelOpen.listBox.rail)"));
  await drag(r.x + 2, r.ty + 5, r.x + 2, r.y + r.h); await st("drag thumb to end");
  await M("mouseMoved", 200, 200); await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 400, y: 400, deltaX: 0, deltaY: -120 }); await sleep(300); await st("wheel up 1");
  const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync("shots/shopdrag/a.png", Buffer.from(s.result.data, "base64"));
  await drag(200, 200, 201, 201); await st("click row picks");
  const d = JSON.parse(await ev("JSON.stringify(window.__hub.panelOpen.detBox)"));
  await drag(d.x + 40, d.y + d.h - 6, d.x + 40, d.y + 4); await st("drag details"); console.log(JSON.stringify(d), await ev("JSON.stringify([window.__hub.panelOpen.grab, window.__hub.panelOpen.grade, window.__hub.panelOpen.detKey, window.__hub.panelOpen.detBox])")); await drag(d.x + 40, d.y + 60, d.x + 40, d.y + 30); await st("drag details 30");
  await ev("window.__hub.panelOpen.close()"); await drag(200, 270, 200, 150);
  console.log("closed ok", await ev("String(window.__hub.panelOpen)"));
} finally { console.log(JSON.stringify({ errors })); ws.close(); await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {}); }
