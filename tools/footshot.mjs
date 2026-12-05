// 발 맞춤 확인 (⑥ 6-1): 첫 구역에서 주인공을 x마다 세워 발 둘레를 크게 찍는다
//   node tools/footshot.mjs <폴더> [dx=40] [n=14]
import fs from "node:fs";
const [out = "shots/foot", DX = "40", N = "14"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 200) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(8000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
await sleep(3000);
const x0 = await ev("(() => { const s = window.__run; s.player.hurt = () => {}; for (const e of s.enemies) e.aggro = false; return Math.round(s.player.body.x); })()");
const log = [];
// 비탈 자리 고르기: 둘레 땅 높이가 8px 넘게 바뀌는 x
const XS = await ev(`(() => { const s = window.__run, w = s.world, y0 = s.player.body.y, top = (x) => { for (let y = y0 - 400; y < y0 + 400; y++) if (w.solidAtPx(x, y)) return y; return 1e9; }, out = [];
  for (let x = ${x0} - 1500; x < ${x0} + 3000 && out.length < ${+N}; x += 6) { const a = top(x - 8), b = top(x + 8); if (a < 1e8 && b < 1e8 && Math.abs(a - b) >= 6 && Math.abs(a - b) < 40 && (!out.length || x - out[out.length - 1] > ${+DX})) out.push(x); } return out; })()`);
console.log("slopes", JSON.stringify(XS));
for (let i = 0; i < XS.length; i++) {
  const x = XS[i];
  await ev(`(() => { const s = window.__run, b = s.player.body; b.x = ${x}; b.y -= 260; b.vx = 0; b.vy = 0; })()`);
  await sleep(1800);
  const r = await ev(`(() => { const s = window.__run, p = s.player, cam = s.cameras.main, k = 1280 / cam.width; return [(p.body.x - cam.scrollX) * k, (p.body.y - cam.scrollY) * k, k, p.vdy ?? 0, p.body.onGround]; })()`);
  const [sx, sy, k, vd, og] = r;
  const s = await send("Page.captureScreenshot", { format: "png", clip: { x: sx - 30 * k, y: sy - 40 * k, width: 60 * k, height: 56 * k, scale: 2 } });
  fs.writeFileSync(`${out}/f${String(i).padStart(2, "0")}.png`, Buffer.from(s.result.data, "base64"));
  log.push(`${i} x${x} vdy ${vd} ground ${og}`);
}
console.log(log.join("\n"));
console.log("errors", errors.length, errors.slice(0, 3).join("\n"));
await send("Page.close"); process.exit(0);
