// 동굴 깎기 도구 (v2): 발판을 놓는 대신 "암반 덩어리 + 빈 공간 장(場)"을 만들고 경계를 다듬어 동굴 자체를 만든다
//   1) 장 D(x,y): 손으로 정한 방(타원 덩이)·굴(굵기가 변하는 선)·작은 벽감을 비틀린 잡음과 합친다 (D > 0 = 빈 곳)
//   2) 세포 자동자로 경계를 2~3번 다듬어 자연스러운 바위 윤곽
//   3) 방마다 바닥을 정해진 높이로 고른다 (평평 · 계단식 · 웅덩이) → 플레이하기 편한 바닥
//   4) 높은 방은 엇갈린 바위 턱(1단 점프 간격)으로 오른다 · 물 웅덩이는 낮은 곳부터 채운다
import { fbm } from "./archi_sky.js";

export function cavefield(K, S) {
  const { NX, NY } = K;
  const D = new Float32Array(NX * NY).fill(-1);
  const add = (x0, y0, x1, y1, f) => {
    for (let y = Math.max(2, y0 | 0); y < Math.min(NY - 2, y1); y++)
      for (let x = Math.max(1, x0 | 0); x < Math.min(NX - 1, x1); x++) {
        const v = f(x, y), i = y * NX + x;
        v > D[i] && (D[i] = v);
      }
  };
  // 방: 타원 덩이 (밑은 납작하게), 가장자리를 잡음으로 비튼다
  for (const c of S.rooms) {
    const s = c.s ?? (c.x * 7 + c.y) % 97, wob = c.wob ?? 0.32;
    add(c.x - c.rx - 8, c.y - c.ry - 8, c.x + c.rx + 8, c.y + c.ry + 8, (x, y) => {
      const dx = (x - c.x) / c.rx, dy = (y - c.y) / c.ry;
      return 1 - Math.hypot(dx, dy > 0 ? dy * 1.25 : dy) + (fbm(x / 13, y / 13, s) - 0.5) * wob * 2;
    });
  }
  // 굴: 점 목록 + 굵기 r (높이 = 2r 남짓), 굵기가 조금씩 출렁인다
  for (const t of S.tunnels) {
    const r = t.r ?? 5, s = t.s ?? 11;
    for (let k = 0; k + 1 < t.p.length; k++) {
      const [ax, ay] = t.p[k], [bx, by] = t.p[k + 1], L = Math.hypot(bx - ax, by - ay) || 1;
      add(Math.min(ax, bx) - r - 6, Math.min(ay, by) - r - 6, Math.max(ax, bx) + r + 6, Math.max(ay, by) + r + 6, (x, y) => {
        const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (L * L)));
        const px = ax + (bx - ax) * u, py = ay + (by - ay) * u;
        const rr = r * (0.85 + 0.3 * fbm(x / 20, y / 20, s));
        return 1 - Math.hypot(x - px, (y - py) * 1.15) / rr + (fbm(x / 9, y / 9, s + 3) - 0.5) * 0.4;
      });
    }
  }
  // 칸으로 옮기기 (테두리 3칸은 바위)
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) K.set(x, y, D[y * NX + x] > 0 && x > 2 && x < NX - 3 && y > 2 && y < NY - 3 ? -1 : 1);
  // 세포 자동자: 이웃 8칸 중 바위 5칸 이상 → 바위, 3칸 이하 → 빈 곳 (가는 가시·외톨이 구멍이 사라진다)
  for (let it = 0; it < (S.smooth ?? 2); it++) {
    const T = new Int8Array(NX * NY);
    for (let y = 1; y < NY - 1; y++)
      for (let x = 1; x < NX - 1; x++) {
        let n = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) (i || j) && K.get(x + i, y + j) === 1 && n++;
        T[y * NX + x] = n >= 5 ? 1 : n <= 3 ? -1 : K.get(x, y);
      }
    for (let y = 1; y < NY - 1; y++) for (let x = 1; x < NX - 1; x++) K.set(x, y, T[y * NX + x]);
  }
  // 방 바닥 고르기
  for (const c of S.rooms) c.f != null && floor(K, c);
}

// 바닥: 방 너비 안에서 바닥을 c.f 높이로 (위로 튀어나온 바위는 깎고, 꺼진 곳은 채운다). c.steps = 계단식 단 높이
function floor(K, c) {
  const x0 = Math.round(c.x - c.rx * 0.92), x1 = Math.round(c.x + c.rx * 0.92);
  for (let x = x0; x <= x1; x++) {
    let f = c.f;
    if (c.steps) {
      const u = (x - x0) / Math.max(1, x1 - x0), n = c.stepN ?? 3;
      f = c.f - Math.round(Math.abs(Math.round(u * n) - (c.stepUp ? 0 : n / 2)) * c.steps);
    }
    // 이 줄의 빈 곳이 방 높이 안에 있을 때만 고른다 (벽 속은 건드리지 않는다)
    const top = Math.round(c.y - c.ry * 0.6);
    let air = false;
    for (let y = top; y < f + 6; y++) if (K.get(x, y) === -1) { air = true; break; }
    if (!air) continue;
    for (let y = f - (c.head ?? 9); y < f; y++) K.set(x, y, -1);
    for (let y = f; y < f + 4; y++) K.set(x, y, 1);
  }
  // 웅덩이: 바닥 가운데를 파고 물
  if (c.pool) {
    const a = Math.round(c.x - c.pool), b = Math.round(c.x + c.pool), d = c.poolD ?? 6;
    for (let x = a; x < b; x++) for (let y = c.f; y < c.f + d; y++) K.set(x, y, -1);
    K.water(a, c.f, b, c.f + d);
  }
}

// 높은 방의 엇갈린 바위 턱: 바닥 f에서 위로 gap칸씩, 좌우 번갈아 (가장자리를 잡음으로 다듬은 두께 3 바위)
export function ledges(K, c, o = {}) {
  // 턱끼리 가로로 겹치지 않게 (사이 틈 o.split칸): 아래 턱 끝에서 위 턱 끝으로 비스듬히 뛰어오른다
  const gap = o.gap ?? 8, w = o.w ?? 22, sp = o.split ?? 5, out = [];
  let i = 0;
  for (let y = c.f - gap; y > c.y - c.ry + (o.top ?? 10); y -= gap, i++) {
    const hw = Math.round(w / 2), cx = Math.round(c.x + (i % 2 ? 1 : -1) * (hw + sp / 2) + (i % 3) - 1);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const e = Math.min(x - (cx - hw), cx + hw - x), th = e < 2 ? 2 : 3 + (e > 5 ? 1 : 0);
      for (let k = 0; k < th; k++) K.set(x, y + k, 1);
    }
    out.push([cx - hw, cx + hw, y]);
  }
  return out;
}



