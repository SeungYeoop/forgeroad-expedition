// ④ 모스바크 보스: 이끼뿔 에이크 — 뿔에 숲이 자란 늙은 수사슴 (몸길이 ≈170px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥 = 그림 맨 아래 줄
//   구조: 가는 긴 다리 넷(뒷다리는 뒤로 꺾인 발목) → 깊은 가슴 · 가는 허리 · 흰 엉덩이 털
//         굵은 목과 늘어진 목갈기 → 길고 좁은 머리 → 검은 코 · 큰 귀
//   뿔: 거대한 갈래뿔 둘. 뿔 줄기마다 이끼가 두껍게 덮고, 가까운 뿔 꼭대기에 어린 나무 한 그루,
//       고사리 · 흰 꽃(꽃가루 주머니) · 늘어진 덩굴. 3단계엔 가까운 뿔이 부러져 짧은 그루터기만 남는다
//   몸: 등에도 이끼 띠 · 옆구리 오래된 흉 · 다리 아래쪽은 진흙에 젖은 색
import { sculpt, mat, ellR, capF, polyF, U, lerp } from "./px3.js";
import { flash } from "./pgm2.js";

//                 0 외곽     1 그늘    2 어둠    3 중간    4 기본    5 밝음    6 반짝
const COAT = mat([0x0c0908, 0x1c1510, 0x2e2318, 0x423222, 0x58442e, 0x6e573c, 0x8a7050], { tex: "fur", amp: 0.5, dir: 0.15 });
const COATF = mat([0x0a0807, 0x15100c, 0x201811, 0x2b2117, 0x372a1d, 0x433424, 0x433424], { tex: "fur", amp: 0.45, dir: 0.15 });
const RUFF = mat([0x080605, 0x120e0a, 0x1e1710, 0x2a2016, 0x382a1c, 0x4a3824, 0x5e4a32], { tex: "fur", amp: 1.8, dir: 1.45 });
const NECK = mat([0x090706, 0x15100c, 0x221a12, 0x30251a, 0x3e3022, 0x4e3e2c, 0x624e38], { tex: "fur", amp: 0.7, dir: 1.2 });
const NECKF = mat([0x070505, 0x0f0c09, 0x18130e, 0x211a13, 0x2a2118, 0x33281d, 0x33281d], { tex: "fur", amp: 0.6, dir: 1.2 });
const PALE = mat([0x1c1812, 0x3a342a, 0x5c5446, 0x80786a, 0xa49c8c, 0xc4bcaa, 0xe0d8c6], { tex: "fur", amp: 0.8, dir: 1.2 });
const MUD = mat([0x0a0806, 0x15110c, 0x211a12, 0x2c2318, 0x382c1e, 0x443626, 0x524230], { tex: "fur", amp: 0.6, dir: 1.5 });
const HORN = mat([0x140e08, 0x2c2014, 0x483620, 0x664e30, 0x846842, 0xa48658, 0xc4a878], { tex: "wood", amp: 0.9, dir: 1.5 });
const MOSS = mat([0x0a1208, 0x16260e, 0x223c14, 0x30501a, 0x40641f, 0x557a28, 0x6e9234], { tex: "fur", amp: 1.6, dir: 1.5 });
const MOSSD = mat([0x080e06, 0x101a0a, 0x182a0e, 0x223c14, 0x2c4a18, 0x385a1e, 0x466c24], { tex: "fur", amp: 1.4, dir: 1.5 });
const LEAF = mat([0x0a1408, 0x14280c, 0x1e3c12, 0x2a5418, 0x386c1e, 0x4a8426, 0x62a030], { tex: "leaf", amp: 0.9 });
const LEAFY = mat([0x141408, 0x28280c, 0x3c3a12, 0x545018, 0x6c6820, 0x868228, 0xa49e36], { tex: "leaf", amp: 0.9 });
const BARK = mat([0x0e0a06, 0x1e160e, 0x302418, 0x423222, 0x56442e, 0x6a5638, 0x7e6a46], { tex: "wood", amp: 1, dir: 1.57 });
const BLOOM = mat([0x2a2418, 0x5a5034, 0x8a805a, 0xb8ae84, 0xdcd4ae, 0xf0ead0, 0xfffbe8]);
const NOSE = mat([0x060506, 0x0e0c0e, 0x181418, 0x221e22, 0x2e282e, 0x3c363c, 0x5a525a], { spec: 0.6 });
const HOOF = mat([0x08080a, 0x141418, 0x202026, 0x2c2c32, 0x3a3a42, 0x4c4c56, 0x66666e], { spec: 0.3 });
const EYE = 0x0a0606, EYEG = 0xb8a060, EYER = 0xd8e060;

export const EK = 0.78; // 설계 → 실제 픽셀
const DW = 230, DH = 214, G = DH - 1, OY = 24; // OY: 뿔 숲이 들어갈 위 여백
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob 몸 높이 · rot 몸 기울기(+ = 앞이 숙음) · piv 기울기 축 · head 고개(+ = 숙임, 뿔이 앞으로) · jaw 입 · ear 귀
//    legs {fn ff bn bf: [앞뒤, 들림]} · rear 뒷다리로 섬(앞다리를 높이 접어 듦, 0~1) · tuck 공중(다리 접음 0~1)
//    sway 뿔 숲 흔들림 · puff 꽃가루 부풂 · rage 눈빛 · dizzy · shut · hurt · broken 가까운 뿔 부러짐 · blink
export function eikFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? EK, ax: 108 }), b = p.bob ?? 0;
  const BL = (c) => mat([0x101010, c, c, c, c, c, c]);
  const M = p.block
    ? { coat: BL(0x8a6a48), coatF: BL(0x5a4630), ruff: BL(0xa08a70), pale: BL(0xe0d8c0), mud: BL(0x4a3a28), neck: BL(0x5a4430), neckF: BL(0x3a2a1c), horn: BL(0xc0a070), moss: BL(0x60a040), mossD: BL(0x3a6a2a), leaf: BL(0x4a9a30), leafY: BL(0x9a9a30), bark: BL(0x6a5038), bloom: BL(0xffffff), nose: BL(0x202020), hoof: BL(0x404048) }
    : { coat: COAT, coatF: COATF, ruff: RUFF, pale: PALE, mud: MUD, neck: NECK, neckF: NECKF, horn: HORN, moss: MOSS, mossD: MOSSD, leaf: LEAF, leafY: LEAFY, bark: BARK, bloom: BLOOM, nose: NOSE, hoof: HOOF };
  const R0 = rotp(p.piv ? [p.piv[0], p.piv[1]] : [104, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b + OY]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  // 머리: 목 위 끝(160, 70)을 축으로 숙임 · 뿔도 같이 돈다
  const hd = p.head ?? 0, HA = hd * 0.55, NK = [160, 70];
  const hq = (x, y) => rotp(T(...NK), HA)(T(x, y));
  const HE = (x, y, rx, ry, a = 0) => ellR(...hq(x, y), rx, ry, a + A + HA);
  const HC = (a, c, r1, r2) => capF(hq(...a), hq(...c), r1, r2);
  const HP = (pts) => polyF(pts.map((q) => hq(...q)));

  // ── 다리: 길고 가늘다. 앞다리는 곧게, 뒷다리는 발목이 뒤로 꺾임 ──
  const lg = { fn: [0, 0], ff: [0, 0], bn: [0, 0], bf: [0, 0], ...(p.legs ?? {}) };
  const rear = p.rear ?? 0, tuck = p.tuck ?? 0;
  const leg = (top, o, m, front, far) => {
    const t = T(...top);
    let fx = top[0] + o[0], fy = G - 4 - o[1];
    // 공중: 다리를 몸 아래로 접는다
    if (tuck) (fx = lerp([fx, fy], [t[0] + (front ? 10 : -12), t[1] + 26], tuck)[0]), (fy = lerp([fx, fy], [t[0], t[1] + 26], tuck)[1]);
    const ft = [fx, fy];
    const r0 = far ? 6.6 : 7.8;
    if (front) {
      const kn = [lerp(t, ft, 0.5)[0] + 1.5, lerp(t, ft, 0.5)[1]];
      S.add(U(capF(t, [t[0] + 1, t[1] + 14], r0 * 1.3, r0 * 0.9), capF([t[0] + 1, t[1] + 14], kn, r0 * 0.8, r0 * 0.6), capF(kn, ft, r0 * 0.5, r0 * 0.4)), m, { lv: far ? -0.05 : 0, h: far ? 5 : 6 });
      S.add(E(kn[0], kn[1] - b, r0 * 0.55, r0 * 0.6), m, { blend: 2, h: 1 });
      p.block || S.paint((x, y) => y > kn[1] + 6 && Math.abs(x - lerp([kn[0], kn[1]], ft, (y - kn[1]) / Math.max(1, ft[1] - kn[1]))[0]) < 4, M.mud);
    } else {
      // 넓적다리 → 발목(뒤로 솟음) → 곧은 정강이
      const hk = [lerp(t, ft, 0.55)[0] - 10, lerp(t, ft, 0.55)[1] - 2];
      S.add(U(capF(t, [t[0] - 2, t[1] + 16], r0 * 1.7, r0 * 1.1), capF([t[0] - 2, t[1] + 16], hk, r0 * 0.9, r0 * 0.55), capF(hk, ft, r0 * 0.5, r0 * 0.4)), m, { lv: far ? -0.05 : 0, h: far ? 5 : 6 });
      p.block || S.paint((x, y) => y > hk[1] + 4 && Math.abs(x - lerp(hk, ft, (y - hk[1]) / Math.max(1, ft[1] - hk[1]))[0]) < 4, M.mud);
    }
    // 갈라진 발굽 + 며느리발톱
    S.add(polyF([[fx - 3, fy - 1], [fx + 3.6, fy - 1], [fx + 4.6, fy + 4.2], [fx + 0.5, fy + 4.2], [fx, fy + 2.4], [fx - 0.5, fy + 4.2], [fx - 3.6, fy + 4.2]]), M.hoof, { h: 2.4 });
    S.add(capF([fx - 3, fy - 3.5], [fx - 4.6, fy - 1], 1, 0.7), M.hoof, { h: 1, lift: 1 });
  };
  // 뒷다리로 설 때: 앞다리 접어 높이
  const fnL = rear ? [lg.fn[0] + 8 * rear, lg.fn[1] + 30 * rear] : lg.fn, ffL = rear ? [lg.ff[0] + 4 * rear, lg.ff[1] + 26 * rear] : lg.ff;
  leg([140, 118], ffL, M.neckF, !0, !0);
  leg([74, 116], lg.bf, M.neckF, !1, !0);

  // ── 먼 뿔 (몸 뒤 · 어두움) ──
  const antler = (far) => {
    const dx = far ? 8 : 0, dy = far ? -7 : 0, m = far ? COATF : M.horn;
    const hm = p.block ? M.horn : far ? mat(HORN.ramp.map((c, i) => HORN.ramp[Math.max(0, i - 2)]), { tex: "wood", amp: 0.8, dir: 1.5 }) : M.horn;
    void m;
    const broken = !far && p.broken;
    const P = (x, y) => [x + dx, y + dy];
    // 줄기: 이마 → 뒤로 휘며 위로
    const beam = broken ? [P(168, 54), P(162, 42), P(154, 34)] : [P(168, 54), P(161, 40), P(150, 28), P(136, 19), P(122, 14), P(110, 8)];
    const rr = [4.8, 4.3, 3.8, 3.3, 2.8, 2.3];
    const parts = [];
    for (let i = 0; i < beam.length - 1; i++) parts.push(HC(beam[i], beam[i + 1], rr[i], rr[i + 1]));
    // 갈래: 이마 갈래(앞으로) · 가운데 갈래 둘 · 꼭대기 손바닥
    const tines = broken ? [[P(167, 48), P(180, 44), P(188, 38)]] : [
      [P(167, 48), P(180, 44), P(188, 38)],
      [P(161, 40), P(170, 26), P(172, 12)],
      [P(150, 28), P(154, 12), P(150, -2)],
      [P(136, 19), P(136, 2), P(130, -10)],
      [P(122, 14), P(118, -2), P(110, -10)],
      [P(110, 8), P(100, 0), P(94, -6)],
    ];
    for (const [a, c, d] of tines) parts.push(HC(a, c, 2.6, 1.9), HC(c, d, 1.9, 0.9));
    S.add(U(...parts), hm, { h: 3, lift: far ? 0 : 6 });
    if (broken && !p.block) {
      // 부러진 끝: 쪼개진 뼈 · 하얀 속
      const e1 = hq(...beam.at(-1));
      S.add(polyF([[e1[0] - 3.5, e1[1] + 2], [e1[0] - 1, e1[1] - 4], [e1[0] + 0.5, e1[1] - 1], [e1[0] + 2, e1[1] - 5], [e1[0] + 3.5, e1[1] + 1]]), M.pale, { h: 2, lift: 7 });
    }
    if (p.block) return;
    // 이끼: 줄기를 두껍게 덮음 (울퉁불퉁)
    const mossy = (pts, th) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = hq(...pts[i]), c = hq(...pts[i + 1]);
        for (let k = 0; k <= 3; k++) {
          const q = lerp(a, c, k / 3), r = th * (0.8 + 0.4 * Math.sin(q[0] * 0.7 + q[1] * 0.4));
          S.add((x, y) => ((x - q[0]) / (r * 1.2)) ** 2 + ((y - q[1] + 1.2) / r) ** 2 < 1 && Math.sin(x * 0.9 + y * 0.5) + Math.sin(x * 0.4 - y * 1.1) > -1.2, far ? MOSSD : M.moss, { lift: far ? 0.5 : 7.5, h: 1.6, prof: "flat" });
        }
      }
    };
    mossy(beam.slice(0, broken ? 3 : 6), far ? 3.4 : 4.4);
    if (!broken) mossy(tines[1].slice(0, 2), 2.6), mossy(tines[2].slice(0, 2), 2.6), mossy(tines[3].slice(0, 2), 2.4);
    // 늘어진 덩굴 (갈래 끝에서 아래로 · 흔들림)
    const sw = p.sway ?? 0;
    const vines = broken ? [[P(178, 44), 14]] : [[P(178, 44), 16], [P(158, 36), 20], [P(140, 21), 26], [P(124, 15), 30], [P(108, 8), 22], [P(170, 20), 12]];
    for (const [q, l] of vines) {
      const a = hq(...q), e2 = [a[0] + sw * 3 - 1, a[1] + l];
      S.add(capF(a, e2, 1, 0.6), far ? MOSSD : M.mossD, { lift: far ? 0.3 : 8, h: 1 });
      for (let k = 1; k <= Math.floor(l / 6); k++) {
        const q2 = lerp(a, e2, k / (l / 6 + 0.5)), sd = k % 2 ? 1 : -1;
        S.add(ellR(q2[0] + sd * 1.6, q2[1], 1.8, 1, sd * 0.6), far ? MOSSD : M.leaf, { lift: far ? 0.4 : 8.5, h: 0.8 });
      }
    }
    if (far) return;
    // 고사리 둘 (줄기 가운데에서 비스듬히)
    const fern = (q, ang, len) => {
      const a = hq(...q), d = [Math.cos(ang + HA), Math.sin(ang + HA)], e2 = [a[0] + d[0] * len, a[1] + d[1] * len];
      S.add(capF(a, e2, 0.8, 0.4), M.leaf, { lift: 9, h: 0.8 });
      for (let k = 1; k < len / 2.4; k++) {
        const q2 = lerp(a, e2, k / (len / 2.4)), w = (1 - k / (len / 2.4)) * 4 + 1;
        for (const s of [1, -1]) S.add(capF(q2, [q2[0] - d[1] * s * w + d[0] * 1.5, q2[1] + d[0] * s * w + d[1] * 1.5], 0.7, 0.4), k % 3 ? M.leaf : M.leafY, { lift: 9, h: 0.6 });
      }
    };
    if (!broken) fern(P(155, 34), -2.0, 15), fern(P(165, 46), -0.6, 11), fern(P(128, 16), -1.9, 12), fern(P(112, 10), -2.6, 10);
    else fern(P(162, 40), -1.6, 12);
    // 흰 꽃 (꽃가루 주머니): puff 만큼 부풂
    const pf = p.puff ?? 0;
    const blooms = broken ? [P(166, 46), P(172, 44)] : [P(158, 37), P(169, 24), P(150, 24), P(152, 8), P(166, 46), P(176, 40), P(134, 18), P(120, 12), P(135, 4), P(104, 4)];
    for (const q of blooms) { const a = hq(...q); S.add(ellR(a[0], a[1] - 1.5, 1.7 + pf * 1.2, 1.4 + pf, 0), M.bloom, { lift: 10, h: 1 }); S.decal(a[0], a[1] - 1.5 - b, 0xd8c040); }
    // 어린 나무: 가까운 뿔 꼭대기 손바닥에 뿌리를 내림 (줄기 · 가지 · 잎 덩이 셋)
    if (!broken) {
      const r = hq(...P(136, 18)), tp = [r[0] - 4 + sw * 2, r[1] - 26];
      S.add(U(capF(r, [r[0] - 2 + sw, r[1] - 12], 2.2, 1.6), capF([r[0] - 2 + sw, r[1] - 12], tp, 1.6, 0.9), capF([r[0] - 2 + sw, r[1] - 12], [r[0] + 6 + sw, r[1] - 18], 1.1, 0.6), capF([r[0] - 3 + sw, r[1] - 17], [r[0] - 11 + sw, r[1] - 22], 1, 0.6)), M.bark, { lift: 9, h: 1.6 });
      for (const [cx, cy, rx, ry] of [[tp[0], tp[1] - 3, 8, 6], [r[0] + 8 + sw, r[1] - 21, 6, 4.5], [r[0] - 12 + sw, r[1] - 24, 6, 4.5], [tp[0] + 2, tp[1] + 5, 6, 4]])
        S.add((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 && Math.sin(x * 1.3 + y * 0.4) + Math.sin(x * 0.5 - y * 1.2) > -1.4, M.leaf, { lift: 11, h: 2.6 });
      S.tone((x, y) => Math.hypot(x - tp[0], y - tp[1] + 6) < 6, 0.12);
      // 뿌리가 뿔을 감싸 내려감
      S.add(U(capF(r, [r[0] + 3, r[1] + 7], 0.9, 0.5), capF([r[0] - 1, r[1]], [r[0] - 4, r[1] + 6], 0.9, 0.5)), M.bark, { lift: 9, h: 0.6 });
    }
  };
  antler(!0);

  // ── 몸통: 깊은 가슴 · 가는 허리 · 둥근 엉덩이 ──
  const body = U(E(104, 104, 46, 21, -0.04), E(140, 99, 25, 27, -0.25), E(66, 100, 26, 22, 0.1));
  S.add(body, M.coat, { h: 18, prof: "round" });
  S.add(E(140, 96, 16, 18, -0.3), M.coat, { blend: 5, h: 5 }); // 가슴 근육
  S.add(E(66, 96, 17, 14, 0.15), M.coat, { blend: 5, h: 4 }); // 엉덩이 근육
  S.carve(C([122, 92], [126, 112], 1.4, 1), 0.5); // 어깨 경계
  S.carve(C([86, 92], [82, 110], 1.3, 1), 0.4); // 허리-엉덩이
  if (!p.block) {
    // 흰 엉덩이 털 · 배 아래 밝은 털
    S.paint((x, y) => { const q = T(50, 98); return Math.hypot((x - q[0]) * 1.1, (y - q[1]) * 0.8) < 12 && x < q[0] + 6; }, M.pale);
    S.paint((x, y) => { const q = T(104, 118); return Math.abs(y - q[1]) < 4 && Math.abs(x - q[0]) < 30; }, M.ruff);
    S.tone(E(104, 118, 34, 5), -0.15);
    S.tone(E(120, 88, 26, 7), 0.07);
    // 흉 (뿔에 받힌 자국 둘)
    for (const [a, c] of [[[96, 98], [108, 104]], [[100, 104], [112, 109]]]) S.carve(C(a, c, 0.6, 0.4), 2, !1);
    // 등 이끼 띠
    S.paint((x, y) => { const q = T(x, 0), top = T(x, 86 + Math.abs(x - 108) * 0.06)[1]; void q; return x > 74 && x < 132 && y > top - 1 && y < top + 4 + Math.sin(x * 0.4) * 2 && Math.sin(x * 0.8 + y) > -0.6; }, M.moss);
  }
  // 꼬리: 짧은 흰 꼬리
  S.add(E(44, 92, 4, 6, 0.4), M.pale, { h: 2 });
  // 가까운 쪽 어깨 · 넓적다리 덩이
  S.add(E(140, 112, 11, 14, 0.15), M.coat, { blend: 4, h: 3 });
  S.add(E(70, 110, 14, 16, -0.1), M.coat, { blend: 4, h: 4 });

  // ── 목 · 늘어진 목갈기 ──
  S.add(U(C([138, 100], [160, 70], 18, 13)), M.neck, { blend: 6, h: 10 });
  p.block || S.paint((x, y) => { const a = T(126, 0)[0]; return x > a + (y - T(0, 96)[1]) * -0.5 && y < T(0, 112)[1] && x < T(168, 0)[0]; }, M.neck);
  const ruff = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, q = lerp([140, 108], [164, 78], u), len = 8 + Math.sin(u * Math.PI) * 6 + (i % 2) * 2;
    ruff.push([q[0] + 4, q[1]], [q[0] + 1 + (p.sway ?? 0), q[1] + len]);
  }
  ruff.push([168, 76], [150, 84]);
  S.add(Pl(ruff), M.ruff, { h: 3, lift: 3 });

  // ── 머리: 길고 좁은 사슴 머리 ──
  const jaw = p.jaw ?? 0;
  const skull = HP([[156, 62], [164, 54], [172, 52], [182, 56], [194, 62], [204, 68], [208, 73], [205, 78], [196, 78], [182, 76], [168, 76], [158, 72]]);
  S.add(skull, M.coat, { h: 9, lift: 3 });
  S.add(HE(168, 64, 9, 9, 0.2), M.coat, { blend: 3, h: 3 }); // 뺨
  S.add(HP([[176, 76], [196, 78 + jaw * 4], [204, 79 + jaw * 6], [202, 82 + jaw * 6], [188, 82 + jaw * 3], [174, 80]]), M.coat, { h: 4, lift: 2 }); // 아래턱
  // 검은 코 · 밝은 주둥이 띠
  S.add(HE(206, 73, 3.4, 4.2, 0.2), M.nose, { lift: 2, h: 2.6 });
  if (!p.block) {
    S.paint((x, y) => { const q = hq(198, 74); return Math.hypot(x - q[0], (y - q[1]) * 1.3) < 6; }, M.pale);
    S.carve(HE(207, 72, 0.7, 1.2, 0.2), 2, !1);
    S.carve(HC([182, 77], [203, 79 + jaw * 4], 0.6, 0.5), 1.8, !1); // 입 선
    S.carve(HC([176, 60], [196, 66], 0.6, 0.5), 0.8); // 콧등
    if (jaw > 0.3) S.add(HP([[186, 78], [202, 80 + jaw * 3], [200, 82 + jaw * 5], [188, 80 + jaw * 2]]), mat([0x0a0404, 0x1a0808, 0x2a0e0e, 0x3a1414, 0x4a1a1a, 0x5a2222, 0x6a2a2a]), { lift: 2.5, h: 0.8 });
  }
  // 귀: 크고 옆으로 뻗음 (ear: 뒤로 젖힘)
  const er = p.ear ?? 0;
  S.add(HP([[164, 58], [152 - er * 4, 50 + er * 4], [146 - er * 6, 52 + er * 6], [150, 58], [158, 62]]), M.coat, { h: 2, lift: 4 });
  p.block || S.paint((x, y) => { const q = hq(153 - er * 4, 54 + er * 4); return Math.hypot(x - q[0], y - q[1]) < 2.6; }, M.ruff);
  // 눈: 크고 검은 눈 · 위로 밝은 털 띠
  if (!p.block) {
    const [ex, ey] = hq(176, 60).map((v, i) => v - [0, b][i]);
    S.carve(HE(176, 60, 2.8, 2.2, 0.2), 1.6);
    if (p.shut || p.blink) for (const dx of [-2, -1, 0, 1, 2]) S.decal(ex + dx, ey + b + 0.5, 0x120c0a);
    else if (p.dizzy) S.decal(ex - 1, ey + b - 1, 0xf0e0a0).decal(ex + 1, ey + b + 1, 0xf0e0a0).decal(ex + 1, ey + b - 1, 0xf0e0a0).decal(ex - 1, ey + b + 1, 0xf0e0a0);
    else { const c = p.rage ? EYER : EYEG; S.decal(ex - 1, ey + b, EYE).decal(ex, ey + b, EYE).decal(ex + 1, ey + b, c).decal(ex, ey + b + 1, EYE).decal(ex - 1, ey + b - 1, p.rage ? 0xf0ff90 : 0x6a5a3a); }
    S.tone(HE(178, 56, 6, 2), 0.1);
  }

  // ── 가까운 뿔 (머리 위 · 가장 앞) ──
  antler(!1);

  // ── 가까운 다리 ──
  leg([144, 120], fnL, M.neck, !0, !1);
  leg([68, 118], lg.bn, M.neck, !1, !1);
  const out = S.render({ debug: p.debug, rim: !p.block });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
const walk = (f, n, Am, lift) => { const ph = (f / n) * T2; const l = (o) => [Am * Math.sin(ph + o), lift * Math.max(0, Math.cos(ph + o))]; return { fn: l(0), bf: l(0.4), ff: l(Math.PI), bn: l(Math.PI + 0.4) }; };
const gallop = (f, n) => { const ph = (f / n) * T2, s = Math.sin(ph); return { fn: [12 * s, 10 * Math.max(0, Math.cos(ph))], ff: [12 * Math.sin(ph + 0.5), 10 * Math.max(0, Math.cos(ph + 0.5))], bn: [-12 * s, 8 * Math.max(0, -Math.cos(ph))], bf: [-12 * Math.sin(ph + 0.5), 8 * Math.max(0, -Math.cos(ph + 0.5))] }; };
export const EIK_ANIMS = {
  idle: [8, 6], move: [8, 9], run: [8, 16],
  sweepW: [5, 9, !1], sweep: [6, 16, !1],
  leapW: [4, 8, !1], leap: [4, 10, !1], land: [4, 12, !1],
  vineW: [5, 9, !1], vine: [4, 12, !1],
  pollenW: [6, 9, !1], pollen: [6, 10],
  roar: [8, 9, !1], snap: [6, 8, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function eikPose(nm, f, n, br = 0) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  const B = { broken: br };
  if (nm === "idle") return { ...B, bob: s * 0.6, head: Math.sin(ph + 0.6) * 0.03, sway: Math.sin(ph) * 0.6, ear: f === 5 ? 1 : 0, blink: f === 3 };
  if (nm === "move") return { ...B, bob: -Math.abs(c) * 1 + 0.3, legs: walk(f, n, 8, 4), head: 0.04 + c * 0.03, sway: s };
  if (nm === "run") return { ...B, bob: -Math.abs(s) * 3 + 1, rot: Math.sin(ph) * 0.04, legs: gallop(f, n), head: 0.25, sway: -1, ear: 1, rage: 1 };
  // 뿔 쓸기: 고개를 깊이 숙여 뿔을 앞으로 → 낮게 휘둘러 올림
  if (nm === "sweepW") return { ...B, head: L(0, 1.05, t), rot: L(0, 0.06, t), bob: L(0, 2, t), ear: 1, sway: -t, rage: 1, legs: { fn: [-3 * t, 0], ff: [-2 * t, 0], bn: [-5 * t, 0], bf: [-5 * t, 0] } };
  if (nm === "sweep") return { ...B, head: [1.15, 0.9, 0.4, -0.15, -0.3, -0.1][f], rot: [0.08, 0.05, 0, -0.06, -0.05, 0][f], piv: [60, G], bob: [2, 1, 0, -1, -0.5, 0][f], sway: [-1, -0.5, 0.5, 1.4, 1, 0.3][f], rage: 1, legs: { fn: [[6, 0], [10, 0], [12, 0], [10, 0], [6, 0], [2, 0]][f], ff: [[4, 0], [8, 0], [10, 0], [8, 0], [4, 0], [1, 0]][f], bn: [-6, 0], bf: [-6, 0] } };
  // 뛰어 찍기: 웅크림 → 날아오름(다리 접음) → 앞발로 내리꽂음
  if (nm === "leapW") return { ...B, bob: L(0, 8, t), rot: L(0, -0.05, t), piv: [60, G], head: L(0, 0.3, t), ear: 1, sway: -t, legs: { fn: [-4 * t, 0], ff: [-4 * t, 0], bn: [6 * t, 0], bf: [6 * t, 0] } };
  if (nm === "leap") return { ...B, tuck: [0.4, 0.8, 0.8, 0.5][f], rot: [-0.12, -0.05, 0.05, 0.12][f], head: [-0.1, 0, 0.1, 0.3][f], sway: [-1, -1.5, 0, 1][f], rage: 1, ear: 1 };
  if (nm === "land") return { ...B, bob: [7, 5, 2, 0][f], rot: [0.1, 0.06, 0.02, 0][f], head: [0.5, 0.35, 0.15, 0][f], sway: [1.6, 0.6, -0.4, 0][f], legs: { fn: [[6, 0], [4, 0], [2, 0], [0, 0]][f], ff: [[5, 0], [3, 0], [1, 0], [0, 0]][f], bn: [-6, 0], bf: [-6, 0] } };
  // 덩굴 채찍: 뒷다리로 일어섬 → 앞발로 땅을 내리침
  if (nm === "vineW") return { ...B, rear: L(0.2, 1, t), rot: L(-0.05, -0.32, t), piv: [66, G], head: L(0, -0.3, t), jaw: t * 0.6, ear: 1, sway: -t * 1.5, legs: { bn: [4 * t, 0], bf: [4 * t, 0] } };
  if (nm === "vine") return { ...B, rear: [0.8, 0.2, 0, 0][f], rot: [-0.24, -0.02, 0.05, 0.02][f], piv: [66, G], head: [-0.1, 0.4, 0.5, 0.2][f], bob: [0, 1, 2, 1][f], sway: [1, 2, 1, 0][f], rage: 1, legs: { fn: [[10, 0], [8, 0], [6, 0], [3, 0]][f], ff: [[8, 0], [6, 0], [4, 0], [2, 0]][f], bn: [4, 0], bf: [4, 0] } };
  // 꽃가루 숨: 고개를 들어 숨을 들이켬 (뿔 꽃이 부풂) → 고개를 내저으며 뿜음
  if (nm === "pollenW") return { ...B, head: L(0, -0.4, t), rot: L(0, -0.05, t), piv: [60, G], jaw: t * 0.3, puff: t, sway: -t * 0.6, bob: -t, ear: 1 };
  if (nm === "pollen") return { ...B, head: 0.25 + (f % 2 ? 0.15 : -0.1), jaw: 0.8, puff: f % 2 ? 0.4 : 0.1, sway: f % 2 ? 1.6 : -1.6, rage: 1, bob: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...B, head: -0.45 * k, jaw: k, rot: -0.05 * k, piv: [60, G], bob: -k, rage: f > 2, ear: 1, sway: (f % 2 ? 1 : -1) * k, puff: k * 0.5, legs: { fn: [3 * k, 6 * k * (f === 3 || f === 4 ? 1 : 0)] } }; }
  // 뿔 부러짐 (3단계 시작): 고개를 땅에 찧음 → 가까운 뿔이 꺾여 떨어짐
  if (nm === "snap") return { broken: f >= 3 ? 1 : 0, head: [0.2, 0.9, 1.25, 0.6, -0.3, -0.1][f], rot: [0, 0.06, 0.1, 0.03, -0.06, 0][f], piv: [60, G], bob: [0, 2, 4, 1, -1, 0][f], jaw: f >= 3 ? 0.9 : 0.3, rage: 1, hurt: f === 3, sway: [0, 1, 2, -2, -1, 0][f], ear: 1 };
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...B, hurt: f === 0, dizzy: 1, bob: 14 * k, rot: 0.18 * k, piv: [66, G], head: 0.6 * k, legs: { fn: [8 * k, 16 * k], ff: [9 * k, 14 * k], bn: [-2, 0], bf: [-2, 0] }, jaw: 0.3, sway: 1 }; }
  if (nm === "hurt") return { ...B, hurt: f === 0, head: -0.12, bob: -0.6, ear: 1, sway: 1 };
  if (nm === "die") {
    // 비틀 → 앞무릎 꺾임 → 옆으로 주저앉음 → 고개가 땅으로 (뿔 숲이 먼저 땅에 닿음)
    const kf = [0, 0.15, 0.3, 0.55, 0.75, 0.85, 0.9, 0.95, 1, 1, 1, 1, 1, 1][f], hk = [0, 0, 0.05, 0.1, 0.2, 0.35, 0.55, 0.75, 0.9, 1, 1, 1, 1, 1][f];
    return { ...B, hurt: f === 0, dizzy: f < 7, shut: f >= 9, bob: 16 * kf + 14 * hk, rot: 0.2 * kf - 0.14 * hk, piv: [104, G], head: 0.3 + 0.9 * hk, jaw: f > 8 ? 0.3 : 0.1, sway: f < 9 ? (f % 2 ? 1 : -1) : 0, legs: { fn: [8 * kf, 16 * kf], ff: [9 * kf, 14 * kf], bn: [-4 * hk, 14 * hk], bf: [-3 * hk, 12 * hk] } };
  }
  return B;
}
// 3단계(뿔 부러짐) 그림은 같은 동작 이름 + "_b" 로 따로 굽는다
const ANIMS2 = Object.fromEntries(Object.entries(EIK_ANIMS).flatMap(([k, v]) => (k === "snap" ? [[k, v]] : [[k, v], [k + "_b", v]])));
export const pxEik = {
  fw: Math.round(DW * EK), fh: Math.round(DH * EK), w: 84, h: 92,
  anims: ANIMS2,
  px(nm, f, n) {
    const br = nm.endsWith("_b") ? 1 : 0, base = br ? nm.slice(0, -2) : nm;
    return eikFrame(eikPose(base, f, n, br));
  },
};
