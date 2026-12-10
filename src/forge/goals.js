// 다음 목표 한 줄 (2026-12-10): 왼쪽 위 퀘스트 창 맨 위. 지금 해야 할 일 하나를 길드 상태에서 고른다 (위에서 처음 맞는 것)
//   돌려줌 { id, text, at } — at = 가야 할 곳 (desk 접수대 · board 의뢰 게시판 · yard 승급장 · null 없음)
//   장비 티어 목표: 낀 무기 · 방어구 티어 < 지금 등급의 의뢰 구역 단계(balance.js RANK_TIER) - 1 이면 → 대장간 · 갑옷 공방
//   at이 거점 시설 id(forge · armory)면 홀에서는 거점 쪽 출구, 거점에서는 그 건물을 가리킨다
import * as GU from "./guild.js";
import * as BAL from "./balance.js";

export function nextGoal(d) {
  const g = GU.state(d);
  if (!g.reg) return { id: "reg", text: "모험가 길드 등록", at: "desk" };
  if (g.pick) return { id: "pick", text: "길드 창고에서 무기 고르기", at: "desk" };
  const ready = g.mine.find(GU.isReady);
  if (ready) return { id: "report", text: "길드에 의뢰 보고", at: GU.kindOf(ready) === "deliver" ? "appraise" : "desk" };
  if (g.rank < 6 && g.duelWon === g.rank) return { id: "scroll", text: "승급장에서 두루마리 고르기", at: "yard" };
  if (GU.canRise(g)) return g.duelCd > 0 ? { id: "duelwait", text: `승급 결투까지 출정 ${g.duelCd}번`, at: null } : { id: "duel", text: `승급장 결투 · ${GU.RANKS[g.rank + 1]}급 시험`, at: "yard" };
  const want = BAL.RANK_TIER[g.rank] ?? 2, eq = d?.equip ?? {};
  for (const [slot, at, nm] of [["weapon", "forge", "무기"], ["armor", "armory", "방어구"]]) {
    const t = eq[slot]?.grade ?? 0;
    // T1(처음 장비)은 목표로 세우지 않는다 — 돈 없는 새 모험가가 의뢰 받기 전에 막히지 않게
    if (want - 1 >= 2 && t < want - 1) return { id: "gear_" + slot, text: `티어 ${BAL.TIER_ROMAN[want - 1]} ${nm} 마련`, at };
  }
  if (!g.mine.length) return { id: "board", text: "의뢰 게시판에서 의뢰 받기", at: "board" };
  const need = GU.nextNeed(g);
  if (need == null) return { id: "top", text: `${GU.RANKS[g.rank]}급 · 명성 ${g.fame}`, at: null };
  return { id: "fame", text: `명성 ${g.fame}/${need} · 다음 ${GU.RANKS[g.rank + 1]}급`, at: null };
}
// 길드 홀 안 자리 이름 (guildhall.js 시설 id)
export const HALL_SPOT = { desk: "guildDesk", board: "guildBoard", yard: "guildYard", appraise: "guildAppraise" };
export const SPOT_NAME = { desk: "접수대", board: "의뢰 게시판", yard: "승급장", appraise: "감정대" };
// 거점 시설 목표 (hub4.js 시설 id → 이름)
export const HUB_SPOT = { forge: "대장간", armory: "갑옷 공방" };
