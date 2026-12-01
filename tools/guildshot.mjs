// 길드 흐름 검사 + 화면: 거점 → 홀 → 등록 → 게시판 → 감정대 납품 → 도장 → 첫 무기 → 장부 → 나가기
//   node tools/guildshot.mjs <폴더>   (개발 서버 5173 · 크롬 9333)
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [out = "shots/guild"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => {
  const d = JSON.parse(ev.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); console.log("shot", n); };
// 게임 좌표(640×360) 클릭
const click = async (x, y, button = "left") => { const X = x * 2, Y = y * 2; await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: X, y: Y }); await sleep(120); await send("Input.dispatchMouseEvent", { type: "mousePressed", x: X, y: Y, button, clickCount: 1 }); await sleep(80); await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: X, y: Y, button, clickCount: 1 }); await sleep(250); };
const key = async (k, code, vk) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await sleep(120); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(200); };
const F = () => key("f", "KeyF", 70), ESC = () => key("Escape", "Escape", 27);
const at = (x) => ev(`(() => { const h = window.__hub; h.player.body.x = ${x}; h.player.body.vx = 0; h.cameras.main.centerOn(${x}, 180); })()`);
const hubReady = async () => { for (let i = 0; i < 80 && !(await ev("!!(window.__hub && window.__hub.player && window.__hub.sys.isActive() && !window.__hub.leaving)")); i++) await sleep(250); await sleep(1800); };
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(1500);
  await ev("localStorage.clear(), location.reload()");
  await sleep(3000);
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(4000);
  let t = Date.now();
  await ev('window.__game.scene.getScenes(true).forEach(s => s.scene.key !== "Hub" && s.scene.key !== "FrBagUI" && 0), window.__game.scene.stop("Title"), window.__game.scene.start("Hub")');
  await hubReady();
  console.log("hub ms", Date.now() - t);
  await at(1826); await sleep(900); await shot("1_out");
  t = Date.now(); await F(); await sleep(600); await hubReady(); console.log("hall ms", Date.now() - t);
  await shot("2_hall_a");
  await at(800); await sleep(1200); await shot("2_hall_b");
  await at(480); await sleep(1200); await shot("2_hall_c");
  // 접수대 등록
  await at(1440); await sleep(800); await F(); await sleep(1800); await shot("3_desk_new");
  await click(320, 200); await sleep(3600); await shot("3_desk_reg");
  console.log("reg", await ev("JSON.stringify(window.FG ? 0 : 1)"), await ev("(() => { const g = JSON.parse(localStorage.forgeroad_save).fr.guild; return g.reg + ' ' + g.board.length; })()"));
  await ESC(); await sleep(500);
  // 게시판
  await at(800); await sleep(800); await F(); await sleep(5000); await shot("4_board");
  const G = (e) => ev(`(() => { const g = JSON.parse(localStorage.forgeroad_save).fr.guild; return ${e}; })()`);
  const slots = JSON.parse(await G("JSON.stringify(g.board.map(q => [q.slot, q.kind]))"));
  const CELLS = [[0, 0, 80, 96], [0, 99, 82, 91], [84, 0, 120, 72], [86, 75, 116, 115], [207, 0, 74, 97], [206, 100, 76, 90], [285, 0, 108, 74], [286, 77, 104, 113], [396, 0, 64, 100], [393, 103, 67, 87]];
  const pos = (s) => [90 + CELLS[s][0] + CELLS[s][2] / 2, 72 + CELLS[s][1] + CELLS[s][3] / 2];
  const d = slots.find((s) => s[1] === "deliver"), h = slots.find((s) => s[1] === "hunt");
  await click(...pos(h[0])); await sleep(2500); await shot("5_sheet_hunt");
  await click(211 + 22 + 39, 31 + 286 - 23); await sleep(1500);
  await click(...pos(d[0])); await sleep(700); await shot("5_sheet_deliver");
  await click(211 + 22 + 39, 31 + 286 - 23); await sleep(1500); await shot("6_board_taken");
  console.log("mine", await G("g.mine.map(q => q.kind + q.n).join()"), "board", await G("g.board.length"));
  await ESC(); await sleep(400);
  // 납품: 전리품을 가방에 넣고 감정대
  console.log(await ev(`(() => { const s = window.__game.registry; const sv = window.__save ?? null; return String(!!sv); })()`));
  console.log("give", await ev(`(async () => { const m = await import("/src/forge/glue.js"); const d = m._save(), g = m._guild(); const q = g.mine.find(q => q.kind === "deliver"); (d.bag ??= []).push("LT:" + q.lid + "*" + (q.n + 2)); const k = g.mine.find(q => q.kind === "hunt"); for (let i = 0; i < k.n; i++) m._GU.noteKill(g, k.mid); return q.lid; })()`));
  await at(1760); await sleep(800); await F(); await sleep(1500); await shot("7_appraise");
  await click(470, 183, "right"); await sleep(900); await shot("7_appraise_full");
  await click(8 + 48, 30 + 140); await sleep(900); await shot("7_appraise_stamp"); await sleep(1800); await shot("7_appraise_done");
  console.log("after deliver", await G("g.done + ' fame ' + g.fame + ' pick ' + g.pick"), await ev("JSON.parse(localStorage.forgeroad_save).gold"));
  await ESC(); await sleep(500);
  await at(1440); await sleep(700); await F(); await sleep(1500); await shot("8_pick");
  await click(80 + 190, 18 + 208); await sleep(1500); await shot("9_papers");
  console.log("bag", await ev("JSON.stringify(JSON.parse(localStorage.forgeroad_save).fr.bag)"));
  await click(80 + 264, 18 + 178 + 25); await sleep(420); await shot("9_stamp"); await sleep(1600); await shot("9_after");
  await click(80 + 60, 18 + 210); await sleep(700); await shot("10_book");
  await ESC(); await sleep(300); await ESC(); await sleep(500);
  console.log("panel", await ev("String(window.__hub.panelOpen)"));
  t = Date.now(); await at(1120); await sleep(800); await F(); await sleep(600); await hubReady(); console.log("back ms", Date.now() - t, "x", await ev("window.__hub.player.x"));
  await shot("11_back");
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
