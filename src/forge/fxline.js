// 선으로 그리는 이펙트에 구운 띠 그림(pixelfx, tools/fxart/strip.js)을 씌운다: 칼빛 · 베기 줄 · 광선 · 사슬 · 밧줄 · 고리
//   g(sc) = sc.add.graphics() 자리에 그대로 쓴다: 그은 선이 색에 맞는 띠로 그려진다 — 잿빛 쇠 = 사슬 · 갈색 = 밧줄 · 그 밖 = 빛줄기 · 짙은 선(테두리)과 칠은 예전 그대로
//   ribbon(g, P, name, pal, u) = 가운데 줄 P[{x, y, nx, ny, w}]에 띠 하나 (skillfx.js 칼빛). 그림이 아직 없으면 false → 부르는 쪽이 예전대로
import * as FXP from "./fxp.js";
import * as FXT from "./fxtier.js";
import * as TP from "./tierpow.js";

const hy = Math.hypot;
let CALC = null, TINT = null;
export function bindFxLine(Phaser) { CALC = Phaser.GameObjects.GetCalcMatrix, TINT = Phaser.Renderer.WebGL.Utils.getTintAppendFloatAlpha; }
// 속성 5단계 [밝음 → 어둠]이나 색 하나로 물들인 띠의 장들
const FR = new Map();
const STEEL = [0xffffff, 0xe6edf8, 0xb4c2d8, 0x68748e, 0x2c3246], BONE = [0xffffff, 0xfaf0dc, 0xd8c4a0, 0x8c7656, 0x3a2e24]; // 흰빛은 통째로 하얘지지 않게 그늘을 준다
const pale = (c) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, hi = Math.max(r, g, b); return hi > 190 && (hi - Math.min(r, g, b)) / hi < 0.2 ? (r > b + 6 ? BONE : STEEL) : c; };
function cells(sc, name, pal) {
  typeof pal === "number" && (pal = pale(pal));
  const base = `core.s_${name}`;
  if (!FXP.has(base)) return null;
  const key = pal == null ? base : Array.isArray(pal) ? FXP.tinted(sc, base, pal[2], pal) : FXP.tinted(sc, base, pal), m = FXP.metaOf(key);
  if (!m) return null;
  let L = FR.get(m);
  if (!L) {
    const T = sc.textures.get(m.tex);
    FR.size > 200 && FR.clear();
    FR.set(m, (L = Array.from({ length: m.n }, (_, i) => { const F = T.get(`${key}.${i}`), [, , w, h, dx, dy] = m.f.slice(i * 6, i * 6 + 6), U = (F.u1 - F.u0) / Math.max(1, w); return { F, W: m.w, H: m.h, h, v0: dy / m.h, v1: (dy + h) / m.h, x0: dx, x1: dx + w, at: (x) => F.u0 + (x - dx) * U }; })));
  }
  return L;
}
// 색 → 무엇으로 그릴까
function kind(c, w, a, len, add) {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi ? (hi - lo) / hi : 0;
  if (hi < 92) return null; // 짙은 테두리
  if (a < 0.36 && w >= 3) return "haze";
  if (!add && a > 0.95 && s < 0.2 && hi < 226 && len > 22 && w <= 3) return "chain";
  if (!add && r > g && g > b && s > 0.28 && s < 0.72 && hi < 205 && len > 22 && w <= 4) return "rope";
  if (len < 18) return "dash";
  return w >= 2.6 ? "beam" : "thin";
}
const THICK = { haze: (w) => w * 1.5, chain: () => 7, rope: (w) => Math.max(4, w + 2), dash: (w) => 3 + w * 1.3, thin: (w) => 5 + w * 1.4, beam: (w) => w * 2 + 4, crack: () => 13 };
const LONG = new Set(["dash", "blade", "lens", "shard"]); // 선 하나에 그림 한 장을 늘여 씌우는 것 (나머지는 이어 붙임)

function draw(g, pipe, cm, o, al) {
  const L = cells(g.scene, o.name, o.pal);
  if (!L) return;
  const C = L[o.f != null ? Math.min(L.length - 1, Math.max(0, o.f)) : Math.floor(g.scene.time.now / 70) % L.length], P = o.P, n = P.length, tex = C.F.glTexture, unit = pipe.setGameObject(g, C.F), tint = TINT(0xffffff, o.a * al);
  let tot = 0;
  if (o.one) for (let i = 1; i < n; i++) tot += hy(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
  const X = (x, y) => cm.getX(x, y), Y = (x, y) => cm.getY(x, y), eps = C.F.source.height ? 0.02 / C.F.source.height : 0;
  const quad = (x0, y0, nx0, ny0, w0, x1, y1, nx1, ny1, w1, u0, u1) => {
    // 잘라 낸 빈 칸은 건너뛴다
    const ua = Math.max(u0, C.x0), ub = Math.min(u1, C.x1);
    if (ub - ua < 0.01) return;
    const a = (ua - u0) / (u1 - u0), b = (ub - u0) / (u1 - u0), xa = x0 + (x1 - x0) * a, ya = y0 + (y1 - y0) * a, xb = x0 + (x1 - x0) * b, yb = y0 + (y1 - y0) * b, wa = w0 + (w1 - w0) * a, wb = w0 + (w1 - w0) * b, t = 0.5 - C.v0, q = 0.5 - C.v1;
    const ax = xa + nx0 * wa * t, ay = ya + ny0 * wa * t, bx = xa + nx0 * wa * q, by = ya + ny0 * wa * q, cx = xb + nx1 * wb * q, cy = yb + ny1 * wb * q, dx = xb + nx1 * wb * t, dy = yb + ny1 * wb * t;
    pipe.batchQuad(g, X(ax, ay), Y(ax, ay), X(bx, by), Y(bx, by), X(cx, cy), Y(cx, cy), X(dx, dy), Y(dx, dy), C.at(ua), C.F.v0 + eps, C.at(ub), C.F.v1 - eps, tint, tint, tint, tint, 0, tex, unit);
  };
  const s0 = o.seg?.[0] ?? 0, s1 = (o.seg?.[1] ?? 1) - s0; // 나눠 그리는 칼빛(몸 앞뒤)은 그림도 그만큼만
  let s = 0;
  for (let i = 1; i < n; i++) {
    const p = P[i - 1], q = P[i], d = hy(q.x - p.x, q.y - p.y);
    if (d < 0.01) continue;
    if (o.one) { quad(p.x, p.y, p.nx, p.ny, p.w, q.x, q.y, q.nx, q.ny, q.w, (s0 + (s / tot) * s1) * C.W, (s0 + ((s + d) / tot) * s1) * C.W), (s += d); continue; }
    // 이어 붙이기: 그림 한 칸의 끝에서 끊어 나눈다
    for (let k = 0; k < d - 0.01; ) {
      const u = s % C.W, st = Math.min(d - k, C.W - u), a = k / d, b = (k + st) / d;
      quad(p.x + (q.x - p.x) * a, p.y + (q.y - p.y) * a, p.nx, p.ny, p.w, p.x + (q.x - p.x) * b, p.y + (q.y - p.y) * b, q.nx, q.ny, q.w, u, u + st), (k += st), (s += st), C.W - (s % C.W) < 0.001 && (s = Math.round(s));
    }
  }
}
// 티어마다 다른 빛줄기: 한 티어마다 굵어지고 · 3~ 둘레 빛(티어마다 넓고 짙게) · 6~ 겹친 잔광 · 8~ 반대쪽 잔광 · 9 금빛 날 (fxtier.js)
const GLOWS = new Set(["blade", "lens", "beam", "thin", "dash"]), GOLD5 = [0xffffff, 0xfff0b4, 0xffd060, 0xb8822c, 0x4a3210];
const wider = (P, k, off = 0) => P.map((q) => ({ x: q.x + q.nx * q.w * off, y: q.y + q.ny * q.w * off, nx: q.nx, ny: q.ny, w: q.w * k }));
function tiered(g, pipe, cm, o, al) {
  const t = o.g;
  if (!t || !GLOWS.has(o.name)) return draw(g, pipe, cm, o, al);
  // 티어 색 (tierpow.js): 1 칙칙 · 4~5 밝게 · 6~8 덧색 · 9 금빛
  if (o.pal != null && t !== 2 && t !== 3 && t < 9) { const a5 = Array.isArray(o.pal) ? o.pal : [o.pal, o.pal, o.pal, o.pal, o.pal], s5 = TP.shiftPal(a5, t); s5 !== a5 && (o = { ...o, pal: s5 }); }
  const P = wider(o.P, FXT.wide(t)), col = Array.isArray(o.pal) ? o.pal[2] : o.pal ?? 0xb4c2d8, pl = pale(col) === col, edge = o.name === "blade" || o.name === "lens";
  t >= 3 && (o.name !== "beam" || pl) && draw(g, pipe, cm, { ...o, P: wider(P, o.name === "beam" ? 1.05 + t * 0.06 : 1.15 + t * 0.14), name: "haze", pal: col, f: null, one: !1, a: o.a * (pl ? 0.06 + t * 0.055 : 0.03 + t * 0.03) }, al);
  t >= 6 && edge && draw(g, pipe, cm, { ...o, P: wider(P, 0.6, -0.62), a: o.a * (0.3 + (t - 6) * 0.12) }, al);
  t >= 8 && edge && draw(g, pipe, cm, { ...o, P: wider(P, 0.45, 0.7), a: o.a * 0.4 }, al);
  draw(g, pipe, cm, t >= 9 && Array.isArray(o.pal) ? { ...o, P, pal: FXT.palT(o.pal, t) } : { ...o, P }, al);
  t >= 9 && o.name !== "thin" && draw(g, pipe, cm, { P: wider(P, 0.4, 0.5), name: "lens", pal: GOLD5, f: o.f == null ? null : Math.min(5, o.f), one: !0, a: o.a * 0.9 }, al);
}
// 점 목록 → 가운데 줄 (모서리는 두 변의 가운데 쪽으로)
function line(pts, w, closed) {
  const P = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i ? i - 1 : closed ? n - 2 : 0], b = pts[i < n - 1 ? i + 1 : closed ? 1 : n - 1], dx = b[0] - a[0], dy = b[1] - a[1], d = hy(dx, dy) || 1;
    P.push({ x: pts[i][0], y: pts[i][1], nx: dy / d, ny: -dx / d, w });
  }
  return P;
}
export function g(sc) {
  const G = sc.add.graphics(), P = Object.getPrototypeOf(G);
  if (!CALC || sc.game.renderer.type !== 2) return G;
  G.__g = FXT.CUR.g, G.__s = [], G.__p = [], G.__w = 1, G.__c = 0xffffff, G.__a = 1, G.__o = [0, 0], G.__st = [];
  const on = () => FXP.has("core.s_thin"), last = () => G.__p[G.__p.length - 1];
  G.clear = function () { this.__s.length = 0, (this.__p = []), (this.__o = [0, 0]), (this.__st = []); return P.clear.call(this); };
  G.lineStyle = function (w, c, a = 1) { this.__w = w, (this.__c = c), (this.__a = a); return P.lineStyle.call(this, w, c, a); };
  G.save = function () { this.__st.push([...this.__o]); return P.save.call(this); };
  G.restore = function () { this.__o = this.__st.pop() ?? [0, 0]; return P.restore.call(this); };
  G.translateCanvas = function (x, y) { this.__o = [this.__o[0] + x, this.__o[1] + y]; return P.translateCanvas.call(this, x, y); };
  G.beginPath = function () { this.__p = []; return P.beginPath.call(this); };
  G.moveTo = function (x, y) { this.__p.push([[x, y]]); return P.moveTo.call(this, x, y); };
  G.lineTo = function (x, y) { const q = last(); q ? q.push([x, y]) : this.__p.push([[x, y]]); return P.lineTo.call(this, x, y); };
  G.closePath = function () { const q = last(); q?.length > 2 && (q.push([...q[0]]), (q.shut = 1)); return P.closePath.call(this); };
  G.arc = function (x, y, r, a0, a1, ccw, over) {
    let d = a1 - a0; const T = Math.PI * 2;
    Math.abs(d) >= T - 1e-6 ? (d = ccw ? -T : T) : ccw ? d > 0 && (d -= T) : d < 0 && (d += T);
    const n = Math.max(6, Math.min(48, Math.ceil((Math.abs(d) * r) / 5))), full = Math.abs(d) > T - 0.01, q = full || !last() ? (this.__p.push([]), last()) : last();
    for (let i = 0; i <= n; i++) { const a = a0 + (d * i) / n; q.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    full && (q.shut = 1);
    return P.arc.call(this, x, y, r, a0, a1, ccw, over);
  };
  G.strokePath = function () {
    if (!on()) return P.strokePath.call(this);
    let old = !1;
    for (const q of this.__p) {
      if (q.length < 2) continue;
      let len = 0;
      for (let i = 1; i < q.length; i++) len += hy(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      if (len < 2) continue;
      const k = this.mat ?? kind(this.__c, this.__w, this.__a, q.shut ? Math.max(len, 24) : len, this.blendMode === 1);
      if (!k) { old = !0; continue; }
      const [ox, oy] = this.__o, pts = ox || oy ? q.map(([x, y]) => [x + ox, y + oy]) : q;
      this.__s.push({ g: FXT.CUR.g || this.__g,  P: line(pts, THICK[k]?.(this.__w) ?? this.__w * 2, q.shut), name: k, pal: k === "chain" || k === "rope" ? null : this.pal ?? this.__c, a: k === "haze" ? Math.min(1, this.__a * 1.6) : this.__a, one: LONG.has(k) });
    }
    return old ? P.strokePath.call(this) : this;
  };
  const oval = (G, x, y, w, h, name, a) => { const [ox, oy] = G.__o, X = x + ox, Y = y + oy; G.__s.push({ g: FXT.CUR.g || G.__g,  P: [{ x: X - w / 2, y: Y, nx: 0, ny: -1, w: h }, { x: X + w / 2, y: Y, nx: 0, ny: -1, w: h }], name, pal: G.pal ?? G.__fc, a, one: !0 }); return G; };
  const dim = (c) => Math.max((c >> 16) & 255, (c >> 8) & 255, c & 255) < 92;
  // 뾰족한 세모 = 빛과 그늘이 있는 조각. 짧고 뭉툭한 것은 물건이라 그대로
  G.fillTriangle = function (x0, y0, x1, y1, x2, y2) {
    const V = [[x0, y0], [x1, y1], [x2, y2]], c = this.__fc ?? 0xffffff;
    let b = null;
    for (let i = 0; i < 3; i++) { const t = V[i], p = V[(i + 1) % 3], q = V[(i + 2) % 3], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, L = hy(t[0] - mx, t[1] - my), w = hy(p[0] - q[0], p[1] - q[1]); (!b || L / (w + 0.1) > b.k) && (b = { k: L / (w + 0.1), L, w, mx, my, t }); }
    if (!on() || dim(c) || b.L < 7 || b.k < 1.1) return P.fillTriangle.call(this, x0, y0, x1, y1, x2, y2);
    const [ox, oy] = this.__o;
    this.__s.push({ g: FXT.CUR.g || this.__g,  P: line([[b.mx + ox, b.my + oy], [b.t[0] + ox, b.t[1] + oy]], b.w + 1), name: "shard", pal: this.pal ?? c, a: this.__fa, one: !0 });
    return this;
  };
  // 길쭉한 밝은 네모(불기둥 · 빛기둥 · 광선) = 흐르는 빛줄기. 나무 · 돌 · 쇠 빛깔은 물건이라 그대로
  G.fillRect = function (x, y, w, h) {
    const c = this.__fc ?? 0xffffff, r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255, hi = Math.max(r, gg, b), s = hi ? (hi - Math.min(r, gg, b)) / hi : 0, L = Math.max(w, h), W = Math.min(w, h);
    if (!on() || L < 28 || W < 4 || L < W * 2 || hi < 184 || (s < 0.4 && hi < 245)) return P.fillRect.call(this, x, y, w, h);
    const [ox, oy] = this.__o, up = h > w, a = this.__fa, pts = up ? [[x + w / 2 + ox, y + h + oy], [x + w / 2 + ox, y + h / 2 + oy], [x + w / 2 + ox, y + oy]] : [[x + ox, y + h / 2 + oy], [x + w + ox, y + h / 2 + oy]], q = line(pts, W * 1.5);
    up && ((q[1].w *= 0.9), (q[2].w *= 0.45));
    this.__s.push({ g: FXT.CUR.g || this.__g,  P: q, name: a < 0.36 ? "haze" : "beam", pal: this.pal ?? c, a: a < 0.36 ? Math.min(1, a * 1.6) : a });
    return this;
  };
  G.fillEllipse = function (x, y, w, h, s) { return !on() || dim(this.__fc ?? 0xffffff) || w < 10 || h < 5 ? P.fillEllipse.call(this, x, y, w, h, s) : oval(this, x, y, w, h, "pool", Math.min(1, this.__fa * 1.5)); };
  // 꽉 찬 동그라미(빛 알)는 안에서 도는 알 그림으로
  G.fillStyle = function (c, a = 1) { this.__fc = c, (this.__fa = a); return P.fillStyle.call(this, c, a); };
  G.fillCircle = function (x, y, r) {
    const c = this.__fc ?? 0xffffff, hi = Math.max((c >> 16) & 255, (c >> 8) & 255, c & 255);
    if (on() && r >= 5 && hi >= 92 && this.__fa < 0.55) return oval(this, x, y, r * 2, r * 2, "pool", Math.min(1, this.__fa * 1.5));
    if (!on() || r < 3 || hi < 92 || this.__fa < 0.3 || this.ball === !1) return P.fillCircle.call(this, x, y, r);
    const [ox, oy] = this.__o, X = x + ox, Y = y + oy;
    this.__s.push({ g: FXT.CUR.g || this.__g,  P: [{ x: X - r, y: Y, nx: 0, ny: -1, w: r * 2 }, { x: X + r, y: Y, nx: 0, ny: -1, w: r * 2 }], name: "ball", pal: c, a: this.__fa, one: !0 });
    return this;
  };
  G.renderWebGL = function (R, src, cam, pm) {
    P.renderWebGL.call(this, R, src, cam, pm);
    if (!src.__s.length) return;
    cam.addToRenderList(src);
    const pipe = R.pipelines.set(src.pipeline, src), cm = CALC(src, cam, pm).calc, al = cam.alpha * src.alpha;
    R.pipelines.preBatch(src);
    for (const o of src.__s) tiered(src, pipe, cm, o, al);
    R.pipelines.postBatch(src);
  };
  return G;
}
// 칼빛 한 줄: u = 사라지는 정도 0~1. +n 쪽이 앞 날
export function ribbon(G, P, name, pal, u = 0, a = 1, k = 1, seg = null) {
  if (!G.__s || P.length < 2 || !FXP.has(`core.s_${name}`)) return !1;
  const n = name === "blade" ? 8 : 6, [ox, oy] = G.__o;
  G.__s.push({ g: FXT.CUR.g || G.__g,  P: P.map((q) => ({ x: q.x + ox, y: q.y + oy, nx: q.nx, ny: q.ny, w: Math.max(1, q.w * k) })), name, pal, a, f: Math.min(n - 1, Math.floor(u * n)), one: !0, seg });
  return !0;
}
// 점을 잇는 띠 (땅 금 등 이름을 정해 부르는 것)
export function along(G, pts, name, pal, w, a = 1) {
  if (!G.__s || pts.length < 2 || !FXP.has(`core.s_${name}`)) return !1;
  const [ox, oy] = G.__o;
  G.__s.push({ g: FXT.CUR.g || G.__g,  P: line(pts.map(([x, y]) => [x + ox, y + oy]), w), name, pal, a });
  return !0;
}
// 곧은 빛줄기 하나: 밑 굵기 w0 → 끝 굵기 w1
export function ray(G, x0, y0, x1, y1, name, pal, w0, w1 = w0, a = 1) {
  if (!G.__s || !FXP.has(`core.s_${name}`)) return !1;
  const [ox, oy] = G.__o, P = line([0, 0.5, 1].map((k) => [x0 + (x1 - x0) * k + ox, y0 + (y1 - y0) * k + oy]), w0);
  (P[1].w = (w0 + w1) / 2), (P[2].w = w1), G.__s.push({ g: FXT.CUR.g || G.__g,  P, name, pal, a, one: LONG.has(name) });
  return !0;
}
