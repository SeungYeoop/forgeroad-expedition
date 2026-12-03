// 1:1 결투 측정: 몬스터 한 마리를 플레이어 앞에 세우고, 봇이 싸우는 동안 기록한다
//   node --import ./tools/json-hook.mjs tools/duel.mjs [몬스터id=gm_goblin] [방식=mash|dodge|idle] [초=20] [반복=3] [사진폴더]
//   mash  = 붙어서 계속 베기 · dodge = 몬스터가 준비 동작에 들어가면 회피(Shift) 뒤 반격 · idle = 가만히 서서 맞기만
//   기록: 처치 시간, 내 타격 수, 몬스터 경직 수, 몬스터가 공격을 끝까지 해낸 수, 내가 받은 피해(최대 체력 대비 %), 동작 흐름
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [fid = "gm_goblin", mode = "mash", secs = "20", reps = "3", shots = ""] = process.argv.slice(2);
shots && fs.mkdirSync(shots, { recursive: true });
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => {
  const d = JSON.parse(ev.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400));
  else if (d.method === "Runtime.consoleAPICalled" && (d.params.type === "warning" || d.params.type === "error")) { const t = d.params.args.map((a) => a.value ?? a.description ?? "").join(" "); /foe|brain|model|Error/.test(t) && errors.push(t.slice(0, 300)); }
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
  // 몬스터가 사는 구역으로 옮겨 간다 (다른 구역 몬스터는 엔진 정의 · 그림이 없어 소환이 안 됨). ZONE=구역id 로 직접 줄 수도 있다
  const zone = process.env.ZONE ?? (await import("../src/forge/bestiary.js")).ALL_FOES.find((m) => m.id === fid)?.zone ?? "g1_0";
  await ev(`(() => { window.__FG.travel(window.__run, ${JSON.stringify(zone)}, "L"); return 1; })()`);
  for (let i = 0; i < 400; i++) { await sleep(250); if (await ev("!window.__run.frLoad && !window.__run.zoneBusy")) break; }
  await sleep(2500);
  console.log("zone", zone);
  // 봇 설치: 입력을 덮어쓴다
  await ev(`(() => {
    const sc = window.__run, p = sc.player;
    window.__duel = { mode: ${JSON.stringify(mode)} };
    if (!sc.__origRI) sc.__origRI = sc.readInput;
    sc.readInput = function () {
      sc.__origRI.call(this);
      const D = window.__duel, h = this.inp, e = D.e;
      h.left = h.right = !1; h.attackHeld = !1; h.dash = !1; h.jump = !1; h.special = !1; h.skills = [!1, !1, !1, !1];
      if (!e || e.dead || D.mode === "idle") return;
      const dx = e.cx - p.cx, ad = Math.abs(dx);
      p.facing = Math.sign(dx) || 1;
      const an = e.fz?.anim?.name ?? "";
      const winding = e.fz && e.fz.teleT > 0;
      if (D.mode === "dodge" && winding && ad < 90 && !D.dodged) { D.dodged = 1; h.dash = !0; dx > 0 ? (h.right = !0) : (h.left = !0); return; }
      winding || (D.dodged = 0);
      if (ad > 30) dx > 0 ? (h.right = !0) : (h.left = !0);
      ad < 48 && (h.attackHeld = !0);
    };
    // 기록 훅
    if (!sc.__origHT) {
      sc.__origHT = sc.hitTarget;
      sc.hitTarget = function (T, C) { const D = window.__duel; if (D.e && T === D.e && D.rec) { D.rec.hits++; D.rec.stg += C.stagger ?? 0; } return sc.__origHT.call(this, T, C); };
      p.__origHurt = p.hurt;
      p.hurt = function (S) { const D = window.__duel; const before = this.hp; p.__origHurt.call(this, S); if (D.rec && this.hp < before) { D.rec.taken.push(Math.round(((before - this.hp) / this.maxHp) * 1000) / 10); this.hp = this.maxHp; } };
    }
    return JSON.stringify({ pmax: p.maxHp, atk: Math.round(p.stats.atk), weapon: p.stats.weaponId ?? p.weapons?.cur?.id, dashCd: p.stats.dashCd, dashIfr: p.stats.dashIframes });
  })()`).then((r) => console.log("player", r));
  const results = [];
  for (let k = 0; k < Number(reps); k++) {
    const info = await ev(`(() => {
      const sc = window.__run, p = sc.player, D = window.__duel;
      for (const e of sc.enemies) e.remove?.();
      p.hp = p.maxHp;
      const e = sc.spawnEnemy(${JSON.stringify(fid)}, p.cx + 130, p.body.y - 4);
      if (!e) return "spawn failed";
      ${process.env.NOAGGRO ? "" : "e.aggro = !0;"}
      D.e = e;
      D.rec = { t0: e.life, hits: 0, stg: 0, stuns: 0, atks: 0, taken: [], flow: [], lastAnim: "", wasStun: !1 };
      // 매 프레임 관찰
      clearInterval(D.iv);
      D.iv = setInterval(() => {
        const R = D.rec; if (!R || !D.e) return;
        const st = D.e.stunT > 0; st && !R.wasStun && R.stuns++; R.wasStun = st;
        const a = D.e.fz?.anim?.name ?? "-";
        if (a !== R.lastAnim) { R.flow.push(a); R.lastAnim = a; a === "atk" && R.atks++; }
      }, 16);
      return JSON.stringify({ hp: e.maxHp, atk: Math.round(e.atk), elite: !!e.isElite, traits: e.traits });
    })()`);
    console.log("spawn", info);
    let t = 0;
    for (; t < Number(secs) * 1000; t += 250) {
      await sleep(250);
      if (await ev("!window.__duel.e || window.__duel.e.dead")) break;
      if (shots && t % 1000 === 0 && t <= 4000) { const s = await send("Page.captureScreenshot", { format: "png", clip: { x: 340, y: 160, width: 600, height: 360, scale: 1 } }); fs.writeFileSync(`${shots}/${fid}_${mode}_${k}_${t}.png`, Buffer.from(s.result.data, "base64")); }
    }
    const r = await ev(`(() => { const D = window.__duel, R = D.rec, e = D.e; return JSON.stringify({ dead: !!e.dead, gameSec: Math.round((e.life - R.t0) * 10) / 10, hpLeft: Math.max(0, Math.round(e.hp)), hits: R.hits, stagger: Math.round(R.stg * 100) / 100, stuns: R.stuns, foeAtks: R.atks, taken: R.taken, flow: R.flow.slice(0, 60).join(" ") }); })()`);
    console.log("result", r);
    results.push(JSON.parse(r));
  }
  console.log("SUMMARY", JSON.stringify(results.map((r) => ({ dead: r.dead, sec: r.gameSec, hits: r.hits, stuns: r.stuns, foeAtks: r.foeAtks, takenN: r.taken.length, takenPct: Math.round(r.taken.reduce((a, b) => a + b, 0)) }))));
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 15) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
