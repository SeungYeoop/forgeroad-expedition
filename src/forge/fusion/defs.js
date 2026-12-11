// 융합 대개편(5단계) 조합 정의 — 이름 · 설명 · 그림 방식 · 동작 이름 (엔진 독립: 노드에서도 열린다)
//   키 = "바탕id+혼id" (순서 상관없이 찾는다). 바탕 = 몸과 쓰임새가 남는 쪽, 혼 = 바탕의 동작을 바꾸는 쪽
//   art: 그림 생성 방식 (fusion/art.js) · beh: 동작 (fusion/run.js) — 설명은 "덧붙이기" 문형(N타에 · 맞으면 발사)을 쓰지 않는다
export const FUSE_DEFS = {
  // ── 견본 6종 (5-5 ②) ──
  "W01+M01": {
    name: "화구 참도",
    desc: "칼날이 쇳물처럼 달아오른다. 휘두른 궤적이 그대로 불길로 굳어 날아가고, 연달아 벨수록 열이 쌓여(최대 3단) 불길이 커진다. 마지막 베기는 궤적이 둥글게 말려 터지는 불덩이가 된다",
    art: { mat: "molten", flames: 1, gem: "O" },
    beh: "flameArc",
  },
  "W05+M11": {
    name: "뇌전 꿰창",
    desc: "창끝이 번개 고리가 된다. 꿰뚫린 적은 4초 동안 번개를 머금은 전도체가 되고, 전도체끼리는 번개가 서로 이어져 함께 타 들어간다. 마지막 찌르기가 전도체를 꿰면 머금은 번개가 모든 전도체로 한꺼번에 터진다",
    art: { mat: "lightning", bolts: 1, coil: 1 },
    beh: "conductor",
  },
  "W07+M07": {
    name: "서리 성벽 망치",
    desc: "내려찍은 자리에서 얼음 기둥이 솟아 적과 투사체를 막는 벽이 된다(최대 2개 · 4초). 다음 타로 그 벽을 부수면 얼음 파편이 앞으로 쏟아져 적을 얼린다",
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
export const fuseKey = (a, b) => (FUSE_DEFS[`${a}+${b}`] ? `${a}+${b}` : FUSE_DEFS[`${b}+${a}`] ? `${b}+${a}` : null);
export const fuseDefOf = (it) => {
  if (!it || !it.primary || !it.secondary) return null;
  const k = fuseKey(it.primary, it.secondary);
  return k ? { key: k, ...FUSE_DEFS[k] } : null;
};
