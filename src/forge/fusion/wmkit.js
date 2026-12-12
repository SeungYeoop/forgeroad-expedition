// 무기+마법 융합 부품 (5단계): 칼끝에 맺히는 마법 물체(held) · 날아가는 마법 물체(fly) · 무기로 칠 수 있는 월드 마법 물체(prop) · 화살 · 볼트에 싣기(ride)
//   쌍마다 조합책(fusion/wm/W*.js)이 이 부품 + 주문 도구 A(spells.js mkA)를 섞어 쓴다. 수치는 balance.js FUSE_FX.wm
//   K = run.js 무기 문맥 { ws, p, sc, st } · A = 주문 도구 (A.K = 주문 문맥: tin · near · gy · ent · hit)
import * as ART from "./wmart.js";
import * as FX from "./fxart.js";
import * as PFX from "../pfx.js";
import { PAL5 } from "../pfx.js";

export const PI = Math.PI;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const now = () => performance.now();
export const tx = (t) => t.body.x, ty = (t) => t.body.y - t.body.h / 2, gy = (t) => t.body.y;
export const fd = (K) => K.p.facing;
export const alive = (t) => t && !t.dead && !t.removed;
export const foes = (K) => (K.sc.enemies ?? []).filter(alive);
export const isBoss = (t) => t.kind === "boss" || t.isBoss;
export const light = (t) => !(isBoss(t) || t.isElite || (t.heavy ?? 0) >= 0.5);
export const lastHit = (C, K) => C?.idx === K.ws.def.combo.length - 1;
export const once = (C, k) => (!C || C[k] ? !1 : (C[k] = 1));
export const every = (K, k, ms) => { const n = now(), T = (K.st._ev ??= {}); return n - (T[k] ?? -1e9) < ms ? !1 : ((T[k] = n), !0); };
export const reach = (K) => K.ws.def.combo[0]?.range ?? 40;
export const pal = (el) => PAL5[el] ?? PAL5.arcane;
// 가벼운 냉기: 쌓여 얼지 않는 둔화 (좌클릭 덤 — '빙결' 글자가 남발되지 않게)
export const chill = (t, p = 0.3, d = 1.4) => t && !t.dead && t.statuses?.apply({ type: "chill", chance: 1, dur: d, power: p }, 0);
export const holding = (K) => !!K.sc.inp?.attackHeld;
// 무기 끝 자리 (휘두르는 팔 높이) — f: 사거리 비율
export const tip = (K, f = 0.85, dy = -22) => ({ x: K.p.cx + K.p.facing * reach(K) * f, y: K.p.body.y + dy });
export const near = (A, x, y, r = 160, n = 1, exc) => A.K.near(x, y, r, n, exc);
export const nearFoe = (A, x, y, r = 160, exc) => A.K.near(x, y, r, 1, exc)[0] ?? null;
export const angTo = (x0, y0, t) => Math.atan2(ty(t) - y0, tx(t) - x0);
export const groundY = (A, x, y) => A.K.gy(x, y);

// 그림 하나 (애니가 있으면 돌림)
export function spr(sc, key, x, y, o = {}) {
  const s = sc.add.sprite(x, y, key, 0).setDepth(o.depth ?? 26);
  sc.anims.exists(`${key}_anim`) ? s.play(`${key}_anim`) : sc.anims.exists(key) && s.play(key);
  o.origin && s.setOrigin(...o.origin);
  o.scale && s.setScale(o.scale);
  o.rot !== void 0 && s.setRotation(o.rot);
  o.flip && s.setFlipX(!0);
  o.alpha !== void 0 && s.setAlpha(o.alpha);
  o.tint && s.setTint(o.tint);
  return s;
}
// 원소 구 그림 키 (크기 0~3)
export const orbKey = (sc, el, s) => ART.orb(sc, el, Math.max(0, Math.min(3, s)));
export const orbR = (s) => ART.ORB_R[Math.max(0, Math.min(3, s))];

// ── 날아가는 마법 물체 ──
//   o: key · x · y · vx · vy (또는 ang + speed) · grav · life · r · pierce · m(피해 배수) · el · st · kb · up
//      spinV(돌기) · face(진행 방향으로 돌림) · terrain(벽에 닿으면 끝, 기본 true) · trail(꼬리 속성, 0 = 없음)
//      hit(t, P) · end(x, y, P, why) · tick(P, dt) · cd(같은 적 다시 맞는 간격)
export function fly(A, o) {
  const sc = A.sc, K = A.K;
  const vx0 = o.vx ?? Math.cos(o.ang ?? 0) * (o.speed ?? 300), vy0 = o.vy ?? Math.sin(o.ang ?? 0) * (o.speed ?? 300);
  const s = o.s ?? spr(sc, o.key, o.x, o.y, { depth: o.depth ?? 27, scale: o.scale });
  const P = { s, x: o.x, y: o.y, vx: vx0, vy: vy0, age: 0, hits: new Map(), pierce: o.pierce ?? 0, dead: !1, r: o.r ?? 8, o };
  P.kill = (why = "kill") => { if (P.dead) return; P.dead = !0; e.t = 0; o.end?.(P.x, P.y, P, why); o.keep || s.destroy(); };
  const e = {
    dur: o.life ?? 1.6,
    upd: (e, dt) => {
      if (P.dead) return;
      P.age += dt;
      P.vy += (o.grav ?? 0) * dt;
      o.home && P.age > (o.homeAfter ?? 0) && (() => { const t = nearFoe(A, P.x, P.y, o.homeR ?? 220); if (!t) return; const a = Math.atan2(ty(t) - P.y, tx(t) - P.x), sp = Math.hypot(P.vx, P.vy), cur = Math.atan2(P.vy, P.vx); let d = a - cur; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; const na = cur + Math.max(-o.home * dt, Math.min(o.home * dt, d)); P.vx = Math.cos(na) * sp, P.vy = Math.sin(na) * sp; })();
      P.x += P.vx * dt, P.y += P.vy * dt;
      o.tick?.(P, dt);
      if (P.dead) return;
      s.setPosition(P.x, P.y);
      o.face && s.setRotation(Math.atan2(P.vy, P.vx));
      o.spinV && s.setRotation(s.rotation + o.spinV * dt);
      o.trail !== 0 && Math.random() < (o.trailP ?? 0.8) && A.trail(P.x - P.vx * 0.02, P.y - P.vy * 0.02, o.trail ?? o.el);
      if (o.terrain !== !1 && sc.collider?.solidAtPx?.(P.x, P.y)) return P.kill("wall");
      for (const [k, v] of P.hits) P.hits.set(k, v - dt);
      for (const t of K.tin(P.x, P.y, P.r)) {
        if ((P.hits.get(t) ?? 0) > 0 || P.hits.has(t) && !o.cd) continue;
        P.hits.set(t, o.cd ?? 99);
        o.m !== 0 && A.hit(t, o.m ?? 0.5, { el: o.el, hel: o.el, st: o.st, kb: o.kb ?? 140, up: o.up, dir: Math.sign(P.vx) || 1, ...(o.ho ?? {}) });
        o.hit?.(t, P);
        if (P.dead) return;
        if (P.pierce-- <= 0) return P.kill("hit");
      }
    },
    end: () => P.dead || P.kill("time"),
    onShift: (T) => ((P.x -= T), s.setPosition(P.x, P.y)),
  };
  K.ent(e);
  P.e = e;
  return P;
}

// ── 칼끝에 맺힌 마법 물체: 무기 끝을 따라다니며, 단계(lvl)마다 그림이 바뀌고(키운 만큼 큼), 쳐 날리거나 터뜨린다 ──
//   o: el · lvl · key(lvl) → 그림 키 · at(K) → 자리 · max · life(손대지 않으면 사라지는 초)
export function held(A, K, name, o = {}) {
  const sc = A.sc;
  let H = K.st[name];
  if (H && !H.gone) return H;
  const keyOf = o.key ?? ((l) => orbKey(sc, o.el, l));
  H = { lvl: o.lvl ?? 0, max: o.max ?? 3, gone: !1, el: o.el, idle: 0 };
  H.s = spr(sc, keyOf(H.lvl), 0, 0, { depth: 28 });
  const at = o.at ?? ((K) => tip(K, 0.95, -24));
  const place = () => { const q = at(K); H.x = q.x, H.y = q.y + (o.bob === 0 ? 0 : Math.sin(sc.time.now / 140) * 1); H.s.setPosition(H.x, H.y); o.flip && H.s.setFlipX(K.p.facing < 0); };
  place();
  H.set = (l) => {
    const n = Math.max(0, Math.min(H.max, l));
    H.idle = 0;
    if (n === H.lvl) return H;
    H.lvl = n;
    H.s.setTexture(keyOf(n), 0), sc.anims.exists(`${keyOf(n)}_anim`) && H.s.play(`${keyOf(n)}_anim`);
    A.puff("spark", H.x, H.y, 3 + n * 2, o.el);
    return H;
  };
  H.grow = (d = 1) => H.set(H.lvl + d);
  H.drop = () => { if (H.gone) return; H.gone = !0; e.t = 0; H.s.destroy(); K.st[name] === H && (K.st[name] = null); };
  // 떼어 날림: 같은 그림이 그대로 날아간다 (o2 = fly 옵션)
  H.launch = (o2 = {}) => {
    if (H.gone) return null;
    const s = H.s;
    H.gone = !0, (e.t = 0), K.st[name] === H && (K.st[name] = null);
    return fly(A, { s, x: H.x, y: H.y, el: o.el, ...o2 });
  };
  const e = { dur: 999, upd: (e, dt) => { if (H.gone) return; place(); H.idle += dt; o.frame?.(H, dt); (o.life && H.idle > o.life) && (A.puff("smoke", H.x, H.y, 4, o.el), H.drop()); }, end: () => H.gone || H.drop() };
  A.K.ent(e);
  K.st[name] = H;
  return H;
}

// ── 월드에 놓이는 마법 물체: 벽 · 기둥 · 바위 · 구름 … 무기로 치면(onStrike) 부서지거나 날아간다 ──
//   o: key · x · y(바닥이면 땅 높이) · w · h(판정) · origin · life · strike(A, K, P, dir, C) · shot(A, K, P, pr) · tick(P, dt) · end(P, why)
//   P.cx · P.cy = 판정 가운데. 무기 휘두름 판정 상자가 겹치면 strike
export function prop(A, K, o) {
  const sc = A.sc;
  const s = o.s ?? (o.key ? spr(sc, o.key, o.x, o.y, { depth: o.depth ?? 9.6, origin: o.origin ?? [0.5, 1], scale: o.scale }) : null);
  const P = { s, x: o.x, y: o.y, w: o.w ?? 20, h: o.h ?? 40, age: 0, dead: !1, o, hp: o.hp ?? 1 };
  P.box = () => (o.origin?.[1] === 0.5 ? [P.x - P.w / 2, P.y - P.h / 2, P.x + P.w / 2, P.y + P.h / 2] : [P.x - P.w / 2, P.y - P.h, P.x + P.w / 2, P.y]);
  P.kill = (why = "kill") => { if (P.dead) return; P.dead = !0; e.t = 0; K.st.props = (K.st.props ?? []).filter((q) => q !== P); o.end?.(P, why); o.keep || s?.destroy(); };
  const e = {
    dur: o.life ?? 5,
    upd: (e, dt) => { if (P.dead) return; P.age += dt; o.tick?.(P, dt); s && !P.dead && s.setPosition(P.x, P.y); e.t < 0.4 && s && s.setAlpha(Math.max(0, e.t / 0.4)); },
    end: () => P.dead || P.kill("time"),
    onShift: (T) => ((P.x -= T), s?.setPosition(P.x, P.y)),
  };
  A.K.ent(e);
  P.e = e;
  (K.st.props ??= []).push(P);
  while (K.st.props.length > (o.cap ?? 8)) K.st.props[0].kill("cap");
  return P;
}
// 상자 겹침으로 물체 치기 (휘두름 · 특수 공용)
export function strikeProps(A, K, x0, x1, y0, y1, dir, C) {
  const out = [];
  for (const P of [...(K.st.props ?? [])]) {
    if (P.dead || !P.o.strike) continue;
    const [a, b, c, d] = P.box();
    if (Math.min(x0, x1) < c && Math.max(x0, x1) > a && y0 < d && y1 > b) out.push(P), P.o.strike(A, K, P, dir, C);
  }
  return out;
}
// 휘두름 판정 상자 (엔진 weaponset의 hitRect와 같은 모양)
export function swingBox(K, C, pad = 10) {
  const p = K.p, E = C?.step ?? K.ws.def.combo[0], R = (E.range ?? 40) + pad, back = E.back ?? 0, d = C?.dir ?? p.facing, y = p.cy + (E.offsetY ?? 0), h = (E.height ?? 30) + 20;
  return d > 0 ? [p.cx - back, p.cx + R, y - h / 2, y + h / 2] : [p.cx - R, p.cx + back, y - h / 2, y + h / 2];
}

// ── 화살 · 볼트 · 마력탄에 마법 싣기: 투사체를 따라다니는 그림 + 맞을 때 · 끝날 때 ──
//   pr = 엔진 투사체(풀에서 다시 쓰이므로 표식 tok으로 확인). o: key · el · hit(t, x, y) · end(x, y) · frame(R, dt) · hide(원래 화살 그림 숨김)
let TOK = 1;
export function ride(A, K, pr, o = {}) {
  if (!pr) return null;
  const sc = A.sc, tok = (pr._fzTok = TOK++);
  const s = o.key ? spr(sc, o.key, pr.x, pr.y, { depth: 26 }) : null;
  o.hide && pr.sprite.setAlpha(0);
  const R = { pr, tok, s, x: pr.x, y: pr.y, done: !1, o };
  pr.hit && (pr.hit = { ...pr.hit, fzRide: R });
  R.finish = (why) => { if (R.done) return; R.done = !0; e.t = 0; s?.destroy(); o.hide && pr._fzTok === tok && pr.sprite.setAlpha(1); why !== "hit" && o.end?.(R.x, R.y, R); };
  R.onHit = (t) => { if (R.done) return; o.hit?.(t, R.x, R.y, R); (o.once ?? !0) && pr.pierce <= 0 && R.finish("hit"); };
  const e = {
    dur: 6,
    upd: (e, dt) => {
      if (R.done) return;
      if (!pr.active || pr._fzTok !== tok) return R.finish("end");
      R.x = pr.x, R.y = pr.y;
      s && s.setPosition(pr.x, pr.y).setRotation(o.face ? Math.atan2(pr.vy, pr.vx) : s.rotation + (o.spinV ?? 0) * dt);
      o.trail !== 0 && Math.random() < 0.7 && A.trail(pr.x, pr.y, o.trail ?? o.el);
      o.frame?.(R, dt);
    },
    end: () => R.finish("time"),
    onShift: (T) => ((R.x -= T)),
  };
  A.K.ent(e);
  return R;
}

// ── 눈에 보이는 도움 ──
// 무기 궤적 모양 그대로의 속성 호 (휘두름이 그 마법으로 그려짐)
export function arc(A, K, C, el, o = {}) {
  const p = K.p, d = C?.dir ?? p.facing, r = o.r ?? reach(K) * 0.8, a0 = o.a0 ?? -1.3, a1 = o.a1 ?? 1.0;
  const x = p.cx + d * (o.dx ?? 4), y = p.cy + (o.dy ?? -2);
  A.slash(x, y, r, d > 0 ? a0 : PI - a0, d > 0 ? a1 : PI - a1, el, o.w ?? 7, o.dur ?? 220);
}
// 앞으로 곧게 찌른 줄 (찌르기 무기의 속성 줄기)
export function thrust(A, K, el, len, o = {}) {
  const p = K.p, d = p.facing, y = p.body.y + (o.dy ?? -22), x0 = p.cx + d * (o.from ?? 10);
  A.bolt(x0, y, x0 + d * len, y + (o.ey ?? 0), el, o.w ?? 2, o.dur ?? 150);
}
export const burst = (sc, el, size, x, y) => PFX.play(sc, PFX.PAL5[el] ? el : "arcane", "burst", size, x, y);
export const icewall = (sc) => FX.iceWall(sc);
export const shardKey = (sc) => FX.iceShard(sc);
export const fireball = (sc) => FX.fireBall(sc);
export { ART };

// ── 쌓아 두기: 칼날에 꿰인 구슬 · 하늘에 맺힌 운석 · 장전된 독침 … 여러 개를 자리 함수대로 붙들고 있다가 하나씩 · 한꺼번에 꺼낸다 ──
//   o: key(i) → 그림 키 · pos(K, i, n) → { x, y, rot } · max · life(손대지 않으면 사라짐)
export function stash(A, K, name, o = {}) {
  let S = K.st[name];
  if (S && !S.gone) return S;
  const sc = A.sc;
  S = { list: [], gone: !1, idle: 0 };
  const place = () => S.list.forEach((s, i) => { const q = o.pos(K, i, S.list.length); s.setPosition(q.x, q.y); q.rot !== void 0 && s.setRotation(q.rot); q.flip !== void 0 && s.setFlipX(q.flip); });
  S.add = (n = 1) => { for (let k = 0; k < n && S.list.length < (o.max ?? 3); k++) { const s = spr(sc, o.key(S.list.length), K.p.cx, K.p.cy, { depth: 28 }); S.list.push(s); const q = o.pos(K, S.list.length - 1, S.list.length); A.puff("spark", q.x, q.y, 3, o.el); } S.idle = 0; place(); return S.list.length; };
  // 꺼내기: 그림과 자리를 넘겨주고(fn(sprite, x, y, i)) 목록에서 뺀다
  S.take = (fn, n = S.list.length) => { const out = S.list.splice(0, n); out.forEach((s, i) => fn ? fn(s, s.x, s.y, i) : s.destroy()); S.idle = 0; return out.length; };
  S.clear = () => { S.list.forEach((s) => s.destroy()); S.list = []; };
  S.drop = () => { if (S.gone) return; S.gone = !0; e.t = 0; S.clear(); K.st[name] === S && (K.st[name] = null); };
  Object.defineProperty(S, "n", { get: () => S.list.length });
  const e = { dur: 999, upd: (e, dt) => { if (S.gone) return; place(); S.idle += dt; o.life && S.idle > o.life && S.list.length && (S.list.forEach((s) => A.puff("smoke", s.x, s.y, 2, o.el)), S.clear()); }, end: () => S.gone || S.drop() };
  A.K.ent(e);
  K.st[name] = S;
  return S;
}
// 날 위 자리: 손에서 칼끝까지 i번째 (칼날에 꿰인 것)
export const onBlade = (K, i, n, gap = 9, dy = -22) => ({ x: K.p.cx + K.p.facing * (reach(K) * 0.95 - i * gap), y: K.p.body.y + dy });
