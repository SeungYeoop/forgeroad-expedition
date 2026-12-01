// 의뢰 목록 그림 (2026-12-01): 참나무 머리판 · 무두질한 가죽 판 · 팔각 메달(게임 그림 그대로 1배) · 놋쇠 홈 막대
import { cvs, mixN as mix, hs, vn, WOOD } from "./shopart.js";
import { IRON, BRASS } from "./guildart.js";
import { boundsOf, PICS } from "./guildsheet.js";
import * as LT from "./loot.js";
import { frameOf, isBuilt } from "./foes/core.js";

export const QW = 186, HEAD = 25, ROW = 37;
const mk = (h, key, w, hh, fn) => {
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, w, hh);
  fn(P);
  P.done();
  return key;
};
const disc = (P, cx, cy, r, f) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot(i, j); d <= r + 0.2 && P.put(cx + i, cy + j, f(i, j, d)); } };
// ── 머리판: 참나무 널 + 놋쇠 두 줄 + 양 끝 놋쇠 마구리 + 길드 방패 ──
export const headKey = (h) => mk(h, "qh_head", QW, HEAD, (P) => {
  for (let y = 2; y < HEAD - 2; y++) for (let x = 3; x < QW - 3; x++) {
    const e = Math.min(y - 2, HEAD - 3 - y), k = Math.floor((x + (y > 12 ? 37 : 0)) / 74);
    let c = mix(WOOD[2], WOOD[4], 0.1 + (vn(x * 0.035 + k * 9, y * 0.75, k + 3) - 0.45) * 0.8 + (y / HEAD) * 0.35);
    (x + (y > 12 ? 37 : 0)) % 74 === 0 && (c = 0x160d07), y === 12 && (c = mix(c, 0x120a06, 0.75)), y === 13 && (c = mix(c, 0xd09a60, 0.22));
    e === 0 ? (c = 0x140b06) : e === 1 ? (c = y < 12 ? BRASS[0] : BRASS[2]) : e === 2 ? (c = y < 12 ? BRASS[2] : BRASS[3]) : e === 3 && (c = mix(c, 0x0a0503, 0.6));
    P.put(x, y, c);
  }
  // 마구리: 판 밖으로 조금 나온 놋쇠 쇠붙이
  for (const s of [0, 1]) for (let y = 0; y < HEAD; y++) for (let i = 0; i < 9; i++) {
    const x = s ? QW - 1 - i : i, cut = Math.min(i, 8) + Math.min(y, HEAD - 1 - y);
    if (cut < 3 || (i > 5 && (y < 2 || y > HEAD - 3))) continue;
    if (i > 5 && Math.abs(y - HEAD / 2) > 9 - (i - 5) * 2.4) continue;
    const e = cut < 4 || i === 0 || y === 0 || y === HEAD - 1;
    P.put(x, y, e ? 0x2a1a08 : mix(BRASS[y < 8 ? 0 : y < 16 ? 1 : 2], BRASS[3], (s ? 1 - i / 9 : i / 9) * 0.5 + y / HEAD * 0.35));
  }
  for (const x of [3, QW - 4]) for (const y of [6, HEAD - 7]) disc(P, x, y, 1.4, (i, j) => (i + j < 0 ? 0xfff4c8 : BRASS[3]));
  // 방패 문장
  const cx = 21, cy = 12;
  for (let y = -9; y <= 10; y++) { const w = y < 1 ? 8 : 8 * Math.sqrt(Math.max(0, 1 - ((y - 1) / 10) ** 2)); for (let x = -Math.round(w); x <= Math.round(w); x++) { const e = w - Math.abs(x) < 1.1 || y === -9, e2 = w - Math.abs(x) < 2.2 || y === -8; P.put(cx + x, cy + y, e ? 0x1c1006 : e2 ? (x < 0 || y < -6 ? BRASS[0] : BRASS[2]) : mix(x < 0 ? 0x587694 : 0x405a78, 0x1c2a3c, (y + 8) / 20)); } }
  for (const s of [-1, 1]) for (let k = -5; k <= 5; k += 0.5) { P.put(cx + s * k * 0.75, cy + k, k > 2.6 ? BRASS[1] : 0xf0ece0); P.put(cx + s * k * 0.75 + 1, cy + k, k > 2.6 ? BRASS[3] : 0x8a8a90); }
});
// ── 가죽 판 (줄 n개): 결 · 바늘땀 · 놋쇠 모서리 · 줄 사이 홈 ──
export const bodyKey = (h, n) => {
  const H = n * ROW + 8, W = QW - 10;
  return mk(h, `qh_body_${n}`, W, H, (P) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = Math.min(x, W - 1 - x, H - 1 - y), cn = Math.min(x, W - 1 - x) + (H - 1 - y);
      if (cn < 5) continue;
      let c = mix(0x3a271b, 0x1c120c, y / H * 0.7 + 0.1);
      c = mix(c, 0x0e0805, (vn(x * 0.16, y * 0.16, 5) - 0.35) * 0.6), c = mix(c, 0x6a4a32, Math.max(0, vn(x * 0.5, y * 0.5, 9) - 0.68) * 0.7), hs(x, y, 3) > 0.965 && (c = mix(c, 0x000000, 0.3));
      c = mix(c, 0x080403, Math.max(0, 1 - y / 7) * 0.65); // 머리판 그늘
      e === 0 || cn === 5 ? (c = 0x0c0704) : e === 1 || cn === 6 ? (c = x < 3 ? BRASS[1] : x > W - 4 ? BRASS[3] : BRASS[2]) : e === 2 ? (c = 0x120a06) : e === 3 && (c = mix(c, 0x000000, 0.35));
      // 바늘땀
      e === 5 && cn > 12 && y > 4 && (H - 1 - y === 5 ? x : y) % 5 < 3 && (c = (H - 1 - y === 5 ? x : y) % 5 === 0 ? 0xd8b27a : 0xa8804e);
      P.put(x, y, c);
    }
    for (let i = 1; i < n; i++) {
      const y = i * ROW + 1;
      for (let x = 10; x < W - 10; x++) { const a = Math.min(1, (x - 9) / 24, (W - 10 - x) / 24); P.put(x, y, mix(0x2a1a10, 0x060302, a)), P.put(x, y + 1, mix(0x2a1a10, 0x7a5a3a, a * 0.7)); }
      for (let j = -3; j <= 3; j++) for (let x = -3 + Math.abs(j); x <= 3 - Math.abs(j); x++) P.put(W / 2 + x, y + j, Math.abs(x) + Math.abs(j) === 3 ? 0x140b06 : x + j < 0 ? BRASS[0] : BRASS[2]);
    }
    // 아래 모서리 놋쇠 덧쇠
    for (const s of [0, 1]) for (let j = 0; j < 12; j++) for (let i = 0; i < 12 - j; i++) { const x = s ? W - 1 - i : i, y = H - 1 - j; if (i + j < 5) continue; P.put(x, y, i + j === 5 || i + j === 11 ? 0x241608 : mix(BRASS[s ? 2 : 1], BRASS[3], (i + j - 5) / 8)); }
  });
};
// 쫓는 줄: 왼쪽에서 번지는 금빛 (투명)
export function trackKey(h) {
  const key = "qh_track";
  if (h.textures.exists(key)) return key;
  const W = QW - 18, H = ROW - 3, cv = h.textures.createCanvas(key, W, H), c = cv.getContext(), im = c.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, e = y === 0 || y === H - 1, a = x < 2 ? 0.95 : (e ? 0.7 : 0.26) * (1 - x / W) ** 1.3; im.data[o] = 255, im.data[o + 1] = x < 2 ? 224 : 190, im.data[o + 2] = x < 2 ? 140 : 90, im.data[o + 3] = Math.round(a * 255); }
  c.putImageData(im, 0, 0), cv.refresh();
  return key;
}
// ── 메달: 팔각 놋쇠 테 + 그림 (게임 그림 1배 그대로, 큰 것은 머리 쪽만 보인다) ──
const M = 30;
const oct = (x, y, p) => { const a = Math.min(x, M - 1 - x) - p, b = Math.min(y, M - 1 - y) - p; return Math.min(a, b, a + b - 7 + p * 0.6); };
export const picReady = (h, r) => !((r.k === "hunt" || r.k === "bounty" || r.k === "outlaw") && r.q.mid) || isBuilt(h, r.q.mid);
export function medalKey(h, r, col) {
  const { q, k } = r, foe = (k === "hunt" || k === "bounty" || k === "outlaw") && q.mid, rdy = picReady(h, r), key = `qh_medal_${k}_${foe ? q.mid : k === "deliver" ? q.lid : ""}_${rdy ? 1 : 0}`;
  if (h.textures.exists(key)) return key;
  const cv = h.textures.createCanvas(key, M, M), c = cv.getContext(), im = c.createImageData(M, M);
  const set = (im2, x, y, v) => { const o = (y * M + x) * 4; im2.data[o] = (v >> 16) & 255, im2.data[o + 1] = (v >> 8) & 255, im2.data[o + 2] = v & 255, im2.data[o + 3] = 255; };
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const e = oct(x, y, 0);
    if (e < 0) continue;
    const lit = x + y < M ? 1 : 0;
    let v = e < 1 ? 0x100804 : e < 2 ? BRASS[lit ? 0 : 2] : e < 3 ? BRASS[lit ? 1 : 3] : e < 4 ? 0x1a0e06 : mix(mix(col, 0x1a120e, 0.55), 0x0e0906, Math.min(1, Math.hypot(x - 14.5, y - 11) / 19));
    e >= 4 && y > 23 && (v = mix(v, 0x000000, 0.35));
    set(im, x, y, v);
  }
  c.putImageData(im, 0, 0);
  // 그림
  c.save();
  c.beginPath();
  for (let y = 4; y < M - 4; y++) { let x0 = 0; while (x0 < M && oct(x0, y, 0) < 4) x0++; c.rect(x0, y, M - x0 * 2, 1); }
  c.clip();
  c.imageSmoothingEnabled = !1;
  if (foe && rdy) {
    const b = boundsOf(h, `e_${q.mid}`, frameOf(q.mid, "idle", 0));
    if (b) {
      const IN = 22;
      let sx = b.x0;
      if (b.w > IN) {
        // 머리 쪽(위 22줄) 무게 중심에 맞춘다
        const d = b.c.getContext("2d").getImageData(b.x0, b.y0, b.w, Math.min(IN, b.h)).data;
        let s = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) d[i + 3] > 40 && ((s += (i / 4) % b.w), n++);
        sx = b.x0 + Math.max(0, Math.min(b.w - IN, Math.round((n ? s / n : b.w / 2) - IN / 2)));
      }
      const w = Math.min(IN, b.w), hh = Math.min(IN, b.h);
      c.drawImage(b.c, sx, b.y0, w, hh, Math.round((M - w) / 2), b.h > IN ? 4 : M - 5 - hh, w, hh);
    }
  } else if (k === "deliver") {
    c.drawImage(h.textures.get(LT.lootIcon(h, q.lid)).getSourceImage(), 4, 4);
  } else {
    const f = k === "retrieve" ? PICS.corpse : k === "survey" ? PICS.stele : k === "urgent" ? PICS.fire : null;
    if (f) { const s = h.textures.get(f(h)).getSourceImage(), w = Math.min(22, s.width), hh = Math.min(22, s.height); c.drawImage(s, Math.round((s.width - w) / 2), 0, w, hh, 4 + Math.round((22 - w) / 2), M - 4 - hh, w, hh); }
  }
  c.restore();
  // 유리알 윗빛
  c.fillStyle = "rgba(255,255,255,0.10)";
  for (let y = 4; y < 11; y++) { let x0 = 0; while (x0 < M && oct(x0, y, 0) < 4) x0++; c.fillRect(x0, y, Math.max(0, M - x0 * 2 - (y - 4) * 2.4), 1); }
  cv.refresh();
  return key;
}
// ── 놋쇠 홈 막대: n이 작으면 칸을 나눈다 ──
export function barKey(h, w, n, have, col) {
  const f = Math.min(1, have / n), key = `qh_bar_${w}_${n <= 12 ? n : 0}_${Math.round(f * (w - 4))}_${col.toString(16)}`;
  return mk(h, key, w, 8, (P) => {
    const iw = w - 4, fill = Math.round(f * iw);
    for (let y = 0; y < 8; y++) for (let x = 0; x < w; x++) {
      const ex = Math.min(x, w - 1 - x), ey = Math.min(y, 7 - y);
      if (ex + ey < 1) continue;
      let c = ey === 0 || ex === 0 ? (y === 0 ? 0x0a0503 : y === 7 ? 0x8a6230 : 0x3a2410) : ex === 1 || ey === 1 ? (y === 1 ? 0x060302 : 0x140b06) : 0x1e130c;
      if (ex > 1 && ey > 1) {
        const i = x - 2;
        if (i < fill) c = y === 2 ? mix(col, 0xffe0a0, 0.45) : y === 3 ? mix(col, 0xffd080, 0.12) : y === 4 ? col : mix(col, 0x000000, 0.38), i === fill - 1 && fill < iw && (c = mix(c, 0xffffff, 0.45));
        else y === 2 && (c = 0x0c0704);
        if (n <= 12 && n > 1) for (let k = 1; k < n; k++) Math.round((k * iw) / n) === i && (c = i < fill ? mix(c, 0x000000, 0.55) : 0x060302);
      }
      P.put(x, y, c);
    }
  });
}
// ── 접기 단추 (놋쇠 동그라미 + 화살표) ──
export const foldKey = (h, open, hov) => mk(h, `qh_fold_${open ? 1 : 0}_${hov ? 1 : 0}`, 17, 17, (P) => {
  disc(P, 8, 8, 8, (i, j, d) => (d > 7.2 ? 0x1a0e06 : d > 5.8 ? (i + j < 0 ? BRASS[0] : BRASS[2]) : d > 5 ? 0x241408 : mix(hov ? 0x8a5a2a : 0x4a2e18, 0x1c100a, (j + 5) / 10)));
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) for (let q = 0; q < 2; q++) P.put(8 + s * k, (open ? 6 + k : 10 - k) + q, hov ? 0xfff4c8 : q ? BRASS[1] : BRASS[0]);
});
// 다 된 의뢰: 메달 귀퉁이 밀랍 도장
export const doneKey = (h) => mk(h, "qh_done", 17, 17, (P) => {
  disc(P, 8, 8, 7.4, (i, j, d) => (d > 6.6 ? 0x14300e : d > 5.4 ? (i + j < 0 ? 0x9ae078 : 0x2e6a24) : mix(0x5ab046, 0x2a6a22, (i + j + 8) / 16)));
  for (let k = 0; k < 4; k++) for (let q = 0; q < 2; q++) P.put(4 + k, 7 + k + q, 0xf4ffe0);
  for (let k = 0; k < 6; k++) for (let q = 0; q < 2; q++) P.put(7 + k, 10 - k + q, 0xf4ffe0);
});
void IRON;
