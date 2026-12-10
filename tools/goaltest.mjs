// 다음 목표 줄 시험 (2026-12-10): 새 길드 상태 → 거점 · 길드 홀 · 탐험에서 목표 글과 따라가는 곳
//   node tools/goaltest.mjs <스크린샷 폴더>   (dev 서버 5173 · 디버깅 크롬 9333)
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const out = process.argv[2] || "shots/goaltest";
fs.mkdirSync(out, { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => {
  const d = JSON.parse(ev.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) errors.push(e.slice(0, 80) + " → " + (r.result.exceptionDetails.exception?.description ?? "").slice(0, 200)); return r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
const VK = { KeyK: 75, KeyL: 76, KeyA: 65, KeyD: 68, Escape: 27, KeyQ: 81, Digit1: 49 };
const key = async (code, hold = 60) => {
  const k = code.replace(/^Key|^Digit/, "");
  await send("Input.dispatchKeyEvent", { type: "keyDown", code, key: k.length === 1 ? k.toLowerCase() : code, windowsVirtualKeyCode: VK[code] ?? 0 });
  await sleep(hold);
  await send("Input.dispatchKeyEvent", { type: "keyUp", code, key: k.length === 1 ? k.toLowerCase() : code, windowsVirtualKeyCode: VK[code] ?? 0 });
};
// 게임 좌표(640×360) → 화면(1280×720) 클릭
const click = async (gx, gy, button = "left") => {
  const x = gx * 2, y = gy * 2;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button, clickCount: 1, buttons: button === "left" ? 1 : 2 });
  await sleep(40);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button, clickCount: 1 });
};
const R = {};
const boot = async () => {
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  await ev('window.__game.scene.start("Hub")');
  for (let i = 0; i < 60 && !(await ev("!!(window.__hub && window.__hub.player)")); i++) await sleep(300);
  await sleep(2500);
};
const G = 'window.__save.data.fr.guild';
const qs = (sc) => `(() => { const s = ${sc}; const q = s && s.frQuest; return q ? { vis: !!q.vis, goal: q.goal && q.goal.text, tgt: q.target && q.target.label, goalRow: !!(q.target && q.target.row && q.target.row.goal) } : null; })()`;
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  await ev(`(() => { window.__save.data.fr && (window.__save.data.fr.guild = undefined); })()`);
  await boot();
  await sleep(800);
  R.hub_new = await ev(qs("window.__hub"));
  await shot("1_hub_new");
  // 길드 홀 안
  await ev('(() => { const h = window.__hub, f = h.facilities.find(f => f.id === "guild"); h.player.x = f.x; h.panelOpen = f.open(); })()');
  await sleep(3500);
  R.hall_new = await ev(qs("window.__hub"));
  await shot("2_hall_new");
  // 등록 → 의뢰 받기
  await ev(`(() => { ${G}.reg = 1; })()`);
  await sleep(700);
  R.hall_reg = await ev(qs("window.__hub"));
  await shot("3_hall_reg");
  // 명성이 차면 승급 결투
  await ev(`(() => { ${G}.fame = 120; })()`);
  await sleep(700);
  R.hall_duel = await ev(qs("window.__hub"));
  await shot("4_hall_duel");
  // 거점으로 나와 탐험 (의뢰 없음 → 목표가 있으면 거점 쪽 출구를 가리킨다)
  await ev(`(() => { ${G}.fame = 40; })()`);
  await ev("window.__game.scene.start('Hub')");
  for (let i = 0; i < 60 && !(await ev("!!(window.__hub && window.__hub.player)")); i++) await sleep(300);
  await sleep(2000);
  R.hub_fame = await ev(qs("window.__hub"));
  await ev("window.__hub.startRun()");
  for (let i = 0; i < 120 && !(await ev("!!(window.__run && window.__run.player && !window.__run.frLoad)")); i++) await sleep(500);
  await sleep(3000);
  R.run_fame = await ev(qs('window.__game.scene.getScene("Hud")'));
  await ev(`(() => { ${G}.fame = 0; ${G}.mine = []; })()`);
  await sleep(800);
  R.run_board = await ev(qs('window.__game.scene.getScene("Hud")'));
  await shot("5_run_board");
} finally {
  console.log(JSON.stringify({ R, errors }, null, 1));
  ws.close();
}
