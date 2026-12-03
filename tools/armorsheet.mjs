// 갑옷 시트 (퀄리티 계획 1-8): 갑옷마다 한 줄, 등급 0~3 × (대기 · 달리기) — 망토·몸·뒷머리·앞팔을 합쳐서
//   node tools/armorsheet.mjs [그림.png] [배율=4]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [out = "shots/hero/armor.png", scale = "4"] = process.argv.slice(2);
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
    const R0 = window.__FG.HERO_R(), H = window.__FG.HERO, CH = await import("/src/forge/char.js"), S = ${Number(scale)};
    const ids = ["bare", ...R0.le.map((a) => a.id)];
    const poses = [H.ANIM.idle.f[0], H.ANIM.run.f[2]];
    const cw = 50, ch = 50, LW = 60;
    const c = document.createElement("canvas"); c.width = (LW + 8 * cw) * S; c.height = (ids.length * ch + 4) * S;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#2c3038"; x.fillRect(0, 0, c.width, c.height);
    const put = (buf, ox, oy) => { for (let y = 0; y < 48; y++) for (let X = 0; X < 48; X++) { const v = buf[y * 48 + X]; if (!(v >>> 24)) continue; x.fillStyle = "rgb(" + (v & 255) + "," + ((v >> 8) & 255) + "," + ((v >> 16) & 255) + ")"; x.fillRect((ox + X) * S, (oy + y) * S, S, S); } };
    ids.forEach((aid, row) => {
      const A = R0.He[aid] ?? R0.le.find((a) => a.id === aid) ?? R0.le[0], oy = row * ch + 2;
      x.fillStyle = "#e8e8e8"; x.font = (6 * S) + "px monospace"; x.fillText(aid, 3 * S, (oy + 26) * S);
      for (let tier = 0; tier < 4; tier++) poses.forEach((fi, pi) => {
        const L = { hair: "brown", beard: 1, ...A.look, tier }, P = CH.PARTS.paint(L, A.id);
        const F = H.drawHero(R0.ht, H.POSES[fi], L, A.id), J = F.J, ca = H.capeAt(J), ha = H.headAt(J);
        const cape = H.drawCape(R0.ht, "rest", 0, P), hair = H.drawHair(R0.ht, H.HAIR_STATES[0], 0, P, L, A.id);
        const o = new R0.ht(48, 48);
        A.id === "bare" || o.drawCanvas(cape, ca[0] - H.CA[0], ca[1] - H.CA[1]);
        o.drawCanvas(F.body, 0, 0), o.drawCanvas(hair, ha[0] - H.HA[0], ha[1] - H.HA[1]), o.drawCanvas(F.arm, 0, 0);
        const ox = LW + (tier * 2 + pi) * cw;
        x.fillStyle = tier % 2 ? "#454b58" : "#3d4350"; x.fillRect(ox * S, oy * S, 48 * S, 48 * S);
        put(o.buf, ox, oy);
      });
    });
    return { png: c.toDataURL("image/png") };
  })()`);
  if (typeof r === "string") throw new Error(r);
  fs.writeFileSync(out, Buffer.from(r.png.split(",")[1], "base64"));
  console.log(JSON.stringify({ out }));
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
