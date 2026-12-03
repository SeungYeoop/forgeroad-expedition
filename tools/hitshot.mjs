// 공격 장면 연속 사진 (타격감 확인): 무기마다 적 하나를 때리며 N장
//   node tools/hitshot.mjs [무기,… = sword,greatsword,dual] [사진 폴더 = shots/hit] · FOE=적 id · N=장 수 · GAP=간격 ms · ART=아이템 그림 · EL=속성(2차 융합으로)
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [pickArg, outDir = "shots/hit"] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => {
  const d = JSON.parse(e.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (file) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(file, Buffer.from(s.result.data, "base64")); };
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await ev('window.__devUnlock = 1; window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(2000);
  await ev(`(() => { const sc = window.__run; window.__FG.travel(sc, "g1_0", "L"); return 1; })()`);
  for (let i = 0; i < 400; i++) { await sleep(250); if (await ev("!window.__run.frLoad && !window.__run.zoneBusy")) break; }
  await sleep(2000);
  await ev(`(() => {
    const sc = window.__run, p = sc.player;
    window.__B = { attack: 0, aim: null };
    sc.__origRI ??= sc.readInput;
    sc.readInput = function () { sc.__origRI.call(this); const B = window.__B, h = this.inp; h.left = h.right = !1; h.attackHeld = h.attack = !1; h.dash = h.jump = !1; h.skills = [!1, !1, !1, !1];
      h.attackHeld = !!B.attack; h.special = !1; if (B.aim) { h.aimX = B.aim.x; h.aimY = B.aim.y; } };
    p.hurt = () => {};
    sc.__gx ??= sc.gainXp; sc.gainXp = () => {};
    return 1;
  })()`);
  const ids = pickArg ? pickArg.split(",") : ["sword", "greatsword", "dual"];
  for (const wid of ids) {
    await ev(`(() => {
      const sc = window.__run, p = sc.player, W = p.weapons;
      for (const e of sc.enemies) e.remove?.();
      sc.enemies = [];
      W.ids = [${JSON.stringify(wid)}, null]; W.slot = 0; W.load(); W.cd = 0;
      ${process.env.ART ? `W.def.art = ${JSON.stringify(process.env.ART)};` : ""} ${process.env.EL ? `W.def.element = ${JSON.stringify(process.env.EL)}; W.def.tier = 2;` : ""}
      p.body.vx = 0; p.facing = 1;
      const e = sc.spawnEnemy(${JSON.stringify(process.env.FOE ?? "gm_goblin")}, p.cx + 30, p.body.y - 2);
      e.maxHp = e.hp = 1e9; e.aggro = !1;
      const ex = e.body.x, ey = e.body.y, u0 = e.update;
      e.update = function (dt) { u0.call(this, dt); this.body.x = ex; this.body.y = ey; this.body.vx = this.body.vy = 0; };
      window.__B.aim = { x: e.body.x, y: e.body.y - 14 }; window.__B.attack = 1;
      return 1;
    })()`);
    await sleep(500);
    for (let k = 0; k < Number(process.env.N ?? 10); k++) {
      // SMEAR=1: 휘두름 궤적이 그려져 있는 순간까지 기다렸다가 찍는다
      if (process.env.SMEAR) for (let i = 0; i < 200; i++) { if (await ev("(window.__run.player.weapons.smearG?.commandBuffer?.length ?? 0) > 4")) break; await sleep(4); }
      await shot(`${outDir}/${wid}_${String(k).padStart(2, "0")}.png`);
      await sleep(Number(process.env.GAP ?? 40));
    }
    await ev("window.__B.attack = 0; 1");
    await sleep(600);
  }
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 12) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
