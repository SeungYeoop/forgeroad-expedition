// 포지로드 ↔ 원본 엔진 연결부.
// 원본(끝없는 경계)의 전투·지형·UI는 그대로 쓰고, 장비·스킬·마법·융합·드롭을 포지로드 규칙으로 바꾼다.
import * as GATES from "./gates.js";
import * as TEN from "./tension.js";
import * as IT from "./items.js";
import * as VFX from "./vfx.js";
import * as ATMO from "./atmo.js";
import * as SCAPE from "./scape.js";
import * as SFG from "./scapefg.js";
import * as DEPTH from "./depth.js";
import * as NATANIM from "./natanim.js";
import * as REACT from "./react.js";
import * as SHADOWS from "./shadows.js";
import * as SND from "./sndgame.js";
import * as DEV from "./devices.js";
import * as BR from "./bossroom.js";
import { showLoad, DESC as ZONE_DESC } from "./loadscreen.js";
import { warmProps, prepaintStep } from "./terrain.js";
import * as PROPS from "./props3d.js";
import * as FOES from "./foes/core.js";
import * as SLIME from "./foes/slimefx.js";
import * as UK from "./uikit.js";
import * as T2 from "./title2.js";
export { UK };
import "./foes/rg0.js";
import "./foes/rharr.js";
import "./foes/reik.js";
import "./foes/rmiko.js";
import "./foes/ros.js";
import "./foes/rbog.js";
import "./foes/rmord.js";
import "./foes/rlumen.js";
import "./foes/rirsa.js";
import "./foes/rsiana.js";
import "./foes/rmaw.js";
import "./foes/rnok.js";
import "./foes/ramor.js";
import "./foes/raran.js";
import "./foes/rfen.js";
import "./foes/rire.js";
import "./foes/rzahar.js";
import "./foes/rrod.js";
import "./foes/rbalta.js";
import "./foes/reda.js";
import "./foes/rvolg.js";
import "./foes/rgrim.js";
import "./foes/rqueen.js";
import "./foes/rorn.js";
import "./foes/rsair.js";
import "./foes/regions.js"; // 새 지역 몬스터 행동 (모스바크·그린스텝·스톤브리지·리프크라운·아이언베인·드립스톤·루트홀로우)
import { sahar } from "./foes/m6.js";
import { kryos } from "./foes/m5.js";
import { ignar } from "./foes/m4.js";
import { globrak } from "./foes/m3.js";
import { grauk } from "./foes/m2.js";
import { elkharn } from "./foes/m1.js";
import { bossRun as bossRun0 } from "./foes/boss0.js";
import { bossRun1 } from "./foes/boss1.js";
import { bossRun2 } from "./foes/boss2.js";
import { bossRun3 } from "./foes/boss3.js";
import { bossRun4 } from "./foes/boss4.js";
import { bossRun5 } from "./foes/boss5.js";
import { bossRun6 } from "./foes/boss6.js";
import { interp } from "./interp.js";
import * as SP from "./spells.js";
import * as ZN from "./zones.js";
import * as WM from "./worldmap.js";
import { moonPx as WM_MOON } from "./worldmap.js";
import * as ZG from "./natgen.js";
import * as CHS from "./chests.js";
import { biomeOf } from "./terrprof.js";
import * as SK from "./skills.js";
import * as LOOK from "./look.js";
import * as ICON from "./icons.js";
import * as UI from "./ui.js";
import * as SCR from "./screens.js";
import { HOOKS } from "./codex.js";
export { HOOKS };
import * as HUB2 from "./hub2.js";
import * as HUB4 from "./hub4.js";
import * as PAPER from "./paper.js";
import * as INV from "./invart.js";
import * as ALB from "./albkit.js";
import { makeTiles } from "./tiles.js";
import { makeNpc } from "./char.js";
import * as HERO from "./hero.js";
import * as SKF from "./skillfx.js";
import * as PFX from "./pfx.js";
import * as HF from "./hitfeel.js";
import * as LFX from "./legendfx.js";
export { HERO, SKF, PFX, IT, SND }; // IT · PFX: 사진 도구가 빌드 묶음에서도 씀
export { isBowArt } from "./weaponart.js"; // 활 동작을 빌린 활 아닌 무기(차크람) 구별
import { makeMobs } from "./mobs.js";
import * as HUBART from "./hubart.js";
import { paintDeco } from "./natdeco.js";
import * as FZ2 from "./furnace.js";
import * as SHOP from "./shopart.js";
import * as LT from "./loot.js";
import * as CHA from "./chestart.js";
import * as GU from "./guild.js";
import * as GA from "./guildart.js";
import * as GUI from "./guildui.js";
import * as GH from "./guildhall.js";
import * as GF from "./guildface.js";
import * as GS from "./guildsheet.js";
import * as PK from "./passives.js";
import * as HM from "./foes/human.js";
import * as DG from "./archi_dungeon.js";
import * as BAL from "./balance.js";
import * as MOON from "./moon.js";
import * as GF2 from "./guildfield.js";
import * as GUI2 from "./guildui2.js";
import * as QH from "./questhud.js";

let R = null; // 엔진 참조 (main.js가 bind로 넘김)
export const HERO_R = () => R;
const ORIG_W = {};
// 원형 무기 특수 위력 (아이템 특수 배율 계산용 · specials.js)
export const origSpecialPower = (arch) => ORIG_W[arch]?.special?.power ?? 1;
const ORIG_A = {};
export function bind(refs) {
  R = refs;
  UK.bindUikit(R);
  T2.bindTitle(R);
  VFX.bindVfx(R.zt);
  LOOK.bindLook(R);
  ATMO.bindAtmo(R);
  SFG.bindFg(R);
  NATANIM.bindAnim(R);
  REACT.bindReact(R);
  SHADOWS.bindShadows(R);
  SND.bind(R.j);
  DEV.bindDevices(R);
  BR.bindBossRoom(R, { bal: () => BAL.BOSS_FLOW, spec: (e) => FOES.SPECS[e.def.id], onKill: (sc, e) => (onBossKilled(sc, e), sc.fr && (sc.fr.restPending = 0)), preload: (sc, id) => FOES.preloadRegion(sc, -1, [id]), ensure: (sc, id) => FOES.ensure(sc, id), stats: (sc, e, zid, D) => bossStats(e, zid, D) });
  DEPTH.bindDepth(R);
  FOES.bindFoes(R);
  PK.bindPassives(R, sd), HM.bindHumans(R.ht);
  GF2.bindField(R, { sd, mkItem, se: () => SE, planOf: (sc, z) => ZG.planOf(z, planOpts(sc, z)), zoneOf: zoneOfPlayer, drop: (sc, x, y, it) => sc.fr && dropItem(sc, x, y, it), toBag: (sc, it) => backToBag(sc.fr, it), notice: (sc, o) => bigNotice(sc.hud?.(), o) });
  QH.bindQuestHud(R, { sd, planOf: (sc, z) => ZG.planOf(z, planOpts(sc, z)), zoneOf: zoneOfPlayer, exitPos, spotOf: GF2.spotOf });
  GS.PICS.corpse = GF2.corpseKey, GS.PICS.stele = GF2.steleKey, GS.PICS.fire = GF2.fireKey;
  GUI.bindGuild(R, { sd, withBagUI, mkItem, albIcon, bellKey: SHOP.bellKey, rewardKeys: GF2.rewardKeys, foeEnsure: (sc, id) => FOES.ensure(sc, id), foeFrame: (id, n, k) => FOES.frameOf(id, n, k), goDuel: (sc) => goDuel(sc), giveItem: guildGive, gold: (n) => (R.it.data.gold = (R.it.data.gold ?? 0) + n), notice: (sc, s) => sc.hubToast?.(s) });
  // 맨몸 (갑옷 칸이 비었을 때 · 2026-11-29): 천 갑옷을 바탕으로 방어 0, 그림은 맨살 (char.js bare)
  if (!R.le.some((a) => a.id === "bare")) {
    const c = R.le.find((a) => a.id === "cloth");
    const bare = { ...structuredClone(c), id: "bare", name: "맨몸", desc: "갑옷을 입지 않았다.", cons: "", def: 0, defPerLevel: 0, resist: 0, resistPerLevel: 0, moveMult: 1.12, dashCdMult: 0.9, passive: { base: 0, perLevel: 0 }, passiveDesc: "", perks: [], look: { body: 0xe0b08a, trim: 0x8a6a40, dark: 0x4a3a2a, shoulder: "none", helm: "none" } };
    R.le.push(bare);
    R.He && (R.He.bare = bare);
  }
  for (const w of R.ce) ORIG_W[w.id] = structuredClone(w);
  for (const a of R.le) ORIG_A[a.id] = structuredClone(a);
}

// ── 저장 ─────────────────────────────────────────────
export const STARTER = {
  weapon: BAL.SHOP_WEAPONS, // 기본 무기 16종 전부 (12/03)
  armor: BAL.SHOP_ARMOR, // 기본 갑옷 20종 전부 (12/03)
  skill: [["S01", 50], ["S02", 120], ["S04", 120], ["S15", 140], ["S05", 160]],
  magic: [["M01", 50], ["M05", 140], ["M09", 140], ["M13", 140], ["M17", 140], ["M21", 140], ["M25", 160], ["M29", 160]],
};
export function saveDefaults() {
  // 맨몸으로 시작 (2026-11-30): 무기·갑옷·기술·마법 없이 (맨주먹 · 맨몸)
  return { owned: [], equip: { weapon: null, s1: null, s2: null, magic: null, armor: null } };
}
const sd = () => {
  const d = R.it.data;
  IT.bindDestiny(d);
  (!d.fr || !Array.isArray(d.fr.owned)) && (d.fr = saveDefaults());
  d.fr.equip = { ...saveDefaults().equip, ...(d.fr.equip ?? {}) };
  return d.fr;
};

// ── 색·유틸 ─────────────────────────────────────────
const elColor = (e) => (e ? IT.ELEMS[e]?.color ?? 0xffffff : 0xffffff);
const elCss = (e) => (e ? IT.ELEMS[e]?.css ?? "#ffffff" : "#ffffff");
const dispEl = (e) => (e ? IT.partsOf(e)[0] : "phys");
const mixc = (a, b, t) => {
  const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const dist2 = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// ── 무기·방어구 원형 덮어쓰기 ───────────────────────
function weaponPrimary(item) {
  if (!item) return "W01";
  if (item.tier === 0) return item.id;
  const m = [item.primary, item.secondary, item.third, ...(item.mats ?? [])].find((x) => x && IT.BASE[x]?.kind === "weapon");
  return m ?? "W01";
}
function runeList(item) {
  return item ? [...(item.runes ?? [])] : [];
}
function weaponMods(item) {
  const m = {};
  for (const g of runeList(item)) for (const [k, v] of Object.entries(IT.runeMods(g, "weapon"))) m[k] = (m[k] ?? 0) + v;
  return m;
}
function buildWeaponDef(item) {
  const pid = weaponPrimary(item);
  const [arch, pows, spd] = IT.weaponArch(pid);
  const o = ORIG_W[arch];
  const tpl = o.combo;
  const mods = weaponMods(item);
  const sp = spd * (1 + (mods.spd ?? 0));
  const rng = 1 + (mods.range ?? 0) + (mods.size ?? 0);
  let P = pows.slice();
  const WSP = item.tier > 0 ? interp(item) : null;
  if (item.same) P = [...P, Math.max(...P) * 1.2];
  if (item.cat === "WW" && !item.same) {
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
    t.range && !t.projectile && (s.range = t.range * rng);
    t.height && mods.size && (s.height = t.height * (1 + mods.size));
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
    special: { ...o.special, name: String(b.special ?? o.special.name).split(":")[0].slice(0, 14), desc: b.special ? String(b.special).split(":").slice(1).join(":").trim() || b.special : o.special.desc, power: o.special.power * (item.power ?? 1) * IT.gradeMult(item) }, // 설명 = 아이템 특수 설명 (원형 옛 설명 대신)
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
  for (const g of runeList(item)) add(IT.runeMods(g, "armor"));
  const A = item.tier > 0 ? interp(item)?.armor : null;
  if (A) for (const [k, v] of Object.entries(A)) k !== "def" && (fx[k] = v);
  // 방패가 재료에 들어 있으면 막기는 항상 유지
  const sh = arms.map((a) => IT.armorArch(a)[1].block ?? 0).reduce((m, v) => Math.max(m, v), 0);
  sh && !(fx.block >= sh * 0.7) && (fx.block = Math.max(fx.block ?? 0, sh * 0.7));
  return fx;
}
function armorDefense(item) {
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
    Object.assign(R.ae[arch], wd);
    R.ae[arch].art = weaponPrimary(w); // 손에 든 그림 = 그 아이템 고유 그림 (weaponart.js)
    R.ae[arch].tier = w.tier ?? 0; // 융합 단계 (휘두름 속성 잔광 — hero.js drawSmear)
    try {
      scene?.textures && redrawTex(scene, `w_${arch}`, HUBART.polishWeapon(R.fn(R.ae[arch])));
    } catch (e) {}
  } else {
    // 맨주먹 (무기 칸이 비었을 때 · 2026-11-29): 건틀릿 동작(두 손 주먹질)을 약하게, 그림은 맨 주먹
    arch = "gauntlet";
    const o = structuredClone(ORIG_W.gauntlet);
    o.name = "맨주먹";
    o.combo = o.combo.map((s) => ({ ...s, power: s.power * 0.6 }));
    o.special = { ...o.special, power: o.special.power * 0.6 };
    Object.assign(R.ae.gauntlet, o);
    try {
      scene?.textures && redrawTex(scene, "w_gauntlet", fistBuf());
    } catch (e) {}
  }
  const a = equip.armor;
  if (!a) {
    Object.assign(R.He.bare, structuredClone(ORIG_A.bare));
    return { weapons: [arch, null], armor: "bare" };
  }
  const aarch = IT.armorArch(armorPrimary(a))[0];
  const ao = ORIG_A[aarch];
  Object.assign(R.He[aarch], { ...structuredClone(ao), name: a.name, def: armorDefense(a), defPerLevel: 0, passive: { ...ao.passive, base: 0, perLevel: 0 }, hpMult: 1, moveMult: 1, atkSpeedMult: 1, dashCdMult: 1, resist: 0, resistPerLevel: 0 });
  return { weapons: [arch, null], armor: aarch };
}
// 맨 주먹 그림 (무기 자리에 그리는 쥔 주먹: 살색 + 손가락 마디 + 손목 감개)
function fistBuf() {
  // 건틀릿 그림과 같은 10×9 캔버스 (크기가 같아야 다시 그릴 수 있다) — 주먹은 작게 (4×4, 2026-11-29 줄임)
  const b = new R.ht(10, 9);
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
  } else if (!tex) R.lt(scene, key, buf);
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
  const s = R.xe(R.it.data, { weapons: lo.weapons, armor: lo.armor, skills: slotIds() });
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
  s.defReduction = Math.min(R.de.maxReduction, s.def / (s.def + R.de.defK));
  const wm = weaponMods(fr.equip.weapon);
  fr.wmods = wm;
  s.lifesteal += wm.lifesteal ?? 0;
  s.goldGain += (wm.gold ?? 0) + (fx.gold ?? 0);
  PK.applyStats(s, fr);
  s.critChance = Math.min(R.de.critCap, s.critChance + (wm.crit ?? 0));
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
    R.ve[id] = { id, name: it?.name ?? "", power: 1, cooldown: cd, radius: 60, duration: 3, element: dispEl(it?.el), color: elColor(it?.el), frItem: it };
    try {
      scene.textures && makeSlotIcon(scene, `icon_s_${id}`, it);
    } catch (e) {}
  });
}
function castMods(item) {
  const m = {};
  for (const g of runeList(item)) for (const [k, v] of Object.entries(IT.runeMods(g, "cast"))) m[k] = (m[k] ?? 0) + v;
  return m;
}
function itemCooldown(it) {
  const p = it.tier === 0 ? it.id : it.primary;
  let cd = IT.baseCooldown(p);
  if (it.cat === "SS" || it.cat === "LG") cd = Math.max(cd, IT.baseCooldown(it.secondary)) * 1.1;
  if (it.cat === "MM") cd = (cd + IT.baseCooldown(it.secondary)) * 0.8;
  const cm = castMods(it);
  return Math.max(0.6, cd * (1 - (cm.cdr ?? 0)));
}
function itemMana(it) {
  if (!it) return 0;
  const ids = it.tier === 0 ? [it.id] : [it.primary, it.secondary, it.third].filter(Boolean);
  const mags = ids.filter((x) => IT.BASE[x]?.kind === "magic");
  if (!mags.length) return 0;
  // 마법 기술·마법 무기는 마나를 쓰지 않음
  if (it.kind !== "magic") return 0;
  let m = mags.reduce((s, x) => s + IT.baseMana(x), 0) * (mags.length > 1 ? 0.7 : 1);
  return Math.round(m * (1 + (castMods(it).manaCost ?? 0)));
}

// ── 아이콘 ───────────────────────────────────────────
const KIND_ICON = {
  spin: "blades", dash: "shadowdash", slam: "shockwave", launch: "fissure", wave: "shockwave", rapid: "blades", tele: "shadowdash",
  iaido: "vampstrike", parry: "heal", leap: "shockwave", hook: "vampstrike", shout: "berserk", focus: "berserk", crack: "fissure",
  fan: "blades", beam: "lightning", trap: "fissure", execute: "vampstrike", frenzy: "shadowdash", boomer: "blades", gear: "berserk",
  proj: "fireburst", orbit: "blades", stream: "fireburst", meteor: "fireburst", nova: "iceWave", wall: "iceWave", slowOrb: "iceWave",
  sky: "lightning", chain: "lightning", field: "fissure", tornado: "iceWave", gust: "shockwave", updraft: "shockwave", boulder: "fissure",
  quake: "fissure", grab: "fissure", debuff: "vampstrike", healLight: "heal", flash: "heal", pillars: "lightning", drain: "vampstrike", vortex: "shadowdash",
};
function srcIconFor(it) {
  if (!it) return null;
  const p = it.tier === 0 ? it.id : it.primary;
  const k = IT.BASE[p]?.kind;
  if (k === "weapon") return `w_${IT.weaponArch(p)[0]}`;
  if (k === "armor") return `icon_a_${IT.armorArch(p)[0]}`;
  if (k === "rune") return "fr_rune";
  const a = IT.actOf(p);
  return `icon_s_${KIND_ICON[a?.k] ?? "shockwave"}`;
}
function recolor(scene, src, dst, tint, amt, size = 20) {
  const tex = scene.textures;
  if (!tex.exists(src)) return !1;
  const img = tex.get(src).getSourceImage();
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = !1;
  const sw = img.width, sh = img.height;
  const fr = tex.get(src).get(0);
  const fw = fr?.width ?? sw, fh = fr?.height ?? sh;
  const sc = Math.min(1, size / Math.max(fw, fh));
  g.drawImage(img, fr?.cutX ?? 0, fr?.cutY ?? 0, fw, fh, Math.round((size - fw * sc) / 2), Math.round((size - fh * sc) / 2), Math.round(fw * sc), Math.round(fh * sc));
  if (tint != null && amt > 0) {
    const d = g.getImageData(0, 0, size, size);
    const tr = (tint >> 16) & 255, tg = (tint >> 8) & 255, tb = tint & 255;
    for (let i = 0; i < d.data.length; i += 4) {
      if (!d.data[i + 3]) continue;
      const r = d.data[i], gg = d.data[i + 1], b = d.data[i + 2];
      const L = (r * 0.3 + gg * 0.59 + b * 0.11) / 255;
      if (L < 0.14) continue;
      const k = Math.min(1.2, 0.3 + L * 1.1);
      d.data[i] = Math.min(255, r * (1 - amt) + tr * k * amt);
      d.data[i + 1] = Math.min(255, gg * (1 - amt) + tg * k * amt);
      d.data[i + 2] = Math.min(255, b * (1 - amt) + tb * k * amt);
    }
    g.putImageData(d, 0, 0);
  }
  tex.exists(dst) && tex.remove(dst);
  tex.addCanvas(dst, c);
  return !0;
}
function makeSlotIcon(scene, key, it) {
  if (!it) {
    recolor(scene, "icon_lock", key, null, 0);
    return;
  }
  if (key.startsWith("icon_s_")) return void ICON.composeIcon(scene, key, it, elColor, 20);
  return void ICON.composeIcon(scene, key, it, elColor, 24);
  const src = srcIconFor(it);
  const kind = IT.BASE[it.tier === 0 ? it.id : it.primary]?.kind;
  recolor(scene, src, key, it.el ? elColor(it.el) : kind === "magic" ? 0x9ab0ff : null, it.el ? 0.55 : 0);
}
// 융합석 아이콘 (2026-11-29): 푸른 결정 셋 + 안쪽 빛 (칸 아이콘 22px)
let STONE_UID = 0;
export const isStone = (it) => it?.kind === "stone";
// 겹쳐 쌓이는 아이템: 융합석 · 몬스터 전리품 (같은 종류끼리 한 칸, 2026-11-29)
const stackable = (it) => isStone(it) || LT.isLoot(it);
const sameStack = (a, b) => !!(a && b && ((isStone(a) && isStone(b)) || (LT.isLoot(a) && LT.isLoot(b) && a.lid === b.lid)));
const stackIn = (list, it) => (stackable(it) ? list.find((x) => sameStack(x, it) && (x.count ?? 1) < (isStone(x) ? 1e9 : LT.STACK_MAX)) : null);
export const mkStone = (n = 1) => ({ ...IT.BASE.STONE, tier: 0, grade: 1, count: Math.max(1, n | 0), uid: `stone_${++STONE_UID}` });
function stoneIconTex(scene) {
  const key = "fz_stone_ic";
  if (scene.textures.exists(key)) return key;
  const S = 22, cv = scene.textures.createCanvas(key, S, S), c = cv.getContext();
  const px = (x, y, col) => ((c.fillStyle = col), c.fillRect(x, y, 1, 1));
  const crystal = (cx, base, h, w, lean) => {
    for (let j = 0; j < h; j++) {
      const t = j / h, hw = w * (j < h * 0.7 ? 1 : (1 - t) / 0.3), xc = cx + lean * t;
      for (let i = -Math.ceil(hw); i <= Math.ceil(hw); i++) {
        if (Math.abs(i) > hw + 0.2) continue;
        const u = i / Math.max(1, hw);
        const edge = Math.abs(i) >= Math.ceil(hw) - 0.01;
        px(Math.round(xc + i), base - j, edge ? "#163852" : u < -0.35 ? "#d8f6ff" : u < 0.25 ? "#7cc8ee" : "#3c86b4");
      }
    }
  };
  crystal(7, 19, 10, 2.6, -2), crystal(15, 19, 9, 2.4, 2), crystal(11, 20, 16, 3.4, 0);
  for (const [x, y] of [[10, 9], [10, 10], [11, 8]]) px(x, y, "#ffffff");
  for (let i = 3; i < 19; i++) px(i, 21, "#0e2232");
  cv.refresh();
  scene.textures.exists("fz_stone_ic2") || scene.textures.addCanvas("fz_stone_ic2", cv.getSourceImage());
  return key;
}
export function itemIcon(scene, it) {
  if (isStone(it)) return (stoneIconTex(scene), "fz_stone_ic2");
  if (LT.isLoot(it)) return LT.lootIcon(scene, it.lid);
  if (it.tier === 0 && scene.textures.exists(`fi_${it.id}`)) return `fi_${it.id}`;
  const key = `fr_ic_${it.uid}`;
  if (!scene.textures.exists(key)) makeSlotIcon(scene, key, it);
  return key;
}
// 알비온식 칸 아이콘 (바탕판 없음)
export function albIcon(scene, it) {
  if (isStone(it)) return stoneIconTex(scene);
  if (LT.isLoot(it)) return LT.lootIcon(scene, it.lid);
  if (it.tier === 0 && scene.textures.exists(`fa_${it.id}`)) return `fa_${it.id}`;
  if (it.tier === 0 || !it.primary) return itemIcon(scene, it);
  return ICON.composeBare(scene, `fr_ab_${it.uid}`, it, elColor);
}
export const rarityColor = (it) => IT.RARITY_COL[IT.RARITY_OF(it)];
// 희귀도 테두리 텍스처 (크기 s × s, 2026-11-28): 일반 회색 얇은 사각 · 고급 초록 모서리 꺾쇠 · 희귀 파랑 리벳 4개 · 영웅 보라 팔각 + 위 보석 · 전설 금 장식 틀 + 소용돌이
export function rarityFrame(scene, rar, s) {
  const key = `rf_${rar}_${s}`;
  if (scene.textures.exists(key)) return key;
  const cv = document.createElement("canvas");
  cv.width = cv.height = s + 6;
  const g = cv.getContext("2d"), o = 3;
  const px = (x, y, c, w = 1, h = 1) => ((g.fillStyle = c), g.fillRect(o + x, o + y, w, h));
  const box = (c, t, cut = 0) => {
    for (let i = 0; i < t; i++) {
      px(cut, i, c, s - cut * 2, 1), px(cut, s - 1 - i, c, s - cut * 2, 1), px(i, cut, c, 1, s - cut * 2), px(s - 1 - i, cut, c, 1, s - cut * 2);
    }
  };
  if (rar === "common") (box("#2a2a2a", 2), box("#8a8a8a", 1));
  else if (rar === "uncommon") {
    box("#1a3a14", 2), box("#4aa83a", 1);
    const L = Math.max(4, s >> 2);
    for (const [x, y, dx, dy] of [[0, 0, 1, 1], [s - 1, 0, -1, 1], [0, s - 1, 1, -1], [s - 1, s - 1, -1, -1]])
      for (let k = 0; k < L; k++) (px(x + dx * k - (dx < 0 ? 0 : 0), y - dy * 1, "#a8ff90"), px(x - dx * 1, y + dy * k, "#a8ff90"), px(x + dx * k, y, "#7be36a"), px(x, y + dy * k, "#7be36a"));
  } else if (rar === "rare") {
    box("#0e2240", 2), box("#4a90e0", 1);
    px(1, 1, "#4a90e0", s - 2, 1);
    for (const [x, y] of [[1, 1], [s - 4, 1], [1, s - 4], [s - 4, s - 4]]) (px(x, y, "#2a5a98", 3, 3), px(x, y, "#cfe6ff"), px(x + 1, y + 1, "#8ac0ff"));
  } else if (rar === "epic") {
    const c = 3;
    box("#2a1040", 2, c), box("#a060e0", 1, c);
    for (let k = 0; k <= c; k++) for (const [x, y] of [[c - k, k], [s - 1 - c + k, k], [k, s - 1 - c + k], [s - 1 - k, s - 1 - c + k]]) px(x, y, "#c58aff");
    const m = s >> 1;
    px(m - 2, -2, "#5a2a8a", 4, 4), px(m - 1, -2, "#f0c8ff", 2, 1), px(m - 1, -1, "#d090ff", 2, 2);
  } else {
    box("#3a2408", 3), box("#f0b030", 2), box("#ffe9a0", 1);
    for (const [x, y, dx, dy] of [[0, 0, 1, 1], [s - 1, 0, -1, 1], [0, s - 1, 1, -1], [s - 1, s - 1, -1, -1]]) {
      px(x + dx * 2, y + dy * 2, "#fff4c0"), px(x + dx * 3, y + dy * 2, "#f0b030"), px(x + dx * 2, y + dy * 3, "#f0b030"), px(x + dx * 3, y + dy * 3, "#b07010");
      px(x - dx * 1, y - dy * 1, "#ffd860");
    }
    const m = s >> 1;
    px(m - 3, -3, "#3a2408", 6, 4), px(m - 2, -3, "#f0b030", 4, 3), px(m - 1, -3, "#fff4c0", 2, 1);
  }
  scene.textures.addCanvas(key, cv);
  return key;
}
const RAR_KINDS = new Set(["skill", "magic"]);
// 스킬·마법 그림 위에 희귀도 테두리를 얹는다 (전설은 은은한 빛이 돈다). 돌려준 물체 목록은 부르는 쪽이 지운다
export function rarityDeco(scene, it, x, y, s, depth) {
  if (!it || !RAR_KINDS.has(it.kind ?? IT.BASE[it.id]?.kind)) return [];
  const rar = IT.RARITY_OF(it), out = [scene.add.image(x, y, rarityFrame(scene, rar, s)).setDepth(depth)];
  if (rar === "legendary" || rar === "epic") {
    const gl = scene.add.image(x, y, "vx_glow").setTint(IT.RARITY_COL[rar]).setBlendMode(R.zt.BlendModes.ADD).setScale((s / 40) * 1.2).setAlpha(rar === "legendary" ? 0.5 : 0.28).setDepth(depth - 0.1);
    const tw = scene.tweens.add({ targets: gl, alpha: rar === "legendary" ? 0.2 : 0.12, scale: (s / 40) * 1.45, duration: 900, yoyo: !0, repeat: -1 });
    gl.once("destroy", () => tw.remove());
    out.push(gl);
  }
  return out;
}

// 부팅 시 생성하는 공용 텍스처
export function bootTextures(scene) {
  GATES.gateTextures(scene);
  CHS.chestTextures(scene);
  VFX.bootVfx(scene, R.ht, R.lt);
  ICON.bootIcons(scene, R.ht, R.lt);
  // 주인공: 관절 포즈(hero.js) — 창용 대기 그림은 모든 갑옷, 세 겹은 장비할 때 굽는다
  HERO.POSES.length || HERO.setPoses(R.As);
  HERO.computeHands();
  HERO.bakeUi(scene, R);
  ATMO.bootAtmo(scene);
  const g = (k, w, h, f) => {
    const b = new R.ht(w, h);
    f(b);
    R.lt(scene, k, b);
  };
  // 각인 아이콘
  g("fr_rune", 20, 20, (b) => {
    b.circle(10, 10, 8, 0x3a2e48);
    b.ring(10, 10, 8, 1.5, 0xd8c090);
    b.line(10, 4, 10, 16, 0xffe8b0);
    b.line(6, 7, 14, 13, 0xffe8b0);
    b.line(14, 7, 6, 13, 0xffe8b0);
    b.outline();
  });
  // 융합석
  g("fr_stone", 16, 16, (b) => {
    b.poly([[8, 1], [14, 6], [12, 14], [4, 14], [2, 6]], 0x3c86b4);
    b.poly([[8, 3], [12, 7], [10, 12], [6, 12], [4, 7]], 0x7cc8ee);
    b.px(7, 5, 0xffffff);
    b.px(8, 5, 0xffffff);
    b.outline();
  });
  // 카드용 흰 문양 14x14 (색은 tint)
  const W = 0xffffff;
  g("perk_frw", 14, 14, (b) => { b.line(2, 12, 11, 3, W); b.line(3, 12, 12, 3, W); b.line(2, 9, 5, 12, W); b.rect(10, 2, 3, 2, W); });
  g("perk_frs", 14, 14, (b) => { b.ring(7, 7, 6, 1.5, W); b.line(3, 7, 11, 7, W); b.line(9, 4, 12, 7, W); b.line(9, 10, 12, 7, W); });
  g("perk_frm", 14, 14, (b) => { b.circle(7, 7, 4, W); b.ring(7, 7, 6.5, 1, W, 160); b.px(2, 2, W); b.px(12, 3, W); b.px(11, 12, W); });
  g("perk_fra", 14, 14, (b) => { b.poly([[2, 2], [12, 2], [12, 8], [7, 13], [2, 8]], W); b.rect(6, 4, 2, 6, 0x000000, 90); });
  g("perk_frg", 14, 14, (b) => { b.ring(7, 7, 6, 1.5, W); b.line(7, 2, 7, 12, W); b.line(3, 4, 11, 10, W); b.line(11, 4, 3, 10, W); });
  g("perk_frstone", 14, 14, (b) => { b.poly([[7, 1], [13, 5], [11, 13], [3, 13], [1, 5]], W); });
  // 지역 재료 아이콘
  const shade = (c, k) => ((Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k)) >>> 0;
  for (const m of IT.MAT_LIST)
    g(`fr_mat_${m.id}`, 12, 12, (b) => {
      if (m.id === "ember") (b.circle(6, 7, 4.5, 0x2a1a14), b.circle(5, 6, 2.5, m.color), b.px(7, 8, 0xffe0a0));
      else if (m.id === "ore") (b.poly([[1, 9], [3, 3], [8, 1], [11, 6], [9, 11], [3, 11]], 0x5a5a66), b.poly([[4, 5], [7, 3], [9, 6], [6, 8]], m.color), b.px(5, 9, 0xe0e8f0));
      else (b.poly([[6, 0], [10, 5], [6, 11], [2, 5]], shade(m.color, 0.6)), b.poly([[6, 1], [8, 5], [6, 9], [4, 5]], m.color), b.px(5, 3, 0xffffff));
      b.outline();
    });
  // 구역 관문: 돌 아치 + 안쪽 빛
  g("fr_gate", 30, 46, (b) => {
    const S0 = 0x5a5468, S1 = 0x7a748a, S2 = 0x3a3446;
    b.rect(1, 42, 28, 4, S2);
    b.rect(2, 10, 6, 33, S0);
    b.rect(22, 10, 6, 33, S0);
    b.rect(3, 10, 3, 32, S1);
    b.rect(23, 10, 3, 32, S1);
    b.poly([[2, 12], [6, 5], [15, 1], [24, 5], [28, 12], [22, 12], [20, 8], [15, 6], [10, 8], [8, 12]], S0);
    b.poly([[4, 10], [8, 5], [15, 3], [15, 5], [10, 7], [7, 11]], S1);
    b.rect(13, 1, 4, 5, 0xd8c090);
    for (const y of [18, 26, 34]) (b.rect(2, y, 6, 1, S2), b.rect(22, y, 6, 1, S2));
    b.outline();
  });
  g("fr_gate_glow", 16, 30, (b) => {
    for (let y = 0; y < 30; y++)
      for (let x = 0; x < 16; x++) {
        const dx = (x - 7.5) / 8, dy = (y - 15) / 15;
        const d = dx * dx + dy * dy;
        d < 1 && b.px(x, y, 0xffffff, Math.round(230 * (1 - d)));
      }
  });
  // 위로 가는 문: 하늘빛 아치 + 위로 오르는 계단
  g("fr_gate_up", 30, 46, (b) => {
    const S0 = 0x8a9ab8, S1 = 0xc8d8f0, S2 = 0x4a5878;
    b.rect(1, 42, 28, 4, S2);
    b.rect(2, 12, 5, 31, S0);
    b.rect(23, 12, 5, 31, S0);
    b.rect(3, 12, 2, 30, S1);
    b.rect(24, 12, 2, 30, S1);
    b.poly([[2, 14], [15, 0], [28, 14], [23, 14], [15, 6], [7, 14]], S0);
    b.poly([[4, 13], [15, 2], [15, 5], [7, 13]], S1);
    for (let k = 0; k < 4; k++) b.rect(9 + k * 2, 38 - k * 6, 12 - k * 4, 3, 0xe8f4ff);
    b.poly([[15, 9], [19, 14], [11, 14]], 0xffffff);
    b.outline();
  });
  // 아래로 가는 문: 바위 동굴 입구
  g("fr_gate_down", 34, 40, (b) => {
    const S0 = 0x5a4a3a, S1 = 0x7a6a52, S2 = 0x2a2018;
    b.poly([[0, 40], [2, 22], [8, 8], [17, 2], [26, 8], [32, 22], [34, 40]], S0);
    b.poly([[3, 38], [5, 22], [10, 10], [17, 5], [17, 9], [12, 14], [8, 24], [7, 38]], S1);
    b.poly([[7, 40], [9, 24], [13, 15], [17, 12], [21, 15], [25, 24], [27, 40]], 0x0a0806);
    b.poly([[17, 26], [21, 31], [13, 31]], 0xffd890);
    b.poly([[17, 36], [21, 31], [13, 31]], 0xffd890);
    b.rect(0, 38, 34, 2, S2);
    b.outline();
  });
  // 귀환 표석
  g("fr_waystone", 18, 36, (b) => {
    b.rect(2, 30, 14, 6, 0x3a3440);
    b.rect(1, 33, 16, 3, 0x2a2430);
    b.poly([[4, 30], [3, 6], [9, 1], [15, 6], [14, 30]], 0x6a6478);
    b.poly([[5, 29], [5, 7], [9, 3], [9, 29]], 0x847e92);
    b.line(9, 9, 9, 24, 0x80f0ff);
    b.line(6, 13, 12, 13, 0x80f0ff);
    b.line(7, 19, 11, 19, 0x80f0ff);
    b.ring(9, 16, 3, 1, 0xc0ffff);
    b.outline();
  });
  // 드롭 빛기둥
  g("fr_beam", 8, 48, (b) => {
    for (let y = 0; y < 48; y++) b.rect(0, y, 8, 1, 0xffffff, Math.round(200 * (1 - y / 48)));
  });
}

// ── 런 시작 ─────────────────────────────────────────
// 상점에서 산 장비는 1회용: 탐험을 시작하면 장착한 것 하나씩 소모된다
function consumeLoadout(d) {
  const FREE = new Set(Object.values(STARTER).flat().filter((x) => x[1] === 0).map((x) => x[0]));
  const DEF = {}; // 기본템 채워 주기 없음 (2026-11-30)
  for (const k of Object.keys(d.equip)) {
    const id = d.equip[k];
    if (!id || FREE.has(id)) continue;
    const i = d.owned.indexOf(id);
    i >= 0 && d.owned.splice(i, 1);
    if (!d.owned.includes(id)) {
      const def = DEF[k];
      d.equip[k] = def && !Object.values(d.equip).includes(def) ? def : null;
    }
  }
  R.it.write();
}
let DG_NAMED = 0;
export function startRun(scene) {
  // 던전 이름: 구역 + 던전 종류
  if (!DG_NAMED) { DG_NAMED = 1; for (const z of Object.values(ZN.BY_ID)) if (z.kind === "dungeon" && !z.duel) z.name = `${ZN.zoneOfPocket(z).name} ${DG.DUNGEON_KIND[DG.dungeonKind(z.id.slice(2))]}`, (z.short = "던전"); }
  scene.frv = null;
  const d = sd();
  scene.frDuel = null;
  const duel = GF2.duelStart(scene);
  duel && (R.it.data.activeRun = null);
  const snap = (scene.frResume = duel ? null : d.snap ?? null);
  ZN.setOpenDungeons(GU.dgOpen(GU.state(d)).map((x) => x.zid));
  const mk = (id) => (id ? mkItem(id) : null);
  scene.fr = {
    equip: snap ? Object.fromEntries(SLOT_KEYS.map((k) => [k, unpackItem(snap.equip?.[k])])) : { weapon: mk(d.equip.weapon), s1: mk(d.equip.s1), s2: mk(d.equip.s2), magic: mk(d.equip.magic), armor: mk(d.equip.armor) },
    // 저장된 가방을 들고 나간다 (쓰러지면 잃는다 · 살아 돌아오면 그대로)
    bag: snap ? (snap.bag ?? []).map(unpackItem).filter(Boolean) : duel ? [] : (consumeLoadout(d), (() => {
      const b = (d.bag ?? []).map((k) => mkItem(k)).filter(Boolean);
      d.bag = [];
      R.it.write();
      return b;
    })()),
    bagMax: 50, // 알비온식 큰 가방 (5열 × 10줄 · 스크롤, 2026-11-29)
    stones: 0, // 융합석: 탐험 중 주워 살아 돌아오면 거점에 쌓인다 (융합은 거점 융합로에서만 · 2026-11-29)
    mana: 100,
    maxMana: 100,
    manaRegen: 5,
    charge: 0,
    hits: 0,
    pickups: [],
    mats: {},
    runSeed: snap?.runSeed ?? (Math.random() * 4294967295) >>> 0,
    dgSeen: [],
    zones: [],
    ents: [],
    chain: {},
    focus: 0,
    gearT: 0,
    restPending: 0,
    relicIds: [],
    react: new WeakMap(),
    auraCd: 0,
    dash: null,
    slam: null,
    found: 0,
    fused: 0,
    attr: { ...progOf().attr },
    sp: progOf().sp,
  };
  R.it.data.skillSlots = 3;
  if (snap) {
    Object.assign(scene.fr, { mats: snap.mats ?? {}, visited: snap.visited ?? {}, relicIds: snap.relicIds ?? [] });
    // 골드 · 처치 · 시간 이어 받기 (id는 새 것)
    for (const [k, v] of Object.entries(snap.run ?? {})) k !== "id" && (scene.run[k] = v);
  }
}
// ── 탐험 중 저장 (2026-12-02): 게임을 나갔다 와도 같은 자리 · 같은 짐으로 이어 한다 ──
//   3초마다, 그리고 창을 숨기거나 닫을 때 저장한다. 쓰러지거나 귀환하면 지운다 (쓰러진 벌은 그대로)
const packItem = (it) => (!it ? null : isStone(it) || LT.isLoot(it) ? { key: itemKey(it) } : { item: snapItem(it) });
let UNP = 0;
const unpackItem = (p) => (!p ? null : p.key ? mkItem(p.key) : p.item ? { ...JSON.parse(JSON.stringify(p.item)), uid: `sn_${Date.now().toString(36)}_${++UNP}` } : null);
export function dropSnap() {
  const d = sd();
  d.snap && ((d.snap = null), R.it.write());
}
export function saveSnap(sc, z0 = null) {
  const fr = sc?.fr, p = sc?.player;
  if (!fr || fr.hub || fr.settled || sc.frDuel || sc.dying || sc.cleaned || !p || p.dead || !sc.run) return;
  const d = sd(), old = d.snap, z = z0 ?? (sc.frLoad ? null : zoneOfPlayer(sc));
  const s = { equip: {}, bag: fr.bag.map(packItem), mats: fr.mats ?? {}, visited: fr.visited ?? {}, relicIds: fr.relicIds ?? [], runSeed: fr.runSeed, hp: p.hp, mana: fr.mana, at: Date.now() };
  for (const k of SLOT_KEYS) s.equip[k] = packItem(fr.equip[k]);
  s.run = {};
  for (const [k, v] of Object.entries(sc.run)) (typeof v === "number" || typeof v === "string" || typeof v === "boolean" || k === "bossIds" || k === "codex" || k === "msDists") && (s.run[k] = v);
  // 자리: 구역 안에서 땅을 밟고 있을 때만 새로 적는다
  if (z && (z0 || z.kind === "zone" || z.kind === "dungeon")) {
    s.zid = z.id;
    if (!z0 && p.body?.onGround) (s.tx = sc.world.gtx(p.x) - z.c0 * 32), (s.py = Math.round(p.body.y)), (s.face = p.facing);
    else if (old?.zid === z.id) (s.tx = old.tx), (s.py = old.py), (s.face = old.face);
  } else if (old) (s.zid = old.zid), (s.tx = old.tx), (s.py = old.py), (s.face = old.face);
  s.killed = [...(sc.killed ?? [])], s.bosses = [...(sc.bossDefeated ?? [])];
  // 연 상자와 남은 내용물
  s.chests = [...(sc.evm?.state ?? [])].filter(([, v]) => v?.opened).map(([k, v]) => [k, (v.contents ?? []).map(packItem)]);
  d.snap = s;
  R.it.touch();
}
// 저장된 탐험을 되살린다 (zoneBegin에서). 돌려주는 값 = 구역
function resumeRun(sc) {
  const s = sc.frResume, z = s && ZN.BY_ID[s.zid];
  if (!z) return null;
  for (const k of s.killed ?? []) sc.killed.add(k);
  for (const k of s.bosses ?? []) sc.bossDefeated.add(k);
  for (const [k, list] of s.chests ?? []) Object.assign(sc.evm.st(k), { opened: !0, contents: list.map(unpackItem) });
  const p = sc.player;
  s.hp > 0 && (p.hp = Math.max(1, Math.min(p.maxHp, s.hp)));
  s.mana != null && (sc.fr.mana = s.mana);
  return z;
}
export function applyLoadout(scene) {
  if (scene.fr?.hub) return hubSync(scene);
  const p = scene.player;
  if (!p) return;
  const keep = p.skills.cds.slice();
  p.applyStats(stats(scene));
  for (let i = 0; i < 3; i++) p.skills.cds[i] = Math.min(keep[i] ?? 0, p.skills.maxCds[i]);
}

// ── 피격 보정 (방어구) ─────────────────────────────
export function hurtMod(player, S, C) {
  const sc = player.host;
  sc && (sc.frLastHurt = sc.time?.now ?? 0); // 귀환: 맞은 뒤 4초는 전투 중
  sc && noteHurt(sc, S, C); // 사망 화면: 받은 피해 기록
  const fr = sc?.fr;
  if (!fr) return C;
  const fx = fr.afx ?? {};
  fx.dmgRed && (C *= 1 - Math.min(0.6, fx.dmgRed));
  !S.melee && fx.projRed && (C *= 1 - fx.projRed);
  if (!1) {
    C *= 1 - Math.min(0.9, fx.block);
    sc.fx.burst("spark", player.cx + player.facing * 8, player.cy, 6, 0xd0e0ff);
    fx.blockStun && S.attacker && !S.attacker.dead && S.attacker.statuses.apply({ type: "stun", chance: 1, dur: 0.8 }, 0);
  }
  fx.dodge && Math.random() < fx.dodge && ((C = 0), sc.fx.text(player.cx, player.body.y - 34, "회피", "#c8ffe0"));
  C = guardHurt(sc, player, S, C);
  C = SP.hurtHook(sc, player, S, C);
  fx.manaOnHurt && (fr.mana = Math.min(fr.maxMana, fr.mana + fx.manaOnHurt));
  fx.lowHpDef && player.hp < player.maxHp * 0.3 && (C *= 1 - fx.lowHpDef * 0.5);
  fx.iceArmor && Math.random() < 0.3 && player.buff("dmgReduce", 3, 0.4, "shield", "얼음 갑옷");
  // 마법 갑옷: 피격 시 마법 발동
  const a = fr.equip.armor;
  if (a && (a.cat === "MA" || (a.legend && a.kind === "armor")) && fr.auraCd <= 0) {
    fr.auraCd = 4;
    a.legend && LFX.cast(sc, a, { impact: (x, y) => VFX.impact(sc, a.el, x, y, 1.6) });
    const mid = [a.primary, a.secondary, a.third].find((x) => IT.BASE[x]?.kind === "magic");
    mid && payAt(sc, a, a.el, [VFX.payloadOf(mid)], player.cx, player.cy, 1.2, 0.9);
  }
  C = PK.hurt(sc, player, C, S);
  C = GF2.duelHurt(sc, player, C);
  return C;
}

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
  fr.windup = { t: 0, w, S, T: { ...T }, sk, col, big: RAR_I[rar] >= 3, g: sc.add.graphics().setDepth(12), fxT: 0 };
  p.castT = w + 0.05;
  p.castSlow = 0.5;
  R.j.play("magic", 0.5);
}
export function windupTick(sc, dt) {
  const W = sc.fr?.windup;
  if (!W) return;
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
      if (p.hp <= mana * 0.5) return void (sc.fx.text(p.cx, p.body.y - 34, "체력 부족", "#ff6060"), R.j.play("error"));
      p.hp -= Math.round(mana * 0.5);
    } else {
      if (fr.mana < mana) return void (sc.fx.text(p.cx, p.body.y - 34, "마나 부족", "#80b0ff"), R.j.play("error"));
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
export function castBody(sc, it, opts, prim = it.tier === 0 ? it.id : it.primary, dir = sc.player.facing) {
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
function params(sc, it, dmg, extra = {}) {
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
function targetsIn(sc, x, y, r, set) {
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
function targetsRect(sc, x0, x1, y0, y1, set) {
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
function nearest(sc, x, y, r, n = 1, exclude) {
  const arr = sc
    .targets()
    .filter((t) => !t.dead && t.kind !== "object" && (!exclude || !exclude.has(t)))
    .map((t) => [t, dist2(t.body.x, t.body.y - t.body.h / 2, x, y)])
    .filter((a) => a[1] <= r)
    .sort((a, b) => a[1] - b[1]);
  return arr.slice(0, n).map((a) => a[0]);
}
const tc = (t) => [t.body.x, t.body.y - t.body.h / 2];
function hit(sc, t, it, dmg, extra) {
  return sc.hitTarget(t, params(sc, it, dmg, { dir: t.body.x < sc.player.cx ? -1 : 1, ...extra }));
}
function groundY(sc, x, y) {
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
function flashLine(sc, x0, y0, x1, y1, color, w = 6, dur = 220) {
  VFX.beam(sc, x0, y0, x1, y1, PFX.pal5Of(color), w, dur);
}
function skyPillar(sc, x, y, color, w = 14, dur = 380) {
  // 가장 밝은 단계를 빼고 한 단계 어둡게 (흰 기둥으로 보이지 않게) · 높이 220
  VFX.pillar(sc, x, y, PFX.pal5Of(color).slice(1), w, dur, 220);
}
function ringFx(sc, x, y, r, color, dur = 360) {
  VFX.ring(sc, x, y, r, color, dur);
}
function trackGfx(sc, g) {
  sc.fr && sc.fr.ents.push({ gfx: g, life: 2, kind: "gfx" });
}
// 속성 도트 터짐 (② 2-7): 섞인 속성은 전용 터짐 · 순수/기본은 그 속성 · 없으면 물리. n = 옛 빛 알갱이 수 → 크기 단계
function elBurst(sc, el, size, x, y) {
  const E = el ? IT.ELEMS[el] : null, k = E?.base ?? E?.parts?.[0] ?? el;
  return el && PFX.MIX[el] ? PFX.playMix(sc, el, size, x, y) : PFX.play(sc, k && PFX.PAL5[k] ? k : "phys", "burst", size, x, y);
}
function burstEl(sc, x, y, el, n = 12) {
  elBurst(sc, el, n >= 30 ? 2 : n >= 12 ? 1 : 0, x, y);
}

// ── 동작 ─────────────────────────────────────────────
// 마법 시전 (vfx 모듈)
export function magicCast(sc, ids, it, o = {}) {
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
function makeK(sc, it, o, isMagic) {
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
    sc, p, it, el, B, ang: o.ang, size: 1 + (cm.size ?? 0), pays: [], payAt: () => {}, spec: o.spec ?? null,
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
      Object.assign(e, { kind: "fx", t: e.dur });
      sc.fr.ents.push(e);
    },
    clearProj: (a, b, c, d) => clearEnemyProj(sc, a, b, c, d),
    snd: (k, v) => R.j.play(k, v),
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
function applyMods(sc, t, M, d, B) {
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
function payAt(sc, it, el, keys, x, y, s, mult = 0.6) {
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
  const size = 1 + (cm.size ?? 0);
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
        R.j.play("swing", 1.1);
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
      R.j.play("dash");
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
      R.j.play("jump");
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
      R.j.play("swingHeavy");
      fx.shake(2);
      break;
    }
    case "wave": {
      // S05 반월참: 위에서 아래로 크게 그은 칼빛이 초승달 검기로 떨어져 날아간다 · 지나간 땅에 긁힌 자국 · 뒤로 옅은 초승달 둘
      HERO.skPose(p, [["h2", 1, 0.05], ["h2", 3, 0.14], ["h2", 5, 0.12]]);
      SKF.slash(sc, p.cx + dir * 4, p.cy - 4, 26, dir > 0 ? -1.6 : Math.PI + 1.6, dir > 0 ? 1.3 : Math.PI - 1.3, { el, w: 8, d: 0.24 });
      const qs = shoot(SKF.moonTex(sc, el), 430, ang0, a.p, { pierce: 99, scale: 1.05, life: 1.1, trail: 0, noTint: 1 });
      for (const q of qs) SKF.moonTrail(sc, q, el, (x, y) => groundY(sc, x, y));
      R.j.play("swingHeavy");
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
        i % 2 === 0 && R.j.play("swing", 1.3);
        ++i < a.n && sc.time.delayedCall(dt, tick);
      };
      tick();
      break;
    }
    case "tele": {
      // S07 그림자 걸음: 선 자리에 검은 잔상이 조각나 흩어지고, 땅을 따라 그림자 줄이 이어진 뒤 적 뒤에서 나타나 벤다
      const t = nearest(sc, p.cx, p.cy, 240)[0];
      const shade = el ? SKF.palOf(sc, el) : SKF.SHADE;
      const ox = p.body.x, oy = p.body.y;
      SKF.ghost(sc, p, ox, oy, { tint: shade[3], a: 0.85, d: 0.4, shards: 10, pal: shade });
      if (t) {
        const s = t.body.x > p.cx ? 1 : -1;
        const nx = t.body.x + s * (t.body.w / 2 + 10);
        sc.collider.solidAtPx(nx, t.body.y - 8) || ((p.body.x = nx), (p.body.y = Math.min(p.body.y, t.body.y)));
        p.facing = -s;
        SKF.cut(sc, ox, oy - 1, p.body.x, p.body.y - 1, { pal: shade, w: 2, d: 0.32, back: 1, reveal: 0.2 });
        HERO.skPose(p, [["h2", 3, 0.16], ["h2", 5, 0.14]]);
        H(t, a.p, { stagger: 0.6, knock: 160, dir: -s });
        const [tx, ty] = tc(t);
        SKF.slash(sc, tx, ty, 24, s > 0 ? Math.PI + 2.3 : -2.3, s > 0 ? Math.PI - 0.9 : 0.9, { pal: shade, w: 7, d: 0.26 });
        SKF.ghost(sc, p, p.body.x + s * 8, p.body.y, { tint: shade[2], a: 0.5, d: 0.2, slide: -s * 8 });
      }
      p.iframes = Math.max(p.iframes, 0.3);
      R.j.play("dash");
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
        R.j.play("crit");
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
        for (const t of targetsIn(sc, p.cx + f * 20, p.cy + 8, 44 * size)) H(t, a.p, { knock: 200, stagger: 0.5 });
        R.j.play("swingHeavy");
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
            R.j.play("hit");
          },
        });
      }
      R.j.play("swing");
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
      R.j.play("buff");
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
      R.j.play("buff");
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
      R.j.play("thud");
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
      R.j.play("shoot");
      break;
    }
    case "beam": {
      // S18 관통 사격: 버텨 서서 날 끝(활 끝)에 빛 알갱이가 빨려 들고 → 너덜한 가장자리의 굵은 빛줄기 · 반동으로 뒤로 밀리며 흙이 밀림
      p.body.vx = 0;
      HERO.skPose(p, [["ch", 0, 0.15], ["ch", 2, Math.max(0.05, a.aim - 0.13)], ["rl", 0, 0.1], ["rl", 1, 0.3]]);
      SKF.gather(sc, tip, a.aim, { el });
      R.j.play("charge");
      sc.time.delayedCall(a.aim * 1000, () => {
        if (p.dead) return;
        const c = tip(), y = p.cy - 4,
          x1 = p.cx + p.facing * 640;
        SKF.beam(sc, c.x, y, x1, { el, h: 12, d: 0.42 });
        for (const t of targetsRect(sc, p.cx, x1, y - 18, y + 24)) H(t, a.p, { knock: 220, stagger: 0.6, heavy: !0 });
        p.body.vx = -p.facing * 140;
        p.body.onGround && SKF.dust(sc, p.cx, p.body.y, 5, { dir: -p.facing, sp: 1.3 });
        fx.shake(4);
        R.j.play("lightning");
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
      R.j.play("click");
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
        R.j.play("crit");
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
        R.j.play("swing", 1.3);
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
      R.j.play("swing");
      break;
    }
    case "gear":
      // B08 멈추지 않는 톱니: 몸 뒤에서 놋쇠 톱니 둘이 맞물려 돈다
      sc.fr.gearT = a.dur;
      HERO.skPose(p, [["up", 0, 0.3]]);
      SKF.aura(sc, p, a.dur, "gear");
      R.j.play("buff");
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
      R.j.play("magic");
      break;
    }
    case "orbit": {
      const orbs = [];
      for (let i = 0; i < a.n; i++) orbs.push(sc.add.sprite(p.cx, p.cy, "p_orb").play("p_orb_anim").setTint(col).setDepth(26).setBlendMode(R.zt.BlendModes.ADD).setScale(1.1 * size));
      sc.fr.ents.push({ kind: "orbit", orbs, t: a.dur, ang: 0, it, el, dmg: B * a.p, cd: new Map(), r: 40 * size });
      R.j.play("buff");
      break;
    }
    case "stream": {
      let i = 0;
      const tick = () => {
        if (p.dead) return;
        const x1 = p.cx + p.facing * a.w * size;
        for (let k = 0; k < 3; k++) {
          const s = sc.add.sprite(p.cx + p.facing * 10, p.cy - 2, "flame").setDepth(27).setBlendMode(R.zt.BlendModes.ADD).setTint(col).play("flame_anim");
          sc.tweens.add({ targets: s, x: p.cx + p.facing * rnd(a.w * 0.5, a.w) * size, y: p.cy - 2 + rnd(-16, 12), scale: rnd(1.2, 2), alpha: 0, duration: 380, onComplete: () => s.destroy() });
          trackGfx(sc, s);
        }
        for (const t of targetsRect(sc, p.cx, x1, p.body.y - 34, p.body.y + 8)) H(t, a.p, { knock: 20, stagger: 0.05, noCrit: !0 });
        ++i < a.n && sc.time.delayedCall((a.dur * 1000) / a.n, tick);
      };
      tick();
      R.j.play("magic");
      break;
    }
    case "meteor": {
      const t = nearest(sc, p.cx + dir * 120, p.cy, 360)[0];
      const tx = t ? t.body.x : p.cx + dir * 150;
      const ty = groundY(sc, tx, (t ? t.body.y : p.body.y) - 10);
      const warn = sc.add.ellipse(tx, ty, a.r * 2 * size, 10, col, 0.35).setDepth(9);
      trackGfx(sc, warn);
      sc.tweens.add({ targets: warn, alpha: 0.7, duration: 150, yoyo: !0, repeat: 3 });
      const m = sc.add.sprite(tx - 120, ty - 320, "p_orb").play("p_orb_anim").setTint(col).setScale(3.2 * size).setDepth(30).setBlendMode(R.zt.BlendModes.ADD);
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
      R.j.play("magic");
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
      R.j.play(a.big ? "explosion" : el === "ice" ? "ice" : "magic");
      break;
    }
    case "wall": {
      const x = p.cx + dir * 34;
      const y = groundY(sc, x, p.body.y - 4);
      addZone(sc, { kind: "wall", x, y, r: 16, t: a.dur, it, el, dmg: B * a.p, tick: 0.5, h: 54 });
      SKF.spike(sc, x - 6, y, 22, { ice: !0 }), SKF.spike(sc, x + 7, y, 15, { ice: !0 });
      R.j.play("ice");
      break;
    }
    case "slowOrb": {
      const s = sc.add.sprite(p.cx + dir * 12, p.cy - 4, "p_orb").play("p_orb_anim").setTint(col).setScale(1.8 * size).setDepth(26).setBlendMode(R.zt.BlendModes.ADD);
      sc.fr.ents.push({ kind: "mover", s, vx: dir * 110, vy: 0, t: a.dur, it, el, dmg: B * a.p, tick: 0, every: a.dur / a.n, r: 46 * size, pull: 0 });
      R.j.play("magic");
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
          R.j.play("lightning");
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
      R.j.play("lightning");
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
      R.j.play("magic");
      break;
    }
    case "tornado": {
      const s = sc.add.sprite(p.cx + dir * 20, p.body.y - 18, "fx_spin").setScale(1.6 * size, 2.2 * size).setTint(col).setDepth(26).setBlendMode(R.zt.BlendModes.ADD);
      sc.fr.ents.push({ kind: "mover", s, vx: dir * 120, vy: 0, t: a.dur, it, el, dmg: B * a.p, tick: 0, every: a.dur / a.n, r: 40 * size, pull: 160, spin: 1, ground: 1 });
      R.j.play("magic");
      break;
    }
    case "gust": {
      const x1 = p.cx + dir * a.w * size;
      for (const t of targetsRect(sc, p.cx, x1, p.body.y - 50, p.body.y + 8)) H(t, a.p, { knock: 560, knockUp: 120, stagger: 0.5 });
      clearEnemyProj(sc, p.cx, x1, p.body.y - 60, p.body.y + 10);
      for (let k = 0; k < 10; k++) sc.fx.burst("dust", p.cx + dir * rnd(10, a.w), p.cy + rnd(-20, 10), 1, col);
      fx.anim("fx_spin", p.cx + dir * 40, p.cy, { scale: 1.4, tint: col, blend: !0 });
      R.j.play("dash");
      break;
    }
    case "updraft":
      p.body.vy = -560;
      for (const t of targetsIn(sc, p.cx, p.body.y, a.r * size)) H(t, a.p, { knockUp: 380, knock: 20 });
      fx.anim("fx_spin", p.cx, p.body.y - 10, { scale: 1.6, tint: col, blend: !0 });
      fx.burst("dust", p.cx, p.body.y, 12, col);
      R.j.play("jump");
      break;
    case "boulder":
      sc.projectiles.spawn(projOpts(a.spr, 300, { gravity: 600, life: 2.4, aoe: 36 * size, pierce: 2 }), p.cx, p.cy - 8, ang0 - dir * 0.45 * (dir > 0 ? 1 : -1), "player", { hit: P(a.p, ex) }, { scale: 1.4 * size, tint: el && el !== "earth" ? col : void 0 });
      R.j.play("swingHeavy");
      break;
    case "quake": {
      for (const t of targetsRect(sc, p.cx - 330, p.cx + 330, p.body.y - 140, p.body.y + 120)) t.def?.flying || H(t, a.p, { knockUp: 200, stagger: 0.6, frStacks: a.stacks });
      for (let k = 0; k < 10; k++) sc.fx.burst("chunk", p.cx + rnd(-300, 300), p.body.y, 3, 0x9a8060);
      fx.shake(8, 400);
      SKF.shock(sc, p.cx, p.body.y, 80, { d: 0.45 });
      R.j.play("explosion");
      break;
    }
    case "grab": {
      const t = nearest(sc, p.cx, p.cy, 280)[0];
      if (t) {
        fx.anim("vine", t.body.x, t.body.y - 12, { scale: 1.4, tint: col, depth: 24 });
        t.statuses.apply({ type: "stun", chance: 1, dur: a.dur }, 0);
        H(t, a.p, { knock: 0 });
      }
      R.j.play("thud");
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
        sc.fx.text(x, t.body.y - t.body.h - 10, a.curse ? "저주" : "부패", elCss(el));
      }
      R.j.play("magic");
      break;
    }
    case "healLight":
      p.heal(p.maxHp * a.p);
      p.statuses.clear("poison");
      p.statuses.clear("burn");
      for (const t of targetsIn(sc, p.cx, p.cy, 130)) applyEl(sc, t, "light", B, 1);
      skyPillar(sc, p.cx, p.body.y, 0xfff4b0, 18, 500);
      fx.burst("rise", p.cx, p.cy, 24, 0xfff4b0);
      R.j.play("heal");
      break;
    case "flash":
      SKF.dim(sc, 0.4, 260); // 빛은 화면을 하얗게 하지 않는다 — 어둡게 하고 빛살만 남김
      for (const t of targetsRect(sc, sc.cameras.main.scrollX, sc.cameras.main.scrollX + R.ot, -9999, 9999)) (t.statuses.apply({ type: "stun", chance: 1, dur: a.stun }, 0), H(t, a.p, { knock: 0 }));
      R.j.play("levelup");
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
          R.j.play("lightning", 0.8);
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
          const s = sc.add.image(x + rnd(-8, 8), y + rnd(-8, 8), "px1").setTint(col).setScale(2).setDepth(27).setBlendMode(R.zt.BlendModes.ADD);
          sc.tweens.add({ targets: s, x: p.cx, y: p.cy, duration: 300 + k * 40, ease: "Quad.easeIn", onComplete: () => s.destroy() });
          trackGfx(sc, s);
        }
        flashLine(sc, p.cx, p.cy, x, y, col, 3, 300);
      }
      R.j.play("magic");
      break;
    }
    case "vortex": {
      const t = nearest(sc, p.cx + dir * 110, p.cy, 260)[0];
      const [x, y] = t ? tc(t) : [p.cx + dir * 110, p.cy - 10];
      addZone(sc, { kind: "vortex", x, y, r: a.r * size, t: a.dur, it, el, dmg: B * a.p, tick: a.dur / a.n, pull: 220 });
      R.j.play("magic");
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
  R.j.play("block");
}
function boom(sc, x, y, r, dmg, el, it, scale = 1) {
  el ? burstEl(sc, x, y, el, r > 40 ? 40 : 14) : PFX.play(sc, "fire", "burst", r > 40 ? 2 : 1, x, y);
  ringFx(sc, x, y, r, el ? elColor(el) : 0xffb060, 360);
  SKF.dust(sc, x, groundY(sc, x, y), 6, { sp: 1.2 });
  sc.fx.shake(Math.min(6, 2 + scale));
  R.j.play("explosion", 0.8);
  for (const t of targetsIn(sc, x, y, r)) sc.hitTarget(t, params(sc, it, dmg, { el, dir: t.body.x < x ? -1 : 1, knock: 240, stagger: 0.5, source: "aoe" }));
}
function clearEnemyProj(sc, x0, x1, y0, y1) {
  const a = Math.min(x0, x1),
    b = Math.max(x0, x1);
  for (const q of sc.projectiles.list) q.active && q.owner === "enemy" && q.x > a && q.x < b && q.y > y0 && q.y < y1 && sc.projectiles.kill(q);
}
function spirit(sc, x, y, el) {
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

// ── 지대 ─────────────────────────────────────────────
function addZone(sc, z) {
  // ② 2-6: 장판은 보통 섞기 도트로 — 빛 더하기 그래픽이 적 위에 겹쳐 적이 하얗게 뜨던 것을 없앰
  z.g = sc.add.graphics().setDepth(z.kind === "cloud" || z.kind === "vortex" ? 26 : 9);
  z.seed = Math.random() * 99;
  // 웅덩이 · 불 장판: 속성 도트 장판(pfx.js field, 8장 반복)을 너비만큼 이어 깐다
  if ((z.kind === "pool" || z.kind === "fire") && z.el) {
    const sz = z.r > 70 ? 2 : z.r > 36 ? 1 : 0, W = [28, 48, 76][sz], n = Math.max(1, Math.round((z.r * 2) / (W * 0.82)));
    z.fx = [...Array(n)].map((_, i) => PFX.play(sc, VFX.pfxEl(z.el), "field", sz, z.x, z.y, { depth: 9.8, dur: 999, flip: i % 2 === 1 }));
    z.fx.forEach((sp, i) => (sp.__dx = (i - (n - 1) / 2) * W * 0.82));
    z.g.once("destroy", () => z.fx.forEach((sp) => sp.destroy()));
  }
  z.life = z.t;
  z.tk = 0;
  z.hits = new Set();
  sc.fr.zones.push(z);
}
function drawZone(sc, z, T) {
  const g = z.g;
  const c = z.el ? elColor(z.el) : 0xd0d0d0;
  const fade = Math.min(1, z.t / 0.4) * Math.min(1, (z.life - z.t) / 0.2 + 0.3);
  g.clear();
  const P = z.el ? VFX.pal5(z.el) : [0xe8e8e8, 0xc8c8c8, 0x9a9a9a, 0x6a6a6a, 0x3a3a3a], RR = Math.round, h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + z.seed * 7.3) * 43758.5; return v - Math.floor(v); };
  switch (z.kind) {
    case "pool":
    case "fire":
      // 도트 장판 (addZone에서 깐 것) — 자리 · 옅어짐만
      z.fx?.forEach((sp) => sp.setPosition(RR(z.x + sp.__dx), RR(z.y + 1)).setAlpha(fade));
      z.fx || g.fillStyle(P[3], 0.7 * fade).fillRect(RR(z.x - z.r), RR(z.y - 2), RR(z.r * 2), 2);
      break;
    case "cloud": {
      // 도트 구름: 2칸 덩이를 성기게(밀도 35%) — 적 몸동작이 비쳐 보이게. 위는 밝은 색 · 아래는 짙은 색, 천천히 흐름
      const rx = z.r, ry = z.r * 0.55, dx = T * 6, step = 2;
      for (let y = -ry; y <= ry; y += step) for (let x = -rx; x <= rx; x += step) {
        const q = (x / rx) ** 2 + (y / ry) ** 2;
        if (q > 1) continue;
        const i = Math.floor((x + dx) / 6), j = Math.floor(y / 6), n = h(i, j) * 0.6 + h(Math.floor((x + dx) / 2), Math.floor(y / 2)) * 0.4;
        if (n < 0.62 + q * 0.3) continue;
        g.fillStyle(y < -ry * 0.3 ? P[1] : y < ry * 0.3 ? P[2] : P[3], (0.75 - q * 0.35) * fade).fillRect(RR(z.x + x), RR(z.y + y), step, step);
      }
      if (z.float) {
        g.fillStyle(P[4], fade).fillRect(RR(z.x) - 4, RR(z.y) - 3, 8, 6).fillRect(RR(z.x) - 3, RR(z.y) - 4, 6, 8);
        g.fillStyle(P[2], fade).fillRect(RR(z.x) - 3, RR(z.y) - 2, 6, 4).fillRect(RR(z.x) - 2, RR(z.y) - 3, 4, 6);
        g.fillStyle(P[0], fade).fillRect(RR(z.x) - 1, RR(z.y) - 2, 2, 2);
      }
      break;
    }
    case "vortex": {
      // 점선 고리 셋이 안으로 조여듦 + 검은 심
      for (let k = 0; k < 3; k++) {
        const r = z.r * (1 - ((T * 1.4 + k / 3) % 1)), n = Math.max(8, Math.round(r * 0.7));
        for (let i = 0; i < n; i += 2) { const a = (i / n) * Math.PI * 2 + T * 3; g.fillStyle(k ? P[2] : P[1], fade).fillRect(RR(z.x + Math.cos(a) * r), RR(z.y + Math.sin(a) * r * 0.7), 2, 1); }
      }
      g.fillStyle(P[4], fade).fillRect(RR(z.x) - 5, RR(z.y) - 4, 10, 8).fillRect(RR(z.x) - 4, RR(z.y) - 5, 8, 10);
      g.fillStyle(0x08060c, fade).fillRect(RR(z.x) - 3, RR(z.y) - 3, 6, 6);
      break;
    }
    case "wall":
      break; // 빙벽은 그림(vt_icewall)이 있다 — 겹쳐 그리던 빛 막대는 뺌
    case "trap":
      // 쇠 덫 (skillfx.js drawTrap): 펼친 이빨 → 밟으면 턱이 서며 맞물림
      g.blendMode !== 0 && g.setBlendMode(0);
      z.shutAt != null && (z.shutT = (T - z.shutAt) * 14);
      SKF.drawTrap(g, z, T, z.el ? SKF.palOf(sc, z.el) : null);
      break;
  }
}
const p0 = (sc) => sc.player;
function updateZones(sc, dt) {
  const fr = sc.fr;
  const T = sc.time.now / 1000;
  for (let i = fr.zones.length - 1; i >= 0; i--) {
    const z = fr.zones[i];
    z.t -= dt;
    z.tk -= dt;
    drawZone(sc, z, T);
    if (z.kind === "wall") clearEnemyProj(sc, z.x - 12, z.x + 12, z.y - z.h, z.y + 4);
    if (z.pull) for (const t of targetsIn(sc, z.x, z.y, z.r * 1.5)) t.kind !== "boss" && (t.body.vx += Math.sign(z.x - t.body.x) * z.pull * dt * 8);
    if (z.kind === "trap") {
      if (z.armed !== !1) {
        const ts = targetsIn(sc, z.x, z.y - 6, z.r);
        if (ts.length) {
          z.armed = !1;
          z.t = Math.min(z.t, 0.6);
          const hit40 = targetsIn(sc, z.x, z.y - 6, 40);
          for (const t of hit40) (t.statuses.apply({ type: "stun", chance: 1, dur: z.stunDur ?? 2 }, 0), sc.hitTarget(t, params(sc, z.it, z.dmg, { el: z.el, knock: 0 })));
          z.onTrigger?.(z, hit40);
          z.shutAt = T;
          HF.spawnBits(sc, z.x, z.y - 4, -Math.PI / 2, 0.9, HF.MB.armor.sparks, 6, { spark: 1 });
          SKF.dust(sc, z.x, z.y, 4, { size: 0.8 });
          SKF.elBurst(sc, z.el, z.x, z.y - 8, 0);
          R.j.play("thud");
        }
      }
    } else if (z.tk <= 0) {
      z.tk = z.tick;
      const ts = targetsIn(sc, z.x, z.y - (z.kind === "pool" ? 8 : 0), z.r);
      for (const t of ts) {
        z.slow && t.statuses.apply({ type: "chill", chance: 1, dur: 1, power: 0.5 }, 0);
        z.dmg > 0 && sc.hitTarget(t, params(sc, z.it, z.dmg, { el: z.el, knock: 0, stagger: 0.05, noCrit: !0, source: "aoe" }));
      }
      z.heal && Math.abs(p0(sc).cx - z.x) < z.r && Math.abs(p0(sc).body.y - (z.kind === "pool" ? z.y : z.y + 20)) < Math.max(40, z.r * 0.8) && p0(sc).heal(p0(sc).maxHp * z.heal, !1);
      z.onTick?.(z, ts);
    }
    z.onFrame?.(z, dt);
    if (Math.random() < dt * 14) {
      const px = z.x + (Math.random() - 0.5) * z.r * 1.6;
      z.kind === "pool" && (VFX.puff(sc, Math.random() < 0.5 ? "bubble" : "mist", z.el, px, z.y - 4, 1), Math.random() < 0.3 && VFX.puff(sc, "flame", z.el, px, z.y - 2, 1));
      z.kind === "cloud" && VFX.puff(sc, "mist", z.el, px, z.y + (Math.random() - 0.5) * z.r, 2);
      z.kind === "vortex" && VFX.puff(sc, "wisp", z.el, px, z.y, 1);
    }
    if (z.t <= 0) (z.g.destroy(), z.onEnd?.(), fr.zones.splice(i, 1));
  }
}
function updateEnts(sc, dt) {
  const fr = sc.fr;
  const p = sc.player;
  for (let i = fr.ents.length - 1; i >= 0; i--) {
    const e = fr.ents[i];
    if (e.kind === "gfx") {
      e.life -= dt;
      (e.life <= 0 || !e.gfx.active) && fr.ents.splice(i, 1);
      continue;
    }
    e.t -= dt;
    if (e.kind === "orbit") {
      e.ang += dt * 5;
      e.orbs.forEach((s, k) => {
        const a = e.ang + (k / e.orbs.length) * Math.PI * 2;
        const x = p.cx + Math.cos(a) * e.r,
          y = p.cy + Math.sin(a) * e.r * 0.8;
        s.setPosition(x, y);
        for (const t of targetsIn(sc, x, y, 10)) {
          if ((e.cd.get(t) ?? 0) > 0) continue;
          e.cd.set(t, 0.4);
          sc.hitTarget(t, params(sc, e.it, e.dmg, { el: e.el, knock: 80, stagger: 0.15, dir: t.body.x < p.cx ? -1 : 1 }));
        }
      });
      for (const [k, v] of e.cd) e.cd.set(k, v - dt);
      if (e.t <= 0) {
        e.orbs.forEach((s) => s.destroy());
        fr.ents.splice(i, 1);
      }
      continue;
    }
    if (e.kind === "fx") {
      e.upd?.(e, dt);
      e.t <= 0 && (e.end?.(e), fr.ents.splice(i, 1));
      continue;
    }
    if (e.kind === "mover") {
      e.s.x += e.vx * dt;
      if (e.ground) {
        const y = groundY(sc, e.s.x, e.s.y);
        e.s.y += (y - 18 - e.s.y) * Math.min(1, dt * 8);
      }
      e.spin && (e.s.rotation += dt * 14);
      e.tick -= dt;
      if (e.pull) for (const t of targetsIn(sc, e.s.x, e.s.y, e.r * 1.6)) t.kind !== "boss" && (t.body.vx += Math.sign(e.s.x - t.body.x) * e.pull * dt * 6);
      if (e.tick <= 0) {
        e.tick = e.every;
        for (const t of targetsIn(sc, e.s.x, e.s.y, e.r)) sc.hitTarget(t, params(sc, e.it, e.dmg, { el: e.el, knock: 30, stagger: 0.1, noCrit: !0, source: "aoe", dir: t.body.x < e.s.x ? -1 : 1 }));
        elBurst(sc, e.el, 0, e.s.x, e.s.y);
      }
      if (e.t <= 0) {
        sc.tweens.add({ targets: e.s, alpha: 0, scale: 0.2, duration: 200, onComplete: () => e.s.destroy() });
        fr.ents.splice(i, 1);
      }
    }
  }
}

// ── 매 프레임 ───────────────────────────────────────
export function update(sc, dt) {
  sc._frSkyZone = (zoneOfPlayer(sc)?.y ?? 0) < 0;
  const fr = sc.fr;
  if (!fr || !sc.player) return;
  const p = sc.player;
  recallTick(sc, dt);
  oxygenTick(sc, dt);
  windupTick(sc, dt);
  PK.update(sc, dt);
  GF2.update(sc, dt);
  FOES.updateZones(sc, dt);
  TEN.update(sc, dt, R); // 긴박감: 전투 북 · 체력 30% 가장자리 어둠 · 심장
  // 중간 보스 등장 알림
  for (const e of sc.enemies)
    if (e.opts?.midBoss && !e.dead && !e._announced && Math.abs(e.cx - p.cx) < 300 && Math.abs(e.body.y - p.body.y) < 160) {
      e._announced = !0;
      e.aggro = !0;
      sc.hud?.()?.banner("중간 보스", `${e.def.name} · 쓰러뜨리면 많은 아이템을 얻는다`, "#ff7060");
      sc.cameras.main.shake(300, 0.006);
      R.j.play("bossRoar");
    }
  skillTick(sc, dt);
  updateZones(sc, dt);
  VFX.updateVfx(sc, dt);
  ATMO.update(sc, dt);
  const naSrc = natAnimSrc(sc);
  NATANIM.update(sc, dt, naSrc);
  REACT.update(sc, dt, naSrc && { ...naSrc, z: zoneOfPlayer(sc) }); // ⑤ 5-1 긴 풀 · 매단 것 흔들림
  SHADOWS.update(sc, dt, naSrc); // ⑤ 5-6 동적 그림자
  SCAPE.farLandmark?.(sc, naSrc); // ⑥ 6-5 먼 겹 랜드마크
  DEV.update(sc, dt, devSrc(sc));
  BR.update(sc, dt, bossSrc(sc)); // ④ 보스 방 문 (devices가 dyn을 비운 뒤에 문을 넣는다)
  R.j.setSpace && R.j.setSpace(audioSpace(sc));
  // 소리 1단계: 듣는 자리 = 카메라 가운데, 구역 음원 묶음
  if (R.j.samp) {
    const cm = sc.cameras.main, zv = cm.width / cm.zoom;
    R.j.samp.setListener(cm.scrollX + zv / 2, cm.scrollY + cm.height / cm.zoom / 2, zv / 2);
    const zid = zoneOfPlayer(sc)?.id ?? "none";
    R.j.samp.useZone("z_" + zid);
    sc._sndZone = zid;
    sc._sndOx = naSrc?.ox ?? 0;
    SND.step(sc, dt); // 소리 5단계: 발소리 · 착지 · 헤엄
    SND.world(sc, dt); // 비 · 바람 · 천둥 · 횃불
  }
  updateEnts(sc, dt);
  updatePickups(sc, dt);
  LOOK.update(sc, dt);
}
// 기술·마법이 이어지는 동안 매 프레임 할 일 (탐험 · 거점 공통)
function skillTick(sc, dt) {
  const fr = sc.fr, p = sc.player;
  fr.mana = Math.min(fr.maxMana, fr.mana + fr.manaRegen * dt);
  fr.auraCd -= dt;
  fr.emCd = (fr.emCd ?? 0) - dt;
  for (const k in fr.chain) {
    const c = fr.chain[k];
    if (c && (c.t -= dt) <= 0) {
      fr.chain[k] = null;
      const sk = p.skills;
      ((sk.maxCds[k] = c.full), (sk.cds[k] = c.full));
    }
  }
  // 스킬 자세 시간 (hero.js skPose) · 회전베기의 돌아섬
  if (p.skPose && (p.skPose.t += dt) >= p.skPose.T) p.skPose = null;
  if (p.skSpin) {
    const s = p.skSpin;
    s.e += dt;
    p.facing = Math.floor(s.e / s.per) % 2 ? -s.f0 : s.f0;
    s.e >= s.t && ((p.facing = s.f0), (p.skSpin = null));
  }
  if (fr.gearT > 0) {
    fr.gearT -= dt;
    for (let i = 0; i < 3; i++) p.skills.cds[i] = Math.max(0, p.skills.cds[i] - dt * 2);
  }
  if (fr.parry) {
    fr.parry.t -= dt;
    if (p.hp < fr.parry.hpAt || p._frParried) {
      p._frParried = !1;
    }
    if (fr.parry.t <= 0) {
      const pr = fr.parry;
      fr.parry = null;
      for (const t of targetsIn(sc, p.cx + p.facing * 20, p.cy, 54)) sc.hitTarget(t, params(sc, pr.it, pr.dmg, { el: pr.el, knock: 260, stagger: 0.8, heavy: !0, hfw: HF.weightOf(p.weapons?.id) }));
      // 되받아 벰: 아래에서 위로 크게 · 앞쪽으로 짧은 가시 두 줄
      const f = p.facing;
      HERO.skPose(p, [["h2", 3, 0.14], ["h2", 5, 0.14]]);
      SKF.slash(sc, p.cx + f * 6, p.cy - 4, 34, f > 0 ? 1.4 : Math.PI - 1.4, f > 0 ? -1.8 : Math.PI + 1.8, { el: pr.el, w: 10, d: 0.3 });
      SKF.elBurst(sc, pr.el, p.cx + f * 22, p.cy - 6, 1);
      R.j.play("crit");
    }
  }
  // 대시 스킬
  if (fr.dash) {
    const d = fr.dash;
    d.t -= dt;
    p.body.vx = d.dir * 720;
    p.body.vy = 0;
    p.facing = d.dir;
    for (const t of sc.targets()) {
      if (t.dead || d.hits.has(t)) continue;
      const b = t.body;
      if (Math.abs(b.x - p.cx) < b.w / 2 + 16 && p.cy > b.y - b.h - 10 && p.cy < b.y + 10) {
        d.hits.add(t);
        sc.hitTarget(t, params(sc, d.it, d.dmg, { el: d.el, dir: d.dir, knock: d.knock, stagger: 0.5, hfw: HF.weightOf(p.weapons?.id), ...d.ex }));
        const ty = b.y - b.h / 2, A = d.dir > 0 ? 0 : Math.PI;
        // 찌르기: 날이 적을 꿰뚫고 뒤로 나옴 · 박치기: 앞쪽으로 갈라지는 충격 가시 둘
        if (d.bash) for (const k of [-0.5, 0.5]) SKF.thrust(sc, b.x - d.dir * 4, ty, A + k, 16, { el: d.el, w: 3, d: 0.14 });
        else SKF.thrust(sc, b.x - d.dir * 6, ty, A, b.w + 22, { el: d.el, w: 5, d: 0.18 });
      }
    }
    if (d.clear) {
      // 지운 투사체는 그 자리에서 조각나 흩어진다
      for (const q of sc.projectiles.list) q.active && q.owner === "enemy" && Math.abs(q.x - p.cx) < 20 && Math.abs(q.y - p.cy) < 30 && HF.spawnBits(sc, q.x, q.y, d.dir > 0 ? -0.4 : Math.PI + 0.4, 0.9, { cols: [0xe8e0d0, 0xa8a094, 0x6a665e], sp: [60, 140], g: 500, life: [0.2, 0.45], wh: [[2, 1], [1, 1], [1, 2]] }, 5);
      clearEnemyProj(sc, p.cx - 20, p.cx + 20, p.cy - 30, p.cy + 30);
    }
    // 잔상: 0.05초마다 하나 (날 재질 · 속성 색)
    (d.gT -= dt) <= 0 && ((d.gT = 0.05), SKF.ghost(sc, p, p.body.x, p.body.y, { el: d.el, d: 0.22, a: 0.5 }));
    if (d.t <= 0) {
      fr.dash = null;
      p.body.vx = d.dir * 140;
      p.body.onGround && SKF.dust(sc, p.cx + d.dir * 4, p.body.y, 4, { dir: d.dir });
    }
  }
  if (fr.slam) {
    const s = fr.slam;
    s.t -= dt;
    s.delay -= dt;
    s.delay <= 0 && !p.body.onGround && (p.body.vy = Math.max(p.body.vy, 700));
    if ((s.delay <= 0 && p.body.onGround) || s.t <= 0) {
      fr.slam = null;
      for (const t of targetsIn(sc, p.cx, p.body.y - 6, s.r)) sc.hitTarget(t, params(sc, s.it, s.dmg, { el: s.el, knock: 260, knockUp: 200, stagger: 0.7, heavy: !0, dir: t.body.x < p.cx ? -1 : 1, hfw: HF.weightOf(p.weapons?.id), ...s.ex }));
      // 착지: 땅 충격파 두 겹 · 양쪽으로 금 · 돌 조각 · 흙먼지 · 속성 터짐
      const x = p.cx, gy = p.body.y;
      HERO.skPose(p, [["rl", 1, 0.28]]);
      SKF.shock(sc, x, gy, s.r * 1.1, { el: s.el });
      SKF.shock(sc, x, gy, s.r * 0.7, { el: s.el, d: 0.3, w: 2, rot: 0.6 });
      SKF.crack(sc, x - 4, gy, s.r * 0.8, -1, { el: s.el });
      SKF.crack(sc, x + 4, gy, s.r * 0.8, 1, { el: s.el });
      SKF.dust(sc, x, gy, 10, { sp: 1.6, size: 1.3 });
      HF.spawnBits(sc, x, gy - 2, -Math.PI / 2, 1.1, HF.MB.stone, 10, { box: [s.r * 0.6, 2] });
      SKF.elBurst(sc, s.el, x, gy - 12, 2);
      sc.fx.shake(5);
      R.j.play("thud");
    }
  }
  const we = fr.equip.weapon?.el;
  if (we && p.weapons?.ws?.visible && Math.random() < dt * 24) VFX.trail(sc, we, p.weapons.ws.x + (Math.random() - 0.5) * 10, p.weapons.ws.y + (Math.random() - 0.5) * 6);
}
// ── 거점에서 기술 쓰기 (2026-12-02) ── 거점에는 지형·적·탐험 기록이 없으므로 빈 것으로 채우고, 기술에서 오류가 나도 거점은 멈추지 않는다
const hsSafe = (f, sc) => function (...a) { try { return f.apply(this, a); } catch (e) { console.warn("hub skill", e); sc.fr && (sc.fr.ents = []); } };
function hubReady(sc) {
  if (sc._hsOn) return;
  sc._hsOn = 1;
  sc.enemies ??= [];
  sc.hud ??= () => null;
  sc.effects ??= new Proxy({}, { get: () => () => {} });
  const add = sc.time.addEvent;
  sc.time.addEvent = function (c) { c && !c.elapsed && typeof c.callback === "function" && (c = { ...c, callback: hsSafe(c.callback, sc) }); return add.call(this, c); };
  sc.events.once("shutdown", () => { sc.time.addEvent = add; sc._hsOn = 0; sc.fr = null; sc.frv = null; sc._hsEq = null; });
  sc.fr = null;
  sc.frv = null;
}
export function hubSkillTick(sc, dt) {
  const p = sc.player;
  if (!p || sc.leaving) return;
  hubReady(sc);
  if (hubBagOpen(sc)) return;
  const eq = JSON.stringify(sd().equip);
  if (!sc.fr?.hubSkill || sc._hsEq !== eq) {
    sc.fr = Object.assign(hubFrOf(), { hubSkill: 1, mana: 100, maxMana: 100, manaRegen: 5, charge: 0, hits: 0, zones: [], ents: [], chain: {}, focus: 0, gearT: 0, relicIds: [], react: new WeakMap(), auraCd: 0, dash: null, slam: null });
    sc.frHubEq = { ...sd().equip };
    sc._hsEq = eq;
    p.applyStats(stats(sc));
    sc.fr.mana = sc.fr.maxMana;
  }
  p.hp = p.maxHp;
  const fr = sc.fr;
  for (const f of [() => windupTick(sc, dt), () => skillTick(sc, dt), () => updateZones(sc, dt), () => VFX.updateVfx(sc, dt), () => updateEnts(sc, dt)]) hsSafe(f, sc)();
  fr.mana = Math.min(fr.maxMana, fr.mana + 12 * dt); // 거점에서는 마나가 빨리 찬다
}
export function shift(sc, T) {
  const fr = sc.fr;
  if (!fr) return;
  for (const z of fr.zones) z.x -= T;
  for (const e of fr.ents) {
    e.kind === "mover" && (e.s.x -= T);
    e.kind === "fx" && e.x !== void 0 && (e.x -= T);
    e.kind === "fx" && e.onShift?.(T);
    e.kind === "gfx" && e.gfx.x !== void 0 && (e.gfx.x -= T);
  }
  for (const k of fr.pickups) ((k.x -= T), k.s.setX(k.x), k.b?.setX(k.x));
  VFX.shiftVfx(sc, T);
}

// ── 명중 시 (속성·각인) ─────────────────────────────
export const HUMANS = HM.HUMANS;
export const perkCrit = (sc, T, C) => PK.forceCrit(sc, T, C);
export const perkDmg = (sc, T, C) => (sc.fr ? PK.dmgMult(sc, T, C) * GF2.dmgMult(sc, T, C) : 1);
export const perkLs = (sc) => PK.lifesteal(sc);
export const perkDash = (sc) => PK.onDash(sc);
export const perkSteady = (p) => !!p.host?.run && PK.kbImmune(p);
export function onHit(sc, T, C, dealt) {
  const fr = sc.fr;
  if (!fr || T.dead === void 0) return;
  PK.onHit(sc, T, C, dealt);
  LOOK.onHit(sc, T, C, dealt);
  const p = sc.player;
  const weaponHit = C.source === "weapon" || C.source === "special";
  if (weaponHit) {
    const w = fr.equip.weapon;
    const wm = fr.wmods ?? {};
    fr.hits++;
    w?.el && applyEl(sc, T, w.el, C.dmg, w.magicLine ? 0.6 : 0.4);
    fr.focus > 0 && (fr.focus--, fr.focus > 0 && p.buff("critNext", 30, 1, "crit", "집중"));
    wm.manaOnHit && (fr.mana = Math.min(fr.maxMana, fr.mana + wm.manaOnHit));
    wm.chain && Math.random() < 0.5 && sc.effects.chainLightning(T, wm.chain);
    wm.boomEvery && fr.hits % 3 === 0 && boom(sc, T.body.x, T.body.y - T.body.h / 2, 34, C.dmg * 0.8, w?.el, w);
    wm.echoEvery && fr.hits % 3 === 0 && sc.time.delayedCall(90, () => T.dead || sc.hitTarget(T, { ...C, source: "proc", noCrit: !0 }));
    wm.execute && !T.dead && T.kind !== "boss" && !T.isElite && T.hp / T.maxHp < wm.execute && (T.receive(T.hp + 1, !0, { ...C, knock: 0 }));
    wm.bleed && T.statuses.apply({ type: "bleed", chance: 1, dur: 3, power: 0.22 }, C.dmg);
    wm.stunEvery && fr.hits % 5 === 0 && T.statuses.apply({ type: "stun", chance: 1, dur: 0.5 }, 0);
    wm.ghost && Math.random() < 0.5 && sc.time.delayedCall(120, () => T.dead || sc.hitTarget(T, { ...C, dmg: C.dmg * wm.ghost, source: "proc", noCrit: !0 }));
    wm.slowHit && T.statuses.apply({ type: "chill", chance: 1, dur: 1.5, power: wm.slowHit }, 0);
    wm.pullHit && T.kind !== "boss" && (T.body.vx += Math.sign(p.cx - T.body.x) * 120);
    wm.sacrifice && p.hp > 2 && (p.hp -= 1);
    wm.shieldEvery && fr.hits % 10 === 0 && p.buff("dmgReduce", 3, 0.3, "shield", "보호막");
    wm.awaken;
    // 기술 무기: 공격 횟수로 충전
    if (w && (w.cat === "WS" || (w.legend && w.kind === "weapon"))) {
      const sid = [w.secondary, w.third].find((x) => IT.BASE[x]?.kind === "skill");
      if (sid) {
        fr.charge++;
        const need = Math.round(IT.baseCooldown(sid) * 1.6);
        if (fr.charge >= need) {
          fr.charge = 0;
          sc.fx.text(p.cx, p.body.y - 40, IT.BASE[sid].name + "!", "#ffd84a");
          w.legend && LFX.cast(sc, w, { impact: (x, y) => VFX.impact(sc, w.el, x, y, 1.6) });
          runAction(sc, sid, w, { mult: 1, el: w.el });
        }
      }
    }
    // 마법 무기: 4타마다 마법이 섞임
    w?.el && VFX.impact(sc, w.el, T.body.x, T.body.y - T.body.h / 2, 0.3);
    const WS = w && w.tier > 0 ? interp(w) : null;
    if (WS) {
      applyMods(sc, T, { ...WS.m, knockup: 0, pull: WS.m.pull && Math.random() < 0.3, stun: 0, exec: WS.m.exec }, dealt, C.dmg);
      WS.m.every && fr.hits % WS.m.every === 0 && T.statuses.apply({ type: "stun", chance: 1, dur: WS.m.stun ?? 1 }, 0);
      const mid = WS.emit;
      if (mid && (w.cat === "WM" || w.cat === "LG")) {
        const len = Math.max(1, p.weapons.def?.combo?.length ?? 3);
        let go = !1, at = "hand";
        if (WS.when === "swing") (go = fr.emCd <= 0) && (fr.emCd = 0.35);
        else if (WS.when === "hit") ((go = Math.random() < 0.4), (at = "t"));
        else if (WS.when === "finisher") ((go = fr.hits % len === 0), (at = WS.pat === "up" || WS.pat === "radial" ? "t" : "hand"));
        if (go) {
          const K = makeK(sc, w, { el: w.el, mult: 0.7, spec: WS }, !0);
          const x = at === "t" ? T.body.x : p.cx + p.facing * 10, y = at === "t" ? T.body.y - T.body.h / 2 : p.cy - 2;
          VFX.emitFx(K, mid, x, y, p.facing > 0 ? 0 : Math.PI, WS.pat, WS.n, WS.m, 0.8);
        }
      }
    }
  } else if (C.frEl !== void 0) {
    C.frEl && applyEl(sc, T, C.frEl, C.dmg, C.frElChance ?? 1, C.frStacks);
    C.frStun && T.statuses.apply({ type: "stun", chance: 1, dur: C.frStun }, 0);
    C.frLs && p.heal(dealt * C.frLs, !1);
    C.frChain && sc.effects.chainLightning(T, C.frChain);
  }
  // 반사 등은 생략. 피해 증가 상태 처리는 hitTarget에서
}
export function dmgTakenMult(T) {
  let m = 1;
  T.statuses.has("erode") && (m *= 1.15 * (T._frPitch ? 1.25 : 1));
  const cu = T.statuses.get("curse");
  cu && cu.t > 0 && (m *= 1 + Math.min(0.6, cu.power));
  T._frPetrify > 0 && (m *= 2);
  m *= brokenMult(T);
  m *= SP.takenHook(T);
  return m;
}

// 속성 상태이상
export function applyEl(sc, T, el, dmg, chance = 1, stacks = 0) {
  if (!el || T.dead || Math.random() > chance) return;
  const E = IT.ELEMS[el];
  if (!E) return;
  const pure = E.kind === "pure";
  const pm = pure ? 2 : 1;
  const parts = pure ? [E.base] : E.parts;
  for (const pt of parts) baseStatus(sc, T, pt, dmg, pm, stacks);
  const now = sc.time.now;
  if (E.kind === "comp") {
    const last = sc.fr.react.get(T) ?? -1e9;
    if (now - last > 900) {
      sc.fr.react.set(T, now);
      reaction(sc, T, E, dmg);
    }
  } else if (pure && Math.random() < 0.18) {
    const last = sc.fr.react.get(T) ?? -1e9;
    now - last > 1200 && (sc.fr.react.set(T, now), pureBurst(sc, T, E, dmg));
  }
}
function baseStatus(sc, T, k, dmg, pm, stacks) {
  const st = T.statuses;
  switch (k) {
    case "fire":
      st.apply({ type: "burn", chance: 1, dur: 3, power: 0.22 * pm }, dmg);
      break;
    case "ice":
      st.apply({ type: "chill", chance: 1, dur: 2.5, power: 0.35 }, 0);
      T._frIce = (T._frIce ?? 0) + 1 + (stacks ?? 0);
      if (T._frIce >= 5) {
        T._frIce = 0;
        st.apply({ type: "freeze", chance: 1, dur: 1.5 * pm }, 0);
        PFX.play(sc, "ice", "burst", 1, T.body.x, T.body.y - T.body.h / 2);
        sc.fx.text(T.body.x, T.body.y - T.body.h - 10, "빙결", "#90e0ff");
      }
      break;
    case "lightning":
      Math.random() < 0.3 * pm && sc.effects.chainLightning(T, pm > 1 ? 4 : 1);
      break;
    case "wind":
      T.kind !== "boss" && (T.body.vx += sc.player.facing * 90 * pm);
      T._frWind = (T._frWind ?? 0) + 1;
      T._frWind >= 3 && T.kind !== "boss" && ((T._frWind = 0), (T.body.vy = -300));
      break;
    case "earth":
      T._frEarth = (T._frEarth ?? 0) + 1 + (stacks ?? 0);
      st.apply({ type: "armorBreak", chance: 1, dur: 3, power: Math.min(0.4, 0.08 * T._frEarth) }, 1);
      if (T._frEarth >= 3) {
        T._frEarth = 0;
        st.apply({ type: "stun", chance: 1, dur: pm > 1 ? 2 : 1 }, 0);
        pm > 1 && (T._frPetrify = 2);
        sc.fx.text(T.body.x, T.body.y - T.body.h - 10, pm > 1 ? "석화" : "기절", "#e0b878");
      }
      break;
    case "poison":
      st.apply({ type: "poison", chance: 1, dur: 4, power: 0.18 * pm }, dmg);
      break;
    case "light":
      T._frMark = (T._frMark ?? 0) + 1 + (stacks ?? 0);
      if (T._frMark >= 3) {
        T._frMark = 0;
        const [x, y] = tc(T);
        skyPillar(sc, x, T.body.y, 0xfff4b0, 10, 300);
        for (const t of targetsIn(sc, x, y, 36)) sc.hitTarget(t, params(sc, null, dmg * 0.9, { el: null, element: "light", knock: 60, source: "aoe", noReact: !0 }));
        sc.player.heal(sc.player.maxHp * 0.02 * pm, !1);
      }
      break;
    case "dark":
      st.apply({ type: "erode", chance: 1, dur: 4 }, 1);
      pm > 1 && (T._frPitch = 1);
      break;
  }
}
function pureBurst(sc, T, E, dmg) {
  const [x, y] = tc(T);
  sc.fx.text(x, T.body.y - T.body.h - 16, `${E.name}!`, E.css);
  boom(sc, x, y, 48, dmg * 1.5, E.id, null, 2);
}
// 복합 속성 반응 (기획서 0-2)
function reaction(sc, T, E, dmg) {
  const [x, y] = tc(T);
  const p = sc.player;
  const D = Math.max(dmg, p.stats.atk * p.atkMult()) * (1 + (p.host.fr.wmods?.reactDmg ?? 0));
  const c = E.color;
  sc.fx.text(x, T.body.y - T.body.h - 16, `${E.name}!`, E.css);
  PFX.MIX[E.id] ? PFX.playMix(sc, E.id, 1, x, y) : PFX.play(sc, PFX.PAL5[E.base ?? E.parts[0]] ? E.base ?? E.parts[0] : "arcane", "burst", 1, x, y);
  const prm = (m, extra = {}) => params(sc, null, D * m, { el: null, element: dispEl(E.id), knock: 160, stagger: 0.4, source: "aoe", noReact: !0, ...extra });
  const area = (r, m, extra) => {
    for (const t of targetsIn(sc, x, y, r)) sc.hitTarget(t, prm(m, { dir: t.body.x < x ? -1 : 1, ...extra }));
  };
  switch (E.fx) {
    case "blast":
      PFX.playMix(sc, "steam", 2, x, y), SKF.dust(sc, x, groundY(sc, x, T.body.y - 4), 6, { sp: 1.4 });
      area(54, 1.5);
      sc.fx.shake(3);
      R.j.play("explosion", 0.8);
      break;
    case "blastPoison":
      PFX.playMix(sc, "sulfur", 2, x, y);
      for (const t of targetsIn(sc, x, y, 54)) (t.statuses.apply({ type: "burn", chance: 1, dur: 3, power: 0.25 }, D), t.statuses.apply({ type: "poison", chance: 1, dur: 4, power: 0.2 }, D));
      area(54, 1.2);
      R.j.play("explosion", 0.7);
      break;
    case "beam": {
      const d = p.facing;
      flashLine(sc, x - d * 30, y, x + d * 360, y, c, 7, 320);
      for (const t of targetsRect(sc, x, x + d * 360, y - 14, y + 18)) sc.hitTarget(t, prm(1.4, { dir: d }));
      R.j.play("lightning");
      break;
    }
    case "spreadBurn":
      for (const t of targetsIn(sc, x, y, 80)) t.statuses.apply({ type: "burn", chance: 1, dur: E.id === "hellfire" ? 8 : 4, power: 0.3 }, D);
      ringFx(sc, x, y, 80, c);
      break;
    case "lavaPool":
      addZone(sc, { kind: "pool", x, y: groundY(sc, x, T.body.y - 4), r: 46, t: 3, it: null, el: "fire", dmg: D * 0.35, tick: 0.4 });
      break;
    case "bogPool":
      addZone(sc, { kind: "pool", x, y: groundY(sc, x, T.body.y - 4), r: 46, t: 3, it: null, el: "poison", dmg: D * 0.2, tick: 0.5, slow: 1 });
      T.statuses.apply({ type: "stun", chance: 1, dur: 2 }, 0);
      break;
    case "holyFire":
      skyPillar(sc, x, T.body.y, c, 16, 420);
      area(60, 1.4);
      break;
    case "shatter":
      if (T.statuses.has("freeze") || T.statuses.has("chill")) {
        T.statuses.clear("freeze");
        reactFx(sc, "shatter", x, y, T.body.y);
        sc.hitTarget(T, prm(3, { knock: 120 }));
        R.j.play("ice");
      }
      break;
    case "blizzard":
      for (const t of targetsIn(sc, x, y, 90)) t.statuses.apply({ type: "chill", chance: 1, dur: 3, power: 0.6 }, 0);
      VFX.spiral(sc, x, y, 80, c);
      for (let k = 0; k < 6; k++) sc.time.delayedCall(k * 45, () => PFX.play(sc, "ice", "burst", 0, x + rnd(-70, 70), y + rnd(-40, 20)));
      area(90, 0.6);
      break;
    case "root":
      for (const t of targetsIn(sc, x, y, 60)) (t.statuses.apply({ type: "stun", chance: 1, dur: 1.5 }, 0), t.statuses.apply({ type: "chill", chance: 1, dur: 3, power: 0.5 }, 0));
      SKF.spike(sc, x - 8, T.body.y, 18, { ice: !0 }), SKF.spike(sc, x + 9, T.body.y, 13, { ice: !0 });
      break;
    case "frostbite":
      T.statuses.apply({ type: "poison", chance: 1, dur: 6, power: 0.4 }, D);
      T.statuses.apply({ type: "chill", chance: 1, dur: 5, power: 0.5 }, 0);
      break;
    case "shield":
      p.buff("dmgReduce", 4, 0.35, "shield", E.name);
      VFX.ring(sc, p.cx, p.cy, 26, c, 380);
      break;
    case "reflect":
      p.buff("dmgReduce", 4, 0.25, "shield", E.name);
      for (let k = 0; k < 3; k++) spirit(sc, p.cx + rnd(-20, 20), p.cy - 20, "earth");
      break;
    case "spirit":
      spirit(sc, x, y - 10, E.parts[1]);
      spirit(sc, x, y - 10, E.parts[1]);
      break;
    case "storm": {
      const ts = nearest(sc, x, y, 220, 5);
      ts.forEach((t, i) => sc.time.delayedCall(i * 70, () => {
        const [tx, ty] = tc(t);
        sc.effects.bolt([{ x: tx, y: ty - 200 }, { x: tx, y: ty }]);
        t.dead || sc.hitTarget(t, prm(0.9));
      }));
      R.j.play("lightning");
      break;
    }
    case "pull":
      for (const t of targetsIn(sc, x, y, 130)) t !== T && t.kind !== "boss" && (t.body.x += (x - t.body.x) * 0.6);
      ringFx(sc, x, y, 130, c);
      area(40, 0.8);
      break;
    case "paralyze":
      T.statuses.apply({ type: "stun", chance: 1, dur: 2 }, 0);
      T.statuses.apply({ type: "poison", chance: 1, dur: 4, power: 0.36 }, D);
      break;
    case "bigBolt":
      skyPillar(sc, x, T.body.y, c, 18, 500);
      sc.effects.bolt([{ x, y: y - 260 }, { x, y }]);
      area(50, 2.6, { heavy: !0 });
      sc.fx.shake(5);
      SKF.dim(sc, 0.3, 120);
      R.j.play("lightning");
      break;
    case "trueDmg":
      sc.hitTarget(T, prm(1.2, { frTrue: !0, knock: 60 }));
      VFX.ring(sc, x, y, 20, c, 300);
      break;
    case "blind":
      for (const t of targetsIn(sc, x, y, 90)) t.statuses.apply({ type: "stun", chance: 0.5, dur: 0.8 }, 0);
      SKF.dust(sc, x - 30, groundY(sc, x, T.body.y - 4), 5, { sp: 1.6 }), SKF.dust(sc, x + 30, groundY(sc, x, T.body.y - 4), 5, { sp: 1.6 });
      break;
    case "spreadPoison":
      for (const t of targetsIn(sc, x, y, 90)) t.statuses.apply({ type: "poison", chance: 1, dur: 5, power: 0.25 }, D);
      ringFx(sc, x, y, 90, c);
      break;
    case "haste":
      p.buff("speed", 5, 0.3, "speed", E.name);
      p.buff("berserkSpd", 5, 0.3, "speed", E.name);
      break;
    case "fear":
      for (const t of targetsIn(sc, x, y, 100)) t.kind !== "boss" && ((t.body.vx = Math.sign(t.body.x - p.cx) * 320), t.statuses.apply({ type: "stun", chance: 1, dur: 1.5 }, 0));
      break;
    case "gold":
      sc.dropGold(x, y, 25);
      break;
    case "maxHpCut":
      !T._frCursed && T.kind !== "boss" && ((T._frCursed = !0), (T.maxHp = Math.round(T.maxHp * 0.8)), (T.hp = Math.min(T.hp, T.maxHp)));
      T._frCursed || ((T._frCursed = !0), sc.hitTarget(T, prm(1)));
      break;
  }
}

// ── 화면 가운데 큰 알림 (2026-11-28, 알비온식) ──────────
//   장식 띠가 펼쳐지고 → 아이콘 · 제목 · 설명 → 잠시 뒤 접힌다. 여러 개면 차례로
//   o: { title, sub, color(숫자), css, icon(텍스처 키), small(작은 알림), sound }
export function bigNotice(scene, o) {
  if (!scene?.add) return;
  (scene.frNotes ??= []).push(o);
  scene.frNoteBusy || nextNotice(scene);
}
function nextNotice(sc) {
  const o = sc.frNotes?.shift();
  if (!o || !sc.sys?.isActive?.()) return void (sc.frNoteBusy = 0);
  sc.frNoteBusy = 1;
  const ADD = R.zt.BlendModes.ADD, W = R.ot, small = !!o.small;
  const pw = small ? 230 : 330, ph = small ? 30 : 56, y = small ? 54 : 70;
  const col = o.color ?? 0xffd070, css = o.css ?? "#ffe08a";
  const C = sc.add.container(W / 2, y).setScrollFactor(0).setDepth(60);
  const glow = sc.add.image(0, 0, "vx_glow").setTint(col).setBlendMode(ADD).setScale(pw / 40, ph / 26).setAlpha(0.35);
  const g = sc.add.graphics();
  // 띠 꼬리 (양끝 제비꼬리)
  const tail = (s) => {
    const x = (s * pw) / 2;
    g.fillStyle(0x2a1a0c, 0.95).fillTriangle(x, -ph / 2 + 6, x + s * 22, -ph / 2 + 6, x + s * 12, 0).fillTriangle(x, ph / 2 - 6, x + s * 22, ph / 2 - 6, x + s * 12, 0);
    g.fillStyle(0x2a1a0c, 0.95).fillRect(Math.min(x, x + s * 12), -ph / 2 + 6, 12, ph - 12);
    g.lineStyle(1, 0xc8a050, 0.9).lineBetween(x, -ph / 2 + 6, x + s * 22, -ph / 2 + 6).lineBetween(x + s * 22, -ph / 2 + 6, x + s * 12, 0).lineBetween(x + s * 12, 0, x + s * 22, ph / 2 - 6).lineBetween(x + s * 22, ph / 2 - 6, x, ph / 2 - 6);
  };
  tail(-1), tail(1);
  // 판: 어두운 가죽 + 금 테두리 두 줄 + 모서리 마름모
  g.fillStyle(0x140c08, 0.94).fillRect(-pw / 2, -ph / 2, pw, ph);
  g.fillStyle(col, 0.1).fillRect(-pw / 2, -ph / 2, pw, ph / 2);
  g.lineStyle(2, 0xc8a050, 1).strokeRect(-pw / 2, -ph / 2, pw, ph);
  g.lineStyle(1, 0x6a4a20, 1).strokeRect(-pw / 2 + 4, -ph / 2 + 4, pw - 8, ph - 8);
  g.lineStyle(1, col, 0.8).lineBetween(-pw / 2 + 8, ph / 2 - 6, pw / 2 - 8, ph / 2 - 6);
  for (const [cx, cy] of [[-pw / 2, -ph / 2], [pw / 2, -ph / 2], [-pw / 2, ph / 2], [pw / 2, ph / 2]]) g.fillStyle(0xe8c070, 1).fillTriangle(cx - 4, cy, cx, cy - 4, cx + 4, cy).fillTriangle(cx - 4, cy, cx, cy + 4, cx + 4, cy);
  const parts = [glow, g];
  let tx = 0;
  if (o.icon && !small) {
    const ix = -pw / 2 + 30;
    parts.push(sc.add.image(ix, 0, "ui_medal").setScale(0.85), sc.add.image(ix, 0, o.icon).setScale(1.5));
    const ring = sc.add.image(ix, 0, "vx_glow").setTint(col).setBlendMode(ADD).setScale(1.1).setAlpha(0.6);
    parts.push(ring);
    sc.tweens.add({ targets: ring, alpha: 0.2, scale: 1.4, duration: 700, yoyo: !0, repeat: -1 });
    tx = 22;
  }
  const t1 = R.ct(sc, tx, small ? 0 : -9, o.title ?? "", small ? "small" : "big", css, { stroke: "#140a04", strokeThickness: 4 }).setOrigin(0.5);
  parts.push(t1);
  if (o.sub && !small) parts.push(R.ct(sc, tx, 14, o.sub, "tiny", "#e8d8b8", { stroke: "#140a04", strokeThickness: 3 }).setOrigin(0.5));
  C.add(parts);
  C.setScale(0.05, 1).setAlpha(0);
  R.j.play(o.sound ?? (small ? "buff" : "levelup"));
  // 반짝이는 가루
  const sp = !small && sc.time.addEvent({ delay: 90, repeat: 20, callback: () => sc.fx?.burst?.("glow", W / 2 + (Math.random() - 0.5) * pw, y + (Math.random() - 0.5) * ph, 1, col) });
  void sp;
  sc.tweens.add({
    targets: C,
    scaleX: 1,
    alpha: 1,
    duration: 260,
    ease: "Back.easeOut",
    onComplete: () =>
      sc.tweens.add({
        targets: C,
        alpha: 0,
        y: y - 10,
        delay: small ? 1300 : 2600,
        duration: 320,
        onComplete: () => (C.destroy(), nextNotice(sc)),
      }),
  });
}

// ── 처치 시 ─────────────────────────────────────────
// 운명 보드 명성: 낀 장비 계열마다 (무기 100% · 방어구 50% · 기술·마법 40%). 강한 적·높은 티어 지역일수록 많이
export function fameOnKill(sc, T, mult = 1) {
  const fr = sc.fr;
  if (!fr || !R.it?.data) return;
  IT.bindDestiny(R.it.data);
  const def = T.def ?? {};
  const base = BAL.fameOf(killStage(sc, def.id)) * mult;
  const e = fr.equip ?? {};
  const gains = [[e.weapon, 1], [e.armor, 0.5], [e.s1, 0.4], [e.s2, 0.4], [e.magic, 0.4]];
  const h = sc.hud?.();
  for (const [it, k] of gains) {
    const u = it && IT.addFame(it, base * k);
    if (!u || !(u.tierUp || u.lineUp || u.specUp)) continue;
    // 처치로 뜨는 글은 없앴지만 티어 해금은 알린다 (2026-12-02)
    if (u.tierUp) R.j.play("levelup", 0.6);
    if (u.tierUp) bigNotice(h, { title: `T${u.tierUp} 해금`, sub: `운명 보드 · ${u.lineName} ${u.lineUp}레벨 — 이제 T${u.tierUp} 장비를 낄 수 있다`, css: IT.GRADE_CSS[u.tierUp], color: parseInt(String(IT.GRADE_CSS[u.tierUp] ?? "#ffd070").slice(1, 7), 16), icon: itemIcon(sc, it) });
    applyLoadout(sc);
  }
}
export function onKill(sc, T) {
  const fr = sc.fr;
  if (!fr) return;
  const p = sc.player;
  const [x, y] = tc(T);
  // 마무리 한 방: 짧게 멈춤
  sc.fx.stop(T.isElite ? 0.14 : 0.1);
  if (T.statuses.has("erode")) {
    PFX.play(sc, "dark", "burst", 2, x, y);
    for (const t of targetsIn(sc, x, y, T._frPitch ? 70 : 46)) t !== T && sc.hitTarget(t, params(sc, null, p.stats.atk * p.atkMult() * 1.2, { el: null, element: "dark", source: "aoe", noReact: !0 }));
  }
  SP.killHook(sc, T);
  LOOK.onKill(sc, T);
  const fx = fr.afx ?? {};
  fx.killGuard && p.buff("dmgReduce", 2, fx.killGuard, "shield", "뼈 갑옷");
  fx.killHeal && p.heal(fx.killHeal, !1);
  fx.killIframe && (p.iframes = Math.max(p.iframes, 1));
  const wm = fr.wmods ?? {};
  wm.spiritOnKill && Math.random() < wm.spiritOnKill && spirit(sc, x, y, fr.equip.weapon?.el);
  // 드롭
  const def = T.def ?? {};
  if (T.opts?.summoned) return;
  guildKill(sc, T);
  PK.onKill(sc, T);
  // 몬스터 전리품 (2026-11-29): 종마다 희귀도 확률로 (정예 · 엔진 정예 3배)
  {
    const lids = LT.lootOf(def.id), k = T.isElite || LT.LOOT[lids[0]]?.elite ? 3 : 1;
    const P = BAL.POUCH, V = BAL.valueOf(killStage(sc, def.id));
    if (Math.random() < (k > 1 ? P.pe : P.p)) sc.time.delayedCall(40, () => sc.fr && dropPouches(sc, x, y - 2, V * (k > 1 ? P.ve : P.v) * (0.7 + Math.random() * 0.6)));
    let nDrop = 0;
    for (const lid of lids) {
      const L = LT.LOOT[lid];
      if (Math.random() < Math.min(0.95, LT.DROP_P[L.rar] * k)) (nDrop++, sc.time.delayedCall(nDrop * 70, () => sc.fr && dropItem(sc, x, y - 8, LT.makeLoot(lid, 1))));
    }
  }
  fameOnKill(sc, T, killWeight(T));
  const luck = 1 + (wm.luck ?? 0);
  if (T.opts?.midBoss) {
    // 중간 보스: 아이템 잔뜩 + 융합석
    const n = 1 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) sc.time.delayedCall(i * 120, () => dropItem(sc, x, y - 6, randomItem(sc, void 0, 0, 0.4)));
    sc.time.delayedCall(n * 120, () => gainStoneDrop(sc, x, y));
    dropMat(sc, x, y - 6, 3 + Math.floor(Math.random() * 3));
    sc.dropGold?.(x, y - 10, (20 * BAL.valueOf(1)) / 0.3);
    sc.cameras.main.flash(300, 255, 220, 160);
    return;
  }
  if (T.isElite) {
    dropMat(sc, x, y - 6, 1 + Math.floor(Math.random() * 2));
    Math.random() < (T.rare ? 0.8 : 0.5) * luck && gainStoneDrop(sc, x, y);
    Math.random() < (T.rare ? 0.9 : 0.5) * luck && dropItem(sc, x, y, randomItem(sc, def.frDrop, T.rare ? 1 : 0));
    return;
  }
  const txt = def.frDrop ?? "";
  const m = txt.match(/(무기|스킬|마법|방어구|각인)[^(]*\((\d+)%\)/);
  // 하드 밸런스: 일반 몬스터 드롭율 1/4
  Math.random() < 0.12 * luck && dropMat(sc, x, y - 6, 1);
  if (m && Math.random() < (Number(m[2]) / 100) * 0.25 * luck) dropItem(sc, x, y, randomItem(sc, m[1]));
  else if (Math.random() < 0.005 * luck) dropItem(sc, x, y, randomItem(sc));
}
// 보물 상자: 등급별 아이템 (하드: 0: 25% 1개, 1: 60% 1개, 2: 1개 + 60% 융합석)
// ── 보물 상자 ────────────────────────────────────────
// 등급별 보상: 아이템(확률 목록) · 한 등급 위 아이템이 나올 확률 · 융합석(정수 + 남은 확률) · 재료 [최소, 최대] · 골드
const CHEST_LOOT = [
  { items: [0.4], up: 0, stones: 0.2, mats: [1, 2], gold: 90 },
  { items: [0.85], up: 0.15, stones: 0.5, mats: [2, 4], gold: 220 },
  { items: [1, 0.4], up: 0.3, stones: 1, mats: [4, 6], gold: 480 },
  { items: [1, 1, 0.4], up: 0.5, stones: 2, mats: [7, 10], gold: 1000 },
];
export function chestLoot(sc, x, y, tier) {
  if (!sc.fr) return;
  const L = CHEST_LOOT[Math.max(0, Math.min(3, tier))];
  const jobs = [];
  L.items.forEach((p, i) => {
    if (Math.random() >= p) return;
    // 전설 상자 첫 아이템은 반드시 한 등급 위 (25%는 두 등급 위)
    const up = tier === 3 && i === 0 ? (Math.random() < 0.25 ? 2 : 1) : Math.random() < L.up ? 1 : 0;
    jobs.push(() => dropItem(sc, x, y, randomItem(sc, void 0, up, tier >= 3 ? 1.5 : tier === 2 ? 0.5 : 0)));
  });
  const st = Math.floor(L.stones) + (Math.random() < L.stones % 1 ? 1 : 0);
  for (let i = 0; i < st; i++) jobs.push(() => gainStoneDrop(sc, x, y));
  const mn = L.mats[0] + Math.floor(Math.random() * (L.mats[1] - L.mats[0] + 1));
  jobs.push(() => dropMat(sc, x, y, mn));
  // 하나씩 튀어나온다
  jobs.forEach((f, i) => sc.time.delayedCall(i * 120, () => sc.fr && f()));
}
// 상자 물체 (2026-11-29 알비온식): F를 누르고 있으면 열린다 (나무 1.5 · 철 3 · 황금 5 · 전설 8초).
//   움직이거나 맞거나 F를 놓으면 끊긴다. 열리면 상자 창에서 골라 가져간다 — 남은 건 상자에 그대로 (다시 F로 연다)
//   o.camp: 지키는 무리 — 그 무리가 살아 있는 동안 사슬로 잠겨 있다
const CHEST_T = [1.5, 3, 5, 8];
export function chestObj(sc, evm, st, x, y, tier, after, o = {}) {
  tier = Math.max(0, Math.min(3, tier | 0));
  const col = CHS.TIER_COLOR[tier], name = CHS.TIER_NAME[tier];
  const ADD = R.zt.BlendModes.ADD;
  // 상자 크기 1.5배 (2026-11-30)
  const CS = 1.25; // 상자 크기 (2026-11-30: 1.5 → 1.25)
  const glow = sc.add.image(x, y - 18, "vx_glow").setTint(col).setBlendMode(ADD).setDepth(5).setAlpha(0).setScale((0.7 + tier * 0.18) * CS);
  const spr = sc.add.sprite(x, y + 1, `fr_chest${tier}`, st.opened ? 3 : 0).setOrigin(0.5, 1).setScale(CS).setDepth(6);
  const bar = sc.add.graphics().setDepth(40);
  const v = { chunk: null, x, y, sprites: [spr, glow, bar], alive: !0 };
  const guards = () => (o.camp ? (sc.enemies ?? []).filter((e) => !e.dead && !e.removed && e.opts?.camp === o.camp && Math.hypot(e.cx - x, e.body.y - y) < 420).length : 0);
  let sealed = !st.opened && guards() > 0, chk = 0, fxT = 0, t = 0, openT = -1, ch = null;
  const left = () => (st.contents ?? []).filter(Boolean).length;
  // 다 턴 상자는 상호작용 표시를 띄우지 않는다 (남은 개수 글도 없다)
  const setPrompt = () => (v.prompt = st.opened ? (left() ? name : void 0) : sealed ? `잠김 · ${name}` : name);
  !st.opened && spr.setFrame(sealed ? 4 : 0);
  setPrompt();
  const stop = () => {
    ch = null;
    bar.clear();
    spr.setPosition(x, y + 1);
    setPrompt();
  };
  v.update = (dt) => {
    t += dt;
    if (openT >= 0) {
      openT += dt;
      spr.setFrame(openT < 0.12 ? 1 : openT < 2.4 ? 2 : 3);
      glow.setAlpha(Math.max(0, 0.9 - openT * 0.35));
      setPrompt(); // 다 털면 상호작용 표시가 사라진다
      return;
    }
    // 여는 중: F를 쥐고 · 가까이 · 안 맞고 · 안 움직여야
    if (ch) {
      const p = sc.player;
      if (!p || p.dead || !sc.frPickHeld || Math.abs(p.cx - ch.px) > 6 || Math.abs(p.cx - x) > 44 || p.hp < ch.hp) return void (stop(), R.j.play("error", 0.4));
      ch.t += dt;
      p.chestT = 0.15; // 주인공 상자 여는 동작 (hero.js)
      const f = Math.min(1, ch.t / ch.dur), W = 34;
      bar.clear();
      bar.fillStyle(0x0a0808, 0.85).fillRect(x - W / 2 - 1, y - 40, W + 2, 5);
      bar.fillStyle(col, 1).fillRect(x - W / 2, y - 39, W * f, 3);
      bar.fillStyle(0xffffff, 0.4).fillRect(x - W / 2, y - 39, W * f, 1);
      // 상자가 덜컹거리고 빛이 점점 세진다
      spr.setPosition(x + (Math.random() - 0.5) * (1 + f * 2), y + 1);
      glow.setAlpha(0.2 + f * 0.6);
      (ch.tick -= dt) <= 0 && ((ch.tick = 0.45 - f * 0.25), R.j.play("click", 0.3 + f * 0.4), sc.fx.burst("glow", x + (Math.random() - 0.5) * 18, y - 8 - Math.random() * 10, 2, col));
      if (ch.t >= ch.dur) (stop(), openNow());
      return;
    }
    if (st.opened) return void setPrompt(); // 상자 창에서 꺼내 가면 바로 반영
    if ((chk -= dt) <= 0) {
      chk = 0.25;
      const s2 = guards() > 0;
      if (sealed && !s2) {
        sc.fx.burst("chunk", x, y - 12, 10, 0x9a9aa4);
        sc.fx.burst("glow", x, y - 12, 14, col);
        R.j.play("open");
      }
      sealed !== s2 && ((sealed = s2), spr.setFrame(sealed ? 4 : 0), setPrompt());
    }
    glow.setAlpha(sealed ? 0.18 + 0.08 * Math.sin(t * 3) : (0.12 + tier * 0.1) * (0.75 + 0.25 * Math.sin(t * 2.4)));
    sealed && glow.setTint(0xff4040);
    !sealed && glow.setTint(col);
    if ((fxT -= dt) <= 0 && !sealed) {
      fxT = 0.5 / (1 + tier);
      sc.fx.burst("glow", x + (Math.random() - 0.5) * 22, y - 6 - Math.random() * 14, 1, col);
      tier === 3 && sc.fx.burst("rise", x + (Math.random() - 0.5) * 18, y - 4, 1, 0x7af0ff);
    }
  };
  function openNow() {
    st.opened = !0;
    sd().guild?.bet?.k === "chest" && sd().guild.bet.have++;
    openT = 0;
    R.j.play("chest");
    tier >= 2 && R.j.play("magic", 0.6);
    sc.fx.burst("glow", x, y - 12, 18 + tier * 10, col);
    tier >= 2 && sc.fx.shake?.(tier === 3 ? 3 : 1.5);
    const beam = sc.add.image(x, y - 6, "fr_beam").setOrigin(0.5, 1).setTint(col).setDepth(23).setBlendMode(ADD).setAlpha(0.9).setScale(0.6 + tier * 0.35, 0.3);
    sc.tweens.add({ targets: beam, scaleY: 1.4 + tier * 0.5, alpha: 0, duration: 900 + tier * 250, ease: "Cubic.easeOut", onComplete: () => beam.destroy() });
    st.contents = rollChest(sc, tier);
    // 알비온식: 상자는 내용물만 (옛 유물 고르기 카드 · 축복은 띄우지 않는다)
    after?.();
    sc.time.delayedCall(320, () => sc.fr && (openChestWin(sc, st, tier), setPrompt()));
  }
  v.interact = () => {
    if (st.opened) return void (left() && openChestWin(sc, st, tier));
    sealed && guards() === 0 && ((sealed = !1), spr.setFrame(0));
    if (sealed) {
      R.j.play("warn", 0.5);
      return;
    }
    if (ch) return;
    const p = sc.player;
    ch = { t: 0, dur: CHEST_T[tier], px: p.cx, hp: p.hp, tick: 0 };
    v.prompt = void 0; // 여는 동안은 이름 표시를 숨긴다 (진행 막대가 가려지지 않게)
    R.j.play("open", 0.5);
  };
  return v;
}
// 상자 내용물 굴리기: 구역 전리품 묶음 · 골드 주머니 · 장비(황금·전설은 낮은 확률로 마법) · 융합석
function rollChest(sc, tier) {
  const L = CHEST_LOOT[tier], out = [];
  const push = (it) => {
    if (!it) return;
    const same = out.find((x) => sameStack(x, it));
    same ? (same.count = (same.count ?? 1) + (it.count ?? 1)) : out.push(it);
  };
  // 장비
  L.items.forEach((p, i) => {
    if (Math.random() >= p) return;
    const up = tier === 3 && i === 0 ? (Math.random() < 0.25 ? 2 : 1) : Math.random() < L.up ? 1 : 0;
    push(randomItem(sc, void 0, up, tier >= 3 ? 1.5 : tier === 2 ? 0.5 : 0));
  });
  // 융합석
  const stn = Math.floor(L.stones) + (Math.random() < L.stones % 1 ? 1 : 0);
  stn > 0 && push(mkStone(stn));
  // 이 구역 몬스터 전리품 묶음 (등급이 높을수록 희귀한 것)
  const zid = String(zoneOfPlayer(sc)?.id ?? "").replace(/^d_/, ""), pool = Object.values(LT.LOOT).filter((l) => l.zid === zid && !l.pouch);
  // 값은 구역 단계 · 층 띠로 정해진다 (balance.js): 반은 전리품, 반은 골드 주머니
  const V = BAL.CHEST_V[tier] * BAL.valueOf(BAL.stageOf(zoneOfPlayer(sc)?.id, playerLayer(sc)?.lay)) * (0.8 + Math.random() * 0.4);
  const rw = [{ common: 6, uncommon: 2, rare: 0.4, epic: 0 }, { common: 5, uncommon: 3, rare: 0.8, epic: 0.1 }, { common: 3, uncommon: 4, rare: 2, epic: 0.4 }, { common: 2, uncommon: 4, rare: 3, epic: 1.2 }][tier];
  let left = V * 0.5;
  for (let k = 0; k < 12 && left > 0; k++) {
    const can = pool.filter((l) => l.value <= left * 1.15);
    if (!can.length) break;
    let r = Math.random() * can.reduce((s, l) => s + rw[l.rar], 0), pick = can[0];
    for (const l of can) if ((r -= rw[l.rar]) <= 0) { pick = l; break; }
    const n = Math.max(1, Math.min(pick.rar === "common" ? 4 : 2, Math.floor(left / pick.value)));
    push(LT.makeLoot(pick.lid, n)), (left -= pick.value * n);
  }
  // 골드 → 주머니
  for (const lid of LT.pouchesFor(V * 0.5 + Math.max(0, left))) push(LT.makeLoot(lid, 1));
  return out;
}
// 상자 창 열기: 가방 창 + 왼쪽 상자 창
function openChestWin(sc, st, tier) {
  const h = sc.hud?.();
  if (!h) return;
  h.frBag && closeBag(h);
  sc.fr.__chest = st;
  openBagOn(h, sc, { free: !1, legend: !1, chest: st, chestTier: tier });
}
const CHEST_AX = () => 14; // 화면 왼쪽 (2026-12-01)
// ── 상자 전리품 창 (2026-11-30 알비온식 작은 창 · 상자 모양): 아치 뚜껑 이름판 · 천 깐 칸 3열(휠로 넘김) · 예상 값 · 모두 가져가기 ──
function albChestWin(h, B, add, slotBox) {
  const sc = B.sc, fr = sc.fr, { ct } = R, st = B.opts.chest, tier = B.opts.chestTier ?? 0, ADD = R.zt.BlendModes.ADD, L = CHA.CL;
  const AX = CHEST_AX(), AY = 22; // 왼쪽 아래 상태판을 가리지 않게
  add(h.add.image(AX + 3, AY + 4, CHA.chestWinKey(h, tier)).setOrigin(0).setTint(0x000000).setAlpha(0.35).setDepth(90.8)); // 그림자
  add(h.add.image(AX, AY, CHA.chestWinKey(h, tier)).setOrigin(0).setDepth(91));
  add(h.add.zone(AX, AY, CHA.CW, CHA.CH).setOrigin(0).setInteractive().setDepth(90.6));
  const items = st.contents ?? [];
  add(ct(h, AX + L.plate[0], AY + L.plate[1] - 4, CHS.TIER_NAME[tier], "tiny", CHS.TIER_CSS[tier], { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(95));
  // 닫기
  const cl = add(h.add.image(AX + CHA.CW - 15, AY + 26, "alb_close").setOrigin(0).setDepth(96).setInteractive({ useHandCursor: !0 }));
  cl.on("pointerover", () => cl.setTexture("alb_close_hov")), cl.on("pointerout", () => cl.setTexture("alb_close")), cl.on("pointerdown", () => closeBag(h));
  // 안쪽 빛 (등급 색)
  const [cx0, cy0, cx1, cy1] = L.cav;
  const gl = add(h.add.image(AX + (cx0 + cx1) / 2, AY + cy0 + 6, "vx_glow").setTint(CHS.TIER_COLOR[tier]).setBlendMode(ADD).setDepth(92).setScale(4, 1.2).setAlpha(0.12 + tier * 0.07));
  h.tweens.add({ targets: gl, alpha: gl.alpha * 0.45, duration: 1100, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  // 칸 3열 × 보이는 4줄 (넘치면 휠)
  const COLS = 3, VR = 4, P = 31, rows = Math.max(VR, Math.ceil(items.length / COLS));
  B.chScroll = Math.max(0, Math.min(rows - VR, B.chScroll ?? 0));
  const GX = AX + cx0 + 18, GY = AY + cy0 + 18;
  for (let r = 0; r < VR; r++) for (let c2 = 0; c2 < COLS; c2++) {
    const i = (B.chScroll + r) * COLS + c2;
    slotBox(GX + c2 * 33, GY + r * P, { where: "chest", key: i }, { type: "chest", key: i }, "alb");
  }
  B.chestBox = { x: AX + cx0, y: AY + cy0, w: cx1 - cx0, h: cy1 - cy0, rows, VR };
  if (rows > VR) {
    const rx = AX + cx1 - 6, rh = cy1 - cy0 - 8, th = Math.max(10, Math.round((rh * VR) / rows));
    add(h.add.image(rx, AY + cy0 + 4, ALB.railKey(h, rh)).setOrigin(0).setDepth(93));
    add(h.add.image(rx, AY + cy0 + 4 + Math.round(((rh - th) * B.chScroll) / (rows - VR)), ALB.thumbKey(h, th)).setOrigin(0).setDepth(94));
  }
  // 예상 값 (판매소 기준)
  const val = items.reduce((s2, it) => s2 + (it ? sellValue(it) : 0), 0);
  add(ct(h, AX + 9, AY + L.valY, "예상 값", "tiny", "#c8b49a", { ...ALB.darkStyle }).setDepth(95));
  add(h.add.image(AX + CHA.CW - 14, AY + L.valY + 5, "icon_gold").setDepth(95));
  add(ct(h, AX + CHA.CW - 20, AY + L.valY, val.toLocaleString(), "tiny", "#ffe08a", { ...ALB.darkStyle }).setOrigin(1, 0).setDepth(95));
  albBtn(h, add, AX + 9, AY + L.btnY, CHA.CW - 18, "모두 가져가기", () => {
    let n = 0, full = !1;
    for (let i = 0; i < items.length; i++) if (items[i]) backToBag(fr, items[i]) ? ((items[i] = null), n++) : (full = !0);
    n && R.j.play("coin", 0.8);
    full && ((B.msg = "가방이 가득 찼습니다"), R.j.play("error", 0.5));
    renderBag(h);
  }, { style: items.some(Boolean) ? "red" : "off", h: 15 });
}
const KO2K = { 무기: "weapon", 스킬: "skill", 마법: "magic", 방어구: "armor", 각인: "rune" };
// magicW: 마법이 나올 무게 (2026-11-29 마법 제한 — 기본 0: 몬스터·일반 상자에서는 마법이 안 나온다. 황금·전설 상자 · 보스만 준다)
export function randomItem(sc, hint, up = 0, magicW = 0) {
  const reg = sc.currentRegion?.()?.idx ?? 0;
  let kinds = null;
  if (hint) for (const [ko, k] of Object.entries(KO2K)) hint.includes(ko) && (kinds = [...(kinds ?? []), k]);
  kinds && !magicW && (kinds = kinds.filter((k) => k !== "magic")), kinds && !kinds.length && (kinds = null);
  const w = { weapon: 2, skill: 3, magic: magicW, armor: 1.6, rune: 2.4 };
  const pool = IT.dropPool(BAL.itemRegion(reg + 1), kinds).filter((x) => w[x.kind] > 0);
  let tot = pool.reduce((s, x) => s + w[x.kind], 0);
  let r = Math.random() * tot;
  const g = Math.min(IT.GRADE_MAX, IT.dropGrade(reg) + up);
  for (const x of pool) if ((r -= w[x.kind]) <= 0) return IT.makeBase(x.id, g);
  return IT.makeBase(pool[0]?.id ?? "G01", g);
}

// ── 줍기 ─────────────────────────────────────────────
// ── 떨어진 물건 (2026-11-29 경제 개편 3단계): 현실처럼 — 튀어나와 포물선 · 무게에 맞게 튕기고 구르다 멈춘다 ──
//   희귀도마다 떨어질 때 빛 · 소리가 다르다 (영웅 = 빛기둥). 자석처럼 끌려오지 않는다: F로 줍는다 (꾹 누르면 연달아)
const PICK_R = 26;
const pickRar = (k) => (k.stone ? "uncommon" : k.item ? (LT.isLoot(k.item) ? LT.LOOT[k.item.lid]?.rar ?? "common" : ({ common: "common", uncommon: "uncommon", rare: "rare", epic: "epic", legendary: "epic" })[IT.RARITY_OF(k.item)] ?? "rare") : "common");
const pickW = (k) => (k.item && LT.isLoot(k.item) ? LT.LOOT[k.item.lid]?.w ?? 1 : k.stone ? 0.6 : 1.1);
function dropItem(sc, x, y, item, stone = !1) {
  if (!item && !stone) return;
  const ADD = R.zt.BlendModes.ADD;
  const key = stone ? "fr_stone" : itemIcon(sc, item);
  const s = sc.add.image(x, y, key).setDepth(24).setScale(stone ? 1 : 0.8);
  const k = { s, b: null, x, y, item, stone, t: 0, ground: !1, rot: 0 };
  const rar = pickRar(k), w = pickW(k), col = LT.RAR_COL[rar];
  // 무거울수록 덜 날아간다
  k.vx = rnd(-75, 75) * (1.25 - Math.min(1, w) * 0.45);
  k.vy = -(190 + Math.random() * 110) * (1.15 - Math.min(1.2, w) * 0.25);
  k.spin = rnd(-9, 9) * (1.3 - Math.min(1, w) * 0.5);
  k.w = w, k.rar = rar;
  // 희귀 이상: 은은한 빛 · 영웅: 빛기둥
  if (rar === "rare" || rar === "epic") k.b = sc.add.image(x, y, "fr_beam").setOrigin(0.5, 1).setTint(col).setDepth(23).setBlendMode(ADD).setAlpha(rar === "epic" ? 0.85 : 0.45).setScale(rar === "epic" ? 1.1 : 0.6, rar === "epic" ? 1.6 : 0.55);
  sc.fr.pickups.push(k);
  rar !== "common" && sc.fx.burst("glow", x, y, rar === "epic" ? 16 : rar === "rare" ? 9 : 4, col);
  rar === "epic" ? (R.j.play("magic", 0.7), sc.fx.anim?.("ring", x, y, { scale: 1.2, tint: col })) : rar === "rare" && R.j.play("coin", 0.8);
}
function gainStoneDrop(sc, x, y) {
  dropItem(sc, x, y, null, !0);
}
// 골드 → 주머니 (엔진 dropGold · 상자 · 보스): 동전 대신 줍는 주머니
export function dropPouches(sc, x, y, gold) {
  if (!sc.fr) return;
  LT.pouchesFor(gold).forEach((lid, i) => sc.time.delayedCall(i * 60, () => sc.fr && dropItem(sc, x, y - 6, LT.makeLoot(lid, 1))));
}
// 지역 재료: 가방 칸을 쓰지 않는다. 쓰러지면 잃는다
function dropMat(sc, x, y, n = 1) {
  return; // 재료는 뺐다 (상점은 골드만)
}
function gainMat(sc, id) {
  const fr = sc.fr, m = IT.MATS[id];
  fr.mats = fr.mats ?? {};
  fr.mats[id] = (fr.mats[id] ?? 0) + 1;
  sc.fx.text(sc.player.cx, sc.player.body.y - 30, `${m.name} +1`, m.css);
  R.j.play("coin");
}
function updatePickups(sc, dt) {
  const fr = sc.fr, p = sc.player, C = sc.collider;
  let near = null, nd = PICK_R;
  for (let i = fr.pickups.length - 1; i >= 0; i--) {
    const k = fr.pickups[i];
    k.t += dt;
    if (!k.ground) {
      k.vy = Math.min(560, k.vy + 900 * dt);
      // 벽에 부딪히면 튕겨 나온다
      const nx = k.x + k.vx * dt;
      C.solidAtPx(nx + Math.sign(k.vx) * 5, k.y) ? (k.vx = -k.vx * 0.35) : (k.x = nx);
      const ny = k.y + k.vy * dt;
      if (k.vy > 0 && C.solidAtPx(k.x, ny + 7)) {
        let gy = Math.floor(ny + 7);
        while (gy > ny - 12 && C.solidAtPx(k.x, gy - 1)) gy--;
        k.y = gy - 7;
        // 세게 떨어지면 튕긴다 (가벼울수록 더) · 약하면 내려앉아 구른다
        const bounce = Math.max(0.12, 0.46 - k.w * 0.16);
        if (k.vy > 95) {
          k.vy = -k.vy * bounce;
          k.vx *= 0.72;
          k.spin *= 0.6;
          k.vy < -70 && (sc.fx.burst("dust", k.x, gy - 1, 2, 0xb8a888), R.j.play("land", 0.12 + Math.min(0.2, k.w * 0.1)));
        } else (k.ground = !0), (k.vy = 0);
      } else if (k.vy < 0 && C.solidAtPx(k.x, ny - 7)) k.vy = 0;
      else k.y = ny;
      k.rot += k.spin * dt;
      // 구멍으로 한참 떨어졌거나 오래 떠 있으면 플레이어 발밑으로 (월드 y는 900을 훨씬 넘는다 — 예전 기준이 물건을 플레이어에 붙여 두던 버그)
      (k.y > p.body.y + 700 || k.t > 6) && ((k.y = p.body.y - 24), (k.x = p.cx + rnd(-10, 10)), (k.vy = 0), (k.t = 0.3));
    } else {
      // 구르기: 마찰로 멈춘다 · 발밑이 비면 다시 떨어진다
      if (Math.abs(k.vx) > 3) {
        const nx = k.x + k.vx * dt;
        C.solidAtPx(nx + Math.sign(k.vx) * 5, k.y) ? (k.vx = -k.vx * 0.3) : (k.x = nx);
        k.rot += (k.vx * dt) / 7;
        k.vx *= Math.max(0, 1 - dt * (3 + k.w * 4));
      } else {
        k.vx = 0;
        // 넘어진 자세로 천천히 눕는다 (가장 가까운 눕는 각)
        const rest = Math.round(k.rot / (Math.PI / 2)) * (Math.PI / 2);
        k.rot += (rest - k.rot) * Math.min(1, dt * 8);
      }
      !C.solidAtPx(k.x, k.y + 9) && (k.ground = !1);
    }
    k.s.setPosition(k.x, k.y).setRotation(k.rot);
    k.b && k.b.setPosition(k.x, k.y + 7).setAlpha((k.rar === "epic" ? 0.7 : 0.35) + Math.sin(k.t * 4) * 0.15);
    // 희귀 이상: 바닥에서 가끔 반짝
    k.ground && (k.rar === "rare" || k.rar === "epic") && Math.random() < dt * 2 && sc.fx.burst("glow", k.x + rnd(-5, 5), k.y + rnd(-5, 3), 1, LT.RAR_COL[k.rar]);
    const d = dist2(k.x, k.y, p.cx, p.cy - 4);
    k.t > 0.25 && d < nd && ((nd = d), (near = k));
  }
  fr.pickNear = near; // 이름 표시는 하지 않는다 (2026-11-29)
  // F를 꾹 누르고 있으면 연달아 줍는다
  if (sc.frPickHeld && near) {
    fr.pickCd = (fr.pickCd ?? 0) - dt;
    fr.pickCd <= 0 && ((fr.pickCd = 0.13), pickUp(sc, near));
  } else fr.pickCd = 0.18;
}
// F 한 번: 가까운 물건을 줍는다 (주웠으면 true → 상호작용은 하지 않는다)
export function pickNear(sc) {
  const k = sc?.fr?.pickNear;
  if (!k || sc.player?.dead) return !1;
  pickUp(sc, k);
  return !0;
}
function pickUp(sc, k) {
  const fr = sc.fr, p = sc.player, i = fr.pickups.indexOf(k);
  if (i < 0) return;
  const fits = k.stone ? stoneFits(fr) : LT.isLoot(k.item) ? !!stackIn(fr.bag, k.item) || fr.bag.length < fr.bagMax : fr.bag.length < fr.bagMax;
  if (!fits) {
    (fr.fullWarn ?? 0) < Date.now() && ((fr.fullWarn = Date.now() + 1500), sc.fx.text(p.cx, p.body.y - 36, "가방이 가득 찼습니다", "#ffb0a0"), R.j.play("error", 0.5));
    return;
  }
  fr.pickups.splice(i, 1);
  // 손으로 빨려 들어가는 짧은 연출
  const s = k.s, b = k.b;
  b?.destroy();
  sc.tweens.add({ targets: s, x: p.cx, y: p.cy - 6, scale: 0.3, alpha: 0.4, duration: 120, onComplete: () => s.destroy() });
  k.stone ? gainStone(sc, 1) : gain(sc, k.item);
}
// 가방이 가득 차서 발밑에 남아 있던 물건은 F로 다시 줍는다 (저절로 들어가지 않는다)
function pullWaiting(sc) {}
// 융합석은 가방 칸 하나에 쌓인다 (2026-11-29)
export const stoneCount = (fr) => (fr?.bag ?? []).reduce((s, it) => s + (isStone(it) ? it.count ?? 1 : 0), 0);
const stoneFits = (fr) => fr.bag.some(isStone) || fr.bag.length < fr.bagMax;
function addStones(fr, n) {
  const st = fr.bag.find(isStone);
  if (st) return ((st.count = (st.count ?? 1) + n), !0);
  if (fr.bag.length >= fr.bagMax) return !1;
  fr.bag.push(mkStone(n));
  return !0;
}
export function gainStone(sc, n = 1) {
  const h = sc.hud?.(), p = sc.player;
  if (!addStones(sc.fr, n)) {
    for (let i = 0; i < n; i++) p && dropItem(sc, p.cx + p.facing * 18, p.body.y - 20, null, !0);
    h?.toast("가방이 가득 찼다 (바닥에 둠)", "#ffb0a0");
    return;
  }
  R.j.play("coinBig");
}
export function gain(sc, item) {
  const fr = sc.fr;
  const h = sc.hud?.();
  if (LT.isLoot(item)) {
    const st = stackIn(fr.bag, item);
    if (st) return void ((st.count = (st.count ?? 1) + (item.count ?? 1)), R.j.play("coin", 0.6));
    if (fr.bag.length < fr.bagMax) return void (fr.bag.push(item), R.j.play("coin", 0.6));
    const p = sc.player;
    dropItem(sc, p.cx + p.facing * 18, p.body.y - 20, item);
    h?.toast("가방이 가득 찼다 (바닥에 둠)", "#ffb0a0");
    return;
  }
  fr.found++;
  noteFound(fr, item);
  // 주운 물건은 늘 가방으로 (자동 장착 없음 · 2026-11-30)
  if (fr.bag.length < fr.bagMax) {
    fr.bag.push(item);
    SND.ui("pickup", "buy");
  } else {
    // 가방이 가득 참: 팔지 않고 바닥에 떨어뜨린다
    fr.found--;
    const p = sc.player;
    dropItem(sc, p.cx + p.facing * 18, p.body.y - 20, item);
    h?.toast("가방이 가득 찼다 (바닥에 둠)", "#ffb0a0");
  }
}
const rarCss = (it) => IT.RARITY_CSS[IT.RARITY_OF(it)];
function autoSlot(fr, it) {
  if (it.kind === "skill") return !fr.equip.s1 ? "s1" : !fr.equip.s2 ? "s2" : !fr.equip.magic ? "magic" : null;
  if (it.kind === "magic") return !fr.equip.magic ? "magic" : !fr.equip.s2 ? "s2" : !fr.equip.s1 ? "s1" : null;
  return null;
}

// ── 레벨업·유물·상점 카드 ───────────────────────────
let OFF = 0;
function offerDef(sc, item, stone) {
  const id = `fro_${OFF++}`;
  const kind = stone ? "stone" : item.kind;
  const icon = { weapon: "frw", skill: "frs", magic: "frm", armor: "fra", rune: "frg", stone: "frstone" }[kind];
  R.Ee[id] = {
    id,
    iconKey: stone ? null : itemIcon(sc, item),
    name: stone ? "융합석" : item.name,
    rarity: stone ? "rare" : IT.RARITY_OF(item),
    icon,
    color: stone ? 0xff8a3a : item.el ? elColor(item.el) : item.relic ? 0xd070ff : 0xf0e0c0,
    tag: stone ? "재료" : `${IT.KIND_KO[item.kind]}${item.el ? " · " + IT.elName(item.el) : ""}`,
    relic: !1,
    max: 1,
    desc: () => (stone ? "거점 융합로에서 융합에 쓴다 · 살아 돌아와야 남는다" : IT.describe(item)),
    apply: () => (stone ? gainStone(sc, 1) : gain(sc, item)),
  };
  return { def: R.Ee[id], stack: 1 };
}
export function hookBuild(sc) {
  const b = sc.build;
  b.offerLevel = () => {
    const out = [];
    const seen = new Set();
    for (let i = 0; i < 3; i++) {
      if (Math.random() < 0.12) {
        out.push(offerDef(sc, null, !0));
        continue;
      }
      let it;
      for (let k = 0; k < 8 && (!it || seen.has(it.id)); k++) it = randomItem(sc);
      seen.add(it.id);
      out.push(offerDef(sc, it));
    }
    return out;
  };
  b.offerRelics = () => {
    const out = [];
    const rid = sc.fr.relicIds.shift();
    rid && out.push(offerDef(sc, IT.makeBase(rid)));
    while (out.length < 3) out.push(Math.random() < 0.3 ? offerDef(sc, null, !0) : offerDef(sc, randomItem(sc)));
    return out;
  };
  b.offerShop = () => [offerDef(sc, randomItem(sc)), offerDef(sc, randomItem(sc)), offerDef(sc, null, !0)];
}
// ④ 구역 보스 체력·공격: 보통 몬스터의 D.hp배 (없으면 BOSS_FLOW.hp)
function bossStats(e, zid, D) {
  try { e.maxHp = e.hp = BAL.bigHp(D.id, SE, zid, D.hp ?? BAL.BOSS_FLOW.hp); } catch (er) { e.maxHp = e.hp = Math.round(e.maxHp * (D.hp ?? BAL.BOSS_FLOW.hp)); }
  e.atk *= D.atk ?? BAL.BOSS_FLOW.atk;
}
export const bossCam = (sc) => BR.cam(sc);
export function onBossKilled(sc, T) {
  try { fameOnKill(sc, { def: {} }, 40); } catch (e) {}
  const fr = sc.fr;
  if (!fr) return;
  // 보스: 35%로 마법 하나 (마법을 얻는 몇 안 되는 길) — 숫자는 balance.js BOSS_FLOW
  const BF = BAL.BOSS_FLOW;
  if (Math.random() < (BF.magic ?? 0.35)) {
    const mg = randomItem(sc, "마법", 1, 1);
    mg?.kind === "magic" && sc.time.delayedCall(400, () => sc.fr && dropItem(sc, T.cx, T.cy - 10, mg));
  }
  T.def?.relic && fr.relicIds.push(T.def.relic);
  gainStone(sc, BF.stones ?? 1);
  // 전설 레시피: 생기면 BF.legend 확률로 여기서 준다 (지금 0)
  const [bx, by] = T?.body ? tc(T) : [sc.player.cx, sc.player.cy];
  dropMat(sc, bx, by - 6, 6 + Math.floor(Math.random() * 4));
  fr.restPending = 1;
}

// ── 귀환 표석: 5초 동안 곁에 머물러야 한다. 맞거나 멀어지면 끊긴다 ─────
const WAY_T = 5;
export function waystone(evm, chunk, x, y) {
  const sc = evm.s;
  const ADD = R.zt.BlendModes.ADD;
  const spr = sc.add.image(x, y + 1, "fr_waystone").setOrigin(0.5, 1).setDepth(5);
  const glow = sc.add.image(x, y - 18, "vx_glow").setTint(0x80f0ff).setBlendMode(ADD).setAlpha(0.3).setScale(1.3).setDepth(4);
  const gfx = sc.add.graphics().setDepth(40);
  const PROMPT = "귀환 (5초 집중)";
  const o = { chunk, x, y, sprites: [spr, glow, gfx], alive: !0, prompt: PROMPT };
  let ch = null, t = 0, fxT = 0;
  const stop = (msg) => {
    ch = null;
    gfx.clear();
    o.prompt = PROMPT;
    msg && sc.fx.text(sc.player.cx, sc.player.body.y - 40, msg, "#ff9a8a");
    msg && R.j.play("error");
  };
  o.update = (dt) => {
    t += dt;
    glow.setAlpha((ch ? 0.6 : 0.25) + Math.sin(t * 3) * 0.1);
    if (!ch) return;
    const p = sc.player;
    if (p.dead || sc.dying) return stop();
    if (Math.abs(p.cx - x) > 48 || Math.abs(p.body.y - y) > 40) return stop("귀환이 끊겼다 · 표석에서 멀어짐");
    if (p.hp < ch.hp) return stop("귀환이 끊겼다 · 공격받음");
    ch.hp = p.hp;
    ch.t += dt;
    const f = Math.min(1, ch.t / WAY_T);
    const hx = p.cx, hy = p.body.y - 50;
    gfx.clear();
    gfx.lineStyle(4, 0x0a1418, 0.7).beginPath().arc(hx, hy, 10, 0, Math.PI * 2).strokePath();
    gfx.lineStyle(3, 0x80f0ff, 1).beginPath().arc(hx, hy, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f).strokePath();
    gfx.lineStyle(1, 0x80f0ff, 0.25 + 0.5 * f).lineBetween(x, y - 18, hx, p.body.y - 14);
    fxT -= dt;
    fxT <= 0 && ((fxT = 0.12), sc.fx.burst("glow", p.cx + rnd(-10, 10), p.body.y - rnd(0, 26), 1, 0x80f0ff));
    if (ch.t >= WAY_T) {
      ch = null;
      gfx.clear();
      o.prompt = void 0;
      sc.fx.burst("rise", p.cx, p.cy, 40, 0x80f0ff);
      sc.cameras.main.flash(300, 160, 240, 255);
      R.j.play("portal");
      sc.extract?.();
    }
  };
  o.interact = () => {
    if (ch || sc.dying || sc.player.dead) return;
    ch = { t: 0, hp: sc.player.hp };
    o.prompt = "집중 중… 맞거나 멀어지면 끊긴다";
    sc.hud?.()?.toast("귀환 집중 시작 · 5초 버텨라", "#80f0ff");
    R.j.play("magic");
  };
  return o;
}

// ── B 귀환 (2026-11-28, 알비온식) ─────────────────────
//   B를 누르면 5초 집중 → 거점으로. 움직이거나 맞으면 끊긴다. 전투 중(가까운 적이 나를 노림·4초 안에 맞음)에는 못 쓴다
//   비용 = (기본 + 가방 아이템 수 × 아이템당) × 늘림^(거점까지 지역 수 − 1) — 재료는 10개를 아이템 1개로 센다
//   탐험 골드에서 먼저, 모자라면 모아 둔 골드에서 낸다
const RECALL_T = 5, RECALL_BASE = 30, RECALL_PER_ITEM = 5, RECALL_GROW = 1.4; // 처치 골드가 없어진 만큼 낮춤 (11/30)
const HOPS = new Map();
// 거점에서 몇 구역 떨어졌나 (출구로 이어진 길 기준, 숨은 던전은 바깥 구역 +1)
export function hubHops(z) {
  if (!z) return 1;
  if (z.kind === "dungeon") return hubHops(ZN.zoneOfPocket(z)) + 1;
  if (HOPS.has(z.id)) return HOPS.get(z.id);
  const dist = new Map([[ZN.HUB_ID, 0]]), q = [ZN.HUB_ID];
  const nb = (id) => (id === ZN.HUB_ID ? Object.values(ZN.BY_ID).filter((t) => t.kind === "zone" && ZN.exitList(t).some((e) => e.to === ZN.HUB_ID)).map((t) => t.id) : ZN.exitList(ZN.BY_ID[id]).map((e) => e.to));
  while (q.length) {
    const a = q.shift();
    for (const b of nb(a)) if (!dist.has(b) && (b === ZN.HUB_ID || ZN.BY_ID[b])) (dist.set(b, dist.get(a) + 1), q.push(b));
  }
  for (const [id, d] of dist) id !== ZN.HUB_ID && HOPS.set(id, d);
  return HOPS.get(z.id) ?? 3;
}
export function recallItems(fr) {
  const mats = Object.values(fr?.mats ?? {}).reduce((a, b) => a + b, 0);
  return (fr?.bag?.length ?? 0) + Math.floor(mats / 10);
}
export function recallCost(sc) {
  const hops = hubHops(zoneOfPlayer(sc));
  return Math.round(((RECALL_BASE + recallItems(sc.fr) * RECALL_PER_ITEM) * Math.pow(RECALL_GROW, Math.max(0, hops - 1))) / 10) * 10;
}
const goldHave = (sc) => Math.floor((sc.run?.gold ?? 0) + (sc.run?.milestoneGold ?? 0)) + Math.floor(R.it.data.gold ?? 0);
function payGold(sc, n) {
  const run = sc.run, a = Math.min(n, Math.max(0, Math.floor(run.gold)));
  run.gold -= a;
  n -= a;
  n > 0 && (R.it.data.gold = Math.max(0, (R.it.data.gold ?? 0) - n));
  R.it.write();
}
const recallSay = (sc, msg, col = "#ff9a8a") => {
  const p = sc.player;
  sc.fx.text(p.cx, p.body.y - 44, msg, col);
};
function inCombat(sc) {
  const p = sc.player;
  if (sc.time.now - (sc.frLastHurt ?? -1e9) < 4000) return !0;
  return (sc.enemies ?? []).some((e) => !e.dead && e.aggro && Math.abs(e.cx - p.cx) < 360 && Math.abs(e.body.y - p.body.y) < 200);
}
export function toggleRecall(sc) {
  if (!sc?.fr || !sc.player || sc.dying || sc.player.dead || sc.frLoad || sc.zoneBusy) return;
  if (sc.frRecall) return void stopRecall(sc, "귀환을 멈췄다", "#c8c8d0");
  if (sc.hud?.()?.modalOpen) return;
  if (sc.frDuel) return;
  if (GF2.sealedIn(sc)) return void (recallSay(sc, "돌문이 닫혀 있다"), R.j.play("error"));
  if (sc.bossLock) return void (recallSay(sc, "쇠살문이 닫혀 있다"), R.j.play("error"));
  if (inCombat(sc)) return void (recallSay(sc, "전투 중에는 귀환할 수 없다"), R.j.play("error"));
  const cost = recallCost(sc);
  if (goldHave(sc) < cost) return void (recallSay(sc, `골드 부족 · 귀환 ${cost.toLocaleString()}G`), R.j.play("error"));
  const p = sc.player;
  // 귀환하는 동안 무기를 집어넣는다 (끊기면 다시 꺼낸다 · 2026-11-29)
  p.weapons && (p.weapons.sheathed = !0);
  R.j.play("swing", 0.25);
  sc.frRecall = { t: 0, hp: p.hp, x: p.cx, y: p.body.y, cost, fxT: 0, g: sc.add.graphics().setDepth(40), txt: R.ct(sc, p.cx, p.body.y - 64, "", "tiny", "#bff4ff", { stroke: "#0a1418", strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(41) };
  R.j.play("magic");
}
function stopRecall(sc, msg, col) {
  const C = sc.frRecall;
  if (!C) return;
  C.g.destroy();
  C.txt.destroy();
  sc.frRecall = null;
  // 끊겼으면 무기를 다시 꺼낸다 (귀환이 끝난 경우는 extract가 그대로 숨긴 채 떠난다)
  const W = sc.player?.weapons;
  msg !== void 0 && W && (W.sheathed = !1);
  msg && (recallSay(sc, msg, col), R.j.play("error"));
}
export function recallTick(sc, dt) {
  const C = sc.frRecall;
  if (!C) return;
  const p = sc.player;
  if (!p || p.dead || sc.dying || sc.frLoad) return stopRecall(sc, ""); // 빈 글 = 알림 없이 무기만 다시 꺼냄
  if (Math.abs(p.cx - C.x) > 6 || Math.abs(p.body.y - C.y) > 10) return stopRecall(sc, "귀환이 끊겼다 · 움직임");
  if (p.hp < C.hp) return stopRecall(sc, "귀환이 끊겼다 · 공격받음");
  C.hp = p.hp;
  C.t += dt;
  const f = Math.min(1, C.t / RECALL_T), hx = p.cx, hy = p.body.y - 50;
  // 집중 막대 + 남은 시간·비용
  const g = C.g.clear(), W = 44;
  g.fillStyle(0x0a1418, 0.85).fillRect(hx - W / 2 - 1, hy - 1, W + 2, 6);
  g.fillStyle(0x80f0ff, 1).fillRect(hx - W / 2, hy, W * f, 4);
  g.fillStyle(0xffffff, 0.35).fillRect(hx - W / 2, hy, W * f, 1);
  // 발밑 룬 고리 두 겹 (서로 반대로 돈다) + 차오르는 빛 기둥
  const gy = p.body.y, rot = C.t * 1.6;
  for (const [rx, ry, n, dir, a0] of [[30 + 6 * f, 7 + 1.5 * f, 10, 1, 0.5], [18, 4.2, 6, -1, 0.7]]) {
    g.lineStyle(1, 0x80f0ff, (0.3 + 0.45 * f) * a0).strokeEllipse(hx, gy, rx * 2, ry * 2);
    for (let i = 0; i < n; i++) {
      const a = dir * rot + (i / n) * Math.PI * 2;
      g.fillStyle(0xbff8ff, 0.35 + 0.55 * f).fillRect(Math.round(hx + Math.cos(a) * rx) - 1, Math.round(gy + Math.sin(a) * ry), 2, 1);
    }
  }
  g.fillStyle(0x80f0ff, 0.04 + 0.1 * f).fillRect(hx - 10, gy - 30 - 90 * f, 20, 30 + 90 * f);
  g.fillStyle(0xe8fcff, 0.05 + 0.12 * f).fillRect(hx - 3, gy - 30 - 90 * f, 6, 30 + 90 * f);
  const s = `귀환 ${(RECALL_T - C.t).toFixed(1)}초 · ${C.cost.toLocaleString()}G`;
  C.txt.text !== s && C.txt.setText(s);
  C.txt.setPosition(hx, hy - 3);
  C.fxT -= dt;
  // 둘레에서 빛 알갱이가 소용돌이치며 모여든다
  if (C.fxT <= 0) {
    C.fxT = 0.11 - 0.05 * f;
    const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 30;
    const m = sc.add.image(hx + Math.cos(a) * r, gy - 14 + Math.sin(a) * r * 0.5, "vx_px").setTint(0xbff8ff).setBlendMode(R.zt.BlendModes.ADD).setDepth(41).setScale(1.5);
    sc.tweens.add({ targets: m, x: hx + rnd(-3, 3), y: gy - 18 - rnd(0, 20), alpha: 0.2, scale: 0.6, duration: 600, ease: "Cubic.easeIn", onComplete: () => m.destroy() });
  }
  if (C.t < RECALL_T) return;
  if (goldHave(sc) < C.cost) return stopRecall(sc, "골드 부족");
  payGold(sc, C.cost);
  stopRecall(sc);
  sc.extract?.();
}
// ── 귀환 연출 (2026-11-29): 글·화면 확대 없이 — 빛 알갱이가 모이고 → 빛기둥이 내려와 → 몸이 빛으로 가늘어지며 떠오른다 → 번쩍 ──
let RECALL_ARRIVE = !1;
const ghostOf = (sc, p) => {
  const s = p.sprite, g = HERO.ghostTex(p);
  return sc.add.sprite(s.x, s.y, g.key, g.frame).setOrigin(s.originX, s.originY).setFlipX(s.flipX).setDepth(s.depth + 0.1);
};
export function recallFx(sc, done) {
  const p = sc.player, ADD = R.zt.BlendModes.ADD, x = p.cx, gy = p.body.y;
  p.body.vx = 0;
  R.j.play("magic", 0.8);
  // 1) 빛 알갱이가 사방에서 모인다
  for (let i = 0; i < 30; i++) {
    const a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 50;
    const m = sc.add.image(x + Math.cos(a) * r, gy - 16 + Math.sin(a) * r * 0.6, "vx_px").setTint(i % 3 ? 0x9af0ff : 0xffffff).setBlendMode(ADD).setDepth(42).setScale(2);
    sc.tweens.add({ targets: m, x, y: gy - 16, scale: 0.5, duration: 420 + Math.random() * 120, ease: "Cubic.easeIn", onComplete: () => m.destroy() });
  }
  const ring = sc.add.image(x, gy - 2, "vx_glow").setTint(0x80f0ff).setBlendMode(ADD).setDepth(39).setScale(3, 0.8).setAlpha(0.6);
  sc.tweens.add({ targets: ring, scaleX: 0.8, scaleY: 0.3, alpha: 1, duration: 520, ease: "Cubic.easeIn" });
  // 2) 빛기둥이 위에서 내려꽂힌다
  sc.time.delayedCall(520, () => {
    R.j.play("portal", 0.9);
    const beam = sc.add.image(x, gy + 2, "fr_beam").setOrigin(0.5, 1).setTint(0xbff8ff).setBlendMode(ADD).setDepth(43).setScale(0.5, 0).setAlpha(1);
    sc.tweens.add({ targets: beam, scaleY: 3.4, scaleX: 3, duration: 160, ease: "Cubic.easeOut" });
    sc.fx.shake?.(2);
    // 3) 몸이 빛으로 가늘어지며 떠오른다 (진짜 그림은 숨기고 같은 모습의 그림자를 움직인다)
    const gh = ghostOf(sc, p).setTintFill(0xe8fcff);
    p.sprite.setVisible(!1), p.shadow?.setVisible(!1), p.weapons?.hide?.();
    sc.tweens.add({ targets: gh, scaleX: 0.12, scaleY: 1.7, y: gh.y - 26, duration: 420, delay: 120, ease: "Cubic.easeIn" });
    sc.tweens.add({ targets: gh, alpha: 0, duration: 200, delay: 460, onComplete: () => gh.destroy() });
    sc.time.delayedCall(560, () => {
      sc.cameras.main.flash(260, 190, 245, 255);
      for (let i = 0; i < 22; i++) {
        const m = sc.add.image(x + rnd(-6, 6), gy - rnd(10, 50), "vx_px").setTint(0xbff8ff).setBlendMode(ADD).setDepth(44).setScale(1.6);
        sc.tweens.add({ targets: m, y: m.y - rnd(60, 140), x: m.x + rnd(-14, 14), alpha: 0, duration: 700 + Math.random() * 300, onComplete: () => m.destroy() });
      }
      sc.tweens.add({ targets: beam, scaleX: 0, alpha: 0, duration: 380, ease: "Cubic.easeIn", onComplete: () => beam.destroy() });
      sc.tweens.add({ targets: ring, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
    });
    sc.time.delayedCall(1000, () => ((RECALL_ARRIVE = !0), done()));
  });
}
// 거점 도착: 빛기둥이 내려오고 몸이 빛에서 다시 짜인다 (귀환으로 왔을 때만)
export function hubArrivalFx(sc) {
  if (!RECALL_ARRIVE || !sc.player?.sprite) return;
  RECALL_ARRIVE = !1;
  const p = sc.player, W = p.weapons, wv = null;
  // 화면이 밝아지는 동안(0.5초)은 숨겨 두고, 다 밝아진 뒤 빛기둥으로 내려온다
  p.sprite.setVisible(!1), W && (W.sheathed = !0), p.shadow?.setVisible(!1);
  sc.time.delayedCall(480, () => p.sprite?.active && arriveBeam(sc, p, W, wv));
}
function arriveBeam(sc, p, W, wv) {
  const ADD = R.zt.BlendModes.ADD, x = p.cx, gy = p.body.y;
  const beam = sc.add.image(x, gy + 2, "fr_beam").setOrigin(0.5, 1).setTint(0xbff8ff).setBlendMode(ADD).setDepth(43).setScale(3, 3.4).setAlpha(0.95);
  const gh = ghostOf(sc, p).setTintFill(0xe8fcff).setScale(0.12, 1.7).setY(p.sprite.y - 26).setAlpha(0);
  R.j.play("portal", 0.7);
  sc.tweens.add({ targets: gh, alpha: 1, duration: 140 });
  sc.tweens.add({ targets: gh, scaleX: 1, scaleY: 1, y: p.sprite.y, duration: 420, delay: 120, ease: "Back.easeOut" });
  sc.tweens.add({ targets: beam, scaleX: 0, alpha: 0, duration: 420, delay: 380, ease: "Cubic.easeIn", onComplete: () => beam.destroy() });
  sc.time.delayedCall(560, () => {
    gh.destroy();
    p.sprite.setVisible(!0), W && (W.sheathed = !1);
    p.sprite.setTintFill(0xe8fcff);
    sc.time.delayedCall(90, () => p.sprite.clearTint());
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, m = sc.add.image(x, gy - 14, "vx_px").setTint(0xbff8ff).setBlendMode(ADD).setDepth(44).setScale(1.6);
      sc.tweens.add({ targets: m, x: x + Math.cos(a) * rnd(30, 60), y: gy - 14 + Math.sin(a) * rnd(12, 30), alpha: 0, duration: 600, onComplete: () => m.destroy() });
    }
  });
}

// ── 물속 산소 (2026-11-28) ─────────────────────────────
//   머리가 물에 잠기면 산소가 OXY_T초 동안 줄어든다 (머리 위 거품 10개). 다 떨어지면 0.5초마다 최대 체력 5%씩 잃고 화면 가장자리가 어두워진다.
//   물 밖에서는 초당 30%씩 다시 찬다. 장비 효과 afx.oxy(초)로 늘릴 수 있다
const OXY_T = 10, OXY_REFILL = 0.3, DROWN_TICK = 0.5, DROWN_PCT = 0.05;
export function oxygenTick(sc, dt) {
  const fr = sc.fr, p = sc.player;
  if (!fr || !p || p.dead) return;
  fr.oxy ??= 1;
  const under = !!p.body.headWater, max = OXY_T + (fr.afx?.oxy ?? 0);
  if (under) fr.oxy = Math.max(0, fr.oxy - dt / max);
  else fr.oxy = Math.min(1, fr.oxy + dt * OXY_REFILL);
  // 입에서 거품
  under && (fr.oxyFx = (fr.oxyFx ?? 0) - dt) <= 0 && ((fr.oxyFx = fr.oxy > 0 ? 0.45 : 0.15), sc.fx.burst("rise", p.cx + p.facing * 4, p.body.y - 20, fr.oxy > 0 ? 1 : 3, 0xcfeeff));
  // 숨이 막힘
  if (under && fr.oxy <= 0) {
    if ((fr.drownT = (fr.drownT ?? 0) + dt) >= DROWN_TICK) {
      fr.drownT = 0;
      const d = Math.max(1, Math.round(p.maxHp * DROWN_PCT));
      p.hp -= d;
      sc.fx.number(p.cx, p.body.y - 30, `-${d}`, "#7fc8ff", !1);
      R.j.play("playerHurt", 0.6);
      sc.fx.shake(1.5);
      p.hp <= 0 && ((p.hp = 0), (sc.frDeathCause = { name: "익사", el: "water" }), p.die());
    }
  } else fr.drownT = 0;
  // 머리 위 거품 막대
  const g = sc.frOxyG?.active ? sc.frOxyG : (sc.frOxyG = sc.add.graphics().setDepth(40)); // Run scene object is reused every sortie: a destroyed graphic must be remade
  g.clear();
  if (fr.oxy < 1) {
    const n = 10, left = fr.oxy * n, x0 = p.cx - (n * 6) / 2 + 3, y = p.body.y - p.body.h - 14;
    for (let i = 0; i < n; i++) {
      const f = Math.max(0, Math.min(1, left - i)), x = x0 + i * 6;
      g.lineStyle(1, 0x0a1a2a, 0.8).strokeCircle(x, y, 2.6);
      f > 0 && (g.fillStyle(0xbfe8ff, 0.95).fillCircle(x, y, 2.3 * Math.max(0.35, f)), g.fillStyle(0xffffff, 0.9).fillRect(x - 1, y - 2, 1, 1));
    }
  }
  // 숨 막힘: 화면 가장자리 어둡게 (HUD)
  const h = sc.hud?.();
  if (h) {
    const v = h.frDrownV?.active ? h.frDrownV : ((h.frDrownA = null), (h.frDrownV = h.add.graphics().setDepth(-3).setScrollFactor(0)));
    const a = under && fr.oxy <= 0 ? 0.55 + 0.15 * Math.sin(sc.time.now / 160) : fr.oxy < 0.3 && under ? (0.3 - fr.oxy) * 1.2 : 0;
    if (a !== h.frDrownA) {
      h.frDrownA = a;
      v.clear();
      if (a > 0) {
        const W = R.ot, Hh = R.xt;
        for (let i = 0; i < 12; i++) {
          const t = a * (1 - i / 12) * 0.5;
          v.fillStyle(0x020a16, t).fillRect(0, i * 4, W, 4).fillRect(0, Hh - (i + 1) * 4, W, 4).fillRect(i * 5, 0, 5, Hh).fillRect(W - (i + 1) * 5, 0, 5, Hh);
        }
      }
    }
  }
}

// ── 휴식처 (보스 처치 후) ───────────────────────────
export function maybeRest(sc) {
  const fr = sc.fr;
  if (!fr || !fr.restPending || sc.relicQueue > 0 || sc.build.pending > 0 || sc.levelDelay > 0) return !1;
  const h = sc.hud();
  if (!h || h.modalOpen) return !1;
  fr.restPending = 0;
  openRest(sc);
  return !0;
}
function openRest(sc) {
  const h = sc.hud();
  const p = sc.player;
  const fr = sc.fr;
  const reg = sc.currentRegion();
  h.choice(`휴식처 · ${reg.name}`, `화로가 타오른다. 융합석 ${stoneCount(fr)} · 가방 ${fr.bag.length}/${fr.bagMax}`, [
    { label: "상점", desc: "아이템·융합석·회복약", icon: "icon_gold", cb: () => (sc.openShop((fr.restShop = fr.restShop ?? {})), sc.time.delayedCall(30, () => waitClose(sc, () => openRest(sc)))) },
    {
      label: "회복의 샘",
      desc: fr.springUsed ? "이미 사용했다" : "체력을 모두 회복하고 상태 이상을 씻어낸다",
      icon: "icon_heart",
      enabled: !fr.springUsed,
      cb: () => {
        fr.springUsed = !0;
        p.heal(p.maxHp);
        p.statuses.clear();
        fr.mana = fr.maxMana;
        sc.fx.burst("rise", p.cx, p.cy, 30, 0x80f0ff);
        R.j.play("heal");
        sc.time.delayedCall(30, () => openRest(sc));
      },
    },
    { label: "거점으로 귀환", desc: "지금까지 얻은 것을 모두 가지고 돌아간다", icon: "icon_check", cb: () => sc.extract?.() },
    { label: "출발", desc: "다음 지역으로 · 더 깊이, 더 위험하게", cb: () => ((fr.restShop = null), (fr.springUsed = !1)) },
  ]);
}
function waitClose(sc, cb) {
  const h = sc.hud();
  if (!h) return;
  if (h.modalOpen) {
    sc.time.delayedCall(100, () => waitClose(sc, cb));
    return;
  }
  cb();
}
// 엔진이 장면을 멈춰도 동작하는 대기
const waitHud = (h, cb) => {
  if (h.modalOpen) return void setTimeout(() => waitHud(h, cb), 100);
  cb();
};

// ── HUD ──────────────────────────────────────────────
export function hudCreate(hud) {
  const ct = R.ct;
  hud.frManaBg = hud.add.rectangle(4, 34, 168, 5, 0x141018, 0.85).setOrigin(0).setStrokeStyle(1, 0x2a3060);
  hud.frMana = hud.add.rectangle(5, 35, 0, 3, 0x4a8cff).setOrigin(0);
  hud.frManaText = ct(hud, 176, 31, "", "tiny", "#8ab8ff", { stroke: "#140e18", strokeThickness: 3 });
  // 2번 무기 칸 숨김
  const w2 = hud.wSlots[1];
  if (w2) for (const k of ["bg", "cd", "key", "star"]) w2[k]?.setAlpha?.(0);
  const f = hud.sSlots[3];
  if (f) for (const k of ["bg", "icon", "cd", "cdText", "key", "lock"]) f[k]?.setAlpha?.(0);
  const r = hud.sSlots[2];

  hud.frFrames = [0, 1, 2].map((i) => {
    const s = hud.sSlots[i];
    return s ? hud.add.rectangle(s.bg.x, s.bg.y, 23, 23).setStrokeStyle(1, 0xffffff, 0.9).setDepth(4) : null;
  });
  hud.frKindTags = [0, 1, 2].map((i) => {
    const s = hud.sSlots[i];
    return s ? ct(hud, s.bg.x, s.bg.y - 25, "", "tiny", "#ffffff", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(5) : null;
  });
  UI.remakeHud(hud, R);
  // 스킬 칸 희귀도 테두리 (2026-11-28)
  hud.frRarImgs = [0, 1, 2].map((i) => {
    const f = hud.frFrames?.[i];
    return f ? hud.add.image(f.x, f.y, "__DEFAULT").setDepth(5).setVisible(!1) : null;
  });
  miniCreate(hud);
  hud.frQuest = new QH.QuestHud(hud, 20);
  hud.input.keyboard.addCapture("TAB");
  hud.input.keyboard.on("keydown-TAB", () => tabKey(hud));
  // B = 귀환, V = 운명 보드 (2026-11-28)
  hud.input.keyboard.on("keydown-B", () => toggleRecall(hud.run));
  hud.input.keyboard.on("keydown-V", () => toggleDestiny(hud));
  hud.input.keyboard.on("keydown-M", () => toggleMap(hud));
  WM.warmMap();
  hud.events.once("shutdown", () => (hud.frMap = null));
}
export function hudUpdate(hud) {
  const sc = hud.run;
  const fr = sc?.fr;
  if (!fr || !hud.frMana) return;
  hud.frMana.width = Math.max(0, (hud.frManaMax ?? 166) * (fr.mana / fr.maxMana));
  UI.updateHud(hud);
  hud.frManaText.setText(`${Math.floor(fr.mana)}`);
  ["s1", "s2", "magic"].forEach((k, i) => {
    const it = fr.equip[k];
    const f = hud.frFrames?.[i], t = hud.frKindTags?.[i];
    // 바뀔 때만 다시 그린다 (setColor는 매번 글자 텍스처를 새로 만들어 렉의 원인이었다)
    const sig = it ? it.kind : "";
    if (f && f._frSig !== sig) (f._frSig = sig), f.setStrokeStyle(1, it ? ICON.KIND_COL[it.kind] : 0x403848, it ? 1 : 0.5);
    // 희귀도 테두리: 아이템이 바뀔 때만 (uid로)
    const ri = hud.frRarImgs?.[i], rs = it ? `${it.uid ?? it.id}|${IT.RARITY_OF(it)}` : "";
    ri?.visible && ri.setVisible(!1); // 희귀도 테두리는 쓰지 않는다 (2026-11-29)
    void rs;
    if (t && t._frSig !== sig) (t._frSig = sig), t.setText(it ? (it.kind === "magic" ? "마법" : "스킬") : "").setColor(it ? ICON.KIND_CSS[it.kind] : "#ffffff");
  });
  const w2 = hud.wSlots[1];
  w2?.icon?.setVisible(!1);
  const f = hud.sSlots[3];
  if (f) for (const k of ["bg", "icon", "cd", "cdText", "key", "lock"]) f[k]?.setVisible?.(!1);
  miniUpdate(hud);
  const p = sc.player, hideQ = !!(hud.frBag || hud.frMap || hud.frDestiny || hud.modalOpen || sc.frLoad || sc.frDuel || sc.dying || p?.dead);
  hud.frQuest?.update(hideQ, () => QH.rows(sc), (L) => QH.trackRun(sc, L), sc.cameras.main, { x: p?.cx ?? 0, y: (p?.body?.y ?? 0) - 14 }, hud.game.loop.delta / 1000);
}
export const questOver = (sc, p) => !!(sc.frQuest ?? sc.hud?.()?.frQuest)?.over(p);
// 거점 · 길드 홀의 의뢰 목록
export function hubQuest(sc) {
  sc.frQuest = new QH.QuestHud(sc, 100);
}
export function hubQuestTick(sc, dt) {
  const p = sc.player, hide = !!(sc.panelOpen || sc.frDestiny || sc.leaving || hubBagOpen(sc));
  sc.frQuest?.update(hide, () => QH.rows(sc), (L) => QH.trackHub(sc, L), sc.cameras.main, { x: p.x, y: 0 }, dt);
}

// ── 미니맵 (오른쪽 아래 · 2026-12-09 다시 그림) ─────────────────────────────
// 지금 구역 전체를 실제 지형 장(natgen)에서 8px 칸으로 재어, 배율마다 구역 전체 그림을 한 번 만들어 두고 잘라 보여 준다
//   바위: 밖 테두리 밝게(윗면은 풀색 · 천장은 어둡게) → 안쪽으로 갈수록 어둡게 · 돌 결
//   굴·방 속(뒷벽 · 땅속 빈 곳): 어두운 바탕 · 하늘: 비움 · 물: 파랑(윗면 밝게) · 발판·사다리·밧줄·승강기는 선
const MINI_W = 136, MINI_H = 98, MINI_C = 8, MINI_FW = MINI_W + 10, MINI_FH = MINI_H + 10;
// 확대·축소: 미니맵 한 점 = 몇 px (0 = 구역 전체가 들어가게)
const MINI_Z = [8, 16, 32, 0], MINI_ZK = "fr_minizoom2";
const mRgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const mMix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const mShade = (c, f) => c.map((v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))));
const mHash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// 틀: 어두운 돌 바탕 · 쇠 테두리 · 지도 자리는 파인 홈 (글자 · 단추 없음)
function miniFrameKey(hud) {
  const k = `fr_mini_frame_${MINI_FW}x${MINI_FH}`;
  if (hud.textures.exists(k)) return k;
  const W = MINI_FW, H = MINI_FH, c = document.createElement("canvas");
  c.width = W + 2;
  c.height = H + 2;
  const g = c.getContext("2d");
  const px = (x, y, col, a = 1) => ((g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a})`), g.fillRect(x, y, 1, 1));
  const edge = (x, y) => {
    const r = 3, dx = x < r ? r - x : x > W - 1 - r ? x - (W - 1 - r) : 0, dy = y < r ? r - y : y > H - 1 - r ? y - (H - 1 - r) : 0;
    if (dx && dy && dx * dx + dy * dy > r * r + 1) return -1;
    return Math.min(x, y, W - 1 - x, H - 1 - y);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) edge(x, y) >= 0 && px(x + 1, y + 2, [0, 0, 0], 0.45);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const e = edge(x, y);
      if (e < 0) continue;
      const t = y / H;
      let col = mMix([44, 43, 49], [20, 20, 22], t);
      col = mShade(col, (mHash(x >> 2, y >> 2) - 0.5) * 0.14 + (mHash(x, y) - 0.5) * 0.06);
      if (e === 0) col = [8, 8, 10];
      else if (e === 1) col = y <= 1 || x <= 1 ? [150, 146, 152] : mMix([110, 108, 116], [52, 52, 58], t);
      else if (e === 2) col = [16, 16, 18];
      px(x, y, col);
    }
  // 지도 자리 홈 (위·왼쪽 어둡게, 아래·오른쪽 밝게)
  const mx = 5, my = 5;
  for (let x = mx - 1; x <= mx + MINI_W; x++) (px(x, my - 1, [4, 4, 6]), px(x, my + MINI_H, [86, 80, 76]));
  for (let y = my - 1; y <= my + MINI_H; y++) (px(mx - 1, y, [4, 4, 6]), px(mx + MINI_W, y, [70, 66, 62]));
  hud.textures.addCanvas(k, c);
  return k;
}
// 지도 안쪽 그늘 (가장자리 어둡게 → 홈에 박힌 느낌)
function miniShadeKey(hud) {
  const k = `fr_mini_shade_${MINI_W}x${MINI_H}`;
  if (hud.textures.exists(k)) return k;
  const c = document.createElement("canvas");
  c.width = MINI_W;
  c.height = MINI_H;
  const g = c.getContext("2d");
  for (let i = 0; i < 4; i++) {
    const a = [0.55, 0.3, 0.16, 0.07][i];
    g.fillStyle = `rgba(0,0,0,${a})`;
    g.fillRect(i, i, MINI_W - i * 2, 1);
    g.fillRect(i, i + 1, 1, MINI_H - i * 2 - 1);
    g.fillStyle = `rgba(0,0,0,${a * 0.6})`;
    g.fillRect(i, MINI_H - 1 - i, MINI_W - i * 2, 1);
    g.fillRect(MINI_W - 1 - i, i + 1, 1, MINI_H - i * 2 - 2);
  }
  hud.textures.addCanvas(k, c);
  return k;
}
function miniCreate(hud) {
  const fx = R.ot - MINI_FW - 4, fy = R.xt - MINI_FH - 4, x = fx + 5, y = fy + 5;
  let zi = 1;
  try {
    const v = localStorage.getItem(MINI_ZK);
    v != null && +v >= 0 && +v < MINI_Z.length && (zi = +v);
  } catch {}
  hud.frMini = { x, y, zid: null, t: 0, zi, tex: [], key: null, offX: null, offY: null, ring: 0 };
  hud.frMiniFrame = hud.add.image(fx, fy, miniFrameKey(hud)).setOrigin(0).setDepth(-1).setAlpha(0.96);
  hud.frMiniBg = hud.add.rectangle(x, y, MINI_W, MINI_H, 0x0c0e1a, 0.78).setOrigin(0).setDepth(0);
  hud.frMiniImg = hud.add.image(x, y, "__DEFAULT").setOrigin(0).setDepth(1).setVisible(!1);
  hud.frMiniShade = hud.add.image(x, y, miniShadeKey(hud)).setOrigin(0).setDepth(1.5);
  hud.frMiniG = hud.add.graphics().setDepth(2);
  hud.frMiniAll = [hud.frMiniFrame, hud.frMiniBg, hud.frMiniImg, hud.frMiniShade, hud.frMiniG];
  // 확대·축소: 마우스 휠 · 키보드 +/−
  const kb = hud.input.keyboard;
  for (const k of ["PLUS", "NUMPAD_ADD"]) kb.on(`keydown-${k}`, () => miniZoom(hud, -1));
  for (const k of ["MINUS", "NUMPAD_SUBTRACT"]) kb.on(`keydown-${k}`, () => miniZoom(hud, 1));
  hud.input.on("wheel", (p, objs, dx, dy) => {
    const M = hud.frMini;
    if (!M || !hud.frMiniBg.visible || hud.frBag || hud.frMap) return;
    p.x >= M.x - 5 && p.x < M.x + MINI_W + 5 && p.y >= M.y - 5 && p.y < M.y + MINI_H + 5 && dy && miniZoom(hud, dy > 0 ? 1 : -1);
  });
  hud.events.once("shutdown", () => {
    for (const k of hud.frMini?.tex ?? []) hud.textures.exists(k) && hud.textures.remove(k);
    hud.frMini = null;
  });
}
function miniZoom(hud, d) {
  const M = hud.frMini;
  if (!M || hud.frBag || hud.frMap) return;
  const zi = Math.max(0, Math.min(MINI_Z.length - 1, M.zi + d));
  if (zi === M.zi) return;
  M.zi = zi;
  M.t = 0;
  try {
    localStorage.setItem(MINI_ZK, String(zi));
  } catch {}
  R.j.play("click", 0.4);
}
// 구역 전체를 8px 칸으로: 바위 · 굴·방 속 · 물
function miniGrid(sc, z) {
  const P = ZG.planOf(z, { seed: sc.world.gen.seed, Ft: R.Ft, up: z.kind === "zone" ? ZN.upChunk(z) : -1, down: z.kind === "zone" ? ZN.downChunk(z) : -1 });
  const C = MINI_C, GW = Math.ceil(P.WP / C), GH = Math.ceil(P.HP / C), N = GW * GH;
  const sol = new Uint8Array(N), inn = new Uint8Array(N), wat = new Uint8Array(N);
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) P.F.solid(gx * C + C / 2, gy * C + C / 2) && (sol[gy * GW + gx] = 1);
  const rect = (a, r) => {
    for (let gy = Math.max(0, Math.round(r.y0 / C)); gy < Math.min(GH, Math.round(r.y1 / C)); gy++)
      for (let gx = Math.max(0, Math.round(r.x0 / C)); gx < Math.min(GW, Math.round(r.x1 / C)); gx++) a[gy * GW + gx] = 1;
  };
  for (const w of P.walls ?? []) rect(inn, w);
  // 땅속 구역(y > 0)은 빈 곳이 다 굴 속 · 땅 구역(y = 0)은 땅 표면 아래만 · 하늘 구역은 방 뒷벽만
  const under = z.y > 0, sky = z.y < 0;
  if (under) inn.fill(1);
  else if (!sky && P.h)
    for (let gx = 0; gx < GW; gx++) {
      const s = P.h[Math.min(P.h.length - 1, Math.round(((gx + 0.5) * C) / 4))];
      for (let gy = Math.max(0, Math.floor((s + 40) / C)); gy < GH; gy++) inn[gy * GW + gx] = 1;
    }
  for (const r of P.spec ?? []) (r.t === 3 || r.t === 11 || r.t === 12) && rect(wat, r);
  return { P, sol, inn, wat, GW, GH, sky, under };
}
const miniScale = (M) => {
  const z = MINI_Z[M.zi ?? 1];
  if (z) return z;
  const { GW, GH } = M.grid;
  return Math.max(MINI_C, Math.ceil(Math.max((GW * MINI_C) / MINI_W, (GH * MINI_C) / MINI_H) / MINI_C) * MINI_C);
};
// 한 배율의 구역 전체 그림 (구역 · 배율마다 한 번)
function miniTex(hud, M, s) {
  const key = `fr_mm_${M.zid}_${s}`;
  if (hud.textures.exists(key)) return key;
  const { P, sol, inn, wat, GW, GH, under } = M.grid, z = M.z, b = s / MINI_C;
  const w = Math.ceil(GW / b), h = Math.ceil(GH / b), cls = new Uint8Array(w * h);
  // 한 점에 든 칸들: 반 넘게 바위면 바위, 물이 많으면 물, 반 넘게 굴 속이면 굴 속
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let n = 0, ns = 0, ni = 0, nw = 0;
      for (let gy = y * b; gy < Math.min(GH, (y + 1) * b); gy++)
        for (let gx = x * b; gx < Math.min(GW, (x + 1) * b); gx++) {
          const q = gy * GW + gx;
          n++;
          sol[q] ? ns++ : (wat[q] && nw++, inn[q] && ni++);
        }
      cls[y * w + x] = ns * 2 >= n ? 1 : nw * 2.5 >= n ? 3 : ni * 2 >= n ? 2 : 0;
    }
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 1 : cls[y * w + x]);
  const pal = z.reg?.pal ?? {};
  const rock = mRgb(pal.rock ?? 0x6a6070), soil = mRgb(pal.soil ?? 0x8a6a50);
  const b0 = under ? rock : mMix(rock, soil, 0.3), lum = b0[0] * 0.3 + b0[1] * 0.59 + b0[2] * 0.11;
  const base = mMix(b0, [lum, lum, lum], 0.45); // 색은 반쯤 빼고 (달밤 색이 다시 푸르게 입힌다)
  const TOP = under ? mShade(base, 0.42) : mRgb(pal.top ?? 0x9ad060), TOP2 = under ? mShade(base, 0.22) : mShade(TOP, -0.35);
  const RIM = mShade(base, 0.42), RIM_S = mShade(base, 0.22), RIM_B = mShade(base, -0.05);
  const BODY = mShade(base, -0.28), DEEP = mShade(base, -0.52), SPECK = mShade(base, -0.4);
  const INN = mShade(mMix(base, [40, 36, 56], 0.6), -0.62), INN2 = mShade(INN, 0.12);
  const WB = [46, 98, 172], WT = [150, 210, 245];
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d"), im = ctx.createImageData(w, h), d = im.data;
  const put = (x, y, c, a = 255) => {
    const k = (y * w + x) * 4;
    d[k] = c[0];
    d[k + 1] = c[1];
    d[k + 2] = c[2];
    d[k + 3] = a;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = cls[y * w + x];
      if (v === 0) continue;
      if (v === 2) {
        put(x, y, mHash(x >> 1, y >> 1) < 0.18 ? INN2 : INN, 240);
        continue;
      }
      if (v === 3) {
        put(x, y, at(x, y - 1) !== 3 && at(x, y - 1) !== 1 ? WT : WB, 230);
        continue;
      }
      const up = at(x, y - 1), dn = at(x, y + 1), lf = at(x - 1, y), rt = at(x + 1, y);
      let c;
      if (up !== 1) c = up === 0 ? TOP : RIM; // 윗면: 하늘 아래면 풀 · 굴 속이면 밝은 바위
      else if (lf !== 1 || rt !== 1) c = at(x, y - 2) === 0 && (at(x - 1, y - 1) === 0 || at(x + 1, y - 1) === 0) ? TOP2 : RIM_S;
      else if (dn !== 1) c = RIM_B;
      else if (at(x, y - 2) === 0 && b <= 2) c = TOP2; // 풀 아래 흙 한 줄
      else {
        let near = 0;
        for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) at(x + dx, y + dy) !== 1 && (near = 1);
        c = near ? BODY : mHash(x, y) < 0.09 ? SPECK : DEEP;
      }
      put(x, y, c);
    }
  // 발판 · 사다리 · 밧줄 · 덩굴 · 승강기 (바위 위에는 그리지 않는다)
  const dot = (x, y, c) => x >= 0 && y >= 0 && x < w && y < h && cls[y * w + x] !== 1 && put(x, y, c);
  for (const r of P.spec ?? []) {
    const t = r.t;
    if (t === 1 || t === 2 || t === 5 || t === 13 || t === 21) {
      const c = t === 2 ? [224, 230, 244] : t === 5 ? [130, 220, 120] : t === 13 ? [150, 118, 88] : [196, 150, 92];
      const y = Math.floor(r.y0 / s);
      for (let x = Math.floor(r.x0 / s); x <= Math.floor((r.x1 - 1) / s); x++) (t !== 13 || x % 2 === 0) && dot(x, y, c);
    } else if (t === 6 || t === 7 || t === 8 || t === 15) {
      const c = t === 6 ? [206, 172, 116] : t === 7 ? [176, 146, 104] : t === 8 ? [104, 176, 92] : [168, 176, 196];
      const x = Math.floor((r.x0 + r.x1) / 2 / s);
      for (let y = Math.floor(r.y0 / s); y <= Math.floor((r.y1 - 1) / s); y++) (t !== 6 || s > 8 || y % 2 === 0) && dot(x, y, c);
    }
  }
  // 달밤 색 (지도 그림만 · 표시들은 그대로)
  for (let q = 0; q < d.length; q += 4) d[q + 3] && WM_MOON(d, q, d[q], d[q + 1], d[q + 2]);
  ctx.putImageData(im, 0, 0);
  hud.textures.addCanvas(key, cv);
  M.tex.push(key);
  return key;
}
function miniUpdate(hud) {
  const M = hud.frMini, sc = hud.run;
  if (!M || !sc?.world || !sc.player) return;
  const now = sc.time.now;
  if (now - M.t < 66) return;
  M.t = now;
  const z = zoneOfPlayer(sc);
  const show = !!z && !hud.frBag && !hud.frMap;
  for (const o of hud.frMiniAll) o?.setVisible(show && (o !== hud.frMiniImg || M.zid === z?.id));
  if (!show) return;
  const W = sc.world, g0 = W.originChunk * 512 - z.c0 * 512;
  const pzx = sc.player.x + g0, pzy = sc.player.body.y;
  if (M.zid !== z.id) {
    for (const k of M.tex) hud.textures.exists(k) && hud.textures.remove(k);
    Object.assign(M, { grid: miniGrid(sc, z), zid: z.id, z, tex: [], key: null });
  }
  const s = miniScale(M), key = miniTex(hud, M, s);
  const src = hud.textures.get(key).getSourceImage(), tw = src.width, th = src.height;
  const fit = (c, full, v) => (full <= v ? -Math.floor((v - full) / 2) : Math.max(0, Math.min(full - v, Math.round(c / s - v / 2))));
  const offX = fit(pzx, tw, MINI_W), offY = fit(pzy, th, MINI_H);
  if (key !== M.key || offX !== M.offX || offY !== M.offY) {
    key !== M.key && hud.frMiniImg.setTexture(key);
    hud.frMiniImg.setPosition(M.x - offX, M.y - offY).setCrop(Math.max(0, offX), Math.max(0, offY), MINI_W + Math.min(0, offX), MINI_H + Math.min(0, offY)).setVisible(!0);
    Object.assign(M, { key, offX, offY });
  }
  M.ox = offX * s;
  M.oy = offY * s;
  M.sx = M.sy = s;
  const toM = (lx, y) => [M.x + (lx + g0 - M.ox) / s, M.y + (y - M.oy) / s];
  const inM = (x, y, m = 2) => x >= M.x + m && x < M.x + MINI_W - m && y >= M.y + m && y < M.y + MINI_H - m;
  const G = hud.frMiniG.clear();
  // 지금 화면 범위: 네 모서리 꺾쇠만
  const cam = sc.cameras.main, [c0x, c0y] = toM(cam.scrollX, cam.scrollY);
  const vx0 = Math.round(c0x), vy0 = Math.round(c0y), vw = Math.round(R.ot / s), vh = Math.round(R.xt / s), L = Math.max(2, Math.min(4, Math.floor(vw / 4)));
  if (vw < MINI_W - 4) {
    G.fillStyle(0xf0e8d8, 0.55);
    for (const [cx, cy, sx2, sy2] of [[vx0, vy0, 1, 1], [vx0 + vw - 1, vy0, -1, 1], [vx0, vy0 + vh - 1, 1, -1], [vx0 + vw - 1, vy0 + vh - 1, -1, -1]]) {
      if (!inM(cx, cy, 0)) continue;
      G.fillRect(sx2 > 0 ? cx : cx - L + 1, cy, L, 1);
      G.fillRect(cx, sy2 > 0 ? cy + 1 : cy - L + 1, 1, L - 1);
    }
  }
  const out = (X, Y, w2, h2) => G.fillStyle(0x0a080e, 0.9).fillRect(X - 1, Y - 1, w2 + 2, h2 + 2);
  // 출구 (숨은 던전 입구는 한 번 본 뒤에만)
  for (const e of ZN.exitList(z)) {
    if (e.at === "DG" && !(sc.fr?.dgSeen ?? []).includes(z.id)) continue;
    const p = exitPos(W, z, e.at);
    if (!p || p.row <= 0) continue;
    const lx = W.lx(p.tile) + 8, y = p.py > 0 ? p.py : p.row * 16;
    const [ex, ey] = toM(lx, y);
    const X = Math.max(M.x + 3, Math.min(M.x + MINI_W - 4, Math.round(ex))), Y = Math.max(M.y + 4, Math.min(M.y + MINI_H - 3, Math.round(ey) - 2));
    const edge = X !== Math.round(ex) || Y !== Math.round(ey) - 2;
    if (edge && e.at === "DG") continue;
    const ea = edge ? 0.55 : 1;
    if (e.at === "U") {
      G.fillStyle(0x0a080e, 0.9 * ea).fillTriangle(X - 3, Y + 3, X + 3, Y + 3, X, Y - 3);
      G.fillStyle(0x7ae8ff, ea).fillTriangle(X - 2, Y + 2, X + 2, Y + 2, X, Y - 2);
    } else if (e.at === "D") {
      G.fillStyle(0x0a080e, 0.9 * ea).fillTriangle(X - 3, Y - 3, X + 3, Y - 3, X, Y + 3);
      G.fillStyle(0xffa040, ea).fillTriangle(X - 2, Y - 2, X + 2, Y - 2, X, Y + 2);
    } else if (e.at === "DG") {
      G.fillStyle(0x0a080e, 0.9 * ea).fillTriangle(X - 3, Y, X, Y - 3, X + 3, Y).fillTriangle(X - 3, Y, X, Y + 3, X + 3, Y);
      G.fillStyle(0xc080ff, ea).fillTriangle(X - 2, Y, X, Y - 2, X + 2, Y).fillTriangle(X - 2, Y, X, Y + 2, X + 2, Y);
    } else {
      // 옆 출구: 작은 금색 문
      G.fillStyle(0x0a080e, 0.9 * ea).fillRect(X - 2, Y - 3, 5, 7);
      G.fillStyle(0xffd870, ea).fillRect(X - 1, Y - 2, 3, 5);
      G.fillStyle(0x3a2a18, ea).fillRect(X, Y - 1, 1, 3);
    }
  }
  // 적 (보통 빨강 2점 · 정예 주황 테두리 · 보스 큰 마름모)
  for (const en of sc.enemies ?? []) {
    if (en.dead || en.removed || en === sc.boss) continue;
    const [ex, ey] = toM(en.cx, en.body?.y ?? en.cy);
    const X = Math.round(ex), Y = Math.round(ey) - 2;
    if (!inM(X, Y, 1)) continue;
    if (en.isElite) (out(X, Y, 2, 2), G.fillStyle(0xffa040, 1).fillRect(X, Y, 2, 2));
    else (G.fillStyle(0x2a0808, 0.7).fillRect(X, Y + 1, 2, 1), G.fillStyle(0xff5048, 1).fillRect(X, Y, 2, 1));
  }
  if (sc.boss && !sc.boss.dead) {
    const [bx, by] = toM(sc.boss.cx ?? sc.boss.body?.x ?? 0, sc.boss.body?.y ?? 0);
    const X = Math.round(bx), Y = Math.round(by) - 3;
    if (inM(X, Y, 3)) {
      G.fillStyle(0x0a080e, 0.9).fillTriangle(X - 4, Y, X, Y - 4, X + 4, Y).fillTriangle(X - 4, Y, X, Y + 4, X + 4, Y);
      G.fillStyle(0xff3030, 1).fillTriangle(X - 3, Y, X, Y - 3, X + 3, Y).fillTriangle(X - 3, Y, X, Y + 3, X + 3, Y);
      G.fillStyle(0xffd0c0, 1).fillRect(X, Y - 1, 1, 1);
    }
  }
  // 플레이어: 바라보는 쪽 화살촉 + 퍼지는 고리
  const [px, py] = toM(sc.player.x, sc.player.body.y);
  const X = Math.round(px), Y = Math.round(py) - 2, f = (sc.player.facing ?? sc.player.dir ?? (sc.player.sprite?.flipX ? -1 : 1)) < 0 ? -1 : 1;
  M.ring = (M.ring + 1) % 24;
  if (M.ring < 14) G.lineStyle(1, 0xbfe4ff, 0.55 * (1 - M.ring / 14)).strokeCircle(X + 0.5, Y + 0.5, 2 + M.ring * 0.4);
  G.fillStyle(0x0a080e, 1).fillTriangle(X - 3 * f, Y - 4, X - 3 * f, Y + 4, X + 4 * f, Y);
  G.fillStyle(0xffffff, 1).fillTriangle(X - 2 * f, Y - 2, X - 2 * f, Y + 2, X + 2 * f, Y);
  G.fillStyle(0x9ad0ff, 1).fillRect(X - (f > 0 ? 2 : 0), Y, 2, 1);
}

// ── 가방·융합 화면 ─────────────────────────────────
function toggleBag(sc) {
  const h = sc?.hud?.();
  if (!h || !sc.fr) return;
  if (h.frBag) return void closeBag(h);
  if (h.modalOpen || sc.player?.dead || sc.dying) return;
  openBag(sc, { free: !1, legend: !1 });
}
const SLOT_KEYS = ["weapon", "s1", "s2", "magic", "armor"];
const SLOT_KO = { weapon: "무기", s1: "Q", s2: "E", magic: "R", armor: "방어구" };
// ── 거점 가방 · 저장되는 가방 (2026-11-28) ──
//   가방(d.bag, 저장 키 목록)은 거점과 탐험에 같이 들고 다닌다. 살아 돌아오면 그대로, 쓰러지면 잃는다
//   거점에서는 거점 장면(sc)에 가방을 그리고, 저장 데이터를 탐험 모양(fr)으로 바꿔 넘긴다. 바뀔 때마다 저장에 다시 쓴다
export const BAG_MAX = 50; // 5열 × 10줄 (2026-11-29)
function hubFrOf() {
  const d = sd();
  d.bag ??= [];
  // 예전 저장의 융합석 수(d.stones)는 가방 융합석으로 옮긴다
  if (d.stones > 0) {
    const i = d.bag.findIndex((k) => String(k).startsWith("STONE"));
    const n = d.stones + (i >= 0 ? Number(String(d.bag[i]).split("*")[1]) || 1 : 0);
    i >= 0 ? (d.bag[i] = `STONE*${n}`) : d.bag.length < BAG_MAX ? d.bag.push(`STONE*${n}`) : d.owned.push(`STONE*${n}`);
    d.stones = 0;
  }
  const mk = (k) => (k ? mkItem(k) : null), eq = {};
  for (const k of SLOT_KEYS) eq[k] = mk(d.equip[k]);
  return { hub: 1, equip: eq, bag: d.bag.map(mk).filter(Boolean), bagMax: BAG_MAX, fused: 0, mats: d.mats ?? {}, pickups: [], chain: {}, sp: progOf().sp, attr: { ...progOf().attr }, ents: [], zones: [] };
}
// 거점 카메라는 움직이므로, 가방은 카메라가 고정된 작은 UI 장면에 그린다
// (장면 추가는 다음 틱에 처리되므로, 준비될 때까지 기다렸다가 cb — 게임 업데이트 도중 열면 null이라 거점이 멈추던 문제)
function withBagUI(sc, cb) {
  const SM = sc.scene;
  if (!SM.get("FrBagUI")) {
    class FrBagUI extends R.zt.Scene {
      constructor() {
        super("FrBagUI");
      }
    }
    SM.add("FrBagUI", FrBagUI, !0);
  } else SM.isActive("FrBagUI") || SM.launch("FrBagUI");
  let n = 0;
  const go = () => {
    const ui = SM.get("FrBagUI");
    if (ui && ui.sys.settings.status >= 5) return void (MOON.grade(ui, !0), SM.bringToTop("FrBagUI"), cb(ui));
    ++n < 120 && sc.time.delayedCall(16, go);
  };
  go();
}
export const hubBagOpen = (sc) => !!sc?.scene?.get?.("FrBagUI")?.frBag;
// ── 창고 (알비온식, 2026-11-28): 창고 시설에서 연다. 왼쪽 = 창고 칸(종류 탭·스크롤), 오른쪽 = 가방
//   저장: 창고 = 보유 목록(owned)에서 장착 중인 것 하나씩을 뺀 나머지. 옮길 때마다 owned = 창고 + 장착
function stashOf(d) {
  const keys = d.owned.slice();
  for (const k of SLOT_KEYS) {
    const e = d.equip[k];
    if (!e || FREE_KEYS.has(e)) continue;
    const i = keys.indexOf(e);
    i >= 0 && keys.splice(i, 1);
  }
  return keys.map((k) => mkItem(k)).filter(Boolean);
}
export function openStashHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) closeBag(cur);
  if (sc.leaving) return;
  sc.fr = hubFrOf();
  sc.fr.stash = stashOf(sd());
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !1, hub: !0, stash: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}
// 거점 융합로 (2026-11-29): 융합은 여기서만. 가방·장비 물건 둘(전설은 셋)을 올리고 융합석 1개
export function openFuseHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) closeBag(cur);
  if (sc.leaving) return;
  sc.fr = hubFrOf();
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !0, hub: !0, fuse: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}
// 거점 판매소 (2026-11-29): 왼쪽 판매소 창(판매대) · 오른쪽 내 가방 — 창고·융합로와 같은 꼴
export function openSellHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) closeBag(cur);
  if (sc.leaving) return;
  sc.fr = hubFrOf();
  sc.fr.sellQ = [];
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !1, hub: !0, sell: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}
// ── 모험가 길드 (2026-11-30) ──
export const HALL_W = GH.HALL_W;
export const guildDoorX = 1826;
export const buildHall = (sc, gy) => {
  // 게시판 · 맡은 의뢰의 몬스터 그림을 미리 (게시판을 열 때 비어 보이지 않게)
  const g = GU.state(sd());
  g.board.length || (GU.refreshBoard(g), R.it.touch());
  FOES.preloadRegion(sc, -1, [...new Set([...g.mine, ...g.board].filter((q) => GU.kindOf(q) !== "deliver" && q.mid && !/^hm_/.test(q.mid)).map((q) => q.mid))]);
  return GH.buildHall(sc, R, gy);
};
export const openGuildBoard = (sc, cl) => (closeBagHub(sc), GUI.openBoard(sc, cl));
export const openGuildDesk = (sc, cl) => (closeBagHub(sc), GUI.openDesk(sc, cl));
export const openGuildTavern = (sc, cl) => (closeBagHub(sc), GUI2.openTavern(sc, cl));
// 지도 탁자: M 지도와 같은 지도 (2026-12-01)
export function openGuildMap(sc, cl) {
  closeBagHub(sc);
  const P = { h: null, objs: null, done: 0, nav() {}, confirm() {}, secondary() {} };
  P.close = () => {
    if (P.done) return;
    P.done = 1;
    sc.input?.keyboard?.off("keydown-ESC", P.close), sc.events.off("shutdown", P.close);
    for (const o of P.objs ?? []) o.destroy();
    R.j.play("close");
    cl?.();
  };
  sc.input.keyboard.on("keydown-ESC", P.close);
  sc.events.once("shutdown", P.close);
  withBagUI(sc, (ui) => {
    if (P.done) return;
    P.objs = WM.drawMap(ui, R, null, sd().seen ?? {}, mapExtra([], P.close));
    R.j.play("open");
  });
  return P;
}
const mapExtra = (dungeons, onClose) => {
  const g = GU.state(sd());
  return { dungeons, codex: R.it.data.codex ?? {}, bossKills: R.it.data.bossKills ?? {}, desc: ZONE_DESC, onClose, guild: { dg: GU.dgOpen(g).map((d) => ({ ...d, kind: DG.DUNGEON_KIND[DG.dungeonKind(d.zid)], rk: GU.RANKS[d.rank], can: GU.dgCan(g, d) })), flood: g.flood, pack: g.pack } };
};
export const openGuildYard = (sc, cl) => (closeBagHub(sc), GUI2.openYard(sc, cl));
export const openGuildPlates = (sc, cl) => (closeBagHub(sc), GUI2.openPlates(sc, cl));
export const hallAt = (k) => GH.hallX(k);
// 받은 물건: 가방에, 가득 차면 창고에
function guildGive(it) {
  const d = sd(), k = bagKeyOf(d, it);
  (d.bag ??= []).length < BAG_MAX ? d.bag.push(k) : d.owned.push(k);
}
// 감정대 (납품): 왼쪽 감정대 장면 · 오른쪽 내 가방
export function openAppraiseHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) closeBag(cur);
  if (sc.leaving) return;
  sc.fr = hubFrOf();
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !1, hub: !0, appraise: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}
// 처치: 토벌 수 · 현상수배 · 던전 주인 · 결투 · 내기
function guildKill(sc, T) {
  const z = zoneOfPlayer(sc);
  GF2.onKill(sc, T, z?.kind === "dungeon" ? ZN.zoneOfPocket(z)?.id : z?.id);
}
export const floodSpawn = (sc, e) => GF2.floodSpawn(sc, e);
export const duelDeath = (sc) => !!sc.frDuel && (GF2.duelDone(sc, !1), !0);
export const goDuel = (sc) => { GF2.setDuel(GU.state(sd()).rank); sc.startRun(); };
export const _GF2 = GF2;
export const _PK = PK;
export const _guild = () => GU.state(sd());
export const _GU = GU;
export function toggleBagHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) return void closeBag(cur);
  if (sc.panelOpen || sc.leaving) return;
  sc.fr = hubFrOf();
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !1, hub: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}
export function closeBagHub(sc) {
  const ui = sc?.scene?.get?.("FrBagUI");
  ui?.frBag && closeBag(ui);
}
const bagKeyOf = (d, it) => {
  const k = itemKey(it);
  it.tier !== 0 && ((d.items ??= {}), (d.items[k] = snapItem(it)));
  return k;
};
function hubSync(sc) {
  const fr = sc.fr, d = sd();
  if (!fr?.hub) return;
  // 장착 칸: 바뀐 칸만 창고(owned) 수를 맞춘다 (장착한 물건은 창고 수에 들어 있다)
  for (const k of SLOT_KEYS) {
    const nk = fr.equip[k] ? bagKeyOf(d, fr.equip[k]) : null, ok = sc.frHubEq?.[k] ?? null;
    if (nk === ok) continue;
    if (ok && !FREE_KEYS.has(ok)) {
      const i = d.owned.indexOf(ok);
      i >= 0 && d.owned.splice(i, 1);
    }
    nk && !FREE_KEYS.has(nk) && d.owned.push(nk);
    d.equip[k] = nk;
    sc.frHubEq[k] = nk;
  }
  d.bag = fr.bag.map((it) => bagKeyOf(d, it));
  // 창고를 열었으면 보유 목록 = 창고 + 장착 (무료 기본 장비는 세지 않는다)
  fr.stash && (d.owned = [...fr.stash.map((it) => bagKeyOf(d, it)), ...SLOT_KEYS.map((k) => d.equip[k]).filter((k) => k && !FREE_KEYS.has(k))].filter((k) => !FREE_KEYS.has(k)));
  R.it.write();
  sc.player?.applyStats?.(hubStats(sc));
}
// 가방 판매 골드: 탐험 중이면 이번 탐험 골드, 거점이면 모아 둔 골드
const bagGold = (sc, g) => (sc.run ? (sc.run.gold += g) : ((R.it.data.gold = (R.it.data.gold ?? 0) + g), R.it.write()));
const bagGoldNow = (sc) => goldHave(sc); // 모아 둔 돈 + 이번 탐험에서 번 돈 (2026-12-02: 탐험 중 0으로 보이던 버그)
// 가방은 게임을 멈추지 않는다 (알비온식, 2026-11-28): 걸어 다닐 수 있고, 공격·스킬만 막힌다 (Run.readInput → bagBlocks)
export const bagBlocks = (sc) => !!sc?.hud?.()?.frBag;
export function closeBagOf(sc) {
  const h = sc?.hud?.();
  h?.frBag && closeBag(h);
}
// 열린 창(가방 · 지도 · 운명 보드)을 닫는다. 닫은 것이 있으면 true
export function closeOverlays(sc) {
  const h = sc?.hud?.();
  if (!h) return !1;
  const any = !!(h.frBag || h.frMap || h.frDestiny) || h.time.now - (h.frDsAt ?? -1e3) < 60;
  h.frBag && closeBag(h);
  h.frMap && toggleMap(h);
  h.frDestiny && closeDestiny(h);
  return any;
}
// Tab: 열린 창이 있으면 닫고, 없으면 가방
function tabKey(h) {
  if (h._pauseOpen) return void h.closeModal(!0);
  if (h.frMap || h.frDestiny || h.frBag) return void closeOverlays(h.run);
  toggleBag(h.run);
}
export function tabHub(sc) {
  if (sc.leaving) return;
  if (sc.frDestiny) return void closeDestiny(sc);
  const P = sc.panelOpen;
  if (P) return void (P.busy || P.close?.());
  toggleBagHub(sc);
}
export function openBag(sc, opts) {
  openBagOn(sc.hud(), sc, opts);
}
function openBagOn(h, sc, opts) {
  if (!h) return;
  const B = (h.frBag = { sc, opts, sel: [], objs: [], info: [], forge: [null, null, null, null], msg: "", hover: null, pin: null, drag: null, hits: [], scroll: 0 });
  B.onMove = (p) => dragMove(h, p);
  B.onUp = (p) => dragEnd(h, p);
  // 휠: 가방 칸 위에서 굴리면 줄을 넘긴다
  B.onWheel = (p, objs, dx, dy) => {
    const inB = (G) => G && dy && p.x >= G.x && p.x <= G.x + G.w && p.y >= G.y && p.y <= G.y + G.h;
    const G = B.gridBox, S = B.stashBox, CB = B.chestBox;
    if (B.opts.chest && inB(CB)) {
      const s = Math.max(0, Math.min(CB.rows - CB.VR, (B.chScroll ?? 0) + (dy > 0 ? 1 : -1)));
      return void (s !== B.chScroll && ((B.chScroll = s), renderBag(h)));
    }
    if (inB(S)) {
      const s = Math.max(0, Math.min(S.rows - S.VR, (B.stScroll ?? 0) + (dy > 0 ? 1 : -1)));
      return void (s !== B.stScroll && ((B.stScroll = s), renderBag(h)));
    }
    if (!inB(G)) return;
    const s = Math.max(0, Math.min(G.rows - G.VR, B.scroll + (dy > 0 ? 1 : -1)));
    s !== B.scroll && ((B.scroll = s), renderBag(h));
  };
  h.input.on("pointermove", B.onMove);
  h.input.on("pointerup", B.onUp);
  h.input.on("wheel", B.onWheel);
  R.j.play("open");
  renderBag(h);
}
function closeBag(h) {
  const B = h.frBag;
  if (!B) return;
  h.input.off("pointermove", B.onMove);
  h.input.off("pointerup", B.onUp);
  h.input.off("wheel", B.onWheel);
  B.valTw?.remove();
  B.drag?.ghost?.destroy();
  B.hlImg?.destroy();
  B.hlBox?.destroy();
  B.tip?.objs.forEach((o) => o.destroy());
  for (const o of [...B.objs, ...B.info, ...(B.det ?? [])]) (h.tweens.killTweensOf(o), o.destroy());
  h.frBag = null;
  h.frDsAt = h.time.now;
  R.j.play("close");
  // 융합로 결과 자리에 남은 물건: 잃지 않게 가방으로 (가득 차면 창고)
  const F = B.sc.fr, spill = [];
  if (F) {
    const back = [F.fzOut, ...(B.forge ?? []).map((e) => e?.where === "held" ? e.item : null), ...(F.sellQ ?? []).map((e) => e?.item)].filter(Boolean);
    F.fzOut = null, (B.forge = [null, null, null, null]), (F.sellQ = []);
    for (const it of back) backToBag(F, it) || spill.push(it);
  }
  // 거점 가방: 저장하고 거점 능력치로 (가방이 가득이라 못 돌린 것은 창고로)
  B.opts.hub && (hubSync(B.sc), spill.length && (spill.forEach((it) => sd().owned.push(bagKeyOf(sd(), it))), R.it.write()), (B.sc.fr = null));
  B.opts.onClose && B.sc.time.delayedCall(50, B.opts.onClose);
}
function allEntries(fr) {
  const out = [];
  SLOT_KEYS.forEach((k) => out.push({ where: "eq", key: k, item: fr.equip[k] }));
  fr.bag.forEach((it, i) => out.push({ where: "bag", key: i, item: it }));
  return out;
}
// 가방 칸 배치 (fr.bag은 내용물, fr.bagPos는 칸 위치)
function bagSlots(fr) {
  const P = (fr.bagPos = fr.bagPos ?? []);
  P.length = fr.bagMax;
  // 같은 아이템이 두 칸에 보이지 않게 (끌어다 놓기 중 겹쳐 보이던 문제)
  const seen = new Set();
  for (let i = 0; i < P.length; i++) (P[i] && fr.bag.includes(P[i]) && !seen.has(P[i])) ? seen.add(P[i]) : (P[i] = null);
  for (let i = fr.bag.length - 1; i >= 0; i--) fr.bag.indexOf(fr.bag[i]) !== i && fr.bag.splice(i, 1);
  for (const it of fr.bag) if (!P.includes(it)) {
    const i = P.indexOf(null);
    i >= 0 && (P[i] = it);
  }
  return P;
}
const bagReplace = (fr, a, b) => {
  const i = fr.bag.indexOf(a);
  i >= 0 && (b ? (fr.bag[i] = b) : fr.bag.splice(i, 1));
};
const entItem = (fr, e) => (!e ? null : e.where === "eq" ? fr.equip[e.key] : e.where === "bag" ? bagSlots(fr)[e.key] ?? null : e.where === "stash" ? fr.stashView?.[e.key] ?? null : e.where === "out" ? fr.fzOut ?? null : e.where === "sellq" ? entItem(fr, fr.sellQ?.[e.key]) : e.where === "held" ? e.item ?? null : e.where === "chest" ? fr.__chest?.contents?.[e.key] ?? null : null);
const sameEnt = (a, b) => !!(a && b && a.where === b.where && a.key === b.key);
// 융합로·판매대에 올린 물건은 가방에서 빠져 그 칸이 직접 든다 (2026-11-29)
let HELD_N = 0;
const held = (item) => ({ where: "held", key: ++HELD_N, item });
// 든 물건을 가방으로 돌려놓기 (k: 가방 칸 자리). 가방이 가득이면 false. 융합석은 가방 융합석 묶음에 합친다
function backToBag(fr, it, k) {
  if (!it) return !0;
  const P = bagSlots(fr);
  const bst = stackIn(fr.bag, it);
  if (bst) return (bst.count = (bst.count ?? 1) + (it.count ?? 1)), !0;
  if (fr.bag.length >= fr.bagMax) return !1;
  fr.bag.push(it);
  k != null && !P[k] ? (P[k] = it) : bagSlots(fr);
  return !0;
}
function forgeResult(B) {
  const fr = B.sc.fr;
  const items = B.forge.slice(0, 3).map((e) => entItem(fr, e)).filter(Boolean);
  if (items.length < 2) return null;
  const key = items.map((x) => x.uid).join("|") + (B.opts.legend ? "L" : "");
  if (B.resKey === key) return B.resVal;
  B.resKey = key;
  return (B.resVal = forgeCalc(B, items));
}
function forgeCalc(B, items) {
  if (items.length === 3) return B.opts.legend ? IT.fuseLegend(items) : { err: "전설 융합은 휴식처 융합로에서만 됩니다" };
  return items.some((x) => x.tier >= 1) ? IT.fuse2(items[0], items[1]) : IT.fuse1(items[0], items[1]);
}
// ── 끌어다 놓기 ──
function dragStart(h, ent, p) {
  const B = h.frBag;
  const it = ent.where === "forge" ? entItem(B.sc.fr, B.forge[ent.key]) : entItem(B.sc.fr, ent);
  if (!it) return;
  B.drag = { ent, it, x0: p.x, y0: p.y, ghost: null };
}
function dragMove(h, p) {
  const B = h.frBag;
  if (!B) return;
  moveTip(h, p);
  const D = B.drag;
  if (!D) return;
  if (!D.ghost && Math.hypot(p.x - D.x0, p.y - D.y0) > 4) {
    B.hover = null;
    hideTip(h);
    D.ghost = h.add.image(p.x, p.y, (B.alb ? albIcon(B.sc, D.it) : itemIcon(B.sc, D.it))).setDepth(99).setScale(B.alb ? 1 : 1.6).setAlpha(0.9);
    R.j.play("click");
    renderBag(h);
  }
  if (D.ghost) {
    D.ghost.setPosition(p.x, p.y);
    const t = hitAt(B, p.x, p.y);
    const k = t ? `${t.type}:${t.key}` : "";
    if (k !== B.hl) {
      B.hl = k;
      const ok = t && canDrop(B, D.it, D.ent, t);
      B.hlImg = B.hlImg ?? h.add.image(0, 0, "vx_glow").setBlendMode(R.zt.BlendModes.ADD).setDepth(98);
      B.hlBox = B.hlBox ?? h.add.rectangle(0, 0, 10, 10).setStrokeStyle(2, 0x9aff9a).setDepth(98);
      B.hlImg.setVisible(!1);
      B.hlBox.setVisible(!1);
      !1 && (B.hlImg.setPosition(t.x + t.w / 2, t.y + t.h / 2).setScale(Math.max(t.w, t.h) / 22), B.hlBox.setPosition(t.x + t.w / 2, t.y + t.h / 2).setSize(t.w + 2, t.h + 2));
    }
  }
}
function hitAt(B, x, y) {
  for (const r of B.hits) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  return null;
}
function dragEnd(h, p) {
  const B = h.frBag;
  const D = B?.drag;
  if (!D) return;
  B.drag = null;
  B.hl = "";
  B.hlImg?.setVisible(!1);
  B.hlBox?.setVisible(!1);
  if (!D.ghost) {
    B.pin = D.ent.where === "forge" ? B.forge[D.ent.key] : D.ent;
    R.j.play("click");
    return void renderBag(h);
  }
  D.ghost.destroy();
  B.hover = null;
  dropOn(h, D.ent, hitAt(B, p.x, p.y));
  h.frBag && renderBag(h);
}
function dropOn(h, src, tgt) {
  const B = h.frBag;
  const sc = B.sc, fr = sc.fr;
  const fail = (m) => ((B.msg = m), R.j.play("error"));
  // 상자 창: 꺼내기만 (가방으로)
  if (src.where === "chest") {
    const C = B.opts.chest?.contents ?? [], it0 = C[src.key];
    if (!it0 || tgt?.type === "chest") return;
    if (!backToBag(fr, it0, tgt?.type === "bag" ? tgt.key : null)) return fail("가방이 가득 찼습니다");
    C[src.key] = null;
    return void R.j.play("coin", 0.6);
  }
  if (tgt?.type === "chest") return;
  // 감정대: 의뢰 쟁반에 그 전리품만
  if (tgt?.type === "gdel") return void guildDeliver(h, src, tgt.key);
  // 판매대 (2026-11-29): 가방 물건만 올린다. 판매대 칸을 밖으로 끌면 내려놓는다
  if (src.where === "sellq") {
    const q = fr.sellQ ?? [], e = q[src.key];
    if (tgt?.type === "sellq") return void ((q[src.key] = q[tgt.key] ?? null), (q[tgt.key] = e), R.j.play("click"));
    if (!backToBag(fr, e?.item, tgt?.type === "bag" ? tgt.key : null)) return fail("가방이 가득 찼습니다");
    q[src.key] = null;
    return void R.j.play("click");
  }
  if (tgt?.type === "sellq") {
    if (!B.opts.sell) return;
    if (src.where !== "bag") return fail("가방에 든 물건만 팔 수 있습니다");
    const q = (fr.sellQ = fr.sellQ ?? []);
    const it0 = entItem(fr, src);
    if (!it0) return;
    takeOut(fr, src);
    if (q[tgt.key] && !backToBag(fr, q[tgt.key].item, src.key)) return void (backToBag(fr, it0, src.key), fail("가방이 가득 찼습니다"));
    q[tgt.key] = held(it0);
    return void R.j.play("buy");
  }
  if (src.where === "forge") {
    const e = B.forge[src.key];
    if (tgt?.type === "forge") {
      if (!canDrop(B, e?.item, src, tgt) || (B.forge[tgt.key] && !canDrop(B, B.forge[tgt.key].item, src, { type: "forge", key: src.key }))) return fail("그 칸에는 놓을 수 없습니다");
      return void ((B.forge[src.key] = B.forge[tgt.key]), (B.forge[tgt.key] = e), R.j.play("click"));
    }
    // 장비 칸으로 바로 끼우기
    if (tgt?.type === "eq" && e?.item && slotFits(tgt.key, e.item) && IT.canEquip(e.item)) {
      const old = fr.equip[tgt.key];
      if (old && !backToBag(fr, old)) return fail("가방이 가득 찼습니다");
      fr.equip[tgt.key] = e.item;
      B.forge[src.key] = null;
      return void ((B.pin = null), applyLoadout(sc), SND.ui("equip", "buy"));
    }
    if (!backToBag(fr, e?.item, tgt?.type === "bag" ? tgt.key : null)) return fail("가방이 가득 찼습니다");
    B.forge[src.key] = null;
    return void R.j.play("click");
  }
  if (!tgt) return;
  const it = entItem(fr, src);
  if (!it) return;
  if (tgt.type === "forge") {
    if (!B.opts.fuse) return;
    if (LT.isLoot(it)) return fail("전리품은 융합할 수 없습니다");
    if ((tgt.key === 3) !== isStone(it)) return fail(isStone(it) ? "융합석은 아래 도가니에" : "도가니에는 융합석만");
    if (tgt.key === 2 && !B.opts.legend) return fail("세 번째 칸은 휴식처 융합로에서만 씁니다");
    // 가방(·장비·결과 자리)에서 꺼내 칸에 올린다. 칸에 있던 것은 가방으로
    takeOut(fr, src);
    const prev = B.forge[tgt.key];
    if (prev && !backToBag(fr, prev.item, src.where === "bag" ? src.key : null)) return void (backToBag(fr, it, src.where === "bag" ? src.key : null), fail("가방이 가득 찼습니다"));
    B.forge[tgt.key] = held(it);
    B.msg = "";
    src.where === "eq" && applyLoadout(sc);
    return void R.j.play("buy");
  }
  const changed = () => ((B.pin = null), applyLoadout(sc), SND.ui("equip", "buy"));
  if (tgt.type === "stash") {
    if (!fr.stash || src.where === "stash") return;
    if (src.where === "eq" && (src.key === "weapon" || src.key === "armor") && FREE_KEYS.has(itemKey(it))) return fail("기본 장비는 창고에 넣지 않습니다");
    takeOut(fr, src);
    const sst = stackIn(fr.stash, it);
    sst ? (sst.count += it.count ?? 1) : fr.stash.push(it);
    B.msg = `창고에 넣음: ${it.name}`;
    return changed();
  }
  if (tgt.type === "out") return;
  if (src.where === "out") {
    // 결과물을 꺼내도 다른 칸 자리는 그대로 → 융합로에 올려 둔 재료·융합석은 남긴다
    const changed = () => ((B.pin = null), applyLoadout(sc), SND.ui("equip", "buy"));
    if (tgt.type === "bag") {
      const P = bagSlots(fr);
      if (fr.bag.length >= fr.bagMax) return fail("가방이 가득 찼습니다");
      takeOut(fr, src);
      fr.bag.push(it);
      P[tgt.key] || (P[tgt.key] = it);
      return changed();
    }
    if (tgt.type === "eq") {
      const k = tgt.key;
      if (!slotFits(k, it)) return fail(`${SLOT_KO[k]} 칸에는 넣을 수 없는 아이템입니다`);
      if (!IT.canEquip(it)) return fail(IT.needText(it));
      const old = fr.equip[k];
      if (old && fr.bag.length >= fr.bagMax) return fail("가방이 가득 찼습니다");
      takeOut(fr, src);
      fr.equip[k] = it;
      old && fr.bag.push(old);
      return changed();
    }
    return;
  }
  if (src.where === "stash" && tgt.type === "bag") {
    const P = bagSlots(fr);
    const bst = stackIn(fr.bag, it);
    if (bst) return (takeOut(fr, src), (bst.count += it.count ?? 1), (B.msg = `가방에 넣음: ${it.name}`), changed());
    if (fr.bag.length >= fr.bagMax) return fail("가방이 가득 찼습니다");
    takeOut(fr, src);
    fr.bag.push(it);
    P[tgt.key] ? bagSlots(fr) : (P[tgt.key] = it);
    B.msg = `가방에 넣음: ${it.name}`;
    return changed();
  }
  if (tgt.type === "eq") {
    const k = tgt.key;
    if (src.where === "eq" && src.key === k) return;
    if (!slotFits(k, it)) return fail(`${SLOT_KO[k]} 칸에는 넣을 수 없는 아이템입니다`);
    if (!IT.canEquip(it)) return fail(IT.needText(it));
    const old = fr.equip[k];
    if (src.where === "eq") {
      if (old && !slotFits(src.key, old)) return fail("서로 바꿀 수 없습니다");
      fr.equip[src.key] = old ?? null;
      fr.equip[k] = it;
    } else {
      fr.equip[k] = it;
      bagReplace(fr, it, old);
      bagSlots(fr)[src.key] = old ?? null;
    }
    B.msg = `장착: ${it.name}`;
    return changed();
  }
  if (tgt.type === "bag") {
    const i = tgt.key;
    const P = bagSlots(fr);
    const there = P[i] ?? null;
    if (src.where === "bag") {
      if (src.key === i) return;
      ((P[src.key] = there), (P[i] = it));
      return changed();
    }
    const k = src.key;
    if (there) {
      if (!slotFits(k, there)) return fail(k === "weapon" || k === "armor" ? `${SLOT_KO[k]}는 같은 종류로만 바꿀 수 있습니다` : "그 아이템은 이 칸에 장착할 수 없습니다");
      fr.equip[k] = there;
      bagReplace(fr, there, it);
      P[i] = it;
      B.msg = `장착: ${there.name}`;
      return changed();
    }
    // 무기·갑옷 칸도 비울 수 있다 (맨주먹 · 맨몸, 2026-11-29)
    if (fr.bag.length >= fr.bagMax) return fail("가방이 가득 찼습니다");
    fr.equip[k] = null;
    fr.bag.push(it);
    P[i] = it;
    B.msg = `해제: ${it.name}`;
    return changed();
  }
  if (tgt.type === "sell") {
    return; // 판매는 상점에서만 (2026-11-29)
    if (src.where === "eq" && (src.key === "weapon" || src.key === "armor")) return fail("장착 중인 무기·방어구는 팔 수 없습니다");
    takeOut(fr, src);
    const g = sellPrice(sc, it);
    bagGold(sc, g);
    B.msg = `${it.name} 판매 +${g}G`;
    B.forge = [null, null, null, null];
    B.pin = null;
    applyLoadout(sc);
    R.j.play("coin");
  }
}
// 물건 값은 한 가지 (2026-12-01): 설명창 · 상자 · 창고 · 판매소가 모두 sellValue를 쓴다 (예전엔 설명창만 거리로 따로 셈했다)
const sellPrice = (sc, it) => sellValue(it);
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
// 우클릭: 바로 장착·해제 / Shift+클릭: 융합대
function quickAction(h, e, toForge) {
  const B = h.frBag;
  const fr = B.sc.fr;
  if (e.where === "forge") return void (dropOn(h, e, null), renderBag(h));
  if (e.where === "chest") return void (dropOn(h, e, null), renderBag(h));
  // 골드 주머니: 우클릭하면 묶음째 열어 골드가 바로 들어온다
  {
    const it0 = entItem(fr, e);
    if (LT.isPouch(it0) && (e.where === "bag" || e.where === "stash")) {
      const g = LT.lootValue(it0), sc0 = B.sc;
      takeOut(fr, e);
      sc0.run ? (sc0.run.gold += g) : ((R.it.data.gold = (R.it.data.gold ?? 0) + g), R.it.write());
      R.j.play("coinBig");
      const p0 = sc0.player;
      p0 && sc0.fx?.text?.(p0.cx, p0.body.y - 34, `+${g}G`, "#ffe08a");
      B.opts.hub && hubSync(sc0);
      return void renderBag(h);
    }
  }
  if (B.opts.appraise && e.where === "bag") {
    const it0 = entItem(fr, e), q = LT.isLoot(it0) && GU.state(sd()).mine.find((z) => GU.kindOf(z) === "deliver" && z.lid === it0.lid && z.have < z.n);
    if (q) return void (dropOn(h, e, { type: "gdel", key: q.id }), renderBag(h));
  }
  if (B.opts.sell && (e.where === "bag" || e.where === "sellq")) {
    if (!entItem(fr, e)) return;
    const q = (fr.sellQ = fr.sellQ ?? []);
    if (e.where === "sellq") dropOn(h, e, null);
    else {
      let j = q.findIndex((x) => !x);
      j < 0 && (j = q.length);
      if (j >= SELL_N) return void ((B.msg = "판매대가 가득 찼습니다"), R.j.play("error"), renderBag(h));
      dropOn(h, e, { type: "sellq", key: j });
    }
    return void renderBag(h);
  }
  if (e.where === "out") {
    const i = bagSlots(fr).indexOf(null);
    i < 0 ? ((B.msg = "가방이 가득 찼습니다"), R.j.play("error")) : dropOn(h, e, { type: "bag", key: i });
    return void renderBag(h);
  }
  const it = entItem(fr, e);
  if (!it) return;
  if (isStone(it) && B.opts.fuse) {
    dropOn(h, e, { type: "forge", key: 3 });
    return void renderBag(h);
  }
  if (isStone(it) && !fr.stash) return void R.j.play("error");
  if ((toForge || it.kind === "rune") && !isStone(it)) {
    if (!B.opts.fuse) return void R.j.play("error");
    {
      const j = B.forge.slice(0, B.opts.legend ? 3 : 2).indexOf(null);
      if (j < 0) return void ((B.msg = "융합대가 가득 찼습니다"), R.j.play("error"), renderBag(h));
      dropOn(h, e, { type: "forge", key: j });
    }
    return void renderBag(h);
  }
  if (fr.stash && (e.where === "stash" || e.where === "bag")) {
    if (e.where === "stash") {
      const i = bagSlots(fr).indexOf(null);
      if (i < 0) return void ((B.msg = "가방이 가득 찼습니다"), R.j.play("error"), renderBag(h));
      dropOn(h, e, { type: "bag", key: i });
    } else dropOn(h, e, { type: "stash", key: 0 });
    return void renderBag(h);
  }
  if (e.where === "eq") {
    const i = bagSlots(fr).indexOf(null);
    if (i < 0) return void ((B.msg = "가방이 가득 찼습니다"), R.j.play("error"), renderBag(h));
    dropOn(h, e, { type: "bag", key: i });
  } else {
    let k = it.kind === "weapon" ? "weapon" : it.kind === "armor" ? "armor" : null;
    if (!k) {
      const order = it.kind === "magic" ? ["magic", "s2", "s1"] : ["s1", "s2", "magic"];
      k = order.find((x) => !fr.equip[x]) ?? order[0];
    }
    dropOn(h, e, { type: "eq", key: k });
  }
  renderBag(h);
}
function canDrop(B, it, srcEnt, tgt) {
  if (!it) return !1;
  if (tgt.type === "out" || tgt.type === "chest") return !1;
  if (srcEnt.where === "chest") return tgt.type === "bag";
  if (tgt.type === "gdel") return srcEnt.where === "bag" && LT.isLoot(it) && GU.state(sd()).mine.some((q) => q.id === tgt.key && q.lid === it.lid && q.have < q.n);
  if (tgt.type === "sellq") return !!B.opts.sell && srcEnt.where === "bag";
  if (srcEnt.where === "sellq") return tgt.type === "bag" || tgt.type === "sellq";
  if (srcEnt.where === "out") return tgt.type === "bag" ? B.sc.fr.bag.length < B.sc.fr.bagMax : tgt.type === "eq" ? slotFits(tgt.key, it) : tgt.type === "forge" && !!B.opts.fuse && (tgt.key === 3) === isStone(it) && (tgt.key !== 2 || B.opts.legend);
  if (tgt.type === "stash") return !!B.sc.fr.stash && srcEnt.where !== "stash";
  if (srcEnt.where === "stash") return tgt.type === "bag" ? B.sc.fr.bag.length < B.sc.fr.bagMax : (tgt.type === "eq" && slotFits(tgt.key, it));
  if (tgt.type === "eq") return slotFits(tgt.key, it);
  if (tgt.type === "sell") return !1;
  if (tgt.type === "forge") return !!B.opts.fuse && !LT.isLoot(it) && (tgt.key === 3) === isStone(it) && (tgt.key !== 2 || B.opts.legend);
  if (tgt.type === "bag" && srcEnt.where === "eq") {
    const there = bagSlots(B.sc.fr)[tgt.key];
    return there ? slotFits(srcEnt.key, there) : !0; // 무기·갑옷도 뺄 수 있다
  }
  return !0;
}
// ── 인벤토리: 옷장(장비) · 가죽 배낭(가방) · 돌 제단(융합) ──
const INK = "#2a1709", INK2 = "#5c3d22", INK_R = "#8a1a0e";
const parRar = () => "#3a2a1a"; // 희귀도 색은 쓰지 않는다 (2026-11-29)
const LIGHT = "#f4e4c4", LIGHT2 = "#c8b08a";
function renderBag(h) {
  const B = h.frBag;
  for (const o of [...B.objs, ...(B.det ?? [])]) (h.tweens.killTweensOf(o), o.destroy());
  B.objs = [];
  B.det = [];
  B.slots = [];
  B.hits = [];
  const sc = B.sc, fr = sc.fr;
  pullWaiting(sc);
  const { ct, Be } = R;
  const ADD = R.zt.BlendModes.ADD;
  const add = (o) => (B.objs.push(o), o);
  const txt = (x, y, t, st, col, o = {}) => add(ct(h, x, y, t, st, col, o).setDepth(95));
  const lt = (x, y, t, st = "small", col = LIGHT) => txt(x, y, t, st, col, { stroke: "#140a04", strokeThickness: 3 });
  INV.makeInvArt(h);
  h.input.mouse?.disableContextMenu();
  const W = R.ot, Hh = R.xt;
  // 화면 전체를 덮지 않는다: 왼쪽 장비 · 오른쪽 가방, 가운데는 게임 (알비온식, 2026-11-28)
  const res = forgeResult(B);
  const inForge = (e) => B.forge.some((f) => sameEnt(f, e));
  const D = B.drag?.ghost ? B.drag : null;
  // 칸 (style: socket / pocket / stone)
  const slotBox = (x, y, e, tgt, style, big) => {
    const it = e.where === "forge" ? entItem(fr, B.forge[e.key]) : entItem(fr, e);
    const over = B.hl === `${tgt.type}:${tgt.key}`;
    const ok = D ? canDrop(B, D.it, D.ent, tgt) : !1;
    const hov = B.hover?.e && sameEnt(B.hover.e, e);
    const hi = hov && !D; // 끌어다 놓을 때 칸은 빛나지 않는다 (2026-11-29)
    const bg = add(h.add.image(x, y, slotKey(style, big, hi, it)).setDepth(93).setInteractive({ useHandCursor: !!it }));
    B.slots.push({ bg, e, style, big, it, lock: !1 });
    const sw = bg.width, shh = bg.height;
    B.hits.push({ x: x - sw / 2, y: y - shh / 2, w: sw, h: shh, ...tgt });
    bg.on("pointerdown", (p) => {
      if (!it) return;
      if (p.rightButtonDown()) return void quickAction(h, e, !1);
      if (p.event?.shiftKey) return void quickAction(h, e, !0);
      dragStart(h, e, p);
    });
    bg.on("pointerover", () => it && !B.drag && !(B.hover?.e && sameEnt(B.hover.e, e)) && setHover(h, { e, it }));
    bg.on("pointerout", () => B.hover?.e && sameEnt(B.hover.e, e) && setHover(h, null));
    if (it && style.startsWith("alb")) {
      const sold = e.where === "bag" && (fr.sellQ ?? []).some((q) => sameEnt(q, e));
      const dim = (D && sameEnt(D.ent, e)) || (e.where !== "forge" && inForge(e)) || sold;
      add(h.add.image(x, y, albIcon(sc, it)).setDepth(94).setAlpha(dim ? 0.3 : 1));
      sold && add(ct(h, x, y, "판매", "tiny", "#ffe08a", ALB.darkStyle).setOrigin(0.5).setDepth(95));
      for (const o of albBadges(h, x, y, it, e)) add(o.setAlpha(dim ? 0.35 : 1));
      e.where !== "forge" && inForge(e) && add(ct(h, x, y, "융합", "tiny", "#ffc070", ALB.darkStyle).setOrigin(0.5).setDepth(95));
    } else if (it) {
      const dim = (D && sameEnt(D.ent, e)) || (e.where !== "forge" && inForge(e));
      it.tier >= 1 && add(h.add.image(x, y, "vx_glow").setTint(rarityColor(it)).setBlendMode(ADD).setDepth(93).setScale(0.55 + it.tier * 0.1).setAlpha(0.5));
      add(h.add.image(x, y, itemIcon(sc, it)).setDepth(94).setScale(style === "socket" ? (big ? 1.3 : 1.05) : style === "stone" ? 1.15 : 1.25).setAlpha(dim ? 0.3 : 1));
      for (const o of rarityDeco(h, it, x, y, Math.round(Math.min(sw, shh) - 6), 94.5)) add(o.setAlpha(dim ? 0.3 : o.alpha));
      it.tier > 0 && lt(x - sw / 2 + 3, y + shh / 2 - 13, ["", "Ⅰ", "Ⅱ", "★"][it.tier], "tiny", rarCss(it));
      e.where !== "forge" && inForge(e) && lt(x - 10, y - 5, "융합", "tiny", "#ffb060");
    }
    return it;
  };
  // 알비온식 가방 (2026-11-28 2차 시안): 창고 화면은 승인 전까지 예전 그림
  return void albBag(h, B, add, slotBox, res, D);
  B.alb = 0;
  const close = Be(h, W - 30, 6, 24, 18, "✕", () => closeBag(h), { small: !0, depth: 97 });
  B.objs.push(...close.container);
  if (B.opts.stash) drawStash(h, B, add, lt, slotBox);
  else {
  // ── 왼쪽: 옷장과 캐릭터 ──
  const AX = 8, AY = 8, AW = 200, AH = Hh - 16;
  add(h.add.image(AX, AY, PAPER.woodKey(h, AW, AH, { base: 0x5a3820, dark: 0x24140a, hi: 0x8a5a32, vertical: 1, plank: 22 })).setOrigin(0).setDepth(91));
  add(h.add.rectangle(AX + 10, AY + 26, AW - 20, AH - 36, 0x120a06, 0.75).setOrigin(0).setDepth(91));
  add(h.add.rectangle(AX, AY, AW, AH).setStrokeStyle(2, 0x1a0e06).setOrigin(0).setDepth(92));
  add(UK.frame(h, AX, AY, AW, AH, { fill: !1, depth: 92.5 }));
  lt(AX + 12, AY + 6, "장 비", "small");
  // 능력치 종이 켜고 끄기
  const sb = Be(h, AX + AW - 58, AY + 5, 50, 16, B.showStats ? "능력치 ▲" : "능력치", () => ((B.showStats = !B.showStats), R.j.play("click"), renderBag(h)), { small: !0, depth: 97, style: B.showStats ? "green" : void 0 });
  B.objs.push(...sb.container);
  const cx = AX + AW / 2, footY = AY + 236;
  add(h.add.image(cx, footY - 60, "vx_glow").setTint(0xffc070).setBlendMode(ADD).setScale(3.2).setAlpha(0.3).setDepth(91));
  add(h.add.image(cx, footY + 4, PAPER.woodKey(h, 96, 10, { base: 0x9a6a3a, dark: 0x4a2c16, hi: 0xd09a5a, plank: 10 })).setDepth(92));
  const p = sc.player;
  const body = add(h.add.sprite(cx, footY, `player_${p.stats.armorId}`, 0).setOrigin(0.5, 1).setScale(3.6).setDepth(93));
  // 손에 든 무기
  const wpn = fr.equip.weapon;
  void wpn;
  void body;
  // 소켓과 연결선
  const SOCK = [["weapon", "무기", cx - 66, AY + 92, cx + 20, footY - 46], ["armor", "방어구", cx + 66, AY + 92, cx + 4, footY - 66]];
  for (const [k, ko, x, y, tx, ty] of SOCK) {
    add(h.add.line(0, 0, x, y, tx, ty, 0xc89a50, 0.5).setOrigin(0).setDepth(92));
    add(h.add.circle(tx, ty, 2, 0xffd070).setDepth(94));
    slotBox(x, y, { where: "eq", key: k }, { type: "eq", key: k }, "socket", !0);
    lt(x, y - 34, ko, "tiny", LIGHT2).setOrigin(0.5, 0);
  }
  lt(cx, footY + 14, "기술 · 마법", "tiny", LIGHT2).setOrigin(0.5, 0);
  [["s1", "Q"], ["s2", "E"], ["magic", "R"]].forEach(([k, ko], i) => {
    const x = cx - 56 + i * 56, y = footY + 50;
    slotBox(x, y, { where: "eq", key: k }, { type: "eq", key: k }, "socket");
    lt(x, y + 18, ko, "small", "#ffe08a").setOrigin(0.5, 0);
  });
  }
  // ── 가운데: 비워 둔다 (게임 화면이 보인다 · 알비온식 좌우 분할, 2026-11-28) ──
  // ── 오른쪽: 가방 (5열 · 스크롤) ──
  const RX = W - 208, RY = 8, RW = 200, RH = Hh - 16;
  add(h.add.image(RX, RY, PAPER.woodKey(h, RW, RH, { base: 0x5a3820, dark: 0x24140a, hi: 0x8a5a32, vertical: 1, plank: 22 })).setOrigin(0).setDepth(91));
  add(h.add.rectangle(RX, RY, RW, RH).setStrokeStyle(2, 0x1a0e06).setOrigin(0).setDepth(92));
  add(UK.frame(h, RX, RY, RW, RH, { fill: !1, depth: 92.5 }));
  lt(RX + 12, RY + 6, `가 방  ${fr.bag.length}/${fr.bagMax}`, "small").setDepth(96);
  const COLS = 5, VR = 5, CW = 37, CH = 37, GX = RX + 23, GY = RY + 44;
  const rows = Math.ceil(fr.bagMax / COLS);
  B.scroll = Math.max(0, Math.min(rows - VR, B.scroll ?? 0));
  add(h.add.rectangle(RX + 6, GY - 22, RW - 12, VR * CH + 6, 0x120a06, 0.7).setOrigin(0).setDepth(91));
  for (let r = 0; r < VR; r++)
    for (let c = 0; c < COLS; c++) {
      const i = (B.scroll + r) * COLS + c;
      if (i >= fr.bagMax) continue;
      slotBox(GX + c * CW, GY + r * CH, { where: "bag", key: i }, { type: "bag", key: i }, "pocket");
    }
  // 스크롤 막대 (휠로도 움직인다)
  if (rows > VR) {
    const bx = RX + RW - 7, by = GY - 18, bh = VR * CH - 2;
    add(h.add.rectangle(bx, by, 3, bh, 0x2a1a0e, 1).setOrigin(0).setDepth(93));
    add(h.add.rectangle(bx, by + (bh * B.scroll) / rows, 3, Math.max(10, (bh * VR) / rows), 0xd0a060, 1).setOrigin(0).setDepth(94));
  }
  B.gridBox = { x: RX + 4, y: GY - 22, w: RW - 8, h: VR * CH + 6, rows, VR };
  // 설명 종이: 가운데 위에 (아이템에 마우스를 올렸거나 · 남은 능력치 포인트가 있거나 · 능력치 단추를 눌렀을 때만)
  // (화면 아래쪽 가운데로 · 2026-11-28 요청)
  B.detArgs = [W / 2 - 110, Hh - 8 - 170, 220, 170];
  renderDetail(h, ...B.detArgs);
  // ── 오른쪽 아래: 융합 제단 (작게) ──
  const FX = RX + 6, FY = GY + VR * CH - 12, FW = RW - 12, FH = 88;
  add(h.add.image(FX, FY, PAPER.stoneKey(h, FW, FH)).setOrigin(0).setDepth(91).setTint(0x9a90a8));
  add(h.add.rectangle(FX, FY, FW, FH, 0x0a0614, 0.45).setOrigin(0).setDepth(91));
  add(h.add.rectangle(FX, FY, FW, FH).setStrokeStyle(2, 0x1a1420).setOrigin(0).setDepth(92));
  // 거점에서는 융합을 할 수 없다 (융합석은 탐험 중에만) → 제단 대신 안내 (2026-11-28 · 점진적 공개)
  if (!B.opts.fuse) {
    lt(FX + FW / 2, FY + FH / 2 - 12, "융합로", "small").setOrigin(0.5, 0);
  } else {
  lt(FX + 8, FY + 4, B.opts.legend ? "융합로 · 전설" : "융합 제단", "tiny");
  const ok = res && !res.err;
  const nS = B.opts.legend ? 3 : 2;
  const aty = FY + 32;
  const sx = nS === 3 ? [FX + 26, FX + 66, FX + 106] : [FX + 30, FX + 76];
  // 재료 칸 → 화살표 → 결과
  const ring = add(h.add.image((sx[0] + sx[nS - 1]) / 2, aty + 2, "inv_ring").setDepth(92).setScale(0.8).setAlpha(ok ? 0.95 : 0.35).setBlendMode(ADD));
  h.tweens.add({ targets: ring, alpha: ok ? 0.6 : 0.2, duration: 800, yoyo: !0, repeat: -1 });
  for (let j = 0; j < nS; j++) slotBox(sx[j], aty, { where: "forge", key: j }, { type: "forge", key: j }, "stone");
  const rx = FX + FW - 28;
  lt(rx - 26, aty - 7, "▶", "small", ok ? "#ffd070" : "#8a7a6a").setOrigin(0.5, 0);
  if (ok) {
    const g = add(h.add.image(rx, aty, "vx_glow").setTint(res.item.el ? elColor(res.item.el) : 0xffa040).setBlendMode(ADD).setDepth(93).setScale(1.2));
    h.tweens.add({ targets: g, alpha: 0.4, scale: 1.5, duration: 700, yoyo: !0, repeat: -1 });
  }
  const rb = add(h.add.image(rx, aty, ok ? "inv_stone_hi" : "inv_stone").setDepth(93).setInteractive().setAlpha(ok ? 1 : 0.5));
  rb.on("pointerover", () => ok && !B.hover?.res && setHover(h, { res: 1, it: res.item }));
  rb.on("pointerout", () => B.hover?.res && setHover(h, null));
  ok && add(h.add.image(rx, aty, itemIcon(sc, res.item)).setDepth(94).setScale(1.15));
  const cost = B.opts.free ? 0 : 1;
  const fmsg = !res ? (B.forge.some(Boolean) ? "재료를 하나 더" : "재료 둘을 올리세요") : res.err ? res.err : res.item.name;
  lt(FX + FW / 2, aty + 19, fmsg, "tiny", res?.err ? "#ff8a7a" : ok ? rarCss(res.item) : LIGHT2, { wordWrap: { width: FW - 8, useAdvancedWrap: !0 } }).setOrigin(0.5, 0);
  B.altar = { x: rx, y: aty };
  if (ok) {
    const b = Be(h, FX + FW / 2 - 50, FY + FH - 20, 100, 17, cost ? `망치질 · 융합석 ${cost}` : "망치질!", () => {
      B.sel = B.forge.filter(Boolean).map((e) => ({ ...e, item: entItem(fr, e) }));
      B.forge = [null, null, null, null];
      B.hover = null;
      doFuse(h, res.item, cost);
    }, { small: !0, depth: 97, style: "green" });
    b.setEnabled(!1); // 예전 그림 (쓰지 않음)
    B.objs.push(...b.container);
  }
  }
  // 판매 궤짝 + 자원 (맨 아래 줄)
  const cy0 = FY + FH + 4, sOver = B.hl === "sell:0", sOk = D ? canDrop(B, D.it, D.ent, { type: "sell" }) : !1;
  add(h.add.image(FX + 72, cy0 + 22, "icon_gold").setDepth(95).setScale(0.8));
  lt(FX + 80, cy0 + 15, `${bagGoldNow(sc)}`, "tiny", "#ffd84a");
  fr.hub || (add(h.add.image(FX + 126, cy0 + 22, "fr_stone").setDepth(95).setScale(0.8)), lt(FX + 134, cy0 + 15, `융합석 ${stoneCount(fr)}`, "tiny", "#a8e0ff"));
  B.msg && lt(W / 2, Hh - 26, B.msg, "small", "#ffb090").setOrigin(0.5, 0);
}
// ══ 알비온식 어두운 대화창: 일시정지 · 설정 (2026-11-28) ══
const APRI = "#e2bf98", APRI2 = "#a89a8a";
function darkHead(h, add, o, d) {
  ALB.makeArt(h);
  add(h.add.image(o.x, o.y, ALB.darkPanelKey(h, o.w, o.h)).setOrigin(0).setDepth(d));
  add(R.ct(h, o.x + 14, o.y + 10, o.title, "body", APRI, ALB.darkStyle).setDepth(d + 1));
  o.sub && add(R.ct(h, o.x + o.w - (o.subR ?? 14), o.y + 13, o.sub, "tiny", APRI2, ALB.darkStyle).setOrigin(1, 0).setDepth(d + 1));
  add(h.add.rectangle(o.x + 10, o.y + 28, o.w - 20, 1, 0x060607).setOrigin(0).setDepth(d + 1));
  add(h.add.rectangle(o.x + 10, o.y + 29, o.w - 20, 1, 0x4a4440).setOrigin(0).setDepth(d + 1));
}
// 알약 단추 (선택되면 밝아지고 양옆 금색 화살표)
function darkPill(h, add, x, y, w, label, fn, o = {}) {
  const hh = o.h ?? 17, st = o.style ?? "navy", d = o.depth ?? 92;
  const bg = add(h.add.image(x, y, ALB.pillKey(h, w, hh, st)).setOrigin(0).setDepth(d).setInteractive({ useHandCursor: !0 }));
  const t = add(R.ct(h, x + w / 2, y + Math.floor(hh / 2) - (o.font === "small" ? 6 : 4), label, o.font ?? "tiny", st === "red" ? "#ffe27a" : ALB.C.gold, ALB.darkStyle).setOrigin(0.5, 0).setDepth(d + 0.5));
  const al = add(R.ct(h, x - 9, y + Math.floor(hh / 2) - 4, "▶", "tiny", "#f0c860", ALB.darkStyle).setDepth(d + 0.5).setVisible(!1));
  const ar = add(R.ct(h, x + w + 3, y + Math.floor(hh / 2) - 4, "◀", "tiny", "#f0c860", ALB.darkStyle).setDepth(d + 0.5).setVisible(!1));
  let sel = !1, hov = !1;
  const upd = () => bg.setTexture(ALB.pillKey(h, w, hh, st, sel || hov ? 1 : 0));
  bg.on("pointerover", () => ((hov = !0), upd()));
  bg.on("pointerout", () => ((hov = !1), upd()));
  bg.on("pointerdown", () => fn());
  return { enabled: !0, setSelected: (v) => ((sel = v), al.setVisible(v), ar.setVisible(v), upd()), select: (v) => ((sel = v), al.setVisible(v), ar.setVisible(v), upd()), set: (s) => t.setText(s) };
}
// 설정 한 줄: 왼쪽 이름(살구색) · 오른쪽 값 알약. "이름: 값" 글을 나눈다
function darkRow(h, add, x, y, w, text, fn, d = 92) {
  const split = (s) => {
    const i = s.lastIndexOf(": ");
    return i < 0 ? [s, ""] : [s.slice(0, i), s.slice(i + 2)];
  };
  const [a, b] = split(text);
  const objs = [], add0 = add;
  add = (o) => (objs.push(o), (o._y0 = o.y), add0(o));
  const band = add(h.add.rectangle(x - 4, y - 2, w + 8, 16, 0xffffff, 0.001).setOrigin(0).setDepth(d - 0.2).setInteractive({ useHandCursor: !0 }));
  const hl = add(h.add.rectangle(x - 4, y - 2, w + 8, 16, 0xf0c860, 0.08).setOrigin(0).setDepth(d - 0.1).setStrokeStyle(1, 0x8a7040, 0.6).setVisible(!1));
  const lt = add(R.ct(h, x, y + 1, a, "tiny", APRI, ALB.darkStyle).setDepth(d + 0.5));
  const on = (v) => v === "켜짐" || /%$/.test(v) && v !== "0%";
  const pw = 52, px = x + w - pw;
  const pill = add(h.add.image(px, y - 1, ALB.pillKey(h, pw, 13, on(b) ? "navy" : "off")).setOrigin(0).setDepth(d));
  const vt = add(R.ct(h, px + pw / 2, y + 1, b, "tiny", on(b) ? ALB.C.gold : "#9a9a9e", ALB.darkStyle).setOrigin(0.5, 0).setDepth(d + 0.5));
  band.on("pointerdown", () => fn());
  band.on("pointerover", () => hl.setVisible(!0));
  band.on("pointerout", () => sel || hl.setVisible(!1));
  let sel = !1;
  return {
    enabled: !0,
    objs,
    hl,
    isSel: () => sel,
    setSelected: (v) => ((sel = v), hl.setVisible(v)),
    select: (v) => ((sel = v), hl.setVisible(v)),
    set: (s) => {
      const [a2, b2] = split(s);
      lt.setText(a2), vt.setText(b2).setColor(on(b2) ? ALB.C.gold : "#9a9a9e");
      pill.setTexture(ALB.pillKey(h, pw, 13, on(b2) ? "navy" : "off"));
    },
  };
}
// 탐험 중 일시정지 (HUD 장면 h · view: main / settings) — 단추는 h.addModalBtn 으로 키보드 선택에 붙는다
export function pauseUI(h, view, L) {
  const add = (o) => (h.modal.push(o), o);
  const W = R.ot, Hh = R.xt, run = h.run;
  const set = view === "settings", NR = set ? L.filter((e) => !e.back).length : 0, VR = Math.min(NR, 8);
  const PW = set ? 256 : 236, PH = set ? 30 + (VR + 1) * 18 + 26 : 170;
  const px = Math.round((W - PW) / 2), py = Math.round((Hh - PH) / 2);
  add(h.add.rectangle(0, 0, W, Hh, 0x060508, 0.55).setOrigin(0).setDepth(90).setInteractive());
  add(UK.vignette(h, 0.7, 90.5));
  darkHead(h, add, { x: px, y: py, w: PW, h: PH, title: set ? "설정" : "일시정지", sub: set ? "" : zoneNameOf(run) ?? "" }, 91);
  let y = py + 36;
  if (!set) {
    // 이번 탐험 요약 (어두운 홈)
    const fr = run?.fr, gold = run ? goldHave(run) : Math.floor(R.it.data.gold ?? 0);
    add(h.add.rectangle(px + 12, y, PW - 24, 28, 0x060607, 0.55).setOrigin(0).setDepth(91.5).setStrokeStyle(1, 0x3d3331));
    const cells = [["처치", `${run?.run?.kills ?? 0}`], ["골드", `${gold.toLocaleString()}`], ["가방", `${fr?.bag?.length ?? 0}/${fr?.bagMax ?? 50}`], ["융합석", `${stoneCount(fr)}`]];
    const cw = (PW - 24) / cells.length;
    cells.forEach(([a, b], i) => {
      const cx = px + 12 + i * cw + cw / 2;
      add(R.ct(h, cx, y + 3, a, "tiny", APRI2, ALB.darkStyle).setOrigin(0.5, 0).setDepth(92));
      add(R.ct(h, cx, y + 14, b, "tiny", "#f4e6d0", ALB.darkStyle).setOrigin(0.5, 0).setDepth(92));
      i && add(h.add.rectangle(px + 12 + i * cw, y + 4, 1, 20, 0x3d3331).setOrigin(0).setDepth(92));
    });
    y += 36;
  }
  // 설정: 8줄만 보이고 휠 · 키 · 막대로 스크롤 (줄은 다 만들어 두고 옮기기 · 숨기기만)
  const rows = [], y0 = y;
  let S = 0, bar = null;
  const place = () => {
    rows.forEach((P, r) => {
      const on = r >= S && r < S + VR;
      for (const o of P.objs) (o.y = o._y0 - S * 18), o.setVisible(on && (o !== P.hl || P.isSel()));
    });
    bar?.set(S);
  };
  const go = (s) => ((s = Math.max(0, Math.min(NR - VR, s))) !== S && ((S = s), place()));
  L.forEach((e, r) => {
    let P;
    if (set && !e.back) {
      P = darkRow(h, add, px + 18, y + 2, PW - 44, e.label(), () => e.fn(P));
      rows.push(P);
      const ss = P.setSelected;
      P.setSelected = P.select = (v) => (ss(v), v && (r < S ? go(r) : r >= S + VR ? go(r - VR + 1) : place()));
    } else {
      set && (y = y0 + VR * 18 + 6);
      P = darkPill(h, add, px + 22, y, PW - 44, e.label(), () => e.fn(P), { style: e.primary ? "red" : "navy", font: e.primary ? "small" : "tiny", h: e.primary ? 19 : 17 });
    }
    h.addModalBtn(P, () => e.fn(P));
    y += set && !e.back ? 18 : e.primary ? 25 : 22;
  });
  if (set && NR > VR) {
    bar = setBar(h, add, px + PW - 20, y0, VR * 18 - 2, NR, VR, 0, go, 92);
    const wh = (p, o, dx, dy) => dy && go(S + Math.sign(dy));
    h.input.on("wheel", wh);
    add(h.add.zone(0, 0, 1, 1)).once("destroy", () => h.input.off("wheel", wh));
  }
  set && place();
}
// 스크롤 막대: 홈 + 손잡이 (누르거나 끌면 그 자리로)
function setBar(h, add, x, y, hh, n, VR, s, go, d) {
  if (n <= VR) return null;
  add(h.add.image(x, y, ALB.railKey(h, hh)).setOrigin(0).setDepth(d));
  const th = Math.max(12, Math.round((hh * VR) / n)), ty = (s2) => y + Math.round(((hh - th) * s2) / (n - VR));
  const thumb = add(h.add.image(x, ty(s), ALB.thumbKey(h, th)).setOrigin(0).setDepth(d + 0.5));
  const zone = add(h.add.zone(x - 4, y, 13, hh).setOrigin(0).setDepth(d + 1).setInteractive({ useHandCursor: !0 }));
  const at = (p) => go(Math.round(((p.y - y - th / 2) / Math.max(1, hh - th)) * (n - VR)));
  zone.on("pointerdown", at);
  zone.on("pointermove", (p) => p.isDown && at(p));
  return { set: (s2) => thumb.setY(ty(s2)) };
}
// 설정 창 (거점·타이틀의 Ne 창 P): 왼쪽 설정 줄 · 오른쪽 조작표
const KEYS = [["이동", "A · D"], ["점프 (2단)", "Space · W"], ["대시", "Shift"], ["막기", "S · ↓"], ["발판 내려가기", "S + Space"], ["공격 (누르면 모으기)", "좌클릭"], ["특수 동작", "우클릭"], ["기술 · 마법", "Q · E · R"], ["상호작용 · 줍기", "F"], ["가방", "Tab"], ["지도", "M"], ["운명 보드", "V"], ["귀환", "B"], ["메뉴", "Esc"]];
export function settingsBuild(P) {
  const h = P.scene, add = (o) => (o.setScrollFactor(0), P.objs.push(o), o);
  const W = R.ot, Hh = R.xt, PW = 420, PH = 280, px = Math.round((W - PW) / 2), py = Math.round((Hh - PH) / 2);
  darkHead(h, add, { x: px, y: py, w: PW, h: PH, title: "설정" }, 202);
  // 닫기
  const cl = add(h.add.image(px + PW - 18, py + 8, "alb_close").setOrigin(0).setDepth(206).setInteractive({ useHandCursor: !0 }));
  cl.on("pointerover", () => cl.setTexture("alb_close_hov"));
  cl.on("pointerout", () => cl.setTexture("alb_close"));
  cl.on("pointerdown", () => P.close());
  const lx = px + 18, lw = 190, n = P.rows.length, by = py + PH - 32;
  // 설정 줄: 보이는 만큼만 그리고 휠 · 키 · 막대로 스크롤
  const RP = 22, y0 = py + 42, VR = Math.min(n, Math.floor((by - 10 - y0) / RP)), maxS = n - VR;
  P.scroll = Math.max(0, Math.min(maxS, P.scroll ?? 0));
  if (P.sel !== P._lastSel && P.sel < n) P.scroll = P.sel < P.scroll ? P.sel : P.sel >= P.scroll + VR ? P.sel - VR + 1 : P.scroll;
  P._lastSel = P.sel;
  const go = (s) => ((s = Math.max(0, Math.min(maxS, s))) !== P.scroll && ((P.scroll = s), P.render()));
  if (!P._wheel && maxS > 0) {
    P._wheel = (p, o, dx, dy) => !P.closed && dy && go(P.scroll + Math.sign(dy));
    h.input.on("wheel", P._wheel);
    const c0 = P.close;
    P.close = function () {
      h.input.off("wheel", P._wheel);
      return c0.call(this);
    };
  }
  for (let v = P.scroll; v < P.scroll + VR; v++) {
    const e = P.rows[v];
    const row = darkRow(h, add, lx, y0 + (v - P.scroll) * RP, lw, e.label(), () => ((P.sel = v), e.apply(), P.render()), 205);
    P.sel === v && row.setSelected(!0);
  }
  setBar(h, add, lx + lw + 8, y0 - 2, VR * RP - 6, n, VR, P.scroll, go, 205);
  const bt = darkPill(h, add, lx + 10, by, lw - 20, "타이틀 화면으로", () => ((P.sel = n), P.primary()), { depth: 205 });
  P.sel === n && bt.setSelected(!0);
  // 세로 홈
  add(h.add.rectangle(px + 228, py + 36, 1, PH - 52, 0x060607).setOrigin(0).setDepth(203));
  add(h.add.rectangle(px + 229, py + 36, 1, PH - 52, 0x4a4440).setOrigin(0).setDepth(203));
  // 조작표
  const rx = px + 240, rw = PW - 240 - 16;
  KEYS.forEach(([a, b], k) => {
    const y = py + 40 + k * 16;
    k % 2 || add(h.add.rectangle(rx - 2, y - 1, rw + 4, 15, 0xffffff, 0.035).setOrigin(0).setDepth(203));
    add(R.ct(h, rx + 2, y + 2, a, "tiny", APRI, ALB.darkStyle).setDepth(205));
    const kt = R.ct(h, rx + rw - 6, y + 2, b, "tiny", "#f4e6d0", ALB.darkStyle).setOrigin(1, 0).setDepth(206);
    add(h.add.rectangle(rx + rw - kt.width - 10, y, kt.width + 8, 12, 0x060607, 0.7).setOrigin(0).setDepth(205).setStrokeStyle(1, 0x5a5048));
    add(kt);
  });
}
// ── 알비온식 가방 (2026-11-28 2차 시안 · docs/intent/albion-ui-analysis.md 7-2) ──
//   오른쪽 끝 종이 창 하나: 머리(초상·제목·닫기) → 장비(무기·방어구 / Q·E·R, 빈 칸은 실루엣) → 용량 게이지 → 가방 칸 5열×6줄 + 스크롤 → 판매 칸
//   상세창은 가방 창 왼쪽에 붙는 철틀 종이, 융합 제단은 탐험 중에만 왼쪽 아래 철틀 작은 창
// 11px 배지는 반 픽셀에 걸리면 1px 획이 사라진다 → 정수 왼쪽 위에 놓는다
const badgeAt = (h, x, y, key) => h.add.image(Math.round(x) - 5, Math.round(y) - 5, key).setOrigin(0);
function albBadges(h, x, y, it) {
  const o = ALB.SLOT / 2 - 5, out = [];
  if (stackable(it)) return [R.ct(h, x + o + 3, y + o - 6, `${it.count ?? 1}`, "tiny", "#f4ecd8", { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(1, 0).setDepth(94.7)];
  out.push(badgeAt(h, x - o, y - o, `alb_badge_tier_${IT.gradeOf(it)}`).setDepth(94.6));
  const rar = IT.RARITY_OF(it);
  return out;
}
function albBtn(h, add, x, y, w, label, cb, o = {}) {
  const hh = o.h ?? 13, st = o.style ?? "navy", dp = o.depth ?? 96;
  const bg = add(h.add.image(x, y, ALB.pillKey(h, w, hh, st)).setOrigin(0).setDepth(dp).setInteractive({ useHandCursor: !0 }));
  add(R.ct(h, x + w / 2, y + Math.floor(hh / 2) - 4, label, "tiny", st === "red" ? "#ffe27a" : st === "paper" ? ALB.C.ink : ALB.C.gold, st === "paper" ? ALB.inkStyle : ALB.darkStyle).setOrigin(0.5, 0).setDepth(dp + 0.5));
  bg.on("pointerover", () => bg.setTexture(ALB.pillKey(h, w, hh, st, 1)));
  bg.on("pointerout", () => bg.setTexture(ALB.pillKey(h, w, hh, st, 0)));
  bg.on("pointerdown", () => cb());
  return bg;
}
function albBag(h, B, add, slotBox, res, D) {
  const sc = B.sc, fr = sc.fr, { ct } = R;
  ALB.makeArt(h);
  B.alb = 1;
  const W = R.ot, Hh = R.xt;
  const ink = (x, y, s, st = "tiny", col = ALB.C.ink, o = {}) => add(ct(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  const WW = 176, WH = Hh - 16, WX = W - WW - 6, WY = 8;
  B.albWin = { WX, WY, WW, WH };
  // 뒤에 겹친 종이 한 장 + 본 종이
  add(h.add.image(WX - 4, WY + 6, ALB.parchKey(h, WW, WH - 10, { seed: 23, tone: -0.14 })).setOrigin(0).setDepth(90.5));
  add(h.add.image(WX, WY, ALB.parchKey(h, WW, WH, { seed: 7 })).setOrigin(0).setDepth(91));
  // 창 전체가 클릭을 먹는다 (뒤 게임으로 새지 않게)
  add(h.add.zone(WX, WY, WW, WH).setOrigin(0).setInteractive().setDepth(90.6));
  // ── 머리 ──
  add(h.add.image(WX + 7, WY + 6, ALB.portraitKey(h, 28, `player_${sc.player?.stats?.armorId ?? "cloth"}`)).setOrigin(0).setDepth(93));
  ink(WX + 40, WY + 9, `방랑 대장장이의  ·  Lv ${sc.build?.level ?? progOf().level}`, "tiny", ALB.C.label);
  ink(WX + 40, WY + 19, "가방", "body", ALB.C.ink, { stroke: ALB.C.ink, strokeThickness: 1 });
  const cl = add(h.add.image(WX + WW - 16, WY + 5, "alb_close").setOrigin(0).setDepth(96).setInteractive({ useHandCursor: !0 }));
  cl.on("pointerover", () => cl.setTexture("alb_close_hov"));
  cl.on("pointerout", () => cl.setTexture("alb_close"));
  cl.on("pointerdown", () => closeBag(h));
  for (const o of ALB.groove(h, WX + 8, WY + 39, WW - 16, 92)) add(o);
  // ── 장비: 1줄 무기·방어구, 2줄 Q·E·R (뒤에 사람 모양 연한 선) ──
  const cx = WX + 8 + 76, r1 = WY + 58, r2 = WY + 92;
  const EQ = [["weapon", cx - 16, r1], ["armor", cx + 16, r1], ["s1", cx - 31, r2], ["s2", cx, r2], ["magic", cx + 31, r2]];
  const body = h.add.graphics().setDepth(91.5);
  body.lineStyle(3, 0x6a4a32, 0.14);
  body.lineBetween(cx - 16, r1, cx + 16, r1);
  body.lineBetween(cx, r1, cx, r2);
  body.lineBetween(cx - 31, r2, cx + 31, r2);
  body.lineBetween(cx - 16, r1, cx - 31, r2);
  body.lineBetween(cx + 16, r1, cx + 31, r2);
  body.fillStyle(0x6a4a32, 0.1).fillCircle(cx, r1 - 20, 6);
  add(body);
  for (const [k, x, y] of EQ) {
    slotBox(x, y, { where: "eq", key: k }, { type: "eq", key: k }, `albeq_${k}`);
    const key = { s1: "Q", s2: "E", magic: "R" }[k];
    key && add(badgeAt(h, x + 9, y - 9, `alb_key_${key}`).setDepth(94.8));
  }
  // 왼쪽: 금화 · 융합석(탐험) / 장착 수(거점)
  add(h.add.image(WX + 16, r1 - 5, "icon_gold").setDepth(95));
  ink(WX + 23, r1 - 9, `${bagGoldNow(sc).toLocaleString()}`, "tiny", ALB.C.ink);
  // 융합석 수는 따로 보이지 않는다 (가방 칸의 융합석 개수로 · 2026-11-29)
  fr.hub && ink(WX + 11, r1 + 4, `장착 ${SLOT_KEYS.filter((k) => fr.equip[k]).length}/5`, "tiny", ALB.C.label);
  // 오른쪽 위: 능력치 / 정렬은 가방 칸 바로 위 게이지 옆 (2026-11-29)
  const DN = 13; // 칸·스크롤을 내린 양 (아래에 추정 가치 줄 · 2026-12-01) · 게이지는 절반
  const gy = WY + 112 + Math.round(DN / 2);
  const RAR = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }, KO = { weapon: 0, armor: 1, skill: 2, magic: 3, rune: 4, stone: 5 };
  albBtn(h, add, WX + WW - 48, gy + 3, 38, "정렬", () => {
    const P = bagSlots(fr);
    const items = P.filter(Boolean).sort((a, b) => (KO[a.kind] ?? 9) - (KO[b.kind] ?? 9) || (RAR[IT.RARITY_OF(b)] ?? 0) - (RAR[IT.RARITY_OF(a)] ?? 0) || IT.gradeOf(b) - IT.gradeOf(a));
    for (let i = 0; i < P.length; i++) P[i] = items[i] ?? null;
    R.j.play("click");
    renderBag(h);
  });
  albBtn(h, add, WX + WW - 48, r1 - 6, 38, B.showStats ? "능력치▲" : "능력치", () => ((B.showStats = !B.showStats), R.j.play("click"), renderBag(h)), { style: B.showStats ? "paper" : "navy" });
  // ── 용량 게이지 (오른쪽에 정렬 단추 자리를 둔다) ──
  ink(WX + 66, gy - 1, `${fr.bag.length} / ${fr.bagMax}`, "tiny", ALB.C.ink).setOrigin(0.5, 0);
  add(h.add.image(WX + 10, gy + 9, ALB.gaugeKey(h, 112, fr.bag.length / fr.bagMax)).setOrigin(0).setDepth(93));
  // ── 가방 칸 5열 × 6줄 ──
  const COLS = 5, VR = 6, P = 31, GX = WX + 8 + 14, GY = WY + 126 + DN + 14;
  const rows = Math.ceil(fr.bagMax / COLS);
  B.scroll = Math.max(0, Math.min(rows - VR, B.scroll ?? 0));
  for (let r = 0; r < VR; r++)
    for (let c = 0; c < COLS; c++) {
      const i = (B.scroll + r) * COLS + c;
      i < fr.bagMax && slotBox(GX + c * P, GY + r * P, { where: "bag", key: i }, { type: "bag", key: i }, "alb");
    }
  // 스크롤: 주황 끝 단추 + 남색 철 홈 + 은 손잡이
  const sx = WX + WW - 13, sy0 = WY + 130 + DN, sh = VR * P - 3; // 스크롤: 칸보다 살짝 아래로 (2026-11-29)
  const up = add(h.add.image(sx - 1, sy0, "alb_arr_up").setOrigin(0).setDepth(94).setInteractive({ useHandCursor: !0 }));
  const dn = add(h.add.image(sx - 1, sy0 + sh - 6, "alb_arr_dn").setOrigin(0).setDepth(94).setInteractive({ useHandCursor: !0 }));
  const scr = (d) => {
    const s = Math.max(0, Math.min(rows - VR, B.scroll + d));
    s !== B.scroll && ((B.scroll = s), R.j.play("click"), renderBag(h));
  };
  up.on("pointerdown", () => scr(-1));
  dn.on("pointerdown", () => scr(1));
  const rh = sh - 16;
  add(h.add.image(sx, sy0 + 8, ALB.railKey(h, rh)).setOrigin(0).setDepth(93));
  const th = Math.max(12, Math.round((rh * VR) / rows));
  add(h.add.image(sx, sy0 + 8 + Math.round(((rh - th) * B.scroll) / Math.max(1, rows - VR)), ALB.thumbKey(h, th)).setOrigin(0).setDepth(94));
  B.gridBox = { x: WX + 6, y: WY + 126 + DN, w: WW - 12, h: VR * P, rows, VR };
  // ── 추정 가치 (알비온식 · 2026-12-01): 가방 + 장착한 것을 판매소에 팔 때 값. 바뀌면 숫자가 굴러간다 ──
  {
    const val = [...SLOT_KEYS.map((k) => fr.equip[k]), ...fr.bag].reduce((s, it) => s + sellValue(it), 0), vy = WY + WH - 17;
    const lb = ink(WX + 11, vy, "추정 가치:", "tiny", ALB.C.ink2);
    const coin = add(h.add.image(Math.round(lb.x + lb.width + 9), vy + 5, "icon_gold").setDepth(95));
    const vt = ink(coin.x + 8, vy, "", "tiny", ALB.C.ink);
    const from = B.valShown ?? val, show = (n) => vt.active && vt.setText(Math.round(n).toLocaleString());
    B.valTw?.remove();
    show(from);
    if (from !== val) {
      vt.setColor(val > from ? "#2f6a1e" : ALB.C.inkRed);
      B.valTw = h.tweens.addCounter({ from, to: val, duration: 420, ease: "Cubic.easeOut", onUpdate: (t) => ((B.valShown = t.getValue()), show(B.valShown)), onComplete: () => ((B.valShown = val), show(val), vt.active && vt.setColor(ALB.C.ink)) });
    } else B.valShown = val;
  }
  // ── 융합 제단 (거점 융합로에서만 · 2026-11-29): 가방 창 왼쪽 아래 철틀 작은 창 ──
  B.albAltarTop = Hh;
  B.albStashX = null;
  if (B.opts.fuse) albAltar(h, B, add, slotBox, res, WX, WY + WH);
  if (B.opts.sell) albSellWin(h, B, add, slotBox);
  if (B.opts.appraise) albAppraiseWin(h, B, add);
  if (B.opts.chest) albChestWin(h, B, add, slotBox);
  if (B.opts.stash) albStash(h, B, add, slotBox, WX, D);
  // ── 알림 (아래 가운데 짙은 작은 판) ──
  if (B.msg) {
    const mx = Math.round(B.albStashX ? (B.albStashX + WX) / 2 : B.opts.fuse || B.opts.sell || B.opts.appraise ? (4 + FZW + WX) / 2 : (WX - 8) / 2); // 융합로가 열려 있으면 융합로와 가방 사이
    const t = ct(h, mx, Hh - 22, B.msg, "tiny", "#e8d0b0", ALB.darkStyle).setOrigin(0.5, 0).setDepth(97);
    const pw = Math.ceil(t.width) + 14;
    add(h.add.rectangle(Math.round(mx - pw / 2), Hh - 26, pw, 16, 0x141318, 0.86).setOrigin(0).setStrokeStyle(1, 0x3d3331).setDepth(96.5));
    add(t);
  }
  // 상세창 (가방 창 왼쪽)
  B.detArgs = [];
  renderDetail(h);
}
// ── 융합로 창 (2026-11-29 고급판): 가방과 짝을 이루는 왼쪽 세로 창 ──
//   위: 철 갓(이름 · 융합석 보유 수) → 대장간 장면(furnace.js: 벽감 재료 둘 · 위 깔때기 셋째 재료 · 불 속 결과물 · 도가니 융합석 · 풀무 · 모루)
//   아래: 결과 정보판(이름 · 종류 · 속성 · 티어 · 재료) + 융합 단추
//   불은 상태마다 다르다: 빈 화덕 → 재료 하나 → 조합이 맞음 → 융합석까지(준비) / 전설 셋(푸른 불) / 안 맞는 조합(검은 연기)
//   풀무를 누르면 불이 확 일어난다. 융합: 재료가 홈을 따라 불로 → 융합석이 녹고 → 망치질 세 번 → 결과물이 솟아오른다
const FZW = 276;
function albAltar(h, B, add, slotBox, res, WX, bottom) {
  const sc = B.sc, fr = sc.fr, { ct } = R;
  const ADD = R.zt.BlendModes.ADD;
  const AX = 4, AY = 8, AW = FZW, AH = R.xt - 16;
  const WLX = AX + 4, WLY = AY + 22; // 벽 그림 왼쪽 위
  const P = (p) => [WLX + p[0], WLY + p[1]];
  B.albAltarTop = R.xt;
  add(h.add.image(AX, AY, ALB.darkPanelKey(h, AW, AH, 13)).setOrigin(0).setDepth(90.5));
  add(h.add.zone(AX, AY, AW, AH).setOrigin(0).setInteractive().setDepth(90.6));
  const dark = (x, y, s, col = "#e8c890", o = {}, st = "tiny") => add(ct(h, x, y, s, st, col, { ...ALB.darkStyle, ...o }).setDepth(95));
  const ok = res && !res.err;
  const stIt = entItem(fr, B.forge[3]);
  // 다 된 물건이 결과 자리에 놓여 있으면, 꺼내 가거나 재료로 다시 올릴 때까지 새 융합은 못 한다
  const outUsed = B.forge.some((e) => e?.where === "out"), outHere = fr.fzOut && !outUsed;
  const lit = ok && isStone(stIt) && !outHere;
  const mats = [0, 1, 2].filter((i) => B.forge[i]).length;
  const legend = ok && mats === 3;
  // 망치질 횟수: 올린 재료·융합석이 바뀌면 처음부터 (세 번째에 완성)
  const fzKey = (ok ? B.resKey : "") + "|" + (lit ? 1 : 0);
  B.fzKey !== fzKey && ((B.fzKey = fzKey), (B.fzHits = 0));
  const state = B.fzFlare || (lit && B.fzHits > 0) ? (legend ? "flareL" : "flare") : res?.err ? "bad" : lit ? (legend ? "legend" : "lit") : ok ? (legend ? "legend" : "warm") : mats ? "low" : "idle";
  // ── 철 갓: 이름 · 융합석 보유 ──
  add(h.add.image(AX + 4, AY + 4, ALB.ironKey(h, AW - 8, 16)).setOrigin(0).setDepth(91));
  dark(AX + 12, AY + 7, "융합로", "#f0d8a8", { stroke: "#140e18", strokeThickness: 1 });
  const have = fr.bag.filter(isStone).reduce((a, s) => a + (s.count ?? 1), 0) + (stIt && !fr.bag.includes(stIt) ? stIt.count ?? 1 : 0);
  add(h.add.image(AX + AW - 50, AY + 12, "vx_glow").setTint(0x8ad0f0).setBlendMode(ADD).setScale(0.5).setAlpha(0.7).setDepth(91.5));
  add(h.add.rectangle(AX + AW - 53, AY + 9, 5, 6, 0x8ad0f0).setOrigin(0).setDepth(92)).setStrokeStyle(1, 0x1a3040);
  dark(AX + AW - 44, AY + 7, `융합석 ${have}`, have ? "#bfe6f8" : "#8a7a6a");
  // ── 대장간 장면 ──
  add(h.add.image(WLX, WLY, FZ2.wallKey(h)).setOrigin(0).setDepth(91));
  const [mcx, mtop] = P([FZ2.G.cx, FZ2.G.mTop]);
  const fire = add(h.add.sprite(mcx - FZ2.G.mR, mtop, FZ2.fireKey(h, state), 0).setOrigin(0).setDepth(91.2));
  fire.play(FZ2.fireAnim(h, state));
  B.fzFire = fire;
  // 불빛 · 불티 (상태에 따라)
  const heat = { idle: 0.2, low: 0.45, warm: 0.65, lit: 0.9, legend: 0.9, bad: 0.3, flare: 1.3, flareL: 1.3 }[state];
  const fireCol = state.startsWith("legend") || state === "flareL" ? 0x7ab8ff : state === "bad" ? 0x8a6a50 : 0xff7020;
  const [rx, ry] = P(FZ2.G.result);
  const g1 = add(h.add.image(rx, ry + 8, "vx_glow").setTint(fireCol).setBlendMode(ADD).setDepth(91.4).setScale(2.2 + heat * 2.4).setAlpha(0.18 + heat * 0.3));
  h.tweens.add({ targets: g1, alpha: g1.alpha * 0.6, scale: g1.scale * 0.93, duration: 380 + Math.random() * 200, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  B.fzGlow = g1;
  heat > 0.3 && add(h.add.particles(rx, ry + 30, "vx_px", { x: { min: -26, max: 26 }, speedY: { min: -30 - heat * 50, max: -12 }, speedX: { min: -10, max: 10 }, lifespan: { min: 500, max: 1100 }, frequency: 140 / heat, tint: state.includes("egend") || state === "flareL" ? [0xe8f8ff, 0x8ab8ff] : [0xffd060, 0xff8a30, 0xff5a1a], alpha: { start: 1, end: 0 }, blendMode: ADD }).setDepth(92));
  // 안 맞는 조합: 검은 연기가 입구에서 피어오른다
  state === "bad" && add(h.add.particles(rx, mtop + 6, "vx_px", { x: { min: -14, max: 14 }, speedY: { min: -26, max: -10 }, speedX: { min: -6, max: 6 }, lifespan: 1600, frequency: 70, scale: { start: 2.2, end: 4.5 }, tint: [0x2a2624, 0x46403c], alpha: { start: 0.55, end: 0 } }).setDepth(92));
  // 숯불 (도가니 밑): 늘 은은히
  const [pcx, pcy] = P(FZ2.G.pot);
  const g2 = add(h.add.image(pcx, pcy + 20, "vx_glow").setTint(0xff6a20).setBlendMode(ADD).setDepth(91.3).setScale(2.6, 0.9).setAlpha(0.35));
  h.tweens.add({ targets: g2, alpha: 0.18, duration: 700, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  // 재료가 오른 벽감의 홈에 불이 흐른다
  const chan = (i, side) => {
    if (!B.forge[i]) return;
    const [nx, ny] = P(side ? FZ2.G.right : FZ2.G.left), x0 = side ? mcx + FZ2.G.mR + 8 : nx + 25, x1 = side ? nx - 25 : mcx - FZ2.G.mR - 8;
    const r = add(h.add.rectangle(x0, ny - 1, x1 - x0, 2, state === "bad" ? 0x8a5a3a : fireCol, 0.9).setOrigin(0).setBlendMode(ADD).setDepth(91.6));
    h.tweens.add({ targets: r, alpha: 0.45, duration: 500, yoyo: !0, repeat: -1 });
  };
  chan(0, 0), chan(1, 1);
  // 칸: 0 왼쪽 벽감 · 1 오른쪽 벽감 · 2 위 깔때기(전설) · 3 도가니(융합석)
  const [lx, ly] = P(FZ2.G.left), [qx, qy] = P(FZ2.G.right), [hx, hy] = P(FZ2.G.hopper);
  slotBox(lx, ly, { where: "forge", key: 0 }, { type: "forge", key: 0 }, "alb");
  slotBox(qx, qy, { where: "forge", key: 1 }, { type: "forge", key: 1 }, "alb");
  B.opts.legend && slotBox(hx, hy, { where: "forge", key: 2 }, { type: "forge", key: 2 }, "alb");
  stIt && add(h.add.image(pcx, pcy - 2, "vx_glow").setTint(0x8ad0f0).setBlendMode(ADD).setDepth(92.5).setScale(1.5).setAlpha(0.6));
  slotBox(pcx, pcy - 2, { where: "forge", key: 3 }, { type: "forge", key: 3 }, "alb");
  // 불 속 결과물 (떠오르며 일렁임) — 융합석이 없으면 흐리게
  const rb = outHere ? { on() {} } : add(h.add.zone(rx - 17, ry - 17, 34, 34).setOrigin(0).setDepth(93).setInteractive());
  rb.on("pointerover", () => ok && !B.hover?.res && setHover(h, { res: 1, it: res.item }));
  rb.on("pointerout", () => B.hover?.res && setHover(h, null));
  if (outHere) {
    // 다 된 물건: 불 앞에 놓인 진짜 칸 (끌어서 가방·장비 칸으로, 우클릭이면 가방 빈 칸으로)
    const g = add(h.add.image(rx, ry, "vx_glow").setTint(fr.fzOut.el ? elColor(fr.fzOut.el) : 0xffe0a0).setBlendMode(ADD).setDepth(92.8).setScale(1.5).setAlpha(0.7));
    h.tweens.add({ targets: g, alpha: 0.35, scale: 1.8, duration: 700, yoyo: !0, repeat: -1 });
    slotBox(rx, ry, { where: "out", key: 0 }, { type: "out", key: 0 }, "alb");
  } else if (ok && !B.fzFlare) {
    const g = add(h.add.image(rx, ry, "vx_glow").setTint(res.item.el ? elColor(res.item.el) : 0xffe0a0).setBlendMode(ADD).setDepth(93).setScale(1.3).setAlpha(lit ? 0.85 : 0.4));
    h.tweens.add({ targets: g, alpha: g.alpha * 0.45, scale: 1.65, duration: 650, yoyo: !0, repeat: -1 });
    // 미리보기도 칸 안에 (불 속에 아이콘만 떠 있지 않게)
    add(h.add.image(rx, ry, ALB.slotKey("alb", !1, res.item)).setDepth(93.5).setAlpha(lit ? 1 : 0.75));
    add(h.add.image(rx, ry, albIcon(sc, res.item)).setDepth(94).setAlpha(lit ? 1 : 0.5));
    for (const o of albBadges(h, rx, ry, res.item)) add(o.setAlpha(lit ? 1 : 0.5));
  }
  B.altar = { x: rx, y: ry };
  // 풀무: 누르면 바람 → 불이 확 (꾸밈 기믹)
  const [bx, by] = P(FZ2.G.bellows);
  const bel = add(h.add.sprite(bx, by, FZ2.bellowsKey(h), 0).setOrigin(0).setDepth(92.2).setInteractive({ useHandCursor: !0 }));
  B.fzBellows = bel;
  bel.on("pointerdown", () => !B.fzBusy && pumpBellows(h, B, 1));
  // 모루 + 망치: 준비되면 망치가 들썩이고, 모루를 누르면 내리친다 (세 번째에 완성 · 2026-11-29 단추 대신)
  const [ax, ay] = P(FZ2.G.anvil);
  add(h.add.image(ax, ay, FZ2.anvilKey(h)).setOrigin(0).setDepth(92.2));
  const ham = add(h.add.image(ax + 30, ay + 2, FZ2.hammerKey(h)).setOrigin(0, 0.5).setDepth(92.4).setAngle(B.fzHits ? -14 : -8));
  B.fzHammer = ham;
  if (lit) {
    h.tweens.add({ targets: ham, angle: -22, duration: 420, yoyo: !0, repeat: -1, repeatDelay: 700, ease: "Sine.easeInOut" });
    const sh = add(h.add.image(ax + 50, ay + 4, "vx_glow").setTint(legend ? 0x9ac8ff : 0xffc060).setBlendMode(ADD).setDepth(92.3).setScale(1.2, 0.6).setAlpha(0));
    h.tweens.add({ targets: sh, alpha: 0.5, duration: 420, yoyo: !0, repeat: -1, repeatDelay: 700, ease: "Sine.easeInOut" });
  }
  const hz = add(h.add.zone(ax - 4, ay - 14, FZ2.ANV_W + 8, FZ2.ANV_H + 14).setOrigin(0).setDepth(93.5).setInteractive({ useHandCursor: lit }));
  hz.on("pointerdown", () => (lit && !B.fzBusy ? strikeAnvil(h, B, res, stIt, legend) : !B.fzBusy && tapAnvil(h, B)));
  // ── 결과 정보판 (칸 테두리 없이 아이콘만) ──
  const IX = AX + 4, IY = WLY + FZ2.FH + 4, IW = AW - 8, IH = AY + AH - 4 - IY;
  add(h.add.image(IX, IY, ALB.parchKey(h, IW, IH, { seed: 41, tone: -0.04 })).setOrigin(0).setDepth(92));
  const ink = (x, y, s, col = ALB.C.ink, st = "tiny", o = {}) => add(ct(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  const SX = IX + 22, SY = IY + 22;
  // 정보판: 새 조합 미리보기, 없으면 결과 자리에 놓인 다 된 물건
  const shown = ok && !outHere ? res.item : outHere ? fr.fzOut : null, full = outHere || lit;
  if (shown) {
    // 물건이 있을 때만 칸 테두리 (빈 칸은 그리지 않는다)
    add(h.add.image(SX, SY, ALB.slotKey("alb", !1, shown)).setDepth(93));
    add(h.add.image(SX, SY, albIcon(sc, shown)).setDepth(94).setAlpha(full ? 1 : 0.55));
    for (const o of albBadges(h, SX, SY, shown)) add(o.setAlpha(full ? 1 : 0.55));
    ink(IX + 42, IY + 9, cut(shown.name, 16), rarCss(shown), "small");
    const info = itemInfo(sc, shown);
    const t = (x, y, s, col, o = {}) => ink(x, y, s, col, "tiny", o);
    drawInfoRows(t, info.rows.slice(0, 5), IX + 42, IY + 25, IW - 50, ALB.C.label, ALB.C.ink, 34);
  } else if (res?.err && !outHere) ink(IX + 12, IY + 12, res.err, ALB.C.inkRed ?? "#a02a1a", "tiny", { wordWrap: { width: IW - 24, useAdvancedWrap: !0 } });
}
// 준비 안 됐을 때 모루를 치면: 둔한 쇳소리만
function tapAnvil(h, B) {
  const ham = B.fzHammer;
  if (!ham?.active) return;
  h.tweens.killTweensOf(ham);
  h.tweens.add({ targets: ham, angle: -30, duration: 90, yoyo: !0, onComplete: () => R.j.play("thud", 0.3) });
}
// 망치질 한 번: 내리쳐 불티 · 쇠 울림 · 불이 더 달아오름. 세 번째에 재료가 불 속으로 → 완성
function strikeAnvil(h, B, res, st, legend) {
  B.fzBusy = 1;
  const ADD = R.zt.BlendModes.ADD, sc = B.sc, fr = sc.fr, ham = B.fzHammer, n = (B.fzHits ?? 0) + 1;
  // 망치 모양은 트윈으로만 (창이 다시 그려져도 타격은 타이머로 이어진다)
  const hx = ham.x + 30, hy = ham.y + 4;
  h.tweens.killTweensOf(ham);
  h.tweens.add({ targets: ham, angle: -72, duration: 110, ease: "Cubic.easeOut", onComplete: () => ham.active && h.tweens.add({ targets: ham, angle: 4, duration: 65, ease: "Cubic.easeIn" }) });
  h.time.delayedCall(175, () => {
    {
      if (!h.frBag) return void (B.fzBusy = 0);
      const tx = B.altar.x, ty = B.altar.y;
      // 꾸밈 (소리 · 불티 · 흔들림 · 불빛 · 풀무) — 하나가 실패해도 망치질은 이어진다
      try {
        R.j.play("block", 0.7 + n * 0.15), R.j.play("thud", 0.5 + n * 0.1);
        h.add.particles(hx, hy, "vx_px", { speed: { min: 60, max: 150 + n * 50 }, angle: { min: 190, max: 350 }, gravityY: 400, lifespan: 420, quantity: 8 + n * 6, emitting: !1, tint: legend ? [0xe8f8ff, 0x9ac8ff] : [0xfff0a0, 0xffa040], blendMode: ADD }).setDepth(131).explode(8 + n * 6);
        h.cameras.main.shake(60 + n * 30, 0.002 + n * 0.0012);
        const fl = h.add.image(tx, ty, "vx_glow").setTint(legend ? 0x9ac8ff : 0xffa040).setBlendMode(ADD).setDepth(131).setScale(1.5 + n).setAlpha(0.75);
        h.tweens.add({ targets: fl, scale: 3 + n * 1.6, alpha: 0, duration: 420, onComplete: () => fl.destroy() });
        pumpBellows(h, B, 1);
      } catch (e) {}
      if (n < 3) {
        B.fzHits = n;
        h.time.delayedCall(140, () => ((B.fzBusy = 0), h.frBag && renderBag(h)));
        return;
      }
      // 세 번째: 재료 · 융합석이 불 속으로 빨려 들어가고 → 완성
      const block = h.add.zone(0, 0, R.ot, R.xt).setOrigin(0).setInteractive().setDepth(130), temp = [block];
      try {
      R.j.play("explosion", 0.4), R.j.play("magic", 0.6);
      for (const s of B.slots) {
        if (s.e.where !== "forge" || !s.it || (s.e.key === 3 && (s.it.count ?? 1) > 1)) continue;
        const ic = h.add.image(s.bg.x, s.bg.y, albIcon(sc, s.it)).setDepth(131);
        temp.push(ic);
        s.bg.setAlpha(0.3);
        h.tweens.add({ targets: ic, x: tx, y: ty + 6, scale: 0.35, alpha: 0.2, duration: 320, ease: "Cubic.easeIn" });
      }
      // 남는 융합석은 도가니에 두고 한 알만 불 속으로
      const sl = B.slots.find((s) => s.e.where === "forge" && s.e.key === 3);
      if (sl?.it && (sl.it.count ?? 1) > 1) {
        const ic = h.add.image(sl.bg.x, sl.bg.y, albIcon(sc, sl.it)).setDepth(131).setScale(0.6);
        temp.push(ic);
        h.tweens.add({ targets: ic, x: tx, y: ty + 6, scale: 0.25, alpha: 0.2, duration: 320, ease: "Cubic.easeIn" });
      }
      } catch (e) {}
      h.time.delayedCall(380, () => {
        for (const o of temp) o.active && o.destroy();
        B.fzBusy = 0;
        B.fzHits = 0;
        if (!h.frBag) return;
        const live = entItem(fr, B.forge[3]), keep = (live?.count ?? 1) > 1 ? B.forge[3] : null;
        B.sel = B.forge.slice(0, 3).filter(Boolean).map((e) => ({ ...e, item: entItem(fr, e) }));
        B.forge = [null, null, null, keep];
        B.hover = null;
        doFuse(h, res.item, live ?? st);
      });
    }
  });
}
// ── 판매소 창 (2026-11-29 고급판): 가게 장면 — 상인 뒤 선반 · 펠트 계산대 위 판매대 12칸 · 저울 · 손종 · 장부 ──
//   물건을 올리면 저울이 기울고 동전이 쌓인다. 손종을 울리면 상인이 물건을 받아 가고 동전이 가방으로 날아간다
const SELL_N = 15;
// 오늘의 수요 (날마다 바뀜): 이 종류는 +30%로 판다
const DEMAND_KINDS = ["weapon", "armor", "skill", "magic", "rune"], DEMAND_BONUS = 0.3;
const demandKind = () => DEMAND_KINDS[Math.floor(Date.now() / 86400000) % DEMAND_KINDS.length];
const sellValue = (it) => (it ? Math.round(itemPrice(it) * (it.kind === demandKind() ? 1 + DEMAND_BONUS : 1)) : 0);
// 흥정: 손종을 울릴 때 저울 막대가 수평에 가까울수록 더 받는다 (최대 +20%)
const HAGGLE_MAX = 0.2, BEAM_SWING = 0.34;
const yt = (n) => (R.yt ? R.yt(n) : Math.round(n).toLocaleString());
function albSellWin(h, B, add, slotBox) {
  const sc = B.sc, fr = sc.fr, { ct } = R, ADD = R.zt.BlendModes.ADD;
  const AX = 4, AY = 8, AW = FZW, AH = R.xt - 16;
  const WX0 = AX + 4, WY0 = AY + 22, P = (p) => [WX0 + p[0], WY0 + p[1]];
  add(h.add.image(AX, AY, ALB.darkPanelKey(h, AW, AH, 17)).setOrigin(0).setDepth(90.5));
  add(h.add.zone(AX, AY, AW, AH).setOrigin(0).setInteractive().setDepth(90.6));
  const dark = (x, y, s, col = "#e8c890", o = {}, st = "tiny") => add(ct(h, x, y, s, st, col, { ...ALB.darkStyle, ...o }).setDepth(95));
  // 철 갓: 이름 · 보유 골드
  add(h.add.image(AX + 4, AY + 4, ALB.ironKey(h, AW - 8, 16)).setOrigin(0).setDepth(91));
  dark(AX + 12, AY + 7, "판매소", "#f0d8a8", { stroke: "#140e18", strokeThickness: 1 });
  add(h.add.image(AX + AW - 60, AY + 12, "icon_gold").setDepth(92));
  dark(AX + AW - 52, AY + 7, yt(Math.floor(R.it.data.gold ?? 0)), "#ffe08a");
  const q = (fr.sellQ = fr.sellQ ?? []);
  const items = q.map((e) => entItem(fr, e));
  const n = items.filter(Boolean).length, total = items.reduce((s2, it) => s2 + (it ? sellValue(it) : 0), 0), dem = demandKind();
  // ── 가게 장면 ──
  add(h.add.image(WX0, WY0, SHOP.wallKey(h)).setOrigin(0).setDepth(91));
  const [lx, ly] = P(SHOP.S.lantern);
  add(h.add.image(lx, ly + 5, SHOP.lanternKey(h)).setOrigin(0.5, 0).setDepth(91.3));
  const lg = add(h.add.image(lx, ly + 14, "vx_glow").setTint(0xffb050).setBlendMode(ADD).setDepth(91.2).setScale(2.6).setAlpha(0.35));
  h.tweens.add({ targets: lg, alpha: 0.22, scale: 2.4, duration: 520, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  // 상인 (계산대 뒤 · 2배)
  const [mx, my] = P(SHOP.S.merchant);
  const mer = add(h.add.sprite(mx, my, "npc_trader", 0).setOrigin(0.5, 1).setScale(2.25).setFlipX(!1).setDepth(91.4));
  h.anims.exists("npc_trader_idle") && mer.play("npc_trader_idle");
  B.shMer = mer;
  add(h.add.image(WX0, WY0 + SHOP.S.counterY, SHOP.counterKey(h)).setOrigin(0).setDepth(91.6));
  // 판매대 12칸 (펠트 위)
  const L = SHOP.S.slots;
  const slotXY = (i) => [WX0 + L.x0 + (i % L.cols) * L.gap, WY0 + L.y0 + Math.floor(i / L.cols) * L.rowGap];
  for (let i = 0; i < SELL_N; i++) {
    const [x, y] = slotXY(i);
    slotBox(x, y, { where: "sellq", key: i }, { type: "sellq", key: i }, "alb");
    // 값은 칸 아래쪽 안에 (줄 사이가 좁다)
    items[i] && add(ct(h, x + 13, y + 3, yt(sellValue(items[i])), "tiny", items[i].kind === dem ? "#9cff8a" : "#ffe08a", { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(1, 0).setDepth(95.5));
  }
  B.shSlotXY = slotXY;
  // 저울 (1.5배): 물건이 오르면 막대가 좌우로 흔들린다 — 수평일 때 손종을 울리면 흥정에 이긴다
  const [sx, sy] = P(SHOP.S.scale), K = 1.5;
  add(h.add.image(sx, sy, SHOP.scaleBaseKey(h)).setOrigin(0.5, 0).setScale(K).setDepth(92));
  const by = sy + 3 * K;
  // 가운데 수평 눈금 (초록) — 바늘이 여기 오면 좋다
  n && add(h.add.rectangle(sx - 1, by - 10, 2, 5, 0x6adf5a).setOrigin(0).setDepth(92.25));
  const beam = add(h.add.image(sx, by, SHOP.scaleBeamKey(h)).setOrigin(0.5, 0.5).setScale(K).setDepth(92.2));
  const needle = add(h.add.rectangle(sx, by, 2, 9, 0xd83a2a).setOrigin(0.5, 1).setDepth(92.3));
  const pans = [-21, 21].map(() => add(h.add.image(0, 0, SHOP.scalePanKey(h)).setOrigin(0.5, 0).setScale(K).setDepth(92.1)));
  const firstIt = items.find(Boolean);
  const goods = firstIt ? add(h.add.image(0, 0, albIcon(sc, firstIt)).setScale(0.55).setDepth(92.35)) : null;
  const coinN = Math.min(7, Math.ceil(total / 60));
  const coins = Array.from({ length: coinN }, (_, k) => add(h.add.rectangle(0, 0, 8, 2, k % 2 ? 0xe8b840 : 0xffe08a).setOrigin(0.5, 0).setDepth(92.35)));
  const place = (r) => {
    beam.setRotation(r), needle.setRotation(r);
    const ends = [-21, 21].map((d) => [sx + Math.cos(r) * d * K, by + Math.sin(r) * d * K]);
    pans.forEach((pn, i) => pn.setPosition(ends[i][0], ends[i][1]));
    goods?.setPosition(ends[0][0], ends[0][1] + 9 * K);
    coins.forEach((c, k) => c.setPosition(ends[1][0], ends[1][1] + 12 * K - k * 2));
  };
  const st = { r: n ? -BEAM_SWING : 0 };
  place(st.r);
  B.shBeam = st;
  n && h.tweens.add({ targets: st, r: BEAM_SWING, duration: 650, yoyo: !0, repeat: -1, ease: "Sine.easeInOut", onUpdate: () => beam.active && place(st.r) });
  // 오늘의 수요판: 그 종류 그림 + 이름 + 덧붙는 값 (분필 글씨)
  const [b0x, b0y, b1x, b1y] = SHOP.S.board, [bxA, byA] = P([b0x, b0y]), bh = b1y - b0y;
  const bid = Object.keys(IT.BASE).find((k) => IT.BASE[k].kind === dem && !/^STONE/.test(k));
  bid && add(h.add.image(bxA + 20, byA + bh / 2, albIcon(sc, IT.makeBase(bid))).setScale(0.9).setDepth(92));
  add(ct(h, bxA + 38, byA + 7, IT.KIND_KO?.[dem] ?? dem, "tiny", "#e8eadc", { ...ALB.darkStyle }).setDepth(92.5));
  add(ct(h, bxA + 38, byA + 20, `+${Math.round(DEMAND_BONUS * 100)}%`, "small", "#f4e070", { ...ALB.darkStyle }).setDepth(92.5));
  // 손종: 물건이 오르면 살짝 흔들리며 부른다 · 누르면 판다
  const [bx, byy] = P(SHOP.S.bell);
  const bell = add(h.add.image(bx, byy + 10, SHOP.bellKey(h)).setOrigin(0.5, 1).setDepth(92.4).setInteractive({ useHandCursor: n > 0 }));
  if (n) {
    h.tweens.add({ targets: bell, angle: { from: -10, to: 10 }, duration: 140, yoyo: !0, repeat: 2, repeatDelay: 0, loop: -1, loopDelay: 1100, ease: "Sine.easeInOut" });
    const gl = add(h.add.image(bx, byy + 2, "vx_glow").setTint(0xffe08a).setBlendMode(ADD).setDepth(92.3).setScale(1.2).setAlpha(0.25));
    h.tweens.add({ targets: gl, alpha: 0.5, duration: 600, yoyo: !0, repeat: -1 });
  }
  bell.on("pointerdown", () => {
    if (!n || B.shBusy) return void (R.j.play("block", 0.3), h.tweens.add({ targets: bell, angle: 8, duration: 70, yoyo: !0 }));
    // 흥정: 지금 막대 기울기로 덤 결정 (수평 = +20%, 끝 = 0%) — 막대는 그 자리에 멈춘다
    h.tweens.killTweensOf(st);
    const acc = Math.max(0, 1 - Math.abs(st.r) / BEAM_SWING);
    const bonus = Math.round(HAGGLE_MAX * acc * acc * 100) / 100;
    const pct = Math.round(bonus * 100);
    const t = h.add.text ? R.ct(h, sx, by - 18, pct ? `+${pct}%` : "0%", "small", pct >= 15 ? "#9cff8a" : pct >= 5 ? "#ffe08a" : "#c8b49a", { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(0.5, 1).setDepth(132) : null;
    t && h.tweens.add({ targets: t, y: t.y - 14, alpha: 0, duration: 1100, delay: 300, onComplete: () => t.destroy() });
    ringSell(h, B, bell, bonus);
  });
  // ── 장부 (아래 양피지): 상인 한마디 · 판매대 수 · 합계 ──
  const IX = AX + 4, IY = WY0 + SHOP.SH + 4, IW = AW - 8, IH = AY + AH - 4 - IY;
  add(h.add.image(IX, IY, ALB.parchKey(h, IW, IH, { seed: 47, tone: -0.04 })).setOrigin(0).setDepth(92));
  const ink = (x, y, s, col = ALB.C.ink, st = "tiny", o = {}) => add(ct(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  ink(IX + 10, IY + 8, B.sellSay ?? "“무엇이든 사들이지. 값은 후하게 쳐주네.”", ALB.C.ink2, "tiny", { wordWrap: { width: IW - 20, useAdvancedWrap: !0 } });
  for (const o of ALB.groove(h, IX + 8, IY + 30, IW - 16, 93)) add(o);
  ink(IX + 12, IY + 40, "판매대", ALB.C.label);
  ink(IX + 62, IY + 40, `${n} / ${SELL_N}`, ALB.C.ink);
  ink(IX + 12, IY + 60, "합계", ALB.C.label);
  add(h.add.image(IX + 66, IY + 66, "icon_gold").setDepth(95));
  ink(IX + 74, IY + 56, yt(total), total ? ALB.C.ink : ALB.C.label, "body");
}
// ── 감정대 창 (2026-11-30): 감정사 앞 벨벳 계산대 — 맡은 납품 의뢰마다 놋쇠 쟁반 하나 ──
//   가방에서 그 전리품을 쟁반에 올리면 감정사가 세어 담는다(의뢰에 쌓인다). 다 차면 쟁반에 밀랍 도장 → 동전
function guildDeliver(h, src, id) {
  const B = h.frBag, fr = B.sc.fr, q = GU.state(sd()).mine.find((z) => z.id === id), it = entItem(fr, src);
  const no = (m) => ((B.apSay = m), R.j.play("error"));
  if (!q || src.where !== "bag" || !it) return;
  if (!LT.isLoot(it) || it.lid !== q.lid) return no("“이건 의뢰서에 적힌 물건이 아니군.”");
  if (q.have >= q.n) return no("“이 쟁반은 다 찼네. 도장만 찍으면 돼.”");
  const n = Math.min(it.count ?? 1, q.n - q.have);
  (it.count ?? 1) > n ? (it.count -= n) : takeOut(fr, src);
  q.have += n;
  B.apSay = q.have >= q.n ? "“수량도 상태도 좋아. 틀림없군.”" : `“${n}개 확인했네. ${q.n - q.have}개 더.”`;
  R.j.play("buy"), hubSync(B.sc);
}
function albAppraiseWin(h, B, add) {
  const { ct } = R, ADD = R.zt.BlendModes.ADD, g = GU.state(sd()), A = GA.AP;
  const AX = 4, AY = 8, AW = FZW, AH = R.xt - 16, WX0 = AX + 4, WY0 = AY + 22, P = (p) => [WX0 + p[0], WY0 + p[1]];
  add(h.add.image(AX, AY, ALB.darkPanelKey(h, AW, AH, 17)).setOrigin(0).setDepth(90.5));
  add(h.add.zone(AX, AY, AW, AH).setOrigin(0).setInteractive().setDepth(90.6));
  const dark = (x, y, s, col = "#e8c890", o = {}, st = "tiny") => add(ct(h, x, y, s, st, col, { ...ALB.darkStyle, ...o }).setDepth(95));
  add(h.add.image(AX + 4, AY + 4, ALB.ironKey(h, AW - 8, 16)).setOrigin(0).setDepth(91));
  dark(AX + 12, AY + 7, "감정대", "#f0d8a8", { stroke: "#140e18", strokeThickness: 1 });
  add(h.add.image(AX + AW - 60, AY + 12, "icon_gold").setDepth(92));
  dark(AX + AW - 52, AY + 7, yt(Math.floor(R.it.data.gold ?? 0)), "#ffe08a");
  add(h.add.image(WX0, WY0, GA.appraiseWallKey(h)).setOrigin(0).setDepth(91));
  const [lx, ly] = P(A.lantern);
  add(h.add.image(lx, ly + 5, SHOP.lanternKey(h)).setOrigin(0.5, 0).setDepth(91.3));
  const lg = add(h.add.image(lx, ly + 14, "vx_glow").setTint(0xffb050).setBlendMode(ADD).setDepth(91.2).setScale(2.6).setAlpha(0.35));
  h.tweens.add({ targets: lg, alpha: 0.22, scale: 2.4, duration: 520, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  const [mx, my] = P(A.man);
  const man = add(GF.place(h, GF.appraiserKey(h), mx, my, 91.4));
  B.apMan = man;
  add(h.add.image(WX0, WY0 + A.counterY, GA.appraiseCounterKey(h)).setOrigin(0).setDepth(91.6));
  add(h.add.image(WX0 + 246, WY0 + A.counterY + 3, GA.lensKey(h)).setOrigin(0.5, 0.9).setDepth(91.9));
  // 납품 쟁반들
  const list = g.mine.filter((q) => GU.kindOf(q) === "deliver"), S = A.slots;
  list.forEach((q, i) => {
    const x = WX0 + S.x0 + (i % S.cols) * S.gx, y = WY0 + S.y0 + 8 + Math.floor(i / S.cols) * S.gy, full = GU.isReady(q);
    const tray = add(h.add.image(x, y, GA.trayKey(h)).setDepth(92).setInteractive({ useHandCursor: full }));
    B.hits.push({ x: x - 41, y: y - 25, w: 82, h: 50, type: "gdel", key: q.id });
    const key = LT.lootIcon(h, q.lid);
    const ic = add(h.add.image(x - 20, y - 9, key).setDepth(92.4));
    q.have || ic.setTint(0x1a1010).setAlpha(0.6);
    for (let k = 1; k < Math.min(4, q.have); k++) add(h.add.image(x - 20 + k * 5, y - 9 + (k % 2) * 2, key).setDepth(92.4 - k * 0.01));
    const nt = dark(x, y + 12, GS.nm(q), "#f0d8a8", { align: "center", lineSpacing: -1, wordWrap: { width: 74 } }).setOrigin(0.5, 0.5);
    void nt;
    // 쟁반에 올려 보면 아래 장부에 온 이름과 나온 곳
    tray.on("pointerover", () => B.apSayT?.active && B.apSayT.setText(`${LT.LOOT[q.lid]?.name ?? ""}, ${q.zname}`));
    tray.on("pointerout", () => B.apSayT?.active && B.apSayT.setText(B.apSay0 ?? ""));
    dark(x + 35, y - 20, `${q.have}/${q.n}`, full ? "#9cff8a" : "#ffe08a").setOrigin(1, 0);
    if (full) {
      const gl = add(h.add.image(x, y, "vx_glow").setTint(0xffe08a).setBlendMode(ADD).setDepth(91.95).setScale(2.4, 1.6).setAlpha(0.45));
      h.tweens.add({ targets: gl, alpha: 0.2, duration: 600, yoyo: !0, repeat: -1 });
      const st = add(h.add.image(x + 18, y - 2, GA.handStampKey(h)).setDepth(93).setScale(0.6));
      h.tweens.add({ targets: st, y: y - 6, duration: 380, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
      tray.on("pointerdown", () => B.apBusy || stampTray(h, B, q, x, y, st));
    }
  });
  // 장부 (아래 양피지)
  const IX = AX + 4, IY = WY0 + A.H + 4, IW = AW - 8, IH = AY + AH - 4 - IY;
  add(h.add.image(IX, IY, ALB.parchKey(h, IW, IH, { seed: 47, tone: -0.04 })).setOrigin(0).setDepth(92));
  const ink = (x, y, s, col = ALB.C.ink, st = "tiny", o = {}) => add(ct(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  const sayT = ink(IX + 10, IY + 8, B.apSay ?? (list.length ? "“물건부터 보여 주게.”" : "“맡은 납품 의뢰가 없군. 게시판을 보고 오게.”"), ALB.C.ink2, "tiny", { wordWrap: { width: IW - 20, useAdvancedWrap: !0 } });
  (B.apSayT = sayT), (B.apSay0 = sayT.text);
  for (const o of ALB.groove(h, IX + 8, IY + 26, IW - 16, 93)) add(o);
  ink(IX + 12, IY + 36, "납품 의뢰", ALB.C.label), ink(IX + 70, IY + 36, `${list.length}`, ALB.C.ink);
  ink(IX + 12, IY + 54, "보상", ALB.C.label);
  add(h.add.image(IX + 76, IY + 59, "icon_gold").setDepth(95));
  ink(IX + 84, IY + 54, yt(list.reduce((a, q) => a + q.gold, 0)), ALB.C.ink);
  ink(IX + 140, IY + 54, "명성", ALB.C.label), ink(IX + 172, IY + 54, `+${list.reduce((a, q) => a + q.fame, 0)}`, ALB.C.ink);
}
// 쟁반에 도장: 쾅 → 밀랍 → 물건은 감정사에게, 동전은 이쪽으로
function stampTray(h, B, q, x, y, st) {
  B.apBusy = 1;
  const temp = [h.add.zone(0, 0, R.ot, R.xt).setOrigin(0).setInteractive().setDepth(130)];
  h.tweens.killTweensOf(st);
  st.setDepth(131);
  h.tweens.add({ targets: st, x, y: y - 34, scale: 1.15, duration: 200, ease: "Cubic.easeOut", onComplete: () => h.tweens.add({ targets: st, y: y - 12, scale: 0.9, duration: 75, ease: "Cubic.easeIn" }) });
  h.time.delayedCall(285, () => {
    R.j.play("thud", 1), R.j.play("block", 0.4), h.cameras.main.shake(80, 0.0025);
    temp.push(h.add.image(x, y, GA.sealKey(h, 0xa02a1a, 11)).setDepth(130.5));
    for (let k = 0; k < 4; k++) {
      const ic = h.add.image(x - 12 + k * 6, y - 4, LT.lootIcon(h, q.lid)).setDepth(130.8);
      temp.push(ic);
      h.tweens.add({ targets: ic, x: B.apMan?.x ?? x, y: (B.apMan?.y ?? y) - 34, scale: 0.4, alpha: 0.2, duration: 320, delay: 180 + k * 50, ease: "Cubic.easeIn" });
    }
  });
  h.time.delayedCall(760, () => {
    R.j.play("coinBig");
    GUI.coins({ h }, B.apMan?.x ?? x, (B.apMan?.y ?? y) - 20, x, y, q.gold);
  });
  h.time.delayedCall(1650, () => {
    for (const o of temp) o.active && o.destroy();
    B.apBusy = 0;
    const g = GU.state(sd()), r = GU.complete(g, q.id);
    if (r) {
      R.it.data.gold = (R.it.data.gold ?? 0) + r.gold;
      r.next || GF2.rewardKeys(r.q).forEach((k) => { const it = mkItem(k); it && B.sc.fr && (backToBag(B.sc.fr, it) || sd().owned.push(bagKeyOf(sd(), it))); });
      B.apSay = r.next ? "“다음 부탁이 적혀 있군.”" : g.pick ? "“첫 의뢰를 마쳤군. 접수대에 들러 보게.”" : `“${yt(r.gold)} 골드일세. 명성도 ${r.fame} 올랐네.”`;
      B.sc.fr && hubSync(B.sc);
      R.it.write();
    }
    h.frBag && renderBag(h);
  });
}
// 손종을 울려 판다: 딸랑 → 상인이 물건을 받아 가고 → 동전이 가방으로
function ringSell(h, B, bell, bonus = 0) {
  const sc = B.sc, fr = sc.fr, q = fr.sellQ ?? [], ADD = R.zt.BlendModes.ADD;
  const its = q.map((e) => entItem(fr, e));
  if (!its.some(Boolean)) return void R.j.play("error");
  B.shBusy = 1;
  const block = h.add.zone(0, 0, R.ot, R.xt).setOrigin(0).setInteractive().setDepth(130), temp = [block];
  h.tweens.killTweensOf(bell);
  bell.setAngle(0);
  h.tweens.add({ targets: bell, angle: { from: -22, to: 22 }, duration: 90, yoyo: !0, repeat: 3 });
  R.j.play("block", 1.2);
  h.time.delayedCall(140, () => R.j.play("block", 0.8));
  const mer = B.shMer, mx = mer?.x ?? 140, my = (mer?.y ?? 140) - 40;
  // 상인이 끄덕 · 물건을 받아 간다
  h.time.delayedCall(260, () => {
    mer?.active && h.tweens.add({ targets: mer, y: mer.y - 4, duration: 110, yoyo: !0, repeat: 1 });
    its.forEach((it, i) => {
      if (!it) return;
      const [x, y] = B.shSlotXY(i);
      const ic = h.add.image(x, y, albIcon(sc, it)).setDepth(131);
      temp.push(ic);
      h.tweens.add({ targets: ic, x: mx, y: my, scale: 0.3, alpha: 0.3, duration: 320, delay: i * 25, ease: "Cubic.easeIn" });
    });
  });
  // 동전이 상인에게서 가방(오른쪽 위 골드)으로
  h.time.delayedCall(700, () => {
    R.j.play("coinBig");
    for (let i = 0; i < 18; i++) {
      const c = h.add.image(mx + rnd(-10, 10), my + rnd(-6, 6), "icon_gold").setDepth(131);
      temp.push(c);
      h.tweens.add({ targets: c, x: R.ot - 160 + rnd(-6, 6), y: 64 + rnd(-4, 4), duration: 420 + i * 18, ease: "Cubic.easeIn", onComplete: () => c.setVisible(!1) });
    }
    const fl = h.add.image(mx, my, "vx_glow").setTint(0xffe08a).setBlendMode(ADD).setDepth(131).setScale(2).setAlpha(0.7);
    temp.push(fl);
    h.tweens.add({ targets: fl, scale: 5, alpha: 0, duration: 450 });
  });
  h.time.delayedCall(1250, () => {
    for (const o of temp) o.active && o.destroy();
    B.shBusy = 0;
    h.frBag && sellQueued(h, bonus);
  });
}
function sellQueued(h, bonus = 0) {
  const B = h.frBag, sc = B.sc, fr = sc.fr, q = fr.sellQ ?? [];
  const items = q.map((e) => entItem(fr, e)).filter(Boolean);
  if (!items.length) return void R.j.play("error");
  let gold = 0;
  for (const it of items) gold += sellValue(it);
  gold = Math.round(gold * (1 + bonus));
  fr.sellQ = [];
  R.it.data.gold = (R.it.data.gold ?? 0) + gold;
  hubSync(sc);
  R.j.play("coin");
  const pct = Math.round(bonus * 100);
  B.sellSay = pct >= 15 ? `“허허, 흥정 솜씨가 좋군. ${yt(gold)} 골드 쳐주지.”` : pct >= 5 ? `“좋아, ${yt(gold)} 골드에 사지.”` : `“${items.length > 1 ? `${items.length}개` : items[0].name}, ${yt(gold)} 골드일세.”`;
  renderBag(h);
}
// 풀무질: 4장을 오가며 바람 → 불이 잠깐 커진다
function pumpBellows(h, B, n = 1) {
  const bel = B.fzBellows;
  if (!bel?.active) return;
  let k = 0;
  const seq = [1, 2, 3, 3, 2, 1, 0];
  const step = () => {
    if (!bel.active) return;
    bel.setFrame(seq[k % seq.length]);
    if (seq[k % seq.length] === 3 && k % seq.length === 3) {
      R.j.play("dash", 0.35);
      const g = B.fzGlow;
      g?.active && h.tweens.add({ targets: g, scale: g.scale * 1.35, alpha: Math.min(1, g.alpha * 1.8), duration: 120, yoyo: !0 });
      B.altar && h.add.particles(B.altar.x, B.altar.y + 26, "vx_px", { x: { min: -22, max: 22 }, speedY: { min: -140, max: -60 }, speedX: { min: -30, max: 30 }, lifespan: 600, quantity: 14, emitting: !1, tint: [0xffe080, 0xff8a30], blendMode: R.zt.BlendModes.ADD }).setDepth(96).explode(14);
    }
    if (++k < seq.length * n) h.time.delayedCall(45, step);
  };
  step();
}
// ── 아이템 정보 (2026-11-29): 설명 글 + 이름표/값 줄. 피해는 % 대신 실제 데미지(지금 공격력 기준), 가운데 점 없이 ──
const noDot = (s) => String(s ?? "").replace(/\s*·\s*/g, ", ");
export function itemInfo(sc, it) {
  if (!it) return { lines: [], rows: [] };
  const rows = [], lines = [];
  const pb = IT.BASE[it.tier === 0 ? it.id : it.primary] ?? {};
  if (isStone(it)) return { lines: [noDot(pb.desc)], rows: [["수량", `${it.count ?? 1}개`]] };
  if (LT.isPouch(it)) return { lines: [], rows: [["종류", "골드 주머니"], ["열면", `${LT.lootValue(it)}G`], ["수량", `${it.count ?? 1}개`]] };
  if (LT.isLoot(it)) {
    const L = LT.LOOT[it.lid] ?? {};
    return { lines: [], rows: [["종류", "전리품"], ["희귀도", LT.RAR_KO[L.rar] ?? "-"], ["출처", `${L.zname ?? ""} · ${L.monster ?? ""}`], ["값", `개당 ${L.value ?? 0}G`], ["수량", `${it.count ?? 1}개`]] };
  }
  const atk = sc?.player?.stats?.atk ?? 20, magic = it.kind === "magic";
  const mult = (it.power ?? 1) * IT.gradeMult(it) * (magic ? 0.7 : 1);
  const num = (n) => Math.max(1, Math.round(((atk * Number(n)) / 100) * mult));
  // "100/100/140%" · "60% × 5회" · "최대 400%" → 실제 데미지
  const dmg = (v) => noDot(String(v ?? "").replace(/(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*)%/g, (_, g) => g.split("/").map(num).join("/")));
  rows.push(["종류", IT.KIND_KO[it.kind] ?? "-"]);
  it.el && rows.push(["속성", IT.elName(it.el)]);
  rows.push(["티어", `T${IT.gradeOf(it)}`]);
  if (it.tier > 0) {
    lines.push(noDot(it.desc));
    it.mats?.length && rows.push(["재료", it.mats.map((m) => IT.BASE[m]?.name ?? m).join(" + ")]);
  } else if (pb.relic) lines.push(noDot(pb.desc));
  if (it.kind === "weapon") {
    pb.attack && rows.push(["공격", dmg(pb.attack)]);
    pb.special && rows.push(["특수", dmg(pb.special)]);
    pb.speed && rows.push(["속도", pb.speed]);
    pb.range && rows.push(["사거리", pb.range]);
  } else if (it.kind === "skill" || magic) {
    it.tier === 0 && pb.desc && lines.push(noDot(pb.desc));
    pb.dmg && rows.push(["데미지", dmg(pb.dmg)]);
    rows.push(["쿨타임", `${+itemCooldown(it).toFixed(1)}초`]);
    const mn = itemMana(it);
    mn && rows.push(["마나", `${mn}`]);
  } else if (it.kind === "armor") {
    rows.push(["방어", `${armorDefense(it)}`]);
    it.tier === 0 && pb.desc && rows.push(["효과", noDot(pb.desc)]);
  } else if (it.kind === "rune") {
    lines.push("장착하지 않는 융합 재료");
    pb.on_weapon && rows.push(["무기에", dmg(pb.on_weapon)]);
    pb.on_cast && rows.push(["스킬에", dmg(pb.on_cast)]);
    pb.on_armor && rows.push(["방어구에", dmg(pb.on_armor)]);
  }
  return { lines, rows, need: IT.canEquip(it) ? "" : noDot(IT.needText(it)) };
}
// 정보 표 그리기: 왼쪽 이름표(회갈) · 오른쪽 값(짙게, 길면 줄바꿈). 반환: 다음 y
export function drawInfoRows(t, rows, x, y, w, labCol, valCol, lw = 44) {
  rows.forEach(([a, b], i) => {
    t(x, y, a, labCol);
    const v = t(x + lw, y, b, valCol, { wordWrap: { width: w - lw, useAdvancedWrap: !0 }, lineSpacing: 1 });
    y += Math.max(11, v.height + 1) + (i < rows.length - 1 ? 1 : 0);
  });
  return y;
}
// 상세창: 아이템 (철틀 종이) / 능력치 (종이 한 장)
function albDetail(h) {
  const B = h.frBag, sc = B.sc, fr = sc.fr, { ct } = R;
  const it = B.hover?.it;
  if (!it && !(fr.sp > 0) && !B.showStats) return;
  const add = (o) => (B.det.push(o), o);
  const { WX, WY } = B.albWin;
  const DW = 172, DX = WX - 4 - DW, DY = WY + 4;
  const t = (x, y, s, st, col, o = {}) => add(ct(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  const maxBottom = (B.albAltarTop ?? R.xt) - 4;
  if (!it) {
    // 능력치 종이 (알비온 '세부 정보'처럼 가방 옆에 한 장 더)
    const p = sc.player, DH = 30 + ATTR.length * 20 + 8;
    add(h.add.image(DX, DY, ALB.parchKey(h, DW, DH, { seed: 31, tone: -0.05 })).setOrigin(0).setDepth(92));
    t(DX + 8, DY + 6, `방랑 대장장이  Lv ${sc.build?.level ?? progOf().level}`, "small", ALB.C.ink);
    t(DX + DW - 8, DY + 8, `체력 ${Math.round(p.hp)}/${p.maxHp}`, "tiny", ALB.C.label).setOrigin(1, 0);
    t(DX + 8, DY + 19, fr.sp ? `남은 능력치 포인트 ${fr.sp}` : "레벨 업마다 능력치 +1", "tiny", fr.sp ? ALB.C.inkRed : ALB.C.label);
    for (const o of ALB.groove(h, DX + 8, DY + 29, DW - 16, 93)) add(o);
    fr.attr = fr.attr ?? { str: 0, vit: 0, int: 0, agi: 0, luk: 0 };
    ATTR.forEach(([k, ko, , fx], i) => {
      const y = DY + 33 + i * 20;
      t(DX + 8, y, ko, "small", ALB.C.ink);
      t(DX + 36, y, `${fr.attr[k]}`, "small", ALB.C.inkRed);
      t(DX + 48, y + 1, fx(fr.attr[k]), "tiny", ALB.C.label, { wordWrap: { width: DW - 56 - (fr.sp > 0 ? 22 : 0), useAdvancedWrap: !0 } });
      if (fr.sp > 0) {
        const bg = add(h.add.image(DX + DW - 22, y, ALB.pillKey(h, 14, 13, "navy")).setOrigin(0).setDepth(96).setInteractive({ useHandCursor: !0 }));
        add(ct(h, DX + DW - 15, y + 2, "+", "tiny", ALB.C.gold).setOrigin(0.5, 0).setDepth(96.5));
        bg.on("pointerdown", () => addAttr(h, k, 1));
      }
    });
    return;
  }
  // 아이템: 왼쪽 위 파란 아이콘 판 + 단계 원 · 오른쪽 이름 · 아래 설명 · 이름표 줄
  const frame = add(h.add.image(DX, DY, ALB.ironKey(h, DW, 60)).setOrigin(0).setDepth(92));
  add(h.add.image(DX + 3, DY + 3, ALB.iconPanelKey(h, 36)).setOrigin(0).setDepth(93));
  add(h.add.image(DX + 21, DY + 21, albIcon(sc, it)).setDepth(94));
  isStone(it) || add(badgeAt(h, DX + 7, DY + 7, `alb_badge_tier_${IT.gradeOf(it)}`).setDepth(94.6));
  const nameCol = it.el ? ink2(elCss(it.el)) : parRar(it);
  const nm = t(DX + 44, DY + 6, it.name, "small", nameCol, { wordWrap: { width: DW - 52, useAdvancedWrap: !0 } });
  let y = DY + 6 + Math.max(12, nm.height) + 1;
  t(DX + 44, y, isStone(it) ? "융합 재료" : it.tier === 0 ? (it.relic ? "보스 유물" : "기본 아이템") : `${it.catKo ?? ""} ${IT.TIER_KO[it.tier]}`.trim(), "tiny", ALB.C.label);
  y = Math.max(y + 12, DY + 43);
  const info = itemInfo(sc, it);
  for (const s of info.lines) {
    const o = t(DX + 8, y, s, "tiny", ALB.C.ink2, { wordWrap: { width: DW - 16, useAdvancedWrap: !0 }, lineSpacing: 1 });
    y += o.height + 3;
  }
  info.lines.length && (y += 1);
  y = drawInfoRows((x2, y2, s, col, o = {}) => t(x2, y2, s, "tiny", col, o), info.rows, DX + 8, y, DW - 16, ALB.C.label, ALB.C.ink);
  LT.isPouch(it) || (y = drawInfoRows((x2, y2, s, col, o = {}) => t(x2, y2, s, "tiny", col, o), [["판매가", `${sellValue(it).toLocaleString()}G`]], DX + 8, y + 1, DW - 16, ALB.C.label, ALB.C.ink));
  info.need && (y += t(DX + 8, y + 2, info.need, "tiny", ALB.C.inkRed, { wordWrap: { width: DW - 16, useAdvancedWrap: !0 }, lineSpacing: 1 }).height + 3);
  y += 2;
  for (const o of ALB.groove(h, DX + 8, y, DW - 16, 95)) add(o);
  B.hover.res && (t(DX + 8, y + 4, "융합 결과물", "tiny", ALB.C.label), (y += 12));
  // 높이를 내용에 맞춘다 (+아래 철 띠). 제단과 겹치지 않게
  const DH = Math.min(maxBottom - DY, y - DY + 9);
  frame.setTexture(ALB.ironKey(h, DW, DH));
  // 오른쪽 아래 모서리: 희귀도 고리
}
// ── 알비온식 창고 (2026-11-28): 가방 창 왼쪽에 같은 종이 창 한 장
//   화면 왼쪽 끝 (가방은 오른쪽 끝, 상세창은 그 사이 · 2026-11-28 요청)
//   머리(상자 문장·제목·개수) → 종류 알약 탭 → 창고 가치 → 칸 6열×7줄 + 스크롤 → 전부 넣기·같은 것 넣기·정렬
function albStash(h, B, add, slotBox, WX, D) {
  const sc = B.sc, fr = sc.fr, { ct } = R;
  const ink = (x, y, s, st = "tiny", col = ALB.C.ink, o = {}) => add(ct(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  const COLS = 6, VR = 7, P = 31;
  const SW = COLS * P - 3 + 30, SH = R.xt - 16, SX = 6, SY = 8;
  B.albStashX = SX + SW;
  add(h.add.image(SX - 4, SY + 6, ALB.parchKey(h, SW, SH - 10, { seed: 41, tone: -0.14 })).setOrigin(0).setDepth(90.5));
  add(h.add.image(SX, SY, ALB.parchKey(h, SW, SH, { seed: 13 })).setOrigin(0).setDepth(91));
  add(h.add.zone(SX, SY, SW, SH).setOrigin(0).setInteractive().setDepth(90.6));
  // 머리
  const tab = (B.stTab ??= "all");
  const tabKo = STASH_TABS.find(([k]) => k === tab)[1];
  add(h.add.image(SX + 7, SY + 6, ALB.medalKey(h, 28, "chest")).setOrigin(0).setDepth(93));
  ink(SX + 40, SY + 13, "창고", "body", ALB.C.ink, { stroke: ALB.C.ink, strokeThickness: 1 });
  ink(SX + SW - 10, SY + 9, "보관", "tiny", ALB.C.label).setOrigin(1, 0);
  ink(SX + SW - 10, SY + 20, `${fr.stash.length}개`, "small", ALB.C.ink, { stroke: ALB.C.ink, strokeThickness: 1 }).setOrigin(1, 0);
  for (const o of ALB.groove(h, SX + 8, SY + 39, SW - 16, 92)) add(o);
  // 종류 탭 (알약: 고른 것은 종이색)
  STASH_TABS.forEach(([k, ko], i) => albBtn(h, add, SX + 8 + i * 32, SY + 45, 30, ko, () => ((B.stTab = k), (B.stScroll = 0), R.j.play("click"), renderBag(h)), { style: k === tab ? "paper" : "navy" }));
  // 창고 가치 · 보이는 수
  const view = (fr.stashView = fr.stash.filter((it) => tab === "all" || stashKind(it) === tab));
  const val = fr.stash.reduce((s, it) => s + sellValue(it), 0);
  add(h.add.image(SX + 13, SY + 68, "icon_gold").setDepth(95));
  ink(SX + 20, SY + 64, `창고 가치  ${val.toLocaleString()}G`, "tiny", ALB.C.ink);
  // 칸
  const GX = SX + 8 + 14, GY0 = SY + 78, GY = GY0 + 14;
  const rows = Math.max(VR, Math.ceil((view.length + 1) / COLS));
  B.stScroll = Math.max(0, Math.min(rows - VR, B.stScroll ?? 0));
  const over = D && B.hl?.startsWith("stash:") && canDrop(B, D.it, D.ent, { type: "stash", key: 0 });
  over && add(h.add.rectangle(SX + 6, GY0 - 2, COLS * P + 1, VR * P + 1, 0xffe090, 0.12).setOrigin(0).setStrokeStyle(1, 0xc8a050, 0.8).setDepth(92));
  for (let r = 0; r < VR; r++)
    for (let c = 0; c < COLS; c++) {
      const i = (B.stScroll + r) * COLS + c;
      slotBox(GX + c * P, GY + r * P, { where: "stash", key: i }, { type: "stash", key: i }, "alb");
    }
  const sx = SX + SW - 13, sh = VR * P - 3;
  const up = add(h.add.image(sx - 1, GY0, "alb_arr_up").setOrigin(0).setDepth(94).setInteractive({ useHandCursor: !0 }));
  const dn = add(h.add.image(sx - 1, GY0 + sh - 6, "alb_arr_dn").setOrigin(0).setDepth(94).setInteractive({ useHandCursor: !0 }));
  const scr = (d) => {
    const s = Math.max(0, Math.min(rows - VR, B.stScroll + d));
    s !== B.stScroll && ((B.stScroll = s), R.j.play("click"), renderBag(h));
  };
  up.on("pointerdown", () => scr(-1));
  dn.on("pointerdown", () => scr(1));
  const rh = sh - 16, th = Math.max(12, Math.round((rh * VR) / rows));
  add(h.add.image(sx, GY0 + 8, ALB.railKey(h, rh)).setOrigin(0).setDepth(93));
  add(h.add.image(sx, GY0 + 8 + Math.round(((rh - th) * B.stScroll) / Math.max(1, rows - VR)), ALB.thumbKey(h, th)).setOrigin(0).setDepth(94));
  B.stashBox = { x: SX + 4, y: GY0, w: SW - 8, h: VR * P, rows, VR };
  // 칸 사이 어디에 놓아도 창고로
  B.hits.push({ x: SX + 4, y: GY0 - 2, w: SW - 8, h: VR * P + 2, type: "stash", key: 0 });
  // 아래: 단추 + 안내
  const by = SY + SH - 34;
  for (const o of ALB.groove(h, SX + 8, by - 6, SW - 16, 92)) add(o);
  const move = (pred) => {
    let n = 0;
    for (const it of fr.bag.slice()) if (pred(it)) (bagReplace(fr, it, null), fr.stash.push(it), n++);
    n && (applyLoadout(sc), SND.ui("equip", "buy"));
    B.msg = n ? `창고에 ${n}개 넣음` : "넣을 물건이 없습니다";
    renderBag(h);
  };
  const kinds = new Set(fr.stash.map((it) => it.id));
  const RAR = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }, KO = { weapon: 0, armor: 1, skill: 2, magic: 3, rune: 4 };
  albBtn(h, add, SX + 8, by, 62, "전부 넣기", () => move(() => !0));
  albBtn(h, add, SX + 74, by, 72, "같은 것 넣기", () => move((it) => kinds.has(it.id)));
  albBtn(h, add, SX + 150, by, SW - 158, "정렬", () => {
    fr.stash.sort((a, b) => (KO[a.kind] ?? 9) - (KO[b.kind] ?? 9) || (RAR[IT.RARITY_OF(b)] ?? 0) - (RAR[IT.RARITY_OF(a)] ?? 0) || IT.gradeOf(b) - IT.gradeOf(a) || String(a.name).localeCompare(String(b.name)));
    applyLoadout(sc);
    R.j.play("click");
    renderBag(h);
  });
}
// 창고 패널 (왼쪽): 종류 탭 · 5열 스크롤 칸 · 전부 넣기 · 같은 종류 넣기 · 정렬 · 창고 가치
const STASH_TABS = [["all", "전체"], ["weapon", "무기"], ["armor", "방어"], ["skill", "스킬"], ["magic", "마법"], ["etc", "기타"]];
const stashKind = (it) => (["weapon", "armor", "skill", "magic"].includes(it.kind) ? it.kind : "etc");
function drawStash(h, B, add, lt, slotBox) {
  const sc = B.sc, fr = sc.fr, { Be } = R;
  const AX = 8, AY = 8, AW = 200, AH = R.xt - 16;
  add(h.add.image(AX, AY, PAPER.woodKey(h, AW, AH, { base: 0x4a3018, dark: 0x1e1208, hi: 0x7a4e2a, vertical: 0, plank: 18 })).setOrigin(0).setDepth(91));
  add(h.add.rectangle(AX, AY, AW, AH).setStrokeStyle(2, 0x1a0e06).setOrigin(0).setDepth(92));
  add(UK.frame(h, AX, AY, AW, AH, { fill: !1, depth: 92.5 }));
  lt(AX + 12, AY + 6, `창 고  ${fr.stash.length}개`, "small");
  const tab = (B.stTab ??= "all");
  STASH_TABS.forEach(([k, ko], i) => {
    const b = Be(h, AX + 6 + i * 31.5, AY + 26, 30, 16, ko, () => ((B.stTab = k), (B.stScroll = 0), R.j.play("click"), renderBag(h)), { small: !0, depth: 97, style: k === tab ? "green" : void 0 });
    B.objs.push(...b.container);
  });
  // 보이는 목록 (탭으로 거른다) — stashView[i]가 칸 i의 물건
  const view = (fr.stashView = fr.stash.filter((it) => tab === "all" || stashKind(it) === tab));
  const COLS = 5, VR = 6, CW = 37, CH = 37, GX = AX + 23, GY = AY + 66;
  const rows = Math.max(VR, Math.ceil((view.length + 1) / COLS));
  B.stScroll = Math.max(0, Math.min(rows - VR, B.stScroll ?? 0));
  add(h.add.rectangle(AX + 6, GY - 22, AW - 12, VR * CH + 6, 0x0e0804, 0.75).setOrigin(0).setDepth(91));
  for (let r = 0; r < VR; r++)
    for (let c = 0; c < COLS; c++) {
      const i = (B.stScroll + r) * COLS + c;
      slotBox(GX + c * CW, GY + r * CH, { where: "stash", key: i }, { type: "stash", key: i }, "pocket");
    }
  if (rows > VR) {
    const bx = AX + AW - 7, by = GY - 18, bh = VR * CH - 2;
    add(h.add.rectangle(bx, by, 3, bh, 0x2a1a0e, 1).setOrigin(0).setDepth(93));
    add(h.add.rectangle(bx, by + (bh * B.stScroll) / rows, 3, Math.max(10, (bh * VR) / rows), 0xd0a060, 1).setOrigin(0).setDepth(94));
  }
  B.stashBox = { x: AX + 4, y: GY - 22, w: AW - 8, h: VR * CH + 6, rows, VR };
  // 칸 사이 어디에 놓아도 창고로
  B.hits.push({ x: AX + 4, y: GY - 22, w: AW - 8, h: VR * CH + 6, type: "stash", key: 0 });
  // 단추: 전부 넣기 · 같은 종류 넣기 · 정렬
  const by = GY + VR * CH - 10;
  const move = (pred) => {
    let n = 0;
    for (const it of fr.bag.slice()) if (pred(it)) (bagReplace(fr, it, null), fr.stash.push(it), n++);
    n && (applyLoadout(sc), SND.ui("equip", "buy"));
    B.msg = n ? `창고에 ${n}개 넣음` : "넣을 물건이 없습니다";
    renderBag(h);
  };
  const b1 = Be(h, AX + 8, by, 60, 18, "전부 넣기", () => move(() => !0), { small: !0, depth: 97, style: "green" });
  const kinds = new Set(fr.stash.map((it) => it.id));
  const b2 = Be(h, AX + 71, by, 66, 18, "같은 것 넣기", () => move((it) => kinds.has(it.id)), { small: !0, depth: 97 });
  const RAR = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }, KO = { weapon: 0, armor: 1, skill: 2, magic: 3, rune: 4 };
  const b3 = Be(h, AX + 140, by, 52, 18, "정렬", () => {
    fr.stash.sort((a, b) => (KO[a.kind] ?? 9) - (KO[b.kind] ?? 9) || (RAR[IT.RARITY_OF(b)] ?? 0) - (RAR[IT.RARITY_OF(a)] ?? 0) || IT.gradeOf(b) - IT.gradeOf(a) || String(a.name).localeCompare(String(b.name)));
    applyLoadout(sc);
    R.j.play("click");
    renderBag(h);
  }, { small: !0, depth: 97 });
  B.objs.push(...b1.container, ...b2.container, ...b3.container);
  // 창고 가치 (거점 판매가 합)
  const val = fr.stash.reduce((s, it) => s + sellValue(it), 0);
  add(h.add.image(AX + 16, by + 34, "icon_gold").setDepth(95).setScale(0.8));
  lt(AX + 26, by + 27, `창고 가치 ${val.toLocaleString()}G`, "tiny", "#ffd84a");
  lt(AX + 12, by + 42, "우클릭: 가방 ↔ 창고", "tiny", LIGHT2);
}
// 칸 바탕 그림 (hi: 강조)
function slotKey(style, big, hi, it) {
  if (style.startsWith("alb")) return ALB.slotKey(style, hi, it);
  return style === "pocket" ? (hi ? "inv_pocket_hi" : "inv_pocket") : style === "stone" ? (hi || it ? "inv_stone_hi" : "inv_stone") : big ? (hi ? "inv_socket_big_hi" : "inv_socket_big") : hi ? "inv_socket_hi" : "inv_socket";
}
// 마우스 올리기: 화면 전체를 다시 만들지 않고 칸 강조와 설명 종이만 바꾼다 (렉 원인이었음)
function setHover(h, hv) {
  const B = h.frBag;
  if (!B) return;
  B.hover = hv;
  for (const S of B.slots) {
    const hov = !!(hv?.e && sameEnt(hv.e, S.e));
    S.bg.active && S.bg.setTexture(slotKey(S.style, S.big, S.lock || hov, S.it));
  }
  for (const o of B.det) (h.tweens.killTweensOf(o), o.destroy());
  B.det = [];
  renderDetail(h, ...B.detArgs);
}
function renderDetail(h, PX, PY, PW, PH) {
  if (h.frBag?.alb) return albDetail(h);
  const B = h.frBag, sc = B.sc, fr = sc.fr;
  const { ct, Be } = R;
  const add = (o) => (B.det.push(o), o);
  const it = B.hover?.it;
  if (!it && !(fr.sp > 0) && !B.showStats) return;
  add(h.add.image(PX + PW / 2, PY + PH / 2, PAPER.noteKey(h, PW, PH, 17)).setDepth(92));
  add(h.add.circle(PX + PW / 2, PY + 6, 3, 0xc83a2a).setDepth(95));
  const t = (x, y, s, st, col, o = {}) => add(ct(h, x, y, s, st, col, o).setDepth(95));
  if (!it) {
    const p = sc.player;
    t(PX + 12, PY + 12, `방랑 대장장이  Lv ${sc.build?.level ?? progOf().level}`, "small", INK);
    t(PX + PW - 12, PY + 14, `체력 ${Math.round(p.hp)}/${p.maxHp}`, "tiny", INK2).setOrigin(1, 0);
    t(PX + 12, PY + 28, fr.sp ? `남은 능력치 포인트 ${fr.sp}` : "레벨 업마다 능력치 +1", "tiny", fr.sp ? INK_R : INK2);
    fr.attr = fr.attr ?? { str: 0, vit: 0, int: 0, agi: 0, luk: 0 };
    ATTR.forEach(([k, ko, col, fx], i) => {
      const y = PY + 44 + i * 18;
      t(PX + 12, y, ko, "small", INK);
      t(PX + 44, y, `${fr.attr[k]}`, "small", INK_R);
      t(PX + 62, y + 2, fx(fr.attr[k]), "tiny", INK2, { wordWrap: { width: PW - 92, useAdvancedWrap: !0 } });
      if (fr.sp > 0) {
        const b = Be(h, PX + PW - 28, y - 1, 18, 15, "+", () => addAttr(h, k, 1), { small: !0, depth: 96, style: "green" });
        B.det.push(...b.container);
      }
    });
    return;
  }
  add(h.add.image(PX + 24, PY + 26, itemIcon(sc, it)).setDepth(95).setScale(1.6));
  t(PX + 44, PY + 12, it.name, "small", it.el ? ink2(elCss(it.el)) : parRar(it), { wordWrap: { width: PW - 54, useAdvancedWrap: !0 } });
  t(PX + 44, PY + 28, `${IT.KIND_KO[it.kind]}${it.el ? " · " + IT.elName(it.el) : ""} · ${it.tier === 0 ? (it.relic ? "보스 유물" : "기본") : `${it.catKo ?? ""} ${IT.TIER_KO[it.tier]}`}`, "tiny", INK2);
  add(h.add.rectangle(PX + 10, PY + 42, PW - 20, 1, 0x9a7448).setOrigin(0).setDepth(95));
  let y = PY + 46;
  const line = (s, st = "tiny", col = INK) => {
    const o = t(PX + 12, y, s, st, col, { wordWrap: { width: PW - 24, useAdvancedWrap: !0 } });
    y += o.height + 3;
  };
  line(IT.describe(it));
  it.tier > 0 && line(`재료: ${it.mats.map((m) => IT.BASE[m]?.name ?? m).join(" + ")}`, "tiny", INK2);
  if (it.kind === "skill" || it.kind === "magic") {
    const mana = itemMana(it);
    line(`쿨타임 ${itemCooldown(it).toFixed(1)}초${mana ? ` · 마나 ${mana}` : ""}`, "tiny", "#183f88");
  }
  it.kind === "armor" && line(`방어 ${armorDefense(it)}`, "tiny", "#183f88");
  it.kind === "rune" && line("장착 불가 · 융합 재료 전용", "tiny", INK_R);
  const e = B.hover.e;
  const hint = B.hover.res ? "융합 결과물" : fr.stash && e?.where === "stash" ? "우클릭: 가방으로" : fr.stash && e?.where === "bag" ? "우클릭: 창고로" : e?.where === "eq" ? "우클릭: 해제" : "우클릭: 장착";
  t(PX + PW / 2, y + 4, hint, "tiny", INK2).setOrigin(0.5, 0);
  // 종이를 내용 높이에 맞추고 아래쪽에 붙인다 (게임 화면을 덜 가리게 · 2026-11-28)
  const nh = Math.max(70, Math.min(PH, y + 22 - PY)), dy = PH - nh;
  B.det[0].destroy();
  B.det[0] = h.add.image(PX + PW / 2, PY + nh / 2, PAPER.noteKey(h, PW, nh, 17)).setDepth(92);
  for (const o of B.det) o.y += dy;
}
const ink2 = (css) => SCR.ink(css);
function renderInfo() {}
function hideTip() {}
function showTip() {}
function moveTip() {}
function takeOut(fr, s) {
  // 융합로 결과 자리 (2026-11-29): 다 된 물건은 꺼내 갈 때까지 불 앞에 놓여 있다
  if (s.where === "out") {
    const it = fr.fzOut;
    fr.fzOut = null;
    return it;
  }
  if (s.where === "stash") {
    const it = fr.stashView?.[s.key];
    const i = it ? fr.stash.indexOf(it) : -1;
    i >= 0 && fr.stash.splice(i, 1);
    return it;
  }
  if (s.where === "eq") {
    const it = fr.equip[s.key];
    fr.equip[s.key] = null;
    return it;
  }
  const P = bagSlots(fr);
  const it = P[s.key];
  bagReplace(fr, it, null);
  P[s.key] = null;
  return it;
}
function doFuse(h, result, st) {
  const B = h.frBag;
  const sc = B.sc, fr = sc.fr;
  if (!isStone(st)) return void R.j.play("error");
  if ((st.count = (st.count ?? 1) - 1) <= 0 && fr.bag.includes(st)) {
    const P0 = bagSlots(fr), i0 = P0.indexOf(st);
    bagReplace(fr, st, null);
    i0 >= 0 && (P0[i0] = null);
  }
  const sel = B.sel.filter((s) => s.item);
  // 장착 칸 재료가 있으면 결과물은 그 칸으로
  const eqSlot = sel.find((s) => s.where === "eq" && slotFits(s.key, result))?.key;
  // 가방 인덱스가 큰 것부터 제거
  const P = bagSlots(fr);
  const bagSel = sel.filter((s) => s.where === "bag");
  const firstSlot = bagSel.length ? Math.min(...bagSel.map((s) => s.key)) : -1;
  for (const s of sel.filter((s) => s.where === "eq")) fr.equip[s.key] = null;
  for (const s of bagSel) (bagReplace(fr, s.item, null), (P[s.key] = null));
  // 결과물은 가방·장비로 보내지 않고 융합로 결과 자리에 둔다 (2026-11-29 사용자 요청) — 꺼내 갈 때까지
  sel.some((s) => s.where === "out") && (fr.fzOut = null);
  if (B.opts.fuse) fr.fzOut = result;
  else if (eqSlot) fr.equip[eqSlot] = result;
  else {
    const auto = SLOT_KEYS.find((k) => !fr.equip[k] && slotFits(k, result));
    auto ? (fr.equip[auto] = result) : fr.bag.push(result);
  }
  // 무기·갑옷 칸이 비어도 그대로 (맨주먹 · 맨몸)
  fr.bag = fr.bag.filter((x) => x !== fr.equip.weapon && x !== fr.equip.armor);
  firstSlot >= 0 && fr.bag.includes(result) && !P.includes(result) && (P[firstSlot] = result);
  fr.fused++;
  noteFound(fr, result);
  applyLoadout(sc);
  B.sel = [];
  B.msg = "";
  fusionFx(h, result);
  renderBag(h);
}
function slotFits(k, it) {
  return (k === "weapon" && it.kind === "weapon") || (k === "armor" && it.kind === "armor") || ((k === "s1" || k === "s2" || k === "magic") && (it.kind === "skill" || it.kind === "magic"));
}
function fusionFx(h, it) {
  const c = it.el ? elColor(it.el) : rarityColor(it);
  const cx = h.frBag?.altar?.x ?? R.ot / 2, cy = h.frBag?.altar?.y ?? R.xt / 2;
  h.cameras.main.shake(160, 0.006);
  SND.ui("anvil", "hit", 1.2), R.j.play("magic", 0.5);
  const fl = h.add.rectangle(0, 0, R.ot, R.xt, c, 0.5).setOrigin(0).setDepth(99).setBlendMode(R.zt.BlendModes.ADD);
  h.tweens.add({ targets: fl, alpha: 0, duration: 500, onComplete: () => fl.destroy() });
  for (let i = 0; i < 24; i++) {
    const s = h.add.image(cx, cy, "px1").setTint(i % 3 ? c : 0xffffff).setScale(3).setDepth(99).setBlendMode(R.zt.BlendModes.ADD);
    const a = (i / 24) * Math.PI * 2;
    h.tweens.add({ targets: s, x: cx + Math.cos(a) * rnd(80, 180), y: cy + Math.sin(a) * rnd(60, 140), alpha: 0, scale: 0.5, duration: 700, ease: "Cubic.easeOut", onComplete: () => s.destroy() });
  }
  R.j.play("levelup");
}
function equip(h, s, slot) {
  const B = h.frBag;
  const fr = B.sc.fr;
  const it = takeOut(fr, s);
  const old = fr.equip[slot];
  fr.equip[slot] = it;
  old && fr.bag.push(old);
  applyLoadout(B.sc);
  B.sel = [];
  B.msg = `장착: ${it.name}`;
  R.j.play("buy");
  renderBag(h);
}
function unequip(h, s) {
  const B = h.frBag;
  const fr = B.sc.fr;
  if (fr.bag.length >= fr.bagMax) return;
  const it = takeOut(fr, s);
  it && fr.bag.push(it);
  applyLoadout(B.sc);
  B.sel = [];
  renderBag(h);
}
function sell(h, s) {
  const B = h.frBag;
  const sc = B.sc, fr = sc.fr;
  const it = takeOut(fr, s);
  const g = sellPrice(sc, it);
  bagGold(sc, g);
  B.sel = [];
  B.msg = `${it.name} 판매 +${g}G`;
  R.j.play("coin");
  renderBag(h);
}
// 시험용: 가방 상태를 바꾸고 다시 그린다 (tools 스크린샷)
export const bagDebug = (h, f) => h?.frBag && (f(h.frBag, { quickAction: (e, toForge) => quickAction(h, e, !!toForge), res: () => forgeResult(h.frBag), ent: (e) => entItem(h.frBag.sc.fr, e), fuse: (r, st) => doFuse(h, r, st) }), renderBag(h));
export function bagOpen(h) {
  return !!h.frBag;
}
export function closeBagHud(h) {
  closeBag(h);
}
let PANELS = null;
export function panels() {
  return (PANELS = PANELS ?? makeHubPanels());
}

// ── 허브 상점·장비 관리 ─────────────────────────────
export function panelFrame(P, S, title) {
  return SCR.panelFrame(P, S, title, R);
}
export function makeHubPanels() {
  if (R) return SCR.makeScreens(R, { mkItem, kindOf, itemIcon, albIcon, IT, sd, STARTER, elCss, shopPrice, matCost, hubSellPrice, rarityDeco, BAG_MAX, itemInfo, refresh: (sc) => sc.player?.applyStats?.(hubStats(sc)) });
  return makeHubPanelsOld();
}
function makeHubPanelsOld() {
  const { Ne, it: SAVE, j, q } = R;
  const KO = { weapon: "무기", armor: "방어구", skill: "스킬", magic: "마법" };
  const refresh = (sc) => sc.player?.applyStats?.(hubStats(sc));
  // 상점: 자기 품목만 판다
  class FrShop extends Ne {
    constructor(scene, onClose, kinds, title) {
      super(scene, title, onClose);
      this.kinds = kinds;
      this.tab = 0;
      this.k2 = (e) => {
        if (this.closed || this.kinds.length < 2) return;
        const k = e.key;
        (k === "q" || k === "Q" || k === "ArrowLeft" || k === "e" || k === "E" || k === "ArrowRight") && ((this.tab = (this.tab + 1) % this.kinds.length), (this.sel = 0), j.play("click"), this.render());
      };
      scene.input.keyboard.on("keydown", this.k2);
      this.render();
    }
    close() {
      this.scene.input.keyboard.off("keydown", this.k2);
      super.close();
    }
    list() {
      const k = this.kinds[this.tab];
      return [...STARTER[k], ...(sd().shop ?? []).filter((x) => kindOf(x.key) === k && !STARTER[k].some((y) => y[0] === x.key)).map((x) => [x.key, x.price])];
    }
    count() {
      return this.list().length;
    }
    primary() {
      const [id, price] = this.list()[this.sel];
      const d = sd();
      if (d.owned.includes(id)) return;
      if (!SAVE.spend(price)) return void j.play("error");
      d.owned.push(id);
      const k = kindOf(id);
      if (k === "skill") !d.equip.s1 ? (d.equip.s1 = id) : !d.equip.s2 && (d.equip.s2 = id);
      else if (k === "magic") !d.equip.magic && (d.equip.magic = id);
      SAVE.write();
      j.play("buy");
      refresh(this.scene);
      this.render();
    }
    build() {
      const d = sd();
      if (this.kinds.length > 1)
        this.kinds.forEach((k, i) => this.btn(R.Ot + 10 + i * 60, R.Wt + 26, 56, 16, KO[k], () => ((this.tab = i), (this.sel = 0), this.render()), { style: i === this.tab ? "green" : void 0 }));
      const top = R.Wt + (this.kinds.length > 1 ? 46 : 30);
      const L = this.list();
      L.forEach(([id, price], i) => {
        const b = mkItem(id);
        const own = d.owned.includes(id);
        this.listItem(i, top + i * 27, itemIcon(this.scene, b), b.name, own ? "보유" : `${yt(price)} 골드`, own ? q.text : q.gold, own ? q.textDim : q.gold, own ? "owned" : "buy", () => {});
      });
      const [id, price] = L[Math.min(this.sel, L.length - 1)];
      const it = mkItem(id);
      const b = IT.BASE[id] ?? { ...it, fused: 1 };
      const C = R.Ot + 216, E = R.Wt + 30, W = R.ne - 226;
      this.box(C, E, W, R.Qt - 40);
      this.img(C + 26, E + 24, itemIcon(this.scene, it)).setScale(2);
      this.t(C + 52, E + 8, b.name, "big", it.el ? elCss(it.el) : q.gold);
      this.t(C + 52, E + 26, `${IT.KIND_KO[b.kind]}${it.el ? " · " + IT.elName(it.el) : ""} · ${b.fused ? (it.catKo ?? "") + " · " + IT.TIER_KO[it.tier] + " (탐험에서 발견)" : "기초 아이템"}`, "tiny", b.fused ? "#ffb060" : q.textDim);
      let y = E + 50;
      const tx = (str, st = "small", col = q.text) => {
        const t = this.t(C + 10, y, str, st, col, this.wrap(str, W - 20));
        y += t.height + 4;
      };
      if (b.fused) (tx(IT.describe(it)), tx(`재료: ${it.mats.map((m) => IT.BASE[m]?.name ?? m).join(" + ")}`, "tiny", q.textDim));
      else if (b.kind === "weapon") (tx(`기본 공격: ${b.attack}`), tx(`특수 동작: ${b.special}`), tx(`속도 ${b.speed} · 사거리 ${b.range}`, "tiny", q.textDim));
      else if (b.kind === "skill") (tx(b.desc), tx(`쿨타임 ${b.cd}초 · 피해 ${b.dmg}`, "tiny", "#8ab8ff"));
      else if (b.kind === "magic") (tx(b.desc), tx(`마나 ${b.mana} · 피해 ${b.dmg}`, "tiny", "#8ab8ff"));
      else if (b.kind === "armor") (tx(`방어 ${b.defense}`), tx(b.desc));
      b.fused || tx(`특성: ${(b.traits ?? []).join(", ") || "없음"}`, "tiny", q.textDim);
      y += 6;
      tx("산 장비는 장비 관리소에서 출발 장비로 장착합니다. 거점 융합로에서 다른 아이템과 융합할 수 있습니다.", "tiny", "#ffb060");
      const own = d.owned.includes(id);
      const by = E + R.Qt - 66;
      own ? this.btn(C + 8, by, 170, 22, "보유 중", () => {}, { enabled: !1 }) : this.btn(C + 8, by, 170, 22, `구매 · ${yt(price)} 골드`, () => this.primary(), { style: "green", enabled: SAVE.data.gold >= price });
      this.t(C + 10, by + 26, "", "tiny", q.textDim);
    }
  }
  // 장비 관리소: 보유 장비만 장착
  const SL = [["weapon", "무기", ["weapon"]], ["s1", "Q 칸", ["skill", "magic"]], ["s2", "E 칸", ["skill", "magic"]], ["magic", "R 칸", ["skill", "magic"]], ["armor", "방어구", ["armor"]]];
  class FrLoadout extends Ne {
    constructor(scene, onClose) {
      super(scene, "장비 관리소 · 출발 장비", onClose);
      this.pickSel = 0;
      this.render();
    }
    count() {
      return SL.length;
    }
    options() {
      const d = sd();
      const [key, , kinds] = SL[this.sel];
      const opt = d.owned.filter((id) => kinds.includes(kindOf(id)));
      return key === "weapon" || key === "armor" ? opt : [null, ...opt];
    }
    primary() {
      const o = this.options();
      if (!o.length) return;
      this.pickSel = (this.pickSel + 1) % o.length;
      this.equip(o[this.pickSel]);
    }
    equip(id) {
      const d = sd();
      const key = SL[this.sel][0];
      if (id && (key === "s1" || key === "s2" || key === "magic")) for (const k of ["s1", "s2", "magic"]) k !== key && d.equip[k] === id && (d.equip[k] = null);
      d.equip[key] = id;
      SAVE.write();
      j.play("buy");
      refresh(this.scene);
      this.render();
    }
    build() {
      const d = sd();
      SL.forEach(([key, ko], i) => {
        const id = d.equip[key];
        const it = id ? mkItem(id) : null;
        this.listItem(i, R.Wt + 30 + i * 27, it ? itemIcon(this.scene, it) : "icon_lock", ko, it ? it.name : "비어 있음", q.text, it ? q.gold : q.textDim, "owned", () => (this.pickSel = 0));
      });
      const C = R.Ot + 216, E = R.Wt + 30, W = R.ne - 226;
      this.box(C, E, W, R.Qt - 40);
      const [key, ko] = SL[this.sel];
      this.t(C + 10, E + 6, `${ko} — 보유한 장비`, "big", q.gold);
      const o = this.options();
      o.forEach((id, i) => {
        const x = C + 10 + (i % 6) * 62, y = E + 32 + Math.floor(i / 6) * 58;
        const on = d.equip[key] === id;
        const box = this.box(x, y, 56, 52, on ? "ui_inner_sel" : "ui_inner").setInteractive({ useHandCursor: !0 });
        box.on("pointerdown", () => this.equip(id));
        if (id) {
          const it = mkItem(id);
          this.img(x + 28, y + 18, itemIcon(this.scene, it)).setScale(1.4);
          this.t(x + 28, y + 36, it.name, "tiny", on ? q.gold : q.text).setOrigin(0.5, 0);
        } else this.t(x + 28, y + 20, "해제", "small", q.textDim).setOrigin(0.5, 0);
      });
      o.length || this.t(C + 10, E + 36, "보유한 장비가 없습니다. 상점에서 구매하세요.", "small", q.textDim);
      this.t(C + 10, E + R.Qt - 58, "", "tiny", q.textDim);
    }
  }
  return { FrShop, FrLoadout };
}

export const compEl = (a, b) => (a === b ? a : IT.compOf(a, b));

export const regionFx = (sc, reg) => (ATMO.regionFx(sc, reg), LOOK.region(sc, reg));
export const parallax = (sc, C) => (ATMO.parallax(sc, C, Math.max(0, R.OREF - R.xt - sc.cameras.main.scrollY)), DEPTH.update(sc));
// 무리 크기
export function packSize(def, rng) {
  const t = def?.frType;
  if (t === "돌진") return rng.int(2, 3);
  if (t === "공중") return rng.chance(0.55) ? rng.int(2, 3) : 1;
  if (t === "근접") return rng.chance(0.4) ? 2 : 1;
  if (t === "원거리") return rng.chance(0.25) ? 2 : 1;
  return 1;
}
export const hubFx = (sc, gy, w) => ATMO.hubFx(sc, gy, w);
export const buildHub = (sc, gy) => HUB4.buildHub(sc, { ...R, HUBW: HUB4.HUB_W }, gy);
export const hubParallax = (sc, h2) => HUB4.hubParallax(sc, h2);
// 타이틀 (거점 마을 배경 · 단조 로고 · 철판 메뉴)
export const buildTitle = (sc, o) => T2.buildTitle(sc, { buildHub, hubParallax, HUB_W: HUB4.HUB_W }, o);
export const titleUpdate = (sc) => T2.titleUpdate(sc, { hubParallax });

export const _IT = IT;
export const _interp = interp;

export function bootLate(scene) {
  PAPER.installPaper(R.zt);
  UI.makeUiTextures(scene, R.ht, R.lt);
  const sizeOf = (k, base) => {
    const key = `${k}_${base}`;
    if (!scene.textures.exists(key)) return [0, 0];
    const f = scene.textures.get(key).get(0);
    return [f.width, f.height];
  };
  makeMobs(scene, R.ht, R.Et, R.Os, R.Mi, sizeOf, R.frTint);
  PROPS.remakeDecor(scene);
  PROPS.remakeChests(scene);
  FOES.bootFoeArt(scene);
  HUBART.makeHubArt(scene, R.ht, R.lt);
  HUBART.makeEmblem(scene, R.ht, R.lt);
  for (const w of R.ce) R.lt(scene, `w_${w.id}`, HUBART.polishWeapon(R.fn(w)));
  const NPC = {
    // 바이킹 마을 사람들 (char.js: hair · beard · fur · shoulder)
    npc_smith: { body: 0x6a4a32, trim: 0x3a2418, dark: 0x3a3030, helm: "bandana", cape: 0x5a3a24, hair: "black", beard: 2, shoulder: "pad" },
    npc_armorer: { body: 0x646a74, trim: 0x4a5060, dark: 0x34343e, helm: "helm", cape: 0x34405a, hair: "black", beard: 2, shoulder: "plate" },
    npc_trainer: { body: 0x9a3a2a, trim: 0x3a2418, dark: 0x4a3a22, helm: "horns", cape: 0x6a4a2a, hair: "red", beard: 2, shoulder: "fur" },
    npc_mage: { body: 0x4a4a7a, trim: 0xd8b040, dark: 0x2a2a3a, helm: "hood", glow: 0xa0e0ff, cape: 0x2a2a4a, hair: "grey", beard: 2, skirt: !0 },
    npc_quarter: { body: 0x3a7a5a, trim: 0xe0c070, dark: 0x2a3a30, helm: "bandana", cape: 0x8a7a5a, hair: "blond", beard: 1 },
    npc_scribe: { body: 0xb0a080, trim: 0x6a4a2a, dark: 0x5a4a3a, helm: "none", skirt: !0, cape: 0x8a6a4a, hair: "blond", beard: 0, braid: !0 },
    // 판매소 상인 (2026-11-29): 짙은 포도주색 겉옷 · 금테 · 모피 어깨 · 회색 수염
    npc_trader: { body: 0x6a2a3a, trim: 0xd8b040, dark: 0x3a1a22, helm: "none", cape: 0x4a2a1a, hair: "grey", beard: 2, shoulder: "fur" },
  };
  for (const [k, look] of Object.entries({ ...NPC, ...GH.LOOKS })) makeNpc(scene, R.ht, R.Et, R.As, k, look);
}
export function titleFx(scene) {
  HUBART.titleFx(scene, R);
}
export function tiles(scene, reg, key) {
  const theme = reg.theme ?? reg.id;
  R.Et(scene, key, makeTiles(R.ht, theme, reg.pal), 16, 16);
  return !0;
}

// ── 발견한 아이템 → 상점 등록 ───────────────────────
// 저장 키: 기본 아이템은 "W02", 등급이 있으면 "W02@3". 융합품은 "id|속성|단계(@등급)"
const itemKey = (it) => {
  if (isStone(it)) return `STONE*${it.count ?? 1}`;
  if (LT.isLoot(it)) return LT.lootKey(it);
  const g = IT.gradeOf(it);
  const k = it.tier === 0 ? it.id : `${it.id}|${it.el ?? "-"}|${it.tier}`;
  return g > 1 ? `${k}@${g}` : k;
};
const snapItem = (it) => {
  const o = {};
  for (const [k, v] of Object.entries(it)) k[0] !== "_" && k !== "uid" && (o[k] = v);
  return JSON.parse(JSON.stringify(o));
};
// 저장 키(기본 id 또는 융합 키) → 아이템
export function mkItem(id) {
  if (!id) return null;
  if (String(id).startsWith("STONE")) return mkStone(Number(String(id).split("*")[1]) || 1);
  if (String(id).startsWith("LT:")) return LT.lootFromKey(id);
  const [bid, gs] = String(id).split("@");
  if (IT.BASE[bid]) return IT.makeBase(bid, Number(gs) || 1);
  const sv = sd().items?.[id];
  if (!sv) return null;
  const it = { ...JSON.parse(JSON.stringify(sv)), uid: `sv_${id.replace(/[^\w]/g, "_")}` };
  it.name = IT.stripGrade(it.name);
  return it;
}
const kindOf = (id) => (String(id ?? "").startsWith("STONE") ? "stone" : String(id ?? "").startsWith("LT:") ? "loot" : id ? IT.BASE[String(id).split("@")[0]]?.kind ?? sd().items?.[id]?.kind ?? null : null);
function noteFound(fr, it) {
  if (!it || it.kind === "rune" || isStone(it) || LT.isLoot(it)) return;
  fr.foundList = fr.foundList ?? {};
  fr.foundList[itemKey(it)] = it;
}
export function snapFound(scene) {
  const fr = scene.fr;
  if (!fr || !scene.run) return;
  for (const k of SLOT_KEYS) noteFound(fr, fr.equip[k]);
  scene.run.frFound = Object.entries(fr.foundList ?? {}).map(([key, it]) => ({ key, item: snapItem(it) }));
}
const UNLOCK_PRICE = (it) => (it.tier >= 3 ? 1200 : it.tier === 2 ? 700 : it.tier === 1 ? 420 : 220);

// ── 상점 값·창고 ────────────────────────────────────
const FREE_KEYS = new Set(Object.values(STARTER).flat().filter((x) => x[1] === 0).map((x) => x[0]));
// 기본 아이템의 Ⅰ 등급 값
function basePrice(id) {
  for (const L of Object.values(STARTER)) for (const [k, p] of L) if (k === id) return p || 100;
  const sh = (sd().shop ?? []).find((x) => x.key === id);
  return sh ? sh.price : 220;
}
// 마법은 상점에서 아주 비싸다 (×20, 2026-11-29)
export const shopPrice = (id, g) => Math.round(basePrice(id) * IT.GRADE_PRICE[g] * (IT.BASE[id]?.kind === "magic" ? 20 : 1));
// 등급 g를 사는 데 드는 재료 {mat, n}
export const matCost = (g) => null; // 재료는 뺐다
// 거점 창고에서 팔 때 값 (산 값의 30%)
export function hubSellPrice(key) {
  return sellValue(mkItem(key));
}
function itemPrice(it) {
  if (!it || (!isStone(it) && !LT.isLoot(it) && FREE_KEYS.has(itemKey(it)))) return 0;
  if (isStone(it)) return 25 * (it.count ?? 1);
  if (LT.isLoot(it)) return LT.lootValue(it);
  const g = IT.gradeOf(it);
  return it.tier === 0 ? Math.round(shopPrice(it.id, g) * 0.2) : Math.round(UNLOCK_PRICE(it) * IT.GRADE_PRICE[g] * 0.3);
}
function stash(d, it) {
  const key = itemKey(it);
  if (it.tier !== 0) (d.items = d.items ?? {}), (d.items[key] = snapItem(it));
  FREE_KEYS.has(key) || d.owned.push(key);
  return key;
}

// 길드: 기한 · 던전 · 범람 · 경쟁자 · 내기 · 죽은 자리 짐
function guildSortie(sc, d, safe, out) {
  const g = GU.state(d), z = zoneOfPlayer(sc), b = g.bet;
  if (b) {
    const win = safe && b.have >= b.n;
    win && ((R.it.data.gold = (R.it.data.gold ?? 0) + Math.round(b.stake * 2.4)), GU.addTrust(g, "barkeep", 2));
    GU.log(g, win ? `내기에 이김, ${b.name}` : `내기에 짐, ${b.name}`);
    g.bet = null;
  }
  GU.endSortie(g, { safe: !!safe, zid: z?.kind === "dungeon" ? ZN.zoneOfPocket(z)?.id : z?.id, items: out.items.map((x) => x.key).filter((k) => k && !String(k).startsWith("STONE")) });
}
// ── 탐험 끝: 살아서 돌아오면 전부 창고로, 쓰러지면 전부 잃는다 ─────
export function settleLoot(sc, safe) {
  const fr = sc.fr;
  if (!fr || fr.settled || !sc.run) return;
  fr.settled = 1;
  sc.frDuel || (sd().snap = null);
  saveProg(sc);
  if (sc.frDuel) return;
  const d = sd();
  const items = [...SLOT_KEYS.map((k) => [k, fr.equip[k]]), ...fr.bag.map((it) => [null, it])].filter(([, it]) => it);
  const out = { safe: !!safe, items: [], mats: { ...(fr.mats ?? {}) }, runeGold: 0, newShop: [] };
  if (safe) {
    for (const k of SLOT_KEYS) d.equip[k] = null;
    d.bag = [];
    for (const [slot, it] of items) {
      // 가방 물건은 가방에 그대로 (알비온식, 2026-11-28) — 장착한 물건만 창고·장착으로
      if (!slot) {
        const key = bagKeyOf(d, it);
        d.bag.length < BAG_MAX ? d.bag.push(key) : stash(d, it);
        out.items.push({ key, item: snapItem(it) });
        if (it.tier === 0 && !it.relic && !isStone(it) && !FREE_KEYS.has(it.id) && !Object.values(STARTER).flat().some((x) => x[0] === it.id) && !(d.shop ?? []).some((x) => x.key === it.id)) {
          (d.shop = d.shop ?? []).push({ key: it.id, price: UNLOCK_PRICE(it) });
          out.newShop.push(it.id);
        }
        continue;
      }
      const key = stash(d, it);
      slot && (d.equip[slot] = key);
      FREE_KEYS.has(key) || out.items.push({ key, item: snapItem(it) });
      // 처음 가져온 기본 아이템은 상점에도 들어온다
      if (it.tier === 0 && !it.relic && !FREE_KEYS.has(it.id) && !Object.values(STARTER).flat().some((x) => x[0] === it.id) && !(d.shop ?? []).some((x) => x.key === it.id)) {
        (d.shop = d.shop ?? []).push({ key: it.id, price: UNLOCK_PRICE(it) });
        out.newShop.push(it.id);
      }
    }
    // 귀환해도 기본템을 채워 주지 않는다 (2026-11-30)
    d.mats = d.mats ?? {};
    for (const [m, n] of Object.entries(out.mats)) d.mats[m] = (d.mats[m] ?? 0) + n;
    sc.run.gold += out.runeGold;
  } else {
    for (const [, it] of items) FREE_KEYS.has(itemKey(it)) || out.items.push({ key: itemKey(it), item: snapItem(it) });
    for (const k of SLOT_KEYS) d.equip[k] && !FREE_KEYS.has(d.equip[k]) && !d.owned.includes(d.equip[k]) && (d.equip[k] = null);
  }
  guildSortie(sc, d, safe, out);
  sc.run.frLoot = out;
  sc.run.frZoneName = zoneOfPlayer(sc)?.name;
  sc.run.frDeath = safe ? null : deathSummary(sc);
  R.it.write();
}

// ── 알비온식 사망 화면 (2026-11-28 · 탐험 일지 대신) ─────────
//   맞을 때마다 피해 출처를 기록해 두고(최근 15초), 쓰러지면: 쓰러뜨린 상대 · 받은 피해 내역 · 잃은 것 · 거점에서 다시 일어나기
const DMG_WIN = 15000;
const EL_SRC = { fire: "불길", poison: "독", ice: "냉기", lightning: "번개", water: "물", phys: "함정", dark: "어둠", holy: "빛" };
export function noteHurt(sc, S, dmg) {
  if (!sc?.time) return;
  const a = S?.attacker, now = sc.time.now;
  const name = a?.def?.name ?? (S?.boss ? "보스" : EL_SRC[S?.element] ?? "알 수 없는 것");
  const log = (sc.frDmgLog ??= []);
  log.push({ t: now, name, dmg, el: S?.element ?? "phys", tex: a?.sprite?.texture?.key ?? null, elite: !!a?.isElite });
  while (log.length && now - log[0].t > DMG_WIN) log.shift();
}
function deathSummary(sc) {
  const log = sc.frDmgLog ?? [], now = sc.time?.now ?? 0;
  const recent = log.filter((e) => now - e.t <= DMG_WIN);
  const by = new Map();
  for (const e of recent) {
    const g = by.get(e.name) ?? { name: e.name, dmg: 0, hits: 0, tex: e.tex, el: e.el, elite: e.elite };
    g.dmg += e.dmg;
    g.hits++;
    e.tex && (g.tex = e.tex);
    by.set(e.name, g);
  }
  const rows = [...by.values()].sort((a, b) => b.dmg - a.dmg);
  const last = sc.frDeathCause ? { name: sc.frDeathCause.name, tex: null } : recent[recent.length - 1] ?? null;
  return { rows: rows.slice(0, 6), total: rows.reduce((s, r) => s + r.dmg, 0), killer: last ? { name: last.name, tex: last.tex, elite: !!last.elite } : null };
}
export function deathScreen(scene, T) {
  const D = T?.frDeath;
  if (!D || T.abandoned) return !1;
  const { ct, Be, ot: W, xt: H } = R;
  scene.frPicked = !0; // 잃은 것은 이 화면에서 보여 준다
  const A = (o) => o;
  // 바탕: 어두운 잿빛 + 붉은 가장자리
  A(scene.add.rectangle(0, 0, W, H, 0x0a0809, 1).setOrigin(0));
  const vg = scene.add.graphics();
  for (let i = 0; i < 18; i++) {
    const a = 0.05 * (1 - i / 18);
    vg.fillStyle(0x6a0a0a, a).fillRect(0, i * 5, W, 5).fillRect(0, H - (i + 1) * 5, W, 5).fillRect(i * 6, 0, 6, H).fillRect(W - (i + 1) * 6, 0, 6, H);
  }
  for (let i = 0; i < 40; i++) scene.add.rectangle(Math.random() * W, Math.random() * H, 1, 1, 0xb0a090, 0.15 + Math.random() * 0.2);
  // 제목 "쓰러졌다"는 띄우지 않는다 (2026-11-29) — 어디서 · 누구에게만
  ct(scene, W / 2, 58, `${T.frZoneName ?? "어딘가"}  ·  ${D.killer ? `${D.killer.name}에게` : "알 수 없는 이유로"}`, "small", "#c8b8a8", { stroke: "#0a0606", strokeThickness: 3 }).setOrigin(0.5, 0);
  // 패널 틀
  const panel = (x, y, w, h, title) => {
    const g = scene.add.graphics();
    g.fillStyle(0x16100c, 0.92).fillRect(x, y, w, h);
    g.lineStyle(2, 0x6a4a28, 1).strokeRect(x, y, w, h);
    g.lineStyle(1, 0x2a1a10, 1).strokeRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle(0x6a4a28, 1).fillRect(x + 10, y + 20, w - 20, 1);
    ct(scene, x + 10, y + 6, title, "tiny", "#e8c890", { stroke: "#0a0604", strokeThickness: 2 });
  };
  // 왼쪽: 쓰러뜨린 상대
  const KX = 36, KY = 82, KW = 196, KH = 196;
  panel(KX, KY, KW, KH, "쓰러뜨린 상대");
  const k = D.killer;
  if (k?.tex && scene.textures.exists(k.tex)) {
    const glow = scene.add.image(KX + KW / 2, KY + 104, "vx_glow").setTint(0xa02020).setBlendMode(R.zt.BlendModes.ADD).setScale(2.6).setAlpha(0.45);
    void glow;
    const im = scene.add.image(KX + KW / 2, KY + 150, k.tex, 0).setOrigin(0.5, 1);
    im.setScale(Math.min(3, 110 / Math.max(im.height, 1), 150 / Math.max(im.width, 1)));
  } else ct(scene, KX + KW / 2, KY + 90, k?.name === "익사" ? "물속에서 숨이 막혔다" : "…", "body", "#8a7a6a").setOrigin(0.5);
  ct(scene, KX + KW / 2, KY + 160, k?.name ?? "알 수 없음", "big", k?.elite ? "#ffb060" : "#f0e0c8", { stroke: "#0a0604", strokeThickness: 4 }).setOrigin(0.5, 0);
  k?.elite && ct(scene, KX + KW / 2, KY + 180, "정예", "tiny", "#ffb060").setOrigin(0.5, 0);
  // 오른쪽: 받은 피해 (마지막 15초)
  const PX = 248, PY = 82, PW = 356, PH = 196;
  panel(PX, PY, PW, PH, `받은 피해 · 마지막 15초 · 합계 ${Math.round(D.total).toLocaleString()}`);
  const max = Math.max(1, ...D.rows.map((r) => r.dmg));
  D.rows.forEach((r, i) => {
    const y = PY + 32 + i * 26;
    const pct = D.total ? Math.round((r.dmg / D.total) * 100) : 0;
    ct(scene, PX + 12, y, r.name, "small", r.elite ? "#ffb060" : "#e8dcc8");
    ct(scene, PX + PW - 12, y, `${Math.round(r.dmg).toLocaleString()}  ·  ${pct}%`, "tiny", "#c8b8a8").setOrigin(1, 0);
    scene.add.rectangle(PX + 12, y + 15, PW - 24, 5, 0x2a1a14).setOrigin(0);
    const bar = scene.add.rectangle(PX + 12, y + 15, 1, 5, i === 0 ? 0xc83a2a : 0x9a5a3a).setOrigin(0);
    scene.tweens.add({ targets: bar, width: Math.max(2, ((PW - 24) * r.dmg) / max), duration: 500, delay: 200 + i * 80 });
  });
  D.rows.length || ct(scene, PX + PW / 2, PY + 90, "기록된 피해가 없다", "small", "#8a7a6a").setOrigin(0.5);
  // 아래: 잃은 것
  const lost = (T.frLoot?.items ?? []).slice(0, 14);
  ct(scene, 36, 292, lost.length ? `잃은 것 ${T.frLoot.items.length}개` : "잃은 것 없음", "small", "#e8c890");
  lost.forEach((o, i) => {
    const x = 52 + i * 30, y = 326;
    scene.add.rectangle(x, y, 26, 26, 0x1a1210).setStrokeStyle(1, 0x5a3a20);
    try {
      const it = mkItem(o.key) ?? o.item;
      it && scene.add.image(x, y, itemIcon(scene, it)).setScale(0.95).setAlpha(0.75);
      it && scene.add.line(0, 0, x - 11, y - 11, x + 11, y + 11, 0xc83a2a, 0.8).setOrigin(0);
    } catch {}
  });
  const go = () => scene.leaving || scene.leave();
  const b = Be(scene, W - 196, 300, 170, 30, "거점에서 다시 일어나기", go, { style: "green" });
  void b;
  ct(scene, W - 111, 334, "Enter · Space", "tiny", "#8a7a6a").setOrigin(0.5, 0);
  scene.input.keyboard.once("keydown-ENTER", go);
  scene.input.keyboard.once("keydown-SPACE", go);
  return !0;
}

// 결과 화면: 가져온 것 / 잃은 것
export function resultPick(scene, result, done) {
  const L = result?.frLoot;
  if (!L) return !1;
  const matN = Object.values(L.mats).reduce((s, n) => s + n, 0);
  if (!L.items.length && !matN && !L.stones && L.safe) return !1;
  scene.frPicking = !0;
  const { ct, Ce, Be, q, ot, xt } = R;
  const objs = [];
  const add = (o) => (objs.push(o), o);
  const W = 520, H = 270, X = (ot - W) / 2, Y = (xt - H) / 2;
  const finish = () => {
    for (const o of objs) o.destroy();
    scene.frPicking = !1;
    done();
  };
  add(scene.add.rectangle(0, 0, ot, xt, 0x05040a, 0.8).setOrigin(0).setDepth(200).setInteractive());
  add(Ce(scene, X, Y, W, H, "ui_panel_gold").setDepth(201));
  add(ct(scene, X + 18, Y + 10, L.safe ? "무사히 가져온 것" : "쓰러진 자리에 남은 것", "big", L.safe ? q.text : "#c83a2a").setDepth(202));
  add(ct(scene, X + W - 18, Y + 14, L.safe ? "모두 창고에 넣었다" : "이번 탐험에 들고 간 것은 모두 잃었다", "tiny", q.textDim).setOrigin(1, 0).setDepth(202));
  add(scene.add.rectangle(X + 14, Y + 32, W - 28, 1, 0x7a5434).setOrigin(0).setDepth(202));
  add(scene.add.nineslice(X + 14, Y + 40, "ui_parch_dark", void 0, W - 28, 150, 6, 6, 6, 6).setOrigin(0).setDepth(202));
  const list = L.items.slice(0, 27);
  list.forEach((x, i) => {
    const bx = X + 24 + (i % 9) * 54, by = Y + 48 + Math.floor(i / 9) * 46;
    const it = { ...x.item, uid: `sv_${x.key.replace(/[^\w]/g, "_")}` };
    add(scene.add.nineslice(bx, by, "ui_inner", void 0, 42, 42, 4, 4, 4, 4).setOrigin(0).setDepth(203));
    const ic = add(scene.add.image(bx + 21, by + 20, itemIcon(scene, it)).setDepth(204).setScale(1.5));
    L.safe || ic.setTint(0x806060);
    const g = IT.gradeOf(it);
    g > 1 && add(ct(scene, bx + 38, by + 28, IT.GRADE_ROMAN[g], "tiny", IT.GRADE_CSS[g], { stroke: "#140e18", strokeThickness: 2 }).setOrigin(1, 0).setDepth(205));
    x.sold && add(ct(scene, bx + 21, by + 2, "판매", "tiny", "#ffe08a", { stroke: "#140e18", strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(205));
  });
  list.length || add(ct(scene, X + W / 2, Y + 104, L.safe ? "장비 말고는 가져온 것이 없다" : "잃은 장비 없음 (기본 장비뿐)", "small", q.textDim).setOrigin(0.5, 0).setDepth(203));
  let my = Y + 198;
  const ms = IT.MAT_LIST.filter((m) => L.mats[m.id]).map((m) => `${m.name} ×${L.mats[m.id]}`).join("  ·  ");
  const extra = [];
  L.stones && extra.push(`융합석 +${L.stones}`);
  L.runeGold && extra.push(`각인 판매 +${L.runeGold}G`);
  L.newShop.length && extra.push(`상점에 새 물건 ${L.newShop.length}종`);
  L.safe || extra.push("벌어 둔 골드도 모두 잃었다");
  extra.length && add(ct(scene, X + 20, my, extra.join("  ·  "), "tiny", L.safe ? q.gold : "#ff8a7a").setDepth(203));
  const b1 = Be(scene, X + W - 112, Y + H - 36, 96, 24, "확인", finish, { style: "green", depth: 205 });
  objs.push(...b1.container);
  return !0;
}

// ── 스탯 ─────────────────────────────────────────────
export const ATTR = [
  ["str", "힘", "#ff8a60", (n) => `공격력 +${n * 4}%`],
  ["vit", "체력", "#ff6070", (n) => `최대 체력 +${n * 6}% · 방어 +${n * 2}`],
  ["int", "지능", "#8ab8ff", (n) => `마법 피해 +${n * 6}% · 마나 +${n * 6}`],
  ["agi", "민첩", "#90ffc0", (n) => `공격 속도 +${n * 3}% · 이동 +${n * 2}%`],
  ["luk", "행운", "#ffd84a", (n) => `치명타 +${(n * 1.5).toFixed(1)}% · 치명 피해 +${n * 4}%`],
];
const SP_PER_LV = 1;
// 레벨 · 경험치 · 능력치는 저장에 남는다 (2026-12-01 · 귀환하거나 쓰러져도 그대로)
export function progOf() {
  const d = sd(), p = (d.prog ??= { level: 1, xp: 0, sp: 0, attr: {} });
  p.attr = { str: 0, vit: 0, int: 0, agi: 0, luk: 0, ...p.attr };
  return p;
}
export function loadProg(sc) {
  const p = progOf();
  (sc.build.level = p.level), (sc.build.xp = p.xp);
}
export function saveProg(sc) {
  const p = progOf(), fr = sc.fr, b = sc.build;
  if (!fr) return;
  (p.attr = { ...fr.attr }), (p.sp = (fr.sp ?? 0) + (b ? b.pending * SP_PER_LV : 0));
  b && ((p.level = b.level), (p.xp = b.xp));
  R.it.touch();
}
export function levelPoints(sc, n) {
  const fr = sc.fr;
  if (!fr) return;
  fr.sp = (fr.sp ?? 0) + SP_PER_LV * n;
  const p = sc.player;
  sc.fx.burst("rise", p.cx, p.cy, 24, 0xffd84a);
  saveProg(sc);
  R.j.play("levelup");
}
function addAttr(h, k, n) {
  const B = h.frBag;
  const fr = B.sc.fr;
  n = Math.min(n, fr.sp ?? 0);
  if (n <= 0) return void R.j.play("error");
  fr.attr[k] += n;
  fr.sp -= n;
  saveProg(B.sc);
  const p = B.sc.player, hp0 = p.maxHp;
  applyLoadout(B.sc);
  p.maxHp > hp0 && (p.hp += p.maxHp - hp0);
  R.j.play("buy");
  renderBag(h);
}

// ── 막기 (↓ 유지, 막기 가능한 방어구가 있을 때만) ───────
// 누른 직후 0.22초 안에 막으면 완벽한 막기: 피해 0 + 공격자 기절. 그 뒤로는 정면 피해 감소.
function shieldTex(sc) {
  if (sc.textures.exists("fr_guard_shield")) return;
  const c = document.createElement("canvas");
  c.width = 14;
  c.height = 20;
  const g = c.getContext("2d");
  const P = [[1, 1], [13, 1], [13, 10], [7, 19], [1, 10]];
  const path = (inset) => {
    g.beginPath();
    P.forEach(([x, y], i) => {
      const xx = x + (x < 7 ? inset : x > 7 ? -inset : 0), yy = y + (y < 10 ? inset : -inset);
      i ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
    });
    g.closePath();
  };
  g.fillStyle = "#2a2230"; path(0); g.fill();
  g.fillStyle = "#c89a40"; path(1); g.fill();
  g.fillStyle = "#7a8296"; path(2); g.fill();
  g.fillStyle = "#a8b0c4"; g.fillRect(3, 3, 4, 6);
  g.fillStyle = "#e0b850"; g.fillRect(6, 4, 2, 10); g.fillRect(4, 7, 6, 2);
  g.fillStyle = "#ffffff"; g.fillRect(3, 3, 1, 3);
  sc.textures.addCanvas("fr_guard_shield", c);
}
export function guard(sc, held, pressed) {
  const fr = sc.fr, p = sc.player;
  if (!fr || !p) return !1;
  const can = !!fr.afx?.block;
  if (pressed && !can && !p.dead && (fr.guardWarn ?? 0) < Date.now()) {
    fr.guardWarn = Date.now() + 1500;
    sc.fx.text(p.cx, p.body.y - 36, "막기 가능한 방어구가 없습니다", "#a0a0b0");
  }
  held = held && can && !p.dead && !sc.dying && !sc.hud?.()?.modalOpen;
  if (held && !fr.guard) {
    shieldTex(sc);
    const s = sc.add.image(p.cx, p.cy, "fr_guard_shield").setDepth(32).setOrigin(0.5, 0.55);
    const gl = sc.add.image(p.cx, p.cy, "vx_glow").setTint(0xfff0b0).setBlendMode(R.zt.BlendModes.ADD).setDepth(31).setScale(0.45, 0.7).setAlpha(0);
    fr.guard = { t0: Date.now(), s, gl, raise: 0, kick: 0 };
    sc.fx.burst("spark", p.cx + p.facing * 10, p.cy, 5, 0xffe0a0);
    R.j.play("block", 0.5);
  } else if (!held && fr.guard) {
    const G = fr.guard;
    sc.tweens.add({ targets: [G.s, G.gl], alpha: 0, duration: 90, onComplete: () => (G.s.destroy(), G.gl.destroy()) });
    fr.guard = null;
  }
  const G = fr.guard;
  if (G) {
    const perfect = Date.now() - G.t0 < 220;
    G.raise = Math.min(1, G.raise + 0.25);
    G.kick = Math.max(0, G.kick - 0.12);
    // 방패를 들어 올리는 동작: 아래에서 앞으로 올라와 몸 앞에 고정, 맞으면 뒤로 밀렸다 돌아옴
    const x = p.cx + p.facing * (6 + 6 * G.raise - G.kick * 5), y = p.cy + 6 - 7 * G.raise + G.kick * 1.5;
    G.s.setPosition(x, y).setFlipX(p.facing < 0).setAngle(p.facing * (1 - G.raise) * 40 - p.facing * G.kick * 12).setScale(1 + G.kick * 0.15);
    G.gl.setPosition(x, y).setAlpha(perfect ? 0.6 : G.kick * 0.6);
    p.body.vx *= (fr.afx?.block ?? 0) >= 0.9 ? 0 : 0.8;
    p.weapons?.ws && (p.weapons.ws.alpha = 0.25);
    for (const q of sc.projectiles.list)
      q.active && q.owner === "enemy" && Math.abs(q.x - x) < 14 && Math.abs(q.y - y) < 22 && Math.sign(q.x - p.cx) === p.facing &&
        (sc.projectiles.kill(q), guardImpact(sc, x, y), perfect && guardPerfect(sc, null));
  } else p.weapons?.ws && p.weapons.ws.alpha < 1 && (p.weapons.ws.alpha = 1);
  return !!G;
}
function guardImpact(sc, x, y) {
  const G = sc.fr.guard;
  G && (G.kick = 1);
  sc.fx.burst("spark", x + sc.player.facing * 4, y, 10, 0xffe0a0);
  sc.fx.anim("hitspark", x + sc.player.facing * 4, y, { scale: 1.2, tint: 0xfff0c0 });
  sc.player.body.vx -= sc.player.facing * 60;
  R.j.play("block");
}
function guardPerfect(sc, at) {
  const p = sc.player;
  sc.fx.text(p.cx, p.body.y - 40, "완벽한 막기!", "#fff4a0");
  sc.fx.burst("spark", p.cx + p.facing * 12, p.cy, 18, 0xfff4a0);
  sc.cameras.main.flash(80, 255, 250, 210);
  sc.fx.stop?.(0.08);
  if (at && !at.dead) {
    at.statuses.apply({ type: "stun", chance: 1, dur: 1.2 }, 0);
    at.kind !== "boss" && (at.body.vx = p.facing * 260);
  }
  p.iframes = Math.max(p.iframes, 0.25);
}
function guardHurt(sc, player, S, C) {
  const G = sc.fr?.guard;
  if (!G || C <= 0) return C;
  const at = S?.attacker;
  const fromX = at ? at.body.x : S?.x;
  const front = fromX === void 0 ? !S?.dir || player.facing === -S.dir : Math.sign(fromX - player.cx) === player.facing || Math.abs(fromX - player.cx) < 6;
  if (!front) return C;
  guardImpact(sc, G.s.x, G.s.y);
  if (Date.now() - G.t0 < 220) {
    guardPerfect(sc, at);
    R.j.play("crit");
    return 0;
  }
  const fx = sc.fr.afx ?? {};
  fx.blockStun && at && !at.dead && at.statuses.apply({ type: "stun", chance: 1, dur: 0.8 }, 0);
  return C * (1 - Math.min(0.9, Math.max(0.6, fx.block ?? 0.6)));
}

// ── 충전 공격 (좌클릭 유지 → 놓으면 강타) ───────────
// 설명에 "충전"이 있는 무기만. 짧게 누르면 평소 공격, 0.2초 넘게 누르면 충전.
function chargeInfo(w) {
  if (!w) return null;
  const prim = w.tier === 0 ? w.id : w.primary;
  const b = IT.BASE[prim] ?? {};
  const txt = [w.desc, b.desc, b.attack, b.special, ...(w.mats ?? []).map((m) => IT.BASE[m]?.desc)].join(" ");
  if (!/충전/.test(txt)) return null;
  const arch = IT.weaponArch(prim)[0];
  const mx = txt.match(/최대(?: 충전)?(?: 일격이)? (\d+)%/) ?? txt.match(/충전[^.]*?\((\d+)%\)/) ?? txt.match(/충전 시[^.]*?\((\d+)%\)/);
  const ranged = arch === "bow" || arch === "crossbow";
  return { arch, ranged, max: mx ? Number(mx[1]) / 100 : ranged ? 2.5 : arch === "greatsword" || arch === "hammer" ? 4 : 3, full: /충전 시간 \+(\d+)%/.test(txt) ? 1.2 * (1 + Number(txt.match(/충전 시간 \+(\d+)%/)[1]) / 100) : ranged ? 0.8 : 1.1, txt, w, ember: (w.mats ?? []).includes("B01") || w.id === "B01" };
}
export function chargeInput(sc, held) {
  const fr = sc.fr, p = sc.player;
  if (!fr || !p || p.dead || sc.hud?.()?.modalOpen || fr.guard) {
    fr?.chg && chargeCancel(sc);
    return held;
  }
  const info = chargeInfo(fr.equip.weapon);
  if (!info) return held;
  const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16) / 1000);
  if (held) {
    const C = (fr.chg = fr.chg ?? { t: 0, lv: 0, info });
    C.t += dt;
    if (C.t < 0.2) return !0;
    chargeFx(sc, C);
    return !1;
  }
  if (fr.chg) {
    const C = fr.chg;
    chargeCancel(sc);
    C.t >= 0.4 && chargeRelease(sc, C);
  }
  return !1;
}
function chargeCancel(sc) {
  const C = sc.fr.chg;
  if (!C) return;
  C.g?.destroy();
  C.g2?.destroy();
  sc.fr.chg = null;
}
function chargeFx(sc, C) {
  const p = sc.player;
  const el = C.info.w.el;
  const col = el ? elColor(el) : 0xffe0a0;
  const k = Math.min(1, (C.t - 0.2) / C.info.full);
  if (!C.g) {
    C.g = sc.add.image(p.cx, p.cy, "vx_glow").setTint(col).setBlendMode(R.zt.BlendModes.ADD).setDepth(31);
    C.g2 = sc.add.image(p.cx, p.cy, "vx_ring").setTint(col).setBlendMode(R.zt.BlendModes.ADD).setDepth(31);
  }
  const hx = p.cx + p.facing * 8, hy = p.cy - 6;
  C.g.setPosition(hx, hy).setScale(0.3 + k * 0.7).setAlpha(0.4 + k * 0.4 + Math.sin(sc.time.now / 40) * 0.1);
  C.g2.setPosition(hx, hy).setScale(1.2 - ((sc.time.now / 300) % 1) * 0.9).setAlpha(0.6 * (1 - ((sc.time.now / 300) % 1)));
  if (Math.random() < 0.6) {
    const a = Math.random() * 6.28, r = 26 + Math.random() * 14;
    const s = sc.add.image(hx + Math.cos(a) * r, hy + Math.sin(a) * r, "vx_soft").setTint(col).setBlendMode(R.zt.BlendModes.ADD).setDepth(31).setScale(0.5);
    sc.tweens.add({ targets: s, x: hx, y: hy, scale: 0.1, duration: 220, onComplete: () => s.destroy() });
  }
  el && Math.random() < 0.4 && VFX.trail(sc, el, hx, hy);
  p.body.vx *= 0.85;
  const lv = k >= 1 ? 2 : k >= 0.5 ? 1 : 0;
  if (lv > C.lv) {
    C.lv = lv;
    sc.fx.burst("spark", hx, hy, lv === 2 ? 16 : 8, col);
    lv === 2 && sc.fx.text(p.cx, p.body.y - 38, "최대 충전!", "#ffd84a");
    R.j.play(lv === 2 ? "levelup" : "click", lv === 2 ? 0.5 : 0.8);
  }
}
function chargeRelease(sc, C) {
  const info = C.info, w = info.w, p = sc.player;
  const k = Math.min(1, (C.t - 0.2) / info.full);
  const mult = 1.2 + (info.max - 1.2) * k;
  const K = makeK(sc, w, { el: w.el, mult: 1 }, !1);
  K.spec = null;
  const A = SP.mkA(K);
  const d = p.facing, el = w.el;
  const t = info.txt;
  p.relT = 0.22; // 주인공 놓음 장 (hero.js atkFrame)
  const exec = /체력 30% 이하 적에게 피해 2배/.test(t);
  const hitO = (extra = {}) => ({ kb: 260 + k * 200, stag: 0.8, heavy: 1, onDmg: exec ? (u) => u.hp / u.maxHp < 0.3 && A.hit(u, mult * 0.5, { kb: 0 }) : void 0, ...extra });
  if (info.ranged || /거대 화살|화살을 쏜다/.test(t)) {
    A.shot({ spr: "p_arrow", speed: 700 + k * 300, life: 1.2, pierce: k >= 0.5 ? 99 : 0, scale: 1.4 + k * 1.2, m: mult, glow: 1 + k * 2, trail: 1, ...hitO() });
    /볼트 5발/.test(t) && A.fan(5, 0.1, { spr: "p_arrow", speed: 700, m: mult * 0.4, scale: 1.2 });
    A.snd("shoot");
  } else if (/던져|던지/.test(t) && /충전/.test(t)) {
    const P = A.shot({ spr: "p_blade", speed: 460, life: 1.6, pierce: 99, noTerrain: 1, spin: 18, scale: 2.4, m: mult * 0.7, tick: (P, dt) => { P.tb = (P.tb ?? 0) + dt; if (P.tb > 0.45) { const a = Math.atan2(p.cy - P.y, p.cx - P.x); P.vx = Math.cos(a) * 520; P.vy = Math.sin(a) * 520; P.tb > 0.5 && P.hits.clear(); Math.hypot(p.cx - P.x, p.cy - P.y) < 14 && A.end(P); } } });
  } else if (/찌르기|꿰뚫/.test(t)) {
    const x1 = p.cx + d * (90 + k * 60);
    A.beam(p.cx + d * 10, p.cy - 4, d > 0 ? 0 : Math.PI, 90 + k * 60, { m: mult, w: 8 + k * 6, fade: 260, el, ...hitO() });
    p.body.vx = d * 260;
    sc.fx.anim("fx_thrust", p.cx + d * 30, p.cy - 4, { flip: d < 0, scale: 1.6, tint: el ? elColor(el) : void 0 });
  } else {
    const reach = (/사거리가 창만큼|길게 쓸어/.test(t) ? 110 : 64) * (1 + k * 0.35);
    sc.fx.anim("fx_heavy", p.cx + d * 22, p.cy - 6, { flip: d < 0, tint: el ? elColor(el) : 0xfff0d0, scale: 1.6 + k });
    A.slash(p.cx, p.cy - 4, reach * 0.8, d > 0 ? -2.2 : Math.PI + 2.2, d > 0 ? 1 : Math.PI - 1, el, 12 + k * 8, 320);
    const gy = A.gy(p.cx + d * reach * 0.6);
    for (const u of K.trect(p.cx, p.cx + d * reach, p.body.y - 60, p.body.y + 8)) A.hit(u, mult, hitO({ up: 140 + k * 120 }));
    sc.fx.anim("fx_smash", p.cx + d * reach * 0.6, gy - 12, { scale: 1 + k, tint: el ? elColor(el) : void 0 });
    k >= 1 && (A.ring(p.cx + d * reach * 0.6, gy - 8, reach, el ?? "none", 420), A.cam(90, 255, 240, 200));
    /마나를 모두 써서 마력 폭발/.test(t) && k >= 1 && (A.boom(p.cx + d * 60, p.cy, 80, mult * 0.6 * (1 + sc.fr.mana / 100), { el: el ?? "dark", cam: 1 }), (sc.fr.mana = 0));
    /주문 탄막/.test(t) && A.fan(1 + C.lv * 2, 0.15, { spr: "orb", speed: 380, m: mult * 0.25, scale: 1.1, homing: 2 });
    A.snd("swingHeavy");
  }
  // 그레이번의 녹은 검: 충전 공격이 잔불 줄기 3개를 남김
  if (info.ember) for (let i = 1; i <= 3; i++) {
    const x = p.cx + d * i * 32;
    A.later(i * 80, () => (A.pillar(x, { delay: 0, warn: 0, w: 7, h: 70, m: 0.4, el: "fire", fx: "flame", snd: "thud" }), A.pool(x, 18, 3, { m: 0.15, el: "fire", st: { burn: 1 } })));
  }
  p.weapons?.interrupt?.();
  sc.fx.shake(2 + k * 5);
  sc.fx.stop?.(0.04 + k * 0.06);
}

export { paintChunk, prepaint, prepaintStep, paintPreview, _wkState, BANDH } from "./terrain.js";
export { designChunk, carveCaves, TOP as TOP_ROWS, UG as UG_ROWS } from "./levels.js";
export { skyRoute, carveUnderground } from "./routes.js";

// 중간 보스로 키우기: 체력·공격·크기
export function makeMidBoss(sc, a) {
  a.maxHp = Math.round(a.maxHp * 2);
  a.hp = Math.round(a.hp * 2);
  a.atk *= 1.1;
  const k = 1.5;
  a.sprite.setScale(a.sprite.scaleX * k);
  a.body.w *= 1.35;
  a.body.h *= 1.45;
  a.heavy = 1;
}

// ── 새 적 시스템 연결 ──
FOES.register("frb1", elkharn);
FOES.register("frb6", sahar);
FOES.register("frb5", kryos);
FOES.register("frb4", ignar);
FOES.register("frb2", grauk);
FOES.register("frb3", globrak);
export const foeDef = (d) => FOES.foeDef(d);
export const foeThink = (e, dt) => FOES.think(e, dt);
export const foeGoHome = (e) => FOES.goHome(e);
// 투사체 그림 키 확인: 없으면 만들 수 있는 것(점액 sl_*)은 만들고, 그래도 없으면 기본 구슬 (2026-11-28)
const PROJ_WARNED = new Set();
export function projTex(host, key) {
  const tm = host?.ph?.textures ?? host?.textures;
  if (!tm || !key || tm.exists(key)) return key;
  if (/^sl_/.test(key) && host.fx) {
    try {
      SLIME.slimeFx(host);
    } catch {}
    if (tm.exists(key)) return key;
  }
  PROJ_WARNED.has(key) || (PROJ_WARNED.add(key), console.warn("[투사체] 없는 그림:", key));
  return tm.exists("p_orb") ? "p_orb" : key;
}
// 몬스터 눈 → 플레이어 몸 사이에 바위가 있나 (0.2초마다 한 번 계산, e._blindFor = 못 본 시간)
export function foeSees(e, p, dt) {
  e._blindFor = e._blindFor ?? 0;
  if ((e._losT = (e._losT ?? 0) - dt) > 0) return (e._los || (e._blindFor += dt), e._los ?? !0);
  e._losT = 0.2;
  const W = e.host?.world;
  let ok = !0;
  if (W?.solidAtPx) {
    const x0 = e.cx, y0 = e.body.y - e.body.h * 0.75, x1 = p.cx, y1 = p.body.y - 14;
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
    for (let i = 1; i < n && ok; i++) W.solidAtPx(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n) && (ok = !1);
  }
  e._los = ok;
  ok ? (e._blindFor = 0) : (e._blindFor += dt);
  return ok;
}
export const foeReady = (id) => FOES.hasSpec(id);
// ── 몬스터 영역: 태어난 구역 + 층(하늘섬·땅·지하) + 집에서 가로 480px(정예 600px) ──
// 플레이어가 영역을 벗어나면 쫓기를 그만두고 집으로 돌아가며, 그동안(그리고 플레이어가 밖에 있는 동안) 체력이 차오른다
const LEASH = 480, LEASH_ELITE = 600;
function planIfReady(sc, z) {
  const o = planOpts(sc, z);
  return ZG.hasPlan(z, o.seed) ? ZG.planOf(z, o) : null;
}
function layerOfPos(sc, x, y) {
  const W = sc.world, z = ZN.zoneAtTile(W.gtx(x));
  if (!z) return null;
  const P = planIfReady(sc, z);
  return { z, lay: P ? ZG.layerAt(P, x + W.originChunk * 512 - z.c0 * 512, y) : null };
}
// 플레이어 층: 땅을 밟고 있을 때만 바꾼다 (뛰는 중에 하늘섬으로 잘못 세지 않게). 한 프레임에 한 번만 계산
function playerLayer(sc) {
  const f = sc.game.loop.frame;
  if (sc._plL?.f === f) return sc._plL.v;
  const p = sc.player;
  let v = sc._plL?.v ?? null;
  if (p.body.onGround || !v) {
    const L = layerOfPos(sc, p.x, p.body.y);
    L?.lay && (v = { z: L.z.id, lay: L.lay });
  } else {
    const z = ZN.zoneAtTile(sc.world.gtx(p.x));
    z && z.id !== v.z && (v = { z: z.id, lay: v.lay });
  }
  sc._plL = { f, v };
  return v;
}
export function inTerritory(e, p) {
  if (e.opts?.boss || e.opts?.midBoss || e.opts?.exam || e.opts?.hunted || e.opts?.lair || e.opts?.summoned || e.def.ai === "golden" || !e.host?.world || !p || p.dead) return !0;
  const sc = e.host;
  if (!e._terr) {
    const L = layerOfPos(sc, e.homeX, e._hy ?? e.body.y);
    if (!L?.lay) return !0;
    e._terr = { z: L.z.id, lay: e.opts?.layer ?? L.lay };
  }
  const pl = playerLayer(sc);
  if (!pl) return !0;
  if (pl.z !== e._terr.z || pl.lay !== e._terr.lay) return !1;
  return Math.abs(p.cx - e.homeX) <= (e.isElite ? LEASH_ELITE : LEASH);
}
// 플레이어가 영역 밖일 때 매 프레임
export function leashTick(e, dt) {
  if (e.aggro) {
    e.aggro = !1;
    e.def.foe ? FOES.goHome(e) : e.state === "chase" && e.setState("return", 5);
  }
  e.hp > 0 && e.hp < e.maxHp && (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.15 * dt));
}
// 집에서 너무 멀리 떨어져(낭떠러지에서 떨어지는 등) 돌아갈 수 없으면 지금 자리를 새 집으로
export function rehome(e) {
  e.homeX = e.cx;
  e._hy = e.body.y;
  e._terr = null;
}
export const foeAnim = (e) => FOES.anim(e);
export const foeBlocks = (e, S) => FOES.blocks(e, S);
export const foeDamage = (e, dmg, C) => FOES.damage(e, dmg, C);
export const foeDie = (e) => (FOES.onDie(e), TEN.onFoeDie(e.host, e));
const BOSS_RUN = { frb0: bossRun0, frb1: bossRun1, frb2: bossRun2, frb3: bossRun3, frb4: bossRun4, frb5: bossRun5, frb6: bossRun6 };
export const foeBoss = (b, name) => (BOSS_RUN[b.def.id] ? BOSS_RUN[b.def.id](b, name, R) : b.wait(0.5));
export const foeHurt = (e) => FOES.hurtFrame(e);
export const foeFlinch = (e, C) => FOES.flinch(e, C);
// 버팀이 무너짐: 비틀거림(stagger) 또는 강타에 엉덩방아(down). 돌려주는 값 = 경직 초 (그림이 없으면 0 → 엔진 기본)
export function foeBreak(e, C) {
  const s = FOES.SPECS[e.def.id];
  if (!s?.anims?.stagger) return 0;
  const down = !!(C.heavy || C.knockUp) && s.anims.down && !e.def.flying;
  const dur = (down ? 1.35 : 0.95) * (e.isElite ? (e.rare ? 0.55 : 0.7) : 1);
  e._brk = { t0: e.host.time.now, dur: dur * 1000, kind: down ? "down" : "stagger" };
  e.fz && (e.fz.mem.afterBrk = 1);
  const sc = e.host;
  sc.fx.stop(0.09);
  sc.fx.shake(down ? 3 : 2);
  sc.fx.burst("dust", e.cx, e.body.y - 2, down ? 8 : 4, 0xc8c0a0);
  R.j.play("breakHit", down ? 1.1 : 0.85);
  return dur;
}
// 무너진 동안 받는 피해 ×1.3
const brokenMult = (T) => (T._brk && T.stunT > 0 ? 1.3 : 1);
// 완벽 회피: 회피(대시)를 시작하고 0.3초 안에 적 공격이 무적에 막혔다 → 잠깐 느려지고 다음 한 방 확정 치명타
export function dodgeHit(p, S) {
  const sc = p.host;
  if (sc?.run && sc.fr && sd().guild?.st && p.dashFollowT <= 0.3) (sd().guild.st.dodge = (sd().guild.st.dodge ?? 0) + 0.5);
  if (!sc?.fr || sc.dying || p.dashFollowT > 0.3) return;
  const now = sc.run.time;
  if ((p._pdLast ?? -9) > now - 0.6) return;
  p._pdLast = now;
  p.buff("critNext", 1.6, 1, "crit");
  sc.timeScale = 0.3;
  sc.time.delayedCall(260, () => !sc.dying && (sc.timeScale = 1));
  sc.fx.anim("ring", p.cx, p.cy, { scale: 1.1, tint: 0xcfe8ff });
  sc.fx.burst("glow", p.cx, p.cy, 10, 0xcfe8ff);
  R.j.play("perfectDodge", 1);
  PK.onPerfect(sc);
}
export const foeFrame = (id, nm, k) => FOES.frameOf(id, nm, k);
export const foeEnsure = (scene, id) => FOES.ensure(scene, id);
// 지역 몬스터 그림 미리 만들기: 그 구역(엔진 지역 ri)이 쓰는 층 띠 몬스터 전부
export const foePreloadIds = (scene, ids) => FOES.preloadRegion(scene, -1, ids);
export const foePreload = (scene, ri) => {
  const L = R.Ht[ri]?.layers;
  L && FOES.preloadRegion(scene, -1, Object.values(L).flatMap((b) => [...b.enemies.map((e) => e.id), ...b.elites]));
  FOES.preloadRegion(scene, R.Ht[ri]?.srcIdx ?? ri);
};
// 지운 옛 몬스터 id(보스가 부르는 졸개 등) → 지금 구역의 몬스터 (가벼운 것부터)
export function foeAlias(sc, id, x, y) {
  const z = sc.world ? ZN.zoneAtTile(sc.world.gtx(x ?? sc.player?.x ?? 0)) : null;
  const L = z?.reg?.layers;
  const pool = L ? Object.values(L).flatMap((b) => b.enemies).filter((e) => FOES.hasSpec(e.id)).sort((a, b) => (a.t ?? 2) - (b.t ?? 2)) : [];
  return pool[0]?.id ?? (FOES.hasSpec("gm_slime") ? "gm_slime" : null);
}

// ── 벽 끼임 풀기: 몸이 막힌 칸과 겹치면 가장 가까운 빈 자리로 옮긴다 (스킬 순간이동·밀려남 등) ──
const _blocked = (W, x, y, w, h) => {
  const T = 16, x0 = W.gtx(x - w / 2 + 1), x1 = W.gtx(x + w / 2 - 1), y0 = Math.floor((y - h + 1) / T), y1 = Math.floor((y - 1) / T);
  for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) if (W.solid(c, r)) return !0;
  return !1;
};
export function unstick(W, b) {
  if (!b || !W?.solid || !W.gtx) return;
  const w = Math.min(b.w ?? 12, 30), h = Math.min(b.h ?? 24, 40);
  if (!_blocked(W, b.x, b.y, w, h)) return void (b._stuckT = 0);
  // 잠깐 겹치는 것은 충돌 처리에 맡기고, 3프레임 넘게 끼어 있으면 꺼낸다
  if ((b._stuckT = (b._stuckT ?? 0) + 1) < 3) return;
  let best = null, bd = 1e9;
  for (let dy = 0; dy <= 112; dy += 8)
    for (let dx = 0; dx <= 96; dx += 8)
      for (const sx of dx ? [-1, 1] : [1])
        for (const sy of dy ? [-1, 1] : [1]) {
          const d = dx * dx + dy * dy * (sy < 0 ? 1 : 1.6);
          if (d >= bd) continue;
          const nx = b.x + sx * dx, ny = b.y + sy * dy;
          !_blocked(W, nx, ny, w, h) && ((best = [nx, ny]), (bd = d));
        }
  if (best) ((b.x = best[0]), (b.y = best[1]), (b.vx *= 0.3), (b._stuckT = 0));
}

// ── 갇힘 방지: 양쪽 벽이 점프 높이보다 높은 구덩이(바닥 칸들)를 찾아 3칸마다 한쪽 발판을 놓는다 ──
export function fixTraps(r, { vt, Ft, fe, ze, plat }) {
  const at = (x, y) => (x < 0 || x >= vt || y < 0 || y >= Ft ? -1 : r[y * vt + x]);
  const floor = (x, y) => { const v = at(x, y + 1); return v !== ze && v !== -1 && v !== 7; };
  const JUMP = 4; // 이보다 높은 벽은 못 넘는다고 본다 (점프 약 5칸, 여유 1칸)
  const done = new Set();
  for (let y = 1; y < Ft - 1; y++)
    for (let x = 0; x < vt; x++) {
      if (at(x, y) !== ze || !floor(x, y) || done.has(y * vt + x)) continue;
      // 이 줄의 열린 구간
      let L = x, R = x;
      while (at(L - 1, y) === ze) L--;
      while (at(R + 1, y) === ze) R++;
      for (let q = L; q <= R; q++) done.add(y * vt + q);
      if (L <= 0 || R >= vt - 1) continue; // 조각 경계: 이어지는 쪽은 열려 있다고 본다
      if (at(L - 1, y) !== fe || at(R + 1, y) !== fe) continue;
      // 구간 안 어딘가에 바닥이 꺼져 있으면(더 내려가는 길) 그 아래에서 따로 판단
      // 양쪽 벽 높이
      const wallH = (c) => { let h = 0; while (at(c, y - h) === fe) h++; return h; };
      const hL = wallH(L - 1), hR = wallH(R + 1), need = Math.min(hL, hR);
      if (need <= JUMP) continue;
      // 이미 구간 안에 발판·땅이 계단처럼 있으면 통과
      let steps = 0;
      for (let yy = y - 1; yy > y - need; yy--) for (let q = L; q <= R; q++) at(q, yy) !== ze && at(q, yy) !== 7 && steps++;
      if (steps >= Math.floor(need / 3)) continue;
      // 3칸 간격, 좌우 번갈아 2칸짜리 발판
      for (let k = 1, yy = y - 3; yy > y - need - 1; yy -= 3, k++) {
        const left = k % 2 === 1, w = Math.min(2, R - L + 1);
        for (let d = 0; d < w; d++) {
          const q = left ? L + d : R - d;
          at(q, yy) === ze && (r[yy * vt + q] = plat);
        }
      }
    }
}

// ══ 격자 구역 지도 (알비온식 탐험) ══════════════════════
export const zoned = !0;
// 세계 시드: 모든 저장에서 1로 고정 (언제 해도 같은 지도). 예전 저장의 무작위 시드도 1로 바꾼다
export const WORLD_SEED = 1;
export function worldSeed() {
  const d = sd();
  d.worldSeed !== WORLD_SEED && ((d.worldSeed = WORLD_SEED), R.it.write());
  return WORLD_SEED;
}
// ── 지역 밸런스 (balance.js) ──
export { BAL };
export const zoneStage = (A) => ZN.stageAt(A);
export const moonInstall = (game) => (MOON.bindMoon(R), MOON.install(game));
let SE = null;
export function foeBal(id, A, se) {
  SE = se;
  return BAL.foe(id, se, ZN.zidAt(A));
}
// 처치한 몬스터의 단계: 사는 띠 기준, 던전이나 남의 구역이면 서 있는 구역 기준
function killStage(sc, id) {
  const z = zoneOfPlayer(sc)?.id, M = BAL.monOf(id);
  return M && (!z || z === M.zid) ? BAL.stageOf(M.zid, M.band) : BAL.stageOf(z, M?.band);
}
const killWeight = (T) => BAL.weight(T.def?.id, T.traits?.length ?? 0) * (T.opts?.midBoss || T.opts?.hunted || T.opts?.lair ? 2 : 1);
export const foeXp = (sc, T) => BAL.xpOf(killStage(sc, T.def?.id)) * killWeight(T);
export const zoneEdge = (S) => {
  const z = ZN.zoneAtChunk(S);
  return !!z && (z.c0 === S || z.c1 - 1 === S);
};
export const zoneFirst = (S) => ZN.isFirst(S);
export const pocketChunk = (S) => ZN.isPocket(S);
export const pocketLast = (S) => ZN.isPocket(S) && ZN.isLast(S);
export const sameZone = (a, b) => ZN.zoneAtTile(a) === ZN.zoneAtTile(b);
export const chunkSameZone = (a, b) => ZN.zoneAtChunk(a) === ZN.zoneAtChunk(b);
// 귀환 표석은 B 귀환으로 바꿨다 (2026-11-28)
export const waystoneOk = () => !1;
export const chestRoll = (S, k, tier) => ZN.chestRoll(S, k, tier);
export const zoneOfPlayer = (sc) => (sc?.world && sc.player ? ZN.zoneAtTile(sc.world.gtx(sc.player.x)) : null);
// 구역 양 끝: 위아래 전체를 막는 절벽 벽 (2칸)
export function zoneWalls(S, data) {
  const z = ZN.zoneAtChunk(S);
  if (!z || !data?.grid || z.y < 0) return;
  const cols = [];
  z.c0 === S && cols.push(0, 1);
  z.c1 - 1 === S && cols.push(30, 31);
  // 지상 구역은 땅 위 14줄까지만 절벽 (그 위는 보이지 않는 벽), 동굴은 위아래 전체
  const from = z.y === 0 ? 70 - 14 : 0;
  for (const x of cols) for (let row = from; row < R.Ft; row++) data.grid[row * 32 + x] = 1;
}
// 밟을 수 있는 평평한 칸 찾기 (없으면 그대로). 자연 지형은 칸 전체가 1px 안으로 평평한 칸(flat)을 먼저 찾는다
const flatAt = (world, x) => {
  const C = Math.floor(x / 32), d = world.gen.get(C);
  return d.flat ? d.flat[x - C * 32] === 1 : !0;
};
function flatTile(world, t) {
  for (const strict of [!0, !1])
    for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 9, -9, 10, -10, 11, -11, 12, -12]) {
      const x = t + d, g = world.groundRowAt(x);
      if (!(g > 0 && world.groundRowAt(x - 1) === g && world.groundRowAt(x + 1) === g)) continue;
      if (strict ? [-1, 0, 1].every((k) => flatAt(world, x + k)) : [-1, 0, 1].every((k) => world.code(x + k, g) !== 0)) return x;
    }
  return t;
}
// ▲ 문 = 하늘 루트의 가장 높은 섬(지하 구역은 동굴 맨 위층), ▼ 문 = 지하 본길의 가장 깊은 바닥
// (예전 하늘 루트용 표시 — 이제 ▲ 문 길은 zonegen이 직접 만든다)
export const peakChunk = () => !1;
// 지상 구역: 땅 모양을 새로 (평평한 칸까지의 거리에 따라 언덕 높이를 줄인다)
export function groundShape(i, S) {
  const z = ZN.zoneAtChunk(S);
  if (!z || z.y !== 0) return;
  const flats = [z.c0, z.c1 - 1];
  z.kind === "zone" && flats.push(ZN.upChunk(z));
  z.kind === "zone" && z.boss && flats.push(z.c1 - 2);
  const flatDist = (gx) => Math.min(...flats.map((c) => (gx < c * 32 ? c * 32 - gx : gx > c * 32 + 31 ? gx - (c * 32 + 31) : 0)));
  ZG.groundShape(i, S, { vt: 32, Ft: R.Ft, seed: sd().worldSeed ?? 1, flatDist });
}
// 지상 구역 보정: 떠 있는 바위 덩어리가 아래 땅·발판과 3줄 안으로 붙어 있으면(사이에 설 수 없으면) 지운다
// (지형 조각 그림끼리, 혹은 하늘 섬이 기둥 꼭대기를 덮어 길이 막히는 것을 막는다)
export function groundRepair(S, r, vt, Ft) {
  const z = ZN.zoneAtChunk(S);
  if (!z || z.y !== 0) return;
  const N = vt * Ft, seen = new Uint8Array(N);
  const solid = (v) => v === 1 || v === 4 || v === 5;
  const st = [];
  for (let x = 0; x < vt; x++) {
    const q = (Ft - 1) * vt + x;
    solid(r[q]) && !seen[q] && ((seen[q] = 1), st.push(q));
  }
  while (st.length) {
    const q = st.pop(), x = q % vt, y = (q / vt) | 0;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || nx >= vt || ny < 0 || ny >= Ft) continue;
      const n = ny * vt + nx;
      !seen[n] && solid(r[n]) && ((seen[n] = 1), st.push(n));
    }
  }
  for (let q0 = 0; q0 < N; q0++) {
    if (seen[q0] || r[q0] !== 1) continue;
    const comp = [], inC = new Set([q0]);
    st.push(q0);
    seen[q0] = 2;
    while (st.length) {
      const q = st.pop(), x = q % vt, y = (q / vt) | 0;
      comp.push(q);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || nx >= vt || ny < 0 || ny >= Ft) continue;
        const n = ny * vt + nx;
        !seen[n] && r[n] === 1 && ((seen[n] = 2), inC.add(n), st.push(n));
      }
    }
    let bad = !1;
    for (const q of comp) {
      const x = q % vt, y = (q / vt) | 0;
      if (inC.has(q + vt)) continue;
      for (let k = 1; k <= 3 && !bad; k++) {
        const n = (y + k) * vt + x;
        if (y + k >= Ft) break;
        if (r[n] !== 0 && !inC.has(n)) bad = !0;
      }
      if (bad) break;
    }
    if (bad) for (const q of comp) r[q] = 0;
  }
}
// 지상 구역의 ▲ 문 조각: 평평한 빈터 + 하늘로 오르는 섬 계단 (원래 지형·동굴 구멍과 겹치지 않게)
export const groundPeakChunk = () => !1;
export const ladderChunk = () => !1;
// 하늘·동굴 구역은 조각 전체를 새로 채우고, 지상 구역의 ▲ 문 조각엔 꼭대기까지 징검다리를 놓는다
export function zoneGen(S, r, l, s, o) {
  const z = ZN.zoneAtChunk(S);
  if (!z) return null;
  const isZone = z.kind === "zone";
  const biome = biomeOf(z);
  const out = ZG.chunk(z, S, r, l, s, { ...o, Ft: R.Ft, up: isZone ? ZN.upChunk(z) : -1, down: isZone ? ZN.downChunk(z) : -1, biome, patterns: z.y === 0 ? z.reg?.patterns : null, runSeed: ZN.runSeed() });
  out.keepHazards = z.y === 0;
  return out;
}
// 하늘 구역(던전 포함)에는 지하 동굴이 없다
export const skyZone = (S) => { const z = ZN.zoneAtChunk(S); return (z?.y ?? 0) < 0 && z.kind !== "dungeon"; };
export const shaftChunk = (S) => {
  const z = ZN.zoneAtChunk(S);
  return !!z && z.kind === "zone" && S === z.c0 + 1;
};
// 출구 자리 {tile, row, py}: py는 실제 지면 높이(px) — 자연 지형은 칸 경계에 맞지 않을 수 있다
const onGround = (world, t) => ({ tile: t, row: world.groundRowAt(t), py: world.groundYAt?.(t) ?? -1 });
function exitPos(world, z, at) {
  if (at === "L") return onGround(world, z.c0 * 32 + 3);
  if (at === "R") return onGround(world, z.c1 * 32 - 4);
  // ▲▼ 문은 설계의 꼭대기·바닥 자리가 든 조각에 있다 (맵 맨 위·맨 아래로 옮겼다, 2026-11-28)
  const P = world.scene && ZG.exitsOf(z, planOpts(world.scene, z).seed);
  if (at === "U") {
    const c = P?.peak ? z.c0 + Math.floor(P.peak.x / 512) : ZN.upChunk(z), pk = world.gen.get(c).peak;
    return pk ? { tile: c * 32 + pk.x, row: pk.row, py: pk.py ?? pk.row * 16 } : onGround(world, flatTile(world, c * 32 + 16));
  }
  if (at === "D") {
    // 하늘 구역의 ▼ 문은 맨 아래 지면 (동굴이 없다)
    const c = P?.deep ? z.c0 + Math.floor(P.deep.x / 512) : ZN.downChunk(z), dp = z.y < 0 ? null : world.gen.get(c).deep;
    return dp ? { tile: c * 32 + dp.x, row: dp.row, py: dp.py ?? dp.row * 16 } : onGround(world, flatTile(world, c * 32 + 16));
  }
  return onGround(world, flatTile(world, ZN.dungeonChunk(z) * 32 + 16));
}
function arrivePos(world, z, at) {
  if (at === "L") return onGround(world, z.c0 * 32 + 5);
  if (at === "R") return onGround(world, z.c1 * 32 - 6);
  const p = exitPos(world, z, at);
  const q = onGround(world, p.tile + 1);
  // 문 옆 칸이 같은 바닥이면 그 높이, 아니면 문 높이
  return { tile: p.tile + 1, row: p.row, py: q.row === p.row && q.py > 0 ? q.py : p.py };
}
export function travel(sc, to, back) {
  if (to === ZN.HUB_ID) return void ((HUB_ARRIVE = back), sc.extract?.());
  if (sc.zoneBusy || sc.dying) return;
  const z = ZN.BY_ID[to];
  if (!z) return;
  if (ZN.isLocked(to)) return void sc.hud?.()?.toast(ZN.isSealed(to) ? "붉은 봉인에 막혔다" : "아직 갈 수 없는 지역", "#c8c8d0");
  sc.zoneBusy = 1;
  R.j.play("portal");
  ensurePlan(sc, z);
  // 로딩 화면이 다 덮인 뒤 설계를 기다려 옮기고, 보이는 띠가 다 그려질 때까지 덮어 둔다 (그동안 게임은 멈춤)
  const L = startLoad(sc, z, () => ((sc.zoneBusy = 0), arrive(sc, z)));
  L.onOpaque.push(() =>
    ensurePlan(sc, z).then(() => {
      if (!sc.world || L.dead) return;
      const at = back ?? "L";
      const p = arrivePos(sc.world, z, at);
      sc.travelTo(p.tile, at === "R" ? -1 : 1, p.row > 0 ? p.row : null, p.py > 0 ? p.py : null);
      L.stage = "paint";
      L.t0 = L.t;
    }),
  );
}
// 로딩 화면 띄우기 (sc.frLoad 동안 게임 진행을 멈추고 지형만 불러 그린다)
function startLoad(sc, z, onDone, o = {}) {
  sc.frLoad && sc.frLoad.destroy();
  const L = showLoad(sc, z, { ct: R.ct, dangerOf: ZN.dangerOf, layerName: ZN.LAYER_NAME }, o);
  L.onDone = onDone;
  sc.frLoad = L;
  return L;
}
// 로딩 중 입력 잠금 (2026-11-28): 로딩 화면이 떠 있는 동안 + 닫힌 뒤 0.3초까지 키보드·마우스를 모두 무시한다.
// 풀 때 눌려 있던 키 상태를 비워서, 로딩 중에 누른 키가 끝나자마자 실행되지 않게 한다
const LOAD_UNLOCK_DELAY = 0.3;
function setInputLock(sc, on) {
  for (const s of [sc, sc.hud?.()]) {
    const I = s?.input;
    if (!I) continue;
    I.enabled = !on;
    if (I.keyboard) (I.keyboard.enabled = !on), I.keyboard.resetKeys?.();
  }
  sc.frInputLocked = on;
  sc.pauseReq = !1;
}
// 확인용: 로딩 화면만 띄워 둔다 (설계 단계에 멈춰 닫히지 않음)
export const _loadDbg = (sc, zid, p = 0.4) => { const L = startLoad(sc, ZN.BY_ID[zid], null, { instant: 1 }); L.t = 9; L.p = L.shownP = p; return !!L; };
export const inputLocked = (sc) => !!sc?.frInputLocked;
// 게임 장면 update 맨 앞에서 부른다. 로딩 중이면 true (나머지 진행을 건너뛴다)
// 속성 이펙트 미리 굽기 (② 2-6): 구역을 불러오는 동안 장착한 무기 · 기술 · 마법의 속성 묶음(pfx.js)을 한 장에 둘씩 굽는다
//   남은 것은 처음 쓸 때 굽는다. 속성 하나 = 터짐 3 · 발사체 3 · 장판 1
function pfxWarm(sc, L) {
  if (!L.pfxQ) {
    const els = new Set(), fr = sc.fr;
    const mixes = new Set();
    // 섞인 속성(증기 등)은 전용 터짐 + 재료 속성 둘의 묶음, 순수 · 기본 속성은 그 묶음 (vfx.pfxEl과 같은 규칙)
    const add = (el) => el && (PFX.MIX[el] && mixes.add(el), (IT.ELEMS[el]?.kind === "pure" ? [IT.ELEMS[el].base] : IT.ELEMS[el]?.parts ?? String(el).split(/[+_]/)).forEach((e) => PFX.PAL5[e] && els.add(e)));
    add(fr?.equip?.weapon?.el ?? fr?.equip?.weapon?.element);
    for (const it of Object.values(fr?.slotItems ?? {})) add(it?.el);
    L.pfxQ = [];
    for (const m of mixes) for (const sz of [1, 0, 2]) L.pfxQ.push([m, "mix", sz]);
    for (const e of els) for (const [part, sz] of [["burst", 1], ["proj", 1], ["burst", 0], ["burst", 2], ["proj", 0], ["proj", 2], ["field", 1]]) L.pfxQ.push([e, part, sz]);
  }
  for (let i = 0; i < 2 && L.pfxQ.length; i++) {
    const [e, part, sz] = L.pfxQ.shift();
    try { part === "mix" ? PFX.ensureMix(sc, e, sz) : PFX.ensure(sc, e, part, sz); } catch (err) { console.warn("pfx warm", err); }
  }
}
export function loadGate(sc, dt) {
  const L = sc.frLoad;
  if (!L) {
    if (sc.frInputLocked && (sc.frUnlockT = (sc.frUnlockT ?? 0) - dt) <= 0) setInputLock(sc, !1);
    return !1;
  }
  // HUD 장면은 로딩 도중에 뜨므로 매 프레임 같이 잠근다
  const hud = sc.hud?.();
  (!sc.frInputLocked || (hud?.input && hud.input.enabled)) && setInputLock(sc, !0);
  sc.frUnlockT = LOAD_UNLOCK_DELAY;
  L.update(dt);
  if (L.dead) return void (sc.frLoad = null), !1;
  if (L.closing) return !1;
  const p = sc.player;
  if (p?.body) ((p.body.vx = 0), (p.body.vy = 0), (p.iframes = Math.max(p.iframes ?? 0, 0.6)));
  if (L.stage === "paint" && sc.world) {
    sc.world.update(p.x);
    prepaintStep(8);
    pfxWarm(sc, L);
    sc.updateCamera(1);
    sc.updateParallax();
    let pend = 0, bands = 0;
    for (const ch of sc.world.loaded?.values() ?? []) for (const B of ch.bands?.values() ?? []) (bands++, B.rt && B.rt._frJob && pend++);
    L.total = Math.max(L.total, bands);
    L.painted = bands - pend;
    const el = L.t - (L.t0 ?? 0);
    // 보이는 띠가 다 그려지고 HUD가 떴으면 끝 (아무리 늦어도 8초)
    if (((el > 0.25 && bands > 0 && pend === 0) || el > 8) && sc.hud?.()) {
      const f = L.onDone;
      L.close();
      f && f();
    }
  }
  return !0;
}
function arrive(sc, z) {
  const d = sd();
  d.seen = d.seen ?? {};
  const first = !d.seen[z.id];
  d.seen[z.id] = 1;
  if (sc.fr && sc.run) {
    sc.fr.visited ??= {};
    sc.fr.visited[z.id] || ((sc.fr.visited[z.id] = 1), (sc.run.frZones = Object.keys(sc.fr.visited).length));
  }
  R.it.write();
  sc.time.delayedCall(800, () => sc.world && prefetchNeighbors(sc, z));
  const D = ZN.dangerOf(z);
  // 지역 이름 배너는 띄우지 않는다 (2026-11-28 사용자 요청: 맵 이름 라벨 필요 없음 — 이름은 로딩 화면에서 본다)
  void D, void first;
}
// 탐험 시작: 거점의 어느 출구로 나갔느냐에 따라 그 방향 이웃 칸, 들어오는 쪽(거점을 바라보는 쪽) 출구 자리에서
//   ◀ 서문 → 서쪽 칸 오른쪽 끝 · ▶ 동문 → 동쪽 칸 왼쪽 끝 · ▲ 하늘 승강장 → 위 칸 아래 출구 · ▼ 갱도 승강기 → 아래 칸 위 출구
const HUB_DIR = { L: [-1, 0, "R"], R: [1, 0, "L"], U: [0, -1, "D"], D: [0, 1, "U"] };
let HUB_DEST = "R", HUB_ARRIVE = null;
// 거점에 들어올 때 설 자리: 돌아온 방향의 문 앞 (서쪽 구역에서 오면 서문, 위에서 오면 하늘 승강장 …), 그 밖엔 광장
export const hubArrivalX = (def) => { const k = HUB_ARRIVE; HUB_ARRIVE = null; return HUB4.ARRIVE_X[k] ?? def; };
export const setHubDest = (d) => (HUB_DEST = HUB_DIR[d] ? d : "R");
export function zoneBegin(sc) {
  ZN.setRunSeed(sc.fr?.runSeed ?? (Math.random() * 4294967295) >>> 0);
  let [dx, dy, side] = HUB_DIR[HUB_DEST] ?? HUB_DIR.R, c = ZN.cell(dx, dy);
  if (!c || c === ZN.HUB_ID || ZN.isLocked(c.id)) ([dx, dy, side] = HUB_DIR.R), (c = ZN.cell(1, 0));
  HUB_DEST = "R";
  let zr = null;
  try { zr = resumeRun(sc); } catch (e) { console.warn("resume", e); }
  const z0 = sc.frDuel ? ZN.BY_ID.d_duel : zr ?? c, rs = zr ? sc.frResume : null;
  sc.frDuel && (side = "L");
  // 첫 화면부터 로딩 화면으로 덮는다 (설계를 기다리는 동안 빈 시작 자리가 보이거나 움직이지 않게)
  const L = startLoad(sc, z0, () => arrive(sc, z0), { instant: 1 });
  ensurePlan(sc, z0).then(() => {
    if (sc.sys?.isActive?.() === !1 || !sc.world || L.dead) return;
    const p0 = arrivePos(sc.world, z0, z0.kind === "dungeon" && !sc.frDuel ? "L" : side);
    rs?.tx != null && rs.py > 0 ? sc.travelTo(z0.c0 * 32 + rs.tx, rs.face ?? 1, null, rs.py + 1) : sc.travelTo(p0.tile, 1, p0.row > 0 ? p0.row : null, p0.py > 0 ? p0.py : null);
    L.stage = "paint";
    L.t0 = L.t;
  });
  // 들어서자마자 한 번: 첫 로딩 중에 나가도 짐을 잃지 않게
  zr || saveSnap(sc, z0);
  R.it.write();
}
export const seenCount = () => Object.keys(sd().seen ?? {}).filter((k) => ZN.BY_ID[k]?.kind === "zone").length;
// 출구 물체
export function zoneObjs(evm, S, T, traits) {
  const sc = evm.s, W = sc.world;
  const z = ZN.zoneAtChunk(S.index);
  if (!z) return;
  for (const e of ZN.exitList(z)) {
    const { tile, row, py } = exitPos(W, z, e.at);
    if (Math.floor(tile / 32) !== S.index || row <= 0) continue;
    evm.objs.push(exitObj(sc, S.index, T + (tile - S.index * 32) * 16 + 8, py > 0 ? py : row * 16, z, e));
  }
  GF2.onChunk(evm, S, T);
  // 떠도는 정예 무리는 지웠다 (2026-11-28 사용자 요청)
}
const EXIT_LOOK = {
  L: { arrow: "◀", tex: "fg_gate_side", gy: 36, th: 84 },
  R: { arrow: "▶", tex: "fg_gate_side", gy: 36, th: 84 },
  U: { arrow: "▲", tex: "fg_gate_up", gy: 36, th: 84 },
  D: { arrow: "▼", tex: "fg_gate_down", gy: 20, th: 68 },
  DG: { arrow: "▼", tex: "fg_gate_down", gy: 20, th: 68 },
};
const dgName = (z) => { const d = GU.dgAt(GU.state(sd()), z.id); return d ? `${d.sealed ? "봉쇄 " : ""}던전 ${GU.RANKS[d.rank]}급` : "닫힌 던전"; };
function exitObj(sc, chunk, x, y, z, e) {
  const ADD = R.zt.BlendModes.ADD;
  const dst = e.to === ZN.HUB_ID ? null : ZN.BY_ID[e.to];
  const D = dst ? ZN.dangerOf(dst) : { color: 0xffe08a, css: "#ffe08a", name: "거점" };
  const L = EXIT_LOOK[e.at];
  const inDg = z.kind === "dungeon", tex = e.at === "DG" ? GF2.dgateKey(sc) : inDg ? GF2.doutKey(sc) : L.tex;
  const arch = sc.add.image(x, y + 1, tex).setOrigin(0.5, 1).setDepth(5);
  const glow = sc.add.image(x, y - L.gy, "fg_gate_glow").setTint(e.at === "DG" ? 0xff7a30 : inDg ? 0xfff0c0 : D.color).setBlendMode(ADD).setDepth(5.5).setAlpha(0.7);
  (e.at === "DG" || inDg) && glow.setTexture("vx_glow").setScale(2);
  const what = !dst ? "거점으로 귀환 (안전)" : e.at === "DG" ? dgName(z) : z.kind === "dungeon" ? "던전 밖으로" : dst.name;
  const prompt = `${L.arrow} ${what}${dst && z.kind !== "dungeon" ? ` · ${D.name}` : ""}`;
  const shut = dst && ZN.isLocked(dst.id);
  const tagTxt = (!dst ? "거점" : e.at === "DG" ? dgName(z) : e.at === "U" ? `▲ ${dst.short}` : e.at === "D" ? `▼ ${dst.short}` : dst.short) + (shut ? ` · ${ZN.lockTag(dst.id)}` : "");
  shut && (glow.setTint(0x6a6a72), arch.setTint(0x8a8a90));
  const tag = R.ct(sc, x, y - L.th, tagTxt, "tiny", shut ? "#9a9aa0" : D.css, { stroke: "#140e18", strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(6);
  e.at === "DG" && sc.fr && ((sc.fr.dgSeen ??= []).includes(z.id) || sc.fr.dgSeen.push(z.id));
  const o = { chunk, x, y, sprites: [arch, glow, tag], alive: !0, prompt };
  let t = Math.random() * 6, fxT = 0;
  const up = e.at === "U" ? -1 : e.at === "D" || e.at === "DG" ? 1 : 0;
  o.update = (dt) => {
    t += dt;
    glow.setAlpha((e.at === "DG" ? 0.15 : 0.55) + Math.sin(t * 2.4) * (e.at === "DG" ? 0.06 : 0.2)).setScale((e.at === "DG" || inDg ? 2 : 1) + Math.sin(t * 1.7) * 0.05);
    if (e.at === "DG" && Math.random() < dt * 26) for (const dx of [-35, 35]) sc.fx.burst("rise", x + dx + rnd(-2, 2), y - 46, 1, 0xff9a40);
    fxT -= dt;
    if (fxT <= 0) {
      fxT = 0.2;
      up < 0 ? sc.fx.burst("rise", x + rnd(-10, 10), y - 6, 1, D.color) : sc.fx.burst("glow", x + rnd(-11, 11), y - rnd(6, L.gy * 2 - 6), 1, D.color);
    }
  };
  o.interact = () => {
    if (sc.boss && !sc.boss.dead) return void sc.hud?.()?.toast("보스가 길을 막고 있다", "#ff8a7a");
    if (GF2.sealedIn(sc)) return void (sc.fx.text(sc.player.cx, sc.player.body.y - 44, "돌문이 닫혀 있다", "#ff9a8a"), R.j.play("thud", 0.6));
    const blk = e.at === "DG" ? GF2.gateBlock(z.id) : null;
    if (blk) return void (sc.fx.text(sc.player.cx, sc.player.body.y - 44, blk, "#ff9a8a"), R.j.play("error", 0.6));
    travel(sc, e.to, e.back);
  };
  return o;
}
// HUD: 거리 대신 구역 이름
export function zoneHudText(hud, run) {
  const z = zoneOfPlayer(run);
  if (!z) return !1;
  const D = ZN.dangerOf(z);
  hud.distText.text !== z.name && hud.distText.setText(z.name);
  const b = `${ZN.LAYER_NAME(z.y)} · ${D.name} ${D.label}   ·   [M] 구역 지도`;
  hud.bestText.text !== b && hud.bestText.setText(b);
  return !0;
}
export function zoneProgress(hud) {
  const run = hud.run, z = zoneOfPlayer(run);
  if (!z) return !1;
  // 위 가운데 진행 막대는 숨김 (2026-11-28). 값 계산은 그대로 둔다
  for (const n of [hud.progBg, hud.progFill, hud.progSkull, hud.progText, hud.progBest]) n?.visible && n.setVisible(!1);
  const t = run.world.gtx(run.player.x) - z.c0 * 32, len = (z.c1 - z.c0) * 32;
  hud.progFill.width = (hud.progBg.width - 2) * Math.max(0, Math.min(1, t / len));
  const dead = z.boss && run.bossDefeated.has(z.c1 - 2);
  hud.progSkull.setAlpha(z.boss && !dead ? 1 : 0.2);
  const ex = ZN.exitList(z).map((e) => EXIT_LOOK[e.at].arrow).join("");
  const s = z.boss && !dead ? `구역 끝에 보스 · 출구 ${ex}` : `출구 ${ex}`;
  hud.progText.text !== s && hud.progText.setText(s);
  return !0;
}
function toggleMap(hud) {
  if (hud.frMap) {
    for (const o of hud.frMap) o.destroy();
    hud.frMap = null;
    return;
  }
  const run = hud.run;
  if (!run?.fr) return;
  hud.frMap = WM.drawMap(hud, R, zoneOfPlayer(run), sd().seen ?? {}, mapExtra(run.fr.dgSeen ?? [], () => hud.frMap && toggleMap(hud)));
  R.j.play("open");
}

export const _ZN = ZN;
export const _ZG = ZG;
export const _exitPos = (world, z, at) => exitPos(world, z, at);
// 시험 도구용: 지금 쓰는 설계 캐시 (페이지에서 natgen을 따로 import하면 다른 모듈이 된다)
export const _plans = () => ZG.planCache;
export const _save = () => sd();
export const _giveGold = (n) => ((R.it.data.gold = (R.it.data.gold ?? 0) + n), R.it.write());
// 카메라가 지금 구역 밖(옆 구역)을 비추지 않게: 구역 왼쪽 끝 ~ 오른쪽 끝 - 화면 폭
// 자연 지형 나무·폐허 그림: 처음 쓸 때 한 번 그려 텍스처로 둔다
// 움직이는 장식 층에 넘길 지금 구역의 설계 (설계가 준비된 자연 지형 구역만)
// 소리 공간: 뒷벽으로 둘러싸인 곳(굴·신전·던전) 1, 땅속 0.8, 트인 곳 0 → 효과음 울림·동굴 환경음
function audioSpace(sc) {
  const z = zoneOfPlayer(sc);
  if (!z || !planReady(sc, z)) return 0;
  const P = ZG.planOf(z, planOpts(sc, z));
  if (!P) return 0;
  const px = sc.player.cx - sc.world.lx(z.c0 * 32), py = sc.player.cy;
  if ((P.walls ?? []).some((w) => px >= w.x0 && px < w.x1 && py >= w.y0 && py < w.y1)) return 1;
  const surf = P.h ? P.h[Math.max(0, Math.min(P.h.length - 1, Math.round(px / 4)))] : 1e9;
  return py > surf + 24 ? 0.8 : 0;
}
// 장치(사다리·승강기·무너지는 판…)가 있는 구역 플랜
export const devMove = DEV.devMove;
// ④ 보스 방: 옛 투기장(엔진 조각 2개 + 문 칸)은 쓰지 않는다
export const NEW_BOSS = 1;
// ④ 보스 방: 지금 구역의 설계 (방이 있는 구역만)
function bossSrc(sc) {
  const z = zoneOfPlayer(sc);
  if (!z || z.kind !== "zone" || !planReady(sc, z)) return null;
  const P = ZG.planOf(z, planOpts(sc, z));
  return P?.boss ? { key: z.id + ":" + P.seed, P, z, ox: sc.world.lx(z.c0 * 32), gx0: z.c0 * 512 } : null;
}
function devSrc(sc) {
  const z = zoneOfPlayer(sc);
  if (!z || !planReady(sc, z)) return null;
  const P = ZG.planOf(z, planOpts(sc, z));
  if (!P || !P.spec || !P.spec.some((r) => r.t >= 13 || r.t === 10)) return null;
  return { key: z.id + ":" + P.seed, P, ox: sc.world.lx(z.c0 * 32), gx0: z.c0 * 512 };
}
function natAnimSrc(sc) {
  const z = zoneOfPlayer(sc);
  if (!z || !planReady(sc, z)) return null;
  const P = ZG.planOf(z, planOpts(sc, z));
  if (!P || !P.props || !P.props.length) return null;
  const key = z.id + ":" + P.seed, ox = sc.world.lx(z.c0 * 32);
  if (sc._naWarm !== key) {
    sc._naWarm = key;
    const px = sc.player.cx - ox, py = sc.player.cy, seen = new Map();
    for (const p of P.props) {
      const k = [p.k, p.s, p.v, p.acc, p.sc ?? 1, p.g ?? 0, p.ext ? 1 : 0].join(":"), d = Math.abs(p.x - px) + Math.abs(p.y - py) * 0.5;
      (!seen.has(k) || seen.get(k).d > d) && seen.set(k, { p, d });
    }
    warmProps(key, [...seen.values()].sort((a, b) => a.d - b.d).map((q) => q.p), z.reg?.pal);
  }
  return { key, P, ox };
}
export function natDecorTex(scene, key) {
  if (scene.textures.exists(key)) return;
  const D = paintDeco(key);
  const cv = document.createElement("canvas");
  cv.width = D.w;
  cv.height = D.h;
  const cx = cv.getContext("2d");
  const im = cx.createImageData(D.w, D.h);
  im.data.set(D.data);
  cx.putImageData(im, 0, 0);
  scene.textures.addCanvas(key, cv);
}
export function zoneCam(sc, camX) {
  const z = zoneOfPlayer(sc);
  if (!z) return camX;
  const l = sc.world.lx(z.c0 * 32), r = sc.world.lx(z.c1 * 32) - R.ot;
  return r > l ? Math.min(r, Math.max(l, camX)) : camX;
}
// ── 구역 설계를 다른 스레드에서 (큰 구역은 몇 초 걸린다: 그동안 화면이 멈추지 않게) ──
let NW = null, NW_N = 0;
const NW_JOBS = new Map(), NW_PEND = new Map();
function natWorker() {
  if (NW !== null) return NW;
  try {
    NW = new Worker(new URL("./natworker.js", import.meta.url), { type: "module" });
    NW.onmessage = (ev) => {
      const j = NW_JOBS.get(ev.data.id);
      NW_JOBS.delete(ev.data.id);
      j && (ev.data.error ? j.reject(ev.data.error) : j.resolve(ev.data.data));
    };
    NW.onerror = () => {
      NW = !1;
      for (const j of NW_JOBS.values()) j.reject("worker");
      NW_JOBS.clear();
    };
  } catch {
    NW = !1;
  }
  return NW;
}
const planOpts = (sc, z) => ({ seed: sc.world.gen.seed, Ft: R.Ft, up: z.kind === "zone" ? ZN.upChunk(z) : -1, down: z.kind === "zone" ? ZN.downChunk(z) : -1 });
export const planReady = (sc, z) => !z || ZG.hasPlan(z, sc.world.gen.seed);
// 설계가 준비되면 풀리는 약속 (이미 있으면 바로). 작업 스레드가 없으면 그냥 풀린다(필요할 때 그 자리에서 만든다)
export function ensurePlan(sc, z) {
  if (!z || planReady(sc, z)) return Promise.resolve();
  const o = planOpts(sc, z), key = ZG.planKey(z, o.seed);
  if (NW_PEND.has(key)) return NW_PEND.get(key);
  const W = natWorker();
  if (!W) return Promise.resolve();
  const zz = { id: z.id, kind: z.kind, c0: z.c0, c1: z.c1, x: z.x, y: z.y, boss: z.boss };
  const p = new Promise((res, rej) => {
    const id = ++NW_N;
    NW_JOBS.set(id, { resolve: res, reject: rej });
    W.postMessage({ id, z: zz, o });
  })
    .then((data) => void ZG.adoptPlan(z, o.seed, data))
    .catch((e) => console.warn("zone plan worker failed", e))
    .finally(() => NW_PEND.delete(key));
  NW_PEND.set(key, p);
  return p;
}
// 이웃 구역을 미리 (갈 수 있는 출구 쪽)
function prefetchNeighbors(sc, z) {
  const zz = z.kind === "dungeon" ? ZN.zoneOfPocket(z) : z;
  if (!zz) return;
  // 지금 구역과 이웃 구역 몬스터 그림을 뒤에서 미리
  // 이웃 구역 몬스터 그림 + 배경 그림(로딩 화면에 바로 보이게 · 2026-11-28)을 뒤에서 미리
  const pre = (q) => (q?.reg?.id && !sc.textures.exists(`bg_${q.reg.id}_sky`) && HOOKS.bg?.(sc, q.reg), q?.reg?.layers && FOES.preloadRegion(sc, -1, Object.values(q.reg.layers).flatMap((b) => [...b.enemies.map((e) => e.id), ...b.elites])));
  pre(zz);
  for (const e of ZN.exitList(zz)) {
    const t = ZN.BY_ID[e.to];
    t && (ensurePlan(sc, t), pre(t));
  }
}
// "지형을 만드는 중" 표시 (화면이 어두워진 동안)
function loadingNote(sc, on) {
  const hud = sc.hud?.();
  if (!hud) return;
  if (on && !hud.frLoading) hud.frLoading = R.ct(hud, R.ot / 2, R.xt / 2, "지형을 만드는 중…", "body", "#f2e6c4").setOrigin(0.5).setDepth(900).setScrollFactor(0);
  else if (!on && hud.frLoading) (hud.frLoading.destroy(), (hud.frLoading = null));
}
// 설계가 준비된 뒤 f() (준비 안 됐으면 안내 글을 띄우고 기다린다)
function whenPlanned(sc, z, f) {
  if (planReady(sc, z)) return f();
  loadingNote(sc, !0);
  ensurePlan(sc, z).then(() => {
    loadingNote(sc, !1);
    sc.sys?.isActive?.() !== !1 && sc.world && f();
  });
}


// ── 운명 보드 (V키) ─────────────────────────────────
// 가운데 → 직업 사슬(T1~T2) → 계통마다 티어 사슬(T3~T6) → 장비 전문화 마디(0~100)
// 끌어서 움직이고 휠로 확대·축소. 마디에 올리면 정보, 누르면 그 마디로 이동.
export function toggleDestiny(scene) {
  if (scene.frDestiny) return void closeDestiny(scene);
  if (scene.frBag || (scene.run && (scene.run.player?.dead || scene.run.dying))) return;
  IT.bindDestiny(R.it.data);
  const D = (scene.frDestiny = { objs: [], z: 0.45, x: 0, y: 0, drag: null, hover: null });
  D.esc = () => closeDestiny(scene);
  scene.input.keyboard.on("keydown-ESC", D.esc);
  R.j.play("open");
  buildDestiny(scene);
}
function closeDestiny(scene) {
  const D = scene.frDestiny;
  if (!D) return;
  for (const o of D.objs) o.destroy();
  scene.input.keyboard.off("keydown-ESC", D.esc);
  scene.input.off("pointerdown", D.onDown);
  scene.input.off("pointermove", D.onMove);
  scene.input.off("pointerup", D.onUp);
  scene.input.off("wheel", D.onWheel);
  scene.frDestiny = null;
  scene.frDsAt = scene.time.now; // 같은 ESC로 일시정지까지 열리지 않게
  R.j.play("click");
}
// 배치: 직업마다 같은 각도, 그 안에서 장비마다 같은 몫 → 계통 각도 = 장비 평균
function destinyLayout() {
  const web = IT.destinyWeb();
  const SEC = (Math.PI * 2) / web.length;
  const nodes = [], links = [];
  const P = (r, ang) => [Math.cos(ang) * r, Math.sin(ang) * r];
  const root = { kind: "root", x: 0, y: 0, r: 34 };
  nodes.push(root);
  const C1 = 190, L1 = 460, S1 = 720;
  web.forEach((C, ci) => {
    const cnt = C.lines.reduce((t, L) => t + L.items.length, 0);
    const slot = (SEC * 0.92) / cnt;
    let a = -Math.PI / 2 + ci * SEC - SEC * 0.46;
    const ca = -Math.PI / 2 + ci * SEC;
    const [cx, cy] = P(C1, ca);
    const cn = { kind: "class", C, x: cx, y: cy, r: 30, ang: ca };
    nodes.push(cn), links.push([root, cn]);
    for (const L of C.lines) {
      const a0 = a;
      a += slot * L.items.length;
      const la = (a0 + a) / 2;
      const [x, y] = P(L1, la);
      const ln = { kind: "line", C, L, x, y, r: 22, ang: la };
      nodes.push(ln), links.push([cn, ln]);
      L.items.forEach((id, k) => {
        const ia = a0 + slot * (k + 0.5);
        const [sx, sy] = P(S1 + (L.items.length > 2 ? (k % 2) * 64 : 0), ia);
        const n = { kind: "spec", C, L, id, x: sx, y: sy, r: 17, ang: ia };
        nodes.push(n), links.push([ln, n]);
      });
    }
  });
  return { nodes, links, R: S1 + 170 };
}
function buildDestiny(scene) {
  const D = scene.frDestiny;
  const { ct, ot: W, xt: H } = R;
  const DEP = 9000;
  const add = (o, d = 0) => (o.setScrollFactor?.(0), o.setDepth?.(DEP + d), D.objs.push(o), o);
  const hex = (css) => Number("0x" + css.slice(1));
  D.labels = [];
  const L = (D.L = D.L ?? destinyLayout());
  add(scene.add.rectangle(0, 0, W, H, 0x05060c, 1).setOrigin(0).setInteractive(), 0);
  const world = add(scene.add.container(W / 2, H / 2), 1);
  const g = scene.add.graphics();
  world.add(g);
  for (let i = 0; i < 700; i++) {
    const a = i * 2.39996, r = Math.sqrt(i / 700) * L.R * 1.2;
    g.fillStyle(0x9aa8e0, 0.1 + (i % 7) * 0.035).fillCircle(Math.cos(a) * r + ((i * 37) % 23) - 11, Math.sin(a) * r + ((i * 53) % 19) - 9, (i % 4) * 0.5 + 0.6);
  }
  // 직업 구역 경계 (옅은 부채꼴 선)
  const web = IT.destinyWeb(), SEC = (Math.PI * 2) / web.length;
  web.forEach((C, ci) => {
    const b = -Math.PI / 2 + ci * SEC + SEC / 2;
    g.lineStyle(1, 0x2a3054, 0.7).lineBetween(Math.cos(b) * 110, Math.sin(b) * 110, Math.cos(b) * L.R, Math.sin(b) * L.R);
  });
  const lvCol = (lv) => hex(IT.GRADE_CSS[Math.max(1, Math.min(6, 1 + Math.floor(lv / 17)))]);
  const st = (n) => {
    if (n.kind === "root") return { on: 1, prog: 0, col: 0xffe6a0 };
    if (n.kind === "class") {
      const k = `c:${n.C.id}`, lv = IT.levelOf(k);
      return { on: 1, lv, prog: IT.progOf(k), col: lvCol(lv) };
    }
    const k = n.kind === "line" ? n.L.key : `i:${n.id}`, lv = IT.levelOf(k);
    return { on: IT.fameOf(k) > 0, lv, prog: IT.progOf(k), col: lvCol(lv) };
  };
  for (const [a, b] of L.links) {
    const lit = st(a).on && st(b).on; // 양쪽이 다 열려야 금빛 (길이 끊겨 보이지 않게)
    const w = b.kind === "class" ? 7 : b.kind === "line" ? 5 : 3;
    g.lineStyle(w + 4, 0x000000, 0.5).lineBetween(a.x, a.y, b.x, b.y);
    g.lineStyle(w, lit ? 0xd8a840 : 0x2c3048, 1).lineBetween(a.x, a.y, b.x, b.y);
    lit && g.lineStyle(w * 0.35, 0xfff0b0, 0.9).lineBetween(a.x, a.y, b.x, b.y);
  }
  const hexPts = (x, y, r) => Array.from({ length: 6 }, (_, i) => ({ x: x + Math.cos(Math.PI / 6 + (i * Math.PI) / 3) * r, y: y + Math.sin(Math.PI / 6 + (i * Math.PI) / 3) * r }));
  const label = (x, y, s, size, col, o = {}, minZ = 0, dy = 0) => {
    const t = add(ct(scene, 0, 0, s, size, col, { stroke: "#05060c", strokeThickness: 4, ...o }), 3);
    D.labels.push({ t, x, y, minZ, dy });
    return t;
  };
  const plate = { backgroundColor: "#05060cd8", padding: { x: 3, y: 1 }, strokeThickness: 0 };
  for (const n of L.nodes) {
    const s = st(n);
    const { x, y, r } = n;
    s.on && g.fillStyle(s.col, 0.16).fillCircle(x, y, r * 1.6);
    g.fillStyle(0x000000, 0.6).fillPoints(hexPts(x, y + 3, r + 4), !0);
    g.fillStyle(s.on ? 0x2a2214 : 0x12141e, 1).fillPoints(hexPts(x, y, r + 3), !0);
    g.lineStyle(2, s.on ? 0xe8c060 : 0x3a3e58, 1).strokePoints(hexPts(x, y, r + 3), !0);
    g.fillStyle(s.on ? s.col : 0x1e2232, 1).fillPoints(hexPts(x, y, r * 0.78), !0);
    s.on && g.fillStyle(0xffffff, 0.25).fillPoints(hexPts(x, y - r * 0.15, r * 0.42), !0);
    if (s.prog > 0 && s.prog < 1) g.lineStyle(3, 0xffd060, 1).beginPath().arc(x, y, r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.prog).strokePath();
    const dark = { stroke: "#ffffff", strokeThickness: 2 };
    if (n.kind === "root") label(x, y, "운명", "body", "#140e08", { stroke: "#ffe6a0", strokeThickness: 2 }).setOrigin(0.5, 0.5);
    else {
      label(x, y, `${s.lv}`, n.kind === "class" ? "body" : "small", s.on ? "#140e08" : "#8a8ea8", s.on ? dark : {}, n.kind === "class" ? 0.3 : n.kind === "line" ? 0.45 : 0.7).setOrigin(0.5, 0.5);
      if (n.kind === "class") {
        const pa = n.ang + Math.PI / 2, px = Math.cos(pa), py = Math.sin(pa);
        label(x + px * (r + 10), y + py * (r + 10), n.C.name, "big", "#ffe6a0", plate, 0).setOrigin(px > 0.3 ? 0 : px < -0.3 ? 1 : 0.5, py > 0.3 ? 0 : py < -0.3 ? 1 : 0.5);
      } else if (n.kind === "line") label(x, y + r + 4, `${n.L.name} · T${IT.lineTier(n.L.key)}`, "small", "#d8d0f0", plate, 0.6, 4).setOrigin(0.5, 0);
      else label(x, y + r + 4, IT.BASE[n.id]?.name ?? n.id, "tiny", s.on ? "#fff4d8" : "#a8acc8", plate, 1.0, 4).setOrigin(0.5, 0);
    }
  }
  const size = Math.ceil(L.R * 2.3);
  const key = "fr_destiny_rt";
  const rt = scene.add.renderTexture(0, 0, size, size).setOrigin(0.5);
  world.remove(g);
  rt.draw(g, size / 2, size / 2);
  g.destroy();
  world.addAt(rt, 0);
  D.hl = scene.add.graphics();
  world.add(D.hl);
  const ui = (x, y, s, size, col, o = {}) => add(ct(scene, x, y, s, size, col, { stroke: "#05060c", strokeThickness: 3, ...o }), 6);
  // 알비온식 위·아래 짙은 철판 띠 (2026-11-29) — 조작 안내 글 없음
  ALB.makeArt(scene);
  add(scene.add.image(-4, -6, ALB.darkPanelKey(scene, W + 8, 38, 17)).setOrigin(0), 5);
  add(scene.add.rectangle(0, 32, W, 1, 0xd8a860, 0.6).setOrigin(0), 5);
  add(ct(scene, 14, 9, "운명 보드", "body", "#e2bf98", ALB.darkStyle), 6);
  // 직업 레벨 요약 (위 띠 오른쪽)
  let sx0 = W - 36;
  for (const C of [...IT.destinyWeb()].reverse()) {
    const t = add(ct(scene, sx0, 11, `${IT.levelOf(`c:${C.id}`)}`, "small", "#f4e6d0", ALB.darkStyle).setOrigin(1, 0), 6);
    const n2 = add(ct(scene, sx0 - t.width - 4, 12, C.name, "tiny", "#a89a8a", ALB.darkStyle).setOrigin(1, 0), 6);
    sx0 -= t.width + n2.width + 16;
  }
  const cl = add(scene.add.image(W - 22, 8, "alb_close").setOrigin(0).setInteractive({ useHandCursor: !0 }), 7);
  cl.on("pointerover", () => cl.setTexture("alb_close_hov"));
  cl.on("pointerout", () => cl.setTexture("alb_close"));
  cl.on("pointerdown", () => closeDestiny(scene));
  add(scene.add.image(-4, H - 50, ALB.darkPanelKey(scene, W + 8, 56, 18)).setOrigin(0), 5);
  add(scene.add.rectangle(0, H - 51, W, 1, 0xd8a860, 0.6).setOrigin(0), 5);
  D.t1 = add(ct(scene, 14, H - 43, "", "body", "#e2bf98", ALB.darkStyle), 6);
  D.t2 = add(ct(scene, 14, H - 22, "", "tiny", "#c8b8a0", { ...ALB.darkStyle, wordWrap: { width: W - 28, useAdvancedWrap: !0 } }), 6);
  const fp = (f, nxt) => (nxt ? `명성 ${Math.floor(f)} / ${nxt}` : `명성 ${Math.floor(f)}`);
  const nextTier = (lv) => IT.TIER_LV.findIndex((x, t) => t >= 2 && lv < x);
  D.info = (n) => {
    if (!n || n.kind === "root") return (D.t1.setText("운명"), D.t2.setText("높은 티어 지역의 강한 적일수록 명성을 많이 준다 · 정예 x3 · 희귀 정예 x8 · 보스 x10"));
    const k = n.kind === "class" ? `c:${n.C.id}` : n.kind === "line" ? n.L.key : `i:${n.id}`;
    const lv = IT.levelOf(k), f = IT.fameOf(k), nx = lv < IT.LV_MAX ? IT.levelNeed(lv + 1) : 0;
    const fame = nx ? `명성 ${Math.floor(f)} / ${nx}` : `명성 ${Math.floor(f)}`;
    if (n.kind === "class") return (D.t1.setText(`${n.C.name} · ${lv}레벨`), D.t2.setText(`${fame} · ${n.C.desc} · 아래 계통 전부의 명성이 모인다`));
    if (n.kind === "line") {
      const t = IT.lineTier(n.L.key), nt = nextTier(lv);
      return (D.t1.setText(`${n.C.name} › ${n.L.name} · ${lv}레벨 · T${t} 장착`), D.t2.setText(`${fame} · ${nt > 0 ? `${IT.TIER_LV[nt]}레벨에 T${nt}` : "T6까지 열림"} · 계통 위력 +${(lv * 0.2).toFixed(1)}% · 장비 ${n.L.items.length}개`));
    }
    return (D.t1.setText(`${IT.BASE[n.id]?.name ?? n.id} 전문화 · ${lv}레벨`), D.t2.setText(`${fame} · 이 장비 위력 +${(lv * 0.2).toFixed(1)}% · 같은 계통 다른 장비에도 조금씩 · ${n.C.name} › ${n.L.name}`));
  };
  D.info(null);
  const apply = () => {
    const lim = L.R * D.z;
    D.x = Math.max(-lim, Math.min(lim, D.x));
    D.y = Math.max(-lim, Math.min(lim, D.y));
    world.setPosition(W / 2 + D.x, H / 2 + D.y).setScale(D.z);
    for (const l of D.labels) {
      const sx = W / 2 + D.x + l.x * D.z, sy = H / 2 + D.y + (l.y - (l.dy ?? 0)) * D.z + (l.dy ?? 0);
      const vis = D.z >= l.minZ && sx > -80 && sx < W + 80 && sy > 30 && sy < H - 50;
      l.t.setVisible(vis);
      vis && l.t.setPosition(Math.round(sx), Math.round(sy));
    }
  };
  D.apply = apply;
  apply();
  const pick = (px, py) => {
    const wx = (px - W / 2 - D.x) / D.z, wy = (py - H / 2 - D.y) / D.z;
    let best = null, bd = 1e9;
    for (const n of L.nodes) {
      const d = Math.hypot(n.x - wx, n.y - wy);
      d < n.r + 8 && d < bd && ((bd = d), (best = n));
    }
    return best;
  };
  D.tip = add(ct(scene, 0, 0, "", "small", "#f4e6d0", { backgroundColor: "#1a1a1ef0", padding: { x: 6, y: 3 } }), 8).setVisible(!1);
  const tipName = (n) => (n.kind === "root" ? "운명" : n.kind === "class" ? `${n.C.name}  ${IT.levelOf(`c:${n.C.id}`)}레벨` : n.kind === "line" ? `${n.L.name}  ${IT.levelOf(n.L.key)}레벨 · T${IT.lineTier(n.L.key)}` : `${IT.BASE[n.id]?.name ?? n.id}  ${IT.specLevel(n.id)}레벨`);
  const hover = (n, px, py) => {
    n && D.tip.setPosition(Math.min(W - D.tip.width - 4, px + 12), Math.max(36, py - 22));
    if (n === D.hover) return;
    D.hover = n;
    D.hl.clear();
    n && D.hl.lineStyle(3, 0xffffff, 0.95).strokePoints(hexPts(n.x, n.y, n.r + 6), !0);
    D.tip.setVisible(!!n);
    n && (D.tip.setText(tipName(n)), D.tip.setPosition(Math.min(W - D.tip.width - 4, px + 12), Math.max(36, py - 22)));
    D.info(n);
  };
  D.onDown = (p) => (D.drag = { x: p.x, y: p.y, ox: D.x, oy: D.y, moved: 0 });
  D.onMove = (p) => {
    if (D.drag && p.isDown) {
      D.drag.moved = Math.max(D.drag.moved, Math.hypot(p.x - D.drag.x, p.y - D.drag.y));
      D.tip.setVisible(!1);
      D.x = D.drag.ox + (p.x - D.drag.x);
      D.y = D.drag.oy + (p.y - D.drag.y);
      apply();
    } else if (p.y > 34 && p.y < H - 52) hover(pick(p.x, p.y), p.x, p.y);
    else hover(null);
  };
  D.onUp = (p) => {
    const dr = D.drag;
    D.drag = null;
    if (!dr || dr.moved > 5) return;
    const n = pick(p.x, p.y);
    if (!n) return;
    R.j.play("click");
    const o = { x: D.x, y: D.y };
    scene.tweens.add({ targets: o, x: -n.x * D.z, y: -n.y * D.z, duration: 260, ease: "Cubic.easeOut", onUpdate: () => ((D.x = o.x), (D.y = o.y), apply()) });
  };
  D.onWheel = (p, _o, _dx, dy) => {
    const z0 = D.z, z1 = Math.max(0.14, Math.min(2.2, z0 * (dy > 0 ? 0.88 : 1.14)));
    const cx = p.x - W / 2, cy = p.y - H / 2;
    D.x = cx - ((cx - D.x) * z1) / z0;
    D.y = cy - ((cy - D.y) * z1) / z0;
    D.z = z1;
    apply();
  };
  scene.input.on("pointerdown", D.onDown);
  scene.input.on("pointermove", D.onMove);
  scene.input.on("pointerup", D.onUp);
  scene.input.on("wheel", D.onWheel);
}
// 일시정지 메뉴에서 쓰는 것 (2026-11-28)
export const toggleMapHud = (hud) => toggleMap(hud);
export const zoneNameOf = (sc) => zoneOfPlayer(sc)?.name ?? null;
// 도구용 (tools/baltest.mjs)
export const _rollChest = rollChest, _lootValue = LT.lootValue;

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
  if (el) PFX.play(sc, el, "burst", sz, x, y);
  else { const [P, tag] = zonePal(sc); const k = PFX.ensure(sc, "earth", "burst", sz, P, tag); const sp = sc.add.sprite(x, y, k, 0).setDepth(29); sp.play(k); sp.once("animationcomplete", () => sp.destroy()); }
  SKF.dust(sc, x, groundY(sc, x, y), Math.min(8, 2 + Math.round(aoe / 12)), { sp: 1 });
}
// 몬스터 도트 발사체 꼬리: 빛 번짐 대신 1~2칸 도트가 뒤에 남았다 흩어짐 (구슬 색 둘째 · 셋째 단계)
export function foeTrail(host, E) {
  const sc = host, k = E.pfx, P = /_z[0-9a-f]+$/.test(k) ? PFX.pal5Of(sc.__zoneCol ?? 0x8a88f0) : PFX.PAL5[k.split("_")[1]] ?? PFX.PAL5.arcane;
  const o = sc.add.rectangle(Math.round(E.x - E.vx * 0.02), Math.round(E.y - E.vy * 0.02), 2, Math.random() < 0.5 ? 2 : 1, P[1 + Math.floor(Math.random() * 2)]).setDepth(24.9);
  sc.tweens.add({ targets: o, alpha: 0, y: o.y + (Math.random() - 0.3) * 4, duration: 220, onComplete: () => o.destroy() });
}

// ── 옛 고리 · 터짐 애니를 도트판으로 (② 2-9) ── 몬스터 · 보스 · 무기 쪽 fx.anim("ring" | "explode") 80여 곳을 한 곳에서 바꾼다
//   고리: 흰 3칸 굵은 원(물들여 덧칠) 대신 점선 도트 고리, 색 5단계로 밝음 → 어두움 · scaleY 그대로(납작한 땅 고리) · follow 따라감
//   터짐: 흰 원 + 둥근 알갱이 대신 pfx 터짐(물들인 색이 있으면 그 색 5단계로 구움) · 큰 것은 도트 고리를 덧붙임
export function pxAnim(sc, key, x, y, o = {}) {
  if (!sc?.add || !sc.textures) return !1;
  const sx = o.scale ?? 1, sy = o.scaleY ?? sx, F = o.follow;
  if (key === "ring") {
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
    const k = t == null ? PFX.ensure(sc, "fire", "burst", size) : PFX.ensure(sc, "fire", "burst", size, PFX.pal5Of(t), "t" + t.toString(16));
    const sp = sc.add.sprite(x, y, k, 0).setDepth(o.depth ?? 29);
    sp.play(k), sp.once("animationcomplete", () => sp.destroy());
    r > 40 && pxAnim(sc, "ring", x, y, { scale: r / 34, tint: t ?? 0xff8a24 });
    return !0;
  }
  return !1;
}
