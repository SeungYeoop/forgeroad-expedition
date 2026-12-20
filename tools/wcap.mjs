// 무기 동작 캡처 (id = F-LG-01이면 전설): 테스트 모드에서 무기를 쥐고 공격 · 특수를 걸어 게임을 한 장씩 밟으며 주인공 둘레를 찍어 한 장 시트로
//   node tools/wcap.mjs <폴더> <아이템 id 또는 a+b(융합)> [동작=atk4,sp] [장 간격 ms=33] [배율=3] [방향=1|-1]
//   동작: atkN = 좌클릭 N번(콤보) · sp = 우클릭 특수 · sk = 기술 칸 단축키(융합 기술 S01+S03 같은 id) · hold = 우클릭 누르고 0.8초 · wait = 0.4초
//   결과: <폴더>/<이름>.png (한 줄 COLS장 = 12) · 오류는 콘솔 · 환경 FOE=몬스터id FOEN=수: 앞에 적을 세워 두고 찍기
//   CW · CH: 찍는 칸 크기(게임 픽셀)
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const [out, id, acts = "atk4,sp", stepMs = "33", scale = "3", face = "1"] = process.argv.slice(2);
fs.mkdirSync(out + "/f", { recursive: true });
const URL = process.env.TEST_URL || "http://localhost:5173/";
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(URL), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let mid = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => {
  const d = JSON.parse(e.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.consoleAPICalled" && d.params.type === "warning") errors.push("warn " + d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 600));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 900));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++mid; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 600) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const M = (type, x, y, button = "left") => send("Input.dispatchMouseEvent", { type, x, y, button, buttons: type === "mouseReleased" ? 0 : button === "left" ? 1 : 2, clickCount: 1 });
const name = id.replace(/[^A-Za-z0-9+]/g, "_") + (face === "-1" ? "_L" : "");
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(300);
  await sleep(6000);
  await ev(`window.__game.scene.getScene("Title").menu.find((x) => x.label === "테스트 모드").act()`);
  let ok = 0;
  for (let i = 0; i < 600; i++) { await sleep(300); if ((ok = await ev("!!document.querySelector('.tm') && window.__run && !window.__run.frLoad"))) break; }
  ok || console.log("LOAD TIMEOUT");
  await sleep(1500);
  // 여러 무기를 한 탭에서 차례로: id = "W08,W09:L,W01+W09" (:L = 왼쪽을 보고)
  for (const spec of id.split(",")) {
  const [ID, side] = spec.split(":"), FACE = side === "L" ? -1 : Number(face), NAME = ID.replace(/[^A-Za-z0-9+]/g, "_") + (FACE < 0 ? "_L" : "");
  const eq = await ev(`(async () => {
    const TM = await import("/src/forge/glue/testmode.js"), IT = await import("/src/forge/items.js");
    const ids = ${JSON.stringify(ID)}.split("+");
    let it = ids[0].startsWith("F-LG") ? IT.fuseLegend(IT.LEGENDS.find((r) => r.id === ids[0]).mats.map((m) => IT.makeBase(m, 1))).item : IT.makeBase(ids[0], 1);
    if (ids[1]) { const r = IT.fuse1(it, IT.makeBase(ids[1], 1)); if (!r.item) return "fuse err " + r.err; it = r.item; }
    TM.API.give(it, true);
    // 적 세워 두기 (FOE=id · FOEN=마리 수): 걸기 · 잡기 특수가 보이게. 체력 30배 · 가만히
    TM.API.clearAll?.();
    if (${JSON.stringify(process.env.FOE || "")}) { TM.T.hp = 30; TM.API.spawn(${JSON.stringify(process.env.FOE || "")}, ${Number(process.env.FOEN || 1)}); }
    const E = window.__run.fr.equip;
    return it.name + (it.kind === "skill" ? (E.s1 === it ? " @KeyQ" : " @KeyE") : "");
  })()`);
  console.log("equip", eq);
  await sleep(1200);
  // 주인공 화면 자리 (캔버스 1280×720 = 640×360 ×2)
  const loc = async () => JSON.parse(await ev(`(() => { const sc = window.__run, p = sc.player, c = sc.cameras.main, r = window.__game.canvas.getBoundingClientRect(), k = r.width / 640; return JSON.stringify([r.x + (p.cx - c.worldView.x) * k, r.y + (p.body.y - 20 - c.worldView.y) * k, k]); })()`));
  // 게임을 멈추고 손으로 밟는다
  await ev(`(() => { const G = window.__game; G.loop.sleep(); window.__T = performance.now(); window.__step = (ms) => { window.__T += ms; G.step(window.__T, ms); }; })()`);
  await ev(`window.__step(16)`);
  let [px, py, k] = await loc();
  const aimX = px + FACE * 160, aimY = py;
  await M("mouseMoved", aimX, aimY);
  for (let i = 0; i < 4; i++) await ev(`window.__step(16)`);
  const W = Number(process.env.CW || 100) * k, H = Number(process.env.CH || 70) * k;
  let n = 0;
  const shot = async () => {
    const s = await send("Page.captureScreenshot", { format: "png", clip: { x: px - W / 2, y: py - H * 0.62, width: W, height: H, scale: 1 } });
    fs.writeFileSync(`${out}/f/${String(n++).padStart(3, "0")}.png`, Buffer.from(s.result.data, "base64"));
  };
  const run = async (ms) => { for (let t = 0; t < ms; t += Number(stepMs)) { await ev(`window.__step(${Number(stepMs)})`); await sleep(20); await shot(); } };
  for (const a of acts.split(",")) {
    if (a.startsWith("atk")) {
      const N = Number(a.slice(3) || 1);
      for (let i = 0; i < N; i++) { await M("mousePressed", aimX, aimY); await ev(`window.__step(16)`); await M("mouseReleased", aimX, aimY); await run(i === N - 1 ? 900 : Number(process.env.GAP || 260)); }
    } else if (a === "sp") { await M("mousePressed", aimX, aimY, "right"); await ev(`window.__step(16)`); await M("mouseReleased", aimX, aimY, "right"); await run(1400); }
    else if (a === "hold") { await M("mousePressed", aimX, aimY, "right"); await run(800); await M("mouseReleased", aimX, aimY, "right"); await run(1000); }
    else if (a.startsWith("hold") && a !== "hold") { await M("mousePressed", aimX, aimY); await run(Number(a.slice(4))); await M("mouseReleased", aimX, aimY); await run(500); }
    else if (a === "wait") await run(400);
    else if (a === "sk") {
      // 융합 기술 쓰기 (기술 칸 단축키)
      const code = String(eq).includes("@KeyE") ? "KeyE" : "KeyQ", key = code.slice(3).toLowerCase(), vk = key.toUpperCase().charCodeAt(0);
      await send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
      await ev(`window.__step(16)`);
      await send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
      await run(1800);
    }
    else if (a === "bake") { for (let i = 0; i < 90; i++) await ev(`window.__step(16)`); }
    [px, py, k] = await loc();
  }
  await ev(`window.__game.loop.wake()`);
  // 한 장 시트로 (python PIL)
  execFileSync("python", ["-c", `
import sys,glob
from PIL import Image
fs=sorted(glob.glob(sys.argv[1]+'/f/*.png'));s=float(sys.argv[3])/2
ims=[Image.open(f) for f in fs];w,h=ims[0].size;w2,h2=int(w*s),int(h*s);C=int(sys.argv[4]);R=(len(ims)+C-1)//C
S=Image.new('RGB',(C*w2,R*h2),(20,20,24))
for i,im in enumerate(ims): S.paste(im.resize((w2,h2),Image.NEAREST),((i%C)*w2,(i//C)*h2))
S.save(sys.argv[2])
`, out, `${out}/${NAME}.png`, scale, process.env.COLS || "12"]);
  for (const f of fs.readdirSync(out + "/f")) fs.unlinkSync(`${out}/f/${f}`);
  console.log("frames", n, "→", `${out}/${NAME}.png`);
  await ev(`window.__game.loop.wake()`);
  await sleep(800);
  }
} finally {
  errors.length && console.log("ERRORS", [...new Set(errors)].slice(0, 12));
  await send("Target.closeTarget", { targetId: created.id }).catch(() => {});
  process.exit(0);
}
