// 소모품 시험 (3단계, 2026-12-11): 탐험 시작 → 가방에 회복약 · 힘의 물약 · 스튜 · 폭탄 · 곰덫 → Z X C G 눌러 쓰기 → 체력 · 버프 · 대기 · 화면
//   node tools/usetest.mjs <폴더> [티어=3]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const out = process.argv[2] || "shots/use", T = Number(process.argv[3] || 3);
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
const VK = { KeyZ: 90, KeyX: 88, KeyC: 67, KeyG: 71 };
const tap = async (code) => { await send("Input.dispatchKeyEvent", { type: "keyDown", code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] }); await sleep(60); await send("Input.dispatchKeyEvent", { type: "keyUp", code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] }); };
const st = () => ev(`(() => { const s = window.__run, p = s.player; return { hp: Math.round(p.hp), max: p.maxHp, buffs: [...p.buffs.values()].map((b) => b.id + ':' + b.value.toFixed(3) + '/' + b.t.toFixed(0)), cd: s.frUseCd, slots: (s.hud?.()?.frUse ?? []).map((o) => o.sig), traps: s.frTraps?.length ?? 0, rect: (() => { const c = s.hud?.()?.frUse?.[0]?.cd; return c && [c.visible, c.width, c.height, c.depth, c.x, c.y, c.fillAlpha]; })() }; })()`);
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
  await ev("window.__hub.startRun()");
  for (let i = 0; i < 120 && !(await ev("!!(window.__run && window.__run.player && !window.__run.frLoad)")); i++) await sleep(500);
  await sleep(2500);
  await ev(`(async () => { const imp = (p) => import(performance.getEntriesByType("resource").map((e) => e.name).find((n) => n.split("?")[0].endsWith(p)) ?? p); const LT = await imp("/src/forge/loot.js"); const b = window.__run.fr.bag; for (const k of ["heal", "might", "stew", "bomb", "trap", "smoke"]) b.push(LT.makeLoot("gd.u." + k + ".${T}", 3)); const p = window.__run.player; p.hp = Math.round(p.maxHp * 0.4); return b.length; })()`);
  await sleep(500);
  R.s0 = await st();
  await shot("hud");
  await tap("KeyZ"); await sleep(400);
  R.heal = await st();
  await tap("KeyZ"); await sleep(200);
  R.healAgain = await st(); // 대기 중이라 그대로
  await tap("KeyX"); await sleep(300);
  await tap("KeyC"); await sleep(300);
  R.buffs = await st();
  await shot("buffs");
  await tap("KeyG"); await sleep(150);
  await shot("throw");
  await sleep(500);
  await shot("boom");
  R.end = await st();
} finally {
  console.log(JSON.stringify({ R, errors }, null, 1));
  ws.close();
  await fetch(`http://127.0.0.1:9333/json/close/${created.id}`).catch(() => {});
}
