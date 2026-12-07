// ④ 미스트혼 보스: 안개 어미 펜 — 늙은 흰 늑대 (몸길이 ≈170px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥 = 그림 맨 아래 줄
//   구조: 긴 다리 · 깊은 가슴 · 목둘레의 두꺼운 갈기 · 긴 주둥이 · 서리 낀 회백 털(등은 잿빛, 배는 흰빛)
//         얼음빛 눈 · 왼쪽 얼굴에 세 줄 흉터 · 한쪽 귀 끝이 찢김 · 굵은 꼬리
//   털 끝에 안개가 맺혀 몸 둘레가 흐림 (rim 빛을 푸르게)
import { sculpt, mat, ellR, capF, polyF, U, ik } from "./px3.js";
import { flash } from "./pgm2.js";

const FUR = mat([0x12161c, 0x2a3038, 0x48505a, 0x6c747c, 0x949aa2, 0xbcc2c6, 0xe6eaec], { tex: "fur", amp: 0.8, dir: 0.15 });
const FURD = mat([0x0c0e12, 0x1a1e24, 0x2a2f36, 0x3c424a, 0x50565e, 0x666c74, 0x80868e], { tex: "fur", amp: 0.8, dir: 0.15 });
const FURF = mat([0x0a0c10, 0x181b20, 0x262a30, 0x353a40, 0x454a50, 0x565b62, 0x6a6f76], { tex: "fur", amp: 0.7, dir: 0.15 });
const NOSE = mat([0x060606, 0x0e0e10, 0x18181c, 0x242428, 0x323238, 0x46464e, 0x6a6a74], { spec: 0.6 });
const GUM = mat([0x0a0204, 0x160608, 0x220a0c, 0x320e12, 0x441418, 0x561c20, 0x6a262a]);
const TOOTH = mat([0x3a362e, 0x6a6458, 0x9a9484, 0xbab4a2, 0xd4cebc, 0xe8e2d0, 0xfaf6ea]);
const CLAW = mat([0x0a0a0a, 0x1a1a1a, 0x2a2a2c, 0x3a3a3e, 0x4c4c52, 0x62626a, 0x84848c], { spec: 0.4 });

export const FK = 0.8;
const DW = 250, DH = 160, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · rot · piv · crouch · legs {fn, ff, hn, hf: [발 x 이동, 들림]} · head 고개(+ 숙임, - 듦) · jaw 입 · tail 꼬리(-1 내림 ~ 1 듦)
//    ears 귀(0 세움 ~ 1 젖힘) · rage · hurt · shut · stretch 몸 늘림(뛰기)
export function fenFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? FK, ax: 120 });
  const cr = p.crouch ?? 0, b = (p.bob ?? 0) + cr * 16, st = p.stretch ?? 0;
  const R0 = rotp(p.piv ?? [120, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x + (x > 120 ? st * 10 : -st * 8), y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const L = p.legs ?? {};

  // ── 다리: 어깨/엉덩이 → 무릎 → 발목 → 발 (뒷다리는 뒤로 꺾인 발목) ──
  const leg = (key, sx, sy, far, hind) => {
    const [dx, lift] = L[key] ?? [0, 0];
    const top = T(sx, sy), foot = [top[0] + dx + (hind ? -6 : 4), G - 4 - lift];
    const m = far ? FURF : FUR;
    let shape;
    if (hind) {
      const hock = [foot[0] + 6, foot[1] - 24], knee = ik(top, hock, 32, 30, 1);
      shape = U(capF(top, knee, 13, 7), capF(knee, hock, 7, 4.5), capF(hock, foot, 4.5, 4), ellR(foot[0] + 4, foot[1], 8, 4.5));
    } else {
      const wrist = [foot[0] - 2, foot[1] - 14], elb = ik(top, wrist, 32, 30, -1);
      shape = U(capF(top, elb, 11, 6.5), capF(elb, wrist, 6.5, 4.6), capF(wrist, foot, 4.6, 4.4), ellR(foot[0] + 4, foot[1], 8, 4.5));
    }
    S.add(shape, m, { h: far ? 5 : 7, lv: far ? -0.05 : 0 });
    if (!far) { for (let k = 0; k < 3; k++) S.add(capF([foot[0] + 8 + k, foot[1] + 1 - k * 1.5], [foot[0] + 12 + k, foot[1] + 3 - k * 1.5], 1, 0.6), CLAW, { lift: 1, h: 1 }); S.carve(capF([foot[0] + 2, foot[1] - 2], [foot[0] + 3, foot[1] + 3], 0.4), 1, !1); }
  };
  leg("hf", 68, 84, !0, !0), leg("ff", 158, 90, !0, !1);

  // ── 꼬리 (굵고 털 많음) ──
  const tl = p.tail ?? 0;
  S.add(U(C([56, 80], [34, 92 - tl * 20], 11, 9), C([34, 92 - tl * 20], [18, 112 - tl * 34], 9, 5)), FURD, { lift: 2, h: 7, prof: "round" });
  S.add(C([24, 104 - tl * 30], [16, 116 - tl * 36], 5, 2), FUR, { lift: 3, h: 3 });

  // ── 몸: 깊은 가슴 → 잘록한 허리 → 엉덩이 (한 덩어리로 깎고 근육을 녹여 붙임) ──
  const body = U(E(148, 80, 30, 28, -0.3), capF(T(76, 74), T(146, 72), 17, 22), E(72, 76, 22, 20, 0.1));
  S.add(body, FUR, { h: 18, prof: "round" });
  S.add(E(146, 66, 20, 16, -0.3), FUR, { blend: 6, h: 5 }); // 어깨 근육
  S.add(E(70, 72, 17, 16, 0.2), FUR, { blend: 5, h: 4 }); // 엉덩이 근육
  S.add(E(152, 96, 16, 12, -0.4), FUR, { blend: 5, h: 4 }); // 가슴 아래
  S.carve(C([128, 70], [134, 92], 1.4, 1), 0.5), S.carve(C([86, 68], [82, 88], 1.4, 1), 0.4);
  S.tone(E(104, 60, 50, 8), -0.24); // 잿빛 등
  S.tone(E(110, 94, 34, 5), -0.15); // 배 그늘
  for (let k = 0; k < 4; k++) S.carve(C([98 + k * 11, 62 + (k % 2) * 4], [92 + k * 11, 74 + (k % 2) * 3], 0.6, 0.4), 0.5); // 털결
  // ── 머리 (목 → 갈기 → 머리) ──
  const hd = p.head ?? 0, NK = [168, 64];
  const H = (x, y) => rotp(T(...NK), hd)(T(x, y));
  const HP = (pts) => polyF(pts.map((q) => H(...q)));
  const HE = (x, y, rx, ry, a = 0) => ellR(...H(x, y), rx, ry, a + A + hd);
  // 갈기 (목둘레 두꺼운 털 · 뾰족한 다발이 뒤로 흐름)
  const ruff = [[150, 40], [158, 34], [160, 40], [168, 30], [172, 38], [182, 34], [184, 44], [190, 50], [186, 58], [190, 66], [182, 68], [184, 78], [176, 76], [176, 88], [168, 82], [162, 92], [158, 82], [150, 86], [148, 74], [142, 70], [144, 56], [138, 50]];
  S.add(polyF(ruff.map((q) => T(...q))), FUR, { h: 6, lift: 2.5 });
  for (const [a, c] of [[[160, 44], [152, 58]], [[172, 46], [164, 62]], [[176, 60], [168, 74]], [[164, 66], [156, 80]], [[180, 50], [174, 58]]]) S.carve(C(a, c, 0.7, 0.4), 1.6, !1);
  // 머리 · 주둥이
  const jw = p.jaw ?? 0;
  S.add(HP([[170, 32], [186, 24], [200, 28], [212, 38], [226, 42], [238, 46], [242, 51], [238, 57], [214, 61], [192, 68], [174, 62], [166, 46]]), FUR, { lift: 16, h: 12, prof: "round" });
  S.tone(HP([[212, 40], [238, 46], [236, 50], [212, 46]]), 0.12); // 콧등 빛
  // 아래턱
  S.add(HP([[194, 60], [232, 58 + jw * 10], [230, 64 + jw * 16], [200, 68 + jw * 10], [188, 66]]), FURD, { lift: 15, h: 6 });
  if (jw > 0.2) {
    S.add(HP([[200, 60], [232, 56], [230, 60 + jw * 12], [200, 64 + jw * 8]]), GUM, { lift: 16, h: 0.6 });
    for (const x of [212, 222, 230]) { const a = H(x, 56), c = H(x + 1, 62); S.add(polyF([[a[0] - 1.4, a[1]], [a[0] + 1.4, a[1]], c]), TOOTH, { lift: 17, h: 1 }); }
    for (const x of [214, 226]) { const a = H(x, 64 + jw * 12), c = H(x + 1, 58 + jw * 12); S.add(polyF([[a[0] - 1.3, a[1]], [a[0] + 1.3, a[1]], c]), TOOTH, { lift: 17, h: 1 }); }
  }
  // 코 · 입술 선 · 볼 털
  const nz = H(239, 50); S.add(ellR(nz[0], nz[1], 4, 3.4), NOSE, { lift: 18, h: 3 });
  S.carve(HP([[204, 58], [232, 56], [232, 57], [204, 59]]), 0.8);
  S.add(HP([[178, 54], [196, 60], [190, 74], [176, 70]]), FUR, { lift: 15, h: 5, blend: 3 });
  // 귀 (먼 귀 · 가까운 귀 — 찢긴 끝)
  const ea = (p.ears ?? 0) * 0.7;
  const ear = (x, far) => { const base = [x, 30], tip = [x - 6 - ea * 12, 8 + ea * 14]; S.add(HP([[base[0] - 8, base[1] + 2], [tip[0] + (far ? 0 : 2), tip[1] + (far ? 0 : 3)], [base[0] + 6, base[1] + 1]]), far ? FURF : FUR, { lift: far ? 14 : 18, h: 5 }); far || S.carve(HP([[base[0] - 4, base[1]], [tip[0] + 2, tip[1] + 6], [base[0] + 2, base[1]]]), 1.2); };
  ear(190, !0), ear(182, !1);
  // 눈 · 흉터 세 줄
  const ey = H(206, 40);
  if (p.shut) S.decal(ey[0], ey[1], 0x2a2e36).decal(ey[0] + 1, ey[1], 0x2a2e36);
  else S.decal(ey[0], ey[1], p.rage ? 0xd8fbff : 0x8ad0e8).decal(ey[0] + 1, ey[1], p.rage ? 0xffffff : 0xc8eef8).decal(ey[0], ey[1] + 1, 0x2a4a5a);
  for (let k = 0; k < 3; k++) S.carve(HP([[198 + k * 4, 30], [206 + k * 4, 52], [207 + k * 4, 52], [199 + k * 4, 30]]), 0.9);
  S.tone(HE(210, 36, 12, 3), 0.12);

  leg("hn", 76, 86, !1, !0), leg("fn", 154, 92, !1, !1);
  const out = S.render({ debug: p.debug, rim: !0 });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const LL = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
export const FEN_ANIMS = {
  idle: [8, 6], move: [8, 12], prowl: [8, 7],
  biteW: [4, 9, !1], bite: [5, 14, !1],
  leapW: [5, 10, !1], leap: [4, 10], land: [4, 12, !1],
  sweepW: [4, 9, !1], sweep: [4, 14, !1],
  howlW: [4, 8, !1], howl: [6, 8, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function fenPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph), c = Math.cos(ph);
  if (nm === "idle") return { bob: s * 0.8, head: Math.sin(ph + 1) * 0.04, tail: -0.2 + s * 0.1, jaw: 0.05 };
  // 달리기: 네 다리가 엇갈려 뻗음 · 몸이 늘었다 줄었다
  if (nm === "move") return { bob: -Math.abs(s) * 3, stretch: 0.4 + 0.4 * s, rot: c * 0.04, tail: 0.1, head: 0.08, ears: 0.4, legs: { fn: [18 * s, 8 * Math.max(0, c)], ff: [18 * Math.sin(ph + 0.6), 8 * Math.max(0, Math.cos(ph + 0.6))], hn: [-18 * s, 8 * Math.max(0, -c)], hf: [-18 * Math.sin(ph + 0.6), 8 * Math.max(0, -Math.cos(ph + 0.6))] } };
  // 살금살금 (안개 속): 낮게
  if (nm === "prowl") return { crouch: 0.5, bob: -Math.abs(s) * 1, head: 0.18, ears: 0.8, tail: -0.5, legs: { fn: [8 * s, 4 * Math.max(0, c)], ff: [-8 * s, 4 * Math.max(0, -c)], hn: [-8 * s, 4 * Math.max(0, -c)], hf: [8 * s, 4 * Math.max(0, c)] } };
  // 물기: 웅크려(입 벌림) → 앞으로 뛰어 물음
  if (nm === "biteW") return { crouch: 0.7 * t, rot: 0.06 * t, head: LL(0, 0.2, t), jaw: 0.4 * t, ears: t, rage: 1, tail: -0.3, legs: { fn: [6, 0], ff: [10, 0], hn: [-8, 0], hf: [-4, 0] } };
  if (nm === "bite") return { crouch: [0.4, 0, 0, 0.1, 0.2][f], stretch: [0.6, 1, 0.8, 0.3, 0][f], rot: [0, -0.04, 0.02, 0.04, 0][f], head: [0, -0.06, 0.1, 0.06, 0][f], jaw: [1, 1, 0.1, 0.1, 0.2][f], rage: 1, ears: 1, legs: { fn: [24, 6], ff: [28, 4], hn: [-24, 0], hf: [-20, 2] } };
  // 덮치기: 높이 뛰어올라 → 내리꽂음
  if (nm === "leapW") return { crouch: t, rot: -0.08 * t, head: -0.1 * t, jaw: 0.3, rage: 1, ears: 1, tail: 0.4 * t };
  if (nm === "leap") return { stretch: 0.9, rot: [-0.25, -0.15, 0.05, 0.2][f], head: -0.05, jaw: 0.8, rage: 1, ears: 1, tail: 0.6, legs: { fn: [26, 30], ff: [30, 26], hn: [-26, 26], hf: [-22, 22] } };
  if (nm === "land") return { crouch: [1, 0.8, 0.4, 0.1][f], rot: [0.08, 0.04, 0, 0][f], head: [0.3, 0.2, 0.1, 0][f], jaw: [0.6, 0.3, 0.1, 0][f], rage: 1, legs: { fn: [14, 0], ff: [10, 0], hn: [-14, 0], hf: [-10, 0] } };
  // 꼬리 · 앞발 후려치기 (몸을 틀어 앞 120px)
  if (nm === "sweepW") return { rot: -0.1 * t, piv: [70, G], head: -0.2 * t, jaw: 0.3, rage: 1, legs: { fn: [-6, 12 * t], ff: [0, 0], hn: [0, 0], hf: [0, 0] } };
  if (nm === "sweep") return { rot: [-0.06, 0.08, 0.06, 0][f], piv: [70, G], head: [0, 0.2, 0.15, 0][f], jaw: 0.5, rage: 1, legs: { fn: [[10, 16], [34, 6], [26, 0], [8, 0]][f], ff: [0, 0], hn: [-6, 0], hf: [0, 0] } };
  // 울음: 고개를 하늘로 들고 길게 움 (새끼를 부름 · 안개가 짙어짐)
  if (nm === "howlW") return { head: LL(0, -0.9, t), jaw: 0.3 * t, rot: -0.06 * t, piv: [70, G], tail: -0.3, ears: 0.2 };
  if (nm === "howl") return { head: -0.95 + s * 0.04, jaw: 0.7 + s * 0.1, rot: -0.08, piv: [70, G], tail: -0.3, bob: s * 0.6, rage: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { head: -0.3 * k, jaw: k, rage: f > 2, rot: -0.04 * k, piv: [70, G], ears: k, crouch: 0.3 * k }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, crouch: 1.3 * k, head: 0.4 * k, rot: 0.05 * k, shut: f > 1, ears: 1, tail: -1, legs: { fn: [14 * k, 0], ff: [10 * k, 0], hn: [-10 * k, 0], hf: [-6 * k, 0] } }; }
  if (nm === "hurt") return { hurt: f === 0, head: -0.15, bob: -0.6, ears: 1, jaw: 0.4 };
  if (nm === "die") {
    const k = Math.min(1, f / 9);
    return { hurt: f === 0, shut: f > 8, crouch: 1.6 * k, rot: LL(0, 0.12, k), head: LL(0, 0.6, k), jaw: 0.3, ears: 1, tail: -1, legs: { fn: [24 * k, 0], ff: [18 * k, 0], hn: [-22 * k, 0], hf: [-16 * k, 0] } };
  }
  return {};
}
export const pxFen = {
  fw: Math.round(DW * FK), fh: Math.round(DH * FK), w: 120, h: 70,
  anims: FEN_ANIMS,
  px: (nm, f, n) => fenFrame(fenPose(nm, f, n)),
};

// ── 안개 종: 나무 기둥에 매단 쇠종 (때리면 울려 안개를 걷음 · 셋뿐) ──
const WOOD = mat([0x0a0806, 0x1a140e, 0x2a2016, 0x3a2c1e, 0x4c3a28, 0x604a34, 0x765c42], { tex: "wood", amp: 0.8, dir: 1.57 });
const BELLM = mat([0x0e0c08, 0x241e14, 0x3c3222, 0x564832, 0x726044, 0x92805c, 0xc4b488], { tex: "metal", amp: 0.6, spec: 0.8 });
export function fenBellFrame(p = {}) {
  const S = sculpt(44, 80, { k: 1, ax: 22 }), sw = p.swing ?? 0, Gb = 79;
  S.add(capF([16, Gb], [16, 10], 3.4, 3), WOOD, { h: 4, lift: 2 }); // 기둥
  S.add(capF([10, 12], [34, 10], 2.4, 2.4), WOOD, { h: 3, lift: 3 }); // 가로대
  S.add(capF([16, Gb - 2], [8, Gb], 2, 2), WOOD, { h: 2, lift: 1 }), S.add(capF([16, Gb - 2], [24, Gb], 2, 2), WOOD, { h: 2, lift: 1 });
  const top = [30, 12], c = Math.cos(sw), s = Math.sin(sw), B = (x, y) => [top[0] + x * c - y * s, top[1] + x * s + y * c];
  S.add(capF(top, B(0, 6), 0.8, 0.8), BELLM, { lift: 4, h: 1 });
  S.add(polyF([B(-4, 6), B(4, 6), B(6, 12), B(8, 20), B(10, 23), B(-10, 23), B(-8, 20), B(-6, 12)]), BELLM, { lift: 5, h: 6, prof: "round" });
  S.add(polyF([B(-10, 21), B(10, 21), B(10, 23), B(-10, 23)]), BELLM, { lift: 6, h: 1.5 });
  const cl = B(0, 25 + Math.abs(sw) * 2); S.add(ellR(cl[0], cl[1], 1.8, 1.8), BELLM, { lift: 6, h: 1.4 });
  if (p.cracked) S.carve(polyF([B(2, 10), B(4, 16), B(2, 22), B(1, 22), B(3, 16), B(1, 10)]), 2);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}
export const pxFenBell = {
  fw: 44, fh: 80, w: 26, h: 70,
  anims: { idle: [6, 4], hurt: [4, 14, !1], die: [6, 10, !1] },
  px(nm, f, n) {
    if (nm === "hurt") return fenBellFrame({ hurt: f === 0, swing: [0.6, -0.5, 0.35, -0.2][f] });
    if (nm === "die") return fenBellFrame({ hurt: f === 0, swing: [0.7, -0.6, 0.45, -0.3, 0.15, 0][f], cracked: 1 });
    return fenBellFrame({ swing: Math.sin((f / n) * Math.PI * 2) * 0.05 });
  },
};
