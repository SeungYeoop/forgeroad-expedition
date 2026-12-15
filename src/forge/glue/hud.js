// HUD · 미니맵
import { TOUCH } from "../touch.js";
import * as IT from "../items.js";
import * as K from "../keys.js";
import * as ZN from "../zones.js";
import * as WM from "../worldmap.js";
import { moonPx as WM_MOON } from "../worldmap.js";
import * as ZG from "../natgen.js";
import * as ICON from "../icons.js";
import * as UI from "../ui.js";
import * as QH from "../questhud.js";
import { R } from "./base.js";
import { toggleRecall } from "./recall.js";
import { hubBagOpen } from "./bag.js";
import { tabKey } from "./guild.js";
import { exitPos, toggleMap, zoneOfPlayer } from "./zonesys.js";
import { toggleDestiny } from "./destiny.js";
import { useBarCreate, useBarUpdate } from "./consume.js";
import { hubHudCreate, hubHudTick } from "./hubhud.js";

// ── HUD ──────────────────────────────────────────────
export function hudCreate(hud) {
  const ct = R.mkText;
  hud.frManaBg = hud.add.rectangle(4, 34, 168, 5, 0x141018, 0.85).setOrigin(0).setStrokeStyle(1, 0x2a3060);
  hud.frMana = hud.add.rectangle(5, 35, 0, 3, 0x4a8cff).setOrigin(0);
  hud.frManaText = ct(hud, 176, 31, "", "tiny", "#8ab8ff", { stroke: "#140e18", strokeThickness: 3 });
  // 2번 무기 칸 숨김
  const w2 = hud.wSlots[1];
  if (w2) for (const k of ["bg", "cd", "key", "star"]) w2[k]?.setAlpha?.(0);
  const f = hud.sSlots[3];
  if (f) for (const k of ["bg", "icon", "cd", "cdText", "key", "lock"]) f[k]?.setAlpha?.(0);

  hud.frFrames = [0, 1, 2].map((i) => {
    const s = hud.sSlots[i];
    return s ? hud.add.rectangle(s.bg.x, s.bg.y, 23, 23).setStrokeStyle(1, 0xffffff, 0.9).setDepth(4) : null;
  });
  hud.frKindTags = [0, 1, 2].map((i) => {
    const s = hud.sSlots[i];
    return s ? ct(hud, s.bg.x, s.bg.y - 25, "", "tiny", "#ffffff", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(5) : null;
  });
  UI.remakeHud(hud, R);
  // 스킬 칸 희귀도 테두리 (2026-11-28)
  hud.frRarImgs = [0, 1, 2].map((i) => {
    const f = hud.frFrames?.[i];
    return f ? hud.add.image(f.x, f.y, "__DEFAULT").setDepth(5).setVisible(!1) : null;
  });
  miniCreate(hud);
  hud.frQuest = new QH.QuestHud(hud, 20);
  hud.input.keyboard.addCapture("TAB");
  K.onPress(hud, "bag", () => tabKey(hud));
  // B = 귀환, V = 운명 보드 (2026-11-28)
  K.onPress(hud, "recall", () => toggleRecall(hud.run));
  K.onPress(hud, "destiny", () => toggleDestiny(hud));
  K.onPress(hud, "map", () => toggleMap(hud));
  useBarCreate(hud, K);
  WM.warmMap();
  hud.events.once("shutdown", () => (hud.frMap = null));
}

export function hudUpdate(hud) {
  UI.hudTopLayout(hud, TOUCH.active); // 터치면 HUD를 왼쪽 위 배치로 (ui.js)
  const sc = hud.run;
  const fr = sc?.fr;
  if (!fr || !hud.frMana) return;
  hud.frMana.width = Math.max(0, (hud.frManaMax ?? 166) * (fr.mana / fr.maxMana));
  UI.updateHud(hud);
  hud.frManaText.setText(`${Math.floor(fr.mana)}`);
  ["s1", "s2", "magic"].forEach((k, i) => {
    const it = fr.equip[k];
    const f = hud.frFrames?.[i], t = hud.frKindTags?.[i];
    // 바뀔 때만 다시 그린다 (setColor는 매번 글자 텍스처를 새로 만들어 렉의 원인이었다)
    const sig = it ? it.kind : "";
    if (f && f._frSig !== sig) (f._frSig = sig), f.setStrokeStyle(1, it ? ICON.KIND_COL[it.kind] : 0x403848, it ? 1 : 0.5);
    // 희귀도 테두리: 아이템이 바뀔 때만 (uid로)
    const ri = hud.frRarImgs?.[i], rs = it ? `${it.uid ?? it.id}|${IT.RARITY_OF(it)}` : "";
    ri?.visible && ri.setVisible(!1); // 희귀도 테두리는 쓰지 않는다 (2026-11-29)
    void rs;
    if (t && t._frSig !== sig) (t._frSig = sig), t.setText(it ? (it.kind === "magic" ? "마법" : "스킬") : "").setColor(it ? ICON.KIND_CSS[it.kind] : "#ffffff");
  });
  const w2 = hud.wSlots[1];
  w2?.icon?.setVisible(!1);
  const f = hud.sSlots[3];
  if (f) for (const k of ["bg", "icon", "cd", "cdText", "key", "lock"]) f[k]?.setVisible?.(!1);
  miniUpdate(hud);
  useBarUpdate(hud);
  const p = sc.player, hideQ = !!(hud.frBag || hud.frMap || hud.frDestiny || hud.modalOpen || sc.frLoad || sc.frDuel || sc.dying || p?.dead);
  hud.frQuest?.update(hideQ, () => QH.rows(sc), (L, G) => QH.trackRun(sc, L, G), sc.cameras.main, { x: p?.cx ?? 0, y: (p?.body?.y ?? 0) - 14 }, hud.game.loop.delta / 1000);
}

export const questOver = (sc, p) => !!(sc.frQuest ?? sc.hud?.()?.frQuest)?.over(p);

// 거점 · 길드 홀의 의뢰 목록
export function hubQuest(sc) {
  sc.frQuest = new QH.QuestHud(sc, 100);
  hubHudCreate(sc); // 터치: 탐험과 같은 HUD · 작은 지도
}

export function hubQuestTick(sc, dt) {
  const p = sc.player, hide = !!(sc.panelOpen || sc.frDestiny || sc.leaving || hubBagOpen(sc));
  sc.frQuest?.update(hide, () => QH.rows(sc), (L, G) => QH.trackHub(sc, L, G), sc.cameras.main, { x: p.x, y: 0 }, dt);
  hubHudTick(sc);
}

// ── 미니맵 (오른쪽 아래 · 2026-12-09 다시 그림) ─────────────────────────────
// 지금 구역 전체를 실제 지형 장(natgen)에서 8px 칸으로 재어, 배율마다 구역 전체 그림을 한 번 만들어 두고 잘라 보여 준다
//   바위: 밖 테두리 밝게(윗면은 풀색 · 천장은 어둡게) → 안쪽으로 갈수록 어둡게 · 돌 결
//   굴·방 속(뒷벽 · 땅속 빈 곳): 어두운 바탕 · 하늘: 비움 · 물: 파랑(윗면 밝게) · 발판·사다리·밧줄·승강기는 선
const MOB = !!globalThis.matchMedia?.("(pointer: coarse)").matches; // 휴대폰 · 패드: 작은 지도 조금 크게
export const MINI_W = MOB ? 118 : 100, MINI_H = MOB ? 84 : 72, MINI_C = 8, MINI_FW = MINI_W + 10, MINI_FH = MINI_H + 10;

// 확대·축소: 미니맵 한 점 = 몇 px (0 = 구역 전체가 들어가게)
const MINI_Z = [8, 16, 32, 0], MINI_ZK = "fr_minizoom2";

const mRgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

const mMix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const mShade = (c, f) => c.map((v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))));

const mHash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// 틀: 어두운 돌 바탕 · 쇠 테두리 · 지도 자리는 파인 홈 (글자 · 단추 없음)
export function miniFrameKey(hud) {
  const k = `fr_mini_frame_${MINI_FW}x${MINI_FH}`;
  if (hud.textures.exists(k)) return k;
  const W = MINI_FW, H = MINI_FH, c = document.createElement("canvas");
  c.width = W + 2;
  c.height = H + 2;
  const g = c.getContext("2d");
  const px = (x, y, col, a = 1) => ((g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a})`), g.fillRect(x, y, 1, 1));
  const edge = (x, y) => {
    const r = 3, dx = x < r ? r - x : x > W - 1 - r ? x - (W - 1 - r) : 0, dy = y < r ? r - y : y > H - 1 - r ? y - (H - 1 - r) : 0;
    if (dx && dy && dx * dx + dy * dy > r * r + 1) return -1;
    return Math.min(x, y, W - 1 - x, H - 1 - y);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) edge(x, y) >= 0 && px(x + 1, y + 2, [0, 0, 0], 0.45);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const e = edge(x, y);
      if (e < 0) continue;
      const t = y / H;
      let col = mMix([44, 43, 49], [20, 20, 22], t);
      col = mShade(col, (mHash(x >> 2, y >> 2) - 0.5) * 0.14 + (mHash(x, y) - 0.5) * 0.06);
      if (e === 0) col = [8, 8, 10];
      else if (e === 1) col = y <= 1 || x <= 1 ? [150, 146, 152] : mMix([110, 108, 116], [52, 52, 58], t);
      else if (e === 2) col = [16, 16, 18];
      px(x, y, col);
    }
  // 지도 자리 홈 (위·왼쪽 어둡게, 아래·오른쪽 밝게)
  const mx = 5, my = 5;
  for (let x = mx - 1; x <= mx + MINI_W; x++) (px(x, my - 1, [4, 4, 6]), px(x, my + MINI_H, [86, 80, 76]));
  for (let y = my - 1; y <= my + MINI_H; y++) (px(mx - 1, y, [4, 4, 6]), px(mx + MINI_W, y, [70, 66, 62]));
  hud.textures.addCanvas(k, c);
  return k;
}

// 지도 안쪽 그늘 (가장자리 어둡게 → 홈에 박힌 느낌)
export function miniShadeKey(hud) {
  const k = `fr_mini_shade_${MINI_W}x${MINI_H}`;
  if (hud.textures.exists(k)) return k;
  const c = document.createElement("canvas");
  c.width = MINI_W;
  c.height = MINI_H;
  const g = c.getContext("2d");
  for (let i = 0; i < 4; i++) {
    const a = [0.55, 0.3, 0.16, 0.07][i];
    g.fillStyle = `rgba(0,0,0,${a})`;
    g.fillRect(i, i, MINI_W - i * 2, 1);
    g.fillRect(i, i + 1, 1, MINI_H - i * 2 - 1);
    g.fillStyle = `rgba(0,0,0,${a * 0.6})`;
    g.fillRect(i, MINI_H - 1 - i, MINI_W - i * 2, 1);
    g.fillRect(MINI_W - 1 - i, i + 1, 1, MINI_H - i * 2 - 2);
  }
  hud.textures.addCanvas(k, c);
  return k;
}

function miniCreate(hud) {
  // 터치(휴대폰)면 오른쪽 위: 오른쪽 아래는 조작 버튼이 덮는다 (forge/touch.js)
  const fx = R.GAME_W - MINI_FW - 4, fy = TOUCH.active ? 4 : R.GAME_H - MINI_FH - 4, x = fx + 5, y = fy + 5;
  let zi = 1;
  try {
    const v = localStorage.getItem(MINI_ZK);
    v != null && +v >= 0 && +v < MINI_Z.length && (zi = +v);
  } catch {}
  hud.frMini = { x, y, zid: null, t: 0, zi, tex: [], key: null, offX: null, offY: null, ring: 0 };
  hud.frMiniFrame = hud.add.image(fx, fy, miniFrameKey(hud)).setOrigin(0).setDepth(-1).setAlpha(0.96);
  hud.frMiniBg = hud.add.rectangle(x, y, MINI_W, MINI_H, 0x0c0e1a, 0.78).setOrigin(0).setDepth(0);
  hud.frMiniImg = hud.add.image(x, y, "__DEFAULT").setOrigin(0).setDepth(1).setVisible(!1);
  hud.frMiniShade = hud.add.image(x, y, miniShadeKey(hud)).setOrigin(0).setDepth(1.5);
  hud.frMiniG = hud.add.graphics().setDepth(2);
  hud.frMiniAll = [hud.frMiniFrame, hud.frMiniBg, hud.frMiniImg, hud.frMiniShade, hud.frMiniG];
  // 작은 지도 조각은 모두 한 칸에 (터치 = 오른쪽 위 6 · PC = 오른쪽 아래 8) — 지도 그림은 매 프레임 움직여서 저절로 정하면 가운데로 떨어져 갈라진다
  for (const o of hud.frMiniAll) (o.__anc = TOUCH.active ? 6 : 8), (o.__ap = null);
  // 확대·축소: 마우스 휠 · 키보드 +/−
  const kb = hud.input.keyboard;
  for (const k of ["PLUS", "NUMPAD_ADD"]) kb.on(`keydown-${k}`, () => miniZoom(hud, -1));
  for (const k of ["MINUS", "NUMPAD_SUBTRACT"]) kb.on(`keydown-${k}`, () => miniZoom(hud, 1));
  hud.input.on("wheel", (p, objs, dx, dy) => {
    const M = hud.frMini;
    if (!M || !hud.frMiniBg.visible || hud.frBag || hud.frMap) return;
    p.x >= M.x - 5 && p.x < M.x + MINI_W + 5 && p.y >= M.y - 5 && p.y < M.y + MINI_H + 5 && dy && miniZoom(hud, dy > 0 ? 1 : -1);
  });
  hud.events.once("shutdown", () => {
    for (const k of hud.frMini?.tex ?? []) hud.textures.exists(k) && hud.textures.remove(k);
    hud.frMini = null;
  });
}

function miniZoom(hud, d) {
  const M = hud.frMini;
  if (!M || hud.frBag || hud.frMap) return;
  const zi = Math.max(0, Math.min(MINI_Z.length - 1, M.zi + d));
  if (zi === M.zi) return;
  M.zi = zi;
  M.t = 0;
  try {
    localStorage.setItem(MINI_ZK, String(zi));
  } catch {}
  R.sound.play("click", 0.4);
}

// 구역 전체를 8px 칸으로: 바위 · 굴·방 속 · 물
function miniGrid(sc, z) {
  const P = ZG.planOf(z, { seed: sc.world.gen.seed, Ft: R.WORLD_ROWS, up: z.kind === "zone" ? ZN.upChunk(z) : -1, down: z.kind === "zone" ? ZN.downChunk(z) : -1 });
  const C = MINI_C, GW = Math.ceil(P.WP / C), GH = Math.ceil(P.HP / C), N = GW * GH;
  const sol = new Uint8Array(N), inn = new Uint8Array(N), wat = new Uint8Array(N);
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) P.F.solid(gx * C + C / 2, gy * C + C / 2) && (sol[gy * GW + gx] = 1);
  const rect = (a, r) => {
    for (let gy = Math.max(0, Math.round(r.y0 / C)); gy < Math.min(GH, Math.round(r.y1 / C)); gy++)
      for (let gx = Math.max(0, Math.round(r.x0 / C)); gx < Math.min(GW, Math.round(r.x1 / C)); gx++) a[gy * GW + gx] = 1;
  };
  for (const w of P.walls ?? []) rect(inn, w);
  // 땅속 구역(y > 0)은 빈 곳이 다 굴 속 · 땅 구역(y = 0)은 땅 표면 아래만 · 하늘 구역은 방 뒷벽만
  const under = z.y > 0, sky = z.y < 0;
  if (under) inn.fill(1);
  else if (!sky && P.h)
    for (let gx = 0; gx < GW; gx++) {
      const s = P.h[Math.min(P.h.length - 1, Math.round(((gx + 0.5) * C) / 4))];
      for (let gy = Math.max(0, Math.floor((s + 40) / C)); gy < GH; gy++) inn[gy * GW + gx] = 1;
    }
  for (const r of P.spec ?? []) (r.t === 3 || r.t === 11 || r.t === 12) && rect(wat, r);
  return { P, sol, inn, wat, GW, GH, sky, under };
}

const miniScale = (M) => {
  const z = MINI_Z[M.zi ?? 1];
  if (z) return z;
  const { GW, GH } = M.grid;
  return Math.max(MINI_C, Math.ceil(Math.max((GW * MINI_C) / MINI_W, (GH * MINI_C) / MINI_H) / MINI_C) * MINI_C);
};

// 한 배율의 구역 전체 그림 (구역 · 배율마다 한 번)
function miniTex(hud, M, s) {
  const key = `fr_mm_${M.zid}_${s}`;
  if (hud.textures.exists(key)) return key;
  const { P, sol, inn, wat, GW, GH, under } = M.grid, z = M.z, b = s / MINI_C;
  const w = Math.ceil(GW / b), h = Math.ceil(GH / b), cls = new Uint8Array(w * h);
  // 한 점에 든 칸들: 반 넘게 바위면 바위, 물이 많으면 물, 반 넘게 굴 속이면 굴 속
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let n = 0, ns = 0, ni = 0, nw = 0;
      for (let gy = y * b; gy < Math.min(GH, (y + 1) * b); gy++)
        for (let gx = x * b; gx < Math.min(GW, (x + 1) * b); gx++) {
          const q = gy * GW + gx;
          n++;
          sol[q] ? ns++ : (wat[q] && nw++, inn[q] && ni++);
        }
      cls[y * w + x] = ns * 2 >= n ? 1 : nw * 2.5 >= n ? 3 : ni * 2 >= n ? 2 : 0;
    }
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 1 : cls[y * w + x]);
  const pal = z.reg?.pal ?? {};
  const rock = mRgb(pal.rock ?? 0x6a6070), soil = mRgb(pal.soil ?? 0x8a6a50);
  const b0 = under ? rock : mMix(rock, soil, 0.3), lum = b0[0] * 0.3 + b0[1] * 0.59 + b0[2] * 0.11;
  const base = mMix(b0, [lum, lum, lum], 0.45); // 색은 반쯤 빼고 (달밤 색이 다시 푸르게 입힌다)
  const TOP = under ? mShade(base, 0.42) : mRgb(pal.top ?? 0x9ad060), TOP2 = under ? mShade(base, 0.22) : mShade(TOP, -0.35);
  const RIM = mShade(base, 0.42), RIM_S = mShade(base, 0.22), RIM_B = mShade(base, -0.05);
  const BODY = mShade(base, -0.28), DEEP = mShade(base, -0.52), SPECK = mShade(base, -0.4);
  const INN = mShade(mMix(base, [40, 36, 56], 0.6), -0.62), INN2 = mShade(INN, 0.12);
  const WB = [46, 98, 172], WT = [150, 210, 245];
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d"), im = ctx.createImageData(w, h), d = im.data;
  const put = (x, y, c, a = 255) => {
    const k = (y * w + x) * 4;
    d[k] = c[0];
    d[k + 1] = c[1];
    d[k + 2] = c[2];
    d[k + 3] = a;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = cls[y * w + x];
      if (v === 0) continue;
      if (v === 2) {
        put(x, y, mHash(x >> 1, y >> 1) < 0.18 ? INN2 : INN, 240);
        continue;
      }
      if (v === 3) {
        put(x, y, at(x, y - 1) !== 3 && at(x, y - 1) !== 1 ? WT : WB, 230);
        continue;
      }
      const up = at(x, y - 1), dn = at(x, y + 1), lf = at(x - 1, y), rt = at(x + 1, y);
      let c;
      if (up !== 1) c = up === 0 ? TOP : RIM; // 윗면: 하늘 아래면 풀 · 굴 속이면 밝은 바위
      else if (lf !== 1 || rt !== 1) c = at(x, y - 2) === 0 && (at(x - 1, y - 1) === 0 || at(x + 1, y - 1) === 0) ? TOP2 : RIM_S;
      else if (dn !== 1) c = RIM_B;
      else if (at(x, y - 2) === 0 && b <= 2) c = TOP2; // 풀 아래 흙 한 줄
      else {
        let near = 0;
        for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) at(x + dx, y + dy) !== 1 && (near = 1);
        c = near ? BODY : mHash(x, y) < 0.09 ? SPECK : DEEP;
      }
      put(x, y, c);
    }
  // 발판 · 사다리 · 밧줄 · 덩굴 · 승강기 (바위 위에는 그리지 않는다)
  const dot = (x, y, c) => x >= 0 && y >= 0 && x < w && y < h && cls[y * w + x] !== 1 && put(x, y, c);
  for (const r of P.spec ?? []) {
    const t = r.t;
    if (t === 1 || t === 2 || t === 5 || t === 13 || t === 21) {
      const c = t === 2 ? [224, 230, 244] : t === 5 ? [130, 220, 120] : t === 13 ? [150, 118, 88] : [196, 150, 92];
      const y = Math.floor(r.y0 / s);
      for (let x = Math.floor(r.x0 / s); x <= Math.floor((r.x1 - 1) / s); x++) (t !== 13 || x % 2 === 0) && dot(x, y, c);
    } else if (t === 6 || t === 7 || t === 8 || t === 15) {
      const c = t === 6 ? [206, 172, 116] : t === 7 ? [176, 146, 104] : t === 8 ? [104, 176, 92] : [168, 176, 196];
      const x = Math.floor((r.x0 + r.x1) / 2 / s);
      for (let y = Math.floor(r.y0 / s); y <= Math.floor((r.y1 - 1) / s); y++) (t !== 6 || s > 8 || y % 2 === 0) && dot(x, y, c);
    }
  }
  // 달밤 색 (지도 그림만 · 표시들은 그대로)
  for (let q = 0; q < d.length; q += 4) d[q + 3] && WM_MOON(d, q, d[q], d[q + 1], d[q + 2]);
  ctx.putImageData(im, 0, 0);
  hud.textures.addCanvas(key, cv);
  M.tex.push(key);
  return key;
}

function miniUpdate(hud) {
  const M = hud.frMini, sc = hud.run;
  if (!M || !sc?.world || !sc.player) return;
  const now = sc.time.now;
  if (now - M.t < 66) return;
  M.t = now;
  const z = zoneOfPlayer(sc);
  const show = !!z && !hud.frBag && !hud.frMap;
  for (const o of hud.frMiniAll) o?.setVisible(show && (o !== hud.frMiniImg || M.zid === z?.id));
  if (!show) return;
  const W = sc.world, g0 = W.originChunk * 512 - z.c0 * 512;
  const pzx = sc.player.x + g0, pzy = sc.player.body.y;
  if (M.zid !== z.id) {
    for (const k of M.tex) hud.textures.exists(k) && hud.textures.remove(k);
    Object.assign(M, { grid: miniGrid(sc, z), zid: z.id, z, tex: [], key: null });
  }
  const s = miniScale(M), key = miniTex(hud, M, s);
  const src = hud.textures.get(key).getSourceImage(), tw = src.width, th = src.height;
  const fit = (c, full, v) => (full <= v ? -Math.floor((v - full) / 2) : Math.max(0, Math.min(full - v, Math.round(c / s - v / 2))));
  const offX = fit(pzx, tw, MINI_W), offY = fit(pzy, th, MINI_H);
  if (key !== M.key || offX !== M.offX || offY !== M.offY) {
    key !== M.key && hud.frMiniImg.setTexture(key);
    hud.frMiniImg.setPosition(M.x - offX, M.y - offY).setCrop(Math.max(0, offX), Math.max(0, offY), MINI_W + Math.min(0, offX), MINI_H + Math.min(0, offY)).setVisible(!0);
    Object.assign(M, { key, offX, offY });
  }
  M.ox = offX * s;
  M.oy = offY * s;
  M.sx = M.sy = s;
  const toM = (lx, y) => [M.x + (lx + g0 - M.ox) / s, M.y + (y - M.oy) / s];
  const inM = (x, y, m = 2) => x >= M.x + m && x < M.x + MINI_W - m && y >= M.y + m && y < M.y + MINI_H - m;
  const G = hud.frMiniG.clear();
  // 지금 화면 범위: 네 모서리 꺾쇠만
  const cam = sc.cameras.main, [c0x, c0y] = toM(cam.scrollX, cam.scrollY);
  const vx0 = Math.round(c0x), vy0 = Math.round(c0y), vw = Math.round(R.GAME_W / s), vh = Math.round(R.GAME_H / s), L = Math.max(2, Math.min(4, Math.floor(vw / 4)));
  if (vw < MINI_W - 4) {
    G.fillStyle(0xf0e8d8, 0.55);
    for (const [cx, cy, sx2, sy2] of [[vx0, vy0, 1, 1], [vx0 + vw - 1, vy0, -1, 1], [vx0, vy0 + vh - 1, 1, -1], [vx0 + vw - 1, vy0 + vh - 1, -1, -1]]) {
      if (!inM(cx, cy, 0)) continue;
      G.fillRect(sx2 > 0 ? cx : cx - L + 1, cy, L, 1);
      G.fillRect(cx, sy2 > 0 ? cy + 1 : cy - L + 1, 1, L - 1);
    }
  }
  const out = (X, Y, w2, h2) => G.fillStyle(0x0a080e, 0.9).fillRect(X - 1, Y - 1, w2 + 2, h2 + 2);
  // 출구 (숨은 던전 입구는 한 번 본 뒤에만)
  for (const e of ZN.exitList(z)) {
    if (e.at === "DG" && !(sc.fr?.dgSeen ?? []).includes(z.id)) continue;
    const p = exitPos(W, z, e.at);
    if (!p || p.row <= 0) continue;
    const lx = W.lx(p.tile) + 8, y = p.py > 0 ? p.py : p.row * 16;
    const [ex, ey] = toM(lx, y);
    const X = Math.max(M.x + 3, Math.min(M.x + MINI_W - 4, Math.round(ex))), Y = Math.max(M.y + 4, Math.min(M.y + MINI_H - 3, Math.round(ey) - 2));
    const edge = X !== Math.round(ex) || Y !== Math.round(ey) - 2;
    if (edge && e.at === "DG") continue;
    const ea = edge ? 0.55 : 1;
    if (e.at === "U") {
      G.fillStyle(0x0a080e, 0.9 * ea).fillTriangle(X - 3, Y + 3, X + 3, Y + 3, X, Y - 3);
      G.fillStyle(0x7ae8ff, ea).fillTriangle(X - 2, Y + 2, X + 2, Y + 2, X, Y - 2);
    } else if (e.at === "D") {
      G.fillStyle(0x0a080e, 0.9 * ea).fillTriangle(X - 3, Y - 3, X + 3, Y - 3, X, Y + 3);
      G.fillStyle(0xffa040, ea).fillTriangle(X - 2, Y - 2, X + 2, Y - 2, X, Y + 2);
    } else if (e.at === "DG") {
      G.fillStyle(0x0a080e, 0.9 * ea).fillTriangle(X - 3, Y, X, Y - 3, X + 3, Y).fillTriangle(X - 3, Y, X, Y + 3, X + 3, Y);
      G.fillStyle(0xc080ff, ea).fillTriangle(X - 2, Y, X, Y - 2, X + 2, Y).fillTriangle(X - 2, Y, X, Y + 2, X + 2, Y);
    } else {
      // 옆 출구: 작은 금색 문
      G.fillStyle(0x0a080e, 0.9 * ea).fillRect(X - 2, Y - 3, 5, 7);
      G.fillStyle(0xffd870, ea).fillRect(X - 1, Y - 2, 3, 5);
      G.fillStyle(0x3a2a18, ea).fillRect(X, Y - 1, 1, 3);
    }
  }
  // 적 (보통 빨강 2점 · 정예 주황 테두리 · 보스 큰 마름모)
  for (const en of sc.enemies ?? []) {
    if (en.dead || en.removed || en === sc.boss) continue;
    const [ex, ey] = toM(en.cx, en.body?.y ?? en.cy);
    const X = Math.round(ex), Y = Math.round(ey) - 2;
    if (!inM(X, Y, 1)) continue;
    if (en.isElite) (out(X, Y, 2, 2), G.fillStyle(0xffa040, 1).fillRect(X, Y, 2, 2));
    else (G.fillStyle(0x2a0808, 0.7).fillRect(X, Y + 1, 2, 1), G.fillStyle(0xff5048, 1).fillRect(X, Y, 2, 1));
  }
  if (sc.boss && !sc.boss.dead) {
    const [bx, by] = toM(sc.boss.cx ?? sc.boss.body?.x ?? 0, sc.boss.body?.y ?? 0);
    const X = Math.round(bx), Y = Math.round(by) - 3;
    if (inM(X, Y, 3)) {
      G.fillStyle(0x0a080e, 0.9).fillTriangle(X - 4, Y, X, Y - 4, X + 4, Y).fillTriangle(X - 4, Y, X, Y + 4, X + 4, Y);
      G.fillStyle(0xff3030, 1).fillTriangle(X - 3, Y, X, Y - 3, X + 3, Y).fillTriangle(X - 3, Y, X, Y + 3, X + 3, Y);
      G.fillStyle(0xffd0c0, 1).fillRect(X, Y - 1, 1, 1);
    }
  }
  // 플레이어: 바라보는 쪽 화살촉 + 퍼지는 고리
  const [px, py] = toM(sc.player.x, sc.player.body.y);
  const X = Math.round(px), Y = Math.round(py) - 2, f = (sc.player.facing ?? sc.player.dir ?? (sc.player.sprite?.flipX ? -1 : 1)) < 0 ? -1 : 1;
  M.ring = (M.ring + 1) % 24;
  if (M.ring < 14) G.lineStyle(1, 0xbfe4ff, 0.55 * (1 - M.ring / 14)).strokeCircle(X + 0.5, Y + 0.5, 2 + M.ring * 0.4);
  G.fillStyle(0x0a080e, 1).fillTriangle(X - 3 * f, Y - 4, X - 3 * f, Y + 4, X + 4 * f, Y);
  G.fillStyle(0xffffff, 1).fillTriangle(X - 2 * f, Y - 2, X - 2 * f, Y + 2, X + 2 * f, Y);
  G.fillStyle(0x9ad0ff, 1).fillRect(X - (f > 0 ? 2 : 0), Y, 2, 1);
}
