// 방어구 표 · 옛 주인공 도트 그리기(NPC 시트에 씀)
import { addSheet, makeFrames, shade } from "../pixel.js";

export const ARMORS = [
    {
      id: "cloth",
      name: "천 갑옷",
      rarity: "common",
      price: 0,
      weight: "light",
      desc: "가볍고 움직임이 자유롭다. 스킬 재사용이 빨라진다.",
      cons: "방어력이 매우 낮다",
      def: 3,
      defPerLevel: 1,
      resist: 0.05,
      resistPerLevel: 0.005,
      moveMult: 1.12,
      atkSpeedMult: 1,
      dashCdMult: 0.9,
      passiveDesc: "스킬 재사용 대기시간 -{v}%",
      passive: { base: 10, perLevel: 1 },
      perks: [
        { level: 5, desc: "대시 후 0.6초간 이동 속도 +20%" },
        { level: 10, desc: "스킬 위력 +12%" },
      ],
      look: { body: 8030810, trim: 13154442, dark: 4872762, shoulder: "none", helm: "hood", skirt: !0 },
    },
    {
      id: "leather",
      name: "가죽 갑옷",
      rarity: "uncommon",
      price: 220,
      weight: "light",
      desc: "대시가 빠르게 충전되고 무적 시간이 길다. 치명타 보너스.",
      cons: "물리 피해 감소가 낮다",
      def: 7,
      defPerLevel: 1.5,
      resist: 0.05,
      resistPerLevel: 0.005,
      moveMult: 1.06,
      atkSpeedMult: 1.04,
      dashCdMult: 0.7,
      passiveDesc: "치명타 확률 +{v}%",
      passive: { base: 6, perLevel: 0.5 },
      perks: [
        { level: 5, desc: "대시 무적 시간 +0.1초" },
        { level: 10, desc: "대시 직후 첫 공격 확정 치명타" },
      ],
      look: { body: 9067066, trim: 5913122, dark: 4860442, shoulder: "pad", helm: "bandana" },
    },
    {
      id: "chain",
      name: "사슬 갑옷",
      rarity: "uncommon",
      price: 380,
      weight: "medium",
      desc: "방어력과 저항이 고르게 높다. 넉백에 강하다.",
      cons: "특화된 능력이 없다",
      def: 14,
      defPerLevel: 2,
      resist: 0.12,
      resistPerLevel: 0.008,
      moveMult: 1,
      atkSpeedMult: 1,
      dashCdMult: 1,
      passiveDesc: "넉백 저항 {v}%",
      passive: { base: 40, perLevel: 3 },
      perks: [
        { level: 5, desc: "최대 체력 +8%" },
        { level: 10, desc: "모든 피해 +6%" },
      ],
      look: { body: 10133672, trim: 5922928, dark: 4870232, shoulder: "pad", helm: "cap", skirt: !0 },
    },
    {
      id: "steel",
      name: "강철 갑옷",
      rarity: "rare",
      price: 900,
      unlock: "steel_armor",
      weight: "heavy",
      desc: "높은 물리 방어력. 약한 공격에 경직되지 않는다.",
      cons: "이동 속도와 대시가 느려진다",
      def: 26,
      defPerLevel: 3,
      resist: 0.06,
      resistPerLevel: 0.005,
      moveMult: 0.9,
      atkSpeedMult: 0.96,
      dashCdMult: 1.2,
      hpMult: 1.1,
      passiveDesc: "피격 시 받는 넉백 {v}% 감소, 경직 무시",
      passive: { base: 60, perLevel: 3 },
      perks: [
        { level: 5, desc: "최대 체력 +10%" },
        { level: 10, desc: "체력 50% 이상일 때 받는 피해 -10%" },
      ],
      look: { body: 11581636, trim: 6976128, dark: 5265508, shoulder: "plate", helm: "helm" },
    },
    {
      id: "mage",
      name: "마법 갑옷",
      rarity: "epic",
      price: 1400,
      unlock: "adv_armor",
      weight: "light",
      desc: "속성 저항이 높고 스킬 위력이 크게 증가한다.",
      cons: "근접 공격에 받는 피해 +15%",
      def: 6,
      defPerLevel: 1,
      resist: 0.3,
      resistPerLevel: 0.015,
      moveMult: 1.04,
      atkSpeedMult: 1,
      dashCdMult: 0.95,
      passiveDesc: "스킬 위력 +{v}%, 재사용 대기시간 -10%",
      passive: { base: 22, perLevel: 2 },
      perks: [
        { level: 5, desc: "스킬 사용 시 1초간 받는 피해 -30%" },
        { level: 10, desc: "스킬 재사용 대기시간 추가 -10%" },
      ],
      look: { body: 3820186, trim: 13676608, dark: 2763370, shoulder: "orb", helm: "hood", glow: 8429823, skirt: !0 },
    },
    {
      id: "thorns",
      name: "가시 갑옷",
      rarity: "epic",
      price: 1300,
      unlock: "adv_armor",
      weight: "medium",
      desc: "근접 공격을 받으면 피해의 일부를 공격자에게 반사한다.",
      cons: "원거리 적에게는 효과가 없다",
      def: 15,
      defPerLevel: 2,
      resist: 0.08,
      resistPerLevel: 0.006,
      moveMult: 0.98,
      atkSpeedMult: 1,
      dashCdMult: 1,
      passiveDesc: "근접 피해 {v}% 반사 (공격력 비례 추가)",
      passive: { base: 60, perLevel: 8 },
      perks: [
        { level: 5, desc: "반사 피해가 출혈을 일으킴" },
        { level: 10, desc: "피격 시 주변에 가시 폭발" },
      ],
      look: { body: 4872762, trim: 10127962, dark: 2767394, shoulder: "spike", helm: "horned" },
    },
    {
      id: "vampire",
      name: "흡혈 갑옷",
      rarity: "epic",
      price: 1600,
      unlock: "adv_armor",
      weight: "light",
      desc: "적에게 피해를 주거나 처치하면 체력을 회복한다.",
      cons: "기본 방어력이 낮다",
      def: 6,
      defPerLevel: 1.2,
      resist: 0.08,
      resistPerLevel: 0.006,
      moveMult: 1.05,
      atkSpeedMult: 1.02,
      dashCdMult: 1,
      passiveDesc: "피해의 {v}% 흡혈, 처치 시 최대 체력 2% 회복",
      passive: { base: 3, perLevel: 0.35 },
      perks: [
        { level: 5, desc: "처치 회복량 2배" },
        { level: 10, desc: "체력 30% 이하일 때 흡혈 2배" },
      ],
      look: { body: 5904938, trim: 11575464, dark: 2755092, shoulder: "wing", helm: "none", cape: 9048096 },
    },
    {
      id: "berserker",
      name: "광전사 갑옷",
      rarity: "epic",
      price: 1500,
      unlock: "adv_armor",
      weight: "medium",
      desc: "잃은 체력에 비례하여 공격력이 증가한다.",
      cons: "받는 회복량 -25%, 생존 위험 증가",
      def: 9,
      defPerLevel: 1.5,
      resist: 0.06,
      resistPerLevel: 0.005,
      moveMult: 1.03,
      atkSpeedMult: 1.06,
      dashCdMult: 1,
      passiveDesc: "체력이 낮을수록 공격력 최대 +{v}%",
      passive: { base: 55, perLevel: 5 },
      perks: [
        { level: 5, desc: "체력 40% 이하일 때 공격 속도 +15%" },
        { level: 10, desc: "치명상을 1회 버팀 (탐험당 1회)" },
      ],
      look: { body: 9054746, trim: 3811874, dark: 4856336, shoulder: "fur", helm: "horned" },
    },
    {
      id: "guardian",
      name: "수호자 갑옷",
      rarity: "epic",
      price: 2200,
      unlock: "adv_armor",
      weight: "heavy",
      desc: "압도적인 방어력과 체력. 넉백과 경직에 면역.",
      cons: "이동, 대시, 공격 속도가 크게 느려진다",
      def: 38,
      defPerLevel: 4,
      resist: 0.15,
      resistPerLevel: 0.01,
      moveMult: 0.84,
      atkSpeedMult: 0.92,
      dashCdMult: 1.4,
      hpMult: 1.2,
      passiveDesc: "넉백, 경직 면역 / 최대 체력 +{v}%",
      passive: { base: 20, perLevel: 1.5 },
      perks: [
        { level: 5, desc: "정지 상태에서 받는 피해 -15%" },
        { level: 10, desc: "보스에게 받는 피해 -15%" },
      ],
      look: { body: 13680752, trim: 9071146, dark: 6969914, shoulder: "plate", helm: "crown", cape: 2771610 },
    },
    {
      id: "abyss",
      name: "심연 갑옷",
      rarity: "legendary",
      price: 4800,
      unlock: "abyss_armor",
      weight: "medium",
      desc: "모든 피해가 증가하고 치명타가 공허 폭발을 일으킨다.",
      cons: "받는 회복 -50%, 속성 피해 +20%",
      def: 18,
      defPerLevel: 2.5,
      resist: 0,
      resistPerLevel: 0,
      moveMult: 1.05,
      atkSpeedMult: 1.05,
      dashCdMult: 0.9,
      passiveDesc: "주는 피해 +{v}%, 치명타 시 공허 폭발",
      passive: { base: 28, perLevel: 2.5 },
      perks: [
        { level: 5, desc: "공허 폭발 범위 +50%" },
        { level: 10, desc: "처치 시 2초간 이동 속도 +25%" },
      ],
      look: {
        body: 2759226,
        trim: 10113248,
        dark: 1313312,
        shoulder: "spike",
        helm: "mask",
        glow: 11559167,
        cape: 3805264,
      },
    },
  ],
  ARMOR_BY_ID = Object.fromEntries(ARMORS.map((A) => [A.id, A])),
  HERO_POSES = [
    { dy: 0, lean: 0, bl: [-1, 0], fl: [1, 0], arm: "down", barm: "down", cape: 0 },
    { dy: 0, lean: 0, bl: [-1, 0], fl: [1, 0], arm: "down", barm: "down", cape: 1 },
    { dy: 1, lean: 0, bl: [-1, 0], fl: [1, 0], arm: "down", barm: "down", cape: 2 },
    { dy: 1, lean: 0, bl: [-1, 0], fl: [1, 0], arm: "down", barm: "down", cape: 1 },
    { dy: 0, lean: 1, bl: [-3, 0], fl: [3, 1], arm: "low", barm: "fwd", cape: 2 },
    { dy: -1, lean: 1, bl: [-2, 1], fl: [2, 0], arm: "low", barm: "fwd", cape: 3 },
    { dy: 0, lean: 1, bl: [0, 2], fl: [0, 0], arm: "down", barm: "down", cape: 2 },
    { dy: 0, lean: 1, bl: [3, 1], fl: [-3, 0], arm: "fwd", barm: "back", cape: 3 },
    { dy: -1, lean: 1, bl: [2, 0], fl: [-2, 1], arm: "fwd", barm: "back", cape: 2 },
    { dy: 0, lean: 1, bl: [0, 0], fl: [0, 2], arm: "down", barm: "down", cape: 3 },
    { dy: -1, lean: 0, bl: [-2, 2], fl: [2, 3], arm: "up", barm: "back", cape: 1 },
    { dy: 0, lean: 0, bl: [-2, 1], fl: [2, 0], arm: "reach", barm: "up", cape: 4 },
    { dy: 2, lean: 3, bl: [-5, 1], fl: [3, 2], arm: "back", barm: "back", cape: 5 },
    { dy: 0, lean: -1, bl: [-2, 0], fl: [2, 0], arm: "up", barm: "back", cape: 1 },
    { dy: 1, lean: 2, bl: [-3, 0], fl: [3, 0], arm: "fwd", barm: "back", cape: 3 },
    { dy: 1, lean: 1, bl: [-3, 0], fl: [3, 0], arm: "low", barm: "down", cape: 2 },
    { dy: 1, lean: -2, bl: [-1, 0], fl: [2, 1], arm: "back", barm: "up", cape: 4 },
    { dy: 4, lean: -1, bl: [-2, 3], fl: [2, 3], arm: "down", barm: "down", cape: 0, squash: 1 },
    { dy: 6, lean: -3, bl: [-2, 4], fl: [2, 4], arm: "down", barm: "down", cape: 0, squash: 2 },
    { dy: 0, lean: 0, bl: [0, 0], fl: [0, 0], arm: "down", barm: "down", cape: 0, lying: 1 },
    { dy: 0, lean: 0, bl: [0, 0], fl: [0, 0], arm: "down", barm: "down", cape: 0, lying: 2 },
    { dy: 0, lean: 0, bl: [-2, 0], fl: [2, 0], arm: "cast", barm: "up", cape: 2 },
    { dy: -1, lean: 1, bl: [-2, 0], fl: [3, 0], arm: "cast", barm: "up", cape: 3 },
    { dy: 0, lean: 1, bl: [-1, 0], fl: [1, 0], arm: "reach", barm: "down", cape: 1 },
  ];

const SKIN = 1578e4,
  SKIN_SHADE = 13146224,
  HAIR = 5913122,
  PANTS = 3811874;

function drawHeroArm(A, S, T, C, E, R) {
  const h = (R ? 13 : 18) + S.lean,
    m = 18 + S.dy,
    t = R ? shade(C, -0.3) : C,
    a = R ? shade(E, -0.2) : E;
  switch (T) {
    case "down":
      (A.rect(h, m, 2, 5, t), A.rect(h, m + 5, 2, 2, a));
      break;
    case "low":
      (A.line(h, m, h + 3, m + 4, t), A.line(h + 1, m, h + 3, m + 3, t), A.rect(h + 3, m + 4, 2, 2, a));
      break;
    case "fwd":
      (A.rect(h, m, 5, 2, t), A.rect(h + 5, m, 2, 2, a));
      break;
    case "up":
      (A.rect(h, m - 5, 2, 6, t), A.rect(h, m - 7, 2, 2, a));
      break;
    case "back":
      (A.line(h, m, h - 5, m + 3, t), A.line(h, m + 1, h - 5, m + 4, t), A.rect(h - 7, m + 3, 2, 2, a));
      break;
    case "cast":
      (A.line(h, m, h + 4, m - 3, t), A.line(h, m + 1, h + 4, m - 2, t), A.rect(h + 4, m - 5, 2, 2, a));
      break;
    case "reach":
      (A.rect(h, m, 4, 2, t), A.line(h + 3, m + 1, h + 4, m + 3, t), A.rect(h + 4, m + 3, 2, 2, a));
      break;
  }
}

function drawHeroLeg(A, S, T, C, E, R) {
  const h = 25 + Math.min(R, 4),
    m = Math.max(2, 5 - T);
  (A.rect(S, h, 3, m, C), A.rect(S, h + m, 4, 2, E));
}

function drawHeroHead(A, S, T, C) {
  const E = C.look;
  (A.rect(S + 1, T, 6, 8, SKIN),
    A.rect(S, T + 1, 8, 6, SKIN),
    A.rect(S + 1, T + 6, 6, 1, SKIN_SHADE),
    A.rect(S, T, 7, 2, HAIR),
    A.rect(S, T, 3, 5, HAIR),
    A.px(S + 7, T + 1, HAIR),
    A.rect(S + 5, T + 3, 1, 2, 2103328),
    A.px(S + 7, T + 4, SKIN_SHADE));
  const R = E.helm === "hood" ? E.body : E.trim;
  switch (E.helm) {
    case "hood":
      (A.rect(S - 1, T - 1, 9, 3, E.body),
        A.rect(S - 1, T, 4, 8, E.body),
        A.rect(S + 7, T, 1, 3, E.body),
        A.rect(S - 1, T + 7, 9, 1, shade(E.body, -0.2)),
        A.px(S + 1, T + 1, shade(E.body, 0.25)),
        A.px(S + 3, T - 1, shade(E.body, 0.25)));
      break;
    case "cap":
      (A.rect(S - 1, T - 1, 9, 3, R), A.rect(S - 1, T + 1, 2, 4, R), A.rect(S, T - 1, 7, 1, shade(R, 0.3)));
      break;
    case "helm":
      (A.rect(S - 1, T - 1, 10, 9, E.body),
        A.rect(S + 4, T + 3, 4, 1, 1052696),
        A.rect(S - 1, T - 1, 10, 1, shade(E.body, 0.35)),
        A.rect(S + 1, T + 5, 7, 1, E.trim),
        A.rect(S + 3, T - 2, 2, 1, E.trim));
      break;
    case "horned":
      (A.rect(S - 1, T - 1, 10, 6, E.body),
        A.rect(S + 4, T + 3, 4, 1, 1052696),
        A.rect(S - 1, T - 1, 10, 1, shade(E.body, 0.3)),
        A.line(S + 1, T - 1, S - 1, T - 4, 15261896),
        A.line(S + 7, T - 1, S + 9, T - 4, 15261896),
        A.px(S - 1, T - 5, 15261896),
        A.px(S + 9, T - 5, 15261896));
      break;
    case "crown":
      (A.rect(S - 1, T - 1, 10, 9, E.body),
        A.rect(S + 4, T + 3, 4, 2, 1052696),
        A.rect(S - 1, T - 1, 10, 1, shade(E.body, 0.35)),
        A.rect(S, T - 3, 8, 2, 16764992),
        A.px(S, T - 4, 16764992),
        A.px(S + 4, T - 4, 16764992),
        A.px(S + 7, T - 4, 16764992),
        A.px(S + 4, T - 3, 16724032));
      break;
    case "mask":
      (A.rect(S - 1, T - 1, 10, 9, E.dark),
        A.rect(S + 4, T + 3, 3, 1, E.glow ?? 16711935),
        A.px(S + 7, T + 3, shade(E.glow ?? 16711935, 0.5)),
        A.line(S, T - 1, S - 2, T - 4, E.trim),
        A.line(S + 7, T - 1, S + 9, T - 4, E.trim));
      break;
    case "bandana":
      (A.rect(S, T + 1, 8, 2, E.trim), A.rect(S - 2, T + 2, 2, 1, E.trim), A.px(S - 3, T + 3, E.trim));
      break;
  }
}

function drawHeroShoulder(A, S, T, C) {
  const E = C.look;
  switch (E.shoulder) {
    case "pad":
      (A.rect(S, T, 4, 3, E.trim), A.rect(S, T, 4, 1, shade(E.trim, 0.3)));
      break;
    case "spike":
      (A.rect(S, T, 4, 3, E.trim),
        A.px(S + 1, T - 1, 14209216),
        A.px(S + 1, T - 2, 14209216),
        A.px(S + 3, T - 1, 14209216));
      break;
    case "plate":
      (A.rect(S - 1, T - 1, 6, 4, E.body),
        A.rect(S - 1, T - 1, 6, 1, shade(E.body, 0.4)),
        A.rect(S - 1, T + 2, 6, 1, E.trim));
      break;
    case "fur":
      (A.rect(S - 1, T - 1, 6, 3, 14207144),
        A.px(S - 1, T + 2, 14207144),
        A.px(S + 2, T + 2, 14207144),
        A.px(S + 4, T + 2, 12628112));
      break;
    case "orb":
      (A.circle(S + 2, T + 1, 2, E.trim), A.px(S + 2, T, E.glow ?? 16777215));
      break;
    case "wing":
      (A.poly(
        [
          [S, T + 2],
          [S + 4, T + 2],
          [S + 2, T - 4],
        ],
        E.dark,
      ),
        A.px(S + 2, T - 3, E.trim));
      break;
  }
}

function drawHeroFrame(A, S, T) {
  const C = HERO_POSES[S],
    E = T.look,
    R = T.weight === "heavy",
    h = E.dark,
    m = R ? shade(E.body, -0.25) : PANTS,
    t = E.body,
    a = R ? E.body : SKIN;
  if (C.lying) {
    if (
      (E.cape !== void 0 && A.rect(10, 25, 12, 2, E.cape),
      drawHeroFoot(A, 20, 26, h, m),
      A.rect(12, 23, 9, 6, E.body),
      A.rect(12, 28, 9, 1, E.trim),
      A.rect(5, 23, 7, 7, SKIN),
      A.rect(5, 23, 3, 7, HAIR),
      E.helm !== "none" && E.helm !== "bandana" && A.rect(4, 22, 4, 9, E.helm === "hood" ? E.body : E.trim),
      A.px(9, 27, 2103328),
      C.lying === 2)
    )
      for (let e = 0; e < A.buf.length; e++) {
        const r = A.buf[e];
        if (r >>> 24) {
          const l = (r & 255) * 0.75,
            s = ((r >> 8) & 255) * 0.75,
            u = ((r >> 16) & 255) * 0.75;
          A.buf[e] = ((255 << 24) | (u << 16) | (s << 8) | l) >>> 0;
        }
      }
    return;
  }
  const v = C.dy,
    o = 12 + C.lean;
  if (E.cape !== void 0) {
    const i = C.cape,
      e = o;
    (A.poly(
      [
        [e + 1, 17 + v],
        [e + 4, 17 + v],
        [e + 2 - i, 28],
        [e - 2 - i, 27],
      ],
      E.cape,
    ),
      A.line(e - 2 - i, 27, e + 2 - i, 28, shade(E.cape, -0.3)),
      A.line(e + 1, 18 + v, e - 1 - i, 26, shade(E.cape, 0.2)));
  }
  (drawHeroArm(A, C, C.barm, t, a, !0), drawHeroLeg(A, 13 + C.bl[0], C.bl[1], shade(h, -0.25), shade(m, -0.2), v));
  const n = 17 + v;
  if (
    (A.rect(o, n, 8, 8 - (C.squash ?? 0), E.body),
    A.rect(o, n, 1, 8, shade(E.body, -0.25)),
    A.rect(o + 7, n, 1, 8, shade(E.body, 0.15)),
    A.rect(o, n + 6, 8, 1, E.trim),
    A.px(o + 5, n + 6, 14729312),
    T.id === "chain")
  )
    for (let i = 0; i < 6; i++) for (let e = i % 2; e < 8; e += 2) A.px(o + e, n + i, shade(E.body, -0.18));
  ((T.id === "steel" || T.id === "guardian") &&
    (A.rect(o + 3, n + 1, 2, 4, shade(E.body, 0.35)), A.rect(o + 1, n, 6, 1, shade(E.body, 0.3))),
    T.id === "mage" && (A.rect(o + 3, n, 2, 6, E.trim), A.px(o + 4, n + 2, E.glow ?? 16777215)),
    T.id === "thorns" && (A.px(o + 2, n + 2, 14209216), A.px(o + 5, n + 4, 14209216), A.px(o + 3, n + 1, 14209216)),
    T.id === "vampire" && (A.rect(o + 2, n, 4, 3, 14209240), A.px(o + 4, n + 3, 10489888)),
    T.id === "berserker" && (A.line(o + 1, n + 1, o + 6, n + 5, 3811874), A.px(o + 3, n + 1, 15253616)),
    T.id === "abyss" &&
      (A.rect(o + 3, n + 2, 2, 2, E.glow ?? 11559167), A.px(o + 1, n + 4, E.trim), A.px(o + 6, n + 4, E.trim)),
    T.id === "leather" && A.line(o + 1, n, o + 6, n + 5, shade(E.body, -0.35)),
    T.id === "cloth" && A.rect(o + 3, n, 2, 2, E.trim),
    E.skirt && (A.rect(o - 1, n + 7, 10, 2, shade(E.body, -0.15)), A.px(o + 2, n + 8, E.trim), A.px(o + 6, n + 8, E.trim)),
    drawHeroLeg(A, 16 + C.fl[0], C.fl[1], h, m, v),
    drawHeroHead(A, o, 9 + v, T),
    drawHeroShoulder(A, o + 5, n, T),
    drawHeroArm(A, C, C.arm, t, a, !1));
}

function drawHeroFoot(A, S, T, C, E) {
  (A.rect(S, T - 2, 6, 3, C), A.rect(S + 6, T - 3, 2, 4, E));
}

export function bakeNpcSheet(A, S, T, C) {
  const E = { id: "npc", weight: "medium", look: T },
    R = makeFrames(4, 32, 32, (h, m) => {
      drawHeroFrame(h, m, E);
    });
  addSheet(A, S, R, 32, 32);
}
