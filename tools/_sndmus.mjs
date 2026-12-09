// 녹음 음악 확인: 타이틀 → 거점 → 구역들 → 곡 넘김 → 보스 → 멈춤, 그리고 합성 음악과 크기 비교
//   node tools/_sndmus.mjs [구역,구역…]
const url = "http://localhost:5173/";
const zones = (process.argv[2] ?? "g1_0,g0_1").split(",");
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => {
  const d = JSON.parse(ev.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400));
  else if (d.method === "Network.loadingFailed") errors.push("net " + d.params.errorText);
  else if (d.method === "Network.responseReceived" && /\/snd\/mus\//.test(d.params.response.url) && d.params.response.status >= 400) errors.push("http " + d.params.response.status + " " + d.params.response.url);
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.exceptionDetails ? "ERR " + r.result.exceptionDetails.exception?.description?.slice(0, 500) : r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const st = () => ev(`(() => { const E = window.__audio, M = E.mrec; return 'key ' + E.currentKey + ' · on ' + M.on + ' · style ' + M.style + ' · lines ' + M.lines.map((L) => L.f.replace('mus/', '') + '@' + L.el.currentTime.toFixed(1) + (L.el.paused ? '(멈춤)' : '') + (L.el.error ? '(오류' + L.el.error.code + ')' : '') + ' rs' + L.el.readyState + ' g' + L.g.gain.value.toFixed(2) + (L.dying ? '(줄어듦)' : '')).join(' | ') + ' · fps ' + Math.round(window.__game.loop.actualFps); })()`);
// duckG 출력의 크기(dB RMS)를 sec초 동안 잰다
//   귀에 가깝게 K-가중 비슷한 거르개(저역 깎고 고역 +4dB)를 거친 뒤 잰다
const rms = (sec) => ev(`new Promise((res) => { const E = window.__audio, C = E.ctx, an = C.createAnalyser(), hp = C.createBiquadFilter(), hs = C.createBiquadFilter(); an.fftSize = 2048;
  hp.type = 'highpass'; hp.frequency.value = 80; hp.Q.value = 0.5; hs.type = 'highshelf'; hs.frequency.value = 1500; hs.gain.value = 4; E[window.__tap ?? "duckG"].connect(hp); hp.connect(hs); hs.connect(an); const b = new Float32Array(2048); let s = 0, n = 0, pk = 0;
  const iv = setInterval(() => { an.getFloatTimeDomainData(b); for (const v of b) (s += v * v, n++, pk = Math.max(pk, Math.abs(v))); }, 40);
  setTimeout(() => { clearInterval(iv); E[window.__tap ?? "duckG"].disconnect(hp); res((10 * Math.log10(s / n + 1e-12)).toFixed(1) + 'dB rms · 최고 ' + (20 * Math.log10(pk + 1e-9)).toFixed(1) + 'dB'); }, ${sec * 1000}); })`);
try {
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 10, y: 10, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 10, y: 10, button: "left", clickCount: 1 });
  await ev("window.__audio.resume(), 1");
  for (let i = 0; i < 40; i++) { const s = await ev("window.__audio.ctx && window.__audio.ctx.state"); if (s === "running") break; await sleep(250); }
  await sleep(4000);
  console.log("타이틀", await st());
  await ev("(() => { const E = window.__audio, o = E.playMusic.bind(E); E.playMusic = (k, s) => ((window.__ls = [k, s]), o(k, s)); return 1; })()");
  await ev('window.__game.loop.wake(); window.__devUnlock = 1; for (const k of ["Title", "Run", "GameOver", "Result"]) window.__game.scene.isActive(k) && k !== "Run" && window.__game.scene.stop(k); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(5000);
  console.log("시작", await st());
  for (const z of zones) {
    await ev(`(() => { window.__FG.travel(window.__run, ${JSON.stringify(z)}, "L"); return 1; })()`);
    for (let i = 0; i < 600; i++) { await sleep(250); if (await ev("!window.__run.frLoad")) break; }
    await sleep(6000);
    console.log(z, await st());
    const r = await rms(8);
    await ev("(() => { const E = window.__audio, [k, s] = window.__ls; E.mrec.__has = E.mrec.has; E.mrec.has = () => !1; E.currentKey = ''; E.playMusic(k, s); return 1; })()");
    await sleep(3000);
    console.log("  녹음", r, "· 합성", await rms(8));
    await ev("(() => { const E = window.__audio, [k, s] = window.__ls; E.mrec.has = E.mrec.__has; E.currentKey = ''; E.playMusic(k, s); return 1; })()");
    await sleep(3500);
  }
  console.log("녹음 크기", await rms(6));
  // 곡 넘김: 끝 6초 전으로 감아 두고 넘어가는지
  await ev("(() => { const L = window.__audio.mrec.lines.find((L) => !L.dying); L.el.currentTime = L.dur - 6; return 1; })()");
  await sleep(3500);
  console.log("넘기는 중", await st());
  await sleep(6000);
  console.log("넘긴 뒤", await st());
  await ev("window.__audio.playMusic('boss', { boss: 1 }), 1");
  await sleep(1200);
  console.log("보스 1.2초", await st());
  await sleep(3000);
  await ev("window.__tap = \"musicBus\""); const rb = await rms(6);
  await ev("(() => { const E = window.__audio; E.mrec.has = () => !1; E.currentKey = ''; E.playMusic('boss_x', { ...(window.__ls?.[1] ?? {}), tempo: 130, boss: !0, wave: 'sawtooth', seed: 7 }); return 1; })()");
  await sleep(2500);
  console.log("보스 녹음", rb, "· 합성", await rms(6));
  await ev("(() => { const E = window.__audio; E.mrec.has = E.mrec.__has; return 1; })()");
  await ev("window.__audio.playMusic('result', {}), 1");
  await sleep(3500);
  console.log("결과", await st());
  await ev("window.__audio.stopMusic(), 1");
  await sleep(1500);
  console.log("멈춤", await st());
  console.log("오류", errors.length ? errors : "없음");
} finally {
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/${created.id}`, { method: "PUT" }).catch(() => {});
}
