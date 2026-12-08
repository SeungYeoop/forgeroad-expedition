// ④ 스포어캡 보스: 포자 군주 미코 — 갓을 쓴 거인 버섯 (키 ≈180px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발끝 = 그림 맨 아래 줄
//   구조: 뿌리처럼 갈라진 굵은 다리 둘 · 섬유질 대(몸통) · 대에 걸린 처진 턱받이(고리 막)
//         대 위쪽에 얼굴: 움푹 팬 눈구멍 둘(속에서 흐린 녹빛) · 갈라진 입
//         거대한 갓(폭 ≈200px): 둥근 등 · 사마귀 같은 흰 비늘 점 · 갓 끝이 아래로 말림 · 갓 밑 주름(빽빽한 줄)
//         섬유를 꼬아 만든 긴 팔 둘 · 실뿌리 같은 손가락
//   빛깔: 갓 = 녹슨 적갈색 → 가장자리 노란 갈색 · 대 = 상아빛 섬유 · 주름 = 분홍 잿빛 · 포자 빛 = 흐린 연두
import { sculpt, mat, ellR, capF, polyF, U, minus } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const CAP = mat([0x0c0806, 0x1a100a, 0x2a1a10, 0x3a2416, 0x4a2e1c, 0x5a3a24, 0x6c482e], { tex: "leather", amp: 0.9 });
const CAPE = mat([0x140e08, 0x2a1e10, 0x423018, 0x5a4220, 0x70542a, 0x846636, 0x987844], { tex: "leather", amp: 0.8 });
const WART = mat([0x1a1814, 0x302c26, 0x48433a, 0x605a4e, 0x787062, 0x908676, 0xa49a88], { tex: "clay", amp: 0.8 });
const GILL = mat([0x1a1012, 0x30202a, 0x483238, 0x60464a, 0x7a5c5e, 0x947474, 0xae8e8a], { tex: "wood", amp: 0.8, dir: 0 });
const STALK = mat([0x1a1610, 0x36302a, 0x544c40, 0x726858, 0x908470, 0xaca08a, 0xc8bca4], { tex: "wood", amp: 0.7, dir: 1.57 });
const STALKF = mat([0x0e0c08, 0x1e1a14, 0x302a22, 0x423a30, 0x544a3e, 0x665a4c, 0x786a5a], { tex: "wood", amp: 0.6, dir: 1.57 });
const RING = mat([0x1e1a14, 0x3c362c, 0x5a5244, 0x786e5c, 0x968a74, 0xb2a68e, 0xccc0a8], { tex: "cloth", amp: 0.4 });
const ROOT = mat([0x0e0a06, 0x1e160e, 0x302216, 0x42301e, 0x564028, 0x6a5032, 0x7e603e], { tex: "wood", amp: 0.8, dir: 1.2 });
const MOLD = mat([0x0c140a, 0x1a2a14, 0x2a401e, 0x3c562a, 0x506c36, 0x668444, 0x7e9c56], { tex: "leaf", amp: 0.7 });
const GLOWM = mat([0x1a2a10, 0x34501e, 0x50762e, 0x6e9c40, 0x90c058, 0xb4dc7c, 0xdaf4aa]);

export const KK = 0.8;
const DW = 340, DH = 290, G = DH - 1, AX = 170;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · rot · piv · crouch · legs [[발 x, 들림] 앞 · 뒤] · capT 갓 기울기 · capS 갓 눌림(+ 납작 · - 부풂)
//    aF/aB 팔 [어깨 각, 팔꿈치 각] (0 = 아래로, + = 앞으로) · grip 손 오므림 · puff 포자 내뿜기(0~1)
//    mouth 입 · glow 눈 · 주름 빛 · rage · hurt · shut
export function mikoFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? KK, ax: AX });
  const cr = p.crouch ?? 0, b = (p.bob ?? 0) + cr * 20;
  const R0 = rotp(p.piv ?? [AX, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const gl = p.glow ?? 0.4, GL = gl > 0.6 || p.rage ? GLOWM : MOLD;
  // 팔 하나: 어깨 → 팔꿈치 → 손목 → 손가락 실뿌리
  const arm = (sh, ang, far) => {
    const [a0, a1] = ang, l1 = 46, l2 = 44;
    const el = [sh[0] + Math.sin(a0) * l1, sh[1] + Math.cos(a0) * l1], wr = [el[0] + Math.sin(a0 + a1) * l2, el[1] + Math.cos(a0 + a1) * l2];
    const M = far ? STALKF : STALK;
    S.add(U(C(sh, el, far ? 9 : 11, 8), C(el, wr, 8, 6)), M, { h: far ? 6 : 9, lift: far ? 0 : 4 });
    // 꼬인 섬유 줄
    far || S.carve((x, y) => [0.25, 0.5, 0.75].some((u) => C([lerp(sh[0], el[0], u) - 3, lerp(sh[1], el[1], u) - 2], [lerp(sh[0], el[0], u) + 3, lerp(sh[1], el[1], u) + 3], 0.8, 0.8)(x, y)), 0.9);
    const g = p.grip ?? 0, ha = a0 + a1;
    for (let k = 0; k < 4; k++) {
      const fa = ha + (k - 1.5) * (0.35 - g * 0.25), L0 = 20 - Math.abs(k - 1.5) * 3 - g * 6;
      const tip = [wr[0] + Math.sin(fa) * L0, wr[1] + Math.cos(fa) * L0], mid = [wr[0] + Math.sin(fa) * L0 * 0.5 + Math.cos(fa) * (2 + g * 4), wr[1] + Math.cos(fa) * L0 * 0.5];
      S.add(U(C(wr, mid, 3.4, 2.6), C(mid, tip, 2.6, 1)), far ? STALKF : ROOT, { h: 2, lift: far ? 0 : 6 });
    }
    S.add(E(wr[0], wr[1], 8, 7), M, { lift: far ? 0 : 5, h: 5 });
    return wr;
  };
  // ── 먼 팔 ──
  arm([AX - 16, 156], p.aB ?? [0.3, 0.2], 1);
  // ── 다리 (뿌리처럼 갈라짐) ──
  const legs = p.legs ?? [[0, 0], [0, 0]];
  const leg = (hx, lf, far) => {
    const fx = hx + lf[0], fy = G - lf[1] - b, kn = [hx + 6 + lf[0] * 0.4, 222 - lf[1] * 0.5];
    const M = far ? STALKF : ROOT;
    S.add(U(C([hx, 196], kn, far ? 15 : 18, 14), C(kn, [fx, fy - 8], 14, 12)), M, { h: far ? 9 : 12 });
    // 땅을 움켜쥔 실뿌리
    for (const [dx, dy, r] of [[18, 2, 4], [8, 6, 3.5], [-14, 3, 4], [-24, 6, 2.6], [26, 7, 2.4]]) S.add(C([fx + dx * 0.3, fy - 6], [fx + dx, fy + dy * 0.2], r, 1.2), M, { lift: far ? 0 : 3, h: 3 });
    far || S.paint((x, y) => { const q = T(kn[0] - 4, kn[1] + 4); const r = Math.hypot(x - q[0], y - q[1]); return r < 8 && Math.sin(x * 1.3 + y * 0.4) * Math.cos(y * 1.1 - x * 0.3) > r / 8 - 0.3; }, MOLD);
  };
  leg(AX - 18, legs[1], 1);
  // ── 대 (몸통): 아래 넓고 위로 좁아짐 · 섬유 결 ──
  S.add(Pl([[AX - 40, 210], [AX - 30, 176], [AX - 26, 140], [AX - 22, 100], [AX + 22, 100], [AX + 26, 140], [AX + 32, 176], [AX + 42, 210]]), STALK, { h: 24 });
  S.add(E(AX - 4, 186, 36, 24), STALK, { blend: 8, h: 6 });
  S.add(E(AX, 200, 40, 18), STALK, { blend: 8, h: 6 });
  for (let i = 0; i < 7; i++) { const x = AX - 26 + i * 8.5; S.carve(C([x, 104], [x + (i - 3) * 1.2, 206], 0.8, 1), 0.9); }
  // 이끼 · 곰팡이 얼룩
  const mh = (x, y) => { const v = Math.sin(x * 0.9 + Math.sin(y * 0.7) * 2) * Math.cos(y * 0.8 + Math.sin(x * 0.5) * 2); return v; };
  S.paint((x, y) => { const q = T(AX - 22, 190); const d = Math.hypot(x - q[0], (y - q[1]) * 1.3); return d < 16 && mh(x, y) > (d / 16) * 0.9 - 0.2; }, MOLD);
  // ── 가까운 다리 ──
  leg(AX + 14, legs[0], 0);
  // ── 턱받이 (고리 막): 대를 두른 처진 막 · 찢긴 가장자리 ──
  const ringPts = [];
  for (let i = 0; i <= 12; i++) { const u = i / 12, x = AX - 42 + u * 84; ringPts.push([x, 146 + Math.sin(u * Math.PI) * 10 + (i % 2 ? 6 : 0) + (i === 5 ? 8 : 0)]); }
  S.add(Pl([[AX - 30, 140], [AX + 30, 140], ...ringPts.reverse()]), RING, { lift: 3, h: 5 });
  for (let i = 1; i < 6; i++) S.carve(C([AX - 30 + i * 10, 144], [AX - 32 + i * 11, 156], 0.8, 0.6), 0.8);
  // ── 얼굴: 눈구멍 둘 · 갈라진 입 ──
  S.carve(E(AX + 8, 124, 6, 4.5, -0.1), 4), S.carve(E(AX - 10, 124, 5, 4, 0.1), 3.5);
  const mo = p.mouth ?? 0;
  S.carve(Pl([[AX - 8, 134], [AX + 12, 133], [AX + 10, 135 + mo * 6], [AX - 6, 136 + mo * 5]]), 3);
  // ── 갓 ──
  const ct = p.capT ?? 0, cs = p.capS ?? 0, cy = 80 - cs * 4, ry = 50 * (1 - cs * 0.25), rx = 106 * (1 + cs * 0.08);
  const CT = (x, y) => { const c = Math.cos(ct), s = Math.sin(ct), dx = x - AX, dy = y - 96; return [AX + dx * c - dy * s, 96 + dx * s + dy * c]; };
  const capPts = [];
  for (let i = 0; i <= 30; i++) { const a = Math.PI + (i / 30) * Math.PI, j = 1 + Math.sin(i * 1.7) * 0.025 + Math.sin(i * 0.6 + 1) * 0.04, x = AX + Math.cos(a) * rx * (1 + Math.sin(i * 2.3) * 0.015), y = cy + Math.sin(a) * ry * j; capPts.push(CT(x, y)); }
  // 말린 갓 끝 · 밑면
  const rimR = CT(AX + rx + 4, cy + 14), rimL = CT(AX - rx - 4, cy + 14);
  const under = [rimR, CT(AX + rx * 0.6, cy + 26), CT(AX, cy + 32), CT(AX - rx * 0.6, cy + 26), rimL];
  // 주름 (밑면)
  S.add(Pl([CT(AX - rx * 0.9, cy + 6), CT(AX + rx * 0.9, cy + 6), ...under.slice(1, 4)].reverse()), GILL, { lift: 6, h: 6 });
  S.carve((x, y) => { for (let k = -12; k <= 12; k++) { const q0 = T(...CT(AX + k * 7, cy + 6)), q1 = T(...CT(AX + k * 2.5, cy + 32)); if (capF(q0, q1, 0.7, 0.7)(x, y)) return !0; } return !1; }, 1.2);
  gl > 0.5 && S.paint((x, y) => { for (let k = -10; k <= 10; k += 2) { const q0 = T(...CT(AX + k * 7, cy + 8)), q1 = T(...CT(AX + k * 4, cy + 22)); if (capF(q0, q1, 0.8, 0.8)(x, y)) return !0; } return !1; }, GLOWM);
  S.add(Pl([...capPts, rimR, CT(AX + rx * 0.55, cy + 9), CT(AX - rx * 0.55, cy + 9), rimL]), CAP, { lift: 10, h: 34 });
  // 갓 갈라진 금 (마른 껍질)
  S.carve((x, y) => [[-70, 46, -40, 60], [-20, 34, -8, 52], [30, 38, 50, 58], [64, 54, 82, 72], [-52, 70, -76, 78]].some(([a, b0, c, d]) => capF(T(...CT(AX + a, b0 + 6)), T(...CT(AX + c, d + 6)), 0.9, 0.7)(x, y)), 1.6);
  // 가장자리 띠 · 말린 끝
  S.paint((x, y) => { const q = T(...CT(AX, cy + 6)); const dx = (x - q[0]) / (rx + 6), dy = (y - q[1]) / (ry + 12); const d = dx * dx + dy * dy; return d > 0.62 && d < 1.2; }, CAPE);
  S.add(E(...CT(AX + rx - 2, cy + 10), 9, 7, 0.4 + ct), CAPE, { blend: 4, h: 4 });
  S.add(E(...CT(AX - rx + 2, cy + 10), 9, 7, -0.4 + ct), CAPE, { blend: 4, h: 4 });
  // 사마귀 비늘 점
  const warts = [[-60, 50, 9], [-28, 36, 11], [8, 32, 8], [40, 40, 10], [70, 54, 7], [-80, 64, 6], [-6, 52, 6], [24, 58, 5], [56, 68, 5], [-44, 62, 6], [86, 70, 4]];
  for (const [dx, y, r] of warts) S.add(E(...CT(AX + dx * 1.02, y + 10 - cs * 4 + (y - 70) * cs * -0.2), r * 0.6, r * 0.42, 0.1 + dx * 0.004), WART, { lift: 1, h: r * 0.25 });
  // 포자 내뿜기: 갓 밑에서 흐린 가루
  if ((p.puff ?? 0) > 0.2) for (let k = 0; k < 16; k++) { const q = T(...CT(AX - 80 + ((k * 53) % 160), cy + 30 + ((k * 7) % 5) * 5 * p.puff)); S.decal(q[0], q[1], k % 3 ? 0xb4dc7c : 0xdaf4aa); }
  // ── 가까운 팔 ──
  arm([AX + 22, 154], p.aF ?? [0.2, 0.25], 0);
  // ── 눈빛 ──
  if (!p.shut) {
    for (const [x, y] of [[AX + 8, 124], [AX - 10, 124]]) { const q = T(x, y); S.decal(q[0], q[1], p.rage ? 0xdaf4aa : 0x90c058); S.decal(q[0] + 1, q[1], 0x50762e); }
  }
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const T2 = Math.PI * 2, L = lerp;
const gait = (s, c, a, h) => [[s * a, Math.max(0, c) * h], [-s * a, Math.max(0, -c) * h]];
export const MIKO_ANIMS = {
  idle: [8, 5], move: [8, 8],
  slamW: [5, 8, !1], slam: [4, 12, !1],
  sporeW: [5, 8, !1], spore: [6, 10],
  handW: [5, 8, !1], hand: [4, 10, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function mikoPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  if (nm === "idle") return { bob: s * 0.8, capS: s * 0.04, aF: [0.2 + s * 0.04, 0.25], aB: [0.3 - s * 0.04, 0.2], glow: 0.4 + s * 0.1 };
  if (nm === "move") return { bob: -Math.abs(s) * 2.5, legs: gait(s, c, 16, 10), aF: [0.2 - s * 0.2, 0.3], aB: [0.3 + s * 0.2, 0.2], capT: s * 0.03 };
  // 갓 찍기: 몸을 뒤로 젖혀 갓을 듦 → 앞으로 꺾어 갓 끝으로 땅을 내리침
  if (nm === "slamW") return { rot: -0.16 * t, piv: [AX, G], capT: -0.12 * t, aF: [-0.6 * t, 0.4], aB: [-0.4 * t, 0.3], crouch: 0.1 * t, rage: 1, mouth: t };
  if (nm === "slam") return { rot: [0.3, 0.42, 0.4, 0.3][f], piv: [AX, G], capT: [0.25, 0.4, 0.38, 0.3][f], capS: [0.2, 0.4, 0.3, 0.1][f], aF: [1.2, 0.6], aB: [1.1, 0.5], crouch: [0.3, 0.5, 0.5, 0.4][f], rage: 1, mouth: 0.6 };
  // 포자 구름: 갓을 부풀림 → 쪼그라들며 내뿜음
  if (nm === "sporeW") return { capS: -0.3 * t, glow: 0.4 + t * 0.5, aF: [0.5 * t, 0.6], aB: [0.4 * t, 0.5], mouth: t * 0.6 };
  if (nm === "spore") return { capS: [0.3, 0.2, 0.1, 0.25, 0.15, 0.05][f], puff: 1, glow: 1, aF: [0.5, 0.6], aB: [0.4, 0.5], bob: (f % 2) * 1.5 };
  // 균사 손: 두 팔을 들어 → 땅에 손가락을 박음
  if (nm === "handW") return { aF: [L(0.2, 2.8, t), L(0.25, 0.2, t)], aB: [L(0.3, 2.6, t), 0.2], rot: -0.08 * t, piv: [AX, G], grip: t, rage: 1, mouth: t * 0.5 };
  if (nm === "hand") return { aF: [[1.6, 1.1, 1.0, 1.0][f], 0.6], aB: [[1.5, 1.0, 0.9, 0.9][f], 0.6], rot: [0.12, 0.2, 0.2, 0.18][f], piv: [AX, G], crouch: [0.3, 0.6, 0.6, 0.5][f], grip: 0, glow: 0.9, rage: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { capS: -0.3 * k, aF: [k * 2.4, 0.3], aB: [k * 2.2, 0.3], rot: -0.1 * k, piv: [AX, G], mouth: k, rage: f > 2, glow: 0.4 + k * 0.6, puff: k > 0.7 ? k : 0 }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, crouch: 1.6 * k, capT: 0.25 * k, rot: 0.1 * k, piv: [AX, G], aF: [0.1, 0.1], aB: [0.1, 0.1], shut: f > 1, legs: [[18 * k, 0], [-14 * k, 0]] }; }
  if (nm === "hurt") return { hurt: f === 0, rot: -0.05, piv: [AX, G], capT: -0.06, mouth: 0.5, aF: [0.5, 0.4] };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, shut: f > 8, crouch: 2 * k, capT: L(0, 0.5, k), capS: 0.4 * k, rot: L(0, 0.2, k), piv: [AX, G], aF: [0.1, 0.1], aB: [0.1, 0.1], puff: f > 3 && f < 10 ? 1 : 0, glow: Math.max(0, 0.6 - k), legs: [[20 * k, 0], [-16 * k, 0]] }; }
  return {};
}
export const pxMiko = {
  fw: Math.round(DW * KK), fh: Math.round(DH * KK), w: 90, h: 150,
  anims: MIKO_ANIMS,
  px: (nm, f, n) => mikoFrame(mikoPose(nm, f, n)),
};
