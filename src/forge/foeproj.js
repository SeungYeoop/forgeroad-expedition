// 몬스터 투사체 고급화 (12/11): 더 크고 모양이 여럿인 도트 발사체 + 빛무리 · 속성 꼬리 · 발사 섬광 · 맞은 자리 터짐
//   빛 구슬(p_orb 등)은 몬스터마다 정해진 모양 6가지(혜성 · 창 · 번개 화살 · 소용돌이 · 세 알 · 초승달) 중 하나를 속성(없으면 구역) 색으로
//   물건 투사체: 돌 · 큰 돌(모난 바위가 구르며 먼지) · 가시(가시 돋친 줄기) · 화살(깃 달린 쇠촉 + 바람 줄) · 파동(초승 물결 + 잔상) · 점액(방울이 떨어짐)
//   크기는 늘리지 않고 크기 3단계로 다시 그린다. 맞는 판정 크기 배율은 balance.js FOE_PROJ
import { Buf, PAL5, pal5Of } from "./pfx.js";
import * as PFX from "./pfx.js";
import * as FXP from "./fxp.js";
import { FOE_PROJ } from "./balance.js";
// 빛 구슬 모양 → 구운 pixelfx 발사체 (모양은 그대로 여섯 가지, 색은 제 속성 · 구역 색)
const FXSHAPE = { comet: "arcane", lance: "ice", bolt: "lightning", swirl: "dark", cluster: "poison", crescent: "wind" };

const hs = (a, b = 0, c = 0) => { let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const strHash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const TAU = Math.PI * 2;
// 구역 색을 투사체용으로: 채도를 높이고 밝기를 가운데로 (옅은 구역 색이 밤 배경에서 회백색으로 묻히던 것)
function vivid(c) {
  let r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0;
  if (d > 0.001) h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : mx === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6;
  else h = 0.72; // 회색 구역은 보랏빛
  const S = 0.85, L = Math.min(0.6, Math.max(0.5, l));
  const q = L < 0.5 ? L * (1 + S) : L + S - L * S, P = 2 * L - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? P + (q - P) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? P + (q - P) * (2 / 3 - t) * 6 : P; };
  return (Math.round(f(h + 1 / 3) * 255) << 16) | (Math.round(f(h) * 255) << 8) | Math.round(f(h - 1 / 3) * 255);
}
const SHAPES = ["comet", "lance", "bolt", "swirl", "cluster", "crescent"];
const EL_OF = { p_fire: "fire", p_icicle: "ice", p_ebolt: "lightning", p_bolt: "lightning", p_bigbolt: "lightning", p_spore: "poison", p_void: "dark", p_shadow: "dark", p_arcane: "arcane" };
const SHAPE_OF = { p_fire: "comet", p_icicle: "lance", p_ebolt: "bolt", p_bolt: "bolt", p_bigbolt: "bolt", p_spore: "cluster", p_void: "swirl", p_shadow: "swirl", p_arcane: "swirl" };
const OBJ = { p_rock: "rock", p_bigrock: "bigrock", p_thorn: "thorn", p_arrow: "arrow", p_wave: "wave", sl_glob: "glob", p_sand: "rock", p_snowball: "rock" };
const ELS = { fire: 1, ice: 1, lightning: 1, poison: 1, dark: 1, light: 1, earth: 1, wind: 1, arcane: 1 };
const WOOD = [0xf0dcb0, 0xc89a60, 0x8a6236, 0x5a3c20, 0x22160c];
const THORN = [0xeef4c0, 0xb0c868, 0x6e8c3a, 0x3e5a26, 0x16200e];
const STONE = [0xe4dccc, 0xb0a490, 0x7a6e60, 0x4a4038, 0x1c1814];

// ── 그리기: 모두 오른쪽을 향해 (스프라이트가 날아가는 방향으로 돈다) ──
const DRAW = {
  // 혜성: 둥근 머리 + 일렁이는 불꼬리 + 떨어져 나가는 불티
  comet(B, f, n, W, H, P) {
    const cy = H / 2, r = H * 0.3, hx = W - r - 2;
    for (let x = 0; x < hx; x++) {
      const u = 1 - x / hx, t = r * Math.pow(1 - u, 0.7) * (0.85 + 0.3 * Math.sin(u * 9 - f * TAU / n * 2)), oy = Math.sin(u * 7 + f * TAU / n) * u * 1.6;
      for (let y = Math.floor(cy + oy - t); y <= cy + oy + t; y++) {
        const k = Math.abs(y - cy - oy) / Math.max(0.5, t), c = k < 0.35 && u < 0.45 ? P[1] : u < 0.55 ? P[2] : u < 0.8 ? P[3] : P[4];
        (u < 0.85 || hs(x, y, f) < 1.15 - u) && B.px(x, y, c);
      }
    }
    B.disc(hx, cy, r + 1, P[2]); B.disc(hx, cy, r, P[1]); B.disc(hx + r * 0.25, cy - r * 0.2, r * 0.45, P[0]);
    for (let i = 0; i < 4; i++) { const u = hs(i, f, 3); B.px(hx - r - 3 - u * hx * 0.8, cy + (hs(i, f, 5) - 0.5) * H * 0.8, u < 0.5 ? P[1] : P[2]); }
    B.outline(P[4], 0.75);
  },
  // 창: 모난 결정 창날 + 면 + 뒤 깃, 빛이 날을 따라 흐른다
  lance(B, f, n, W, H, P) {
    const cy = H / 2, tip = W - 1, base = W * 0.55, th = H * 0.32;
    B.tri(base, cy - th, tip, cy, base, cy + th, P[2]);
    B.tri(base, cy - th, tip, cy, base, cy, P[1]);
    for (let x = 3; x < base; x++) { B.px(x, cy - 1, P[1]); B.px(x, cy, P[2]); B.px(x, cy + 1, P[3]); }
    B.tri(2, cy - th * 1.3, 9, cy - 1, 4, cy - 1, P[3]); B.tri(2, cy + th * 1.3, 9, cy + 1, 4, cy + 1, P[3]);
    B.line(base, cy, tip - 1, cy, P[0]);
    const g = 3 + ((f / n) * (tip - 5)) | 0; B.px(g, cy - 1, P[0]); B.px(g + 1, cy - 1, P[0]);
    for (let i = 0; i < 3; i++) B.px(tip - 4 - hs(i, f) * (W - 6), cy + (hs(i, f, 2) - 0.5) * H * 0.9, P[0]);
    B.outline(P[4], 0.8);
  },
  // 번개 화살: 들쭉날쭉한 줄기(장마다 다름) + 쐐기 머리 + 가지
  bolt(B, f, n, W, H, P) {
    const cy = H / 2, hx = W - 5;
    let px = 0, py = cy;
    for (let i = 1; i <= 6; i++) {
      const x = (hx * i) / 6, y = i === 6 ? cy : cy + (hs(i, f, 9) - 0.5) * H * 0.6;
      B.line(px, py - 1, x, y - 1, P[2]); B.line(px, py + 1, x, y + 1, P[3]); B.line(px, py, x, y, i > 3 ? P[0] : P[1]);
      if (hs(i, f, 4) < 0.4) B.line(x, y, x - 4, y + (hs(i, f, 6) < 0.5 ? -4 : 4), P[2]);
      (px = x), (py = y);
    }
    B.tri(hx - 3, cy - H * 0.32, W - 1, cy, hx - 3, cy + H * 0.32, P[1]); B.line(hx - 2, cy, W - 2, cy, P[0]);
    B.outline(P[4], 0.7);
  },
  // 소용돌이: 가운데 알 + 세 갈래 나선 팔이 돈다
  swirl(B, f, n, W, H, P) {
    const cx = W - H / 2 - 1, cy = H / 2, r = H * 0.22;
    for (let k = 0; k < 3; k++) for (let t = 0; t <= 1; t += 0.04) {
      const a = (f / n) * TAU + (k * TAU) / 3 + t * 2.6, rr = r + t * H * 0.3, x = cx + Math.cos(a) * rr - t * t * W * 0.25, y = cy + Math.sin(a) * rr * 0.9;
      B.px(x, y, t < 0.35 ? P[1] : t < 0.7 ? P[2] : P[3]); t < 0.5 && B.px(x + 1, y, P[2]);
    }
    for (let x = 0; x < cx - r; x++) hs(x, f, 1) < 0.35 * (x / cx) && B.px(x, cy + (hs(x, f, 2) - 0.5) * H * 0.5, P[3]);
    B.disc(cx, cy, r + 1, P[3]); B.disc(cx, cy, r, P[2]); B.disc(cx + 0.5, cy - 0.5, r * 0.55, P[1]); B.px(cx + 1, cy - 1, P[0]);
    B.outline(P[4], 0.75);
  },
  // 세 알: 세 방울이 서로 돌며 날아온다 (가는 끈으로 이어짐)
  cluster(B, f, n, W, H, P) {
    const cx = W - H / 2 - 1, cy = H / 2, R = H * 0.26, r = Math.max(2, H * 0.2), pts = [];
    for (let k = 0; k < 3; k++) { const a = (f / n) * TAU + (k * TAU) / 3; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
    for (let k = 0; k < 3; k++) B.line(...pts[k], ...pts[(k + 1) % 3], P[3], 0.7);
    for (const [x, y] of pts) for (let i = 1; i <= 5; i++) hs(x | 0, i, f) < 0.6 && B.px(x - i * 2, y + (hs(i, f) - 0.5) * 2, i < 3 ? P[2] : P[3]);
    for (const [x, y] of pts) { B.disc(x, y, r + 0.6, P[3]); B.disc(x, y, r, P[2]); B.px(x - 0.5, y - 0.8, P[0]); B.px(x + 0.5, y - 0.8, P[1]); }
    B.outline(P[4], 0.75);
  },
  // 초승달 날: 돌면서 날아오는 휜 날 (스프라이트가 직접 돈다)
  crescent(B, f, n, W, H, P) {
    const c = H / 2, R = H / 2 - 1.5;
    for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
      const d1 = Math.hypot(x - c, y - c), d2 = Math.hypot(x - c - R * 0.55, y - c);
      if (d1 <= R && d2 > R * 0.85) B.px(x + (W - H) / 2, y, d1 > R - 1.2 ? P[0] : d2 < R * 1.05 ? P[3] : P[2]);
    }
    B.outline(P[4], 0.8);
  },
  // 모난 바위: 잡음 섞인 다각형 · 왼쪽 위 빛 · 금 · 이끼 점
  rock(B, f, n, W, H, P, seed = 1) {
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 1.5, k = 7;
    const rad = (a) => { const t = ((a / TAU) * k) % k, i = Math.floor(t), u = t - i; return R * (0.78 + 0.22 * (hs(i, seed) * (1 - u) + hs((i + 1) % k, seed) * u)); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = (Math.atan2(y - cy, x - cx) + TAU) % TAU, d = Math.hypot(x - cx, y - cy), rr = rad(a);
      if (d > rr) continue;
      const lit = (-(x - cx) - (y - cy)) / (R * 1.4) + (hs(x, y, seed) - 0.5) * 0.35;
      B.px(x, y, d > rr - 1 ? P[3] : lit > 0.45 ? P[0] : lit > 0.1 ? P[1] : lit > -0.35 ? P[2] : P[3]);
    }
    for (let i = 0; i < 3; i++) { const a = hs(i, seed, 4) * TAU; B.line(cx + Math.cos(a) * R * 0.2, cy + Math.sin(a) * R * 0.2, cx + Math.cos(a + 0.4) * R * 0.7, cy + Math.sin(a + 0.4) * R * 0.7, P[4], 0.8); }
    B.outline(P[4], 0.9);
  },
  // 가시: 가늘어지는 줄기 + 양옆으로 뒤로 젖힌 가시 + 밝은 끝
  thorn(B, f, n, W, H, P) {
    const cy = H / 2, L = W - 2;
    for (let x = 0; x <= L; x++) { const t = 1.6 * (1 - x / L) + 0.6; for (let y = Math.floor(cy - t); y <= cy + t; y++) B.px(x, y, y < cy - 0.4 ? P[1] : y > cy + 0.4 ? P[3] : P[2]); }
    for (let i = 0; i < 4; i++) { const x = 3 + (i * (L - 6)) / 4, s = i % 2 ? 1 : -1; B.tri(x, cy + s * 1, x + 4, cy + s * 0.5, x - 1, cy + s * (H * 0.42), P[2]); B.px(x - 1, cy + s * (H * 0.42), P[1]); }
    B.px(L, cy, P[0]); B.px(L - 1, cy, P[0]);
    B.outline(P[4], 0.85);
  },
  // 화살: 쇠촉 · 나무 살 · 붉은 깃 + 뒤로 바람 줄 (장마다 흔들)
  arrow(B, f, n, W, H, P) {
    const cy = Math.floor(H / 2), L = W - 1;
    for (let i = 0; i < 3; i++) { const y = cy + (i - 1) * 2, x0 = (hs(i, f) * 4) | 0; B.line(x0, y, x0 + 3 + ((hs(i, f, 2) * 3) | 0), y, 0xe8f0f8, 0.5); }
    B.line(6, cy, L - 5, cy, WOOD[2]); B.line(6, cy - 1, L - 5, cy - 1, WOOD[1], 0.6);
    B.tri(L - 6, cy - 3, L, cy, L - 6, cy + 3, 0x8a929e); B.line(L - 6, cy - 1, L - 1, cy, 0xe0e8f0); B.px(L - 6, cy + 2, 0x3a3e48);
    B.tri(6, cy, 11, cy, 6, cy - 3, 0xc83a2e); B.tri(6, cy, 11, cy, 6, cy + 3, 0x8a1e1a); B.px(7, cy - 2, 0xf0d0c0);
    B.outline(0x14100c, 0.8);
  },
  // 파동: 세로로 선 초승 물결 두 겹 (장마다 일렁)
  wave(B, f, n, W, H, P) {
    const cy = H / 2;
    for (let L = 0; L < 2; L++) for (let y = 1; y < H - 1; y++) {
      const v = (y - cy) / (H / 2 - 1), bend = (1 - v * v) * W * 0.32, x = W - 3 - L * 5 - (W * 0.32 - bend) + Math.sin(y * 0.8 + f * TAU / n) * 0.8;
      const c = L ? P[3] : Math.abs(v) < 0.5 ? P[0] : P[1];
      B.px(x, y, c); B.px(x - 1, y, L ? P[4] : P[2]); L || B.px(x - 2, y, P[3], 0.7);
    }
    B.outline(P[4], 0.6);
  },
};
const SIZES = { comet: [[24, 12], [34, 16], [46, 22]], lance: [[22, 9], [30, 11], [40, 15]], bolt: [[24, 11], [32, 14], [44, 18]], swirl: [[22, 14], [30, 18], [40, 24]], cluster: [[22, 14], [28, 18], [36, 24]], crescent: [[14, 14], [18, 18], [26, 26]],
  rock: [[11, 11], [15, 15], [20, 20]], bigrock: [[20, 20], [26, 26], [32, 32]], thorn: [[18, 8], [24, 9], [30, 11]], arrow: [[22, 7], [26, 7], [30, 9]], wave: [[16, 22], [20, 30], [26, 40]] };
const NF = { comet: 8, lance: 8, bolt: 6, swirl: 8, cluster: 8, crescent: 1, rock: 1, bigrock: 1, thorn: 1, arrow: 4, wave: 6 };

function bake(sc, key, shape, sz, P, seed) {
  if (sc.textures.exists(key)) return key;
  const [W, H] = SIZES[shape][sz], n = NF[shape], c = document.createElement("canvas");
  c.width = W * n, c.height = H;
  const g = c.getContext("2d"), img = g.createImageData(c.width, H), v = new Uint32Array(img.data.buffer);
  for (let f = 0; f < n; f++) {
    const B = new Buf(W, H);
    (DRAW[shape] ?? DRAW.rock)(B, f, n, W, H, P, seed);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) v[y * c.width + f * W + x] = B.d[y * W + x];
  }
  g.putImageData(img, 0, 0);
  sc.textures.addSpriteSheet(key, c, { frameWidth: W, frameHeight: H });
  n > 1 && !sc.anims.exists(key) && sc.anims.create({ key, frames: sc.anims.generateFrameNumbers(key, { start: 0, end: n - 1 }), frameRate: shape === "bolt" ? 18 : 14, repeat: -1 });
  return key;
}

// 투사체 하나의 모습 정하기 → { key, shape, el, P, spin, glow }
export function look(sc, key, ehit, radius) {
  const sz = radius < 6 ? 0 : radius < 11 ? 1 : 2, obj = OBJ[key];
  const elRaw = EL_OF[key] ?? (ELS[ehit?.element] ? ehit.element : null);
  const zc = vivid(sc.__zoneCol ?? 0x8a88f0);
  if (obj) {
    if (obj === "glob") return { key: null, shape: "glob", el: elRaw ?? "poison", P: PAL5[elRaw] ?? PAL5.poison, spin: 0, glow: 0 };
    const P = obj === "thorn" ? THORN : obj === "arrow" ? WOOD : obj === "wave" ? (elRaw ? PAL5[elRaw] : pal5Of(zc)) : elRaw === "ice" ? PAL5.ice : STONE;
    const seed = (strHash(String(ehit?.attacker?.def?.id ?? "r")) % 5) + 1;
    const k = `fp_${obj}_${sz}_${obj === "wave" ? (elRaw ?? zc.toString(16)) : obj === "rock" || obj === "bigrock" ? `${elRaw === "ice" ? "i" : "s"}${seed}` : "o"}`;
    return { key: bake(sc, k, obj, sz, P, seed), shape: obj, el: obj === "wave" ? elRaw ?? "arcane" : obj === "thorn" ? "thorn" : obj === "arrow" ? "arrow" : "earth", P, spin: obj === "rock" || obj === "bigrock" ? 1 : 0, glow: obj === "wave" ? 1 : 0 };
  }
  if (key !== "p_orb" && !EL_OF[key]) return null; // 모르는 그림은 그대로
  const id = String(ehit?.attacker?.def?.id ?? key), shape = SHAPE_OF[key] ?? SHAPES[strHash(id) % SHAPES.length];
  const el = elRaw ?? "zone", P = el === "zone" ? pal5Of(zc) : PAL5[el];
  const fs = FXSHAPE[shape], own = el !== "zone", src = own && (shape === "comet" || shape === "swirl" || fs === el) ? el : fs;
  if (FXP.need(sc, src)) {
    const base = `${src}.proj${Math.min(2, sz + 1)}`, key2 = src === el ? base : FXP.tinted(sc, base, P[2]);
    return { key: key2, shape, el: own ? el : "arcane", P, spin: 0, glow: 0 };
  }
  const k = `fp_${shape}_${sz}_${el === "zone" ? zc.toString(16) : el}`;
  return { key: bake(sc, k, shape, sz, P), shape, el: el === "zone" ? "arcane" : el, P, spin: shape === "crescent" ? 1 : 0, glow: 1 };
}

// 발사: 스프라이트를 새 그림으로 · 빛무리 · 발사 섬광 · 판정 크기
export function dress(sc, E, key, ehit, radius) {
  const L = look(sc, key, ehit, radius);
  E.fp = null;
  if (!L) return;
  E.fp = L;
  if (L.key) {
    FXP.has(L.key) || E.sprite.setTexture(L.key, 0);
    E.sprite.setScale(1).clearTint();
    sc.anims.exists(L.key) ? E.sprite.play(L.key, !0) : E.sprite.stop();
    E.pfx = null;
  }
  E.radius *= L.shape === "glob" ? 1.15 : FOE_PROJ.radius;
  E.fpSpin = L.spin ? (L.shape === "crescent" ? 14 : 7) * (E.vx < 0 ? -1 : 1) : 0;
  L.spin && ((E.rotate = !1), (E.spin = !1));
  E.fpT = 0;
  if (L.glow) {
    const big = (SIZES[L.shape]?.[radius < 6 ? 0 : radius < 11 ? 1 : 2]?.[1] ?? 16) / 16;
    E.halo = sc.add.image(E.x, E.y, "vx_soft").setDepth(24.8).setBlendMode(1).setTint(L.P[2]).setAlpha(0.5).setScale(1.1 * big);
  }
  // 발사 섬광: 속성 색 작은 터짐
  sc.fx?.burst?.("spark", E.x, E.y, 5, L.P[1]);
}

const dot = (sc, x, y, w, h, c, o) => {
  const r = sc.add.rectangle(Math.round(x), Math.round(y), w, h, c).setDepth(o.d ?? 24.9);
  sc.tweens.add({ targets: r, alpha: 0, x: r.x + (o.dx ?? 0), y: r.y + (o.dy ?? 0), duration: o.t ?? 300, ease: o.ease ?? "Quad.easeOut", onComplete: () => r.destroy() });
};
// 날아가는 중: 빛무리 따라가기 · 돌기 · 속성 꼬리
export function tick(sc, E, dt) {
  const L = E.fp;
  if (!L) return;
  E.fpSpin && (E.sprite.rotation += E.fpSpin * dt);
  if (E.halo) E.halo.setPosition(E.x, E.y).setAlpha(0.38 + Math.sin((E.fpT * 9) % TAU) * 0.12);
  E.fpT += dt;
  if ((E.fpTr = (E.fpTr ?? 0) - dt) > 0) return;
  E.fpTr = 0.035;
  const P = L.P, bx = E.x - E.vx * 0.03, by = E.y - E.vy * 0.03, r = () => Math.random() - 0.5;
  switch (L.el) {
    case "fire": dot(sc, bx + r() * 4, by + r() * 4, 1, 1, Math.random() < 0.5 ? P[0] : P[1], { dy: -10 - Math.random() * 8, dx: r() * 6, t: 380 }); Math.random() < 0.3 && dot(sc, bx, by, 2, 2, 0x4a403a, { dy: -8, t: 520, d: 24.7 }); break;
    case "ice": dot(sc, bx + r() * 6, by + r() * 6, 1, 1, P[0], { t: 420, ease: "Linear" }); Math.random() < 0.4 && dot(sc, bx, by, 2, 2, P[1], { dx: r() * 4, dy: r() * 4, t: 300 }); break;
    case "lightning": { const a = Math.random() * TAU, l = 3 + Math.random() * 3; for (let i = 0; i < l; i++) dot(sc, bx + Math.cos(a) * i + r() * 1.5, by + Math.sin(a) * i + r() * 1.5, 1, 1, i < 2 ? P[0] : P[1], { t: 90, ease: "Linear" }); break; }
    case "poison": Math.random() < 0.6 && dot(sc, bx + r() * 4, by, 2, 2, P[2], { dy: 14, t: 420, ease: "Quad.easeIn" }); dot(sc, bx, by, 1, 1, P[1], { t: 250 }); break;
    case "dark": dot(sc, bx + r() * 5, by + r() * 5, 2, 2, Math.random() < 0.5 ? P[3] : P[1], { dx: -E.vx * 0.04 + r() * 6, dy: -4 + r() * 6, t: 420 }); break;
    case "light": dot(sc, bx + r() * 6, by + r() * 6, 1, 3, P[0], { t: 200 }); break;
    case "thorn": Math.random() < 0.35 && dot(sc, bx, by, 1, 1, P[2], { dy: 8, dx: r() * 6, t: 360 }); break;
    case "arrow": dot(sc, bx, by, 3, 1, 0xe8f0f8, { t: 140, ease: "Linear" }); break;
    case "earth": Math.random() < 0.7 && dot(sc, bx + r() * 4, by + r() * 4, 2, 2, Math.random() < 0.5 ? 0x8a7a66 : 0x5a4e42, { dy: 6, dx: r() * 4, t: 380 }); break;
    default: dot(sc, bx + r() * 5, by + r() * 5, 1, 1, Math.random() < 0.5 ? P[0] : P[1], { dx: r() * 6, dy: r() * 6, t: 300 });
  }
  // 파동 · 큰 빛 투사체: 잔상 한 장
  if ((L.shape === "wave" || L.shape === "comet" || L.shape === "lance") && (E.fpGh = (E.fpGh ?? 0) + 1) % 2 === 0 && E.sprite.frame) {
    const g = sc.add.image(E.sprite.x, E.sprite.y, E.sprite.texture.key, E.sprite.frame.name).setRotation(E.sprite.rotation).setDepth(24.85).setAlpha(0.35).setBlendMode(1);
    sc.tweens.add({ targets: g, alpha: 0, duration: 160, onComplete: () => g.destroy() });
  }
}

// 끝: 빛무리 지우기 · 맞은 자리 터짐(터지는 투사체는 엔진이 따로 터뜨린다)
export function end(sc, E) {
  const L = E.fp;
  E.halo && (E.halo.destroy(), (E.halo = null));
  E.fp = null;
  if (!L || L.quiet || E.aoe > 0 || !sc.add) return;
  const x = E.x, y = E.y;
  if (L.el === "earth" || L.el === "thorn" || L.el === "arrow") {
    for (let i = 0; i < 5; i++) dot(sc, x, y, 2, 2, L.P[1 + (i % 3)], { dx: (Math.random() - 0.5) * 20, dy: -6 - Math.random() * 10, t: 320 });
    return;
  }
  const k = PFX.ensure(sc, ELS[L.el] ? L.el : "arcane", "burst", 0, L.P, `fp${L.P[2].toString(16)}`);
  const sp = PFX.sprite(sc, k, x, y).setDepth(29);
  sp.play(k), sp.once("animationcomplete", () => sp.destroy());
}
