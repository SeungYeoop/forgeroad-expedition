// 의뢰 목록 그림 (2026-12-01 3판): 판 · 테 없이 옅은 그늘 위에 글과 작은 그림만. 몬스터는 자르지 않고 온 모습
import { cvs, mixN as mix } from "./shopart.js";
import { BRASS } from "./guildart.js";
import { boundsOf, shrink, PICS } from "./guildsheet.js";
import * as LT from "./loot.js";
import { frameOf, isBuilt } from "./foes/core.js";

export const QW = globalThis.matchMedia?.("(pointer: coarse)").matches ? 118 : 146, HEAD = 15, ROW = 25, TROW = 11, IW = 26, IH = 22;
const mk = (h, key, w, hh, fn) => {
  if (h.textures.exists(key)) return key;
  const P = cvs(h, key, w, hh);
  fn(P);
  P.done();
  return key;
};
// 옅은 그늘: 왼쪽에서 오른쪽 · 아래로 사라진다
export function shadeKey(h, H) {
  const rev = !!globalThis.matchMedia?.("(pointer: coarse)").matches; // 휴대폰: 작은 지도에 붙으므로 오른쪽이 진하고 왼쪽으로 사라진다
  const key = `qh3_shade_${H}${rev ? "r" : ""}`;
  if (h.textures.exists(key)) return key;
  const W = QW + 30, cv = h.textures.createCanvas(key, W, H), c = cv.getContext(), im = c.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = 0.5 * Math.min(1, Math.max(0, (rev ? x + 1 : W - x) / 80)) * Math.min(1, (H - y) / 14) * Math.min(1, (y + 4) / 8), o = (y * W + x) * 4;
    im.data[o] = 12, im.data[o + 1] = 8, im.data[o + 2] = 8, im.data[o + 3] = Math.round(a * 255);
  }
  c.putImageData(im, 0, 0), cv.refresh();
  return key;
}
// 머리 밑 금줄 (오른쪽으로 옅어짐 + 왼쪽 마름모)
export function ruleKey(h) {
  const key = "qh3_rule";
  if (h.textures.exists(key)) return key;
  const cv = h.textures.createCanvas(key, QW, 5), c = cv.getContext(), im = c.createImageData(QW, 5);
  const put = (x, y, v, a) => { const o = (y * QW + x) * 4; im.data[o] = (v >> 16) & 255, im.data[o + 1] = (v >> 8) & 255, im.data[o + 2] = v & 255, im.data[o + 3] = Math.round(a * 255); };
  for (let x = 4; x < QW; x++) { const a = 0.85 * (1 - x / QW); put(x, 2, 0xe8c070, a), put(x, 3, 0x1a0e06, a * 0.8); }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) Math.abs(x) + Math.abs(y) <= 2 && put(2 + x, 2 + y, x + y < 0 ? 0xffe8a0 : 0xb08020, 1);
  c.putImageData(im, 0, 0), cv.refresh();
  return key;
}
export const foldKey = (h, open, hov) => mk(h, `qh3_fold_${open ? 1 : 0}_${hov ? 1 : 0}`, 11, 9, (P) => {
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const y = open ? 2 + k : 6 - k;
    for (let q = -1; q <= 2; q++) P.put(5 + s * k, y + q, 0x1a0e06);
    for (let q = 0; q < 2; q++) P.put(5 + s * k, y + q, hov ? 0xfff4c8 : q ? BRASS[1] : BRASS[0]);
  }
});
export const doneKey = (h) => mk(h, "qh3_done", 13, 11, (P) => {
  const L = (ox, oy, col) => { for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) P.put(2 + k + ox, 5 + k + q + oy, col); for (let k = 0; k < 6; k++) for (let q = 0; q < 2; q++) P.put(4 + k + ox, 7 - k + q + oy, col); };
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) L(a, b, 0x122a0c);
  L(0, 0, 0x9cf080);
});
// ── 그림: 맞으면 1배 그대로, 크면 온 모습이 들어가게 고르게 줄인다 ──
export const picReady = (h, r) => !((r.k === "hunt" || r.k === "bounty" || r.k === "outlaw") && r.q.mid) || isBuilt(h, r.q.mid);
export function picKey(h, r) {
  const { q, k } = r, foe = (k === "hunt" || k === "bounty" || k === "outlaw") && q.mid, rdy = picReady(h, r), key = `qh3_pic_${k}_${foe ? q.mid : k === "deliver" ? q.lid : ""}_${rdy ? 1 : 0}`;
  if (h.textures.exists(key)) return key;
  const cv = h.textures.createCanvas(key, IW + 2, IH + 2), c = cv.getContext();
  c.imageSmoothingEnabled = !1;
  let b = null;
  if (foe) b = rdy ? boundsOf(h, `e_${q.mid}`, frameOf(q.mid, "idle", 0)) : null;
  else {
    const tk = k === "deliver" ? LT.lootIcon(h, q.lid) : k === "retrieve" ? PICS.corpse?.(h) : k === "survey" ? PICS.stele?.(h) : k === "urgent" ? PICS.fire?.(h) : null;
    b = tk ? boundsOf(h, tk, undefined) : null;
  }
  if (b) {
    const f = Math.min(1, IW / b.w, IH / b.h), w = Math.max(1, Math.round(b.w * f)), hh = Math.max(1, Math.round(b.h * f)), src = f < 1 ? shrink(b, w, hh) : b.c, sx = f < 1 ? 0 : b.x0, sy = f < 1 ? 0 : b.y0;
    const dx = 1 + Math.round((IW - w) / 2), dy = 1 + Math.round((IH - hh) / 2);
    // 짙은 1점 테 (밝은 하늘에서도 보이게)
    const t = document.createElement("canvas");
    (t.width = IW + 2), (t.height = IH + 2);
    const x = t.getContext("2d");
    x.imageSmoothingEnabled = !1;
    x.drawImage(src, sx, sy, w, hh, dx, dy, w, hh);
    const s = document.createElement("canvas");
    (s.width = t.width), (s.height = t.height);
    const y = s.getContext("2d");
    y.drawImage(t, 0, 0), (y.globalCompositeOperation = "source-in"), (y.fillStyle = "#120a06"), y.fillRect(0, 0, s.width, s.height);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(s, ox, oy);
    c.drawImage(t, 0, 0);
  }
  cv.refresh();
  return key;
}
// 가는 막대 (높이 4)
export const barKey = (h, w, f, col) => mk(h, `qh3_bar_${w}_${Math.round(f * (w - 2))}_${col.toString(16)}`, w, 4, (P) => {
  const n = Math.round(f * (w - 2));
  for (let y = 0; y < 4; y++) for (let x = 0; x < w; x++) { const i = x - 1; P.put(x, y, y === 0 || y === 3 || i < 0 || i >= w - 2 ? 0x0c0705 : i < n ? (y === 1 ? mix(col, 0xfff0c0, 0.45) : mix(col, 0x000000, 0.12)) : y === 1 ? 0x2a1e16 : 0x3a2b20); }
});
// 다음 목표 줄 앞 마름모 (7×7, 테두리 + 놋쇠 두 톤)
export const goalKey = (h) => mk(h, "qh3_goal", 7, 7, (P) => {
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    const d = Math.abs(x - 3) + Math.abs(y - 3);
    d <= 3 && P.put(x, y, d === 3 ? 0x1a0e06 : x + y < 6 ? BRASS[0] : BRASS[1]);
  }
});
