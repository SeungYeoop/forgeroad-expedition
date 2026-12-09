// 3지역 「울림 광산」 3D 모델 — 화로의 파편을 캐기 위해 파 들어간 광산. 광부들은 너무 깊이 팠다.
// 색: 바위 회갈색 · 촛불 주황 · 광석 청록/금빛
import { mat, rough, cloth, plates, EYE, PI, TAU, add, rot2, noise3 } from "./rig.js";

// ── 재질 ──
const BONE = mat(0xd8ccb0, { tex: rough(0.6, 0.6), spec: 0.25, shin: 30, rim: 0.5, rimCol: 0xffd8a0 });
const BONED = mat(0xa89a80, { tex: rough(0.6, 0.6) });
const SOCK = mat(0x140c0a);
const CANDLE = EYE(0xffb040), FLAME = EYE(0xfff0a0), EMBR = EYE(0xff7020);
const HAT = mat(0xc8a030, { spec: 0.5, shin: 36, rim: 0.4, tex: (u, v, w, s) => (noise3(u * 0.5 + s, v * 0.5, w) - 0.5) * 0.8 });
const RAGB = mat(0x5a4a3a, { tex: cloth(0.6) });
const RAGR = mat(0x7a3a2a, { tex: cloth(0.6) });
const WOOD = mat(0x7a5634, { tex: (u, v) => Math.sin(u * 2 + v * 0.3) * 0.5 });
const IRON = mat(0x6a6a74, { spec: 0.45, shin: 44, rim: 0.4 });
const IRONR = mat(0x7a5a48, { spec: 0.3, shin: 30, tex: (u, v, w, s) => (noise3(u * 0.6 + s, v * 0.6, w * 0.6) > 0.62 ? -1 : 0.2) });
const ORE = EYE(0x5af0d8), ORED = mat(0x2a8a80, { spec: 0.8, shin: 50, rim: 0.9, rimCol: 0xa0fff0 }), GOLD = EYE(0xffd060);
const GOLDM = mat(0xd8a830, { spec: 0.8, shin: 44 });
const ROCK = mat(0x7a6e62, { tex: (u, v, w, s) => (noise3(u * 0.4 + s, v * 0.4, w * 0.4) - 0.5) * 1.4, rim: 0.45, rimCol: 0xffd8a0 });
const ROCKD = mat(0x564c44, { tex: rough(0.5, 1.2) });
const WORM = mat(0x8a6a5a, { tex: (u) => (Math.floor(u * 0.9) % 2 ? 0.4 : -0.3), rim: 0.5, rimCol: 0xffc8a0 });
const WORMB = mat(0xb08a74, { tex: rough(0.5, 0.6) });
const MAWR = mat(0x6a1a20), TOOTH = mat(0xf0e6d0, { spec: 0.4 });
const BAT = mat(0x4a4058, { tex: rough(0.7, 0.8), rim: 0.6, rimCol: 0xd0a0ff });
const BATW = mat(0x3a3048, { tex: (u, v) => (Math.abs(Math.sin(u * 1.2)) < 0.15 ? -1 : 0.2), rim: 0.6, rimCol: 0xc0a0ff });
const GOB = mat(0x6a9a3a, { tex: rough(0.6, 0.7), rim: 0.5, rimCol: 0xe0ffa0 });
const GOBD = mat(0x4a7028, { tex: rough(0.6, 0.7) });
const GOGG = mat(0x8a6a3a, { spec: 0.4 }), LENS = mat(0xa0e0ff, { spec: 1, shin: 60, rim: 0.9, rimCol: 0xffffff });
const DYN = mat(0xc83a2a, { spec: 0.3 }), FUSE = EYE(0xffe080);
const LEATH = mat(0x6a4a2a, { tex: rough(0.6, 0.5) });
const SPID = mat(0x3a3a4a, { spec: 0.4, shin: 40, rim: 0.6, rimCol: 0x9af0ff });
const SPIDL = mat(0x2a2a36, { spec: 0.3 });
const CRYS = mat(0x6ae0f0, { spec: 1, shin: 60, rim: 0.9, rimCol: 0xffffff, hi: 0xe8ffff, emit: null });
const THREAD = EYE(0xd8e8f0);
const EYER = EYE(0xff4040), EYEC = EYE(0x9af8ff), EYEY = EYE(0xffe060);
const SPIRIT = mat(0x8a7a6a, { tex: (u, v, w, s) => (noise3(u * 0.3 + s, v * 0.3, w * 0.3) - 0.5) * 1.6, rim: 0.7, rimCol: 0x9af8e8 });
const KNIGHT = mat(0x6e6a78, { spec: 0.4, shin: 44, tex: plates(0.25), rim: 0.5, rimCol: 0xffd090 });
const KNIGHTD = mat(0x4e4a58, { spec: 0.3, shin: 40 });
const CART = mat(0x6a4a30, { tex: (u, v) => (Math.floor(v * 0.5) % 2 ? 0.3 : -0.2) });
const WHEEL = mat(0x3a3a42, { spec: 0.5, shin: 40 });
const CORE = EYE(0xffa830), CORED = EYE(0xff6a18);
const MOSSY = mat(0x5a7a3a, { tex: rough(1, 1) });
const CHITIN = mat(0x5a4a50, { spec: 0.5, shin: 40, tex: plates(0.2), rim: 0.6, rimCol: 0xa0fff0 });
const CHITIND = mat(0x3e343a, { spec: 0.4 });
const MAND = mat(0xd8c8a8, { spec: 0.5, shin: 40 });
const FLESH = mat(0xa86a6a, { tex: rough(0.5, 0.6) });










// ════ [보스] 광맥 포식자 그라우크 ════ (광석 껍질을 두른 거대 벌레)
export const grauk = {
  boss: !0, fw: 150, fh: 130, w: 46, h: 70,
  anims: { idle: [4, 5], move: [4, 8], stagger: [1, 1], rise: [1, 1], dive: [2, 10], spit: [1, 1], sweep: [2, 10], roar: [1, 1], inhale: [2, 10], hide: [1, 1] },
  model(M, nm, k, n) {
    const G = 128, cx = 70;
    if (nm === "hide") {
      for (let i = 0; i < 6; i++) M.ell([cx - 22 + i * 9, G - 2, 0], [6, 3 + (i % 2) * 2, 6], ROCKD);
      M.sphere([cx, G - 4, 4], 2, ORE);
      return;
    }
    let rise = 1, bend = Math.sin((k / Math.max(1, n)) * TAU) * 0.08, jaw = 0.3, low = 0, headUp = 0;
    if (nm === "move") bend = Math.sin((k / n) * TAU) * 0.2;
    if (nm === "stagger") ((bend = 0.9), (jaw = 0.8), (low = 1));
    if (nm === "rise") ((bend = -0.15), (jaw = 1), (headUp = 1));
    if (nm === "dive") ((rise = k ? 0.4 : 0.7), (bend = 0.8));
    if (nm === "spit") ((bend = 0.35), (jaw = 1.3));
    if (nm === "sweep") ((low = 1), (bend = k ? 1.5 : 1.2), (jaw = 0.5));
    if (nm === "roar") ((bend = -0.1), (jaw = 1.4), (headUp = 1));
    if (nm === "inhale") ((bend = 0.45), (jaw = 1.6 + k * 0.2));
    // 땅의 구멍
    M.ell([cx - 10, G - 2, 0], [24, 4, 14], ROCKD);
    // 몸통 마디 (갑각 + 등의 광석)
    const segs = 8, L = 9.5 * rise;
    let p = [cx - 10, G - 2, 0], a = -PI / 2 + 0.1;
    const pts = [p];
    for (let i = 0; i < segs; i++) {
      a += (bend / segs) * (low ? 1.6 : 1) + (headUp ? -0.02 : 0);
      p = add(p, [Math.cos(a) * L, Math.sin(a) * L, 0]);
      pts.push(p);
    }
    for (let i = 0; i < segs; i++) {
      const r = 14 - i * 0.5;
      M.sphere(pts[i + 1], r, FLESH);
      M.ell(add(pts[i + 1], [Math.cos(a - 1.7) * 3, Math.sin(a - 1.7) * 3, 0]), [r * 1.05, r * 0.7, r * 0.95], i % 2 ? CHITIN : CHITIND, a + PI / 2);
      // 등의 광석 결정
      if (i % 2 === 1) {
        const n2 = [Math.cos(a - PI / 2), Math.sin(a - PI / 2)];
        const base = add(pts[i + 1], [n2[0] * r * 0.8, n2[1] * r * 0.8, -3]);
        M.cap(base, add(base, [n2[0] * 12 - 3, n2[1] * 12, -2]), 3.6, 0.8, ORED);
        M.sphere(add(base, [n2[0] * 4, n2[1] * 4, 1]), 1.6, i === 5 ? GOLD : ORE);
      }
    }
    // 머리: 거대한 턱 (위아래로 벌어지는 집게) + 눈 여럿
    const h = pts[segs], ha = a + PI / 2;
    M.sphere(h, 15, CHITIN);
    M.ell(add(h, rot2([8, 2, 8], ha)), [8, 3 + jaw * 4, 6], MAWR, ha);
    // 위턱 · 아래턱 집게
    for (const sg of [-1, 1]) {
      const base = add(h, rot2([10, sg * (4 + jaw * 3), 8], ha));
      const tip = add(base, rot2([12, sg * (2 + jaw * 6), 0], ha));
      M.cap(base, tip, 3.4, 0.8, MAND);
      M.cap(tip, add(tip, rot2([-3, -sg * 4, 0], ha)), 1.6, 0.4, MAND);
      for (let i = 0; i < 3; i++) M.cap(add(base, rot2([3 + i * 3, 0, 0], ha)), add(base, rot2([3 + i * 3, -sg * 3, 0], ha)), 0.8, 0.2, TOOTH);
    }
    for (const [ex, ey, ez, r] of [[2, -8, 12, 2], [7, -7, 9, 1.6], [-3, -10, 9, 1.4], [5, -11, 6, 1.2]]) M.sphere(add(h, rot2([ex, ey, ez], ha)), r, EYEC);
    // 머리 위 광석 왕관
    for (let i = 0; i < 3; i++) M.cap(add(h, rot2([-6 + i * 5, -12, -2 + i * 2], ha)), add(h, rot2([-8 + i * 5, -24 - (i % 2) * 4, -2 + i * 2], ha)), 3.4, 0.6, ORED);
    // 흡입: 빨려 드는 먼지
    nm === "inhale" && [0, 1, 2, 3].forEach((i) => M.sphere(add(h, rot2([24 + i * 6, ((i % 2) * 2 - 1) * 4, 10], ha)), 2.2 - i * 0.3, mat(0xb8a890, { emit: 0xc8b8a0 })));
  },
};
