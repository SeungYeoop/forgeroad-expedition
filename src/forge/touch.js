// 모바일 터치: 조작 버튼(행동을 keys.js에 바로 넣음) + 게임 화면 터치를 마우스로 바꾸기(탭 · 끌기 · 길게=우클릭 · 쓸기=휠 · 집기=확대) + HUD 칸 탭
//   조작 버튼은 키를 흉내 내지 않고 행동(attack · jump …)을 누른다 → 키를 바꿔도 그대로. ESC만 키 이벤트(엔진이 Phaser 키로 읽음)
import * as K from "./keys.js";
import { VIEW, anchorPt, cssToGame, setAnchorOffset } from "./view.js";
import { needAim } from "./aimneed.js";
import { outside } from "./outtap.js";

export const TOUCH = { active: !1, aimDir: null, target: null, free: !1, hold: !1 }; // free = 활류를 끌어 쏘는 중: 적에게 맞추지 않고 끈 방향 그대로

// ── 터치 설정 (기기마다 · localStorage): 단추 크기 · 진하기 · 조이스틱 고정 · 자동 조준 (알비온 모바일 HUD 설정) ──
const CFG_KEY = "forgeroad.touch";
const CFG = { size: 1, alpha: 1, fixed: !1, aim: !0, pick: !0, vib: !0 };
try { Object.assign(CFG, JSON.parse(localStorage.getItem(CFG_KEY) ?? "{}") ?? {}); } catch {}
// 예전 설정 창은 쓸어 넘기다 스치기만 해도 값이 바뀌어, 자동 조준이 꺼진 채 저장된 폰이 있다 → 한 번만 다시 켠다 (12/19, 그 뒤 끈 것은 그대로)
if (!CFG.aimFix) { CFG.aimFix = 1; CFG.aim = !0; try { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); } catch {} }
let applyCfg = () => {};
// 기본 배치 (사용자가 배치 도구 public/layout.html 에서 보내 준 값): { 단추 id: { r, b, s } } — 오른쪽 · 아래에서 잰 단위, 크기
const DEFAULT_LAY = {};
export const autoPick = () => TOUCH.active && CFG.pick; // 휴대폰: 지나가면 저절로 줍기 (glue/loot.js)
export const vibOn = () => CFG.vib; // 때릴 때 · 맞을 때 진동 (hitpunch.js)
const saveCfg = () => { try { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); } catch {} applyCfg(); };
const BASE = 0.87; // 기본 크기 (12/14 줄임)
// 12/16 배치 도구 값: 조이스틱 가운데 (vmin, 왼쪽 · 아래에서) · 크기 배율 (원래 28)
const JOY = { cx: 41.03, cb: 34.72, k: 29 / 28 }; // 12/16 크기 조금 줄임 (34 → 29)
// HUD 조각 자리 · 크기 (게임 픽셀, 높이 360 기준): x = 왼쪽에서, r = 오른쪽에서, y = 위에서, w = 그릴 폭
const HUD_LAY = {
  medal: { x: 14.06, y: 4.15, w: 33.6 },
  bars: { x: 49.99, y: 3.87, w: 158.95 },
  uses: { r: 8.59, y: 172, w: 147.55 }, // 12/16 오른쪽 아래 묶음과 같이 조금 아래로
  quest: { r: 142.26, y: 4.51, w: 125.54 },
  mini: { r: 3.64, y: 3.59, w: 139.59 },
  dst: { x: 209.89, y: 5.09, w: 28.03 }, // 체력판과 가운데 높이 같게
  gear: { r: 93.83, y: 108.94, w: 24.51 },
};
const UNIT_MAX = 5.0; // 단추 단위 상한 px — 패드처럼 큰 화면에서 단추가 화면 비례로 커지지 않게 (12/14)
const unitPx = () => Math.min(Math.min(innerWidth, innerHeight) / 100, UNIT_MAX);
const SIZES = [[0.85, "작게"], [1, "보통"], [1.15, "크게"], [1.3, "아주 크게"]];
const ALPHAS = [[1.15, "진하게"], [1, "보통"], [0.7, "옅게"], [0.45, "아주 옅게"]];
const nextOf = (L, v) => L[(L.findIndex((x) => x[0] === v) + 1) % L.length][0];
const nameOf = (L, v) => (L.find((x) => x[0] === v) ?? L[1])[1];
// 설정 창 줄 (터치일 때 "조작: 바꾸기" 자리에 들어간다 · engine/settings.js setExtraRows)
export function touchRows() {
  if (!TOUCH.active) return null;
  return [
    { label: () => `터치 단추 크기: ${nameOf(SIZES, CFG.size)}`, apply: () => ((CFG.size = nextOf(SIZES, CFG.size)), saveCfg()) },
    { label: () => `터치 단추 진하기: ${nameOf(ALPHAS, CFG.alpha)}`, apply: () => ((CFG.alpha = nextOf(ALPHAS, CFG.alpha)), saveCfg()) },
    { label: () => `조이스틱: ${CFG.fixed ? "고정" : "누른 자리"}`, apply: () => ((CFG.fixed = !CFG.fixed), saveCfg()) },
    { label: () => `자동 조준: ${CFG.aim ? "켜짐" : "꺼짐"}`, apply: () => ((CFG.aim = !CFG.aim), saveCfg()) },
    { label: () => `자동 줍기: ${CFG.pick ? "켜짐" : "꺼짐"}`, apply: () => ((CFG.pick = !CFG.pick), saveCfg()) },
    ...(navigator.vibrate ? [{ label: () => `전투 진동: ${CFG.vib ? "켜짐" : "꺼짐"}`, apply: () => ((CFG.vib = !CFG.vib), saveCfg()) }] : []), // 아이폰은 진동을 못 쓴다
  ];
}

// ── 목록 스크롤 자리 (창이 등록): 이 안에서 위아래로 쓸면 휠로 바꾼다 ──
//   rect() → {x,y,w,h} · 그 배열 (게임 좌표) 또는 null(지금 없음). alive()가 거짓이 되거나 장면이 꺼지면 빠진다
const SCROLLS = new Set();
// drag(phase, dy, box): 있으면 손가락만큼 부드럽게 (phase = start · move · end, dy = 게임 픽셀) — 없거나 start에서 false면 줄 단위 휠
export function touchScroll(scene, rect, alive, drag) {
  const z = { rect, alive, drag };
  SCROLLS.add(z);
  const off = () => SCROLLS.delete(z);
  scene?.events?.once("shutdown", off);
  scene?.events?.once("destroy", off);
  return off;
}
const inScroll = (gx, gy) => {
  for (const z of SCROLLS) {
    if (z.alive && !z.alive()) {
      SCROLLS.delete(z);
      continue;
    }
    let r = null;
    try { r = z.rect(); } catch {}
    for (const b of [].concat(r ?? [])) if (b && gx >= b.x && gx <= b.x + b.w && gy >= b.y && gy <= b.y + b.h) return { z, b };
  }
  return null;
};

const KEYEV = { ESC: ["Escape", "Escape", 27] };
function sendKey(type, name) {
  const [key, code, kc] = KEYEV[name];
  const e = new KeyboardEvent(type, { key, code, bubbles: !0, cancelable: !0 });
  Object.defineProperty(e, "keyCode", { get: () => kc });
  Object.defineProperty(e, "which", { get: () => kc });
  window.dispatchEvent(e);
}

// 그림 (알비온 모바일식: 글자 없이 그림만 · 32칸 viewBox)
const SVG = {
  sword: `<defs><linearGradient id="tcg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4cf"/><stop offset=".55" stop-color="#e2b866"/><stop offset="1" stop-color="#8a5a22"/></linearGradient></defs>
    <path d="M27 4 L28 5 L28 9 L13.5 23.5 L8.5 18.5 L23 4 Z" fill="url(#tcg)" stroke="#2a1a0c" stroke-width="1.2" stroke-linejoin="round"/><path d="M24.5 6.2 L10.6 20.1" stroke="#fff8e0" stroke-width=".9" opacity=".7"/>
    <path d="M5.5 16.5 L15.5 26.5" stroke="#2a1a0c" stroke-width="4.4" stroke-linecap="round"/><path d="M5.5 16.5 L15.5 26.5" stroke="#d6a24a" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M9 23 L4.5 27.5" stroke="#2a1a0c" stroke-width="4" stroke-linecap="round"/><path d="M9 23 L4.5 27.5" stroke="#7a4a26" stroke-width="2.2" stroke-linecap="round"/><circle cx="3.8" cy="28.2" r="1.9" fill="#e2b866" stroke="#2a1a0c" stroke-width="1"/>`,
  jump: `<path d="M16 22 V6" stroke-width="2.8"/><path d="M8.5 13 L16 5.5 L23.5 13" stroke-width="2.8"/><path d="M7 27 H25" stroke-width="2.2" opacity=".55"/>`,
  dash: `<path d="M4 11 H12 M2 16 H11 M4 21 H12" stroke-width="2.4" opacity=".75"/><path d="M14 8 L27 16 L14 24 Z" fill="currentColor"/>`,
  // 특수 동작: 칼 + 휘두른 궤적 (12/14: 별 모양이 표창 같다고 해서 칼로)
  spc: `<path d="M4.5 21 A14 14 0 0 1 21 4.5" stroke-width="2.2" opacity=".55"/><path d="M7.5 25.5 A17 17 0 0 1 4.8 15" stroke-width="1.6" opacity=".35"/>
    <path d="M25.5 5 L27 5 L27 6.5 L15 18.5 L13.5 17 Z" fill="currentColor" stroke-width="1.3"/><path d="M10.5 15.5 L16.5 21.5" stroke-width="2.6"/><path d="M12.5 19.5 L8 24" stroke-width="2.8"/>`,
  grd: `<path d="M16 3.5 L26.5 7.5 V15 C26.5 22 21.5 26.5 16 28.5 C10.5 26.5 5.5 22 5.5 15 V7.5 Z" fill="currentColor" stroke-width="1.6"/><path d="M16 7.5 V24.5 M9.5 13.5 H22.5" stroke="#3a2f22" stroke-width="2.4"/><path d="M8 9 L16 6 L24 9" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>`,
  int: `<path d="M11 28 C8 25 7 21 7 17.5 V13 a1.7 1.7 0 0 1 3.4 0 V16 V7.5 a1.7 1.7 0 0 1 3.4 0 V15 V5.5 a1.7 1.7 0 0 1 3.4 0 V15 V7.5 a1.7 1.7 0 0 1 3.4 0 V16 V11 a1.7 1.7 0 0 1 3.4 0 V19 C24.6 24 22 28 18 28 Z" fill="currentColor" stroke-width="1.6"/><path d="M13.8 9 V15.5 M17.2 7 V15.5 M20.6 9 V16" stroke="#3a2f22" stroke-width="1" opacity=".7"/>`,
  swap: `<path d="M7 13 A9.5 9.5 0 0 1 24.5 10.5"/><path d="M25.5 5 L25 11 L19 10.5"/><path d="M25 19 A9.5 9.5 0 0 1 7.5 21.5"/><path d="M6.5 27 L7 21 L13 21.5"/>`,
  bag: `<path d="M12 11 V9 a4 4 0 0 1 8 0 V11"/><path d="M7.5 11 H24.5 L26 27.5 H6 Z" fill="currentColor" stroke-width="1.8"/><path d="M11 17 H21" stroke="#3a2f22" stroke-width="1.8"/>`,
  dst: `<circle cx="16" cy="16" r="11" opacity=".55"/><path d="M16 6 L18 14 L26 16 L18 18 L16 26 L14 18 L6 16 L14 14 Z" fill="currentColor" stroke-width="1"/>`,
  rcl: `<path d="M8.5 27.5 V14 a7.5 7.5 0 0 1 15 0 V27.5"/><path d="M5 27.5 H27"/><path d="M16 23 a3.5 3.5 0 1 1 3.5 -3.5" opacity=".75"/>`,
  gear: `<circle cx="16" cy="16" r="4.2"/><path d="M16 4.5 V8 M16 24 V27.5 M4.5 16 H8 M24 16 H27.5 M7.9 7.9 L10.3 10.3 M21.7 21.7 L24.1 24.1 M7.9 24.1 L10.3 21.7 M21.7 10.3 L24.1 7.9" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="16" r="8.5"/>`,
  pause: `<rect x="9" y="8" width="4.5" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="18.5" y="8" width="4.5" height="16" rx="1" fill="currentColor" stroke="none"/>`,
  close: `<path d="M9 9 L23 23 M23 9 L9 23" stroke-width="3.2"/>`,
  // 자물쇠: 고리 위 5.5 ~ 몸통 아래 26.5 → 세로 가운데 16 · 가로 가운데 16 (단추 한가운데)
  lock: `<path d="M11.2 14 V10.6 a4.8 4.8 0 0 1 9.6 0 V14" stroke-width="2.4"/><path d="M13.6 14 V10.9 a2.4 2.4 0 0 1 4.8 0 V14" stroke-width="1" opacity=".35"/><rect x="8" y="14" width="16" height="12.5" rx="2.2" fill="currentColor" fill-opacity=".9" stroke-width="1.4"/><path d="M8.8 16.2 H23.2" stroke="#fff" stroke-opacity=".28" stroke-width=".9"/><circle cx="16" cy="19.4" r="1.9" fill="#15171c" stroke="none"/><path d="M16 20.4 V23.6" stroke="#15171c" stroke-width="1.9"/>`,
};
// 그림 밑에 같은 모양을 굵은 검은 선으로 한 번 더 (테두리) → 어떤 배경 위에서도 또렷하게
const svg = (k) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${k === "sword" ? "" : `<g class="ol">${SVG[k]}</g>`}${SVG[k]}</svg>`;

const CSS = `
#tc{--u:1vmin;position:fixed;inset:0;z-index:20;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:Galmuri11,monospace;display:none;--ts:1;--ta:1}
#tc.on{display:block}
#tc .b,#tc .zone{pointer-events:auto;touch-action:none}
/* 단추 = 강철 원반 + 쇠 테 + 옅은 금빛 테 (알비온 모바일) */
#tc .b{position:absolute;border-radius:50%;display:flex;align-items:center;justify-content:center;box-sizing:border-box;color:#ece3cf;
  border:calc(calc(.62*var(--u))*var(--ts)) solid transparent;background:radial-gradient(circle at 50% 26%,#5a606c 0%,#2c3038 48%,#14161b 100%) padding-box,conic-gradient(from 210deg,#5d5a52,#c9c2ae 12%,#6a665c 24%,#2c2b28 38%,#8d8676 52%,#e4dcc4 63%,#77715f 76%,#34322d 88%,#5d5a52) border-box;
  box-shadow:0 0 0 calc(.22*var(--u)) rgba(6,6,8,.95),inset 0 0 0 calc(.22*var(--u)) rgba(0,0,0,.85),inset 0 calc(.55*var(--u)) calc(.7*var(--u)) rgba(255,255,255,.13),inset 0 -calc(.9*var(--u)) calc(1.3*var(--u)) rgba(0,0,0,.65),0 calc(.7*var(--u)) calc(1.4*var(--u)) rgba(0,0,0,.5);
  transition:transform .06s,filter .06s,opacity .2s;opacity:calc(.86*var(--ta))}
#tc .b::after{content:"";position:absolute;inset:-18%;border-radius:50%} /* 누르는 자리는 그림보다 넓게 */
/* 위쪽 유리 반짝임 (판이 볼록해 보이게) */
#tc .b::before{content:"";position:absolute;left:15%;right:15%;top:6%;height:42%;border-radius:50% 50% 45% 45%/60% 60% 40% 40%;background:linear-gradient(rgba(255,255,255,.24),rgba(255,255,255,.04) 70%,rgba(255,255,255,0));pointer-events:none;z-index:1}
#tc .b svg{position:relative;z-index:2}
#tc .b .cd{z-index:3}
#tc .b svg .ol *{stroke:#07060a!important;stroke-opacity:.92!important;opacity:1!important;stroke-width:4.8px!important}
#tc .b svg .ol [fill="currentColor"]{fill:#07060a!important;fill-opacity:.92!important}
#tc .b svg{width:56%;height:56%;filter:drop-shadow(0 0 calc(.12*var(--u)) #000) drop-shadow(0 calc(.28*var(--u)) 0 rgba(0,0,0,.8));pointer-events:none}
#tc .b svg [stroke="currentColor"],#tc .b svg[stroke="currentColor"]{stroke:url(#tcIco)}
#tc .b svg [fill="currentColor"]{fill:url(#tcIco)}
#tc .b.dn{transform:scale(.9);filter:brightness(1.35);opacity:1}
#tc .b.atk{border-width:calc(calc(.95*var(--u))*var(--ts));background:radial-gradient(circle at 50% 28%,#615a52 0%,#2e2a27 50%,#141110 100%) padding-box,conic-gradient(from 200deg,#6a4a1c,#f3d58c 10%,#a7782e 22%,#4a3210 36%,#c99a48 50%,#fff0bc 61%,#a0702a 74%,#4a3210 87%,#6a4a1c) border-box;
  box-shadow:0 0 0 calc(.25*var(--u)) #070504,inset 0 0 0 calc(.25*var(--u)) rgba(0,0,0,.85),inset 0 0 0 calc(.7*var(--u)) rgba(255,226,160,.07),inset 0 calc(.6*var(--u)) calc(1*var(--u)) rgba(255,240,200,.16),inset 0 -calc(1.1*var(--u)) calc(1.7*var(--u)) rgba(0,0,0,.65),0 calc(1*var(--u)) calc(2*var(--u)) rgba(0,0,0,.55);opacity:calc(.94*var(--ta))}
#tc .b.atk svg{width:66%;height:66%;filter:drop-shadow(0 calc(.4*var(--u)) 0 rgba(0,0,0,.8))}
#tc .b.atk.int svg{width:58%;height:58%}
#tc .b.m{opacity:calc(.8*var(--ta))}
/* 위계 (12/14): 점프 · 공격 = 가장 큼 (공격 = 금) > 싸움(특수 · 기술 = 금테 + 색 판) > 움직임(회피 = 초록 · 점프 = 파랑, 쇠테) > 보조(막기 · 상호작용 · 무기 · 창 = 작은 회색) */
#tc .b[data-id=jump]{border-width:calc(calc(.85*var(--u))*var(--ts));background:radial-gradient(circle at 50% 28%,#5596cc 0%,#26547f 52%,#0c1b2e 100%) padding-box,conic-gradient(from 210deg,#5d5a52,#c9c2ae 12%,#6a665c 24%,#2c2b28 38%,#8d8676 52%,#e4dcc4 63%,#77715f 76%,#34322d 88%,#5d5a52) border-box;opacity:calc(.94*var(--ta))}
#tc .b[data-id=jump] svg{width:60%;height:60%}
#tc .b[data-id=dash]{background:radial-gradient(circle at 50% 28%,#4fae86 0%,#22604a 52%,#0a2219 100%) padding-box,conic-gradient(from 210deg,#5d5a52,#c9c2ae 12%,#6a665c 24%,#2c2b28 38%,#8d8676 52%,#e4dcc4 63%,#77715f 76%,#34322d 88%,#5d5a52) border-box;opacity:calc(.92*var(--ta))}
#tc.hub .b[data-id=rcl]{filter:grayscale(1) brightness(.55);opacity:calc(.55*var(--ta))}
#tc .b .wi{position:absolute;inset:var(--wi,9%);rotate:-45deg;background:var(--ico) center/contain no-repeat;image-rendering:pixelated;pointer-events:none;filter:drop-shadow(calc(-.2*var(--u)) calc(.2*var(--u)) 0 rgba(0,0,0,.8))} /* 날 끝이 오른쪽 위로 서게 (12/19) · 그림자도 돌아간 만큼 */
#tc .b.wico svg{display:none}
#tc .b[data-id=spc]{border-width:calc(calc(.72*var(--u))*var(--ts));background:radial-gradient(circle at 50% 28%,#c2504a 0%,#6e2024 52%,#250a0c 100%) padding-box,conic-gradient(from 200deg,#6a4a1c,#f3d58c 10%,#a7782e 22%,#4a3210 36%,#c99a48 50%,#fff0bc 61%,#a0702a 74%,#4a3210 87%,#6a4a1c) border-box;opacity:calc(.95*var(--ta))}
#tc .b.m:not(.near){background:radial-gradient(circle at 50% 28%,#4a4d55 0%,#272a30 55%,#121317 100%) padding-box,conic-gradient(from 210deg,#3e3d3a,#8f8b80 14%,#4a4843 30%,#232220 50%,#6e6a60 66%,#33322e 85%,#3e3d3a) border-box}
#tc .b.m svg{width:52%;height:52%}
/* 기술: 기술 그림이 원을 채운다 · 다시 쓰기 대기 = 시계 방향으로 걷히는 그늘 + 남은 초 */
#tc .b.sk{border-width:calc(calc(.72*var(--u))*var(--ts));background:var(--ico,none) center/112% no-repeat padding-box,radial-gradient(circle at 50% 26%,#5a606c 0%,#2c3038 48%,#14161b 100%) padding-box,conic-gradient(from 200deg,#6a4a1c,#f3d58c 10%,#a7782e 22%,#4a3210 36%,#c99a48 50%,#fff0bc 61%,#a0702a 74%,#4a3210 87%,#6a4a1c) border-box;image-rendering:pixelated;
  box-shadow:0 0 0 calc(.22*var(--u)) #060608,inset 0 0 0 calc(.25*var(--u)) rgba(0,0,0,.9),inset 0 0 calc(1.4*var(--u)) rgba(0,0,0,.7),inset 0 calc(.5*var(--u)) calc(.5*var(--u)) rgba(255,255,255,.12),0 calc(.7*var(--u)) calc(1.4*var(--u)) rgba(0,0,0,.5);opacity:calc(.95*var(--ta))}
#tc .b.sk.empty{--ico:none!important;opacity:calc(.45*var(--ta))}
/* 잠긴 칸 = 금테 대신 쇠테 · 움푹 꺼진 어두운 판 · 가운데 은빛 자물쇠 (다른 단추보다 튀지 않게) */
#tc .b.sk.lock{--ico:none!important;opacity:calc(.62*var(--ta));color:#b9b4a8;
  background:radial-gradient(circle at 50% 62%,#262a31 0%,#181b20 55%,#0c0d10 100%) padding-box,conic-gradient(from 210deg,#4a4842,#a8a292 12%,#56534b 24%,#232220 38%,#76705f 52%,#c2bba6 63%,#615c4e 76%,#2a2925 88%,#4a4842) border-box;
  box-shadow:0 0 0 calc(.22*var(--u)) #060608,inset 0 0 0 calc(.25*var(--u)) rgba(0,0,0,.9),inset 0 calc(.9*var(--u)) calc(1.6*var(--u)) rgba(0,0,0,.75),0 calc(.5*var(--u)) calc(1*var(--u)) rgba(0,0,0,.45)}
#tc .b.sk.lock svg [stroke="currentColor"],#tc .b.sk.lock svg[stroke="currentColor"]{stroke:url(#tcLock)}
#tc .b.sk.lock svg [fill="currentColor"]{fill:url(#tcLock)}
#tc .b.sk svg{display:none}
#tc .b.sk.lock svg{display:block;width:54%;height:54%;filter:drop-shadow(0 0 calc(.15*var(--u)) #000)}
#tc .b.sk.aim{transform:scale(1.08);filter:brightness(1.25);opacity:1}
#tc .b .cd{position:absolute;inset:0;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:calc(calc(4.2*var(--u))*var(--ts));color:#fff;
  text-shadow:0 0 calc(.5*var(--u)) #000,0 calc(.3*var(--u)) 0 #000;pointer-events:none}
#tc .b.ready{animation:tcready .35s ease-out}
@keyframes tcready{0%{filter:brightness(2.2)}100%{filter:none}}
#tc .b.no{animation:tcno .28s ease-out}
@keyframes tcno{0%,100%{translate:0}20%{translate:-calc(1*var(--u))}45%{translate:calc(.9*var(--u))}70%{translate:-calc(.5*var(--u))}}
/* 상호작용: 가까이 무언가 있을 때만 빛난다 */
#tc .b.ctx{opacity:calc(.5*var(--ta))}
#tc .b.ctx.near{opacity:1;color:#ffe9a8;animation:tcglow 1.1s ease-in-out infinite}
#tc .b.ctx.near{background:radial-gradient(circle at 50% 26%,#5a606c 0%,#2c3038 48%,#14161b 100%) padding-box,conic-gradient(from 200deg,#6a4a1c,#f3d58c 10%,#a7782e 22%,#4a3210 36%,#c99a48 50%,#fff0bc 61%,#a0702a 74%,#4a3210 87%,#6a4a1c) border-box}
@keyframes tcglow{0%,100%{box-shadow:0 0 0 calc(.22*var(--u)) #060608,inset 0 0 0 calc(.22*var(--u)) #000,0 0 calc(1.2*var(--u)) calc(.6*var(--u)) rgba(255,206,110,.5)}50%{box-shadow:0 0 0 calc(.22*var(--u)) #060608,inset 0 0 0 calc(.22*var(--u)) #000,0 0 calc(2.6*var(--u)) calc(1.2*var(--u)) rgba(255,214,120,.8)}}
#tc .zone{position:absolute;left:0;bottom:0;width:42vw;top:18vh}
#tc .base,#tc .knob{position:absolute;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%);transition:opacity .2s}
#tc .base{width:calc(calc(29*var(--u))*var(--ts));height:calc(calc(29*var(--u))*var(--ts));background:radial-gradient(circle,rgba(20,22,28,.05) 52%,rgba(20,22,28,.32) 70%,rgba(20,22,28,.12) 100%);
  box-shadow:0 0 0 calc(.5*var(--u)) rgba(200,190,170,.28),inset 0 0 0 calc(.3*var(--u)) rgba(0,0,0,.3)}
#tc .knob{width:calc(calc(13.5*var(--u))*var(--ts));height:calc(calc(13.5*var(--u))*var(--ts));box-sizing:border-box;border:calc(calc(.6*var(--u))*var(--ts)) solid transparent;
  background:radial-gradient(circle at 50% 28%,#757b88,#30343d 62%,#191b20) padding-box,conic-gradient(from 210deg,#5d5a52,#c9c2ae 12%,#6a665c 24%,#2c2b28 38%,#8d8676 52%,#e4dcc4 63%,#77715f 76%,#34322d 88%,#5d5a52) border-box;
  box-shadow:0 0 0 calc(.22*var(--u)) #060608,inset 0 calc(.5*var(--u)) calc(.7*var(--u)) rgba(255,255,255,.18),inset 0 -calc(.7*var(--u)) calc(1*var(--u)) rgba(0,0,0,.55),0 calc(.8*var(--u)) calc(1.4*var(--u)) rgba(0,0,0,.5)}
#tc .idle{opacity:calc(.45*var(--ta))}
#tc .base.idle,#tc .knob.idle{opacity:0} /* 조이스틱: 손을 떼면 숨고 누른 자리에 생긴다 (12/16) */
/* 끌어 조준: 주인공에서 뻗는 화살 · 손을 놓으면 취소되는 ✕ 자리 */
#tc svg.aimv{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:none;pointer-events:none}
#tc.aiming svg.aimv{display:block}
#tc svg.aimv.off{opacity:.35}
#tc .xz{position:absolute;right:calc(calc(50*var(--u)) + env(safe-area-inset-right,0px));top:calc(calc(4*var(--u)) + env(safe-area-inset-top,0px));width:calc(15*var(--u));height:calc(15*var(--u));border-radius:50%;display:none;
  align-items:center;justify-content:center;color:#f0d0c0;box-sizing:border-box;border:calc(.6*var(--u)) solid transparent;
  background:radial-gradient(circle at 50% 30%,rgba(110,30,24,.75),rgba(34,8,8,.8)) padding-box,conic-gradient(from 210deg,#5d5a52,#c9c2ae 12%,#6a665c 24%,#2c2b28 38%,#8d8676 52%,#e4dcc4 63%,#77715f 76%,#34322d 88%,#5d5a52) border-box;
  box-shadow:0 0 0 calc(.22*var(--u)) #060608,inset 0 0 calc(1.2*var(--u)) rgba(0,0,0,.7),0 calc(.7*var(--u)) calc(1.4*var(--u)) rgba(0,0,0,.5);transition:transform .08s,filter .08s}
#tc .xz svg{width:50%;height:50%}
#tc.xon .xz{display:flex}
#tc .xz.hot{transform:scale(1.15);filter:brightness(1.6) saturate(1.3);color:#fff}
/* 고른 대상: 네 귀퉁이 꺾쇠 (붉은 금빛, 숨 쉬듯) */
#tc .tgt{position:absolute;display:none;pointer-events:none;transform:translate(-50%,-50%)}
#tc .tgt.on{display:block}
#tc .tgt i{position:absolute;width:28%;height:28%;max-width:calc(2.6*var(--u));max-height:calc(2.6*var(--u));border-color:#ff9a6a;border-style:solid;border-width:0;filter:drop-shadow(0 0 calc(.4*var(--u)) rgba(255,80,40,.9));animation:tcbr 1s ease-in-out infinite}
#tc .tgt i:nth-child(1){left:0;top:0;border-left-width:calc(.6*var(--u));border-top-width:calc(.6*var(--u))}
#tc .tgt i:nth-child(2){right:0;top:0;border-right-width:calc(.6*var(--u));border-top-width:calc(.6*var(--u))}
#tc .tgt i:nth-child(3){left:0;bottom:0;border-left-width:calc(.6*var(--u));border-bottom-width:calc(.6*var(--u))}
#tc .tgt i:nth-child(4){right:0;bottom:0;border-right-width:calc(.6*var(--u));border-bottom-width:calc(.6*var(--u))}
@keyframes tcbr{0%,100%{opacity:.75}50%{opacity:1}}
#tc .tgt.pick i{border-color:#ffe08a;animation:none}
#tc:not(.play) .play,#tc:not(.run) .runonly,#tc:not(.run) .tgt{display:none}
#rot{position:fixed;inset:0;z-index:30;background:#0b0a10;color:#e8d9a8;display:none;align-items:center;justify-content:center;
  flex-direction:column;gap:14px;font-family:Galmuri11,monospace;font-size:18px;text-align:center}
#rot .ph{width:46px;height:78px;border:3px solid #e8d9a8;border-radius:8px;animation:rot 1.8s ease-in-out infinite}
@keyframes rot{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(90deg)}}
@media (orientation:portrait){body.touch #rot{display:flex}}
`;

// 버튼 배치 (12/14 5판 · 구조): 모든 것이 한 규칙에서 나온다 — 화면 여백 M · 엄지 축(점프 가운데 J)에서 잰 두 겹 호
//   0겹(축) = 점프: 오른손 엄지가 쉬는 구석, 오른쪽 · 아래 끝이 여백 선에 닿는다
//   1겹(R1) = 공격 0° · 특수 45° · 회피 90° — 엄지를 한 칸 옮기면 닿는 것
//   2겹(R2) = 기술 셋 18° · 45° · 72° (고른 간격) — 한 칸 더
//   보조 = 여백 선 위: 막기 · 무기 바꾸기 = 아래 여백 줄 · 상호작용 = 오른쪽 여백 줄
//   자리는 단추 가운데 (vmin, 오른쪽 · 아래에서 잰 값). a = 왼쪽(0°)에서 위로 잰 각도
export const EDGE_M = 2.5; // 화면 여백 (vmin) — HUD · 작은 지도 · 단추 줄 · 의뢰도 같은 여백 (placeMenu · 칸 옮김)
// 12/16 사용자가 배치 도구(public/layout)로 정한 자리 (오른쪽 아래 묶음은 뒤에 3 내림) — r · b = 오른쪽 · 아래에서 잰 단추 모서리, s = 크기 (vmin × 단추 크기)
const BTN = [
  { id: "atk", ic: "sword", act: "attack", r: 20.78, b: 6.84, s: 21, cls: "atk play" },
  { id: "spc", ic: "spc", act: "special", r: 44.82, b: 8.72, s: 17.25, cls: "play" }, // 공격과 가운데 높이 같게
  { id: "jump", ic: "jump", act: "jump", r: 16.56, b: 30.01, s: 14.28, cls: "play" },
  { id: "dash", ic: "dash", act: "dash", r: 33.54, b: 29.87, s: 14.56, cls: "play" }, // 점프와 가운데 높이 같게
  { id: "s1", ic: "lock", act: "skill1", sk: 0, r: 65.46, b: 7.87, s: 13, cls: "play sk" },
  { id: "s2", ic: "lock", act: "skill2", sk: 1, r: 64.15, b: 24.21, s: 13, cls: "play sk" },
  { id: "s3", ic: "lock", act: "skill3", sk: 2, r: 53.92, b: 36.77, s: 13, cls: "play sk" },
  { id: "grd", ic: "grd", act: "guard", r: 4.58, b: 10.47, s: 12.1, cls: "play m" },
  { id: "rcl", ic: "rcl", act: "recall", r: 15.76, b: 68.55, s: 11.55, cls: "play m" }, // 거점에서는 흐리게 (못 누름)
  { id: "bag", ic: "bag", act: "bag", r: 2.53, b: 68.55, s: 11.55, cls: "play m" }, // 귀환과 같은 크기 · 높이
  // 위: 운명 보드 = 체력판 옆 · 설정 = 작은 지도 밑 오른쪽 (placeMenu)
  { id: "dst", ic: "dst", act: "destiny", t: 3, l: 2.5, s: 9.5, cls: "play m" },
  { id: "pause", ic: "gear", fn: "gear", key: "ESC", t: 3, l: 2.5, s: 8, cls: "play m" },
];

// 터치 자동 조준 (알비온 모바일): 끌어 조준 중이면 그 방향에 가장 맞는 적(없으면 그 방향),
//   아니면 지금 때리기 가장 좋은 적 (가까운 · 보이는 · 가는 쪽)
const alive = (e) => e && !e.dead && !e.removed && e.body && Number.isFinite(e.cx) && Number.isFinite(e.cy);
export function touchAim(sc, p, dir) {
  if (!TOUCH.active || !p) return null;
  const L = [...(sc?.enemies ?? [])];
  sc?.boss && L.push(sc.boss);
  const D = TOUCH.aimDir;
  if (D && TOUCH.free) return (TOUCH.target = null), { x: p.cx + D.x * 160, y: p.cy + D.y * 160 };
  if (D) {
    let best = null, bs = -1;
    for (const e of L) {
      if (!alive(e)) continue;
      const dx = e.cx - p.cx, dy = e.cy - p.cy, d = Math.hypot(dx, dy) || 1;
      if (d > 300) continue;
      const c = (dx * D.x + dy * D.y) / d - d / 3000;
      c > 0.84 && c > bs && ((bs = c), (best = e));
    }
    TOUCH.target = best;
    return best ? { x: best.cx, y: best.cy } : { x: p.cx + D.x * 160, y: p.cy + D.y * 160 };
  }
  if (!CFG.aim) return (TOUCH.target = null), null;
  // 가장 가까운 적을 늘 다시 고른다 (12/19): 한번 잡은 먼 적을 붙들고 있느라 코앞에 온 적을 두고 허공을 치던 것을 없앴다
  //   조이스틱을 기울인 쪽 · 보는 쪽이 조금 먼저 · 벽이나 바닥 너머는 맨 뒤 · 잡고 있던 적은 조금 봐준다 (둘 사이에서 왔다 갔다 하지 않게)
  const T = TOUCH.target;
  let best = null, bd = 1e9;
  for (const e of L) {
    if (!alive(e) || e.state === "hidden" || e.invulnerable?.()) continue;
    const dx = e.cx - p.cx, dy = e.cy - p.cy, ax = Math.abs(dx), keep = e === T ? 1.12 : 1;
    if (ax > 340 * keep || Math.abs(dy) > 180 * keep) continue;
    const side = dir || p.facing, back = ax > 14 && Math.sign(dx) !== side ? (dir ? 110 : 50) : 0;
    let d = Math.hypot(ax, dy * 1.6) + back - (e === T ? 24 : 0);
    if (d >= bd) continue;
    blocked(sc.world, p, e) && (d += 600);
    d < bd && ((bd = d), (best = e));
  }
  TOUCH.target = best;
  return best ? { x: best.cx, y: best.cy } : null;
}
// 주인공과 적 사이가 벽 · 바닥으로 막혔나: 몸 가운데끼리 · 머리끼리 두 줄 중 하나라도 트였으면 보인다 (적마다 0.15초에 한 번만 잰다)
function blocked(w, p, e) {
  if (!w?.solidAtPx) return !1;
  const now = performance.now();
  if (e._tbT > now) return e._tb;
  const pt = p.body.y - (p.body.h ?? 22) + 2, et = e.body.y - (e.body.h ?? 20) + 2, dx = e.cx - p.cx;
  const open = (a, b) => {
    const n = Math.ceil(Math.hypot(dx, b - a) / 8);
    for (let i = 1; i < n; i++) if (w.solidAtPx(p.cx + (dx * i) / n, a + ((b - a) * i) / n)) return !1;
    return !0;
  };
  e._tbT = now + 150;
  return (e._tb = !open(p.cy, e.cy) && !open(pt, et));
}

const scn = () => window.__game?.scene;
const curPlayer = () => {
  const sm = scn();
  return sm?.isActive("Run") ? sm.getScene("Run")?.player : sm?.isActive("Hub") ? sm.getScene("Hub")?.player : null;
};
// 무기 바꾸기: 지금 칸의 반대
const swapWeapon = () => K.vPress(curPlayer()?.weapons?.slot === 0 ? "weapon2" : "weapon1", !0);
// 한 번 누름 (다음 몇 프레임 안에 장면이 읽는다)
const tapAct = (id) => (K.vPress(id, !0), setTimeout(() => K.vPress(id, !1), 90));
// 원거리 무기(활 · 지팡이): 공격 단추를 끌어 조준하고 손을 떼면 쏜다
const rangedNow = () => {
  const k = curPlayer()?.weapons?.def?.kind;
  return k === "ranged" || k === "magic";
};
// 공격을 끌어 조준할 뜻이 있는 무기인가: 무언가 쏘는 무기만 (휘두르는 무기는 끌어도 화살이 없다, 12/19)
const shootsNow = () => rangedNow() || !!curPlayer()?.weapons?.def?.combo?.[0]?.projectile;

export function initTouch(opts = {}) {
  if (typeof window === "undefined") return;
  const coarse = window.matchMedia?.("(pointer: coarse)")?.matches;
  const touchCap = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  const rot = document.createElement("div");
  rot.id = "rot";
  rot.innerHTML = `<div class="ph"></div><div>화면을 가로로 돌려 주세요</div>`;
  document.body.appendChild(rot);

  const root = document.createElement("div");
  root.id = "tc";
  document.body.appendChild(root);
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  defs.setAttribute("width", "0");
  defs.setAttribute("height", "0");
  defs.style.position = "absolute";
  defs.innerHTML = `<defs><linearGradient id="tcIco" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="28"><stop offset="0" stop-color="#fffaf0"/><stop offset=".5" stop-color="#ece0c4"/><stop offset="1" stop-color="#b89a68"/></linearGradient><linearGradient id="tcLock" gradientUnits="userSpaceOnUse" x1="0" y1="5" x2="0" y2="27"><stop offset="0" stop-color="#e9e6de"/><stop offset=".45" stop-color="#a9a597"/><stop offset=".55" stop-color="#8c8778"/><stop offset="1" stop-color="#5d594d"/></linearGradient></defs>`;
  root.appendChild(defs);

  window.__touch = TOUCH; // 시험 손잡이
  let enabled = !1;
  const enable = () => {
    if (enabled) return;
    enabled = !0;
    TOUCH.active = !0;
    K.setTouchAim(!0);
    document.body.classList.add("touch");
  };

  // ── 조이스틱 → 왼쪽 · 오른쪽 · 위 · 아래 행동 ──
  const zone = document.createElement("div");
  zone.className = "zone play";
  const base = document.createElement("div");
  base.className = "base idle";
  const knob = document.createElement("div");
  knob.className = "knob idle";
  zone.append(base, knob);
  root.appendChild(zone);
  let stick = null, home = { x: 0, y: 0 };
  const dirs = { left: !1, right: !1, up: !1, down: !1 };
  const setDir = (id, on) => dirs[id] !== on && ((dirs[id] = on), K.vPress(id, on));
  const stickHome = () => {
    const h = zone.clientHeight, v = unitPx() * CFG.size * BASE;
    const x = JOY.cx * v, y = h - JOY.cb * v;
    home = { x, y };
    for (const el of [base, knob]) (el.style.left = x + "px"), (el.style.top = y + "px"), el.classList.add("idle");
  };
  const stickSet = (cx, cy) => {
    const R = unitPx() * 11 * JOY.k * CFG.size * BASE;
    let dx = cx - stick.x, dy = cy - stick.y;
    const d = Math.hypot(dx, dy);
    if (d > R) (dx *= R / d), (dy *= R / d);
    knob.style.left = stick.x + dx + "px";
    knob.style.top = stick.y + dy + "px";
    const ax = dx / R, ay = dy / R;
    setDir("left", ax < -0.35);
    setDir("right", ax > 0.35);
    setDir("up", ay < -0.62);
    setDir("down", ay > 0.62);
  };
  zone.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (stick) return;
    // 조이스틱 자리 안은 늘 조이스틱 — 아래 HUD 칸(기술 · 무기 · 소모품)이 엄지에 눌리지 않게 (12/14)
    zone.setPointerCapture?.(e.pointerId);
    const r = zone.getBoundingClientRect();
    // 고정이면 늘 같은 자리가 가운데 (누른 곳으로 바로 기운다) · 아니면 누른 자리에 생긴다
    stick = CFG.fixed ? { id: e.pointerId, x: home.x, y: home.y, r } : { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top, r };
    for (const el of [base, knob]) (el.style.left = stick.x + "px"), (el.style.top = stick.y + "px"), el.classList.remove("idle");
    stickSet(e.clientX - r.left, e.clientY - r.top);
  });
  zone.addEventListener("pointermove", (e) => {
    if (!stick || e.pointerId !== stick.id) return;
    e.preventDefault();
    stickSet(e.clientX - stick.r.left, e.clientY - stick.r.top);
  });
  // 조이스틱을 쓰는 중 · 막 놓은 뒤 0.35초는 그 근처(왼쪽 창 단추 · HUD 칸)를 누르지 않는다 — 엄지가 미끄러져 귀환 · 가방이 눌리던 것 (12/14)
  let stickOffT = -1e9;
  const nearStickBusy = () => !!stick || performance.now() - stickOffT < 350;
  const stickEnd = (e) => {
    if (e && (!stick || e.pointerId !== stick.id)) return;
    stick && (stickOffT = performance.now());
    stick = null;
    for (const k in dirs) setDir(k, !1);
    stickHome();
  };
  zone.addEventListener("pointerup", stickEnd);
  zone.addEventListener("pointercancel", stickEnd);

  // ── 끌어 조준 화살 · 취소 ✕ 자리 · 대상 꺾쇠 ──
  const NS = "http://www.w3.org/2000/svg";
  const aimSvg = document.createElementNS(NS, "svg");
  aimSvg.setAttribute("class", "aimv");
  aimSvg.innerHTML = `<defs><linearGradient id="tcaimg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2c8" stop-opacity=".15"/><stop offset=".7" stop-color="#ffe3a0" stop-opacity=".6"/><stop offset="1" stop-color="#fff6d8" stop-opacity=".95"/></linearGradient></defs>
    <ellipse class="foot" fill="none" stroke="#ffe3a0" stroke-opacity=".75" stroke-width="2" stroke-dasharray="5 4"/>
    <path class="dots" fill="none" stroke="#f4f7ff" stroke-opacity=".42" stroke-linecap="round"/>
    <g class="arw"><path class="shaft" fill="url(#tcaimg)" stroke="#fff0c0" stroke-opacity=".8" stroke-width="1.2" stroke-linejoin="round"/></g>`;
  root.appendChild(aimSvg);
  const xz = document.createElement("div");
  xz.className = "xz";
  xz.innerHTML = svg("close");
  root.appendChild(xz);
  const overX = (cx, cy) => {
    const r = xz.getBoundingClientRect();
    return r.width > 0 && Math.hypot(cx - (r.left + r.width / 2), cy - (r.top + r.height / 2)) < r.width * 0.75;
  };
  const tgt = document.createElement("div");
  tgt.className = "tgt";
  tgt.innerHTML = "<i></i><i></i><i></i><i></i>";
  root.appendChild(tgt);
  // 화면 자리는 0.3초마다만 다시 잰다 (매 프레임 재면 브라우저가 배치를 다시 계산해 느려진다)
  let cr = null, crT = 0;
  const crect = () => {
    const n = performance.now();
    (!cr || n - crT > 300) && ((cr = canvas()?.getBoundingClientRect() ?? null), (crT = n));
    return cr;
  };
  addEventListener("resize", () => (cr = null));
  // 월드 좌표 → 화면(CSS) 좌표
  const w2c = (sc, x, y) => {
    const cam = sc?.cameras?.main, r = crect();
    if (!cam || !r?.width) return null;
    const k = r.width / VIEW.w;
    return { x: r.left + (x - cam.worldView.x) * cam.zoom * k, y: r.top + (y - cam.worldView.y) * cam.zoom * k, s: cam.zoom * k };
  };
  // 매 프레임: 화살을 주인공에 붙이고 · 고른 대상에 꺾쇠
  function drawAim(mode) {
    const sm = scn(), sc = mode === "run" ? sm?.getScene("Run") : mode === "hub" ? sm?.getScene("Hub") : null, p = sc?.player;
    const T = TOUCH.target;
    const P = alive(T) && mode === "run" ? w2c(sc, T.cx, T.cy) : null;
    if (P) {
      const w = Math.max(16, (T.body.w ?? 16) + 10) * P.s, h = Math.max(18, (T.body.h ?? 20) + 10) * P.s;
      tgt.style.left = P.x + "px";
      tgt.style.top = P.y + "px";
      tgt.style.width = w + "px";
      tgt.style.height = h + "px";
    }
    tgt.classList.toggle("on", !!P);
    tgt.classList.toggle("pick", !!(P && TOUCH.aimDir));
    if (!root.classList.contains("aiming") || !p) return;
    const c = w2c(sc, p.cx, p.cy);
    if (!c) return;
    const D = TOUCH.aimDir;
    // 취소 자세(단추 위 · ✕ 위)면 화살을 숨긴다
    const dots = aimSvg.querySelector(".dots"), foot = aimSvg.querySelector(".foot");
    if (!D) return void (aimSvg.querySelector(".shaft").setAttribute("d", ""), dots.setAttribute("d", ""));
    // 활류 끌어 쏘기: 앵그리버드처럼 옅은 점 줄만 (화살 · 발밑 고리 없음)
    foot.style.display = TOUCH.free ? "none" : "";
    if (TOUCH.free) {
      const a = 14 * c.s, b = 150 * c.s;
      aimSvg.querySelector(".shaft").setAttribute("d", "");
      dots.setAttribute("stroke-width", (3 * c.s).toFixed(1));
      dots.setAttribute("stroke-dasharray", `0 ${(11 * c.s).toFixed(1)}`);
      return void dots.setAttribute("d", `M${(c.x + D.x * a).toFixed(1)} ${(c.y + D.y * a).toFixed(1)} L${(c.x + D.x * b).toFixed(1)} ${(c.y + D.y * b).toFixed(1)}`);
    }
    dots.setAttribute("d", "");
    // 대상이 잡혔으면 화살 끝을 대상까지, 아니면 기본 사거리
    let L = 150 * c.s;
    if (P && TOUCH.aimDir) L = Math.max(40 * c.s, Math.hypot(P.x - c.x, P.y - c.y) - 6 * c.s);
    const n = { x: -D.y, y: D.x }, at = (t, w) => [c.x + D.x * t + n.x * w, c.y + D.y * t + n.y * w];
    const s0 = 12 * c.s, hw = 3.2 * c.s, hh = 8 * c.s, hl = 16 * c.s;
    const pts = [at(s0, hw), at(L - hl, hw), at(L - hl, hh), at(L, 0), at(L - hl, -hh), at(L - hl, -hw), at(s0, -hw)];
    aimSvg.querySelector(".shaft").setAttribute("d", "M" + pts.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join(" L") + " Z");
    const f = aimSvg.querySelector(".foot");
    f.setAttribute("cx", c.x.toFixed(1));
    f.setAttribute("cy", (c.y + 9 * c.s).toFixed(1));
    f.setAttribute("rx", (14 * c.s).toFixed(1));
    f.setAttribute("ry", (4.5 * c.s).toFixed(1));
  }

  // ── 공격 단추 = 상호작용 단추 (12/19): 가까이에 열 것 · 들어갈 곳 · 말 걸 사람이 있으면 그림이 손으로 바뀌고, 누르면 상호작용한다
  //   적이 코앞이면 공격 그대로 (싸우는 중에 상자가 공격을 막지 않게)
  const ATK = BTN.find((B) => B.id === "atk");
  let intOn = null;
  const intFind = (mode) => {
    const sm = scn();
    if (mode === "hub") return sm?.getScene("Hub")?.near ?? null;
    const sc = mode === "run" && sm?.getScene("Run"), p = sc?.player;
    if (!p || p.dead) return null;
    const o = sc.evm?.nearest, t = o?.alive && o.interact && o.prompt ? o : sc.fr?.pickNear?.mine ? sc.fr.pickNear : null;
    return t && !(sc.enemies ?? []).some((e) => alive(e) && Math.abs(e.cx - p.cx) < 130 && Math.abs(e.cy - p.cy) < 60) ? t : null;
  };
  const intTick = (mode) => {
    const B = ATK;
    if (!B?.el || [...held.values()].includes(B)) return; // 누르고 있는 동안에는 바꾸지 않는다
    const t = intFind(mode), was = !!intOn;
    intOn = t;
    if (!!t === was) return;
    B.el.classList.toggle("int", !!t);
    B.el.innerHTML = svg(t ? "int" : B.ic);
  };
  const intPress = (B) => {
    walk = null;
    B.drag = { int: intOn };
    B.el.classList.add("dn");
    navigator.vibrate?.(8);
    K.vPress("interact", !0);
  };
  // 살짝 눌렀다 떼도 상자 · 채집은 끝까지 (움직이면 그만) — 이어 쥐는 일은 walkTick이 한다
  const intRelease = (B, D) => {
    B.el.classList.remove("dn");
    const sc = scn()?.getScene("Run");
    if (lastMode === "run" && D.int.interact) walk = { sc, obj: D.int, hold: performance.now(), dir: 0 };
    else K.vPress("interact", !1);
  };

  // ── 버튼 ──
  const held = new Map(); // pointerId → btn
  const press = (B, on) => {
    if (on && B.id === "rcl" && lastMode === "hub") return; // 거점: 귀환 못 함
    B.el.classList.toggle("dn", on);
    if (B.act) K.vPress(B.act, on);
    B.fn === "gear" && on && (globalThis.__fgGear = 1); // 톱니 = 일시정지 대신 설정 (engine/scenes/hud.js openPause)
    if (B.key) sendKey(on ? "keydown" : "keyup", B.key);
    if (on) navigator.vibrate?.(8);
  };
  const skItem = (i) => { const r = scn()?.getScene?.("Run"), h = r?.sys?.isActive() ? r : scn()?.getScene?.("Hub"); return h?.fr?.slotItems?.[curPlayer()?.skills?.slots?.[i]]; };
  // 기술 쓰기. 못 쓰는 기술(잠김 · 빈 칸 · 대기 중): 흔들고 짧게 두 번 떨림
  const useSkill = (B) => {
    const el = B.el;
    if (el.classList.contains("lock") || el.classList.contains("empty") || B.cdT) {
      TOUCH.aimDir = null;
      el.classList.remove("no"), void el.offsetWidth, el.classList.add("no");
      return navigator.vibrate?.([14, 30, 14]), !1;
    }
    tapAct(B.act);
    navigator.vibrate?.(12);
    return !0;
  };
  for (const B of BTN) {
    const el = document.createElement("div");
    el.className = "b " + B.cls;
    el.dataset.id = B.id;
    el.innerHTML = svg(B.ic) + (B.id === "spc" ? `<i class="wi"></i>` : "") + (B.sk !== void 0 || B.id === "spc" ? `<div class="cd"></div>` : "");
    B.cd = el.querySelector(".cd");
    const u = (n) => `calc(${n.toFixed(2)} * var(--u) * var(--ts))`;
    el.style.width = el.style.height = u(B.s);
    if (B.l !== void 0) el.style.left = `calc(${u(B.l)} + env(safe-area-inset-left,0px))`;
    else el.style.right = `calc(${u(B.r)} + env(safe-area-inset-right,0px))`;
    // 위에서 잰 창 단추는 크기와 상관없이 같은 간격으로 (크게 해도 겹치지 않게 간격도 같이 늘린다)
    if (B.t !== void 0) el.style.top = `calc(${u(B.t)} + env(safe-area-inset-top,0px))`;
    else el.style.bottom = `calc(${u(B.b)} + env(safe-area-inset-bottom,0px))`;
    B.el = el;
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      if ([...held.values()].includes(B)) return;
      if (B.l !== void 0 && nearStickBusy()) return;
      held.set(e.pointerId, B);
      if (B.id === "atk" && intOn) return void intPress(B);
      const r = el.getBoundingClientRect();
      B.drag = { x0: e.clientX, y0: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2, rad: r.width / 2, aim: !1, rng: B.id === "atk" && lastMode === "run" && rangedNow() };
      // 쏘는 무기도 노린 적이 있으면 조준 없이 누르는 즉시 쏜다 (누르고 있으면 계속) · 끌면 그때부터 직접 조준 (12/19)
      B.drag.auto = B.drag.rng && alive(TOUCH.target);
      B.drag.noAim = B.id === "atk" && !shootsNow();
      TOUCH.free = B.drag.rng && !B.drag.auto;
      // 기술 · 원거리 공격은 손을 뗄 때 쓴다 (끌어 조준할 수 있게) · 나머지는 누르는 즉시
      //   조준이 뜻 없는 기술(aimneed.js)은 누르는 즉시 쓰고, 끌어도 화살 · 취소가 나오지 않는다 (12/19)
      if (B.sk !== void 0 && !needAim(skItem(B.sk))) return (B.drag.now = !0), el.classList.add("dn"), useSkill(B);
      B.sk !== void 0 || (B.drag.rng && !B.drag.auto) ? (el.classList.add("dn"), navigator.vibrate?.(8)) : press(B, !0);
    });
    el.addEventListener("pointermove", (e) => {
      const D = B.drag;
      if (!D || D.int || D.now || D.noAim || held.get(e.pointerId) !== B || !(B.sk !== void 0 || B.id === "atk")) return;
      const dx = e.clientX - D.cx, dy = e.clientY - D.cy, far = Math.hypot(e.clientX - D.x0, e.clientY - D.y0) > (B.sk !== void 0 ? Math.max(24, D.rad * 0.95) : D.auto ? Math.max(34, D.rad * 0.9) : 24); // 엄지가 조금 밀린 것은 조준이 아니다 (자동 조준이 풀리던 것 12/19)
      if (!D.aim && far) {
        D.auto && (press(B, !1), (D.auto = !1), (TOUCH.free = !0), el.classList.add("dn"));
        D.aim = !0;
        B.sk !== void 0 && (el.classList.add("aim"), root.classList.add("xon"));
        root.classList.add("aiming");
        navigator.vibrate?.(6);
      }
      if (!D.aim) return;
      const d = Math.hypot(dx, dy);
      // 단추 위로 돌아오면 취소 자세 (화살이 흐려진다)
      D.back = (B.sk !== void 0 || D.rng) && d < D.rad * 1.05;
      D.x = !D.back && overX(e.clientX, e.clientY);
      xz.classList.toggle("hot", !!D.x);
      aimSvg.classList.toggle("off", D.back || D.x);
      TOUCH.aimDir = d > 4 && !D.back && !D.x ? { x: dx / d, y: dy / d } : null;
    });
    const up = (e) => {
      if (held.get(e.pointerId) !== B) return;
      held.delete(e.pointerId);
      const D = B.drag;
      B.drag = null;
      if (D?.int) return intRelease(B, D);
      if (D?.now) return el.classList.remove("dn");
      // 취소 판정은 ✕ 자리가 아직 보일 때 · 놓은 자리로 다시 (마지막 움직임을 놓쳐도)
      const cancel = !!D?.aim && (B.sk !== void 0 || D.rng) && (D.back || D.x || overX(e.clientX, e.clientY) || Math.hypot(e.clientX - D.cx, e.clientY - D.cy) < D.rad * 1.05);
      if (B.id === "atk" || B.sk !== void 0) aimEnd();
      if (B.sk === void 0 && (!D?.rng || D.auto)) return press(B, !1), B.id === "atk" && (TOUCH.aimDir = null);
      el.classList.remove("dn", "aim");
      if (e.type === "pointercancel" || cancel) return (TOUCH.aimDir = null), navigator.vibrate?.([10, 40, 10]);
      D?.aim || (TOUCH.aimDir = null);
      // 못 쓴 기술(쿨타임 · 마나)도 조준은 거둔다 — 끈 방향이 그대로 남아 자동 조준이 꺼져 있던 것 (12/19)
      if (!useSkill(B)) return (TOUCH.aimDir = null), void (TOUCH.free = !1);
      // 조준 방향은 기술이 읽을 때까지 잠깐 남긴다
      D?.aim && setTimeout(() => !aimingNow() && ((TOUCH.aimDir = null), (TOUCH.free = !1)), 220);
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    root.appendChild(el);
  }

  const aimingNow = () => [...held.values()].some((B) => B.drag?.aim);
  function aimEnd() {
    if (aimingNow()) return;
    root.classList.remove("aiming", "xon");
    xz.classList.remove("hot");
    aimSvg.classList.remove("off");
  }
  const releaseAll = () => {
    for (const [id, B] of held) B.drag?.int ? (K.vPress("interact", !1), B.el.classList.remove("dn"), (B.drag = null), held.delete(id)) : (B.sk === void 0 && !(B.drag?.rng && !B.drag.auto) ? press(B, !1) : B.el.classList.remove("dn", "aim")), (B.drag = null), held.delete(id);
    TOUCH.aimDir = null;
    TOUCH.free = !1;
    aimEnd();
    stickEnd();
    K.vReleaseAll();
  };

  // ── HUD 칸 탭 (탐험 중 · 창이 닫혀 있을 때): 기술 · 무기 · 소모품 · 작은 지도 ──
  const canvas = () => window.__game?.canvas;
  const toGame = (cx, cy) => {
    return cssToGame(cx, cy, canvas());
  };
  const hit = (o, g, pad = 3) => {
    if (!o?.active || !o.visible || o.__anc === 10) return !1; // 10 = 숨긴 HUD 칸 (view.js)
    const b = o.getBounds?.(); // 화면 끝에 붙어 그려지는 자리 · 크기 (view.js)
    if (!b) return !1;
    const p = anchorPt(o, b.x, b.y), q = anchorPt(o, b.right, b.bottom);
    return g.x >= p.x - pad && g.x <= q.x + pad && g.y >= p.y - pad && g.y <= q.y + pad;
  };
  function hudTap(cx, cy) {
    if (lastMode !== "run" || nearStickBusy()) return !1;
    const hud = scn()?.getScene("Hud"), g = toGame(cx, cy);
    if (!hud?.sys?.isActive() || !g) return !1;
    for (let i = 0; i < 3; i++) if (hit(hud.sSlots?.[i]?.bg, g)) return tapAct("skill" + (i + 1)), navigator.vibrate?.(8), !0;
    if (hit(hud.wSlots?.[0]?.bg, g)) return swapWeapon(), setTimeout(() => (K.vPress("weapon1", !1), K.vPress("weapon2", !1)), 90), navigator.vibrate?.(8), !0;
    for (let i = 0; i < 4; i++) if (hit(hud.frUse?.[i]?.bg, g, 2)) return tapAct("use" + (i + 1)), navigator.vibrate?.(8), !0;
    if (hud.frMiniBg && hit(hud.frMiniBg, g, 0)) return tapAct("map"), !0;
    return !1;
  }

  // ── 게임 화면 터치 → 마우스 ──
  //   탭 = 좌클릭 · 끌기 = 좌끌기 · 길게(0.5초) = 우클릭(이어 끌면 우끌기: 쌓인 것 절반 집기) · 목록 안 위아래 쓸기 = 휠 · 두 손가락 = 휠(확대 · 축소)
  const mouse = (type, cx, cy, button = 0, buttons = 0) => {
    const c = canvas();
    if (!c) return;
    const e = new MouseEvent(type, { clientX: cx, clientY: cy, screenX: cx, screenY: cy, button, buttons, bubbles: !0, cancelable: !0, view: window });
    e.__tc = 1;
    c.dispatchEvent(e);
  };
  const wheel = (cx, cy, dy) => {
    const c = canvas();
    if (!c) return;
    const e = new WheelEvent("wheel", { clientX: cx, clientY: cy, deltaX: 0, deltaY: dy, deltaMode: 0, bubbles: !0, cancelable: !0, view: window });
    e.__tc = 1;
    c.dispatchEvent(e);
  };
  const G = { id: null, mode: "", pinch: null, ids: new Set() };
  const clearT = () => (clearTimeout(G.t1), clearTimeout(G.t2));
  const moved = () => Math.hypot(G.x - G.x0, G.y - G.y0) > 9;
  const leftDown = () => (mouse("mousedown", G.x0, G.y0, 0, 1), (G.mode = "down"), G.x !== G.x0 || G.y !== G.y0 ? mouse("mousemove", G.x, G.y, 0, 1) : 0);
  const endSingle = () => {
    clearT();
    const out = G.out && !moved() && (G.mode === "wait" || G.mode === "down");
    G.out = !1;
    if (G.mode === "wait") mouse("mousedown", G.x0, G.y0, 0, 1), mouse("mouseup", G.x0, G.y0, 0, 0);
    else if (G.mode === "down") mouse("mouseup", G.x, G.y, 0, 0);
    else if (G.mode === "right") mouse("mouseup", G.x, G.y, 2, 0);
    else if (G.mode === "scroll" && G.zok) G.zs.z.drag("end", 0, G.zs.b);
    G.mode = "";
    // 창 바깥 빈 곳을 톡 누르면 창을 닫는다 (12/20) — 그 누름으로 이미 닫혔으면 그냥 둔다
    out && setTimeout(() => modeNow() === "modal" && (sendKey("keydown", "ESC"), setTimeout(() => sendKey("keyup", "ESC"), 80)), 50);
  };
  const onStart = (e) => {
    const c = canvas();
    if (!c) return;
    let mine = !1;
    for (const t of e.changedTouches) {
      if (t.target !== c) continue;
      mine = !0;
      G.ids.add(t.identifier);
      if (G.pinch) continue;
      if (G.id === null) {
        Object.assign(G, { id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY });
        if (tapWorld(t.clientX, t.clientY) || hudTap(t.clientX, t.clientY)) {
          G.mode = "hud";
          continue;
        }
        G.out = lastMode === "modal" && outside(scn(), toGame(t.clientX, t.clientY));
        TOUCH.hold = !1; // 창 단추를 누르고 있는 동안만 켜진다: 길게 눌러도 우클릭으로 바뀌지 않게 (iteminfo.js)
        mouse("mousemove", G.x0, G.y0, 0, 0);
        const g = toGame(G.x0, G.y0);
        const zs = g && inScroll(g.x, g.y);
        G.zs = zs;
        if (zs) (G.mode = "wait"), (G.sy = G.y0);
        else leftDown();
        // 목록 안: 잠깐(0.26초) 가만히 누르면 끌기(물건 옮기기)로
        G.t1 = setTimeout(() => G.mode === "wait" && !moved() && leftDown(), 260);
        // 길게 누르기 = 우클릭
        G.t2 = setTimeout(() => {
          if (TOUCH.hold || moved() || !(G.mode === "down" || G.mode === "wait")) return;
          G.mode === "down" && mouse("mouseup", G.x0, G.y0, 0, 0);
          mouse("mousedown", G.x0, G.y0, 2, 2);
          G.mode = "right";
          navigator.vibrate?.(18);
        }, 520);
      } else {
        // 두 번째 손가락: 하던 것을 끝내고 집기(확대 · 축소)로
        G.out = !1;
        endSingle();
        const a = [...e.touches].find((x) => x.identifier === G.id) ?? { clientX: G.x, clientY: G.y };
        G.pinch = { a: G.id, b: t.identifier, pa: { x: a.clientX, y: a.clientY }, pb: { x: t.clientX, y: t.clientY } };
        G.pinch.d0 = Math.hypot(G.pinch.pa.x - G.pinch.pb.x, G.pinch.pa.y - G.pinch.pb.y) || 1;
        G.mode = "pinch";
      }
    }
    if (mine) (e.preventDefault(), e.stopImmediatePropagation(), opts.resume?.());
  };
  const onMove = (e) => {
    let mine = !1;
    for (const t of e.changedTouches) {
      if (!G.ids.has(t.identifier)) continue;
      mine = !0;
      const P = G.pinch;
      if (P) {
        if (t.identifier === P.a) P.pa = { x: t.clientX, y: t.clientY };
        else if (t.identifier === P.b) P.pb = { x: t.clientX, y: t.clientY };
        else continue;
        const d = Math.hypot(P.pa.x - P.pb.x, P.pa.y - P.pb.y), mx = (P.pa.x + P.pb.x) / 2, my = (P.pa.y + P.pb.y) / 2;
        while (d / P.d0 > 1.3) (wheel(mx, my, -100), (P.d0 *= 1.3));
        while (d / P.d0 < 1 / 1.3) (wheel(mx, my, 100), (P.d0 /= 1.3));
        continue;
      }
      if (t.identifier !== G.id) continue;
      G.x = t.clientX;
      G.y = t.clientY;
      if (G.mode === "wait" && moved()) {
        if (Math.abs(G.y - G.y0) >= Math.abs(G.x - G.x0)) (G.mode = "scroll"), (G.zok = !!G.zs?.z.drag && G.zs.z.drag("start", 0, G.zs.b) !== !1), (G.ly = G.y);
        else leftDown();
      }
      if (G.mode === "scroll" && G.zok) {
        // 부드럽게: 손가락이 움직인 만큼 (게임 픽셀)
        const r = canvas()?.getBoundingClientRect(), k = (r?.height || VIEW.h) / VIEW.h;
        G.zs.z.drag("move", (G.y - G.ly) / k, G.zs.b);
        G.ly = G.y;
      } else if (G.mode === "scroll") {
        const r = canvas()?.getBoundingClientRect(), step = Math.max(8, (20 * (r?.height || VIEW.h)) / VIEW.h);
        while (G.sy - G.y >= step) (wheel(G.x0, G.y0, 100), (G.sy -= step));
        while (G.y - G.sy >= step) (wheel(G.x0, G.y0, -100), (G.sy += step));
      } else if (G.mode === "down") mouse("mousemove", G.x, G.y, 0, 1);
      else if (G.mode === "right") mouse("mousemove", G.x, G.y, 0, 2);
    }
    if (mine) (e.preventDefault(), e.stopImmediatePropagation());
  };
  const onEnd = (e) => {
    let mine = !1;
    for (const t of e.changedTouches) {
      if (!G.ids.has(t.identifier)) continue;
      mine = !0;
      G.ids.delete(t.identifier);
      if (G.pinch) {
        if (!G.ids.size) (G.pinch = null), (G.id = null), (G.mode = "");
        continue;
      }
      if (t.identifier === G.id) (endSingle(), (G.id = null));
    }
    if (mine) (e.preventDefault(), e.stopImmediatePropagation());
  };
  const opt = { capture: !0, passive: !1 };
  // 화면 어디서든 끌어도 브라우저가 가져가지 않게 (아래로 끌면 전체 화면이 풀리고 · 당겨서 새로 고침 · 확대 · 뒤로 가기 몸짓)
  //   단추 · 조이스틱은 포인터 이벤트로 받으니 터치 기본 동작을 막아도 된다
  document.addEventListener("touchmove", (e) => e.cancelable && e.preventDefault(), { passive: !1 });
  // ── 대상을 눌러 상호작용 (상호작용 단추 없음) — 거점 시설 · 탐험 상자 · 문 · 사람: 걸어가서 연다 ──
  const c2w = (sc, cx, cy) => {
    const cam = sc?.cameras?.main, r = canvas()?.getBoundingClientRect();
    if (!cam || !r?.width) return null;
    const k = (r.width / VIEW.w) * cam.zoom;
    return { x: cam.worldView.x + (cx - r.left) / k, y: cam.worldView.y + (cy - r.top) / k };
  };
  let walk = null;
  function tapWorld(cx, cy) {
    if ((lastMode !== "run" && lastMode !== "hub") || nearStickBusy()) return !1;
    const sc = scn()?.getScene(lastMode === "run" ? "Run" : "Hub"), p = sc?.player, w = c2w(sc, cx, cy);
    if (!p || !w) return !1;
    let obj = null;
    if (lastMode === "hub") {
      const fy = p.y + 30;
      for (const f of sc.facilities ?? []) if (Math.abs(w.x - f.x) < 52 && w.y > (f.labelY ?? fy - 140) - 40 && w.y < fy && (!obj || Math.abs(w.x - f.x) < Math.abs(w.x - obj.x))) obj = f;
    } else {
      // 상자 · 채집물: 넉넉하게 (12/16 넓힘) — 여럿이면 누른 곳에 가장 가까운 것
      let best = 1e9;
      for (const o of sc.evm?.objs ?? []) {
        if (!o.alive || !o.prompt || !o.interact) continue;
        const dx = Math.abs(w.x - o.x), dy = w.y - o.y, d = dx + Math.abs(dy) * 0.6;
        dx < 60 && dy > -80 && dy < 50 && d < best && ((best = d), (obj = o));
      }
    }
    if (!obj) return !1;
    walk = { sc, obj, x: obj.x, t: performance.now(), dir: 0 };
    navigator.vibrate?.(8);
    return !0;
  }
  function walkTick(mode) {
    const W = walk;
    if (!W) return;
    // 상자 · 채집: 다 열릴 때까지 상호작용을 쥐고 있는다 (탭 한 번으로 90ms만 눌러 여는 도중 끊기던 것, 12/16)
    if (W.hold) {
      const now = performance.now(), busy = W.obj.prompt === void 0 && W.obj.alive !== !1; // 여는 동안 이름표가 숨는다
      if (stick || mode !== "run" || now - W.hold > 12000 || (now - W.hold > 300 && !busy)) (K.vPress("interact", !1), (walk = null));
      return;
    }
    const p = W.sc.player, done = () => (W.dir && K.vPress(W.dir < 0 ? "left" : "right", !1), (walk = null));
    const px = p?.cx ?? p?.x, now = performance.now();
    Math.abs(px - (W.lx ?? -1e9)) > 2 && ((W.lx = px), (W.t = now)); // 막혀서 못 가면(1.5초 그대로) 그만
    if (stick || !p || (mode !== "run" && mode !== "hub") || now - W.t > 1500) return done();
    const dx = W.x - px, d = Math.abs(dx) > 16 ? Math.sign(dx) : 0;
    if (d !== W.dir) (W.dir && K.vPress(W.dir < 0 ? "left" : "right", !1), d && K.vPress(d < 0 ? "left" : "right", !0), (W.dir = d));
    if (d) return;
    const near = mode === "hub" ? W.sc.near === W.obj : W.sc.evm?.nearest === W.obj;
    if (near && mode === "run") return void (W.dir && K.vPress(W.dir < 0 ? "left" : "right", !1), (W.dir = 0), K.vPress("interact", !0), (W.hold = performance.now()));
    near && tapAct("interact");
    done();
  }
  document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: !1 }); // iOS 두 손가락 확대
  window.addEventListener("touchstart", onStart, opt);
  window.addEventListener("touchmove", onMove, opt);
  window.addEventListener("touchend", onEnd, opt);
  window.addEventListener("touchcancel", onEnd, opt);

  // ── 상태에 따라 보이기 ──
  let lastMode = "", tickN = 0;
  const modeNow = () => {
    const sm = scn();
    if (!sm) return "off";
    if (sm.isActive("Run") || sm.isPaused("Run")) {
      const hud = sm.getScene("Hud"), run = sm.getScene("Run");
      if (run?.dying || run?.player?.dead || (run?.frLoad && !run.frLoad.closing) || !run?.player) return "off"; // 로딩 중에는 단추를 숨긴다
      if (hud?.modalOpen || hud?.frBag || hud?.frMap || hud?.frDestiny || sm.isPaused("Run")) return "modal";
      return "run";
    }
    if (sm.isActive("Hub")) {
      const hub = sm.getScene("Hub");
      if (hub?.leaving) return "off";
      if (hub?.panelOpen || hub?.frDestiny || window.__FG?.hubBagOpen?.(hub)) return "modal";
      return "hub";
    }
    if (sm.isActive("Title") && sm.getScene("Title")?.panelOpen) return "modal";
    return "off";
  };
  // 단추에 지금 상태: 기술 그림 · 다시 쓰기 대기 · 상호작용할 것이 가까운가
  const ICON = new Map(); // 텍스처 키 → data URL
  const iconURL = (key) => {
    if (ICON.has(key)) return ICON.get(key);
    const tm = window.__game?.textures;
    let u = "";
    try { tm?.exists(key) && (u = tm.getBase64(key)); } catch {}
    u && ICON.set(key, u);
    return u;
  };
  // 무기 그림: 빈 둘레를 잘라 내 단추 한가운데에 (그림마다 손잡이 쪽 여백이 달라 치우쳐 보였다, 12/19)
  //   같은 계열 무기는 한 텍스처(w_계열)를 다시 그려 쓰므로 기억해 두지 않고 무기가 바뀔 때마다 새로 읽는다 (다른 무기 그림이 남던 것, 12/19)
  const weaponURL = (key) => {
    const tm = window.__game?.textures;
    if (!tm?.exists(key)) return "";
    const f = tm.get(key).get(), w = f.cutWidth, h = f.cutHeight, c = document.createElement("canvas");
    (c.width = w), (c.height = h);
    const g = c.getContext("2d");
    g.drawImage(f.source.image, f.cutX, f.cutY, w, h, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
    if (x1 < 0) return iconURL(key);
    const o = document.createElement("canvas");
    (o.width = x1 - x0 + 1), (o.height = y1 - y0 + 1);
    o.getContext("2d").drawImage(c, -x0, -y0);
    return o.toDataURL();
  };
  const SKB = BTN.filter((B) => B.sk !== void 0), SPC = BTN.find((B) => B.id === "spc");
  // 강공격 단추: 든 무기 그림 + 특수 동작 다시 쓰기 대기 (12/16)
  const cdPaint = (B, cd, mx) => {
    const f = cd > 0 ? Math.min(1, cd / Math.max(0.01, mx)) : 0, txt = cd > 0 ? (cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1)) : "";
    if (B.cdT === txt) return;
    B.cd.textContent = txt;
    B.cd.style.background = f > 0 ? `conic-gradient(rgba(0,0,0,0) 0 ${(1 - f) * 360}deg, rgba(4,5,8,.68) ${(1 - f) * 360}deg 360deg)` : "";
    B.cdT && !txt && (B.el.classList.remove("ready"), void B.el.offsetWidth, B.el.classList.add("ready"));
    B.cdT = txt;
  };
  function live(mode) {
    const p = curPlayer(), S = p?.skills, open = window.__save?.data?.skillSlots ?? 3;
    const W = p?.weapons, wid = W?.ids?.[W.slot ?? 0];
    if (SPC?.el) {
      const art = W?.def?.art;
      if (SPC.wid !== wid || SPC.art !== art || SPC.nm !== W?.def?.name) {
        (SPC.wid = wid), (SPC.art = art), (SPC.nm = W?.def?.name);
        const u = wid ? weaponURL("w_" + wid) : "";
        SPC.el.style.setProperty("--ico", u ? `url(${u})` : "none");
        SPC.el.classList.toggle("wico", !!u); // 건틀릿처럼 짧고 뭉툭한 그림은 단추를 꽉 채우니 조금 작게
        const im = new Image();
        im.onload = () => SPC.wid === wid && SPC.art === art && SPC.el.style.setProperty("--wi", im.naturalHeight < 1.35 * im.naturalWidth ? "19%" : "9%");
        u && (im.src = u);
      }
      let cd = 0, mx = 1;
      try { wid && ((mx = W.specialCooldownMax(wid)), (cd = mx > 0 ? W.specialCd?.[wid] ?? 0 : 0)); } catch {}
      cdPaint(SPC, cd, mx);
    }
    for (const B of SKB) {
      const i = B.sk, id = S?.slots?.[i], el = B.el, fr = scn()?.getScene?.(mode === "run" ? "Run" : "Hub")?.fr, none = id && fr?.slotItems && !fr.slotItems[id];
      const st = i >= open || none ? "lock" : id ? "" : "empty"; // 장비 안 낀 칸 = 자물쇠 (게임의 도트 자물쇠 그림을 기술 그림으로 쓰지 않는다)
      if (B.st !== st + id) {
        B.st = st + id;
        el.classList.toggle("lock", st === "lock");
        el.classList.toggle("empty", st === "empty");
        const u = id && !st ? iconURL("icon_s_" + id) : "";
        el.style.setProperty("--ico", u ? `url(${u})` : "none");
      }
      const cd = id && !st ? S.cds?.[i] ?? 0 : 0, mx = Math.max(0.01, S?.maxCds?.[i] ?? 1);
      const f = cd > 0 ? Math.min(1, cd / mx) : 0;
      const txt = cd > 0 ? (cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1)) : "";
      if (B.cdT !== txt) {
        B.cd.textContent = txt;
        B.cd.style.background = f > 0 ? `conic-gradient(rgba(0,0,0,0) 0 ${(1 - f) * 360}deg, rgba(4,5,8,.68) ${(1 - f) * 360}deg 360deg)` : "";
        B.cdT && !txt && (el.classList.remove("ready"), void el.offsetWidth, el.classList.add("ready")); // 다 차면 한 번 번쩍
        B.cdT = txt;
      }
    }
  }
  const CLS = { run: "on play run", hub: "on play hub", modal: "on modal", off: "" };
  const tick = () => {
    requestAnimationFrame(tick);
    if (!enabled) return;
    tickN++;
    const mode = modeNow();
    walkTick(mode);
    tickN % 4 === 0 && intTick(mode);
    if (mode !== lastMode) {
      releaseAll();
      walk = null;
      lastMode = mode;
      root.className = CLS[mode];
      stickHome();
      placeMenu();
    }
    tickN % 30 === 0 && placeMenu(); // HUD 묶음 폭이 바뀌면(버프 · 로딩 끝) 단추 줄도
    (mode === "run" || mode === "hub") && tickN % 3 === 0 && live(mode);
    drawAim(mode);
    // HUD의 키 글자(Q · E · R · Z …)는 터치에선 숨긴다 (칸을 바로 누른다)
    if (mode === "run" && tickN % 20 === 0) {
      const hud = scn()?.getScene("Hud");
      const hide = (o) => o?.visible && o.setVisible?.(!1);
      if (hud?.sys?.isActive()) {
        hud.sSlots?.forEach((s) => hide(s?.key));
        hud.frKeyBadges?.forEach(hide);
        hud.frUse?.forEach((o) => (hide(o.key), hide(o.badge)));
      }
    }
  };
  requestAnimationFrame(tick);
  // 알비온 모바일처럼 (12/14): HUD 왼쪽 아래 묶음(초상 · 체력 · 기술 칸 · 소모품)을 화면 왼쪽 위 끝으로 · 의뢰 목록은 그 아래 · 창 단추는 HUD 오른쪽 위 가로 줄
  //   옮김은 view.js 가장자리 카메라 (칸 2 = 왼쪽·아래 → 위로, 칸 0 = 왼쪽·위 의뢰 → HUD 아래로). 물체 좌표는 그대로라 판정도 맞다
  const MENU = BTN.filter((B) => B.l !== void 0);
  let clu = null, cluT = 0;
  // HUD 묶음(칸 2) · 의뢰 목록(칸 0)의 크기 — 탐험은 Hud 장면, 거점은 Hub 장면
  const cluster = () => {
    const now = performance.now();
    if (now - cluT < 400) return clu;
    cluT = now;
    const sm = scn(), h = sm?.getScene("Hud"), hub = sm?.getScene("Hub");
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, qx0 = 1e9, qx1 = -1e9, qy0 = 1e9;
    const qs = h?.sys?.isActive() ? h : hub?.sys?.isActive() ? hub : null;
    if (qs) for (const o of qs.children.list) {
      if (o.__anc !== 0 || !o.visible || o.type === "Graphics") continue;
      const b = o.getBounds?.();
      b && b.width > 0 && b.width < 400 && ((qx0 = Math.min(qx0, b.x)), (qx1 = Math.max(qx1, b.right)), (qy0 = Math.min(qy0, b.y)));
    }
    if (h?.sys?.isActive()) for (const o of h.children.list) {
      if (o.__anc !== 2 || !o.visible || o.__nb || o === h.frShade || !(o.alpha > 0.05)) continue; // __nb = 버프 줄
      const b = o.getBounds?.();
      b && b.width > 0 && ((x0 = Math.min(x0, b.x)), (x1 = Math.max(x1, b.right)), (y0 = Math.min(y0, b.y)), (y1 = Math.max(y1, b.bottom)));
    }
    // 왼쪽 위 기준 = 초상 테 (숨은 칸이 묶음 크기를 늘려 HUD가 떠 보이던 것)
    const rb = h?.frPortraitRing?.getBounds?.(), hb = h?.hpBar?.bg?.getBounds?.() ?? h?.hpBar?.fill?.getBounds?.();
    rb && ((x0 = rb.x), (y0 = Math.min(rb.y, hb?.y ?? rb.y)));
    clu = { hud: y1 > y0 ? { x0, x1, y0, y1 } : null, q: qx1 > qx0 ? { qx0, qx1, qy0 } : null };
    return clu;
  };
  const EDGE = 1.5; // HUD · 지도 · 의뢰가 화면 끝에서 떨어지는 거리 (게임 화면 픽셀) — 구석에 붙인다
  // 탐험 = Hud 장면 · 거점 = Hub 장면 (glue/hubhud.js가 같은 HUD를 그린다)
  const hudOrHub = () => {
    const sm = scn(), h = sm?.getScene("Hud"), b = sm?.getScene("Hub");
    return h?.sys?.isActive() ? h : b?.sys?.isActive() ? b : null;
  };
  const miniB = () => {
    const h = TOUCH.active && hudOrHub(), f = h?.frMiniFrame;
    return f?.visible ? f.getBounds() : null;
  };
  // HUD 묶음 = 왼쪽 위 구석
  setAnchorOffset(2, () => {
    if (!TOUCH.active) return null;
    const c = cluster()?.hud;
    return c ? { x: Math.round(EDGE - c.x0), y: Math.round(EDGE - c.y0) } : null;
  });
  // 조각 하나를 HUD_LAY 자리 · 폭으로: 그린 자리 = (좌표 + 옮김) × z (view.js)
  const fitTo = (L, b) => {
    if (!b || !(b.width > 0)) return null;
    const z = L.w / b.width, X = L.r !== void 0 ? VIEW.w - L.r - L.w : L.x;
    return { x: X / z - b.x, y: L.y / z - b.y, z };
  };
  // 초상 · 체력판 · 소모품 칸 (ui.js hudTopLayout 칸 11 · 12 · 13)
  let gb = {}, gbT = 0;
  const groupB = (c) => {
    const now = performance.now();
    if (now - gbT > 400) {
      gbT = now;
      gb = {};
      const h = hudOrHub();
      if (h)
        for (const o of h.children.list) {
          const a = o.__anc;
          if (a < 11 || a > 13 || !o.visible || o.__nb || !(o.alpha > 0.05) || o.type === "Sprite") continue; // 얼굴 그림은 틀(86px)이 테보다 커서 뺀다
          const b = o.getBounds?.();
          if (!b || !(b.width > 0)) continue;
          const q = (gb[a] ??= { x: 1e9, y: 1e9, r: -1e9, bt: -1e9 });
          (q.x = Math.min(q.x, b.x)), (q.y = Math.min(q.y, b.y)), (q.r = Math.max(q.r, b.right)), (q.bt = Math.max(q.bt, b.bottom));
        }
      for (const k in gb) gb[k].width = gb[k].r - gb[k].x;
    }
    return gb[c];
  };
  for (const [c, L] of [[11, HUD_LAY.medal], [12, HUD_LAY.bars], [13, HUD_LAY.uses]]) setAnchorOffset(c, () => (TOUCH.active ? fitTo(L, groupB(c)) : null));
  // 작은 지도 = 오른쪽 위 구석
  setAnchorOffset(6, () => fitTo(HUD_LAY.mini, miniB()));
  // 의뢰 목록 = 작은 지도 왼쪽 — 탐험 · 거점 같은 자리
  setAnchorOffset(0, () => {
    const c = TOUCH.active && cluster()?.q;
    if (!c) return null;
    // 의뢰는 크기를 바꾸지 않는다 — 작은 도트 글씨가 확대 · 축소로 깨진다 (12/16). 오른쪽 끝 · 위만 맞춘다
    const L = HUD_LAY.quest, right = VIEW.w - L.r;
    return { x: Math.round(right - c.qx1), y: Math.round(L.y - c.qy0) }; // 거점도 탐험과 같은 자리
  });
  function placeMenu() {
    const c = crect(), k = c?.width ? c.width / VIEW.w : 0, mb = miniB();
    const U = unitPx() * CFG.size * BASE;
    if (!c || !k) return;
    for (const B of MENU) {
      const el = B.el;
      if (!el || B.lay) continue;
      const L = HUD_LAY[B.id === "dst" ? "dst" : "gear"];
      // 탐험 · 거점 같은 자리 · 크기 (배치 도구 값, 12/16 통일)
      if (mb || TOUCH.active) {
        const x = L.r !== void 0 ? VIEW.w - L.r - L.w : L.x;
        el.style.width = el.style.height = `${(L.w * k).toFixed(1)}px`;
        el.style.left = `${(c.left + x * k).toFixed(1)}px`;
        el.style.top = `${(c.top + L.y * k).toFixed(1)}px`;
        continue;
      }
      // 거점: 운명 보드 = 왼쪽 위 구석 · 설정 = 오른쪽 위 구석
      const sz = B.s * U;
      el.style.width = el.style.height = `${sz.toFixed(1)}px`;
      el.style.left = `${(B.id === "dst" ? c.left + EDGE * k + U : c.left + (VIEW.w - EDGE) * k - sz - U).toFixed(1)}px`;
      el.style.top = `${(c.top + EDGE * k + U).toFixed(1)}px`;
    }
  }
  // 배치 도구 값이 있으면 그 자리 · 크기로
  function applyLay() {
    const u = (n) => `calc(${n.toFixed(2)} * var(--u) * var(--ts))`;
    for (const B of BTN) {
      const o = DEFAULT_LAY[B.id], el = B.el;
      if (!el || !o) continue;
      B.lay = o;
      el.style.width = el.style.height = u(o.s);
      (el.style.left = ""), (el.style.top = "");
      el.style.right = `calc(${u(o.r)} + env(safe-area-inset-right,0px))`;
      el.style.bottom = `calc(${u(o.b)} + env(safe-area-inset-bottom,0px))`;
    }
  }
  applyCfg = () => {
    applyLay();
    root.style.setProperty("--ts", String(CFG.size * BASE));
    root.style.setProperty("--u", unitPx() + "px");
    placeMenu();
    root.style.setProperty("--ta", String(CFG.alpha));
    stickHome();
    CFG.aim || (TOUCH.target = null);
  };
  applyCfg();

  // ── 첫 터치: 전체 화면 · 가로 고정 · 소리 켜기 ──
  const fullscreen = () => {
    const d = document.documentElement;
    if (document.fullscreenElement || !d.requestFullscreen) return;
    if (matchMedia("(display-mode: fullscreen)").matches) return; // 설치한 앱(PWA)은 이미 전체 화면 · 가로
    d.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation?.lock?.("landscape").catch(() => {})).catch(() => {});
  };
  const first = (e) => {
    if (e.pointerType !== "touch" && !coarse) return;
    enable();
    opts.resume?.();
    // 전체 화면은 손을 뗄 때만 허락된다(터치의 사용자 활성화). 나갔다 와도(풀려도) 다음 터치에 다시
    e.type === "pointerup" && fullscreen();
  };
  window.addEventListener("pointerdown", first, { capture: !0 });
  window.addEventListener("pointerup", first, { capture: !0 });
  if (coarse && touchCap) enable();
  const relayout = () => setTimeout(applyCfg, 60);
  window.addEventListener("resize", relayout);
  window.addEventListener("orientationchange", relayout);
  window.addEventListener("blur", releaseAll);
  document.addEventListener("visibilitychange", () => document.hidden && releaseAll());
}
