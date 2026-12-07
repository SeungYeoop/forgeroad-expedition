// ④ 블랙마시 보스: 두꺼비 탄 늪할멈 — 거대한 늪두꺼비와 그 등에 올라탄 노파 (높이 ≈170px · 노파 머리까지)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발끝 = 그림 맨 아래 줄
//   두꺼비: 납작하고 넓은 머리 · 위로 불거진 눈 (가로 동공 · 호박빛) · 눈 뒤 독샘 혹 · 오돌토돌 사마귀 등
//           접힌 굵은 뒷다리 · 안으로 굽은 앞발 · 옅은 누런 배 · 긴 혀
//   노파: 굽은 등 · 해진 숄 · 가늘게 늘어진 잿빛 머리칼 · 매부리코 · 앙상한 팔 · 국자 / 질그릇 단지 / 짚 인형
//         등에 진 검은 쇠솥 (밧줄로 두꺼비 등에 묶임)
//   빛깔: 두꺼비 이끼 낀 올리브 갈색 · 노파 숄 검푸른 잿빛 · 살갗 누렇게 바랜 · 쇠솥 검정
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const TOAD = mat([0x0c0e06, 0x1a1e0c, 0x2a3014, 0x3c421c, 0x4e5426, 0x626632, 0x787a40], { tex: "skin", amp: 0.7 });
const TOADF = mat([0x060704, 0x0e1008, 0x181a0c, 0x222612, 0x2e3218, 0x3a3e1e, 0x464a26], { tex: "skin", amp: 0.6 });
const WART = mat([0x1a1608, 0x2e2810, 0x463c18, 0x5e5222, 0x76682e, 0x8e7e3c, 0xa6944c], { tex: "clay", amp: 0.6 });
const BELLY = mat([0x2a2614, 0x44401e, 0x5e5828, 0x787034, 0x928842, 0xaa9e52, 0xc2b464], { tex: "skin", amp: 0.4 });
const EYE = mat([0x2a1404, 0x4e2a08, 0x74420e, 0x9a5c16, 0xbe7a20, 0xdc9a30, 0xf4c050], { tex: "glass", amp: 0.2, spec: 1 });
const TONG = mat([0x2a0808, 0x4a1010, 0x6a1a18, 0x8a2822, 0xa63830, 0xbe4a40, 0xd46054], { tex: "skin", amp: 0.3 });
const SHAWL = mat([0x06080a, 0x0e1216, 0x161c22, 0x20282e, 0x2a343a, 0x364248, 0x445058], { tex: "cloth", amp: 0.6 });
const DRESS = mat([0x0a0806, 0x16120c, 0x221c14, 0x2e261c, 0x3a3024, 0x483c2e, 0x564838], { tex: "cloth", amp: 0.5 });
const FLESH = mat([0x1a120a, 0x2e2214, 0x46341e, 0x5e4628, 0x765834, 0x8c6a40, 0xa27e4e], { tex: "skin", amp: 0.45 });
const HAIR = mat([0x161616, 0x282828, 0x3c3c3a, 0x52524e, 0x6a6a64, 0x84847c, 0x9e9e96], { tex: "fur", amp: 0.7 });
const IRON = mat([0x040404, 0x0a0a0a, 0x141414, 0x1e1e1e, 0x2a2a2a, 0x383838, 0x484848], { tex: "metal", amp: 0.5, dir: 0.3, spec: 0.7 });
const CLAY = mat([0x1a0e06, 0x2e1a0c, 0x462812, 0x5e3818, 0x76481e, 0x8c5826, 0xa26a30], { tex: "clay", amp: 0.5 });
const STRAW = mat([0x2a1e08, 0x46340e, 0x644c16, 0x82641e, 0x9e7c2a, 0xb89438, 0xd0ac4a], { tex: "wood", amp: 0.7 });
const ROPE = mat([0x1a1208, 0x2c200e, 0x403016, 0x54401e, 0x685026, 0x7a602e, 0x8e7038], { tex: "wood", amp: 0.6 });
const WOOD = mat([0x0a0604, 0x180e08, 0x26160c, 0x342012, 0x442a18, 0x56361e, 0x684426], { tex: "wood", amp: 0.6 });

export const BK = 0.68;
const DW = 340, DH = 260, G = DH - 1, AX = 150;
const T2 = Math.PI * 2, L = lerp;

// 노파 (앉음 · 섬) — S 위에 (x0, y0) = 엉덩이 자리. q: lean · aA [어깨, 팔꿈치] 앞팔 · bA 뒷팔 · item(ladle · pot · doll) · mouth · hurt
function hag(S, x0, y0, q, stand) {
  const ln = q.lean ?? 0.3, lift = q.lift ?? 0;
  const R = (x, y) => { const c = Math.cos(ln * 0.5), s = Math.sin(ln * 0.5), dx = x, dy = y; return [x0 + dx * c - dy * s, y0 + dx * s + dy * c + lift]; };
  const C = (a, b, r1, r2) => capF(R(...a), R(...b), r1, r2);
  const E = (x, y, rx, ry, a = 0) => ellR(...R(x, y), rx, ry, a + ln * 0.5);
  const P = (pts) => polyF(pts.map((p) => R(...p)));
  // 다리: 앉으면 앞으로 접혀 두꺼비 옆구리로 늘어짐 · 서면 지팡이 짚고 굽은 다리
  if (stand) {
    S.add(U(C([-4, 0], [4, 26], 6, 5), C([4, 26], [0, 50], 5, 4)), DRESS, { h: 5 });
    S.add(U(C([6, 0], [14, 24], 6, 5), C([14, 24], [12, 50], 5, 4)), DRESS, { h: 6, lift: 2 });
    S.add(ellR(...R(14, 50), 7, 3), WOOD, { lift: 3, h: 2 });
  } else {
    S.add(U(C([4, 2], [22, 10], 6, 5), C([22, 10], [20, 34], 5, 4)), DRESS, { lift: 8, h: 5 });
    S.add(ellR(...R(22, 36), 6, 3), WOOD, { lift: 9, h: 2 });
  }
  // 몸통: 굽은 등 · 치마 자락
  S.add(P([[-14, 4], [12, 4], [16, -18], [10, -40], [-6, -44], [-18, -26]]), DRESS, { lift: 8, h: 10 });
  stand && S.add(P([[-16, 2], [16, 2], [22, 40], [-18, 40]]), DRESS, { lift: 7, h: 6, prof: "flat" });
  // 숄 (어깨를 덮고 등 뒤로 해진 끝)
  S.add(P([[-20, -44], [12, -46], [18, -30], [8, -18], [-6, -14], [-26, -6], [-30, -18]]), SHAWL, { lift: 10, h: 5 });
  for (let i = 0; i < 5; i++) S.carve(polyF([R(-28 + i * 5, -6 - i), R(-25 + i * 5, -12 - i), R(-22 + i * 5, -6 - i)]), 2);
  S.add(E(-8, -46, 12, 7), SHAWL, { lift: 11, h: 5, blend: 3 });
  // 뒷팔
  const bA = q.bA ?? [0.6, 0.6], sb = [-6, -38], eb = [sb[0] + Math.sin(bA[0]) * 16, sb[1] + Math.cos(bA[0]) * 16], wb = [eb[0] + Math.sin(bA[0] + bA[1]) * 15, eb[1] + Math.cos(bA[0] + bA[1]) * 15];
  S.add(U(C(sb, eb, 3.5, 3), C(eb, wb, 3, 2.4)), SHAWL, { lift: 9, h: 3 });
  S.add(E(wb[0], wb[1], 3, 3), FLESH, { lift: 10, h: 2 });
  // 머리: 앞으로 쭉 내민 목 · 매부리코 · 움푹한 눈 · 늘어진 머리칼
  const hd = [10, -54];
  S.add(C([2, -44], [hd[0], hd[1] + 4], 4, 3.5), FLESH, { lift: 11, h: 3 });
  S.add(E(hd[0], hd[1], 9, 10), FLESH, { lift: 12, h: 6 });
  S.add(C([hd[0] + 6, hd[1] - 2], [hd[0] + 13, hd[1] + 6], 2.6, 1.4), FLESH, { lift: 14, h: 3 });
  S.add(E(hd[0] + 7, hd[1] + 8, 3, 2.5), FLESH, { lift: 13, h: 2 });
  S.carve(E(hd[0] + 5, hd[1] - 2, 2.2, 1.6), 2);
  S.carve(C([hd[0] + 3, hd[1] + 6], [hd[0] + 8, hd[1] + 5], 0.6, q.mouth ? 1.6 : 0.5), 1.6);
  S.carve(C([hd[0] - 2, hd[1] + 1], [hd[0] + 3, hd[1] + 4], 0.4, 0.4), 0.8);
  // 머리칼 (정수리에서 뒤로 · 가닥)
  S.add(E(hd[0] - 3, hd[1] - 6, 9, 6, -0.3), HAIR, { lift: 13, h: 4 });
  for (const [dx, len] of [[-8, 26], [-4, 30], [0, 22], [-11, 18]]) S.add(C([hd[0] + dx, hd[1] - 6], [hd[0] + dx - 8, hd[1] - 6 + len], 2.2, 0.8), HAIR, { lift: 12, h: 2 });
  // 앞팔 · 든 것
  const aA = q.aA ?? [0.9, 0.6], sa = [8, -38], ea = [sa[0] + Math.sin(aA[0]) * 17, sa[1] + Math.cos(aA[0]) * 17], wa = [ea[0] + Math.sin(aA[0] + aA[1]) * 15, ea[1] + Math.cos(aA[0] + aA[1]) * 15];
  S.add(U(C(sa, ea, 4, 3.4), C(ea, wa, 3.2, 2.6)), SHAWL, { lift: 15, h: 3 });
  S.add(C([lerp(ea[0], wa[0], 0.5), lerp(ea[1], wa[1], 0.5)], wa, 2.2, 2), FLESH, { lift: 16, h: 2 });
  const it = q.item ?? "ladle", ia = aA[0] + aA[1] + (q.iA ?? -1.4), d = [Math.sin(ia), Math.cos(ia)];
  if (it === "ladle") {
    S.add(C(wa, [wa[0] + d[0] * 30, wa[1] + d[1] * 30], 1.2, 1.2), WOOD, { lift: 17, h: 2 });
    S.add(E(wa[0] + d[0] * 33, wa[1] + d[1] * 33, 5, 3.5, ia), WOOD, { lift: 17, h: 3 });
  } else if (it === "pot") {
    S.add(E(wa[0] + d[0] * 6, wa[1] + d[1] * 6 - 4, 7, 7), CLAY, { lift: 17, h: 6 });
    S.add(E(wa[0] + d[0] * 6, wa[1] + d[1] * 6 - 11, 3.5, 1.6), CLAY, { lift: 18, h: 2 });
    S.carve(ellR(...R(wa[0] + d[0] * 6, wa[1] + d[1] * 6 - 11), 2, 1), 1);
  } else if (it === "doll") {
    // 짚 인형: 묶은 머리 · 벌린 팔 · 가운데 박힌 가시
    const c = [wa[0], wa[1] - 16], Z = 1.6;
    // 몸통 (짚 다발 · 아래는 두 갈래 다리) · 둥근 머리 · 옆으로 벌린 팔 · 허리에 감은 끈 · 꽂힌 쇠못
    S.add(C([c[0], c[1] + 6 * Z], [c[0], c[1] - 4 * Z], 3.4 * Z, 3 * Z), STRAW, { lift: 17, h: 4 });
    for (const dx of [-2, 2]) S.add(C([c[0] + dx * Z, c[1] + 6 * Z], [c[0] + dx * 2 * Z, c[1] + 13 * Z], 1.4 * Z, 1.1 * Z), STRAW, { lift: 17, h: 2 });
    S.add(E(c[0], c[1] - 9 * Z, 4.2 * Z, 4.4 * Z), STRAW, { lift: 18, h: 4 });
    S.add(C([c[0] - 8 * Z, c[1] - 2 * Z], [c[0] + 8 * Z, c[1] - 3 * Z], 1.5 * Z, 1.3 * Z), STRAW, { lift: 18, h: 2 });
    for (const y of [-5, 2]) S.add(C([c[0] - 3 * Z, c[1] + y * Z], [c[0] + 3 * Z, c[1] + y * Z], 0.8, 0.8), ROPE, { lift: 19, h: 1 });
    S.add(C([c[0] - 2 * Z, c[1] + 5 * Z], [c[0] + 3 * Z, c[1] - 4 * Z], 0.8, 0.7), IRON, { lift: 20, h: 1 });
    for (const dx of [-1.6, 1.6]) S.carve(E(c[0] + dx * Z, c[1] - 9.5 * Z, 0.9, 0.9), 1.2);
  }
  S.add(E(wa[0], wa[1], 2.8, 2.8), FLESH, { lift: 18, h: 2 });
  // 눈빛 (작은 누런 점)
  const [ex, ey] = R(hd[0] + 5, hd[1] - 2);
  S.decal(ex, ey, q.glow ? 0xf0f080 : 0xa8a050);
}

// p: crouch · lift(공중) · tilt · mouth(0~1) · tongue(혀 길이 px) · hindX(뒷다리 뻗음 0~1) · walk · blink
//    rider(노파 탐) · hq(노파 자세) · hurt
export function bogFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? BK, ax: AX });
  const cr = p.crouch ?? 0, lift = p.lift ?? 0, tl = p.tilt ?? 0, hx = p.hindX ?? 0, wk = p.walk ?? 0;
  const by = G - 6 - lift + cr * 10; // 배 아래
  const RT = (x, y) => { const c = Math.cos(tl), s = Math.sin(tl), dx = x - AX, dy = y - by; return [AX + dx * c - dy * s, by + dx * s + dy * c]; };
  const E = (x, y, rx, ry, a = 0) => ellR(...RT(x, y), rx, ry, a + tl);
  const C = (a, b, r1, r2) => capF(RT(...a), RT(...b), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => RT(...q)));
  const gnd = (y) => Math.min(G, y);
  // ── 먼 쪽 뒷다리 · 앞다리 ──
  const hind = (far) => {
    const M = far ? TOADF : TOAD, Lf = far ? 0 : 10, off = far ? -10 : 0;
    const hip = [AX - 52 + off, by - 34], kn = [AX - 20 + off + hx * 10, by - 18 + hx * 20], ank = [AX - 70 + off - hx * 30, by - 8 + hx * 30];
    const ft = [ank[0] + 30 + hx * 6, gnd(by + hx * 40)];
    S.add(C(hip, kn, 22, 14), M, { lift: Lf, h: 14 });
    S.add(U(C(kn, ank, 11, 8), C(ank, [ft[0] - 30, ft[1] - 2], 7, 5)), M, { lift: Lf + 1, h: 8 });
    for (const a of [-0.25, 0, 0.25]) S.add(capF([ft[0] - 30, ft[1] - 3], [ft[0] - 30 + Math.cos(a) * 30, ft[1] - 3 + Math.sin(a) * 4], 3, 2), M, { lift: Lf + 2, h: 3 });
  };
  const fore = (far) => {
    const M = far ? TOADF : TOAD, Lf = far ? 0 : 12, off = far ? 12 : 0, sw = Math.sin(wk + (far ? Math.PI : 0)) * 8;
    const sh = [AX + 42 + off, by - 30], el = [AX + 60 + off + sw, by - 14 + cr * 4], ft = [AX + 52 + off + sw * 1.4, gnd(by + lift * 0.6)];
    S.add(U(C(sh, el, 9, 7), C(el, ft, 7, 5)), M, { lift: Lf, h: 7 });
    for (const a of [-0.5, -0.1, 0.3]) S.add(capF([ft[0], ft[1] - 3], [ft[0] - 12 * Math.cos(a + 3.14), ft[1] - 3], 2.4, 1.8), M, { lift: Lf + 1, h: 2 });
  };
  hind(1), fore(1);
  // ── 몸통: 넓고 낮은 등 · 배 ──
  S.add(E(AX - 6, by - 46, 84, 44), TOAD, { lift: 4, h: 26 });
  S.add(E(AX + 10, by - 18, 70, 20), BELLY, { lift: 2, h: 10, keepMat: !0 });
  S.add(E(AX - 6, by - 46, 84, 44), TOAD, { lift: 4, h: 0, blend: 0 });
  // 사마귀 혹 (흩어진 크기)
  const warts = [[-60, -58, 5], [-44, -74, 6], [-24, -82, 5], [-4, -86, 4], [-30, -60, 4], [-50, -40, 4], [-12, -66, 5], [10, -74, 4], [24, -62, 3], [-70, -38, 3], [4, -52, 3], [-36, -46, 3], [34, -76, 3]];
  for (const [dx, dy, r] of warts) S.add(E(AX + dx, by + dy, r, r * 0.8), WART, { lift: 18, h: r * 0.8 });
  // 등의 어두운 얼룩 무늬
  for (const [dx, dy, rx, ry] of [[-40, -66, 14, 8], [-10, -76, 12, 6], [-58, -48, 10, 6], [16, -60, 9, 5]]) S.paint(E(AX + dx, by + dy, rx, ry, 0.2), TOADF);
  // ── 머리: 넓고 납작 · 입 · 독샘 혹 · 불거진 눈 ──
  const mo = p.mouth ?? 0;
  S.add(E(AX + 58, by - 46, 42, 26 + mo * 6), TOAD, { lift: 6, h: 18 });
  S.add(E(AX + 54, by - 72, 18, 10), WART, { lift: 16, h: 8 });
  // 입: 길게 째진 선 · 벌리면 아래턱이 내려감
  if (mo > 0.05) {
    S.add(Pl([[AX + 34, by - 40], [AX + 100, by - 40 - mo * 4], [AX + 96, by - 26 + mo * 16], [AX + 40, by - 30 + mo * 6]]), TONG, { lift: 10, h: 2, keepMat: !0 });
    S.add(Pl([[AX + 36, by - 32 + mo * 6], [AX + 96, by - 30 + mo * 16], [AX + 94, by - 18 + mo * 18], [AX + 40, by - 20 + mo * 8]]), BELLY, { lift: 12, h: 6 });
  } else S.carve(C([AX + 36, by - 38], [AX + 98, by - 40], 0.8, 1.2), 2);
  // 혀
  if (p.tongue) {
    const m = RT(AX + 92, by - 36), tl2 = p.tongue;
    S.add(capF(m, [m[0] + tl2, m[1] - 2], 7, 5.5), TONG, { lift: 20, h: 5 });
    S.add(ellR(m[0] + tl2 + 5, m[1] - 2, 11, 9), TONG, { lift: 21, h: 5 });
  }
  // 눈 (위로 불거짐)
  for (const [dx, far] of [[46, 1], [64, 0]]) {
    const c = [AX + dx, by - 76];
    S.add(E(c[0], c[1], 11, 10), far ? TOADF : TOAD, { lift: far ? 14 : 20, h: 8 });
    if (!far) {
      S.add(E(c[0] + 2, c[1] - 2, 7.5, p.blink ? 1.5 : 6.5), EYE, { lift: 24, h: 3, keepMat: !0 });
      p.blink || S.carve(E(c[0] + 2, c[1] - 2, 5, 1.6), 1.2);
    }
  }
  // 콧구멍
  S.carve(E(AX + 94, by - 56, 1.6, 1.2), 1.2);
  // ── 등에 묶은 쇠솥 · 밧줄 ──
  S.add(E(AX - 50, by - 98, 24, 20), IRON, { lift: 22, h: 16 });
  S.add(E(AX - 50, by - 114, 22, 4), IRON, { lift: 28, h: 3 });
  S.carve(E(AX - 50, by - 114, 18, 2.4), 2);
  for (const dx of [-24, 24]) S.add(E(AX - 50 + dx, by - 110, 3, 4), IRON, { lift: 29, h: 2 });
  // 밧줄: 솥 배를 가로질러 두꺼비 몸통으로 감김
  S.add(C([AX - 74, by - 96], [AX - 26, by - 100], 1.8, 1.8), ROPE, { lift: 30, h: 2 });
  S.add(C([AX - 30, by - 92], [AX + 6, by - 66], 1.5, 1.5), ROPE, { lift: 25, h: 2 });
  S.add(C([AX - 72, by - 90], [AX - 84, by - 56], 1.5, 1.5), ROPE, { lift: 25, h: 2 });
  // ── 노파 (등 위) ──
  if (p.rider) hag(S, ...RT(AX - 8, by - 86), p.hq ?? {}, 0);
  // ── 가까운 다리 ──
  hind(0), fore(0);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const HQ = { idle: { aA: [0.9, 0.6], item: "ladle", iA: -1.6 } };
export const BOG_ANIMS = {
  idle: [6, 5], move: [8, 10],
  tongueW: [4, 9, !1], tongue: [5, 16, !1],
  jumpW: [4, 9, !1], jump: [2, 8], land: [4, 12, !1],
  throwW: [4, 9, !1], throw: [4, 12, !1],
  dollW: [5, 8, !1], doll: [4, 10, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
for (const k of Object.keys(BOG_ANIMS)) if (!/^(throw|doll)/.test(k)) BOG_ANIMS[k + "_s"] = BOG_ANIMS[k];
export function bogPose(nm0, f, n) {
  const solo = nm0.endsWith("_s"), nm = solo ? nm0.slice(0, -2) : nm0;
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph);
  const rider = !solo, hq = { ...HQ.idle, lean: 0.3 + s * 0.04 };
  const b = { rider, hq };
  if (nm === "idle") return { ...b, crouch: 0.3 + s * 0.15, mouth: 0, blink: f === 3 };
  if (nm === "move") return { ...b, walk: ph, lift: Math.max(0, Math.sin(ph)) * 10, hindX: Math.max(0, Math.sin(ph)) * 0.4, tilt: -Math.max(0, Math.sin(ph)) * 0.06, hq: { ...hq, lean: 0.4 } };
  if (nm === "tongueW") return { ...b, crouch: 0.5 * t, mouth: 0.3 * t, tilt: 0.04 * t, hq: { ...hq, aA: [1.6, 0.3], iA: -1.0 } };
  if (nm === "tongue") return { ...b, crouch: 0.4, mouth: 0.8, tongue: [80, 160, 160, 90, 20][f], tilt: 0.06, hq: { ...hq, aA: [1.6, 0.3], iA: -1.0, mouth: 1 } };
  if (nm === "jumpW") return { ...b, crouch: 0.6 + 0.6 * t, tilt: -0.1 * t, hq: { ...hq, lean: 0.6, aA: [2.6, 0.4], iA: -0.6 } };
  if (nm === "jump") return { ...b, lift: 20, hindX: 1, tilt: -0.12, hq: { ...hq, lean: 0.2, aA: [2.8, 0.2], iA: -0.4, mouth: 1 } };
  if (nm === "land") return { ...b, crouch: [1.2, 0.9, 0.6, 0.4][f], mouth: [0.4, 0.2, 0, 0][f], hq: { ...hq, lean: 0.6, aA: [1.4, 0.6], iA: -1.2 } };
  if (nm === "throwW") return { ...b, crouch: 0.3, hq: { ...hq, lean: 0, aA: [L(1, -0.8, t), L(0.6, 1.4, t)], item: "pot", iA: 0, glow: 1 } };
  if (nm === "throw") return { ...b, crouch: 0.3, hq: { ...hq, lean: 0.5, aA: [[1.4, 2.4, 2.2, 1.6][f], [0.8, 0.2, 0.1, 0.4][f]], item: f < 1 ? "pot" : "none", mouth: 1, glow: 1 } };
  if (nm === "dollW") return { ...b, crouch: 0.3, hq: { ...hq, lean: L(0.3, -0.1, t), aA: [L(0.9, 3.0, t), L(0.6, 0.1, t)], item: "doll", iA: 0, glow: t > 0.5, mouth: t > 0.5 } };
  if (nm === "doll") return { ...b, crouch: 0.3, hq: { ...hq, lean: -0.1, aA: [3.0, 0.1 + s * 0.1], item: "doll", iA: 0, glow: 1, mouth: 1 } };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...b, crouch: 0.3 - k * 0.3, mouth: k, tilt: -0.08 * k, hq: { ...hq, lean: 0.1, aA: [0.9 + k * 1.8, 0.4], iA: -0.8, mouth: k > 0.3 } }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...b, hurt: f === 0, crouch: 1.3 * k, tilt: 0.12 * k, mouth: 0.3, blink: f > 1, hq: { ...hq, lean: 0.9 * k } }; }
  if (nm === "hurt") return { ...b, hurt: f === 0, tilt: -0.06, mouth: 0.3, hq: { ...hq, lean: 0.1 } };
  if (nm === "die") { const k = Math.min(1, f / 9); return { ...b, hurt: f === 0, crouch: 1.5 * k, tilt: 0.15 * k, mouth: 0.4, blink: f > 8, hq: { ...hq, lean: 1.1 * k } }; }
  return b;
}
export const pxBog = {
  fw: Math.round(DW * BK), fh: Math.round(DH * BK), w: 130, h: 80,
  anims: BOG_ANIMS,
  px: (nm, f, n) => bogFrame(bogPose(nm, f, n)),
};

// ── 2단계: 내려선 노파 (지팡이) ──
export function hagSoloFrame(q = {}) {
  const S = sculpt(110, 175, { k: 0.85, ax: 50 });
  hag(S, 46, 121, q, 1);
  const out = S.render({ rim: !0 });
  return q.hurt ? flash(out) : out;
}
export const HAG_ANIMS = { idle: [6, 5], move: [6, 8], throwW: [4, 9, !1], throw: [4, 12, !1], dollW: [5, 8, !1], doll: [4, 10, !1], hurt: [2, 10, !1], die: [8, 8, !1] };
export function hagPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), s = Math.sin((f / n) * T2);
  const base = { lean: 0.45 + s * 0.04, aA: [0.9, 0.6], item: "ladle", iA: -1.6, bA: [0.2, 0.1] };
  if (nm === "move") return { ...base, lean: 0.55, lift: -Math.abs(s) * 2 };
  if (nm === "throwW") return { ...base, lean: 0.1, aA: [L(1, -0.8, t), L(0.6, 1.4, t)], item: "pot", iA: 0, glow: 1 };
  if (nm === "throw") return { ...base, lean: 0.6, aA: [[1.4, 2.4, 2.2, 1.6][f], [0.8, 0.2, 0.1, 0.4][f]], item: f < 1 ? "pot" : "none", mouth: 1, glow: 1 };
  if (nm === "dollW") return { ...base, lean: L(0.45, 0, t), aA: [L(0.9, 3.0, t), L(0.6, 0.1, t)], item: "doll", iA: 0, glow: t > 0.5, mouth: t > 0.5 };
  if (nm === "doll") return { ...base, lean: 0, aA: [3.0, 0.1 + s * 0.1], item: "doll", iA: 0, glow: 1, mouth: 1 };
  if (nm === "hurt") return { ...base, hurt: f === 0, lean: 0.2 };
  if (nm === "die") return { ...base, hurt: f === 0, lean: L(0.45, 1.3, t), lift: t * 30 };
  return base;
}
export const pxHag = {
  fw: Math.round(110 * 0.85), fh: Math.round(175 * 0.85), w: 34, h: 70,
  anims: HAG_ANIMS,
  px: (nm, f, n) => hagSoloFrame(hagPose(nm, f, n)),
};
// 저주 인형 (땅에 꽂힌 짚 인형 · 장치)
export function dollFrame(p = {}) {
  const S = sculpt(40, 60, { k: 1, ax: 20 }), sh = p.shake ?? 0;
  S.add(capF([20, 59], [20 + sh, 34], 1.6, 1.4), WOOD, { h: 2 });
  S.add(capF([20 + sh, 40], [20 + sh, 18], 6, 5), STRAW, { lift: 2, h: 5 });
  S.add(ellR(20 + sh, 12, 7, 7), STRAW, { lift: 3, h: 5 });
  S.add(capF([8 + sh, 26], [32 + sh, 24], 2.6, 2.6), STRAW, { lift: 3, h: 3 });
  for (const y of [22, 34]) S.add(capF([14 + sh, y], [26 + sh, y], 1.2, 1.2), ROPE, { lift: 5, h: 1 });
  S.add(capF([14 + sh, 34], [26 + sh, 20], 0.8, 0.8), IRON, { lift: 6, h: 1 });
  S.carve(capF([16 + sh, 11], [24 + sh, 11], 0.5, 0.5), 1);
  S.decal(17 + sh, 10, 0xd0e070), S.decal(23 + sh, 10, 0xd0e070);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}
export const pxDoll = {
  fw: 40, fh: 60, w: 24, h: 50,
  anims: { idle: [4, 4], hurt: [2, 10, !1], die: [4, 10, !1] },
  px(nm, f) {
    if (nm === "hurt") return dollFrame({ hurt: f === 0, shake: f ? 1 : -1 });
    if (nm === "die") return dollFrame({ hurt: f === 0, shake: f * 2 });
    return dollFrame({ shake: [0, 0.5, 0, -0.5][f] });
  },
};
