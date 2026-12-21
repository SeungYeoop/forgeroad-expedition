// 하는 일: 미리 구운 이펙트(public/baked/fx — tools/fxbake.mjs, 그림 엔진 pixelfx MIT)를 받아서 튼다
//   묶음: core(칼빛 · 불꽃 · 먼지 · 고리, 강철색) · 속성 열 · mx_섞인 속성. 처음 쓸 때 받고, 올 때까지는 null → 부르는 쪽이 예전 그림을 쓴다
//   폰에서는 그림을 계산하지 않는다: 큰 그림 한 장에서 장만 넘긴다. 다른 색이 필요하면 tint로 한 번만 다시 칠해 둔다
// 쓰는 곳: pfx.js · vfx.js · skillfx.js · glue/fxbridge.js · foeproj.js · hitpunch.js · guardfx.js
import * as FXT from "./fxtier.js";
import { TCOL } from "./fxtiercol.js";
import * as TP from "./tierpow.js";
/* global __FXSHEETS__ */
const MAN = typeof __FXSHEETS__ === "undefined" ? {} : __FXSHEETS__; // { 묶음: 파일 지문 } (vite.config.js)

const ST = new Map(); // 묶음 → "load" | "ok" | "no"
const META = new Map(); // "묶음.이름" → { n, w, h }
// 받는 중이거나 다 받음 (예전 그림을 미리 구울 필요가 없다)
export const loading = (pack) => ST.get(pack) === "load" || ST.get(pack) === "ok";
export const ready = (pack) => ST.get(pack) === "ok";

export function need(sc, pack) {
  if (ST.has(pack)) return ready(pack);
  if (!MAN[pack] || typeof Image === "undefined" || !sc?.game) return ST.set(pack, "no"), !1;
  ST.set(pack, "load");
  const url = `baked/fx/${pack}-${MAN[pack]}`, g = sc.game;
  const pic = () => new Promise((ok, bad) => { const im = new Image(); (im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im))), (im.onerror = bad), (im.src = url + ".webp"); });
  const get = () => Promise.all([pic(), fetch(url + ".json").then((r) => (r.ok ? r.json() : Promise.reject(r.status)))]);
  get().catch(() => new Promise((r) => setTimeout(r, 1500)).then(get)).then(([im, J]) => {
    const T = g.textures.addImage(`fxp_${pack}`, im);
    for (const [n, s] of Object.entries(J)) reg(g, T, `${pack}.${n}`, s);
    pack === "core" && gray(im, T.key);
    ST.set(pack, "ok");
  }).catch((e) => (console.warn("[이펙트 그림]", pack, e), setTimeout(() => ST.delete(pack), 20000)));
  return !1;
}
// 장 등록: 잘라 낸 자리(trim)와 원점(pivot)까지. 원점은 장이 바뀔 때마다 Phaser가 맞춘다
function reg(g, T, key, [w, h, ox, oy, fps, loop, ...f]) {
  const frames = [];
  for (let i = 0; i * 6 < f.length; i++) {
    const [x, y, cw, ch, dx, dy] = f.slice(i * 6, i * 6 + 6), n = `${key}.${i}`, F = T.add(n, 0, x, y, Math.max(1, cw), Math.max(1, ch));
    F.setTrim(w, h, dx, dy, Math.max(1, cw), Math.max(1, ch)), (F.customPivot = !0), (F.pivotX = ox / w), (F.pivotY = oy / h);
    frames.push({ key: T.key, frame: n });
  }
  META.set(key, { n: frames.length, w, h, ox, oy, fps, loop, f, tex: T.key });
  g.anims.create({ key, frames, frameRate: fps, repeat: loop ? -1 : 0 });
}
// 장면을 열 때: 공통 묶음은 바로, 속성 묶음은 하나씩 사이를 두고 (싸움 중에 처음 부르면 예전 그림이 잠깐 보인다)
export function warm(sc) {
  FXT.hook(sc), need(sc, "core"), need(sc, "fuse");
  const L = ["fire", "ice", "lightning", "poison", "earth", "dark", "arcane", "wind", "light", "phys"].filter((p) => !ST.has(p));
  L.length && sc.time.addEvent({ delay: 450, repeat: L.length - 1, callback: () => need(sc, L.shift()) });
}
export const has = (key) => META.has(key);
export const metaOf = (key) => META.get(key);
export const texOf = (key) => META.get(key)?.tex;
export const durOf = (key) => { const m = META.get(key); return m ? m.n / m.fps : 0; };

// 다른 색으로: 밝기를 다섯 색 [밝음 → 어둠] 위에 다시 얹는다. 색은 조금 뭉뚱그려 벌 수를 줄인다
const q8 = (v) => Math.min(255, Math.round(v / 24) * 24), snap = (c) => (q8((c >> 16) & 255) << 16) | (q8((c >> 8) & 255) << 8) | q8(c & 255);
const up = (c, k) => { const f = (s) => Math.round(((c >> s) & 255) * (1 - k) + (k > 0 ? 255 : 0) * k); return (f(16) << 16) | (f(8) << 8) | f(0); }, dn = (c, k) => { const f = (s) => Math.round(((c >> s) & 255) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
// 덧붙는 티어 빛(fxtier.js)을 어느 속성 것으로 낼까: 속성 이름 · 섞인 속성(mx) · 칠한 색에서 가장 가까운 것 (잿빛이면 phys)
const gap = (a, b) => Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255)), NEAR = new Map();
export const colOf = (el) => (TCOL[el] ? el : "phys");
function nearEl(c) {
  if (NEAR.has(c)) return NEAR.get(c);
  const hi = Math.max((c >> 16) & 255, (c >> 8) & 255, c & 255), lo = Math.min((c >> 16) & 255, (c >> 8) & 255, c & 255);
  const e = hi - lo < hi * 0.2 ? "phys" : Object.keys(TCOL).reduce((b, k) => { const d = Math.min(gap(TCOL[k][1], c), gap(TCOL[k][2], c)); return d < b[1] ? [k, d] : b; }, ["phys", 1e9])[0];
  return NEAR.size > 300 && NEAR.clear(), NEAR.set(c, e), e;
}
const MIXC = {};
export const mixOf = (M) => { for (const [id, v] of Object.entries(M)) MIXC[id] = v[0]; };
const USED = new Map(); // 다시 칠한 벌 열쇠 → 그림 이름 (가장 오래 안 쓴 것부터 — 쓸 때마다 뒤로)
let TSEQ = 0;
// 공통 묶음은 물들여 쓰는 일이 잦다: 밝기 · 투명도만 조금씩(한 번에 96줄) 미리 뽑아 두어, 새 색이 나올 때 큰 그림을 다시 풀지 않는다
const GRAY = new Map(), GRAYING = new Set(); // 그림 열쇠 → { W, L 밝기, A 투명도 }
function gray(im, key) {
  const W = im.width, H = im.height, G = { W, L: new Uint8Array(W * H), A: new Uint8Array(W * H) }, c = document.createElement("canvas"), STEP = 96;
  (c.width = W), (c.height = STEP);
  const g = c.getContext("2d", { willReadFrequently: !0 });
  let y = 0;
  const go = () => {
    g.clearRect(0, 0, W, STEP), g.drawImage(im, 0, -y);
    const n = Math.min(STEP, H - y), D = g.getImageData(0, 0, W, n).data, o = y * W;
    for (let i = 0, k = o; i < D.length; i += 4, k++) D[i + 3] && ((G.L[k] = (D[i] * 77 + D[i + 1] * 150 + D[i + 2] * 29) >> 8), (G.A[k] = D[i + 3]));
    (y += n) < H ? setTimeout(go, 12) : (GRAY.set(key, G), (c.width = c.height = 1));
  };
  go();
}
export function tinted(sc, key, tint, pal) {
  const m = META.get(key);
  if (!m) return null;
  const t = snap(tint), k2 = `${key}#${t.toString(16)}${pal ? "p" + snap(pal[1]).toString(16) : ""}`; // pal = [밝음 → 어둠] 다섯 색이 있으면 그 색 그대로
  if (META.has(k2)) { const tk = USED.get(k2); tk && (USED.delete(k2), USED.set(k2, tk)); return k2; }
  const n = m.n, f = m.f.slice(), at = [];
  let area = 0, big = 1;
  for (let i = 0; i < n; i++) (area += f[i * 6 + 2] * f[i * 6 + 3]), (big = Math.max(big, f[i * 6 + 2]));
  const MW = Math.min(512, Math.max(big, Math.ceil(Math.sqrt(area * 1.3))));
  let x = 0, y = 0, rh = 0;
  for (let i = 0; i < n; i++) { const w = f[i * 6 + 2], h = f[i * 6 + 3]; x + w > MW && ((x = 0), (y += rh), (rh = 0)), at.push([x, y]), (x += w), (rh = Math.max(rh, h)); }
  const MH = Math.max(1, y + rh), tex = sc.textures.createCanvas(`fxt_${k2}~${++TSEQ}`, MW, MH), g = tex.getContext(), G = GRAY.get(m.tex);
  // 처음 다시 칠하는 묶음: 밝기 원본을 뒤에서 조금씩 뽑아 둔다 (티어 색은 칠하는 일이 잦다 — 다음부터 빠른 길)
  G || GRAYING.has(m.tex) || (GRAYING.add(m.tex), gray(sc.textures.get(m.tex).getSourceImage(), m.tex));
  const R = pal ? [pal[4] ?? dn(t, 0.22), pal[3] ?? dn(t, 0.55), t, pal[1], pal[0]] : [dn(t, 0.22), dn(t, 0.55), t, up(t, 0.45), 0xffffff], L = new Uint8Array(768);
  for (let v = 0; v < 256; v++) { const u = (v / 255) * 4, i = Math.min(3, Math.floor(u)), k = u - i; for (let c = 0; c < 3; c++) { const s = 16 - c * 8; L[v * 3 + c] = ((R[i] >> s) & 255) * (1 - k) + ((R[i + 1] >> s) & 255) * k; } }
  let im;
  if (G) {
    const D = (im = g.createImageData(MW, MH)).data;
    for (let i = 0; i < n; i++) { const [a, b, w, h] = f.slice(i * 6, i * 6 + 4), [X, Y] = at[i]; for (let q = 0; q < h; q++) for (let p = 0, S = (b + q) * G.W + a, d = ((Y + q) * MW + X) * 4; p < w; p++, S++, d += 4) if (G.A[S]) { const v = G.L[S] * 3; (D[d] = L[v]), (D[d + 1] = L[v + 1]), (D[d + 2] = L[v + 2]), (D[d + 3] = G.A[S]); } }
  } else {
    const src = sc.textures.get(m.tex).getSourceImage();
    for (let i = 0; i < n; i++) { const [a, b, w, h] = f.slice(i * 6, i * 6 + 4); w && g.drawImage(src, a, b, w, h, at[i][0], at[i][1], w, h); }
    const D = (im = g.getImageData(0, 0, MW, MH)).data;
    for (let i = 0; i < D.length; i += 4) if (D[i + 3]) { const v = ((D[i] * 77 + D[i + 1] * 150 + D[i + 2] * 29) >> 8) * 3; (D[i] = L[v]), (D[i + 1] = L[v + 1]), (D[i + 2] = L[v + 2]); }
  }
  for (let i = 0; i < n; i++) (f[i * 6] = at[i][0]), (f[i * 6 + 1] = at[i][1]);
  g.putImageData(im, 0, 0), tex.refresh();
  reg(sc.game, tex, k2, [m.w, m.h, m.ox, m.oy, m.fps, m.loop, ...f]);
  USED.set(k2, tex.key);
  // 오래된 벌은 지운다. 그림은 4초 뒤에(아직 도는 것이 끝나게) · 그 사이 같은 색을 다시 칠하면 새 이름으로 만든다
  if (USED.size > 320) {
    const [old, tk] = USED.entries().next().value;
    USED.delete(old), sc.anims.remove(old), META.delete(old);
    // 4초 뒤에 지우되, 그때도 화면에서 쓰는 그림이면 남겨 둔다 (지우면 그리던 것이 멈춘다)
    const drop = () => { if (!sc.textures.exists(tk)) return; sc.sys?.displayList?.list?.some((o) => o.texture?.key === tk) ? sc.time.delayedCall(4000, drop) : sc.textures.remove(tk); };
    sc.time.delayedCall(4000, drop);
  }
  return k2;
}

// 티어 색 미리 칠하기 (12/21): 낀 장비의 속성 · 티어 색을 싸움 전에 장면마다 2ms씩 칠해 둔다 — 처음 칠하는 순간 끊기지 않게 (glue/fields.js gearArt)
const CORE_HOT = /^(slash|heavy|spin|twin|stab|spark|slam|ring|star|crit)/;
export function warmTier(sc, el, g) {
  const P = TP.palOf(colOf(el), g);
  if (!P || !sc.events) return;
  const W = sc.__fxw ?? (sc.__fxw = { q: [], done: new Set(), on: !1 });
  for (const pack of [colOf(el), "core"]) W.q.push({ pack, P, g });
  if (W.on) return;
  W.on = !0;
  const f = () => {
    const t0 = performance.now();
    while (W.q.length && performance.now() - t0 < 2) {
      const J = W.q[0];
      if (!need(sc, J.pack)) return; // 아직 받는 중
      const tex = META.get(`${J.pack}.${J.pack === "core" ? "slash0" : "burst0"}`)?.tex;
      if (tex && !GRAY.has(tex)) { GRAYING.has(tex) || (GRAYING.add(tex), gray(sc.textures.get(tex).getSourceImage(), tex)); return; } // 밝기 원본부터
      J.keys ??= [...META.keys()].filter((k) => k.startsWith(J.pack + ".") && k.split(".").length === 2 && (J.pack !== "core" || CORE_HOT.test(k.slice(5))));
      const k = J.keys.shift();
      if (k && !W.done.has(k + J.g + J.P[2])) W.done.add(k + J.g + J.P[2]), tinted(sc, k, J.P[2], J.P);
      J.keys.length || W.q.shift();
    }
    W.q.length || (sc.events.off("update", f), (W.on = !1));
  };
  sc.events.on("update", f), sc.events.once("shutdown", () => (sc.events.off("update", f), (sc.__fxw = null)));
}

// 한 장면에 떠 있는 수를 막는다: 넘치면 가장 오래된 한 번짜리부터 지운다
const MAX = 120;
// 튼다. o = { depth, flip, rot, alpha, scale, tint(다시 칠할 색), dur(되풀이하는 것: 초), follow() → {x, y}, rate }
export function play(sc, pack, name, x, y, o = {}) {
  if (!need(sc, pack) || !sc.add) return null;
  let key = `${pack}.${name}`;
  // 티어 색 (tierpow.js palOf): 1 칙칙 · 4~5 밝게 · 6~8 뜨거운 덧색 · 9 금빛
  const TG = FXT.CUR.g && !/^t\d_/.test(pack) && !pack.startsWith("lg_") && !(pack === "core" && /^(aura|charge)/.test(name)) ? FXT.CUR.g : 0, /* 몸에 두르는 빛(aura · charge)은 티어 없음 */ el0 = TG ? (o.tint != null ? nearEl(o.tint) : colOf(MIXC[pack.slice(3)] ?? pack)) : null, TPAL = TG && !o.pal && !(pack === "core" && /^(dust|rock|vine|tent|s_(chain|rope|crack|pool))/.test(name)) ? TP.palOf(el0, TG) : null; // 흙먼지 · 돌 · 사슬은 제 색
  TPAL && (o = { ...o, tint: TPAL[2], pal: TPAL });
  // 12/21: 티어가 오르면 같은 이펙트도 한 단계 위 모양으로 (4티어 +1 · 7티어 +2) — 크기는 그만큼 덜 키워 커지는 비율은 그대로
  let VK = 1;
  if (TG >= 4) { const mm = /^(burst|nova|proj|orb|slam|ring|spark|star|strike|pillar|heal|tornado|breath)(\d)$/.exec(name); if (mm) { const b0 = META.get(key); for (let up = TG >= 7 ? 2 : 1; up > 0; up--) { const n2 = `${pack}.${mm[1]}${+mm[2] + up}`, b1 = META.get(n2); if (b0 && b1) { key = n2, name = `${mm[1]}${+mm[2] + up}`, VK = Math.min(1, (Math.max(b0.w, b0.h) / Math.max(b1.w, b1.h)) ** 0.5); break; } } } }
  o.tint != null && (key = tinted(sc, key, o.tint, o.pal) ?? key);
  const m = META.get(key);
  if (!m) return null;
  const sp = sc.add.sprite(Math.round(x), Math.round(y), m.tex, `${key}.0`).setDepth(o.depth ?? 29).setFlipX(!!o.flip);
  // 티어: 크기(장판은 이어 깔아서 그대로)와 덧붙는 빛 (fxtier.js)
  if (TG) {
    let k = m.loop && /^(field|cloud|s_)/.test(name) ? 1 : FXT.size() * VK * (o.scale ?? 1);
    pack === "core" && /^(slash|heavy|spin|twin|stab)/.test(name) && (k = Math.min(k, 1.3 * (o.scale ?? 1))); // 근접 기본 칼빛: 크기 차이는 티어 칼빛(tierfx.js)이 맡는다 — 3배 넘게 늘리면 굵은 흰 막대가 된다
    k !== 1 && (o = { ...o, scale: k });
    sc.__fxt && FXT.dress(sc, play, sp, name, x, y, Math.max(m.w, m.h) * 0.3 * k, el0, o);
  }
  o.rot && sp.setRotation(o.rot), o.alpha != null && sp.setAlpha(o.alpha), o.scale && sp.setScale(o.scale);
  sp.play(o.rate ? { key, timeScale: o.rate } : key);
  const L = list(sc);
  for (let i = L.length - 1; i >= 0; i--) L[i].active || L.splice(i, 1);
  if (m.loop) sc.time.delayedCall((o.dur ?? 2) * 1000, () => sp.active && sc.tweens.add({ targets: sp, alpha: 0, duration: 200, onComplete: () => sp.destroy() }));
  else L.push(sp), L.length > MAX && L.shift().destroy(), sp.once("animationcomplete", () => sp.destroy());
  if (o.ride) { const k = o.ride; k.once("destroy", () => sp.active && sp.destroy()); }
  if (o.follow) { const f = () => { if (!sp.active) return void sc.events.off("postupdate", f); const q = o.follow(); if (q === !1) return void (sc.events.off("postupdate", f), sp.destroy()); q && (sp.setPosition(Math.round(q.x), Math.round(q.y)), q.r != null && sp.setRotation(q.r)); }; sc.events.on("postupdate", f); }
  return sp;
}
// 땅이 밀릴 때(새 구역을 이을 때) 떠 있는 그림도 같이
export const shift = (sc, T) => sc.__fxp?.forEach((s) => s.active && (s.x -= T));
// 장면마다 목록 하나. 타격 멈춤 동안은 그림도 멈춘다
function list(sc) {
  if (sc.__fxp) return sc.__fxp;
  const L = (sc.__fxp = []);
  let held = !1;
  const f = () => { const on = sc.fx?.hitstop > 0; on !== held && ((held = on), L.forEach((s) => s.active && (on ? s.anims.pause() : s.anims.resume()))); };
  sc.events.on("update", f), sc.events.once("shutdown", () => (sc.events.off("update", f), (sc.__fxp = null)));
  return L;
}
// 장을 펼친 시트를 예전 열쇠 이름으로 만든다 (늘이고 장을 바꿔 끼우는 쪽이 예전 그대로 쓰게). 묶음이 아직이면 null
export function sheet(sc, pack, name, crop = 0) {
  const key = name, m = META.get(`${pack}.${name}`);
  if (sc.textures.exists(key)) return key;
  if (!m) return need(sc, pack), null;
  const H = crop || m.h, t = sc.textures.createCanvas(`${key}_src`, m.w * m.n, H), g = t.getContext(), im = sc.textures.get(m.tex).getSourceImage();
  for (let i = 0; i < m.n; i++) { const [x, y, w, h, dx, dy] = m.f.slice(i * 6, i * 6 + 6); w && g.drawImage(im, x, y, w, h, i * m.w + dx, dy, w, h); }
  t.refresh(), sc.textures.addSpriteSheet(key, t.getSourceImage(), { frameWidth: m.w, frameHeight: H });
  m.n > 1 && sc.anims.create({ key: `${key}_anim`, frames: sc.anims.generateFrameNumbers(key, { start: 0, end: m.n - 1 }), frameRate: m.fps, repeat: -1 });
  return key;
}
// 크기 고르기: 목록에서 가장 가까운 것
export const near = (L, v) => { let b = 0; for (let i = 1; i < L.length; i++) Math.abs(L[i] - v) < Math.abs(L[b] - v) && (b = i); return b; };
export const RINGS = [14, 19, 26, 35, 47, 63, 84, 112], SLAMS = [18, 30, 46, 70], BURSTS = [10, 17, 28, 44, 66], SPIKES = [15, 25, 40];

// 티어 맞힘 그림 (12/21): 주인공 공격이 맞을 때마다 그 티어만의 pixelFX 그림(t{g}_속성 hit — 2 불티 · 3 둔탁 · 4 치명 · 5 플라스마 · 6 마나 · 7 안으로 터짐 · 8 불꽃놀이 · 9 신성 낙뢰). 같은 적 90ms · 한 번에 6개까지
const HITQ = { t: 0, n: 0 };
export function tierHit(sc, T, C, g) {
  if (g < 2 || !T?.body || C.source === "dot") return;
  const now = sc.time?.now ?? 0;
  if (now - (T.__thit ?? -1e9) < 90) return;
  now - HITQ.t > 100 && ((HITQ.t = now), (HITQ.n = 0));
  if (++HITQ.n > 6) return;
  T.__thit = now;
  let pk = FXT.packOf(g, colOf(C.element ?? "phys"));
  ready(pk) || ((pk = FXT.packOf(g, "phys")), ready(pk) || need(sc, pk));
  const s = FXT.run(0, () => play(sc, pk, "hit", T.body.x + (Math.random() - 0.5) * 6, T.body.y - T.body.h * 0.5, { depth: 30.5, flip: Math.random() < 0.5 }));
  s && s.setScale(TP.W.k < 1 ? 0.7 : 1); // 크기는 구운 그림이 티어마다 정한다 (늘리면 도트가 뭉개진다)
}

// 티어 투사체 그림 (12/21): 주인공 투사체 뒤에 그 티어만의 pixelFX 탄(t{g}_속성 pj — 2~3 광선 · 4~5 플라스마 · 6~7 에너지 원반 · 8 큰 플라스마 · 9 톱니 원반)이 날아가는 쪽으로 돌아 따라붙는다. alive() → {x, y, vx, vy} | null
export function tierShot(sc, g, el, alive, side, depth = 27.9) {
  if (g < 2 || !sc.add) return null;
  let pk = FXT.packOf(g, colOf(el || "phys"));
  ready(pk) || ((pk = FXT.packOf(g, "phys")), ready(pk) || need(sc, pk));
  const q0 = alive();
  if (!q0) return null;
  const f = () => { const q = alive(); return q ? { x: q.x, y: q.y, r: Math.atan2(q.vy, q.vx) } : !1; };
  const s = FXT.run(0, () => play(sc, pk, "pj", q0.x, q0.y, { depth, dur: 99, follow: f, rot: Math.atan2(q0.vy, q0.vx) || 1e-4 }));
  s && s.setScale((side ? 0.75 : 1) * (1 + 0.14 * (g - 2))).setAlpha(side ? 0.8 : 1);
  return s;
}
