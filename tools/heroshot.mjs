// 게임 속 주인공 확인: 탐험 장면에서 무기마다 대기·달리기·점프·공격 장면을 찍는다 (확대 사진 + 오류)
//   node tools/heroshot.mjs <폴더> [무기,…=sword,greatsword,spear,dual,bow,staff] [갑옷=현재]
//   FRAMES=n 이면 공격 한 번을 n장 연속으로 찍어 움직임을 본다(gif용)
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [out = "shots/hero/game", wl = "sword,greatsword,spear,dual,bow,staff", armor = ""] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [], warns = [];
ws.onmessage = (e) => {
  const d = JSON.parse(e.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300));
  else if (d.method === "Runtime.consoleAPICalled" && (d.params.type === "error" || d.params.type === "warning")) warns.push(d.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 주인공 둘레를 잘라 4배로
const shot = async (name, w = 120, h = 90) => {
  const pos = await ev(`(() => { const sc = window.__run, p = sc.player, cam = sc.cameras.main; const k = 1280 / cam.width; return [(p.body.x - cam.scrollX) * k, (p.body.y - cam.scrollY) * k, k]; })()`);
  const [x, y, k] = pos;
  const s = await send("Page.captureScreenshot", { format: "png", clip: { x: x - (w / 2) * k, y: y - (h - 14) * k, width: w * k, height: h * k, scale: 2 } });
  fs.writeFileSync(`${out}/${name}.png`, Buffer.from(s.result.data, "base64"));
};
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(2500);
  // 마른 땅에서 찍는다: 그래스메어 왼쪽 입구로
  await ev(`(() => { window.__FG.travel(window.__run, ${JSON.stringify(process.env.ZONE ?? "g1_0")}, "L"); return 1; })()`);
  for (let i = 0; i < 400; i++) { await sleep(250); if (await ev("!window.__run.frLoad && !window.__run.zoneBusy")) break; }
  await sleep(2000);
  console.log("bake", await ev(`(() => { const R0 = window.__FG.HERO_R(), t = performance.now(); window.__FG.HERO.ensureHero(window.__run, R0, "steel"); return Math.round(performance.now() - t) + "ms / " + window.__FG.HERO.POSES.length + "장"; })()`));
  await ev(`(() => {
    const sc = window.__run, p = sc.player;
    for (const e of sc.enemies) e.remove?.(); sc.enemies = [];
    p.__h ??= p.hurt;
    p.hurt = () => {};
    window.__B = { right: 0, attack: 0, jump: 0 };
    sc.__origRI ??= sc.readInput;
    sc.readInput = function () { sc.__origRI.call(this); const B = window.__B, h = this.inp; h.left = !1; h.right = !!B.right; h.attackHeld = !!B.attack; h.attack = !1; h.jump = !!B.jump; h.dash = !!B.dash; h.special = !1; h.skills = [!1, !1, !1, !1]; h.aimX = p.cx + p.facing * 120; h.aimY = p.body.y - 14; };
    ${armor ? `p.stats.armorId = ${JSON.stringify(armor)}; p.applyStats(p.stats);` : ""}
    return 1;
  })()`);
  // SEQ=cloth: 달리다 멈춤(망토 감김) · 점프(상승 당김 · 낙하 부풂) 연속 사진 + 망토 상태
  if (process.env.SEQ === "cloth") {
    const st = async (name) => { await shot(name); console.log(name, await ev(`(() => { const p = window.__run.player; return JSON.stringify({ cape: p.cloth?.state, k: p.cloth?.k, capeF: p.capeF, hairF: p.hairF, anim: p.hanim?.name, vx: Math.round(p.body.vx), vy: Math.round(p.body.vy) }); })()`)); };
    await ev(`(() => { const p = window.__run.player, W = p.weapons; W.ids = [${JSON.stringify(wl.split(",")[0])}, null]; W.slot = 0; W.load(); return 1; })()`);
    await sleep(1500);
    await st("c0_rest");
    await ev("window.__B.right = 1");
    await sleep(250); await st("c1_run_start");
    await sleep(700); await st("c2_run");
    await ev("window.__B.right = 0");
    for (const [ms, n] of [[60, "c3_stop"], [250, "c4_wait"], [130, "c5_wrap"], [130, "c6_wrap"], [130, "c7_wrap"], [400, "c8_rest"]]) { await sleep(ms); await st(n); }
    await ev("window.__B.jump = 1");
    await sleep(120); await st("c9_rise");
    await ev("window.__B.jump = 0");
    await sleep(380); await st("c10_apex");
    await sleep(250); await st("c11_fall");
    await sleep(1200);
  } else if (process.env.SEQ === "m14") {
    // 1-4: 피격(작게·크게) · 시전 준비(얼굴 빛) · 상자 · 상호작용 · 죽음(무기 놓침)
    const st = async (name) => { await shot(name); console.log(name, await ev(`(() => { const p = window.__run.player; return JSON.stringify({ anim: p.hanim?.name, f: p.sprite.frame.name, cape: p.capeS?.visible, hair: p.hairS?.visible, face: p.faceS?.visible, stow: !!p.stow }); })()`)); };
    await ev(`(() => { const p = window.__run.player, W = p.weapons; W.ids = [${JSON.stringify(wl.split(",")[0])}, null]; W.slot = 0; W.load(); return 1; })()`);
    await sleep(1500);
    await ev("window.__run.timeScale = 0.25");
    await ev(`(() => { const p = window.__run.player; p.iframes = 0; p.__h.call(p, { dmg: Math.round(p.maxHp * 0.04), dir: -p.facing, knock: 1 }); p.hp = p.maxHp; return 1; })()`);
    await sleep(150); await st("m0_hurtS");
    await sleep(1500);
    await ev(`(() => { const p = window.__run.player; p.iframes = 0; p.__h.call(p, { dmg: Math.round(p.maxHp * 0.2), dir: p.facing, knock: 1 }); p.hp = p.maxHp; return 1; })()`);
    await sleep(150); await st("m1_hurtBF");
    await ev("window.__run.timeScale = 1");
    await sleep(1500);
    await ev(`(() => { const sc = window.__run; sc.fr.windup = { t: 0, w: 99, col: 0x60c0ff, g: sc.add.graphics().setDepth(12), fxT: 0, big: !1 }; return 1; })()`);
    await sleep(500); await st("m2_castp");
    await ev(`(() => { const sc = window.__run; sc.fr.windup.t = 80; return 1; })()`);
    await sleep(300); await st("m3_castp_lit");
    await ev(`(() => { const sc = window.__run; sc.fr.windup.g.destroy(); sc.fr.windup = null; sc.player.castT = 0.3; return 1; })()`);
    await sleep(60); await st("m4_castr");
    await sleep(900);
    await ev(`(() => { window.__chT = setInterval(() => (window.__run.player.chestT = 0.15), 50); return 1; })()`);
    await sleep(500); await st("m5_chest");
    await ev("clearInterval(window.__chT)");
    await sleep(600);
    await ev("window.__run.player.interactT = 0.21");
    await sleep(80); await st("m6_interact");
    await sleep(800);
    await ev("window.__run.timeScale = 0.3");
    // 결과 화면으로 넘어가지 않게(검사용): 죽음 연출만 남긴다
    await ev(`(() => { const sc = window.__run, p = sc.player; sc.beginDeath = function () { this.dying = !0; this.timeScale = 0.35; }; p.hp = 0; p.die(); return 1; })()`);
    for (const [ms, n] of [[200, "m7_death"], [500, "m8_death"], [900, "m9_death"], [1500, "m10_dead"]]) { await sleep(ms); await st(n); }
  } else
  // 게임 속도를 느리게 해서 공격 중간 장을 잡는다
  for (const wid of wl.split(",")) {
    await ev(`(() => { const p = window.__run.player, W = p.weapons; W.ids = [${JSON.stringify(wid)}, null]; W.slot = 0; W.load(); window.__B = { right: 0, attack: 0, jump: 0 }; return 1; })()`);
    await sleep(900);
    // 무기 계열 장이 다 구워질 때까지 (계열이 없는 무기는 바로)
    for (let i = 0; i < 60; i++) { if (await ev(`(() => { const H = window.__FG.HERO, p = window.__run.player, f = H.FAM_OF[${JSON.stringify(wid)}]; return !H.FAM_F[f] || H.famReady(p, f); })()`)) break; await sleep(250); }
    await shot(`${wid}_idle`);
    await ev("window.__B.right = 1");
    await sleep(500);
    await shot(`${wid}_run`);
    await ev("window.__B.right = 0; window.__B.jump = 1");
    await sleep(160);
    await shot(`${wid}_jump`);
    await ev("window.__B.jump = 0");
    await sleep(1200);
    const n = Number(process.env.FRAMES ?? 3);
    await ev("window.__run.timeScale = 0.15; window.__B.attack = 1");
    for (let k = 0; k < n; k++) {
      await sleep(Number(process.env.STEP ?? 220));
      await shot(`${wid}_atk${k}`);
      process.env.FRAMES && console.log(`${wid}_atk${k}`, await ev(`(() => { const p = window.__run.player, W = p.weapons, A = window.__FG.HERO.atkFrame(W, p), C = W.cur; return JSON.stringify({ f: p.sprite.frame.name, idx: C?.idx, t: C ? Math.round(C.t * 1000) : null, slot: A?.slot, i: A?.i, a: Math.round((W.lastA ?? 0) * 100) / 100, sx: Math.round(W.ws.scaleX * 100) / 100, wsd: W.ws.depth }); })()`));
    }
    await ev("window.__B.attack = 0; window.__run.timeScale = 1");
    await sleep(800);
  }
  console.log(await ev(`JSON.stringify({ body: window.__run.player.sprite.texture.key, cape: window.__run.player.capeS?.texture.key, arm: window.__run.player.armS?.texture.key, frame: window.__run.player.sprite.frame.name })`));
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 10), warns: [...new Set(warns)].slice(0, 10) }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
