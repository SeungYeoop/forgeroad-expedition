// 원소 반응 · 몬스터 투사체 · 옛 애니를 도트판으로
import * as VFX from "../vfx.js";
import * as SKF from "../skillfx.js";
import * as PFX from "../pfx.js";
import * as HF from "../hitfeel.js";
import { groundY } from "./cast.js";
import * as FP from "../foeproj.js";
import * as FXP from "../fxp.js";

// 몬스터 투사체 고급화 (12/11): 발사 · 날기 · 끝 (foeproj.js)
export const foeProjDress = (host, E, key, ehit, radius) => { try { FP.dress(host, E, key, ehit, radius); } catch (e) { E.fp = null; console.warn("[투사체]", e); } };
export const foeProjTick = (host, E, dt) => FP.tick(host, E, dt);
export const foeProjEnd = (host, E) => FP.end(host, E);

// ── 원소 반응 연출 (② 2-7) ── 옛 explode · iceburst 덧칠 애니 대신 도트 묶음. 반응마다 다른 그림:
//   증기 폭발 = 증기 전용 터짐(큰) + 흙먼지 · 과부하 = 플라스마 터짐 + 땅 충격 · 초전도 = 결정 터짐 · 부식 = 독 터짐 + 끓는 방울
//   파쇄 = 얼음 터짐 + 얼음 가시 + 얼음 조각 · 출혈 = 피 터짐 + 짙은 방울
export function reactFx(sc, kind, x, y, gy) {
  const G = gy ?? groundY(sc, x, y + 10);
  switch (kind) {
    case "steam": PFX.playMix(sc, "steam", 2, x, y); SKF.dust(sc, x, G, 6, { sp: 1.4 }); break;
    case "overload": PFX.playMix(sc, "plasma", 2, x, y); SKF.shock(sc, x, G, 60, { d: 0.4 }); break;
    case "superconduct": PFX.playMix(sc, "crystal", 1, x, y); break;
    case "corrode": PFX.play(sc, "poison", "burst", 2, x, y); VFX.puff(sc, "bubble", "poison", x, y, 6); break;
    case "shatter": PFX.play(sc, "ice", "burst", 2, x, y); SKF.spike(sc, x, G, 16, { ice: !0 }); HF.spawnBits(sc, x, y, -Math.PI / 2, Math.PI * 0.8, { cols: PFX.PAL5.ice.slice(1, 4), sp: [60, 160], g: 700, life: [0.4, 0.9], wh: [[2, 2], [1, 2], [2, 1]], bounce: 0.3, rest: 1 }, 10); break;
    case "hemorrhage": PFX.play(sc, "phys", "burst", 1, x, y); break;
  }
}

// ── 몬스터 투사체 · 터짐 (② 2-9) ── 옛 빛 구슬 그림 대신 속성 도트 묶음(pfx.js). 속성 없는 구슬은 구역 색 5단계로 같은 그림을 굽는다
//   돌 · 가시 · 화살 · 점액 덩이 · 모래 · 눈덩이 같은 '물건' 투사체는 그대로 (이미 도트 물건 그림)
const FOE_PROJ_EL = { p_fire: "fire", p_icicle: "ice", p_ebolt: "lightning", p_bolt: "lightning", p_bigbolt: "lightning", p_spore: "poison", p_void: "dark", p_shadow: "dark", p_arcane: "arcane" };

const ELMAP = { fire: "fire", ice: "ice", lightning: "lightning", poison: "poison", dark: "dark", light: "light", earth: "earth", wind: "wind", arcane: "arcane" };

function foeEl(host, key, ehit) {
  const e = FOE_PROJ_EL[key] ?? (key === "p_orb" ? ELMAP[ehit?.element] ?? "zone" : null);
  return e;
}

const zonePal = (host) => { const c = host?.__zoneCol; return c != null ? [PFX.pal5Of(c), `z${c.toString(16)}`] : [PFX.PAL5.arcane, null]; };

export function foeProj(host, key, ehit, radius = 6) {
  const sc = host; // host.ph === 장면 자신
  const el = foeEl(sc, key, ehit);
  if (!el) return null;
  const sz = radius < 6 ? 0 : radius < 11 ? 1 : 2;
  if (el === "zone") { const [P, tag] = zonePal(sc); return PFX.ensure(sc, "arcane", "proj", sz, P, tag); }
  return PFX.ensure(sc, el, "proj", sz);
}

export function foeBoom(host, x, y, aoe, element) {
  const sc = host, sz = aoe < 26 ? 0 : aoe < 48 ? 1 : 2;
  const el = ELMAP[element];
  if (el) PFX.play(sc, el, "burst", FXP.ready(el) ? FXP.near(FXP.BURSTS, aoe * 0.9) : sz, x, y);
  else { const [P, tag] = zonePal(sc); const k = PFX.ensure(sc, "earth", "burst", sz, P, tag); const sp = PFX.sprite(sc, k, x, y).setDepth(29); sp.play(k); sp.once("animationcomplete", () => sp.destroy()); }
  SKF.dust(sc, x, groundY(sc, x, y), Math.min(8, 2 + Math.round(aoe / 12)), { sp: 1 });
}

// 몬스터 도트 발사체 꼬리: 빛 번짐 대신 1~2칸 도트가 뒤에 남았다 흩어짐 (구슬 색 둘째 · 셋째 단계)
export function foeTrail(host, E) {
  const sc = host, k = E.pfx, P = /_z[0-9a-f]+$|#/.test(k) ? PFX.pal5Of(sc.__zoneCol ?? 0x8a88f0) : PFX.PAL5[k.includes(".") ? k.split(".")[0] : k.split("_")[1]] ?? PFX.PAL5.arcane;
  const o = sc.add.rectangle(Math.round(E.x - E.vx * 0.02), Math.round(E.y - E.vy * 0.02), 2, Math.random() < 0.5 ? 2 : 1, P[1 + Math.floor(Math.random() * 2)]).setDepth(24.9);
  sc.tweens.add({ targets: o, alpha: 0, y: o.y + (Math.random() - 0.3) * 4, duration: 220, onComplete: () => o.destroy() });
}

// ── 옛 고리 · 터짐 애니를 도트판으로 (② 2-9) ── 몬스터 · 보스 · 무기 쪽 fx.anim("ring" | "explode") 80여 곳을 한 곳에서 바꾼다
//   고리: 흰 3칸 굵은 원(물들여 덧칠) 대신 점선 도트 고리, 색 5단계로 밝음 → 어두움 · scaleY 그대로(납작한 땅 고리) · follow 따라감
//   터짐: 흰 원 + 둥근 알갱이 대신 pfx 터짐(물들인 색이 있으면 그 색 5단계로 구움) · 큰 것은 도트 고리를 덧붙임
// 옛 칼빛 · 타격 애니 → 구운 pixelfx 그림. 배율로 늘리지 않고 가장 가까운 크기의 그림을 고른다
const pick = (name, sizes, w, at) => (sc, x, y, s, o) => {
  const i = FXP.near(sizes, w * s), [dx, dy] = at?.(sizes[i], o) ?? [0, 0];
  return !!FXP.play(sc, "core", name + i, x + (o.flip ? -dx : dx), y + dy, { tint: o.tint, flip: o.flip, rot: o.rot, depth: o.depth ?? 30, follow: o.follow && (() => o.follow) });
};
const ANIM = {
  fx_slash: pick("slash", [22, 32, 46, 62], 22), fx_heavy: pick("heavy", [26, 38, 55, 74], 30), fx_twin: pick("twin", [19, 27, 39], 17), fx_spin: pick("spin", [27, 40, 57], 30),
  fx_thrust: pick("stab", [26, 42, 64], 32, (l, o) => [(0.5 - (o.originX ?? 0.5)) * l * (o.flip ? -1 : 1), 0]), fx_punch: pick("spark", [5, 8, 12, 18], 8), hitspark: pick("spark", [5, 8, 12, 18], 7),
  fx_smash: pick("slam", FXP.SLAMS, 26, () => [0, 11]), vine: pick("vine", [26, 40, 58], 38, () => [0, 20]), tentacle_up: pick("tent", [26, 40, 58], 46, () => [0, 24]),
  iceburst: (sc, x, y, s) => !!FXP.play(sc, "ice", `burst${FXP.near(FXP.BURSTS, 40 * s)}`, x, y),
  flame: (sc, x, y, s, o) => !!FXP.play(sc, "fire", "field0", x, y + 11, { dur: 0.35, depth: o.depth }),
  icespike: (sc, x, y, s) => !!FXP.play(sc, "ice", `spike${FXP.near(FXP.SPIKES, 34 * s)}`, x, y + 18, { depth: 24 }),
  rockspike: (sc, x, y, s) => !!FXP.play(sc, "earth", `spike${FXP.near(FXP.SPIKES, 30 * s)}`, x, y + 16, { depth: 24 }),
};
export function pxAnim(sc, key, x, y, o = {}) {
  if (!sc?.add || !sc.textures) return !1;
  const sx = o.scale ?? 1, sy = o.scaleY ?? sx, F = o.follow;
  if (key in ANIM) return ANIM[key](sc, x, y, sx, o);
  if (key === "ring") {
    const rr = 30 * sx;
    if (sy > sx * 0.8 && rr < 95 && FXP.play(sc, "core", `ring${FXP.near(FXP.RINGS, rr)}`, x, y, { tint: o.tint ?? 0xe8e0d0, depth: o.depth, follow: F && (() => F) })) return !0;
    const P = PFX.pal5Of(o.tint ?? 0xe8e0d0), seed = Math.random() * 6;
    SKF.add(sc, 0.26, (S, u) => {
      const cx = F ? F.x : x, cy = F ? F.y : y, k = 1 - (1 - u) ** 2, rx = (8 + 22.5 * k) * sx, ry = (8 + 22.5 * k) * sy;
      // 둘레를 1칸 간격으로 촘촘히 찍고 4칸마다 하나 비움 (점선 고리 — 듬성듬성하면 떠다니는 먼지처럼 보인다)
      const n = Math.max(16, Math.min(260, Math.round(Math.PI * (rx + ry)))), th = u < 0.45 && sx > 1.4 ? 2 : 1, c = u < 0.3 ? P[1] : u < 0.7 ? P[2] : P[3], ph = Math.floor(u * 8);
      for (let i = 0; i < n; i++) {
        if ((i + ph) % 4 === 3) continue;
        const a = (i / n) * Math.PI * 2 + seed;
        S.front.fillStyle(c, 1).fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), th, th);
      }
    });
    return !0;
  }
  if (key === "explode") {
    const r = 27 * sx, size = r < 14 ? 0 : r < 32 ? 1 : 2, t = o.tint;
    if (FXP.play(sc, "fire", `burst${FXP.near(FXP.BURSTS, r)}`, x, y, { tint: t, depth: o.depth })) return !0;
    const k = t == null ? PFX.ensure(sc, "fire", "burst", size) : PFX.ensure(sc, "fire", "burst", size, PFX.pal5Of(t), "t" + t.toString(16));
    const sp = PFX.sprite(sc, k, x, y).setDepth(o.depth ?? 29);
    sp.play(k), sp.once("animationcomplete", () => sp.destroy());
    r > 40 && pxAnim(sc, "ring", x, y, { scale: r / 34, tint: t ?? 0xff8a24 });
    return !0;
  }
  return !1;
}
