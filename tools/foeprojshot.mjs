// 몬스터 투사체 사진 (품질 계획 ② 2-9): 구역마다 몬스터 쪽 투사체를 한 줄로 쏘고 날아가는 중 · 터질 때를 찍는다
//   node tools/foeprojshot.mjs [구역,… = g1_0] [사진 폴더 = shots/foeproj]
//   결과: 폴더에 <구역>_fly.png · <구역>_boom.png · 콘솔 오류 수. 어떤 투사체가 도트판(pfx)으로 바뀌었는지도 출력
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [zoneArg = "g1_0", outDir = "shots/foeproj"] = process.argv.slice(2);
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
  else if (d.method === "Runtime.consoleAPICalled" && d.params.type === "warning" && /skillfx/.test(JSON.stringify(d.params.args))) errors.push(JSON.stringify(d.params.args).slice(0, 300));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (file) => { await ev("window.__game.loop.sleep(), 1"); const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(file, Buffer.from(s.result.data, "base64")); await ev("window.__game.loop.wake(), 1"); };
// [그림, 속성, 반지름, 터짐 반지름]
const SHOTS = [["p_fire", "fire", 6, 30], ["p_icicle", "ice", 5, 0], ["p_ebolt", "lightning", 6, 0], ["p_spore", "poison", 6, 30], ["p_void", "dark", 8, 40], ["p_arcane", "arcane", 6, 0], ["p_orb", "phys", 6, 0], ["p_orb", "phys", 10, 50]];
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await ev('window.__devUnlock = 1; window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(2000);
  for (const zone of zoneArg.split(",")) {
    await ev(`(() => { window.__FG.travel(window.__run, ${JSON.stringify(zone)}, "L"); return 1; })()`);
    for (let i = 0; i < 400; i++) { await sleep(250); if (await ev("!window.__run.frLoad && !window.__run.zoneBusy")) break; }
    await sleep(2500);
    const r = await ev(`(() => {
      const sc = window.__run, p = sc.player;
      sc.__origRI ??= sc.readInput;
      sc.readInput = function () { sc.__origRI.call(this); const h = this.inp; h.left = h.right = !1; h.attackHeld = h.attack = !1; h.dash = h.jump = !1; h.skills = [!1, !1, !1, !1]; h.special = !1; };
      p.hurt = () => {}; p.iframes = 99;
      for (const e of sc.enemies) e.remove?.();
      sc.enemies = [];
      p.body.vx = p.body.vy = 0; p.facing = 1;
      const out = [];
      ${JSON.stringify(SHOTS)}.forEach(([spr, el, rad, aoe], i) => {
        const t = sc.projectiles.spawn({ sprite: spr, speed: 70, gravity: 0, life: 2.2, radius: rad, aoe, ignoreTerrain: !0 }, p.cx + 230, p.cy - 150 + i * 22, Math.PI, "enemy", { ehit: { dmg: 1, element: el, knock: 0, dir: -1, melee: !1, srcX: p.cx + 230 } }, {});
        out.push(spr + ":" + el + "→" + (t?.pfx ?? "옛그림"));
      });
      return out.join(" · ") + " | 구역색 " + (sc.__zoneCol?.toString(16) ?? "없음");
    })()`);
    console.log(zone, r);
    for (let i = 0; i < 40; i++) { await sleep(50); }
    await sleep(900);
    await shot(`${outDir}/${zone}_fly.png`);
    // 터짐: 날던 것들을 그 자리에서 터뜨림
    await ev(`(() => { const sc = window.__run; for (const t of sc.projectiles.list) t.active && t.owner === "enemy" && (t.life = 0); return 1; })()`);
    await sleep(500);
    await shot(`${outDir}/${zone}_boom.png`);
    await sleep(800);
    // 몬스터 · 보스가 쓰는 옛 고리 · 터짐 애니(fx.anim) — 도트판으로 바뀌었는지: 땅 고리(납작) · 큰 고리 · 물들인 터짐 · 큰 터짐
    console.log("ring", await ev(`(() => { const sc = window.__run, p = sc.player, fx = sc.fx, gy = p.body.y; sc.__ts0 = sc.timeScale ?? 1; sc.timeScale = 0.15; // 느리게 해서 짧은 고리도 찍힘
      fx.anim("ring", p.cx + 90, gy - 6, { scale: 2.2, scaleY: 0.5, tint: 0xe8d8b0 });
      fx.anim("ring", p.cx + 220, p.cy - 60, { scale: 3, tint: 0x80d0ff });
      fx.anim("ring", p.cx - 80, p.cy - 40, { scale: 1, tint: 0xff5030 });
      fx.anim("explode", p.cx + 330, p.cy - 30, { scale: 1.2, tint: 0xa040ff, blend: !0 });
      fx.anim("explode", p.cx + 420, p.cy - 50, { scale: 2 });
      return JSON.stringify({ skf: sc.__skf?.list?.length, vis: fx.sprites.filter((q) => q.active).map((q) => [q.s.texture.key, q.s.visible]) }); })()`));
    for (let k = 0; k < 3; k++) { await sleep(Number(process.env.RINGMS ?? 400)); console.log("skf", await ev(`JSON.stringify({ L: window.__run.__skf.list.map((e) => +e.t.toFixed(3) + "/" + e.d), ts: window.__run.timeScale, cmd: window.__run.__skf.front.commandBuffer.length, cb: window.__run.__skf.front.commandBuffer.slice(0, 14).map((v) => typeof v === "number" ? Math.round(v) : v), dep: window.__run.__skf.front.depth, cams: window.__run.cameras.cameras.map((c) => [c.name, c.zoom, c.ignore ? 1 : 0]), ign: window.__run.__skf.front.cameraFilter, vis: window.__run.__skf.front.visible, a: window.__run.__skf.front.alpha, cam: window.__run.cameras.main.worldView.x | 0, px: window.__run.player.cx | 0 })`)); await shot(`${outDir}/${zone}_ring${k}.png`); }
    await ev("(() => { const sc = window.__run; sc.timeScale = sc.__ts0; return 1; })()");
    await sleep(600);
  }
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 20) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
