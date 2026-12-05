// 랜드마크 24 모아 보기 (⑥ 6-5)   node tools/lmsheet.mjs <png> [높이=220]
import fs from "node:fs";
const out = process.argv[2] ?? "shots/landmarks.png", HP = +(process.argv[3] ?? 220);
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
await send("Runtime.enable");
await new Promise((r) => setTimeout(r, 3000));
const url = await ev(`(async () => { const L = await import("/src/forge/landmarks.js?t=" + Date.now()); const ids = L.LANDMARK_ZONES, HP = ${HP};
  const cols = 6, cw = HP * 1.75, cv = document.createElement("canvas"); cv.width = cols * cw; cv.height = Math.ceil(ids.length / cols) * (HP + 14); const g = cv.getContext("2d"); g.fillStyle = "#2a3448"; g.fillRect(0, 0, cv.width, cv.height);
  ids.forEach((id, i) => { const r = L.landmark(id, Math.round(HP * L.lmDesign(id).hp)); const c2 = document.createElement("canvas"); c2.width = r.w; c2.height = r.h; c2.getContext("2d").putImageData(new ImageData(r.data, r.w, r.h), 0, 0);
    const x = (i % cols) * cw + cw / 2 - r.w / 2, y = Math.floor(i / cols) * (HP + 14) + HP + 6 - r.h; g.drawImage(c2, x, y); g.fillStyle = "#fff"; g.font = "10px sans-serif"; g.fillText(id, (i % cols) * cw + 4, Math.floor(i / cols) * (HP + 14) + 12); });
  return cv.toDataURL(); })()`);
if (!url.startsWith("data:")) { console.log(url); process.exit(1); }
fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); console.log("ok");
await send("Page.close"); process.exit(0);
