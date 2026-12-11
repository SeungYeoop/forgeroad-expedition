// 강화 모루 장면 그림 (4단계, 2026-12-11): 대장간 안쪽 벽 · 뒤 화덕 · 걸어 둔 연장 · 큰 모루(물건 자리) · 강화석 돌확 · 부적 감실 · 담금 물통
//   좌표는 그림 안 (왼쪽 위 0,0). glue/enhance.js가 이 자리에 칸 · 불빛 · 망치를 얹는다
import { mix, sh, hash } from "./bgart.js";
import { art, PAL, T5, tx } from "./hubpaint.js";
import { fieldstone, log, fire, lanternB } from "./hubpaint2.js";
import { rect, beam, OAK, IRON, LIME, GOLD } from "./guildpaint.js";

export const AW = 268, AH = 212;
export const G = {
  item: [134, 104], // 모루 위 물건
  stone: [44, 142], // 강화석 돌확
  ward: [224, 138], // 부적 감실
  anvil: [86, 118, 96, 26], // 모루 누르는 자리 x y w h
  hammer: [176, 118], // 망치가 놓인 자리 (왼쪽 끝 · 가운데)
  hearth: [52, 92], // 뒤 화덕 불 (빛)
};
const STEEL = [0xb8b8c0, 0x8e8e98, 0x686872, 0x46464e, 0x26262c];

export function anvilRoom() {
  return art(AW, AH, (B, L) => {
    const g = AH - 1;
    // 벽: 그을린 막돌 (위로 갈수록 검게) + 들보 둘
    fieldstone(B, 0, 0, AW - 1, g - 26, 91, () => !0, (x, y) => -0.55 - (1 - y / g) * 0.55 + (Math.abs(x - G.hearth[0]) < 50 && y > 40 ? 0.25 : 0));
    for (const y of [14, 70]) beam(B, 0, y, AW - 1, y, 6, OAK.map((c) => sh(c, -0.45)));
    for (const x of [6, AW - 12]) beam(B, x, 0, x, g - 26, 6, OAK.map((c) => sh(c, -0.5)));
    // 뒤 화덕: 돌 아치 입구 · 벌건 숯 · 위 연기 갓
    {
      const cx = G.hearth[0], top = 76, bot = g - 40;
      for (let j = 0; j < 30; j++) { const hw = 34 - j * 0.6; rect(B, cx - hw, 30 + j, cx + hw, 30 + j, (x) => T5(STEEL.map((c) => sh(c, -0.35)), 0.3 - (x - cx) / 40 - j * 0.02 + ((x + j) % 9 === 0 ? -0.4 : 0))); }
      fieldstone(B, cx - 34, top - 8, cx + 34, bot + 8, 92, (x, y) => !(y > top + 12 && Math.abs(x - cx) < 22) && !(y > top && Math.hypot(x - cx, y - top - 12) < 22), () => -0.25);
      for (let y = top; y <= bot; y++) for (let x = cx - 22; x <= cx + 22; x++) {
        if (!(y > top + 12 ? Math.abs(x - cx) < 22 : Math.hypot(x - cx, y - top - 12) < 22)) continue;
        const d = (bot - y) / (bot - top);
        B.put(x, y, mix(0x1a0a06, 0xff6a20, Math.max(0, 1 - d * 1.4) * 0.9));
      }
      for (let k = 0; k < 40; k++) { const x = cx - 18 + hash(k, 1) * 36, y = bot - hash(k, 2) * 8; B.put(x, y, hash(k, 3) > 0.5 ? 0xffd060 : 0xff8a30); }
      fire(B, L, cx - 6, bot - 4, 1.1), fire(B, L, cx + 7, bot - 3, 0.8);
      L.push([cx, bot - 10, 40, 0xff7020]);
    }
    // 걸어 둔 연장: 집게 · 망치 셋 · 줄 (오른쪽 위 들보 아래)
    {
      const y0 = 74;
      for (let k = 0; k < 6; k++) { const x = 150 + k * 18; rect(B, x, y0 + 4, x + 1, y0 + 8, () => IRON[3]); }
      const handle = (x, len) => rect(B, x, y0 + 8, x + 1, y0 + 8 + len, (xx) => T5(OAK, xx === x ? 0.3 : -0.4));
      handle(150, 26), rect(B, 145, y0 + 32, 157, y0 + 39, (x, y) => T5(STEEL, 0.4 - (x - 145) / 14 - (y === y0 + 39 ? 0.6 : 0)));
      handle(168, 30), rect(B, 165, y0 + 36, 173, y0 + 41, (x) => T5(STEEL, 0.3 - (x - 165) / 10));
      for (let j = 0; j < 30; j++) B.put(186 + j * 0.15, y0 + 8 + j, IRON[1]), B.put(191 - j * 0.15, y0 + 8 + j, IRON[2]);
      handle(204, 22), rect(B, 200, y0 + 28, 209, y0 + 33, (x) => T5(STEEL, 0.3 - (x - 200) / 10));
      rect(B, 222, y0 + 8, 223, y0 + 30, () => IRON[2]), rect(B, 220, y0 + 8, 225, y0 + 10, () => OAK[2]);
      // 주괴 선반
      rect(B, 150, 50, 250, 53, (x, y) => T5(OAK, y === 50 ? 0.6 : -0.5));
      for (let k = 0; k < 7; k++) { const x = 156 + k * 13; rect(B, x, 44, x + 10, 49, (xx, y) => T5(k % 3 === 0 ? GOLD : STEEL, 0.5 - (xx - x) / 12 - (y - 44) / 8)); }
    }
    // 바닥: 판석
    for (let y = g - 26; y <= g; y++) for (let x = 0; x < AW; x++) {
      const row = Math.floor((y - g + 26) / 9), X = x + row * 11, seam = (y - g + 26) % 9 === 0 || X % 26 === 0;
      B.put(x, y, seam ? T5(LIME.map((c) => sh(c, -0.5)), -0.9) : T5(LIME.map((c) => sh(c, -0.45)), 0.1 - (y - g + 26) * 0.01 + (hash(Math.floor(X / 26), row, 4) - 0.5) * 0.3 + tx(x, y, 0.3, 4)));
    }
    // 큰 모루 (나무 그루터기 위): 뿔 · 받침면 · 잘록한 허리 · 넓은 발
    {
      const cx = 134, top = 120, sx = 88;
      for (let y = top + 34; y <= g - 4; y++) for (let x = cx - 22; x <= cx + 22; x++) { const u = (x - cx) / 22; B.put(x, y, T5(PAL.bark, 0.35 - u * 0.7 + ((x + 30) % 5 === 0 ? -0.35 : 0) + tx(x, y >> 1, 0.4, 5))); }
      for (let x = cx - 22; x <= cx + 22; x++) for (let j = 0; j < 3; j++) B.put(x, top + 34 + j, j === 0 ? mix(0xd8b078, 0x9a6a3a, Math.abs(x - cx) / 22) : T5(OAK, -0.2));
      const prof = (y) => { const j = y - top; return j < 8 ? [sx, 182] : j < 12 ? [cx - 30 + (j - 8) * 3, cx + 30 - (j - 8) * 3] : j < 22 ? [cx - 18, cx + 18] : [cx - 18 - (j - 22) * 2.6, cx + 18 + (j - 22) * 2.6]; };
      for (let y = top; y < top + 34; y++) {
        const [a, b] = prof(y), j = y - top;
        for (let x = Math.round(a); x <= b; x++) {
          // 뿔: 왼쪽 끝이 가늘게 휜다
          if (j < 8 && x < cx - 30) { const t = (cx - 30 - x) / (cx - 30 - sx), th = 8 * (1 - t * 0.9); if (j > th) continue; }
          let v = 0.35 - (x - cx) / 120 - j * 0.04 + tx(x, y, 0.2, 7);
          j === 0 && (v = 0.95), j === 1 && (v = 0.7), j === 7 && (v = -0.6);
          x >= b - 1 && (v -= 0.5);
          B.put(x, y, T5(STEEL, v));
        }
      }
      rect(B, cx + 22, top + 1, cx + 26, top + 3, () => 0x141418), rect(B, cx + 32, top + 1, cx + 34, top + 3, () => 0x141418);
      for (let k = 0; k < 14; k++) B.put(cx - 10 + hash(k, 5) * 30, top + 2 + hash(k, 6) * 4, 0xd8d8e0);
    }
    // 강화석 돌확 (나무 받침 위 돌그릇)
    {
      const [cx, cy] = G.stone, y0 = cy + 12;
      for (const dx of [-12, 12]) log(B, cx + dx, g - 6, cx + dx * 0.7, y0 + 6, 2, 3);
      log(B, cx - 16, y0 + 18, cx + 16, y0 + 18, 1.6, 4);
      for (let j = 0; j < 12; j++) { const hw = 20 - j * j * 0.07; for (let i = -Math.round(hw); i <= hw; i++) B.put(cx + i, y0 - 6 + j, j < 2 ? T5(LIME, 0.6 - i / 30) : T5(LIME, 0.2 - i / hw * 0.6 - j * 0.03 + ((i * 3 + j * 7) % 11 === 0 ? -0.4 : 0))); }
      for (let i = -16; i <= 16; i++) B.put(cx + i, y0 - 5, 0x1a1418), B.put(cx + i, y0 - 4, 0x2a2228);
    }
    // 부적 감실: 벽에 판 작은 감실 · 촛불 둘 · 매단 룬 고리
    {
      const [cx, cy] = G.ward, x0 = cx - 22, x1 = cx + 22, y0 = cy - 34, y1 = cy + 18;
      rect(B, x0 - 3, y0 - 3, x1 + 3, y1 + 4, (x, y) => T5(LIME, (x < x0 ? 0.6 : x > x1 ? -0.6 : y < y0 ? 0.5 : -0.3) + tx(x, y, 0.3, 6)));
      rect(B, x0, y0, x1, y1, (x, y) => mix(0x140e10, 0x5a3a24, Math.max(0, (y - y0) / (y1 - y0)) * 0.6));
      rect(B, x0 - 5, y1 + 2, x1 + 5, y1 + 5, (x, y) => T5(OAK, y === y1 + 2 ? 0.7 : -0.5));
      for (const dx of [-15, 15]) { rect(B, cx + dx - 2, y1 - 8, cx + dx + 1, y1 + 1, (x) => (x === cx + dx - 2 ? 0xf0e4c8 : 0xc8b898)); fire(B, L, cx + dx, y1 - 9, 0.45); }
      for (let a = 0; a < 26; a++) B.put(cx + Math.cos(a * 0.24) * 8, y0 + 12 + Math.sin(a * 0.24) * 8, a % 4 === 0 ? 0x8ab8ff : GOLD[2]);
      rect(B, cx, y0, cx, y0 + 4, () => 0x8a7a62);
      L.push([cx, y1 - 12, 22, 0xffc070]);
    }
    // 담금 물통 (오른쪽 아래) · 물에 비친 불빛
    {
      const x0 = 184, x1 = 214, y0 = g - 22;
      for (let y = y0; y <= g - 2; y++) for (let x = x0; x <= x1; x++) B.put(x, y, x === x0 || x === x1 || y === g - 2 ? T5(OAK, -0.6) : (y - y0) % 7 === 3 ? IRON[2] : T5(OAK, 0.25 - (x - x0) / 40 + ((x - x0) % 5 === 0 ? -0.4 : 0)));
      for (let x = x0 + 1; x < x1; x++) B.put(x, y0, mix(0x1a2a3a, 0xff8a40, hash(x, 3) > 0.8 ? 0.6 : 0.1));
      lanternB(B, L, 248, 96);
    }
  });
}
let KEY = null;
export function sceneKey(h) {
  const k = "enh_room";
  if (!h.textures.exists(k)) { KEY ??= anvilRoom(); h.textures.addCanvas(k, KEY.c); }
  return k;
}
export const sceneLights = () => (KEY ??= anvilRoom()).lights;
