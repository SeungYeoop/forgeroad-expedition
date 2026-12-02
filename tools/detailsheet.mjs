// 잔디테일 그림 모아 보기: node tools/detailsheet.mjs out.png [floor|ceil|inc|wall] [배율]
import { ART, art } from "../src/forge/detailart.js";
import { savePNG } from "./png.mjs";
const [out = "detail.png", kind = "floor", scS = "3"] = process.argv.slice(2), sc = +scS, N = 4, names = Object.keys(ART[kind]);
const big = kind === "wall", CW = big ? 100 : 64, CH = big ? 100 : kind === "ceil" ? 70 : 48, per = big ? 2 : 4, cols = (big ? 8 : 12) / 1, W = CW * cols, rows = Math.ceil((names.length * per) / cols), H = CH * rows;
const K = { key: "s", top: 0x6aaf48, hi: 0xb6e070, stone: 0x8c8678, soil: 0x6a4e36, acc: 0xffe08a, wb: 0x4a4650, wd: 0x2a2630, wl: 0x6a6670 }, o = { c: [0x60d0ff, 0xc080ff, 0xffb040], id: "x" };
const img = new Uint8Array(W * sc * H * sc * 4);
for (let i = 0; i < img.length; i += 4) (img[i] = big ? 74 : 60), (img[i + 1] = big ? 70 : 70), (img[i + 2] = big ? 80 : 96), (img[i + 3] = 255);
names.forEach((n, q) => { for (let v = 0; v < per; v++) { const i = q * per + v, s = art(kind, n, v, K, o), ox = (i % cols) * CW + CW / 2 - s.ax, oy = Math.floor(i / cols) * CH + (kind === "floor" ? CH - 4 : kind === "ceil" ? 3 : CH / 2) - s.ay; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.c[y * s.w + x]; if (c < 0) continue; for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) { const X = (ox + x) * sc + b, Y = (oy + y) * sc + a; if (X < 0 || Y < 0 || X >= W * sc || Y >= H * sc) continue; const k = (Y * W * sc + X) * 4; img[k] = c >> 16, img[k + 1] = (c >> 8) & 255, img[k + 2] = c & 255; } } } });
savePNG(out, W * sc, H * sc, img);
console.log(names.join(" "));
