// 강화 모루 시험 (4단계, 2026-12-11): 거점에서 무기 · 강화석 · 보호 부적 · 돈을 넣고 강화 모루를 열어 망치질 → 성공 · 그대로 · 파괴 · 저장 확인
//   node tools/enhtest.mjs [사진 폴더]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const out = process.argv[2] || "shots/enh";
fs.mkdirSync(out, { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => { const d = JSON.parse(ev.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); else if (d.method === "Runtime.consoleAPICalled" && /error/.test(d.params.type)) errors.push(d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) errors.push(e.slice(0, 80) + " → " + (r.result.exceptionDetails.exception?.description ?? "").slice(0, 300)); return r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
const IMP = `const imp = (p) => import(performance.getEntriesByType("resource").map((e) => e.name).find((n) => n.split("?")[0].endsWith(p)) ?? p);`;
const R = {};
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  await ev('window.__game.scene.start("Hub")');
  for (let i = 0; i < 60 && !(await ev("!!(window.__hub && window.__hub.player)")); i++) await sleep(300);
  await sleep(1500);
  // 재료: T3 무기 · T3 강화석 60 · T3 보호 부적 3 · 돈 · 길드 등급 S
  R.setup = await ev(`(async () => { ${IMP} const IT = await imp("/src/forge/items.js"), GU = await imp("/src/forge/guild.js"); const d = window.__save.data.fr;
    const wid = Object.keys(IT.BASE).find((k) => IT.BASE[k].kind === "weapon" && !k.startsWith("B"));
    d.bag = [wid + "@3", "LT:gd.f.gem.3*60", "LT:gd.u.ward.3*3", ...d.bag.filter((k) => !String(k).startsWith("LT:gd."))]; window.__save.data.gold = 5000000; GU.state(d).rank = 6; window.__save.write(); return wid; })()`);
  // 대장간 상점 → 강화 탭 경로와 같은 열기
  await ev("window.__hub.openEnh()");
  await sleep(1200);
  const B = `window.__game.scene.getScene("FrBagUI")`;
  await shot("0_open");
  // 올리기: 가방에서 무기 · 강화석 · 부적을 칸으로 (오른쪽 클릭과 같은 길)
  R.put = await ev(`(async () => { ${IMP} const G = await imp("/src/forge/glue/guild.js"), INV = await imp("/src/forge/glue/inventory.js"); const h = ${B}, Bg = h.frBag, fr = Bg.sc.fr;
    const take = (pred, k) => { const i = fr.bag.findIndex(pred); if (i < 0) return !1; const it = fr.bag.splice(i, 1)[0]; Bg.forge[k] = G.held(it); return !0; };
    const a = take((x) => x.kind === "weapon", 0), b = take((x) => x.lid === "gd.f.gem.3", 1); INV.renderBag(h); return [a, b]; })()`);
  await sleep(600);
  await shot("1_ready");
  // 망치질: 세 번 = 한 번 강화. +7까지 (실패해도 이어서)
  const hit3 = async () => { for (let k = 0; k < 3; k++) { await ev(`(async () => { ${IMP} const E = await imp("/src/forge/glue/enhance.js"); const h = ${B}; E.enhStrike(h, h.frBag); })()`); await sleep(520); } await sleep(300); };
  const state = () => ev(`(() => { const Bg = ${B}.frBag, it = Bg.forge[0]?.item; return { plus: it ? it.plus ?? 0 : null, msg: Bg.msg, gold: window.__save.data.gold, stones: Bg.forge[1]?.item?.count ?? 0 }; })()`);
  R.log = [];
  for (let k = 0; k < 14; k++) {
    const s = await state();
    if (s.plus == null || s.plus >= 7) break;
    await hit3();
    R.log.push(await state());
    k === 0 && (await shot("2_first"));
  }
  await shot("3_high");
  // 보호 부적 얹기 → 정보판 확인
  await ev(`(async () => { ${IMP} const G = await imp("/src/forge/glue/guild.js"), INV = await imp("/src/forge/glue/inventory.js"); const h = ${B}, Bg = h.frBag, fr = Bg.sc.fr; const i = fr.bag.findIndex((x) => x.lid === "gd.u.ward.3"); i >= 0 && (Bg.forge[2] = G.held(fr.bag.splice(i, 1)[0])); INV.renderBag(h); })()`);
  await sleep(500);
  await shot("4_ward");
  // 파괴 경로: 부적을 내리고 +9 → +10 시도를 부서질 때까지
  await ev(`(async () => { ${IMP} const G = await imp("/src/forge/glue/guild.js"), INV = await imp("/src/forge/glue/inventory.js"); const h = ${B}, Bg = h.frBag, fr = Bg.sc.fr; Bg.forge[2] && (G.backToBag(fr, Bg.forge[2].item), (Bg.forge[2] = null)); const it = Bg.forge[0]?.item; it && (it.plus = 9); INV.renderBag(h); })()`);
  R.breakLog = [];
  for (let k = 0; k < 12; k++) {
    const s = await state();
    if (s.plus == null) break;
    if (s.plus >= 10) await ev(`(() => { const it = ${B}.frBag.forge[0].item; it.plus = 9; })()`);
    await hit3();
    R.breakLog.push(await state());
  }
  await shot("5_after_break");
  R.bagAfter = await ev(`window.__save.data.fr.bag.filter((k) => /gd\\.f\\.(ore|gem)|\\+\\d/.test(k))`);
  // 다시 하나 강화해 두고 창을 닫은 뒤 저장 키 · 다시 만들기 확인
  R.keep = await ev(`(async () => { ${IMP} const G = await imp("/src/forge/glue/guild.js"), INV = await imp("/src/forge/glue/inventory.js"), S = await imp("/src/forge/glue/shops.js"); const h = ${B}, Bg = h.frBag, fr = Bg.sc.fr;
    const IT = await imp("/src/forge/items.js"); const it = IT.makeBase(${JSON.stringify("")} || Object.keys(IT.BASE).find((k) => IT.BASE[k].kind === "armor"), 2); it.plus = 4; fr.bag.push(it); INV.renderBag(h);
    G.closeBag(h); await new Promise((r) => setTimeout(r, 400)); const keys = window.__save.data.fr.bag.filter((k) => /\\+\\d/.test(k)); const back = keys.map((k) => { const x = S.mkItem(k); return [k, x?.plus, x?.grade]; }); return back; })()`);
} finally {
  console.log(JSON.stringify({ R, errors }, null, 1));
  ws.close();
  await fetch(`http://127.0.0.1:9333/json/close/${created.id}`).catch(() => {});
}
