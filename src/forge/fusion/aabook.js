// 방어구+방어구 조합책 (5단계 AA, 275쌍 + 견본 판금+가시 방패): 한 방어구의 순간(맞음 · 막음 · 대시 · 처치 · 주문 · 착지 · 공중 점프)에 다른 방어구가 내놓는 것이 나온다
//   키 = "앞 id+뒤 id" (ARMORS 차례) · 항목 { n, d, on, f(A, K, X, c) } · 부품 fusion/aakit.js · 부르는 곳 fusion/run.js fzArmor
import { AA1 } from "./aa1.js";
import { AA2 } from "./aa2.js";
import { AA3 } from "./aa3.js";
export const AABOOK = { ...AA1, ...AA2, ...AA3 };
