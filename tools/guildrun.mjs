// 길드: 실제 탐험에서 토벌 집계 · 사망 뒤 의뢰 유지 · 새로고침 뒤 유지 · 탐험 뒤 거점이 바깥으로 열리는지
//   node tools/guildrun.mjs   (서버를 새로 띄운 뒤 · 크롬 9333)
const url = process.env.TEST_URL || "http://localhost:5173/";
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
const boot = async () => { for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500); await sleep(4000); };
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await sleep(1500);
  await ev("localStorage.clear(), location.reload()");
  await sleep(3000);
  await boot();
  console.log("prep", await ev(`(async () => { const m = await import("/src/forge/glue.js"); const g = m._guild(); g.reg = 1; m._GU.refreshBoard(g); m._GU.accept(g, g.board[0].id); m._giveGold(1); window.__game.scene.stop("Title"); window.__game.scene.start("Hub", { hall: 1 }); return g.mine.length; })()`));
  await sleep(4000);
  await ev('window.__hub.scene.start("Run")');
  for (let i = 0; i < 120; i++) { await sleep(1000); if (await ev('(() => { const s = window.__game.scene.getScene("Run"); return !!(s && s.player && s.enemies && s.enemies.filter(e => !e.dead && e.def).length); })()')) break; }
  console.log("kill", await ev(`(async () => { const m = await import("/src/forge/glue.js"); const s = window.__game.scene.getScene("Run"), g = m._guild(); const e = s.enemies.find(e => !e.dead && e.def && m._GU.monster(e.def.id)); if (!e) return "no enemy " + s.enemies.map(x => x.def?.id); const q = { id: 999, kind: "hunt", mid: e.def.id, mon: e.def.name, n: 3, have: 0, gold: 10, fame: 10, due: 5, rank: 0, client: "farmer", text: "{m}", zid: "g1_0", zname: "x" }; g.mine.push(q); e.hp = 1; for (let k = 0; k < 20 && !e.dead; k++) { s.hitTarget(e, { dmg: 9999, source: "weapon", element: "phys" }); await new Promise(r => setTimeout(r, 200)); } return e.def.id + " dead " + e.dead + " have " + q.have; })()`));
  console.log("death", await ev(`(async () => { const m = await import("/src/forge/glue.js"); const s = window.__game.scene.getScene("Run"), g = m._guild(); const before = g.board.map(q => q.id).join(); m.settleLoot(s, false); return "sorties " + g.sorties + " mine " + g.mine.map(q => q.have + "/" + q.n + " due " + q.due).join(" | ") + " board changed " + (before !== g.board.map(q => q.id).join()) + " n " + g.board.length; })()`));
  await ev('window.__game.scene.stop("Run"), window.__game.scene.start("Hub")');
  await sleep(5000);
  console.log("hub outside?", await ev('window.__hub.facilities.map(f => f.id).slice(0, 3).join()'));
  await ev("location.reload()");
  await sleep(3000);
  await boot();
  console.log("reload", await ev(`(async () => { const g = JSON.parse(localStorage.forgeroad_save).fr.guild; return g.reg + " mine " + g.mine.map(q => q.have + "/" + q.n).join(" | ") + " board " + g.board.length; })()`));
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
