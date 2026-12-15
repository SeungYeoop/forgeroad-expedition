// 4지역 「썩은 늪」 3D 모델 — 광산에서 흘러나온 폐수가 고여 만들어진 늪. 무엇이든 썩어 다시 살아난다.
// 색: 탁한 늪 초록 · 썩은 보라 · 점액 광택 · 병든 빛(연두)
import { mat, rough, cloth, EYE, TAU, add, noise3 } from "./rig.js";

const SLIME = (c, o = {}) => mat(c, { spec: 0.55, shin: 46, rim: 0.6, rimCol: 0xd8ffb0, ...o });
const LEECHB = SLIME(0x7a4a5a, { tex: rough(0.5, 0.5) });
const MAW = mat(0x2a0a10);
const ROTD = mat(0x56604a, { tex: rough(0.5, 1) });
const BRUISE = mat(0x6a4a6a, { tex: rough(0.6, 0.8) });
const PUS = EYE(0xc8ff60);
const RAG = mat(0x5a5040, { tex: cloth(0.6) });
const TOADB = mat(0xc8c890, { tex: rough(0.5, 0.5), spec: 0.2 });
const TOADD = mat(0x4a6428, { tex: rough(0.5, 1) });
const TONGUE = SLIME(0xd85a6a);
const BONE = mat(0xd8ccb0, { tex: rough(0.6, 0.5), spec: 0.2 });
const EYEY = EYE(0xffe060);
const PUPIL = mat(0x101008);
const HAG = mat(0x8a9a78, { tex: rough(0.5, 0.8), rim: 0.5, rimCol: 0xe0ffc0 });
const ROBEH = mat(0x4a3a4e, { tex: cloth(0.5) });
const STEM = mat(0xd8d0c0, { tex: rough(0.4, 0.4) });
const TROLLD = mat(0x3e5648, { tex: rough(0.5, 1) });
const MOSS = mat(0x5a7a2e, { tex: (u, v, w, s) => (noise3(u * 1.2 + s, v * 1.2, w * 1.2) - 0.5) * 1.8, rim: 0.4, rimCol: 0xd0ff90 });
const COAT = mat(0x2a2630, { tex: cloth(0.5), spec: 0.3, shin: 30, rim: 0.6, rimCol: 0xb8ffa0 });
const COATD = mat(0x1a1820, { tex: cloth(0.5) });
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
