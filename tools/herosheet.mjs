// 주인공 동작 시트: 동작마다 한 줄 (세 겹 합친 그림 · 발바닥 줄 · 손 점)
//   node tools/herosheet.mjs [그림.png] [갑옷=cloth] [배율=4] [동작,…]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [out = "shots/hero/sheet.png", armor = "cloth", scale = "4", only = ""] = process.argv.slice(2);
fs.mkdirSync(out.replace(/[^/\\]+$/, ""), { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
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
  for (let i = 0; i < 160 && !(await ev("!!(window.__game && window.__FG && window.__FG.HERO_R && window.__FG.HERO_R() && window.__FG.HERO.POSES.length)")); i++) await sleep(500);
  await sleep(1500);
  const r = await ev(`(async () => {
    const R0 = window.__FG.HERO_R(), H = window.__FG.HERO, S = ${Number(scale)};
    const A = R0.He[${JSON.stringify(armor)}] ?? R0.le[0], L = { hair: "brown", beard: 1, ...A.look };
    const only = ${JSON.stringify(only)}.split(",").filter(Boolean);
    const names = Object.keys(H.ANIM).filter((n) => !only.length || only.includes(n));
    const maxF = Math.max(...names.map((n) => H.ANIM[n].f.length)), LW = 70;
    const c = document.createElement("canvas"); c.width = (LW + maxF * 50) * S; c.height = names.length * 52 * S;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#2c3038"; x.fillRect(0, 0, c.width, c.height);
    let t0 = performance.now(), nF = 0;
    names.forEach((n, row) => {
      const an = H.ANIM[n], oy = row * 52 + 2;
      x.fillStyle = "#e8e8e8"; x.font = (8 * S) + "px monospace"; x.fillText(n, 4 * S, (oy + 26) * S); x.font = (5 * S) + "px monospace"; x.fillText(an.f.length + "장 " + an.ms + "ms" + (an.loop ? " 반복" : ""), 4 * S, (oy + 36) * S);
      an.f.forEach((fi, k) => {
        const ox = LW + k * 50;
        x.fillStyle = "#454b58"; x.fillRect(ox * S, oy * S, 48 * S, 48 * S);
        x.fillStyle = "#5a6070"; x.fillRect(ox * S, (oy + 47) * S, 48 * S, S); // 발바닥 줄
        const F = H.drawHero(R0.ht, H.POSES[fi], L, A.id), b = H.composite(R0.ht, F).buf; nF++;
        for (let y = 0; y < 48; y++) for (let X = 0; X < 48; X++) { const v = b[y * 48 + X]; if (!(v >>> 24)) continue; x.fillStyle = "rgb(" + (v & 255) + "," + ((v >> 8) & 255) + "," + ((v >> 16) & 255) + ")"; x.fillRect((ox + X) * S, (oy + y) * S, S, S); }
        x.fillStyle = "#ffe040"; x.fillRect((ox + F.hand[0]) * S + S / 4, (oy + F.hand[1]) * S + S / 4, S / 2, S / 2);
        x.fillStyle = "#40e0ff"; x.fillRect((ox + 24) * S, (oy + 47) * S, S / 2, S);
      });
    });
    return { png: c.toDataURL("image/png"), msPerFrame: Math.round(((performance.now() - t0) / nF) * 100) / 100, frames: H.POSES.length };
  })()`);
  if (typeof r === "string") throw new Error(r);
  fs.writeFileSync(out, Buffer.from(r.png.split(",")[1], "base64"));
  console.log(JSON.stringify({ out, frames: r.frames, msPerFrame: r.msPerFrame }));
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
