// ④ 모스스파이어 보스: 종지기 발타 — 종을 끄는 거한 수도사 (키 ≈180px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥 = 그림 맨 아래 줄
//   구조: 넓은 어깨 · 굽은 등 · 거친 삼베 수도복(허리 밧줄 · 해진 자락) · 깊은 두건(얼굴은 그늘, 희끗한 수염 끝만 보임)
//         두꺼운 맨 팔뚝에 쇠사슬을 감음 · 큰 손 · 맨발에 감은 헝겊
//   종: 녹청 슨 청동 종(높이 ≈60) · 종 꼭지에 쇠사슬 → 오른손에 감김. 종 입 안은 깜깜하고 추가 매달림
//   종 무늬: 띠 둘 · 돋을새김 글자 띠 · 갈라진 금 하나
import { sculpt, mat, ellR, capF, polyF, U, ik } from "./px3.js";
import { flash } from "./pgm2.js";

const ROBE = mat([0x0c0a08, 0x1c1812, 0x2c261c, 0x3e3628, 0x524836, 0x685c46, 0x80745a], { tex: "cloth", amp: 0.9 });
const ROBEF = mat([0x080706, 0x121009, 0x1c1812, 0x262016, 0x302a1e, 0x3c3426, 0x4a4030], { tex: "cloth", amp: 0.8 });
const SKIN = mat([0x1a120c, 0x342418, 0x4c3624, 0x644a32, 0x7c5e42, 0x947456, 0xac8c6c], { tex: "skin", amp: 0.3 });
const SKINF = mat([0x120c08, 0x241810, 0x342418, 0x443222, 0x54402c, 0x644e38, 0x765e46], { tex: "skin", amp: 0.3 });
const BRONZE = mat([0x08100c, 0x14261c, 0x22382a, 0x34503a, 0x4a6a4a, 0x6a8a5c, 0xb8c48a], { tex: "metal", amp: 0.9, spec: 0.7, dir: 1.57 });
const GILT = mat([0x140c04, 0x2e1e0a, 0x4a3212, 0x684a1c, 0x8a662a, 0xb48c40, 0xeccd80], { tex: "metal", amp: 0.5, spec: 0.8 });
const IRON = mat([0x08090b, 0x16181c, 0x262a30, 0x3a3f46, 0x52585f, 0x70767e, 0xa8aeb6], { tex: "metal", amp: 0.6, spec: 0.7 });
const ROPE = mat([0x120c06, 0x2a1e10, 0x42301a, 0x5a4426, 0x725832, 0x8a6c40, 0xa48450], { tex: "wood", amp: 0.6, dir: 0.8 });
const HAIR = mat([0x1a1816, 0x2e2b27, 0x423e38, 0x56514a, 0x6a645c, 0x7e776e, 0x948c82], { tex: "fur", amp: 0.6, dir: 1.6 });

export const BK = 0.8;
const DW = 260, DH = 236, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };
const pol = (p, a, d) => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d];

// p: bob · rot · piv · crouch · legs {n:[발 x, 들림], f}
//    hand 종 쥔 손 [x,y] · bell [x,y] 종 꼭지 자리 · ba 종 기울기 · fh 빈손 [x,y] · ring 울림(0~1, 종 테두리 떨림 · 입 벌어진 소리 자국)
//    hood 고개 숙임 · roar 입을 벌림 · hurt · shut
export function baltaFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? BK, ax: 110 });
  const cr = p.crouch ?? 0, b = (p.bob ?? 0) + cr * 18;
  const R0 = rotp(p.piv ?? [110, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));

  // ── 종 (몸 앞 · 땅에 끌리거나 휘둘림) — 사슬은 손에서 종 꼭지로 ──
  const hand = p.hand ? T(...p.hand) : T(150, 120);
  const bt = p.bell ? [p.bell[0], p.bell[1]] : [196, 150], ba = p.ba ?? 0, rg = p.ring ?? 0;
  const bell = () => {
    const bs = (x0, y0) => { const x = x0 * 1.35, y = y0 * 1.35; return [bt[0] + x * Math.cos(ba) - y * Math.sin(ba), bt[1] + x * Math.sin(ba) + y * Math.cos(ba)]; };
    const BP = (pts) => polyF(pts.map(([x, y]) => bs(x, y)));
    const wob = rg * 2;
    // 종 몸: 꼭지 → 어깨 → 허리 → 벌어진 입
    const body = [[-12, 6], [12, 6], [20, 14], [22, 30], [26, 46], [33 + wob, 58], [34 + wob, 62], [-34 - wob, 62], [-33 - wob, 58], [-26, 46], [-22, 30], [-20, 14]];
    S.add(BP(body), BRONZE, { lift: 30, h: 16, prof: "round" });
    S.add(BP([[-6, -4], [6, -4], [8, 6], [-8, 6]]), BRONZE, { lift: 31, h: 5 }); // 꼭지
    S.carve(BP([[-3, -2], [3, -2], [3, 3], [-3, 3]]), 2);
    // 띠 · 글자 띠 · 입술
    for (const [y, w] of [[16, 21], [44, 26], [56, 32]]) S.add(BP([[-w, y], [w, y], [w + 1, y + 3], [-w - 1, y + 3]]), GILT, { lift: 32, h: 2 });
    for (let k = 0; k < 7; k++) S.carve(BP([[-18 + k * 6, 24], [-15 + k * 6, 24], [-15 + k * 6, 34 - (k % 2) * 3], [-18 + k * 6, 34 - (k % 2) * 3]]), 0.8);
    // 입 안 어둠 · 추
    S.paint((x, y) => { const q0 = bs(-30, 62), q1 = bs(30, 62); const mx = (q0[0] + q1[0]) / 2, my = (q0[1] + q1[1]) / 2; return Math.hypot((x - mx) / 29, (y - my) / 3) < 1; }, mat([0x000000, 0x020302, 0x040604, 0x060906, 0x080c08, 0x0a100a, 0x0c140c]));
    const cl = bs(0, 64 + rg * 2);
    S.add(ellR(cl[0], cl[1], 5, 4), IRON, { lift: 33, h: 3 });
    // 금 하나 (단계마다 길어짐)
    const ck = p.crack ?? 0;
    if (ck) { let q = [8, 20]; for (let i = 0; i < 10 + ck * 10; i++) { const nq = [q[0] + Math.sin(i * 1.7) * 2.5, q[1] + 2.2]; S.carve(capF(bs(...q), bs(...nq), 0.6, 0.6), 1.6); q = nq; } }
    // 녹청 얼룩
    S.paint((x, y) => { const q = bs(-10, 40); return Math.hypot(x - q[0], y - q[1]) < 9 && ((x * 7 + y * 3) % 5) < 2; }, mat([0x0c1a14, 0x1c3a2c, 0x2a5440, 0x3c6e54, 0x4e8a68, 0x66a080, 0x8cc0a0]));
  };
  // 사슬: 손 → 종 꼭지
  const chain = () => {
    const top = [bt[0] + Math.sin(ba) * 6, bt[1] - Math.cos(ba) * 6], n = Math.max(2, Math.round(Math.hypot(top[0] - hand[0], top[1] - hand[1]) / 6));
    const sag = p.taut ? 0 : 10;
    for (let i = 0; i <= n; i++) { const t = i / n, q = [hand[0] + (top[0] - hand[0]) * t, hand[1] + (top[1] - hand[1]) * t + Math.sin(t * Math.PI) * sag]; S.add(ellR(q[0], q[1], i % 2 ? 2.6 : 1.6, i % 2 ? 1.6 : 2.6), IRON, { lift: 34, h: 1.6 }); }
  };
  const bellBack = p.bellBack ?? 0; // 1: 종이 몸 뒤 (휘두르기 전 젖힘)
  if (bellBack) bell(), chain();

  // ── 다리 (수도복 아래로 조금, 맨발에 헝겊) ──
  const leg = (far) => {
    const [fx, lift] = (p.legs ?? {})[far ? "f" : "n"] ?? [far ? -14 : 14, 0];
    const hip = T(far ? 100 : 118, 150), foot = [hip[0] + fx, G - 6 - lift], knee = ik(hip, foot, 42, 42, -1);
    const m = far ? ROBEF : ROBE;
    S.add(capF(hip, knee, 15, 12), m, { lift: far ? 2 : 12, h: 8 });
    S.add(capF(knee, foot, 10, 8), far ? SKINF : SKIN, { lift: far ? 3 : 13, h: 6 });
    S.add(polyF([[foot[0] - 10, foot[1] - 6], [foot[0] + 10, foot[1] - 6], [foot[0] + 20, foot[1] + 2], [foot[0] + 20, G], [foot[0] - 12, G]]), far ? SKINF : SKIN, { lift: far ? 3 : 14, h: 4 });
    for (let k = 0; k < 3; k++) S.add(capF([knee[0] - 9, knee[1] + 18 + k * 7], [knee[0] + 9, knee[1] + 16 + k * 7], 1.8, 1.8), far ? ROBEF : ROBE, { lift: far ? 4 : 15, h: 1.5 }); // 감은 헝겊
  };
  leg(!0);

  // ── 먼 팔 ──
  const fsh = T(96, 78), fh = p.fh ? T(...p.fh) : T(120, 150), fel = ik(fsh, fh, 38, 36, 1);
  S.add(capF(fsh, fel, 15, 13), ROBEF, { lift: 4, h: 8 });
  S.add(capF(fel, fh, 12, 10), SKINF, { lift: 5, h: 7 });
  S.add(ellR(fh[0], fh[1], 11, 10), SKINF, { lift: 6, h: 6 });

  // ── 몸: 굽은 등 · 넓은 어깨 · 수도복 ──
  S.add(U(E(104, 96, 46, 42, 0.15), E(108, 146, 42, 30), E(88, 74, 30, 24, 0.5)), ROBE, { h: 26, lift: 8, prof: "round" });
  // 자락 (아래로 퍼지며 해짐)
  S.add(Pl([[68, 150], [148, 150], [158, 196], [150, 200], [146, 194], [136, 202], [126, 196], [112, 204], [100, 196], [88, 202], [76, 196], [64, 200], [62, 180]]), ROBE, { h: 10, lift: 9, prof: "flat" });
  for (const x of [84, 104, 126, 142]) S.carve(C([x, 156], [x + 4, 198], 1.4, 1), 1.4); // 주름
  S.carve(C([70, 90], [88, 140], 1.6, 1.2), 1.2), S.carve(C([118, 100], [130, 140], 1.4, 1), 1);
  // 허리 밧줄 · 매듭 · 늘어진 끝
  S.add(C([64, 140], [150, 136], 3, 3), ROPE, { lift: 12, h: 3 });
  S.add(E(132, 140, 5, 4), ROPE, { lift: 13, h: 3 }), S.add(C([132, 142], [136, 176], 2.2, 1.6), ROPE, { lift: 13, h: 2 });
  // 기도 구슬 (목에 건 굵은 나무 염주)
  for (let k = 0; k < 9; k++) { const q = [118 + k * 3.4, 66 + k * 4.4 - (k > 4 ? (k - 4) * 3 : 0)]; S.add(E(q[0], q[1], 2.6, 2.6), ROPE, { lift: 14, h: 2.4 }); }

  // ── 두건 · 얼굴 그늘 · 수염 ──
  const hd = p.hood ?? 0, H = (x, y) => rotp(T(124, 62), hd)(T(x, y));
  const HP = (pts) => polyF(pts.map((q) => H(...q)));
  S.add(HP([[100, 40], [118, 22], [140, 22], [156, 34], [162, 54], [158, 72], [142, 80], [112, 80], [100, 66]]), ROBE, { lift: 16, h: 14, prof: "round" });
  // 두건 속 어둠 (얼굴은 안 보임)
  S.paint((x, y) => { const q = H(150, 54); return Math.hypot((x - q[0]) / 10, (y - q[1]) / 15) < 1; }, mat([0x000000, 0x030201, 0x060403, 0x090605, 0x0c0907, 0x100c09, 0x140f0b]));
  S.carve(HP([[146, 38], [160, 42], [162, 70], [148, 74]]), 3);
  // 두건 안 눈빛 (작은 불씨 둘) · 희끗한 수염 끝 (그늘 밖으로)
  const ey = H(154, 50); S.decal(ey[0], ey[1], p.roar ? 0xffa040 : 0x8a5a2a), S.decal(ey[0] - 4, ey[1] + 1, p.roar ? 0xffa040 : 0x6a4420);
  S.add(HP([[150, 72], [160, 70], [158, 82 + (p.roar ?? 0) * 4], [153, 88], [149, 80]]), HAIR, { lift: 17, h: 2 });
  // 두건 끝 늘어짐 (등 뒤)
  S.add(HP([[100, 44], [86, 56], [80, 76], [92, 74], [102, 64]]), ROBE, { lift: 15, h: 6 });

  leg(!1);
  if (!bellBack && !p.nobell) bell();

  // ── 가까운 팔: 맨 팔뚝에 감은 쇠사슬 ──
  const sh = T(130, 80), el = ik(sh, hand, 38, 36, -1);
  S.add(E(128, 80, 20, 17, 0.3), ROBE, { lift: 36, h: 10, prof: "round" }); // 어깨 (소매)
  S.add(capF(sh, el, 15, 13), ROBE, { lift: 35, h: 8 });
  S.add(capF(el, hand, 13, 11), SKIN, { lift: 36, h: 8, prof: "round" });
  for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.17, q = [el[0] + (hand[0] - el[0]) * t, el[1] + (hand[1] - el[1]) * t], a = Math.atan2(hand[1] - el[1], hand[0] - el[0]) + Math.PI / 2; S.add(capF(pol(q, a, 12), pol(q, a + Math.PI, 12), 2.2, 2.2), IRON, { lift: 37, h: 2 }); }
  S.add(ellR(hand[0], hand[1], 12, 11), SKIN, { lift: 38, h: 7 }); // 주먹
  S.carve(ellR(hand[0] + 4, hand[1] - 2, 6, 0.8, 0.3), 0.8);
  if (!bellBack) chain();
  // 울림: 종 둘레에 소리 결
  if (rg > 0.3) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = 58 + rg * 8, q = [bt[0] + Math.cos(a) * r, bt[1] + 46 + Math.sin(a) * r * 0.7]; S.decal(q[0], q[1], k % 2 ? 0xe8f0d0 : 0xb8c48a); }
  const out = S.render({ debug: p.debug, rim: !0 });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const LP = (a, c, t) => [L(a[0], c[0], t), L(a[1], c[1], t)];
const T2 = Math.PI * 2;
export const BALTA_ANIMS = {
  idle: [8, 5], move: [8, 7],
  swingW: [5, 8, !1], swing: [5, 14, !1],
  slamW: [5, 8, !1], slam: [4, 12, !1],
  ringW: [6, 8, !1], ring: [6, 12, !1],
  pullW: [4, 8, !1], pull: [4, 12, !1],
  roar: [8, 8, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function baltaPose(nm, f, n, o = {}) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  const B = { crack: o.crack ?? 0 };
  // 쉼: 종을 발 앞 땅에 내려놓고 사슬을 쥠
  const REST = { hand: [150, 124], bell: [196, 150], ba: 0 };
  if (nm === "idle") return { ...B, ...REST, bob: s * 0.8, hood: s * 0.02, hand: [150, 124 + s], fh: [112, 150 + s] };
  if (nm === "move") return { ...B, hand: [150, 126], bell: [200 - 4 * Math.abs(s), 150], ba: -0.08 * Math.abs(s), bob: -Math.abs(s) * 2, rot: 0.04, legs: { n: [14 + 16 * s, 6 * Math.max(0, c)], f: [-14 - 16 * s, 6 * Math.max(0, -c)] }, fh: [110 - 8 * s, 150], taut: 1 };
  // 종 휘두르기: 몸 뒤로 크게 젖혔다가(종이 뒤로) → 앞으로 옆 휘둘러 훑음
  if (nm === "swingW") return { ...B, bellBack: 1, hand: LP([150, 124], [70, 100], t), bell: LP([196, 150], [52, 100], t), ba: L(0, 1.2, t), rot: -0.12 * t, piv: [110, G], legs: { n: [24, 0], f: [-24, 0] }, fh: [96, 140], taut: 1, hood: -0.1 * t };
  if (nm === "swing") return { ...B, bellBack: f < 1 ? 1 : 0, hand: [[90, 100], [150, 104], [184, 118], [178, 128], [166, 128]][f], bell: [[60, 90], [176, 100], [212, 144], [210, 152], [204, 150]][f], ba: [1, 0.2, -0.5, -0.2, 0][f], rot: [-0.08, 0.06, 0.12, 0.1, 0.06][f], legs: { n: [30, 0], f: [-20, 0] }, fh: [108, 144], taut: 1, ring: f === 2 ? 0.6 : 0 };
  // 내려찍기: 종을 머리 위로 들어 → 땅에 내려침 (종이 땅에 박혀 울림)
  if (nm === "slamW") return { ...B, hand: LP([150, 124], [134, 22], t), bell: LP([196, 150], [150, -30], t), ba: L(0, -0.3, t), fh: LP([112, 150], [118, 30], t), rot: -0.1 * t, legs: { n: [20, 0], f: [-18, 0] }, taut: 1, hood: -0.2 * t };
  if (nm === "slam") return { ...B, hand: [[150, 40], [178, 110], [180, 130], [176, 130]][f], bell: [[184, 20], [214, 126], [216, 150], [214, 150]][f], ba: [-0.2, 0.1, 0, 0][f], fh: [[130, 50], [170, 120], [166, 136], [160, 138]][f], rot: [-0.04, 0.12, 0.18, 0.16][f], crouch: [0, 0.4, 0.6, 0.55][f], legs: { n: [28, 0], f: [-20, 0] }, ring: f >= 2 ? 1 : 0, taut: 1, hood: 0.2 };
  // 울림 파동: 종을 세우고 빈손 주먹으로 종을 침 → 큰 울림
  if (nm === "ringW") return { ...B, hand: [156, 120], bell: [200, 150], ba: 0, fh: LP([112, 150], [84, 60], t), rot: -0.06 * t, hood: -0.15 * t };
  if (nm === "ring") return { ...B, hand: [156, 120], bell: [200, 150], ba: [0.06, 0.1, 0.04, -0.03, 0.02, 0][f], fh: [[120, 120], [168, 172], [164, 170], [150, 160], [130, 150], [120, 150]][f], rot: [0.04, 0.08, 0.06, 0.04, 0.02, 0][f], ring: [0.5, 1, 1, 0.8, 0.6, 0.4][f], roar: f > 0 && f < 4 ? 1 : 0 };
  // 사슬 당기기: 종을 앞으로 던져(멀리 굴러감) → 사슬을 당겨 끌어옴
  if (nm === "pullW") return { ...B, nobell: f >= n - 1, hand: LP([150, 124], [170, 96], t), bell: LP([196, 150], [210, 120], t), ba: L(0, -0.6, t), rot: 0.08 * t, legs: { n: [26, 0], f: [-18, 0] }, taut: 1 };
  if (nm === "pull") return { ...B, nobell: f < 3, hand: [[176, 110], [130, 120], [112, 124], [126, 124]][f], bell: [[212, 150], [212, 150], [212, 150], [204, 150]][f], ba: [0, 0.1, 0.2, 0.05][f], fh: [[150, 120], [118, 124], [100, 130], [110, 140]][f], rot: [0.06, -0.08, -0.14, -0.06][f], legs: { n: [30, 0], f: [-26, 0] }, taut: 1, roar: f === 2 ? 1 : 0 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...B, ...REST, fh: LP([112, 150], [140, 40], k), rot: -0.1 * k, hood: -0.3 * k, roar: k > 0.4 ? 1 : 0, ring: f > 2 && f < 6 ? 0.5 : 0 }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...B, ...REST, hurt: f === 0, crouch: 1.2 * k, rot: 0.14 * k, hood: 0.4 * k, hand: [154, 150], fh: [130, 176], legs: { n: [26, 0], f: [-30, 0] } }; }
  if (nm === "hurt") return { ...B, ...REST, hurt: f === 0, rot: -0.06, bob: -0.6, hood: -0.1 };
  if (nm === "die") {
    const k = Math.min(1, f / 10);
    return { ...B, hurt: f === 0, crack: 2, hand: [L(150, 160, k), L(124, 190, k)], bell: [L(196, 214, k), 150], ba: L(0, 0.9, k), fh: [L(112, 140, k), L(150, 200, k)], crouch: 1.6 * k, rot: L(0, 0.34, k), piv: [110, G], hood: 0.5 * k, ring: f > 10 ? 0.3 : 0 };
  }
  return B;
}
// 단계 그림: 종 금 "_c1" · "_c2" — 오래 보이는 동작만
const SK = ["idle", "move", "kneel", "swingW", "swing", "slam", "ring", "pull"];
const ANIMS3 = Object.fromEntries(Object.entries(BALTA_ANIMS).flatMap(([k, v]) => (SK.includes(k) ? [[k, v], [k + "_c1", v], [k + "_c2", v]] : [[k, v]])));
export const pxBalta = {
  fw: Math.round(DW * BK), fh: Math.round(DH * BK), w: 80, h: 140,
  anims: ANIMS3,
  px(nm, f, n) {
    const m = nm.match(/^(.*)_c([12])$/), base = m ? m[1] : nm;
    return baltaFrame(baltaPose(base, f, n, { crack: m ? +m[2] : 0 }));
  },
};
