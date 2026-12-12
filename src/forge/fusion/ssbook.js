// 스킬+스킬 조합책 (5단계 SS, 300쌍): 한 기술의 동작이 다른 기술이 내놓는 것(돌아가는 칼날 · 초승달 검기 · 사슬 · 덫 · 섬광 …)을 직접 다룬다
//   키 = "작은 id+큰 id" (S01~S24, 같은 기술끼리 포함) · 항목 { n, d, f(S, X) } · 동작 부품 fusion/sskit.js · 설계표 docs/plan/ss-design.md
import { SS1 } from "./ss1.js";
import { SS2 } from "./ss2.js";
import { SS3 } from "./ss3.js";
import { SS4 } from "./ss4.js";
export const SSBOOK = { ...SS1, ...SS2, ...SS3, ...SS4 };
export const ssKey = (a, b) => [a, b].sort().join("+");
