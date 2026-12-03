// 타격 순서 (품질 계획 ② 2-1): 한 번의 타격을 시간 순서대로
//   0ms 멈춤 시작 (무기 무게마다 길이) · 멈춤 동안 맞은 적만 맞은 방향으로 1px 떨림(주인공 · 세상은 정지)
//   멈춤 끝 → 파편이 벤 방향 부채꼴로 튀고, 카메라가 그 방향으로 밀렸다가 150ms에 돌아옴
//   멈춤 끝 + 60ms → 피해 숫자
//   수치는 balance.js HITFEEL. 화면 흔들림 설정을 끄면 카메라 밀림도 0
import { HITFEEL as H } from "./balance.js";

const WEIGHT = { dual: "quick", gauntlet: "quick", greatsword: "two", hammer: "two", scythe: "two" };
export const weightOf = (weaponId) => WEIGHT[weaponId] ?? "one";

// 장면마다 상태 하나
function st(sc) {
  if (sc.__hf && sc.__hf.sc === sc) return sc.__hf;
  const S = (sc.__hf = { sc, log: [], end: 0, frozen: [], armed: null, nums: [], kick: null, bits: [], tick: 0 });
  sc.events.on("postupdate", () => post(S));
  sc.events.once("shutdown", () => { for (const b of S.bits) b.o.destroy(); S.bits = []; sc.__hf = null; });
  return S;
}

// 이 타격의 멈춤 길이 (초) — 상한 안에서 늘어나는 만큼만
export function stopFor(sc, C, crit) {
  const S = st(sc), w = H[weightOf(C.weaponId)], now = performance.now();
  let d = crit ? w.crit : C.heavy ? w.heavy : w.base;
  S.log = S.log.filter((e) => now - e.t < H.win * 1000);
  const used = S.log.reduce((a, e) => a + e.d, 0), cur = Math.max(0, sc.fx.hitstop);
  const add = Math.max(0, Math.min(d - cur, H.cap - used));
  add > 0 && S.log.push({ t: now, d: add });
  return Math.max(cur, Math.min(d, cur + add));
}

// 무기 · 특수 타격 하나: 멈춤 · 떨림 · (멈춤 끝) 파편 · 카메라 · 숫자
export function onHit(sc, T, C, crit, shakeOn, numArgs) {
  const S = st(sc), dur = stopFor(sc, C, crit);
  dur > 0 && sc.fx.stop(dur);
  const spr = T.sprite;
  spr && !S.frozen.some((f) => f.spr === spr) && S.frozen.push({ spr, x: spr.x, dir: C.dir || 1 });
  const w = H[weightOf(C.weaponId)], px = crit || C.heavy ? w.push[1] : w.push[0];
  const ang = C.ang ?? (C.dir < 0 ? Math.PI : 0) + (C.dir < 0 ? 1 : -1) * 0.25;
  // 멈춤이 끝나면 할 일 (여럿을 같이 때리면 가장 센 카메라 밀림 하나)
  const ev = { x: T.body.x - (C.dir || 1) * 2, y: T.body.y - T.body.h / 2, ang, mat: T.def?.mat ?? T.mat, crit };
  S.armed ??= { evs: [], push: 0, dir: 1 };
  S.armed.evs.length < 6 && S.armed.evs.push(ev);
  shakeOn && px > S.armed.push && ((S.armed.push = px), (S.armed.dir = C.dir || 1));
  numArgs && S.nums.push({ T, args: numArgs, at: 0, hitT: performance.now() });
  sc.__hfRec?.push({ k: "hit", w: weightOf(C.weaponId), weapon: C.weaponId, dur, crit, heavy: !!C.heavy, dir: C.dir || 1, t: performance.now() });
}

function post(S) {
  const sc = S.sc, now = performance.now(), frozen = sc.fx && sc.fx.hitstop > 0;
  S.tick++;
  if (frozen) {
    // 맞은 적만 1px 떨림 (한 장 걸러)
    for (const f of S.frozen) f.spr.active && (f.spr.x = f.x + (S.tick & 1 ? f.dir : 0));
  } else {
    for (const f of S.frozen) f.spr.active && Math.abs(f.spr.x - f.x) <= 1 && (f.spr.x = f.x);
    S.frozen.length = 0;
    if (S.armed) {
      const A = S.armed;
      S.armed = null;
      for (const e of A.evs) debris(sc, e.x, e.y, e.ang, e.mat, e.crit ? 7 : 4);
      A.push > 0 && (S.kick = { t: now, x: A.dir * A.push });
      sc.__hfRec?.push({ k: "release", push: A.push * A.dir, n: A.evs.length, t: now });
      for (const n of S.nums) n.at || (n.at = now + H.numDelay);
    }
  }
  // 피해 숫자 (멈춤 끝 + 60ms) — 그때 적의 머리 위
  if (S.nums.length) {
    S.nums = S.nums.filter((n) => {
      if (!n.at || now < n.at) return !0;
      const [, , ...rest] = n.args, b = n.T.body;
      sc.fx.number(b.x, b.y - b.h - 2, ...rest);
      sc.__hfRec?.push({ k: "num", delay: now - n.hitT });
      return !1;
    });
  }
  // 파편
  const dt = frozen ? 0 : Math.min(0.05, sc.game.loop.delta / 1000);
  if (dt > 0 && S.bits.length) {
    S.bits = S.bits.filter((b) => {
      b.life -= dt;
      if (b.life <= 0) return b.o.destroy(), !1;
      b.vy += b.g * dt, b.x += b.vx * dt, b.y += b.vy * dt;
      const sol = sc.collider?.solidAtPx?.(b.x, b.y);
      sol && (b.vy > 0 ? ((b.y -= b.vy * dt), (b.vy *= -0.35), (b.vx *= 0.6)) : ((b.x -= b.vx * dt), (b.vx *= -0.4)));
      b.o.setPosition(Math.round(b.x), Math.round(b.y)).setAlpha(Math.min(1, b.life / b.fade));
      return !0;
    });
  }
}

// 카메라 밀림 (px): 멈춤 끝에 바로 밀리고 150ms 동안 돌아옴
export function camKick(sc) {
  const K = sc.__hf?.kick;
  if (!K) return 0;
  const u = (performance.now() - K.t) / H.camBack;
  if (u >= 1) return (sc.__hf.kick = null), 0;
  return K.x * (1 - u) * (1 - u);
}

// 파편: 벤 방향 부채꼴 (재질별 모양은 2-2에서 채움 — 지금은 쇳빛 섬광 조각)
const MAT_BITS = {
  _: { cols: [0xfff4dc, 0xe8d8b8, 0xc8bca4], sp: [90, 190], g: 520, life: [0.18, 0.34], size: [1, 2] },
};
export function debris(sc, x, y, ang, mat, n) {
  const S = st(sc), M = MAT_BITS[mat] ?? MAT_BITS._, fan = (H.fan * Math.PI) / 180;
  for (let i = 0; i < n; i++) {
    if (S.bits.length >= 120) S.bits.shift().o.destroy();
    const a = ang + (Math.random() * 2 - 1) * fan, sp = M.sp[0] + Math.random() * (M.sp[1] - M.sp[0]);
    const sz = Math.random() < 0.5 ? M.size[0] : M.size[1], life = M.life[0] + Math.random() * (M.life[1] - M.life[0]);
    const o = sc.add.rectangle(x, y, sz, sz, M.cols[i % M.cols.length]).setDepth(21.4);
    S.bits.push({ o, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: M.g, life, fade: life * 0.6, a });
    sc.__hfRec?.push({ k: "bit", a });
  }
}
// 땅이 밀릴 때 (세계 다시 맞추기)
export function shift(sc, T) {
  const S = sc.__hf;
  if (!S) return;
  for (const b of S.bits) b.x -= T;
  for (const f of S.frozen) f.x -= T;
}
// 검사용: 최근 파편 방향들
export const _state = (sc) => sc.__hf;
