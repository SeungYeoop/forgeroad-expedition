// 종합 점검: node --import ./tools/json-hook.mjs tools/_audit.mjs <폴더> [단계,...]   (5173 · 9333)
//   boot 새 저장 부팅 · hub 거점 걷기 · run 탐험 화면들 · fight 싸움·쓰러짐·결과 · zones 48구역 · sizes 화면 크기
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
const [out = "shots/audit", only = "boot,hub,run,fight,zones,sizes"] = process.argv.slice(2);
const parts = only.split(",");
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("about:blank"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [], warns = [], net = [];
let stage = "init";
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(stage + " | " + (d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text)?.slice(0, 400));
  else if (d.method === "Runtime.consoleAPICalled" && (d.params.type === "error" || d.params.type === "warning")) warns.push(stage + " | " + d.params.type + " " + d.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
  else if (d.method === "Network.responseReceived" && d.params.response.status >= 400) net.push(stage + " | " + d.params.response.status + " " + d.params.response.url);
  else if (d.method === "Network.loadingFailed" && !d.params.canceled) net.push(stage + " | FAIL " + d.params.errorText + " " + d.params.requestId);
  else if (d.method === "Page.javascriptDialogOpening") send("Page.handleJavaScriptDialog", { accept: true }); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
const key = async (k, code, vk, hold = 100) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await sleep(hold); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); };
const fps = (ms = 2000) => ev(`new Promise((res) => { let n = 0, worst = 0, last = performance.now(); const t0 = last; const f = (t) => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < ${ms}) requestAnimationFrame(f); else res(Math.round(n * 1000 / (t - t0)) + "fps worst " + Math.round(worst) + "ms"); }; requestAnimationFrame(f); })`);
const mem = () => ev("performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + 'MB' : '?'");
const log = (...a) => console.log(`[${stage}]`, ...a);
const ready = async () => { for (let i = 0; i < 200; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) return true; } return false; };
try {
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable"); await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:5173/" }); await sleep(1500);
  await ev("localStorage.clear()");
  // ── 부팅 ──
  stage = "boot";
  const t0 = Date.now();
  await send("Page.navigate", { url: "http://localhost:5173/" });
  let tg = 0, tt = 0;
  for (let i = 0; i < 400; i++) { await sleep(250); if (!tg && (await ev("!!window.__game"))) tg = Date.now() - t0; if (tg && (await ev("window.__game.scene.isActive('Title')"))) { tt = Date.now() - t0; break; } }
  log("game", tg, "ms · title", tt, "ms");
  await sleep(1500); await shot("boot_title_early");
  await sleep(5000); await shot("boot_title");
  log("menu", await ev("JSON.stringify((window.__game.scene.getScene('Title').menu ?? []).map(m => m.label))"), await fps(), await mem());
  if (parts.includes("boot")) {
    // 새 저장으로 시작 단추
    await key("Enter", "Enter", 13); await sleep(2500); await shot("boot_after_enter");
    log("scenes", await ev("window.__game.scene.getScenes(true).map(s => s.sys.settings.key).join()"));
    await sleep(8000); await shot("boot_after_enter2");
    log("scenes2", await ev("window.__game.scene.getScenes(true).map(s => s.sys.settings.key).join()"), await fps());
  }
  if (parts.includes("hub")) {
    stage = "hub";
    await ev('for (const s of window.__game.scene.getScenes(true)) s.scene.stop(); window.__game.scene.start("Hub", {})'); await sleep(9000);
    log("hub", await fps(), await mem(), "W", await ev("window.__hub.cameras.main.getBounds?.().width ?? ''"));
    await shot("hub_0");
    for (let i = 1; i <= 4; i++) { await key("d", "KeyD", 68, 2600); await sleep(600); await shot("hub_" + i); }
    log("facilities", await ev("window.__hub.facilities.map(f => f.id + '@' + Math.round(f.x ?? f.cx ?? 0)).join(' ')"));
    log("hub after walk", await fps());
  }
  if (parts.includes("run") || parts.includes("fight") || parts.includes("zones")) {
    stage = "run";
    const ts = Date.now();
    await ev('for (const s of window.__game.scene.getScenes(true)) s.scene.stop(); window.__game.scene.start("Run")');
    await sleep(800); await shot("run_loading");
    log("ready", await ready(), Date.now() - ts, "ms");
    await sleep(2000);
    log("zone", await ev("window.__FG.zoneNameOf(window.__run)"), await fps(3000), await mem());
    await shot("run_start");
  }
  if (parts.includes("run")) {
    for (const [n, k, code, vk] of [["bag", "Tab", "Tab", 9], ["map", "m", "KeyM", 77], ["destiny", "v", "KeyV", 86]]) {
      await key(k, code, vk); await sleep(1800); await shot("run_" + n); log(n, await fps(1000)); await key(k, code, vk); await sleep(800);
    }
    await key("Escape", "Escape", 27); await sleep(1200); await shot("run_pause"); await key("Escape", "Escape", 27); await sleep(800);
    await key("b", "KeyB", 66); await sleep(1500); await shot("run_recall"); await key("b", "KeyB", 66); await sleep(800);
    // 걷기 · 뛰기
    await key("d", "KeyD", 68, 3000); await key(" ", "Space", 32, 150); await sleep(1500); await shot("run_walk");
    log("after walk", await fps(), await ev("JSON.stringify({x: Math.round(window.__run.player.cx), y: Math.round(window.__run.player.cy), hp: window.__run.player.hp})"));
  }
  if (parts.includes("fight")) {
    stage = "fight";
    const ids = await ev("JSON.stringify((window.__run.currentRegion().enemies ?? []).slice(0, 6))");
    log("region enemies", ids);
    await ev(`(() => { const s = window.__run, L = JSON.parse(${JSON.stringify(ids)}); L.slice(0, 4).forEach((k, i) => s.spawnEnemy(k, s.player.cx + 60 + i * 30, s.player.body.y - 4, {})); })()`);
    for (let i = 0; i < 6; i++) { await sleep(1500); await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 700, y: 360, button: "left", clickCount: 1 }); await sleep(80); await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 700, y: 360, button: "left", clickCount: 1 }); }
    await shot("fight_mid");
    log("fight", await fps(), await ev("JSON.stringify({hp: window.__run.player.hp, max: window.__run.player.maxHp, enemies: window.__run.enemies.filter(e => !e.dead).length})"));
    await ev("window.__run.player.hp = 1; window.__run.player.iframes = 0; window.__run.player.die ? window.__run.player.die() : 0");
    await sleep(2500); await shot("fight_die"); await sleep(6000); await shot("fight_die2");
    log("after die scenes", await ev("window.__game.scene.getScenes(true).map(s => s.sys.settings.key).join()"));
    await sleep(6000); await shot("fight_die3");
    log("after die scenes2", await ev("window.__game.scene.getScenes(true).map(s => s.sys.settings.key).join()"));
  }
  if (parts.includes("zones")) {
    stage = "zones";
    await ev('for (const s of window.__game.scene.getScenes(true)) s.scene.stop(); window.__game.scene.start("Run")'); await ready(); await sleep(1500);
    for (const z of ZONES.filter((q) => q.kind === "zone")) {
      stage = "zone " + z.id;
      const tz = Date.now();
      await ev(`(() => { const sc = window.__run; sc.player.iframes = 1e9; sc.player.hp = sc.player.maxHp; window.__devUnlock = 1; window.__FG.travel(sc, "${z.id}", "L"); })()`);
      await sleep(2000);
      for (let i = 0; i < 60 && (await ev("window.__FG.zoneOfPlayer(window.__run)?.id")) !== z.id; i++) await sleep(500);
      const tin = Date.now() - tz;
      await sleep(1500);
      const f = await fps(1500);
      log(z.name, "in", tin, "ms", f, await mem(), await ev("JSON.stringify({ en: window.__run.enemies.filter(e => !e.dead).length, x: Math.round(window.__run.player.cx), y: Math.round(window.__run.player.cy), zone: window.__FG.zoneNameOf(window.__run) })"));
      await shot("zone_" + z.id);
    }
  }
  if (parts.includes("sizes")) {
    stage = "sizes";
    for (const [w, h, mob] of [[1920, 1080, 0], [1024, 768, 0], [390, 844, 1], [844, 390, 1]]) {
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: !!mob });
      await sleep(1500); await shot(`size_${w}x${h}`);
    }
  }
} finally {
  console.log("\nERRORS", errors.length); for (const e of [...new Set(errors)].slice(0, 30)) console.log(" ", e);
  console.log("WARNS", warns.length); for (const e of [...new Set(warns)].slice(0, 40)) console.log(" ", e);
  console.log("NET", net.length); for (const e of [...new Set(net)].slice(0, 20)) console.log(" ", e);
  await send("Page.close"); process.exit(0);
}
