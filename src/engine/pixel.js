// 도트 그림판(PixelCanvas) · 색 섞기 · 텍스처 등록 도구
import { defField } from "./consts.js";

export class PixelCanvas {
  constructor(S, T) {
    defField(this, "w");
    defField(this, "h");
    defField(this, "buf");
    defField(this, "img");
    ((this.w = S), (this.h = T), (this.img = new ImageData(S, T)), (this.buf = new Uint32Array(this.img.data.buffer)));
  }
  static rgba(S, T = 255) {
    return ((T & 255) << 24) | ((S & 255) << 16) | (((S >> 8) & 255) << 8) | ((S >> 16) & 255);
  }
  px(S, T, C, E = 255) {
    if (((S = Math.round(S)), (T = Math.round(T)), S < 0 || T < 0 || S >= this.w || T >= this.h)) return;
    if (E >= 255) {
      this.buf[T * this.w + S] = PixelCanvas.rgba(C, 255) >>> 0;
      return;
    }
    const R = T * this.w + S,
      h = this.buf[R],
      m = (h >>> 24) & 255;
    if (m === 0) {
      this.buf[R] = PixelCanvas.rgba(C, E) >>> 0;
      return;
    }
    const t = h & 255,
      a = (h >> 8) & 255,
      v = (h >> 16) & 255,
      o = E / 255,
      n = Math.round(t * (1 - o) + ((C >> 16) & 255) * o),
      i = Math.round(a * (1 - o) + ((C >> 8) & 255) * o),
      e = Math.round(v * (1 - o) + (C & 255) * o);
    this.buf[R] = ((Math.max(m, E) << 24) | (e << 16) | (i << 8) | n) >>> 0;
  }
  get(S, T) {
    return S < 0 || T < 0 || S >= this.w || T >= this.h ? 0 : this.buf[T * this.w + S];
  }
  alphaAt(S, T) {
    return (this.get(S, T) >>> 24) & 255;
  }
  clearPx(S, T) {
    S >= 0 && T >= 0 && S < this.w && T < this.h && (this.buf[T * this.w + S] = 0);
  }
  rect(S, T, C, E, R, h = 255) {
    ((S = Math.round(S)), (T = Math.round(T)));
    for (let m = 0; m < E; m++) for (let t = 0; t < C; t++) this.px(S + t, T + m, R, h);
  }
  ellipse(S, T, C, E, R, h = 255) {
    if (C <= 0 || E <= 0) {
      this.px(S, T, R, h);
      return;
    }
    for (let m = -Math.ceil(E); m <= Math.ceil(E); m++)
      for (let t = -Math.ceil(C); t <= Math.ceil(C); t++)
        (t * t) / (C * C) + (m * m) / (E * E) <= 1 && this.px(S + t, T + m, R, h);
  }
  circle(S, T, C, E, R = 255) {
    this.ellipse(S, T, C, C, E, R);
  }
  ring(S, T, C, E, R, h = 255) {
    for (let m = -Math.ceil(C); m <= Math.ceil(C); m++)
      for (let t = -Math.ceil(C); t <= Math.ceil(C); t++) {
        const a = Math.sqrt(t * t + m * m);
        a <= C && a > C - E && this.px(S + t, T + m, R, h);
      }
  }
  line(S, T, C, E, R, h = 255) {
    ((S = Math.round(S)), (T = Math.round(T)), (C = Math.round(C)), (E = Math.round(E)));
    const m = Math.abs(C - S),
      t = -Math.abs(E - T),
      a = S < C ? 1 : -1,
      v = T < E ? 1 : -1;
    let o = m + t;
    for (let n = 0; n < 1e3 && (this.px(S, T, R, h), !(S === C && T === E)); n++) {
      const i = 2 * o;
      (i >= t && ((o += t), (S += a)), i <= m && ((o += m), (T += v)));
    }
  }
  thickLine(S, T, C, E, R, h) {
    const m = Math.max(1, Math.hypot(C - S, E - T));
    for (let t = 0; t <= m; t++) {
      const a = S + ((C - S) * t) / m,
        v = T + ((E - T) * t) / m;
      this.circle(a, v, R / 2, h);
    }
  }
  poly(S, T, C = 255) {
    let E = 1 / 0,
      R = -1 / 0;
    for (const h of S) ((E = Math.min(E, h[1])), (R = Math.max(R, h[1])));
    for (let h = Math.floor(E); h <= Math.ceil(R); h++) {
      const m = [];
      for (let t = 0; t < S.length; t++) {
        const [a, v] = S[t],
          [o, n] = S[(t + 1) % S.length];
        ((v <= h + 0.5 && n > h + 0.5) || (n <= h + 0.5 && v > h + 0.5)) &&
          m.push(a + ((h + 0.5 - v) * (o - a)) / (n - v));
      }
      m.sort((t, a) => t - a);
      for (let t = 0; t + 1 < m.length; t += 2)
        for (let a = Math.round(m[t]); a < Math.round(m[t + 1]); a++) this.px(a, h, T, C);
    }
  }
  outline(S = 1314328, T = !1) {
    const C = [];
    for (let E = 0; E < this.h; E++)
      for (let R = 0; R < this.w; R++) {
        if (this.alphaAt(R, E) > 0) continue;
        (this.alphaAt(R - 1, E) > 100 ||
          this.alphaAt(R + 1, E) > 100 ||
          this.alphaAt(R, E - 1) > 100 ||
          this.alphaAt(R, E + 1) > 100 ||
          (T &&
            (this.alphaAt(R - 1, E - 1) > 100 ||
              this.alphaAt(R + 1, E + 1) > 100 ||
              this.alphaAt(R + 1, E - 1) > 100 ||
              this.alphaAt(R - 1, E + 1) > 100))) &&
          C.push(R, E);
      }
    for (let E = 0; E < C.length; E += 2) this.px(C[E], C[E + 1], S);
  }
  rimLight(S, T = 0.35) {
    const C = this.buf.slice();
    for (let E = 1; E < this.h; E++)
      for (let R = 0; R < this.w; R++) {
        const h = C[E * this.w + R];
        if (h >>> 24 < 200) continue;
        if (!(C[(E - 1) * this.w + R] >>> 24)) {
          const t = h & 255,
            a = (h >> 8) & 255,
            v = (h >> 16) & 255,
            o = (S >> 16) & 255,
            n = (S >> 8) & 255,
            i = S & 255,
            e = Math.round(t + (o - t) * T),
            r = Math.round(a + (n - a) * T),
            l = Math.round(v + (i - v) * T);
          this.buf[E * this.w + R] = ((255 << 24) | (l << 16) | (r << 8) | e) >>> 0;
        }
      }
  }

  flipX() {
    const S = new PixelCanvas(this.w, this.h);
    for (let T = 0; T < this.h; T++)
      for (let C = 0; C < this.w; C++) S.buf[T * this.w + (this.w - 1 - C)] = this.buf[T * this.w + C];
    return S;
  }
  toCanvas() {
    const S = document.createElement("canvas");
    return ((S.width = this.w), (S.height = this.h), S.getContext("2d").putImageData(this.img, 0, 0), S);
  }
  blitTo(S, T, C) {
    S.putImageData(this.img, T, C);
  }
  drawCanvas(S, T, C) {
    for (let E = 0; E < S.h; E++)
      for (let R = 0; R < S.w; R++) {
        const h = S.buf[E * S.w + R],
          m = h >>> 24;
        if (m === 0) continue;
        const t = T + R,
          a = C + E;
        t < 0 ||
          a < 0 ||
          t >= this.w ||
          a >= this.h ||
          (m === 255
            ? (this.buf[a * this.w + t] = h)
            : this.px(t, a, ((h & 255) << 16) | (((h >> 8) & 255) << 8) | ((h >> 16) & 255), m));
      }
  }
}

export function shade(A, S) {
  let T = (A >> 16) & 255,
    C = (A >> 8) & 255,
    E = A & 255;
  return (
    S >= 0
      ? ((T += (255 - T) * S), (C += (255 - C) * S), (E += (255 - E) * S))
      : ((T *= 1 + S), (C *= 1 + S), (E *= 1 + S)),
    (Math.round(T) << 16) | (Math.round(C) << 8) | Math.round(E)
  );
}

export function mixColor(A, S, T) {
  const C = ((A >> 16) & 255) * (1 - T) + ((S >> 16) & 255) * T,
    E = ((A >> 8) & 255) * (1 - T) + ((S >> 8) & 255) * T,
    R = (A & 255) * (1 - T) + (S & 255) * T;
  return (Math.round(C) << 16) | (Math.round(E) << 8) | Math.round(R);
}

const OUTLINE_COL = 1314328;

export function addSheet(A, S, T, C, E) {
  A.textures.exists(S) && A.textures.remove(S);
  const R = T.length,
    h = document.createElement("canvas");
  ((h.width = C * R), (h.height = E));
  const m = h.getContext("2d");
  T.forEach((a, v) => a.blitTo(m, v * C, 0));
  const t = A.textures.addCanvas(S, h);
  return (T.forEach((a, v) => t.add(v, 0, v * C, 0, C, E)), t);
}

export function addTex(A, S, T) {
  return (A.textures.exists(S) && A.textures.remove(S), A.textures.addCanvas(S, T.toCanvas()));
}

export function makeFrames(A, S, T, C, E = OUTLINE_COL) {
  const R = [];
  for (let h = 0; h < A; h++) {
    const m = new PixelCanvas(S, T);
    (C(m, h), E !== null && m.outline(E), R.push(m));
  }
  return R;
}
