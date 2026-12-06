// ④ 리프크라운 보스: 잎날 여왕 — 낙엽빛 거대 사마귀 (키 ≈150px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 발바닥 = 그림 맨 아래 줄
//   구조: 가는 걷는 다리 넷 → 잎 모양 넓은 배(잎맥 · 끝이 말려 올라감) → 길게 곧추선 앞가슴 → 세모 머리(큰 겹눈 둘 · 더듬이)
//         낫 다리 둘: 굵은 넓적다리(안쪽 가시 줄) + 접히는 낫(톱니 날)
//   빛깔: 마른 단풍 — 주황 · 녹슨 갈색 · 끝은 검게 탐. 날개는 접힌 마른 잎 두 장(잎맥 · 벌레 먹은 구멍)
//   표지: 가까운 낫에 오래된 이 빠짐 · 배에 이끼 낀 상처
import { sculpt, mat, ellR, capF, polyF, U, lerp } from "./px3.js";
import { flash } from "./pgm2.js";

const SHELL = mat([0x140804, 0x2e1408, 0x4c220c, 0x6c3412, 0x8c4a1a, 0xae6426, 0xcc8438], { tex: "leaf", amp: 0.6 });
const SHELLF = mat([0x0e0603, 0x1e0c05, 0x2e1407, 0x3e1c0a, 0x4e240d, 0x5e2c10, 0x5e2c10], { tex: "leaf", amp: 0.5 });
const LEAF = mat([0x1a0a04, 0x3a1a08, 0x5e2e0e, 0x844616, 0xa8601e, 0xc8802c, 0xe4a446], { tex: "leaf", amp: 0.9 });
const LEAFD = mat([0x100604, 0x22100a, 0x381c0e, 0x4e2a14, 0x643a1a, 0x7a4a22, 0x905a2a], { tex: "leaf", amp: 0.8 });
const BLADE = mat([0x120a04, 0x2a1a0a, 0x4a3214, 0x6e4c20, 0x94682e, 0xbc8c44, 0xe8c070], { spec: 0.6 });
const EYE = mat([0x0a0e04, 0x1a2408, 0x2e3e0e, 0x445a14, 0x5e781c, 0x7c9826, 0xa8c440], { spec: 0.9 });
const MOSS = mat([0x0a1208, 0x16260e, 0x223c14, 0x30501a, 0x40641f, 0x557a28, 0x6e9234], { tex: "fur", amp: 1.4, dir: 1.5 });

export const QK = 0.8;
const DW = 240, DH = 210, G = DH - 1;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: bob · rot (+ = 앞으로 숙임) · piv · neck 앞가슴 각(0 = 곧추섬, + = 앞으로 눕힘) · head 고개 · jaw 큰턱 벌림
//    sc {n, f: [넓적다리 각, 낫 접힘]} (각 0 = 아래로, + = 앞위로 듦 / 접힘 0 = 활짝 펴서 뻗음, 1 = 꽉 접음)
//    wing 날개 펼침(0 = 접음 · 1 = 활짝 · 위협 자세) · legs [앞뒤 ×4] · crouch 웅크림 · hurt · dizzy · rage · shut · fade(숨기: 그림은 그대로, 뇌가 투명도를 씀)
export function queenFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? QK, ax: 110 }), b = 26 + (p.bob ?? 0) + (p.crouch ?? 0) * 14; // 26: 몸을 낮게 (배가 땅 가까이)
  const BL = (c) => mat([0x101010, c, c, c, c, c, c]);
  const M = p.block
    ? { sh: BL(0xae6426), shF: BL(0x5e2c10), leaf: BL(0xc8802c), leafD: BL(0x7a4a22), blade: BL(0xbc8c44), eye: BL(0x7c9826), moss: BL(0x60a040) }
    : { sh: SHELL, shF: SHELLF, leaf: LEAF, leafD: LEAFD, blade: BLADE, eye: EYE, moss: MOSS };
  const R0 = rotp(p.piv ?? [110, G], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));

  // ── 걷는 다리 넷: 가늘고 마디가 높이 꺾임 (거미처럼) ──
  const lg = [0, 0, 0, 0].map((v, i) => (p.legs ?? [])[i] ?? [0, 0]);
  const wleg = (top, i, far) => {
    const t = T(...top), [o, lift] = lg[i], spread = [-46, -30, 30, 46][i], fx = top[0] + o + spread, fy = G - lift;
    // 무릎은 몸보다 높이 솟고, 발은 멀리 벌림 (사마귀 · 거미처럼)
    const kn = [lerp(t, [fx, fy], 0.45)[0], Math.min(t[1], fy) - 16 + (p.crouch ?? 0) * 6];
    S.add(U(capF(t, kn, 3, 2.2), capF(kn, [fx, fy], 2.2, 1.2)), far ? M.shF : M.sh, { lift: far ? 0 : 10, h: 2 });
    S.add(ellR(kn[0], kn[1], 2.6, 2.6), far ? M.shF : M.sh, { lift: far ? 0.5 : 10.5, h: 1.6 });
    // 발끝 갈고리
    S.add(capF([fx, fy], [fx + (i % 2 ? 3 : -3), fy - 1], 1, 0.6), far ? M.shF : M.blade, { lift: far ? 0 : 10, h: 1 });
  };
  wleg([94, 128], 0, !0), wleg([110, 126], 2, !0);

  // ── 날개: 배 위에 접힌 마른 잎 둘 (펼치면 위로 부채처럼) ──
  const wg = p.wing ?? 0;
  const wingLeaf = (far) => {
    const base = T(104, 116), ang = -3.0 + wg * (far ? 1.5 : 1.9) + (far ? -0.08 : 0), len = (far ? 78 : 88) * (1 - wg * 0.08), wd = 16 + wg * 14;
    const d = [Math.cos(ang), Math.sin(ang)], n = [-d[1], d[0]];
    const pts = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12, w = Math.sin(u * Math.PI) ** 0.8 * wd * (u > 0.85 ? 0.8 : 1); pts.push([base[0] + d[0] * len * u + n[0] * w, base[1] + d[1] * len * u + n[1] * w]); }
    for (let i = 12; i >= 0; i--) { const u = i / 12, w = Math.sin(u * Math.PI) ** 0.8 * wd * 0.45; pts.push([base[0] + d[0] * len * u - n[0] * w, base[1] + d[1] * len * u - n[1] * w]); }
    S.add(polyF(pts), far ? M.leafD : M.leaf, { lift: far ? 4 : 13, h: 2, prof: "flat" });
    if (p.block) return;
    // 잎맥: 가운데 줄 + 비스듬한 곁맥 · 벌레 먹은 구멍 · 끝이 검게 탐
    S.carve(capF(base, [base[0] + d[0] * len * 0.95, base[1] + d[1] * len * 0.95], 0.5, 0.4), 1, !1);
    for (let k = 1; k < 7; k++) { const q = [base[0] + d[0] * len * k / 7.5, base[1] + d[1] * len * k / 7.5], w = Math.sin((k / 7.5) * Math.PI) * wd * 0.8; S.carve(capF(q, [q[0] + d[0] * 8 + n[0] * w, q[1] + d[1] * 8 + n[1] * w], 0.4, 0.3), 0.8, !1); }
    !far && S.carve(ellR(base[0] + d[0] * len * 0.55 + n[0] * 6, base[1] + d[1] * len * 0.55 + n[1] * 6, 2.2, 1.6), 12, !1);
    S.tone((x, y) => Math.hypot(x - (base[0] + d[0] * len), y - (base[1] + d[1] * len)) < 12, -0.3);
  };
  wingLeaf(!0);

  // ── 배: 넓은 잎 모양, 끝이 위로 말림 ──
  const ab = [];
  for (let i = 0; i <= 14; i++) { const u = i / 14, x = 104 - u * 76, w = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 20 + 4 * (1 - u); ab.push([x, 120 - u * u * 18 - w * 0.9]); }
  for (let i = 14; i >= 0; i--) { const u = i / 14, x = 104 - u * 76, w = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 20 + 4 * (1 - u); ab.push([x, 124 - u * u * 18 + w * 0.6]); }
  S.add(Pl(ab), M.sh, { h: 9, prof: "round", lift: 6 });
  if (!p.block) {
    for (let k = 1; k < 7; k++) { const x = 100 - k * 10, yy = 122 - ((100 - x) / 76) ** 2 * 18; S.carve(C([x, yy - 14], [x - 3, yy + 10], 0.5, 0.4), 0.9, !1); } // 마디
    S.tone(E(72, 112, 24, 6, 0.15), 0.1);
    S.paint((x, y) => { const q = T(66, 124); return Math.hypot(x - q[0], (y - q[1]) * 1.4) < 6 && Math.sin(x * 1.2 + y) > -0.4; }, M.moss);
  }
  wingLeaf(!1);

  // ── 앞가슴: 길게 곧추선 줄기 (neck 만큼 앞으로 눕힘) ──
  const nk = p.neck ?? 0, base = [112, 120];
  const nAng = -1.45 + nk * 0.9, NL = 62;
  const top = [base[0] + Math.cos(nAng) * NL, base[1] + Math.sin(nAng) * NL];
  S.add(U(C(base, lerp(base, top, 0.5), 8, 5.5), C(lerp(base, top, 0.5), top, 5.5, 6.5)), M.sh, { lift: 12, h: 6 });
  if (!p.block) S.carve(C(lerp(base, top, 0.15), lerp(base, top, 0.9), 0.5, 0.5), 0.8, !1);
  // 가슴 위 잎 모양 덮개 (앞가슴 양옆 얇은 잎 테)
  S.add(polyF([T(...lerp(base, top, 0.35)), [T(...lerp(base, top, 0.55))[0] + 7, T(...lerp(base, top, 0.55))[1]], T(...lerp(base, top, 0.8)), [T(...lerp(base, top, 0.55))[0] - 7, T(...lerp(base, top, 0.55))[1]]]), M.leaf, { lift: 13, h: 1.2, prof: "flat" });
  wleg([100, 130], 1, !1), wleg([116, 128], 3, !1);

  // ── 낫 다리: 어깨(앞가슴 위쪽) → 넓적다리(가시) → 낫(톱니) ──
  const scy = (far) => {
    const [fa, fold] = (p.sc ?? {})[far ? "f" : "n"] ?? [0.6, 0.85];
    const sh = T(...lerp(base, top, 0.78)), m = far ? M.shF : M.sh, lv = far ? 9 : 20;
    const a1 = Math.PI / 2 - fa + A, L1 = 50, kn = [sh[0] + Math.cos(a1) * L1 + (far ? -3 : 0), sh[1] + Math.sin(a1) * L1];
    // 넓적다리 (넓적하고 안쪽에 가시 줄)
    const d1 = [Math.cos(a1), Math.sin(a1)], n1 = [-d1[1], d1[0]];
    S.add(polyF([[sh[0] + n1[0] * 5, sh[1] + n1[1] * 5], [kn[0] + n1[0] * 4, kn[1] + n1[1] * 4], [kn[0] - n1[0] * 6, kn[1] - n1[1] * 6], [sh[0] - n1[0] * 9, sh[1] - n1[1] * 9]]), m, { lift: lv, h: 4, prof: "round" });
    if (!p.block) for (let k = 1; k < 6; k++) { const q = lerp(sh, kn, k / 6), tip = [q[0] - n1[0] * (9 + (k % 2) * 2), q[1] - n1[1] * (9 + (k % 2) * 2)]; S.add(capF([q[0] - n1[0] * 5, q[1] - n1[1] * 5], tip, 1, 0.3), far ? M.shF : M.blade, { lift: lv + 0.5, h: 0.8 }); }
    // 낫: 무릎에서 접힘 (fold 1 = 넓적다리 쪽으로 꺾여 붙음, 0 = 곧게 뻗음)
    const a2 = a1 + Math.PI * (0.15 + 0.8 * fold) * (far ? 1 : 1), L2 = 60;
    const d2 = [Math.cos(a2), Math.sin(a2)], n2 = [-d2[1], d2[0]], tip = [kn[0] + d2[0] * L2, kn[1] + d2[1] * L2];
    const bl = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10, w = (1 - u) * 6.5 + 1.2, cv = Math.sin(u * Math.PI) * 5; bl.push([kn[0] + d2[0] * L2 * u + n2[0] * (w + cv), kn[1] + d2[1] * L2 * u + n2[1] * (w + cv)]); }
    for (let i = 10; i >= 0; i--) { const u = i / 10, w = (1 - u) * 3.5, cv = Math.sin(u * Math.PI) * 5; bl.push([kn[0] + d2[0] * L2 * u + n2[0] * (cv - w) - (i % 2 && i > 1 && !(far === !1 && i === 6) ? n2[0] * 2.4 : 0), kn[1] + d2[1] * L2 * u + n2[1] * (cv - w) - (i % 2 && i > 1 && !(far === !1 && i === 6) ? n2[1] * 2.4 : 0)]); } // 톱니 (가까운 낫은 한 이가 빠짐)
    S.add(polyF(bl), far ? M.shF : M.blade, { lift: lv + 1, h: 2.4, prof: "sharp" });
    S.add(ellR(kn[0], kn[1], 4.4, 4.4), m, { lift: lv + 1.5, h: 3 });
    !p.block && !far && S.tone(polyF(bl.slice(0, 11).map((q, i) => [q[0] - n2[0] * 1.2, q[1] - n2[1] * 1.2]).concat(bl.slice(0, 11).reverse())), 0.2);
    return tip;
  };
  scy(!0);

  // ── 머리: 세모 머리 · 큰 겹눈 · 큰턱 · 더듬이 ──
  const hd = p.head ?? 0, H = T(...top), ha = hd * 0.5 + A + nk * 0.4;
  const hq = (x, y) => rotp(H, ha)([H[0] + x * 1.45, H[1] + y * 1.45]);
  S.add(polyF([hq(-6, -2), hq(4, -12), hq(14, -10), hq(18, -2), hq(14, 8), hq(4, 12), hq(-4, 6)]), M.sh, { lift: 22, h: 5 });
  // 겹눈 (위 양쪽 툭 튀어나옴)
  S.add(ellR(...hq(10, -9), 7, 6.2, ha), M.eye, { lift: 26, h: 3.4 });
  !p.block && S.add(ellR(...hq(1, -10), 5, 4.8, ha), mat(EYE.ramp.map((c, i) => EYE.ramp[Math.max(0, i - 2)]), { spec: 0.7 }), { lift: 21, h: 2 });
  if (!p.block) {
    const q = hq(11, -10);
    S.decal(q[0], q[1] - (p.bob ?? 0) * 0 - b + b, p.rage ? 0xf0ff80 : 0xd8f0a0);
    p.dizzy && S.decal(q[0] - 2, q[1] + 1, 0xf0e0a0);
    p.shut && S.tone(ellR(...hq(10, -9), 5, 4.4, ha), -0.5);
  }
  // 큰턱 (아래 · jaw 만큼 벌림)
  const jw = p.jaw ?? 0;
  S.add(U(capF(hq(12, 8), hq(18, 12 + jw * 3), 1.6, 0.8), capF(hq(8, 9), hq(10, 15 + jw * 4), 1.4, 0.7)), M.blade, { lift: 23, h: 1.2 });
  // 더듬이 (길게 뒤로 휨)
  const at = (p.ant ?? 0) * 0.3;
  for (const [ox, k] of [[6, 1], [2, 0.8]]) {
    const r = hq(ox, -12), m1 = hq(ox + 10, -34 - at * 20), e1 = hq(ox - 6 * k, -54 - at * 10);
    S.add(U(capF(r, m1, 0.6, 0.45), capF(m1, e1, 0.45, 0.3)), M.shF, { lift: 22, h: 0.4 });
  }
  scy(!1);
  const out = S.render({ debug: p.debug, rim: !p.block });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
export const QUEEN_ANIMS = {
  idle: [8, 6], move: [8, 10],
  crossW: [5, 9, !1], cross: [5, 18, !1],
  dashW: [4, 9, !1], dash: [3, 16], dashEnd: [4, 12, !1],
  leafW: [5, 9, !1], leaf: [5, 14, !1],
  hide: [4, 8, !1], hidden: [4, 3], pounce: [4, 14, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
const walkL = (f, n, a, l) => [0, 1, 2, 3].map((i) => { const ph = (f / n) * T2 + (i % 2 ? Math.PI : 0) + (i >> 1) * 0.6; return [a * Math.sin(ph), l * Math.max(0, Math.cos(ph))]; });
export function queenPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph);
  // 대기: 잎이 바람에 흔들리듯 앞뒤로 천천히 흔들림 · 낫을 기도하듯 접어 듦
  if (nm === "idle") return { bob: s * 0.6, rot: s * 0.03, piv: [110, G], neck: 0.05 + s * 0.04, sc: { n: [0.7, 0.92], f: [0.65, 0.95] }, head: Math.sin(ph * 2) * 0.1, ant: s };
  if (nm === "move") return { bob: -Math.abs(Math.cos(ph)) * 1.2, legs: walkL(f, n, 9, 5), neck: 0.12, sc: { n: [0.7, 0.92], f: [0.65, 0.95] }, rot: Math.sin(ph) * 0.02, ant: s };
  // 두 낫 교차: 두 낫을 높이 펼쳐 듦 → 앞으로 X자로 내리그음
  if (nm === "crossW") return { neck: L(0.05, -0.1, t), sc: { n: [L(0.7, 2.6, t), L(0.92, 0.25, t)], f: [L(0.65, 2.4, t), L(0.95, 0.3, t)] }, wing: 0.3 * t, rage: 1, jaw: t * 0.5, rot: -0.05 * t };
  if (nm === "cross") return { neck: [0, 0.25, 0.4, 0.4, 0.3][f], sc: { n: [[2.4, 0.2], [1.6, 0.1], [0.9, 0.2], [0.6, 0.5], [0.6, 0.8]][f], f: [[2.2, 0.25], [1.9, 0.15], [1.1, 0.15], [0.7, 0.4], [0.6, 0.8]][f] }, rot: [0, 0.08, 0.12, 0.1, 0.05][f], wing: 0.3, rage: 1, legs: [[0, 0], [0, 0], [6, 0], [8, 0]] };
  // 순간 베기: 몸을 낮춰 웅크림 → 낮게 쭉 뻗어 미끄러지며 벰 → 멈춰 섬
  if (nm === "dashW") return { crouch: L(0, 0.8, t), neck: L(0, 0.7, t), sc: { n: [L(0.7, 0.4, t), L(0.92, 1, t)], f: [L(0.65, 0.35, t), 1] }, rage: 1, rot: 0.06 * t };
  if (nm === "dash") return { crouch: 0.6, neck: 1.1, sc: { n: [1.2, 0.05], f: [1.0, 0.1] }, rot: 0.1, rage: 1, wing: 0.15, legs: [[-14, 2], [-10, 4], [-12, 3], [-8, 5]] };
  if (nm === "dashEnd") return { crouch: [0.5, 0.3, 0.15, 0][f], neck: [0.9, 0.6, 0.3, 0.1][f], sc: { n: [[1.0, 0.3], [0.8, 0.6], [0.7, 0.8], [0.7, 0.9]][f], f: [[0.9, 0.3], [0.7, 0.6], [0.65, 0.85], [0.65, 0.95]][f] }, rage: 1 };
  // 잎 칼날: 날개를 활짝 펼쳐 떪 → 날개짓으로 잎 칼날을 날림
  if (nm === "leafW") return { wing: L(0.2, 1, t), neck: -0.1 * t, sc: { n: [L(0.7, 1.4, t), 0.9], f: [L(0.65, 1.3, t), 0.9] }, rot: -0.06 * t, rage: 1, ant: 1 };
  if (nm === "leaf") return { wing: [1, 0.5, 0.9, 0.4, 0.7][f], neck: -0.05, sc: { n: [1.4, 0.9], f: [1.3, 0.9] }, rot: [-0.06, 0, -0.04, 0.02, -0.02][f], rage: 1 };
  // 숨기: 몸을 낮추고 낫을 접어 잎더미처럼 — 덮치기: 튀어 올라 두 낫으로
  if (nm === "hide") return { crouch: L(0, 1, t), neck: L(0, 0.9, t), wing: 0, sc: { n: [0.3, 1], f: [0.3, 1] }, head: 0.4 * t };
  if (nm === "hidden") return { crouch: 1, neck: 0.9, sc: { n: [0.3, 1], f: [0.3, 1] }, head: 0.4, bob: s * 0.3 };
  if (nm === "pounce") return { crouch: [0.6, 0, 0, 0.2][f], neck: [0.6, 0.2, 0.4, 0.5][f], sc: { n: [[1.6, 0.3], [2.2, 0.15], [1.2, 0.2], [0.8, 0.6]][f], f: [[1.5, 0.3], [2.0, 0.2], [1.1, 0.25], [0.7, 0.6]][f] }, wing: [0.4, 0.8, 0.5, 0.2][f], rage: 1, legs: [[-6, 6], [-4, 8], [6, 6], [8, 4]] };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { wing: k, neck: -0.2 * k, sc: { n: [0.7 + 1.6 * k, 0.9 - 0.6 * k], f: [0.65 + 1.5 * k, 0.95 - 0.6 * k] }, jaw: k, rage: f > 2, rot: -0.06 * k, ant: k }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, dizzy: 1, crouch: k, neck: 0.8 * k, head: 0.5 * k, sc: { n: [0.2, 0.6], f: [0.2, 0.6] }, rot: 0.08 * k, wing: 0.2 }; }
  if (nm === "hurt") return { hurt: f === 0, neck: -0.15, sc: { n: [1, 0.6], f: [0.9, 0.6] }, wing: 0.3 };
  if (nm === "die") {
    // 낫이 떨리며 풀림 → 앞가슴이 꺾여 숙여짐 → 다리가 접히며 주저앉음 → 날개가 마른 잎처럼 펼쳐진 채 굳음
    const k = Math.min(1, f / 9);
    return { hurt: f === 0, dizzy: f < 8, shut: f >= 10, crouch: k, neck: L(0, 1.3, k), head: L(0, 0.8, k), sc: { n: [L(0.7, 0.1, k), L(0.9, 0.2, k)], f: [L(0.65, 0.05, k), L(0.95, 0.2, k)] }, wing: f < 6 ? 0.6 : L(0.6, 0.35, (f - 6) / 7), rot: 0.06 * k, jaw: 0.4, legs: [[-6 * k, 0], [-4 * k, 0], [6 * k, 0], [8 * k, 0]] };
  }
  return {};
}
export const pxQueen = {
  fw: Math.round(DW * QK), fh: Math.round(DH * QK), w: 64, h: 110,
  anims: QUEEN_ANIMS,
  px(nm, f, n) {
    return queenFrame(queenPose(nm, f, n));
  },
};
