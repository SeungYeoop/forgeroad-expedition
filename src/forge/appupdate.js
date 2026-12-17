// 새 배포 알아채기: version.json이 지금 빌드와 다르면 타이틀·한가한 거점에서 새로고침 (탐험 중에는 안 함)
/* global __BUILD_ID__ */
const TRIED = "forgeroad_update_tried";

export function installAppUpdate(game, { hubBusy }) {
  if (import.meta.env.DEV) return; // dev 서버는 Vite가 바로 반영한다
  let next = null, busy = !1;

  // 거점은 앱으로 막 돌아왔을 때만 (걷는 도중에 갑자기 새로고침되지 않게)
  const safe = (back) => {
    const S = game.scene, title = S.getScene("Title"), hub = S.getScene("Hub");
    if (S.isActive("Title")) return !title.started && !title.panelOpen && !title.wipeArmed;
    return back && S.isActive("Hub") && !hubBusy(hub);
  };
  const apply = (back = !1) => {
    if (!next || document.hidden || !safe(back)) return;
    // 같은 버전으로 두 번 새로고침하지 않는다 (옛 파일이 또 와도 끝없이 돌지 않게)
    try {
      if (sessionStorage.getItem(TRIED) === next) return;
      sessionStorage.setItem(TRIED, next);
    } catch { return; }
    location.reload(); // 저장은 main.js의 pagehide가 한다
  };
  const check = async (back = !1) => {
    if (busy || document.hidden) return;
    busy = !0;
    try {
      const r = await fetch("./version.json", { cache: "no-store" });
      const id = r.ok ? (await r.json()).id : null;
      next = id && id !== __BUILD_ID__ ? id : null;
    } catch { /* 인터넷이 끊겼으면 다음에 */ }
    busy = !1;
    apply(back);
  };
  const shown = () => document.hidden || check(!0);
  document.addEventListener("visibilitychange", shown);
  window.addEventListener("pageshow", (e) => e.persisted && shown());
  // 타이틀에 켜 둔 채로도 30초마다 확인 · 탐험 중에 알아챈 것은 타이틀로 나왔을 때 적용
  setInterval(() => game.scene.isActive("Title") && check(), 30000);
  setInterval(() => apply(), 1000);
}
