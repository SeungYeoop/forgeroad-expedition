// 무기 그림표: 게임에 올라간 w_<무기> 그림을 크게 (리메이크 비교용)
//   TEST_URL=… CDP=9333 node tools/weaponsheet.mjs [그림.png] [배율=8]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/", port = process.env.CDP || "9333";
const [out = "shots/weapons.png", scale = "8"] = process.argv.slice(2);
fs.mkdirSync(out.split("/").slice(0, -1).join("/") || ".", { recursive: true });
const created = await (await fetch(`http://127.0.0.1:${port}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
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
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await send("Runtime.enable");
  for (let i = 0; i < 160 && !(await ev("!!(window.__game && window.__game.textures.exists('w_scythe') && window.__FG.HERO_R && window.__FG.HERO_R())")); i++) await sleep(500);
  await sleep(1000);
  const r = await ev(`(async () => {
    const WA = await import("/src/forge/weaponart.js"), WG = await import("/src/forge/weapongrid.js"), Ht = window.__FG.HERO_R().PixelCanvas, S = ${Number(scale)};
    const arts = Object.keys(WG.WGRID), cols = 6, cw = 62, chh = 46;
    const c = document.createElement("canvas"); c.width = cw * S * cols; c.height = chh * S * Math.ceil(arts.length / cols) + 30 * S;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false;
    const gr = x.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, "#1c2a36"); gr.addColorStop(1, "#33404a"); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    arts.forEach((art, i) => {
      const b = WA.drawWeapon(Ht, { id: "tmp", art }, {}), ox = (i % cols) * cw * S + S, oy = Math.floor(i / cols) * chh * S + S;
      x.strokeStyle = "#45525c"; x.strokeRect(ox, oy, (cw - 2) * S, (chh - 2) * S);
      for (let yy = 0; yy < b.h; yy++) for (let xx = 0; xx < b.w; xx++) { const v = b.buf[yy * b.w + xx]; if (!(v >>> 24)) continue;
        x.fillStyle = "rgb(" + (v & 255) + "," + ((v >> 8) & 255) + "," + ((v >> 16) & 255) + ")"; x.fillRect(ox + (xx + 2) * S, oy + (yy + 3) * S, S, S); }
      x.fillStyle = "#c8d0d8"; x.font = (4 * S) + "px monospace"; x.fillText(art, ox + 2 * S, oy + (chh - 4) * S);
    });
    // 아이콘 줄 (24×24, 실제 칸처럼 어두운 바탕)
    const iy = chh * S * Math.ceil(arts.length / cols) + 3 * S;
    arts.forEach((art, i) => {
      const b = WA.drawWeaponIcon(Ht, art, 24), ox = i * 26 * S * 0.98 + S;
      x.fillStyle = "#1a1612"; x.fillRect(ox, iy, 24 * S, 24 * S);
      for (let yy = 0; yy < 24; yy++) for (let xx = 0; xx < 24; xx++) { const v = b.buf[yy * 24 + xx]; if (!(v >>> 24)) continue;
        x.fillStyle = "rgb(" + (v & 255) + "," + ((v >> 8) & 255) + "," + ((v >> 16) & 255) + ")"; x.fillRect(ox + xx * S, iy + yy * S, S, S); }
    });
    return c.toDataURL("image/png");
  })()`);
  if (typeof r !== "string" || r.startsWith("ERR")) throw new Error(r);
  fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64"));
  console.log(JSON.stringify({ out }));
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch(`http://127.0.0.1:${port}/json/close/` + created.id).catch(() => {});
}
