// 무기·방어구 원형 덮어쓰기 · 장비 칸 능력치
import { fuseDefOf } from "../fusion/defs.js";
import { fusedWeaponGrid } from "../fusion/art.js";
import { wwmWeaponGrid } from "../fusion/wwmart.js";
import { WWM_PRE } from "../fusion/wwmname.js";
import { formOf } from "../fusion/wwform.js";
import * as IT from "../items.js";
import { interp } from "../interp.js";
import { ART_HIT, PRIM_HIT } from "../balance.js";
import * as HUBART from "../hubart.js";
import * as PK from "../passives.js";
import { ORIG_A, ORIG_W } from "../glue.js";
import { R, dispEl, elColor, mixc, sd } from "./base.js";
import { makeSlotIcon } from "./icons.js";
import { mkItem } from "./shops.js";
import { progOf } from "./combat.js";

// ── 무기·방어구 원형 덮어쓰기 ───────────────────────
// 무기+무기 융합 형태 (fusion/wwform.js): 두 무기를 녹인 새 무기 — 원형은 형태가 정한 무기, 위력 · 속도도 형태 것
const formItem = (item) => (item?.cat === "WW" ? formOf(fuseDefOf(item)?.key) : null);
function weaponPrimary(item) {
  if (!item) return "W01";
  const F = formItem(item);
  if (F) return F.base;
  if (item.tier === 0) return item.id;
  const m = [item.primary, item.secondary, item.third, ...(item.mats ?? [])].find((x) => x && IT.BASE[x]?.kind === "weapon");
  return m ?? "W01";
}

// 새긴 각인(5-6): 소수 값(확률 · 배율)만 각인석 티어만큼 세진다 — 개수 · 켜고 끄기(1)는 그대로
const runeVal = (item, g, v) => (Math.abs(v) < 1 ? v * IT.runeMul(item, g) : v);
function runeList(item) {
  return item ? [...(item.runes ?? [])] : [];
}

function weaponMods(item) {
  const m = {};
  for (const g of runeList(item)) for (const [k, v] of Object.entries(IT.runeMods(g, "weapon"))) m[k] = (m[k] ?? 0) + runeVal(item, g, v);
  return m;
}

function buildWeaponDef(item) {
  const pid = weaponPrimary(item);
  const FM = formItem(item), FK = FM ? fuseDefOf(item).key : null;
  const [arch, pows0, spd0] = IT.weaponArch(pid), pows = FM?.pows ?? pows0, spd = FM?.spd ?? spd0;
  const o = ORIG_W[arch];
  const tpl = o.combo;
  const mods = weaponMods(item);
  const sp = spd * (1 + (mods.spd ?? 0));
  const rng = 1 + (mods.range ?? 0) + (mods.size ?? 0);
  let P = pows.slice();
  const WSP = item.tier > 0 && !fuseDefOf(item) ? interp(item) : null; // 새 융합은 설명 해석(덧붙이기) 안 씀
  if (item.same && !FM) P = [...P, Math.max(...P) * 1.2];
  if (item.cat === "WW" && !item.same && !FM) {
    const b = IT.weaponArch([item.primary, item.secondary].find((x) => x !== pid) ?? pid)[1];
    P = [...P.slice(0, -1), Math.max(P[P.length - 1], b[b.length - 1]) * 1.25];
  }
  if (WSP?.combo) P = WSP.combo.slice(0, 12);
  else if (WSP?.comboN) {
    const n = WSP.comboN, base = P.slice(0, -1).length ? P.slice(0, -1) : P;
    P = Array.from({ length: n }, (_, i) => (i === n - 1 ? Math.max(...P) : base[i % base.length]));
  }
  const combo = P.map((p, i) => {
    const t = tpl[Math.min(tpl.length - 1, Math.round((i * (tpl.length - 1)) / Math.max(1, P.length - 1)))];
    const s = { ...t, power: p * (item.power ?? 1) * IT.gradeMult(item), interval: t.interval / sp, windup: (t.windup ?? 0) / sp };
    const AH = ART_HIT[FK] ?? (FM ? FM.hits.map((h) => PRIM_HIT[h] ?? {}) : ART_HIT[pid]); // 아이템 고유 판정 (balance.js ART_HIT · 융합 형태는 융합 키 → 없으면 제 타 부품 판정 PRIM_HIT)
    AH && Object.assign(s, AH[i % AH.length]);
    s.range && !t.projectile && (s.range = s.range * rng);
    s.height && mods.size && (s.height = s.height * (1 + mods.size));
    mods.knock && (s.knockback = (t.knockback ?? 120) * 2);
    return s;
  });
  const b = IT.BASE[pid];
  const ec = item.el ? elColor(item.el) : null;
  return {
    ...structuredClone(o),
    name: item.name,
    desc: IT.describe(item),
    element: dispEl(item.el),
    status: void 0,
    combo,
    critBonus: (o.critBonus ?? 0) + (mods.crit ?? 0),
    special: { ...o.special, name: FM ? FM.spN : String(b.special ?? o.special.name).split(":")[0].slice(0, 14), desc: FM ? FM.spD : b.special ? String(b.special).split(":").slice(1).join(":").trim() || b.special : o.special.desc, power: o.special.power * (item.power ?? 1) * IT.gradeMult(item) }, // 설명 = 아이템 특수 설명 (원형 옛 설명 대신)
    look: ec ? { blade: mixc(o.look.blade, ec, 0.55), hilt: o.look.hilt, accent: ec } : { ...o.look },
    upgrade: { ...o.upgrade, perks: [] },
    frItem: item,
  };
}

function armorPrimary(item) {
  if (!item) return "A01";
  if (item.tier === 0) return item.id;
  return [item.primary, item.secondary, item.third, ...(item.mats ?? [])].find((x) => x && IT.BASE[x]?.kind === "armor") ?? "A01";
}

function armorFx(item) {
  const fx = {};
  if (!item) return fx;
  const add = (o, f = 1) => {
    for (const [k, v] of Object.entries(o)) fx[k] = (fx[k] ?? 0) + v * f;
  };
  const arms = (item.mats ?? [item.id]).filter((x) => IT.BASE[x]?.kind === "armor");
  const f = arms.length > 1 ? 0.7 : 1;
  for (const a of arms) add(IT.armorArch(a)[1], f);
  for (const g of runeList(item)) add(Object.fromEntries(Object.entries(IT.runeMods(g, "armor")).map(([k, v]) => [k, runeVal(item, g, v)])));
  const A = item.tier > 0 ? interp(item)?.armor : null;
  if (A) for (const [k, v] of Object.entries(A)) k !== "def" && (fx[k] = v);
  // 방패가 재료에 들어 있으면 막기는 항상 유지
  const sh = arms.map((a) => IT.armorArch(a)[1].block ?? 0).reduce((m, v) => Math.max(m, v), 0);
  sh && !(fx.block >= sh * 0.7) && (fx.block = Math.max(fx.block ?? 0, sh * 0.7));
  return fx;
}

export function armorDefense(item) {
  if (!item) return 6;
  const AD = item.tier > 0 ? interp(item)?.armor?.def : null;
  if (AD != null) return Math.round(AD * IT.gradeMult(item));
  const arms = (item.mats ?? [item.id]).filter((x) => IT.BASE[x]?.kind === "armor");
  const f = arms.length > 1 ? 0.7 : 1;
  const d = arms.reduce((s, a) => s + (IT.BASE[a].defense ?? 6) * f, 0) || 6;
  return Math.round(d * (item.tier ? 0.85 + 0.15 * item.power : 1) * IT.gradeMult(item));
}

function overlay(equip, scene) {
  const w = equip.weapon;
  let arch;
  if (w) {
    const wd = buildWeaponDef(w);
    arch = IT.weaponArch(weaponPrimary(w))[0];
    Object.assign(R.WEAPON_BY_ID[arch], wd);
    // 손에 든 그림 = 그 아이템 고유 그림 (weaponart.js) · 5단계 새 융합이면 융합 그림 + 융합 동작 키 (fusion/)
    const FD = fuseDefOf(w);
    R.WEAPON_BY_ID[arch].art = FD ? (w.wwm && WWM_PRE[w.wwm] ? wwmWeaponGrid(FD.key, WWM_PRE[w.wwm][1]) : fusedWeaponGrid(FD.key, FD.key.split("+")[0], FD.art)) : weaponPrimary(w);
    R.WEAPON_BY_ID[arch].fuse = FD?.beh ? FD.key : null;
    R.WEAPON_BY_ID[arch].wwm = w.wwm ?? null; // 2차 융합 마법 (fusion/wwm.js)
    R.WEAPON_BY_ID[arch].tier = w.tier ?? 0; // 융합 단계 (휘두름 속성 잔광 — hero.js drawSmear)
    try {
      scene?.textures && redrawTex(scene, `w_${arch}`, HUBART.polishWeapon(R.weaponPix(R.WEAPON_BY_ID[arch])));
    } catch (e) {}
  } else {
    // 맨주먹 (무기 칸이 비었을 때 · 2026-11-29): 건틀릿 동작(두 손 주먹질)을 약하게, 그림은 맨 주먹
    arch = "gauntlet";
    const o = structuredClone(ORIG_W.gauntlet);
    o.name = "맨주먹";
    o.combo = o.combo.map((s) => ({ ...s, power: s.power * 0.6 }));
    o.special = { ...o.special, power: o.special.power * 0.6 };
    Object.assign(R.WEAPON_BY_ID.gauntlet, o);
    R.WEAPON_BY_ID.gauntlet.fuse = null;
    R.WEAPON_BY_ID.gauntlet.frItem = null; // 맨주먹은 티어 이펙트 없음
    R.WEAPON_BY_ID.gauntlet.wwm = null;
    try {
      scene?.textures && redrawTex(scene, "w_gauntlet", fistBuf());
    } catch (e) {}
  }
  const a = equip.armor;
  if (!a) {
    Object.assign(R.ARMOR_BY_ID.bare, structuredClone(ORIG_A.bare));
    return { weapons: [arch, null], armor: "bare" };
  }
  const aarch = IT.armorArch(armorPrimary(a))[0];
  const ao = ORIG_A[aarch];
  Object.assign(R.ARMOR_BY_ID[aarch], { ...structuredClone(ao), name: a.name, def: armorDefense(a), defPerLevel: 0, passive: { ...ao.passive, base: 0, perLevel: 0 }, hpMult: 1, moveMult: 1, atkSpeedMult: 1, dashCdMult: 1, resist: 0, resistPerLevel: 0 });
  return { weapons: [arch, null], armor: aarch };
}

// 맨 주먹 그림 (무기 자리에 그리는 쥔 주먹: 살색 + 손가락 마디 + 손목 감개)
function fistBuf() {
  // 건틀릿 그림과 같은 10×9 캔버스 (크기가 같아야 다시 그릴 수 있다) — 주먹은 작게 (4×4, 2026-11-29 줄임)
  const b = new R.PixelCanvas(10, 9);
  const S = [0xf0c8a0, 0xe0b08a, 0xbc8462, 0x8a563e], O = 0x1c120c;
  const x0 = 4, y0 = 1; // 주먹을 2칸 위로 (2026-11-29)
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) b.px(x0 + x, y0 + y, y === 3 || x === 0 ? S[3] : y === 0 ? S[0] : x > 2 ? S[2] : S[1]);
  b.px(x0 + 2, y0 + 1, S[2]);
  for (let y = 1; y < 3; y++) b.px(x0 - 1, y0 + y, 0x847058), b.px(x0 - 2, y0 + y, 0xa89474);
  for (let x = 0; x < 4; x++) b.px(x0 + x, y0 - 1, O), b.px(x0 + x, y0 + 4, O);
  for (let y = 0; y < 4; y++) b.px(x0 + 4, y0 + y, O);
  b.px(x0 - 3, y0 + 1, O), b.px(x0 - 3, y0 + 2, O), b.px(x0 - 2, y0, O), b.px(x0 - 1, y0, O), b.px(x0 - 2, y0 + 3, O), b.px(x0 - 1, y0 + 3, O);
  return b;
}

// 이미 쓰이고 있는 텍스처는 지우지 않고 캔버스를 다시 그린다
function redrawTex(scene, key, buf) {
  const tex = scene.textures.exists(key) ? scene.textures.get(key) : null;
  const cv = tex?.canvas;
  // 크기가 다른 그림(같은 원형의 다른 무기 — 레이피어 54칸 · 창 58칸)이면 캔버스 크기부터 맞춘다. 전에는 아무것도 안 해서 옛 그림이 남았다
  cv && (cv.width !== buf.w || cv.height !== buf.h) && tex.setSize?.(buf.w, buf.h);
  if (cv && cv.width === buf.w && cv.height === buf.h) {
    const g = tex.context;
    g.clearRect(0, 0, cv.width, cv.height);
    buf.blitTo(g, 0, 0);
    tex.refresh();
  } else if (!tex) R.addTex(scene, key, buf);
}

// ── 스탯 ─────────────────────────────────────────────
let slotVer = 0;

function slotIds() {
  return [`frq${slotVer}`, `fre${slotVer}`, `frr${slotVer}`, null];
}

export function stats(scene) {
  const fr = scene.fr;
  const lo = overlay(fr.equip, scene);
  registerSlots(scene);
  const s = R.computeStats(R.save.data, { weapons: lo.weapons, armor: lo.armor, skills: slotIds() });
  // 원형 갑옷 고유 효과 정리
  Object.assign(s, { healRecvMult: 1, elemTakenMult: 1, meleeTakenMult: 1, dmgMult: 1, skillCdMult: 1, thornsPct: 0, berserkMax: 0, lifesteal: 0, killHealPct: 0 });
  const fx = armorFx(fr.equip.armor);
  fr.afx = fx;
  s.moveSpeed *= 1 + (fx.move ?? 0);
  s.dashCd *= Math.max(0.3, 1 + (fx.dashCd ?? 0));
  s.resist = Math.min(0.7, s.resist + (fx.elemRed ?? 0));
  fx.kbImmune && ((s.knockbackResist = 1), (s.staggerImmune = !0));
  s.healEff += fx.healEff ?? 0;
  fx.thorns && (s.thornsPct = fx.thorns);
  fx.hp && (s.maxHp = Math.round(s.maxHp * (1 + fx.hp)));
  fx.def && (s.def *= 1 + fx.def);
  const at = fr.attr;
  if (at) {
    s.atk *= 1 + 0.04 * at.str;
    s.maxHp = Math.round(s.maxHp * (1 + 0.06 * at.vit));
    s.def += 2 * at.vit;
    s.attackSpeed *= 1 + 0.03 * at.agi;
    s.moveSpeed *= 1 + 0.02 * at.agi;
    s.skillCdMult *= Math.max(0.6, 1 - 0.015 * at.agi);
    s.critChance += 0.015 * at.luk;
    s.critDamage += 0.04 * at.luk;
    s.goldGain += 0.03 * at.luk;
  }
  s.defReduction = Math.min(R.COMBAT.maxReduction, s.def / (s.def + R.COMBAT.defK));
  const wm = weaponMods(fr.equip.weapon);
  fr.wmods = wm;
  s.lifesteal += wm.lifesteal ?? 0;
  s.goldGain += (wm.gold ?? 0) + (fx.gold ?? 0);
  PK.applyStats(s, fr);
  s.critChance = Math.min(R.COMBAT.critCap, s.critChance + (wm.crit ?? 0));
  s.attackSpeed *= 1 + (wm.spd ?? 0);
  const ai = fr.attr?.int ?? 0;
  fr.maxMana = 100 + 6 * ai;
  fr.manaRegen = 3.5 * (1 + (fx.manaRegen ?? 0) + 0.06 * ai);
  fr.magicDmg = (fx.magicDmg ?? 0) + 0.06 * ai;
  return s;
}

export function hubStats(scene) {
  const d = sd();
  const mk = (id) => (id ? mkItem(id) : null);
  const fake = {
    fr: { equip: { weapon: mk(d.equip.weapon), s1: mk(d.equip.s1), s2: mk(d.equip.s2), magic: mk(d.equip.magic), armor: mk(d.equip.armor) }, attr: progOf().attr },
    textures: scene.textures,
  };
  return stats(fake);
}

// 스킬 슬롯 등록 (Q, E, R)
function registerSlots(scene) {
  slotVer++;
  const fr = scene.fr;
  const ids = slotIds();
  const items = [fr.equip.s1, fr.equip.s2, fr.equip.magic];
  fr.slotIds = ids;
  fr.slotItems = {};
  items.forEach((it, i) => {
    const id = ids[i];
    fr.slotItems[id] = it;
    const cd = it ? itemCooldown(it) : 1;
    R.SKILL_BY_ID[id] = { id, name: it?.name ?? "", power: 1, cooldown: cd, radius: 60, duration: 3, element: dispEl(it?.el), color: elColor(it?.el), frItem: it };
    try {
      scene.textures && makeSlotIcon(scene, `icon_s_${id}`, it);
    } catch (e) {}
  });
}

export function castMods(item) {
  const m = {};
  for (const g of runeList(item)) for (const [k, v] of Object.entries(IT.runeMods(g, "cast"))) m[k] = (m[k] ?? 0) + runeVal(item, g, v);
  return m;
}

export function itemCooldown(it) {
  const p = it.tier === 0 ? it.id : it.primary;
  let cd = IT.baseCooldown(p);
  if (it.cat === "SS" || it.cat === "LG") cd = Math.max(cd, IT.baseCooldown(it.secondary)) * 1.1;
  if (it.cat === "MM") cd = (cd + IT.baseCooldown(it.secondary)) * 0.8;
  const cm = castMods(it);
  return Math.max(0.6, cd * (1 - (cm.cdr ?? 0)));
}

export function itemMana(it) {
  if (!it) return 0;
  const ids = it.tier === 0 ? [it.id] : [it.primary, it.secondary, it.third].filter(Boolean);
  const mags = ids.filter((x) => IT.BASE[x]?.kind === "magic");
  if (!mags.length) return 0;
  // 마법 기술·마법 무기는 마나를 쓰지 않음
  if (it.kind !== "magic") return 0;
  let m = mags.reduce((s, x) => s + IT.baseMana(x), 0) * (mags.length > 1 ? 0.7 : 1);
  return Math.round(m * (1 + (castMods(it).manaCost ?? 0)));
}
