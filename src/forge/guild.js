// 모험가 길드 (2026-11-30) — 등급 · 명성 · 의뢰 · 던전 · 사람 (그림 없음: 자료와 규칙만)
//   저장: d.guild. 기한은 현실 시간이 아니라 출정 횟수. 탐험이 끝날 때(endSortie) 한 칸씩 준다
//   죽어도 의뢰와 토벌 수는 남는다 (가방 물건만 잃는다 · 그중 30%는 죽은 자리에 남는다)
import { BESTIARY } from "./bestiary.js";
import { BY_ID, isLocked } from "./zones.js";
import * as LT from "./loot.js";
import * as BAL from "./balance.js";

export const RANKS = ["F", "E", "D", "C", "B", "A", "S"];
export const RANK_FAME = [0, 100, 350, 900, 2000, 4500, 10000];
export const RANK_SLOTS = [2, 2, 3, 4, 4, 5, 6];
// 그 등급이 되면 새로 열리는 것
export const RANK_OPEN = ["", "회수 의뢰, 조사 의뢰", "던전 입장, 먼 구역 의뢰", "현상수배, 무법자 수배, 별칭", "긴급 의뢰", "지명 의뢰", "가장 높은 명패"];
export const PLATE = ["나무", "구리", "쇠", "강철", "은", "금", "흑철"];
export const PLATE_COL = [0x9a6c44, 0xc87a48, 0x8a8880, 0xa8b4c0, 0xe0e4ec, 0xf0c850, 0x4a4454];
export const KIND_KO = { deliver: "납품", hunt: "토벌", retrieve: "회수", survey: "조사", bounty: "현상수배", outlaw: "수배", urgent: "긴급", named: "지명" };
export const BOARD_N = 10;

// ── 의뢰인 · 사연 틀 ── {m} 몬스터 · {z} 구역 · {l} 전리품 · {n} 수 · {w} 사람/물건 이름
export const CLIENTS = {
  farmer: { name: "농부", seal: 0x7a5a2a, hunt: ["{z} 밭을 {m} 놈들이 다 파헤쳤소. {n}마리만 줄여 주시오.", "송아지를 {m}에게 잃었소. 겨울이 오기 전에 {n}마리를 부탁하오.", "{z} 길로는 장에도 못 가오. {m} {n}마리를 치워 주시오."], deliver: ["허수아비에 매달 {l} {n}개가 필요하오. 냄새를 맡으면 놈들이 안 온다오.", "{l} {n}개면 올해 울타리를 고칠 수 있소."], retrieve: ["품삯을 받으러 간 {w}이(가) {z}에서 돌아오지 않소. 짐이라도 찾아 주시오."], survey: ["{z} 옛 경계 비석이 아직 서 있는지 보고 와 주시오. 땅 다툼이 나게 생겼소."] },
  herbalist: { name: "약제사", seal: 0x3a7a4a, hunt: ["약초밭에 {m}이(가) 눌러앉았습니다. {n}마리만 쫓아 주세요.", "{z}의 샘이 더러워졌어요. {m} {n}마리 때문입니다."], deliver: ["열병 약에 {l} {n}개가 들어갑니다. 아픈 아이가 셋이에요.", "{l} {n}개를 갈아 연고를 만들려 합니다. 상한 것은 받지 않아요.", "새 약을 시험하려면 {l} {n}개가 있어야 합니다."], retrieve: ["조수 {w}이(가) {z}에서 쓰러졌습니다. 약초 가방을 찾아 주세요."], survey: ["{z} 깊은 곳 비석에 옛 처방이 새겨져 있대요. 탁본을 부탁드려요."] },
  smith: { name: "대장장이", seal: 0x8a3a2a, hunt: ["숯 나르는 길목을 {m}이(가) 막고 있네. {n}마리만 때려눕혀 주게.", "{m} 가죽이 얼마나 질긴지 봐야겠어. {n}마리쯤 잡아 보게."], deliver: ["칼자루에 감을 {l} {n}개를 구하네. 좋은 놈으로.", "담금질에 {l} {n}개가 필요해. 값은 넉넉히 치르지."], retrieve: ["내 칼을 들고 나간 {w}이(가) {z}에서 죽었다더군. 명패와 칼을 찾아 주게."], survey: ["{z} 비석에 옛 대장장이의 배합이 적혀 있다네. 베껴다 주게."] },
  monk: { name: "수도사", seal: 0x4a4a8a, hunt: ["{z}의 순례길에 {m}이(가) 나타납니다. {n}마리를 잠재워 주십시오.", "밤마다 {m} 우는 소리에 기도가 끊깁니다. {n}마리를 부탁드립니다."], deliver: ["필사본 물감에 {l} {n}개를 씁니다.", "제단에 올릴 {l} {n}개를 모아 주십시오. 축복이 있기를."], retrieve: ["{w} 형제가 {z}에서 눈을 감았습니다. 유품을 거두어 주십시오."], survey: ["{z}의 성인 비석을 탁본해 주십시오. 글자가 닳아 없어지기 전에."] },
  widow: { name: "과부", seal: 0x6a3a5a, hunt: ["남편은 {z}에서 {m}에게 당했어요. {n}마리… 그 이상은 바라지 않아요.", "그이의 무덤가에 {m}이(가) 어슬렁거려요. {n}마리만 치워 주세요."], deliver: ["그이가 모으던 {l} {n}개를 마저 채워 주고 싶어요."], retrieve: ["아들 {w}의 명패가 {z} 어딘가에 있어요. 부디 가져다 주세요."], survey: ["그이가 이름을 새긴 비석이 {z}에 있대요. 아직 읽을 수 있을까요."] },
  merchant: { name: "행상인", seal: 0xb08020, hunt: ["수레 두 대를 잃었소. {z}의 {m} {n}마리면 길이 트일 거요.", "짐꾼들이 {m} 때문에 길을 나서질 않소. {n}마리만 잡아 주시오."], deliver: ["남쪽 도시에서 {l}을(를) 찾더군. {n}개 모아 주면 웃돈을 얹지.", "{l} {n}개, 배가 뜨기 전까지."], retrieve: ["짐꾼 {w}이(가) {z}에서 사라졌소. 사람은 몰라도 짐은 찾아야지."], survey: ["{z} 이정표 비석을 베껴 주시오. 새 장삿길을 낼 거요."] },
  lord: { name: "영주의 집사", seal: 0xa02a1a, hunt: ["영주님의 사냥터를 {m}이(가) 어지럽힌다. {n}마리를 처리하라.", "{z}의 {m} {n}마리. 성에서 값을 치른다."], deliver: ["연회에 쓸 {l} {n}개를 올려라.", "영주님 서재에 {l} {n}개를 들인다. 흠 없는 것으로."], retrieve: ["전령 {w}이(가) {z}에서 끊겼다. 봉인된 짐을 되찾아 오라."], survey: ["{z}의 경계석을 확인하고 탁본을 올려라."] },
};
const CK = Object.keys(CLIENTS);
const NAMES_P = ["하콘", "에길", "스베인", "군나르", "올리", "토르스텐", "아르네", "비다르", "라그나", "프로디", "잉그리드", "헬가", "구드룬", "시프", "라그나", "욘"];
const BOUNTY_N = ["피에 젖은", "외눈박이", "늙은", "흉터투성이", "잠들지 않는", "검은 이빨", "무덤을 파는", "천둥발"];
const BOUNTY_T = ["{z}에 {w}이(가) 나타났다. 혼자 다니며, 다가간 자는 아무도 돌아오지 못했다.", "{w}. 이 놈에게 모험가 셋이 당했다. 목을 가져오는 자에게 값을 치른다.", "밤마다 {z}에서 {w}의 울음이 들린다. 끝을 내 달라."];
const OUTLAW_T = ["{w}. 길드를 등지고 동료를 찌른 자다. {z}에 숨어 있다.", "{w}을(를) 찾는다. 산 채로 데려올 필요는 없다.", "한때 같은 잔을 나눈 자, {w}. {z}에서 길을 막고 있다."];
export const OUTLAWS = [["hm_o1", "잿빛 로크"], ["hm_o2", "쇠턱 브란"], ["hm_o3", "외눈 토르비"], ["hm_o4", "검은 에이나르"]];
// 현상수배 강적의 버릇
export const HABITS = { stalk: "등을 노린다", counter: "몰아치면 되받아친다", flee: "궁지에 몰리면 사라졌다 나타난다", rage: "피를 보면 사나워진다", call: "무리를 부른다", hide: "앞가죽이 쇠처럼 단단하다" };
const HK = Object.keys(HABITS);
// 조사 고르기: 이(가) · 을(를)
const josa = (s) => s.replace(/(\S)(이\(가\)|을\(를\))/g, (m, c, j) => {
  const k = c.charCodeAt(0) - 0xac00, b = k >= 0 && k < 11172 && k % 28 > 0;
  return c + (j === "이(가)" ? (b ? "이" : "가") : b ? "을" : "를");
});
export const fillText = (q) => josa(String(q.text ?? "").replace("{m}", q.mon ?? "").replace("{z}", q.zname ?? "").replace("{l}", q.lid ? LT.LOOT[q.lid]?.name ?? "" : "").replace("{n}", q.n).replace("{w}", q.who ?? ""));

// ── 몬스터 표 ──
const MON = {}; // id → { zid, m, zname }
for (const [zid, Z] of Object.entries(BESTIARY)) for (const list of Object.values(Z.bands)) for (const m of list) MON[m.id] = { zid, m, zname: Z.name };
export const monster = (id) => MON[id] ?? null;
export const kindOf = (q) => q.sub ?? q.kind;

// ── 저장 ──
export function state(d) {
  const g = (d.guild = d.guild ?? {});
  g.fame ??= 0, g.rank ??= 0, g.board ??= [], g.mine ??= [], g.done ??= 0, g.sorties ??= 0, g.drops ??= 0, g.seq ??= 1, g.log ??= [], g.reg ??= 0, g.last ??= {};
  g.perks ??= [], g.duelCd ??= 0, g.dg ??= [], g.flood ??= {}, g.trust ??= {}, g.st ??= {}, g.rumor ??= [], g.duelWon ??= -1;
  g.rivals?.length || (g.rivals = newRivals());
  // 저장에 남은 의뢰 중 자료에서 사라진 것은 버린다
  const ok = (q) => q && (kindOf(q) === "deliver" ? !!LT.LOOT[q.lid] : kindOf(q) === "hunt" || kindOf(q) === "bounty" ? !!MON[q.mid] : !0);
  g.board = g.board.filter(ok), g.mine = g.mine.filter(ok);
  return g;
}
// 의뢰가 나오는 구역: 등급마다 위험 단계 상한 (F 2 · E 3 · D 4 · C 5 · B부터 6). 구역 출입은 막지 않는다
export const zonesFor = (rank) => Object.keys(BESTIARY).filter((id) => {
  const z = BY_ID[id];
  if (!z || isLocked(id)) return !1;
  // 높은 등급에는 너무 쉬운 구역(두 단계 넘게 아래)은 나오지 않는다
  const t = BAL.tierOf(id), hi = BAL.RANK_TIER[rank] ?? 6;
  return t <= hi && t >= Math.min(4, hi - 2);
});
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const zval = (zid) => BAL.valueOf(BAL.stageOf(zid)); // 그 구역 보통 몬스터 하나의 전리품 값
const rmul = (r) => 1 + r * 0.35;
const monVal = (m) => BAL.killValue(m.id);

// ── 의뢰 만들기 ──
//   보상: 납품 = 판매가 ×1.6 · 토벌 = 몬스터 값 ×1.3 · 회수 = 골드 + 장비 · 조사 = 골드 + 융합석 · 현상수배 = 큰 골드 + 영웅 전리품 · 지명 = 마법
export function kindsFor(rank) {
  const K = [["deliver", 5], ["hunt", 5]];
  rank >= 1 && K.push(["retrieve", 2], ["survey", 2]);
  rank >= 3 && K.push(["bounty", 2.4], ["outlaw", 1.4]);
  rank >= 5 && K.push(["named", 1]);
  return K;
}
function wpick(list) {
  let t = list.reduce((s, x) => s + x[1], 0) * Math.random();
  for (const [k, w] of list) if ((t -= w) <= 0) return k;
  return list[0][0];
}
function body(kind, rank, zid) {
  const Z = BESTIARY[zid], all = Object.values(Z.bands).flat(), base = 5 * zval(zid);
  if (kind === "deliver") {
    const lids = all.filter((m) => !m.e || rank >= 2).flatMap((m) => LT.lootOf(m.id)).filter((l) => {
      const r = LT.LOOT[l].rar;
      return r === "common" || r === "uncommon" || (r === "rare" && rank >= 2) || (r === "epic" && rank >= 4);
    });
    if (!lids.length) return null;
    const lid = pick(lids), L = LT.LOOT[lid], n = { common: ri(4, 7 + rank), uncommon: ri(2, 4 + Math.floor(rank / 2)), rare: ri(1, 2), epic: 1 }[L.rar];
    const w = { common: 1, uncommon: 2.5, rare: 7, epic: 22 }[L.rar];
    return { lid, mid: L.mid, n, mon: L.monster, gold: Math.round(L.value * n * 1.6 + zval(zid)), fame: Math.round((6 + w * n * 1.1) * rmul(rank)), due: null };
  }
  if (kind === "hunt") {
    const m = pick(all.filter((x) => !x.e || rank >= 1)), t = m.t ?? 2;
    const n = m.e ? ri(1, 1 + Math.floor(rank / 2)) : t <= 1 ? ri(8, 12) : t >= 3 ? ri(3, 5) : ri(5, 8);
    return { mid: m.id, n, mon: m.name, gold: Math.round(monVal(m) * n * 1.3 + 2 * zval(zid)), fame: Math.round((8 + (m.e ? 12 : t * 1.2) * n) * rmul(rank)), due: 5 };
  }
  if (kind === "retrieve") return { who: pick(NAMES_P), mon: "", n: 1, gold: Math.round(base * 1.4), fame: Math.round(22 * rmul(rank)), due: 4, item: "equip", spot: Math.random() };
  if (kind === "survey") return { mon: "", n: 1, gold: Math.round(base), fame: Math.round(20 * rmul(rank)), due: 4, item: "stone", stone: 1 + Math.floor(rank / 2), spot: Math.random() };
  if (kind === "bounty") {
    const m = pick(all.filter((x) => x.e)) ?? pick(all), hs = [pick(HK)];
    rank >= 5 && hs.push(pick(HK.filter((x) => x !== hs[0])));
    return { mid: m.id, mon: m.name, who: `${pick(BOUNTY_N)} ${m.name}`, n: 1, habits: hs, gold: Math.round(monVal(m) * 5 + 15 * zval(zid)), fame: Math.round(60 * rmul(rank)), due: 6, item: "trophy", spot: Math.random(), text: pick(BOUNTY_T) };
  }
  if (kind === "outlaw") {
    const [mid, who] = pick(OUTLAWS);
    return { mid, who, mon: who, n: 1, gold: Math.round(base * 5), fame: Math.round(66 * rmul(rank)), due: 6, item: "equip", spot: Math.random(), text: pick(OUTLAW_T) };
  }
  return null;
}
export function makeQuest(g, o = {}) {
  const rank = o.rank ?? Math.max(0, ri(g.rank - 1, g.rank)), zs = zonesFor(rank);
  if (!zs.length) return null;
  for (let tries = 0; tries < 60; tries++) {
    const kind = o.kind ?? wpick(kindsFor(rank)), zid = o.zid ?? pick(zs), client = pick(CK);
    if (g.last.client === client && tries < 20) continue; // 같은 의뢰인이 연달아 나오지 않게
    let q = null, steps = null;
    if (kind === "named") {
      // 지명: 세 걸음 (앞 걸음을 보고하면 다음 걸음이 열린다). 마지막에 마법
      steps = ["survey", pick(["deliver", "hunt"]), "bounty"];
      const b = body(steps[0], rank, zid);
      q = { ...b, sub: steps[0], steps, step: 0, gold: Math.round((b.gold + 25 * zval(zid)) * 2.2), fame: Math.round(140 * rmul(rank)), due: null, item: "magic" };
    } else q = body(kind, rank, zid);
    if (!q) continue;
    const pool = CLIENTS[client][q.sub ?? kind], text = q.text ?? (pool ? pick(pool) : null);
    if (!text) continue;
    // 같은 대상 · 같은 글이 겹치지 않게
    const same = (x) => (x.kind === kind && (x.lid ?? x.mid ?? x.who) === (q.lid ?? q.mid ?? q.who) && (q.lid ?? q.mid ?? q.who)) || x.text === text;
    if ([...g.board, ...g.mine].some(same) && tries < 50) continue;
    g.last = { client };
    return { id: g.seq++, kind, rank, zid, zname: BESTIARY[zid].name, client, have: 0, tilt: Math.floor(Math.random() * 100), ...q, text };
  }
  return null;
}
// 긴급: 범람한 구역의 괴물을 아무거나 n마리
export function makeUrgent(g, zid) {
  const r = Math.max(2, g.rank);
  return { id: g.seq++, kind: "urgent", rank: Math.min(6, r), zid, zname: BESTIARY[zid].name, client: "lord", have: 0, tilt: 0, n: 18, mon: "", gold: Math.round(26 * zval(zid)), fame: Math.round(90 * rmul(r)), due: 2, text: "{z}에 던전이 터졌다. 쏟아진 괴물 {n}마리를 치워라. 성문을 닫기 전에." };
}
// 게시판 채우기 (귀환마다 drop장을 떼고 새로 붙인다)
export function refreshBoard(g, drop = 0) {
  const loose = () => g.board.filter((q) => q.kind !== "urgent");
  for (let i = 0; i < drop && loose().length; i++) g.board.splice(g.board.indexOf(pick(loose())), 1);
  for (let t = 0; g.board.length < BOARD_N && t < 60; t++) {
    const n0 = g.board.filter((q) => q.rank <= 0).length;
    addBoard(g, makeQuest(g, n0 < 3 && g.rank < 2 ? { kind: n0 % 2 ? "hunt" : "deliver", rank: 0 } : {}));
  }
}
function addBoard(g, q) {
  if (!q) return;
  const used = new Set(g.board.map((x) => x.slot));
  q.slot = [...Array(BOARD_N).keys()].find((k) => !used.has(k));
  if (q.slot == null) { g.board.splice(g.board.findIndex((x) => x.kind !== "urgent"), 1); return addBoard(g, q); }
  g.board.push(q);
}
export const trustLv = (g, who) => { const t = g.trust[who] ?? 0; return t >= 35 ? 3 : t >= 15 ? 2 : t >= 5 ? 1 : 0; };
export const addTrust = (g, who, n = 1) => (g.trust[who] = (g.trust[who] ?? 0) + n);
export const slotsOf = (g) => Math.min(6, RANK_SLOTS[g.rank] + (trustLv(g, "clerk") >= 2 ? 1 : 0));
export function accept(g, id) {
  const i = g.board.findIndex((q) => q.id === id);
  if (i < 0) return { err: "" };
  if (!g.reg) return { err: "접수대에 먼저 이름을 올려라" };
  if (g.mine.length >= slotsOf(g)) return { err: `의뢰는 ${slotsOf(g)}장까지 맡는다` };
  const [q] = g.board.splice(i, 1);
  g.mine.push(q);
  return { q };
}
// 포기: 출정 사이에 한 장까지는 그냥, 그 뒤로는 명성이 깎인다
export function giveUp(g, id) {
  const i = g.mine.findIndex((q) => q.id === id);
  if (i < 0) return 0;
  const [q] = g.mine.splice(i, 1), loss = g.drops++ > 0 ? Math.min(g.fame, Math.round(q.fame / 2)) : 0;
  g.fame -= loss;
  return loss;
}
export const isReady = (q) => q.have >= q.n;
// 처치: 토벌 · 긴급 수를 센다 (죽어도 남는다). 바뀐 의뢰 목록을 돌려준다
export function noteKill(g, mid, zid, tag) {
  const out = [];
  for (const q of g.mine) {
    if (q.have >= q.n) continue;
    const k = kindOf(q);
    if ((k === "hunt" && q.mid === mid) || (k === "urgent" && q.zid === zid) || ((k === "bounty" || k === "outlaw") && tag === q.id)) (q.have++, out.push(q));
  }
  return out;
}
// 들판에서 찾음 (회수 · 조사)
export function noteFound(g, id) {
  const q = g.mine.find((x) => x.id === id);
  if (!q || q.have >= q.n) return null;
  q.have++;
  return q;
}
export const title = (q) => { const k = kindOf(q); return q.kind === "named" ? `지명, ${k === "deliver" ? LT.LOOT[q.lid]?.name : k === "bounty" ? q.who : k === "hunt" ? q.mon : q.zname}` : k === "deliver" ? `${LT.LOOT[q.lid]?.name} 납품` : k === "hunt" ? `${q.mon} 토벌` : k === "retrieve" ? `${q.who}의 짐 회수` : k === "survey" ? `${q.zname} 비석 조사` : k === "bounty" ? q.who : k === "outlaw" ? q.who : `${q.zname} 범람`; };
export const goal = (q) => { const k = kindOf(q); return k === "deliver" ? `${q.n}개` : k === "hunt" || k === "urgent" ? `${q.n}마리` : k === "retrieve" ? "짐 하나" : k === "survey" ? "탁본 한 장" : "목 하나"; };
export function log(g, s) {
  g.log.unshift({ s, n: g.sorties });
  g.log.length > 40 && (g.log.length = 40);
}
// 보고: 보상을 돌려준다 (골드 · 명성 · 물건 종류 · 첫 의뢰면 무기 고르기). 지명은 다음 걸음으로
export function complete(g, id) {
  const i = g.mine.findIndex((q) => q.id === id);
  if (i < 0 || !isReady(g.mine[i])) return null;
  const q = g.mine[i];
  if (q.kind === "named" && q.step < q.steps.length - 1) {
    const sub = q.steps[++q.step], zid = pick(zonesFor(q.rank)), b = body(sub, q.rank, zid), keep = { gold: q.gold, fame: q.fame, item: "magic" };
    const pool = CLIENTS[q.client][sub];
    Object.assign(q, { lid: undefined, mid: undefined, who: undefined, habits: undefined }, b, keep, { sub, zid, zname: BESTIARY[zid].name, have: 0, due: null, text: b.text ?? pick(pool) });
    return { q, gold: 0, fame: 0, next: 1 };
  }
  g.mine.splice(i, 1);
  const fame = Math.round(q.fame * (trustLv(g, "clerk") >= 3 ? 1.1 : 1)), gold = Math.round(q.gold * (kindOf(q) === "deliver" ? 1 + 0.05 * trustLv(g, "appraiser") : 1));
  g.done++, (g.fame += fame);
  addTrust(g, kindOf(q) === "deliver" ? "appraiser" : "clerk", 1 + Math.floor(q.rank / 2));
  log(g, `${title(q)}, ${CLIENTS[q.client]?.name}`);
  q.kind === "urgent" && delete g.flood[q.zid];
  !g.first && ((g.first = 1), (g.pick = 1)); // 첫 무기를 고를 차례 (고를 때까지 남는다)
  return { q, gold, fame, item: q.item ?? null };
}
export const FIRST_WEAPONS = ["W01", "W05", "W03"]; // 장검 · 창 · 쌍단검
export const nextNeed = (g) => (g.rank >= 6 ? null : RANK_FAME[g.rank + 1]);
export const canRise = (g) => g.rank < 6 && g.fame >= RANK_FAME[g.rank + 1];
// ── 승급 결투 ──
export const EXAM = ["hm_e", "hm_d", "hm_c", "hm_b", "hm_a", "hm_s"]; // 다음 등급(E~S)의 시험관
export const EXAM_NAME = ["방패잡이 올라프", "창잡이 시그룬", "쌍검 베르트", "큰 도끼 하콘", "마법 검사 이솔데", "길드장 그림발드"];
export const EXAM_HP = [330, 460, 650, 900, 1250, 1750], EXAM_ATK = [13, 16, 19, 23, 28, 34];
export function duelEnd(g, win) {
  if (win) (g.duelWon = g.rank, log(g, `${EXAM_NAME[g.rank]}에게 이김`), addTrust(g, "trainer", 3));
  else (g.duelCd = 2, log(g, `${EXAM_NAME[g.rank]}에게 짐`), addTrust(g, "trainer", 1));
}
// 이긴 뒤 패시브를 고르면 등급이 오른다
export function rise(g, branch) {
  if (g.duelWon !== g.rank || g.rank >= 6) return !1;
  g.perks[g.rank] = branch;
  g.rank++, (g.duelWon = -1);
  log(g, `${RANKS[g.rank]}급 ${PLATE[g.rank]} 명패를 받음`);
  refreshBoard(g, 6);
  return !0;
}
export const respecCost = (g, i) => Math.round(400 * (i + 1) * (i + 1) * (1 - 0.2 * trustLv(g, "trainer")));

// ── 던전 ── {zid, rank, left 남은 출정, sealed, up 실제로는 한 등급 위험, done}
export const DG_STONE = [0, 0, 160, 300, 560, 980, 1700];
export const dgOpen = (g) => g.dg.filter((d) => !d.done);
export const dgAt = (g, zid) => dgOpen(g).find((d) => d.zid === zid) ?? null;
export function openDungeon(g, zid) {
  const used = new Set(g.dg.map((d) => d.zid)), zs = zonesFor(Math.max(1, g.rank)).filter((z) => !used.has(z) && !g.flood[z]);
  const z = zid ?? pick(zs);
  if (!z || used.has(z)) return null;
  const rank = ri(...BAL.DG_RANK(BAL.tierOf(z)));
  const d = { zid: z, zname: BESTIARY[z].name, rank, left: ri(3, 5), sealed: rank >= 5 && Math.random() < 0.35 ? 1 : 0, up: Math.random() < 0.1 ? 1 : 0, done: 0 };
  g.dg.push(d);
  return d;
}
// 들어갈 수 있는가: D급부터, 보고된 등급보다 한 단계 아래까지
export const dgCan = (g, d) => g.reg && g.rank >= 2 && g.rank >= d.rank - 1;
export function dgClear(g, zid) {
  const d = dgAt(g, zid);
  if (!d) return null;
  d.done = 1;
  g.fame += Math.round(50 * rmul(d.rank));
  g.st.dg = (g.st.dg ?? 0) + 1;
  log(g, `${d.zname} 던전 공략`);
  return d;
}
// ── 경쟁 모험가 ──
const RIVAL_POOL = ["하랄드", "리프", "토르켈", "아스트리드", "오둔", "시게르", "비에른", "에리카", "할프단", "스벤야", "로키르", "달라"];
const newRivals = () => RIVAL_POOL.slice(0, 6).map((name, i) => ({ name, look: i, fame: [40, 180, 420, 1100, 2600, 5200][i], dead: 0 }));
const rankOfFame = (f) => RANK_FAME.reduce((r, x, i) => (f >= x ? i : r), 0);
export const rivalRank = (r) => rankOfFame(r.fame);
function stepRivals(g) {
  for (const r of g.rivals) {
    if (r.dead) { r.dead++; continue; }
    r.fame += Math.round((8 + Math.random() * 34) * rmul(rivalRank(r)));
    if (Math.random() < 0.016) (r.dead = 1), (g.fallen = [...(g.fallen ?? []), { name: r.name, rank: rivalRank(r), n: g.sorties }].slice(-14)), log(g, `${r.name}의 명패가 검게 칠해짐`);
  }
  // 죽은 자리는 세 출정 뒤 새 얼굴이 채운다
  for (const r of g.rivals) if (r.dead > 3) { const used = new Set(g.rivals.map((x) => x.name)), nm = RIVAL_POOL.find((n) => !used.has(n)); nm && Object.assign(r, { name: nm, fame: Math.round(Math.random() * 120), dead: 0 }); }
}
export const ladder = (g, me) => [...g.rivals.filter((r) => !r.dead).map((r) => ({ name: r.name, fame: r.fame, rank: rivalRank(r) })), { name: me, fame: g.fame, rank: g.rank, me: 1 }].sort((a, b) => b.fame - a.fame);

// ── 소문 · 내기 ──
export const RUMORS = [["chest", "황금 상자", 120, "어느 구역에 주인 없는 황금 상자가 묻혀 있다더군."], ["dungeon", "새 던전", 160, "아직 전령도 모르는 굴이 열렸다네."], ["weak", "강적의 약점", 90, "그 놈이 어디가 아픈지 아는 사람이 있지."]];
export function buyRumor(g, k) {
  if (k === "chest") { const zid = pick(zonesFor(Math.max(1, g.rank))); g.rumor.push({ k, zid, zname: BESTIARY[zid].name, spot: Math.random() }); return `“${BESTIARY[zid].name}. 깊숙한 데를 뒤져 보게.”`; }
  if (k === "dungeon") { const d = openDungeon(g); return d ? `“${d.zname}일세. 남보다 먼저 가게.”` : null; }
  const q = g.mine.find((x) => (kindOf(x) === "bounty" || kindOf(x) === "outlaw") && !x.weak);
  if (!q) return null;
  q.weak = 1;
  return `“${q.who}? 옆구리가 비어 있지. 그쪽을 노리게.”`;
}
export const BETS = [["clean", "맞지 않고 정예 하나", 60], ["kills", "한 출정에 서른 마리", 120], ["chest", "상자 셋 열고 귀환", 200]];
export function placeBet(g, k) {
  const b = BETS.find((x) => x[0] === k);
  if (!b || g.bet) return !1;
  g.bet = { k, stake: b[2], name: b[1], have: 0, n: k === "clean" ? 1 : k === "kills" ? 30 : 3 };
  return !0;
}
// ── 별칭 (C급부터): 싸우는 방식을 보고 음유시인이 붙인다 ──
const NICKS = [["fist", "맨손의 곰"], ["dodge", "그림자를 밟는 자"], ["elite", "거인을 눕힌 자"], ["magic", "푸른 불꽃"], ["crit", "붉은 칼끝"], ["dg", "굴을 닫는 자"]];
export function nickOf(g) {
  if (g.rank < 3) return null;
  const w = { fist: 1.4, dodge: 1.2, elite: 1.6, magic: 1, crit: 0.35, dg: 14 };
  const top = NICKS.map(([k, n]) => [(g.st[k] ?? 0) * w[k], n]).sort((a, b) => b[0] - a[0])[0];
  return top[0] >= 20 ? top[1] : null;
}
// ── 탐험 끝 ── o: { safe, items: 잃은 물건 열쇠들, zid 죽은 구역 }
export function endSortie(g, o = {}) {
  g.sorties++, (g.drops = 0), g.duelCd > 0 && g.duelCd--;
  const lost = [], news = [];
  for (const q of g.mine) if (q.due != null && !isReady(q) && --q.due <= 0) lost.push(q);
  for (const q of lost) (g.mine.splice(g.mine.indexOf(q), 1), (g.fame = Math.max(0, g.fame - Math.round(q.fame / 2))), log(g, `기한을 넘김, ${title(q)}`));
  // 던전: 남은 출정이 다하면 범람 (3번 동안) + 긴급 의뢰
  for (const z of Object.keys(g.flood)) --g.flood[z] <= 0 && delete g.flood[z];
  for (const d of dgOpen(g)) if (--d.left <= 0) { d.done = 2; g.flood[d.zid] = 3; news.push(d.zname); log(g, `${d.zname} 던전 범람`); g.rank >= 4 && addBoard(g, makeUrgent(g, d.zid)); }
  g.dg = g.dg.filter((d) => !d.done);
  if (g.reg && g.rank >= 1) for (let k = dgOpen(g).length; k < 3; k++) Math.random() < 0.45 && openDungeon(g);
  g.board.length ? refreshBoard(g, 3 + Math.round(Math.random())) : refreshBoard(g);
  stepRivals(g);
  // 죽은 자리의 짐 30%: 두 출정 안에 되찾을 수 있다
  if (g.pack && --g.pack.left <= 0) g.pack = null;
  if (o.safe === !1 && o.items?.length && o.zid) {
    const keep = o.items.filter(() => Math.random() < 0.3);
    keep.length || keep.push(pick(o.items));
    g.pack = { zid: o.zid, zname: BESTIARY[o.zid]?.name ?? "", items: keep.slice(0, 12), left: 2, spot: Math.random() };
  }
  g.rumor = g.rumor.filter((r) => !r.done).slice(-4);
  return { lost, news };
}
