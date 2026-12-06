// ④ 드립스톤 보스: 종유 등딱지 볼그 — 등에 종유석 숲을 진 거대 동굴 게 (폭 ≈180px)
//   px3 조각 도구로 그림. 오른쪽을 본다(게라 옆걸음이지만 큰 집게가 앞). 발바닥 = 그림 맨 아래 줄
//   구조: 넓적한 등딱지(앞이 넓고 뒤가 좁은 방패꼴) · 등딱지 가장자리 톱니 · 짧은 눈자루 둘(앞 끝)
//         큰 집게(가까운 쪽, 몸보다 큼) · 작은 집게(먼 쪽) · 걷는 다리 넷씩 (마디 셋, 끝이 뾰족)
//   등: 석회 껍데기가 엉겨 굳은 위에 종유석(아래가 아니라 위로 솟은 석순) 여럿 · 물때 줄무늬 · 젖은 광택
//   깨짐: 천장 종유석에 맞을 때마다 등 석순이 부러져 나감 (shell 0~2) · 부러진 자리는 하얀 속살 석회
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
const lerp = (a, c, t) => a + (c - a) * t;
import { flash } from "./pgm2.js";

const SHELL = mat([0x0c0a0a, 0x1a1616, 0x2a2422, 0x3c3430, 0x4e4640, 0x645a52, 0x80766a], { tex: "stone", amp: 0.8, spec: 0.5 });
const SHELLF = mat([0x080706, 0x100e0c, 0x181412, 0x201c18, 0x2a2420, 0x342c28, 0x342c28], { tex: "stone", amp: 0.7 });
const LIME = mat([0x1a1814, 0x2e2a24, 0x48423a, 0x665e52, 0x867c6c, 0xa89c88, 0xd0c4ae], { tex: "stone", amp: 1.1 });
const LIMEW = mat([0x4a4640, 0x6a645a, 0x8a8478, 0xaaa496, 0xc8c2b2, 0xe0dacb, 0xf4f0e4], { tex: "stone", amp: 0.6 });
const LEG = mat([0x0c0a0a, 0x1e1616, 0x342424, 0x4c3432, 0x664642, 0x825a54, 0xa07470], { tex: "skin", amp: 0.3, spec: 0.6 });
const LEGF = mat([0x080606, 0x120e0e, 0x1c1616, 0x261e1e, 0x302626, 0x3a2e2c, 0x3a2e2c], { tex: "skin", amp: 0.3 });
const CLAW = mat([0x100a08, 0x241612, 0x3e241c, 0x5a3428, 0x784638, 0x985c4a, 0xc08068], { tex: "skin", amp: 0.35, spec: 0.7 });
const TIP = mat([0x0a0808, 0x1a1414, 0x2a2222, 0x3c3232, 0x524646, 0x6a5e5c, 0x8a7e7a], { spec: 0.8 });
const SLIME = mat([0x0e1a1a, 0x16302e, 0x204440, 0x2c5a54, 0x3a706a, 0x4a8880, 0x62a69c], { tex: "slime", amp: 0.5, spec: 0.9 });

export const VK = 0.82;
const DW = 300, DH = 190, OY = 20, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · rot · piv · lift 몸 높이(다리 펴짐) · legs [위상, 폭] · big {up 들기, open 벌림, out 뻗음} · small {up, open}
//    stalk 눈자루(0 접힘 ~ 1 섬) · shell 석순 부러짐(0~2) · froth 입가 거품(0~1) · hurt · rage · dead 뒤집힘
export function volgFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? VK, ax: 130 }), b = (p.bob ?? 0) - (p.lift ?? 0);
  const BL = (c) => mat([0x101010, c, c, c, c, c, c]);
  const M = p.block
    ? { sh: BL(0x5a6670), shF: BL(0x343c42), lime: BL(0xa89c88), limeW: BL(0xe0dacb), leg: BL(0x825a54), legF: BL(0x3a2e2c), claw: BL(0x985c4a), tip: BL(0x6a5e5c), slime: BL(0x4a8880) }
    : { sh: SHELL, shF: SHELLF, lime: LIME, limeW: LIMEW, leg: LEG, legF: LEGF, claw: CLAW, tip: TIP, slime: SLIME };
  const R0 = rotp(p.piv ?? [130, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b + 14]); // 몸 전체를 낮게 (게는 바닥에 붙어 다님)
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const [lph, lw] = p.legs ?? [0, 1];

  // ── 걷는 다리: 넷씩 (먼 쪽 먼저) · 마디 셋 · 바닥을 찍는 뾰족한 끝 ──
  const legs = (far) => {
    for (let k = 0; k < 4; k++) {
      const sx = 96 + k * 22 + (far ? 6 : 0), root = T(sx, 140), dir = k < 2 ? -1 : 1;
      const ph = lph + k * 1.6 + (far ? Math.PI : 0), up = Math.max(0, Math.sin(ph)) * 7 * lw, sw = Math.cos(ph) * 6 * lw;
      const spread = [-44, -24, 22, 40][k] * (far ? 0.72 : 1);
      // 게 다리: 몸 옆에서 위로 솟았다가 꺾여 바깥으로 뻗어 내려 끝으로 바닥을 찍는다
      const knee = [root[0] + spread * 0.9 + sw * 0.5, root[1] - 24 - up * 0.6 + (far ? 4 : 0)], foot = [root[0] + spread * 1.9 + sw, G - 1 - up];
      const m = far ? M.legF : M.leg, lv = far ? 0 : 20;
      S.add(capF(root, knee, 5, 4.2), m, { lift: lv, h: 4 });
      S.add(capF(knee, [lerp(knee[0], foot[0], 0.55), lerp(knee[1], foot[1], 0.55) - 3], 4.2, 3.2), m, { lift: lv, h: 3 });
      S.add(capF([lerp(knee[0], foot[0], 0.55), lerp(knee[1], foot[1], 0.55) - 3], foot, 3.2, 1), m, { lift: lv, h: 2.6 });
      // 마디 혹 · 털가시
      !p.block && S.add(ellR(...knee, 4.6, 3.6), far ? M.legF : M.claw, { lift: lv + 1, h: 2 });
      dir;
    }
  };
  legs(!0);

  // ── 작은 집게 (먼 쪽) ──
  const claw = (far) => {
    const q = far ? p.small ?? {} : p.big ?? {}, up = q.up ?? 0, op = q.open ?? 0.15, out = q.out ?? 0;
    const sc = far ? 0.62 : 1, base = T(far ? 194 : 184, far ? 118 : 124);
    // 접은 팔: 아래 앞으로 → 손목이 다시 위로 (집게를 얼굴 앞에 든다)
    const elbow = [base[0] + (18 + out * 26) * sc, base[1] + (18 - up * 40) * sc];
    const wrist = [elbow[0] + (14 + out * 22) * sc, elbow[1] + (-12 - up * 22) * sc];
    const m = far ? M.legF : M.leg, lv = far ? 2 : 26;
    S.add(capF(base, elbow, 9 * sc, 8 * sc), m, { lift: lv, h: 6 * sc });
    S.add(capF(elbow, wrist, 8 * sc, 10 * sc), m, { lift: lv, h: 6 * sc });
    // 손바닥: 두툼한 타원 · 위 손가락(고정) · 아래 손가락(움직임)
    const a = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) - up * 0.3;
    const palm = [wrist[0] + Math.cos(a) * 16 * sc, wrist[1] + Math.sin(a) * 16 * sc];
    S.add(ellR(...palm, 22 * sc, 15 * sc, a), far ? M.shF : M.claw, { lift: lv + 2, h: 10 * sc, prof: "round" });
    const fa = a - 0.15 - op * 0.5, fb = a + 0.35 + op * 0.9;
    const f0 = [palm[0] + Math.cos(a) * 18 * sc, palm[1] + Math.sin(a) * 18 * sc];
    const ft = [f0[0] + Math.cos(fa) * 26 * sc, f0[1] + Math.sin(fa) * 26 * sc], fm = [f0[0] + Math.cos(fb) * 22 * sc, f0[1] + Math.sin(fb) * 22 * sc];
    S.add(U(capF(f0, ft, 7 * sc, 2 * sc), capF(ft, [ft[0] + Math.cos(fa + 0.7) * 5 * sc, ft[1] + Math.sin(fa + 0.7) * 5 * sc], 2 * sc, 0.6)), far ? M.shF : M.claw, { lift: lv + 3, h: 5 * sc });
    S.add(capF([f0[0] - 4 * sc, f0[1] + 3 * sc], fm, 6 * sc, 1.6 * sc), far ? M.shF : M.claw, { lift: lv + 2.5, h: 4 * sc });
    if (!p.block && !far) {
      // 집게 안쪽 톱니 · 검은 끝
      for (let k = 1; k < 5; k++) { const u = k / 5, q0 = [lerp(f0[0], ft[0], u), lerp(f0[1], ft[1], u)]; S.add(capF(q0, [q0[0] + Math.cos(fa + 1.4) * 3, q0[1] + Math.sin(fa + 1.4) * 3], 1.2, 0.5), M.tip, { lift: lv + 3.5, h: 1 }); }
      S.add(capF([lerp(f0[0], ft[0], 0.75), lerp(f0[1], ft[1], 0.75)], ft, 3, 1.4), M.tip, { lift: lv + 3.6, h: 2 });
      S.add(capF([lerp(f0[0], fm[0], 0.7), lerp(f0[1], fm[1], 0.7)], fm, 2.6, 1.2), M.tip, { lift: lv + 3, h: 2 });
      // 손바닥 위 석회 딱지
      S.add(ellR(palm[0] - 4, palm[1] - 9 * sc, 9, 4, a), M.lime, { lift: lv + 4, h: 2 });
    }
  };
  claw(!0);

  // ── 등딱지: 앞이 넓은 방패꼴 · 가장자리 톱니 ──
  const rim = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16, x = lerp(70, 206, u), top = 94 - Math.sin(u * Math.PI) * 30 - u * 6, saw = i % 2 ? 3 : 0;
    rim.push([x, top - saw]);
  }
  const body = [...rim, [212, 112], [206, 134], [184, 146], [120, 148], [80, 140], [64, 120], [66, 100]];
  S.add(Pl(body), M.sh, { h: 22, prof: "round" });
  // 배 쪽 판 (어둡게) · 입 · 눈자루
  S.add(Pl([[90, 136], [190, 136], [200, 146], [100, 150]]), M.shF, { lift: 4, h: 3 });
  S.add(E(206, 124, 9, 8), M.claw, { lift: 6, h: 4 }); // 입 둘레 턱다리
  const st = p.stalk ?? 1;
  for (const [dx, lv] of [[0, 10], [8, 4]]) {
    const r = T(196 + dx, 96), t = [r[0] + 6 * st, r[1] - 18 * st];
    S.add(capF(r, t, 2.6, 2.2), M.leg, { lift: lv, h: 2 });
    S.add(ellR(...t, 3.4, 3.4), M.tip, { lift: lv + 1, h: 2.6 });
    !p.block && S.decal(t[0] + 1, t[1] - 1, p.rage ? 0xffa050 : 0xd0d8e0);
  }
  if (p.froth && !p.block) for (let k = 0; k < 8; k++) { const q = T(212 + Math.sin(k * 2.1) * 6, 120 + Math.cos(k * 1.7) * 6); S.add(ellR(q[0], q[1], 2.2 + (k % 3), 2.2 + (k % 3)), M.limeW, { lift: 8, h: 2 }); }

  // ── 등의 석회 껍데기 · 석순 숲 ──
  const sh = p.shell ?? 0;
  S.add(Pl([[86, 82], [120, 68], [160, 64], [196, 74], [200, 86], [150, 84], [100, 92]]), M.lime, { lift: 6, h: 6, prof: "flat" });
  const spires = [
    [104, 80, 9, 44, 0, -0.08], [124, 72, 11, 62, 1, 0.03], [144, 68, 10, 54, 2, -0.02], [164, 70, 9, 48, 0, 0.1],
    [182, 76, 7, 34, 1, 0.16], [92, 86, 6, 26, 2, -0.2], [134, 76, 6, 30, 0, 0.12], [154, 76, 5, 22, 2, -0.1], [114, 82, 5, 20, 1, 0],
  ];
  for (const [x, y, r, h, lvl, lean] of spires) {
    const broke = lvl < sh, hh = broke ? h * 0.22 : h;
    const tip = [x + lean * hh, y - hh];
    // 석순: 마디가 진 원뿔 (아래 굵고 위로 뾰족)
    S.add(Pl([[x - r, y + 2], [x - r * 0.7, y - hh * 0.4], [tip[0] - (broke ? r * 0.55 : 1), tip[1]], [tip[0] + (broke ? r * 0.55 : 1), tip[1]], [x + r * 0.7, y - hh * 0.4], [x + r, y + 2]]), M.lime, { lift: 8, h: r * 0.8, prof: "round" });
    if (p.block) continue;
    // 고리 마디 · 물이 흐른 자국 · 끝 물방울 광택
    for (let j = 1; j < 4; j++) { const v = j / 4, q = [x + lean * hh * v, y - hh * v]; S.tone(ellR(...T(...q), r * (1 - v * 0.6), 1.2), -0.12); }
    S.paint((xx, yy) => { const q = T(x - r * 0.3, y); return Math.abs(xx - q[0]) < 1 && yy < q[1] && yy > q[1] - hh * 0.8; }, M.limeW);
    broke ? S.add(ellR(...T(...tip), r * 0.55, 2), M.limeW, { lift: 9, h: 1 }) : S.decal(...T(tip[0], tip[1] + 2), 0xf4f0e4);
  }
  if (!p.block) {
    // 등딱지 물때 줄무늬 · 젖은 점액 · 붙은 동굴 고둥
    for (let k = 0; k < 4; k++) S.tone(Pl([[74 + k * 4, 108 + k * 8], [204 - k * 3, 104 + k * 8], [204 - k * 3, 106 + k * 8], [74 + k * 4, 110 + k * 8]]), -0.1);
    S.paint((x, y) => { const q = T(140, 118); return Math.hypot((x - q[0]) / 60, (y - q[1]) / 10) < 1 && Math.sin(x * 0.5 + y * 0.9) > 0.8; }, M.slime);
    for (const [x, y] of [[84, 118], [176, 112], [120, 124]]) S.add(E(x, y, 3.2, 2.6), M.limeW, { lift: 7, h: 2 });
  }
  legs(!1);
  claw(!1);
  const out = S.render({ debug: p.debug, rim: !p.block });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
export const VOLG_ANIMS = {
  idle: [8, 6], move: [8, 12],
  pinchW: [5, 7, !1], pinch: [4, 14, !1],
  sideW: [4, 8, !1], side: [8, 18],
  bubbleW: [5, 8, !1], bubble: [6, 10],
  washW: [6, 8, !1], wash: [5, 12, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function volgPose(nm, f, n, sh = 0) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  const B = { shell: sh };
  if (nm === "idle") return { ...B, bob: s * 0.8, legs: [0, 0.15], big: { up: 0.1 + s * 0.04, open: 0.2 + Math.max(0, s) * 0.2 }, small: { open: 0.2 + Math.max(0, -s) * 0.3 } };
  if (nm === "move") return { ...B, bob: -Math.abs(s) * 1.4, legs: [ph, 1], big: { up: 0.15, open: 0.15 }, small: { up: 0.1 } };
  // 집게 찍기: 큰 집게를 높이 들어 벌림 → 앞 바닥에 내리찍음
  if (nm === "pinchW") return { ...B, lift: 4 * t, rot: -0.05 * t, piv: [80, G], big: { up: L(0.1, 1.15, t), open: L(0.2, 1, t), out: 0.1 }, small: { up: 0.4 * t, open: 0.6 }, rage: 1 };
  if (nm === "pinch") return { ...B, lift: [2, 0, 0, 0][f], rot: [0.04, 0.08, 0.06, 0.02][f], piv: [80, G], big: { up: [0.4, -0.5, -0.55, -0.4][f], open: [0.6, 0, 0, 0.1][f], out: [0.6, 0.8, 0.8, 0.7][f] }, small: { up: 0.2, open: 0.3 }, rage: 1 };
  // 옆걸음 돌진: 몸을 낮췄다가 다리를 마구 놀려 옆으로 내달림
  if (nm === "sideW") return { ...B, lift: -3 * t, bob: 2 * t, legs: [t * 2, 0.4], big: { up: 0.05, open: 0.1 }, stalk: L(1, 0.6, t), rage: 1 };
  if (nm === "side") return { ...B, bob: -Math.abs(s) * 2, legs: [ph * 2, 1.4], big: { up: 0.2, open: 0.5, out: 0.2 }, small: { up: 0.3, open: 0.4 }, stalk: 0.6, rage: 1 };
  // 거품: 입가에 거품을 부풀림 → 거품 방울을 뿜음
  if (nm === "bubbleW") return { ...B, froth: t, lift: 3 * t, big: { up: 0.3 * t, open: 0.2 }, small: { up: 0.3 * t, open: 0.5 } };
  if (nm === "bubble") return { ...B, froth: 1, lift: 3, bob: s * 0.6, big: { up: 0.3, open: 0.25 + s * 0.05 }, small: { up: 0.3, open: 0.5 } };
  // 물 휩쓸기: 큰 집게를 뒤로 젖혔다가 바닥을 훑어 앞으로
  if (nm === "washW") return { ...B, rot: -0.06 * t, piv: [100, G], big: { up: L(0.1, 0.7, t), open: 0.5, out: L(0, -0.6, t) }, lift: 2 * t, rage: 1 };
  if (nm === "wash") return { ...B, rot: [0.02, 0.06, 0.07, 0.03, 0][f], piv: [100, G], big: { up: [0.2, -0.45, -0.5, -0.3, 0][f], open: 0.6, out: [0, 0.7, 0.85, 0.75, 0.3][f] }, small: { open: 0.4 }, rage: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...B, lift: 6 * k, rot: -0.05 * k, piv: [80, G], big: { up: 1.05 * k, open: k, out: 0 }, small: { up: 1.2 * k, open: k }, rage: f > 2, froth: k * 0.6 }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...B, hurt: f === 0, lift: -6 * k, bob: 4 * k, rot: 0.05 * k, piv: [80, G], legs: [0, 0.2], big: { up: -0.3 * k, open: 0.1 }, small: { up: -0.2 * k }, stalk: L(1, 0.2, k) }; }
  if (nm === "hurt") return { ...B, hurt: f === 0, bob: -1, big: { up: 0.3, open: 0.5 }, stalk: 0.7 };
  if (nm === "die") {
    const k = Math.min(1, f / 8);
    return { ...B, hurt: f === 0, lift: -8 * k, bob: 6 * k, rot: L(0, 0.08, k), piv: [80, G], legs: [f * 0.6, f < 9 ? 0.6 : 0], big: { up: L(0.3, -0.4, k), open: L(0.6, 0.1, k) }, small: { up: -0.2 * k, open: 0.1 }, stalk: L(1, 0, k), shell: Math.max(sh, f > 4 ? 2 : sh) };
  }
  return B;
}
// 석순 부러짐 단계 그림 ("_s1" · "_s2") — 오래 보이는 동작만
const SK = ["idle", "move", "kneel", "side", "bubble", "pinchW", "pinch"];
const ANIMS3 = Object.fromEntries(Object.entries(VOLG_ANIMS).flatMap(([k, v]) => (SK.includes(k) ? [[k, v], [k + "_s1", v], [k + "_s2", v]] : [[k, v]])));
export const pxVolg = {
  fw: Math.round(DW * VK), fh: Math.round(DH * VK), w: 120, h: 78,
  anims: ANIMS3,
  px(nm, f, n) {
    const m = nm.match(/^(.*)_s([12])$/), base = m ? m[1] : nm, sh = m ? +m[2] : 0;
    return volgFrame(volgPose(base, f, n, sh));
  },
};
OY;
