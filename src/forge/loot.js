// 몬스터 전리품 (2026-11-29 경제 개편 2단계)
//   몬스터마다 1~4종 (짜바리 1~2 · 보통 3 · 정예 4). 희귀도 흔함 · 고급 · 희귀 · 영웅
//   값 = 처치 한 번의 평균 값(balance.js killValue)을 희귀도 배율로 나눈 것. 가방 한 칸에 99개까지 쌓인다. 판매소에서 팔거나 길드 의뢰에 낸다
//   그림: 부위별 틀(가죽 · 송곳니 · 뼈 · 깃털 · 비늘 · 핵 · 천 …) + 몬스터 무리 색. 희귀 이상은 빛 테두리와 장식
import { BESTIARY } from "./bestiary.js";
import * as BAL from "./balance.js";
import { drawLoot } from "./icons/lootart.js";
import { drawGood } from "./icons/goodsart.js";

export const RAR_KO = { common: "흔함", uncommon: "고급", rare: "희귀", epic: "영웅" };
export const RAR_COL = { common: 0xc8c0b0, uncommon: 0x7ad860, rare: 0x6ab8ff, epic: 0xc58aff };
const RAR_MULT = { common: 1, uncommon: 2.5, rare: 6, epic: 15 };
// 처치 한 번에 떨어질 확률 (전리품 한 종마다) — 정예는 3배
export const DROP_P = { common: 0.55, uncommon: 0.22, rare: 0.06, epic: 0.015 };
export const STACK_MAX = 99;
// 아이템 티어 (2026-12-10): 전리품 = 나온 지역 단계 + 희귀도(balance.js LOOT_TIER_OFS) · 장비 = grade · 융합석 = 0(티어 없음)
export const lootTier = (lid) => { const L = LOOT[lid]; return L?.good ? L.good.t : L ? BAL.tierClamp(BAL.tierOf(L.zid) + (BAL.LOOT_TIER_OFS[L.rar] ?? 0)) : 1; };
export const tierOfItem = (it) => (!it || it.kind === "stone" || it.id === "STONE" ? 0 : it.kind === "loot" ? (LOOT[it.lid]?.pouch ? 0 : lootTier(it.lid)) : BAL.tierClamp(it.grade ?? 1));

const hs = (s) => { let h = 2166136261 >>> 0; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

// ── 무리(계통): 이름 · 원형으로 가른다 ──
const FAM_RULES = [
  ["spider", /거미|통거미|깡충거미|문짝거미|거미불가사리/],
  ["slime", /슬라임|젤리|해파리|점액|웅덩이|덩어리/],
  ["ghost", /망령|유령|해골|구울|원혼|그림자|좀비|구더기|시체|뼈|척추/],
  ["construct", /석상|가고일|골렘|인형|부유석|룬|기계|태엽|수문장|파수|조각상|미믹|항아리|거울|유리병|수지/],
  ["spirit", /정령|반딧불|요정|빛|불꽃|번개|구름|안개|위습|도깨비/],
  ["plant", /덩굴|버섯|새싹|맨드레이크|꽃|이끼|뿌리|나무|잎|포자|퍼프볼|선인장|갈대/],
  ["bird", /새|매|참새|올빼미|까치|제비|까마귀|독수리|그리폰|어미새|닭|오리|박쥐/],
  ["insect", /말벌|벌|나방|나비|사마귀|개미|벌레|애벌레|지네|딱정벌레|무당벌레|사슴벌레|진드기|좀벌레|꼽등이|대벌레|잠자리|매미|풍뎅이|전갈|낙타거미|모기/],
  ["reptile", /도마뱀|뱀|독사|코브라|바실리스크|거북|가재|장어|상어|악어|두꺼비|개구리|아나콘다|와이번|게|소라게|민달팽이|문어|촉수|도롱뇽|거머리|웜|모래 입/],
  ["humanoid", /고블린|기사|병사|주술사|장인|도적|산적|궁수|켄타우로스|오우거|트롤|수도사|사제|광부|상인|코볼트|오크|약탈자|무사|족장|마녀|원숭이/],
  ["beast", /./],
];
// 마지막 낱말(몸통 이름)로 먼저 가르고, 안 되면 전체 이름으로 ("이끼 거북" = 파충 · "고블린 정찰병" = 사람꼴)
const famOf = (m) => {
  const last = m.name.split(" ").pop();
  const hit = FAM_RULES.slice(0, -1).find(([, re]) => re.test(last)) ?? FAM_RULES.find(([, re]) => re.test(m.name));
  return (hit ?? ["beast"])[0];
};

// ── 부위: [키, 이름, 그림 틀, 무게(줍기·튕김)] — 희귀도 차례로 고른다 ──
const P = (k, n, shape, w = 1) => ({ k, n, shape, w });
const FAM = {
  beast: { c: [P("hide", "가죽", "hide", 1.2), P("fur", "털뭉치", "fur", 0.5), P("bone", "뼈", "bone", 1)], u: [P("fang", "송곳니", "fang", 0.6), P("claw", "발톱", "claw", 0.6), P("horn", "뿔", "horn", 1)], r: [P("heart", "심장", "heart", 1), P("eye", "눈알", "eye", 0.4)], e: [P("trophy", "우두머리 송곳니 목걸이", "necklace", 0.6)], pal: [0x8a6a4a, 0x6a5a48, 0x9a7a5a] },
  insect: { c: [P("chitin", "껍질 조각", "chitin", 0.6), P("wing", "날개", "wing", 0.3), P("leg", "마디 다리", "claw", 0.4)], u: [P("stinger", "독침", "stinger", 0.4), P("venom", "독주머니", "sac", 0.7), P("antenna", "더듬이", "antenna", 0.3)], r: [P("eye", "겹눈", "eye", 0.4), P("jelly", "로열 젤리", "vial", 0.8)], e: [P("amber", "호박 속 표본", "amber", 0.8)], pal: [0x6a8a3a, 0xb08a2a, 0x5a6a7a] },
  bird: { c: [P("feather", "깃털", "feather", 0.2), P("beak", "부리", "fang", 0.5), P("bone", "새뼈", "bone", 0.4)], u: [P("plume", "꽁지깃", "plume", 0.2), P("talon", "갈고리발톱", "claw", 0.5)], r: [P("egg", "알", "egg", 1), P("eye", "날카로운 눈", "eye", 0.3)], e: [P("prism", "무지갯빛 깃", "plume", 0.2)], pal: [0x8a7a6a, 0x5a6a8a, 0xb0a080] },
  slime: { c: [P("goo", "점액 덩이", "glob", 1), P("jelly", "젤리", "jelly", 0.8)], u: [P("core", "핵 조각", "shard", 0.6), P("bubble", "기포 주머니", "sac", 0.5)], r: [P("core2", "응축된 핵", "orb", 0.8)], e: [P("pearl", "점액 진주", "pearl", 0.5)], pal: [0x6ad060, 0x60a8d0, 0xc070c0] },
  plant: { c: [P("leaf", "잎", "leaf", 0.2), P("vine", "줄기", "vine", 0.6), P("seed", "씨앗", "seed", 0.3)], u: [P("petal", "꽃잎", "petal", 0.2), P("root", "뿌리", "root", 0.8), P("spore", "포자 가루", "pouch", 0.4)], r: [P("sap", "수액 병", "vial", 0.8)], e: [P("goldseed", "황금 씨앗", "seed", 0.4)], pal: [0x5a9a3a, 0x8a6a3a, 0xb05a8a] },
  humanoid: { c: [P("cloth", "천 조각", "cloth", 0.4), P("trinket", "녹슨 장신구", "trinket", 0.4), P("badge", "표식", "badge", 0.3)], u: [P("ear", "귀", "ear", 0.3), P("scrap", "무기 조각", "scrap", 1.2), P("pouch", "낡은 주머니", "pouch", 0.6)], r: [P("ring", "보석 반지", "ring", 0.2), P("map", "지도 조각", "scroll", 0.3)], e: [P("chief", "족장의 목걸이", "necklace", 0.6)], pal: [0x6a7a3a, 0x8a5a3a, 0x7a6a8a] },
  construct: { c: [P("rock", "돌 조각", "rock", 1.4), P("dust", "돌가루", "pouch", 0.8)], u: [P("rune", "룬 조각", "rune", 1), P("gear", "쇠 부품", "gear", 1)], r: [P("core", "마력 핵", "orb", 1)], e: [P("seal", "고대 각인석", "rune", 1.2)], pal: [0x8a8a80, 0x6a7a8a, 0xa89a7a] },
  ghost: { c: [P("dust", "뼛가루", "pouch", 0.5), P("rag", "삭은 천", "cloth", 0.3), P("bone", "뼛조각", "bone", 0.6)], u: [P("skull", "해골", "skull", 1), P("ecto", "영혼 정수", "wisp", 0.2)], r: [P("eye", "흐릿한 눈알", "eye", 0.3)], e: [P("medal", "저주받은 메달", "token", 0.5)], pal: [0x9aa8b0, 0x7a6a8a, 0xb0b8a0] },
  reptile: { c: [P("scale", "비늘", "scale", 0.4), P("hide", "가죽", "hide", 1.2), P("tail", "꼬리", "tail", 0.8)], u: [P("fang", "독니", "fang", 0.5), P("shell", "껍데기", "shell", 1.2), P("venom", "독주머니", "sac", 0.7)], r: [P("eye", "세로 동공 눈", "eye", 0.4), P("egg", "알", "egg", 1)], e: [P("crown", "왕 비늘", "scale", 0.5)], pal: [0x5a8a5a, 0x8a7a4a, 0x4a7a8a] },
  spirit: { c: [P("mote", "빛 가루", "pouch", 0.2), P("shard", "빛 조각", "shard", 0.3)], u: [P("crystal", "결정", "crystal", 0.6), P("ess", "정수 병", "vial", 0.6)], r: [P("core", "정령 핵", "orb", 0.5)], e: [P("pure", "순수 정수", "vial", 0.5)], pal: [0x8ad0f0, 0xf0d070, 0xc0a0f0] },
  spider: { c: [P("silk", "거미줄 타래", "silk", 0.3), P("leg", "다리", "claw", 0.4), P("chitin", "껍질 조각", "chitin", 0.6)], u: [P("fang", "독니", "fang", 0.4), P("venom", "독주머니", "sac", 0.7)], r: [P("egg", "알주머니", "eggsac", 1)], e: [P("queen", "여왕의 눈", "eye", 0.4)], pal: [0x5a4a5a, 0x7a6a4a, 0x4a5a6a] },
};

// ── 몬스터 → 전리품 표 ──
export const LOOT = {}; // lid → 정의
export const LOOT_OF = {}; // 몬스터 id → [lid…]
const MON = {}; // 몬스터 id → { zone, m }
for (const [zid, Z] of Object.entries(BESTIARY))
  for (const list of Object.values(Z.bands)) for (const m of list) MON[m.id] = { zid, m, zname: Z.name };
// 전리품 이름 앞에 붙일 몬스터 이름: 마지막 낱말, 단 "떼 · 무리 · 정령 …" 같은 두루 쓰는 말이면 그 앞 낱말 ("참새 떼" → 참새)
const GENERIC = new Set(["떼", "무리", "정령", "요정", "기사", "병사", "망령", "인형", "꼬마", "새끼", "덩이"]);
const shortName = (name) => { const w = name.split(" "); return w.length > 1 && GENERIC.has(w[w.length - 1]) ? w[w.length - 2] : w[w.length - 1]; };
function build(mid) {
  const { zid, m, zname } = MON[mid];
  const fam = FAM[famOf(m)], t = m.t ?? 2, el = !!m.e;
  // 몇 종: 짜바리(위협 1) 1~2 · 보통 3 · 정예 4
  const n = el ? 4 : t <= 1 ? (hs(mid + "n") < 0.5 ? 1 : 2) : 3;
  const rars = n === 1 ? ["common"] : n === 2 ? ["common", "uncommon"] : n === 3 ? ["common", hs(mid + "r") < 0.5 ? "common" : "uncommon", "rare"] : ["common", "uncommon", "rare", "epic"];
  const pools = { common: fam.c, uncommon: fam.u, rare: fam.r, epic: fam.e };
  const used = new Set();
  // 종류 수와 상관없이 처치 한 번의 평균 값이 killValue가 되도록 바탕 값을 거꾸로 푼다
  const base = BAL.killValue(mid) / rars.reduce((s, r) => s + Math.min(0.95, DROP_P[r] * (el ? 3 : 1)) * RAR_MULT[r], 0);
  const out = [];
  rars.forEach((r, i) => {
    const pool = pools[r].filter((p) => !used.has(p.k));
    const p = (pool.length ? pool : pools[r])[Math.floor(hs(mid + r + i) * (pool.length || pools[r].length))];
    used.add(p.k);
    const lid = `${mid}.${p.k}`;
    const pal = fam.pal[Math.floor(hs(mid + "p") * fam.pal.length)];
    LOOT[lid] = {
      lid, mid, zid, zname, monster: m.name, elite: el, rar: r,
      name: p.n.startsWith(shortName(m.name)) ? p.n : `${shortName(m.name)} ${p.n}`,
      shape: p.shape, w: p.w, value: Math.max(1, Math.round(base * RAR_MULT[r])),
      hue: hueShift(pal, (hs(lid) - 0.5) * 0.3),
    };
    out.push(lid);
  });
  LOOT_OF[mid] = out;
}
function hueShift(c, k) {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, f = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + k))));
  return (f(r) << 16) | (f(g) << 8) | f(b);
}
for (const mid of Object.keys(MON)) build(mid);
// 다른 몬스터와 이름이 겹치면 몬스터 전체 이름을 붙인다 ("미믹 돌가루" → "항아리 미믹 돌가루")
{
  const seen = {};
  for (const L of Object.values(LOOT)) (seen[L.name] = seen[L.name] ?? []).push(L);
  for (const list of Object.values(seen)) if (list.length > 1) for (const L of list) L.name = `${L.monster} ${L.name.split(" ").slice(1).join(" ") || L.name}`;
}
export const lootOf = (mid) => LOOT_OF[mid] ?? [];
// ── 골드 주머니 (2026-11-29): 처치 골드 대신. 가방에서 우클릭하면 바로 골드가 들어온다 ──
export const POUCH = [["pouch.s", "작은 골드 주머니", 15, "common"], ["pouch.m", "골드 주머니", 60, "uncommon"], ["pouch.l", "큰 골드 주머니", 240, "rare"]];
for (const [lid, name, gold, rar] of POUCH) LOOT[lid] = { lid, mid: null, zid: null, zname: "", monster: "", elite: !1, rar, name, shape: "goldpouch", w: 0.9, value: gold, hue: 0xc8a050, pouch: 1 };
export const isPouch = (it) => it?.kind === "loot" && !!LOOT[it.lid]?.pouch;
// 골드 액수 → 주머니들 (큰 것부터, 남는 7G 이상은 작은 주머니 하나)
export function pouchesFor(gold) {
  const out = [];
  let g = Math.round(gold);
  for (const [lid, , v] of [...POUCH].reverse()) while (g >= v && out.length < 16) (out.push(lid), (g -= v));
  g >= 7 && out.length < 16 && out.push("pouch.s");
  return out;
}

// ── 가방 아이템 ──
let UID = 0;
export const makeLoot = (lid, n = 1) => {
  const L = LOOT[lid];
  if (!L) return null;
  return { id: `LT:${lid}`, lid, kind: "loot", tier: 0, grade: 1, name: L.name, rar: L.rar, count: Math.max(1, n | 0), uid: `lt_${++UID}`, traits: [] };
};
export const isLoot = (it) => it?.kind === "loot";
export const lootKey = (it) => `LT:${it.lid}*${it.count ?? 1}`;
export const lootFromKey = (k) => {
  const m = /^LT:(.+)\*(\d+)$/.exec(String(k));
  return m ? makeLoot(m[1], Number(m[2])) : null;
};
export const lootValue = (it) => (LOOT[it.lid]?.value ?? 1) * (it.count ?? 1);

// ── 그림 (22×22): 부위 틀 + 색 + 희귀도 장식 ──
const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };
const ramp = (c) => [mix(c, 0xffffff, 0.45), mix(c, 0xffffff, 0.18), c, mix(c, 0x000000, 0.3), mix(c, 0x000000, 0.55)];
export function lootIcon(scene, lid) {
  const key = `lt_${lid}`;
  if (scene.textures.exists(key)) return key;
  // 2단계 2-3: 부위마다 실물 그림 + 그 몬스터의 색 · 무늬 (icons/lootart.js). 금화 주머니만 옛 그림
  const art = LOOT[lid]?.good ? drawGood(LOOT[lid]) : LOOT[lid] && !LOOT[lid].pouch ? drawLoot(LOOT[lid]) : null;
  if (art) {
    const cv = scene.textures.createCanvas(key, 22, 22), c = cv.getContext(), img = c.createImageData(22, 22), d = new Uint32Array(img.data.buffer);
    for (let i = 0; i < art.length; i++) art[i] >= 0 && (d[i] = ((255 << 24) | ((art[i] & 255) << 16) | (art[i] & 0xff00) | ((art[i] >> 16) & 255)) >>> 0);
    c.putImageData(img, 0, 0);
    cv.refresh();
    return key;
  }
  const L = LOOT[lid], S = 22, cv = scene.textures.createCanvas(key, S, S), c = cv.getContext();
  const img = c.createImageData(S, S), d = new Uint32Array(img.data.buffer);
  const put = (x, y, col) => { x = Math.round(x), y = Math.round(y); x >= 0 && y >= 0 && x < S && y < S && (d[y * S + x] = ((255 << 24) | ((col & 255) << 16) | (col & 0xff00) | ((col >> 16) & 255)) >>> 0); };
  const get = (x, y) => (x < 0 || y < 0 || x >= S || y >= S ? 0 : d[y * S + x]);
  const pal = ramp(L?.hue ?? 0x8a7a6a), BONE = ramp(0xe8dcc0), IRON = ramp(0x9a968c), GOLD = ramp(0xe8b840), GLASS = ramp(0xb8dcf0);
  // 모양 채우기: inside(x,y) + 빛(왼쪽 위)
  const fill = (inside, P, flat = 0) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (inside(x + 0.5, y + 0.5)) { const l = inside(x - 0.5, y - 0.5) ? (inside(x + 1.5, y + 1.5) ? 2 : 3) : 1; put(x, y, P[Math.min(4, l + flat)]); } };
  const ell = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const cap = (ax, ay, bx, by, r) => (x, y) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t) <= r; };
  const poly = (pts) => (x, y) => { let c2 = !1; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi && (c2 = !c2); } return c2; };
  const U = (...f) => (x, y) => f.some((g) => g(x, y));
  const sh = L?.shape ?? "rock";
  switch (sh) {
    case "hide": fill(poly([[3, 6], [8, 3], [14, 4], [19, 3], [18, 9], [20, 15], [15, 18], [9, 19], [3, 16], [4, 11]]), pal); for (let i = 5; i < 17; i += 4) put(i, 10 + (i % 3), pal[3]); break;
    case "fur": fill(U(ell(8, 12, 5, 5), ell(14, 11, 5, 6), ell(11, 7, 4, 4)), pal); for (const [x, y] of [[6, 9], [12, 6], [16, 13], [9, 14]]) put(x, y, pal[0]); break;
    case "bone": fill(U(cap(5, 16, 16, 5, 2), ell(4, 15, 2.6, 2.6), ell(6, 18, 2.6, 2.6), ell(15, 3.5, 2.6, 2.6), ell(18, 6, 2.6, 2.6)), BONE); break;
    case "skull": fill(U(ell(11, 9, 7, 6.5), poly([[6, 12], [16, 12], [15, 18], [7, 18]])), BONE); fill(ell(8, 10, 1.8, 2), ramp(0x1a1410), 2); fill(ell(14, 10, 1.8, 2), ramp(0x1a1410), 2); for (const x of [8, 10, 12, 14]) put(x, 16, BONE[4]); break;
    case "fang": fill(poly([[7, 3], [14, 3], [12, 12], [10, 19]]), BONE); for (let y = 3; y < 6; y++) for (let x = 7; x < 15; x++) put(x, y, pal[3]); break;
    case "claw": fill(poly([[5, 4], [10, 3], [16, 8], [18, 16], [14, 13], [8, 8]]), mix(0, 0, 0) || BONE.map((c2) => mix(c2, 0x2a2018, 0.35))); break;
    case "horn": fill(poly([[4, 17], [8, 13], [12, 9], [15, 5], [18, 2], [17, 7], [14, 12], [9, 17], [6, 19]]), ramp(mix(0xd8c8a0, L?.hue ?? 0, 0.25))); for (let i = 0; i < 5; i++) put(7 + i * 2, 16 - i * 3, BONE[3]); break;
    case "heart": fill(U(ell(8, 9, 4, 4), ell(14, 9, 4, 4), poly([[4, 10], [18, 10], [11, 19]])), ramp(0xa82a2a)); put(8, 7, 0xffb0a0); break;
    case "eye": fill(ell(11, 11, 7, 6), ramp(0xf0ecd8)); fill(ell(11, 11, 3.5, 3.5), ramp(L?.hue ?? 0x6a8a3a)); fill(ell(11, 11, 1.5, 2.4), ramp(0x0a0808)); put(9, 9, 0xffffff); break;
    case "necklace": for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI; put(11 + Math.cos(t) * 8, 5 + Math.sin(t) * 9, a % 2 ? GOLD[2] : GOLD[3]); } fill(poly([[9, 13], [13, 13], [11, 20]]), BONE); fill(ell(11, 13, 2, 2), ramp(0xc83a3a)); break;
    case "chitin": fill(poly([[4, 8], [11, 4], [18, 8], [17, 15], [11, 19], [5, 15]]), pal); for (let x = 5; x < 18; x++) put(x, 11, pal[4]); put(8, 7, pal[0]); break;
    case "wing": fill(poly([[3, 18], [6, 8], [12, 3], [19, 4], [16, 10], [10, 16]]), ramp(mix(0xd8e8f0, L?.hue ?? 0, 0.2))); for (let i = 0; i < 8; i++) put(5 + i * 1.6, 16 - i * 1.6, 0x6a7a8a), put(8 + i, 10 - i * 0.5, 0x8a9aaa); break;
    case "stinger": fill(poly([[6, 4], [14, 4], [12, 10], [11, 20], [10, 10]]), ramp(0x3a3020)); for (let y = 4; y < 8; y++) for (let x = 7; x < 14; x++) put(x, y, (y % 2 ? GOLD : pal)[2]); break;
    case "sac": fill(ell(11, 12, 6, 7), ramp(mix(L?.hue ?? 0x6ad060, 0x6ad060, 0.5))); for (let x = 9; x < 14; x++) put(x, 4, pal[3]); put(8, 9, 0xffffff); break;
    case "antenna": for (let i = 0; i < 16; i++) put(5 + i * 0.6, 18 - i, pal[2]), put(12 + i * 0.4, 18 - i, pal[3]); fill(ell(15, 3, 1.8, 1.8), pal); fill(ell(18, 3, 1.8, 1.8), pal); break;
    case "vial": fill(U(ell(11, 14, 6, 6), cap(11, 4, 11, 9, 2.2)), GLASS); fill(ell(11, 15, 4.5, 4), ramp(L?.hue ?? 0xd8b040)); for (let x = 9; x < 14; x++) put(x, 3, ramp(0x8a5a30)[2]); put(8, 12, 0xffffff); break;
    case "amber": fill(ell(11, 11, 8, 7), ramp(0xe89a30)); fill(ell(11, 11, 3, 2), ramp(0x3a2a10)); put(7, 7, 0xfff0c0); break;
    case "feather": fill(poly([[4, 19], [8, 12], [12, 6], [17, 2], [16, 8], [12, 14], [7, 18]]), pal); for (let i = 0; i < 16; i++) put(4 + i * 0.85, 19 - i * 1.05, pal[4]); break;
    case "plume": fill(poly([[3, 20], [7, 12], [13, 5], [19, 2], [17, 9], [12, 15], [6, 19]]), ramp(L?.rar === "epic" ? 0xc070f0 : mix(L?.hue ?? 0, 0xd05a3a, 0.4))); for (let i = 0; i < 16; i++) put(3 + i, 20 - i * 1.1, 0xf0e8d0); break;
    case "egg": fill(ell(11, 12, 6, 8), ramp(mix(0xf0e4c8, L?.hue ?? 0, 0.15))); for (const [x, y] of [[9, 9], [13, 14], [10, 16]]) put(x, y, pal[3]); break;
    case "eggsac": fill(U(ell(8, 12, 5, 6), ell(14, 13, 5, 6), ell(11, 8, 4, 4)), ramp(0xe8e4d8)); for (let i = 0; i < 6; i++) put(6 + i * 2, 6 + (i % 3), 0xb0aca0); break;
    case "glob": fill(U(ell(11, 13, 7, 6), ell(8, 8, 3, 3), ell(15, 9, 2.5, 2.5)), ramp(L?.hue ?? 0x6ad060)); put(8, 11, 0xffffff), put(9, 11, 0xffffff); break;
    case "jelly": fill(poly([[5, 7], [17, 7], [18, 16], [4, 16]]), ramp(mix(L?.hue ?? 0x6ad060, 0xffffff, 0.2))); for (let x = 5; x < 18; x++) put(x, 7, 0xffffff); break;
    case "shard": case "crystal": fill(poly(sh === "crystal" ? [[11, 2], [16, 8], [14, 19], [8, 19], [6, 8]] : [[9, 3], [15, 7], [13, 18], [7, 14]]), ramp(sh === "crystal" ? mix(L?.hue ?? 0x8ad0f0, 0x8ad0f0, 0.5) : mix(L?.hue ?? 0x8ad0f0, 0xffffff, 0.3))); for (let y = 4; y < 16; y++) put(10 + (y % 2), y, 0xffffff); break;
    case "orb": fill(ell(11, 11, 7, 7), ramp(mix(L?.hue ?? 0x6ab8ff, 0x8ad0f0, 0.4))); fill(ell(11, 11, 3, 3), ramp(0xffffff)); put(8, 7, 0xffffff); break;
    case "pearl": fill(ell(11, 11, 6, 6), ramp(0xf0e8f0)); put(9, 9, 0xffffff), put(8, 9, 0xffffff); break;
    case "leaf": fill(poly([[4, 18], [6, 10], [11, 5], [18, 3], [16, 10], [11, 16]]), pal.map((c2) => mix(c2, 0x5a9a3a, 0.5))); for (let i = 0; i < 14; i++) put(4 + i, 18 - i, 0x3a6a2a); break;
    case "vine": case "root": for (let i = 0; i < 20; i++) { const x = 3 + i * 0.8, y = 11 + Math.sin(i * 0.6) * 5; fill(ell(x, y, 2, 2), sh === "root" ? ramp(0x8a6a3a) : ramp(0x5a8a3a)); } break;
    case "seed": fill(ell(11, 12, 5, 6.5), L?.rar === "epic" ? GOLD : ramp(0x9a7a3a)); for (let y = 7; y < 18; y++) put(11, y, L?.rar === "epic" ? GOLD[3] : 0x6a5028); break;
    case "petal": fill(U(ell(8, 9, 4, 3), ell(14, 9, 4, 3), ell(11, 14, 3, 4)), ramp(mix(L?.hue ?? 0xd05a8a, 0xf080b0, 0.5))); fill(ell(11, 10, 1.6, 1.6), GOLD); break;
    case "pouch": fill(U(ell(11, 13, 6.5, 6), poly([[8, 6], [14, 6], [13, 9], [9, 9]])), ramp(mix(0xa88a5a, L?.hue ?? 0, 0.25))); for (let x = 8; x < 15; x++) put(x, 8, 0x5a3a1a); break;
    case "cloth": fill(poly([[3, 5], [12, 4], [19, 6], [17, 12], [19, 18], [9, 17], [4, 19], [5, 12]]), ramp(L?.hue ?? 0x8a5a3a)); for (let x = 4; x < 18; x += 3) put(x, 11, pal[4]); break;
    case "trinket": fill(ell(11, 12, 5, 5), ramp(0x9a7a4a)); fill(ell(11, 12, 2.2, 2.2), ramp(0x4a3a2a)); for (let y = 3; y < 8; y++) put(11, y, IRON[3]); break;
    case "badge": fill(poly([[6, 4], [16, 4], [16, 14], [11, 19], [6, 14]]), ramp(L?.hue ?? 0x6a7a3a)); fill(poly([[9, 7], [13, 7], [13, 12], [11, 14], [9, 12]]), ramp(0xc8a050)); break;
    case "ear": fill(poly([[5, 18], [8, 10], [14, 3], [16, 8], [13, 15], [9, 19]]), ramp(mix(L?.hue ?? 0x6a8a3a, 0x86ae4a, 0.5))); for (let i = 0; i < 8; i++) put(10 + i * 0.5, 15 - i, 0x6a3a38); break;
    case "scrap": fill(poly([[4, 16], [14, 4], [18, 6], [8, 18]]), IRON); fill(poly([[3, 15], [6, 18], [4, 20], [1, 17]]), ramp(0x6a4a2a)); break;
    case "ring": for (let a = 0; a < 30; a++) { const t = (a / 30) * Math.PI * 2; put(11 + Math.cos(t) * 5, 13 + Math.sin(t) * 5, GOLD[a < 15 ? 1 : 3]); put(11 + Math.cos(t) * 4, 13 + Math.sin(t) * 4, GOLD[2]); } fill(ell(11, 7, 2.6, 2.6), ramp(0xc83a6a)); break;
    case "scroll": fill(poly([[4, 6], [18, 6], [18, 17], [4, 17]]), ramp(0xe6d4a8)); fill(cap(3, 6, 3, 17, 2), ramp(0xb89a6a)); for (let y = 8; y < 16; y += 3) for (let x = 7; x < 16; x++) hs(x + "" + y + lid) > 0.4 && put(x, y, 0x8a6a4a); break;
    case "rock": fill(poly([[4, 14], [6, 7], [12, 4], [18, 8], [18, 15], [12, 19], [6, 18]]), ramp(mix(0x8a8478, L?.hue ?? 0, 0.3))); break;
    case "rune": fill(poly([[5, 4], [17, 4], [18, 18], [4, 18]]), ramp(0x7a7a80)); for (const [x0, y0, x1, y1] of [[8, 7, 14, 7], [11, 7, 11, 15], [8, 15, 14, 11]]) for (let k = 0; k <= 8; k++) put(x0 + ((x1 - x0) * k) / 8, y0 + ((y1 - y0) * k) / 8, L?.rar === "epic" ? 0xf0d070 : 0x8ad0f0); break;
    case "gear": for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; fill(ell(11 + Math.cos(t) * 7, 11 + Math.sin(t) * 7, 1.8, 1.8), IRON); } fill(ell(11, 11, 6, 6), IRON); fill(ell(11, 11, 2, 2), ramp(0x2a2826)); break;
    case "wisp": fill(U(ell(11, 13, 5, 5), poly([[7, 12], [15, 12], [11, 3]])), ramp(0x9af0e0)); put(10, 12, 0x1a3a3a), put(13, 12, 0x1a3a3a); break;
    case "token": fill(ell(11, 11, 7, 7), ramp(0x6a5a8a)); fill(ell(11, 11, 4.5, 4.5), ramp(0x3a2a4a)); fill(ell(11, 11, 1.8, 1.8), ramp(0xc83ae0)); break;
    case "scale": fill(U(ell(11, 9, 6, 6), poly([[5, 9], [17, 9], [11, 19]])), ramp(L?.rar === "epic" ? 0xe8b840 : L?.hue ?? 0x5a8a5a)); for (let x = 8; x < 15; x++) put(x, 8 + Math.abs(x - 11) * 0.5, 0xffffff); break;
    case "shell": fill(U(ell(11, 12, 8, 6), poly([[4, 12], [18, 12], [11, 4]])), ramp(mix(0xc89a6a, L?.hue ?? 0, 0.2))); for (let i = -6; i <= 6; i += 3) for (let k = 0; k < 8; k++) put(11 + i * (k / 8), 5 + k, 0x8a5a3a); break;
    case "tail": for (let i = 0; i < 18; i++) fill(ell(3 + i, 8 + i * 0.5 + Math.sin(i * 0.4) * 2, 3.2 - i * 0.15, 3.2 - i * 0.15), pal); break;
    case "goldpouch": {
      // 가죽 주머니 + 끈 + 삐져나온 금화
      fill(U(ell(11, 13, 7, 6.5), poly([[7, 6], [15, 6], [14, 9], [8, 9]])), ramp(0x9a6a3a));
      for (let x = 7; x < 16; x++) put(x, 8, 0x5a3418), put(x, 9, 0xd8b040);
      fill(ell(15, 5, 2.4, 1.6), GOLD), fill(ell(8, 4.5, 2.2, 1.5), GOLD), fill(ell(12, 3.5, 2.2, 1.5), GOLD);
      put(14, 4, 0xfff4c0), put(11, 3, 0xfff4c0);
      L?.lid === "pouch.l" && (fill(ell(5, 15, 2, 1.4), GOLD), fill(ell(18, 16, 2, 1.4), GOLD));
      break;
    }
    case "silk": fill(ell(11, 11, 7, 7), ramp(0xe8e4dc)); for (let a = 0; a < 6; a++) for (let k = 0; k < 7; k++) put(11 + Math.cos(a) * k, 11 + Math.sin(a) * k, 0xb0aca0); break;
    default: fill(ell(11, 11, 6, 6), pal);
  }
  // 외곽선 + 희귀도: 고급 이상은 테두리 빛, 영웅은 반짝임 둘
  const out = 0x140c08, rc = L ? RAR_COL[L.rar] : 0;
  const filled = (x, y) => (get(x, y) >>> 24) > 0;
  const edge = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) !filled(x, y) && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) && edge.push([x, y]);
  for (const [x, y] of edge) put(x, y, L && L.rar !== "common" ? mix(out, rc, 0.35) : out);
  if (L?.rar === "epic" || L?.rar === "rare") for (const [x, y] of [[3, 3], [18, 17]]) (put(x, y, 0xffffff), put(x + 1, y, rc), put(x - 1, y, rc), put(x, y + 1, rc), put(x, y - 1, rc));
  c.putImageData(img, 0, 0);
  cv.refresh();
  return key;
}
