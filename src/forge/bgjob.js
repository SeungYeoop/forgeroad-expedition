// 구역 배경 한 벌을 계산한다 (DOM 없음): 뒤 스레드(bgworker.js)와 미리 굽기(tools/bake.mjs)가 같이 쓴다
import { paintLayer3d, paintSky3d } from "./bgnew.js";
import { scapeData } from "./scape.js";

const rgba = (c, a) => ((a & 255) << 24) | ((c & 255) << 16) | (((c >> 8) & 255) << 8) | ((c >> 16) & 255);
// 엔진 픽셀 버퍼(ht)와 같은 방식으로 섞어 칠하는 가짜 버퍼
function fake(w, h) {
  const buf = new Uint32Array(w * h);
  return {
    w, h, buf,
    px(x, y, c, a = 255) {
      x = Math.round(x), y = Math.round(y);
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const i = y * w + x;
      if (a >= 255) return void (buf[i] = rgba(c, 255) >>> 0);
      const o0 = buf[i], oa = (o0 >>> 24) & 255;
      if (oa === 0) return void (buf[i] = rgba(c, a) >>> 0);
      const t = a / 255;
      const r = Math.round((o0 & 255) * (1 - t) + ((c >> 16) & 255) * t), g = Math.round(((o0 >> 8) & 255) * (1 - t) + ((c >> 8) & 255) * t), b = Math.round(((o0 >> 16) & 255) * (1 - t) + (c & 255) * t);
      buf[i] = (((Math.min(255, oa + a) & 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
    },
  };
}
function rng(seed) {
  let s = seed >>> 0 || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, int: (a, b) => a + Math.floor(next() * (b - a + 1)), range: (a, b) => a + next() * (b - a), chance: (p) => next() < p };
}
// 하늘 · 세 겹 (로딩 화면이 먼저 쓴다)
export function bgRaw({ pal, id, w, h, sh, seed }) {
  const sky = fake(w, sh);
  paintSky3d(sky, pal, w, sh);
  return { sky: sky.buf, raw: [0, 1, 2].map((l) => { const T = fake(w, h); paintLayer3d(T, l, pal, rng(seed + l * 7919), id); return T.buf; }) };
}
// 구역 색을 입힌 겹 (raw를 이어 칠한다 — 먼저 베껴 보낸 뒤에)
export const bgScape = ({ m, w, h }, raw) => (m ? scapeData(m, raw.map((b) => new Uint8ClampedArray(b.buffer)), w, h) : null);
