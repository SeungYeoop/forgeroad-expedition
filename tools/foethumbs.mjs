// 몬스터 썸네일 한 장 그림 만들기 (빌드 전에 돈다): 모든 몬스터 · 보스의 대기 첫 장을 36칸에 맞춰 public/foethumbs/에 — 테스트 모드 목록이 굽기를 기다리지 않게
//   node --import ./tools/json-hook.mjs tools/foethumbs.mjs   (npm run build가 먼저 부른다 · 결과는 git에 넣지 않음)
//   칸 맞추기는 testpanel.js fit()과 같다: 투명 둘레를 자르고, 크면 줄이고(평균), 작으면 정수배로 키워 가운데
import fs from "node:fs";
import os from "node:os";
import zlib from "node:zlib";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BOX = 36, COLS = 20;
const imp = (p) => import(pathToFileURL(resolve(ROOT, p)).href);

// 그림 코드 지문 (core.js foeArtHash와 같은 셈 — dev에서 그림을 고친 몬스터만 다시 굽게)
function hashStr(t) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

if (!isMainThread) {
  // 일꾼: 맡은 몬스터의 대기 첫 장
  const { MODELS } = await imp("src/forge/foes/models.js");
  const { renderFrame } = await imp("src/forge/foes/sheet.js");
  const out = [];
  const warn = console.warn;
  console.warn = () => {};
  for (const id of workerData.ids) {
    const s = MODELS[id], nm = s.anims.idle ? "idle" : Object.keys(s.anims)[0];
    let buf = null;
    try {
      buf = renderFrame(s, id, nm, 0, s.anims[nm][0]);
    } catch (e) {
      buf = null;
    }
    out.push({ id, fw: s.fw, fh: s.fh, buf, h: hashStr(String(s.model ?? s.px) + JSON.stringify(s.anims ?? {})) });
  }
  console.warn = warn;
  parentPort.postMessage(out);
} else {
  const t0 = Date.now();
  const { MODELS } = await imp("src/forge/foes/models.js");
  const ids = Object.keys(MODELS).filter((id) => MODELS[id].model || MODELS[id].px);
  // 무거운 것(보스)이 한 일꾼에 몰리지 않게 번갈아 나눈다
  const n = Math.max(1, Math.min(8, os.cpus().length - 1)), parts = Array.from({ length: n }, () => []);
  ids.forEach((id, i) => parts[i % n].push(id));
  const res = (await Promise.all(parts.map((p) => new Promise((ok, bad) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { ids: p } });
    w.once("message", ok), w.once("error", bad);
  })))).flat();
  // 칸에 맞추기
  const rows = Math.ceil(res.length / COLS), W = COLS * BOX, H = rows * BOX, atlas = new Uint8Array(W * H * 4), map = {};
  res.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  res.forEach((r, i) => {
    if (!r.buf) return;
    const px = new Uint8Array(r.buf.buffer, r.buf.byteOffset, r.buf.byteLength), w = r.fw, h = r.fh;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 8) (x < x0 && (x0 = x), x > x1 && (x1 = x), y < y0 && (y0 = y), y > y1 && (y1 = y));
    if (x1 < 0) return;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    let s = Math.min(BOX / bw, BOX / bh);
    s = s >= 1 ? Math.floor(s) : s;
    const dw = Math.round(bw * s), dh = Math.round(bh * s), ox = Math.round((BOX - dw) / 2), oy = Math.round((BOX - dh) / 2);
    const cx = (i % COLS) * BOX, cy = Math.floor(i / COLS) * BOX;
    for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
      // 원본에서 이 칸이 덮는 범위 (키울 때는 한 점, 줄일 때는 평균 — 알파를 곱해 섞음)
      const sx0 = x0 + x / s, sy0 = y0 + y / s, sx1 = x0 + (x + 1) / s, sy1 = y0 + (y + 1) / s;
      let r0 = 0, g0 = 0, b0 = 0, a0 = 0, c = 0;
      for (let yy = Math.floor(sy0); yy < Math.max(Math.floor(sy0) + 1, Math.ceil(sy1)); yy++) for (let xx = Math.floor(sx0); xx < Math.max(Math.floor(sx0) + 1, Math.ceil(sx1)); xx++) {
        const k = (yy * w + xx) * 4, a = px[k + 3];
        (r0 += px[k] * a), (g0 += px[k + 1] * a), (b0 += px[k + 2] * a), (a0 += a), c++;
      }
      const o = ((cy + oy + y) * W + cx + ox + x) * 4;
      if (a0 > 0) (atlas[o] = r0 / a0), (atlas[o + 1] = g0 / a0), (atlas[o + 2] = b0 / a0), (atlas[o + 3] = a0 / c);
    }
    map[r.id] = [i, r.h];
  });
  fs.mkdirSync(resolve(ROOT, "public/foethumbs"), { recursive: true });
  fs.writeFileSync(resolve(ROOT, "public/foethumbs/foethumbs.png"), png(W, H, atlas));
  fs.writeFileSync(resolve(ROOT, "public/foethumbs/foethumbs.json"), JSON.stringify({ box: BOX, cols: COLS, at: Date.now(), map }));
  console.log(`foethumbs: ${Object.keys(map).length}/${ids.length} · ${W}×${H} · 일꾼 ${n} · ${((Date.now() - t0) / 1000).toFixed(1)}초`);
}

// PNG (RGBA 8비트, 필터 없음)
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4), tb = Buffer.from(type), cr = Buffer.alloc(4); len.writeUInt32BE(data.length); cr.writeUInt32BE(crc(Buffer.concat([tb, data]))); return Buffer.concat([len, tb, data, cr]); };
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(w, 0), ih.writeUInt32BE(h, 4), (ih[8] = 8), (ih[9] = 6);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
