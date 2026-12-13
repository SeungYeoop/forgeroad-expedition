// 조작 키 표 (2026-12-10): 행동마다 키 두 개 · 바꾸기 · 기기에 저장 · 누름/막 누름/누를 때 부르기
//   키 이름은 물리 자리(e.code: KeyA · Digit1 · Space · ArrowLeft …), 마우스는 Mouse0(좌) · Mouse1(휠) · Mouse2(우) · Mouse3 · Mouse4
//   ESC는 일시정지·닫기 전용이라 표에 없다

const STORE = "forgeroad.keys";
// [id, 이름, 기본 [주, 보조], 묶음]
export const ACTIONS = [
  ["left", "왼쪽", ["KeyA", "ArrowLeft"], "이동"],
  ["right", "오른쪽", ["KeyD", "ArrowRight"], "이동"],
  ["up", "위 · 사다리", ["KeyW", "ArrowUp"], "이동"],
  ["down", "아래 · 내려가기", ["KeyS", null], "이동"],
  ["jump", "점프", ["Space", "KeyW"], "이동"],
  ["dash", "회피", ["ShiftLeft", "ShiftRight"], "전투"],
  ["guard", "막기", ["ArrowDown", "KeyS"], "전투"],
  ["attack", "공격", ["Mouse0", "KeyJ"], "전투"],
  ["special", "특수 동작", ["Mouse2", "KeyK"], "전투"],
  ["skill1", "기술 1", ["KeyQ", null], "전투"],
  ["skill2", "기술 2", ["KeyE", null], "전투"],
  ["skill3", "마법", ["KeyR", null], "전투"],
  ["weapon1", "무기 1", ["Digit1", null], "전투"],
  ["weapon2", "무기 2", ["Digit2", null], "전투"],
  ["interact", "상호작용 · 줍기", ["KeyF", null], "행동"],
  ["use1", "소모품 1", ["KeyZ", null], "행동"],
  ["use2", "소모품 2", ["KeyX", null], "행동"],
  ["use3", "소모품 3", ["KeyC", null], "행동"],
  ["use4", "소모품 4", ["KeyG", null], "행동"],
  ["bag", "가방", ["Tab", null], "창"],
  ["map", "지도", ["KeyM", null], "창"],
  ["destiny", "운명 보드", ["KeyV", null], "창"],
  ["recall", "귀환", ["KeyB", null], "창"],
  ["quest", "의뢰 목록", ["KeyL", null], "창"],
].map(([id, name, def, group]) => ({ id, name, def, group }));
const BY = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));
export const FIXED = new Set(["Escape"]);

// ── 지금 키 표 ──
let MAP = load();
function load() {
  const m = Object.fromEntries(ACTIONS.map((a) => [a.id, [...a.def]]));
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? "null");
    if (s && typeof s === "object") {
      for (const a of ACTIONS) Array.isArray(s[a.id]) && (m[a.id] = [s[a.id][0] ?? null, s[a.id][1] ?? null]);
      // 2026-12-11: 공격 J · 특수 K 보조 키 추가 (의뢰 목록 J → L). 옛 저장 키 표에 한 번만, 빈 자리 · 안 쓰는 키일 때만
      if (!s.v1211) {
        const used = (c) => ACTIONS.some((a) => m[a.id].includes(c));
        m.quest?.[0] === "KeyJ" && !used("KeyL") && (m.quest[0] = "KeyL");
        for (const [id, c] of [["attack", "KeyJ"], ["special", "KeyK"]]) m[id][1] === null && !used(c) && (m[id][1] = c);
      }
    }
  } catch {}
  return m;
}
const persist = () => { try { localStorage.setItem(STORE, JSON.stringify({ ...MAP, v1211: 1 })); } catch {} };
export const binding = (id) => MAP[id] ?? [null, null];
export const isDefault = () => ACTIONS.every((a) => a.def[0] === MAP[a.id][0] && a.def[1] === MAP[a.id][1]);
const listeners = new Set();
export const onChange = (fn) => (listeners.add(fn), () => listeners.delete(fn));
const changed = () => (persist(), listeners.forEach((f) => { try { f(); } catch {} }));
export function resetAll() {
  MAP = Object.fromEntries(ACTIONS.map((a) => [a.id, [...a.def]]));
  changed();
}
// id의 slot(0 주 · 1 보조)에 code를 넣는다. 다른 행동이 쓰던 키면 그 자리에 이 행동의 옛 키를 넘긴다(맞바꿈)
//   기본값에서 한 키를 두 행동이 같이 쓰는 경우(W = 위 · 점프)는 첫 자리만 맞바꾸고 나머지는 비운다
export function assign(id, slot, code) {
  if (!BY[id] || FIXED.has(code)) return !1;
  const old = MAP[id][slot];
  if (old === code) return !0;
  let swapped = !1;
  for (const a of ACTIONS)
    for (let s = 0; s < 2; s++) {
      if ((a.id === id && s === slot) || MAP[a.id][s] !== code) continue;
      if (a.id === id) MAP[id][s] = swapped ? null : old;
      else MAP[a.id][s] = swapped ? null : old;
      swapped = !0;
    }
  MAP[id][slot] = code;
  // 같은 행동 두 칸이 같아지면 보조를 비운다
  MAP[id][0] && MAP[id][0] === MAP[id][1] && (MAP[id][1] = null);
  changed();
  return !0;
}
export const clearSlot = (id, slot) => (BY[id] && ((MAP[id][slot] = null), changed()));

// ── 키 이름 (화면에 보이는 글) ──
const NAMES = { Space: "Space", Tab: "Tab", Enter: "Enter", Backspace: "Backspace", ShiftLeft: "Shift", ShiftRight: "오른 Shift", ControlLeft: "Ctrl", ControlRight: "오른 Ctrl", AltLeft: "Alt", AltRight: "오른 Alt", CapsLock: "CapsLock", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Mouse0: "좌클릭", Mouse1: "휠 클릭", Mouse2: "우클릭", Mouse3: "마우스 4", Mouse4: "마우스 5", Backquote: "`", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/", Insert: "Insert", Delete: "Delete", Home: "Home", End: "End", PageUp: "PageUp", PageDown: "PageDown" };
export function codeName(c) {
  if (!c) return "";
  if (NAMES[c]) return NAMES[c];
  let m = /^Key([A-Z])$/.exec(c) || /^Digit(\d)$/.exec(c);
  if (m) return m[1];
  if ((m = /^Numpad(.+)$/.exec(c))) return "숫자판 " + ({ Add: "+", Subtract: "-", Multiply: "*", Divide: "/", Decimal: ".", Enter: "Enter" }[m[1]] ?? m[1]);
  if (/^F\d+$/.test(c)) return c;
  return c;
}
// 행동의 키 이름 (주 키 · 보조 키). both=0 이면 주 키만 (없으면 보조)
export const keyName = (id, both = 0) => {
  const [a, b] = binding(id);
  return both ? [a, b].filter(Boolean).map(codeName).join(" · ") : codeName(a || b);
};

// ── 눌린 상태 ──
const DOWN = new Set(); // 지금 눌린 code
const PRESS = new Map(); // code → [누른 순번, 시각]
const SEEN = new Map(); // `${id}|${code}` → 마지막으로 읽은 순번
let SEQ = 0, CAP = null, CANVAS = null;
const STALE = 250; // 이보다 오래된 막 누름은 버린다 (창을 닫고 돌아왔을 때 묵은 누름이 터지지 않게)
const press = (code) => (DOWN.has(code) || PRESS.set(code, [++SEQ, performance.now()]), DOWN.add(code));
const bound = () => new Set(Object.values(MAP).flat().filter(Boolean));
let installed = !1;
// 한 번만: 창 전체 키 · 게임 화면 마우스. canvas = 게임 캔버스 (마우스는 화면 안에서 누른 것만)
export function install(canvas) {
  if (installed) return;
  (installed = !0), (CANVAS = canvas);
  window.addEventListener("keydown", (e) => {
    if (CAP) return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    press(e.code);
    bound().has(e.code) && e.code !== "Escape" && e.preventDefault();
    for (const h of HANDLERS) if (h.ids.some((id) => binding(id).includes(e.code)) && !e.repeat && h.ok()) h.fn(e);
  });
  window.addEventListener("keyup", (e) => (DOWN.delete(e.code)));
  window.addEventListener("blur", () => DOWN.clear());
  (canvas ?? window).addEventListener("mousedown", (e) => {
    if (CAP || e.__tc) return; // 터치를 바꾼 마우스(forge/touch.js)는 공격 · 특수로 치지 않는다
    const c = "Mouse" + e.button;
    press(c);
    for (const h of HANDLERS) if (h.ids.some((id) => binding(id).includes(c)) && h.ok()) h.fn(e);
  });
  window.addEventListener("mouseup", (e) => DOWN.delete("Mouse" + e.button));
  (canvas ?? window).addEventListener("contextmenu", (e) => e.preventDefault());
}
const isMouse = (c) => /^Mouse/.test(c);
// 행동의 키가 눌려 있나 (mouse: 0 = 마우스 빼고, 1 = 마우스만, 생략 = 둘 다)
export function isDown(id, mouse) {
  if (VDOWN.has(id) && mouse !== 1) return !0;
  for (const c of binding(id)) if (c && DOWN.has(c) && (mouse == null || isMouse(c) === !!mouse)) return !0;
  return !1;
}
// 마지막으로 읽은 뒤 새로 눌렸나 (행동마다 따로 읽는다 — W를 위·점프가 같이 써도 서로 먹지 않는다)
export function justDown(id, mouse) {
  let hit = !1;
  const now = performance.now();
  const vp = mouse === 1 ? null : VPRESS.get(id);
  if (vp) {
    const k = id + "|@t", seen = SEEN.get(k) ?? 0;
    vp[0] > seen && (SEEN.set(k, vp[0]), now - vp[1] < STALE && (hit = !0));
  }
  for (const c of binding(id)) {
    if (!c || (mouse != null && isMouse(c) !== !!mouse)) continue;
    const p = PRESS.get(c), k = id + "|" + c;
    if (!p) continue;
    const seen = SEEN.get(k) ?? 0;
    p[0] > seen && (SEEN.set(k, p[0]), now - p[1] < STALE && (hit = !0));
  }
  return hit;
}
// 누를 때 부르기 (Phaser keydown-X 대신). 장면이 꺼지면 저절로 떨어진다
const HANDLERS = new Set();
export function onPress(scene, ids, fn) {
  const h = { ids: [].concat(ids), fn, ok: () => scene.sys?.isActive?.() && scene.input?.keyboard?.enabled !== !1 };
  HANDLERS.add(h);
  scene.events.once("shutdown", () => HANDLERS.delete(h));
  scene.events.once("destroy", () => HANDLERS.delete(h));
  return h;
}

// ── 터치 버튼 (forge/touch.js): 키 대신 행동을 바로 누른다 — 키를 바꿔도 그대로 ──
const VDOWN = new Set(); // 지금 눌린 행동 id
const VPRESS = new Map(); // 행동 id → [누른 순번, 시각]
let TOUCH_AIM = !1;
export function vPress(id, on) {
  if (!on) return void VDOWN.delete(id);
  if (VDOWN.has(id)) return;
  VDOWN.add(id), VPRESS.set(id, [++SEQ, performance.now()]);
  for (const h of HANDLERS) if (h.ids.includes(id) && h.ok()) h.fn({ type: "touch" });
}
export const vReleaseAll = () => VDOWN.clear();
// 터치로 하면 조준 = 보는 방향 (화면을 가리키는 마우스가 없다)
export const setTouchAim = (b) => (TOUCH_AIM = !!b);

// ── 키 받기 (바꾸기 창): 다음에 누른 키 · 마우스 단추 하나를 fn(code)로. ESC = 취소(fn(null)) ──
export function capture(fn) {
  CAP && CAP.stop(null);
  const kd = (e) => {
    e.preventDefault(), e.stopImmediatePropagation();
    stop(e.code === "Escape" ? null : e.code);
  };
  const ku = (e) => (e.stopImmediatePropagation(), DOWN.delete(e.code));
  const md = (e) => {
    e.preventDefault(), e.stopImmediatePropagation();
    stop("Mouse" + e.button);
  };
  const t0 = performance.now();
  const md2 = (e) => performance.now() - t0 > 120 && md(e); // 칸을 누른 그 클릭은 넘긴다
  const stop = (code) => {
    window.removeEventListener("keydown", kd, !0), window.removeEventListener("keyup", ku, !0), window.removeEventListener("mousedown", md2, !0);
    CAP = null;
    fn(code);
  };
  window.addEventListener("keydown", kd, !0), window.addEventListener("keyup", ku, !0), window.addEventListener("mousedown", md2, !0);
  CAP = { stop };
  return () => CAP?.stop === stop && stop(null);
}
export const capturing = () => !!CAP;

// 조준을 보는 방향으로 할까: 공격에 마우스가 없거나, 지금 공격 · 특수를 키로 누르고 있으면 (2026-12-10)
export const keyAim = () => TOUCH_AIM || !binding("attack").some((c) => c && isMouse(c)) || isDown("attack", 0) || isDown("special", 0);
