// 스킬 · 마법 · 각인 아이콘 다듬기 (2단계 2-3): 평면 문양 → 입체 빛(왼쪽 위) · 빛 번짐 · 선택 외곽선
//   각인은 kit 화법 돌판(각인마다 모양 · 돌빛이 다르다) 위에 문양을 새겨 빛나게 한다
import { board, polyF, ellR, U, ramp, mixc } from "../foes/kit.js";

const hs = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sid = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h >>> 0; };
const colOf = (v) => ((v & 255) << 16) | (((v >> 8) & 255) << 8) | ((v >> 16) & 255);
const lum = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// B(PixelCanvas)의 문양을 다듬는다. glow = 빛 번짐 색 · energy(c) = 빛나는 칸인가
export function polishIcon(B, o = {}) {
  const W = B.w, H = B.h, src = B.buf.slice();
  const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : src[y * W + x] >>> 24);
  const solid = (x, y) => A(x, y) >= 200;
  const C = (x, y) => colOf(src[y * W + x]);
  const energy = o.energy ?? ((c) => lum(c) > 0.66);
  // 1) 입체: 빛 쪽(왼쪽 위) 가장자리는 밝게 · 반대쪽은 어둡게(푸르게)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!solid(x, y)) continue;
    const c = C(x, y), lit = !solid(x - 1, y) || !solid(x, y - 1), dark = !solid(x + 1, y) || !solid(x, y + 1);
    if (lit && !dark) B.px(x, y, mixc(c, 0xfff6dc, energy(c) ? 0.35 : 0.28));
    else if (dark && !lit) B.px(x, y, mixc(c, 0x141830, energy(c) ? 0.18 : 0.34));
  }
  // 2) 바깥: 쇠 · 나무 같은 칸 옆은 짙은 외곽선, 빛나는 칸만 닿은 곳은 빛 번짐 (두 칸)
  const ring1 = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (solid(x, y)) continue;
    let dark = -1, dl = 9, en = 0, any = 0;
    for (const [dx, dy] of N4) {
      if (!solid(x + dx, y + dy)) continue;
      any = 1;
      const c = C(x + dx, y + dy);
      energy(c) ? en++ : lum(c) < dl && ((dl = lum(c)), (dark = c));
    }
    if (!any) continue;
    if (dark >= 0 || !o.glow) B.px(x, y, mixc(mixc(dark >= 0 ? dark : C(x, y), 0x000000, 0.75), 0x0b0810, 0.5));
    else (B.px(x, y, o.glow, 150), ring1.push(y * W + x));
  }
  if (o.glow) {
    const r1 = new Set(ring1);
    for (const i of ring1) {
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of N4) { const X = x + dx, Y = y + dy, j = Y * W + X; X >= 0 && Y >= 0 && X < W && Y < H && !solid(X, Y) && !r1.has(j) && (B.buf[j] >>> 24) < 60 && (B.px(X, Y, o.glow, 55), r1.add(j)); }
    }
  }
  return B;
}

// 각인 돌판: 각인마다 모양(둥근 판 · 깨진 조각 · 선 돌 · 원반) · 돌빛(회색 · 푸른 점판암 · 사암 · 현무암)이 다르다
const STONES = [0x7a746a, 0x5e6878, 0xa08a66, 0x4a4648, 0x6e6a58];
export function drawRuneTablet(B, id, relic) {
  const h = sid(id), r = (k) => hs(h, k, 77), C = board(24, 24, 1);
  const shape = Math.floor(r(1) * 4), j = (k) => (r(k) - 0.5) * 2.2;
  const f = shape === 0 ? polyF([[6, 2.6 + j(2)], [18, 2.6 + j(3)], [20.6, 6], [20.6, 19], [17.4, 21.6], [6.6, 21.6], [3.4, 19], [3.4, 6]])
    : shape === 1 ? polyF([[4 + j(2), 5], [11, 2.4], [19.6, 4 + j(3)], [20.4, 13], [18 + j(4), 21.4], [8, 21.6], [3.4, 16]])
    : shape === 2 ? U(polyF([[6, 21.6], [5.4, 8], [8, 3.4 + j(2)], [12, 1.8], [16, 3.4 + j(3)], [18.6, 8], [18, 21.6]]))
    : ellR(12, 12, 9.4, 9.4);
  const base = relic ? 0x4a3a5a : STONES[Math.floor(r(5) * STONES.length)];
  C.part(f, ramp(base), { tex: "stone", shine: 1, flat: shape === 3 ? 0.5 : 0.75 });
  // 이끼 · 금 (돌마다)
  r(6) < 0.4 && [[5, 19], [6, 20], [4, 18], [7, 20]].forEach(([x, y]) => C.over(x, y, 0x4a6a2e));
  if (r(7) < 0.5) for (let k = 0; k < 4; k++) C.over(15 + k, 18 - k * 1.4, ramp(base)[1]);
  C.selout();
  for (let i = 0; i < 576; i++) C.d[i] >= 0 && B.px(i % 24, (i / 24) | 0, C.d[i]);
  return f;
}
// 새긴 문양: G(문양만 그린 PixelCanvas)를 돌판 B에 — 홈 그늘(오른쪽 아래) · 문양 빛 · 둘레 은은한 빛
export function carveGlyph(B, G) {
  const W = B.w, H = B.h, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (G.buf[y * W + x] >>> 24) > 100;
  const inStone = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (B.buf[y * W + x] >>> 24) > 200;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (on(x, y) || !inStone(x, y)) continue;
    let near = -1;
    for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) if (on(x + dx, y + dy)) { near = colOf(G.buf[(y + dy) * W + x + dx]); break; }
    if (near >= 0) on(x - 1, y - 1) ? B.px(x, y, mixc(colOf(B.buf[y * W + x]), 0x0a0808, 0.5)) : B.px(x, y, near, 70);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y) && inStone(x, y)) { const c = colOf(G.buf[y * W + x]); B.px(x, y, !on(x - 1, y) || !on(x, y - 1) ? mixc(c, 0xffffff, 0.35) : c); }
}
