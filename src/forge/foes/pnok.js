// ④ 마이어루트 보스: 뿌리 악어 노크 — 등에 맹그로브 뿌리가 엉겨 자란 늙은 악어 (몸길이 ≈190px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥 = 그림 맨 아래 줄
//   구조: 낮고 긴 몸 · 굵은 꼬리(끝으로 가늘어짐) · 짧고 굽은 네 다리(발가락 · 발톱) · 길고 납작한 주둥이 · 위로 솟은 눈두덩
//         등: 각진 비늘판 줄(골판) 사이로 검은 뿌리가 감겨 자라고 이끼 · 따개비가 붙음
//         배: 연한 누런 비늘 (썰물에 뒤집히면 드러남 — belly 1)
//         입: 엇갈린 이빨이 입 밖으로 삐져나옴
import { sculpt, mat, ellR, capF, polyF, U, ik } from "./px3.js";
import { flash } from "./pgm2.js";

const HIDE = mat([0x080a06, 0x141a10, 0x222a1a, 0x323c26, 0x445034, 0x5a6644, 0x768258], { tex: "scale", amp: 0.9 });
const HIDEF = mat([0x060704, 0x0e120a, 0x161c10, 0x202818, 0x2c3420, 0x38422a, 0x465236], { tex: "scale", amp: 0.8 });
const BELLY = mat([0x1e1a0e, 0x3a321c, 0x564a2c, 0x72643e, 0x8e7e52, 0xaa9a6a, 0xc8b888], { tex: "scale", amp: 0.6 });
const ROOT = mat([0x0a0806, 0x18120c, 0x261c14, 0x36281c, 0x463426, 0x584232, 0x6c5240], { tex: "wood", amp: 0.8, dir: 0.3 });
const MOSS = mat([0x0a1406, 0x16240c, 0x223412, 0x2e461a, 0x3c5a22, 0x4c6e2c, 0x628a3a], { tex: "leaf", amp: 0.8 });
const TOOTH = mat([0x3a362a, 0x6a6450, 0x9a927a, 0xb8b096, 0xd0c8ae, 0xe4dcc4, 0xf6f0dc]);
const GUM = mat([0x0e0406, 0x1c080a, 0x2c0e10, 0x3e1618, 0x521e20, 0x66282a, 0x7c3436]);
const EYE = mat([0x2a2004, 0x4a3a08, 0x6e5810, 0x94781a, 0xb89a28, 0xd8bc40, 0xf4dc70], { spec: 0.6 });

export const NK = 0.8;
const DW = 300, DH = 130, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · rot · piv · legs {fn, ff, hn, hf: [발 x, 들림]} · jaw 입(0~1) · head 고개(+ 숙임) · tail [휨, 들림] · belly 뒤집힘(0~1)
//    sink 물에 잠김(0~1: 아래가 물에 가려짐 — 그림은 그대로, 위치만 내려감) · roll 몸통 회전(죽음 굴리기) · rage · hurt · shut
export function nokFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? NK, ax: 150 });
  const bl = p.belly ?? 0, b = (p.bob ?? 0) + (p.sink ?? 0) * 40 - bl * 6;
  const R0 = rotp(p.piv ?? [150, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const L = p.legs ?? {};
  // 뒤집히면 다리가 하늘로
  const leg = (key, sx, sy, far, hind) => {
    const [dx, lift] = L[key] ?? [0, 0];
    const top = T(sx, sy);
    const foot = bl > 0.5 ? [top[0] + dx + 6, top[1] - 22 + lift] : [top[0] + dx + (hind ? -4 : 8), G - 3 - lift];
    const knee = ik(top, foot, 16, 16, hind ? 1 : -1), m = far ? HIDEF : HIDE;
    S.add(U(capF(top, knee, 9, 6.5), capF(knee, foot, 6.5, 5), ellR(foot[0] + 5, foot[1] + (bl > 0.5 ? -2 : 0), 8, 3.6)), m, { h: far ? 5 : 7, lv: far ? -0.05 : 0 });
    if (!far) for (let k = 0; k < 4; k++) S.add(capF([foot[0] + 8 + k * 2, foot[1] + 1 - k * 0.6], [foot[0] + 12 + k * 2, foot[1] + 2 - k * 0.6], 0.9, 0.5), TOOTH, { lift: 1, h: 0.8 });
  };
  leg("hf", 112, 92, !0, !0), leg("ff", 196, 92, !0, !1);

  // ── 꼬리 (굵게 시작해 가늘어짐, 위 골판 줄) ──
  const [tw, tu] = p.tail ?? [0, 0];
  const t0 = [96, 86], t1 = [62, 92 - tu * 10 + tw * 4], t2 = [30, 100 - tu * 22 + tw * 12], t3 = [6, 106 - tu * 34 + tw * 22];
  S.add(U(C(t0, t1, 20, 14), C(t1, t2, 14, 8), C(t2, t3, 8, 2)), HIDE, { h: 12, prof: "round" });
  for (let k = 0; k < 9; k++) { const t = k / 9, q = [t0[0] + (t3[0] - t0[0]) * t, (t < 0.33 ? t0[1] + (t1[1] - t0[1]) * t * 3 : t < 0.66 ? t1[1] + (t2[1] - t1[1]) * (t - 0.33) * 3 : t2[1] + (t3[1] - t2[1]) * (t - 0.66) * 3) - (14 - k * 1.4)]; S.add(Pl([[q[0] - 3, q[1] + 3], [q[0], q[1] - 3 + k * 0.2], [q[0] + 3, q[1] + 3]]), HIDE, { lift: 2, h: 2 }); }

  // ── 몸통: 낮고 넓적 ──
  const body = U(E(150, 84, 58, 20, 0), E(110, 86, 26, 18, 0.05), E(196, 84, 26, 18, -0.05));
  S.add(body, bl > 0.5 ? BELLY : HIDE, { h: 16, prof: "round" });
  S.add(E(196, 78, 18, 12, -0.2), HIDE, { blend: 5, h: 4 });
  S.add(E(108, 78, 18, 12, 0.2), HIDE, { blend: 5, h: 3 });
  if (bl <= 0.5) {
    // 배 쪽 연한 비늘 띠 (옆구리 아래)
    S.paint((x, y) => body(x, y) && y > T(150, 94)[1] + Math.sin(x * 0.5) * 0.8, BELLY);
    // 등 골판 두 줄
    for (let k = 0; k < 12; k++) { const x = 96 + k * 11, y = 66 + Math.abs(k - 5.5) * 0.6; S.add(Pl([[x - 4, y + 4], [x - 1, y - 3], [x + 3, y - 2], [x + 4, y + 4]]), HIDE, { lift: 3, h: 3 }); }
    // 뿌리: 몸을 감고 등 위로 솟음 · 이끼 · 따개비
    const roots = [[[92, 74], [120, 58], [146, 64]], [[138, 62], [160, 46], [176, 50]], [[168, 66], [184, 54], [208, 58]], [[120, 96], [126, 72], [150, 62]], [[184, 98], [190, 76], [180, 60]]];
    for (const [a, c, d] of roots) S.add(U(C(a, c, 3.4, 2.6), C(c, d, 2.6, 1.4)), ROOT, { lift: 5, h: 3 });
    for (const [x, y] of [[160, 46], [120, 58], [184, 54]]) S.add(U(C([x, y], [x - 4, y - 14], 2.2, 1.2), C([x - 4, y - 14], [x + 2, y - 24], 1.2, 0.6)), ROOT, { lift: 6, h: 2 });
    for (const [x, y, r] of [[132, 66, 7], [176, 62, 6], [108, 72, 5]]) S.add((xx, yy) => E(x, y, r, r * 0.5)(xx, yy) && Math.sin(xx * 0.9) + Math.sin(yy * 1.3) > -0.6, MOSS, { lift: 6, h: 1.6 });
    for (const [x, y] of [[150, 70], [196, 72], [124, 80]]) S.add(E(x, y, 2.4, 1.8), BELLY, { lift: 6, h: 1.4 }), S.carve(E(x, y - 0.4, 0.8, 0.6), 1, !1);
  } else {
    // 뒤집힘: 배 비늘 바둑판 (약점)
    for (let k = 0; k < 9; k++) S.carve(C([104 + k * 12, 70], [104 + k * 12, 100], 0.5, 0.5), 0.8);
    S.carve(C([100, 86], [212, 86], 0.5, 0.5), 0.8);
  }

  // ── 머리: 길고 납작한 주둥이 · 위로 솟은 눈두덩 ──
  const hd = p.head ?? 0, jw = p.jaw ?? 0, NKp = [214, 82];
  const H = (x, y) => rotp(T(...NKp), hd)(T(x, y));
  const HP = (pts) => polyF(pts.map((q) => H(...q)));
  // 아래턱 (벌리면 내려감)
  const jr = jw * 0.42, J = (x, y) => rotp(H(222, 88), jr)(H(x, y)), JP = (pts) => polyF(pts.map((q) => J(...q)));
  S.add(JP([[214, 86], [250, 88], [292, 92], [294, 96], [252, 98], [218, 98]]), bl > 0.5 ? BELLY : HIDE, { h: 6, lift: 3 });
  if (jw > 0.15) {
    S.add(polyF([H(226, 86), H(292, 88), J(292, 92), J(226, 90)]), GUM, { lift: 3.5, h: 0.6 });
    for (let k = 0; k < 9; k++) { const a = J(232 + k * 7, 92), c = J(233 + k * 7, 86); S.add(polyF([[a[0] - 1.3, a[1]], [a[0] + 1.3, a[1]], c]), TOOTH, { lift: 4, h: 0.8 }); }
  }
  // 위턱 · 머리
  S.add(HP([[204, 70], [222, 66], [236, 70], [262, 76], [292, 82], [296, 88], [292, 91], [250, 90], [216, 92], [204, 88]]), HIDE, { h: 9, lift: 4, prof: "round" });
  S.add(HP([[220, 62], [230, 56], [238, 62], [236, 70], [222, 70]]), HIDE, { lift: 5, h: 4, blend: 2 }); // 눈두덩
  S.add(HP([[286, 78], [292, 76], [295, 82], [290, 84]]), HIDE, { lift: 5, h: 2 }); // 콧구멍 혹
  S.carve(ellR(...H(290, 79), 0.8, 0.8), 1.4, !1);
  // 엇갈린 이빨 (다물어도 보임)
  for (let k = 0; k < 8; k++) { const x = 232 + k * 7.5, up = k % 2, a = H(x, 90), c = H(x + 0.5, up ? 96 : 84); jw < 0.15 && S.add(polyF([[a[0] - 1.2, a[1]], [a[0] + 1.2, a[1]], c]), TOOTH, { lift: 5, h: 0.8 }); }
  S.carve(HP([[220, 90], [290, 90], [290, 91], [220, 91]]), 0.8); // 입 선
  for (let k = 0; k < 6; k++) S.carve(ellR(...H(244 + k * 8, 78 + (k % 2) * 2), 1.2, 0.8), 0.6); // 주둥이 돌기
  // 눈 (노란 세로 동공)
  const ey = H(230, 62);
  if (p.shut) S.add(ellR(ey[0], ey[1], 3, 1), HIDE, { lift: 6, h: 1 });
  else { S.add(ellR(ey[0], ey[1], 3, 2.4), EYE, { lift: 6, h: 1.2 }); S.decal(ey[0], ey[1], 0x0a0a04).decal(ey[0], ey[1] - 1, 0x0a0a04); p.rage && S.decal(ey[0] + 1, ey[1] - 1, 0xfff4b0); }

  leg("hn", 118, 94, !1, !0), leg("fn", 202, 94, !1, !1);
  const out = S.render({ debug: p.debug, rim: !0 });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const LL = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
export const NOK_ANIMS = {
  idle: [8, 5], move: [8, 9], swim: [8, 8],
  lungeW: [4, 9, !1], lunge: [4, 14, !1],
  spinW: [4, 9, !1], spin: [6, 16], tailW: [4, 9, !1], tail: [4, 14, !1],
  dive: [5, 10, !1], burst: [5, 12, !1], flip: [5, 8, !1], belly: [6, 5], right: [4, 9, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function nokPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  if (nm === "idle") return { bob: s * 0.5, tail: [s * 0.4, 0], jaw: 0.05 + Math.max(0, s) * 0.05 };
  // 걷기: 대각선 다리가 같이 · 몸이 좌우로 휨 (꼬리)
  if (nm === "move") return { bob: -Math.abs(s) * 1.2, tail: [s, 0], legs: { fn: [10 * s, 5 * Math.max(0, c)], hf: [10 * s, 5 * Math.max(0, c)], ff: [-10 * s, 5 * Math.max(0, -c)], hn: [-10 * s, 5 * Math.max(0, -c)] } };
  // 헤엄 (물 깊을 때): 다리를 접고 꼬리로
  if (nm === "swim") return { sink: 0.55, tail: [1.6 * s, 0.1], legs: { fn: [-14, 10], ff: [-14, 10], hn: [-12, 10], hf: [-12, 10] }, head: -0.04 };
  // 물기 돌진: 입을 쩍 벌리고 → 앞으로 튀어나가 닫음
  if (nm === "lungeW") return { jaw: LL(0, 1, t), head: LL(0, -0.12, t), rot: -0.03 * t, tail: [0, 0.2 * t], rage: 1, legs: { fn: [-4, 0], ff: [-4, 0], hn: [-6, 0], hf: [-6, 0] } };
  if (nm === "lunge") return { jaw: [1, 0.6, 0, 0][f], head: [-0.12, 0.02, 0.06, 0][f], rot: [-0.02, 0.02, 0.03, 0][f], rage: 1, legs: { fn: [14, 4], ff: [12, 4], hn: [-12, 0], hf: [-10, 0] } };
  // 회전 물기 (죽음 굴리기): 몸을 뒤집어 돌림
  if (nm === "spinW") return { jaw: t, head: 0.1 * t, rage: 1, tail: [0.6 * t, 0] };
  if (nm === "spin") return { belly: f % 3 === 1 ? 1 : 0, jaw: 0.2, rot: [0, 0.06, 0, -0.06, 0, 0.03][f], tail: [[-1, 1, 0.5, -0.5, -1, 0][f], 0.3], rage: 1 };
  // 꼬리 후려치기 (물결): 몸을 틀어 꼬리를 들었다가 내려침
  if (nm === "tailW") return { tail: [LL(0, -1.2, t), LL(0, 1, t)], rot: -0.04 * t, head: -0.06 * t };
  if (nm === "tail") return { tail: [[-1.2, 0.4, 1.2, 0.4][f], [1, 0.2, -0.3, 0][f]], rot: [-0.04, 0.03, 0.05, 0][f] };
  // 물속으로 · 솟구침
  if (nm === "dive") return { sink: t, head: 0.1 * t, tail: [s * 0.5, 0] };
  if (nm === "burst") return { sink: [0.9, 0.4, 0, 0, 0][f], rot: [-0.35, -0.3, -0.15, -0.05, 0][f], piv: [150, G], jaw: [0.6, 1, 1, 0.4, 0.1][f], rage: 1 };
  // 썰물에 뒤집힘 (배가 드러남 · 다리를 허우적)
  if (nm === "flip") return { belly: t > 0.4 ? 1 : 0, rot: [0, 0.12, 0, 0, 0][f], jaw: 0.3, shut: t > 0.6, legs: { fn: [6 * s, 6], ff: [-6 * s, 6], hn: [6 * s, 6], hf: [-6 * s, 6] } };
  if (nm === "belly") return { belly: 1, jaw: 0.3 + s * 0.1, shut: 1, legs: { fn: [6 * s, 6 + 4 * c], ff: [-6 * s, 6 - 4 * c], hn: [-6 * s, 6 + 4 * c], hf: [6 * s, 6 - 4 * c] } };
  if (nm === "right") return { belly: f < 2 ? 1 : 0, rot: [0.1, 0.08, -0.06, 0][f], jaw: 0.4, rage: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { jaw: k, head: -0.22 * k, rot: -0.05 * k, piv: [100, G], tail: [0, 0.5 * k], rage: f > 2 }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, bob: 4 * k, head: 0.15 * k, shut: f > 1, jaw: 0.2, legs: { fn: [8 * k, 0], ff: [8 * k, 0], hn: [-8 * k, 0], hf: [-8 * k, 0] } }; }
  if (nm === "hurt") return { hurt: f === 0, head: -0.1, jaw: 0.5, bob: -0.5 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, belly: f > 6 ? 1 : 0, jaw: 0.4, shut: f > 8, rot: f > 6 ? 0 : LL(0, 0.15, k), bob: 3 * k, tail: [-0.4 * k, 0] }; }
  return {};
}
export const pxNok = {
  fw: Math.round(DW * NK), fh: Math.round(DH * NK), w: 150, h: 46,
  anims: NOK_ANIMS,
  px: (nm, f, n) => nokFrame(nokPose(nm, f, n)),
};
