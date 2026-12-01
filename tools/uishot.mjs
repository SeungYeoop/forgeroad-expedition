// 모든 창 찍기: node tools/uishot.mjs <폴더> [off]   (개발 서버 5173 · 크롬 9333)  off = 창 색 보정 없이
import fs from "node:fs";
const [out = "shots/ui", off, only] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { if (off === "off") await ev(`for (const s of window.__game.scene.scenes) ["FrBagUI","Hud"].includes(s.sys.settings.key) && s.cameras?.main?.resetPostPipeline()`), await sleep(500); const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); console.log("shot", n); };
const G = (b) => ev(`(async () => { const m = await import("/src/forge/glue.js"), h = window.__hub, d = m._save(); ${b} })()`).then((r) => r && console.log(r));
const key = async (k, code, vk) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await sleep(120); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(2500); };
try {
await send("Runtime.enable"); await send("Page.bringToFront");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await sleep(1500); await ev("localStorage.clear(), location.reload()"); await sleep(3000);
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(9000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Hub", {})'); await sleep(9000);
await G(`m._giveGold(43210); d.bag = ["W01","W02@3","A02@2","S02","M01@4","M05","G03","STONE*7","LT:gm_wolf.hide*12","LT:gm_boar.horn*3","LT:pouch.m*2"].concat(Object.keys(m._LOOTK ?? {}).slice(0,6)); d.equip.weapon = "W05@2"; d.equip.armor = "A01"; d.owned = ["W03","A04","S01","M09","W14@5"]; const g = m._guild(); g.reg = 1; g.first = 1; g.rank = 3; g.fame = 1200; g.perks = [0,1,2]; g.board = []; m._GU.refreshBoard?.(g, 0); for (let i = 0; i < 3; i++) m._GU.openDungeon(g);`);
const F = async (n, id, wait = 3500) => { if (only && !only.split(",").includes(n)) return; await ev(`(() => { const h = window.__hub, f = h.facilities.find(f => f.id === "${id}"); h.panelOpen = f.open(); })()`).then((r) => r && console.log(n, r)); await sleep(wait); await shot(n); await ev(`(() => { const h = window.__hub; h.panelOpen?.close?.(); h.panelOpen = null; })()`); await key("Escape", "Escape", 27); };
if (!only || /bag/.test(only)) { await key("Tab", "Tab", 9); await shot("bag"); await key("Tab", "Tab", 9); }
await F("forge", "forge"); await F("lab", "lab"); await F("wardrobe", "wardrobe"); await F("fuse", "fuse"); await F("market", "market"); await F("board", "board");
if (!only || /destiny/.test(only)) { await key("v", "KeyV", 86); await shot("destiny"); await key("v", "KeyV", 86); }
console.log(await ev('window.__hub.facilities.map(f=>f.id).join()'));
await ev('window.__game.scene.start("Hub", { hall: 1 })'); await sleep(8000);
for (const [n, f] of [["gBoard", "guildBoard"], ["gDesk", "guildDesk"], ["gAppraise", "guildAppraise"], ["gTavern", "guildTavern"], ["gMap", "guildMap"], ["gYard", "guildYard"], ["gPlates", "guildPlates"]]) await F(n, f, 4500);
} finally { console.log("errors", errors.slice(0, 4)); await send("Page.close"); process.exit(0); }
