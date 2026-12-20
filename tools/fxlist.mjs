// 이펙트 목록: 묶음 → { 이름: 어떻게 굽나 }. tools/fxbake.mjs가 굽고 forge/fxp.js가 튼다
//   m = 그림 만드는 함수 · k = 줄이는 배율(도트는 1칸 그대로, 모양만 작아진다) · t0~t1 = 쓸 구간(초, t0 = 맞는 순간) · fps = 1초에 뜨는 장 · sp = 빠르기 · loop
import { PAL8, ELS } from "./fxart/pal.js";
import { make as burst } from "./fxart/burst.js";
import { PROJ, FIELD, orb, meteor, spike, whip, rockSheet, cloud, wall, hand } from "./fxart/proj.js";
import { swing, stab, spark, slam, dust, ringWave } from "./fxart/hit.js";
import { createFx, resolveOptions } from "./pixelfx/core/index.js";
import { hex } from "./pixelfx/core/color.js";
import { MIX } from "../src/forge/pfx.js";

const PI = Math.PI, H = (el) => PAL8[el].map(hex);
// pixelfx에 들어 있는 이펙트 (MIT, tools/pixelfx)
const lib = async (path, o = {}) => { const mod = await import(`./pixelfx/fx/${path}.js`); return () => ({ meta: mod.meta, fx: createFx(mod, o) }); };
const own = (f) => () => { const i = f(); let t = 0; return { meta: i.meta, fx: { update(dt) { const n = Math.max(1, Math.ceil(dt * 120)); for (let k = 0; k < n; k++) i.update(dt / n); t += dt; }, draw(p) { i.draw(p); } } }; };

export async function list() {
  const L = {}, C = H("steel"), add = (pack, name, q) => ((L[pack] ??= {})[name] = q);
  // ── 공통: 강철색 (물들여 쓴다) · 먼지 ──
  const c = (n, f, o = {}) => add("core", n, { m: own(f), fps: 30, ...o });
  for (const [s, R, W] of [[0, 22, 6], [1, 32, 8], [2, 46, 11], [3, 62, 14]]) {
    c(`slash${s}`, () => swing(C, [{ R, W, a0: -PI * 0.62, a1: PI * 0.5, d: 0.24 }], 0.3));
    c(`heavy${s}`, () => swing(C, [{ R: R * 1.2, W: W * 1.5, a0: -PI * 0.72, a1: PI * 0.56, d: 0.3 }, { R: R * 0.9, W: W * 0.5, a0: -PI * 0.6, a1: PI * 0.5, d: 0.26, t: 0.03, seed: 5 }], 0.38));
    s < 3 && c(`spin${s}`, () => swing(C, [{ R: R * 1.25, W: W * 1.1, a0: 0, a1: PI * 1.94, d: 0.3, sy: 0.42 }], 0.36));
    s < 3 && c(`twin${s}`, () => swing(C, [{ R: R * 0.85, W: W * 0.8, a0: -PI * 0.6, a1: PI * 0.45, d: 0.2 }, { R: R * 0.95, W: W * 0.7, a0: PI * 0.55, a1: -PI * 0.42, d: 0.2, t: 0.05, seed: 4 }], 0.3));
  }
  for (const [s, l, w] of [[0, 26, 2.4], [1, 42, 3.4], [2, 64, 5]]) c(`stab${s}`, () => stab(C, l, w, 6 + s * 5));
  for (const [s, r] of [[0, 5], [1, 8], [2, 12], [3, 18]]) c(`spark${s}`, () => spark(C, r, 6 + s * 5));
  for (const [s, r] of [[0, 18], [1, 30], [2, 46], [3, 70]]) c(`slam${s}`, () => slam(C, r, 0.5 + s * 0.05), { fps: 24 }), c(`dust${s}`, () => dust(r * 0.8), { fps: 20 });
  for (const [s, r] of [[0, 14], [1, 19], [2, 26], [3, 35], [4, 47], [5, 63], [6, 84], [7, 112]]) c(`ring${s}`, () => ringWave(C, r, 0.28 + s * 0.025));
  for (const [s, h] of [[0, 26], [1, 40], [2, 58]]) add("core", `vine${s}`, { m: own(() => whip(h, H("poison"), 1)), fps: 20 }), add("core", `tent${s}`, { m: own(() => whip(h, H("dark"), 0, 5)), fps: 20 });
  add("core", "guard", { m: await lib("impacts/parry"), k: 0.8, t0: 0.05, t1: 0.75, fps: 30 });
  add("core", "crit", { m: await lib("impacts/crit-hit"), k: 0.6, t0: 0.03, t1: 0.6, fps: 30 });
  for (const [s, r] of [[0, 5], [1, 8], [2, 12]]) c(`rock${s}`, () => rockSheet(r, H("earth")), { loop: 1, n: 1 });
  // ── 속성마다 ──
  for (const el of ELS) {
    const P = PAL8[el], hp = H(el), e = (n, q) => add(el, n, q), B = (R) => own(() => burst({ el, R, pal: P }));
    [10, 17, 28, 44, 66].forEach((R, s) => e(`burst${s}`, { m: B(R), fps: s > 2 ? 22 : 26, t0: 0.02 }));
    for (const [s, r] of [[0, 2.6], [1, 4], [2, 6.4], [3, 11]]) {
      e(`proj${s}`, el === "fire" ? { m: await lib("fire/fireball", { radius: 5 }), k: [0.42, 0.62, 1, 1][s], loop: 1, fps: 20, D: 0.6, ...(s === 3 && { m: own(() => meteor(8, hp, H("earth"))), D: 0.5 }) }
        : el === "ice" ? { m: await lib("ice/ice-lance", { length: 40 }), k: [0.4, 0.58, 0.84, 1][s], loop: 1, fps: 20, D: 0.4 }
        : { m: own(() => PROJ[el](r, hp)), loop: 1, fps: 20 });
      s < 3 && e(`orb${s}`, { m: own(() => orb(r * 1.25 + 1, hp, el === "dark")), loop: 1, fps: 20 });
    }
    [28, 48, 76].forEach((W, s) => e(`field${s}`, { m: own(() => FIELD[el](W, hp)), loop: 1, fps: 14 }));
    if (el !== "phys") for (const [s, h] of [[0, 15], [1, 25], [2, 40]]) e(`spike${s}`, { m: own(() => spike(h, hp, s + 3)), fps: 22 });
    if (el === "phys") continue;
    [44, 66].forEach((R, s) => e(`cloud${s}`, { m: own(() => cloud(R, hp)), loop: 1, fps: 7, light: 0.6 }));
    e("wall", { m: own(() => wall(58, hp)), loop: 1, fps: 9 });
    for (const [s, k] of [[0, 0.36], [1, 0.52]]) e(`tornado${s}`, el === "fire" ? { m: await lib("fire/fire-tornado"), k: k * 1.15, loop: 1, fps: 24, D: 2, n: 24 } : el === "ice" ? { m: await lib("ice/blizzard-vortex"), k: k * 1.3, loop: 1, fps: 20, D: 2, n: 24 }
      : { m: await lib("nature/tornado", el === "wind" ? { palette: P, dust: P.slice(1, 6) } : { palette: P, dust: P.slice(0, 5), leaves: P }), k, loop: 1, fps: 20, D: 2, n: 24 });
    e("breath", el === "fire" ? { m: await lib("fire/fire-breath"), k: 0.74, loop: 1, fps: 24, D: 1.5, n: 18 } : { m: await lib("ice/frost-breath", { palette: P }), k: 0.62, loop: 1, fps: 24, D: 1.2, n: 18 });
    const N = { fire: ["fire/fire-ring", 0.42, 1.5], ice: ["ice/frost-nova", 0.45, 1.6], lightning: ["lightning/thunderclap", 0.2, 1.1], light: ["holy/heal-aoe", 0.75, 1.9], earth: ["nature/quake", 0.1, 1.4] }[el];
    if (N) for (const [s, reach] of [[0, 46], [1, 78]]) e(`nova${s}`, { m: await lib(N[0], el === "light" ? { palette: P, reach } : { reach, ...(el === "lightning" && { palette: P }) }), t0: N[1], t1: N[2], sp: 1.5, fps: 22 });
  }
  add("fire", "pillar", { m: await lib("fire/flame-pillar"), k: 0.7, t0: 0.55, t1: 3.4, sp: 3, fps: 24 });
  add("lightning", "strike", { m: await lib("lightning/lightning-strike", { palette: PAL8.lightning }), t0: 0.78, t1: 1.75, sp: 1.5, fps: 24 });
  add("light", "strike", { m: await lib("holy/smite"), t0: 0.86, t1: 2.2, sp: 1.8, fps: 24 });
  add("light", "heal", { m: await lib("holy/heal-aoe", { reach: 48 }), t0: 0.55, t1: 2.2, sp: 1.5, fps: 22 });
  add("dark", "hole", { m: await lib("shadow/void-orb"), clip: 140, loop: 1, D: 3.2, n: 28, fps: 18 });
  add("dark", "sigil", { m: await lib("shadow/hex-sigil"), k: 0.34, t0: 0.2, t1: 3.9, sp: 2.8, fps: 22 });
  add("dark", "hands", { m: await lib("shadow/grasping-hands"), k: 0.6, t0: 0.2, t1: 3, sp: 2, fps: 18 });
  add("earth", "hand", { m: own(() => hand(H("earth"))), fps: 18 });
  add("earth", "snare", { m: await lib("nature/root-snare"), k: 0.8, t0: 0.3, t1: 2.6, sp: 1.8, fps: 18 });
  // ── 두 속성이 섞인 터짐 28종 ──
  const mix = (a, b, k) => PAL8[a].map((h, i) => { const A = parseInt(h.slice(1), 16), B = parseInt(PAL8[b][i].slice(1), 16), f = (s) => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k); return "#" + ((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, "0"); });
  for (const [id, [a, b, , k]] of Object.entries(MIX)) [10, 17, 28, 44].forEach((R, s) => add(`mx_${id}`, `burst${s}`, { m: own(() => burst({ el: a, R, pal: mix(a, b, k), el2: b, pal2: PAL8[b] })), fps: s > 2 ? 22 : 26, t0: 0.02 }));
  return L;
}
