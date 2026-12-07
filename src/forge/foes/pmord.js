// ④ 애쉬펠 보스: 잿날개 모르드 — 불에 그을린 비룡 (몸길이 ≈200px, 날개를 펴면 더 큼)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발끝 = 그림 맨 아래 줄 (날 때도 같은 기준)
//   구조: 굵은 뒷다리 둘(새처럼 꺾인 발목 · 갈고리 발톱) · 통 같은 몸통 · 배 비늘판
//         긴 목(마디 다섯) → 각진 머리 · 뒤로 휜 뿔 둘 · 턱 · 이빨 · 콧구멍 · 숯빛 눈두덩 아래 불씨 눈
//         날개 = 팔: 어깨 → 팔꿈치 → 손목(갈고리 엄지) → 손가락뼈 셋 사이에 막 — 막은 타서 구멍 · 해진 끝
//         긴 꼬리 · 등줄기 가시
//   빛깔: 숯처럼 검게 탄 비늘 · 비늘 틈마다 불씨(주황 → 노랑) 금 · 날개막은 그을린 가죽 갈색 · 뿔 · 발톱은 잿빛 뼈
import { sculpt, mat, ellR, capF, polyF, U, minus } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const CHAR = mat([0x050404, 0x0e0c0b, 0x1a1614, 0x28221e, 0x38302a, 0x4a4038, 0x5e5248], { tex: "scale", amp: 0.7 });
const CHARF = mat([0x030302, 0x080706, 0x100e0c, 0x181412, 0x201c18, 0x2a2420, 0x342c26], { tex: "scale", amp: 0.5 });
const BELLY = mat([0x0e0a08, 0x221a14, 0x382a20, 0x4e3c2c, 0x664e3a, 0x7e6248, 0x967658], { tex: "stone", amp: 0.4 });
const MEMB = mat([0x0a0605, 0x180e0a, 0x261810, 0x362216, 0x482e1e, 0x5a3a26, 0x6c4830], { tex: "leather", amp: 0.6 });
const MEMBF = mat([0x060403, 0x0e0806, 0x160e0a, 0x1e140e, 0x281a12, 0x322016, 0x3c281c], { tex: "leather", amp: 0.5 });
const BONE = mat([0x1e1a16, 0x3a342c, 0x564e44, 0x726a5c, 0x8e8676, 0xaaa290, 0xc8c0ac], { tex: "stone", amp: 0.3 });
const EMBER = mat([0x2a0800, 0x5a1404, 0x8a2808, 0xc0440c, 0xe86a18, 0xfaa030, 0xffd870]);
const EMBERH = mat([0x5a1404, 0x8a2808, 0xc0440c, 0xe86a18, 0xfaa030, 0xffd870, 0xfff4c0]);
const TOOTH = mat([0x2a2418, 0x4a4232, 0x6a604a, 0x8a8066, 0xb0a688, 0xd0c8aa, 0xece6cc], { spec: 0.5 });
const GUM = mat([0x1a0404, 0x340808, 0x500e0c, 0x6c1612, 0x88201a, 0xa42c22, 0xc0402e]);

export const MK = 0.82;
const DW = 360, DH = 330, OY = 70, G = 259, AX = 175; // 설계 좌표는 260 높이 · 위로 날개 자리 70
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };
const rot2 = (o, q, a) => rotp(o, a)(q);

// p: bob · rot · piv · crouch · legs [[발 x, 들림] 앞 · 뒤] · air 발을 접고 날기(0~1)
//    flap 날개(0 = 위 · 1 = 아래) · fold 접음(0~1) · neck 목(-1 숙임 ~ 1 듦) · reach 목 앞으로 뻗기 · jaw 입(0~1)
//    fire 목·입 속 불빛(0~1) · tail 꼬리 휘두름(-1 ~ 1, + = 위로 · 앞으로) · ember 불씨 밝기 · rage · hurt · shut
export function mordFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? MK, ax: AX });
  const cr = p.crouch ?? 0, air = p.air ?? 0, b = (p.bob ?? 0) + cr * 16;
  const R0 = rotp(p.piv ?? [AX, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => { const r = R0([x, y + b]); return [r[0], r[1] + OY]; };
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const em = p.ember ?? 0.4, EM = em > 0.7 || p.rage ? EMBERH : EMBER;
  const fold = p.fold ?? 0, fl = p.flap ?? 0.4;
  // 몸 기준점
  const hip = [AX - 18, 168], sh = [AX + 26, 140], belly = [AX, 160];
  // ── 날개 (어깨에서 돌려 그림) ──
  const wingAt = (o, far) => {
    // 펼친 날개(위로 든 모양)를 flap 만큼 어깨를 축으로 돌림 · 접으면 작게 오므림
    const ang = lerp(lerp(-0.25, 1.75, fl), 0.6, fold) + (far ? -0.12 : 0);
    const sc = lerp(0.82, 0.38, fold) * (far ? 0.88 : 1), spread = lerp(1, 0.3, fold);
    const L = (q) => rot2(o, [o[0] + (q[0] - o[0]) * sc, o[1] + (q[1] - o[1]) * sc], ang * 0.9 - 0.2);
    const el = L([o[0] - 46, o[1] - 70]), wr = L([o[0] + 20, o[1] - 128]);
    const tips = [[o[0] - 150 * spread - 20, o[1] - 120], [o[0] - 170 * spread - 10, o[1] - 50 + 20 * (1 - spread)], [o[0] - 130 * spread - 20, o[1] + 6]].map(L);
    const thumb = L([o[0] + 34, o[1] - 138]);
    return { el, wr, tips, thumb };
  };
  const drawWing = (o, far) => {
    const w = wingAt(T(...o), far), MB = far ? MEMBF : MEMB, BN = far ? CHARF : CHAR;
    const back = T(hip[0] - 20, hip[1] - 14);
    // 막: 손목 → 손가락 끝들 → 몸 (가장자리는 손가락 사이로 오목하게 해짐)
    const mpts = [w.wr];
    const fing = [w.wr, ...w.tips];
    for (let i = 0; i < w.tips.length; i++) {
      const a = w.tips[i], c = i + 1 < w.tips.length ? w.tips[i + 1] : back;
      mpts.push(a);
      // 손가락 사이 오목한 해진 가장자리
      const mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, dx = w.wr[0] - mx, dy = w.wr[1] - my, d = Math.hypot(dx, dy) || 1;
      mpts.push([mx + (dx / d) * 22 + (i % 2 ? 4 : -3), my + (dy / d) * 22]);
    }
    mpts.push(back, w.el);
    // 타서 난 구멍
    const holes = U(
      ellR(lerp(w.wr[0], w.tips[1][0], 0.55), lerp(w.wr[1], w.tips[1][1], 0.55), 6, 4, 0.4),
      ellR(lerp(w.el[0], w.tips[2][0], 0.6), lerp(w.el[1], w.tips[2][1], 0.6), 4.5, 3, -0.3),
      ellR(lerp(w.wr[0], w.tips[0][0], 0.78), lerp(w.wr[1], w.tips[0][1], 0.78), 3, 2.4, 0),
    );
    S.add(minus(polyF(mpts), holes), MB, { h: 3, prof: "flat" });
    // 구멍 가장자리 불씨
    far || S.paint((x, y) => !holes(x, y) && U(...[0.55, 0.6, 0.78].map((u, i) => { const a = i === 1 ? w.el : w.wr, c = w.tips[[1, 2, 0][i]]; return ellR(lerp(a[0], c[0], u), lerp(a[1], c[1], u), [8, 6, 5][i], [6, 4.5, 4][i]); }))(x, y), EM);
    // 팔뼈 · 손가락뼈
    const so = T(...o);
    S.add(U(capF(so, w.el, 9, 7), capF(w.el, w.wr, 7, 5)), BN, { lift: 2, h: 7 });
    for (const t of w.tips) S.add(capF(w.wr, t, 3.4, 1.4), BN, { lift: 3, h: 3 });
    S.add(capF(w.wr, w.thumb, 3.5, 1.5), BONE, { lift: 4, h: 3 });
  };
  drawWing([sh[0] - 14, sh[1] - 10], 1);
  // ── 꼬리 (몸 뒤 → 아래로 휘며 가늘어짐) ──
  const ts = p.tail ?? 0;
  const tail = [hip];
  for (let i = 1; i <= 7; i++) { const u = i / 7, prev = tail[i - 1], a = Math.PI - 0.05 + u * (0.55 - ts * 0.9) * (1 + u); tail.push([prev[0] + Math.cos(a) * 22, prev[1] + Math.sin(a) * 18 * (1 - ts * 0.5)]); }
  S.add(U(...tail.slice(1).map((q, i) => C(tail[i], q, 16 - i * 2, 14 - i * 2))), CHAR, { h: 12 });
  for (let i = 1; i < 7; i++) { const [x, y] = tail[i]; S.add(Pl([[x - 5, y - 10 + i], [x + 1, y - 22 + i * 1.6], [x + 5, y - 10 + i]]), BONE, { lift: 2, h: 3 }); }
  S.add(Pl([[tail[7][0] + 6, tail[7][1] - 6], [tail[7][0] - 18, tail[7][1] + 2], [tail[7][0] + 4, tail[7][1] + 8]]), BONE, { lift: 1, h: 4 });
  // ── 먼 뒷다리 ──
  const legs = p.legs ?? [[0, 0], [0, 0]];
  const leg = (h0, lf, far) => {
    const fx = h0[0] + 8 + lf[0], fy = G - lf[1] - air * 46 - b, kn = [h0[0] + 26 + lf[0] * 0.5, h0[1] + 24 - air * 10], an = [fx - 16 + air * 10, fy - 22 + air * 14];
    const M = far ? CHARF : CHAR;
    S.add(U(C(h0, kn, far ? 15 : 18, 12), C(kn, an, 9, 7)), M, { h: far ? 9 : 12, lift: far ? 0 : 3 });
    S.add(E(h0[0] + 8, h0[1] + 8, far ? 20 : 24, far ? 17 : 20, 0.7), M, { blend: 6, h: 6 });
    S.add(E(kn[0] - 3, kn[1] + 12, 7, 12, -0.4), M, { blend: 3, h: 3 });
    S.add(C(an, [fx + 6, fy - 2], 6, 5), M, { h: 5, lift: far ? 0 : 4 });
    for (const [dx, dy] of [[16, 0], [10, 2], [-6, 0]]) S.add(C([fx + 4, fy - 4], [fx + dx + (dx > 0 ? 4 : -2), fy - 1 + dy - air * 4], 2.6, 1), BONE, { lift: 5, h: 2 });
    far || S.paint(E(kn[0] - 2, kn[1] + 2, 4, 6, 0.4), EM);
  };
  leg([hip[0] - 4, hip[1] - 2], legs[1], 1);
  // ── 몸통 · 배 비늘판 · 등 가시 ──
  S.add(E(belly[0], belly[1] - 6, 58, 34, -0.12), CHAR, { h: 26 });
  S.add(E(sh[0], sh[1] + 2, 30, 30, -0.3), CHAR, { blend: 8, h: 8 });
  S.add(E(belly[0] - 6, belly[1] + 16, 44, 14, -0.1), BELLY, { blend: 5, h: 4, keepMat: 0 });
  for (let i = 0; i < 7; i++) S.carve(E(belly[0] - 40 + i * 12, belly[1] + 18 - i * 2, 1.2, 9, 0.1), 1.2);
  for (let i = 0; i < 6; i++) { const x = belly[0] - 40 + i * 15, y = belly[1] - 36 + Math.abs(i - 3) * 2; S.add(Pl([[x - 5, y + 6], [x + 1, y - 10 - (i === 3 ? 4 : 0)], [x + 6, y + 6]]), BONE, { lift: 2, h: 3 }); }
  // 비늘 틈 불씨 금 (몸통을 가로지르는 갈라진 줄)
  const cracks = [[[-40, -4], [-22, 6], [-8, 2], [10, 12]], [[-20, -20], [-4, -14], [16, -18], [30, -6]], [[20, 8], [34, 14], [44, 4]]];
  for (const cr0 of cracks) S.paint((x, y) => cr0.some((q, i) => i > 0 && capF(T(belly[0] + cr0[i - 1][0], belly[1] + cr0[i - 1][1]), T(belly[0] + q[0], belly[1] + q[1]), 1.3, 1.1)(x, y)), EM);
  // ── 가까운 뒷다리 ──
  leg(hip, legs[0], 0);
  // ── 목 (마디 다섯) · 머리 ──
  const nk = p.neck ?? 0, rc = p.reach ?? 0;
  const head = [sh[0] + 62 + rc * 30, sh[1] - 58 - nk * 26 + rc * 20];
  const n0 = [sh[0] + 8, sh[1] - 6];
  const ctl = [sh[0] + 30 + rc * 10, sh[1] - 70 - nk * 10 + rc * 30];
  const q = (u) => [(1 - u) ** 2 * n0[0] + 2 * (1 - u) * u * ctl[0] + u * u * head[0], (1 - u) ** 2 * n0[1] + 2 * (1 - u) * u * ctl[1] + u * u * head[1]];
  const neck = [0, 0.22, 0.44, 0.66, 0.86].map(q);
  S.add(U(...neck.map((c, i) => E(c[0], c[1], 17 - i * 1.6, 15 - i * 1.4))), CHAR, { h: 14 });
  for (let i = 0; i < 5; i++) S.add(E(neck[i][0] + 6, neck[i][1] + 6, 9 - i, 6, 0.6), BELLY, { blend: 3, h: 2 });
  for (let i = 1; i < 5; i++) S.add(Pl([[neck[i][0] - 9, neck[i][1] - 9], [neck[i][0] - 14, neck[i][1] - 20], [neck[i][0] - 3, neck[i][1] - 12]]), BONE, { lift: 2, h: 2 });
  // 목 속 불빛 (불 뿜기 전)
  const fi = p.fire ?? 0;
  fi > 0.1 && S.paint((x, y) => neck.some((c, i) => i > 0 && Math.hypot(x - T(c[0] + 6, c[1] + 6)[0], y - T(c[0] + 6, c[1] + 6)[1]) < 1.5 + fi * 2), EM);
  // 머리: 각진 두개 · 긴 주둥이 · 아래턱
  const hd = (x, y) => [head[0] + x, head[1] + y];
  const jw = p.jaw ?? 0;
  const ja = jw * 0.55;
  const jawPts = [hd(-10, 6), hd(36, 8), hd(40, 13), hd(-8, 16)].map((q0) => rot2(hd(-10, 8), q0, ja));
  if (jw > 0.1) S.add(polyF([hd(-6, 6), hd(36, 4), ...jawPts.slice(1, 3).reverse()].map((q0) => T(...q0))), GUM, { h: 3 });
  S.add(polyF(jawPts.map((q0) => T(...q0))), CHAR, { lift: 1, h: 6 });
  for (let i = 0; i < 4; i++) { const t0 = rot2(hd(-10, 8), hd(6 + i * 9, 7), ja); S.add(Pl([[t0[0] - 2, t0[1]], [t0[0], t0[1] - 5], [t0[0] + 2, t0[1]]]), TOOTH, { lift: 3, h: 1 }); }
  S.add(Pl([hd(-18, -4), hd(-6, -16), hd(18, -12), hd(42, -2), hd(44, 6), hd(16, 8), hd(-14, 10)]), CHAR, { h: 12 });
  S.add(E(head[0] + 2, head[1] - 8, 14, 7, -0.1), CHAR, { blend: 4, h: 4 });
  for (let i = 0; i < 4; i++) { const x = head[0] + 4 + i * 9; S.add(Pl([[x - 2, head[1] + 5], [x, head[1] + 11], [x + 2, head[1] + 5]]), TOOTH, { lift: 3, h: 1 }); }
  // 뿔 둘 (뒤로 휨) · 볏 가시
  for (const [dx, dy, L0, far] of [[-4, -12, 1, 1], [-8, -10, 1.15, 0]]) {
    const r0 = hd(dx, dy), r1 = hd(dx - 22 * L0, dy - 14 * L0), r2 = hd(dx - 40 * L0, dy - 8 * L0);
    S.add(U(C(r0, r1, 5, 3.5), C(r1, r2, 3.5, 1)), far ? CHARF : BONE, { lift: far ? 0 : 4, h: 4 });
  }
  // 콧구멍 · 눈두덩 · 눈
  S.carve(E(head[0] + 38, head[1] - 2, 2.4, 1.6, 0.3), 2);
  S.add(E(head[0] + 6, head[1] - 10, 8, 3.5, -0.2), CHAR, { lift: 3, h: 3 });
  const [ex, ey] = T(head[0] + 8, head[1] - 6);
  if (!p.shut) { S.decal(ex, ey, p.rage ? 0xfff4c0 : 0xffd870), S.decal(ex + 1, ey, 0xfaa030), S.decal(ex - 1, ey, 0xe86a18); }
  else S.decal(ex, ey, 0x5a1404);
  // 입 속 불 (뿜는 중)
  if (fi > 0.5 && jw > 0.3) S.add(E(...rot2(hd(-10, 8), hd(26, 9), ja * 0.5), 9, 3 + jw * 3, ja * 0.5), EMBERH, { lift: 2, h: 2 });
  // ── 가까운 날개 ──
  drawWing(sh, 0);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const T2 = Math.PI * 2, L = lerp;
const flapAt = (f, n) => 0.5 - Math.cos((f / n) * T2) * 0.5;
const gait = (s, c, a, h) => [[s * a, Math.max(0, c) * h], [-s * a, Math.max(0, -c) * h]];
export const MORD_ANIMS = {
  idle: [8, 6], move: [8, 10], fly: [6, 12], glide: [4, 4],
  fireW: [5, 8, !1], fire: [6, 14],
  landW: [5, 9, !1], land: [4, 12, !1],
  tailW: [4, 9, !1], tail: [5, 14, !1],
  stormW: [6, 9, !1], storm: [6, 14],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function mordPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  if (nm === "idle") return { bob: s * 0.8, fold: 1, neck: 0.2 + s * 0.08, tail: s * 0.1, ember: 0.4 + s * 0.1 };
  if (nm === "move") return { bob: -Math.abs(s) * 2, fold: 1, legs: gait(s, c, 14, 10), neck: 0.1, tail: -s * 0.15 };
  if (nm === "fly") return { flap: flapAt(f, n), air: 1, neck: 0.1, rot: 0.06, tail: 0.2 + s * 0.1, bob: -s * 3 };
  if (nm === "glide") return { flap: 0.35 + s * 0.04, air: 1, neck: 0, rot: 0.08, tail: 0.25 };
  // 불 훑기: 목을 뒤로 젖혀 목 속이 달아오름 → 고개를 숙여 앞 땅을 훑으며 뿜음
  if (nm === "fireW") return { flap: 0.3, air: 1, neck: L(0, 1, t), jaw: t * 0.3, fire: t, rot: -0.08 * t, rage: 1, ember: 0.5 + t * 0.5 };
  if (nm === "fire") return { flap: flapAt(f, n) * 0.4 + 0.3, air: 1, neck: -0.6 + s * 0.1, reach: 1, jaw: 1, fire: 1, rot: 0.14, rage: 1, ember: 1 };
  // 내려앉기: 높이서 날개를 크게 듦 → 접고 떨어져 두 발로 찍음
  if (nm === "landW") return { flap: L(0.4, 0, t), air: 1, neck: 0.4, tail: 0.4, rage: 1, legs: [[10 * t, 0], [-6 * t, 0]] };
  if (nm === "land") return { flap: [0.9, 1, 0.8, 0.5][f], air: 0, crouch: [1, 0.8, 0.4, 0.1][f], neck: [-0.4, -0.3, 0, 0.1][f], jaw: [0.6, 0.4, 0.2, 0][f], tail: -0.3, rage: 1 };
  // 꼬리: 몸을 틀어 꼬리를 들었다가 → 앞으로 크게 휘두름
  if (nm === "tailW") return { fold: 0.8, tail: L(0, 1, t), rot: -0.06 * t, piv: [AX, G], neck: 0.3, crouch: 0.2 * t, rage: 1 };
  if (nm === "tail") return { fold: 0.8, tail: [1, 0.2, -0.6, -0.9, -0.5][f], rot: [0.04, 0.1, 0.12, 0.08, 0.02][f], piv: [AX, G], neck: 0.2, rage: 1 };
  // 재 폭풍: 떠서 날개로 세게 내리침 (불씨 쏟아짐)
  if (nm === "stormW") return { flap: L(0.4, 0, t), air: 1, neck: 0.6, jaw: t * 0.6, ember: 0.6 + t * 0.4, rage: 1 };
  if (nm === "storm") return { flap: flapAt(f, n) * 1.1, air: 1, neck: 0.3, jaw: 0.4, ember: 1, rage: 1, bob: -s * 4 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { fold: L(1, 0.2, k), flap: 0.1, neck: k, jaw: k, fire: k * 0.6, rage: f > 2, ember: 0.4 + k * 0.6 }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, fold: 0.7, flap: 1, crouch: 1.3 * k, neck: -1 * k, shut: f > 1, rot: 0.06 * k, ember: 0.2, tail: -0.3 * k }; }
  if (nm === "hurt") return { hurt: f === 0, fold: 0.8, neck: 0.5, jaw: 0.6, rot: -0.04 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, shut: f > 8, fold: 0.6, flap: L(0.4, 1, k), crouch: 1.6 * k, neck: L(0.6, -1.2, k), jaw: f < 6 ? 0.8 : 0.3, rot: 0.08 * k, ember: Math.max(0, 0.8 - k), tail: -0.4 * k }; }
  return {};
}
export const pxMord = {
  fw: Math.round(DW * MK), fh: Math.round(DH * MK), w: 120, h: 80, flying: 1,
  anims: MORD_ANIMS,
  px: (nm, f, n) => mordFrame(mordPose(nm, f, n)),
};
