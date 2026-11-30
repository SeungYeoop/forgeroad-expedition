// 게시판 화면만: 의뢰인 7명 × 납품/토벌을 자리 배치 네 가지로 + 큰 의뢰서 7장
//   node tools/guildboard.mjs <폴더>   (개발 서버 5173을 새로 띄운 뒤 · 크롬 9333)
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
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(1500);
  await ev("localStorage.clear(), location.reload()");
  await sleep(3000);
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(4000);
  await ev('window.__game.scene.stop("Title"), window.__game.scene.start("Hub", { hall: 1 })');
  await sleep(4000);
  for (let v = 0; v < 4; v++) {
    const r = await ev(`(async () => { const m = await import("/src/forge/glue.js"); const g = m._guild(), C = Object.keys(m._GU.CLIENTS); g.reg = 1; g.sorties = ${v}; g.mine = []; g.board = [];
      for (let t = 0; g.board.length < 10 && t < 4000; t++) { const want = C[(g.board.length + ${v} * 3) % 7], q = m._GU.makeQuest(g, { kind: (g.board.length + ${v}) % 3 ? "hunt" : "deliver", rank: ${v} }); if (q && q.client === want) { q.slot = g.board.length; g.board.push(q); } }
      window.__hub.panelOpen?.close?.(); window.__hub.panelOpen = m.openGuildBoard(window.__hub, () => (window.__hub.panelOpen = null)); return g.board.map(q => q.client + q.kind).join(); })()`);
    await sleep(6500);
    await shot(`b${v}`);
    console.log(v, r);
  }
  for (let k = 0; k < 7; k++) {
    await ev(`(async () => { const m = await import("/src/forge/glue.js"); const g = m._guild(), C = Object.keys(m._GU.CLIENTS), W = window.__hub.panelOpen; const q = g.board.find(q => q.client === C[${k}]); W.sel = q ? { id: q.id } : null; W.render(); })()`);
    await sleep(700);
    await shot(`s${k}`);
  }
  // 접수대 3장 · 6장, 장부, 감정대 (긴 이름)
  for (const n of [3, 6]) {
    await ev(`(async () => { const m = await import("/src/forge/glue.js"); const g = m._guild(), C = Object.keys(m._GU.CLIENTS), hb = window.__hub; hb.panelOpen?.close?.(); g.rank = 6; g.mine = []; g.board = []; g.log = []; for (let t = 0; g.mine.length < ${n} && t < 9000; t++) { const q = m._GU.makeQuest(g, { rank: 4, kind: g.mine.length % 2 ? "deliver" : "hunt" }); if (q && q.client === C[(g.mine.length + ${n}) % 7]) { q.have = g.mine.length === 0 ? q.n : 1; g.mine.push(q); m._GU.log(g, m._GU.title(q) + ", " + m._GU.CLIENTS[q.client].name); } } hb.panelOpen = m.openGuildDesk(hb, () => (hb.panelOpen = null)); })()`);
    await sleep(6000);
    await shot(`desk${n}`);
  }
  await ev('(() => { const W = window.__hub.panelOpen; W.sel = { book: 1 }; W.render(); })()');
  await sleep(700);
  await shot("book6");
  await ev(`(async () => { const m = await import("/src/forge/glue.js"); const hb = window.__hub; hb.panelOpen.close(); m.openGuildBoard && 0; hb.panelOpen = m.openGuildBoard(hb, () => (hb.panelOpen = null)); })()`);
  await sleep(2500);
  await shot("rail6");
  await ev(`(async () => { const m = await import("/src/forge/glue.js"); const hb = window.__hub, g = m._guild(); hb.panelOpen.close(); const LT = await import("/src/forge/loot.js"); const L = Object.values(LT.LOOT).filter(x => x.mid).sort((a, b) => b.name.length - a.name.length).slice(0, 6); g.mine = L.map((x, i) => ({ id: 900 + i, kind: "deliver", lid: x.lid, mid: x.mid, mon: x.monster, n: 5, have: i, gold: 50, fame: 9, due: null, rank: 0, client: "monk", text: "{l}", zid: x.zid, zname: x.zname })); m.openAppraiseHub(hb); })()`);
  await sleep(2500);
  await shot("trays");
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
