// 의뢰서 그림과 배치 (2026-11-30 2판) — 의뢰인마다 종이의 재질 · 모양 · 글 배치가 다르다
//   농부: 찢은 포대 종이에 큰 글씨와 셈 막대 · 약제사: 눌러 말린 잎을 붙인 도감 쪽 · 대장장이: 그을린 가죽에 낙인
//   수도사: 금박 테두리와 머리글자 · 과부: 검은 끈을 두른 편지 · 행상인: 끈 달린 짐표 · 영주: 두루마리 칙령과 늘어진 인장
//   그림은 게임 속 몬스터·전리품 그대로 (색을 덮거나 줄이지 않는다: 1배·2배만, 넘치면 액자에서 잘린다)
import { mixN as mix, hs, vn } from "./shopart.js";
import * as GU from "./guild.js";
import * as LT from "./loot.js";
import { frameOf, isBuilt, ensure } from "./foes/core.js";

const BRASS = [0xffe8a0, 0xe8b840, 0xb08020, 0x6a4a10, 0x3e2a08], IRON = [0xd8d4cc, 0x9a968c, 0x5a5650, 0x3a3834, 0x1e1c1a];
// 게시판 자리 열 칸 (460×190): 크기가 모두 다르다. 출정마다 좌우·위아래를 뒤집는다
const CELLS = [[0, 0, 80, 96], [0, 99, 82, 91], [84, 0, 120, 72], [86, 75, 116, 115], [207, 0, 74, 97], [206, 100, 76, 90], [285, 0, 108, 74], [286, 77, 104, 113], [396, 0, 64, 100], [393, 103, 67, 87]];
export const IW = 460, IH = 190;
export function cellOf(slot, n, id) {
  const [x, y, w, h] = CELLS[slot % 10], fx = n & 1, fy = (n >> 1) & 1;
  const j = (k) => Math.round((hs(id, k) - 0.5) * 3);
  return [(fx ? IW - x - w : x) + j(1), (fy ? IH - y - h : y) + j(2), w, h];
}
export const STYLE = { farmer: 0, herbalist: 1, smith: 2, monk: 3, widow: 4, merchant: 5, lord: 6 };
const INKS = [["#3e2410", "#6a4420"], ["#2e4022", "#5a6a3a"], ["#f4dcb0", "#d8a868"], ["#4a1e1a", "#2c3c74"], ["#2c2830", "#5c5462"], ["#33261c", "#7a3a24"], ["#4a1410", "#7a4a1a"]];
export const inkOf = (q) => INKS[STYLE[q.client] ?? 0];

// 반투명까지 되는 픽셀 캔버스
function cva(h, key, w, hh) {
  const cv = h.textures.createCanvas(key, w, hh), c = cv.getContext(), img = c.createImageData(w, hh), D = img.data;
  const put = (x, y, col, a = 1) => {
    x = Math.round(x), y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= hh) return;
    const o = (y * w + x) * 4, da = D[o + 3] / 255, oa = a + da * (1 - a);
    if (oa <= 0) return;
    for (let k = 0; k < 3; k++) D[o + k] = Math.round((((col >> (16 - k * 8)) & 255) * a + D[o + k] * da * (1 - a)) / oa);
    D[o + 3] = Math.round(oa * 255);
  };
  return { w, h: hh, put, has: (x, y) => x >= 0 && y >= 0 && x < w && y < hh && D[(y * w + x) * 4 + 3] > 200, flush: () => (c.putImageData(img, 0, 0), c), done: () => (c.putImageData(img, 0, 0), cv.refresh()) };
}
const disc = (P, cx, cy, r, f) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot(i, j); d <= r + 0.2 && P.put(cx + i, cy + j, f(i, j, d)); } };
const nail = (P, x, y) => (disc(P, x + 1, y + 2, 2.6, () => 0x1a1008), disc(P, x, y, 2.6, (i, j) => (i + j < -2 ? 0xf0ece2 : i + j < 1 ? IRON[1] : IRON[3])));

// ── 종이 ── 텍스처는 (w+8)×(h+14), 종이 왼쪽 위가 (PADX, PADY)
export const PADX = 3, PADY = 4;
export function paperKey(h, style, w, hh, seed) {
  const key = `gs_p${style}_${w}x${hh}_${seed}`;
  if (h.textures.exists(key)) return key;
  const P = cva(h, key, w + 8, hh + 20), big = w > 150, sl = big ? 0 : (hs(seed, 5) - 0.5) * 0.07; // 살짝 삐뚤게 걸린 윗변
  const tiltY = (x) => (x - w / 2) * sl;
  const wob = (t, k, f, a) => (vn(t * f, k, seed) - 0.5) * a;
  // 모양
  const shapes = [
    (x, y) => { const l = 1.5 + wob(y, 1, 0.22, 4), r = w - 2 + wob(y, 2, 0.22, 4), t = 2 + wob(x, 3, 0.3, 4), b = hh - 4 + wob(x, 4, 0.34, 8); const bx = seed % 2 ? x : w - x; return x >= l && x < r && y >= t && y < b && bx + (hh - y) * 0.9 > w * 0.16 + wob(x, 6, 0.4, 6); },
    (x, y) => x >= 1 && x < w - 1 && y >= 1 && y < hh - 1 && Math.hypot(Math.max(0, 3 - x, x - w + 4), Math.max(0, 3 - y, y - hh + 4)) < 3.4,
    (x, y) => { const u = x / w, v = y / hh, ix = 5 * Math.sin(Math.PI * v), iy = 4 * Math.sin(Math.PI * u); return x > ix + wob(y, 1, 0.18, 2.4) && x < w - ix + wob(y, 2, 0.18, 2.4) && y > iy + wob(x, 3, 0.18, 2) && y < hh - iy + wob(x, 4, 0.18, 2); },
    (x, y) => { const l = 1 + wob(y, 1, 0.1, 1.4), r = w - 1 + wob(y, 2, 0.1, 1.6); return x >= l && x < r && y >= 1 && y < hh - 2 + wob(x, 3, 0.12, 2); },
    (x, y) => x >= 2 && x < w - 2 && y >= 2 && y < hh - 2,
    (x, y) => { const c = Math.min(w, hh) * 0.17, e = Math.min(x - 1, w - 2 - x); return x >= 1 && x < w - 1 && y >= 1 && y < hh - 1 && e + (y - 1) >= c && (y < hh - 2 || (x >> 1) % 2); },
    (x, y) => x >= 3 && x < w - 3 && y >= 3 && y < hh - 3 + wob(x, 4, 0.1, 1),
  ];
  const ins = (x, y) => shapes[style](x, y - tiltY(x));
  const blots = [0, 1, 2].map((k) => [hs(seed, k, 41) * w, hs(seed, k, 42) * hh, Math.min(w, hh) * (0.1 + hs(seed, k, 43) * 0.2)]);
  // 부드러운 그림자
  for (let y = -2; y < hh + 8; y++) for (let x = -2; x < w + 4; x++) { ins(x - 2, y - 3) && P.put(x + PADX, y + PADY, 0x0c0603, 0.34); ins(x - 1, y - 2) && P.put(x + PADX, y + PADY, 0x0c0603, 0.3); }
  const base = [[0xd0ac74, 0xb08a54], [0xeae8cc, 0xd6d6ac], [0x8e5c38, 0x5e3a20], [0xf6ecd2, 0xe8d8b0], [0xe6e2da, 0xcec8be], [0xf0dcae, 0xdcc084], [0xf8eed6, 0xe6d2a6]][style];
  for (let y = -3; y < hh + 6; y++) for (let x = 0; x < w; x++) {
    if (!ins(x, y)) continue;
    let c = mix(base[0], base[1], vn(x * 0.05, y * 0.05, seed) * 0.85 + (y / hh) * 0.3);
    const e1 = !ins(x - 1, y) || !ins(x + 1, y) || !ins(x, y - 1) || !ins(x, y + 1), e2 = !ins(x - 3, y) || !ins(x + 3, y) || !ins(x, y - 3) || !ins(x, y + 3);
    const u = x, v = y - tiltY(x);
    if (style === 0) { (x + y * 2) % 4 === 0 && (c = mix(c, 0x7a5628, 0.2)), (x * 2 - y + 999) % 5 === 0 && (c = mix(c, 0xf0d8a0, 0.15)); Math.abs(u - v * 0.5 - w * 0.36) < 0.8 && (c = mix(c, 0x6a4820, 0.35)), Math.abs(u - v * 0.5 - w * 0.36 - 1.4) < 0.8 && (c = mix(c, 0xffffff, 0.2)); }
    if (style === 1) { const d = Math.min(u - 1, w - 2 - u, v - 1, hh - 2 - v); (Math.abs(d - 4) < 0.6 || Math.abs(d - 6) < 0.5) && (c = mix(c, 0x4a6a30, d < 5 ? 0.75 : 0.4)); }
    if (style === 2) { c = mix(c, hs(x >> 1, y >> 1, seed) > 0.5 ? 0xc08a58 : 0x2a1608, 0.1 + (vn(x * 0.14, y * 0.14, 4) - 0.4) * 0.35); e2 && (c = mix(c, 0x1a0a04, 0.6)); Math.hypot(u - w * 0.5, v - hh * 0.45) < Math.min(w, hh) * 0.42 && (c = mix(c, 0xd8a468, 0.16)); }
    if (style === 3) {
      // 채색 테두리: 왼쪽 띠(파랑) + 위 띠(빨강) 위 금 덩굴
      const bw = big ? 15 : 8, L = u < bw, T = v < bw;
      if ((L || T) && u > 1 && v > 1) {
        c = (Math.floor(L ? v / (bw * 3) : u / (bw * 3)) % 2) ? 0x2c4484 : 0x8c2a26;
        const t = L ? v : u, s = L ? u : v, k = Math.sin(t / bw * 2.2) * bw * 0.26 + bw / 2;
        Math.abs(s - k) < (big ? 1.4 : 0.9) && (c = 0xf0c850);
        const lf = t % (bw * 1.4) - bw * 0.7, ls = s - k + Math.sign(Math.cos(t / bw * 2.2)) * bw * 0.22;
        Math.hypot(lf, ls * 1.4) < bw * 0.2 && (c = 0xe8e0a0);
        (s < 2 || s > bw - 1.2) && (c = mix(0xd8a838, 0x7a5210, t % 3 / 5));
      }
    }
    if (style === 4) {
      // 접은 자국 (편지 덮개)
      const f = Math.abs(v - hh * 0.4 + Math.abs(u - w / 2) * 0.5), g = Math.abs(v - hh * 0.4 - Math.abs(u - w / 2) * 0.62);
      f < 0.7 && (c = mix(c, 0x7a7068, 0.35)), Math.abs(v - hh * 0.4 + Math.abs(u - w / 2) * 0.5 - 1) < 0.6 && (c = mix(c, 0xffffff, 0.5)), g < 0.6 && (c = mix(c, 0x7a7068, 0.14));
    }
    if (style === 5) { (big ? v % 17 : v % 11) < 1 && v > hh * 0.24 && (c = mix(c, 0x4a6a9a, 0.28)), Math.abs(u - (big ? 18 : 9)) < 0.6 && (c = mix(c, 0xb03030, 0.5)); }
    if (style === 6) { const d = Math.min(u - 3, w - 4 - u, v - 3, hh - 4 - v); d >= 2 && d < (big ? 6 : 4) && (c = (Math.floor((u + v) / 3) % 2) ? 0xd8a838 : 0xb88420), (d >= (big ? 6 : 4) && d < (big ? 8 : 5)) && (c = 0x8c1e1c); }
    for (const [bx, by, br] of blots) { const d = Math.hypot(x - bx, y - by) / br; d < 1 && (c = mix(c, 0x8a6430, d > 0.86 ? 0.16 : 0.07 * (1 - d * 0.5))); }
    e1 ? (c = mix(c, style === 2 ? 0x0c0402 : 0x5c3c18, 0.5)) : e2 && style !== 2 && style !== 6 && (c = mix(c, 0x8a6430, 0.18));
    P.put(x + PADX, y + PADY, c);
  }
  const X = (x) => x + PADX, Y = (y, x = w / 2) => y + PADY + tiltY(x);
  if (style === 0) { nail(P, X(8), Y(6, 8)), nail(P, X(w - 9), Y(5, w - 9)); }
  else if (style === 1) {
    // 눌러 말린 고사리
    const bx = big ? w - 34 : 13, sg = -1, L = big ? 44 : Math.min(24, hh * 0.3), y0f = big ? hh - 14 : L + 13;
    const noFern = !big && w > hh * 1.06;
    for (let k = 0; k < (noFern ? 0 : L); k++) { const px = bx + sg * Math.sin(k / L * 1.4) * L * 0.2, py = y0f - k; P.put(X(px), Y(py), 0x4a5a22); if (k % 3 === 0) { const ln = (1 - k / L) * L * 0.2 + 2; for (const s2 of [-1, 1]) for (let i = 1; i <= ln; i++) P.put(X(px + s2 * i), Y(py - i * 0.7), i % 2 ? 0x6a8a3a : 0x52702c), P.put(X(px + s2 * i), Y(py - i * 0.7 + 1), 0x3e5a24); } }
    nail(P, X(w / 2), Y(4));
  } else if (style === 2) {
    for (const [cx, cy] of [[6, 6], [w - 7, 6], [6, hh - 7], [w - 7, hh - 7]]) { disc(P, X(cx + 1), Y(cy + 1, cx), 3.4, () => 0x0c0604); disc(P, X(cx), Y(cy, cx), 3.2, (i, j, d) => (d > 2.4 ? IRON[3] : i + j < -1 ? IRON[0] : IRON[2])); }
  } else if (style === 3) nail(P, X(w / 2 + 3), Y(4));
  else if (style === 4) {
    // 검은 상장 끈: 모서리를 비스듬히 감고 매듭
    const r = seed % 2, n = big ? 60 : 17;
    for (let k = -1; k <= n; k++) for (let q = 0; q < (big ? 8 : 5); q++) { const px = r ? w - 2 - n + k : n - k + 1, py = k + q + 1; ins(px, py + tiltY(px)) && P.put(X(px), Y(py, px), q === 0 ? 0x4a4450 : q > (big ? 6 : 3) ? 0x0c0a10 : 0x221e28); }
    nail(P, X(w / 2), Y(5));
  } else if (style === 5) {
    // 쇠고리 구멍과 삼끈
    for (let k = 0; k < 8; k++) P.put(X(w / 2 + (k % 3) - 1), Y(8 - k * 1.4), k % 2 ? 0xd8c08a : 0x8a6a3a);
    disc(P, X(w / 2), Y(9), big ? 6 : 4, (i, j, d) => (d > (big ? 3.4 : 2) ? BRASS[i + j < -1 ? 0 : i + j < 3 ? 1 : 3] : 0x2a180c));
    nail(P, X(w / 2), Y(1));
  } else if (style === 6) {
    // 위아래 두루마리 축
    for (const [cy, sg] of [[2, 1], [hh - 3, -1]]) for (let y = -3; y <= 3; y++) for (let x = -1; x < w + 1; x++) { const t = (y + 3) / 6, k = x < 4 || x > w - 5; P.put(X(x), Y(cy + y, x), k ? mix(0xa8683a, 0x2e160a, t) : mix(0xfff6e0, 0x9a7840, t * 0.9 + (sg < 0 ? 0.1 : 0))); }
    // 늘어진 붉은 끈 두 가닥
    for (const dx of [-5, 3]) for (let k = 0; k < (big ? 14 : 9); k++) for (let q = 0; q < 3; q++) P.put(X(w / 2 + dx + q + (dx < 0 ? -k * 0.25 : k * 0.25)), Y(hh - 1 + k), q === 0 ? 0xd04a3a : q === 2 ? 0x5a100e : 0x9a2420);
    nail(P, X(w / 2), Y(3));
  }
  P.done();
  return key;
}

// ── 그림 액자 ── kind: 바탕 (0 없음+그림자 · 1 둥근 도감 · 2 낙인 가죽 · 3 파란 아치 · 4 검은 테 초상 · 5 짐표 네모 · 6 금테 초상)
const BOUNDS = new Map();
export function boundsOf(h, key, fr) {
  const k = `${key}:${fr}`;
  if (BOUNDS.has(k)) return BOUNDS.get(k);
  const f = fr === undefined ? h.textures.getFrame(key) : h.textures.getFrame(key, fr), w = f.cutWidth, hh = f.cutHeight, c = document.createElement("canvas");
  (c.width = w), (c.height = hh);
  const x = c.getContext("2d", { willReadFrequently: !0 });
  x.drawImage(f.source.image, f.cutX, f.cutY, w, hh, 0, 0, w, hh);
  const d = x.getImageData(0, 0, w, hh).data;
  let x0 = w, y0 = hh, x1 = -1, y1 = -1;
  for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 40) (i < x0 && (x0 = i), i > x1 && (x1 = i), j < y0 && (y0 = j), j > y1 && (y1 = j));
  const r = x1 < 0 ? null : { c, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  BOUNDS.set(k, r);
  return r;
}
// 넓이 평균 축소: 칸마다 원래 점들의 평균색, 반 넘게 찬 칸만 남겨 또렷하게
export function shrink(b, dw, dh) {
  const src = b.c.getContext("2d").getImageData(b.x0, b.y0, b.w, b.h).data, c = document.createElement("canvas");
  (c.width = dw), (c.height = dh);
  const x = c.getContext("2d"), im = x.createImageData(dw, dh);
  for (let j = 0; j < dh; j++) for (let i = 0; i < dw; i++) {
    const x0 = (i * b.w) / dw, x1 = ((i + 1) * b.w) / dw, y0 = (j * b.h) / dh, y1 = ((j + 1) * b.h) / dh;
    let r = 0, g = 0, bl = 0, al = 0, n = 0;
    for (let v = Math.floor(y0); v < y1; v++) for (let u = Math.floor(x0); u < x1; u++) {
      const k = (Math.min(x1, u + 1) - Math.max(x0, u)) * (Math.min(y1, v + 1) - Math.max(y0, v)), o = (v * b.w + u) * 4, a = (src[o + 3] / 255) * k;
      (r += src[o] * a), (g += src[o + 1] * a), (bl += src[o + 2] * a), (al += a), (n += k);
    }
    const o = (j * dw + i) * 4;
    if (al / n < 0.42) continue;
    (im.data[o] = r / al), (im.data[o + 1] = g / al), (im.data[o + 2] = bl / al), (im.data[o + 3] = 255);
  }
  x.putImageData(im, 0, 0);
  return c;
}
export const PICS = { corpse: null, stele: null, fire: null };
let PEND = 0;
export function picKey(h, q, style, w, hh) {
  const kd = GU.kindOf(q), hunt = kd !== "deliver" && !!q.mid, thing = kd === "retrieve" ? PICS.corpse : kd === "survey" ? PICS.stele : kd === "urgent" ? PICS.fire : null;
  hunt && /^hm_/.test(q.mid) && ensure(h, q.mid);
  const ready = !hunt || isBuilt(h, q.mid);
  w = Math.round(w), hh = Math.round(hh);
  const key = `gs_pic_${hunt ? q.mid : thing ? kd : q.lid}_${style}_${w}x${hh}${ready ? "" : "_w" + ++PEND}`;
  if (h.textures.exists(key)) return key;
  const P = cva(h, key, w, hh), cx = w / 2, cy = hh / 2;
  const inA = (x, y) => (style === 1 ? Math.hypot((x + 0.5 - cx) / cx, (y + 0.5 - cy) / cy) <= 1 : style === 3 ? y > cx * 0.8 || Math.hypot(x + 0.5 - cx, (y - cx * 0.8) * 1.25) <= cx : style === 4 ? Math.min(x, w - 1 - x) + Math.min(y, hh - 1 - y) >= 4 : !0);
  const framed = style !== 0 && style !== 2;
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    if (!inA(x, y)) continue;
    const e = !inA(x - 1, y) || !inA(x + 1, y) || !inA(x, y - 1) || !inA(x, y + 1) || x === 0 || y === 0 || x === w - 1 || y === hh - 1;
    const e2 = !e && (!inA(x - 2, y) || !inA(x + 2, y) || !inA(x, y - 2) || !inA(x, y + 2) || x === 1 || y === 1 || x === w - 2 || y === hh - 2);
    const t = y / hh;
    if (style === 0) { const d = Math.hypot((x - cx) / (w * 0.42), (y - hh + 4) / 4.5); d < 1 && P.put(x, y, 0x3a2410, 0.4 * (1 - d * 0.6)); continue; }
    if (style === 2) { const d = Math.hypot((x - cx) / cx, (y - cy) / cy); d < 1 && P.put(x, y, 0x1e0e06, 0.34 * (1 - d)); continue; }
    let c = [0, mix(0xdfe8c8, 0xb8c890, t), 0, mix(0x2c4a94, 0x6a94c8, t), mix(0x8a8490, 0x4c4854, t), mix(0xfff2cc, 0xe2c688, t), mix(0x7a5a3a, 0x2e1e14, t)][style];
    if (style === 1) { x % 8 === 0 && (c = mix(c, 0x6a8a3a, 0.16)), y % 8 === 0 && (c = mix(c, 0x6a8a3a, 0.16)); }
    if (style === 3) hs(x, y, 7) > 0.985 && (c = 0xf8e090);
    if (style === 5) (x + y) % 5 === 0 && (c = mix(c, 0xb08a4a, 0.22));
    if (style === 6) c = mix(c, 0xd89a50, Math.max(0, 1 - Math.hypot((x - cx) / cx, (y - hh * 0.35) / hh) * 1.1) * 0.5);
    y > hh - 7 && (c = mix(c, [0, 0x7a8a4a, 0, 0x3a5a2e, 0x2a262e, 0xa8803e, 0x1a100a][style], 0.45));
    e && (c = [0, 0x4a6a30, 0, 0xe0b040, 0x18141c, 0x6a4420, 0xe8bc48][style]), e2 && (c = [0, 0x8aa860, 0, 0x7a5210, 0x3e3844, 0xc89a58, 0x7a5010][style]);
    P.put(x, y, c);
  }
  const c = P.flush(), pad = framed ? 3 : 0;
  c.save(), c.beginPath(), c.rect(pad, pad, w - pad * 2, hh - pad * 2), c.clip();
  c.imageSmoothingEnabled = !1;
  if (hunt && ready) {
    const b = boundsOf(h, `e_${q.mid}`, frameOf(q.mid, "idle", 0));
    if (b) {
      const bw = w - pad * 2 - 2, bh = hh - pad * 2 - 4, f = Math.min(bw / b.w, bh / b.h), big = f >= 1, sc = big ? Math.min(3, Math.floor(f)) : f;
      const dw = Math.max(1, Math.round(b.w * sc)), dh = Math.max(1, Math.round(b.h * sc)), dx = Math.round(cx - dw / 2), dy = hh - pad - 2 - dh - (framed ? 1 : 0);
      c.drawImage(big ? b.c : shrink(b, dw, dh), big ? b.x0 : 0, big ? b.y0 : 0, big ? b.w : dw, big ? b.h : dh, dx, dy, dw, dh);
    }
  } else if (thing) {
    const im = h.textures.get(thing(h)).getSourceImage(), sc = Math.max(1, Math.min(3, Math.floor(Math.min((w - 6) / im.width, (hh - 6) / im.height)))), f = Math.min(1, (w - 6) / im.width, (hh - 6) / im.height), k = f < 1 ? f : sc;
    c.drawImage(im, 0, 0, im.width, im.height, Math.round(cx - (im.width * k) / 2), Math.round(hh - pad - 2 - im.height * k), Math.round(im.width * k), Math.round(im.height * k));
  } else if (!hunt) {
    const im = h.textures.get(LT.lootIcon(h, q.lid)).getSourceImage(), s = Math.max(1, Math.min(3, Math.floor(Math.min((w - pad * 2) / 22, (hh - pad * 2) / 22))));
    // 수량만큼 쌓는다 (자리가 되면 셋까지)
    const many = Math.min(q.n, w >= 22 * s + 26 ? 3 : 1);
    for (let k = many - 1; k >= 0; k--) { const ox = many === 1 ? 0 : [0, -13, 13][k] * Math.min(s, 2) * 0.9, oy = k ? -2 * s : many > 1 ? 2 : 0; c.drawImage(im, 0, 0, 22, 22, Math.round(cx - 11 * s + ox), Math.round(cy - 11 * s + oy), 22 * s, 22 * s); }
  }
  c.restore();
  // 토벌 표시: 발톱 자국 (농부 · 대장장이)
  h.textures.get(key).refresh();
  return key;
}

// ── 배치 ── A: { text(x,y,s,o), img(x,y,key,o), gold(x,y,o), w,h }  종이 왼쪽 위 기준 좌표
// 작은 종이의 이름: 아주 긴 이름은 앞 꾸밈말을 덜어 낸다 (온 이름은 큰 의뢰서에)
export const nm = (q) => {
  const k = GU.kindOf(q), ws = (k === "deliver" ? LT.LOOT[q.lid]?.name ?? "" : k === "bounty" || k === "outlaw" ? q.who : k === "retrieve" ? `${q.who}의 짐` : k === "survey" ? `${q.zname} 비석` : k === "urgent" ? `${q.zname} 범람` : q.mon).split(" ");
  while (ws.length > 2 && ws.join(" ").length > 11) ws.shift();
  return ws.join(" ");
};
const unit = (q) => { const k = GU.kindOf(q); return k === "deliver" ? `${q.n}개` : k === "hunt" || k === "urgent" ? `${q.n}마리` : { retrieve: "회수", survey: "탁본", bounty: "수배", outlaw: "수배" }[k]; };
const ROMAN = ["", "Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ", "Ⅴ", "Ⅵ", "Ⅶ", "Ⅷ", "Ⅸ", "Ⅹ", "Ⅺ", "Ⅻ"];
export function tallyKey(h, n, col) {
  const key = `gs_tally_${n}_${col}`;
  if (h.textures.exists(key)) return key;
  const P = cva(h, key, Math.ceil(n / 5) * 18 + 2, 12);
  for (let i = 0; i < n; i++) { const g = Math.floor(i / 5) * 17, k = i % 5; if (k < 4) for (let y = 1; y < 11; y++) P.put(1 + g + k * 3 + (hs(i, y >> 2) > 0.6 ? 1 : 0), y, col); else for (let x = -1; x < 12; x++) P.put(1 + g + x, 9 - x * 0.6, col); }
  P.done();
  return key;
}
export function layout(A, q) {
  const st = STYLE[q.client] ?? 0, { w, h } = A, [I1, I2] = INKS[st], kd = GU.kindOf(q), hunt = kd !== "deliver", one = q.n === 1 && kd !== "hunt" && kd !== "deliver", wide = w > h * 1.25, rank = GU.RANKS[q.rank], tight = w < 96 && (st === 1 || st === 2 || st === 3 || st === 6), name = !one && (tight || (wide && st === 4)) ? `${nm(q)} ×${q.n}` : nm(q), LH = 10;
  const pic = (x, y, pw, ph) => pw > 8 && ph > 8 && A.img(x, y, picKey(A.s, q, st, pw, ph), {});
  const T = (x, y, s, o = {}) => A.text(x, y, s, { col: I1, ...o });
  const N = (width, font) => A.lines(name, width, font); // 이름 줄 수
  const nameAt = (x, y, width, o = {}) => T(x, y, name, { width, wrap: 1, align: o.o ? "center" : "left", ...o });
  if (st === 0) {
    // 농부: 큰 이름을 맨 위에, 셈 막대로 수를 긋고 아래에 값
    const fw = w - 18, font = w > 90 && N(fw, "small") < 2 ? "small" : "tiny", nh = N(fw, font) * (font === "small" ? 13 : LH), top = 13 + nh, tw = Math.ceil(q.n / 5) * 18;
    nameAt(w / 2, 12, fw, { o: 0.5, font });
    if (wide) { pic(w * 0.56, top, w * 0.38, h - top - 9); A.img(13, top + 4, tallyKey(A.s, q.n, 0x3e2410), {}); A.gold(17, h - 15, I1), T(48, h - 20, rank, { col: I2 }); }
    else { pic(6, top, w - 12, h - top - 34); A.img(w / 2 - tw / 2, h - 33, tallyKey(A.s, q.n, 0x3e2410), {}); A.gold(16, h - 14, I1), T(w - 14, h - 19, rank, { col: I2, o: 1 }); }
  } else if (st === 1) {
    // 약제사: 둥근 도감 그림과 이름표
    if (wide) { const r = Math.min(h - 18, w * 0.44); pic(w - r - 9, (h - r) / 2, r, r); T(11, 11, `${rank}  ${unit(q)}`, { col: I2 }); nameAt(11, 25, w - r - 24); A.gold(15, h - 14, I1); }
    else { const nl = N(w - 20), y = h - 24 - nl * LH; pic(18, 10, w - 28, y - 15); A.line(12, y - 3, w - 12, 0x4a6a30); nameAt(w / 2, y, w - 20, { o: 0.5 }); A.gold(14, h - 13, I1); tight || T(w - 10, h - 18, unit(q), { o: 1, col: I2 }); T(w - 10, 9, rank, { col: I2, o: 1 }); }
  } else if (st === 2) {
    // 대장장이: 가죽 한가운데 크게, 아래 낙인 띠에 이름
    const nl = N(w - 22), bh = nl * LH + 5, by = h - bh - 19;
    pic(8, 15, w - 16, by - 17);
    A.bar(7, by, w - 14, bh, 0x1c0c06, 0.72);
    nameAt(w / 2, by + 2, w - 22, { o: 0.5 });
    A.gold(18, h - 12, I1), tight || T(w - 14, h - 17, unit(q), { o: 1, col: I2 });
    T(w / 2, 6, rank, { o: 0.5, col: "#f0c070" });
  } else if (st === 3) {
    // 수도사: 등급 머리글자 + 이름, 아치 속 그림
    A.bar(12, 12, 16, 16, 0x2c3c74, 1), A.frame(12, 12, 16, 16, 0xe0b040), T(20, 13, rank, { o: 0.5, font: "small", col: "#f8e090" });
    if (wide) { const pw = Math.round(w * 0.38); pic(w - pw - 6, 13, pw, h - 19); T(32, 15, unit(q), { col: I2 }); nameAt(13, 31, w - pw - 22); A.gold(17, h - 12, I1); }
    else { const beside = N(w - 40) <= 2 && A.widest(name) <= w - 40, nl = beside ? 2 : N(w - 22), ny = beside ? 11 : 30, py = beside ? 33 : 32 + nl * LH; nameAt(beside ? 32 : 10, ny, beside ? w - 40 : w - 22); beside || tight || T(32, 15, unit(q), { col: I2 }); pic(14, py, w - 22, h - py - (beside ? 21 : 8)); beside ? A.gold(18, h - 11, I1) : A.gold(tight ? 33 : w - 40, 20, I1), beside && !tight && T(w - 9, h - 16, unit(q), { o: 1, col: I2 }); }
  } else if (st === 4) {
    // 과부: 사연이 먼저, 작은 초상은 구석에
    if (wide) { const ps = Math.min(h - 26, w * 0.38); pic(8, 16, ps, ps); nameAt(ps + 14, 17, w - ps - 30); A.gold(ps + 18, h - 13, I1); }
    else {
      const one = GU.fillText(q).split(/[.…]/)[0] + ".", full = h > 92 && A.lines(one, w - 22) <= 5 && A.widest(one) <= w - 22, str = full ? one : name, ln = A.lines(str, w - 22), sd = seedOf(q), y = 21 + ln * LH, ph = h - y - 20, pw = Math.min(w * 0.5, w - 44);
      T(9, 18, str, { width: w - 22, wrap: 1 });
      pic(sd ? 8 : w - pw - 8, y, pw, ph); T(sd ? w - 9 : 9, y + 2, unit(q), { o: sd ? 1 : 0, col: I2 }), ph > 26 && T(sd ? w - 9 : 9, y + 13, rank, { o: sd ? 1 : 0, col: I2 });
      A.gold(w / 2 - 12, h - 11, I1);
    }
  } else if (st === 5) {
    // 행상인: 값이 주인공인 짐표
    const top = 17;
    if (wide) { const pw = Math.round(w * 0.36), ph = Math.min(h - top - 8, pw * 1.15); pic(w - pw - 7, top + (h - top - 8 - ph) / 2, pw, ph); A.gold(18, top + 4, I1, "small"); nameAt(13, top + 12, w - pw - 24); T(13, h - 14, (one ? unit(q) : `× ${q.n}`), { col: I2 }), T(w - pw - 11, h - 14, rank, { o: 1, col: I2 }); }
    else { const nl = N(w - 20), ny = h - 16 - nl * LH; A.gold(w / 2 - 14, top + 7, I1, w > 78 ? "body" : "small"); pic(13, top + 15, w - 20, ny - top - 18); nameAt(12, ny, w - 18); T(13, h - 15, (one ? unit(q) : `× ${q.n}`), { col: I2 }), T(w - 8, h - 15, rank, { o: 1, col: I2 }); }
  } else {
    // 영주: 머리 글 · 금테 초상 · 이름 · 늘어진 인장
    T(w / 2 - 4, 10, { deliver: "조달령", hunt: "토벌령", retrieve: "수색령", survey: "조사령", bounty: "현상수배", outlaw: "수배령", urgent: "긴급" }[kd], { o: 0.5, font: w > 90 ? "small" : "tiny", bold: 1 });
    const t2 = w > 90 ? 25 : 21;
    if (wide) { const pw = Math.round(w * 0.36); pic(9, t2, pw, h - t2 - 10); nameAt(pw + 14, t2 - 1, w - pw - 23); A.bar(10, h - 23, pw - 2, 11, 0x140806, 0.6), T(9 + pw / 2, h - 22, unit(q), { o: 0.5, col: "#f4dcb0" }); A.gold(pw + 18, h - 14, I1); }
    else { const nl = N(w - 20), ny = h - 23 - nl * LH; pic(10, t2, w - 20, ny - t2 - 2); nameAt(w / 2, ny, w - 20, { o: 0.5 }); A.gold(14, h - 15, I1), tight || T(w - 10, h - 20, unit(q), { o: 1, col: I2 }); }
    A.seal(w / 2, h + 7, 7);
    T(w - 10, 10, rank, { o: 1, col: I2 });
  }
}
const seedOf = (q) => q.id % 2;
// 큰 의뢰서의 그림 자리 · 글 자리 (의뢰인마다 다름): [그림 x,y,w,h], 사연 [x,y,w]
export const BIGL = [
  { pic: [22, 58, 174, 72], say: [24, 138, 172] },
  { pic: [104, 60, 94, 94], say: [22, 64, 78], narrow: 1 },
  { pic: [24, 54, 170, 80], say: [26, 140, 168] },
  { pic: [32, 58, 156, 74], say: [30, 139, 170] },
  { pic: [22, 124, 78, 62], say: [24, 60, 172], low: 1 },
  { pic: [26, 62, 84, 84], say: [118, 64, 82], narrow: 1 },
  { pic: [39, 56, 140, 78], say: [26, 141, 170] },
];

// 접수대 위 의뢰서: 등급 · 그림 · 이름 · 진행 (o: 진행 글, 기한 글)
const INSET = [9, 9, 10, 13, 9, 13, 10];
export function deskLayout(A, q, o) {
  const st = STYLE[q.client] ?? 0, { w, h } = A, [I1, I2] = INKS[st], m = INSET[st], LH = 10, name = ((s0) => { const ws = s0.split(" "); while (h < 80 && ws.length > 1 && A.lines(ws.join(" "), w - m * 2) > 2) ws.shift(); return ws.join(" "); })(nm(q)), nl = A.lines(name, w - m * 2), T = (x, y, s, p = {}) => A.text(x, y, s, { col: I1, ...p });
  if (h > 80) {
    const ny = h - m - LH * (nl + 1) - 4;
    T(m + 1, st === 5 ? 18 : m, GU.RANKS[q.rank], { font: "small", col: I2 });
    A.img(m + (st === 5 ? 0 : 8), st === 5 ? 17 : m, picKey(A.s, q, st, w - m * 2 - (st === 5 ? 0 : 8), ny - (st === 5 ? 17 : m) - 2));
    T(m, ny, name, { width: w - m * 2, wrap: 1 });
    T(m, h - m - LH - 2, o.prog, { col: o.done ? (st === 2 ? "#9cff8a" : "#2a6a2a") : I2 });
    o.due && T(w - m, h - m - LH - 2, o.due, { o: 1, col: o.late ? (st === 2 ? "#ff9a7a" : "#8a1a0e") : I2 });
  } else {
    // 두 줄로 놓일 때: 왼쪽 이름 · 오른쪽 그림
    const pw = 34, ty = st === 5 ? 13 : st === 0 ? 11 : st === 3 ? 9 : 8, ny = ty + nl * LH;
    A.img(w - pw - 8, ny, picKey(A.s, q, st, pw, h - ny - 7));
    T(m, ty, name, { width: w - m * 2, wrap: 1 });
    T(m, nl > 1 ? h - 24 : h - 28, o.prog, { col: o.done ? (st === 2 ? "#9cff8a" : "#2a6a2a") : I2 });
    o.due && T(m, nl > 1 ? h - 15 : h - 17, o.due, { col: o.late ? (st === 2 ? "#ff9a7a" : "#8a1a0e") : I2 });
  }
}
