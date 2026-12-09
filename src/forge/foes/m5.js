// 6지역 「서리 협곡」 3D 모델 — 화로의 열이 닿지 않는 협곡. 모든 것이 얼어붙은 채 숨을 쉰다.
// 색: 눈 흰색 · 빙하 하늘색 · 깊은 남색 그림자 · 서리 보라
import { mat, rough, cloth, EYE, PI, TAU, add, rot2, lerp, noise3 } from "./rig.js";

const SNOW = mat(0xe8f0f8, { tex: rough(0.5, 0.5), rim: 0.6, rimCol: 0xa0e0ff });
const SNOWD = mat(0xa8b8d0, { tex: rough(0.5, 0.6) });
const FURW = mat(0xd0dcea, { tex: (u, v, w, s) => Math.sin(u * 1.4 + v * 0.4 + s) * 0.35 + (noise3(u * 0.5, v * 0.5, w * 0.5) - 0.5) * 0.6, rim: 0.6, rimCol: 0x9ad8ff });
const FURG = mat(0x8a98b0, { tex: (u, v, w, s) => Math.sin(u * 1.4 + v * 0.4 + s) * 0.35 });
const ICE = mat(0x8ad0f0, { spec: 0.9, shin: 70, hi: 0xffffff, rim: 0.8, rimCol: 0xe0f8ff, tex: (u, v, w) => (noise3(u * 0.3, v * 0.3, w * 0.3) - 0.5) * 0.5 });
const ICED = mat(0x4a8ab8, { spec: 0.8, shin: 60, rim: 0.6, rimCol: 0xc0f0ff });
const ICEG = EYE(0xb8f4ff), ICEW = EYE(0xffffff), FROST = EYE(0x7ae8ff);
const SLATE = mat(0x3a4258, { tex: rough(0.4, 0.8) });
const SKINB = mat(0x4a6898, { tex: rough(0.5, 0.5), rim: 0.6, rimCol: 0xb0e8ff });
const NOSE = mat(0x1a1a28);
const FANG = mat(0xf0f4ff, { spec: 0.6 });
const GUM = mat(0x5a2a3a);
const COAL = mat(0x1e1e24, { spec: 0.5, shin: 40 });
const CARROT = mat(0xe07a2a, { tex: rough(1, 0.4) });
const WOOD = mat(0x5a4030, { tex: (u, v) => Math.sin(u * 2 + v * 0.3) * 0.5 });
const STEELB = mat(0x5a6278, { spec: 0.6, shin: 50, rim: 0.5, rimCol: 0xb0e0ff });
const BONE = mat(0xc8d0d8, { tex: rough(0.6, 0.4) });
const SHELL = mat(0x4a6478, { tex: (u, v) => ((Math.floor(u * 0.3) + Math.floor(v * 0.3)) % 2 ? 0.25 : -0.25), rim: 0.5, rimCol: 0xa0e0ff });
const TURT = mat(0x5a7a7a, { tex: rough(0.5, 0.6) });
const GOWN = mat(0x6a8ad0, { tex: cloth(0.7), rim: 0.7, rimCol: 0xd0f4ff });
const GOWND = mat(0x34467a, { tex: cloth(0.7) });
const SKINP = mat(0xc8d8f0, { tex: rough(0.4, 0.3), rim: 0.6, rimCol: 0xffffff });
const HAIR = mat(0xe0f0ff, { tex: (u, v) => Math.sin(u * 3) * 0.4, rim: 0.7, rimCol: 0xa0e8ff });
const WINGM = mat(0x6a88b8, { tex: (u, v) => Math.sin(v * 1.6) * 0.4 + (noise3(u * 0.4, v * 0.4, 0) - 0.5) * 0.4, rim: 0.6, rimCol: 0xc8f0ff });
const WSCALE = mat(0x9ab8e0, { tex: (u, v) => ((Math.floor(u * 0.8) + Math.floor(v * 0.8)) % 2 ? 0.3 : -0.25), spec: 0.5, shin: 40, rim: 0.7, rimCol: 0xe0f8ff });
const WSCALED = mat(0x4a5e8a, { tex: (u, v) => ((Math.floor(u * 0.8) + Math.floor(v * 0.8)) % 2 ? 0.3 : -0.25) });
const WBELLY = mat(0xd8e8f8, { tex: (u, v) => (Math.floor(v * 0.6) % 2 ? 0.25 : -0.15) });

const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// 얼음 결정: 뾰족한 원뿔 (밑동 굵고 끝이 뾰족)
function shard(M, base, ang, len, w, m = ICE) {
  const tip = add(base, [Math.cos(ang) * len, Math.sin(ang) * len, 0]);
  M.cap(base, tip, w, 0.3, m);
  return tip;
}









// ════ 보스 「서리비늘 크리오스」 ════ (얼음 와이번: 두 다리 · 날개가 곧 앞발 · 긴 목 · 얼음 가시 꼬리)
export const kryos = {
  boss: !0, fw: 210, fh: 176, w: 60, h: 70,
  anims: { idle: [4, 5], move: [6, 8], stagger: [1, 1], breath: [2, 12], rear: [1, 1], fly: [4, 10], dive: [1, 1], claw: [2, 12, !1], roar: [1, 1], wing: [2, 10], tail: [2, 12, !1] },
  model(M, nm, k, n) {
    const G = 173, cx = 104;
    let bob = 0, ph = 0, tilt = 0, neckA = -0.9, headA = 0.2, jaw = 0.1, wingUp = 0, wingSpread = 0.2, tailA = 0, crouch = 0, air = 0, clawA = 0;
    if (nm === "idle") ((bob = Math.sin((k / n) * TAU) * 1.4), (neckA = -0.9 + Math.sin((k / n) * TAU) * 0.05), (wingUp = Math.sin((k / n) * TAU) * 0.1));
    if (nm === "move") ((ph = (k / n) * TAU), (bob = Math.abs(Math.cos(ph)) * 3), (tilt = 0.08), (wingUp = Math.sin(ph) * 0.15));
    if (nm === "stagger") ((crouch = 14), (neckA = -0.1), (headA = 0.6), (jaw = 0.6), (wingSpread = 0.1), (tilt = 0.15));
    if (nm === "breath") ((neckA = -0.35), (headA = 0.1 + (k % 2) * 0.03), (jaw = 1), (tilt = 0.1), (wingSpread = 0.5), (wingUp = -0.2));
    if (nm === "rear") ((tilt = -0.4), (neckA = -1.3), (headA = -0.3), (jaw = 0.7), (wingSpread = 1), (wingUp = 0.8));
    if (nm === "fly") ((air = 30), (wingSpread = 1), (wingUp = Math.sin((k / n) * TAU) * 1.1), (tilt = 0.1), (neckA = -0.6));
    if (nm === "dive") ((air = 18), (tilt = 0.55), (wingSpread = 0.7), (wingUp = 0.9), (neckA = -0.1), (headA = 0.3), (jaw = 0.8), (clawA = 1));
    if (nm === "claw") ((tilt = [0.05, 0.25][k]), (clawA = [0.3, 1][k]), (wingSpread = [0.9, 0.6][k]), (wingUp = [0.8, -0.4][k]), (neckA = -0.7), (jaw = 0.7));
    if (nm === "roar") ((neckA = -1.25), (headA = -0.5), (jaw = 1), (wingSpread = 1), (wingUp = 0.5), (tilt = -0.12));
    if (nm === "wing") ((wingSpread = 1), (wingUp = [1.1, -0.9][k]), (tilt = -0.05), (neckA = -0.8), (jaw = 0.4));
    if (nm === "tail") ((tailA = [0.9, -0.6][k]), (tilt = [0.1, 0.15][k]), (neckA = -0.5), (headA = 0.4));
    const body = [cx - 10, G - 62 - bob + crouch * 0.6 - air, 0];
    const fwd = (d) => add(body, rot2(d, tilt));
    const hipP = fwd([-14, 4, 0]), chestP = fwd([16, -4, 0]);
    // 꼬리 (가시 달린 긴 꼬리, 휘두를 수 있다)
    let tp = add(hipP, rot2([-12, 2, 0], tilt));
    for (let i = 0; i < 8; i++) {
      const a = PI - 0.25 + tailA * (i / 8) * 1.4 + Math.sin(ph + i * 0.6) * 0.06 + (air ? 0.2 : 0);
      const q = add(tp, [Math.cos(a) * 7, -Math.sin(a) * 7 * -1 + 1.8 - (air ? 0 : i * 0.2), -i * 0.3]);
      M.cap(tp, q, 7 - i * 0.75, 6.4 - i * 0.75, i % 2 ? WSCALE : WSCALED);
      i % 2 || shard(M, add(q, [0, -4 + i * 0.3, 0]), -PI / 2 - 0.4, 7 - i * 0.6, 2.4, ICE);
      tp = q;
    }
    shard(M, tp, PI + 0.1 + tailA * 0.8, 12, 3.4, ICE);
    shard(M, tp, PI - 0.6 + tailA * 0.8, 9, 2.6, ICED);
    // 뒷다리 (먼 쪽)
    const legW = (z, m, o) => {
      if (air && nm !== "dive") {
        const kn = add(hipP, [4, 12, z]);
        M.cap(add(hipP, [0, 2, z]), kn, 8, 6, m).cap(kn, add(kn, [-6, 12, 0]), 6, 4, m);
        return;
      }
      const s = Math.sin(ph + o) * 7, hp = add(hipP, [2, 4, z]);
      const ft = [hp[0] + 4 + s, G - 3, z], kn = [hp[0] + 14 + s * 0.5, lerp(hp[1], G, 0.45), z];
      const ank = [ft[0] - 6, G - 12, z];
      M.ell(add(hp, [3, 4, 0]), [11, 13, 8], m, 0.6);
      M.cap(add(hp, [4, 6, 0]), kn, 8, 6.5, m);
      M.cap(kn, ank, 6, 4.2, m).cap(ank, ft, 4.2, 3.4, m);
      M.sphere(kn, 6.5, m);
      for (let i = 0; i < 3; i++) M.cap(ft, add(ft, [6 + i * 1.5, 2, -3 + i * 3]), 2.2, 0.6, ICEW);
      M.cap(ank, add(ank, [-5, 4, 0]), 1.6, 0.4, ICEW);
    };
    // 먼 날개 (날개가 앞발: 팔뚝 + 손가락 뼈 + 막)
    // 날개 자세: 접힘 / 펼침(가운데·위·아래) 사이를 섞는다. 점은 어깨 기준
    const WK = {
      fold: [[-10, -6], [-2, -14], [-22, -16], [-24, -10], [-22, -4], [-16, 0]],
      mid: [[-8, -16], [2, -30], [-40, -44], [-48, -26], [-40, -8], [-24, 2]],
      up: [[-6, -20], [4, -42], [-28, -66], [-44, -48], [-42, -26], [-26, -4]],
      down: [[-6, -4], [6, 4], [-22, 30], [-34, 22], [-38, 10], [-26, 2]],
    };
    const wingF = (z, m, mem, far) => {
      const sh = add(chestP, rot2([-4, -8, z], tilt));
      const sp = Math.min(1, wingSpread), up = Math.max(-1, Math.min(1, wingUp));
      const pose = WK.fold.map((f, i) => {
        const tgt = up >= 0 ? [lerp(WK.mid[i][0], WK.up[i][0], up), lerp(WK.mid[i][1], WK.up[i][1], up)] : [lerp(WK.mid[i][0], WK.down[i][0], -up), lerp(WK.mid[i][1], WK.down[i][1], -up)];
        const q = [lerp(f[0], tgt[0], sp) * 1.5, lerp(f[1], tgt[1], sp) * 1.5];
        return add(sh, rot2([q[0], q[1], z * (0.2 + i * 0.05)], tilt * 0.5));
      });
      const [el, wr, ...tips] = pose;
      M.cap(sh, el, 5.5, 4, m).cap(el, wr, 4, 3, m);
      for (const t of tips) M.cap(wr, t, 1.9, 0.7, m);
      // 막: 손목에서 부채꼴로, 손가락 사이를 채우고 가장자리는 물결
      const pts = [...tips, add(hipP, [-6, -4, z * 0.4])];
      for (let i = 0; i < pts.length - 1; i++)
        for (let f = 0.18; f < 0.95; f += 0.13) {
          const a = lerp3(wr, pts[i], f), b = lerp3(wr, pts[i + 1], f);
          const r = Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.42 + 1.4;
          M.ell(add(lerp3(a, b, 0.5), [0, 0, -1]), [r, r * 0.8, 0.8], mem, Math.atan2(b[1] - a[1], b[0] - a[0]));
        }
      // 앞쪽 막 (어깨-팔꿈치-손목)
      for (const f of [0.35, 0.7]) M.ell(add(lerp3(lerp3(sh, el, f), lerp3(sh, wr, f), 0.5), [0, 0, -1]), [5, 4, 0.8], mem, 0);
      // 날개 손톱
      M.cap(wr, add(wr, [4 + clawA * 6, 6 + clawA * 4, 0]), 2.2, 0.4, ICEW);
      M.cap(wr, add(wr, [2 + clawA * 4, 8 + clawA * 4, 2]), 2, 0.4, ICEW);
      far && shard(M, el, -PI / 2 - 1, 7, 2.2, ICED);
    };
    wingF(-14, WSCALED, mat(0x34466e, { tex: (u, v) => Math.sin(v * 1.2) * 0.35 }), !0);
    legW(-10, WSCALED, PI);
    // 몸통
    M.ell(hipP, [14, 13.5, 13], WSCALE, tilt);
    M.ell(body, [25, 14.5, 14.5], WSCALE, tilt);
    M.ell(chestP, [15, 16, 13.5], WSCALE, tilt - 0.15);
    M.ell(add(chestP, rot2([3, 8, 7], tilt)), [10, 8, 6], WBELLY, tilt - 0.2);
    M.ell(add(body, rot2([2, 9, 8], tilt)), [14, 5, 6], WBELLY, tilt);
    // 등 가시 줄
    for (let i = 0; i < 6; i++) shard(M, fwd([-20 + i * 7, -14 + Math.abs(i - 3) * 0.6, 0]), -PI / 2 - 0.35 + tilt, 9 + (i % 2) * 4, 3, i % 2 ? ICE : ICED);
    legW(10, WSCALE, 0);
    // 목 (S자) + 머리
    let np = add(chestP, rot2([8, -8, 2], tilt));
    for (let i = 0; i < 5; i++) {
      const a = neckA + tilt + (i - 2) * 0.12;
      const q = add(np, [Math.cos(a) * 7, Math.sin(a) * 7, 0.4]);
      M.cap(np, q, 8 - i * 0.6, 7.4 - i * 0.6, WSCALE);
      M.ell(add(lerp3(np, q, 0.5), [1.5, 2, 4]), [3.5, 3, 2], WBELLY, a);
      i % 2 && shard(M, add(lerp3(np, q, 0.5), [-3, -3, 0]), a - PI / 2 - 0.5, 6, 1.8, ICE);
      np = q;
    }
    const ha = headA + tilt;
    const hd = add(np, rot2([7, 0, 1], ha));
    M.ell(hd, [11.5, 8.5, 9], WSCALE, ha);
    // 위턱 (긴 주둥이) + 아래턱
    const snout = add(hd, rot2([14, 1, 1], ha));
    M.cap(add(hd, rot2([4, 0, 1], ha)), snout, 6, 3.6, WSCALE);
    M.sphere(add(snout, rot2([0.5, -1.2, 2.4], ha)), 0.9, NOSE);
    const ja = ha + jaw * 0.55;
    const jawE = add(hd, rot2([13, 5, 1], ja));
    M.cap(add(hd, rot2([2, 4, 1], ja)), jawE, 4.4, 2.6, WSCALED);
    jaw > 0.3 && M.ell(add(hd, rot2([8, 4, 3], (ha + ja) / 2)), [6, jaw * 2.4, 3.6], GUM, (ha + ja) / 2);
    jaw > 0.3 && [0, 1, 2].forEach((i) => M.cap(add(snout, rot2([-3 - i * 3, 2.4, 3], ha)), add(snout, rot2([-3 - i * 3, 4.6, 3], ha)), 0.9, 0.2, FANG));
    nm === "breath" && [0, 1, 2, 3].forEach((i) => M.sphere(add(snout, rot2([6 + i * 7, 3 + i * 1.5, 2], ha + jaw * 0.25)), 3 + i * 1.6, i ? mat(0xc8f0ff, { emit: 0x9ad8ff }) : ICEW));
    // 뿔 왕관 + 눈
    for (const [dx, dy, a, l, w] of [[-6, -6, -2.6, 16, 3], [-3, -7, -2.2, 12, 2.4], [0, -6, -1.9, 8, 2]]) shard(M, add(hd, rot2([dx, dy, 3], ha)), a + ha, l, w, ICE);
    shard(M, add(hd, rot2([-6, -5, -4], ha)), -2.5 + ha, 13, 2.6, ICED);
    M.ell(add(hd, rot2([4, -3, 6.6], ha)), [3, 1.2, 1], WSCALED, ha - 0.3);
    M.sphere(add(hd, rot2([4.4, -2.4, 7.2], ha)), 1.6, ICEG).sphere(add(hd, rot2([8, -2.4, 4.2], ha)), 1.3, ICEG);
    // 가까운 날개
    wingF(14, WSCALE, WINGM, !1);
  },
};
