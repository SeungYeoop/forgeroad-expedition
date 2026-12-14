// 모바일 흉내 시험: 디버깅 크롬(9333)에 새 탭 → 휴대폰 가로 화면 · 터치 켬 → 단계 스크립트 실행 · 스크린샷
// 사용: node tools/mobile/mtest.mjs <단계.mjs> <스크린샷 폴더> [가로x세로] [주소]
//   단계 파일은 export default async (T) => { ... }  — T: ev(식) · shot(이름) · tap(x,y) · touch(type, [{x,y,id}]) · swipe · wait(ms) · vp
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";

const [stepsFile, outDir = "shots/mobile", size = "844x390", url = "http://localhost:5173/"] = process.argv.slice(2);
const [W, H] = size.split("x").map(Number);
fs.mkdirSync(outDir, { recursive: true });

const tgt = await (await fetch("http://127.0.0.1:9333/json/new?about:blank", { method: "PUT" })).json();
const ws = new WebSocket(tgt.webSocketDebuggerUrl);
let id = 0;
const pend = new Map();
const errs = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) (pend.get(d.id)(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description?.slice(0, 300) ?? d.params.exceptionDetails.text);
  else if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errs.push("[console.error] " + d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
  else if (d.method === "Runtime.consoleAPICalled" && process.env.LOG) console.log("[log]", d.params.args.map((a) => a.value).join(" "));
};
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Runtime.enable");
await send("Page.enable");
const DESK = !!process.env.DESK; // DESK=1: PC 흉내 (터치 없음)
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DESK ? 1 : 2, mobile: !DESK, screenOrientation: { type: W > H ? "landscapePrimary" : "portraitPrimary", angle: W > H ? 90 : 0 } });
DESK || (await send("Emulation.setTouchEmulationEnabled", { enabled: !0, maxTouchPoints: 5 }), await send("Emulation.setEmitTouchEventsForMouse", { enabled: !0, configuration: "mobile" }));
await send("Page.navigate", { url });

const T = {
  vp: { W, H },
  errs,
  wait: (ms) => new Promise((r) => setTimeout(r, ms)),
  async ev(expr) {
    const r = await send("Runtime.evaluate", { expression: `(async()=>{${expr}})()`, awaitPromise: !0, returnByValue: !0 });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? "eval error");
    return r.result?.result?.value;
  },
  async shot(name) {
    const s = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(outDir, name + ".png"), Buffer.from(s.result.data, "base64"));
  },
  touch: (type, pts) => send("Input.dispatchTouchEvent", { type, touchPoints: pts.map((p, i) => ({ x: p.x, y: p.y, id: p.id ?? i, radiusX: 4, radiusY: 4, force: 1 })) }),
  async tap(x, y, hold = 70) {
    await T.touch("touchStart", [{ x, y }]);
    await T.wait(hold);
    await T.touch("touchEnd", []);
  },
  async swipe(x0, y0, x1, y1, ms = 300, steps = 10) {
    await T.touch("touchStart", [{ x: x0, y: y0 }]);
    for (let i = 1; i <= steps; i++) (await T.wait(ms / steps), await T.touch("touchMove", [{ x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * i) / steps }]));
    await T.touch("touchEnd", []);
  },
  // 게임 좌표(640×360) → 화면 CSS 좌표
  async g2c(gx, gy) {
    return T.ev(`const r=window.__game.canvas.getBoundingClientRect(),V=window.__view;return {x:r.left+(${gx}+V.ox)*r.width/V.w,y:r.top+(${gy}+V.oy)*r.height/V.h};`);
  },
};

let code = 0;
try {
  const fn = (await import(pathToFileURL(path.resolve(stepsFile)).href)).default;
  await fn(T);
} catch (e) {
  console.log("단계 실패:", e.message);
  code = 1;
}
console.log(errs.length ? "오류 " + errs.length + "개:\n" + [...new Set(errs)].join("\n") : "오류 0");
ws.close();
await fetch("http://127.0.0.1:9333/json/close/" + tgt.id);
process.exit(code || (errs.length ? 1 : 0));
