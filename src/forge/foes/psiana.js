// ④ 글래스듄 보스: 유리 전갈 시아나 — 속이 비치는 큰 전갈 (몸길이 ≈160px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발끝 = 그림 맨 아래 줄
//   구조: 낮게 깔린 머리가슴 (작은 눈 무리) · 마디진 배 일곱 · 등 위로 휘어 오른 꼬리 다섯 마디 · 독침
//         집게 둘 (가까운 쪽이 큼) · 다리 넷씩 · 몸이 유리라 속이 비침 (가운데 어두운 내장 줄 · 꼬리 끝 호박빛 독주머니)
//   빛깔: 모래빛 도는 맑은 유리 · 모서리 흰 반짝임 · 속 호박 · 내장 짙은 갈색
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const GL = mat([0x1a1e1c, 0x34403c, 0x52645c, 0x748a80, 0x9cb2a6, 0xc4d6ca, 0xf2faf4], { tex: "glass", amp: 0.35, dir: 0.5, spec: 1 });
const GLF = mat([0x0c0e0e, 0x1a201e, 0x2a3430, 0x3c4a44, 0x50625a, 0x667a70, 0x7e9488], { tex: "glass", amp: 0.3, dir: 0.5, spec: 0.6 });
const GLHI = mat([0x9cb2a6, 0xb4c8bc, 0xc8dad0, 0xdae8e0, 0xe8f4ee, 0xf4fcf8, 0xffffff], { tex: "glass", amp: 0.1 });
const GUT = mat([0x140a04, 0x24140a, 0x361e10, 0x4a2a16, 0x5e381e, 0x724626, 0x86542e], { tex: "clay", amp: 0.4 });
const AMB = mat([0x2a1404, 0x4e260a, 0x763c10, 0x9e5818, 0xc47a22, 0xe2a034, 0xffcc5a], { tex: "crystal", amp: 0.35, spec: 1 });
const SANDM = mat([0x2a1c0c, 0x463018, 0x664824, 0x866232, 0xa47c42, 0xbe9656, 0xd8b06c], { tex: "clay", amp: 0.6 });

export const SK = 0.62;
const DW = 330, DH = 210, G = DH - 1, AX = 150;

// p: lift(몸 높이) · sink(모래 속으로 0~1) · walk(다리 위상) · pinch[가까운, 먼] 집게 벌림(0~1) · reach 집게 뻗음(0~1)
//    tail 꼬리(0 = 등 위로 말아 올림 · 1 = 앞으로 내리찍음) · glow 독주머니 빛 · hurt · lean(앞으로 숙임)
export function sianaFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? SK, ax: AX });
  const sink = p.sink ?? 0, lift = p.lift ?? 0, ln = p.lean ?? 0;
  const by = G - 16 - lift + sink * 60; // 몸 아래쪽 높이
  const wk = p.walk ?? 0, rc = p.reach ?? 0, tl = p.tail ?? 0;
  // ── 다리 (먼 쪽 넷 → 몸 → 가까운 쪽 넷) ──
  const leg = (i, far) => {
    const bx = AX - 30 + i * 18, ph = wk + i * 1.6 + (far ? Math.PI : 0), up = Math.max(0, Math.sin(ph)) * 8;
    const hip = [bx, by - 12], kn = [bx + (i - 1.5) * 16 + 4, by - 30 - up * 0.6 + ln * 4], ft = [bx + (i - 1.5) * 30 + Math.cos(ph) * 7 + 6, Math.min(G, G - up + sink * 60)];
    const M = far ? GLF : GL;
    S.add(U(capF(hip, kn, 4.2, 3.6), capF(kn, ft, 3.6, 1.6)), M, { h: far ? 3 : 4, lift: far ? 0 : 6 });
    S.add(ellR(kn[0], kn[1], 3.4, 3.4), M, { lift: far ? 1 : 7, h: 2 });
  };
  for (let i = 0; i < 4; i++) leg(i, 1);
  // ── 먼 집게 ──
  const claw = (far, open, ext) => {
    const sh = [AX + 34, by - 20 + (far ? -4 : 0)], el = [sh[0] + 22 + ext * 18, sh[1] - 18 + ext * 6], wr = [el[0] + 20 + ext * 22, el[1] + 6 - ext * 4];
    const M = far ? GLF : GL, L0 = far ? 0 : 9, sc = far ? 0.85 : 1;
    S.add(U(capF(sh, el, 5 * sc, 4.6 * sc), capF(el, wr, 4.6 * sc, 5 * sc)), M, { lift: L0, h: 5 });
    // 집게 손 (부푼 마디) · 위아래 날
    S.add(ellR(wr[0] + 9, wr[1], 16 * sc, 11 * sc, -0.1), M, { lift: L0 + 2, h: 7 });
    const a = 0.25 + open * 0.55, tip = [wr[0] + 22 * sc, wr[1]];
    S.add(polyF([[tip[0] - 4, tip[1] - 7], [tip[0] + 24 * sc * Math.cos(-a), tip[1] + 22 * sc * Math.sin(-a) - 2], [tip[0] + 6, tip[1] - 1]]), M, { lift: L0 + 3, h: 4, prof: "sharp" });
    S.add(polyF([[tip[0] - 4, tip[1] + 6], [tip[0] + 21 * sc * Math.cos(a * 0.7), tip[1] + 20 * sc * Math.sin(a * 0.7) + 1], [tip[0] + 6, tip[1] + 1]]), M, { lift: L0 + 3, h: 4, prof: "sharp" });
    // 속이 비치는 힘줄
    far || S.paint(capF([wr[0] + 2, wr[1]], [wr[0] + 14, wr[1] - 1], 1.6, 1.2), GUT);
  };
  claw(1, (p.pinch ?? [0.3, 0.3])[1], rc * 0.8);
  // ── 꼬리 (몸 뒤에서 위로 · 마디 다섯 · 독침) ──
  const tailPts = [];
  {
    let x = AX - 58, y = by - 18, a = lerp(-2.2, -1.85, tl); // 시작: 뒤쪽 위로
    const seg = [20, 20, 19, 18, 16];
    tailPts.push([x, y]);
    for (let i = 0; i < 5; i++) {
      const bend = i > 2 ? lerp(0.62, 0.42, tl) : lerp(0.52, 0.3, tl);
      a += bend;
      x += Math.cos(a) * seg[i], y += Math.sin(a) * seg[i];
      tailPts.push([x, y]);
    }
  }
  // ── 배 마디 일곱 (뒤에서 앞으로) · 머리가슴 ──
  for (let i = 0; i < 7; i++) {
    const x = AX - 54 + i * 12, w = 11 + Math.sin((i / 6) * Math.PI) * 4;
    S.add(ellR(x, by - 18 - Math.sin((i / 6) * Math.PI) * 3, w, 15 + Math.sin((i / 6) * Math.PI) * 3), GL, { lift: 2, h: 10 });
  }
  for (let i = 0; i < 6; i++) S.carve(capF([AX - 48 + i * 12, by - 32], [AX - 48 + i * 12, by - 6], 0.6, 0.6), 1);
  S.add(polyF([[AX + 22, by - 34], [AX + 54, by - 28], [AX + 62, by - 18], [AX + 56, by - 6], [AX + 24, by - 4]]), GL, { lift: 3, h: 12 });
  // 속: 내장 줄 · 가슴의 어두운 덩이
  S.paint(capF([AX - 56, by - 18], [AX + 40, by - 20], 3, 2.4), GUT);
  S.paint(ellR(AX + 38, by - 18, 9, 6), GUT);
  // 유리 반짝임 (등을 따라 흰 줄)
  S.paint(capF([AX - 50, by - 30], [AX + 14, by - 32], 1.4, 1.2), GLHI);
  S.paint(capF([AX + 26, by - 30], [AX + 50, by - 27], 1.2, 1), GLHI);
  // 눈 무리 (머리 앞 위)
  for (const [x, y] of [[AX + 50, by - 30], [AX + 54, by - 29], [AX + 46, by - 31]]) S.add(ellR(x, y, 1.8, 1.6), AMB, { lift: 9, h: 1 });
  // ── 꼬리 마디 그리기 ──
  for (let i = 0; i < 5; i++) {
    const a = tailPts[i], c = tailPts[i + 1], r = 11 - i * 1.0;
    S.add(capF(a, c, r, r - 0.8), GL, { lift: 4 + i, h: 7 });
    S.carve(ellR(c[0], c[1], r - 1, r - 1), 0.6);
    S.paint(capF([a[0] - 3, a[1] - 3], [c[0] - 3, c[1] - 3], 0.9, 0.9), GLHI);
  }
  // 독주머니 · 독침
  const tp = tailPts[5], pv = tailPts[4], ta = Math.atan2(tp[1] - pv[1], tp[0] - pv[0]);
  const bulb = [tp[0] + Math.cos(ta) * 8, tp[1] + Math.sin(ta) * 8];
  S.add(ellR(bulb[0], bulb[1], 11, 9, ta), GL, { lift: 10, h: 8 });
  S.paint(ellR(bulb[0], bulb[1], 6, 5, ta), AMB);
  const sa = ta + 1.1;
  S.add(polyF([[bulb[0] + Math.cos(sa - 0.5) * 6, bulb[1] + Math.sin(sa - 0.5) * 6], [bulb[0] + Math.cos(sa) * 24, bulb[1] + Math.sin(sa) * 24], [bulb[0] + Math.cos(sa + 0.6) * 6, bulb[1] + Math.sin(sa + 0.6) * 6]]), GL, { lift: 11, h: 3, prof: "sharp" });
  // ── 가까운 다리 · 집게 ──
  for (let i = 0; i < 4; i++) leg(i, 0);
  claw(0, (p.pinch ?? [0.3, 0.3])[0], rc);
  // ── 모래 속으로: 모래 더미가 몸을 덮음 ──
  if (sink > 0.05) {
    const sy = G - 4 - sink * 10;
    S.add(polyF([[AX - 110, G], [AX - 80, sy - 6], [AX - 20, sy - 10 - sink * 6], [AX + 40, sy - 8], [AX + 100, sy - 4], [AX + 130, G]]), SANDM, { lift: 14, h: 6 });
  }
  // 독주머니 빛
  if (p.glow) { const [gx, gy] = bulb; S.decal(Math.round(gx * 1), Math.round(gy), 0xffe8a0); }
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const T2 = Math.PI * 2, L = lerp;
export const SIANA_ANIMS = {
  idle: [6, 6], move: [8, 12],
  pinchW: [4, 9, !1], pinch: [4, 14, !1],
  stingW: [5, 9, !1], sting: [4, 16, !1],
  sinkW: [5, 10, !1], under: [2, 6], rise: [5, 14, !1],
  bendW: [5, 8, !1], bend: [4, 8],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function sianaPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph);
  if (nm === "idle") return { walk: 0, lift: s * 1, pinch: [0.25 + s * 0.08, 0.3 - s * 0.08], tail: 0.05 + s * 0.03 };
  if (nm === "move") return { walk: ph, lift: Math.abs(s) * 2, pinch: [0.2, 0.25], tail: 0.08 };
  if (nm === "pinchW") return { pinch: [L(0.3, 1, t), L(0.3, 0.9, t)], reach: -0.4 * t, lean: -0.3 * t, tail: 0.05, glow: t > 0.5 };
  if (nm === "pinch") return { pinch: [[1, 0, 0, 0.2][f], [0.9, 0.9, 0, 0.1][f]], reach: [0.9, 1, 1, 0.6][f], lean: 0.5, tail: 0.1 };
  if (nm === "stingW") return { tail: L(0.05, -0.35, t), lift: 4 * t, lean: -0.4 * t, pinch: [0.6, 0.6], glow: 1 };
  if (nm === "sting") return { tail: [0.6, 1, 1, 0.6][f], lean: [0.4, 0.8, 0.8, 0.4][f], pinch: [0.5, 0.5], glow: 1 };
  if (nm === "sinkW") return { sink: t * 0.75, walk: t * 6, pinch: [0.2, 0.2], tail: 0.05 + t * 0.4 };
  if (nm === "under") return { sink: 1.2 };
  if (nm === "rise") return { sink: [0.9, 0.4, 0, 0, 0][f], lift: [0, 12, 18, 8, 0][f], pinch: [1, 1], reach: [0, 0.6, 1, 0.8, 0.3][f], tail: [0.4, 0.6, 0.5, 0.3, 0.1][f], lean: 0.3 };
  if (nm === "bendW") return { tail: L(0.05, -0.5, t), lift: 6 * t, pinch: [0.4, 0.4], glow: 1 };
  if (nm === "bend") return { tail: -0.5, lift: 6 + s, pinch: [0.4, 0.4], glow: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { lift: 10 * k, pinch: [k, k], reach: 0.4 * k, tail: -0.4 * k, lean: -0.4 * k, glow: k > 0.5 }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, lift: -14 * k, pinch: [0, 0], tail: 0.4 * k, reach: -0.3 }; }
  if (nm === "hurt") return { hurt: f === 0, lean: -0.3, pinch: [0.6, 0.6], tail: 0.15 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, lift: -20 * k, pinch: [0.2, 0.2], tail: 0.6 * k, reach: -0.4 * k }; }
  return {};
}
export const pxSiana = {
  fw: Math.round(DW * SK), fh: Math.round(DH * SK), w: 110, h: 60,
  anims: SIANA_ANIMS,
  px: (nm, f, n) => sianaFrame(sianaPose(nm, f, n)),
};
