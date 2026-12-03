// 스킬 연출 사진 (품질 계획 ② 2-5): 기본 스킬마다 고블린 셋 앞에서 시전하고 게임 시간에 맞춰 N장
//   node tools/skillshot.mjs [스킬,… = S01..S24,B08] [사진 폴더 = shots/skill] · W=무기 id · EL=속성 · N=장 수
//   결과: 폴더에 S01_0.png … + crops.json (사진마다 주인공 화면 자리 — 모음 사진을 자를 때 씀) · 콘솔 오류 수
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [pickArg, outDir = "shots/skill"] = process.argv.slice(2);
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
  else if (d.method === "Runtime.consoleAPICalled" && d.params.type === "warning" && /skillfx|skill error/.test(JSON.stringify(d.params.args))) errors.push(JSON.stringify(d.params.args).slice(0, 300));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (file) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(file, Buffer.from(s.result.data, "base64")); };
// 스킬마다 찍을 게임 시간 (초)
const TIMES = {
  S01: [0.04, 0.12, 0.2, 0.3, 0.42, 0.55], S02: [0.02, 0.08, 0.14, 0.2, 0.28, 0.38], S03: [0.1, 0.3, 0.45, 0.6, 0.7, 0.85],
  S04: [0.03, 0.08, 0.14, 0.22, 0.32, 0.45], S05: [0.03, 0.08, 0.14, 0.24, 0.36, 0.5], S06: [0.1, 0.3, 0.5, 0.8, 1.1, 1.4],
  S07: [0.02, 0.06, 0.12, 0.2, 0.3, 0.42], S08: [0.1, 0.25, 0.4, 0.46, 0.55, 0.7], S09: [0.05, 0.15, 0.3, 0.44, 0.5, 0.6],
  S10: [0.08, 0.2, 0.26, 0.32, 0.42, 0.6], S11: [0.03, 0.07, 0.11, 0.16, 0.22, 0.3], S12: [0.03, 0.1, 0.2, 0.3, 0.5, 1.2],
  S13: [0.05, 0.15, 0.25, 0.4, 0.55, 0.9], S14: [0.03, 0.1, 0.2, 0.3, 0.45, 0.7], S15: [0.02, 0.06, 0.12, 0.2, 0.3, 0.5],
  S16: [0.04, 0.12, 0.2, 0.3, 0.4, 0.5], S17: [0.05, 0.2, 0.35, 0.5, 0.7, 0.9], S18: [0.1, 0.3, 0.5, 0.62, 0.7, 0.85],
  S19: [0.02, 0.05, 0.1, 0.16, 0.24, 0.35], S20: [0.05, 0.2, 0.5, 0.9, 1.0, 1.15], S21: [0.02, 0.06, 0.1, 0.14, 0.2, 0.3],
  S22: [0.05, 0.15, 0.22, 0.28, 0.36, 0.5], S23: [0.1, 0.4, 0.8, 1.2, 1.7, 2.2], S24: [0.05, 0.15, 0.3, 0.45, 0.6, 0.8], B08: [0.05, 0.2, 0.5, 1, 2, 3],
};
const crops = {};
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
  await ev(`(async () => {
    const sc = window.__run, p = sc.player;
    window.__IT = window.__FG.IT ?? await import("/src/forge/items.js");
    sc.__origRI ??= sc.readInput;
    sc.readInput = function () { sc.__origRI.call(this); const h = this.inp; h.left = h.right = !1; h.attackHeld = h.attack = !1; h.dash = h.jump = !1; h.skills = [!1, !1, !1, !1]; h.special = !1; };
    p.hurt = () => {};
    sc.__gx ??= sc.gainXp; sc.gainXp = () => {};
    return 1;
  })()`);
  if (process.env.TIMING) {
    console.log(await ev(`(async () => { const sc = window.__run, p = sc.player; p.skPose = { t: 0, seq: [["h2", 3, 100]], T: 100 }; const a = sc.run.time, f0 = sc.game.loop.frame, w0 = performance.now(); await new Promise((r) => setTimeout(r, 1000)); return JSON.stringify({ run: sc.run.time - a, pose: p.skPose.t, frames: sc.game.loop.frame - f0, wall: performance.now() - w0, ts: sc.timeScale }); })()`));
  }
  const ids = pickArg ? pickArg.split(",") : [...Array(24)].map((_, i) => `S${String(i + 1).padStart(2, "0")}`).concat("B08");
  for (const sid of ids) {
    const r = await ev(`(() => {
      const sc = window.__run, p = sc.player, W = p.weapons;
      for (const e of sc.enemies) e.remove?.();
      sc.enemies = [];
      for (const z of sc.fr.zones) (z.g?.destroy(), z.onEnd?.());
      sc.fr.zones = [];
      W.ids = [${JSON.stringify(process.env.W ?? "sword")}, null]; W.slot = 0; W.load(); W.cd = 0;
      p.body.vx = p.body.vy = 0; p.facing = 1; p.iframes = 0; p.skPose = null;
      window.__home ??= { x: p.body.x + 120, y: p.body.y };
      p.body.x = window.__home.x; p.body.y = window.__home.y;
      const foes = [];
      for (const dx of ${JSON.stringify(process.env.FOEDX ? JSON.parse(process.env.FOEDX) : [34, 70, 110])}) {
        const e = sc.spawnEnemy(${JSON.stringify(process.env.FOE ?? "gm_goblin")}, p.cx + dx, p.body.y - 2);
        e.maxHp = e.hp = 1e9; e.aggro = !1;
        const u0 = e.update; let lockT = 0;
        e.update = function (dt) { u0.call(this, dt); this.attackT = 9; };
        foes.push(e);
      }
      return foes.length;
    })()`);
    await sleep(900);
    // PRE=1: 시전 전 한 장 (이펙트 덮임 비율을 잴 때 바탕으로 씀)
    if (process.env.PRE) { await ev("window.__game.loop.sleep(), 1"); await shot(`${outDir}/${sid}_pre.png`); await ev("window.__game.loop.wake(), 1"); }
    (process.env.PROBE || process.env.INK) && await ev(`(() => { window.__dl0 = new Set(window.__run.children.list); return 1; })()`);
    // "M08+M23" = 융합 마법(두 기본 아이템을 fuse1), "F-LG-14" = 전설(레시피 재료 셋을 fuseLegend) — castBody로 바로 시전
    const t0 = await ev(`(() => { const sc = window.__run, IT = window.__IT, sid = ${JSON.stringify(sid)};
      let it;
      if (sid.startsWith("F-LG")) { const rec = IT.LEGENDS.find((r) => r.id === sid); it = IT.fuseLegend(rec.mats.map((m) => IT.makeBase(m, 1))).item; }
      else if (sid.includes("+")) { const [a, b] = sid.split("+"); it = IT.fuse1(IT.makeBase(a, 1), IT.makeBase(b, 1)).item; }
      else it = IT.makeBase(sid, 1);
      if (!it) return "no item " + sid;
      ${process.env.EL ? `it.el = ${JSON.stringify(process.env.EL)};` : ""}
      sc.fr.mana = 1e6;
      if (it.tier > 0) window.__FG.castBody(sc, it, { mult: 1, el: it.el, ang: 0, aimX: sc.player.cx + 200, aimY: sc.player.cy });
      else window.__FG.runAction(sc, sid, it, { ang: 0, el: it.el });
      return sc.run.time; })()`);
    if (typeof t0 !== "number") { errors.push(`${sid}: ${t0}`); continue; }
    if (process.env.PROBE) { await sleep(150); console.log(sid, await ev(`JSON.stringify(window.__run.children.list.filter((o) => !window.__dl0.has(o) && o.visible).map((o) => [o.type, o.texture?.key, o.frame?.name, Math.round(o.displayWidth ?? 0), Math.round(o.x), o.blendMode, o.depth]).slice(0, 30))`)); }
    const T = process.env.TT ? process.env.TT.split(",").map(Number) : TIMES[sid] ?? [0.05, 0.15, 0.3, 0.45, 0.6, 0.8];
    for (let k = 0; k < Math.min(T.length, Number(process.env.N ?? 6)); k++) {
      for (let i = 0; i < 2000; i++) { const t = await ev("window.__run.run.time"); if (t - t0 >= T[k]) break; await sleep(1); }
      const c = await ev(`(() => { const sc = window.__run, p = sc.player, C = sc.cameras.main, k = 1280 / C.worldView.width; return [Math.round((p.cx - C.worldView.x) * k), Math.round((p.cy - C.worldView.y) * k), sc.__skf?.list.length ?? -1, p.skPose ? p.skPose.t.toFixed(2) : "-", sc.__skf?.front?.commandBuffer?.length ?? -1]; })()`);
      const f = `${sid}_${k}.png`;
      // 찍는 동안 게임 루프를 재운다 (헤드리스는 초당 5장쯤이라 찍는 사이에 시간이 흐른다)
      await ev("window.__game.loop.sleep(), 1");
      await shot(`${outDir}/${f}`);
      // INK=1: 이펙트만 숨긴 같은 순간도 찍는다 (두 장 차이 = 이펙트가 덮은 칸 — 덮임 비율 재기)
      if (process.env.INK) {
        await ev(`(() => { const sc = window.__run, G = window.__game, fx = sc.fx, re = /^(pfx_|vx_|vp_|vt_|lg_|fx_|explode|ring|hitspark|iceburst|icespike)/;
          const hid = (window.__hid = []), hide = (o) => o && o.visible && (o.setVisible(!1), hid.push(o));
          sc.__skf && (hide(sc.__skf.back), hide(sc.__skf.front));
          // 시전 뒤에 새로 생긴 것(적 · 화면 고정 글자 제외) + 이펙트 그림 이름 + 도트 연출 판 + 입자
          for (const o of sc.children.list) (!window.__dl0.has(o) && o.scrollFactorX !== 0 && o.type !== "Text" && !sc.enemies.some((e) => e.sprite === o)) || re.test(o.texture?.key ?? "") ? hide(o) : o.type === "ParticleEmitter" && hide(o);
          for (const m of Object.values(fx.emitters)) hide(m);
          G.step(performance.now(), 0.0001); return hid.length; })()`);
        await shot(`${outDir}/${f.replace(".png", "_bare.png")}`);
        await ev(`(() => { for (const o of window.__hid) o.setVisible(!0); window.__game.step(performance.now(), 0.0001); return 1; })()`);
      }
      await ev("window.__game.loop.wake(), 1");
      crops[f] = c;
      process.env.DBG && console.log(f, JSON.stringify(c));
    }
    await sleep(600);
  }
} finally {
  fs.writeFileSync(`${outDir}/crops.json`, JSON.stringify(crops));
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 20) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
