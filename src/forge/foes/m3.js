// 4지역 「썩은 늪」 3D 모델 — 광산에서 흘러나온 폐수가 고여 만들어진 늪. 무엇이든 썩어 다시 살아난다.
// 색: 탁한 늪 초록 · 썩은 보라 · 점액 광택 · 병든 빛(연두)
import { mat, rough, cloth, EYE, TAU, add, noise3 } from "./rig.js";

const SLIME = (c, o = {}) => mat(c, { spec: 0.55, shin: 46, rim: 0.6, rimCol: 0xd8ffb0, ...o });
const LEECH = SLIME(0x4a2e44, { tex: (u) => (Math.floor(u * 0.7) % 2 ? 0.35 : -0.25) });
const LEECHB = SLIME(0x7a4a5a, { tex: rough(0.5, 0.5) });
const MAW = mat(0x2a0a10), TOOTH = mat(0xf0e8d0, { spec: 0.4 });
const ROT = mat(0x7a8a64, { tex: (u, v, w, s) => (noise3(u * 0.4 + s, v * 0.4, w * 0.4) - 0.5) * 1.4, rim: 0.5, rimCol: 0xd0ff90 });
const ROTD = mat(0x56604a, { tex: rough(0.5, 1) });
const BRUISE = mat(0x6a4a6a, { tex: rough(0.6, 0.8) });
const PUS = EYE(0xc8ff60), PUSD = EYE(0x8ad040);
const RAG = mat(0x5a5040, { tex: cloth(0.6) });
const TOAD = mat(0x6a8a3a, { tex: (u, v, w, s) => (noise3(u * 0.5 + s, v * 0.5, w * 0.5) > 0.66 ? -0.9 : 0.1), rim: 0.55, rimCol: 0xe8ffa0, spec: 0.3, shin: 30 });
const TOADB = mat(0xc8c890, { tex: rough(0.5, 0.5), spec: 0.2 });
const TOADD = mat(0x4a6428, { tex: rough(0.5, 1) });
const TONGUE = SLIME(0xd85a6a);
const BARKA = mat(0x6a4a2e, { tex: (u, v) => Math.sin(u * 1.4 + v * 0.3) * 0.5 });
const BONE = mat(0xd8ccb0, { tex: rough(0.6, 0.5), spec: 0.2 });
const EYEY = EYE(0xffe060), EYEG = EYE(0xb8ff60), EYER = EYE(0xff4030), EYEW = EYE(0xffffff), EYEP = EYE(0xd890ff);
const PUPIL = mat(0x101008);
const DFLY = mat(0x2a9a7a, { spec: 0.8, shin: 50, rim: 0.8, rimCol: 0xa0fff0, tex: (u) => (Math.floor(u * 0.6) % 2 ? 0.4 : -0.2) });
const DWING = mat(0xa8d8e8, { rim: 0.9, rimCol: 0xffffff, hi: 0xf0ffff, lo: 0x3a6a7a, tex: (u, v) => (Math.abs(Math.sin(u * 1.1 + v * 0.6)) < 0.13 ? -1.4 : 0.2) });
const CEYE = mat(0xd84a2a, { spec: 0.9, shin: 60, rim: 0.8, rimCol: 0xffd0a0, tex: (u, v) => ((Math.floor(u * 1.5) + Math.floor(v * 1.5)) % 2 ? 0.4 : -0.2) });
const HAG = mat(0x8a9a78, { tex: rough(0.5, 0.8), rim: 0.5, rimCol: 0xe0ffc0 });
const HAIR = mat(0xd8dcd0, { rim: 0.7, rimCol: 0xffffff, tex: (u) => Math.sin(u * 2.4) * 0.5 });
const SHAWL = mat(0x4a6034, { tex: (u, v, w, s) => (noise3(u + s, v, w) - 0.5) * 1.6 });
const ROBEH = mat(0x4a3a4e, { tex: cloth(0.5) });
const STAFF = mat(0x5a4632, { tex: (u) => Math.sin(u * 3) * 0.4 });
const GFIRE = EYE(0x9aff60), GFIRED = EYE(0x5ac030);
const GLOWC = EYE(0x60fff0), GLOWM = EYE(0xff70e8);
const STEM = mat(0xd8d0c0, { tex: rough(0.4, 0.4) });
const TROLL = mat(0x5a7a6a, { tex: (u, v, w, s) => (noise3(u * 0.4 + s, v * 0.4, w * 0.4) - 0.5) * 1.2, rim: 0.55, rimCol: 0xd8ffd0 });
const TROLLD = mat(0x3e5648, { tex: rough(0.5, 1) });
const MOSS = mat(0x5a7a2e, { tex: (u, v, w, s) => (noise3(u * 1.2 + s, v * 1.2, w * 1.2) - 0.5) * 1.8, rim: 0.4, rimCol: 0xd0ff90 });
const TUSK = mat(0xe8e0c8, { spec: 0.4 });
const LOG = mat(0x5a4028, { tex: (u, v) => Math.sin(v * 1.2 + noise3(u * 0.2, v * 0.2, 0) * 4) * 0.5 });
const MUD = mat(0x4a5a3a, { emit: null, spec: 0.6, shin: 40, rim: 0.7, rimCol: 0xb8e090 });
const COAT = mat(0x2a2630, { tex: cloth(0.5), spec: 0.3, shin: 30, rim: 0.6, rimCol: 0xb8ffa0 });
const COATD = mat(0x1a1820, { tex: cloth(0.5) });
const BEAK = mat(0xe8e0d0, { spec: 0.6, shin: 50, rim: 0.5 });
const GLOVE = mat(0x4a3a2a, { spec: 0.4 });
const FLASK = mat(0x9ad8a0, { spec: 1, shin: 60, rim: 0.9, rimCol: 0xffffff }), BREW = EYE(0x9aff50);
const KING = mat(0x6a7a3a, { tex: (u, v, w, s) => (noise3(u * 0.3 + s, v * 0.3, w * 0.3) > 0.64 ? -1 : 0.15), rim: 0.55, rimCol: 0xe8ffa0, spec: 0.35, shin: 34 });
const KINGB = mat(0xb8b47a, { tex: rough(0.4, 0.5) });
const CROWN = mat(0xb89a3a, { spec: 0.8, shin: 44, tex: (u, v, w, s) => (noise3(u * 0.5 + s, v * 0.5, w) > 0.6 ? -1 : 0.2) });
const GEM = EYE(0xa0ff60);









// ════ [보스] 부패의 왕 글로브락 ════
export const globrak = {
  boss: !0, fw: 164, fh: 132, w: 64, h: 62,
  anims: { idle: [4, 5], move: [4, 8], stagger: [1, 1], tongue: [3, 14], jump: [1, 1], land: [1, 1], burp: [2, 8], summon: [1, 1], roar: [1, 1], swell: [2, 8] },
  model(M, nm, k, n) {
    const G = 130, cx = 76;
    let bob = 0, squash = 0, jaw = 0.15, tongue = 0, swell = 0, air = 0, throat = 0, eyesUp = 0;
    if (nm === "idle") ((bob = Math.sin((k / n) * TAU) * 1.5), (throat = Math.max(0, Math.sin((k / n) * TAU)) * 3));
    if (nm === "move") ((squash = Math.sin((k / n) * TAU) * 0.1), (bob = Math.abs(Math.sin((k / n) * TAU)) * 6));
    if (nm === "stagger") ((squash = 0.2), (jaw = 0.8));
    if (nm === "tongue") ((jaw = 1), (tongue = [0.4, 1, 0.7][k]));
    if (nm === "jump") ((air = 1), (squash = -0.15), (eyesUp = 1));
    if (nm === "land") ((squash = 0.28), (jaw = 0.6));
    if (nm === "burp") ((jaw = 1.3), (throat = 8 - k * 4), (eyesUp = 0.5));
    if (nm === "summon") ((jaw = 0.8), (swell = 0.1), (eyesUp = 1));
    if (nm === "roar") ((jaw = 1.4), (eyesUp = 1));
    if (nm === "swell") ((swell = 0.15 + k * 0.12), (jaw = 0.3));
    const sx = 1 + squash * 0.6 + swell, sy = 1 - squash + swell;
    const b = [cx, G - 30 * sy - bob - air * 6, 0];
    // 뒷다리 (접힌 두꺼비 다리)
    for (const [z, m] of [[-14, mat(0x4e5e2a, { tex: rough(0.5, 1) })], [14, KING]]) {
      M.ell(add(b, [-18 * sx, 14, z]), [14, 10, 9], m, 0.4);
      M.ell([b[0] - 6 * sx, G - 3 + air * -10, z], [12, 3.5, 7], m);
    }
    // 이끼 망토 (뒤)
    for (let i = 0; i < 5; i++) M.ell(add(b, [-20 - i * 3, -8 + i * 6, -12]), [12 - i, 6, 4], MOSS, 0.4 + i * 0.1);
    // 거대한 몸
    M.ell(b, [36 * sx, 26 * sy, 26 * sx], KING);
    M.ell(add(b, [10, 10 + throat * 0.3, 14]), [22 * sx, 14 * sy + throat * 0.5, 13], KINGB);
    // 사마귀 (빛나는 고름)
    for (const [dx, dy, dz, r] of [[-14, -14, 18, 3], [-26, -4, 14, 2.6], [4, -20, 16, 2.4], [-6, -8, 24, 2], [-20, 8, 20, 2.2]]) (M.sphere(add(b, [dx * sx, dy * sy, dz]), r, mat(0x4e5e2a)), M.sphere(add(b, [dx * sx, dy * sy - r * 0.3, dz + r * 0.6]), r * 0.55, PUS));
    // 앞다리
    M.cap(add(b, [18 * sx, 14, 16]), [cx + 22 * sx, G - 2 + air * -14, 18], 6, 5, KING);
    M.ell([cx + 25 * sx, G - 2 + air * -14, 18], [8, 3, 6], KING);
    // 입 (넓게) + 혀
    const mouthY = b[1] + 4 * sy;
    M.ell([cx + 22 * sx, mouthY + jaw * 3, 14], [16 * sx, 1.5 + jaw * 6, 12], MAW);
    tongue && (M.cap([cx + 30 * sx, mouthY + 4, 16], [cx + 30 * sx + tongue * 70, mouthY + 6, 16], 4, 5.5, TONGUE), M.sphere([cx + 30 * sx + tongue * 70, mouthY + 6, 16], 6.5, TONGUE));
    // 툭 튀어나온 눈
    for (const [dx, dz, near] of [[6, 18, 1], [20, 4, 0]]) {
      const e = [cx + dx * sx, b[1] - 22 * sy - eyesUp * 3, dz];
      M.sphere(e, 8, KING);
      M.sphere(add(e, [2, -1, 5]), 5, EYEY);
      M.ell(add(e, [3, -1, 9.5]), [1.4, 3.4, 1], PUPIL);
      void near;
    }
    // 삐뚤어진 썩은 왕관
    const cr = [cx - 4 * sx, b[1] - 27 * sy, 4];
    M.ell(cr, [12, 3, 10], CROWN, -0.15);
    for (let i = 0; i < 5; i++) M.cap(add(cr, [-9 + i * 4.5, -1, 4]), add(cr, [-9 + i * 4.5 - 1, -8 - (i % 2) * 3, 4]), 1.6, 0.4, CROWN);
    M.sphere(add(cr, [0, -2, 10]), 2, GEM);
    // 독가스
    nm === "burp" && [0, 1, 2, 3].forEach((i) => M.sphere([cx + 44 + i * 9, mouthY - 4 - i * 2, 18], 5 - i * 0.6, mat(0x9ad060, { emit: 0xa8e070 })));
  },
};
