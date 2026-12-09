// 무기 표 · 무기 그림 · 베기 효과 텍스처
import { drawWeapon } from "../../forge/weaponart.js";
import { PixelCanvas, addSheet, addTex, makeFrames, mixColor } from "../pixel.js";

export const WEAPONS = [
    {
      id: "sword",
      name: "낡은 검",
      rarity: "common",
      price: 0,
      kind: "melee",
      flat: 0,
      desc: "균형 잡힌 기본 무기. 3연격의 마지막 일격이 강하다.",
      element: "phys",
      critBonus: 0,
      combo: [
        {
          arc: "slash",
          power: 1,
          interval: 0.34,
          windup: 0.05,
          active: 0.09,
          range: 34,
          height: 30,
          knockback: 120,
          stagger: 0.22,
        },
        {
          arc: "slash",
          power: 1,
          interval: 0.34,
          windup: 0.05,
          active: 0.09,
          range: 34,
          height: 30,
          knockback: 120,
          stagger: 0.22,
        },
        {
          arc: "heavy",
          power: 1.5,
          interval: 0.52,
          windup: 0.09,
          active: 0.1,
          range: 40,
          height: 34,
          knockback: 230,
          stagger: 0.4,
          lunge: 140,
        },
      ],
      special: { name: "빠른 연속 베기", desc: "전방을 5회 빠르게 베며 전진한다.", cooldown: 4, power: 0.9 },
      upgrade: {
        costBase: 60,
        dmgPerLevel: 0.09,
        specialPerLevel: 0.08,
        perks: [
          { level: 3, desc: "연속 베기 +2회", mods: { specialCount: 2 } },
          { level: 6, desc: "3타가 검기를 날린다", mods: { comboWave: 1 } },
          { level: 10, desc: "치명타 확률 +10%", mods: { critChance: 0.1 } },
          { level: 15, desc: "특수 공격 위력 +40%", mods: { specialPower: 0.4 } },
        ],
      },
      look: { blade: 13159636, hilt: 8014378, accent: 13934656 },
      strong: "모든 상황에 무난",
      weak: "특화된 장점 없음",
    },
    {
      id: "greatsword",
      name: "대검",
      rarity: "uncommon",
      price: 300,
      kind: "melee",
      flat: 3,
      desc: "느리지만 넓은 범위를 강하게 벤다. 적을 크게 경직시킨다.",
      element: "phys",
      critBonus: 0,
      combo: [
        {
          arc: "heavy",
          power: 2.2,
          interval: 0.8,
          windup: 0.22,
          active: 0.12,
          range: 50,
          height: 46,
          back: 10,
          knockback: 260,
          stagger: 0.6,
          shake: 2,
        },
        {
          arc: "smash",
          power: 3,
          interval: 1,
          windup: 0.28,
          active: 0.12,
          range: 54,
          height: 40,
          back: 6,
          knockback: 320,
          stagger: 0.8,
          lunge: 120,
          shake: 3,
        },
      ],
      special: {
        name: "지면 충격파",
        desc: "대검을 내려찍어 전방으로 두 갈래 충격파를 보낸다.",
        cooldown: 6,
        power: 2.4,
      },
      upgrade: {
        costBase: 80,
        dmgPerLevel: 0.1,
        specialPerLevel: 0.1,
        perks: [
          { level: 3, desc: "충격파 사거리 +40%", mods: { specialRadius: 0.4 } },
          { level: 6, desc: "타격 시 적 방어력 파괴", mods: { armorBreak: 0.35 } },
          { level: 10, desc: "특수 공격 재사용 대기시간 -25%", mods: { specialCdr: 0.25 } },
          { level: 15, desc: "모든 공격 경직 +50%", mods: { stunDur: 0.5 } },
        ],
      },
      look: { blade: 12107980, hilt: 3811914, accent: 9054762 },
      strong: "무리, 방어형 적",
      weak: "빠른 비행형 적",
    },
    {
      id: "dual",
      name: "쌍검",
      rarity: "uncommon",
      price: 320,
      kind: "melee",
      flat: 0,
      desc: "두 자루의 단검으로 매우 빠르게 연타한다. 치명타에 특화.",
      element: "phys",
      critBonus: 0.1,
      combo: [
        {
          arc: "twin",
          power: 0.55,
          interval: 0.16,
          windup: 0.02,
          active: 0.07,
          range: 28,
          height: 26,
          knockback: 50,
          stagger: 0.12,
        },
        {
          arc: "twin",
          power: 0.55,
          interval: 0.16,
          windup: 0.02,
          active: 0.07,
          range: 28,
          height: 26,
          knockback: 50,
          stagger: 0.12,
        },
        {
          arc: "twin",
          power: 0.55,
          interval: 0.16,
          windup: 0.02,
          active: 0.07,
          range: 28,
          height: 26,
          knockback: 50,
          stagger: 0.12,
        },
        {
          arc: "slash",
          power: 0.95,
          interval: 0.32,
          windup: 0.04,
          active: 0.08,
          range: 32,
          height: 30,
          knockback: 150,
          stagger: 0.25,
          lunge: 160,
        },
      ],
      special: {
        name: "연속 돌진 베기",
        desc: "무적 상태로 3회 연속 돌진하며 경로의 적을 벤다.",
        cooldown: 5,
        power: 1.3,
      },
      upgrade: {
        costBase: 70,
        dmgPerLevel: 0.085,
        specialPerLevel: 0.08,
        perks: [
          { level: 3, desc: "공격 시 25% 확률로 출혈", mods: { statusChance: 0.25 } },
          { level: 6, desc: "돌진 +2회", mods: { specialCount: 2 } },
          { level: 10, desc: "치명타 피해 +40%", mods: { critDamage: 0.4 } },
          { level: 15, desc: "공격 속도 +15%", mods: { attackSpeed: 0.15 } },
        ],
      },
      look: { blade: 14212328, hilt: 2763322, accent: 6957706 },
      strong: "단일 대상, 치명타 빌드",
      weak: "방어력 높은 적, 원거리 적",
    },
    {
      id: "spear",
      name: "창",
      rarity: "rare",
      price: 600,
      unlock: "tier2_weapons",
      kind: "melee",
      flat: 2,
      desc: "긴 사거리로 적을 꿰뚫는다. 안전한 거리에서 싸울 수 있다.",
      element: "phys",
      critBonus: 0.03,
      combo: [
        {
          arc: "thrust",
          power: 1.2,
          interval: 0.46,
          windup: 0.08,
          active: 0.1,
          range: 62,
          height: 16,
          knockback: 150,
          stagger: 0.25,
        },
        {
          arc: "thrust",
          power: 1.2,
          interval: 0.46,
          windup: 0.08,
          active: 0.1,
          range: 62,
          height: 16,
          knockback: 150,
          stagger: 0.25,
        },
        {
          arc: "slash",
          power: 1.7,
          interval: 0.7,
          windup: 0.12,
          active: 0.12,
          range: 56,
          height: 40,
          back: 20,
          knockback: 220,
          stagger: 0.35,
        },
      ],
      special: {
        name: "직선 관통 찌르기",
        desc: "먼 거리를 돌진하며 일직선상의 모든 적을 관통한다.",
        cooldown: 4.5,
        power: 3,
      },
      upgrade: {
        costBase: 110,
        dmgPerLevel: 0.09,
        specialPerLevel: 0.09,
        perks: [
          { level: 3, desc: "공격 사거리 +20%", mods: { range: 0.2 } },
          { level: 6, desc: "찌르기가 방어력을 파괴", mods: { armorBreak: 0.3 } },
          { level: 10, desc: "특수 공격 위력 +50%", mods: { specialPower: 0.5 } },
          { level: 15, desc: "치명타 확률 +12%", mods: { critChance: 0.12 } },
        ],
      },
      look: { blade: 13685980, hilt: 9067050, accent: 12595248 },
      strong: "돌진형, 근접형 적",
      weak: "근거리로 파고드는 무리",
    },
    {
      id: "bow",
      name: "활",
      rarity: "uncommon",
      price: 350,
      kind: "ranged",
      flat: 0,
      desc: "마우스 방향으로 화살을 쏜다. 원거리에서 안전하게 싸울 수 있다.",
      element: "phys",
      critBonus: 0.05,
      combo: [
        {
          arc: "shot",
          power: 1.1,
          interval: 0.5,
          windup: 0.1,
          active: 0,
          range: 0,
          height: 0,
          knockback: 90,
          stagger: 0.15,
          projectile: { sprite: "p_arrow", speed: 560, gravity: 300, life: 1.4, radius: 5 },
        },
      ],
      special: { name: "다중 화살", desc: "부채꼴로 화살 5발을 동시에 쏜다.", cooldown: 5, power: 1 },
      upgrade: {
        costBase: 70,
        dmgPerLevel: 0.09,
        specialPerLevel: 0.08,
        perks: [
          { level: 3, desc: "다중 화살 +2발", mods: { specialCount: 2 } },
          { level: 6, desc: "화살이 적 1명 관통", mods: { pierce: 1 } },
          { level: 10, desc: "치명타 피해 +35%", mods: { critDamage: 0.35 } },
          { level: 15, desc: "공격 속도 +15%", mods: { attackSpeed: 0.15 } },
        ],
      },
      look: { blade: 9067050, hilt: 5913114, accent: 14737616 },
      strong: "비행형, 원거리형 적",
      weak: "근접 무리, 방어형 적",
    },
    {
      id: "staff",
      name: "지팡이",
      rarity: "rare",
      price: 800,
      unlock: "tier2_weapons",
      kind: "magic",
      flat: 0,
      desc: "폭발하는 마력 구체를 발사한다. 스킬 위력의 50%가 공격에도 적용된다.",
      element: "fire",
      critBonus: 0,
      status: { type: "burn", chance: 0.3, dur: 3, power: 0.25 },
      combo: [
        {
          arc: "cast",
          power: 1.25,
          interval: 0.6,
          windup: 0.14,
          active: 0,
          range: 0,
          height: 0,
          knockback: 80,
          stagger: 0.2,
          projectile: { sprite: "p_orb", speed: 330, life: 1.6, radius: 7, aoe: 26, trail: 16744512 },
        },
      ],
      special: { name: "마력 폭발", desc: "커서 위치에 거대한 마력 폭발을 일으킨다.", cooldown: 6, power: 3.2 },
      upgrade: {
        costBase: 120,
        dmgPerLevel: 0.09,
        specialPerLevel: 0.1,
        perks: [
          { level: 3, desc: "화상 확률 +25%", mods: { statusChance: 0.25 } },
          { level: 6, desc: "폭발 범위 +40%", mods: { specialRadius: 0.4 } },
          { level: 10, desc: "특수 공격 재사용 대기시간 -30%", mods: { specialCdr: 0.3 } },
          { level: 15, desc: "특수 공격 위력 +50%", mods: { specialPower: 0.5 } },
        ],
      },
      look: { blade: 6965898, hilt: 4860442, accent: 16744512 },
      strong: "무리, 마법 빌드",
      weak: "빠르게 접근하는 적",
    },
    {
      id: "hammer",
      name: "전투 망치",
      rarity: "rare",
      price: 750,
      unlock: "tier2_weapons",
      kind: "melee",
      flat: 4,
      desc: "적의 방어력을 파괴하고 길게 경직시킨다. 방어형 적의 천적.",
      element: "phys",
      critBonus: 0,
      status: { type: "armorBreak", chance: 0.6, dur: 4, power: 0.5 },
      combo: [
        {
          arc: "heavy",
          power: 2.3,
          interval: 0.85,
          windup: 0.24,
          active: 0.1,
          range: 42,
          height: 40,
          knockback: 200,
          stagger: 0.75,
          shake: 2,
        },
        {
          arc: "smash",
          power: 3.4,
          interval: 1.1,
          windup: 0.3,
          active: 0.12,
          range: 46,
          height: 44,
          back: 8,
          knockback: 280,
          stagger: 1,
          shake: 4,
        },
      ],
      special: {
        name: "강력한 내려찍기",
        desc: "도약 후 내려찍어 주변을 기절시키는 충격을 일으킨다.",
        cooldown: 6,
        power: 3.5,
      },
      upgrade: {
        costBase: 110,
        dmgPerLevel: 0.1,
        specialPerLevel: 0.1,
        perks: [
          { level: 3, desc: "경직 시간 +30%", mods: { stunDur: 0.3 } },
          { level: 6, desc: "마무리 타격이 충격파 발생", mods: { comboWave: 1 } },
          { level: 10, desc: "내려찍기 범위 +60%", mods: { specialRadius: 0.6 } },
          { level: 15, desc: "방어력 파괴 효과 강화", mods: { armorBreak: 0.4 } },
        ],
      },
      look: { blade: 8026760, hilt: 5913114, accent: 11569712 },
      strong: "방어형, 대형 적, 보스",
      weak: "빠른 적, 비행형 적",
    },
    {
      id: "scythe",
      name: "낫",
      rarity: "epic",
      price: 2400,
      unlock: "rare_weapons",
      kind: "melee",
      flat: 3,
      desc: "앞뒤를 모두 베는 넓은 공격 범위. 둘러싸였을 때 강하다.",
      element: "dark",
      critBonus: 0.03,
      combo: [
        {
          arc: "spin",
          power: 1.4,
          interval: 0.6,
          windup: 0.1,
          active: 0.14,
          range: 48,
          height: 42,
          back: 40,
          knockback: 160,
          stagger: 0.3,
        },
        {
          arc: "spin",
          power: 2,
          interval: 0.8,
          windup: 0.14,
          active: 0.16,
          range: 52,
          height: 48,
          back: 46,
          knockback: 220,
          stagger: 0.4,
        },
      ],
      special: {
        name: "회전 참격",
        desc: "1.4초 동안 회전하며 주변의 모든 적을 연속으로 벤다.",
        cooldown: 7,
        power: 0.7,
      },
      upgrade: {
        costBase: 220,
        dmgPerLevel: 0.095,
        specialPerLevel: 0.1,
        perks: [
          { level: 3, desc: "적중 시 피해의 3% 흡혈", mods: { lifesteal: 0.03 } },
          { level: 6, desc: "회전 참격 지속시간 +40%", mods: { specialCount: 4 } },
          { level: 10, desc: "적중 시 중독", mods: { statusChance: 0.4 } },
          { level: 15, desc: "치명타 피해 +50%", mods: { critDamage: 0.5 } },
        ],
      },
      look: { blade: 11055304, hilt: 2759210, accent: 9059024 },
      strong: "포위 상황, 무리",
      weak: "원거리형 적",
    },
    {
      id: "crossbow",
      name: "석궁",
      rarity: "epic",
      price: 2e3,
      unlock: "rare_weapons",
      kind: "ranged",
      flat: 6,
      desc: "느리지만 강력한 볼트로 적을 관통한다.",
      element: "phys",
      critBonus: 0.08,
      combo: [
        {
          arc: "bolt",
          power: 3.2,
          interval: 1.1,
          windup: 0.08,
          active: 0,
          range: 0,
          height: 0,
          knockback: 260,
          stagger: 0.5,
          projectile: { sprite: "p_bolt", speed: 820, gravity: 60, life: 1.1, radius: 5, pierce: 2 },
        },
      ],
      special: { name: "관통 볼트", desc: "모든 적을 관통하는 거대한 볼트를 발사한다.", cooldown: 5, power: 5 },
      upgrade: {
        costBase: 200,
        dmgPerLevel: 0.1,
        specialPerLevel: 0.1,
        perks: [
          { level: 3, desc: "관통 +2", mods: { pierce: 2 } },
          { level: 6, desc: "치명타 확률 +15%", mods: { critChance: 0.15 } },
          { level: 10, desc: "공격 속도 +20%", mods: { attackSpeed: 0.2 } },
          { level: 15, desc: "특수 공격 위력 +60%", mods: { specialPower: 0.6 } },
        ],
      },
      look: { blade: 5917242, hilt: 3811866, accent: 10528944 },
      strong: "일렬로 선 적, 엘리트",
      weak: "근접 무리",
    },
    {
      id: "gauntlet",
      name: "건틀릿",
      rarity: "uncommon",
      price: 240,
      kind: "melee",
      flat: 1,
      desc: "사거리는 짧지만 가장 빠른 공격. 마지막 타격이 적을 띄워 날린다.",
      element: "phys",
      critBonus: 0.04,
      combo: [
        {
          arc: "punch",
          power: 0.5,
          interval: 0.14,
          windup: 0.02,
          active: 0.06,
          range: 22,
          height: 22,
          knockback: 40,
          stagger: 0.12,
        },
        {
          arc: "punch",
          power: 0.5,
          interval: 0.14,
          windup: 0.02,
          active: 0.06,
          range: 22,
          height: 22,
          knockback: 40,
          stagger: 0.12,
        },
        {
          arc: "punch",
          power: 0.6,
          interval: 0.16,
          windup: 0.02,
          active: 0.06,
          range: 24,
          height: 22,
          knockback: 60,
          stagger: 0.15,
        },
        {
          arc: "punch",
          power: 1.5,
          interval: 0.4,
          windup: 0.08,
          active: 0.08,
          range: 28,
          height: 30,
          knockback: 300,
          stagger: 0.5,
          lunge: 120,
          shake: 2,
        },
      ],
      special: { name: "연속 충격권", desc: "8연타 후 강력한 충격파 펀치를 날린다.", cooldown: 5, power: 0.55 },
      upgrade: {
        costBase: 55,
        dmgPerLevel: 0.085,
        specialPerLevel: 0.09,
        perks: [
          { level: 3, desc: "마무리 타격 경직 +40%", mods: { stunDur: 0.4 } },
          { level: 6, desc: "공격 속도 +10%", mods: { attackSpeed: 0.1 } },
          { level: 10, desc: "마지막 충격권 범위 +60%", mods: { specialRadius: 0.6 } },
          { level: 15, desc: "치명타 확률 +12%", mods: { critChance: 0.12 } },
        ],
      },
      look: { blade: 10133674, hilt: 6961706, accent: 13672512 },
      strong: "단일 대상, 보스",
      weak: "원거리형, 광역 공격형 적",
    },
  ],
  WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((A) => [A.id, A])),
  WEAPON_GRIP = {};

// 무기 그림: forge/weaponart.js (크기 · 손잡이 자리는 he 표에 그대로)
export function weaponPix(A) {
  return drawWeapon(PixelCanvas, A, WEAPON_GRIP); // 외곽선까지 그려서 돌려준다
}

function slashFrames(A, S, T, C, E, R, h = !1) {
  return makeFrames(
    E,
    R,
    R,
    (m, t) => {
      const a = R / 2,
        v = R / 2,
        o = (t + 1) / E,
        n = -C / 2,
        i = -C / 2 + C * Math.min(1, o * 1.6),
        e = t < E - 1 ? 1 : 0.5,
        r = h ? [0, 0.35] : [0];
      for (const l of r)
        for (let s = n; s <= i; s += 0.02) {
          const u = (s - n) / Math.max(0.001, i - n),
            d = Math.max(1, T * Math.sin(Math.PI * Math.min(1, u)) * (1 - t * 0.12));
          for (let f = 0; f < d; f++) {
            const c = S - f - l * S * 0.3,
              p = a + Math.cos(s) * c,
              g = v + Math.sin(s) * c,
              y = f < 1 ? 16777215 : mixColor(A, 16777215, 0.3 - f * 0.05);
            m.px(p, g, y, Math.round(255 * e * (f < 1 ? 1 : 0.85)));
          }
        }
    },
    null,
  );
}

export function bakeWeaponTex(A) {
  for (const S of WEAPONS) addTex(A, `w_${S.id}`, weaponPix(S));
  (addSheet(A, "fx_slash", slashFrames(14213375, 22, 6, Math.PI * 1.1, 4, 52), 52, 52),
    addSheet(A, "fx_heavy", slashFrames(16769200, 30, 9, Math.PI * 1.25, 4, 72), 72, 72),
    addSheet(A, "fx_twin", slashFrames(14733567, 17, 4, Math.PI * 0.9, 4, 40, !0), 40, 40),
    addSheet(A, "fx_spin", slashFrames(13148415, 30, 6, Math.PI * 2, 4, 72), 72, 72),
    addSheet(
      A,
      "fx_thrust",
      makeFrames(
        4,
        64,
        12,
        (S, T) => {
          const C = 30 + T * 10;
          for (let E = 0; E < C; E++) {
            const R = E / C,
              h = Math.max(1, Math.round(3 * R * (1 - T * 0.2)));
            S.rect(E, 6 - h / 2, 1, h, mixColor(10535167, 16777215, R), Math.round(255 * (0.3 + 0.7 * R)));
          }
        },
        null,
      ),
      64,
      12,
    ),
    addSheet(
      A,
      "fx_punch",
      makeFrames(
        4,
        24,
        24,
        (S, T) => {
          const C = 3 + T * 3;
          S.ring(12, 12, C, 2, 16771248, 255 - T * 50);
          for (let E = 0; E < 6; E++) {
            const R = (E / 6) * Math.PI * 2 + T;
            S.line(
              12 + Math.cos(R) * C,
              12 + Math.sin(R) * C,
              12 + Math.cos(R) * (C + 3),
              12 + Math.sin(R) * (C + 3),
              16777215,
              200 - T * 40,
            );
          }
        },
        null,
      ),
      24,
      24,
    ),
    addSheet(
      A,
      "fx_smash",
      makeFrames(
        5,
        64,
        24,
        (S, T) => {
          const C = 10 + T * 6;
          for (let E = 0; E < 12; E++) {
            const R = 32 + ((E / 11) * 2 - 1) * C,
              h = Math.max(1, (6 - T) * (1 - Math.abs((E / 11) * 2 - 1)) * 2);
            S.circle(R, 22 - h, Math.max(1, 3 - T * 0.4), 14207144, 220 - T * 40);
          }
          T < 3 && S.line(32 - C, 23, 32 + C, 23, 16777215, 200);
        },
        null,
      ),
      64,
      24,
    ),
    addTex(
      A,
      "p_arrow",
      (() => {
        const S = new PixelCanvas(14, 5);
        return (
          S.rect(0, 2, 11, 1, 9067050),
          S.poly(
            [
              [10, 0],
              [14, 2.5],
              [10, 5],
            ],
            13685980,
          ),
          S.rect(0, 1, 3, 1, 14737616),
          S.rect(0, 3, 3, 1, 14737616),
          S
        );
      })(),
    ),
    addTex(
      A,
      "p_bolt",
      (() => {
        const S = new PixelCanvas(16, 5);
        return (
          S.rect(0, 2, 12, 1, 5917242),
          S.rect(0, 1, 12, 1, 8022618),
          S.poly(
            [
              [11, 0],
              [16, 2.5],
              [11, 5],
            ],
            10528944,
          ),
          S.rect(0, 0, 2, 5, 12595248),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "p_bigbolt",
      (() => {
        const S = new PixelCanvas(28, 9);
        return (
          S.rect(0, 3, 22, 3, 5917242),
          S.rect(0, 3, 22, 1, 9075306),
          S.poly(
            [
              [20, 0],
              [28, 4.5],
              [20, 9],
            ],
            13687008,
          ),
          S.rect(0, 1, 3, 7, 16764992),
          S.outline(),
          S
        );
      })(),
    ),
    addSheet(
      A,
      "p_orb",
      makeFrames(
        4,
        14,
        14,
        (S, T) => {
          (S.circle(7, 7, 5, 16736288, 180),
            S.circle(7, 7, 4, 16752704),
            S.circle(7, 7, 2, 16769184),
            S.px(6 + (T % 2), 5, 16777215));
          for (let C = 0; C < 3; C++) {
            const E = T * 0.8 + C * 2.1;
            S.px(7 + Math.cos(E) * 6, 7 + Math.sin(E) * 6, 16765024);
          }
        },
        null,
      ),
      14,
      14,
    ),
    addTex(
      A,
      "p_rock",
      (() => {
        const S = new PixelCanvas(9, 9);
        return (S.circle(4, 4, 3, 9077880), S.px(3, 3, 11578010), S.px(5, 5, 5919816), S.outline(), S);
      })(),
    ),
    addTex(
      A,
      "p_bigrock",
      (() => {
        const S = new PixelCanvas(18, 18);
        return (
          S.circle(9, 9, 7, 9076848),
          S.circle(7, 7, 3, 11051152),
          S.px(11, 12, 5919816),
          S.px(12, 11, 5919816),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "p_thorn",
      (() => {
        const S = new PixelCanvas(10, 5);
        return (
          S.poly(
            [
              [0, 1],
              [10, 2.5],
              [0, 4],
            ],
            8044608,
          ),
          S.px(2, 2, 12644480),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "p_spore",
      (() => {
        const S = new PixelCanvas(10, 10);
        return (S.circle(5, 5, 4, 10145856, 220), S.circle(4, 4, 1, 14745488), S.outline(2768912), S);
      })(),
    ),
    addTex(
      A,
      "p_bomb",
      (() => {
        const S = new PixelCanvas(11, 12);
        return (
          S.circle(5, 7, 4, 2763316),
          S.px(4, 5, 6974074),
          S.rect(5, 1, 1, 3, 9071168),
          S.px(6, 0, 16752672),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "p_fire",
      (() => {
        const S = new PixelCanvas(11, 11);
        return (S.circle(5, 5, 4, 16736288), S.circle(5, 5, 2, 16764992), S.px(4, 4, 16777215), S);
      })(),
    ),
    addTex(
      A,
      "p_sand",
      (() => {
        const S = new PixelCanvas(11, 11);
        return (S.circle(5, 5, 4, 14200944, 200), S.circle(5, 5, 2, 15784096), S.px(7, 3, 16777215), S);
      })(),
    ),
    addTex(
      A,
      "p_icicle",
      (() => {
        const S = new PixelCanvas(12, 5);
        return (
          S.poly(
            [
              [0, 1],
              [12, 2.5],
              [0, 4],
            ],
            10543359,
          ),
          S.line(1, 2, 9, 2, 16777215),
          S.outline(3166320),
          S
        );
      })(),
    ),
    addTex(
      A,
      "p_snowball",
      (() => {
        const S = new PixelCanvas(15, 15);
        return (S.circle(7, 7, 6, 15266047), S.circle(5, 5, 2, 16777215), S.px(9, 10, 11583704), S.outline(5267576), S);
      })(),
    ),
    addTex(
      A,
      "p_ebolt",
      (() => {
        const S = new PixelCanvas(14, 4);
        return (
          S.rect(0, 1, 10, 2, 4864554),
          S.poly(
            [
              [9, 0],
              [14, 2],
              [9, 4],
            ],
            11581632,
          ),
          S.rect(0, 0, 2, 4, 9449504),
          S
        );
      })(),
    ),
    addTex(
      A,
      "p_ballista",
      (() => {
        const S = new PixelCanvas(30, 7);
        return (
          S.rect(0, 2, 24, 3, 6965802),
          S.rect(0, 2, 24, 1, 9071178),
          S.poly(
            [
              [22, 0],
              [30, 3.5],
              [22, 7],
            ],
            12634320,
          ),
          S.rect(0, 0, 3, 7, 10496544),
          S.outline(),
          S
        );
      })(),
    ),
    addSheet(
      A,
      "p_void",
      makeFrames(
        4,
        14,
        14,
        (S, T) => {
          (S.circle(7, 7, 5, 6299808, 200), S.circle(7, 7, 3, 11559167), S.circle(7, 7, 1, 16769279));
          for (let C = 0; C < 4; C++) {
            const E = -T * 0.7 + C * 1.57;
            S.px(7 + Math.cos(E) * 6, 7 + Math.sin(E) * 6, 13668607);
          }
        },
        null,
      ),
      14,
      14,
    ),
    addSheet(
      A,
      "p_arcane",
      makeFrames(
        4,
        12,
        12,
        (S, T) => {
          const C = 3 + (T % 2);
          (S.poly(
            [
              [6, 6 - C - 1],
              [6 + C, 6],
              [6, 6 + C + 1],
              [6 - C, 6],
            ],
            8429823,
          ),
            S.poly(
              [
                [6, 4],
                [8, 6],
                [6, 8],
                [4, 6],
              ],
              14741759,
            ));
        },
        null,
      ),
      12,
      12,
    ),
    addTex(
      A,
      "p_wave",
      (() => {
        const S = new PixelCanvas(18, 28);
        for (let T = 0; T < 28; T++) {
          const C = Math.round(6 * Math.sin((T / 27) * Math.PI)) + 1;
          (S.rect(10 - C, T, C, 1, 15259808, 200), S.px(10, T, 16777215));
        }
        return S;
      })(),
    ),
    addTex(
      A,
      "p_swordwave",
      (() => {
        const S = new PixelCanvas(16, 30);
        for (let T = 0; T < 30; T++) {
          const C = (T - 14.5) / 14.5,
            E = Math.round(10 - (1 - C * C) * 6);
          (S.rect(E, T, 3, 1, 12638463, 220), S.px(E + 2, T, 16777215));
        }
        return S;
      })(),
    ),
    addTex(
      A,
      "p_shadow",
      (() => {
        const S = new PixelCanvas(12, 12);
        return (S.circle(6, 6, 5, 4198496, 200), S.circle(6, 6, 3, 9457872), S);
      })(),
    ),
    addTex(
      A,
      "p_blade",
      (() => {
        const S = new PixelCanvas(13, 13);
        return (
          S.poly(
            [
              [6.5, 0],
              [8, 5],
              [13, 6.5],
              [8, 8],
              [6.5, 13],
              [5, 8],
              [0, 6.5],
              [5, 5],
            ],
            12636384,
          ),
          S.circle(6.5, 6.5, 1.5, 16777215),
          S.outline(),
          S
        );
      })(),
    ));
}
