// ④ 보스 봇 측정 (품질 계획 6-6): 진짜 보스 방에서 들어감 → 쓰러뜨릴 때까지. 화면을 그리지 않고 게임 시간만 돌린다
//   node --import ./tools/json-hook.mjs tools/bossduel.mjs <구역> [봇=both|dodge|mash] [판=100] [최대초=300]
//   판마다: 길이(게임 초, 들어감 뒤부터) · 받은 피해 합(최대 체력 대비 %, 맞으면 바로 채움 → 100% 아래면 이긴 판) · 공격별 쓴 수와 맞은 수
//   합격: 길이 90~180초 · dodge 승률 70~95% · mash 승률 10% 이하 · 공격마다 dodge가 피한 비율 95% 이상 · 끼임/방 밖 0
//   OUT=결과 json · TEST_URL · CDP · FOE=대역 몬스터(window.__bossTest) · TRACE=1 · ATKMUL/HPMUL 시험 배율
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
// 노랑(단계 4 이상): 그 단계 장비를 낀 주인공과 같게 — 보스 체력 ÷ 1.4^(s-1) · 공격 ÷ 1.22^(s-1) (balance.js GROW)
{
  const { stageOf, GROW } = await import("../src/forge/balance.js"), s = stageOf(process.argv[2]);
  if (s >= 4 && !process.env.HPMUL && !process.env.ATKMUL && !process.env.RAW) { process.env.HPMUL = String(1 / Math.pow(GROW.hp, s - 1)); process.env.ATKMUL = String(1 / Math.pow(GROW.atk, s - 1)); console.log("stage", s, "HPMUL", (+process.env.HPMUL).toFixed(3), "ATKMUL", (+process.env.ATKMUL).toFixed(3)); }
}
const [zid = "g1_0", modeArg = "both", nArg = "100", secArg = "300"] = process.argv.slice(2);
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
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
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.exceptionDetails ? "ERR " + r.result.exceptionDetails.exception?.description?.slice(0, 500) : r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PUMP = '(() => { const g = window.__game; if (!g?.loop) return 0; let t = Math.max(window.__pumpT ?? 0, performance.now()); for (let k = 0; k < 20; k++) { t += 1000 / 60; try { g.loop.step(t); } catch (err) {} } window.__pumpT = t; return 1; })()';
const pct = (a, k) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * k))] : 0; };
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(9000);
  await ev('window.__game.loop.wake(); window.__devUnlock = 1; for (const k of ["Title", "Run", "GameOver", "Result"]) window.__game.scene.isActive(k) && k !== "Run" && window.__game.scene.stop(k); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); await ev(PUMP); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
  await sleep(2000);
  process.env.FOE && (await ev(`window.__bossTest = ${JSON.stringify(process.env.FOE)}`));
  await ev(`(() => { window.__FG.travel(window.__run, ${JSON.stringify(zid)}, "L"); return 1; })()`);
  for (let i = 0; i < 600; i++) { await sleep(250); await ev(PUMP); if (await ev("!window.__run.frLoad")) break; }
  await sleep(2500);
  // 하늘 구역은 로딩이 길다: 방이 주인공 근처(구역 안)에 잡힐 때까지 기다림
  let b = null;
  for (let k = 0; k < 120; k++) {
    b = JSON.parse(await ev(`(async () => { const s = window.__run, w = s.world, N = await import("/src/forge/natgen.js"), Z = await import("/src/forge/zones.js"), z = Z.ZONES.find((q) => q.id === ${JSON.stringify(zid)});
    const P = N.planOf(z, { seed: w.gen.seed, Ft: 528, up: Z.upChunk(z), down: Z.downChunk(z) }); const ox = w.lx(z.c0 * 32);
    return JSON.stringify(P.boss ? { x0: P.boss.x0 + ox, x1: P.boss.x1 + ox, y: P.boss.y, a: P.boss.a + ox, yA: P.boss.yA } : null); })()`));
    const px = +(await ev("window.__run.player.body.x"));
    if (!b || Math.abs(b.x0 - px) < 30000) break;
    await sleep(500); await ev(PUMP);
  }
  if (!b) throw new Error("방 없음");
  // 봇 · 기록 설치 (게임 고리를 재우고 장면 갱신만 직접 돌린다)
  console.log("setup", await ev(`(() => {
    const sc = window.__run, p = sc.player, G = window.__game;
    G.loop.sleep();
    const D = (window.__duel = { tm: performance.now() });
    sc.__origRI ??= sc.readInput;
    sc.readInput = function () {
      sc.__origRI.call(this);
      const h = this.inp, e = D.e;
      h.left = h.right = !1; h.attackHeld = h.attack = !1; h.dash = h.jump = !1; h.jumpHeld = (D.jhT ?? 0) > sc.time.now; /* 높이 뛸 때만 누르고 있기 */ h.special = !1; h.skills = [!1, !1, !1, !1]; h.interact = !1;
      if (!e || e.dead || !D.mode || sc.bossIntro) return;
      const dx = e.cx - p.cx, ad = Math.abs(dx), dir = Math.sign(dx) || 1, half = (e.body.w ?? 60) / 2;
      // 가려는데 막혀 있으면(돌담 등) 뛰어넘는다
      const go = (s) => { if (sc.time.now < (D.bladeT ?? 0)) return; s > 0 ? (h.right = !0) : (h.left = !0); D.want = s; };
      const stuck = Math.abs(p.cx - (D.lx ?? 0)) < 0.4; D.lx = p.cx; D.stk = stuck && D.want ? (D.stk ?? 0) + 1 : 0; D.want = 0;
      D.stk > 6 && p.body.onGround !== !1 && ((h.jump = !0), (D.stk = 0));
      h.aimX = e.cx; h.aimY = e.body.y - (e.body.h ?? 40) * 0.5;
      const fz = e.fz ?? {}, an = fz.anim?.name ?? "";
      // 에다 · 뿌리 매듭: 남아 있으면 매듭부터 끊는다 (가까운 것부터, 높으면 뛰어 · 두 번 뛰기)
      // 펜 · 안개 종: 안개가 짙으면 가까운 종을 친다 (펜이 덮치는 중이 아니면)
      const kn = (sc._bossKnots ?? (sc._bossMist ? sc._bossBells : null) ?? []).slice().sort((a, c) => Math.abs(a.x - p.cx) - Math.abs(c.x - p.cx))[0];
      const knotGo = () => {
        const tdx = kn.x - p.cx, up = p.body.y - kn.y;
        Math.abs(tdx) > 18 && go(Math.sign(tdx));
        if (up > 40 && Math.abs(tdx) < 70) p.body.onGround ? (h.jump = !0) : p.body.vy > -60 && !D.dj && ((h.jump = !0), (D.dj = 1));
        p.body.onGround && (D.dj = 0);
        Math.abs(tdx) < 44 && Math.abs(up) < 46 && (h.attackHeld = !0);
        p.facing = Math.sign(tdx) || 1; h.aimX = kn.x; h.aimY = kn.y - 10;
      };
      if (D.mode === "dodge") {
        for (const q of sc.projectiles.list) if (q.active && q.owner === "enemy" && Math.hypot(q.x - p.cx, q.y - p.cy) < 26 + (q.radius ?? 5) + Math.hypot(q.vx ?? 0, q.vy ?? 0) * 0.05) D.dodge(Math.sign(p.cx - q.x) || -dir);
        const busy = (fz.teleT ?? 0) > 0 || Math.abs(e.body.vx) > 200 || /^(scrape|charge|digW|dig|shakeW|shake|kickW|kick|stomp|skid|sweep|leap|land|vine|pollen|pinch|side|wash|bubble|whip|stab|seed|squeeze|tunW|bite|cut|late|bash|crash|throw|catch|swing|slam|ring|pull|lunge|spin|tail|burst|dive|(sw|gr|sp|bw)[123W]$|tongue|sting|pinch_?|rise)/.test(an);
        // 공격마다 피하는 길 (사람이 예고를 보고 고르는 것): 창 뿌리기 = 붙기 · 흙 뒤집기 = 물러나기 · 뒷발 = 앞으로 · 짓밟기 = 뛰기
        const zn = [...(sc._foeZones ?? []), ...(sc._bossHaz ?? [])].find((z) => z.t > 0 && z.w < 400 /* 방 전체 장판은 피할 수 없으니 밟고 싸운다 */ && Math.abs(p.cx - z.x) < z.w / 2 + 16 && Math.abs(p.body.y - z.y) < 30);
        const now = sc.time.now / 1000, wn = (sc._bossWarn ?? []).find((q) => q.w > 34 && now < q.t1 && now > q.t0 - 1 && Math.abs(p.cx - q.x) < q.w / 2 + 14); /* 좁은 표시(34 이하)는 뛰어넘기 신호 */
        const front = dx * e.facing < 0; let zc = null;
        // 떨어지는 덩이·조각: 착지점을 읽고 그 자리를 비킨다 (사람이 눈으로 보고 하는 것)
        let land = null;
        for (const q of sc.projectiles.list) {
          if (!q.active || q.owner !== "enemy" || !(q.g > 0)) continue;
          let x = q.x, y = q.y, vy = q.vy;
          for (let t = 0; t < Math.min(1.6, q.life); t += 0.03) { x += q.vx * 0.03; vy += q.g * 0.03; y += vy * 0.03; if (y >= p.body.y - 6) break; }
          Math.abs(x - p.cx) < 30 && (land = x);
        }
        // 세이르 · 깃털 비: 빛이 내리는 빈자리로 · 바닥 바람날: 다가오면 뛰어넘기 · 낚아채기: 스쳐 오면 뛰기
        const safe = sc._bossSafe && sc.time.now / 1000 < sc._bossSafe.t1 ? sc._bossSafe : null;
        const blade = sc.projectiles.list.find((q) => q.active && q.owner === "enemy" && !(q.g > 0) && Math.abs(q.vx ?? 0) > 150 && (q.x - p.cx) * Math.sign(q.vx) < 0 && Math.abs(q.y - p.body.y) < 34 && (Math.abs(q.x - p.cx) - 18 - (q.radius ?? 6) * 1.5) / Math.max(60, Math.abs(q.vx) * 0.7, Math.abs(q.vx - p.body.vx)) < 0.2);
        const spk = (sc._bossWarn ?? []).find((q) => q.w <= 34 && Math.abs(p.cx - q.x) < 26 && q.t0 - now < 0.1 && q.t0 - now > -0.05);
        if ((blade || spk) && (p.body.onGround || Math.abs(p.body.vy) < 1)) (h.jump = !0), blade && (D.bladeT = sc.time.now + 700);
        // 자하르 · 순간 베기(진짜 · 분신): 무릎 높이로 미끄러져 오니 예고 끝에 뛰어넘기 · 교차 돌진: 달려오면 뛰어넘기
        else if (e.def?.id === "gb_zahar" && (zc = [e, ...(sc._br?.zahar?.echo ?? [])].find((k) => !k.dead && k.fz?.anim?.name === "cutW" && (k.fz.teleT ?? 0) < 0.1 && Math.abs(k.cx - p.cx) < 250 && (p.cx - k.cx) * (k.fz.mem?.cutDir ?? k.facing) > 0))) p.body.onGround && (h.jump = !0);
        else if (e.def?.id === "gb_zahar" && /^dash/.test(an)) an === "dash" && e.body.vx * dx < 0 && ad < 140 ? p.body.onGround && (h.jump = !0) : an === "dashW" && ad < 120 && go(-dir);
        // 세이르 · 돌풍: 바람날이 다 지나갈 때까지 제자리 (넘으며 다가가면 다음 날에 내려앉는다)
        else if (/^gust|^roll|^wash/.test(an)) 0;
        else if (/^grab$/.test(an) && e.body.vx * dx < 0 && ad < 170 && Math.abs(e.body.y - p.body.y) < 50) h.jump = !0;
        else if (safe) { const sdx = safe.x - p.cx, low = safe.y != null && p.body.y > safe.y + 4; /* 발판 바로 밑이면 옆으로 비켰다가 비스듬히 뛰어오름 (밑에서는 머리가 막힘) */ if (low && p.body.onGround && Math.abs(sdx) < 34) go(sdx > 0 ? -1 : 1); else { Math.abs(sdx) > 10 && go(sdx > 0 ? 1 : -1); low && Math.abs(sdx) < 70 && (p.body.onGround ? ((h.jump = !0), (D.jhT = sc.time.now + 350)) : p.body.vy > -60 && !D.dj && ((h.jump = !0), (D.dj = 1), (D.jhT = sc.time.now + 350))); } p.body.onGround && (D.dj = 0); }
        // 늪할멈 · 두꺼비 혀: 혀가 튀어나오는 순간 뛰어넘기
        else if (land !== null) go(p.cx >= land ? 1 : -1);
        else if (zn || wn) { const q = wn ?? zn; /* 큰 공격 예고가 장판보다 먼저 */ let g = p.cx >= q.x ? 1 : -1; const rb = sc._br?.rm?.b, rox = sc._br?.ox ?? 0; /* 벽 쪽이 막혔으면 반대로 (보스 밑을 지나) */ rb && (g > 0 ? q.x + q.w / 2 + 20 > rox + rb.x1 : q.x - q.w / 2 - 20 < rox + rb.x0) && (g = -g); go(g); }
        // 돌진: 다가오면 뛰어넘는다 (판정 높이 56px · 점프 83px)
        else if (/^charge/.test(an) && e.body.vx * dir < 0 && ad < half + 125) h.jump = !0;
        // 로데릭 · 방패 돌진: 다가오면 뛰어넘기 · 칼 공격은 앞에서 닿는 거리 밖으로
        else if (/^bash$/.test(an) && e.body.vx * dir < 0 && ad < half + 120) h.jump = !0;
        else if (/^(cut|late)/.test(an) && front && ad < 200) go(-dir);
        // 자하르 · 모래 벽: 물결이 지나갈 때까지 제자리 (다가오면 위에서 뛰어넘음)
        else if (e.def?.id === "gb_zahar" && /^wall/.test(an)) an === "wallW" && ad < 150 && go(-dir);
        // 자하르 · 순간 베기(진짜 · 분신): 무릎 높이로 미끄러져 오니 예고 끝에 뛰어넘기
        // 이레 · 세 번 치기: 무기 꼴마다 닿는 거리 밖으로 · 반사 방패: 치지 않고 기다린다
        else if (e.def?.id === "gb_ire" && fz.mem?.reach && front && ad < fz.mem.reach) {
          // 벽에 몰렸으면 구르기로 이레를 지나 등 뒤로 (사람이 하는 것)
          const rb = sc._br?.rm?.b, rox = sc._br?.ox ?? 0, back = rb ? (dir > 0 ? p.cx - (rox + rb.x0) : rox + rb.x1 - p.cx) : 999;
          const tt = fz.teleT ?? 0;
          back < 160 ? ((fz.mem.fin && tt > 0 && ad < 200) || (tt > 0 && tt < 0.12 && ad < 160) ? (go(dir), D.dodge(dir)) : back < 50 ? 0 : go(-dir)) : (go(-dir), tt > 0 && tt < 0.12 && ad < 160 && D.dodge(-dir));
        }
        // 발타 · 종 휘두르기 · 내려찍기: 닿는 거리 밖으로
        else if (e.def?.id === "gb_balta" && /^(swing|slam)/.test(an) && front && ad < 250) go(-dir);
        // 아란 · 다리 찌르기: 닿는 거리 밖으로
        else if (e.def?.id === "gb_aran" && /^stab/.test(an) && front && ad < 215) go(-dir);
        // 펜 · 후려치기: 물러나기
        else if (e.def?.id === "gb_fen" && /^sweep/.test(an) && front && ad < 150) go(-dir);
        // 창 뿌리기: 가까우면 바짝 붙고, 멀면 250px 밖으로
        else if (/^shake/.test(an)) ad < 105 ? ad > half * 0.3 && go(dir) : ad < 300 && go(-dir);
        // 흙 뒤집기: 가까우면 몸에 바짝 붙고, 멀면 280px 밖으로
        else if (/^dig/.test(an) && front) ad < 150 ? ad > half * 0.5 && go(dir) : ad < 290 && go(-dir);
        // 떨어지는 조각이 남아 있으면 붙은 자리에서 기다린다
        else if (ad < half + 10 && sc.projectiles.list.some((q) => q.active && q.owner === "enemy")) 0;
        else if (/^kick/.test(an)) go(-dir);
        // 오른 · 내려찍기: 앞에서 가까우면 팔이 닿지 않는 곳으로 (박힌 동안은 다시 붙어 때린다)
        else if (/^slamW|^slam$/.test(an) && front && ad < 180) go(-dir);
        // 여왕 · 낫 교차: 물러나기 · 순간 베기: 달려오면 뛰어넘기
        else if (/^cross/.test(an) && front && ad < 160) go(-dir);
        else if (/^dash$/.test(an) && e.body.vx * dx < 0 && ad < 160) h.jump = !0;
        // 볼그 · 옆걸음 돌진: 달려오면 뛰어넘기 · 집게 찍기: 물러나기
        else if (/^side$/.test(an) && e.body.vx * dx < 0 && ad < half + 130) h.jump = !0;
        else if (/^pinch/.test(an) && front && ad < 175) go(-dir);
        // 그륌 · 물기: 물러나기
        // 노크 · 물기 돌진 · 굴리기: 다가오면 뛰어넘기 · 꼬리: 앞으로
        else if (e.def?.id === "gb_nok" && /^(lunge|spin)$/.test(an) && e.body.vx * dir < 0 && ad < half + 140) h.jump = !0;
        else if (e.def?.id === "gb_nok" && /^tail/.test(an) && !front && ad < 220) go(-dir);
        else if (e.def?.id === "gb_fen" && /^bite$/.test(an) && e.body.vx * dir < 0 && ad < half + 140) h.jump = !0;
        else if (/^bite/.test(an) && front && ad < 130) go(-dir);
        // 에이크 · 뿔 쓸기: 앞에서 가까우면 휘두르는 순간 뛴다
        else if (/^sweep/.test(an) && front && ad < 190) (an === "sweep" || (fz.teleT ?? 0) < 0.22) && (h.jump = !0);
        // 꽃가루 숨: 가까우면 등 뒤로 빠져나가고, 멀면 더 멀리
        else if (/^pollen/.test(an)) front ? (ad < 150 ? go(dir) : ad < 360 && go(-dir)) : ad < 70 && go(-dir);
        else if (/^stomp/.test(an) && front && ad < 140) (fz.teleT ?? 0) < 0.3 && (h.jump = !0);
        else if (busy && ad < 90) go(-dir);
        else if (kn) knotGo();
        else if (ad > half + 20) { const nx = p.cx + dir * 24; [...(sc._foeZones ?? []), ...(sc._bossHaz ?? [])].some((z) => z.t > 0 && z.w < 400 && Math.abs(nx - z.x) < z.w / 2 + 12 && Math.abs(p.body.y - z.y) < 30) || (sc._bossWarn ?? []).some((q) => q.w > 34 && now < q.t1 && now > q.t0 - 1 && Math.abs(nx - q.x) < q.w / 2 + 12) /* 예고 자리로 다시 걸어 들어가지 않기 */ || go(dir); }
        !kn && ad < half + 34 && !busy && !(e.def?.id === "gb_ire" && (/^guard/.test(an) || fz.mem?.guard)) && (h.attackHeld = !0);
        kn || (p.facing = dir);
      } else {
        if (kn) knotGo();
        else { p.facing = dir; if (ad > half + 10) go(dir); ad < half + 34 && (h.attackHeld = !0); }
      }
    };
    D.dodge = (dirX) => {
      if (p.dashCd > 0 || p.weapons.inActive() || p.hurtT > 0 || p.dashT > 0) return;
      p.dashT = 0.16; p.dashDir = dirX; p.facing = dirX;
      p.dashCd = p.stats.dashCd * Math.max(0.35, 1 - (p.run?.dashCdr ?? 0));
      p.iframes = Math.max(p.iframes, p.stats.dashIframes + (p.run?.dashIframes ?? 0));
      p.dashFollowT = 0; p.weapons.interrupt();
    };
    p.__origHurt ??= p.hurt;
    p.hurt = function (S) {
      // 측정 중엔 죽지 않게: 맞기 전에 체력을 넉넉히 (잃은 양만 센다)
      const R = D.rec;
      R && (this.hp = this.maxHp * 5);
      const before = this.hp;
      p.__origHurt.call(this, S);
      if (!R || this.hp >= before) return void (R && (this.hp = this.maxHp));
      const lost = ((before - this.hp) / this.maxHp) * 100;
      R.taken += lost;
      const an = D.e?.fz?.anim?.name ?? "?";
      let pk = "";
      if (S?.melee === !1) { let best = null, bd = 1e9; for (const q of sc.projectiles.list) { if (!q.active && !q.dead && q.owner !== "enemy") continue; const d = Math.hypot(q.x - p.cx, q.y - p.cy); d < bd && ((bd = d), (best = q)); } pk = (best?.sprite?.texture?.key ?? best?.def?.sprite ?? "?") + "@" + Math.round(bd) + ":"; }
      const k = (S?.attacker && S.attacker !== D.e ? "OTHER:" + (S.attacker.def?.id ?? "?") + "@" + Math.round(S.attacker.cx - p.cx) + "," + Math.round(S.attacker.body.y - p.body.y) + ":" : "") + (S?.melee === !1 ? (S.attacker ? "proj:" + pk : "zone:") : "") + an + (/charge/.test(an) ? "|y" + Math.round(D.e.body.y - p.body.y) + "|d" + Math.round(p.dashCd * 10) + "|g" + (p.body.onGround ? 1 : 0) : "");
      (R.by[k] = (R.by[k] ?? 0) + lost);
      // 공격 한 번에 한 번만 센다 (지금 진행 중인 공격 = 마지막으로 쓴 것)
      const u = D.e?.fz?.mem.used ?? [], key = u.length + ":" + u.at(-1);
      (S?.melee !== !1 || S.attacker) && R.hitKeys.add(key);
      D.e && (S?.melee === !1 || ${process.env.LOGM ? 1 : 0}) && (R.log ??= []).length < 40 && R.log.push([an + (sc._bossSafe ? '@S' + Math.round(sc._bossSafe.x - p.cx) + '/' + Math.round(p.body.y - (sc._bossSafe.y ?? p.body.y)) : ''), Math.round(p.cx - (S.srcX ?? 0)), Math.round(D.e.cx - p.cx), Math.round(p.body.y - D.e.body.y), (D.e.fz?.mem.used ?? []).slice(-2).join("/"), +(sc.time.now / 1000 - (D.e.fz?.teleAt ?? 0)).toFixed(2), p.body.onGround ? "g" : "air", Math.round(p.body.vx), ${process.env.STK ? 1 : 0} ? new Error().stack.split(String.fromCharCode(10)).slice(2, 6).map((l) => l.split("/").pop().split("?")[0] + ":" + l.split(":").slice(-2, -1)).join(">") : ""].join(" "));
      this.hp = this.maxHp;
    };
    return JSON.stringify({ pmax: p.maxHp, atk: Math.round(p.stats.atk), room: ${JSON.stringify(b)} });
  })()`));
  const fightSrc = (mode, maxSec) => `(() => {
    const sc = window.__run, p = sc.player, D = window.__duel, BR = window.__BR;
    const step = () => { D.tm += 1000 / 60; sc.sys.step(D.tm, 1000 / 60); if (p.hp < p.maxHp && D.rec && p.hp <= p.maxHp) { const l = ((p.maxHp - p.hp) / p.maxHp) * 100; D.rec.taken += l; D.rec.by.dot = (D.rec.by.dot ?? 0) + l; p.hp = p.maxHp; } p.dead && (p.dead = !1); };
    BR.reset(sc);
    for (const e of sc.enemies) e.remove?.();
    sc.enemies.length = 0; sc._foeZones && (sc._foeZones.length = 0);
    for (const q of sc.projectiles.list) q.active && q.owner === "enemy" && (q.life = 0);
    p.hp = p.maxHp; p.statuses?.clear?.(); p.stunT = 0; p.iframes = 0;
    D.rec = { taken: 0, by: {}, hitKeys: new Set() }; D.mode = null; D.e = null;
    // 복도 끝에서 걸어 들어간다
    p.body.x = ${b.x0} - 60; p.body.y = ${b.y} - 2; p.body.vx = p.body.vy = 0;
    for (let i = 0; i < 30; i++) step();
    p.body.x = ${b.x0} + 60; p.body.y = ${b.y} - 2;
    let i = 0;
    for (; i < 900 && sc._br?.mode !== "fight"; i++) step();
    const S = sc._br, e = S?.boss;
    if (!e) return "no boss " + (S?.mode ?? "-");
    ${process.env.ATKMUL ? `e.atk *= ${+process.env.ATKMUL};` : ""}${process.env.HPMUL ? `e.maxHp = e.hp = Math.round(e.maxHp * ${+process.env.HPMUL});` : ""}
    D.e = e; D.mode = ${JSON.stringify(mode)};
    // 판정 한 프레임 앞 훅 (dodge 봇): 사람이 예고를 보고 누르는 것. 달려오는 돌진은 마주 보고 굴러 빠져나간다
    const EP = Object.getPrototypeOf(e);
    if (!EP.__pir) {
      EP.__pir = EP.playerInRect;
      EP.playerInRect = function (x, y, w, h) { const r = EP.__pir.call(this, x, y, w, h); r && D.mode === "dodge" && this === D.e && D.dodge((Math.abs(this.body.vx) > 200 ? 1 : -1) * (Math.sign(this.cx - p.cx) || 1)); return EP.__pir.call(this, x, y, w, h); };
    }
    const tr = [], out = { stuck: 0, outside: 0 };
    let k = 0, lastX = p.cx, still = 0;
    for (; k < ${maxSec} * 60 && !e.dead && D.rec.taken < 100; k++) {
      step();
      ${process.env.TRACE ? "k % 30 === 0 && tr.push((e.fz?.anim?.name ?? '-') + ':' + (sc._bossSafe ? 'S' + Math.round(sc._bossSafe.x - p.cx) + '/' + Math.round(p.body.y - (sc._bossSafe.y ?? p.body.y)) + ':' : '') + Math.round(e.cx - p.cx) + ':w' + (e.fz?.wait ?? 0).toFixed(1) + ':c' + ((e.fz?.mem.charge ?? 0) - e.life).toFixed(1) + ':g' + (e.body.onGround ? 1 : 0) + ':x' + Math.round(e.cx) + ':px' + Math.round(p.cx) + ':dy' + Math.round(e.body.y - p.body.y) + ':bh' + Math.round(e.body.h) + ':st' + (e.stunT ?? 0).toFixed(1) + ':' + Math.round(e.hp / e.maxHp * 100) + ':' + Math.round(D.rec.taken) + ':k' + (sc._bossKnots ?? []).map((q) => Math.round(q.x - p.cx) + '/' + Math.round(p.body.y - q.y)).join(',') + ':d' + (sc._dbg ?? ''));" : ""}
      (p.cx < ${b.x0} - 30 || p.cx > ${b.x1} + 30 || e.cx < ${b.x0} - 30 || e.cx > ${b.x1} + 30 || p.body.y > ${b.y} + 40) && out.outside++;
    }
    const used = [...(e.fz?.mem.used ?? [])], hit = [...D.rec.hitKeys].map((s) => s.split(":")[1]);
    const hpLeft = e.dead ? 0 : e.hp / e.maxHp;
    const res = { log: [...(D.rec.log ?? []), ...(sc._dbgL ?? []).splice(0)], hpLeft, won: e.dead || S.mode === "slow" || S.mode === "dying" || S.mode === "done", sec: +(k / 60).toFixed(1), taken: +D.rec.taken.toFixed(1), hp: +(e.hp / e.maxHp).toFixed(2), phase: S.phase, used, hit, by: D.rec.by, out: out.outside, tr: tr.join(" ") };
    D.mode = null; D.e = null;
    return JSON.stringify(res);
  })()`;
  // 사진 모드 (SHOT=폴더): 화면을 그리며 dodge 봇 한 판 — 들어감 · 공격마다 처음 나올 때 · 단계 전환 · 무릎 · 죽음
  if (process.env.SHOT) {
    fs.mkdirSync(process.env.SHOT, { recursive: true });
    const snap = async (nm) => { const r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${process.env.SHOT}/${zid}_${nm}.png`, Buffer.from(r.result.data, "base64")); console.log("shot", nm); };
    const prep = fightSrc("dodge", 0).replace("for (; k < 0 * 60", "for (; k < 0");
    await ev(`window.__shotPrep = 1`);
    console.log("prep", (await ev(prep.replace("for (; i < 900 && sc._br?.mode !== \"fight\"; i++) step();", "for (; i < 40 && !sc._br?.boss; i++) step();"))).slice(0, 80));
    const RSTEP = (n) => `(() => { const sc = window.__run, p = sc.player, D = window.__duel, G = window.__game; for (let i = 0; i < ${n}; i++) { D.tm += 1000 / 60; G.loop.step(D.tm); if (p.hp < p.maxHp) p.hp = p.maxHp; p.dead && (p.dead = !1); } const S = sc._br, e = S?.boss; if (e && !D.e && S.mode === "fight") (D.e = e), (D.mode = "dodge"); return JSON.stringify({ mode: S?.mode, ph: S?.phase, an: e?.fz?.anim?.name, st: e?.fz?.mem.stuck ? 1 : 0, dead: e ? e.dead : 1 }); })()`;
    const seen = new Set(), dull = /^(idle|move|fly|glide|hurt|run)$/;
    let last = "";
    for (let k = 0; k < 60 * 200 / 6 && seen.size < 16; k++) {
      const st = JSON.parse(await ev(RSTEP(6)));
      const tag = st.mode === "intro" ? "a_intro" : st.mode === "trans" ? "p" + st.ph + "_trans" : st.mode === "dying" || st.mode === "slow" ? "z_death" : st.st ? "stuck" : st.an && !dull.test(st.an) ? "atk_" + st.an + (st.ph ? "_p" + st.ph : "") : "";
      if (tag && !seen.has(tag) && tag !== last) { seen.add(tag); await ev(RSTEP(st.mode === "intro" ? 50 : /W$|_trans/.test(tag) ? 18 : 4)); await snap(tag); }
      last = tag;
      if (st.mode === "done" || (st.dead && st.mode !== "dying" && st.mode !== "slow")) break;
    }
    await ev("window.__duel.mode = null, 1");
    throw new Error("사진 끝");
  }
  const modes = modeArg === "both" ? ["dodge", "mash"] : [modeArg];
  const out = {};
  for (const mode of modes) {
    const R = [];
    for (let k = 0; k < Number(nArg); k++) {
      const r = await ev(fightSrc(mode, Number(secArg)));
      if (typeof r !== "string" || !r.startsWith("{")) { console.log("fail", r); break; }
      const o = JSON.parse(r);
      R.push(o);
      process.env.LOG && console.log(o.log.join(" | ")); process.env.V && console.log(mode, k, o.won ? "승" : "패", o.sec, "초 피해", o.taken, "보스", o.hp, o.tr ? "\n" + o.tr : "");
    }
    const use = {}, hit = {};
    for (const r of R) { for (const u of r.used) use[u] = (use[u] ?? 0) + 1; for (const u of r.hit) hit[u] = (hit[u] ?? 0) + 1; }
    const per = Object.fromEntries(Object.keys(use).map((u) => [u, { n: use[u], dodged: +(100 - ((hit[u] ?? 0) / use[u]) * 100).toFixed(1) }]));
    const s = {
      n: R.length, win: +((R.filter((r) => r.won).length / Math.max(1, R.length)) * 100).toFixed(0),
      bossLeft: +avg(R.map((r) => r.hpLeft)).toFixed(2),
      sec: [+avg(R.filter((r) => r.won).map((r) => r.sec)).toFixed(1), pct(R.map((r) => r.sec), 0.1), pct(R.map((r) => r.sec), 0.9)],
      taken: [+avg(R.map((r) => r.taken)).toFixed(1), +pct(R.map((r) => r.taken), 0.1).toFixed(1), +pct(R.map((r) => r.taken), 0.9).toFixed(1)],
      per, out: R.reduce((a, r) => a + r.out, 0),
      by: Object.fromEntries(Object.entries(R.reduce((o, r) => { for (const [k0, v] of Object.entries(r.by ?? {})) { const k = k0.replace(/@[-0-9]+,?[-0-9]*/, ""); o[k] = (o[k] ?? 0) + v / R.length; } return o; }, {})).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => [k, +v.toFixed(1)])),
    };
    out[mode] = s;
    console.log(mode, JSON.stringify(s));
  }
  process.env.OUT && fs.writeFileSync(process.env.OUT, JSON.stringify({ zid, ...out }, null, 1));
} catch (err) {
  console.log("FAIL", String(err?.stack ?? err).slice(0, 600));
} finally {
  await ev("window.__game?.loop.wake(), 1").catch(() => {});
  console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 15) }));
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/` + created.id).catch(() => {});
  process.exit(0);
}
