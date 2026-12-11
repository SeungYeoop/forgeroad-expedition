// 거점 시설 건물 3판 (길드급, 2026-12-11): 막돌 1층 · 목골/널 2층 · 돌기와·널·이엉 지붕 · 박공 문장 · 지붕창 · 굴뚝 · 곁채(헛간·탑) · 마당 소품 — 시설마다 생김새가 다르다
import { mix, sh, hash, vn } from "./bgart.js";
import { art, PAL, T5, tx, TT, planks, thatch, barrelB, crateB } from "./hubpaint.js";
import { fieldstone, log, rope, lanternB, fire } from "./hubpaint2.js";
import { roof, beam, diaWin, ivy, rect, bannerV, DARK, OAK, IRON, PLASTER, SLATE, GOLD, BLUE, RED, GREEN, LIME } from "./guildpaint.js";
import { rockMass, RCK } from "./hubpaint3.js";

const SHING = [0xa88660, 0x84643f, 0x624a30, 0x443320, 0x2a1f14];
const TEAL = [0x8cbcae, 0x5f9686, 0x467264, 0x2f5048, 0x1c322e];
const TILE = [0xc8805e, 0xa65c42, 0x823f2e, 0x5c2b20, 0x3a1a14];
const SOOT = PLASTER.map((c) => sh(c, -0.3));
const OAKD = OAK.map((c) => sh(c, -0.35));
const BURLAP = [0xd4bc8c, 0xb49a6a, 0x8e764c, 0x665234, 0x40321e];
const HIDE = [0xd8a878, 0xb88858, 0x946a40, 0x6c4a2c, 0x46301c];
const disc = (B, cx, cy, r, f) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot(i, j); d <= r && B.put(cx + i, cy + j, f(i, j, d)); } };

// ── 직업 문장 (13×11 점그림) ──
const ICON = {
  anvil: ["             ", "  ##########+", "#############", " ++#######++ ", "     ###+    ", "     ###+    ", "    #####+   ", "   %%%%%%%+  "],
  hammer: ["##+       +##", "###+     +###", " ##w     w## ", "    w   w    ", "     w w     ", "      w      ", "     w w     ", "    w   w    ", "   w     w   ", "  W       W  "],
  helm: ["     ###     ", "   ####g##   ", "  #####g##+  ", " ######g###+ ", " ####+++###+ ", " ###+   +##+ ", " ###+ # +##+ ", " ###  #  ##+ ", "  ##  #  #+  ", "   #     +   "],
  spool: [" WWWWWWWWWWW ", "  rrrrrrrrr  ", "  rRrrrrrRr  ", "   rrrrrrr   ", "   rRrrrRr  #", "  rrrrrrrrr# ", "  rRrrrrrR#  ", " WWWWWWWWWW  ", "         #   ", "        #    "],
  mortar: ["         w   ", "        w    ", "       w     ", "      W      ", " ##########+ ", "  ###ee###+  ", "  ########+  ", "   ######+   ", "    ####+    ", "   ######+   "],
  pot: ["   c    c    ", "    c    c   ", "   c    c    ", " %%%%%%%%%%% ", "  #########+ ", " ##########+ ", " ##########+ ", "  ########+  ", "   ++++++++  ", "  oyoyoyoyo  "],
  hide: [" w         w ", "  wRRRRRRRw  ", "  RrrrrrrrR  ", " Rrrrrrrrrr  ", "  Rrrrrrrrr  ", "  Rrrrrrrrr  ", " Rrrrrrrrrrr ", "  wRRRRRRRw  ", " w         w "],
  chisel: ["#            ", "#   WWWWW    ", "#   WWWWW    ", "#    www     ", "#    www     ", "#     ww     ", "#     ww     ", "#           ", "##########+  "],
  ingot: ["     o       ", "    oyo      ", "   oyyyo     ", "    ooo      ", "  gggggg G   ", " gggggggggG  ", "   GGGGGGG   ", "  gggggggG   ", " ggggggggggG "],
  axe: ["   ##        ", "  ####W      ", " #####W      ", " ####WW   ## ", "  ##  W  ####", "      W  ####", "      W   WW ", "      W   W  ", "      W   W  ", "      W   W  "],
  staves: ["W          W ", " W        W  ", "  W      W   ", "   W    W    ", "    W  W     ", "     WW      ", "     WW      ", "    W  W     ", "   W    W    ", "  W      W   "],
  key: ["  ggg        ", " gGGGg       ", " gG  gggggggg", " gGGGg  G G G", "  ggg   G G  ", "             "],
  scales: ["      g      ", " ggggggggggg ", " g    g    g ", " g    g    g ", "ggg   g   ggg", "GGG   g   GGG", "      g      ", "    ggggg    "],
};
const ICOL = { "#": IRON[0], "%": IRON[1], "+": IRON[3], g: GOLD[1], G: GOLD[3], w: OAK[1], W: OAK[3], r: RED[1], R: RED[3], o: 0xff8a30, y: 0xffd870, c: 0xf0e8d8, e: GREEN[1] };
// 둥근 나무 명판 (금못 테) 위에 직업 그림
export function emblem(B, L, cx, cy, kind, field = BLUE, r = 11) {
  disc(B, cx, cy, r + 2, (i, j, d) => (d > r ? T5(OAK, (i + j < 0 ? 0.5 : -0.6) + (d > r + 1.4 ? -0.4 : 0)) : T5(field, 0.2 - (i + j) / (r * 3) - d / r * 0.3)));
  for (let a = 0; a < 8; a++) { const x = Math.round(cx + Math.cos(a * 0.785) * (r + 1)), y = Math.round(cy + Math.sin(a * 0.785) * (r + 1)); B.put(x, y, GOLD[0]), B.put(x + 1, y + 1, GOLD[3]); }
  const ic = ICON[kind] ?? [], h = ic.length;
  ic.forEach((row, j) => [...row].forEach((ch, i) => { const c = ICOL[ch]; c != null && (B.put(cx - 6 + i + 1, cy - (h >> 1) + j + 1, 0x140e0a), B.put(cx - 6 + i, cy - (h >> 1) + j, c)); }));
  L.push([cx, cy, r * 0.8, 0xffd890]);
}

// ── 문 ──
// 돌 홍예 쌍문 (홍예돌 · 쇠띠 · 고리 · 문틈 불빛)
function archDoor(B, L, cx, F1, dw, dh, lit, stone = !0) {
  const sp = F1 - dh + dw, ring = stone ? 7 : 3;
  for (let y = F1 - dh - ring; y <= F1; y++) for (let x = cx - dw - ring; x <= cx + dw + ring; x++) {
    const i = x - cx, r = y >= sp ? Math.abs(i) : Math.hypot(i, y - sp);
    if (r > dw + ring) continue;
    if (r > dw + 1) {
      if (!stone) { B.put(x, y, T5(OAK, (i < 0 ? 0.3 : -0.5) + (r > dw + 2.4 ? -0.4 : 0))); continue; }
      const an = y >= sp ? null : Math.atan2(y - sp, i) * (dw / 3.2), bl = an === null ? Math.floor((y - sp) / 7) : Math.floor(an), seam = an === null ? (y - sp + 70) % 7 === 0 : Math.abs(an % 1) < 0.14;
      B.put(x, y, seam ? T5(LIME, -0.95) : T5(LIME, 0.6 - (r - dw) / 14 + (hash(bl, i > 0 ? 1 : 2) - 0.5) * 0.45 - i / 60));
      continue;
    }
    if (r > dw) { B.put(x, y, 0x140c08); continue; }
    const lf = Math.abs(i) % 5;
    let v = 0.15 + (lf === 0 ? -0.9 : lf === 1 ? 0.2 : 0) - i / 60 + tx(x, y >> 2, 0.4, 14) - (y < sp - dw * 0.4 ? 0.3 : 0);
    i === 0 && (v = -1);
    B.put(x, y, T5(OAK, v));
  }
  for (const yy of [F1 - Math.round(dh * 0.72), F1 - 8]) for (const sg of [-1, 1]) for (let k = 0; k < dw - 2; k++) { const x = cx + sg * (dw - 1 - k), y = yy + Math.sin(k * 0.6) * 0.6; B.put(x, y, IRON[0]), B.put(x, y + 1, IRON[2]), B.put(x, y + 2, IRON[4]); k === Math.round(dw * 0.6) && [[0, -2], [0, 4]].forEach(([a, b]) => B.put(x + a, y + b, IRON[1])); }
  for (const sg of [-1, 1]) for (let a = 0; a < 14; a++) B.put(cx + sg * 4 + Math.cos(a / 2.2) * 2, F1 - dh * 0.42 + Math.sin(a / 2.2) * 2.5, GOLD[a < 7 ? 0 : 2]);
  for (let y = sp - 2; y < F1; y++) B.put(cx, y, mix(lit, 0x3a1e10, Math.min(1, (F1 - y) / dh + 0.15)));
  for (let s = 0; s < 2; s++) rect(B, cx - dw - 8 + s * 4, F1 + 3 - s * 3, cx + dw + 8 - s * 4, F1 + 5 - s * 3, (x, y) => T5(LIME, y === F1 + 3 - s * 3 ? 0.85 : -0.4 + tx(x, y, 0.4, 5) - ((x + s * 7) % 19 === 0 ? 0.5 : 0)));
  L.push([cx, F1 - 10, dw * 0.7, lit]);
}
// 넓은 널 쌍문 (Z 버팀) · open이면 한 짝이 열려 안이 보인다
function barnDoor(B, L, cx, F1, hw, h, lit, open = 0, inside) {
  const x0 = cx - hw, x1 = cx + hw, y0 = F1 - h;
  for (let y = y0; y <= F1; y++) for (let x = x0; x <= x1; x++) B.put(x, y, mix(0x160c06, lit, Math.max(0, (y - y0) / h) * 0.5 + (open ? 0.15 : 0)));
  inside && inside(B, L, x0, x1, y0, F1);
  const leaf = (a, b, flip) => {
    for (let y = y0; y <= F1; y++) for (let x = a; x <= b; x++) {
      const i = x - a, wd = Math.max(1, b - a), pl = i % 5, yy = y - y0;
      let v = 0.18 + (pl === 0 ? -0.8 : pl === 1 ? 0.15 : 0) - (i / wd) * 0.3 + tx(x, y >> 2, 0.35, 7);
      (yy < 3 || yy > h - 4 || Math.abs(yy - h / 2) < 1.5) && (v = yy > h - 4 ? -0.4 : 0.42);
      const diag = flip ? ((h - yy) * wd) / h : (yy * wd) / h;
      Math.abs(i - diag) < 1.5 && yy > 3 && yy < h - 3 && Math.abs(yy - h / 2) > 1.5 && (v = 0.45);
      B.put(x, y, T5(OAK, v - (flip && open ? 0.35 : 0)));
    }
    for (const yy of [y0 + 5, F1 - 6]) for (let x = a; x <= b; x += 4) B.put(x + 1, yy, IRON[1]);
  };
  leaf(x0, cx - 1, 0);
  open ? leaf(x1 - 5, x1, 1) : (leaf(cx + 1, x1, 1), rect(B, cx, y0, cx, F1, () => 0x140c08));
  for (let y = y0 - 4; y <= F1; y++) for (const [a, b] of [[x0 - 4, x0 - 1], [x1 + 1, x1 + 4]]) for (let x = a; x <= b; x++) B.put(x, y, T5(DARK, (x === a ? 0.5 : x === b ? -0.7 : 0) + tx(x, y, 0.3, 3)));
  beam(B, x0 - 7, y0 - 6, x1 + 7, y0 - 6, 5, OAKD);
  L.push([cx + (open ? hw * 0.3 : 0), F1 - h * 0.3, h * 0.6, lit]);
}
// 작은 널문 + 쇠띠 + 작은 처마
function plankDoor(B, L, x, F1, w, h, lit) {
  for (let y = F1 - h; y <= F1; y++) for (let i = -2; i < w + 2; i++) {
    const fr = i < 0 || i >= w || y === F1 - h;
    const yy = y - (F1 - h), pl = i % 4;
    B.put(x + i, y, fr ? T5(DARK, i < 0 ? 0.4 : -0.5) : yy === 5 || yy === h - 6 ? IRON[2] : T5(OAK, 0.1 + (pl === 0 ? -0.8 : 0) - i / w * 0.4 + tx(x + i, y >> 2, 0.35, 9)));
  }
  B.put(x + w - 3, F1 - h / 2, GOLD[0]);
  for (let k = 0; k < w + 8; k++) for (let j = 0; j < 3; j++) B.put(x - 4 + k, F1 - h - 4 + j, T5(SHING, j === 0 ? 0.6 : j === 2 ? -0.9 : 0 - k / (w + 8) * 0.4));
  lit && L.push([x + w / 2, F1 - h / 2, 10, lit]);
}

// ── 벽 ──
function stoneStorey(B, x0, x1, top, g, sd, quoin = !0) {
  fieldstone(B, x0, top, x1, g, sd, () => !0, (x, y) => (y < top + 8 ? -0.55 + (y - top) * 0.05 : 0) - (x - x0) / 700);
  if (quoin) for (let y = top + 3, k = 0; y < g - 9; y += 8, k++) for (const [ex, dir] of [[x0, 1], [x1, -1]]) { const w = k % 2 ? 11 : 7; rect(B, dir > 0 ? ex - 1 : ex - w, y, dir > 0 ? ex + w : ex + 1, y + 6, (x, yy) => T5(LIME, (yy === y ? 0.85 : yy === y + 6 ? -0.9 : 0.3) - (dir < 0 ? 0.35 : 0) + tx(x, yy, 0.35, 3))); }
  rect(B, x0 - 3, g - 7, x1 + 3, g, (x, y) => T5(LIME, y === g - 7 ? 0.8 : (x + Math.floor((y - g) / 4) * 9 + 900) % 17 === 0 ? -0.9 : y === g - 4 ? -0.7 : -0.05 - (x - x0) / 500 + tx(x, y, 0.45, 4)));
}
// 다듬돌 (가지런한 줄눈)
function ashlar(B, x0, x1, top, g, sd) {
  for (let y = top; y <= g; y++) { const row = Math.floor((g - y) / 7), ry = (g - y) % 7, off = row % 2 ? 9 : 0; for (let x = x0; x <= x1; x++) { const X = x - x0 + off + 100, bi = Math.floor(X / 18); let v = 0.3 - (x - x0) / (x1 - x0) * 0.5 + (hash(bi, row, sd) - 0.5) * 0.3 + tx(x, y, 0.3, sd) + (ry === 6 ? 0.35 : 0) - (y < top + 6 ? 0.5 : 0); (ry === 0 || X % 18 === 0) && (v = -0.85); B.put(x, y, T5(LIME, v)); } }
}
function plankStorey(B, x0, x1, top, bot, pal = PAL.plank) {
  planks(B, x0, top, x1, bot, { shade: 6, pal });
  for (const x of [x0, x1 - 4]) beam(B, x, top, x, bot, 4, OAKD);
  for (let x = x0 + 4; x < x1 - 4; x += 3) B.put(x, bot - 1, T5(OAK, -0.6));
}
// 목골 2층: 회벽 + 기둥 + 무늬(가위 · 마름모 · 버팀 · 갈매기 · 가로대)
function frameStorey(B, x0, x1, top, bot, pat, sd, pal = PLASTER, wood = OAK) {
  rect(B, x0, top, x1, bot, (x, y) => TT(pal, 0.35 - ((x - x0) / (x1 - x0)) * 0.5 - (y - top < 6 ? 0.75 - (y - top) * 0.1 : 0) - (vn(x * 0.05, y * 0.12, sd) > 0.7 ? 0.22 : 0), x, y, 0.35, sd));
  const n = Math.max(2, Math.round((x1 - x0) / 32)), WD = wood.map((c) => sh(c, -0.35)), posts = [];
  for (let k = 0; k <= n; k++) posts.push(Math.round(x0 + ((x1 - x0 - 3) * k) / n));
  for (const x of posts) beam(B, x, top, x, bot, 4, WD);
  const mid = Math.round((top + bot) / 2);
  for (let k = 0; k < n; k++) {
    const a = posts[k] + 4, b = posts[k + 1] - 1, m = (a + b) / 2, p = typeof pat === "function" ? pat(k) : pat;
    if (p === "cross") beam(B, a, top + 2, b, bot - 2, 2, WD), beam(B, a, bot - 2, b, top + 2, 2, WD);
    else if (p === "diamond") beam(B, a, mid, m, top + 3, 2, WD), beam(B, m, top + 3, b, mid, 2, WD), beam(B, a, mid, m, bot - 3, 2, WD), beam(B, m, bot - 3, b, mid, 2, WD);
    else if (p === "brace") k % 2 ? beam(B, a, bot - 2, b - 2, top + 4, 3, WD) : beam(B, a + 2, top + 4, b, bot - 2, 3, WD);
    else if (p === "chev") for (let r = 0; r < 3; r++) { const yy = top + 5 + r * 8; beam(B, a, yy + 5, m, yy, 2, WD), beam(B, m, yy, b, yy + 5, 2, WD); }
    else if (p === "rail") beam(B, a - 4, mid, b + 1, mid, 3, WD);
  }
  for (const y of [top, bot - 3]) beam(B, x0 - 2, y, x1 + 2, y, 4, wood.map((c) => sh(c, -0.28)));
}
// 2층이 내민 자리: 들보 끝 · 까치발
function jetty(B, x0, x1, y) {
  for (let x = x0 + 2; x <= x1 - 6; x += 14) rect(B, x, y + 1, x + 5, y + 4, (xx, yy) => T5(OAK, yy === y + 1 ? 0.4 : yy === y + 4 ? -0.9 : -0.2 - (xx - x) * 0.1));
  for (const x of [x0 + 4, x1 - 9]) for (let j = 0; j < 12; j++) for (let i = 0; i < 5; i++) i < (12 - j) * 0.45 + 1 && B.put(x + i, y + 4 + j, T5(OAK, 0.25 - i * 0.16 - j * 0.04));
}
// 창: 위층(덧문 · 꽃상자) / 아래층(돌 창턱)
function upWin(B, L, x, y, o) {
  diaWin(B, L, x, y, 13, 15, { arch: 0, frame: OAK, col: o.lit });
  if (o.shut) for (const sx of [x - 8, x + 16]) rect(B, sx, y - 1, sx + 5, y + 16, (xx, yy) => T5(o.shut, 0.35 - (xx - sx) * 0.1 - ((yy - y) % 4 === 0 ? 0.55 : 0) - (xx === sx || xx === sx + 5 ? 0.4 : 0)));
  if (o.flowers) {
    rect(B, x - 4, y + 17, x + 17, y + 20, (xx, yy) => T5(OAK, yy === y + 17 ? 0.7 : yy === y + 20 ? -0.8 : -0.1));
    for (let k = 0; k < 34; k++) { const fx = x - 4 + hash(k, x) * 22, fy = y + 16 - hash(k, x + 1) * 5; B.put(fx, fy, hash(k, 3) > 0.55 ? o.flowers[k % o.flowers.length] : T5(GREEN, 0.3 - hash(k, 5))); }
  }
}
function lowWin(B, L, x, y, o, stone) {
  diaWin(B, L, x, y, 14, 20, { arch: o.arch ?? 1, frame: stone ? LIME : OAK, col: o.lit });
  rect(B, x - 4, y + 23, x + 17, y + 26, (xx, yy) => T5(stone ? LIME : OAK, yy === y + 23 ? 0.9 : -0.5));
  for (let k = 1; k < 3; k++) rect(B, x + k * 5 - 1, y + 3, x + k * 5 - 1, y + 20, () => 0x1e1814);
}
// 박공 (회벽 · 목골 · 박공널 톱니 · 꼭대기 엇갈린 끝 · 문장)
function gable(B, L, cx, gy0, gy1, hw1, o, sd) {
  const H = gy1 - gy0, pal = o.pal ?? PLASTER;
  for (let y = gy0 + 6; y <= gy1; y++) { const hw = ((y - gy0) / H) * hw1 - 5; for (let x = Math.round(cx - hw); x <= cx + hw; x++) B.put(x, y, o.plank ? T5(PAL.plank, 0.2 - (x - cx) / 90 + ((x - cx + 200) % 5 === 0 ? -0.8 : 0) - (hw - Math.abs(x - cx) < 5 ? 0.7 : 0) + tx(x, y >> 1, 0.3, sd)) : TT(pal, 0.3 - (x - cx) / 100 - (hw - Math.abs(x - cx) < 6 ? 0.75 : 0), x, y, 0.35, sd)); }
  if (!o.plank) {
    beam(B, cx - hw1 * 0.8, gy1 - 6, cx + hw1 * 0.8, gy1 - 6, 3, OAKD);
    beam(B, cx - 1, gy0 + 8, cx - 1, gy1 - 6, 3, OAKD);
    for (const sg of [-1, 1]) beam(B, cx + sg * 2, gy1 - 8, cx + sg * hw1 * 0.55, gy0 + H * 0.62, 2, OAKD);
  }
  for (const sg of [-1, 1]) for (let k = 0; k <= H + 4; k++) { const hw = (k / H) * hw1; for (let q = 0; q < 7; q++) B.put(cx + sg * (hw - q + 4), gy0 + k, q < 2 ? T5(o.roofPal ?? SLATE, sg < 0 ? 0.6 : -0.2) : q === 6 && k % 6 < 3 ? T5(DARK, -0.8) : T5(OAK, (sg < 0 ? 0.35 : -0.15) - q * 0.12)); k % 12 === 6 && B.put(cx + sg * (hw - 1), gy0 + k, GOLD[0]); }
  // 꼭대기: 엇갈린 박공널 끝 (용머리처럼 말린 끝)
  for (let k = 0; k < 12; k++) for (let q = 0; q < 3; q++) B.put(cx - k + q - 1, gy0 - k + 3, T5(OAK, 0.4 - q * 0.2)), B.put(cx + k - q + 1, gy0 - k + 3, T5(OAK, -0.1 - q * 0.2));
  for (const sg of [-1, 1]) for (let q = 0; q < 2; q++) B.put(cx + sg * 11 + q * sg, gy0 - 9 - q, T5(OAK, sg < 0 ? 0.4 : -0.3));
  o.emblem && emblem(B, L, cx, Math.round(gy0 + H * 0.58), o.emblem, o.field ?? BLUE, o.er ?? 10);
}
function dormer(B, L, dx, dy, lit, roofPal = SLATE) {
  rect(B, dx - 9, dy, dx + 9, dy + 16, (x, y) => TT(PLASTER, 0.2 - (x - dx) / 26, x, y, 0.35, 5));
  for (const px of [dx - 10, dx + 8]) beam(B, px, dy, px, dy + 16, 3);
  for (let j = 0; j < 13; j++) { const hw = 1 + j * 1.05; for (let x = Math.round(dx - hw); x <= dx + hw; x++) B.put(x, dy - 12 + j, hw - Math.abs(x - dx) < 2 ? T5(DARK, x < dx ? 0.4 : -0.4) : T5(roofPal, 0.2 - (x - dx) / 20 + ((x + j * 2) % 6 === 0 ? -0.5 : 0))); }
  diaWin(B, L, dx - 5, dy + 3, 10, 11, { frame: OAK, col: lit });
}
function chimneyS(B, x, top, bot, sd, cap = RED) {
  fieldstone(B, x - 8, top, x + 8, bot, sd, () => !0, (xx) => (xx - x) / 20);
  rect(B, x - 11, top - 4, x + 11, top, (xx, y) => T5(LIME, y === top - 4 ? 0.9 : y === top ? -0.8 : 0));
  rect(B, x - 6, top - 8, x + 6, top - 5, (xx) => ((xx - x + 6) % 7 < 4 ? T5(cap, 0.2 - (xx - x) / 16) : 0x1a1210));
}
// 곁채: 헛간(외쪽 지붕, 열린 앞) · 돌탑(원뿔 지붕)
function shedRoof(B, x0, x1, yIn, yOut, side, pal, sd) {
  for (let x = x0; x <= x1; x++) {
    const t = side > 0 ? (x - x0) / (x1 - x0) : (x1 - x) / (x1 - x0), top = Math.round(yIn + (yOut - yIn) * t);
    for (let j = 0; j < 9; j++) { const col = Math.floor((x + 400) / 6), row = Math.floor(j / 3); let v = 0.35 - t * 0.3 + (hash(col, row, sd) - 0.5) * 0.45 + ((x + 400 + row * 3) % 6 === 0 ? -0.55 : 0) + (j % 3 === 2 ? -0.35 : 0) + (j === 0 ? 0.45 : 0) + (j >= 8 ? -0.9 : 0) + tx(x, top + j, 0.25, sd); B.put(x, top + j, T5(pal, v)); }
  }
}
function annex(B, L, M, a, sd) {
  const { g, X0, X1 } = M, s = a.side, w = a.w;
  if (a.kind === "tower") {
    const x0 = s < 0 ? X0 - w + 6 : X1 - 6, x1 = x0 + w, cx = (x0 + x1) / 2, top = g - a.h, hw = w / 2;
    stoneStorey(B, x0, x1, top + 30, g, sd + 5);
    frameStorey(B, x0 - 3, x1 + 3, top + 2, top + 32, "cross", sd + 6, a.plaster ?? PLASTER);
    roof(B, cx, top - 42, top + 3, 1, hw + 9, sd + 7, a.roof ?? SLATE, { curve: 1.35 });
    rect(B, cx - hw - 9, top + 3, cx + hw + 9, top + 5, (x, y) => T5(DARK, y === top + 3 ? 0.2 : -0.8));
    for (let j = 0; j < 14; j++) B.put(cx, top - 42 - j, IRON[1]), B.put(cx + 1, top - 42 - j, IRON[3]);
    a.vane ? rect(B, cx - 6, top - 52, cx + 7, top - 50, (x) => T5(GOLD, 0.4 - (x - cx) / 10)) : disc(B, cx, top - 46, 2.3, (i, j) => GOLD[i + j < 0 ? 0 : 2]);
    upWin(B, L, Math.round(cx - 6), top + 8, { lit: a.lit });
    lowWin(B, L, Math.round(cx - 7), top + 46, { lit: a.lit }, !0);
    ivy(B, s < 0 ? x0 - 2 : x1 - 18, top + 30, s < 0 ? x0 + 18 : x1 + 2, g, 220, sd + 8);
    return;
  }
  const x0 = s < 0 ? X0 - w : X1 + 1, x1 = s < 0 ? X0 - 1 : X1 + w, top = g - a.h;
  if (a.open) {
    for (let y = top; y <= g; y++) for (let x = x0; x <= x1; x++) B.put(x, y, mix(0x140a06, a.lit ?? 0x804020, Math.max(0, (y - top) / a.h) * 0.6));
    a.inside && a.inside(B, L, x0, x1, top, g);
    for (const px of s < 0 ? [x0, x1 - 4] : [x0, x1 - 4]) beam(B, px, top, px, g, 5, OAKD);
    beam(B, x0, top + 1, x1, top + 1, 4, OAKD);
    for (const sg of [0, 1]) { const px = sg ? x1 - 4 : x0 + 4; for (let j = 0; j < 9; j++) B.put(px + (sg ? -j : j), top + 5 + j * 0.1 + j, T5(OAK, 0.1)); }
  } else {
    a.mat === "stone" ? stoneStorey(B, x0, x1, top, g, sd + 9, !1) : (planks(B, x0, top, x1, g - 5, { shade: 6 }), rect(B, x0 - 2, g - 5, x1 + 2, g, (x, y) => T5(PAL.stone, (y === g - 5 ? 0.6 : 0) - ((x + (y % 3) * 3) % 8 === 0 ? 0.8 : 0) + tx(x, y, 0.4, 5))));
    a.door && plankDoor(B, L, Math.round((x0 + x1) / 2 - 6), g - 5, 12, Math.min(a.h - 10, 28), a.lit);
    a.inside && a.inside(B, L, x0, x1, top, g);
  }
  shedRoof(B, s < 0 ? x0 - 8 : x0 - 4, s < 0 ? x1 + 4 : x1 + 8, top - 12, top + 2, s < 0 ? -1 : 1, a.roof ?? SHING, sd + 11);
}
// 굴 속 자리: 집 뒤로 둥근 바위 벽감 + 버팀 나무
function caveNiche(B, W, g, top, sd) {
  const cx = W / 2, rx = W / 2, ry = g - top;
  rockMass(B, 0, top, W - 1, g, (x, y) => Math.hypot((x - cx) / rx, (g - y) / ry) < 0.98 + (vn(x, y, 9, sd) - 0.5) * 0.12, sd, 16, RCK, (x, y) => { const d = Math.hypot((x - cx) / rx, (g - y) / ry); return 0.25 + (d > 0.9 ? 0.5 : 0) + (x - cx) / W * 0.4; });
  for (const px of [6, W - 12]) log(B, px + 3, g, px + 3, g - ry * 0.55, 3, sd);
}

// ══ 큰 집 짓기 ══
//   o: W H bw dx seed · f1(stone|ashlar|plank) f1h · f2(frame|plank|null) f2h pat jet · roofPal(thatch 가능) roofH ridge
//      gable{hw rise emblem field plank} · dormers[dx] · chim dx · door{kind dx w h lit open inside} · win1/win2[dx] · lit shut flowers
//      banners[[dx dy w h pal]] · annex[] · lamps[dx] · ivy[[x0 x1 n]] · cave · back/extra(B L M)
export function manor(o) {
  const W = o.W, H = o.H, sd = o.seed ?? 1;
  const p = art(W, H, (B, L) => {
    const g = H - 1, cx = Math.round(W / 2 + (o.dx ?? 0)), X0 = Math.round(cx - o.bw / 2), X1 = Math.round(cx + o.bw / 2);
    const f1h = o.f1h ?? 44, f2h = o.f2 ? o.f2h ?? 34 : 0, jet = o.f2 ? o.jet ?? 6 : 0, F2 = g - f1h, TOP = F2 - f2h, ux0 = X0 - jet, ux1 = X1 + jet;
    const roofH = o.roofH ?? 46, RT = TOP - roofH, lit = o.lit ?? 0xffb050, rp = o.roofPal ?? SLATE;
    const M = { g, cx, X0, X1, F2, TOP, ux0, ux1, RT, W, H };
    o.cave && caveNiche(B, W, g, Math.max(2, RT - 34), sd + 30);
    o.back && o.back(B, L, M);
    for (const a of o.annex ?? []) a.kind !== "tower" && annex(B, L, M, a, sd);
    // 1층
    o.f1 === "plank" ? (plankStorey(B, X0, X1, F2, g - 6), rect(B, X0 - 3, g - 6, X1 + 3, g, (x, y) => T5(PAL.stone, (y === g - 6 ? 0.7 : 0.1) - ((x + (y % 3) * 4) % 9 === 0 || (g - y) % 3 === 0 ? 0.85 : 0) - (x - X0) / 400 + tx(x, y, 0.4, 5)))) : o.f1 === "ashlar" ? ashlar(B, X0, X1, F2, g, sd) : stoneStorey(B, X0, X1, F2, g, sd);
    // 2층
    if (o.f2 === "frame") frameStorey(B, ux0, ux1, TOP, F2 + 2, o.pat ?? "cross", sd, o.plaster ?? PLASTER);
    else if (o.f2 === "plank") plankStorey(B, ux0, ux1, TOP, F2 + 2, o.plankPal);
    else if (o.f2 === "stone") ashlar(B, ux0, ux1, TOP, F2 + 2, sd + 3);
    o.f2 && jet && jetty(B, ux0, ux1, F2 + 1);
    // 지붕
    const hw1 = (ux1 - ux0) / 2 + 12, hw0 = o.ridge ?? hw1 * 0.55;
    if (rp === "thatch") thatch(B, cx, hw1 * 2, RT, TOP + 3, { seed: sd, ridge: hw0 / hw1 });
    else {
      roof(B, cx, RT, TOP + 2, hw0, hw1, sd, rp);
      rect(B, cx - hw0 - 2, RT - 4, cx + hw0 + 2, RT, (x, y) => T5(rp, y === RT - 4 ? 0.9 : ((x >> 2) % 3 === 0 ? -0.5 : 0.1) - (y === RT ? 0.5 : 0)));
      for (const ex of [-hw0 - 1, hw0]) for (let j = 0; j < 10; j++) for (let i = -2; i <= 2; i++) Math.abs(i) <= 2 - j * 0.18 && B.put(cx + ex + i, RT - 4 - j, T5(OAK, 0.3 - i * 0.2));
    }
    rect(B, cx - hw1 - 2, TOP + 3, cx + hw1 + 2, TOP + 6, (x, y) => T5(DARK, y === TOP + 3 ? 0.3 : y === TOP + 6 ? -0.9 : -0.3));
    for (let x = Math.round(cx - hw1); x < cx + hw1; x += 11) rect(B, x, TOP + 6, x + 3, TOP + 8, (xx, y) => T5(OAK, y === TOP + 6 ? -0.1 : -0.6));
    for (const dx of o.dormers ?? []) dormer(B, L, cx + dx, RT + Math.round(roofH * 0.42), lit, rp === "thatch" ? SHING : rp);
    o.chim != null && chimneyS(B, cx + o.chim, RT - 22, RT + 22, sd + 4, o.chimCap);
    o.gable && gable(B, L, cx + (o.gable.dx ?? 0), RT - (o.gable.rise ?? 16), TOP + 4, o.gable.hw ?? 44, { ...o.gable, roofPal: rp === "thatch" ? SHING : rp }, sd);
    // 창
    for (const dx of o.win2 ?? []) upWin(B, L, cx + dx - 6, TOP + 7, { lit, shut: o.shut, flowers: o.flowers });
    for (const dx of o.win1 ?? []) lowWin(B, L, cx + dx - 7, F2 + 10, { lit, arch: o.f1 === "plank" ? 0 : 1 }, o.f1 !== "plank");
    // 문
    const d = o.door ?? { kind: "arch" };
    const dcx = cx + (d.dx ?? 0);
    d.kind === "barn" ? barnDoor(B, L, dcx, g - 3, d.w ?? 18, d.h ?? f1h - 10, d.lit ?? lit, d.open, d.inside) : d.kind === "plank" ? plankDoor(B, L, dcx - 7, g - 4, 14, d.h ?? f1h - 12, d.lit ?? lit) : archDoor(B, L, dcx, g - 4, d.w ?? 13, d.h ?? f1h - 8, d.lit ?? lit, o.f1 !== "plank");
    for (const [dx, dy, w, h, pal] of o.banners ?? []) bannerV(B, cx + dx, F2 + (dy ?? 6), w, h, pal, dx * 0.3);
    for (const dx of o.lamps ?? []) { const x = cx + dx, s = Math.sign(dx || 1); for (let i = 0; i < 7; i++) B.put(x + i * s, F2 + 8, IRON[2]), B.put(x + i * s, F2 + 9 - Math.max(0, 3 - i), IRON[3]); lanternB(B, L, x + 6 * s, F2 + 10); }
    for (const [a, b, n] of o.ivy ?? []) ivy(B, cx + a, TOP, cx + b, g, n, sd + a);
    for (const a of o.annex ?? []) a.kind === "tower" && annex(B, L, M, a, sd);
    o.extra && o.extra(B, L, M);
    M.chim = o.chim != null ? [cx + o.chim, RT - 30] : null;
    p0 = M;
  });
  p.chim = p0?.chim;
  return p;
}
let p0 = null;

// ══ 마당 소품 ══
export function sack(B, x, g, s = 1) { const w = 6 * s, h = 12 * s; for (let j = 0; j < h; j++) { const hw = w * (j < 3 ? 0.55 + j * 0.15 : 1 - Math.max(0, j - h + 3) * 0.1) + Math.sin(j) * 0.3; for (let i = -Math.ceil(hw); i <= hw; i++) B.put(x + i, g - h + j, T5(BURLAP, 0.4 - i / hw * 0.5 - (j < 3 ? 0.3 : 0) + ((i + j * 2) % 4 === 0 ? -0.15 : 0))); } for (let i = -2; i <= 2; i++) B.put(x + i, g - h + 2, T5(BURLAP, -0.8)); }
export function woodpile(B, x, g, w = 30, h = 20, sd = 1) {
  rect(B, x, g - h, x + w, g, (xx, y) => T5(PAL.bark, -0.85 + tx(xx, y, 0.2, 2)));
  for (let j = 0; j < 2; j++) rect(B, x - 2, g - h - 2 - j, x + w + 2, g - h - 2 - j, (xx) => T5(SHING, j ? 0.5 : -0.6));
  for (let r = 0, y = g - 3; y > g - h; r++, y -= 6) for (let k = 0, xx = x + 3 + (r % 2) * 3; xx < x + w - 2; k++, xx += 6) disc(B, xx, y, 2.8, (i, j, d) => (d > 2.2 ? T5(PAL.bark, -0.6) : d < 0.8 ? T5(OAK, -0.3) : T5([0xe8c898, 0xd0aa70, 0xb08a50, 0x8a6a3a, 0x5a4424], 0.4 - (i + j) / 5 + (hash(k, r, sd) - 0.5) * 0.3)));
  for (const px of [x - 2, x + w]) rect(B, px, g - h - 2, px + 2, g, (xx) => T5(OAK, xx === px ? 0.3 : -0.5));
}
export function hideFrame(B, x, g, w = 22, h = 28, pal = HIDE) {
  for (const px of [x, x + w]) log(B, px, g, px, g - h - 4, 1.4, 3);
  log(B, x - 2, g - h, x + w + 2, g - h, 1.3, 4), log(B, x - 1, g - 6, x + w + 1, g - 6, 1.2, 5);
  for (let j = 0; j < h - 9; j++) { const y = g - h + 3 + j, t = j / (h - 9), hw = (w / 2 - 3) * (0.8 + Math.sin(t * Math.PI) * 0.25) + Math.sin(j * 0.9) * 0.6; for (let i = -Math.floor(hw); i <= hw; i++) B.put(x + w / 2 + i, y, T5(pal, 0.35 - i / hw * 0.4 - t * 0.2 + (hash(i >> 1, j >> 1, 3) - 0.5) * 0.25 + (Math.abs(i) > hw - 1 ? -0.5 : 0))); }
  for (let j = 0; j < h - 9; j += 3) B.put(x + 1, g - h + 3 + j, T5(BURLAP, 0)), B.put(x + w - 1, g - h + 3 + j, T5(BURLAP, -0.3));
}
export function stoneBlocks(B, x, g) { for (const [dx, dy, w, h, sd] of [[0, 0, 16, 10, 1], [15, 0, 13, 9, 2], [4, 10, 14, 9, 3], [19, 9, 10, 8, 4], [9, 19, 10, 7, 5]]) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) B.put(x + dx + i, g - dy - j, i === w - 1 || j === 0 ? T5(LIME, -0.9) : j === h - 1 ? T5(LIME, 0.85) : i > w - 4 ? T5(LIME, -0.4) : T5(LIME, 0.3 - i / w * 0.3 + ((i * 3 + j * 7 + sd) % 11 === 0 ? -0.5 : 0) + tx(x + dx + i, j, 0.3, sd))); }
export function grindstone(B, x, g) {
  for (const px of [x - 9, x + 9]) log(B, px, g, px, g - 18, 1.3, 2);
  disc(B, x, g - 14, 9, (i, j, d) => (d > 8 ? T5(LIME, -0.8) : d < 1.5 ? IRON[2] : T5(LIME, 0.4 - (i + j) / 14 + ((Math.atan2(j, i) * 5 | 0) % 2 ? -0.1 : 0))));
  rect(B, x + 9, g - 15, x + 15, g - 14, () => IRON[2]), rect(B, x + 15, g - 15, x + 16, g - 9, () => OAK[2]);
  rect(B, x - 12, g - 2, x + 12, g, (xx) => T5(OAK, 0.2 - (xx - x) / 20));
}
export function anvilP(B, x, g) {
  for (let j = 0; j < 10; j++) for (let i = -6; i <= 6; i++) B.put(x + i, g - j, T5(PAL.bark, 0.3 - i / 8 + (j === 9 ? 0.4 : 0) + tx(x + i, j, 0.3, 4)));
  const shape = ["  %%%%%%%%%%%%#", "###############", " ++##########+ ", "     ####+     ", "     ####+     ", "    ######+    "];
  shape.forEach((r, j) => [...r].forEach((c, i) => c !== " " && B.put(x - 7 + i, g - 16 + j, c === "#" ? (j === 1 ? IRON[0] : IRON[1]) : c === "%" ? 0xc8c4bc : IRON[3])));
}
export function rackW(B, x, g) {
  for (const px of [x, x + 30]) rect(B, px, g - 30, px + 2, g, (xx) => T5(OAK, xx === px ? 0.4 : -0.4));
  rect(B, x - 2, g - 28, x + 32, g - 26, (xx, y) => T5(OAK, y === g - 28 ? 0.6 : -0.5)), rect(B, x - 2, g - 8, x + 32, g - 7, () => T5(OAK, -0.3));
  for (let k = 0; k < 4; k++) { const sx = x + 5 + k * 7; rect(B, sx, g - 44 + (k % 2) * 6, sx, g - 2, () => T5(OAK, 0.1)); k % 2 ? rect(B, sx - 1, g - 40, sx + 4, g - 34, (xx, y) => (xx > sx + 2 ? IRON[3] : IRON[0])) : disc(B, sx, g - 46, 2, (i, j) => (i + j < 0 ? 0xe8e4dc : IRON[2])); }
}
export function armorP(B, x, g, helm = IRON) {
  rect(B, x - 1, g - 34, x + 1, g, () => OAK[3]), rect(B, x - 6, g - 1, x + 6, g, () => OAK[2]);
  for (let j = 0; j < 20; j++) { const hw = 7 - Math.max(0, j - 13) * 0.4 - (j < 3 ? 2 - j : 0); for (let i = -Math.round(hw); i <= hw; i++) B.put(x + i, g - 30 + j, ((i + j) % 2 ? T5(helm, 0.4 - i / 7 * 0.6) : T5(helm, 0.1 - i / 7 * 0.6)) - 0); }
  rect(B, x - 7, g - 16, x + 7, g - 15, () => T5(HIDE, -0.3)), B.put(x, g - 16, GOLD[1]);
  disc(B, x, g - 35, 4.3, (i, j) => (j > 1 && Math.abs(i) < 3 && j < 3 ? 0x141010 : T5(helm, 0.5 - (i + j) / 5)));
  rect(B, x, g - 39, x, g - 36, () => GOLD[1]);
}
export function dummyP(B, x, g) {
  rect(B, x - 1, g - 36, x + 1, g, () => DARK[2]), rect(B, x - 12, g - 27, x + 12, g - 25, (xx, y) => T5(OAK, y === g - 27 ? 0.4 : -0.5));
  for (let j = 0; j < 18; j++) for (let i = -6; i <= 6; i++) Math.abs(i) <= 6 - Math.abs(j - 9) * 0.22 && B.put(x + i, g - 30 + j, T5(PAL.thatch, 0.4 - i * 0.12 + (hash(i, j, 4) - 0.5) * 0.8 - (j === 5 || j === 13 ? 0.9 : 0)));
  disc(B, x, g - 36, 5, (i, j) => T5(BURLAP, 0.3 - (i + j) / 10 + ((i + j * 2) % 5 === 0 ? -0.3 : 0)));
  rect(B, x - 4, g - 22, x + 4, g - 20, () => RED[2]);
}
export function cauldronP(B, L, x, g, liq) {
  for (let j = 0; j < 6; j++) for (let i = -9; i <= 9; i++) (i * 5 + j * 3) % 7 < 3 && B.put(x + i, g - j, j > 3 ? 0x5a5650 : i % 3 ? 0xffc040 : 0xff6a20);
  for (let j = 0; j < 15; j++) { const r = 12 - Math.max(0, j - 9) * 1.3; for (let i = -Math.round(r); i <= r; i++) B.put(x + i, g - 5 - j, j === 14 ? IRON[2] : T5(IRON.map((c) => sh(c, -0.35)), 0.3 - i / r * 0.7 - j * 0.02)); }
  for (let i = -11; i <= 11; i++) B.put(x + i, g - 20, IRON[1]), B.put(x + i, g - 19, sh(liq, 0.25)), B.put(x + i, g - 18, liq);
  for (let k = 0; k < 5; k++) disc(B, x - 6 + k * 3, g - 19 - (k % 2), 1, () => sh(liq, 0.45));
  L.push([x, g - 18, 14, liq]);
}
export function clothRack(B, x, g, cols) {
  for (const px of [x, x + 8 + cols.length * 9]) log(B, px, g, px, g - 40, 1.3, 6);
  const x1 = x + 8 + cols.length * 9;
  log(B, x - 2, g - 38, x1 + 2, g - 38, 1.1, 7);
  cols.forEach((c, k) => { const bx = x + 5 + k * 9, h = 20 + (k % 2) * 6; for (let j = 0; j < h; j++) for (let i = 0; i < 7; i++) B.put(bx + i + Math.round(Math.sin(j * 0.15 + k) * 0.8), g - 36 + j, T5(c, 0.3 - i * 0.1 + Math.sin(i * 0.9 + k) * 0.3 - (j < 2 ? 0.5 : 0))); });
}
export function herbRack(B, x, y, w) {
  rope(B, x, y, x + w, y, 2, 0x5a4830);
  for (let k = 0; k * 8 < w - 4; k++) { const bx = x + 4 + k * 8, c = [GREEN, [0xb0a0c8, 0x8a78a8, 0x6a5888, 0x4a3c66, 0x2c2440], GREEN, [0xd0b060, 0xb09040, 0x8a6e2e, 0x5e4a1e, 0x3a2e12]][k % 4]; for (let j = 1; j < 11; j++) for (let i = -2; i <= 2; i++) Math.abs(i) <= (j < 3 ? 0 : j < 6 ? 1 : 2) && B.put(bx + i, y + 1 + j + Math.round(2 * (1 - ((k * 8 + 4) / w - 0.5) ** 2 * 4) * 0), T5(c, 0.4 - i * 0.25 - j * 0.04 + ((i + j) % 3 === 0 ? -0.3 : 0))); }
}
export function hearthOpen(B, L, x, g, pot = 0xb88a4a) {
  fieldstone(B, x - 16, g - 12, x + 16, g, 31, (xx, y) => Math.abs(xx - x) > 9 || y > g - 3);
  for (const px of [x - 13, x + 13]) log(B, px, g - 10, px, g - 38, 1.3, 8);
  log(B, x - 15, g - 37, x + 15, g - 37, 1.1, 9), rect(B, x, g - 36, x, g - 26, () => IRON[2]);
  fire(B, L, x, g - 3, 1);
  for (let j = 0; j < 9; j++) { const r = 7 - Math.max(0, j - 6); for (let i = -r; i <= r; i++) B.put(x + i, g - 17 - j, j === 8 ? sh(pot, 0.2) : T5(IRON.map((c) => sh(c, -0.4)), 0.3 - i / r * 0.6)); }
}
export function bellows(B, x, g) { for (let j = 0; j < 10; j++) { const hw = 3 + j * 0.9; for (let i = -Math.round(hw); i <= hw; i++) B.put(x + i, g - 4 - j, j % 3 === 0 ? T5(HIDE, -0.6) : T5(HIDE, 0.3 - i / hw * 0.5)); } rect(B, x - 1, g - 4, x + 1, g, () => OAK[3]); rect(B, x + 10, g - 10, x + 18, g - 9, () => IRON[2]); }
export function logsLying(B, x, g, n = 4, len = 46) { for (let k = 0; k < n; k++) { const y = g - 3 - (k < 3 ? 0 : 6) , ox = x + (k < 3 ? k * 7 : 4 + (k - 3) * 7); log(B, ox, y, ox + len, y, 3, k + 2); disc(B, ox + len, y, 3, (i, j, d) => (d > 2.4 ? T5(PAL.bark, -0.6) : T5([0xe8c898, 0xd0aa70, 0xb08a50, 0x8a6a3a, 0x5a4424], 0.3 - (i + j) / 4))); } }
export function blockCrane(B, x, g) {
  log(B, x, g, x + 14, g - 64, 2, 11), log(B, x + 30, g, x + 16, g - 64, 2, 12), log(B, x + 15, g - 62, x + 46, g - 54, 1.6, 13);
  rope(B, x + 44, g - 54, x + 44, g - 22, 0, 0x6a5232);
  for (let j = 0; j < 10; j++) for (let i = 0; i < 14; i++) B.put(x + 37 + i, g - 21 + j, i === 13 || j === 0 ? T5(LIME, -0.8) : T5(LIME, 0.4 - i / 14 * 0.4));
  disc(B, x + 15, g - 62, 3, (i, j, d) => (d > 2 ? IRON[3] : IRON[1]));
}
export function smeltMouth(B, L, x0, x1, top, g) {
  const cx = (x0 + x1) / 2;
  fieldstone(B, cx - 18, top + 6, cx + 18, g, 41, (x, y) => !(Math.hypot(x - cx, (y - g + 10) * 1.2) < 9 || (y > g - 10 && Math.abs(x - cx) < 9)));
  for (let y = g - 18; y <= g; y++) for (let x = cx - 9; x <= cx + 9; x++) (Math.hypot(x - cx, (y - g + 10) * 1.2) < 9 || (y > g - 10 && Math.abs(x - cx) < 9)) && B.put(x, y, mix(0xffe080, 0xc03a10, Math.min(1, Math.hypot(x - cx, y - g + 4) / 10)));
  L.push([cx, g - 8, 34, 0xff6a20]);
  for (let k = 0; k < 3; k++) rect(B, x0 + 4 + k * 5, g - 5 - k, x0 + 9 + k * 5, g - 2 - k, () => T5(GOLD, 0.3 - k * 0.2));
}
export function forgeHearth(B, L, x0, x1, top, g) {
  const cx = Math.round((x0 + x1) / 2);
  fieldstone(B, cx - 16, g - 16, cx + 16, g, 51);
  for (let i = -12; i <= 12; i++) for (let j = 0; j < 4; j++) B.put(cx + i, g - 17 - j, (i * 3 + j * 5) % 7 < 3 ? 0xffd060 : 0xff6a20);
  for (let j = 0; j < 30; j++) { const hw = 6 + j * 0.45; for (let i = -Math.round(hw); i <= hw; i++) B.put(cx + i, g - 50 + j, T5(IRON.map((c) => sh(c, -0.45)), 0.3 - i / hw * 0.6)); }
  rect(B, cx - 3, top + 2, cx + 3, g - 50, (x) => T5(IRON, -0.3 - (x - cx) * 0.1));
  L.push([cx, g - 20, 36, 0xff7a20]);
}

// ══ 시설 12채 ══
const FLW = [0xe85a4a, 0xf0e4c0, 0xf0b040, 0xd86a9a];
// ─ 마을 광장 ─
// 창고: 다듬돌 1층 + 짙은 널 다락 · 박공에서 내민 도르래 들보와 매달린 짐 · 큰 헛간 쌍문 · 오른쪽 통 헛간
export const storeHall = () => manor({
  W: 236, H: 196, bw: 132, dx: -12, seed: 41, f1: "ashlar", f1h: 46, f2: "plank", f2h: 30, plankPal: [0x9a7450, 0x785634, 0x5a3e24, 0x402a18, 0x281a10], jet: 4, roofPal: SLATE, roofH: 44,
  gable: { hw: 36, rise: 18, emblem: "key", field: [0x5a6a7a, 0x46566a, 0x34445a, 0x243446, 0x162230], plank: !0 }, dormers: [-48], chim: 44,
  door: { kind: "barn", w: 20, h: 36, lit: 0xffa040, open: 1, inside: (B, L, x0, x1, y0, g) => { crateB(B, x0 + 10, g, 10), crateB(B, x0 + 11, g - 10, 8), sack(B, x0 + 30, g), barrelB(B, x0 + 36, g); } },
  win1: [-50, 48], win2: [-42, 42], lit: 0xffc060, shut: [0x6a8a5a, 0x4e6e44, 0x3a5232, 0x283a22, 0x182414],
  annex: [{ side: 1, w: 46, h: 36, mat: "plank", door: 1, lit: 0xffb050, roof: SHING }], lamps: [-70], ivy: [[-72, -50, 160]],
  extra: (B, L, M) => {
    barrelB(B, M.X0 - 16, M.g), barrelB(B, M.X0 - 30, M.g), sack(B, M.X0 - 6, M.g, 0.9), crateB(B, M.X1 + 50, M.g, 12), crateB(B, M.X1 + 52, M.g - 12, 9);
  },
});
// 판매소: 다듬돌 1층에 차양 노점 · 붉은 기와 2층 목골(마름모) · 저울 문장 · 굴뚝 · 왼쪽 열린 노점 헛간
export const marketHall = () => manor({
  W: 240, H: 204, bw: 128, dx: 16, seed: 42, f1: "stone", f1h: 46, f2: "frame", f2h: 36, pat: "diamond", jet: 7, roofPal: TILE, roofH: 46,
  gable: { hw: 40, rise: 18, emblem: "scales", field: RED }, dormers: [44], chim: -44, chimCap: LIME,
  door: { kind: "arch", w: 12 , dx: 22, lit: 0xffb050 }, win1: [-34], win2: [-36, 0, 36], lit: 0xffc860, shut: [0x5a7aa0, 0x44608a, 0x324a6c, 0x22344e, 0x141e30], flowers: FLW,
  banners: [[48, 8, 10, 30, RED]],
  annex: [{ side: -1, w: 50, h: 38, open: 1, lit: 0xffa040, roof: TILE, inside: (B, L, x0, x1, t, g) => { rect(B, x0 + 2, g - 14, x1 - 2, g - 10, (x, y) => T5(OAK, y === g - 14 ? 0.7 : -0.4)); for (let k = 0; k < 6; k++) disc(B, x0 + 8 + k * 7, g - 17, 2.6, (i, j) => T5([RED, GREEN, GOLD, HIDE][k % 4], 0.4 - (i + j) / 4)); sack(B, x0 + 10, g, 0.8), barrelB(B, x1 - 10, g); for (let k = 0; k < 4; k++) rect(B, x0 + 6 + k * 10, t + 10, x0 + 7 + k * 10, t + 18, () => 0x8a7a62), disc(B, x0 + 6 + k * 10, t + 20, 2, (i, j) => T5([HIDE, GOLD, GREEN, RED][k], 0.2 - (i + j) / 4)); } }],
  lamps: [62], ivy: [[54, 66, 140]],
  extra: (B, L, M) => {
    // 줄무늬 차양 (노점 위)
    const x0 = M.X0 - 54, x1 = M.X0 + 4, y = M.g - 44;
    for (let j = 0; j < 10; j++) for (let x = x0 - j * 0.3; x <= x1; x++) B.put(x, y + j, (Math.floor((x - x0) / 6) % 2 ? T5(RED, 0.3 - j * 0.06) : T5(PLASTER, 0.3 - j * 0.06)) - 0);
    for (let x = x0; x <= x1; x += 6) for (let j = 0; j < 3; j++) Math.abs(j) < 3 - ((x - x0) % 6) / 2 && B.put(x + 1, y + 10 + j, Math.floor((x - x0) / 6) % 2 ? RED[2] : PLASTER[2]);
    crateB(B, M.X1 + 8, M.g, 11), sack(B, M.X1 + 28, M.g);
  },
});
// ─ 하늘 정원 (흰 회벽 · 푸른 기와 · 바람개비) ─
// 무술 도장: 높은 널 1층 + 이중 처마 큰 지붕(용머리 박공) · 엇갈린 봉 문장 · 왼쪽 종루 · 마당 짚 인형 · 무기 걸이
export const dojoHall = () => manor({
  W: 260, H: 206, bw: 140, dx: 10, seed: 43, f1: "plank", f1h: 54, f2: null, roofPal: SHING, roofH: 56,
  gable: { hw: 52, rise: 20, emblem: "staves", field: RED, er: 11 }, chim: null,
  door: { kind: "barn", w: 22, h: 40, lit: 0xffb050, open: 1, inside: (B, L, x0, x1, y0, g) => { for (let k = 0; k < 3; k++) rect(B, x0 + 8 + k * 12, y0 + 8, x0 + 9 + k * 12, g - 4, () => T5(OAK, -0.2)); rect(B, x0 + 2, g - 3, x1 - 2, g, () => T5(PAL.thatch, -0.2)); } },
  win1: [-60, 60], lit: 0xffc060, banners: [[-44, 4, 11, 34, RED], [33, 4, 11, 34, RED]],
  annex: [{ kind: "tower", side: -1, w: 34, h: 140, roof: SHING, lit: 0xffc060, vane: 1 }], lamps: [-74, 74],
  extra: (B, L, M) => { dummyP(B, M.X1 + 14, M.g), dummyP(B, M.X1 + 33, M.g); },
});
// 제재소: 널 1·2층 · 도끼 문장 · 오른쪽 열린 톱 헛간(통나무) · 장작더미
export const sawMill = () => manor({
  W: 244, H: 210, bw: 112, dx: -24, seed: 44, f1: "stone", f1h: 40, f2: "plank", f2h: 34, jet: 5, roofPal: SHING, roofH: 44,
  gable: { hw: 34, rise: 18, emblem: "axe", field: GREEN, plank: !0 }, chim: -30,
  door: { kind: "plank", lit: 0xffb050 }, win1: [-34, 34], win2: [-30, 30], lit: 0xffc060, shut: [0x9a6a40, 0x7a5030, 0x5a3a22, 0x3e2816, 0x26180c],
  annex: [{ side: 1, w: 62, h: 40, open: 1, lit: 0xd08a40, roof: SHING, inside: (B, L, x0, x1, t, g) => { logsLying(B, x0 + 6, g, 3, 40); for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const d = Math.hypot(i, j); d < 7.5 && B.put(x0 + 30 + i, g - 18 + j, d > 6 ? IRON[3] : (Math.atan2(j, i) * 8 | 0) % 2 ? IRON[0] : IRON[1]); } } }],
  extra: (B, L, M) => {
    woodpile(B, M.X0 - 40, M.g, 34, 22, 2);
  },
});
// 베틀집: 막돌 1층 + 목골(버팀) 2층 · 푸른 기와 · 지붕창 둘 · 실패 문장 · 발코니에 널어 둔 물들인 천
export const weaveHouse = () => manor({
  W: 222, H: 206, bw: 120, dx: 8, seed: 45, f1: "stone", f1h: 44, f2: "frame", f2h: 36, pat: "brace", jet: 8, roofPal: TEAL, roofH: 46,
  gable: { hw: 34, rise: 16, emblem: "spool", field: BLUE }, dormers: [-44, 44], chim: 30, chimCap: LIME,
  door: { kind: "arch", w: 11, dx: -24, lit: 0xffb050 }, win1: [22], win2: [-34, 34], lit: 0xffc860, shut: [0xb05a4a, 0x8a4236, 0x6a3028, 0x4a201a, 0x2c120e], flowers: FLW,
  lamps: [-66], ivy: [[54, 66, 120]],
  extra: (B, L, M) => {
    // 2층 난간 천 (빨강 · 쪽빛 · 황금 · 풀빛)
    const cols = [RED, BLUE, GOLD, GREEN];
    cols.forEach((c, k) => { const bx = M.ux0 + 6 + k * 30 + (k > 1 ? 10 : 0); for (let j = 0; j < 16 + (k % 2) * 5; j++) for (let i = 0; i < 9; i++) B.put(bx + i, M.F2 + 4 + j, T5(c, 0.3 - i * 0.07 + Math.sin(i + k) * 0.25 - (j < 2 ? 0.5 : 0))); });
    clothRack(B, M.X1 + 16, M.g, [RED, GOLD]);
  },
});
// 약방: 막돌 1층 + 목골(가위) 2층 · 푸른 기와 · 초록 불빛 창 · 오른쪽 약초 말리는 탑 · 처마에 약초 다발 · 마당 가마솥
export const apothHouse = () => manor({
  W: 238, H: 214, bw: 116, dx: -18, seed: 46, f1: "stone", f1h: 44, f2: "frame", f2h: 34, pat: "cross", jet: 6, roofPal: TEAL, roofH: 44,
  gable: { hw: 34, rise: 16, emblem: "mortar", field: GREEN }, chim: -34, chimCap: LIME,
  door: { kind: "arch", w: 11, lit: 0x9ae070 }, win1: [-36, 36], win2: [-30, 30], lit: 0xb8f090, shut: [0x6a5a8a, 0x544470, 0x3e3256, 0x2a223c, 0x181424],
  annex: [{ kind: "tower", side: 1, w: 34, h: 150, roof: TEAL, lit: 0xb8f090 }],
  extra: (B, L, M) => { herbRack(B, M.ux0 + 4, M.F2 + 6, M.ux1 - M.ux0 - 8); cauldronP(B, L, M.X0 - 26, M.g, 0x6ac050); sack(B, M.X0 - 6, M.g, 0.8); },
});
// 부엌: 긴 막돌 단층 + 큰 굴뚝 둘 · 붉은 기와 · 솥 문장 · 왼쪽 열린 화덕 헛간 · 장작 · 자루
export const kitchenHall = () => manor({
  W: 236, H: 178, bw: 140, dx: 14, seed: 47, f1: "stone", f1h: 50, f2: null, roofPal: TILE, roofH: 50,
  gable: { hw: 36, rise: 16, emblem: "pot", field: [0xd0a060, 0xae8040, 0x8a6030, 0x5e401e, 0x3a2812] }, chim: 46,
  door: { kind: "arch", w: 12, dx: -28, lit: 0xffa040 }, win1: [10, 44], lit: 0xffb050,
  annex: [{ side: -1, w: 46, h: 40, open: 1, lit: 0xff8a30, roof: TILE, inside: (B, L, x0, x1, t, g) => hearthOpen(B, L, Math.round((x0 + x1) / 2), g) }],
  lamps: [70], extra: (B, L, M) => { woodpile(B, M.X1 + 6, M.g, 22, 18, 4); chimneyS(B, M.cx - 30, M.RT - 14, M.RT + 26, 61, RED); },
});
// ─ 지하 공방 (굴 벽감 속 · 그을린 회벽 · 짙은 돌기와) ─
// 무두질터: 널 1층 + 그을린 목골(갈매기) · 널지붕 · 가죽 문장 · 마당 가죽 틀 둘 · 통
export const tanHouse = () => manor({
  W: 236, H: 208, bw: 112, dx: 18, seed: 48, cave: 1, f1: "plank", f1h: 42, f2: "frame", f2h: 32, pat: "chev", plaster: SOOT, jet: 5, roofPal: SHING, roofH: 42,
  gable: { hw: 32, rise: 14, emblem: "hide", field: [0x6a5a48, 0x54463a, 0x40342a, 0x2c241e, 0x1a1410] }, chim: 30,
  door: { kind: "plank", dx: -20, lit: 0xffa040 }, win1: [24], win2: [-26, 26], lit: 0xffb050,
  lamps: [-62, 62],
  extra: (B, L, M) => { hideFrame(B, M.X0 - 50, M.g), hideFrame(B, M.X0 - 26, M.g, 20, 24, [0xb89070, 0x987050, 0x765236, 0x543822, 0x342214]); barrelB(B, M.X1 + 12, M.g); for (let i = 0; i < 20; i++) for (let j = 0; j < 12; j++) B.put(M.X1 + 22 + i, M.g - j, j === 11 || i === 0 || i === 19 ? OAK[3] : j === 3 || j === 8 ? IRON[2] : T5(OAK, 0.2 - i / 30)); for (let i = 1; i < 19; i++) B.put(M.X1 + 22 + i, M.g - 11, 0x6a4a2a); },
});
// 석공장: 다듬돌 1·2층 · 돌기와 · 끌 문장 · 아치창 · 마당 돌덩이 기중기 · 숫돌
export const masonHall = () => manor({
  W: 240, H: 210, bw: 116, dx: -14, seed: 49, cave: 1, f1: "ashlar", f1h: 44, f2: "stone", f2h: 32, jet: 3, roofPal: SLATE, roofH: 42,
  gable: { hw: 34, rise: 14, emblem: "chisel", field: [0x8a8478, 0x6e6a60, 0x56524a, 0x3e3a34, 0x26241f] }, chim: null,
  door: { kind: "arch", w: 12, lit: 0xffb050 }, win1: [-36, 36], win2: [-30, 30], lit: 0xffc060,
  lamps: [-64],
  extra: (B, L, M) => { blockCrane(B, M.X1 + 8, M.g); stoneBlocks(B, M.X0 - 40, M.g);  },
});
// 제련소: 막돌 단층 + 큰 굴뚝 · 짙은 돌기와 · 주괴 문장 · 오른쪽 열린 용광로 헛간(벌건 아가리) · 광석 자루
export const smeltHall = () => manor({
  W: 240, H: 214, bw: 116, dx: -24, seed: 50, cave: 1, f1: "stone", f1h: 50, f2: null, roofPal: SLATE, roofH: 46,
  gable: { hw: 34, rise: 16, emblem: "ingot", field: [0x6a3a2a, 0x54301e, 0x402416, 0x2c1a10, 0x1a0e08] }, chim: -36, chimCap: IRON,
  door: { kind: "barn", w: 16, h: 36, dx: 8, lit: 0xff7020, open: 0 }, win1: [-36], lit: 0xff9a40,
  annex: [{ side: 1, w: 60, h: 44, open: 1, lit: 0xff6a20, roof: SLATE, inside: smeltMouth }], lamps: [-60],
  extra: (B, L, M) => { sack(B, M.X0 - 12, M.g), sack(B, M.X0 - 22, M.g, 0.9); for (let k = 0; k < 7; k++) disc(B, M.X0 - 34 + (k % 4) * 5, M.g - 3 - (k >> 2) * 5, 2.6, (i, j) => (k % 3 === 0 ? (i + j < 0 ? 0xc8ccd4 : 0x7a7e88) : T5(RCK, -(i + j) / 3 - 0.1))); },
});
// 대장간: 막돌 1층 + 목골(가로대) 2층 · 돌기와 · 망치 문장 · 왼쪽 열린 화덕 헛간(풀무 · 모루) · 숫돌 · 무기 걸이
export const smithHall = () => manor({
  W: 254, H: 216, bw: 120, dx: 26, seed: 51, cave: 1, f1: "stone", f1h: 46, f2: "frame", f2h: 34, pat: "rail", plaster: SOOT, jet: 6, roofPal: SLATE, roofH: 44,
  gable: { hw: 36, rise: 16, emblem: "hammer", field: [0x4a4a52, 0x3a3a42, 0x2c2c34, 0x1e1e26, 0x121218] }, chim: 36, chimCap: IRON,
  door: { kind: "arch", w: 12, dx: 20, lit: 0xff8030 }, win1: [-30], win2: [-30, 30], lit: 0xffa040,
  annex: [{ side: -1, w: 64, h: 46, open: 1, lit: 0xff6a20, roof: SLATE, inside: (B, L, x0, x1, t, g) => { forgeHearth(B, L, x0 + 4, x0 + 36, t, g); anvilP(B, x1 - 14, g); } }],
  lamps: [64],
  extra: (B, L, M) => { grindstone(B, M.X1 + 20, M.g); },
});
// 갑옷 공방: 다듬돌 1층 + 목골(마름모) 2층 · 돌기와 · 투구 문장 · 왼쪽 망루(풍향기) · 큰 깃발 · 갑옷 걸이 둘
export const armorHall = () => manor({
  W: 250, H: 222, bw: 124, dx: 22, seed: 52, cave: 1, f1: "ashlar", f1h: 46, f2: "frame", f2h: 34, pat: "diamond", plaster: SOOT, jet: 7, roofPal: SLATE, roofH: 44,
  gable: { hw: 38, rise: 16, emblem: "helm", field: BLUE }, dormers: [44], chim: null,
  door: { kind: "arch", w: 13, lit: 0xffb050 }, win1: [-38, 38], win2: [-36, 36], lit: 0xffc060, shut: [0x5a6a8a, 0x44546e, 0x323e54, 0x222a3a, 0x141a24],
  banners: [[-60, 6, 11, 34, BLUE], [50, 6, 11, 34, BLUE]],
  annex: [{ kind: "tower", side: -1, w: 36, h: 160, roof: SLATE, lit: 0xffc060, vane: 1 }],
  extra: (B, L, M) => { armorP(B, M.X1 + 14, M.g), armorP(B, M.X1 + 30, M.g, [0xc8a878, 0xa88a58, 0x866a40, 0x5e4a2c, 0x3a2e1a]);  },
});

// ══ 탑 · 성문 · 게시판 ══
const MAGE = [0xa49cc4, 0x7e78a4, 0x5e5a80, 0x423e5e, 0x28263c];
const PURP = [0xa080c8, 0x7a5aa4, 0x5a3e80, 0x3e2a5c, 0x261a3a];
const ARC = 0x9ad8ff;
// 마법사 탑: 막돌 기단(룬 · 화살창) → 다듬돌 허리 → 내민 목골 방(푸른 창 · 발코니 · 망원경) → 보랏빛 원뿔 지붕 + 지붕창 + 빛나는 수정 꼭대기 · 오른쪽 돌 서재
export const mageTower = () => art(176, 272, (B, L) => {
  const g = 271, cx = 80, sd = 61;
  annex(B, L, { g, X0: cx - 32, X1: cx + 32 }, { side: 1, w: 44, h: 46, mat: "stone", door: 1, lit: ARC, roof: MAGE }, sd);
  stoneStorey(B, cx - 32, cx + 32, g - 98, g, sd);
  ashlar(B, cx - 28, cx + 28, g - 152, g - 98, sd + 1);
  rect(B, cx - 35, g - 101, cx + 35, g - 97, (x, y) => T5(LIME, y === g - 101 ? 0.9 : y === g - 97 ? -0.9 : 0.1 - (x - cx) / 80));
  // 화살창 · 룬 고리
  for (const [x, y] of [[cx - 18, g - 86], [cx + 14, g - 86], [cx - 3, g - 140]]) rect(B, x, y, x + 3, y + 15, (xx, yy) => (xx === x ? T5(LIME, -0.8) : mix(0x2a3a5a, ARC, 0.3 + (yy - y) / 30))), L.push([x + 2, y + 8, 8, ARC]);
  for (let a = 0; a < 14; a++) { const x = Math.round(cx + Math.cos(a * 0.449) * 20), y = Math.round(g - 124 + Math.sin(a * 0.449) * 10); B.put(x, y, ARC), B.put(x + 1, y, sh(ARC, -0.3)), a % 3 === 0 && B.put(x, y - 1, 0xe8f6ff); }
  L.push([cx, g - 124, 22, ARC]);
  lowWin(B, L, cx - 7, g - 118, { lit: ARC }, !0);
  archDoor(B, L, cx, g - 4, 11, 40, ARC, !0);
  bannerV(B, cx - 30, g - 92, 9, 30, PURP, 1), bannerV(B, cx + 22, g - 92, 9, 30, PURP, 2);
  ivy(B, cx - 36, g - 150, cx - 18, g, 260, sd);
  // 내민 목골 방
  const R0 = g - 192, R1 = g - 150;
  frameStorey(B, cx - 44, cx + 44, R0, R1, "diamond", sd + 2);
  jetty(B, cx - 44, cx + 44, R1 - 1);
  upWin(B, L, cx - 32, R0 + 9, { lit: ARC }), upWin(B, L, cx + 20, R0 + 9, { lit: ARC });
  diaWin(B, L, cx - 6, R0 + 8, 12, 20, { arch: 1, frame: OAK, col: 0xc8a0ff });
  // 발코니
  const by = R1 + 2;
  rect(B, cx - 52, by, cx + 52, by + 4, (x, y) => T5(OAK, y === by ? 0.8 : y === by + 4 ? -0.9 : 0.1 - (x - cx) / 160));
  rect(B, cx - 52, by - 14, cx + 52, by - 12, (x, y) => T5(OAK, y === by - 14 ? 0.8 : -0.6));
  for (let x = cx - 50; x < cx + 50; x += 6) for (let y = by - 11; y < by; y++) B.put(x + 1, y, T5(OAK, 0.2)), B.put(x + 2, y, T5(OAK, -0.4));
  log(B, cx + 40, by - 16, cx + 66, by - 30, 2.2, 5, [0xf0d890, 0xd0b060, 0xa88a3c, 0x7a6228, 0x4a3c18]);
  disc(B, cx + 66, by - 30, 2.4, (i, j) => (i + j < 0 ? 0xd8f0ff : 0x5a7a9a));
  for (let j = 0; j < 12; j++) B.put(cx + 46 - j * 0.3, by - 12 + j * 0.8, OAK[3]), B.put(cx + 52 + j * 0.3, by - 12 + j * 0.8, OAK[3]);
  // 지붕
  roof(B, cx, g - 254, R0 + 3, 1, 60, sd, MAGE, { curve: 1.3 });
  rect(B, cx - 62, R0 + 3, cx + 62, R0 + 6, (x, y) => T5(DARK, y === R0 + 3 ? 0.3 : -0.8));
  for (let x = cx - 58; x < cx + 58; x += 10) rect(B, x, R0 + 6, x + 3, R0 + 8, (xx, y) => T5(OAK, y === R0 + 6 ? -0.1 : -0.6));
  dormer(B, L, cx - 14, g - 216, ARC, MAGE);
  for (let j = 0; j < 12; j++) B.put(cx, g - 254 - j, IRON[1]), B.put(cx + 1, g - 254 - j, IRON[3]);
  for (let j = -6; j <= 6; j++) for (let i = -3; i <= 3; i++) Math.abs(i) <= 3 - Math.abs(j) * 0.5 && B.put(cx + i, g - 266 + j, mix(0xe8f8ff, ARC, (i + 3) / 6 + (j > 0 ? 0.2 : 0)));
  L.push([cx, g - 266, 18, ARC]);
  // 마당: 푸른 수정 바위
  for (const [x, h, w] of [[cx - 52, 16, 4], [cx - 46, 24, 5], [cx - 40, 12, 3]]) for (let j = 0; j < h; j++) for (let i = -w; i <= w; i++) Math.abs(i) <= w * (1 - j / h) + 0.5 && B.put(x + i, g - j, mix(0xe8f8ff, 0x3a6aa8, (i + w) / (2 * w) * 0.8 + j / h * 0.2));
  L.push([cx - 46, g - 10, 18, ARC]);
});
// 성문 (서문 · 동문): 막돌 탑 둘(목골 망루 · 원뿔 지붕 · 깃발) · 성가퀴 성벽 · 들어 올린 쇠살문 아치 · 횃불 · 양옆 말뚝 울
export function gateHouse(col) {
  const P = [sh(col, 0.3), sh(col, 0.12), col, sh(col, -0.3), sh(col, -0.5)];
  return art(204, 214, (B, L) => {
    const g = 213, cx = 102, sd = 71;
    for (let x = 0; x < 204; x += 7) if (x < 18 || x > 182) log(B, x + 3, g, x + 3, g - 74 - hash(x, 3) * 10, 3.2, x);
    // 성벽 + 성가퀴
    stoneStorey(B, 56, 148, g - 100, g, sd, !1);
    for (let x = 56; x < 148; x += 10) fieldstone(B, x, g - 110, x + 6, g - 100, sd + x);
    rect(B, 54, g - 101, 150, g - 98, (x, y) => T5(LIME, y === g - 101 ? 0.8 : -0.7));
    // 아치 문 (쇠살문을 반쯤 올림)
    const dw = 22, dh = 70, sp = g - dh + dw;
    for (let y = g - dh - 8; y <= g; y++) for (let x = cx - dw - 8; x <= cx + dw + 8; x++) {
      const i = x - cx, r = y >= sp ? Math.abs(i) : Math.hypot(i, y - sp);
      if (r > dw + 8) continue;
      if (r > dw + 1) { const an = y >= sp ? null : Math.atan2(y - sp, i) * 7, seam = an === null ? (y - sp + 70) % 8 === 0 : Math.abs(an % 1) < 0.12; B.put(x, y, seam ? T5(LIME, -0.95) : T5(LIME, 0.6 - (r - dw) / 14 + (hash(an === null ? Math.floor(y / 8) : Math.floor(an), i > 0 ? 1 : 2) - 0.5) * 0.4 - i / 60)); continue; }
      const depth = (y - (g - dh)) / dh;
      let c = mix(0x0c1014, 0x40505a, Math.max(0, depth - 0.3) * 0.9 + (Math.abs(i) < dw - 4 ? 0.05 : 0));
      const pc = y < sp + 6 && ((i + 40) % 6 === 0 || (y - (g - dh)) % 7 === 0);
      pc && (c = (i + 40) % 6 === 0 ? IRON[2] : IRON[3]);
      B.put(x, y, c);
    }
    for (let x = cx - dw + 2; x <= cx + dw - 2; x += 6) for (let j = 0; j < 4; j++) Math.abs(j) < 3 && B.put(x, sp + 6 + j, j === 3 ? IRON[0] : IRON[1]);
    rect(B, cx - 7, g - dh - 12, cx + 7, g - dh - 1, (x, y) => T5(LIME, 0.8 - (x - cx + 7) / 16));
    emblem(B, L, cx, g - dh - 22, "staves", P, 9);
    // 탑 둘
    for (const tx0 of [18, 146]) {
      const tc = tx0 + 20;
      stoneStorey(B, tx0, tx0 + 40, g - 136, g, sd + tx0);
      frameStorey(B, tx0 - 4, tx0 + 44, g - 164, g - 134, "cross", sd + tx0 + 1);
      jetty(B, tx0 - 4, tx0 + 44, g - 135);
      upWin(B, L, tc - 6, g - 158, { lit: 0xffb050 });
      roof(B, tc, g - 206, g - 162, 1, 30, sd + tx0, SLATE, { curve: 1.35 });
      rect(B, tc - 31, g - 162, tc + 31, g - 160, () => SLATE[4]);
      for (let j = 0; j < 12; j++) B.put(tc, g - 206 - j, IRON[1]);
      for (let j = 0; j < 7; j++) for (let i = 0; i < 12 - j * 0.4; i++) B.put(tc + 1 + i, g - 217 + j + Math.round(Math.sin(i * 0.5) * 0.8), T5(P, 0.3 - i * 0.05 - (j === 0 ? 0 : 0)));
      for (const yy of [g - 100, g - 64]) rect(B, tc - 2, yy, tc + 1, yy + 10, (x) => (x === tc - 2 ? T5(LIME, -0.8) : 0x2a2018)), L.push([tc, yy + 5, 6, 0xffb050]);
      bannerV(B, tc - 6, g - 128, 13, 40, P, tx0 * 0.1);
      for (let j = 0; j < 8; j++) B.put(tx0 + (tx0 < 100 ? 44 : -4), g - 52 - j, IRON[2]);
      fire(B, L, tx0 + (tx0 < 100 ? 44 : -4), g - 60, 0.9);
    }
    ivy(B, 18, g - 120, 36, g, 220, sd), ivy(B, 168, g - 90, 186, g, 160, sd + 1);
  });
}
// 기록 게시판: 널지붕 정자 + 꽉 찬 게시판(종이 · 봉인 · 지도) · 걸린 등 · 긴 의자 · 두루마리 상자
export const recordBoard = () => art(176, 168, (B, L) => {
  const g = 167, cx = 88, sd = 81;
  for (const x of [26, 150]) log(B, x, g, x, g - 118, 3.2, x);
  const by0 = g - 104, by1 = g - 34;
  rect(B, 32, by0, 144, by1, (x, y) => T5(OAK, 0.15 - ((y - by0) % 9 === 0 ? 0.7 : 0) + tx(x >> 1, y, 0.4, 6) - (x - cx) / 200));
  for (const [x0, y0, x1, y1] of [[30, by0 - 3, 146, by0], [30, by1, 146, by1 + 3], [30, by0, 33, by1], [143, by0, 146, by1]]) rect(B, x0, y0, x1, y1, (x, y) => T5(DARK, y === y0 ? 0.6 : -0.3));
  let k = 0;
  for (let y = by0 + 4; y < by1 - 12; y += 17) for (let x = 37; x < 136; k++) {
    const w = 10 + Math.floor(hash(k, 1, sd) * 9), h = 11 + Math.floor(hash(k, 2, sd) * 5), pc = [0xf0e2bc, 0xd0ac74, 0xeae8cc, 0xf8eed6][k % 4];
    if (x + w > 140) break;
    const dy = Math.floor(hash(k, 3) * 3);
    rect(B, x + 1, y + dy + 1, x + w, y + dy + h, () => 0x241608);
    rect(B, x, y + dy, x + w - 1, y + dy + h - 1, (xx, yy) => ((yy - y - dy) % 3 === 2 && xx > x + 1 && xx < x + w - 2 && yy > y + dy + 3 ? sh(pc, -0.4) : pc));
    B.put(x + (w >> 1), y + dy, 0x8a1a12);
    hash(k, 4) > 0.55 && disc(B, x + w - 3, y + dy + h - 3, 1.5, () => [0xa02a1a, 0x2c4a86, 0x3a7a4a][k % 3]);
    x += w + 3;
  }
  // 지도 한 장 (오른쪽 아래)
  rect(B, 104, by1 - 18, 138, by1 - 3, (x, y) => mix(0xe8d8a8, 0xc8b078, hash(x >> 2, y >> 2, 3) * 0.5));
  for (let i = 0; i < 30; i++) B.put(106 + i, by1 - 10 + Math.round(Math.sin(i * 0.4) * 3), 0x6a4a2a);
  B.put(126, by1 - 12, 0xa02a1a), B.put(127, by1 - 12, 0xa02a1a), B.put(126, by1 - 11, 0xa02a1a);
  for (let i = 0; i < 26; i++) B.put(40 + i, by1 - 6, 0x8a6a3a);
  // 지붕
  roof(B, cx, g - 150, g - 112, 34, 86, sd, SHING);
  rect(B, cx - 36, g - 154, cx + 36, g - 150, (x, y) => T5(SHING, y === g - 154 ? 0.9 : -0.3));
  for (const ex of [-36, 35]) for (let j = 0; j < 10; j++) for (let i = -2; i <= 2; i++) Math.abs(i) <= 2 - j * 0.18 && B.put(cx + ex + i, g - 154 - j, T5(OAK, 0.3 - i * 0.2));
  rect(B, cx - 88, g - 112, cx + 88, g - 109, (x, y) => T5(DARK, y === g - 112 ? 0.3 : -0.8));
  for (let x = cx - 84; x < cx + 84; x += 10) rect(B, x, g - 109, x + 3, g - 107, (xx, y) => T5(OAK, -0.4));
  gable(B, L, cx, g - 166, g - 110, 30, { emblem: "scales", field: [0x8a6a3a, 0x6e5230, 0x543e24, 0x3c2c18, 0x261c10], plank: !0, roofPal: SHING, er: 8 }, sd);
  for (const x of [18, 158]) { for (let j = 0; j < 6; j++) B.put(x, g - 108 + j, IRON[2]); lanternB(B, L, x, g - 102); }
  // 긴 의자 · 두루마리 상자
  rect(B, 40, g - 12, 84, g - 10, (x, y) => T5(OAK, y === g - 12 ? 0.6 : -0.4));
  for (const x of [43, 80]) rect(B, x, g - 9, x + 1, g, () => OAK[3]);
  crateB(B, 120, g, 13);
  for (let k2 = 0; k2 < 4; k2++) { const x = 122 + k2 * 3; for (let j = 0; j < 4; j++) B.put(x, g - 14 - j - (k2 % 2), mix(0xf0e2bc, 0xb09060, j / 4)); B.put(x, g - 18 - (k2 % 2), 0x8a1a12); }
});
