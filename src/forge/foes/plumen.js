// ④ 글래스블룸 보스: 빛먹는 나방 루멘 — 날개 폭 ≈190px 의 큰 밤나방
//   px3 조각 도구로 그림. 오른쪽을 본다. 그림 가운데 = 가슴 (날아다니는 몸이라 발바닥 기준이 아님)
//   구조: 털북숭이 가슴(목에 흰 털 깃) → 둥근 머리 · 큰 겹눈 · 깃털 같은 더듬이 둘 · 말린 대롱 입
//         마디진 배(뒤로 처짐, 끝에 털 다발) · 가는 다리 여섯(가시털)
//         앞날개(길고 좁음, 눈알 무늬 · 물결 띠) · 뒷날개(둥글고 넓음, 빛 무늬) — 가까운 쪽 · 먼 쪽(어둡게)
//   빛깔: 벨벳 같은 잿빛 보라 · 날개 가장자리 물결은 옅은 회백 · 먹은 빛이 날개 무늬 · 눈 · 배 마디 틈에서 새어 나옴(glow)
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
const lerp = (a, b, t) => a + (b - a) * t;
import { flash } from "./pgm2.js";

const FUR = mat([0x080608, 0x161016, 0x241a24, 0x342634, 0x463446, 0x5a465a, 0x705a70], { tex: "fur", amp: 0.9, dir: 0.4 });
const FURL = mat([0x1a1816, 0x3a3632, 0x5a544c, 0x7c766a, 0x9e9888, 0xbcb6a4, 0xd8d2c0], { tex: "fur", amp: 0.9, dir: 1.3 });
const WING = mat([0x080608, 0x140e14, 0x221822, 0x30243a, 0x403248, 0x52425a, 0x66546e], { tex: "fur", amp: 0.45, dir: 0.2 });
const WINGF = mat([0x050405, 0x0c080c, 0x140e14, 0x1c141e, 0x261c28, 0x302432, 0x3a2c3c], { tex: "fur", amp: 0.35, dir: 0.2 });
const PALE = mat([0x1a1816, 0x3c3832, 0x5e584e, 0x827a6c, 0xa49c8a, 0xc4bca8, 0xe0d8c4], { tex: "fur", amp: 0.4, dir: 0.2 });
const RUST = mat([0x120806, 0x26120c, 0x3a1c12, 0x50281a, 0x663624, 0x7e4630, 0x96583e], { tex: "fur", amp: 0.4, dir: 0.2 });
const EYEM = mat([0x020204, 0x08080e, 0x10121c, 0x1a1e2c, 0x262c3e, 0x344054, 0x5a6c88], { spec: 1 });
const LEG = mat([0x060406, 0x120c10, 0x1e161c, 0x2c2028, 0x3a2c36, 0x4a3a44, 0x5c4a54], { tex: "fur", amp: 0.5 });
const PROB = mat([0x140a04, 0x2a160a, 0x402212, 0x58301a, 0x704024, 0x8a5230, 0xa4663e], { spec: 0.4 });
// 먹은 빛 (밝기 단계마다 다른 묶음)
const GLOW = [
  mat([0x1a1606, 0x3a320c, 0x5e5212, 0x86761c, 0xae9c2c, 0xd2c048, 0xeede7a]),
  mat([0x3a320c, 0x6a5c16, 0x9c8a26, 0xc8b43c, 0xe8d65c, 0xf8ec8c, 0xfffac8]),
];

export const LK = 0.82;
const DW = 300, DH = 280, CX = 150, CY = 145;
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// 날개 한 장: 어깨 o · 앞전 방향 th · 길이 len · 너비 표(앞전 → 뒷전) · 뒤로 기우는 쪽 sg
//   반환: { poly, at(s, v) } — s 0(어깨)~1(끝) · v 0(앞전)~1(뒷전) 자리
function wing(o, th, len, cw, sg = 1) {
  // 옆에서 보면 수평(뒤로 뻗음)일 때 날개가 눈 쪽으로 누워 짧아 보임 · 뒷전은 늘 몸 뒤쪽
  const d = [Math.cos(th), Math.sin(th)], fs = 0.5 + 0.5 * Math.abs(d[1]);
  let n = [-d[1], d[0]];
  n[0] > 0 && (n = [-n[0], -n[1]]);
  void sg;
  const at = (s, v) => { const c = cw(s) * (0.8 + 0.2 * fs), bow = Math.sin(s * Math.PI) * 4; return [o[0] + d[0] * len * fs * s - n[0] * bow + n[0] * c * v, o[1] + d[1] * len * fs * s - n[1] * bow + n[1] * c * v]; };
  const top = [], bot = [];
  for (let i = 0; i <= 20; i++) { const s = i / 20; top.push(at(s, 0)); bot.push(at(s, 1)); }
  return { poly: polyF([...top, ...bot.reverse()]), at };
}
// 앞날개: 길고 끝이 뾰족하게 둥긂 · 뒷날개: 부채처럼 둥긂
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const FORE = (s) => (20 + 40 * Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.62)) * (1 - 0.9 * sm(0.72, 1, s) ** 1.5);
const HIND = (s) => (22 + 44 * Math.sin(Math.min(1, s) * Math.PI * 0.8)) * (1 - 0.85 * sm(0.6, 1, s) ** 1.3);

// p: flap 날개 각(0 = 위로 · 1 = 아래로) · fold 접음(내려앉음 0~1) · rot 몸 기울기 · glow 먹은 빛(0~1)
//    prob 대롱 입 펴기(0~1) · legs 다리 뻗기(0 = 접음 · 1 = 내려 짚음) · ant 더듬이 들기 · rage · hurt · shut · dust 날개 털기
export function lumenFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? LK, ax: CX }), b = p.bob ?? 0, A = p.rot ?? 0, gl = p.glow ?? 0;
  const R0 = rotp([CX, CY], A);
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const G = gl > 0.55 ? GLOW[1] : GLOW[0];
  const fold = p.fold ?? 0, fl = p.flap ?? 0.3;
  // 날개 각: 위(-2.0) ~ 아래(0.6) · 접으면 등 위로 지붕처럼 눕힘(-2.75)
  const ang = (ph, lag = 0) => lerp(lerp(-1.8, -4.3, Math.max(0, Math.min(1, ph + lag))), -2.75, fold);
  const sh = T(CX + 4, CY - 12), shF = T(CX - 2, CY - 16);
  // ── 먼 쪽 날개 (어둡고 조금 늦게 움직임) ──
  const fF = wing(shF, ang(fl, -0.08) - 0.12, 128 * (1 - fold * 0.25), FORE, -1), hF = wing(T(CX - 8, CY - 10), ang(fl, -0.12) - 0.4, 88, HIND, -1);
  S.add(hF.poly, WINGF, { h: 2, prof: "flat" });
  S.add(fF.poly, WINGF, { h: 2.5, prof: "flat" });
  // ── 배: 마디 여섯 · 끝 털 다발 (뒤로 처짐) ──
  const ab = [0, 1, 2, 3, 4].map((i) => [CX - 22 - i * 8, CY + 8 + i * i * 1.2 + i * 3]);
  S.add(U(...ab.map(([x, y], i) => E(x, y, 13 - i * 1.4, 15 - i * 2, 0.25))), FUR, { h: 14 });
  for (let i = 0; i < 4; i++) S.carve(E(ab[i][0] - 4.5, ab[i][1], 1.3, 13 - i * 2, 0.25), 1.4);
  S.add(E(CX - 56, CY + 38, 7, 6, 0.8), FURL, { blend: 3, h: 3 });
  // 배 마디 틈으로 새는 빛
  gl > 0.1 && S.paint((x, y) => ab.some(([ax, ay], i) => i < 4 && Math.abs(x - (ax - 5)) < 1.2 && Math.abs(y - ay) < 10 - i * 2), G);
  // ── 다리 여섯 (가슴 아래) ──
  const lg = p.legs ?? 0;
  for (let i = 0; i < 3; i++) {
    const hx = CX + 10 - i * 12, hy = CY + 14, kx = hx + 8 - i * 6, ky = hy + 14 + lg * 6, fx = kx + (i - 1) * 6 + lg * (8 - i * 8), fy = ky + 12 + lg * 18;
    S.add(U(C([hx, hy], [kx, ky], 2.6, 2), C([kx, ky], [fx, fy], 2, 1)), LEG, { h: 2 });
    for (let k = 1; k < 4; k++) S.decal(...T(kx + ((fx - kx) * k) / 4 - 1, ky + ((fy - ky) * k) / 4), 0x5c4a54);
  }
  // ── 가슴: 털북숭이 덩어리 + 목 털 깃(흰) ──
  S.add(E(CX, CY, 24, 20, -0.1), FUR, { h: 18 });
  S.add(E(CX - 6, CY - 10, 15, 9, -0.2), FUR, { blend: 6, h: 5 });
  S.add(E(CX + 18, CY - 2, 9, 15, 0.2), FURL, { blend: 5, h: 6 });
  for (let k = 0; k < 5; k++) S.add(C([CX + 14, CY - 12 + k * 6], [CX + 24, CY - 10 + k * 6 + 2], 3, 1.5), FURL, { blend: 2, h: 2 });
  // ── 머리 · 겹눈 · 더듬이 · 대롱 입 ──
  S.add(E(CX + 32, CY + 2, 12, 11), FUR, { h: 11 });
  S.add(E(CX + 36, CY - 1, 8, 8.5), EYEM, { lift: 3, h: 6 });
  const an = p.ant ?? 0;
  for (const [o, dk] of [[0, 0], [-3, 1]]) {
    const r0 = [CX + 36 + o, CY - 9], r1 = [CX + 50 + o - an * 6, CY - 34 - an * 10], r2 = [CX + 68 + o - an * 14, CY - 44 - an * 18];
    S.add(U(C(r0, r1, 1.6, 1.3), C(r1, r2, 1.3, 0.8)), dk ? LEG : FURL, { h: 1.5 });
    // 깃털 가지
    for (let k = 1; k < 9; k++) {
      const s = k / 9, a = s < 0.5 ? r0 : r1, c = s < 0.5 ? r1 : r2, u = s < 0.5 ? s * 2 : (s - 0.5) * 2, x = lerp(a[0], c[0], u), y = lerp(a[1], c[1], u), L = 6 * Math.sin(s * Math.PI);
      S.add(C([x, y], [x - L * 0.8, y - L * 0.3], 0.7, 0.5), dk ? LEG : FURL, { h: 0.8 });
      S.add(C([x, y], [x + L * 0.3, y + L * 0.8], 0.7, 0.5), dk ? LEG : FURL, { h: 0.8 });
    }
  }
  const pr = p.prob ?? 0;
  if (pr > 0.05) {
    const q0 = [CX + 40, CY + 10], q1 = [CX + 50 + pr * 10, CY + 20 + pr * 10], q2 = [CX + 54 + pr * 34, CY + 26 + pr * 26];
    S.add(U(C(q0, q1, 1.8, 1.5), C(q1, q2, 1.5, 1)), PROB, { h: 1.5 });
  } else S.add(E(CX + 41, CY + 13, 3.5, 3.2), PROB, { lift: 2, h: 2 }), S.carve(E(CX + 41, CY + 13, 1.4, 1.2), 1);
  // ── 가까운 날개: 뒷날개 → 앞날개 ──
  const hN = wing(T(CX - 4, CY - 8), ang(fl, -0.04) - 0.45, 94, HIND, -1), fN = wing(sh, ang(fl), 136 * (1 - fold * 0.25), FORE, -1);
  S.add(hN.poly, WING, { h: 3, prof: "flat" });
  // 뒷날개: 바깥 가장자리 옅은 띠 · 빛 무늬 고리
  S.paint((x, y) => hN.poly(x, y) && !wing(T(CX - 4, CY - 8), ang(fl, -0.04) - 0.45, 94, (s) => HIND(s) * 0.8, -1).poly(x, y), PALE);
  { const [ex, ey] = hN.at(0.62, 0.5), r = 12; S.paint((x, y) => hN.poly(x, y) && Math.hypot(x - ex, y - ey) < r, RUST); S.paint((x, y) => hN.poly(x, y) && Math.hypot(x - ex, y - ey) < r * 0.55, gl > 0.1 ? G : PALE); }
  S.add(fN.poly, WING, { h: 3.5, prof: "flat" });
  // 앞날개 무늬: 물결 띠 둘 · 눈알 무늬 · 가장자리 점
  for (const s0 of [0.3, 0.62]) S.paint((x, y) => { if (!fN.poly(x, y)) return !1; for (let v = 0; v <= 1; v += 0.08) { const [qx, qy] = fN.at(s0 + Math.sin(v * 9) * 0.025, v); if (Math.hypot(x - qx, y - qy) < 2.2) return !0; } return !1; }, PALE);
  {
    const [ex, ey] = fN.at(0.46, 0.55);
    S.paint((x, y) => fN.poly(x, y) && Math.hypot(x - ex, y - ey) < 12, RUST);
    S.paint((x, y) => fN.poly(x, y) && Math.hypot(x - ex, y - ey) < 8, WINGF);
    S.paint((x, y) => fN.poly(x, y) && Math.hypot(x - ex, y - ey) < 4.5, gl > 0.1 ? G : PALE);
  }
  for (let k = 1; k < 9; k++) { const [qx, qy] = fN.at(0.2 + k * 0.09, 0.96); S.paint((x, y) => fN.poly(x, y) && Math.hypot(x - qx, y - qy) < 2.4, PALE); }
  // 날개맥: 어깨에서 뻗는 가는 홈
  for (const v of [0.15, 0.4, 0.65, 0.88]) S.carve((x, y) => { if (!fN.poly(x, y)) return !1; for (let s = 0.08; s <= 0.95; s += 0.05) { const [qx, qy] = fN.at(s, v * (0.5 + s * 0.5)); if (Math.hypot(x - qx, y - qy) < 0.9) return !0; } return !1; }, 0.8);
  // 날개를 털면: 비늘 가루
  if (p.dust) for (let k = 0; k < 14; k++) { const [qx, qy] = fN.at(0.3 + ((k * 37) % 60) / 100, 1 + (k % 4) * 0.3); S.decal(qx, qy + (k % 3) * 4, k % 2 ? 0xc4bca8 : 0x827a6c); }
  // ── 눈 빛 ──
  const [ex, ey] = T(CX + 38, CY - 3);
  if (!p.shut) {
    S.decal(ex, ey, p.rage || gl > 0.55 ? 0xfffac8 : 0x8a9cba), S.decal(ex - 1, ey + 1, 0x5a6c88), S.decal(ex + 1, ey - 2, 0xffffff);
    gl > 0.3 && (S.decal(ex - 2, ey + 3, 0xe8d65c), S.decal(ex + 2, ey + 2, 0xc8b43c));
  } else S.decal(ex, ey + 1, 0x262c3e);
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}

const T2 = Math.PI * 2, L = lerp;
const flapAt = (f, n) => 0.5 - Math.cos((f / n) * T2) * 0.5;
export const LUMEN_ANIMS = {
  idle: [8, 10], fly: [6, 14], glide: [4, 4],
  dustW: [5, 9, !1], dust: [6, 14, !1],
  slashW: [5, 9, !1], slash: [4, 14],
  suckW: [5, 8, !1], suck: [6, 10],
  land: [4, 10, !1], feed: [6, 6], burst: [4, 12, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function lumenPose(nm, f, n, glow = 0) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2, s = Math.sin(ph);
  const g = { glow };
  if (nm === "idle") return { ...g, flap: flapAt(f, n) * 0.8 + 0.1, bob: -s * 3, legs: 0.2, ant: 0.2 + s * 0.1 };
  if (nm === "fly") return { ...g, flap: flapAt(f, n), bob: -s * 2, rot: 0.1, legs: 0 };
  if (nm === "glide") return { ...g, flap: 0.45 + s * 0.04, rot: 0.06, bob: s * 0.6 };
  // 가루: 날개를 높이 들고 떪 → 세게 털어 가루를 뿌림
  if (nm === "dustW") return { ...g, flap: L(0.4, 0, t), rot: -0.1 * t, ant: t, bob: (f % 2) * 1.5 };
  if (nm === "dust") return { ...g, flap: [1, 0.2, 1, 0.2, 0.8, 0.4][f], dust: 1, rot: 0.05, ant: 0.6 };
  // 날개 베기: 날개를 뒤로 젖힘 → 접은 채 미끄러지듯 훑음
  if (nm === "slashW") return { ...g, flap: L(0.5, 0.05, t), rot: L(0, -0.2, t), rage: 1, ant: -0.5, legs: 0.6 };
  if (nm === "slash") return { ...g, flap: 0.95, rot: 0.25, rage: 1, ant: -0.8, legs: 0.8, bob: s };
  // 빛 빨기: 대롱 입을 뻗고 날개를 활짝 편 채 맴돎
  if (nm === "suckW") return { ...g, flap: L(0.5, 0.15, t), prob: t, ant: 0.8, rot: 0.08 * t };
  if (nm === "suck") return { ...g, flap: 0.15 + s * 0.1, prob: 1, ant: 0.8 + s * 0.1, rot: 0.08, glow: Math.max(glow, 0.3 + t * 0.4) };
  // 내려앉음 · 빛꽃 먹기 · 다 먹고 빛을 터뜨림
  if (nm === "land") return { ...g, flap: L(0.6, 0.1, t), fold: t * 0.9, legs: 1, prob: t, rot: 0.12 * t };
  if (nm === "feed") return { ...g, fold: 0.9 + s * 0.05, flap: 0.1, legs: 1, prob: 1, rot: 0.12, ant: 0.4 + s * 0.15, glow: Math.max(glow, 0.4 + t * 0.4) };
  if (nm === "burst") return { ...g, flap: [0.05, 1, 0.8, 0.5][f], fold: 0, rage: 1, glow: 1, ant: 1, legs: 0.4 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { ...g, flap: L(0.5, 0, k), rage: f > 2, ant: k, rot: -0.12 * k, dust: f > 3 }; }
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { ...g, hurt: f === 0, fold: 0.6 * k, flap: 0.9, rot: 0.3 * k, shut: f > 1, legs: 1, ant: -0.6 * k }; }
  if (nm === "hurt") return { ...g, hurt: f === 0, flap: 0.8, rot: -0.1, ant: -0.4 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { hurt: f === 0, shut: f > 8, flap: L(0.8, 1, k), fold: 0.3 * k, rot: L(0, 0.9, k), ant: -k, legs: 1, dust: f < 6, glow: Math.max(0, glow - k) }; }
  return g;
}
export const pxLumen = {
  fw: Math.round(DW * LK), fh: Math.round(DH * LK), w: 64, h: 50, flying: 1,
  anims: LUMEN_ANIMS,
  px: (nm, f, n) => lumenFrame(lumenPose(nm, f, n)),
};

// 빛꽃 봉오리: 줄기 끝에 닫힌 유리빛 봉오리 (치면 열리며 빛이 켜짐)
const STEM = mat([0x06100a, 0x0e2014, 0x18321e, 0x22462a, 0x2e5a36, 0x3c7044, 0x4c8854], { tex: "leaf", amp: 0.4 });
const PETAL = mat([0x101a1c, 0x1e3236, 0x2e4c50, 0x426a6c, 0x5a8a88, 0x7aaca6, 0xa8d4cc], { tex: "glass", amp: 0.5 });
export function bloomFrame(p = {}) {
  const S = sculpt(48, 80, { k: 1, ax: 24 }), sh = p.shake ?? 0, op = p.open ?? 0;
  const top = [24 + sh * 1.5, 30];
  S.add(capF([24, 79], [24 + sh * 0.8, 50], 2.4, 2), STEM, { h: 2 });
  S.add(capF([24 + sh * 0.8, 50], top, 2, 1.8), STEM, { h: 2 });
  // 잎 둘
  S.add(ellR(17, 62, 8, 3, -0.5), STEM, { lift: 2, h: 2 });
  S.add(ellR(31 + sh * 0.5, 55, 7, 2.6, 0.6), STEM, { lift: 2, h: 2 });
  // 꽃잎 다섯 (닫히면 봉오리, 열리면 바깥으로)
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k - 2) * (0.28 + op * 0.4), L0 = 16;
    S.add(capF(top, [top[0] + Math.cos(a) * L0, top[1] + Math.sin(a) * L0 * (1 - op * 0.3)], 5.5 - Math.abs(k - 2) * 0.6, 2), PETAL, { lift: 2 + (k === 2 ? 2 : 0), h: 4 });
  }
  op > 0.2 && S.add(ellR(top[0], top[1] - 3, 3, 3), GLOW[1], { lift: 6, h: 2 });
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}
export const pxBloom = {
  fw: 48, fh: 80, w: 24, h: 40,
  anims: { idle: [6, 4], hurt: [2, 10, !1], die: [6, 10, !1] },
  px(nm, f, n) {
    if (nm === "hurt") return bloomFrame({ hurt: f === 0, shake: f ? 1 : -1 });
    if (nm === "die") return bloomFrame({ open: Math.min(1, f / 4), hurt: f === 0 });
    return bloomFrame({ shake: Math.sin((f / n) * T2) * 0.6 });
  },
};
