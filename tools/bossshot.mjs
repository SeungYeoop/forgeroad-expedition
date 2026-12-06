// ④ 보스 방 사진 + 문 시험   node --import ./tools/json-hook.mjs tools/bossshot.mjs <폴더> [구역,…]
//   구역마다: 복도(예고 구간) 한 장 · 방 전체(화면 배율 1) 한 장. LOCK=1 이면 첫 구역에서 문 잠금·막힘·귀환 막힘을 시험
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
const out = process.argv[2] ?? "shots/s4_room", ids = process.argv[3]?.split(",") ?? ZONES.filter((z) => z.kind === "zone" && z.ring <= 2).map((z) => z.id);
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(8000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
await sleep(2000);
const waitPaint = async () => { for (let i = 0; i < 30; i++) { await sleep(1000); if (i > 2 && (await ev("(() => { let p = 0; for (const ch of window.__run.world.loaded.values()) for (const B of ch.bands?.values() ?? []) B.rt && B.rt._frJob && p++; return p; })()")) === 0) break; } };
const shot = async (name) => { const sh = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${name}.png`, Buffer.from(sh.result.data, "base64")); };
const place = (x, y) => ev(`(() => { const s = window.__run, b = s.player.body; b.x = ${x}; b.y = ${y} - 2; b.vx = b.vy = 0; for (const e of s.enemies) (e.aggro = false); })()`);
let first = true;
for (const zid of ids) {
  const z = ZONES.find((q) => q.id === zid);
  await ev(`(() => { const s = window.__run; s.player.hurt = () => {}; s.player.hp = s.player.maxHp; s.travelTo(${z.c0} * 32 + 90, 1, null, null); })()`);
  await sleep(2500);
  for (let i = 0; i < 160 && !(await ev("!window.__run.frLoad && !!window.__run.world")); i++) await sleep(1000);
  const b = await ev(`(async () => { const s = window.__run, w = s.world, N = await import("/src/forge/natgen.js"), Z = await import("/src/forge/zones.js"), z = Z.ZONES.find((q) => q.id === "${zid}");
    const P = N.planOf(z, { seed: w.gen.seed, Ft: 528, up: Z.upChunk(z), down: Z.downChunk(z) }); const ox = w.lx(${z.c0} * 32);
    return P.boss ? { ox, a: P.boss.a + ox, L: P.boss.L + ox, x0: P.boss.x0 + ox, x1: P.boss.x1 + ox, y: P.boss.y, yA: P.boss.yA, top: P.boss.top, roof: P.boss.roof } : null; })()`);
  if (!b || typeof b === "string") { console.log(zid, "방 없음", b); continue; }
  // 1) 복도 (예고 구간): 주인공은 복도 왼쪽
  await place(b.a + 40, b.yA);
  await waitPaint(); await sleep(800);
  await place(b.a + 40, b.yA); await sleep(1200);
  await shot(`${zid}_a`);
  // 2) 방 전체: 화면 배율 1, 방 가운데
  await place((b.x0 + b.x1) / 2, b.y);
  await waitPaint(); await sleep(600);
  await ev(`(() => { const s = window.__run, cam = s.cameras.main; s._camZ0 = cam.zoom; cam.setZoom(cam.zoom / 2); })()`);
  await waitPaint(); await sleep(1500);
  await shot(`${zid}_b`);
  await ev(`(() => { const s = window.__run, cam = s.cameras.main; cam.setZoom(s._camZ0); })()`);
  if (process.env.LOCK && first) {
    first = false;
    // 3) 잠금 시험: 방 안에 들어서면 문이 닫히는가 · 왼문을 지나갈 수 없는가 · 귀환이 막히는가
    await ev("window.__bossLock = 1");
    await place(b.x0 + 120, b.y); await sleep(1500);
    const st = await ev(`(() => { const s = window.__run, S = s._br; return JSON.stringify({ lock: !!s.bossLock, dyn: (s.world.dyn ?? []).length, br: !!S, key: S?.key, inside: S?.inside, px: s.player.body.x, py: s.player.body.y, fl: window.__bossLock }); })()`);
    // 왼쪽으로 3초 걷기
    await ev(`(() => { const s = window.__run; s._kL = setInterval(() => { s.player.body.vx = -160; }, 16); })()`);
    await sleep(3000);
    const px = await ev(`(() => { const s = window.__run; clearInterval(s._kL); return s.player.body.x; })()`);
    await shot(`${zid}_lock`);
    const rc = await ev(`(async () => { const G = await import("/src/forge/glue.js"); const s = window.__run; try { G.toggleRecall(s); } catch (e) { return "ERR " + e.message; } return !!s.frRecall; })()`);
    await ev(`(async () => { const B = await import("/src/forge/bossroom.js"); window.__bossLock = 0; B.unlock(window.__run); })()`);
    await sleep(1800);
    await shot(`${zid}_open`);
    console.log("잠금 시험", st, "왼문 x", Math.round(b.x0 - 28), "주인공 x", Math.round(px), px > b.x0 - 28 ? "✓ 막힘" : "✗ 지나감", "귀환 시작됨?", rc);
  }
  console.log(zid, b.roof, "ok");
}
console.log("errors", errors.length, errors.slice(0, 3).join("\n"));
await send("Page.close"); process.exit(0);
