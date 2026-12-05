// 그림 윤곽 (⑥ 6-1, 2026-12-05): 충돌은 8px 블록 그대로 두고, 보이는 윤곽만 자연스럽게
//   블록 계단을 13×13 평균으로 둥글린 뒤 세계 좌표 잡음으로 흔든다.
//   평평한 면은 ±1px (발이 뜨지 않게), 꺾인 곳(비탈) 근처는 ±5px (둥근 어깨 · 짧은 턱 · 튀어나온 돌 · 파인 곳)
//   같은 함수를 지형 그림(작업 스레드)과 발 맞춤(본 스레드)이 함께 쓴다 → 보이는 땅과 발이 같은 높이
import { H } from "./terrpal.js";

export const OB = 8, OR = 6; // 블록 크기 · 평균 창 반지름
const vn = (x, y, s) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = H(i, j, s), b = H(i + 1, j, s), c = H(i, j + 1, s), e = H(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;
};
// 모서리 꼭짓점의 생김: -1 파인 곳 · 0 둥근 어깨 · 1 튀어나온 돌 (꼭짓점마다 정해져 번갈아 나온다)
const kindOf = (vx, vy) => {
  const h = H(vx, vy, 311);
  return h < 0.3 ? -1 : h > 0.68 ? 1 : 0;
};
// solid(bx, by) → 블록 칸이 바위면 참. 반환: 이 픽셀이 그림에서 바위인지
export function visAt(solid, wx, wy) {
  // 둘레 블록 4×4를 한 번만 읽는다 (창 ±OR, 모서리 거리 ±OB)
  const bxa = Math.floor((wx - OB) / OB), bya = Math.floor((wy - OB) / OB);
  let all = -1, mixd = !1;
  const S = SOL;
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const v = solid(bxa + i, bya + j) ? 1 : 0;
      S[j * 4 + i] = v;
      all < 0 ? (all = v) : v !== all && (mixd = !0);
    }
  if (!mixd) return all === 1;
  const at = (bx, by) => S[(by - bya) * 4 + bx - bxa];
  // 창 안의 바위 비율 (블록 겹침 넓이): 넓은 창(13×13, 매끈한 비탈)과 좁은 창(5×5, 짧은 턱)을 구간마다 섞는다
  const frac = (r) => {
    const x0 = wx - r, x1 = wx + r + 1, y0 = wy - r, y1 = wy + r + 1;
    let s = 0;
    for (let by = Math.floor(y0 / OB); by <= Math.floor((y1 - 1) / OB); by++) {
      const oy = Math.min(y1, by * OB + OB) - Math.max(y0, by * OB);
      for (let bx = Math.floor(x0 / OB); bx <= Math.floor((x1 - 1) / OB); bx++) at(bx, by) && (s += oy * (Math.min(x1, bx * OB + OB) - Math.max(x0, bx * OB)));
    }
    return s / (2 * r + 1) ** 2;
  };
  const mw = Math.max(0, Math.min(1, (vn(wx / 30, wy / 30, 314) - 0.4) * 3.2));
  const b = mw > 0.99 ? frac(2) : mw < 0.01 ? frac(OR) : mw * frac(2) + (1 - mw) * frac(OR), den = mw * 5 + (1 - mw) * (2 * OR + 1);
  if (b <= 0.5 - 5.2 / den) return !1;
  if (b >= 0.5 + 5.2 / den) return !0;
  // 모서리 세기: 가까운 꼭짓점 넷 가운데 꺾인 곳(블록 넷 중 1 · 3개가 바위, 또는 대각)
  const vx0 = Math.floor(wx / OB), vy0 = Math.floor(wy / OB);
  let cw = 0, kv = 0;
  for (let j = 0; j <= 1; j++)
    for (let i = 0; i <= 1; i++) {
      const vx = vx0 + i, vy = vy0 + j;
      const A = at(vx - 1, vy - 1), B = at(vx, vy - 1), C = at(vx - 1, vy), D = at(vx, vy), n = A + B + C + D;
      if (!(n === 1 || n === 3 || (n === 2 && A === D))) continue;
      const w = Math.max(0, 1 - Math.hypot(wx + 0.5 - vx * OB, wy + 0.5 - vy * OB) / 14);
      w > cw && ((cw = w), (kv = kindOf(vx >> 1, vy >> 1)));
    }
  const n1 = (vn(wx / 13, wy / 13, 312) - 0.5) * 2, n2 = (vn(wx / 3.5, wy / 3.5, 313) - 0.5) * 2;
  let off = (1 - cw) * (n1 * 0.8 + n2 * 0.2) + cw * (n1 * 2.4 + n2 * 0.7 + kv * 2.4);
  off = off > 5 ? 5 : off < -5 ? -5 : off;
  return b + off / den > 0.5;
}
const SOL = new Uint8Array(16);

// 발 맞춤: 충돌 바닥 footY 근처에서 보이는 윤곽 높이와의 차이 (−3 ~ 3px, 위가 음수)
export function footDy(solid, wx, footY) {
  const x = Math.round(wx), y = Math.round(footY);
  // 발밑(footY)부터 위로 공기가 나올 때까지 / 아래로 바위가 나올 때까지
  if (visAt(solid, x, y)) {
    for (let k = 1; k <= 3; k++) if (!visAt(solid, x, y - k)) return -k + 1;
    return -3;
  }
  for (let k = 1; k <= 3; k++) if (visAt(solid, x, y + k)) return k;
  return 3;
}
