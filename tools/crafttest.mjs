// 제작 시험 (3단계, 2026-12-11): 거점 → 제작 거리 걸어가 화면 → 시설 창 열기 · 재료 넣고 만들기 → 가방 · 창고 확인 · 화면
//   node tools/crafttest.mjs <폴더> [시설=smelt] [티어=1] [고를 줄=0]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const out = process.argv[2] || "shots/craft", ST = process.argv[3] || "smelt", T = Number(process.argv[4] || 1), SEL = Number(process.argv[5] || 0);
fs.mkdirSync(out, { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => { const d = JSON.parse(ev.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) errors.push(e.slice(0, 80) + " → " + (r.result.exceptionDetails.exception?.description ?? "").slice(0, 300)); return r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
const R = {};
// 시설이 있는 층으로 옮겨 간다 (거점 세 층, 2026-12-11)
const goFac = async (fid) => {
  for (const fl of ["sky", "under", "ground"]) {
    if (await ev(`!!window.__hub.facilities.find((q) => q.id === "${fid}")`)) return;
    await ev(`window.__hub.goFloor("${fl}")`);
    for (let i = 0; i < 60 && !(await ev(`window.__hub && window.__hub.hubFloor === "${fl}" && !!window.__hub.player && !window.__hub.leaving`)); i++) await sleep(300);
    await sleep(1200);
  }
};
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  await ev('window.__game.scene.start("Hub")');
  for (let i = 0; i < 60 && !(await ev("!!(window.__hub && window.__hub.player)")); i++) await sleep(300);
  await sleep(2000);
  R.facs = await ev("window.__hub.facilities.map((f) => f.id + '@' + f.x).join(' ')");
  // 제작 거리 풍경 (시설 앞으로 순간 이동)
  for (const [n, fid] of [["street1", "smelt"], ["street2", "tan"], ["street3", "apoth"], ["street4", "kitchen"]]) {
    await goFac(fid);
    await ev(`(() => { const h = window.__hub, f = h.facilities.find((q) => q.id === "${fid}"); h.player.body.x = f.x - 40; h.player.body.vx = 0; h.cameras.main.centerOn(f.x, h.cameras.main.midPoint.y); })()`);
    await sleep(1200);
    await shot(n);
  }
  // 재료: 원자재 · 정제품 넉넉히 (창고에도 조금) + 골드
  await ev(`(() => { const d = window.__save.data.fr, add = (k) => d.bag.push(k); d.bag = d.bag.filter((k) => !String(k).startsWith("LT:gd.")); for (const f of ["ore", "stone", "wood", "hide", "fiber", "herb", "fish"]) for (const t of [${T - 1}, ${T}]) t > 0 && add("LT:gd.r." + f + "." + t + "*30"); for (const f of ["ore", "stone", "wood", "hide", "fiber"]) for (const t of [${T - 1}, ${T}]) t > 0 && add("LT:gd.f." + f + "." + t + "*12"); d.owned.push("LT:gd.r.ore.${T}*5"); window.__save.data.gold += 500000; window.__save.write(); return d.bag.length; })()`);
  await goFac(ST);
  const f = await ev(`(() => { const h = window.__hub, f = h.facilities.find((q) => q.id === "${ST}"); h.player.body.x = f.x - 10; h.panelOpen = f.open(); if (h.panelOpen.constructor.name === "FrShop") { const P0 = h.panelOpen; P0.close(); h.panelOpen = new (window.__FG.panels().Craft)(h, () => h.onPanelClose(), "${ST}", P0.title); } const P = h.panelOpen; P.grade = ${T}; P.sel = ${SEL}; P.render(); return !!P; })()`);
  R.opened = f;
  await sleep(600);
  await shot("panel");
  R.before = await ev("window.__save.data.fr.bag.filter((k) => String(k).startsWith('LT:gd.')).join(' ')");
  await ev("window.__hub.panelOpen.qty = 2, window.__hub.panelOpen.primary()");
  await sleep(500);
  await shot("crafting");
  await sleep(1500);
  R.busy = await ev("(() => { const P = window.__hub.panelOpen; return { busy: P.busy, now: P.scene.time.now, closed: P.closed }; })()");
  await sleep(2500);
  R.busy2 = await ev("(() => { const P = window.__hub.panelOpen; return { busy: P.busy, now: P.scene.time.now, closed: P.closed }; })()");
  await shot("done");
  R.after = await ev("window.__save.data.fr.bag.filter((k) => String(k).startsWith('LT:gd.') || !String(k).startsWith('LT:')).join(' ')");
  R.say = await ev("window.__hub.panelOpen && window.__hub.panelOpen.say");
  // 대장간 · 갑옷 공방은 사기 → 만들기 탭 바꾸기
  if (ST === "forge" || ST === "armory") R.tabs = await ev("window.__hub.panelOpen.constructor.name");
} finally {
  console.log(JSON.stringify({ R, errors }, null, 1));
  ws.close();
  await fetch(`http://127.0.0.1:9333/json/close/${created.id}`).catch(() => {});
}
