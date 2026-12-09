// 기준 측정 (퀄리티 계획 0단계): 구역 로딩·fps, 무기별 초당 피해·공격 길이
//   node --import ./tools/json-hook.mjs tools/baseline.mjs zones [구역,…]   → 구역마다 로딩 ms · 서 있을 때/달릴 때 fps
//   node --import ./tools/json-hook.mjs tools/baseline.mjs weapons [무기,…] → 허수아비를 DUR초(기본 20) 때려 초당 피해(치명 전 값)
//   node tools/baseline.mjs table                                         → 무기 정의에서 앞·판정·뒤 시간과 이론 초당 위력
//   결과 JSON은 OUT=파일 로 저장 (기본 shots/baseline_<모드>.json). 헤드리스는 느리므로 절대값보다 전후 비교용
import fs from "node:fs";
const mode = process.argv[2] ?? "zones";
const pick = process.argv[3]?.split(",");
const OUT = process.env.OUT ?? `shots/baseline_${mode}.json`;
fs.mkdirSync("shots", { recursive: true });

if (mode === "table") {
  // 무기 표(src/engine/data/weapons.js의 WEAPONS = [ … ])를 잘라 읽는다
  const src = fs.readFileSync(new URL("../src/engine/data/weapons.js", import.meta.url), "utf8");
  const a = src.indexOf("WEAPONS = ["), b = src.indexOf("  WEAPON_BY_ID = Object.fromEntries(WEAPONS.map");
  const W = Function("return " + src.slice(a + 10, b).replace(/,\s*$/, ""))();
  const rows = W.map((w) => {
    const steps = w.combo.map((s) => ({ arc: s.arc, wind: Math.round(s.windup * 1000), act: Math.round(s.active * 1000), rec: Math.round((s.interval - s.windup - s.active) * 1000), total: Math.round(s.interval * 1000), power: s.power }));
    const P = w.combo.reduce((q, s) => q + s.power, 0), T = w.combo.reduce((q, s) => q + s.interval, 0);
    return { id: w.id, name: w.name, kind: w.kind, flat: w.flat, crit: w.critBonus, powerPerSec: Math.round((P / T) * 1000) / 1000, cycle: Math.round(T * 1000), steps };
  });
  for (const r of rows) console.log(r.id.padEnd(10), "위력/초", String(r.powerPerSec).padEnd(6), "한 바퀴", r.cycle + "ms", r.steps.map((s) => `${s.arc}(${s.wind}/${s.act}/${s.rec})×${s.power}`).join(" "));
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
  process.exit(0);
}

const url = process.env.TEST_URL || "http://localhost:5173/";
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => {
  const d = JSON.parse(e.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await ev('window.__devUnlock = 1; window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(3000);
  console.log("camera", await ev("JSON.stringify({ zoom: window.__run.cameras.main.zoom, w: window.__run.cameras.main.width, h: window.__run.cameras.main.height, armor: window.__run.player.stats.armorId, weapon: window.__run.player.weapons.id })"));
  // 프레임 간격 기록기 + 봇 입력
  await ev(`(() => {
    const sc = window.__run, p = sc.player;
    window.__B = { run: 0, attack: 0, aim: null };
    sc.__origRI ??= sc.readInput;
    sc.readInput = function () { sc.__origRI.call(this); const B = window.__B, h = this.inp; h.left = !1; h.right = B.run > 0; h.attackHeld = !!B.attack; h.attack = !1; h.dash = h.jump = h.special = !1; h.skills = [!1, !1, !1, !1]; if (B.aim) { h.aimX = B.aim.cx; h.aimY = B.aim.cy; } };
    p.hurt = () => {};
    window.__ftRec = (ms) => new Promise((res) => { const ft = []; let last = performance.now(); const t0 = last; const f = (t) => { ft.push(t - last); last = t; t - t0 < ms ? requestAnimationFrame(f) : res(ft.slice(1)); }; requestAnimationFrame(f); });
    window.__ftSum = (ft) => { const s = [...ft].sort((a, b) => a - b), tot = ft.reduce((a, b) => a + b, 0); return { fps: Math.round((ft.length / tot) * 10000) / 10, p95: Math.round(s[Math.floor(s.length * 0.95)] ?? 0), max: Math.round(s[s.length - 1] ?? 0) }; };
    return 1;
  })()`);

  if (mode === "zones") {
    const { ZONES } = await import("../src/forge/zones.js");
    const { BESTIARY } = await import("../src/forge/bestiary.js");
    const ids = pick ?? Object.keys(BESTIARY);
    for (const zid of ids) {
      // 실제 구역 이동 경로(로딩 화면 → 설계 → 띠 그리기)를 그대로 쓴다
      await ev(`(() => { const sc = window.__run; sc.zoneBusy = 0; window.__lt0 = performance.now(); window.__FG.travel(sc, ${JSON.stringify(zid)}, "L"); return 1; })()`);
      let ms = -1;
      for (let i = 0; i < 400; i++) { await sleep(250); if (await ev("!window.__run.frLoad && !window.__run.zoneBusy")) { ms = Math.round(await ev("performance.now() - window.__lt0")); break; } }
      await sleep(2500);
      const idle = await ev(`window.__ftRec(4000).then(window.__ftSum)`);
      await ev("window.__B.run = 1");
      const run = await ev(`window.__ftRec(4000).then(window.__ftSum)`);
      await ev("window.__B.run = 0");
      const info = await ev(`(() => { const sc = window.__run; return { region: sc.currentRegion?.()?.name, foes: sc.enemies.filter((e) => !e.dead).length }; })()`);
      const z = ZONES.find((q) => q.id === zid);
      const r = { zone: zid, name: z?.name, loadMs: ms, idle, run, foes: info?.foes };
      console.log(JSON.stringify(r));
      out.push(r);
    }
  } else if (mode === "weapons") {
    const ids = pick ?? ["sword", "greatsword", "dual", "spear", "bow", "staff", "hammer", "scythe", "crossbow", "gauntlet"];
    await ev(`(() => { const sc = window.__run; window.__FG.travel(sc, "g1_0", "L"); return 1; })()`);
    for (let i = 0; i < 400; i++) { await sleep(250); if (await ev("!window.__run.frLoad && !window.__run.zoneBusy")) break; }
    await sleep(2000);
    for (const wid of ids) {
      const r = await ev(`(async () => {
        const sc = window.__run, p = sc.player, W = p.weapons;
        for (const e of sc.enemies) e.remove?.();
        sc.enemies = [];
        W.ids = [${JSON.stringify(wid)}, null]; W.slot = 0; W.load(); W.cd = 0;
        p.body.vx = 0; p.facing = 1;
        const far = W.def.kind !== "melee";
        const e = sc.spawnEnemy("gm_ogre", p.cx + (far ? 150 : 26), p.body.y - 2);
        e.maxHp = e.hp = 1e12; e.aggro = !1;
        const ex = e.body.x, ey = e.body.y;
        e.update = function (dt) { this.life = (this.life ?? 0) + dt; this.body.x = ex; this.body.y = ey; this.body.vx = this.body.vy = 0; this.stunT = 0; };
        const R = { dmg: 0, hits: 0, crit: 0 };
        sc.__hfRec = []; // 타격 순서 기록 (hitfeel.js, ② 2-1 뒤에만 있음)
        sc.__hT ??= sc.hitTarget;
        sc.hitTarget = function (T, C) { if (T === e) { R.dmg += C.dmg; R.hits++; } return sc.__hT.call(this, T, C); };
        let tot = 0, gt0 = sc.run.time;
        // 주인공 자리·방향 고정: 콤보의 앞 내딛음으로 허수아비를 지나쳐 반대쪽을 보고 헛치는 일을 막는다
        const px0 = p.body.x;
        // 다른 적은 계속 지우고 경험치를 막는다: 빗나간 화살이 뒤쪽 몬스터를 잡아 레벨이 오르면 한 발 피해가 무기 순서마다 달라진다
        sc.__gx ??= sc.gainXp; sc.gainXp = () => {};
        const onU = (t, C) => { tot += Math.min(0.05, C / 1e3) * sc.timeScale; p.body.x = px0; p.body.vx = 0; p.facing = 1; for (const x of sc.enemies) x !== e && !x.dead && x.remove?.(); };
        sc.events.on("update", onU);
        window.__B.aim = e; window.__B.attack = 1;
        const t0 = performance.now();
        while (sc.run.time - gt0 < ${Number(process.env.DUR ?? 20)} && performance.now() - t0 < 180000) await new Promise((r) => setTimeout(r, 100));
        window.__B.attack = 0; window.__B.aim = null;
        const g = sc.run.time - gt0;
        sc.events.off("update", onU); sc.hitTarget = sc.__hT; sc.gainXp = sc.__gx; e.remove?.();
        const HR = sc.__hfRec; sc.__hfRec = null;
        let hf;
        if (HR.length) {
          const hits = HR.filter((r) => r.k === "hit"), ms = (f) => [...new Set(hits.filter(f).map((r) => Math.round(r.dur * 1000)))].sort((a, b) => a - b).join("/");
          const bits = HR.filter((r) => r.k === "bit"), dir = hits[0]?.dir ?? 1;
          const off = bits.map((r) => { let d = Math.abs(Math.atan2(Math.sin(r.a), Math.cos(r.a)) - (dir > 0 ? 0 : Math.PI)); d > Math.PI && (d = 2 * Math.PI - d); return (d * 180) / Math.PI; });
          const nums = HR.filter((r) => r.k === "num").map((r) => r.delay), rel = HR.filter((r) => r.k === "release");
          hf = { w: hits[0]?.w, stopBase: ms((r) => !r.crit && !r.heavy), stopCrit: ms((r) => r.crit), stopHeavy: ms((r) => !r.crit && r.heavy), bits: bits.length, bitsIn60: Math.round((off.filter((d) => d <= 60).length / Math.max(1, off.length)) * 100) + "%", push: [...new Set(rel.map((r) => r.push))].join("/"), numDelayMs: nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : null };
        }
        return { hf, weapon: ${JSON.stringify(wid)}, gameSec: Math.round(g * 100) / 100, withStopSec: Math.round(tot * 100) / 100, hits: R.hits, dps: Math.round((R.dmg / g) * 10) / 10, dpsWithStop: Math.round((R.dmg / tot) * 10) / 10, perHit: Math.round((R.dmg / Math.max(1, R.hits)) * 10) / 10 };
      })()`);
      console.log(JSON.stringify(r));
      out.push(r);
    }
  }
} finally {
  fs.writeFileSync(OUT, JSON.stringify({ errors: [...new Set(errors)].slice(0, 20), rows: out }, null, 1));
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 10) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
