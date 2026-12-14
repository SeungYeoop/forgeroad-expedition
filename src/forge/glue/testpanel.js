// 테스트 모드 도구 창 (화면 왼쪽, HTML): 크리에이티브 가방처럼 탭 · 찾기 · 그림 칸 격자에서 몬스터 · 보스 · 아이템을 바로 꺼낸다
//   아이템 칸: 왼쪽 = 집어 들기(끌어 놓거나 눌렀다 떼고 다음 누름에 놓기: 융합 칸 = 재료 · 게임 화면 = 가방에) · 오른쪽 = 가방에 바로 · Shift = 쌓이는 것 한 묶음
//   몬스터 칸: 왼쪽 = 정한 마리 수 소환 · 오른쪽 = 한 마리. 가방 창에서 끌어 온 장비를 융합 칸에 놓아도 재료가 된다
//   그림은 게임 텍스처(아이템 아이콘 · 몬스터 시트 첫 장)를 캔버스로 옮겨 그린다. 몬스터는 칸이 보일 때만 굽는다
//   가방(FrBagUI)이 열려 있을 때만 왼쪽에서 미끄러져 나오고, 닫으면 같이 들어간다 (testmode.js tick → showPanel)
//   창 안의 단추는 div(포커스를 가져가지 않음) — 누른 뒤에도 키보드가 게임으로 간다. 찾기 칸에 글을 칠 때만 키를 막는다
import * as IT from "../items.js";
import * as LT from "../loot.js";
import { BESTIARY, ZONE_BOSSES } from "../bestiary.js";
import { SPECS, preloadRegion, isBuilt, foeThumbAsync, foeThumbBump, foeThumbVer, foeArtHash, whenThumbsIdle } from "../foes/core.js";
import { albIcon } from "./icons.js";

let P = null; // { el, tip, api, … }
const KIND = { weapon: "무기", skill: "스킬", magic: "마법", armor: "방어구", rune: "각인" };
const TABS = [
  ["foe", "몬스터"], ["boss", "보스"], ["weapon", "무기"], ["skill", "스킬"], ["magic", "마법"], ["armor", "방어구"],
  ["rune", "각인"], ["mat", "재료"], ["use", "도구 · 소모품"], ["drop", "전리품"], ["zone", "구역 이동"], ["set", "설정"],
];
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];

const CSS = `
.tm{position:fixed;top:8px;left:8px;width:356px;max-height:calc(100vh - 16px);display:flex;flex-direction:column;z-index:50;user-select:none;color:#dfe4ff;font:12px Galmuri9,sans-serif;
 background:linear-gradient(180deg,#1d1b36 0%,#12102a 40%,#0b0a1c 100%);padding:8px 8px 7px;
 clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 8px,100% calc(100% - 8px),calc(100% - 8px) 100%,8px 100%,0 calc(100% - 8px),0 8px);
 box-shadow:inset 0 0 0 1px #050410,inset 0 0 0 2px #8a90c8,inset 0 0 0 3px #2c2a52,inset 0 0 0 4px #4a4c80;
 transform:translateX(calc(-100% - 24px));opacity:0;pointer-events:none;transition:transform .24s cubic-bezier(.2,.8,.2,1),opacity .18s}
.tm.show{transform:none;opacity:1;pointer-events:auto}
.tm *{box-sizing:border-box}
.tm-h{display:flex;align-items:center;gap:8px;padding:2px 4px 6px}
.tm-moon{width:14px;height:14px;border-radius:50%;box-shadow:inset -5px -2px 0 0 #e8eeff;transform:rotate(-20deg);filter:drop-shadow(0 0 4px #9ab8ff)}
.tm-t{flex:1;font:14px Galmuri11,sans-serif;color:#ffd88a;text-shadow:0 1px 0 #3a1c04,0 0 6px rgba(255,200,110,.35);letter-spacing:1px}
.tm-body{display:flex;flex-direction:column;min-height:0;flex:1}
.tm-tabs{display:grid;grid-template-columns:repeat(12,1fr);gap:2px;margin:0 2px}
.tm-tab{height:28px;display:grid;place-items:center;cursor:pointer;background:#16142e;box-shadow:inset 0 1px 0 #3a3c6a,inset 0 -1px 0 #08071a;position:relative;top:2px}
.tm-tab canvas{image-rendering:pixelated;width:22px;height:22px}
.tm-tab:hover{background:#221f44}
.tm-tab.on{background:#26234c;top:0;height:30px;box-shadow:inset 0 2px 0 #ffd88a,inset 1px 0 0 #6a70b0,inset -1px 0 0 #6a70b0}
.tm-win{flex:1;min-height:0;display:flex;flex-direction:column;background:#26234c;padding:6px;box-shadow:inset 0 0 0 1px #6a70b0}
.tm-top{display:flex;align-items:center;gap:6px;margin-bottom:5px}
.tm-name{flex:1;font:12px Galmuri11,sans-serif;color:#ffe6b0;letter-spacing:1px;white-space:nowrap}
.tm-q{width:132px;padding:3px 6px;font:11px Galmuri9,sans-serif;color:#e4e8ff;background:#0a0918;border:1px solid #3a3c6a;outline:none;box-shadow:inset 0 1px 0 #000}
.tm-q:focus{border-color:#ffd88a}
.tm-opt{display:flex;flex-wrap:wrap;gap:3px;margin-bottom:5px}
.tm-opt:empty{display:none}
.tm-chip{padding:2px 6px 3px;cursor:pointer;font:11px Galmuri9,sans-serif;color:#b8c0f0;background:#100f26;box-shadow:inset 0 0 0 1px #3a3c6a}
.tm-chip:hover{color:#fff;box-shadow:inset 0 0 0 1px #7a80c0}
.tm-chip.on{color:#2a1a04;background:linear-gradient(180deg,#ffe6a8,#e0a850);box-shadow:inset 0 0 0 1px #fff0c8}
.tm-sep{width:1px;background:#3a3c6a;margin:0 3px}
.tm-grid{flex:1;min-height:150px;overflow-y:auto;display:grid;grid-template-columns:repeat(8,38px);grid-auto-rows:38px;gap:2px;align-content:start;padding:2px;background:#0b0a1c;box-shadow:inset 0 0 0 1px #05040e;scrollbar-width:thin;scrollbar-color:#6a70b0 #0b0a1c}
.tm-g{grid-column:1/-1;height:auto!important;display:flex;align-items:center;gap:6px;padding:4px 2px 1px;color:#a8b4f0;font:11px Galmuri9,sans-serif;letter-spacing:1px}
.tm-g:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#5a5c98,transparent)}
.tm-sl{width:38px;height:38px;display:grid;place-items:center;cursor:pointer;background:#141230;box-shadow:inset 1px 1px 0 #05040e,inset -1px -1px 0 #3c3e70;position:relative}
.tm-sl:hover{background:#2a2756;box-shadow:inset 0 0 0 1px #ffd88a}
.tm-sl canvas{image-rendering:pixelated;max-width:36px;max-height:36px}
.tm-sl.el:before{content:"";position:absolute;right:2px;top:2px;width:4px;height:4px;background:#ff9a5a;transform:rotate(45deg)}
.tm-sl i{position:absolute;right:2px;bottom:1px;font:9px Galmuri9,sans-serif;font-style:normal;color:#ffd88a;text-shadow:0 1px 0 #000}
.tm-sl.wait{opacity:.45}
.tm-sl.drag{opacity:.4}
.tm-row{grid-column:1/-1;height:auto!important;display:flex;align-items:center;gap:8px;padding:5px 8px;cursor:pointer;background:#141230;box-shadow:inset 1px 1px 0 #05040e,inset -1px -1px 0 #3c3e70;color:#dfe4ff}
.tm-row:hover{background:#2a2756;box-shadow:inset 0 0 0 1px #ffd88a}
.tm-row b{font-weight:normal;color:#ffd88a}
.tm-row span{margin-left:auto;color:#8a90c8;font-size:11px}
.tm-fz{display:flex;align-items:center;gap:6px;margin-top:6px;padding:5px 6px;background:#100f26;box-shadow:inset 0 0 0 1px #3a3c6a}
.tm-fz .tm-sl{width:40px;height:40px;flex-shrink:0}
.tm-fz .tm-sl.res{box-shadow:inset 0 0 0 1px #ffd88a,inset 0 0 8px rgba(255,200,110,.25)}
.tm-op{color:#8a90c8;font:13px Galmuri11,sans-serif}
.tm-m{flex:1;min-width:0;font:11px Galmuri9,sans-serif;color:#a8e8b0;line-height:1.35;overflow:hidden;text-overflow:ellipsis;max-height:30px}
.tm-m.bad{color:#f0a0a0}
.tm-b{padding:4px 10px 5px;cursor:pointer;font:11px Galmuri9,sans-serif;color:#eef0ff;text-align:center;text-shadow:0 1px 0 #10102a;
 background:linear-gradient(180deg,#9a9ac8 0%,#6a6a98 45%,#3a385e 100%);clip-path:polygon(4px 0,calc(100% - 4px) 0,100% 4px,100% calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,0 calc(100% - 4px),0 4px);
 box-shadow:inset 0 1px 0 #f0f2ff,inset 0 -1px 0 #1a1830}
.tm-b:hover{filter:brightness(1.18)}.tm-b:active{filter:brightness(.85)}
.tm-b.red{background:linear-gradient(180deg,#f0707a 0%,#b8303e 45%,#5a0c16 100%);box-shadow:inset 0 1px 0 #fff0b8,inset 0 -1px 0 #2a0408}
.tm-b.sm{padding:2px 8px 3px}
.tm-foot{display:flex;gap:6px;margin-top:6px}.tm-foot .tm-b{flex:1}
.tm-set{grid-column:1/-1;height:auto!important;display:flex;flex-direction:column;gap:6px;padding:6px}
.tm-set .tm-l{color:#a8b4f0;font:11px Galmuri9,sans-serif;letter-spacing:1px;margin-top:4px}
.tm-tog{display:flex;align-items:center;gap:8px;cursor:pointer;color:#d8ddf8}
.tm-tog s{width:12px;height:12px;background:#0a0918;box-shadow:inset 0 0 0 1px #5a5c98;display:grid;place-items:center}
.tm-tog.on s{box-shadow:inset 0 0 0 1px #ffd88a;background:#2a2010}.tm-tog.on s:after{content:"";width:6px;height:6px;background:#ffd88a;box-shadow:0 0 4px #ffb040}
.tm-ghost{position:fixed;z-index:70;pointer-events:none;width:36px;height:36px;display:grid;place-items:center;filter:drop-shadow(0 2px 0 #000) drop-shadow(0 0 4px rgba(255,216,138,.5))}
.tm-ghost canvas{image-rendering:pixelated}
.tm-st{display:grid;grid-template-columns:1fr 22px 58px 22px 34px;align-items:center;gap:3px;color:#c8d0f0}
.tm-st .tm-chip{text-align:center;padding:2px 0 3px}
.tm-st .tm-n{width:58px;text-align:right;padding:2px 5px}
.tm-st.on span{color:#ffd88a}.tm-st .tm-bk{visibility:hidden}.tm-st.on .tm-bk{visibility:visible}
.tm-tip{position:fixed;z-index:60;pointer-events:none;padding:5px 8px 6px;font:11px Galmuri9,sans-serif;color:#eef0ff;background:#0a0918f0;box-shadow:inset 0 0 0 1px #8a90c8,0 2px 0 #000;max-width:240px;display:none}
.tm-tip b{display:block;font:12px Galmuri11,sans-serif;font-weight:normal;color:#ffd88a;margin-bottom:1px}
.tm-tip span{color:#a8b4f0}
`;

const el = (tag, cls, html) => { const e = document.createElement(tag); cls && (e.className = cls); html != null && (e.innerHTML = html); return e; };

// ── 텍스처 → 캔버스 (투명 둘레를 잘라 칸에 맞게) · 한 번 자른 것은 기억해 두고 복사만 ──
const THUMB = new Map();
function thumb(sc, key, frame, box) {
  const ck = `${key}|${frame}|${box}`, hit = THUMB.get(ck);
  if (hit) { const c = el("canvas"); c.width = c.height = box; c.getContext("2d").drawImage(hit, 0, 0); return c; }
  const out = thumb0(sc, key, frame, box);
  out && THUMB.set(ck, out);
  return out && thumb(sc, key, frame, box);
}
function thumb0(sc, key, frame, box) {
  try {
    if (!sc?.textures.exists(key)) return null;
    const tex = sc.textures.get(key), f = tex.has?.(frame) ? tex.get(frame) : tex.get();
    return fit(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, box);
  } catch (e) {
    return null;
  }
}
// 그림 한 조각 → box 칸 (투명 둘레를 자르고 가운데 · 작으면 정수배로 키움)
function fit(src, sx, sy, w, h, box) {
  try {
    const tmp = el("canvas");
    tmp.width = w, tmp.height = h;
    const g = tmp.getContext("2d", { willReadFrequently: !0 });
    g.drawImage(src, sx, sy, w, h, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) (x < x0 && (x0 = x), x > x1 && (x1 = x), y < y0 && (y0 = y), y > y1 && (y1 = y));
    if (x1 < 0) return null;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    let s = Math.min(box / bw, box / bh);
    s = s >= 1 ? Math.floor(s) : s;
    const out = el("canvas"), o = out.getContext("2d");
    out.width = out.height = box;
    o.imageSmoothingEnabled = s < 1;
    o.drawImage(tmp, x0, y0, bw, bh, Math.round((box - bw * s) / 2), Math.round((box - bh * s) / 2), Math.round(bw * s), Math.round(bh * s));
    return out;
  } catch (e) {
    return null;
  }
}
const foeKey = (id) => (SPECS[id]?.boss ? "b_" : "e_") + id;
// 몬스터 썸네일: 시트가 이미 구워졌으면 거기서 · 아니면 브라우저에 기억해 둔 그림 · 그것도 없으면 대기 첫 장 한 장만 따로 굽는다 (시트 전체 굽기를 기다리지 않음)
const FT_KEY = "fr_tmFoeThumbs", FT = new Map(), FTW = new Map();
let FT_LS = null;
const ftStore = () => {
  if (FT_LS) return FT_LS;
  try { FT_LS = JSON.parse(localStorage.getItem(FT_KEY) ?? "{}") ?? {}; } catch (e) { FT_LS = {}; }
  return FT_LS;
};
let ftSave = 0;
function ftRemember(id, c) {
  try {
    const S = ftStore();
    S[id] = { v: foeThumbVer(id), d: c.toDataURL() };
    clearTimeout(ftSave);
    ftSave = setTimeout(() => { try { localStorage.setItem(FT_KEY, JSON.stringify(FT_LS)); } catch (e) { /* 저장소가 가득 차면 이번만 쓴다 */ } }, 800);
  } catch (e) { /* 무시 */ }
}
const copyOf = (c) => { const o = el("canvas"); (o.width = c.width), (o.height = c.height); o.getContext("2d").drawImage(c, 0, 0); return o; };
function foeThumb(sc, id, box = 36) {
  if (isBuilt(sc, id)) return thumb(sc, foeKey(id), SPECS[id]?._fi?.idle?.[0] ?? 0, box);
  const k = id + "|" + box, hit = FT.get(k);
  if (hit instanceof HTMLCanvasElement) return copyOf(hit);
  return null;
}
// 빌드 때 구운 썸네일 한 장 (tools/foethumbs.mjs → public/foethumbs/) — 배포판은 같은 빌드라 그대로, dev는 그림 코드 지문이 같은 것만
let ATL = null;
function atlas() {
  return (ATL ??= fetch("foethumbs/foethumbs.json").then((r) => (r.ok ? r.json() : null)).then((J) => J && new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok({ ...J, im });
    im.onerror = () => ok(null);
    im.src = "foethumbs/foethumbs.png";
  })).catch(() => null));
}
function fromAtlas(A, id, box) {
  const m = A?.map?.[id];
  if (!m || (!import.meta.env?.PROD && m[1] !== foeArtHash(id))) return null;
  return fit(A.im, (m[0] % A.cols) * A.box, Math.floor(m[0] / A.cols) * A.box, A.box, A.box, box);
}
// 아직 없으면 준비를 건다: 빌드 때 구운 한 장 → 기억해 둔 그림 → 한 장 굽기(뒤 스레드) 차례 · 다 되면 done()
let EP = 0; // 목록을 새로 그릴 때마다 +1 — 지금 보이는 탭의 썸네일이 먼저 구워진다
function foeThumbLoad(id, box, done) {
  const k = id + "|" + box;
  if (FT.get(k) === "wait") return void (foeThumbBump(id, EP), (FTW.get(k) ?? FTW.set(k, []).get(k)).push(done));
  if (FT.get(k)) return void (FT.get(k) !== "none" && done()); // none = 못 그림 (시트가 구워지면 150ms 되보기가 칠한다)
  FT.set(k, "wait");
  const put = (c) => { FT.set(k, c || "none"); const L = FTW.get(k) ?? []; FTW.delete(k); c && (done(), L.forEach((f) => f())); };
  const ep = EP; // 부탁한 때의 차례 (뒤에 미리 굽는 것은 0)
  atlas().then((A) => { const c = fromAtlas(A, id, box); c ? put(c) : foeThumbLocal(id, box, k, put, ep); });
}
function foeThumbLocal(id, box, k, put, ep) {
  const S = ftStore()[id];
  if (S && S.v === foeThumbVer(id)) {
    const im = new Image();
    im.onload = () => put(fit(im, 0, 0, im.width, im.height, box) ?? null);
    im.onerror = () => (delete ftStore()[id], foeThumbLocal(id, box, k, put, ep));
    im.src = S.d;
    return;
  }
  foeThumbAsync(id, (c) => {
    if (!c) return put(null);
    ftRemember(id, c);
    put(fit(c, 0, 0, c.width, c.height, box));
  }, ep) || put(null);
}
// 미리보기 아이템: 칸마다 같은 uid (아이콘 텍스처를 한 번만 만든다)
const PREV = new Map();
function previewItem(e, grade) {
  const k = `${e.lid ?? e.id}@${grade}`;
  let it = PREV.get(k);
  if (!it) {
    it = e.lid ? LT.makeLoot(e.lid, 1) : IT.makeBase(e.id, grade);
    it && (it.uid = "tmp_" + k);
    PREV.set(k, it);
  }
  return it;
}
function itemThumb(sc, it, box = 36) {
  if (!it) return null;
  const key = LT.isLoot(it) ? LT.lootIcon(sc, it.lid) : albIcon(sc, it);
  return thumb(sc, key, 0, box);
}
// 작은 그림 글자 (설정 · 구역 탭)
function glyph(kind) {
  const c = el("canvas"), g = c.getContext("2d");
  c.width = c.height = 22;
  const px = (x, y, w, h, col) => ((g.fillStyle = col), g.fillRect(x, y, w, h));
  if (kind === "set") {
    for (let a = 0; a < 8; a++) { const x = 11 + Math.cos((a * Math.PI) / 4) * 8, y = 11 + Math.sin((a * Math.PI) / 4) * 8; px(Math.round(x) - 2, Math.round(y) - 2, 4, 4, "#aab6f0"); }
    g.fillStyle = "#aab6f0", g.beginPath(), g.arc(11, 11, 7, 0, 7), g.fill();
    g.fillStyle = "#16142e", g.beginPath(), g.arc(11, 11, 3, 0, 7), g.fill();
  } else if (kind === "zone") {
    px(3, 5, 5, 13, "#c8b078"), px(8, 4, 6, 13, "#e8d098"), px(14, 5, 5, 13, "#c8b078");
    px(6, 9, 2, 2, "#b04030"), px(10, 8, 2, 2, "#b04030"), px(13, 11, 2, 2, "#b04030"), px(16, 13, 2, 2, "#b04030");
  } else if (kind === "boss") {
    px(4, 9, 14, 8, "#e0b040"), px(4, 5, 3, 4, "#e0b040"), px(10, 3, 3, 6, "#e0b040"), px(15, 5, 3, 4, "#e0b040"), px(5, 12, 12, 2, "#b04030"), px(10, 11, 2, 4, "#ffe6a0");
  } else {
    g.fillStyle = "#7ac0ff", g.beginPath(), g.arc(11, 13, 7, Math.PI, 0), g.fill(), px(4, 13, 15, 4, "#7ac0ff"), px(7, 11, 2, 2, "#0a0918"), px(13, 11, 2, 2, "#0a0918");
  }
  return c;
}

// ── 목록 ──
let LISTS = null;
function lists(api) {
  if (LISTS) return LISTS;
  const base = Object.values(IT.BASE);
  const goods = Object.values(LT.LOOT).filter((L) => L.good);
  LISTS = {
    foe: api.FOES.map((f) => ({ t: "foe", ...f, group: f.zname })),
    boss: ZONE_BOSSES.map((b, i) => ({ t: "boss", id: b.id, i, name: b.name, sub: BESTIARY[b.zone]?.name ?? "" })),
    mat: [{ t: "item", id: "STONE", name: "융합석", stack: 1 }, ...goods.filter((L) => L.good.cat === "raw" || L.good.cat === "ref").map((L) => ({ t: "item", lid: L.lid, name: L.name, tier: L.good.t, stack: 1 }))],
    use: goods.filter((L) => L.good.cat === "tool" || L.good.cat === "use").map((L) => ({ t: "item", lid: L.lid, name: L.name, tier: L.good.t, stack: 1 })),
    drop: Object.values(LT.LOOT).filter((L) => !L.good && !L.pouch && L.monster).map((L) => ({ t: "item", lid: L.lid, name: L.name, stack: 1, group: L.zname, sub: L.monster })),
    zone: [{ t: "zone", id: "d_arena", name: "시험장" }, ...Object.entries(BESTIARY).map(([id, Z]) => ({ t: "zone", id, name: Z.name }))],
  };
  for (const k of Object.keys(KIND)) LISTS[k] = base.filter((b) => b.kind === k).map((b) => ({ t: "item", id: b.id, name: b.name, gear: 1, relic: b.id.startsWith("B"), sub: KIND[k] }));
  return LISTS;
}

export function closePanel() {
  if (!P) return;
  P.el.remove(), P.tip.remove();
  P.io?.disconnect();
  clearInterval(P.retry);
  removeEventListener("resize", fitPanel);
  P = null;
}
// 작은 창(휴대폰 모양으로 줄인 창 등): 창 전체를 줄여 화면 높이 · 폭(40%)에 맞춘다 — 넘치면 아래 줄이 겹치던 것
function fitPanel() {
  const r = P?.el;
  if (!r || !r.getClientRects().length) return; // 숨겨져 있으면 (position:fixed라 offsetParent는 늘 null)
  r.style.zoom = "1", (r.style.maxHeight = "none");
  const nh = Math.min(560, r.offsetHeight || 560), z = // 기준 높이 560 (목록은 그 안에서 스크롤)
    Math.max(0.5, Math.min(1, (innerHeight - 16) / nh, (innerWidth * 0.42) / 356));
  r.style.zoom = String(z), (r.style.maxHeight = `${(innerHeight - 16) / z}px`);
}
// 가방이 열렸는지에 따라 나오고 들어간다
export function showPanel(on) {
  if (!P || P.shown === on) return;
  P.shown = on;
  P.el.classList.toggle("show", on);
  on && fitPanel();
  on || ((P.tip.style.display = "none"), document.activeElement?.blur?.());
}
export function openPanel(api) {
  closePanel();
  if (!document.getElementById("tm-css2")) { const st = el("style"); st.id = "tm-css2"; st.textContent = CSS; document.head.append(st); }
  document.getElementById("tm-css")?.remove();
  const T = api.T, L = lists(api);
  const root = el("div", "tm"), tip = el("div", "tm-tip");
  P = { el: root, tip, api, tab: "foe", fz: [null, null], wait: new Set() };
  // 머리
  const head = el("div", "tm-h");
  head.append(el("div", "tm-moon"), el("div", "tm-t", "테스트 모드"));
  const body = el("div", "tm-body");
  root.append(head, body);
  // 탭
  const tabs = el("div", "tm-tabs"), tabEl = {};
  for (const [k, name] of TABS) {
    const t = el("div", "tm-tab");
    t.dataset.k = k;
    t.onclick = () => setTab(k);
    hover(t, () => [name]);
    tabEl[k] = t;
    tabs.append(t);
  }
  // 창: 이름 + 찾기 · 선택 줄 · 격자
  const win = el("div", "tm-win"), top = el("div", "tm-top"), nameEl = el("div", "tm-name"), q = el("input", "tm-q");
  q.type = "text", q.spellcheck = !1;
  top.append(nameEl, q);
  const opt = el("div", "tm-opt"), grid = el("div", "tm-grid");
  win.append(top, opt, grid);
  // 융합 칸
  const fzRow = el("div", "tm-fz"), fa = el("div", "tm-sl"), fb = el("div", "tm-sl"), fr = el("div", "tm-sl res"), msg = el("div", "tm-m");
  fzRow.append(fa, el("div", "tm-op", "+"), fb, el("div", "tm-op", "="), fr, msg);
  const foot = el("div", "tm-foot"), bClear = el("div", "tm-b", "엔티티 모두 지우기"), bLeave = el("div", "tm-b red", "테스트 모드 나가기");
  foot.append(bClear, bLeave);
  bClear.onclick = () => (api.clearAll(), say("적 · 바닥 물건 · 시체를 모두 지웠다"));
  bLeave.onclick = () => api.leave();
  body.append(tabs, win, fzRow, foot);
  document.body.append(root, tip);
  addEventListener("resize", fitPanel);
  fitPanel();

  const say = (s, bad) => ((msg.textContent = s ?? ""), msg.classList.toggle("bad", !!bad));
  const sc = () => api.run();
  // 키: 찾기 칸에 칠 때만 게임으로 안 보낸다 (다른 곳을 누른 뒤엔 키가 그대로 게임으로)
  for (const ev of ["keydown", "keyup", "keypress"]) root.addEventListener(ev, (e) => { if (e.target.tagName === "INPUT") { e.stopPropagation(); e.key === "Escape" && e.target.blur(); } }, !0);
  root.addEventListener("pointerdown", (e) => e.target !== document.activeElement && document.activeElement?.tagName === "INPUT" && document.activeElement.blur());
  root.addEventListener("contextmenu", (e) => e.preventDefault());
  q.oninput = () => render();

  // 말풍선
  function hover(node, lines) {
    node.addEventListener("pointerenter", () => { const [a, b] = lines(); tip.innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ""}`; tip.style.display = "block"; });
    node.addEventListener("pointermove", (e) => { tip.style.left = e.clientX + 14 + "px"; tip.style.top = e.clientY + 12 + "px"; });
    node.addEventListener("pointerleave", () => (tip.style.display = "none"));
  }
  // 그림 채우기: 보일 때만 (몬스터는 굽기를 부르고, 다 구워질 때까지 다시 본다)
  const io = (P.io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) (io.unobserve(e.target), paint(e.target)); }, { root: grid, rootMargin: "400px 0px" }));
  function paint(node) {
    const e = node._e, s = sc();
    if (!s || !e) return;
    let cv = null;
    if (e.t === "foe" || e.t === "boss") {
      cv = foeThumb(s, e.id);
      if (!cv) {
        node.classList.add("wait");
        P.wait.add(node); // 뒤 스레드를 못 쓰는 브라우저: 시트가 다 구워지면 150ms마다 다시 보는 쪽이 칠한다
        // 한 장 썸네일이 오면 바로 칠한다 (시트 전체는 뒤에서 계속 굽는다 — 소환할 때 쓰려고)
        return void foeThumbLoad(e.id, 36, () => node.isConnected && !node.querySelector("canvas") && paint(node));
      }
    } else if (e.t === "item") cv = itemThumb(s, previewItem(e, T.grade));
    node.classList.remove("wait");
    P.wait.delete(node);
    cv && node.prepend(cv);
  }
  P.retry = setInterval(() => { for (const n of [...P.wait]) n.isConnected ? paint(n) : P.wait.delete(n); }, 150);
  // 몬스터 · 보스 시트(소환할 때 쓸 전체 그림)는 썸네일이 다 끝난 뒤 뒤 스레드에서 굽는다 — 썸네일과 CPU를 나눠 쓰지 않게
  setTimeout(() => whenThumbsIdle(() => P && sc() && preloadRegion(sc(), -1, [...L.foe.map((f) => f.id), ...L.boss.map((b) => b.id)])), 300);

  // 칸 하나
  function slot(e) {
    if (e.t === "zone") {
      const r = el("div", "tm-row", `<b>◆</b>${e.name}`);
      r.onclick = () => (api.goZone(e.id), say(`${e.name}(으)로`));
      return r;
    }
    const n = el("div", "tm-sl" + (e.elite ? " el" : ""));
    n._e = e;
    e.tier && n.append(el("i", "", ROMAN[e.tier]));
    hover(n, () => [e.name, e.t === "foe" ? `${e.zname}${e.elite ? " · 정예" : ""}` : e.t === "boss" ? `보스 · ${e.sub}` : e.sub ?? (e.tier ? `티어 ${ROMAN[e.tier]}` : "")]);
    n.addEventListener("pointerdown", (ev) => {
      if (ev.button === 1 || P.hold) return;
      ev.preventDefault();
      if (e.t === "foe") return say(api.spawn(e.id, ev.button === 2 ? 1 : T.n));
      if (e.t === "boss") return say(api.spawnBoss(e.i) + " — 보스 방으로");
      if (ev.button === 2) return toBag(e, null, ev.shiftKey);
      hold(ev, e, null);
    });
    io.observe(n);
    return n;
  }
  // 가방에 바로 (오른쪽 누름 · 게임 화면에 놓기). Shift = 쌓이는 것 한 묶음
  function toBag(e, item, shift, at) {
    const it = item ?? api.makeItem(e, T.grade), n = e?.stack && shift ? LT.STACK_MAX : 1;
    if (!it) return say("만들 수 없음", 1);
    say(at ? api.dropAt(it, at[0], at[1], n) : api.give(it, !1, n));
    item && ((P.fz = [null, null]), drawFz(), say(it.name)); // 융합 결과를 꺼내면 융합 칸 재료는 사라진다
  }
  // 집어 들기: 누른 채 끌어 놓거나, 눌렀다 떼면 손에 붙어 있다가 다음 누름에 놓인다
  //   놓는 곳: 융합 칸 = 재료로 · 게임 화면 = 가방에 · 도구 창 다른 곳 / 오른쪽 누름 = 내려놓기
  function hold(ev, e, item) {
    const s = sc();
    const H = (P.hold = { e, item, x0: ev.clientX, y0: ev.clientY, moved: !1, ghost: el("div", "tm-ghost") });
    const cv = s && itemThumb(s, item ?? previewItem(e, T.grade));
    cv && H.ghost.append(cv);
    document.body.append(H.ghost);
    tip.style.display = "none";
    const at = (x, y) => ((H.ghost.style.left = x - 18 + "px"), (H.ghost.style.top = y - 18 + "px"));
    at(ev.clientX, ev.clientY);
    const move = (m) => (at(m.clientX, m.clientY), Math.hypot(m.clientX - H.x0, m.clientY - H.y0) > 5 && (H.moved = !0));
    const end = () => {
      window.removeEventListener("pointermove", move, !0), window.removeEventListener("pointerup", up, !0), window.removeEventListener("pointerdown", down, !0), window.removeEventListener("keydown", esc, !0);
      H.ghost.remove();
      P.hold = null;
    };
    const drop = (x, y, right, shift) => {
      end();
      if (right) return;
      const t = document.elementFromPoint(x, y), fz = t?.closest?.(".tm-fzs");
      if (fz) return void (e?.gear ? putFz(+fz.dataset.i, e) : item ? putFz(+fz.dataset.i, fzOf(item)) : say("융합 재료가 아님", 1));
      if (t?.closest?.(".tm")) return;
      toBag(e, item, shift, [x, y]);
    };
    const up = (u) => H.moved && drop(u.clientX, u.clientY, !1, u.shiftKey);
    const down = (d) => (d.preventDefault(), d.stopPropagation(), drop(d.clientX, d.clientY, d.button === 2, d.shiftKey));
    const esc = (k) => k.key === "Escape" && (k.stopPropagation(), end());
    window.addEventListener("pointermove", move, !0);
    window.addEventListener("pointerup", up, !0);
    setTimeout(() => P.hold === H && window.addEventListener("pointerdown", down, !0), 0);
    window.addEventListener("keydown", esc, !0);
  }
  // 융합 칸 (e.it = 실제 아이템: 1차 결과물 → 2차 융합)
  const fzOf = (it) => ({ t: "item", it, name: it.name, gear: 1, sub: KIND[it.kind] ?? "" });
  function putFz(i, e) {
    P.fz[i] = e;
    drawFz();
  }
  function drawFz() {
    const s = sc();
    for (const [i, node] of [[0, fa], [1, fb]]) {
      node.replaceChildren();
      const e = P.fz[i];
      e && s && node.append(itemThumb(s, e.it ?? previewItem(e, T.grade)) ?? "");
    }
    fr.replaceChildren();
    P.fzRes = null;
    if (!P.fz[0] || !P.fz[1]) return say("");
    const r = api.fuse(P.fz[0], P.fz[1], T.grade);
    if (!r.item) return say(r.err || "만들 수 없는 조합", 1);
    P.fzRes = r.item;
    s && fr.append(itemThumb(s, r.item) ?? "");
    say(r.item.name);
  }
  for (const [i, node] of [[0, fa], [1, fb]]) {
    node.classList.add("tm-fzs");
    node.dataset.i = i;
    node.addEventListener("pointerdown", (ev) => !P.hold && ev.button === 0 && putFz(i, null));
    hover(node, () => [P.fz[i]?.name ?? "융합 재료", P.fz[i]?.sub ?? ""]);
  }
  fr.addEventListener("pointerdown", (ev) => {
    if (!P.fzRes || P.hold) return;
    ev.preventDefault();
    ev.button === 2 ? toBag(null, P.fzRes) : ev.button === 0 && hold(ev, null, P.fzRes);
  });
  hover(fr, () => [P.fzRes?.name ?? "융합 결과", P.fzRes ? `${KIND[P.fzRes.kind] ?? ""}` : ""]);
  // 가방 창에서 끌어 온 물건을 도구 창 위에 놓으면: 융합 칸이면 재료로 (가방에서는 빼지 않음)
  root.addEventListener("pointerup", (ev) => {
    const it = api.takeGameDrag();
    if (!it) return;
    const fz = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.(".tm-fzs"), b = it.tier === 0 && IT.BASE[it.id];
    if (!fz) return;
    // 1차 융합 결과(가방의 융합 무기 등)도 2차 융합 재료로
    if (!b || !KIND[b.kind]) return it.tier >= 1 && KIND[it.kind] ? putFz(+fz.dataset.i, fzOf(it)) : say("융합 재료가 아님", 1);
    putFz(+fz.dataset.i, { t: "item", id: b.id, name: b.name, gear: 1, sub: KIND[b.kind] });
  }, !0);

  // 선택 줄
  function chips(label, vals, get, set, fmt = (v) => v) {
    for (const v of vals) {
      const c = el("div", "tm-chip" + (get() === v ? " on" : ""), fmt(v));
      c.onclick = () => (set(v), render());
      label && hover(c, () => [label]);
      opt.append(c);
    }
  }
  function tog(parent, label, key, on) {
    const t = el("div", "tm-tog" + (T[key] ? " on" : ""), `<s></s>${label}`);
    t.onclick = () => ((T[key] = !T[key]), t.classList.toggle("on", T[key]), on?.());
    parent.append(t);
    return t;
  }
  function options() {
    opt.replaceChildren();
    const k = P.tab;
    if (k === "foe") {
      chips("마리 수", [1, 3, 5, 10], () => T.n, (v) => (T.n = v), (v) => `${v}마리`);
      opt.append(el("div", "tm-sep"));
      chips("체력 배율", [0.1, 1, 10, 100], () => T.hp, (v) => (T.hp = v), (v) => `체력 ×${v}`);
      opt.append(el("div", "tm-sep"));
      tog(opt, "가만히", "still");
    } else if (["weapon", "skill", "magic", "armor", "rune", "mat", "use"].includes(k)) chips("티어", [1, 2, 3, 4, 5, 6, 7, 8, 9], () => T.grade, (v) => ((T.grade = v), drawFz()), (v) => ROMAN[v]);
  }
  // 설정: 켜고 끄기 + 능력치 표 (− 값 +, 값은 직접 칠 수도 있음 · 바꾼 줄은 금빛, 「원래」 = 원래대로)
  function settings() {
    const s = el("div", "tm-set");
    s.append(el("div", "tm-l", "주인공"));
    tog(s, "무적 (체력 늘 가득)", "god");
    tog(s, "쿨타임 없음", "nocd");
    tog(s, "마나 무한", "mana");
    const hb = el("div", "tm-b", "체력 회복");
    hb.onclick = () => (api.heal(), say("체력 가득"));
    s.append(hb);
    s.append(el("div", "tm-l", "능력치"));
    for (const [k, name, step, dp] of api.STATS) {
      const r = el("div", "tm-st" + (k in T.over ? " on" : "")), minus = el("div", "tm-chip", "−"), plus = el("div", "tm-chip", "+"), inp = el("input", "tm-q tm-n"), back = el("div", "tm-chip tm-bk", "원래");
      const fmt = (v) => (v == null ? "" : (+v).toFixed(dp));
      const show = () => ((inp.value = fmt(api.statOf(k))), r.classList.toggle("on", k in T.over));
      const set = (v) => (Number.isFinite(v) && (api.setStat(k, Math.max(0, +v.toFixed(dp + 1))), show()));
      inp.type = "text";
      minus.onclick = () => set((api.statOf(k) ?? 0) - step);
      plus.onclick = () => set((api.statOf(k) ?? 0) + step);
      inp.onchange = () => set(parseFloat(inp.value));
      inp.onkeydown = (ev) => ev.key === "Enter" && inp.blur();
      back.onclick = () => (api.setStat(k, null), show());
      hover(back, () => [`원래 ${fmt(api.baseOf(k))}`]);
      r.append(el("span", "", name), minus, inp, plus, back);
      show();
      s.append(r);
    }
    return s;
  }
  const settingsRefresh = () => P.tab === "set" && render();

  // 그리기
  function render() {
    EP++;
    const k = P.tab, s = q.value.trim();
    tip.style.display = "none";
    grid.replaceChildren();
    P.wait.clear();
    options();
    const name = TABS.find((t) => t[0] === k)?.[1] ?? "";
    let list;
    if (s) {
      nameEl.textContent = "찾기";
      opt.replaceChildren();
      list = ["foe", "boss", "weapon", "skill", "magic", "armor", "rune", "mat", "use", "drop"].flatMap((t) => L[t]).filter((e) => e.name.includes(s) || e.sub?.includes(s) || e.zname?.includes(s));
    } else if (k === "set") return void ((nameEl.textContent = name), grid.append(settings()));
    else {
      nameEl.textContent = name;
      list = L[k];
      if (k === "mat" || k === "use") list = list.filter((e) => !e.tier || e.tier === T.grade);
    }
    let g0 = null;
    const frag = document.createDocumentFragment();
    for (const e of list.slice(0, 1500)) {
      const g = !s && e.group;
      g && g !== g0 && ((g0 = g), frag.append(el("div", "tm-g", g)));
      frag.append(slot(e));
    }
    grid.append(frag);
    grid.scrollTop = 0;
  }
  function setTab(k) {
    P.tab = k;
    q.value = "";
    for (const [kk, t] of Object.entries(tabEl)) t.classList.toggle("on", kk === k);
    render();
  }
  // 탭 그림: 대표 그림 (몬스터는 구워지면 바꾼다)
  function tabIcons() {
    const s = sc();
    if (!s) return;
    const rep = { weapon: "W01", skill: Object.keys(IT.BASE).find((i) => IT.BASE[i].kind === "skill"), magic: Object.keys(IT.BASE).find((i) => IT.BASE[i].kind === "magic"), armor: Object.keys(IT.BASE).find((i) => IT.BASE[i].kind === "armor"), rune: Object.keys(IT.BASE).find((i) => IT.BASE[i].kind === "rune") };
    for (const [k, t] of Object.entries(tabEl)) {
      let cv = null;
      if (rep[k]) cv = itemThumb(s, previewItem({ id: rep[k] }, 1), 22);
      else if (k === "mat") cv = L.mat[1] && itemThumb(s, previewItem(L.mat[1], 1), 22);
      else if (k === "use") cv = L.use.find((e) => e.tier === 1 && /use/.test(LT.LOOT[e.lid]?.shape ?? "")) ?? L.use[0], cv = cv && itemThumb(s, previewItem(cv, 1), 22);
      else if (k === "drop") cv = L.drop[0] && itemThumb(s, previewItem(L.drop[0], 1), 22);
      else if (k === "foe") (cv = foeThumb(s, L.foe[0].id, 22)) || foeThumbLoad(L.foe[0].id, 22, () => P && tabIcons());
      cv = cv || glyph(k);
      t.replaceChildren(cv);
    }
  }
  tabIcons();
  setTimeout(tabIcons, 3000);
  setTab("foe");
  // 보스 · 나머지 몬스터 썸네일도 굽기 시작 (지금 탭보다 뒤 차례) — 탭을 열 때 이미 되어 있게
  //   첫 탭의 보이는 칸(IntersectionObserver는 한 박자 뒤에 알린다)이 먼저 스레드를 잡도록 조금 뒤에
  setTimeout(() => {
    if (!P) return;
    const ep0 = EP;
    EP = 0;
    for (const e of [...L.foe, ...L.boss]) foeThumbLoad(e.id, 36, () => {});
    EP = ep0;
  }, 250);
}
