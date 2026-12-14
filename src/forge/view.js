// 하는 일: 화면 비율에 맞춰 게임 화면을 넓혀 여백(검은 띠)을 없앤다 — 게임 코드는 그대로 가운데 640×360을 기준으로 그리고, 카메라가 둘레를 더 보여 준다
//   · 모든 카메라를 (넓어진 만큼 / 2) 옮긴다 → 장면 코드 입장에서 화면은 여전히 640×360, 그 둘레가 더 보일 뿐
//   · 화면에 붙은 먼 배경(깊이 < 0, 스크롤 비율 < 1)은 확대 카메라(env)가 화면 전체를 덮게 그린다
//   · 화면 전체를 덮는 판(어둡게 덮기 · 비네트 · 배경 그림)은 그리는 순간에만 넓혀 그린다
import { GAME_H, GAME_W } from "../engine/consts.js";

export const VIEW = { w: GAME_W, h: GAME_H, ox: 0, oy: 0, z: 1 };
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
  return { x: ((cx - r.left) * VIEW.w) / r.width - VIEW.ox, y: ((cy - r.top) * VIEW.h) / r.height - VIEW.oy };
}

// ── 카메라: 그릴 때 둘레만큼 옮긴다 (따라가기 · 경계도 같은 기준으로) ──
// Phaser 안쪽을 고친다 (Node 검사에서도 이 파일을 열 수 있게 phaser는 직접 불러오지 않고 main.js가 넘긴다)
function patchPhaser(Phaser) {
  const Cam = Phaser.Cameras.Scene2D.Camera.prototype;
  const pre0 = Cam.preRender, clX = Cam.clampX, clY = Cam.clampY;
  Cam.preRender = function () {
    const { ox, oy } = VIEW;
    if (!ox && !oy) return pre0.call(this);
    const f = this._follow && this.followOffset;
    f && ((f.x -= ox), (f.y -= oy));
    pre0.call(this);
    f && ((f.x += ox), (f.y += oy));
    const z = this.zoom, m = this.matrix;
    m.e += ox * z;
    m.f += oy * z;
    this.worldView.x -= ox;
    this.worldView.y -= oy;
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
    return wr0.call(this, cam) && (!cam.__keep || !!this.parentContainer || cam.__keep(this));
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

// ── 장면마다: 카메라 나누기 ──
//   env = 먼 배경(깊이 < 0, 스크롤 비율 < 1)을 화면 가득 · main = 월드 · ui = 창(거점은 moon.js의 둘째 카메라)
//   나누기는 willRender에 건다 → 그리기와 마우스·터치 판정이 같은 기준
//   패드처럼 세로가 긴 화면: 높이가 360뿐인 거점 · 타이틀은 월드를 확대(가로는 조금 덜 보임) · 창은 그대로
const isBg = (o) => o.depth < 0 && o.scrollFactorX < 1;
const TALL = { Hub: 98, Title: 71 }; // 타이틀 70 = 위아래 띠 그림(월드와 같이 확대)
export const tallZoom = () => (VIEW.oy > 0 ? VIEW.h / GAME_H : 1);
const COPY = ["mode", "cave", "exp", "look"];
function addEnv(sc, key) {
  const cm = sc.cameras, main = cm.main, env = cm.add(0, 0, VIEW.w, VIEW.h, !1, "vEnv");
  cm.main = main;
  cm.cameras.splice(cm.cameras.indexOf(env), 1);
  cm.cameras.unshift(env);
  env.inputEnabled = !1;
  env.__keep = isBg;
  main.__keep = (o) => !isBg(o) && !sc.__isUi?.(o);
  main.__vz = 1;
  // 타이틀은 창 카메라가 따로 없다 → 여기서 (거점은 moon.js)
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
    if (!env.scene) return;
    const vz = key in TALL ? tallZoom() : 1;
    vz !== main.__vz && (main.setZoom((main.zoom / main.__vz) * vz), (main.__vz = vz));
    env.setVisible(main.visible);
    // 바탕색은 env가 칠하고 주 카메라는 비운다 (먼 배경이 바탕색에 덮이지 않게)
    if (!main.transparent) env.setBackgroundColor(main.backgroundColor), (main.transparent = !0);
    env.setScroll(main.scrollX, main.scrollY).setZoom((main.zoom / main.__vz) * VIEW.z).setRotation(main.rotation);
    ui?.setScroll(main.scrollX, main.scrollY).setZoom(main.zoom / main.__vz);
    // 달빛 보정 같은 후처리도 똑같이
    for (const p of main.postPipelines) {
      let q = env.postPipelines.find((x) => x.name === p.name);
      if (!q && p.name) env.setPostPipeline(p.name), (q = env.postPipelines.find((x) => x.name === p.name));
      if (q) for (const k of COPY) q[k] = p[k];
    }
    for (const q of [...env.postPipelines]) main.postPipelines.some((p) => p.name === q.name) || env.removePostPipeline(q);
  };
  f();
  sc.events.on("prerender", f);
  sc.events.on("postupdate", f);
  sc.events.once("shutdown", () => (sc.events.off("prerender", f), sc.events.off("postupdate", f), delete sc.__isUi));
}
// 화면에 붙은 판(스크롤 비율 != 1)이 화면 폭을 다 덮게 그려졌으면, 그리는 동안만 넓힌다
//   반복 무늬(TileSprite)는 폭을 늘리고(한 번) · 화면 전체 판은 가운데 기준 확대 · 가로 띠는 가로로만 늘린다
function boxOf(o) {
  if (o.type === "Graphics") {
    const b = o.__ext;
    return b && { x: o.x + b[0] * o.scaleX, y: o.y + b[1] * o.scaleY, right: o.x + b[2] * o.scaleX, bottom: o.y + b[3] * o.scaleY };
  }
  return o.type === "Container" ? null : o.getBounds?.();
}
const PAD = 8;
function fit(sc, env) {
  let list = [], n = 0;
  const kind = (o) => {
    if (o.scrollFactorX === 1 || (env && isBg(o))) return 0;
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
    const { ox, z } = VIEW, kx = VIEW.w / GAME_W, cx = GAME_W / 2, cy = GAME_H / 2;
    for (const [o, k] of list) {
      if (!o.scene || !o.visible) continue;
      o.__cv = [o.x, o.y, o.scaleX, o.scaleY];
      if (k === 1) {
        if (!ox) continue;
        const w = Math.round(o.__w0 ?? o.width), want = w + 2 * Math.ceil(ox);
        o.__w0 ??= w;
        o.width !== want && o.setSize(want, o.height);
        o.x -= Math.ceil(ox);
      } else if (k === 2) {
        // 확대된 월드 카메라(패드의 거점·타이틀)로 그려지는 판은 이미 화면을 덮는다
        if (sc.cameras.main.__vz > 1 && !sc.__isUi?.(o)) continue;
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
const ENV_SCENES = new Set(["Hub", "Run", "Title"]);
export function installView(game, Phaser) {
  patchPhaser(Phaser);
  const go = () => {
    for (const s of game.scene.scenes) {
      const k = s.sys.settings.key, env = ENV_SCENES.has(k);
      s.sys.events.on("create", () => (env && addEnv(s, k), fit(s, env)));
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
