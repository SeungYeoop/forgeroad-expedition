// 발 미끄러짐 검사 (퀄리티 계획 ① 합격 기준): node tools/footslip.mjs
//   몸이 제자리인 동작: 두 장 연속으로 땅에 닿은 발은 그림판에서 1px 넘게 움직이면 실패
//   달리기(몸이 한 장에 10px쯤 나아감)·방향 전환(미끄러짐이 동작 자체)은 고정할 수 없으므로
//     디딘 발이 앞으로 미끄러지지 않는지(뒤로만 가는지)만 본다
//   그림판 밖으로 나간 관절(잘림)도 센다
import { setPoses, ANIM, POSES, solve } from "../src/forge/hero.js";
// 옛 포즈 24장(main.js As)은 이 검사에 필요 없다: 빈 자리로 채운다
const As = Array.from({ length: 24 }, () => ({ dy: 0, lean: 0, bl: [-1, 0], fl: [1, 0], arm: "down", barm: "down", cape: 0 }));
setPoses(As);
const MOVING = new Set(["run", "rstart", "turn", "dash"]);
const AIR = new Set(["jprep", "rise", "apex", "fall", "djump", "drop"]);
let fail = 0;
const rows = [];
for (const [name, an] of Object.entries(ANIM)) {
  if (AIR.has(name) || /^(hurt|death|swim|tread|ladder|hang|cast)/.test(name)) continue;
  const J = an.f.map((i) => solve(POSES[i]));
  const pairs = [];
  for (let k = 0; k + 1 < J.length + (an.loop ? 1 : 0); k++) pairs.push([J[k], J[(k + 1) % J.length], k]);
  let worst = 0, fwd = 0;
  for (const [a, b] of pairs)
    for (const f of ["fF", "fB"]) {
      if (a[f][1] < 47 || b[f][1] < 47) continue; // 둘 다 땅에 닿았을 때만
      const d = b[f][0] - a[f][0];
      worst = Math.max(worst, Math.abs(d));
      d > 0 && (fwd = Math.max(fwd, d));
    }
  const ok = MOVING.has(name) ? fwd <= 1 : worst <= 1;
  ok || fail++;
  rows.push({ name, frames: J.length, maxSlip: worst, forwardSlip: fwd, rule: MOVING.has(name) ? "앞으로 안 미끄러짐" : "1px 이하", ok });
}
// 잘림: 손·발·팔꿈치·무릎이 그림판(0~47) 안에 있는지
let clip = 0;
for (const p of POSES) { const J = solve(p); for (const k of ["hFp", "hBp", "eF", "eB", "kF", "kB", "fF", "fB"]) { const [x, y] = J[k]; (x < 2 || x > 45 || y < 2 || y > 47) && clip++; } }
for (const r of rows) console.log((r.ok ? "통과 " : "실패 ") + r.name.padEnd(8), `장 ${r.frames}`, `최대 ${r.maxSlip}px`, `앞으로 ${r.forwardSlip}px`, `(${r.rule})`);
console.log(JSON.stringify({ fail, clippedJoints: clip, poses: POSES.length }));
process.exit(fail || clip ? 1 : 0);
