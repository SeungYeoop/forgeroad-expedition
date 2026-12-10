// 조작 바꾸기 시험 (2026-12-10): 거점 설정 → 조작 바꾸기 창 → 키 바꾸기 → 바뀐 키로 움직이는지 · 새로고침 뒤 유지 · 탐험 일시정지 설정
//   node tools/keytest.mjs <스크린샷 폴더>   (dev 서버 5173 · 디버깅 크롬 9333)
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const out = process.argv[2] || "shots/keytest";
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
const VK = { KeyO: 79, KeyK: 75, KeyL: 76, KeyA: 65, KeyD: 68, Escape: 27, KeyQ: 81, Digit1: 49 };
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
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await ev('localStorage.removeItem("forgeroad.keys")');
  await send("Page.reload");
  await boot();
  // 1) 기본 키 A로 왼쪽으로 걷기
  let x0 = await ev("window.__hub.player.x");
  await key("KeyA", 500);
  R.walkA = Math.round(x0 - (await ev("window.__hub.player.x")));
  // 2) 거점 설정 열기 → 조작 바꾸기 줄
  await ev("window.__hub.openSettings()");
  await sleep(500);
  await shot("1_settings");
  await ev("window.__hub.panelOpen.rows[0].apply()");
  await sleep(500);
  R.edOpen = await ev("!!window.__hub._keyEd");
  await shot("2_editor");
  // 3) "왼쪽" 주 키 칸 누르고 K → 왼쪽 = K
  const chip = await ev("(() => { const o = window.__hub.children.list.filter(o => o.depth === 303 && o.input && o.width === 50); return o.slice(0, 2).map(c => [c.x, c.y]); })()");
  R.chip = chip;
  await click(chip[0][0] + 10, chip[0][1] + 5);
  await sleep(300);
  await shot("3_waiting");
  await key("KeyK");
  await sleep(300);
  R.leftAfter = await ev('window.__keys.binding("left")');
  // 4) 겹침: "오른쪽" 주 키 칸에 K → 왼쪽은 D로 맞바뀜
  await click(chip[1] ? chip[1][0] + 10 : 0, chip[1] ? chip[1][1] + 5 : 0); // 왼쪽 보조 칸 (확인용 클릭 후 Esc 취소)
  await sleep(200);
  await key("Escape");
  await sleep(200);
  R.cancelKeepsOpen = await ev("!!window.__hub._keyEd");
  R.leftAfterCancel = await ev('window.__keys.binding("left")');
  await ev('window.__keys.assign("right", 0, "KeyK")');
  R.swap = { left: await ev('window.__keys.binding("left")'), right: await ev('window.__keys.binding("right")') };
  await shot("4_swapped");
  // 5) Esc로 창 닫기 → 설정 창은 그대로
  await key("Escape");
  await sleep(300);
  R.edClosed = !(await ev("!!window.__hub._keyEd"));
  R.settingsStillOpen = await ev("!!window.__hub.panelOpen");
  await shot("5_settings_after");
  await ev("window.__hub.panelOpen.close(); window.__hub.onPanelClose && window.__hub.onPanelClose()");
  await sleep(400);
  // 6) 바뀐 키(오른쪽 = K)로 걷기, 옛 키 D는 이제 왼쪽
  x0 = await ev("window.__hub.player.x");
  await key("KeyK", 500);
  R.walkK = Math.round((await ev("window.__hub.player.x")) - x0);
  // 7) 새로고침 뒤에도 유지
  await send("Page.reload");
  await boot();
  R.afterReload = { left: await ev('window.__keys.binding("left")'), right: await ev('window.__keys.binding("right")') };
  // 8) 탐험: HUD 기술 칸 글자가 키 표를 따르는지 · 일시정지 설정에서 창 열기
  await ev('window.__keys.assign("skill1", 0, "KeyL")');
  await ev("window.__hub.startRun()");
  for (let i = 0; i < 120 && !(await ev("!!(window.__run && window.__run.player && !window.__run.frLoad)")); i++) await sleep(500);
  await sleep(3000);
  R.hudLabel = await ev('(() => { const h = window.__game.scene.getScene("Hud"); return h.sSlots.map(s => s.key && s.key.text); })()');
  await ev('(() => { const h = window.__game.scene.getScene("Hud"); h.openPause("settings"); })()');
  await sleep(400);
  await shot("6_pause_settings");
  await ev('(() => { const h = window.__game.scene.getScene("Hud"); h.modalBtns[0] && h.modalBtns[0].fn ? h.modalBtns[0].fn() : null; })()');
  await sleep(300);
  R.hudEd = await ev('!!window.__game.scene.getScene("Hud")._keyEd');
  if (!R.hudEd) { await ev('(() => { const h = window.__game.scene.getScene("Hud"); window.__FG.openKeyEditor(h); })()'); await sleep(300); R.hudEd2 = await ev('!!window.__game.scene.getScene("Hud")._keyEd'); }
  await shot("7_pause_editor");
  await ev('window.__keys.assign("skill1", 0, "KeyM")');
  await sleep(100);
  R.hudLabel2 = await ev('(() => { const h = window.__game.scene.getScene("Hud"); return h.sSlots.map(s => s.key && s.key.text); })()');
  // 9) 공격을 키(O)로 바꾸면 조준 = 보는 방향 (마우스 자리와 상관없이)
  await ev('window.__game.scene.getScene("Hud").closeModal && window.__game.scene.getScene("Hud")._keyEd && window.__game.scene.getScene("Hud")._keyEd.close()');
  await ev('(() => { const h = window.__game.scene.getScene("Hud"); h.closeModal && h.closeModal(!0); })()');
  await sleep(300);
  await ev('window.__keys.assign("attack", 0, "KeyO")');
  for (const f of [-1, 1]) {
    await ev(`window.__run.player.facing = ${f}`);
    await send("Input.dispatchKeyEvent", { type: "keyDown", code: "KeyO", key: "o", windowsVirtualKeyCode: 79 });
    await sleep(150);
    R["aimKey" + f] = await ev('(() => { const r = window.__run; return [Math.round(r.inp.aimX - r.player.cx), Math.round(r.inp.aimY - (r.player.body.y - 14)), !!r.inp.attackHeld]; })()');
    await send("Input.dispatchKeyEvent", { type: "keyUp", code: "KeyO", key: "o", windowsVirtualKeyCode: 79 });
    await sleep(150);
  }
  await ev('window.__keys.resetAll(); localStorage.removeItem("forgeroad.keys")');
} finally {
  console.log(JSON.stringify({ R, errors }, null, 1));
  ws.close();
}
