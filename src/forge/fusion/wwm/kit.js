// 2차 융합 마법 규칙 공용 도구: 쿨다운 · 대상 고르기 · 끌기 · 밀기 · 투사체 지우기 · 쓰다듬는 줄 따라 자리 (fusion/wwm/*.js)
import * as U from "../wmkit.js";
import * as MG from "../wmmagic.js";
import { WWM } from "../../balance.js";
export { U, MG, WWM };
export const { PI, rnd, tx, ty } = U;

// 같은 규칙이 ms 안에 다시 나오지 않게 (빠른 연타 무기에서 화면이 덮이지 않게)
export const cool = (K, key, ms) => U.every(K, `wwm.${key}`, ms);
// 휘두름 판정 안의 적 (가까운 순 n명)
export const hitTs = (c, n = 3) => [...(c.ts ?? [])].filter(U.alive).sort((a, b) => Math.abs(tx(a) - c.px) - Math.abs(tx(b) - c.px)).slice(0, n);
export const first = (c) => hitTs(c, 1)[0] ?? null;
// 앞 줄 위의 적 (x0에서 dir 쪽으로 len)
export const lineTs = (A, x0, y, dir, len, h = 30) => A.K.trect(Math.min(x0, x0 + dir * len), Math.max(x0, x0 + dir * len), y - h, y + h);
// 끌기: 둘레 적을 한 점으로 (보스 · 무거운 적 제외)
export function pull(A, K, x, y, r, str = 300, o = {}) {
  const out = [];
  for (const t of U.foes(K)) {
    if (!U.light(t) && !o.heavy) continue;
    const dx = x - tx(t), dy = y - ty(t), L = Math.hypot(dx, dy);
    if (L > r || L < 4) continue;
    t.body.vx = (dx / L) * Math.min(str, L * 6);
    o.lift && (t.body.vy = Math.min(t.body.vy, -o.lift));
    out.push(t);
  }
  return out;
}
// 밀기: 한 점에서 바깥으로 (dir 주면 그쪽으로만)
export function push(A, K, x, y, r, str = 360, dir = 0, up = 120) {
  const out = [];
  for (const t of U.foes(K)) {
    const dx = tx(t) - x, L = Math.hypot(dx, ty(t) - y);
    if (L > r || (dir && Math.sign(dx) !== dir && Math.abs(dx) > 6)) continue;
    U.light(t) && ((t.body.vx = (dir || Math.sign(dx) || 1) * str * (1 - (L / r) * 0.4)), (t.body.vy = Math.min(t.body.vy, -up)));
    out.push(t);
  }
  return out;
}
// 적 투사체 지우기
export function clearShots(A, x, y, r) {
  let n = 0;
  for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.hypot(pr.x - x, pr.y - y) < r && (A.sc.projectiles.kill(pr), A.puff("spark", pr.x, pr.y, 3, "wind"), n++);
  return n;
}
// 띄우기 (가벼운 적만)
export const lift = (t, vy = 380, vx = 0) => t && U.light(t) && ((t.body.vy = -vy), vx && (t.body.vx = vx));
// 땅 높이
export const gyAt = (A, x, y) => A.gy(x, y - 8);
// 던지기 유형: 무기가 날아가는 길 (밖으로 · 돌아옴) 위 i/n번째 자리와 그때(ms)
export const throwPath = (c, i, n) => { const L = c.reach * 0.82, u = (i + 1) / n; return { x: c.px + c.d * L * u, y: c.py - 4, ms: Math.round(u * 220) }; };
// 줄 · 채찍 끝 자리
export const lashEnd = (c) => ({ x: c.px + c.d * c.reach * 0.95, y: c.py - 2 });
// 쌓아 두기 (특수 단계마다 하나씩 · 끝에 한꺼번에): 플레이어 둘레에 떠 있는 그림
export function stashAround(A, K, name, key, el, max = 5) {
  return U.stash(A, K, `wwm.${name}`, { key: () => key, el, max, life: 6, pos: (K2, i, n) => { const a = -PI / 2 + (i - (n - 1) / 2) * 0.55; return { x: K2.p.cx + Math.cos(a) * 26, y: K2.p.cy - 6 + Math.sin(a) * 22 }; } });
}
// 늦게 터지는 점 (불씨 · 표식 · 구슬 …): 그림이 고동치다가 fn
export function seed(A, x, y, key, ms, fn, o = {}) {
  const s = U.spr(A.sc, key, x, y, { depth: 28, scale: o.scale ?? 1 });
  A.sc.tweens.add({ targets: s, scale: (o.scale ?? 1) * 1.5, duration: 120, yoyo: !0, repeat: -1 });
  const t = o.follow;
  A.K.ent({ dur: ms / 1000, upd: () => { if (t && !t.dead) s.setPosition(tx(t) + (o.ox ?? 0), ty(t) + (o.oy ?? 0)); }, end: () => { const X = s.x, Y = s.y; s.destroy(); fn(X, Y); } });
  return s;
}
