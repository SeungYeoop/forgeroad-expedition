// ④ 미러딥 보스: 거울 기사 이레 — 은빛 판금 기사 (키 ≈140px). 들고 있는 은빛 무기가 내 무기 계열의 꼴로 바뀜
//   px3 조각 도구로 그림. 오른쪽을 본다. 발끝 = 그림 맨 아래 줄
//   구조: 둥근 정수리의 통투구(가로 눈틈 · 숨구멍) · 목가리개 · 겹친 어깨받이 · 거울처럼 닦인 가슴판
//         허리 아래 겹판(폴드) · 바랜 잿빛 겉옷 자락(앞뒤로 갈라짐) · 허벅지판 · 무릎받이 · 정강이판 · 쇠신
//         먼 팔에 금 간 거울 방패(연 모양) · 가까운 손에 녹은 은 무기 (검 · 대검 · 창 · 활)
//   빛깔: 푸른 기 도는 은 · 거울면 차가운 하늘빛 · 겉옷 잿빛 쪽 · 눈틈 엷은 하늘빛
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const SILV = mat([0x0c1016, 0x1e242e, 0x343c48, 0x4e5866, 0x6e7a88, 0x96a2b0, 0xd2dae4], { tex: "metal", amp: 0.45, dir: 0.4, spec: 1 });
const SILVF = mat([0x06080c, 0x10141a, 0x1c222a, 0x2a323c, 0x3a444e, 0x4c5662, 0x606a76], { tex: "metal", amp: 0.4, dir: 0.4, spec: 0.6 });
const MAIL = mat([0x080a0e, 0x14181e, 0x20262e, 0x2e3640, 0x3e4852, 0x505a66, 0x646e7a], { tex: "scale", amp: 0.6 });
const CLOTH = mat([0x0a0c12, 0x161a24, 0x222836, 0x303848, 0x40485a, 0x525a6c, 0x666e80], { tex: "cloth", amp: 0.5 });
const CLOTHF = mat([0x050608, 0x0c0e14, 0x14181e, 0x1c2028, 0x242a34, 0x2e3440, 0x38404c], { tex: "cloth", amp: 0.4 });
const LEATH = mat([0x0c0806, 0x1a120c, 0x281c12, 0x362618, 0x46321e, 0x564026, 0x684e30], { tex: "leather", amp: 0.5 });
const MIRR = mat([0x0e1a26, 0x1e3042, 0x34506a, 0x52728e, 0x7896b0, 0xa6c2d6, 0xe4f2fa], { tex: "glass", amp: 0.35, dir: 0.6, spec: 1 });
const LIQ = mat([0x10161e, 0x26303c, 0x40505e, 0x627484, 0x8a9cac, 0xb8c8d4, 0xf0f6fa], { tex: "metal", amp: 0.3, dir: 0.2, spec: 1 });

export const IK = 0.8;
const DW = 290, DH = 200, G = DH - 1, AX = 112, OY = 20;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · lean · crouch · legs [[발 x, 들림] 앞 · 뒤] · sA [어깨, 팔꿈치] 무기 팔 · oA 방패 팔
//    wp 무기 꼴(sw 검 · gr 대검 · sp 창 · bw 활) · blade 무기 각(손목 기준) · shield 0 = 옆에 늘어뜨림 · 1 = 앞으로 들어 막음
//    glow 거울빛(0~1) · cape 겉옷 날림 · eyes · shut · hurt · arrow(활: 시위에 건 화살) · draw(활 당김 0~1)
export function ireFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? IK, ax: AX });
  const cr = p.crouch ?? 0, b = (p.bob ?? 0) + cr * 14, ln = p.lean ?? 0;
  const hipY = 108 + OY + b, hip = [AX + ln * 4, hipY];
  const R0 = rotp([AX, hipY], ln * 0.3);
  const T = (x, y) => R0([x, y + OY + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + ln * 0.3);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const cf = p.cape ?? 0.2, sh1 = p.shield ?? 0;
  const legs = p.legs ?? [[8, 0], [-8, 0]];
  // ── 다리: 허벅지판 · 무릎받이 · 정강이판 · 쇠신 ──
  const leg = (dx, lf, far) => {
    const h0 = [hip[0] + dx, hip[1]], fx = AX + dx + lf[0], fy = G - lf[1];
    const kn = [lerp(h0[0], fx, 0.5) + 9 + cr * 12, lerp(h0[1], fy, 0.5) - cr * 5];
    const A = far ? SILVF : SILV;
    S.add(capF(h0, kn, 8, 7), MAIL, { h: 5 });
    S.add(capF([h0[0], h0[1] + 2], [kn[0] - 1, kn[1] - 6], 10, 8), A, { h: far ? 6 : 9, lift: far ? 0 : 2 });
    S.add(capF([kn[0], kn[1] + 4], [fx, fy - 10], 8.5, 6.5), A, { h: far ? 6 : 9, lift: far ? 0 : 2 });
    S.add(ellR(kn[0] + 2, kn[1], 8, 7), A, { lift: far ? 1 : 4, h: 6 });
    far || S.carve(capF([kn[0] - 5, kn[1] + 3], [kn[0] + 7, kn[1] + 2], 0.6, 0.6), 1.2);
    far || S.add(ellR(kn[0] + 7, kn[1] - 1, 3, 4), A, { lift: 6, h: 3 });
    // 쇠신 (겹친 쇠판)
    S.add(polyF([[fx - 9, fy - 12], [fx + 5, fy - 12], [fx + 17, fy - 3], [fx + 18, fy], [fx - 9, fy]]), A, { lift: far ? 0 : 3, h: 5 });
    if (!far) for (const u of [3, 8]) S.carve(capF([fx + u - 2, fy - 11 + u * 0.4], [fx + u + 1, fy - 1], 0.5, 0.5), 1);
    // 정강이판 한가운데 등줄
    far || S.add(capF([kn[0] + 2, kn[1] + 8], [fx + 2, fy - 14], 1.6, 1.2), A, { lift: 5, h: 2 });
  };
  // ── 먼 쪽 겉옷 자락 (뒤로) ──
  S.add(Pl([[AX - 14, 96], [AX - 4, 96], [AX - 10, 140 - cr * 8], [AX - 26 - cf * 30, 150 - cf * 18 - cr * 8], [AX - 30 - cf * 34, 132 - cf * 18], [AX - 20, 110]]), CLOTHF, { h: 4, prof: "flat" });
  leg(-8, legs[1], 1);
  // ── 방패 팔 (먼 쪽) · 늘어뜨린 방패는 몸 뒤 ──
  const oA = p.oA ?? [0.15, 0.5];
  const shF = [AX - 4, 62], elF = [shF[0] + Math.sin(oA[0]) * 24, shF[1] + Math.cos(oA[0]) * 24], whF = [elF[0] + Math.sin(oA[0] + oA[1]) * 22, elF[1] + Math.cos(oA[0] + oA[1]) * 22];
  S.add(U(C(shF, elF, 7, 6), C(elF, whF, 6, 5)), SILVF, { h: 6 });
  const shield = (cx, cy, a, front) => {
    // 연 모양 방패: 거울면 · 은 테 · 금 간 자국
    const R = rotp([cx, cy], a);
    const pts = [[cx - 20, cy - 26], [cx + 20, cy - 26], [cx + 22, cy - 6], [cx + 14, cy + 20], [cx, cy + 38], [cx - 14, cy + 20], [cx - 22, cy - 6]].map(R);
    const inner = [[cx - 16, cy - 22], [cx + 16, cy - 22], [cx + 18, cy - 6], [cx + 11, cy + 18], [cx, cy + 32], [cx - 11, cy + 18], [cx - 18, cy - 6]].map(R);
    S.add(polyF(pts.map((q) => T(...q))), front ? SILV : SILVF, { lift: front ? 10 : 0, h: 6 });
    S.add(polyF(inner.map((q) => T(...q))), MIRR, { lift: front ? 12 : 1, h: 3, keepMat: !0 });
    // 금: 한 점에서 갈라진 줄들
    const o = R([cx + 5, cy + 2]);
    for (const [ex, ey] of [[cx + 14, cy - 18], [cx - 10, cy - 20], [cx - 14, cy + 10], [cx + 2, cy + 28], [cx + 16, cy + 8]]) {
      const q = R([ex, ey]);
      S.carve(capF(T(...o), T(lerp(o[0], q[0], 0.95), lerp(o[1], q[1], 0.95)), 0.6, 0.4), 1.4);
    }
    // 한가운데 돋을 장식
    S.add(ellR(...T(...R([cx, cy])), 4, 4), front ? SILV : SILVF, { lift: front ? 14 : 2, h: 3 });
  };
  if (sh1 < 0.5) shield(whF[0] - 6, whF[1] + 6, -0.2 + (p.shTilt ?? 0), 0);
  // ── 몸통: 쇠사슬 · 가슴판 · 겹판 ──
  S.add(Pl([[AX - 14, 64], [AX + 14, 64], [AX + 16, 100], [AX + 14, 114], [AX - 16, 114], [AX - 18, 96]]), MAIL, { h: 10 });
  S.add(Pl([[AX - 16, 64], [AX + 14, 62], [AX + 22, 76], [AX + 20, 94], [AX + 12, 104], [AX - 6, 106], [AX - 18, 96], [AX - 20, 76]]), SILV, { h: 14, lift: 2 });
  S.add(E(AX + 8, 82, 12, 14), SILV, { blend: 5, h: 5 });
  // 가슴판 등줄 · 거울처럼 닦인 넓은 면
  S.add(C([AX + 14, 66], [AX + 16, 100], 1.6, 1.2), SILV, { lift: 6, h: 2 });
  S.paint && S.paint(E(AX + 8, 78, 6, 9, 0.2), MIRR);
  // 허리 아래 겹판 (폴드) 셋
  for (let i = 0; i < 3; i++) {
    const y = 104 + i * 6;
    S.add(Pl([[AX - 17 - i, y], [AX + 15 + i, y - 1], [AX + 17 + i, y + 6], [AX - 18 - i, y + 7]]), SILV, { lift: 3 + i, h: 3 });
    S.carve(C([AX - 17 - i, y + 6], [AX + 17 + i, y + 5], 0.5, 0.5), 1);
  }
  // 겉옷 앞자락 (가운데 갈라짐)
  S.add(Pl([[AX - 4, 118], [AX + 12, 118], [AX + 16 + cf * 6, 150 - cr * 8], [AX + 6, 154 - cr * 8], [AX - 2, 146 - cr * 6]]), CLOTH, { lift: 5, h: 3, prof: "flat" });
  S.carve(C([AX + 4, 124], [AX + 8, 150 - cr * 8], 0.6, 0.6), 1);
  // 칼띠
  S.add(Pl([[AX - 18, 112], [AX + 18, 110], [AX + 18, 116], [AX - 18, 118]]), LEATH, { lift: 8, h: 2 });
  S.add(E(AX + 10, 114, 3, 3.5), SILV, { lift: 10, h: 2 });
  leg(8, legs[0], 0);
  // ── 목가리개 · 투구 ──
  const hd = [AX + 6, 46];
  S.add(E(hd[0] - 2, 62, 14, 7), SILV, { h: 6, lift: 3 });
  S.carve(C([hd[0] - 14, 63], [hd[0] + 10, 63], 0.5, 0.5), 1);
  S.add(E(hd[0], hd[1], 14, 16), SILV, { h: 13, lift: 4 });
  S.add(Pl([[hd[0] + 2, hd[1] - 12], [hd[0] + 15, hd[1] - 8], [hd[0] + 16, hd[1] + 10], [hd[0] + 10, hd[1] + 16], [hd[0] - 4, hd[1] + 16]]), SILV, { lift: 6, h: 6 });
  // 정수리 등줄 · 눈틈 · 숨구멍
  S.add(capF(T(hd[0] - 12, hd[1] - 8), T(hd[0] + 12, hd[1] - 12), 1.8, 1.4), SILV, { lift: 9, h: 2 });
  S.carve(C([hd[0] + 3, hd[1] - 2], [hd[0] + 16, hd[1] - 1], 1.4, 1.2), 3);
  S.carve(C([hd[0] + 15, hd[1] - 9], [hd[0] + 16, hd[1] + 10], 0.6, 0.6), 1);
  for (const [x, y] of [[hd[0] + 9, hd[1] + 6], [hd[0] + 12, hd[1] + 6], [hd[0] + 9, hd[1] + 10], [hd[0] + 12, hd[1] + 10]]) S.carve(E(x, y, 0.8, 0.8), 1.6);
  // ── 겹친 어깨받이 (가까운 쪽) ──
  for (let i = 0; i < 3; i++) S.add(E(AX + 6 - i * 1, 68 + i * 6, 15 - i * 2, 9 - i, -0.2), SILV, { lift: 8 + i, h: 4 });
  S.carve(C([AX - 6, 72], [AX + 18, 70], 0.5, 0.5), 1);
  S.carve(C([AX - 4, 78], [AX + 16, 76], 0.5, 0.5), 1);
  // ── 가까운 겉옷 자락 (뒤로 날림) ──
  S.add(Pl([[AX - 16, 116], [AX - 6, 116], [AX - 14, 146 - cr * 8], [AX - 30 - cf * 26, 156 - cf * 16 - cr * 8], [AX - 26 - cf * 20, 136 - cf * 12]]), CLOTH, { lift: 4, h: 3, prof: "flat" });
  // ── 무기 팔 ──
  const sA = p.sA ?? [0.3, 0.6];
  const sh = [AX + 6, 70], el = [sh[0] + Math.sin(sA[0]) * 25, sh[1] + Math.cos(sA[0]) * 25], wr = [el[0] + Math.sin(sA[0] + sA[1]) * 22, el[1] + Math.cos(sA[0] + sA[1]) * 22];
  S.add(U(C(sh, el, 7, 6), C(el, wr, 6, 5)), MAIL, { lift: 9, h: 5 });
  S.add(C(sh, [lerp(sh[0], el[0], 0.75), lerp(sh[1], el[1], 0.75)], 7.5, 6.5), SILV, { lift: 10, h: 6 });
  S.add(E(el[0], el[1], 5.5, 5.5), SILV, { lift: 11, h: 4 });
  S.add(C([lerp(el[0], wr[0], 0.25), lerp(el[1], wr[1], 0.25)], wr, 6, 5.5), SILV, { lift: 11, h: 5 });
  // ── 무기 (녹은 은) ──
  const ba = sA[0] + sA[1] + (p.blade ?? -1.2), dir = [Math.sin(ba), Math.cos(ba)], nrm = [dir[1], -dir[0]];
  const at = (u, v = 0) => T(wr[0] + dir[0] * u + nrm[0] * v, wr[1] + dir[1] * u + nrm[1] * v);
  const blade = (L0, L1, w0, w1, tip) => {
    const side = [], other = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12, L = lerp(L0, L1, u), w = lerp(w0, w1, u) * (u > tip ? (1 - u) / (1 - tip) : 1);
      side.push(at(L, w)), other.push(at(L, -w));
    }
    S.add(polyF([...side, ...other.reverse()]), LIQ, { lift: 14, h: 3, prof: "sharp" });
  };
  const wp = p.wp ?? "sw";
  if (wp === "sw") {
    S.add(capF(at(-10), at(5), 2, 2), LEATH, { lift: 13, h: 2 });
    S.add(ellR(...at(-12), 3, 3), LIQ, { lift: 13, h: 2 });
    S.add(capF(at(6, -9), at(6, 9), 2, 2), LIQ, { lift: 15, h: 2 });
    blade(7, 74, 3.6, 2.6, 0.86);
    S.carve(capF(at(10), at(56), 0.6, 0.5), 1);
  } else if (wp === "gr") {
    S.add(capF(at(-22), at(5), 2.4, 2.4), LEATH, { lift: 13, h: 2 });
    S.add(ellR(...at(-24), 4, 4), LIQ, { lift: 13, h: 3 });
    S.add(capF(at(7, -14), at(7, 14), 3, 3), LIQ, { lift: 15, h: 3 });
    S.add(capF(at(10), at(20), 3.2, 3.2), LIQ, { lift: 14, h: 2 });
    blade(20, 104, 6.4, 5.2, 0.88);
    S.carve(capF(at(24), at(84), 0.9, 0.7), 1.2);
  } else if (wp === "sp") {
    S.add(capF(at(-40), at(66), 2, 2), LIQ, { lift: 13, h: 2 });
    for (const u of [-34, 58]) S.add(capF(at(u - 3), at(u + 3), 2.8, 2.8), LIQ, { lift: 14, h: 2 });
    blade(64, 94, 5.5, 1, 0.55);
    S.carve(capF(at(68), at(86), 0.5, 0.4), 1);
  } else {
    // 활: 손을 가운데로 위아래 휜 날개 · 시위 · (화살)
    const dr = p.draw ?? 0, lim = [];
    for (let i = -10; i <= 10; i++) {
      const u = i / 10, y = u * 58, x = (1 - u * u) * 10 - Math.abs(u) ** 3 * 4 + dr * (1 - u * u) * 4;
      lim.push([x, y]);
    }
    const B = (x, y) => T(wr[0] + x, wr[1] + y);
    for (let i = 0; i < lim.length - 1; i++) S.add(capF(B(...lim[i]), B(...lim[i + 1]), 2.6 - Math.abs(i - 10) * 0.12, 2.6 - Math.abs(i - 9) * 0.12), LIQ, { lift: 14, h: 2 });
    const top = lim[0], bot = lim[lim.length - 1], nock = [-8 - dr * 26, 0];
    S.add(capF(B(...top), B(...nock), 0.5, 0.5), LIQ, { lift: 13, h: 1 });
    S.add(capF(B(...bot), B(...nock), 0.5, 0.5), LIQ, { lift: 13, h: 1 });
    if (p.arrow) {
      S.add(capF(B(nock[0], 0), B(28, 0), 1, 1), LIQ, { lift: 15, h: 1 });
      S.add(polyF([B(26, -3.5), B(36, 0), B(26, 3.5)]), LIQ, { lift: 15, h: 2, prof: "sharp" });
    }
  }
  // 손 (장갑)
  S.add(E(wr[0], wr[1], 5, 5), SILV, { lift: 16, h: 3 });
  // ── 든 방패 (앞으로) ──
  if (sh1 >= 0.5) shield(AX + 30 + (p.shX ?? 0), 82 + (p.shY ?? 0), 0.05, 1);
  // ── 눈틈 빛 · 거울빛 ──
  if (!p.shut) {
    const [ex, ey] = T(hd[0] + 12, hd[1] - 2);
    const c = p.eyes ? 0xe8fbff : 0x8ed0f0;
    S.decal(ex, ey, c), S.decal(ex - 2, ey, c), S.decal(ex - 4, ey, 0x5aa0c8), S.decal(ex + 2, ey, 0x5aa0c8);
  }
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const T2 = Math.PI * 2, L = lerp;
const gait = (s, c, a, h) => [[8 + s * a, Math.max(0, c) * h], [-8 - s * a, Math.max(0, -c) * h]];
// 무기 꼴마다 세 번 치기: 준비(W) → 1 · 2 · 3
const FAM = ["sw", "gr", "sp", "bw"];
export const IRE_ANIMS = {
  idle: [8, 6], move: [8, 11],
  guardW: [3, 10, !1], guard: [4, 8],
  rainW: [5, 8, !1], rain: [4, 10, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
for (const f of FAM) Object.assign(IRE_ANIMS, { [f + "W"]: [4, 9, !1], [f + "1"]: [3, 16, !1], [f + "2"]: [3, 16, !1], [f + "3"]: [4, 14, !1] });
const ARM = { sw: [0.35, 0.5, -1.25], gr: [0.2, 0.5, -1.55], sp: [0.6, 1.1, -2.6], bw: [1.3, 0.2, 0] };
export function irePose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  const fam = FAM.find((k) => nm.startsWith(k)), wp = fam ?? "sw";
  const base = { wp, legs: [[10, 0], [-10, 0]] };
  if (nm === "idle") return { ...base, bob: s * 0.6, sA: [0.35, 0.5], blade: -1.25 + s * 0.03, oA: [0.15, 0.4], cape: 0.2 + s * 0.05, crouch: 0.08 };
  if (nm === "move") return { ...base, bob: -Math.abs(s) * 2, lean: 0.15, legs: gait(s, c, 11, 7), sA: [0.5, 0.4], blade: -1.4, oA: [-0.1 - s * 0.15, 0.5], cape: 0.4 };
  if (nm === "guardW") return { ...base, sA: [L(0.35, -0.2, t), 0.6], blade: -1.4, oA: [L(0.15, 1.4, t), 0.3], shield: t > 0.5 ? 1 : 0, shX: -8 + 8 * t, crouch: 0.3 * t, glow: t, legs: [[16, 0], [-14, 0]] };
  if (nm === "guard") return { ...base, sA: [-0.2, 0.6], blade: -1.4, oA: [1.4, 0.3], shield: 1, shY: s * 0.6, crouch: 0.3, glow: 0.7 + s * 0.3, eyes: 1, legs: [[16, 0], [-14, 0]] };
  if (nm === "rainW") return { ...base, sA: [L(0.35, 3.0, t), L(0.5, 0.1, t)], blade: L(-1.25, -0.1, t), oA: [L(0.15, -0.4, t), 0.4], eyes: t > 0.5, glow: t, cape: 0.3 + t * 0.3, legs: [[12, 0], [-12, 0]] };
  if (nm === "rain") return { ...base, sA: [3.0, 0.1], blade: -0.1, oA: [-0.4, 0.4], eyes: 1, glow: 1, cape: [0.8, 0.6, 0.5, 0.4][f], legs: [[12, 0], [-12, 0]] };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...base, sA: [0.35 + k * 2.2, 0.5 - k * 0.3], blade: -1.25 + k * 1.0, oA: [0.15 + k * 0.6, 0.3], cape: 0.3 + k * 0.5, eyes: f > 2, legs: [[14, 0], [-14, 0]] }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...base, hurt: f === 0, crouch: 1.5 * k, lean: 0.35 * k, sA: [1.4, 1.0], blade: -2.6, oA: [0.3, 0.3], shut: f > 1, legs: [[22 * k, 0], [-18 * k, 0]], cape: 0.1 }; }
  if (nm === "hurt") return { ...base, hurt: f === 0, lean: -0.2, sA: [0.1, 0.6], blade: -1.2, oA: [0.6, 0.6], cape: 0.5 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { ...base, hurt: f === 0, shut: f > 8, crouch: 1.9 * k, lean: L(-0.2, 0.6, k), sA: [L(0.3, 1.6, k), 0.8], blade: L(-1.25, -2.5, k), oA: [0.6 * k, 0.4], cape: 0.5 - 0.4 * k, legs: [[22 * k, 0], [-20 * k, 0]] }; }
  if (fam) {
    const a0 = ARM[fam], st = nm.slice(2);
    const lunge = (k) => ({ legs: [[14 + 16 * k, 0], [-12 - 14 * k, 0]], lean: 0.3 * k });
    if (fam === "sw") {
      if (st === "W") return { ...base, sA: [L(a0[0], -0.9, t), L(a0[1], 1.5, t)], blade: L(a0[2], -0.5, t), oA: [0.5 * t, 0.4], crouch: 0.3 * t, eyes: 1, ...lunge(0.3 * t) };
      // 1: 위에서 앞아래로 · 2: 아래에서 위로 되받아 · 3: 크게 내리찍기
      if (st === "1") return { ...base, sA: [[0.6, 1.9, 2.2][f], [1.2, 0.3, 0.1][f]], blade: [-0.6, -0.1, 0.1][f], oA: [-0.3, 0.5], crouch: 0.3, eyes: 1, cape: 0.6, ...lunge(1) };
      if (st === "2") return { ...base, sA: [[2.0, 1.0, -0.2][f], [0.2, 0.6, 1.4][f]], blade: [0.3, -0.6, -1.4][f], oA: [0.4, 0.4], crouch: 0.2, eyes: 1, cape: 0.7, ...lunge(0.8) };
      return { ...base, sA: [[-0.4, 2.6, 2.3, 2.1][f], [1.6, 0.2, 0.1, 0.2][f]], blade: [-0.3, 0.4, 0.5, 0.5][f], oA: [-0.5, 0.5], crouch: [0.3, 0.6, 0.8, 0.7][f], eyes: 1, cape: 0.9, ...lunge(1.2) };
    }
    if (fam === "gr") {
      if (st === "W") return { ...base, sA: [L(a0[0], -1.6, t), L(a0[1], 1.2, t)], blade: L(a0[2], -0.3, t), oA: [L(0.15, -1.2, t), 1.0], crouch: 0.4 * t, lean: -0.15 * t, eyes: 1, legs: [[18, 0], [-18, 0]] };
      if (st === "1") return { ...base, sA: [[0.4, 1.7, 2.1][f], [1.1, 0.3, 0.2][f]], blade: [-0.4, 0, 0.2][f], oA: [[-0.8, 0.6, 1.2][f], 0.8], crouch: 0.5, eyes: 1, cape: 0.7, ...lunge(0.9) };
      if (st === "2") return { ...base, sA: [[2.1, 0.9, -0.6][f], [0.2, 0.9, 1.6][f]], blade: [0.3, -0.5, -1.1][f], oA: [[1.0, 0.2, -0.8][f], 0.8], crouch: 0.4, eyes: 1, cape: 0.8, ...lunge(0.7) };
      return { ...base, sA: [[-1.6, -0.2, 2.4, 2.4][f], [1.0, 0.8, 0.1, 0.1][f]], blade: [-0.2, -0.2, 0.4, 0.6][f], oA: [[-1.4, -0.6, 1.4, 1.5][f], 0.8], crouch: [0.2, 0.3, 0.9, 1.0][f], lean: [-0.3, 0, 0.5, 0.5][f], eyes: 1, cape: 0.9, legs: [[26, 0], [-22, 0]] };
    }
    if (fam === "sp") {
      if (st === "W") return { ...base, sA: [L(a0[0], -0.2, t), L(a0[1], 1.9, t)], blade: L(a0[2], -0.15, t), oA: [L(0.15, 0.9, t), 0.3], crouch: 0.35 * t, lean: -0.1 * t, eyes: 1, legs: [[18, 0], [-18, 0]] };
      // 1 · 2: 곧게 찌르기 (두 번) · 3: 몸을 날려 길게 찌르기
      if (st === "1" || st === "2") { const k = [0.3, 1, 0.6][f]; return { ...base, sA: [L(-0.2, 1.45, k), L(1.9, 0.15, k)], blade: L(-0.15, -0.05, k), oA: [0.9, 0.3], crouch: 0.35, eyes: 1, cape: 0.5, ...lunge(k) }; }
      const k = [0.2, 1, 1, 0.7][f];
      return { ...base, sA: [L(-0.2, 1.5, k), L(1.9, 0.05, k)], blade: -0.05, oA: [L(0.9, -0.6, k), 0.4], crouch: 0.5, lean: 0.5 * k, eyes: 1, cape: 0.9, legs: [[34 * k + 10, 0], [-28 * k - 10, 0]] };
    }
    // 활: 당겨 쏘기 셋 (3은 더 길게 당김)
    if (st === "W") return { ...base, sA: [L(a0[0], 1.5, t), L(a0[1], 0.05, t)], blade: 0, oA: [L(0.15, 1.3, t), L(0.4, 0.6, t)], draw: 0.5 * t, arrow: 1, eyes: 1, legs: [[16, 0], [-16, 0]] };
    if (st === "1" || st === "2") return { ...base, sA: [1.5, 0.05], blade: 0, oA: [1.3, [0.9, 0.2, 0.5][f]], draw: [0.8, 0, 0.3][f], arrow: f !== 1, eyes: 1, legs: [[16, 0], [-16, 0]] };
    return { ...base, sA: [[1.6, 1.7, 1.6, 1.5][f], 0.05], blade: 0, oA: [1.3, [1.1, 1.3, 0.2, 0.4][f]], draw: [0.9, 1, 0, 0.2][f], arrow: f < 2, crouch: 0.3, lean: -0.15, eyes: 1, legs: [[20, 0], [-18, 0]] };
  }
  return base;
}
export const pxIre = {
  fw: Math.round(DW * IK), fh: Math.round(DH * IK), w: 42, h: 112,
  anims: IRE_ANIMS,
  px: (nm, f, n) => ireFrame(irePose(nm, f, n)),
};

// ── 방 장치: 선 거울 (은 테 · 발 달린 받침) — 깨면 분신이 덜 나오지만 바닥에 조각이 남음 ──
const FRAME = mat([0x0e0c0a, 0x221e18, 0x3a342a, 0x564e40, 0x766c58, 0x9a8e74, 0xc4b898], { tex: "metal", amp: 0.5, dir: 0.3, spec: 0.8 });
const BACK = mat([0x020202, 0x040404, 0x070606, 0x0a0909, 0x0e0c0b, 0x12100e, 0x171412], { tex: "wood", amp: 0.5 });
const MIRR2 = mat([0x6a8aa4, 0x86a6be, 0xa2c0d4, 0xbcd6e6, 0xd2e6f2, 0xe6f4fa, 0xffffff], { tex: "glass", amp: 0.2 });
export function mirrorFrame(p = {}) {
  const W = 70, H = 124, S = sculpt(W, H, { k: 1, ax: 35 }), sh = p.shake ?? 0, cx = 35 + sh, br = p.broken ?? 0;
  // 받침 발 셋 · 기둥
  for (const [a, c] of [[[cx - 6, 104], [cx - 20, 123]], [[cx + 6, 104], [cx + 20, 123]], [[cx, 104], [cx, 123]]]) S.add(capF(a, c, 2.6, 2), FRAME, { h: 3 });
  for (const x of [cx - 20, cx + 20, cx]) S.add(ellR(x, 122, 3.4, 2), FRAME, { lift: 1, h: 2 });
  S.add(capF([cx, 96], [cx, 108], 4, 3), FRAME, { lift: 2, h: 3 });
  // 둥근 머리 테 (위가 아치)
  const rim = (r) => (x, y) => { const dx = x - cx, top = 30; if (y < top) return dx * dx + ((y - top) * 1.15) ** 2 < r * r; return Math.abs(dx) < r && y < 98 - (24 - r); };
  S.add(rim(24), FRAME, { lift: 2, h: 7 });
  S.add(rim(19), br >= 2 ? BACK : MIRR, { lift: 3, h: 2, keepMat: !0 });
  // 테 장식: 꼭대기 잎 무늬 · 옆 구슬
  S.add(polyF([[cx - 7, 6], [cx, -1], [cx + 7, 6], [cx, 12]]), FRAME, { lift: 6, h: 3 });
  for (let i = 0; i < 6; i++) { const y = 34 + i * 11; S.add(ellR(cx - 22, y, 1.8, 2.2), FRAME, { lift: 8, h: 2 }); S.add(ellR(cx + 22, y, 1.8, 2.2), FRAME, { lift: 8, h: 2 }); }
  // 거울 속 비친 빛 (비스듬한 두 줄)
  if (br < 2) for (const [o, w] of [[-8, 0.9], [0, 0.5]]) S.paint(capF([cx + o - 6, 74], [cx + o + 10, 22], w, w), MIRR2);
  // 금 (맞을수록 늘어남)
  const cr = [[[cx + 3, 50], [cx + 15, 34]], [[cx + 3, 50], [cx - 14, 62]], [[cx + 3, 50], [cx + 8, 86]], [[cx + 3, 50], [cx - 10, 26]], [[cx + 3, 50], [cx + 16, 70]]];
  for (let i = 0; i < Math.min(cr.length, (p.cracks ?? 0)); i++) S.carve(capF(cr[i][0], cr[i][1], 0.7, 0.4), 1.6);
  // 깨진 뒤: 거울면이 빠지고 테만 (가장자리에 남은 이빨 조각)
  if (br >= 2) {
    for (const [x, y, s] of [[cx - 16, 40, 1], [cx + 16, 56, -1], [cx - 16, 84, 1], [cx + 15, 92, -1], [cx - 4, 94, 1]]) S.add(polyF([[x, y - 6], [x + s * 8, y], [x, y + 5]]), MIRR, { lift: 4, h: 2, prof: "sharp" });
  }
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}
export const pxMirror = {
  fw: 70, fh: 124, w: 40, h: 100,
  anims: { idle: [4, 3], hurt: [2, 10, !1], die: [4, 10, !1] },
  px(nm, f) {
    if (nm === "hurt") return mirrorFrame({ hurt: f === 0, shake: f ? 1 : -1, cracks: 3 });
    if (nm === "die") return mirrorFrame({ hurt: f === 0, broken: f > 0 ? 2 : 0, cracks: 5 });
    return mirrorFrame({ cracks: 1 });
  },
};
