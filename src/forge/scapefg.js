// 앞 풍경 (2026-12-02): 캐릭터 앞을 가리는 어두운 풍경 — 카메라보다 빨리 움직여 깊이를 준다
//   · 아주 어두운 구역 색 + 달 쪽 가장자리만 옅은 빛, 초점이 나간 듯 살짝 흐리게
//   · 화면 아래는 땅이 있는 곳, 위는 천장이 있는 곳에만 둔다 (공중에 뜨지 않게)
//   · 캐릭터 · 적 · 떨어진 물건과 겹치면 저절로 옅어진다
import * as G3 from "./bg3d.js";
import { mass, mix, hash, vn } from "./bgart.js";
let R = null;
export const bindFg = (r) => (R = r);
// 설정의 "화면 가리는 앞 배경" (길드 홀 앞 물건 · atmo 위쪽 실루엣도 이 값을 본다)
export const fgOn = () => R?.save?.data?.settings?.foreground !== false;
const W = 640, H = 360;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const at4 = (S, t) => { t = clamp(t) * 3; const i = Math.min(2, Math.floor(t)); return mix(S[i], S[i + 1], t - i); };

export function deadTree(B, x, gy, h, w, C, seed) {
  const limb = (x0, y0, ang, len, r, dep) => {
    let px = x0, py = y0, a = ang;
    for (let s = 0; s < len; s++) {
      a += (vn(s + seed * 31, dep, 9, seed + dep) - 0.5) * 0.16;
      (px += Math.cos(a)), (py += Math.sin(a));
      const rr = r * (1 - (s / len) * 0.72);
      for (let q = -rr; q <= rr; q += 0.7) B.put(px - Math.sin(a) * q, py + Math.cos(a) * q, C(q * (Math.cos(a) < 0 ? -1 : 1) < 0 ? 0.5 : 0.18));
      if (dep < 3 && s > len * 0.25 && hash(s, seed + dep * 7, Math.round(len)) > 0.93) limb(px, py, a + (hash(s, seed, dep) > 0.5 ? 1 : -1) * (0.5 + hash(s, seed) * 0.5), (len - s) * 0.75, rr * 0.7, dep + 1);
    }
  };
  limb(x, gy, -Math.PI / 2 + (hash(seed, 2) - 0.5) * 0.25, h, w, 0);
}
function blade(B, x, gy, h, ln, w, C) {
  for (let j = 0; j < h; j++) {
    const t = j / h, hw = w * (1 - t) ** 0.7, cx = x + ln * t * t;
    for (let i = -hw; i <= hw; i += 0.6) B.put(cx + i, gy - j, C(i < 0 ? 0.35 + t * 0.6 : 0.12 + t * 0.35));
  }
}
function leaf(B, x, y, L, a, C, v) {
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let u = -L; u <= L; u += 0.6) {
    const hw = L * 0.36 * (1 - (u / L) ** 2);
    for (let q = -hw; q <= hw; q += 0.6) B.put(x + u * ca - q * sa, y + u * sa + q * ca, C(clamp(v + (q < 0 ? 0.14 : -0.06))));
  }
}
// 종류: [폭, 높이]
const SIZE = { grass: [220, 74], bush: [230, 92], canopy: [300, 120], trunk: [120, 400], rock: [230, 96], fern: [220, 96], vines: [150, 150], reeds: [180, 130], deadtree: [220, 250], moss: [200, 130], bones: [210, 110], column: [130, 150], crystal: [170, 120], chains: [90, 190], spikes: [200, 100], stalac: [240, 130], stalag: [220, 120], roots: [220, 150], shroom: [200, 130], beam: [150, 400], web: [170, 150], snowpine: [280, 130], icicle: [230, 90] };
const TOP = new Set(["canopy", "vines", "moss", "chains", "stalac", "roots", "web", "snowpine", "icicle"]), TALL = new Set(["trunk", "beam", "deadtree"]);
const PAINT = {
  grass(B, w, h, C, s) {
    for (let k = 0; k < 70; k++) {
      const x = w * (0.06 + 0.88 * hash(k, s)), L = (18 + hash(k, s, 2) * 52) * (0.4 + 0.6 * Math.sin((x / w) * Math.PI)), ln = (hash(k, s, 3) - 0.45) * 36;
      blade(B, x, h, L, ln, 1.2 + hash(k, s, 4) * 1.8, C);
      if (hash(k, s, 5) > 0.86) for (let q = 0; q < 6; q++) B.put(x + ln, h - L + q, C(0.8));
    }
  },
  bush(B, w, h, C, s) {
    for (let k = 0; k < 260; k++) {
      const a = hash(k, s), x = w * (0.08 + 0.84 * a), top = h * (0.16 + 0.9 * Math.abs(a - 0.5) * 0.9 + 0.16 * vn(a * 100, 0, 18, s)), d = hash(k, s, 2);
      leaf(B, x, top + (h - top) * d, 5 + hash(k, s, 3) * 6, hash(k, s, 4) * 6.28, C, 0.1 + (1 - d) * 0.5 * hash(k, s, 6));
    }
  },
  canopy(B, w, h, C, s) {
    for (let k = 0; k < 5; k++) {
      let x = w * 0.5, y = -4, a = 0.25 + (k / 4) * 2.6;
      for (let q = 0; q < w * 0.42; q++) { (x += Math.cos(a)), (y += Math.sin(a) * 0.55), (a += (vn(q, k, 12, s) - 0.5) * 0.1); for (let r = -2; r < 2; r++) B.put(x, y + r, C(r < 0 ? 0.3 : 0.1)); }
    }
    for (let k = 0; k < 420; k++) {
      const a = hash(k, s), bot = h * (0.35 + 0.55 * Math.sin(a * Math.PI) * (0.6 + 0.6 * vn(a * 100, 1, 16, s))), d = hash(k, s, 2);
      leaf(B, w * (0.03 + 0.94 * a), bot * d, 5 + hash(k, s, 3) * 7, 0.8 + hash(k, s, 4) * 1.6, C, 0.06 + d * 0.16 + 0.34 * hash(k, s, 6) * (d > 0.6 ? 1 : 0.4));
    }
  },
  trunk(B, w, h, C, s, RR) {
    const cx = w / 2;
    mass(B, 0, 0, w, h, (a, b) => { const t = b / h, hw = 19 + 4 * vn(b, 0, 60, s) + Math.pow(clamp(t), 7) * 34 + Math.pow(clamp(1 - t), 9) * 12; return Math.abs(a - cx - Math.sin(b * 0.012 + s) * 7) < hw; }, { R: RR, round: 15, bump: 0.7, sc: 13, grooves: 0.42, seed: s, warp: 2.4 });
    for (let k = 0; k < 40; k++) leaf(B, cx + (hash(k, s) - 0.5) * 60, h * hash(k, s, 2), 4 + hash(k, s, 3) * 4, hash(k, s, 4) * 6.28, C, 0.2 + 0.3 * hash(k, s, 5));
  },
  rock(B, w, h, C, s, RR) {
    for (let k = 0; k < 5; k++) {
      const x = w * (0.2 + 0.6 * hash(k, s)), r = 26 + hash(k, s, 2) * 34, y = h + 6 - r * 0.2;
      mass(B, x - r * 1.3, y - r, r * 2.6, r + 10, (a, b) => ((a - x) / (r * 1.2)) ** 2 + ((b - y) / (r * (0.75 + 0.25 * vn(a, b, 14, s + k)))) ** 2 < 1, { R: RR, round: 11, bump: 1, sc: 11, seed: s + k, warp: 4, wsc: 12 });
    }
  },
  fern(B, w, h, C, s) {
    for (let k = 0; k < 11; k++) {
      const x0 = w * (0.35 + 0.3 * hash(k, s)), d = k % 2 ? 1 : -1, L = 50 + hash(k, s, 2) * 56, rise = 36 + hash(k, s, 3) * 48;
      for (let q = 0; q < L; q++) {
        const t = q / L, x = x0 + d * q, y = h - Math.sin(t * 2.3) * rise;
        B.put(x, y, C(0.5)), B.put(x, y + 1, C(0.2));
        if (q % 4 === 0) for (const e of [-1, 1]) for (let r = 0; r < 15 * Math.sin(t * 2.9 + 0.2); r++) B.put(x + d * r * 0.45, y + e * r * 0.8, C(e < 0 ? 0.5 : 0.18)), B.put(x + d * r * 0.45 + 1, y + e * r * 0.8, C(0.25));
      }
    }
  },
  vines(B, w, h, C, s) {
    for (let k = 0; k < 9; k++) {
      const x0 = w * (0.1 + 0.8 * hash(k, s)), L = h * (0.4 + 0.58 * hash(k, s, 2));
      for (let j = 0; j < L; j++) { const x = x0 + Math.sin(j * 0.06 + k) * 4; B.put(x, j, C(0.25)), B.put(x + 1, j, C(0.1)); j % 7 === 3 && leaf(B, x + (j % 2 ? 4 : -4), j, 4 + hash(j, k, s) * 3, j % 2 ? 0.6 : 2.5, C, 0.2 + 0.3 * hash(j, k)); }
    }
  },
  reeds(B, w, h, C, s) {
    for (let k = 0; k < 46; k++) {
      const x = w * (0.05 + 0.9 * hash(k, s)), L = h * (0.35 + 0.6 * hash(k, s, 2)), ln = (hash(k, s, 3) - 0.5) * 40;
      blade(B, x, h, L, ln, 1.4, C);
      if (k % 4 === 0) for (let q = 0; q < 14; q++) for (let i = -2; i <= 1; i++) B.put(x + ln * 0.8 + i, h - L * 0.93 + q, C(i < -1 ? 0.6 : 0.2));
    }
  },
  deadtree(B, w, h, C, s) { deadTree(B, w / 2, h, h * 0.8, 9, C, s + 3); },
  moss(B, w, h, C, s) {
    for (let x = 0; x < w; x += 2) { const L = h * (0.15 + 0.8 * vn(x, 0, 22, s) * hash(x, s)); for (let j = 0; j < L; j++) { const q = x + Math.sin(j * 0.08 + x) * 2; B.put(q, j, C(j > L - 4 ? 0.5 : 0.1 + 0.25 * hash(x, j >> 2, s))), j < L * 0.6 && B.put(q + 1, j, C(0.12)); } }
  },
  bones(B, w, h, C, s) {
    for (let k = 0; k < 6; k++) { const x0 = w * (0.14 + k * 0.14), hh = h * (0.55 + 0.4 * Math.sin((k / 5) * Math.PI)); for (let j = 0; j < hh; j++) { const t = j / hh, r = 4.5 * (1 - t * 0.75); for (let i = -r; i <= r; i += 0.7) B.put(x0 + Math.sin(t * 2.4) * 26 + i, h - j, C(i < -r * 0.2 ? 0.7 : 0.22)); } }
  },
  column(B, w, h, C, s) {
    const cx = w / 2, ht = h * (0.6 + 0.35 * hash(s, 1));
    for (let y = h - ht; y < h; y++) {
      const t = (h - y) / ht, b = t < 0.08 || t > 0.93 ? 36 : 28;
      for (let i = -b; i <= b; i++) {
        if (y < h - ht + 18 * vn(cx + i, 2, 12, s)) continue;
        const u = i / b;
        B.put(cx + i, y, C(clamp(0.34 - u * 0.34 + (b < 30 ? Math.sin(u * 14) * 0.12 : 0) + (hash((cx + i) >> 1, y >> 1, s) - 0.5) * 0.1)));
      }
    }
    for (let k = 0; k < 22; k++) leaf(B, cx + (hash(k, s) - 0.5) * 56, h - ht * hash(k, s, 2) * 0.7, 4, hash(k, s, 3) * 6, C, 0.2);
  },
  crystal(B, w, h, C, s) {
    for (let k = 0; k < 9; k++) {
      const x = w * (0.2 + 0.6 * hash(k, s)), L = h * (0.35 + 0.6 * hash(k, s, 2)), r = 6 + hash(k, s, 3) * 9, ln = (x / w - 0.5) * 0.9;
      for (let j = 0; j < L; j++) { const t = j / L, hw = r * (t > 0.75 ? (1 - t) / 0.25 : 1); for (let i = -hw; i <= hw; i += 0.8) B.put(x + i + j * ln, h - j, C(i < -hw * 0.3 ? 0.35 + t * 0.65 : i < hw * 0.35 ? 0.3 : 0.08)); }
    }
  },
  chains(B, w, h, C, s) {
    for (const [x, L] of [[w * 0.34, h * (0.5 + 0.4 * hash(s, 1))], [w * 0.68, h * (0.25 + 0.4 * hash(s, 2))]]) {
      for (let y = 0; y < L; y += 9) { const f = (y / 9) % 2; for (let a = 0; a < 6.28; a += 0.08) for (let q = 0; q < 2; q += 0.7) B.put(x + Math.cos(a) * ((f ? 1.2 : 4.5) - q * 0.6), y + 5 + Math.sin(a) * (7 - q), C(Math.cos(a) < -0.2 ? 0.6 : 0.2)); }
      for (let a = -0.4; a < 3.6; a += 0.04) for (let q = 0; q < 3; q += 0.6) B.put(x + Math.cos(a) * (9 - q), L + 8 + Math.sin(a) * (9 - q), C(0.35));
    }
  },
  spikes(B, w, h, C, s) {
    for (let k = 0; k < 9; k++) { const x = w * (0.08 + k * 0.105), L = h * (0.5 + 0.45 * hash(k, s)), ln = (hash(k, s, 2) - 0.5) * 20; for (let j = 0; j < L; j++) { const t = j / L, r = t > 0.82 ? (5 * (1 - t)) / 0.18 : 3.2; for (let i = -r; i <= r; i += 0.8) B.put(x + ln * t + i, h - j, C(i < -0.6 ? 0.55 : 0.15)); } }
    for (let x = 4; x < w - 4; x++) for (let q = 0; q < 5; q++) B.put(x, h - 32 + q + Math.sin(x * 0.05) * 3, C(q < 1 ? 0.5 : 0.15));
  },
  stalac(B, w, h, C, s, RR) {
    for (let k = 0; k < 10; k++) { const x = w * (0.06 + 0.88 * hash(k, s)), L = h * (0.3 + 0.68 * hash(k, s, 2)), r = 7 + hash(k, s, 3) * 13; mass(B, x - r - 3, -4, r * 2 + 6, L + 6, (a, b) => Math.abs(a - x) < r * Math.pow(Math.max(0, 1 - b / L), 0.75) + 0.6, { R: RR, round: r * 0.8, bump: 0.6, sc: 8, strata: 0.35, seed: s + k }); }
    mass(B, 0, -8, w, 26, (a, b) => b < 8 + 9 * vn(a, 0, 22, s) * Math.sin((a / w) * Math.PI), { R: RR, round: 8, bump: 0.8 });
  },
  stalag(B, w, h, C, s, RR) {
    for (let k = 0; k < 9; k++) { const x = w * (0.08 + 0.84 * hash(k, s)), L = h * (0.3 + 0.65 * hash(k, s, 2)), r = 8 + hash(k, s, 3) * 14; mass(B, x - r - 3, h - L - 2, r * 2 + 6, L + 4, (a, b) => Math.abs(a - x) < r * Math.pow(Math.max(0, (b - h + L) / L), 0.75) + 0.6, { R: RR, round: r * 0.8, bump: 0.6, sc: 8, strata: 0.35, seed: s + k }); }
  },
  roots(B, w, h, C, s) {
    for (let k = 0; k < 11; k++) {
      let x = w * (0.1 + 0.8 * hash(k, s)), y = -2;
      const L = h * (0.5 + 0.6 * hash(k, s, 2)), r0 = 2 + hash(k, s, 3) * 6;
      for (let q = 0; q < L; q++) { const a = 1.57 + (vn(q, k * 9, 24, s) - 0.5) * 2, r = r0 * (1 - q / L) + 0.6; (x += Math.cos(a)), (y += Math.sin(a)); for (let i = -r; i <= r; i += 0.7) B.put(x + i, y, C(i < -r * 0.2 ? 0.45 : 0.14)); }
    }
  },
  shroom(B, w, h, C, s, RR) {
    for (let k = 0; k < 5; k++) {
      const x = w * (0.14 + 0.18 * k), L = h * (0.35 + 0.4 * hash(k, s)), r = 18 + hash(k, s, 2) * 18;
      for (let j = 0; j < L; j++) for (let i = -4; i <= 4; i++) B.put(x + i + Math.sin(j * 0.06 + k) * 2, h - j, C(i < -1 ? 0.4 : 0.14));
      mass(B, x - r, h - L - r * 0.8, r * 2, r, (a, b) => { const u = (a - x) / r, v = (h - L - b) / (r * 0.75); return v > -0.12 && u * u + v * v < 1; }, { R: RR, round: r * 0.5, bump: 0.4, sc: 7, seed: s + k });
    }
  },
  beam(B, w, h, C, s) {
    const bar = (x0, y0, x1, y1, r) => {
      const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
      for (let q = 0; q < L; q += 0.6) for (let i = -r; i <= r; i += 0.7) B.put(x0 + ((x1 - x0) * q) / L + nx * i, y0 + ((y1 - y0) * q) / L + ny * i, C(clamp((i * nx < 0 ? 0.36 : 0.12) + (vn(i * 4 + s, q * 0.12, 3, s) - 0.5) * 0.26 + (Math.abs(i) > r - 1 ? -0.1 : 0))));
    };
    bar(w / 2, 0, w / 2, h, 15), bar(w / 2, 70, w - 6, 8, 8), bar(w / 2, 70, 6, 8, 8), bar(0, 6, w, 6, 10);
    for (const y of [90, 250]) for (let i = -17; i <= 17; i++) for (let q = 0; q < 8; q++) B.put(w / 2 + i, y + q, C(q < 1 ? 0.6 : 0.2));
  },
  web(B, w, h, C) {
    for (let k = 0; k < 8; k++) { const a = (k / 7) * 1.57; for (let r = 0; r < h; r++) B.put(Math.cos(a) * r, Math.sin(a) * r, C(0.5), 200); }
    for (let r = 18; r < h; r += 15) for (let a = 0; a < 1.57; a += 0.006) { const rr = r - Math.sin((((a / 1.57) * 7) % 1) * Math.PI) * 7; B.put(Math.cos(a) * rr, Math.sin(a) * rr, C(0.6), 190); }
  },
  snowpine(B, w, h, C, s) {
    for (let k = 0; k < 6; k++) {
      const y0 = 6 + k * 12, L = w * (0.5 + 0.45 * hash(k, s));
      for (let q = 0; q < L; q++) {
        const y = y0 + q * 0.14 + q * q * 0.0006;
        for (let r = 0; r < 4; r++) B.put(q, y + r, C(0.15));
        if (q % 2 === 0) for (let r = 0; r < 14 * (1 - q / L) + 4; r++) B.put(q + r * 0.5, y + r * 0.9, C(0.12 + 0.2 * hash(q, r, s)));
        hash(q >> 2, k, s) > 0.3 && (B.put(q, y - 1, C(1)), B.put(q, y - 2, C(0.9)));
      }
    }
  },
  icicle(B, w, h, C, s) {
    for (let k = 0; k < 26; k++) { const x = w * hash(k, s), L = h * (0.15 + 0.8 * hash(k, s, 2) ** 1.5), r = 2 + hash(k, s, 3) * 4; for (let j = 0; j < L; j++) { const hw = r * (1 - j / L); for (let i = -hw; i <= hw; i += 0.7) B.put(x + i, j, C(i < -hw * 0.1 ? 0.9 : 0.35)); } }
  },
};
function tex(sc, m, kind, v, id) {
  const key = `sp_fg_${kind}_${v}__${id}`;
  if (sc.textures.exists(key)) return key;
  const [w, h] = SIZE[kind], B = G3.buffer(w + 12, h + 12, !1), top = TOP.has(kind);
  const dk = mix(m.deep, 0x020206, 0.62), S = [dk, mix(dk, m.deep, 0.7), mix(m.deep, m.haze, 0.22), mix(m.haze, m.lit, 0.25)];
  const oy = top ? 0 : 12, sub = { w, h: h + 1, put: (x, y, c, a) => B.put(x + 6, y + oy, c, a) };
  PAINT[kind](sub, w, h, (t) => at4(S, t), v * 37 + 11, [0.95, 0.62, 0.4, 0.24, 0.1, 0].map((t) => at4(S, t)));
  const src = B.toCanvas(), c = document.createElement("canvas");
  (c.width = src.width), (c.height = src.height);
  const g = c.getContext("2d");
  g.filter = "blur(0.9px)";
  g.drawImage(src, 0, 0);
  g.filter = "none";
  g.globalAlpha = 0.55;
  g.drawImage(src, 0, 0);
  g.globalAlpha = 1;
  // 화면 가장자리 쪽은 완전히 어둡게 잠긴다
  if (!TALL.has(kind)) {
    g.globalCompositeOperation = "source-atop";
    const gr = g.createLinearGradient(0, top ? 0 : c.height, 0, top ? c.height : 0), hx = "#" + dk.toString(16).padStart(6, "0");
    gr.addColorStop(0, hx + "ff"), gr.addColorStop(0.75, hx + "00");
    (g.fillStyle = gr), g.fillRect(0, 0, c.width, c.height);
  }
  sc.textures.addCanvas(key, c);
  return key;
}

const LANES = [["b", 1.34, 300, 0.72, 11], ["t", 1.24, 300, 0.6, 22], ["L", 1.5, 760, 0.5, 33]];
function update(sc, dt) {
  const F = sc._spFg, world = sc.world, p = sc.player;
  if (!F || !world || !p) return;
  if (!fgOn()) {
    for (const o of F.pool.values()) o.im.destroy();
    return F.pool.clear();
  }
  const cam = sc.cameras.main, vw = cam.worldView, z = cam.zoom || 1;
  F.t -= dt;
  const check = F.t <= 0;
  check && (F.t = 0.12);
  const solid = (sx, sy) => world.solidAtPx(cam.scrollX + sx, cam.scrollY + sy);
  const spot = (b, pad) => [(b.x - vw.x) * z, (b.y - (b.h ?? 24) / 2 - vw.y) * z, (b.w ?? 16) / 2 + pad, (b.h ?? 24) / 2 + pad];
  if (check || !F.people) {
    F.people = [];
    for (const e of sc.enemies ?? []) !e.dead && e.body && Math.abs(e.body.x - p.cx) < 400 && F.people.push(spot(e.body, 8));
    sc.boss && !sc.boss.dead && sc.boss.body && F.people.push(spot(sc.boss.body, 10));
    for (const k of sc.fr?.pickups ?? []) F.people.push([(k.x - vw.x) * z, (k.y - vw.y) * z, 12, 12]);
  }
  const people = [spot(p.body, 20), ...F.people], live = new Set(), gx = cam.scrollX - world.lx(0);
  for (const [lane, f, cell, rate, salt] of LANES) {
    const list = F.kinds[lane];
    if (!list.length) continue;
    const vx = gx * f;
    for (let i = Math.floor((vx - 340) / cell), i1 = Math.floor((vx + W + 340) / cell); i <= i1; i++) {
      if (hash(i, F.seed, salt) > rate) continue;
      const kind = list[Math.floor(hash(i, F.seed, salt + 7) * list.length)], [kw, kh] = SIZE[kind], sx = (i + 0.15 + hash(i, F.seed, salt + 9) * 0.7) * cell - vx;
      if (sx < -kw || sx > W + kw) continue;
      const k = lane + i;
      live.add(k);
      let o = F.pool.get(k);
      if (!o) F.pool.set(k, (o = { a: 0, on: !1, im: sc.add.image(0, 0, tex(sc, F.m, kind, Math.floor(hash(i, F.seed, salt + 8) * 3), F.id)).setOrigin(0.5, lane === "t" ? 0 : 1).setScrollFactor(0).setDepth(43.6).setFlipX(hash(i, F.seed, salt + 10) > 0.5) }));
      const by = lane === "t" ? -10 : H + 12, q = kw * 0.3;
      if (check) o.on = lane === "t" ? solid(sx - q, 3) && solid(sx + q, 3) : lane === "b" ? solid(sx - q, H - 6) && solid(sx, H - 6) && solid(sx + q, H - 6) : solid(sx, H - 10) && (kind !== "beam" || solid(sx, 4));
      // 지상의 나무 천장: 땅 가까이에서만 (하늘 높이 오르면 사라진다)
      if (check && lane === "t" && F.leafTop.has(kind) && !o.on) { let r = !1; for (let y = H * 0.62; y < H && !r; y += 24) r = solid(sx, y); o.on = r; }
      let t = o.on ? 1 : 0;
      for (const [px, py, hw, hh] of people) if (Math.abs(px - sx) < kw * 0.36 + hw && (lane === "L" || (lane === "t" ? py - hh < by + kh * 0.82 : py + hh > by - kh * 0.82))) { t *= lane === "L" ? 0.16 : 0.34; break; }
      o.a += (t - o.a) * Math.min(1, dt * 5);
      o.im.setPosition(Math.round(sx * 2) / 2, by).setAlpha(o.a).setVisible(o.a > 0.01).setRotation(F.sway.has(kind) ? Math.sin(sc.time.now * 0.0009 + i * 1.7) * 0.012 : 0);
    }
  }
  for (const [k, o] of F.pool) if (!live.has(k)) (o.im.destroy(), F.pool.delete(k));
}
function clear(sc) {
  for (const o of sc._spFg?.pool.values() ?? []) o.im.destroy();
  sc._spFg = null;
}
export function build(sc, reg, m) {
  clear(sc);
  const z = reg.zone, cave = (z?.y ?? 0) > 0 || z?.kind === "dungeon", ks = m.fg;
  let seed = 7;
  for (const c of reg.id) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  sc._spFg = {
    m, id: reg.id, seed: seed % 99991, pool: new Map(), t: 0,
    kinds: { b: ks.filter((k) => !TOP.has(k) && !TALL.has(k)), t: ks.filter((k) => TOP.has(k)), L: ks.filter((k) => TALL.has(k)) },
    leafTop: new Set(cave || (z?.y ?? 0) < 0 ? [] : ["canopy", "snowpine"]),
    sway: new Set(["canopy", "vines", "moss", "chains", "reeds", "grass", "fern", "snowpine"]),
  };
  if (sc._spBound) return;
  sc._spBound = !0;
  const f = (_, d) => update(sc, Math.min(0.1, d / 1000));
  sc.events.on("postupdate", f);
  sc.events.once("shutdown", () => (sc.events.off("postupdate", f), clear(sc), (sc._spBound = !1)));
}
