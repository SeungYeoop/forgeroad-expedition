// 거점 제작 재료 (3단계 3-2 · 3-3, 2026-12-11): 거점 가방(d.bag) + 창고(d.owned)의 저장 키("LT:lid*n")에서 세기 · 꺼내기 · 넣기
import { sd } from "./base.js";
import * as LT from "../loot.js";

const parse = (k) => { const m = /^LT:(.+)\*(\d+)$/.exec(String(k)); return m ? [m[1], Number(m[2])] : null; };
const lists = () => { const d = sd(); d.bag ??= []; d.owned ??= []; return [d.bag, d.owned]; };
// 가방 + 창고에 있는 수
export function countLid(lid) {
  let n = 0;
  for (const L of lists()) for (const k of L) { const p = parse(k); p && p[0] === lid && (n += p[1]); }
  return n;
}
// 가방부터 꺼내고 모자라면 창고에서 (빈 칸은 지운다)
export function takeLid(lid, n) {
  for (const L of lists())
    for (let i = L.length - 1; i >= 0 && n > 0; i--) {
      const p = parse(L[i]);
      if (!p || p[0] !== lid) continue;
      const t = Math.min(n, p[1]);
      n -= t;
      p[1] - t > 0 ? (L[i] = `LT:${lid}*${p[1] - t}`) : L.splice(i, 1);
    }
  return n <= 0;
}
// 가방에 쌓기 (99개씩) — 가방에 자리가 없으면 창고로. 돌려주는 값: 창고로 간 수
export function giveLid(lid, n, bagMax = 50) {
  const [bag, owned] = lists();
  let toStash = 0;
  for (const L of [bag, owned])
    for (let i = 0; i < L.length && n > 0; i++) {
      const p = parse(L[i]);
      if (!p || p[0] !== lid || p[1] >= LT.STACK_MAX) continue;
      const a = Math.min(n, LT.STACK_MAX - p[1]);
      (L[i] = `LT:${lid}*${p[1] + a}`), (n -= a), L === owned && (toStash += a);
    }
  while (n > 0) {
    const a = Math.min(n, LT.STACK_MAX);
    bag.length < bagMax ? bag.push(`LT:${lid}*${a}`) : (owned.push(`LT:${lid}*${a}`), (toStash += a));
    n -= a;
  }
  return toStash;
}
// 장비 하나 (저장 키) → 가방, 꽉 차면 창고
export function giveKey(key, bagMax = 50) {
  const [bag, owned] = lists();
  return bag.length < bagMax ? (bag.push(key), 0) : (owned.push(key), 1);
}
// 재료 목록을 다 갖췄나 · 몇 번 만들 수 있나
export const maxTimes = (need) => need.reduce((m, [lid, n]) => Math.min(m, Math.floor(countLid(lid) / n)), 999);
