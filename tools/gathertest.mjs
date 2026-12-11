// 채집 시험 (3단계, 2026-12-11): 탐험 시작 → 노드 목록 · 종류별 수 → 노드 옆으로 가서 F를 꾹 → 가방에 원자재가 들어오는지 · 다 캔 모습 · 화면
//   node tools/gathertest.mjs <폴더> [갈래=ore]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const out = process.argv[2] || "shots/gather", FAMQ = process.argv[3] || "";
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
const keyEv = (type, code) => send("Input.dispatchKeyEvent", { type, code, key: code.replace(/^Key/, "").toLowerCase(), windowsVirtualKeyCode: code === "KeyF" ? 70 : 0 });
const R = {};
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  await ev('window.__game.scene.start("Hub")');
  for (let i = 0; i < 60 && !(await ev("!!(window.__hub && window.__hub.player)")); i++) await sleep(300);
  await sleep(2000);
  await ev("window.__hub.startRun()");
  for (let i = 0; i < 120 && !(await ev("!!(window.__run && window.__run.player && !window.__run.frLoad)")); i++) await sleep(500);
  await sleep(3000);
  // 구역 전체 노드 수 (생성기 계획)
  R.nodes = await ev(`(() => { const s = window.__run, objs = s.evm.objs.filter((o) => o.node); const c = {}; for (const o of objs) c[o.node.fam + o.node.t] = (c[o.node.fam + o.node.t] ?? 0) + 1; return { loaded: objs.length, kinds: c }; })()`);
  // 원하는 갈래 노드 옆으로 순간 이동 (없으면 아무 노드)
  R.pick = await ev(`(() => { const s = window.__run, objs = s.evm.objs.filter((o) => o.node && o.prompt && (!"${FAMQ}" || o.node.fam === "${FAMQ}")); const o = objs[0] ?? s.evm.objs.find((q) => q.node && q.prompt); if (!o) return null; const p = s.player; p.body.x = o.x - 14 - p.body.w / 2; p.body.y = o.y - 2; p.body.vx = 0; p.body.vy = 0; window.__tgt = o; return { fam: o.node.fam, t: o.node.t, x: o.x, y: o.y, prompt: o.prompt }; })()`);
  await sleep(900);
  await shot("near");
  // 도구 다섯 (T3)을 가방에 — 게임이 불러온 모듈(?t= 꼬리)을 써야 같은 표
  R.tools = await ev(`(async () => { const imp = (p) => import(performance.getEntriesByType("resource").map((e) => e.name).find((n) => n.split("?")[0].endsWith(p)) ?? p); const LT = await imp("/src/forge/loot.js"); for (const k of ["pick", "axe", "sickle", "knife", "rod"]) window.__run.fr.bag.push(LT.makeLoot("gd.t." + k + ".3", 1)); return window.__run.fr.bag.length; })()`);
  R.bag0 = await ev("window.__run.fr.bag.filter((it) => it.lid && it.lid.startsWith('gd.')).map((it) => it.lid + '*' + it.count)");
  await keyEv("keyDown", "KeyF");
  await sleep(1600);
  await shot("gathering");
  await sleep(5200);
  await keyEv("keyUp", "KeyF");
  await sleep(500);
  await shot("after");
  R.bag1 = await ev("window.__run.fr.bag.filter((it) => it.lid && it.lid.startsWith('gd.')).map((it) => it.lid + '*' + it.count)");
  R.left = await ev("window.__tgt ? (window.__tgt.prompt ?? 'gone') : null");
} finally {
  console.log(JSON.stringify({ R, errors }, null, 1));
  ws.close();
  await fetch(`http://127.0.0.1:9333/json/close/${created.id}`).catch(() => {});
}
