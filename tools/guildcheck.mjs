// 길드 의뢰 전수 검사: 의뢰가 가리키는 몬스터·전리품이 그 구역에 실제로 있는지, 글 틀이 다 채워지는지
//   node --import ./tools/json-hook.mjs tools/guildcheck.mjs
import * as G from "../src/forge/guild.js";
import * as LT from "../src/forge/loot.js";
import { BY_ID, isLocked } from "../src/forge/zones.js";
const g0 = G.state({});
G.refreshBoard(g0);
for (const q of g0.board) console.log(q.slot, G.RANKS[q.rank], G.title(q), `${q.gold}G`, `명성 ${q.fame}`, "|", G.fillText(q));
for (let r = 0; r < 7; r++) {
  let bad = 0, none = 0, gold = 0, fame = 0, N = 4000;
  for (let i = 0; i < N; i++) {
    const s = G.state({});
    s.rank = r;
    const q = G.makeQuest(s);
    if (!q) { none++; continue; }
    gold += q.gold, fame += q.fame;
    const mon = G.monster(q.mid);
    ((q.mid && !/^hm_/.test(q.mid) && mon?.zid !== q.zid) || isLocked(q.zid) || !BY_ID[q.zid] || (G.kindOf(q) === "deliver" && !LT.lootOf(q.mid).includes(q.lid)) || /[{}]|NaN|\(가\)|\(를\)|undefined/.test(G.fillText(q))) && bad++;
  }
  console.log(G.RANKS[r], "구역", G.zonesFor(r).length, "잘못", bad, "못 만듦", none, "평균", Math.round(gold / N) + "G", "명성", Math.round(fame / N));
}
// 흐름: 등록 → 수락 → 토벌 → 보고 → 기한
const d = {}, g = G.state(d);
G.refreshBoard(g);
const A = (c, m) => c || console.log("FAIL", m);
A(G.accept(g, g.board[0].id).err, "등록 전 수락 막힘");
g.reg = 1;
const h = g.board.find((q) => q.kind === "hunt");
A(G.accept(g, h.id).q, "수락");
for (let i = 0; i < h.n + 3; i++) G.noteKill(g, h.mid);
A(h.have === h.n && G.isReady(h), "토벌 집계");
A(G.complete(g, h.id)?.gold === h.gold && g.pick === 1 && g.mine.length === 0, "보고");
const h2 = g.board.find((q) => q.kind === "hunt");
G.accept(g, h2.id);
g.fame = 100;
for (let i = 0; i < 5; i++) G.endSortie(g);
A(g.mine.length === 0 && g.fame < 100, "기한 넘김");
A(g.board.length === G.BOARD_N && new Set(g.board.map((q) => q.slot)).size === G.BOARD_N, "게시판 자리 겹침 없음");
G.state(JSON.parse(JSON.stringify(d)));
console.log("흐름 검사 끝");
