// ⑤ 반응하는 세계 5-3 (품질 계획 7-4): 부서지는 것
//   통 · 항아리 · 나무 상자 · 작은 수정 · 버섯 · 뼈 더미. 종류마다 2~3타, 금 가는 장 1~2, 부서지면 조각이 지형에 튐(hitfeel debris).
//   구역마다 3종(KINDS 표) · 탐험마다 다시 생김(깨진 기록은 sc.fr에만) · 보상 없음 · 충돌 없음(길을 막지 않음).
//   자리: 화면에 들어오는 평평한 땅 윗면(위 32px 비어 있음)에 세계 좌표 해시로 — 평균 230px에 하나, 보스 방 · 물 · 비탈은 뺌.
import * as SND from "./sndgame.js";
import { paintProp } from "./natprops.js";
import { askProps } from "./terrain.js";
import * as HF from "./hitfeel.js";
// 지형 물음: 아직 안 불러온 칸이면 막힘으로
const SOL = (c, x, y) => { try { return c.solidAtPx(x, y); } catch (e) { return !0; } };

const K = {
  barrel: { hp: 3, mat: "plant", snd: "thud", own: (v) => barrelRGBA(v) },
  urn: { hp: 2, mat: "stone", snd: "crack", prop: "p_urn" },
  crate: { hp: 3, mat: "plant", snd: "thud", own: (v) => crateRGBA(v) },
  crystal: { hp: 2, mat: "stone", snd: "crack", prop: "p_crystal" },
  shroom: { hp: 2, mat: "slime", snd: "splat", prop: "p_shroom" },
  bones: { hp: 2, mat: "bone", snd: "crack", prop: "p_bones" },
};
// 구역 → 3종
const KINDS = {
  g1_0: ["barrel", "crate", "urn"], gm1_0: ["shroom", "crate", "bones"], g0_m1: ["barrel", "crate", "urn"], g1_m1: ["barrel", "crate", "urn"],
  gm1_m1: ["shroom", "crate", "urn"], g0_1: ["crate", "barrel", "crystal"], g1_1: ["crystal", "shroom", "bones"], gm1_1: ["shroom", "bones", "urn"],
  g0_2: ["crystal", "bones", "urn"], g1_m2: ["bones", "urn", "barrel"], gm2_0: ["shroom", "barrel", "bones"], gm2_m1: ["shroom", "crate", "barrel"],
  g2_m2: ["barrel", "crate", "urn"], g1_2: ["bones", "crystal", "urn"], g2_0: ["crystal", "urn", "bones"], g2_1: ["urn", "bones", "crate"],
  g0_m2: ["crystal", "shroom", "urn"], gm2_1: ["barrel", "shroom", "crate"], g2_m1: ["urn", "bones", "crate"], g2_2: ["crystal", "urn", "crate"],
  gm2_2: ["shroom", "bones", "urn"], gm1_m2: ["barrel", "crate", "urn"], gm1_2: ["bones", "shroom", "crate"], gm2_m2: ["shroom", "crate", "crystal"],
};
const GAP = 230, CELL = 8;
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// 통: 직접 그림 (나무 판 · 쇠테 2줄 · 밝은 왼쪽 · 외곽선)
function barrelRGBA(v) {
  const w = 16, h = 19, d = new Uint8ClampedArray(w * h * 4);
  const wood = [[0xc89a62, 0xa8743e, 0x845628, 0x5c3a1c], [0xb08860, 0x8c6a44, 0x6a4c30, 0x48321e]][v % 2];
  const iron = [0x9aa0a8, 0x6a7078, 0x40444c];
  const put = (x, y, c) => { const i = (y * w + x) * 4; (d[i] = (c >> 16) & 255), (d[i + 1] = (c >> 8) & 255), (d[i + 2] = c & 255), (d[i + 3] = 255); };
  for (let y = 1; y < h - 1; y++) {
    const bulge = Math.round(Math.sin((y / (h - 1)) * Math.PI) * 1.6), x0 = 2 - bulge, x1 = w - 3 + bulge;
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / Math.max(1, x1 - x0);
      let k = u < 0.22 ? 0 : u < 0.6 ? 1 : u < 0.85 ? 2 : 3;
      (x - x0) % 4 === 3 && (k = Math.min(3, k + 1)); // 판 사이 홈
      let c = wood[k];
      if (y === 4 || y === 5 || y === h - 6 || y === h - 5) c = iron[u < 0.3 ? 0 : u < 0.75 ? 1 : 2];
      put(x, y, c);
    }
  }
  for (let x = 4; x < w - 4; x++) put(x, 1, wood[2]);
  // 외곽선
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => o[(y + b) * w + x + a] && x + a >= 0 && x + a < w && y + b >= 0 && y + b < h)) put(x, y, 0x140c08);
  return { w, h, data: d, ax: w / 2, ay: h - 1 };
}
// 나무 상자: 판자 3장 · 테두리 각목 · 대각 버팀목 · 못 · 외곽선
function crateRGBA(v) {
  const w = 18, h = 16, d = new Uint8ClampedArray(w * h * 4);
  const W = [[0xc8a06a, 0xa47a46, 0x80582e, 0x5a3c1e], [0xb89464, 0x947048, 0x70522e, 0x4c361c]][v % 2];
  const put = (x, y, c) => { const i = (y * w + x) * 4; (d[i] = (c >> 16) & 255), (d[i + 1] = (c >> 8) & 255), (d[i + 2] = c & 255), (d[i + 3] = 255); };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const frame = x <= 2 || x >= w - 3 || y <= 2 || y >= h - 3;
    const diag = Math.abs((x - 2) * ((h - 5) / (w - 5)) - (h - 3 - y)) < 1.1 && !frame;
    let k = frame ? (x <= 2 || y <= 2 ? 0 : 2) : diag ? 1 : (y - 3) % 4 === 3 ? 3 : x < w / 2 ? 1 : 2;
    put(x, y, W[k]);
  }
  for (const [x, y] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) put(x, y, 0x3a3a40);
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x140c08);
  return { w, h, data: d, ax: w / 2, ay: h - 1 };
}
// 금: 붙는 점 위쪽에서 아래로 갈라지는 어두운 줄 (단계마다 한 줄 더)
function crack(D, stage, seed) {
  const d = new Uint8ClampedArray(D.data), w = D.w, h = D.h;
  const isIn = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3];
  for (let s = 0; s < stage; s++) {
    let x = Math.round(w * (0.35 + hash(seed, s) * 0.3)), y = Math.round(h * 0.15 + hash(s, seed) * 3);
    for (let i = 0; i < h * 0.8; i++) {
      if (isIn(x, y)) { const k = (y * w + x) * 4; d[k] = d[k] * 0.25, d[k + 1] = d[k + 1] * 0.22, d[k + 2] = d[k + 2] * 0.25; isIn(x + 1, y) && i % 3 === 0 && ((d[k + 4] = Math.min(255, d[k + 4] * 1.3)), (d[k + 5] = Math.min(255, d[k + 5] * 1.3))); }
      y++, (x += hash(i + s * 31, seed) < 0.33 ? -1 : hash(seed, i + s) < 0.5 ? 1 : 0);
    }
  }
  return { ...D, data: d };
}
const propArgs = (kind, v, pal) => [K[kind].prop, 0, v, { top: pal?.top ?? 0x7cc04a, rock: pal?.rock ?? 0x9a8a7a, acc: pal?.accent ?? 0xffe060 }, kind === "crystal" ? 0.8 : 1];
export function tex(sc, kind, v, stage, pal, zid) {
  const key = `bk_${zid}_${kind}_${v}_${stage}`;
  if (sc.textures.exists(key)) return [key, sc.textures.get(key).customData];
  const S = K[kind];
  let D = S.prop ? paintProp(...propArgs(kind, v, pal)) : S.own(v);
  stage && (D = crack(D, stage, v * 7 + kind.length));
  const cv = document.createElement("canvas");
  cv.width = D.w, cv.height = D.h;
  const g = cv.getContext("2d"), img = g.createImageData(D.w, D.h);
  img.data.set(D.data);
  g.putImageData(img, 0, 0);
  const t = sc.textures.addCanvas(key, cv);
  t.customData = { ax: D.ax, ay: D.ay, w: D.w, h: D.h };
  return [key, t.customData];
}

export function build(sc, z, ox) {
  const B = { zid: z?.id, kinds: KINDS[z?.id] ?? null, pal: z?.reg?.pal, ox, cols: new Map(), items: new Map(), imgs: [], ready: !1 };
  // 그림은 뒤 스레드에서 먼저 (다 되면 보인다)
  askProps((B.kinds ?? []).filter((k) => K[k].prop).flatMap((k) => [0, 1, 2].map((v) => propArgs(k, v, B.pal))), () => (B.ready = !0));
  return B;
}
export function clear(B) {
  if (!B) return;
  for (const o of B.imgs) o.destroy();
  B.imgs = [];
}
// 그 칸(8px)에 놓일 자리: 평평한 땅 윗면 · 위 32px 빔 · 물 아님 · 보스 방 아님
function spotsAt(B, sc, x, y0, y1) {
  const C = sc.collider, out = [];
  for (let b = Math.floor(y0 / 256); b <= Math.floor(y1 / 256); b++) {
    const key = x + ":" + b;
    let L = B.cols.get(key);
    if (!L) {
      L = [];
      let prev = SOL(C, x, b * 256 - 2);
      for (let y = b * 256; y < b * 256 + 256; y += 2) {
        const s = SOL(C, x, y);
        if (s && !prev && !SOL(C, x, y - 16) && !SOL(C, x, y - 32) && SOL(C, x - 8, y + 2) && SOL(C, x + 8, y + 2) && !SOL(C, x - 8, y - 4) && !SOL(C, x + 8, y - 4)) L.push(y);
        prev = s;
      }
      B.cols.set(key, L);
      B.cols.size > 6000 && B.cols.clear();
    }
    for (const y of L) y >= y0 && y <= y1 && out.push(y);
  }
  return out;
}
export function update(B, sc, dt) {
  if (!B?.kinds || !B.ready || !sc.collider?.solidAtPx) return;
  const cam = sc.cameras.main, fr = sc.fr;
  const broken = fr ? (fr._broken ??= new Set()) : new Set();
  const vx0 = cam.scrollX - 30, vx1 = cam.scrollX + cam.width / cam.zoom + 30, vy0 = cam.scrollY - 30, vy1 = cam.scrollY + cam.height / cam.zoom + 30;
  const br = sc._br?.rm?.b, bo = sc._br?.ox ?? 0;
  const vis = (B.vis = []);
  let n = 0;
  for (let x = Math.floor(vx0 / CELL) * CELL; x < vx1; x += CELL) {
    // 230px 칸마다 한 자리 후보 (칸 안 위치는 해시)
    const cell = Math.floor(x / GAP), want = cell * GAP + Math.floor(hash(cell, 77) * (GAP / CELL)) * CELL;
    if (x !== want || hash(cell, 13) > 0.72) continue;
    if (br && x > bo + br.x0 - 40 && x < bo + br.x1 + 40) continue;
    for (const y of spotsAt(B, sc, x, vy0, vy1)) {
      const id = `${B.zid}:${x}:${y}`;
      if (broken.has(id)) continue;
      let q = B.items.get(id);
      if (!q) {
        const kind = B.kinds[Math.floor(hash(x, y) * B.kinds.length)], v = Math.floor(hash(y, x) * 3);
        q = { id, x, y, kind, v, hp: K[kind].hp, cd: 0, shake: 0, fl: 0 };
        B.items.set(id, q);
      }
      vis.push(q);
      const stage = K[q.kind].hp - q.hp;
      const [key, D] = tex(sc, q.kind, q.v, stage, B.pal, B.zid);
      const img = B.imgs[n] ?? (B.imgs[n] = sc.add.image(0, 0, key).setDepth(5));
      q.cd -= dt, q.shake = Math.max(0, q.shake - dt), q.fl = Math.max(0, q.fl - dt);
      const sx = q.shake > 0 ? Math.round(Math.sin(q.shake * 70) * 1.5) : 0;
      img.setTexture(key).setOrigin(D.ax / D.w, D.ay / D.h).setPosition(q.x + sx, q.y + 1).setVisible(!0);
      q.fl > 0 ? img.setTintFill(0xffffff) : img.clearTint();
      q.w = D.w, q.h = D.h;
      n++;
    }
  }
  for (let i = n; i < B.imgs.length; i++) B.imgs[i].visible && B.imgs[i].setVisible(!1);
}
// 공격 판정 칸이 닿으면 한 대 (같은 휘두르기에 여러 번 안 맞게 0.2초)
export function hit(B, sc, x, y, w, h, dir = 0, set = null) {
  if (!B?.vis) return;
  const seen = set && typeof set.has === "function" ? (set._brk ??= new Set()) : null; // 맞은 적 목록과 따로 — 몸이 없는 벽을 넣으면 특수가 적으로 읽다 게임이 멈췄다 (12/19)
  for (const q of B.vis) {
    if (q.cd > 0 || q.x + q.w / 2 < x || q.x - q.w / 2 > x + w || q.y < y || q.y - q.h > y + h) continue;
    if (seen?.has(q)) continue;
    seen?.add(q);
    q.cd = 0.2, q.hp--, q.shake = 0.18, q.fl = 0.06;
    const M = K[q.kind], ang = dir ? (dir > 0 ? -0.6 : Math.PI + 0.6) : -Math.PI / 2;
    HF.debris(sc, q.x, q.y - q.h * 0.5, ang, M.mat, !1, q.y);
    q.hp > 0 && SND.brk(q.kind, !1, q.x, q.y - q.h / 2); // 소리 5단계
    if (q.hp <= 0) {
      // 부서짐: 위로 퍼지는 조각 셋 묶음 · 먼지
      for (let k = 0; k < 3; k++) HF.debris(sc, q.x + (k - 1) * 4, q.y - q.h * 0.4, -Math.PI / 2 + (k - 1) * 0.9, M.mat, !0, q.y);
      sc.fx?.burst?.("dust", q.x, q.y - 4, 6, 0x8a7a64);
      SND.brk(q.kind, !0, q.x, q.y - q.h / 2);
      (sc.fr ? (sc.fr._broken ??= new Set()) : new Set()).add(q.id);
      B.items.delete(q.id);
    }
  }
}
