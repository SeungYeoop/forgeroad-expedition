// 모바일 기술 단추: 끌어 조준할 뜻이 있는 기술인지 가린다
//   방향이 결과를 바꾸지 않는 기본 기술: 제자리 · 둘레 전체 · 가까운 적을 스스로 찾음 · 나에게 거는 것
const NO_AIM = new Set([
  "S01", "S03", "S07", "S09", "S11", "S12", "S13", "S16", "S20", "S23",
  "M02", "M06", "M10", "M11", "M16", "M19", "M20", "M23", "M26", "M27", "M28", "M30", "M31",
]);
// 재료는 둘 다 조준이 필요 없지만 합치면 앞으로 쏘거나 내달리는 융합 (정렬한 재료 짝)
const AIM_PAIR = new Set(["M10+M16", "M10+M19", "M11+M19", "M16+M16", "M16+M19", "M16+M23", "M16+M30", "M16+M31", "M20+M28", "S11+S20", "S13+S20"]);
export function needAim(it) {
  if (!it) return !0;
  const ids = (it.tier > 0 ? [it.primary, it.secondary, it.third] : [it.id]).filter((x) => /^[SM]\d\d$/.test(x ?? ""));
  if (!ids.length || ids.some((x) => !NO_AIM.has(x))) return !0;
  return ids.length > 1 && AIM_PAIR.has([...ids].sort().join("+"));
}
