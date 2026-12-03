// 전설 32종 시전 연출 (품질 계획 ② 2-8): 전설마다 고유 문양을 도트로 그려 굽고, 시전 때 화면이 0.2초 어두워져 그 빛만 남는다
//   문양 = 이름 그대로의 그림 하나 (망치와 낙뢰 · 거꾸로 꽂힌 검과 불꽃 · 모래 벌레의 이빨 고리 · 모래시계 …) + 금빛 테두리 없음(도트 외곽선만)
//   14장: 0~4 가운데서 바깥으로 그려지며 가장자리가 가장 밝음 → 5~9 사선 반짝임이 한 번 지나감 → 10~13 흩어지며 위로 사라짐 (20장/초 = 0.7초)
//   쓰는 법: cast(sc, it) — it.id가 F-LG-xx인 전설 아이템. 주인공 머리 위에 문양 · 발밑에 속성 터짐 · 화면 0.2초 어둡게
import { Buf, PAL5 } from "./pfx.js";
import * as SKF from "./skillfx.js";

const W = 48, H = 48, C = 24, N = 14;
const GOLD = [0xfff0b0, 0xe8c060, 0xb88a30, 0x7a5418, 0x3a280c];
const STEEL = [0xf0f0f4, 0xc8ccd4, 0x8e949e, 0x585e68, 0x262a30];
const WOOD = [0xd8a870, 0xa87a48, 0x7a5432, 0x543820, 0x2a1c10];
const BLOOD = PAL5.phys;
const P = (k) => PAL5[k] ?? STEEL;

// ── 그리기 도우미 (Buf 위) ──
const tl = (B, x0, y0, x1, y1, c, w = 1) => {
  if (w <= 1) return B.line(x0, y0, x1, y1, c);
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let i = 0; i <= n; i++) B.disc(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w / 2, c);
};
const arc = (B, cx, cy, r, a0, a1, c, w = 1) => {
  const n = Math.ceil(Math.abs(a1 - a0) * r * 2);
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; w > 1 ? B.disc(x, y, w / 2, c) : B.px(x, y, c); }
};
const rect = (B, x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) B.px(x, y, c); };
const zig = (B, pts, c, c2) => { for (let i = 1; i < pts.length; i++) (c2 != null && B.line(pts[i - 1][0] + 1, pts[i - 1][1], pts[i][0] + 1, pts[i][1], c2), B.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c)); };
const star4 = (B, x, y, L, c, c0) => { B.line(x - L, y, x + L, y, c); B.line(x, y - L, x, y + L, c); B.px(x, y, c0 ?? c); };
// 검 한 자루 (끝이 ang 쪽): 날 두 면 · 날밑 · 손잡이 · 머리
const sword = (B, x, y, ang, L, pal, grip = WOOD) => {
  const c = Math.cos(ang), s = Math.sin(ang), nx = -s, ny = c;
  const tx = x + c * L, ty = y + s * L;
  B.tri(x + nx * 2.4, y + ny * 2.4, x - nx * 2.4, y - ny * 2.4, tx, ty, pal[2]);
  B.tri(x + nx * 2.4, y + ny * 2.4, x, y, tx, ty, pal[1]);
  B.line(x, y, tx - c, ty - s, pal[0]);
  tl(B, x + nx * 5, y + ny * 5, x - nx * 5, y - ny * 5, GOLD[2], 2);
  tl(B, x, y, x - c * 7, y - s * 7, grip[2], 2);
  B.disc(x - c * 8.5, y - s * 8.5, 1.6, GOLD[1]);
};

// ── 문양 32 ── 각 (B) => 팔레트 대표 (외곽선 색은 첫 팔레트의 가장 어두운 색)
const EMB = {
  "F-LG-01": [P("lightning"), (B, L) => { // 천둥 심판: 망치 + 양옆 낙뢰
    tl(B, 24, 42, 24, 18, WOOD[2], 3);
    rect(B, 13, 9, 35, 19, STEEL[2]); rect(B, 13, 9, 35, 11, STEEL[1]); rect(B, 13, 18, 35, 19, STEEL[3]);
    B.line(24, 10, 24, 18, L[2]);
    zig(B, [[9, 4], [6, 13], [10, 15], [5, 26]], L[1], L[3]); zig(B, [[39, 4], [42, 13], [38, 15], [43, 26]], L[1], L[3]);
  }],
  "F-LG-02": [P("fire"), (B, L) => { // 잿불 기사의 맹세: 거꾸로 꽂힌 검 + 양옆 불혀
    for (const s of [-1, 1]) { B.tri(24 + s * 6, 40, 24 + s * 15, 14, 24 + s * 10, 40, L[3]); B.tri(24 + s * 8, 38, 24 + s * 14, 20, 24 + s * 10, 38, L[2]); B.px(24 + s * 14, 19, L[1]); }
    sword(B, 24, 12, Math.PI / 2, 30, STEEL);
  }],
  "F-LG-03": [P("wind"), (B, L) => { // 안개 사냥꾼: 활 + 흐르는 안개 줄
    arc(B, 30, 24, 17, Math.PI * 0.62, Math.PI * 1.38, WOOD[2], 2.4);
    B.line(30 + Math.cos(Math.PI * 0.62) * 17, 24 + Math.sin(Math.PI * 0.62) * 17, 30 + Math.cos(Math.PI * 1.38) * 17, 24 + Math.sin(Math.PI * 1.38) * 17, STEEL[1]);
    for (let k = 0; k < 3; k++) for (let x = 6; x < 44; x++) (x + k * 3) % 5 < 3 && B.px(x, 14 + k * 9 + Math.round(Math.sin(x * 0.35 + k) * 1.5), k === 1 ? L[1] : L[2]);
  }],
  "F-LG-04": [P("earth"), (B, L) => { // 산맥의 심장: 두 봉우리 + 불타는 심장
    B.tri(4, 42, 17, 12, 30, 42, L[3]); B.tri(17, 42, 32, 6, 46, 42, L[2]); B.tri(28, 12, 32, 6, 36, 12, L[0]); B.tri(14, 17, 17, 12, 20, 17, L[1]);
    const F = PAL5.fire; B.disc(21, 29, 3.2, F[2]); B.disc(27, 29, 3.2, F[2]); B.tri(17.8, 30, 30.2, 30, 24, 38, F[2]); B.px(21, 28, F[0]); B.px(20, 29, F[1]);
  }],
  "F-LG-05": [P("poison"), (B, L) => { // 역병 군주의 낫: 자루 + 휘어진 날 + 떨어지는 방울
    tl(B, 12, 44, 30, 6, WOOD[2], 2.4);
    arc(B, 18, 12, 15, -0.25, 1.55, STEEL[2], 3.2); arc(B, 18, 12, 15.5, -0.15, 1.45, STEEL[1], 1);
    for (const [x, y] of [[33, 22], [29, 30], [34, 34]]) (B.disc(x, y, 1.6, L[2]), B.px(x, y - 2, L[2]), B.px(x - 1, y - 1, L[0]));
  }],
  "F-LG-06": [P("fire"), (B, L) => { // 이그나르의 군기창: 창 + 펄럭이는 깃발 + 불꽃 무늬
    tl(B, 14, 46, 14, 8, WOOD[2], 2); B.tri(11, 9, 17, 9, 14, 1, STEEL[1]);
    for (let x = 16; x <= 38; x++) { const w = Math.round(Math.sin(x * 0.4) * 2); for (let y = 10 + w; y <= 26 + w - (x > 34 ? (x - 34) * 2 : 0); y++) B.px(x, y, y < 13 + w ? L[1] : L[2]); }
    B.tri(23, 22, 27, 12, 31, 22, L[0]); B.tri(25, 22, 27, 16, 29, 22, L[3]);
  }],
  "F-LG-07": [P("ice"), (B, L) => { // 크리오스의 비늘: 비늘 세 줄 + 눈꽃
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r % 2); i++) { const x = 12 + i * 8 + (r % 2) * 4, y = 22 + r * 7; arc(B, x, y, 5, 0, Math.PI, L[2], 2); arc(B, x, y, 5, 0.3, Math.PI - 0.3, L[1], 1); }
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; B.line(24 - Math.cos(a) * 8, 10 - Math.sin(a) * 8, 24 + Math.cos(a) * 8, 10 + Math.sin(a) * 8, L[1]); }
    B.px(24, 10, L[0]);
  }],
  "F-LG-08": [P("earth"), (B, L) => { // 사구 포식자: 모래 벌레 입 — 안으로 난 이빨 고리
    B.ring(24, 24, 18, 4, L[2]); B.ring(24, 24, 18, 1, L[1]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); B.tri(24 + c * 14 - s * 2.5, 24 + s * 14 + c * 2.5, 24 + c * 14 + s * 2.5, 24 + s * 14 - c * 2.5, 24 + c * 6, 24 + s * 6, STEEL[i % 2 ? 1 : 0]); }
    B.disc(24, 24, 3.5, L[4]);
  }],
  "F-LG-09": [GOLD, (B, L) => { // 영겁의 톱니: 톱니바퀴 + 공전하는 원반 셋
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; tl(B, 24 + Math.cos(a) * 11, 24 + Math.sin(a) * 11, 24 + Math.cos(a) * 16, 24 + Math.sin(a) * 16, L[2], 3.4); }
    B.disc(24, 24, 12, L[2]); B.ring(24, 24, 12, 1, L[1]); B.disc(24, 24, 4.5, L[4]);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 - 0.5; B.ring(24 + Math.cos(a) * 21, 24 + Math.sin(a) * 21, 2.6, 1.2, STEEL[1]); }
  }],
  "F-LG-10": [P("arcane"), (B, L) => { // 칠색 지팡이: 지팡이 + 머리 위 일곱 빛 구슬 호
    tl(B, 16, 46, 26, 14, WOOD[2], 2.4); B.disc(27, 12, 3, L[2]); B.px(26, 11, L[0]);
    ["fire", "ice", "lightning", "poison", "wind", "light", "dark"].forEach((k, i) => { const a = Math.PI * (1.08 + i * 0.14), Q = PAL5[k]; B.disc(27 + Math.cos(a) * 17, 22 + Math.sin(a) * 17, 2.2, Q[2]); B.px(27 + Math.cos(a) * 17 - 1, 22 + Math.sin(a) * 17 - 1, Q[0]); });
  }],
  "F-LG-11": [P("wind"), (B, L) => { // 아에로스의 날개: 깃 다섯 장씩 두 날개
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -0.25 - i * 0.24, len = 20 - i * 2; tl(B, 24 + s * 3, 26 + i, 24 + s * (3 + Math.cos(a) * len), 26 + i + Math.sin(a) * len * 0.9, i % 2 ? L[2] : L[1], 2.4); }
    B.disc(24, 28, 3, L[3]);
  }],
  "F-LG-12": [P("dark"), (B, L) => { // 녹턴의 그림자 왕관: 세 뿔 왕관 + 가운데 눈
    rect(B, 10, 30, 38, 38, L[3]); rect(B, 10, 30, 38, 31, L[2]);
    for (const x of [10, 24, 38]) B.tri(x - 5, 31, x, x === 24 ? 8 : 14, x + 5, 31, L[2]);
    B.ell(24, 34, 5, 2.4, L[0]); B.disc(24, 34, 1.4, L[4]);
    for (const x of [10, 38]) B.disc(x, 15, 1.4, L[1]); B.disc(24, 9, 1.6, L[1]);
  }],
  "F-LG-13": [STEEL, (B, L) => { // 첫 번째 검: 곧게 선 검 + 둘레 여덟 속성 점
    sword(B, 24, 34, -Math.PI / 2, 28, STEEL);
    ["fire", "ice", "lightning", "poison", "dark", "light", "earth", "wind"].forEach((k, i) => { const a = (i / 8) * Math.PI * 2, Q = PAL5[k]; B.disc(24 + Math.cos(a) * 19, 24 + Math.sin(a) * 19, 2, Q[2]); B.px(24 + Math.cos(a) * 19, 24 + Math.sin(a) * 19 - 1, Q[0]); });
  }],
  "F-LG-14": [STEEL, (B, L) => { // 일섬: 반쯤 벤 달 + 화면을 가르는 한 줄
    B.ring(24, 24, 13, 2, GOLD[2]); arc(B, 24, 24, 13, -2.6, -0.5, GOLD[1], 1);
    for (let x = 0; x < W; x++) { const k = 1 - Math.abs(x - 24) / 24; B.px(x, 24, k > 0.6 ? L[0] : L[1]); k > 0.35 && B.px(x, 23, L[2]); }
    star4(B, 24, 24, 4, L[1], L[0]);
  }],
  "F-LG-15": [P("fire"), (B, L) => { // 천권: 쥔 주먹 + 바깥으로 터지는 선
    rect(B, 15, 17, 33, 33, WOOD[1]); rect(B, 15, 17, 33, 19, WOOD[0]);
    for (const x of [20, 25, 30]) B.line(x, 17, x, 24, WOOD[3]); rect(B, 12, 22, 15, 30, WOOD[2]); rect(B, 18, 33, 30, 38, STEEL[2]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; B.line(24 + Math.cos(a) * 18, 26 + Math.sin(a) * 18, 24 + Math.cos(a) * 23, 26 + Math.sin(a) * 23, L[i % 2 ? 1 : 2]); }
  }],
  "F-LG-16": [P("lightning"), (B, L) => { // 뇌룡의 꼬리: S자 비늘 꼬리 + 끝의 번개 가시
    for (let i = 0; i <= 26; i++) { const t = i / 26, x = 10 + t * 26, y = 24 + Math.sin(t * Math.PI * 2) * 11; B.disc(x, y, 3.4 - t * 2, i % 3 ? L[3] : L[2]); B.px(x, y - 2, L[1]); }
    zig(B, [[36, 24], [41, 18], [39, 24], [45, 20]], L[0], L[2]); B.tri(34, 22, 40, 14, 38, 26, L[1]);
  }],
  "F-LG-17": [P("fire"), (B, L) => { // 종말의 쇠뇌: 쇠뇌 + 떨어지는 유성
    arc(B, 24, 30, 15, Math.PI * 1.15, Math.PI * 1.85, WOOD[2], 2.4); B.line(11, 25, 37, 25, STEEL[1]);
    tl(B, 24, 18, 24, 44, WOOD[3], 3); tl(B, 24, 14, 24, 30, STEEL[2], 1.6); B.tri(22, 15, 26, 15, 24, 11, STEEL[0]);
    B.disc(38, 9, 3.4, L[2]); B.px(37, 8, L[0]); tl(B, 39, 8, 46, 2, L[3], 2);
  }],
  "F-LG-18": [P("light"), (B, L) => { // 금서 「황혼」: 펼친 책 — 왼쪽 빛 · 오른쪽 어둠
    const D = PAL5.dark;
    B.tri(6, 14, 23, 18, 23, 40, L[2]); B.tri(6, 14, 6, 36, 23, 40, L[2]); B.tri(42, 14, 25, 18, 25, 40, D[2]); B.tri(42, 14, 42, 36, 25, 40, D[2]);
    for (let k = 0; k < 4; k++) (B.line(9, 19 + k * 4, 20, 22 + k * 4, L[1]), B.line(39, 19 + k * 4, 28, 22 + k * 4, D[1]));
    tl(B, 24, 17, 24, 41, WOOD[3], 2); star4(B, 14, 8, 3, L[0]); B.disc(34, 8, 3, D[3]); B.disc(35, 7, 2.4, 0x000000);
  }],
  "F-LG-19": [P("dark"), (B, L) => { // 사신: 해골 + 뒤로 걸친 낫
    arc(B, 30, 14, 16, 0.2, 2.3, STEEL[2], 3); tl(B, 38, 46, 30, 6, WOOD[3], 2);
    B.disc(21, 21, 9, STEEL[1]); rect(B, 16, 27, 26, 32, STEEL[1]); B.disc(18, 21, 2.4, L[4]); B.disc(24, 21, 2.4, L[4]); B.px(18, 21, L[1]); B.px(24, 21, L[1]);
    for (const x of [18, 21, 24]) B.line(x, 29, x, 32, STEEL[3]);
  }],
  "F-LG-20": [P("lightning"), (B, L) => { // 하늘을 꿰는 창: 아래로 내리꽂는 창 + 감긴 번개
    tl(B, 24, 2, 24, 34, WOOD[2], 2.4); B.tri(19, 34, 29, 34, 24, 46, STEEL[1]); B.line(24, 35, 24, 44, STEEL[0]);
    zig(B, [[24, 4], [17, 12], [30, 18], [17, 26], [28, 32], [22, 40]], L[1], L[3]);
  }],
  "F-LG-21": [P("dark"), (B, L) => { // 천 개의 그림자: 겹쳐 흩어지는 단검 셋
    sword(B, 30, 36, -Math.PI / 2 + 0.5, 20, [L[3], L[3], L[4], L[4], L[4]], [L[4], L[4], L[4], L[4], L[4]]);
    sword(B, 26, 36, -Math.PI / 2 + 0.25, 22, [L[1], L[2], L[3], L[3], L[4]], [L[3], L[3], L[3], L[3], L[4]]);
    sword(B, 21, 36, -Math.PI / 2, 24, STEEL);
  }],
  "F-LG-22": [P("poison"), (B, L) => { // 생명의 나무 지팡이: 줄기 · 가지 · 잎 뭉치
    tl(B, 24, 46, 24, 22, WOOD[2], 3.4); tl(B, 24, 30, 14, 20, WOOD[2], 2); tl(B, 24, 27, 34, 17, WOOD[2], 2); tl(B, 24, 24, 24, 12, WOOD[2], 2);
    for (const [x, y, r] of [[14, 16, 5], [34, 13, 5.5], [24, 9, 6], [19, 10, 4], [29, 8, 4]]) (B.disc(x, y, r, L[3]), B.disc(x - 1, y - 1, r - 2, L[2]), B.px(x - 2, y - 2, L[0]));
  }],
  "F-LG-23": [BLOOD, (B, L) => { // 피의 광전사: 양날 도끼 + 핏방울
    tl(B, 24, 46, 24, 6, WOOD[2], 2.4);
    for (const s of [-1, 1]) { arc(B, 24 + s * 4, 14, 11, s > 0 ? -1.3 : Math.PI - 1.3 + 2.6 - 2.6, s > 0 ? 1.3 : Math.PI + 1.3, STEEL[2], 3); B.tri(24, 9, 24 + s * 13, 4, 24 + s * 13, 24, STEEL[2]); arc(B, 24 + s * 4, 14, 11.5, s > 0 ? -1.1 : Math.PI - 1.1, s > 0 ? 1.1 : Math.PI + 1.1, STEEL[0], 1); }
    for (const [x, y] of [[33, 30], [16, 34], [30, 40]]) (B.disc(x, y, 1.8, L[1]), B.px(x, y - 2, L[1]));
  }],
  "F-LG-24": [P("ice"), (B, L) => { // 절대 빙벽: 벽돌 얼음벽 + 위로 솟은 고드름
    rect(B, 8, 22, 40, 42, L[2]);
    for (let r = 0; r < 4; r++) { B.line(8, 22 + r * 5, 40, 22 + r * 5, L[3]); for (let x = 8 + (r % 2) * 4; x < 40; x += 8) B.line(x, 22 + r * 5, x, 27 + r * 5, L[3]); }
    for (let i = 0; i < 5; i++) B.tri(9 + i * 7, 22, 12 + i * 7, 6 + (i % 2) * 6, 15 + i * 7, 22, L[1]);
    B.line(26, 24, 21, 38, L[0]);
  }],
  "F-LG-25": [P("arcane"), (B, L) => { // 시간 여행자의 망토: 모래시계
    rect(B, 12, 4, 36, 6, WOOD[2]); rect(B, 12, 42, 36, 44, WOOD[2]); tl(B, 13, 6, 13, 42, WOOD[3], 2); tl(B, 35, 6, 35, 42, WOOD[3], 2);
    B.tri(16, 8, 32, 8, 24, 24, L[3]); B.tri(16, 40, 32, 40, 24, 24, L[3]); B.tri(19, 12, 29, 12, 24, 22, GOLD[1]); B.tri(18, 40, 30, 40, 24, 33, GOLD[1]);
    B.line(24, 22, 24, 34, GOLD[0]);
  }],
  "F-LG-26": [STEEL, (B, L) => { // 무한 원반: 셋으로 갈라지는 차크람
    [[24, 12], [13, 32], [35, 32]].forEach(([x, y], i) => { B.ring(x, y, 8, 3, L[2]); B.ring(x, y, 8, 1, L[1]); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + i; B.tri(x + Math.cos(a) * 7, y + Math.sin(a) * 7, x + Math.cos(a + 0.5) * 7, y + Math.sin(a + 0.5) * 7, x + Math.cos(a + 0.2) * 11, y + Math.sin(a + 0.2) * 11, L[0]); } });
    arc(B, 24, 26, 6, 0, Math.PI * 2, PAL5.arcane[2]);
  }],
  "F-LG-27": [P("dark"), (B, L) => { // 별을 끄는 사슬: 고리 사슬 원 + 가운데 꺼져 가는 별
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = 24 + Math.cos(a) * 17, y = 24 + Math.sin(a) * 17; i % 2 ? B.ell(x, y, 3.4, 2, STEEL[2]) : B.ell(x, y, 2, 3.4, STEEL[1]); B.px(x, y, L[4]); }
    star4(B, 24, 24, 7, GOLD[2], GOLD[0]); B.line(19, 19, 29, 29, GOLD[3]); B.line(19, 29, 29, 19, GOLD[3]); B.disc(24, 24, 2, L[3]);
  }],
  "F-LG-28": [GOLD, (B, L) => { // 황금 변성의 앞치마: 연금 원 — 원 · 세모 · 속 원
    B.ring(24, 24, 19, 2, L[2]); B.ring(24, 24, 8, 1, L[1]);
    const T = [0, 1, 2].map((k) => [24 + Math.cos(-Math.PI / 2 + (k * 2 * Math.PI) / 3) * 18, 24 + Math.sin(-Math.PI / 2 + (k * 2 * Math.PI) / 3) * 18]);
    for (let k = 0; k < 3; k++) B.line(T[k][0], T[k][1], T[(k + 1) % 3][0], T[(k + 1) % 3][1], L[1]);
    T.forEach(([x, y]) => B.disc(x, y, 2, L[0])); B.disc(24, 24, 2.4, L[2]);
  }],
  "F-LG-29": [P("earth"), (B, L) => { // 대지 거신의 갑주: 커다란 투구 — 둥근 머리 · 눈구멍 · 코 가리개 · 뺨 판
    for (let y = 6; y <= 30; y++) { const hw = Math.sqrt(Math.max(0, 1 - ((y - 24) / 18) ** 2)) * 16; for (let x = Math.round(24 - hw); x <= 24 + hw; x++) B.px(x, y, x < 20 ? STEEL[1] : STEEL[2]); }
    rect(B, 8, 24, 13, 40, STEEL[2]); rect(B, 35, 24, 40, 40, STEEL[3]); rect(B, 14, 22, 34, 25, L[4]); rect(B, 22, 22, 26, 36, STEEL[1]);
    B.line(24, 6, 24, 20, STEEL[0]); for (const x of [12, 36]) B.disc(x, 30, 1, GOLD[1]);
  }],
  "F-LG-30": [P("light"), (B, L) => { // 별사냥꾼의 활: 활 + 별을 단 화살
    arc(B, 18, 24, 18, -1.15, 1.15, WOOD[2], 2.4); B.line(18 + Math.cos(-1.15) * 18, 24 + Math.sin(-1.15) * 18, 18 + Math.cos(1.15) * 18, 24 + Math.sin(1.15) * 18, STEEL[1]);
    B.line(8, 24, 38, 24, WOOD[1]); B.tri(8, 21, 12, 24, 8, 27, STEEL[1]);
    star4(B, 41, 24, 6, L[1], L[0]); B.line(38, 21, 44, 27, L[2]); B.line(38, 27, 44, 21, L[2]);
  }],
  "F-LG-31": [STEEL, (B, L) => { // 세 자루의 검: 아래에서 부채처럼 퍼진 셋
    sword(B, 24, 38, -Math.PI / 2 - 0.55, 24, STEEL); sword(B, 24, 38, -Math.PI / 2 + 0.55, 24, STEEL); sword(B, 24, 38, -Math.PI / 2, 28, STEEL);
  }],
  "F-LG-32": [P("arcane"), (B, L) => { // 삼원소 구슬: 불 · 얼음 · 번개 구슬 셋 + 이어진 고리
    arc(B, 24, 26, 13, 0, Math.PI * 2, L[3]);
    [["fire", 24, 12], ["ice", 12, 33], ["lightning", 36, 33]].forEach(([k, x, y]) => { const Q = PAL5[k]; B.disc(x, y, 6, Q[3]); B.disc(x, y, 4.6, Q[2]); B.disc(x - 1.5, y - 1.5, 2, Q[1]); B.px(x - 2, y - 2, Q[0]); });
  }],
};

// ── 굽기: 문양 → 14장 띠 ──
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const toRGBA = (c) => (((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255) | 0xff000000) >>> 0;
export function frames(id) {
  const E = EMB[id];
  if (!E) return null;
  const [pal, draw] = E, base = new Buf(W, H);
  draw(base, pal);
  base.outline(pal[4] ?? 0x101010, 1);
  const hi = toRGBA(pal[0]), out = [];
  for (let f = 0; f < N; f++) {
    const B = new Buf(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = base.d[y * W + x];
      if (!(v >>> 24)) continue;
      const d = Math.hypot(x - C, y - C);
      let c = v, ty = y;
      if (f < 5) {
        const R = ((f + 1) / 5) * 35;
        if (d > R) continue;
        d > R - 3 && (c = hi); // 그려지는 가장자리가 가장 밝다
      } else if (f < 10) {
        const band = ((f - 5) / 4) * 110 - 12; // 사선 반짝임 한 번
        Math.abs(x + y - band) < 3 && (c = hi);
      } else {
        const k = (f - 9) / 5;
        if (hash(x, y) < k * 1.1) continue; // 흩어짐
        ty = y - (f - 9) * 2;
        if (ty < 0) continue;
      }
      B.d[ty * W + x] = c;
    }
    out.push(B);
  }
  return out;
}
export function ensure(sc, id) {
  const key = `lgfx_${id}`;
  if (sc.textures.exists(key)) return key;
  const F = frames(id);
  if (!F) return null;
  const c = document.createElement("canvas");
  (c.width = W * N), (c.height = H);
  const g = c.getContext("2d"), img = g.createImageData(c.width, c.height), v = new Uint32Array(img.data.buffer);
  F.forEach((B, f) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) v[y * c.width + f * W + x] = B.d[y * W + x]; });
  g.putImageData(img, 0, 0);
  sc.textures.addSpriteSheet(key, c, { frameWidth: W, frameHeight: H });
  sc.anims.exists(key) || sc.anims.create({ key, frames: sc.anims.generateFrameNumbers(key, { start: 0, end: N - 1 }), frameRate: 20, repeat: 0 });
  return key;
}
export const has = (id) => !!EMB[id];
export const IDS = Object.keys(EMB);

// 시전: 화면 0.2초 어둡게(먹빛 막 위에 문양 · 터짐만 밝게 남음) · 머리 위 문양 · 발밑 속성 터짐. 같은 전설은 0.6초 안에 한 번만
export function cast(sc, it, o = {}) {
  const id = it?.id, p = sc.player;
  if (!p || !EMB[id]) return;
  const now = sc.time.now;
  sc.__lgfxT ??= {};
  if (now - (sc.__lgfxT[id] ?? -1e9) < 600) return;
  sc.__lgfxT[id] = now;
  SKF.dim(sc, o.dim ?? 0.5, 200);
  const key = ensure(sc, id);
  const sp = sc.add.sprite(Math.round(p.cx), Math.round(p.cy - 46), key, 0).setDepth(29.3);
  sp.play(key);
  const follow = () => sp.active && sp.setPosition(Math.round(p.cx), Math.round(p.cy - 46));
  sc.events.on("postupdate", follow);
  sp.once("animationcomplete", () => (sc.events.off("postupdate", follow), sp.destroy()));
  o.burst !== !1 && o.impact?.(p.cx, p.body.y - 6);
  SKF.glint(sc, () => ({ x: p.cx, y: p.cy - 46 }), { pal: EMB[id][0], s: 7, d: 0.3 });
}
