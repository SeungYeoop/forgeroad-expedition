// 이펙트 목록: 묶음 → { 이름: 어떻게 굽나 }. tools/fxbake.mjs가 굽고 forge/fxp.js가 튼다
//   m = 그림 만드는 함수 · k = 줄이는 배율(도트는 1칸 그대로, 모양만 작아진다) · t0~t1 = 쓸 구간(초, t0 = 맞는 순간) · fps = 1초에 뜨는 장 · sp = 빠르기 · loop
import { PAL8, ELS } from "./fxart/pal.js";
import { make as burst } from "./fxart/burst.js";
import { PROJ, FIELD, orb, meteor, spike, whip, rockSheet, cloud, wall, hand } from "./fxart/proj.js";
import { swing, stab, spark, slam, dust, ringWave } from "./fxart/hit.js";
import { strips, star, charge, roar, aura } from "./fxart/strip.js";
import { fuseArt, eorb, ORBS } from "./fxart/fuse.js";
import { crown, orbit, cast, rim } from "./fxart/tier.js";
import { legend } from "./fxart/legend.js";
import { EMB } from "../src/forge/legendart.js";
import { TCOL } from "../src/forge/fxtiercol.js";
import { createFx, resolveOptions } from "./pixelfx/core/index.js";
import { hex } from "./pixelfx/core/color.js";
import { MIX, PAL5 } from "../src/forge/pfx.js";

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
  const X = ["#12141c", "#262b3a", "#424a5e", "#626c82", "#8a94a8", "#b4bece", "#dce4ee", "#ffffff"].map(hex); // 물들일 때 본색이 살아나게 어두운 쪽이 넓은 회색
  // ── 선을 따라 씌우는 띠 (forge/fxline.js) · 반짝임 · 기 모으기 · 함성 · 기운 ──
  for (const [n, q] of Object.entries(strips(X))) c(`s_${n}`, q.f, { n: q.n, fps: 10, loop: 1, D: q.n / 10 });
  for (const [s, r] of [[0, 6], [1, 10], [2, 16]]) c(`star${s}`, () => star(r, X));
  for (const [s, r] of [[0, 18], [1, 30]]) c(`charge${s}`, () => charge(r, X), { loop: 1, D: 0.8, fps: 20 });
  for (const [s, r] of [[0, 44], [1, 72], [2, 110]]) c(`roar${s}`, () => roar(r, X), { fps: 22 });
  c("aura", () => aura(X), { loop: 1, D: 0.8, fps: 16 });
  // ── 융합 무기의 마법 물체 ──
  for (const [n, f] of Object.entries(fuseArt(H))) { const D = f().meta.duration, one = D <= 0.2; add("fuse", n, { m: own(f), loop: 1, D, fps: one ? 5 : 15, n: one ? 1 : Math.min(12, Math.round(D * 15)) }); }
  for (const el of ELS) if (el !== "phys") ORBS.forEach((r, s) => add("fuse", `wz_orb_${el}_${s}`, { m: own(eorb(el, r, H(el))), loop: 1, D: 0.8, n: 8, fps: 12 }));
  // 티어 맞힘 사다리: [pixelfx 이펙트, 줄임, 시작, 끝(초)] — 2 불꽃 튐 · 3 묵직한 타격 · 4 치명 섬광 · 5 플라스마 폭발 · 6 마나 폭발 · 7 빨려 들었다 터짐 · 8 불꽃놀이 · 9 금빛 빛기둥
  const HIT = { 2: ["impacts/hit-spark", 0.9, 0, 0.36], 3: ["impacts/blunt-hit", 0.9, 0, 0.55], 4: ["impacts/crit-hit", 0.62, 0, 0.6], 5: ["explosions/plasma-explosion", 0.5, 0, 0.9], 6: ["arcane/mana-burst", 0.55, 0.15, 1.2], 7: ["explosions/implosion", 0.5, 0.1, 1.45], 8: ["explosions/firework-burst", 0.48, 0.4, 2.1], 9: ["holy/smite", 0.62, 0.8, 2.1] };
  const PJ = { 2: ["projectiles/laser-bolt", 0.5, { length: 24 }], 3: ["projectiles/laser-bolt", 0.62, { length: 36 }], 4: ["projectiles/plasma-shot", 0.5, { size: 5 }], 5: ["projectiles/plasma-shot", 0.62, { size: 6 }], 6: ["projectiles/energy-disc", 0.55, { size: 8 }], 7: ["projectiles/energy-disc", 0.7, { size: 9 }], 8: ["projectiles/plasma-shot", 0.85, { size: 7 }], 9: ["projectiles/energy-disc", 0.9, { size: 10, teeth: 10 }] };
  // 근접 칼빛 사다리 (12/21 일곱째): 티어마다 모양이 전혀 다른 pixelfx 근접 그림 — 원점 = 발밑, 오른쪽을 본다 (forge/tierfx.js swing)
  //   베기: 2 가는 베임 · 3 초승달 · 4 칼날 호 + 불티 · 5 엑스자 · 6 회전 고리 · 7 큰 달 베기 · 8 큰 낫 휩쓸기 · 9 땅을 쪼개는 내려찍기
  //   찌르기: 2~6 찌르기 (길어짐) · 7~8 창 휩쓸기 · 9 긴 찌르기
  // [이펙트, 줄임(구울 때 크기 — 게임에서 늘리면 도트가 뭉개진다), 시작, 끝(초), 덧옵션]. 시작은 휘두르기 전 빛 구슬을 잘라낸 자리
  const CUT = { 2: ["melee/moon-hit", 0.85, 0, 0.45], 3: ["melee/moon-combo", 0.8, 0, 0.6], 4: ["melee/sword-slash", 0.85, 0.05, 0.6], 5: ["melee/double-slash", 0.95, 0.05, 0.75], 6: ["melee/spin-slash", 1.0, 0.08, 0.7], 7: ["melee/moon-cleave", 1.1, 0, 0.8], 8: ["melee/scythe-reap", 1.25, 0.2, 0.9], 9: ["melee/heavy-cleave", 1.5, 0.3, 1.3] };
  // 찌르기(창): 2~5 찌르기가 길어짐 · 6~9 창 휩쓸기가 커짐
  const STAB = { 2: ["melee/thrust", 0.6, 0.05, 0.6, { reach: 40 }], 3: ["melee/thrust", 0.68, 0.05, 0.6, { reach: 50 }], 4: ["melee/thrust", 0.76, 0.05, 0.6, { reach: 60 }], 5: ["melee/thrust", 0.85, 0.05, 0.6, { reach: 70 }], 6: ["melee/spear-sweep", 0.8, 0.1, 0.8], 7: ["melee/spear-sweep", 0.92, 0.1, 0.8], 8: ["melee/spear-sweep", 1.05, 0.1, 0.8], 9: ["melee/spear-sweep", 1.25, 0.1, 0.9] };
  // 둔기(망치): 2~3 둔탁한 타격(앞에서 — tierfx.js가 옮김) · 4~5 망치 내려찍기 · 6~8 땅 울림 · 9 땅을 쪼개는 내려찍기
  const BLUNT = { 2: ["impacts/blunt-hit", 0.7, 0, 0.5], 3: ["impacts/blunt-hit", 0.9, 0, 0.6], 4: ["melee/hammer-smash", 0.62, 0.08, 1.0], 5: ["melee/hammer-smash", 0.75, 0.08, 1.0], 6: ["impacts/ground-slam", 0.5, 0, 1.1], 7: ["impacts/ground-slam", 0.6, 0, 1.1], 8: ["impacts/ground-slam", 0.72, 0, 1.2], 9: ["melee/heavy-cleave", 1.5, 0.3, 1.3] };
  // 빠른 무기(쌍검 · 너클): 2 할퀴기 · 3 가는 베임 · 4 단검 난무 · 5 큰 할퀴기 · 6 큰 난무 · 7 엑스자 · 8 더 큰 난무 · 9 큰 엑스자
  const QUICK = { 2: ["melee/claw-swipe", 0.6, 0.05, 0.6], 3: ["melee/moon-hit", 1.0, 0, 0.45], 4: ["melee/dagger-flurry", 0.65, 0.05, 0.8], 5: ["melee/claw-swipe", 0.9, 0.05, 0.6], 6: ["melee/dagger-flurry", 0.85, 0.05, 0.8], 7: ["melee/double-slash", 1.0, 0.05, 0.75], 8: ["melee/dagger-flurry", 1.1, 0.05, 0.8], 9: ["melee/double-slash", 1.35, 0.05, 0.75] };
  // ── 티어 빛 (forge/fxtier.js): 티어 여덟(2~9) × 속성 열. 폰에서 색을 다시 칠하지 않게 속성마다 구워 두고, 낀 장비 것만 받는다 ──
  const mx = (a, b, k) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return (f(16) << 16) | (f(8) << 8) | f(0); }, hx = (c) => hex("#" + c.toString(16).padStart(6, "0"));
  for (const [el, P] of Object.entries(TCOL)) for (const b of [2, 3, 4, 5, 6, 7, 8, 9]) {
    const top = b === 9 ? 0xffe9a0 : b >= 7 ? mx(P[1], P[0], 0.5) : P[1], TR = [mx(P[4], 0, 0.5), P[4], mx(P[4], P[3], 0.5), P[3], P[2], mx(P[2], top, 0.5), top, P[0]], T = TR.map(hx), pk = `t${b}_${el}`;
    for (const [s, r] of [[0, 15], [1, 28], [2, 46]]) add(pk, `crown${s}`, { m: own(() => crown(b, r, T)), fps: 22 });
    for (const [s, r] of [[0, 9], [1, 15]]) add(pk, `orbit${s}`, { m: own(() => orbit(b, r, T)), loop: 1, D: 0.8, n: 12, fps: 15 });
    add(pk, "cast", { m: own(() => cast(b, T)), fps: 20 });
    // 맞힘 (12/21 넷째): 티어마다 모양이 전혀 다른 pixelfx 이펙트 — 모든 공격이 맞힐 때 (forge/tierpow.js hitFx)
    const HS = TR.map((c) => "#" + c.toString(16).padStart(6, "0")); // 12/21: hex()는 숫자 하나를 돌려준다 — 예전엔 .r이 없어 검정 · 흰색만 나왔다
    const HQ = HIT[b];
    add(pk, "hit", { m: await lib(HQ[0], { palette: HS, ...(HQ[0] === "impacts/blunt-hit" && { warm: HS[6], dust: HS[4], clod: HS[2] }), ...(HQ[0] === "explosions/firework-burst" && { core: HS }), ...(HQ[0] === "holy/smite" && { stone: HS[1] }), ...(HQ[0] === "explosions/plasma-explosion" && { accent: HS.slice(3) }) }), k: HQ[1], t0: HQ[2], t1: HQ[3], fps: 24 });
    // 투사체 (12/21 넷째): 티어마다 모양 · 크기가 다른 날아가는 빛 — 2~3 레이저 탄 · 4~5 플라스마 탄 · 6~7 회전 원반 · 8 큰 플라스마 · 9 금빛 큰 원반. 머리 = 원점, 오른쪽을 본다
    const PQ = PJ[b];
    add(pk, "pj", { m: await lib(PQ[0], { palette: HS, ...PQ[2] }), k: PQ[1], loop: 1, fps: 20, n: 10 });
    const SP = { sparks: [HS[7], HS[6], HS[5], HS[4]] };
    // 12/21 아홉째: 근접 휘두름은 실제 궤적을 따르는 칼빛(forge/tiertrail.js)으로 바꿨다 — 라이브러리 휘두름 그림은 굽지 않는다 (사다리 표는 참고로 남김)
    if (0) for (const [nm, Q] of [["cut", CUT[b]], ["stab", STAB[b]], ["blunt", BLUNT[b]], ["quick", QUICK[b]]])
      add(pk, nm, { m: await lib(Q[0], { palette: HS, ...SP, ...(/heavy|spear|moon-cleave|hammer|ground/.test(Q[0]) && { stone: HS[1] }), ...(Q[0] === "impacts/blunt-hit" && { warm: HS[6], dust: HS[4], clod: HS[2] }), ...Q[4] }), k: Q[1], t0: Q[2], t1: Q[3], fps: 24 });
    for (const [s, r] of [[0, 22], [1, 36], [2, 58]]) add(pk, `rim${s}`, { m: own(() => rim(b, r, T)), loop: 1, D: 1.2, n: 12, fps: 10 });
  }
  // ── 전설 32종: 전설마다 한 묶음 (낀 것만 받는다) ──
  Object.entries(EMB).forEach(([id, E], i) => { const el = Object.keys(PAL5).find((k) => PAL5[k] === E[0] && k !== "phys") ?? (["F-LG-09", "F-LG-28"].includes(id) ? "gold" : "steel"); add(`lg_${id.slice(-2)}`, "cast", { m: own(legend(E, el, i + 5)), fps: 20, t0: 0.04 }); });
  return L;
}
