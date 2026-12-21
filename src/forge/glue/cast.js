// 시전 준비 동작 · 무기·스킬·마법 동작
import * as FXL from "../fxline.js";
import * as IT from "../items.js";
import * as VFX from "../vfx.js";
import { interp } from "../interp.js";
import * as SP from "../spells.js";
import * as SK from "../skills.js";
import * as HERO from "../hero.js";
import * as SKF from "../skillfx.js";
import * as PFX from "../pfx.js";
import * as HF from "../hitfeel.js";
import * as LFX from "../legendfx.js";
import * as FXT from "../fxtier.js";
import * as TP from "../tierpow.js";
import { landAhead, landBy, placeAt, seen } from "../blink.js";
import { R, dispEl, dist2, elColor, elCss, elTxtOn, pick, rnd } from "./base.js";
import { castMods, itemMana } from "./items.js";
import { rarityColor } from "./icons.js";
import { addZone } from "./fields.js";
import { hsSafe } from "./tick.js";
import { applyEl } from "./hits.js";
import { fzArmor } from "../fusion/run.js";

// ── 시전 ─────────────────────────────────────────────
export const isFr = (id) => typeof id == "string" && id.startsWith("fr");

// ── 시전 준비 동작 (2026-11-28) ─────────────────────────
//   마법 전부 + 쿨타임 4초 이상 스킬은 누르면 바로 나가지 않고, 준비 시간 동안 손에 빛이 모인다 (영웅·전설은 발밑 마법진)
//   준비 시간 = 희귀도가 높을수록 길게 (마법 0.25~0.75초, 스킬 0.2~0.6초). 준비 중에는 걸음이 절반, 맞아도 끊기지 않는다
//   마나·쿨타임은 준비가 끝나 실제로 나갈 때 쓴다
const RAR_I = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };

function windupOf(sk, S, it) {
  const kind = it.kind ?? IT.BASE[it.id]?.kind;
  // 기본 아이템(파이어볼·회전베기 등)은 준비 없이 바로 나간다 (2026-11-29) · 융합품·유물만 준비 동작
  if (it.tier === 0 && !it.relic && !IT.BASE[it.id]?.relic) return 0;
  const r = RAR_I[IT.RARITY_OF(it)] ?? 0;
  if (kind === "magic") return 0.25 + r * 0.125;
  if (kind === "skill" && (sk.nums(sk.slots[S])?.cooldown ?? 0) >= 4) return 0.2 + r * 0.1;
  return 0;
}

export function cast(sk, S, T) {
  return sk.p.host?.isHub ? hsSafe(castGo, sk.p.host)(sk, S, T) : castGo(sk, S, T);
}

function castGo(sk, S, T) {
  const id = sk.slots[S], sc = sk.p.host, fr = sc.fr, it = fr?.slotItems?.[id];
  if (!it || sk.cds[S] > 0 || sk.p.dead) return;
  if (fr.windup) return;
  const ch = fr.chain[S];
  const w = ch && ch.t > 0 ? 0 : windupOf(sk, S, it);
  if (w <= 0) return castNow(sk, S, T);
  // 마나가 모자라면 준비 없이 바로 (castNow가 "마나 부족"을 띄운다)
  const mana = itemMana(it);
  if (mana > 0 && !castMods(it).bloodCast && fr.mana < mana) return castNow(sk, S, T);
  const p = sk.p, col = it.el ? elColor(it.el) : rarityColor(it), rar = IT.RARITY_OF(it);
  fr.windup = { t: 0, w, S, T: { ...T }, sk, col, it, big: RAR_I[rar] >= 3, g: FXT.run(0, () => FXL.g(sc)).setDepth(12), fxT: 0 };
  p.castT = w + 0.05;
  p.castSlow = 0.5;
  R.sound.play("magic", 0.5);
}

export function windupTick(sc, dt) {
  const W = sc.fr?.windup;
  if (!W) return;
  return FXT.run(0, () => windupGo(sc, dt, W)); // 손에 모이는 빛은 캐릭터에 붙는 것이라 티어 없음 (12/21) — 기술 자체는 castBody가 티어로 낸다
}
function windupGo(sc, dt, W) {
  const p = sc.player;
  if (!p || p.dead || sc.dying || sc.frLoad) return endWindup(sc);
  W.t += dt;
  const f = Math.min(1, W.t / W.w), hx = p.cx + p.facing * 9, hy = p.body.y - 16;
  p.castT = Math.max(p.castT, 0.05);
  // 손에 모이는 빛: 바깥에서 안으로 빨려 드는 알갱이 + 커지는 빛 공
  W.fxT -= dt;
  if (W.fxT <= 0) {
    W.fxT = 0.03;
    const a = Math.random() * Math.PI * 2, d = 26 * (1 - f) + 10;
    sc.fx.burst("glow", hx + Math.cos(a) * d, hy + Math.sin(a) * d, 1, W.col);
  }
  const g = W.g.clear();
  g.fillStyle(W.col, 0.18 + 0.3 * f).fillCircle(hx, hy, 3 + 6 * f);
  g.fillStyle(0xffffff, 0.5 + 0.4 * f).fillCircle(hx, hy, 1.5 + 2 * f);
  // 영웅·전설: 발밑 마법진 (안팎 고리 + 도는 룬 점)
  if (W.big) {
    const R0 = 16 + 10 * f, y0 = p.body.y - 1, rot = W.t * 4;
    g.fillStyle(W.col, 0.08 + 0.12 * f).fillEllipse(p.cx, y0, R0 * 2, R0 * 0.5);
    g.lineStyle(2, W.col, 0.5 + 0.5 * f).strokeEllipse(p.cx, y0, R0 * 2, R0 * 0.5);
    g.lineStyle(1, 0xffffff, 0.3 + 0.4 * f).strokeEllipse(p.cx, y0, R0 * 1.4, R0 * 0.34);
    for (let i = 0; i < 6; i++) {
      const a = rot + (i * Math.PI) / 3;
      g.fillStyle(W.col, 0.8 * f).fillRect(p.cx + Math.cos(a) * R0 - 1, y0 + Math.sin(a) * R0 * 0.25 - 1, 2, 2);
    }
  }
  if (W.t < W.w) return;
  const { sk, S, T } = W;
  endWindup(sc);
  sc.fx.burst("spark", hx, hy, 8, W.col);
  castNow(sk, S, T);
}

function endWindup(sc) {
  const W = sc.fr?.windup;
  if (!W) return;
  W.g.destroy();
  sc.fr.windup = null;
  sc.player && (sc.player.castSlow = 1);
}

function castNow(sk, S, T) {
  const id = sk.slots[S];
  const sc = sk.p.host;
  const fr = sc.fr;
  const it = fr?.slotItems?.[id];
  if (!it || sk.cds[S] > 0 || sk.p.dead) return;
  const p = sk.p;
  // 연계 스킬: 두 번째 입력
  const ch = fr.chain[S];
  if (ch && ch.t > 0) {
    fr.chain[S] = null;
    const n = sk.nums(id);
    ((sk.maxCds[S] = n.cooldown), (sk.cds[S] = n.cooldown));
    runAction(sc, ch.next, it, { mult: 1.3, el: it.el });
    ch.third && sc.time.delayedCall(260, () => p.dead || runAction(sc, ch.third, it, { mult: 1.1, el: it.el }));
    return;
  }
  const cm = castMods(it);
  let mana = itemMana(it);
  if (mana > 0) {
    if (cm.bloodCast) {
      if (p.hp <= mana * 0.5) return void (sc.fx.text(p.cx, p.body.y - 34, "체력 부족", "#ff6060"), R.sound.play("error"));
      p.hp -= Math.round(mana * 0.5);
    } else {
      if (fr.mana < mana) return void (sc.fx.text(p.cx, p.body.y - 34, "마나 부족", "#80b0ff"), R.sound.play("error"));
      fr.mana -= mana;
    }
  }
  const n = sk.nums(id);
  ((sk.maxCds[S] = n.cooldown), (sk.cds[S] = n.cooldown), (p.castT = 0.3));
  const ang = Math.atan2(T.aimY - p.cy, T.aimX - p.cx),
    dir = Math.cos(ang) >= 0 ? 1 : -1;
  p.weapons.attacking() || (p.facing = dir);
  const prim = it.tier === 0 ? it.id : it.primary;
  const opts = { mult: 1, el: it.el, ang, aimX: T.aimX, aimY: T.aimY };
  castBody(sc, it, opts, prim, dir);
}

// 시전 본체 (castNow에서 마나 · 쿨타임 · 방향을 정한 뒤). 사진 도구도 이것으로 융합 · 전설을 바로 시전한다
export function castBody(sc, it, opts, prim, dir) {
  FXT.run(FXT.tierOf(it), () => {
    TP.act(sc.player, FXT.CUR.g, 0.6); // 이 기술이 내는 돌진 · 도약은 티어만큼 멀리 · 높이 (tierpow.js)
    castRun(sc, it, opts, prim, dir);
  });
}
function castRun(sc, it, opts, prim = it.tier === 0 ? it.id : it.primary, dir = sc.player.facing) {
  const p = sc.player, fr = sc.fr, cm = castMods(it);
  cm.lowHpDmg && p.hp < p.maxHp * 0.5 && (opts.mult *= 1 + cm.lowHpDmg);
  cm.bloodCast && (opts.mult *= 1.6);
  if (cm.castStack) {
    fr.castStack = Math.min(3, (fr.castStack ?? 0) + 1);
    opts.mult *= 1 + fr.castStack * 0.15;
  }
  cm.shieldOnCast && p.buff("dmgReduce", 2, 0.25, "shield", "보호막");
  // 스킬 융합: 설명대로 짠 전용 동작
  const sfn = it.tier > 0 ? SK.skillOf(it) : null;
  if (sfn) {
    const K = makeK(sc, it, { ...opts, spec: null }, !1);
    K.spec = null;
    K.resetCd = () => resetSlotOf(sc, it);
    SK.runSkill(K, sfn);
    return;
  }
  switch (it.cat) {
    case "SS": {
      // 설명대로 두 기술이 하나로 이어진다
      const sp = interp(it);
      runAction(sc, prim, it, { ...opts, spec: sp, ss: !0 });
      sc.time.delayedCall(sp?.m?.instant ? 60 : 240, () => p.dead || runAction(sc, it.secondary, it, { ...opts, spec: sp, ss: !0 }));
      break;
    }
    case "MM":
      magicCast(sc, [prim, it.secondary], it, opts);
      break;
    case "SA":
      runAction(sc, prim, it, { ...opts, spec: interp(it) });
      parryWindow(sc, it, 0.6);
      break;
    case "LG": {
      // ② 2-8: 전설마다 고유 문양 · 화면 0.2초 어둡게 · 발밑 속성 터짐
      LFX.cast(sc, it, { impact: (x, y) => VFX.impact(sc, it.el, x, y, 1.6) });
      const ids = [it.primary, it.secondary, it.third].filter(Boolean);
      const mags = ids.filter((x) => IT.BASE[x]?.kind === "magic");
      const sks = ids.filter((x) => IT.BASE[x]?.kind === "skill");
      if (it.kind === "magic" || !sks.length) magicCast(sc, mags, it, opts);
      else sks.forEach((a, i) => sc.time.delayedCall(i * 220, () => p.dead || runAction(sc, a, it, { ...opts, pay: mags.map((m) => VFX.payloadOf(m)) })));
      break;
    }
    case "SM":
    case "SG":
      runAction(sc, prim, it, { ...opts, spec: interp(it) });
      break;
    default:
      runAction(sc, IT.actOf(prim) ? prim : it.secondary, it, { ...opts, spec: interp(it) });
  }
  cm.echo && sc.time.delayedCall(1000, () => p.dead || runAction(sc, prim, it, { ...opts, mult: opts.mult * cm.echo }));
  cm.ghostCast && sc.time.delayedCall(350, () => p.dead || (p.spawnAfterimage?.(), runAction(sc, prim, it, { ...opts, mult: opts.mult * cm.ghostCast })));
  cm.spiritOnCast && spirit(sc, p.cx, p.cy - 20, it.el);
  cm.timeSlow && slowAll(sc, 2);
  cm.gather && gather(sc, p.cx + dir * 80, p.cy, 120);
}

// 피해 기준값
function base(sc, it, kindMagic) {
  const p = sc.player,
    s = p.stats;
  return s.atk * p.atkMult() * s.dmgMult * s.skillPower * (it?.power ?? 1) * IT.gradeMult(it) * (kindMagic ? 0.7 * (1 + (sc.fr.magicDmg ?? 0)) : 1);
}

export function params(sc, it, dmg, extra = {}) {
  const el = extra.el !== void 0 ? extra.el : it?.el;
  return {
    dmg,
    element: dispEl(el),
    knock: 140,
    stagger: 0.35,
    dir: sc.player.facing,
    source: "skill",
    skillId: "frskill",
    pierceShield: !0,
    frEl: el,
    frElChance: 1,
    frItem: it,
    ...extra,
  };
}

export function targetsIn(sc, x, y, r, set) {
  const out = [];
  for (const t of sc.targets()) {
    if (t.dead || (set && set.has(t))) continue;
    const b = t.body;
    const cx = Math.max(b.x - b.w / 2, Math.min(x, b.x + b.w / 2)),
      cy = Math.max(b.y - b.h, Math.min(y, b.y));
    Math.hypot(cx - x, cy - y) <= r && out.push(t);
  }
  return out;
}

export function targetsRect(sc, x0, x1, y0, y1, set) {
  const out = [];
  const a = Math.min(x0, x1),
    b2 = Math.max(x0, x1);
  for (const t of sc.targets()) {
    if (t.dead || (set && set.has(t))) continue;
    const b = t.body;
    b.x + b.w / 2 > a && b.x - b.w / 2 < b2 && b.y > y0 && b.y - b.h < y1 && out.push(t);
  }
  return out;
}

export function nearest(sc, x, y, r, n = 1, exclude) {
  const arr = sc
    .targets()
    .filter((t) => !t.dead && t.kind !== "object" && (!exclude || !exclude.has(t)))
    .map((t) => [t, dist2(t.body.x, t.body.y - t.body.h / 2, x, y)])
    .filter((a) => a[1] <= r)
    .sort((a, b) => a[1] - b[1]);
  return arr.slice(0, n).map((a) => a[0]);
}

export const tc = (t) => [t.body.x, t.body.y - t.body.h / 2];

export function groundY(sc, x, y) {
  const c = sc.collider;
  let yy = y;
  for (let i = 0; i < 30 && !c.solidAtPx(x, yy + 1); i++) yy += 8;
  for (let i = 0; i < 8 && c.solidAtPx(x, yy - 1); i++) yy -= 8;
  // 1px까지 정확히 (자연 지형의 땅은 칸 경계에 맞춰져 있지 않다)
  for (let i = 0; i < 10 && !c.solidAtPx(x, yy + 1); i++) yy++;
  for (let i = 0; i < 12 && c.solidAtPx(x, yy); i++) yy--;
  return yy + 1;
}

// 그래픽 효과
// (② 2-7) 옛 빛 번짐 선 · 기둥 · 고리 → 도트판 (vfx.js) — 흰 심 굵은 덧칠 없음
export function flashLine(sc, x0, y0, x1, y1, color, w = 6, dur = 220) {
  VFX.beam(sc, x0, y0, x1, y1, PFX.pal5Of(color), w, dur);
}

export function skyPillar(sc, x, y, color, w = 14, dur = 380) {
  // 가장 밝은 단계를 빼고 한 단계 어둡게 (흰 기둥으로 보이지 않게) · 높이 220
  VFX.pillar(sc, x, y, PFX.pal5Of(color).slice(1), w, dur, 220);
}

export function ringFx(sc, x, y, r, color, dur = 360) {
  VFX.ring(sc, x, y, r, color, dur);
}

function trackGfx(sc, g) {
  sc.fr && sc.fr.ents.push({ gfx: g, life: 2, kind: "gfx" });
}

// 속성 도트 터짐 (② 2-7): 섞인 속성은 전용 터짐 · 순수/기본은 그 속성 · 없으면 물리. n = 옛 빛 알갱이 수 → 크기 단계
export function elBurst(sc, el, size, x, y) {
  const E = el ? IT.ELEMS[el] : null, k = E?.base ?? E?.parts?.[0] ?? el;
  return el && PFX.MIX[el] ? PFX.playMix(sc, el, size, x, y) : PFX.play(sc, k && PFX.PAL5[k] ? k : "phys", "burst", size, x, y);
}

function burstEl(sc, x, y, el, n = 12) {
  elBurst(sc, el, n >= 30 ? 2 : n >= 12 ? 1 : 0, x, y);
}

// ── 동작 ─────────────────────────────────────────────
// 마법 시전 (vfx 모듈)
export function magicCast(sc, ids, it, o = {}) {
  fzArmor(sc, "cast"); // 방어구+방어구 주문
  ids = ids.filter((x) => VFX.MAGIC[x]);
  if (!ids.length) return;
  // 융합 마법: 설명대로 짠 전용 주문
  const spell = it && it.tier > 0 && it.cat === "MM" ? SP.spellOf(it) : null;
  if (spell) {
    const K = makeK(sc, it, { ...o, spec: null }, !0);
    K.spec = null;
    return void SP.run(K, spell);
  }
  if (it?.same && ids.length === 1) ids = [ids[0], ids[0]];
  const spec = o.spec ?? interp(it);
  if (spec?.del && ids.includes(spec.del) && ids.length > 1) ids = [spec.del, ...ids.filter((x) => x !== spec.del)];
  const K = makeK(sc, it, { ...o, spec }, !0);
  VFX.castMagic(K, ids);
}

export function makeK(sc, it, o, isMagic) {
  const p = sc.player;
  const cm = castMods(it);
  const el = o.el !== void 0 ? o.el : it?.el ?? null;
  const B = base(sc, it, isMagic) * (o.mult ?? 1);
  const ex = {};
  cm.knock && (ex.knock = 360);
  cm.bleed && (ex.status = { type: "bleed", chance: 1, dur: 3, power: 0.25 });
  cm.stun && (ex.frStun = cm.stun);
  cm.lifesteal && (ex.frLs = cm.lifesteal);
  cm.chain && (ex.frChain = cm.chain);
  const K = {
    sc, p, it, el, B, ang: o.ang, aimX: o.aimX, aimY: o.aimY, size: (1 + (cm.size ?? 0)) * TP.area(), pays: [], payAt: () => {}, spec: o.spec ?? null,
    hit: (t, m, extra = {}) => (t.dead ? 0 : sc.hitTarget(t, params(sc, it, B * m, { el, dir: t.body.x < p.cx ? -1 : 1, hfw: isMagic ? "magic" : HF.weightOf(p.weapons?.id), ...ex, ...extra }))), // hfw: 마법 · 융합 명중도 타격 순서로 (옛 흰 줄 대신 재질 섬광)
    tin: (x, y, r, set) => targetsIn(sc, x, y, r, set),
    trect: (x0, x1, y0, y1, set) => targetsRect(sc, x0, x1, y0, y1, set),
    near: (x, y, r, n, exc) => nearest(sc, x, y, r, n, exc),
    gy: (x, y) => groundY(sc, x, y),
    zone: (z) => {
      const zz = { ...z, it };
      addZone(sc, zz);
      return zz;
    },
    ent: (e) => {
      Object.assign(e, { kind: "fx", t: e.dur, __g: FXT.CUR.g });
      sc.fr.ents.push(e);
    },
    clearProj: (a, b, c, d) => clearEnemyProj(sc, a, b, c, d),
    snd: (k, v) => R.sound.play(k, v),
    applyEl: (t, e) => applyEl(sc, t, e, B, 1),
  };
  const ent0 = K.ent;
  K.ent = (e) => {
    ent0(e);
    K.focus = () => (e.t <= 0 ? null : { x: e.x ?? p.cx, y: e.gy !== void 0 ? e.gy - 30 : e.x !== void 0 ? p.cy : p.cy });
  };
  // 설명에 적힌 부가 효과를 명중마다 적용
  const hit0 = K.hit;
  K.hit = (t, m, extra = {}) => {
    const M = K.spec?.m ?? {};
    const d = hit0(t, m * (M.mult && !K._multUsed ? 1 : 1), { ...(M.knockup ? { knockUp: 300 } : {}), ...extra });
    applyMods(sc, t, M, d, B);
    return d;
  };
  return K;
}

// 설명 수식어 → 상태 효과
export function applyMods(sc, t, M, d, B) {
  if (!M || !t || t.dead === void 0) return;
  const p = sc.player;
  if (M.freeze) {
    t._frIce = (t._frIce ?? 0) + 2;
    t._frIce >= 5 && ((t._frIce = 0), t.statuses.apply({ type: "freeze", chance: 1, dur: 1.5 }, 0));
    t.statuses.apply({ type: "chill", chance: 1, dur: 2.5, power: 0.4 }, 0);
  }
  M.chill && t.statuses.apply({ type: "chill", chance: 1, dur: 3, power: 0.3 + 0.08 * M.chill }, 0);
  M.burn && t.statuses.apply({ type: "burn", chance: 1, dur: 3, power: 0.3 }, B);
  M.poison && t.statuses.apply({ type: "poison", chance: 1, dur: 4, power: 0.12 * M.poison }, B);
  M.armor && t.statuses.apply({ type: "armorBreak", chance: 1, dur: 5, power: 0.3 }, 1);
  M.stun && !t.dead && Math.random() < 0.5 && t.statuses.apply({ type: "stun", chance: 1, dur: Math.min(2, M.stun) }, 0);
  M.pull && t.kind !== "boss" && (t.body.vx += Math.sign(p.cx - t.body.x) * 160);
  M.drain && d > 0 && p.heal(d * 0.2, !1);
  M.exec && !t.dead && t.kind !== "boss" && t.hp / t.maxHp < M.exec && (t.receive(t.hp + 1, !0, { knock: 0, dir: 1 }));
}

// 마법 착탄 효과를 특정 지점에 (스킬·무기·갑옷 융합용)
export function payAt(sc, it, el, keys, x, y, s, mult = 0.6) {
  const K = makeK(sc, it, { el, mult }, !0);
  for (const k of keys) k && VFX.PAY[k]?.(K, x, y, s);
}

const DUR = { spin: (a) => a.n * 0.11, rapid: (a) => a.dur, frenzy: (a) => a.dur, iaido: () => 0.4, beam: (a) => a.aim, slam: () => 0.6, leap: () => 0.26, dash: (a) => a.dist, crack: (a) => a.n * 0.055, tele: () => 0.05 };

const TICKS = { spin: (a) => a.n, rapid: (a) => Math.ceil(a.n / 3), frenzy: (a) => Math.ceil(a.n / 3), crack: (a) => Math.ceil(a.n / 2) };

export function runAction(sc, actId, it, o = {}) {
  if (IT.BASE[actId]?.kind === "magic") return magicCast(sc, [actId], it, o);
  const a0 = IT.actOf(actId);
  const S = o.spec;
  const a = a0 && S?.n && o.ss && ["rapid", "fan", "spin", "frenzy", "crack"].includes(a0.k) ? { ...a0, n: S.n } : a0;
  if (!a) return;
  const p = sc.player;
  const fx = sc.fx;
  const isMagic = IT.BASE[actId]?.kind === "magic";
  const cm = castMods(it);
  const el = o.el !== void 0 ? o.el : it?.el ?? IT.BASE[actId]?.el ?? null;
  const col = el ? elColor(el) : 0xffffff;
  const dir = p.facing;
  const B = base(sc, it, isMagic) * (o.mult ?? 1) * (it && it.tier === 0 ? 1 : 1);
  const P = (m, extra) => params(sc, it, B * m, { el, hfw: HF.weightOf(p.weapons?.id), ...extra }); // hfw: 기술 타격도 타격 순서(hitfeel.js)로
  const size = (1 + (cm.size ?? 0)) * TP.area(); // 티어만큼 넓게 (tierpow.js)
  const ex = {};
  cm.knock && (ex.knock = 360);
  cm.bleed && (ex.status = { type: "bleed", chance: 1, dur: 3, power: 0.25 });
  cm.stun && (ex.frStun = cm.stun);
  cm.executeDmg && (ex.frExec = cm.executeDmg);
  cm.lifesteal && (ex.frLs = cm.lifesteal);
  cm.chain && (ex.frChain = cm.chain);
  cm.gold && (ex.frGold = cm.gold);
  let payBudget = o.pay ? 4 : 0;
  // 설명에 적힌 재료 마법 분출
  const em = S?.emit;
  const EK = em ? makeK(sc, it, { el, mult: o.mult, spec: S }, !0) : null;
  let emBudget = 10;
  const fire = (x, y, m = 1) => EK && emBudget-- > 0 && VFX.emitFx(EK, em, x, y, p.facing > 0 ? 0 : Math.PI, S.pat, S.n, S.m, m);
  const M = S?.m ?? {};
  const H = (t, m, extra = {}) => {
    const d = sc.hitTarget(t, P(m * (M.mult && t.hp / t.maxHp < (M.exec ?? 0.25) ? 1 : 1), { dir: t.body.x < p.cx ? -1 : 1, hfw: HF.weightOf(p.weapons?.id), ...(M.knockup ? { knockUp: 320 } : {}), ...ex, ...extra }));
    applyMods(sc, t, M, d, B);
    const [x, y] = tc(t);
    if (el) {
      VFX.impact(sc, el, x, y, 0.35);
      if (payBudget > 0 && !t.dead) (payBudget--, payAt(sc, it, el, o.pay, x, y, 0.65));
    }
    if (em && (S.when === "hit" || (S.when === "kill" && t.dead))) fire(x, y, 0.8);
    return d;
  };
  if (a && em) {
    const D = (DUR[a.k]?.(a) ?? 0.15) + 0.05;
    const hx = () => p.cx + p.facing * 8;
    if (S.when === "start" || S.pat === "orbit") fire(hx(), p.cy, 1);
    else if (S.when === "during" && S.n) sc.time.delayedCall((D * 1000) / 2, () => p.dead || fire(hx(), p.cy, 1));
    else if (S.when === "during" || S.when === "tick") {
      const n = TICKS[a.k]?.(a) ?? 3;
      for (let i = 0; i < n; i++) sc.time.delayedCall((i * D * 1000) / n, () => p.dead || fire(hx(), p.cy, 0.7));
    } else if (S.when === "end") sc.time.delayedCall(D * 1000, () => p.dead || fire(p.cx, p.body.y - 12, 1));
  }
  const projOpts = (spr, speed, extra = {}) => ({
    sprite: spr,
    speed,
    life: extra.life ?? 1.4,
    radius: extra.radius ?? 6,
    aoe: extra.aoe ?? 0,
    homing: extra.homing ?? (cm.homing ? 2.2 : 0),
    pierce: extra.pierce ?? (cm.pierce ? 99 : 0),
    trail: extra.trail ?? col,
    gravity: extra.gravity ?? 0,
  });
  const shoot = (spr, speed, ang, m, extra = {}) => {
    const n = cm.split ? 3 : 1, out = [];
    for (let i = 0; i < n; i++) {
      const aa = ang + (n > 1 ? (i - 1) * 0.18 : 0);
      out.push(sc.projectiles.spawn(projOpts(spr, speed, extra), p.cx + Math.cos(aa) * 10, p.cy - 4 + Math.sin(aa) * 6, aa, "player", { hit: P(m * (n > 1 ? 0.6 : 1), ex) }, {
        scale: (extra.scale ?? 1.3) * size,
        tint: el && !extra.noTint ? col : void 0,
        pierce: extra.pierce ?? 0,
        onDone: (pp) => {
          cm.boomEnd && boom(sc, pp.x, pp.y, 40 * size, B * 0.8, el);
          extra.onDone?.(pp);
        },
      }));
    }
    return out;
  };
  // 손 · 날 끝 자리 (스킬 연출이 쓴다)
  const hand = () => ({ x: p.cx + p.facing * 9, y: p.body.y - 16 });
  const tip = () => {
    const w = p.weapons?.ws;
    if (!w?.visible) return hand();
    const L = w.displayWidth * (1 - w.originX) * 0.92;
    return { x: w.x + Math.cos(w.rotation) * L, y: w.y + Math.sin(w.rotation) * L };
  };
  const ang0 = o.ang ?? (dir > 0 ? 0 : Math.PI);
  switch (a.k) {
    // ── 기술 24 (품질 계획 ② 2-5): 하나씩 새로 — 주인공 자세(hero.js skPose) · 도트 연출(skillfx.js) · 피해 수치와 판정은 그대로 ──
    case "spin": {
      // S01 회전베기: 몸이 실제로 돈다(0.055초마다 돌아섬). 칼빛은 납작한 타원 고리 — 위 반은 몸 뒤, 아래 반은 몸 앞. 매 바퀴 발밑 먼지
      // S16 회오리 발차기: 떠오르며 더 빨리 돌고, 발밑에서 바람 회오리가 솟는다. 맞은 적은 띄움
      let i = 0;
      const kick = !!a.up, gap = 110, D = (a.n * gap) / 1000, f0 = p.facing;
      HERO.skPose(p, [[kick ? "jp" : "h2", 3, D + 0.08]]);
      p.skSpin = { t: D, per: kick ? 0.045 : 0.055, f0, e: 0 };
      if (kick) (p.body.vy = Math.min(p.body.vy, -240), SKF.twister(sc, () => ({ x: p.cx, y: p.body.y }), 36, D + 0.15, { el }));
      const tick = () => {
        if (p.dead) return;
        const r = a.r * size, s0 = i * 2.4 * f0;
        SKF.slash(sc, 0, 0, r * 0.95, s0, s0 + 5.4 * f0, { el, w: kick ? 5 : 7, ry: r * (kick ? 0.5 : 0.34), split: 1, d: 0.24, sweep: 0.5, follow: () => ({ x: p.cx, y: p.cy - 2 + (kick ? 8 : 0) }) });
        !kick && p.body.onGround && SKF.dust(sc, p.cx, p.body.y, 3, { size: 0.8 });
        for (const t of targetsIn(sc, p.cx, p.cy, a.r * size)) H(t, a.p, { knock: 90, stagger: 0.2, knockUp: a.up ? 220 : 0 });
        R.sound.play("swing", 1.1);
        ++i < a.n && sc.time.delayedCall(gap, tick);
      };
      tick();
      p.iframes = Math.max(p.iframes, 0.12 * a.n);
      break;
    }
    case "dash": {
      // S02 돌진찌르기: 웅크렸다 내지른 자세로 미끄러지며 잔상 · 맞은 적 뒤로 날이 꿰뚫고 나온다 · 멈출 때 흙이 밀림
      // S21 어깨 박치기: 어깨를 낮춘 자세 · 부딪히면 앞쪽으로 충격 가시 · 지운 적 투사체는 조각나 흩어진다
      const bash = !!a.clearProj;
      sc.fr.dash = { t: a.dist, dir, hits: new Set(), dmg: B * a.p, it, el, knock: a.knock ?? 180, clear: a.clearProj, ex, bash, gT: 0 };
      p.iframes = Math.max(p.iframes, a.dist + 0.1);
      p.body.vy = 0;
      p.weapons.interrupt();
      HERO.skPose(p, bash ? [["ds", 0, a.dist + 0.14]] : [["ch", 0, 0.04], ["ds", 1, a.dist], ["rl", 1, 0.16]]);
      SKF.speed(sc, p, a.dist, { el });
      p.body.onGround && SKF.dust(sc, p.cx - dir * 4, p.body.y, 5, { dir: -dir, sp: 1.4 });
      R.sound.play("dash");
      break;
    }
    case "slam": {
      // S03 내려찍기: 뛰어올라 머리 위로 들었다가, 떨어지는 동안 몸 위로 바람 줄 · 땅에 닿으면 땅 충격파 두 겹 · 양쪽으로 금 · 돌 조각과 흙먼지
      p.body.onGround && (p.body.vy = -360);
      sc.fr.slam = { t: 1.2, it, el, dmg: B * a.p, r: a.r * size, ex, delay: 0.18 };
      p.body.vy = Math.max(p.body.vy, -360);
      HERO.skPose(p, [["jp", 0, 0.12], ["up", 0, 0.1], ["dn", 0, 1]]);
      const pal = SKF.palOf(sc, el);
      SKF.add(sc, 1.2, (Q) => {
        if (!sc.fr.slam || p.body.vy < 250) return;
        for (let k = 0; k < 4; k++) Q.back.fillStyle(k % 2 ? pal[2] : pal[1], 1).fillRect(Math.round(p.cx - 8 + k * 5 + Math.random() * 2), Math.round(p.body.y - 46 - Math.random() * 10), 1, 10 + Math.round(Math.random() * 14));
      }, { live: !0 });
      R.sound.play("jump");
      break;
    }
    case "launch": {
      // S04 올려베기: 낮게 웅크렸다가 땅을 긁으며(불똥) 아래에서 위로 크게 올려 벤다 · 뜬 적에게 세로 칼줄
      const x0 = p.cx, x1 = p.cx + dir * a.w * size;
      HERO.skPose(p, [["ch", 1, 0.05], ["up", 0, 0.24], ["h1", 5, 0.1]]);
      const A0 = 1.35, A1 = -1.75;
      SKF.slash(sc, p.cx + dir * 4, p.cy - 4, 32 * size, dir > 0 ? A0 : Math.PI - A0, dir > 0 ? A1 : Math.PI - A1, { el, w: 9, d: 0.3 });
      p.body.onGround && HF.spawnBits(sc, p.cx + dir * 16, p.body.y - 1, dir > 0 ? -0.5 : Math.PI + 0.5, 0.35, HF.MB.armor.sparks, 7, { spark: 1 });
      for (const t of targetsRect(sc, x0, x1, p.body.y - 50, p.body.y + 6)) {
        H(t, a.p, { knockUp: 340, knock: 40, stagger: 0.6 });
        SKF.cut(sc, t.body.x, t.body.y + 4, t.body.x + dir * 4, t.body.y - t.body.h - 18, { el, w: 3, d: 0.26 });
      }
      R.sound.play("swingHeavy");
      fx.shake(2);
      break;
    }
    case "wave": {
      // S05 반월참: 위에서 아래로 크게 그은 칼빛이 초승달 검기로 떨어져 날아간다 · 지나간 땅에 긁힌 자국 · 뒤로 옅은 초승달 둘
      HERO.skPose(p, [["h2", 1, 0.05], ["h2", 3, 0.14], ["h2", 5, 0.12]]);
      SKF.slash(sc, p.cx + dir * 4, p.cy - 4, 26, dir > 0 ? -1.6 : Math.PI + 1.6, dir > 0 ? 1.3 : Math.PI - 1.3, { el, w: 8, d: 0.24 });
      const qs = shoot(SKF.moonTex(sc, el), 430, ang0, a.p, { pierce: 99, scale: 1.05, life: 1.1, trail: 0, noTint: 1 });
      for (const q of qs) SKF.moonTrail(sc, q, el, (x, y) => groundY(sc, x, y));
      R.sound.play("swingHeavy");
      break;
    }
    case "rapid": {
      // S06 연속찌르기: 내지름 · 당김 두 장을 번갈아 · 높이가 다른 날 가시가 튀어나왔다 들어감 (고슴도치)
      // S17 잔상 연격: 내 잔상이 앞뒤에서 번갈아 나타나 같이 찌른다
      let i = 0;
      const dt = (a.dur * 1000) / a.n;
      const seq = [];
      for (let k = 0; k < a.n; k++) a.ghost ? seq.push([`h${k % 3}`, 2, dt / 2000], [`h${k % 3}`, 3, dt / 2000]) : seq.push(["ds", 1, dt * 0.00055], ["ds", 0, dt * 0.00045]);
      HERO.skPose(p, seq);
      const tick = () => {
        if (p.dead) return;
        const x1 = p.cx + p.facing * a.w * size, ty = p.cy - 6 + rnd(-8, 8), an = (p.facing > 0 ? 0 : Math.PI) + rnd(-0.1, 0.1);
        SKF.thrust(sc, p.cx + p.facing * 8, ty, an, a.w * size * rnd(0.75, 1), { el, w: 4, d: 0.13 });
        if (a.ghost) {
          const off = [-12, 10, 22][i % 3] * p.facing;
          SKF.ghost(sc, p, p.body.x + off, p.body.y, { el, d: 0.24, slide: p.facing * 8, a: 0.6 });
          SKF.thrust(sc, p.cx + off + p.facing * 8, ty + rnd(-6, 6), an, a.w * size * 0.8, { el, w: 3, d: 0.12 });
        }
        for (const t of targetsRect(sc, p.cx, x1, p.body.y - 34, p.body.y + 4)) H(t, a.p, { knock: 30, stagger: 0.12 });
        i % 2 === 0 && R.sound.play("swing", 1.3);
        ++i < a.n && sc.time.delayedCall(dt, tick);
      };
      tick();
      break;
    }
    case "tele": {
      // S07 그림자 걸음: 선 자리에 검은 잔상이 조각나 흩어지고, 땅을 따라 그림자 줄이 이어진 뒤 적 뒤에서 나타나 벤다
      const ts = nearest(sc, p.cx, p.cy, 240, 6);
      !ts.length && sc.dummy && dist2(sc.dummy.body.x, sc.dummy.body.y - 14, p.cx, p.cy) < 240 && ts.push(sc.dummy);
      const t = seen(sc, p, ts);
      const shade = el ? SKF.palOf(sc, el) : SKF.SHADE;
      const ox = p.body.x, oy = p.body.y;
      SKF.ghost(sc, p, ox, oy, { tint: shade[3], a: 0.85, d: 0.4, shards: 10, pal: shade });
      if (t) {
        const at = landBy(sc, p, t), s = at?.s ?? (t.body.x > p.cx ? -1 : 1);
        p.weapons.interrupt();
        at ? placeAt(p, at, -s) : (p.facing = -s);
        SKF.cut(sc, ox, oy - 1, p.body.x, p.body.y - 1, { pal: shade, w: 2, d: 0.32, back: 1, reveal: 0.2 });
        HERO.skPose(p, [["h2", 3, 0.16], ["h2", 5, 0.14]]);
        H(t, a.p, { stagger: 0.6, knock: 160, dir: -s });
        const [tx, ty] = tc(t);
        SKF.slash(sc, tx, ty, 24, s > 0 ? Math.PI + 2.3 : -2.3, s > 0 ? Math.PI - 0.9 : 0.9, { pal: shade, w: 7, d: 0.26 });
        SKF.ghost(sc, p, p.body.x + s * 8, p.body.y, { tint: shade[2], a: 0.5, d: 0.2, slide: -s * 8 });
      } else {
        // 가까이 적이 없으면 보는 쪽으로 그림자처럼 건너뛴다
        const at = landAhead(sc, p, dir, 96);
        if (at) {
          placeAt(p, at, dir);
          SKF.cut(sc, ox, oy - 1, p.body.x, p.body.y - 1, { pal: shade, w: 2, d: 0.32, back: 1, reveal: 0.2 });
          SKF.ghost(sc, p, p.body.x - dir * 8, p.body.y, { tint: shade[2], a: 0.5, d: 0.2, slide: dir * 8 });
        }
      }
      p.iframes = Math.max(p.iframes, 0.3);
      R.sound.play("dash");
      break;
    }
    case "iaido": {
      // S08 발도: 칼자루에 빛이 모이고 바람 줄이 빨려드는 동안 웅크려 버팀 → 화면이 한순간 어두워지며 한 줄이 그어지고 둘로 갈라짐
      //   맞은 적은 칼을 다 뽑고 0.09초 뒤에 베인다 (늦게 오는 베임)
      p.iframes = Math.max(p.iframes, 0.5);
      p.weapons.interrupt();
      p.body.vx = 0;
      const w0 = M.instant ? 0.03 : 0.38;
      HERO.skPose(p, [["ch", 0, w0 * 0.25], ["ch", 1, w0 * 0.75], ["rl", 0, 0.06], ["rl", 1, 0.42]]);
      if (!M.instant) {
        SKF.gather(sc, hand, w0, { el });
        SKF.converge(sc, () => ({ x: p.cx, y: p.cy - 4 }), { el, d: w0, n: 12, r: 1.3 });
      }
      sc.time.delayedCall(w0 * 1000, () => {
        if (p.dead) return;
        const x1 = p.cx + p.facing * a.w * size;
        const x2 = S?.pat === "radial" ? p.cx - p.facing * a.w * size : p.cx;
        SKF.cut(sc, p.cx, p.cy - 4, x1, p.cy - 4, { el, w: 4, d: 0.5, split: 3, reveal: 0.06 });
        x2 !== p.cx && SKF.cut(sc, p.cx, p.cy - 4, x2, p.cy - 4, { el, w: 4, d: 0.5, split: 3, reveal: 0.06 });
        const ts = targetsRect(sc, Math.min(x1, x2), Math.max(x1, x2), p.body.y - 40, p.body.y + 6);
        const ox = p.body.x;
        p.body.x = Math.max(ox, Math.min(ox + p.facing * a.w * 0.6, ox)) + p.facing * 4;
        p.body.onGround && SKF.dust(sc, p.cx, p.body.y, 6, { dir: -p.facing, sp: 1.6 });
        SKF.dim(sc, 0.4, 140);
        fx.shake(4);
        R.sound.play("crit");
        sc.time.delayedCall(90, () => {
          for (const t of ts) {
            if (t.dead) continue;
            const [tx, ty] = tc(t);
            SKF.cut(sc, tx - 8, ty - 8, tx + 8, ty + 6, { el, w: 2.5, d: 0.28 });
            H(t, a.p, { stagger: 0.9, knock: 260, heavy: !0 });
          }
          fx.stop(0.12);
        });
      });
      break;
    }
    case "parry":
      // S09 받아치기: 무기를 세워 버팀 — 앞에 얇은 쇠빛 막이 떨림 · 끝나면 크게 되받아 벰 (skillTick)
      HERO.skPose(p, [["ch", 2, 0.45]]);
      SKF.guard(sc, p, 0.45, { el });
      parryWindow(sc, it, 0.45, a.p * B, el);
      break;
    case "leap": {
      // S10 도약베기: 흙을 차고 앞으로 높이 뛰어 → 정점에서 머리 위로 → 대각선 아래로 크게 · 칼빛 끝이 땅에 닿으면 땅이 갈라진다
      const x0 = p.cx;
      p.body.vy = -420;
      p.body.vx = dir * 320;
      p.body.onGround && SKF.dust(sc, p.cx, p.body.y, 6, { dir: -dir, sp: 1.2 });
      HERO.skPose(p, [["jp", 0, 0.16], ["up", 0, 0.08], ["h2", 3, 0.16], ["h2", 5, 0.22]]);
      sc.time.delayedCall(240, () => {
        if (p.dead) return;
        const f = p.facing;
        SKF.slash(sc, p.cx + f * 4, p.cy, 40 * size, f > 0 ? -1.7 : Math.PI + 1.7, f > 0 ? 1.15 : Math.PI - 1.15, { el, w: 10, d: 0.3 });
        const gx = p.cx + f * 34, gy = groundY(sc, gx, p.body.y);
        gy - p.body.y < 70 && sc.time.delayedCall(60, () => (SKF.crack(sc, gx, gy, 20, f, { el, d: 1.1 }), SKF.dust(sc, gx, gy, 4)));
        // 뛴 자리부터 칼끝까지 · 땅까지 벤다 (공중 둘레만 재면 땅에 선 적이 하나도 안 맞는다, 12/19)
        for (const t of targetsRect(sc, x0, p.cx + f * (20 + 44 * size), p.cy - 36 * size, Math.min(gy, p.body.y + 80) + 4)) H(t, a.p, { knock: 200, stagger: 0.5 });
        R.sound.play("swingHeavy");
      });
      break;
    }
    case "hook": {
      // S11 갈고리 사슬: 쇠사슬이 고리째 날아가 걸리는 순간 끌어옴(작은 적) / 내가 끌려감(큰 적) → 사슬이 감겨 돌아온다
      const t = nearest(sc, p.cx, p.cy, 280)[0];
      HERO.skPose(p, [["h0", 3, 0.12], ["h0", 5, 0.2]]);
      if (t) {
        let at = tc(t);
        SKF.chain(sc, hand, () => (t.dead ? { x: at[0], y: at[1] } : ((at = tc(t)), { x: at[0], y: at[1] })), {
          out: 0.1,
          onHook: () => {
            if (p.dead || t.dead) return;
            if (t.kind === "boss") ((p.body.x = t.body.x - Math.sign(t.body.x - p.cx) * (t.body.w / 2 + 12)), (p.body.vy = -120), SKF.ghost(sc, p, p.body.x, p.body.y, { el, d: 0.2 }));
            else t.body.x = p.cx + dir * 22;
            H(t, a.p, { stagger: 0.8, knock: 30 });
            R.sound.play("hit");
          },
        });
      }
      R.sound.play("swing");
      break;
    }
    case "shout": {
      // S12 전투 함성: 무기를 치켜들고 — 앞뒤로 퍼지는 소리 물결 세 겹 · 발밑 흙먼지 · 버프 동안 발밑에서 기운이 혀처럼 솟음
      p.buff("atk", a.dur, a.atk * (it?.power ?? 1) * IT.gradeMult(it), "berserk", "전투 함성");
      for (const t of targetsIn(sc, p.cx, p.cy, 100)) t.statuses.apply({ type: "stun", chance: 1, dur: 1 }, 0);
      HERO.skPose(p, [["up", 0, 0.55]]);
      SKF.roar(sc, p.cx + p.facing * 4, p.cy - 8, 100, { el });
      p.body.onGround && SKF.dust(sc, p.cx, p.body.y, 8, { sp: 1.5 });
      SKF.aura(sc, p, a.dur, "roar", { el });
      fx.shake(3);
      R.sound.play("buff");
      break;
    }
    case "focus":
      // S13 집중: 웅크려 숨을 고르면 바람 줄이 몸으로 모이고 눈에 빛 · 확정 치명이 남은 동안 날 끝이 0.7초마다 반짝
      sc.fr.focus = a.n;
      p.buff("critNext", 30, 1, "crit", "집중");
      HERO.skPose(p, [["ch", 0, 0.15], ["ch", 1, 0.35]]);
      SKF.converge(sc, () => ({ x: p.cx, y: p.cy - 6 }), { d: 0.45, n: 12 });
      sc.time.delayedCall(380, () => p.dead || SKF.glint(sc, () => ({ x: p.cx + p.facing * 3, y: p.body.y - 39 }), { s: 6, d: 0.3 }));
      SKF.add(sc, 30, (Q, u, t2) => {
        if (!(sc.fr?.focus > 0) || p.dead) return;
        const k = (t2 % 0.7) / 0.7;
        if (k < 0.3) { const c = tip(), L = Math.round(4 * Math.sin((k / 0.3) * Math.PI)), pal = SKF.palOf(sc, el); L > 0 && Q.front.fillStyle(pal[1], 1).fillRect(Math.round(c.x) - L, Math.round(c.y), L * 2 + 1, 1).fillRect(Math.round(c.x), Math.round(c.y) - L, 1, L * 2 + 1); }
      }, { live: !0 });
      R.sound.play("buff");
      break;
    case "crack": {
      // S14 지면 강타: 치켜들었다 땅을 내려침 → 금이 앞으로 달려가고, 그 위로 바위(얼음) 가시가 차례로 솟았다 부서진다
      let i = 0;
      const seen = new Set();
      HERO.skPose(p, [["up", 0, 0.1], ["dn", 0, 0.42]]);
      SKF.crack(sc, p.cx + dir * 6, groundY(sc, p.cx, p.body.y - 16), 20 + a.n * 22, dir, { el, reveal: (a.n * 55) / 1000 + 0.05, d: 1.6 });
      const step = () => {
        if (p.dead) return;
        const x = p.cx + dir * (20 + i * 22);
        const y = groundY(sc, x, p.body.y - 16);
        SKF.spike(sc, x, y, rnd(16, 24) * size, { ice: el === "ice", el });
        SKF.dust(sc, x, y, 2, { size: 0.8 });
        i === 0 && SKF.elBurst(sc, el, x, y - 8, 1);
        for (const t of targetsRect(sc, x - 14, x + 14, y - 44, y + 4, seen)) (seen.add(t), H(t, a.p, { knockUp: 240, knock: 60, frStun: a.stun ?? 0 }));
        ++i < a.n && sc.time.delayedCall(55, step);
      };
      step();
      fx.shake(3);
      R.sound.play("thud");
      break;
    }
    case "fan": {
      // S15 단검 투척: 손목을 튕겨 던짐 · 손에서 반짝 · 빗나간 단검은 벽·땅에 꽂혀 잠시 남음
      // S19 부채꼴 사격: 놓는 순간 총구 쪽으로 짧은 불꽃 가시 다섯 · 반동으로 반걸음 밀림
      const n = a.n, arrows = a.spr === "p_arrow";
      HERO.skPose(p, arrows ? [["rl", 0, 0.1], ["rl", 1, 0.18]] : [["h0", 1, 0.05], ["h0", 3, 0.12], ["h0", 5, 0.1]]);
      SKF.glint(sc, hand(), { s: 4, d: 0.16 });
      for (let i = 0; i < n; i++) {
        const go = () => {
          const ang = ang0 + (n > 1 && !a.seq ? (i - (n - 1) / 2) * a.spread : 0);
          const h0 = hand();
          arrows && SKF.thrust(sc, h0.x, h0.y, ang, 14, { w: 2, d: 0.1, el });
          shoot(SKF.shotTex(sc, arrows ? "arrow" : "dagger", el), a.speed, ang, a.p, { life: 1, scale: 1, trail: 0, noTint: 1, onDone: arrows ? void 0 : (pp) => pp.hitSet?.size || pp.life <= 0.02 || SKF.stuck(sc, pp.x, pp.y, Math.atan2(pp.vy, pp.vx), el) });
        };
        a.seq ? sc.time.delayedCall(i * a.seq * 1000, () => p.dead || go()) : go();
      }
      arrows && p.body.onGround && ((p.body.vx -= dir * 70), SKF.dust(sc, p.cx, p.body.y, 3, { dir: -dir }));
      R.sound.play("shoot");
      break;
    }
    case "beam": {
      // S18 관통 사격: 버텨 서서 날 끝(활 끝)에 빛 알갱이가 빨려 들고 → 너덜한 가장자리의 굵은 빛줄기 · 반동으로 뒤로 밀리며 흙이 밀림
      p.body.vx = 0;
      HERO.skPose(p, [["ch", 0, 0.15], ["ch", 2, Math.max(0.05, a.aim - 0.13)], ["rl", 0, 0.1], ["rl", 1, 0.3]]);
      SKF.gather(sc, tip, a.aim, { el });
      R.sound.play("charge");
      sc.time.delayedCall(a.aim * 1000, () => {
        if (p.dead) return;
        const c = tip(), y = p.cy - 4,
          x1 = p.cx + p.facing * 640;
        SKF.beam(sc, c.x, y, x1, { el, h: 12, d: 0.42 });
        for (const t of targetsRect(sc, p.cx, x1, y - 18, y + 24)) H(t, a.p, { knock: 220, stagger: 0.6, heavy: !0 });
        p.body.vx = -p.facing * 140;
        p.body.onGround && SKF.dust(sc, p.cx, p.body.y, 5, { dir: -p.facing, sp: 1.3 });
        fx.shake(4);
        R.sound.play("lightning");
      });
      break;
    }
    case "trap": {
      // S20 덫 설치: 웅크려 쇠 덫을 놓음 — 펼친 이빨 두 줄 · 밟으면 턱이 서며 맞물림 (drawTrap)
      sc.fr.zones = sc.fr.zones.filter((z) => z.kind !== "trap" || (sc.fr.zones.filter((q) => q.kind === "trap").length <= 2 ? !0 : (z.g.destroy(), !1)));
      HERO.skPose(p, [["ch", 1, 0.3]]);
      const gx = p.cx + dir * 6, gy = groundY(sc, gx, p.body.y - 4);
      addZone(sc, { kind: "trap", x: gx, y: gy, r: 18, t: a.dur, it, el, dmg: B * a.p, tick: 0.1 });
      SKF.dust(sc, gx, gy, 3, { size: 0.7 });
      R.sound.play("click");
      break;
    }
    case "execute": {
      // S22 처형: 높이 치켜든 채 0.2초 멈췄다가 내려침 — 체력 25% 아래인 적에게는 위에서 떨어지는 단두 칼줄과 어두운 번쩍임
      const x1 = p.cx + dir * a.w;
      HERO.skPose(p, [["up", 0, 0.2], ["dn", 0, 0.36]]);
      SKF.glint(sc, tip, { s: 5, d: 0.2 });
      sc.time.delayedCall(200, () => {
        if (p.dead) return;
        SKF.slash(sc, p.cx + dir * 2, p.cy - 6, 40, dir > 0 ? -1.9 : Math.PI + 1.9, dir > 0 ? 1.3 : Math.PI - 1.3, { el, w: 10, d: 0.32 });
        let low = !1;
        for (const t of targetsRect(sc, p.cx, x1, p.body.y - 40, p.body.y + 6)) {
          const lo = t.hp / t.maxHp < 0.25;
          lo && ((low = !0), SKF.cut(sc, t.body.x, t.body.y - t.body.h - 34, t.body.x, t.body.y + 2, { el, w: 7, d: 0.4, reveal: 0.05 }));
          H(t, a.p * (lo ? 3 : 1), { stagger: 0.7, heavy: !0 });
          t.dead && sc.player.skills && resetSlotOf(sc, it);
        }
        low && SKF.dim(sc, 0.35, 150, 0x1a0608);
        fx.shake(low ? 5 : 3);
        R.sound.play("crit");
      });
      break;
    }
    case "frenzy": {
      // S23 질풍난무: 적 사이를 오갈 때마다 선 자리에 잔상이 남고, 맞은 적에게 X자 칼줄이 엇갈려 남는다
      p.iframes = Math.max(p.iframes, a.dur + 0.2);
      let i = 0;
      const gap = (a.dur * 1000) / a.n;
      const tick = () => {
        if (p.dead) return;
        const t = pick(nearest(sc, p.cx, p.cy, 320, 6));
        if (t) {
          const s = Math.random() < 0.5 ? -1 : 1;
          SKF.ghost(sc, p, p.body.x, p.body.y, { el, d: 0.3, a: 0.55 });
          p.body.x = t.body.x + s * 14;
          p.facing = -s;
          HERO.skPose(p, [[`h${i % 3}`, 3, gap * 0.0006], [`h${i % 3}`, 5, gap * 0.0004]]);
          const [tx, ty] = tc(t), q = rnd(0.5, 0.9);
          SKF.cut(sc, tx - 11, ty - 11 * q, tx + 11, ty + 11 * q, { el, w: 3, d: 0.4 });
          SKF.cut(sc, tx + 11, ty - 11 * q, tx - 11, ty + 11 * q, { el, w: 3, d: 0.4 });
          H(t, a.p, { knock: 40, stagger: 0.2 });
        }
        R.sound.play("swing", 1.3);
        ++i < a.n && sc.time.delayedCall(gap, tick);
      };
      tick();
      break;
    }
    case "boomer": {
      // S24 무기 투척: 손에 든 그 무기가 손을 떠나 돌며 날아갔다 돌아온다 (그동안 손은 빈손) · 받으면 날이 반짝
      const ws = p.weapons?.ws, spr = ws?.texture?.key && ws.texture.key !== "__MISSING" ? ws.texture.key : a.spr;
      HERO.skPose(p, [["h0", 3, 0.14], ["h0", 5, 0.12]]);
      p.wThrown = !0;
      const done = () => {
        if (!p.wThrown) return;
        p.wThrown = !1;
        p.dead || (HERO.skPose(p, [["rl", 1, 0.14]]), SKF.glint(sc, tip, { s: 5, d: 0.2 }));
      };
      sc.time.delayedCall(1600, done);
      const go = (ang, back) =>
        sc.projectiles.spawn({ ...projOpts(spr, 460, { life: 0.5, pierce: 99 }), spin: !0, trail: 0 }, back ? back.x : p.cx, back ? back.y : p.cy - 4, ang, "player", { hit: P(a.p, ex) }, {
          scale: spr === a.spr ? 1.6 * size : size,
          tint: el ? col : void 0,
          onDone: back ? done : (pp) => go(Math.atan2(p.cy - pp.y, p.cx - pp.x), { x: pp.x, y: pp.y }),
        });
      go(ang0);
      R.sound.play("swing");
      break;
    }
    case "gear":
      // B08 멈추지 않는 톱니: 몸 뒤에서 놋쇠 톱니 둘이 맞물려 돈다
      sc.fr.gearT = a.dur;
      HERO.skPose(p, [["up", 0, 0.3]]);
      SKF.aura(sc, p, a.dur, "gear");
      R.sound.play("buff");
      break;
    // ── 마법 ──
    case "proj": {
      const stk = a.stacks ?? 0;
      shoot(a.spr, a.speed, ang0, a.p, {
        pierce: a.pierce ?? 0,
        homing: a.homing ?? (cm.homing ? 2.2 : 0),
        aoe: a.aoe ? a.aoe * size : 0,
        life: a.speed > 600 ? 0.8 : 1.5,
        scale: 1.4,
      });
      stk && (ex.frStacks = stk);
      R.sound.play("magic");
      break;
    }
    case "orbit": {
      const orbs = [];
      for (let i = 0; i < a.n; i++) orbs.push(sc.add.sprite(p.cx, p.cy, "p_orb").play("p_orb_anim").setTint(col).setDepth(26).setBlendMode(R.Phaser.BlendModes.ADD).setScale(1.1 * size));
      sc.fr.ents.push({ kind: "orbit", orbs, t: a.dur, ang: 0, it, el, dmg: B * a.p, cd: new Map(), r: 40 * size });
      R.sound.play("buff");
      break;
    }
    case "stream": {
      let i = 0;
      const tick = () => {
        if (p.dead) return;
        const x1 = p.cx + p.facing * a.w * size;
        for (let k = 0; k < 3; k++) {
          const s = sc.add.sprite(p.cx + p.facing * 10, p.cy - 2, "flame").setDepth(27).setBlendMode(R.Phaser.BlendModes.ADD).setTint(col).play("flame_anim");
          sc.tweens.add({ targets: s, x: p.cx + p.facing * rnd(a.w * 0.5, a.w) * size, y: p.cy - 2 + rnd(-16, 12), scale: rnd(1.2, 2), alpha: 0, duration: 380, onComplete: () => s.destroy() });
          trackGfx(sc, s);
        }
        for (const t of targetsRect(sc, p.cx, x1, p.body.y - 34, p.body.y + 8)) H(t, a.p, { knock: 20, stagger: 0.05, noCrit: !0 });
        ++i < a.n && sc.time.delayedCall((a.dur * 1000) / a.n, tick);
      };
      tick();
      R.sound.play("magic");
      break;
    }
    case "meteor": {
      const t = nearest(sc, p.cx + dir * 120, p.cy, 360)[0];
      const tx = t ? t.body.x : p.cx + dir * 150;
      const ty = groundY(sc, tx, (t ? t.body.y : p.body.y) - 10);
      const warn = sc.add.ellipse(tx, ty, a.r * 2 * size, 10, col, 0.35).setDepth(9);
      trackGfx(sc, warn);
      sc.tweens.add({ targets: warn, alpha: 0.7, duration: 150, yoyo: !0, repeat: 3 });
      const m = sc.add.sprite(tx - 120, ty - 320, "p_orb").play("p_orb_anim").setTint(col).setScale(3.2 * size).setDepth(30).setBlendMode(R.Phaser.BlendModes.ADD);
      trackGfx(sc, m);
      sc.tweens.add({
        targets: m,
        x: tx,
        y: ty,
        duration: 650,
        ease: "Quad.easeIn",
        onUpdate: () => sc.fx.burst("glow", m.x, m.y, 2, col),
        onComplete: () => {
          m.destroy();
          warn.destroy();
          boom(sc, tx, ty - 10, a.r * size, B * a.p, el, it, 2.6);
          sc.fx.burst("chunk", tx, ty, 16, 0x806050);
          SKF.dim(sc, 0.25, 120); // ② 2-6: 흰 섬광 대신 한순간 어둡게
        },
      });
      R.sound.play("magic");
      break;
    }
    case "nova": {
      if (a.cost) {
        const c = Math.round(p.maxHp * a.cost);
        p.hp = Math.max(1, p.hp - c);
        fx.number(p.cx, p.body.y - 30, `-${c}`, "#ff5a4a");
      }
      for (const t of targetsIn(sc, p.cx, p.cy, a.r * size)) H(t, a.p, { knock: 220, stagger: 0.5, frStacks: a.stacks ?? 0 });
      ringFx(sc, p.cx, p.cy, a.r * size, col, 420);
      burstEl(sc, p.cx, p.cy, el, a.big ? 40 : 20);
      fx.shake(a.big ? 6 : 2);
      a.big && SKF.dim(sc, 0.3, 160);
      R.sound.play(a.big ? "explosion" : el === "ice" ? "ice" : "magic");
      break;
    }
    case "wall": {
      const x = p.cx + dir * 34;
      const y = groundY(sc, x, p.body.y - 4);
      addZone(sc, { kind: "wall", x, y, r: 16, t: a.dur, it, el, dmg: B * a.p, tick: 0.5, h: 54 });
      SKF.spike(sc, x - 6, y, 22, { ice: !0 }), SKF.spike(sc, x + 7, y, 15, { ice: !0 });
      R.sound.play("ice");
      break;
    }
    case "slowOrb": {
      const s = sc.add.sprite(p.cx + dir * 12, p.cy - 4, "p_orb").play("p_orb_anim").setTint(col).setScale(1.8 * size).setDepth(26).setBlendMode(R.Phaser.BlendModes.ADD);
      sc.fr.ents.push({ kind: "mover", s, vx: dir * 110, vy: 0, t: a.dur, it, el, dmg: B * a.p, tick: 0, every: a.dur / a.n, r: 46 * size, pull: 0 });
      R.sound.play("magic");
      break;
    }
    case "sky": {
      const ts = nearest(sc, p.cx, p.cy, 380, a.n);
      if (!ts.length) ts.push(null);
      ts.forEach((t, i) =>
        sc.time.delayedCall(i * 110, () => {
          const [x, y] = t ? tc(t) : [p.cx + dir * (80 + i * 40), p.cy];
          sc.effects.bolt([{ x: x + rnd(-20, 20), y: y - 240 }, { x, y }]);
          skyPillar(sc, x, t ? t.body.y : groundY(sc, x, y), el ? col : 0xfff070, 6, 260);
          for (const u of targetsIn(sc, x, y, 26 * size)) H(u, a.p, { stagger: 0.5, knock: 80 });
          elBurst(sc, el ?? "lightning", 1, x, y);
          R.sound.play("lightning");
        }),
      );
      fx.shake(2);
      break;
    }
    case "chain": {
      const pts = [{ x: p.cx, y: p.cy }];
      const seen = new Set();
      let cx = p.cx, cy = p.cy, r = 200;
      for (let i = 0; i < a.n; i++) {
        const t = nearest(sc, cx, cy, r, 1, seen)[0];
        if (!t) break;
        seen.add(t);
        [cx, cy] = tc(t);
        pts.push({ x: cx, y: cy });
        H(t, a.p, { knock: 60, stagger: 0.3 });
        r = 140;
      }
      pts.length === 1 && pts.push({ x: p.cx + dir * 70, y: p.cy - 8 });
      sc.effects.bolt(pts);
      R.sound.play("lightning");
      break;
    }
    case "field": {
      let x, y;
      if (a.ground) ((x = p.cx + dir * 50), (y = groundY(sc, x, p.body.y - 4)));
      else {
        const t = nearest(sc, p.cx + dir * 100, p.cy, 260)[0];
        [x, y] = t ? tc(t) : [p.cx + dir * 90, p.cy - (a.float ? 30 : 0)];
      }
      addZone(sc, { kind: a.ground ? "pool" : "cloud", x, y, r: a.r * size, t: a.dur, it, el, dmg: B * a.p, tick: a.dur / a.n, slow: a.slow, float: a.float });
      R.sound.play("magic");
      break;
    }
    case "tornado": {
      const s = sc.add.sprite(p.cx + dir * 20, p.body.y - 18, "fx_spin").setScale(1.6 * size, 2.2 * size).setTint(col).setDepth(26).setBlendMode(R.Phaser.BlendModes.ADD);
      sc.fr.ents.push({ kind: "mover", s, vx: dir * 120, vy: 0, t: a.dur, it, el, dmg: B * a.p, tick: 0, every: a.dur / a.n, r: 40 * size, pull: 160, spin: 1, ground: 1 });
      R.sound.play("magic");
      break;
    }
    case "gust": {
      const x1 = p.cx + dir * a.w * size;
      for (const t of targetsRect(sc, p.cx, x1, p.body.y - 50, p.body.y + 8)) H(t, a.p, { knock: 560, knockUp: 120, stagger: 0.5 });
      clearEnemyProj(sc, p.cx, x1, p.body.y - 60, p.body.y + 10);
      for (let k = 0; k < 10; k++) sc.fx.burst("dust", p.cx + dir * rnd(10, a.w), p.cy + rnd(-20, 10), 1, col);
      fx.anim("fx_spin", p.cx + dir * 40, p.cy, { scale: 1.4, tint: col, blend: !0 });
      R.sound.play("dash");
      break;
    }
    case "updraft":
      p.body.vy = -560;
      for (const t of targetsIn(sc, p.cx, p.body.y, a.r * size)) H(t, a.p, { knockUp: 380, knock: 20 });
      fx.anim("fx_spin", p.cx, p.body.y - 10, { scale: 1.6, tint: col, blend: !0 });
      fx.burst("dust", p.cx, p.body.y, 12, col);
      R.sound.play("jump");
      break;
    case "boulder":
      sc.projectiles.spawn(projOpts(a.spr, 300, { gravity: 600, life: 2.4, aoe: 36 * size, pierce: 2 }), p.cx, p.cy - 8, ang0 - dir * 0.45, "player", { hit: P(a.p, ex) }, { scale: 1.4 * size, tint: el && el !== "earth" ? col : void 0 });
      R.sound.play("swingHeavy");
      break;
    case "quake": {
      for (const t of targetsRect(sc, p.cx - 330, p.cx + 330, p.body.y - 140, p.body.y + 120)) t.def?.flying || H(t, a.p, { knockUp: 200, stagger: 0.6, frStacks: a.stacks });
      for (let k = 0; k < 10; k++) sc.fx.burst("chunk", p.cx + rnd(-300, 300), p.body.y, 3, 0x9a8060);
      fx.shake(8, 400);
      SKF.shock(sc, p.cx, p.body.y, 80, { d: 0.45 });
      R.sound.play("explosion");
      break;
    }
    case "grab": {
      const t = nearest(sc, p.cx, p.cy, 280)[0];
      if (t) {
        fx.anim("vine", t.body.x, t.body.y - 12, { scale: 1.4, tint: col, depth: 24 });
        t.statuses.apply({ type: "stun", chance: 1, dur: a.dur }, 0);
        H(t, a.p, { knock: 0 });
      }
      R.sound.play("thud");
      break;
    }
    case "debuff": {
      const t = nearest(sc, p.cx, p.cy, 300)[0];
      if (t) {
        a.armor && t.statuses.apply({ type: "armorBreak", chance: 1, dur: 6, power: a.armor }, 1);
        a.curse && t.statuses.apply({ type: "curse", chance: 1, dur: a.dur, power: a.curse }, 1);
        a.armor && t.statuses.apply({ type: "poison", chance: 1, dur: 6, power: 0.3 }, B);
        a.p && H(t, a.p);
        const [x, y] = tc(t);
        ringFx(sc, x, y, 30, col);
        elTxtOn() && sc.fx.text(x, t.body.y - t.body.h - 10, a.curse ? "저주" : "부패", elCss(el));
      }
      R.sound.play("magic");
      break;
    }
    case "healLight":
      p.heal(p.maxHp * a.p);
      p.statuses.clear("poison");
      p.statuses.clear("burn");
      for (const t of targetsIn(sc, p.cx, p.cy, 130)) applyEl(sc, t, "light", B, 1);
      skyPillar(sc, p.cx, p.body.y, 0xfff4b0, 18, 500);
      fx.burst("rise", p.cx, p.cy, 24, 0xfff4b0);
      R.sound.play("heal");
      break;
    case "flash":
      SKF.dim(sc, 0.4, 260); // 빛은 화면을 하얗게 하지 않는다 — 어둡게 하고 빛살만 남김
      for (const t of targetsRect(sc, sc.cameras.main.scrollX, sc.cameras.main.scrollX + R.GAME_W, -9999, 9999)) (t.statuses.apply({ type: "stun", chance: 1, dur: a.stun }, 0), H(t, a.p, { knock: 0 }));
      R.sound.play("levelup");
      break;
    case "pillars": {
      const ts = nearest(sc, p.cx, p.cy, 360, a.n);
      for (let i = 0; i < a.n; i++) {
        const t = ts[i];
        const x = t ? t.body.x : p.cx + dir * (50 + i * 40);
        const y = groundY(sc, x, (t ? t.body.y : p.body.y) - 8);
        const warn = sc.add.ellipse(x, y, 34, 8, col, 0.5).setDepth(9);
        trackGfx(sc, warn);
        sc.time.delayedCall(320 + i * 120, () => {
          warn.destroy();
          skyPillar(sc, x, y, el ? col : 0xfff4b0, 12, 420);
          for (const u of targetsRect(sc, x - 18 * size, x + 18 * size, y - 220, y + 4)) H(u, a.p, { stagger: 0.5, knock: 60 });
          sc.fx.burst("rise", x, y, 10, col);
          sc.fx.shake(2);
          R.sound.play("lightning", 0.8);
        });
      }
      break;
    }
    case "drain": {
      const t = nearest(sc, p.cx, p.cy, 240)[0];
      if (t) {
        const [x, y] = tc(t);
        const d = H(t, a.p, { stagger: 0.4 });
        p.heal(d * a.heal);
        for (let k = 0; k < 8; k++) {
          const s = sc.add.image(x + rnd(-8, 8), y + rnd(-8, 8), "px1").setTint(col).setScale(2).setDepth(27).setBlendMode(R.Phaser.BlendModes.ADD);
          sc.tweens.add({ targets: s, x: p.cx, y: p.cy, duration: 300 + k * 40, ease: "Quad.easeIn", onComplete: () => s.destroy() });
          trackGfx(sc, s);
        }
        flashLine(sc, p.cx, p.cy, x, y, col, 3, 300);
      }
      R.sound.play("magic");
      break;
    }
    case "vortex": {
      const t = nearest(sc, p.cx + dir * 110, p.cy, 260)[0];
      const [x, y] = t ? tc(t) : [p.cx + dir * 110, p.cy - 10];
      addZone(sc, { kind: "vortex", x, y, r: a.r * size, t: a.dur, it, el, dmg: B * a.p, tick: a.dur / a.n, pull: 220 });
      R.sound.play("magic");
      break;
    }
  }
  ex.frStacks = ex.frStacks ?? a.stacks;
}

function resetSlotOf(sc, it) {
  const sk = sc.player.skills;
  for (let i = 0; i < 3; i++) if (sc.fr.slotItems[sk.slots[i]] === it) sk.cds[i] = 0;
  sc.fx.text(sc.player.cx, sc.player.body.y - 40, "재사용!", "#ff6080");
}

function parryWindow(sc, it, dur, dmg, el) {
  const p = sc.player;
  p.iframes = Math.max(p.iframes, dur);
  p.buff("dmgReduce", dur, 0.9, "shield", "받아치기");
  sc.fx.burst("spark", p.cx + p.facing * 8, p.cy, 8, 0xd0e0ff);
  sc.fr.parry = { t: dur, it, dmg: dmg ?? base(sc, it) * 1.2, el: el ?? it?.el, hpAt: p.hp };
  R.sound.play("block");
}

export function boom(sc, x, y, r, dmg, el, it, scale = 1) {
  el ? burstEl(sc, x, y, el, r > 40 ? 40 : 14) : PFX.play(sc, "fire", "burst", r > 40 ? 2 : 1, x, y);
  ringFx(sc, x, y, r, el ? elColor(el) : 0xffb060, 360);
  SKF.dust(sc, x, groundY(sc, x, y), 6, { sp: 1.2 });
  sc.fx.shake(Math.min(6, 2 + scale));
  R.sound.play("explosion", 0.8);
  for (const t of targetsIn(sc, x, y, r)) sc.hitTarget(t, params(sc, it, dmg, { el, dir: t.body.x < x ? -1 : 1, knock: 240, stagger: 0.5, source: "aoe" }));
}

export function clearEnemyProj(sc, x0, x1, y0, y1) {
  const a = Math.min(x0, x1),
    b = Math.max(x0, x1);
  for (const q of sc.projectiles.list) q.active && q.owner === "enemy" && q.x > a && q.x < b && q.y > y0 && q.y < y1 && sc.projectiles.kill(q);
}

export function spirit(sc, x, y, el) {
  const t = nearest(sc, x, y, 300)[0];
  if (!t) return;
  sc.projectiles.spawn({ sprite: "p_shadow", speed: 220, life: 2.2, radius: 6, homing: 3, trail: elColor(el ?? "dark") }, x, y, Math.atan2(t.body.y - y, t.body.x - x), "player", { hit: params(sc, null, sc.player.stats.atk * sc.player.atkMult() * 1.2, { el: el ?? "dark" }) }, { scale: 1.2, tint: elColor(el ?? "dark") });
}

function slowAll(sc, dur) {
  for (const t of targetsIn(sc, sc.player.cx, sc.player.cy, 260)) t.statuses.apply({ type: "chill", chance: 1, dur, power: 0.6 }, 0);
}

function gather(sc, x, y, r) {
  for (const t of targetsIn(sc, x, y, r)) t.kind !== "boss" && (t.body.vx += Math.sign(x - t.body.x) * 260);
}
