// 이펙트 훑어보기: 아이템 여러 개를 차례로 들고 우클릭 특수 · 기술을 써서 장면을 한 줄씩 모은 시트와 오류 목록을 만든다
//   node tools/fxall.mjs <폴더> <목록 = W01+W02,S01+S03,F-LG-01,… 또는 ww · lg> [동작 = sp|atk|auto]   · 환경 TABS=3(동시에 여는 탭) · N=9(장) · MS=110(장 간격)
//   W01@9처럼 뒤에 @티어를 붙이면 그 티어로
//   lg = 전설 32종은 시전 문양(legendfx cast)을 바로 띄운다
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const [out, pick, act0 = "auto"] = process.argv.slice(2), URL = process.env.TEST_URL || "http://localhost:5173/", N = +(process.env.N ?? 9), MS = +(process.env.MS ?? 110), CW = 220, CH = 118;
fs.mkdirSync(out + "/f", { recursive: true });
const WS_ = ["W01", "W02", "W03", "W04", "W05", "W06", "W07", "W08", "W09", "W10", "W11", "W12", "W13", "W14", "W15", "W16", "B01", "B10"];
const list = pick === "ww" ? WS_.flatMap((a, i) => WS_.slice(i + 1).map((b) => `${a}+${b}`)) : pick === "lg" ? Array.from({ length: 32 }, (_, i) => `F-LG-${String(i + 1).padStart(2, "0")}`) : pick.split(",");
const todo = list.map((id, i) => [i, id]), bad = [];
async function tab(no) {
  const t = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(URL), { method: "PUT" })).json(), ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let mid = 0, cur = "load";
  const pend = new Map();
  ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.consoleAPICalled" && ["warning", "error"].includes(d.params.type)) { const m = d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300); /GL Driver|willReadFrequently|AudioContext|GPU stall/.test(m) || bad.push(`${cur}: ${m}`); } else if (d.method === "Runtime.exceptionThrown") bad.push(`${cur}: ${d.params.exceptionDetails.exception?.description?.slice(0, 500)}`); };
  ws.onclose = () => { bad.push(`${cur}: 탭이 끊김`); for (const f of pend.values()) f({}); pend.clear(); };
  const send = (m, p = {}) => new Promise((r) => { const k = ++mid; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
  const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
  const until = async (e, n = 400) => { for (let i = 0; i < n && ws.readyState === 1; i++) { if (await ev(e)) return !0; await new Promise((r) => setTimeout(r, 200)); } bad.push(`${cur}: 기다리다 끝남 ${e.slice(0, 60)}`); return !1; };
  await send("Runtime.enable"), await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }), await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await until(`!!window.__game?.scene?.getScene("Title")?.menu?.find?.((x) => x.label === "테스트 모드")`);
  await ev(`window.__game.scene.getScene("Title").menu.find((x) => x.label === "테스트 모드").act()`);
  await until("!!document.querySelector('.tm') && window.__run && !window.__run.frLoad");
  await ev(`(async () => { window.__TM = await import("/src/forge/glue/testmode.js"); window.__IT = await import("/src/forge/items.js"); window.__LF = await import("/src/forge/legendfx.js"); window.__FXP = await import("/src/forge/fxp.js"); window.__FZ = await import("/src/forge/fusion/run.js"); window.__CAST = await import("/src/forge/glue/cast.js"); window.__VF = await import("/src/forge/vfx.js"); const G = window.__game; G.loop.sleep(); window.__T = performance.now(); window.__step = (ms) => { for (let t = 0; t < ms; t += 22) { window.__T += 22; G.step(window.__T, 22); } }; })()`);
  await until(`(window.__step(44), ["core", "fuse", "fire", "light", "phys"].every((p) => window.__FXP.ready(p)))`);
  const M = (type, x, y, button) => send("Input.dispatchMouseEvent", { type, x, y, button, buttons: type === "mouseReleased" ? 0 : button === "left" ? 1 : 2, clickCount: 1 });
  for (let j; ws.readyState === 1 && (j = todo.shift()); ) {
    const [i, id] = j; cur = id;
    const eq = await ev(`(async () => { const TM = window.__TM, IT = window.__IT, [id0, gr] = ${JSON.stringify(id)}.split("@"), ids = id0.split("+"); let it = ids[0].startsWith("F-LG") ? IT.fuseLegend(IT.LEGENDS.find((r) => r.id === ids[0]).mats.map((m) => IT.makeBase(m, 1))).item : IT.makeBase(ids[0], 1); if (ids[1]) { const r = IT.fuse1(it, IT.makeBase(ids[1], 1)); if (!r.item) return "ERR fuse " + r.err; it = r.item; } gr && (it = IT.withGrade(it, +gr) ?? it); const p = window.__run.player; TM.API.clearAll?.(); window.__run.fr.mana = 1e6; TM.API.give(it, true); TM.T.hp = 30; TM.API.spawn("gm_goblin", 2); window.__it = it; return it.name + "|" + it.kind + "|" + (window.__run.fr.equip.s1 === it ? "Q" : "E"); })()`);
    if (String(eq).startsWith("ERR")) { bad.push(`${id}: ${eq}`); continue; }
    const [, kind] = eq.split("|");
    await ev("window.__step(330)");
    const [x, y] = JSON.parse(await ev(`(() => { const sc = window.__run, p = sc.player, c = sc.cameras.main, r = window.__game.canvas.getBoundingClientRect(), k = r.width / 640; return JSON.stringify([r.x + (p.cx - c.worldView.x) * k, r.y + (p.body.y - 20 - c.worldView.y) * k]); })()`));
    await M("mouseMoved", x + 150, y), await ev("window.__step(44)");
    const act = act0 !== "auto" ? act0 : id.startsWith("F-LG") ? "lg" : kind === "weapon" ? "sp" : kind === "armor" ? "hurt" : "sk";
    if (act === "lg") { await until(`(window.__step(22), window.__FXP.need(window.__run, "lg_${id.slice(5, 7)}"))`, 60); await ev(`window.__LF.cast(window.__run, window.__it, { impact: (x, y) => window.__VF.impact(window.__run, window.__it.el, x, y, 1.6) })`); }
    else if (act === "sk") await ev(`(() => { const sc = window.__run, p = sc.player; p.facing = 1; window.__CAST.castBody(sc, window.__it, { mult: 1, el: window.__it.el, ang: 0, aimX: p.cx + 75, aimY: p.cy }); })()`);
    else if (act === "hurt") await ev(`(() => { const sc = window.__run, p = sc.player; p.iframes = 0; sc.fr.auraCd = 0; const e = sc.enemies[0]; sc.hurtPlayer({ dmg: 5, element: "phys", dir: -1, srcX: e.body.x, melee: !0, attacker: e, knock: 60 }); for (const ev of ["cast", "kill", "dashS", "dashE", "land", "jump"]) window.__FZ.fzArmor(sc, ev, { x0: p.cx - 40, x: p.cx + 40, y: p.cy, t: e, dir: 1 }); window.__FZ.fzDash(sc); })()`);
    else { const b = act === "atk" ? "left" : "right"; await M("mousePressed", x + 150, y, b), await ev("window.__step(22)"), await M("mouseReleased", x + 150, y, b), await ev("window.__step(22)"); b === "right" && await ev(`(() => { const p = window.__run.player, W = p.weapons; if (!W.sp) { W.specialCd[W.id] = 0; window.__FG.wpnTier(p, () => W.startSpecial({ aimX: p.cx + 75, aimY: p.cy })); } })()`); }
    for (let n = 0; n < N; n++) {
      await ev(`window.__step(${MS})`);
      const s = await send("Page.captureScreenshot", { format: "png", clip: { x: Math.max(0, x - CW * 0.8), y: Math.max(0, y - CH * 1.3), width: CW * 2, height: CH * 2, scale: 1 } });
      s.result && fs.writeFileSync(`${out}/f/${String(i).padStart(3, "0")}_${n}.png`, Buffer.from(s.result.data, "base64"));
    }
    await ev("window.__step(900)");
  }
  ws.onclose = null;
  await send("Target.closeTarget", { targetId: t.id }).catch(() => {});
}
await Promise.all(Array.from({ length: Math.min(+(process.env.TABS ?? 3), list.length) }, (_, k) => tab(k).catch((e) => bad.push(`탭 ${k}: ${e.stack}`))));
fs.writeFileSync(`${out}/list.json`, JSON.stringify(list));
execFileSync("python", ["-c", `
import sys,glob,json,os
from PIL import Image,ImageDraw
o=sys.argv[1];L=json.load(open(o+'/list.json'));W,H=${CW},${CH};N=${N};R=12
for p in range(0,len(L),R):
    S=Image.new('RGB',(W*N,H*len(L[p:p+R])),(20,20,24));D=ImageDraw.Draw(S)
    for r,id in enumerate(L[p:p+R]):
        for n in range(N):
            f=o+'/f/%03d_%d.png'%(p+r,n)
            if os.path.exists(f): S.paste(Image.open(f).convert('RGB').resize((W,H),0),(n*W,r*H))
        D.text((3,r*H+2),id,(255,255,120))
    S.save(o+'/sheet%02d.png'%(p//R))
`, out]);
for (const f of fs.readdirSync(out + "/f")) fs.unlinkSync(`${out}/f/${f}`);
console.log(JSON.stringify({ n: list.length, bad: [...new Set(bad)].slice(0, 40) }, null, 1));
process.exit(0);
