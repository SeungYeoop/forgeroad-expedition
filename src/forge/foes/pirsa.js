// ④ 보그플로트 보스: 늪구름 뱀 이르사 — 늪 하늘 섬 사이를 꿰고 다니는 긴 뱀 (머리 ≈120px, 몸은 마디로 따라옴)
//   px3 조각 도구로 그림. 오른쪽을 본다. 그림 가운데 = 머리 뒤 목 (날아다니는 몸)
//   머리: 길쭉한 머리뼈 · 눈두덩 아래 가늘게 찢어진 노란 눈 · 콧구멍 · 아래턱(벌리면 독니 둘 · 독 침이 맺힘)
//         뒤통수에서 뻗은 구름 같은 지느러미 갈기(흐늘거림) · 턱 밑 수염 둘
//   몸 마디(irsaSeg): 둥근 몸통 단면 · 등 지느러미 한 가닥 · 배 비늘판 — 크기 셋(목 → 꼬리로 가늘어짐)
//   빛깔: 등 = 늪 안개 같은 잿빛 청록 · 배 = 누런 상아 · 지느러미 = 반투명한 흐린 녹회 · 독 = 탁한 연두
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const SCALE = mat([0x060a08, 0x101a16, 0x1c2a24, 0x2a3c34, 0x3a5046, 0x4c6458, 0x60786c], { tex: "scale", amp: 0.7 });
const SCALED = mat([0x040605, 0x0a100e, 0x121c18, 0x1a2822, 0x24342c, 0x2e4036, 0x3a4c42], { tex: "scale", amp: 0.6 });
const BELLY = mat([0x1a1608, 0x342c12, 0x4e4420, 0x6a5c30, 0x847442, 0x9c8c56, 0xb4a46c], { tex: "stone", amp: 0.3 });
const FIN = mat([0x0c120e, 0x1a241e, 0x2a3830, 0x3a4c42, 0x4e6256, 0x64786c, 0x7c9084], { tex: "fur", amp: 0.6, dir: 0.2 });
const FANG = mat([0x2a2418, 0x4a4232, 0x6a604a, 0x8a8066, 0xb0a688, 0xd0c8aa, 0xece6cc], { spec: 0.6 });
const GUM = mat([0x1a0808, 0x341010, 0x501a18, 0x6c2622, 0x88342c, 0xa44438, 0xc05848]);
const VENOM = mat([0x1a2008, 0x343e10, 0x505c1a, 0x6c7a26, 0x8a9834, 0xa8b448, 0xc8d06a]);

export const IK = 0.82;
const DW = 220, DH = 140, CX = 70, CY = 72;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: rot 머리 기울기(+ 숙임) · jaw 입(0~1) · fin 갈기 흐늘(-1~1) · drip 독 침 · rage · hurt · shut · coil 목을 감아 듦
export function irsaFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? IK, ax: CX + 40 });
  const R0 = rotp([CX, CY], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + (p.bob ?? 0)]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const fn = p.fin ?? 0, jw = p.jaw ?? 0;
  // ── 갈기 지느러미 (뒤통수에서 뒤로 흐늘) ──
  for (let k = 0; k < 6; k++) {
    const r0 = [CX + 42 - k * 6, CY - 18 + k * 3], L0 = 70 - k * 7, a = Math.PI + 0.35 - k * 0.18 + fn * 0.15 * (k % 2 ? -1 : 1);
    const m = [r0[0] + Math.cos(a) * L0 * 0.5, r0[1] + Math.sin(a) * L0 * 0.5 - 6 + fn * 4], e0 = [r0[0] + Math.cos(a) * L0, r0[1] + Math.sin(a) * L0 + fn * 6];
    S.add(U(C(r0, m, 7 - k * 0.6, 4), C(m, e0, 4, 0.8)), k % 2 ? FIN : SCALED, { h: 2, lift: k });
  }
  // ── 목 (그림 왼쪽 끝까지: 몸 마디와 이어짐) ──
  S.add(U(C([CX - 60, CY + 10], [CX - 20, CY + 6], 22, 21), C([CX - 20, CY + 6], [CX + 20, CY - 2], 21, 19), C([CX + 20, CY - 2], [CX + 46, CY - 4], 19, 18)), SCALE, { h: 18 });
  for (let i = 0; i < 6; i++) { const x = CX - 54 + i * 16, y = CY - 10 - (i > 3 ? (i - 3) * 3 : 0), hh = 10 + (i % 2) * 4; S.add(Pl([[x + 6, y + 2], [x - 4 + fn * 3, y - hh], [x - 12 + fn * 4, y - hh + 3], [x - 10, y + 2]]), FIN, { lift: 1, h: 1.5, prof: "flat" }); S.carve(C([x - 2, y], [x - 4 + fn * 3, y - hh + 2], 0.6, 0.5), 0.8); }
  S.add(U(C([CX - 60, CY + 20], [CX + 40, CY + 14], 11, 9)), BELLY, { blend: 4, h: 3 });
  for (let i = 0; i < 8; i++) S.carve(C([CX - 52 + i * 12, CY + 12], [CX - 50 + i * 12, CY + 26], 0.8, 0.8), 1);
  // ── 아래턱 ──
  const hp = [CX + 46, CY]; // 머리 뒤
  const ja = jw * 0.6;
  const JR = (q) => rotp([hp[0] + 6, hp[1] + 8], ja)(q);
  const jaw = [[hp[0] + 2, hp[1] + 6], [hp[0] + 78, hp[1] + 10], [hp[0] + 80, hp[1] + 15], [hp[0] + 40, hp[1] + 22], [hp[0] + 4, hp[1] + 20]].map(JR);
  if (jw > 0.1) S.add(Pl([[hp[0] + 6, hp[1] + 4], [hp[0] + 76, hp[1] + 6], JR([hp[0] + 78, hp[1] + 11]), JR([hp[0] + 6, hp[1] + 12])]), GUM, { h: 4 });
  S.add(Pl(jaw), SCALE, { lift: 1, h: 7 });
  S.add(Pl(jaw.slice(2, 5).map(([x, y]) => [x, y - 3])), BELLY, { blend: 2, h: 2 });
  // 턱 수염 둘
  for (const [dx, L0] of [[20, 26], [34, 20]]) { const q0 = JR([hp[0] + dx, hp[1] + 18]); S.add(C(q0, [q0[0] - 6 - fn * 4, q0[1] + L0], 2, 0.8), FIN, { lift: 2, h: 1.5 }); }
  // ── 머리뼈: 길쭉 · 눈두덩 · 주둥이 ──
  S.add(Pl([[hp[0] - 8, hp[1] - 24], [hp[0] + 22, hp[1] - 30], [hp[0] + 46, hp[1] - 22], [hp[0] + 70, hp[1] - 10], [hp[0] + 84, hp[1] - 2], [hp[0] + 86, hp[1] + 6], [hp[0] + 60, hp[1] + 9], [hp[0] + 2, hp[1] + 10], [hp[0] - 14, hp[1]]]), SCALE, { h: 18 });
  // 눈 위 뿔 돌기 둘
  for (const [dx, L0] of [[26, 16], [14, 12]]) S.add(C([hp[0] + dx, hp[1] - 24], [hp[0] + dx - L0, hp[1] - 30 - L0 * 0.5], 3.4, 1), SCALED, { lift: 3, h: 3 });
  S.add(E(hp[0] + 34, hp[1] - 16, 12, 6, -0.15), SCALE, { blend: 4, h: 4 });
  S.add(E(hp[0] + 6, hp[1] - 8, 18, 14), SCALE, { blend: 6, h: 5 });
  // 머리 비늘 판 (큰 비늘 줄)
  for (let i = 0; i < 4; i++) S.carve(C([hp[0] + 8 + i * 14, hp[1] - 20 + i * 2], [hp[0] + 14 + i * 14, hp[1] - 6], 0.7, 0.7), 1);
  // 윗입 독니 (입을 벌리면 보임) · 이빨 줄
  for (let i = 0; i < 6; i++) { const x = hp[0] + 18 + i * 10; S.add(Pl([[x - 1.5, hp[1] + 8], [x, hp[1] + 12], [x + 1.5, hp[1] + 8]]), FANG, { lift: 3, h: 1 }); }
  if (jw > 0.2) {
    S.add(U(C([hp[0] + 10, hp[1] + 10], [hp[0] + 60, hp[1] + 12 + jw * 6], 2.4, 1.6), C([hp[0] + 60, hp[1] + 12 + jw * 6], [hp[0] + 70, hp[1] + 9 + jw * 6], 1, 0.6), C([hp[0] + 60, hp[1] + 12 + jw * 6], [hp[0] + 70, hp[1] + 16 + jw * 6], 1, 0.6)), GUM, { lift: 2, h: 1.5 });
    S.add(Pl([[hp[0] + 66, hp[1] + 7], [hp[0] + 70, hp[1] + 7], [hp[0] + 66, hp[1] + 24]]), FANG, { lift: 4, h: 2 });
    (p.drip ?? jw) > 0.3 && S.add(E(hp[0] + 66, hp[1] + 28, 2.4, 3.4), VENOM, { lift: 5, h: 2 });
  }
  // 콧구멍 · 눈두덩 · 눈
  S.carve(E(hp[0] + 78, hp[1] - 4, 2.2, 1.4, 0.3), 2);
  S.add(E(hp[0] + 36, hp[1] - 14, 9, 3.6, -0.15), SCALED, { lift: 3, h: 3 });
  const [ex, ey] = T(hp[0] + 37, hp[1] - 9);
  if (!p.shut) {
    S.decal(ex - 2, ey, 0x8a7a10), S.decal(ex - 1, ey, 0xe8d040), S.decal(ex, ey, 0x0a0806), S.decal(ex + 1, ey, p.rage ? 0xfff070 : 0xe8d040), S.decal(ex + 2, ey, 0x8a7a10);
  } else S.decal(ex, ey, 0x1a2822);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const T2 = Math.PI * 2, L = lerp;
export const IRSA_ANIMS = {
  idle: [8, 8], fly: [8, 10],
  pierceW: [5, 9, !1], pierce: [3, 12],
  coilW: [4, 8, !1], coil: [4, 10],
  rainW: [5, 8, !1], rain: [4, 12, !1],
  bite: [4, 14, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function irsaPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph);
  if (nm === "idle") return { fin: s, jaw: 0.05 + Math.max(0, s) * 0.05, bob: s * 1.5 };
  if (nm === "fly") return { fin: s * 1.2, rot: 0.04, bob: s };
  if (nm === "pierceW") return { fin: 1, rot: L(0, -0.25, t), jaw: t * 0.8, rage: 1 };
  if (nm === "pierce") return { fin: -1, rot: 0.1, jaw: 1, rage: 1 };
  if (nm === "coilW") return { fin: s, rot: -0.1, jaw: 0.4 * t, rage: 1 };
  if (nm === "coil") return { fin: s, rot: 0.1 * s, jaw: 0.3, rage: 1 };
  if (nm === "rainW") return { fin: s, rot: L(0, -0.5, t), jaw: t, drip: 1, rage: 1 };
  if (nm === "rain") return { fin: -0.5, rot: -0.5 + t * 0.2, jaw: [1, 0.8, 0.6, 0.3][f], drip: 1 };
  if (nm === "bite") return { rot: [-0.15, 0.1, 0.12, 0.05][f], jaw: [1, 0.1, 0, 0.2][f], fin: -0.6, rage: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { rot: -0.3 * k, jaw: k, fin: k, rage: f > 2, drip: k }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, rot: 0.4 * k, jaw: 0.4, shut: f > 1, fin: -0.8 * k }; }
  if (nm === "hurt") return { hurt: f === 0, rot: -0.15, jaw: 0.6, fin: 0.8 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, shut: f > 8, rot: L(-0.2, 0.7, k), jaw: f < 7 ? 0.9 : 0.4, fin: -k }; }
  return {};
}
export const pxIrsa = {
  fw: Math.round(DW * IK), fh: Math.round(DH * IK), w: 70, h: 50, flying: 1,
  anims: IRSA_ANIMS,
  px: (nm, f, n) => irsaFrame(irsaPose(nm, f, n)),
};
// 몸 마디 (sz 0 큼 · 1 중간 · 2 꼬리 쪽) — 오른쪽(머리 쪽)을 향함 · 가운데가 마디 중심
export function irsaSeg(sz = 0, wob = 0) {
  const r = [21, 16, 11][sz], W = 96, H = 64, S = sculpt(W, H, { k: IK, ax: 48 });
  const c = [48, 38];
  S.add(capF([c[0] - r * 0.9, c[1]], [c[0] + r * 0.9, c[1]], r, r), SCALE, { h: r * 0.9 });
  S.paint((x, y) => y > c[1] + r * 0.45 && capF([c[0] - r * 0.9, c[1]], [c[0] + r * 0.9, c[1]], r, r)(x, y), BELLY);
  for (let i = -2; i <= 2; i++) S.carve(capF([c[0] + i * r * 0.35, c[1] + r * 0.3], [c[0] + i * r * 0.35 + 1, c[1] + r * 0.9], 0.7, 0.7), 1);
  // 등 지느러미 한 가닥
  { const hh = 8 + (2 - sz) * 3; S.add(polyF([[c[0] + r * 0.6, c[1] - r + 4], [c[0] + r * 0.1 + wob * 2, c[1] - r - hh], [c[0] - r * 0.6 + wob * 3, c[1] - r - hh + 3], [c[0] - r * 0.8, c[1] - r + 4]]), FIN, { lift: 1, h: 1.5, prof: "flat" }); for (const u of [-0.3, 0.1, 0.5]) S.carve(capF([c[0] + r * u, c[1] - r + 2], [c[0] + r * u - 3 + wob * 2, c[1] - r - hh + 3], 0.5, 0.4), 0.8); }
  return S.render({ rim: !0 });
}
