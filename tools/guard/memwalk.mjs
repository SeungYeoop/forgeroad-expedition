// 메모리 새는지 보기: 탐험에서 구역을 여러 번 오가며, 매번 가비지 수거 뒤 JS 힙 · 텍스처 수를 잰다
//   node tools/guard/memwalk.mjs [횟수=8] [주소=http://localhost:5173/]   (dev 서버 + 디버깅 크롬 9333)
//   계속 오르기만 하면 새는 것 · 오르다 평평해지면 캐시
import { openTab, KEYS } from "./cdp.mjs";

const N = +(process.argv[2] ?? 8), url = process.argv[3] ?? "http://localhost:5173/";
const T = await openTab({ url });
await T.until("window.__game && window.__game.scene.isActive('Title')", 90000, 500);
await T.ev("localStorage.clear(), location.reload()");
await T.until("window.__game && window.__game.scene.isActive('Title')", 90000, 500);
await T.sleep(6000);
const inHubOrRun = "!!((window.__hub && window.__hub.player && window.__game.scene.isActive('Hub')) || window.__run)";
for (let i = 0; i < 5 && !(await T.ev(inHubOrRun)); i++) { await T.key(...KEYS.Enter); await T.until(inHubOrRun, 15000, 500); }
await T.sleep(3000);
await T.ev("window.__devUnlock = 1");
if (!(await T.ev("!!window.__run"))) await T.ev("window.__hub.startRun()");
const ready = "!!(window.__run && window.__run.player && !window.__run.frLoad && !window.__run.zoneBusy && window.__run.world && window.__run.hud && window.__run.hud())";
await T.until(ready, 120000, 500);
await T.sleep(3000);
const zones = ["g1_1", "g1_0", "g1_m1", "g1_0"];
const measure = async (label) => {
  await T.send("HeapProfiler.collectGarbage");
  await T.sleep(800);
  await T.send("HeapProfiler.collectGarbage");
  const m = await T.ev("({ heap: Math.round(performance.memory.usedJSHeapSize / 1048576), tex: Object.keys(window.__game.textures.list).length, objs: window.__run.children.list.length, zone: window.__FG.zoneNameOf(window.__run) })");
  console.log(label.padEnd(10), `힙 ${m.heap}MB · 텍스처 ${m.tex} · 장면 물체 ${m.objs} · ${m.zone}`);
};
await measure("시작");
for (let i = 0; i < N; i++) {
  const zid = zones[i % zones.length];
  await T.ev(`(() => { const s = window.__run; s.player.hurt = () => {}; s.fr && s.fr.afx && (s.fr.afx.oxy = 1e9); window.__FG.travel(s, "${zid}"); })()`);
  await T.sleep(1500);
  if (!(await T.until(ready, 130000, 1000))) { console.log("로딩 안 끝남"); break; }
  await T.sleep(4000);
  await measure(`${i + 1}. ${zid}`);
}
console.log(`오류 ${T.errors.length}`);
for (const e of T.errors.slice(0, 5)) console.log("  " + String(e).slice(0, 200));
await T.close();
