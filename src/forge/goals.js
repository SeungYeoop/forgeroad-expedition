// 다음 목표 한 줄 (2026-12-10): 왼쪽 위 퀘스트 창 맨 위. 지금 해야 할 일 하나를 길드 상태에서 고른다 (위에서 처음 맞는 것)
//   돌려줌 { id, text, at } — at = 가야 할 곳 (desk 접수대 · board 의뢰 게시판 · yard 승급장 · null 없음)
//   장비 티어 목표("T○ 장비 마련")는 티어가 생기는 2단계에서 넣는다
import * as GU from "./guild.js";

export function nextGoal(d) {
  const g = GU.state(d);
  if (!g.reg) return { id: "reg", text: "모험가 길드 등록", at: "desk" };
  if (g.pick) return { id: "pick", text: "길드 창고에서 무기 고르기", at: "desk" };
  const ready = g.mine.find(GU.isReady);
  if (ready) return { id: "report", text: "길드에 의뢰 보고", at: GU.kindOf(ready) === "deliver" ? "appraise" : "desk" };
  if (g.rank < 6 && g.duelWon === g.rank) return { id: "scroll", text: "승급장에서 두루마리 고르기", at: "yard" };
  if (GU.canRise(g)) return g.duelCd > 0 ? { id: "duelwait", text: `승급 결투까지 출정 ${g.duelCd}번`, at: null } : { id: "duel", text: `승급장 결투 · ${GU.RANKS[g.rank + 1]}급 시험`, at: "yard" };
  if (!g.mine.length) return { id: "board", text: "의뢰 게시판에서 의뢰 받기", at: "board" };
  const need = GU.nextNeed(g);
  if (need == null) return { id: "top", text: `${GU.RANKS[g.rank]}급 · 명성 ${g.fame}`, at: null };
  return { id: "fame", text: `명성 ${g.fame}/${need} · 다음 ${GU.RANKS[g.rank + 1]}급`, at: null };
}
// 길드 홀 안 자리 이름 (guildhall.js 시설 id)
export const HALL_SPOT = { desk: "guildDesk", board: "guildBoard", yard: "guildYard", appraise: "guildAppraise" };
export const SPOT_NAME = { desk: "접수대", board: "의뢰 게시판", yard: "승급장", appraise: "감정대" };
