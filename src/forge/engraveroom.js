// 각인대 장면 그림 (5-6, 2026-12-15): 석공장 안쪽 — 막돌 벽 · 새긴 석판 선반 · 벽의 문양 원 · 화강암 작업대 · 쇠 바이스(물건 자리) · 각인석 홈 · 정 꽂이 · 나무망치 · 매단 기름 등잔
//   좌표는 그림 안 (왼쪽 위 0,0). glue/engrave.js가 이 자리에 칸 · 불빛 · 망치를 얹는다. 크기는 강화 모루 장면(anvilroom.js)과 같다
import { mix, sh, hash } from "./bgart.js";
import { art, PAL, T5, tx } from "./hubpaint.js";
import { fieldstone, log, fire } from "./hubpaint2.js";
import { rect, beam, OAK, IRON, LIME, GOLD } from "./guildpaint.js";

export const AW = 268, AH = 212;
export const G = {
  item: [132, 112], // 바이스 사이 물건
  stone: [52, 124], // 각인석 홈
  bench: [70, 124, 132, 24], // 작업대 누르는 자리 x y w h
  mallet: [196, 128], // 나무망치 (자루 끝 · 가운데)
  lamp: [132, 40], // 매단 등잔 불빛
  circle: [214, 58], // 벽의 문양 원
};
const GRAN = [0x9a9aa2, 0x7a7a84, 0x5c5c66, 0x42424a, 0x2a2a30];
const STEEL = [0xc0c0c8, 0x9696a0, 0x6e6e78, 0x4a4a52, 0x2a2a30];
const RUNE = [0xd8ecff, 0x9ac8ff, 0x5a9ae8, 0x3a6ab8, 0x1a3a78];
// 문양 한 획 (선분)
const stroke = (B, x0, y0, x1, y1, col) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) B.put(Math.round(x0 + ((x1 - x0) * i) / Math.max(1, n)), Math.round(y0 + ((y1 - y0) * i) / Math.max(1, n)), col); };
// 작은 룬 글자 (씨앗마다 다른 3~4획)
function glyph(B, cx, cy, s, seed, col) {
  const n = 3 + (hash(seed, 1) > 0.5 ? 1 : 0);
  stroke(B, cx, cy - s, cx, cy + s, col);
  for (let k = 0; k < n - 1; k++) {
    const y = cy - s + hash(seed, k + 2) * s * 2, d = hash(seed, k + 9) > 0.5 ? 1 : -1;
    stroke(B, cx, y, cx + d * s * 0.8, y + (hash(seed, k + 5) - 0.5) * s * 1.4, col);
  }
}

export function engraveRoom() {
  return art(AW, AH, (B, L) => {
    const g = AH - 1;
    // 벽: 거친 막돌 (등잔 아래가 밝다) + 들보
    fieldstone(B, 0, 0, AW - 1, g - 24, 57, () => !0, (x, y) => -0.5 - (1 - y / g) * 0.45 + Math.max(0, 0.32 - Math.hypot(x - G.lamp[0], (y - G.lamp[1]) * 1.4) / 300));
    for (const y of [12, 86]) beam(B, 0, y, AW - 1, y, 6, OAK.map((c) => sh(c, -0.45)));
    for (const x of [4, AW - 10]) beam(B, x, 0, x, g - 24, 6, OAK.map((c) => sh(c, -0.5)));
    // 벽의 문양 원: 돌에 판 홈 · 홈 안에 옅게 남은 빛 · 둘레 룬 여덟
    {
      const [cx, cy] = G.circle;
      for (let a = 0; a < 360; a += 1.2) {
        const r = a * (Math.PI / 180);
        for (const R of [24, 25, 17]) B.put(cx + Math.cos(r) * R, cy + Math.sin(r) * R, R === 25 ? 0x1a1a20 : mix(0x2a2a34, RUNE[3], 0.35 + 0.25 * Math.sin(r * 3)));
      }
      for (let k = 0; k < 8; k++) { const r = (k / 8) * Math.PI * 2; glyph(B, cx + Math.cos(r) * 21, cy + Math.sin(r) * 21, 2, 30 + k, RUNE[2]); }
      glyph(B, cx, cy, 7, 77, RUNE[1]);
      L.push([cx, cy, 30, 0x5a9ae8]);
    }
    // 새긴 석판 선반 (왼쪽 위): 판자 선반 둘 · 크기가 다른 석판 · 몇 개는 빛이 남은 문양
    {
      for (const y of [44, 76]) rect(B, 14, y, 104, y + 3, (x, yy) => T5(OAK, yy === y ? 0.6 : -0.45 - (x % 23 === 0 ? 0.3 : 0)));
      for (const x of [18, 100]) for (const y of [44, 76]) rect(B, x, y + 4, x + 1, y + 8, () => IRON[3]);
      let x = 18;
      for (let k = 0; k < 9; k++) {
        const row = k < 5 ? 0 : 1, base = row ? 76 : 44, w = 10 + Math.floor(hash(k, 3) * 8), h = 14 + Math.floor(hash(k, 4) * 12);
        k === 5 && (x = 22);
        const lit = hash(k, 7) > 0.55, tilt = hash(k, 8) > 0.7 ? 1 : 0;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const xx = x + i + (tilt ? Math.floor(j / 6) : 0), yy = base - h + j;
          B.put(xx, yy, i === 0 || j === 0 ? T5(LIME, 0.5) : i === w - 1 ? T5(LIME, -0.7) : T5(LIME, 0.15 - i / w * 0.5 + tx(xx, yy, 0.4, 3)));
        }
        glyph(B, x + Math.floor(w / 2) + (tilt ? 1 : 0), base - Math.floor(h / 2), Math.min(4, Math.floor(h / 4)), 50 + k, lit ? RUNE[1] : sh(LIME[3], -0.3));
        lit && L.push([x + w / 2, base - h / 2, 10, 0x6aa8ff]);
        x += w + 3 + Math.floor(hash(k, 9) * 3);
      }
    }
    // 바닥: 판석 · 돌 부스러기
    for (let y = g - 24; y <= g; y++) for (let x = 0; x < AW; x++) {
      const row = Math.floor((y - g + 24) / 8), X = x + row * 13, seam = (y - g + 24) % 8 === 0 || X % 28 === 0;
      B.put(x, y, seam ? T5(LIME.map((c) => sh(c, -0.5)), -0.9) : T5(LIME.map((c) => sh(c, -0.45)), 0.12 - (y - g + 24) * 0.012 + (hash(Math.floor(X / 28), row, 6) - 0.5) * 0.3 + tx(x, y, 0.3, 8)));
    }
    for (let k = 0; k < 60; k++) { const x = 60 + hash(k, 11) * 150, y = g - 22 + hash(k, 12) * 20; B.put(x, y, T5(GRAN, 0.6 - hash(k, 13))); hash(k, 14) > 0.6 && B.put(x + 1, y, T5(GRAN, -0.2)); }
    // 화강암 작업대: 두꺼운 상판(모서리 깎임 · 정 자국) · 다듬은 돌다리 둘
    {
      const x0 = 56, x1 = 210, top = 122, th = 12;
      for (const lx of [70, 178]) for (let y = top + th; y <= g - 6; y++) for (let x = lx; x <= lx + 22; x++) {
        const u = (x - lx) / 22, bandY = (y - top - th) % 16;
        B.put(x, y, bandY === 0 ? T5(GRAN, -0.75) : T5(GRAN, 0.4 - u * 0.95 + tx(x, y, 0.35, 2)));
      }
      for (let y = top; y < top + th; y++) for (let x = x0 + (y === top ? 2 : 0); x <= x1 - (y === top ? 2 : 0); x++) {
        let v = 0.25 - (x - x0) / (x1 - x0) * 0.5 - (y - top) * 0.06 + tx(x, y, 0.4, 4);
        y === top && (v = 0.85), y === top + 1 && (v = 0.55), y === top + th - 1 && (v = -0.8);
        x <= x0 + 1 && (v += 0.3), x >= x1 - 1 && (v -= 0.5);
        B.put(x, y, T5(GRAN, v));
      }
      for (let k = 0; k < 26; k++) { const x = x0 + 6 + hash(k, 21) * (x1 - x0 - 12), y = top + 3 + hash(k, 22) * (th - 5); B.put(x, y, GRAN[3]), B.put(x + 1, y + 1, GRAN[0]); }
      // 상판 위 돌가루 · 깎인 조각
      for (let k = 0; k < 30; k++) { const x = 96 + hash(k, 31) * 72; B.put(x, top - 1, hash(k, 32) > 0.5 ? 0xd8d4c8 : 0xb4b0a4); }
      // 다리 사이 아래 선반 판자 · 그 위 원석 바구니 · 돌가루 더미 · 숫돌
      const sy = g - 22;
      rect(B, 92, sy, 178, sy + 3, (x, y) => T5(OAK, (y === sy ? 0.55 : -0.5) + ((x - 92) % 21 === 0 ? -0.4 : 0)));
      {
        const bx = 100, bw = 30, bh = 14;
        for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) B.put(bx + i, sy - bh + j, T5(PAL.thatch, ((i + (j >> 1) * 2) % 4 < 2 ? 0.1 : -0.4) - (i / bw) * 0.4 + (j === 0 ? 0.5 : 0)));
        for (let k = 0; k < 6; k++) {
          const cx = bx + 4 + k * 4.5, cy = sy - bh - 1 - (k % 2) * 2, glow = k === 1 || k === 4;
          for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) Math.abs(i) + Math.abs(j) <= 3 && B.put(cx + i, cy + j, glow ? (i === 0 && j === 0 ? RUNE[0] : RUNE[2 + (Math.abs(i) > 1 ? 1 : 0)]) : T5(GRAN, 0.4 - i * 0.2 - j * 0.15));
          glow && L.push([cx, cy, 8, 0x6aa8ff]);
        }
      }
      for (let j = 0; j < 7; j++) { const hw = 14 - j * 2; for (let i = -hw; i <= hw; i++) B.put(152 + i, sy - 1 - j, mix(0xd8d4c8, 0x9a968a, hash(i, j, 3) * 0.6 + j * 0.03)); }
      rect(B, 164, sy - 6, 176, sy - 1, (x, y) => T5(GRAN, (y === sy - 6 ? 0.7 : 0.1) - (x - 164) / 20));
      // 상판 오른쪽: 반쯤 새긴 석판 (누운 채 · 문양 절반) · 분필 토막
      for (let j = 0; j < 5; j++) for (let i = 0; i < 22; i++) B.put(188 + i, top - 5 + j, j === 0 ? T5(LIME, 0.8) : T5(LIME, 0.25 - i / 40 - j * 0.12));
      for (let i = 0; i < 10; i++) B.put(192 + i, top - 5, i % 3 ? RUNE[3] : RUNE[1]);
      rect(B, 64, top - 2, 70, top - 1, () => 0xf0ece0);
    }
    // 쇠 바이스: 두 턱이 물건을 문다 (물건 자리 양옆) · 나사 자루
    {
      const [cx] = G.item, top = 122;
      for (const side of [-1, 1]) {
        const jx = cx + side * 22;
        for (let y = top - 22; y < top; y++) for (let i = 0; i < 7; i++) {
          const x = side < 0 ? jx - 6 + i : jx + i;
          B.put(x, y, y === top - 22 ? T5(STEEL, 0.9) : T5(STEEL, 0.5 - i / 7 * 0.9 * (side < 0 ? 1 : -1) * 0.6 - (y > top - 4 ? 0.4 : 0)));
        }
        for (let y = top - 20; y < top - 2; y += 3) B.put(side < 0 ? jx : jx, y, STEEL[4]); // 턱의 톱니
      }
      rect(B, cx - 34, top - 3, cx + 34, top - 1, (x) => T5(IRON, 0.3 - Math.abs(x - cx) / 60));
      // 나사 자루 (오른쪽으로 삐죽)
      for (let x = cx + 29; x < cx + 46; x++) B.put(x, top - 12, IRON[1]), B.put(x, top - 11, IRON[3]);
      for (let y = top - 18; y <= top - 5; y++) B.put(cx + 46, y, OAK[1]), B.put(cx + 47, y, OAK[3]);
    }
    // 각인석 홈: 작업대 왼쪽에 박은 돌그릇 · 안쪽 바닥에 흐린 문양
    {
      const [cx, cy] = G.stone, y0 = cy - 4;
      for (let j = 0; j < 9; j++) { const hw = 17 - j * j * 0.08; for (let i = -Math.round(hw); i <= hw; i++) B.put(cx + i, y0 + j, j < 2 ? T5(LIME, 0.7 - i / 30) : T5(LIME, 0.2 - (i / hw) * 0.6 - j * 0.04)); }
      for (let i = -13; i <= 13; i++) B.put(cx + i, y0 + 1, 0x18161c), B.put(cx + i, y0 + 2, 0x24222a);
      for (let a = 0; a < 40; a++) B.put(cx + Math.cos(a * 0.157) * 9, y0 + 1 + Math.sin(a * 0.157) * 1.2, mix(0x24222a, RUNE[2], 0.4));
    }
    // 정 꽂이: 나무토막에 꽂힌 정 다섯 (길이 · 날 모양이 다르다)
    {
      const bx = 162, by = 112;
      rect(B, bx, by, bx + 24, by + 9, (x, y) => T5(OAK, (y === by ? 0.6 : 0.1) - (x - bx) / 30 + ((x - bx) % 6 === 0 ? -0.35 : 0)));
      for (let k = 0; k < 5; k++) {
        const x = bx + 3 + k * 5, len = 14 + Math.floor(hash(k, 41) * 10);
        for (let j = 0; j < len; j++) { const y = by - j; B.put(x, y, j > len - 3 ? STEEL[0] : j > len - 6 ? T5(STEEL, 0.2) : OAK[j % 4 === 0 ? 3 : 1]); B.put(x + 1, y, j > len - 6 ? STEEL[3] : OAK[3]); }
        hash(k, 42) > 0.5 && (B.put(x - 1, by - len + 1, STEEL[1]), B.put(x + 2, by - len + 1, STEEL[2])); // 넓은 날
      }
    }
    // 벽 공구판 (선반과 문양 원 사이): 판자 · 나무못 · 걸린 컴퍼스 · 직각자 · 작은 망치 둘 · 줄칼
    {
      const x0 = 143, x1 = 186, y0 = 22, y1 = 80;
      rect(B, x0, y0, x1, y1, (x, y) => T5(OAK, (x === x0 || y === y0 ? 0.35 : x === x1 || y === y1 ? -0.8 : -0.25) + ((x - x0) % 12 === 0 ? -0.35 : 0) + tx(x, y, 0.3, 12)));
      for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) B.put(x0 + 8 + k * 14, y0 + 6 + j * 18, OAK[4]);
      // 컴퍼스 (두 다리 · 머리 고리)
      stroke(B, x0 + 10, y0 + 8, x0 + 5, y0 + 30, STEEL[1]), stroke(B, x0 + 10, y0 + 8, x0 + 15, y0 + 30, STEEL[2]);
      stroke(B, x0 + 7, y0 + 20, x0 + 13, y0 + 20, STEEL[3]), B.put(x0 + 10, y0 + 7, GOLD[1]);
      // 직각자
      rect(B, x0 + 22, y0 + 8, x0 + 24, y0 + 34, () => STEEL[1]), rect(B, x0 + 22, y0 + 32, x0 + 40, y0 + 34, () => STEEL[2]);
      for (let j = 0; j < 24; j += 4) B.put(x0 + 24, y0 + 9 + j, STEEL[4]);
      // 작은 망치 둘
      for (const [hx, hy, l] of [[x0 + 34, y0 + 8, 20], [x0 + 12, y0 + 40, 14]]) {
        rect(B, hx, hy + 4, hx + 1, hy + 4 + l, (x) => T5(OAK, x === hx ? 0.4 : -0.3));
        rect(B, hx - 3, hy, hx + 4, hy + 4, (x, y) => T5(STEEL, 0.5 - (x - hx + 3) / 8 - (y - hy) / 6));
      }
      // 줄칼 · 솔
      stroke(B, x0 + 30, y0 + 44, x0 + 30, y0 + 54, STEEL[2]), rect(B, x0 + 29, y0 + 40, x0 + 31, y0 + 44, () => OAK[1]);
      rect(B, x0 + 34, y0 + 42, x0 + 40, y0 + 45, () => OAK[2]); for (let i = 0; i < 7; i++) stroke(B, x0 + 34 + i, y0 + 46, x0 + 34 + i, y0 + 50, 0xd8c8a0);
    }
    // 핀으로 꽂은 도안 두 장 (오른쪽 아래 벽): 누런 종이 · 숯으로 그린 문양 원 · 귀퉁이 말림
    for (const [px, py, w, h, sd] of [[188, 92, 30, 26, 1], [222, 98, 26, 22, 2]]) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        if (i > w - 4 && j > h - 4 && i - (w - 4) + j - (h - 4) > 3) continue; // 말린 귀
        B.put(px + i, py + j, mix(0xd8c49a, 0xa8905e, (i + j) / (w + h) * 0.6 + hash(px + i, py + j, sd) * 0.15));
      }
      for (let a = 0; a < 60; a++) B.put(px + w / 2 + Math.cos(a * 0.105) * (h / 2 - 4), py + h / 2 + Math.sin(a * 0.105) * (h / 2 - 4), 0x3a3028);
      glyph(B, Math.round(px + w / 2), Math.round(py + h / 2), Math.floor(h / 5), 90 + sd, 0x3a3028);
      B.put(px + 2, py + 2, 0xc04030), B.put(px + w - 3, py + 2, 0xc04030);
    }
    // 매단 기름 등잔: 쇠사슬 · 놋 등잔 · 불꽃
    {
      const [cx, cy] = G.lamp;
      for (let y = 18; y < cy - 6; y++) B.put(cx + (y % 4 < 2 ? 0 : 1), y, y % 2 ? IRON[1] : IRON[3]);
      for (let j = 0; j < 6; j++) { const hw = 7 - j; for (let i = -hw; i <= hw; i++) B.put(cx + i, cy - 2 + j, T5(GOLD, 0.5 - i / 8 - j * 0.15)); }
      for (let i = -8; i <= 8; i++) B.put(cx + i, cy - 3, GOLD[3]);
      fire(B, L, cx + 7, cy - 4, 0.6);
      L.push([cx, cy + 10, 60, 0xffc070]);
    }
    // 바닥 한켠: 다듬다 만 돌덩이 · 쐐기 · 물 양동이
    {
      const x0 = 14, gy = g - 3;
      for (let j = 0; j < 20; j++) for (let i = 0; i < 30 - Math.floor(j / 4); i++) B.put(x0 + i, gy - j, j === 19 || i === 0 ? T5(GRAN, 0.6) : T5(GRAN, 0.2 - i / 30 - j * 0.02 + tx(i, j, 0.4, 9)));
      for (let k = 0; k < 4; k++) stroke(B, x0 + 6 + k * 6, gy - 16, x0 + 4 + k * 6, gy - 10, GRAN[4]);
      log(B, 236, gy, 236, gy - 14, 7, 6, PAL.plank ?? PAL.bark);
      for (let i = -6; i <= 6; i++) B.put(236 + i, gy - 14, mix(0x1a2a3a, 0xffb060, hash(i, 2) > 0.7 ? 0.5 : 0.1));
    }
  });
}
let KEY = null;
export function sceneKey(h) {
  const k = "engr_room";
  if (!h.textures.exists(k)) { KEY ??= engraveRoom(); h.textures.addCanvas(k, KEY.c); }
  return k;
}
export const sceneLights = () => (KEY ??= engraveRoom()).lights;
// 나무망치 (자루 끝이 회전 중심): 굵은 참나무 머리 · 쇠테 둘
export const MAL_W = 34, MAL_H = 14;
export function malletKey(h) {
  const key = "engr_mallet";
  if (h.textures.exists(key)) return key;
  const cv = h.textures.createCanvas(key, MAL_W, MAL_H), c = cv.getContext(), img = c.createImageData(MAL_W, MAL_H), d = new Uint32Array(img.data.buffer);
  const put = (x, y, col) => { d[y * MAL_W + x] = ((255 << 24) | ((col & 255) << 16) | (col & 0xff00) | ((col >> 16) & 255)) >>> 0; };
  for (let x = 0; x <= 22; x++) put(x, 6, OAK[0]), put(x, 7, OAK[2]), put(x, 8, OAK[3]);
  for (let x = 1; x <= 4; x++) put(x, 7, OAK[4]);
  for (let y = 0; y < MAL_H; y++) for (let x = 21; x < MAL_W; x++) {
    const ed = y === 0 || y === MAL_H - 1 || x === 21 || x === MAL_W - 1, band = x === 23 || x === MAL_W - 3;
    put(x, y, ed ? 0x1a120c : band ? (y < 3 ? STEEL[0] : STEEL[2]) : T5(OAK, 0.55 - (x - 21) / 14 - y / 18 + (((x + y * 3) % 7) === 0 ? -0.3 : 0)));
  }
  c.putImageData(img, 0, 0), cv.refresh();
  return key;
}
