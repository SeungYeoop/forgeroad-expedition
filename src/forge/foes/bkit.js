// 새 지역 몬스터 행동 도구 — 생성기(brain)가 조합해서 쓴다. 공격은 늘 예고(wind) → 타격(atk) → 여운(rec)
//   e: 엔진 적 · A: core.js 행동 도구 (walk·stop·flyTo·play·once·tele·melee·shoot·zone·fxSlash·fxHeavy·burst·shake·sound·afflict)
import { FOE_TEMPO } from "../balance.js";
export const DT = 1 / 60;
export const now = (e) => e.life;
export const POIS = (p = 0.15, d = 3) => ({ type: "poison", chance: 1, dur: d, power: p });
export const CHILL = (p = 0.4, d = 1.5) => ({ type: "chill", chance: 1, dur: d, power: p });
export const BURN = (p = 0.15, d = 2.5) => ({ type: "burn", chance: 1, dur: d, power: p });
export const STUN = (d = 0.6) => ({ type: "stun", chance: 1, dur: d });
export const BLEED = (p = 0.12, d = 3) => ({ type: "bleed", chance: 1, dur: d, power: p });
export const hop = (e, dir, vx, vy) => ((e.body.vy = -vy), (e.body.vx = dir * vx), (e.facing = dir || e.facing));
export const dirTo = (A) => Math.sign(A.dx) || 1;
// 쿨다운 (M[k]가 지났는가 / 다시 걸기)
export const ready = (e, k) => now(e) >= (e.fz.mem[k] ?? 0);
export const cool = (e, k, a, b = a) => (e.fz.mem[k] = now(e) + (a + Math.random() * (b - a)) * FOE_TEMPO.cd); // 템포: 재사용 대기 줄임
// 착지까지 기다리기
export function* land(e, A, maxT = 2) {
  yield 0.06;
  for (let t = 0; !A.ground && t < maxT; t += DT) yield 0;
}
// ── 평소 (알아채기 전) ──
// 걷는 것: 어슬렁 걷다 멈춰 두리번
export function* wander(e, A, o = {}) {
  const M = e.fz.mem;
  if (M.lookT > 0) {
    M.lookT -= DT;
    A.play(o.idle ?? "idle"), A.stop(0.3);
    Math.random() < 0.01 && (e.facing = -e.facing);
  } else if (o.still) A.play(o.idle ?? "idle"), A.stop(0.3);
  else {
    A.play(o.move ?? "move");
    A.walk(M.wd ?? 1, o.speed ?? 28);
    Math.random() < 0.006 && (M.wd = -(M.wd ?? 1));
    Math.random() < 0.005 && (M.lookT = 1 + Math.random() * 1.6);
    // 집에서 너무 멀어지면 돌아선다
    Math.abs(e.cx - e.homeX) > (o.range ?? 90) && (M.wd = Math.sign(e.homeX - e.cx) || 1);
  }
  yield 0;
}
// 나는 것: 집 둘레를 느리게 맴돈다
export function* hover(e, A, o = {}) {
  const M = e.fz.mem;
  M.ph = (M.ph ?? Math.random() * 6) + DT;
  A.play(o.idle ?? "idle");
  A.flyTo(e.homeX + Math.sin(M.ph * (o.f ?? 0.7)) * (o.rx ?? 50), (e._hy ?? e.body.y) + Math.cos(M.ph * 1.3) * (o.ry ?? 10), o.speed ?? 40);
  yield 0;
}
// 처음 알아챔: 움찔 (alert 동작이 있으면 그것, 없으면 wind 일부)
export function* notice(e, A, o = {}) {
  const M = e.fz.mem;
  if (M.seen) return;
  M.seen = 1;
  A.face(), A.stop(1);
  o.sound && A.sound(o.sound, o.vol ?? 0.35);
  if (o.anim) yield A.once(o.anim);
  else yield 0.25;
  o.jump && A.ground && !e.def.flying && (hop(e, e.facing, 0, o.jump), yield* land(e, A));
  yield o.after ?? 0.1;
}
// ── 졸개 부르기 (최대 max마리) ──
export function* summon(e, A, o = {}) {
  const M = e.fz.mem;
  M.kids = (M.kids ?? []).filter((k) => !k.dead && !k.removed);
  if (M.kids.length >= (o.max ?? 3)) return !1;
  A.face(), A.stop(1);
  A.tele(o.tele ?? 0.4);
  yield A.once(o.anim ?? "wind");
  A.sound(o.sound ?? "magic", 0.5);
  for (let k = 0; k < (o.n ?? 2) && M.kids.length < (o.max ?? 3); k++) {
    const x = e.cx + (k % 2 ? 1 : -1) * (o.dx ?? 26) * (1 + k * 0.5), y = e.body.y - (o.dy ?? 4);
    const z = e.host.spawnEnemy(o.id, x, y, { summoned: !0, noGold: !0, camp: e.opts.camp, layer: e.opts.layer });
    z && ((z.aggro = !0), M.kids.push(z), e.host.fx.burst("glow", z.cx, z.cy, 10, o.col ?? 0xfff0a0));
    yield 0.12;
  }
  yield A.once(o.rec ?? "rec") * 0.7;
  return !0;
}
// 적 쪽 웅덩이·장판 (발밑 y에)
export const groundY = (e, x) => {
  const W = e.host.world;
  for (let y = e.body.y - 40; y < e.body.y + 120; y += 4) if (W.solidAtPx(x, y)) return y;
  return e.body.y;
};
// 몸이 반짝 (회복·강화 표시)
export const glowOn = (e, col, n = 8) => e.host.fx.burst("glow", e.cx, e.cy, n, col);

// ══ 1:1 결투 도구 (2026-11-29) ══ — 몬스터가 플레이어를 "읽고" 수를 고른다
// 공격 중 버팀: 이 시간 동안은 밀림·버팀 깎임이 줄어든다 (휘두르는 중에 툭 쳐서 끊기지 않게)
export const armor = (e, t) => (e.fz.armorT = Math.max(e.fz.armorT ?? 0, t));
// 지금 상황: 거리 · 플레이어가 무엇을 하는 중인지 · 내 체력
export function read(e, A) {
  const p = A.p, W = p.weapons, now = e.life;
  const log = e._hitLog ?? [];
  return {
    d: Math.abs(A.dx), ay: Math.abs(A.dy),
    pAtk: !!W?.attacking?.(), // 휘두르는 중 (준비 포함)
    pAir: !p.body.onGround,
    pDash: (p.dashFollowT ?? 9) < 0.5, // 방금 굴렀다
    pBack: p.facing !== (Math.sign(e.cx - p.cx) || 1), // 나에게 등을 보임
    pCast: (p.castT ?? 0) > 0,
    pStun: (p.hurtT ?? 0) > 0 || (p.stunT ?? 0) > 0, // 맞고 휘청이는 중
    pLow: p.hp < p.maxHp * 0.3,
    spam: log.filter((t) => now - t < 2.2).length, // 최근 2.2초 동안 내가 맞은 수
    hp: e.hp / e.maxHp,
  };
}
// 점수로 고르기: opts = { 이름: 점수 } (0 이하 = 못 씀). 바로 전에 쓴 수는 점수를 깎아 같은 수만 되풀이하지 않는다
export function choose(e, opts) {
  //   같은 수는 최대 2번 연속 (세 번째는 점수 0) — 품질 계획 ③ 4-1
  const M = e.fz.mem, list = Object.entries(opts).filter(([k, v]) => v > 0 && !(k === M.lastPick && k === M.lastPick2)).map(([k, v]) => [k, k === M.lastPick ? v * 0.35 : k === M.lastPick2 ? v * 0.7 : v]);
  if (!list.length) return null;
  let t = list.reduce((a, [, v]) => a + v, 0) * Math.random(), pick = list[0][0];
  for (const [k, v] of list) if ((t -= v) <= 0) { pick = k; break; }
  M.lastPick2 = M.lastPick, M.lastPick = pick;
  return pick;
}
// 준비 동작을 한 박자 끌기 (미리 구른 사람 잡기): 준비 마지막 장에서 멈춰 dt초
export function* delay(e, A, name, dt) {
  A.hold(name, 99);
  yield dt;
}

// ══ 무리 싸움 (품질 계획 ③ 3-1, 2026-12-04) ══
//   공격 차례표 · 기다리는 동안 위협 · 협공(뒤로 돌기) · 부르기(끊으면 실패) · 서로 맞힘. 겁(우두머리가 죽음)은 core.think가 모든 몬스터에 건다
const tnow = (e) => e.host.time.now / 1000;
export const live = (o) => !!o && !o.dead && !o.removed && o.sprite?.active !== !1;
// 동시에 덤비는 수: 근접 2 · 원거리 1. 정예는 자리가 차 있어도 받는다(먼저 갖는다) — 대신 일반은 정예 몫만큼 덜 받는다
export const TURN_CAP = { melee: 2, ranged: 1 };
export function turn(e, kind = "melee", hold = 2.4) {
  const h = e.host, T = (h._turns ??= { melee: new Map(), ranged: new Map() }), m = T[kind], t = tnow(e);
  for (const [o, until] of m) (!live(o) || until < t || !o.aggro) && m.delete(o);
  if (m.has(e) || e.isElite || m.size < TURN_CAP[kind]) return m.set(e, t + hold), !0;
  return !1;
}
export const free = (e, kind) => {
  const T = e.host._turns;
  T && (kind ? T[kind].delete(e) : (T.melee.delete(e), T.ranged.delete(e)));
};
// 차례를 기다리는 동안: 거리 keep 언저리에서 맴돌며 노려본다 (가끔 한 발 내딛는 시늉)
export function* menace(e, A, o = {}) {
  const M = e.fz.mem, keep = o.keep ?? 95, d = Math.abs(A.dx);
  if ((M.mnT = (M.mnT ?? 0) - DT) <= 0) (M.mnT = 0.5 + Math.random() * 0.9), (M.mnS = Math.random() < 0.5 ? -1 : 1);
  if (e.def.flying) {
    A.play(o.move ?? "idle");
    A.flyTo(A.p.cx + (Math.sign(e.cx - A.p.cx) || 1) * keep, A.p.body.y - (o.alt ?? 80), e.speed * 0.6);
    A.face();
  } else if (d < keep - 22) A.play(o.back ?? o.move ?? "move"), A.walk(-dirTo(A), e.speed * 0.5), A.face();
  else if (d > keep + 35) A.play(o.move ?? "move"), A.walk(dirTo(A), e.speed * 0.6);
  else if (M.mnS > 0 && M.mnT > 0.35) A.play(o.move ?? "move"), A.walk(dirTo(A) * (M.mnT > 0.6 ? 1 : -1), e.speed * 0.3), A.face();
  else A.play(o.idle ?? "idle"), A.stop(), A.face();
  yield 0;
}
// 협공: 플레이어 한쪽을 다른 몬스터가 막고 있으면 반대쪽(뒤)을 노린다. 돌려주는 값 = 플레이어 기준 내가 설 쪽 (±1)
export function flankSide(e, A, reach = 80) {
  const p = A.p, mine = Math.sign(e.cx - p.cx) || 1;
  for (const o of e.host.enemies) {
    if (o === e || !live(o) || !o.aggro || Math.abs(o.cx - p.cx) > reach || Math.abs(o.body.y - p.body.y) > 40) continue;
    if ((Math.sign(o.cx - p.cx) || 1) === mine) return -mine;
  }
  return mine;
}
// 부르기: 무리마다 한 번. 예고 tele초 동안 맞으면(경직이든 피해든) 실패. 성공하면 근처 같은 무리를 깨우고, 없으면 o.spawn을 부른다
//   o: anim · tele · sound · r 반경 · spawn id · n · onCall(성공 시)
export function* callPack(e, A, o = {}) {
  const h = e.host, key = o.key ?? `${e.opts?.camp ?? "z"}:${e.def.id}`, C = (h._packCalls ??= new Set());
  if (C.has(key)) return !1;
  C.add(key);
  A.face(), A.stop(1);
  const T = o.tele ?? 0.8, hp0 = e.hp, n0 = e._hitLog?.length ?? 0;
  A.tele(T);
  A.once(o.anim ?? "howl", o.fps);
  o.sound && A.sound(o.sound, o.vol ?? 0.5);
  armor(e, 0);
  for (let t = 0; t < T; t += DT) {
    if (e.hp < hp0 || (e._hitLog?.length ?? 0) > n0) return (e.fz.mem.callBroken = 1), !1;
    yield 0;
  }
  let woke = 0;
  for (const z of h.enemies) if (z !== e && live(z) && !z.aggro && z.def.id === (o.same ?? e.def.id) && Math.abs(z.cx - e.cx) < (o.r ?? 420)) (z.aggro = !0), woke++;
  if (!woke && o.spawn) {
    for (let k = 0; k < (o.n ?? 1); k++) {
      const side = k % 2 ? -1 : 1, x = A.p.cx + side * (180 + k * 30);
      const z = h.spawnEnemy(o.spawn, x, e.body.y - 4, { summoned: !0, noGold: !0, camp: e.opts?.camp, layer: e.opts?.layer });
      z && ((z.aggro = !0), woke++, h.fx.burst("dust", z.cx, z.body.y - 2, 6, 0xb8b0a0));
    }
  }
  o.onCall?.(woke);
  return woke;
}
// 서로 맞힘: 돌·돌진이 다른 몬스터도 친다 (피해 = 내 공격력 × mult, 기본 30%). done: 이미 맞은 것 (한 번만)
export function hitFoes(e, x, y, w, h, mult = 0.3, o = {}) {
  const done = o.done ?? new Set();
  let n = 0;
  for (const t of e.host.enemies) {
    if (t === e || done.has(t) || !live(t)) continue;
    const b = t.body;
    if (b.x + b.w / 2 < x || b.x - b.w / 2 > x + w || b.y < y || b.y - b.h > y + h) continue;
    done.add(t), n++;
    t.receive(Math.max(1, e.atk * mult), !1, { knock: o.knock ?? 1.2, dir: Math.sign(t.cx - e.cx) || 1, element: o.el ?? "phys", stagger: o.stagger ?? 0.9, source: "foe" });
  }
  return n;
}
// 쓴 기술 기록 (측정 도구 duel.mjs가 읽는다): 기술을 시작할 때 한 번
export const used = (e, name) => {
  const L = (e.fz.mem.used ??= []);
  L.push(name);
  L.length > 400 && L.shift();
};
// ── 싸움 중 발놀림 (12/11) ── 거리만 맞추고 우두커니 서 있지 않게: 한 번 부르면 한 장면(또는 짧은 뜀 하나)만 움직인다
//   멀 때: 달려옴 · 몰아침(빠르게) · 살금살금 · 멈칫 · 뛰어듦   알맞은 거리: 버팀 · 앞뒤 스텝 · 속임(훅 들어왔다 빠짐) · 물러남 · 뒷걸음 뜀 · 슬금 다가감
//   너무 가까우면 물러난다. o: { lo, hi(가로 거리 px), sp(속도 배율), move, idle(동작 이름) }
const FW_FAR = [["run", 3, 0.5, 1.2], ["rush", 1.4, 0.3, 0.6], ["stalk", 1.4, 0.4, 0.9], ["pause", 0.6, 0.15, 0.35], ["leap", 0.7, 0, 0]];
const FW_MID = [["hold", 1.3, 0.2, 0.6], ["shuffle", 2, 0.6, 1.2], ["feint", 1.2, 0.36, 0.36], ["back", 0.9, 0.3, 0.5], ["hopback", 0.45, 0, 0], ["creep", 1, 0.3, 0.6]];
const pickW = (L) => { let r = Math.random() * L.reduce((s, x) => s + x[1], 0); for (const x of L) if ((r -= x[1]) <= 0) return x; return L[0]; };
export function* footwork(e, A, o = {}) {
  const M = e.fz.mem, F = (M.fw ??= { m: "", t: 0, k: 0 }), d = Math.abs(A.dx), hi = o.hi ?? 90, lo = o.lo ?? Math.max(16, hi - 60), sp = e.speed * (o.sp ?? 1);
  const mv = o.move ?? "move", idle = o.idle ?? "idle", to = dirTo(A), far = d > hi;
  if (d < lo) return void (A.play(mv), A.walk(-to, sp * 0.7), A.face(), yield 0);
  F.t -= DT, (F.k += DT);
  if (F.t <= 0 || F.far !== far) {
    const [m, , a, b] = pickW(far ? FW_FAR : FW_MID);
    (F.m = m), (F.t = a + Math.random() * (b - a)), (F.k = 0), (F.far = far);
  }
  const step = (dir, k, anim = mv) => (A.play(anim), A.walk(dir, sp * k), A.face(), 0);
  switch (F.m) {
    case "run": step(to, 1); break;
    case "rush": step(to, 1.55); break;
    case "stalk": step(to, 0.45); break;
    case "creep": step(to, 0.3); break;
    case "back": step(-to, 0.6); break;
    case "shuffle": step(Math.floor(F.k / 0.2) % 2 ? -to : to, 0.45); break;
    case "feint": F.k < 0.14 ? step(to, 1.5) : step(-to, 0.9); break;
    case "leap":
    case "hopback":
      F.t = 0;
      if (A.ground && !e.def.flying && !A.p?.dead) {
        const fwd = F.m === "leap";
        hop(e, fwd ? to : -to, sp * (fwd ? 1.6 : 1.3), fwd ? 230 : 190);
        A.play(o.leap ?? mv), (e.facing = to);
        yield* land(e, A, 1.2);
        return;
      }
      A.play(idle), A.stop(0.3), A.face();
      break;
    default: A.play(idle), A.stop(0.3), A.face();
  }
  yield 0;
}
