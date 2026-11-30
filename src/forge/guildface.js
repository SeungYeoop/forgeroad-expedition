// 길드 사람 초상 (창 장면용 · 1배 해상도 96×112): 접수원 · 감정사
//   큰 도트로 늘린 걷는 그림 대신, 장면과 같은 촘촘함으로 새로 그린 상반신. 2프레임(눈 뜸 · 감음)
import { cvs, mixN as mix, hs } from "./shopart.js";

const R5 = (c) => [mix(mix(c, 0xffffff, 0.3), 0xffe0b0, 0.2), mix(c, 0xffe8c8, 0.18), c, mix(mix(c, 0x000000, 0.32), 0x2a1c40, 0.16), mix(mix(c, 0x000000, 0.58), 0x1a1030, 0.25), mix(mix(c, 0x000000, 0.76), 0x120a20, 0.3)];
const tone = (p, v) => p[v > 0.62 ? 0 : v > 0.22 ? 1 : v > -0.18 ? 2 : v > -0.52 ? 3 : v > -0.85 ? 4 : 5];
export const FW = 96, FH = 112;
function painter(P, ox) {
  const px = (x, y, c) => x >= 0 && x < FW && y >= 0 && y < FH && P.put(ox + Math.round(x), Math.round(y), c);
  // 둥근 덩어리 (빛: 왼쪽 위)
  const blob = (cx, cy, rx, ry, pal, o = {}) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x - cx) / rx, v = (y - cy) / ry, d = u * u + v * v;
      if (d > 1 || (o.clip && !o.clip(x, y))) continue;
      const z = Math.sqrt(1 - d);
      px(x, y, tone(pal, (-u * 0.55 - v * 0.6 + z * 0.75) * 1.15 - 0.42 + (o.add ?? 0) + (o.f ? o.f(x, y, u, v) : 0)));
    }
  };
  const poly = (pts, f) => {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      let c = !1;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi && (c = !c); }
      c && px(x, y, f(x, y));
    }
  };
  const line = (x0, y0, x1, y1, c, w = 1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let k = 0; k <= n; k++) for (let q = 0; q < w; q++) px(x0 + ((x1 - x0) * k) / n + q, y0 + ((y1 - y0) * k) / n, c); };
  return { px, blob, poly, line };
}
// 가닥진 머리 덩이: 세로로 흐르는 결
const strands = (seed, amp = 0.35) => (x, y) => Math.sin(x * 1.25 + Math.sin(y * 0.16 + seed) * 2.2) * amp + (hs(x, y >> 2, seed) - 0.5) * 0.25;
// 얼굴 바탕 (cx, cy): 이마 · 광대 · 턱이 있는 앞모습, 빛은 왼쪽
function face(A, cx, cy, skin, o) {
  const { px } = A, rw = o.w ?? 13, rh = o.h ?? 17;
  for (let y = -rh; y <= rh; y++) {
    const t = y / rh, hw = t < 0.1 ? rw * Math.sqrt(Math.max(0, 1 - (t < 0 ? (t * 0.92) ** 4 : 0))) : rw * (1 - 0.16 * t - (o.jaw ?? 0.5) * Math.max(0, t - 0.25) ** 1.5) * Math.sqrt(Math.max(0, 1 - Math.max(0, t - 0.55) ** 2 * 3.2));
    for (let x = -Math.round(hw); x <= Math.round(hw); x++) {
      const u = x / Math.max(1, hw);
      let v = 0.42 - u * 0.5 - t * 0.28 - Math.max(0, Math.abs(u) - 0.72) * 1.6;
      // 눈두덩 그늘 · 광대 빛 · 볼 · 턱 밑
      Math.abs(y + 2) < 3 && Math.abs(Math.abs(x) - 6) < 4 && (v -= 0.26);
      Math.hypot((Math.abs(x) - 7) / 4, (y - 5) / 2.4) < 1 && (v += x < 0 ? 0.22 : 0.1);
      Math.abs(x) > 5 && y > 7 && (v -= 0.18);
      y > rh - 3 && (v -= 0.25);
      px(cx + x, cy + y, tone(skin, v));
    }
  }
}
function eyes(A, cx, cy, o, shut) {
  const { px } = A;
  for (const sg of [-1, 1]) {
    const ex = cx + sg * 6;
    // 눈썹
    for (let k = -4; k <= 3; k++) { const x = ex + sg * k, y = cy - 6 - (k < 2 ? (k + 4) * 0.28 : 1.2 - (k - 2)) + (o.brow ?? 0); px(x, y, o.hair[3]), k > -4 && k < 2 && px(x, y + 1, o.hair[4]); }
    if (shut) { for (let k = -3; k <= 3; k++) px(ex + k, cy + (Math.abs(k) === 3 ? 0 : 1), 0x3a2018); continue; }
    // 위 눈꺼풀 · 흰자 · 눈동자 · 아래 그늘
    for (let k = -3; k <= 3; k++) px(ex + k, cy - 2 + (Math.abs(k) > 2 ? 1 : 0), 0x2a1610);
    px(ex + sg * 4, cy - 1, 0x3a2018);
    for (let k = -3; k <= 3; k++) for (let j = -1; j <= 0; j++) Math.abs(k) + j < 3 && px(ex + k, cy + j, sg > 0 && k > 1 ? 0xc8beb4 : 0xece6de);
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 0; j++) px(ex + k, cy + j, j === -1 ? mix(o.eye, 0x000000, 0.45) : o.eye);
    px(ex, cy - 1, 0x0c0808), px(ex, cy, mix(o.eye, 0x000000, 0.55)), px(ex - 1, cy - 1, 0xfff8ee);
    for (let k = -2; k <= 2; k++) px(ex + k, cy + 1, o.skin[3]);
    px(ex - sg * 4, cy, o.skin[4]);
  }
}
function noseMouth(A, cx, cy, o) {
  const { px } = A, s = o.skin;
  for (let y = -4; y <= 4; y++) px(cx + 2, cy + y, s[3]), y > -2 && px(cx - 1, cy + y, s[1]), y > 0 && px(cx, cy + y, s[0]);
  for (let k = -3; k <= 3; k++) px(cx + k, cy + 5, Math.abs(k) === 2 ? s[5] : s[3]);
  px(cx - 1, cy + 4, s[0]), px(cx, cy + 4, s[0]);
  if (o.noMouth) return;
  const my = cy + 10;
  for (let k = -4; k <= 4; k++) px(cx + k, my - (Math.abs(k) > 2 ? 1 : 0), Math.abs(k) < 4 ? mix(o.lip, 0x2a0c0c, 0.6) : s[4]);
  for (let k = -2; k <= 2; k++) px(cx + k, my - 1 + (Math.abs(k) < 1 ? 0 : -0), mix(o.lip, s[2], 0.2)), px(cx + k, my + 1, k < 0 ? mix(o.lip, 0xffffff, 0.22) : o.lip);
  for (let k = -2; k <= 2; k++) px(cx + k, my + 3, s[3]);
}
// ── 접수원: 땋은 밤색 머리 · 짙은 청색 길드 겉옷(금단) · 흰 깃 · 은 명패 목걸이 ──
function clerk(P, ox, shut) {
  const A = painter(P, ox), { px, blob, poly, line } = A, cx = 48, cy = 34;
  const hair = R5(0x6e4426), skin = R5(0xdca882), coat = R5(0x35577e), gold = R5(0xd8a83a), lin = R5(0xe6dcc4), leather = R5(0x6a4024);
  const o = { hair, skin, eye: 0x4a7a5a, lip: 0xb85c50 };
  const HS = strands(3);
  // 뒷머리
  blob(cx, cy - 2, 19, 23, hair, { f: (x, y) => HS(x, y) - 0.25 });
  poly([[30, 36], [66, 36], [69, 66], [27, 66]], (x, y) => tone(hair, -0.45 + HS(x, y)));
  // 목 · 어깨
  poly([[41, 46], [55, 46], [57, 64], [39, 64]], (x, y) => tone(skin, -0.1 - (x - cx) / 16 - (y < 54 ? 0.55 : 0)));
  // 몸통: 어깨 → 가슴 → 허리
  const body = (x, y) => { const t = (y - 60) / 52, hw = t < 0.18 ? 12 + Math.sqrt(Math.max(0, t / 0.18)) * 19 : 31 - (t - 0.18) * 8; return Math.abs(x - cx) <= hw ? hw : 0; };
  for (let y = 60; y < FH; y++) for (let x = 12; x < 85; x++) {
    const hw = body(x, y);
    if (!hw) continue;
    const u = (x - cx) / hw, t = (y - 60) / 52;
    let v = 0.35 - u * 0.65 - t * 0.3 - Math.max(0, Math.abs(u) - 0.8) * 2;
    const arm = Math.abs(u) > 0.62 && t > 0.2; // 팔과 몸통 사이 골
    Math.abs(Math.abs(u) - 0.62) < 0.035 && t > 0.2 && (v -= 0.9);
    arm && (v += u < 0 ? -0.06 : -0.05);
    v += Math.sin((x * 0.5 + y * 0.9) * 0.5) * 0.08 + (hs(x >> 1, y >> 1, 4) - 0.5) * 0.06;
    Math.hypot((Math.abs(x - cx) - 9) / 9, (y - 82) / 8) < 1 && (v += 0.16 - (y - 82) * 0.035);
    px(x, y, tone(coat, v));
  }
  poly([[40, 58], [56, 58], [50, 72], [46, 72]], (x, y) => (y < 63 ? tone(skin, -0.15 - (x - cx) / 16) : tone(lin, 0.1 - (x - cx) / 14)));
  // 겉옷 여밈: 가운데 금단 두 줄 · 단추
  for (let y = 66; y < FH; y++) for (const dx of [-4, 4]) px(cx + dx, y, tone(gold, 0.4 - (y - 66) / 60)), px(cx + dx + 1, y, gold[4]);
  for (let y = 72; y < FH; y += 9) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) Math.abs(i) + Math.abs(j) < 2 && px(cx + i, y + j, gold[i + j < 0 ? 0 : i + j > 0 ? 3 : 1]); }
  // 어깨 금 자수
  for (const sg of [-1, 1]) for (let k = 0; k < 17; k++) { const x = cx + sg * (13 + k * 0.95), y = 63.5 + k * 0.28 + (k > 11 ? (k - 11) * 0.5 : 0); px(x, y, gold[k % 3 === 0 ? 0 : 2]), px(x, y + 1, gold[3]), k % 4 === 1 && px(x, y + 3, gold[1]); }
  // 흰 깃 (양쪽 세모)
  for (const sg of [-1, 1]) poly([[cx + sg * 1, 64], [cx + sg * 10, 56], [cx + sg * 15, 63], [cx + sg * 6, 74]], (x, y) => tone(lin, 0.55 - (x - cx) / 30 - (y - 56) / 40 + (sg > 0 ? -0.25 : 0)));
  for (const sg of [-1, 1]) line(cx + sg * 1, 64, cx + sg * 6, 74, lin[4]), line(cx + sg * 6, 74, cx + sg * 15, 63, lin[3]);
  // 파란 매듭 끈
  for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) px(cx + i, 65 + j, tone(R5(0x8a2a30), 0.4 - i * 0.2 - j * 0.1));
  for (const sg of [-1, 1]) line(cx + sg, 69, cx + sg * 5, 79, 0x7a2228, 2);
  // 명패 목걸이
  for (let k = 0; k <= 12; k++) for (const sg of [-1, 1]) k % 2 === 0 && px(cx + sg * (12 - k), 64 + k * 1.6, 0xc8c8d0);
  // 얼굴
  face(A, cx, cy, skin, { w: 13, h: 17, jaw: 0.62 });
  // 볼 홍조 (옅게)
  for (const sg of [-1, 1]) for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) hs(i + 9, j + 9, sg + 5) > 0.45 && px(cx + sg * 8 + i, cy + 6 + j, mix(skin[sg < 0 ? 1 : 2], 0xc86a58, 0.22));
  eyes(A, cx, cy + 1, o, shut);
  noseMouth(A, cx, cy + 2, o);
  // 앞머리: 가운데 가르마, 양옆으로 넘김
  for (let y = cy - 24; y <= cy + 12; y++) for (let x = cx - 21; x <= cx + 21; x++) {
    const u = (x - cx) / 20, v = (y - cy + 1) / 23, d = u * u + v * v;
    const line0 = cy - 13 + Math.abs(x - cx - 1) * 0.62 + Math.max(0, Math.abs(x - cx) - 9) ** 2 * 0.34; // 이마선
    if (d > 1 || y > line0) continue;
    let k = 0.45 - u * 0.5 - (y - cy + 22) / 34 + HS(x * 0.9 + (y - cy) * (x < cx ? 0.35 : -0.35), y);
    Math.abs(x - cx - 1) < 0.8 && (k -= 0.7);
    y > line0 - 1.2 && (k -= 0.5);
    // 윤기 띠
    Math.abs(y - (cy - 16 + Math.abs(x - cx) * 0.3)) < 1.4 && (k += 0.45);
    px(x, y, tone(hair, k));
  }
  // 옆머리 (귀를 덮고 내려온다)
  for (const sg of [-1, 1]) for (let y = cy - 4; y <= cy + 17; y++) { const w = 4.5 - (y - cy) * 0.06, x0 = cx + sg * (13.5 - Math.max(0, y - cy - 6) * 0.12); for (let q = 0; q < w; q++) px(x0 + sg * q, y, tone(hair, (sg < 0 ? 0.25 : -0.25) + HS(x0 + sg * q, y) - q * 0.08)); }
  // 땋은 머리 (왼쪽 어깨 앞으로)
  for (let k = 0; k < 11; k++) { const y = 54 + k * 4.4, x = cx - 17 + Math.sin(k * 0.35) * 2.5 + (k % 2 ? 1.6 : -1.6); blob(x, y, 4.6 - k * 0.12, 3.6, hair, { f: (xx, yy) => HS(xx + yy * 0.5, yy) * 0.8 - 0.05 }); line(x - 4, y + 2, x + 3, y + 3.2, hair[4]); }
  for (let j = 0; j < 4; j++) for (let i = -3; i <= 3; i++) px(cx - 15 + i, 100 + j, tone(R5(0x8a2a30), 0.4 - i * 0.16));
  // 머리띠 (청색 · 금 장식)
  for (let x = cx - 17; x <= cx + 17; x++) { const y = cy - 17 + (x - cx) ** 2 * 0.034; px(x, y, coat[x < cx ? 1 : 3]), px(x, y + 1, coat[3]); x % 5 === 0 && px(x, y, gold[0]); }
  blob(cx + 1, cy - 17, 2.6, 2.6, gold);
  void leather;
}
// ── 감정사: 자주 두건 · 은빛 수염 · 외알 안경 · 깊은 주름 ──
function appraiser(P, ox, shut) {
  const A = painter(P, ox), { px, blob, poly, line } = A, cx = 48, cy = 36;
  const hood = R5(0x6a2a46), skin = R5(0xc8966e), beard = R5(0xb8b4ac), gold = R5(0xd0a03a), robe = R5(0x4a2238), fur = R5(0x8a7058);
  const o = { hair: beard, skin, eye: 0x5a6a7a, lip: 0x8a4a40, noMouth: 1, brow: -0.5 };
  const BS = strands(7, 0.42);
  // 어깨 · 옷
  for (let y = 58; y < FH; y++) for (let x = 8; x < 89; x++) {
    const t = (y - 58) / 54, hw = t < 0.2 ? 14 + Math.sqrt(t / 0.2) * 21 : 35 - (t - 0.2) * 5, u = (x - cx) / hw;
    if (Math.abs(u) > 1) continue;
    let v = 0.3 - u * 0.6 - t * 0.3 - Math.max(0, Math.abs(u) - 0.82) * 2 + Math.sin(x * 0.55 + y * 0.08) * 0.2 + (hs(x >> 1, y >> 1, 6) - 0.5) * 0.14;
    Math.abs(Math.abs(u) - 0.64) < 0.03 && t > 0.25 && (v -= 0.8);
    px(x, y, tone(robe, v));
  }
  // 두건 (머리를 감싸고 어깨로)
  for (let y = cy - 27; y <= 70; y++) for (let x = cx - 28; x <= cx + 28; x++) {
    const t = y - cy, R = t < 8 ? 22.5 : 22.5 + (t - 8) * 0.32, u = (x - cx) / R, d = t < 0 ? u * u + (t / 27) ** 2 : u * u;
    if (d > 1) continue;
    let v = 0.35 - u * 0.6 - t / 60 + Math.sin(Math.atan2(t + 6, x - cx) * 9 + t * 0.12) * 0.2 + (hs(x >> 1, y >> 1, 3) - 0.5) * 0.12;
    Math.abs(u) > 0.9 && (v -= 0.4);
    px(x, y, tone(hood, v));
  }
  // 두건 안 어둠
  for (let y = cy - 19; y <= cy + 22; y++) for (let x = cx - 17; x <= cx + 17; x++) ((x - cx) / 16.5) ** 2 + ((y - cy) / 21) ** 2 <= 1 && px(x, y, 0x1c0c16);
  // 두건 앞단 금실
  for (let a = 0; a < 200; a++) { const th = (a / 200) * Math.PI * 2, x = cx + Math.cos(th) * 17, y = cy + Math.sin(th) * 21.5; y < cy + 16 && (px(x, y, gold[a % 5 === 0 ? 0 : x < cx ? 1 : 3]), px(x + (x < cx ? -1 : 1), y, hood[x < cx ? 0 : 4])); }
  face(A, cx, cy + 1, skin, { w: 13, h: 16, jaw: 0.3 });
  // 주름: 이마 · 눈가 · 볼
  for (const [y, w] of [[-11, 6], [-9, 7]]) for (let k = -w; k <= w; k++) hs(k + 20, y + 30, 2) > 0.25 && px(cx + k, cy + y + Math.abs(k) * 0.12, skin[3]);
  for (const sg of [-1, 1]) (line(cx + sg * 10, cy + 2, cx + sg * 12, cy + 4, skin[4]), line(cx + sg * 4, cy + 8, cx + sg * 8, cy + 13, skin[4]), line(cx + sg * 4, cy + 4, cx + sg * 8, cy + 5, skin[4]));
  eyes(A, cx, cy + 1, o, shut);
  // 짙은 눈썹 다발
  for (const sg of [-1, 1]) for (let k = 0; k < 9; k++) { const x = cx + sg * (2 + k), y = cy - 5 - k * 0.25 + (k > 6 ? (k - 6) * 0.8 : 0); for (let j = 0; j < 3; j++) px(x, y + j - 1, tone(beard, 0.4 - j * 0.4 + (hs(k, j, sg + 3) - 0.5) * 0.6 - (sg > 0 ? 0.2 : 0))); }
  noseMouth(A, cx, cy + 3, o);
  for (let j = 0; j < 4; j++) for (let i = -2; i <= 2; i++) px(cx + i, cy + 4 + j, tone(skin, 0.45 - i * 0.28 - j * 0.16)); // 뭉툭한 코끝
  px(cx - 1, cy + 4, skin[0]);
  // 콧수염 · 긴 턱수염
  for (let y = cy + 10; y <= cy + 52; y++) {
    const t = (y - cy - 10) / 42, hw = t < 0.12 ? 8 + t * 46 : 13.5 * (1 - (t - 0.12) * 0.95);
    for (let x = -Math.ceil(hw); x <= hw; x++) {
      if (Math.abs(x) > hw - hs(y, x > 0 ? 1 : 2, 5) * 1.6) continue;
      let v = 0.35 - (x / Math.max(3, hw)) * 0.45 - t * 0.2 + BS(x * 0.9 + Math.sin(t * 5) * 2 + cx, y);
      Math.abs(x) > hw - 1.5 && (v -= 0.4);
      px(cx + x + Math.sin(t * 4) * 1.4, y, tone(beard, v));
    }
  }
  for (const sg of [-1, 1]) for (let k = 0; k < 12; k++) { const x = cx + sg * (1 + k), y = cy + 9 + (k > 4 ? (k - 4) ** 1.5 * 0.35 : 0); for (let j = 0; j < 4 - k * 0.2; j++) px(x, y + j, tone(beard, 0.6 - j * 0.35 - (sg > 0 ? 0.25 : 0) + (hs(k, j, 8) - 0.5) * 0.4)); }
  for (let k = -3; k <= 3; k++) px(cx + k, cy + 13, 0x5a2a28); // 입
  // 수염 매듭 고리
  for (let j = 0; j < 4; j++) for (let i = -4; i <= 4; i++) px(cx + i + 1, cy + 44 + j, gold[j === 0 ? 0 : j === 3 ? 4 : i < 0 ? 1 : 3]);
  // 외알 안경 (오른눈): 놋쇠 테 · 유리 빛 · 사슬
  for (let a = 0; a < 60; a++) { const th = (a / 60) * Math.PI * 2; px(cx + 6 + Math.cos(th) * 6, cy + 1 + Math.sin(th) * 6, gold[th > 2.2 && th < 5 ? 0 : 3]); }
  for (let k = 0; k < 4; k++) px(cx + 3 + k, cy - 1 - k * 0.7 + 0, mix(0xffffff, skin[1], 0.25));
  for (let k = 0; k < 22; k++) k % 2 === 0 && px(cx + 12 + k * 0.35, cy + 4 + k * 1.1 + Math.sin(k * 0.3) * 1.5, gold[k % 4 ? 2 : 0]);
  // 모피 깃 · 금 걸쇠
  for (const sg of [-1, 1]) for (let k = 0; k < 240; k++) { const t = hs(k, 1, sg + 4), x = cx + sg * (15 + t * 17 + (hs(k, 2, 3) - 0.5) * 7), y = 60 + t * 8 + (hs(k, 3, 3) - 0.5) * 9; px(x, y, tone(fur, 0.5 - t * 0.4 - (sg > 0 ? 0.4 : 0) + (hs(k, 4, 2) - 0.5) * 0.9)), px(x + 0.5 * sg, y + 1, fur[4]); }
  void poly, blob;
}
const make = (fn, key) => (h) => {
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, FW * 2, FH);
  fn(P, 0, !1), fn(P, FW, !0);
  P.done();
  const t = h.textures.get(key);
  t.add?.(0, 0, 0, 0, FW, FH), t.add?.(1, 0, FW, 0, FW, FH);
  return key;
};
export const clerkKey = make(clerk, "gf_clerk");
export const appraiserKey = make(appraiser, "gf_apprais");
// 장면에 세우기: 숨쉬기(1px) · 가끔 눈 깜박임
export function place(h, key, x, y, depth) {
  const s = h.add.image(x, y, key, 0).setOrigin(0.5, 1).setDepth(depth);
  h.tweens.add({ targets: s, y: y + 1, duration: 1300, yoyo: !0, repeat: -1, ease: "Stepped", easeParams: [1] });
  const blink = () => {
    if (!s.active) return;
    s.setFrame(1);
    h.time.delayedCall(110, () => s.active && s.setFrame(0));
    h.time.delayedCall(1800 + Math.random() * 3200, blink);
  };
  h.time.delayedCall(900 + Math.random() * 1500, blink);
  return s;
}
