// 거점 위아래 층 그림 (2026-12-11): 지하 공방(동굴 배경 띠 · 바위 단면 · 지하 물 · 굴 공방 · 오르는 돌계단 · 깊은 갱도) · 하늘 정원(구름 바다 · 먼 섬 · 섬 바위 단면 · 앞 구름 · 기구 선착장 · 하늘 사다리)
//   hubpaint.js 화풍 그대로: 5단 팔레트 + 붓 질감(tx), 빛은 왼쪽 위, 불빛만 밝은 색
import * as G3 from "./bg3d.js";
import { mix, sh, hash, vn } from "./bgart.js";
import { art, canvasOf, PAL, T5, tx, TT, planks } from "./hubpaint.js";
import { log, rope, fieldstone, glowWin, fire, lanternB, CLOTH } from "./hubpaint2.js";

const tile = (w, h, fn) => { const B = G3.buffer(w, h, !0); fn(B); return B.toCanvas(); };
// 동굴 바위 (차갑고 짙은 회갈) · 이끼 · 광맥 · 수정
export const RCK = [0x9a8c78, 0x76695a, 0x564c40, 0x3a332c, 0x221e1a];
const RCK2 = [0x857868, 0x645a4c, 0x4a4136, 0x302a24, 0x1a1714];
const MOSS = [0x9aa05a, 0x787e40, 0x5a6230, 0x3e4424, 0x262a16];
const IRON = [0x9a968c, 0x76726a, 0x58544e, 0x3e3a36, 0x26241f];
const CRY = [0xd8f4ff, 0x9ad8f0, 0x5aa8d8, 0x3a70a8, 0x22406a];
const EMB = 0xff8a30;
// 큰 돌덩이 결: 씨앗 점마다 한 덩이(가장 가까운 씨앗), 덩이 안은 둥근 면 음영(왼쪽 위 빛), 덩이 사이는 짙은 틈
//   inside(x, y) → 0이면 비움 / 1 이상이면 칠함. edge(x, y)는 바깥 그늘 정도(0~1)
export function rockMass(B, x0, y0, x1, y1, inside, seed = 1, cell = 15, pal = RCK, edge = () => 0) {
  const S = [];
  for (let gy = y0 - cell; gy < y1 + cell; gy += cell * 0.8) for (let gx = x0 - cell; gx < x1 + cell; gx += cell) S.push([gx + hash(gx, gy, seed) * cell * 0.9, gy + hash(gy, gx, seed + 1) * cell * 0.7, 0.75 + hash(gx, gy, seed + 2) * 0.5, (hash(gy, gx, seed + 3) - 0.5) * 0.35]);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!inside(x, y)) continue;
    let d1 = 1e9, d2 = 1e9, b = null;
    for (const s of S) { if (Math.abs(s[0] - x) > cell * 1.6 || Math.abs(s[1] - y) > cell * 1.6) continue; const d = Math.hypot((x - s[0]) / s[2], (y - s[1]) * 1.25 / s[2]); d < d1 ? ((d2 = d1), (d1 = d), (b = s)) : d < d2 && (d2 = d); }
    if (!b) continue;
    const nx = (x - b[0]) / (cell * 0.7 * b[2]), ny = (y - b[1]) / (cell * 0.6 * b[2]);
    let v = 0.25 - nx * 0.45 - ny * 0.6 + b[3] + tx(x, y, 0.25, seed) - edge(x, y);
    d2 - d1 < 1.1 && (v = -0.95);
    d2 - d1 < 2.2 && d2 - d1 >= 1.1 && ny < 0 && (v += 0.35);
    B.put(x, y, T5(pal, v));
  }
}

// ══════════ 지하 ══════════
// 뒤 벽: 위는 거의 검고, 가운데로 내려올수록 대장간 불빛이 밴 따뜻한 갈색 · 먼 구멍에서 내려오는 푸른 달빛 기둥
export function caveBack(W, H) {
  return canvasOf(W, H, (B) => {
    for (let y = 0; y < H; y++) {
      const t = y / (H - 1), c = t < 0.5 ? mix(0x0c0908, 0x2a1e16, t / 0.5) : mix(0x2a1e16, 0x3e2a1c, (t - 0.5) / 0.5);
      for (let x = 0; x < W; x++) B.put(x, y, c);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - W * 0.5) / 1.6, y - H * 0.95) / (H * 0.9); d < 1 && B.put(x, y, 0x8a4a20, Math.round(70 * (1 - d) ** 2)); }
    // 달빛 기둥 둘 (위 구멍에서 비스듬히)
    for (const [x0, w0] of [[W * 0.22, 26], [W * 0.74, 18]]) for (let y = 0; y < H; y++) { const cx = x0 + y * 0.18, hw = w0 * (0.6 + (y / H) * 0.8); for (let i = -hw; i <= hw; i++) B.put(cx + i, y, 0x8ab0d8, Math.round(26 * (1 - Math.abs(i) / hw) * (1 - (y / H) * 0.55))); }
  });
}
// 먼 바위 기둥 · 무너진 굴 마을 (낮은 대비, 따뜻한 안개에 묻힘) + 작은 창 불빛
export function caveFar(W = 640, H = 200) {
  return tile(W, H, (B) => {
    const hz = (c, k) => mix(c, 0x3a2a1e, k);
    // 기둥: 위 천장에서 아래 바닥까지, 가운데가 잘록
    for (let k = 0; k < 7; k++) {
      const cx = (k + hash(k, 3) * 0.6) * (W / 7), w0 = 18 + hash(k, 4) * 26;
      for (let y = 0; y < H; y++) {
        const t = y / H, half = w0 * (0.55 + Math.abs(t - 0.45) * 1.1) + (vn(cx, y, 14, k) - 0.5) * 8;
        for (let i = -Math.ceil(half); i <= half; i++) { const u = i / half; B.put(cx + i, y, hz(TT(RCK, 0.2 - u * 0.7, Math.round(cx + i), y, 0.5, k), 0.62)); }
      }
    }
    // 바닥 언덕 + 굴 집 (네모 창)
    const fl = (x) => H - 34 - vn(x, 0, 90, 7) * 26;
    for (let x = 0; x < W; x++) { const top = Math.round(fl(x)); for (let y = top; y < H; y++) B.put(x, y, hz(TT(RCK, 0.25 - (y - top) / 30 + (y === top ? 0.4 : 0), x, y, 0.5, 9), 0.55)); }
    for (let k = 0; k < 10; k++) {
      const x = Math.floor(hash(k, 11) * W), y = Math.round(fl(x)) - 2, w = 10 + Math.floor(hash(k, 12) * 12), h = 8 + Math.floor(hash(k, 13) * 8);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) B.put(x + i, y - j, hz(T5(PAL.plank, 0.1 - i / w * 0.6 - (j === h - 1 ? -0.4 : 0)), 0.5));
      for (let q = 0; q < 1 + (k % 2); q++) { const wx = x + 3 + q * 5, wy = y - h + 3; B.put(wx, wy, 0xffb050), B.put(wx + 1, wy, 0xffb050), B.put(wx, wy + 1, 0xe08a30), B.put(wx + 1, wy + 1, 0xe08a30); }
    }
  });
}
// 천장: 두꺼운 바위 띠 + 아래로 늘어진 종유석(길이 제각각) · 물방울 · 늘어진 뿌리
export function caveCeil(W = 640, H = 120) {
  return tile(W, H, (B) => {
    const base = (x) => 22 + vn(x, 0, 40, 2) * 16 + vn(x, 0, 9, 3) * 4;
    for (let x = 0; x < W; x++) { const b = Math.round(base(x)); for (let y = 0; y <= b; y++) B.put(x, y, TT(RCK2, -0.2 - y / 60 + (y > b - 2 ? -0.5 : 0), x, y, 0.6, 2)); }
    for (let k = 0; k < W / 9; k++) {
      const x = hash(k, 21) * W, L = 8 + Math.pow(hash(k, 22), 2.2) * (H - 30), w = 2 + hash(k, 23) * 5 + L * 0.05, y0 = base(x) - 2;
      for (let j = 0; j < L; j++) { const half = w * (1 - j / L) ** 0.8; for (let i = -Math.ceil(half); i <= half; i++) { const u = i / Math.max(0.6, half); B.put(x + i, y0 + j, T5(RCK2, 0.25 - u * 0.75 - j / L * 0.3 + (u < -0.5 ? 0.3 : 0))); } }
      hash(k, 24) > 0.7 && B.put(x, y0 + L + 2, 0x9ac0d8), hash(k, 24) > 0.7 && B.put(x, y0 + L + 3, 0x5a7a98);
    }
    for (let k = 0; k < W / 70; k++) { const x = hash(k, 31) * W, L = 20 + hash(k, 32) * 40; for (let j = 0; j < L; j++) B.put(x + Math.sin(j * 0.3 + k) * 2, base(x) + j, T5(PAL.bark, -0.5 - j / L * 0.4)); }
  });
}
// 가까운 바위 기둥 + 버팀 나무틀 (두 기둥 + 가로대 + 쐐기) — 건물 뒤
export function caveMid(W = 640, H = 230) {
  return tile(W, H, (B) => {
    for (let k = 0; k < 3; k++) {
      const cx = (k + 0.3 + hash(k, 41) * 0.4) * (W / 3), w0 = 22 + hash(k, 42) * 16;
      for (let y = 0; y < H; y++) {
        const t = y / H, half = w0 * (0.7 + Math.abs(t - 0.5) * 0.9) + (vn(cx, y, 10, 40 + k) - 0.5) * 10;
        for (let i = -Math.ceil(half); i <= half; i++) {
          const u = i / half, X = Math.round(cx + i);
          let v = 0.3 - u * 0.9 + (hash(X >> 2, y >> 3, k) - 0.5) * 0.4 + tx(X, y, 0.7, 40 + k);
          Math.abs(u) > 0.9 && (v -= 0.5);
          B.put(X, y, mix(T5(RCK, v), 0x2a1e16, 0.35));
        }
        hash(cx >> 0, y, 5) > 0.985 && B.put(cx - half * 0.3, y, 0xd8903a);
      }
    }
    // 갱도 버팀목 (둘)
    for (const fx of [W * 0.15, W * 0.63]) {
      const top = 40, g = H;
      log(B, fx - 30, g, fx - 30, top, 3.5, 7), log(B, fx + 30, g, fx + 30, top, 3.5, 8), log(B, fx - 40, top + 2, fx + 40, top + 2, 4, 9);
      log(B, fx - 30, top + 26, fx - 10, top + 4, 1.8, 10), log(B, fx + 30, top + 26, fx + 10, top + 4, 1.8, 11);
      for (let y = 0; y < H; y++) for (let x = fx - 46; x <= fx + 46; x++) { const i = y * W + ((Math.round(x) % W) + W) % W; B.al[i] && (B.col[i] = mix(B.col[i], 0x2a1e16, 0.3)); }
    }
  });
}
// 지하 땅 단면: 닳은 판석 바닥(줄 8이 땅선) · 짙은 바위 층(층리 · 광맥 · 수정 · 뼈) · 아래 그늘
export function rockBank(W = 640, H = 46) {
  return tile(W, H, (B) => {
    const G0 = 8;
    for (let x = 0; x < W; x++) {
      const slab = Math.floor((x + 3) / 19), seam = (x + 3) % 19 === 0;
      for (let y = G0 - 1; y < G0 + 4; y++) { let v = y === G0 - 1 ? 0.75 : 0.35 - (y - G0) * 0.25 + (hash(slab, 2) - 0.5) * 0.4 + tx(x, y, 0.4, 3); seam && (v = -0.8); B.put(x, y, T5(PAL.stone, v)); }
      hash(x >> 2, 9) > 0.78 && B.put(x, G0 - 1, T5(MOSS, 0.2)), hash(x >> 1, 7) > 0.9 && B.put(x, G0 - 2, T5(MOSS, -0.1));
      for (let y = G0 + 4; y < H; y++) {
        const band = Math.floor((y + Math.round(vn(x, 0, 30, 5) * 4)) / 5);
        let v = 0.1 - (y - G0) / 24 + (hash(band, x >> 4) - 0.5) * 0.35 + tx(x, y, 0.55, 4);
        y === G0 + 4 && (v -= 0.6);
        B.put(x, y, T5(RCK, v));
      }
    }
    // 광맥 (구리 · 쇠) · 수정 박힘 · 뼈
    for (let k = 0; k < W / 40; k++) { const x0 = hash(k, 51) * W, y0 = 16 + hash(k, 52) * 20, L = 10 + hash(k, 53) * 22, c = k % 3 ? [0xe8a050, 0xb86a2a] : [0xc8ccd4, 0x8a8e98]; for (let s = 0; s < L; s++) { const x = x0 + s, y = y0 + Math.sin(s * 0.35 + k) * 2.5; B.put(x, y, c[s % 4 ? 1 : 0]); hash(s, k) > 0.7 && B.put(x, y + 1, c[1]); } }
    for (let k = 0; k < W / 90; k++) { const x = hash(k, 61) * W, y = 22 + hash(k, 62) * 14; for (let j = 0; j < 6; j++) for (let i = -2; i <= 2; i++) Math.abs(i) <= 2 - j / 3 && B.put(x + i + j * 0.3, y - j, T5(CRY, 0.6 - i * 0.3 - j * 0.1)); }
    for (let k = 0; k < W / 150; k++) { const x = Math.floor(hash(k, 71) * W), y = 26; for (let i = 0; i < 9; i++) B.put(x + i, y + (i % 4 === 0 ? -1 : 0), i % 4 === 0 ? 0xe8dcc0 : 0xc8bca0); }
  });
}
// 지하 물: 위 바위 단면이 거꾸로 비치고 짙은 청흑 · 등불 빛 줄 · 수정 반짝임
export function caveWater(W = 640, H = 70) {
  const tmp = rockBank(W, 46).getContext("2d").getImageData(0, 0, W, 46).data;
  return tile(W, H, (B) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = y / H, sy = 40 - Math.floor(y * 0.9), sx = x + Math.round(Math.sin(y * 0.7 + x * 0.05) * (1 + t * 2));
      let c = mix(0x1e2228, 0x0c0e12, t);
      if (sy >= 4) { const i = (sy * W + (((sx % W) + W) % W)) * 4; tmp[i + 3] && (c = mix(sh((tmp[i] << 16) | (tmp[i + 1] << 8) | tmp[i + 2], -0.35), c, 0.55 + t * 0.3)); }
      hash(x >> 3, y, 4) > 0.92 && y % 3 === 0 && (c = mix(c, 0x6a8aa8, 0.35 - t * 0.25));
      B.put(x, y, c);
    }
    for (let k = 0; k < W / 110; k++) { const x = Math.floor(hash(k, 81) * W); for (let y = 2; y < H - 6; y += 3) { const w = 3 + Math.floor(hash(k, y) * 4); for (let i = 0; i < w; i++) B.put(x + i + Math.sin(y) * 2, y, EMB, Math.round(150 * (1 - y / H))); } }
  });
}
// 앞 전경: 짙은 석순 · 수정 덩이 · 버섯 무리 (아래에서 솟음)
export function caveFront(W = 640, H = 110) {
  return tile(W, H, (B) => {
    const g = H - 1;
    const plan = [[40, 0, 1], [118, 2, 1], [170, 1, 0.8], [252, 0, 0.7], [330, 2, 0.9], [392, 0, 1.15], [470, 1, 1], [540, 2, 0.8], [600, 0, 0.9]];
    for (const [cx, kind, s] of plan) {
      if (kind === 0) for (let k = 0; k < 3; k++) { const x = cx + (k - 1) * 12 * s, L = (30 + hash(k, cx) * 60) * s, w = (5 + hash(cx, k) * 5) * s; for (let j = 0; j < L; j++) { const half = w * (1 - j / L) ** 0.9; for (let i = -Math.ceil(half); i <= half; i++) B.put(x + i, g - j, T5(RCK2, -0.35 - (i / Math.max(1, half)) * 0.5 + (i < -half * 0.5 ? 0.25 : 0))); } }
      if (kind === 1) for (let k = 0; k < 6; k++) { const x = cx + (hash(k, cx, 2) - 0.5) * 34 * s, L = (12 + hash(cx, k, 3) * 30) * s, lean = (hash(k, cx, 4) - 0.5) * 0.7, w = 2 + hash(k, 5) * 3; for (let j = 0; j < L; j++) for (let i = -w; i <= w; i++) Math.abs(i) <= w * (1 - j / L) + 0.5 && B.put(x + i + lean * j, g - j, T5(CRY, 0.3 - i / w * 0.7 + (j > L - 3 ? 0.5 : 0) - 0.3)); }
      if (kind === 2) for (let k = 0; k < 9; k++) { const x = cx + (hash(k, cx, 6) - 0.5) * 40 * s, L = 4 + hash(cx, k, 7) * 14, r = 3 + hash(k, 8) * 4; for (let j = 0; j < L; j++) B.put(x, g - j, 0x8a7a68), B.put(x + 1, g - j, 0x6a5a4a); for (let j = -r; j <= 0; j++) for (let i = -r - 1; i <= r + 1; i++) (i * i) / ((r + 1) * (r + 1)) + (j * j) / (r * r) <= 1 && B.put(x + i, g - L + j, i < 0 ? 0xc8784a : 0x8a4a2a); }
    }
    for (let x = 0; x < W; x++) for (let y = g - 4; y <= g; y++) B.put(x, y, T5(RCK2, -0.8));
  });
}
// 굴 공방: 바위벽을 파서 만든 앞면 — 거친 바위 덩어리 안에 돌 기단 · 널벽 · 굵은 상인방 통나무 · 불 켜진 문 · 창,
//   위로 튀어나온 바위 처마(종유석) · 처마 밑 등. extra(B, L, cx, g)는 houseArt와 같은 꼴
export function caveShop(o) {
  const w = o.w ?? 140, wallH = o.wallH ?? 40, rockH = o.rockH ?? 46, W = w + 60, H = wallH + rockH + 30;
  return art(W, H, (B, L) => {
    const cx = W / 2, g = H - 1, x0 = Math.round(cx - w / 2), x1 = Math.round(cx + w / 2), top = g - wallH - rockH;
    // 바위 덩어리 (위가 둥글고 옆이 넓게 퍼짐)
    const sd = o.seed ?? 1, EG = (x, y) => { const u = (x - cx) / (W / 2), rise = (g - y) / (wallH + rockH + 8); return [Math.abs(u), Math.sqrt(Math.max(0, 1 - rise ** 2.2)) * (0.98 + (vn(x, y, 9, sd) - 0.5) * 0.16), rise, u]; };
    rockMass(B, 0, top - 8, W - 1, g, (x, y) => { const [a, e] = EG(x, y); return a <= e; }, sd, 15, RCK, (x, y) => { const [a, e, rise, u] = EG(x, y); return rise * 0.25 + u * 0.25 + (a > e - 0.05 ? 0.55 : 0); });
    // 바위 이끼 · 광맥 몇 점
    for (let k = 0; k < 40; k++) { const x = Math.round(hash(k, 3, o.seed) * W), y = Math.round(top + hash(o.seed, k, 4) * (rockH - 6)); B.al[y * W + x] && B.put(x, y, k % 5 ? T5(MOSS, 0.1) : 0xd8903a); }
    // 파낸 앞면: 돌 기단 + 널벽 + 기둥 둘 + 상인방
    fieldstone(B, x0, g - 7, x1, g, (o.seed ?? 1) + 3);
    planks(B, x0 + 3, g - wallH, x1 - 3, g - 7, { shade: 9 });
    log(B, x0 + 2, g, x0 + 2, g - wallH - 2, 3.2, 31), log(B, x1 - 2, g, x1 - 2, g - wallH - 2, 3.2, 32);
    log(B, x0 - 8, g - wallH - 2, x1 + 8, g - wallH - 2, 3.8, 33);
    for (const dx of [-1, 1]) log(B, cx + dx * (w / 2 - 2), g - wallH + 14, cx + dx * (w / 2 - 16), g - wallH, 1.6, 34 + dx);
    // 문 (안이 불빛)
    const dw = 18, dx0 = Math.round(cx + (o.doorDX ?? 0) - dw / 2), dh = wallH - 12, lit = o.lit ?? 0xffa040;
    for (let j = 0; j < dh; j++) for (let i = -2; i < dw + 2; i++) { const fr = i < 0 || i >= dw; B.put(dx0 + i, g - 7 - j, fr ? T5(PAL.bark, i < 0 ? 0.3 : -0.4) : mix(0x2a140a, lit, Math.max(0, 1 - j / dh) * 0.8)); }
    L.push([dx0 + dw / 2, g - 12, 26, lit]);
    for (const wx of o.windows ?? []) glowWin(B, L, Math.round(cx + wx - 4), g - wallH + 9, 8, 10, 0xffc060, 0);
    // 바위 처마 종유석
    for (let k = 0; k < Math.round(w / 9); k++) { const x = x0 - 6 + hash(k, 5, o.seed) * (w + 12), Lh = 3 + hash(o.seed, k, 6) * 9, y0 = g - wallH - 6; for (let j = 0; j < Lh; j++) { const half = 2 * (1 - j / Lh); for (let i = -Math.ceil(half); i <= half; i++) B.put(x + i, y0 + j, T5(RCK, 0.1 - i * 0.4 - j / Lh * 0.4)); } }
    // 처마 밑 등 둘
    lanternB(B, L, x0 + 10, g - wallH + 2), lanternB(B, L, x1 - 10, g - wallH + 2);
    o.extra && o.extra(B, L, cx, g);
  });
}
// 오르는 돌계단: 바위 사이로 왼쪽 아래에서 오른쪽 위 구멍까지, 구멍 밖은 푸른 달빛 하늘 · 비스듬한 빛줄기
export function stairsUp() {
  return art(210, 250, (B, L) => {
    const g = 249, W = 210;
    // 바위 벽 (가운데 위가 뚫림)
    for (let y = 0; y <= g; y++) for (let x = 0; x < W; x++) {
      const hole = Math.hypot((x - 150) / 34, (y - 46) / 40) < 1 + (vn(x, y, 8, 3) - 0.5) * 0.25;
      if (hole) { const t = y / 90; B.put(x, y, mix(0x4a6a98, 0x9ab8d8, Math.min(1, t))); continue; }
    }
    const HOLE = (x, y) => Math.hypot((x - 150) / 34, (y - 46) / 40) < 1 + (vn(x, y, 8, 3) - 0.5) * 0.25;
    rockMass(B, 0, 0, W - 1, g, (x, y) => !HOLE(x, y) && !(Math.abs((x - W / 2) / (W / 2)) > 0.96 - (y / g) * 0.06 + (vn(x, y, 11, 4) - 0.5) * 0.1 && y < g - 120), 5, 16, RCK, (x, y) => (x - W / 2) / W * 0.6 + (1 - y / g) * 0.3);
    // 계단 (판석 단, 앞면 짙게, 윗면 밝게)
    for (let k = 0; k < 15; k++) {
      const sx = 10 + k * 10, sy = g - k * 13, wd = 34;
      for (let j = 0; j < 13; j++) for (let i = 0; i < wd; i++) B.put(sx + i, sy - j, j > 10 ? T5(PAL.stone, 0.75 - i / wd * 0.4) : T5(PAL.stone, 0.05 - i / wd * 0.4 - (j < 2 ? 0.5 : 0) + tx(sx + i, sy - j, 0.4, 6)));
      k % 4 === 1 && lanternB(B, L, sx + 2, sy - 34);
    }
    // 손잡이 밧줄 (말뚝 사이)
    for (let k = 0; k < 4; k++) { const ax = 20 + k * 40, ay = g - k * 52 - 30; log(B, ax, ay + 24, ax, ay, 1.4, 40 + k); k < 3 && rope(B, ax, ay + 2, ax + 40, ay - 50, 3, 0x6a5232); }
    // 빛줄기
    for (let y = 60; y < g; y++) { const cx = 150 - (y - 60) * 0.42, hw = 10 + (y - 60) * 0.12; for (let i = -hw; i <= hw; i++) B.put(cx + i, y, 0xb8d0f0, Math.round(36 * (1 - Math.abs(i) / hw) * (1 - (y - 60) / (g - 60)))); }
    L.push([150, 60, 70, 0x9ab8e8]);
  });
}
// 깊은 갱도 문: 바위면 · 굵은 나무틀 터널 입구 · 안쪽으로 갈수록 검게(멀리 붉은 빛) · 밖으로 뻗은 레일 · 광석 수레 · 횃불 둘
export function deepGate() {
  return art(200, 180, (B, L) => {
    const g = 179, W = 200, cx = 100;
    const EG = (x, y) => { const u = (x - cx) / 100, rise = (g - y) / 170; return [Math.abs(u), Math.sqrt(Math.max(0, 1 - rise ** 2)) * (0.96 + (vn(x, y, 10, 7) - 0.5) * 0.18), rise, u]; };
    rockMass(B, 0, 10, W - 1, g, (x, y) => { const [a, e] = EG(x, y); return a <= e; }, 8, 16, RCK, (x, y) => { const [a, e, rise, u] = EG(x, y); return rise * 0.3 + u * 0.3 + (a > e - 0.05 ? 0.55 : 0); });
    const tw = 30, th = 64;
    for (let j = 0; j < th; j++) for (let i = -tw; i <= tw; i++) { const d = j / th; B.put(cx + i, g - j, mix(0x080606, 0x5a1a0a, Math.max(0, 0.35 - Math.abs(i) / tw * 0.3) * (1 - d))); }
    L.push([cx, g - 20, 30, 0xc04a18]);
    log(B, cx - tw - 3, g, cx - tw - 3, g - th - 4, 4, 1), log(B, cx + tw + 3, g, cx + tw + 3, g - th - 4, 4, 2), log(B, cx - tw - 14, g - th - 6, cx + tw + 14, g - th - 6, 4.5, 3);
    for (let k = 0; k < 3; k++) log(B, cx - tw + 4 + k * 4, g - th + 6 + k * 14, cx + tw - 4 - k * 4, g - th + 6 + k * 14, 1.2, 10 + k, PAL.bark.map((c) => sh(c, -0.5)));
    // 레일 + 침목
    for (let x = 0; x < W; x++) { x % 8 < 3 && Math.abs(x - cx) > 6 && B.put(x, g, T5(PAL.bark, -0.4)); B.put(x, g - 3, IRON[1]), B.put(x, g - 2, IRON[3]); }
    // 수레
    const x = 132;
    for (let j = 0; j < 13; j++) for (let i = 0; i < 32; i++) { if (i < (13 - j) * 0.2 || i > 31 - (13 - j) * 0.2) continue; B.put(x + i, g - 5 - j, j === 12 || j === 6 || i % 10 === 0 ? T5(IRON, 0.1 - i / 60) : T5(PAL.plank, 0.35 - i / 40 + tx(x + i, j, 0.3))); }
    for (const dx of [7, 25]) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) i * i + j * j <= 10 && B.put(x + dx + i, g - 5 + j, i * i + j * j < 3 ? IRON[1] : IRON[3]);
    for (let k = 0; k < 8; k++) { const ox = x + 4 + k * 3.4, oy = g - 19 - (k % 3); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) i * i + j * j <= 5 && B.put(ox + i, oy + j, k % 3 === 0 ? (i + j < 0 ? 0xc8ccd4 : 0x7a7e88) : T5(RCK, -(i + j) / 3 - 0.2)); }
    // 횃불 (쇠 받침)
    for (const tx0 of [cx - tw - 16, cx + tw + 16]) { for (let j = 0; j < 10; j++) B.put(tx0, g - 40 - j, IRON[2]); fire(B, L, tx0, g - 50, 0.9); }
  });
}

// ══════════ 하늘 ══════════
// 구름 바다: 둥근 구름 머리가 줄지어 겹치고, 먼 줄일수록 옅고 작다 · 위쪽 가장자리가 빛을 받는다
export function cloudSea(W = 640, H = 130) {
  return tile(W, H, (B) => {
    for (let row = 0; row < 5; row++) {
      const yb = 22 + row * 24, r0 = 8 + row * 5, hz = 0.55 - row * 0.12, n = Math.round(W / (r0 * 1.3));
      for (let k = 0; k < n; k++) {
        const cx = (k + hash(k, row) * 0.8) * (W / n), r = r0 * (0.7 + hash(row, k) * 0.7), cy = yb - r * 0.3 + (hash(k, row, 3) - 0.5) * 6;
        for (let j = -r; j <= r * 1.2; j++) for (let i = -r * 1.3; i <= r * 1.3; i++) {
          const d = (i / (r * 1.3)) ** 2 + (Math.min(j, r) / r) ** 2;
          if (d > 1 || j > r * 1.2) continue;
          const v = 0.7 - (j / r) * 0.9 - (i / (r * 1.3)) * 0.25 + tx(Math.round(cx + i), Math.round(cy + j), 0.5, row + 1);
          B.put(cx + i, cy + j, mix(T5(PAL.cloud, v), 0xf2e8d0, hz));
        }
      }
    }
    for (let y = 120; y < H; y++) for (let x = 0; x < W; x++) B.put(x, y, mix(T5(PAL.cloud, -0.3), 0xf2e8d0, 0.1));
  });
}
// 먼 떠 있는 섬들: 풀 덮인 윗면 · 아래로 뾰족한 바위 · 작은 침엽수 · 가는 폭포 (하늘색 안개에 묻힘)
export function farIsles(W = 640, H = 170) {
  return tile(W, H, (B) => {
    const isles = [[70, 60, 80, 1], [250, 100, 46, 2], [395, 40, 110, 3], [560, 90, 56, 4]];
    for (const [cx, ty, w, s] of isles) {
      const hz = (c) => mix(c, 0xd8e0e8, 0.45 + (ty > 80 ? 0.15 : 0)), depth = w * 0.9;
      for (let i = -w / 2; i <= w / 2; i++) {
        const u = i / (w / 2), top = ty + Math.round((vn(cx + i, 0, 12, s) - 0.5) * 4), bot = ty + 4 + depth * (1 - u * u) ** 1.4 * (0.7 + vn(cx + i, 0, 7, s + 9) * 0.5);
        for (let y = top; y < bot; y++) { const v = y < top + 3 ? 0.4 : 0.1 - u * 0.5 - (y - top) / depth * 0.6; B.put(cx + i, y, hz(y < top + 3 ? T5(PAL.grass, v) : T5(RCK, v))); }
      }
      for (let k = 0; k < Math.round(w / 12); k++) { const x = cx + (hash(k, s) - 0.5) * w * 0.8, h = 8 + hash(s, k) * 14; for (let j = 0; j < h; j++) { const half = (1 - j / h) * 3.5; for (let i = -Math.ceil(half); i <= half; i++) B.put(x + i, ty - j, hz(T5(PAL.pine2, -0.1 - i / 4))); } }
      const fx = cx + w * 0.18; for (let y = ty + 2; y < Math.min(H, ty + depth * 1.4); y++) B.put(fx + Math.sin(y * 0.2) * 0.6, y, mix(0xf0f4f8, 0xd8e0e8, 0.3), Math.round(200 * (1 - (y - ty) / (depth * 1.4))));
    }
  });
}
// 섬 단면: 풀 가장자리(줄 8이 땅선) · 흙 · 아래로 들쭉날쭉 늘어진 바위 덩이 · 매달린 뿌리 · 덩굴 (그 아래는 비어 하늘이 보임)
export function isleBank(W = 640, H = 150) {
  return tile(W, H, (B) => {
    const G0 = 8;
    for (let x = 0; x < W; x++) {
      const top = G0 - Math.round(vn(x, 0, 8, 2) * 2), bot = 30 + vn(x, 0, 60, 3) * 46 + vn(x, 0, 12, 4) * 14 + (hash(x >> 2, 5) > 0.9 ? 6 : 0);
      for (let y = top; y < 18; y++) B.put(x, y, TT(PAL.grass, y === top ? 0.75 : y < top + 3 ? 0.35 : -(y - top) / 12, x, y, 0.8, 1));
      if (hash(x, 3) > 0.45) { const Lg = 1 + Math.floor(hash(x, 4) * 6); for (let k = 1; k <= Lg; k++) B.put(x, top - k, T5(PAL.grass, k === Lg ? 0.7 : 0.1)); }
      for (let y = 18; y < bot; y++) {
        const t = (y - 18) / (bot - 18), pal = y < 30 ? PAL.soil : RCK;
        let v = 0.25 - t * 0.9 + (hash(Math.floor(y / 5), x >> 3) - 0.5) * 0.3 + tx(x, y, 0.6, 6);
        y > bot - 3 && (v -= 0.6);
        B.put(x, y, T5(pal, v));
      }
    }
    for (let k = 0; k < W / 26; k++) { const x = hash(k, 91) * W, L = 14 + hash(k, 92) * 40; for (let j = 0; j < L; j++) B.put(x + Math.sin(j * 0.25 + k) * 2, 26 + j, j % 7 === 3 ? T5(PAL.green, 0.2) : T5(PAL.bark, -0.4 - j / L * 0.3)); }
    for (let k = 0; k < W / 10; k++) { const x = Math.floor(hash(k, 14) * W), y = G0 - 1 - Math.floor(hash(k, 15) * 4), c = [0xf4f0e0, 0xeec848, 0x9ad0f0, 0xd87aa0][k % 4]; B.put(x, y, c), B.put(x, y + 1, PAL.grass[3]); }
  });
}
// 앞 구름: 화면 아래를 흐르는 반투명 구름 자락
export function cloudFront(W = 640, H = 90) {
  return tile(W, H, (B) => {
    // 바닥이 평평한 뭉게 덩이 여러 개 (덩이마다 둥근 머리 몇 개), 위 밝고 아래 푸른 그늘 · 가장자리는 계단 픽셀
    for (let k = 0; k < 7; k++) {
      const cx = (k + hash(k, 1) * 0.5) * (W / 7), base = H - 4 - hash(k, 2) * 26, w = 50 + hash(k, 3) * 60, n = 3 + Math.floor(hash(k, 4) * 3), P = [];
      for (let q = 0; q < n; q++) P.push([cx - w / 2 + (q + 0.5) * (w / n) + (hash(q, k) - 0.5) * 8, 10 + hash(k, q, 5) * 14]);
      for (let y = Math.floor(base - 34); y <= base; y++) for (let x = Math.floor(cx - w / 2 - 14); x <= cx + w / 2 + 14; x++) {
        let best = -1;
        for (const [px, r] of P) { const d = Math.hypot(x - px, (y - (base - r * 0.6)) * 1.1) / r; d < 1 && (best = Math.max(best, 1 - d)); }
        if (best < 0) continue;
        const v = 0.9 - ((y - (base - 30)) / 30) * 1.4 + best * 0.4 + (hash(x >> 1, y >> 1, k) - 0.5) * 0.15;
        B.put(x, y, T5(PAL.cloud, v));
      }
    }
  });
}
// 기구 선착장: 말뚝 위 널판 데크 · 난간 · 매어 둔 기구(줄무늬 천 · 그물 · 바구니) · 계류 말뚝 · 등
export function balloonDock() {
  return art(190, 270, (B, L) => {
    const g = 269, cx = 95;
    // 데크 + 다리
    for (let x = 18; x < 172; x++) for (let j = 0; j < 6; j++) B.put(x, g - 18 - j, T5(PAL.plank, (j === 5 ? 0.6 : 0.1) - (x % 9 === 0 ? 0.6 : 0) - j * 0.05));
    for (const px of [26, 84, 140, 166]) log(B, px, g, px, g - 18, 2.6, px);
    for (const px of [22, 70, 118, 168]) log(B, px, g - 24, px, g - 44, 1.6, px + 1);
    rope(B, 22, g - 42, 70, g - 42, 2), rope(B, 70, g - 42, 118, g - 42, 2), rope(B, 118, g - 42, 168, g - 42, 2);
    // 계류 말뚝 + 밧줄
    log(B, 44, g - 24, 44, g - 58, 2.4, 5);
    // 바구니
    const by = g - 70;
    for (let j = 0; j < 22; j++) for (let i = -16; i <= 16; i++) B.put(cx + 20 + i, by + j, T5(PAL.thatch, ((i + (j >> 1) * 2) % 4 < 2 ? 0.1 : -0.4) - (i / 16) * 0.4 + (j === 0 ? 0.6 : 0) - (Math.abs(i) === 16 ? 0.5 : 0)));
    // 기구 천 (위)
    const bx = cx + 20, bcy = 70, rx = 56, ry = 62;
    for (let j = -ry; j <= ry * 0.9; j++) for (let i = -rx; i <= rx; i++) {
      const yy = j / ry, half = rx * (yy < 0 ? Math.sqrt(1 - yy * yy) : Math.sqrt(1 - yy * yy) * (1 - yy * 0.45));
      if (Math.abs(i) > half) continue;
      const u = i / half, gore = Math.floor((u + 1) * 4), stripe = gore % 2 ? CLOTH.red : CLOTH.canvas;
      let v = 0.35 - u * 0.7 - yy * 0.25 + (Math.abs(((u + 1) * 4) % 1 - 0.5) > 0.45 ? -0.35 : 0) + tx(bx + i, bcy + j, 0.3, 4);
      Math.abs(u) > 0.94 && (v -= 0.5);
      B.put(bx + i, bcy + j, T5(stripe, v));
    }
    for (let a = -1; a <= 1; a += 0.5) rope(B, bx + a * 40, bcy + ry * 0.75, bx + a * 14, by, 0, 0x5a4830);
    rope(B, 44, g - 56, bx - 16, by + 4, 6, 0x6a5232);
    lanternB(B, L, 160, g - 64), lanternB(B, L, 30, g - 64);
  });
}
// 하늘 사다리: 작은 착지판 위로 밧줄 사다리가 화면 위로 올라간다 · 깃대 · 바람에 날리는 깃발 · 등
export function skyStair() {
  return art(150, 320, (B, L) => {
    const g = 319, cx = 75;
    for (let x = 20; x < 130; x++) for (let j = 0; j < 6; j++) B.put(x, g - 10 - j, T5(PAL.plank, (j === 5 ? 0.6 : 0.1) - (x % 9 === 0 ? 0.6 : 0)));
    for (const px of [26, 124]) log(B, px, g, px, g - 10, 2.4, px);
    // 사다리 (두 밧줄 + 가로대, 위로 갈수록 살짝 기운다)
    for (let y = 0; y < g - 16; y++) { const lean = (g - 16 - y) * 0.05; B.put(cx - 12 + lean, y, 0x6a5232), B.put(cx + 12 + lean, y, 0x5a4428); }
    for (let y = 6; y < g - 16; y += 10) { const lean = (g - 16 - y) * 0.05; log(B, cx - 12 + lean, y, cx + 12 + lean, y, 1.2, y); }
    // 깃대 + 깃발
    log(B, 118, g - 16, 118, g - 150, 1.8, 7);
    for (let j = 0; j < 22; j++) for (let i = 0; i < 34; i++) { const wv = Math.sin(i * 0.25) * 2; B.put(118 + i, g - 148 + j + wv, j < 4 || j > 17 ? T5(CLOTH.ochre, 0.2 - i / 50) : T5(CLOTH.blue, 0.3 - i / 40)); }
    lanternB(B, L, 30, g - 40);
  });
}
