// ④ 4-2 보스 흐름 시험   node --import ./tools/json-hook.mjs tools/bossflow.mjs <폴더> [구역] [몬스터]
//   대역 보스(window.__bossTest)로: 들어감 → 싸움(체력바·늦게 따라오는 몫) → 무릎 → 단계 전환 → 마지막 타 → 상자 → 문 열림 → 다시 들어가도 안 잠김
import fs from "node:fs";
import { ZONES } from "../src/forge/zones.js";
const out = process.argv[2] ?? "shots/s4_flow", zid = process.argv[3] ?? "g1_0", foe = process.argv[4] ?? "gm_ogre";
fs.mkdirSync(out, { recursive: true });
const c = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent("http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(c.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 300) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (expr, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(100); } return false; };
await send("Runtime.enable");
await send("Page.bringToFront");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
await sleep(8000);
await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
for (let i = 0; i < 200; i++) { await sleep(1000); if (await ev("!!(window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud())")) break; }
await sleep(2000);
const waitPaint = async () => { for (let i = 0; i < 30; i++) { await sleep(1000); if (i > 2 && (await ev("(() => { let p = 0; for (const ch of window.__run.world.loaded.values()) for (const B of ch.bands?.values() ?? []) B.rt && B.rt._frJob && p++; return p; })()")) === 0) break; } };
const shot = async (name) => { const sh = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${out}/${name}.png`, Buffer.from(sh.result.data, "base64")); };
const place = (x, y) => ev(`(() => { const s = window.__run, b = s.player.body; b.x = ${x}; b.y = ${y} - 2; b.vx = b.vy = 0; })()`);
const st = () => ev(`(() => { const s = window.__run, S = s._br, e = S?.boss; return JSON.stringify({ mode: S?.mode, phase: S?.phase, lock: !!s.bossLock, intro: !!s.bossIntro, ts: s.timeScale, hp: e ? +(e.hp / e.maxHp).toFixed(3) : null, maxHp: e?.maxHp, stun: e ? +(e.stunT ?? 0).toFixed(2) : null, brk: e?._brk?.kind ?? null, dead: e?.dead, hud: !!S?.hud, pIfr: +(s.player.iframes ?? 0).toFixed(2), done: s.fr?.bossDone ?? null, ids: s.run?.bossIds ?? null }); })()`);
const z = ZONES.find((q) => q.id === zid);
await ev(`(() => { const s = window.__run; s.player.hurt = () => {}; s.player.hp = s.player.maxHp; s.travelTo(${z.c0} * 32 + 90, 1, null, null); })()`);
await sleep(2500);
for (let i = 0; i < 160 && !(await ev("!window.__run.frLoad && !!window.__run.world")); i++) await sleep(1000);
const b = await ev(`(async () => { const s = window.__run, w = s.world, N = await import("/src/forge/natgen.js"), Z = await import("/src/forge/zones.js"), z = Z.ZONES.find((q) => q.id === "${zid}");
  const P = N.planOf(z, { seed: w.gen.seed, Ft: 528, up: Z.upChunk(z), down: Z.downChunk(z) }); const ox = w.lx(${z.c0} * 32);
  return P.boss ? { x0: P.boss.x0 + ox, x1: P.boss.x1 + ox, y: P.boss.y, a: P.boss.a + ox, yA: P.boss.yA } : null; })()`);
if (!b || typeof b === "string") { console.log("방 없음", b); process.exit(1); }
const log = [];
const step = async (name, ok) => { const s = await st(); log.push(`${ok ? "✓" : "✗"} ${name}  ${s}`); console.log(log.at(-1)); };
await place(b.a + 40, b.yA); await waitPaint(); await sleep(600);
await ev(`window.__bossTest = ${JSON.stringify(foe)}`);
// 1) 들어감
await place(b.x0 + 120, b.y);
await step("들어감 시작", await until("window.__run._br?.mode === 'intro'", 8000));
await sleep(500); await shot("1_intro");
await step("싸움으로", await until("window.__run._br?.mode === 'fight'", 20000));
await sleep(400); await shot("2_fight");
// 2) 버팀: 피해 13% → 무릎
await ev(`(() => { const e = window.__run._br.boss; e.hp -= e.maxHp * 0.13; })()`);
await step("무릎", await until("(window.__run._br?.boss?.stunT ?? 0) > 1.5", 4000));
await sleep(300); await shot("3_kneel");
// 3) 단계 전환: 60% 아래로
await sleep(2500);
await ev(`(() => { const e = window.__run._br.boss; e.hp = e.maxHp * 0.55; })()`);
await step("전환 1", await until("window.__run._br?.mode === 'trans' && window.__run._br.phase === 1", 4000));
await sleep(200); await shot("4_trans");
await step("전환 끝 → 싸움", await until("window.__run._br?.mode === 'fight'", 10000));
await ev(`(() => { const e = window.__run._br.boss; e.hp = e.maxHp * 0.25; })()`);
await step("전환 2", await until("window.__run._br?.mode === 'trans' && window.__run._br.phase === 2", 4000));
await until("window.__run._br?.mode === 'fight'", 10000);
await sleep(300); await shot("5_phase2");
// 4) 마지막 타
await ev(`(() => { const e = window.__run._br.boss; e.hp = 1; e.receive(50, null, { dir: 1, source: "weapon" }); })()`);
await step("마지막 타 (느려짐)", await until("window.__run._br?.mode === 'slow' && window.__run.timeScale < 0.5", 3000));
await shot("6_final");
await step("죽음 연출", await until("window.__run._br?.mode === 'dying' && window.__run.timeScale === 1", 6000));
await step("상자 · 문 열림", await until("window.__run._br?.mode === 'done' && !window.__run.bossLock", 30000));
await sleep(2500); await shot("7_chest");
const chest = await ev(`(() => { const s = window.__run; return s.evm.objs.filter((o) => o.prompt !== undefined && o.sprites?.[0]?.texture?.key?.startsWith("fr_chest")).length; })()`);
console.log("상자 수(장면 안)", chest);
// 5) 다시 들어가도 안 잠김
await place(b.x0 - 200, b.y); await sleep(1500);
await place(b.x0 + 150, b.y); await sleep(2500);
await step("다시 들어감: 안 잠김", !(await ev("!!window.__run.bossLock")));
const ok = log.every((l) => l.startsWith("✓"));
console.log(ok ? "흐름 통과" : "흐름 실패", "errors", errors.length, errors.slice(0, 3).join("\n"));
await send("Page.close"); process.exit(0);
