// 훈련 · 거리 보상 · 능력치 계산(computeStats) · 진화 · 부여
import { ARMOR_BY_ID } from "./data/armors.js";
import { WEAPON_BY_ID } from "./data/weapons.js";
import { SKILL_UP, SYNERGIES } from "./data/skills.js";
import { BASE_STATS, COMBAT, PHYS } from "./rules.js";

export const ELEM_COLORS = {
    phys: "#ffffff",
    fire: "#ff9040",
    ice: "#90e0ff",
    poison: "#a0e060",
    dark: "#d090ff",
    arcane: "#a0b8ff",
    lightning: "#fff070",
    wind: "#c8ffe0",
    earth: "#e0b878",
    light: "#fff8c0",
  },
  TRAININGS = [
    {
      id: "maxHp",
      name: "최대 체력",
      desc: "생존력 증가",
      maxLevel: 30,
      fmt: "flat",
      costBase: 40,
      costGrowth: 1.2,
      tiers: [
        { upTo: 10, value: 15 },
        { upTo: 20, value: 9 },
        { upTo: 30, value: 5 },
      ],
    },
    {
      id: "atk",
      name: "공격력",
      desc: "모든 공격 피해 증가",
      maxLevel: 30,
      fmt: "flat",
      costBase: 45,
      costGrowth: 1.21,
      tiers: [
        { upTo: 10, value: 1.5 },
        { upTo: 20, value: 1 },
        { upTo: 30, value: 0.6 },
      ],
    },
    {
      id: "def",
      name: "방어력",
      desc: "받는 피해 감소 (갑옷과 합산)",
      maxLevel: 30,
      fmt: "flat",
      costBase: 40,
      costGrowth: 1.2,
      tiers: [
        { upTo: 10, value: 2 },
        { upTo: 20, value: 1.5 },
        { upTo: 30, value: 1 },
      ],
    },
    {
      id: "moveSpeed",
      name: "이동 속도",
      desc: "빠른 탐험과 회피",
      maxLevel: 10,
      fmt: "pct",
      costBase: 60,
      costGrowth: 1.3,
      tiers: [
        { upTo: 5, value: 0.03 },
        { upTo: 10, value: 0.02 },
      ],
    },
    {
      id: "attackSpeed",
      name: "공격 속도",
      desc: "연속 공격 효율 증가",
      maxLevel: 20,
      fmt: "pct",
      costBase: 60,
      costGrowth: 1.24,
      tiers: [
        { upTo: 10, value: 0.03 },
        { upTo: 20, value: 0.015 },
      ],
    },
    {
      id: "critChance",
      name: "치명타 확률",
      desc: "치명타 발생 확률",
      maxLevel: 20,
      fmt: "pct",
      costBase: 55,
      costGrowth: 1.24,
      tiers: [
        { upTo: 5, value: 0.02 },
        { upTo: 20, value: 0.01 },
      ],
    },
    {
      id: "critDamage",
      name: "치명타 피해",
      desc: "치명타 시 추가 피해",
      maxLevel: 20,
      fmt: "pct",
      costBase: 55,
      costGrowth: 1.23,
      tiers: [
        { upTo: 10, value: 0.08 },
        { upTo: 20, value: 0.05 },
      ],
    },
    {
      id: "skillPower",
      name: "스킬 위력",
      desc: "액티브 스킬 피해 증가",
      maxLevel: 20,
      fmt: "pct",
      costBase: 55,
      costGrowth: 1.23,
      tiers: [
        { upTo: 10, value: 0.06 },
        { upTo: 20, value: 0.04 },
      ],
    },
    {
      id: "healEff",
      name: "회복 효율",
      desc: "모든 회복 효과 증가",
      maxLevel: 10,
      fmt: "pct",
      costBase: 50,
      costGrowth: 1.28,
      tiers: [{ upTo: 10, value: 0.08 }],
    },
    {
      id: "goldGain",
      name: "골드 획득",
      desc: "골드 획득량 소폭 증가",
      maxLevel: 10,
      fmt: "pct",
      costBase: 80,
      costGrowth: 1.32,
      tiers: [{ upTo: 10, value: 0.04 }],
    },
  ];

Object.fromEntries(TRAININGS.map((A) => [A.id, A]));

export function trainValue(A, S) {
  let T = 0,
    C = 0;
  for (const E of A.tiers) {
    const R = Math.max(0, Math.min(S, E.upTo) - C);
    ((T += R * E.value), (C = E.upTo));
  }
  return T;
}

export const DIST_MILESTONES = [
  { dist: 250, gold: 60, desc: "첫 발걸음" },
  { dist: 500, gold: 100, desc: "골드 보너스" },
  { dist: 1e3, gold: 250, desc: "골드 보너스" },
  { dist: 1500, gold: 350, desc: "골드 보너스" },
  {
    dist: 2e3,
    gold: 500,
    desc: "골드 보너스",
  },
  { dist: 3e3, gold: 800, desc: "골드 보너스" },
  { dist: 4e3, gold: 1e3, desc: "골드 보너스" },
  { dist: 5e3, gold: 1500, desc: "골드 보너스" },
  { dist: 7500, gold: 2500, desc: "골드 보너스" },
  { dist: 1e4, gold: 5e3, title: "화로의 계승자", desc: "칭호와 대량의 골드" },
  { dist: 12e3, gold: 6e3, desc: "골드 보너스" },
  { dist: 16e3, gold: 1e4, title: "끝없는 방랑자", desc: "칭호와 대량의 골드" },
];

export function milestoneAt(A) {
  const S = DIST_MILESTONES.find((T) => T.dist === A);
  if (S) return S;
  if (A > 16e3 && A % 2e3 === 0) {
    const T = (A - 16e3) / 2e3;
    return {
      dist: A,
      gold: 1e4 + T * 3e3,
      desc: `끝없는 경계 ${T}단계 돌파`,
      title: T % 5 === 0 ? `심연의 개척자 ${T / 5}` : void 0,
    };
  }
  return null;
}

export function nextMilestones(A, S) {
  const T = [];
  for (const E of DIST_MILESTONES) E.dist > A && T.length < S && T.push(E);
  let C = Math.max(18e3, Math.ceil((A + 1) / 2e3) * 2e3);
  for (; T.length < S;) {
    const E = milestoneAt(C);
    (E && C > A && T.push(E), (C += 2e3));
  }
  return T;
}

export const UNLOCK_NAMES = {
  tier2_weapons: "2단계 무기",
  steel_armor: "강철 갑옷",
  tier2_skills: "2단계 스킬",
  slot4: "4번째 스킬 슬롯",
  adv_armor: "고급 갑옷",
  tier3_skills: "3단계 스킬",
  rare_weapons: "희귀 무기",
  adv_upgrade: "고급 강화",
  abyss_armor: "심연 갑옷",
};

function emptyBonus() {
  return {
    critChance: 0,
    critDamage: 0,
    specialCount: 0,
    pierce: 0,
    range: 0,
    statusChance: 0,
    specialPower: 0,
    attackSpeed: 0,
    lifesteal: 0,
    specialRadius: 0,
    armorBreak: 0,
    comboWave: 0,
    stunDur: 0,
    specialCdr: 0,
  };
}

export function weaponLevelBonus(A, S) {
  const T = emptyBonus(),
    C = WEAPON_BY_ID[A];
  if (!C) return T;
  for (const E of C.upgrade.perks) if (S >= E.level) for (const [R, h] of Object.entries(E.mods)) T[R] += h;
  return T;
}

function trainBonus(A, S) {
  const T = TRAININGS.find((C) => C.id === S);
  return trainValue(T, A.training[S] ?? 0);
}

function activeSynergies(A) {
  const S = new Set(),
    T = A.weapons.filter(Boolean),
    C = A.skills.filter(Boolean);
  for (const E of SYNERGIES)
    (E.weapon && !E.weapon.some((R) => T.includes(R))) ||
      (E.armor && !E.armor.includes(A.armor)) ||
      (E.skill && !E.skill.some((R) => C.includes(R))) ||
      S.add(E.id);
  return S;
}

export function computeStats(A, S) {
  const T = S ?? A.equip,
    C = (p) => trainBonus(A, p),
    E = ARMOR_BY_ID[T.armor] ?? ARMOR_BY_ID.cloth,
    R = A.armors[E.id] ?? 0,
    h = E.passive.base + E.passive.perLevel * R,
    m = R >= 5,
    t = R >= 10;
  let a = BASE_STATS.maxHp + C("maxHp"),
    v = E.hpMult ?? 1;
  (E.id === "chain" && m && (v += 0.08),
    E.id === "steel" && m && (v += 0.1),
    E.id === "guardian" && (v += h / 100),
    (a = Math.round(a * v)));
  const o = BASE_STATS.def + C("def") + E.def + E.defPerLevel * R,
    n = Math.min(COMBAT.maxReduction, o / (o + COMBAT.defK)),
    i = Math.min(COMBAT.maxResist, E.resist + E.resistPerLevel * R);
  let e = BASE_STATS.critChance + C("critChance");
  E.id === "leather" && (e += h / 100);
  let r = BASE_STATS.skillPower + C("skillPower"),
    l = 1;
  (E.id === "cloth" && ((l -= h / 100), t && (r += 0.12)),
    E.id === "mage" && ((r += h / 100), (l -= 0.1), t && (l -= 0.1)));
  let s = PHYS.dashCooldown * E.dashCdMult,
    u = PHYS.dashIframes;
  E.id === "leather" && ((u += 0.08), m && (u += 0.1));
  let d = 1;
  (E.id === "chain" && t && (d += 0.06), E.id === "abyss" && (d += h / 100));
  let f = 1;
  return (
    E.id === "berserker" && (f -= 0.25),
    E.id === "abyss" && (f -= 0.5),
    {
      maxHp: a,
      atk: BASE_STATS.atk + C("atk"),
      def: o,
      defReduction: n,
      resist: i,
      moveSpeed: BASE_STATS.moveSpeed * E.moveMult * (1 + C("moveSpeed")),
      attackSpeed: BASE_STATS.attackSpeed * E.atkSpeedMult * (1 + C("attackSpeed")),
      critChance: Math.min(COMBAT.critCap, e),
      critDamage: BASE_STATS.critDamage + C("critDamage"),
      skillPower: r,
      healEff: BASE_STATS.healEff + C("healEff"),
      goldGain: BASE_STATS.goldGain + C("goldGain"),
      dashCd: s,
      dashIframes: u,
      skillCdMult: Math.max(0.5, l),
      knockbackResist: E.id === "chain" || E.id === "steel" ? h / 100 : E.id === "guardian" ? 1 : 0,
      staggerImmune: E.id === "steel" || E.id === "guardian",
      lifesteal: E.id === "vampire" ? h / 100 : 0,
      killHealPct: E.id === "vampire" ? (m ? 0.04 : 0.02) : 0,
      thornsPct: E.id === "thorns" ? h / 100 : 0,
      berserkMax: E.id === "berserker" ? h / 100 : 0,
      dmgMult: d,
      healRecvMult: f,
      meleeTakenMult: E.id === "mage" ? 1.15 : 1,
      elemTakenMult: E.id === "abyss" ? 1.2 : 1,
      armorId: E.id,
      armorLevel: R,
      armorPerk5: m,
      armorPerk10: t,
      synergies: activeSynergies(T),
      loadout: T,
    }
  );
}

export function weaponDamage(A, S, T) {
  const C = WEAPON_BY_ID[T],
    E = S.weapons[T] ?? 0;
  let R = (A.atk + C.flat * (1 + 0.15 * E)) * (1 + C.upgrade.dmgPerLevel * E);
  return (C.kind === "magic" && (R *= 1 + 0.5 * (A.skillPower - 1)), R * A.dmgMult);
}

export function skillLevelInfo(A, S, T) {
  const C = Math.max(1, S) - 1;
  return {
    level: Math.max(1, S),
    power: A.power * (1 + SKILL_UP.power * C),
    cooldown: A.cooldown * Math.max(0.55, 1 - SKILL_UP.cooldown * C) * (T ? T.skillCdMult : 1),
    radius: A.radius * (1 + SKILL_UP.radius * C),
    duration: A.duration * (1 + SKILL_UP.duration * C),
  };
}

export const EVOLUTIONS = {
    sword: {
      weapon: "sword",
      name: "성검",
      catalyst: "b_atk",
      need: 3,
      color: 16769152,
      desc: "검 피해 +20%. 3번 휘두를 때마다 관통하는 성광 검기를 날린다",
    },
    greatsword: {
      weapon: "greatsword",
      name: "파멸의 대검",
      catalyst: "b_critdmg",
      need: 2,
      color: 16744544,
      desc: "대검 적중 시 35% 확률로 대지가 갈라져 주변에 공격력 120% 피해",
    },
    dual: {
      weapon: "dual",
      name: "쌍월",
      catalyst: "b_aspd",
      need: 3,
      color: 12638463,
      desc: "쌍검 공격 속도 +25%, 적중 시 50% 확률로 출혈",
    },
    spear: {
      weapon: "spear",
      name: "용창",
      catalyst: "b_move",
      need: 2,
      color: 16736320,
      desc: "창 사거리 +40%. 3번 찌를 때마다 모든 적을 꿰뚫는 용의 창을 던진다",
    },
    bow: {
      weapon: "bow",
      name: "폭풍궁",
      catalyst: "b_crit",
      need: 3,
      color: 9498816,
      desc: "화살을 쏠 때마다 화살 2발 추가, 관통 +1",
    },
    staff: {
      weapon: "staff",
      name: "대마도사의 지팡이",
      catalyst: "b_skill",
      need: 2,
      color: 16748592,
      desc: "지팡이 적중 시 화상 확정, 50% 확률로 추가 폭발 (공격력 80%)",
    },
    hammer: {
      weapon: "hammer",
      name: "천둥 망치",
      catalyst: "b_hp",
      need: 3,
      color: 16773216,
      desc: "망치 적중 시 40% 확률로 번개가 4번 연쇄하고 대상을 기절시킨다",
    },
    scythe: {
      weapon: "scythe",
      name: "영혼 수확자",
      catalyst: "b_ls",
      need: 2,
      color: 11563263,
      desc: "낫 흡혈 +6%. 낫으로 처치하면 영혼을 거둬 체력 3% 회복, 열기 2중첩",
    },
    crossbow: {
      weapon: "crossbow",
      name: "공성 석궁",
      catalyst: "r_giant",
      need: 1,
      color: 16756832,
      desc: "모든 화살이 적중 시 폭발해 주변에 공격력 100% 피해",
    },
    gauntlet: {
      weapon: "gauntlet",
      name: "신의 주먹",
      catalyst: "b_armor",
      need: 2,
      color: 16769184,
      desc: "받는 피해 -10%. 4번째 주먹마다 충격파 (공격력 150%)",
    },
  },
  EVO_PERKS = Object.values(EVOLUTIONS).map((A) => ({
    id: `evo_${A.weapon}`,
    name: A.name,
    rarity: "legendary",
    max: 1,
    icon: "star",
    color: A.color,
    evo: !0,
    tag: "무기 진화",
    desc: () => A.desc,
    req: (S) => S.level >= 6 && S.weapons.includes(A.weapon) && S.stacks(A.catalyst) >= A.need,
    apply: (S) => {
      (S.evo.push(`evo_${A.weapon}`), A.weapon === "gauntlet" && (S.dmgTakenMult *= 0.9));
    },
  })),
  SKILL_EVOS = {
    shockwave: { name: "대지의 메아리", desc: "충격파가 연달아 3번 퍼진다", color: 14729344 },
    fireburst: { name: "유성우", desc: "화염구 3개를 부채꼴로 던진다", color: 16738848 },
    shadowdash: {
      name: "그림자 분신",
      desc: "돌진 거리 +50%, 끝 지점에서 그림자가 폭발한다 (공격력 150%)",
      color: 9064656,
    },
    iceWave: { name: "절대 영도", desc: "맞은 적을 1.5초간 확정 빙결", color: 8442111 },
    heal: { name: "생명의 샘", desc: "회복 후 5초간 초당 3% 재생, 받는 피해 -30%", color: 7397488 },
    lightning: { name: "뇌신의 심판", desc: "연쇄 대상 +4, 맞은 적의 방어력 파괴", color: 16773216 },
    blades: { name: "칼날 폭풍", desc: "칼날 +3개, 지속시간 +50%", color: 12636384 },
    fissure: { name: "대지 붕괴", desc: "균열 길이 +80%, 바위 가시가 두 번 솟는다", color: 11567184 },
    berserk: { name: "피의 광란", desc: "광전사 지속 중 흡혈 +8%, 이동 속도 +20%", color: 16724016 },
    vampstrike: { name: "사냥의 연쇄", desc: "흡혈의 일격으로 처치하면 재사용 대기시간 초기화", color: 13639760 },
  },
  SKILL_EVO_PERKS = Object.entries(SKILL_EVOS).map(([A, S]) => ({
    id: `sk_${A}`,
    name: S.name,
    rarity: "epic",
    max: 1,
    icon: "book",
    color: S.color,
    tag: "스킬 강화",
    desc: () => S.desc,
    req: (T) => T.skills.includes(A) && T.level >= 3,
    apply: (T) => {
      T.evo.push(`sk_${A}`);
    },
  })),
  noInfuse = (A) => A.mods.infuse === "",
  INFUSE_PERKS = [
    {
      id: "i_fire",
      name: "화염 부여",
      rarity: "rare",
      max: 1,
      icon: "flame",
      color: 16736288,
      tag: "원소 부여",
      req: noInfuse,
      desc: () => "무기 공격이 화염 속성이 되고 화상 확률 +10%. 원소 반응을 일으킨다",
      apply: (A) => {
        ((A.infuse = "fire"), (A.burn += 0.1));
      },
    },
    {
      id: "i_ice",
      name: "냉기 부여",
      rarity: "rare",
      max: 1,
      icon: "frost",
      color: 8444159,
      tag: "원소 부여",
      req: noInfuse,
      desc: () => "무기 공격이 냉기 속성이 되고 둔화 확률 +12%. 원소 반응을 일으킨다",
      apply: (A) => {
        ((A.infuse = "ice"), (A.frost += 0.12));
      },
    },
    {
      id: "i_bolt",
      name: "전격 부여",
      rarity: "rare",
      max: 1,
      icon: "bolt",
      color: 16773216,
      tag: "원소 부여",
      req: noInfuse,
      desc: () => "무기 공격이 번개 속성이 되고 연쇄 번개 확률 +6%. 원소 반응을 일으킨다",
      apply: (A) => {
        ((A.infuse = "lightning"), (A.chain += 0.06), (A.chainJumps = Math.max(A.chainJumps, 2)));
      },
    },
    {
      id: "i_poison",
      name: "맹독 부여",
      rarity: "rare",
      max: 1,
      icon: "poison",
      color: 10543168,
      tag: "원소 부여",
      req: noInfuse,
      desc: () => "무기 공격이 독 속성이 되고 중독 확률 +15%. 원소 반응을 일으킨다",
      apply: (A) => {
        ((A.infuse = "poison"), (A.poison += 0.15));
      },
    },
    {
      id: "i_react",
      name: "원소 공명",
      rarity: "epic",
      max: 3,
      icon: "eye",
      color: 13672703,
      tag: "원소 반응",
      req: (A) => A.mods.infuse !== "" || A.mods.burn + A.mods.frost + A.mods.poison + A.mods.chain > 0.2,
      desc: () => "원소 반응 피해 +40%, 반응 재발동 대기시간 감소",
      apply: (A) => {
        A.reactPct += 0.4;
      },
    },
  ],
  // 전투 대기 자세의 무기 각도 (hero.js 포즈 ready)
  READY = { sword: -0.55, greatsword: -1.0, dual: -0.35, spear: -0.2, bow: -0.15, staff: -1.05, hammer: -1.15, scythe: -1.25, crossbow: 0.05 },
  WEAPON_HOLD = {
    sword: { a: 0.7 },
    greatsword: { a: -2.35, behind: !0, dx: -4, dy: -4 },
    dual: { a: 0.8 },
    spear: { a: -1.25 },
    bow: { a: 0 },
    staff: { a: -1.35 },
    hammer: { a: -2.2, behind: !0, dx: -2, dy: -6 },
    scythe: { a: -1.95, behind: !0, dx: -3, dy: -4 },
    crossbow: { a: 0.45 },
    gauntlet: { a: 0 },
  },
  WEAPON_STATUS = {
    dual: { type: "bleed", chance: 0, dur: 3, power: 0.3 },
    scythe: { type: "poison", chance: 0, dur: 3, power: 0.25 },
  };
