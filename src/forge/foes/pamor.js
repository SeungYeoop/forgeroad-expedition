// ④ 아워글래스 보스: 모래지기 아모르 — 등에 큰 모래시계를 진 사제 (키 ≈150px · 모래시계 꼭대기까지)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발끝 = 그림 맨 아래 줄
//   구조: 깊은 두건 (그늘 속 마른 얼굴 · 희미한 눈빛 · 잿빛 수염) · 겹겹 늘어진 사제복 (바닥에 끌림)
//         가슴에 엇갈려 맨 가죽 멜빵 → 등에 진 모래시계 (놋쇠 테 · 나무 기둥 넷 · 유리 두 알 · 흐르는 모래)
//         마른 손 · 모래가 흘러 굳은 굽은 칼 (모래 칼)
//   빛깔: 빛바랜 황토빛 사제복 · 놋쇠 · 짙은 나무 · 유리 · 모래 금빛
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const ROBE = mat([0x120c06, 0x24180c, 0x382614, 0x4c361e, 0x604628, 0x765834, 0x8c6c42], { tex: "cloth", amp: 0.55 });
const ROBEF = mat([0x080502, 0x120c06, 0x1e140a, 0x2a1c0e, 0x362414, 0x422e1a, 0x503820], { tex: "cloth", amp: 0.45 });
const INNER = mat([0x0a0806, 0x16120c, 0x241e14, 0x322a1c, 0x423826, 0x524630, 0x64563c], { tex: "cloth", amp: 0.5 });
const BRASS = mat([0x140c02, 0x2e1e06, 0x4c340e, 0x6c4c18, 0x8e6a26, 0xb08c3c, 0xd8b85e], { tex: "metal", amp: 0.5, dir: 0.3, spec: 1 });
const WOOD = mat([0x0a0604, 0x180e08, 0x26160c, 0x342012, 0x442a18, 0x56361e, 0x684426], { tex: "wood", amp: 0.6 });
const GLASS = mat([0x101614, 0x1e2a28, 0x30403c, 0x465a54, 0x60766e, 0x86a098, 0xc8dcd4], { tex: "glass", amp: 0.3, dir: 0.5, spec: 1 });
const SAND = mat([0x2a1a08, 0x4a3212, 0x6c4c1e, 0x8e682c, 0xae863e, 0xcaa254, 0xe4c072], { tex: "clay", amp: 0.5 });
const SKIN = mat([0x140c08, 0x26180e, 0x3a2616, 0x4e3420, 0x62442a, 0x765436, 0x8a6442], { tex: "skin", amp: 0.35 });
const HAIR = mat([0x18161a, 0x2a2828, 0x3e3c3a, 0x54524e, 0x6c6a64, 0x86847c, 0xa2a096], { tex: "fur", amp: 0.6 });
const LEATH = mat([0x0c0806, 0x1a110a, 0x281a10, 0x382416, 0x48301c, 0x5a3c24, 0x6c4a2c], { tex: "leather", amp: 0.5 });

export const AK = 0.8;
const DW = 260, DH = 210, G = DH - 1, AX = 118, OY = 30;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · lean · crouch · step(발 벌림) · sA [어깨, 팔꿈치] 칼 팔 · oA 빈 손 팔 · blade 칼 각 · open 빈 손 펼침
//    top 위 알 모래 양(0~1) · tilt 모래시계 기울기 · flow 모래 흐름 · robe 자락 날림 · eyes · shut · hurt · glow(모래빛)
export function amorFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? AK, ax: AX });
  const cr = p.crouch ?? 0, b = (p.bob ?? 0) + cr * 12, ln = p.lean ?? 0;
  const hipY = 108 + OY + b;
  const R0 = rotp([AX, hipY], ln * 0.3);
  const T = (x, y) => R0([x, y + OY + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + ln * 0.3);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const rf = p.robe ?? 0.2, st = p.step ?? 0;
  // ── 등에 진 모래시계 (몸 뒤) ──
  const hc = [AX - 22, 34], tilt = (p.tilt ?? 0) - 0.12;
  const HR = rotp(hc, tilt), H = (x, y) => T(...HR([hc[0] + x, hc[1] + y]));
  const top = p.top ?? 0.5;
  // 기둥 넷 (먼 쪽 둘은 어둡게)
  for (const [x, far] of [[-20, 1], [16, 1]]) S.add(capF(H(x, -46), H(x, 46), 2.6, 2.6), WOOD, { h: 3 });
  // 유리 두 알
  const bulb = (sgn) => (x, y) => { const q = [hc[0], hc[1]]; void q; const yy = sgn * y; return yy > 2 && yy < 42 && Math.abs(x) < 3 + Math.sin(Math.min(1, (yy - 2) / 36) * Math.PI * 0.85) * 18; };
  const inH = (f) => (X, Y) => { const [x0, y0] = T(hc[0], hc[1]), c = Math.cos(-tilt), s = Math.sin(-tilt), dx = X - x0, dy = Y - y0; return f(dx * c - dy * s, dx * s + dy * c); };
  S.add(inH(U(bulb(-1), bulb(1))), GLASS, { lift: 2, h: 5, keepMat: !0 });
  // 모래: 위 알 (top 만큼) · 아래 알 (1 - top) — 쌓인 면은 수평으로
  const sandIn = (sgn, amt) => inH((x, y) => bulb(sgn)(x, y) && (sgn < 0 ? y > -2 - amt * 36 : y > 40 - (1 - amt) * 30 && y < 42));
  top > 0.03 && S.add(sandIn(-1, top), SAND, { lift: 3, h: 3 });
  top < 0.97 && S.add(sandIn(1, top), SAND, { lift: 3, h: 3 });
  (p.flow ?? 1) > 0 && top > 0.03 && S.add(capF(H(0, -2), H(0, 38 - (1 - top) * 26), 0.8, 0.8), SAND, { lift: 4, h: 1 });
  // 놋쇠 위아래 판 · 가운데 띠
  for (const y of [-46, 46]) S.add(capF(H(-26, y), H(22, y), 3.4, 3.4), BRASS, { lift: 4, h: 4 });
  S.add(capF(H(-6, 0), H(6, 0), 2, 2), BRASS, { lift: 5, h: 2 });
  for (const x of [-26, 22]) for (const y of [-46, 46]) S.add(ellR(...H(x, y), 3.4, 3.4), BRASS, { lift: 6, h: 3 });
  // 가까운 쪽 기둥 둘
  for (const x of [-12, 22]) S.add(capF(H(x, -44), H(x, 44), 2.8, 2.8), WOOD, { lift: 6, h: 4 });
  // ── 먼 쪽 자락 · 먼 팔 ──
  S.add(Pl([[AX - 22, 60], [AX - 4, 60], [AX - 8, 140], [AX - 30 - rf * 14, 178 - rf * 4], [AX - 40 - rf * 16, 176 - rf * 6], [AX - 30, 110]]), ROBEF, { h: 5, prof: "flat" });
  const oA = p.oA ?? [0.2, 0.5];
  const shF = [AX - 4, 62], elF = [shF[0] + Math.sin(oA[0]) * 24, shF[1] + Math.cos(oA[0]) * 24], whF = [elF[0] + Math.sin(oA[0] + oA[1]) * 22, elF[1] + Math.cos(oA[0] + oA[1]) * 22];
  // ── 사제복: 어깨에서 바닥까지 벌어지는 긴 옷 ──
  const hem = 178 - cr * 4;
  S.add(Pl([[AX - 22, 56], [AX + 18, 56], [AX + 26, 92], [AX + 34 + st * 0.4, hem - 6], [AX + 38 + st * 0.6, hem], [AX - 36, hem], [AX - 34, hem - 10], [AX - 28, 92]]), ROBE, { h: 14 });
  S.add(E(AX + 2, 76, 20, 20), ROBE, { blend: 6, h: 6 });
  S.add(E(AX - 2, 60, 22, 9), ROBE, { blend: 4, h: 4 });
  // 겹친 앞자락 · 세로 주름
  S.add(Pl([[AX + 4, 100], [AX + 20, 98], [AX + 28 + st * 0.5, hem], [AX + 6, hem]]), INNER, { lift: 3, h: 3, prof: "flat" });
  for (const [x0, x1] of [[-14, -20], [-4, -8], [8, 12], [16, 22]]) S.carve(C([AX + x0, 104], [AX + x1, hem - 4], 0.9, 1.4), 1.2);
  // 자락 끝 해진 가장자리
  for (let i = 0; i < 7; i++) { const x = AX - 28 + i * 9; S.carve(polyF([T(x, hem + 1), T(x + 4, hem - 4 - (i % 3) * 2), T(x + 8, hem + 1)]), 2); }
  // 발끝 (옷자락 아래로)
  S.add(E(AX + 22 + st, hem + 1, 8, 3), LEATH, { lift: 4, h: 3 });
  // 허리 끈 · 늘어진 매듭 · 매단 작은 모래주머니
  S.add(Pl([[AX - 20, 98], [AX + 20, 96], [AX + 20, 102], [AX - 20, 104]]), LEATH, { lift: 5, h: 2 });
  S.add(C([AX + 8, 102], [AX + 6, 124], 2.2, 1.4), LEATH, { lift: 6, h: 2 });
  S.add(E(AX - 10, 112, 5, 7), LEATH, { lift: 5, h: 4 });
  S.add(C([AX - 10, 104], [AX - 10, 106], 2.4, 2.4), SAND, { lift: 7, h: 2 });
  // 멜빵 (어깨에서 엇갈려 허리로)
  S.add(Pl([[AX - 12, 58], [AX - 4, 58], [AX + 18, 96], [AX + 12, 98]]), LEATH, { lift: 6, h: 2 });
  S.add(E(AX + 4, 76, 3, 3), BRASS, { lift: 8, h: 2 });
  // ── 두건 · 얼굴 ──
  const hd = [AX + 8, 40];
  S.add(E(hd[0] - 4, hd[1] + 2, 19, 21, -0.1), ROBE, { h: 12, lift: 2 });
  S.add(Pl([[hd[0] - 16, hd[1] - 10], [hd[0] + 4, hd[1] - 18], [hd[0] + 16, hd[1] - 6], [hd[0] + 14, hd[1] + 6]]), ROBE, { lift: 4, h: 4 });
  // 두건 안 그늘
  S.add(Pl([[hd[0] + 2, hd[1] - 8], [hd[0] + 15, hd[1] - 4], [hd[0] + 15, hd[1] + 14], [hd[0] + 4, hd[1] + 18]]), INNER, { lift: 1, h: 2, keepMat: !0 });
  // 마른 얼굴 (코 · 광대 · 꺼진 눈두덩)
  S.add(E(hd[0] + 9, hd[1] + 2, 6, 8), SKIN, { lift: 3, h: 4 });
  S.add(capF(T(hd[0] + 12, hd[1] - 1), T(hd[0] + 16, hd[1] + 5), 1.8, 1.4), SKIN, { lift: 5, h: 2 });
  S.carve(E(hd[0] + 11, hd[1] - 2, 2.4, 1.6), 2);
  S.carve(C([hd[0] + 6, hd[1] + 4], [hd[0] + 9, hd[1] + 8], 0.8, 0.6), 1);
  // 잿빛 수염 (가슴까지 가늘게)
  S.add(Pl([[hd[0] + 4, hd[1] + 8], [hd[0] + 15, hd[1] + 8], [hd[0] + 14, hd[1] + 22], [hd[0] + 9, hd[1] + 36], [hd[0] + 6, hd[1] + 22]]), HAIR, { lift: 5, h: 3 });
  for (const x of [7, 10, 13]) S.carve(C([hd[0] + x, hd[1] + 12], [hd[0] + x - 1, hd[1] + 28], 0.5, 0.4), 1);
  // 두건 가장자리 (얼굴을 감싸는 두꺼운 테)
  S.add(capF(T(hd[0] + 3, hd[1] - 14), T(hd[0] + 14, hd[1] - 7), 2.6, 2.2), ROBE, { lift: 6, h: 3 });
  // ── 빈 손 팔 (먼 쪽 · 앞으로 내밀면 몸 위) ──
  const frontO = oA[0] > 0.9;
  const armO = () => {
    S.add(U(C(shF, elF, 7, 6), C(elF, whF, 6.5, 5.5)), frontO ? ROBE : ROBEF, { lift: frontO ? 8 : 0, h: 5 });
    S.add(E(whF[0], whF[1], 4, 4.5), SKIN, { lift: frontO ? 10 : 1, h: 3 });
    if (p.open) for (const a of [-0.5, 0, 0.5]) S.add(C(whF, [whF[0] + Math.sin(oA[0] + oA[1] + a) * 8, whF[1] + Math.cos(oA[0] + oA[1] + a) * 8], 1.3, 1), SKIN, { lift: frontO ? 11 : 2, h: 1 });
  };
  frontO || armO();
  // ── 칼 팔 ──
  const sA = p.sA ?? [0.3, 0.6];
  const sh = [AX + 6, 64], el = [sh[0] + Math.sin(sA[0]) * 25, sh[1] + Math.cos(sA[0]) * 25], wr = [el[0] + Math.sin(sA[0] + sA[1]) * 22, el[1] + Math.cos(sA[0] + sA[1]) * 22];
  // 넓은 소매 (팔꿈치에서 늘어짐)
  S.add(U(C(sh, el, 8, 8), C(el, [lerp(el[0], wr[0], 0.6), lerp(el[1], wr[1], 0.6)], 8, 9)), ROBE, { lift: 8, h: 6 });
  S.add(C([lerp(el[0], wr[0], 0.5), lerp(el[1], wr[1], 0.5)], wr, 3.5, 3), SKIN, { lift: 9, h: 3 });
  // 모래 칼: 굽은 날 · 끝으로 갈수록 모래가 흩날려 흐려짐
  const ba = sA[0] + sA[1] + (p.blade ?? -1.2), dir = [Math.sin(ba), Math.cos(ba)], nrm = [dir[1], -dir[0]];
  S.add(capF(T(wr[0] - dir[0] * 9, wr[1] - dir[1] * 9), T(wr[0] + dir[0] * 5, wr[1] + dir[1] * 5), 2, 2), WOOD, { lift: 10, h: 2 });
  S.add(capF(T(wr[0] + dir[0] * 5 - nrm[0] * 6, wr[1] + dir[1] * 5 - nrm[1] * 6), T(wr[0] + dir[0] * 5 + nrm[0] * 6, wr[1] + dir[1] * 5 + nrm[1] * 6), 1.8, 1.8), BRASS, { lift: 11, h: 2 });
  const bl = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, L0 = 6 + u * 70, cv = u * u * 14, w = (2.6 + Math.sin(u * Math.PI * 0.8) * 3.4) * (u > 0.86 ? (1 - u) * 7 : 1);
    const cx = wr[0] + dir[0] * L0 + nrm[0] * cv, cy = wr[1] + dir[1] * L0 + nrm[1] * cv;
    bl.push([[cx - nrm[0] * w * 0.4, cy - nrm[1] * w * 0.4], [cx + nrm[0] * w, cy + nrm[1] * w]]);
  }
  S.add(polyF([...bl.map((q) => T(...q[0])), ...bl.map((q) => T(...q[1])).reverse()]), SAND, { lift: 12, h: 3, prof: "sharp" });
  // 날을 따라 흐르는 결
  for (const u of [0.25, 0.5, 0.75]) { const q = bl[Math.round(u * 12)]; S.carve(capF(T(...q[0]), T(lerp(q[0][0], q[1][0], 0.6), lerp(q[0][1], q[1][1], 0.6)), 0.5, 0.5), 1); }
  S.add(E(wr[0], wr[1], 4.5, 4.5), SKIN, { lift: 13, h: 3 });
  frontO && armO();
  // ── 눈빛 (두건 그늘 속) ──
  if (!p.shut) {
    const [ex, ey] = T(hd[0] + 11, hd[1] - 2);
    S.decal(ex, ey, p.eyes ? 0xffe8a0 : 0xc8a050), S.decal(ex + 1, ey, p.eyes ? 0xffd070 : 0x8a6a30);
  }
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const T2 = Math.PI * 2, L = lerp;
export const AMOR_ANIMS = {
  idle: [8, 5], move: [8, 9],
  cutW: [4, 9, !1], cut: [4, 16, !1],
  slowW: [5, 9, !1], slow: [4, 10, !1],
  rewW: [6, 12, !1],
  flipW: [6, 9, !1], flip: [6, 12, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
// top: 지금 위 알 모래 양 — 뒤집기 전후로 뒤바뀜 (방이 뒤집히는 것과 맞춤)
export function amorPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  if (nm === "idle") return { bob: s * 0.5, sA: [0.3, 0.5], blade: -1.3 + s * 0.03, oA: [0.2, 0.5], robe: 0.15 + s * 0.05, top: 0.55 };
  if (nm === "move") return { bob: -Math.abs(s) * 1.4, lean: 0.12, step: s * 8, sA: [0.4, 0.4], blade: -1.4, oA: [0.1 - s * 0.15, 0.5], robe: 0.35 + c * 0.1, top: 0.55 };
  if (nm === "cutW") return { crouch: 0.3 * t, lean: -0.1 * t, sA: [L(0.3, -1.0, t), L(0.5, 1.6, t)], blade: L(-1.3, -0.3, t), oA: [0.5 * t, 0.3], step: 6 * t, eyes: 1, robe: 0.3, top: 0.55 };
  if (nm === "cut") return { crouch: 0.3, lean: [0.4, 0.5, 0.45, 0.35][f], step: 14, sA: [[1.0, 2.2, 2.5, 2.4][f], [1.0, 0.2, 0, 0.1][f]], blade: [-0.6, 0, 0.3, 0.3][f], oA: [-0.5, 0.5], eyes: 1, robe: 0.8, top: 0.55 };
  // 느려지는 구역: 빈 손을 앞으로 펴고 모래를 흘림
  if (nm === "slowW") return { sA: [0.2, 0.5], blade: -1.3, oA: [L(0.2, 1.5, t), L(0.5, 0.1, t)], open: 1, eyes: t > 0.5, lean: 0.1 * t, robe: 0.3, top: 0.55 };
  if (nm === "slow") return { sA: [0.2, 0.5], blade: -1.3, oA: [1.5 + s * 0.05, 0.1], open: 1, eyes: 1, lean: 0.1, robe: 0.4 + s * 0.1, top: 0.55 - t * 0.1 };
  // 되감기: 모래시계가 거꾸로 흐름(위 알이 다시 참) · 몸을 젖힘
  if (nm === "rewW") return { sA: [L(0.3, 0.8, t), 0.4], blade: -1.6, oA: [L(0.2, 2.6, t), 0.2], open: 1, lean: -0.2 * t, eyes: 1, top: L(0.45, 0.8, t), flow: 0, robe: 0.5, tilt: -0.1 * t };
  // 뒤집기: 모래시계를 머리 위로 들어 돌림 → 위 · 아래가 바뀜
  if (nm === "flipW") return { sA: [L(0.3, 2.6, t), L(0.5, 0.3, t)], blade: L(-1.3, -2.2, t), oA: [L(0.2, 2.8, t), 0.2], crouch: 0.2 * t, tilt: t * 0.5, top: 0.2, eyes: t > 0.5, robe: 0.3 };
  if (nm === "flip") return { sA: [2.6, 0.3], blade: -2.2, oA: [2.8, 0.2], tilt: 0.5 + [0.6, 1.3, 2.0, 2.6, 3.0, 3.14][f], top: 0.2, flow: 0, eyes: 1, robe: 0.6, lean: [0, 0.1, 0.15, 0.1, 0.05, 0][f] };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { sA: [0.3 + k * 2.0, 0.5 - k * 0.2], blade: -1.3 + k * 0.8, oA: [0.2 + k * 2.2, 0.3], open: k > 0.3, robe: 0.3 + k * 0.5, eyes: f > 2, lean: -0.15 * k, top: 0.55 }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, crouch: 1.4 * k, lean: 0.4 * k, sA: [1.2, 1.0], blade: -2.4, oA: [0.6, 0.4], shut: f > 1, top: 0.1, flow: 0, robe: 0.1 }; }
  if (nm === "hurt") return { hurt: f === 0, lean: -0.2, sA: [0.1, 0.6], blade: -1.2, oA: [0.6, 0.6], robe: 0.5, top: 0.55 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, shut: f > 8, crouch: 1.8 * k, lean: L(-0.2, 0.6, k), sA: [L(0.3, 1.6, k), 0.8], blade: L(-1.3, -2.5, k), oA: [0.6 * k, 0.4], robe: 0.5 - 0.4 * k, top: L(0.5, 0, k), tilt: 0.6 * k }; }
  return {};
}
export const pxAmor = {
  fw: Math.round(DW * AK), fh: Math.round(DH * AK), w: 44, h: 118,
  anims: AMOR_ANIMS,
  px: (nm, f, n) => amorFrame(amorPose(nm, f, n)),
};
