// 소리 4단계 확인: 보스 24의 울부짖음 · 목소리 · 단계 전환 · 죽음이 녹음으로 나는가 (보스 방 없이 소리 길만)
const url = "http://localhost:5173/";
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (ev) => { const d = JSON.parse(ev.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.exceptionDetails ? "ERR " + r.result.exceptionDetails.exception?.description?.slice(0, 400) : r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await send("Runtime.enable");
  for (let i = 0; i < 160 && !(await ev("!!window.__audio && !!window.__game")); i++) await sleep(500);
  await sleep(2000);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 10, y: 10, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 10, y: 10, button: "left", clickCount: 1 });
  await ev("window.__audio.resume(), 1");
  await ev(`(async () => { const E = window.__audio; for (let i = 0; i < 80 && !(E.samp?.groups?.get('boss')); i++) await new Promise((r) => setTimeout(r, 250)); await E.samp.groups.get('boss'); return 1; })()`);
  console.log(await ev(`(async () => { const E = window.__audio, S = window.__FG.SND; const log = []; const sp = E.samp.play.bind(E.samp);
    E.samp.play = function (n, ...a) { const r = sp(n, ...a); log.push(n + (r ? '' : '!')); return r; };
    const ids = "gb_harr gb_eik gb_grim gb_maw gb_os gb_miko gb_eda gb_queen gb_lumen gb_aran gb_siana gb_irsa gb_nok gb_mord gb_sair gb_fen gb_zahar gb_bog gb_balta gb_ire gb_rod gb_amor gb_orn gb_volg".split(" ");
    const out = [];
    for (const id of ids) { log.length = 0; const e = { def: { id }, isBoss: !0, cx: 0, body: { x: 0, y: 0, w: 80, h: 60 } };
      S.foe(e, "bossRoar", 1); S.tele(e, 0.8); S.foe(e, "gobGrunt", 0.6); e._vxT = 0; S.foeHurt(e); S.bossPhase(e); S.foeDie(e); E.samp.voices.forEach((v) => E.samp.kill(v, E.ctx.currentTime));
      out.push(id + ': ' + log.join(' ')); await new Promise((r) => setTimeout(r, 30)); }
    return out.join(' | '); })()`));
} catch (err) { console.log("FAIL", String(err?.stack ?? err).slice(0, 500)); }
finally { console.log("errors", errors.slice(0, 5)); await send("Page.close"); process.exit(0); }
