// 배경 도트 맞추기 (⑥ 6-3, 2026-12-05): 배경 겹을 앞 지형처럼 또렷한 도트로
//   - 겹마다 색 수를 줄인다 (하늘 24 · 먼 산 12 · 가운데 16 · 가까운 줄 20): 겹 색으로 k-평균
//   - 부드러운 그러데이션은 가까운 두 색 사이를 4×4 점 섞기로 (두 색 경계 근처에만)
//   - 반투명 가장자리를 없앤다 (산 뒤 달이 비치지 않게). 안개 · 빛 번짐 · 빛줄기는 여기를 거치지 않는다
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const lum = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;
export function palette(D, n, step = 7) {
  // 같은 색은 한 번만 세고 개수(p[3])를 곱한다 — 결과는 그대로, 몇 배 빠르다 (12/19)
  const U = new Map();
  let total = 0;
  for (let i = 0; i < D.length; i += 4 * step) {
    if (D[i + 3] <= 127) continue;
    const k = (D[i] << 16) | (D[i + 1] << 8) | D[i + 2], u = U.get(k);
    total++;
    u ? u[3]++ : U.set(k, [D[i], D[i + 1], D[i + 2], 1]);
  }
  if (!total) return [];
  const S = [...U.values()];
  for (const p of S) p[4] = lum(p[0], p[1], p[2]);
  S.sort((a, b) => a[4] - b[4]);
  const C = [];
  for (let k = 0, i = 0, run = S[0][3]; k < n; k++) {
    const want = Math.min(total - 1, Math.floor(((k + 0.5) / n) * total));
    while (run <= want) run += S[++i][3];
    C.push([S[i][0], S[i][1], S[i][2]]);
  }
  const acc = new Float64Array(n * 4);
  for (let it = 0; it < 8; it++) {
    acc.fill(0);
    for (const p of S) {
      let bi = 0, bd = 1e9;
      for (let k = 0; k < n; k++) {
        const c = C[k], dr = p[0] - c[0], dg = p[1] - c[1], db = p[2] - c[2], d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
        d < bd && ((bd = d), (bi = k));
      }
      const o = bi * 4, w = p[3];
      (acc[o] += p[0] * w), (acc[o + 1] += p[1] * w), (acc[o + 2] += p[2] * w), (acc[o + 3] += w);
    }
    for (let k = 0; k < n; k++) {
      const o = k * 4;
      acc[o + 3] && (C[k] = [acc[o] / acc[o + 3], acc[o + 1] / acc[o + 3], acc[o + 2] / acc[o + 3]]);
    }
  }
  return C.map((c) => c.map(Math.round));
}
// 그림판(ImageData의 data) 하나를 n색 도트로. o.alpha: 반투명을 0/255로 (기본 참)
export function pixelizeData(D, w, h, n, o = {}) {
  const C = palette(D, n);
  if (!C.length) return;
  const cut = o.alpha !== !1, mixK = o.mix ?? 1;
  const cache = new Map();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (D[i + 3] === 0) continue;
      if (cut) {
        if (D[i + 3] < 128) {
          D[i + 3] = 0;
          continue;
        }
        D[i + 3] = 255;
      }
      const key = ((D[i] >> 2) << 12) | ((D[i + 1] >> 2) << 6) | (D[i + 2] >> 2);
      let pr = cache.get(key);
      if (!pr) {
        let a = 0, ad = 1e9, b = 0, bd = 1e9;
        for (let k = 0; k < C.length; k++) {
          const c = C[k], dr = D[i] - c[0], dg = D[i + 1] - c[1], db = D[i + 2] - c[2], d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
          if (d < ad) (b = a), (bd = ad), (a = k), (ad = d);
          else if (d < bd) (b = k), (bd = d);
        }
        const t = Math.sqrt(ad) / Math.max(1e-6, Math.sqrt(ad) + Math.sqrt(bd)); // 0 ~ 0.5
        pr = [a, b, t];
        cache.set(key, pr);
      }
      // 두 색 경계 근처(t > 0.3)만 점으로 섞는다
      const th = (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16, use = pr[2] > 0.3 && (pr[2] - 0.3) * 2.5 * mixK > th ? pr[1] : pr[0];
      const c = C[use];
      (D[i] = c[0]), (D[i + 1] = c[1]), (D[i + 2] = c[2]);
    }
}
export function pixelizeCanvas(cv, n, o) {
  const g = cv.getContext("2d", { willReadFrequently: !0 }), I = g.getImageData(0, 0, cv.width, cv.height);
  pixelizeData(I.data, cv.width, cv.height, n, o);
  g.putImageData(I, 0, 0);
  return cv;
}
