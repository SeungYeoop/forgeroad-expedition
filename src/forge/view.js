// 하는 일: 화면 비율에 맞춰 게임 화면을 넓혀 여백(검은 띠)을 없앤다 — 게임 코드는 그대로 가운데 640×360을 기준으로 그리고, 카메라가 둘레를 더 보여 준다
//   · 모든 카메라를 (넓어진 만큼 / 2) 옮긴다 → 장면 코드 입장에서 화면은 여전히 640×360, 그 둘레가 더 보일 뿐
//   · 화면에 붙은 먼 배경(깊이 < 0, 스크롤 비율 < 1)은 그리는 순간에만 확대해 화면 전체를 덮는다
//   · 화면 전체를 덮는 판(어둡게 덮기 · 비네트 · 배경 그림)은 그리는 순간에만 넓혀 그린다
import { GAME_H, GAME_W } from "../engine/consts.js";

export const VIEW = { w: GAME_W, h: GAME_H, ox: 0, oy: 0, z: 1, ss: 1, uk: 1 }; // ss = 그리는 해상도 배수(휴대폰 2) · uk = 열린 창 확대
const MAX_W = 960, MAX_H = 512;
function calc() {
  const W = globalThis.innerWidth || GAME_W, H = globalThis.innerHeight || GAME_H, a = W / Math.max(1, H);
  let w = GAME_W, h = GAME_H;
  if (a >= GAME_W / GAME_H) w = Math.min(MAX_W, 2 * Math.round((GAME_H * a) / 2));
  else h = Math.min(MAX_H, 2 * Math.round(GAME_W / a / 2));
  Object.assign(VIEW, { w, h, ox: (w - GAME_W) / 2, oy: (h - GAME_H) / 2, z: Math.max(w / GAME_W, h / GAME_H) });
}
calc();

// 브라우저 좌표 → 게임 좌표 (가운데 640×360 기준)
export function cssToGame(cx, cy, canvas = globalThis.__game?.canvas) {
  const r = canvas?.getBoundingClientRect();
  if (!r?.width) return null;
  const x = ((cx - r.left) * VIEW.w) / r.width - VIEW.ox, y = ((cy - r.top) * VIEW.h) / r.height - VIEW.oy, k = VIEW.uk;
  return k === 1 ? { x, y } : { x: GAME_W / 2 + (x - GAME_W / 2) / k, y: GAME_H / 2 + (y - GAME_H / 2) / k };
}

// ── 휴대폰 (12/16) ──
const onTouch = () => !!globalThis.__touch?.active;
// 월드 카메라 확대: 휴대폰에서는 인물 · 적이 크게 보이게
const worldZoom = (key) => {
  const t = VIEW.oy > 0 ? VIEW.h / GAME_H : 1;
  return key === "Title" ? t : key === "Hub" ? Math.max(t, onTouch() ? Math.max(VIEW.z, 1.2) : 1) : key === "Run" && onTouch() ? Math.max(VIEW.z, 1.2) : 1;
};
// 확대된 월드 카메라가 가운데 640×360보다 얼마나 더(+) · 덜(-) 보이나
export const worldPad = (sc) => {
  const z = sc.cameras.main.__vz || 1;
  return { x: (VIEW.w / z - GAME_W) / 2, y: (VIEW.h / z - GAME_H) / 2 };
};
// 시설 창(sc.__win = 창 자리)이 열려 있으면 휴대폰 화면을 채우게 확대한다
export function uiZoom(sc) {
  const b = sc.__win;
  const k = onTouch() && sc.panelOpen && !sc.panelOpen.closed && b ? Math.max(1, Math.min(VIEW.h / (b.h + 6), VIEW.w / (b.w + 60))) : 1;
  return (VIEW.uk = k);
}
// 그리는 해상도 2배: 게임 좌표는 그대로 두고 캔버스만 크게 → 확대한 그림 · 글자가 뭉개지지 않는다. 느린 기기는 스스로 1배로
const SS_KEY = "forgeroad.ss";
function superSample(game, Phaser) {
  const r = game.renderer, sm = game.scale;
  if (r.type !== Phaser.WEBGL) return;
  const fit = () => {
    const w = sm.baseSize.width * VIEW.ss, h = sm.baseSize.height * VIEW.ss;
    if (game.canvas.width === w && game.canvas.height === h && r.width === w && r.height === h) return;
    (game.canvas.width = w), (game.canvas.height = h), r.resize(w, h);
  };
  sm.off("resize", r.onResize, r);
  sm.on("resize", fit);
  // 카메라 자리 자르기 · 어두워짐 판도 같은 배수로
  for (const k of ["preRenderCamera", "postRenderCamera"]) {
    const f0 = r[k];
    r[k] = function (c) {
      const s = VIEW.ss;
      if (s === 1) return f0.call(this, c);
      const q = [c._x, c._y, c._width, c._height];
      (c._x *= s), (c._y *= s), (c._width *= s), (c._height *= s);
      f0.call(this, c);
      [c._x, c._y, c._width, c._height] = q;
    };
  }
  let slow = 0, off = !1;
  try { off = localStorage.getItem(SS_KEY) === "1"; } catch {}
  setInterval(() => {
    const want = onTouch() && !off && (globalThis.devicePixelRatio || 1) >= 1.5 ? 2 : 1;
    if (want !== VIEW.ss) (VIEW.ss = want), fit();
    if (want === 1 || document.hidden || !globalThis.__run?.scene?.isActive?.() || globalThis.__run.frLoad) return void (slow = 0);
    slow = game.loop.actualFps < 40 ? slow + 1 : 0;
    if (slow >= 12) { off = !0; try { localStorage.setItem(SS_KEY, "1"); } catch {} }
  }, 500);
}

// ── 카메라: 그릴 때 둘레만큼 옮긴다 (따라가기 · 경계도 같은 기준으로) ──
// Phaser 안쪽을 고친다 (Node 검사에서도 이 파일을 열 수 있게 phaser는 직접 불러오지 않고 main.js가 넘긴다)
const mulM = (m, s) => { m[0] *= s, m[1] *= s, m[2] *= s, m[3] *= s, m[4] *= s, m[5] *= s; };
function patchPhaser(Phaser) {
  const Cam = Phaser.Cameras.Scene2D.Camera.prototype;
  const pre0 = Cam.preRender, clX = Cam.clampX, clY = Cam.clampY;
  Cam.preRender = function () {
    // 가장자리 카메라(anchors): 왼쪽·위 끝 = 0, 가운데 = 둘레, 오른쪽·아래 끝 = 둘레 × 2
    const o2 = this.__anchor != null && ANC_OFF[this.__anchor]?.();
    const ox = o2 ? o2.x : this.__ax == null ? VIEW.ox : this.__ax * VIEW.ox, oy = o2 ? o2.y : this.__ay == null ? VIEW.oy : this.__ay * VIEW.oy;
    // 장면 카메라만 (그림 굽는 카메라 DynamicTexture는 그대로)
    const s = VIEW.ss !== 1 && this.cameraManager?.cameras?.includes(this) ? VIEW.ss : 1;
    this.__ss = s;
    if (!ox && !oy) { pre0.call(this), s !== 1 && mulM(this.matrix.matrix, s); return; }
    const f = this._follow && this.followOffset;
    f && ((f.x -= ox), (f.y -= oy));
    pre0.call(this);
    f && ((f.x += ox), (f.y += oy));
    const z = this.zoom, m = this.matrix;
    m.e += ox * z;
    m.f += oy * z;
    this.worldView.x -= ox;
    this.worldView.y -= oy;
    s !== 1 && mulM(m.matrix, s);
  };
  // 화면 좌표(게임 크기) → 월드: 배수를 걷어 낸 행렬로
  const gwp = Cam.getWorldPoint;
  Cam.getWorldPoint = function (x, y, out) {
    const s = this.__ss ?? 1;
    if (s === 1) return gwp.call(this, x, y, out);
    const m = this.matrix.matrix, q = [...m];
    mulM(m, 1 / s);
    const r = gwp.call(this, x, y, out);
    m.set(q);
    return r;
  };
  // 경계: 보이는 곳 = (스크롤 - 둘레) 부터. 경계가 화면보다 좁으면 가운데에
  const clampOf = (base, o, pos, size, dsize, bsize) =>
    function (v) {
      const b = this._bounds, off = VIEW[o];
      if (!off) return base.call(this, v);
      const ds = this[dsize], s = this[size];
      if (b[bsize] < ds) return b[pos] + (b[bsize] - ds) / 2 + off - (s - ds) / 2;
      return base.call(this, v - off) + off;
    };
  Cam.clampX = clampOf(clX, "ox", "x", "width", "displayWidth", "width");
  Cam.clampY = clampOf(clY, "oy", "y", "height", "displayHeight", "height");
  const GO = Phaser.GameObjects.GameObject.prototype, wr0 = GO.willRender;
  GO.willRender = function (cam) {
    // 상자(Container) 안 물체는 상자가 이미 골라졌다
    if (this.parentContainer) return wr0.call(this, cam);
    // 가장자리에 붙은 물체는 그 칸 카메라에서만 (창이 열려 있으면 가운데 = 원래 카메라)
    // 창이 열려도(일시정지 · 가방 …) 이미 붙인 HUD는 제자리 — 창 조각은 열린 동안 칸을 정하지 않으므로 가운데로 그려진다
    const a = this.__anc, on = a != null && a !== 4;
    if (cam.__anchor != null) return on && a === cam.__anchor && wr0.call(this, cam);
    if (on) return !1;
    return wr0.call(this, cam) && (!cam.__keep || cam.__keep(this));
  };
  const Gp = Phaser.GameObjects.Graphics.prototype, gFill = Gp.fillRect, gStroke = Gp.strokeRect, gClear = Gp.clear;
  const ext = (g, x, y, w, h) => {
    const b = (g.__ext ??= [1e9, 1e9, -1e9, -1e9]);
    b[0] = Math.min(b[0], x), b[1] = Math.min(b[1], y), b[2] = Math.max(b[2], x + w), b[3] = Math.max(b[3], y + h);
  };
  Gp.fillRect = function (x, y, w, h) { ext(this, x, y, w, h); return gFill.call(this, x, y, w, h); };
  Gp.strokeRect = function (x, y, w, h) { ext(this, x, y, w, h); return gStroke.call(this, x, y, w, h); };
  Gp.clear = function () { this.__ext = null; return gClear.call(this); };
}

// ── 장면마다: 카메라 · 화면 띠 ──
//   먼 배경(깊이 < 0, 스크롤 비율 < 1)은 같은 카메라에서 그리는 순간에만 화면을 덮게 확대한다 (깊이 순서가 그대로 — 따로 카메라로 그리면 월드의 어두운 판이 배경을 덮는다)
//   패드처럼 세로가 긴 화면: 높이가 360뿐인 거점 · 타이틀은 월드를 확대(가로는 조금 덜 보임) · 창은 확대 없는 둘째 카메라(거점은 moon.js)
//   카메라 나누기는 willRender에 건다 → 그리기와 마우스·터치 판정이 같은 기준
const isBg = (o) => o.depth < 0 && o.scrollFactorX < 1;
const TALL = { Hub: 98, Title: 71 }; // 타이틀 70 = 위아래 띠 그림(월드와 같이 확대)
function setupCams(sc, key) {
  const cm = sc.cameras, main = cm.main;
  main.__keep = (o) => !sc.__isUi?.(o);
  main.__vz = 1;
  let ui = null;
  if (key === "Title") {
    const from = TALL.Title;
    sc.__isUi = (o) => o.depth >= from && o.scrollFactorX === 0;
    ui = cm.add(0, 0, VIEW.w, VIEW.h, !1, "vUi");
    cm.main = main;
    ui.transparent = !0;
    ui.__keep = sc.__isUi;
  }
  const f = () => {
    if (!main.scene) return;
    const vz = worldZoom(key);
    vz !== main.__vz && (main.setZoom((main.zoom / main.__vz) * vz), (main.__vz = vz));
    ui?.setScroll(main.scrollX, main.scrollY).setZoom((main.zoom / main.__vz) * (ui ? uiZoom(sc) : 1));
  };
  f();
  sc.events.on("prerender", f);
  sc.events.on("postupdate", f);
  sc.events.once("shutdown", () => (sc.events.off("prerender", f), sc.events.off("postupdate", f), delete sc.__isUi));
}
// 화면에 붙은 판(스크롤 비율 != 1)이 화면 폭을 다 덮게 그려졌으면, 그리는 동안만 넓힌다
//   먼 배경 = 가운데 기준 확대 · 반복 무늬(TileSprite) 띠는 폭을 늘리고(한 번) · 화면 전체 판은 확대 · 가로 띠는 가로로만 늘린다
function boxOf(o) {
  if (o.type === "Graphics") {
    const b = o.__ext;
    return b && { x: o.x + b[0] * o.scaleX, y: o.y + b[1] * o.scaleY, right: o.x + b[2] * o.scaleX, bottom: o.y + b[3] * o.scaleY };
  }
  return o.type === "Container" ? null : o.getBounds?.();
}
const PAD = 8;
function fit(sc, world) {
  let list = [], n = 0;
  const kind = (o) => {
    if (o.__noFit) return 0; // 스스로 넓어진 화면(VIEW)에 맞춰 그리는 것 (testload.js 등)
    if (world && o.scrollFactorX === 1) return 0;
    if (world && isBg(o)) return 4;
    const b = boxOf(o);
    if (!b || b.x > PAD || b.right < GAME_W - PAD) return 0;
    if (o.type === "TileSprite" && o.originX === 0 && o.scaleX === 1) return 1;
    return b.y <= PAD && b.bottom >= GAME_H - PAD ? 2 : 3;
  };
  const pre = () => {
    if (!VIEW.ox && !VIEW.oy) return;
    if (--n <= 0) {
      n = 15;
      list = [];
      for (const o of sc.children.list) { const k = o.visible && kind(o); k && list.push([o, k]); }
    }
    const main = sc.cameras.main, vz = main.__vz ?? 1, { ox, z } = VIEW, kx = VIEW.w / GAME_W, cx = GAME_W / 2, cy = GAME_H / 2;
    const zb = z / vz, sx = main.scrollX, sy = main.scrollY;
    for (const [o, k] of list) {
      if (!o.scene || !o.visible) continue;
      o.__cv = [o.x, o.y, o.scaleX, o.scaleY];
      if (k === 4) {
        // 먼 배경: 화면 위치(스크롤 비율 반영)를 가운데 기준으로 zb배
        if (zb === 1) continue;
        const px = sx * o.scrollFactorX, py = sy * o.scrollFactorY;
        o.x = cx + (o.x - px - cx) * zb + px;
        o.y = cy + (o.y - py - cy) * zb + py;
        o.scaleX *= zb;
        o.scaleY *= zb;
      } else if (k === 1) {
        if (!ox) continue;
        const w = Math.round(o.__w0 ?? o.width), want = w + 2 * Math.ceil(ox);
        o.__w0 ??= w;
        o.width !== want && o.setSize(want, o.height);
        o.x -= Math.ceil(ox);
      } else if (k === 2) {
        // 확대된 월드 카메라(패드의 거점·타이틀)로 그려지는 판은 이미 화면을 덮는다
        if (vz > 1 && !sc.__isUi?.(o)) continue;
        (o.x = cx + (o.x - cx) * z), (o.y = cy + (o.y - cy) * z), (o.scaleX *= z), (o.scaleY *= z);
      } else if (ox) (o.x = cx + (o.x - cx) * kx), (o.scaleX *= kx);
    }
  };
  const post = () => {
    for (const [o] of list) if (o.__cv) ([o.x, o.y, o.scaleX, o.scaleY] = o.__cv), (o.__cv = null);
  };
  sc.events.on("prerender", pre);
  sc.events.on("render", post);
  sc.events.once("shutdown", () => (sc.events.off("prerender", pre), sc.events.off("render", post), (list = [])));
}
// ── 화면 가장자리에 붙이기: HUD · 의뢰 · 미니맵 (넓어진 화면의 끝으로) ──
//   화면에 붙은 창 조각을 처음 보일 때 자리로 9칸(왼·가운데·오른 × 위·가운데·아래) 중 하나로 정하고, 그 칸 카메라가 끝 쪽으로 옮겨 그린다
//   (물체 좌표는 그대로 · 카메라 행렬만 다르다 → 마우스 판정도 맞다). 창(가방 · 지도 · 일시정지 …)이 열려 있으면 모두 가운데로
const ANC_C = 4;
// 칸마다 옮김을 바꾸는 손잡이 (touch.js): fn() → {x, y} 화면(게임 크기) 픽셀 · 없거나 null이면 기본
const ANC_OFF = { 9: () => ({ x: 0, y: 0 }) }; // 칸 9 = 넓어진 화면 좌표 그대로 (옮김 없음: 화면 위 목표 표시처럼 스스로 화면 전체 좌표로 그리는 것)
export const ANC_RAW = 9, ANC_HIDE = 10; // 10 = 그리지 않음 (어느 카메라에도 없다)
export const setAnchorOffset = (a, fn) => (ANC_OFF[a] = fn);
const ANC = {
  Hud: () => !0, // HUD 장면 카메라는 움직이지 않는다 → 스크롤 비율과 상관없이 모두 화면 물체
  Hub: (o) => o.scrollFactorX === 0 && o.depth >= 98 && o.depth < 200,
};
const modalOf = {
  Hud: (sc) => !!(sc.modalOpen || sc.frBag || sc.frMap || sc.frDestiny || sc.scene.isPaused("Run")),
  Hub: (sc) => !!(sc.panelOpen || sc.frDestiny || globalThis.__FG?.hubBagOpen?.(sc)),
};
// 물체가 그려지는 자리의 어긋남 (게임 좌표): 터치로 HUD 칸을 누를 때 쓴다
export function anchorShift(o) {
  const a = o?.__anc;
  if (a == null || a === ANC_C) return { x: 0, y: 0 };
  const q = ANC_OFF[a]?.();
  if (q) return { x: q.x - VIEW.ox, y: q.y - VIEW.oy };
  return { x: ((a / 3 | 0) - 1) * VIEW.ox, y: ((a % 3) - 1) * VIEW.oy };
}
function anchors(sc, key) {
  const want = ANC[key], cams = {};
  sc.__ancOff = !1;
  const cam = (a) => {
    if (cams[a]) return;
    const c = (cams[a] = sc.cameras.add(0, 0, VIEW.w, VIEW.h, !1, "vAnc" + a));
    c.transparent = !0;
    c.__anchor = a;
    c.__ax = a === ANC_RAW ? 0 : a / 3 | 0;
    c.__ay = a === ANC_RAW ? 0 : a % 3;
  };
  let n = 0;
  const f = () => {
    sc.__ancOff = modalOf[key](sc);
    // 주 카메라를 숨기거나 흐리게 하면(로딩 · 장면 넘김) 같이
    const m = sc.cameras.main;
    for (const k in cams) cams[k].setVisible(m.visible).setAlpha(m.alpha);
    if (--n > 0) return;
    n = 10;
    for (const o of sc.children.list) {
      // 창이 열려 있는 동안(로딩 포함)은 정하지 않는다 — 그때 처음 보인 HUD가 가운데로 굳지 않게
      if (sc.__ancOff) break;
      if (o.__anc != null) {
        // 스스로 자리를 옮기는 물체(화면 위 표시 · 떠오르는 글)는 붙이지 않는다 — 처음 정한 자리에서 움직이면 가운데로
        o.__ap && o.__anc !== ANC_C && (Math.abs(o.x - o.__ap[0]) > 1 || Math.abs(o.y - o.__ap[1]) > 1) && ((o.__anc = ANC_C), (o.__noAnc = 1));
        o.__anc !== ANC_C && o.__anc !== ANC_HIDE && cam(o.__anc);
        continue;
      }
      if (!o.visible || o.__noAnc) continue;
      if (!want(o)) { o.__anc = ANC_C; continue; }
      const b = o.type === "Container" ? o.getBounds() : boxOf(o);
      if (!b || !(b.right > b.x)) continue;
      o.__ap = [o.x, o.y];
      const cx = (b.x + b.right) / 2, cy = (b.y + b.bottom) / 2, ax = cx < 280 ? 0 : cx > 440 ? 2 : 1, ay = cy < GAME_H / 3 ? 0 : cy > (GAME_H * 2) / 3 ? 2 : 1;
      o.__anc = ax * 3 + ay;
      o.__anc !== ANC_C && cam(o.__anc);
    }
  };
  sc.events.on("prerender", f);
  sc.events.on("postupdate", f);
  sc.events.once("shutdown", () => (sc.events.off("prerender", f), sc.events.off("postupdate", f)));
}

const WORLD_SCENES = new Set(["Hub", "Run", "Title"]);
export function installView(game, Phaser) {
  patchPhaser(Phaser);
  const go = () => {
    superSample(game, Phaser);
    for (const s of game.scene.scenes) {
      const k = s.sys.settings.key, world = WORLD_SCENES.has(k);
      s.sys.events.on("create", () => (world && setupCams(s, k), fit(s, world), ANC[k] && anchors(s, k)));
    }
  };
  game.isRunning ? go() : game.events.once("ready", go);
  // 창 크기 · 방향이 바뀌면 다시 잰다
  let t = 0;
  const re = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const w0 = VIEW.w, h0 = VIEW.h;
      calc();
      if (w0 === VIEW.w && h0 === VIEW.h) return;
      game.scale.setGameSize(VIEW.w, VIEW.h);
      for (const s of game.scene.scenes) for (const c of s.cameras?.cameras ?? []) c.setSize(VIEW.w, VIEW.h);
    }, 120);
  };
  window.addEventListener("resize", re);
  window.addEventListener("orientationchange", re);
  document.addEventListener("fullscreenchange", re);
}
globalThis.__view = VIEW;
globalThis.__anchorShift = anchorShift;

// 포인터 → 장면 디자인 좌표 (640×360 가운데 기준). 넓어진 화면에선 카메라가 (ox, oy)만큼 옮겨 그리므로 p.x를 그대로 쓰면 어긋난다
//   창(UI) 카메라가 따로 있으면(moon.js "mnUi") 그 카메라로, 없으면 주 카메라로 바꾼다
export function designPt(sc, p) {
  const cam = sc?.cameras?.getCamera?.("mnUi") || sc?.cameras?.main;
  if (!cam || !p) return p;
  const q = cam.getWorldPoint(p.x, p.y);
  // getWorldPoint는 카메라가 훑은 만큼을 더한다 → 창은 화면에 붙어 있으니 뺀다 (거점에서 목록 누르기 · 끌기가 어긋나던 버그)
  return { x: q.x - cam.scrollX, y: q.y - cam.scrollY };
}
