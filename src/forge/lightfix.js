// ⑥ 6-6 빛 규칙 보정 (2026-12-05) — tools/lightcheck 로 잰 값으로 구역마다 맞춘다
//   규칙: 걷는 길 윗면과 뒤 배경 밝기 차 12 넘게 (L*) · 주인공과 뒤 배경 차 18 넘게
//   rim   길 윗면 달빛 테 세기 (윗면 3px를 달빛 흰색 쪽으로, 기본 RIM_BASE) — 길이 배경보다 밝은 구역은 이것만 올린다 (배경은 건드리지 않음)
//   veil  옅은 공기빛 막 세기 (배경 겹 위 · 뒷벽 아래, 구역 안개 색) — 배경이 길보다 밝은 구역만 (밝은 먼 곳), 최대 VEIL_MAX
//   wall  뒷벽 어둡게 (0~1) — 동굴·방에서 길 바로 뒤가 뒷벽일 때
//   hero  주인공 뒤 달빛 (가산) 세기 — 어두운 배경에서 주인공 실루엣이 묻히지 않게 (기본 HERO_GLOW)
export const RIM_BASE = 0.3, HERO_GLOW = 0.1, VEIL_MAX = 0.25;
export const LIGHTFIX = {
  g0_1: { hero: 0.24, veil: 0.25, rim: 0.25 },
  g0_2: { hero: 0.5, wall: 0.22 },
  g0_m1: { rim: 0.64 },
  g0_m2: { rim: 0.42, veil: 0.25 },
  g1_0: { hero: 0.2, rim: 0.7 },
  g1_1: { hero: 0.38, wall: 0.18, veil: 0.24, rim: 0.08 },
  g1_2: { hero: 0.24, rim: 0.53 },
  g1_m1: { veil: 0.12 },
  g1_m2: { veil: 0.25, rim: 0.59 },
  g2_1: { hero: 0.24, veil: 0.25 },
  g2_m1: { rim: 0.69 },
  g2_m2: { rim: 0.64 },
  gm1_0: { hero: 0.3, rim: 0.48, wall: 0.13 },
  gm1_2: { hero: 0.16, rim: 0.48 },
  gm1_m1: { hero: 0.4, veil: 0.01 },
  gm1_m2: { hero: 0.19, rim: 0.35 },
  gm2_0: { veil: 0.25, rim: 0.7 },
  gm2_1: { hero: 0.24, wall: 0.03, veil: 0.01, rim: 0.27 },
  gm2_2: { hero: 0.4, veil: 0.25, rim: 0.13 },
  gm2_m1: { veil: 0.21, rim: 0.07 },
  gm2_m2: { rim: 0.46 },
};
