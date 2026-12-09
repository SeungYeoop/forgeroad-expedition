// 옛 합성음 찾기: 오디오 노드 중 오실레이터(합성음 · 합성 음악 · 합성 환경음은 모두 이걸 씀)가 만들어질 때마다 부른 곳을 적는다
//   타이틀(메뉴 움직임 · 음악) → 게임 → 구역들 → 싸움 순으로 돌고, 부른 곳별 개수를 낸다
//   node tools/_sndaudit.mjs [구역,구역…]
const url = "http://localhost:5173/";
const zones = (process.argv[2] ?? "g1_0,g0_1,g2_2").split(",");
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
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
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.exceptionDetails ? "ERR " + r.result.exceptionDetails.exception?.description?.slice(0, 300) : r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (k, code) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: { ArrowDown: 40, ArrowUp: 38 }[k] ?? 0 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code }); };
// 오실레이터 만든 곳 기록 (AudioContext가 만들어지기 전에 심어 둠)
await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { window.__osc = {}; const hook = (C) => { if (!C) return; const o = C.prototype.createOscillator; C.prototype.createOscillator = function () {
  const st = (new Error().stack || '').split('\\n').slice(2).map((l) => (l.match(/\\/src\\/([\\w\\/.-]+)\\??[^:]*:(\\d+)/) || [])).filter((m) => m[1]).map((m) => m[1] + ':' + m[2]);
  const k = (window.__phase || '?') + ' | ' + st.slice(0, 3).join(' < '); window.__osc[k] = (window.__osc[k] || 0) + 1; return o.call(this); }; };
  hook(window.AudioContext); hook(window.webkitAudioContext); })()` });
await send("Page.reload");
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(6000);
  await ev("window.__phase = '타이틀', 1");
  // 첫 입력: 키(메뉴 움직임) → 오디오 켜짐 · 타이틀 음악
  await key("ArrowDown", "ArrowDown");
  await sleep(600);
  for (let i = 0; i < 4; i++) { await key(i % 2 ? "ArrowUp" : "ArrowDown", i % 2 ? "ArrowUp" : "ArrowDown"); await sleep(500); }
  await sleep(5000);
  console.log("타이틀", await ev("(() => { const E = window.__audio, M = E.mrec; return 'ctx ' + E.ctx?.state + ' · 음악 ' + E.currentKey + ' / ' + (M?.style ?? '-') + ' ' + (M?.lines ?? []).map((L) => L.f + '@' + L.el.currentTime.toFixed(1)).join(','); })()"));
  await ev('window.__phase = "게임"; window.__game.loop.wake(); window.__devUnlock = 1; for (const k of ["Title", "Run", "GameOver", "Result"]) window.__game.scene.isActive(k) && k !== "Run" && window.__game.scene.stop(k); window.__game.scene.start("Run"); 1');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(4000);
  for (const z of zones) {
    await ev(`window.__phase = ${JSON.stringify("구역 " + z)}; window.__FG.travel(window.__run, ${JSON.stringify(z)}, "L"); 1`);
    for (let i = 0; i < 600; i++) { await sleep(250); if (await ev("!window.__run.frLoad")) break; }
    await sleep(3000);
    await ev(`(() => { const sc = window.__run, p = sc.player; for (const id of ["goblin", "wolf", "skeleton", "bat", "slime"]) { try { const e = sc.spawnEnemy(id, p.cx + 90, p.body.y - 2); e.maxHp = e.hp = e.hp * 3; } catch (e) {} }
      sc.__origRI ??= sc.readInput; sc.readInput = function () { sc.__origRI.call(this); this.inp.attack = this.inp.attackHeld = !0; this.inp.right = (Date.now() / 800 | 0) % 2 === 0; this.inp.left = !this.inp.right; this.inp.jump = (Date.now() / 1300 | 0) % 3 === 0; }; return 1; })()`);
    for (let i = 0; i < 16; i++) { await sleep(500); await ev("window.__run.player.hp = window.__run.player.maxHp, 1"); }
    await ev("(() => { for (const e of window.__run.enemies) e.hp = 1, e.receive?.(5, 0, { dir: 1, knock: 0 }); return 1; })()");
    await sleep(2500);
    console.log(z, await ev("(() => { const E = window.__audio; return '음악 ' + (E.mrec?.style ?? '-') + (E.track ? ' (합성 음악!)' : '') + ' · 환경 ' + (E.amb?.type ?? '-') + (E.amb && !E.amb.rec ? ' (합성!)' : '') + (E.cave && !E.cave.rec ? ' · 굴 합성!' : ''); })()"));
  }
  const osc = await ev("JSON.stringify(window.__osc)");
  const O = JSON.parse(osc || "{}");
  const keys = Object.keys(O).sort((a, b) => O[b] - O[a]);
  console.log("오실레이터", keys.length ? "" : "0 (옛 합성음 없음)");
  for (const k of keys.slice(0, 30)) console.log("  ", O[k], k);
  console.log("오류", errors.length ? errors.slice(0, 4) : "없음");
} finally {
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/${created.id}`, { method: "PUT" }).catch(() => {});
}
