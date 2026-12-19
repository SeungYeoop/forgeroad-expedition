// 달밤 (2026-12-02): 게임 전체를 타이틀 화면처럼 — 달빛 색 보정 · 밤하늘과 달 · 안개 · 반딧불
//   색 보정은 카메라마다 셰이더 한 번. 밝고 진한 빛(불 · 마법 · 전리품 · 등불)은 원래 색을 지킨다
//   world = 거점 · 탐험 (cave 0~1: 지하 · 실내는 덜 어둡게) · ui = HUD · 가방 · 결과 (갈색 종이와 나무 → 달빛 은보라, 금 · 빨강 · 희귀도 색은 그대로)
import { undergroundState } from "./underground.js";
import * as SCAPE from "./scape.js";
import { palOf } from "./vfx.js";
import { pixelizeCanvas } from "./bgpix.js";
import { VIEW } from "./view.js";
let R = null;
export const bindMoon = (r) => (R = r);
const W = 640, H = 360, KEY = "MoonGrade";

const FRAG = `
precision mediump float;
uniform sampler2D uMainSampler;
uniform vec2 uPx;
uniform vec2 uRes;
uniform float uMode;
uniform float uCave;
uniform float uExp;
uniform vec3 uTint;
uniform vec3 uShade;
uniform vec3 uHigh;
uniform float uHue;
uniform vec4 uL[12];
uniform vec3 uLc[12];
varying vec2 outTexCoord;
float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 at(vec2 d) { return texture2D(uMainSampler, outTexCoord + uPx * d).rgb; }
vec3 hot(vec3 c) { return c * smoothstep(0.55, 1.0, max(c.r, max(c.g, c.b))); }
void main() {
  vec4 t = texture2D(uMainSampler, outTexCoord);
  if (t.a < 0.003) { gl_FragColor = t; return; }
  vec3 c = t.rgb / t.a;
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), ch = mx - mn, L = lum(c);
  if (uMode > 0.5) {
    // 창: 색은 그대로 두고(구분이 먼저) 아주 옅은 달빛만. 밝고 진한 색은 손대지 않는다
    float k = 1.0 - smoothstep(0.25, 0.6, ch);
    gl_FragColor = vec4(clamp(mix(c, c * vec3(0.93, 0.95, 1.06), k), 0.0, 1.0) * t.a, t.a);
    return;
  }
  // 밝고 진한 빛(불 · 마법 · 전리품)은 남긴다
  float glow = smoothstep(mix(0.84, 0.62, uCave), mix(1.0, 0.9, uCave), mx) * smoothstep(mix(0.58, 0.36, uCave), mix(0.82, 0.6, uCave), ch);
  vec3 n = c;
  // 풀빛 → 옥빛, 흙 · 마른 잎 → 라벤더
  float grn = smoothstep(0.02, 0.16, c.g - max(c.r * 0.96, c.b));
  n = mix(n, vec3(L * 0.62, L * 1.10, L * 1.06), grn * 0.5 * uHue);
  float warm = smoothstep(0.03, 0.2, c.r - c.b) * (1.0 - smoothstep(0.58, 0.8, ch)) * (1.0 - grn);
  n = mix(n, vec3(L * 1.04, L * 0.92, L * 1.22), warm * uHue * (0.4 + 0.25 * smoothstep(0.3, 0.5, ch)));
  // 달빛 세기
  n *= uTint;
  n *= uExp;
  // 그늘 = 깊은 보라 쪽빛 · 가운데 = 푸른 은빛 · 밝은 곳 = 진주빛
  n += uShade * (1.0 - smoothstep(0.0, 0.5, L));
  n += vec3(-0.01, 0.018, 0.02) * smoothstep(0.35, 0.7, L);
  n = mix(n, uHigh * L, smoothstep(0.62, 1.0, L) * 0.5);
  n = mix(n, c * vec3(0.97, 0.97, 1.03), glow * 0.85);
  // 몽환적인 번짐: 가까운 빛 + 먼 빛무리 + 화면 전체의 옅은 비눗막
  vec3 b1 = at(vec2(2.0, 0.0)) + at(vec2(-2.0, 0.0)) + at(vec2(0.0, 2.0)) + at(vec2(0.0, -2.0));
  vec3 b2 = at(vec2(5.0, 3.0)) + at(vec2(-5.0, -3.0)) + at(vec2(3.0, -5.0)) + at(vec2(-3.0, 5.0));
  vec3 b3 = at(vec2(9.0, -4.0)) + at(vec2(-9.0, 4.0)) + at(vec2(4.0, 9.0)) + at(vec2(-4.0, -9.0));
  vec3 soft = (b1 + b2 + b3) / 12.0;
  vec3 h = hot(b1 * 0.25) * 0.07 + hot(b2 * 0.25) * 0.09 + hot(b3 * 0.25) * 0.09;
  n += h * vec3(0.84, 0.92, 1.1);
  vec3 ss = soft * vec3(0.62, 0.68, 1.0);
  n = mix(n, 1.0 - (1.0 - n) * (1.0 - ss * 0.26), 0.5);
  // 광원: 횃불 · 화로 · 수정 · 마법 둘레는 제 색을 되찾고, 밝기 기울기를 요철로 보아 빛 쪽 면이 더 밝다
  float gx = lum(at(vec2(1.0, 0.0))) - lum(at(vec2(-1.0, 0.0))), gy = lum(at(vec2(0.0, 1.0))) - lum(at(vec2(0.0, -1.0)));
  vec3 nr = normalize(vec3(-gx * 2.2, -gy * 2.2, 1.0)), li = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    vec4 q = uL[i];
    vec2 d = (q.xy - outTexCoord) * uRes;
    float k = length(d) / max(q.z, 1.0);
    if (k < 1.0 && q.w > 0.0) {
      vec3 ld = normalize(vec3(d, q.z * 0.4));
      li += uLc[i] * (q.w * (1.0 - k) * (1.0 - k) * (0.45 + 0.8 * max(dot(nr, ld), 0.0)));
    }
  }
  li = li / (1.0 + li * 0.75);
  // 이미 밝은 면은 덜 받는다 (흰 돌 · 구름이 타지 않게)
  n += (c * 1.15 + 0.02) * li * (1.0 - 0.72 * smoothstep(0.28, 0.72, L));
  // 밝은 곳이 하얗게 타지 않게 어깨를 눕힌다
  n = max(n, 0.0);
  vec3 m = min(n, 1.0);
  n = mix(n, m * m * (3.0 - 2.0 * m), 0.4 * (1.0 - uCave));
  vec3 ex = max(n - 0.64, 0.0);
  n = min(n, 0.64) + 0.36 * (1.0 - exp(-ex * 2.5)) * vec3(0.95, 0.98, 1.04);
  // 가장자리 쪽빛 그늘
  vec2 q = outTexCoord - 0.5;
  float v = smoothstep(0.3, 0.8, length(q * vec2(1.0, 1.05)));
  n = mix(n, n * (0.3 + uTint * 0.36) + uShade * 0.2, v * 0.66);
  gl_FragColor = vec4(clamp(n, 0.0, 1.0) * t.a, t.a);
}`;
let CLS = null;
const NL = 12, NOL = new Float32Array(NL * 4), NOLC = new Float32Array(NL * 3);
// 거점 · 기본 달빛
const LOOK0 = { tint: [0.63, 0.69, 1.02], shade: [0.034, 0.02, 0.085], high: [0.72, 0.79, 0.97], hue: 1 };
// 구역 색에서 화면 보정값: 달밤은 지키되 구역마다 빛과 그늘의 색이 다르다 (데드 셀처럼)
function lookOf(m, cave) {
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), hz = SCAPE.rgbOf(m.haze), lt = SCAPE.rgbOf(m.lit), t0 = mixc(hz, lt, 0.45), mx = Math.max(...t0), k = cave ? 1.02 : 0.9;
  const tint = mixc([0.78, 0.8, 0.92], t0.map((v) => v / mx), 0.42).map((v) => v * k), dp = mixc(SCAPE.rgbOf(m.deep), SCAPE.rgbOf(m.sky[1]), 0.7);
  return { tint, shade: dp.map((v) => v * 0.26 + 0.008), high: mixc(lt, [1, 1, 1], 0.25).map((v) => v * 0.95), hue: cave ? 0.3 : 0.62 };
}
function pipe(game) {
  if (game.renderer?.type !== R.Phaser.WEBGL) return !1;
  if (CLS) return !0;
  CLS = class extends R.Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
    constructor(g) {
      super({ game: g, name: KEY, fragShader: FRAG });
      this.mode = 0;
      this.cave = 0;
    }
    onPreRender() {
      this.set2f("uPx", 1 / this.renderer.width, 1 / this.renderer.height);
      this.set2f("uRes", this.renderer.width, this.renderer.height);
      this.set1f("uMode", this.mode);
      this.set1f("uCave", this.cave);
      this.set1f("uExp", this.exp ?? 1);
      const L = this.look ?? LOOK0;
      this.set3f("uTint", ...L.tint);
      this.set3f("uShade", ...L.shade);
      this.set3f("uHigh", ...L.high);
      this.set1f("uHue", L.hue);
      this.set4fv("uL", this.lights ?? NOL);
      this.set3fv("uLc", this.lcols ?? NOLC);
    }
  };
  game.renderer.pipelines.addPostPipeline(KEY, CLS);
  return !0;
}
export function grade(sc, ui = !1, cave = 0, exp = 1) {
  const cam = sc.cameras?.main;
  if (!cam || !pipe(sc.game)) return;
  try {
    if (!cam.postPipelines.some((p) => p.name === KEY || p instanceof CLS)) cam.setPostPipeline(KEY);
    for (const p of cam.postPipelines) p instanceof CLS && ((p.mode = ui ? 1 : 0), (p.cave = cave), (p.exp = exp));
  } catch (e) {
    console.warn("moon", e);
  }
}
export function ungrade(sc) {
  const cam = sc.cameras?.main;
  try { for (const p of [...(cam?.postPipelines ?? [])]) (p.name === KEY || p instanceof CLS) && cam.removePostPipeline(p); } catch (e) { console.warn("moon", e); }
}
// 장면이 만들어질 때마다 건다 (main.js 게임 시작 직후 한 번 부른다). 타이틀은 자기 달밤이 따로 있다
//   거점 창은 같은 장면에 그려지므로, 깊이 98부터는 보정 없는 둘째 카메라가 그린다 (마우스 판정이 어긋나지 않게 스크롤을 똑같이 맞춘다)
const UI_DEPTH = 98;
function splitUi(sc, from = UI_DEPTH, on = null) {
  const cm = sc.cameras, main = cm.main, ui = cm.add(0, 0, VIEW.w, VIEW.h, !1, "mnUi");
  cm.main = main;
  ui.transparent = !0;
  // 나누기는 view.js가 willRender에 건다 (패드에서 월드만 확대될 때는 화면에 붙은 것만 창 카메라로)
  sc.__isUi = (o) => o.depth >= from && (!(main.__vz > 1) || o.scrollFactorX === 0);
  ui.__keep = sc.__isUi;
  main.__keep ??= (o) => !sc.__isUi(o);
  const f = () => {
    ui.setVisible(!on || on());
    ui.setScroll(main.scrollX, main.scrollY).setZoom(main.zoom / (main.__vz || 1));
    const fe = main.fadeEffect;
    ui.setAlpha(fe?.isRunning || fe?.isComplete ? 1 - (fe.alpha ?? 0) : 1);
  };
  sc.events.on("prerender", f);
  sc.events.on("postupdate", f);
  sc.events.once("shutdown", () => (sc.events.off("prerender", f), sc.events.off("postupdate", f)));
}
export function install(game) {
  const go = () => {
    for (const s of game.scene.scenes) {
      const k = s.sys.settings.key;
      if (k === "Hub" || k === "Run") s.sys.events.on("create", () => (grade(s, !1, s._moonIn ? 0.8 : 0, s._moonIn ? 1.06 : 0.84), k === "Hub" ? (hub(s), splitUi(s)) : splitUi(s, 10100, () => !!s.frLoad)));
      else if (k === "Hud" || k === "Result") s.sys.events.on("create", () => grade(s, !0));
    }
  };
  game.isRunning ? go() : game.events.once("ready", go);
}

// ── 그림: 달 · 안개 ──────────────────────────────────
function put(sc, key, w, h, f) {
  if (sc.textures.exists(key)) return key;
  const t = sc.textures.createCanvas(key, w, h), g = t.getContext(), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); c && im.data.set(c, (y * w + x) * 4); }
  g.putImageData(im, 0, 0);
  t.refresh();
  return key;
}
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dith = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
const CRATERS = [[-8, -6, 6], [7, 4, 8], [-4, 11, 5], [11, -11, 4], [-14, 5, 4], [2, -15, 3]];
const moonKey = (sc) => put(sc, "mn_moon", 140, 140, (x, y) => {
  const dx = x - 69.5, dy = y - 69.5, d = Math.hypot(dx, dy), r = 31;
  if (d > r) {
    const a = Math.exp(-(d - r) / 13) * 0.42 + (Math.abs(d - r - 12) < 0.7 ? 0.14 : 0), q = Math.max(0, Math.floor(a * 14 + dith(x, y) + 0.5) / 14);
    return q > 0 && d < 69 ? [176, 196, 255, q * 255] : null;
  }
  let t = 0.8 - (dx + dy) / 110;
  for (const [a, b, s] of CRATERS) { const e = Math.hypot(dx - a, dy - b) / s; e < 1 && (t -= 0.2 * (1 - e * 0.6)); }
  d > r - 1.5 && (t += 0.1);
  t = Math.max(0, Math.min(1, Math.floor(t * 7 + dith(x, y) * 0.8 + 0.5) / 7));
  return [150 + t * 105, 154 + t * 98, 218 + t * 30, 255];
});
const mistKey = (sc) => put(sc, "mn_mist", 320, 72, (x, y) => {
  const u = (x / 320) * Math.PI * 2, v = y / 72;
  const n = 0.5 + 0.2 * Math.sin(u * 2 + v * 5) + 0.16 * Math.sin(u * 3 - v * 8 + 1) + 0.12 * Math.sin(u * 7 + v * 11 + 2) + 0.08 * Math.sin(u * 11 - v * 17);
  return [200, 212, 255, Math.max(0, n - 0.25) * Math.sin(v * Math.PI) ** 1.5 * 150];
});
const hash = (s) => { let h = 7; for (const c of String(s)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h; };

// 오로라 장막 (640×150 가로로 이어진다): 위는 보라, 아래 끝은 옥빛. 세로 결이 흐른다
const auroraKey = (sc, n) => put(sc, "mn_aur" + n, 640, 150, (x, y) => {
  const u = (x / 640) * Math.PI * 2, f = n ? 1 : -1;
  const edge = 92 + 22 * Math.sin(u * 2 + n * 2) + 12 * Math.sin(u * 5 * f + 1) + 5 * Math.sin(u * 11 + n);
  const d = edge - y;
  if (d < 0) return d > -5 ? [150, 255, 225, (1 + d / 5) * 60] : null;
  const ray = 0.5 + 0.28 * Math.sin(u * 23 + Math.sin(u * 4) * 3) + 0.22 * Math.sin(u * 41 * f + n), len = 46 + 34 * (0.5 + 0.5 * Math.sin(u * 3 + n * 3));
  const a = Math.exp(-d / len) * (0.3 + 0.7 * ray) * Math.min(1, y / 18) * (0.45 + 0.55 * Math.sin(u + n * 2.4) ** 2), k = Math.min(1, d / 70);
  return [110 + k * 90, 245 - k * 130, 220 + k * 35, a * 190];
});
// 달빛줄기
const beamKey = (sc) => put(sc, "mn_beam", 90, 320, (x, y) => {
  const c = 45, w = 10 + y * 0.1, d = Math.abs(x - c) / w;
  return d > 1 ? null : [200, 220, 255, (1 - d) ** 1.6 * (1 - y / 320) ** 1.2 * 150];
});

// 밤 장면에 쓰는 그림 미리 만들기 (타이틀에서 한 장씩 — boot.js)
export function* warm(sc) {
  for (const f of [moonKey, mistKey, beamKey, (s) => auroraKey(s, 0), (s) => auroraKey(s, 1)]) f(sc), yield;
}

// 구역 밤하늘: 위 → 가운데 → 지평선, 점으로 섞어 띠가 없게
const skyKey = (sc, m, id) => {
  const C = m.sky.map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]), k0 = `mn_sky__${id}`;
  if (sc.textures.exists(k0)) return k0;
  // ⑥ 6-3: 하늘도 24색 도트
  return void skyRaw(sc, k0, C), ((t) => (pixelizeCanvas(t.getSourceImage(), 24, { alpha: !1 }), t.refresh()))(sc.textures.get(k0)), k0;
};
const skyRaw = (sc, k0, C) => {
  return put(sc, k0, W, H, (x, y) => {
    const t = Math.min(1, Math.max(0, y / 300 + dith(x, y) * 0.035)), a = t < 0.55 ? C[0] : C[1], b = t < 0.55 ? C[1] : C[2], k = t < 0.55 ? t / 0.55 : ((t - 0.55) / 0.45) ** 1.25;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 255];
  });
};
// ── 밤하늘 · 오로라 · 달빛줄기 · 안개 · 반딧불 · 빛 잎 ──
//   o: { sky 하늘을 어둡게 할 세기, moon [x, y], aur 오로라 세기, beam 줄기 수, mist, fly, petal, deep 동굴 바닥 빛, d 하늘 깊이 }
function scene(sc, o) {
  const mo = o.mood, mc = mo?.mc ?? 0xb0c0ff;
  clear(sc);
  const A = (sc.mnObjs = []), add = (x) => (A.push(x), x.setScrollFactor(0), x), ADD = R.Phaser.BlendModes.ADD, D = o.d ?? -99.6, D2 = o.d2;
  (A.d2 = D2), (A.d1 = D);
  if (o.sky && mo) {
    add(sc.add.image(0, 0, skyKey(sc, mo, o.id)).setOrigin(0).setDepth(D));
  } else if (o.sky) {
    const g = add(sc.add.graphics().setDepth(D));
    for (let i = 0; i < 90; i++) {
      const k = i / 90, c = k < 0.5 ? [13 + k * 46, 12 + k * 30, 62 + k * 70] : [36 + (k - 0.5) * 130, 27 + (k - 0.5) * 90, 97 + (k - 0.5) * 90];
      g.fillStyle((c[0] << 16) | (c[1] << 8) | Math.round(c[2]), o.sky * (1 - k * 0.6)).fillRect(0, i * 4, W, 4);
    }
  }
  if (o.sky) {
    for (let i = 0; i < 110; i++) {
      const big = Math.random() < 0.1, s = add(sc.add.rectangle(Math.random() * W, Math.random() ** 1.4 * H * 0.7, big ? 2 : 1, big ? 2 : 1, [0xf4f6ff, 0xf4f6ff, 0xb0f4ff, 0xe0c8ff][i % 4], 0.4 + Math.random() * 0.6).setDepth(D + 0.02));
      i % 2 && sc.tweens.add({ targets: s, alpha: 0.1, duration: 900 + Math.random() * 2600, yoyo: !0, repeat: -1, delay: Math.random() * 2000 });
    }
    // 별똥별
    const st = add(sc.add.rectangle(-50, 0, 34, 1, 0xf0f6ff, 0).setDepth(D + 0.025).setAngle(24).setOrigin(1, 0.5));
    A.push(sc.time.addEvent({ delay: 7000, loop: !0, callback: () => { if (!st.scene) return; const x = 60 + Math.random() * 420, y = 16 + Math.random() * 70; st.setPosition(x, y).setFillStyle(0xf0f6ff, 0.9); sc.tweens.add({ targets: st, x: x + 130, y: y + 58, fillAlpha: 0, duration: 620, ease: "Quad.easeIn" }); } }));
  }
  if (o.aur) for (const n of [0, 1]) {
    const a = add(sc.add.tileSprite(0, n ? 4 : -14, W, 150, auroraKey(sc, n)).setOrigin(0).setDepth(D + 0.03).setData('hi', 0.03).setBlendMode(ADD).setAlpha(o.aur * (n ? 0.7 : 1)));
    a.tileScaleY = n ? 1.1 : 1.25;
    sc.tweens.add({ targets: a, tilePositionX: n ? 1280 : -1280, duration: n ? 210000 : 160000, repeat: -1 });
    sc.tweens.add({ targets: a, alpha: o.aur * 0.4, duration: 5200 + n * 1700, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  }
  if (o.moon) {
    const [mx, my] = o.moon;
    sc._moonScr = [mx, mc]; // ⑤ 5-2 수면 달 비침 (water.js)
    const g2 = add(sc.add.image(mx, my, "vx_glow").setDepth(D + 0.035).setData('hi', 0.035).setTint(mo ? mo.sky[2] : 0x6a80ff).setBlendMode(ADD).setScale(20).setAlpha(0.2));
    const g = add(sc.add.image(mx, my, "vx_glow").setDepth(D + 0.036).setData('hi', 0.036).setTint(mc).setBlendMode(ADD).setScale(8).setAlpha(0.34));
    add(sc.add.image(mx, my, moonKey(sc)).setDepth(D + 0.04).setData('hi', 0.04).setScale(o.ms ?? 1).setTint(mo ? mc : 0xffffff));
    sc.tweens.add({ targets: [g, g2], alpha: "-=0.1", duration: 3600, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  }
  for (let i = 0; i < (o.beam ?? 0); i++) {
    const a0 = 0.05 + (i % 3) * 0.02, b = add(sc.add.image(70 + i * (W / o.beam) + (i % 2) * 24, -20, beamKey(sc)).setOrigin(0.5, 0).setDepth(i % 2 ? 43 : -95.5).setTint(mo ? mc : 0xffffff).setBlendMode(ADD).setAngle(14 + (i % 3) * 3).setScale(1.2 + (i % 2) * 0.6, 1.25).setAlpha(a0 * (i % 2 ? 1.2 : 3)));
    i % 2 && (A.out ??= []).push(b);
    sc.tweens.add({ targets: b, alpha: 0.02, x: b.x + 26, duration: 5200 + i * 900, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  }
  if (o.deep) {
    // 동굴: 아래에서 피어오르는 옥빛 · 보랏빛 (지상 구역은 땅속에 들어갈수록 짙어진다)
    const box = add(sc.add.container(0, 0).setDepth(-0.6)), g = sc.add.graphics().setBlendMode(ADD);
    for (let i = 0; i < 45; i++) g.fillStyle(mo ? mo.sky[2] : 0x2a7a9a, 0.0065 * i).fillRect(0, H - 180 + i * 4, W, 4), g.fillStyle(mo ? mo.sky[1] : 0x5a3aa8, 0.0035 * (45 - i)).fillRect(0, i * 4, W, 4);
    box.add(g);
    sc.tweens.add({ targets: g, alpha: 0.6, duration: 4200, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
    for (const [x, y, c, s] of mo ? [[90, 250, mo.sky[2], 9], [330, 120, mo.haze, 11], [560, 270, mo.sky[2], 10]] : [[90, 250, 0x3ad8d0, 9], [330, 120, 0x8a60f0, 11], [560, 270, 0x40a8f0, 10]]) {
      const b = sc.add.image(x, y, "vx_glow").setTint(c).setBlendMode(ADD).setScale(s).setAlpha(0.2);
      box.add(b);
      sc.tweens.add({ targets: b, x: x + 60, y: y - 26, alpha: 0.05, duration: 8000 + s * 400, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
    }
    A.box = box;
  }
  for (const [y, sp, a, sx, dp] of o.mist ?? []) {
    const m = add(sc.add.tileSprite(0, y, W, 72, mistKey(sc)).setOrigin(0).setDepth(dp).setAlpha(a).setTint(mo ? mo.haze : 0xffffff));
    m.tileScaleX = sx;
    sc.tweens.add({ targets: m, tilePositionX: sp * 100, duration: 100000, repeat: -1 });
  }
  // 화면에 떠다니는 알갱이(반딧불 · 가루 · 빛 잎)는 없앴다 (2026-12-02 사용자 요청)
  // 주인공 둘레의 옅은 달빛 (어둠 속에서도 또렷하게)
  if (o.halo) {
    const h = sc.add.image(-200, -200, "vx_glow").setTint(0xc8d8ff).setBlendMode(ADD).setScale(3.4).setAlpha(0.16).setDepth(8.5), f = () => { const p = sc.player; h.scene && p?.body && h.setPosition(p.cx ?? p.body.x, p.body.y - 14); };
    A.push(h);
    sc.events.on("postupdate", f);
    h.once("destroy", () => sc.events.off("postupdate", f));
  }
}
// 배경 그림 밝기를 재서 밤 밝기로: 먼 겹일수록 밝고 가까울수록 어둡다. 원래 어두운 구역은 노출을 올린다
const LUM = new Map();
function lumOf(sc, key) {
  const im = sc.textures.get(key)?.getSourceImage?.();
  if (!im?.width) return 0.4;
  const id = key;
  if (LUM.has(id)) return LUM.get(id);
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d", { willReadFrequently: !0 });
  g.drawImage(im, 0, 0, 32, 32);
  const d = g.getImageData(0, 0, 32, 32).data;
  // 밝은 쪽 15% 지점 (평균은 어두운 아랫부분에 묻힌다)
  const v = [];
  for (let i = 0; i < d.length; i += 4) d[i + 3] > 90 && v.push((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255);
  v.sort((a, b) => a - b);
  const L = v.length ? v[Math.floor(v.length * 0.85)] : 0.4;
  LUM.set(id, L);
  return L;
}
const GOAL = [0.52, 0.47, 0.43];
// 로딩 화면 배경: 하늘은 깊은 쪽빛, 겹은 구역 안과 같은 밤 밝기
export function nightArt(sc, o, i) {
  if (i === 0) return void o.setTint(0x4c4cb4, 0x4c4cb4, 0x7a78d0, 0x7a78d0);
  const k = Math.max(0.26, Math.min(1, GOAL[i - 1] / Math.max(0.05, lumOf(sc, o.displayTexture?.key ?? o.texture.key)))), ch = (m) => Math.max(0, Math.min(255, Math.round(255 * k * m)));
  o.setTint((ch(0.9) << 16) | (ch(0.96) << 8) | ch(1.16));
}
function nightBg(sc) {
  const b = sc.bg;
  if (b?._sp) return void (sc._mnDark = 0); // 구역 그라디언트를 입힌 배경은 그대로
  if (!b?.layers || b._mn) return;
  b._mn = 1;
  let sum = 0;
  b.layers.forEach((l, i) => {
    const L = lumOf(sc, l.displayTexture?.key ?? l.texture.key), k = Math.max(0.26, Math.min(1, GOAL[i] / Math.max(0.05, L)));
    sum += L * k;
    const ch = (m) => Math.max(0, Math.min(255, Math.round(255 * k * m)));
    k < 0.98 && l.setTint((ch(0.9) << 16) | (ch(0.96) << 8) | ch(1.16));
  });
  sc._mnDark = Math.max(0, Math.min(1, (0.3 - sum / b.layers.length) / 0.15));
}
// 화면 안 광원 12개: 지형 소품의 불 · 수정(natanim), 주문, 어두운 굴에서는 주인공 둘레
function lights(sc, p, dark) {
  p.lights ??= new Float32Array(NL * 4);
  p.lcols ??= new Float32Array(NL * 3);
  const W = VIEW.w, H = VIEW.h, cam = sc.cameras.main, v = cam.worldView, z = cam.zoom || 1, L = [];
  const put = (x, y, r, col, a) => { const sx = (x - v.x) * z, sy = (y - v.y) * z; sx > -r && sx < W + r && sy > -r && sy < H + r && a > 0.01 && L.push([sx, sy, r * z, col, a]); };
  const b = sc.player?.body;
  b && dark > 0.05 && put(b.x, b.y - 22, 120, 0xb8c8e8, 0.13 * dark);
  for (const l of sc._na?.vis ?? []) put(l.x, l.y, l.r, l.tint, l.a);
  let n = 0;
  for (const P of sc.frv?.ps ?? []) if (!P.dead && n++ < 5) put(P.x, P.y, 84, palOf(P.el)?.[2] ?? 0xffffff, 0.9);
  L.length > NL && L.sort((a, c) => Math.hypot(a[0] - W / 2, a[1] - H / 2) - Math.hypot(c[0] - W / 2, c[1] - H / 2));
  p.lights.fill(0);
  for (let i = 0; i < Math.min(NL, L.length); i++) {
    const [x, y, r, col, a] = L[i];
    p.lights.set([x / W, 1 - y / H, r, a], i * 4);
    p.lcols.set(SCAPE.rgbOf(col), i * 3);
  }
}
// 땅속 깊이에 맞춰 보정 · 동굴 빛 · 바깥 연출을 잇는다
function follow(sc, allCave) {
  const A = sc.mnObjs, f = () => {
    if (sc.mnObjs !== A) return void sc.events.off("postupdate", f);
    let d = allCave ? 1 : 0;
    if (!allCave) try { d = undergroundState(sc).amount ?? 0; } catch (e) {}
    nightBg(sc);
    A.k = (A.k ?? d) + (d - (A.k ?? d)) * 0.06;
    for (const p of sc.cameras.main.postPipelines) CLS && p instanceof CLS && ((p.look = A.look), lights(sc, p, A.k), (p.cave = 0.85 * A.k), (p.exp = 1 + 0.12 * A.k + 0.55 * (sc._mnDark ?? 0) * (1 - A.k)));
    if (A.d2) {
      const hi = (sc._dp?.day?.alpha ?? 0) > 0.5;
      hi !== A.hiOn && ((A.hiOn = hi), A.forEach((o) => { const q = o.getData?.("hi"); q && o.setDepth((hi ? A.d2 : A.d1) + q); }));
    }
    A.box?.setAlpha(A.k);
    for (const o of A.out ?? []) o.scene && o.setVisible(A.k < 0.5);
  };
  sc.events.on("postupdate", f);
  sc.events.once("shutdown", () => sc.events.off("postupdate", f));
}
export function clear(sc) {
  for (const o of sc.mnObjs ?? []) { if (o.remove && o.getProgress) { o.remove(); continue; } o.scene && (sc.tweens.killTweensOf(o), o.destroy()); }
  sc.mnObjs = null;
}
// 탐험 구역이 바뀔 때 (look.js region)
const PT = [[0xb0f4e4, 0xd8c8ff, 0xf0f4ff], [0xc8d8ff, 0xe8d0ff, 0xffffff], [0x9ae8f0, 0xb8b0ff, 0xd8fff0]];
export function region(sc, reg) {
  const z = reg?.zone, y = z?.y ?? 0, h = hash(reg?.id), cave = y > 0 || z?.kind === "dungeon";
  // 시험장(테스트 모드): 매트릭스풍 검은 평지 — 달밤 보정 · 안개 · 빛무리 없이 (testlab.js가 그린다)
  if (z?.arena) return void (clear(sc), ungrade(sc));
  const mood = SCAPE.region(sc, reg);
  grade(sc, !1, cave ? 0.85 : 0, cave ? 1.12 : 1);
  if (cave) return void (scene(sc, { mood, id: reg.id, deep: 1, halo: 1, mist: [[H - 150, 4, 0.22, 2, -0.5], [H - 84, -5, 0.15, 2.6, 43]], fly: 300, tint: [0x70f0e8, 0xb09aff, 0x80b8ff] }), (sc.mnObjs.look = lookOf(mood, 1)), follow(sc, 1));
  const sky = y < 0;
  scene(sc, { mood, id: reg.id, deep: 1, sky: 1, halo: 1, aur: mood.aur, moon: [130 + (h % 380), sky ? 70 + (h % 30) : 66 + (h % 26)], ms: mood.ms, beam: 5, petal: sky ? 520 : 380, ptint: PT[h % 3], fly: sky ? 420 : 280,
    mist: sky ? [[H - 120, -5, 0.34, 2.6, -88], [H - 66, 7, 0.24, 2, 43]] : [[H - 190, 3, 0.3, 2.8, -96.2], [H - 146, -4, 0.34, 2, -96.1], [H - 76, 7, 0.2, 2.4, 43]] });
  sc.mnObjs.look = lookOf(mood, 0);
  follow(sc, 0);
}
// 거점: 실내(길드 홀)는 먼지빛만
function hub(sc) {
  if (sc._moonIn) return void scene(sc, { fly: 520, tint: [0xfff0c0, 0xc8d0ff, 0xb0f0e8], mist: [[H - 90, 4, 0.12, 2.4, 29]] });
  scene(sc, { sky: 0.82, d: -99.9, halo: 1, aur: 0.62, moon: [196, 66], ms: 1, beam: 6, petal: 330, fly: 220, mist: [[170, 3, 0.24, 2.6, -97.2], [200, 5, 0.26, 2, -95.9], [214, -4, 0.12, 2.6, 43], [250, 8, 0.16, 2, 44]] });
}
