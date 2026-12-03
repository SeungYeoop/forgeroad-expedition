// 거점 상점 사진: 대장간(무기) 등 상점 창을 열어 목록 위 · 아래를 찍는다
//   node tools/shopshot.mjs [종류 = weapon] [사진 앞이름 = shots/shop]  · 목록 수와 콘솔 오류 수 출력
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [kind = "weapon", out = "shots/shop"] = process.argv.slice(2);
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => {
  const d = JSON.parse(e.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (file) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(file, Buffer.from(s.result.data, "base64")); };
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(8000);
  await ev('window.__game.scene.stop("Title"), window.__game.scene.start("Hub", {}), 1');
  for (let i = 0; i < 120; i++) { await sleep(500); if (await ev('!!(window.__game.scene.getScene("Hub")?.h2)')) break; }
  await sleep(3000);
  const n = await ev(`(() => { const h = window.__game.scene.getScene("Hub"); const S = new (window.__FG.panels().FrShop)(h, () => {}, [${JSON.stringify(kind)}], "상점"); window.__shop = S; return S.count(); })()`);
  console.log("목록", n);
  await sleep(1500);
  await shot(`${out}_top.png`);
  await ev("(() => { const S = window.__shop; S.sel = S.count() - 1; S.scrollList?.(99); S.render(); return 1; })()");
  await sleep(1000);
  await shot(`${out}_end.png`);
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 10) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
