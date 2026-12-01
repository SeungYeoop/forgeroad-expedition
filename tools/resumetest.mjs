// 나갔다 들어오기 검사: 탐험 중 새로고침 → 이어 하기 → 짐·골드·자리·운명 보드가 그대로인지 · 로딩 화면 사진   node tools/resumetest.mjs  (5173 · 9333)
import fs from "node:fs";
fs.mkdirSync("shots/resume", { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400)); else if (d.method === "Page.javascriptDialogOpening") send("Page.handleJavaScriptDialog", { accept: true }); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`shots/resume/${n}.png`, Buffer.from(s.result.data, "base64")); };
const boot = async () => { await sleep(3000); for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500); for (let i = 0; i < 60 && !(await ev("window.__game.scene.isActive('Title')")); i++) await sleep(500); await sleep(4000); };
const ready = async () => { for (let i = 0; i < 160; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; } await sleep(2500); };
const st = () => ev(`(() => { const s = window.__run, f = s.fr; return JSON.stringify({ zone: s.currentRegion().name, x: s.world.gtx(s.player.x), y: Math.round(s.player.body.y), hp: s.player.hp, gold: s.run.gold, kills: s.run.kills, bag: f.bag.map(i => i.name + (i.count ? "x" + i.count : "")), eq: Object.values(f.equip).map(i => i && i.name + i.grade), killed: s.killed.size, lv: s.build.level, fame: window.__save.data.destiny && Object.keys(window.__save.data.destiny).length, best: window.__save.data.codex && Object.keys(window.__save.data.codex).length }); })()`);
try {
  await send("Runtime.enable"); await send("Page.enable"); await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(1000); await ev("window.__game && (window.__game.destroy(true), 1)"); await ev("localStorage.clear(); location.reload()"); await boot();
  console.log("label", await ev("window.__game.scene.getScene('Title').menu[0].label"));
  await ev(`(() => { const d = window.__save.data; d.fr.bag = ["W02@3","STONE*7","M01@4"]; d.fr.equip.weapon = "W05@2"; d.fr.equip.armor = "A01"; d.fr.owned = ["W05@2","A01"]; d.destiny = { "c:warrior": 500, "l:warrior:베기 무기": 500 }; d.codex = { gm_wolf: 3 }; window.__save.write(); const t = window.__game.scene.getScene("Title"); t.scene.start("Run"); })()`);
  await sleep(1200); await shot("load"); await ready();
  await ev(`(() => { const s = window.__run; s.player.hurt = () => {}; s.run.gold = 777; const e = s.spawnEnemy("gm_slime", s.player.cx + 30, s.player.body.y - 2, {}); e && s.hitTarget(e, { dmg: 1e6, element: "phys", knock: 0, dir: 1, source: "weapon" }); s.travelTo(s.world.gtx(s.player.x) + 60, 1, null, null); s.player.hp = 61; })()`);
  await sleep(9000);
  console.log("전", await st());
  await ev("location.reload()"); await boot(); await shot("title");
  console.log("label", await ev("window.__game.scene.getScene('Title').menu[0].label"));
  await ev("window.__game.scene.getScene('Title').go()"); await sleep(1500); await shot("load2"); await ready();
  console.log("후", await st()); await shot("after");
  // 쓰러지면 이어 하기가 없어야 한다
  await ev("window.__run.player.hp = 0, window.__run.player.die()"); await sleep(9000);
  await ev("location.reload()"); await boot();
  console.log("죽은 뒤", await ev("window.__game.scene.getScene('Title').menu[0].label"), await ev("JSON.stringify(window.__save.data.fr.bag) + JSON.stringify(window.__save.data.fr.equip) + JSON.stringify(window.__save.data.destiny)"));
} finally { console.log("errors", errors.slice(0, 4)); await send("Page.close"); process.exit(0); }
