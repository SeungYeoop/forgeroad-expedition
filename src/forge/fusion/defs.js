// 융합 대개편(5단계) 조합 정의 — 이름 · 설명 · 그림 방식 · 동작 이름 (엔진 독립: 노드에서도 열린다)
//   키 = "바탕id+혼id" (순서 상관없이 찾는다). 바탕 = 몸과 쓰임새가 남는 쪽, 혼 = 바탕의 동작을 바꾸는 쪽
//   art: 그림 생성 방식 (fusion/art.js) · beh: 동작 (fusion/run.js) — 설명은 "덧붙이기" 문형(N타에 · 맞으면 발사)을 쓰지 않는다
import { SOUL_INFO, WEAPON_INFO } from "./soulinfo.js";
import { WMBOOK } from "./wmbook.js";
import { SMBOOK } from "./sm.js";
import { AMBOOK } from "./am.js";
import { SSBOOK } from "./ssbook.js";
import { AABOOK } from "./aabook.js";
import { WW_FORM } from "./wwform.js";

export const FUSE_DEFS = {
  // ── 견본 6종 (5-5 ②) ──
  "W01+M01": {
    name: "화구 참도",
    desc: "칼날에 화염구가 깃든다. 베인 자리에 불씨가 박혀 부풀었다가 한 박자 늦게 터지고, 같은 적을 연달아 베면 불씨가 겹쳐 더 크게 터진다. 특수: 칼끝에 불덩이를 키워 쳐 날린다 — 날아가며 커지고, 지나는 길의 불씨 상처를 함께 터뜨린다",
    art: { mat: "molten", flames: 1, gem: "O" },
    beh: "emberBlade",
  },
  "W05+M11": {
    name: "뇌전 꿰창",
    desc: "창끝이 번개가 된다. 적을 꿰뚫은 찌르기가 끝나지 않고 번개처럼 꺾여 가까운 다음 적에게 옮겨 붙는다(튈수록 약해짐). 특수: 내리꽂는 순간 몸째 번개가 되어 적 사이를 튀며 찌르고, 지나온 번개 길이 한 번 더 터진다",
    art: { mat: "lightning", bolts: 1, coil: 1 },
    beh: "chainSpear",
  },
  "W07+M07": {
    name: "서리 성벽 망치",
    desc: "망치에 서리가 서려 맞은 적이 둔해진다. 특수: 내려찍으면 앞으로 얼음 기둥이 줄지어 솟아 적과 투사체를 막는 성벽이 된다(4초). 그 기둥을 망치로 치면 부서져 얼음 파편이 앞으로 쏟아진다",
    art: { mat: "frost", icicles: 1, crystals: 1 },
    beh: "iceWall",
  },
  "S01+M14": {
    name: "태풍의 눈",
    desc: "도는 몸이 회오리의 눈이 된다. 회전하는 동안 둘레의 적을 끌어당겨 주위를 돌게 하며 베고, 마지막 회전에 모두를 하늘로 날려 보낸다",
    art: { skill: "vortex" },
    beh: "eyeOfStorm",
  },
  "A03+A09": {
    name: "가시 판금",
    desc: "판금의 판마다 가시가 숨어 있다. 막는 순간 판이 일어서 가시가 되어 때린 적을 찌르고 밀어내며, 날아온 투사체는 튕겨 돌려보낸다. 막지 않을 때도 세게 맞으면 가끔 가시가 솟는다",
    art: { armor: "spikes" },
    beh: "spikePlate",
  },
  "M01+M05": {
    name: "증기 관통창",
    desc: "얼음 창이 불덩이를 꿰뚫고 날아가 닿는 순간 끓어 터지며 뜨거운 증기를 뿜는다",
    art: { magic: "steamLance" },
    beh: null, // 동작은 지금 마법+마법 주문(spells.js) 그대로 — 그림만 새로
  },
};
// ── 무기 + 마법 (WM) 512쌍: 바탕 무기 18 × 혼 마법 34 — 혼마다 성질 한 벌(fusion/souls.js), 손본 조합(위)은 그대로 ──
//   이름 = 혼 앞말 + 무기 뒷말 (조합마다 고정) · 설명 = 좌클릭 성질 + 우클릭 특수가 바뀐 모습
const hn = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
for (const [w, Wi] of Object.entries(WEAPON_INFO)) for (const [m, Si] of Object.entries(SOUL_INFO)) {
  const key = `${w}+${m}`;
  if (FUSE_DEFS[key]) continue;
  const h = hn(key);
  const B = WMBOOK[key];
  FUSE_DEFS[key] = B ? { name: B.n, desc: B.d, art: Si.art, beh: "book" } : { name: `${Si.nm[h % Si.nm.length]} ${Wi.nn[(h >>> 3) % Wi.nn.length]}`, desc: `${Si.lt}. 특수 「${Wi.sp}」: ${Si.bg}`, art: Si.art, beh: "book" };
}
// ── 무기 + 무기 융합 형태 (fusion/wwform.js): 새 그림 · 새 동작 · 새 특수 — 혼 덧붙이기 동작(beh) 없음 ──
for (const [key, F] of Object.entries(WW_FORM)) FUSE_DEFS[key] = { name: F.name, desc: F.desc, art: { form: 1 }, beh: null };
// ── 무기 + 무기 (WW) 153쌍 · 무기 + 스킬 (WS) 432쌍: 조합책(fusion/ww.js · ws.js)에 있는 나머지 쌍 ──
for (const [key, B] of Object.entries(WMBOOK)) { const soul = key.split("+")[1]; FUSE_DEFS[key] ??= { name: B.n, desc: B.d, art: /^(W\d\d|B01|B10)$/.test(soul) ? { ww: soul } : {}, beh: "book" }; } // 무기+무기 그림: 바탕 머리 + 혼 손잡이 (fusion/art.js spliceWW)
// ── 스킬 + 마법 (SM) 816쌍: 스킬 동작이 지나는 자리마다 그 마법 (fusion/sm.js · smagic.js runSM) — beh 없음(스킬 동작표에 없는 이름) ──
for (const [key, B] of Object.entries(SMBOOK)) FUSE_DEFS[key] ??= { name: B.n, desc: B.d, art: { sm: key.split("+")[1] }, beh: "smbook" };
// ── 방어구 + 마법 (AM) 782쌍: 방어구 쓰임새대로 그 마법 (fusion/am.js · run.js fzHurt · fzDash) ──
for (const [key, B] of Object.entries(AMBOOK)) FUSE_DEFS[key] ??= { name: B.n, desc: B.d, art: { am: B.mag }, beh: "ambook" };
// ── 스킬 + 스킬 (SS) 300쌍: 한 기술의 동작이 다른 기술이 내놓는 것을 직접 다룸 (fusion/ss*.js · skills.js skillOf) ──
for (const [key, B] of Object.entries(SSBOOK)) FUSE_DEFS[key] ??= { name: B.n, desc: B.d, art: { ss: key.split("+")[1] }, beh: "ssbook" };
// ── 방어구 + 방어구 (AA) 275쌍: 한 방어구의 순간에 다른 방어구가 내놓는 것 (fusion/aa*.js · run.js fzArmor) — 판금+가시 방패 견본은 위 그대로 ──
for (const [key, B] of Object.entries(AABOOK)) FUSE_DEFS[key] ??= { name: B.n, desc: B.d, art: { aa: key.split("+")[1] }, beh: "aabook" };
export const fuseKey = (a, b) => (FUSE_DEFS[`${a}+${b}`] ? `${a}+${b}` : FUSE_DEFS[`${b}+${a}`] ? `${b}+${a}` : null);
export const fuseDefOf = (it) => {
  if (!it || !it.primary || !it.secondary) return null;
  const k = fuseKey(it.primary, it.secondary);
  return k ? { key: k, ...FUSE_DEFS[k] } : null;
};
