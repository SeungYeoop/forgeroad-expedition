// 하는 일: 공용 덮개 그림(지하 동굴 · 높은 하늘 · 구름 띠)을 픽셀로 계산한다 — 화면 없이 돌아 뒤 스레드(bgworker.js)에서 그린다
import * as G3 from "./bg3d.js";
import { caveBack } from "./bgzones.js";
const mixc = (a, b, t) => { const g = (k) => Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t); return (g(16) << 16) | (g(8) << 8) | g(0); };
const out = (key, w, h, B) => ({ key, w, h, data: B.toData() });

// 지하 덮개 (거점 화풍): 동굴 구역 배경과 같은 붓 — 입술진 천장·바닥, 돌기둥, 종유석·석순, 겹 사이 안개
//   세로로도 이어 붙으므로(위·아래 끝은 어둠) 520px 한 장을 반복한다
function cave() {
  const CB = G3.buffer(640, 520, !0);
  caveBack(CB, 0x3c343a, 777, { warm: 0xd8c4a4, n: 2, ceil: 150, floor: 360 });
  return [out("dp_cave", 640, 520, CB)];
}
function day() {
  // 높은 하늘 (거점 화풍): 옅은 하늘색 → 따뜻한 아래, 왼쪽 위 큰 해 번짐, 높이장 뭉게구름
  const DB = G3.buffer(640, 360, !0);
  for (let y = 0; y < 360; y++) {
    const t = y / 359, col = t < 0.55 ? mixc(0x16164e, 0x38408e, t / 0.55) : mixc(0x38408e, 0x8a7cc0, (t - 0.55) / 0.45);
    for (let x0 = 0; x0 < 640; x0++) DB.put(x0, y, col);
  }
  for (let y = 0; y < 360; y++) for (let x0 = 0; x0 < 640; x0++) { const d = Math.hypot(x0 - 120, (y - 70) * 1.1) / 300; d < 1 && DB.put(x0, y, 0x8aa0f0, Math.round(120 * (1 - d) ** 2.2)); }
  for (let i = 0; i < 150; i++) DB.put((i * 397) % 640, (i * i * 13 + i * 71) % 230, i % 4 ? 0xe8ecff : 0xb0f0ff, 90 + ((i * 53) % 160));
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 0.618 + 0.2) % 1) * 640, cy = 60 + ((i * 0.41) % 1) * 190, s = 0.9 + ((i * 0.53) % 1) * 1.2;
    for (const ox of [-640, 0, 640]) G3.cloud(DB, cx + ox, cy, s, 0x7c82cc, 0x34367c, 190, 700 + i);
  }
  // 뭉게구름 띠 (거점 화풍): 높이장 구름을 겹겹이 — 위는 햇빛 받은 크림색, 아래는 하늘빛 그늘로 풀린다
  const w = 640, h = 120, CB = G3.buffer(w, h, !0);
  for (let i = 0; i < 16; i++) {
    const cx = ((i * 0.618) % 1) * w, cy = 52 + (i % 3) * 14 + ((i * 37) % 11), s = 0.75 + ((i * 53) % 10) / 14;
    for (const ox of [-w, 0, w]) G3.cloud(CB, cx + ox, cy, s, 0xc4c6f2, 0x5058a4, 255, 300 + i);
  }
  for (let y = 84; y < h; y++) for (let x = 0; x < w; x++) CB.put(x, y, y > 100 ? 0x6a72bc : 0x9ea4dc, Math.round(255 * Math.min(1, (y - 84) / 20)));
  return [out("dp_day", 640, 360, DB), out("dp_cloud", w, h, CB)];
}
export const coverArt = (kind) => (kind === "cave" ? cave() : day());
