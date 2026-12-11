// 채집 · 정제 · 제작 아이콘 (3단계, 2026-12-11): 원자재 8 · 정제품 5 · 도구 5 · 소모품 15 — 티어마다 재질 색이 다르다. 22×22
//   kit.js 화법 (부위 모양 → 6단 입체 명암 · 재질 결 → 외곽선). 전리품 그림(lootart.js)과 같은 바탕
import { board, ellR, capF, polyF, U, minus, ramp, rampGlow, mixc } from "../foes/kit.js";

const S = 22;
const hs = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const lum = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
const line = (C, x0, y0, x1, y1, c) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))); for (let k = 0; k <= n; k++) C.over(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, c); };
const lineAny = (C, x0, y0, x1, y1, c) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))); for (let k = 0; k <= n; k++) C.px(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, c); };
const glint = (C, x, y) => (C.over(x, y, 0xffffff), C.over(x + 1, y, 0xfff6e0));
const ROCK = 0x7a7468, ROPE = 0xb09868, CORK = 0x9a6a3a, GLASS = 0xb8d4e0, GOLD = 0xe2b84a;
let WC = 0x9a6a3a, MC = 0x8a8a90; // 그리는 동안의 티어 나무 · 금속 색 (drawGood이 넣는다)
const woodCol = () => WC, metal = () => MC;
// 밝기가 너무 낮은 색은 칸 위에서 안 보인다
const lift = (c, m = 0.24) => { const l = lum(c); return l >= m ? c : mixc(c, 0xb8b0c0, Math.min(0.6, (m - l) / (1 - l) + 0.08)); };

// ── 원자재 ──
const RAW = {
  // 광석: 거친 바위 덩이 + 박힌 광맥 알갱이(티어 금속색) + 반짝
  ore(C, t, col, sd) {
    // 짙은 모암 + 비스듬한 광맥 띠를 따라 금속 알갱이(티어 금속색) — 알갱이는 바위보다 늘 밝고 반짝인다
    const f = polyF([[3, 14], [5, 7], [10, 3.6], [16, 5], [19.4, 10], [18, 16.4], [12, 19.4], [5.6, 18.4]]);
    C.part(f, ramp(0x4e4740), { tex: "stone", amp: 1.4, shine: 1 });
    const mc = mixc(lift(col, 0.5), 0xffffff, lum(col) < 0.45 ? 0.15 : 0), m = t >= 7 ? rampGlow(mc) : ramp(mc, { raw: 1, hi: 0.45, sh: 0.8 });
    for (let k = 0; k < 6; k++) {
      const u = 0.12 + k * 0.15 + (hs(sd, k, 1) - 0.5) * 0.08, x = 5 + u * 13, y = 15 - u * 10 + (hs(sd, k, 2) - 0.5) * 4, r = 1.3 + hs(sd, k, 3) * 1.1;
      C.part(polyF([[x - r, y], [x - r * 0.3, y - r], [x + r, y - r * 0.5], [x + r * 0.6, y + r * 0.8]]), m, { tex: "metal", shine: 1, lv: 0.5 });
    }
    for (let k = 0; k < 4; k++) C.over(7 + hs(sd, k, 5) * 9, 6 + hs(sd, k, 6) * 10, m[4]);
    glint(C, 8, 12), glint(C, 14, 8);
  },
  // 돌: 결이 진 깨진 돌덩이 (층리 줄)
  stone(C, t, col) {
    const f = polyF([[3, 15], [4, 8], [9, 4], [17, 5], [19.6, 11], [17, 18], [8, 19]]);
    C.part(f, ramp(lift(col, 0.28)), { tex: "stone", amp: 1.1, shine: 1 });
    for (const y of [9, 13, 16]) line(C, 4, y + 0.5, 19, y - 1, ramp(lift(col, 0.28))[2]);
    t >= 7 && (glint(C, 9, 7), glint(C, 14, 12));
  },
  // 통나무: 비스듬히 누운 통나무 · 앞 끝 나이테 · 껍질 결
  wood(C, t, col) {
    const bark = mixc(col, 0x3a2414, 0.55);
    C.part(capF([5, 15], [16, 6], 4.2, 4.2), ramp(bark), { tex: "wood", amp: 1.3, shine: 1, dir: 0.7 });
    // 잘린 면: 밝은 속나무 + 짙은 나이테 고리 + 껍질 테
    const core = ramp(mixc(lift(col, 0.5), 0xf0e0c0, 0.25), { raw: 1 });
    C.part(ellR(16.4, 6.2, 3.6, 4.4), core, { tex: 0, flat: 0.25, lv: 0.4 });
    for (const r of [1.1, 2.3]) for (let a = 0; a < 28; a++) C.over(16.4 + Math.cos(a / 4.4) * r * 0.82, 6.2 + Math.sin(a / 4.4) * r, core[2]);
    for (let a = 0; a < 36; a++) C.over(16.4 + Math.cos(a / 5.7) * 3.3, 6.2 + Math.sin(a / 5.7) * 4.1, ramp(bark)[2]);
    C.over(16, 6, core[1]), C.over(17, 6, core[1]);
    // 잘린 곁가지
    C.part(capF([8, 15], [6.4, 19], 1.2), ramp(bark), { tex: "wood" });
  },
  // 섬유: 줄기 다발을 노끈으로 묶음 · 이삭 끝
  fiber(C, t, col) {
    // 비스듬히 누운 줄기 다발: 아래 끝은 잘린 단면, 위 끝은 이삭이 퍼진다 · 가운데 노끈 두 번
    const c = lift(col, 0.42), st = ramp(mixc(c, 0x6a7a3a, 0.25)), hd = ramp(mixc(c, 0xf0e0a0, 0.25));
    for (let k = -4; k <= 4; k++) {
      const o = k * 0.75, sp = k * 0.55;
      C.part(capF([4.4 + o, 18.6 + o], [15.6 + o + sp * 0.4, 6.4 + o - sp * 0.6], 0.62), st, { tex: "leaf", shine: 1 });
      C.part(ellR(16.8 + o + sp * 0.6, 5.2 + o - sp * 0.9, 1.3, 1.3), hd, { tex: "cloth", shine: 1 });
    }
    for (const d of [-1.3, 1.3]) C.part(capF([7.4 + d, 9.4 + d], [12.4 + d, 14.4 + d], 0.9), ramp(ROPE), { tex: "cloth", shine: 1 });
    for (let k = -4; k <= 4; k++) C.over(4.4 + k * 0.75, 18.6 + k * 0.75, st[2]);
  },
  // 날가죽: 털 쪽이 위로 접힌 날가죽 한 장 (네 다리 자락)
  hide(C, t, col) {
    // 벗겨 펼친 짐승 가죽: 넓은 몸판 + 짧게 처진 네 다리 자락 + 머리 자락(귀 둘) + 꼬리. 등줄은 짙게, 가장자리는 살 쪽이 비친다
    const c = lift(col, 0.32), R = ramp(c);
    const body = polyF([[6, 6.4], [11, 5.4], [16, 6.4], [17.6, 11], [16.4, 16.6], [11, 18], [5.6, 16.6], [4.4, 11]]);
    const f = U(body, capF([6.4, 8], [3, 7.4], 1.7, 1.1), capF([15.6, 8], [19, 7.4], 1.7, 1.1), capF([6.4, 15.4], [3.4, 17.6], 1.7, 1.1), capF([15.6, 15.4], [18.6, 17.6], 1.7, 1.1),
      polyF([[9, 6], [13, 6], [12.4, 3], [9.6, 3]]), polyF([[9.6, 3.4], [8.4, 1.4], [10.4, 2.8]]), polyF([[12.4, 3.4], [13.6, 1.4], [11.6, 2.8]]), capF([11, 17.6], [11.4, 20.6], 1, 0.6));
    C.part(f, R, { tex: "fur", shine: 1, amp: 1.3 });
    for (let y = 4; y < 18; y++) C.over(11 + Math.sin(y * 0.7) * 0.3, y, R[2]), y % 3 || C.over(10, y, R[3]);
    for (const [x, y] of [[3, 8], [19, 8], [4, 18], [18, 18], [7, 6], [15, 6]]) C.over(x, y, mixc(0xe8c8a8, c, 0.3));
  },
  // 약초: 잎 달린 줄기 + 꽃(티어마다 꽃색) · 버섯 티어는 버섯 한 무더기
  herb(C, t, col) {
    if (t === 3 || t === 7) {
      const cap = lift(col, 0.4);
      for (const [x, y, s] of [[8, 13, 1], [14.6, 11, 1.2], [11, 16, 0.8]]) {
        C.part(capF([x, y + 6 * s], [x, y], 1.2 * s), ramp(0xe8dcc0), { tex: "skin" });
        C.part(minus(ellR(x, y, 4.2 * s, 3.2 * s), polyF([[x - 6, y + 0.6], [x + 6, y + 0.6], [x + 6, y + 6], [x - 6, y + 6]])), ramp(cap), { tex: "skin", shine: 1 });
        t === 7 && C.over(x - 1, y - 1, 0xfff8c0);
      }
      return;
    }
    const leaf = ramp(0x5a8a3a);
    C.part(capF([11, 20], [11, 5], 0.8, 0.6), leaf, { tex: "leaf" });
    for (const [y, d] of [[16, -1], [13, 1], [10, -1], [8, 1]]) C.part(capF([11, y], [11 + d * 6, y - 3], 1.6, 0.6), leaf, { tex: "leaf", shine: 1 });
    const fl = t >= 7 ? rampGlow(lift(col, 0.4)) : ramp(lift(col, 0.4));
    for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; C.part(ellR(11 + Math.cos(a) * 2.6, 5 + Math.sin(a) * 2.2, 1.8, 1.4), fl, { tex: 0, shine: 1 }); }
    C.part(ellR(11, 5, 1.2, 1.2), ramp(GOLD), { tex: 0 });
  },
  // 물고기: 옆모습 · 등은 짙고 배는 밝게 · 지느러미 · 눈 · 비늘 줄
  fish(C, t, col) {
    const c = lift(col, 0.3);
    C.part(polyF([[2, 6], [6, 11], [2, 16], [4, 11]]), ramp(mixc(c, 0x000000, 0.15)), { tex: 0 });
    C.part(ellR(12, 11, 8, 4.6), ramp(c), { tex: "scale", shine: 1 });
    C.part(polyF([[9, 7], [13, 4], [15, 7]]), ramp(mixc(c, 0x000000, 0.2)), { tex: 0 });
    for (let x = 7; x < 19; x++) C.over(x, 13 + (x > 15 ? 0 : 0), mixc(c, 0xf0f0e0, 0.5)), C.over(x, 14, mixc(c, 0xf0f0e0, 0.6));
    C.over(17, 10, 0x0a0a0a), C.over(16, 9, 0xffffff);
    line(C, 15, 8, 15, 14, ramp(c)[2]);
    t >= 7 && (glint(C, 10, 9), glint(C, 13, 8));
  },
  // 강화석 원석: 바위에 박힌 결정 무리 (빛남)
  gem(C, t, col) {
    C.part(polyF([[2, 16], [5, 12], [11, 11], [18, 12], [20, 17], [14, 19.6], [6, 19.6]]), ramp(ROCK), { tex: "stone", amp: 1.1 });
    const g = rampGlow(lift(col, 0.45));
    for (const [x, h, w, a] of [[8, 9, 2.4, -0.3], [12, 11, 3, 0.05], [16, 8, 2.2, 0.35]]) {
      const ca = Math.sin(a);
      C.part(polyF([[x - w, 14], [x - w + ca * h * 0.3, 14 - h * 0.8], [x + ca * h * 0.5, 14 - h], [x + w + ca * h * 0.3, 14 - h * 0.8], [x + w, 14]]), g, { tex: "glass", shine: 1 });
    }
    glint(C, 11, 5), C.over(15, 8, 0xffffff);
  },
};

// ── 정제품 ──
const REF = {
  // 주괴: 사다리꼴 쇳덩이 두 개 포갬 · 찍은 자국
  ore(C, t, col) {
    const m = ramp(lift(col, 0.3));
    const bar = (dx, dy) => U(polyF([[3 + dx, 15 + dy], [6 + dx, 10 + dy], [16 + dx, 10 + dy], [19 + dx, 15 + dy]]));
    C.part(bar(0, 4), m, { tex: "metal", shine: 1 });
    C.part(bar(-1, -2), m, { tex: "metal", shine: 1, lv: 1 });
    line(C, 7, 9, 15, 9, m[6]);
    C.over(10, 11, m[2]), C.over(11, 11, m[2]), C.over(12, 11, m[2]);
  },
  // 석재: 반듯하게 깎은 돌벽돌 둘 (윗면 · 옆면)
  stone(C, t, col) {
    const c = lift(col, 0.3);
    C.part(polyF([[3, 11], [11, 8], [19, 11], [11, 14]]), ramp(mixc(c, 0xffffff, 0.15)), { tex: "stone", flat: 0.8 });
    C.part(polyF([[3, 11], [11, 14], [11, 20], [3, 17]]), ramp(c), { tex: "stone", lv: -1 });
    C.part(polyF([[11, 14], [19, 11], [19, 17], [11, 20]]), ramp(mixc(c, 0x000000, 0.2)), { tex: "stone" });
    C.part(polyF([[6, 7.4], [11, 5.4], [16, 7.4], [11, 9.4]]), ramp(mixc(c, 0xffffff, 0.2)), { tex: "stone", flat: 0.8 });
  },
  // 판자: 결 무늬 판자 셋을 엇갈려 쌓음
  wood(C, t, col) {
    const c = lift(col, 0.42);
    for (const [y, dx] of [[16, 0], [12, 1.5], [8, -1]]) C.part(polyF([[2 + dx, y], [17 + dx, y - 4], [20 + dx, y - 2], [5 + dx, y + 2.4]]), ramp(c), { tex: "wood", amp: 1, dir: -0.26, shine: 1 });
  },
  // 천: 둘둘 만 천 두루마리 + 펼친 끝
  fiber(C, t, col) {
    const c = lift(col, 0.4);
    C.part(polyF([[9, 13], [19, 10], [20, 18], [10, 20]]), ramp(mixc(c, 0x000000, 0.08)), { tex: "cloth", flat: 0.6 });
    C.part(capF([4, 15], [12, 5], 4, 4), ramp(c), { tex: "cloth", shine: 1 });
    C.part(ellR(12.2, 5.2, 2.6, 3.4), ramp(mixc(c, 0x000000, 0.25)), { tex: 0 });
    C.over(12, 5, mixc(c, 0x000000, 0.5));
    t >= 5 && line(C, 5, 14, 12, 6, GOLD);
  },
  // 강화석: 깎아 낸 팔각 보석 (윗면 · 면마다 밝기 · 속빛) — 티어가 높으면 금테 받침
  gem(C, t, col) {
    const g = rampGlow(lift(col, 0.45)), d = rampGlow(mixc(lift(col, 0.4), 0x000000, 0.25));
    t >= 5 && C.part(polyF([[4, 17], [18, 17], [16, 20], [6, 20]]), ramp(GOLD), { tex: "metal", shine: 1 });
    C.part(polyF([[6, 8], [16, 8], [20, 12], [11, 19], [2, 12]]), d, { tex: "glass", shine: 1 });
    C.part(polyF([[8, 8], [14, 8], [16.5, 11], [11, 17], [5.5, 11]]), g, { tex: "glass", shine: 1, lv: 1 });
    C.part(polyF([[8.5, 5], [13.5, 5], [16, 8], [6, 8]]), rampGlow(mixc(lift(col, 0.5), 0xffffff, 0.35)), { tex: "glass", shine: 1 });
    line(C, 11, 8, 11, 17, mixc(col, 0xffffff, 0.5)), line(C, 2, 12, 20, 12, mixc(col, 0x000000, 0.3));
    glint(C, 9, 6), C.over(14, 9, 0xffffff);
  },
  // 가죽: 무두질해 돌돌 만 가죽 + 끈
  hide(C, t, col) {
    const c = lift(mixc(col, 0x8a5a32, 0.45), 0.3);
    C.part(capF([4, 14], [17, 7], 4.2, 4.2), ramp(c), { tex: "skin", shine: 1 });
    C.part(ellR(17.4, 7, 2.6, 3.8), ramp(mixc(c, 0x000000, 0.2)), { tex: 0 });
    for (let a = 0; a < 16; a++) C.over(17.4 + Math.cos(a / 2.5) * 1.6, 7 + Math.sin(a / 2.5) * 2.4, mixc(c, 0x000000, 0.45));
    for (const x of [8, 13]) C.part(polyF([[x - 0.8, 8 + (17 - x) * 0.3], [x + 0.8, 7.4 + (17 - x) * 0.3], [x + 1.6, 17 - (x - 4) * 0.4], [x, 17.6 - (x - 4) * 0.4]]), ramp(ROPE), { tex: 0 });
  },
};

// ── 도구: 금속 머리(티어 금속) + 나무 자루(티어 나무) ──
const TOOLS = {
  pick(C, t) {
    C.part(capF([5, 19], [14, 8], 1.2), ramp(lift(woodCol(t), 0.36)), { tex: "wood", shine: 1 });
    C.part(U(capF([14, 8], [6.4, 3.4], 1.6, 0.6), capF([14, 8], [19.4, 12.6], 1.6, 0.6), ellR(14, 8, 2.2, 2.2)), ramp(lift(metal(t), 0.3)), { tex: "metal", shine: 1 });
  },
  axe(C, t) {
    C.part(capF([5, 20], [14, 5], 1.2), ramp(lift(woodCol(t), 0.36)), { tex: "wood", shine: 1 });
    C.part(polyF([[12, 5], [19, 3], [20, 10], [15, 11], [11, 9]]), ramp(lift(metal(t), 0.3)), { tex: "metal", shine: 1 });
    line(C, 19.4, 3.6, 19.8, 9.6, 0xffffff);
  },
  sickle(C, t) {
    C.part(capF([5, 20], [8, 13], 1.3), ramp(lift(woodCol(t), 0.36)), { tex: "wood", shine: 1 });
    const blade = U(...Array.from({ length: 9 }, (_, i) => { const a = -2.6 + i * 0.34, b = a + 0.34; return capF([12 + Math.cos(a) * 6, 9 + Math.sin(a) * 6], [12 + Math.cos(b) * 6, 9 + Math.sin(b) * 6], 1.4 - i * 0.12, 1.3 - i * 0.12); }));
    C.part(blade, ramp(lift(metal(t), 0.3)), { tex: "metal", shine: 1 });
    C.part(capF([8, 13], [7.4, 10], 1), ramp(lift(metal(t), 0.3)), { tex: "metal" });
  },
  knife(C, t) {
    C.part(capF([4, 18], [9, 13], 1.6), ramp(mixc(lift(woodCol(t), 0.36), 0x5a3a22, 0.3)), { tex: "wood", shine: 1 });
    C.part(polyF([[9, 12], [10.4, 14.4], [18, 7], [19.6, 3], [15, 6.4]]), ramp(lift(metal(t), 0.3)), { tex: "metal", shine: 1 });
    C.part(capF([7.6, 11.6], [11, 15], 0.9), ramp(GOLD), { tex: 0 });
  },
  rod(C, t) {
    C.part(capF([3, 20], [18, 3], 1.1, 0.5), ramp(lift(woodCol(t), 0.36)), { tex: "wood", shine: 1 });
    C.part(ellR(6, 16.6, 2, 2), ramp(lift(metal(t), 0.3)), { tex: "metal", shine: 1 });
    lineAny(C, 18, 3, 19.4, 14, 0xe8e8e0);
    C.part(ellR(19.4, 15.4, 1.2, 1.6), ramp(0xd84030), { tex: 0 });
  },
};

// ── 소모품 ──
// 병: 모양 f · 액체 높이 · 코르크 · 티어가 높으면 금 고리 · 빛
function bottle(C, t, liq, body, neck, liqY) {
  C.part(U(body, neck), ramp(GLASS), { tex: "glass", shine: 1 });
  const l = t >= 7 ? rampGlow(lift(liq, 0.4)) : ramp(lift(liq, 0.35));
  C.part((x, y) => body(x, y) && y > liqY, l, { tex: 0, shine: 1 });
  return l;
}
const cork = (C, x, y, w, t) => (C.part(polyF([[x - w, y], [x + w, y], [x + w - 0.4, y + 3], [x - w + 0.4, y + 3]]), ramp(CORK), { tex: "wood" }), t >= 5 && line(C, x - w, y + 3.4, x + w, y + 3.4, GOLD));
const USE = {
  heal(C, t, col) { bottle(C, t, col, ellR(11, 14, 6.4, 6), capF([11, 4], [11, 9], 1.8), 11.4); cork(C, 11, 2.6, 2, t); glint(C, 8, 11); },
  regen(C, t, col) { bottle(C, t, col, polyF([[7, 8], [15, 8], [16, 19], [6, 19]]), capF([11, 4], [11, 8], 1.6), 11); cork(C, 11, 2.6, 1.8, t); line(C, 8, 10, 8, 17, 0xffffff); },
  mana(C, t, col) { bottle(C, t, col, ellR(11, 14, 6, 5.6), capF([11, 4], [11, 9], 1.6), 11); cork(C, 11, 2.6, 1.8, t); glint(C, 8, 11); },
  cure(C, t, col) { bottle(C, t, col, capF([11, 9], [11, 18], 3.2), capF([11, 5], [11, 9], 1.4), 11.6); cork(C, 11, 3, 1.6, t); line(C, 9.6, 11, 9.6, 17, 0xffffff); },
  might(C, t, col) { bottle(C, t, col, polyF([[6, 9], [16, 9], [16, 19], [6, 19]]), capF([11, 5], [11, 9], 1.6), 12); cork(C, 11, 3, 1.8, t); line(C, 7.6, 11, 7.6, 18, 0xffffff); },
  stone(C, t, col) {
    C.part(U(ellR(11, 14, 6.6, 6), capF([11, 5], [11, 9], 2.2)), ramp(0x9a7a5a), { tex: "stone", shine: 1 });
    C.part(capF([16, 11], [18.6, 15], 1.2), ramp(0x9a7a5a), { tex: 0 });
    C.part(ellR(11, 4.6, 2.4, 1.2), ramp(lift(col, 0.35)), { tex: 0 });
    for (let x = 6; x < 17; x++) C.over(x, 12, 0x5a3a24);
  },
  wind(C, t, col) { bottle(C, t, col, U(ellR(11, 16, 4.6, 4), capF([11, 6], [11, 13], 1.6)), capF([11, 4], [11, 6], 1.2), 13); cork(C, 11, 2.4, 1.4, t); line(C, 4, 8, 7, 7, 0xd8f0f0), line(C, 15, 6, 18, 5, 0xd8f0f0); },
  hawk(C, t, col) { bottle(C, t, col, polyF([[11, 7], [17, 13], [11, 19], [5, 13]]), capF([11, 4], [11, 7], 1.4), 11.4); cork(C, 11, 2.4, 1.6, t); C.part(capF([15, 4], [19, 9], 1.2, 0.4), ramp(0xc8a070), { tex: "feather" }); },
  stew(C, t, col) {
    C.part(minus(ellR(11, 13, 8.4, 6), ellR(11, 9, 9, 3)), ramp(0x6a4a2a), { tex: "wood", shine: 1 });
    C.part(ellR(11, 11, 7.4, 2.4), ramp(lift(col, 0.35)), { tex: "skin", flat: 0.6 });
    for (const [x, y] of [[8, 11], [13, 10], [11, 12]]) C.part(ellR(x, y, 1.4, 1), ramp(0xe8c890), { tex: 0 });
    for (const x of [8, 12, 15]) line(C, x, 7, x + 1, 3, 0xd8d8d8);
  },
  smoked(C, t, col) {
    C.part(capF([3, 20], [19, 3], 0.8), ramp(0x8a6a3a), { tex: "wood" });
    C.part(ellR(11.4, 11.6, 6.4, 3.4), ramp(lift(col, 0.3)), { tex: "scale", shine: 1 });
    C.part(polyF([[16, 7], [19, 5], [18.6, 9.4]]), ramp(lift(col, 0.3)), { tex: 0 });
    for (const x of [8, 11, 14]) line(C, x, 9, x - 1, 14, mixc(col, 0x000000, 0.45));
  },
  soup(C, t, col) {
    C.part(minus(ellR(11, 13, 8.4, 6), ellR(11, 9, 9, 3)), ramp(0xc8b090), { tex: "stone", shine: 1 });
    C.part(ellR(11, 11, 7.4, 2.4), ramp(lift(col, 0.35)), { tex: "skin", flat: 0.6 });
    for (const [x, y] of [[8, 11], [14, 10.6]]) C.part(ellR(x, y, 1.6, 0.8), ramp(0x3a8a3a), { tex: 0 });
    for (const x of [9, 13]) line(C, x, 7, x + 1, 3, 0xd8d8d8);
  },
  bomb(C, t, col) {
    C.part(ellR(11, 13, 6.6, 6.6), ramp(0x3a3a42), { tex: "metal", shine: 1 });
    C.part(polyF([[9, 6], [13, 6], [13, 8], [9, 8]]), ramp(0x6a6a70), { tex: "metal" });
    lineAny(C, 12, 6, 15, 2, 0xb09868);
    C.px(15, 2, 0xffd040), C.px(16, 1, 0xff8020), C.px(16, 3, 0xffe080);
    t >= 5 && line(C, 5, 13, 17, 13, GOLD);
  },
  poison(C, t, col) { bottle(C, t, col, ellR(11, 13, 6, 6.4), capF([11, 4], [11, 8], 1.6), 9.6); cork(C, 11, 2.6, 1.8, t); C.part(ellR(11, 14, 2.4, 2), ramp(0xe8e0c8), { tex: 0 }); C.over(10, 14, 0x1a1a1a), C.over(12, 14, 0x1a1a1a); },
  smoke(C, t, col) {
    C.part(ellR(11, 14, 6.6, 5.6), ramp(0xa8805a), { tex: "stone", shine: 1 });
    C.part(polyF([[7, 9], [15, 9], [14, 6], [8, 6]]), ramp(0xc8c0b0), { tex: "cloth" });
    line(C, 7, 9.4, 15, 9.4, 0x6a4a2a);
    for (const [x, y, r] of [[8, 3.6, 1.6], [12, 2.6, 1.8], [15.4, 4, 1.4]]) C.part(ellR(x, y, r, r), ramp(lift(col, 0.4)), { tex: 0 });
  },
  // 보호 부적: 끈에 매단 둥근 뼈판 · 가운데 박힌 강화석 · 둘레 새김 룬 · 깃털 하나
  ward(C, t, col) {
    lineAny(C, 11, 1, 11, 5, ROPE), lineAny(C, 8, 2, 14, 2, ROPE);
    C.part(ellR(11, 12, 7.4, 7.4), ramp(0xe0d4b8), { tex: "stone", shine: 1 });
    C.part(minus(ellR(11, 12, 7.4, 7.4), ellR(11, 12, 6.2, 6.2)), ramp(t >= 5 ? GOLD : 0x9a7a50), { tex: "metal", shine: 1 });
    for (let a = 0; a < 6; a++) { const x = 11 + Math.cos(a * 1.047 + 0.3) * 4.6, y = 12 + Math.sin(a * 1.047 + 0.3) * 4.6; C.over(x, y, 0x5a3a24), C.over(x + 0.6, y + 0.6, 0x3a2414); }
    C.part(polyF([[11, 9], [13.4, 12], [11, 15], [8.6, 12]]), rampGlow(lift(col, 0.45)), { tex: "glass", shine: 1 });
    glint(C, 10, 10);
    C.part(capF([17, 15], [20, 21], 1.2, 0.4), ramp(0xc8a070), { tex: "feather" });
  },
  trap(C, t) {
    const m = ramp(lift(metal(t), 0.3));
    C.part(minus(ellR(11, 13, 8.6, 5.6), ellR(11, 13, 6.6, 3.8)), m, { tex: "metal", shine: 1 });
    for (let k = 0; k < 6; k++) { const x = 6 + k * 2; C.part(polyF([[x - 0.8, 9], [x + 0.8, 9], [x, 6]]), m, { tex: 0 }), C.part(polyF([[x - 0.8, 17], [x + 0.8, 17], [x, 20]]), m, { tex: 0 }); }
    C.part(ellR(11, 13, 2.4, 1.4), ramp(0x8a6a3a), { tex: "wood" });
    lineAny(C, 2, 13, 2.6, 19, metal(t));
  },
};

export function drawGood(L) {
  const g = L.good, C = board(S, S, 1), t = g.t, sd = (t * 7919 + L.lid.length * 131) | 0;
  const fam = g.fam, col = L.hue;
  (WC = g.wc ?? WC), (MC = g.mc ?? MC);
  if (g.cat === "raw") RAW[fam]?.(C, t, col, sd);
  else if (g.cat === "ref") REF[fam]?.(C, t, col, sd);
  else if (g.cat === "tool") TOOLS[g.tool]?.(C, t);
  else if (g.cat === "use") USE[g.use]?.(C, t, L.hue);
  C.selout();
  return C.d;
}
