// 특성(퍽) 표 · 원소 반응
import { EVO_PERKS, INFUSE_PERKS, SKILL_EVO_PERKS } from "../stats.js";

export const CONTROLS_HELP = [
    "키보드: A/D 이동 · Space 점프(2단 가능) · S+Space 발판 내려가기 · Shift 대시",
    "좌클릭 공격 · 우클릭 특수 · Q/E/R/F 스킬 · 1/2 무기 · E 상호작용 · Esc 메뉴",
  ],
  RARITY4_COL = { common: "#d8d0c0", rare: "#6ab8ff", epic: "#c58aff", legendary: "#ffa040" },
  RARITY4_NAME = { common: "일반", rare: "희귀", epic: "영웅", legendary: "전설" },
  isMeleeBuild = (A) => A.weaponKinds.includes("melee"),
  isRangedBuild = (A) => A.weaponKinds.some((S) => S === "ranged" || S === "magic"),
  hasSkills = (A) => A.skills.length > 0,
  BASE_PERKS = [
    {
      id: "b_atk",
      name: "예리한 칼날",
      rarity: "common",
      max: 10,
      icon: "sword",
      color: 16738896,
      desc: () => "공격력 +10%",
      apply: (A) => {
        A.atkPct += 0.1;
      },
    },
    {
      id: "b_aspd",
      name: "신속",
      rarity: "common",
      max: 6,
      icon: "clock",
      color: 16765024,
      desc: () => "공격 속도 +8%",
      apply: (A) => {
        A.atkSpdPct += 0.08;
      },
    },
    {
      id: "b_move",
      name: "경쾌한 발걸음",
      rarity: "common",
      max: 5,
      icon: "boot",
      color: 8446112,
      desc: () => "이동 속도 +7%",
      apply: (A) => {
        A.moveSpdPct += 0.07;
      },
    },
    {
      id: "b_hp",
      name: "강인함",
      rarity: "common",
      max: 8,
      icon: "heart",
      color: 16732256,
      desc: () => "최대 체력 +12%",
      apply: (A) => {
        A.maxHpPct += 0.12;
      },
    },
    {
      id: "b_crit",
      name: "정밀",
      rarity: "common",
      max: 8,
      icon: "crit",
      color: 16769120,
      desc: () => "치명타 확률 +4%",
      apply: (A) => {
        A.critAdd += 0.04;
      },
    },
    {
      id: "b_critdmg",
      name: "잔혹",
      rarity: "common",
      max: 6,
      icon: "fang",
      color: 16744512,
      desc: () => "치명타 피해 +20%",
      apply: (A) => {
        A.critDmgAdd += 0.2;
      },
    },
    {
      id: "b_cdr",
      name: "집중",
      rarity: "common",
      max: 5,
      icon: "book",
      color: 8429823,
      req: hasSkills,
      desc: () => "스킬 재사용 대기시간 -7%",
      apply: (A) => {
        A.skillCdr += 0.07;
      },
    },
    {
      id: "b_skill",
      name: "마력 증폭",
      rarity: "common",
      max: 6,
      icon: "star",
      color: 10518783,
      req: hasSkills,
      desc: () => "스킬 피해 +15%",
      apply: (A) => {
        A.skillDmgPct += 0.15;
      },
    },
    {
      id: "b_ls",
      name: "피의 굶주림",
      rarity: "common",
      max: 5,
      icon: "drop",
      color: 13639744,
      desc: () => "흡혈 +2% (준 피해의 일부를 회복)",
      apply: (A) => {
        A.lifesteal += 0.02;
      },
    },
    {
      id: "b_regen",
      name: "재생",
      rarity: "common",
      max: 5,
      icon: "heart",
      color: 6348896,
      desc: () => "초당 최대 체력의 0.4% 재생",
      apply: (A) => {
        A.regen += 0.004;
      },
    },
    {
      id: "b_gold",
      name: "탐욕",
      rarity: "common",
      max: 5,
      icon: "coin",
      color: 16764992,
      desc: () => "골드 획득 +10%",
      apply: (A) => {
        A.goldMult += 0.1;
      },
    },
    {
      id: "b_xp",
      name: "수련",
      rarity: "common",
      max: 4,
      icon: "book",
      color: 7393535,
      desc: () => "경험치 획득 +15%",
      apply: (A) => {
        A.xpMult += 0.15;
      },
    },
    {
      id: "b_dash",
      name: "바람걸음",
      rarity: "common",
      max: 4,
      icon: "wing",
      color: 10543359,
      desc: () => "대시 재사용 대기시간 -12%",
      apply: (A) => {
        A.dashCdr += 0.12;
      },
    },
    {
      id: "b_armor",
      name: "단단한 피부",
      rarity: "common",
      max: 5,
      icon: "shield",
      color: 11581640,
      desc: () => "받는 피해 -6%",
      apply: (A) => {
        A.dmgTakenMult *= 0.94;
      },
    },
    {
      id: "b_special",
      name: "숙련",
      rarity: "common",
      max: 4,
      icon: "fist",
      color: 16752736,
      desc: () => "무기 특수 공격 재사용 대기시간 -10%",
      apply: (A) => {
        A.specialCdr += 0.1;
      },
    },
    {
      id: "r_chain",
      name: "연쇄 번개",
      rarity: "rare",
      max: 4,
      icon: "bolt",
      color: 16773216,
      desc: (A) => `무기 적중 시 ${A === 1 ? 10 : 7}% 확률로 번개가 주변 적에게 연쇄 (공격력 70%)`,
      apply: (A, S) => {
        ((A.chain += S === 1 ? 0.1 : 0.07), (A.chainJumps = Math.max(A.chainJumps, 2) + (S > 1 ? 1 : 0)));
      },
    },
    {
      id: "r_burn",
      name: "점화",
      rarity: "rare",
      max: 3,
      icon: "flame",
      color: 16740384,
      desc: () => "무기 적중 시 15% 확률로 화상",
      apply: (A) => {
        A.burn += 0.15;
      },
    },
    {
      id: "r_frost",
      name: "서리 손길",
      rarity: "rare",
      max: 3,
      icon: "frost",
      color: 9494783,
      desc: () => "무기 적중 시 15% 확률로 둔화. 둔화된 적에게 피해 +10%",
      apply: (A) => {
        ((A.frost += 0.15), (A.frostBonus += 0.1));
      },
    },
    {
      id: "r_poison",
      name: "맹독",
      rarity: "rare",
      max: 3,
      icon: "poison",
      color: 10543168,
      desc: () => "무기 적중 시 20% 확률로 중독 (최대 3중첩)",
      apply: (A) => {
        A.poison += 0.2;
      },
    },
    {
      id: "r_bleed",
      name: "찢어발기기",
      rarity: "rare",
      max: 3,
      icon: "fang",
      color: 16728128,
      desc: () => "무기 적중 시 20% 확률로 출혈 (최대 3중첩)",
      apply: (A) => {
        A.bleed += 0.2;
      },
    },
    {
      id: "r_explode",
      name: "시체 폭발",
      rarity: "rare",
      max: 3,
      icon: "skull",
      color: 16748608,
      desc: () => "적 처치 시 폭발해 주변에 공격력 70% 피해",
      apply: (A) => {
        A.killExplode += 0.7;
      },
    },
    {
      id: "r_frenzy",
      name: "살육의 열기",
      rarity: "rare",
      max: 3,
      icon: "flame",
      color: 16724016,
      desc: (A) => `처치할 때마다 4초간 공격력 +3% (최대 ${A * 8}중첩)`,
      apply: (A) => {
        A.frenzyMax += 8;
      },
    },
    {
      id: "r_jump",
      name: "이단 도약",
      rarity: "rare",
      max: 2,
      icon: "feather",
      color: 14741759,
      desc: () => "공중에서 한 번 더 점프",
      apply: (A) => {
        A.extraJumps += 1;
      },
    },
    {
      id: "r_execute",
      name: "처형인",
      rarity: "rare",
      max: 3,
      icon: "skull",
      color: 12599360,
      desc: () => "체력 30% 이하인 적에게 피해 +25%",
      apply: (A) => {
        A.executePct += 0.25;
      },
    },
    {
      id: "r_giant",
      name: "거인 사냥꾼",
      rarity: "rare",
      max: 4,
      icon: "crown",
      color: 16760896,
      desc: () => "보스와 엘리트에게 피해 +15%",
      apply: (A) => {
        A.bigDmgPct += 0.15;
      },
    },
    {
      id: "r_critheal",
      name: "치명적 회복",
      rarity: "rare",
      max: 3,
      icon: "crit",
      color: 8454016,
      desc: () => "치명타 적중 시 최대 체력의 0.6% 회복",
      apply: (A) => {
        A.critHeal += 0.006;
      },
    },
    {
      id: "r_killheal",
      name: "포식",
      rarity: "rare",
      max: 3,
      icon: "drop",
      color: 14696544,
      desc: () => "적 처치 시 최대 체력의 1.5% 회복",
      apply: (A) => {
        A.killHeal += 0.015;
      },
    },
    {
      id: "r_air",
      name: "공중 지배",
      rarity: "rare",
      max: 3,
      icon: "wing",
      color: 8438015,
      desc: () => "공중에 있을 때 주는 피해 +18%",
      apply: (A) => {
        A.airDmg += 0.18;
      },
    },
    {
      id: "e_nova",
      name: "질풍 대시",
      rarity: "epic",
      max: 2,
      icon: "wave",
      color: 8442111,
      desc: (A) => `대시하면 주변에 충격파 (공격력 ${A * 150}%)`,
      apply: (A) => {
        A.dashNova += 1.5;
      },
    },
    {
      id: "e_orbs",
      name: "수호 구체",
      rarity: "epic",
      max: 4,
      icon: "orb",
      color: 6349055,
      desc: (A) => `주위를 도는 구체 ${A}개가 닿은 적에게 피해 (공격력 50%)`,
      apply: (A) => {
        A.orbs += 1;
      },
    },
    {
      id: "e_wave",
      name: "검기",
      rarity: "epic",
      max: 2,
      icon: "wave",
      color: 12640511,
      req: isMeleeBuild,
      desc: (A) => `근접 공격 ${A === 1 ? 4 : 3}번마다 관통하는 검기 발사`,
      apply: (A, S) => {
        A.waveEvery = S === 1 ? 4 : 3;
      },
    },
    {
      id: "e_multi",
      name: "탄막",
      rarity: "epic",
      max: 3,
      icon: "star",
      color: 16769184,
      req: isRangedBuild,
      desc: () => "원거리·마법 기본 공격이 25% 확률로 투사체 2개 추가",
      apply: (A) => {
        A.multishot += 0.25;
      },
    },
    {
      id: "e_last",
      name: "불굴",
      rarity: "epic",
      max: 1,
      icon: "shield",
      color: 16765024,
      desc: () => "치명적인 피해를 받으면 1회 체력 40%로 버팀",
      apply: (A) => {
        A.revives += 1;
      },
    },
    {
      id: "e_rage",
      name: "광기",
      rarity: "epic",
      max: 2,
      icon: "skull",
      color: 16719904,
      desc: () => "잃은 체력에 비례해 공격력 최대 +35%",
      apply: (A) => {
        A.rageMax += 0.35;
      },
    },
    {
      id: "l_warp",
      name: "시간 왜곡",
      rarity: "legendary",
      max: 1,
      icon: "clock",
      color: 12624127,
      req: hasSkills,
      desc: () => "스킬을 쓰면 다른 스킬의 재사용 대기시간 -1.5초",
      apply: (A) => {
        A.timeWarp += 1.5;
      },
    },
    {
      id: "l_smite",
      name: "천벌",
      rarity: "legendary",
      max: 1,
      icon: "bolt",
      color: 16775328,
      desc: () => "치명타 시 30% 확률로 하늘에서 벼락 (공격력 200%)",
      apply: (A) => {
        A.smite += 0.3;
      },
    },
    {
      id: "l_pact",
      name: "피의 계약",
      rarity: "legendary",
      max: 1,
      icon: "drop",
      color: 10485792,
      desc: () => "흡혈 +7%, 공격력 +20%, 최대 체력 -15%",
      apply: (A) => {
        ((A.lifesteal += 0.07), (A.atkPct += 0.2), (A.maxHpPct -= 0.15));
      },
    },
  ],
  PERKS = [...BASE_PERKS, ...INFUSE_PERKS, ...SKILL_EVO_PERKS, ...EVO_PERKS],
  RARE_PERKS = [
    {
      id: "x_heart",
      name: "용의 심장",
      rarity: "epic",
      max: 1,
      relic: !0,
      icon: "heart",
      color: 16728128,
      desc: () => "최대 체력 +30%, 받는 회복 +25%",
      apply: (A) => {
        ((A.maxHpPct += 0.3), (A.healMult += 0.25));
      },
    },
    {
      id: "x_horn",
      name: "광전사의 뿔",
      rarity: "epic",
      max: 1,
      relic: !0,
      icon: "fang",
      color: 16732208,
      desc: () => "공격력 +25%, 받는 피해 +10%",
      apply: (A) => {
        ((A.atkPct += 0.25), (A.dmgTakenMult *= 1.1));
      },
    },
    {
      id: "x_cloak",
      name: "그림자 망토",
      rarity: "epic",
      max: 1,
      relic: !0,
      icon: "moon",
      color: 8413376,
      desc: () => "대시 무적 +0.15초, 대시 재사용 -20%",
      apply: (A) => {
        ((A.dashIframes += 0.15), (A.dashCdr += 0.2));
      },
    },
    {
      id: "x_idol",
      name: "황금 우상",
      rarity: "rare",
      max: 1,
      relic: !0,
      icon: "coin",
      color: 16764992,
      desc: () => "골드 획득 +35%",
      apply: (A) => {
        A.goldMult += 0.35;
      },
    },
    {
      id: "x_stone",
      name: "현자의 돌",
      rarity: "epic",
      max: 1,
      relic: !0,
      icon: "star",
      color: 10551248,
      desc: () => "스킬 재사용 -20%, 스킬 피해 +20%",
      apply: (A) => {
        ((A.skillCdr += 0.2), (A.skillDmgPct += 0.2));
      },
    },
    {
      id: "x_storm",
      name: "폭풍의 눈",
      rarity: "legendary",
      max: 1,
      relic: !0,
      icon: "eye",
      color: 16773216,
      desc: () => "연쇄 번개 확률 +15%, 연쇄 대상 +2",
      apply: (A) => {
        ((A.chain += 0.15), (A.chainJumps = Math.max(A.chainJumps, 2) + 2));
      },
    },
    {
      id: "x_fang",
      name: "흡혈귀의 송곳니",
      rarity: "epic",
      max: 1,
      relic: !0,
      icon: "drop",
      color: 12587056,
      desc: () => "흡혈 +5%, 처치 시 최대 체력 2% 회복",
      apply: (A) => {
        ((A.lifesteal += 0.05), (A.killHeal += 0.02));
      },
    },
    {
      id: "x_crown",
      name: "서리 왕관",
      rarity: "epic",
      max: 1,
      relic: !0,
      icon: "crown",
      color: 9494783,
      desc: () => "무기 적중 시 25% 둔화, 둔화된 적에게 피해 +25%",
      apply: (A) => {
        ((A.frost += 0.25), (A.frostBonus += 0.25));
      },
    },
    {
      id: "x_phoenix",
      name: "불사조 깃털",
      rarity: "legendary",
      max: 1,
      relic: !0,
      icon: "feather",
      color: 16748592,
      desc: () => "쓰러지면 1회 체력 40%로 부활",
      apply: (A) => {
        A.revives += 1;
      },
    },
    {
      id: "x_moon",
      name: "쌍둥이 달",
      rarity: "rare",
      max: 1,
      relic: !0,
      icon: "moon",
      color: 13687039,
      desc: () => "공중 점프 +1, 공중에서 피해 +15%",
      apply: (A) => {
        ((A.extraJumps += 1), (A.airDmg += 0.15));
      },
    },
    {
      id: "x_skull",
      name: "저주받은 해골",
      rarity: "legendary",
      max: 1,
      relic: !0,
      icon: "skull",
      color: 8453984,
      desc: () => "공격력 +45%, 최대 체력 -25%",
      apply: (A) => {
        ((A.atkPct += 0.45), (A.maxHpPct -= 0.25));
      },
    },
    {
      id: "x_coin",
      name: "행운의 동전",
      rarity: "rare",
      max: 1,
      relic: !0,
      icon: "coin",
      color: 14729312,
      desc: () => "각성 카드 등급이 높게 나올 확률 증가, 리롤 +2",
      apply: (A) => {
        A.luck += 1;
      },
    },
    {
      id: "x_seal",
      name: "학살자의 인장",
      rarity: "rare",
      max: 1,
      relic: !0,
      icon: "crown",
      color: 16736352,
      desc: () => "연속 처치 보너스 2배",
      apply: (A) => {
        A.streakMult *= 2;
      },
    },
    {
      id: "x_crystal",
      name: "수정 구체",
      rarity: "epic",
      max: 1,
      relic: !0,
      icon: "orb",
      color: 8454143,
      desc: () => "수호 구체 +2",
      apply: (A) => {
        A.orbs += 2;
      },
    },
    {
      id: "x_gauntlet",
      name: "거인의 장갑",
      rarity: "rare",
      max: 1,
      relic: !0,
      icon: "fist",
      color: 13672560,
      desc: () => "보스·엘리트 피해 +25%",
      apply: (A) => {
        A.bigDmgPct += 0.25;
      },
    },
    {
      id: "x_glass",
      name: "시간의 모래시계",
      rarity: "rare",
      max: 1,
      relic: !0,
      icon: "clock",
      color: 14733472,
      desc: () => "무기 특수 공격 재사용 -30%",
      apply: (A) => {
        A.specialCdr += 0.3;
      },
    },
    {
      id: "x_volcano",
      name: "화산의 핵",
      rarity: "epic",
      max: 1,
      relic: !0,
      icon: "flame",
      color: 16736272,
      desc: () => "화상 확률 +30%, 처치 시 폭발 (공격력 100%)",
      apply: (A) => {
        ((A.burn += 0.3), (A.killExplode += 1));
      },
    },
    {
      id: "x_wings",
      name: "천공의 날개",
      rarity: "epic",
      max: 1,
      relic: !0,
      icon: "wing",
      color: 16777215,
      desc: () => "이동 속도 +15%, 대시 시 충격파 (공격력 120%)",
      apply: (A) => {
        ((A.moveSpdPct += 0.15), (A.dashNova += 1.2));
      },
    },
  ],
  PERK_BY_ID = Object.fromEntries([...PERKS, ...RARE_PERKS].map((A) => [A.id, A])),
  REACTIONS = {
    steam: { name: "증기 폭발", desc: "화상 + 냉기: 넓은 범위 화염 폭발", text: "#e8f4ff", color: 15267071 },
    overload: { name: "과부하", desc: "화상 + 번개: 강하게 밀쳐내는 폭발", text: "#ffb040", color: 16756800 },
    superconduct: {
      name: "초전도",
      desc: "냉기 + 번개: 방어력 파괴와 추가 번개 피해",
      text: "#a0c0ff",
      color: 10535167,
    },
    corrode: { name: "부식", desc: "중독 + 화염: 남은 독을 터뜨리고 주변에 퍼뜨림", text: "#c0ff60", color: 10551104 },
    shatter: { name: "쇄빙", desc: "빙결 + 강타: 얼음을 깨뜨려 큰 추가 피해", text: "#c0f0ff", color: 12644607 },
    hemorrhage: {
      name: "혈폭",
      desc: "출혈 3중첩 + 치명타: 피를 터뜨려 큰 피해와 회복",
      text: "#ff5050",
      color: 16724032,
    },
  };

export function statusFlags(A) {
  const S = A.statuses;
  return {
    burn: S.has("burn"),
    chill: S.has("chill"),
    freeze: S.has("freeze"),
    poison: S.has("poison"),
    bleed: S.has("bleed") ? S.get("bleed").stacks : 0,
  };
}

export function applyReactions(A, S, T, C) {
  const E = A.statuses,
    R = S.element === "fire" || (!T.burn && E.has("burn")),
    h = S.element === "ice" || (!T.chill && E.has("chill")) || (!T.freeze && E.has("freeze")),
    m = S.element === "lightning",
    t = T.chill || T.freeze;
  return (T.burn && h) || (t && R)
    ? "steam"
    : T.burn && m
      ? "overload"
      : t && m
        ? "superconduct"
        : T.poison && R
          ? "corrode"
          : T.freeze && S.heavy
            ? "shatter"
            : T.bleed >= 3 && C
              ? "hemorrhage"
              : null;
}
