// 채집 · 정제 · 제작 자료 (3단계, 2026-12-11): 자원 8갈래 × 티어 9 · 정제품 · 도구 · 소모품 · 시설마다 만드는 법
//   가방에서는 몬스터 전리품과 같은 쌓이는 아이템(LOOT 표에 gd.* 로 들어간다) — 저장 · 판매 · 정보창이 그대로 돈다
//   숫자(값 · 정제 수 · 수수료 · 효과)는 balance.js
import * as BAL from "./balance.js";
import { LOOT } from "./loot.js";

// ── 자원 갈래 ──
//   tool: 캐는 도구 · st: 정제하는 시설(없으면 정제 없음) · raw/ref: 이름 만들기 · col: 아이콘 · 노드 바탕색(티어마다)
export const FAM = {
  ore: { ko: "광석", tool: "pick", st: "smelt", names: ["구리", "주석", "철", "흑철", "금", "흑강", "미스릴", "백은", "흑요"], raw: (n) => `${n} 광석`, ref: (n) => `${n} 주괴`, refKo: "주괴",
    col: [0xb8703a, 0xa8a8a0, 0x8a8a90, 0x4a4a56, 0xe0b040, 0x2a2a34, 0x8ad0e8, 0xe8e8f0, 0x241a2c] },
  stone: { ko: "돌", tool: "pick", st: "mason", names: ["석회암", "사암", "화강암", "현무암", "대리석", "흑요암", "월장석", "성석", "태고석"], raw: (n) => n, ref: (n) => `${n} 석재`, refKo: "석재",
    col: [0xd8d0b8, 0xd0a070, 0xa8a0a0, 0x4a4a50, 0xf0ece4, 0x2a2430, 0xb8c8f0, 0xf0e0b0, 0x8a7aa0] },
  wood: { ko: "나무", tool: "axe", st: "lumber", names: ["자작", "소나무", "참나무", "물푸레", "주목", "흑단", "은빛나무", "고목", "세계수"], raw: (n) => `${n} 통나무`, ref: (n) => `${n} 판자`, refKo: "판자",
    col: [0xe8dcc0, 0xc89a5a, 0x9a6a3a, 0xb8a078, 0xa04a2a, 0x3a2a24, 0xc8d0d8, 0x6a5a3a, 0xd8b060] },
  fiber: { ko: "섬유", tool: "sickle", st: "loom", names: ["아마", "대마", "모시", "목화", "비단풀", "달빛풀", "은실풀", "금실풀", "태고 넝쿨"], raw: (n) => `${n} 섬유`, ref: (n) => `${n} 천`, refKo: "천",
    col: [0xd8c890, 0x9aa860, 0xe0e0d0, 0xf4f0e8, 0xe8b8c8, 0xa8b8f0, 0xd0d8e0, 0xf0c860, 0x7ac0a0] },
  hide: { ko: "날가죽", tool: "knife", st: "tan", names: ["토끼", "사슴", "늑대", "곰", "와이번", "거인", "용", "성수", "태고 짐승"], raw: (n) => `${n} 날가죽`, ref: (n) => `${n} 가죽`, refKo: "가죽",
    col: [0xd8c8b0, 0xb88a5a, 0x8a8078, 0x6a4a30, 0x5a7a5a, 0x9a6a4a, 0x8a2a2a, 0xe8e0d0, 0x3a2a3a] },
  herb: { ko: "약초", tool: "sickle", st: null, names: ["들쑥", "박하", "이끼버섯", "은방울꽃", "화염초", "서리꽃", "달맞이버섯", "용혈초", "태고 연꽃"], raw: (n) => n,
    col: [0x7a9a4a, 0x5ac08a, 0x8a9a5a, 0xf0f0f0, 0xe0602a, 0x9ad8f0, 0xe8d870, 0xb02030, 0xf0b0d8] },
  fish: { ko: "물고기", tool: "rod", st: null, names: ["피라미", "붕어", "송어", "메기", "연어", "철갑상어", "은빛 장어", "달빛 잉어", "심연어"], raw: (n) => n,
    col: [0xa8b0a0, 0x9a8a5a, 0x8a9a8a, 0x5a5a48, 0xd88a6a, 0x5a6a70, 0xc0c8d0, 0xe8e0b8, 0x3a3060] },
  gem: { ko: "강화석 원석", tool: "pick", st: "forge", names: ["흐린", "탁한", "맑은", "푸른", "붉은", "보랏빛", "별빛", "햇빛", "태고"], raw: (n) => `${n} 강화석 원석`, ref: (n) => `${n} 강화석`, refKo: "강화석",
    col: [0x9a9aa0, 0x8aa0a8, 0xa8d8e8, 0x5a8ae8, 0xe0504a, 0xa060e0, 0xd8e8ff, 0xffd860, 0xf0f0ff] },
};
export const FAM_IDS = Object.keys(FAM);
export const TOOL = { pick: "곡괭이", axe: "도끼", sickle: "낫", knife: "가죽칼", rod: "낚싯대" };
export const TOOL_IDS = Object.keys(TOOL);
// 도구 재료 [갈래, 정제품?, 수]
const TOOL_NEED = { pick: [["ore", 1, 2], ["wood", 1, 2]], axe: [["ore", 1, 2], ["wood", 1, 2]], sickle: [["ore", 1, 1], ["wood", 1, 1], ["fiber", 1, 1]], knife: [["ore", 1, 2], ["hide", 1, 1]], rod: [["wood", 1, 3], ["fiber", 1, 2]] };

// ── 소모품 ──
//   st: 만드는 곳 · need: [갈래, 정제품?, 수] · kind: 마시기 drink / 음식 food / 던지기 throw / 놓기 place
export const USE = {
  heal: { ko: "회복약", st: "apoth", kind: "drink", need: [["herb", 0, 2]], col: 0xd8303a },
  regen: { ko: "재생약", st: "apoth", kind: "drink", need: [["herb", 0, 4]], col: 0xe87a8a },
  mana: { ko: "마나약", st: "apoth", kind: "drink", need: [["herb", 0, 2], ["fiber", 0, 1]], col: 0x3a6ae0 },
  cure: { ko: "해독약", st: "apoth", kind: "drink", need: [["herb", 0, 3]], col: 0x6ad07a },
  might: { ko: "힘의 물약", st: "apoth", kind: "drink", need: [["herb", 0, 2], ["hide", 0, 1]], col: 0xe8902a },
  stone: { ko: "돌껍질 물약", st: "apoth", kind: "drink", need: [["herb", 0, 2], ["stone", 0, 2]], col: 0x9a8a78 },
  wind: { ko: "바람걸음 물약", st: "apoth", kind: "drink", need: [["herb", 0, 2], ["fiber", 0, 2]], col: 0x8ae0d0 },
  hawk: { ko: "매눈 물약", st: "apoth", kind: "drink", need: [["herb", 0, 2], ["fish", 0, 1]], col: 0xf0d050 },
  stew: { ko: "생선 스튜", st: "kitchen", kind: "food", need: [["fish", 0, 2], ["herb", 0, 1]], col: 0xc8803a },
  smoked: { ko: "훈제 생선", st: "kitchen", kind: "food", need: [["fish", 0, 2], ["wood", 0, 1]], col: 0x8a5a2a },
  soup: { ko: "약초 수프", st: "kitchen", kind: "food", need: [["herb", 0, 3], ["fish", 0, 1]], col: 0x7aa04a },
  bomb: { ko: "화약 폭탄", st: "forge", kind: "throw", need: [["ore", 1, 1], ["fiber", 1, 1], ["stone", 0, 1]], col: 0x3a3a40 },
  poison: { ko: "독병", st: "forge", kind: "throw", need: [["herb", 0, 3], ["stone", 0, 1]], col: 0x7ac03a },
  smoke: { ko: "연막탄", st: "forge", kind: "throw", need: [["fiber", 1, 2], ["wood", 0, 1]], col: 0xb0b0b8 },
  trap: { ko: "곰덫", st: "forge", kind: "place", need: [["ore", 1, 2], ["wood", 1, 1]], col: 0x6a6a70 },
  // 보호 부적 (4단계 강화): 쓰는 것이 아니라 강화 모루에 올린다 — 실패해도 파괴 대신 유지
  ward: { ko: "보호 부적", st: "apoth", kind: "charm", need: BAL.WARD_NEED, col: 0x8a6ad8 },
};
export const USE_IDS = Object.keys(USE);

// ── 장비 만들기 재료 (무기 계열 · 방어구 갈래) — 알비온처럼 수는 티어와 상관없이 같고, 재료 티어가 결과 티어 ──
const WEAPON_NEED = {
  sword: [["ore", 1, 4], ["hide", 1, 1]], dual: [["ore", 1, 4], ["hide", 1, 2]], greatsword: [["ore", 1, 6], ["wood", 1, 2]], hammer: [["ore", 1, 6], ["wood", 1, 2]],
  scythe: [["ore", 1, 4], ["wood", 1, 3]], spear: [["ore", 1, 2], ["wood", 1, 4]], gauntlet: [["ore", 1, 3], ["hide", 1, 3]],
  bow: [["wood", 1, 5], ["fiber", 1, 2]], crossbow: [["wood", 1, 4], ["ore", 1, 2], ["fiber", 1, 1]], staff: [["wood", 1, 4], ["fiber", 1, 3]], tome: [["fiber", 1, 4], ["hide", 1, 2]],
};
const ARMOR_NEED = { 중갑: [["ore", 1, 6], ["hide", 1, 2]], 경갑: [["hide", 1, 5], ["fiber", 1, 2]], 로브: [["fiber", 1, 6], ["hide", 1, 1]], 망토: [["fiber", 1, 4], ["hide", 1, 2]], 방패: [["ore", 1, 4], ["wood", 1, 3]] };
export const weaponNeed = (arch) => WEAPON_NEED[arch] ?? WEAPON_NEED.sword;
export const armorNeed = (cls) => ARMOR_NEED[cls] ?? [["ore", 1, 3], ["hide", 1, 3]];

// ── 시설 ──
export const STATION = {
  smelt: { ko: "제련소", fam: "ore", who: "제련공" },
  mason: { ko: "석공장", fam: "stone", who: "석공" },
  lumber: { ko: "제재소", fam: "wood", who: "목수" },
  tan: { ko: "무두질터", fam: "hide", who: "무두장이" },
  loom: { ko: "베틀", fam: "fiber", who: "직조공" },
  apoth: { ko: "약방", who: "약제사" },
  kitchen: { ko: "부엌 화덕", who: "요리사" },
};

// ── 아이템 id (LOOT 표의 lid) ──
export const rawId = (f, t) => `gd.r.${f}.${t}`;
export const refId = (f, t) => `gd.f.${f}.${t}`;
export const toolId = (k, t) => `gd.t.${k}.${t}`;
export const useId = (k, t) => `gd.u.${k}.${t}`;
export const needId = ([f, refined], t) => (refined ? refId(f, t) : rawId(f, t));
export const goodOf = (lid) => LOOT[lid]?.good ?? null;
export const isGood = (it) => it?.kind === "loot" && !!LOOT[it.lid]?.good;

// ── 표에 넣기 ──
const T9 = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const add = (lid, name, good, value, shape, hue) => ((good.mc = FAM.ore.col[good.t - 1]), (good.wc = FAM.wood.col[good.t - 1]), (LOOT[lid] = { lid, mid: null, zid: null, zname: "", monster: "", elite: !1, rar: "common", name, shape, w: 0.9, value: Math.max(1, Math.round(value)), hue, good }));
const needVal = (need, t) => need.reduce((s, q) => s + (LOOT[needId(q, t)]?.value ?? 0) * q[2], 0);
for (const [f, F] of Object.entries(FAM))
  for (const t of T9) {
    add(rawId(f, t), F.raw(F.names[t - 1]), { cat: "raw", fam: f, t }, BAL.RES_VALUE[t] * (f === "gem" ? 3 : 1), f, F.col[t - 1]);
    if (!F.st) continue;
    const v = BAL.RES_VALUE[t] * BAL.REFINE_RAW[t] * BAL.REFINED_V * (f === "gem" ? 3 : 1) + (t > 1 ? LOOT[refId(f, t - 1)].value : 0);
    add(refId(f, t), F.ref(F.names[t - 1]), { cat: "ref", fam: f, t }, v, f + "_ref", F.col[t - 1]);
  }
for (const [k, ko] of Object.entries(TOOL)) for (const t of T9) add(toolId(k, t), `${BAL.TIER_NAME[t]} ${ko}`, { cat: "tool", tool: k, t }, needVal(TOOL_NEED[k], t) * BAL.MADE_V, "tool_" + k, FAM.ore.col[t - 1]);
for (const [k, U] of Object.entries(USE)) for (const t of T9) add(useId(k, t), U.ko, { cat: "use", use: k, t, kind: U.kind }, needVal(U.need, t) * BAL.MADE_V, "use_" + k, U.col);

// ── 만드는 법 ──
//   { out: lid · gear: 장비 id, t, need: [[lid, 수]], fee }
const R0 = (out, t, need, extra = {}) => ({ out, t, need: need.map((q) => [needId(q, t), q[2]]), fee: BAL.CRAFT_FEE[t], ...extra });
export function refineRecipe(f, t) {
  const need = [[rawId(f, t), BAL.REFINE_RAW[t]]];
  t > 1 && need.push([refId(f, t - 1), 1]);
  return { out: refId(f, t), t, need, fee: Math.round(BAL.CRAFT_FEE[t] * 0.4) };
}
export const toolRecipe = (k, t) => R0(toolId(k, t), t, TOOL_NEED[k]);
export const useRecipe = (k, t) => R0(useId(k, t), t, USE[k].need);
export const gearRecipe = (id, t, need) => R0(null, t, need, { gear: id });
// 시설에서 만드는 것 (장비는 대장간 · 갑옷 공방이 상점 목록으로 따로 붙인다)
export function stationList(st) {
  const S = STATION[st];
  if (S?.fam) return [{ key: "ref:" + S.fam, rec: (t) => refineRecipe(S.fam, t), lid: (t) => refId(S.fam, t) }];
  const out = USE_IDS.filter((k) => USE[k].st === st).map((k) => ({ key: "use:" + k, rec: (t) => useRecipe(k, t), lid: (t) => useId(k, t) }));
  st === "forge" && out.unshift(...TOOL_IDS.map((k) => ({ key: "tool:" + k, rec: (t) => toolRecipe(k, t), lid: (t) => toolId(k, t) })), { key: "ref:gem", rec: (t) => refineRecipe("gem", t), lid: (t) => refId("gem", t) });
  return out;
}

// ── 가방 속 도구: 같은 종류는 가장 높은 티어를 쓴다 ──
export function bestTool(items, k) {
  let best = 0;
  for (const it of items ?? []) {
    const g = it?.kind === "loot" ? LOOT[it.lid]?.good : null;
    g && g.cat === "tool" && g.tool === k && g.t > best && (best = g.t);
  }
  return best;
}
// 노드를 캘 수 있나 · 걸리는 시간
export const canGather = (toolT, nodeT) => toolT >= nodeT - BAL.GATHER.needTool;
export const gatherTime = (toolT, nodeT, speedBuff = 0) => Math.max(BAL.GATHER.minHold, (BAL.GATHER.hold * Math.pow(1 - BAL.GATHER.toolFast, Math.max(0, toolT - (nodeT - BAL.GATHER.needTool)))) / (1 + speedBuff));

// ── 강화 (4단계) ──
export const isEnhStone = (it) => it?.kind === "loot" && LOOT[it.lid]?.good?.cat === "ref" && LOOT[it.lid].good.fam === "gem";
export const isWard = (it) => it?.kind === "loot" && LOOT[it.lid]?.good?.use === "ward";
export const goodTier = (it) => LOOT[it?.lid]?.good?.t ?? 0;
