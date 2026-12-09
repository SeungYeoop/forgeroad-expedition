// 거점 기술 검사: 모든 기본 기술·마법을 거점에서 한 번씩   node tools/hubskill.mjs
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [], warns = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); else if (d.method === "Runtime.consoleAPICalled" && /hub skill/.test(JSON.stringify(d.params.args))) warns.push(d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 220)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Runtime.enable"); await send("Page.bringToFront");
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(9000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Hub", {})'); await sleep(8000);
const ids = [...Array(20)].map((_, i) => "S" + String(i + 1).padStart(2, "0")).concat([...Array(32)].map((_, i) => "M" + String(i + 1).padStart(2, "0")));
let n = 0, cast = 0;
for (const k of ids) {
  const r = await ev(`(async () => { const d = window.__save.data.fr, h = window.__hub, M = "${k}"[0] === "M"; d.equip.s1 = M ? null : "${k}"; d.equip.magic = M ? "${k}" : null; d.owned = ["${k}"]; await new Promise(r => setTimeout(r, 250)); const s = h.player.skills, i = M ? 2 : 0; const f = h.fr; f && (f.mana = 999); h.player.body.x = h.dummy.body.x - 50; s.cds[i] = 0; s.cast(i, { aimX: h.dummy.body.x, aimY: h.dummy.body.y - 14 }); await new Promise(r => setTimeout(r, 900)); return [s.slots[i], +(s.cds[i] ?? 0).toFixed(1), h.dummy.window.length].join(); })()`);
  n++; /,0,/.test(r) || cast++; if (/ERR|,0,/.test(r)) console.log(k, r);
}
console.log("기술", n, "발동", cast, "루프", await ev("new Promise(r => { const t = window.__game.loop.frame; setTimeout(() => r(window.__game.loop.frame - t), 1500); })"));
// E 키 · 상호작용 · 가방 열고 닫기 뒤에도
await ev("window.__hub.panelOpen = null");
console.log("warn", warns.length, [...new Set(warns)].slice(0, 8).join("\n"));
console.log("errors", errors.length, [...new Set(errors)].slice(0, 5).join("\n"));
await send("Page.close"); process.exit(0);
