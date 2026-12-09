// 소리 확인: 게임을 띄워 녹음 음원 묶음을 불러오고, 표의 모든 소리를 하나씩 내며 마스터 출력의 최고점 · RMS를 잰다
//   node tools/sndcheck.mjs [이름,이름…]   (개발 서버 5173 · 크롬 9333)
//   합격: 불러오기 실패 0 · 모든 소리가 실제로 들림(최고점 > −40dBFS) · 찢어짐(최고점 > −0.5dBFS) 0 · 오류 0
import fs from "node:fs";
const only = process.argv[2]?.split(",");
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await send("Runtime.enable"); await send("Page.bringToFront");
  for (let i = 0; i < 160 && !(await ev("!!window.__audio && !!window.__game")); i++) await sleep(500);
  await sleep(2000);
  // 사용자 입력(자동 재생 막힘 풀기)
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 10, y: 10, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 10, y: 10, button: "left", clickCount: 1 });
  await ev("window.__audio.resume(), 1");
  for (let i = 0; i < 40; i++) { const s = await ev("window.__audio.ctx && window.__audio.ctx.state"); if (s === "running") break; await sleep(250); }
  process.env.SYNTH && (await ev("window.__audio.samp.play = () => false, 1"));
  await ev(`(async () => { const E = window.__audio, M = (await import("/src/forge/audsamp.js")).SND_MAN; await Promise.all(Object.keys(M.groups).map((g) => E.samp.load(g))); return 1; })()`);
  const st = await ev(`(async () => { const E = window.__audio, M = (await import("/src/forge/audsamp.js")).SND_MAN; const all = Object.values(M.groups).flat(); return { state: E.ctx.state, files: all.length, loaded: all.filter((f) => E.samp.buf.has(f)).length, miss: all.filter((f) => !E.samp.buf.has(f)).slice(0, 8) }; })()`);
  console.log(JSON.stringify(st));
  // 마스터 뒤에 분석기
  await ev(`(() => { const E = window.__audio; E.__an = E.ctx.createAnalyser(); E.__an.fftSize = 2048; E.limiter.connect(E.__an); E.samp.gcT = Infinity; E.setVolumes(0, 1, 1); E.stopMusic(); E.setAmbience(null); E.cave && E.cave.stop(E.ctx.currentTime); return 1; })()`);
  const names = only ?? (await ev(`(async () => Object.keys((await import("/src/forge/audsamp.js")).SND_MAN.sounds))()`));
  const rows = [];
  for (const n of names) {
    const r = await ev(`(async () => { const E = window.__audio, a = E.__an, buf = new Float32Array(a.fftSize); let pk = 0, ss = 0, cnt = 0;
      const loop = n => n.startsWith("loop_"); if (loop(${JSON.stringify(n)})) E.samp.loop(${JSON.stringify(n)}, 1); else E.play(${JSON.stringify(n)}, 1);
      const t0 = performance.now(); while (performance.now() - t0 < (loop(${JSON.stringify(n)}) ? 2500 : 1300)) { a.getFloatTimeDomainData(buf); for (const v of buf) { const q = Math.abs(v); q > pk && (pk = q); ss += v * v; } cnt += buf.length; await new Promise((r) => setTimeout(r, 20)); }
      loop(${JSON.stringify(n)}) && E.samp.loop(${JSON.stringify(n)}, 0); for (const v of E.samp.voices) E.samp.kill(v, E.ctx.currentTime);
      return [20 * Math.log10(pk + 1e-9), 10 * Math.log10(ss / cnt + 1e-12)]; })()`);
    rows.push([n, ...(Array.isArray(r) ? r.map((v) => +v.toFixed(1)) : [r])]);
    await sleep(150);
  }
  for (const r of rows) console.log(r.join("\t"));
  const silent = rows.filter((r) => !(r[1] > -40)), clip = rows.filter((r) => r[1] > -0.5);
  console.log("silent", silent.map((r) => r[0]).join(" ") || 0, "| clip", clip.map((r) => r[0]).join(" ") || 0);
  fs.mkdirSync("tools/out", { recursive: true });
  fs.writeFileSync(process.env.SYNTH ? "tools/out/sndcheck_synth.tsv" : "tools/out/sndcheck.tsv", rows.map((r) => r.join("\t")).join("\n"));
} catch (e) { console.log("FAIL", String(e?.stack ?? e).slice(0, 400)); }
finally { console.log("errors", errors.slice(0, 5)); await send("Page.close"); process.exit(0); }
