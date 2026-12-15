// 모바일 타이틀: 아래 단추 띠 대신 — 화면 아무 데나 누르면 시작, 오른쪽 위 작은 단추(기록 · 설정 · 테스트 · 초기화)
import { mount, unmount, taps, esc } from "./kit.js";

const CSS = `<style>
#mu-title .tz{position:absolute;inset:0;pointer-events:auto}
#mu-title .tt{position:absolute;left:0;right:0;bottom:max(22px,env(safe-area-inset-bottom,0px));text-align:center;font-size:17px;font-weight:600;letter-spacing:2px;color:#e8eeff;text-shadow:0 0 12px rgba(120,160,255,.8),0 1px 3px #000;animation:mt 2.4s ease-in-out infinite;pointer-events:none}
@keyframes mt{0%,100%{opacity:.35}50%{opacity:1}}
#mu-title .cr{position:absolute;top:max(10px,env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));display:flex;gap:8px;pointer-events:auto}
#mu-title .cr .bt{min-height:38px;padding:0 14px;border-radius:19px;background:rgba(10,14,30,.45);border-color:rgba(200,216,255,.35);backdrop-filter:blur(4px);font-size:13px}
#mu-title .lb{position:absolute;left:50%;bottom:max(56px,calc(env(safe-area-inset-bottom,0px) + 50px));transform:translateX(-50%);font-size:12px;color:#aeb8dc;pointer-events:none;text-shadow:0 1px 2px #000}
</style>`;

// sc: 타이틀 장면 · items: 타이틀 단추들 (0 = 시작) · T2: buildTitle 결과
export function mobileTitle(sc, items, T2) {
  T2.bar?.setVisible(!1);
  const root = mount("title");
  const side = items.map((m, i) => [m, i]).filter(([m]) => !m.primary);
  let arm = -1;
  const draw = () => {
    root.innerHTML = `${CSS}<div class="tz" data-a="go"></div>
      <div class="cr">${side.map(([m, i]) => `<div class="bt" data-a="it" data-v="${i}">${esc(i === arm ? "한 번 더" : m.label)}</div>`).join("")}</div>
      <div class="lb">${esc(items[0].label)}</div><div class="tt">화면을 터치하세요</div>`;
  };
  draw();
  taps(root, (a, v) => {
    if (sc.panelOpen || sc.started) return;
    if (!T2.isDone()) return T2.finish();
    if (a === "go") return items[0].act();
    const m = items[+v];
    if (!m) return;
    m.act();
    // 초기화는 한 번 더 눌러야 (장면이 wipeArmed를 켠다)
    arm = sc.wipeArmed && /초기화/.test(m.label) ? +v : -1;
    draw();
    arm >= 0 && sc.time.delayedCall(4000, () => ((arm = -1), root.isConnected && draw()));
  });
  sc.events.once("shutdown", () => unmount("title"));
  // 시작하면(탐험 · 거점으로) 걷는다
  const off = sc.time.addEvent({ delay: 200, loop: !0, callback: () => sc.started && (unmount("title"), off.remove()) });
}
