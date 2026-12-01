// 타이틀 로고 그림 보기: node --import ./tools/json-hook.mjs tools/logopng.mjs shots/logo.png [배율=3]
import fs from "node:fs";
import zlib from "node:zlib";
import { logoData, LW, LH } from "../src/forge/titlelogo.js";
const out = process.argv[2] ?? "shots/logo.png", Z = +(process.argv[3] ?? 3), { data } = logoData();
const W = LW * Z, H = LH * Z, raw = Buffer.alloc((W * 3 + 1) * H), bg = (y) => [58 + y * 0.35, 56 + y * 0.25, 110];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sy = (y / Z) | 0, i = (sy * LW + ((x / Z) | 0)) * 4, a = data[i + 3] / 255, b = bg(sy); for (let k = 0; k < 3; k++) raw[y * (W * 3 + 1) + 1 + x * 3 + k] = data[i + k] * a + b[k] * (1 - a); }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); const l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([l, b, e]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
