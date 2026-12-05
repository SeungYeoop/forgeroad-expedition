// 1:1 결투 측정 (품질 계획 ③ 4-7): 몬스터 한 마리를 플레이어 앞에 세우고 봇이 싸운다. 화면을 그리지 않고 게임 시간만 빠르게 돌린다
//   node tools/duel.mjs [몬스터id=gm_goblin] [봇=both|dodge|mash] [판=100] [최대초=60]
//   dodge = 잘 피하는 봇 (예고를 보고 공격이 닿을 때 구르고, 빈틈에 때림) · mash = 붙어서 마구 베기만
//   판마다: 싸움 길이(게임 초) · 받은 피해(최대 체력 대비 %, 맞으면 바로 채움) · 쓴 기술(mem.used) · 예고 없이 들어온 피해 수
//   합격 기준(일반 / 정예): 길이 7~16 / 20~45초 · dodge 피해 0~15 / 5~25% · mash 35~80 / 80%+ · 기술 4+ / 6+ · 같은 기술 비중 ≤40 / 30% · 예고 없는 피해 0
//   ZONE=구역 (없으면 도감의 사는 구역) · OUT=결과 json · TEST_URL
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [fidArg = "gm_goblin", modeArg = "both", nArg = "100", secArg = "60"] = process.argv.slice(2);
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => {
  const d = JSON.parse(ev.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400));
  else if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push(d.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.exceptionDetails ? "ERR " + r.result.exceptionDetails.exception?.description?.slice(0, 500) : r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 창이 가려지면 브라우저가 프레임을 멈춰 로딩이 안 끝난다 — 기다리는 동안 게임을 직접 몇 프레임씩 돌린다
const PUMP = '(() => { const g = window.__game; if (!g?.loop) return 0; let t = Math.max(window.__pumpT ?? 0, performance.now()); for (let k = 0; k < 20; k++) { t += 1000 / 60; try { g.loop.step(t); } catch (err) {} } window.__pumpT = t; return 1; })()';
let fid = fidArg.split(",")[0];
const pct = (a, k) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * k))] : 0; };
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  async function boot() {
    await ev('window.__game.loop.wake(); window.__devUnlock = 1; for (const k of ["Title", "Run", "GameOver", "Result"]) window.__game.scene.isActive(k) && k !== "Run" && window.__game.scene.stop(k); window.__game.scene.start("Run")');
    for (let i = 0; i < 240; i++) { await sleep(500); await ev(PUMP); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
    await sleep(2000);
  }
  await boot();
  // 여러 종을 한 탭에서 잇달아 잰다 (부팅은 한 번): 종마다 그 종의 지역으로 옮겨 가 봇·기록을 다시 건다
  let curZone = null;
  const ALL = (await import("../src/forge/bestiary.js")).ALL_FOES;
  async function prep() {
    const zone = process.env.ZONE ?? ALL.find((m) => m.id === fid)?.zone ?? "g1_0";
    if (zone === curZone) return;
    curZone = zone;
    await ev("window.__game.loop.wake(), 1");
    await ev(`(() => { window.__FG.travel(window.__run, ${JSON.stringify(zone)}, "L"); return 1; })()`);
    for (let i = 0; i < 600; i++) { await sleep(250); await ev(PUMP); if (await ev("!window.__run.frLoad")) break; i % 40 === 39 && (await ev("window.__game.loop.wake(), 1")); }
    await sleep(2500);
    // 여러 개를 동시에 돌리면 로딩이 밀린다 — 준비가 안 됐으면 바로 실패로 끝내 다시 돌리게 한다
    const rdy = 'JSON.stringify((() => { const r = window.__run; return { run: !!r, pl: !!r?.player, w: !!r?.world, fr: !!r?.frLoad, zb: !!r?.zoneBusy }; })())';
    let st = "";
    for (let i = 0; i < 40; i++) { st = await ev(rdy); if (/"run":true,"pl":true,"w":true/.test(st)) break; await sleep(500); }
    if (!/"run":true,"pl":true,"w":true,"fr":false/.test(st)) { console.log("fail notready " + st); throw new Error("notready"); }
    // 봇 · 기록 설치. 게임 고리를 재우고 장면 갱신(sys.step)만 직접 돌린다 (그리기 없음)
  console.log("setup", await ev(`(() => {
      const sc = window.__run, p = sc.player, G = window.__game;
      G.loop.sleep();
      const D = (window.__duel = { tm: performance.now(), px: p.body.x, py: p.body.y });
      sc.__origRI ??= sc.readInput;
      const tnow = () => sc.time.now / 1000;
      sc.readInput = function () {
        sc.__origRI.call(this);
        const h = this.inp, e = D.e;
        h.left = h.right = !1; h.attackHeld = h.attack = !1; h.dash = h.jump = !1; h.special = !1; h.skills = [!1, !1, !1, !1]; h.interact = !1;
        if (!e || e.dead || !D.mode) return;
        const dx = e.cx - p.cx, ad = Math.abs(dx), ady = Math.abs(e.body.y - p.body.y), dir = Math.sign(dx) || 1;
        const go = (s) => (s > 0 ? (h.right = !0) : (h.left = !0));
        // 조준(마우스) = 몬스터 몸 가운데 — 공격 방향이 마우스 쪽으로 정해진다
        h.aimX = e.cx; h.aimY = e.body.y - (e.body.h ?? 20) * 0.5;
        if (D.mode === "dodge") {
          // 잘 피하는 봇: 판정이 닿기 직전에 구른다 (아래 playerInRect 훅 = 판정 한 프레임 앞, 사람이 예고를 보고 누르는 것에 해당)
          //   투사체는 다가와 닿기 직전에. 예고 중에는 휘두르지 않아 구를 수 있게 남겨 두고, 빈틈에만 때린다
          const fz = e.fz ?? {}, an = fz.anim?.name ?? "";
          for (const q of sc.projectiles.list) if (q.active && q.owner === "enemy" && Math.hypot(q.x - p.cx, q.y - p.cy) < 26 + (q.radius ?? 5) + Math.hypot(q.vx ?? 0, q.vy ?? 0) * 0.05) D.dodge(-dir);
          // 빠르게 달려오는 중(돌진)도 공격으로 본다 — 사람은 달려오는 걸 보고 휘두르지 않는다
          const busy = (fz.teleT ?? 0) > 0 || Math.abs(e.body.vx) > 200 || /^(wind|atk|leap|charge|dive|aim|scrape|rear|stomp|spit|gape|flat|tilt|lance|lower|kick|crouch|sweep|grab|rock|elb)/.test(an);
          p.facing = dir;
          // 바닥 웅덩이(독·불·진흙) 위면 먼저 벗어난다 — 사람은 웅덩이를 보고 비켜 선다
          const zn = (sc._foeZones ?? []).find((z) => z.t > 0 && Math.abs(p.cx - z.x) < z.w / 2 + 6 && Math.abs(p.body.y - z.y) < 30);
          if (zn) go(p.cx >= zn.x ? 1 : -1);
          else if (busy && ad < 80) go(-dir);
          else if (ad > 34) go(dir);
          ad < 52 && ady < 50 && !busy && (h.attackHeld = !0);
          e.def.flying && ad < 52 && ady > 30 && ady < 110 && !busy && ((h.jump = !0), (h.attackHeld = !0));
        } else {
          p.facing = dir;
          if (ad > 30) go(dir);
          ad < 52 && (h.attackHeld = !0);
          e.def.flying && ad < 60 && ady > 30 && ady < 110 && (h.jump = !0);
        }
      };
      // 구르기를 바로 시작 (엔진 대시와 같은 값)
      D.dodge = (dirX) => {
        if (p.dashCd > 0 || p.weapons.inActive() || p.hurtT > 0 || p.dashT > 0) return;
        p.dashT = 0.16; p.dashDir = dirX; p.facing = dirX;
        p.dashCd = p.stats.dashCd * Math.max(0.35, 1 - (p.run?.dashCdr ?? 0));
        p.iframes = Math.max(p.iframes, p.stats.dashIframes + (p.run?.dashIframes ?? 0));
        p.dashFollowT = 0; p.weapons.interrupt();
        D.rec && D.rec.dodges++;
      };
      sc.__origHT ??= sc.hitTarget;
      p.__origHurt ??= p.hurt;
      p.hurt = function (S) {
        const R = D.rec, before = this.hp;
        p.__origHurt.call(this, S);
        if (!R || this.hp >= before) return;
        const lost = ((before - this.hp) / this.maxHp) * 100;
        R.taken += lost;
        const e = D.e, fz = e?.fz;
        // 공격별 피해 (어느 동작 중에 맞았나 — 투사체는 "proj:" + 지금 동작)
        { const k = (S?.melee === !1 ? "proj:" : "") + (fz?.anim?.name ?? "?"); (R.by ??= {})[k] = (R.by[k] ?? 0) + lost; }
        // 예고 없는 피해: 0.22~4초 앞에 예고가 하나도 없었다 (날아오던 투사체는 쏘기 전 예고를 본다)
        if (S?.attacker === e && fz) { const now = tnow(), ok = (fz.teleHist ?? []).some((t) => now - t >= 0.22 && now - t <= 4); ok || R.untele.push((fz.anim?.name ?? "?") + "@" + (now - (fz.teleAt ?? -99)).toFixed(2)); }
        this.hp = this.maxHp;
      };
      return JSON.stringify({ pmax: p.maxHp, atk: Math.round(p.stats.atk), dashCd: p.stats.dashCd, dashIfr: p.stats.dashIframes });
    })()`));
  }

  const fightSrc = (mode, maxSec) => `(() => {
    const sc = window.__run, p = sc.player, D = window.__duel;
    for (const e of sc.enemies) e.remove?.();
    sc.enemies.length = 0;
    sc._turns = null; sc._packCalls = null; sc._foeZones && (sc._foeZones.length = 0);
    for (const q of sc.projectiles.list) q.active && q.owner === "enemy" && (q.life = 0);
    p.hp = p.maxHp; p.statuses?.clear?.();
    // 판마다 처음 자리에서 (앞 판의 봇 움직임으로 끝까지 밀려나 있지 않게)
    p.body.x = D.px; p.body.y = D.py; p.body.vx = p.body.vy = 0; p.stunT = 0; p.iframes = 0; p.sprite?.setAlpha(1);
    for (let k = 0; k < 20; k++) (D.tm += 1000 / 60), sc.sys.step(D.tm, 1000 / 60);
    const e = sc.spawnEnemy(${JSON.stringify(fid)}, p.cx + 150, p.body.y - 4);
    // NOSUMMON=1: 부르는 정예 혼자만 잰다 (봇은 졸개를 잡지 않으니)
    ${process.env.NOSUMMON ? "sc.__sp0 ??= sc.spawnEnemy; sc.spawnEnemy = function (id, x, y, o) { return o?.summoned ? null : sc.__sp0.call(this, id, x, y, o); };" : ""}
    if (!e) return "spawn failed";
    e.aggro = !0;
    D.e = e; D.mode = ${JSON.stringify(mode)};
    D.rec = { taken: 0, untele: [], dodges: 0 }; D.tr = [];
    // 판정 한 프레임 앞 훅 (dodge 봇): 몬스터가 플레이어를 맞히려는 순간. 달려오는 돌진(빠름)은 마주 보고 굴러 빠져나간다
    const EP = Object.getPrototypeOf(e);
    if (!EP.__pir) {
      EP.__pir = EP.playerInRect;
      EP.playerInRect = function (x, y, w, h) { const r = EP.__pir.call(this, x, y, w, h); r && D.mode === "dodge" && D.dodge((Math.abs(this.body.vx) > 200 ? 1 : -1) * (Math.sign(this.cx - p.cx) || 1)); return EP.__pir.call(this, x, y, w, h); };
    }
    if (${maxSec} === 0) return "started";
    // 지속 피해(독·불 웅덩이 · 상태)는 p.hurt를 거치지 않는다 — 판마다 세고 바로 채워 봇이 죽지 않게
    const t0 = e.life, step = () => { D.tm += 1000 / 60; sc.sys.step(D.tm, 1000 / 60); if (p.hp < p.maxHp && D.rec) { const l = ((p.maxHp - p.hp) / p.maxHp) * 100; D.rec.taken += l; (D.rec.by ??= {}).dot = (D.rec.by.dot ?? 0) + l; p.hp = p.maxHp; } p.dead && (p.dead = !1); };
    let i = 0;
    // 갈라지는 몬스터(슬라임): 갈라져 나온 것까지 모두 죽어야 끝
    const alive = () => sc.enemies.some((o) => !o.dead && o.def.foe);
    for (; i < ${maxSec} * 60 && (alive() || !e.dead); i++) { step(); ${process.env.TRACE ? "i % 20 === 0 && (D.tr ??= []).push((D.e?.fz?.anim?.name ?? '-') + ':' + Math.round((D.e?.cx ?? 0) - p.cx) + ':' + (D.e?.fz?.wait ?? 0).toFixed(2) + ':' + Math.round(D.e?.hp ?? 0) + (D.e?.fz?.mem.hidden ? 'H' : '') + (D.e === e ? '' : '*') + '|' + (p.statuses.has('stun') ? 'S' : '') + (p.stunT > 0 ? 'T' : '') + (p.hurtT > 0 ? 'h' : '') + (p.weapons.attacking?.() ? 'a' : '') + Math.round(e.body.y - p.body.y));" : ""} if (e.dead && !D.e2) { const n = sc.enemies.find((o) => !o.dead && o.def.foe); n && (D.e = n); } }
    const used = [...(e.fz?.mem.used ?? []), ...sc.enemies.filter((o) => o !== e).flatMap((o) => o.fz?.mem.used ?? [])];
    const dbg = { tr: (D.tr ?? []).join(" "), ex: Math.round(e.cx - p.cx), ey: Math.round(e.body.y - p.body.y), an: e.fz?.anim?.name, stun: +(e.stunT ?? 0).toFixed(2), hp: Math.round(e.hp), mhp: e.maxHp, ag: e.aggro, n: sc.enemies.length };
    D.mode = null; D.e = null;
    return JSON.stringify({ dbg, dead: !alive(), sec: +(i / 60).toFixed(1), taken: +D.rec.taken.toFixed(1), used, untele: D.rec.untele, dodges: D.rec.dodges, by: D.rec.by ?? {} });
  })()`;
  const fight = (mode, maxSec) => ev(fightSrc(mode, maxSec));
  for (fid of fidArg.split(",")) {
  await prep();
  console.log("== " + fid);
  // SHOTS=폴더: 사진 모드 — 판 하나를 바깥에서 조금씩 돌리며 몬스터 동작이 바뀔 때마다 찍는다 (최대 SHOTN장)
  if (process.env.SHOTS) {
    const dir = process.env.SHOTS, N = Number(process.env.SHOTN ?? 30);
    fs.mkdirSync(dir, { recursive: true });
    const mode = modeArg === "both" ? "dodge" : modeArg;
    await ev(fightSrc(mode, 0));
    let last = "", k = 0;
    for (let t = 0; t < Number(secArg) * 20 && k < N; t++) {
      const st = await ev(`(() => { const sc = window.__run, D = window.__duel, G = window.__game; for (let i = 0; i < 3; i++) (D.tm += 1000 / 60), sc.sys.step(D.tm, 1000 / 60);
        const e = D.e && !D.e.dead ? D.e : sc.enemies.find((o) => !o.dead && o.def.foe); if (!e) return "done"; D.e = e;
        return (e.fz?.anim?.name ?? "-") + "|" + Math.round(e.cx) + "|" + Math.round(e.body.y); })()`);
      if (st === "done") break;
      const [an, ex, ey] = st.split("|");
      if (an !== last && !/^(idle|move|air|walk)$/.test(an)) {
        last = an;
        const pos = JSON.parse(await ev(`(() => { const G = window.__game, sc = window.__run, cam = sc.cameras.main, p = sc.player, e = window.__duel.e; G.step(window.__duel.tm += 0.001, 0.001);
          const mx = (p.cx + e.cx) / 2, my = (p.cy + e.body.y) / 2 - 10, z = cam.zoom, cv = G.canvas.getBoundingClientRect(), k = cv.width / G.scale.width;
          return JSON.stringify({ x: cv.left + (mx - cam.worldView.x) * z * k, y: cv.top + (my - cam.worldView.y) * z * k, z: z * k }); })()`));
        await sleep(30);
        const cw = 300 * pos.z, chh = 180 * pos.z;
        const sh = await send("Page.captureScreenshot", { format: "png", clip: { x: Math.max(0, pos.x - cw / 2), y: Math.max(0, pos.y - chh / 2), width: cw, height: chh, scale: 1 } });
        fs.writeFileSync(`${dir}/${fid}_${String(k).padStart(2, "0")}_${an}.png`, Buffer.from(sh.result.data, "base64"));
        k++;
      } else if (/^(idle|move|air|walk)$/.test(an)) last = an;
    }
    console.log("shots", k, dir);
    process.exit(0);
  }
  const modes = modeArg === "both" ? ["dodge", "mash"] : [modeArg];
  const out = {};
  for (const mode of modes) {
    const R = [];
    for (let k = 0; k < Number(nArg); k++) {
      const r = await fight(mode, Number(secArg));
      if (typeof r === "string" && /reading 'player'|__run/.test(r) && !(R._reboot > 1)) { R._reboot = (R._reboot ?? 0) + 1; console.log("reboot"); await send("Page.reload", { ignoreCache: false }); await sleep(1500); for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500); await sleep(6000); await boot(); curZone = null; await prep(); k--; continue; }
      if (typeof r !== "string" || r.startsWith("ERR") || r === "spawn failed") { console.log("fail", r); break; }
      R.push(JSON.parse(r));
      process.env.V && console.log(r.slice(0, 6000));
    }
    const cnt = {}, all = R.flatMap((r) => r.used);
    for (const u of all) cnt[u] = (cnt[u] ?? 0) + 1;
    const share = Object.fromEntries(Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +((v / all.length) * 100).toFixed(1)]));
    const s = {
      n: R.length, killed: R.filter((r) => r.dead).length,
      sec: [+avg(R.map((r) => r.sec)).toFixed(1), pct(R.map((r) => r.sec), 0.1), pct(R.map((r) => r.sec), 0.9)],
      taken: [+avg(R.map((r) => r.taken)).toFixed(1), +pct(R.map((r) => r.taken), 0.1).toFixed(1), +pct(R.map((r) => r.taken), 0.9).toFixed(1)],
      kinds: Object.keys(cnt).length, perFight: +avg(R.map((r) => new Set(r.used).size)).toFixed(1), share,
      by: Object.fromEntries(Object.entries(R.reduce((o, r) => { for (const [k, v] of Object.entries(r.by ?? {})) o[k] = (o[k] ?? 0) + v / R.length; return o; }, {})).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => [k, +v.toFixed(1)])),
      untele: R.flatMap((r) => r.untele).length, unteleEx: [...new Set(R.flatMap((r) => r.untele))].slice(0, 6),
    };
    out[mode] = s;
    console.log(mode, JSON.stringify(s));
  }
  process.env.OUT && fs.writeFileSync(process.env.OUT, JSON.stringify({ fid, ...out }, null, 1));
  }
} finally {
  await ev("window.__game?.loop.wake(), 1").catch(() => {});
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 15) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
}
