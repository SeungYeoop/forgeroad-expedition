// 소리 계획 2 · 5단계: 게임 사건 → 소리 이름 (녹음 음원 표 sndman.json에 없으면 옛 이름으로 내려감)
//   타격: 맞은 몸 재질 8가지(materials.js) · 치명은 한 겹 더 · 위치 소리
//   휘두름: 무기 무게(빠름 · 한손 · 양손) · 강공격
//   주인공: 아픔 · 쓰러짐 · 힘쓰는 소리(가끔)
//   발소리: 걷는 거리마다, 땅 재질(구역 표 · 나무판 · 물) · 착지는 떨어진 속도만큼 크게
//   ⑤ 반응: 풀 스침 · 베임, 쇠사슬 삐걱, 물 첨벙 · 헤엄 · 물방울, 부서짐 6종, 생물 달아남, 날씨(비 · 바람 · 모래 · 천둥), 횃불 타닥
import { SND_MAN } from "./audsamp.js";
import { matOf } from "./materials.js";
import { PUNCH, punchOn } from "./hitpunch.js";

let J = null;
export const bind = (j) => { J = j; j.recAmb = (t) => ambOk(t); };
const has = (n) => !!SND_MAN.sounds[n];
// 첫 번째로 있는 이름
const pick = (...ns) => ns.find(has) ?? ns[ns.length - 1];
const P = (x, y) => (x == null ? undefined : { x, y });
export const play = (n, amt = 1, x, y) => J?.play(n, amt, P(x, y));

// ── 전투 ──
const WEIGHT = { dual: "quick", gauntlet: "quick", rapier: "quick", dagger: "quick", chakram: "quick", greatsword: "two", hammer: "two", scythe: "two", axe: "two" };
export function swing(id, step) {
  const arc = step?.arc;
  if (step?.projectile) return play(id === "staff" ? "magic" : id === "crossbow" ? pick("xbow", "bow") : "bow");
  if (arc === "punch") return play(pick("punch"));
  const w = WEIGHT[id] ?? "one";
  if (arc === "heavy" || arc === "smash") return effort(), play(pick("swing_two", "swingHeavy"), 1.1);
  play(pick("swing_" + w, "swing"));
}
export function hit(T, C, crit) {
  const mat = matOf(T), x = T?.body?.x, y = T?.body ? T.body.y - T.body.h / 2 : undefined;
  // 휴대폰: 작은 스피커에서 저음이 빠지고 음원 앞이 늦다 → 앞을 잘라 바로 내고, 맞는 순간의 "탁"을 겹친다 (audsamp.js snap)
  const tap = punchOn() && C?.source !== "dot";
  J?.play(pick("hit_" + mat, "hit"), C?.heavy ? 1.3 : 1, x == null ? (tap ? { quick: 1 } : undefined) : { x, y, quick: tap });
  tap && J?.snap?.(crit || C?.heavy || T?.dead, mat === "armor" || mat === "stone" || mat === "shell" || mat === "bone", PUNCH.snap);
  crit && play("crit", 0.9, x, y);
  T?.def && C?.source !== "dot" && foeHurt(T);
}
export const block = (x, y) => play("block", 1, x, y);
let hurtT = 0;
export function heroHurt(big) {
  play("playerHurt");
  const now = performance.now();
  // 목소리는 1.2초에 한 번까지 (연타에 신음이 겹치지 않게)
  if (has("hero_hurt") && now - hurtT > 1200) (hurtT = now), play("hero_hurt", big ? 1.1 : 0.85);
}
export const heroDie = () => play(pick("hero_die", "playerHurt"), 1.1);
export function effort() { has("hero_effort") && Math.random() < 0.35 && play("hero_effort", 0.7); }

// ── 발소리 · 착지 ──
const ZMAT = {
  g1_0: "grass", g0_m1: "grass", gm1_m1: "wood", gm1_0: "dirt", g1_m1: "stone", g0_1: "gravel", g1_1: "stone", gm1_1: "dirt",
  gm2_m1: "mud", gm2_m2: "mud", gm1_m2: "stone", g0_m2: "stone", g1_m2: "gravel", g2_m2: "stone", g2_m1: "sand", g2_0: "sand",
  g2_1: "sand", g2_2: "stone", g1_2: "gravel", g0_2: "stone", gm1_2: "dirt", gm2_2: "stone", gm2_1: "mud", gm2_0: "mud",
  d_arena: "stone", // 시험장: 검은 매끈한 바닥 = 단단한 돌 타일 소리
};
function groundMat(sc, b) {
  if (b.inWater) return "water";
  if (b.groundSpec != null && b.groundSpec !== 0) return "wood"; // 한쪽 발판(나무판 · 구름 · 무너지는 판)
  const z = sc._sndZone;
  return ZMAT[z] ?? (sc.hub || sc.isHub ? "stone" : "dirt");
}
const stepName = (m) => pick("step_" + m, m === "mud" ? "step_gravel" : m === "sand" || m === "snow" ? "step_gravel" : "step_dirt", "step_dirt");
export function step(sc, dt) {
  const p = sc.player, b = p?.body;
  if (!b || p.dead) return;
  const S = (sc.__snd ??= { d: 0, vy: 0, g: !0 });
  // 착지: 땅에 닿는 순간 직전 낙하 속도로
  if (b.onGround && !S.g && S.vy > 120) {
    const m = groundMat(sc, b), k = Math.min(1.5, 0.5 + (S.vy - 120) / 500);
    play(pick("land_" + m, "land"), k);
    k > 0.8 && play(stepName(m), k * 0.9);
  }
  S.g = b.onGround;
  S.vy = b.vy ?? 0;
  if (!b.onGround || b.inWater) {
    // 헤엄: 물속에서 움직이면 가끔
    if (b.inWater && Math.abs(b.vx) + Math.abs(b.vy) > 60 && (S.sw = (S.sw ?? 0) - dt) <= 0) (S.sw = 0.55 + Math.random() * 0.3), play(pick("swim", "step_water"), 0.7);
    S.d = 0;
    return;
  }
  const v = Math.abs(b.vx);
  if (v < 25) return void (S.d = Math.min(S.d, 10));
  S.d += v * dt;
  const stride = v > 150 ? 30 : 24;
  if (S.d >= stride) {
    S.d -= stride;
    play(stepName(groundMat(sc, b)), v > 150 ? 1 : 0.7);
  }
}

// ── ⑤ 반응 ──
const BRK = { barrel: "brk_wood", crate: "brk_wood", urn: "brk_pot", crystal: "brk_glass", shroom: "brk_squish", bones: "brk_bone" };
export function brk(kind, broke, x, y) {
  const n = BRK[kind] ?? "brk_wood";
  broke ? play(pick(n, kind === "crystal" ? "brk_glass" : "brk_wood"), 1, x, y) : play(pick(n + "_hit", kind === "barrel" || kind === "crate" ? "thud" : "breakHit"), 0.6, x, y);
}
export const grassCut = (x, y) => play(pick("grass_cut", "swing"), 0.5, x, y);
let rustT = 0;
export function grassRustle(x, y, k = 1) {
  const now = performance.now();
  if (now - rustT < 280) return;
  rustT = now;
  has("grass_rustle") && play("grass_rustle", 0.35 + 0.4 * Math.min(1, k), x, y);
}
let creakT = 0;
export function creak(x, y, k) {
  const now = performance.now();
  if (now - creakT < 700 || k < 0.4) return;
  creakT = now;
  has("chain_creak") && play("chain_creak", Math.min(1, k), x, y);
}
export const splash = (x, y, size) => play(pick(size > 1 ? "splash_l" : "splash_s", "splat"), Math.min(1.4, 0.5 + size * 0.5), x, y);
export const drip = (x, y) => has("drip") && play("drip", 0.5 + Math.random() * 0.4, x, y);
export function critter(cls, x, y) {
  cls === "bird" || cls === "air" ? play(pick("flap"), 0.8, x, y) : cls === "water" ? play(pick("splash_s"), 0.4, x, y) : has("scurry") && play("scurry", 0.6, x, y);
}

// ── 6단계: 환경음 — 갈래(audamb.js 이름)마다 녹음 바탕 소리 + 가끔 나는 소리, 구역마다 덧붙임 ──
//   bed: [이름, 크기] 이어지는 소리 · spot: [이름, 평균 간격 초, 크기] 아무 쪽에서 가끔 (좌우 · 거리 무작위)
//   바탕 소리 이름이 표(sndman)에 다 있으면 audio.js가 합성 환경음을 끄고 이것만 낸다 (recAmb)
const AMBR = {
  meadow: { bed: [["amb_meadow", 1]], spot: [["bird", 9, 0.45]] },
  village: { bed: [["amb_meadow", 0.6], ["amb_town", 0.4]], spot: [["bird", 14, 0.3], ["smith", 9, 0.35]] },
  forest: { bed: [["amb_night", 0.9], ["amb_forest", 0.3]], spot: [["owl", 30, 0.35], ["bird", 14, 0.3]] },
  cave: { bed: [["loop_cave", 0.9], ["loop_drip", 0.5]], spot: [["drip", 2.5, 0.5], ["rockfall", 50, 0.35]] },
  swamp: { bed: [["amb_swamp2", 0.8], ["loop_swamp", 0.5]], spot: [["frog", 7, 0.45], ["bubble", 6, 0.35]] },
  fire: { bed: [["amb_embers", 0.7], ["amb_lava", 0.5]], spot: [["lava_pop", 4, 0.45], ["rockfall", 45, 0.3]] },
  snow: { bed: [["amb_snow", 1]], spot: [] },
  desert: { bed: [["amb_desert", 1]], spot: [] },
  storm: { bed: [["loop_rain_heavy", 0.6], ["amb_wind_hi", 0.5]], spot: [] },
  sanctum: { bed: [["amb_holy", 0.9]], spot: [["chime", 14, 0.3]] },
  sky: { bed: [["amb_peak", 0.9]], spot: [["bird", 22, 0.28]] },
  abyss: { bed: [["amb_abyss", 1]], spot: [["whisper", 24, 0.3], ["rockfall", 60, 0.3]] },
  forge: { bed: [["loop_fire", 0.6], ["amb_steam", 0.45], ["amb_lava", 0.35]], spot: [["smith", 5, 0.45], ["steam", 20, 0.35]] },
  hub: { bed: [["amb_town", 0.45], ["loop_fire", 0.3], ["amb_meadow", 0.3]], spot: [["smith", 7, 0.3], ["bird", 20, 0.22]] },
  rift: { bed: [["amb_eerie", 0.9], ["amb_holy", 0.25]], spot: [["whisper", 18, 0.3]] },
};
// 구역마다: bed가 있으면 갈래 바탕 대신 이것 (24구역이 저마다 다른 숲 · 물 · 바람), add는 덧붙임
//   y<0 하늘 섬 · y=0 땅 · y>0 땅속 — 땅속 구역은 굴 바탕 위에 그 구역 결을 얹는다
const ZAMB = {
  g1_0: { bed: [["amb_meadow", 0.8], ["loop_crickets", 0.35], ["amb_stream", 0.3]], spot: [["bird", 8, 0.4]] }, // 그래스메어 (달밤 풀벌레)
  gm1_0: { bed: [["amb_night", 0.9], ["amb_forest", 0.25]], spot: [["owl", 28, 0.35], ["bird", 12, 0.3]] }, // 모스바크 (밤숲)
  g0_m1: { bed: [["amb_peak", 0.9]], spot: [["bird", 18, 0.3]] }, // 그린스텝
  g1_m1: { bed: [["amb_peak", 0.7], ["amb_stream", 0.5]], spot: [["bird", 20, 0.3]] }, // 스톤브리지
  gm1_m1: { bed: [["amb_canopy", 0.9]], spot: [["bird", 7, 0.4]] }, // 리프크라운
  g0_1: { add: [["amb_undriver", 0.25]], spot: [["smith", 14, 0.25]] }, // 아이언베인 (광산 곡괭이 소리)
  g1_1: { add: [["amb_undriver", 0.45]] }, // 드립스톤
  gm1_1: { bed: [["amb_swamp2", 0.6], ["loop_cave", 0.5]], spot: [["frog", 10, 0.35], ["drip", 3, 0.4]] }, // 루트홀로우
  g0_m2: { bed: [["amb_enchanted", 0.9]], spot: [["chime", 16, 0.28]] }, // 글래스블룸
  g1_m2: { bed: [["amb_embers", 0.7], ["amb_wind_hi", 0.35]], spot: [["lava_pop", 7, 0.3]] }, // 애쉬펠
  gm1_m2: { bed: [["amb_pine", 0.9]], spot: [["bird", 12, 0.3]] }, // 모스스파이어
  gm2_m2: { bed: [["amb_enchanted", 0.6], ["amb_spooky", 0.4]], spot: [["bubble", 8, 0.3]] }, // 스포어캡
  g2_m2: { bed: [["amb_autumn", 0.8], ["amb_wind_hi", 0.3]], spot: [["bird", 16, 0.28]] }, // 앰버홀드
  g2_m1: { bed: [["amb_desert", 0.8], ["amb_fog", 0.4]] }, // 듄미스트
  gm2_m1: { bed: [["amb_swamp2", 1]], spot: [["frog", 6, 0.45], ["bubble", 5, 0.35]] }, // 보그플로트
  g2_0: { bed: [["amb_desert", 1]] }, // 글리머샌즈
  gm2_0: { bed: [["loop_rain_heavy", 0.5], ["amb_swamp2", 0.4]], spot: [["frog", 12, 0.3]] }, // 비 늪
  g2_1: { add: [["amb_desert", 0.3]] }, // 샌드글래스 (모래 흘러내림)
  gm2_1: { add: [["amb_swamp2", 0.35]], spot: [["bubble", 7, 0.3]] }, // 마이어루트
  g1_2: { add: [["amb_eerie", 0.35]] }, // 본디프
  g0_2: { add: [["amb_abyss", 0.5]], spot: [["whisper", 22, 0.28]] }, // 섀도웰
  gm1_2: { add: [["amb_spooky", 0.4]] }, // 웹크로프트
  g2_2: { add: [["amb_holy", 0.3]], spot: [["chime", 20, 0.25]] }, // 미러딥
  gm2_2: { bed: [["amb_fog", 0.8], ["amb_eerie", 0.3]], spot: [["whisper", 26, 0.25]] }, // 미스트혼
};
const ambOk = (t) => !!AMBR[t] && AMBR[t].bed.every(([n]) => has(n));
export function ambience(sc, dt, T) {
  const E = J, s = J?.samp;
  if (!E || !s) return;
  const at = E.amb?.rec ? E.amb.type : null, sp = E.space ?? 0;
  const add = (n, v) => has(n) && (T[n] = (T[n] ?? 0) + v);
  const Z = ZAMB[sc._sndZone] ?? null;
  const lay = (D, k) => {
    for (const [n, v] of D.bed ?? []) add(n, v * k);
    for (const [n, every, v] of D.spot ?? []) {
      if (!has(n) || k < 0.05 || Math.random() > dt / every) continue;
      // 먼 곳 어딘가 (화면 가장자리 너머까지)
      const L = s.L, ang = Math.random() * Math.PI * 2, d = 120 + Math.random() * 520;
      J.play(n, v * k * (0.6 + Math.random() * 0.5), { x: L.x + Math.cos(ang) * d, y: L.y + Math.sin(ang) * d * 0.4 });
    }
  };
  // 땅 위 갈래는 굴 안에서 줄고, 굴 소리가 올라온다
  // 구역 표에 바탕이 있으면 갈래 대신 (굴 갈래는 늘 굴 소리 + 구역 덧붙임)
  if (at && at !== "cave") Z?.bed ? lay(Z, 1 - 0.85 * sp) : (lay(AMBR[at], 1 - 0.85 * sp), Z && lay({ spot: Z.spot }, 1 - 0.85 * sp));
  at === "cave" && Z && lay({ bed: Z.bed, spot: Z.spot }, 1);
  Z?.add && lay({ bed: Z.add }, 1);
  const caveK = at === "cave" ? 1 : E.cave?.rec ? sp * 0.9 : 0;
  caveK > 0 && lay(AMBR.cave, caveK);
}

// ── 이어지는 소리: 날씨 · 횃불 (매 장) ──
const RAINK = { rain: 0.8, drizzle: 0.45, slant: 0.85, storm: 1 };
const LOOPS = new Set();
export function world(sc, dt) {
  const s = J?.samp;
  if (!s) return;
  const T = {};
  const add = (n, v) => (T[n] = (T[n] ?? 0) + v);
  ambience(sc, dt, T);
  const W = sc._react?.wx, C = W?.C, k = C?.k;
  // 비: 하늘이 트인 곳은 크게, 지붕 · 굴 밑은 작고 먹먹하게(작게만)
  const rk = W && W.on && RAINK[k] ? RAINK[k] : 0;
  // 머리 위가 트였는가 (0.25초마다 200px 위까지 바위 · 나무판 확인, 부드럽게)
  const c = sc.collider, p0 = sc.player;
  if (c?.solidAtPx && p0?.body && (sc.__sndOT = (sc.__sndOT ?? 0) - dt) <= 0) {
    sc.__sndOT = 0.25;
    let o = 1;
    try { for (let yy = p0.body.y - 40; yy > p0.body.y - 240; yy -= 4) if (c.solidAtPx(p0.cx, yy) || c.platAtPx?.(p0.cx, yy)) { o = 0; break; } } catch (e) {}
    sc.__sndOpenT = o;
  }
  const open = (sc.__sndOpen = (sc.__sndOpen ?? 1) + ((sc.__sndOpenT ?? 1) - (sc.__sndOpen ?? 1)) * Math.min(1, dt * 2));
  const heavy = has("loop_rain_heavy");
  heavy && add("loop_rain_heavy", k === "storm" ? rk * (0.3 + 0.7 * open) : 0);
  add("loop_rain", k !== "storm" || !heavy ? rk * (0.3 + 0.7 * open) : 0);
  // 바람 · 모래바람
  const wind = k === "wind" ? 0.7 : C?.also === "wind" ? 0.35 : k === "storm" ? 0.5 : 0;
  add("loop_wind", wind * (0.4 + 0.6 * open));
  add(pick("amb_desert", "loop_wind"), k === "sand" && W?.on ? 0.6 * (0.4 + 0.6 * open) : 0);
  // 천둥: 짙은 비 · 비 구역에서 가끔 (멀리서 굴러옴)
  if (W?.on && (k === "storm" || (k === "rain" && C.n >= 90)) && Math.random() < dt / (k === "storm" ? 14 : 40)) play("thunder", 0.5 + Math.random() * 0.6);
  // 횃불 · 화로 · 모닥불: 가장 가까운 불
  const L = sc._na?.lights, p = sc.player;
  let best = 1e9;
  if (L && p) for (const l of L) if (l.fire && !l.bg) { const d = Math.hypot((sc._sndOx ?? 0) + l.x - p.cx, l.y - p.body.y); d < best && (best = d); }
  add("loop_fire", best < 260 ? Math.pow(1 - best / 260, 1.5) * 0.9 : 0);
  // 한 이름에 한 번만 (갈래 · 날씨 · 불이 같은 소리를 쓰면 합침)
  for (const n of LOOPS) n in T || (T[n] = 0);
  for (const n in T) has(n) && (LOOPS.add(n), s.loop(n, Math.min(1.2, T[n])));
}

// ── 3단계: 몬스터 소리 ──
//   목소리 13갈래(짐승 · 작은 짐승 · 새 · 파충류 · 고블린 · 사람 · 벌레 · 점액 · 돌 · 혼 · 뼈 · 식물 · 물것 · 기계) × 때(알아챔 · 공격 · 아픔 · 죽음)
//   음높이는 몸 크기로(작을수록 높게) · 소리는 모두 그 몬스터 자리에서 난다
const VL = (v, ids) => ids.split(/\s+/).filter(Boolean).map((id) => [id, v]);
const VOICE = Object.fromEntries([
  ...VL("small", `mb_squirrel gs_rabbit gs_sheep lc_hedgehog lc_chick iv_rat dm_fox bk_cat bk_ratking bd_molerat mh_stoat mh_raccoon
    ms_mossling bk_badger gm_mole`),
  ...VL("bird", `mb_owl gs_sparrow gs_hawk sb_swallow lc_magpie lc_woodpecker af_crow ms_crane ms_eagle bf_heron bf_swan gl_vulture
    bk_harpy sg_ptero bd_stork gb_hummer af_bat ds_bat iv_moth`),
  ...VL("reptile", `sb_lizard lc_chameleon ds_newt dm_viper md_cobra md_gecko bk_fogsnake mr_vinesnake sw_devil bd_spine mb_turtle`),
  ...VL("frog", `mb_toad sc_frog`),
  ...VL("gob", `gm_goblin gm_shaman iv_kobold rh_gnome sb_monkey af_ashling sc_capling gs_knight`),
  ...VL("human", `lc_archer ah_footman ah_xbow ah_banner dm_raider bd_hunter mh_trapper mh_woodcutter sw_acolyte bd_seer wc_priestess
    md_lensmage md_monk md_shield ms_monk wc_harvester bk_drowned bk_fishfolk mh_scarecrow sw_puppet sw_double`),
  ...VL("water", `ds_leech bf_lamprey bf_angler mr_cavefish sg_shark sg_maw bd_maggot mr_otter dm_fish sc_ray md_squid`),
  ...VL("mech", `gb_gardener ah_clock ah_helm mr_diver sb_mason iv_drill af_brazier`),
]);
const MATV = { flesh: "beast", armor: "human", stone: "stone", bone: "bone", slime: "slime", plant: "plant", shell: "insect", spirit: "ghost" };
const voiceOf = (e) => (e._vx ??= BOSSV[e.def?.id]?.[1] ?? VOICE[e.def?.id] ?? MATV[matOf(e)] ?? "beast");
// 몸 크기 → 음높이 (키 30px = 1)
function pitchOf(e) {
  if (e._vr) return e._vr;
  const h = e.body?.h ?? 30, w = e.body?.w ?? 30, s = Math.sqrt(h * w);
  return (e._vr = Math.max(0.68, Math.min(1.4, Math.pow(30 / Math.max(8, s), 0.38))));
}
const posOf = (e, r) => ({ x: e.cx ?? e.body?.x, y: (e.body?.y ?? 0) - (e.body?.h ?? 20) / 2, r });
// ── 4단계: 보스 24 — 목소리 집안 (큰 울부짖음 bx_*) + 갈래 목소리는 낮게 ──
const BOSSV = {
  gb_harr: ["beast", "beast"], gb_eik: ["beast", "beast"], gb_grim: ["demon", "beast"], gb_maw: ["demon", "beast"], gb_os: ["dragon", "bone"],
  gb_miko: ["plant", "plant"], gb_eda: ["plant", "plant"], gb_queen: ["insect", "insect"], gb_lumen: ["insect", "insect"], gb_aran: ["insect", "insect"],
  gb_siana: ["insect", "insect"], gb_irsa: ["dragon", "reptile"], gb_nok: ["dragon", "reptile"], gb_mord: ["bird", "bird"], gb_sair: ["bird", "bird"],
  gb_fen: ["ghost", "ghost"], gb_zahar: ["ghost", "ghost"], gb_bog: ["hag", "frog"], gb_balta: ["knight", "human"], gb_ire: ["knight", "human"],
  gb_rod: ["knight", "mech"], gb_amor: ["stone", "stone"], gb_orn: ["stone", "stone"], gb_volg: ["stone", "stone"],
};
const isBoss = (e) => !!(e?.isBoss || e?.def?.boss || BOSSV[e?.def?.id]);
function roar(e, amt = 1) {
  const B = BOSSV[e.def?.id], n = pick(B ? "bx_" + B[0] : "", "bossRoar");
  J?.play(n, amt, posOf(e, 1));
}
// 옛 이름 → 때
const VCAT = { growl: "alert", gobYell: "alert", gobCackle: "alert", howl: "alert", shriek: "alert", neigh: "alert", snort: "attack", gobGrunt: "attack", hurt: "hurt" };
function voice(e, cat, amt = 1) {
  const v = voiceOf(e), n = pick("vx_" + v + "_" + cat, ...(cat === "die" ? ["vx_" + v + "_hurt"] : []), "vx_" + v + "_alert", "");
  if (!n) return !1;
  J?.play(n, amt, posOf(e, pitchOf(e) * (isBoss(e) ? 0.78 : 1)));
  return !0;
}
// 몬스터 행동이 낸 소리 (foes/core.js A.sound)
export function foe(e, k, v = 0.6) {
  const r = pitchOf(e), pos = posOf(e, 1);
  const cat = VCAT[k];
  // 보스: 울부짖음은 그 보스 집안 소리, 알아챔도 울부짖음으로
  if (isBoss(e) && (k === "bossRoar" || cat === "alert")) return roar(e, Math.max(0.7, v * 1.2));
  if (cat) return voice(e, cat, 0.6 + v * 0.7) || J?.play(k, v, pos);
  if (k === "bossRoar") return voice(e, "alert", 1.1) || J?.play(k, v, pos);
  if (k === "swing") {
    // 몸집 따라 휘두름 무게 · 가끔 힘쓰는 목소리
    const n = r > 1.12 ? pick("swing_quick", "swing") : r < 0.85 ? pick("swing_two", "swingHeavy") : pick("swing_one", "swing");
    Math.random() < 0.28 && voice(e, "attack", 0.7);
    return J?.play(n, v, pos);
  }
  if (k === "buzz") return J?.play(pick("vx_insect_attack", "flap", "vx_insect_alert"), v, pos);
  if (k === "flap") return J?.play(pick("flap", k), v, pos);
  if (k === "rattle") return J?.play(pick("vx_bone_alert", "rattle", "breakHit"), v, pos);
  if (k === "heavyHit") return J?.play(pick("hit_stone", "thud"), v * 1.2, pos);
  if (k === "crack") return J?.play(pick("brk_stone", "breakHit"), v, pos);
  if (k === "dig") return J?.play(pick("dig", "step_gravel"), v * 1.3, pos);
  if (k === "fireball") return J?.play(pick("fireball", "magic"), v, pos);
  if (k === "bell") return J?.play(pick("bell", "block"), v, pos);
  if (k === "splash") return J?.play(pick("splash_s", "splat"), v, pos);
  // 그 밖: 녹음이 있으면 그 소리, 없으면 그 몬스터 목소리로 (옛 합성음은 내지 않음)
  if (has(k)) return J?.play(k, v, pos);
  voice(e, "alert", 0.4 + v * 0.5);
}
// 몬스터가 맞음: 재질 소리는 hit()이 냄 — 여기는 아픈 목소리 (몬스터마다 0.7초에 한 번 · 늘 내지는 않음)
export function foeHurt(e) {
  if (!e || e.dead) return;
  const now = performance.now();
  if (now - (e._vxT ?? 0) < 700 || Math.random() > 0.55) return;
  e._vxT = now;
  voice(e, "hurt", 0.85);
}
export function foeDie(e) {
  play("enemyDie", 0.5, e.cx, e.body?.y);
  if (isBoss(e)) return roar(e, 1.3), voice(e, "die", 1.2);
  voice(e, "die", 1);
}

// ── 7단계: 창 · 거점 — 녹음이 있으면 새 이름, 없으면 옛 이름 ──
export const ui = (n, fb, amt = 1) => J?.play(pick(n, fb), amt);
// 보스 단계가 바뀔 때: 그 보스의 울부짖음 (크게 · 음악 줄임은 표의 duck)
export const bossPhase = (e) => e && roar(e, 1.4);
// 예고음: 준비 동작이 시작되는 그 순간(지연 3ms) · 보스 · 정예는 무거운 예고(bigTell), 보통 몬스터는 그 자리에서 작게
//   한 몬스터가 한 번에 여러 줄을 예고해도(바닥 줄 여러 개) 0.2초에 한 번만
export const tele = (e, dur = 0.5) => {
  if (!e) return J?.play("warn", 0.5);
  const now = performance.now();
  if (e.__sndTele && now - e.__sndTele < 200) return;
  e.__sndTele = now;
  const boss = isBoss(e);
  if ((boss || e.isElite) && dur >= 0.4) return J?.play(pick("bigTell", "warn"), boss ? 0.9 : 0.7, posOf(e, 1));
  J?.play("warn", 0.5, posOf(e, 1));
};
