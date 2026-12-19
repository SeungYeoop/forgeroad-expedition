// 구역별 지형 디테일 (2026-12-03): 바위 결 · 광물 얼룩 · 땅속에 박힌 것 · 바닥 잔풀과 잔해 · 천장 · 옆벽 이끼 · 뒷벽 무늬
//   모두 세계 좌표 해시로 정해 조각·띠 경계에서 끊기지 않는다. 충돌·길찾기에는 손대지 않는다(그림만)
import { H, sh, mix, lvq } from "./terrpal.js";
import { art } from "./detailart.js";
import { KITS, BW, WW } from "./detailkits.js";

const VC = new Float64Array(1024 * 8).fill(NaN);
const vn = (x, y, s) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  // 같은 격자 칸을 이어서 부르는 일이 대부분 → 씨앗마다 마지막 칸의 네 모서리를 기억
  const q = (s & 1023) * 8;
  if (VC[q] !== i || VC[q + 1] !== j || VC[q + 2] !== s) (VC[q] = i), (VC[q + 1] = j), (VC[q + 2] = s), (VC[q + 3] = H(i, j, s)), (VC[q + 4] = H(i + 1, j, s)), (VC[q + 5] = H(i, j + 1, s)), (VC[q + 6] = H(i + 1, j + 1, s));
  const a = VC[q + 3], b = VC[q + 4], c = VC[q + 5], e = VC[q + 6];
  return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;
};
const n1 = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return H(i, s, 5) * (1 - u) + H(i + 1, s, 5) * u; };
const mod = (a, n) => { const r = a % n; return r < 0 ? r + n : r; };
const lim = (L) => (L < 0 ? 0 : L > 4 ? 4 : L);

// ── 바위 결: (wx, wy) → 명암 0(밝음)~4, 5 = 틈 ──
// 각진 조각 무늬 (한 번 계산해 두는 반복 타일): 세포마다 면 방향이 다르고 능선에서 꺾인다
const TL = new Map();
let LT = null, Lw = 0, Lh = 0, Ls = 0, Lm = null;
function cellTile(cw, ch, sd, mode) {
  if (LT && Lw === cw && Lh === ch && Ls === sd && Lm === mode) return LT;
  (LT = cellTile0(cw, ch, sd, mode)), (Lw = cw), (Lh = ch), (Ls = sd), (Lm = mode);
  return LT;
}
function cellTile0(cw, ch, sd, mode) {
  const key = cw + "x" + ch + ":" + sd + mode;
  let t = TL.get(key);
  if (t) return t;
  const nx = 12, ny = Math.round((12 * cw) / ch), W = nx * cw, Hh = ny * ch, a = new Uint8Array(W * Hh);
  for (let y = 0; y < Hh; y++)
    for (let x = 0; x < W; x++) {
      const gx = Math.floor(x / cw), gy = Math.floor(y / ch);
      let f1 = 1e9, f2 = 1e9, hx = 0, hy = 0, dx = 0, dy = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const ax = mod(gx + i, nx), ay = mod(gy + j, ny), px = (gx + i + 0.15 + H(ax, ay, sd) * 0.7) * cw, py = (gy + j + 0.15 + H(ax, ay, sd + 1) * 0.7) * ch;
          const ex = (x - px) / cw, ey = (y - py) / ch, d = Math.max(Math.abs(ex), Math.abs(ey)) * 0.6 + Math.hypot(ex, ey) * 0.4;
          if (d < f1) ((f2 = f1), (f1 = d), (hx = ax), (hy = ay), (dx = ex), (dy = ey));
          else if (d < f2) f2 = d;
        }
      const e = (f2 - f1) * Math.min(cw, ch), id = H(hx, hy, sd + 2);
      let L;
      if (e < 0.9) L = 5;
      else if (mode === "facet") {
        // 능선 하나로 꺾인 두세 면: 면 방향에 따라 한 톤씩
        const an = H(hx, hy, sd + 3) * 6.283, s1 = dx * Math.cos(an) + dy * Math.sin(an), s2 = dx * Math.cos(an + 2.1) + dy * Math.sin(an + 2.1);
        const q = s1 > 0.06 ? 0 : s2 > 0.04 ? 1 : 2, n = an + q * 2.1;
        L = 2 - Math.round(-Math.cos(n) * 0.5 - Math.sin(n) * 0.65 + (id - 0.5) * 0.5);
        Math.abs(s1 - 0.06) < 0.035 && L--;
        e < 2.2 && dx + dy < 0 && L--;
      } else if (mode === "slate") {
        L = 2 + (id > 0.72 ? 1 : id < 0.24 ? -1 : 0);
        dy < -0.22 && e < 3 && L--;
        dy > 0.2 && e < 3 && L++;
        H((x >> 2) + hx * 9, (y >> 1) + hy * 5, sd + 5) > 0.9 && L++;
      } else {
        // 모서리가 둥근 큰 바위
        L = 2 + (id > 0.78 ? 1 : id < 0.2 ? -1 : 0);
        e < 3.4 && (dx * 0.7 + dy < -0.05 ? L-- : dx * 0.7 + dy > 0.1 && L++);
        H(x >> 1, y >> 1, sd + 6) > 0.94 && L++;
      }
      a[y * W + x] = L === 5 && e < 0.9 ? 5 : lim(L);
    }
  TL.set(key, (t = { a, W, H: Hh }));
  return t;
}
const cell = (wx, wy, cw, ch, sd, mode) => { const t = cellTile(cw, ch, sd, mode); return t.a[mod(wy | 0, t.H) * t.W + mod(wx | 0, t.W)]; };
const ROCKS = {
  // 둥근 돌 (원래 무늬): null = terrfine의 stoneL
  cobble: null,
  // 흙: 휘어진 흙층(진흙·자갈·모래) + 군데군데 박힌 둥근 돌 무더기
  earth(x, y) {
    if (vn(x / 24, y / 15, 301) > 0.66) { const L = lvq(x * 1.05 + 700, y * 1.05, 11); return L === 5 ? 4 : L; }
    const w = y + n1(x / 110, 342) * 34 + n1(x / 31, 343) * 7, b = Math.floor(w / 23), f = mod(w, 23), kind = H(b, 1, 344);
    let L = kind > 0.66 ? 2 : kind > 0.3 ? 3 : 2;
    if (kind > 0.66) (vn(x / 12, y / 3, 302) > 0.62 && L--, vn(x / 10, y / 4, 303) < 0.24 && L++);
    else if (kind > 0.3) (vn(x / 9, y / 4, 302) > 0.6 && L--, vn(x / 13, y / 5, 303) < 0.2 && L++);
    else {
      // 자갈층: 납작한 조약돌
      const gx = Math.floor((x + Math.floor(y / 5) * 4) / 8), gy = Math.floor(y / 5), px = mod(x + gy * 4, 8), py = mod(y, 5);
      H(gx, gy, 345) > 0.35 && px > 0 && py > 0 && (px > 1 || py > 1) ? (L = py === 1 ? 1 : py === 4 ? 3 : H(gx, gy, 346) > 0.5 ? 2 : 1) : (L = 4);
    }
    f < 1.2 && H(x >> 2, b, 347) > 0.3 && (L = 4);
    H(x >> 1, y >> 1, 304) > 0.955 && L--;
    return Math.max(1, lim(L));
  },
  // 기운 판석
  slate: (x, y) => cell(x, y + Math.floor(x / 4) + Math.floor(n1(x / 90, 305) * 26), 30, 8, 311, "slate"),
  facet: (x, y) => cell(x, y, 21, 19, 321, "facet"),
  shard: (x, y) => cell(x + Math.floor(y / 2), y, 13, 26, 331, "facet"),
  // 모서리 둥근 큰 바위 더미
  boulder: (x, y) => cell(x, y, 30, 24, 341, "round"),
  // 석회암 층: 높이가 다른 켜마다 길이가 다른 큰 돌
  block(x, y) {
    const w = y + Math.floor(n1(x / 130, 306) * 22), b = Math.floor(w / 46), f = mod(w, 46), E = H(b, 1, 307) > 0.5 ? [0, 18, 30, 46] : [0, 11, 32, 46], c = f < E[1] ? 0 : f < E[2] ? 1 : 2, id = b * 3 + c;
    const len = 26 + Math.floor(H(id, 2, 308) * 30), xx = x + Math.floor(H(id, 3, 309) * 90), k = Math.floor(xx / len), jx = mod(xx, len), jy = f - E[c], hh = E[c + 1] - E[c], jo = Math.max(0, Math.floor(H(k, id, 310) * 9) - 4);
    if (jy === hh - 1 && H(x >> 3, id, 300) > 0.12) return 5;
    if (jx === jo && H(k, id, 312) > 0.25) return 5;
    let L = 2 + (H(k, id, 313) > 0.75 ? 1 : H(k, id, 313) < 0.22 ? -1 : 0);
    if (jy === 0 || (jy === 1 && H(x >> 2, id, 314) > 0.5)) L--;
    else if (jy >= hh - 3) L++;
    jx - jo === 1 && L--;
    vn(x / 10, y / 5, 315) > 0.76 && L++;
    return lim(L);
  },
  // 주상절리: 세로 기둥 + 기둥마다 높이가 다른 가로 마디
  columns(x, y) {
    const u = x + Math.floor(n1(y / 70, 316) * 9), k = Math.floor(u / 12), f = mod(u, 12);
    if (f === 0) return 5;
    const j = mod(y + Math.floor(H(k, 2, 318) * 60), 30 + Math.floor(H(k, 4, 319) * 22));
    if (j === 0) return 5;
    let L = f <= 3 ? 1 : f <= 7 ? 2 : 3;
    H(k, 5, 320) > 0.7 && L++;
    j < 3 && L--;
    H(x >> 1, y >> 2, 322) > 0.92 && L++;
    return lim(L);
  },
  // 흘러내린 돌 (유석): 폭이 제각각인 휘장 줄기 + 줄기마다 간격이 다른 석회 턱
  flow(x, y) {
    const u = x + (vn(x / 70, y / 90, 323) - 0.5) * 44 + n1(y / 33, 350) * 6, c = Math.floor(u / 64), cu = mod(u, 64), cut = 22 + Math.floor(H(c, 1, 351) * 20), id = c * 2 + (cu >= cut ? 1 : 0), w = cu >= cut ? 64 - cut : cut, q = (cu >= cut ? cu - cut : cu) / w;
    const per = 34 + Math.floor(H(id, 2, 352) * 46), drape = Math.sin(q * Math.PI) * (5 + H(id, 3, 353) * 6), t = mod(y + H(id, 4, 354) * 200 - drape + (vn(x / 7, y / 20, 355) - 0.5) * 4, per);
    if (q < 0.03) return 4;
    let L = 2 + (q < 0.24 ? -1 : q > 0.74 ? 1 : 0) + (mod(u + Math.sin(y / 40 + id) * 3, 9 + (id & 3)) < 1.6 ? 1 : 0);
    if (t < 1.5) L = 0;
    else if (t < 6) L = Math.min(L, 1);
    else if (t > per - 5) L += 1 + (t > per - 2 ? 1 : 0);
    vn(x / 14, y / 11, 356) > 0.72 && L++;
    H(x >> 1, y >> 2, 357) > 0.95 && L--;
    return lim(L);
  },
  // 이탄: 가로 섬유질 + 굵은 결
  peat(x, y) {
    const w = y + n1(x / 80, 325) * 16 + n1(x / 19, 326) * 3, v = vn(x / 26, w / 3, 327);
    if (mod(Math.floor(w), 19) < 1 && H(x >> 3, Math.floor(w / 19), 328) > 0.3) return 5;
    const L = v > 0.68 ? 1 : v > 0.42 ? 2 : v > 0.2 ? 3 : 4;
    return H(x >> 2, y >> 1, 329) > 0.965 ? lim(L - 1) : L;
  },
  // 사암: 층마다 기울기가 바뀌는 엇갈린 결
  xbed(x, y) {
    const w = y + n1(x / 140, 330) * 26, b = Math.floor(w / 34), f = mod(w, 34), sl = H(b, 1, 332) > 0.5 ? 0.34 : -0.34, lam = Math.floor((f + x * sl + H(b, 2, 333) * 99) / 4);
    if (f < 1 && H(x >> 3, b, 334) > 0.15) return 5;
    let L = 2 + (H(lam, b, 335) > 0.7 ? -1 : H(lam, b, 335) < 0.26 ? 1 : 0);
    f < 4 && L++;
    H(x >> 2, y, 336) > 0.95 && L++;
    return lim(L);
  },
  // 버섯 살 바위: 둥글게 부푼 덩이가 겹치고, 숨구멍과 가는 실이 지난다
  flesh(x, y) {
    if (vn(x / 30, y / 24, 337) > 0.5 && H(Math.floor(x / 7), Math.floor(y / 6), 338) > 0.6) { const dx = mod(x, 7) - 3, dy = mod(y, 6) - 2; if (dx * dx + dy * dy < 4) return dy < 0 ? 4 : dy > 0 ? 1 : 3; }
    const L = cell(x + Math.floor(n1(y / 40, 339) * 12), y, 36, 22, 361, "round");
    const v = Math.abs(vn(x / 34, y / 30, 340) - 0.5);
    return L < 5 && v < 0.012 ? Math.max(0, L - 1) : L;
  },
};
// 나머지(빨강 바깥 구역): 그림 바탕이 닮은 구역 것을 쓴다
const BY_TH = { plains: "g1_0", forest: "gm1_0", cave: "g1_1", desert: "g2_0", snow: "g2_2", fortress: "g1_m2", kingdom: "g0_m2", abyss: "g0_2" };
export const kitOf = (zid, th) => KITS[String(zid ?? "").replace(/^d_/, "")] ?? KITS[BY_TH[th]] ?? KITS.g1_0;

// 무게로 고르기 (h = 0~1)
const TOT = new Map();
function pick(tbl, h) {
  let tot = TOT.get(tbl);
  if (tot == null) TOT.set(tbl, (tot = tbl.reduce((a, q) => a + q[1], 0)));
  let t = h * tot;
  for (const q of tbl) if ((t -= q[1]) < 0) return q;
  return tbl[0];
}
// 구역 하나의 디테일 붓 — pal: { surf: 지표 바위색, ug: 땅속 바위색, wall: 뒷벽색 }
export function makeDetail(zid, P, th, pal) {
  const kit = kitOf(zid, th);
  const base = { top: P.top ?? 0x6aaf48, hi: P.topHi ?? 0xb6e070, acc: P.accent ?? 0xffe080, soil: P.soil ?? 0x6a4e36 };
  const mk = (stone) => ({ ...base, stone, brick: mix(stone, 0xb8a890, 0.35), wb: pal.wall, wd: sh(pal.wall, -0.45), wl: sh(pal.wall, 0.22), key: [base.top, base.acc, base.soil, stone, pal.wall].join(",") });
  const surfK = mk(pal.surf), ugK = mk(pal.ug);
  return {
    kit, ugK, surfK,
    rock: ROCKS[kit.rock],
    ugRock: ROCKS[kit.ug],
    // 광물 얼룩: 큰 구름꼴로 바위 색이 바뀐다 → 0 = 바탕, 1·2 = 다른 색 (경계는 2px 뭉치로 엉긴다)
    tint(wx, wy) {
      if (!kit.alt.length) return 0;
      const j = (H(wx >> 1, wy >> 1, 351) - 0.5) * 0.1;
      if (vn(wx / 120, wy / 78, 352) + (vn(wx / 30, wy / 22, 353) - 0.5) * 0.3 + j > 0.66) return 1;
      return kit.alt.length > 1 && vn(wx / 96 + 40, wy / 64, 354) + (vn(wx / 24, wy / 18, 355) - 0.5) * 0.3 + j > 0.7 ? 2 : 0;
    },
    // 박힌 것: 격자 58×44마다 하나꼴 → 이 사각형에 걸치는 것들
    inclusions(x0, y0, x1, y1, f) {
      const GX = 58, GYY = 44;
      for (let j = Math.floor((y0 - 60) / GYY); j <= Math.floor((y1 + 60) / GYY); j++)
        for (let i = Math.floor((x0 - 60) / GX); i <= Math.floor((x1 + 60) / GX); i++) {
          if (H(i, j, 361) > 0.6) continue;
          const q = pick(kit.inc, H(i, j, 364)), v = Math.floor(H(i, j, 365) * 12);
          f(Math.floor((i + 0.1 + H(i, j, 362) * 0.8) * GX), Math.floor((j + 0.1 + H(i, j, 363) * 0.8) * GYY), (ug) => art("inc", q[0], v, ug ? ugK : surfK, q[2]));
        }
    },
    floor(wx, wy, cave, h) { const q = pick(cave ? kit.cave : kit.floor ?? kit.cave, h); return art("floor", q[0], Math.floor(H(wx, wy, 371) * 10), cave ? ugK : surfK, q[2]); },
    ceil(wx, wy, h) { const q = pick(kit.ceil, h); return art("ceil", q[0], Math.floor(H(wx, wy, 372) * 10), ugK, q[2]); },
    // 뒷벽 무늬: 격자 84×76마다 (wk: 1 바위 2 벽돌 3 나무)
    walls(x0, y0, x1, y1, f) {
      const GX = 84, GYY = 76;
      for (let j = Math.floor((y0 - 60) / GYY); j <= Math.floor((y1 + 60) / GYY); j++)
        for (let i = Math.floor((x0 - 60) / GX); i <= Math.floor((x1 + 60) / GX); i++) {
          if (H(i, j, 381) > 0.62) continue;
          f(Math.floor((i + 0.15 + H(i, j, 382) * 0.7) * GX), Math.floor((j + 0.15 + H(i, j, 383) * 0.7) * GYY), (wk) => { const q = pick(wk === 3 ? WW : wk === 2 ? BW : kit.wall, H(i, j, 384)); return art("wall", q[0], Math.floor(H(i, j, 385) * 8), ugK, q[2]); });
        }
    },
  };
}
