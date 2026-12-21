// 근접 이펙트 재생 (2026-12-20): 무기 티어에 맞는 그림(tierfxart.js)을 낄 때 조금씩 구워 두고, 휘두름 · 맞힘 · 내려찍기에 튼다
//   판정 · 피해 · 멈춤은 건드리지 않는다. 덜 구워졌으면 false를 돌려주어 예전 잔상이 나온다 (hero.js drawSmear · hitfeel.js · specials.js)
import { Painter } from "./pfxcore/painter.js";
import { composite } from "./pfxcore/composite.js";
import { ART, MELEE, palette } from "./tierfxart.js";
import { PAL5 } from "./pfx.js";
import { TOUCH } from "./touch.js";
import * as FXP from "./fxp.js";
import * as FXT from "./fxtier.js";

const FPS = 40, BUDGET = 2.5, KEEP = 3; // 구운 그림의 초당 장수 · 한 장면에 굽는 시간(ms) · 남겨 두는 무기 벌 수
const SETS = new Map(); // 열쇠 → { jobs, art: { 종류: [장…] }, use }
const gradeOf = (it) => Math.max(1, Math.min(9, it?.grade ?? 1)); // items.js gradeOf와 같다 — 불러오면 배경 작업(worker)과 순환이 생긴다
let seq = 0;

const itemOf = (W) => (W && MELEE(W.id) ? W.def?.frItem ?? null : null);
export const tierOf = (W) => (itemOf(W) ? gradeOf(itemOf(W)) : 1);
// 특수의 칼빛(skillfx · specials)과 휴대폰 타격 그림에 곱하는 크기
export const tierMul = (W) => (itemOf(W) ? 0.7 * 1.12 ** (tierOf(W) - 1) : 1); // 칸마다 1.12배: T1 0.7 · T5 1.1 · T9 1.73 (12/21)

function setOf(W) {
  const it = itemOf(W);
  if (!it || !W.ws?.scene) return null;
  const g = gradeOf(it), el = String(W.def.element ?? "").split(/[+_]/)[0], el5 = el !== "phys" ? PAL5[el] : null;
  const len = Math.round(Math.max(0.8, Math.min(1.25, (W.ws.width * (1 - W.ws.originX)) / 29)) * 10) / 10;
  const key = `${W.id}|${g}|${el5 ? el : ""}|${len}`;
  let s = SETS.get(key);
  if (!s) {
    const o = { g, len, C: palette(W.id, g, el5) };
    SETS.set(key, (s = { key, art: {}, jobs: Object.keys(ART).map((k) => ({ k, o })) }));
    for (const [k, v] of SETS) if (SETS.size > KEEP && v !== s && !v.live) SETS.delete(k), drop(W.ws.scene, v);
  }
  return s;
}
const drop = (sc, s) => Object.values(s.art).forEach((A) => sc.textures.exists(A.tex) && sc.textures.remove(A.tex));

// 한 종류를 한 장씩 굽는다. 다 끝나면 한 장짜리 큰 그림(아틀라스)에 모은다
function bakeStep(sc, s) {
  const J = s.jobs[0], A = ART[J.k];
  if (!J.fx) {
    (J.fx = A.make(J.o)), (J.w = Math.ceil(J.fx.w) * 2), (J.oy = Math.ceil(J.fx.up)), (J.h = J.oy + (J.fx.mid ? J.oy : 12)), (J.t = 0), (J.out = []);
    J.f = { w: J.w, h: J.h, ox: 0, oy: 0, color: new Uint32Array(J.w * J.h), light: new Uint32Array(J.w * J.h) }, (J.p = new Painter(J.f)), (J.px = new Uint8ClampedArray(J.w * J.h * 4));
  }
  const dt = J.out.length ? 1 / FPS : A.pre, n = Math.ceil(dt * 120);
  for (let i = 0; i < n; i++) J.fx.step(dt / n);
  J.t += dt;
  J.out.push({ back: J.fx.back ? shot(J, "back") : null, front: shot(J, "front") });
  if (J.t < J.fx.dur) return;
  // 아틀라스: 높이 순으로 줄 세워 담는다
  const cells = J.out.flatMap((o) => [o.back, o.front]).filter(Boolean).sort((a, b) => b.h - a.h), MW = 512;
  let x = 0, y = 0, rh = 0;
  for (const c of cells) { x + c.w > MW && ((x = 0), (y += rh + 1), (rh = 0)), (c.x = x), (c.y = y), (x += c.w + 1), (rh = Math.max(rh, c.h)); }
  const key = `tfx_${seq++}`, tex = sc.textures.createCanvas(key, MW, Math.max(1, y + rh)), ctx = tex.getContext();
  cells.forEach((c, i) => { ctx.putImageData(new ImageData(c.px, c.w, c.h), c.x, c.y), (c.fr = `f${i}`), tex.add(c.fr, 0, c.x, c.y, c.w, c.h), (c.px = null); });
  tex.refresh();
  (s.art[J.k] = { tex: key, list: J.out }), s.jobs.shift();
}
function shot(J, layer) {
  const { f, p, w, h } = J;
  f.color.fill(0), f.light.fill(0), p.reset(), p.place(w / 2, J.oy), (p.layer = layer), J.fx[layer](p), composite(f, J.px, null);
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (J.px[i] > 5) x < x0 && (x0 = x), x > x1 && (x1 = x), y < y0 && (y0 = y), (y1 = y);
  if (x1 < 0) return null;
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, px = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y++) px.set(J.px.subarray(((y0 + y) * w + x0) * 4, ((y0 + y) * w + x1 + 1) * 4), y * cw * 4);
  return { px, w: cw, h: ch, dx: x0 - w / 2, dy: y0 - J.oy };
}

// 장면마다 한 번 걸어 둔다: 트는 중인 그림을 넘긴다 (맞는 순간의 멈춤에는 같이 멈춘다)
function stage(sc) {
  if (sc.__tfx) return sc.__tfx;
  const L = (sc.__tfx = []);
  const upd = (_, ms) => {
    if (sc.fx?.hitstop > 0) return;
    const dt = (Math.min(50, ms) / 1000) * (sc.timeScale ?? 1);
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i];
      (e.t += dt) * FPS >= e.A.list.length ? (e.back?.destroy(), e.front.destroy(), e.s.live--, L.splice(i, 1)) : show(e);
    }
  };
  sc.events.on("update", upd);
  sc.events.once("shutdown", () => { sc.events.off("update", upd), L.forEach((e) => e.s.live--), (sc.__tfx = null); });
  return L;
}
function show(e) {
  const F = e.A.list[Math.floor(e.t * FPS)], q = e.follow && e.t < 0.16 ? e.follow() : null;
  q && ((e.x = q.x), (e.y = q.y));
  for (const n of ["back", "front"]) {
    const im = e[n], c = F[n];
    if (!im) continue;
    if (!c) { im.setVisible(!1); continue; }
    im.setVisible(!0).setFrame(c.fr).setPosition(Math.round(e.x) + (e.flip ? -c.dx - c.w : c.dx), Math.round(e.y) + (e.flipY ? -c.dy - c.h : c.dy));
  }
}
function play(W, kind, x, y, dir, o = {}) {
  const s = setOf(W), A = s?.art[kind];
  if (!A) return !1;
  const sc = W.ws.scene, flip = dir < 0, img = (d) => sc.add.image(0, 0, A.tex).setOrigin(0).setDepth(d).setFlip(flip, !!o.flipY);
  const e = { s, A, t: 0, x, y, flip, flipY: o.flipY, follow: o.follow, back: A.list.some((f) => f.back) ? img(9) : null, front: img(o.depth ?? 30) };
  (s.live = (s.live ?? 0) + 1), stage(sc).push(e), show(e);
  return !0;
}

// 매 장면: 지금 무기의 그림을 시간 예산 안에서 굽는다
export function tick(W) {
  const s = setOf(W);
  if (!s?.jobs.length || W.ws.scene.fx?.hitstop > 0) return;
  const t0 = performance.now();
  do bakeStep(W.ws.scene, s); while (s.jobs.length && performance.now() - t0 < BUDGET);
}
// 휘두름: 지금 타가 도는 방향을 보고 한 번만 튼다. 참 = 예전 잔상은 그리지 않는다
export function swing(W, p, wp) {
  const c = W.cur;
  if (!c || !setOf(W)) return !1;
  if (c._tfx !== void 0) return c._tfx;
  const turn = wp.a - wp.aFrom, last = c.idx === W.def.combo.length - 1 && c.idx > 0;
  if (Math.abs(turn) < 0.3 && wp.i === 2 && wp.u < 0.6) return !1; // 아직 방향을 모른다
  const kind = Math.abs(turn) < 0.3 || W.id === "gauntlet" ? (last ? "lunge" : "jab") : last ? "fin" : turn > 0 ? "down" : "up";
  c._tk = kind;
  // 2티어부터: 티어마다 모양이 전혀 다른 pixelFX 근접 그림 (tools/fxlist.mjs CUT · STAB — 묶음 t{g}_속성 cut · stab). 찌르기 타는 찌르기 그림, 마무리 타는 더 크게
  const g = tierOf(W);
  if (0 && g >= 2) { // 12/21: 근접 휘두름은 tiertrail.js(실제 궤적)가 맡는다 — hero.js drawSmear는 이 함수를 더 부르지 않는다
    let pk = FXT.packOf(g, FXP.colOf(String(W.def.element ?? "").split(/[+_]/)[0] || "phys"));
    FXP.ready(pk) || ((pk = FXT.packOf(g, "phys")), FXP.ready(pk) || FXP.need(W.ws.scene, pk));
    if (FXP.ready(pk)) {
      // 무기 종류마다 다른 사다리 (tools/fxlist.mjs): 창 = 찌르기 · 망치 = 둔기 · 쌍검 · 너클 = 빠른 무기 · 나머지 = 베기
      const fam = W.id === "spear" ? "stab" : W.id === "hammer" ? "blunt" : W.id === "dual" || W.id === "gauntlet" ? "quick" : "cut";
      const R = Math.max(0.9, Math.min(1.1, (c.step?.range ?? 45) / 45)), sc = W.ws.scene, d = p.facing < 0 ? -1 : 1, front = fam === "blunt" && g <= 3 ? [d * 30, -12] : [0, 0]; // 2~3 둔기는 맞는 자리 그림 → 앞으로
      const sp = FXT.run(0, () => FXP.play(sc, pk, fam, p.cx + front[0], p.body.y + front[1], { depth: 30, flip: d < 0, follow: () => ({ x: p.cx + front[0], y: p.body.y + front[1] }) }));
      sp && sp.setScale(R * (last ? 1.1 : 1)); // 크기는 구운 그림이 티어마다 정한다 — 늘려 키우면 도트가 뭉개진다
      if (sp) return (c._tfx = !0);
    }
  }
  return (c._tfx = play(W, kind, p.cx, p.body.y, p.facing, { follow: () => ({ x: p.cx, y: p.body.y }) }));
}
let frame = -1, nHit = 0;
export function hit(sc, T, C, big) {
  const W = sc.player?.weapons;
  if (TOUCH.active || !W || C.weaponId !== W.id || !itemOf(W) || !(C.source === "weapon" || C.source === "special")) return; // 휴대폰은 hitpunch.js 그림을 티어만큼 키운다
  const f = sc.game.loop.frame;
  f === frame ? nHit++ : ((frame = f), (nHit = 0));
  if (nHit >= 3) return;
  const d = C.dir < 0 ? -1 : 1;
  play(W, (big || W.cur?._tk === "fin" || W.cur?._tk === "lunge") && !nHit ? "hitB" : "hit", T.body.x - d * 3, T.body.y - Math.min(T.body.h * 0.55, 30), d, { flipY: W.cur?._tk === "up", depth: 31 });
}
export const land = (W, x, y, dir) => play(W, "land", x, y, dir);
