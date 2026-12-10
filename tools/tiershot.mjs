// 티어 화면 (2026-12-10): 탐험 가방에 티어 1~9 장비 · 전리품을 넣고 찍는다
//   node tools/tiershot.mjs <폴더>
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const out = process.argv[2] || "shots/tiershot";
fs.mkdirSync(out, { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => {
  const d = JSON.parse(ev.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) errors.push(e.slice(0, 80) + " → " + (r.result.exceptionDetails.exception?.description ?? "").slice(0, 200)); return r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
const VK = { KeyO: 79, KeyK: 75, KeyL: 76, KeyA: 65, KeyD: 68, Escape: 27, KeyQ: 81, Digit1: 49 };
const key = async (code, hold = 60) => {
  const k = code.replace(/^Key|^Digit/, "");
  await send("Input.dispatchKeyEvent", { type: "keyDown", code, key: k.length === 1 ? k.toLowerCase() : code, windowsVirtualKeyCode: VK[code] ?? 0 });
  await sleep(hold);
  await send("Input.dispatchKeyEvent", { type: "keyUp", code, key: k.length === 1 ? k.toLowerCase() : code, windowsVirtualKeyCode: VK[code] ?? 0 });
};
// 게임 좌표(640×360) → 화면(1280×720) 클릭
const click = async (gx, gy, button = "left") => {
  const x = gx * 2, y = gy * 2;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button, clickCount: 1, buttons: button === "left" ? 1 : 2 });
  await sleep(40);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button, clickCount: 1 });
};
const R = {};
const boot = async () => {
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  await ev('window.__game.scene.start("Hub")');
  for (let i = 0; i < 60 && !(await ev("!!(window.__hub && window.__hub.player)")); i++) await sleep(300);
  await sleep(2500);
};
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await boot();
  // 거점 대장간 · 갑옷 공방: 티어 고르기 표 (T1~T9)
  for (const id of ["forge", "armory"]) {
    await ev(`(() => { const h = window.__hub, f = h.facilities.find(q => q.id === "${id}"); h.player.x = f.x; h.panelOpen = f.open(); })()`);
    await sleep(1200);
    await ev("(() => { const p = window.__hub.panelOpen; p && p.pickGrade && p.pickGrade(9); p && p.pickSlot && p.pickSlot(0); })()");
    await sleep(600);
    await shot("shop_" + id);
    await ev("(() => { const h = window.__hub; h.panelOpen && h.panelOpen.close(); h.onPanelClose && h.onPanelClose(); })()");
    await sleep(500);
  }
  await ev("window.__hub.startRun()");
  for (let i = 0; i < 120 && !(await ev("!!(window.__run && window.__run.player && !window.__run.frLoad)")); i++) await sleep(500);
  await sleep(2500);
  R.add = await ev(`(async () => {
    const IT = await import("/src/forge/items.js"), LT = await import("/src/forge/loot.js");
    const fr = window.__run.fr; fr.bag.length = 0;
    const ids = ["W01", "W05", "A03", "S01", "M01", "G01", "W11", "A10", "W07"];
    ids.forEach((id, i) => { const it = IT.makeBase(id, i + 1); it && fr.bag.push(it); });
    const lids = Object.keys(LT.LOOT).filter((l) => !LT.LOOT[l].pouch);
    const seen = new Set();
    for (const l of lids) { const t = LT.lootTier(l); if (!seen.has(t)) { seen.add(t); fr.bag.push(LT.makeLoot(l, 3)); } }
    return fr.bag.map((it) => LT.tierOfItem(it));
  })()`);
  await key("Tab");
  await sleep(1500);
  await shot("bag");
  // 첫 칸에 마우스 → 상세창
  R.slots = await ev('(() => { const h = window.__game.scene.getScene("Hud"); const s = h.children.list.filter((o) => o.texture && /^alb_slot_t/.test(o.texture.key)); return s.slice(0, 3).map((o) => [o.x, o.y, o.texture.key]); })()');
  if (R.slots?.[0]) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: R.slots[0][0] * 2, y: R.slots[0][1] * 2 }); await sleep(700); await shot("detail"); }
} finally {
  console.log(JSON.stringify({ R, errors }, null, 1));
  ws.close();
}
