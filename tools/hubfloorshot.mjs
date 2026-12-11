// 거점 세 층 사진 (2026-12-11): 마을 광장 · 하늘 정원 · 지하 공방을 화면 폭씩 옮겨 가며 찍는다 + 층 오가기 확인
//   node tools/hubfloorshot.mjs <폴더> [층=ground,sky,under]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const out = process.argv[2] || "shots/hubfloors", FL = (process.argv[3] || "ground,sky,under").split(",");
fs.mkdirSync(out, { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => { const d = JSON.parse(ev.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); else if (d.method === "Runtime.consoleAPICalled" && /error|warn/.test(d.params.type)) errors.push(d.params.type + ": " + d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) errors.push(e.slice(0, 80) + " → " + (r.result.exceptionDetails.exception?.description ?? "").slice(0, 300)); return r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
const until = async (e, ms) => { for (let t = 0; t < ms; t += 300) { if (await ev(e)) return !0; await sleep(300); } return !1; };
const R = {};
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  await ev('window.__game.scene.start("Hub")');
  await until("!!(window.__hub && window.__hub.player)", 20000);
  await sleep(2000);
  for (const fl of FL) {
    if (fl !== (await ev("window.__hub.hubFloor"))) {
      await ev(`window.__hub.goFloor("${fl}")`);
      await until(`window.__hub.hubFloor === "${fl}" && window.__hub.player && !window.__hub.leaving`, 20000);
      await sleep(1800);
      R[fl + "_arrive"] = await ev("Math.round(window.__hub.player.x)");
      await shot(fl + "_0arrive");
    }
    R[fl] = await ev("window.__hub.facilities.map((f) => f.id + '@' + Math.round(f.x)).join(' ')");
    const W = await ev("window.__hub.cameras.main.getBounds().width");
    let k = 1;
    for (let x = 320; x < W + 320; x += 600) {
      await ev(`(() => { const h = window.__hub, c = h.cameras.main; h.player.body.x = ${Math.min(x, 99999)}; h.player.body.vx = 0; c.stopFollow(); c.centerOn(${x}, c.midPoint.y); })()`);
      await sleep(900);
      await shot(`${fl}_${k++}`);
      await ev("(() => { const h = window.__hub; h.cameras.main.startFollow(h.player.sprite, !0, 0.12, 0.12, 0, 60); })()");
    }
  }
} finally {
  console.log(JSON.stringify({ R, errors }, null, 1));
  ws.close();
  await fetch(`http://127.0.0.1:9333/json/close/${created.id}`).catch(() => {});
}
