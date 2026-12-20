// 이펙트 성능 (품질 계획 ② 합격 기준: 이펙트 20개 동시 55fps 이상 · 동시 입자 400 상한)
//   node tools/fxperf.mjs [초 = 4]   · 환경 GRADE=9(티어) · SLOW=4(CPU를 그만큼 느리게)
//   고블린 여섯 앞에서 (1) 이펙트 없이 (2) 마법 · 융합 · 스킬을 계속 시전해 늘 20개쯤 살아 있게 하고
//   프레임마다 게임 일 시간(갱신 = prestep→prerender, 그리기 = prerender→postrender)을 잰다.
//   헤드리스는 그리기가 소프트웨어라 절대값보다 (2) − (1) 차이를 본다. 동시 입자 = 도트 연출 목록 + 터짐 그림 + 입자 방출기 살아 있는 수
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const secs = Number(process.argv[2] ?? 4);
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
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await ev('window.__devUnlock = 1; window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(2000);
  await ev(`(() => { window.__FG.travel(window.__run, "g1_0", "L"); return 1; })()`);
  for (let i = 0; i < 400; i++) { await sleep(250); if (await ev("!window.__run.frLoad && !window.__run.zoneBusy")) break; }
  await sleep(2500);
  await ev(`(async () => {
    const sc = window.__run, p = sc.player, G = window.__game;
    window.__IT = window.__FG.IT ?? await import("/src/forge/items.js");
    sc.__origRI ??= sc.readInput;
    sc.readInput = function () { sc.__origRI.call(this); const h = this.inp; h.left = h.right = !1; h.attackHeld = h.attack = !1; h.dash = h.jump = !1; h.skills = [!1, !1, !1, !1]; h.special = !1; };
    p.hurt = () => {}; sc.gainXp = () => {};
    for (const e of sc.enemies) e.remove?.();
    sc.enemies = [];
    for (const dx of [40, 80, 120, 160, 200, 240]) { const e = sc.spawnEnemy("gm_goblin", p.cx + dx, p.body.y - 2); e.maxHp = e.hp = 1e9; e.aggro = !1; const u0 = e.update; e.update = function (dt) { u0.call(this, dt); this.attackT = 9; }; }
    // 프레임 일 시간 기록
    const R = (window.__perf = { on: !1, upd: [], drw: [], peak: 0, live: [] });
    let t0 = 0, t1 = 0;
    G.events.on("prestep", () => (t0 = performance.now()));
    G.events.on("prerender", () => (t1 = performance.now()));
    G.events.on("postrender", () => {
      if (!R.on) return;
      const t2 = performance.now();
      R.upd.push(t1 - t0), R.drw.push(t2 - t1);
      const skf = sc.__skf?.list.length ?? 0, spr = sc.children.list.filter((o) => o.active && o.texture?.key?.startsWith?.("pfx_")).length;
      let parts = 0; for (const m of Object.values(sc.fx.emitters)) parts += m.getAliveParticleCount?.() ?? 0;
      const n = skf + spr + parts; R.peak = Math.max(R.peak, n); R.live.push(skf + spr);
    });
    return 1;
  })()`);
  const stat = async (label) => {
    const r = await ev(`(() => { const R = window.__perf, q = (a, k) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(2) : 0; }, avg = (a) => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : 0;
      const o = { frames: R.upd.length, upd: [avg(R.upd), q(R.upd, 0.95)], drw: [avg(R.drw), q(R.drw, 0.95)], peak: R.peak, alive: avg(R.live) }; R.upd = []; R.drw = []; R.live = []; R.peak = 0; return JSON.stringify(o); })()`);
    console.log(label, r);
    return JSON.parse(r);
  };
  // (1) 이펙트 없이
  +process.env.SLOW > 1 && (await send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW }));
  await ev("window.__perf.on = true, 1");
  await sleep(secs * 1000);
  const A = await stat("이펙트 없음");
  // (2) 계속 시전 — 마법 32 · 융합 몇 · 기본 스킬을 돌아가며, 살아 있는 연출이 20개쯤 되게
  await ev(`(() => {
    const sc = window.__run, IT = window.__IT, p = sc.player;
    const ids = [...Array(32)].map((_, i) => "M" + String(i + 1).padStart(2, "0")).concat(["M08+M24", "M12+M27", "M01+M05", "M20+M22", "M15+M32"]);
    let k = 0;
    window.__castT = setInterval(() => {
      if ((sc.__skf?.list.length ?? 0) + sc.children.list.filter((o) => o.active && o.texture?.key?.startsWith?.("pfx_")).length >= 20) return;
      const sid = ids[k++ % ids.length];
      let it; if (sid.includes("+")) { const [a, b] = sid.split("+"); it = IT.fuse1(IT.makeBase(a, 1), IT.makeBase(b, 1)).item; } else it = IT.makeBase(sid, 1); it.grade = ${+(process.env.GRADE ?? 1)};
      sc.fr.mana = 1e6; p.iframes = 9;
      try { it.tier > 0 ? window.__FG.castBody(sc, it, { mult: 1, el: it.el, ang: 0, aimX: p.cx + 160, aimY: p.cy }) : window.__FG.runAction(sc, sid, it, { ang: 0, el: it.el }); } catch (e) { console.warn("fxperf", e); }
    }, 60);
    return 1; })()`);
  await sleep(1500);
  await stat("(데움)");
  await sleep(secs * 1000);
  const B = await stat("이펙트 ~20개");
  await ev("clearInterval(window.__castT), 1");
  const out = { base: A, fx: B, diffUpdMs: +(B.upd[0] - A.upd[0]).toFixed(2), diffDrwMs: +(B.drw[0] - A.drw[0]).toFixed(2) };
  console.log(JSON.stringify(out));
  process.env.OUT && fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 10) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
