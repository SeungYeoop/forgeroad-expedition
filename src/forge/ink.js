// 외곽선 (2026-12-02): 먼저 봐야 할 것일수록 선이 진하다
//   주인공 · 적 = 거의 검은 진한 선 / 풀 · 돌 같은 소품 = 자기 재질의 가장 어두운 색, 땅에 닿는 아랫선만 두 도트 / 바닥 = 선 없음
//   안쪽 선은 바깥보다 가볍게. 바깥은 "어두운 색"이 아니라 투명한 가장자리에서 찾는다 (눈 · 입이 지워지지 않게)
//   버퍼 형식: Uint32 = A<<24 | B<<16 | G<<8 | R. DOM 없이 픽셀만 만진다 (작업 스레드에서도 돈다)
const R = (v) => v & 255, G = (v) => (v >> 8) & 255, B = (v) => (v >> 16) & 255, lum = (v) => R(v) * 0.3 + G(v) * 0.59 + B(v) * 0.11;
const pack = (r, g, b) => (0xff000000 | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
const DARK = 46, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// 스스로 빛나는 색(불 · 눈빛 · 마법): 선을 두르지 않는다
const glow = (v) => { const mx = Math.max(R(v), G(v), B(v)), mn = Math.min(R(v), G(v), B(v)); return mx > 190 && (mx - mn) / mx > 0.5; };
export function inkActor(fr, w, h) {
  // 가장자리 반투명 칸을 없앤다 (유리 날개 같은 넓은 반투명은 그대로)
  for (let i = 0; i < fr.length; i++) { const a = fr[i] >>> 24; a && a < 24 ? (fr[i] = 0) : a > 208 && a < 255 && (fr[i] = (fr[i] | 0xff000000) >>> 0); }
  const src = fr.slice();
  // 바깥 빈 칸만 '바깥'이다: 그물 날개처럼 안에 갇힌 구멍에는 선을 긋지 않는다
  const out = new Uint8Array(w * h), st = [];
  const put = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; if (out[i] || src[i] >>> 24) return; out[i] = 1; st.push(i); };
  for (let x = 0; x < w; x++) put(x, 0), put(x, h - 1);
  for (let y = 0; y < h; y++) put(0, y), put(w - 1, y);
  while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; for (const [a, b] of N4) put(x + a, y + b); }
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h || out[y * w + x] ? 0 : 1), kind = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = src[y * w + x];
    if (v >>> 24 !== 255) continue;
    const edge = N4.some(([a, b]) => !A(x + a, y + b));
    kind[y * w + x] = edge ? 1 : lum(v) < DARK ? 2 : 0;
  }
  // 바깥선: 가장자리 픽셀이 이미 어두우면 거의 검게, 밝으면(선이 없는 곳) 바깥 빈 칸에 긋는다
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (kind[i] !== 1 || glow(src[i])) continue;
    const v = src[i];
    if (lum(v) < 74) fr[i] = pack(R(v) * 0.2 + 8, G(v) * 0.18 + 5, B(v) * 0.2 + 11);
    else for (const [a, b] of N4) {
      const X = x + a, Y = y + b;
      if (X < 0 || Y < 0 || X >= w || Y >= h || !out[Y * w + X]) continue;
      fr[Y * w + X] = pack(R(v) * 0.1 + 9, G(v) * 0.09 + 6, B(v) * 0.1 + 12);
    }
  }
  // 안쪽 선: 바깥선에 이어진 어두운 줄만 한 단 밝게. 따로 떨어진 어두운 덩이(눈 · 입 · 무늬)는 그대로
  const seen = new Uint8Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (kind[s] !== 2 || seen[s]) continue;
    const list = [s];
    let touch = !1;
    seen[s] = 1;
    for (let k = 0; k < list.length; k++) {
      const x = list[k] % w, y = (list[k] / w) | 0;
      for (const [a, b] of N4) {
        const X = x + a, Y = y + b;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        kind[j] === 1 && (touch = !0);
        kind[j] === 2 && !seen[j] && ((seen[j] = 1), list.push(j));
      }
    }
    if (!touch || list.length < 6) continue;
    for (const j of list) {
      const x = j % w, y = (j / w) | 0;
      let n = 0, r = 0, g = 0, b = 0;
      for (const [a, c] of N4) { const X = x + a, Y = y + c; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = src[Y * w + X]; if (q >>> 24 === 255 && kind[Y * w + X] === 0 && !glow(q)) n++, (r += R(q)), (g += G(q)), (b += B(q)); }
      // 양옆에 밝은 면이 있는 줄만 (넓은 어두운 면은 그늘이다)
      if (n < 2) continue;
      const v = src[j];
      fr[j] = pack(R(v) * 0.6 + (r / n) * 0.22, G(v) * 0.6 + (g / n) * 0.22, B(v) * 0.6 + (b / n) * 0.22);
    }
  }
}
// 검사: 가장자리 반투명 칸 수 · 가장자리 어두운 선 비율
export function inkCheck(fr, w, h) {
  let semi = 0, edge = 0, ink = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = fr[y * w + x], a = v >>> 24;
    if (!a) continue;
    if (!N4.some(([p, q]) => x + p < 0 || y + q < 0 || x + p >= w || y + q >= h || !(fr[(y + q) * w + x + p] >>> 24))) continue;
    if (a < 255) { semi++; continue; }
    if (glow(v)) continue;
    edge++;
    lum(v) < 40 && ink++;
  }
  return { semi, edge, ink };
}
