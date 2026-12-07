// ④ 섀도웰 보스: 등불 삼킨 자 — 어둠 속을 헤엄치는 심연 아귀 (몸길이 ≈190px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 그림 가운데 = 몸통 (떠다니는 몸)
//   구조: 몸의 절반이 머리 — 위로 휜 거대한 아래턱 · 안으로 휜 바늘 이빨(위 · 아래 두 줄) · 작고 흐린 눈
//         이마에서 뻗은 긴 낚싯대 끝에 등불(빛 주머니) · 몸 옆 지느러미(걷듯이 젓는 팔 지느러미)
//         등 지느러미 가시 · 가늘어지는 몸통 · 찢긴 꼬리 지느러미 · 피부는 늘어진 주름과 혹, 작은 빛 점
//   빛깔: 먹빛에 가까운 검푸름 · 배 쪽 잿빛 보라 · 이빨 누런 뼈 · 등불 청백(삼킨 불을 머금으면 주황)
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const SKIN = mat([0x020304, 0x06090c, 0x0c1218, 0x141c24, 0x1c2630, 0x26323e, 0x32404e], { tex: "skin", amp: 0.8 });
const SKINF = mat([0x010202, 0x040608, 0x080c10, 0x0c1218, 0x121820, 0x181e28, 0x1e2630], { tex: "skin", amp: 0.6 });
const BELLY = mat([0x08060a, 0x141018, 0x201a26, 0x2e2634, 0x3c3244, 0x4a3e54, 0x5a4c64], { tex: "skin", amp: 0.6 });
const FIN = mat([0x030405, 0x080b0e, 0x0e1418, 0x161e24, 0x1e2830, 0x28343e, 0x34424e], { tex: "fur", amp: 0.5, dir: 1.2 });
const TOOTH = mat([0x2a2418, 0x4a4232, 0x6a604a, 0x8a8066, 0xb0a688, 0xd0c8aa, 0xece6cc], { spec: 0.7 });
const GUM = mat([0x0a0204, 0x1a060a, 0x2a0c12, 0x3c141a, 0x4e1c24, 0x60262e, 0x74323a]);
const LURE = [
  mat([0x0a1a24, 0x14344a, 0x285e7a, 0x4a8eaa, 0x7ab8d0, 0xb0dcec, 0xe8f8ff]),
  mat([0x2a0a00, 0x5a1c04, 0x8a3608, 0xc05a10, 0xe8862a, 0xf8b45a, 0xffe4a8]),
];
const STALK = mat([0x020304, 0x080b0e, 0x10161c, 0x1a2228, 0x242e36, 0x2e3a44, 0x3a4852], { spec: 0.3 });

export const WK = 0.82;
const DW = 280, DH = 210, CX = 130, CY = 120;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: rot · jaw 입(0~1, 1 = 활짝) · lure 등불 밝기(0 꺼짐 ~ 1) · ember 삼킨 불(주황) · rod 낚싯대 흔들림(-1~1)
//    fin 팔 지느러미 젓기(-1~1) · tail 꼬리 휨(-1~1) · gulp 볼 부풂 · rage · hurt · shut
export function mawFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? WK, ax: CX });
  const R0 = rotp([CX, CY], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + (p.bob ?? 0)]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const jw = p.jaw ?? 0.15, tl = p.tail ?? 0, fn = p.fin ?? 0, gp = p.gulp ?? 0;
  // ── 꼬리 지느러미 (찢긴 부채) ──
  const tb = [CX - 92, CY + 2 + tl * 4];
  for (let k = 0; k < 5; k++) { const a = Math.PI + (k - 2) * 0.32 + tl * 0.3, L0 = 38 - Math.abs(k - 2) * 4 + (k === 1 ? -10 : 0); S.add(C(tb, [tb[0] + Math.cos(a) * L0, tb[1] + Math.sin(a) * L0], 6 - Math.abs(k - 2), 1.5), FIN, { h: 2 }); }
  S.add(Pl([[tb[0] + 4, tb[1] - 10], [tb[0] - 34, tb[1] - 24 - tl * 8], [tb[0] - 30, tb[1] + 2], [tb[0] - 34, tb[1] + 26 - tl * 8], [tb[0] + 4, tb[1] + 10]]), FIN, { h: 2, prof: "flat" });
  // ── 먼 팔 지느러미 ──
  S.add(Pl([[CX - 6, CY + 24], [CX - 22 - fn * 8, CY + 50 + fn * 6], [CX - 2 - fn * 8, CY + 56 + fn * 6], [CX + 12, CY + 30]]), SKINF, { h: 3, prof: "flat" });
  // ── 몸통: 꼬리 쪽으로 가늘어짐 ──
  S.add(U(E(CX - 10, CY + 4, 56, 44), C([CX - 40, CY + 4], [tb[0] + 6, tb[1]], 34, 12)), SKIN, { h: 30 });
  S.add(E(CX - 6, CY + 30, 48, 18), BELLY, { blend: 6, h: 4 });
  // 늘어진 주름 · 혹
  for (let i = 0; i < 5; i++) S.carve(C([CX - 50 + i * 16, CY - 26 + i * 2], [CX - 46 + i * 16, CY + 30], 0.9, 1.2), 1.2);
  for (const [x, y, r] of [[-30, -20, 5], [-8, -34, 4], [-56, -8, 4], [-20, 14, 3]]) S.add(E(CX + x, CY + y, r, r * 0.8), SKIN, { blend: 2, h: 2 });
  // 등 지느러미 가시 (막이 찢김)
  for (let i = 0; i < 5; i++) { const x = CX - 40 + i * 12, y = CY - 38 + Math.abs(i - 2) * 2; S.add(C([x, y], [x - 10, y - 20 + (i % 2) * 6], 2, 0.7), STALK, { lift: 2, h: 1.5 }); }
  S.add(Pl([[CX - 42, CY - 36], [CX - 52, CY - 54], [CX - 30, CY - 52], [CX - 18, CY - 58], [CX + 4, CY - 50], [CX + 10, CY - 38]]), FIN, { h: 1.5, prof: "flat" });
  // 몸 옆 빛 점
  for (const [x, y] of [[-40, 10], [-24, 18], [-56, 6], [-70, 2], [-12, 24]]) S.decal(...T(CX + x, CY + y), p.lure ?? 1 > 0.3 ? 0x4a8eaa : 0x1c2630);
  // ── 머리 · 위턱 ──
  const hx = CX + 30;
  S.add(E(hx, CY - 6, 50, 40, -0.1), SKIN, { h: 30 });
  S.add(E(hx + 10, CY + 4 + gp * 4, 44 + gp * 6, 30 + gp * 8), SKIN, { blend: 6, h: 6 });
  // ── 아래턱 (위로 휜 거대한 턱 · 벌리면 아래로 돌아감) ──
  const ja = jw * 0.75, JR = (q) => rotp([hx - 30, CY + 16], ja)(q);
  const jaw = [[hx - 34, CY + 10], [hx + 30, CY + 6], [hx + 64, CY - 14], [hx + 70, CY - 8], [hx + 52, CY + 24], [hx + 10, CY + 40], [hx - 30, CY + 34]].map(JR);
  // 입 속 (어둠 · 붉은 잇몸)
  if (jw > 0.1) S.add(Pl([[hx - 30, CY + 4], [hx + 50, CY - 8], JR([hx + 62, CY - 12]), JR([hx + 20, CY + 12]), JR([hx - 30, CY + 16])]), GUM, { h: 3 });
  S.add(Pl(jaw), SKIN, { lift: 1, h: 14 });
  S.add(Pl([JR([hx - 26, CY + 28]), JR([hx + 10, CY + 34]), JR([hx + 48, CY + 20]), JR([hx + 40, CY + 30]), JR([hx + 6, CY + 40])]), BELLY, { blend: 3, h: 3 });
  // 아래 이빨 (턱 끝을 따라 위로 · 안으로 휨)
  for (let i = 0; i < 7; i++) {
    const u = i / 6, b0 = JR([lerp(hx - 20, hx + 62, u), lerp(CY + 8, CY - 10, u * u)]), L0 = 10 + Math.sin(u * Math.PI) * 9;
    S.add(capF(T(...b0), T(...JR([lerp(hx - 20, hx + 62, u) - 4, lerp(CY + 8, CY - 10, u * u) - L0])), 1.8, 0.4), TOOTH, { lift: 4, h: 1.5 });
  }
  // 위 이빨 (아래로 · 길이 들쭉날쭉)
  for (let i = 0; i < 8; i++) { const x = hx - 18 + i * 10, y = CY + 2 - i * 1.6, L0 = 8 + ((i * 7) % 5) * 2; S.add(C([x, y], [x + 3, y + L0], 1.6, 0.4), TOOTH, { lift: 5, h: 1.2 }); }
  // 눈 (작고 흐림)
  S.add(E(hx + 18, CY - 26, 6, 5), SKIN, { lift: 3, h: 3 });
  const [ex, ey] = T(hx + 20, CY - 26);
  if (!p.shut) S.decal(ex, ey, p.rage ? 0xb0dcec : 0x4a6070), S.decal(ex + 1, ey, 0x0a1218), S.decal(ex - 1, ey - 1, 0x7ab8d0);
  // ── 낚싯대 · 등불 ──
  const rd = p.rod ?? 0, r0 = [hx + 6, CY - 42], r1 = [hx + 30 + rd * 6, CY - 82], r2 = [hx + 62 + rd * 14, CY - 70 + rd * 6];
  S.add(U(C(r0, r1, 3, 2.2), C(r1, r2, 2.2, 1.4)), STALK, { lift: 2, h: 2 });
  const lu = p.lure ?? 1, LM = p.ember ? LURE[1] : LURE[0];
  if (lu > 0.05) {
    S.add(E(r2[0] + 2, r2[1] + 10, 7 + lu * 2, 9 + lu * 2), LM, { lift: 4, h: 6 });
    S.decal(...T(r2[0] + 1, r2[1] + 8), 0xffffff);
  } else S.add(E(r2[0] + 2, r2[1] + 10, 5, 6), SKINF, { lift: 4, h: 4 });
  // ── 가까운 팔 지느러미 ──
  S.add(Pl([[CX + 6, CY + 22], [CX - 14 + fn * 10, CY + 54 - fn * 6], [CX + 12 + fn * 10, CY + 62 - fn * 6], [CX + 24, CY + 28]]), FIN, { lift: 4, h: 3, prof: "flat" });
  for (let k = 0; k < 3; k++) S.carve(C([CX + 10 + k * 4, CY + 26], [CX - 8 + k * 10 + fn * 10, CY + 56 - fn * 6], 0.6, 0.5), 0.8);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const T2 = Math.PI * 2, L = lerp;
export const MAW_ANIMS = {
  idle: [8, 7], swim: [8, 10],
  gulpW: [5, 8, !1], gulp: [4, 12, !1], inhale: [4, 10],
  darkW: [5, 9, !1], bite: [4, 14, !1],
  tailW: [4, 9, !1], tail: [4, 14, !1],
  snuff: [6, 8],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function mawPose(nm, f, n, ember = 0) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), g = { ember };
  if (nm === "idle") return { ...g, bob: s * 2, fin: s, tail: Math.sin(ph + 1) * 0.6, rod: s * 0.5, jaw: 0.15 + Math.max(0, s) * 0.05 };
  if (nm === "swim") return { ...g, bob: s * 1.5, fin: s * 1.4, tail: Math.sin(ph + 1), rod: -0.6 + s * 0.3, rot: 0.06, jaw: 0.1 };
  // 삼키기: 입을 활짝 벌림 → 빨아들임 → 콱 다묾(볼 부풂)
  if (nm === "gulpW") return { ...g, jaw: t, rot: -0.12 * t, rod: -t, rage: 1, fin: -t };
  if (nm === "inhale") return { ...g, jaw: 1, rot: -0.1, gulp: 0.3 + s * 0.1, rod: -1, rage: 1, fin: s, tail: s };
  if (nm === "gulp") return { ...g, jaw: [0.6, 0, 0, 0.1][f], gulp: [0.4, 1, 0.8, 0.4][f], rot: [0, 0.1, 0.06, 0][f], rage: 1, rod: 0.4 };
  // 빛 꺼짐 뒤 물기: 등불이 깜빡이다 꺼짐 → 어둠에서 튀어나와 묾
  if (nm === "darkW") return { ...g, lure: f % 2 ? 0.1 : 1 - t, jaw: 0.3 * t, rot: -0.05, fin: -t };
  if (nm === "bite") return { ...g, lure: 0, jaw: [1, 0.2, 0, 0.1][f], rot: [-0.1, 0.12, 0.1, 0][f], rage: 1, tail: [0.8, -0.6, -0.4, 0][f] };
  if (nm === "tailW") return { ...g, tail: L(0, 1, t), rot: 0.08 * t, fin: t };
  if (nm === "tail") return { ...g, tail: [1, -0.4, -1, -0.6][f], rot: [0.1, -0.06, -0.1, -0.04][f], fin: -1 };
  // 불 삼키기: 대롱처럼 입을 오므려 불꽃을 빪 (삼킨 불이 등불을 주황으로)
  if (nm === "snuff") return { ...g, jaw: 0.35 + s * 0.05, gulp: 0.3 + t * 0.4, rod: s * 0.3, ember: t > 0.5 ? 1 : ember, fin: s };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...g, jaw: k, rot: -0.15 * k, rod: -k, rage: f > 2, fin: -k, tail: k }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...g, hurt: f === 0, rot: 0.3 * k, jaw: 0.5, shut: f > 1, lure: 0.3, fin: 1, tail: -0.5 }; }
  if (nm === "hurt") return { ...g, hurt: f === 0, rot: -0.1, jaw: 0.5, fin: 1, tail: 0.6 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, shut: f > 8, rot: L(-0.1, 0.9, k), jaw: f < 8 ? 0.9 : 0.6, lure: Math.max(0, 1 - k * 1.3), fin: -k, tail: -k }; }
  return g;
}
export const pxMaw = {
  fw: Math.round(DW * WK), fh: Math.round(DH * WK), w: 110, h: 70, flying: 1,
  anims: MAW_ANIMS,
  px: (nm, f, n) => mawFrame(mawPose(nm, f, n)),
};

// 화로 (꺼짐 · 켜짐은 방에서 불꽃을 덧그림): 녹슨 쇠 화로 · 다리 셋
const IRON = mat([0x0a0806, 0x1a1410, 0x2a221a, 0x3a3024, 0x4c3e2e, 0x5e4e3a, 0x726048], { tex: "metal", amp: 0.7, spec: 0.5 });
const COAL = mat([0x050404, 0x0e0a08, 0x18120e, 0x221a14, 0x2c221a, 0x362a20, 0x403226], { tex: "stone", amp: 0.8 });
export function brazierFrame(p = {}) {
  const S = sculpt(48, 64, { k: 1, ax: 24 }), sh = p.shake ?? 0;
  for (const [a, b] of [[[16, 40], [8, 63]], [[32, 40], [40, 63]], [[24, 42], [24, 63]]]) S.add(capF(a, b, 2.2, 1.6), IRON, { h: 2 });
  S.add(polyF([[8 + sh, 28], [40 + sh, 28], [34 + sh, 44], [14 + sh, 44]]), IRON, { lift: 2, h: 6 });
  S.add(ellR(24 + sh, 28, 16, 3.4), IRON, { lift: 4, h: 2 });
  S.add(ellR(24 + sh, 27, 13, 2.6), COAL, { lift: 6, h: 2 });
  S.carve(capF([12 + sh, 34], [36 + sh, 34], 0.7, 0.7), 1);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}
export const pxBrazier = {
  fw: 48, fh: 64, w: 30, h: 36,
  anims: { idle: [4, 3], hurt: [2, 10, !1], die: [4, 10, !1] },
  px(nm, f) {
    if (nm === "hurt") return brazierFrame({ hurt: f === 0, shake: f ? 1 : -1 });
    if (nm === "die") return brazierFrame({ hurt: f === 0 });
    return brazierFrame({});
  },
};
