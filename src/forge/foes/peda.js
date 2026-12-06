// ④ 루트홀로우 보스: 뿌리 어미 에다 — 벽에 뿌리내린 나무 여인 (높이 ≈200px, 움직이지 않음)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥(뿌리 밑동) = 그림 맨 아래 줄
//   구조: 아래 = 굵은 줄기가 바닥으로 갈라져 뻗은 뿌리 발 · 허리부터 위 = 마른 여인의 상체가 줄기에서 솟아 나옴
//         나무껍질 살갗 (세로 결) · 앙상한 갈비 = 엉킨 뿌리 창살, 그 안에 호박빛 심장 (뿌리 매듭이 끊기면 창살이 벌어짐: open)
//         길고 마른 팔 둘 (손가락 = 잔뿌리 다발) · 머리칼 = 늘어진 잔뿌리 · 이끼 · 마른 잎
//         얼굴 = 껍질을 깎은 듯한 탈, 움푹한 눈에 호박빛 · 갈라진 입
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, c, t) => a + (c - a) * t;
const BARK = mat([0x0c0806, 0x1a120c, 0x2a1e14, 0x3c2c1e, 0x50402c, 0x66543c, 0x806c50], { tex: "fur", amp: 0.9, dir: 1.5 });
const BARKF = mat([0x080604, 0x100c08, 0x18120c, 0x201810, 0x2a2016, 0x32281c, 0x32281c], { tex: "fur", amp: 0.8, dir: 1.5 });
const SKIN = mat([0x1a1410, 0x2e241a, 0x463828, 0x5e4c36, 0x786448, 0x947e5e, 0xb09a78], { tex: "skin", amp: 0.5 });
const ROOT = mat([0x0e0a06, 0x1e160e, 0x302418, 0x443424, 0x5a4632, 0x725a42, 0x8c7254], { tex: "fur", amp: 0.7, dir: 0.4 });
const MOSS = mat([0x0a1206, 0x14220c, 0x203412, 0x2e481a, 0x3e5e24, 0x50742e, 0x688c3c], { tex: "leaf", amp: 1 });
const LEAF = mat([0x1a0e06, 0x36200c, 0x543414, 0x70481c, 0x8c5e26, 0xa8763a, 0xc49254], { tex: "leaf", amp: 0.9 });
const AMBER = mat([0x3a1404, 0x6a2806, 0xa04608, 0xd06a10, 0xf09428, 0xffbc54, 0xffe2a0], { spec: 0.9 });

export const EK = 0.86;
const DW = 230, DH = 270, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: lean 상체 숙임(+ 앞) · head 고개 · armN/armF {sh 어깨 각, el 팔꿈치 각, reach 뻗음, curl 손가락 오므림} · hair 머리칼 흔들림
//    open 갈비 창살 벌어짐(0~1) · glow 심장 빛(0~1) · mouth · eyes(0 감음 ~ 1) · hurt · wither 시듦(죽음)
export function edaFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? EK, ax: 100 }), b = p.bob ?? 0;
  const BL = (c) => mat([0x101010, c, c, c, c, c, c]);
  const M = p.block
    ? { bark: BL(0x66543c), barkF: BL(0x32281c), skin: BL(0x947e5e), root: BL(0x725a42), moss: BL(0x50742e), leaf: BL(0xa8763a), amber: BL(0xffbc54) }
    : { bark: BARK, barkF: BARKF, skin: SKIN, root: ROOT, moss: MOSS, leaf: LEAF, amber: AMBER };
  // 허리(줄기와 이어진 곳) 기준으로 상체를 숙임
  const WA = [96, 168], lean = p.lean ?? 0;
  const T = rotp(WA, lean * 0.5);
  const Tb = (x, y) => T([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...Tb(x, y), rx, ry, a + lean * 0.5);
  const C = (a, c, r1, r2) => capF(Tb(...a), Tb(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => Tb(...q)));

  // ── 먼 팔 (뒤) ──
  const arm = (far) => {
    const q = (far ? p.armF : p.armN) ?? {}, sh = q.sh ?? (far ? 0.9 : 1.2), el = q.el ?? 0.9, re = q.reach ?? 0, cu = q.curl ?? 0.4;
    const s0 = Tb(far ? 94 : 114, 92), L1 = 46 + re * 10, L2 = 44 + re * 16;
    const a1 = sh, a2 = sh - el + re * 0.6;
    const e0 = [s0[0] + Math.cos(a1) * L1, s0[1] + Math.sin(a1) * L1], h0 = [e0[0] + Math.cos(a2) * L2, e0[1] + Math.sin(a2) * L2];
    const m = far ? M.barkF : M.bark, lv = far ? 0 : 22;
    S.add(capF(s0, e0, 7, 5), m, { lift: lv, h: 5 });
    S.add(capF(e0, h0, 5, 3.6), m, { lift: lv, h: 4 });
    !p.block && !far && S.add(ellR(...e0, 5, 4), M.root, { lift: lv + 1, h: 3 }); // 팔꿈치 옹이
    // 손가락 = 잔뿌리 다발 (길고 굽음)
    for (let k = 0; k < 5; k++) {
      const a = a2 - 0.7 + k * 0.35 + cu * (k - 2) * -0.15, l = 16 + (k === 2 ? 8 : k % 2 ? 4 : 0) + re * 10;
      const m1 = [h0[0] + Math.cos(a) * l * 0.55, h0[1] + Math.sin(a) * l * 0.55], t1 = [m1[0] + Math.cos(a + cu) * l * 0.55, m1[1] + Math.sin(a + cu) * l * 0.55];
      S.add(U(capF(h0, m1, 2, 1.4), capF(m1, t1, 1.4, 0.5)), far ? M.barkF : M.root, { lift: lv + 1, h: 1.4 });
    }
  };
  arm(!0);

  // ── 줄기 · 뿌리 발 (움직이지 않음: 숙임과 무관) ──
  const trunk = polyF([[72, 140], [122, 140], [134, 200], [150, 240], [178, G], [30, G], [50, 236], [60, 196]]);
  S.add(trunk, M.bark, { h: 24, prof: "round" });
  const roots = [[[60, 230], [20, 252], [-4, G]], [[80, 240], [70, G - 4], [56, G]], [[130, 236], [168, 254], [214, G]], [[110, 244], [122, G - 2], [140, G]], [[140, 220], [186, 236], [226, G - 6]]];
  for (const [a, c, d] of roots) S.add(U(capF(a, c, 9, 6), capF(c, d, 6, 2)), M.root, { lift: 4, h: 5 });
  if (!p.block) {
    // 줄기 세로 골 · 이끼 · 옹이 구멍
    for (let k = 0; k < 6; k++) S.carve(capF([72 + k * 10, 160], [56 + k * 20, G - 4], 1, 1.4), 0.8);
    S.paint((x, y) => y > 222 && Math.sin(x * 0.13 + 1) * Math.sin(y * 0.19 + x * 0.05) > 0.3 && Math.sin(x * 0.9 + y * 0.7) > -0.5, M.moss);
    // 줄기 위쪽: 허리에서 흘러내린 껍질 치마 (줄기와 몸이 이어져 보이게)
    for (let k = 0; k < 8; k++) { const x = 72 + k * 7.5; S.add(capF([x, 150], [x - 6 + k * 2.2 + Math.sin(k * 2) * 3, 196 + (k % 3) * 9], 4.2, 2), k % 2 ? M.barkF : M.root, { lift: 3, h: 3 }); }
    S.carve(ellR(112, 206, 5, 8), 2.4);
  }

  // ── 상체: 마른 여인 (허리 → 가슴 → 어깨) ──
  S.add(U(Pl([[74, 168], [118, 168], [124, 130], [128, 98], [118, 84], [78, 84], [70, 100], [72, 136]]), E(98, 96, 28, 14)), M.skin, { h: 16, blend: 6 });
  // 갈비 창살 = 엉킨 뿌리, 그 안에 심장
  const op = p.open ?? 0, gl = p.glow ?? 0.5;
  S.add(E(100, 124, 15 + op * 3, 17 + op * 3), M.barkF, { lift: 2, h: 4 }); // 가슴 속 (어두운 굴)
  S.add(E(101, 124, 8 + op * 2, 10 + op * 2), M.amber, { lift: 3 + op * 4, h: 6 });
  !p.block && S.add(E(101, 120, 3, 3), mat(AMBER.ramp.map((c, i) => AMBER.ramp[Math.min(6, i + 2)])), { lift: 4 + op * 4, h: 2 });
  for (let k = 0; k < 5; k++) {
    const y = 110 + k * 7, sp = (8 + op * 12) * Math.sin((k / 4) * Math.PI * 0.9 + 0.3);
    // 왼쪽 · 오른쪽 갈비가 가운데서 엉킴 (벌어지면 바깥으로 젖혀짐)
    S.add(capF(Tb(84, y), Tb(100 - sp * 0.4, y + 3), 2.2, 1.6), M.root, { lift: 8, h: 2 });
    S.add(capF(Tb(118, y), Tb(102 + sp * 0.4, y + 3), 2.2, 1.6), M.root, { lift: 8, h: 2 });
  }
  if (!p.block) {
    S.tone(E(98, 140, 20, 10), -0.25);
    // 살갗 세로 껍질 결 · 쇄골 뿌리
    for (let k = 0; k < 5; k++) S.carve(C([80 + k * 8, 100], [78 + k * 9, 160], 0.6, 0.6), 0.5);
    S.add(C([80, 90], [116, 90], 2, 2), M.root, { lift: 9, h: 2 });
  }

  // ── 머리: 깎은 껍질 탈 · 움푹한 눈 · 갈라진 입 · 잔뿌리 머리칼 ──
  const hd = p.head ?? 0, HN = [100, 82];
  const hq = (x, y) => rotp(Tb(...HN), hd * 0.5)(Tb(x, y));
  const HE = (x, y, rx, ry, a = 0) => ellR(...hq(x, y), rx, ry, a + lean * 0.5 + hd * 0.5);
  S.add(C([98, 86], [100, 76], 6, 5), M.skin, { lift: 6, h: 4 }); // 목
  S.add(polyF([[90, 44], [110, 42], [118, 52], [120, 64], [114, 76], [104, 80], [94, 76], [88, 62], [86, 50]].map((q) => hq(...q))), M.skin, { lift: 8, h: 10, prof: "round" });
  // 머리칼: 정수리에서 뒤로 늘어진 잔뿌리 (흔들림)
  const hw = p.hair ?? 0;
  for (let k = 0; k < 9; k++) {
    const r0 = hq(88 + k * 3, 44 + Math.abs(k - 3) * 1.5), len = 50 + (k % 3) * 22 + (k === 4 ? 20 : 0);
    const sw = Math.sin(hw + k * 0.9) * 5, mid = [r0[0] - 16 - k * 1.5 + sw * 0.5, r0[1] + len * 0.45], end = [r0[0] - 22 - k * 2 + sw, r0[1] + len];
    S.add(U(capF(r0, mid, 2.6, 2), capF(mid, end, 2, 0.6)), k % 3 === 1 ? M.barkF : M.root, { lift: k % 2 ? 2 : 5, h: 2 });
    !p.block && k % 3 === 0 && S.add(ellR(end[0], end[1] - 4, 3.6, 2.2, 0.6), k % 2 ? M.leaf : M.moss, { lift: 6, h: 1.4 });
  }
  if (!p.block) {
    // 눈: 움푹 · 호박빛 (감으면 어두운 금)
    const ey = p.eyes ?? 1;
    for (const [x, y] of [[108, 58], [116, 59]]) {
      S.carve(HE(x, y, 3.2, 2.6), 2.2);
      const q = hq(x, y);
      ey > 0.3 ? S.decal(q[0], q[1], p.rage ? 0xffd070 : 0xf09428).decal(q[0] + 1, q[1], 0xffbc54) : S.decal(q[0], q[1], 0x0a0604);
    }
    // 광대 · 코 능선 · 입
    S.add(HE(117, 64, 3, 5, 0.2), M.skin, { lift: 9, h: 2 });
    const mo = p.mouth ?? 0, m0 = hq(110, 71), m1 = hq(118, 70 + mo * 2);
    S.carve(capF(m0, m1, 0.8 + mo * 1.6, 0.6 + mo * 1.2), 2 + mo * 2);
    // 이마 껍질 금 · 이끼 관
    S.carve(capF(hq(100, 46), hq(106, 56), 0.6, 0.4), 1);
    // 정수리에 엉긴 이끼 · 늘어진 이끼 가닥 두엇
    S.add(polyF([[86, 48], [92, 42], [100, 41], [108, 42], [114, 47], [106, 45], [96, 46]].map((q) => hq(...q))), M.moss, { lift: 10, h: 1.6 });
    for (const [x, l] of [[90, 18], [96, 26]]) S.add(capF(hq(x, 46), hq(x - 4, 46 + l), 1.4, 0.6), M.moss, { lift: 7, h: 1 });
    S.tone(HE(104, 50, 14, 6), 0.08);
  }
  // 어깨 · 가까운 팔
  S.add(E(114, 94, 9, 7), M.skin, { blend: 4, h: 4 });
  !p.block && S.tone(E(98, 166, 30, 8), -0.2);
  arm(!1);
  if (p.wither && !p.block) S.tone((x, y) => y < 200, -0.25 * p.wither);
  const out = S.render({ debug: p.debug, rim: !p.block });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
export const EDA_ANIMS = {
  idle: [8, 5],
  stabW: [5, 7, !1], stab: [4, 12, !1],
  whipW: [5, 8, !1], whip: [5, 14, !1],
  seedW: [5, 7, !1], seed: [4, 10, !1],
  squeezeW: [5, 7, !1], squeeze: [6, 9],
  roar: [8, 8, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 6, !1],
};
export function edaPose(nm, f, n, op = 0) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph);
  const B = { open: op, glow: 0.5 + op * 0.5 };
  if (nm === "idle") return { ...B, lean: s * 0.02, hair: ph, head: Math.sin(ph + 1) * 0.04, armN: { sh: 1.2 + s * 0.04, el: 0.9 }, armF: { sh: 0.9 - s * 0.04, el: 0.8 } };
  // 뿌리 찌르기: 두 손을 땅으로 내리꽂음
  if (nm === "stabW") return { ...B, lean: L(0, -0.12, t), hair: t * 2, head: -0.1 * t, armN: { sh: L(1.2, -0.9, t), el: L(0.9, -0.6, t), curl: 0.8 }, armF: { sh: L(0.9, -1.1, t), el: L(0.8, -0.5, t), curl: 0.8 }, rage: 1 };
  if (nm === "stab") return { ...B, lean: [0.1, 0.22, 0.22, 0.15][f], hair: 3 + f, head: 0.2, mouth: 0.6, armN: { sh: [0.4, 1.3, 1.4, 1.35][f], el: [0, 0.2, 0.2, 0.3][f], reach: 1, curl: 0 }, armF: { sh: [0.3, 1.2, 1.3, 1.3][f], el: 0.2, reach: 1, curl: 0 }, rage: 1 };
  // 채찍: 가까운 팔을 뒤로 젖혔다가 앞으로 후려침
  if (nm === "whipW") return { ...B, lean: L(0, -0.1, t), hair: t, armN: { sh: L(1.2, -1.6, t), el: L(0.9, 1.4, t), curl: 0.2 }, armF: { sh: 0.9, el: 0.8 }, rage: 1 };
  if (nm === "whip") return { ...B, lean: [0, 0.12, 0.16, 0.12, 0.06][f], hair: 2 + f, armN: { sh: [-0.6, 0.2, 0.5, 0.7, 0.9][f], el: [0.6, 0, -0.1, 0.2, 0.5][f], reach: [0.5, 1, 1, 0.8, 0.4][f], curl: 0 }, armF: { sh: 0.9, el: 0.8 }, mouth: 0.5, rage: 1 };
  // 씨앗: 머리칼을 털어 씨앗을 흩뿌림
  if (nm === "seedW") return { ...B, lean: L(0, -0.14, t), head: L(0, -0.3, t), hair: t * 3, armN: { sh: L(1.2, -0.4, t), el: 1.2 }, armF: { sh: L(0.9, -0.6, t), el: 1.2 } };
  if (nm === "seed") return { ...B, lean: [-0.1, 0.08, 0.14, 0.08][f], head: [-0.2, 0.2, 0.3, 0.1][f], hair: 6 + f * 2, armN: { sh: [-0.2, 0.6, 0.9, 1.1][f], el: 0.6, curl: 0 }, armF: { sh: [-0.4, 0.4, 0.8, 0.9][f], el: 0.6 }, mouth: 0.4 };
  // 조이기: 두 팔을 벌렸다가 끌어안듯 오므림 (땅의 뿌리가 조여 옴)
  if (nm === "squeezeW") return { ...B, lean: L(0, -0.08, t), armN: { sh: L(1.2, -0.3, t), el: L(0.9, -0.3, t), reach: t, curl: 0 }, armF: { sh: L(0.9, -0.5, t), el: L(0.8, -0.2, t), reach: t, curl: 0 }, mouth: 0.3 * t };
  if (nm === "squeeze") return { ...B, lean: 0.05 + s * 0.02, hair: ph, armN: { sh: 0.8 + s * 0.1, el: 1.6, curl: 1 }, armF: { sh: 0.6 + s * 0.1, el: 1.6, curl: 1 }, mouth: 0.3, rage: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...B, lean: -0.16 * k, head: -0.4 * k, hair: t * 8, mouth: k, armN: { sh: L(1.2, -1.2, k), el: 0.4, curl: 0 }, armF: { sh: L(0.9, -1.4, k), el: 0.4, curl: 0 }, rage: f > 2 }; }
  // 무릎 대신: 상체가 앞으로 꺾여 축 늘어짐 (심장이 앞으로 드러남)
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...B, hurt: f === 0, lean: 0.4 * k, head: 0.5 * k, eyes: 0.2, armN: { sh: L(1.2, 1.7, k), el: 0.2 }, armF: { sh: L(0.9, 1.6, k), el: 0.2 }, glow: 1 }; }
  if (nm === "hurt") return { ...B, hurt: f === 0, lean: -0.06, head: -0.15, mouth: 0.5 };
  if (nm === "die") {
    const k = Math.min(1, f / 9);
    return { ...B, hurt: f === 0, lean: 0.5 * k, head: 0.6 * k, eyes: 1 - k, mouth: 0.6, armN: { sh: L(1.2, 1.75, k), el: 0.1 }, armF: { sh: L(0.9, 1.7, k), el: 0.1 }, open: 1, glow: 1 - k, wither: k };
  }
  return B;
}
// 창살 벌어짐 단계 ("_o1" · "_o2" 끊긴 매듭 수에 따라 · "_o3" 심장 드러남)
const ANIMS4 = Object.fromEntries(Object.entries(EDA_ANIMS).flatMap(([k, v]) => (k === "die" ? [[k, v]] : [[k, v], [k + "_o1", v], [k + "_o2", v], [k + "_o3", v]])));
export const pxEda = {
  fw: Math.round(DW * EK), fh: Math.round(DH * EK), w: 70, h: 180,
  anims: ANIMS4,
  px(nm, f, n) {
    const m = nm.match(/^(.*)_o([123])$/), base = m ? m[1] : nm, op = m ? +m[2] / 3 : 0;
    return edaFrame(edaPose(base, f, n, op));
  },
};

// ── 뿌리 매듭: 굵은 뿌리 셋이 꼬여 뭉친 혹 · 틈으로 호박빛 수액이 비침 (끊으면 심장 창살이 벌어진다) ──
export function knotFrame(p = {}) {
  const S = sculpt(64, 64, { k: 1, ax: 32 }), cut = p.cut ?? 0, sh = p.shake ?? 0;
  const M = { root: ROOT, bark: BARK, barkF: BARKF, amber: AMBER, moss: MOSS };
  const c = [32 + sh, 34];
  // 사방으로 뻗어 나가는 뿌리 넷 (벽·바닥에 박힘)
  for (const [a, l] of [[-2.6, 30], [-0.5, 28], [0.9, 30], [2.3, 26]]) S.add(capF(c, [c[0] + Math.cos(a) * l, c[1] + Math.sin(a) * l], 6 - cut * 3, 2), M.barkF, { h: 3 });
  // 혹: 꼬인 뿌리 셋
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + 0.4, q0 = [c[0] + Math.cos(a) * 9, c[1] + Math.sin(a) * 9], q1 = [c[0] + Math.cos(a + 2.4) * 9, c[1] + Math.sin(a + 2.4) * 9];
    S.add(capF(q0, q1, 7.5 - cut * 2, 6 - cut * 2), k === 1 ? M.bark : M.root, { lift: 2 + k, h: 6 });
  }
  // 틈: 호박빛 수액 (끊기는 중이면 더 밝게 새어 나옴)
  S.add(ellR(c[0] + 1, c[1] - 1, 4 + cut * 3, 3 + cut * 2, 0.4), M.amber, { lift: 6, h: 2 + cut * 2 });
  S.decal(c[0] + 2, c[1] - 2, 0xffe2a0);
  S.paint((x, y) => y < c[1] - 8 && Math.sin(x * 0.8) > 0.2, M.moss);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}
export const pxKnot = {
  fw: 64, fh: 64, w: 30, h: 30,
  anims: { idle: [6, 5], hurt: [2, 10, !1], die: [6, 10, !1] },
  px(nm, f, n) {
    if (nm === "hurt") return knotFrame({ hurt: f === 0, shake: f ? 1 : -1 });
    if (nm === "die") return knotFrame({ cut: Math.min(1, f / 3), hurt: f === 0, shake: (f % 2) * 2 - 1 });
    return knotFrame({ shake: Math.sin((f / n) * Math.PI * 2) * 0.5 });
  },
};
