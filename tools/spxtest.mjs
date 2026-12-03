// 무기 특수 18종 검사 (forge/specials.js): 적 셋 앞에서 아이템마다 특수를 써 보고 피해 · 걸린 시간 · 오류 · 장면 사진
//   node tools/spxtest.mjs [아이템,… = 전부] [사진 폴더 = shots/spx]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [pickArg, outDir = "shots/spx"] = process.argv.slice(2);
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
    window.__B = { sp: 0, hold: 0, aim: null };
    sc.__origRI ??= sc.readInput;
    sc.readInput = function () { sc.__origRI.call(this); const B = window.__B, h = this.inp; h.left = h.right = !1; h.attackHeld = h.attack = !1; h.dash = h.jump = !1; h.skills = [!1, !1, !1, !1];
      h.special = B.sp > 0; B.sp > 0 && B.sp--; h.specialHeld = B.hold > 0; if (B.aim) { h.aimX = B.aim.x; h.aimY = B.aim.y; } };
    p.hurt = () => {};
    sc.__gx ??= sc.gainXp; sc.gainXp = () => {};
    return 1;
  })()`);
  const arts = pickArg ? pickArg.split(",") : ["W01", "W02", "W03", "W04", "W05", "W06", "W07", "W08", "W09", "W10", "W11", "W12", "W13", "W14", "W15", "W16", "B01", "B10"];
  // 누름 길이 (초): 대검 0.7초 모으기 · 레이피어 0.45초(박자)
  const HOLD = { W02: 0.7, B01: 0.7, W04: 0.45 };
  // 겨눔: 기본은 앞 적, 채찍 · 사슬낫 · 석궁은 앞 위 (벽 · 천장 걸기)
  const AIM = { W09: [60, -90], W12: [140, -10] };
  const ARCH = { W01: "sword", W02: "greatsword", W03: "dual", W04: "spear", W05: "spear", W06: "greatsword", W07: "hammer", W08: "scythe", W09: "scythe", W10: "gauntlet", W11: "bow", W12: "crossbow", W13: "bow", W14: "staff", W15: "staff", W16: "scythe", B01: "greatsword", B10: "bow" };
  const rows = [];
  for (const art of arts) {
    const r0 = await ev(`(async () => {
      const sc = window.__run, p = sc.player, W = p.weapons;
      for (const e of sc.enemies) e.remove?.();
      sc.enemies = [];
      const arch = ${JSON.stringify(ARCH[art])};
      W.ids = [arch, null]; W.slot = 0; W.load(); W.def.art = ${JSON.stringify(art)}; W.specialCd = {}; W.sp = null; W.cur = null;
      p.body.vx = 0; p.body.vy = 0; p.facing = 1; p.iframes = 0;
      const gy = p.body.y;
      const es = [40, 90, 150].map((dx) => { const e = sc.spawnEnemy(${JSON.stringify(process.env.FOE ?? "gm_ogre")}, p.cx + dx, gy - 2); e.maxHp = e.hp = 1e9; e.aggro = !1; return e; });
      window.__E = es;
      const R = (window.__R = { dmg: 0, hits: 0, t0: sc.run.time });
      sc.__hT ??= sc.hitTarget;
      sc.hitTarget = function (T, C) { if (es.includes(T)) { R.dmg += C.dmg; R.hits++; (R.list ??= []).push([Math.round(C.dmg), C.source, !!C.heavy]); } return sc.__hT.call(this, T, C); };
      const aim = ${JSON.stringify(AIM[art] ?? null)};
      window.__B.aim = aim ? { x: p.cx + aim[0], y: p.body.y - 14 + aim[1] } : { x: es[0].body.x, y: es[0].body.y - 14 };
      window.__B.sp = 2; window.__B.hold = ${Math.round((HOLD[art] ?? 0) * 60)};
      window.__base = W.baseDamage();
      return { arch, base: Math.round(W.baseDamage() * 10) / 10 };
    })()`);
    if (typeof r0 === "string") { console.log(art, r0); continue; }
    // 누름 유지: 60분의 1초 단위 → 실제 시간으로 줄여 간다
    const tStart = Date.now();
    for (let k = 0; k < 4; k++) {
      await sleep(k === 0 ? 120 : 260);
      await shot(`${outDir}/${art}_${k}.png`);
    }
    for (let i = 0; i < 40; i++) { await sleep(100); const hold = Date.now() - tStart; await ev(`window.__B.hold = ${hold < (HOLD[art] ?? 0) * 1000 ? 99 : 0}; 1`); if (await ev("!window.__run.player.weapons.sp")) break; }
    await sleep(1200);
    const r = await ev(`(() => { const sc = window.__run, R = window.__R, base = window.__base; sc.hitTarget = sc.__hT; for (const e of window.__E) e.remove?.();
      return { dmg: Math.round(R.dmg), hits: R.hits, xBase: Math.round((R.dmg / base) * 10) / 10, sec: Math.round((sc.run.time - R.t0) * 100) / 100, spLeft: !!sc.player.weapons.sp, list: ${process.env.LIST ? "R.list" : "void 0"} }; })()`);
    const row = { art, ...r0, ...r };
    console.log(JSON.stringify(row));
    rows.push(row);
  }
  fs.writeFileSync(`${outDir}/result.json`, JSON.stringify({ rows, errors: [...new Set(errors)] }, null, 1));
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 12) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
