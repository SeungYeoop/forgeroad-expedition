// 모험가 길드 (2026-11-30) — 등급 · 명성 · 의뢰 (그림 없음: 자료와 규칙만)
//   저장: d.guild = { reg, fame, rank, board:[의뢰], mine:[의뢰], done, sorties, drops, first, pick, log:[…] }
//   기한은 현실 시간이 아니라 출정 횟수. 탐험이 끝날 때(endSortie) 한 칸씩 준다
//   죽어도 의뢰와 토벌 수는 남는다 (가방 물건만 잃는다)
import { BESTIARY } from "./bestiary.js";
import { BY_ID, isLocked } from "./zones.js";
import * as LT from "./loot.js";

export const RANKS = ["F", "E", "D", "C", "B", "A", "S"];
export const RANK_FAME = [0, 100, 350, 900, 2000, 4500, 10000];
export const RANK_SLOTS = [2, 2, 3, 4, 4, 5, 6];
export const PLATE = ["나무", "구리", "쇠", "강철", "은", "금", "흑철"];
export const PLATE_COL = [0x9a6c44, 0xc87a48, 0x8a8880, 0xa8b4c0, 0xe0e4ec, 0xf0c850, 0x4a4454];
export const KIND_KO = { deliver: "납품", hunt: "토벌" };
export const BOARD_N = 10;

// ── 의뢰인 · 사연 틀 ── {m} 몬스터 · {z} 구역 · {l} 전리품 · {n} 수
export const CLIENTS = {
  farmer: { name: "농부", seal: 0x7a5a2a, hunt: ["{z} 밭을 {m} 놈들이 다 파헤쳤소. {n}마리만 줄여 주시오.", "송아지를 {m}에게 잃었소. 겨울이 오기 전에 {n}마리를 부탁하오.", "{z} 길로는 장에도 못 가오. {m} {n}마리를 치워 주시오."], deliver: ["허수아비에 매달 {l} {n}개가 필요하오. 냄새를 맡으면 놈들이 안 온다오.", "{l} {n}개면 올해 울타리를 고칠 수 있소."] },
  herbalist: { name: "약제사", seal: 0x3a7a4a, hunt: ["약초밭에 {m}이(가) 눌러앉았습니다. {n}마리만 쫓아 주세요.", "{z}의 샘이 더러워졌어요. {m} {n}마리 때문입니다."], deliver: ["열병 약에 {l} {n}개가 들어갑니다. 아픈 아이가 셋이에요.", "{l} {n}개를 갈아 연고를 만들려 합니다. 상한 것은 받지 않아요.", "새 약을 시험하려면 {l} {n}개가 있어야 합니다."] },
  smith: { name: "대장장이", seal: 0x8a3a2a, hunt: ["숯 나르는 길목을 {m}이(가) 막고 있네. {n}마리만 때려눕혀 주게.", "{m} 가죽이 얼마나 질긴지 봐야겠어. {n}마리쯤 잡아 보게."], deliver: ["칼자루에 감을 {l} {n}개를 구하네. 좋은 놈으로.", "담금질에 {l} {n}개가 필요해. 값은 넉넉히 치르지."] },
  monk: { name: "수도사", seal: 0x4a4a8a, hunt: ["{z}의 순례길에 {m}이(가) 나타납니다. {n}마리를 잠재워 주십시오.", "밤마다 {m} 우는 소리에 기도가 끊깁니다. {n}마리를 부탁드립니다."], deliver: ["필사본 물감에 {l} {n}개를 씁니다.", "제단에 올릴 {l} {n}개를 모아 주십시오. 축복이 있기를."] },
  widow: { name: "과부", seal: 0x6a3a5a, hunt: ["남편은 {z}에서 {m}에게 당했어요. {n}마리… 그 이상은 바라지 않아요.", "그이의 무덤가에 {m}이(가) 어슬렁거려요. {n}마리만 치워 주세요."], deliver: ["그이가 모으던 {l} {n}개를 마저 채워 주고 싶어요."] },
  merchant: { name: "행상인", seal: 0xb08020, hunt: ["수레 두 대를 잃었소. {z}의 {m} {n}마리면 길이 트일 거요.", "짐꾼들이 {m} 때문에 길을 나서질 않소. {n}마리만 잡아 주시오."], deliver: ["남쪽 도시에서 {l}을(를) 찾더군. {n}개 모아 주면 웃돈을 얹지.", "{l} {n}개, 배가 뜨기 전까지."] },
  lord: { name: "영주의 집사", seal: 0xa02a1a, hunt: ["영주님의 사냥터를 {m}이(가) 어지럽힌다. {n}마리를 처리하라.", "{z}의 {m} {n}마리. 성에서 값을 치른다."], deliver: ["연회에 쓸 {l} {n}개를 올려라.", "영주님 서재에 {l} {n}개를 들인다. 흠 없는 것으로."] },
};
const CK = Object.keys(CLIENTS);
// 조사 고르기: 이(가) · 을(를)
const josa = (s) => s.replace(/(\S)(이\(가\)|을\(를\))/g, (m, c, j) => {
  const k = c.charCodeAt(0) - 0xac00, b = k >= 0 && k < 11172 && k % 28 > 0;
  return c + (j === "이(가)" ? (b ? "이" : "가") : b ? "을" : "를");
});
export const fillText = (q) => josa(q.text.replace("{m}", q.mon).replace("{z}", q.zname).replace("{l}", q.lid ? LT.LOOT[q.lid]?.name ?? "" : "").replace("{n}", q.n));

// ── 몬스터 표 ──
const MON = {}; // id → { zid, m, zname }
for (const [zid, Z] of Object.entries(BESTIARY)) for (const list of Object.values(Z.bands)) for (const m of list) MON[m.id] = { zid, m, zname: Z.name };
export const monster = (id) => MON[id] ?? null;

// ── 저장 ──
export function state(d) {
  const g = (d.guild = d.guild ?? {});
  g.fame ??= 0, g.rank ??= 0, g.board ??= [], g.mine ??= [], g.done ??= 0, g.sorties ??= 0, g.drops ??= 0, g.seq ??= 1, g.log ??= [], g.reg ??= 0, g.last ??= {}, g.kills ??= 0;
  // 저장에 남은 의뢰 중 자료에서 사라진 것은 버린다
  const ok = (q) => q && (q.kind === "deliver" ? !!LT.LOOT[q.lid] : !!MON[q.mid]);
  g.board = g.board.filter(ok), g.mine = g.mine.filter(ok);
  return g;
}
// 의뢰가 나오는 구역: F는 거점 이웃, E부터 고리 1 전부, D부터 고리 2 (구역 출입은 막지 않는다)
export const zonesFor = (rank) => Object.keys(BESTIARY).filter((id) => {
  const z = BY_ID[id];
  if (!z || isLocked(id)) return !1;
  return z.ring <= 1 ? rank > 0 || Math.abs(z.x) + Math.abs(z.y) === 1 : rank >= 2;
});
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// ── 의뢰 만들기 ──
//   보상: 납품 = 판매가 ×1.6 + 명성 · 토벌 = 몬스터 세기 값 기준 골드 + 명성
export function makeQuest(g, o = {}) {
  const rank = o.rank ?? Math.max(0, ri(g.rank - 1, g.rank)), zs = zonesFor(rank);
  if (!zs.length) return null;
  for (let tries = 0; tries < 60; tries++) {
    const kind = o.kind ?? (Math.random() < 0.52 ? "deliver" : "hunt"), zid = pick(zs), Z = BESTIARY[zid];
    const all = Object.values(Z.bands).flat(), client = pick(CK);
    if (g.last.client === client && tries < 20) continue; // 같은 의뢰인이 연달아 나오지 않게
    let q = null;
    if (kind === "deliver") {
      const lids = all.filter((m) => !m.e || rank >= 2).flatMap((m) => LT.lootOf(m.id)).filter((l) => {
        const r = LT.LOOT[l].rar;
        return r === "common" || r === "uncommon" || (r === "rare" && rank >= 2) || (r === "epic" && rank >= 4);
      });
      if (!lids.length) continue;
      const lid = pick(lids), L = LT.LOOT[lid], n = { common: ri(4, 7 + rank), uncommon: ri(2, 4 + Math.floor(rank / 2)), rare: ri(1, 2), epic: 1 }[L.rar];
      const w = { common: 1, uncommon: 2.5, rare: 7, epic: 22 }[L.rar];
      q = { kind, lid, mid: L.mid, n, mon: L.monster, gold: Math.round(L.value * n * 1.6 + 6), fame: Math.round((6 + w * n * 1.1) * (1 + rank * 0.35)), due: null };
    } else {
      const m = pick(all.filter((x) => !x.e || rank >= 1)), t = m.t ?? 2;
      const n = m.e ? ri(1, 1 + Math.floor(rank / 2)) : t <= 1 ? ri(8, 12) : t >= 3 ? ri(3, 5) : ri(5, 8);
      const val = (2 + 2 * t) * (m.e ? 5 : 1) * (1 + 0.4 * (BY_ID[zid]?.lvl ?? 0));
      q = { kind, mid: m.id, n, mon: m.name, gold: Math.round(val * n * 1.3 + 10), fame: Math.round((8 + (m.e ? 12 : t * 1.2) * n) * (1 + rank * 0.35)), due: 5 };
    }
    const pool = CLIENTS[client][kind], text = pool[Math.floor(Math.random() * pool.length)];
    // 같은 대상 · 같은 글이 겹치지 않게
    if ([...g.board, ...g.mine].some((x) => (x.kind === q.kind && (x.lid ?? x.mid) === (q.lid ?? q.mid)) || x.text === text)) continue;
    g.last = { client };
    return { id: g.seq++, rank, zid, zname: Z.name, client, text, have: 0, tilt: Math.floor(Math.random() * 100), ...q };
  }
  return null;
}
// 게시판 채우기 (귀환마다 drop장을 떼고 새로 붙인다)
export function refreshBoard(g, drop = 0) {
  for (let i = 0; i < drop && g.board.length; i++) g.board.splice(Math.floor(Math.random() * g.board.length), 1);
  for (let t = 0; g.board.length < BOARD_N && t < 60; t++) {
    const q = makeQuest(g, g.board.length < 3 ? { kind: g.board.length % 2 ? "hunt" : "deliver", rank: 0 } : {});
    if (!q) continue;
    const used = new Set(g.board.map((x) => x.slot));
    q.slot = [...Array(BOARD_N).keys()].find((k) => !used.has(k)) ?? 0;
    g.board.push(q);
  }
}
export const slotsOf = (g) => RANK_SLOTS[g.rank];
export function accept(g, id) {
  const i = g.board.findIndex((q) => q.id === id);
  if (i < 0) return { err: "" };
  if (!g.reg) return { err: "접수대에 먼저 이름을 올려라" };
  if (g.mine.length >= slotsOf(g)) return { err: `${RANKS[g.rank]}급은 의뢰를 ${slotsOf(g)}장까지 맡는다` };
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
// 처치: 토벌 수를 센다 (죽어도 남는다). 바뀐 의뢰 목록을 돌려준다
export function noteKill(g, mid) {
  const out = [];
  for (const q of g.mine) if (q.kind === "hunt" && q.mid === mid && q.have < q.n) (q.have++, out.push(q));
  return out;
}
// 탐험 끝
export function endSortie(g) {
  g.sorties++, (g.drops = 0);
  const lost = [];
  for (const q of g.mine) if (q.due != null && !isReady(q) && --q.due <= 0) lost.push(q);
  for (const q of lost) (g.mine.splice(g.mine.indexOf(q), 1), (g.fame = Math.max(0, g.fame - Math.round(q.fame / 2))), log(g, `기한을 넘김, ${title(q)}`));
  g.board.length ? refreshBoard(g, 3 + Math.round(Math.random())) : refreshBoard(g);
  return lost;
}
export const title = (q) => (q.kind === "deliver" ? `${LT.LOOT[q.lid]?.name} 납품` : `${q.mon} 토벌`);
export function log(g, s) {
  g.log.unshift({ s, n: g.sorties });
  g.log.length > 40 && (g.log.length = 40);
}
// 보고: 보상을 돌려준다 (골드 · 명성 · 첫 의뢰면 무기 고르기)
export function complete(g, id) {
  const i = g.mine.findIndex((q) => q.id === id);
  if (i < 0 || !isReady(g.mine[i])) return null;
  const [q] = g.mine.splice(i, 1);
  g.done++, (g.fame += q.fame);
  log(g, `${title(q)}, ${CLIENTS[q.client]?.name}`);
  !g.first && ((g.first = 1), (g.pick = 1)); // 첫 무기를 고를 차례 (고를 때까지 남는다)
  return { q, gold: q.gold, fame: q.fame };
}
export const FIRST_WEAPONS = ["W01", "W05", "W03"]; // 장검 · 창 · 쌍단검
export const nextNeed = (g) => (g.rank >= 6 ? null : RANK_FAME[g.rank + 1]);
export const canRise = (g) => g.rank < 6 && g.fame >= RANK_FAME[g.rank + 1];
