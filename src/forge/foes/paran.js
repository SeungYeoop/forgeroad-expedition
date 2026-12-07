// ④ 웹크로프트 보스: 거미 여왕 아란 — 동굴 거미 (다리 폭 ≈200px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발끝 = 그림 맨 아래 줄 (천장에 매달릴 땐 그림을 뒤집어 씀)
//   구조: 큰 배(뒤) — 검붉은 바탕에 뼈빛 해골 무늬 · 털 · 실젖
//         머리가슴(앞) — 반들한 등딱지 · 눈 여덟(앞 둘이 큼, 붉은빛) · 독니 둘(엄니처럼 굽음) · 더듬이다리 둘
//         다리 여덟: 몸에서 위로 솟았다가(무릎) 아래로 꺾여 땅을 짚음 — 마디마다 띠 · 가시털
import { sculpt, mat, ellR, capF, polyF, U, ik } from "./px3.js";
import { flash } from "./pgm2.js";

const SHELL = mat([0x060406, 0x120a0e, 0x1e1018, 0x2c1622, 0x3c1e2e, 0x52283c, 0x7a4058], { tex: "metal", amp: 0.5, spec: 0.8 });
const SHELLF = mat([0x040304, 0x0a060a, 0x120a10, 0x1a0e16, 0x24141e, 0x301a28, 0x402232], { tex: "metal", amp: 0.4, spec: 0.5 });
const HAIRY = mat([0x080506, 0x160c10, 0x24141a, 0x341c24, 0x46262e, 0x5a3038, 0x6e3c44], { tex: "fur", amp: 0.9, dir: 1.2 });
const BONE = mat([0x2a2418, 0x4a4230, 0x6a604a, 0x8a8066, 0xa89e82, 0xc4ba9e, 0xe0d8bc]);
const FANG = mat([0x0a0606, 0x1e1212, 0x341e1e, 0x4c2c2a, 0x6a3e3a, 0x8a524c, 0xb07068], { spec: 0.9 });
const BAND = mat([0x0a0606, 0x1c1010, 0x2e1a18, 0x422622, 0x58342c, 0x6e4438, 0x885648], { tex: "fur", amp: 0.6 });
const EYE = mat([0x200000, 0x400404, 0x6a0a0a, 0x941414, 0xbc2020, 0xe03a30, 0xff7a60], { spec: 1 });

export const AK = 0.8;
const DW = 280, DH = 170, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · rot · piv · crouch · legs [8개: 발 x 이동, 들림] (앞 → 뒤, 짝수 = 먼 쪽) · raise 앞다리 두 쌍 들기(0~1)
//    fang 독니 벌림 · abd 배 들기(-1 내림 ~ 1 듦, 실 쏘기) · pal 더듬이다리 · rage · hurt · shut
export function aranFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? AK, ax: 140 });
  const cr = p.crouch ?? 0, b = (p.bob ?? 0) + cr * 22;
  const R0 = rotp(p.piv ?? [140, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const lg = p.legs ?? [], rs = p.raise ?? 0;
  // 다리 하나: 몸 뿌리 → 무릎(높이 솟음) → 발목 → 발끝 (먼 다리는 어둡게)
  const LEGS = [[168, 92, 100, 1], [164, 94, 84, 0], [152, 96, 46, 1], [148, 98, 30, 0], [134, 98, -30, 1], [130, 98, -46, 0], [120, 96, -88, 1], [116, 94, -104, 0]];
  const leg = (i) => {
    const [sx, sy, reach, far] = LEGS[i], [dx, lift] = lg[i] ?? [0, 0];
    const root = T(sx, sy), up = i < 4 ? rs * (i < 2 ? 1 : 0.6) : 0;
    const tip = up > 0.05 ? [root[0] + reach * 0.9 + dx + 20 * up, root[1] - 24 - 28 * up] : [root[0] + reach + dx, G - 2 - lift];
    const knee = [root[0] + reach * 0.5, Math.min(root[1], tip[1]) - 30 - Math.abs(reach) * 0.22 - up * 10];
    const ank = [tip[0] - Math.sign(reach || 1) * 4, tip[1] - (up > 0.05 ? -6 : 18)];
    const m = far ? SHELLF : SHELL;
    S.add(U(capF(root, knee, 5.5, 4.4), capF(knee, ank, 4.4, 3), capF(ank, tip, 3, 1.2)), m, { h: far ? 4 : 5, lv: far ? -0.05 : 0 });
    if (!far) {
      S.add(ellR(knee[0], knee[1], 5, 4.6), BAND, { lift: 1, h: 2 }); // 무릎 마디
      for (let k = 1; k < 4; k++) { const t = k / 4, q = [knee[0] + (ank[0] - knee[0]) * t, knee[1] + (ank[1] - knee[1]) * t]; S.add(capF(q, [q[0] + (reach > 0 ? 3 : -3), q[1] - 3], 0.7, 0.3), HAIRY, { lift: 1, h: 0.6 }); }
      S.add(capF([(knee[0] + ank[0]) / 2 - 1, (knee[1] + ank[1]) / 2], [(knee[0] + ank[0]) / 2 + 1, (knee[1] + ank[1]) / 2], 3.6, 3.6), BAND, { lift: 1, h: 1.2 });
    }
  };
  for (const i of [0, 2, 4, 6]) leg(i);

  // ── 배 (뒤): 해골 무늬 · 털 · 실젖 ──
  const ab = p.abd ?? 0, AB = [84, 78 - ab * 12];
  const abdomen = E(AB[0], AB[1], 44, 34, 0.18 - ab * 0.2);
  S.add(abdomen, HAIRY, { h: 26, prof: "round" });
  S.add(E(AB[0] + 6, AB[1] - 10, 30, 20, 0.2), HAIRY, { blend: 6, h: 5 });
  // 해골 무늬 (뼈빛 반점 · 눈 구멍 둘)
  const sk = (x, y) => T(AB[0] + x, AB[1] + y);
  S.paint((x, y) => { const q = sk(4, -8); return abdomen(x, y) && Math.hypot((x - q[0]) / 16, (y - q[1]) / 13) < 1; }, BONE);
  for (const dx of [-6, 8]) S.carve(ellR(...sk(dx, -10), 4, 4.6), 2.4);
  S.carve(polyF([sk(0, -1), sk(4, -1), sk(2, 3)]), 1.6);
  for (let k = 0; k < 4; k++) S.carve(capF(sk(-6 + k * 4, 4), sk(-6 + k * 4, 7), 0.8, 0.6), 1.2);
  for (let k = 0; k < 5; k++) S.paint((x, y) => { const q = sk(-30 + k * 3, 14 + k * 4); return abdomen(x, y) && Math.hypot(x - q[0], y - q[1]) < 3; }, BONE);
  S.add(E(AB[0] - 44, AB[1] + 18 - ab * 8, 5, 4, 0.6), SHELL, { lift: 2, h: 3 }); // 실젖
  // 허리 (가는 자루)
  S.add(C([126, 92], [138, 92], 7, 6), SHELL, { h: 6 });

  // ── 머리가슴 (앞) · 등딱지 ──
  const ceph = U(E(158, 88, 30, 22, -0.08), E(184, 92, 16, 14, -0.1));
  S.add(ceph, SHELL, { h: 16, prof: "round" });
  S.carve(C([150, 74], [170, 78], 1, 0.8), 0.7), S.carve(C([160, 86], [178, 80], 0.8, 0.6), 0.5);
  // 눈 여덟: 앞 둘 크게 · 나머지 작게 (붉은 빛)
  const eyes = [[190, 82, 3.2], [184, 80, 3], [178, 78, 1.8], [174, 77, 1.6], [192, 88, 1.6], [186, 86, 1.6], [196, 84, 1.4], [170, 78, 1.4]];
  for (const [x, y, r] of eyes) {
    const q = T(x, y);
    if (p.shut) S.add(ellR(q[0], q[1], r, r * 0.35), SHELL, { lift: 3, h: 0.6 });
    else (S.add(ellR(q[0], q[1], r, r), EYE, { lift: 3, h: r * 0.6 }), S.decal(q[0] - 0.6, q[1] - 0.6, p.rage ? 0xfff0e0 : 0xff9a80));
  }
  // 더듬이다리 둘
  const pl = p.pal ?? 0;
  for (const far of [!0, !1]) { const r0 = T(196, 96), m = far ? SHELLF : SHELL; S.add(U(capF(r0, T(210, 88 - pl * 10), 3.4, 2.6), capF(T(210, 88 - pl * 10), T(216 + pl * 4, 102 - pl * 6), 2.6, 2)), m, { lift: far ? 1 : 4, h: 2.4 }); }
  // 독니 둘 (굽은 엄니 · 벌리면 양쪽으로)
  const fg = p.fang ?? 0;
  for (const s2 of [-1, 1]) {
    const base = T(198, 100 + s2 * 2), mid = [base[0] + 6 + fg * 4, base[1] + 6 + s2 * fg * 4], tip = [mid[0] - 2 - fg * 2, mid[1] + 8 + s2 * fg * 2];
    S.add(U(capF(base, mid, 3.4, 2.4), capF(mid, tip, 2.4, 0.6)), s2 < 0 ? FANG : mat(FANG.ramp.map((c, i) => FANG.ramp[Math.max(0, i - 1)])), { lift: s2 < 0 ? 5 : 2, h: 2 });
  }
  if (fg > 0.5 && !p.hurt) { const q = T(206, 118); S.decal(q[0], q[1], 0x9ae070).decal(q[0], q[1] + 1, 0x6ab040); }
  for (const i of [1, 3, 5, 7]) leg(i);
  const out = S.render({ debug: p.debug, rim: !0 });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const LL = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
// 여덟 다리 걸음: 엇갈린 두 묶음 (0,3,4,7) · (1,2,5,6)
const gait = (s, c, amp, lift) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const g = [0, 3, 4, 7].includes(i) ? 1 : -1; return [amp * s * g, lift * Math.max(0, c * g)]; });
export const ARAN_ANIMS = {
  idle: [8, 6], move: [8, 12],
  stabW: [4, 9, !1], stab: [4, 14, !1],
  webW: [5, 9, !1], web: [4, 12, !1],
  hang: [6, 6], drop: [3, 10, !1], land: [4, 12, !1],
  eggW: [5, 8, !1], egg: [4, 10, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function aranPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  if (nm === "idle") return { bob: s * 0.6, pal: 0.3 + s * 0.2, abd: s * 0.05, legs: gait(0, 0, 0, 0) };
  if (nm === "move") return { bob: -Math.abs(s) * 1.4, legs: gait(s, c, 10, 6), pal: s * 0.3, abd: c * 0.06 };
  // 다리 찌르기: 앞다리 두 쌍을 높이 들고(독니 벌림) → 앞 땅을 내리찍음
  if (nm === "stabW") return { raise: t, rot: -0.12 * t, piv: [100, G], fang: t, rage: 1, crouch: -0.1 * t, pal: 0.8 };
  if (nm === "stab") return { raise: [1, 0.3, 0, 0][f], rot: [-0.12, 0.08, 0.12, 0.06][f], piv: [100, G], fang: [1, 1, 0.6, 0.3][f], rage: 1, legs: [[40, 0], [40, 0], [26, 0], [26, 0], 0, 0, 0, 0].map((v) => v || [0, 0]) };
  // 실 쏘기: 배를 들어 실젖을 앞으로 → 실 뭉치 발사
  if (nm === "webW") return { abd: LL(0, 1, t), rot: 0.1 * t, piv: [180, G], crouch: 0.3 * t, pal: 0.5 };
  if (nm === "web") return { abd: [1, 0.8, 0.5, 0.2][f], rot: [0.12, 0.08, 0.04, 0][f], piv: [180, G], crouch: [0.3, 0.2, 0.1, 0][f] };
  // 천장 매달림 (뒤집어 그림 — 다리를 오므림)
  if (nm === "hang") return { legs: gait(s * 0.3, 0, 4, 0).map(([x], i) => [x - (i < 4 ? 20 : -20), 0]), pal: 0.5 + s * 0.2, abd: 0.1, fang: 0.2 };
  if (nm === "drop") return { legs: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i < 4 ? -22 : 22, 0]), fang: 1, rage: 1, crouch: 0.3 };
  if (nm === "land") return { crouch: [1, 0.7, 0.3, 0][f], fang: [1, 0.6, 0.3, 0.1][f], legs: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [(i < 4 ? 12 : -12) * (1 - t), 0]) };
  // 알 낳기: 배를 땅에 내리고 떨림
  if (nm === "eggW") return { abd: LL(0, -1, t), rot: -0.08 * t, piv: [180, G], crouch: 0.4 * t, bob: (f % 2) * 0.6 };
  if (nm === "egg") return { abd: -1, rot: -0.08, piv: [180, G], crouch: 0.4, bob: [0, 1, 0, -0.5][f] };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { raise: k, fang: k, rage: f > 2, rot: -0.1 * k, piv: [100, G], pal: k }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, crouch: 1.2 * k, shut: f > 1, rot: 0.06 * k, legs: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [(i < 4 ? 14 : -14) * k, 0]) }; }
  if (nm === "hurt") return { hurt: f === 0, rot: -0.06, piv: [100, G], fang: 0.6, bob: -0.6 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, shut: f > 8, crouch: 1.5 * k, rot: LL(0, 0.1, k), raise: f > 2 && f < 8 ? 0.4 : 0, legs: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [(i < 4 ? -16 : 16) * k, 0]), abd: -0.6 * k }; }
  return {};
}
export const pxAran = {
  fw: Math.round(DW * AK), fh: Math.round(DH * AK), w: 130, h: 70,
  anims: ARAN_ANIMS,
  px: (nm, f, n) => aranFrame(aranPose(nm, f, n)),
};

// 실 매듭: 아란이 천장에 매달릴 때 늘어뜨리는 굵은 실타래 (끊으면 아란이 떨어짐)
//   위아래로 뻗은 실 가닥 · 칭칭 감긴 고치 뭉치 · 말라붙은 먹이 껍질 조각
const SILK = mat([0x3a3a36, 0x5a5a54, 0x7a7a72, 0x9a9a90, 0xb8b8ae, 0xd4d4ca, 0xeeeee4], { tex: "fur", amp: 0.5, dir: 1.57 });
const HUSK = mat([0x140c08, 0x24160e, 0x362214, 0x4a301c, 0x5e4026, 0x745232, 0x8a6440]);
export function silkFrame(p = {}) {
  const S = sculpt(48, 72, { k: 1, ax: 24 }), cut = p.cut ?? 0, sh = p.shake ?? 0, c = [24 + sh, 38];
  // 위아래 실 가닥 (끊기면 짧아짐)
  for (const dx of [-2, 0, 2]) S.add(capF([24 + dx * 0.5, 0], [c[0] + dx, c[1] - 8], 1.1, 1.1), SILK, { h: 1 });
  cut < 1 && S.add(capF([c[0], c[1] + 10], [24 + sh * 0.5, 72 - cut * 30], 1, 0.8), SILK, { h: 1 });
  // 고치 뭉치: 길쭉한 몸 + 감긴 띠
  S.add(ellR(c[0], c[1], 10 - cut * 2, 14 - cut * 3, sh * 0.03), SILK, { lift: 2, h: 7 });
  for (let k = -2; k <= 2; k++) S.add(ellR(c[0], c[1] + k * 5, 10.5 - Math.abs(k) * 1.6 - cut * 2, 1.4, 0.18 * (k % 2 ? 1 : -1)), SILK, { lift: 8, h: 1 });
  // 먹이 껍질이 비어져 나옴
  S.add(ellR(c[0] + 5, c[1] - 4, 3, 2.2, 0.5), HUSK, { lift: 9, h: 2 });
  S.add(capF([c[0] - 6, c[1] + 6], [c[0] - 10, c[1] + 10], 1.2, 0.8), HUSK, { lift: 9, h: 1 });
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}
export const pxSilk = {
  fw: 48, fh: 72, w: 26, h: 34,
  anims: { idle: [6, 5], hurt: [2, 10, !1], die: [6, 10, !1] },
  px(nm, f, n) {
    if (nm === "hurt") return silkFrame({ hurt: f === 0, shake: f ? 1.5 : -1.5 });
    if (nm === "die") return silkFrame({ cut: Math.min(1, f / 3), hurt: f === 0, shake: (f % 2) * 2 - 1 });
    return silkFrame({ shake: Math.sin((f / n) * Math.PI * 2) * 0.8 });
  },
};
