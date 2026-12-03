// 주인공 옛 그림(char.js 32×32) ↔ 새 관절 그림(hero.js 48×48) 겹쳐 비교
//   node tools/herocmp.mjs [그림.png] [갑옷=cloth] [배율=4]
//   장마다 [옛 | 새 | 겹침(옛만 빨강 · 새만 하늘 · 같이 흰색)] + 숫자: 겹침 비율(IoU), 무게중심 차이, 앞손 차이
//   새 그림 시트도 같이 뽑는다: <그림>_sheet.png (세 겹 합친 것 · 겹마다 줄)
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [out = "shots/hero/cmp.png", armor = "cloth", scale = "4"] = process.argv.slice(2);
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
  for (let i = 0; i < 160 && !(await ev("!!(window.__game && window.__FG && window.__FG.HERO_R && window.__FG.HERO_R())")); i++) await sleep(500);
  await sleep(1500);
  const r = await ev(`(async () => {
    const R0 = window.__FG.HERO_R(), H = window.__FG.HERO, CH = await import("/src/forge/char.js");
    const A = R0.He[${JSON.stringify(armor)}] ?? R0.le[0], L = { hair: "brown", beard: 1, ...A.look }, S = ${Number(scale)};
    const N = R0.As.length, cols = 6, cw = 48 * 3 + 12, ch = 48 + 14;
    const c = document.createElement("canvas"); c.width = cols * cw * S; c.height = Math.ceil(N / cols) * ch * S;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#3a3f4a"; x.fillRect(0, 0, c.width, c.height);
    const stats = [];
    const put = (buf, ox, oy) => { for (let y = 0; y < 48; y++) for (let X = 0; X < 48; X++) { const v = buf[y * 48 + X]; if (!(v >>> 24)) continue; x.fillStyle = "rgb(" + (v & 255) + "," + ((v >> 8) & 255) + "," + ((v >> 16) & 255) + ")"; x.fillRect((ox + X) * S, (oy + y) * S, S, S); } };
    for (let i = 0; i < N; i++) {
      const o = new R0.ht(32, 32); CH.charFrame(o, R0.As[i], L, A.id); CH.charOutline(o); o.rimLight(0xffe8c8, 0.2);
      const old = new Uint32Array(48 * 48); for (let y = 0; y < 32; y++) for (let X = 0; X < 32; X++) old[(y + 16) * 48 + X + 8] = o.buf[y * 32 + X];
      const F = H.drawHero(R0.ht, H.fromOld(R0.As[i]), L, A.id), nw = H.composite(R0.ht, F).buf;
      const col = i % cols, row = Math.floor(i / cols), ox = col * cw + 2, oy = row * ch + 2;
      x.fillStyle = "#4a5060"; x.fillRect(ox * S, oy * S, 48 * S, 48 * S); x.fillRect((ox + 50) * S, oy * S, 48 * S, 48 * S); x.fillRect((ox + 100) * S, oy * S, 48 * S, 48 * S);
      put(old, ox, oy); put(nw, ox + 50, oy);
      let I = 0, U = 0, ax = 0, ay = 0, an = 0, bx = 0, by = 0, bn = 0;
      for (let k = 0; k < 48 * 48; k++) {
        const a = old[k] >>> 24 > 100, b = nw[k] >>> 24 > 100, X = k % 48, Y = (k / 48) | 0;
        a && b && I++; (a || b) && U++; a && ((ax += X), (ay += Y), an++); b && ((bx += X), (by += Y), bn++);
        if (a || b) { x.fillStyle = a && b ? "#e8e8e8" : a ? "#ff4040" : "#40d0ff"; x.fillRect((ox + 100 + X) * S, (oy + Y) * S, S, S); }
      }
      // 옛 앞손(char.js 손 = 어깨 + HAND) vs 새 앞손
      const As = R0.As[i], hp = CH.PARTS.HAND[As.arm] ?? CH.PARTS.HAND.down, oh = [12 + As.lean + 7 + hp[0] + 8, 16 + As.dy + hp[1] + 16];
      const nh = F.hand;
      x.fillStyle = "#ffe040"; x.fillRect((ox + 100 + nh[0]) * S, (oy + nh[1]) * S, S, S);
      const st = { i, iou: Math.round((I / Math.max(1, U)) * 100) / 100, dcx: Math.round((bx / bn - ax / an) * 10) / 10, dcy: Math.round((by / bn - ay / an) * 10) / 10, hand: As.lying ? null : [nh[0] - oh[0], nh[1] - oh[1]] };
      stats.push(st);
      x.fillStyle = "#fff"; x.font = (9 * S / 2) + "px monospace"; x.fillText(i + "  IoU " + st.iou + "  중심 " + st.dcx + "," + st.dcy + (st.hand ? "  손 " + st.hand.join(",") : ""), ox * S, (oy + 48 + 10) * S);
    }
    // 새 시트: 합침 / 망토 / 몸 / 앞팔
    const sc = document.createElement("canvas"); sc.width = N * 48 * S; sc.height = 4 * 48 * S;
    const y2 = sc.getContext("2d"); y2.imageSmoothingEnabled = false; y2.fillStyle = "#3a3f4a"; y2.fillRect(0, 0, sc.width, sc.height);
    for (let i = 0; i < N; i++) {
      const F = H.drawHero(R0.ht, H.fromOld(R0.As[i]), L, A.id), rows = [H.composite(R0.ht, F), F.cape, F.body, F.arm];
      rows.forEach((b, r) => { for (let y = 0; y < 48; y++) for (let X = 0; X < 48; X++) { const v = b.buf[y * 48 + X]; if (!(v >>> 24)) continue; y2.fillStyle = "rgb(" + (v & 255) + "," + ((v >> 8) & 255) + "," + ((v >> 16) & 255) + ")"; y2.fillRect((i * 48 + X) * S, (r * 48 + y) * S, S, S); } });
    }
    return { png: c.toDataURL("image/png"), sheet: sc.toDataURL("image/png"), stats };
  })()`);
  if (typeof r === "string") throw new Error(r);
  fs.writeFileSync(out, Buffer.from(r.png.split(",")[1], "base64"));
  fs.writeFileSync(out.replace(/\.png$/, "_sheet.png"), Buffer.from(r.sheet.split(",")[1], "base64"));
  const ious = r.stats.map((s) => s.iou), hands = r.stats.filter((s) => s.hand).map((s) => Math.hypot(...s.hand));
  console.log(JSON.stringify({ minIoU: Math.min(...ious), avgIoU: Math.round((ious.reduce((a, b) => a + b, 0) / ious.length) * 100) / 100, maxCenterShift: Math.max(...r.stats.map((s) => Math.hypot(s.dcx, s.dcy))).toFixed(2), maxHandShift: Math.max(...hands).toFixed(2) }));
  for (const s of r.stats) console.log(JSON.stringify(s));
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
