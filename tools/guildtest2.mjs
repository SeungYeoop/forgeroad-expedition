// 길드 5~8단계 검사: node tools/guildtest2.mjs <ui|duel|dungeon|field> [인자]   (새 개발 서버 5173 · 크롬 9333)
import fs from "node:fs";
const [mode = "ui", arg = ""] = process.argv.slice(2), out = "shots/guild";
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(process.env.TEST_URL || "http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => { const d = JSON.parse(ev.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 500)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const G = (body) => ev(`(async () => { const m = await import("/src/forge/glue.js"); const g = m._guild(), GU = m._GU; ${body} })()`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(s.result.data, "base64")); };
const waitRun = async () => { for (let i = 0; i < 90; i++) { await sleep(1000); if (await ev('(() => { const s = window.__run; return !!(s && s.player && !s.frLoad && s.world && s.player.body.y > 0); })()')) return; } };
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(1500);
  await ev("localStorage.clear(), location.reload()");
  await sleep(3000);
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(4000);
  await G(`g.reg = 1; g.first = 1; m._giveGold(5000); window.__game.scene.stop("Title"); window.__game.scene.start("Hub", { hall: 1 });`);
  await sleep(4000);
  if (mode === "ui") {
    for (const [x, n] of [[2080, "h_map"], [160, "h_yard"], [1208, "h_wall"]]) { await ev(`(() => { const h = window.__hub; h.player.body.x = ${x}; h.cameras.main.centerOn(${x}, 180); })()`); await sleep(1500); await shot(n); }
    await G(`g.rank = 3; g.fame = 1500; g.perks = [0, 1, 0]; g.st = { fist: 80 }; g.fallen = [{ name: "오둔", rank: 2 }, { name: "리프", rank: 1 }]; for (let i = 0; i < 3; i++) GU.openDungeon(g); g.flood = { g0_1: 2 }; g.pack = { zid: "g1_0", zname: "그래스메어", items: ["W01"], left: 2 }; const s = m._save(); s.seen = { g1_0: 1, g0_m1: 1, g0_1: 1, gm1_0: 1 }; return g.dg.length;`).then((r) => console.log("dg", r));
    for (const [fn, n] of [["openGuildTavern", "w_tavern"], ["openGuildMap", "w_map"], ["openGuildYard", "w_yard"], ["openGuildPlates", "w_plates"]]) {
      console.log(n, await G(`const h = window.__hub; h.panelOpen?.close?.(); h.panelOpen = m.${fn}(h, () => (h.panelOpen = null)); return 1;`));
      await sleep(2600);
      await shot(n);
    }
    // 두루마리 고를 차례 → 배우기
    await G(`const h = window.__hub; h.panelOpen.close(); g.duelWon = 3; h.panelOpen = m.openGuildYard(h, () => (h.panelOpen = null));`);
    await sleep(1800);
    await shot("w_yard_pick");
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: (30 + 418) * 2, y: (18 + 110) * 2, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: (30 + 418) * 2, y: (18 + 110) * 2, button: "left", clickCount: 1 });
    await sleep(3200); await shot("w_yard_rise"); await sleep(3000); await shot("w_yard_after");
    console.log("rise", await G("return g.rank + ' perks ' + g.perks.join();"));
    // 새 의뢰 종류 종이
    await G(`const h = window.__hub; h.panelOpen.close(); g.rank = 6; g.board = []; const KD = ["retrieve", "survey", "bounty", "outlaw", "named", "urgent", "bounty", "outlaw", "retrieve", "survey"]; KD.forEach((k, i) => { const q = k === "urgent" ? GU.makeUrgent(g, "g1_0") : GU.makeQuest(g, { kind: k, rank: 5 }); q && ((q.slot = i), g.board.push(q)); }); h.panelOpen = m.openGuildBoard(h, () => (h.panelOpen = null)); return g.board.map(q => q.kind).join();`).then((r) => console.log(r));
    await sleep(6000);
    await shot("w_board2");
    await G(`const W = window.__hub.panelOpen; W.sel = { id: g.board[2].id }; W.render();`); await sleep(600); await shot("w_bounty");
    await G(`const W = window.__hub.panelOpen; W.sel = { id: g.board[3].id }; W.render();`); await sleep(600); await shot("w_outlaw");
  }
  if (mode === "duel") {
    const ranks = arg ? [Number(arg)] : [0, 1, 2, 3, 4, 5];
    for (const r of ranks) {
      await G(`g.rank = ${r}; g.fame = 20000; g.duelWon = -1; g.duelCd = 0; const s = m._save(); s.owned = ["W01"]; s.equip.weapon = "W01"; s.bag = ["LT:pouch.s*2"]; const h = window.__hub; h.panelOpen?.close?.(); m.goDuel(h);`);
      await sleep(1500);
      await waitRun();
      await sleep(2500);
      console.log(r, "foe", await ev(`(() => { const s = window.__run; return JSON.stringify({ duel: !!s.frDuel, foe: s.frDuel?.foe?.def?.name, hp: s.frDuel?.foe?.hp, x: s.player.x, y: s.player.body.y, bag: s.fr.bag.length, z: s.frDuel?.foe?.body?.x }); })()`));
      await ev(`(() => { const s = window.__run, e = s.frDuel.foe; if (e) { s.player.body.x = e.body.x - 120; s.player.body.y = e.body.y - 2; } })()`);
      await sleep(2500);
      await shot(`duel${r}_a`);
      // 가만히 서서 8초: 시험관이 쓰는 동작을 모은다
      const acts = await ev(`(async () => { const s = window.__run, e = s.frDuel.foe, set = {}; let hp0 = s.player.hp; s.player.maxHp = 100000; s.player.hp = 100000; for (let i = 0; i < 160; i++) { await new Promise(r => setTimeout(r, 60)); const a = e.fz?.anim?.name; set[a] = (set[a] ?? 0) + 1; if (i === 70) window.__mid = 1; } return JSON.stringify({ set, took: 100000 - s.player.hp, ex: Math.round(e.cx), px: Math.round(s.player.cx) }); })()`);
      console.log(r, acts);
      await shot(`duel${r}_b`);
      if (r % 2 === 0) await ev(`(async () => { const s = window.__run, e = s.frDuel.foe; e.hp = 1; for (let k = 0; k < 30 && !e.dead; k++) { s.hitTarget(e, { dmg: 9999, source: "weapon", element: "phys", dir: 1 }); await new Promise(r => setTimeout(r, 150)); } })()`);
      else await ev(`(() => { const s = window.__run; s.player.hp = 3; s.player.iframes = 0; s.player.hurt({ dmg: 500, element: "phys", melee: true, dir: 1, knock: 1 }); })()`);
      await sleep(900);
      await shot(`duel${r}_c`);
      await sleep(6500);
      console.log(r, "after", await G(`const h = window.__hub; return JSON.stringify({ won: g.duelWon, cd: g.duelCd, hall: h.facilities?.[0]?.id, x: Math.round(h.player?.x ?? -1), bag: m._save().bag, eq: m._save().equip.weapon, sorties: g.sorties, runs: JSON.parse(localStorage.forgeroad_save).runs });`));
    }
  }
  if (mode === "perks") {
    for (const b of [0, 1, 2]) {
      await G(`g.rank = 6; g.perks = [${b},${b},${b},${b},${b},${b}]; const s = m._save(); s.owned = ["W01"]; s.equip.weapon = "W01"; window.__hub.scene.start("Run");`);
      await sleep(1500); await waitRun(); await sleep(2500);
      console.log(b, await G(`const s = window.__run, p = s.player; const W = (t) => new Promise(r => setTimeout(r, t)); const e = s.enemies.find(e => !e.dead && m._GU.monster(e.def.id)); if (!e) return "no enemy"; e.maxHp = e.hp = 1e6; e.atk = 0; const hit = (o = {}) => { const h0 = e.hp; s.hitTarget(e, { dmg: 100, source: "weapon", element: "phys", dir: 1, noCrit: false, ...o }); return Math.round(h0 - e.hp); };
        const first = hit(); const seq = []; for (let i = 0; i < 12; i++) { seq.push(hit()); await W(60); }
        s.onPlayerDash(); const afterDash = hit(); p.hp = Math.round(p.maxHp * 0.3); const low = hit(); e.hp = e.maxHp * 0.2; const exec = hit(); e.hp = 1e6;
        if (e.fz) e.fz.teleT = 1; const wind = hit(); if (e.fz) e.fz.teleT = 0;
        m.dodgeHit && (p.dashFollowT = 0.1, p.dashCd = 1, p._pdLast = -9, m.dodgeHit(p, {})); const cdAfter = p.dashCd; s.timeScale = 1;
        p.hp = 5; p.iframes = 0; p.hurt({ dmg: 500, element: "phys", melee: true, dir: 1, knock: 1 }); await W(400); const lethal1 = [p.hp, p.dead]; p.iframes = 0; p.hurt({ dmg: 500, element: "phys", melee: true, dir: 1, knock: 1 }); await W(300); const lethal2 = [Math.round(p.hp), p.dead, s.fr.pk?.oathT];
        return JSON.stringify({ maxHp: p.maxHp, first, seq, afterDash, low, exec, wind, cdAfter, lethal1, lethal2, crit: p.stats.critDamage, set: m._PK.counts() });`));
      await sleep(1500);
      await ev('(() => { const s = window.__run; if (!s) return; s.cleanup(); s.scene.stop("Hud"); s.scene.start("Hub", { hall: 1 }); })()');
      await sleep(4500);
    }
  }
  if (mode === "dungeon") {
    for (const zid of (arg || "g1_0,g1_m1,g0_m1,gm1_0").split(",")) {
      await G(`g.rank = 5; g.dg = []; const d = GU.openDungeon(g, "${zid}"); d.sealed = 1; const s = m._save(); s.equip.weapon = "W01"; s.owned = ["W01"]; window.__hub?.scene?.start?.("Run");`);
      await sleep(1500); await waitRun(); await sleep(1500);
      await G(`m.travel(window.__run, "d_${zid}", "L");`); await sleep(1500); await waitRun(); await sleep(2500);
      await shot(`dg_${zid}_in`);
      console.log(zid, await G(`const s = window.__run; const P = m._ZG.planOf(m._ZN.BY_ID["d_${zid}"], { seed: s.world.gen.seed, Ft: 528, up: -1, down: -1 }); const L = P.roomTags.find(t => t.lair); return JSON.stringify({ zone: m.zoneNameOf(s), enemies: s.enemies.length, sealed: m._GF2.sealedIn(s), lair: [L.x0, L.y1] });`));
      // 주인 방으로
      await G(`const s = window.__run, z = m._ZN.BY_ID["d_${zid}"]; s.player.maxHp = 1e6; s.player.hp = 1e6; s.travelTo(z.c0 * 32 + Math.round(230 * 8 / 16), 1, 300, 4800);`);
      await sleep(3500);
      await shot(`dg_${zid}_lair`);
      console.log("lord", await G(`const s = window.__run, e = s.enemies.find(e => e.opts?.lair); if (!e) return "none " + s.enemies.map(e => e.def.id); const r = JSON.stringify({ name: e.def.name, hp: e.maxHp, atk: Math.round(e.atk), habits: e.opts.habits }); e.hp = 1; for (let k = 0; k < 30 && !e.dead; k++) { s.hitTarget(e, { dmg: 99999, source: "dot", element: "phys", dir: 1, noCrit: true }); await new Promise(r => setTimeout(r, 120)); } await new Promise(r => setTimeout(r, 1800)); return r + " dead " + e.dead + " open " + GU.dgOpen(g).length + " sealed " + m._GF2.sealedIn(s) + " picks " + s.fr.pickups.map(k => k.item?.name).join() + " chests " + s.evm.objs.filter(o => /상자/.test(o.prompt ?? "")).length;`));
      await shot(`dg_${zid}_win`);
      await G(`const s = window.__run; m.settleLoot(s, true); s.cleanup(); s.scene.stop("Hud"); s.scene.start("Hub", { hall: 1 });`);
      await sleep(3500);
    }
  }
  if (mode === "field") {
    await G(`g.rank = 5; g.mine = []; for (const k of ["retrieve", "survey", "bounty", "outlaw"]) { const q = GU.makeQuest(g, { kind: k, rank: 4, zid: "g1_0" }); q && g.mine.push(q); } g.pack = { zid: "g1_0", zname: "그래스메어", items: ["W02", "LT:pouch.s*3"], left: 2, spot: 0.3 }; g.rumor = [{ k: "chest", zid: "g1_0", spot: 0.6 }]; g.flood = { g1_0: 2 }; GU.placeBet(g, "kills"); const s = m._save(); s.equip.weapon = "W01"; s.owned = ["W01"]; m.setHubDest("R"); window.__hub.scene.start("Run"); return g.mine.map(q => q.kind + q.who).join();`).then((r) => console.log(r));
    await sleep(1500); await waitRun(); await sleep(2000);
    console.log("enemies near", await ev("window.__run.enemies.length"));
    // 조각을 차례로 돌며 놓인 것을 모은다
    const found = {};
    for (let c = 1; c < 16; c++) {
      await G(`const s = window.__run, z = m._ZN.BY_ID.g1_0; s.player.maxHp = 1e6; s.player.hp = 1e6; s.travelTo((z.c0 + ${c}) * 32 + 16, 1);`);
      await sleep(1600);
      const r = JSON.parse(await G(`const s = window.__run; return JSON.stringify({ objs: s.evm.objs.filter(o => ["쓰러진 모험가", "옛 비석", "내 짐"].includes(o.prompt)).map(o => [o.prompt, Math.round(o.x), Math.round(o.y)]), hunted: s.enemies.filter(e => e.opts?.hunted).map(e => [e.def.name, Math.round(e.cx), Math.round(e.body.y), Math.round(e.maxHp), Math.round(e.atk)]), n: s.enemies.length });`));
      for (const o of r.objs) if (!found[o[0]]) {
        found[o[0]] = 1;
        await G(`const s = window.__run; s.player.body.x = ${o[1]} - 10; s.player.body.y = ${o[2]};`); await sleep(900); await shot(`f_${Object.keys(found).length}`);
        console.log(c, o, await G(`const s = window.__run, ob = s.evm.objs.find(q => q.prompt === "${o[0]}"); s.player.body.x = ob.x; s.player.body.y = ob.y; for (let k = 0; k < 140 && ob.prompt; k++) { s.player.body.x = ob.x; s.player.body.y = ob.y; s.player.iframes = 9; k % 20 === 0 && ob.interact(); await new Promise(r => setTimeout(r, 120)); } return "left prompt " + ob.prompt + " | " + g.mine.map(q => q.kind + q.have).join() + " pack " + JSON.stringify(g.pack) + " bag " + s.fr.bag.map(i => i.name);`));
      }
      for (const e of r.hunted) if (!found[e[0]]) {
        found[e[0]] = 1;
        await G(`const s = window.__run; s.player.body.x = ${e[1]} - 60; s.player.body.y = ${e[2]} - 4;`); await sleep(1500); await shot(`f_h${Object.keys(found).length}`);
        console.log(c, e, await G(`const s = window.__run, e = s.enemies.find(q => q.opts?.hunted && q.def.name === "${e[0]}"); if (!e) return "gone"; e.hp = 1; for (let k = 0; k < 30 && !e.dead; k++) { e.invulnerable = null; s.hitTarget(e, { dmg: 99999, source: "dot", element: "phys", dir: 1, noCrit: true }); await new Promise(r => setTimeout(r, 120)); } return "dead " + e.dead + " " + g.mine.map(q => q.kind + q.have).join();`));
      }
    }
    console.log("found", Object.keys(found).join(), "bet", await G("return JSON.stringify(g.bet)"));
    console.log("die", await G(`const s = window.__run; m.settleLoot(s, false); return JSON.stringify({ pack: g.pack, bet: g.bet, dg: g.dg.length, flood: g.flood, sorties: g.sorties, log: g.log.slice(0, 4).map(l => l.s) });`));
  }
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
