// 전설 문양 그림표 (② 2-8): 전설마다 한 줄 — 14장(그려짐 5 · 반짝임 5 · 흩어짐 4), 3배 확대, 어두운 바탕
//   node tools/legendsheet.mjs [파일 = shots/legend_sheet.png] [열 = 2]
import fs from "node:fs";
import zlib from "node:zlib";
import { frames, IDS } from "../src/forge/legendfx.js";
const OUT = process.argv[2] ?? "shots/legend_sheet.png", Z = 3, GAP = 4, BG = [0x1a, 0x22, 0x30];
const rows = IDS.map((id) => { const F = frames(id); return [F[4], F[7], null, F[0], F[2], F[9], F[11], F[13]]; });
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
