// 5지역 「불타는 요새」 3D 모델 — 화로의 불을 차지하려던 군대가 세운 요새. 군대는 불에 삼켜졌지만 여전히 성벽을 지킨다.
// 색: 그을린 쇠 · 달아오른 붉은 금속 · 용암 주황 · 군기 진홍
import { mat, rough, cloth, cape, plates, veins, EYE, gait, leg, PI, TAU, add, rot2 } from "./rig.js";

const STEEL = mat(0x4a4450, { spec: 0.4, shin: 44, tex: plates(0.25), rim: 0.6, rimCol: 0xff9a50 });
const STEELD = mat(0x2e2a34, { spec: 0.3, shin: 40 });
const HOTM = mat(0x8a3a2a, { spec: 0.5, shin: 40, tex: veins(0.2, 0xff6a18, 0xffd060, 0.3), rim: 0.7, rimCol: 0xffb060 });
const RED = mat(0xa02a24, { tex: cloth(0.6), rim: 0.5, rimCol: 0xffa070 });
const REDD = mat(0x6a1a18, { tex: cloth(0.6) });
const GOLD = mat(0xc89a40, { spec: 0.8, shin: 44 });
const WOOD = mat(0x5a3a22, { tex: (u, v) => Math.sin(u * 2 + v * 0.3) * 0.5 });
const LEATH = mat(0x5a3a26, { tex: rough(0.6, 0.6) });
const SKINB = mat(0xa86a4a, { tex: rough(0.5, 0.6), rim: 0.6, rimCol: 0xffb070 });
const SOOT = mat(0x2a2224, { tex: rough(0.6, 1) });
const LAVA = mat(0x5a3a32, { tex: veins(0.22, 0xff6a18, 0xffe080, 1.2), rim: 0.8, rimCol: 0xffa050 });
const LAVAD = mat(0x3a2622, { tex: veins(0.22, 0xff5010, 0xffc040, 1) });
const CORE = EYE(0xffc040), FLAME = EYE(0xffe080), EMB = EYE(0xff8a30), EMBR = EYE(0xff4a18), EYEW = EYE(0xffffff);
const VISOR = mat(0x140808);
const CHAIN = mat(0x7a7a84, { spec: 0.7, shin: 40, tex: (u) => (Math.floor(u * 2) % 2 ? 0.6 : -0.6) });
const SCALE = mat(0x8a3a1e, { tex: (u, v, w, s) => ((Math.floor(u * 0.9) + Math.floor(v * 0.9)) % 2 ? 0.35 : -0.3), spec: 0.4, shin: 30, rim: 0.6, rimCol: 0xffc070 });
const SCALEB = mat(0xd8a050, { tex: rough(0.5, 0.5) });
const BRICK = mat(0x6a3a2e, { tex: (u, v) => (Math.floor(v * 0.5) % 2 ? (Math.floor(u * 0.35) % 2 ? 0.3 : -0.2) : Math.floor(u * 0.35 + 0.5) % 2 ? 0.3 : -0.2), rim: 0.5, rimCol: 0xffa060 });
const BLADE = mat(0xc8c0d0, { spec: 0.6, shin: 60, hi: 0xffffff, rim: 0.4 });
const LENS = mat(0xffb040, { emit: 0xffb040 });

function flame(M, p, h, k, s = 1) {
  for (let i = 0; i < 4; i++) {
    const t = i / 4, sw = Math.sin(k * 1.7 + i * 1.3) * 1.2 * t * s;
    M.sphere([p[0] + sw, p[1] - t * h, p[2] + 1], (3.2 - t * 2.4) * s, i < 2 ? (i === 0 ? FLAME : EMB) : EMBR);
  }
}









// ════ [보스] 화염 장군 이그나르 ════ (불꽃 언월도, 깃털 투구, 진홍 망토)
export const ignar = {
  boss: !0, fw: 140, fh: 120, w: 38, h: 66,
  anims: { idle: [4, 5], move: [6, 8], stagger: [1, 1], wind: [1, 1], cut1: [1, 1], cut2: [1, 1], spin: [2, 12], plant: [1, 1], dash: [2, 12], throw: [1, 1], cast: [1, 1], roar: [1, 1] },
  model(M, nm, k, n) {
    const G = 118, cx = 60;
    let bob = 0, lean = 0, crouch = 0, legs = gait(0, 0.12, 0), gA = 1.2, hand = [16, 6], cp = 0, hot = 1;
    if (nm === "idle") bob = Math.sin((k / n) * TAU) * 1;
    if (nm === "move") ((legs = gait((k / n) * TAU, 0.38, 0.6)), (bob = Math.abs(Math.cos((k / n) * TAU)) * 2.5));
    const P = {
      stagger: () => ((crouch = 12), (lean = 0.4), (gA = 1.5), (hand = [12, 12]), (legs = [[PI / 2 - 1.1, 1.7], [PI / 2 + 0.2, 1.1]])),
      wind: () => ((lean = -0.15), (gA = -2.5), (hand = [2, -18]), (legs = [[PI / 2 - 0.3, 0.2], [PI / 2 + 0.3, -0.2]])),
      cut1: () => ((lean = 0.32), (gA = 0.6), (hand = [26, 12]), (cp = 4), (hot = 2), (legs = [[PI / 2 - 0.6, 0.4], [PI / 2 + 0.45, -0.2]])),
      cut2: () => ((lean = 0.22), (gA = -0.8), (hand = [24, -6]), (cp = 3), (hot = 2), (legs = [[PI / 2 - 0.5, 0.3], [PI / 2 + 0.4, -0.2]])),
      spin: () => ((lean = 0.1), (gA = k ? PI : 0), (hand = k ? [-22, 4] : [22, 4]), (hot = 2), (cp = 5)),
      plant: () => ((crouch = 6), (lean = 0.15), (gA = -PI / 2), (hand = [16, -10])),
      dash: () => ((lean = 0.5), (gA = 0.05), (hand = [28, 4]), (cp = 7), (hot = 2), (legs = gait(k * PI, 0.7, 0.9))),
      throw: () => ((lean = -0.2), (gA = -0.4), (hand = [-6, -20]), (hot = 2)),
      cast: () => ((lean = -0.1), (gA = -PI / 2), (hand = [12, -26]), (hot = 2)),
      roar: () => ((lean = -0.15), (gA = 1.3), (hand = [14, 8])),
    };
    P[nm] && P[nm]();
    const hip = [cx, G - 40 + bob * 0.4 + crouch, 0];
    const chest = add(hip, rot2([0, -20], lean));
    cape(M, add(chest, rot2([-4 - cp, -12, 0], lean)), 50, 16, lean + cp * 0.05, RED, k, -10);
    leg(M, add(hip, [-2, 0, -8]), legs[1][0], 18, legs[1][1], 19, 6.5, 5.6, STEELD, STEELD, 7);
    leg(M, add(hip, [2, 0, 8]), legs[0][0], 18, legs[0][1], 19, 7, 6, STEEL, STEELD, 7);
    M.ell(add(hip, rot2([0, -4], lean)), [12.5, 6.5, 10.5], STEELD, lean);
    M.ell(chest, [16, 16, 13], STEEL, lean);
    M.ell(add(chest, rot2([2, -2, 9], lean)), [11, 13, 5], HOTM, lean);
    M.ell(add(chest, rot2([2, -6, 13], lean)), [3, 5, 2], GOLD, lean);
    // 어깨 (불길)
    const shB = add(chest, rot2([0, -11, -13], lean));
    M.ell(shB, [9, 6.5, 7.5], STEEL, lean - 0.3);
    flame(M, add(shB, [0, -6, 0]), 10, k + 1, 1);
    // 투구: 붉은 깃털 장식 + 불타는 눈
    const h = add(chest, rot2([2, -22, 0], lean));
    M.ell(h, [9, 10, 9], STEEL, lean);
    M.ell(add(h, rot2([4.5, 1.5, 5], lean)), [4.4, 1.9, 4.6], VISOR, lean);
    M.sphere(add(h, rot2([6.5, 1.5, 8], lean)), 1.8, FLAME).sphere(add(h, rot2([8.5, 1.5, 4], lean)), 1.5, EMB);
    for (let i = 0; i < 6; i++) M.cap(add(h, rot2([-2 - i * 1.5, -9 + i * 0.5, 0], lean)), add(h, rot2([-8 - i * 3, -18 + i * 3, 0], lean)), 2.6, 0.8, i % 2 ? RED : REDD);
    // 앞 어깨 + 언월도를 쥔 팔
    const shF = add(chest, rot2([2, -11, 13], lean));
    const hd = add(chest, rot2([hand[0], hand[1], 15], lean * 0.5));
    M.cap(shF, hd, 6.5, 5.5, STEEL);
    M.ell(shF, [9.5, 7, 8], STEEL, lean + 0.3);
    flame(M, add(shF, [0, -7, 0]), 10, k, 1);
    M.cap(add(shB, [2, 6, 2]), add(hd, [-3, 2, -4]), 5.5, 4.6, STEELD);
    // 언월도: 긴 자루 + 넓은 굽은 날 (날 가장자리가 타오름)
    const c = Math.cos(gA), s = Math.sin(gA);
    M.cap(add(hd, [-c * 22, -s * 22, 2]), add(hd, [c * 26, s * 26, 2]), 1.5, 1.5, WOOD);
    const bc = add(hd, [c * 36, s * 36, 2]);
    M.box(bc, [12, 4, 1.2], BLADE, gA, 0.6);
    M.ell(add(bc, [-s * 3, c * 3, 0]), [11, 2.6, 1.3], BLADE, gA);
    for (let i = 0; i < 4; i++) M.sphere(add(bc, [c * (i * 6 - 9) - s * 5, s * (i * 6 - 9) + c * 5, 2]), 1.2 * hot, i % 2 ? FLAME : EMB);
    M.cap(add(hd, [c * 24, s * 24, 2]), add(hd, [c * 26, s * 26, 2]), 3, 3, GOLD);
  },
};
