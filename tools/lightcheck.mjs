// ⑥ 6-6 빛 규칙 사진 (2026-12-05): 구역마다 같은 화면을 세 번 찍는다
//   A 전체 · B 주인공 숨김 · C 주인공+지형(앞 지형·소품) 숨김 · D 뒷벽까지 숨김 → tools/lightcheck.py 가 밝기를 잰다
//   node --import ./tools/json-hook.mjs tools/lightcheck.mjs <폴더> [구역,…]
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
import { BESTIARY } from "../src/forge/bestiary.js";
const out = process.argv[2] ?? "shots/light", ids = process.argv[3]?.split(",") ?? Object.keys(BESTIARY);
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 200) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
await send("Runtime.enable"); await send("Page.bringToFront");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(9000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
await sleep(3000);
// 숨길 것: 주인공(18~21 사이 주인공·무기·그림자) / 지형(조각 그림 0, 앞 지형 -0.38~-0.3)
const HERO = `(o) => o.depth >= 18 && o.depth <= 21 && /^(hero_|w_|shadow)/.test(o.texture?.key ?? "")`;
const TERR = `(o) => (o.type === "RenderTexture" && o.depth === 0) || /^frterrF/.test(o.texture?.key ?? "")`;
const FOE = `(o) => /^(e_|b_|boss)/.test(o.texture?.key ?? "")`;
const WALL = `(o) => /^frterrW/.test(o.texture?.key ?? "")`;
const hide = (f, v) => ev(`(() => { const s = window.__run, f = ${f}; for (const o of s.children.list) if (f(o)) o.setVisible(${v}); })()`);
for (const zid of ids) {
  const z = ZONES.find((q) => q.id === zid), t = Date.now();
  await ev(`(() => { const s = window.__run; s.player.hurt = () => {}; s.player.hp = s.player.maxHp; s.fr && (s.fr.afx = { ...(s.fr.afx ?? {}), oxy: 1e9 }, s.fr.oxy = 1); /* 물속에서 익사하지 않게 */ s.travelTo(${z.c0} * 32 + 90, 1, null, null); })()`);
  await sleep(2500);
  for (let i = 0; i < 130 && !(await ev("!window.__run.frLoad && !!window.__run.world")); i++) await sleep(1000);
  for (let i = 0; i < 25; i++) { await sleep(1000); if (i > 3 && (await ev("(() => { let p = 0; for (const ch of window.__run.world.loaded.values()) for (const B of ch.bands?.values() ?? []) B.rt && B.rt._frJob && p++; return p; })()")) === 0) break; }
  await ev("for (const e of window.__run.enemies) e.aggro = false; window.__game.scene.getScene('Hud')?.sys.setVisible(false)");
  await sleep(1500);
  // 멈춘 화면에서 세 장 (움직이는 것이 달라지지 않게 장면을 멈춘다)
  await ev("window.__run.scene.pause()");
  await hide(FOE, false); await sleep(200); // 몬스터는 모든 장에서 숨긴다 (주인공·길을 가리지 않게)
  process.env.HIDE_D && (await ev(`for (const o of window.__run.children.list) Math.abs(o.depth - ${+process.env.HIDE_D}) < 0.01 && o.setVisible(false)`));
  await shot(`${zid}_A`);
  // 발 디디는 윗면 (충돌 바위 윗면, 완만한 곳): 화면 좌표 [x, y] — lightcheck.py가 이 자리 밝기만 잰다 (풀잎·소품 끝은 빼고)
  const tops = await ev(`(() => { const s = window.__run, w = s.world, cam = s.cameras.main, k = 1280 / cam.width, o = (w.originChunk ?? 0) * 512, out = [];
    const sol = (x, y) => w.fsolid(Math.floor(x) + o, Math.floor(y));
    const top = (x, y) => { for (let d = 0; d <= 4; d++) { if (sol(x, y + d) && !sol(x, y + d - 1)) return y + d; if (sol(x, y - d) && !sol(x, y - d - 1)) return y - d; } return null; };
    for (let sx = 0; sx < cam.width; sx += 1) { const x = cam.scrollX + sx;
      for (let sy = 2; sy < cam.height - 4; sy++) { const y = Math.floor(cam.scrollY + sy);
        if (!sol(x, y) || sol(x, y - 1) || sol(x, y - 2) || !sol(x, y + 3)) continue;
        const l = top(x - 3, y), r = top(x + 3, y);
        l !== null && r !== null && Math.abs(r - l) <= 4 && out.push([Math.round(sx * k), Math.round((y - cam.scrollY) * k)]); } }
    return JSON.stringify({ k, tops: out }); })()`);
  fs.writeFileSync(`${out}/${zid}_tops.json`, tops);
  await hide(HERO, false); await sleep(120); await shot(`${zid}_B`);
  await hide(TERR, false); await sleep(120); await shot(`${zid}_C`);
  await hide(WALL, false); await sleep(120); await shot(`${zid}_D`);
  await hide(WALL, true); await hide(TERR, true); await hide(HERO, true); await hide(FOE, true);
  await ev("window.__run.scene.resume(); window.__game.scene.getScene('Hud')?.sys.setVisible(true)");
  console.log(zid, Math.round((Date.now() - t) / 1000) + "s");
}
console.log("errors", errors.length, errors.slice(0, 3).join("\n"));
await send("Page.close"); process.exit(0);
