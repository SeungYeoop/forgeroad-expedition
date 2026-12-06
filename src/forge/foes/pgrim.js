// ④ 아이언베인 보스: 쇠먹는 그륌 — 광석 껍질을 뒤집어쓴 거대 두더지 (몸길이 ≈160px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥 = 그림 맨 아래 줄
//   구조: 낮고 긴 원통 몸 → 짧은 목 없이 뾰족한 머리 · 분홍 맨살 코(촉수 별코) · 털에 묻힌 아주 작은 눈
//         앞발 = 삽처럼 넓은 손바닥 + 긴 발톱 다섯 (몸 옆으로 벌어짐) · 짧은 뒷발 · 짧은 꼬리
//         입 = 쇠 이빨 (녹슨 철판을 박아 넣은 듯한 이빨 줄)
//   등: 광석 껍질 — 철광석 · 구리 녹 · 석탄이 엉겨 붙은 딱지 판 여럿 (광차에 부딪히면 깨짐: shell 0~2)
//   표지: 흙 묻은 검은 털 · 발톱 끝 닳아 반짝 · 껍질 틈에 박힌 곡괭이 날 하나
import { sculpt, mat, ellR, capF, polyF, U, lerp } from "./px3.js";
import { flash } from "./pgm2.js";

const FUR = mat([0x060506, 0x0e0c0e, 0x18151a, 0x242028, 0x322c36, 0x423a46, 0x584e5c], { tex: "fur", amp: 0.7, dir: 0.1 });
const FURF = mat([0x050405, 0x0a090b, 0x110f13, 0x18151a, 0x1f1b22, 0x27222a, 0x27222a], { tex: "fur", amp: 0.6, dir: 0.1 });
const DIRT = mat([0x0e0a06, 0x1c140c, 0x2c2014, 0x3c2c1c, 0x4c3a26, 0x5e4a32, 0x725a3e], { tex: "clay", amp: 0.8 });
const SKIN = mat([0x2a1010, 0x4e2020, 0x763434, 0x9a4c4a, 0xbc6a64, 0xd88a80, 0xeeb0a4], { tex: "skin", amp: 0.2 });
const CLAW = mat([0x14120e, 0x2c2820, 0x48423a, 0x686054, 0x8c8272, 0xb0a692, 0xd8d0bc], { spec: 0.5 });
const ORE = mat([0x0c0a0a, 0x1e1a1a, 0x34302e, 0x4a4442, 0x625a56, 0x7c726c, 0x9a908a], { tex: "stone", amp: 1 });
const RUST = mat([0x1a0804, 0x3a1408, 0x4e2410, 0x6a3418, 0x864822, 0xa05e30, 0xb87a48], { tex: "metal", amp: 0.9 });
const COPPER = mat([0x0a1a14, 0x14302a, 0x1e4038, 0x2a5248, 0x386658, 0x4a7c6c, 0x689684], { tex: "stone", amp: 0.9 });
const IRON = mat([0x0c0e12, 0x1c2028, 0x30363e, 0x4a525c, 0x6a727c, 0x929ca6, 0xd4dce4], { tex: "metal", amp: 0.6, spec: 0.8 });
const GUM = mat([0x1a0606, 0x3a0c0c, 0x5a1414, 0x7a1c1c, 0x922626, 0xa83030, 0xc04040]);

export const GK = 0.8;
const DW = 230, DH = 150, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · rot · piv · head 고개(+ 숙임) · jaw 입 · paws {n, f: [앞뒤, 들림, 펼침]} · hind [앞뒤, 들림]
//    sink 땅에 묻힘(0~1: 아래쪽을 흙이 가림) · cheek 볼 부풂 · shell 껍질 깨짐(0~2) · dizzy · shut · hurt · rage
export function grimFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? GK, ax: 112 }), b = (p.bob ?? 0) + (p.sink ?? 0) * 70;
  const BL = (c) => mat([0x101010, c, c, c, c, c, c]);
  const M = p.block
    ? { fur: BL(0x423a46), furF: BL(0x242028), dirt: BL(0x5e4a32), skin: BL(0xd88a80), claw: BL(0xb0a692), ore: BL(0x7c726c), rust: BL(0xc87030), cop: BL(0x4aa08e), iron: BL(0x929ca6), gum: BL(0xa83030) }
    : { fur: FUR, furF: FURF, dirt: DIRT, skin: SKIN, claw: CLAW, ore: ORE, rust: RUST, cop: COPPER, iron: IRON, gum: GUM };
  const R0 = rotp(p.piv ?? [112, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const hd = p.head ?? 0, NK = [160, 108];
  const hq = (x, y) => rotp(T(...NK), hd * 0.45)(T(x, y));
  const HE = (x, y, rx, ry, a = 0) => ellR(...hq(x, y), rx, ry, a + A + hd * 0.45);
  const HP = (pts) => polyF(pts.map((q) => hq(...q)));
  const HC = (a, c, r1, r2) => capF(hq(...a), hq(...c), r1, r2);

  // ── 앞발: 몸 옆으로 벌어진 삽 손 · 발톱 다섯 ──
  const paw = (far) => {
    const [o, lift, sp] = (p.paws ?? {})[far ? "f" : "n"] ?? [0, 0, 0.3];
    const sh = T(far ? 150 : 140, 112), hand = [sh[0] + 14 + o, Math.min(G - 4, sh[1] + 26) - lift];
    const m = far ? M.furF : M.fur, lv = far ? 0 : 18;
    S.add(capF(sh, hand, 11, 8), m, { lift: lv, h: 7 });
    // 손바닥: 넓적한 분홍 맨살 판 (옆으로 세움)
    const pa = Math.PI * 0.5 - 0.5 - sp * 0.6;
    S.add(ellR(hand[0] + 4, hand[1], 11, 8, pa), far ? M.furF : M.skin, { lift: lv + 1, h: 4 });
    for (let k = 0; k < 5; k++) {
      const a = pa - 0.9 + k * 0.4 + sp * (k - 2) * 0.12, q0 = [hand[0] + 4 + Math.cos(a) * 8, hand[1] + Math.sin(a) * 6], q1 = [q0[0] + Math.cos(a) * 12, q0[1] + Math.sin(a) * 11];
      S.add(U(capF(q0, q1, 2.4, 1), capF(q1, [q1[0] + Math.cos(a + 0.6) * 3, q1[1] + Math.sin(a + 0.6) * 3], 1, 0.4)), far ? mat(CLAW.ramp.map((c, i) => CLAW.ramp[Math.max(0, i - 2)])) : M.claw, { lift: lv + 2, h: 1.6 });
    }
  };
  paw(!0);
  // 뒷발 (짧고 몸 아래에 묻힘)
  const [ho, hl] = p.hind ?? [0, 0];
  for (const far of [!0, !1]) { const q = T(far ? 70 : 62, 120); S.add(capF(q, [q[0] - 6 + ho, G - 3 - hl], 8, 5), far ? M.furF : M.fur, { lift: far ? 0 : 10, h: 4 }); S.add(ellR(q[0] - 6 + ho, G - 3 - hl, 7, 3), far ? M.furF : M.skin, { lift: far ? 0 : 11, h: 2 }); }

  // ── 몸: 낮고 긴 원통 ──
  S.add(U(E(110, 104, 62, 30, -0.04), E(64, 108, 30, 25, 0.1), E(150, 106, 30, 26, -0.1)), M.fur, { h: 20, prof: "round" });
  S.add(E(44, 112, 6, 4, 0.5), M.skin, { h: 2, lift: 1 }); // 꼬리
  if (!p.block) {
    S.tone(E(110, 128, 60, 7), -0.2);
    // 흙 묻은 아랫배 · 발
    S.paint((x, y) => { const q = T(110, 130); return y > q[1] - 6 && Math.abs(x - q[0]) < 64 && Math.sin(x * 0.4 + y) > -0.6; }, M.dirt);
  }

  // ── 등 껍질: 광석 판 여럿 (깨지면 판이 사라지고 맨털이 드러남) ──
  const sh = p.shell ?? 0;
  const plates = [
    [70, 82, 18, 12, 0.2, "ore", 1], [96, 76, 20, 12, 0.05, "rust", 0], [122, 76, 18, 12, -0.1, "ore", 2],
    [146, 84, 16, 11, -0.35, "cop", 1], [84, 92, 14, 9, 0.3, "ore", 2], [112, 88, 14, 9, 0, "cop", 0], [136, 94, 12, 8, -0.3, "rust", 2],
  ];
  for (const [x, y, rx, ry, a, mt, lvl] of plates) {
    if (lvl < sh) continue; // 깨진 판
    const pts = [];
    for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2, r = 1 + (Math.sin(t * 3 + x) * 0.12 + Math.sin(t * 5 + y) * 0.08); pts.push([x + Math.cos(t + a) * rx * r, y + Math.sin(t + a) * ry * r]); }
    S.add(Pl(pts), M[mt], { lift: 6, h: 5, prof: "flat" });
    p.block || S.carve(Pl(pts.map(([px, py]) => [x + (px - x) * 0.82, y + (py - y) * 0.82])), 0.6);
  }
  if (!p.block) {
    // 쇳조각 반짝이 · 석탄 덩이 · 박힌 곡괭이 날
    for (const [x, y] of [[94, 72], [118, 70], [74, 78], [140, 80]]) S.decal(...T(x, y), 0xf0e8c8);
    sh < 2 && S.add(Pl([[108, 70], [111, 52], [114, 70]]), M.iron, { lift: 12, h: 2 }), sh < 2 && S.add(C([111, 58], [126, 54], 1.2, 1), M.iron, { lift: 12, h: 1.2 });
    // 깨진 자국: 판이 빠진 자리 가장자리에 금 · 맨살 상처
    if (sh > 0) for (const [x, y, rx, ry, a, mt, lvl] of plates) lvl < sh && (S.paint((xx, yy) => { const q = T(x, y); return Math.hypot((xx - q[0]) / rx, (yy - q[1]) / ry) < 0.55; }, M.skin), S.carve(E(x, y, rx * 0.5, ry * 0.4, a), 0.8));
  }

  // ── 머리: 뾰족한 원뿔 · 별코 · 쇠 이빨 ──
  const jw = p.jaw ?? 0, ck = p.cheek ?? 0;
  S.add(HP([[150, 86], [170, 88], [192, 96], [208, 102], [212, 108], [206, 114], [190, 120], [168, 126], [150, 124]]), M.fur, { h: 12, lift: 4 });
  S.add(HE(166, 112, 14 + ck * 6, 12 + ck * 5, 0.1), M.fur, { blend: 4, h: 4 + ck * 4 }); // 볼 (광석을 머금으면 부풂)
  // 아래턱 (벌리면 내려감) · 쇠 이빨 줄
  S.add(HP([[176, 118], [204, 114 + jw * 4], [206, 120 + jw * 10], [192, 126 + jw * 9], [172, 126]]), M.fur, { h: 5, lift: 3 });
  if (jw > 0.25 && !p.block) S.add(HP([[180, 117], [204, 114 + jw * 3], [204, 118 + jw * 8], [182, 121 + jw * 4]]), M.gum, { lift: 4, h: 0.6 });
  for (let k = 0; k < 6; k++) {
    const x = 182 + k * 4, tp = hq(x, 116), lo = hq(x + 1, 116 + 5);
    S.add(polyF([[tp[0] - 1.6, tp[1]], [tp[0] + 1.6, tp[1]], [lo[0], lo[1]]]), M.iron, { lift: 5, h: 1 });
    const bt = hq(x + 1, 121 + jw * 8), up = hq(x + 1, 116 + jw * 8);
    jw > 0.25 && S.add(polyF([[bt[0] - 1.4, bt[1]], [bt[0] + 1.4, bt[1]], [up[0], up[1]]]), M.iron, { lift: 5, h: 1 });
  }
  // 별코: 분홍 촉수 고리
  const nz = hq(212, 107);
  S.add(ellR(nz[0], nz[1], 4, 5), M.skin, { lift: 6, h: 2.6 });
  if (!p.block) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, q = [nz[0] + Math.cos(a) * 5.4, nz[1] + Math.sin(a) * 6]; S.add(capF([nz[0] + Math.cos(a) * 3, nz[1] + Math.sin(a) * 3.4], q, 1.2, 0.8), M.skin, { lift: 6.5, h: 1 }); }
  !p.block && S.carve(ellR(nz[0], nz[1], 1.2, 1.6), 1.5, !1);
  // 눈: 털에 묻힌 작은 눈
  if (!p.block) {
    const e0 = hq(180, 100);
    if (p.shut) S.decal(e0[0], e0[1], 0x0a0808).decal(e0[0] + 1, e0[1], 0x0a0808);
    else if (p.dizzy) S.decal(e0[0], e0[1], 0xf0e0a0).decal(e0[0] + 1, e0[1] + 1, 0xf0e0a0);
    else S.decal(e0[0], e0[1], p.rage ? 0xff7a30 : 0x2a2028).decal(e0[0] + 1, e0[1], p.rage ? 0xffc070 : 0x6a5a70);
    S.tone(HE(186, 96, 16, 4, 0.2), 0.08);
  }
  paw(!1);
  const out = S.render({ debug: p.debug, rim: !p.block });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
export const GRIM_ANIMS = {
  idle: [8, 6], move: [8, 10],
  burrow: [6, 10, !1], rise: [5, 14, !1],
  spitW: [5, 8, !1], spit: [4, 12, !1],
  tunW: [6, 12], biteW: [4, 8, !1], bite: [4, 14, !1], charge: [6, 16], crash: [5, 10, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function grimPose(nm, f, n, sh = 0) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  const B = { shell: sh };
  if (nm === "idle") return { ...B, bob: s * 0.6, head: Math.sin(ph + 1) * 0.06, paws: { n: [0, 0, 0.3 + s * 0.1], f: [0, 0, 0.3] } };
  if (nm === "move") return { ...B, bob: -Math.abs(s) * 1.5, rot: s * 0.03, paws: { n: [8 * s, 4 * Math.max(0, c), 0.4], f: [-8 * s, 4 * Math.max(0, -c), 0.4] }, hind: [-5 * s, 2 * Math.max(0, -c)], head: 0.05 };
  // 파고들기: 앞발이 번갈아 흙을 퍼냄 → 머리부터 가라앉음
  if (nm === "burrow") return { ...B, sink: t * 1.05, rot: 0.14 * t, piv: [112, G], head: 0.4, paws: { n: [12 * s, 6 * Math.max(0, c), 0.8], f: [-12 * s, 6 * Math.max(0, -c), 0.8] } };
  // 솟기: 땅에서 입을 벌리고 튀어나옴
  if (nm === "rise") return { ...B, sink: [0.8, 0.3, 0, 0, 0][f], bob: [0, -6, -10, -4, 0][f], rot: [-0.3, -0.35, -0.2, -0.05, 0][f], piv: [112, G], jaw: [0.6, 1, 1, 0.5, 0.1][f], rage: 1, head: -0.3, paws: { n: [10, 14, 1], f: [8, 12, 1] } };
  // 광석 뱉기: 고개를 들고 볼을 부풀림 → 앞으로 내밀며 뱉음
  if (nm === "spitW") return { ...B, head: L(0, -0.4, t), cheek: t, rot: -0.05 * t, jaw: 0.1, paws: { n: [-3 * t, 0, 0.3], f: [-3 * t, 0, 0.3] } };
  if (nm === "spit") return { ...B, head: [0.1, 0.25, 0.15, 0][f], cheek: [0.6, 0.1, 0, 0][f], jaw: [0.8, 1, 0.6, 0.2][f], rot: [0.04, 0.06, 0.03, 0][f], rage: 1 };
  // 벽 파고 돌진: 벽을 파고드는 동안 (앞발이 빠르게 움직임) → 굴 속을 달려 반대편 벽에서 튀어나옴
  if (nm === "biteW") return { ...B, head: L(0, -0.3, t), jaw: L(0.1, 0.9, t), rot: -0.04 * t, rage: 1, paws: { n: [-4 * t, 0, 0.5], f: [-4 * t, 0, 0.5] } };
  if (nm === "bite") return { ...B, head: [0.2, 0.3, 0.2, 0][f], jaw: [0.2, 0, 0, 0.2][f], rot: [0.06, 0.08, 0.04, 0][f], bob: [-1, -2, -1, 0][f], rage: 1, paws: { n: [10, 4, 0.8], f: [8, 4, 0.8] } };
  if (nm === "tunW") return { ...B, head: 0.3, rot: 0.06, paws: { n: [14 * s, 8 * Math.max(0, c) + 6, 1], f: [-14 * s, 8 * Math.max(0, -c) + 6, 1] }, rage: 1 };
  if (nm === "charge") return { ...B, head: 0.2, jaw: 0.4, rot: 0.04, bob: -Math.abs(s) * 2, paws: { n: [16 * s, 6, 1], f: [-16 * s, 6, 1] }, hind: [-8 * s, 3], rage: 1 };
  if (nm === "crash") return { ...B, head: [-0.3, -0.2, 0, 0.2, 0.1][f], rot: [-0.12, -0.08, 0, 0.04, 0][f], piv: [60, G], dizzy: 1, jaw: 0.3 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...B, head: -0.4 * k, jaw: k, rot: -0.08 * k, piv: [60, G], rage: f > 2, paws: { n: [6 * k, 10 * k, 0.4 + 0.6 * k], f: [4 * k, 8 * k, 0.4 + 0.6 * k] } }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...B, hurt: f === 0, dizzy: 1, bob: 8 * k, rot: 0.06 * k, head: 0.45 * k, jaw: 0.3, paws: { n: [6 * k, 0, 0.9], f: [6 * k, 0, 0.9] } }; }
  if (nm === "hurt") return { ...B, hurt: f === 0, head: -0.15, bob: -0.6 };
  if (nm === "die") {
    const k = Math.min(1, f / 8);
    return { ...B, hurt: f === 0, dizzy: f < 8, shut: f >= 9, bob: 10 * k, rot: L(0, -0.12, k), piv: [60, G], head: L(0, 0.6, k), jaw: f > 8 ? 0.4 : 0.6, paws: { n: [10 * k, 0, 1], f: [8 * k, 0, 1] }, shell: Math.max(sh, f > 4 ? 2 : sh) };
  }
  return B;
}
// 껍질 깨짐 단계 그림 ("_s1" · "_s2") — 오래 보이는 동작만
const SK = ["idle", "move", "kneel", "crash", "spitW", "spit"];
const ANIMS3 = Object.fromEntries(Object.entries(GRIM_ANIMS).flatMap(([k, v]) => (SK.includes(k) ? [[k, v], [k + "_s1", v], [k + "_s2", v]] : [[k, v]])));
export const pxGrim = {
  fw: Math.round(DW * GK), fh: Math.round(DH * GK), w: 110, h: 54,
  anims: ANIMS3,
  px(nm, f, n) {
    const m = nm.match(/^(.*)_s([12])$/), base = m ? m[1] : nm, sh = m ? +m[2] : 0;
    return grimFrame(grimPose(base, f, n, sh));
  },
};
