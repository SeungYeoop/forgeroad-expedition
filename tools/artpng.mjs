// 그림 함수를 브라우저 없이 PNG로: node --import ./tools/json-hook.mjs tools/artpng.mjs <모듈> <함수> <out.png> [배율] [배경색]
import fs from "node:fs";
import zlib from "node:zlib";
const mkCtx = (cv) => ({
  createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
  putImageData: (im) => (cv.img = im),
});
const mkCv = () => { const c = { width: 0, height: 0 }; c.getContext = () => mkCtx(c); return c; };
globalThis.document = { createElement: mkCv };
const [mod, fn, out, sc = "2", bg = ""] = process.argv.slice(2);
const M = await import(new URL("../" + mod, import.meta.url));
let cv;
const scene = { textures: { exists: () => false, get: () => ({ add() {} }), createCanvas: (k, w, h) => { cv = mkCv(); cv.width = w; cv.height = h; cv.refresh = () => {}; return cv; } } };
const r = M[fn](scene);
if (r?.c) cv = r.c;
const { width: w, height: h, data: d } = cv.img, S = Number(sc), W = w * S, H = h * S, b = bg ? parseInt(bg, 16) : 0x9ab0b8;
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (Math.floor(y / S) * w + Math.floor(x / S)) * 4, a = d[i + 3] / 255, o = y * (W * 3 + 1) + 1 + x * 3;
  for (let k = 0; k < 3; k++) raw[o + k] = Math.round(d[i + k] * a + ((b >> (16 - k * 8)) & 255) * (1 - a));
}
const crcT = [...Array(256)].map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (bf) => { let c = ~0 >>> 0; for (const x of bf) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const ch = (t, dt) => { const l = Buffer.alloc(4); l.writeUInt32BE(dt.length); const td = Buffer.concat([Buffer.from(t), dt]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", ih), ch("IDAT", zlib.deflateSync(raw)), ch("IEND", Buffer.alloc(0))]));
console.log(out, w, h);
