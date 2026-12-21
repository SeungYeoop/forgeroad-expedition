// 지역 밸런스 (2026-12-01) — 난이도와 보상은 전부 여기서 나온다. 다른 파일은 이 값을 읽기만 한다
//   위험 단계 s = 구역 단계(1~6, 봉인된 빨강 7~9) + 높이·깊이 + 층 띠 + 던전
//   단계 하나 = 장비 티어 하나. 그 단계 티어 장비를 끼고 가면 어느 단계든 싸움 길이가 비슷하다
//   몬스터는 구역·띠마다 평균을 같게 맞추고(명단의 체력은 "그 띠 안에서의 크기"로만 쓴다), 그 위에 단계 곡선을 곱한다
import { BESTIARY } from "./bestiary.js";

// ── 구역 단계 ────────────────────────────────────────
//   1 그래스메어 · 2 나머지 거점 이웃 셋 · 3 파랑 모서리 넷 · 4 노랑 직선 넷 · 5 노랑 사이 여덟 · 6 노랑 모서리 넷 · 7~9 빨강
export function tierOfCell(x, y) {
  const r = Math.max(Math.abs(x), Math.abs(y)), n = Math.abs(x) + Math.abs(y);
  if (r <= 1) return n === 2 ? 3 : x === 1 ? 1 : 2;
  if (r === 2) return n + 2;
  return n <= 4 ? 7 : n === 5 ? 8 : 9;
}
const CELL = (id) => { const m = /^(?:d_)?g(m?)(\d+)_(m?)(\d+)$/.exec(String(id ?? "")); return m ? [(m[1] ? -1 : 1) * +m[2], (m[3] ? -1 : 1) * +m[4]] : null; };
export const tierOf = (zid) => { const c = CELL(zid); return c ? tierOfCell(...c) : 1; };
// 같은 단계 안에서도 지상보다 하늘·지하가 조금 더 위험하고 조금 더 번다
export const ZONE_PLUS = 0.1; // |y| 한 칸마다
export const BAND_PLUS = { ground: 0, sky: 0.35, under: 0.5, low: 0, mid: 0.25, high: 0.5, top: 0, bot: 0.5 };
export const DUNGEON_PLUS = 0.5;
const isDg = (zid) => String(zid ?? "").startsWith("d_");
export const stageOf = (zid, band) => { const c = CELL(zid); return c ? tierOfCell(...c) + Math.abs(c[1]) * ZONE_PLUS + (BAND_PLUS[band] ?? 0) + (isDg(zid) ? DUNGEON_PLUS : 0) : 1; };
// 장비 종류 목록(items.json region 0~11)을 여는 폭
export const itemRegion = (tier) => [0, 0, 2, 4, 7, 9, 11][Math.min(6, tier)];

// ── 단계 곡선 (단계 하나마다 곱) ─────────────────────
export const GROW = { hp: 1.4, atk: 1.22, value: 1.5, xp: 1.35, fame: 1.55 };
const up = (k, s) => Math.pow(GROW[k], s - 1);
// 난이도 (12/10 "적이 너무 셈"): 모든 몬스터·정예·보스·주인·현상수배 체력·공격에 곱한다
export const EASE = { hp: 0.9, atk: 0.8 };
// ── 맵별 몬스터 난이도 (직접 고치는 격자) ──
//   세계 지도 모양 그대로 (위 = 하늘 쪽, 가운데 0 = 거점, 그 오른쪽 1.0 = 그래스메어 = 표준)
//   숫자 = 표준보다 몇 배 센가 (체력·공격을 합친 세기). 2 = 두 배 · 0.5 = 절반
//   맵의 잡몹·정예·던전 주인·현상수배·구역 보스와 그 맵 숨은 던전에 적용. 보상은 상관없음
export const DIFF_GRID = [
  [9.2, 7.1, 5.4, 5.4, 5.4, 7.1, 9.2],
  [6.9, 4.0, 3.1, 2.4, 3.1, 4.0, 6.9],
  [5.1, 3.0, 1.8, 1.3, 1.8, 3.0, 5.1],
  [5.0, 2.2, 1.3, 0.0, 1.0, 2.2, 5.0],
  [5.1, 3.0, 1.8, 1.3, 1.8, 3.0, 5.1],
  [6.9, 4.0, 3.1, 2.4, 3.1, 4.0, 6.9],
  [9.2, 7.1, 5.4, 5.4, 5.4, 7.1, 9.2],
];
export const DIFF_ALL = 0.7; // 모든 맵에 한 번 더 곱한다
// 세기 d를 체력·공격으로 나누기: 예전 단계 곡선 비율 그대로 (체력 ×1.4 : 공격 ×1.22 = 세기 ×1.307 한 단계)
const STEP_D = Math.sqrt(1.4 * 1.22);
// 그 맵의 바탕 단계 (띠·던전 가산 빼고)
const zoneBase = (zid) => stageOf(String(zid ?? "").replace(/^d_/, ""), "ground");
// 단계 곡선이 이미 곱한 몫을 격자 값으로 바꿔 끼우는 배율
export const zoneDiff = (zid) => {
  const c = CELL(zid), d = c && DIFF_GRID[c[1] + 3]?.[c[0] + 3];
  if (!(d > 0)) return { hp: DIFF_ALL, atk: DIFF_ALL };
  const s = Math.log(d * DIFF_ALL) / Math.log(STEP_D), b = zoneBase(zid);
  return { hp: Math.pow(GROW.hp, s) / up("hp", b), atk: Math.pow(GROW.atk, s) / up("atk", b) };
};
// 잡몹(정예 아닌 일반)만 한 번 더: 체력·공격 배율, FOE_TUNE 공격 배율이 1을 넘으면 제곱근으로 눌러 튀는 종을 줄인다
export const MOB_EASE = { hp: 0.8, atk: 0.7, tuneAtkPow: 0.5 };
export const hpOf = (s) => 64 * up("hp", s) * EASE.hp; // 보통 몬스터 실체력 (방어까지 친 값): T1 장검 6타쯤
export const atkOf = (s) => 9.5 * up("atk", s) * EASE.atk; // 보통 몬스터 공격력
export const valueOf = (s) => 8 * up("value", s); // 보통 몬스터 하나가 떨어뜨리는 전리품 값(평균)
export const xpOf = (s) => 5 * up("xp", s);
export const fameOf = (s) => 4.2 * up("fame", s);
export const goldMul = (s) => up("value", s);
// 정예 종 (특성 하나가 꼭 붙는다): 보통 몬스터의 몇 배인가
export const ELITE = { hp: 7.5, atk: 1.6, value: 10, weight: 8 };
// 엔진이 정예 특성에 곱하는 값 (main.js Cs): 체력 2.6(둘이면 4) · 공격 1.35
export const TRAIT = { hp: 2.6, hp2: 4, atk: 1.35 };
// 우두머리: 보통 몬스터 실체력의 몇 배 · 공격 몇 배 · 골드(보통 전리품 값의 몇 배)
// 몬스터 개체값 (12/10): 크기 = 정규분포(평균 1, 표준편차 sd)를 [lo, hi]로 자름. 크기^지수로 체력·공격·속도
export const SIZE_IV = { sd: 0.25, lo: 0.55, hi: 1.9, hp: 2, atk: 1.4, speed: -0.3 };
// 큰 몬스터 보상: 경험치·명성 = 크기^xp · 전리품 확률·주머니 값 = 크기^loot (1.58배 → 경험치 약 2.1배 · 전리품 약 2.1배)
export const SIZE_REWARD = { xp: 1.6, loot: 1.6 };
export const sizeXp = (sz) => Math.pow(sz ?? 1, SIZE_REWARD.xp);
export const sizeLoot = (sz) => Math.pow(sz ?? 1, SIZE_REWARD.loot);
export function rollSize(add = 0) {
  const u = 1 - Math.random(), v = Math.random(), z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return Math.min(SIZE_IV.hi, Math.max(SIZE_IV.lo, 1 + add + z * SIZE_IV.sd));
}
// 몬스터 색감 개체값 (12/10): 채널마다 정규분포 배율 → 가장 밝은 채널을 1로 맞춘 뒤 밝기 배율. 곱하기 tint라 원래 색 위에서 살짝 틀어진다
export const TINT_IV = { sd: 0.07, lo: 0.78, bright: [0.9, 1] };
export function rollTint() {
  const g = () => { const u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const c = [0, 1, 2].map(() => Math.max(TINT_IV.lo, 1 + g() * TINT_IV.sd)), m = Math.max(...c);
  const b = TINT_IV.bright[0] + Math.random() * (TINT_IV.bright[1] - TINT_IV.bright[0]);
  const ch = (x) => Math.round(Math.min(1, (x / m) * b) * 255);
  return (ch(c[0]) << 16) | (ch(c[1]) << 8) | ch(c[2]);
}
// 맵 안 깊이 (12/11): 거점 쪽 끝 0 → 반대쪽 끝 1. 체력·공격 배율 [0에서, 1에서] · 크기 개체값 더하기 · 정예는 eliteFrom 깊이부터만
//   0.5에서 배율이 거의 1이라 구역 전체 평균 난이도는 그대로
export const DEPTH_GRAD = { hp: [0.6, 1.4], atk: [0.72, 1.28], size: [-0.18, 0.18], eliteFrom: 0.4 };
export const depthMul = (k, f) => { const [a, b] = DEPTH_GRAD[k]; return a + (b - a) * Math.max(0, Math.min(1, f)); };
// 시체 (12/11, death.js): 남는 초 · 동시에 남는 수 · 옅어지는 초 · 튕겨 나가는 가로 · 위로 · 도는 빠르기(도/초) · 중력 · 최대 낙하
//   튀는 비율 · 튀는 최소 속도 · 벽 튕김 · 바닥 마찰 · 비탈 가속 · 걸어 미는 힘 · 공격으로 치는 힘
export const CORPSE = { life: 22, max: 10, fadeT: 0.8, kick: [70, 150], pop: [140, 230], spin: [260, 540], g: 900, maxFall: 620, bounce: 0.38, bounceMin: 110, wall: 0.45, fric: 2.6, slope: 520, pushK: 0.9, hitKick: 170 };
// 5단계 융합 동작 수치 (fusion/run.js) — 피해는 무기 한 타 위력 배수. 바탕 무기보다 "조금" 센 정도 (벨붕 금지)
//   ember: 화구 참도 좌클릭 — 베인 자리 불씨가 delay초 뒤 터짐 (dmg + per×겹, 겹 최대 max, 반지름 r + rPer×겹, 둘레 적은 side배)
//   fireball: 우클릭 — 누르는 동안 불덩이를 키워(maxT초) 쳐서 날림 (dmg ~ dmgMax, 폭발 r ~ rMax, 날아가며 grow배까지 커짐)
//   arc: 뇌전 꿰창 좌클릭 — 꿰뚫은 찌르기가 번개로 꺾여 다음 적에게 (jumps명 · range px · 한 번 튈 때마다 decay배)
//   storm: 우클릭 — 내리꽂은 뒤 적 사이를 번개로 튀며 찌름 (hops명 · range px · dmg · gap초 · 끝에 지나온 길이 final배로 다시 터짐)
//   frost: 서리 성벽 망치 좌클릭 둔화 · wall: 우클릭 — 앞으로 n개 얼음 기둥(간격 gap · life초) · 솟을 때 rise · 부술 때 파편 shard
export const FUSE_FX = {
  ember: { delay: 0.5, dmg: 0.2, per: 0.09, max: 3, r: 14, rPer: 5, side: 0.5 },
  fireball: { maxT: 1.0, dmg: 1.2, dmgMax: 2.6, r: 26, rMax: 52, speed: 250, grow: 1.5 },
  arc: { jumps: 2, range: 90, decay: 0.5 },
  storm: { hops: 6, range: 130, dmg: 0.75, gap: 0.075, final: 0.45 },
  frost: { power: 0.3, dur: 1.5 },
  wall: { n: 4, gap: 26, life: 4, rise: 0.6, shard: 0.45 },
  // 혼 성질 34종 (fusion/souls.js) — 좌클릭 성질의 덤 피해는 작게(0.15~0.4), 특수 big은 그 무기 특수 한 번에 적마다 한 번
  // 무기+마법 조합책 (fusion/wm/W*.js) — 피해는 무기 한 타(위력 1)를 1로 본 배수. 쌍마다 이 단계 중에서 고른다
  //   좌클릭에 덧나오는 마법: tick 0.08 · lt 0.2 · md 0.35 · hv 0.6 / 키우거나 모은 것을 터뜨림: pop 0.9 (단계마다 + popPer)
  //   우클릭 큰 마법: sp 1.0 · big 1.5 · huge 2.2 / 지속(장판 · 구름 한 번에): dot 0.12 · 자기 회복(최대 체력 비율): heal 0.01
  wm: { tick: 0.08, lt: 0.2, md: 0.35, hv: 0.6, pop: 0.6, popPer: 0.3, sp: 1.0, big: 1.5, huge: 2.2, dot: 0.12, heal: 0.01, life: 4, cap: 6, elPer: 1.0 },
  // 스킬+스킬 조합책 (fusion/ss*.js) — 피해는 스킬 기준값(K.B)의 배수. 한 번 쓰는 데 적마다 합이 대략 3~5가 되게 이 단계에서 고른다
  //   tick 0.25(여러 번 닿는 것) · lt 0.5 · md 0.9 · hv 1.5 · big 2.4 · huge 3.6 / 처형 문턱(체력 비율) exec 0.25(넓게 execHi 0.35) · 공포 fear 1 · 묶임 hold 2
  ss: { tick: 0.25, lt: 0.5, md: 0.9, hv: 1.5, big: 2.4, huge: 3.6, exec: 0.25, execHi: 0.35, fear: 1, hold: 2 },
  // 방어구+방어구 조합책 (fusion/aa*.js) — 피해는 방어구 도구 기준값의 배수 · heal = 최대 체력 비율 · mp = 최대 마나 비율 · red = 얼음 껍질 피해 감소
  //   dashE = 대시 끝 순간(초) · landVy = 이 낙하 속도 넘게 떨어져 내려서면 "높은 데서 착지" · cd = 순간마다 다시 나올 때까지 초
  aa: { tick: 0.12, lt: 0.3, md: 0.6, hv: 1.0, dot: 0.12, heal: 0.03, mp: 0.06, red: 0.35, dashE: 0.18, landVy: 420, cd: { hurt: 1, guard: 0.6, shot: 0.8, dashS: 0.5, dashE: 0.5, kill: 0.4, cast: 0.8, land: 0.6, jump: 0.4 } },
  soul: { big: 1.1, ember: 0.2, ring: 0.3, line: 0.25, meteor: 0.7, nova: 0.35, pierce: 0.35, bolt: 0.8, chain: 0.45, spark: 0.15, bump: 0.25, air: 0.2,
    spike: 0.3, quake: 0.35, burst: 0.5, pillar: 0.85, echo: 0.3, heal: 0.01, drain: 0.008, curse: 0.06 },
};
// 몬스터 템포 (12/11): act = 생각 · 예고 · 빈틈 · 동작 그림 빠르기 배율 · cd = 기술 재사용 대기 배율 · move = 이동 속도 배율 (보스 포함 모든 몬스터)
export const FOE_TEMPO = { act: 1.25, cd: 0.75, move: 1.12 };
// 몬스터 투사체 (12/11, foeproj.js): 맞는 판정 반지름 배율 (그림이 커진 만큼)
export const FOE_PROJ = { radius: 1.3 };
// 정예 모습 (12/11 2판): 몸은 늘 이 크기(보통 몬스터의 몇 배) · 능력치와 보상은 정예 배율만(크기 1로 셈) · 색은 보통 몬스터처럼(개체 색감 그대로)
export const ELITE_LOOK = { scale: 1.35 };
export const BOSS = { hp: 40, atk: 1.5, gold: 60 };
// ④ 구역 보스 흐름 (bossroom.js): 들어감 초(처음/다음) · 단계 전환 · 마지막 타 느려짐(초·배속) · 죽음 뒤 상자까지 · 무릎(피해 몫마다 · 초) · 기본 체력(보통 몬스터의 몇 배) · 공격 · 상자 등급
export const BOSS_FLOW = { introFirst: 2.2, intro: 0.6, trans: 1.2, slowT: 0.5, slow: 0.3, dieT: 3.2, kneelEvery: 0.12, kneelT: 2.5, hp: 14, atk: 2.6, chestTier: 2, magic: 0.35, stones: 1, legend: 0, perchH: 40, perchT: 4, perchWarn: 0.9, perchDmg: 0.2 }; // perch*: 높은 곳(바닥 위 perchH px)에서 맞지 않고 perchT초 버티면 천장 돌(예고 perchWarn초 · 최대 체력의 perchDmg) // 보상: 철 상자 · 마법 35% · 융합석 1 · 전설 레시피 자리(0 = 아직 없음). 보스 재료는 11/25 재료 제거로 없음
export const LAIR = { hp: 17 }; // 던전 주인
export const HUNTED = { hp: 12.5 }; // 현상수배
export const defAdd = (s) => Math.round((s - 1) * 3);

// ── 몬스터 자리 (구역·띠·같은 띠 안 크기) ────────────
const MON = {}; // id → { zid, band, m }
for (const [zid, Z] of Object.entries(BESTIARY)) for (const [band, list] of Object.entries(Z.bands)) for (const m of list) MON[m.id] = { zid, band, m };
export const monOf = (id) => MON[id] ?? null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wOf = (m) => (m.w ?? 1) * ((m.pack[0] + m.pack[1]) / 2);
const mean = (list, f, w) => { let t = 0, s = 0; for (const m of list) (t += f(m) * w(m)), (s += w(m)); return t / Math.max(1e-6, s); };
const normals = (zid, band) => BESTIARY[zid].bands[band].filter((m) => !m.e);
const elites = (zid) => Object.values(BESTIARY[zid].bands).flat().filter((m) => m.e);

// ── 체력 · 공격 (엔진 정의 se가 있어야 한다) ──────────
//   체력은 그 띠 평균에 견준 크기(0.4~2.2배), 공격은 0.75~1.45배. 큰 놈은 크고 작은 놈은 작은 개성은 남는다
const CACHE = new Map();
function ratio(id, se) {
  if (CACHE.has(id)) return CACHE.get(id);
  const M = MON[id], peers = M.m.e ? elites(M.zid) : normals(M.zid, M.band), w = M.m.e ? () => 1 : wOf;
  const raw = (f) => (m) => se[m.id]?.[f] ?? 10;
  // 지수·자르기 뒤에도 무리 평균이 1이 되도록 한 번 더 나눈다
  const fit = (f, p, lo, hi) => { const a = mean(peers, raw(f), w), g = (m) => clamp(Math.pow(raw(f)(m) / a, p), lo, hi); return g(M.m) / mean(peers, g, w); };
  const r = { hp: fit("hp", 0.85, 0.4, M.m.e ? 1.4 : 2.2), atk: fit("atk", 0.7, 0.75, M.m.e ? 1.25 : 1.45) };
  CACHE.set(id, r);
  return r;
}
// 결투 손질 (품질 계획 ③ 4-7 — tools/duel.mjs 200판으로 맞춘 종별 배율). 체력 · 공격만, 마지막에 곱한다
export const FOE_TUNE = {
  // 그래스메어 (3-2): 조준을 맞춘 봇 기준 일반 7~16초가 되도록. 지금 밸런스(T1 장검 6타)보다 체력이 2~3배 — 고블린(합격 기준)은 그대로
  gm_slime: { hp: 5.2, atk: 2.9 },
  gm_slime_mini: { hp: 1.6, atk: 2.4 },
  gm_wolf: { hp: 3.6, atk: 2.4 },
  gm_boar: { hp: 2.3, atk: 1.2 },
  gm_wasp: { hp: 1.8, atk: 2.4 },
  gm_mandrake: { hp: 2.0, atk: 3.2 },
  gm_ogre: { hp: 1.35 },
  gm_centaur: { hp: 1.3 },
  gm_queen: { hp: 0.7 },
  // af_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  af_ashling: { hp: 1.0, atk: 1.0 },
  af_hound: { hp: 1.0, atk: 0.61 },
  af_brazier: { hp: 1.0, atk: 0.53 },
  af_jailer: { hp: 1.88, atk: 0.33 },
  af_crow: { hp: 0.55, atk: 0.72 },
  af_cinder: { hp: 3.0, atk: 0.33 },
  af_wraith: { hp: 0.67, atk: 0.4 },
  af_drake: { hp: 1.0, atk: 1.0 },
  af_censer: { hp: 0.63, atk: 0.5 },
  af_bat: { hp: 0.59, atk: 0.51 },
  af_phoenix: { hp: 1.62, atk: 0.33 },
  af_shackle: { hp: 1.0, atk: 3.0 },
  // ah_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  ah_footman: { hp: 1.0, atk: 0.67 },
  ah_ooze: { hp: 1.0, atk: 1.0 },
  ah_bulwark: { hp: 2.17, atk: 0.33 },
  ah_xbow: { hp: 1.0, atk: 0.33 },
  ah_dfly: { hp: 1.0, atk: 0.47 },
  ah_banner: { hp: 1.0, atk: 0.33 },
  ah_lancer: { hp: 2.5, atk: 0.33 },
  ah_clock: { hp: 1.0, atk: 0.65 },
  ah_helm: { hp: 1.0, atk: 0.33 },
  ah_herald: { hp: 1.0, atk: 0.45 },
  ah_hound: { hp: 1.0, atk: 3.0 },
  ah_griffon: { hp: 0.37, atk: 1.93 },
  // gs_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  gs_sheep: { hp: 1.0, atk: 3.0 },
  gs_rabbit: { hp: 1.0, atk: 2.57 },
  gs_sprout: { hp: 1.0, atk: 0.71 },
  gs_ram: { hp: 1.0, atk: 1.0 },
  gs_sparrow: { hp: 0.33, atk: 3.0 },
  gs_jelly: { hp: 0.33, atk: 1.0 },
  gs_knight: { hp: 1.0, atk: 1.0 },
  gs_ladybug: { hp: 1.0, atk: 1.0 },
  gs_hawk: { hp: 0.33, atk: 2.24 },
  gs_raincloud: { hp: 0.33, atk: 1.04 },
  gs_pinwheel: { hp: 0.37, atk: 0.87 },
  gs_whale: { hp: 1.0, atk: 1.0 },
  // iv_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  iv_rat: { hp: 2.02, atk: 3.0 },
  iv_kobold: { hp: 1.0, atk: 1.0 },
  iv_moth: { hp: 0.33, atk: 3.0 },
  iv_foreman: { hp: 1.71, atk: 1.26 },
  iv_pillbug: { hp: 1.0, atk: 0.69 },
  iv_rustbug: { hp: 2.71, atk: 3.0 },
  iv_oregolem: { hp: 1.0, atk: 1.0 },
  iv_drill: { hp: 1.0, atk: 1.0 },
  iv_gasshroom: { hp: 1.0, atk: 2.1 },
  iv_ghost: { hp: 0.54, atk: 1.12 },
  iv_scorpion: { hp: 1.0, atk: 2.04 },
  iv_worm: { hp: 1.0, atk: 1.0 },
  // lc_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  lc_chameleon: { hp: 1.0, atk: 1.0 },
  lc_hedgehog: { hp: 1.0, atk: 1.0 },
  lc_spider: { hp: 1.0, atk: 1.14 },
  lc_magpie: { hp: 0.33, atk: 3.0 },
  lc_butterfly: { hp: 0.39, atk: 0.67 },
  lc_chick: { hp: 1.0, atk: 3.0 },
  lc_mother: { hp: 1.0, atk: 1.0 },
  lc_amber: { hp: 0.35, atk: 1.04 },
  lc_archer: { hp: 0.51, atk: 0.5 },
  lc_woodpecker: { hp: 1.0, atk: 2.29 },
  lc_guardian: { hp: 1.0, atk: 1.0 },
  // ms_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  ms_monk: { hp: 1.0, atk: 1.0 },
  ms_yak: { hp: 1.0, atk: 0.67 },
  ms_beetle: { hp: 1.0, atk: 0.64 },
  ms_abbot: { hp: 1.77, atk: 0.33 },
  ms_crane: { hp: 0.55, atk: 0.95 },
  ms_flag: { hp: 1.0, atk: 1.0 },
  ms_mossling: { hp: 1.0, atk: 3.0 },
  ms_bellguard: { hp: 1.98, atk: 0.33 },
  ms_kite: { hp: 0.59, atk: 0.54 },
  ms_scroll: { hp: 0.62, atk: 0.5 },
  ms_sage: { hp: 1.62, atk: 0.79 },
  ms_eagle: { hp: 0.33, atk: 3.0 },
  // rh_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  rh_hand: { hp: 0.55, atk: 0.8 },
  rh_gnome: { hp: 1.0, atk: 2.43 },
  rh_grub: { hp: 1.68, atk: 3.0 },
  rh_bear: { hp: 1.0, atk: 1.0 },
  rh_shroom: { hp: 1.0, atk: 1.75 },
  rh_balloon: { hp: 3.0, atk: 0.8 },
  rh_deer: { hp: 0.68, atk: 0.51 },
  rh_king: { hp: 1.0, atk: 1.0 },
  rh_clod: { hp: 1.0, atk: 2.99 },
  rh_wraith: { hp: 0.51, atk: 0.71 },
  rh_snail: { hp: 1.0, atk: 1.67 },
  rh_heart: { hp: 1.0, atk: 1.0 },
  // sb_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  sb_lizard: { hp: 1.0, atk: 2.14 },
  sb_statue: { hp: 1.0, atk: 1.0 },
  sb_mason: { hp: 1.0, atk: 1.0 },
  sb_warden: { hp: 1.0, atk: 1.0 },
  sb_monkey: { hp: 1.0, atk: 1.0 },
  sb_jar: { hp: 1.0, atk: 1.0 },
  sb_swallow: { hp: 0.51, atk: 1.42 },
  sb_griffin: { hp: 1.0, atk: 1.84 },
  sb_rune: { hp: 1.0, atk: 0.5 },
  sb_gargoyle: { hp: 0.6, atk: 1.57 },
  sb_ghost: { hp: 1.0, atk: 1.0 },
  sb_wyvern: { hp: 1.0, atk: 1.0 },
  // bd_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  bd_hunter: { hp: 1.0, atk: 1.0 },
  bd_molerat: { hp: 1.0, atk: 1.0 },
  bd_mammoth: { hp: 1.92, atk: 0.35 },
  bd_marrow: { hp: 1.0, atk: 1.0 },
  bd_spine: { hp: 1.7, atk: 0.59 },
  bd_seer: { hp: 1.73, atk: 1.0 },
  bd_colossus: { hp: 2.02, atk: 0.33 },
  bd_maggot: { hp: 1.79, atk: 1.13 },
  bd_ghoul: { hp: 1.0, atk: 1.0 },
  bd_bloatfly: { hp: 0.59, atk: 3.0 },
  bd_keeper: { hp: 2.09, atk: 0.33 },
  bd_stork: { hp: 0.5, atk: 3.0 },
  // bf_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  bf_heron: { hp: 1.0, atk: 0.62 },
  bf_effigy: { hp: 1.0, atk: 1.0 },
  bf_mummy: { hp: 0.54, atk: 1.05 },
  bf_hippo: { hp: 1.83, atk: 0.35 },
  bf_mosquito: { hp: 0.53, atk: 0.51 },
  bf_swan: { hp: 0.67, atk: 1.17 },
  bf_hydra: { hp: 1.96, atk: 0.33 },
  // dm_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  dm_fox: { hp: 1.0, atk: 1.0 },
  dm_beetle: { hp: 1.0, atk: 1.0 },
  dm_viper: { hp: 1.0, atk: 0.41 },
  dm_croc: { hp: 1.77, atk: 0.33 },
  dm_raider: { hp: 1.0, atk: 0.66 },
  dm_locust: { hp: 0.66, atk: 1.16 },
  dm_glass: { hp: 0.64, atk: 0.5 },
  dm_sphinx: { hp: 1.98, atk: 0.33 },
  dm_mirage: { hp: 0.61, atk: 0.68 },
  dm_fish: { hp: 0.57, atk: 0.46 },
  dm_disc: { hp: 0.66, atk: 0.58 },
  dm_djinn: { hp: 1.57, atk: 0.69 },
  // gl_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  gl_hyena: { hp: 1.0, atk: 1.0 },
  gl_ant: { hp: 1.65, atk: 0.73 },
  gl_camel: { hp: 0.51, atk: 1.16 },
  gl_rhino: { hp: 1.54, atk: 0.64 },
  gl_orb: { hp: 0.53, atk: 0.5 },
  gl_vulture: { hp: 0.4, atk: 2.46 },
  gl_thunder: { hp: 1.0, atk: 1.0 },
  gl_crab: { hp: 1.0, atk: 1.0 },
  gl_skel: { hp: 0.61, atk: 1.01 },
  gl_solifuge: { hp: 1.0, atk: 1.0 },
  gl_antlion: { hp: 1.55, atk: 0.33 },
  gl_lens: { hp: 0.54, atk: 0.85 },
  // sc_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  sc_puff: { hp: 1.0, atk: 0.61 },
  sc_slug: { hp: 1.0, atk: 0.43 },
  sc_capling: { hp: 1.0, atk: 0.48 },
  sc_matriarch: { hp: 2.26, atk: 0.33 },
  sc_beetle: { hp: 1.0, atk: 0.38 },
  sc_spore: { hp: 1.0, atk: 0.33 },
  sc_frog: { hp: 1.0, atk: 1.0 },
  sc_ray: { hp: 1.0, atk: 0.35 },
  sc_jelly: { hp: 1.0, atk: 0.33 },
  sc_wisp: { hp: 1.0, atk: 0.33 },
  sc_queen: { hp: 2.45, atk: 0.33 },
  sc_witch: { hp: 0.59, atk: 0.5 },
  // mr_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  mr_sloth: { hp: 1.0, atk: 0.33 },
  mr_cricket: { hp: 1.0, atk: 1.0 },
  mr_glowworm: { hp: 1.0, atk: 1.0 },
  mr_nymph: { hp: 1.0, atk: 0.56 },
  mr_otter: { hp: 1.0, atk: 1.0 },
  mr_waterbug: { hp: 1.0, atk: 1.0 },
  mr_anaconda: { hp: 1.96, atk: 0.36 },
  mr_cavefish: { hp: 1.0, atk: 1.0 },
  mr_placoderm: { hp: 0.59, atk: 0.55 },
  mr_diver: { hp: 1.0, atk: 1.0 },
  mr_octopus: { hp: 1.93, atk: 0.33 },
  // md_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  md_gecko: { hp: 1.0, atk: 1.0 },
  md_shield: { hp: 1.0, atk: 0.33 },
  md_horseshoe: { hp: 1.0, atk: 1.0 },
  md_elk: { hp: 1.0, atk: 0.46 },
  md_squid: { hp: 1.0, atk: 0.46 },
  md_lensmage: { hp: 1.0, atk: 0.61 },
  md_lion: { hp: 2.46, atk: 0.34 },
  md_cobra: { hp: 1.0, atk: 0.58 },
  md_monk: { hp: 1.0, atk: 0.35 },
  md_turtle: { hp: 2.56, atk: 0.33 },
  md_witch: { hp: 0.65, atk: 0.5 },
  md_prism: { hp: 0.58, atk: 2.71 },
  // wc_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  wc_jumper: { hp: 1.0, atk: 0.65 },
  wc_husk: { hp: 1.0, atk: 1.97 },
  wc_pupa: { hp: 0.52, atk: 3.0 },
  wc_harvester: { hp: 1.0, atk: 1.0 },
  wc_harvestman: { hp: 1.0, atk: 1.0 },
  wc_eggsac: { hp: 0.55, atk: 0.5 },
  wc_bound: { hp: 1.0, atk: 3.0 },
  wc_silverfish: { hp: 1.0, atk: 1.71 },
  wc_trapdoor: { hp: 0.64, atk: 1.49 },
  wc_priestess: { hp: 1.0, atk: 1.0 },
  wc_tarantula: { hp: 1.62, atk: 0.8 },
  wc_drider: { hp: 0.33, atk: 3.0 },
  // sw_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  sw_puppet: { hp: 1.0, atk: 3.0 },
  sw_tendril: { hp: 1.0, atk: 2.25 },
  sw_executioner: { hp: 1.0, atk: 1.0 },
  sw_double: { hp: 1.0, atk: 2.17 },
  sw_devil: { hp: 0.57, atk: 1.15 },
  sw_hand: { hp: 1.0, atk: 1.0 },
  sw_urchin: { hp: 0.59, atk: 1.22 },
  sw_acolyte: { hp: 1.0, atk: 0.57 },
  sw_brittle: { hp: 1.0, atk: 3.0 },
  sw_reaper: { hp: 0.44, atk: 2.76 },
  // mh_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  mh_scarecrow: { hp: 1.0, atk: 0.57 },
  mh_stoat: { hp: 1.61, atk: 0.73 },
  mh_trapper: { hp: 1.0, atk: 0.37 },
  mh_dullahan: { hp: 2.36, atk: 0.33 },
  mh_stump: { hp: 1.0, atk: 0.43 },
  mh_dryad: { hp: 1.0, atk: 1.0 },
  mh_stick: { hp: 1.0, atk: 0.59 },
  mh_wendigo: { hp: 2.09, atk: 1.13 },
  mh_leaves: { hp: 1.0, atk: 1.0 },
  mh_woodcutter: { hp: 1.0, atk: 0.34 },
  mh_raccoon: { hp: 1.0, atk: 0.5 },
  mh_cyclops: { hp: 2.57, atk: 0.33 },
  // sg_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  sg_tick: { hp: 1.0, atk: 3.0 },
  sg_ptero: { hp: 0.33, atk: 3.0 },
  sg_colossus: { hp: 1.0, atk: 0.9 },
  sg_shark: { hp: 1.0, atk: 1.64 },
  sg_pangolin: { hp: 0.66, atk: 3.0 },
  sg_soldier: { hp: 1.0, atk: 2.2 },
  sg_general: { hp: 1.0, atk: 1.0 },
  sg_fossil: { hp: 1.0, atk: 1.83 },
  sg_ammonite: { hp: 0.33, atk: 3.0 },
  sg_maw: { hp: 1.0, atk: 1.86 },
  sg_trex: { hp: 1.0, atk: 2.4 },
  // bk_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  bk_willow: { hp: 1.0, atk: 1.0 },
  bk_ratking: { hp: 1.0, atk: 3.0 },
  bk_cat: { hp: 1.0, atk: 3.0 },
  bk_werewolf: { hp: 1.0, atk: 1.0 },
  bk_harpy: { hp: 0.33, atk: 3.0 },
  bk_bigbat: { hp: 0.42, atk: 1.54 },
  bk_drowned: { hp: 0.48, atk: 3.0 },
  bk_badger: { hp: 1.0, atk: 3.0 },
  bk_fishfolk: { hp: 1.0, atk: 1.0 },
  bk_catfish: { hp: 1.0, atk: 0.5 },
  bk_skulllamp: { hp: 0.54, atk: 0.5 },
  bk_fogsnake: { hp: 1.0, atk: 2.89 },
  // mb_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  mb_turtle: { hp: 0.49, atk: 2.22 },
  mb_thorn: { hp: 1.0, atk: 1.8 },
  mb_beetle: { hp: 0.58, atk: 1.81 },
  mb_troll: { hp: 1.0, atk: 1.0 },
  mb_owl: { hp: 0.33, atk: 1.47 },
  mb_squirrel: { hp: 0.5, atk: 1.09 },
  mb_moth: { hp: 0.33, atk: 1.91 },
  mb_mantis: { hp: 1.0, atk: 1.0 },
  mb_toad: { hp: 0.61, atk: 2.84 },
  mb_firefly: { hp: 0.33, atk: 3.0 },
  mb_crayfish: { hp: 0.41, atk: 1.59 },
  mb_toadking: { hp: 1.0, atk: 1.0 },
  // ds_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  ds_drop: { hp: 0.33, atk: 1.31 },
  ds_giant: { hp: 1.0, atk: 0.82 },
  ds_newt: { hp: 0.68, atk: 3.0 },
  ds_leech: { hp: 1.0, atk: 2.2 },
  ds_moss: { hp: 0.67, atk: 1.55 },
  ds_eel: { hp: 1.0, atk: 1.0 },
  ds_beetle: { hp: 0.59, atk: 1.94 },
  ds_echo: { hp: 0.43, atk: 3.0 },
  ds_centipede: { hp: 1.0, atk: 1.59 },
  ds_basilisk: { hp: 1.0, atk: 1.41 },
  // gb_ (③ 역할 틀, 1:1 결투 기준 — 단계 1로 맞춘 mash 일반 ~11초·55% / 정예 ~30초·120%)
  gb_snail: { hp: 1.0, atk: 1.99 },
  gb_gardener: { hp: 1.0, atk: 3.0 },
  gb_pot: { hp: 1.0, atk: 0.5 },
  gb_golem: { hp: 1.0, atk: 1.73 },
  gb_moth: { hp: 0.33, atk: 3.0 },
  gb_bee: { hp: 0.33, atk: 2.71 },
  gb_vine: { hp: 1.0, atk: 1.0 },
  gb_flytrap: { hp: 1.0, atk: 1.0 },
  gb_prism: { hp: 0.56, atk: 1.09 },
  gb_hummer: { hp: 0.33, atk: 2.75 },
  gb_shard: { hp: 0.33, atk: 2.21 },
};
const tune = (id, o, mob, zid) => {
  const t = FOE_TUNE[id], ta = t?.atk ?? 1, zd = zoneDiff(zid);
  (o.hp *= zd.hp), (o.atk *= zd.atk);
  t && ((o.hp *= t.hp ?? 1), (o.atk *= mob && ta > 1 ? Math.pow(ta, MOB_EASE.tuneAtkPow) : ta));
  mob && ((o.hp *= MOB_EASE.hp), (o.atk *= MOB_EASE.atk));
  return o;
};
// 몬스터 하나의 세기. zid = 서 있는 구역(없으면 사는 구역) — 던전·빌려 쓰는 구역이면 그 구역 단계로
//   돌려주는 hp·atk는 엔진이 특성 배율(TRAIT)을 곱하기 전 값
export function foe(id, se, zid) {
  const M = MON[id], d = se[id];
  if (!d) return null;
  const home = M && (!zid || zid === M.zid), s = M ? (home ? stageOf(M.zid, M.band) : stageOf(zid, M.band)) : stageOf(zid);
  const def = Math.round(d.def ?? 0) + defAdd(s), soft = 1 + def / 100;
  if (!M) return tune(id, { s, def, hp: (d.hp * 2.9 * 1.13 * up("hp", s) * EASE.hp) / soft, atk: d.atk * 1.8 * 1.08 * up("atk", s) * EASE.atk }, true, zid); // 명단 밖(꼬마 슬라임 · 사람)
  const r = ratio(id, se), e = M.m.e;
  return tune(id, { s, def, hp: (hpOf(s) * r.hp * (e ? ELITE.hp / TRAIT.hp : 1)) / soft, atk: atkOf(s) * r.atk * (e ? ELITE.atk / TRAIT.atk : 1) }, !e, zid ?? M.zid);
}
// 큰 상대(주인·현상수배)의 체력: 보통 몬스터의 k배
export const bigHp = (id, se, zid, k) => { const f = foe(id, se, zid); return Math.round((hpOf(f.s) * k * zoneDiff(zid ?? MON[id]?.zid).hp) / (1 + f.def / 100)); };

// ── 보상 ─────────────────────────────────────────────
// 처치 한 번의 무게 (경험치·명성): 보통 = 크기만큼 · 특성 하나 2.6 · 둘 3.6 · 정예 종 8(둘이면 11)
export function weight(id, traits = 0) {
  const M = MON[id];
  if (M?.m.e) return traits > 1 ? 11 : ELITE.weight;
  return (M ? size(M) : 0.5) * (traits > 1 ? 3.6 : traits ? 2.6 : 1);
}
// 띠 평균이 1인 크기 (체력 반 · 위협 반)
const T_W = { 1: 0.6, 2: 1, 3: 1.6, 4: 2 };
function size(M) {
  const peers = normals(M.zid, M.band), hp = mean(peers, (m) => m.hp, wOf), tw = mean(peers, (m) => T_W[m.t ?? 2], wOf);
  return 0.5 * (M.m.hp / hp) + 0.5 * (T_W[M.m.t ?? 2] / tw);
}
// 처치 한 번에 나오는 전리품 값의 평균
export function killValue(id) {
  const M = MON[id];
  if (!M) return 0;
  const s = stageOf(M.zid, M.band);
  return valueOf(s) * (M.m.e ? ELITE.value : size(M));
}
// 상자: 내용물 값 (보통 전리품 값의 몇 배 — 반은 전리품, 반은 골드 주머니). 나무 · 철 · 황금 · 전설
export const CHEST_V = [5, 10, 22, 55];
// 구역 하나에 놓일 수 있는 상자 수 (전설 · 황금 · 철) — 넘으면 나무로, 나무도 넘으면 이번 탐험에는 빈다
export const CHEST_CAP = (tier) => ({ 3: 4 + (tier >= 3 ? 1 : 0) + (tier >= 5 ? 1 : 0), 2: 12 + tier, 1: 18, 0: 20 });
// 골드 주머니: 보통 3% · 정예 15%
export const POUCH = { p: 0.03, v: 4, pe: 0.15, ve: 15 };
// 길드: 등급(F~S)마다 의뢰가 나오는 가장 높은 구역 단계
export const RANK_TIER = [2, 3, 4, 5, 6, 6, 6];
// 던전 등급 (D=2 … S=6): 구역 단계에서 [최소, 최대]
export const DG_RANK = (tier) => [[2, 2], [2, 2], [2, 3], [3, 3], [4, 4], [4, 5], [5, 6]][Math.min(6, tier)];

// ── 주인공 무기 휘두름 (퀄리티 계획 ① 2-4) ──
// 계열별 앞당김 · 판정 · 뒤 비율(ms). 콤보 한 타의 전체 길이(간격)와 위력은 무기 정의 그대로 두고 그 안을 이 비율로 나눈다
//   → 초당 피해량은 바뀌지 않는다 (합격선 ±5%). 마지막 타는 앞 ×1.35 · 뒤 ×1.4
export const SWING = { one: [90, 70, 140], quick: [50, 50, 80], two: [190, 80, 240], thrust: [110, 60, 160], bow: [160, 0, 150], staff: [120, 60, 180], axe: [210, 70, 260], reap: [180, 90, 230], whip: [150, 60, 170], kusari: [80, 60, 120], snake: [100, 70, 150], halb: [150, 70, 200], meteor: [200, 90, 240] };
export const SWING_LAST = { wind: 1.35, rec: 1.4 };
// 휘두름이 시작될 때 앞으로 내딛는 거리(px, 음수 = 뒤로). STEP_HIT은 무기마다 타별로 덮어씀 (활: 반걸음 물러나 쏘기 · 석궁: 반동)
export const STEP = { one: 6, quick: 5, two: 9, thrust: 10, bow: 0, staff: 3, axe: 8, reap: 6, whip: 3, kusari: 5, snake: 5, halb: 9, meteor: 4 };
// 아이템 고유 무기 판정 (12/13, heroatk2.js 계열과 짝): 콤보 타마다 원형 판정의 자리 · 크기만 덮어쓴다 (간격 · 위력은 그대로)
//   back < 0 = 몸 앞 그만큼은 비움 (채찍 · 분동은 끝으로 친다)
export const ART_HIT = {
  W06: [{ range: 44, height: 44, offsetY: -2 }, { range: 40, height: 48, offsetY: -6, knockback: 90 }, { range: 50, height: 40, offsetY: 2, shake: 3, knockback: 240, stagger: 0.6 }],
  W08: [{ range: 60, height: 48, back: 0, offsetY: -4, knockback: 40, stagger: 0.45 }, { range: 56, height: 30, back: 52, offsetY: 8, knockback: 200 }],
  W09: [
    { range: 78, back: -16, height: 20, offsetY: -4, knockback: 70, stagger: 0.25, arc: "whip" },
    { range: 72, back: -14, height: 26, offsetY: -10, knockback: 70, stagger: 0.25, arc: "whip" },
    { range: 90, back: -18, height: 28, offsetY: 2, knockback: 150, stagger: 0.45, shake: 2, arc: "whip" },
  ],
  // 사슬낫: 허리 둘레(앞뒤 모두) · 낮게 걸어 당기기(pull = 내 쪽으로 끌려옴) · 머리 위 돌림 · 넘겨 내리찍기
  W16: [
    { range: 48, back: 44, height: 30, offsetY: 2, knockback: 60, arc: "spin" },
    { range: 96, back: -18, height: 20, offsetY: 8, knockback: 170, pull: 1, stagger: 0.5, arc: "chain" },
    { range: 44, back: 40, height: 60, offsetY: -16, knockback: 130, arc: "spin" },
    { range: 90, back: -40, height: 46, offsetY: -2, knockback: 70, stagger: 0.7, shake: 3, arc: "chain" },
  ],
  // 사슬낫 타 부품(융합 형태가 쓰는 옛 4타 — kusari.0~3)
  W16P: [
    { range: 54, back: -6, height: 44, offsetY: -2, arc: "chain" },
    { range: 52, back: -6, height: 48, offsetY: -8, arc: "chain" },
    { range: 44, back: 40, height: 60, offsetY: -16, knockback: 130, arc: "spin" },
    { range: 98, back: -22, height: 16, offsetY: -2, knockback: 40, stagger: 0.5, arc: "chain" },
  ],
  // 무기+무기 융합 형태 (fusion/wwform.js · heroatk3.js): 키 = 융합 키
  "W01+W09": [
    { range: 42, height: 42, offsetY: -4 },
    { range: 40, height: 48, offsetY: -8 },
    { range: 100, back: -10, height: 30, offsetY: -4, knockback: 120, stagger: 0.4, shake: 2, arc: "whip" },
  ],
  "W05+W06": [
    { range: 78, back: -10, height: 18, offsetY: -4, knockback: 80 },
    { range: 72, back: -14, height: 40, offsetY: -8, knockback: 0, stagger: 0.6 },
    { range: 70, back: -6, height: 46, offsetY: 0, knockback: 220, stagger: 0.6, shake: 3 },
  ],
  "W07+W16": [
    { range: 60, back: -10, height: 36, offsetY: -6, knockback: 170, stagger: 0.4, arc: "chain" },
    { range: 70, back: -26, height: 40, offsetY: 4, knockback: 60, stagger: 0.7, shake: 4 },
    { range: 106, back: -22, height: 22, offsetY: -4, knockback: 260, stagger: 0.7, arc: "chain" },
  ],
};
export const STEP_HIT = { bow: [0, -3, 0], crossbow: [-2] };
// 무기+무기 융합 형태 153쌍 (heroatk4.js): 타 부품마다 휘두름 비율 · 내딛기 · 판정 — 형태는 제 타 부품 순서대로 이것을 이어 쓴다
//   부품이 다른 계열의 타면(one.0 · axe.2 …) 휘두름 · 내딛기는 그 계열 것, 판정은 아래 PRIM_HIT
export const PRIM_SWING = { "fin.spin": [150, 90, 190], "fin.leap": [230, 80, 260], "fin.upper": [170, 70, 220], "fin.cross": [120, 80, 170], "fin.throw": [160, 220, 200], "fin.lunge": [150, 60, 190], "fin.twirl": [200, 80, 230], "fin.shot": [130, 40, 160], "fin.cast": [140, 50, 170], "fin.pages": [130, 60, 170] };
export const PRIM_STEP = { "fin.spin": 4, "fin.leap": 16, "fin.upper": 6, "fin.cross": 8, "fin.throw": 0, "fin.lunge": 22, "fin.twirl": 6, "fin.shot": -10, "fin.cast": 0, "fin.pages": 2, "snake.2": 4, "meteor.1": 2, "kusari.3": 0 };
const AH = (a) => a;
export const PRIM_HIT = {
  "one.0": { range: 46, height: 44, offsetY: -4 }, "one.1": { range: 44, height: 50, offsetY: -10 }, "one.2": { range: 54, height: 34, offsetY: 0, knockback: 140 },
  "quick.0": { range: 34, height: 30, offsetY: -4 }, "quick.1": { range: 38, height: 40, offsetY: -4 }, "quick.2": { range: 36, height: 46, offsetY: -10, knockback: 120 },
  "two.0": { range: 56, height: 48, offsetY: -4 }, "two.1": { range: 62, back: 20, height: 40, offsetY: 0 }, "two.2": { range: 58, height: 44, offsetY: 2, knockback: 220, stagger: 0.5, shake: 3 },
  "thrust.0": { range: 76, back: -10, height: 18, offsetY: -4 }, "thrust.1": { range: 72, back: -8, height: 26, offsetY: -10 }, "thrust.2": { range: 70, height: 50, offsetY: -4, knockback: 180 },
  "axe.0": AH(ART_HIT.W06[0]), "axe.1": AH(ART_HIT.W06[1]), "axe.2": AH(ART_HIT.W06[2]),
  "reap.0": AH(ART_HIT.W08[0]), "reap.1": AH(ART_HIT.W08[1]),
  "halb.0": AH(ART_HIT["W05+W06"][0]), "halb.1": AH(ART_HIT["W05+W06"][1]), "halb.2": AH(ART_HIT["W05+W06"][2]),
  "snake.0": { range: 42, height: 42, offsetY: -4 }, "snake.1": { range: 40, height: 48, offsetY: -8 }, "snake.2": AH(ART_HIT["W01+W09"][2]),
  "kusari.0": AH(ART_HIT.W16P[0]), "kusari.1": AH(ART_HIT.W16P[1]), "kusari.2": AH(ART_HIT.W16P[2]), "kusari.3": AH(ART_HIT.W16P[3]),
  "meteor.0": AH(ART_HIT["W07+W16"][0]), "meteor.1": AH(ART_HIT["W07+W16"][1]), "meteor.2": AH(ART_HIT["W07+W16"][2]),
  "whip.0": AH(ART_HIT.W09[0]), "whip.1": AH(ART_HIT.W09[1]), "whip.2": AH(ART_HIT.W09[2]),
  "bow.0": {}, "bow.1": {}, "bow.2": {}, "bow.3": {}, "staff.0": {}, "staff.1": {}, "staff.2": {},
  "fin.spin": { range: 52, back: 44, height: 46, offsetY: -4, knockback: 160, arc: "spin" },
  "fin.leap": { range: 60, back: 10, height: 50, offsetY: 2, knockback: 200, stagger: 0.6, shake: 4 },
  "fin.upper": { range: 46, height: 62, offsetY: -14, knockback: 60, stagger: 0.5 },
  "fin.cross": { range: 50, height: 54, offsetY: -6, knockback: 90, stagger: 0.4 },
  "fin.throw": { range: 124, back: -14, height: 26, offsetY: -6, knockback: 80, stagger: 0.3 },
  "fin.lunge": { range: 86, back: -6, height: 22, offsetY: -4, knockback: 160, stagger: 0.4, arc: "thrust" },
  "fin.twirl": { range: 62, back: 30, height: 56, offsetY: -6, knockback: 200, shake: 3 },
  "fin.shot": { range: 30, height: 30, offsetY: -4 }, "fin.cast": { range: 34, height: 30, offsetY: -6 }, "fin.pages": { range: 40, height: 50, offsetY: -8 },
};
// 형태가 덧붙여 쏘는 것 (fin.shot · fin.cast · fin.pages 타, 쏘는 형태의 매 발): 위력 = 그 타 위력 × 배수
// 무기+무기 형태 + 마법 (2차 융합 · fusion/wwm.js): 위력 배수 power · 마법 도구 피해 기준 mult · 유형마다 마법 피해 배수 m (한 타에 얹히는 몫)
//   lt 0.2 · md 0.35 · hv 0.6 · big 1.0 · tick 0.06 · heal = 최대 체력 비율 · cd = 같은 규칙이 다시 나올 때까지(초, 너무 잦은 타)
export const WWM = { power: 1.15, mult: 1, m: { cut: 0.35, thrust: 0.4, slam: 0.55, rise: 0.4, hook: 0.4, sweep: 0.35, lash: 0.4, throw: 0.45, shot: 0.45, sp: 0.8 }, lt: 0.2, md: 0.35, hv: 0.6, big: 1.0, tick: 0.06, heal: 0.008 };
export const FORM_SHOT = { arrow3: { n: 3, pow: 0.45 }, bolt: { n: 1, pow: 1.1 }, storm: { n: 2, pow: 0.5 }, arcane: { n: 1, pow: 0.9 }, pages: { n: 4, pow: 0.3 }, disc: { n: 1, pow: 0.6 }, fan3: { n: 3, pow: 0.35 }, tether: { n: 1, pow: 0.5 }, harpoon: { n: 1, pow: 0.9 }, sling: { n: 1, pow: 0.8 }, ribbon: { n: 1, pow: 0.5 } };
// 형태 특수 갈래 (formsp.js): 기본 피해 배수 · 반지름 · 거리
export const FORM_SP = {
  // 2판 채찍 줄 (formsp2.js) — 합 피해는 옛 갈래와 비슷하게 (5~7배)
  ribbonStorm: { spin: 0.9, turns: 3, r: 50, lash: 1.4, reach: 110 },
  fangOrbit: { cut: 0.6, r: 34, reach: 140, bite: 1.6, rip: 2.0, bind: 1.2 },
  flickFan: { flick: 0.75, n: 8, reach: 78 },
  harpoon: { skewer: 2.0, slam: 3.6, reach: 200 },
  axeTether: { bite: 2.0, kick: 3.6, zip: 560, reach: 180 },
  thresh: { smash: 1.3, n: 4, every: 0.36, walk: 60 },
  lassoSpin: { catch: 0.8, swing: 1.3, toss: 2.6, r: 30, turns: 2, reach: 90 },
  thunderCrack: { crack: 1.0, n: 5, reach: 96 },
  grappleFist: { hook: 1.0, punch: 4.2, zip: 600, reach: 210 },
  tetherVolley: { arrow: 1.4, bind: 1.6, stun: 1.6, reach: 240 },
  pinShot: { bolt: 2.6, pin: 2.4, stun: 2.0, reach: 300 },
  bolaBind: { wrap: 2.0, splash: 1.6, stun: 2.2, reach: 220 },
  slingMeteor: { boom: 5.2, r: 46, reach: 220 },
  ribbonBind: { bind: 1.2, page: 1.6, stun: 1.8, reach: 170 },
  ironWheel: { hit: 0.55, last: 2.2, r: 24, walk: 70, time: 1.4 },
  fireLasso: { burn: 0.5, boom: 3.4, r: 70, at: 56, time: 1.1 },
  whipTornado: { hit: 0.6, hits: 8, speed: 110, life: 1.6 },
  // 3판 장검 줄 (formsp3.js)
  crossVerdict: { cut: 1.1, burst: 2.6, r: 40 },
  waveCleave: { sweep: 1.1, slam: 2.2, crack: 0.9, r: 44, every: 0.34, walk: 70 },
  combBreak: { hold: 0.7, snap: 1.6, stun: 1.6 },
  pierceTriple: { stab: 0.8, pierce: 2.4, reach: 70, dash: 420 },
  moonVault: { spin: 1.0, sweep: 1.4, r: 42, jump: 430, vx: 200 },
  butcher: { chop: 1.0, bleed: 0.2, walk: 50 },
  ravenBeak: { hook: 0.8, smash: 1.9, spike: 1.3, stun: 1.2, reach: 96 },
  harvestMarch: { cut: 0.9, trip: 0.4, r: 52, n: 4, every: 0.3, walk: 70 },
  scissorKatar: { jab: 0.45, snip: 2.2, bleed: 0.3, reach: 100, dash: 520 },
  plantedBlades: { plant: 0.5, burst: 1.3, d0: 40, gap: 30, wait: 0.45 },
  bayonetCharge: { bolt: 1.4, stab: 1.0, blast: 2.2, range: 240, speed: 360, time: 0.3 },
  crescentCross: { pass: 0.7, cross: 2.0, r: 30, reach: 130, bow: 34 },
  runeCarve: { cut: 0.8, pillar: 1.8, at: 0.9 },
  oathBlades: { blade: 0.9, range: 230, speed: 620 },
  emberWave: { plant: 1.0, wave: 1.1, burn: 0.3, gap: 34 },
  vacuumCut: { cut: 2.4, speed: 900, time: 0.13, delay: 0.35 },
  // 4판 대검 줄 (formsp4.js)
  highlandCharge: { ram: 0.7, fling: 2.2, speed: 300, time: 0.5, lift: 420 },
  sevenBranch: { bolt: 0.75, stun: 0.35, r: 170, every: 0.09 },
  pataSpiral: { lunge: 1.1, lunge2: 1.5, spin: 1.0, r: 40, dash: 420 },
  crescentMoon: { wave: 1.7, r: 30, speed: 360, life: 0.75 },
  guillotine: { blade: 3.0, land: 1.0, stun: 0.8, reach: 110, jump: 360 },
  wedgeWall: { rise: 1.6, at: 46, w: 22, h: 44, last: 1.5 },
  harpeReap: { hook: 0.7, slam: 1.4, cut: 1.6, kneel: 0.9, reach: 96 },
  swordToss: { toss: 1.2, punch: 0.6, rip: 1.8, reach: 150, run: 300 },
  greatArrow: { blade: 2.4, speed: 760, range: 320 },
  ballista: { bolt: 2.0, pin_hit: 0.8, pin: 1.5, speed: 820, range: 340 },
  sawGrind: { grind: 0.38, n: 8, time: 1.0, walk: 40 },
  spectralBlade: { blade: 2.8, len: 120 },
  sealBreak: { slam: 2.6, r: 44, at: 70, hold: 0.65, pull: 2.2 },
  chainYank: { stick: 0.8, slam: 2.2, reach: 170 },
  eruption: { geyser: 1.2, burn: 0.35, gap: 30 },
  typhoonCut: { spin: 0.8, cyc: 0.3, r: 40, at: 60, every: 0.25, life: 1.2 },
  // 5판 쌍단검 줄 (formsp5.js)
  drillSpin: { spin: 0.8, plant: 1.4, r: 30, speed: 300, time: 0.42 },
  riposte: { stab: 0.9, parry: 0.3, dash: 380 },
  javelinRain: { jav: 1.4, range: 200 },
  tomahawkRain: { axe: 1.2, speed: 260, jump: 360 },
  chiselDrive: { stab: 0.8, hammer: 0.8, stun: 1.2, reach: 60 },
  karambitWeave: { cut: 0.9, bleed: 0.25, reach: 90, speed: 420, over: 26 },
  tigerPounce: { rake: 0.5, kick: 1.2, bleed: 0.2, reach: 110 },
  rollShot: { arrow: 1.0, roll: 0.32, speed: 330, range: 260 },
  hiddenBlade: { dart: 0.4, poison: 0.3, stab: 2.2, range: 200 },
  shurikenStorm: { star: 0.55, speed: 380 },
  shadowClones: { pierce: 1.1, speed: 420, life: 0.55 },
  talismanBurst: { stick: 0.5, burst: 1.3, burn: 0.35, r: 22, at: 0.95, range: 180 },
  twinChains: { spin: 0.45, throw: 1.6, r: 34, walk: 50, time: 1.1, reach: 90 },
  emberDash: { cut: 0.9, fire: 0.25, burn: 0.3, speed: 360, leg: 0.11 },
  galeChain: { cut: 1.1, r: 150, every: 0.12 },
  // 6판 레이피어 줄 (formsp6.js)
  fleche: { pierce: 1.6, speed: 560, time: 0.26 },
  lanceCharge: { poke: 0.4, ram: 2.4, speed: 320, time: 0.7 },
  bardicheDrag: { drag: 0.9, rise: 1.5, bleed: 0.25, reach: 110 },
  armorPick: { pick: 0.9, stun: 1.2, reach: 60 },
  legHook: { hook: 0.6, stab: 1.4, down: 1.4, reach: 100 },
  thousandJabs: { jab: 0.28, n: 12, time: 1.0, walk: 40 },
  snipe: { arrow: 3.2, aim: 0.6, range: 360 },
  repeaterBurst: { bolt: 0.45, n: 10, time: 1.0, range: 260 },
  drillPierce: { grind: 0.35, burst: 2.0, n: 8, time: 0.6, push: 60 },
  constellation: { star: 0.4, line: 1.8 },
  signature: { burst: 2.0, write: 0.5, len: 110, at: 0.75 },
  dartWhirl: { pierce: 0.9, whirl: 0.9, reach: 120, r: 44 },
  phoenixLunge: { lunge: 1.2, burst: 1.5, burn: 0.35, speed: 500, time: 0.26, delay: 0.35 },
  windTunnel: { gust: 2.0, len: 170, pull: 0.55 },
  // 창 줄 (formsp7.js)
  pikeWall: { poke: 0.45, shove: 2.2, reach: 100, time: 1.2, gap: 0.15 },
  goedendag: { club: 1.8, stab: 2.0, stun: 1.0, reach: 70 },
  figureEight: { cut: 0.8, stab: 1.8, time: 0.8, reach: 96 },
  springSpear: { pierce: 1.2, punch: 1.8, reach: 150 },
  atlatlVolley: { dart: 1.0, pin: 0.5, range: 200 },
  spearBolt: { bolt: 2.0, rip: 1.0, pin: 1.5, range: 240 },
  moonSpade: { push: 1.0, rock: 0.6, rocks: 7, range: 130, walk: 140 },
  tridentBolt: { bolt: 1.2, link: 1.0, step: 40 },
  warBanner: { pulse: 0.4, burst: 2.0, r: 52, time: 3.0, gap: 0.5 },
  pinChain: { pin: 1.2, stomp: 2.2, stun: 0.8, reach: 150, fly: 520 },
  flameJavelin: { pillar: 1.8, fire: 0.4, burn: 0.35, spread: 4, range: 180 },
  spiralSpear: { spin: 0.35, stab: 2.0, speed: 90, life: 1.0, gap: 0.15 },
  // 전투도끼 줄 (formsp8.js)
  labrysSpin: { spin: 0.55, drop: 2.2, r: 46, walk: 70, time: 1.0, gap: 0.16 },
  poleaxeCombo: { ham: 1.2, hook: 0.8, spike: 1.6, stun: 0.9, reach: 80 },
  beardHook: { hook: 0.8, slam: 1.6, chop: 1.6, stun: 0.8, reach: 70 },
  bearMaul: { claw: 0.55, slam: 2.0, bleed: 0.2, walk: 60 },
  franciscaBounce: { bite: 1.0, speed: 300, hop: 260, r: 24 },
  cleaveBolt: { cut: 1.0, burst: 2.0, speed: 220, life: 1.0, r: 40 },
  wheelRoll: { grind: 0.35, speed: 200, range: 180, gap: 0.12 },
  runeSplitter: { chop: 1.0, spike: 1.2, step: 34 },
  verdict: { axe: 2.4, delay: 0.6, range: 170 },
  axeReel: { bite: 0.8, heavy: 1.6, slam: 2.0, reach: 120 },
  magmaSplit: { chop: 1.4, erupt: 1.0, burn: 0.4, len: 150, n: 5, delay: 0.25 },
  galeDrop: { lift: 0.8, air: 1.2, slam: 1.8, jump: 420, dive: 600, rise: 0.25 },
  // 전쟁망치 줄 (formsp9.js)
  quakeTriple: { slam: 1.1, rock: 0.8, r: 40 },
  lucerneVault: { smash: 2.4, reach: 110, over: 30, time: 0.4, h: 60 },
  pileBunker: { blast: 3.2, knock: 420, reach: 110, charge: 0.5, recoil: 260 },
  pelletBarrage: { pellet: 0.4, n: 8, time: 1.0, speed: 380 },
  boulderShot: { land: 1.8, crush: 1.2, range: 170, r: 9, ring: 40, speed: 160, roll: 1.2 },
  hammerThrow: { spin: 0.7, land: 2.2, r: 44, range: 160, ring: 40, back: 240 },
  anvilDrop: { anvil: 3.0, ringDmg: 1.0, stun: 1.5, range: 160, ring: 44, fall: 0.45 },
  gavelOrder: { ring: 0.7, r: 36, freeze: 1.5 },
  forgeStrike: { spray: 0.5, boom: 2.2, burn: 0.4, range: 70, r: 40 },
  vacuumSlam: { slam: 1.2, slam2: 2.0, r: 40, push: 260, pull: 220, jump: 380, dive: 620 },
  // 대낫 줄 (formsp10.js) — reaperWaltz.time = formsp10 B_RW · galeReap.time = B_GR (몸 장 시간과 같이)
  reaperWaltz: { time: 0.9, r: 46, pull: 90, spin: 0.6, w: 60, reap: 1.8 },
  harvestClaw: { reach: 40, claw: 0.4, bleed: 0.25, slam: 1.4 },
  crescentReturn: { time: 1.0, range: 150, lift: 30, out: 1.1, back: 1.1, bleed: 0.2 },
  sickleTrap: { gap: 40, snap: 1.4, bleed: 0.3, root: 1.0, life: 6 },
  sickleOrbit: { r: 30, spin: 9, every: 0.35, cut: 0.5, life: 3 },
  soulHarvest: { at: 50, w: 60, reap: 1.2, grow: 2, r: 24, boom: 1.2, per: 0.35 },
  ledgerBind: { reach: 140, at: 34, bind: 1.0, bindHit: 0.4, reap: 2.0 },
  reapLasso: { reach: 150, hook: 0.8, bleed: 0.25, reel: 0.6, drag: 0.6, reap: 1.8 },
  wildfireReap: { w: 64, cut: 1.0, burn: 0.3, life: 4, tick: 0.25 },
  galeReap: { at: 40, time: 1.0, pull: 110, hits: 5, cut: 0.4, launch: 1.4, lift: 460 },
  // 주먹 줄 (formsp11.js) — sawRush.time = formsp11 B_SR
  airJuggle: { reach: 40, upper: 0.8, up: 420, jump: 380, jab: 0.5, slam: 1.8 },
  pointBlank: { reach: 120, dash: 420, upper: 0.8, up: 360, arrow: 0.8 },
  hookZip: { shot: 700, range: 180, hook: 0.5, fly: 520, punch: 2.2 },
  sawRush: { time: 0.6, spd: 260, every: 0.1, grind: 0.3, bleed: 0.2, push: 1.4 },
  palmBurst: { range: 110, burst: 1.4, near: 1.0, stun: 0.8 },
  sealBurst: { walk: 70, jab: 0.5, boom: 0.6 },
  giantSwing: { reach: 120, grab: 0.5, time: 0.9, len: 38, bash: 1.0, throw: 460, toss: 1.4 },
  eruptionFist: { step: 26, pillar: 1.0, burn: 0.3, lift: 380 },
  galeDash: { dash: 0.18, spd: 460, jab: 0.8, gw: 70, gust: 1.2 },
  // 활 줄 (formsp12.js) — pierceDraw.draw = B_PD · pulleyStream.gap = B_PS
  pierceDraw: { draw: 0.75, range: 300, shot: 2.6, pin: 1.0 },
  pulleyStream: { gap: 0.08, sweep: 0.35, arrow: 0.5 },
  ricochet: { hit: 0.9, grow: 0.2, max: 5, jump: 110 },
  starSeekers: { gap: 0.12, seek: 220, turn: 7, star: 0.7 },
  markedRain: { mark: 0.6, time: 2.0, rain: 0.6 },
  bolaShot: { spd: 380, span: 22, hit: 0.6, bind: 1.2, life: 0.8 },
  phoenixArrow: { range: 260, pierce: 0.9, burn: 0.3, r: 40, boom: 2.0, ground: 0.25, life: 3 },
  cycloneArrow: { spd: 110, life: 1.8, every: 0.15, cut: 0.35, launch: 1.2, lift: 440 },
  // 쇠뇌 줄 (formsp13.js) — wallPin.wind = B_WP
  wallPin: { wind: 0.5, spd: 520, life: 0.7, hit: 1.2, wall: 2.4, pin: 1.5 },
  sawDisc: { r: 7, spd: 200, life: 3, every: 0.15, grind: 0.4, bleed: 0.15 },
  gravityOrb: { spd: 160, time: 1.5, pull: 70, suck: 140, r: 46, boom: 2.4 },
  autoTurret: { range: 200, rate: 0.45, bolt: 0.45, life: 5 },
  tripwire: { len: 120, trip: 0.8, down: 0.8, life: 6 },
  stickyBomb: { hit: 0.6, fuse: 1.5, r: 44, boom: 2.6, burn: 0.35 },
  recoilBlast: { len: 120, gust: 1.2, push: 420, back: 360, slide: 0.45 },
  // 차크람 · 지팡이 줄 (formsp14.js) — twinRings.time = B_TR · arcaneBeam.time = B_AB · orbMines.time = B_OM
  twinRings: { time: 0.9, range: 150, arc: 26, cut: 1.0, r: 34, cross: 1.6 },
  planetRings: { at: 70, life: 2.2, r: 56, spin: 6, every: 0.2, cut: 0.4 },
  sealRing: { reach: 160, r: 40, life: 2.0, every: 0.3, tick: 0.3 },
  yoyoLift: { reach: 150, climb: 0.5, grind: 0.35, lift: 1.4, up: 460 },
  fireWheel: { at: 60, time: 1.2, len: 46, every: 0.2, spoke: 0.35, burn: 0.3, r: 50, boom: 1.8 },
  galeBoomerang: { range: 200, spd: 360, cut: 0.9, pull: 46, r: 56, gust: 1.2, lift: 420 },
  arcaneBeam: { time: 1.2, sweep: 0.35, range: 240, every: 0.12, burn: 0.3 },
  timeGlyph: { at: 60, r: 52, time: 1.5 },
  orbMines: { time: 0.8, len: 70, delay: 0.6, gap: 0.2, r: 34, boom: 1.4 },
  lavaGeyser: { range: 240, gap: 0.3, geyser: 1.2, burn: 0.3, lift: 440 },
  stormEye: { life: 2.0, r: 48, push: 360, every: 0.3, cut: 0.4 },
  // 마도서 · 사슬낫 · 용암 · 폭풍 줄 (formsp15.js) — pageCyclone.time = B_PC · fireCircle.time = B_FC · swingLeap.time = B_SL · fireTornado.time = B_FT
  summonKnight: { life: 1.6, spd: 180, gap: 0.35, cut: 1.1 },
  pageCyclone: { time: 1.5, spin: 9, every: 0.1, spd: 240, page: 0.35 },
  fireScript: { r: 30, gap: 0.12, spd: 300, ball: 0.6, burn: 0.3 },
  windSpirit: { life: 6, range: 200, rate: 0.6, gust: 0.5 },
  chainNet: { reach: 150, w: 90, net: 0.6, pullT: 0.4, reap: 1.8 },
  fireCircle: { time: 2.0, r: 50, spin: 8, every: 0.25, burnHit: 0.5, burn: 0.35 },
  swingLeap: { fwd: 80, up: 70, time: 0.55, arc: 1.1, kick: 1.6 },
  lavaRiver: { life: 1.4, spd: 220, every: 0.25, burnHit: 0.7, burn: 0.35, push: 260 },
  fireTornado: { time: 1.5, pull: 130, suck: 160, r: 30, every: 0.2, cut: 0.35, burn: 0.3, launch: 1.6, lift: 480 },
  skyVolley: { jump: 260, hang: 0.9, gap: 0.15, arrow: 0.6, r: 28, gust: 0.8 },
  snakeSpin: { spin: 0.9, turns: 2, r: 54, lash: 3.6, reach: 120 },
  snakeHook: { lash: 1.2, bite: 0.6, bites: 4, reach: 120 },
  hookSlam: { hook: 1.6, slam: 5.2, reach: 110, wave: 1.4 },
  meteorDrop: { drop: 6, splash: 2.4, r: 52, reach: 170 },
  chainSweep: { hit: 1.4, turns: 3, r: 64, pull: 120 },
  ropeDart: { pierce: 2.2, reach: 150, yank: 1.6 },
  whirlwind: { hit: 0.8, turns: 5, r: 40, last: 2.4, speed: 90 },
  leapQuake: { land: 2.6, pillar: 1.2, pillars: 5, gap: 26 },
  skyRain: { blade: 1.1, n: 6, gap: 22, r: 18 },
  boomerang: { out: 1.8, back: 1.8, reach: 170 },
  dashFlurry: { pass: 1.0, cut: 0.9, dist: 120 },
  launchSlam: { up: 1.6, down: 3.6, r: 40 },
  counter: { parry: 0.55, riposte: 4.4, wave: 1.6 },
  volley: { arrow: 0.9, n: 5 },
  runeField: { pulse: 1.1, pulses: 4, r: 58 },
};

export const ATK_BUFFER = 0.15; // 다음 공격 누름을 미리 받아 두는 시간(초)
export const DASH_ATK_WINDOW = 0.3; // 대시가 끝나고 이 안에 치면 1타 대신 찌르기 자세

// ── 무기 특수 18종 (2026-12-03 리메이크, forge/specials.js) ──
//   수치는 기본 피해의 배수. 원형 무기 특수의 총량(장검 4.5 · 대검 4.3 · 쌍검 3.9 · 창 3 · 활 5 · 지팡이 3.2 · 망치 3.5 · 낫 7.7 · 석궁 5 · 건틀릿 6.6)에 맞춘다
//   아이템 위력 · 강화 등급은 (그 무기 특수 위력 ÷ 원형 특수 위력) 배로 곱해진다. 재사용 대기는 원형 그대로
export const SPECIAL = {
  W01: { dive: 0.4, land: 2.5 }, // 하늘 가르기: 뛰어올라 내려 베기
  W02: { min: 1.6, max: 4.4, maxT: 1.2, fissure: 0.45 }, // 충전 강타: 누른 만큼, 앞으로 땅이 갈라짐
  B01: { min: 1.6, max: 4.4, maxT: 1.2, fissure: 0.45, ember: 0.22, emberT: 3 }, // + 잔불 줄기 셋
  W03: { cut: 0.45, cuts: 5, spin: 0.8 }, // 칼날 회오리: 꿰뚫고 지나가며 띄우고 솟아오르며 두 번
  W04: { lunge: 3.0, perfect: 1.6, beat: 0.45, window: 0.09, hold: 0.9 }, // 박자 찌르기
  W05: { plant: 0.7, land: 3.8 }, // 장대 도약
  W06: { hook: 2.0, chop: 5.0, pull: 300 }, // 도끼 걸기
  W07: { slam: 2.0, wave: 1.5, segs: 7 }, // 지진 강타
  W08: { reap: 2.5, slash: 3.8, pull: 70 }, // 수확: 양옆을 걸어 앞으로 모아 벤다
  W09: { lash: 4.5, crack: 2.2, reach: 190, pullSpeed: 560 }, // 갈고리 채찍 (crack: 걸린 자리 둘레 채찍 끝 터짐)
  W10: { grab: 0.6, throw: 4.2, splash: 2.5, punch: 5.5 }, // 붙잡아 던지기 (punch: 못 잡는 무거운 적에게 곧은 주먹)
  W11: { arrow: 1.4, n: 3 }, // 뒤로 뛰며 쏘기
  B10: { arrow: 1.2, n: 2, gust: 0.22, gustN: 6 }, // 폭풍 화살 (회오리)
  W12: { bolt: 5.0, platT: 6, reach: 280 }, // 볼트 발판
  W13: { hit: 1.1, bounces: 4 }, // 벽에 튕기는 차크람
  W14: { pulse: 0.3, pulses: 5, dur: 4, cdBoost: 2 }, // 마나 집중: 룬 원 안에서 마법 대기 3배로 줄어듦
  W15: { page: 0.28, pages: 7, cdCut: 2 }, // 책장 폭풍
  W16: { chain: 3.0, kick: 4.5, reach: 200 }, // 사슬 던지기
  // 무기+무기 융합 형태 특수 (formsp.js)
  "W01+W09": { spin: 0.9, turns: 2, r: 54, lash: 3.6, reach: 120 }, // 뱀 회오리: 둘레를 두 바퀴(바퀴마다 한 번씩) + 앞으로 꿰뚫기
  "W05+W06": { hook: 1.6, slam: 5.2, reach: 110, wave: 1.4 }, // 걸어 메치기
  "W07+W16": { drop: 6.0, splash: 2.4, r: 52, reach: 170 }, // 유성 낙하
};

// ── 타격 순서 (품질 계획 ② 2-1) ── 멈춤(초) · 카메라 밀림(px)은 무기 무게마다
//   quick = 쌍검 · 건틀릿 / one = 한손 · 찌르기 · 쏘는 무기 / two = 대검 · 망치 · 낫
//   heavy = 3타 · 모으기 · 무거운 판정. 여럿을 같이 때리면 가장 긴 것 하나, 0.4초 안 합계 0.16초 넘지 않음
export const HITFEEL = {
  quick: { base: 0.03, crit: 0.05, heavy: 0.06, push: [1, 2] },
  one: { base: 0.04, crit: 0.065, heavy: 0.085, push: [2, 3] },
  two: { base: 0.065, crit: 0.095, heavy: 0.12, push: [4, 5] },
  magic: { base: 0.015, crit: 0.035, heavy: 0.05, push: [0, 1] }, // 마법 명중 (② 2-6): 짧게 · 장판 틱이 쌓여도 cap 안
  win: 0.4, cap: 0.16, // 멈춤 합계 상한
  numDelay: 60, // 멈춤 끝 → 피해 숫자 (ms)
  camBack: 150, // 카메라 복귀 (ms)
  fan: 30, // 파편 부채꼴 반각 (도)
};

// 무기 상점 (12/03): 기본 무기 16종 전부를 판다 — [id, Ⅰ 등급 값]. 가벼운 한손 → 무거운 · 특이한 무기 순으로 비싸다
export const SHOP_WEAPONS = [
  ["W01", 60], ["W03", 150], ["W02", 150], ["W14", 180],
  ["W04", 160], ["W10", 160], ["W05", 170], ["W06", 180],
  ["W09", 180], ["W11", 190], ["W13", 200], ["W07", 210],
  ["W12", 210], ["W15", 230], ["W08", 240], ["W16", 260],
];

// 갑옷 상점 (12/03): 기본 갑옷 20종 전부를 판다 — [id, Ⅰ 등급 값]. 가벼운 옷 · 로브 → 방패 · 특수 망토 → 무거운 갑주 순으로 비싸다
export const SHOP_ARMOR = [
  ["A01", 60], ["A04", 120], ["A06", 130], ["A02", 140], ["A14", 140],
  ["A15", 150], ["A08", 160], ["A13", 170], ["A16", 170], ["A17", 180],
  ["A18", 180], ["A12", 190], ["A09", 200], ["A07", 210], ["A05", 220],
  ["A11", 220], ["A19", 230], ["A03", 240], ["A10", 250], ["A20", 300],
];

// ── 티어 (알비온식 T1~T9, 2026-12-10 · 계획서 2-1) ──────────────────────
//   단계 하나 = 티어 하나. 아이템 칸 뒷배경 색 = 티어. 위력은 한 티어마다 ×1.18(곱), 값은 ×1.9쯤
export const TIER_MAX = 9;
export const TIER_ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"]; // 알비온처럼 로마 숫자로 보인다 (2026-12-11)
export const TIER_NAME = ["", "초보", "견습", "숙련", "전문", "달인", "대가", "명장", "장로", "태고"];
// 칸 뒷배경 색 (달밤 색감에서도 서로 구별되게) · 글자 색(어두운 바탕 위)
export const TIER_COL = [0x3a4149, 0x6e6252, 0x5a7434, 0x2c6a48, 0x2e5a9c, 0x9c3030, 0xc2661e, 0xc9a226, 0xd2cec4, 0x16141a];
export const TIER_CSS = ["#e0e0e0", "#c4b8a4", "#a8cc78", "#78c898", "#80b4ff", "#ff8070", "#ffa858", "#ffdc60", "#f6f2ea", "#f0c860"];
export const TIER_MULT = [1, 1, 1.18, 1.39, 1.64, 1.94, 2.29, 2.7, 3.19, 3.76];
// 상점: 골드 배율 · 그 티어 재료 개수
export const TIER_PRICE = [0, 1, 3, 7, 15, 32, 70, 150, 320, 700]; // 알비온처럼 티어마다 두 배 넘게 (2026-12-11, 원래 T9 90배)
export const TIER_MATN = [0, 0, 3, 5, 7, 9, 12, 15, 18, 22];
// 장착: 운명 보드 계통 레벨
export const TIER_LV = [0, 0, 5, 15, 30, 55, 85, 92, 96, 99];
// 떨어지는 티어: 지역 단계 n 기준 [더하는 값, 확률]
export const TIER_DROP = [[-1, 0.2], [0, 0.7], [1, 0.09], [2, 0.01]];
// 몬스터 전리품 티어 = 지역 단계 + 희귀도 (흔함 0 · 고급 +1 · 희귀 +2 · 영웅 +3)
// 정예 · 보스 · 상자: 위 티어 확률 곱 (TIER_DROP의 +1 · +2 칸에 곱하고 다시 나눈다)
export const TIER_BONUS = { elite: { 1: 3 }, boss: { 1: 5, 2: 5 }, chest: { 1: 4 } };
export const LOOT_TIER_OFS = { common: 0, uncommon: 1, rare: 2, epic: 3 };
export const tierClamp = (t) => Math.max(1, Math.min(TIER_MAX, t | 0 || 1));

// ══ 3단계 (2026-12-11): 채집 · 정제 · 제작 ══
// 원자재 하나 값(판매소). 정제품 = 원자재 값 × 정제에 든 수 × REFINED_V, 소모품 · 도구 = 재료 값 합 × MADE_V
export const RES_VALUE = [0, 2, 5, 11, 24, 50, 105, 220, 460, 950];
export const REFINED_V = 1.35;
export const MADE_V = 1.3;
// 정제: 정제품 하나 = 원자재 REFINE_RAW[t]개 + 한 티어 아래 정제품 1개(T2부터, 알비온식 — 아래 티어 자원도 계속 쓸모 있게)
export const REFINE_RAW = [0, 1, 2, 2, 3, 3, 4, 4, 5, 5];
// 제작 수수료(골드): 시설 주인에게. 티어마다
export const CRAFT_FEE = [0, 2, 6, 15, 35, 80, 170, 360, 760, 1600];
export const CRAFT_TIME = 1.1; // 만들기 동작 시간(초)
// 채집: 꾹 누르는 시간 · 도구 티어가 노드보다 높으면 빨라짐 · 한 노드에 몇 번 · 한 번에 몇 개
export const GATHER = {
  hold: 1.2, // 도구 없이(또는 같은 티어 - 1 도구) 한 번 캐는 시간(초)
  toolFast: 0.16, // 도구 티어가 노드 티어 - 1보다 하나 높을 때마다 시간 × (1 - 0.16)
  minHold: 0.45,
  charges: [3, 5], // 노드 하나를 캐는 횟수
  bonusP: 0.22, // 도구 티어 여분 하나마다 한 번에 하나 더 나올 확률
  needTool: 1, // 노드 티어 - needTool 이상의 도구가 있어야 캔다 (T1 노드는 맨손)
  gap: 600, // 같은 자원이 이 거리(px) 안에 다시 나오지 않는다
  perScreen: [2, 4], // 한 화면(640px)에 노드 수
  deepPlus: 1, // 깊은 층(하늘 높은 띠 · 지하 아랫층)은 노드 티어 +1
  hideP: 0.7, // 가죽칼이 있을 때 짐승형 몬스터에서 날가죽이 나올 확률
};
// 소모품 효과 (티어 t): 값 = a + b × (t - 1)
export const CONSUME = {
  heal: { pct: [0.3, 0.04] }, // 최대 체력 비율 즉시 회복
  regen: { pct: [0.5, 0.05], dur: 10 }, // 최대 체력 비율을 dur초 동안 나눠서
  mana: { pct: [0.4, 0.05] },
  cure: { dur: 6 }, // 상태이상을 지우고 dur초 막는다
  might: { atk: [0.1, 0.02], dur: 60 },
  stone: { def: [0.1, 0.02], dur: 60 }, // 받는 피해 감소
  wind: { spd: [0.12, 0.015], dur: 60 },
  hawk: { crit: [0.08, 0.015], dur: 60 },
  stew: { hp: [0.08, 0.015], dur: 600 }, // 음식: 최대 체력
  smoked: { gather: [0.2, 0.03], dur: 600 }, // 채집 속도
  soup: { xp: [0.1, 0.02], dur: 600 }, // 경험치
  bomb: { dmg: 0.55, r: 46 }, // 피해 = 그 티어 몬스터 체력(hpOf) × dmg
  poison: { dps: 0.09, dur: 5, r: 40 },
  smoke: { dur: 4, r: 60 }, // 연기 속 몬스터는 나를 놓친다
  trap: { dmg: 0.3, root: 2.5, life: 30 },
};
export const consumeVal = (k, key, t) => { const v = CONSUME[k]?.[key]; return Array.isArray(v) ? v[0] + v[1] * (Math.max(1, t) - 1) : v; };
export const POTION_CD = 18; // 같은 종류 소모품 다시 쓰기까지(초)
export const USE_CD = { food: 3, throw: 1.4, place: 2 }; // 음식 · 던지기 · 놓기의 다시 쓰기 대기(초)
export const SHOP_CONSUME_MAX = 2; // 상점 회복약 · 도구는 T2까지만 판다
export const SHOP_CONSUME_MUL = 2.2; // 상점에서 사면 재료 값의 몇 배

// ── 강화 (4단계, 2026-12-11): 무기 · 방어구만 · 거점 대장간 강화 모루 ──
export const ENH_MAX = 10;
// 목표 단계(+1~+10)별 [성공, 실패할 때 유지 확률(나머지는 파괴)]
export const ENH = [null, [0.95, 1], [0.9, 1], [0.85, 1], [0.75, 1], [0.65, 1], [0.55, 0.75], [0.45, 0.65], [0.35, 0.55], [0.25, 0.45], [0.15, 0.35]];
// 위력 · 방어 배율: +1~+5는 한 단계 4%, +6~+10은 7% → +10 = +55%
export const enhBonus = (n) => (n <= 5 ? 0.04 * n : 0.2 + 0.07 * (n - 5));
export const enhMult = (n) => 1 + enhBonus(Math.max(0, Math.min(ENH_MAX, n | 0)));
// 목표 단계별 강화석 수 (아이템 티어 이상 강화석)
export const ENH_STONES = [0, 1, 1, 1, 2, 2, 3, 3, 4, 5, 6];
// 수수료: 기본 × 티어 값 × 단계가 높을수록 가파르게
export const ENH_GOLD_BASE = 40;
export const enhGold = (tier, n) => Math.round(ENH_GOLD_BASE * TIER_PRICE[Math.max(1, Math.min(9, tier))] * (1 + 0.35 * Math.pow(Math.max(0, n - 1), 1.5)));
// 길드 등급(F E D C B A S)이 정하는 강화 상한
export const ENH_RANK_CAP = [3, 5, 7, 8, 9, 10, 10];
// 파괴되면 남는 잔해: 쓴 강화석의 몇 할 + 그 티어 정제품(무기 = 주괴 · 방어구 = 가죽) 몇 개
export const ENH_SALVAGE = { stoneFrac: 0.5, refined: 2 };
// 강화한 물건 값: +1마다 몇 할 더
export const ENH_VALUE = 0.15;
// ── 각인 (5-6, 2026-12-15): 석공장 각인대에서 무기 · 방어구에 각인석을 한 번만 새긴다 ──
// 수수료 = 기본 × 장비 티어 값 · 각인 세기 = 각인석 티어 (소수 값(확률 · 배율)만 커진다 — 개수(분열 3갈래 등)는 그대로)
export const ENGR_GOLD_BASE = 60;
export const engrGold = (tier) => Math.round(ENGR_GOLD_BASE * TIER_PRICE[Math.max(1, Math.min(9, tier))]);
export const engrMul = (t) => 1 + 0.1 * (Math.max(1, Math.min(9, t | 0)) - 1); // T1 ×1 … T9 ×1.8
// 새긴 물건 값: 몇 할 더
export const ENGR_VALUE = 0.25;
// 보호 부적 (약방): 강화석 · 약초 · 천
export const WARD_NEED = [["gem", 1, 1], ["herb", 0, 3], ["fiber", 1, 1]];
// 티어 강화 (12/21, forge/tierpow.js): 티어가 하나 오를 때마다 같은 비율로 세진다 — 값 × 칸 ^ (티어 − 1)
//   range 근접 사거리 · tall 근접 높이 · speed 투사체 속도 · psize 투사체 크기·판정 · area 기술·마법·폭발 범위 · knock 넉백 · dash 돌진 거리 · jump 도약 높이
//   extraW / extraM = 티어별 덧붙는 투사체 수(무기·기술 / 마법) · sideDmg 덧붙는 것의 피해 배수 · pierce 티어별 관통 더함
//   한 칸마다 새것이 하나 이상: 2 바람 꼬리 · 3 +1발 · 4 관통 · 5 +2발 · 6 관통 2 + 공기 고리 · 7 +3발 + 나선 · 8 관통 3 + 겹 고리 · 9 +4발 + 금빛
export const TIER_POW = {
  range: 1.085, tall: 1.05, speed: 1.07, psize: 1.08, area: 1.085, knock: 1.08, dash: 1.08, jump: 1.06,
  extraW: [0, 0, 0, 1, 1, 2, 2, 3, 3, 4],
  extraM: [0, 0, 0, 1, 1, 1, 2, 2, 2, 3],
  sideDmg: 0.4,
  pierce: [0, 0, 0, 0, 1, 1, 2, 2, 3, 3],
};
