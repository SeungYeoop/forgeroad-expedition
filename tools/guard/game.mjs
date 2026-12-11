// 실게임 흐름 한 바퀴 (헤드리스 크롬): 새 저장 → 타이틀 → 거점(시설 창 전부) → 탐험(창들 · 걷기 · 싸움 · 쓰러짐) → 결과
// 각 지점에서 화면 글자 · 장면 · 저장 · 주인공 값 · 텍스처(크기·픽셀 해시)를 모으고 스크린샷을 남긴다.
// Math.random은 시드로 고정한다(완전히 같지는 않음 → guard.mjs가 두 번 돌려 흔들리는 값은 뺀다).
import fs from "node:fs";
import { openTab, KEYS } from "./cdp.mjs";

const PAGE_HELPERS = `(() => {
  let s = 20261209 >>> 0;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const fnv = (u) => { let h = 2166136261; for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); return (h >>> 0).toString(36); };
  const walk = (list, out, vis) => { for (const o of list ?? []) { const v = vis && o.visible !== false && o.alpha !== 0; if (v && (o.type === "Text" || o.type === "BitmapText") && String(o.text).trim()) out.push(String(o.text).trim().replace(/\\s+/g, " ")); if (o.list) walk(o.list, out, v); } };
  window.__guard = {
    scenes: () => window.__game.scene.getScenes(true).map((s) => s.sys.settings.key),
    texts: () => { const out = []; for (const sc of window.__game.scene.getScenes(true)) walk(sc.sys.displayList.list, out, true); return [...new Set(out)].sort(); },
    prims: (o) => { const r = {}; if (!o) return r; for (const k of Object.keys(o).sort()) { const v = o[k]; if (typeof v === "number") r[k] = Math.round(v * 1000) / 1000; else if (typeof v === "string" || typeof v === "boolean") r[k] = v; } return r; },
    save: () => { const r = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); let v = localStorage.getItem(k); try { v = JSON.parse(v); } catch {} r[k] = v; } return r; },
    textures: () => {
      const r = {}; let budget = 60e6;
      for (const [k, t] of Object.entries(window.__game.textures.list)) {
        if (k.startsWith("__")) continue;
        const src = t.source?.[0]; if (!src) continue;
        const w = src.width, h = src.height; let px = "";
        const img = src.image;
        if (img && img.getContext && w * h <= 4e6 && (budget -= w * h) > 0) { try { px = fnv(new Uint32Array(img.getContext("2d").getImageData(0, 0, w, h).data.buffer)); } catch { px = "?"; } }
        r[k] = w + "x" + h + "/" + Object.keys(t.frames).length + (px ? "/" + px : "");
      }
      return r;
    },
  };
})();`;

export async function runGame({ url = "http://localhost:5173/", port = 9333, shots = null, coverage = false, log = () => {} } = {}) {
  const T = await openTab({ port });
  const R = { cp: {}, textures: null, timings: {}, coverage: null };
  const cp = async (name, extra = {}) => {
    T.stage = name;
    const c = { scenes: await T.ev("__guard.scenes()"), texts: await T.ev("__guard.texts()"), ...extra };
    R.cp[name] = c;
    if (shots) fs.writeFileSync(`${shots}/${name}.png`, await T.shot());
    log(name, c.scenes.join(","), c.texts.length + " texts");
    return c;
  };
  const k = (n, hold) => T.key(...KEYS[n], hold);
  const runReady = "!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())";
  try {
    await T.send("Runtime.enable"); await T.send("Page.enable"); await T.send("Network.enable"); await T.send("Page.bringToFront");
    await T.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await T.send("Page.addScriptToEvaluateOnNewDocument", { source: PAGE_HELPERS });
    if (coverage) { await T.send("Profiler.enable"); await T.send("Profiler.startPreciseCoverage", { callCount: true, detailed: false }); }
    await T.send("Page.navigate", { url }); await T.sleep(800);
    await T.ev("localStorage.clear(), indexedDB.databases ? indexedDB.databases().then(L => Promise.all(L.map(d => new Promise(r => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = r; })))) : 0");
    // ── 타이틀 ──
    T.stage = "boot";
    let t0 = Date.now();
    await T.send("Page.navigate", { url });
    if (!(await T.until("window.__game && window.__game.scene.isActive('Title')", 90000))) throw new Error("타이틀이 안 뜸");
    R.timings.title = Date.now() - t0;
    await T.sleep(6000);
    await cp("title", { menu: await T.ev("(window.__game.scene.getScene('Title').menu ?? []).map(m => m.label)") });
    // ── 새로 시작 ──
    t0 = Date.now();
    await k("Enter");
    const toHub = await T.until("window.__guard.scenes().includes('Hub') && window.__hub && window.__hub.player", 60000);
    R.timings.hub = Date.now() - t0;
    if (!toHub) throw new Error("새로 시작 → 거점으로 안 감: " + (await T.ev("__guard.scenes().join()")));
    await T.sleep(5000);
    await cp("hub", { save: await T.ev("__guard.save()"), player: await T.ev("__guard.prims(window.__hub.player)"), facilities: await T.ev("window.__hub.facilities.map(f => f.id + '@' + Math.round(f.x))") });
    // 시설 창 하나씩: 거점 안 시설만 (출구 · 길드 회관 출입 빼고)
    // 세 층 (2026-12-11): 마을 광장 → 하늘 정원 → 지하 공방 → 다시 광장
    for (const fl of ["ground", "sky", "under"]) {
    if (fl !== "ground") {
      T.stage = "floor_" + fl;
      await T.ev(`window.__hub.goFloor("${fl}")`);
      if (!(await T.until(`window.__hub && window.__hub.hubFloor === "${fl}" && window.__hub.player && !window.__hub.leaving`, 30000))) throw new Error(fl + " 층으로 안 감");
      await T.sleep(2500);
      await cp("floor_" + fl, { facilities: await T.ev("window.__hub.facilities.map(f => f.id + '@' + Math.round(f.x))") });
    }
    const fac = await T.ev("window.__hub.facilities.filter(f => !/^exit|^guild$|^hallExit$|^to[A-Z]/.test(f.id)).map(f => f.id)");
    for (const id of fac) {
      T.stage = "fac_" + id;
      await T.ev(`(() => { const h = window.__hub, f = h.facilities.find(q => q.id === "${id}"); h.player.x = f.x; h.panelOpen = f.open(); })()`);
      await T.sleep(1500);
      await cp("fac_" + id);
      await k("Escape"); await T.sleep(700);
      // 아직 열려 있으면 한 번 더
      if (await T.ev("!!window.__hub.panelOpen || !!window.__hub.hud?.modal")) { await k("Escape"); await T.sleep(600); }
      await T.ev("window.__hub.panelOpen && window.__hub.panelOpen.close && window.__hub.panelOpen.close(), window.__hub.panelOpen = null");
      await T.sleep(400);
    }
    }
    await T.ev(`window.__hub.goFloor("ground")`);
    await T.until(`window.__hub && window.__hub.hubFloor === "ground" && window.__hub.player && !window.__hub.leaving`, 30000);
    await T.sleep(1500);
    // ── 탐험 ──
    T.stage = "run_load";
    t0 = Date.now();
    await T.ev("window.__hub.player.x = (window.__hub.facilities.find(f => f.id === 'exit' || f.id === 'exitR') ?? {}).x ?? window.__hub.player.x, window.__hub.startRun()");
    if (!(await T.until(runReady, 120000, 500))) throw new Error("탐험 로딩이 안 끝남");
    R.timings.run = Date.now() - t0;
    await T.sleep(3000);
    await cp("run", { zone: await T.ev("window.__FG.zoneNameOf(window.__run)"), player: await T.ev("__guard.prims(window.__run.player)") });
    for (const [n, key] of [["bag", "Tab"], ["map", "m"], ["destiny", "v"], ["pause", "Escape"]]) {
      await k(key); await T.sleep(1600); await cp("run_" + n); await k(key); await T.sleep(900);
    }
    T.stage = "walk";
    const x0 = await T.ev("window.__run.player.cx");
    await k("d", 1500); await k(" ", 150); await T.sleep(1200);
    const moved = (await T.ev("window.__run.player.cx")) - x0;
    await cp("run_walk", { moved: moved > 20 });
    // ── 싸움 ──
    T.stage = "fight";
    const foes = await T.ev("(window.__run.currentRegion().enemies ?? []).slice(0, 3).map(e => e.id ?? e)");
    const n0 = await T.ev("window.__run.enemies.length");
    await T.ev(`(() => { const s = window.__run; ${JSON.stringify(foes)}.forEach((k, i) => s.spawnEnemy(k, s.player.cx + 70 + i * 26, s.player.body.y - 4, {})); })()`);
    await T.sleep(500);
    const spawned = await T.ev(`window.__run.enemies.slice(${n0}).map(e => e.def?.id + ':' + e.maxHp)`);
    for (let i = 0; i < 8; i++) { await T.click(760, 380); await T.sleep(700); }
    await cp("fight", { foes, spawned: spawned.sort(), hurtSome: await T.ev(`window.__run.enemies.slice(${n0}).some(e => e.dead || e.hp < e.maxHp)`) });
    // ── 쓰러짐 → 결과 ──
    T.stage = "death";
    await T.ev("window.__run.player.hp = 1; window.__run.player.iframes = 0; window.__run.player.die()");
    await T.sleep(3500);
    await cp("death");
    const toResult = await T.until("window.__guard.scenes().includes('Result')", 25000);
    if (toResult) { await T.sleep(2500); await cp("result"); }
    else await cp("result", { missing: true });
    await k("Enter"); await T.sleep(1000); await k("Enter");
    await T.until("window.__guard.scenes().includes('Hub') && window.__hub && window.__hub.player", 60000);
    await T.sleep(3000);
    await cp("back_hub", { save: await T.ev("__guard.save()") });
    T.stage = "textures";
    R.textures = await T.ev("__guard.textures()");
    R.heapMB = await T.ev("performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0");
    if (coverage) R.coverage = (await T.send("Profiler.takePreciseCoverage")).result.result.filter((s) => s.url.includes("/src/"));
  } catch (e) {
    R.fatal = T.stage + " | " + e.message;
  } finally {
    R.errors = T.errors; R.warns = T.warns; R.net = T.net;
    await T.close();
  }
  return R;
}
