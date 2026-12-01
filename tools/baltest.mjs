// 밸런스 실게임 검사: 몬스터 체력·공격이 balance.js 값과 같은지, 처치·상자·보스가 오류 없이 도는지 (개발 서버 5173 · 크롬 9333)
//   node tools/baltest.mjs [구역…]
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 500) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Runtime.enable"); await send("Page.bringToFront");
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(8000);
await ev('window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud())")) break; }
await sleep(4000);
console.log(await ev(`(() => { const s = window.__run, o = {}; for (const e of s.enemies) (o[e.def.id + (e.isElite ? "*" + e.traits.length : "")] = [e.maxHp, +e.atk.toFixed(1), e.baseDef, e.opts.layer]); return JSON.stringify({ zone: s.currentRegion().name, dist: s.dist|0, diff: s.diffCache, n: s.enemies.length, o }); })()`));
console.log("chest", await ev(`(async () => { const m = await import("/src/forge/glue.js"); const s = window.__run; const t0 = m._rollChest; if (!t0) return "no"; const out = []; for (let t = 0; t < 4; t++) { let v = 0, g = 0; for (let i = 0; i < 200; i++) for (const it of t0(s, t)) { if (it.kind === "loot") v += m._lootValue(it); else g++; } out.push(t + ": " + Math.round(v / 200) + "G 그 밖 " + (g / 200).toFixed(2)); } return out.join(" | "); })()`));
console.log("world", await ev("JSON.stringify([!!window.__run.world, window.__run.dying, window.__run.cleaned, window.__run.player.hp])"));
console.log(await ev(`(async () => { const m = await import("/src/forge/glue.js"); const s = window.__run; s.player.hurt = () => {}; const out = [];
  for (const k of ["gm_slime","gm_wolf","gm_boar"]) for (const tr of [[],["frenzy"]]) { const e = s.spawnEnemy(k, s.player.cx + 40, s.player.body.y - 2, { traits: tr }); if (!e) { out.push(k + " x"); continue; } const x0 = s.build.xp, l0 = s.build.level, f0 = JSON.stringify(m._save ? 0 : 0); const hp = e.maxHp, sw = s.player.stats.atk; const d = s.hitTarget(e, { dmg: 10, element: "phys", knock: 0, dir: 1, source: "weapon", noCrit: 1 }); out.push([k, tr.length, "hp" + hp, "10→" + d, "xp" + m.foeXp(s, e).toFixed(1)].join(" ")); s.hitTarget(e, { dmg: 1e6, element: "phys", knock: 0, dir: 1, source: "weapon" }); }
  return out.join(" | ") + " lv" + s.build.level; })()`));
console.log("dropGold", await ev(`(() => { const s = window.__run; s.dropGold(s.player.cx, s.player.body.y - 10, 533); return s.diffCache.goldMult; })()`));
await sleep(3000);
console.log("pickups", await ev(`window.__run.fr.pickups.map(k => (k.item?.name ?? "stone")).join(",")`));
console.log("boss/elite", await ev(`(() => { const s = window.__run; const e = s.spawnEnemy("gm_ogre", s.player.cx + 60, s.player.body.y - 2, { traits: ["armored"] }); return e ? [e.maxHp, e.atk, e.baseDef].join() : "준비 전"; })()`));
await sleep(2000);
console.log("errors", errors.length, errors.slice(0, 5).join("\n"));
await send("Page.close"); process.exit(0);
