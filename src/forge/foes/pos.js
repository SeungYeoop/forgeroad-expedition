// ④ 본디프 보스: 뼈룡 오스 — 방 오른쪽 벽 화석에 반쯤 묻힌 용의 뼈 (몸 ≈200px)
//   px3 조각 도구로 그림. 왼쪽(방 안)을 향해 나옴 → 그림은 오른쪽을 보게 그리고 방에서 뒤집어 씀
//   오스 머리(osFrame): 긴 용 머리뼈 · 눈구멍(속에 흐린 녹빛 불) · 뒤로 뻗은 뿔 넷 · 아래턱(이빨 듬성 빠짐)
//                      목뼈 마디(reach 만큼 늘어남) — 마디 사이 힘줄이 말라붙은 갈색 띠
//   팔뼈(osArm): 어깨뼈 → 위팔 → 아래팔 → 발톱 넷 (휘두르는 그림 셋)
//   벽 화석(osWall): 바위 결 속에 등뼈 · 갈비 · 골반 · 꼬리뼈가 박힌 큰 바위벽 (갈비 셋은 빠져나갈 자리 rib)
//   빛깔: 뼈 = 누런 상아에서 끝으로 갈수록 갈색 · 바위 = 차가운 잿빛 갈색 · 눈구멍 불 = 흐린 녹빛
import { sculpt, mat, ellR, capF, polyF, U } from "./px3.js";
import { flash } from "./pgm2.js";

const lerp = (a, b, t) => a + (b - a) * t;
const BONE = mat([0x1a140c, 0x3a2e1e, 0x5a4a32, 0x7a684a, 0x9a8a66, 0xb8a984, 0xd4c8a4], { tex: "stone", amp: 0.5 });
const BONED = mat([0x0e0a06, 0x221a10, 0x3a2e1e, 0x52442e, 0x6a5a40, 0x827252, 0x9a8a66], { tex: "stone", amp: 0.5 });
const SINEW = mat([0x0e0604, 0x1e0e08, 0x2e1a0e, 0x402616, 0x52321e, 0x644028, 0x764e32], { tex: "leather", amp: 0.6 });
const ROCK = mat([0x08080a, 0x141416, 0x222224, 0x323030, 0x44403c, 0x58524a, 0x6c665a], { tex: "stone", amp: 1 });
const ROCKD = mat([0x050506, 0x0c0c0e, 0x161618, 0x202022, 0x2c2a2a, 0x383532, 0x44403c], { tex: "stone", amp: 0.9 });
const SOUL = [0x1a2a10, 0x50762e, 0x90c058, 0xdaf4aa];

export const OK = 0.82;
const DW = 260, DH = 150, CX = 40, CY = 80; // CX = 벽 쪽 목뿌리

// p: reach 목 뻗기(0 = 벽에 붙음 ~ 1 = 160px 나옴) · jaw · tilt 머리 숙임 · rage · hurt · shut · loose 머리가 떨어져 나감(목 없음)
export function osFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? OK, ax: CX + 90 });
  const rc = p.reach ?? 0.3, jw = p.jaw ?? 0.1, tl = p.tilt ?? 0;
  const hx = CX + 40 + rc * 120, hy = CY + 6 + tl * 10;
  // ── 목뼈 마디 ──
  if (!p.loose) {
    const n = 3 + Math.round(rc * 5);
    for (let i = 0; i <= n; i++) {
      const u = i / Math.max(1, n), x = lerp(CX - 10, hx - 26, u), y = lerp(CY + 10, hy, u) - Math.sin(u * Math.PI) * 10 * rc;
      S.add(ellR(x, y, 9, 11), i % 2 ? BONED : BONE, { h: 7 });
      S.add(capF([x, y - 8], [x - 6, y - 20], 3, 1.2), BONE, { lift: 1, h: 2 });
      i < n && S.add(capF([x + 4, y + 3], [x + 14, y + 4], 3, 3), SINEW, { lift: -2, h: 2 });
    }
  }
  // ── 아래턱 ──
  const ja = jw * 0.6, JR = (q) => { const c = Math.cos(ja), s = Math.sin(ja), o = [hx - 20, hy + 8], dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };
  const jaw = [[hx - 24, hy + 4], [hx + 60, hy + 12], [hx + 64, hy + 18], [hx - 10, hy + 22]].map(JR);
  S.add(polyF(jaw), BONED, { h: 6 });
  for (let i = 0; i < 7; i++) { if (i === 2 || i === 5) continue; const b = JR([hx - 6 + i * 10, hy + 11]); S.add(polyF([[b[0] - 1.6, b[1]], [b[0], b[1] - 7], [b[0] + 1.6, b[1]]]), BONE, { lift: 3, h: 1 }); }
  // ── 머리뼈 ──
  S.add(polyF([[hx - 30, hy - 14], [hx - 4, hy - 24], [hx + 30, hy - 16], [hx + 68, hy - 2], [hx + 70, hy + 8], [hx + 30, hy + 10], [hx - 26, hy + 10]]), BONE, { h: 14 });
  S.add(ellR(hx - 10, hy - 8, 20, 16), BONE, { blend: 5, h: 5 });
  // 눈구멍 · 콧구멍 · 광대 구멍 (뼈 사이로 뚫림)
  S.carve(ellR(hx + 10, hy - 8, 8, 6, -0.2), 6);
  S.carve(ellR(hx - 12, hy, 7, 5, 0.3), 5);
  S.carve(ellR(hx + 60, hy - 2, 3, 2, 0.4), 3);
  for (let i = 0; i < 4; i++) S.carve(capF([hx - 26 + i * 6, hy - 18 + i], [hx - 22 + i * 7, hy - 6], 0.6, 0.5), 1);
  // 위 이빨
  for (let i = 0; i < 6; i++) { if (i === 3) continue; const x = hx + 2 + i * 11; S.add(polyF([[x - 1.8, hy + 8], [x, hy + 16], [x + 1.8, hy + 8]]), BONE, { lift: 3, h: 1 }); }
  // 뿔 넷 (뒤로)
  for (const [dx, dy, L0, a, far] of [[-20, -18, 44, -2.7, 0], [-14, -20, 36, -2.4, 1], [-28, -6, 30, -2.95, 0], [-8, -22, 22, -2.1, 1]]) {
    const e = [hx + dx + Math.cos(a) * L0, hy + dy + Math.sin(a) * L0], m = [lerp(hx + dx, e[0], 0.5), lerp(hy + dy, e[1], 0.5) - 4];
    S.add(U(capF([hx + dx, hy + dy], m, 5, 3.5), capF(m, e, 3.5, 0.8)), far ? BONED : BONE, { lift: far ? 0 : 3, h: 3 });
  }
  // 금 · 이끼처럼 낀 흙
  S.carve(capF([hx + 30, hy - 14], [hx + 40, hy - 2], 0.7, 0.5), 1.4);
  // 눈구멍 불
  if (!p.shut) { const c = p.rage ? SOUL[3] : SOUL[2]; S.decal(hx + 10, hy - 8, c), S.decal(hx + 9, hy - 7, SOUL[1]), S.decal(hx + 11, hy - 9, SOUL[3]); }
  const out = S.render({ rim: !0 });
  return p.hurt ? flash(out) : out;
}
export const OS_ANIMS = {
  idle: [6, 5], bite: [4, 12, !1], biteW: [4, 8, !1],
  drop: [2, 6], lie: [6, 5], ribW: [5, 9, !1], rib: [4, 12, !1],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
export function osPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), s = Math.sin((f / n) * Math.PI * 2);
  if (nm === "idle") return { reach: 0.25 + s * 0.04, jaw: 0.1 + Math.max(0, s) * 0.08 };
  if (nm === "biteW") return { reach: lerp(0.25, 0.05, t), jaw: t, tilt: -0.5 * t, rage: 1 };
  if (nm === "bite") return { reach: [1, 1, 0.8, 0.5][f], jaw: [1, 0, 0, 0.1][f], tilt: [0, 0.4, 0.3, 0][f], rage: 1 };
  if (nm === "drop") return { loose: 1, jaw: 0.6, tilt: 0.3, rage: 1 };
  if (nm === "lie") return { loose: 1, jaw: 0.3 + s * 0.05, tilt: 0.5 };
  if (nm === "ribW") return { reach: 0.2, jaw: t * 0.8, tilt: -0.3 * t, rage: 1 };
  if (nm === "rib") return { reach: 0.3, jaw: [1, 0.8, 0.5, 0.2][f], rage: 1 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { reach: 0.3 + k * 0.3, jaw: k, tilt: -0.4 * k, rage: f > 2 }; }
  if (nm === "kneel") return { loose: 1, jaw: 0.4, tilt: 0.6, shut: f > 1, hurt: f === 0 };
  if (nm === "hurt") return { reach: 0.25, jaw: 0.6, tilt: -0.3, hurt: f === 0 };
  if (nm === "die") { const k = Math.min(1, f / 9); return { loose: f > 4, reach: 0.3, jaw: 0.8 - k * 0.5, tilt: lerp(-0.3, 0.8, k), shut: f > 8, hurt: f === 0 }; }
  return {};
}
export const pxOs = {
  fw: Math.round(DW * OK), fh: Math.round(DH * OK), w: 80, h: 50, flying: 1,
  anims: OS_ANIMS,
  px: (nm, f, n) => osFrame(osPose(nm, f, n)),
};

// 팔뼈: 어깨가 그림 오른쪽 위 · 휘두름 sw(0 = 들어 올림 · 1 = 앞으로 내려침 · 2 = 끝까지 훑음)
export function osArm(sw = 0) {
  const W = 200, H = 250, S = sculpt(W, H, { k: OK, ax: 100 });
  // 어깨 = 오른쪽 · 각도: 들어 올림(-2.3, 왼쪽 위) → 내려침(-3.6, 왼쪽 아래) → 훑음(-3.9)
  const sh = [175, 110], a0 = sw <= 1 ? lerp(-2.3, -3.6, sw) : lerp(-3.6, -3.9, sw - 1), L1 = 70, L2 = 56;
  const el = [sh[0] + Math.cos(a0) * L1, sh[1] + Math.sin(a0) * L1], a1 = a0 - 0.5, wr = [el[0] + Math.cos(a1) * L2, el[1] + Math.sin(a1) * L2];
  S.add(ellR(sh[0], sh[1] + 6, 22, 16, 0.3), BONED, { h: 8 });
  S.add(U(capF(sh, el, 10, 7), capF(el, wr, 7, 5)), BONE, { h: 7 });
  S.add(ellR(el[0], el[1], 9, 8), BONE, { lift: 2, h: 5 });
  S.add(capF([lerp(el[0], wr[0], 0.1) + 4, lerp(el[1], wr[1], 0.1)], [lerp(el[0], wr[0], 0.9) + 4, lerp(el[1], wr[1], 0.9)], 3, 2.4), BONED, { lift: -1, h: 3 });
  for (let k = 0; k < 4; k++) {
    const fa = a1 + (k - 1.5) * 0.32, m = [wr[0] + Math.cos(fa) * 14, wr[1] + Math.sin(fa) * 14], tip = [m[0] + Math.cos(fa - 0.6) * 26, m[1] + Math.sin(fa - 0.6) * 26];
    S.add(U(capF(wr, m, 4.4, 3.4), capF(m, tip, 3.4, 0.6)), k % 2 ? BONED : BONE, { lift: 3, h: 2.5 });
  }
  return S.render({ rim: !0 });
}
// 벽 화석: 폭 170 × 높이 300 · 왼쪽이 방 쪽 · rib: 박혀 있는 갈비 수(0~3)
export function osWall(rib = 3) {
  const W = 170, H = 300, S = sculpt(W, H, { k: 1, ax: 85 });
  // 바위 (왼쪽 가장자리는 울퉁불퉁)
  const edge = (y) => 22 + Math.sin(y * 0.05) * 10 + Math.sin(y * 0.17 + 1) * 5;
  S.add((x, y) => x > edge(y) && y > 0, ROCK, { h: 20, prof: "flat" });
  for (let i = 0; i < 9; i++) S.carve(capF([edge(i * 34) + 4, i * 34 + 10], [W, i * 34 + 22 + (i % 3) * 6], 1, 1), 2);
  // 등뼈 (위에서 아래로 휜 줄) · 꼬리뼈
  const sp = (u) => [110 + Math.sin(u * 3) * 14, 30 + u * 250];
  for (let i = 0; i < 16; i++) { const [x, y] = sp(i / 15); S.add(ellR(x, y, 8 - i * 0.25, 6), i % 2 ? BONED : BONE, { lift: 2, h: 5 }); S.add(capF([x, y], [x + 14, y - 6], 2.2, 1), BONED, { lift: 2, h: 2 }); }
  // 갈비 (빠져나가는 셋은 rib 수만큼만)
  for (let i = 0; i < 5; i++) {
    const [x, y] = sp(0.12 + i * 0.07), out = i >= 1 && i <= 3;
    if (out && i - 1 >= rib) { S.carve(capF([x - 4, y + 2], [x - 54, y + 30], 4, 3), 4); continue; }
    S.add(U(capF([x - 2, y], [x - 34, y + 14], 4, 3.4), capF([x - 34, y + 14], [x - 52, y + 36], 3.4, 2)), BONE, { lift: 3, h: 3 });
  }
  // 골반 · 뒷다리뼈 (아래)
  const [px0, py0] = sp(0.62);
  S.add(ellR(px0 - 6, py0, 22, 14, 0.4), BONE, { lift: 2, h: 6 });
  S.add(U(capF([px0 - 10, py0 + 8], [px0 - 34, py0 + 46], 7, 5), capF([px0 - 34, py0 + 46], [px0 - 20, py0 + 80], 5, 4)), BONED, { lift: 2, h: 4 });
  // 어깨 자리 (팔이 나오는 구멍) · 목 자리 (머리가 나오는 구멍)
  S.carve(ellR(64, 120, 18, 16), 6), S.carve(ellR(50, 236, 18, 16), 5);
  // 흙 · 바위 금
  for (let i = 0; i < 6; i++) S.carve(capF([40 + i * 20, 10 + i * 46], [60 + i * 16, 40 + i * 46], 0.8, 0.6), 1.2);
  return S.render({ rim: !0 });
}
