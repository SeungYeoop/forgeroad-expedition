// 앱(PWA) 아이콘 굽기: 타이틀 로고의 달과 나무 + 밤하늘 → public/icon-*.png — node tools/appicon.mjs
import fs from "node:fs";
import zlib from "node:zlib";
import { logoData, LW, LH } from "../src/forge/titlelogo.js";
const { data } = logoData(true);
const crc = (b) => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// n도트짜리 정사각 그림 (cy = 로고에서 가운데로 올 높이)
function art(n, cy) {
  const px = new Float32Array(n * n * 3), x0 = Math.round(LW / 2 - n / 2), y0 = Math.round(cy - n / 2);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const t = Math.min(1, Math.max(0, Math.floor((y / n) * 10 + (bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16) / 10));
    let c = mix([20, 20, 62], [66, 62, 138], t);
    const h = Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 0;
    h % 331 === 0 && (c = mix(c, [225, 232, 255], 0.75));
    const lx = x + x0, ly = y + y0;
    if (ly < 0) { // 로고 그림 위 끝에서 잘린 달무리를 이어 그린다 (titlelogo.js와 같은 식)
      const d = Math.hypot(lx - LW / 2, ly - 45) - 41, v = Math.exp(-d / 15) * 0.5 + (Math.abs(d - 13) < 0.8 ? 0.16 : 0);
      c = mix(c, [184, 200, 255], Math.max(0, Math.floor(v * 14 + ((bayer[(ly & 3) * 4 + (lx & 3)] + 0.5) / 16 - 0.5) * 0.9 + 0.5) / 14));
    }
    if (lx >= 0 && ly >= 0 && lx < LW && ly < LH) { const i = (ly * LW + lx) * 4; c = mix(c, [data[i], data[i + 1], data[i + 2]], data[i + 3] / 255); }
    px.set(c, (y * n + x) * 3);
  }
  return px;
}
// 넓이 평균으로 크기 맞추기 (정수배면 도트가 그대로 또렷하다)
function png(file, n, cy, S) {
  const px = art(n, cy), raw = Buffer.alloc((S * 3 + 1) * S), k = n / S;
  for (let Y = 0; Y < S; Y++) for (let X = 0; X < S; X++) {
    const s = [0, 0, 0];
    for (let y = Math.floor(Y * k); y < Math.min(n, (Y + 1) * k); y++) for (let x = Math.floor(X * k); x < Math.min(n, (X + 1) * k); x++) {
      const w = (Math.min(y + 1, (Y + 1) * k) - Math.max(y, Y * k)) * (Math.min(x + 1, (X + 1) * k) - Math.max(x, X * k));
      for (let c = 0; c < 3; c++) s[c] += px[(y * n + x) * 3 + c] * w;
    }
    for (let c = 0; c < 3; c++) raw[Y * (S * 3 + 1) + 1 + X * 3 + c] = Math.round(s[c] / (k * k));
  }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(S, 0); ih.writeUInt32BE(S, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}
for (const S of [180, 192, 512]) png("public/icon-" + S + ".png", 128, 60, S);
png("public/icon-mask.png", 171, 60, 512); // 안드로이드가 동그랗게 잘라도 나무가 안 잘리게 여백을 더 둔다
