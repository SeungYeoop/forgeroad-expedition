// 12/1 수정 검사: 홀 구조 · 승급장 · 지도 탁자 · 의뢰 목록 · Tab · Alt+Tab · 값 · 레벨 유지 · 상자 창   node tools/fix1201.mjs   (개발 서버 5173 · 크롬 9333)
import fs from "node:fs";
const out = "shots/fix1201";
fs.mkdirSync(out, { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const G = (body) => ev(`(async () => { const m = await import("/src/forge/glue.js"); const g = m._guild(), GU = m._GU; ${body} })()`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); console.log("shot", n); };
const key = async (k, code, vk) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await sleep(120); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const TAB = () => key("Tab", "Tab", 9), ESC = () => key("Escape", "Escape", 27), M = () => key("m", "KeyM", 77), V = () => key("v", "KeyV", 86);
const waitRun = async () => { for (let i = 0; i < 120; i++) { await sleep(1000); if (await ev("(() => { const s = window.__run; return !!(s && s.player && !s.frLoad && s.world && s.player.body.y > 0 && !s.cleaned); })()")) return; } console.log("run timeout"); };
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(2000);
  await ev("localStorage.clear(), location.reload()");
  await sleep(3000);
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(5000);
  await G(`g.reg = 1; g.first = 1; g.fame = 40; m._giveGold(5000); window.__game.scene.stop("Title"); window.__game.scene.start("Hub", { hall: 1 });`);
  await sleep(6000);
  await G(`g.mine = []; const add = (k) => { const q = GU.makeQuest(g, { kind: k, rank: 0, zid: "g1_0" }); q && g.mine.push(q); }; add("hunt"); add("deliver"); add("survey"); return g.mine.map(q => q.kind).join();`).then((r) => console.log("quests", r));
  const AT = { yard: 160, tavern: 480, board: 800, door: 1120, desk: 1440, appraise: 1760, map: 2080 };
  console.log("spawn", await ev("window.__hub.player.x"));
  for (const k of Object.keys(AT)) { await ev(`(() => { const h = window.__hub; h.player.body.x = ${AT[k]}; h.cameras.main.centerOn(${AT[k]}, 180); })()`); await sleep(1300); await shot("hall_" + k); }
  // 승급장 네 상태
  const yard = async (set, n) => { await G(`${set} const h = window.__hub; h.panelOpen?.close?.(); h.panelOpen = m.openGuildYard(h, () => (h.panelOpen = null));`); await sleep(1800); await shot(n); };
  await yard("g.rank = 0; g.fame = 40;", "yard_low");
  await yard("g.rank = 1; g.fame = 420; g.perks = [1]; g.duelCd = 0;", "yard_can");
  await yard("g.duelCd = 2;", "yard_rest");
  await yard("g.duelCd = 0; g.duelWon = 1;", "yard_won");
  await yard("g.duelWon = -1; g.rank = 6; g.fame = 12000; g.perks = [0,1,2,0,0,0];", "yard_top");
  await TAB();
  console.log("tab closes yard:", await ev("String(window.__hub.panelOpen)"));
  // 지도 탁자
  await G(`g.rank = 3; g.fame = 1000; g.perks = [0,1,0]; g.dg = []; for (let i = 0; i < 3; i++) GU.openDungeon(g); g.flood = { g0_1: 2 }; g.pack = { zid: "g1_0", zname: "", items: ["W01"], left: 2 }; m._save().seen = { g1_0: 1, g0_m1: 1, g0_1: 1, gm1_0: 1 }; const h = window.__hub; h.panelOpen = m.openGuildMap(h, () => (h.panelOpen = null));`);
  await sleep(6000); await shot("maptable");
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 760, y: 360 }); await sleep(400); await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 770, y: 362 }); await sleep(600); await shot("maptable_tip");
  await TAB(); console.log("tab closes map:", await ev("String(window.__hub.panelOpen)"));
  await TAB(); console.log("bag open", await G("return m.hubBagOpen(window.__hub)")); await sleep(500); await shot("hub_bag");
  await TAB(); console.log("bag closed", await G("return !m.hubBagOpen(window.__hub)"));
  await V(); console.log("destiny", await ev("!!window.__hub.frDestiny")); await TAB(); console.log("destiny closed", await ev("!window.__hub.frDestiny"));
  await ESC(); console.log("settings", await ev("!!window.__hub.panelOpen")); await TAB(); console.log("settings closed", await ev("!window.__hub.panelOpen"));
  // 거점 밖
  await ev('window.__hub.scene.restart({ from: "G" })'); await sleep(5000); await shot("hub_out");
  // 탐험
  await G(`g.dg = []; g.flood = {}; g.pack = null; const s = m._save(); s.owned = ["W01"]; s.equip.weapon = "W01"; s.bag = ["LT:pouch.s*2", "W05", "A02@2"]; m.setHubDest("R"); window.__hub.scene.start("Run");`);
  await sleep(2000); await waitRun(); await sleep(3500); await shot("run_quest");
  console.log("track", await ev("(() => { const t = window.__run.hud().frQuest; return JSON.stringify({ rows: t.list.map(r => [r.name, r.have, r.n]), tg: t.target && [t.target.label, Math.round(t.target.d), Math.round(t.target.x), Math.round(t.target.y)] }); })()"));
  // 값
  console.log("value", await G(`const s = window.__run; const R0 = s.fr.bag; return JSON.stringify(R0.map(it => [it.name, m.hubSellPrice(it.kind === "loot" ? "LT:" + it.lid + "*" + (it.count ?? 1) : it.tier === 0 ? (it.grade > 1 ? it.id + "@" + it.grade : it.id) : "")]));`));
  await TAB(); console.log("run bag", await ev("!!window.__run.hud().frBag"));
  await ev('window.__game.events.emit("blur")'); await sleep(700);
  console.log("blur with bag: bag", await ev("!!window.__run.hud().frBag"), "pause", await ev("!!window.__run.hud()._pauseOpen"));
  await shot("blur"); await TAB(); console.log("tab closes pause", await ev("!window.__run.hud()._pauseOpen"), "bag", await ev("!!window.__run.hud().frBag"));
  await ev('window.__game.events.emit("focus")'); await sleep(300);
  await M(); await sleep(1500); console.log("map", await ev("!!window.__run.hud().frMap")); await TAB(); console.log("map closed", await ev("!window.__run.hud().frMap"));
  await M(); await ESC(); console.log("esc map: map", await ev("!!window.__run.hud().frMap"), "pause", await ev("!!window.__run.hud()._pauseOpen"));
  await V(); await ESC(); console.log("esc destiny:", await ev("!!window.__run.hud().frDestiny"), "pause", await ev("!!window.__run.hud()._pauseOpen"));
  await TAB(); await ESC(); console.log("esc bag:", await ev("!!window.__run.hud().frBag"), "pause", await ev("!!window.__run.hud()._pauseOpen"));
  // 목표 표시 (화면 안)
  await G(`const s = window.__run, e = s.enemies.filter(e => !e.dead && GU.monster(e.def.id)).sort((a, b) => Math.abs(a.cx - s.player.cx) - Math.abs(b.cx - s.player.cx))[0]; const q = g.mine.find(q => q.kind === "hunt"); Object.assign(q, { mid: e.def.id, mon: e.def.name }); s.player.hp = s.player.maxHp = 1e6; s.player.body.x = e.cx - 150; s.player.body.y = e.body.y - 2;`);
  await sleep(1500); await shot("run_mark");
  // 의뢰 몬스터 잡기 + 레벨
  console.log("kill", await G(`const s = window.__run; let n = 0; const f0 = s.fx.text; let texts = []; s.fx.text = function (x, y, t) { texts.push(t); return f0.apply(this, arguments); }; s.player.maxHp = s.player.hp = 1e6; for (const e of s.enemies.slice(0, 8)) { e.hp = 1; s.hitTarget(e, { dmg: 99999, source: "weapon", element: "phys", dir: 1, noCrit: true }); n++; await new Promise(r => setTimeout(r, 150)); } s.gainXp(200); await new Promise(r => setTimeout(r, 1500)); return JSON.stringify({ n, texts, lv: s.build.level, sp: s.fr.sp, prog: m._save().prog });`));
  await shot("run_after");
  // 상자 창
  await G(`const s = window.__run; const o = s.evm.chest("t:1", s.player.cx, s.player.body.y, 0); s.evm.objs.push(o); s.frPickHeld = true; window.__c = o;`);
  await ev("(() => { const s = window.__run; for (const e of [...s.enemies]) e.remove(); s.enemies = []; s.fr.pickups.forEach(k => k.s.destroy()); s.fr.pickups = []; })()");
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "f", code: "KeyF", windowsVirtualKeyCode: 70 });
  await sleep(9000);
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "f", code: "KeyF", windowsVirtualKeyCode: 70 });
  await sleep(800);
  console.log("chest bag", await ev("!!window.__run.hud().frBag"));
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 100, y: 340 }); await sleep(300); await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 106, y: 344 }); await sleep(600); await shot("chest");
  await TAB();
  // 귀환
  await G(`const s = window.__run; m.settleLoot(s, true); s.cleanup(); s.scene.stop("Hud"); s.scene.start("Hub", {});`); await sleep(4500);
  console.log("after return", await G("return JSON.stringify(m._save().prog)"));
  await TAB(); await sleep(600); await shot("hub_bag_lv"); await TAB();
  await G(`m.setHubDest("R"); window.__hub.scene.start("Run");`); await sleep(2000); await waitRun(); await sleep(1500);
  console.log("second run lv", await ev("window.__run.build.level"), "xp", await ev("window.__run.build.xp"), "sp", await ev("window.__run.fr.sp"));
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
