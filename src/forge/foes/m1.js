// 2지역 「안개 숲」 3D 모델 — 화로가 떨어질 때 튀어나간 증기가 식어 숲 전체에 짙은 안개로 남았다.
// 색: 이끼 초록 · 나무껍질 갈색 · 안개 청록 · 창백한 빛
import { mat, rough, cloth, EYE, PI, TAU, chain, add, rot2, lerp, noise3, hash } from "./rig.js";

// ── 재질 ──
const FUR = mat(0x5e6a58, { tex: (u, v, w, s) => (noise3(u * 0.8 + s, v * 0.3, w * 0.8) - 0.5) * 1.4, rim: 0.55, rimCol: 0xd8ffe8 });
const FURD = mat(0x3e463c, { tex: rough(0.7, 1) });
const BELLY = mat(0x8a9480, { tex: rough(0.5, 0.6) });
const MOSS = mat(0x5a8a34, { tex: (u, v, w, s) => (noise3(u * 1.2 + s, v * 1.2, w * 1.2) - 0.5) * 1.8, rim: 0.4, rimCol: 0xc8ff90 });
const MOSSL = mat(0x86b848, { tex: rough(1, 1) });
const LICHEN = mat(0xb8c890, { tex: rough(1.4, 1.2) });
const NOSE = mat(0x1e1a1c, { spec: 0.5, shin: 40 });
const FANG = mat(0xf0ecdc, { spec: 0.4, shin: 40 });
const GUM = mat(0x8a3a44);
const EYEG = EYE(0xc8ffb0), EYEC = EYE(0x9af0ff), EYEA = EYE(0xffd060), EYEW = EYE(0xffffff);
const BARK = mat(0x6a4a32, { tex: (u, v, w, s) => Math.sin(u * 1.1 + noise3(u * 0.2, v * 0.2, w + s) * 5) * 0.55, rim: 0.4, rimCol: 0xe0ffc8 });
const BARKD = mat(0x46301e, { tex: (u, v) => Math.sin(u * 1.4 + v * 0.2) * 0.5 });
const LEAF = mat(0x4e8a3a, { tex: (u, v, w, s) => (hash(Math.floor(u * 0.7) + s, Math.floor(v * 0.7)) - 0.5) * 1.4, rim: 0.5, rimCol: 0xd8ff9a });
const LEAFL = mat(0x7ab84a, { tex: rough(1, 1) });
const THORN = mat(0xc8b890, { spec: 0.3 });
const MAW = mat(0x1a0e0a);
const CAP = mat(0x9a3a5a, { tex: (u, v, w, s) => (noise3(u * 0.35 + s, v * 0.35, w * 0.35) > 0.68 ? 1.6 : 0), rim: 0.4, rimCol: 0xffd0e8, spec: 0.25, shin: 30 });
const GILL = mat(0xd8c0a8, { tex: (u) => (Math.floor(u * 1.5) % 2 ? 0.6 : -0.6) });
const STEM = mat(0xe8dcc4, { tex: rough(0.4, 0.5) });
const SPORE = EYE(0xb8f070), SPORED = EYE(0x8ac048);
const WRAITH = mat(0x5ad0b8, { rim: 0.9, rimCol: 0xe0fff8, hi: 0xd0fff4, lo: 0x1a4a50, tones: 7, tex: (u, v, w, s) => Math.sin(v * 0.8 + s) * 0.4 });
const WRAITHD = mat(0x2a7a74, { rim: 0.7, rimCol: 0xb0fff0, tex: cloth(0.6) });
const HOODIN = mat(0x081414);
const SPECT = EYE(0xa8fff0);
const QUILL = mat(0x7a5634, { spec: 0.2, tex: (u) => (u > 7 ? 1 : 0) });
const QUILLT = mat(0x9ad060);
const HOG = mat(0x8a7058, { tex: rough(0.6, 0.8) });
const SKIN = mat(0xe0e8e0, { rim: 0.6, rimCol: 0xc8fff8 });
const WING = mat(0x8ac8e8, { rim: 0.9, rimCol: 0xffffff, hi: 0xe8fcff, lo: 0x2a4a7a, tex: (u, v) => (Math.abs(Math.sin(u * 0.9 + v * 0.4)) < 0.14 ? -1.6 : 0.2) });
const FSKIN = mat(0xf2dccc, { rim: 0.6, rimCol: 0xffffff });
const HAIRF = mat(0x7ae8d8, { rim: 0.8, rimCol: 0xffffff, tex: (u) => Math.sin(u * 2) * 0.4 });
const ORB = EYE(0xc0fff0), ORBC = EYE(0xffffff);
const ROBE = mat(0x4a5a5e, { tex: cloth(0.5), rim: 0.6, rimCol: 0xb8fff0 });
const ROBEB = mat(0x5a4a66, { tex: cloth(0.5), rim: 0.6, rimCol: 0xe8c8ff });
const VEIL = mat(0x2e3a3c, { tex: cloth(0.9) });
const PALE = mat(0xd8e0d0, { rim: 0.5 });
const MASK = mat(0xf4f0e8, { spec: 0.5, shin: 50, rim: 0.4 });
const STAFF = mat(0x5a4030, { tex: (u) => Math.sin(u * 3) * 0.4 });
const POIS = EYE(0x9aff60), POISD = EYE(0x5ac030);
const FLOWER = EYE(0xffa8d0), FLOWERC = EYE(0xfff0a0);
const ANT = mat(0xe8dcc0, { spec: 0.3, shin: 40, rim: 0.5, rimCol: 0xe8fff0, tex: rough(0.5, 0.5) });
const HOOF = mat(0x2a221e, { spec: 0.4 });
const ELK = mat(0x6a5444, { tex: (u, v, w, s) => (noise3(u * 0.5 + s, v * 0.2, w * 0.5) - 0.5) * 1.2, rim: 0.55, rimCol: 0xd0fff0 });
const ELKD = mat(0x4a382c, { tex: rough(0.6, 1) });
const MANE = mat(0xb0dcd4, { rim: 0.9, rimCol: 0xffffff, hi: 0xf0fffc, tex: (u, v) => Math.sin(u * 1.5 + v) * 0.5 });










// ════ [보스] 안개뿔 엘크하른 ════
export const elkharn = {
  boss: !0, fw: 156, fh: 124, w: 52, h: 64,
  anims: { idle: [4, 5], move: [6, 9], stagger: [1, 1], lower: [1, 1], charge: [2, 12], rear: [1, 1], stomp: [1, 1], shoot: [1, 1], roar: [1, 1] },
  model(M, nm, k, n) {
    const G = 121, cx = 74;
    let bob = 0, ph = 0, tilt = 0, headA = -0.25, neckL = 1, rear = 0, crouch = 0, jaw = 0, run = 0;
    if (nm === "idle") ((bob = Math.sin((k / n) * TAU) * 1), (headA = -0.25 + Math.sin((k / n) * TAU) * 0.04));
    if (nm === "move") ((ph = (k / n) * TAU), (bob = Math.abs(Math.cos(ph)) * 2.5));
    if (nm === "stagger") ((crouch = 12), (headA = 0.6), (tilt = 0.1));
    if (nm === "lower") ((headA = 0.85), (crouch = 4), (tilt = 0.05));
    if (nm === "charge") ((ph = k * PI), (run = 1), (headA = 0.95), (tilt = 0.08), (bob = 2));
    if (nm === "rear") ((rear = 1), (tilt = -0.55), (headA = -0.6), (jaw = 0.6));
    if (nm === "stomp") ((tilt = 0.18), (crouch = 6), (headA = 0.3));
    if (nm === "shoot") ((headA = -0.75), (jaw = 0.4));
    if (nm === "roar") ((headA = -0.5), (jaw = 1), (tilt = -0.1));
    const b = [cx - 6, G - 52 - bob + crouch * 0.6 - rear * 8, 0];
    const front = add(b, rot2([20, -2], tilt)), back = add(b, rot2([-20, 0], tilt));
    // 다리 (길고 가는 사슴 다리 + 발굽)
    const leg4 = (hip, o, near, isBack) => {
      const p = ph + o;
      let ft;
      if (rear && !isBack) {
        const kn = add(hip, [8, 12, 0]);
        ft = add(kn, [6, 10 - k, 0]);
        M.cap(hip, kn, 5, 3.6, near ? ELK : ELKD).cap(kn, ft, 3.4, 2.4, near ? ELK : ELKD);
      } else {
        const sw = Math.sin(p) * (run ? 0.7 : 0.45);
        const a1 = PI / 2 - sw + (isBack ? 0.2 : -0.05);
        const a2 = isBack ? -0.7 - Math.max(0, Math.cos(p)) * 0.5 : 0.25 + Math.max(0, Math.cos(p)) * 0.7;
        const [kn, f2] = chain(hip, a1, 25, a2, 25 - crouch * 0.4);
        M.cap(hip, kn, isBack ? 9 : 7, 4.4, near ? ELK : ELKD).cap(kn, f2, 4.2, 3, near ? ELK : ELKD);
        ft = f2;
      }
      M.ell(add(ft, [1.5, 0, 0]), [3, 2.2, 2.6], HOOF);
    };
    leg4(add(front, [0, 6, -7]), PI, 0, 0);
    leg4(add(back, [0, 6, -7]), PI * 0.4, 0, 1);
    // 몸통
    M.ell(back, [17, 16, 13], ELK, tilt);
    M.ell(b, [24, 15, 13.5], ELK, tilt);
    M.ell(add(b, rot2([2, 8, 3], tilt)), [17, 5, 9], mat(0x9a8470), tilt);
    M.ell(front, [17, 17, 14], ELK, tilt - 0.1);
    // 꼬리
    M.ell(add(back, rot2([-14, -4, 0], tilt)), [4, 3, 3], mat(0xe0d8c8), tilt - 0.4);
    leg4(add(front, [1, 7, 7]), 0, 1, 0);
    leg4(add(back, [0, 7, 7]), PI * 1.4, 1, 1);
    // 목 + 안개 갈기
    const neck0 = add(front, rot2([8, -8, 1], tilt));
    const hA = tilt + headA;
    const head = add(neck0, rot2([14, -10, 2], hA * 0.6 + tilt * 0.4));
    M.cap(neck0, head, 10, 7, ELK);
    for (let i = 0; i < 7; i++) {
      const t = i / 6, p = [lerp(neck0[0], head[0], t) - 3, lerp(neck0[1], head[1], t) - 6 + Math.sin(k + i) , -2];
      M.cap(p, add(p, [-10 - t * 4, 8 + Math.sin(i + k) * 2, -2]), 5, 1, MANE);
    }
    for (let i = 0; i < 5; i++) M.cap(add(neck0, [0 + i * 3, 6, 7]), add(neck0, [-2 + i * 3, 20 + i * 2, 8]), 3.6, 0.8, MANE);
    // 머리: 긴 주둥이 + 빛나는 눈 (3/4)
    M.ell(head, [9.5, 8.5, 8], ELK, hA);
    const muz = add(head, rot2([12, 3, 2], hA));
    M.cap(add(head, rot2([3, 1, 1], hA)), muz, 5.4, 3.6, ELK);
    M.sphere(add(muz, rot2([1, -0.5, 1.5], hA)), 2.6, NOSE);
    jaw > 0 && M.cap(add(head, rot2([4, 5, 1], hA)), add(muz, rot2([-2, 3 + jaw * 4, 1], hA)), 3, 2, ELKD);
    M.sphere(add(head, rot2([4, -2.5, 6.5], hA)), 1.9, EYEC).sphere(add(head, rot2([6, -2.5, 2], hA)), 1.5, EYEC);
    M.cap(add(head, rot2([-3, -5, 5], hA)), add(head, rot2([-9, -9, 7], hA)), 2.4, 0.6, ELKD);
    // 거대한 뿔 (두 갈래, 가지 여러 개 + 늘어진 이끼)
    const antler = (z, near) => {
      const r0 = add(head, rot2([-2, -6, z], hA));
      let p = r0, a = (near ? -PI / 2 + 0.3 : -PI / 2 - 0.45) + hA * 0.25;
      const MA = near ? ANT : mat(0xc0b49c, { tex: rough(0.5, 0.5) });
      for (let i = 0; i < 5; i++) {
        a -= near ? 0.13 : 0.16;
        const q = add(p, [Math.cos(a) * 12, Math.sin(a) * 12, z * 0.15]);
        M.cap(p, q, 4.4 - i * 0.55, 3.8 - i * 0.55, MA);
        // 가지 (끝이 빛난다)
        const ta = a + (i % 2 ? 1.0 : -0.35);
        const tip = add(q, [Math.cos(ta) * (13 - i), Math.sin(ta) * (13 - i), z * 0.1]);
        M.cap(q, tip, 2.6 - i * 0.25, 0.7, MA);
        near && M.sphere(tip, 1.3, EYEC);
        // 늘어진 이끼
        M.cap(q, add(q, [1 + Math.sin(k + i), 12 + i * 2, 1]), 2, 0.6, i % 2 ? MOSSL : MOSS);
        p = q;
      }
      M.cap(p, add(p, [Math.cos(a - 0.3) * 10, Math.sin(a - 0.3) * 10, 0]), 1.8, 0.5, MA);
      near && M.sphere(add(p, [Math.cos(a - 0.3) * 10, Math.sin(a - 0.3) * 10, 0]), 1.4, EYEC);
    };
    antler(-6, 0);
    antler(6, 1);
    // 숨결 안개
    (nm === "roar" || nm === "shoot") && [0, 1, 2].forEach((i) => M.sphere(add(muz, rot2([5 + i * 4, -1 - i, 3], hA)), 3 - i * 0.6, MANE));
  },
};
