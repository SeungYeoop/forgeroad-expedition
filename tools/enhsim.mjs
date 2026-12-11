// 강화 모의실험: balance.js 숫자로 강화 1만 번 → 단계별 성공·유지·파괴 확률과 +N까지 드는 기대 비용 표
//   node --import ./tools/json-hook.mjs tools/enhsim.mjs [티어=3] [횟수=10000]
import * as BAL from "../src/forge/balance.js";

const tier = +(process.argv[2] ?? 3), N = +(process.argv[3] ?? 10000);
const roll = (n, ward) => {
  const [p, keep] = BAL.ENH[n];
  if (Math.random() < p) return "ok";
  return Math.random() < (ward ? 1 : keep) ? "keep" : "break";
};
const pct = (x) => (100 * x).toFixed(1).padStart(5) + "%";
const num = (x) => Math.round(x).toLocaleString("en-US").padStart(9);

// 1) 단계마다 N번 시도: 실제 나온 비율 vs 표
console.log(`\n[단계별 ${N.toLocaleString()}번] 티어 ${tier}`);
console.log("단계     성공(표)  성공    유지    파괴   강화석  골드/회");
for (let n = 1; n <= BAL.ENH_MAX; n++) {
  const c = { ok: 0, keep: 0, break: 0 };
  for (let i = 0; i < N; i++) c[roll(n, false)]++;
  console.log(`+${String(n - 1).padStart(2)}→+${String(n).padEnd(2)}  ${pct(BAL.ENH[n][0])}  ${pct(c.ok / N)} ${pct(c.keep / N)} ${pct(c.break / N)}  ${String(BAL.ENH_STONES[n]).padStart(4)}  ${num(BAL.enhGold(tier, n))}`);
}

// 2) +0에서 목표까지 올리기 (부서지면 새 장비로 +0부터) — 부적 없음 / 부적 씀(+6부터)
const climb = (goal, ward) => {
  let n = 0, tries = 0, stones = 0, gold = 0, wards = 0, breaks = 0;
  while (n < goal) {
    const k = n + 1, w = ward && BAL.ENH[k][1] < 1;
    tries++; stones += BAL.ENH_STONES[k]; gold += BAL.enhGold(tier, k);
    const r = roll(k, w);
    if (r === "ok") n = k;
    else if (w) wards++;
    if (r === "break") { breaks++; stones -= Math.floor(BAL.ENH_STONES[k] * BAL.ENH_SALVAGE.stoneFrac); n = 0; }
    if (tries > 1e6) break;
  }
  return { tries, stones, gold, wards, breaks };
};
for (const ward of [false, true]) {
  console.log(`\n[+0 → +N 평균, ${N.toLocaleString()}번] ${ward ? "보호 부적 씀(+6부터)" : "부적 없음"}`);
  console.log("목표   시도     강화석      골드    부적   부서진 장비   위력");
  for (let g = 1; g <= BAL.ENH_MAX; g++) {
    const s = { tries: 0, stones: 0, gold: 0, wards: 0, breaks: 0 };
    for (let i = 0; i < N; i++) { const r = climb(g, ward); for (const k in s) s[k] += r[k]; }
    for (const k in s) s[k] /= N;
    console.log(`+${String(g).padEnd(3)} ${s.tries.toFixed(1).padStart(7)} ${s.stones.toFixed(1).padStart(9)} ${num(s.gold)} ${s.wards.toFixed(1).padStart(7)} ${s.breaks.toFixed(2).padStart(10)}   +${Math.round(100 * BAL.enhBonus(g))}%`);
  }
}
