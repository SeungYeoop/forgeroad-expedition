// 지역 줄(REGIONS) · 업적 표
import { FR_ENDLESS, ENDLESS_START, ENDLESS_LEN } from "../../forge/world.js";
import { FR_WORLD } from "../../forge/zones.js";
import { ZONE_BOSSES } from "../../forge/bestiary.js";
import { BASE } from "../../forge/items.js";
import { Rng, hash2 } from "../rng.js";

export const REGIONS = FR_WORLD,
  ENDLESS_REGIONS = FR_ENDLESS,
  ENDLESS_AT = ENDLESS_START,
  ENDLESS_SPAN = ENDLESS_LEN,
  endlessCache = new Map();

function lerpColor(A, S, T) {
  const C = ((A >> 16) & 255) * (1 - T) + ((S >> 16) & 255) * T,
    E = ((A >> 8) & 255) * (1 - T) + ((S >> 8) & 255) * T,
    R = (A & 255) * (1 - T) + (S & 255) * T;
  return (Math.round(C) << 16) | (Math.round(E) << 8) | Math.round(R);
}

function endlessRegion(A) {
  const S = endlessCache.get(A);
  if (S) return S;
  const T = new Rng(hash2(3783073365, A)),
    C = ENDLESS_REGIONS[(A + Math.floor(A / ENDLESS_REGIONS.length) * 3) % ENDLESS_REGIONS.length],
    E = REGIONS.find((v) => v.id === C.theme),
    R = [];
  for (const v of C.mix) {
    const o = REGIONS.find((n) => n.id === v);
    for (const n of o.enemies) T.chance(0.75) && R.push({ id: n.id, w: n.w });
  }
  R.length < 4 && R.push(...REGIONS.find((v) => v.id === C.mix[0]).enemies);
  const h = { ...E.pal };
  if (C.tint !== void 0) {
    const v = C.tint;
    ((h.sky = [lerpColor(h.sky[0], v, 0.35), lerpColor(h.sky[1], v, 0.3)]),
      (h.far = lerpColor(h.far, v, 0.3)),
      (h.mid = lerpColor(h.mid, v, 0.3)),
      (h.near = lerpColor(h.near, v, 0.25)),
      (h.top = lerpColor(h.top, v, 0.3)),
      (h.topHi = lerpColor(h.topHi, v, 0.25)),
      (h.accent = v),
      (h.fog = v));
  }
  const m = {};
  for (const v of C.mix) {
    const o = REGIONS.find((n) => n.id === v);
    for (const [n, i] of Object.entries(o.patterns)) m[n] = (m[n] ?? 0) + i;
  }
  const t = ENDLESS_AT + A * ENDLESS_SPAN,
    a = {
      id: `endless_${A}`,
      name: C.name,
      sub: `변이의 길 · ${A + 1}구간`,
      start: t,
      end: t + ENDLESS_SPAN,
      boss: `frb${(A * 5 + 3) % 12}`,
      enemies: R,
      hazards: C.hazards,
      density: 1.7 + Math.min(0.6, A * 0.05),
      eliteChance: 0.12 + Math.min(0.15, A * 0.01),
      ceiling: E.ceiling,
      particle: C.particle,
      bg: E.bg,
      patterns: m,
      music: { root: 53 + (A % 5), scale: [0, 2, 4, 6, 8, 10], tempo: 118 + (A % 4) * 4, wave: "square", mood: 8 },
      pal: h,
      theme: E.theme ?? E.id,
      bgId: E.id,
      idx: 12 + A,
    };
  return (endlessCache.set(A, a), a);
}

export function regionAt(A) {
  if (A >= ENDLESS_AT) return endlessRegion(Math.floor((A - ENDLESS_AT) / ENDLESS_SPAN));
  for (const S of REGIONS) if (A < S.end) return S;
  return REGIONS[REGIONS.length - 1];
}

export function regionIndexAt(A) {
  if (A >= ENDLESS_AT) return REGIONS.length + Math.floor((A - ENDLESS_AT) / ENDLESS_SPAN);
  for (let S = 0; S < REGIONS.length; S++) if (A < REGIONS[S].end) return S;
  return REGIONS.length - 1;
}

export function regionByIndex(A) {
  return A < REGIONS.length ? REGIONS[Math.max(0, A)] : REGIONS[REGIONS.length - 1];
}

export const themeOf = (A) => A.theme ?? A.id,
  sumValues = (A) => Object.values(A).reduce((S, T) => S + T, 0),
  // 지금 구조 업적 도우미: 구역 보스 24 · 가진 장비 종류(가방 + 창고 + 장착) · 융합 횟수 · 길드 등급
  zoneBossesSlain = (A) => ZONE_BOSSES.filter((b) => (A.bossKills?.[b.id] ?? 0) > 0).length,
  ownedKinds = (A, kind) => {
    const fr = A.fr ?? {}, ids = new Set();
    for (const k of [...(fr.owned ?? []), ...(fr.bag ?? []), ...Object.values(fr.equip ?? {})]) {
      if (!k || /^(STONE|LT:)/.test(k)) continue;
      const b = BASE[String(k).split("@")[0]];
      (b ? b.kind : fr.items?.[k]?.kind) === kind && ids.add(b ? b.id ?? String(k).split("@")[0] : fr.items[k].name ?? k);
    }
    return ids.size;
  },
  ACHIEVEMENTS = [
    { id: "first_run", name: "첫 탐험", desc: "탐험을 1회 마친다", gold: 50, check: (A) => A.runs >= 1 },
    { id: "runs_10", name: "단골 방랑자", desc: "탐험을 10회 마친다", gold: 400, check: (A) => A.runs >= 10 },
    { id: "runs_50", name: "불굴의 개척자", desc: "탐험을 50회 마친다", gold: 3e3, check: (A) => A.runs >= 50 },
    {
      id: "kills_100",
      name: "사냥 입문",
      desc: "몬스터를 누적 100마리 처치한다",
      gold: 150,
      check: (A) => A.kills >= 100,
    },
    {
      id: "kills_1000",
      name: "노련한 사냥꾼",
      desc: "몬스터를 누적 1,000마리 처치한다",
      gold: 1500,
      check: (A) => A.kills >= 1e3,
    },
    {
      id: "kills_5000",
      name: "전장의 전설",
      desc: "몬스터를 누적 5,000마리 처치한다",
      gold: 8e3,
      check: (A) => A.kills >= 5e3,
    },
    {
      id: "elite_50",
      name: "엘리트 사냥꾼",
      desc: "엘리트를 누적 50마리 처치한다",
      gold: 1200,
      check: (A) => A.eliteKills >= 50,
    },
    {
      id: "boss_first",
      name: "거인 살해자",
      desc: "보스를 처음으로 처치한다",
      gold: 300,
      check: (A) => sumValues(A.bossKills) >= 1,
    },
    {
      id: "boss_all",
      name: "모든 경계의 정복자",
      desc: "구역 보스 24마리를 모두 한 번 이상 처치한다",
      gold: 12e3,
      check: (A) => zoneBossesSlain(A) >= ZONE_BOSSES.length,
      progress: zoneBossesSlain,
      goal: ZONE_BOSSES.length,
    },
    {
      id: "run_kills_100",
      name: "학살자",
      desc: "한 번의 탐험에서 100마리를 처치한다",
      gold: 800,
      check: (A, S) => !!S && S.kills >= 100,
    },
    {
      id: "run_boss_3",
      name: "연전연승",
      desc: "한 번의 탐험에서 보스 3마리를 처치한다",
      gold: 2500,
      check: (A, S) => !!S && S.bosses >= 3,
    },
    {
      id: "clean_500",
      name: "스치지도 못했다",
      desc: "한 번의 탐험에서 피해를 한 번도 입지 않고 30마리를 처치한다",
      gold: 600,
      check: (A, S) => !!S && (S.dmgTaken ?? 0) === 0 && S.kills >= 30,
    },
    {
      id: "big_hit",
      name: "일격필살",
      desc: "한 번의 공격으로 1,000 이상의 피해를 준다",
      gold: 1e3,
      check: (A, S) => !!S && (S.maxHit ?? 0) >= 1e3,
    },
    {
      id: "gold_10k",
      name: "두둑한 주머니",
      desc: "누적 골드 10,000을 획득한다",
      gold: 500,
      check: (A) => A.totalGold >= 1e4,
    },
    {
      id: "gold_100k",
      name: "경계의 부호",
      desc: "누적 골드 100,000을 획득한다",
      gold: 5e3,
      check: (A) => A.totalGold >= 1e5,
    },
    {
      id: "arsenal",
      name: "무기 수집가",
      desc: "서로 다른 무기 10종을 가진다 (가방 · 창고 · 장착)",
      gold: 3e3,
      check: (A) => ownedKinds(A, "weapon") >= 10,
      progress: (A) => ownedKinds(A, "weapon"),
      goal: 10,
    },
    {
      id: "wardrobe5",
      name: "옷장 정리",
      desc: "서로 다른 갑옷 5종을 가진다 (가방 · 창고 · 장착)",
      gold: 800,
      check: (A) => ownedKinds(A, "armor") >= 5,
      progress: (A) => ownedKinds(A, "armor"),
      goal: 5,
    },
    {
      id: "smith10",
      name: "명장의 손길",
      desc: "융합로에서 누적 10번 융합한다",
      gold: 2e3,
      check: (A) => (A.fr?.fusedTotal ?? 0) >= 10,
      progress: (A) => A.fr?.fusedTotal ?? 0,
      goal: 10,
    },
    {
      id: "skill5",
      name: "이름난 모험가",
      desc: "모험가 길드 등급 C에 오른다",
      gold: 800,
      check: (A) => (A.fr?.guild?.rank ?? 0) >= 3,
      progress: (A) => A.fr?.guild?.rank ?? 0,
      goal: 3,
    },
    // 강화 모루 · 각인대 (2026-12-15)
    {
      id: "anvil10",
      name: "모루의 장인",
      desc: "강화 모루에서 누적 10번 망치질을 마친다",
      gold: 1200,
      check: (A) => (A.fr?.enhTotal ?? 0) >= 10,
      progress: (A) => A.fr?.enhTotal ?? 0,
      goal: 10,
    },
    {
      id: "engrave3",
      name: "문양 새기는 자",
      desc: "석공장 각인대에서 장비 셋에 각인을 새긴다",
      gold: 900,
      check: (A) => (A.fr?.engrTotal ?? 0) >= 3,
      progress: (A) => A.fr?.engrTotal ?? 0,
      goal: 3,
    },
    // 훈련소는 없앴다 (2026-11-29) — "단련의 끝" 업적도 뺐다
  ],
  ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((A) => [A.id, A]));

