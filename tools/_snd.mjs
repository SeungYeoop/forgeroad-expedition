// 소리 확인: 구역에 들어가 걷고 싸우며 난 소리 이름 · 녹음 여부 · 이어지는 소리 · 오류를 적는다
//   node tools/_snd.mjs <구역>
import fs from "node:fs";
const url = "http://localhost:5173/";
const [zid = "g0_m1", out = "shots/s5_1", what = "grass"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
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
const PUMP = "1";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${zid}_wx_${n}.png`, Buffer.from(s.result.data, "base64")); console.log("shot", n); };
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 10, y: 10, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 10, y: 10, button: "left", clickCount: 1 });
  await ev("window.__audio.resume(), 1");
  for (let i = 0; i < 40; i++) { const s = await ev("window.__audio.ctx && window.__audio.ctx.state"); if (s === "running") break; await sleep(250); }
  await ev('window.__game.loop.wake(); window.__devUnlock = 1; for (const k of ["Title", "Run", "GameOver", "Result"]) window.__game.scene.isActive(k) && k !== "Run" && window.__game.scene.stop(k); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); await ev(PUMP); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(2000);
  process.env.FOE && (await ev(`window.__bossTest = ${JSON.stringify(process.env.FOE)}`));
  await ev(`(() => { window.__FG.travel(window.__run, ${JSON.stringify(zid)}, "L"); return 1; })()`);
  for (let i = 0; i < 600; i++) { await sleep(250); await ev(PUMP); if (await ev("!window.__run.frLoad")) break; }
  await sleep(2500);
  await sleep(3000);
  await ev(`(() => { const sc = window.__run; sc.__origRI ??= sc.readInput; window.__rk = { right: 0, left: 0, atk: 0, jump: 0 };
    sc.readInput = function () { sc.__origRI.call(this); const h = this.inp, k = window.__rk; h.left = !!k.left; h.right = !!k.right; h.jump = !!k.jump; h.dash = !1; h.attack = h.attackHeld = !!k.atk; }; return 1; })()`);
  await ev(`(() => { const E = window.__audio; window.__sl = {}; const o = E.play.bind(E), sp = E.samp.play.bind(E.samp);
    E.samp.play = function (n, ...a) { const r = sp(n, ...a); const k = window.__sl[n] ??= [0, 0]; k[0]++; r && k[1]++; return r; };
    E.play = function (n, ...a) { (window.__sl[n] ??= [0, 0]); return o(n, ...a); }; return 1; })()`);
  const st = () => ev("(() => { const E = window.__audio, s = E.samp; return 'amb ' + (E.amb?.type ?? '-') + (E.amb?.rec ? '(rec)' : '(syn)') + ' space ' + E.space.toFixed(2) + ' zone ' + window.__run._sndZone + ' voices ' + s.voices.filter((v) => v.end > E.ctx.currentTime).length + ' loops ' + [...s.loops].map(([k, L]) => k + ':' + L.v.toFixed(2)).join(' ') + ' fps ' + Math.round(window.__game.loop.actualFps); })()");
  await sleep(3000);
  console.log("s0", await st());
  if (process.env.FIGHT) for (const fid of process.env.FIGHT.split(",")) {
    console.log("foe", fid, await ev(`(() => { const sc = window.__run, p = sc.player, W = p.weapons;
      for (const e of sc.enemies) e.remove?.(); sc.enemies = [];
      W.ids = [${JSON.stringify(process.env.W ?? "sword")}, null]; W.slot = 0; W.load(); W.cd = 0;
      const e = sc.spawnEnemy(${JSON.stringify(fid)}, p.cx + 120, p.body.y - 2); e.maxHp = e.hp = e.hp * 3; return e.def.id + ' ' + Math.round(e.body.w) + 'x' + Math.round(e.body.h); })()`));
    for (let k = 0; k < 9; k++) { await ev("window.__rk.right = 1; window.__rk.atk = 1; window.__run.player.hp = window.__run.player.maxHp"); await sleep(350); await ev("window.__rk.right = 0"); await sleep(650); }
    await ev("(() => { window.__rk.atk = 0; for (const e of window.__run.enemies) e.hp = 1, e.receive?.(5, 0, { dir: 1, knock: 0 }); return 1; })()"); await sleep(1500);
  }
  for (let k = 0; k < 6; k++) { await ev("window.__rk.right = 1; window.__rk.atk = 1"); await sleep(1400); await ev("window.__rk.jump = 1"); await sleep(250); await ev("window.__rk.jump = 0; window.__rk.atk = 0"); await sleep(600); }
  await ev("window.__rk.right = 0");
  console.log("s1", await st());
  await sleep(2500);
  console.log("s2", await st());
  console.log("played", await ev("JSON.stringify(Object.entries(window.__sl).map(([n, [a, b]]) => n + (a ? ' ' + b + '/' + a : ' syn')).join(', '))"));
} catch (err) { console.log("FAIL", String(err?.stack ?? err).slice(0, 500)); }
finally { console.log("errors", errors.slice(0, 5)); await send("Page.close"); process.exit(0); }
