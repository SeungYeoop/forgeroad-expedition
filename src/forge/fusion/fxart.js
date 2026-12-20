// 융합 동작 전용 도트 그림 (5단계 견본): 불길 궤적 · 불덩이 · 얼음 기둥 · 얼음 파편 · 갑옷 가시 · 회오리 띠
//   pfx.js Buf로 장마다 다시 그린다(늘리지 않음). 투사체 그림은 Projectiles가 `<키>_anim`을 찾으므로 그 이름으로 애니를 만든다
import { Buf, PAL5 } from "../pfx.js";
import * as FXP from "../fxp.js";

const hs = (a, b, c = 0) => { let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;
function bake(sc, key, W, H, n, draw, fps = 14, anim = `${key}_anim`) {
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
  n > 1 && !sc.anims.exists(anim) && sc.anims.create({ key: anim, frames: sc.anims.generateFrameNumbers(key, { start: 0, end: n - 1 }), frameRate: fps, repeat: -1 });
  return key;
}
const F = PAL5.fire, I = PAL5.ice;

// 불길 궤적: 칼이 지나간 초승달 모양 그대로 불길로 굳은 것 (오른쪽으로 날아감) — 앞 날은 하얗게 달고 뒤로 갈수록 붉은 불 혀가 찢어진다
export const flameArc = (sc) => bake(sc, "fz_flamearc", 26, 40, 6, (B, f, n, W, H) => {
  const cx = 4, cy = H / 2, R = 17;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (Math.abs(a) > 1.25 || dx < 0) continue;
    const th = (1 - Math.abs(a) / 1.25) * 6.5 + 1, rr = R + Math.sin(a * 5 + f * 1.4) * 1.2;
    const k = (rr - d) / th; // 0 = 바깥 날 · 1 = 안쪽 끝
    if (k < 0 || k > 1) continue;
    const tear = hs(x, y >> 1, f) < k * 0.55; // 안쪽은 찢어져 혀가 됨
    if (tear) continue;
    B.px(x, y, k < 0.18 ? F[0] : k < 0.4 ? F[1] : k < 0.7 ? F[2] : F[3]);
  }
  for (let i = 0; i < 4; i++) { const a = (hs(i, f, 3) - 0.5) * 2.2, d = R - 9 - hs(i, f, 4) * 5; B.px(cx + Math.cos(a) * d, cy + Math.sin(a) * d, F[1]); }
  B.outline(F[4], 0.6);
}, 18);
// 마지막 베기: 궤적이 둥글게 말린 불덩이 (안에 소용돌이 결)
export const fireBall = (sc) => bake(sc, "fz_fireball", 30, 30, 6, (B, f, n, W, H) => {
  const c = W / 2, R = 11;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - c, y - c), a = Math.atan2(y - c, x - c), sw = Math.sin(a * 3 + d * 0.5 - f * 1.1);
    const edge = R + sw * 1.4;
    if (d > edge) continue;
    const k = d / edge;
    B.px(x, y, k < 0.3 ? F[0] : k < 0.55 + sw * 0.08 ? F[1] : k < 0.8 ? F[2] : F[3]);
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + f * 0.5, d = R + 1 + hs(i, f) * 3; B.px(c + Math.cos(a) * d, c + Math.sin(a) * d, F[2]); }
  B.outline(F[4], 0.7);
}, 16);
// 얼음 기둥 (벽): 모난 결정 여러 개가 한 덩이로, 안쪽은 푸르게 비친다
export const iceWall = (sc) => bake(sc, "fz_icewall", 24, 48, 1, (B, f, n, W, H) => {
  const cols = [[12, 0, 5], [6, 10, 4], [18, 8, 4], [9, 20, 3], [16, 22, 3]];
  for (const [x0, top, hw] of cols) for (let y = top; y < H; y++) {
    const u = (y - top) / Math.max(1, H - top), w = y - top < hw * 2 ? (y - top) / 2 : hw;
    for (let x = Math.round(x0 - w); x <= x0 + w; x++) {
      const s = (x - (x0 - w)) / Math.max(1, w * 2);
      B.px(x, y, s < 0.25 ? I[0] : s < 0.55 ? I[1] : s < 0.85 ? I[2] : I[3]);
    }
    u < 0.03 && B.px(x0, y, I[0]);
  }
  for (let i = 0; i < 10; i++) B.px(4 + hs(i, 1) * 16, 14 + hs(i, 2) * 30, I[0]);
  B.outline(I[4], 0.85);
});
// 얼음 파편 (기둥이 부서져 쏟아짐)
export const iceShard = (sc) => bake(sc, "fz_shard", 12, 6, 1, (B) => {
  B.tri(0, 3, 9, 1, 11, 3, I[1]); B.tri(0, 3, 9, 5, 11, 3, I[2]); B.line(2, 3, 10, 3, I[0]); B.outline(I[4], 0.8);
});
// 갑옷 가시 (가운데에서 바깥으로 솟음 — 위를 향한 그림, 돌려서 씀)
export const spike = (sc) => bake(sc, "fz_spike", 7, 12, 1, (B) => {
  B.tri(0, 11, 3, 0, 6, 11, 0x8c94a6); B.tri(0, 11, 3, 0, 3, 11, 0xd4dce8); B.px(3, 0, 0xffffff); B.outline(0x14121a, 0.9);
});
// 회오리 띠 한 장 (몸 둘레를 감는 바람 결) — 장마다 돌아간다
export const vortex = (sc) => bake(sc, "fz_vortex", 96, 72, 8, (B, f, n, W, H) => {
  const P = PAL5.wind, cx = W / 2, cy = H / 2;
  for (let k = 0; k < 4; k++) for (let t = 0; t <= 1; t += 0.008) {
    const a = k * (TAU / 4) + t * 5.2 + (f / n) * TAU, r = 10 + t * 34;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.62;
    hs(Math.round(x), Math.round(y), f) < 0.85 - t * 0.5 && B.px(x, y, t < 0.3 ? P[0] : t < 0.6 ? P[1] : P[2]);
    t < 0.5 && B.px(x, y + 1, P[2]);
  }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + (f / n) * TAU * 1.3, r = 18 + hs(i, 9) * 24; B.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.62, i % 3 ? P[2] : 0x7aa040); }
}, 20, "fz_vortex_anim");
