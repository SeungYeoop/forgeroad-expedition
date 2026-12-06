// ④ 스톤브리지 보스: 다리지기 오른 — 무너진 다리의 돌로 된 거인 (키 ≈180px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥 = 그림 맨 아래 줄
//   구조: 다리 기둥 같은 두 다리 → 아치가 뚫린 몸통(배를 다리 아치가 관통, 아치 밑으로 하늘이 보임)
//         → 넓은 어깨(난간 돌) → 쐐기돌 머리(눈 틈 둘에서 등불 빛) → 돌덩이 팔 · 바위 주먹
//   표지: 깎은 돌 줄눈(엇갈린 벽돌 쌓기) · 담쟁이와 이끼 · 어깨에 걸린 녹슨 쇠사슬과 등불 · 가슴에 박힌 쇠고리 ·
//         등에 붙은 부서진 난간과 나무 판자 조각 · 금 간 자리에서 새는 등불 빛
import { sculpt, mat, ellR, capF, polyF, U, lerp } from "./px3.js";
import { flash } from "./pgm2.js";

const STONE = mat([0x0e0c0a, 0x221e1a, 0x38322c, 0x504840, 0x6a6056, 0x857a6e, 0xa49888], { tex: "stone", amp: 0.8 });
const STONEF = mat([0x0a0908, 0x18150f, 0x26221c, 0x342e27, 0x423a32, 0x50473d, 0x50473d], { tex: "stone", amp: 0.7 });
const STONEL = mat([0x14120f, 0x2c2822, 0x463f37, 0x625950, 0x7e7468, 0x9c9082, 0xbcb0a0], { tex: "stone", amp: 0.9 });
const MOSS = mat([0x0a1208, 0x16260e, 0x223c14, 0x30501a, 0x40641f, 0x557a28, 0x6e9234], { tex: "fur", amp: 1.6, dir: 1.5 });
const IVY = mat([0x081006, 0x10200a, 0x1a3410, 0x264a16, 0x34601c, 0x467826, 0x5c9030], { tex: "leaf", amp: 0.9 });
const IRON = mat([0x0a0806, 0x1c1410, 0x30221a, 0x4a3424, 0x664830, 0x7e5c3e, 0x9a7454], { tex: "metal", amp: 0.8 });
const WOOD = mat([0x120a06, 0x26160c, 0x3a2614, 0x523a1e, 0x6c4e28, 0x886636, 0xa8824a], { tex: "wood", amp: 1, dir: 0 });
const GLOW = mat([0x3a1a04, 0x7a3a08, 0xb86010, 0xe08a20, 0xf8b040, 0xffd070, 0xfff0b8]);

export const OK = 0.84;
const DW = 262, DH = 262, G = DH - 1, OY = 32; // OY: 머리 위로 든 팔 · 판이 들어갈 여백 (설계 좌표는 바닥 229 기준)
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · rot 몸 기울기(+ = 앞으로 숙임) · piv · head 고개 · arms {n, f: [어깨 각, 팔꿈치 각]} (각 0 = 아래로 늘어뜨림, + = 앞으로 듦)
//    legs {n, f: [앞뒤, 들림]} · glow 눈빛 세기 · slab 머리 위로 든 다리 판(0/1) · boulder 앞에 굴릴 바위(0/1, 손 위치)
//    crack 금 간 정도(0~2) · crumble 무너짐(0~1, 죽음) · hurt · dizzy
export function ornFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? OK, ax: 100 }), b = p.bob ?? 0;
  const BL = (c) => mat([0x101010, c, c, c, c, c, c]);
  const M = p.block
    ? { st: BL(0x857a6e), stF: BL(0x504840), stL: BL(0xa49888), moss: BL(0x60a040), ivy: BL(0x3a8a2a), iron: BL(0x7e5c3e), wood: BL(0x9a7040), glow: BL(0xffc060) }
    : { st: STONE, stF: STONEF, stL: STONEL, moss: MOSS, ivy: IVY, iron: IRON, wood: WOOD, glow: GLOW };
  const cr = p.crumble ?? 0;
  const R0 = rotp(p.piv ?? [100, G], p.rot ?? 0), A = p.rot ?? 0;
  // 무너짐: 위쪽 돌일수록 많이 내려앉고 옆으로 흩어짐
  const T = (x, y) => { const q = R0([x, y + b + OY]); if (!cr) return q; const h = Math.max(0, (G - q[1]) / G); return [q[0] + (x - 100) * cr * h * 0.35, q[1] + cr * h * h * 90]; };
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  // 줄눈: 엇갈린 벽돌 쌓기 (몸에 붙은 좌표로)
  const mortar = (f, bw = 13, bh = 8, ox = 0, oy = 0) => {
    if (p.block) return;
    const inv = rotp(p.piv ?? [100, G], -(p.rot ?? 0));
    S.carve((x, y) => {
      if (!f(x, y)) return !1;
      const q = inv([x, y]), yy = q[1] - b - OY - oy, row = Math.floor(yy / bh), xx = q[0] - ox + (row & 1 ? bw / 2 : 0);
      const fy = yy - row * bh, fx = xx - Math.floor(xx / bw) * bw;
      return fy < 1 || fx < 1;
    }, 1.2, !1);
  };
  const shapeAt = (pts) => { const P = pts.map((q) => T(...q)); return polyF(P); };

  // ── 팔: 어깨 → 팔꿈치 → 주먹. 돌덩이를 이은 긴 팔 (늘어뜨리면 주먹이 땅 가까이) ──
  const block = (a, c, w) => { const d = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...d) || 1, n = [-d[1] / l, d[0] / l]; return polyF([[a[0] + n[0] * w, a[1] + n[1] * w], [c[0] + n[0] * w * 0.85, c[1] + n[1] * w * 0.85], [c[0] - n[0] * w * 0.85, c[1] - n[1] * w * 0.85], [a[0] - n[0] * w, a[1] - n[1] * w]]); };
  const arm = (far) => {
    const [sa, ea] = (p.arms ?? {})[far ? "f" : "n"] ?? [0.05, 0.1];
    const sh = far ? [104, 80] : [124, 86];
    const L1 = 50, L2 = 50;
    const sp = T(...sh);
    const a1 = Math.PI / 2 - sa - 0.12 + A, el = [sp[0] + Math.cos(a1) * L1, sp[1] + Math.sin(a1) * L1];
    const a2 = a1 - ea - 0.1, hd = [el[0] + Math.cos(a2) * L2, el[1] + Math.sin(a2) * L2];
    const m = far ? M.stF : M.st, lv = far ? 0 : 26;
    S.add(block(sp, el, far ? 12 : 14), m, { lift: lv, h: 10, prof: "flat" });
    S.add(block(el, hd, far ? 11 : 13), m, { lift: lv + 1, h: 10, prof: "flat" });
    S.add(ellR(el[0], el[1], 12, 11), m, { lift: lv + 2, h: 8 }); // 팔꿈치 돌
    S.add(ellR(sp[0], sp[1], 17, 16), m, { lift: lv + 1, h: 10 }); // 어깨 돌
    // 주먹: 바위 덩이 · 마디 넷
    S.add(ellR(hd[0], hd[1] + 3, 17, 15, a2), m, { lift: lv + 3, h: 12 });
    if (!p.block) {
      for (let k = 0; k < 4; k++) S.carve(capF([hd[0] - 11 + k * 7, hd[1] - 6], [hd[0] - 10 + k * 7, hd[1] + 12], 0.6, 0.5), 1.4, !1);
      for (const q of [lerp(sp, el, 0.5), lerp(el, hd, 0.5)]) S.carve(capF([q[0] - 13, q[1] - 1], [q[0] + 13, q[1] + 1], 0.6, 0.6), 1.3, !1);
      !far && S.tone(ellR(sp[0] + 3, sp[1] - 6, 9, 5), 0.1);
      !far && S.paint((x, y) => Math.hypot(x - sp[0], y - sp[1] + 12) < 9 && Math.sin(x * 0.8) + Math.sin(x * 0.3 + y) > -0.2, M.moss);
    }
    return { sp, el, hd };
  };
  arm(!0);

  // ── 다리: 다리 교각 둘 (뒤 · 앞) · 그 사이가 아치 ──
  const lg = { n: [0, 0], f: [0, 0], ...(p.legs ?? {}) };
  const pier = (front) => {
    const [o, lift] = front ? lg.n : lg.f, cx0 = front ? 128 : 74, x = cx0 + o, fy = G - lift, hip = T(cx0, 146);
    S.add(polyF([[hip[0] - 16, hip[1]], [hip[0] + 16, hip[1]], [x + 17, fy - 12], [x + 21, fy], [x - 21, fy], [x - 17, fy - 12]]), M.st, { lift: 4, h: 12, prof: "flat" });
    S.add(polyF([[x - 22, fy - 13], [x + 22, fy - 13], [x + 24, fy], [x - 24, fy]]), M.stL, { lift: 6, h: 8, prof: "flat" }); // 받침돌
    mortar((xx, yy) => yy > hip[1] + 2 && yy < fy - 14 && Math.abs(xx - lerp(hip, [x, fy], (yy - hip[1]) / Math.max(1, fy - hip[1]))[0]) < 15, 12, 9, x - 6, 0);
    if (!p.block) S.paint((xx, yy) => yy > fy - 18 && yy < fy - 13 && Math.abs(xx - x) < 22 && Math.sin(xx * 0.9) > 0, M.moss);
  };
  pier(!1), pier(!0);
  // 허리띠: 두 교각을 잇는 아치 받침 (홍예 · 쐐기돌) — 아치 밑은 비어 하늘이 보인다
  S.add(Pl([[54, 124], [148, 120], [150, 150], [52, 152]]), M.st, { lift: 8, h: 12, prof: "flat" });
  const ac = T(101, 158), ar = 21;
  S.carve((x, y) => Math.hypot(x - ac[0], (y - ac[1]) * 0.9) < ar && y < ac[1] + 30, 40, !1);
  if (!p.block) {
    for (let k = 0; k <= 8; k++) { const a = Math.PI + (k / 8) * Math.PI, q0 = [ac[0] + Math.cos(a) * ar, ac[1] + Math.sin(a) * ar / 0.9], q1 = [ac[0] + Math.cos(a) * (ar + 9), ac[1] + Math.sin(a) * (ar + 9) / 0.9]; S.carve(capF(q0, q1, 0.5, 0.5), 1.3, !1); }
    const kq = [ac[0], ac[1] - ar / 0.9 - 4];
    S.add(polyF([[kq[0] - 5, kq[1] - 6], [kq[0] + 5, kq[1] - 6], [kq[0] + 3.5, kq[1] + 5], [kq[0] - 3.5, kq[1] + 5]]), M.stL, { lift: 22, h: 3, prof: "flat" }); // 쐐기돌
    mortar((x, y) => { const tp = T(0, 124)[1], bt = T(0, 150)[1]; return y > tp && y < bt && Math.hypot(x - ac[0], (y - ac[1]) * 0.9) > ar + 9; }, 14, 9, 3, 2);
  }

  // ── 몸통: 구부정하게 앞으로 솟은 어깨 덩이 (돌을 쌓아 둥글게) ──
  S.add(U(E(96, 104, 48, 30, -0.15), E(118, 82, 34, 28, -0.3), E(78, 96, 30, 24, 0.2)), M.st, { h: 22, prof: "round", lift: 6 });
  S.add(E(124, 74, 24, 18, -0.4), M.st, { blend: 6, h: 6 }); // 어깨 혹
  if (!p.block) {
    mortar((x, y) => { const c = T(98, 98); return Math.hypot((x - c[0]) / 50, (y - c[1]) / 36) < 0.95; }, 15, 10, 4, 3);
    S.tone(E(110, 72, 30, 8, -0.3), 0.1);
    S.tone(E(92, 124, 40, 6), -0.15);
    // 가슴 쇠고리 · 금(등불 빛이 샘)
    const rg = T(132, 100);
    S.add(ellR(rg[0], rg[1], 5, 5), M.iron, { lift: 30, h: 2 }).carve(ellR(rg[0], rg[1], 2.6, 2.6), 4, !1);
    const ck = p.crack ?? 0;
    for (let k = 0; k <= ck; k++) {
      const pts = [[112, 80], [106, 92], [113, 101], [108, 114]].map((q) => T(q[0] - k * 24, q[1] + k * 4));
      for (let i = 0; i < pts.length - 1; i++) S.add(capF(pts[i], pts[i + 1], 1.1, 0.9), M.glow, { lift: 30, h: 0.4, prof: "flat" });
    }
    // 이끼 (어깨 위) · 담쟁이 (등에서 늘어짐)
    S.paint((x, y) => { const c = T(108, 70); return Math.hypot((x - c[0]) / 34, (y - c[1]) / 9) < 1 && Math.sin(x * 0.7) + Math.sin(x * 0.21 + y * 0.3) > -0.5; }, M.moss);
    for (const [x0, y0, l] of [[60, 92, 44], [70, 84, 30], [84, 78, 22]]) {
      const a = T(x0, y0);
      for (let t = 0; t < l; t += 3) S.add(ellR(a[0] + Math.sin(t * 0.4) * 3, a[1] + t, 2.6, 1.7, Math.sin(t) * 0.6), M.ivy, { lift: 30, h: 0.8 });
    }
  }
  // 등: 부서진 난간 기둥 둘 · 판자 조각 (등에 붙은 다리 잔해)
  S.add(Pl([[62, 80], [69, 78], [66, 52], [59, 54]]), M.stF, { lift: 2, h: 4 });
  S.add(Pl([[82, 70], [89, 68], [88, 48], [81, 50]]), M.stF, { lift: 2, h: 4 });
  S.add(Pl([[54, 62], [94, 54], [95, 58], [55, 67]]), M.wood, { lift: 3, h: 2 });

  // ── 머리: 쐐기돌 (어깨 사이에 낮게 파묻힘) · 눈 틈 둘 ──
  const hd = p.head ?? 0, NK = [140, 80];
  const hq = (x, y) => rotp(T(...NK), hd * 0.4)(T(x, y));
  S.add(polyF([[130, 52], [158, 54], [154, 84], [134, 84]].map((q) => hq(...q))), M.stL, { lift: 24, h: 12, prof: "flat" });
  if (!p.block) {
    S.carve(polyF([[130, 52], [158, 54], [157, 58], [131, 56]].map((q) => hq(...q))), 1, !1);
    const g = p.glow ?? 0.6;
    for (const ex of [140, 151]) {
      const q0 = hq(ex - 3, 66), q1 = hq(ex + 3, 67);
      S.carve(capF(q0, q1, 1.6, 1.6), 3, !1);
      S.add(capF(q0, q1, 1.1, 1.1), M.glow, { lift: 34, h: 0.3 });
      g > 0.8 && S.tone(ellR((q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2, 5, 3), 0.15);
    }
    S.carve(capF(hq(138, 76), hq(154, 77), 0.7, 0.7), 1.6, !1);
    S.paint((x, y) => { const q = hq(144, 53); return Math.abs(y - q[1]) < 2.5 && Math.abs(x - q[0]) < 14 && Math.sin(x * 0.9) > -0.3; }, M.moss);
  }
  // 어깨에 걸친 쇠사슬 · 등불
  if (!p.block) {
    const c0 = T(126, 70), c1 = T(70, 112);
    for (let t = 0; t <= 1; t += 0.06) { const q = lerp(c0, c1, t), y = q[1] + Math.sin(t * Math.PI) * 7; S.add(ellR(q[0], y, 2.2, 1.4, (Math.round(t * 16) % 2) * 1.57), M.iron, { lift: 32, h: 1 }); }
    const lp = T(70, 112);
    S.add(polyF([[lp[0] - 4, lp[1]], [lp[0] + 4, lp[1]], [lp[0] + 3, lp[1] + 9], [lp[0] - 3, lp[1] + 9]]), M.iron, { lift: 33, h: 2 });
    S.add(ellR(lp[0], lp[1] + 5, 2, 3), M.glow, { lift: 35, h: 1 });
  }
  // ── 머리 위로 든 다리 판 (던지기) ──
  if (p.slab) {
    const hn = p.slabAt ?? [120, 22];
    S.add(polyF([[hn[0] - 38, hn[1] - 8], [hn[0] + 38, hn[1] - 10], [hn[0] + 40, hn[1] + 6], [hn[0] - 36, hn[1] + 8]]), M.stL, { lift: 40, h: 8, prof: "flat" });
    if (!p.block) {
      for (let k = -2; k <= 2; k++) S.carve(capF([hn[0] + k * 15, hn[1] - 9], [hn[0] + k * 15, hn[1] + 7], 0.5, 0.5), 1.2, !1);
      S.paint((x, y) => Math.abs(y - (hn[1] - 8)) < 2 && Math.abs(x - hn[0]) < 37, M.moss);
    }
  }
  // ── 가까운 팔 ──
  arm(!1);
  const out = S.render({ debug: p.debug, rim: !p.block });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
export const ORN_ANIMS = {
  idle: [8, 5], move: [8, 7],
  slamW: [5, 7, !1], slam: [4, 14, !1], stuck: [4, 6],
  rollW: [5, 8, !1], roll: [4, 12, !1],
  pullW: [6, 7, !1], lift: [4, 8, !1], throw: [5, 14, !1],
  roar: [8, 8, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function ornPose(nm, f, n, ck = 0) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  const B = { crack: ck };
  if (nm === "idle") return { ...B, bob: s * 0.6, arms: { n: [0.05 + s * 0.02, 0.1], f: [0.05 - s * 0.02, 0.1] }, glow: 0.5 + 0.2 * Math.max(0, s) };
  if (nm === "move") return { ...B, bob: -Math.abs(s) * 2, rot: s * 0.02, legs: { n: [10 * s, 6 * Math.max(0, c)], f: [-10 * s, 6 * Math.max(0, -c)] }, arms: { n: [-0.25 * s, 0.15], f: [0.25 * s, 0.15] } };
  // 팔 내려찍기: 두 팔을 머리 위로 → 앞 땅을 내려침 (팔이 땅에 박혀 잠깐 못 뺌)
  if (nm === "slamW") return { ...B, arms: { n: [L(0.1, 2.9, t), L(0.1, 0.4, t)], f: [L(0.1, 2.8, t), L(0.1, 0.4, t)] }, rot: L(0, -0.08, t), head: -0.2 * t, glow: 0.6 + t * 0.4, bob: -t * 2 };
  if (nm === "slam") return { ...B, arms: { n: [[2.4, 0.3], [1.6, 0.1], [1.0, -0.2], [0.9, -0.25]][f], f: [[2.3, 0.3], [1.5, 0.1], [0.95, -0.2], [0.85, -0.25]][f] }, rot: [0, 0.12, 0.22, 0.24][f], head: 0.3, glow: 1, bob: [0, 2, 5, 6][f] };
  if (nm === "stuck") return { ...B, arms: { n: [0.9, -0.25], f: [0.85, -0.25] }, rot: 0.24 + s * 0.01, bob: 6, head: 0.35, glow: 0.4, dizzy: 1 };
  // 돌 굴리기: 웅크려 바위를 안음 → 앞으로 밀어 굴림
  if (nm === "rollW") return { ...B, arms: { n: [L(0.1, 0.9, t), L(0.1, 0.9, t)], f: [L(0.1, 0.85, t), L(0.1, 0.9, t)] }, rot: L(0, 0.18, t), bob: 8 * t, legs: { n: [6 * t, 0], f: [-10 * t, 0] }, head: 0.2 * t, glow: 0.8 };
  if (nm === "roll") return { ...B, arms: { n: [[0.9, 0.9], [1.2, 0.5], [1.5, 0.1], [1.4, 0]][f], f: [[0.85, 0.9], [1.1, 0.5], [1.4, 0.1], [1.3, 0]][f] }, rot: [0.18, 0.2, 0.16, 0.08][f], bob: [8, 6, 3, 1][f], legs: { n: [[6, 0], [10, 0], [14, 0], [10, 0]][f], f: [-10, 0] }, glow: 1 };
  // 다리 칸 뽑아 던지기: 허리 굽혀 땅의 판을 움켜쥠 → 머리 위로 → 던짐
  if (nm === "pullW") return { ...B, arms: { n: [L(0.1, 0.4, t), L(0.1, 0.3, t)], f: [L(0.1, 0.35, t), L(0.1, 0.3, t)] }, rot: L(0, 0.32, t), bob: 10 * t, head: 0.3 * t, glow: 0.7, legs: { n: [8 * t, 0], f: [-8 * t, 0] } };
  if (nm === "lift") return { ...B, arms: { n: [L(0.6, 2.9, t), 0.2], f: [L(0.55, 2.8, t), 0.2] }, rot: L(0.3, -0.06, t), bob: L(10, -1, t), slab: 1, slabAt: [L(150, 120, t), L(190, 22, t)], glow: 1 };
  if (nm === "throw") return { ...B, arms: { n: [[2.9, 0.2], [2.2, 0], [1.5, -0.1], [1.1, -0.1], [0.6, 0]][f], f: [[2.8, 0.2], [2.1, 0], [1.4, -0.1], [1.0, -0.1], [0.5, 0]][f] }, rot: [-0.06, 0.04, 0.12, 0.14, 0.08][f], slab: f < 2 ? 1 : 0, slabAt: [120, f ? 30 : 22], bob: [0, 1, 2, 2, 1][f], glow: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...B, arms: { n: [0.1 + 1.2 * k, 0.6 * k], f: [0.1 + 1.1 * k, 0.6 * k] }, rot: -0.1 * k, head: -0.25 * k, glow: 0.6 + 0.4 * k, bob: -k }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...B, hurt: f === 0, dizzy: 1, bob: 22 * k, rot: 0.2 * k, arms: { n: [0.6 * k, 0.2], f: [0.5 * k, 0.2] }, head: 0.4 * k, glow: 0.2, legs: { n: [10 * k, 0], f: [-6 * k, 0] } }; }
  if (nm === "hurt") return { ...B, hurt: f === 0, rot: -0.04, head: -0.1, glow: 1 };
  if (nm === "die") {
    // 눈빛이 꺼지며 무릎이 꺾임 → 돌이 위에서부터 무너져 내림 → 돌무더기
    const k = Math.min(1, f / 5), cr = Math.max(0, (f - 4) / 9);
    return { ...B, crack: 2, hurt: f === 0, bob: 16 * k, rot: 0.14 * k, head: 0.4 * k, glow: Math.max(0, 1 - f / 6), arms: { n: [0.4 * k, 0.3], f: [0.3 * k, 0.3] }, crumble: Math.min(1, cr) };
  }
  return B;
}
// 단계마다 금이 늘어난 그림 ("_c1" · "_c2")
// (금 그림은 오래 보이는 동작에만 굽는다: 나머지는 금 없는 그림으로 대신)
const CK = ["idle", "move", "stuck", "kneel"];
const ANIMS3 = Object.fromEntries(Object.entries(ORN_ANIMS).flatMap(([k, v]) => (CK.includes(k) ? [[k, v], [k + "_c1", v], [k + "_c2", v]] : [[k, v]])));
export const pxOrn = {
  fw: Math.round(DW * OK), fh: Math.round(DH * OK), w: 76, h: 150,
  anims: ANIMS3,
  px(nm, f, n) {
    const m = nm.match(/^(.*)_c([12])$/), base = m ? m[1] : nm, ck = m ? +m[2] : 0;
    return ornFrame(ornPose(base, f, n, ck));
  },
};
