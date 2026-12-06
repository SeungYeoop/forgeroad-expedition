// ④ 그래스메어 보스: 늙은 엄니 하르 — 등에 부러진 창이 꽂힌 이끼 낀 거대 멧돼지 (몸길이 ≈160px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥 = 그림 맨 아래 줄
//   구조: 낮게 처진 엉덩이 → 높이 솟은 어깨 혹(가장 높은 곳) → 굵은 목 → 길고 처진 머리 → 납작한 코 판
//         두 엄니(가까운 쪽은 길게 휘어 올라감, 먼 쪽은 반쯤 부러짐) · 작고 깊은 눈 · 찢어진 귀
//   표지: 등줄기 갈기(거친 검은 털) · 어깨와 등에 앉은 이끼 덩이와 늘어진 이끼 · 부러진 창 세 자루(하나엔 붉은 천 조각)
//         옆구리 흉터 셋 · 회색으로 센 주둥이 털
import { sculpt, mat, ellR, capF, polyF, U, minus, lerp } from "./px3.js";
import { flash } from "./pgm2.js";

//                 0 외곽     1 그늘    2 어둠    3 중간    4 기본    5 밝음    6 반짝
const HIDE = mat([0x0c0a08, 0x1a1612, 0x29221c, 0x3a3128, 0x4e4236, 0x665746, 0x83725c], { tex: "fur", amp: 0.55, dir: 0.25 });
const HIDEF = mat([0x0a0807, 0x14110e, 0x1d1915, 0x27211b, 0x312a22, 0x3c3329, 0x3c3329], { tex: "fur", amp: 0.5, dir: 0.25 });
const GREY = mat([0x14120f, 0x2a2622, 0x423c35, 0x5c554c, 0x7a7266, 0x9a9184, 0xbab2a4], { tex: "fur", amp: 0.9, dir: -0.2 });
const MANE = mat([0x060504, 0x0e0c0a, 0x18140f, 0x231d16, 0x2f271e, 0x3d3327, 0x4d4133], { tex: "fur", amp: 1.5, dir: 1.35 });
const SNOUT = mat([0x140c0a, 0x2c1c18, 0x463026, 0x604438, 0x7a5a4a, 0x94725e, 0xb08c76], { tex: "skin", amp: 0.12 });
const TUSK = mat([0x241e14, 0x463c2a, 0x6c5e42, 0x92825e, 0xb4a47c, 0xd2c49c, 0xece2c2], { spec: 0.35 });
const MOSS = mat([0x0a1208, 0x16260e, 0x223c14, 0x30501a, 0x40641f, 0x557a28, 0x6e9234], { tex: "fur", amp: 1.6, dir: 1.5 });
const MOSSD = mat([0x080e06, 0x101a0a, 0x182a0e, 0x223c14, 0x2c4a18, 0x385a1e, 0x466c24], { tex: "fur", amp: 1.4, dir: 1.5 });
const WOOD = mat([0x120a06, 0x26160c, 0x3a2614, 0x523a1e, 0x6c4e28, 0x886636, 0xa8824a], { tex: "wood", amp: 1, dir: 0 });
const IRON = mat([0x0c0e12, 0x1c2028, 0x30363e, 0x4a525c, 0x6a727c, 0x929ca6, 0xd4dce4], { spec: 0.8 });
const RAG = mat([0x140606, 0x2e0c0c, 0x4a1412, 0x641c18, 0x7e2a20, 0x96402c, 0xb0583a], { tex: "cloth", amp: 0.5 });
const HOOF = mat([0x08080a, 0x141418, 0x202026, 0x2c2c32, 0x3a3a42, 0x4c4c56, 0x66666e], { spec: 0.3 });
const EYE = 0x1a0806, EYEG = 0xc89a40, EYER = 0xe0402a;

export const HK = 0.8; // 설계 → 실제 픽셀
const DW = 200, DH = 130, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob 몸 높이 · rot 몸 기울기(+ = 앞이 숙음) · piv 기울기 축 · head 고개(+ = 숙임) · jaw 입 · ear 귀 · legs {fn ff bn bf: [앞뒤, 들림]}
//    shake 몸 떨기(-1~1: 털이 뻗음) · mane 갈기 곤두섬 · rage 붉은 눈 · dizzy 어지러움 · shut 눈 감음 · hurt · slump 쓰러짐(0~1) · blink
export function harrFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? HK, ax: 100 }), b = p.bob ?? 0;
  const BL = (c) => mat([0x101010, c, c, c, c, c, c]);
  const M = p.block
    ? { hide: BL(0x8a7058), hideF: BL(0x5a4838), grey: BL(0xb0a898), mane: BL(0x302820), snout: BL(0xc08a7a), tusk: BL(0xf0e8d0), moss: BL(0x60a040), mossD: BL(0x3a6a2a), wood: BL(0x9a7040), iron: BL(0xb0b8c8), rag: BL(0xb03028), hoof: BL(0x404048) }
    : { hide: HIDE, hideF: HIDEF, grey: GREY, mane: MANE, snout: SNOUT, tusk: TUSK, moss: MOSS, mossD: MOSSD, wood: WOOD, iron: IRON, rag: RAG, hoof: HOOF };
  // 몸 좌표 변환: 기울기(축 piv) + 떨림 + 높이
  const sh = p.shake ?? 0, R0 = rotp(p.piv ?? [100, G], p.rot ?? 0);
  const T = (x, y) => R0([x + sh * 1.6 * Math.sin(y * 0.4), y + b]);
  const A = p.rot ?? 0;
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  // 머리: 목 축(146, 66)을 중심으로 숙임
  const hd = p.head ?? 0;
  const hq = (x, y) => { const q = R0([x, y + b]); return rotp(R0([146, 66 + b]), hd * 0.42)(q); };
  const HE = (x, y, rx, ry, a = 0) => ellR(...hq(x, y), rx, ry, a + A + hd * 0.42);
  const HC = (a, c, r1, r2) => capF(hq(...a), hq(...c), r1, r2);
  const HP = (pts) => polyF(pts.map((q) => hq(...q)));

  // ── 다리: 위 끝은 몸을 따라, 발굽은 땅에 (들림만큼 위로) ──
  const lg = { fn: [0, 0], ff: [0, 0], bn: [0, 0], bf: [0, 0], ...(p.legs ?? {}) };
  const slump = p.slump ?? 0;
  const leg = (top, o, m, front, far) => {
    const t = T(...top), fx = top[0] + o[0], fy = G - 6 - o[1];
    const ft = [fx, fy], kn = front ? [lerp(t, ft, 0.55)[0] + 2, lerp(t, ft, 0.55)[1]] : [lerp(t, ft, 0.5)[0] - 6, lerp(t, ft, 0.5)[1] + 1];
    const r0 = far ? 8.5 : 10;
    S.add(U(capF(t, kn, r0, r0 * 0.62), capF(kn, ft, r0 * 0.52, r0 * 0.42)), m, { lv: far ? -0.05 : 0, h: far ? 6 : 8 });
    // 며느리발톱 + 발굽 (둘로 갈라짐)
    S.add(polyF([[fx - 4.2, fy - 1], [fx + 4.6, fy - 1], [fx + 5.6, fy + 5.8], [fx + 0.6, fy + 5.8], [fx, fy + 3.5], [fx - 0.6, fy + 5.8], [fx - 4.8, fy + 5.8]]), M.hoof, { h: 3 });
    S.add(capF([fx - 4, fy - 3], [fx - 6, fy + 0.5], 1.2, 0.8), M.hoof, { h: 1.2, lift: 1 });
    !far && !p.block && S.carve(capF([fx + 0.3, fy + 1.5], [fx + 0.5, fy + 5.6], 0.4), 1.4, !1);
  };
  leg([128, 92], lg.ff, M.hideF, !0, !0);
  leg([72, 94], lg.bf, M.hideF, !1, !0);

  // ── 꼬리: 엉덩이 끝에서 늘어진 밧줄 + 털 술 ──
  const tw = p.tail ?? 0;
  S.add(U(C([44, 64], [36, 70 + tw * 3], 2.2, 1.6), C([36, 70 + tw * 3], [35 - tw * 2, 82], 1.6, 1.1)), M.hide, { h: 2 });
  S.add(E(35 - tw * 2, 85, 2.6, 4.2, 0.2), M.mane, { h: 2.4 });

  // ── 몸통: 처진 엉덩이 · 둥근 배 · 높은 어깨 혹 ──
  const body = U(E(92, 78, 50, 25, -0.08), E(124, 64, 30, 31, -0.2), E(60, 77, 27, 23, 0.1), E(140, 76, 18, 22, 0.3));
  S.add(body, M.hide, { h: 20, prof: "round" });
  S.add(E(126, 56, 20, 18, -0.3), M.hide, { blend: 6, h: 6 }); // 어깨 혹 근육
  S.add(E(62, 70, 18, 14, 0.2), M.hide, { blend: 5, h: 4 }); // 엉덩이 근육
  S.add(E(98, 92, 34, 9, 0), M.hide, { blend: 5, h: 2 }); // 배 아래 처짐
  S.carve(C([110, 72], [116, 90], 1.6, 1), 0.5); // 어깨 뒤 근육 경계
  S.carve(C([76, 66], [72, 86], 1.6, 1), 0.4); // 허리-엉덩이 경계
  // 흉터 셋 (옆구리 비스듬히)
  if (!p.block) {
    for (const [a, c] of [[[86, 70], [100, 80]], [[92, 66], [104, 74]], [[78, 80], [88, 86]]]) S.carve(C(a, c, 0.7, 0.5), 2.2, !1);
    S.tone(E(98, 96, 36, 8), -0.18); // 배 그늘
    S.tone(E(120, 50, 18, 10), 0.06);
  }
  // 가까운 쪽 앞어깨 · 뒷허벅지 덩이 (다리 위)
  S.add(E(132, 84, 14, 17, 0.2), M.hide, { blend: 5, h: 4 });
  S.add(E(66, 84, 16, 17, -0.1), M.hide, { blend: 5, h: 4 });

  // ── 등줄기 갈기: 엉덩이에서 어깨 혹 넘어 목까지 뻣뻣한 검은 털 ──
  const mn = p.mane ?? 0, sp = [];
  for (let i = 0; i <= 22; i++) {
    const u = i / 22, x = 48 + u * 104;
    const y = 58 - Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) * 30 + (u > 0.8 ? (u - 0.8) * 60 : 0) + (u < 0.15 ? (0.15 - u) * 30 : 0);
    const len = 5 + Math.sin(u * Math.PI) * 6 + mn * 4 + (i % 3 === 1 ? 2 : 0), lean = -0.5 - u * 0.4 + sh * 0.6 * (i % 2 ? 1 : -1);
    sp.push([x, y + 4], [x + Math.sin(lean) * len * 0.6 + 1.5, y - Math.cos(lean) * len * 0.9]);
  }
  sp.push([152, 70], [140, 68], [100, 52], [50, 64]);
  S.add(Pl(sp), M.mane, { h: 4, lift: 2.5 });

  // ── 이끼: 어깨 혹 · 등 · 엉덩이 위에 덩이, 늘어진 가닥 ──
  if (!p.block) {
    // 등을 덮은 이끼 (털 속에 자란 것: 높이는 그대로, 재질만) + 그 위로 낮게 솟은 덩이
    const back = (x) => 58 - Math.sin(Math.min(1, ((x - 48) / 104) * 1.25) * Math.PI * 0.62) * 30;
    // 군데군데 덩이 (어깨 혹이 가장 두껍고, 엉덩이 쪽은 드문드문)
    const mn2 = (x, y) => Math.sin(x * 0.29 + y * 0.11) * 0.6 + Math.sin(x * 0.71 - y * 0.37 + 2) * 0.4 + Math.sin(x * 1.3 + y * 0.9) * 0.25;
    S.paint((x, y) => { const top = T(x, back(x))[1], d = y - top, w = x > 104 && x < 138 ? 8 : x > 80 && x < 146 ? 5 : 3; return x > 62 && x < 146 && d > -2 && d < w + mn2(x, y) * 3 && mn2(x, y) > (x > 104 && x < 138 ? -0.55 : 0.05); }, M.moss);
    const mossAt = [[122, 38, 14, 5, -0.25], [104, 46, 12, 4.5, -0.12], [86, 53, 9, 4, 0], [134, 46, 7, 5, -0.6]];
    for (const [x, y, rx, ry, a] of mossAt) S.add((xx, yy) => E(x, y, rx, ry, a)(xx, yy) && Math.sin(xx * 0.8 + yy * 0.3) + Math.sin(xx * 0.33 - yy) > -1.1, M.moss, { lift: 2, h: 1.8, prof: "flat" });
    for (const [x, y] of [[116, 33], [127, 32], [98, 42], [111, 40], [131, 39]]) S.add(E(x, y, 2.4, 1.6), MOSS, { lift: 3, h: 1.2 });
    // 늘어진 이끼 가닥 (옆구리로)
    for (const [x, y, l] of [[112, 46, 12], [96, 52, 9], [130, 52, 10], [74, 60, 7]]) S.add(C([x, y], [x - 1.5 + sh * 2, y + l], 1.6, 0.7), M.mossD, { lift: 2, h: 1.4 });
    S.paint((x, y) => mossAt.some(([mx, my, rx, ry]) => { const q = T(mx, my); return ((x - q[0]) / rx) ** 2 + ((y - q[1] - 2) / (ry * 0.7)) ** 2 < 0.4 && y > q[1]; }), M.mossD);
  }

  // ── 부러진 창 셋: 등에 비스듬히 박혀 꺾여 있다 (하나엔 붉은 천) ──
  const spear = (base, ang, len, snap, rag) => {
    const tip = [base[0] + Math.cos(ang) * len, base[1] + Math.sin(ang) * len];
    S.add(C(base, tip, 1.7, 1.5), M.wood, { lift: 7, h: 2.2 });
    // 쪼개진 끝: 가시 둘
    if (snap) {
      const d = [Math.cos(ang), Math.sin(ang)], nx = -d[1], ny = d[0];
      S.add(Pl([[tip[0] + nx * 1.6, tip[1] + ny * 1.6], [tip[0] + d[0] * 5 + nx * 0.6, tip[1] + d[1] * 5 + ny * 0.6], [tip[0] + d[0] * 2, tip[1] + d[1] * 2], [tip[0] + d[0] * 3.6 - nx * 1.2, tip[1] + d[1] * 3.6 - ny * 1.2], [tip[0] - nx * 1.6, tip[1] - ny * 1.6]]), M.wood, { lift: 7, h: 1.8 });
    }
    // 박힌 자리: 쇠 고리 + 상처 살
    S.add(E(base[0], base[1], 2.6, 1.6, ang), M.iron, { lift: 6, h: 1.4 });
    p.block || S.decal(base[0] + 1, base[1] + b + 2, 0x3a0c0a);
    if (rag) {
      const q = lerp(base, tip, 0.55), w = sh * 3;
      S.add(Pl([[q[0] - 1, q[1]], [q[0] + 2, q[1] + 1], [q[0] - 2 + w, q[1] + 10], [q[0] - 4 + w, q[1] + 13], [q[0] - 4.5 + w, q[1] + 8]]), M.rag, { lift: 8, h: 1.2 });
    }
  };
  spear([108, 42], -2.3, 30, 1, 1);
  spear([90, 50], -2.0, 22, 1, 0);
  spear([126, 34], -1.75, 16, 0, 0);
  p.block || S.add(Pl([[127, 34], [126.5, 30], [129, 22], [131.5, 30], [130, 34]].map(([x, y]) => [x - 0.4 * (34 - y) + Math.cos(-1.75) * 16, y + Math.sin(-1.75) * 16 + 2])), M.iron, { lift: 9, h: 1.6 }); // 짧은 창의 날 끝이 아직 붙어 있음

  // ── 목 · 머리 ──
  S.add(U(C([134, 60], [152, 74], 17, 14)), M.hide, { blend: 6, h: 9 });
  const jaw = p.jaw ?? 0;
  // 두개골: 이마에서 길게 처져 코끝으로
  // 이마에서 곧게 길게 내려가는 쐐기 머리 (뺨이 넓고, 주둥이는 가늘어진다)
  const skull = HP([[138, 52], [150, 49], [160, 54], [172, 62], [184, 70], [194, 77], [198, 82], [197, 90], [190, 92], [176, 92], [160, 92], [146, 88], [136, 74]]);
  S.add(skull, M.hide, { h: 11, lift: 3 });
  S.add(HE(150, 74, 12, 13, 0.1), M.hide, { blend: 4, h: 4 }); // 넓은 뺨
  S.add(HE(156, 60, 8, 5, 0.5), M.hide, { blend: 3, h: 2.5 }); // 눈 위 뼈
  // 아래턱 (입 벌리면 내려감)
  S.add(HP([[148, 88], [168, 92 + jaw * 3], [190, 93 + jaw * 7], [189, 97 + jaw * 7], [168, 98 + jaw * 3], [150, 95]]), M.hide, { h: 5, lift: 2 });
  // 센 주둥이 털 · 턱수염
  S.paint((x, y) => { const q = hq(176, 84); return Math.hypot((x - q[0]) * 0.55, y - q[1]) < 8 && y > hq(176, 79)[1]; }, M.grey);
  S.add(HP([[146, 90], [158, 96 + jaw * 2], [153, 103 + jaw * 2], [146, 99], [142, 92]]), M.grey, { h: 2, lift: 2 });
  // 코 판 (납작한 원판, 콧구멍 둘)
  S.add(HE(198.5, 86, 3.4, 6.2, 0.15), M.snout, { lift: 2, h: 3 });
  if (!p.block) {
    S.carve(HE(199.5, 84, 0.8, 1.3, 0.15), 2.4, !1).carve(HE(199.8, 88.5, 0.8, 1.3, 0.15), 2.4, !1);
    S.carve(HC([176, 70], [190, 78], 0.6, 0.5), 1.2).carve(HC([172, 74], [186, 81], 0.5, 0.4), 1); // 콧등 주름
    S.carve(HC([156, 92], [190, 93 + jaw * 5], 0.7, 0.6), 2, !1); // 입 선
    if (jaw > 0.3) S.add(HP([[166, 93], [188, 94 + jaw * 3], [186, 96 + jaw * 6], [168, 96 + jaw * 2]]), mat([0x0a0404, 0x1a0808, 0x2a0e0e, 0x3a1414, 0x4a1a1a, 0x5a2222, 0x6a2a2a]), { lift: 2.5, h: 0.8 });
  }
  // 엄니: 먼 쪽(반쯤 부러짐) → 가까운 쪽(길게 휘어 올라감)
  S.add(U(HC([184, 93], [186, 87], 1.8, 1.5), HC([186, 87], [185, 84.5], 1.5, 1.3)), M.tusk, { lift: 1, h: 1.6 });
  const tk = [[180, 96 + jaw * 4], [185, 90 + jaw * 2], [186, 82], [182, 75], [177, 72]];
  S.add(U(HC(tk[0], tk[1], 2.4, 2.1), HC(tk[1], tk[2], 2.1, 1.7), HC(tk[2], tk[3], 1.7, 1.1), HC(tk[3], tk[4], 1.1, 0.5)), M.tusk, { lift: 5, h: 2.2 });
  p.block || S.carve(HC([185, 88], [185.5, 85], 0.35, 0.35), 1, !1).carve(HC([184, 78], [181, 75], 0.35, 0.35), 1, !1);
  // 귀: 뒤로 젖혀진 찢어진 귀 (ear: 세움)
  const er = p.ear ?? 0;
  S.add(HP([[146, 56], [140 - er * 2, 40 - er * 4], [137 - er * 2, 42 - er * 3], [138, 48], [134, 49], [142, 60]]), M.hide, { h: 2, lift: 4 });
  p.block || S.carve(HP([[139, 44], [137, 47], [140, 46]]), 2.4, !1);
  // 눈: 작고 깊이 박힌 눈
  if (!p.block) {
    const [ex, ey] = hq(158, 64).map((v, i) => v - [0, b][i]);
    S.carve(HE(158, 64, 2.8, 2, 0.3), 1.6);
    if (p.shut || p.blink) for (const dx of [-2, -1, 0, 1, 2]) S.decal(ex + dx, ey + b + 0.5, 0x120c0a);
    else if (p.dizzy) S.decal(ex - 1, ey + b - 1, 0xf0e0a0).decal(ex + 1, ey + b + 1, 0xf0e0a0).decal(ex + 1, ey + b - 1, 0xf0e0a0).decal(ex - 1, ey + b + 1, 0xf0e0a0);
    else { const c = p.rage ? EYER : EYEG; S.decal(ex - 1, ey + b, EYE).decal(ex, ey + b, c).decal(ex + 1, ey + b, p.rage ? 0xffb070 : 0xf0d080).decal(ex, ey + b + 1, EYE); }
    S.tone(HE(156, 57, 8, 3), 0.08);
  }

  // ── 가까운 다리 (몸 앞) ──
  leg([134, 96], lg.fn, M.hide, !0, !1);
  leg([64, 98], lg.bn, M.hide, !1, !1);
  void slump;
  const out = S.render({ debug: p.debug, rim: !p.block });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
const trot = (f, n, Am, lift) => { const ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph); return { fn: [Am * s, lift * Math.max(0, c)], bf: [Am * s, lift * Math.max(0, c)], ff: [-Am * s, lift * Math.max(0, -c)], bn: [-Am * s, lift * Math.max(0, -c)] }; };
export const HARR_ANIMS = {
  idle: [8, 6], move: [8, 10], scrape: [6, 12, !1], charge: [8, 18], skid: [4, 10, !1], stuck: [6, 10], pull: [4, 8, !1],
  digW: [5, 9, !1], dig: [5, 14, !1], shakeW: [4, 10, !1], shake: [6, 18], kickW: [3, 9, !1], kick: [4, 14, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1], stomp: [4, 10, !1],
};
export function harrPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  if (nm === "idle") return { bob: s * 0.7, head: 0.04 + Math.sin(ph + 0.6) * 0.04, tail: Math.sin(ph * 2) * 0.6, ear: f === 5 ? 1 : 0, blink: f === 3 };
  if (nm === "move") return { bob: -Math.abs(c) * 1.2 + 0.4, legs: trot(f, n, 7, 4), head: 0.06 + c * 0.03, tail: s };
  if (nm === "scrape") { const k = [0.2, 0.9, 0.5, 0.95, 0.4, 0][f]; return { head: 0.3, mane: 1, bob: 0.8, rot: 0.04, legs: { fn: [-k * 10, Math.sin(k * Math.PI) * 5], ff: [2, 0], bn: [-2, 0], bf: [-2, 0] }, ear: 1 }; }
  if (nm === "charge") return { bob: -Math.abs(c) * 2 + 1, legs: trot(f, n, 11, 6), head: 0.5, mane: 1, rot: 0.06, rage: 1, tail: 1, ear: 1 };
  if (nm === "skid") return { rot: [-0.06, -0.1, -0.08, -0.03][f], piv: [60, G], head: [0.3, 0.1, -0.05, 0][f], mane: 1, legs: { fn: [9, 0], ff: [8, 0], bn: [4, 0], bf: [3, 0] } };
  if (nm === "stuck") return { head: 0.55, rot: 0.08, mane: 1, dizzy: f % 3 !== 0, bob: 1, legs: { fn: [3 + s * 2, Math.max(0, s) * 3], ff: [2 - s * 2, Math.max(0, -s) * 3], bn: [-6 + c * 4, Math.max(0, c) * 4], bf: [-6 - c * 4, Math.max(0, -c) * 4] }, tail: s };
  if (nm === "pull") return { head: L(0.55, -0.1, t), rot: L(0.08, -0.04, t), mane: 1, bob: L(1, 0, t), legs: { fn: [L(3, -2, t), 0], ff: [L(2, -3, t), 0], bn: [-6, 0], bf: [-6, 0] } };
  if (nm === "digW") return { head: L(0.1, 0.9, t), rot: L(0, 0.1, t), bob: L(0, 2, t), mane: t, legs: { fn: [-2 * t, 0], ff: [-1 * t, 0], bn: [3 * t, 0], bf: [3 * t, 0] } };
  if (nm === "dig") return { head: [0.95, 0.4, -0.3, -0.6, -0.3][f], jaw: [0, 0.3, 0.8, 0.6, 0.2][f], rot: [0.1, 0.02, -0.08, -0.1, -0.04][f], piv: [60, G], bob: [2, 0, -1.5, -1, 0][f], mane: 1, legs: { fn: [2, [0, 3, 5, 3, 0][f]], ff: [1, [0, 2, 4, 2, 0][f]], bn: [-2, 0], bf: [-2, 0] } };
  if (nm === "shakeW") return { bob: L(0, 1.5, t), mane: t, head: 0.15, shake: [0, 0.3, -0.4, 0.5][f], legs: { fn: [2, 0], ff: [1, 0], bn: [-3, 0], bf: [-3, 0] } };
  if (nm === "shake") return { bob: 1 + (f % 2) * 0.8, mane: 1.4, head: 0.15 + (f % 2 ? 0.08 : -0.08), shake: f % 2 ? 1 : -1, jaw: 0.3, legs: { fn: [2, f % 2 ? 1.5 : 0], ff: [1, f % 2 ? 0 : 1.5], bn: [-3, 0], bf: [-3, 0] }, tail: f % 2 ? 1 : -1 };
  if (nm === "kickW") return { rot: L(0, 0.08, t), piv: [150, G], head: 0.35 * t, mane: t, legs: { bn: [-1, 2 * t], bf: [-1, 1.5 * t] }, ear: 1 };
  if (nm === "kick") return { rot: [0.16, 0.2, 0.12, 0.04][f], piv: [150, G], head: 0.4, mane: 1, legs: { bn: [[-16, 14], [-22, 16], [-12, 8], [-4, 2]][f], bf: [[-13, 12], [-19, 14], [-10, 6], [-3, 1]][f] } };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { head: -0.35 * k + 0.05, jaw: k, mane: 1.5 * k, rot: -0.07 * k, piv: [60, G], bob: -k * 1.5, rage: f > 2, ear: 1, legs: { fn: [3 * k, 4 * k * (f === 3 || f === 4 ? 1 : 0)], ff: [2 * k, 0] }, tail: k, shake: f > 2 && f < 6 ? (f % 2 ? 0.25 : -0.25) : 0 }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, dizzy: 1, bob: 9 * k, rot: 0.14 * k, piv: [60, G], head: 0.5 * k, mane: 0.3, legs: { fn: [5 * k, 9 * k], ff: [6 * k, 8 * k], bn: [-2, 0], bf: [-2, 0] }, jaw: 0.4 }; }
  if (nm === "hurt") return { hurt: f === 0, head: -0.15, bob: -0.6, ear: 1 };
  if (nm === "stomp") return { rot: [-0.08, -0.14, 0.02, 0][f], piv: [60, G], head: [0, -0.2, 0.3, 0.1][f], mane: 1, legs: { fn: [[2, 8], [3, 14], [1, 0], [0, 0]][f], ff: [[1, 6], [2, 10], [0, 0], [0, 0]][f] }, bob: [-1, -2, 1, 0][f] };
  if (nm === "die") {
    // 비틀 → 앞무릎 꺾임 → 엉덩이 내려앉음 → 고개 떨굼 → 마지막 숨
    const kf = [0, 0.15, 0.3, 0.55, 0.75, 0.85, 0.9, 0.95, 1, 1, 1, 1, 1, 1][f], hk = [0, 0, 0.05, 0.1, 0.2, 0.35, 0.55, 0.75, 0.9, 1, 1, 1, 1, 1][f];
    return { hurt: f === 0, dizzy: f < 7, shut: f >= 9, bob: 10 * kf + 8 * hk + (f >= 10 ? [0.6, 0, 0.4, 0][f - 10] : 0), rot: 0.16 * kf - 0.12 * hk, piv: [100, G], head: 0.3 + 0.6 * kf, jaw: f > 8 ? 0.3 : 0.1, mane: 0.6 * (1 - hk), legs: { fn: [6 * kf, 10 * kf], ff: [7 * kf, 9 * kf], bn: [-4 * hk, 9 * hk], bf: [-3 * hk, 8 * hk] }, shake: f < 3 ? [0.3, -0.3, 0.2][f] : 0, tail: -1 };
  }
  return {};
}
export const pxHarr = {
  fw: Math.round(DW * HK), fh: Math.round(DH * HK), w: 92, h: 66, // boss 표시 없음: 구역 보스는 보통 적 몸(e_ 그림)을 쓴다
  anims: HARR_ANIMS,
  px(nm, f, n) {
    return harrFrame(harrPose(nm, f, n));
  },
};
