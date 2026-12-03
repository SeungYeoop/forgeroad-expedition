// 재질 8종 타격 그림표 (② 2-2): 재질마다 같은 적을 장검으로 때리며 멈춤 · 멈춤 끝 · 0.3초 뒤 · 1.5초 뒤를 찍는다
//   node tools/matsheet.mjs [사진 폴더 = shots/mat]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const outDir = process.argv[2] ?? "shots/mat";
fs.mkdirSync(outDir, { recursive: true });
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (file, clip) => { const s = await send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1.5 } }); fs.writeFileSync(file, Buffer.from(s.result.data, "base64")); };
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
  await sleep(2000);
  await ev(`(() => { const sc = window.__run, p = sc.player; p.hurt = () => {}; sc.gainXp = () => {}; sc.__origRI ??= sc.readInput; sc.readInput = function () { sc.__origRI.call(this); const h = this.inp; h.left = h.right = h.attack = h.attackHeld = h.special = h.dash = h.jump = !1; h.skills = [!1, !1, !1, !1]; }; const W = p.weapons; W.ids = ["sword", null]; W.slot = 0; W.load(); return 1; })()`);
  const mats = ["flesh", "armor", "stone", "bone", "slime", "plant", "shell", "spirit"];
  const res = [];
  for (const mat of mats) {
    const r = await ev(`(() => {
      const sc = window.__run, p = sc.player;
      for (const e of sc.enemies) e.remove?.();
      sc.enemies = [];
      p.facing = 1; p.body.vx = 0;
      const e = sc.spawnEnemy("gm_goblin", p.cx + 40, p.body.y - 2);
      e.maxHp = e.hp = 1e9; e.aggro = !1; e.mat = ${JSON.stringify(mat)};
      const ex = e.body.x, ey = e.body.y, u0 = e.update;
      e.update = function (dt) { u0.call(this, dt); this.body.x = ex; this.body.y = ey; this.body.vx = this.body.vy = 0; };
      window.__E = e;
      const cam = sc.cameras.main;
      return { x: Math.round(e.body.x - cam.scrollX), y: Math.round(e.body.y - cam.scrollY), onGround: e.body.onGround };
    })()`);
    await sleep(700);
    // 장검 한 대 (치명 없이)
    await ev(`(() => { const sc = window.__run, p = sc.player, e = window.__E; const prm = p.weapons.hitParams(1.5, { knockback: 0, stagger: 0.1, arc: "heavy" }, 1, "weapon"); prm.noCrit = !0; sc.hitTarget(e, prm); return 1; })()`);
    const clip = { x: r.x * 2 - 120, y: r.y * 2 - 90, width: 220, height: 110 };
    await shot(`${outDir}/${mat}_0.png`, clip);
    // 멈춤이 끝나면 0.1배 느린 화면으로 파편을 따라 찍는다 (게임 시간 0.03 · 0.12 · 1.5초 뒤)
    for (let i = 0; i < 60; i++) { if (await ev("!(window.__run.fx.hitstop > 0) || (window.__run.timeScale = 0.1, 0)")) break; await sleep(10); }
    await ev("window.__run.timeScale = 0.1; 1");
    await sleep(300);
    await shot(`${outDir}/${mat}_1.png`, clip);
    await sleep(900);
    await shot(`${outDir}/${mat}_2.png`, clip);
    await ev("window.__run.timeScale = 1; 1");
    await sleep(1400);
    await shot(`${outDir}/${mat}_3.png`, clip);
    res.push({ mat, ...r });
    await ev("window.__E.remove?.(); 1");
  }
  console.log(JSON.stringify(res));
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 12) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
