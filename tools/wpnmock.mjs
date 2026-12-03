// 무기 시안: 손으로 찍은 장검 3가지 크기를 실제 주인공(48칸) 옆에 세워 본다 — 고르기용
//   node tools/wpnmock.mjs [그림.png]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [out = "shots/wpnmock.png"] = process.argv.slice(2);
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

// 팔레트: 쇠 W 1 2 3 4 5 · 가죽 a b c d · 청동 x y z · 룬 빛 r R
const PAL = { W: "#ece4d4", 1: "#c4beb2", 2: "#9e998e", 3: "#787470", 4: "#56545a", 5: "#3a383e", a: "#9a6c44", b: "#74502e", c: "#523820", d: "#36261a", x: "#dcb46e", y: "#a8803e", z: "#6e5228", r: "#9fd0e0", R: "#e0f4f8" };
// A: 사실 비율 26×9 (날 3칸)
const A = [
  "..........................",
  ".......y..................",
  "..x....xy.................",
  ".xyabbaxz11111W1111111111..",
  ".yzbccbyz23435343534322W1..",
  ".yybcdcyz3333333333333322..",
  "..z....yz.................",
  ".......z..................",
  "..........................",
];
// B: 묵직하게 32×11 (날 5칸, 넓은 홈, 굽은 날밑, 다섯 마디 머리)
const B = [
  "................................",
  "..........xy....................",
  "..x.......yz....................",
  ".xyx.abab.yz111111W111111111W1..",
  ".yzyabcbcbyz2222222222222222221.",
  "xyzzbcbcbcyz45354535453545353321W",
  ".yzycdcdcdyz3333333333333333332.",
  ".zyz.dcdc.yz222222222222222222..",
  "..z.......yz....................",
  "..........zz....................",
  "................................",
];
// C: 크고 화려하게 38×13 (날 7칸, 홈에 룬 빛, 큰 날밑)
const C = [
  "......................................",
  "............xy........................",
  "...x........yz........................",
  "..xyx.......yz11111111W11111111111W1..",
  ".xyzyx......yz222222222222222222222211.",
  ".yzzzy.ababayz33333333333333333333332W.",
  "xyzRzyabcbcbyz45r54r54r54r545354535321W",
  ".yzzzy.cdcdcyz33333333333333333333332..",
  ".zyzyz.dcdcdyz222222222222222222222...",
  "..zyz.......yz222222222222222222.....",
  "...z........yz........................",
  "............zz........................",
  "......................................",
];
try {
  await send("Runtime.enable");
  for (let i = 0; i < 160 && !(await ev("!!(window.__game && window.__FG && window.__FG.HERO_R && window.__FG.HERO_R() && window.__FG.HERO.POSES.length)")); i++) await sleep(500);
  await sleep(1200);
  const r = await ev(`(async () => {
    const R0 = window.__FG.HERO_R(), H = window.__FG.HERO, CH = await import("/src/forge/char.js");
    const PAL = ${JSON.stringify(PAL)}, G = ${JSON.stringify({ A, B, C })};
    const A0 = R0.He.leather ?? R0.le[1], L = { hair: "brown", beard: 1, ...A0.look }, P = CH.PARTS.paint(L, A0.id);
    const F = H.drawHero(R0.ht, H.POSES[H.ANIM.idle.f[0]], L, A0.id), J = F.J, ca = H.capeAt(J), ha = H.headAt(J);
    const hero = new R0.ht(48, 48);
    hero.drawCanvas(H.drawCape(R0.ht, "rest", 0, P), ca[0] - H.CA[0], ca[1] - H.CA[1]);
    hero.drawCanvas(F.body, 0, 0), hero.drawCanvas(H.drawHair(R0.ht, H.HAIR_STATES[0], 0, P, L, A0.id), ha[0] - H.HA[0], ha[1] - H.HA[1]), hero.drawCanvas(F.arm, 0, 0);
    // 무기 그림: 칸 → 색, 바깥은 캐릭터와 같은 선택 외곽선
    const hex = (s) => parseInt(s.slice(1), 16);
    const mk = (rows) => { const w = Math.max(...rows.map((r) => r.length)), h = rows.length, b = new R0.ht(w + 2, h + 2);
      rows.forEach((row, y) => [...row].forEach((ch, x) => PAL[ch] && b.px(x + 1, y + 1, hex(PAL[ch])))); CH.PARTS.selOut(b); return b; };
    const S = 6, cw = 64, names = ["A 사실 비율", "B 묵직하게", "C 크고 화려하게"];
    const c = document.createElement("canvas"); c.width = cw * 3 * S; c.height = 70 * S;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false;
    // 달밤 바탕 (게임과 비슷한 청록 밤)
    const gr = x.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, "#1c2a36"); gr.addColorStop(1, "#33404a"); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    const put = (buf, ox, oy, rot) => { for (let yy = 0; yy < buf.h; yy++) for (let xx = 0; xx < buf.w; xx++) { const v = buf.buf[yy * buf.w + xx]; if (!(v >>> 24)) continue;
      x.fillStyle = "rgb(" + (v & 255) + "," + ((v >> 8) & 255) + "," + ((v >> 16) & 255) + ")";
      const X = rot ? ox + (buf.h - 1 - yy) : ox + xx, Y = rot ? oy + (buf.w - 1 - xx) : oy + yy; x.fillRect(X * S, Y * S, S, S); } };
    ["A", "B", "C"].forEach((k, i) => {
      const ox = i * cw, w = mk(G[k]);
      x.fillStyle = "#4a5a52"; x.fillRect(ox * S, 62 * S, cw * S, S);
      put(hero, ox + 2, 62 - 47);
      // 땅에 칼끝을 대고 세운 모습(위로 손잡이) + 가로로 든 모습
      put(w, ox + 40, 62 - w.w + 1, true);
      put(w, ox + 4, 4, false);
      x.fillStyle = "#e8e8e8"; x.font = (5 * S) + "px sans-serif"; x.fillText(names[i], (ox + 4) * S, 68.5 * S);
    });
    return c.toDataURL("image/png");
  })()`);
  if (typeof r !== "string" || r.startsWith("ERR")) throw new Error(r);
  fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64"));
  console.log(JSON.stringify({ out }));
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
