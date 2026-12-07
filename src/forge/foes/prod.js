// ④ 앰버홀드 보스: 빈 갑옷 로데릭 — 속이 빈 판금 기사 (키 ≈150px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥 = 그림 맨 아래 줄
//   구조: 통 투구(눈 틈 속에 찬 빛 두 점 · 숨구멍) · 목가리개 · 둥근 어깨받이 · 가슴판(가운데 능선) · 허리 비늘판 · 무릎 덮개 · 쇠 신발
//         뒤로 찢어진 진홍 겉옷(문장 자리가 바램) · 놋쇠 테두리 · 오른손 대검(긴 자루 · 넓은 십자 날밑) · 왼손 연 모양 방패(놋쇠 테 · 가운데 쇠 돌기)
//   속이 비었다: 투구를 벗으면(던지기 · 3단계) 목 구멍 안이 깜깜하고 찬 빛 연기만 피어오름
import { sculpt, mat, ellR, capF, polyF, U, ik } from "./px3.js";
import { flash } from "./pgm2.js";

const STEEL = mat([0x07080b, 0x14171d, 0x242a33, 0x38404b, 0x515b68, 0x76818f, 0xc4ccd6], { tex: "metal", amp: 0.7, spec: 0.9, dir: 1.4 });
const STEELF = mat([0x050608, 0x0e1014, 0x181c22, 0x242a33, 0x313844, 0x434c59, 0x6a7482], { tex: "metal", amp: 0.6, spec: 0.5, dir: 1.4 });
const BRASS = mat([0x140c04, 0x2e1e0a, 0x4a3212, 0x684a1c, 0x8a662a, 0xb48c40, 0xeccd80], { tex: "metal", amp: 0.5, spec: 0.9 });
const CLOTH = mat([0x0c0406, 0x1e080c, 0x320c12, 0x48121a, 0x5e1a22, 0x78262c, 0x94383a], { tex: "cloth", amp: 0.9 });
const LEATH = mat([0x0a0604, 0x1a100a, 0x2a1a10, 0x3a2618, 0x4c3420, 0x60442c, 0x78583a], { tex: "leather", amp: 0.8 });
const BLADE = mat([0x0a0c10, 0x22272e, 0x3c434d, 0x5c6570, 0x838d99, 0xb2bcc6, 0xeef4fa], { tex: "metal", amp: 0.4, spec: 1, dir: 0 });
const WOOD = mat([0x0a0605, 0x1a0e0a, 0x2c1610, 0x401e16, 0x55281c, 0x6c3424, 0x84442e], { tex: "wood", amp: 0.7 });

export const RK = 0.8;
const DW = 210, DH = 196, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };
const pol = (p, a, d) => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d];

// p: bob · rot(+ 앞으로 숙임) · piv · crouch 웅크림(0~1) · legs {n:[발 x, 들림], f:[…]}
//    sw 칼 쥔 손 [x,y] · ba 칼날 각도(0 = 앞, -π/2 = 위) · sh 방패 손 [x,y] · sa 방패 기울기
//    helm 0 = 씀 · 1 = 없음(빈 목) · glow 눈빛(0~1) · hurt · broken 부서진 갑옷 판(0~2) · fall 무너짐(0~1, 죽음)
export function rodFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? RK, ax: 100 });
  const cr = p.crouch ?? 0, b = (p.bob ?? 0) + cr * 16;
  const M = { st: STEEL, sf: STEELF, br: BRASS, cl: CLOTH, le: LEATH, bl: BLADE, wd: WOOD };
  const R0 = rotp(p.piv ?? [100, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const fl = p.fall ?? 0, brk = p.broken ?? 0;

  // ── 겉옷 (등 뒤로 늘어진 찢어진 천) ──
  const sway = p.cape ?? 0;
  const cape = [[86, 56], [74, 70], [66, 100], [60, 132 + sway * 4], [56, 160 + sway * 8], [62, 158 + sway * 6], [66, 168 + sway * 8], [72, 156 + sway * 5], [78, 164 + sway * 6], [84, 140], [90, 104], [96, 64]];
  S.add(Pl(cape), M.cl, { h: 4, lift: 0, prof: "flat" });
  S.tone(Pl([[70, 110], [62, 160], [70, 150], [80, 112]]), -0.25);

  // ── 다리 (먼 쪽 → 가까운 쪽) ──
  const leg = (far) => {
    const [fx, lift] = (p.legs ?? {})[far ? "f" : "n"] ?? [far ? -8 : 10, 0];
    const hip = T(far ? 94 : 106, 116), foot = [hip[0] + fx, G - 6 - lift];
    const knee = ik(hip, foot, 36, 38, -1);
    const m = far ? M.sf : M.st, lv = far ? 2 : 14;
    S.add(capF(hip, knee, 10, 8.5), m, { lift: lv, h: 7, prof: "round" });
    S.add(capF(knee, foot, 8.5, 6.5), m, { lift: lv + 1, h: 6, prof: "round" });
    S.add(ellR(knee[0] + 2, knee[1], 8, 7), far ? M.sf : M.br, { lift: lv + 3, h: 4 }); // 무릎 덮개
    S.add(polyF([[foot[0] - 9, foot[1] - 5], [foot[0] + 6, foot[1] - 6], [foot[0] + 17, foot[1] + 2], [foot[0] + 16, G], [foot[0] - 10, G]]), m, { lift: lv + 2, h: 4 }); // 쇠 신발
    if (!far) for (let k = 0; k < 3; k++) { const q = [knee[0] + (foot[0] - knee[0]) * (0.25 + k * 0.22), knee[1] + (foot[1] - knee[1]) * (0.25 + k * 0.22)]; S.carve(ellR(q[0], q[1], 7, 0.8), 0.6); }
  };
  leg(!0);

  // ── 먼 팔 + 방패 손 (몸 뒤에서 시작) ──
  const shs = T(92, 60), shh = p.sh ? T(...p.sh) : T(124, 100), sel = ik(shs, shh, 26, 25, 1);
  S.add(capF(shs, sel, 8, 7), M.sf, { lift: 4, h: 5 });
  S.add(capF(sel, shh, 7, 6), M.sf, { lift: 5, h: 5 });

  // ── 몸통: 가슴판 · 허리 비늘판 ──
  S.add(U(E(100, 80, 25, 28, 0.05), E(102, 106, 21, 12)), M.st, { h: 22, lift: 8, prof: "round" });
  S.carve(C([110, 58], [112, 100], 0.9, 0.6), 0.5); // 가운데 능선 옆 골
  S.add(C([111, 60], [112, 98], 1.6, 1.2), M.st, { lift: 9, h: 3 }); // 능선
  for (let k = 0; k < 3; k++) S.add(Pl([[78 + k, 110 + k * 7], [124 - k, 110 + k * 7], [122 - k, 117 + k * 7], [80 + k, 117 + k * 7]]), k === 2 ? M.br : M.st, { lift: 9 + k * 0.5, h: 3, prof: "flat" });
  // 놋쇠 테 (가슴판 아랫단 · 목)
  S.add(C([80, 102], [122, 102], 1.6, 1.6), M.br, { lift: 10, h: 2 });
  if (brk >= 1) (S.carve(E(92, 78, 9, 7, 0.6), 2.2), S.paint((x, y) => { const q = T(92, 78); return Math.hypot((x - q[0]) / 6, (y - q[1]) / 5) < 1; }, mat([0x020203, 0x040508, 0x06080c, 0x0a1018, 0x102030, 0x203850, 0x6080a0])));
  if (!p.helm) S.decal(...T(100, 30), 0x000000);
  // 목가리개 · 둥근 어깨받이 (가까운 쪽)
  S.add(E(102, 50, 15, 8), M.st, { lift: 12, h: 5 });
  S.add(C([90, 48], [114, 48], 1.4, 1.4), M.br, { lift: 13, h: 1.5 });

  // ── 투구 ──
  if (!p.helm) {
    const hb = (p.hb ?? 0);
    S.add(Pl([[90, 14 + hb], [116, 12 + hb], [120, 22 + hb], [120, 42 + hb], [114, 47 + hb], [92, 47 + hb], [88, 40 + hb], [88, 20 + hb]]), M.st, { h: 12, lift: 14, prof: "round" });
    S.add(C([104, 10 + hb], [104, 46 + hb], 1.8, 1.8), M.br, { lift: 16, h: 2 }); // 가운데 놋쇠 띠
    S.add(C([88, 16 + hb], [119, 14 + hb], 1.6, 1.6), M.br, { lift: 16, h: 1.5 }); // 윗테
    // 눈 틈 (깊게 파고 속은 어둠) · 숨구멍
    S.carve(C([106, 27 + hb], [120, 26 + hb], 1.6, 1.6), 4);
    S.paint((x, y) => { const a = T(106, 27 + hb), c = T(120, 26 + hb); return y >= Math.min(a[1], c[1]) - 1 && y <= Math.max(a[1], c[1]) + 1 && x >= a[0] && x <= c[0]; }, mat([0x000000, 0x010102, 0x020305, 0x030508, 0x04070b, 0x060a10, 0x081018]));
    for (let k = 0; k < 6; k++) S.carve(E(108 + (k % 3) * 4, 36 + Math.floor(k / 3) * 4 + hb, 0.9, 0.9), 2);
    const g = p.glow ?? 0.4, eye = (x) => { const q = T(x, 27 + hb); S.decal(q[0], q[1], g > 0.7 ? 0xe8fbff : 0x9ad8ff); g > 0.7 && S.decal(q[0] + 1, q[1], 0x9ad8ff); };
    eye(110), eye(116);
    // 찢어진 진홍 깃 장식 (뒤로 늘어짐)
    S.add(U(C([92, 12 + hb], [80, 6 + hb], 2.4, 1.6), C([80, 6 + hb], [70 - sway * 4, 14 + hb], 1.6, 0.8)), M.cl, { lift: 15, h: 2 });
  } else {
    // 빈 목: 깜깜한 구멍과 찬 빛 연기
    S.add(E(102, 46, 13, 5), M.st, { lift: 14, h: 4 });
    S.carve(E(102, 45, 9, 3), 5);
    const q = T(102, 45);
    for (let k = 0; k < 7; k++) S.decal(q[0] - 4 + ((k * 5) % 9), q[1] - 1 - ((k * 3) % 4), k % 3 ? 0x05080e : 0x203850);
    const w = p.wisp ?? 0;
    for (let k = 0; k < 4; k++) { const qq = T(98 + k * 3 + Math.sin(w + k) * 2, 38 - k * 5); S.decal(qq[0], qq[1], k < 2 ? 0x9ad8ff : 0x4a7aa0); }
  }

  // ── 방패 (먼 손에 들려 몸 앞) ──
  const sa = (p.sa ?? 0.08) + A, sc = shh, sp = (pts) => polyF(pts.map(([x, y]) => [sc[0] + x * Math.cos(sa) - y * Math.sin(sa), sc[1] + x * Math.sin(sa) + y * Math.cos(sa)]));
  const kite = [[-15, -24], [15, -24], [16, -6], [10, 14], [0, 32], [-10, 14], [-16, -6]];
  S.add(sp(kite), M.wd, { lift: 20, h: 6, prof: "round" });
  S.add(sp(kite.map(([x, y]) => [x * 0.82, y * 0.86 - 1])), M.cl, { lift: 21, h: 4, prof: "round" });
  // 놋쇠 테 (가장자리 따라 굵은 띠)
  for (let i = 0; i < kite.length; i++) { const a = kite[i], c = kite[(i + 1) % kite.length]; S.add(sp([[a[0], a[1]], [c[0], c[1]], [c[0] * 0.9, c[1] * 0.92], [a[0] * 0.9, a[1] * 0.92]]), M.br, { lift: 22, h: 2.4 }); }
  S.add(sp([[-3, -6], [3, -6], [4, 2], [0, 7], [-4, 2]]), M.st, { lift: 23, h: 5 }); // 가운데 쇠 돌기
  if (brk >= 2) S.carve(sp([[4, -22], [8, -8], [2, 4], [6, 14], [3, 15], [-1, 4], [5, -8], [1, -22]]), 3);
  S.tone(sp([[-12, 14], [12, 14], [0, 30]]), -0.2);

  leg(!1);

  // ── 가까운 팔 + 대검 ──
  const ss = T(108, 58), hand = p.sw ? T(...p.sw) : T(128, 104), el = ik(ss, hand, 25, 23, -1);
  S.add(E(108, 56, 15, 12, -0.3), M.st, { lift: 26, h: 8, prof: "round" }); // 어깨받이
  S.add(C([96, 58], [120, 64], 1.4, 1.2), M.br, { lift: 27, h: 1.4 });
  for (let k = 0; k < 2; k++) S.carve(E(108, 62 + k * 5, 13, 0.8, -0.2), 0.5);
  S.add(capF(ss, el, 9.5, 8.5), M.st, { lift: 25, h: 6, prof: "round" });
  S.add(ellR(el[0], el[1], 6.5, 6), M.st, { lift: 27, h: 4 }); // 팔꿈치 덮개
  S.add(capF(el, hand, 8.5, 7), M.st, { lift: 26, h: 6, prof: "round" });
  S.add(ellR(hand[0], hand[1], 6.5, 6), M.st, { lift: 28, h: 4 }); // 쇠 장갑
  // 대검: 자루(가죽) · 칼자루 끝 놋쇠 · 십자 날밑 · 넓은 날(가운데 홈)
  const ba = (p.ba ?? 0.9) + A, pom = pol(hand, ba + Math.PI, 12), gd = pol(hand, ba, 7), tip = pol(gd, ba, 74);
  S.add(capF(pom, gd, 2.6, 2.6), M.le, { lift: 29, h: 2 });
  S.add(ellR(pom[0], pom[1], 3.6, 3.6), M.br, { lift: 30, h: 2.5 });
  const nx = Math.cos(ba + Math.PI / 2), ny = Math.sin(ba + Math.PI / 2);
  S.add(capF([gd[0] - nx * 13, gd[1] - ny * 13], [gd[0] + nx * 13, gd[1] + ny * 13], 2.4, 2.4), M.br, { lift: 31, h: 2.5 });
  const bw = 5.2, b0 = pol(gd, ba, 2), b1 = pol(gd, ba, 62);
  S.add(polyF([[b0[0] - nx * bw, b0[1] - ny * bw], [b0[0] + nx * bw, b0[1] + ny * bw], [b1[0] + nx * bw * 0.9, b1[1] + ny * bw * 0.9], tip, [b1[0] - nx * bw * 0.9, b1[1] - ny * bw * 0.9]]), M.bl, { lift: 31, h: 2.4, prof: "flat" });
  S.carve(capF(pol(gd, ba, 4), pol(gd, ba, 48), 0.9, 0.7), 0.7); // 가운데 홈
  // 이 빠진 날 (부서진 단계)
  brk >= 1 && S.carve(ellR(...pol(pol(gd, ba, 40), ba + Math.PI / 2, bw), 1.6, 1.6), 3);

  if (p.trail) for (let k = 0; k < 7; k++) { const a = ba - p.trail * (0.12 + k * 0.1), q = pol(gd, a, 60 - k * 2); S.decal(q[0], q[1], k < 3 ? 0xdff2ff : 0x8ab8d8); }
  // 무너짐 (죽음): 판이 흩어져 아래로 — 모양을 아래로 눌러 흐림
  fl > 0 && S.tone(polyF([[0, 0], [DW, 0], [DW, DH * fl * 0.5], [0, DH * fl * 0.5]]), -0.6 * fl);
  const out = S.render({ debug: p.debug, rim: !0 });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const LP = (a, c, t) => [L(a[0], c[0], t), L(a[1], c[1], t)];
const T2 = Math.PI * 2;
export const ROD_ANIMS = {
  idle: [8, 6], move: [8, 9],
  cut1W: [5, 10, !1], cut1: [4, 16, !1], cut2: [4, 16, !1], cut3W: [4, 10, !1], cut3: [5, 14, !1],
  bashW: [5, 9, !1], bash: [4, 10], crash: [5, 9, !1],
  lateW: [6, 6], late: [4, 16, !1],
  throwW: [5, 10, !1], throw: [4, 14, !1], catch: [4, 10, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function rodPose(nm, f, n, o = {}) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  const B = { helm: o.helm ?? 0, broken: o.broken ?? 0, glow: 0.4, wisp: ph };
  // 쉼: 칼끝을 앞 아래로 내리고 방패를 가슴 앞에
  const REST = { sw: [126, 104], ba: 0.95, sh: [122, 92], sa: 0.06 };
  if (nm === "idle") return { ...B, ...REST, bob: s * 0.6, cape: s, sw: [126, 104 + s * 0.6] };
  if (nm === "move") return { ...B, ...REST, bob: -Math.abs(s) * 1.6, cape: c, legs: { n: [10 + 16 * s, 6 * Math.max(0, c)], f: [-8 - 16 * s, 6 * Math.max(0, -c)] }, sw: [124, 104 - Math.abs(s)], rot: 0.03 };
  // 3연베기 ① 비스듬히 내려 베기 (칼을 오른 어깨 위로 → 앞 아래로)
  if (nm === "cut1W") return { ...B, sw: LP([126, 104], [100, 40], t), ba: L(0.95, -2.3, t), sh: [118, 96], rot: -0.05 * t, glow: 0.6, legs: { n: [12, 0], f: [-14, 0] } };
  if (nm === "cut1") return { ...B, sw: [[120, 50], [146, 82], [150, 112], [140, 120]][f], ba: [-1.2, -0.1, 0.7, 1.0][f], trail: f > 0 && f < 3 ? 1 : 0, sh: [116, 98], rot: [0.04, 0.1, 0.12, 0.1][f], legs: { n: [24, 0], f: [-16, 0] }, glow: 0.8 };
  // ② 되받아 올려 베기 (아래에서 위로)
  if (nm === "cut2") return { ...B, sw: [[136, 120], [150, 96], [140, 56], [118, 42]][f], ba: [1.3, 0.2, -0.8, -1.6][f], trail: f > 0 && f < 3 ? -1 : 0, sh: [116, 98], rot: [0.08, 0.02, -0.06, -0.08][f], legs: { n: [24, 0], f: [-16, 0] }, glow: 0.8 };
  // ③ 크게 들어 내려찍기 (한 걸음 내디디며)
  if (nm === "cut3W") return { ...B, sw: LP([118, 42], [98, 24], t), ba: L(-1.6, -2.6, t), sh: [114, 96], rot: -0.08 * t, glow: 0.7 + 0.3 * t, legs: { n: [24, 0], f: [-16, 0] } };
  if (nm === "cut3") return { ...B, sw: [[112, 30], [150, 70], [160, 120], [156, 128], [150, 126]][f], ba: [-1.8, -0.4, 1.1, 1.35, 1.3][f], trail: f === 1 || f === 2 ? 1 : 0, sh: [114, 100], rot: [-0.04, 0.12, 0.2, 0.2, 0.16][f], piv: [100, G], legs: { n: [34, 0], f: [-18, 0] }, crouch: [0, 0.2, 0.4, 0.45, 0.4][f], glow: 1 };
  // 방패 돌진: 낮게 웅크려 방패를 앞세움
  if (nm === "bashW") return { ...B, sh: LP([122, 92], [142, 118], t), sa: L(0.06, 0.0, t), sw: LP([126, 104], [92, 112], t), ba: L(0.95, 2.6, t), crouch: 0.9 * t, rot: 0.1 * t, legs: { n: [14, 0], f: [-22, 0] }, glow: 0.5 + 0.5 * t };
  if (nm === "bash") return { ...B, sh: [146, 120], sa: 0, sw: [92, 112], ba: 2.6, crouch: 0.9, rot: 0.14, bob: -Math.abs(s) * 1.5, cape: 2, legs: { n: [16 + 18 * s, 4 * Math.max(0, c)], f: [-16 - 18 * s, 4 * Math.max(0, -c)] }, glow: 1 };
  if (nm === "crash") return { ...B, sh: [130, 104], sa: [0.4, 0.6, 0.5, 0.3, 0.2][f], sw: [100, 120], ba: 2.2, rot: [-0.14, -0.1, -0.06, -0.03, 0][f], piv: [60, G], crouch: 0.3, glow: 0.15 };
  // 늦은 찍기: 칼을 머리 위로 치켜들고 한참 멈춤 (눈빛이 차오름) → 내려찍음
  if (nm === "lateW") return { ...B, sw: [100, 18], ba: -1.9 + s * 0.04, sh: [114, 96], rot: -0.08, glow: 0.3 + 0.1 * s, legs: { n: [20, 0], f: [-16, 0] }, bob: -1 };
  if (nm === "late") return { ...B, sw: [[104, 20], [150, 76], [162, 122], [158, 128]][f], ba: [-1.9, -0.3, 1.2, 1.35][f], trail: f === 1 || f === 2 ? 1 : 0, sh: [114, 100], rot: [-0.06, 0.14, 0.22, 0.2][f], crouch: [0, 0.3, 0.5, 0.5][f], legs: { n: [30, 0], f: [-18, 0] }, glow: 1 };
  // 투구 던지기: 투구를 벗어 들고 → 옆으로 휘둘러 던짐 (투구가 빠진 그림)
  if (nm === "throwW") return { ...B, helm: t > 0.4 ? 1 : 0, hb: t <= 0.4 ? -t * 10 : 0, sh: LP([122, 92], [96, 40], t), sa: L(0.06, -0.6, t), sw: [126, 106], ba: 1.0, rot: -0.06 * t };
  if (nm === "throw") return { ...B, helm: 1, sh: [[90, 46], [130, 60], [146, 84], [130, 94]][f], sa: [-0.6, 0, 0.3, 0.1][f], sw: [126, 106], ba: 1.0, rot: [-0.06, 0.06, 0.1, 0.04][f] };
  if (nm === "catch") return { ...B, helm: f < 2 ? 1 : 0, sh: [[130, 40], [110, 30], [118, 70], [122, 92]][f], sw: [126, 104], ba: 0.95 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...B, ...REST, sw: LP([126, 104], [132, 30], k), ba: L(0.95, -1.5, k), sh: LP([122, 92], [112, 74], k), rot: -0.08 * k, glow: 0.4 + 0.6 * k }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...B, hurt: f === 0, sw: [130, 150 + 10 * k], ba: 1.45, sh: [118, 118], sa: 0.3, crouch: 1.1 * k, rot: 0.12 * k, legs: { n: [26, 0], f: [-30, 0] }, glow: 0.1 }; }
  if (nm === "hurt") return { ...B, ...REST, hurt: f === 0, rot: -0.06, bob: -0.6 };
  if (nm === "die") {
    const k = Math.min(1, f / 9);
    return { ...B, hurt: f === 0, helm: f > 5 ? 1 : B.helm, broken: 2, sw: [L(126, 150, k), L(104, 176, k)], ba: L(0.95, 1.5, k), sh: [L(122, 130, k), L(92, 160, k)], sa: L(0.06, 1.2, k), crouch: 1.4 * k, rot: L(0, 0.3, k), piv: [100, G], glow: f < 6 ? 0.4 - k * 0.4 : 0, fall: f > 10 ? (f - 10) / 4 : 0 };
  }
  return B;
}
// 단계 그림: "_b1" 금 간 갑옷 · "_h" 투구 없음(3단계) — 오래 보이는 동작만
const SK = ["idle", "move", "kneel", "crash", "lateW", "cut1W", "cut1", "cut2", "cut3W", "cut3", "bashW", "bash", "late"];
const ANIMS3 = Object.fromEntries(Object.entries(ROD_ANIMS).flatMap(([k, v]) => (SK.includes(k) ? [[k, v], [k + "_b1", v], [k + "_h", v]] : [[k, v]])));
export const pxRod = {
  fw: Math.round(DW * RK), fh: Math.round(DH * RK), w: 60, h: 120,
  anims: ANIMS3,
  px(nm, f, n) {
    const m = nm.match(/^(.*)_(b1|h)$/), base = m ? m[1] : nm, sx = m ? m[2] : "";
    return rodFrame(rodPose(base, f, n, { broken: sx ? 1 : 0, helm: sx === "h" ? 1 : 0 }));
  },
};
