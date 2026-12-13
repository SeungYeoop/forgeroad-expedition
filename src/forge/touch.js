// 모바일 터치: 조작 버튼(행동을 keys.js에 바로 넣음) + 게임 화면 터치를 마우스로 바꾸기(탭 · 끌기 · 길게=우클릭 · 쓸기=휠 · 집기=확대) + HUD 칸 탭
//   조작 버튼은 키를 흉내 내지 않고 행동(attack · jump …)을 누른다 → 키를 바꿔도 그대로. ESC만 키 이벤트(엔진이 Phaser 키로 읽음)
import * as K from "./keys.js";

export const TOUCH = { active: !1 };

// ── 목록 스크롤 자리 (창이 등록): 이 안에서 위아래로 쓸면 휠로 바꾼다 ──
//   rect() → {x,y,w,h} · 그 배열 (게임 좌표) 또는 null(지금 없음). alive()가 거짓이 되거나 장면이 꺼지면 빠진다
const SCROLLS = new Set();
export function touchScroll(scene, rect, alive) {
  const z = { rect, alive };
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
    for (const b of [].concat(r ?? [])) if (b && gx >= b.x && gx <= b.x + b.w && gy >= b.y && gy <= b.y + b.h) return !0;
  }
  return !1;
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
  jump: `<path d="M7 17 L16 8 L25 17" /><path d="M7 25 L16 16 L25 25" opacity=".6"/>`,
  dash: `<path d="M4 11 H12 M2 16 H11 M4 21 H12" stroke-width="2.4" opacity=".75"/><path d="M14 8 L27 16 L14 24 Z" fill="currentColor"/>`,
  spc: `<path d="M16 3 L19 12.5 L29 16 L19 19.5 L16 29 L13 19.5 L3 16 L13 12.5 Z" fill="currentColor" stroke-width="1.2"/><circle cx="16" cy="16" r="3" fill="#2a2018" stroke="none"/>`,
  grd: `<path d="M16 3.5 L26.5 7.5 V15 C26.5 22 21.5 26.5 16 28.5 C10.5 26.5 5.5 22 5.5 15 V7.5 Z" fill="currentColor" fill-opacity=".22"/><path d="M16 8 V24 M10 13.5 H22" stroke-width="2.2"/>`,
  int: `<path d="M11 28 C8 25 7 21 7 17.5 V13 a1.7 1.7 0 0 1 3.4 0 V16 V7.5 a1.7 1.7 0 0 1 3.4 0 V15 V5.5 a1.7 1.7 0 0 1 3.4 0 V15 V7.5 a1.7 1.7 0 0 1 3.4 0 V16 V11 a1.7 1.7 0 0 1 3.4 0 V19 C24.6 24 22 28 18 28 Z" fill="currentColor" fill-opacity=".25" stroke-width="1.8"/>`,
  swap: `<path d="M7 13 A9.5 9.5 0 0 1 24.5 10.5"/><path d="M25.5 5 L25 11 L19 10.5"/><path d="M25 19 A9.5 9.5 0 0 1 7.5 21.5"/><path d="M6.5 27 L7 21 L13 21.5"/>`,
  bag: `<path d="M12 11 V9 a4 4 0 0 1 8 0 V11"/><path d="M7.5 11 H24.5 L26 27.5 H6 Z" fill="currentColor" fill-opacity=".25"/><path d="M11 17 H21" opacity=".7"/>`,
  dst: `<circle cx="16" cy="16" r="11" opacity=".55"/><path d="M16 6 L18 14 L26 16 L18 18 L16 26 L14 18 L6 16 L14 14 Z" fill="currentColor" stroke-width="1"/>`,
  rcl: `<path d="M8.5 27.5 V14 a7.5 7.5 0 0 1 15 0 V27.5"/><path d="M5 27.5 H27"/><path d="M16 23 a3.5 3.5 0 1 1 3.5 -3.5" opacity=".75"/>`,
  pause: `<rect x="9" y="8" width="4.5" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="18.5" y="8" width="4.5" height="16" rx="1" fill="currentColor" stroke="none"/>`,
  close: `<path d="M9 9 L23 23 M23 9 L9 23" stroke-width="3.2"/>`,
  lock: `<rect x="9" y="14" width="14" height="11" rx="1.5" fill="currentColor" fill-opacity=".3"/><path d="M12 14 V11 a4 4 0 0 1 8 0 V14"/>`,
};
const svg = (k) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${SVG[k]}</svg>`;

const CSS = `
#tc{position:fixed;inset:0;z-index:20;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:Galmuri11,monospace;display:none}
#tc.on{display:block}
#tc .b,#tc .zone{pointer-events:auto;touch-action:none}
/* 단추 = 강철 원반 + 쇠 테 + 옅은 금빛 테 (알비온 모바일) */
#tc .b{position:absolute;border-radius:50%;display:flex;align-items:center;justify-content:center;box-sizing:border-box;color:#ece3cf;
  background:radial-gradient(circle at 50% 28%,rgba(84,90,102,.9) 0%,rgba(38,41,49,.9) 52%,rgba(16,17,21,.92) 100%);
  box-shadow:0 0 0 .35vmin #0a0b0e,0 0 0 .75vmin rgba(150,136,104,.85),0 0 0 1.05vmin rgba(10,11,14,.85),inset 0 .5vmin .8vmin rgba(255,255,255,.16),inset 0 -.8vmin 1.2vmin rgba(0,0,0,.6),0 .8vmin 1.6vmin rgba(0,0,0,.45);
  transition:transform .06s,filter .06s,opacity .2s;opacity:.86}
#tc .b::after{content:"";position:absolute;inset:-18%;border-radius:50%} /* 누르는 자리는 그림보다 넓게 */
#tc .b svg{width:56%;height:56%;filter:drop-shadow(0 .3vmin 0 rgba(0,0,0,.75));pointer-events:none}
#tc .b.dn{transform:scale(.9);filter:brightness(1.35);opacity:1}
#tc .b.atk{background:radial-gradient(circle at 50% 30%,rgba(92,84,74,.94) 0%,rgba(44,38,34,.94) 55%,rgba(18,15,14,.95) 100%);
  box-shadow:0 0 0 .4vmin #0a0806,0 0 0 1.1vmin #b8924c,0 0 0 1.5vmin #2a1c0c,inset 0 .6vmin 1vmin rgba(255,240,200,.18),inset 0 -1vmin 1.6vmin rgba(0,0,0,.6),0 1vmin 2vmin rgba(0,0,0,.5);opacity:.92}
#tc .b.atk svg{width:66%;height:66%;filter:drop-shadow(0 .4vmin 0 rgba(0,0,0,.8))}
#tc .b.m{opacity:.8}
#tc .b.m svg{width:52%;height:52%}
/* 기술: 기술 그림이 원을 채운다 · 다시 쓰기 대기 = 시계 방향으로 걷히는 그늘 + 남은 초 */
#tc .b.sk{background-color:#15161a;background-size:118%;background-position:center;image-rendering:pixelated;
  box-shadow:0 0 0 .35vmin #0a0b0e,0 0 0 .8vmin rgba(196,170,112,.9),0 0 0 1.1vmin rgba(10,11,14,.85),inset 0 0 1.2vmin rgba(0,0,0,.75),0 .8vmin 1.6vmin rgba(0,0,0,.45);opacity:.94}
#tc .b.sk.empty{background-image:none!important;opacity:.45}
#tc .b.sk.lock{background-image:none!important;opacity:.4}
#tc .b.sk svg{display:none}
#tc .b.sk.lock svg{display:block;width:44%;height:44%}
#tc .b .cd{position:absolute;inset:0;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:4.2vmin;color:#fff;
  text-shadow:0 0 .5vmin #000,0 .3vmin 0 #000;pointer-events:none}
#tc .b.ready{animation:tcready .35s ease-out}
@keyframes tcready{0%{filter:brightness(2.2)}100%{filter:none}}
/* 상호작용: 가까이 무언가 있을 때만 빛난다 */
#tc .b.ctx{opacity:.32}
#tc .b.ctx.near{opacity:1;color:#ffe9a8;animation:tcglow 1.1s ease-in-out infinite}
@keyframes tcglow{0%,100%{box-shadow:0 0 0 .35vmin #0a0b0e,0 0 0 .8vmin #e0b860,0 0 1.2vmin .8vmin rgba(255,206,110,.55)}50%{box-shadow:0 0 0 .35vmin #0a0b0e,0 0 0 .8vmin #ffe39a,0 0 2.6vmin 1.4vmin rgba(255,214,120,.8)}}
#tc .zone{position:absolute;left:0;bottom:0;width:42vw;top:18vh}
#tc .base,#tc .knob{position:absolute;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%);transition:opacity .2s}
#tc .base{width:30vmin;height:30vmin;background:radial-gradient(circle,rgba(20,22,28,.05) 52%,rgba(20,22,28,.32) 70%,rgba(20,22,28,.12) 100%);
  box-shadow:0 0 0 .5vmin rgba(200,190,170,.28),inset 0 0 0 .3vmin rgba(0,0,0,.3)}
#tc .knob{width:14vmin;height:14vmin;background:radial-gradient(circle at 50% 30%,rgba(120,126,138,.9),rgba(40,43,52,.92) 70%);
  box-shadow:0 0 0 .4vmin #0a0b0e,0 0 0 .8vmin rgba(170,154,118,.8),inset 0 .5vmin .8vmin rgba(255,255,255,.2),0 .8vmin 1.4vmin rgba(0,0,0,.5)}
#tc .idle{opacity:.45}
#tc:not(.play) .play,#tc:not(.run) .runonly,#tc:not(.modal) .modalonly,#tc.nocancel .modalonly{display:none}
#rot{position:fixed;inset:0;z-index:30;background:#0b0a10;color:#e8d9a8;display:none;align-items:center;justify-content:center;
  flex-direction:column;gap:14px;font-family:Galmuri11,monospace;font-size:18px;text-align:center}
#rot .ph{width:46px;height:78px;border:3px solid #e8d9a8;border-radius:8px;animation:rot 1.8s ease-in-out infinite}
@keyframes rot{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(90deg)}}
@media (orientation:portrait){body.touch #rot{display:flex}}
`;

// 버튼 배치: 큰 공격 단추를 두고 두 겹 부채꼴 (vmin, 오른쪽 아래에서 잰 자리). a = 왼쪽(0°)에서 위로 잰 각도
//   안쪽 = 점프 · 특수 · 회피 (엄지가 공격에서 바로) · 바깥 = 막기 · 기술 셋 · 상호작용 · 무기
const C0 = [17, 17];
const ring = (r, a, s) => ({ r: C0[0] + r * Math.cos((a * Math.PI) / 180) - s / 2, b: C0[1] + r * Math.sin((a * Math.PI) / 180) - s / 2, s });
const BTN = [
  { id: "atk", ic: "sword", act: "attack", r: C0[0] - 12.5, b: C0[1] - 12.5, s: 25, cls: "atk play" },
  { id: "jump", ic: "jump", act: "jump", ...ring(24, -8, 16), cls: "play" },
  { id: "spc", ic: "spc", act: "special", ...ring(24, 42, 13), cls: "play" },
  { id: "dash", ic: "dash", act: "dash", ...ring(24, 92, 14), cls: "play" },
  { id: "grd", ic: "grd", act: "guard", ...ring(43, -6, 12), cls: "play runonly" },
  { id: "s1", ic: "lock", act: "skill1", sk: 0, ...ring(44, 15, 14), cls: "play sk" },
  { id: "s2", ic: "lock", act: "skill2", sk: 1, ...ring(44, 36, 14), cls: "play sk" },
  { id: "s3", ic: "lock", act: "skill3", sk: 2, ...ring(44, 57, 14), cls: "play sk" },
  { id: "int", ic: "int", act: "interact", ...ring(43, 79, 12.5), cls: "play ctx" },
  { id: "swap", ic: "swap", fn: "swap", ...ring(42, 101, 10), cls: "play m" },
  // 왼쪽 가장자리 세로 줄 (창) — 넓은 휴대폰에선 화면 옆 검은 여백 안. 지도는 오른쪽 위 작은 지도를 누른다
  { id: "pause", ic: "pause", key: "ESC", t: 3, l: 2.5, s: 10, cls: "play m" },
  { id: "bag", ic: "bag", act: "bag", t: 16, l: 2.5, s: 10, cls: "play m" },
  { id: "dst", ic: "dst", act: "destiny", t: 29, l: 2.5, s: 10, cls: "play m" },
  { id: "rcl", ic: "rcl", act: "recall", t: 42, l: 2.5, s: 10, cls: "play runonly m" },
  { id: "close", ic: "close", key: "ESC", t: 3, r: 3, s: 11, cls: "modalonly m" },
];

// 터치 자동 조준: 가까운 적 (조이스틱을 기울이면 그쪽만). 없으면 null → 보는 방향
export function touchAim(sc, p, dir) {
  if (!TOUCH.active || !p) return null;
  const L = [...(sc?.enemies ?? [])];
  sc?.boss && L.push(sc.boss);
  let best = null, bd = 1e9;
  for (const e of L) {
    if (!e || e.dead || e.removed) continue;
    const ex = e.cx, ey = e.cy;
    if (!Number.isFinite(ex) || !Number.isFinite(ey)) continue;
    const dx = ex - p.cx, dy = ey - p.cy;
    if (Math.abs(dx) > 240 || Math.abs(dy) > 150) continue;
    if (dir && Math.sign(dx) !== dir && Math.abs(dx) > 14) continue;
    const d = Math.hypot(dx, dy * 1.6) + (!dir && Math.sign(dx) !== p.facing ? 50 : 0);
    d < bd && ((bd = d), (best = e));
  }
  return best ? { x: best.cx, y: best.cy } : null;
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
  let stick = null;
  const dirs = { left: !1, right: !1, up: !1, down: !1 };
  const setDir = (id, on) => dirs[id] !== on && ((dirs[id] = on), K.vPress(id, on));
  const stickHome = () => {
    const h = zone.clientHeight, v = Math.min(innerWidth, innerHeight) / 100;
    const x = 21 * v, y = h - 21 * v;
    for (const el of [base, knob]) (el.style.left = x + "px"), (el.style.top = y + "px"), el.classList.add("idle");
  };
  const stickSet = (cx, cy) => {
    const R = (Math.min(innerWidth, innerHeight) / 100) * 12;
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
    // HUD 칸(기술 · 무기 · 소모품) 위면 조이스틱 대신 그 칸을 누른다
    if (hudTap(e.clientX, e.clientY)) return;
    zone.setPointerCapture?.(e.pointerId);
    const r = zone.getBoundingClientRect();
    stick = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top, r };
    for (const el of [base, knob]) (el.style.left = stick.x + "px"), (el.style.top = stick.y + "px"), el.classList.remove("idle");
    stickSet(stick.x, stick.y);
  });
  zone.addEventListener("pointermove", (e) => {
    if (!stick || e.pointerId !== stick.id) return;
    e.preventDefault();
    stickSet(e.clientX - stick.r.left, e.clientY - stick.r.top);
  });
  const stickEnd = (e) => {
    if (e && (!stick || e.pointerId !== stick.id)) return;
    stick = null;
    for (const k in dirs) setDir(k, !1);
    stickHome();
  };
  zone.addEventListener("pointerup", stickEnd);
  zone.addEventListener("pointercancel", stickEnd);

  // ── 버튼 ──
  const held = new Map(); // pointerId → btn
  const press = (B, on) => {
    B.el.classList.toggle("dn", on);
    if (B.act) K.vPress(B.act, on);
    if (B.key) sendKey(on ? "keydown" : "keyup", B.key);
    if (B.fn === "swap") on ? swapWeapon() : (K.vPress("weapon1", !1), K.vPress("weapon2", !1));
    if (on) navigator.vibrate?.(8);
  };
  for (const B of BTN) {
    const el = document.createElement("div");
    el.className = "b " + B.cls;
    el.dataset.id = B.id;
    el.innerHTML = svg(B.ic) + (B.sk !== void 0 ? `<div class="cd"></div>` : "");
    B.cd = el.querySelector(".cd");
    const u = (n) => `${n.toFixed(2)}vmin`;
    el.style.width = el.style.height = u(B.s);
    if (B.l !== void 0) el.style.left = `calc(${u(B.l)} + env(safe-area-inset-left,0px))`;
    else el.style.right = `calc(${u(B.r)} + env(safe-area-inset-right,0px))`;
    if (B.t !== void 0) el.style.top = `calc(${u(B.t)} + env(safe-area-inset-top,0px))`;
    else el.style.bottom = `calc(${u(B.b)} + env(safe-area-inset-bottom,0px))`;
    B.el = el;
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      if ([...held.values()].includes(B)) return;
      held.set(e.pointerId, B);
      press(B, !0);
    });
    const up = (e) => {
      if (held.get(e.pointerId) !== B) return;
      held.delete(e.pointerId);
      press(B, !1);
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    root.appendChild(el);
  }

  const releaseAll = () => {
    for (const [id, B] of held) press(B, !1), held.delete(id);
    stickEnd();
    K.vReleaseAll();
  };

  // ── HUD 칸 탭 (탐험 중 · 창이 닫혀 있을 때): 기술 · 무기 · 소모품 · 작은 지도 ──
  const canvas = () => window.__game?.canvas;
  const toGame = (cx, cy) => {
    const r = canvas()?.getBoundingClientRect();
    if (!r || !r.width) return null;
    return { x: ((cx - r.left) * 640) / r.width, y: ((cy - r.top) * 360) / r.height };
  };
  const hit = (o, g, pad = 3) => {
    if (!o?.active || !o.visible) return !1;
    const b = o.getBounds?.();
    return b && g.x >= b.x - pad && g.x <= b.right + pad && g.y >= b.y - pad && g.y <= b.bottom + pad;
  };
  function hudTap(cx, cy) {
    if (lastMode !== "run") return !1;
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
    if (G.mode === "wait") mouse("mousedown", G.x0, G.y0, 0, 1), mouse("mouseup", G.x0, G.y0, 0, 0);
    else if (G.mode === "down") mouse("mouseup", G.x, G.y, 0, 0);
    else if (G.mode === "right") mouse("mouseup", G.x, G.y, 2, 0);
    G.mode = "";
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
        if (hudTap(t.clientX, t.clientY)) {
          G.mode = "hud";
          continue;
        }
        mouse("mousemove", G.x0, G.y0, 0, 0);
        const g = toGame(G.x0, G.y0);
        if (g && inScroll(g.x, g.y)) (G.mode = "wait"), (G.sy = G.y0);
        else leftDown();
        // 목록 안: 잠깐(0.26초) 가만히 누르면 끌기(물건 옮기기)로
        G.t1 = setTimeout(() => G.mode === "wait" && !moved() && leftDown(), 260);
        // 길게 누르기 = 우클릭
        G.t2 = setTimeout(() => {
          if (moved() || !(G.mode === "down" || G.mode === "wait")) return;
          G.mode === "down" && mouse("mouseup", G.x0, G.y0, 0, 0);
          mouse("mousedown", G.x0, G.y0, 2, 2);
          G.mode = "right";
          navigator.vibrate?.(18);
        }, 520);
      } else {
        // 두 번째 손가락: 하던 것을 끝내고 집기(확대 · 축소)로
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
        if (Math.abs(G.y - G.y0) >= Math.abs(G.x - G.x0)) G.mode = "scroll";
        else leftDown();
      }
      if (G.mode === "scroll") {
        const r = canvas()?.getBoundingClientRect(), step = Math.max(8, (20 * (r?.height || 360)) / 360);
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
  window.addEventListener("touchstart", onStart, opt);
  window.addEventListener("touchmove", onMove, opt);
  window.addEventListener("touchend", onEnd, opt);
  window.addEventListener("touchcancel", onEnd, opt);

  // ── 상태에 따라 보이기 ──
  let lastMode = "", tickN = 0;
  const modeNow = () => {
    const sm = scn();
    if (!sm) return ["off", !0];
    if (sm.isActive("Run") || sm.isPaused("Run")) {
      const hud = sm.getScene("Hud"), run = sm.getScene("Run");
      if (run?.dying || run?.player?.dead) return ["off", !0];
      if (hud?.modalOpen || hud?.frBag || hud?.frMap || hud?.frDestiny || sm.isPaused("Run")) return ["modal", !hud?.cardMode];
      return ["run", !0];
    }
    if (sm.isActive("Hub")) {
      const hub = sm.getScene("Hub");
      if (hub?.leaving) return ["off", !0];
      if (hub?.panelOpen || hub?.frDestiny || window.__FG?.hubBagOpen?.(hub)) return ["modal", !0];
      return ["hub", !0];
    }
    if (sm.isActive("Title") && sm.getScene("Title")?.panelOpen) return ["modal", !0];
    return ["off", !0];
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
  const SKB = BTN.filter((B) => B.sk !== void 0), INT = BTN.find((B) => B.id === "int");
  function live(mode) {
    const p = curPlayer(), S = p?.skills, open = window.__save?.data?.skillSlots ?? 3;
    for (const B of SKB) {
      const i = B.sk, id = S?.slots?.[i], el = B.el, st = i >= open ? "lock" : id ? "" : "empty";
      if (B.st !== st + id) {
        B.st = st + id;
        el.classList.toggle("lock", st === "lock");
        el.classList.toggle("empty", st === "empty");
        const u = id && !st ? iconURL("icon_s_" + id) : "";
        el.style.backgroundImage = u ? `url(${u})` : "";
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
    let near = !1;
    if (mode === "run") {
      const run = scn()?.getScene("Run");
      near = !!(run?.fr?.pickNear || run?.evm?.nearest);
    } else near = !!scn()?.getScene("Hub")?.near;
    INT.el.classList.toggle("near", near);
  }
  const CLS = { run: "on play run", hub: "on play", modal: "on modal", off: "" };
  const tick = () => {
    requestAnimationFrame(tick);
    if (!enabled) return;
    const [mode, cancel] = modeNow();
    if (mode !== lastMode) {
      releaseAll();
      lastMode = mode;
      root.className = CLS[mode];
      stickHome();
    }
    root.classList.toggle("nocancel", !cancel);
    (mode === "run" || mode === "hub") && tickN % 3 === 0 && live(mode);
    // HUD의 키 글자(Q · E · R · Z …)는 터치에선 숨긴다 (칸을 바로 누른다)
    if (mode === "run" && ++tickN % 20 === 0) {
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

  // ── 첫 터치: 전체 화면 · 가로 고정 · 소리 켜기 ──
  const fullscreen = () => {
    const d = document.documentElement;
    if (document.fullscreenElement || !d.requestFullscreen) return;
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
  const relayout = () => setTimeout(stickHome, 60);
  window.addEventListener("resize", relayout);
  window.addEventListener("orientationchange", relayout);
  window.addEventListener("blur", releaseAll);
  document.addEventListener("visibilitychange", () => document.hidden && releaseAll());
}
