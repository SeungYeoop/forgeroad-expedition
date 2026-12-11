// 배포된 빌드(또는 vite preview)에서 새 저장 → 타이틀 → 거점 → 탐험까지 들어가 오류가 없는지 본다
//   node tools/guard/live.mjs [주소]   기본: https://forgeroad-expedition.vercel.app/   (디버깅 크롬 9333 필요)
//   새 탭은 저장이 비어 있지 않을 수 있어 시작 전에 그 사이트의 localStorage를 지운다
import { openTab, KEYS } from "./cdp.mjs";

const url = process.argv[2] ?? "https://forgeroad-expedition.vercel.app/";
const T = await openTab({ url });
const t0 = Date.now();
const step = async (name, expr, ms = 60000) => {
  T.stage = name;
  const ok = await T.until(expr, ms, 500);
  console.log(`${ok ? "✓" : "✗"} ${name} ${((Date.now() - t0) / 1000).toFixed(1)}초`);
  return ok;
};
let ok = await step("타이틀", "window.__game && window.__game.scene.isActive('Title')", 90000);
if (ok) {
  // 새 저장 (2026-12-11): 저장소를 밖에서 지우면 떠나는 페이지가 메모리 속 저장을 다시 써 버린다(탭을 닫아도 같았다)
  //   → 페이지 안에서 게임의 초기화(save.reset)로 새 저장을 만들고 타이틀만 다시 띄운다
  await T.ev("window.__save.reset(), localStorage.removeItem('forgeroad_save_backup'), window.__game.scene.getScene('Title').scene.restart()");
  await T.sleep(1500);
  ok = await step("타이틀(새 저장)", "window.__game && window.__game.scene.isActive('Title') && !window.__save.data.fr?.snap", 90000);
}
if (ok) {
  await T.sleep(1500);
  await T.key(...KEYS.Enter);
  ok = await step("거점", "window.__game.scene.isActive('Hub') && window.__hub && window.__hub.player");
}
if (ok) {
  await T.sleep(3000);
  await T.ev("window.__hub.startRun()");
  ok = await step("탐험", "window.__run && window.__run.player && !window.__run.frLoad && window.__run.world && window.__run.hud && window.__run.hud()", 120000);
}
if (ok) await T.sleep(4000);
console.log(`오류 ${T.errors.length} · 경고 ${T.warns.length} · 네트워크 실패 ${T.net.length}`);
for (const e of [...T.errors, ...T.net].slice(0, 8)) console.log("  " + String(typeof e === "string" ? e : JSON.stringify(e)).slice(0, 200));
await T.close();
process.exit(ok && !T.errors.length && !T.net.length ? 0 : 1);
