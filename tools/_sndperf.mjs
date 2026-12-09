// 소리 성능: 불러오기 시간 · 풀어 둔 음원 메모리(구역을 돌며) · 큰 싸움의 동시 발음 · fps
//   node tools/_sndperf.mjs [구역,구역…]
const url = "http://localhost:5173/";
const zones = (process.argv[2] ?? "g1_0,g0_1,gm1_m1,g1_m2,g2_m2,g3_0,g4_0,g2_1").split(",");
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => {
  const d = JSON.parse(ev.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.exceptionDetails ? "ERR " + r.result.exceptionDetails.exception?.description?.slice(0, 500) : r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mem = () => ev(`(() => { const s = window.__audio.samp; let b = 0; for (const x of s.buf.values()) b += x.length * x.numberOfChannels * 4;
  return (b / 1048576).toFixed(1) + 'MB · 파일 ' + s.buf.size + ' · 묶음 ' + [...s.groups.keys()].filter((g) => !/^(core|fx|boss)$/.test(g)).join(',') + ' · 이어짐 ' + [...s.loops.keys()].join(','); })()`);
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(3000);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 10, y: 10, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 10, y: 10, button: "left", clickCount: 1 });
  const t0 = Date.now();
  await ev("window.__audio.resume(), 1");
  for (let i = 0; i < 40; i++) { const s = await ev("window.__audio.ctx && window.__audio.ctx.state"); if (s === "running") break; await sleep(100); }
  // 묶음별 다 불러온 시각 (소리 켠 때부터)
  const T = {};
  for (let i = 0; i < 300 && Object.keys(T).length < 3; i++) {
    for (const [g, n] of [["core", "swing_one"], ["fx", "vx_gob_alert"], ["boss", "bx_dragon"]]) if (!T[g] && (await ev(`window.__audio.samp.has(${JSON.stringify(n)})`))) T[g] = ((Date.now() - t0) / 1000).toFixed(1) + "초";
    await sleep(100);
  }
  console.log("불러오기", JSON.stringify(T), "·", await mem());
  await ev('window.__game.loop.wake(); window.__devUnlock = 1; for (const k of ["Title", "Run", "GameOver", "Result"]) window.__game.scene.isActive(k) && k !== "Run" && window.__game.scene.stop(k); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(4000);
  for (const z of zones) {
    await ev(`(() => { window.__FG.travel(window.__run, ${JSON.stringify(z)}, "L"); return 1; })()`);
    for (let i = 0; i < 600; i++) { await sleep(250); if (await ev("!window.__run.frLoad")) break; }
    await sleep(Number(process.env.STAY ?? 6) * 1000); process.env.GAP && (await sleep(Number(process.env.GAP) * 1000));
    console.log(z, await mem());
  }
  // 큰 싸움: 몬스터 8마리를 한꺼번에
  await ev(`(() => { const sc = window.__run, p = sc.player; window.__mx = 0; window.__fmin = 99; const s = window.__audio.samp, o = s.play.bind(s);
    s.play = function (...a) { const r = o(...a); const n = s.voices.filter((v) => v.end > window.__audio.ctx.currentTime).length; n > window.__mx && (window.__mx = n); return r; };
    const ids = ["goblin", "wolf", "slime", "skeleton", "goblin", "wolf", "bat", "skeleton"];
    for (let i = 0; i < 8; i++) { try { const e = sc.spawnEnemy(ids[i], p.cx + 60 + i * 30, p.body.y - 2); e.maxHp = e.hp = e.hp * 4; } catch (e) {} }
    sc.__origRI ??= sc.readInput; sc.readInput = function () { sc.__origRI.call(this); this.inp.attack = this.inp.attackHeld = !0; this.inp.right = (Date.now() / 700 | 0) % 2 === 0; this.inp.left = !this.inp.right; };
    return sc.enemies.length; })()`);
  for (let i = 0; i < 24; i++) { await sleep(500); await ev("(() => { const f = window.__game.loop.actualFps; f < window.__fmin && (window.__fmin = f); window.__run.player.hp = window.__run.player.maxHp; return 1; })()"); }
  console.log("큰 싸움", await ev("'동시 발음 최대 ' + window.__mx + ' · 최저 fps ' + Math.round(window.__fmin) + ' · 지금 fps ' + Math.round(window.__game.loop.actualFps) + ' · 오디오 지연 ' + (window.__audio.ctx.baseLatency * 1000).toFixed(0) + 'ms'"));
  console.log("끝", await mem());
  console.log("오류", errors.length ? errors : "없음");
} finally {
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/${created.id}`, { method: "PUT" }).catch(() => {});
}
