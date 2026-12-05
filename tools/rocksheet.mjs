// 바위 변형 모아 보기 (⑥ 6-4): p_boulder 크기 0~2 × 변형 0~3, 구역 팔레트 둘
//   node tools/rocksheet.mjs <png>
import fs from "node:fs";
const out = process.argv[2] ?? "shots/rocks.png";
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
await send("Runtime.enable");
await new Promise((r) => setTimeout(r, 3000));
const url = await ev(`(async () => { const { paintProp } = await import("/src/forge/natprops.js");
  const pals = [{ top: 0x5a9a3a, rock: 0x8a8478, acc: 0xffe060 }, { top: 0xeef4ff, rock: 0x7a8494, acc: 0xa0d0ff }];
  const cv = document.createElement("canvas"); cv.width = 4 * 110; cv.height = 6 * 70; const g = cv.getContext("2d"); g.fillStyle = "#28303c"; g.fillRect(0, 0, cv.width, cv.height);
  let row = 0;
  for (const pal of pals) for (let s = 0; s < 3; s++, row++) for (let v = 0; v < 4; v++) { const r = paintProp("p_boulder", s, v, pal, 1, 0); const w = r.w, h = r.h;
    const c2 = document.createElement("canvas"); c2.width = w; c2.height = h; c2.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(r.data), w, h), 0, 0); g.drawImage(c2, v * 110 + 55 - w / 2, row * 70 + 66 - h); }
  return cv.toDataURL(); })()`);
if (!url.startsWith("data:")) { console.log(url); process.exit(1); }
fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); console.log("ok");
await send("Page.close"); process.exit(0);
