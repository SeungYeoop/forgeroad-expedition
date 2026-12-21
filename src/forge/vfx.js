// 포지로드 마법 이펙트·마법 동작·융합 합성
// 각 마법 = 전달 방식(del) + 착탄 효과(pay). 융합 마법은 A의 전달 방식에 B의 착탄 효과를 실어 하나로 나간다.
import * as FXL from "./fxline.js";
import * as FXT from "./fxtier.js";
import * as TP from "./tierpow.js";
import * as IT from "./items.js";
import { PROJ as EPROJ } from "./interp.js";
import * as PFX from "./pfx.js";
import * as FXP from "./fxp.js";
import * as SKF from "./skillfx.js";

let Z = null; // Phaser
let ADD = 1;
export function bindVfx(zt) {
  Z = zt;
  ADD = zt.BlendModes.ADD;
}

// ── 속성 색 ─────────────────────────────────────────
// [핵, 밝음, 본색, 어둠]
export const PAL = {
  fire: [0xffffff, 0xffe27a, 0xff7a1e, 0xb0200c],
  ice: [0xffffff, 0xd8f6ff, 0x68ccff, 0x2a62c8],
  lightning: [0xffffff, 0xfffbb0, 0xffe23a, 0x8a5cff],
  wind: [0xffffff, 0xe0fff2, 0x7af0bc, 0x2a9a74],
  earth: [0xfff2d8, 0xe8c080, 0xb07a40, 0x5a3a1c],
  poison: [0xf4ffc8, 0xc0f458, 0x6cc02c, 0x5a2a7a],
  light: [0xfffbe8, 0xffe9a0, 0xffd060, 0xe0a030],
  dark: [0xf0d8ff, 0xc088ff, 0x7a2ed8, 0x1c0830],
  none: [0xffffff, 0xf0f0ff, 0xc0c8e0, 0x606880],
};
const mixc = (a, b, t = 0.5) => {
  const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
export function parts(el) {
  if (!el) return ["none"];
  const E = IT.ELEMS[el];
  if (!E) return ["none"];
  return E.kind === "pure" ? [E.base] : E.parts;
}
// 순수 속성(같은 속성 2번)은 고유 색
export const PAL_PURE = {
  whiteflame: [0xffffff, 0xf4fbff, 0xc4e2ff, 0x5a8cff],
  absolute: [0xffffff, 0xf2feff, 0xb0f6ff, 0x30a8d8],
  thunder: [0xffffff, 0xf4e8ff, 0xc09cff, 0x6a30e8],
  vacuum: [0xffffff, 0xf2f6ff, 0xc8d4ee, 0x56678c],
  petrify: [0xf6f2ea, 0xccc4b4, 0x8c867a, 0x3c3832],
  venom: [0xf4ffd0, 0xc8ff3c, 0x9a3ae0, 0x2c0a48],
  radiance: [0xffffff, 0xfffff6, 0xfff6cc, 0xffd868],
  pitch: [0xd8c0ff, 0x7040b0, 0x260a3a, 0x050008],
};
export function palOf(el) {
  if (el && PAL_PURE[el]) return PAL_PURE[el];
  const ps = parts(el);
  if (ps.length === 1) return PAL[ps[0]];
  const a = PAL[ps[0]], b = PAL[ps[1]];
  return a.map((c, i) => mixc(c, b[i], 0.5));
}
const rnd = (a, b) => a + Math.random() * (b - a);

// ── 텍스처 ───────────────────────────────────────────
export function bootVfx(sc, ht, lt) {
  const tex = sc.textures;
  const canvas = (key, w, h, draw) => {
    tex.exists(key) && tex.remove(key);
    const c = tex.createCanvas(key, w, h);
    draw(c.context, w, h);
    c.refresh();
  };
  const radial = (key, size, stops) =>
    canvas(key, size, size, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      for (const [o, a] of stops) gr.addColorStop(o, `rgba(255,255,255,${a})`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    });
  radial("vx_soft", 16, [[0, 1], [0.35, 0.8], [1, 0]]);
  radial("vx_glow", 64, [[0, 0.9], [0.25, 0.45], [0.6, 0.12], [1, 0]]);
  radial("vx_core", 8, [[0, 1], [0.6, 1], [1, 0]]);
  canvas("vx_ring", 64, 64, (g) => {
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = `rgba(255,255,255,${[0.15, 0.35, 1, 0.35][i]})`;
      g.lineWidth = [7, 4, 2, 1][i];
      g.beginPath();
      g.arc(32, 32, 28, 0, Math.PI * 2);
      g.stroke();
    }
  });
  canvas("vx_smoke", 24, 24, (g) => {
    for (let i = 0; i < 7; i++) {
      const x = 12 + rnd(-5, 5), y = 12 + rnd(-5, 5), r = rnd(4, 8);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,255,255,0.55)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 24, 24);
    }
  });
  canvas("vx_streak", 24, 3, (g) => {
    const gr = g.createLinearGradient(0, 0, 24, 0);
    gr.addColorStop(0, "rgba(255,255,255,0)");
    gr.addColorStop(0.7, "rgba(255,255,255,0.9)");
    gr.addColorStop(1, "rgba(255,255,255,1)");
    g.fillStyle = gr;
    g.fillRect(0, 1, 24, 1);
    g.fillStyle = "rgba(255,255,255,0.3)";
    g.fillRect(4, 0, 20, 3);
  });
  const px = (key, w, h, f) => {
    const b = new ht(w, h);
    f(b);
    lt(sc, key, b);
  };
  const Wc = 0xffffff, L = 0xd8d8d8, M = 0xa8a8a8, D = 0x707070;
  px("vx_px", 2, 2, (b) => b.rect(0, 0, 2, 2, Wc));
  // 입자 모양 (밝기 세 단계 · 색은 쓸 때 입힌다)
  const pat = (key, rows) => px(key, rows[0].length, rows.length, (b) => rows.forEach((r, y) => [...r].forEach((c, x) => c !== "." && b.rect(x, y, 1, 1, c === "a" ? Wc : c === "b" ? 0xc4c4c4 : 0x828282))));
  pat("vxp_flame", ["..a..", ".ab..", ".aab.", "baaab", "caabc", ".cbc."]);
  pat("vxp_puff", ["..aab..", ".aaabb.", "aaabbbc", "aabbbcc", "bbbbccc", ".bbccc.", "..ccc.."]);
  pat("vxp_star", ["..b..", "..a..", "baaab", "..a..", "..b.."]);
  pat("vxp_bub", [".bbb.", "ba..c", "b...c", "b...c", ".ccc."]);
  pat("vxp_leaf", [".aab.", "aabbc", ".bcc."]);
  pat("vxp_rock", [".aab", "aabb", "abbc", ".bcc"]);
  pat("vxp_shard", ["..a..", ".aab.", "aabbc", ".bcc."]);
  pat("vxp_drop", [".a.", "aab", "abc", ".c."]);
  px("vx_star", 9, 9, (b) => {
    b.line(4, 0, 4, 8, L);
    b.line(0, 4, 8, 4, L);
    b.rect(3, 3, 3, 3, Wc);
    b.px(2, 2, M); b.px(6, 6, M); b.px(6, 2, M); b.px(2, 6, M);
  });
  px("vx_shard", 9, 4, (b) => b.poly([[0, 2], [3, 0], [9, 2], [3, 4]], L) || b.line(1, 2, 8, 2, Wc));
  px("vx_leaf", 7, 4, (b) => (b.ellipse(3, 2, 3, 1.6, L), b.line(0, 2, 6, 2, M)));
  px("vx_rock", 5, 5, (b) => (b.poly([[0, 2], [2, 0], [5, 1], [4, 5], [1, 5]], M), b.px(2, 1, L), b.px(3, 2, L)));
  px("vx_drop", 3, 4, (b) => (b.rect(1, 0, 1, 1, L), b.rect(0, 1, 3, 3, L), b.px(1, 2, Wc)));
  px("vx_bubble", 7, 7, (b) => (b.ring(3, 3, 3, 1, L), b.px(2, 2, Wc)));
  // 투사체 몸체 (회색조, 속성색으로 물들임)
  px("vp_ball", 14, 14, (b) => (b.circle(7, 7, 6.5, M), b.circle(6, 6, 4.5, L), b.circle(5, 5, 2.5, Wc)));
  px("vp_flame", 20, 14, (b) => {
    b.poly([[0, 7], [8, 1], [16, 3], [20, 7], [16, 11], [8, 13]], D);
    b.poly([[4, 7], [10, 3], [16, 4], [19, 7], [16, 10], [10, 11]], M);
    b.ellipse(14, 7, 4, 3, L);
    b.ellipse(15, 7, 2, 1.5, Wc);
  });
  px("vp_spear", 26, 7, (b) => {
    b.poly([[0, 3], [16, 1], [26, 3], [16, 5]], M);
    b.poly([[4, 3], [17, 2], [25, 3], [17, 4]], L);
    b.line(6, 3, 25, 3, Wc);
    b.poly([[2, 0], [7, 3], [2, 6]], D);
  });
  px("vp_needle", 12, 3, (b) => (b.line(0, 1, 11, 1, L), b.px(11, 1, Wc), b.line(0, 0, 3, 0, M), b.line(0, 2, 3, 2, M)));
  px("vp_crescent", 16, 22, (b) => {
    for (let a = -1.3; a <= 1.3; a += 0.02) {
      const r = 10, x = 4 + Math.cos(a) * r, y = 11 + Math.sin(a) * r;
      const th = 3.2 * Math.cos(a * 1.1);
      b.circle(x, y, Math.max(0.5, th), a > -0.9 && a < 0.9 ? L : M);
    }
    for (let a = -0.9; a <= 0.9; a += 0.02) b.px(4 + Math.cos(a) * 11.5, 11 + Math.sin(a) * 11.5, Wc);
  });
  px("vp_boulder", 18, 18, (b) => {
    b.poly([[2, 8], [6, 2], [13, 1], [17, 7], [16, 14], [9, 17], [3, 14]], D);
    b.poly([[4, 8], [7, 3], [13, 3], [15, 8], [11, 12], [5, 12]], M);
    b.line(7, 6, 11, 9, D);
    b.px(8, 4, L); b.px(9, 4, L);
  });
  px("vp_orb", 18, 18, (b) => {
    b.ring(9, 9, 8, 1.5, M);
    b.circle(9, 9, 5.5, L);
    b.circle(8, 8, 3, Wc);
  });
  // 얼음벽, 손, 마법진, 먹구름
  px("vt_icewall", 22, 60, (b) => {
    b.poly([[2, 60], [4, 14], [11, 0], [18, 12], [20, 60]], M);
    b.poly([[6, 60], [7, 18], [11, 6], [15, 18], [16, 60]], L);
    b.line(11, 8, 11, 58, Wc);
    b.poly([[0, 60], [2, 40], [6, 60]], L);
    b.poly([[16, 60], [20, 44], [22, 60]], L);
  });
  // 대지의 손 (② 2-6 다시 그림): 땅에서 솟아 움켜쥐는 바위 손 — 마디 셋 손가락 넷이 안으로 굽고, 엄지가 옆에서 감싼다.
  //   회색조 5단(물들임용) + 짙은 외곽선 · 손등 금 · 손목 둘레 부서진 돌. 30×38, 아래가 땅
  canvas("vt_hand", 30, 38, (g, w, h) => {
    const G = new Uint8Array(w * h), put = (x, y, v) => { x = Math.round(x), y = Math.round(y); x >= 0 && y >= 0 && x < w && y < h && (G[y * w + x] = v); };
    const disc = (cx, cy, r, v) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) (x - cx) ** 2 + (y - cy) ** 2 <= r * r && put(x, y, v); };
    const seg = (x0, y0, x1, y1, r0, r1, v) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let k = 0; k <= n; k++) { const t = k / n; disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, v); } };
    // 손목 · 손바닥 (왼쪽은 그늘)
    for (let y = 18; y < h; y++) { const hw = 7.5 + (y - 18) * 0.12; for (let x = Math.round(15 - hw); x <= 15 + hw; x++) put(x, y, x < 15 - hw + 3 ? 2 : 3); }
    // 손가락 넷: 밑마디 → 가운데 마디 → 끝(발톱), 가운데로 굽음
    const F = [[8.5, 3.5, 2.1], [12.5, 0.5, 2.3], [16.8, 0.8, 2.3], [21, 4, 2]];
    F.forEach(([bx, ty, r], i) => {
      const k = (15 - bx) / 7, mx = bx + k * 1.2, my = 10 + Math.abs(i - 1.5) * 1.2, tx = bx + k * 4.2;
      seg(bx, 19, mx, my, r, r * 0.95, i ? 3 : 2);
      seg(mx, my, tx, ty + 2, r * 0.95, r * 0.7, i === 3 ? 2 : 3);
      seg(tx, ty + 2, tx + k * 1.6, ty, r * 0.6, 0.4, 4);
      put(mx - 1, my, 4), put(mx, my - 1, 4); // 마디 빛
      put(bx - 1, 20, 1), put(bx, 20, 1); // 밑마디 홈
    });
    // 엄지: 오른쪽 손바닥에서 나와 안으로
    seg(23, 25, 27.5, 18, 2.4, 2, 3);
    seg(27.5, 18, 25.5, 12, 2, 1.2, 3);
    seg(25.5, 12, 23.8, 10.5, 1, 0.4, 4);
    put(27, 18, 4);
    // 손등 금 · 손바닥 빛
    for (const [x, y] of [[13, 24], [14, 25], [14, 26], [15, 27], [17, 23], [18, 24], [11, 30], [12, 31], [19, 31], [20, 32]]) put(x, y, 1);
    for (let x = 11; x <= 19; x++) G[21 * w + x] && put(x, 21, 4);
    // 부서진 돌 (손목 둘레)
    for (const [x, y, r] of [[4, 36, 2.2], [8, 37, 1.6], [24, 36, 2.4], [27, 37, 1.4], [2, 37, 1], [20, 37.5, 1.2]]) disc(x, y, r, 2), put(x - 1, y - 1, 3);
    const C = [0, 0x5a5a5a, 0x7c7c7c, 0xa8a8a8, 0xdcdcdc], O = 0x2e2e2e, img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = G[y * w + x], col;
      if (v) col = C[v];
      else if ((x > 0 && G[y * w + x - 1]) || (x < w - 1 && G[y * w + x + 1]) || (y > 0 && G[(y - 1) * w + x]) || (y < h - 1 && G[(y + 1) * w + x])) col = O;
      else continue;
      const q = (y * w + x) * 4;
      (img.data[q] = col >> 16), (img.data[q + 1] = (col >> 8) & 255), (img.data[q + 2] = col & 255), (img.data[q + 3] = 255);
    }
    g.putImageData(img, 0, 0);
  });
  px("vt_sigil", 40, 40, (b) => {
    b.ring(20, 20, 19, 1.4, L);
    b.ring(20, 20, 14, 1, M);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.line(20 + Math.cos(a) * 14, 20 + Math.sin(a) * 14, 20 + Math.cos(a + 2.1) * 14, 20 + Math.sin(a + 2.1) * 14, L);
      b.rect(20 + Math.cos(a) * 17 - 1, 20 + Math.sin(a) * 17 - 1, 3, 3, Wc);
    }
  });
  px("vt_cloud", 64, 22, (b) => {
    for (const [x, y, r] of [[12, 13, 9], [24, 9, 10], [38, 8, 11], [50, 12, 9], [32, 15, 10], [18, 16, 7], [46, 17, 7]]) b.circle(x, y, r, D);
    for (const [x, y, r] of [[24, 7, 6], [38, 6, 7]]) b.circle(x, y, r, M);
  });
  // 소환수·수정·묘비 (융합 마법 전용)
  px("vt_skel", 12, 18, (b) => {
    b.circle(6, 3.5, 3.2, L); b.px(5, 3, D); b.px(7, 3, D); b.rect(5, 5, 3, 1, M);
    b.rect(5, 7, 2, 6, L); b.line(3, 8, 9, 8, M); b.line(3, 10, 9, 10, M); b.line(3, 12, 9, 12, M);
    b.line(2, 8, 1, 13, L); b.line(10, 8, 11, 13, L); b.line(5, 13, 4, 17, L); b.line(7, 13, 8, 17, L);
    b.line(11, 4, 11, 13, Wc); b.px(11, 3, Wc);
  });
  px("vt_wraith", 14, 18, (b) => {
    b.circle(7, 6, 5.5, L); b.poly([[1.5, 6], [12.5, 6], [12, 15], [10, 13], [8, 17], [6, 13], [4, 16], [2, 13]], M);
    b.circle(7, 6, 4, Wc); b.rect(4, 5, 2, 2, D); b.rect(8, 5, 2, 2, D); b.rect(6, 9, 2, 1, D);
  });
  px("vt_crystal", 12, 26, (b) => {
    b.poly([[6, 0], [11, 8], [10, 26], [2, 26], [1, 8]], M);
    b.poly([[6, 2], [9, 9], [8, 25], [6, 25]], L); b.line(6, 2, 6, 25, Wc); b.line(3, 9, 3, 24, L);
  });
  px("vt_tomb", 14, 18, (b) => {
    b.poly([[1, 18], [1, 5], [3, 2], [7, 0], [11, 2], [13, 5], [13, 18]], M);
    b.poly([[3, 17], [3, 6], [7, 2], [11, 6], [11, 17]], L); b.rect(6, 5, 2, 8, D); b.rect(4, 7, 6, 2, D);
  });
  px("vt_sun", 24, 24, (b) => {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.line(12 + Math.cos(a) * 8, 12 + Math.sin(a) * 8, 12 + Math.cos(a) * 11.5, 12 + Math.sin(a) * 11.5, i % 2 ? M : L); }
    b.circle(12, 12, 7.5, M); b.circle(12, 12, 6, L); b.circle(11, 11, 3.5, Wc);
  });
}

// ── 입자 발생기 (씬마다 재사용) ─────────────────────
// 도트 입자 (품질 계획 ② 2-6): 흐린 빛 덩이(vx_soft · vx_glow)와 빛 더하기를 버리고 2칸 네모(vx_px)를 보통 섞기로.
//   크기는 0.5~1.5배(1~3칸), 색은 속성 단계를 따라 어두워지며 사라짐. 안개는 반투명 원 대신 떠도는 작은 알갱이
const PXK = "vx_px";
const EM_CFG = {
  flame: (c) => ({ key: "vxp_flame", speed: { min: 15, max: 70 }, gravityY: -170, lifespan: { min: 220, max: 480 }, scale: { start: 1, end: 0.3 }, color: [c[0], c[1], c[2], c[3]], colorEase: "quad.out" }),
  ember: (c) => ({ key: PXK, speed: { min: 40, max: 170 }, gravityY: -60, lifespan: { min: 400, max: 900 }, scale: 0.5, color: [c[1], c[2], c[3]] }),
  spark: (c) => ({ key: PXK, speed: { min: 90, max: 280 }, lifespan: { min: 120, max: 300 }, scale: { start: 1, end: 0.5 }, color: [c[0], c[1], c[2]] }),
  smoke: (c) => ({ key: "vxp_puff", speed: { min: 8, max: 34 }, gravityY: -26, lifespan: { min: 500, max: 900 }, scale: { start: 0.6, end: 1.2 }, alpha: { start: 0.85, end: 0 }, color: [mixc(c[3], 0x302a26, 0.5), 0x24201e] }),
  mist: (c) => ({ key: PXK, speed: { min: 6, max: 30 }, lifespan: { min: 400, max: 800 }, scale: 0.5, alpha: { start: 1, end: 0 }, color: [c[1], c[2], c[3]] }),
  shard: (c) => ({ key: "vxp_shard", speed: { min: 90, max: 240 }, gravityY: 560, lifespan: { min: 400, max: 800 }, scale: { start: 0.9, end: 0.5 }, rotate: { min: 0, max: 360 }, color: [c[0], c[1], c[2]] }),
  leaf: (c) => ({ key: "vxp_leaf", speed: { min: 50, max: 180 }, gravityY: 40, lifespan: { min: 500, max: 1000 }, scale: { start: 0.9, end: 0.6 }, rotate: { min: 0, max: 360 }, color: [c[1], c[2], c[3]] }),
  rock: (c) => ({ key: "vxp_rock", speed: { min: 90, max: 240 }, gravityY: 760, lifespan: { min: 500, max: 900 }, scale: { start: 1, end: 0.6 }, color: [c[1], c[2], c[3]] }),
  // 피: 속성 색과 상관없이 검붉은 방울 (팔치온 · 카타르 · 출혈 특수)
  blood: () => ({ key: "vxp_drop", speed: { min: 50, max: 170 }, gravityY: 620, lifespan: { min: 300, max: 650 }, scale: { start: 0.8, end: 0.4 }, color: [0xd8303a, 0xa01822, 0x5a0a12] }),
  drop: (c) => ({ key: "vxp_drop", speed: { min: 40, max: 160 }, gravityY: 560, lifespan: { min: 350, max: 700 }, scale: { start: 0.8, end: 0.4 }, color: [c[1], c[2], c[3]] }),
  bubble: (c) => ({ key: "vxp_bub", speedY: { min: -50, max: -16 }, speedX: { min: -12, max: 12 }, lifespan: { min: 400, max: 800 }, scale: { start: 0.5, end: 1 }, color: [c[1], c[2]] }),
  star: (c) => ({ key: "vxp_star", speed: { min: 20, max: 120 }, lifespan: { min: 300, max: 650 }, scale: { start: 1, end: 0.3 }, color: [c[0], c[1], c[2]] }),
  wisp: (c) => ({ key: PXK, speed: { min: 8, max: 40 }, gravityY: -30, lifespan: { min: 400, max: 800 }, scale: 0.5, color: [c[2], c[3]] }),
  dark: (c) => ({ key: "vxp_puff", speed: { min: 6, max: 28 }, gravityY: -14, lifespan: { min: 500, max: 900 }, scale: { start: 0.8, end: 0.2 }, color: [c[3], 0x0c0612] }),
  streak: (c) => ({ key: PXK, speed: { min: 140, max: 300 }, lifespan: { min: 160, max: 320 }, scaleX: { start: 4, end: 1 }, scaleY: 0.5, color: [c[0], c[1], c[2]], rotate: { onEmit: (p) => (Math.atan2(p.velocityY, p.velocityX) * 180) / Math.PI, onUpdate: (p) => (Math.atan2(p.velocityY, p.velocityX) * 180) / Math.PI } }),
  glowp: (c) => ({ key: PXK, speed: { min: 10, max: 40 }, lifespan: 260, scale: 1, color: [c[1], c[2], c[3]] }),
};
function em(sc, type, el) {
  const V = sc.frv ?? (sc.frv = { ems: new Map(), ps: [], items: [] });
  const k = `${type}:${el ?? "none"}`;
  let e = V.ems.get(k);
  if (!e || !e.active) {
    const cfg = (EM_CFG[type] ?? EM_CFG.mist)(palOf(el)); // 모르는 종류는 안개로 (없는 이름 하나로 게임이 멈추지 않게)
    const key = cfg.key;
    delete cfg.key;
    e = sc.add.particles(0, 0, key, { ...cfg, emitting: !1, maxParticles: 160 }).setDepth(type === "smoke" || type === "dark" ? 27 : 29);
    V.ems.set(k, e);
  }
  return e;
}
export function puff(sc, type, el, x, y, n = 8) {
  em(sc, type, el).emitParticleAt(x, y, n);
}
// 속성별 흔적 입자
export function trailEl(sc, el, x, y) {
  for (const p of parts(el)) {
    switch (p) {
      case "fire": puff(sc, "flame", el, x, y, 2); Math.random() < 0.3 && puff(sc, "ember", el, x, y, 1); Math.random() < 0.15 && puff(sc, "smoke", el, x, y, 1); break;
      case "ice": puff(sc, "mist", el, x, y, 1); Math.random() < 0.4 && puff(sc, "star", el, x, y, 1); break;
      case "lightning": puff(sc, "spark", el, x + rnd(-4, 4), y + rnd(-4, 4), 2); break;
      case "wind": Math.random() < 0.5 && puff(sc, "leaf", el, x, y, 1); puff(sc, "mist", el, x, y, 1); break;
      case "earth": puff(sc, "smoke", el, x, y, 1); Math.random() < 0.3 && puff(sc, "rock", el, x, y, 1); break;
      case "poison": Math.random() < 0.5 && puff(sc, "drop", el, x, y, 1); puff(sc, "mist", el, x, y, 1); Math.random() < 0.3 && puff(sc, "bubble", el, x, y, 1); break;
      case "light": puff(sc, "star", el, x, y, 1); puff(sc, "mist", el, x, y, 1); break;
      case "dark": puff(sc, "dark", el, x, y, 1); puff(sc, "wisp", el, x, y, 1); break;
      default: puff(sc, "mist", el, x, y, 1);
    }
  }
}
// 속성별 착탄 폭발 (② 2-6): 도트로 구운 속성 터짐(pfx.js) 하나 + 속성 알갱이 조금. 옛 흐린 빛 · 별 · 고리는 뺌
export const pfxEl = (el) => { const p = parts(el)[0]; return PFX.PAL5[p] ? p : "arcane"; };
const sizeOf = (s) => (s < 0.7 ? 0 : s < 1.6 ? 1 : 2);
// 5단계 색: 기본 속성은 pfx.js 색, 섞인 · 순수 속성은 옛 4색 + 가장 어두움
export function pal5(el) {
  const ps = parts(el);
  if (ps.length === 1 && !PAL_PURE[el] && PFX.PAL5[ps[0]]) return PFX.PAL5[ps[0]];
  const c = palOf(el);
  return [c[0], c[1], c[2], c[3], mixc(c[3], 0x000000, 0.55)];
}
// 큰 마법 배율 (12/13 사용자: "대유성이 주먹만 하다"): 도트 그림은 크기 3단계뿐이라 그보다 크면 정수 배로 키운다 (도트 결 유지)
export const bigMul = (want, max) => Math.max(1, Math.round(want / max));
export function impact(sc, el, x, y, s = 1) {
  // ② 2-7: 두 속성이 섞인 속성(증기 · 용암 · 공허 …)은 전용 터짐 28종 (pfx.js MIX) — 두 터짐을 겹치지 않고 섞인 색 + 그 조합만의 덧그림
  const burst = (bx, by, sz) => (PFX.MIX[el] ? PFX.playMix(sc, el, sz, bx, by) : PFX.play(sc, pfxEl(el), "burst", sz, bx, by));
  const pk = PFX.MIX[el] ? `mx_${el}` : pfxEl(el);
  const fine = FXP.ready(pk), top = PFX.MIX[el] ? 44 : 66, want = 24 * s * FXT.size(); // 티어만큼 큰 그림
  if (fine) {
    const i = FXP.near(FXP.BURSTS.slice(0, PFX.MIX[el] ? 4 : 5), want), k = bigMul(want, top * 1.15);
    burst(x, y, i)?.setScale(k);
    // 큰 터짐: 둘레에 잔폭발이 잇달아
    if (want > 40) for (let j = 0; j < 4; j++) { const a = rnd(0, 6.28), d = rnd(0.5, 0.95) * want; sc.time.delayedCall(60 + j * 55, () => FXT.run(0, () => burst(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, want > 90 ? 2 : 1))); } // 잔폭발에는 빛을 얹지 않는다
  }
  const f = fine ? 1 : bigMul(34 * s, 28), b0 = fine ? null : burst(x, y, sizeOf(s));
  if (f > 1) {
    b0?.setScale(f);
    // 큰 터짐: 둘레에 잔폭발이 잇달아 (가운데 한 장만 크면 밋밋하다)
    const R = 34 * s;
    const sub = f >= 3 ? 2 : 1, subK = f >= 4 ? 2 : 1;
    for (let i = 0; i < f * 2; i++) {
      const a = rnd(0, 6.28), d = rnd(0.3, 0.75) * R;
      sc.time.delayedCall(50 + i * 45, () => burst(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, sub)?.setScale(subK));
    }
  }
  const n = Math.max(2, Math.round(5 * s));
  for (const p of parts(el)) {
    switch (p) {
      case "fire": puff(sc, "flame", el, x, y, n); puff(sc, "ember", el, x, y, Math.ceil(n / 2)); puff(sc, "smoke", el, x, y - 6, Math.ceil(n / 3)); break;
      case "ice": puff(sc, "shard", el, x, y, n); break;
      case "lightning": puff(sc, "spark", el, x, y, n); for (let i = 0; i < 2; i++) { const a = rnd(0, 6.28), r = rnd(14, 30) * s; bolt(sc, x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, palOf(el), 1, 140, !1); } break;
      case "wind": puff(sc, "streak", el, x, y, n); puff(sc, "leaf", el, x, y, Math.ceil(n / 2)); break;
      case "earth": puff(sc, "rock", el, x, y, n); puff(sc, "smoke", el, x, y, Math.ceil(n / 3)); break;
      case "poison": puff(sc, "drop", el, x, y, n); puff(sc, "bubble", el, x, y, Math.ceil(n / 2)); break;
      case "light": puff(sc, "star", el, x, y, n); break;
      case "dark": puff(sc, "dark", el, x, y, n); break;
      default: puff(sc, "spark", el, x, y, n);
    }
  }
}

// ── 그래픽 도우미 ───────────────────────────────────
export function track(sc, o, life = 3) {
  (sc.frv ?? (sc.frv = { ems: new Map(), ps: [], items: [] })).items.push({ o, life });
  return o;
}
// ── 도트 그리기 도우미 (② 2-6) ── 모두 skillfx.js 그리기 판에 보통 섞기로. 옛 vx_glow · vx_ring · 빛 더하기 그래픽은 뺌
const dk = (c, k = 0.5) => mixc(c, 0x000000, k);
// 반짝: 네 갈래 별 (손 · 착탄)
export function flash(sc, x, y, r, col, dur = 220) {
  if (FXP.play(sc, "core", `spark${FXP.near([10, 18, 34, 60], r)}`, x, y, { tint: col })) return;
  SKF.glint(sc, { x, y }, { pal: [0xffffff, col, col, dk(col)], s: Math.max(2, Math.min(10, Math.round(r * 0.35))), d: Math.min(0.3, dur / 1000) });
}
// 고리: 끊긴 짧은 획 16개가 퍼짐 (굵기 2 → 1, 마지막엔 어두운 색)
export function ring(sc, x, y, r, col, dur = 340, w = 1) {
  if (r < 130 && FXP.play(sc, "core", `ring${FXP.near(FXP.RINGS, r)}`, x, y, { tint: col, rate: Math.max(0.7, Math.min(1.6, 340 / dur)) })) return;
  SKF.add(sc, dur / 1000, (S, u) => {
    const rr = r * (0.15 + 0.85 * (1 - (1 - u) ** 3)), th = u < 0.5 ? 2 : 1, n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, a2 = a + 0.26;
      S.front.lineStyle(th, u > 0.65 ? dk(col) : col, 1).lineBetween(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr), Math.round(x + Math.cos(a2) * rr), Math.round(y + Math.sin(a2) * rr));
    }
  });
}
// 번개: 0.05초마다 새로 꺾이는 두 겹 선(어두운 바깥 · 밝은 심) + 가지. 끝으로 갈수록 가늘어짐
export function bolt(sc, x0, y0, x1, y1, c, w = 3, dur = 200, branch = !0) {
  let pts = null, br = [], k = -1;
  const mk = () => {
    const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 12));
    pts = [[x0, y0]];
    for (let i = 1; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + rnd(-7, 7), y0 + (y1 - y0) * t + rnd(-7, 7)]); }
    pts.push([x1, y1]);
    br = branch ? pts.slice(1, -1).filter(() => Math.random() < 0.35).map(([bx, by]) => { const a = rnd(0, 6.28), l = rnd(8, 18); return [bx, by, bx + Math.cos(a) * l, by + Math.sin(a) * l]; }) : [];
  };
  SKF.add(sc, dur / 1000, (S, u, t) => {
    const kk = Math.floor(t / 0.05);
    kk !== k && ((k = kk), mk());
    const g = S.front, ww = Math.max(1, Math.round(w * (1 - u * 0.7)));
    const line = (lw, col) => { g.lineStyle(lw, col, 1).beginPath().moveTo(pts[0][0], pts[0][1]); for (const q of pts) g.lineTo(Math.round(q[0]), Math.round(q[1])); g.strokePath(); };
    for (const [gw, a] of [[ww + 11, 0.1], [ww + 6, 0.2]]) { S.glow.lineStyle(gw, c[2], a * (1 - u)).beginPath().moveTo(pts[0][0], pts[0][1]); for (const q of pts) S.glow.lineTo(q[0], q[1]); S.glow.strokePath(); }
    line(ww + 2, c[3] ?? c[2]);
    line(ww, c[2]);
    u < 0.6 && line(1, c[0]);
    for (const [a, b2, c2, d] of br) g.lineStyle(1, c[1], 1).lineBetween(Math.round(a), Math.round(b2), Math.round(c2), Math.round(d));
  });
}
// 색 묶음이 어느 속성인지 (본색이 가장 가까운 것)
const dist3 = (a, b) => Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
export const elOfPal = (c) => PFX.ELS.filter((e) => e !== "phys").reduce((b, e) => (dist3(PFX.PAL5[e][2], c[2]) < dist3(PFX.PAL5[b][2], c[2]) ? e : b), "arcane");
// 곧은 빛줄기 (베기 줄과 같은 결)
export function beam(sc, x0, y0, x1, y1, c, w = 8, dur = 300) {
  SKF.cut(sc, x0, y0, x1, y1, { pal: [c[0], c[1], c[2], c[3] ?? c[2], dk(c[3] ?? c[2])], w: Math.max(2, w * 0.6), d: dur / 1000, reveal: 0.08 });
}
// 기둥: 띠 네 겹 세로 기둥, 옆이 1칸씩 들쭉날쭉 · 위는 한 줄 걸러 비어 흩어짐 · 가늘어지며 사라짐 + 발밑 고리
export function pillar(sc, x, y, c, w = 14, dur = 420, h = 320) {
  // 빛기둥 (② 2-6 다듬음): 위로 갈수록 가늘고 성기게 · 가장자리 3칸마다 들쭉날쭉 · 흰 심은 처음 0.35에만 1칸 (밝은 중심 15% 이하)
  const P5 = [c[0], c[1], c[2], c[3] ?? c[2]], seed = rnd(0, 99), pe = elOfPal(c);
  if (pe === "fire" && w >= 10 && h > 110 && FXP.play(sc, "fire", "pillar", x, y, { depth: 29 })) return;
  FXP.need(sc, pe) && FXP.play(sc, pe, `burst${w > 12 ? 2 : 1}`, x, y - 6);
  SKF.add(sc, dur / 1000, (S, u) => {
    // 가늘어짐: 처음 0.15에 다 서고 그 뒤 빨리 가늘어진다 (0.35초 뒤엔 덮는 넓이 절반 아래 — ② 합격 기준)
    const k = u < 0.15 ? u / 0.15 : 1 - ((u - 0.15) / 0.85) ** 0.6, g = S.front, fr = Math.floor(u * 24);
    const fade = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
    if (FXL.ray(g, x, y, x, y - h, "beam", [...P5, dk(P5[3], 0.4)], Math.max(2, w * 1.7 * k), Math.max(1, w * 0.6 * k), fade)) {
      FXL.ray(S.glow, x, y, x, y - h * 0.8, "haze", P5[2], w * 3.4 * k, w * 1.4 * k, 0.5 * fade);
      for (let i = 0; i < 6; i++) { const q = (u * 1.6 + i * 0.167) % 1, sx = Math.sin(i * 7.3 + seed) * w * (0.5 + q * 0.5), yy = y - q * h * 0.6; FXL.ray(g, x + sx, yy, x + sx, yy - 9 * (1 - q) - 3, "dash", P5[1], 3, 3, fade); }
      return;
    }
    // 둘레 빛 두 겹 · 기둥을 감아 오르는 빛줄기 둘 · 오르는 알갱이
    for (const [m, a] of [[2.9, 0.07], [1.9, 0.12]]) for (let i = 0; i < 4; i++) S.glow.fillStyle(P5[2], a * (1 - i * 0.22)).fillRect(Math.round(x - (w * m * k) / 2), Math.round(y - ((i + 1) * h) / 4), Math.max(1, Math.round(w * m * k)), Math.ceil(h / 4));
    for (const ph of [0, Math.PI]) for (let yy = 0; yy < h * 0.8; yy += 2) { const a = yy * 0.09 - u * 14 + ph; Math.cos(a) > 0 && g.fillStyle(P5[yy % 4 ? 1 : 2], 1).fillRect(Math.round(x + Math.sin(a) * w * 0.85 * k), Math.round(y - yy), 2, 2); }
    for (let i = 0; i < 9; i++) { const q = (u * 1.6 + i * 0.113) % 1, sx = Math.sin(i * 7.3 + seed) * w * (0.5 + q * 0.5); g.fillStyle(q < 0.5 ? P5[0] : P5[2], 1).fillRect(Math.round(x + sx), Math.round(y - q * h * 0.7), 1, q < 0.6 ? 3 : 1); }
    [[P5[3], 1], [P5[2], 0.62], [P5[1], 0.3], [P5[0], 0.07]].forEach(([col, f], bi) => {
      if (bi === 3 && u > 0.35) return;
      for (let yy = 0; yy < h; yy += 3) {
        const up = yy / h, ww = Math.max(bi === 3 ? 1 : 0, w * f * k * (1 - up * 0.55));
        if (ww < 0.8) continue;
        if (up > 0.45 && Math.sin(yy * 0.37 + seed + fr) > 1.4 - up * 1.6) continue; // 위쪽은 성기게
        const j = bi === 0 ? Math.round(Math.sin(yy * 1.7 + fr * 2.1 + seed) * 1.2) : 0;
        g.fillStyle(col, 1).fillRect(Math.round(x - ww / 2) + j, Math.round(y - yy - 3), Math.max(1, Math.round(ww)), 3);
      }
    });
  });
  SKF.shock(sc, x, y, w * 2.6, { pal: [c[0], c[1], c[2], c[3] ?? c[2]], d: dur / 1000 });
}
// 빛살: 짧은 선이 바깥으로 뻗었다 사라짐
export function rays(sc, x, y, r, col, n = 8) {
  const o = rnd(0, 1);
  SKF.add(sc, 0.32, (S, u) => {
    for (let i = 0; i < n; i++) {
      const a = o + (i / n) * Math.PI * 2, l = r * (i % 2 ? 0.6 : 1), r0 = l * (0.2 + 0.6 * u), r1 = l * (0.4 + 0.6 * u) * (1 - u * 0.3);
      S.front.lineStyle(1, u > 0.6 ? dk(col) : col, 1).lineBetween(Math.round(x + Math.cos(a) * r0), Math.round(y + Math.sin(a) * r0), Math.round(x + Math.cos(a) * r1), Math.round(y + Math.sin(a) * r1));
    }
  });
}
// 소용돌이: 세 갈래 점선 나선이 돌며 퍼짐
export function spiral(sc, x, y, r, col) {
  if (FXP.play(sc, "wind", `burst${FXP.near(FXP.BURSTS.slice(0, 4), r * 0.9)}`, x, y, { tint: col })) return;
  SKF.add(sc, 0.42, (S, u) => {
    for (let k = 0; k < 3; k++)
      for (let i = 2; i <= 16; i++) {
        const v = i / 16, a = k * 2.09 + v * 4 + u * 6, rr = r * v * (0.5 + u);
        (i + k) % 2 && S.front.fillStyle(v > 0.6 ? col : dk(col, 0.3), 1).fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.6), 1, 1);
      }
  });
}
// 빨아들임: 바깥에서 모여드는 획 → 속성 터짐
export function implodeFx(sc, x, y, r, el) {
  const P = pal5(el);
  SKF.converge(sc, () => ({ x, y }), { pal: P, d: 0.26, n: 12, r: r / 32 });
  sc.time.delayedCall(240, () => (PFX.play(sc, pfxEl(el), "burst", r > 40 ? 1 : 0, x, y), ring(sc, x, y, r * 1.1, P[2], 300)));
}

// ── 투사체 ───────────────────────────────────────────
// o: {spr, x, y, ang, speed, life, r, pierce, homing, grav, scale, el, spin, glow, onHit(t,x,y), onEnd(x,y), noTerrain}
const ROLL = new Set(["vp_boulder"]), BALL = new Set(["vp_orb"]);
function projSpr(sc, el, o, sz) {
  const sc2 = o.scale ?? 1;
  if (FXP.need(sc, el)) {
    const i = sc2 >= 2.8 ? 3 : sc2 >= 1.7 ? 2 : sc2 >= 1 ? 1 : 0, k = bigMul(sc2, 4);
    // 구르는 바위 · 떠가는 알은 제 그림, 나머지는 꼬리 달린 발사체
    const sp = ROLL.has(o.spr) && el === "earth" ? (FXP.need(sc, "core"), FXP.play(sc, "core", `rock${Math.min(2, i)}`, o.x, o.y, { depth: 28, dur: 99 })) : BALL.has(o.spr) ? FXP.play(sc, el, `orb${Math.min(2, i)}`, o.x, o.y, { depth: 28, dur: 99 }) : FXP.play(sc, el, `proj${i}`, o.x, o.y, { depth: 28, dur: 99 });
    if (sp) return sp.setScale(k * FXT.size());
  }
  return PFX.play(sc, el, "proj", sz, o.x, o.y, { depth: 28, dur: 99 }).setScale(bigMul(sc2, 2.4));
}
// 티어 강화 (tierpow.js): 주인공 마법 투사체는 티어만큼 빠르고 · 판정이 크고 · 더 꿰뚫고 · 높은 티어에서 옆으로 덧붙는 것(맞힘 · 터짐 피해 sideDmg배)
export function proj(K, o) {
  const g = FXT.CUR.g || FXT.tierOf(K.it);
  if (g < 2 || o.__side) return proj0(K, o);
  const o2 = { ...o, speed: o.speed * TP.speed(g), r: (o.r ?? 7) * TP.psize(g), pierce: (o.pierce ?? 0) + TP.pierce(g) };
  const P = proj0(K, o2), n = TP.W.quiet ? 0 : TP.extra(g, !0);
  TP.muzzle(K.sc, FXP.play, o2.x, o2.y, o2.ang, g, pfxEl(o2.el ?? K.el));
  for (let i = 1; i <= n; i++) {
    const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.16;
    proj0(K, { ...o2, __side: 1, ang: o2.ang + d, scale: (o2.scale ?? 1) * 0.8, onHit: TP.weak(o2.onHit), onEnd: TP.weak(o2.onEnd), tick: void 0 });
  }
  return P;
}
function proj0(K, o) {
  const sc = K.sc;
  const c = palOf(o.el ?? K.el);
  // 투사체 그림 (② 2-6): 작은 조각(바늘 · 파편 · 돌)은 그 그림, 나머지는 속성 발사체(pfx.js, 도트 6장 반복) — 흐린 핵 · 빛 번짐은 없음
  const small = o.spr === "vp_needle" || o.spr === "vx_shard" || o.spr === "vx_rock";
  const sz = (o.scale ?? 1) >= 2.4 ? 2 : (o.scale ?? 1) >= 1.25 ? 1 : 0;
  const s = small ? sc.add.image(o.x, o.y, o.spr).setTint(c[2]).setDepth(28).setScale(o.scale ?? 1) : projSpr(sc, pfxEl(o.el ?? K.el), o, sz);
  const core = sc.add.image(o.x, o.y, "vx_px").setVisible(!1);
  const glow = sc.add.image(o.x, o.y, "vx_px").setVisible(!1);
  const P = {
    K, s, core, glow, x: o.x, y: o.y,
    vx: Math.cos(o.ang) * o.speed, vy: Math.sin(o.ang) * o.speed,
    life: (o.life ?? 1.4) * (K.spec?.m?.long ? 1.6 : 1), r: o.r ?? 7, pierce: K.spec?.m?.pierce ? 99 : o.pierce ?? 0, homing: o.homing || (K.spec?.m?.homing ? 3 : 0), grav: o.grav ?? 0, spin: o.spin ?? 0,
    el: o.el ?? K.el, onHit: o.onHit, onEnd: o.onEnd, tick: o.tick, hits: new Set(), noTerrain: o.noTerrain, tt: 0, trail: o.trail ?? 1, speed: o.speed, dead: !1, g: FXT.CUR.g || FXT.tierOf(K.it),
  };
  (sc.frv ?? (sc.frv = { ems: new Map(), ps: [], items: [] })).ps.push(P);
  P.g >= 2 && !small && FXP.tierShot(sc, P.g, pfxEl(P.el), () => (P.dead ? null : P), o.__side); // 티어 탄 그림 (fxp.js)
  K.focus || (K.focus = () => (P.dead ? null : { x: P.x, y: P.y }));
  return P;
}
export function endProj(P) {
  if (P.dead) return;
  P.dead = !0;
  P.onEnd?.(P.x, P.y);
  for (const o of [P.s, P.core, P.glow]) o.destroy();
}
export function updateVfx(sc, dt) {
  const V = sc.frv;
  if (!V) return;
  const g0 = FXT.CUR.g;
  try { tickVfx(sc, V, dt); } finally { FXT.CUR.g = g0; }
}
function tickVfx(sc, V, dt) {
  for (let i = V.ps.length - 1; i >= 0; i--) {
    const P = V.ps[i];
    if (P.dead) {
      V.ps.splice(i, 1);
      continue;
    }
    FXT.CUR.g = P.g;
    P.life -= dt;
    if (P.homing) {
      const t = P.K.near(P.x, P.y, 260, 1)[0];
      if (t) {
        const want = Math.atan2(t.body.y - t.body.h / 2 - P.y, t.body.x - P.x);
        let a = Math.atan2(P.vy, P.vx);
        let d = want - a;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        a += Math.max(-P.homing * dt, Math.min(P.homing * dt, d));
        P.vx = Math.cos(a) * P.speed;
        P.vy = Math.sin(a) * P.speed;
      }
    }
    P.vy += P.grav * dt;
    P.x += P.vx * dt;
    P.y += P.vy * dt;
    const rot = P.spin ? P.s.rotation + P.spin * dt : Math.atan2(P.vy, P.vx);
    P.s.setPosition(P.x, P.y).setRotation(rot);
    P.core.setPosition(P.x, P.y);
    P.glow.setPosition(P.x, P.y);
    P.tt += dt;
    P.tick?.(P, dt);
    if (P.dead) continue;
    if (P.trail && (P.tf = (P.tf ?? 0) + 1) % 2) trailEl(sc, P.el, P.x - P.vx * 0.012, P.y - P.vy * 0.012);
    for (const t of P.K.tin(P.x, P.y, P.r)) {
      if (P.hits.has(t)) continue;
      P.hits.add(t);
      P.onHit?.(t, P.x, P.y);
      if (P.pierce-- <= 0) break;
    }
    if (P.pierce < 0 || P.life <= 0 || (!P.noTerrain && sc.collider.solidAtPx(P.x, P.y))) endProj(P);
  }
  for (let i = V.items.length - 1; i >= 0; i--) {
    const it = V.items[i];
    it.life -= dt;
    if (!it.o.active || it.life <= 0) V.items.splice(i, 1);
  }
}
export function shiftVfx(sc, T) {
  const V = sc.frv;
  if (!V) return;
  for (const P of V.ps) P.x -= T;
  for (const it of V.items) it.o.active && it.o.x !== void 0 && (it.o.x -= T);
  for (const e of V.ems.values()) e.forEachAlive?.((p) => (p.x -= T));
}

// ── 착탄 효과 (융합 재료) ───────────────────────────
// K: {sc, p, el, B, hit(t,mult,extra), tin(x,y,r), trect, near, gy(x,y), zone(z), applyEl, size}
export const PAY = {
  blast(K, x, y, s) {
    impact(K.sc, K.el, x, y, 1.2 * s);
    for (const t of K.tin(x, y, 42 * s * K.size)) K.hit(t, 1 * s, { knock: 220, stagger: 0.5, source: "aoe" });
    K.sc.fx.shake(2 + s * 2);
  },
  bigblast(K, x, y, s) {
    impact(K.sc, K.el, x, y, 2.2 * s);
    ring(K.sc, x, y, 90 * s, palOf(K.el)[1], 500);
    for (const t of K.tin(x, y, 76 * s * K.size)) K.hit(t, 1.5 * s, { knock: 300, knockUp: 180, stagger: 0.7, source: "aoe", heavy: !0 });
    K.zone({ kind: "pool", x, y: K.gy(x, y), r: 50 * s, t: 2.6, el: K.el, dmg: K.B * 0.25, tick: 0.4 });
    K.sc.fx.shake(6);
  },
  shards(K, x, y, s) {
    const n = Math.round(5 * s + 1);
    for (let i = 0; i < n; i++)
      proj(K, { spr: "vx_shard", x, y, ang: -Math.PI / 2 + (i - (n - 1) / 2) * 0.45 + rnd(-0.1, 0.1), speed: 300, life: 0.55, r: 5, scale: 1.6, grav: 500, trail: 0, glow: 0.5,
        onHit: (t, xx, yy) => (K.hit(t, 0.35 * s, { knock: 60 }), puff(K.sc, "spark", K.el, xx, yy, 4)) });
  },
  freeze(K, x, y, s) {
    impact(K.sc, K.el, x, y, s);
    for (const t of K.tin(x, y, 50 * s * K.size)) {
      K.hit(t, 0.6 * s, { knock: 30 });
      t.statuses.apply({ type: "chill", chance: 1, dur: 3, power: 0.55 }, 0);
      t._frIce = (t._frIce ?? 0) + 3;
      SKF.spike(K.sc, t.body.x, t.body.y, 16, { ice: !0 });
    }
  },
  shock(K, x, y, s) {
    const c = palOf(K.el);
    puff(K.sc, "spark", K.el, x, y, 14);
    let px = x, py = y;
    const seen = new Set();
    for (let i = 0; i < Math.round(2 + s * 2); i++) {
      const t = K.near(px, py, 130, 1, seen)[0];
      if (!t) break;
      seen.add(t);
      const tx = t.body.x, ty = t.body.y - t.body.h / 2;
      bolt(K.sc, px, py, tx, ty, c, 2, 180);
      K.hit(t, 0.55 * s, { knock: 40, stagger: 0.25 });
      ((px = tx), (py = ty));
    }
  },
  chain(K, x, y, s) {
    PAY.shock(K, x, y, s * 1.6);
  },
  lava(K, x, y, s) {
    impact(K.sc, K.el, x, y, s);
    K.zone({ kind: "pool", x, y: K.gy(x, y), r: 48 * s, t: 3, el: K.el, dmg: K.B * 0.3 * s, tick: 0.4 });
  },
  cloud(K, x, y, s) {
    K.zone({ kind: "cloud", x, y, r: 54 * s, t: 4, el: K.el, dmg: K.B * 0.16 * s, tick: 0.4 });
    puff(K.sc, "mist", K.el, x, y, 16);
  },
  pull(K, x, y, s) {
    implodeFx(K.sc, x, y, 60 * s, K.el);
    for (const t of K.tin(x, y, 110 * s)) t.kind !== "boss" && (t.body.x += (x - t.body.x) * 0.55);
    K.sc.time.delayedCall(260, () => {
      for (const t of K.tin(x, y, 40 * s)) K.hit(t, 0.8 * s, { knock: 10 });
    });
  },
  knock(K, x, y, s) {
    impact(K.sc, K.el, x, y, s);
    puff(K.sc, "streak", K.el, x, y, 16);
    for (const t of K.tin(x, y, 60 * s)) K.hit(t, 0.6 * s, { knock: 520, knockUp: 140, stagger: 0.5 });
  },
  knockup(K, x, y, s) {
    puff(K.sc, "streak", K.el, x, y, 10);
    spiral(K.sc, x, y, 36 * s, palOf(K.el)[2]);
    for (const t of K.tin(x, y, 50 * s)) K.hit(t, 0.6 * s, { knockUp: 380, knock: 20 });
  },
  rocks(K, x, y, s) {
    impact(K.sc, K.el, x, y, s);
    puff(K.sc, "rock", "earth", x, y, 14);
    const n = Math.round(3 + s * 2);
    for (let i = 0; i < n; i++)
      proj(K, { spr: "vx_rock", x, y: y - 4, ang: -Math.PI / 2 + rnd(-1.1, 1.1), speed: rnd(160, 260), life: 1, r: 5, scale: 2.2, grav: 700, trail: 0, glow: 0.3, spin: 10, onHit: (t) => K.hit(t, 0.35 * s, { knock: 90 }) });
  },
  spikes(K, x, y, s) {
    const gy = K.gy(x, y);
    for (let i = -1; i <= 1; i++) {
      const sx = x + i * 20;
      K.sc.time.delayedCall(Math.abs(i) * 70, () => {
        SKF.spike(K.sc, sx, gy, 18 * s, { ice: parts(K.el)[0] === "ice", el: K.el });
        puff(K.sc, "rock", K.el, sx, gy, 4);
        for (const t of K.trect(sx - 12, sx + 12, gy - 44, gy + 4)) K.hit(t, 0.5 * s, { knockUp: 260 });
      });
    }
  },
  stun(K, x, y, s) {
    ring(K.sc, x, y, 50 * s, palOf(K.el)[1]);
    rays(K.sc, x, y, 44 * s, palOf(K.el)[0], 10);
    for (const t of K.tin(x, y, 50 * s)) (t.statuses.apply({ type: "stun", chance: 1, dur: 1.2 * s }, 0), K.hit(t, 0.4 * s, { knock: 0 }));
  },
  root(K, x, y, s) {
    const t = K.near(x, y, 60, 1)[0];
    const tx = t ? t.body.x : x, gy = K.gy(tx, t ? t.body.y - 4 : y);
    const fine = pfxEl(K.el) === "earth" && FXP.play(K.sc, "earth", "hand", tx, gy, { depth: 24.5 });
    const hd = fine ? null : track(K.sc, K.sc.add.image(tx, gy + 30, "vt_hand").setOrigin(0.5, 1).setTint(palOf(K.el)[2]).setDepth(24));
    hd && K.sc.tweens.add({ targets: hd, y: gy + 6, duration: 160, ease: "Back.easeOut", yoyo: !0, hold: 900, onComplete: () => hd.destroy() });
    puff(K.sc, "rock", K.el, tx, gy, 8);
    fine || FXP.play(K.sc, "earth", "snare", tx, gy, { depth: 24.5 });
    for (const u of K.tin(tx, gy - 12, 30)) (u.statuses.apply({ type: "stun", chance: 1, dur: 1.5 * s }, 0), K.hit(u, 0.5 * s, { knock: 0 }));
  },
  poison(K, x, y, s) {
    puff(K.sc, "drop", K.el, x, y, 12);
    puff(K.sc, "bubble", K.el, x, y, 6);
    for (const t of K.tin(x, y, 40 * s)) (t.statuses.apply({ type: "poison", chance: 1, dur: 5, power: 0.3 * s }, K.B), K.hit(t, 0.3 * s, { knock: 0 }));
  },
  armor(K, x, y, s) {
    const t = K.near(x, y, 50, 1)[0];
    if (!t) return;
    sigil(K, t, 1);
    t.statuses.apply({ type: "armorBreak", chance: 1, dur: 6, power: 0.35 }, 1);
    t.statuses.apply({ type: "poison", chance: 1, dur: 6, power: 0.3 * s }, K.B);
  },
  cross(K, x, y, s) {
    const c = palOf(K.el);
    beam(K.sc, x - 40 * s, y, x + 40 * s, y, c, 5, 300);
    beam(K.sc, x, y - 50 * s, x, y + 30 * s, c, 5, 300);
    rays(K.sc, x, y, 50 * s, c[0], 12);
    puff(K.sc, "star", K.el, x, y, 12);
    for (const t of K.tin(x, y, 44 * s)) K.hit(t, 0.8 * s, { knock: 120 });
  },
  pillar(K, x, y, s) {
    const gy = K.gy(x, y);
    pillar(K.sc, x, gy, palOf(K.el), 12 * s, 420);
    for (const t of K.trect(x - 16 * s, x + 16 * s, gy - 240, gy + 4)) K.hit(t, 0.9 * s, { knock: 60, stagger: 0.5 });
  },
  heal(K, x, y, s) {
    K.p.heal(K.p.maxHp * 0.04 * s, !0);
    puff(K.sc, "star", "light", K.p.cx, K.p.cy, 6);
  },
  implode(K, x, y, s) {
    implodeFx(K.sc, x, y, 50 * s, K.el);
    for (const t of K.tin(x, y, 80 * s)) t.kind !== "boss" && (t.body.x += (x - t.body.x) * 0.4);
    K.sc.time.delayedCall(250, () => {
      for (const t of K.tin(x, y, 46 * s)) K.hit(t, 0.9 * s, { knock: 200, source: "aoe" });
    });
  },
  drain(K, x, y, s) {
    const t = K.near(x, y, 60, 1)[0];
    if (!t) return;
    tether(K, t, 280);
    const d = K.hit(t, 0.5 * s, { knock: 0 });
    K.p.heal(d * 0.3, !1);
  },
  curse(K, x, y, s) {
    const t = K.near(x, y, 60, 1)[0];
    if (!t) return;
    sigil(K, t, 1.2);
    t.statuses.apply({ type: "curse", chance: 1, dur: 6, power: 0.3 * s }, 1);
  },
  burn(K, x, y, s) {
    puff(K.sc, "flame", K.el, x, y, 16);
    for (const t of K.tin(x, y, 40 * s)) (t.statuses.apply({ type: "burn", chance: 1, dur: 4, power: 0.35 * s }, K.B), K.hit(t, 0.3 * s, { knock: 30 }));
  },
  cut(K, x, y, s) {
    const c = palOf(K.el);
    beam(K.sc, x - 22, y - 22, x + 22, y + 22, c, 3, 200);
    beam(K.sc, x - 22, y + 22, x + 22, y - 22, c, 3, 200);
    puff(K.sc, "streak", K.el, x, y, 8);
    for (const t of K.tin(x, y, 30 * s)) (K.hit(t, 0.4 * s), t.statuses.apply({ type: "bleed", chance: 1, dur: 3, power: 0.22 }, K.B));
  },
  orbs(K, x, y, s) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      proj(K, { spr: "vp_ball", x, y, ang: a, speed: 160, life: 1.4, r: 6, scale: 0.7, homing: 4, onHit: (t, xx, yy) => (K.hit(t, 0.35 * s), impact(K.sc, K.el, xx, yy, 0.5)) });
    }
  },
};
export function sigil(K, t, s = 1) {
  const e = pfxEl(K.el);
  if (FXP.play(K.sc, "dark", "sigil", t.body.x, t.body.y - t.body.h + 6, { tint: e === "dark" ? null : PFX.PAL5[e][2], depth: 30, follow: () => ({ x: t.body.x, y: t.body.y - t.body.h + 6 }) })) return void puff(K.sc, "dark", K.el, t.body.x, t.body.y - t.body.h / 2, 5);
  const c = palOf(K.el);
  const sg = track(K.sc, K.sc.add.image(t.body.x, t.body.y - t.body.h - 14, "vt_sigil").setTint(c[1]).setDepth(30).setScale(0.2 * s));
  K.sc.tweens.add({ targets: sg, scale: 0.8 * s, angle: 180, duration: 400, ease: "Back.easeOut" });
  K.sc.tweens.add({ targets: sg, alpha: 0, delay: 900, duration: 300, onComplete: () => sg.destroy() });
  puff(K.sc, "dark", K.el, t.body.x, t.body.y - t.body.h / 2, 8);
}
export function tether(K, t, dur) {
  const sc = K.sc, c = palOf(K.el);
  const g = track(sc, FXL.g(sc).setDepth(31));
  const o = { k: 0 };
  sc.tweens.add({
    targets: o, k: 1, duration: dur,
    onUpdate: () => {
      g.clear();
      const x0 = t.body.x, y0 = t.body.y - t.body.h / 2, x1 = K.p.cx, y1 = K.p.cy;
      for (let w = 3; w >= 1; w--) {
        g.lineStyle(w * 2, w === 1 ? c[0] : c[2], 0.5 + (3 - w) * 0.2).beginPath().moveTo(x0, y0);
        for (let i = 1; i <= 12; i++) {
          const u = i / 12;
          g.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * 9 + o.k * 20) * 6 * (1 - u));
        }
        g.strokePath();
      }
    },
    onComplete: () => g.destroy(),
  });
  for (let i = 0; i < 10; i++) {
    const s = track(sc, sc.add.image(t.body.x + rnd(-8, 8), t.body.y - t.body.h / 2 + rnd(-8, 8), "vx_px").setTint(c[1]).setDepth(30));
    sc.tweens.add({ targets: s, x: K.p.cx, y: K.p.cy, scale: 0.5, duration: 260 + i * 30, ease: "Quad.easeIn", onComplete: () => s.destroy() });
  }
}

// ── 마법 34종: 전달 방식 + 기본 착탄 ───────────────
// pay: 이 마법을 융합 재료로 쓸 때 실리는 착탄 효과
export const MAGIC = {
  M01: { pay: "blast", del: "fireball" },
  M02: { pay: "burn", del: "flameRing" },
  M03: { pay: "burn", del: "breath" },
  M04: { pay: "bigblast", del: "meteor" },
  M05: { pay: "shards", del: "iceSpear" },
  M06: { pay: "freeze", del: "frostNova" },
  M07: { pay: "freeze", del: "iceWall" },
  M08: { pay: "freeze", del: "frostOrb" },
  M09: { pay: "shock", del: "boltLine" },
  M10: { pay: "pillar", del: "thunder" },
  M11: { pay: "chain", del: "chainBolt" },
  M12: { pay: "shock", del: "ballLightning" },
  M13: { pay: "cut", del: "windBlades" },
  M14: { pay: "pull", del: "tornado" },
  M15: { pay: "knock", del: "gust" },
  M16: { pay: "knockup", del: "updraft" },
  M17: { pay: "rocks", del: "boulder" },
  M18: { pay: "spikes", del: "spikeLine" },
  M19: { pay: "stun", del: "quake" },
  M20: { pay: "root", del: "earthHand" },
  M21: { pay: "poison", del: "needles" },
  M22: { pay: "cloud", del: "toxicCloud" },
  M23: { pay: "armor", del: "rot" },
  M24: { pay: "cloud", del: "bog" },
  M25: { pay: "cross", del: "lightSpear" },
  M26: { pay: "heal", del: "healLight" },
  M27: { pay: "stun", del: "flashBang" },
  M28: { pay: "pillar", del: "judgment" },
  M29: { pay: "implode", del: "shadowOrb" },
  M30: { pay: "drain", del: "soulDrain" },
  M31: { pay: "curse", del: "curseMark" },
  M32: { pay: "implode", del: "blackHole" },
  B04: { pay: "cloud", del: "plague" },
  B05: { pay: "bigblast", del: "heartNova" },
};

// 착탄 시 모든 착탄 효과 실행
function payAll(K, x, y) {
  for (const [k, s] of K.pays) k === "__emit" ? K.emitEnd?.(x, y) : PAY[k]?.(K, x, y, s);
}
const aimAng = (K) => K.ang ?? (K.p.facing > 0 ? 0 : Math.PI);
const handX = (K) => K.p.cx + K.p.facing * 10;
const handY = (K) => K.p.cy - 4;
function castFx(K) {
  const c = palOf(K.el);
  flash(K.sc, handX(K), handY(K), 14, c[1], 180);
  puff(K.sc, "spark", K.el, handX(K), handY(K), 6);
}

// 전달 방식들. K.pays에 착탄 효과 목록, K.evo면 진화(강화)
// 땅을 따라 퍼지는 큰 물결 (불 고리 · 서리 · 번개 · 빛 · 흔들리는 땅). 그 속성 그림이 없으면 null
export const novaAt = (sc, el, x, gy, r) => (["fire", "ice", "lightning", "light", "earth"].includes(el) ? FXP.play(sc, el, r > 60 ? "nova1" : "nova0", x, gy, { depth: 28 }) : null);
export const DEL = {
  fireball(K) {
    castFx(K);
    const n = K.evo ? 3 : 1;
    for (let i = 0; i < n; i++)
      proj(K, { spr: "vp_flame", x: handX(K), y: handY(K), ang: aimAng(K) + (i - (n - 1) / 2) * 0.16, speed: 360, life: 1.4, r: 8, scale: 1.5 * K.size, glow: 1.6,
        onHit: (t) => K.hit(t, 1, { knock: 120 }), onEnd: (x, y) => payAll(K, x, y) });
    K.snd("magic");
  },
  flameRing(K) {
    const c = palOf(K.el);
    const n = K.evo ? 8 : 6, R0 = 38 * K.size;
    const orbs = [];
    // 도는 불덩이 = 속성 발사체 그림 · 고리 = 끊긴 점선 타원 (위 반은 몸 뒤)
    for (let i = 0; i < n; i++) orbs.push(PFX.play(K.sc, pfxEl(K.el), "proj", 0, K.p.cx, K.p.cy, { depth: 28, dur: 99 }));
    const ringG = FXL.g(K.sc).setDepth(27);
    K.ent({ dur: 4, upd: (e, dt) => {
      e.a = (e.a ?? 0) + dt * 4.5;
      ringG.clear();
      for (let k = 0; k < 28; k++) { const a = e.a * 0.5 + (k / 28) * Math.PI * 2; k % 2 && ringG.fillStyle(k % 4 === 1 ? c[1] : c[3], 1).fillRect(Math.round(K.p.cx + Math.cos(a) * R0), Math.round(K.p.cy + Math.sin(a) * R0 * 0.8), 2, 1); }
      orbs.forEach((o, i) => {
        const a = e.a + (i / n) * Math.PI * 2, x = K.p.cx + Math.cos(a) * R0, y = K.p.cy + Math.sin(a) * R0 * 0.8;
        o.setPosition(x, y).setRotation(a + Math.PI / 2);
        Math.random() < 0.5 && trailEl(K.sc, K.el, x, y);
      });
      e.tk = (e.tk ?? 0) - dt;
      if (e.tk <= 0) {
        e.tk = 0.5;
        for (const t of K.tin(K.p.cx, K.p.cy, R0 + 10)) (K.hit(t, 0.8, { knock: 120 }), K.payAt(t));
      }
    }, end: () => (orbs.forEach((o) => o.destroy()), ringG.destroy()) });
    K.snd("buff");
  },
  breath(K) {
    const n = K.evo ? 28 : 20, dur = 1.6;
    let i = 0;
    const be = pfxEl(K.el), bs = be !== "phys" && FXP.play(K.sc, be, "breath", handX(K), handY(K), { depth: 28, flip: K.p.facing < 0, dur: dur - 0.1, follow: () => ({ x: handX(K), y: handY(K) }) });
    const tick = () => {
      if (K.p.dead) return;
      for (let k = 0; k < (bs ? 3 : 12); k++) {
        const d = rnd(6, 104 * K.size);
        trailEl(K.sc, K.el, handX(K) + K.p.facing * d, handY(K) + rnd(-d * 0.28, d * 0.28));
      }
      bs || i % 3 === 0 && flash(K.sc, handX(K) + K.p.facing * 8, handY(K), 12, palOf(K.el)[1], 120);
      for (const t of K.trect(K.p.cx, K.p.cx + K.p.facing * 104 * K.size, K.p.body.y - 36, K.p.body.y + 8)) (K.hit(t, 0.25, { knock: 20, stagger: 0.05, noCrit: !0 }), i % 5 === 0 && K.payAt(t, 0.5));
      ++i < n && K.sc.time.delayedCall((dur * 1000) / n, tick);
    };
    tick();
    K.snd("magic");
  },
  meteor(K) {
    const sc = K.sc, c = palOf(K.el);
    const n = K.evo ? 3 : 1;
    const ts = K.near(K.p.cx + K.p.facing * 120, K.p.cy, 380, n);
    for (let i = 0; i < n; i++) {
      const t = ts[i];
      const tx = t ? t.body.x : K.p.cx + K.p.facing * (150 + i * 60);
      const ty = K.gy(tx, (t ? t.body.y : K.p.body.y) - 10);
      const warn = track(sc, sc.add.image(tx, ty, "vt_sigil").setTint(c[3]).setDepth(9).setScale(1.6 * K.size, 0.4 * K.size).setAlpha(0.7));
      sc.tweens.add({ targets: warn, angle: 360, duration: 900 });
      const P = proj(K, { spr: "vp_ball", x: tx - 160, y: ty - 320, ang: Math.atan2(320, 160), speed: 560, life: 2, r: 4, scale: 3.4 * K.size, glow: 3, noTerrain: !0, pierce: 99 });
      P.onEnd = null;
      const chk = () => {
        if (P.dead) return;
        if (P.y >= ty - 8) {
          endProj(P);
          warn.destroy();
          payAll(K, tx, ty - 10);
          for (const u of K.tin(tx, ty - 10, 70 * K.size)) K.hit(u, 1.2, { knock: 300, knockUp: 160, heavy: !0 });
        } else sc.time.delayedCall(16, chk);
        puff(sc, "smoke", K.el, P.x, P.y, 1);
      };
      sc.time.delayedCall(i * 200, chk);
    }
    K.snd("magic");
  },
  iceSpear(K) {
    castFx(K);
    const n = K.evo ? 3 : 1;
    for (let i = 0; i < n; i++)
      K.sc.time.delayedCall(i * 90, () =>
        proj(K, { spr: "vp_spear", x: handX(K), y: handY(K), ang: aimAng(K), speed: 520, life: 1, r: 7, pierce: 99, scale: 1.4 * K.size, glow: 1.2,
          onHit: (t, x, y) => (K.hit(t, 1, { knock: 90, frStacks: 2 }), K.payAt(t, 0.6)), onEnd: (x, y) => impact(K.sc, K.el, x, y, 0.6) }),
      );
    K.snd("ice");
  },
  frostNova(K) {
    const sc = K.sc, c = palOf(K.el), R0 = (K.evo ? 110 : 84) * K.size;
    const nv = novaAt(sc, pfxEl(K.el), K.p.cx, K.gy(K.p.cx, K.p.body.y - 6), R0);
    ring(sc, K.p.cx, K.p.cy, R0, c[1], 420);
    nv || ring(sc, K.p.cx, K.p.cy, R0 * 0.7, c[2], 520);
    nv || flash(sc, K.p.cx, K.p.cy, R0 * 0.6, c[1]);
    if (!nv) for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, x = K.p.cx + Math.cos(a) * R0 * 0.75;
      sc.time.delayedCall(60 + i * 18, () => (SKF.spike(sc, x, K.gy(x, K.p.body.y - 10), rnd(12, 20), { ice: parts(K.el)[0] === "ice", el: K.el }), puff(sc, "shard", K.el, x, K.p.body.y - 8, 3)));
    }
    puff(sc, "mist", K.el, K.p.cx, K.p.cy, 12);
    nv || PFX.play(sc, pfxEl(K.el), "burst", 2, K.p.cx, K.p.cy);
    for (const t of K.tin(K.p.cx, K.p.cy, R0)) (K.hit(t, 1.5, { knock: 220, frStacks: 3 }), K.payAt(t, 0.6));
    sc.fx.shake(3);
    K.snd("ice");
  },
  iceWall(K) {
    const sc = K.sc, c = palOf(K.el);
    const x = K.p.cx + K.p.facing * 36, gy = K.gy(x, K.p.body.y - 4);
    const fw = FXP.play(sc, pfxEl(K.el), "wall", x, gy + 60, { depth: 24, dur: 99 });
    const w = track(sc, fw || sc.add.image(x, gy + 60, "vt_icewall").setOrigin(0.5, 1).setTint(c[1]).setDepth(24).setScale(K.size), 9);
    const gl = track(sc, sc.add.image(x, gy - 30, "vx_px").setVisible(!1), 7);
    SKF.dust(sc, x, gy, 6, { sp: 1.2 });
    sc.tweens.add({ targets: w, y: gy + 2, duration: 180, ease: "Back.easeOut" });
    puff(sc, "shard", K.el, x, gy, 12);
    for (const t of K.trect(x - 20, x + 20, gy - 60, gy + 4)) (K.hit(t, 0.8, { knock: 360, knockUp: 160 }), K.payAt(t));
    K.zone({ kind: "wall", x, y: gy, r: 16, t: 5 * (K.evo ? 1.6 : 1), el: K.el, dmg: K.B * 0.3, tick: 0.5, h: 58, onEnd: () => (puff(sc, "shard", K.el, x, gy - 30, 18), w.destroy(), gl.destroy()) });
    K.snd("ice");
  },
  frostOrb(K) {
    const sc = K.sc, c = palOf(K.el);
    const P = proj(K, { spr: "vp_orb", x: handX(K), y: handY(K), ang: aimAng(K), speed: 110, life: 3.2, r: 10, pierce: 99, scale: 1.6 * K.size, glow: 2.4, noTerrain: !0, onEnd: (x, y) => payAll(K, x, y) });
    let tk = 0;
    const tick = () => {
      if (P.dead) return;
      ring(sc, P.x, P.y, 44 * K.size, c[1], 300);
      puff(sc, "star", K.el, P.x, P.y, 4);
      for (const t of K.tin(P.x, P.y, 48 * K.size)) K.hit(t, 0.5, { knock: 20, noCrit: !0, frStacks: 1 });
      ++tk < 9 && sc.time.delayedCall(350, tick);
    };
    tick();
    K.snd("magic");
  },
  boltLine(K) {
    const sc = K.sc, c = palOf(K.el);
    const ang = aimAng(K);
    const n = K.evo ? 3 : 1;
    for (let k = 0; k < n; k++) {
      const a = ang + (k - (n - 1) / 2) * 0.12;
      let x1 = handX(K) + Math.cos(a) * 380, y1 = handY(K) + Math.sin(a) * 380;
      let hit = null;
      for (let d = 10; d < 380; d += 8) {
        const x = handX(K) + Math.cos(a) * d, y = handY(K) + Math.sin(a) * d;
        const t = K.tin(x, y, 8)[0];
        if (t) { hit = t; x1 = x; y1 = y; break; }
        if (sc.collider.solidAtPx(x, y)) { x1 = x; y1 = y; break; }
      }
      bolt(sc, handX(K), handY(K), x1, y1, c, 3, 220);
      flash(sc, x1, y1, 22, c[1]);
      puff(sc, "spark", K.el, x1, y1, 16);
      hit && (K.hit(hit, 1, { knock: 80, stagger: 0.3 }), payAll(K, x1, y1));
    }
    K.snd("lightning");
  },
  thunder(K) {
    const sc = K.sc, c = palOf(K.el);
    const n = K.evo ? 5 : 3;
    const ts = K.near(K.p.cx, K.p.cy, 380, n);
    for (let i = 0; i < n; i++) {
      const t = ts[i];
      const x = t ? t.body.x : K.p.cx + K.p.facing * (70 + i * 50);
      const gy = K.gy(x, (t ? t.body.y : K.p.body.y) - 8);
      const cl = track(sc, sc.add.image(x, gy - 170, "vt_cloud").setTint(0x302848).setDepth(26).setAlpha(0).setScale(0.8));
      sc.tweens.add({ targets: cl, alpha: 0.9, scale: 1, duration: 200 });
      sc.time.delayedCall(260 + i * 110, () => {
        if (!(["lightning", "storm", "plasma", "judgment", "magnet"].includes(K.el) && FXP.play(sc, "lightning", "strike", x, gy, { flip: i % 2 === 1 }))) {
          bolt(sc, x + rnd(-10, 10), gy - 165, x, gy, c, 5, 260);
          bolt(sc, x + rnd(-20, 20), gy - 165, x + rnd(-8, 8), gy, c, 2, 200);
          pillar(sc, x, gy, c, 8, 260, 170);
        }
        puff(sc, "spark", K.el, x, gy - 10, 20);
        for (const u of K.tin(x, gy - 16, 30 * K.size)) (K.hit(u, 1, { stagger: 0.5, knock: 80 }), K.payAt(u, 0.6));
        sc.fx.shake(3);
        sc.tweens.add({ targets: cl, alpha: 0, duration: 400, onComplete: () => cl.destroy() });
        K.snd("lightning");
      });
    }
  },
  chainBolt(K) {
    const sc = K.sc, c = palOf(K.el);
    let x = handX(K), y = handY(K);
    const seen = new Set();
    const n = K.evo ? 8 : 5;
    let i = 0;
    const jump = () => {
      const t = K.near(x, y, i ? 150 : 220, 1, seen)[0];
      if (!t) return void (i === 0 && bolt(sc, x, y, x + K.p.facing * 80, y - 6, c, 3, 200));
      seen.add(t);
      const tx = t.body.x, ty = t.body.y - t.body.h / 2;
      bolt(sc, x, y, tx, ty, c, 3, 240);
      flash(sc, tx, ty, 18, c[1]);
      puff(sc, "spark", K.el, tx, ty, 10);
      K.hit(t, 1.2, { knock: 60, stagger: 0.3 });
      K.payAt(t, 0.5);
      ((x = tx), (y = ty));
      ++i < n && sc.time.delayedCall(60, jump);
    };
    jump();
    K.snd("lightning");
  },
  ballLightning(K) {
    const sc = K.sc, c = palOf(K.el);
    const t0 = K.near(K.p.cx + K.p.facing * 80, K.p.cy, 220, 1)[0];
    const x = t0 ? t0.body.x : K.p.cx + K.p.facing * 80, y = (t0 ? t0.body.y - t0.body.h : K.p.cy) - 30;
    const core = track(sc, FXP.play(sc, pfxEl(K.el), "orb2", x, y, { depth: 28, dur: 99 }) ?? PFX.play(sc, pfxEl(K.el), "proj", 2, x, y, { depth: 28, dur: 99 }), 7);
    const gl = track(sc, sc.add.image(x, y, "vx_px").setVisible(!1), 7);
    K.ent({ dur: K.evo ? 7 : 5, x, upd: (e, dt) => {
      const xx = e.x;
      core.setX(xx);
      gl.setX(xx);
      puff(sc, "spark", K.el, xx + rnd(-8, 8), y + rnd(-8, 8), 1);
      e.tk = (e.tk ?? 0) - dt;
      if (e.tk <= 0) {
        e.tk = 0.45;
        for (const t of K.tin(xx, y, 80 * K.size).slice(0, 3)) {
          bolt(sc, xx, y, t.body.x, t.body.y - t.body.h / 2, c, 2, 160);
          K.hit(t, 0.4, { knock: 20, noCrit: !0 });
        }
      }
    }, end: (e) => (core.destroy(), gl.destroy(), payAll(K, e.x, y)) });
    K.snd("lightning");
  },
  windBlades(K) {
    castFx(K);
    const n = K.evo ? 4 : 2;
    for (let i = 0; i < n; i++)
      K.sc.time.delayedCall(i * 110, () =>
        proj(K, { spr: "vp_crescent", x: handX(K), y: handY(K) + (i % 2 ? 6 : -6), ang: aimAng(K), speed: 560, life: 0.8, r: 10, pierce: 3, scale: 1.3 * K.size, glow: 1.2, noTerrain: !0,
          onHit: (t, x, y) => (K.hit(t, 1.2, { knock: 160 }), K.payAt(t, 0.5)) }),
      );
    K.snd("dash");
  },
  tornado(K) {
    const sc = K.sc, c = palOf(K.el);
    const x0 = K.p.cx + K.p.facing * 24;
    const g = FXL.g(sc).setDepth(27);
    const vx = K.p.facing * 110, tw = pfxEl(K.el) !== "phys" && FXP.play(sc, pfxEl(K.el), K.size > 0.85 ? "tornado1" : "tornado0", x0, K.gy(x0, K.p.body.y - 20), { depth: 27, dur: 99 });
    K.ent({ dur: K.evo ? 3.6 : 2.6, x: x0, upd: (e, dt) => {
      e.x += vx * dt;
      e.t2 = (e.t2 ?? 0) + dt;
      const gy = K.gy(e.x, K.p.body.y - 20);
      g.clear();
      const H = 70 * K.size;
      tw && tw.setPosition(Math.round(e.x), gy);
      if (!tw) for (let k = 0; k < 9; k++) {
        const u = k / 9, yy = gy - u * H, w = 6 + u * 22 * K.size, a = e.t2 * 14 + k;
        // 끊긴 타원 획 (반투명 원 대신): 도는 각도에서 반 바퀴만
        for (let j = 0; j < 10; j++) { const b = a + j * 0.32; Math.sin(b) > -0.2 && g.fillStyle(j % 3 ? c[2] : c[1], 1).fillRect(Math.round(e.x + Math.sin(a * 0.5) * 3 + Math.cos(b) * w), Math.round(yy + Math.sin(b) * (3 + u * 2)), 2, 1); }
      }
      for (let k = 0; k < 3; k++) {
        const u = Math.random();
        trailEl(sc, K.el, e.x + rnd(-1, 1) * (6 + u * 20), gy - u * H);
      }
      for (const t of K.tin(e.x, gy - 30, 70)) t.kind !== "boss" && ((t.body.vx += Math.sign(e.x - t.body.x) * 900 * dt), Math.abs(t.body.x - e.x) < 18 && (t.body.vy = Math.min(t.body.vy, -120)));
      e.tk = (e.tk ?? 0) - dt;
      if (e.tk <= 0) {
        e.tk = 0.3;
        for (const t of K.tin(e.x, gy - 30, 40 * K.size)) (K.hit(t, 0.5, { knock: 20, noCrit: !0 }), Math.random() < 0.3 && K.payAt(t, 0.4));
      }
      e.gy = gy;
    }, end: (e) => (g.destroy(), tw && sc.tweens.add({ targets: tw, alpha: 0, duration: 200, onComplete: () => tw.destroy() }), payAll(K, e.x, (e.gy ?? K.p.body.y) - 20)) });
    K.snd("dash");
  },
  gust(K) {
    const sc = K.sc, c = palOf(K.el), d = K.p.facing, w = 130 * K.size;
    for (let i = 0; i < 26; i++) {
      const e = em(sc, "streak", K.el);
      const y = handY(K) + rnd(-26, 20);
      e.emitParticleAt(handX(K) + rnd(0, 20) * d, y, 1);
    }
    for (let i = 0; i < 12; i++) puff(sc, "leaf", K.el, handX(K) + d * rnd(10, w), handY(K) + rnd(-24, 16), 1);
    FXP.play(sc, pfxEl(K.el), "breath", handX(K), handY(K), { depth: 28, flip: d < 0, dur: 0.35 });
    spiral(sc, handX(K) + d * 40, handY(K), 40, c[2]);
    for (const t of K.trect(K.p.cx, K.p.cx + d * w, K.p.body.y - 56, K.p.body.y + 8)) (K.hit(t, 1, { knock: 600, knockUp: 140, stagger: 0.5 }), K.payAt(t, 0.6));
    K.clearProj(K.p.cx, K.p.cx + d * w, K.p.body.y - 60, K.p.body.y + 10);
    K.snd("dash");
  },
  updraft(K) {
    const sc = K.sc, c = palOf(K.el);
    K.p.body.vy = K.evo ? -680 : -580;
    const gy = K.p.body.y;
    // 바람 기둥: 발밑에서 솟는 회오리 + 흙먼지
    const x0 = K.p.cx;
    SKF.twister(sc, () => ({ x: x0, y: gy }), 70, 0.6, { el: K.el });
    SKF.dust(sc, x0, gy, 8, { sp: 1.4 });
    spiral(sc, K.p.cx, gy - 10, 50, c[2]);
    for (const t of K.tin(K.p.cx, gy - 10, 56 * K.size)) (K.hit(t, 0.8, { knockUp: 400, knock: 20 }), K.payAt(t));
    K.snd("jump");
  },
  boulder(K) {
    castFx(K);
    const d = K.p.facing;
    const n = K.evo ? 2 : 1;
    // 겨눈 곳이 가까우면 낮게 던진다 (늘 같은 각도로 띄우면 코앞의 적을 넘어간다, 12/19)
    const ax = Math.max(6, (K.aimX - handX(K)) * d), ay = K.aimY - handY(K) + 4;
    const q = 330 ** 4 - 620 * (620 * ax * ax - 2 * 330 * 330 * ay);
    const up = Number.isFinite(q) && q > 0 ? Math.max(-0.9, Math.min(0.5, Math.atan((330 * 330 - Math.sqrt(q)) / (620 * ax)))) : 0.5;
    for (let i = 0; i < n; i++)
      proj(K, { spr: "vp_boulder", x: handX(K), y: handY(K) - 4, ang: d > 0 ? -up - i * 0.2 : Math.PI + up + i * 0.2, speed: 330, life: 2.4, r: 10, grav: 620, scale: 1.4 * K.size, glow: 0.6, spin: 9 * d, pierce: 2,
        onHit: (t) => K.hit(t, 1.2, { knock: 260, stagger: 0.6 }), onEnd: (x, y) => payAll(K, x, y) });
    K.snd("swingHeavy");
  },
  spikeLine(K) {
    const sc = K.sc, c = palOf(K.el), d = K.p.facing;
    const n = K.evo ? 9 : 6;
    const seen = new Set();
    for (let i = 0; i < n; i++)
      sc.time.delayedCall(i * 60, () => {
        const x = K.p.cx + d * (24 + i * 22);
        const gy = K.gy(x, K.p.body.y - 16);
        SKF.spike(sc, x, gy, rnd(18, 26) * K.size, { ice: parts(K.el)[0] === "ice", el: K.el });
        puff(sc, "rock", K.el, x, gy, 5);
        puff(sc, "smoke", K.el, x, gy, 2);
        for (const t of K.trect(x - 14, x + 14, gy - 46, gy + 4, seen)) (seen.add(t), K.hit(t, 0.7, { knockUp: 260, knock: 50 }), K.payAt(t, 0.5));
      });
    sc.fx.shake(3);
    K.snd("thud");
  },
  quake(K) {
    const sc = K.sc, c = palOf(K.el);
    sc.fx.shake(9, 500);
    // 땅이 양쪽으로 길게 갈라지고 충격파 두 겹
    const gy = K.p.body.y;
    for (const dir of [-1, 1]) SKF.crack(sc, K.p.cx + dir * 4, gy, 300, dir, { el: K.el, reveal: 0.35, d: 1.6 });
    novaAt(sc, pfxEl(K.el), K.p.cx, gy, 84) || novaAt(sc, "earth", K.p.cx, gy, 84);
    SKF.shock(sc, K.p.cx, gy, 160, { d: 0.6 });
    SKF.shock(sc, K.p.cx, gy, 90, { d: 0.45, rot: 0.7 });
    for (let i = 0; i < 16; i++) {
      const x = K.p.cx + rnd(-320, 320);
      sc.time.delayedCall(rnd(0, 300), () => (puff(sc, "rock", K.el, x, K.gy(x, gy - 30), 5), puff(sc, "smoke", K.el, x, K.gy(x, gy - 30), 3)));
    }
    for (const t of K.trect(K.p.cx - 330, K.p.cx + 330, gy - 150, gy + 120)) t.def?.flying || (K.hit(t, 1, { knockUp: 220, stagger: 0.7, frStacks: 2 }), K.payAt(t, 0.4));
    K.snd("explosion");
  },
  earthHand(K) {
    const t = K.near(K.p.cx, K.p.cy, 300, K.evo ? 3 : 1);
    if (!t.length) t.push(null);
    for (const u of t) {
      const x = u ? u.body.x : K.p.cx + K.p.facing * 80;
      PAY.root({ ...K, pays: [] }, x, u ? u.body.y - 10 : K.p.cy, 1.3);
      u && (K.hit(u, 1.5), K.payAt(u));
    }
    K.snd("thud");
  },
  needles(K) {
    castFx(K);
    const n = K.evo ? 5 : 3;
    for (let i = 0; i < n; i++)
      proj(K, { spr: "vp_needle", x: handX(K), y: handY(K), ang: aimAng(K) + (i - (n - 1) / 2) * 0.1, speed: 540, life: 0.9, r: 5, scale: 1.4 * K.size, glow: 0.6,
        onHit: (t, x, y) => (K.hit(t, 0.6, { knock: 40, frStacks: 1 }), puff(K.sc, "drop", K.el, x, y, 6), K.payAt(t, 0.4)) });
    K.snd("shoot");
  },
  toxicCloud(K) {
    const t = K.near(K.p.cx + K.p.facing * 90, K.p.cy, 260, 1)[0];
    const x = t ? t.body.x : K.p.cx + K.p.facing * 90, y = t ? t.body.y - t.body.h / 2 : K.p.cy;
    K.zone({ kind: "cloud", x, y, r: (K.evo ? 90 : 66) * K.size, t: 6, el: K.el, dmg: K.B * 0.18, tick: 0.5, pay: !0 });
    for (let i = 0; i < 4; i++) puff(K.sc, "mist", K.el, x + rnd(-30, 30), y + rnd(-20, 20), 8);
    K.snd("magic");
  },
  rot(K) {
    const ts = K.near(K.p.cx, K.p.cy, 300, K.evo ? 3 : 1);
    for (const t of ts) {
      PAY.armor({ ...K, pays: [] }, t.body.x, t.body.y - t.body.h / 2, 1);
      K.hit(t, 1);
      K.payAt(t);
      puff(K.sc, "bubble", K.el, t.body.x, t.body.y - t.body.h / 2, 10);
    }
    K.snd("magic");
  },
  bog(K) {
    const x = K.p.cx + K.p.facing * 50, y = K.gy(x, K.p.body.y - 4);
    K.zone({ kind: "pool", x, y, r: (K.evo ? 110 : 84) * K.size, t: 8, el: K.el, dmg: K.B * 0.12, tick: 0.5, slow: 1, bubbles: 1, pay: !0 });
    puff(K.sc, "drop", K.el, x, y - 6, 18);
    K.snd("magic");
  },
  plague(K) {
    DEL.bog(K);
    DEL.toxicCloud(K);
  },
  lightSpear(K) {
    castFx(K);
    const n = K.evo ? 3 : 1;
    for (let i = 0; i < n; i++)
      proj(K, { spr: "vp_spear", x: handX(K), y: handY(K), ang: aimAng(K) + (i - (n - 1) / 2) * 0.1, speed: 560, life: 1, r: 8, pierce: 99, scale: 1.6 * K.size, glow: 1.6,
        onHit: (t, x, y) => (K.hit(t, 1.1, { knock: 140 }), PAY.cross({ ...K, pays: [] }, x, y, 0.5), K.payAt(t, 0.5)) });
    K.snd("magic");
  },
  healLight(K) {
    const sc = K.sc, c = palOf(K.el ?? "light");
    K.p.heal(K.p.maxHp * (K.evo ? 0.32 : 0.2));
    K.p.statuses.clear("poison");
    K.p.statuses.clear("burn");
    FXP.play(sc, "light", "heal", K.p.cx, K.p.body.y, { depth: 29 }) || (pillar(sc, K.p.cx, K.p.body.y, c, 20, 600), ring(sc, K.p.cx, K.p.body.y - 4, 70, c[1], 500));
    PFX.play(sc, "light", "burst", 1, K.p.cx, K.p.cy - 6);
    puff(sc, "star", K.el ?? "light", K.p.cx, K.p.body.y - 6, 10);
    for (const t of K.tin(K.p.cx, K.p.cy, 130)) (K.applyEl(t, "light"), K.payAt(t, 0.5));
    K.snd("heal");
  },
  flashBang(K) {
    const sc = K.sc, c = palOf(K.el ?? "light");
    // 섬광: 화면을 하얗게 덮지 않고 — 손에서 화면 끝까지 뻗는 빛살 24줄 + 큰 빛 터짐 + 고리 둘
    rays(sc, K.p.cx, K.p.cy - 6, 320, c[1], 24);
    PFX.play(sc, "light", "burst", FXP.ready("light") ? 4 : 1, K.p.cx, K.p.cy - 6); // (예전 그림) 큰 터짐은 첫 장이 흰 기둥처럼 보여 중간 크기로
    ring(sc, K.p.cx, K.p.cy - 6, 120, c[1], 420);
    ring(sc, K.p.cx, K.p.cy - 6, 70, c[2], 320);
    const cam = sc.cameras.main;
    for (const t of K.trect(cam.scrollX, cam.scrollX + 640, -9999, 9999)) (t.statuses.apply({ type: "stun", chance: 1, dur: K.evo ? 2.2 : 1.5 }, 0), K.hit(t, 0.5, { knock: 0 }), K.payAt(t, 0.4));
    K.snd("levelup");
  },
  judgment(K) {
    const sc = K.sc, c = palOf(K.el);
    const n = K.evo ? 6 : 4;
    const ts = K.near(K.p.cx, K.p.cy, 360, n);
    for (let i = 0; i < n; i++) {
      const t = ts[i];
      const x = t ? t.body.x : K.p.cx + K.p.facing * (50 + i * 40);
      const gy = K.gy(x, (t ? t.body.y : K.p.body.y) - 8);
      const warn = track(sc, sc.add.image(x, gy, "vt_sigil").setTint(c[2]).setDepth(9).setScale(0.9, 0.25).setAlpha(0.8));
      sc.tweens.add({ targets: warn, angle: 180, duration: 400 + i * 120 });
      sc.time.delayedCall(360 + i * 120, () => {
        warn.destroy();
        pfxEl(K.el) === "light" && FXP.play(sc, "light", "strike", x, gy);
        pillar(sc, x, gy, c, 14 * K.size, 480);
        rays(sc, x, gy - 10, 40, c[0], 8);
        puff(sc, "star", K.el, x, gy - 20, 12);
        for (const u of K.trect(x - 18 * K.size, x + 18 * K.size, gy - 220, gy + 4)) (K.hit(u, 1.5, { stagger: 0.5, knock: 60 }), K.payAt(u, 0.5));
        sc.fx.shake(3);
        K.snd("lightning", 0.8);
      });
    }
  },
  shadowOrb(K) {
    castFx(K);
    const n = K.evo ? 3 : 1;
    for (let i = 0; i < n; i++)
      proj(K, { spr: "vp_orb", x: handX(K), y: handY(K), ang: aimAng(K) + (i - (n - 1) / 2) * 0.5, speed: 220, life: 2.6, r: 9, homing: 3, scale: 1.4 * K.size, glow: 1.8, noTerrain: !0, spin: 6,
        onHit: (t) => K.hit(t, 1.2, { knock: 60 }), onEnd: (x, y) => payAll(K, x, y) });
    K.snd("magic");
  },
  soulDrain(K) {
    const ts = K.near(K.p.cx, K.p.cy, 260, K.evo ? 3 : 1);
    for (const t of ts) {
      tether(K, t, 420);
      const d = K.hit(t, 1.5, { stagger: 0.4 });
      K.p.heal(d * 0.3);
      K.payAt(t);
    }
    K.snd("magic");
  },
  curseMark(K) {
    const ts = K.near(K.p.cx, K.p.cy, 320, K.evo ? 3 : 1);
    for (const t of ts) {
      PAY.curse({ ...K, pays: [] }, t.body.x, t.body.y - t.body.h / 2, K.evo ? 1.6 : 1.35);
      K.payAt(t);
    }
    K.snd("magic");
  },
  blackHole(K) {
    const sc = K.sc, c = palOf(K.el);
    const t0 = K.near(K.p.cx + K.p.facing * 110, K.p.cy, 260, 1)[0];
    const x = t0 ? t0.body.x : K.p.cx + K.p.facing * 110, y = t0 ? t0.body.y - t0.body.h / 2 : K.p.cy - 10;
    const core = track(sc, sc.add.circle(x, y, 9 * K.size, 0x000000).setDepth(29), 6);
    const halo = track(sc, sc.add.image(x, y, "vx_ring").setTint(c[3]).setDepth(28).setScale(0.6 * K.size), 6);
    const R0 = 100 * K.size, he = pfxEl(K.el), hole = FXP.play(sc, "dark", "hole", x, y + 62 * FXT.size(), { depth: 28, dur: 99, tint: he === "dark" ? null : PFX.PAL5[he][2] });
    hole && (track(sc, hole, 6), core.setVisible(!1), halo.setVisible(!1));
    K.ent({ dur: K.evo ? 4 : 3, upd: (e, dt) => {
      halo.setRotation(halo.rotation + dt * 4).setScale((0.6 + Math.sin(sc.time.now / 90) * 0.06) * K.size);
      // 빨려드는 알갱이 (도트 2칸)
      for (let k = 0; k < 2; k++) {
        const a = rnd(0, 6.28), r = rnd(40, R0);
        const s = sc.add.image(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, "vx_px").setTint(k % 2 ? c[1] : c[2]).setDepth(28).setScale(1).setRotation(a);
        sc.tweens.add({ targets: s, x, y, scaleX: 3, scaleY: 0.5, duration: 380, ease: "Quad.easeIn", onComplete: () => s.destroy() });
      }
      for (const t of K.tin(x, y, R0)) t.kind !== "boss" && (t.body.vx += Math.sign(x - t.body.x) * 1000 * dt);
      e.tk = (e.tk ?? 0) - dt;
      if (e.tk <= 0) {
        e.tk = 0.5;
        for (const t of K.tin(x, y, 40 * K.size)) K.hit(t, 0.6, { knock: 0, noCrit: !0 });
      }
    }, end: () => (core.destroy(), halo.destroy(), hole?.destroy(), PFX.play(sc, he, "burst", FXP.ready(he) ? 3 : 2, x, y), payAll(K, x, y)) });
    K.snd("magic");
  },
  heartNova(K) {
    const c = Math.round(K.p.maxHp * 0.15);
    K.p.hp = Math.max(1, K.p.hp - c);
    K.sc.fx.number(K.p.cx, K.p.body.y - 30, `-${c}`, "#ff5a4a");
    payAll(K, K.p.cx, K.p.cy);
    for (const t of K.tin(K.p.cx, K.p.cy, 120)) K.hit(t, 4, { knock: 400, heavy: !0 });
    K.snd("explosion");
  },
};

// ── 마법 시전 진입점 ────────────────────────────────
// ids: 섞인 마법 id 목록 (첫째가 전달 방식). 같은 id 두 개면 진화.
export function castMagic(K, ids) {
  const first = ids[0];
  const D = MAGIC[first];
  if (!D) return;
  K.evo = ids.length > 1 && ids.every((x) => x === first);
  const uniq = [...new Set(ids)];
  const s = uniq.length > 1 ? 0.85 : K.evo ? 1.35 : 1;
  K.pays = uniq.map((id) => [MAGIC[id].pay, id === first ? s : 0.9]);
  // 착탄 효과를 맞은 적 위치에 실행 (스로틀)
  const extra = uniq.slice(1).map((id) => MAGIC[id].pay);
  let budget = 6;
  K.payAt = (t, m = 1) => {
    if (!extra.length || budget <= 0 || !t || t.dead) return;
    budget--;
    for (const k of extra) PAY[k]?.({ ...K, pays: [] }, t.body.x, t.body.y - t.body.h / 2, 0.6 * m);
  };
  const S = K.spec;
  if (S && S.emit && S.emit !== first) {
    // 설명대로: 언제, 어떤 모양으로 재료 마법이 섞이는지
    const em = S.emit;
    K.pays = [[D.pay, s]];
    const fire = (x, y, m = 1) => budget-- > 0 && emitFx(K, em, x, y, aimAng(K), S.pat, S.n, S.m, m);
    if (S.when === "end" || S.when === "kill") K.pays.push(["__emit", 1]);
    K.payAt = S.when === "hit" || S.when === "tick" || S.when === "during" ? (t, m = 1) => t && !t.dead && fire(t.body.x, t.body.y - t.body.h / 2, 0.8 * m) : () => {};
    K.emitEnd = (x, y) => fire(x, y, 1);
    if (S.when === "start") fire(handX(K), handY(K), 1);
    S.when === "during" && S.pat === "forward" && (S.pat = "target");
    if (S.when === "during" || S.when === "tick")
      for (let i = 1; i <= (S.n ? 1 : 5); i++)
        K.sc.time.delayedCall(i * 420, () => {
          const f = K.focus?.();
          f && !K.p.dead && fire(f.x, f.y, 0.7);
        });
  }
  DEL[D.del](K);
}
// 스킬·무기에 마법 착탄을 싣는 용도
export function payloadOf(magicId) {
  return MAGIC[magicId]?.pay ?? null;
}

// ── 설명 해석 결과로 마법 형태를 뿜기 ───────────────
function orbitEmit(K, mid, n, dur) {
  const P = EPROJ[mid];
  const c = palOf(K.el);
  const orbs = [];
  for (let i = 0; i < n; i++) orbs.push(K.sc.add.image(K.p.cx, K.p.cy, P?.spr && !P.bolt ? P.spr : "vp_orb").setTint(c[2]).setDepth(28).setScale(1.1));
  const glows = orbs.map(() => K.sc.add.image(K.p.cx, K.p.cy, "vx_px").setVisible(!1));
  const cd = new Map();
  K.ent({ dur, upd: (e, dt) => {
    e.a = (e.a ?? 0) + dt * 5;
    orbs.forEach((o, i) => {
      const a = e.a + (i / n) * Math.PI * 2, x = K.p.cx + Math.cos(a) * 40, y = K.p.cy + Math.sin(a) * 32;
      o.setPosition(x, y).setRotation(a + Math.PI / 2);
      glows[i].setPosition(x, y);
      trailEl(K.sc, K.el, x, y);
      for (const t of K.tin(x, y, 11)) {
        if ((cd.get(t) ?? 0) > 0) continue;
        cd.set(t, 0.4);
        K.hit(t, 0.45, { knock: 90 });
      }
    });
    for (const [k, v] of cd) cd.set(k, v - dt);
  }, end: () => (orbs.forEach((o) => o.destroy()), glows.forEach((o) => o.destroy())) });
}
export function emitFx(K, mid, x, y, ang, pat, n, m = {}, scale = 1) {
  if (!mid || !MAGIC[mid]) return;
  const sc = K.sc;
  const c = palOf(K.el);
  if (pat === "orbit") return orbitEmit(K, mid, n ?? 3, 3);
  const P = EPROJ[mid];
  if (P) {
    const N = n ?? (pat === "radial" ? 6 : pat === "fan" || pat === "down" ? 3 : 1);
    for (let i = 0; i < N; i++) {
      let a = ang, sx = x, sy = y, life = m.long ? 1.4 : 0.9;
      const homing = P.homing || m.homing || pat === "homing" ? 3 : 0;
      if (pat === "target") {
        const t = K.near(x, y, 160, N)[i % Math.max(1, K.near(x, y, 160, N).length)];
        t && (a = Math.atan2(t.body.y - t.body.h / 2 - y, t.body.x - x));
      } else if (pat === "radial") a = (i / N) * Math.PI * 2 + ang;
      else if (pat === "fan") a = ang + (i - (N - 1) / 2) * 0.24;
      else if (pat === "down") ((a = Math.PI / 2 + (i - (N - 1) / 2) * 0.3), (sy = y - 40));
      else if (pat === "up") {
        sx = x + (i - (N - 1) / 2) * 18;
        sy = K.gy(sx, y) + 6;
        a = -Math.PI / 2;
        life = 0.35;
        sc.fx.anim(parts(K.el)[0] === "ice" ? "icespike" : "rockspike", sx, sy - 22, { tint: c[1], depth: 24 });
      }
      if (P.bolt) {
        const t = P.chain ? K.near(sx, sy, 200, 1)[0] : null;
        let x1 = sx + Math.cos(a) * 200, y1 = sy + Math.sin(a) * 200, hit = t;
        if (!hit) {
          for (let d = 10; d < 200; d += 8) {
            const u = K.tin(sx + Math.cos(a) * d, sy + Math.sin(a) * d, 8)[0];
            if (u) {
              hit = u;
              x1 = u.body.x;
              y1 = u.body.y - u.body.h / 2;
              break;
            }
          }
        } else ((x1 = t.body.x), (y1 = t.body.y - t.body.h / 2));
        bolt(sc, sx, sy, x1, y1, c, 2, 200);
        puff(sc, "spark", K.el, x1, y1, 8);
        hit && (K.hit(hit, 0.5 * scale, { knock: 60, stagger: 0.25 }), P.chain && PAY.shock(K, x1, y1, 0.6));
        continue;
      }
      const go = () =>
        proj(K, {
          spr: P.spr, x: sx, y: sy, ang: a, speed: P.speed, life, r: 7, pierce: P.pierce || m.pierce ? 99 : 0, homing, grav: P.grav ?? 0, scale: 1.15, glow: 1,
          noTerrain: pat === "up",
          onHit: (t, xx, yy) => {
            K.hit(t, 0.5 * scale, { knock: 80, frStacks: P.ice ? 2 : 0 });
            P.poison && t.statuses.apply({ type: "poison", chance: 1, dur: 4, power: 0.25 }, K.B);
            m.freeze && (t._frIce = (t._frIce ?? 0) + 3);
            puff(sc, "spark", K.el, xx, yy, 5);
          },
          onEnd: P.boom ? (xx, yy) => PAY.blast(K, xx, yy, 0.55 * scale) : (xx, yy) => impact(sc, K.el, xx, yy, 0.4),
        });
      pat === "forward" && i > 0 ? sc.time.delayedCall(i * 90, go) : go();
    }
    return;
  }
  const key = MAGIC[mid].pay;
  if (pat === "leave" && (mid === "M12" || mid === "M22" || mid === "M24" || mid === "M02")) {
    if (mid === "M12") ballAt(K, x, y);
    else K.zone({ kind: mid === "M24" ? "pool" : "cloud", x, y: mid === "M24" ? K.gy(x, y) : y, r: 60, t: 4, el: K.el, dmg: K.B * 0.18, tick: 0.45, slow: mid === "M24" });
    return;
  }
  if (pat === "radial" && (n ?? 1) > 1) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      PAY[key]?.(K, x + Math.cos(a) * 44, y + Math.sin(a) * 30, 0.55 * scale);
    }
    return;
  }
  PAY[key]?.(K, x, y, 0.8 * scale);
}
function ballAt(K, x, y) {
  const sc = K.sc, c = palOf(K.el);
  const core = track(sc, sc.add.image(x, y - 20, "vp_orb").setTint(c[2]).setDepth(28).setScale(1.6), 6);
  K.ent({ dur: 4, upd: (e, dt) => {
    core.setRotation(core.rotation + dt * 6);
    puff(sc, "spark", K.el, x + rnd(-8, 8), y - 20 + rnd(-8, 8), 1);
    e.tk = (e.tk ?? 0) - dt;
    if (e.tk <= 0) {
      e.tk = 0.45;
      for (const t of K.tin(x, y - 20, 80).slice(0, 3)) (bolt(sc, x, y - 20, t.body.x, t.body.y - t.body.h / 2, c, 2, 160), K.hit(t, 0.35, { knock: 20, noCrit: !0 }));
    }
  }, end: () => core.destroy() });
}

// ── 베기 궤적 ───────────────────────────────────────
export function slash(sc, x, y, r, a0, a1, el, w = 7, dur = 200) {
  // ② 2-6: 융합 스킬 칼빛도 새 칼빛(skillfx.js)으로 — 날 재질 색 · 속성 5단계 · 띠 네 겹
  return SKF.slash(sc, x, y, r, a0, a1, { pal: el ? pal5(el) : void 0, w: Math.max(4, w), d: dur / 1000 });
  const c = el ? palOf(el) : [0xffffff, 0xf4f0ff, 0xc8c8f0, 0x5a5878];
  const g = track(sc, FXL.g(sc).setDepth(30).setPosition(x, y));
  const n = 22;
  const W = w * 1.6;
  const band = (rr, ww, col, alpha, taper = 1) => {
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n;
      const t0 = a0 + (a1 - a0) * u0, t1 = a0 + (a1 - a0) * u1;
      const k = Math.pow(Math.sin(u1 * Math.PI * 0.92 + 0.08), taper);
      const w0 = ww * Math.pow(Math.sin(u0 * Math.PI * 0.92 + 0.08), taper), w1 = ww * k;
      g.fillStyle(col, alpha * (0.25 + u1 * 0.75));
      g.fillPoints([
        { x: Math.cos(t0) * rr, y: Math.sin(t0) * rr },
        { x: Math.cos(t1) * rr, y: Math.sin(t1) * rr },
        { x: Math.cos(t1) * (rr - w1), y: Math.sin(t1) * (rr - w1) },
        { x: Math.cos(t0) * (rr - w0), y: Math.sin(t0) * (rr - w0) },
      ], !0);
    }
  };
  band(r + W * 0.35, W * 1.9, c[3], 0.28, 0.7); // 바깥 번짐
  band(r, W, c[2], 0.85); // 본체
  band(r - W * 0.12, W * 0.55, c[1], 0.95, 1.3); // 밝은 심
  g.lineStyle(2, c[0], 1).beginPath();
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n;
    i ? g.lineTo(Math.cos(t) * r, Math.sin(t) * r) : g.moveTo(Math.cos(t) * r, Math.sin(t) * r);
  }
  g.strokePath();
  sc.tweens.add({ targets: g, alpha: 0, scaleX: 1.08, scaleY: 1.08, duration: dur * 1.25, ease: "Quad.easeIn", onComplete: () => g.destroy() });
  // 궤적 끝으로 튀는 불티
  const e = em(sc, "streak", el);
  for (let i = 0; i < 6; i++) {
    const t = a0 + (a1 - a0) * (0.4 + i * 0.1);
    e.emitParticleAt(x + Math.cos(t) * r, y + Math.sin(t) * r, 1);
  }
  const ex = x + Math.cos(a1) * r, ey = y + Math.sin(a1) * r;
  puff(sc, "spark", el, ex, ey, 6);
  el && trailEl(sc, el, ex, ey);
}
export function trail(sc, el, x, y) {
  trailEl(sc, el, x, y);
}
