// 망토·뒷머리 시트 (퀄리티 계획 1-3): 상태마다 한 줄, 대기 몸에 실제처럼 붙여서 + 망토만
//   node tools/clothsheet.mjs [그림.png] [갑옷,…=cloth,leather,steel] [배율=4]
//   왼쪽 = 몸에 붙인 모습(망토 · 몸 · 뒷머리 · 앞팔, 발바닥 줄 아래 자름) · 오른쪽 = 망토 겹만
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [out = "shots/hero/cloth.png", armors = "cloth,leather,steel", scale = "4"] = process.argv.slice(2);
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
    const ids = ${JSON.stringify(armors)}.split(",");
    const rows = [];
    for (const aid of ids) {
      const A = R0.He[aid] ?? R0.le[0], L = { hair: "brown", beard: 1, ...A.look }, P = CH.PARTS.paint(L, A.id);
      // 상태마다 어울리는 몸 장: 대기 · 달리기 · 점프 등
      const bodyOf = { rest: H.ANIM.idle.f[0], weak: H.ANIM.run.f[1], strong: H.ANIM.dash.f[1], up: H.ANIM.fall.f[0], down: H.ANIM.rise.f[0], wrap: H.ANIM.stop.f[1], water: H.ANIM.apex.f[0], lying: H.ANIM.idle.f[0] };
      for (const st of H.CAPE_STATES) rows.push({ aid, A, L, P, st, fi: bodyOf[st] });
    }
    const cw = 50, ch = 50, LW = 64;
    const c = document.createElement("canvas"); c.width = (LW + 6 * cw + 8) * S; c.height = (rows.length * ch + 60) * S;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#2c3038"; x.fillRect(0, 0, c.width, c.height);
    const put = (buf, ox, oy, cut = 99) => { for (let y = 0; y < Math.min(48, cut); y++) for (let X = 0; X < 48; X++) { const v = buf[y * 48 + X]; if (!(v >>> 24)) continue; x.fillStyle = "rgb(" + (v & 255) + "," + ((v >> 8) & 255) + "," + ((v >> 16) & 255) + ")"; x.fillRect((ox + X) * S, (oy + y) * S, S, S); } };
    let t0 = performance.now(), n = 0;
    rows.forEach((R, row) => {
      const oy = row * ch + 2;
      x.fillStyle = "#e8e8e8"; x.font = (6 * S) + "px monospace"; x.fillText(R.aid, 3 * S, (oy + 18) * S); x.fillText(R.st, 3 * S, (oy + 28) * S);
      const F = H.drawHero(R0.ht, H.POSES[R.fi], R.L, R.A.id), J = F.J, ca = H.capeAt(J), ha = H.headAt(J);
      for (let k = 0; k < 3; k++) {
        const ox = LW + k * cw;
        x.fillStyle = "#454b58"; x.fillRect(ox * S, oy * S, 48 * S, 48 * S);
        x.fillStyle = "#5a6070"; x.fillRect(ox * S, (oy + 47) * S, 48 * S, S);
        const cape = H.drawCape(R0.ht, R.st, k, R.P); n++;
        const hk = { rest: [0, k % 2], weak: [1, 0], strong: [1, k % 2], up: [2, k % 2], down: [0, 0], wrap: [3, k % 2], water: [2, 0], lying: [0, 0] }[R.st];
        const hair = H.drawHair(R0.ht, H.HAIR_STATES[hk[0]], hk[1], R.P, R.L, R.A.id);
        const o = new R0.ht(48, 48);
        R.A.id === "bare" || o.drawCanvas(cape, ca[0] - H.CA[0], ca[1] - H.CA[1]);
        o.drawCanvas(F.body, 0, 0), o.drawCanvas(hair, ha[0] - H.HA[0], ha[1] - H.HA[1]), o.drawCanvas(F.arm, 0, 0);
        put(o.buf, ox, oy);
        // 망토만
        const ox2 = LW + 3 * cw + 8 + k * cw;
        x.fillStyle = "#3a404c"; x.fillRect(ox2 * S, oy * S, 48 * S, 48 * S);
        put(cape.buf, ox2, oy);
        x.fillStyle = "#ffe040"; x.fillRect((ox2 + H.CA[0]) * S, (oy + H.CA[1]) * S, S / 2, S / 2);
      }
    });
    return { png: c.toDataURL("image/png"), msPerCape: Math.round(((performance.now() - t0) / n) * 100) / 100 };
  })()`);
  if (typeof r === "string") throw new Error(r);
  fs.writeFileSync(out, Buffer.from(r.png.split(",")[1], "base64"));
  console.log(JSON.stringify({ out, msPerCape: r.msPerCape }));
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
