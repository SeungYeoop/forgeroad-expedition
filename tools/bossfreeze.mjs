// 보스 방에 들어설 때 멈춤 재기: 실제 보스 구역 → 복도 → 방 안으로 걸어 들어가며 프레임 간격 · 잠금 함수 시간 · 긴 작업을 잰다
//   node --import ./tools/json-hook.mjs tools/bossfreeze.mjs <폴더> [구역=g1_0]
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
const out = process.argv[2] ?? "shots/bossfreeze", zid = process.argv[3] ?? "g1_0";
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (expr, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(100); } return false; };
await send("Runtime.enable");
await send("Page.bringToFront");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(6000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
await sleep(2000);
const z = ZONES.find((q) => q.id === zid);
await ev(`(() => { const s = window.__run; s.player.hurt = () => {}; s.travelTo(${z.c0} * 32 + 90, 1, null, null); })()`);
await sleep(2500);
for (let i = 0; i < 160 && !(await ev("!window.__run.frLoad && !!window.__run.world")); i++) await sleep(1000);
const b = await ev(`(async () => { const s = window.__run, w = s.world, N = await import("/src/forge/natgen.js"), Z = await import("/src/forge/zones.js"), z = Z.ZONES.find((q) => q.id === "${zid}");
  const P = N.planOf(z, { seed: w.gen.seed, Ft: 528, up: Z.upChunk(z), down: Z.downChunk(z) }); const ox = w.lx(${z.c0} * 32);
  return P.boss ? { x0: P.boss.x0 + ox, x1: P.boss.x1 + ox, y: P.boss.y, a: P.boss.a + ox, yA: P.boss.yA, dir: P.boss.dir ?? 1 } : null; })()`);
if (!b || typeof b === "string") { console.log("방 없음", b); process.exit(1); }
const place = (x, y) => ev(`(() => { const s = window.__run, p = s.player.body; p.x = ${x}; p.y = ${y} - 2; p.vx = p.vy = 0; })()`);
console.log("시작 상태", await ev("JSON.stringify({ done: window.__run.fr?.bossDone ?? null, kills: window.__save.data.bossKills ?? null })"));
// 복도 입구에 서서 그림이 다 그려질 때까지 기다린다
await place(b.a + (b.dir > 0 ? 40 : -40), b.yA);
await sleep(6000);
// 재기 시작: 프레임 간격 + 긴 작업(PerformanceObserver) + 잠금 함수 시간
await ev(`(() => {
  const M = window.__frz = { gaps: [], long: [], t: performance.now(), lockMs: null };
  let last = performance.now();
  const f = (t) => { M.gaps.push([Math.round(t - M.t), Math.round(t - last)]); last = t; M.on && requestAnimationFrame(f); };
  M.on = 1; requestAnimationFrame(f);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) M.long.push([Math.round(e.startTime - M.t), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: false }); } catch {}
})()`);
// 방 문 앞까지 순간 이동한 뒤 걸어 들어간다 (오른쪽 키 / 왼쪽 키)
const doorX = b.dir > 0 ? b.x0 - 60 : b.x1 + 60;
await place(doorX, b.y);
await sleep(1500);
const key = b.dir > 0 ? "ArrowRight" : "ArrowLeft", code = key;
await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: b.dir > 0 ? 39 : 37 });
const trace = [];
const locked = await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 6000) { const r = await ev("JSON.stringify([Math.round(window.__run.player.x), window.__run._br?.mode, !!window.__run._br?.inside, !!window.__run.bossLock])"); trace.push(r); if (r.endsWith("true]")) return true; await sleep(200); } return false; })();
console.log("걸음", trace.join(" "));
await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: b.dir > 0 ? 39 : 37 });
const tLock = await ev("Math.round(performance.now() - window.__frz.t)");
const fought = await until("window.__run._br?.mode === 'fight'", 40000);
const tFight = await ev("Math.round(performance.now() - window.__frz.t)");
await sleep(1500);
const sh = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync(`${out}/fight_${zid}.png`, Buffer.from(sh.result.data, "base64"));
const M = await ev("(() => { const M = window.__frz; M.on = 0; return JSON.stringify(M); })()");
const R = JSON.parse(M);
const big = R.gaps.filter(([, g]) => g > 40);
console.log(JSON.stringify({ zid, dir: b.dir, locked, tLock, fought, tFight, bx: await ev("Math.round(window.__run._br?.boss?.cx ?? 0)"), px: await ev("Math.round(window.__run.player.x)"), mode: await ev("window.__run._br?.mode"), boss: await ev("window.__run._br?.boss?.def?.id"), maxGap: Math.max(...R.gaps.map((g) => g[1])), gaps40: big, long: R.long, errors }, null, 0));
// 날먹 막기 시험 (PERCH=1): 돌담 위(그래스메어 하르)에 올려 두고, 맞는지 본다
if (process.env.PERCH && fought) {
  await ev(`(() => { const s = window.__run; s.__hits = []; s.player.hurt = (o) => s.__hits.push(o.dmg); const S = s._br, ox = S.ox ?? 0, w = S.walls?.[1]; const x = ox + (w ? w.x : (S.rm.b.x0 + S.rm.b.x1) / 2); const b = s.player.body; b.x = x - (b.w ?? 12) / 2; b.y = S.rm.b.y - 80; b.vx = b.vy = 0; })()`);
  const P0 = [];
  for (let i = 0; i < 16; i++) { await sleep(500); P0.push(await ev("JSON.stringify([Math.round(window.__run.player.body.y), !!window.__run.player.body.onGround, +(window.__run._br.perchT ?? 0).toFixed(1), !!window.__run._br.rock, window.__run.__hits.length])")); }
  console.log("버티기", P0.join(" "));
  const sh2 = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${out}/perch_${zid}.png`, Buffer.from(sh2.result.data, "base64"));
}
ws.close();
await fetch(`http://127.0.0.1:9333/json/close/${c.id}`);
