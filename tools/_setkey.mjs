// 설정창 키보드 스크롤 확인
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (k, code, vk) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await sleep(60); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(150); };
try {
  await send("Runtime.enable"); await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Hub", {})'); await sleep(8000);
  await ev("window.__hub.openSettings()"); await sleep(800);
  const hs = [];
  for (let i = 0; i < 12; i++) { await key("ArrowDown", "ArrowDown", 40); hs.push(await ev("(() => { const P = window.__hub.panelOpen; return P.sel + ':' + P.scroll; })()")); }
  for (let i = 0; i < 12; i++) { await key("ArrowUp", "ArrowUp", 38); }
  hs.push("up→" + (await ev("(() => { const P = window.__hub.panelOpen; return P.sel + ':' + P.scroll; })()")));
  console.log("hub", hs.join(" "));
  await ev("window.__hub.panelOpen.close(); window.__hub.panelOpen = null"); await sleep(300);
  await ev('window.__game.scene.stop("Hub"); window.__game.scene.start("Run")');
  for (let i = 0; i < 200; i++) { await sleep(300); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.hud && window.__run.hud())")) break; }
  await sleep(2000);
  await ev('window.__run.hud().openPause("settings")'); await sleep(500);
  const ps = [];
  const vis = `(() => { const h = window.__run.hud(); return h.modalSel + ':' + h.modalBtns.map((b, i) => b.b.objs ? (b.b.objs[0].visible ? 1 : 0) : 'b').join(''); })()`;
  for (let i = 0; i < 12; i++) { await ev("window.__run.hud().moveSel(1)"); ps.push(await ev(vis)); }
  console.log("pause", ps.join(" "));
  await ev("window.__run.hud().closeModal(!0)"); await sleep(300);
  console.log("wheel listeners after close", await ev("window.__run.hud().input.listenerCount('wheel')"));
} finally { console.log("errors", errors.slice(0, 4)); await send("Page.close"); process.exit(0); }
