// ④ 듄미스트 보스: 세 그림자 자하르 — 가면 쓴 사막 칼잡이 (키 ≈120px). 분신 둘과 함께 셋이 나옴
//   px3 조각 도구로 그림. 오른쪽을 본다. 발끝 = 그림 맨 아래 줄
//   구조: 머리에 감은 천(뒤로 길게 날리는 끝자락) · 얼굴을 덮은 뼈빛 가면(눈구멍 둘 · 이마에 금 간 무늬)
//         어깨에 걸친 해진 망토 · 가죽 띠를 두른 긴 웃옷 · 허리띠에 칼집 · 헐렁한 바지 · 천으로 감은 발
//         휜 칼(샴시르) 하나 — 날은 바랜 쇠, 손잡이에 감은 끈
//   빛깔: 모래 바랜 쪽빛 천 · 녹슨 붉은 띠 · 가면 상아 · 칼날 잿빛 쇠
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const CLOTH = mat([0x060a10, 0x0e1622, 0x182434, 0x243446, 0x324658, 0x425a6c, 0x567082], { tex: "cloth", amp: 0.5 });
const CLOTHF = mat([0x04060a, 0x0a0e16, 0x101622, 0x181e2c, 0x202836, 0x283240, 0x323c4a], { tex: "cloth", amp: 0.4 });
const SAND = mat([0x1a140c, 0x342818, 0x4e3e26, 0x6a5434, 0x866c44, 0xa08656, 0xbaa06a], { tex: "cloth", amp: 0.5 });
const SASH = mat([0x140604, 0x2a0e08, 0x42180e, 0x5a2414, 0x72301a, 0x8a3e22, 0xa04e2c], { tex: "cloth", amp: 0.4 });
const LEATH = mat([0x0e0806, 0x1e120c, 0x2e1c12, 0x3e2818, 0x50341e, 0x624226, 0x74502e], { tex: "leather", amp: 0.5 });
const MASK = mat([0x2a2418, 0x4a4232, 0x6a604a, 0x8a8066, 0xaaa084, 0xc6bea0, 0xe0d8bc], { tex: "clay", amp: 0.3 });
const STEEL = mat([0x16181a, 0x2c3034, 0x464c52, 0x626a72, 0x808a92, 0xa2acb4, 0xd0d8de], { tex: "metal", amp: 0.5, dir: 0.3, spec: 1 });
const SKIN = mat([0x140a06, 0x2a160c, 0x422414, 0x5a321c, 0x704226, 0x865432, 0x9a663e], { tex: "skin", amp: 0.3 });

export const ZK = 0.78;
const DW = 220, DH = 170, G = DH - 1, AX = 100;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · lean(+ 앞으로) · crouch · legs [[발 x, 들림] 앞 · 뒤] · sA [어깨, 팔꿈치] 칼 팔 (0 = 아래, + 앞으로) · oA 다른 팔
//    blade 칼 각(손목 기준, 0 = 팔 방향) · cape 망토 날림(0~1) · scarf 머리천 날림 · eyes 가면 눈빛 · hurt · shut · lunge
export function zaharFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? ZK, ax: AX });
  const cr = p.crouch ?? 0, b = (p.bob ?? 0) + cr * 14, ln = p.lean ?? 0;
  const hipY = 108 + b, hip = [AX + ln * 4, hipY];
  const R0 = rotp([AX, hipY], ln * 0.35);
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + ln * 0.35);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const cf = p.cape ?? 0.2, sf = p.scarf ?? 0.3;
  // ── 다리 ──
  const legs = p.legs ?? [[6, 0], [-6, 0]];
  const leg = (dx, lf, far) => {
    const h0 = [hip[0] + dx, hip[1]], fx = AX + dx + lf[0], fy = G - lf[1];
    const kn = [lerp(h0[0], fx, 0.5) + 8 + cr * 10, lerp(h0[1], fy, 0.5) - cr * 4];
    const M = far ? CLOTHF : SAND;
    S.add(U(capF(h0, kn, 10, 9), capF(kn, [fx, fy - 8], 9, 6)), M, { h: far ? 6 : 8, lift: far ? 0 : 2 });
    S.add(capF([fx - 4, fy - 6], [fx + 10, fy - 2], 5, 4), far ? CLOTHF : LEATH, { lift: far ? 0 : 3, h: 4 });
    // 정강이에 감은 천
    far || S.carve((x, y) => [0.3, 0.55, 0.8].some((u) => capF([lerp(kn[0], fx, u) - 6, lerp(kn[1], fy - 8, u)], [lerp(kn[0], fx, u) + 6, lerp(kn[1], fy - 8, u) + 2], 0.7, 0.7)(x, y)), 0.8);
  };
  // ── 먼 쪽 망토 자락 · 머리천 끝 (뒤로 날림) ──
  S.add(Pl([[AX - 14, 54], [AX - 40 - cf * 30, 70 + cf * 6], [AX - 46 - cf * 40, 110 - cf * 16], [AX - 34 - cf * 34, 128 - cf * 20], [AX - 22 - cf * 20, 118], [AX - 12, 120], [AX - 6, 60]]), CLOTHF, { h: 4, prof: "flat" });
  leg(-8, legs[1], 1);
  // ── 다른 팔 (먼 쪽) ──
  const oA = p.oA ?? [0.2, 0.3];
  const shF = [AX - 6, 60], elF = [shF[0] + Math.sin(oA[0]) * 24, shF[1] + Math.cos(oA[0]) * 24], whF = [elF[0] + Math.sin(oA[0] + oA[1]) * 22, elF[1] + Math.cos(oA[0] + oA[1]) * 22];
  S.add(U(C(shF, elF, 6, 5), C(elF, whF, 5, 4)), CLOTHF, { h: 5 });
  S.add(E(whF[0], whF[1], 4, 4), LEATH, { lift: 1, h: 3 });
  // ── 몸통: 긴 웃옷 (허리 아래 갈라진 자락) ──
  S.add(Pl([[AX - 14, 56], [AX + 14, 56], [AX + 18, 84], [AX + 14, 108], [AX + 22, 132 - cr * 8], [AX + 4, 128], [AX - 6, 134 - cr * 6], [AX - 20, 126], [AX - 16, 104], [AX - 18, 80]]), CLOTH, { h: 14 });
  S.add(E(AX + 4, 70, 14, 12), CLOTH, { blend: 5, h: 4 });
  for (const x of [-6, 4, 12]) S.carve(C([AX + x, 110], [AX + x + 3, 128], 0.8, 0.8), 1);
  // 가죽 띠 (어깨에서 허리로 비스듬히) · 허리띠 · 칼집
  S.add(Pl([[AX - 12, 56], [AX - 6, 56], [AX + 16, 96], [AX + 10, 98]]), LEATH, { lift: 3, h: 2 });
  S.add(Pl([[AX - 18, 94], [AX + 18, 92], [AX + 18, 100], [AX - 18, 102]]), SASH, { lift: 2, h: 3 });
  S.add(Pl([[AX - 18, 96], [AX - 22, 100], [AX - 44, 124], [AX - 40, 127], [AX - 16, 104]]), LEATH, { lift: 3, h: 3 });
  // 허리띠 매듭 · 늘어진 끝
  S.add(C([AX + 10, 98], [AX + 14, 116], 3, 2), SASH, { lift: 4, h: 2 });
  leg(8, legs[0], 0);
  // ── 머리: 감은 천 · 가면 ──
  const hd = [AX + 6, 40];
  S.add(E(hd[0], hd[1], 14, 15), CLOTH, { h: 12 });
  S.add(E(hd[0] - 4, hd[1] - 6, 14, 10, -0.3), CLOTH, { blend: 4, h: 4 });
  for (let i = 0; i < 3; i++) S.carve(C([hd[0] - 12, hd[1] - 12 + i * 5], [hd[0] + 10, hd[1] - 14 + i * 6], 0.7, 0.7), 1);
  // 머리천 끝 (뒤로 날리는 두 갈래)
  S.add(U(C([hd[0] - 10, hd[1] + 2], [hd[0] - 30 - sf * 14, hd[1] + 10 - sf * 10], 5, 4), C([hd[0] - 30 - sf * 14, hd[1] + 10 - sf * 10], [hd[0] - 48 - sf * 22, hd[1] + 18 - sf * 16], 4, 2)), CLOTH, { lift: 2, h: 3 });
  S.add(C([hd[0] - 10, hd[1] + 6], [hd[0] - 28 - sf * 10, hd[1] + 22 - sf * 4], 4, 2), CLOTHF, { h: 2 });
  // 가면: 얼굴을 덮는 길쭉한 판 · 눈구멍 · 이마 금 무늬
  S.add(Pl([[hd[0] + 2, hd[1] - 10], [hd[0] + 14, hd[1] - 8], [hd[0] + 16, hd[1] + 6], [hd[0] + 10, hd[1] + 16], [hd[0] + 2, hd[1] + 12]]), MASK, { lift: 4, h: 5 });
  S.carve(E(hd[0] + 11, hd[1] - 1, 3.2, 2.2, -0.2), 3);
  S.carve(E(hd[0] + 4, hd[1] - 1, 1.6, 2, 0), 2);
  S.carve(C([hd[0] + 9, hd[1] + 3], [hd[0] + 7, hd[1] + 13], 0.6, 0.5), 1.2);
  S.carve(C([hd[0] + 8, hd[1] - 9], [hd[0] + 11, hd[1] - 4], 0.6, 0.5), 1);
  S.carve(C([hd[0] + 6, hd[1] + 8], [hd[0] + 13, hd[1] + 9], 0.6, 0.6), 1);
  // 목 (가면 아래 살짝)
  S.add(E(hd[0] + 2, hd[1] + 16, 5, 4), SKIN, { h: 3 });
  // ── 가까운 망토 자락 (어깨에서) ──
  S.add(Pl([[AX - 6, 54], [AX + 10, 54], [AX + 4, 70], [AX - 18 - cf * 16, 92 - cf * 10], [AX - 26 - cf * 22, 88 - cf * 14], [AX - 14, 64]]), CLOTH, { lift: 3, h: 4, prof: "flat" });
  // ── 칼 팔 ──
  const sA = p.sA ?? [0.3, 0.6];
  const sh = [AX + 8, 60], el = [sh[0] + Math.sin(sA[0]) * 25, sh[1] + Math.cos(sA[0]) * 25], wr = [el[0] + Math.sin(sA[0] + sA[1]) * 22, el[1] + Math.cos(sA[0] + sA[1]) * 22];
  S.add(U(C(sh, el, 7, 6), C(el, wr, 6, 4.5)), CLOTH, { lift: 3, h: 6 });
  S.add(C([el[0] + (wr[0] - el[0]) * 0.5, el[1] + (wr[1] - el[1]) * 0.5], wr, 5, 4.5), LEATH, { lift: 4, h: 4 });
  // 칼: 손목에서 칼 각도로 · 휜 날 (끝으로 갈수록 넓어졌다 뾰족)
  const ba = sA[0] + sA[1] + (p.blade ?? -1.2), dir = [Math.sin(ba), Math.cos(ba)], nrm = [dir[1], -dir[0]];
  const hilt0 = T(wr[0] - dir[0] * 8, wr[1] - dir[1] * 8), hilt1 = T(wr[0] + dir[0] * 6, wr[1] + dir[1] * 6);
  S.add(capF(hilt0, hilt1, 2, 2), LEATH, { lift: 6, h: 2 });
  S.add(capF(T(wr[0] + dir[0] * 6 - nrm[0] * 6, wr[1] + dir[1] * 6 - nrm[1] * 6), T(wr[0] + dir[0] * 6 + nrm[0] * 6, wr[1] + dir[1] * 6 + nrm[1] * 6), 1.6, 1.6), STEEL, { lift: 7, h: 2 });
  const bl = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, L0 = 6 + u * 62, cv = u * u * 10, w = (2.4 + Math.sin(u * Math.PI * 0.85) * 2.8) * (u > 0.88 ? (1 - u) * 8 : 1);
    const cx = wr[0] + dir[0] * L0 + nrm[0] * cv, cy = wr[1] + dir[1] * L0 + nrm[1] * cv;
    bl.push([[cx - nrm[0] * w * 0.3, cy - nrm[1] * w * 0.3], [cx + nrm[0] * w, cy + nrm[1] * w]]);
  }
  S.add(polyF([...bl.map((q) => T(...q[0])), ...bl.map((q) => T(...q[1])).reverse()]), STEEL, { lift: 8, h: 3, prof: "sharp" });
  S.add(E(wr[0], wr[1], 4.5, 4.5), SKIN, { lift: 9, h: 3 });
  // ── 가면 눈빛 ──
  const [ex, ey] = T(hd[0] + 11, hd[1] - 1);
  if (!p.shut) S.decal(ex, ey, p.eyes ? 0xffe0a0 : 0xc8a060), S.decal(ex - 1, ey, 0x6a4a20);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const T2 = Math.PI * 2, L = lerp;
const gait = (s, c, a, h) => [[8 + s * a, Math.max(0, c) * h], [-8 - s * a, Math.max(0, -c) * h]];
export const ZAHAR_ANIMS = {
  idle: [8, 6], move: [8, 12],
  cutW: [4, 9, !1], cut: [4, 16, !1],
  dashW: [4, 9, !1], dash: [4, 14],
  wallW: [5, 9, !1], wall: [4, 12, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function zaharPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  if (nm === "idle") return { bob: s * 0.6, sA: [0.35, 0.55], blade: -1.3 + s * 0.04, oA: [0.15, 0.4], cape: 0.2 + s * 0.06, scarf: 0.3 + s * 0.1, legs: [[10, 0], [-10, 0]], crouch: 0.15 };
  if (nm === "move") return { bob: -Math.abs(s) * 2, lean: 0.25, legs: gait(s, c, 12, 8), sA: [0.6, 0.4], blade: -1.6, oA: [-0.2 - s * 0.2, 0.5], cape: 0.5, scarf: 0.6 };
  // 순간 베기: 칼을 뒤로 감춤(몸을 낮춤) → 한 번에 앞을 가름
  if (nm === "cutW") return { crouch: 0.5 * t, lean: 0.2 * t, sA: [L(0.35, -0.8, t), L(0.55, 1.4, t)], blade: L(-1.3, -0.4, t), oA: [0.6 * t, 0.4], cape: 0.3, scarf: 0.4, eyes: 1, legs: [[18 * t + 10, 0], [-16 * t - 10, 0]] };
  if (nm === "cut") return { crouch: 0.4, lean: [0.6, 0.7, 0.6, 0.5][f], sA: [[2.2, 2.5, 2.4, 2.2][f], [0.1, 0, 0, 0.1][f]], blade: [-0.2, 0.1, 0.2, 0.2][f], oA: [-0.6, 0.5], cape: 0.9, scarf: 1, eyes: 1, legs: [[30, 0], [-26, 0]] };
  // 교차 돌진: 칼을 옆구리에 붙이고 낮게 달려 지나감
  if (nm === "dashW") return { crouch: 0.6 * t, lean: 0.5 * t, sA: [L(0.35, -0.3, t), 1.2], blade: -1.8, oA: [-0.4 * t, 0.6], cape: 0.4, scarf: 0.5, eyes: 1, legs: [[20, 0], [-22, 0]] };
  if (nm === "dash") return { crouch: 0.5, lean: 0.8, bob: -Math.abs(s) * 2, sA: [-0.4, 1.3], blade: -1.9, oA: [-0.6, 0.6], cape: 1, scarf: 1, eyes: 1, legs: gait(s, c, 18, 10) };
  // 모래 벽: 칼을 거꾸로 땅에 꽂음
  if (nm === "wallW") return { sA: [L(0.35, 2.6, t), L(0.55, 0.3, t)], blade: L(-1.3, -2.9, t) , oA: [L(0.15, 2.4, t), 0.3], cape: 0.3, scarf: 0.4, eyes: 1, legs: [[12, 0], [-12, 0]] };
  if (nm === "wall") return { crouch: [0.6, 0.8, 0.7, 0.6][f], sA: [1.4, 0.4], blade: -1.85, oA: [1.3, 0.4], cape: [0.8, 0.6, 0.4, 0.3][f], scarf: 0.6, eyes: 1, legs: [[16, 0], [-16, 0]] };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { sA: [0.35 + k * 1.4, 0.55 - k * 0.3], blade: -1.3 + k * 0.4, oA: [k * 1.6, 0.3], cape: 0.3 + k * 0.6, scarf: 0.4 + k * 0.6, eyes: f > 2, legs: [[14, 0], [-14, 0]] }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, crouch: 1.6 * k, lean: 0.4 * k, sA: [1.5, 1.0], blade: -2.5, oA: [0.3, 0.3], shut: f > 1, legs: [[24 * k, 0], [-18 * k, 0]], cape: 0.1 }; }
  if (nm === "hurt") return { hurt: f === 0, lean: -0.25, sA: [0.1, 0.6], blade: -1.2, oA: [0.6, 0.6], cape: 0.6, scarf: 0.6 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, shut: f > 8, crouch: 2 * k, lean: L(-0.2, 0.7, k), sA: [L(0.3, 1.8, k), 0.8], blade: L(-1.3, -2.4, k), oA: [0.6 * k, 0.4], cape: 0.6 - 0.5 * k, scarf: 0.6 - 0.5 * k, legs: [[22 * k, 0], [-20 * k, 0]] }; }
  return {};
}
export const pxZahar = {
  fw: Math.round(DW * ZK), fh: Math.round(DH * ZK), w: 40, h: 96,
  anims: ZAHAR_ANIMS,
  px: (nm, f, n) => zaharFrame(zaharPose(nm, f, n)),
};
