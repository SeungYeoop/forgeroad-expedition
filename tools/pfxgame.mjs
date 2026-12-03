// 속성 묶음 게임 속 확인 (② 2-4): 10종을 장면에서 굽고(걸린 ms) 터짐 · 장판 · 발사체를 주인공 앞에 띄워 찍는다
//   node tools/pfxgame.mjs [사진 폴더 = shots/pfxgame]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const outDir = process.argv[2] ?? "shots/pfxgame";
fs.mkdirSync(outDir, { recursive: true });
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (file, clip) => { const s = await send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } }); fs.writeFileSync(file, Buffer.from(s.result.data, "base64")); };
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await ev('window.__devUnlock = 1; window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(2000);
  await ev(`(() => { window.__FG.travel(window.__run, "g1_0", "L"); return 1; })()`);
  for (let i = 0; i < 400; i++) { await sleep(250); if (await ev("!window.__run.frLoad && !window.__run.zoneBusy")) break; }
  await sleep(2000);
  const r = await ev(`(async () => {
    const sc = window.__run, p = sc.player, PFX = await import("/src/forge/pfx.js"), t0 = performance.now(), ms = {};
    for (const el of PFX.ELS) { const a = performance.now(); for (const part of ["burst", "field", "proj"]) for (const s of [0, 1, 2]) PFX.ensure(sc, el, part, s); ms[el] = Math.round(performance.now() - a); }
    window.__PFX = PFX;
    const cam = sc.cameras.main;
    return { total: Math.round(performance.now() - t0), ms, px: Math.round(p.cx - cam.scrollX), py: Math.round(p.body.y - cam.scrollY) };
  })()`);
  console.log(JSON.stringify(r));
  for (const [k, part] of [[0, "burst"], [1, "field"], [2, "proj"]]) {
    await ev(`(() => { const sc = window.__run, p = sc.player, PFX = window.__PFX; PFX.ELS.forEach((el, i) => { const x = p.cx - 40 + i * 44, y = p.body.y - (${JSON.stringify(part)} === "field" ? 0 : 30); PFX.play(sc, el, ${JSON.stringify(part)}, 1, x, y, { dur: 3 }); ${JSON.stringify(part)} === "burst" && PFX.play(sc, el, "burst", 0, x, y - 50); }); return 1; })()`);
    await sleep(part === "burst" ? 250 : 400);
    await shot(`${outDir}/${part}.png`, { x: 0, y: 0, width: 1280, height: 720 });
    await sleep(3500);
  }
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 12) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
