// 구역 소품 세기 (⑥ 6-4): 바위 수 · 무리 수 · 받침 위반   node tools/propcount.mjs [구역,…]
import { ZONES } from "../src/forge/zones.js";
const ids = (process.argv[2] ?? "g1_0,g0_m1,g1_1").split(",");
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Runtime.enable");
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(8000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
for (const zid of ids) {
  const z = ZONES.find((q) => q.id === zid);
  await ev(`window.__run.travelTo(${z.c0} * 32 + 90, 1, null, null)`);
  await sleep(2500);
  for (let i = 0; i < 130 && !(await ev("!window.__run.frLoad && !!window.__run.world")); i++) await sleep(1000);
  console.log(zid, await ev(`(() => { const s = new Set(), L = []; const w = window.__run.world; for (const C of w.loaded.keys()) { const p = w.gen.get(C)?.fine?.props; if (p && !s.has(p)) { s.add(p); L.push(...p); } }
    const B = L.filter((p) => p.k === "p_boulder"), big = B.filter((p) => p.s === 2);
    const cl = big.map((b) => L.filter((q) => (q.k === "p_boulder" || q.k === "p_rubble") && q !== b && Math.abs(q.x - b.x) < 230 && Math.abs(q.y - b.y) < 30).length);
    return JSON.stringify({ props: L.length, boulders: B.length, big: big.length, perCluster: cl, vars: [...new Set(B.map((b) => b.s + "/" + b.v))].length }); })()`));
}
await send("Page.close"); process.exit(0);
