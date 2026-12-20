// 무기+마법 융합 부품 그림 (5단계): 원소 구 8종 × 크기 4단계 · 불꽃 심장 · 역병 주머니 · 얼음 창 · 운석 · 빛 창 · 독침 · 바람 낫 · 그림자 손
//   크기는 늘리지 않고 단계마다 다시 그린다 (칼끝에 맺혀 커지는 구는 단계가 바뀔 때 장을 바꾼다)
import { Buf, PAL5 } from "../pfx.js";
import * as FXP from "../fxp.js";

const hs = (a, b, c = 0) => { let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;
function bake(sc, key, W, H, n, draw, fps = 14) {
  const fine = FXP.sheet(sc, "fuse", key, key === "fz_icewall" ? 57 : 0); // 구운 pixelfx 그림 (tools/fxart/fuse.js) — 아래는 아직 못 받았을 때만
  if (fine) return fine;
  if (sc.textures.exists(key)) return key;
  const c = document.createElement("canvas");
  c.width = W * n, c.height = H;
  const g = c.getContext("2d"), img = g.createImageData(W * n, H), v = new Uint32Array(img.data.buffer);
  for (let f = 0; f < n; f++) {
    const B = new Buf(W, H);
    draw(B, f, n, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) v[y * W * n + f * W + x] = B.d[y * W + x];
  }
  g.putImageData(img, 0, 0);
  sc.textures.addSpriteSheet(key, c, { frameWidth: W, frameHeight: H });
  n > 1 && !sc.anims.exists(`${key}_anim`) && sc.anims.create({ key: `${key}_anim`, frames: sc.anims.generateFrameNumbers(key, { start: 0, end: n - 1 }), frameRate: fps, repeat: -1 });
  return key;
}
export const ORB_R = [4, 7, 10, 14];
// 원소 구: el = fire · ice · lightning · poison · dark · light · earth · wind (그 밖은 arcane)
const ORB = {
  fire(B, f, n, c, R, P) {
    for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) {
      const d = Math.hypot(x - c, y - c), a = Math.atan2(y - c, x - c), sw = Math.sin(a * 3 + d * 0.6 - f * 1.1);
      const edge = R + sw * Math.max(1, R * 0.12) + (a < -1.2 && a > -1.9 ? R * 0.25 * hs(f, 3) : 0);
      if (d > edge) continue;
      const k = d / edge;
      B.px(x, y, k < 0.28 ? P[0] : k < 0.52 + sw * 0.08 ? P[1] : k < 0.8 ? P[2] : P[3]);
    }
    for (let i = 0; i < 3 + R / 3; i++) { const a = -Math.PI / 2 + (hs(i, f) - 0.5) * 1.8, d = R + 1 + hs(i, f, 2) * R * 0.4; B.px(c + Math.cos(a) * d, c + Math.sin(a) * d, hs(i, f, 5) < 0.5 ? P[1] : P[2]); }
  },
  ice(B, f, n, c, R, P) {
    // 모난 결정 구: 여섯 면 + 바깥에 도는 서리 알갱이
    const sides = 6, rot = f * 0.08;
    for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) {
      const dx = x - c, dy = y - c, a = Math.atan2(dy, dx) - rot, seg = Math.floor(((a + TAU) % TAU) / (TAU / sides)), am = (seg + 0.5) * (TAU / sides);
      const d = Math.hypot(dx, dy), lim = (R * Math.cos(Math.PI / sides)) / Math.cos(((a + TAU) % TAU) - am);
      if (d > lim) continue;
      const lit = Math.cos(am + rot - -2.3);
      B.px(x, y, d < R * 0.3 ? P[0] : lit > 0.5 ? P[1] : lit > -0.3 ? P[2] : P[3]);
    }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + f * 0.5, d = R + 2; B.px(c + Math.cos(a) * d, c + Math.sin(a) * d * 0.8, P[0]); }
    B.px(c - R * 0.4, c - R * 0.4, P[0]);
  },
  lightning(B, f, n, c, R, P) {
    B.disc(c, c, R, P[4]), B.disc(c, c, R * 0.75, P[3]), B.disc(c, c, R * 0.35, P[1]);
    // 표면을 기는 번개 줄기 (장마다 다름)
    for (let k = 0; k < 2 + (R > 8 ? 2 : 0); k++) {
      let a = hs(k, f) * TAU, x = c + Math.cos(a) * R * 0.3, y = c + Math.sin(a) * R * 0.3;
      for (let s = 0; s < R; s++) {
        a += (hs(k, f, s) - 0.5) * 1.4;
        const nx = x + Math.cos(a) * 1.2, ny = y + Math.sin(a) * 1.2;
        Math.hypot(nx - c, ny - c) > R + 2 && (a += Math.PI * 0.7);
        (x = nx), (y = ny), B.px(x, y, s % 3 ? P[1] : P[0]);
      }
    }
    for (let i = 0; i < 2; i++) { const a = hs(i, f, 7) * TAU; B.line(c + Math.cos(a) * R, c + Math.sin(a) * R, c + Math.cos(a) * (R + 3), c + Math.sin(a + 0.3) * (R + 3), P[2]); }
  },
  poison(B, f, n, c, R, P) {
    for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) {
      const d = Math.hypot(x - c, y - c - 0.5), a = Math.atan2(y - c, x - c), wob = Math.sin(a * 4 + f * 1.0) * Math.max(0.6, R * 0.08);
      if (d > R + wob) continue;
      const k = d / (R + wob), lit = (x - c) * -0.6 + (y - c) * -0.8;
      B.px(x, y, k > 0.85 ? P[3] : lit > R * 0.4 ? P[1] : P[2]);
    }
    for (let i = 0; i < 2 + R / 4; i++) { const bx = c + (hs(i, 1) - 0.5) * R * 1.2, by = c + (hs(i, 2) - 0.5) * R * 1.2 - ((f + i * 2) % n) * 0.6; Math.hypot(bx - c, by - c) < R - 1 && B.ring(bx, by, 1.6, 1, P[0]); }
    B.px(c - R * 0.35, c - R * 0.45, P[0]), B.px(c - R * 0.25, c - R * 0.5, P[0]);
    const dy = (f % n) / n; B.px(c + 1, c + R + 1 + dy * 3, P[2]), B.px(c + 1, c + R + 2 + dy * 3, P[3]);
  },
  dark(B, f, n, c, R, P) {
    for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) {
      const d = Math.hypot(x - c, y - c), a = Math.atan2(y - c, x - c), sw = Math.sin(a * 2 - d * 0.7 + f * 1.05);
      if (d > R + sw * Math.max(1, R * 0.15)) continue;
      const k = d / R;
      B.px(x, y, k < 0.45 ? P[4] : sw > 0.4 ? P[1] : sw > -0.2 ? P[2] : P[3]);
    }
    B.ring(c, c, R * 0.45 + 1, 1, P[2]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU - f * 0.6, d = R + 2; B.px(c + Math.cos(a) * d, c + Math.sin(a) * d, P[1]), B.px(c + Math.cos(a - 0.2) * (d - 1), c + Math.sin(a - 0.2) * (d - 1), P[2]); }
  },
  light(B, f, n, c, R, P) {
    const rl = R + 3 + (f % 2) * 2;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) B.line(c, c, c + dx * rl, c + dy * rl, P[2]);
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) B.line(c, c, c + dx * rl * 0.55, c + dy * rl * 0.55, P[3]);
    B.disc(c, c, R * 0.85, P[2]), B.disc(c, c, R * 0.6, P[1]), B.disc(c, c, R * 0.28, P[0]);
    B.ring(c, c, R * 0.85 + 1, 1, P[3]);
  },
  earth(B, f, n, c, R, P) {
    // 울퉁불퉁한 바윗덩이 + 빛나는 금 · 둘레를 도는 돌 부스러기
    for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) {
      const a = Math.atan2(y - c, x - c), d = Math.hypot(x - c, y - c), e = R * (0.88 + hs(Math.round((a + 4) * 3), 9) * 0.14);
      if (d > e) continue;
      const lit = (x - c) * -0.6 + (y - c) * -0.8;
      B.px(x, y, lit > R * 0.45 ? P[1] : lit > -R * 0.2 ? P[2] : P[3]);
    }
    for (let k = 0; k < 2; k++) { let x = c + (hs(k, 3) - 0.5) * R, y = c - R * 0.6; for (let s = 0; s < R * 1.2; s++) (x += hs(k, s) - 0.5), (y += 0.9), Math.hypot(x - c, y - c) < R - 1 && B.px(x, y, P[4]); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + f * 0.45, d = R + 2.5; B.px(c + Math.cos(a) * d, c + Math.sin(a) * d * 0.6, P[3]), B.px(c + Math.cos(a) * d + 1, c + Math.sin(a) * d * 0.6, P[2]); }
  },
  wind(B, f, n, c, R, P) {
    for (let k = 0; k < 3; k++) for (let t = 0; t <= 1; t += 0.02) {
      const a = k * (TAU / 3) + t * 4.4 + (f / n) * TAU, r = R * (0.15 + t * 0.9);
      B.px(c + Math.cos(a) * r, c + Math.sin(a) * r, t < 0.35 ? P[0] : t < 0.7 ? P[1] : P[2]);
      t > 0.5 && B.px(c + Math.cos(a) * (r - 1), c + Math.sin(a) * (r - 1), P[3], 0.8);
    }
  },
};
ORB.arcane = ORB.dark;
export function orb(sc, el, s) {
  const E = ORB[el] ? el : "arcane", R = ORB_R[s], W = R * 2 + 9;
  return bake(sc, `wz_orb_${E}_${s}`, W, W, 6, (B, f, n) => {
    ORB[E](B, f, n, W / 2, R, PAL5[E] ?? PAL5.arcane);
    B.outline((PAL5[E] ?? PAL5.arcane)[4], 0.75);
  }, 14);
}
// 불꽃 심장: 고동치는 심장 (장 1~2에서 부풀었다 줄어듦) — 혈관처럼 불길이 감긴다
export const heart = (sc, s = 1) => bake(sc, `wz_heart_${s}`, 22 + s * 10, 22 + s * 10, 6, (B, f, n, W) => {
  const P = PAL5.fire, c = W / 2, k = (5 + s * 3) * (f === 1 || f === 2 ? 1.12 : 1);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = (x - c) / k, v = -(y - c) / k + 0.25, h = (u * u + v * v - 1) ** 3 - u * u * v * v * v;
    if (h > 0) continue;
    const lit = -u * 0.5 + v * 0.7;
    B.px(x, y, h > -0.08 ? P[3] : lit > 0.45 ? P[1] : lit > -0.2 ? P[2] : P[3]);
  }
  for (let i = 0; i < 3; i++) { let x = c - k * 0.6 + i * k * 0.6, y = c - k * 0.2; for (let j = 0; j < k; j++) (y += 0.7), (x += Math.sin(j * 0.8 + i + f) * 0.6), B.px(x, y, P[0]); }
  if (f === 1 || f === 2) B.ring(c, c, k * 1.35, 1, P[1], 0.7);
  for (let i = 0; i < 3; i++) B.px(c + (hs(i, f) - 0.5) * k * 1.6, c - k * 1.1 - hs(i, f, 2) * 3, P[1]);
  B.outline(P[4], 0.8);
}, 9);
// 역병 주머니: 부푼 가죽 주머니 · 꿰맨 자국 · 위로 새는 독 김
export const sack = (sc) => bake(sc, "wz_sack", 22, 24, 6, (B, f, n, W, H) => {
  const P = PAL5.poison, L = [0x8a6a4a, 0x6a4c32, 0x4a3222, 0x2a1a12];
  const sw = f % 3 === 0 ? 1 : 0;
  B.ell(11, 15, 8 + sw, 7.5 + sw, L[1]); B.ell(9, 13, 5, 4.5, L[0]); B.ell(13, 18, 5, 3, L[2]);
  B.line(11, 8, 11, 22, L[3]); for (let y = 10; y < 22; y += 3) B.line(10, y, 12, y + 1, L[0]);
  B.ell(11, 7, 3, 2, L[2]); B.line(8, 6, 14, 6, 0xb89462);
  for (const [x, y] of [[6, 13], [15, 16], [9, 19]]) B.disc(x, y, 1.3, P[2]), B.px(x, y - 1, P[1]);
  for (let i = 0; i < 4; i++) { const y = 4 - ((f + i * 1.5) % n) * 0.7, x = 11 + Math.sin(f + i) * 2; B.px(x, y, P[i % 2 ? 1 : 2], 0.9); }
  B.outline(0x1a1008, 0.85);
});
// 얼음 창 (오른쪽을 향함): 길쭉한 결정 · 뒤에 서리 꼬리
export const iceLance = (sc) => bake(sc, "wz_icelance", 40, 11, 4, (B, f) => {
  const P = PAL5.ice;
  B.tri(6, 5.5, 32, 2.5, 39, 5.5, P[1]); B.tri(6, 5.5, 32, 8.5, 39, 5.5, P[2]); B.line(10, 5, 37, 5, P[0]);
  B.tri(10, 5.5, 18, 0, 22, 5.5, P[2]); B.tri(10, 5.5, 18, 10.5, 22, 5.5, P[3]);
  for (let i = 0; i < 5; i++) B.px(5 - i - (f + i) % 3, 5 + ((i + f) % 3) - 1, P[i % 2], 0.8);
  B.outline(P[4], 0.85);
}, 12);
// 빛의 창: 금빛 창날 + 빛 꼬리
export const lightLance = (sc) => bake(sc, "wz_lightlance", 42, 11, 4, (B, f) => {
  const P = PAL5.light;
  B.tri(14, 5.5, 34, 2, 41, 5.5, P[1]); B.tri(14, 5.5, 34, 9, 41, 5.5, P[2]); B.line(16, 5, 40, 5, P[0]);
  B.line(2, 5, 16, 5, P[2]); B.line(2, 6, 16, 6, P[3]);
  for (let i = 0; i < 4; i++) B.px(2 + ((f * 3 + i * 4) % 14), 4 + (i % 2) * 3, P[0]);
  B.outline(P[4], 0.8);
}, 12);
// 독침 (오른쪽을 향함)
export const thorn = (sc) => bake(sc, "wz_thorn", 16, 5, 1, (B) => {
  const P = PAL5.poison;
  B.tri(0, 2.5, 12, 1, 15, 2.5, P[2]); B.tri(0, 2.5, 12, 4, 15, 2.5, P[3]); B.line(3, 2, 14, 2, P[1]); B.px(0, 2, P[0]);
  B.outline(P[4], 0.8);
});
// 운석: 달군 바윗덩이 + 뒤로 끌리는 불꼬리 (왼쪽 위에서 오른쪽 아래로 떨어지는 방향으로 그림 — 돌려 쓴다)
export const meteor = (sc, s = 1) => bake(sc, `wz_meteor_${s}`, 26 + s * 14, 18 + s * 8, 6, (B, f, n, W, H) => {
  const P = PAL5.fire, E = PAL5.earth, R = 5 + s * 3, cx = W - R - 3, cy = H / 2;
  for (let i = 0; i < 26; i++) {
    const u = hs(i, f), x = cx - R - u * (W - R * 2 - 4), y = cy + (hs(i, f, 2) - 0.5) * R * (1.4 - u);
    B.px(x, y, u < 0.3 ? P[1] : u < 0.6 ? P[2] : P[3], 1 - u * 0.5);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy), e = R * (0.88 + hs(Math.round((a + 4) * 3), 5) * 0.16);
    if (d > e) continue;
    const lit = (x - cx) * 0.7 + (y - cy) * 0.2;
    B.px(x, y, d > e - 1.5 && lit < 0 ? P[2] : lit > R * 0.3 ? E[2] : E[3]);
  }
  for (let k = 0; k < 2; k++) { let x = cx - R * 0.3, y = cy - R * 0.5 + k * R * 0.6; for (let j = 0; j < R; j++) (x += 1), (y += hs(k, j, f) - 0.5), Math.hypot(x - cx, y - cy) < R - 1 && B.px(x, y, P[1]); }
  B.outline(E[4], 0.8);
}, 16);
// 바람 낫 (초승달 칼날 · 오른쪽으로 날아감)
export const windBlade = (sc) => bake(sc, "wz_windblade", 18, 30, 4, (B, f, n, W, H) => {
  const P = PAL5.wind, cx = 2, cy = H / 2, R = 14;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx);
    if (Math.abs(a) > 1.2 || x < cx) continue;
    const th = (1 - Math.abs(a) / 1.2) * 4 + 0.6, k = (R - d) / th;
    k >= 0 && k <= 1 && B.px(x, y, k < 0.3 ? P[0] : k < 0.65 ? P[1] : P[2]);
  }
  for (let i = 0; i < 3; i++) { const a = (hs(i, f) - 0.5) * 2, d = R - 6 - hs(i, f, 2) * 4; B.px(cx + Math.cos(a) * d, cy + Math.sin(a) * d, P[2], 0.8); }
  B.outline(P[4], 0.55);
}, 16);
// 그림자 손 (위를 향해 펼친 손가락) — 땅에서 솟거나 적을 움켜쥠
export const shadowHand = (sc) => bake(sc, "wz_shand", 20, 26, 4, (B, f, n, W, H) => {
  const P = PAL5.dark;
  B.ell(10, 19, 6, 7, P[3]); B.ell(9, 18, 4, 5, P[2]);
  for (let i = 0; i < 4; i++) { const x0 = 5 + i * 3.4, bend = Math.sin(f * 0.9 + i) * 1.2; B.line(x0, 15, x0 + bend, 4 + Math.abs(i - 1.5) * 2, P[2]); B.line(x0 + 1, 15, x0 + 1 + bend, 5 + Math.abs(i - 1.5) * 2, P[3]); B.px(x0 + bend, 3 + Math.abs(i - 1.5) * 2, P[1]); }
  B.line(15, 18, 18, 12, P[2]); B.line(16, 19, 19, 13, P[3]);
  for (let i = 0; i < 4; i++) B.px(4 + hs(i, f) * 12, 24 - hs(i, f, 2) * 4, P[1], 0.7);
  B.outline(P[4], 0.85);
}, 8);
// 넋 (흡혼 · 해골 혼): 흰 푸른 불꽃 머리 + 꼬리
export const soul = (sc) => bake(sc, "wz_soul", 14, 10, 4, (B, f) => {
  const P = [0xf4f0ff, 0xc8c0ff, 0x8a88f0, 0x4a48c0, 0x221e5a];
  B.disc(10, 5, 3.2, P[1]); B.disc(10.5, 4.5, 1.6, P[0]);
  for (let i = 0; i < 8; i++) B.px(7 - i, 5 + Math.sin(f * 1.6 + i * 0.9) * (i * 0.25), P[i < 3 ? 1 : i < 6 ? 2 : 3]);
  B.px(9, 4, P[4]), B.px(11, 4, P[4]);
  B.outline(P[4], 0.6);
}, 12);
// 저주 낙인 (적 머리 위에 박히는 문양)
export const brand = (sc) => bake(sc, "wz_brand", 15, 15, 4, (B, f) => {
  const P = PAL5.dark;
  B.ring(7, 7, 6.5, 1, P[2]); B.ring(7, 7, 4, 1, P[1]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + f * 0.3; B.line(7, 7, 7 + Math.cos(a) * 6, 7 + Math.sin(a) * 6, P[1]); }
  B.px(7, 7, P[0]);
  B.outline(P[4], 0.6);
}, 6);
// 바위 덩이 (큰 돌 — 쳐 날리거나 굴린다)
export const boulder = (sc) => bake(sc, "wz_boulder", 26, 24, 1, (B) => {
  const E = PAL5.earth, cx = 13, cy = 12;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 26; x++) {
    const a = Math.atan2(y - cy, x - cx), d = Math.hypot((x - cx) * 0.95, y - cy), e = 10.5 * (0.86 + hs(Math.round((a + 4) * 2.4), 3) * 0.18);
    if (d > e) continue;
    const lit = (x - cx) * -0.6 + (y - cy) * -0.8;
    B.px(x, y, lit > 5 ? E[1] : lit > -3 ? E[2] : E[3]);
  }
  B.line(8, 9, 13, 13, E[4]); B.line(13, 13, 12, 19, E[4]); B.line(15, 7, 18, 11, E[3]);
  B.px(9, 7, E[0]), B.px(10, 7, E[0]);
  B.outline(E[4], 0.9);
});
