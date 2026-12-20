// 전설 32종 시전 연출 (품질 계획 ② 2-8): 전설마다 고유 문양을 도트로 그려 굽고, 시전 때 화면이 0.2초 어두워져 그 빛만 남는다
//   문양 = 이름 그대로의 그림 하나 (망치와 낙뢰 · 거꾸로 꽂힌 검과 불꽃 · 모래 벌레의 이빨 고리 · 모래시계 …) + 금빛 테두리 없음(도트 외곽선만)
//   14장: 0~4 가운데서 바깥으로 그려지며 가장자리가 가장 밝음 → 5~9 사선 반짝임이 한 번 지나감 → 10~13 흩어지며 위로 사라짐 (20장/초 = 0.7초)
//   쓰는 법: cast(sc, it) — it.id가 F-LG-xx인 전설 아이템. 주인공 머리 위에 문양 · 발밑에 속성 터짐 · 화면 0.2초 어둡게
import { Buf } from "./pfx.js";
import { EMB } from "./legendart.js";
import * as FXP from "./fxp.js";
import * as SKF from "./skillfx.js";

const W = 48, H = 48, C = 24, N = 14;

// ── 굽기: 문양 → 14장 띠 ──
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const toRGBA = (c) => (((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255) | 0xff000000) >>> 0;
export function frames(id) {
  const E = EMB[id];
  if (!E) return null;
  const [pal, draw] = E, base = new Buf(W, H);
  draw(base, pal);
  base.outline(pal[4] ?? 0x101010, 1);
  const hi = toRGBA(pal[0]), out = [];
  for (let f = 0; f < N; f++) {
    const B = new Buf(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = base.d[y * W + x];
      if (!(v >>> 24)) continue;
      const d = Math.hypot(x - C, y - C);
      let c = v, ty = y;
      if (f < 5) {
        const R = ((f + 1) / 5) * 35;
        if (d > R) continue;
        d > R - 3 && (c = hi); // 그려지는 가장자리가 가장 밝다
      } else if (f < 10) {
        const band = ((f - 5) / 4) * 110 - 12; // 사선 반짝임 한 번
        Math.abs(x + y - band) < 3 && (c = hi);
      } else {
        const k = (f - 9) / 5;
        if (hash(x, y) < k * 1.1) continue; // 흩어짐
        ty = y - (f - 9) * 2;
        if (ty < 0) continue;
      }
      B.d[ty * W + x] = c;
    }
    out.push(B);
  }
  return out;
}
export function ensure(sc, id) {
  const key = `lgfx_${id}`;
  if (sc.textures.exists(key)) return key;
  const F = frames(id);
  if (!F) return null;
  const c = document.createElement("canvas");
  (c.width = W * N), (c.height = H);
  const g = c.getContext("2d"), img = g.createImageData(c.width, c.height), v = new Uint32Array(img.data.buffer);
  F.forEach((B, f) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) v[y * c.width + f * W + x] = B.d[y * W + x]; });
  g.putImageData(img, 0, 0);
  sc.textures.addSpriteSheet(key, c, { frameWidth: W, frameHeight: H });
  sc.anims.exists(key) || sc.anims.create({ key, frames: sc.anims.generateFrameNumbers(key, { start: 0, end: N - 1 }), frameRate: 20, repeat: 0 });
  return key;
}
export const IDS = Object.keys(EMB);

// 시전: 화면 0.2초 어둡게(먹빛 막 위에 문양 · 터짐만 밝게 남음) · 머리 위 문양 · 발밑 속성 터짐. 같은 전설은 0.6초 안에 한 번만
export function cast(sc, it, o = {}) {
  const id = it?.id, p = sc.player;
  if (!p || !EMB[id]) return;
  const now = sc.time.now;
  sc.__lgfxT ??= {};
  if (now - (sc.__lgfxT[id] ?? -1e9) < 600) return;
  sc.__lgfxT[id] = now;
  SKF.dim(sc, o.dim ?? 0.5, 200);
  SKF.glint(sc, () => ({ x: p.cx, y: p.cy - 46 }), { pal: EMB[id][0], s: 7, d: 0.3 });
  o.burst !== !1 && o.impact?.(p.cx, p.body.y - 6);
  // 구운 문양 (pixelfx, 전설마다 한 묶음). 아직 못 받았으면 예전 문양
  if (FXP.play(sc, `lg_${id.slice(-2)}`, "cast", p.cx, p.cy - 56, { depth: 29.3, follow: () => ({ x: p.cx, y: p.cy - 56 }) })) return;
  const key = ensure(sc, id);
  const sp = sc.add.sprite(Math.round(p.cx), Math.round(p.cy - 46), key, 0).setDepth(29.3);
  sp.play(key);
  const follow = () => sp.active && sp.setPosition(Math.round(p.cx), Math.round(p.cy - 46));
  sc.events.on("postupdate", follow);
  sp.once("animationcomplete", () => (sc.events.off("postupdate", follow), sp.destroy()));
}
