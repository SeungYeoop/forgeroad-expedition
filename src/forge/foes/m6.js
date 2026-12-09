// 7지역 「유리 사막」 3D 모델 — 화로가 떨어질 때의 열기로 모래가 유리가 된 사막. 신기루가 사람을 홀린다.
// 색: 햇빛 모래 금색 · 유리 청록 · 붉은 사암 · 바랜 뼈 · 짙은 남색 그늘
import { mat, rough, cloth, EYE, PI, TAU, add, rot2, noise3 } from "./rig.js";

const SAND = mat(0xd8b070, { tex: rough(0.5, 0.6), rim: 0.6, rimCol: 0xfff0c0 });
const SANDD = mat(0x9a7448, { tex: rough(0.5, 0.7) });
const SANDS = mat(0xe8c888, { tex: (u, v, w, s) => Math.sin(u * 0.8 + v * 0.3 + s) * 0.4 + (noise3(u * 0.6, v * 0.6, w * 0.6) - 0.5) * 0.5, rim: 0.6, rimCol: 0xfff4d0 });
const GLASS = mat(0x6ad8d0, { spec: 1, shin: 80, hi: 0xffffff, rim: 0.9, rimCol: 0xe0fff8, tex: (u, v, w) => (noise3(u * 0.3, v * 0.3, w * 0.3) - 0.5) * 0.6 });
const GLASSD = mat(0x2a8a94, { spec: 0.9, shin: 70, rim: 0.7, rimCol: 0xc0fff4 });
const GLOWT = EYE(0x8afff0), GLOWG = EYE(0xffd860), GLOWR = EYE(0xff6a4a), EYEW = EYE(0xffffff);
const CHITIN = mat(0x8a4a2a, { spec: 0.6, shin: 50, tex: (u, v) => (Math.floor(u * 0.5) % 2 ? 0.25 : -0.15), rim: 0.6, rimCol: 0xffc890 });
const CHITIND = mat(0x5a2a1a, { spec: 0.5, shin: 40 });
const WRAP = mat(0xc8a878, { tex: cloth(0.9), rim: 0.5, rimCol: 0xfff0c8 });
const WRAPR = mat(0x8a3a2a, { tex: cloth(0.8), rim: 0.5, rimCol: 0xffb080 });
const WRAPB = mat(0x3a4a6a, { tex: cloth(0.8) });
const SKIN = mat(0x8a5a3a, { tex: rough(0.5, 0.4) });
const BLADE = mat(0xd0d8e0, { spec: 0.7, shin: 60, hi: 0xffffff });
const GOLD = mat(0xd8a840, { spec: 0.8, shin: 50, rim: 0.5, rimCol: 0xfff0a0 });
const BAND = mat(0xd8ccb0, { tex: (u, v, w) => (Math.floor(v * 0.9 + u * 0.25) % 2 ? 0.3 : -0.25) + (noise3(u * 0.5, v * 0.5, w * 0.5) - 0.5) * 0.4, rim: 0.4, rimCol: 0xfff0d0 });
const BANDD = mat(0x8a7a5a, { tex: (u, v) => (Math.floor(v * 0.9) % 2 ? 0.3 : -0.25) });
const DARK = mat(0x1a1218);
const WOOD = mat(0x6a4a2a, { tex: (u, v) => Math.sin(u * 2 + v * 0.3) * 0.5 });
const ROBE = mat(0x4a3a8a, { tex: cloth(0.7), rim: 0.6, rimCol: 0xb0a0ff });
const ROBED = mat(0x2a2050, { tex: cloth(0.7) });
const STONE = mat(0xb06a4a, { tex: (u, v) => (Math.floor(v * 0.35) % 2 ? 0.2 : -0.15) + (noise3(u * 0.4, v * 0.4, 0) - 0.5) * 0.5, rim: 0.5, rimCol: 0xffd0a0 });
const WHALE = mat(0x6a5a5a, { tex: (u, v, w, s) => (noise3(u * 0.2, v * 0.2, w * 0.2 + s) - 0.5) * 0.7 + Math.sin(v * 0.4) * 0.15, spec: 0.3, shin: 30, rim: 0.6, rimCol: 0xffe0b0 });
const WHALEB = mat(0xd8c0a0, { tex: (u, v) => (Math.floor(v * 0.5) % 2 ? 0.25 : -0.2) });
const BALEEN = mat(0x3a2a22, { tex: (u) => (Math.floor(u * 1.5) % 2 ? 0.4 : -0.4) });
const GUM = mat(0x8a3a3a);

function shard(M, base, ang, len, w, m = GLASS) {
  const tip = add(base, [Math.cos(ang) * len, Math.sin(ang) * len, 0]);
  M.cap(base, tip, w, 0.3, m);
  return tip;
}
// 모래 둔덕 (몸을 반쯤 묻는다)
function dune(M, cx, G, w, h, k = 0, z = 0) {
  // 낮고 매끈한 모래 둔덕: 가운데가 높고 가장자리로 갈수록 낮다
  const RIP = mat(0xdcb878, { tex: (u, v, w2) => Math.sin(u * 0.35 + v * 0.15 + k) * 0.3 + (noise3(u * 0.4, v * 0.4, w2 * 0.4) - 0.5) * 0.3, rim: 0.5, rimCol: 0xfff0c8 });
  for (let i = 0; i <= 8; i++) {
    const f = 1 - Math.abs(i - 4) / 5;
    M.ell([cx - w + (i * w) / 4, G - h * 0.15 * f, z], [w * 0.34, h * 0.6 * f + 1.5, w * 0.4], RIP, 0);
  }
}









// ════ 보스 「모래 고래 사하르」 ════ (모래 바다를 헤엄치는 고래: 등에 유리 결정 숲, 수염판 입)
export const sahar = {
  boss: !0, fw: 240, fh: 150, w: 90, h: 60,
  anims: { idle: [4, 5], move: [6, 7], stagger: [1, 1], submerge: [3, 10, !1], fin: [4, 10], emerge: [3, 12, !1], pounce: [2, 10], inhale: [2, 10], exhale: [2, 12], roar: [1, 1], shard: [1, 1] },
  model(M, nm, k, n) {
    const G = 147, cx = 116;
    const ph = (k / Math.max(1, n)) * TAU;
    if (nm === "fin") {
      // 모래 속을 헤엄친다: 등 결정과 지느러미만 모래 위로
      dune(M, cx, G, 70, 7, ph);
      for (let i = 0; i < 6; i++) shard(M, [cx - 40 + i * 14, G - 6 - Math.max(0, Math.sin(ph + i)) * 4, (i % 2) * 4 - 2], -PI / 2 - 0.3 + (i % 3) * 0.2, 14 + (i % 2) * 8, 4, i % 2 ? GLASSD : GLASS);
      M.cap([cx + 30, G - 6, 0], [cx + 16, G - 30, 0], 6, 1, WHALE);
      return;
    }
    let rise = 1, tilt = 0, jaw = 0.05, puff = 0, flukeA = 0.3, air = 0;
    if (nm === "idle") ((tilt = Math.sin(ph) * 0.03), (flukeA = 0.3 + Math.sin(ph) * 0.15));
    if (nm === "move") ((tilt = Math.sin(ph) * 0.06), (flukeA = 0.3 + Math.sin(ph) * 0.4));
    if (nm === "submerge") ((rise = 1 - (k + 1) / 3), (tilt = 0.25 * ((k + 1) / 3)));
    if (nm === "emerge") ((rise = [0.4, 1.1, 1][k]), (tilt = [-0.4, -0.3, -0.1][k]), (jaw = [0.3, 1, 0.5][k]));
    if (nm === "pounce") ((air = [40, 20][k]), (tilt = [-0.35, 0.3][k]), (jaw = [1, 0.8][k]), (flukeA = [0.9, -0.3][k]));
    if (nm === "inhale") ((jaw = 1), (tilt = -0.12), (puff = (k + 1) / 2));
    if (nm === "exhale") ((jaw = 0.8), (tilt = 0.05), (puff = 0.5 - k * 0.3));
    if (nm === "roar") ((jaw = 1), (tilt = -0.25));
    if (nm === "shard") ((tilt = 0.08), (jaw = 0.3), (flukeA = 0.8));
    if (nm === "stagger") ((tilt = 0.2), (jaw = 0.5), (rise = 0.85));
    const body = [cx - 6, G - 16 - rise * 18 - air + (1 - rise) * 34, 0];
    const F = (d) => add(body, rot2(d, tilt));
    // 꼬리 줄기 + 꼬리지느러미
    let tp = F([-40, 4, 0]);
    for (let i = 0; i < 4; i++) {
      const q = add(tp, rot2([-12, -2 - flukeA * 3 * i], tilt));
      M.cap(tp, q, 22 - i * 4.5, 18 - i * 4.5, WHALE);
      tp = q;
    }
    const fl = rot2([0, -1], tilt - flukeA);
    // 꼬리지느러미: 납작한 두 갈래 (옆에서 보면 얇다)
    M.ell(add(tp, [-8, -2 - flukeA * 6, -8]), [12, 3, 10], WHALE, 0.4 - flukeA * 0.8);
    M.ell(add(tp, [-8, -2 - flukeA * 6, 8]), [12, 3, 10], WHALE, 0.4 - flukeA * 0.8);
    // 먼 가슴지느러미
    M.ell(F([10, 20, -24]), [14, 5, 6], mat(0x4a3e3e), 0.5);
    // 몸: 긴 유선형, 배는 줄무늬
    M.ell(body, [52, 26, 26], WHALE, tilt);
    M.ell(F([10, 16, 8]), [44, 10, 18], WHALEB, tilt);
    // 등의 유리 결정 숲
    for (let i = 0; i < 8; i++) {
      const p = F([-34 + i * 9, -22 + Math.abs(i - 3.5) * 1.2, -6 + (i % 3) * 6]);
      shard(M, p, -PI / 2 - 0.4 + (i % 3) * 0.3 + tilt, 18 + (i % 2) * 12 - Math.abs(i - 4) * 1.5, 5 + (i % 2), i % 2 ? GLASSD : GLASS);
    }
    shard(M, F([-6, -24, 2]), -PI / 2 - 0.1 + tilt, 36, 8, GLASS);
    // 머리: 뭉툭한 이마 + 아래로 벌어지는 큰 입 (수염판)
    const hd = F([38, -2, 0]);
    M.ell(hd, [22 + puff * 4, 22 + puff * 6, 24 + puff * 4], WHALE, tilt);
    const ja = tilt + jaw * 0.5;
    const jawP = add(hd, rot2([4, 14, 0], ja));
    M.ell(jawP, [24, 7, 22], WHALEB, ja);
    if (jaw > 0.3) {
      M.ell(add(hd, rot2([8, 10, 4], (tilt + ja) / 2)), [17, jaw * 7, 18], mat(0x3a1a1c), (tilt + ja) / 2);
      for (let i = 0; i < 7; i++) M.cap(add(hd, rot2([0 + i * 3.2, 6, 14], tilt)), add(hd, rot2([0 + i * 3.2, 6 + jaw * 7, 14], tilt)), 0.9, 0.9, BALEEN);
    }
    // 눈 (작고 오래된 눈, 유리처럼 빛남)
    M.ell(add(hd, rot2([8, 2, 20], tilt)), [3, 2, 1.6], mat(0x3a2e2e), tilt);
    M.sphere(add(hd, rot2([8.6, 2, 21.4], tilt)), 1.6, GLOWT);
    // 이마의 따개비 같은 유리 혹
    for (let i = 0; i < 3; i++) M.sphere(add(hd, rot2([-2 + i * 6, -18 + i * 2, 10 - i * 3], tilt)), 2.4, GLASS);
    // 가까운 가슴지느러미
    M.ell(F([14, 22, 26]), [16, 5.5, 6], WHALE, 0.6 + Math.sin(ph) * 0.15);
    // 몸을 감싸는 모래 (묻힌 정도)
    rise < 1.2 && !air && (dune(M, cx, G, 84, 22 + (1 - rise) * 22, ph, 16), dune(M, cx - 20, G, 70, 16, ph + 2, -14));
    // 숨을 들이켤 때 모래 소용돌이
    puff > 0 && [0, 1, 2, 3, 4].forEach((i) => M.sphere(add(hd, rot2([30 + i * 8, 10 + Math.sin(i + k) * 6, 6], tilt)), 2 + i * 0.6, SANDS));
  },
};
