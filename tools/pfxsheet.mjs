// 속성 이펙트 묶음 그림표 (② 2-4): 속성마다 한 줄 — 터짐 보통 12장 · 터짐 작은/큰 4장씩 · 장판 8장 · 발사체 6장, 3배 확대, 어두운 바탕
//   node tools/pfxsheet.mjs [파일 = shots/pfx_sheet.png] · 밝은 중심 넓이 비율도 출력 (기준 15% 이하)
import fs from "node:fs";
import zlib from "node:zlib";
import { frames, ELS, coreShare } from "../src/forge/pfx.js";
const OUT = process.argv[2] ?? "shots/pfx_sheet.png", Z = 3, GAP = 4, BG = [0x1a, 0x22, 0x30];
const rows = ELS.map((el) => {
  const items = [];
  frames(el, "burst", 1).out.forEach((b) => items.push(b));
  items.push(null);
  for (const s of [0, 2]) { const F = frames(el, "burst", s).out; [1, 3, 6, 9].forEach((i) => items.push(F[i])); items.push(null); }
  frames(el, "field", 1).out.forEach((b) => items.push(b));
  items.push(null);
  frames(el, "proj", 1).out.forEach((b) => items.push(b));
  return items;
});
const rowW = (r) => r.reduce((a, b) => a + (b ? b.w : 6) + GAP, 0), rowH = (r) => Math.max(...r.filter(Boolean).map((b) => b.h));
const W = Math.max(...rows.map(rowW)) * Z, H = rows.reduce((a, r) => a + (rowH(r) + GAP) * Z, 0);
const img = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) (img[i * 4] = BG[0]), (img[i * 4 + 1] = BG[1]), (img[i * 4 + 2] = BG[2]), (img[i * 4 + 3] = 255);
let oy = 0;
for (const r of rows) {
  let ox = 0;
  const rh = rowH(r);
  for (const b of r) {
    if (!b) { ox += 6 + GAP; continue; }
    const top = oy + (rh - b.h);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const v = b.d[y * b.w + x], a = (v >>> 24) / 255;
      if (!a) continue;
      const R = v & 255, G = (v >> 8) & 255, Bc = (v >> 16) & 255;
      for (let dy = 0; dy < Z; dy++) for (let dx = 0; dx < Z; dx++) {
        const p = (((top + y) * Z + dy) * W + (ox + x) * Z + dx) * 4;
        img[p] = R * a + img[p] * (1 - a), img[p + 1] = G * a + img[p + 1] * (1 - a), img[p + 2] = Bc * a + img[p + 2] * (1 - a);
      }
    }
    ox += b.w + GAP;
  }
  oy += rh + GAP;
}
// PNG
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) img.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
fs.writeFileSync(OUT, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
console.log(OUT, W, H);
for (const el of ELS) console.log(el.padEnd(10), ["burst", "field", "proj"].map((p) => `${p} ${(coreShare(el, p, 1) * 100).toFixed(1)}%`).join("  "));
