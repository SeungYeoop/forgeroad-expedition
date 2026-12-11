// 채집 노드 그림 (3단계 3-1, 2026-12-11): 맵 위 광맥 · 바위 · 나무 · 섬유 풀 · 약초 · 강화석 결정 — 티어 재질 색, 다 캐면 남는 모습(depleted)
//   kit.js 화법 (부위 모양 → 6단 입체 명암 · 재질 결 → 외곽선). 발밑 = 그림 맨 아래 줄. 지형 소품과 같은 크기 감
import { board, ellR, capF, polyF, U, minus, ramp, rampGlow, mixc } from "../foes/kit.js";

const hs = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const lum = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
const lift = (c, m = 0.3) => { const l = lum(c); return l >= m ? c : mixc(c, 0xb8b0c0, Math.min(0.6, (m - l) / (1 - l) + 0.08)); };
const ROCK = 0x5a5248, MOSS = 0x5a7a3a, LEAF = 0x4a7a34;
export const NODE_SIZE = { ore: [40, 28], stone: [38, 26], wood: [44, 70], fiber: [30, 30], herb: [26, 22], gem: [34, 32], fish: [36, 10] };

const D = {
  // 광맥: 땅에 박힌 큰 바위 둘 + 금속 줄기(티어 색) + 박힌 알갱이. 다 캐면 깨진 밑동만
  ore(C, W, H, t, col, mc, wc, gone, sd) {
    const G = H - 0.5;
    const rockA = polyF([[3, G], [5, G - 12], [11, G - 21], [20, G - 25], [28, G - 20], [31, G - 10], [30, G]]);
    const rockB = polyF([[24, G], [27, G - 9], [33, G - 14], [38, G - 8], [39, G]]);
    if (gone) { C.part(polyF([[4, G], [7, G - 6], [16, G - 8], [26, G - 5], [30, G]]), ramp(ROCK), { tex: "stone", amp: 1.3, shine: 1 }); C.part(polyF([[26, G], [30, G - 4], [37, G - 3], [39, G]]), ramp(ROCK), { tex: "stone", amp: 1.3 }); return; }
    C.part(rockB, ramp(mixc(ROCK, 0x000000, 0.1)), { tex: "stone", amp: 1.3, shine: 1 });
    C.part(rockA, ramp(ROCK), { tex: "stone", amp: 1.4, shine: 1 });
    const m = t >= 7 ? rampGlow(mixc(lift(col, 0.5), 0xffffff, 0.1)) : ramp(mixc(lift(col, 0.5), 0xffffff, lum(col) < 0.45 ? 0.15 : 0), { raw: 1, hi: 0.45, sh: 0.85 });
    // 광맥 줄기 (비스듬히 두 줄)
    for (const [ax, ay, bx, by, r] of [[6, G - 6, 26, G - 20, 1.3], [12, G - 3, 30, G - 12, 1]]) C.part(capF([ax, ay], [bx, by], r), m, { tex: "metal", shine: 1, lv: 0.4 });
    for (let k = 0; k < 7; k++) {
      const x = 7 + hs(sd, k, 1) * 22, y = G - 4 - hs(sd, k, 2) * 16, r = 1.1 + hs(sd, k, 3) * 1.3;
      C.part(polyF([[x - r, y], [x - r * 0.3, y - r], [x + r, y - r * 0.5], [x + r * 0.6, y + r * 0.8]]), m, { tex: "metal", shine: 1, lv: 0.5 });
    }
    C.part(polyF([[3, G], [10, G - 3], [20, G - 2], [30, G]]), ramp(MOSS), { tex: "leaf", flat: 0.5, lv: -0.3 });
  },
  // 돌: 층이 진 바위 무더기 (티어 돌빛). 다 캐면 자갈만
  stone(C, W, H, t, col, mc, wc, gone) {
    const G = H - 0.5, c = lift(col, 0.3);
    if (gone) { for (const [x, r] of [[8, 3], [15, 2.4], [22, 3.4], [30, 2.6]]) C.part(ellR(x, G - r * 0.6, r * 1.3, r * 0.9), ramp(c), { tex: "stone", shine: 1 }); return; }
    C.part(polyF([[2, G], [4, G - 10], [12, G - 18], [22, G - 22], [31, G - 16], [36, G - 6], [37, G]]), ramp(c), { tex: "stone", amp: 1.2, shine: 1 });
    C.part(polyF([[22, G], [24, G - 8], [32, G - 12], [37, G - 4], [37, G]]), ramp(mixc(c, 0x000000, 0.12)), { tex: "stone", amp: 1.2, shine: 1 });
    for (const y of [6, 11, 15]) for (let x = 4; x < 34; x++) hs(x, y, 9) < 0.75 && C.over(x, G - y + Math.round(Math.sin(x * 0.3)), ramp(c)[2]);
    t >= 7 && [[12, G - 14], [26, G - 10]].forEach(([x, y]) => (C.over(x, y, 0xffffff), C.over(x + 1, y, 0xfff0d0)));
  },
  // 나무: 곧은 줄기(티어 나무 껍질) + 잎 뭉치 셋. 다 베면 그루터기 + 잘린 면
  wood(C, W, H, t, col, mc, wc, gone, sd) {
    const G = H - 0.5, cx = W / 2, bark = ramp(mixc(col, 0x2a1a10, 0.5)), core = ramp(mixc(lift(col, 0.5), 0xf0e0c0, 0.25), { raw: 1 });
    if (gone) {
      C.part(U(polyF([[cx - 6, G], [cx - 5, G - 9], [cx + 5, G - 9], [cx + 6, G]]), capF([cx - 6, G - 1], [cx - 10, G], 1.6), capF([cx + 6, G - 1], [cx + 10, G], 1.6)), bark, { tex: "wood", amp: 1.3, shine: 1 });
      C.part(ellR(cx, G - 9, 5.2, 1.8), core, { tex: 0, flat: 0.2, lv: 0.4 });
      for (let a = 0; a < 20; a++) C.over(cx + Math.cos(a / 3.2) * 2.6, G - 9 + Math.sin(a / 3.2) * 0.9, core[2]);
      return;
    }
    C.part(U(polyF([[cx - 4.6, G], [cx - 3, G - 44], [cx + 3, G - 44], [cx + 4.6, G]]), capF([cx - 4, G - 1], [cx - 9, G], 1.8), capF([cx + 4, G - 1], [cx + 9, G], 1.8), capF([cx + 1, G - 34], [cx + 10, G - 44], 1.2, 0.8)), bark, { tex: "wood", amp: 1.4, shine: 1 });
    const leaf = ramp(mixc(LEAF, col, 0.15));
    for (const [x, y, rx, ry] of [[cx - 8, G - 44, 11, 9], [cx + 9, G - 46, 10, 8.4], [cx, G - 57, 13, 11]]) C.part(U(ellR(x, y, rx, ry), ellR(x + rx * 0.4, y - ry * 0.5, rx * 0.6, ry * 0.6)), leaf, { tex: "leaf", amp: 1.5, shine: 1 });
    for (let k = 0; k < 18; k++) { const x = cx - 18 + hs(sd, k, 1) * 36, y = G - 66 + hs(sd, k, 2) * 26; C.over(x, y, leaf[5]); }
  },
  // 섬유 풀: 키 큰 줄기 무더기 + 끝 이삭(티어 색). 다 베면 짧은 그루만
  fiber(C, W, H, t, col, mc, wc, gone, sd) {
    const G = H - 0.5, c = lift(col, 0.45), st = ramp(mixc(c, 0x5a7a34, 0.45)), hd = ramp(mixc(c, 0xf0e0a0, 0.15));
    for (let k = 0; k < 11; k++) {
      const x = 4 + k * 2.2 + (hs(sd, k, 1) - 0.5) * 2, h = gone ? 3 + hs(sd, k, 2) * 2 : 18 + hs(sd, k, 2) * 9, lean = (k - 5) * 0.6;
      C.part(capF([x, G], [x + lean, G - h], 0.7, 0.5), st, { tex: "leaf", shine: 1 });
      gone || C.part(capF([x + lean * 0.95, G - h + 1], [x + lean * 1.1, G - h - 4], 1.2, 0.8), hd, { tex: "cloth", shine: 1 });
    }
  },
  // 약초: 낮은 덤불 + 꽃(티어 색) · 버섯 티어는 버섯 무더기. 다 뜯으면 잎 몇 장
  herb(C, W, H, t, col, mc, wc, gone, sd) {
    const G = H - 0.5, cx = W / 2, leaf = ramp(0x4e8a3a);
    if (t === 3 || t === 7) {
      for (const [x, s] of [[cx - 6, 0.9], [cx + 3, 1.2], [cx + 9, 0.7]]) {
        const y = G - 8 * s;
        C.part(capF([x, G], [x, y], 1.3 * s), ramp(0xe8dcc0), { tex: "skin" });
        gone || (C.part(minus(ellR(x, y, 4.8 * s, 3.6 * s), polyF([[x - 7, y + 0.8], [x + 7, y + 0.8], [x + 7, y + 7], [x - 7, y + 7]])), t === 7 ? rampGlow(lift(col, 0.45)) : ramp(lift(col, 0.4)), { tex: "skin", shine: 1 }));
      }
      return;
    }
    for (let k = 0; k < 9; k++) { const a = -1.2 + k * 0.3, L = gone ? 4 : 9 + hs(sd, k, 1) * 4; C.part(capF([cx, G], [cx + Math.sin(a) * L, G - Math.cos(a) * L * 0.9], 1.8, 0.8), leaf, { tex: "leaf", shine: 1 }); }
    if (gone) return;
    const fl = t >= 7 ? rampGlow(lift(col, 0.45)) : ramp(lift(col, 0.45));
    for (const [x, y] of [[cx - 5, G - 12], [cx + 4, G - 14], [cx + 8, G - 9], [cx - 8, G - 7]]) {
      for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; C.part(ellR(x + Math.cos(a) * 1.6, y + Math.sin(a) * 1.4, 1.3, 1.1), fl, { tex: 0, shine: 1 }); }
      C.part(ellR(x, y, 0.9, 0.9), ramp(0xe2b84a), { tex: 0 });
    }
  },
  // 강화석 결정: 바위 위로 솟은 결정 셋(빛남). 다 캐면 부러진 밑동
  gem(C, W, H, t, col, mc, wc, gone) {
    const G = H - 0.5, g = rampGlow(lift(col, 0.5));
    C.part(polyF([[2, G], [6, G - 8], [16, G - 10], [28, G - 8], [32, G]]), ramp(ROCK), { tex: "stone", amp: 1.3, shine: 1 });
    for (const [x, h, w, a] of [[11, 20, 3.4, -0.35], [18, 26, 4, 0.05], [25, 17, 3, 0.4]]) {
      const hh = gone ? 4 : h, ca = Math.sin(a);
      C.part(polyF([[x - w, G - 7], [x - w + ca * hh * 0.3, G - 7 - hh * 0.8], [x + ca * hh * 0.5, G - 7 - hh], [x + w + ca * hh * 0.3, G - 7 - hh * 0.8], [x + w, G - 7]]), g, { tex: "glass", shine: 1 });
    }
  },
  // 물고기 떼: 수면 위 잔물결 고리 (그림은 낮고 납작 — 수면에 얹는다)
  fish(C, W, H, t, col, mc, wc, gone) {
    if (gone) return;
    for (const [cx, rx] of [[W / 2, 15], [W / 2 - 6, 8], [W / 2 + 8, 6]]) for (let a = 0; a < 60; a++) { const x = cx + Math.cos(a / 9.5) * rx, y = 5 + Math.sin(a / 9.5) * rx * 0.22; x >= 0 && x < W && C.px(x, y, 0xd8eef0); }
    C.part(polyF([[W / 2 - 3, 4], [W / 2 + 3, 2], [W / 2 + 6, 4], [W / 2 + 3, 6]]), ramp(lift(col, 0.4)), { tex: "scale", shine: 1 });
  },
};

// fam · 티어 · 다 캤나 → Int32 그림 (−1 = 빈 칸)
export function drawNode(fam, t, col, mc, wc, gone = 0, sd = 1) {
  const [W, H] = NODE_SIZE[fam];
  const C = board(W, H, 1);
  D[fam](C, W, H, t, col, mc, wc, gone, sd);
  fam === "fish" || C.selout();
  return { W, H, d: C.d };
}
