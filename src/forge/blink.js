// 순간이동 자리 찾기: 적 등 뒤의 빈 자리 · 적이 없을 때 앞으로 건너뛸 자리 (벽 속·낭떠러지로 떨어지지 않게)
const free = (sc, p, x, y) => {
  const c = sc.collider;
  if (!c) return !0;
  if (c.overlapAt) return !c.overlapAt(p.body, x, y);
  return !c.solidAtPx?.(x, y - 4) && !c.solidAtPx?.(x, y - p.body.h + 2);
};
const ground = (sc, x, y) => {
  const c = sc.collider;
  return !c?.solidAtPx || c.solidAtPx(x, y + 1) || !!c.platAtPx?.(x, y) || !!c.platAtPx?.(x, y + 1);
};
// (x, y) 둘레에서 몸이 들어가는 높이: 위로 24px까지 올리고, 발밑이 비면 28px까지 내려 땅에 붙인다
function fit(sc, p, x, y) {
  for (let u = 0; u <= 24; u += 2) {
    if (!free(sc, p, x, y - u)) continue;
    let yy = y - u;
    if (u) return { x, y: yy, g: !0 };
    for (let d = 0; d <= 28; d++) {
      if (ground(sc, x, yy + d)) return { x, y: yy + d, g: !0 };
      if (!free(sc, p, x, yy + d + 1)) return { x, y: yy + d, g: !0 };
    }
    return { x, y: yy, g: !1 };
  }
  return null;
}
// 적 뒤(플레이어 반대쪽) → 조금 더 먼 뒤 → 앞쪽 → 적 자리 순서로 찾는다. s: 적에서 본 방향
export function landBy(sc, p, t, front = !1) {
  const back = (t.body.x >= p.cx ? 1 : -1) * (front ? -1 : 1), hw = t.body.w / 2, y = t.body.y, air = !ground(sc, t.body.x, y);
  let loose = null;
  for (const s of [back, -back])
    for (const d of [10, 16, 5, 24]) {
      const r = fit(sc, p, t.body.x + s * (hw + d), y);
      if (!r) continue;
      r.s = s;
      if (r.g || air) return r;
      loose ??= r;
    }
  if (loose) return loose;
  const r = fit(sc, p, t.body.x, y);
  return r && ((r.s = back), r);
}
// 앞으로 dist까지 막히지 않은 가장 먼 자리
export function landAhead(sc, p, dir, dist = 90) {
  let best = null, y = p.body.y;
  for (let d = 6; d <= dist; d += 6) {
    const x = p.body.x + dir * d, up = [0, 4, 8, 12].find((u) => free(sc, p, x, y - u));
    if (up === void 0) break;
    y -= up;
    for (let k = 0; k < 10 && !ground(sc, x, y) && free(sc, p, x, y + 1); k++) y++;
    best = { x, y };
  }
  return best;
}
export function placeAt(p, r, face) {
  p.body.x = r.x;
  p.body.y = r.y;
  p.body.vx = 0;
  p.body.vy = 0;
  face && (p.facing = face);
}
// 벽 너머보다 눈에 보이는 적 먼저
export const seen = (sc, p, ts) => ts.find((t) => {
  const x0 = p.cx, y0 = p.body.y - p.body.h * 0.7, x1 = t.body.x, y1 = t.body.y - t.body.h * 0.6, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
  for (let i = 1; i < n; i++) if (sc.collider?.solidAtPx?.(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return !1;
  return !0;
}) ?? ts[0];
