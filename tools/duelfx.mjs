// 결투 연출 확인: 완벽 회피(느려짐 + 확정 치명타) · 비틀거림 · 엉덩방아 · 고블린 주요 동작을 차례로 일으켜 찍는다
//   node --import ./tools/json-hook.mjs tools/duelfx.mjs <사진폴더> [몬스터id=gm_goblin]
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [out = "shots/duelfx", fid = "gm_goblin"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => {
  const d = JSON.parse(ev.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (name) => {
  // 고블린과 플레이어 가운데를 화면 좌표로 (캔버스가 화면에 늘어난 비율까지)
  const c = JSON.parse(await ev(`(() => { const sc = window.__run, cam = sc.cameras.main, cv = sc.game.canvas.getBoundingClientRect(), e = window.__tf, p = sc.player; const wx = e && !e.dead ? (e.cx + p.cx) / 2 : p.cx, wy = p.body.y - 16; const kx = cv.width / sc.scale.width, ky = cv.height / sc.scale.height; return JSON.stringify({ x: cv.left + (wx - cam.worldView.x) * cam.zoom * kx, y: cv.top + (wy - cam.worldView.y) * cam.zoom * ky }); })()`));
  const W = 360, H = 200;
  const s = await send("Page.captureScreenshot", { format: "png", clip: { x: Math.max(0, c.x - W / 2), y: Math.max(0, c.y - H / 2), width: W, height: H, scale: 2 } });
  fs.writeFileSync(`${out}/${name}.png`, Buffer.from(s.result.data, "base64"));
};
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await ev('window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(300); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.hud && window.__run.hud())")) break; }
  for (let i = 0; i < 240 && (await ev("!!(window.__run.frLoad || window.__run.frTravel || window.__run.traveling)")); i++) await sleep(500);
  await sleep(2500);
  const spawn = `(() => { const sc = window.__run, p = sc.player; for (const e of sc.enemies) e.remove?.(); p.hp = p.maxHp; const e = sc.spawnEnemy(${JSON.stringify(fid)}, p.cx + 60, p.body.y - 4); e.aggro = !0; window.__tf = e; return !!e; })()`;
  // 1) 완벽 회피: 방금 구른 상태에서 공격이 들어온다
  await ev(spawn);
  await sleep(1500);
  const pd = await ev(`(() => { const sc = window.__run, p = sc.player; p.dashFollowT = 0.05; p.iframes = 0.25; p.hurt({ dmg: 10, element: "phys", knock: 1, dir: 1, melee: !0, srcX: p.cx + 20 }); return JSON.stringify({ ts: sc.timeScale, crit: p.buffVal("critNext"), hp: p.hp, max: p.maxHp }); })()`);
  console.log("perfect dodge", pd);
  await sleep(60);
  await shot("1_perfect_dodge");
  // 2) 비틀거림: 버팀을 한 번에 넘기는 충격
  await sleep(1200);
  console.log("stagger", await ev(`(() => { const e = window.__tf, p = window.__run.player; e.fz && (e.fz.armorT = 0); e._poiseUntil = 0; e._poiseDmg = 0; const n = e.receive(6, !1, { dir: 1, knock: 60, stagger: 1.3 }); return JSON.stringify({ stunT: e.stunT, brk: e._brk && e._brk.kind }); })()`));
  for (const t of [80, 400, 800]) { await sleep(t === 80 ? 80 : 320); await shot("2_stagger_" + t); }
  // 3) 엉덩방아: 강타
  await sleep(1500);
  console.log("down", await ev(`(() => { const e = window.__tf; e.fz && (e.fz.armorT = 0); e._poiseUntil = 0; e._poiseDmg = 0; e.receive(6, !1, { dir: 1, knock: 120, stagger: 1.3, heavy: !0 }); return JSON.stringify({ stunT: e.stunT, brk: e._brk && e._brk.kind }); })()`));
  for (const t of [200, 600, 1100]) { await sleep(t === 200 ? 200 : t === 600 ? 400 : 500); await shot("3_down_" + t); }
  // 4) 동작 흐름: 플레이어를 무적으로 두고 몇 초 동안 0.35초마다
  await ev(`(() => { const p = window.__run.player; p.iframes = 1e9; })()`);
  const seen = [];
  for (let k = 0; k < 24; k++) {
    await sleep(350);
    const a = await ev("window.__tf && !window.__tf.dead ? window.__tf.fz.anim.name : 'dead'");
    if (!seen.includes(a) && /leapW|leap|stuck|wind3|atk3|stalk|throw|rage|tired|sand/.test(a)) (seen.push(a), await shot("4_" + a));
  }
  console.log("caught", seen.join(","));
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 15) }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
