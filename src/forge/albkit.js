// 알비온식 UI 부품 (2026-11-28 2차) — docs/intent/albion-ui-analysis.md 의 실측 색·구조를 1px 단위 캔버스로 그린다
//   종이 창(그러데이션·결·두 겹 가장자리·찢긴 홈·비네트·그림자) · 철 칸 · 종이 홈 빈 칸 · 실루엣 장비 칸
//   단계/희귀도 배지 · 닫기 원 · 남색/진홍 알약 단추 · 스크롤바 · 게이지 · 초상 원 · 철틀 종이 창 · 파란 아이콘 판
import { TIER_COL, TIER_MAX, TIER_ROMAN } from "./balance.js";
import { tierOfItem } from "./loot.js";
const hex = (c) => "#" + (c & 0xffffff).toString(16).padStart(6, "0");
const sh = (c, f) => {
  const g = (s) => {
    const v = (c >> s) & 255;
    return Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))));
  };
  return (g(16) << 16) | (g(8) << 8) | g(0);
};
const mix = (a, b, t) => {
  t = Math.max(0, Math.min(1, t));
  const g = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (g(16) << 16) | (g(8) << 8) | g(0);
};
const H = (a, b, c = 0) => {
  let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
// 부드러운 값 노이즈 (얼룩)
const VN = (x, y, s, seed) => {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
  const u = tx * tx * (3 - 2 * tx), v = ty * ty * (3 - 2 * ty);
  const a = H(ix, iy, seed), b = H(ix + 1, iy, seed), c = H(ix, iy + 1, seed), d = H(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
// 픽셀은 먼저 배열에 쓰고 마지막에 한 번만 캔버스에 붙인다 (2026-11-29)
//   예전엔 점마다 fillRect를 불러, Phaser가 캔버스를 읽을 때(getImageData) 큰 창 하나에 몇 초씩 걸렸다
//   그리기 함수가 캔버스 기능(drawImage 등)을 쓰면 그 순간까지 쓴 점을 붙이고, 그 뒤로는 캔버스에 바로 그린다
function cv(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(w, h), D = img.data;
  let direct = !1;
  const flush = () => direct || ((direct = !0), ctx.putImageData(img, 0, 0));
  const r = (a, b, ww, hh, col, al = 1) => {
    if (direct) return void ((ctx.globalAlpha = al), (ctx.fillStyle = hex(col)), ctx.fillRect(Math.round(a), Math.round(b), Math.round(ww), Math.round(hh)), (ctx.globalAlpha = 1));
    const x0 = Math.max(0, Math.round(a)), y0 = Math.max(0, Math.round(b)), x1 = Math.min(w, Math.round(a) + Math.round(ww)), y1 = Math.min(h, Math.round(b) + Math.round(hh));
    const cr = (col >> 16) & 255, cg = (col >> 8) & 255, cb = col & 255;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const o = (y * w + x) * 4;
        if (al >= 1) (D[o] = cr), (D[o + 1] = cg), (D[o + 2] = cb), (D[o + 3] = 255);
        else {
          const da = D[o + 3] / 255, oa = al + da * (1 - al);
          if (oa <= 0) continue;
          D[o] = Math.round((cr * al + D[o] * da * (1 - al)) / oa);
          D[o + 1] = Math.round((cg * al + D[o + 1] * da * (1 - al)) / oa);
          D[o + 2] = Math.round((cb * al + D[o + 2] * da * (1 - al)) / oa);
          D[o + 3] = Math.round(oa * 255);
        }
      }
  };
  const x = new Proxy(ctx, {
    get: (t, p) => (flush(), typeof t[p] === "function" ? t[p].bind(t) : t[p]),
    set: (t, p, v) => (flush(), (t[p] = v), !0),
  });
  draw(r, x);
  flush();
  return c;
}
const put = (scene, k, c) => (scene.textures.exists(k) || scene.textures.addCanvas(k, /^alb_wood/.test(k) ? night(c) : c), k);
// 나무 머리판 · 쇠틀: 밤빛 쪽나무 (결은 그대로)
function night(c) {
  const g = c.getContext("2d"), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    if (mx - mn > 95 || r <= b) continue; // 금장식 · 이미 찬 색은 둔다
    const L = r * 0.3 + gg * 0.59 + b * 0.11;
    d[i] = L * 0.6, d[i + 1] = L * 0.7, d[i + 2] = Math.min(255, L * 1.22 + 10);
  }
  g.putImageData(im, 0, 0);
  return c;
}
// 둥근 사각형 안쪽 거리 (모서리 반경 rad) — 가장자리면 0
const edgeRR = (x, y, w, h, rad) => {
  const cx = Math.min(Math.max(x, rad), w - 1 - rad), cy = Math.min(Math.max(y, rad), h - 1 - rad);
  const dc = Math.hypot(x - cx, y - cy);
  if (dc > rad + 0.35) return -1;
  const inCorner = (x < rad || x > w - 1 - rad) && (y < rad || y > h - 1 - rad);
  return inCorner ? Math.floor(rad + 0.35 - dc) : Math.min(x, y, w - 1 - x, h - 1 - y);
};

// ── 색 (실측) ──
export const C = {
  paperTop: 0xf2eee8, paperMid: 0xdcd9e2, paperBot: 0xbab8d0,
  rimOut: 0x5c5a88, rimOutBot: 0x3c3a68, rimIn: 0xa4a2c4,
  ink: "#1c1640", ink2: "#2e2758", label: "#4a4474", inkRed: "#a4141c",
  gold: "#e2b95f", silver: "#c8ccd8", light: "#d4b297",
};
const RAR_RING = { common: 0xe8e8e8, uncommon: 0x5ac84a, rare: 0x4a90e0, epic: 0xa060e0, legendary: 0xf0b030 };

// ── 종이 창 ── (그림자 3px 포함: 텍스처 크기 w+3 × h+3)
export function parchKey(scene, w, h, o = {}) {
  const seed = o.seed ?? 7, tone = o.tone ?? 0;
  const k = `alb_parch_${w}x${h}_${seed}_${tone}`;
  if (scene.textures.exists(k)) return k;
  // 찢긴 홈: 가장자리마다 0~2개 (씨앗 고정)
  const notches = [];
  const side = (n, len) => {
    for (let i = 0; i < n; i++) {
      const at = Math.floor(10 + H(i, notches.length, seed) * (len - 20)), wd = 3 + Math.floor(H(notches.length, i, seed + 1) * 3), dp = 1 + (H(i, seed, notches.length) > 0.5 ? 1 : 0);
      notches.push({ at, wd, dp });
    }
  };
  const nT = notches.length; side(1, w);
  const nR = notches.length; side(2, h);
  const nB = notches.length; side(1, w);
  const nL = notches.length; side(2, h);
  const nE = notches.length;
  const cut = (x, y) => {
    for (let i = 0; i < nE; i++) {
      const N = notches[i];
      const sd = i < nR ? "T" : i < nB ? "R" : i < nL ? "B" : "L";
      const along = sd === "T" || sd === "B" ? x : y, depth = sd === "T" ? y : sd === "B" ? h - 1 - y : sd === "L" ? x : w - 1 - x;
      const off = Math.abs(along - N.at);
      if (off <= N.wd / 2 && depth < N.dp * (1 - off / (N.wd / 2 + 0.5)) + 0.5) return 1;
    }
    return 0;
  };
  void nT;
  const c = cv(w + 3, h + 3, (r) => {
    // 그림자 (오른쪽·아래)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) if (edgeRR(x, y, w, h, 3) >= 0 && !cut(x, y)) r(x + 2, y + 3, 1, 1, 0x140c04, 0.42);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const e0 = edgeRR(x, y, w, h, 3);
        if (e0 < 0 || cut(x, y)) continue;
        // 홈 근처는 가장자리처럼
        let e = e0;
        if (cut(x - 1, y) || cut(x + 1, y) || cut(x, y - 1) || cut(x, y + 1)) e = 0;
        else if (cut(x - 2, y) || cut(x + 2, y) || cut(x, y - 2) || cut(x, y + 2)) e = Math.min(e, 1);
        const t = y / (h - 1);
        let col = t < 0.45 ? mix(C.paperTop, C.paperMid, t / 0.45) : mix(C.paperMid, C.paperBot, (t - 0.45) / 0.55);
        tone && (col = sh(col, tone));
        // 결: 큰 얼룩 · 가로 섬유 · 잔결
        const blot = (VN(x, y, 14, seed) - 0.5) * 0.07 + (VN(x, y, 5, seed + 3) - 0.5) * 0.035;
        const fib = (H(x >> 3, y, seed + 5) - 0.5) * 0.025;
        const fine = (H(x, y, seed + 9) - 0.5) * 0.03;
        col = sh(col, blot + fib + fine);
        // 가장자리 두 겹 + 안쪽 비네트
        if (e === 0) col = mix(C.rimOut, C.rimOutBot, t);
        else if (e === 1) col = sh(mix(C.rimIn, 0x7a78a8, t), (H(x, y, seed) - 0.5) * 0.06);
        else if (e < 7) col = sh(col, -(7 - e) * 0.018);
        r(x, y, 1, 1, col);
      }
    // 맨 위 빛 (종이 위 가장자리 안쪽 1줄 밝게)
    for (let x = 4; x < w - 4; x++) cut(x, 2) || r(x, 2, 1, 1, 0xfff0d8, 0.12);
  });
  return put(scene, k, c);
}

// ── 철틀 종이 창 (툴팁·제작창) ── 아래 띠가 두껍다. 그림자 포함 w+3 × h+3
export function ironKey(scene, w, h, o = {}) {
  const seed = o.seed ?? 11;
  const k = `alb_iron_${w}x${h}_${seed}`;
  if (scene.textures.exists(k)) return k;
  const L = 3, T = 3, Rr = 3, B = 7;
  const c = cv(w + 3, h + 3, (r) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) edgeRR(x, y, w, h, 5) >= 0 && r(x + 2, y + 3, 1, 1, 0x0a0604, 0.5);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const e = edgeRR(x, y, w, h, 5);
        if (e < 0) continue;
        const inPaper = x >= L && x < w - Rr && y >= T && y < h - B;
        if (!inPaper) {
          // 철: 위·왼 밝고 아래·오른 어둡다 + 긁힘
          let col = mix(0x5a5a5e, 0x2e2e32, y / h);
          col = sh(col, (VN(x, y, 6, seed) - 0.5) * 0.25 + (H(x, y, seed) - 0.5) * 0.1);
          H(x >> 2, y, seed + 2) > 0.93 && (col = sh(col, 0.25));
          if (e === 0) col = 0x0c0c0e;
          else if (e === 1) col = y < h / 2 ? sh(col, 0.35) : sh(col, -0.2);
          // 종이와 맞닿는 안쪽 선
          const nearPaper = x >= L - 1 && x <= w - Rr && y >= T - 1 && y <= h - B;
          nearPaper && (col = 0x141210);
          r(x, y, 1, 1, col);
          continue;
        }
        const px = x - L, py = y - T, pw = w - L - Rr, ph = h - T - B;
        const t = py / ph;
        let col = mix(0xf0ece8, 0xc2c0d6, t);
        col = sh(col, (VN(px, py, 12, seed) - 0.5) * 0.07 + (H(px, py, seed + 4) - 0.5) * 0.03);
        const pe = Math.min(px, py, pw - 1 - px, ph - 1 - py);
        pe < 5 && (col = sh(col, -(5 - pe) * 0.035));
        r(x, y, 1, 1, col);
      }
    // 아래 띠 가운데 긁힌 홈
    for (let x = 12; x < w - 12; x++) H(x, 1, seed) > 0.4 && r(x, h - 4, 1, 1, 0x1a1a1c, 0.6);
  });
  return put(scene, k, c);
}

// ── 파란 아이콘 판 (툴팁 왼쪽 위 · 오른쪽 아래 모서리가 크게 둥글다) ──
// t = 티어 (있으면 판 색 = 티어 색, 2026-12-10)
export function iconPanelKey(scene, s, t = 0) {
  const k = `alb_icpanel_${s}${t ? "_t" + t : ""}`, tc = t ? TIER_COL[t] : null;
  if (scene.textures.exists(k)) return k;
  const c = cv(s, s, (r) => {
    const cx = s * 0.45, cy = s * 0.45;
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const R0 = 9, ex = x - (s - 1 - R0), ey = y - (s - 1 - R0);
        if (ex > 0 && ey > 0 && Math.hypot(ex, ey) > R0) continue;
        const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy) / s;
        let col = tc != null ? mix(sh(tc, 0.12), sh(tc, -0.45), d * 1.3) : mix(0x4a7088, 0x2c4658, d * 1.3);
        Math.floor(((a + Math.PI) / (Math.PI * 2)) * 14) % 2 && (col = sh(col, -0.08));
        col = sh(col, (H(x, y, 3) - 0.5) * 0.05);
        (x === s - 1 || y === s - 1) && (col = 0x1a2a36);
        r(x, y, 1, 1, col);
      }
  });
  return put(scene, k, c);
}

// ── 칸 ──
// 철 칸 (아이템이 있을 때) 28×28
// tc = 티어 뒷배경 색 (없으면 옛 쇳빛 바탕). 알비온처럼 칸 안이 티어 색: 위는 밝고 아래·가장자리는 어둡게, 가운데 은은한 빛
function metalSlot(s, hi, tc) {
  return cv(s + 1, s + 1, (r) => {
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) edgeRR(x, y, s, s, 3) >= 0 && r(x + 1, y + 1, 1, 1, 0x2a1408, 0.35);
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        // 12/13 사용자: 테두리를 얇게 — 검은 선 1 + 금속 결 1 (예전 4칸) · 안은 넓고 밝게 (물건이 잘 보이게)
        const e = edgeRR(x, y, s, s, 3);
        if (e < 0) continue;
        const tl = x + y < s;
        let col;
        if (e === 0) col = 0x121316;
        else if (e === 1) col = hi ? (tl ? 0xffe6a0 : 0xa07830) : Math.min(x, s - 1 - x) < 6 && Math.min(y, s - 1 - y) < 6 ? (tl ? 0xe8c878 : 0x9a7836) : tl ? 0xb4aea4 : 0x4a4b4f; // 네 모서리 금장
        else if (tc != null) {
          const cx = x - s / 2 + 0.5, cy = y - s / 2 + 0.5, rr = Math.hypot(cx, cy * 1.1) / (s / 2);
          col = mix(sh(tc, 0.2), sh(tc, -0.38), Math.min(1, y / s * 0.45 + rr * 0.5));
          ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) && (col = sh(col, 0.035));
          col = sh(col, (H(x, y, 5) - 0.5) * 0.05);
          e === 2 && (col = sh(col, tl ? -0.32 : 0.12)); // 안쪽으로 눌린 홈 (위·왼쪽 그늘, 아래·오른쪽 빛)
        } else {
          col = mix(0x3a4149, 0x30353b, y / s);
          // 희미한 마름모 문양 + 가운데 방패 문장
          ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) && (col = sh(col, 0.05));
          const dx = Math.abs(x - s / 2 + 0.5), dy = y - s / 2 + 0.5;
          dy > -6 && dy < 5 && dx < 5 - Math.max(0, dy) * 0.6 && (col = sh(col, 0.06));
          col = sh(col, (H(x, y, 5) - 0.5) * 0.05);
          e === 2 && (col = sh(col, tl ? -0.3 : 0.1));
        }
        r(x, y, 1, 1, col);
      }
    // 위 모서리 반사점
    r(4, 1, s - 8, 1, hi ? 0xfff6d0 : 0xe8e2d8, 0.6);
  });
}
// 종이 홈 (빈 칸) — 아래 종이 위에 덮는 반투명 그림
function hollowSlot(s, hi, seed) {
  return cv(s, s, (r) => {
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        // 울퉁불퉁한 가장자리
        const j = H(x >> 1, y >> 1, seed) > 0.8 ? 1 : 0;
        let e = Math.min(x, y, s - 1 - x, s - 1 - y) - j;
        if (e < 0) continue;
        if ((x < 1 || x > s - 2) && (y < 1 || y > s - 2)) continue;
        let a = e === 0 ? 0.62 : e === 1 ? 0.46 : e === 2 ? 0.36 : 0.3;
        y <= 2 && (a += 0.06);
        const col = hi ? 0x4a3a10 : 0x1c1858;
        r(x, y, 1, 1, col, a);
        // 아래쪽 입술은 밝게
        y === s - 1 && r(x, y, 1, 1, 0xfff0d8, 0.25);
      }
    if (hi) for (let i = 2; i < s - 2; i++) (r(i, 2, 1, 1, 0xffe090, 0.55), r(i, s - 3, 1, 1, 0xffe090, 0.55), r(2, i, 1, 1, 0xffe090, 0.55), r(s - 3, i, 1, 1, 0xffe090, 0.55));
  });
}
// 장비 칸 실루엣: 아이콘 모양을 종이에 눌러 찍는다
function ghostSlot(scene, s, iconKey, hi) {
  const base = hollowSlot(s, hi, 3);
  if (!iconKey || !scene.textures.exists(iconKey)) return base;
  const f = scene.textures.getFrame(iconKey);
  const k = f.width < 14 ? 2 : 1, fw = f.width * k, fh = f.height * k;
  const t = document.createElement("canvas");
  t.width = fw;
  t.height = fh;
  const tx = t.getContext("2d");
  tx.imageSmoothingEnabled = !1;
  tx.drawImage(f.source.image, f.cutX, f.cutY, f.width, f.height, 0, 0, fw, fh);
  const d = tx.getImageData(0, 0, fw, fh).data;
  const x = base.getContext("2d");
  const ox = Math.floor((s - fw) / 2), oy = Math.floor((s - fh) / 2);
  const A = (px, py) => px >= 0 && py >= 0 && px < fw && py < fh && d[(py * fw + px) * 4 + 3] > 40;
  for (let py = 0; py < fh; py++)
    for (let px = 0; px < fw; px++) {
      if (!A(px, py)) {
        // 오른쪽 아래 밝은 눌림 자국
        if (A(px - 1, py - 1)) ((x.globalAlpha = 0.45), (x.fillStyle = "#fff0d8"), x.fillRect(ox + px, oy + py, 1, 1));
        continue;
      }
      x.globalAlpha = A(px, py - 1) ? 0.4 : 0.55;
      x.fillStyle = "#1c1848";
      x.fillRect(ox + px, oy + py, 1, 1);
    }
  x.globalAlpha = 1;
  return base;
}
// 5줄 픽셀 글자
const GLY = {
  digit: [null, [".#.", "##.", ".#.", ".#.", "###"], ["##.", "..#", ".#.", "#..", "###"], ["##.", "..#", ".#.", "..#", "##."], ["#.#", "#.#", "###", "..#", "..#"], ["###", "#..", "##.", "..#", "##."], [".##", "#..", "###", "#.#", "###"], ["###", "..#", ".#.", ".#.", ".#."], ["###", "#.#", "###", "#.#", "###"], ["###", "#.#", "###", "..#", "##."]],
  roman: [null,
    ["###", ".#.", ".#.", ".#.", "###"],
    ["#####", ".#.#.", ".#.#.", ".#.#.", "#####"],
    ["#######", ".#.#.#.", ".#.#.#.", ".#.#.#.", "#######"],
    ["#.#...#", "#.#...#", "#..#.#.", "#..#.#.", "#...#.."],
    ["#...#", "#...#", ".#.#.", ".#.#.", "..#.."],
    ["#...#.#", "#...#.#", ".#.#..#", ".#.#..#", "..#...#"]],
  fuse: [[".#.", "##.", ".#.", ".#.", "###"], ["##.", "..#", ".#.", "#..", "###"], ["..#..", ".###.", "#####", ".#.#.", "#...#"]],
  key: { Q: [".#.", "#.#", "#.#", "##.", ".##"], E: ["###", "#..", "##.", "#..", "###"], R: ["##.", "#.#", "##.", "#.#", "#.#"] },
};
export const SLOT = 28;
// 칸 텍스처 키 (style: "alb" 가방 칸 · "albeq_<kind>" 장비 칸). 아이템이 있으면 그 티어 색 바탕 (2026-12-10)
export function slotKey(style, hi, it) {
  if (it) { const t = tierOfItem(it); return t ? `alb_slot_t${t}${hi ? "_hi" : ""}` : hi ? "alb_slot_hi" : "alb_slot"; }
  if (style === "alb") return hi ? "alb_hollow_hi" : "alb_hollow";
  return `alb_${style.slice(3)}${hi ? "_hi" : ""}`;
}
const GHOST = { eq_weapon: "fa_W01", eq_armor: "fa_A01", eq_s1: "fa_S01", eq_s2: "fa_S03", eq_magic: "fa_M01", eq_sell: "icon_gold" };
export function makeArt(scene) {
  if (scene.textures.exists("alb_slot")) return;
  put(scene, "alb_slot", metalSlot(SLOT, 0));
  put(scene, "alb_slot_hi", metalSlot(SLOT, 1));
  for (let t = 1; t <= TIER_MAX; t++) (put(scene, `alb_slot_t${t}`, metalSlot(SLOT, 0, TIER_COL[t])), put(scene, `alb_slot_t${t}_hi`, metalSlot(SLOT, 1, TIER_COL[t])));
  put(scene, "alb_hollow", hollowSlot(SLOT, 0, 1));
  put(scene, "alb_hollow_hi", hollowSlot(SLOT, 1, 1));
  for (const [k, ic] of Object.entries(GHOST)) (put(scene, `alb_${k}`, ghostSlot(scene, SLOT, ic, 0)), put(scene, `alb_${k}_hi`, ghostSlot(scene, SLOT, ic, 1)));
  // 배지 (지름 11): 짙은 원 + 테 + 픽셀 글자 (로마 숫자·융합 단계·키)
  const badge = (ring, glyph, col = 0xf4f4f4) => cv(11, 11, (r) => {
    for (let y = 0; y < 11; y++)
      for (let x = 0; x < 11; x++) {
        const d = Math.hypot(x - 5, y - 5);
        if (d > 5.6) continue;
        r(x, y, 1, 1, d > 4.5 ? ring : mix(0x3c3c40, 0x18181c, y / 11));
      }
    if (!glyph) return;
    const gw = glyph[0].length, ox = Math.floor((11 - gw) / 2), oy = 3;
    glyph.forEach((row, j) => [...row].forEach((ch, i) => ch === "#" && (r(ox + i, oy + j + 1, 1, 1, 0x000000, 0.6), r(ox + i, oy + j, 1, 1, col))));
  });
  put(scene, "alb_badge_tier", badge(0x8a8a8e));
  // 티어 배지: 테 = 티어 색(밝게) · 글자 = 로마 숫자 I~IX (알비온식, 2026-12-11). 글자가 길면 알약 모양으로 옆으로 늘어난다
  const RL = { I: ["#", "#", "#", "#", "#"], V: ["#.#", "#.#", "#.#", "#.#", ".#."], X: ["#.#", "#.#", ".#.", "#.#", "#.#"] };
  const romanGlyph = (s) => RL.I.map((_, j) => [...s].map((ch) => RL[ch][j]).join("."));
  // 12/13: 9px로 작게 (물건 그림을 덜 가린다) · 테 1px
  const pill = (ring, glyph, col) => {
    const gw = glyph[0].length, W = Math.max(9, gw + 4), c1 = 4, c2 = W - 5;
    return cv(W, 9, (r) => {
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < W; x++) {
          const d = Math.hypot(x - Math.max(c1, Math.min(c2, x)), y - 4);
          if (d > 4.6) continue;
          r(x, y, 1, 1, d > 3.7 ? ring : mix(0x34343a, 0x141418, y / 9));
        }
      const ox = Math.floor((W - gw) / 2), oy = 2;
      glyph.forEach((row, j) => [...row].forEach((ch, i) => ch === "#" && (r(ox + i, oy + j + 1, 1, 1, 0x000000, 0.6), r(ox + i, oy + j, 1, 1, col))));
    });
  };
  for (let n = 1; n <= TIER_MAX; n++) put(scene, `alb_badge_tier_${n}`, pill(sh(TIER_COL[n], n === 9 ? 0.55 : 0.25), romanGlyph(TIER_ROMAN[n]), n === 9 ? 0xf0c860 : 0xf4f4f4));
  for (const [rar, ring] of Object.entries(RAR_RING)) [null, ...GLY.fuse].forEach((g, t) => put(scene, `alb_badge_${rar}${t ? "_" + t : ""}`, badge(ring, g)));
  for (const [k, g] of Object.entries(GLY.key)) put(scene, `alb_key_${k}`, badge(0x9a8048, g, 0xf0c860));
  // 닫기 원 12×12
  const closeBtn = (hov) => cv(12, 12, (r) => {
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < 12; x++) {
        const d = Math.hypot(x - 5.5, y - 5.5);
        if (d > 6) continue;
        r(x, y, 1, 1, d > 5.2 ? 0x0c0d12 : d > 4.2 ? (y < 6 ? 0xc8ccd8 : 0x5a5e6a) : mix(hov ? 0x34384a : 0x262a3a, 0x10121a, y / 12));
      }
    for (let i = 0; i < 5; i++) (r(3.5 + i, 3.5 + i, 1, 1, hov ? 0xfff0a0 : 0xfadf52), r(7.5 - i, 3.5 + i, 1, 1, hov ? 0xfff0a0 : 0xfadf52), r(4.5 + i, 3.5 + i, 1, 1, 0x8a6a10, 0.6));
  });
  put(scene, "alb_close", closeBtn(0));
  put(scene, "alb_close_hov", closeBtn(1));
  // 스크롤 끝 단추 (주황 삼각) 7×6
  const arrow = (up) => cv(7, 6, (r) => {
    for (let y = 0; y < 5; y++) {
      const row = up ? y : 4 - y, half = row * 0.7;
      for (let x = 0; x < 7; x++) Math.abs(x - 3) <= half + 0.4 && r(x, y, 1, 1, Math.abs(x - 3) > half - 0.6 ? 0x5a2a04 : mix(0xffc060, 0xd06810, y / 5));
    }
  });
  put(scene, "alb_arr_up", arrow(1));
  put(scene, "alb_arr_dn", arrow(0));
}
// 남색/진홍 알약 단추 (높이 hh)
export function pillKey(scene, w, hh, style = "navy", hov = 0) {
  const k = `alb_pill_${w}x${hh}_${style}_${hov}`;
  if (scene.textures.exists(k)) return k;
  const body = style === "red" ? [0xb8283a, 0x5a0a12] : style === "paper" ? [0xe0c098, 0xb89470] : style === "off" ? [0x4a4a4e, 0x2a2a2e] : style === "steel" ? [0x8c8884, 0x5c5854] : style === "green" ? [0x5a8a2a, 0x2a4a10] : [0x4c4f5e, 0x23252f];
  const c = cv(w, hh, (r) => {
    const rad = Math.floor(hh / 2);
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < w; x++) {
        const e = edgeRR(x, y, w, hh, rad);
        if (e < 0) continue;
        let col;
        if (e === 0) col = 0x0c0d10;
        else if (e === 1) col = mix(0xd0d4e0, 0x5a5e6c, y / hh);
        else {
          col = mix(body[0], body[1], (y - 2) / (hh - 4));
          hov && (col = sh(col, 0.14));
          y === 2 && (col = sh(col, 0.25));
        }
        r(x, y, 1, 1, col);
      }
  });
  return put(scene, k, c);
}
// ── 설명창 명판 단추 (12/19) ── 철틀 설명창에 박힌 금속 명판: 깎인 모서리 · 금속 테 · 안쪽 홈 · 칠보 면 · 양끝 징
//   kind: main(주 동작 · 금테 밤하늘빛) / sub(은테 남회색) / drop(검붉은 쇠) · down = 눌림. 텍스처 높이 hh + 2 (그림자)
const PLATE = {
  main: { rim: [0xffe6a0, 0xc08a3c, 0x6a4218], face: [0x47507e, 0x20264a], glow: 0x6f86c4, stud: 0xffe9b0 },
  sub: { rim: [0xdfe4f2, 0x8a90a8, 0x444860], face: [0x4c4e60, 0x292a38], glow: 0x686c84, stud: 0xdfe4f2 },
  drop: { rim: [0xb89a9c, 0x745a60, 0x3a2a32], face: [0x5e2a36, 0x30141e], glow: 0x84404a, stud: 0xc8a4a4 },
};
export const PLATE_INK = { main: "#fff0c4", sub: "#e6e9f6", drop: "#f0c8c4" };
export function plateKey(scene, w, hh, kind = "main", down = 0) {
  const k = `alb_plate_${w}x${hh}_${kind}_${down}`;
  if (scene.textures.exists(k)) return k;
  const P = PLATE[kind], CUT = 4;
  // 깎인 모서리까지 잰 가장자리 거리 (0 = 바깥선)
  const edge = (x, y) => {
    const ex = Math.min(x, w - 1 - x), ey = Math.min(y, hh - 1 - y);
    return ex + ey < CUT ? -1 : Math.min(ex, ey, ex + ey - CUT);
  };
  const c = cv(w, hh + 2, (r) => {
    const oy = down ? 1 : 0;
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) edge(x, y) >= 0 && r(x, y + (down ? 1 : 2), 1, 1, 0x100c1c, down ? 0.4 : 0.55);
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < w; x++) {
        const e = edge(x, y);
        if (e < 0) continue;
        const t = y / (hh - 1), cx = Math.abs(x - (w - 1) / 2) / (w / 2);
        let col;
        if (e === 0) col = 0x0b0912;
        else if (e === 1) {
          // 금속 테: 위는 빛, 아래는 그늘 · 위 가운데쯤 달빛 반사
          col = t < 0.5 ? mix(P.rim[0], P.rim[1], t * 2) : mix(P.rim[1], P.rim[2], t * 2 - 1);
          y === 1 && (col = sh(col, 0.35 * Math.max(0, 1 - Math.abs(x / w - 0.3) * 3.2)));
          down && (col = sh(col, -0.22));
        } else if (e === 2) col = t < 0.5 ? sh(P.face[1], -0.55) : sh(P.face[1], -0.3); // 안쪽 홈
        else {
          const f = (y - 3) / (hh - 7);
          col = mix(P.face[0], P.face[1], down ? 0.55 + f * 0.45 : f);
          col = sh(col, (VN(x, y, 7, 5) - 0.5) * 0.12 + (H(x, y, 9) - 0.5) * 0.035);
          // 아래에서 되비치는 은은한 빛 (가운데가 짙다)
          const g = Math.max(0, f - 0.55) * Math.max(0, 1 - cx * 1.15);
          down || (col = mix(col, P.glow, g * 0.85));
          !down && e === 3 && y === 3 && (col = sh(col, 0.3)); // 윗면 모서리 빛
          down && y === 3 && (col = sh(col, -0.35));
        }
        r(x, y + oy, 1, 1, col);
      }
    // 양끝 마름모 징
    const my = Math.floor(hh / 2) + oy;
    for (const x of w < 64 ? [] : [6, w - 7]) { // 좁은 단추는 글자 자리를 비운다
      r(x - 1, my, 3, 1, sh(P.stud, -0.35));
      r(x, my + 1, 1, 1, sh(P.stud, -0.6));
      r(x, my - 1, 1, 1, P.stud);
      r(x, my, 1, 1, down ? sh(P.stud, -0.2) : P.stud);
    }
  });
  return put(scene, k, c);
}
// 단추 도트 그림 9×9 (+ 밝은 면 · # 본색 · % 그늘 · o 장식) — 둘레에 짙은 선을 두른다 (11×11)
const PLATE_ICON = {
  equip: ["......+++", ".....+##+", "....+##+.", "...+##+..", "o.+##+...", "oo##+....", ".ooo.....", "o.ooo....", "oo..o...."],
  use: ["...ooo...", "...+.#...", "...+.#...", "..+...#..", ".+.....#.", ".+ooooo#.", ".+oo+oo#.", ".+ooooo#.", "..#####.."],
  open: ["..+...#..", "..+#+##..", "...ooo...", "..+##%...", ".+####%..", "+##oo##%.", "+##oo##%.", "+#####%%.", ".%%%%%%.."],
  off: ["....+....", "...+##...", "..+####..", ".+##+###.", "...+##...", "...+##...", ".........", "oo.....oo", "ooooooooo"],
  drop: ["...+##...", "...+##...", "...+##...", ".+##+###.", "..+####..", "...+##...", "....#....", ".........", "ooooooooo"],
};
export function plateIconKey(scene, name, kind = "main") {
  const k = `alb_plico_${name}_${kind}`;
  if (scene.textures.exists(k)) return k;
  const G = PLATE_ICON[name], acc = { use: 0xff7088, open: 0xffc850, equip: 0xd89a48 }[name];
  const base = name === "open" ? 0xb07a48 : kind === "drop" ? 0xe0a8a4 : kind === "main" ? 0xe8dcc0 : 0xc8cee4;
  const c = cv(11, 11, (r) => {
    const at = (x, y) => (G[y]?.[x] ?? ".") !== ".";
    for (let y = -1; y < 10; y++)
      for (let x = -1; x < 10; x++) {
        if (at(x, y)) r(x + 1, y + 1, 1, 1, { "+": sh(base, 0.6), "#": sh(base, -0.12), "%": sh(base, -0.45), o: acc ?? sh(base, -0.4) }[G[y][x]]);
        else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) r(x + 1, y + 1, 1, 1, 0x0e0a18, 0.8);
      }
  });
  return put(scene, k, c);
}
// 초상 원 (지름 s) — 플레이어 머리를 2배로
export function portraitKey(scene, s, spriteKey, cx = 11, cy = 4) {
  const k = `alb_portrait_${s}_${spriteKey}_${cx}_${cy}`;
  if (scene.textures.exists(k)) return k;
  const c = cv(s, s, (r, x) => {
    const c0 = (s - 1) / 2;
    for (let y = 0; y < s; y++)
      for (let X = 0; X < s; X++) {
        const d = Math.hypot(X - c0, y - c0);
        if (d > s / 2) continue;
        r(X, y, 1, 1, d > s / 2 - 1 ? 0x4a2e1a : d > s / 2 - 3 ? (y < c0 ? 0xd0d4e0 : 0x6a6e7c) : d > s / 2 - 4 ? 0x14161c : mix(0x9ac8ec, 0x4a7ab0, y / s));
      }
    if (scene.textures.exists(spriteKey)) {
      const f = scene.textures.getFrame(spriteKey, 0);
      const inner = s / 2 - 4;
      x.save();
      x.beginPath();
      x.arc(c0 + 0.5, c0 + 0.5, inner, 0, Math.PI * 2);
      x.clip();
      x.imageSmoothingEnabled = !1;
      // 얼굴 부분 (x 11~23, y 4~16) → 2배. 48 그림판(주인공)은 옛 32 좌표 + (8, 16)
      const ox = f.width === 48 ? 8 : 0, oy = f.height === 48 ? 16 : 0;
      x.drawImage(f.source.image, f.cutX + cx + ox, f.cutY + cy + oy, 12, 12, Math.round(c0 - 11.5), Math.round(c0 - 11.5), 24, 24);
      x.restore();
    }
  });
  return put(scene, k, c);
}
// 문장 원 (지름 s): 은 고리 + 안쪽 그림 (kind: "chest")
export function medalKey(scene, s, kind) {
  const k = `alb_medal_${s}_${kind}`;
  if (scene.textures.exists(k)) return k;
  const c = cv(s, s, (r) => {
    const c0 = (s - 1) / 2;
    for (let y = 0; y < s; y++)
      for (let X = 0; X < s; X++) {
        const d = Math.hypot(X - c0, y - c0);
        if (d > s / 2) continue;
        r(X, y, 1, 1, d > s / 2 - 1 ? 0x4a2e1a : d > s / 2 - 3 ? (y < c0 ? 0xd0d4e0 : 0x6a6e7c) : d > s / 2 - 4 ? 0x14161c : mix(0x5a4a3a, 0x2a2018, (Math.hypot(X - c0, y - c0 - 3) / s) * 1.6));
      }
    if (kind === "chest") {
      const ox = Math.round(c0 - 8), oy = Math.round(c0 - 6);
      // 둥근 뚜껑
      for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) Math.abs(x - 7.5) < 6 + y * 0.6 && r(ox + x, oy + y, 1, 1, y === 0 ? 0x2a160a : mix(0xb0703a, 0x7a4a24, y / 5));
      // 몸통
      for (let y = 5; y < 13; y++) for (let x = 0; x < 16; x++) r(ox + x, oy + y, 1, 1, x === 0 || x === 15 || y === 12 ? 0x2a160a : mix(0x9a6030, 0x5a3418, (y - 5) / 8));
      // 쇠띠 · 자물쇠
      for (const bx of [3, 12]) for (let y = 0; y < 13; y++) r(ox + bx, oy + y, 1, 1, y < 5 ? 0xb8b0a0 : 0x8a8478);
      r(ox, oy + 5, 16, 1, 0x3a2a1a);
      r(ox + 6, oy + 4, 4, 5, 0xe0b040);
      r(ox + 7, oy + 6, 2, 2, 0x3a2a10);
      r(ox + 6, oy + 4, 4, 1, 0xfff0a0);
    }
  });
  return put(scene, k, c);
}
// ── 어두운 나무 머리띠 (상점·거래소 창 위쪽 · 실측 #43342d, 결 #382d27, 밝은 결 #927f6e) ── 위 모서리 둥글다, 아래는 철 띠
export function woodHeadKey(scene, w, hh, seed = 3) {
  const k = `alb_woodhead_${w}x${hh}_${seed}`;
  if (scene.textures.exists(k)) return k;
  const c = cv(w, hh, (r) => {
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < w; x++) {
        // 위 모서리만 둥글게
        if (y < 4 && edgeRR(x, y, w, hh + 8, 4) < 0) continue;
        const e = Math.min(x, y, w - 1 - x);
        // 판자: 가로 결, 판자 경계 11px마다
        const plank = Math.floor((y + (H(Math.floor(x / 90), 0, seed) * 6 | 0)) / 11);
        let col = sh(0x46372f, (H(plank, 1, seed) - 0.5) * 0.16);
        const grain = VN(x * 0.25, y * 2.2, 3, seed + plank) - 0.5;
        col = sh(col, grain * 0.32 + (H(x, y, seed) - 0.5) * 0.06);
        H(x >> 3, y, seed + 9) > 0.96 && (col = sh(col, 0.35));
        (y + (H(Math.floor(x / 90), 0, seed) * 6 | 0)) % 11 === 0 && (col = 0x231a15);
        // 철 테두리
        if (e === 0) col = 0x0c0c0e;
        else if (e === 1) col = y < 3 ? 0x8a8a90 : 0x5a5a60;
        else if (e === 2) col = sh(col, -0.25);
        if (y >= hh - 4) col = y === hh - 4 ? 0x0c0c0e : y === hh - 3 ? 0x6a6a70 : y === hh - 2 ? 0x3a3a40 : 0x141416;
        r(x, y, 1, 1, col);
      }
  });
  return put(scene, k, c);
}
// ── 안쪽 판 (구역 상자): 종이보다 살짝 어둡고, 위·왼쪽이 파인 홈 ──
export function insetKey(scene, w, h, seed = 1, tone = -0.07) {
  const k = `alb_inset_${w}x${h}_${seed}_${tone}`;
  if (scene.textures.exists(k)) return k;
  const c = cv(w, h, (r) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (edgeRR(x, y, w, h, 2) < 0) continue;
        const e = Math.min(x, y, w - 1 - x, h - 1 - y);
        let col = sh(mix(0xcfd0e6, 0xa8a9ca, y / h), tone + (VN(x, y, 10, seed) - 0.5) * 0.06 + (H(x, y, seed) - 0.5) * 0.03);
        if (e === 0) col = x === 0 || y === 0 ? 0x4e4c80 : 0xf0f0ff;
        else if (e === 1 && (x === 1 || y === 1)) col = sh(col, -0.12);
        r(x, y, 1, 1, col);
      }
  });
  return put(scene, k, c);
}
// ── 작은 문장 원 (지름 s, 안에 아이콘) ──
export function iconMedalKey(scene, s, iconKey, done = 1) {
  const k = `alb_imedal_${s}_${iconKey}_${done}`;
  if (scene.textures.exists(k)) return k;
  const c = cv(s, s, (r, x) => {
    const c0 = (s - 1) / 2;
    for (let y = 0; y < s; y++)
      for (let X = 0; X < s; X++) {
        const d = Math.hypot(X - c0, y - c0);
        if (d > s / 2) continue;
        r(X, y, 1, 1, d > s / 2 - 1 ? 0x1a1410 : d > s / 2 - 2.5 ? (done ? (y < c0 ? 0xf0d488 : 0x9a6a28) : y < c0 ? 0xb8bcc8 : 0x5a5e6a) : mix(0x4a5058, 0x22262c, y / s));
      }
    if (iconKey && scene.textures.exists(iconKey)) {
      const f = scene.textures.getFrame(iconKey);
      const z = f.width <= 12 && s >= 20 ? 1 : Math.min(1, (s - 6) / f.width);
      x.imageSmoothingEnabled = !1;
      x.globalAlpha = done ? 1 : 0.45;
      x.drawImage(f.source.image, f.cutX, f.cutY, f.width, f.height, Math.round(c0 + 0.5 - (f.width * z) / 2), Math.round(c0 + 0.5 - (f.height * z) / 2), f.width * z, f.height * z);
      x.globalAlpha = 1;
    }
  });
  return put(scene, k, c);
}
// ── 어두운 대화창 (일시정지·설정·확인창 · 실측 #28272c → #161618, 테 #3d3331 · 레퍼런스 a04) ──
export function darkPanelKey(scene, w, h, seed = 2) {
  const k = `alb_dark_${w}x${h}_${seed}`;
  if (scene.textures.exists(k)) return k;
  const c = cv(w + 3, h + 3, (r) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) edgeRR(x, y, w, h, 4) >= 0 && r(x + 2, y + 3, 1, 1, 0x000000, 0.5);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const e = edgeRR(x, y, w, h, 4);
        if (e < 0) continue;
        const t = y / h;
        let col = mix(0x2c2b31, 0x141416, t);
        col = sh(col, (VN(x, y, 9, seed) - 0.5) * 0.12 + (H(x, y, seed) - 0.5) * 0.05);
        if (e === 0) col = 0x08080a;
        else if (e === 1) col = mix(0x8a8a92, 0x3a3a40, t);
        else if (e === 2) col = 0x101012;
        else if (e === 4) col = mix(0x4a3e38, 0x2e2622, t);
        else if (e === 5) col = sh(col, -0.25);
        r(x, y, 1, 1, col);
      }
    // 위 안쪽 반사
    for (let x = 6; x < w - 6; x++) r(x, 6, 1, 1, 0xffffff, 0.04);
    // 모서리 쇠 장식 (작은 마름모)
    for (const [cx, cy] of [[6, 6], [w - 7, 6], [6, h - 7], [w - 7, h - 7]])
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) Math.abs(dx) + Math.abs(dy) <= 2 && r(cx + dx, cy + dy, 1, 1, Math.abs(dx) + Math.abs(dy) === 2 ? 0x2a2420 : dy < 0 ? 0xb8a890 : 0x6a5a48);
  });
  return put(scene, k, c);
}
// ── 솟은 받침 (명령 띠 가운데): 비스듬한 어깨 · 위·옆 쇠 테 · 아래는 띠와 이어진다 ──
export function raisedKey(scene, w, h, sl = 14, seed = 4) {
  const k = `alb_raised_${w}x${h}_${sl}_${seed}`;
  if (scene.textures.exists(k)) return k;
  const c = cv(w, h, (r) => {
    // 왼쪽·오른쪽 경계 (위로 갈수록 안쪽): x0(y) = sl * (1 - y / h)
    const x0 = (y) => Math.round(sl * (1 - y / (h - 1)));
    for (let y = 0; y < h; y++) {
      const a = x0(y), b = w - 1 - x0(y);
      for (let x = a; x <= b; x++) {
        const e = Math.min(x - a, b - x, y);
        let col = mix(0x2e2d33, 0x16161a, y / h);
        col = sh(col, (VN(x, y, 8, seed) - 0.5) * 0.12 + (H(x, y, seed) - 0.5) * 0.05);
        if (e === 0) col = 0x08080a;
        else if (e === 1) col = y <= 1 ? 0x9a9aa2 : x - a <= 1 ? 0x7a7a82 : 0x3a3a40;
        else if (e === 2) col = 0x101012;
        else if (e === 4 && y < h - 2) col = mix(0x4a3e38, 0x2e2622, y / h);
        r(x, y, 1, 1, col);
      }
    }
    for (let x = sl + 6; x < w - sl - 6; x++) r(x, 5, 1, 1, 0xffffff, 0.05);
  });
  return put(scene, k, c);
}
// 게이지 홈 + 채움 (너비 w)
export function gaugeKey(scene, w, frac) {
  const n = Math.round(Math.max(0, Math.min(1, frac)) * (w - 2));
  const k = `alb_gauge_${w}_${n}`;
  if (scene.textures.exists(k)) return k;
  const c = cv(w, 5, (r) => {
    r(0, 0, w, 5, 0x4a3020, 0.55);
    r(1, 1, w - 2, 3, 0x2a1a10, 0.75);
    for (let x = 0; x < n; x++) (r(1 + x, 1, 1, 1, 0x9af07a), r(1 + x, 2, 1, 2, x % 2 ? 0x4ab83a : 0x52c040));
    r(Math.floor(w / 2), 0, 1, 5, 0x2a1a10, 0.9);
    r(0, 4, w, 1, 0xfff0d8, 0.25);
  });
  return put(scene, k, c);
}
// ── 목록 부품 (2026-12-11 고급판): 장부 줄 · 금박 선택 줄 · 가죽 열 머리 · 가죽 띠 머리 · 놋쇠 스크롤 ──
// 목록 줄 (w×h): kind "a" = 맨 종이 + 잉크 줄 · "b" = 옅은 얼룩 씻김 + 잉크 줄 · "sel" = 금박 테 · 모서리 꺾쇠 · 왼쪽 책갈피 · 따뜻한 빛
//   "da" / "db" / "dsel" = 어두운 창(설정)용: 얇은 쇠줄 · 금박 테
export function rowKey(scene, w, h, kind = "a", seed = 1) {
  const k = `alb_row_${w}x${h}_${kind}_${seed}`;
  if (scene.textures.exists(k)) return k;
  const dark = kind[0] === "d", kd = dark ? kind.slice(1) : kind;
  const c = cv(w, h, (r) => {
    // 바닥 씻김 (b): 종이 결을 따라 얼룩진 옅은 갈색
    if (kd === "b")
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const n = VN(x, y, 9, seed) * 0.6 + VN(x, y, 3, seed + 7) * 0.4;
          dark ? r(x, y, 1, 1, 0xfff0d8, 0.025 + n * 0.03) : r(x, y, 1, 1, 0x7a5232, 0.045 + n * 0.05);
        }
    if (kd === "sel") {
      // 안쪽: 위가 밝은 따뜻한 빛 (가장자리로 갈수록 진함)
      for (let y = 2; y < h - 2; y++)
        for (let x = 2; x < w - 2; x++) {
          const e = Math.min(x - 2, y - 2, w - 3 - x, h - 3 - y), t = y / h;
          const glow = Math.max(0, 1 - e / 6);
          dark
            ? r(x, y, 1, 1, mix(0x5a4420, 0x2a1e10, t), 0.55 + glow * 0.25)
            : r(x, y, 1, 1, mix(0xfff4d4, 0xf0d49a, t), 0.5 + glow * 0.3 + VN(x, y, 7, seed) * 0.08);
        }
      // 금박 테: 바깥 어두운 1px · 금 1px(빛이 왼쪽 위에서) · 안쪽 그늘 1px
      for (let x = 0; x < w; x++) (r(x, 0, 1, 1, 0x2a1a0a, 0.85), r(x, h - 1, 1, 1, 0x2a1a0a, 0.85));
      for (let y = 0; y < h; y++) (r(0, y, 1, 1, 0x2a1a0a, 0.85), r(w - 1, y, 1, 1, 0x2a1a0a, 0.85));
      const gold = (x, y) => mix(0xfff0a8, 0x8a5a18, (x / w) * 0.45 + (y / h) * 0.55 + (H(x, y, seed) - 0.5) * 0.18);
      for (let x = 1; x < w - 1; x++) (r(x, 1, 1, 1, gold(x, 0)), r(x, h - 2, 1, 1, gold(x, h)));
      for (let y = 1; y < h - 1; y++) (r(1, y, 1, 1, gold(0, y)), r(w - 2, y, 1, 1, gold(w, y)));
      for (let x = 2; x < w - 2; x++) r(x, 2, 1, 1, 0x6a4410, 0.35);
      // 모서리 꺾쇠 (금 3px L) + 리벳
      for (const [cx, cy, dx, dy] of [[2, 2, 1, 1], [w - 3, 2, -1, 1], [2, h - 3, 1, -1], [w - 3, h - 3, -1, -1]]) {
        for (let i = 0; i < 4; i++) (r(cx + dx * i, cy, 1, 1, 0xf8dc80), r(cx, cy + dy * i, 1, 1, 0xd8a840));
        r(cx + dx, cy + dy, 1, 1, 0xfff6d0);
      }
      // 왼쪽 책갈피: 진홍 비단 띠 (끝이 제비꼬리)
      const bx = 3;
      for (let y = 3; y < h - 3; y++) for (let x = bx; x < bx + 3; x++) r(x, y, 1, 1, mix(0xd04050, 0x6a1220, (x - bx) / 3 + (y / h) * 0.3));
      r(bx + 1, h - 4, 1, 1, 0x3a0810);
    } else {
      // 잉크 줄: 손으로 그은 듯 아주 약하게 흔들리는 아래 줄 + 그 아래 밝은 각인 1px
      for (let x = 0; x < w; x++) {
        const fade = Math.min(1, x / 10, (w - 1 - x) / 10), a = (0.28 + H(x, 3, seed) * 0.12) * fade;
        dark ? (r(x, h - 2, 1, 1, 0x000000, 0.45 * fade), r(x, h - 1, 1, 1, 0x8a7a68, 0.22 * fade)) : (r(x, h - 2, 1, 1, 0x5a3a22, a), r(x, h - 1, 1, 1, 0xfff6e4, 0.4 * fade));
      }
      // 왼쪽 여백의 작은 잉크 점 (장부 표시)
      dark || (r(1, Math.floor(h / 2) - 1, 1, 2, 0x7a5232, 0.25));
    }
  });
  return put(scene, k, c);
}
// 열 머리: 무두질한 가죽 띠 (on = 밝은 황갈 가죽, 나머지 짙은 가죽) · 양 끝 바늘땀 · 위 빛 · 아래 그늘
export function headKey(scene, w, hh, on = 0) {
  const k = `alb_head_${w}x${hh}_${on ? 1 : 0}`;
  if (scene.textures.exists(k)) return k;
  const top = on ? 0xd8b078 : 0x6a4630, bot = on ? 0x9a6c3a : 0x3a2414;
  const c = cv(w, hh, (r) => {
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < w; x++) {
        const e = edgeRR(x, y, w, hh, 2);
        if (e < 0) continue;
        if (e === 0) { r(x, y, 1, 1, on ? 0x3a2410 : 0x140a06); continue; }
        let col = mix(top, bot, (y - 1) / (hh - 2));
        const g = VN(x, y, 4, 11) * 0.7 + H(x, y, 5) * 0.3; // 가죽 결
        col = sh(col, (g - 0.5) * 0.16);
        e === 1 && y < hh / 2 && (col = sh(col, 0.22));
        e === 1 && y >= hh - 2 && (col = sh(col, -0.3));
        r(x, y, 1, 1, col);
      }
    // 양 끝 바늘땀 (세로 점선)
    const st = on ? 0x5a3618 : 0xc8a070;
    for (const sx of [3, w - 4]) for (let y = 2; y < hh - 2; y += 2) r(sx, y, 1, 1, st, 0.8);
  });
  return put(scene, k, c);
}
// 칸 머리 띠 (기록 게시판 secHead): 짙은 가죽 + 위아래 금줄 + 오른쪽 제비꼬리 + 왼쪽 금 마름모
export function ribbonKey(scene, w, hh = 14) {
  const k = `alb_ribbon_${w}x${hh}`;
  if (scene.textures.exists(k)) return k;
  const W = w + 7;
  const c = cv(W, hh, (r) => {
    const mid = (hh - 1) / 2;
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < W; x++) {
        const tail = x >= w ? Math.abs(y - mid) * 1.0 > mid - (x - w) * 1.0 ? 0 : 1 : 1; // 끝: 안으로 파인 제비꼬리 대신 화살촉
        if (!tail) continue;
        let col = mix(0x4a3022, 0x24160e, y / hh);
        col = sh(col, (VN(x, y, 5, 3) - 0.5) * 0.14);
        y === 0 || y === hh - 1 ? (col = 0x120a06) : y === 1 ? (col = mix(0xf0d080, 0x8a6020, x / W)) : y === hh - 2 && (col = mix(0xb88a3a, 0x5a3a14, x / W));
        r(x, y, 1, 1, col);
      }
    // 왼쪽 금 마름모 장식
    const cy = Math.round(mid);
    for (let d = -2; d <= 2; d++) for (let e = -(2 - Math.abs(d)); e <= 2 - Math.abs(d); e++) r(4 + e, cy + d, 1, 1, Math.abs(d) + Math.abs(e) === 2 - 0 && d < 0 ? 0xfff0b0 : 0xd8a840);
    r(4, cy, 1, 1, 0x6a4010);
  });
  return put(scene, k, c);
}
// 키 자판: 두드려 편 쇠판 — 위 빛 · 아래 두꺼운 그늘(눌리는 깊이) · 네 모서리 작은 못
export function keycapKey(scene, w, hh) {
  const k = `alb_keycap_${w}x${hh}`;
  if (scene.textures.exists(k)) return k;
  return put(scene, k, cv(w, hh, (r) => {
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < w; x++) {
        const e = edgeRR(x, y, w, hh, 2);
        if (e < 0) continue;
        if (e === 0) { r(x, y, 1, 1, 0x050506); continue; }
        let col = y >= hh - 3 ? mix(0x24201c, 0x121010, (y - hh + 3) / 3) : mix(0x4a4440, 0x2a2622, y / (hh - 3));
        col = sh(col, (VN(x, y, 3, 21) - 0.5) * 0.18);
        e === 1 && y <= 1 && (col = 0x8a827a);
        e === 1 && x <= 1 && y < hh - 3 && (col = sh(col, 0.25));
        r(x, y, 1, 1, col);
      }
    for (const [x, y] of [[2, 2], [w - 3, 2]]) (r(x, y, 1, 1, 0xb8a888), r(x, y + 1, 1, 1, 0x1a1614));
  }));
}
// 스크롤 홈 (높이 hh): 쇠 홈 안에 놋쇠 막대 + 위아래 둥근 마개
export function railKey(scene, hh) {
  const k = `alb_rail2_${hh}`;
  if (scene.textures.exists(k)) return k;
  return put(scene, k, cv(5, hh, (r) => {
    r(0, 0, 5, hh, 0x140c08);
    r(1, 1, 3, hh - 2, 0x2a1c12);
    for (let y = 3; y < hh - 3; y++) r(2, y, 1, 1, mix(0xb08a48, 0x6a4a20, (y % 9) / 9 * 0.4 + 0.3));
    for (const y of [0, hh - 3]) (r(0, y, 5, 3, 0x3a2410), r(1, y + 1, 3, 1, 0xd8b060), r(2, y + 1, 1, 1, 0xfff0b8));
  }));
}
// 스크롤 손잡이: 놋쇠 판 + 가운데 리벳 · 빛은 왼쪽 위에서
export function thumbKey(scene, hh) {
  const k = `alb_thumb2_${hh}`;
  if (scene.textures.exists(k)) return k;
  return put(scene, k, cv(5, hh, (r) => {
    r(0, 0, 5, hh, 0x2a1808);
    for (let y = 1; y < hh - 1; y++) for (let x = 1; x < 4; x++) r(x, y, 1, 1, mix(0xf8dc90, 0x8a5a1a, (x - 1) * 0.25 + (y / hh) * 0.6));
    r(1, 1, 3, 1, 0xfff4c8);
    const m = Math.floor(hh / 2);
    (r(1, m - 1, 3, 3, 0x5a3a10), r(2, m, 1, 1, 0xfff0b8));
  }));
}
// 홈 구분선 (어두운 1px + 밝은 1px)
export function groove(scene, x, y, w, depth) {
  return [scene.add.rectangle(x, y, w, 1, 0x6a4a32, 0.55).setOrigin(0).setDepth(depth), scene.add.rectangle(x, y + 1, w, 1, 0xfff0d8, 0.3).setOrigin(0).setDepth(depth)];
}
// 종이 위 글자 (외곽선 없이, 아래 1px 밝은 각인 그림자)
export const inkStyle = { shadow: { offsetX: 0, offsetY: 1, color: "rgba(255,236,200,0.45)", blur: 0, fill: !0 } };
export const darkStyle = { shadow: { offsetX: 0, offsetY: 1, color: "rgba(0,0,0,0.85)", blur: 0, fill: !0 } };
