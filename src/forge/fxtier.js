// 티어에 따라 확연히 달라지는 이펙트: 지금 이펙트를 내는 아이템의 티어(1~9)를 들고 다니며 크기 · 띠 굵기 · 덧붙는 빛(tools/fxart/tier.js)을 정한다
//   run(g, f) = f 안에서 나오는 이펙트는 티어 g의 것. 나중에 터지는 것(예약 · 투사체 · 장판 · 연출 목록)은 cap(f)나 __g로 이어받는다. 몬스터는 0 = 손대지 않음
//   티어마다 그림이 따로(묶음 t2~t9_속성): 1 담백 · 2 불티 · 3 둘레 빛 · 4 물결 고리 · 5 빛살 · 6 바깥 고리 · 7 룬 원진 · 8 겹 원진 · 9 금빛 왕관. 판정 · 피해와는 상관없다
import { TOUCH } from "./touch.js";

export const CUR = { g: 0 };
export const tierOf = (it) => (it ? Math.max(1, Math.min(9, it.grade ?? 1)) : 0);
// 그 티어의 빛 묶음 (1티어는 없음)
export const packOf = (g, el) => (g >= 2 ? `t${g}_${el}` : null);
export function run(g, f) { const o = CUR.g; CUR.g = g; try { return f(); } finally { CUR.g = o; } }
export function cap(f) { const g = CUR.g; return !g || !f ? f : function (...a) { const o = CUR.g; CUR.g = g; try { return f.apply(this, a); } finally { CUR.g = o; } }; }
// 크기: 티어마다 0.15배씩 — 1티어 0.7배 · 3티어 1배 · 9티어 1.9배
export const size = (g = CUR.g) => (g ? 0.7 + 0.15 * (g - 1) : 1);
export const wide = (g) => (g ? 0.75 + 0.13 * (g - 1) : 1);
const GOLD = [0xffffff, 0xffe9a0];
export const palT = (pal, g) => (g >= 9 ? [GOLD[0], GOLD[1], pal[2], pal[3], pal[4]] : pal);

// 장면마다 한 번: 예약(delayedCall)과 움직임(tween)의 끝에서 나오는 이펙트도 그 티어로
export function hook(sc) {
  if (sc.__fxt) return;
  sc.__fxt = { L: [], t: -1e9 };
  const T = sc.time, add0 = T.addEvent, W = sc.tweens, tw0 = W.add;
  T.addEvent = function (c) { return add0.call(this, CUR.g && c && typeof c.callback === "function" && !c.getProgress ? { ...c, callback: cap(c.callback) } : c); };
  W.add = function (c) { return tw0.call(this, CUR.g && c && c.targets && (c.onComplete || c.onUpdate) ? { ...c, ...(c.onComplete && { onComplete: cap(c.onComplete) }), ...(c.onUpdate && { onUpdate: cap(c.onUpdate) }) } : c); };
  sc.events.once("shutdown", () => { (T.addEvent = add0), (W.add = tw0), (sc.__fxt = null); });
}

const BURST = /^(burst|nova|strike|pillar|slam|heal|spark|tornado|breath)/, LOOP = /^(proj|orb)/, FLOOR = /^(field|cloud|wall)/;
// 이펙트 하나 위에 그 티어의 빛을 얹는다. play = fxp.js의 트는 함수, sp = 방금 튼 것, r = 그 이펙트의 반지름쯤
export function dress(sc, play, sp, name, x, y, r, el, o) {
  const g = CUR.g, T = packOf(g, el), S = sc.__fxt;
  if (!T || !S) return;
  const now = sc.time.now, P = { depth: (o.depth ?? 29) + 0.1 };
  if (LOOP.test(name)) return void play(sc, T, `orbit${r > 11 ? 1 : 0}`, x, y, { ...P, dur: o.dur ?? 12, follow: () => (sp.active && sp.visible ? sp : null), ride: sp });
  if (FLOOR.test(name)) { const i = r > 52 ? 2 : r > 30 ? 1 : 0, low = name === "cloud1" ? 33 : name === "cloud0" ? 22 : 0; return void play(sc, T, `rim${i}`, x, y, { ...P, dur: o.dur ?? 2, follow: () => (sp.active ? (low ? { x: sp.x, y: sp.y + low } : sp) : null), ride: sp }); }
  if (!BURST.test(name)) return;
  // 한 번에 여러 개가 터질 때 빛이 겹쳐 뭉개지지 않게: 가까운 자리는 0.12초에 하나, 모두 합쳐 8개(폰 5개)
  S.L = S.L.filter((q) => now - q.t < 450);
  if (S.L.length >= (TOUCH.active ? 5 : 8) || S.L.some((q) => now - q.t < 120 && Math.abs(q.x - x) + Math.abs(q.y - y) < 46)) return;
  const small = name.startsWith("spark"), q = sc.player;
  if (r < 20 && q && Math.abs(x - q.cx) < 36 && Math.abs(y - q.cy) < 36) return; // 손앞 불꽃에는 얹지 않는다 (발밑 원진이 대신한다)
  const i = small || r < 20 ? 0 : r < 42 ? 1 : 2, up = /^(slam|nova|pillar|strike|heal|tornado)/.test(name) ? 14 + i * 4 : 0;
  play(sc, T, `crown${i}`, x, y - up, { ...P, depth: Math.min(28, (o.depth ?? 29) - 0.5) }), S.L.push({ x, y, t: now }); // 이펙트 뒤에서 뻗어 나오게
}
// 마법 · 기술 · 무기 특수를 쓰는 순간 발밑
export function castFx(sc, play, p, el) {
  const T = packOf(CUR.g, el), S = sc.__fxt, now = sc.time.now;
  if (!T || !S || now - S.t < 260) return;
  S.t = now, play(sc, T, "cast", p.cx, p.body.y, { depth: 19.4, follow: () => ({ x: p.cx, y: p.body.y }) });
}
// 화살 · 총알 둘레에 도는 빛: 그 투사체가 살아 있는 동안만 (투사체 그림은 돌려 쓰므로 살아 있는지로 본다)
export function shotFx(sc, play, t, el) {
  const T = packOf(t.g9, el), id = (t.gid = (t.gid ?? 0) + 1);
  if (!T) return;
  const sp = run(0, () => play(sc, T, "orbit0", t.x, t.y, { depth: 25.2, dur: 6, follow: () => (t.active && t.gid === id ? t : (sc.time.delayedCall(0, () => sp?.active && sp.destroy()), null)) }));
}
