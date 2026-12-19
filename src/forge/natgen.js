// 자연 지형 생성기 — 구역 하나를 "밀도장"(4px 격자의 연속 값, 양수 = 바위)으로 만든다.
//
// 예전 방식(16px 칸 + 45° 경사 칸)으로는 사각형·삼각형·계단 모양을 벗어날 수 없어서, 지형 자체를
// 칸보다 촘촘한 연속 값으로 바꾸었다. 충돌·그림 모두 같은 장을 픽셀마다 쌍선형 보간해 쓰므로
// 보이는 윤곽과 밟는 윤곽이 1px까지 같다.
//
// 만드는 순서 (자연에서 지형이 생기는 과정을 흉내 낸다)
//  지상: 큰·중간·작은 잡음 겹침 → 단층(솟음·꺼짐) → 협곡 → 지층 경도에 따른 풍화(열 침식)
//        → 물길 침식(오목한 비탈) → 잔물결 → 가파른 면만 2D로 비틀어 돌출·오목·처마 → 굴러온 바위
//  땅속: 치즈(큰 공동)·스파게티(구불 통로)·수직 틈 잡음 → 뼈대 굴(입구·출구를 잇는 구불길) → 셀룰러 오토마타
//  하늘: 윗면은 평평하고 아래로 좁아지는 바위섬, 지역마다 모양 규칙이 다르다
//  끝으로 길찾기 검사: 입구에서 모든 출구에 닿고, 빠져나올 수 없는 구덩이가 없을 때까지
//        자연스러운 바위 턱·굴을 덧붙여 고친다 (사각형·45° 경사로 단순화하지 않는다)
import { PKITS } from "./propkits.js";
import { LANDMARK_ZONES, lmDesign } from "./landmarks.js";
import { ARCHI, kit } from "./archi.js";
import { dungeonArchi } from "./archi_dungeon.js";
import { decoKinds, decoKey, decoHeight, decoWidth } from "./natdeco.js";
import { makeNoise, rng, strHash, clamp, lerp, smooth } from "./noise.js";
import { propSize, propHangs } from "./natprops.js";
import { profileOf, profileKey } from "./terrprof.js";
import { BLUEPRINTS } from "./natbp.js";
import * as BAL from "./balance.js";
import { planNodes } from "./nodekits.js";

export const Q = 4; // 격자 간격 (px)
const TS = 16;
// 조각 높이(칸): 위 하늘 250줄 + 지상 56줄 + 땅속 222줄 (main.js의 TOPR·UGR과 같아야 한다)
export const FT = 528;
export const FLOOR = 300, UG_TOP = 306;
// 픽셀 블록 크기: 지형은 8px 네모 블록으로 맞춰진다 (몸 22px ≈ 3블록, 1블록 턱은 걸어서 오른다)
export const BLK = 8;
export const HEAD = 28; // 지나갈 수 있는 최소 높이 (몸 22px + 여유)
const BODY = 22;

// ── 밀도장 ───────────────────────────────────────────
export class ZField {
  constructor(LW, LH) {
    this.LW = LW;
    this.LH = LH;
    this.d = new Float32Array(LW * LH);
    this.WP = (LW - 1) * Q;
    this.HP = (LH - 1) * Q;
  }
  // 구역 안 연속 좌표(px)의 값
  v(x, y) {
    const LW = this.LW;
    let u = x / Q, w = y / Q;
    if (u < 0) u = 0;
    else if (u > LW - 1.000001) u = LW - 1.000001;
    if (w < 0) w = 0;
    else if (w > this.LH - 1.000001) w = this.LH - 1.000001;
    const i = u | 0, j = w | 0, fu = u - i, fv = w - j, k = j * LW + i, d = this.d;
    const a = d[k] + (d[k + 1] - d[k]) * fu, b = d[k + LW] + (d[k + LW + 1] - d[k + LW]) * fu;
    return a + (b - a) * fv;
  }
  // 픽셀 (px, py)가 바위인가 (픽셀 가운데에서 잰다)
  solid(px, py) {
    return this.v(px + 0.5, py + 0.5) > 0;
  }
}

// ── 구역 설계 (캐시) ─────────────────────────────────
const PLANS = new Map();
export const planCache = PLANS;
export function planOf(z, o) {
  const key = `${z.id}:${o.seed}`;
  let P = PLANS.get(key);
  if (P) {
    PLANS.delete(key);
    PLANS.set(key, P);
    return P;
  }
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  let best = null;
  const tries = [];
  for (let a = 0; a < 3; a++) {
    const Q2 = makePlan(z, o, a);
    tries.push(Q2.check);
    if (!best || Q2.check.score > best.check.score) best = Q2;
    // 길(출구·문)이 다 이어지고 갇힘이 작으면 다시 만들지 않는다 (큰 갇힘 = 빠지면 못 나오는 굴은 다른 시도로)
    if (Q2.check.ok || (Q2.check.miss.length === 0 && (Q2.check.traps ?? 0) <= 12)) break;
  }
  best.tries = tries;
  best.seedIn = o.seed;
  best.ms = Math.round(((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0) * 10) / 10;
  while (PLANS.size >= 7) PLANS.delete(PLANS.keys().next().value);
  PLANS.set(key, best);
  noteExits(key, best);
  return best;
}
// ▲▼ 문 자리는 설계 캐시(7개)에서 밀려나도 남겨 둔다 — 문 물체·도착 자리를 찾을 때 쓴다 (2026-11-28)
const EXITS = new Map();
const noteExits = (key, P) => EXITS.set(key, { peak: P.peak ? { x: P.peak.x, y: P.peak.y } : null, deep: P.deep ? { x: P.deep.x, y: P.deep.y } : null });
export const exitsOf = (z, seed) => EXITS.get(`${z.id}:${seed}`) ?? null;

// ── 다른 스레드(natworker)에서 만든 설계를 주고받기 ──
export const planKey = (z, seed) => `${z.id}:${seed}`;
export const hasPlan = (z, seed) => PLANS.has(planKey(z, seed));
const KEEP = ["boss", "base", "props", "kind", "pkey", "seed", "attempt", "W", "WP", "HP", "Ft", "LW", "LH", "isZone", "arenaFrom", "upX", "downX", "gy", "h", "spots", "hzSpots", "pads", "peak", "chest", "deep", "ugTop", "islands", "check", "tries", "ms", "repairs", "trees", "mats", "walls", "feats", "spec", "roomTags", "structs", "hu"];
//   값이 -8 · 0 · 8뿐이면(블록 맞춤이 끝난 보통 구역) 1바이트로 줄인다: 구역당 35MB → 9MB, 읽는 값은 그대로 (12/19)
const tiny = (d) => {
  const o = new Int8Array(d.length);
  for (let i = 0; i < d.length; i++) if ((o[i] = d[i]) !== d[i]) return d;
  return o;
};
export function packPlan(P) {
  P.kind === "ground" && P.h && (P.hu ??= ugSurf(P)); // 화면 스레드에서 세면 폰에서 0.3초 멈춘다 (12/19)
  const data = { d: tiny(P.F.d) };
  for (const k of KEEP) data[k] = P[k];
  const transfer = [data.d.buffer];
  P.gy && transfer.push(P.gy.buffer);
  P.h && transfer.push(P.h.buffer);
  P.hu && transfer.push(P.hu.buffer);
  // 보낸 배열은 이 스레드에서 쓸 수 없게 되므로 캐시에서 뺀다
  PLANS.delete(planKey(P.z, P.seedIn));
  return { data, transfer };
}
export function adoptPlan(z, seed, data) {
  const F = Object.create(ZField.prototype);
  Object.assign(F, { LW: data.LW, LH: data.LH, d: data.d, WP: (data.LW - 1) * Q, HP: (data.LH - 1) * Q });
  const P = { ...data, z, prof: profileOf(z), F };
  delete P.d;
  const key = planKey(z, seed);
  PLANS.delete(key);
  while (PLANS.size >= 7) PLANS.delete(PLANS.keys().next().value);
  PLANS.set(key, P);
  noteExits(key, P);
  return P;
}
export function makePlan(z, o, attempt) {
  const prof = profileOf(z);
  const kind = prof.kind;
  const Ft = o.Ft ?? FT;
  const W = (z.c1 - z.c0) * 32, WP = W * TS, HP = Ft * TS;
  const LW = WP / Q + 1, LH = HP / Q + 1;
  const seed = (Math.imul((o.seed >>> 0) ^ 0x2545f491, 2654435761) ^ strHash(z.id) ^ Math.imul(attempt + 1, 0x9e3779b9)) >>> 0;
  const N = makeNoise(seed), R = rng(seed ^ 0xa511e9b3);
  const isZone = z.kind === "zone";
  // 오른쪽 끝 결투장 자리: 보스 방이 있는 고리 1~2에서는 동쪽 지상 구역만 (다른 방향은 방이 왼쪽 끝·위·아래에 들어선다)
  const arenaFrom = isZone && z.boss && (z.ring > 2 || (bossSide(z).sy === 0 && bossSide(z).sx > 0)) ? WP - 64 * TS : WP;
  const P = {
    z, kind, prof, pkey: profileKey(z), attempt, seed, W, WP, HP, Ft, LW, LH, isZone, arenaFrom,
    F: new ZField(LW, LH), N, R,
    h: null, islands: [], pads: [], peak: null, deep: null, mouths: [], rooms: [], repairs: 0, mats: [], walls: [], feats: [], spec: [], specReq: [],
    upX: isZone && o.up >= 0 ? (o.up - z.c0) * 512 + 256 : -1,
    downX: isZone && o.down >= 0 ? (o.down - z.c0) * 512 + 256 : -1,
  };
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  let t0 = now();
  P.bp = BLUEPRINTS[z.id] ?? null;
  if (kind === "ground") buildGround(P);
  else if (kind === "cave") buildCave(P);
  else buildSky(P);
  P.tm = { build: now() - t0, an: 0, rep: 0 };
  // 위·아래·대각 구역의 보스 방은 지도를 한 번 다 고친 뒤 판다: 실제로 닿는 자리 가운데 그 방향 끝에 복도를 붙인다
  const late = bossLate(P, o);
  late || bossRoom(P, o);
  specks(P);
  blockSnap(P);
  let A;
  // 늦게 판 보스 방 뒤에는 작은 바위 지우기(specks)를 다시 돌리지 않는다: 첫 고치기가 놓은 작은 디딤돌까지 지워 길이 끊긴다
  let spk = !0;
  const nReach = (X) => X.reach.reduce((a, v) => a + (v ? 1 : 0), 0);
  // guard: 고친 뒤 닿는 자리가 2% 넘게 줄면 되돌린다 (목표가 아닌 곳으로 가는 길을 끊는 고치기)
  const fixLoop = (maxRep = o.maxRep ?? 14, guard = !1, fresh = !0) => {
    t0 = now();
    fresh && (A = analyze(P));
    P.tm.an += now() - t0;
    let trapIt = 0;
    for (let it = 0; it < (o.noRepair ? 0 : maxRep) && !A.ok; it++) {
      // 길이 다 이어진 뒤 갇힘 고치기는 몇 번만 (검사 한 번이 비싸다)
      if (A.miss.length === 0 && ++trapIt > 5) break;
      t0 = now();
      // 고치기 전 상태 (고친 뒤 이어졌던 목표가 끊기면 되돌린다)
      const snap = P.F.d.slice();
      const fixed = repair(P, A);
      const t1 = now();
      fixed && (spk && specks(P), blockSnap(P));
      P.tm.rep += now() - t0;
      if (!fixed) break;
      P.repairs++;
      const t2 = now();
      const A0 = A;
      A = analyze(P);
      P.tm.an += now() - t2;
      if (A.miss.some((g) => !A0.miss.includes(g)) || (guard && nReach(A) < nReach(A0) * 0.98)) {
        // 고치다가 이어져 있던 길을 끊었다: 되돌린다 (같은 짝은 다시 고르지 않는다)
        P.F.d.set(snap);
        A = A0;
        if (A0.miss.length === 0) break;
      }
    }
  };
  fixLoop();
  if (late) {
    spk = !1;
    // 방을 판 뒤 문에 못 닿으면(그 자리가 방 자리를 지나는 길로만 닿던 곳) 되돌리고 떨어진 다른 자리로 · 세 번 다 안 되면 맵 끝(옛 자리)
    const keep = ["spec", "walls", "mats", "roomTags", "specReq", "peak", "deep", "peak0", "deep0"], snap = { d: P.F.d.slice() }, A0 = A;
    for (const k of keep) snap[k] = Array.isArray(P[k]) ? P[k].slice() : P[k];
    const back = () => { P.F.d.set(snap.d); for (const k of keep) P[k] = Array.isArray(snap[k]) ? snap[k].slice() : snap[k]; P.boss = null; A = A0; };
    const skip = [];
    for (let k = 0; k < 4; k++) {
      if (!bossRoom(P, o, A, skip, k === 3)) break;
      blockSnap(P), fixLoop(0);
      // 판 그대로 문에 닿으면 남은 것만 고친다. 안 닿으면 고치지 않고 다른 자리로 (맵 끝은 끝까지 고친다)
      const miss = P.boss.door && A.miss.includes(P.boss.door);
      globalThis.__bossDbg && console.log("boss try", k, JSON.stringify(P.boss.anc), P.boss.x0, P.boss.y, "miss", A.miss, "reach", nReach(A), "A0", nReach(A0));
      if (!miss || k === 3) { fixLoop(k === 3 ? 14 : 6, !0, !1); break; }
      skip.push(P.boss.anc);
      back();
    }
  }
  P.check = { ok: A.ok, score: A.score, miss: A.miss, traps: A.trapCount, repairs: P.repairs };
  P.A = A;
  finishMeta(P, A);
  // 다듬기 (2026-11-28): 물·사다리를 바로잡고, 길이 끊기거나 갇히는 곳이 생기면 되돌린다
  //   물과 사다리를 따로 검사해서 나빠진 쪽만 되돌린다
  for (const [fix, bit] of [[settleWater, 1], [fixClimbs, 2], [linkUnreached, 4]]) {
    const spec0 = P.spec.slice(), fd0 = bit === 2 ? P.F.d.slice() : null;
    const carved = fix(P, A);
    bit === 4 && (P.linkAdd = carved);
    if (!carved && P.spec.length === spec0.length && P.spec.every((r, i) => r === spec0[i])) continue;
    const t2 = now(), A2 = analyze(P);
    P.tm.an += now() - t2;
    if (A2.miss.length > A.miss.length || A2.trapCount > A.trapCount) {
      // 디버그(globalThis.__polishDbg): 되돌리기 전 상태를 남긴다 (tools/_climbdbg.mjs)
      globalThis.__polishDbg && (P._dbg = { bit, spec0, spec1: P.spec, Fd: P.F.d.slice(), A, A2 });
      ((P.spec = spec0), (P.polishReverted = (P.polishReverted ?? 0) | bit));
      fd0 && P.F.d.set(fd0);
    }
    else ((A = A2), (P.A = A2), (P.check = { ...P.check, ok: A2.ok, score: A2.score, miss: A2.miss, traps: A2.trapCount }));
  }
  P.polishReverted !== 3 && finishMeta(P, A);
  P._an = null; // 앞선 검사 기억은 여기까지
  relocateExits(P);
  P.kind === "ground" && P.h && clipWalls(P);
  patchWalls(P);
  P.z.arena || placeDeco(P); // 시험장: 아무 장식 없는 평지
  !P.z.arena && (P.bp || P.z.kind === "dungeon") && placeProps(P);
  // 결투장: 사람이 놓은 것만 (바위 · 종유석 · 이끼 없음)
  if (P.z.duel) P.props = (P.props ?? []).filter((p) => /brazier|rack|banner|torch/.test(p.k));
  propSupport(P);
  // 무너지는 판·도개교 위 소품은 판이 움직이면 허공에 남는다 → 놓지 않는다 (2026-11-28)
  P.props &&= P.props.filter((p) => p.bg || p.hang || !P.spec.some((r) => (r.t === 13 || r.t === 21) && p.x >= r.x0 - 2 && p.x < r.x1 + 2 && p.y + 1 >= r.y0 - 4 && p.y + 1 < r.y1 + 4));
  for (const r of P.spec) if (DYN_SPEC.has(r.t)) cutShape(P, r.x0 - 4, r.y0 - 4, r.x1 + 4, r.y1 + 4, (px, py) => Math.min(px - r.x0, r.x1 - px, py - r.y0, r.y1 - py) + 0.5);
  P.spec.some((r) => DYN_SPEC.has(r.t)) && blockSnap(P);
  bossDress(P);
  return P;
}
// ── 보스 방 (④ 4-1) ─────────────────────────────────────
// 구역 오른쪽 끝, 출구로 이어지는 줄(base)에 새 공간을 판다: 예고 복도(반 화면) → 보스 방 → 출구 칸
//   방 바깥은 바위 껍질로 감싸 위아래 지도와 섞이지 않게 한다 (지도의 나머지는 그대로, 방에 걸친 것만 치운다)
//   P.boss = { a 복도 시작, x0 왼문, x1 오른문, y 바닥, top 천장 } (구역 px)
export const BOSS_W = 1024, BOSS_PRE = 320;
// 보스 방 자리 (2026-12-11): 거점에서 먼 쪽. 동 = 오른쪽 끝 · 서 = 왼쪽 끝 · 위 = ▲ 문 앞(맵 맨 위) · 아래 = ▼ 문 앞(맵 맨 아래) · 대각 = 그 구석
export const bossSide = (z) => ({ sx: Math.sign(z.x ?? 0), sy: Math.sign(z.y ?? 0) });
export const bossBox = (P) => P.boss && { x0: P.boss.bx0 ?? P.boss.L - 24, x1: P.boss.bx1 ?? P.WP, y0: Math.min(P.boss.top, P.boss.yA - 140) - 72, y1: Math.max(P.boss.y, P.boss.yA) + 96 };
// 위·아래·대각 구역: 지도를 다 고친 뒤 판다 (bossRoom에 분석 A를 넘김)
export const bossLate = (P, o) => {
  if (!P.isZone || P.z.ring > 2 || P.z.duel || o?.noBoss) return !1;
  const { sy } = bossSide(P.z);
  return sy < 0 ? P.upX >= 0 : sy > 0 ? P.downX >= 0 : !1;
};
// 닿는 자리(분석 마디) 가운데 x 범위 안에서 가장 높은(dir<0) · 낮은(dir>0) 넓은 바닥 (양옆 24px 바닥 · 머리 위 64px 빈 곳)
function reachExtreme(P, A, dir, xa, xb, skip = []) {
  const F = P.F;
  let best = null;
  for (let n = 0; n < A.NN; n++) {
    if (!A.reach[n]) continue;
    const x = A.nC[n] * 8 + 4, y = A.nY[n];
    if (x < Math.max(200, xa) || x > Math.min(P.WP - 200, xb) || y < 640 || y > P.HP - 220) continue;
    if (skip.some((q) => Math.abs(q.x - x) < 640 && Math.abs(q.y - y) < 400)) continue;
    if (best && (dir < 0 ? y >= best.y : y <= best.y)) continue;
    let ok = !0;
    for (let dx = -24; dx <= 24 && ok; dx += 8) ok = F.solid(x + dx, y + 4) && !F.solid(x + dx, y - 8) && !F.solid(x + dx, y - 64);
    ok && (best = { x, y });
  }
  return best;
}
function bossRoom(P, o, AN = null, skip = [], endOnly = !1) {
  if (!P.isZone || P.z.ring > 2 || P.z.duel || o?.noBoss) return !1;
  const { WP: WM, N, F: FM } = P;
  // 자리 정하기: 방향(dir) · 끝(E: 방 바깥쪽 끝, 아래 좌표 u에서) · 바닥 높이(B) · 복도가 붙을 닿는 자리(anc)
  let { sx, sy } = bossSide(P.z);
  (AN && bossLate(P, o) && !endOnly) || (sy = 0);
  sy === 0 && sx === 0 && (sx = 1);
  let dir = sx || 1, B = P.base ?? FLOOR * TS, E = WM, anc = null;
  if (sy) {
    if (sx) {
      // 대각: 그 구석. 복도는 방 앞 1.8칸 화면 안의 가장 높은(낮은) 닿는 자리에서 시작
      const X0u = WM - 40 - BOSS_W, ua = X0u - BOSS_PRE - 1800, ub = X0u - BOSS_PRE + 60;
      const [xa, xb] = dir > 0 ? [ua, ub] : [WM - ub, WM - ua];
      anc = reachExtreme(P, AN, sy, xa, xb, skip);
      anc && (E = WM - 40);
    } else {
      // 위·아래: 맵에서 가장 높은(낮은) 닿는 자리 옆에 (방은 넓은 쪽으로 뻗는다)
      anc = reachExtreme(P, AN, sy, 400, WM - 400, skip);
      if (anc) {
        dir = anc.x < WM / 2 ? 1 : -1;
        const nu = dir > 0 ? anc.x : WM - anc.x;
        E = Math.min(WM - 40, nu + BOSS_PRE + 60 + BOSS_W);
      }
    }
    anc ? (B = anc.y) : ((sy = 0), (dir = sx || 1));
  }
  const ancU = anc ? (dir > 0 ? anc.x : WM - anc.x) : null;
  // 좌표 u: 방이 오른쪽(u가 큰 쪽)에 있는 꼴로 판다. dir < 0이면 좌우를 뒤집어 맵에 쓴다
  const mx = (u) => (dir > 0 ? u : WM - u), mr = (a, b) => (dir > 0 ? [a, b] : [WM - b, WM - a]);
  const F = { v: (u, y) => FM.v(mx(u), y), solid: (u, y) => FM.solid(mx(u), y) };
  const addShapeU = (_, x0, y0, x1, y1, f) => { const [a, b] = mr(x0, x1); addShape(P, a, y0, b, y1, (x, y) => f(mx(x), y)); };
  const cutShapeU = (_, x0, y0, x1, y1, f) => { const [a, b] = mr(x0, x1); cutShape(P, a, y0, b, y1, (x, y) => f(mx(x), y)); };
  const flatFloorU = (_, xa, xb, ...r) => { const [a, b] = mr(xa, xb); flatFloor(P, a, b, ...r); };
  const toU = (r) => { const [a, b] = mr(r.x0, r.x1); return { ...r, x0: a, x1: b }; };
  const specU = (P.spec ?? []).map(toU);
  const WP = E; // 방 바깥쪽 끝 (맵 끝이면 출구 칸, 아니면 문 칸이 막힌 끝)
  const closed = E < WM;
  const X0 = WP - BOSS_W, X1 = WP - 96;
  const sd = (P.seed % 997) * 1.7, R = rng((P.seed ^ 0xb055) >>> 0);
  // 구역마다 다른 방 모양 (같은 무늬 반복 금지): 구역 이름으로 정한다 (같은 구역은 늘 같은 모양)
  const V = rng((strHash(P.z.id) ^ 0x5b055) >>> 0);
  const H = (P.kind === "sky" ? 440 : 400) + V.int(0, 6) * 8, CH = 112 + V.int(0, 3) * 8;
  const roof = ["dome", "lean", "teeth", "tiers", "twin"][V.int(0, 4)], pk = V.range(0.32, 0.68), ex = V.range(0.3, 0.7);
  const solid = (x, y) => F.v(x, y) > 0;
  // 위아래를 잇는 사다리·밧줄·덩굴·바람·승강기는 지우지 않는다: 복도는 그 오른쪽에서 시작한다
  const y0 = B - H - 300, y1 = B + 140;
  let A = X0 - BOSS_PRE;
  for (const r of specU) if (CLIMB_SPEC.has(r.t) && r.y1 > y0 && r.y0 < y1 && r.x1 > A - 80 && r.x0 < X0 - 40) A = Math.max(A, r.x1 + 48);
  A = Math.min(A, X0 - 96);
  // 다가오는 길 높이: 복도 왼쪽 밖에서 base에 가장 가까운 바닥 (없으면 base)
  let yA = B;
  {
    let bd = 1e9;
    for (let y = B - 360; y <= B + 160; y += 4) if (!solid(A - 96, y - 4) && solid(A - 96, y + 4) && !solid(A - 96, y - 56) && Math.abs(y - B) < bd) ((bd = Math.abs(y - B)), (yA = y));
    yA = Math.round(yA / BLK) * BLK;
  }
  // 위·아래·대각: 닿는 자리 높이로 평평하게, 그 자리까지 복도를 늘린다
  anc && (yA = B);
  // 복도 왼쪽 끝: 바위 속이면 공기가 나올 때까지 늘린다 (동굴) — 사다리 자리는 넘지 않는다
  let L = A - 60;
  if (ancU != null) L = Math.min(L, ancU - 8);
  while (L > A - 720 && solid(L, yA - 40) && solid(L, yA - 80) && !specU.some((r) => CLIMB_SPEC.has(r.t) && L - 16 < r.x1 + 24 && L > r.x0 && r.y1 > yA - 120 && r.y0 < yA)) L -= 16;
  // 복도 바닥: 원래 길 높이(yA)에서 방 바닥(B)까지 높이가 제각각인 단으로 (곧은 비탈 없이)
  const steps = [];
  {
    let y = yA;
    const n = Math.ceil(Math.abs(B - yA) / 40);
    const xs = Array.from({ length: n }, () => R.range(A - 20, X0 - 90)).sort((p, q) => p - q);
    for (let i = 0; i < n; i++) {
      const left = B - y, h = i === n - 1 ? left : Math.sign(left) * Math.min(Math.abs(left), R.int(3, 7) * 8);
      y += h;
      steps.push([Math.round(xs[i] / BLK) * BLK, y]);
    }
  }
  const fy = (x) => {
    let y = yA;
    for (const [sx, sy] of steps) if (x >= sx) y = sy;
    return x >= X0 - 80 ? B : y;
  };
  // 천장 모양 (구역마다 하나): 둥근 지붕 · 한쪽으로 기운 지붕 · 종유석 이빨 · 층진 천장 · 두 봉우리
  const teeth = Array.from({ length: V.int(3, 5) }, () => [V.range(0.12, 0.88), V.range(26, 46), V.range(50, 110)]);
  const tiers = Array.from({ length: 3 }, (_, i) => [0.18 + i * 0.27 + V.range(-0.05, 0.05), V.range(0.55, 1)]);
  const ceil = (x) => {
    const t = clamp((x - X0) / (X1 - X0), 0, 1);
    const s0 = t < pk ? t / pk : (1 - t) / (1 - pk); // 0 (벽) → 1 (봉우리)
    let k = Math.sin((Math.PI / 2) * s0);
    if (roof === "lean") k = Math.pow(s0, 0.35) * (0.75 + 0.25 * t);
    if (roof === "tiers") {
      let lv = 0.35;
      for (const [tx, hv] of tiers) if (t > tx - 0.06 && t < tx + 0.2) lv = Math.max(lv, hv);
      k = Math.min(Math.pow(Math.sin(Math.PI * t), 0.3), lv);
    }
    if (roof === "twin") k = Math.pow(Math.abs(Math.sin(Math.PI * 2 * t * 0.98 + 0.03)), 0.5) * 0.75 + Math.pow(Math.sin(Math.PI * t), 0.6) * 0.25;
    let y = B - CH - (H - CH) * Math.pow(k, ex);
    if (roof === "teeth") for (const [tx, w, d] of teeth) { const u = (t - tx) * (X1 - X0) / w; Math.abs(u) < 1 && (y += d * (1 - u * u) * (1 - u * u)); }
    // 매달린 바위가 바닥 쪽으로 너무 내려오지 않게 (보스가 설 높이)
    y = Math.min(y, B - 260 + (t < 0.08 || t > 0.92 ? 200 : 0));
    return y + N.n2(x / 90 + sd, 3.1) * 18 + N.n2(x / 23 + sd, 7.7) * 6;
  };
  // 벽 바위 턱은 두지 않는다 (2026-12-11: 땅 보스가 못 닿는 자리라 날먹이 됐다). 높은 자리는 보스마다 설계한 장치만
  const shelves = [];
  const cor = (x) => fy(x) - CH + N.n2(x / 60 + sd, 11.3) * 12;
  // 방 안쪽 (양수 = 안쪽 거리)
  const inner = (x, y) => {
    let v = -1e9;
    // 복도 + 출구 칸 (낮은 굴)
    if (x < X0 + 40 || x > X1 - 40) v = Math.max(v, Math.min(x - L, y - cor(x), fy(x) - y, closed ? WP - 8 - x : 1e9));
    // 방: 양 옆은 울퉁불퉁한 바위벽
    if (x > X0 - 60 && x < X1 + 60) {
      const wl = X0 + N.n2(y / 50 + sd, 1.3) * 10, wr = X1 + N.n2(y / 50 + sd, 5.9) * 10;
      v = Math.max(v, Math.min(x - wl, wr - x, y - ceil(x), B - y));
    }
    for (const [a, b2, yy] of shelves) if (x > a && x < b2 && y > yy - 2 && y < yy + 18 + (x - a) * 0.15) v = Math.min(v, -2);
    return v;
  };
  // 1) 껍질: 안쪽에서 30~75px 두께 바위 (바깥 윤곽은 울퉁불퉁)
  //    지상: 방 위를 층진 바위 언덕으로 덮는다 (언덕 위 하늘은 비워 갇히는 곳이 없게)
  if (P.kind === "ground") {
    const top = B - H - 96;
    const cuts = [0, V.range(0.2, 0.35), V.range(0.45, 0.65), 1], lv = [0, V.range(0.3, 0.5), V.range(0.65, 0.85), 1];
    const hill = (x) => {
      const u = clamp((x - (A - 40)) / 380, 0, 1);
      let k = 1;
      for (let i = 0; i < 3; i++) if (u < cuts[i + 1]) {
        // 단마다 짧고 가파른 턱 (곧은 긴 비탈 없이)
        const w = (u - cuts[i]) / (cuts[i + 1] - cuts[i]), e = w > 0.7 ? (w - 0.7) / 0.3 : 0;
        k = lv[i] + (lv[i + 1] - lv[i]) * e * e * (3 - 2 * e);
        break;
      }
      return yA + (top - yA) * k + N.n2(x / 120 + sd, 2.2) * 16 * k + N.n2(x / 31 + sd, 8.4) * 6;
    };
    cutShapeU(P, A - 40, y0, WP, B - CH, (x, y) => Math.min(hill(x) - 6 - y, y - (hill(x) - 300)));
    addShapeU(P, A - 40, y0, WP, y1, (x, y) => Math.min(y - hill(x), x - (A - 40)));
  } else
    addShapeU(P, Math.max(L, A - 40), y0, closed ? WP + 110 : WP, y1, (x, y) => {
      const t = 52 + N.n2(x / 70 + sd, y / 70) * 22 + N.n2(x / 19, y / 19 + sd) * 6;
      const v = inner(x, y) + t;
      // 복도 왼쪽 입구는 막지 않는다
      // 왼쪽 끝은 위로 갈수록 물러나는 울퉁불퉁한 바위 끝 (곧은 세로 모서리 없이)
      const e = x - A + 20 - Math.max(0, fy(x) - CH - y) * 1.1 + N.n2(y / 37 + sd, 4.4) * 30 + N.n2(y / 11, sd) * 7;
      return x < A + 420 ? Math.min(v, e * 0.6) : v;
    });
  // 문 자리 위 바위 덩어리 (열린 쇠살문이 들어가 숨는 곳): 입구 위로 두툼하게
  const DL = X0 - 28, DR = X1 + 28;
  for (const dx of [DL, DR]) addShapeU(P, dx - 70, B - CH - 260, dx + 70, B - CH + 8, (x, y) => {
    // 아래가 넓고 위로 좁아지는 바위 혹 (방 쪽으로 기울어, 바깥 옆면이 곧게 서지 않게)
    const u = clamp((B - CH - y) / 250, 0, 1), cx = dx + (dx === DL ? 18 : -18) * u;
    const ex = (x - cx) / (24 + (1 - u) * 46 + N.n2(y / 30 + sd, dx) * 9), ey = (y - (B - CH - 110)) / 140;
    return (1 - Math.sqrt(ex * ex + ey * ey)) * 40 + N.n2(x / 17, y / 17 + sd) * 5;
  });
  // 2) 복도 바닥 아래는 바위로 채우고 (단), 안쪽을 판다
  addShapeU(P, L - 8, Math.min(B, yA) - 8, X0, Math.max(B, yA) + 80, (x, y) => Math.min(y - fy(x), x - L + 8));
  cutShapeU(P, L - 40, y0, WP, Math.max(B, yA) + 4, (x, y) => inner(x, y));
  // 3) 방 바닥: 칸 경계에 평평하게
  flatFloorU(P, X0 - 80, WP - 34, B, 16, 64, 24);
  // 아래는 u 좌표로 다룬다: 목록을 뒤집어 두었다가 끝에서 되돌린다 (mr은 제 역함수)
  const LISTS = ["spec", "walls", "mats", "roomTags"];
  for (const k of LISTS) P[k] = (P[k] ?? []).map(toU);
  P.specReq &&= P.specReq.map((r) => (r.x1 != null ? toU(r) : r));
  P.boss = { a: A, L, yA, x0: X0, x1: X1, y: B, top: Math.round(Math.min(...[0.2, 0.35, 0.5, 0.65, 0.8].map((t) => ceil(X0 + (X1 - X0) * t)))), ex: WP - 56, h: H, ch: CH, doors: [DL, DR], steps, roof, shelves, bx0: L - 24, bx1: closed ? WP + 100 : WM };
  // 방에 걸친 장치·뒷벽·방 표시는 치운다
  const bx = { ...bossBox(P), y0: P.kind === "ground" ? y0 : P.boss.top - 96 }, hit = (r) => r.x1 > bx.x0 && r.x0 < bx.x1 && r.y1 > bx.y0 && r.y0 < bx.y1;
  // 방 자리를 지나던 오르내리는 장치(사다리·밧줄·덩굴)는 복도 왼쪽으로 옮겨 다시 잇는다 (위·아래 끝이 방 밖에 있는 것만)
  //   새 굴(폭 24) + 끝에서 원래 자리까지 가로 굴(높이 56)
  //   같은 높이로 이어지는 것은 하나만 (나란히 선 사다리 묶음 없이), 사이 간격은 제각각
  let xn = Math.min(A, L) - 80;
  const doneU = [], doneD = [];
  for (const r of (P.spec ?? []).filter((r) => hit(r) && [6, 7, 8].includes(r.t) && r.y1 - r.y0 > 40)) {
    let upOut = r.y0 + 24 < bx.y0 - 8, dnOut = r.y1 > bx.y1 - 8;
    // 옛 굴 자국 메우기 (양옆이 바위인 곳만: 방을 지나던 좁은 틈이 남지 않게)
    for (let y = Math.max(r.y0, bx.y1 - 40); y < r.y1 - 8; y += 4) solid(r.x0 - 10, y) && solid(r.x1 + 10, y) && addShapeU(P, r.x0 - 4, y - 2, r.x1 + 4, y + 6, (x, yy) => Math.min(x - r.x0 + 3, r.x1 + 3 - x, yy - y + 1, y + 5 - yy));
    upOut && doneU.some((v) => Math.abs(v - r.y0) < 120) && (upOut = !1);
    dnOut && doneD.some((v) => Math.abs(v - r.y1) < 120) && (dnOut = !1);
    if (!upOut && !dnOut) continue;
    upOut && doneU.push(r.y0), dnOut && doneD.push(r.y1);
    const xs = Math.round(xn / BLK) * BLK;
    xn -= R.int(8, 14) * 8;
    const ya = upOut ? r.y0 : yA - 24, yb = dnOut ? r.y1 : yA;
    cutShapeU(P, xs - 16, ya - 8, xs + 16, yb, (x, y) => Math.min(x - (xs - 12), xs + 12 - x, y - ya + 4, yb - 2 - y));
    for (const [fl, on] of [[r.y0 + 24, upOut], [r.y1, dnOut]]) {
      if (!on) continue;
      const a = Math.min(xs, r.x0) - 16, b2 = Math.max(xs, r.x1) + 16;
      cutShapeU(P, a - 4, fl - 64, b2 + 4, fl, (x, y) => Math.min(x - a, b2 - x, y - (fl - 56), fl - 2 - y));
      addShapeU(P, a - 4, fl - 4, b2 + 4, fl + 24, (x, y) => (Math.abs(x - xs) < 14 && fl !== r.y1 ? -1 : Math.min(x - a + 8, b2 + 8 - x, y - fl + 0.5, fl + 16 - y)));
    }
    P.spec.push({ x0: xs - 8, x1: xs + 8, y0: ya, y1: yb, t: r.t });
  }
  P.spec = (P.spec ?? []).filter((r) => !hit(r));
  P.specReq && (P.specReq = P.specReq.filter((r) => !(r.x1 != null && hit(r))));
  P.walls = (P.walls ?? []).filter((r) => !hit(r));
  P.mats = (P.mats ?? []).filter((r) => !hit(r));
  P.roomTags = (P.roomTags ?? []).filter((r) => !hit(r));
  // 방 뒷벽 (바위)
  // 방 뒷벽: 안쪽 천장 선을 따라 16px 띠로 (바깥 하늘까지 네모로 삐져나오지 않게)
  // 복도 입구 쪽 뒷벽 끝: 8px 줄마다 들쭉날쭉 (곧은 세로 모서리 없이)
  const WX = Math.max(L - 8, A + 24);
  for (let y = Math.round(fy(WX) - CH - 24); y < fy(WX); y += 8) {
    const xs = Math.round((A - 4 + Math.max(0, N.n2(y / 21 + sd, 9.1)) * 30 + N.n2(y / 7, sd + 3) * 6) / 4) * 4;
    xs < WX && P.walls.push({ x0: xs, y0: y, x1: WX, y1: y + 8, m: "rock", keep: 1, boss: 1 });
  }
  for (let x = WX; x < WP; x += 16) {
    let t = 1e9;
    for (const xx of [x, x + 8, x + 16]) {
      if (xx < X0 + 40 || xx > X1 - 40) t = Math.min(t, cor(xx));
      if (xx > X0 - 60 && xx < X1 + 60) t = Math.min(t, ceil(xx));
    }
    P.walls.push({ x0: x, y0: Math.round(t) - 20, x1: x + 16, y1: x < X0 ? fy(x) : B, m: "rock", keep: 1, boss: 1 });
  }
  P.roomTags.push({ x0: L, x1: WP, y0: B - H, y1: B + 8, role: "boss", safe: 1 });
  // 맵 좌표로 되돌리기
  for (const k of LISTS) P[k] = P[k].map(toU);
  P.specReq &&= P.specReq.map((r) => (r.x1 != null ? toU(r) : r));
  const b = P.boss, [x0r, x1r] = mr(b.x0, b.x1), [bx0, bx1] = mr(b.bx0, b.bx1);
  P.boss = { ...b, x0: x0r, x1: x1r, bx0, bx1, a: mx(b.a), L: mx(b.L), ex: mx(b.ex), doors: b.doors.map(mx), shelves: b.shelves.map(([a, c, y]) => [...mr(a, c), y]), dir, sy, U: { a: b.a, L: b.L, steps: b.steps, x0: b.x0, x1: b.x1 } };
  // ▲·▼ 문은 방 끝 칸 안으로 (보스를 지나야 다음 층)
  if (sy) {
    const d = { x: Math.round((mx(WP - 52) - 8) / TS) * TS + 8, y: B };
    sy < 0 ? ((P.peak0 = P.peak), (P.peak = d)) : ((P.deep0 = P.deep), (P.deep = d));
    P.boss.door = sy < 0 ? "U" : "D";
    P.boss.anc = anc;
  }
  return !0;
}
// 방 안을 비우고 예고 구간을 꾸민다 (소품·적 자리·나무를 방 밖으로)
function bossDress(P) {
  if (!P.boss) return;
  const b = P.boss, bx = bossBox(P);
  const inB = (x, y) => x > bx.x0 && x < bx.x1 && y > bx.y0 && y < bx.y1;
  P.props = (P.props ?? []).filter((p) => !inB(p.x, p.y));
  P.spots = (P.spots ?? []).filter((p) => !inB(p.x, p.y));
  P.trees = (P.trees ?? []).filter((t) => !inB(t.x, t.y));
  P.hzSpots = (P.hzSpots ?? []).filter((h) => !inB(((h.x0 + h.x1) / 2) * TS, h.y));
  P.pads = (P.pads ?? []).filter((p) => !inB((p.xa + p.xb) / 2, p.y ?? b.y));
  P.chest && inB(P.chest.x, P.chest.y) && (P.chest = null);
  // 예고: 뼈·해골·부서진 방패·꽂힌 창·긁힌 자국 (같은 간격 반복 없이 무리 지어)
  // 복도는 u 좌표(방이 오른쪽에 있는 꼴, b.U)로 걷고 맵 x로 바꿔 놓는다
  const U = b.U ?? { a: b.a, L: b.L, steps: b.steps, x0: b.x0 }, mx = (u) => ((b.dir ?? 1) > 0 ? u : P.WP - u);
  const R = rng((P.seed ^ 0xb0551) >>> 0), fyU = (x) => { let y = b.yA; for (const [sx, sy] of U.steps) if (x >= sx) y = sy; return x >= U.x0 - 80 ? b.y : y; };
  const put = (x, k, s, o = {}, u = x) => P.props.push({ x: Math.round(x), y: fyU(u) - 1, k, s, v: R.int(0, 3), acc: null, hang: 0, ...o });
  let x = Math.max(U.L + 30, U.a - 40) + R.range(0, 30);
  const kinds = [["p_bones", 0, 1], ["p_shieldbrk", 0, 1], ["p_spearbrk", 0, 1], ["p_skulls", 0, 0], ["p_bones", 1, 1], ["p_gouge", 0, 2]];
  for (let i = 0; x < U.x0 - 30 && i < 7; i++) {
    const [k, s0, s1] = kinds[R.int(0, kinds.length - 1)];
    put(mx(x), k, R.int(s0, s1), {}, x);
    x += R.range(38, 78);
  }
  // 방 바닥의 얕은 홈(1~2칸)은 메운다 (고치기 굴이 지나간 깊은 구멍은 그대로)
  for (let x = b.x0 + 4; x < b.x1 - 4; x += 8)
    if (!P.F.solid(x, b.y + 4) && P.F.solid(x, b.y + 20)) addShape(P, x - 4, b.y - 4, x + 4, b.y + 20, (px, py) => Math.min(px - x + 4, x + 4 - px, py - b.y + 0.5));
  // 문 양옆 화로 (방 안을 밝힌다)
  for (const fx of [b.x0 + 46, b.x1 - 46]) P.props.push({ x: Math.round(fx), y: b.y - 1, k: "p_brazier", s: 1, v: R.int(0, 3), acc: null, hang: 0, bg: 1 });
}
// 고인 물 바로잡기 (2026-11-28): 고인 물은 아래와 양옆이 막힌 곳에만 있어야 한다
//   8px 기둥마다 밑이 바위(또는 다른 물)인지 보고, 밑이 막힌 기둥끼리 묶는다.
//   묶음 양옆 벽 높이 중 낮은 쪽까지만 물을 채운다 (벽보다 높이 솟은 물을 낮춘다). 옆이 트였거나 1칸도 안 남으면 지운다
function settleWater(P) {
  // 이웃 물에 기댄 조각이 있으니, 바뀌지 않을 때까지 몇 번 되풀이
  for (let it = 0; it < 4 && settleWater1(P); it++);
}
function settleWater1(P) {
  const { F, WP, HP } = P;
  const isW = (t) => t === 3 || t === 11 || t === 12;
  const water = P.spec.filter((r) => isW(r.t));
  if (!water.length) return !1;
  const sol = (x, y) => y >= HP || x < 0 || x >= WP || (y >= 0 && F.solid(x, y));
  const inOther = (r, x, y) => water.some((q) => q !== r && x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1);
  // 기둥 x의 벽 윗면 (물 밑바닥 바로 위부터 위로 이어진 바위). 트였으면 null, 이웃 물과 이어지면 물 윗면
  const rim = (r, x) => {
    if (inOther(r, x, r.y1 - 4)) return r.y0;
    if (!sol(x, r.y1 - 4)) return null;
    let y = r.y1 - 4;
    while (y > r.y0 - 8 && sol(x, y - 4)) y -= 4;
    return y;
  };
  const out = [];
  let moved = 0;
  for (const r of water) {
    const n = Math.round((r.x1 - r.x0) / 8), ok = [];
    for (let i = 0; i < n; i++) ok.push(sol(r.x0 + i * 8 + 4, r.y1 + 3) || inOther(r, r.x0 + i * 8 + 4, r.y1 + 3));
    for (let i = 0; i < n; ) {
      if (!ok[i]) {
        i++;
        continue;
      }
      let j = i;
      while (j < n && ok[j]) j++;
      const a = r.x0 + i * 8, b = Math.min(r.x1, r.x0 + j * 8);
      const L = rim(r, a - 3), Rr = rim(r, b + 2);
      if (L != null && Rr != null) {
        const top = Math.max(r.y0, Math.ceil(Math.max(L, Rr) / 8) * 8);
        r.y1 - top >= 8 && out.push({ ...r, x0: a, x1: b, y0: top });
      }
      i = j;
    }
    const same = out.length && out[out.length - 1].x0 === r.x0 && out[out.length - 1].x1 === r.x1 && out[out.length - 1].y0 === r.y0;
    same || moved++;
  }
  if (!moved) return !1;
  P.spec = P.spec.filter((r) => !isW(r.t)).concat(out);
  P.waterFix = (P.waterFix ?? 0) + moved;
  return !0;
}
// 오르는 장치(사다리 6·밧줄 7·덩굴 8) 바로잡기 (2026-11-28)
//   가운데 줄을 따라 공기 구간으로 나눈다 (바위 속을 지나는 부분은 뺀다. 나무판·구름·무너지는 판·도개교는 지나갈 수 있는 것으로 본다)
//   위 끝에서 설 자리가 없으면(천장에 막힌 막다른 끝) 옆으로 내려설 수 있는 가장 높은 곳까지 줄이고, 그런 곳도 없으면 뺀다
export function fixClimbs(P) {
  const { F, WP, HP } = P;
  // 지나갈 수 있는 것: 나무판·구름·무너지는 판·도개교(발판) + 금 간 벽(부수고 지나간다)
  const PLAT = P.spec.filter((r) => r.t === 1 || r.t === 2 || r.t === 13 || r.t === 21);
  const PASS = P.spec.filter((r) => r.t === 1 || r.t === 2 || r.t === 13 || r.t === 14 || r.t === 21);
  const WAT = P.spec.filter((r) => r.t === 3 || r.t === 11 || r.t === 12);
  // 64px 세로 띠마다 걸친 것만 본다 (발판이 수백 개인 구역에서 매번 다 훑지 않게 12/19)
  const strip = (L, m) => {
    const B = new Map();
    for (const r of L) for (let k = Math.floor((r.x0 - m) / 64); k <= Math.floor((r.x1 + m) / 64); k++) (B.get(k) ?? (B.set(k, []), B.get(k))).push(r);
    return (x) => B.get(Math.floor(x / 64));
  };
  const platB = strip(PLAT, 0), passB = strip(PASS, 4);
  const platAt = (x, y, m = 0) => {
    const L = m ? PLAT : platB(x);
    if (L) for (const r of L) if (x >= r.x0 - m && x < r.x1 + m && y >= r.y0 - 1 - m && y < r.y1 + m) return !0;
    return !1;
  };
  const passAt = (x, y) => {
    const L = passB(x);
    if (L) for (const r of L) if (x >= r.x0 - 4 && x < r.x1 + 4 && y >= r.y0 - 5 && y < r.y1 + 4) return !0;
    return !1;
  };
  const rock = (x, y) => y >= HP || x < 0 || x >= WP || (y >= 0 && F.solid(x, y));
  const solid = (x, y) => rock(x, y) && !passAt(x, y);
  const foot = (x, y) => solid(x, y) || platAt(x, y);
  const stand = (x, y) => {
    if (!(foot(x, y + 1) && foot(x - 4, y + 1) && foot(x + 4, y + 1))) return !1;
    for (let yy = y - 2; yy > y - HEAD; yy -= 4) for (const dx of [-5, 0, 5]) if (solid(x + dx, yy)) return !1;
    return !0;
  };
  const clearRow = (ax, bx, y) => {
    const s = Math.sign(bx - ax) || 1;
    for (let x = ax; s > 0 ? x <= bx : x >= bx; x += s * 3) if (solid(x, y)) return !1;
    return !0;
  };
  // 두 점 사이 몸 높이 선이 트였나 (사다리에서 뛰어내리는 길)
  const clearLine = (ax, ay, bx, by) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 4));
    for (let i = 0; i <= n; i++) if (solid(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return !1;
    return !0;
  };
  // 높이 [lo, hi] 안에서 장치 옆으로 내려서거나 뛰어 닿을 자리 (옆 ±100px, 사다리에서 뛰면 ~80px까지 오른다)
  const exitIn = (r, cx, lo, hi, ref) => {
    for (let y = lo; y <= hi; y += 2)
      for (let dx = 0; dx <= 100; dx += 3)
        for (const x of dx ? [r.x0 - dx, r.x1 + dx] : [cx])
          if (stand(x, y) && (clearRow(cx, x, Math.min(y, ref) - 12) || clearLine(cx, ref - 14, x, y - 14))) return y;
    return null;
  };
  const out = [];
  let changed = 0, carved = 0;
  for (const r of P.spec) {
    if (r.t !== 6 && r.t !== 7 && r.t !== 8) {
      out.push(r);
      continue;
    }
    const cx = Math.round((r.x0 + r.x1) / 2), keep = [];
    // 얇은 바위(32px 이하)가 길을 막으면 사다리 폭만큼 구멍을 판다 (바닥 판 구멍) — 위·아래가 공기일 때만
    //   두꺼운 바위는 아래에서 잘라 낸다 (방·바닥을 뚫고 지나던 덩굴)
    for (let y = r.y0 - 4; y < r.y1; ) {
      if (!solid(cx, y + 2)) {
        y += 4;
        continue;
      }
      // 판 윗면 t ~ 밑면 e: 판 위아래가 모두 공기이고, 사다리가 판 밑으로 8px 넘게 이어질 때만 (사다리 발밑 바닥은 파지 않는다)
      let t = y, e = y;
      while (t > r.y0 - 40 && solid(cx, t - 2)) t -= 4;
      while (e < r.y1 && solid(cx, e + 2)) e += 4;
      // 사다리 꼭대기를 덮은 판은 48px까지 판다 (막다른 사다리를 위층으로 잇는다)
      const lim = r.t === 6 && t < r.y0 ? 48 : 32;
      // 판 위가 물이면 파지 않는다 (호수 바닥에 구멍 → 물이 샌다)
      const wet = WAT.some((w) => cx >= w.x0 - 4 && cx < w.x1 + 4 && t - 6 >= w.y0 - 4 && t - 6 < w.y1 + 4);
      // 물 밑 판은 파지도 자르지도 않는다 (원래대로: 자르면 호수에 갇힌다) → 아래 나누기에서 공기로 본다
      wet && e - t <= lim && keep.push([t - 2, e + 2]);
      if (!wet && e - t <= lim && !solid(cx, t - 6) && !solid(cx, e + 6) && e <= r.y1 - 8) {
        const x0 = r.x0 - 2, x1 = r.x1 + 2, y0 = t - 2, y1 = e + 2;
        cutShape(P, x0, y0, x1, y1, (px, py) => Math.min(px - x0, x1 - px, py - y0, y1 - py) + 0.5);
        carved++;
        (P.carves ??= []).push({ x: cx, y: (t + e) >> 1, h: e - t });
      }
      y = e;
    }
    const runs = [];
    let a = null;
    for (let y = r.y0; y < r.y1; y += 4) {
      const s = solid(cx, y + 2) && !keep.some(([k0, k1]) => y + 2 >= k0 && y + 2 <= k1);
      if (!s && a == null) a = y;
      if (s && a != null) (runs.push([a, y]), (a = null));
    }
    a != null && runs.push([a, r.y1]);
    const pieces = [];
    for (let [y0, y1] of runs) {
      if (y1 - y0 < 24) continue;
      // 위 끝에서 내려서거나 뛰어 닿을 곳이 없으면 막다른 끝 (천장에 막혔든, 하늘로 트였든)
      if (exitIn(r, cx, y0 - 80, y0 + 40, y0) == null) {
        // 막다른 위 끝: 아래로 내려가며 처음 옆으로 내려설 수 있는 높이를 찾는다
        //   그 위쪽은 그림으로만 남기고(nc: 탈 수 없음), 아래쪽만 탈 수 있게 한다 — 모양은 그대로, 막다른 길로 끌고 가지 않는다
        let ny = null;
        for (let y = y0 + 44; y <= y1 + 8 && ny == null; y += 8) ny = exitIn(r, cx, y - 8, y, y);
        //   사다리는 탈 수 없는 사다리가 헷갈리므로 막다른 부분을 잘라 내고, 밧줄·덩굴은 그림으로 남긴다
        const cut = ny == null ? y1 : Math.min(y1, Math.max(y0, Math.floor((ny - 24) / 8) * 8));
        cut > y0 && r.t !== 6 && pieces.push([y0, cut, 1]);
        y1 - cut >= 24 && pieces.push([cut, y1, 0]);
        continue;
      }
      pieces.push([y0, y1, 0]);
    }
    if (pieces.length === 1 && pieces[0][0] === r.y0 && pieces[0][1] === r.y1 && !pieces[0][2]) {
      out.push(r);
      continue;
    }
    changed++;
    for (const [y0, y1, nc] of pieces) out.push(nc ? { ...r, y0, y1, nc: 1 } : { ...r, y0, y1 });
  }
  // 겹친 같은 장치는 하나로 (나란히 두 개 그려져 이중 사다리로 보이던 곳) · 허공에서 끝나는 아래 끝은 바닥까지 늘린다 (640px 안)
  const CLs = out.filter((r) => (r.t === 6 || r.t === 7 || r.t === 8) && !r.nc);
  const gone = new Set();
  for (let i = 0; i < CLs.length; i++) {
    let a = CLs[i];
    if (gone.has(a)) continue;
    for (let j = i + 1; j < CLs.length; j++) {
      const b = CLs[j];
      if (gone.has(b) || b.t !== a.t || Math.abs((a.x0 + a.x1) / 2 - (b.x0 + b.x1) / 2) >= 8 || b.y0 > a.y1 + 4 || b.y1 < a.y0 - 4) continue;
      // 원래 물체는 되돌리기용으로 그대로 두고 새 물체로 바꾼다
      const na = { ...a, y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1), x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1) };
      out[out.indexOf(a)] = na;
      CLs[i] = a = na;
      gone.add(b);
      changed++;
    }
  }
  for (const r of CLs) {
    if (gone.has(r)) continue;
    const cx = Math.round((r.x0 + r.x1) / 2);
    let y = r.y1;
    while (y < HP && y < r.y1 + 660 && !foot(cx, y + 2)) y += 4;
    const fall = y - r.y1;
    if (fall > 16 && fall <= 640 && y < HP && foot(cx, y + 2)) {
      out[out.indexOf(r)] = { ...r, y1: Math.floor((y + 2) / 8) * 8 };
      changed++;
    }
  }
  const fin = gone.size ? out.filter((r) => !gone.has(r)) : out;
  carved && blockSnap(P);
  P.climbCarve = carved;
  if (changed) ((P.spec = fin), (P.climbFix = changed));
  return carved;
}
// 못 가는 발판 잇기 (2026-11-28): 길 검사에서 닿지 못한 발판 무리(마디 6개 이상)의 가장자리 바로 바깥에
//   덩굴(동굴은 사다리)을 늘어뜨려, 480px 안 아래의 닿는 바닥과 잇는다 — 오두막 발판·섬·가지 위 막힌 곳
export function linkUnreached(P, A, why = null) {
  if (!A?.reach) return 0;
  const { nC, nY, NN, reach, colN } = A;
  const { F, WP, HP } = P, NCOL = colN.length - 1;
  const rock = (x, y) => y >= HP || x < 0 || x >= WP || (y >= 0 && F.solid(x, y));
  const seen = new Uint8Array(NN), clusters = [];
  for (let n = 0; n < NN; n++) {
    if (reach[n] || seen[n]) continue;
    const st = [n], cl = [];
    seen[n] = 1;
    while (st.length) {
      const a = st.pop();
      cl.push(a);
      // 마디는 2열마다 있다
      for (const dc of [-2, -1, 0, 1, 2]) {
        const c = nC[a] + dc;
        if (c < 0 || c >= NCOL) continue;
        for (let m = colN[c]; m < colN[c + 1]; m++) if (!seen[m] && !reach[m] && Math.abs(nY[m] - nY[a]) <= 12) ((seen[m] = 1), st.push(m));
      }
    }
    // 보스 방 둘레(방 안 천장 틈·껍질 위)는 잇지 않는다
    const bb = P.boss && bossBox(P), inBB = (m) => bb && nC[m] * 8 + 4 > bb.x0 && nY[m] > bb.y0 - 24 && nY[m] < bb.y1;
    cl.length >= 6 && !cl.some(inBB) && clusters.push(cl);
  }
  why && (why.clusters = clusters.length, why.sizes = clusters.map((c) => c.length).sort((a, b) => b - a).slice(0, 12).join(","));
  const reachNear = (x, y) => {
    const c0 = Math.floor(x / 8);
    for (let c = c0 - 3; c <= c0 + 3; c++) {
      if (c < 0 || c >= NCOL) continue;
      for (let m = colN[c]; m < colN[c + 1]; m++) if (reach[m] && Math.abs(nY[m] - y) <= 12) return !0;
    }
    return !1;
  };
  const t = P.kind === "cave" ? 6 : 8, lim = Math.min(WP, P.arenaFrom) - 64;
  let added = 0;
  for (const cl of clusters) {
    let lo = cl[0], hi = cl[0];
    for (const n of cl) (nC[n] < nC[lo] && (lo = n), nC[n] > nC[hi] && (hi = n));
    let done = !1;
    for (const [n, dir] of [[lo, -1], [hi, 1]]) {
      const fy = nY[n];
      for (const off of [12, 20, 28]) {
        if (done) break;
        const x = Math.round((nC[n] * 8 + 4 + dir * off) / 8) * 8;
        const W = (k) => (why && (why[k] = (why[k] ?? 0) + 1), 0);
        if (x < 64 || x > lim || rock(x, fy - 4) || rock(x, fy - 24)) { W("edge"); continue; }
        let y = fy;
        while (y < HP && y < fy + 480 && !rock(x, y + 2)) y += 4;
        if (y >= HP || y - fy >= 480) { W("far"); continue; }
        if (y - fy < 40) { W("near"); continue; }
        if (!reachNear(x, y)) { W("landUnreach"); continue; }
        let clear = !0;
        for (let yy = fy - 20; yy < y - 4 && clear; yy += 6) clear = !rock(x - 6, yy) && !rock(x + 6, yy);
        if (!clear) { W("narrow"); continue; }
        P.spec.push({ x0: x - 8, x1: x + 8, y0: Math.floor((fy - 24) / 8) * 8, y1: Math.floor((y + 2) / 8) * 8, t, link: 1 });
        (P.links ??= []).push({ x, y: fy });
        done = !0;
        added++;
      }
      if (done) break;
    }
  }
  return added;
}
// 위아래 문 자리 (2026-11-28): ▲ 문은 맵에서 가장 높은 설 자리, ▼ 문은 가장 낮은 설 자리로 — 맵 중간에 있던 문
//   후보 = 평평하고 머리 위 48px가 빈 닿는 자리(P.spots), 맵 양 끝 8칸과 보스 결투장은 뺀다
function relocateExits(P) {
  // 함정 방·보물 방·함정 자리·물가는 뺀다 (가시 구덩이에 놓이던 ▼ 문)
  const bad = (P.roomTags ?? []).filter((t) => t.role === "trap" || t.role === "treasure");
  const pads = P.pads ?? [], wat = (P.spec ?? []).filter((r) => r.t === 3 || r.t === 11 || r.t === 12);
  const S = (P.spots ?? []).filter(
    (s) =>
      s.x > 96 &&
      s.x < Math.min(P.WP, P.arenaFrom) - 96 &&
      !bad.some((t) => s.x >= t.x0 && s.x < t.x1 && s.y >= t.y0 && s.y <= t.y1) &&
      !pads.some((q) => s.x > q.xa - 48 && s.x < q.xb + 48 && Math.abs((q.y ?? s.y) - s.y) < 48) &&
      !wat.some((r) => s.x > r.x0 - 32 && s.x < r.x1 + 32 && s.y > r.y0 - 40 && s.y < r.y1 + 24),
  );
  if (!S.length) return;
  const snap = (x) => Math.round((x - 8) / TS) * TS + 8;
  if (P.upX >= 0 && P.peak && P.boss?.door !== "U") {
    const top = S.reduce((b, s) => (s.y < b.y ? s : b), S[0]);
    top.y < P.peak.y - 40 && ((P.peak0 = P.peak), (P.peak = { x: snap(top.x), y: top.y }));
  }
  if (P.downX >= 0 && P.deep && P.boss?.door !== "D") {
    const bot = S.reduce((b, s) => (s.y > b.y ? s : b), S[0]);
    bot.y > P.deep.y + 40 && ((P.deep0 = P.deep), (P.deep = { x: snap(bot.x), y: bot.y }));
  }
}
// 뒷벽 메우기 (2026-11-28): 뒷벽이 있는 건물 옆의 좁은 틈(사다리 굴·벽과 바위 사이)에 뒷벽이 비어 배경이 보이던 곳
//   8px 칸: 공기이고 뒷벽이 없는데, 좌우(또는 위아래) 2칸 안이 양쪽 다 바위·뒷벽이고, 바로 옆 칸 하나는 뒷벽인 칸을 채운다 (3번 되풀이)
function patchWalls(P) {
  if (!P.walls?.length) return;
  const { F, WP, HP } = P, G = 8, GW = Math.ceil(WP / G), GH = Math.ceil(HP / G);
  const mats = ["rock", "brick", "wood", "inwood"], WL = new Uint8Array(GW * GH);
  for (const w of P.walls) {
    if (w.m === "leaf" || w.m === "stem") continue;
    const v = Math.max(1, mats.indexOf(w.m) + 1);
    const x0 = Math.max(0, Math.floor(w.x0 / G)), x1 = Math.min(GW, Math.ceil(w.x1 / G)), y0 = Math.max(0, Math.floor(w.y0 / G)), y1 = Math.min(GH, Math.ceil(w.y1 / G));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) WL[y * GW + x] = v;
  }
  // 칸마다 한 번만 잰다 (예전엔 같은 칸을 여러 번 물었다)
  const AR = new Uint8Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) AR[y * GW + x] = F.solid(x * G + 4, y * G + 4) ? 0 : 1;
  const AIR = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && AR[y * GW + x] === 1;
  const W = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? 0 : WL[y * GW + x]);
  const full = (x, y) => !AIR(x, y) || W(x, y) > 0;
  let added = 0;
  for (let it = 0; it < 3; it++) {
    const add = [];
    for (let y = 1; y < GH - 1; y++)
      for (let x = 1; x < GW - 1; x++) {
        if (W(x, y) || !AIR(x, y)) continue;
        const h = (full(x - 1, y) || full(x - 2, y)) && (full(x + 1, y) || full(x + 2, y)) && (W(x - 1, y) || W(x + 1, y));
        const v = (full(x, y - 1) || full(x, y - 2)) && (full(x, y + 1) || full(x, y + 2)) && (W(x, y - 1) || W(x, y + 1));
        if (!h && !v) continue;
        add.push([x, y, W(x - 1, y) || W(x + 1, y) || W(x, y - 1) || W(x, y + 1)]);
      }
    if (!add.length) break;
    for (const [x, y, v] of add) WL[y * GW + x] = v;
    added += add.length;
    // 줄마다 같은 재질끼리 이어 붙여 사각형으로
    const byRow = new Map();
    for (const [x, y, v] of add) {
      byRow.has(y) || byRow.set(y, []);
      byRow.get(y).push([x, v]);
    }
    for (const [y, xs] of byRow) {
      xs.sort((p, q) => p[0] - q[0]);
      let s0 = xs[0][0], px = s0, pv = xs[0][1];
      for (let i = 1; i <= xs.length; i++) {
        const q = xs[i];
        if (q && q[0] === px + 1 && q[1] === pv) {
          px = q[0];
          continue;
        }
        P.walls.push({ x0: s0 * G, y0: y * G, x1: (px + 1) * G, y1: (y + 1) * G, m: mats[pv - 1] ?? "rock", keep: 1 });
        if (q) ((s0 = q[0]), (px = q[0]), (pv = q[1]));
      }
    }
  }
  P.wallFix = added;
}
// 소품 받침 (2026-11-28): 바닥 소품은 가운데 밑이 바위·발판이어야, 매다는 소품은 바로 위가 바위여야 한다 — 아니면 뺀다
function propSupport(P) {
  if (!P.props?.length) return;
  const { F, WP, HP } = P;
  const PLAT = P.spec.filter((r) => r.t === 1 || r.t === 2);
  const rock = (x, y) => y >= HP || x < 0 || x >= WP || (y >= 0 && F.solid(x, y));
  const foot = (x, y) => rock(x, y) || PLAT.some((r) => x >= r.x0 && x < r.x1 && y >= r.y0 - 1 && y < r.y1);
  const n0 = P.props.length;
  P.props = P.props.filter((p) => {
    if (p.bg || p.ext) return !0;
    if (p.hang) return rock(p.x, p.y + 3) || rock(p.x, p.y) || rock(p.x, p.y - 3);
    return foot(p.x, p.y + 1) || foot(p.x, p.y + 3) || foot(p.x, p.y - 1);
  });
  P.propFix = n0 - P.props.length;
}
// 지표를 가로지르는 뒷벽은 지표선 아래(언덕 속)만 남긴다.
//   정문 복도·동굴 입구처럼 비탈이 방을 비스듬히 자르는 곳에서, 네모난 뒷벽이 비탈 바깥 하늘에 그대로 보이던 문제
//   (지표보다 완전히 위인 뒷벽 = 하늘섬 속 방은 그대로 둔다)
function clipWalls(P) {
  const S = 4, hAt = (x) => P.h[clamp(Math.round(x / Q), 0, P.h.length - 1)];
  const out = [];
  for (const w of P.walls ?? []) {
    // 지표 구조물(통나무 다리·그루터기·거목 속)의 뒷벽은 그대로
    if (w.keep) {
      out.push(w);
      continue;
    }
    let cross = !1;
    for (let x = w.x0; x < w.x1 && !cross; x += S) {
      const h = Math.max(hAt(x), hAt(Math.min(w.x1, x + S)));
      cross = w.y0 < h - 2 && w.y1 > h + 2;
    }
    if (!cross) {
      out.push(w);
      continue;
    }
    // 4px 기둥마다 지표 아래부터. 같은 높이끼리 이어 붙인다
    let cur = null;
    for (let x = w.x0; x < w.x1; x += S) {
      const x1 = Math.min(w.x1, x + S);
      const h = Math.ceil(Math.max(hAt(x), hAt(x1)) / 4) * 4, y0 = Math.max(w.y0, h);
      if (y0 >= w.y1) {
        cur = null;
        continue;
      }
      if (cur && cur.y0 === y0 && cur.x1 === x) cur.x1 = x1;
      else ((cur = { ...w, x0: x, x1, y0 }), out.push(cur));
    }
  }
  P.walls = out;
}
// ── 특수 블럭: 1 나무판 2 구름 3 물 4 얼음 5 튕김 버섯 ──
//   매달려 오르내리는 곳: 6 사다리 7 밧줄 8 덩굴 (위아래 키) · 9 짚라인(줄, ax·ay→bx·by) · 10 바람 기둥(떠오른다)
//   11·12 물살(왼쪽·오른쪽으로 미는 물) · 13 무너지는 발판 · 14 금 간 벽(때려 부순다) · 15 승강기 길(발판이 오르내린다)
//   13·14는 검사 때는 바위, 마지막에 장에서 빼고 장치(gizmo.js)가 그리고 막는다
const GROUND_NEW = new Set(["gm1_0", "g2_0", "gm2_0"]);
export const SPEC = { plank: 1, cloud: 2, water: 3, ice: 4, bounce: 5, ladder: 6, rope: 7, vine: 8, zip: 9, wind: 10, curL: 11, curR: 12, crumble: 13, crack: 14, lift: 15, fall: 16, geyser: 17, heal: 18, lever: 19, ferry: 20, draw: 21, swing: 22 };
// 금 간 벽(14)은 길찾기에서 지나갈 수 있는 것으로 본다 (언제든 부수고 지나간다) — 뒤 숨은 방에도 상자가 놓인다
const SOLID_SPEC = new Set([1, 2, 4, 5, 13, 21]);
export const CLIMB_SPEC = new Set([6, 7, 8, 10, 15, 17]);
const DYN_SPEC = new Set([1, 2, 13, 14, 21]);
function spec(P, x0, y0, x1, y1, kind, ex) {
  const sn = (v) => Math.round(v / BLK) * BLK;
  [x0, y0, x1, y1] = [sn(x0), sn(y0), sn(x1), sn(y1)];
  if (x1 <= x0 || y1 <= y0) return;
  const t = SPEC[kind];
  P.spec.push(ex ? { x0, y0, x1, y1, t, ...ex } : { x0, y0, x1, y1, t });
  // 막는 것만 검사·충돌용으로 장에 바위로 넣는다 (나무판·구름·무너지는 판·금 간 벽은 마지막에 뺀다)
  SOLID_SPEC.has(t) && addShape(P, x0 - 4, y0 - 4, x1 + 4, y1 + 4, (px, py) => Math.min(px - x0, x1 - px, py - y0, y1 - py) + 0.5);
  t === 4 && P.mats.push({ x0, y0, x1, y1, m: "ice" });
  t === 5 && P.mats.push({ x0, y0, x1, y1, m: "jelly" });
}
// 동굴 방에서 정한 특수 블럭 (칸 좌표 → px). 짚라인은 ex에 끝점(px)
function applySpecReq(P) {
  for (const q of P.specReq) spec(P, q.x0 * BLK, q.y0 * BLK, q.x1 * BLK, q.y1 * BLK, q.k, q.ex);
  P.specReq = [];
}
// 나무·폐허: 하늘이 트인 평평한 윗면(땅·섬)에. 숲(무리)과 드문드문 한 그루가 번갈아 나온다
function placeDeco(P) {
  P.trees = [];
  const reg = P.z.reg;
  if (P.kind === "cave" || !reg?.pal) return;
  const { F, N } = P, R = rng((P.seed ^ 0x7e3e5) >>> 0);
  const kinds = decoKinds(reg).filter((k) => !P.bp || (k !== "pillar" && k !== "arch")), lim = Math.min(P.WP, P.arenaFrom) - 160;
  const avoid = [P.peak, P.chest, P.deep, ...(P.mouths ?? [])].filter(Boolean);
  const pads = P.pads ?? [];
  const surfMax = (x) => (P.kind === "ground" && P.h ? P.h[Math.min(P.h.length - 1, Math.round(x / Q))] + 8 : P.HP - 8);
  // 숲 지역(모스바크): 지표면이면 머리 위에 하늘섬이 있어도 나무를 세운다 (나무 키만큼만 비면)
  const FOREST = P.z.reg?.look === "mossbark";
  for (let x = 200; x < lim; ) {
    const grove = N.n1(x / 900 + 17.3) > -0.15;
    x += grove ? R.range(40, 100) : R.range(160, 380);
    if (x >= lim) break;
    if (avoid.some((a) => Math.abs(a.x - x) < 90) || pads.some((p) => x > p.xa - 30 && x < p.xb + 30)) continue;
    const ymax = Math.min(P.HP - 8, surfMax(x));
    for (let y = 8; y < ymax; y++) {
      if (!F.solid(x, y) || F.solid(x, y - 1)) continue;
      if (P.spec.some((r) => x >= r.x0 - 16 && x < r.x1 + 16 && y >= r.y0 - 8 && y <= r.y1 + 8)) continue;
      // 윗면 y: 섬 위는 70%, 땅 위는 숲이면 거의 항상
      if (R() > (FOREST ? 0.97 : grove ? 0.9 : 0.75)) continue;
      const kind = R.pick(kinds), sz = grove ? R.int(1, 2) : R.int(0, 2);
      const w = decoWidth(kind, sz), h = decoHeight(kind, sz);
      let ok = true;
      // 밑동 양쪽이 평평한가
      for (const dx of [-12, -6, 6, 12]) ok = ok && F.solid(x + dx, y + 8) && !F.solid(x + dx, y - 9);
      // 설계 구역: 작은 디딤돌 위에는 나무를 두지 않는다 (나무 폭만큼 발판이 있어야)
      if (P.bp) for (const dx of [-w * 0.45, w * 0.45]) ok = ok && F.solid(x + dx, y + 24);
      // 설계 구역: 하늘이 트인 곳에만 (섬 속 동굴·신전 바닥에는 두지 않는다)
      if (P.bp && !(FOREST && P.h && Math.abs(y - (surfMax(x) - 8)) < 48)) for (let yy = y - 8; ok && yy > 0; yy -= 16) ok = !F.solid(x, yy);
      // 위 공간이 비었는가
      for (let dx = -w / 2; ok && dx <= w / 2; dx += 8) for (let yy = y - 4; ok && yy > y - h; yy -= 8) ok = !F.solid(x + dx, yy);
      // 벽돌(다리·탑) 위엔 나무를 심지 않는다
      if (ok && (P.mats ?? []).some((m) => (m.m === "brick" || m.m === "trim") && x >= m.x0 && x < m.x1 && y + 4 >= m.y0 && y + 4 < m.y1)) ok = false;
      if (ok && !P.trees.some((T) => Math.abs(T.x - x) < (T.w + w) * 0.3 && Math.abs(T.y - y) < 40)) P.trees.push({ x: Math.round(x), y, w, key: decoKey(kind, sz, R.int(0, 5), reg.pal) });
    }
  }
}

// ── 소품 (설계도 구역): 3D 픽셀 그림 (natprops.js), 지형을 칠할 때 공기 칸에 겹쳐 그린다 ──
// 자리: 하늘이 트인 바닥(지표·섬 윗면) · 동굴 바닥/천장 · 벽돌 방 바닥/천장/뒷벽 횃불
//   P.props = [{ x, y(붙는 점), k(종류), s(크기), v(변형), acc(강조색), hang }]
function placeProps(P) {
  const { F, WP, HP } = P, R = rng((P.seed ^ 0x9e0b5) >>> 0), out = [];
  const solid = (x, y) => y >= HP || (x >= 0 && x < WP && y >= 0 && F.solid(x, y));
  // 벽돌 재질·뒷벽·나무 뒷벽 자리: 8px 칸 지도로 한 번에 (사각형이 수천 개여도 빠르게)
  const GW = Math.ceil(WP / 8) + 1, GH = Math.ceil(HP / 8) + 1, BR = new Uint8Array(GW * GH), WL = new Uint8Array(GW * GH);
  const paint = (G, r, v) => {
    const x0 = Math.max(0, Math.floor(r.x0 / 8)), x1 = Math.min(GW, Math.ceil(r.x1 / 8)), y0 = Math.max(0, Math.floor(r.y0 / 8)), y1 = Math.min(GH, Math.ceil(r.y1 / 8));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) G[y * GW + x] |= v;
  };
  for (const m of P.mats ?? []) m.m === "brick" && paint(BR, m, 1);
  for (const w of P.walls ?? []) w.m !== "stem" && paint(WL, w, w.m === "wood" ? 3 : 1);
  const gAt = (G, x, y) => (x < 0 || y < 0 || x >= WP || y >= HP ? 0 : G[Math.floor(y / 8) * GW + Math.floor(x / 8)]);
  const brickAt = (x, y) => gAt(BR, x, y) === 1;
  const surf = (x) => (P.h ? P.h[clamp(Math.round(x / Q), 0, P.h.length - 1)] : 0);
  // 뒷벽이 있는 자리 (횃불·창·벽감은 뒷벽에만 단다)
  const wallAt = (x, y) => gAt(WL, x, y) > 0;
  // 뒷벽 장식이 통째로 뒷벽 안에 들어가는가 (가장자리에 걸치면 잘려 보인다 · 2026-11-29)
  const wallBox = (x, yA, yB, hw) => {
    for (let y2 = Math.min(yA, yB); y2 <= Math.max(yA, yB); y2 += 8) for (let x2 = x - hw; x2 <= x + hw; x2 += 8) if (!wallAt(x2, y2)) return !1;
    return !0;
  };
  const avoid = [P.peak, P.deep, ...(P.mouths ?? [])].filter(Boolean);
  const pads = P.pads ?? [];
  const water = (P.spec ?? []).filter((r) => r.t === 3 || r.t === 11 || r.t === 12);
  const tres = (P.roomTags ?? []).filter((t) => t.role === "treasure").map((t) => ({ x: (t.x0 + t.x1) / 2, y: t.y1 }));
  const free = (x, y, w) => !avoid.some((a) => Math.abs(a.x - x) < 70 + w / 2 && Math.abs(a.y - y) < 120) && !pads.some((p) => x + w / 2 > p.xa - 16 && x - w / 2 < p.xb + 16 && Math.abs((p.y ?? y) - y) < 40) && !water.some((r) => x + w / 2 > r.x0 - 12 && x - w / 2 < r.x1 + 12 && y > r.y0 - 24 && y < r.y1 + 24) && !tres.some((t) => Math.abs(t.x - x) < 26 + w / 2 && Math.abs(t.y - y) < 60);
  // ── 기둥: 뒷벽에 칠하던 기둥 띠 → 3D 기둥 그림 (뒷벽 층). 기둥 머리·받침 띠는 지운다 ──
  const cols = [], keepW = [];
  for (const wl of P.walls ?? []) (wl.m === "stem" && wl.x1 - wl.x0 <= 26 && wl.y1 - wl.y0 >= 40 ? cols : keepW).push(wl);
  const near = (wl, cc) => wl.x0 < cc.x1 + 6 && wl.x1 > cc.x0 - 6 && (Math.abs(wl.y1 - cc.y0) <= 12 || Math.abs(wl.y0 - cc.y0) <= 12 || Math.abs(wl.y1 - cc.y1) <= 10);
  P.walls = keepW.filter((wl) => !(wl.m === "stem" && wl.y1 - wl.y0 <= 10 && cols.some((cc) => near(wl, cc))));
  for (const cc of cols) {
    const cx = Math.round((cc.x0 + cc.x1) / 2), brk = brickAt(cx, cc.y1 - 8);
    out.push({ x: cx, y: cc.y1 + 1, k: brk ? "p_column" : "p_rockcol", s: Math.round((cc.y1 - cc.y0 + (brk ? 10 : 0)) / 8) * 8, v: Math.round(cc.x1 - cc.x0), acc: null, hang: 0, bg: 1, dim: 0.04, ext: 1, g: brk ? 0 : 1 });
  }
  // 받침 확인: 폭의 85%가 바닥(천장)에 닿고, 반대쪽으로 높이만큼 비었나
  const floorOK = (x, y, w, h) => {
    for (const f of [-0.42, -0.2, 0, 0.2, 0.42]) if (!solid(x + w * f, y + 3) || solid(x + w * f, y - 2)) return false;
    for (const dx of [-w / 2, 0, w / 2]) for (let yy = y - 6; yy > y - h; yy -= 8) if (solid(x + dx, yy)) return false;
    return true;
  };
  const ceilOK = (x, y, w, h) => {
    for (const f of [-0.42, -0.2, 0, 0.2, 0.42]) if (!solid(x + w * f, y - 3) || solid(x + w * f, y + 2)) return false;
    for (const dx of [-w / 2, 0, w / 2]) for (let yy = y + 6; yy < y + h + 48; yy += 8) if (solid(x + dx, yy)) return false;
    return true;
  };
  const placed = [];
  const HEAVY = new Set(["p_boulder", "p_brokencol", "p_statue", "p_sarcoph", "p_menhir", "p_obelisk", "p_basalt", "p_cairn", "p_altar"]);
  const LIGHT = { p_statue: "p_urn", p_altar: "p_candles", p_sarcoph: "p_crates", p_brokencol: "p_rubble", p_boulder: "p_rubble", p_cairn: "p_rubble" };
  const room = (x, y, w) => !placed.some((q) => Math.abs(q.x - x) < (q.w + w) / 2 + 10 && Math.abs(q.y - y) < 40);
  const pickW = (tbl) => {
    let t = R() * tbl.reduce((p, q) => p + q[1], 0);
    for (const q of tbl) if ((t -= q[1]) <= 0) return q[0];
    return tbl[0][0];
  };
  // 크기 배율: 사람 크기 물건은 작게, 바위·기둥·석상 같은 건 방 높이에 맞춰 크게까지
  const SCS = [0.8, 1, 1.25, 1.5, 1.8, 2.2, 2.6], SCW = [2, 4, 4, 3, 2, 1.5, 1];
  // 그림 가짓수를 줄이려고 배율은 정해진 단계로만 (같은 그림을 여러 번 쓴다)
  const snapSc = (v) => SCS.reduce((b, c) => (Math.abs(c - v) < Math.abs(b - v) ? c : b), 1);
  const SCALED = ["p_stalag", "p_stalac", "p_crystal", "p_boulder", "p_bush", "p_shroom", "p_rubble", "p_brokencol", "p_moss", "p_roots", "p_fern", "p_flowers", "p_bones", "p_skulls"];
  const CAP = { p_boulder: 1.25, p_torch: 1, p_brazier: 1.25, p_candles: 1.25, p_altar: 1.25, p_rack: 1.25, p_urn: 1.5, p_crates: 1.5, p_skulls: 1.5, p_bones: 1.5, p_flowers: 1.25, p_fern: 1.5, p_bush: 1.8, p_log: 1.5, p_chain: 1.5, p_cage: 1.5, p_chand: 1.5, p_banner: 1.5, p_web: 1.5, p_shelf: 1.25, p_rubble: 1.8, p_sarcoph: 1.5, p_statue: 2.6 };
  const pickSc = (k, room) => {
    const cap = Math.min(CAP[k] ?? 2.6, room);
    const c = SCS.map((v, i) => (v <= cap ? SCW[i] : 0));
    let t = R() * c.reduce((p, q) => p + q, 0);
    for (let i = 0; i < c.length; i++) if ((t -= c[i]) <= 0) return SCS[i];
    return 1;
  };
  const tryPut = (x, yy, k, hang, o = {}) => {
    const s = o.s ?? (["p_statue", "p_shelf", "p_crates", "p_brazier", "p_torch", "p_altar", "p_rack", "p_sarcoph", "p_niche", "p_cage", "p_chand"].includes(k) ? 0 : SCALED.includes(k) ? R.int(1, 2) : R.int(0, 2));
    const [w0, h0] = propSize(k, s), sc = o.sc ?? pickSc(k, (o.room ?? 300) / (h0 + 18)), w = w0 * sc, h = h0 * sc;
    if (!free(x, yy, w) || !room(x, yy, w) || !(hang ? ceilOK(x, yy, w, h) : floorOK(x, yy, w, h + 6))) return false;
    // (⑥ 6-4) 무거운 것(큰 바위·기둥·석상·관): 얇은 널판·바위 턱 위에 얹지 않는다 — 받침이 폭 60% 넘게 16px 두께
    if (!hang && HEAVY.has(k) && w > 26 && [-0.3, 0, 0.3].some((f) => !solid(x + w * f, yy + 16))) return false;
    placed.push({ x, y: yy, w });
    // 바닥 소품은 2px, 매단 소품은 6px 바위에 묻어 떠 보이지 않게
    // 종유석: 물방울이 떨어질 바닥까지 거리 (움직임 층에서 쓴다)
    let fall = 0;
    if (k === "p_stalac") for (let q = yy + 8; q < yy + 900 && !solid(x, q); q += 4) fall = q - yy;
    out.push({ x: Math.round(x), y: Math.round(hang ? yy - 6 : yy + 2), k, s, v: k === "p_boulder" ? R.int(0, 3) : SCALED.includes(k) ? 0 : R.int(0, 1), sc, acc: o.acc ?? null, hang: hang ? 1 : 0, g: o.g ?? 0, ...(fall ? { fall } : {}) });
    return true;
  };
  // 설계에서 정한 자리 소품 (자리 검사 없이 먼저 놓는다)
  for (const q of P.fixedProps ?? []) {
    const hang = (q.hang ?? propHangs(q.k)) ? 1 : 0, s = q.s ?? 1, sc = q.sc ?? 1;
    const [w0] = propSize(q.k, s);
    let qy = q.y;
    // 매다는 소품(깃발·사슬…)인데 자리가 바닥(밑이 바위, 위가 공기)이면 바로 위 천장 밑면으로 옮긴다
    //   바닥에서 아래로 그려져 조각만 떠 보이던 문제 (2026-11-28)
    if (hang && !solid(q.x, qy - 4) && solid(q.x, qy + 4)) {
      let c = qy - 8;
      while (c > qy - 320 && !solid(q.x, c)) c -= 2;
      if (!solid(q.x, c)) continue;
      while (solid(q.x, c + 1)) c++;
      qy = c + 4;
    }
    // 무거운 것(석상·제단·관…)이 얇은 나무판이나 턱 끝에 놓이면 가벼운 같은 분위기 소품으로 바꾼다 (⑥ 받침 규칙)
    let k = q.k;
    if (!hang && HEAVY.has(k) && w0 * sc > 26 && [-0.3, 0, 0.3].some((f) => !solid(q.x + w0 * sc * f, qy + 16))) k = LIGHT[k] ?? "p_rubble";
    placed.push({ x: q.x, y: qy, w: w0 * sc });
    out.push({ x: Math.round(q.x), y: Math.round(hang ? qy - 6 : qy + 2), k, s, v: q.v ?? 0, sc, acc: q.acc ?? null, hang, g: 0 });
  }
  // 지역 장식 표: 그린스텝은 고원 풀밭 소품, 굴·계단엔 종유석·수정 대신 이끼·뿌리·고사리
  const GS = P.z?.reg?.look === "greenstep" || P.z?.reg?.deco === "green";
  // 스톤브리지: 돌 도시 — 바위 방엔 수정·종유석 대신 무너진 석재·항아리, 천장엔 사슬
  const SB = P.z?.reg?.look === "stonebridge";
  // 리프크라운: 나무 속·잎 방 — 버섯·고사리·둥지, 천장엔 뿌리·이끼
  const LC = P.z?.reg?.look === "leafcrown";
  // 동굴 구역 짜임별 소품 (설계도 cave.style): 바닥·천장 소품표, 뒷벽 큰 소품, 수정·버섯 색
  const CS = P.bp?.cave?.style ?? null;
  const PK = PKITS[P.z?.id] ?? null;
  const CRY = PK?.cry ?? (CS === "drip" ? [0x80e0ff, 0xd8f4ff, 0x60c8e8] : CS === "mine" ? [0xc080ff, 0xffa040, 0xa070f0] : [0x60d0ff, 0xc080ff, 0xffd070]);
  const SHR = PK?.shr ?? (CS === "root" ? [0x60f0c0, 0xc070f0, 0xffb040, 0x80e0ff] : [0xc060e0, 0x40e0c0, 0xffa040]);
  const CAVE_FLOOR = PK?.cave ?? {
    drip: [["p_stalag", 44], ["p_boulder", 16], ["p_crystal", 10], ["p_rubble", 8], ["p_bones", 5], ["p_shroom", 4]],
    mine: [["p_crates", 16], ["p_rubble", 18], ["p_ore", 14], ["p_boulder", 10], ["p_rack", 8], ["p_cart", 6], ["p_log", 6], ["p_bones", 5], ["p_anvil", 3]],
    root: [["p_shroom", 34], ["p_fern", 18], ["p_log", 10], ["p_boulder", 8], ["p_flowers", 6], ["p_stalag", 6], ["p_bones", 5]],
    green: [["p_fern", 18], ["p_boulder", 14], ["p_rubble", 10], ["p_crates", 6], ["p_flowers", 4]],
    grove: [["p_shroom", 22], ["p_fern", 20], ["p_log", 10], ["p_nest", 6], ["p_flowers", 10], ["p_bush", 8], ["p_hive", 3]],
    stone: [["p_rubble", 18], ["p_urn", 14], ["p_brokencol", 10], ["p_crates", 10], ["p_boulder", 8], ["p_statue", 5], ["p_candles", 5]],
  }[GS ? "green" : SB ? "stone" : LC ? "grove" : CS];
  const CAVE_CEIL = PK?.ceil ?? { drip: [["p_stalac", 70], ["p_moss", 8], ["p_web", 6]], mine: [["p_chain", 24], ["p_web", 18], ["p_cage", 8], ["p_moss", 4]], root: [["p_roots", 50], ["p_moss", 26], ["p_web", 8], ["p_stalac", 6]], green: [["p_roots", 44], ["p_moss", 36], ["p_web", 6]], stone: [["p_chain", 24], ["p_web", 12], ["p_moss", 6]], grove: [["p_roots", 40], ["p_moss", 30], ["p_web", 10]] }[GS ? "green" : SB ? "stone" : LC ? "grove" : CS];
  const woodAt = (x, y) => (gAt(WL, x, y) & 2) > 0;
  // 구름 디딤돌: 위에도 아래에도 아무것도 두지 않는다
  const CL = (P.spec ?? []).filter((s) => s.t === 2);
  const onCloud = (x, y) => CL.some((s) => x >= s.x0 - 8 && x < s.x1 + 8 && y >= s.y0 - 14 && y <= s.y1 + 14);
  P.trees = (P.trees ?? []).filter((T) => !onCloud(T.x, T.y + 2));
  // ── 나무: 옛 그림(natdeco) 대신 3D 픽셀 나무 ──
  for (const T of P.trees ?? []) {
    const [, kind, sS, vS] = T.key.split(":");
    const k = kind === "pine" ? "p_pine" : kind === "dead" ? (["grassmere", "mossbark", "greenstep", "leafcrown"].includes(P.z?.reg?.look) ? "p_oak" : "p_dead") : ["oak", "willow", "pale"].includes(kind) ? "p_oak"
      : kind === "cactus" ? "p_cactus" : kind === "shroom" ? "p_shroom" : kind === "crystal" ? "p_crystal" : kind === "pillar" || kind === "arch" ? "p_brokencol" : null;
    if (!k) continue;
    out.push({ x: T.x, y: T.y + 2, k, s: Math.min(2, +sS), v: +vS % 2, acc: null, hang: 0, sc: 1, g: 0 });
    T.conv = 1;
  }
  P.trees = (P.trees ?? []).filter((T) => !T.conv);
  const T_OPEN = PK?.open ?? (GS ? [["p_flowers", 30], ["p_bush", 16], ["p_fern", 14], ["p_boulder", 12], ["p_cairn", 6], ["p_menhir", 3], ["p_sheep", 3]] : [["p_bush", 34], ["p_flowers", 26], ["p_boulder", 18], ["p_fern", 16], ["p_log", 6]]);
  const T_UGB = PK?.ugb ?? [["p_sarcoph", 12], ["p_skulls", 14], ["p_rubble", 16], ["p_brokencol", 10], ["p_urn", 10], ["p_brazier", 8], ["p_rack", 8], ["p_altar", 5], ["p_crates", 6], ["p_candles", 8]];
  const T_SKB = PK?.skb ?? (GS ? [["p_candles", 16], ["p_urn", 12], ["p_lectern", 10], ["p_shelf", 10], ["p_statue", 8], ["p_brazier", 8], ["p_crates", 4]] : [["p_statue", 14], ["p_urn", 16], ["p_brazier", 12], ["p_candles", 12], ["p_altar", 8], ["p_shelf", 7], ["p_crates", 5], ["p_brokencol", 8], ["p_rubble", 6]]);
  const torchAt = [], bgAt = [];
  // ── 큰 물건 (구역 꾸러미): 평평한 바닥을 훑어 띄엄띄엄, 가까운 곳에 같은 물건이 다시 서지 않게 ──
  if (PK?.big && !P.z.duel) {
    const bigs = [];
    const NOSTEP = new Set(["p_oak", "p_dead", "p_mangrove", "p_glasstree", "p_bigshroom", "p_arch", "p_pine"]);
    let gap = 0;
    for (let x = 80; x < WP - 80; x += 16) {
      let prev = solid(x, 0);
      for (let y = 8; y < HP - 8; y += 8) {
        const sd = solid(x, y);
        if (sd === prev) continue;
        prev = sd;
        if (!sd) continue;
        let yy = y;
        while (yy > y - 8 && solid(x, yy - 1)) yy--;
        if (!solid(x - 20, yy + 4) || !solid(x + 20, yy + 4) || solid(x - 20, yy - 4) || solid(x + 20, yy - 4)) continue;
        let clear = 0;
        for (let q = yy - 4; q > yy - 200 && !solid(x, q); q -= 4) clear += 4;
        if (clear < 72) continue;
        const brk = brickAt(x, yy + 6), inside = brk || wallAt(x, yy - 24) || (P.kind !== "sky" && yy > surf(x) + 24);
        const L = inside ? PK.bigc : PK.big;
        if (!L?.length || bigs.some((b) => Math.abs(b.x - x) < b.g && Math.abs(b.y - yy) < 110) || R() > 0.3) continue;
        // 가까이(900px)에 이미 있는 종류는 빼고 고른다
        const fresh = L.filter((k) => !bigs.some((b) => b.k === k && Math.hypot(b.x - x, (b.y - yy) * 1.6) < 900));
        const k = (fresh.length ? fresh : L)[R.int(0, (fresh.length ? fresh : L).length - 1)];
        for (const s of R() < 0.35 ? [2, 1, 0] : R() < 0.6 ? [1, 0] : [0]) {
          const [w, h] = propSize(k, s);
          if (h + 14 > clear || !free(x, yy, w * 0.8) || onCloud(x, yy)) continue;
          const fw = NOSTEP.has(k) ? 0.5 : 0.9;
          let ok = room(x, yy, w * 0.8);
          for (const f of [-0.5, -0.25, 0, 0.25, 0.5]) ok = ok && solid(x + w * fw * f, yy + 5) && !solid(x + w * fw * f, yy - 3);
          for (const f of [-0.4, 0, 0.4]) for (let q = yy - 8; ok && q > yy - h; q -= 8) ok = !solid(x + w * f, q);
          // 무거운 것은 발밑 16px까지 받침이 있어야 (얇은 턱 위에 큰 돌 X)
          if (ok && HEAVY.has(k) && w > 26) for (const f of [-0.3, 0, 0.3]) ok = ok && solid(x + w * f, yy + 16);
          if (!ok) continue;
          gap = 150 + R.int(0, 240);
          bigs.push({ x, y: yy, k, g: gap + w / 2 });
          placed.push({ x, y: yy, w: w * 0.8 });
          const shr = k === "p_bigshroom", cr = k === "p_crystal" || k === "p_obelisk";
          out.push({ x, y: yy + 2, k, s, v: R.int(0, 3), sc: 1, acc: shr ? SHR[R.int(0, SHR.length - 1)] : cr ? CRY[R.int(0, CRY.length - 1)] : null, hang: 0, g: inside && P.kind !== "sky" ? 1 : 0 });
          break;
        }
      }
    }
  }
  // ── (⑥ 6-5) 구역 랜드마크: 가운데 쪽, 위가 가장 넓게 트인 평평한 바닥 하나 (뒷벽 층, 충돌 없음) ──
  {
    const li = LANDMARK_ZONES.indexOf(P.z?.id), LD = li >= 0 ? lmDesign(P.z.id) : null;
    if (LD && !P.z.duel) {
      let best = null;
      for (let x = Math.round(WP * 0.12); x < WP * 0.88; x += 24) {
        let prev = solid(x, 0);
        for (let y = 8; y < HP - 8; y += 8) {
          const sd = solid(x, y);
          if (sd === prev) continue;
          prev = sd;
          if (!sd) continue;
          let yy = y;
          while (yy > y - 8 && solid(x, yy - 1)) yy--;
          // 발밑 폭(그림 폭의 70%)이 고르게 평평해야 선다
          const fw = LD.w * LD.hp * 4.7 * 0.35;
          let flat = !0;
          for (const f of [-1, -0.66, -0.33, 0.33, 0.66, 1]) if (!solid(x + fw * f, yy + 8) || solid(x + fw * f, yy - 8)) { flat = !1; break; }
          if (!flat) continue;
          let clear = 0;
          for (let q = yy - 4; q > yy - 900 && !solid(x, q) && !solid(x - 40, q) && !solid(x + 40, q); q -= 4) clear += 4;
          const ug = P.kind !== "sky" && yy > surf(x) + 24, hd = Math.min(ug ? 420 : 560, Math.round(LD.hp * 470), clear - 24);
          if (hd < (ug ? 170 : 230)) continue;
          // 지상 구역은 지표(하늘섬·땅속 말고), 하늘 구역은 섬 위, 동굴은 큰 굴
          const sky = P.kind === "ground" && yy < surf(x) - 160;
          const sc = hd - Math.abs(x - WP / 2) * 0.12 - (ug && P.kind === "ground" ? 400 : 0) - (sky ? 400 : 0);
          (!best || sc > best.sc) && (best = { x, y: yy, hd, sc });
        }
      }
      best && out.push({ x: best.x, y: best.y + 6, k: "p_lm", s: Math.round(best.hd / 20) * 20, v: li, sc: 1, acc: null, hang: 0, g: 0, lm: 1 });
      best && (P.landmark = { x: best.x, y: best.y, h: Math.round(best.hd / 20) * 20, id: P.z.id });
    }
  }
  for (let x = 40; x < WP - 40; x += 8) {
    let prevSolid = solid(x, 0);
    for (let y = 4; y < HP - 4; y += 4) {
      const sd = solid(x, y);
      if (sd === prevSolid) continue;
      prevSolid = sd;
      let yy = y;
      while (yy > y - 4 && solid(x, yy - 1) === sd) yy--;
      // 하늘 구역: 땅속이 없다 (섬 윗면 = 바깥 소품, 섬 속 방 = 뒷벽이 있으면 동굴 소품)
      const ug = P.kind === "sky" ? !1 : yy > surf(x) + 24, brk = brickAt(x, sd ? yy + 6 : yy - 6);
      if (onCloud(x, yy)) continue;
      if (sd) {
        // ── 바닥 ──
        let clear = 0;
        for (let q = yy - 4; q > yy - 320 && !solid(x, q); q -= 4) clear += 4;
        let open = clear >= 316;
        for (let q = yy - 320; q > Math.max(0, yy - 520) && open; q -= 16) solid(x, q) && (open = false);
        // 동굴 소품은 땅속이거나 섬 속(뒷벽이 있는 곳)만. 위에 하늘섬이 있어도 트인 땅은 바깥 소품
        const ctx = brk ? (ug ? "ugb" : "skb") : ug || wallAt(x, yy - 24) ? "cave" : "open";
        void open;
        const deep = ug && yy > surf(x) + 1400;
        // 뒷벽 장식 (뒷벽 층): 하늘 신전은 창·걸개, 땅속 던전은 벽감·때 낀 걸개, 큰 동굴은 흐릿한 큰 종유석·수정
        if (ctx === "skb" && clear >= 170 && wallBox(x, yy - clear + 6, yy - 20, 40) && !bgAt.some((q) => Math.abs(q.x - x) < 320 && Math.abs(q.y - yy) < 120) && free(x, yy, 40)) {
          const win = R() < 0.5, sz = clear > 220 ? 2 : 1;
          bgAt.push({ x, y: yy });
          out.push({ x, y: win ? yy - 70 : yy - clear + 6, k: win ? "p_window" : "p_tapestry", s: sz, v: R.int(0, 1), acc: null, hang: win ? 0 : 1, bg: 1 });
        } else if (ctx === "ugb" && clear >= 110 && wallBox(x, yy - Math.min(clear, 170) + 6, yy - 12, 32) && !bgAt.some((q) => Math.abs(q.x - x) < 260 && Math.abs(q.y - yy) < 100) && free(x, yy, 40)) {
          bgAt.push({ x, y: yy });
          const tap = clear >= 170 && R() < 0.35;
          out.push({ x, y: tap ? yy - clear + 6 : yy - 30 - R.int(0, 20), k: tap ? "p_tapestry" : "p_niche", s: 1, v: R.int(0, 1), sc: tap ? 1 : R() < 0.5 ? 1 : 1.25, acc: null, hang: tap ? 1 : 0, bg: 1, g: 1 });
        } else if (ctx === "cave" && !GS && !SB && !LC && !(CS === "mine" && woodAt(x, yy - 24)) && clear >= 150 && (!wallAt(x, yy - 24) || wallBox(x, yy - Math.min(clear, 200), yy - 8, Math.round(Math.min(2.6, clear / 70) * 18))) && !out.some((q) => q.bg && !q.hang && Math.abs(q.x - x) < 170 && Math.abs(q.y - yy) < 140) && R() < 0.85) {
          const big = Math.min(2.6, clear / 70);
          const bk = PK ? pickW(PK.back) : CS === "root" ? (R() < 0.6 ? "p_shroom" : "p_stalag") : CS === "mine" ? "p_rockcol" : R() < (CS === "drip" ? 0.85 : 0.7) ? "p_stalag" : "p_crystal";
          bk === "p_rockcol"
            ? clear >= 170 && clear < 316 && out.push({ x, y: yy + 2, k: "p_rockcol", s: Math.round((clear + 8) / 8) * 8, v: 18, acc: null, hang: 0, bg: 1, dim: 0.04, ext: 1, g: 1 })
            : out.push({ x, y: yy + 2, k: bk, s: 2, v: R.int(0, 1), sc: snapSc(Math.max(1.25, big * (0.6 + R() * 0.4))), acc: bk === "p_shroom" ? SHR[R.int(0, SHR.length - 1)] : CRY[R.int(0, CRY.length - 1)], hang: 0, bg: 1, g: 1 });
        }
        const rate = ctx === "open" ? 0.075 : ctx === "cave" ? 0.15 : 0.12;
        if (R() > rate) continue;
        // 그린스텝 나무 벽 방 = 사람 사는 곳 (살림 소품)
        const home = GS && ctx === "cave" && woodAt(x, yy - 24);
        const k = home ? pickW([["p_crates", 18], ["p_hay", 16], ["p_urn", 14], ["p_wool", 8], ["p_cheese", 6], ["p_shelf", 6]]) : ctx === "open" ? pickW(T_OPEN) : ctx === "ugb" ? pickW(T_UGB) : ctx === "skb" ? pickW(T_SKB) : CAVE_FLOOR ? pickW(CAVE_FLOOR) : pickW([["p_stalag", 28], ["p_shroom", 16], ["p_crystal", deep ? 24 : 12], ["p_boulder", 14], ["p_bones", 7], ["p_rubble", 8], ["p_skulls", 3]]);
        // (⑥ 6-4) 바위는 무리로: 큰 것 1 + 중간 2 + 작은 것 3~5, 사이에 빈 자리 (한 개씩 흩뿌리지 않는다)
        if (k === "p_boulder" && clear >= 60) {
          const near = (dx) => { const nx = x + dx; let ny = yy - 24; while (ny < yy + 24 && !solid(nx, ny)) ny++; return ny < yy + 24 && !solid(nx, ny - 1) && ny > yy - 24 && free(nx, ny, 30) && room(nx, ny, 30) ? ny : null; };
          // 무리가 들어갈 땅이 없으면(좁은 턱) 작은 돌 하나만
          const fit = [-200, -160, -120, -80, 80, 120, 160, 200].filter((dx) => near(dx) !== null).length;
          if (fit < 4) { tryPut(x, yy, "p_boulder", false, { room: clear, g: ug ? 1 : 0, s: 0, sc: 1 }); continue; }
          if (tryPut(x, yy, k, false, { room: clear, g: ug ? 1 : 0, s: 2, sc: 1 })) {
            // 큰 것(폭 ~70) 둘레 간격: 중간(폭 ~52)은 ±75~90, 작은 것(폭 ~34)은 그 바깥 ±115~175
            const side = R() < 0.5 ? -1 : 1, seq = [[1, side * (76 + R() * 14)], [1, -side * (78 + R() * 14)], [0, side * (118 + R() * 12)], [0, -side * (120 + R() * 14)], [0, side * (160 + R() * 16)], [0, -side * (162 + R() * 16)], [0, side * (200 + R() * 20)]];
            const nSmall = R.int(3, 5);
            for (let i = 0; i < 2 + nSmall; i++) {
              const [sz, dx0] = seq[i], kk = sz || R() < 0.5 ? "p_boulder" : "p_rubble";
              // 자리가 안 맞으면 조금 더 멀리·가까이 다시
              for (const f of [1, 1.18, 0.9, 1.35]) { const dx = dx0 * f + (R() - 0.5) * 6, ny = near(dx); if (ny !== null && tryPut(x + dx, ny, kk, false, { room: clear, g: ug ? 1 : 0, s: sz, sc: 1 })) break; }
            }
          }
          continue;
        }
        tryPut(x, yy, k, false, { room: clear, g: ug ? 1 : 0, acc: k === "p_crystal" ? CRY[R.int(0, CRY.length - 1)] : k === "p_shroom" ? SHR[R.int(0, SHR.length - 1)] : null });
        // 벽돌 방: 뒷벽 횃불 (천장이 높은 방, 220px마다)
        //   뒷벽 층(bg)에 그린다: 앞 지형 층에 그리면 입체 깊이 차이로 벽에서 미끄러져 허공에 떠 보였다 (2026-11-28)
        const mineW = CS === "mine" && woodAt(x + 40, yy - 60);
        if ((brk || mineW) && clear >= 110 && !torchAt.some((t) => Math.abs(t.x - x) < (mineW ? 300 : 220) && Math.abs(t.y - yy) < 60) && free(x + 40, yy, 12)) {
          let c2 = 0;
          for (let q = yy - 4; q > yy - 120 && !solid(x + 40, q); q -= 4) c2 += 4;
          c2 >= 110 && (wallBox(x + 40, yy - 80, yy - 20, 12) || mineW) && (torchAt.push({ x: x + 40, y: yy }), out.push({ x: x + 40, y: yy - 46, k: "p_torch", s: 0, v: 0, acc: null, hang: 0, bg: 1, dim: 0 }));
        }
      } else {
        // ── 천장 (바위 밑) ──
        if (yy < 40) continue;
        let below = 0;
        for (let q = yy + 4; q < yy + 260 && !solid(x, q); q += 4) below += 4;
        if (below < 100) continue;
        // 바깥 하늘의 섬 밑면(뒷벽 없는 곳)에는 종유석·사슬을 달지 않는다
        if (!ug && !brk && !wallAt(x, yy + 30)) continue;
        // 그린스텝: 벽돌 다리 밑 같은 바깥 하늘에도 달지 않는다
        if ((GS || SB || LC) && !wallAt(x, yy + 30)) continue;
        const ctx = brk ? (ug ? "ugb" : "skb") : "cave";
        // 큰 동굴 천장 뒷벽: 흐릿한 큰 종유석 (바위에 묻혀 붙는다)
        if (ctx === "cave" && !GS && !SB && !LC && below >= 170 && !out.some((q) => q.bg && q.hang && Math.abs(q.x - x) < (CS === "drip" ? 130 : 190) && Math.abs(q.y - yy) < 120) && CS !== "mine" && R() < 0.8 && ceilOK(x, yy, 30, 60))
          out.push({ x, y: yy - 6, k: CS === "root" && R() < 0.7 ? "p_roots" : "p_stalac", s: 2, v: R.int(0, 1), sc: snapSc(Math.min(2.6, 1.25 + R() * below / 160)), acc: null, hang: 1, bg: 1, g: 1 });
        if (R() > (ctx === "cave" ? (CS === "drip" ? 0.2 : 0.12) : 0.08)) continue;
        const tall = below > 170;
        const k = GS && ctx === "cave" && woodAt(x, yy + 30) ? pickW([["p_web", 10], ["p_chain", 6]]) : ctx === "ugb" ? pickW([["p_chain", 18], ["p_cage", 14], ["p_web", 16], ["p_moss", 16], ["p_chand", tall ? 10 : 0], ["p_banner", tall ? 8 : 0]]) : ctx === "skb" ? pickW([["p_banner", tall ? 30 : 0], ["p_chand", tall ? 20 : 0], ["p_chain", 12], ["p_web", 6]]) : CAVE_CEIL ? pickW(CAVE_CEIL) : pickW([["p_stalac", 50], ["p_roots", ug ? 10 : 40], ["p_moss", 24]]);
        tryPut(x, yy, k, true, { room: below - 60, g: ug ? 1 : 0 });
      }
    }
  }
  P.props = out;
}
// 8px 블록 맞추기: 블록 가운데 값의 부호로 블록 전체가 바위/공기가 되도록 격자 값을 다시 쓴다.
// 블록 가운데 격자점 = ±8, 블록 경계 격자점 = 둘러싼 블록이 모두 같으면 그 부호, 섞이면 0
// → 쌍선형 보간해도 각 픽셀의 부호가 자기 블록의 부호와 같다 (보이는 모양 = 밟는 모양 = 네모 블록)
function cellsOf(P) {
  const { F } = P, LW = F.LW, LH = F.LH, d = F.d;
  const S = BLK / Q; // 블록 하나 = 격자 2칸
  const NX = Math.floor((LW - 1) / S), NY = Math.floor((LH - 1) / S);
  const cell = scratch("BS", Int8Array, NX * NY);
  for (let cy = 0; cy < NY; cy++)
    for (let cx = 0; cx < NX; cx++) cell[cy * NX + cx] = d[(cy * S + 1) * LW + cx * S + 1] > 0 ? 1 : -1;
  return { cell, NX, NY };
}
function writeCells(P, C) {
  const { F } = P, LW = F.LW, LH = F.LH, d = F.d;
  const { cell, NX, NY } = C;
  // (12/19 속도) 줄마다 위아래 두 칸 줄의 합을 먼저 만들고 좌우로 묶는다 — 칸은 늘 ±1이라 결과는 아래 설명과 같다
  if (LW === NX * 2 + 1 && LH === NY * 2 + 1) {
    const lo = new Int8Array(NX), hi = new Int8Array(NX);
    for (let j = 0; j < LH; j++) {
      const cy1 = Math.min(NY - 1, j >> 1), cy0 = j & 1 ? cy1 : Math.max(0, (j >> 1) - 1), r0 = cy0 * NX, r1 = cy1 * NX, row = j * LW;
      for (let x = 0; x < NX; x++) { const a = cell[r0 + x], b = cell[r1 + x]; (lo[x] = a < b ? a : b), (hi[x] = a > b ? a : b); }
      for (let x = 0; x < NX; x++) {
        const l = lo[x], h = hi[x], k = row + x * 2, l0 = x ? lo[x - 1] : l, h0 = x ? hi[x - 1] : h;
        d[k + 1] = l === h ? l * 8 : 0;
        d[k] = l === h && l0 === h0 && l === l0 ? l * 8 : 0;
      }
      d[row + LW - 1] = lo[NX - 1] === hi[NX - 1] ? lo[NX - 1] * 8 : 0;
    }
    return;
  }
  // 격자점마다 둘레 칸(최대 넷): 바위(1)와 빈 곳(-1)이 섞이면 0, 아니면 그 부호 × 8 (칸 밖 = 0, 무시)
  //   (2026-12-15 속도: 점마다 작은 배열을 만들던 것을 미리 센 칸 번호로 — 결과 같음)
  const CX0 = new Int32Array(LW), CX1 = new Int32Array(LW);
  for (let i = 0; i < LW; i++) {
    const oi = i & 1, cx0 = oi ? (i - 1) >> 1 : (i >> 1) - 1, cx1 = oi ? cx0 : i >> 1;
    CX0[i] = cx0 >= 0 && cx0 < NX ? cx0 : -1, CX1[i] = cx1 >= 0 && cx1 < NX ? cx1 : -1;
  }
  for (let j = 0; j < LH; j++) {
    const oj = j & 1, cy0 = oj ? (j - 1) >> 1 : (j >> 1) - 1, cy1 = oj ? cy0 : j >> 1;
    const r0 = cy0 >= 0 && cy0 < NY ? cy0 * NX : -1, r1 = cy1 >= 0 && cy1 < NY ? cy1 * NX : -1, row = j * LW;
    for (let i = 0; i < LW; i++) {
      const a = CX0[i], b = CX1[i];
      let pos = 0, neg = 0, v;
      if (r0 >= 0) {
        if (a >= 0) (v = cell[r0 + a]), v > 0 ? (pos = 1) : v < 0 && (neg = 1);
        if (b >= 0) (v = cell[r0 + b]), v > 0 ? (pos = 1) : v < 0 && (neg = 1);
      }
      if (r1 >= 0) {
        if (a >= 0) (v = cell[r1 + a]), v > 0 ? (pos = 1) : v < 0 && (neg = 1);
        if (b >= 0) (v = cell[r1 + b]), v > 0 ? (pos = 1) : v < 0 && (neg = 1);
      }
      d[row + i] = pos && neg ? 0 : pos ? 8 : neg ? -8 : 0;
    }
  }
}
function blockSnap(P) {
  writeCells(P, cellsOf(P));
}
// 임시 버퍼 재사용 (구역마다 수 MB씩 새로 만들면 쓰레기 수거로 가끔 크게 멈춘다)
const SCR = new Map();
function scratch(name, Ctor, n) {
  let a = SCR.get(name);
  if (!a || a.length < n || !(a instanceof Ctor)) SCR.set(name, (a = new Ctor(Math.ceil(n * 1.05))));
  return a.subarray(0, n);
}

// ── 공용 도형 ────────────────────────────────────────
// 바위 더하기: F = max(F, sdf)  (sdf: 안쪽 양수, px)
function addShape(P, x0, y0, x1, y1, sdf) {
  const { F } = P, LW = F.LW, d = F.d;
  const i0 = Math.max(0, Math.floor(x0 / Q)), i1 = Math.min(LW - 1, Math.ceil(x1 / Q));
  const j0 = Math.max(0, Math.floor(y0 / Q)), j1 = Math.min(F.LH - 1, Math.ceil(y1 / Q));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const v = sdf(i * Q, j * Q);
      const k = j * LW + i;
      if (v > d[k]) d[k] = v > 12 ? 12 : v;
    }
}
// 파내기: F = min(F, -sdf)
function cutShape(P, x0, y0, x1, y1, sdf) {
  const { F } = P, LW = F.LW, d = F.d;
  const i0 = Math.max(0, Math.floor(x0 / Q)), i1 = Math.min(LW - 1, Math.ceil(x1 / Q));
  const j0 = Math.max(0, Math.floor(y0 / Q)), j1 = Math.min(F.LH - 1, Math.ceil(y1 / Q));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const v = -sdf(i * Q, j * Q);
      const k = j * LW + i;
      if (v < d[k]) d[k] = v < -12 ? -12 : v;
    }
}
// 평평한 바닥 (칸 경계에 정확히): 문·보스 방·함정 자리. 위쪽 공기는 얇게만 (방 모양은 따로 판다)
function flatFloor(P, xa, xb, yF, above = 12, below = 28, feather = 20) {
  const { F } = P, LW = F.LW, d = F.d;
  const FA = 12, FB = 12;
  const i0 = Math.max(0, Math.floor((xa - feather) / Q)), i1 = Math.min(LW - 1, Math.ceil((xb + feather) / Q));
  const j0 = Math.max(0, Math.floor((yF - above - FA) / Q)), j1 = Math.min(F.LH - 1, Math.ceil((yF + below + FB) / Q));
  for (let j = j0; j <= j1; j++) {
    const y = j * Q;
    let t = y - yF;
    t = t > 8 ? 8 : t < -8 ? -8 : t;
    // 띠 안은 정확히, 띠 바깥은 원래 값으로 부드럽게
    const vy = y < yF - above ? smooth((y - (yF - above - FA)) / FA) : y > yF + below ? smooth((yF + below + FB - y) / FB) : 1;
    if (vy <= 0) continue;
    for (let i = i0; i <= i1; i++) {
      const x = i * Q;
      const wx = x < xa ? smooth(1 - (xa - x) / feather) : x > xb ? smooth(1 - (x - xb) / feather) : 1;
      const w = wx * vy;
      if (w <= 0) continue;
      const k = j * LW + i;
      // 바닥 위 공기는 반드시 비우고(min), 아래 바위는 반드시 채운다(max)
      const cur = d[k];
      const tgt = y < yF ? Math.min(cur, t) : Math.max(cur, t);
      d[k] = cur + (tgt - cur) * w;
    }
  }
}

// 바위섬 (윗면은 x의 함수라 반드시 밟을 수 있다)
// 밑면 = 얕은 몸통 + 아래로 처진 덩어리 여러 개(위치·폭·깊이 제각각) + 두 겹 거친 잡음 → 원뿔·반원이 아닌 불규칙한 바윗덩이
// st: rock | cloud | garden | spire | ledge
function island(P, cx, top, w, t, st, opt = {}) {
  const { N, R } = P;
  const hw = w / 2, so = R() * 1000;
  const tilt = st === "ledge" ? R.range(-0.02, 0.02) : R.range(-0.05, 0.05);
  const lipL = R.range(0.7, 0.9), lipR = R.range(0.7, 0.9), rimD = st === "cloud" ? R.range(8, 14) : R.range(4, 11);
  const shape = opt.shape ?? "plateau";
  const boxy = shape === "mesa" || shape === "hollow";
  let body = st === "spire" ? 0.44 : st === "cloud" ? 0.4 : st === "ledge" ? 0.62 : st === "garden" ? 0.42 : 0.34;
  if (boxy) body = 0.62;
  if (shape === "twin") body = 0.22;
  const nl = opt.lobes ?? (st === "ledge" ? R.int(0, 1) : st === "spire" ? R.int(1, 3) : R.int(2, 4));
  const lobes = [];
  // 쌍봉: 양쪽에 깊은 덩어리 두 개, 가운데는 얇은 다리
  if (shape === "twin") for (const u of [-0.5, 0.5]) lobes.push({ u: u + R.range(-0.08, 0.08), s: R.range(0.3, 0.4), d: t * R.range(0.85, 1.1) });
  for (let k = shape === "twin" ? nl : 0; k < nl; k++) {
    const s = st === "spire" ? R.range(0.22, 0.42) : st === "cloud" ? R.range(0.32, 0.66) : R.range(0.2, 0.48);
    lobes.push({ u: R.range(-0.66, 0.66), s, d: t * (k === 0 ? R.range(0.8, 1) : R.range(0.4, 0.85)) });
  }
  const crag = st === "spire" ? 0.32 : st === "cloud" ? 0.1 : st === "garden" ? 0.16 : 0.24;
  const topAt =
    opt.topFn ??
    ((x) => {
      const u = (x - cx) / hw, au = u < 0 ? -u : u;
      const lip = u < 0 ? lipL : lipR;
      const r = au > lip ? (au - lip) / (1 - lip) : 0;
      // 계단형: 단마다 높이가 다르다 (단 높이는 한 번 뛰어 오를 만큼)
      let off = 0;
      if (opt.tiers) for (const T of opt.tiers) if (u >= T.u0 && u < T.u1) off = T.off;
      // 윗면은 평평하게 (가장자리만 한두 블록 내려간다)
      return top + off + (r > 0.55 ? BLK : 0) + (r > 0.85 ? BLK : 0) + (opt.round && au > 0.86 ? Math.round((opt.round * ((au - 0.86) / 0.14) ** 2) / BLK) * BLK : 0) + (opt.hill ? opt.hill(x) : 0);
    });
  // 밑면은 16px 기둥마다 한 깊이(8px 단위) → 거꾸로 선 계단 피라미드 같은 블록 밑면
  const botAt = (x0) => {
    const x = Math.floor(x0 / 16) * 16 + 8;
    return Math.max(topAt(x0) + BLK, Math.round(botRaw(x) / BLK) * BLK);
  };
  const botRaw = opt.botFn ?? ((x) => {
    const u = (x - cx) / hw, au = u < 0 ? -u : u;
    const env = 1 - au * au;
    if (env <= 0) return topAt(x);
    // 탑형·속 빈 섬은 옆면이 거의 곧게 선 덩어리
    let dep = t * body * (boxy ? Math.pow(env, 0.22) : Math.sqrt(env));
    const e3 = env * 3 < 1 ? env * 3 : 1;
    for (const L of lobes) {
      const v = (u - L.u) / L.s, q = 1 - v * v;
      if (q <= 0) continue;
      const lv = L.d * (st === "spire" ? q * Math.sqrt(q) : q) * e3;
      dep = dep > lv ? dep + lv * 0.18 : lv + dep * 0.18;
    }
    const n = 0.5 + 0.5 * N.fbm1(x / (st === "spire" ? 10 : 17) + so + 7, 3);
    dep *= 1 - crag + 2 * crag * n;
    dep += 3 * N.n1(x / 5 + so);
    return topAt(x) + (dep > 6 ? dep : 6);
  });
  // 격자 세로줄마다 윗면·밑면을 한 번만 재서 채운다
  {
    const { F } = P, LW = F.LW, LH = F.LH, d = F.d;
    const i0 = Math.max(0, Math.ceil((cx - hw) / Q)), i1 = Math.min(LW - 1, Math.floor((cx + hw) / Q));
    for (let i = i0; i <= i1; i++) {
      const x = i * Q, u = (x - cx) / hw;
      if (u <= -1 || u >= 1) continue;
      const tp = topAt(x), bt = botAt(x), c = (1 - (u < 0 ? -u : u)) * hw;
      const j0 = Math.max(0, Math.floor((tp - 12) / Q)), j1 = Math.min(LH - 1, Math.ceil((bt + 12) / Q));
      for (let j = j0; j <= j1; j++) {
        const y = j * Q, a = y - tp, b = bt - y;
        let v = a < b ? (a < c ? a : c) : b < c ? b : c;
        const k = j * LW + i;
        if (v > d[k]) d[k] = v > 12 ? 12 : v;
      }
    }
  }
  opt.keep !== false && P.islands.push({ cx, top, w, t, st, shape });
  // 속이 뚫린 아주 큰 섬: 안에 방 몇 개 + 통로 + 위에서 내려가는 세로굴 (8px 블록 직사각형)
  if (shape === "hollow") {
    // 뒷벽은 섬 안쪽만 (옆으로 뚫린 끝·위로 열린 곳은 하늘이 보인다)
    const box = (x0, y0, x1, y1) => (cutShape(P, x0, y0, x1, y1, (px, py) => Math.min(px - x0, x1 - px, py - y0, y1 - py) + 0.5), P.walls.push({ x0: Math.max(x0, cx - hw * 0.86), y0: Math.max(y0, top + 16), x1: Math.min(x1, cx + hw * 0.86), y1, m: "rock" }));
    const slab = (x0, y0, x1, y1) => addShape(P, x0, y0, x1, y1, (px, py) => Math.min(px - x0, x1 - px, py - y0, y1 - py) + 0.5);
    const sn = (v) => Math.round(v / BLK) * BLK;
    const yF = sn(top + Math.min(t * 0.42, 220)), th = sn(R.range(64, 80));
    // 가로 통로: 한쪽 옆면으로 뚫려 나간다
    const side = R() < 0.5 ? -1 : 1;
    const xa = sn(side < 0 ? cx - hw - 40 : cx - hw * 0.62), xb = sn(side < 0 ? cx + hw * 0.62 : cx + hw + 40);
    box(xa, yF - th, xb, yF);
    // 방: 통로 위로 높게 판 방 2~3개
    const nR = R.int(2, 3);
    for (let k = 0; k < nR; k++) {
      const rc = cx + hw * (-0.5 + k / Math.max(1, nR - 1)) * R.range(0.85, 1.05), rw = R.range(140, 240), rh = sn(Math.min(R.range(110, 170), yF - top - 40));
      box(sn(rc - rw / 2), yF - rh, sn(rc + rw / 2), yF);
      // 방 안 발판 (높은 방에서 다시 오르는 단)
      R() < 0.6 && slab(sn(rc - rw / 2), yF - 72, sn(rc - rw / 2 + R.range(48, 80)), yF - 56);
    }
    // 세로굴: 윗면에서 통로까지, 엇갈린 발판
    const sx = sn(cx - side * hw * R.range(0.2, 0.4));
    box(sx - 24, top - 16, sx + 24, yF - 8);
    for (let y = yF - 72, k = 0; y > top + 24; y -= 72, k++) {
      const l = k % 2 ? sx - 24 : sx;
      slab(l, y, l + 24, y + 16);
    }
  }
  // 붙은 작은 바위 (크고 작은 바위가 이어진 모양)
  if (opt.sub !== false && w > 70 && st !== "ledge") {
    const n = R.int(0, st === "spire" ? 2 : 1);
    for (let k = 0; k < n; k++) {
      const side = R() < 0.5 ? -1 : 1;
      const sw = w * R.range(0.2, 0.38);
      const sx = cx + side * (hw - sw * R.range(0.15, 0.55));
      const stp = top + R.range(14, Math.max(16, t * 0.45));
      island(P, sx, stp, sw, sw * R.range(0.5, 1.1), st === "cloud" ? "rock" : st, { sub: false, keep: false });
    }
  }
}
// 지상·동굴 구역의 세계 맨 아래는 늘 막혀 있게 (고치기 굴이 바닥을 뚫어 세계 밖으로 떨어지는 일이 없게)
function sealBottom(P) {
  if (P.kind === "sky") return;
  const { F } = P, LW = F.LW, d = F.d;
  for (let j = Math.floor((P.HP - 40) / Q); j < F.LH; j++) for (let i = 0, o = j * LW; i < LW; i++) d[o + i] < 4 && (d[o + i] = 4);
}
// 최종 장에서 떠 있는 아주 작은 바위 부스러기를 지운다 (파내기·깎기로 쪼개진 조각 등). 섬은 훨씬 크다
function specks(P, minPts = 20) {
  sealBottom(P);
  const { F } = P, LW = F.LW, LH = F.LH, d = F.d, n = d.length;
  const seen = scratch("SK", Uint8Array, n).fill(0), q = scratch("SQ", Int32Array, n);
  for (let s = 0; s < n; s++) {
    if (seen[s] || d[s] <= 0) continue;
    let h = 0, t = 0, border = false;
    q[t++] = s;
    seen[s] = 1;
    while (h < t) {
      const k = q[h++], j = (k / LW) | 0, i = k - j * LW;
      if (i === 0 || j === 0 || i === LW - 1 || j === LH - 1) border = true;
      if (i > 0 && !seen[k - 1] && d[k - 1] > 0) ((seen[k - 1] = 1), (q[t++] = k - 1));
      if (i < LW - 1 && !seen[k + 1] && d[k + 1] > 0) ((seen[k + 1] = 1), (q[t++] = k + 1));
      if (j > 0 && !seen[k - LW] && d[k - LW] > 0) ((seen[k - LW] = 1), (q[t++] = k - LW));
      if (j < LH - 1 && !seen[k + LW] && d[k + LW] > 0) ((seen[k + LW] = 1), (q[t++] = k + LW));
    }
    if (!border && t < minPts) for (let m = 0; m < t; m++) d[q[m]] = -2;
  }
}

// 사행(蛇行) 길: 관성 있는 무작위 걸음이 목표 쪽으로 점점 끌려간다 → 직선·45° 대각선이 아닌 굽이치는 굴
// wig: 굽이 세기, wl: 굽이 길이(px)
function meander(P, ax, ay, bx, by, wig = 0.7, wl = 90, step = 10) {
  const { N, R } = P;
  const L0 = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)) || 1;
  const so = R() * 700;
  let x = ax, y = ay, dx = (bx - ax) / L0, dy = (by - ay) / L0;
  // 처음 방향도 조금 비튼다
  const k0 = R.range(-0.6, 0.6);
  ((dx = dx - dy * k0), (dy = dy + ((bx - ax) / L0) * k0));
  let n0 = Math.sqrt(dx * dx + dy * dy);
  ((dx /= n0), (dy /= n0));
  let pts = [[x, y]];
  const maxS = Math.ceil((L0 * 2.2) / step) + 8;
  for (let k = 0; k < maxS; k++) {
    const tx = bx - x, ty = by - y, tl = Math.sqrt(tx * tx + ty * ty);
    if (tl < step * 1.6) break;
    const n = N.fbm1((k * step) / wl + so, 2);
    let nx = dx - dy * n * wig, ny = dy + dx * n * wig;
    // 처음엔 거의 제멋대로, 갈수록(그리고 목표가 가까울수록) 목표 쪽으로
    const prog = (k * step) / (L0 * 1.5);
    const pull = Math.min(0.7, 0.04 + 0.3 * prog + (tl < 120 ? 0.3 : 0));
    nx = nx * (1 - pull) + (tx / tl) * pull;
    ny = ny * (1 - pull) + (ty / tl) * pull;
    const nl = Math.sqrt(nx * nx + ny * ny) || 1;
    dx = nx / nl;
    dy = ny / nl;
    x += dx * step;
    y += dy * step;
    pts.push([x, y]);
  }
  pts.push([bx, by]);
  return resample(smoothPts(pts, 2));
}
function smoothPts(pts, it) {
  for (let r = 0; r < it; r++) {
    const q = [pts[0]];
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
      q.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
    }
    q.push(pts[pts.length - 1]);
    pts = q;
  }
  return pts;
}
function resample(pts, gap = 4) {
  const out = [pts[0]];
  let acc = 0;
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
    const seg = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
    acc += seg;
    while (acc >= gap) {
      acc -= gap;
      const t = 1 - acc / (seg || 1);
      out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}


// 비탈 기울기 제한: 너무 가파른 곳은 아래쪽(골짜기·산자락)을 채워 넓힌다 → 산은 높이를 지키고 자락이 길어진다
// pins: [[x0, x1, y]] 높이를 지킬 자리 (구역 끝 출구). 그 둘레의 산은 깎는다
// s: 칸마다 허용 기울기 (배열) — 완만한 자락과 가파른 턱이 섞여 곧은 삼각형이 되지 않는다
function limitSlope(h, s, pins = []) {
  const n = h.length;
  for (const [x0, x1, y] of pins) {
    // 고정 자리에서 바깥으로 기울기를 쌓아 가며 그보다 높은 곳은 깎는다
    const i0 = Math.round(x0 / Q), i1 = Math.round(x1 / Q);
    let lim = y;
    for (let i = i0 - 1; i >= 0; i--) ((lim -= s[i] * Q), (h[i] = Math.max(h[i], lim)));
    lim = y;
    for (let i = i1 + 1; i < n; i++) ((lim -= s[i] * Q), (h[i] = Math.max(h[i], lim)));
  }
  for (let i = 1; i < n; i++) h[i] > h[i - 1] + s[i] * Q && (h[i] = h[i - 1] + s[i] * Q);
  for (let i = n - 2; i >= 0; i--) h[i] > h[i + 1] + s[i] * Q && (h[i] = h[i + 1] + s[i] * Q);
}
function flattenH(h, xa, xb, y, feather) {
  for (let i = 0; i < h.length; i++) {
    const x = i * Q;
    if (x >= xa && x <= xb) h[i] = y;
    else if (x > xa - feather && x < xa) h[i] = lerp(h[i], y, smooth((x - (xa - feather)) / feather));
    else if (x > xb && x < xb + feather) h[i] = lerp(h[i], y, smooth(1 - (x - xb) / feather));
  }
}
function buildGround(P) {
  const { prof: S, LW, LH, WP, N, R, F, arenaFrom } = P;
  const bp = P.bp;
  const h = bp ? bpSurface(P, bp) : sectionSurface(P);
  const base = FLOOR * TS;
  // 구역 양 끝: 출구 자리(평평, 칸 경계) → 자연 지형으로 부드럽게
  flattenH(h, 0, 132, base, 300);
  flattenH(h, arenaFrom < WP ? arenaFrom - 40 : WP - 132, WP, base, arenaFrom < WP ? 260 : 300);
  const slope = Float64Array.from({ length: LW }, (_, i) => clamp(0.5 + 0.42 * N.fbm1((i * Q) / 520 + 33.3, 2), 0.22, 0.85));
  // 평평한 자리(함정·웅덩이·쉼터): 분지 바닥이나 완만한 언덕 위를 칸 경계 높이로 고른다
  const pads = [];
  if (bp)
    for (const q of bp.pads ?? []) {
      let sum = 0, n = 0;
      for (let x = q.xa; x <= q.xb; x += Q) ((sum += h[Math.round(x / Q)]), n++);
      const y = Math.round(sum / n / TS) * TS;
      flattenH(h, q.xa, q.xb, y, 56);
      pads.push({ xa: q.xa, xb: q.xb, y, basin: false });
    }
  const nPads = bp ? 0 : R.int(S.pads.n[0], S.pads.n[1]);
  for (let k = 0, tries = 0; k < nPads && tries < 80; tries++) {
    const wT = R.int(S.pads.w[0], S.pads.w[1]);
    const xa = Math.round(R.range(260, Math.min(WP, arenaFrom) - 300 - wT * TS) / TS) * TS;
    const xb = xa + wT * TS;
    if (pads.some((p) => xa < p.xb + 160 && xb > p.xa - 160)) continue;
    if (P.upX >= 0 && Math.abs((xa + xb) / 2 - P.upX) < 220) continue;
    let lo = 1e9, hi = -1e9, sum = 0, n = 0;
    for (let x = xa; x <= xb; x += Q) {
      const v = h[x / Q];
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
      sum += v;
      n++;
    }
    if (hi - lo > 40) continue;
    // 분지라면 아래로(물이 고이는 높이), 아니면 평균 높이
    const basin = h[xa / Q - 8] < hi - 4 && h[xb / Q + 8] < hi - 4;
    const yP = Math.round((basin ? hi : sum / n) / TS) * TS;
    flattenH(h, xa, xb, yP, 56);
    pads.push({ xa, xb, y: yP, basin });
    k++;
  }
  P.pads = pads;
  {
    const pins = [[0, 132, base], [arenaFrom < WP ? arenaFrom - 40 : WP - 132, WP, base], ...pads.map((p) => [p.xa, p.xb, p.y])];
    limitSlope(h, slope, pins);
    const skip = new Uint8Array(LW);
    for (const p of pads) for (let i = Math.floor(p.xa / Q); i <= Math.ceil(p.xb / Q) && i < LW; i++) skip[i] = 1;
    terraceVar(h, rng(P.seed ^ 0x7e77a), skip);
  }
  P.h = h;
  const hAt = (x) => {
    const u = x / Q;
    if (u <= 0) return h[0];
    if (u >= LW - 1) return h[LW - 1];
    const i = u | 0, f = u - i;
    return h[i] + (h[i + 1] - h[i]) * f;
  };
  const Fs = F.d;
  for (let j = 0; j < LH; j++) {
    const y = j * Q;
    for (let i = 0; i < LW; i++) {
      const f = y - h[i];
      Fs[j * LW + i] = f > 12 ? 12 : f < -12 ? -12 : f;
    }
  }
  // 땅속 (8px 블록 칸)
  const bottom = (P.Ft - 5) * TS, lim = Math.min(WP, arenaFrom);
  const C = cellsOf(P);
  const surfRow = (cx) => Math.floor(hAt(clamp(cx, 0, C.NX - 1) * BLK + 4) / BLK);
  // 골짜기 연못: 둑은 한 칸씩 (걸어서 나온다)
  for (const pd of P.ponds ?? []) {
    const cx = Math.round(pd.x / BLK), hw = Math.max(6, Math.round(pd.w / BLK / 2));
    const rows = [];
    for (let x = cx - hw - 2; x <= cx + hw + 2; x++) rows.push(surfRow(x));
    const sr = rows.slice().sort((a, b) => a - b)[rows.length >> 1];
    if (Math.max(...rows) - Math.min(...rows) > (P.bp ? 5 : 0)) continue;
    for (let x = cx - hw - 2; x <= cx + hw + 2; x++) {
      const r0 = surfRow(x);
      for (let y = r0; y < sr; y++) C.cell[y * C.NX + x] = -1;
      for (let y = sr; y < r0; y++) C.cell[y * C.NX + x] = 1;
    }
    const d = R.int(3, 5);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const e = Math.min(x - (cx - hw), cx + hw - x), dd = Math.min(d, 1 + e);
      for (let y = sr; y < sr + dd; y++) C.cell[y * C.NX + x] = -1;
      P.specReq.push({ x0: x, y0: sr, x1: x + 1, y1: sr + dd, k: "water" });
    }
  }
  const NXl = Math.floor(lim / BLK) - 4, bot = Math.floor((bottom - 24) / BLK) & ~1;
  const toC = (x) => Math.round(x / BLK);
  // 지표 역할 자리 (보물·전투): 그 자리 지면 위
  for (const q of bp?.spots ?? []) {
    let top = 1e9;
    for (let x = q.xa; x <= q.xb; x += 16) top = Math.min(top, hAt(x));
    (P.roomTags ??= []).push({ x0: q.xa, x1: q.xb, y0: top - 200, y1: hAt((q.xa + q.xb) / 2) + 24, role: q.role });
  }
  const AR = ARCHI[P.z.id];
  if (AR) AR(kit(P, C), { stage: "under", surfRow, NXl });
  else if (bp?.dungeon) {
    const dg = dungeonWorld(P, C, bp.dungeon);
    caveWorld(P, C, {
      y0: base / BLK + 18,
      y1: bot,
      gap: [70, 84],
      lim: NXl,
      topAt: (cx) => (cx > NXl ? 1e9 : surfRow(cx) + 16),
      surfRow,
      design: bp,
      extern: dg,
      noClimb: bp.noClimb ?? 0,
      fill: bp.caveFill ?? null,
      mouths: (bp.mouths ?? []).map((m) => ({ x: toC(m.x), y: surfRow(toC(m.x)), to: m.to })),
      sinks: (bp.sinks ?? []).map((m) => ({ x: toC(m.x), y: surfRow(toC(m.x)) })),
      deepX: -1,
      shafts: 0,
      noGrotto: 1,
    });
  } else caveWorld(P, C, {
    y0: base / BLK + 18,
    y1: bot,
    gap: [70, 84],
    lim: NXl,
    maxGrand: 2,
    topAt: (cx) => (cx > NXl ? 1e9 : surfRow(cx) + 16),
    surfRow,
    mouths: (P.mouthX ?? []).filter((x) => x > 320 && x < lim - 320).map((x) => ({ x: toC(x), y: surfRow(toC(x)) })),
    sinks: (P.sinks ?? []).filter((x) => x > 320 && x < lim - 320).map((x) => ({ x: toC(x), y: surfRow(toC(x)) })),
    deepX: P.downX >= 0 ? toC(clamp(P.downX, 300, lim - 300)) : -1,
    shafts: R.int(2, 3),
  });
  cleanCells(C, Math.max(0, Math.min(...Array.from(h)) / BLK - 2) | 0);
  writeCells(P, C);
  applySpecReq(P);
  if (P.deep) flatFloor(P, P.deep.x - 40, P.deep.x + 40, P.deep.y, 12, 30, 18);
  // 하늘: 산만 한 하늘섬(▲ 문) + 큰 섬 + 디딤돌 길 (땅 위 구조물은 두지 않는다)
  // 땅 위를 새로 지은 구역(지상 모드 하늘섬)은 옛 설계의 하늘 장식(디딤돌 줄 등)을 쓰지 않는다
  bp?.feats && !(AR && GROUND_NEW.has(P.z.id)) && bpFeats(P, hAt, bp.feats);
  if (AR) {
    // 지역 설계 코드: 땅 위 하늘도 (지표·구조물 위에 짓는다)
    const C2 = cellsOf(P);
    AR(kit(P, C2), { stage: "sky", surfRow: (cx) => Math.floor(hAt(clamp(cx, 0, C2.NX - 1) * BLK + 4) / BLK) });
    writeCells(P, C2);
    applySpecReq(P);
  } else skyWorld(P, hAt, S.islands.style, bp?.sky ? { design: bp.sky } : {});
  P.ugTop = Math.max(UG_TOP, Math.ceil(Math.max(...Array.from(h)) / TS) + 3);
}
// ── 지상 지형 덩어리 (8px 블록 사각형으로 짓는다, 재질은 그림에만 쓰인다) ──
function featKit(P, R) {
  const th = P.z.reg?.theme ?? "plains", id = P.z.reg?.bgId ?? "";
  const sn = (v) => Math.round(v / BLK) * BLK;
  const rs = (x0, y0, x1, y1) => (px, py) => Math.min(px - x0, x1 - px, py - y0, y1 - py) + 0.5;
  const add = (x0, y0, x1, y1, m) => {
    [x0, y0, x1, y1] = [sn(x0), sn(y0), sn(x1), sn(y1)];
    addShape(P, x0 - 4, y0 - 4, x1 + 4, y1 + 4, rs(x0, y0, x1, y1));
    m && P.mats.push({ x0, y0, x1, y1, m });
  };
  const cut = (x0, y0, x1, y1, wall) => {
    [x0, y0, x1, y1] = [sn(x0), sn(y0), sn(x1), sn(y1)];
    cutShape(P, x0 - 4, y0 - 4, x1 + 4, y1 + 4, rs(x0, y0, x1, y1));
    wall && P.walls.push({ x0, y0, x1, y1, m: wall, keep: 1 });
  };
  const back = (x0, y0, x1, y1, m) => P.walls.push({ x0: sn(x0), y0: sn(y0), x1: sn(x1), y1: sn(y1), m, keep: 1 });
  const W = {
    tree: th === "desert" || th === "fortress" ? 0 : th === "forest" ? 4 : 3,
    arch: th === "forest" ? 1 : th === "desert" ? 3 : 2,
    ruin: th === "fortress" ? 3 : th === "forest" ? 1 : 2,
    shroom: id === "rotmarsh" ? 4 : th === "forest" ? 2 : 0,
    log: th === "desert" || th === "snow" ? 0 : 2,
    pillars: th === "forest" ? 1 : 2,
    pond: th === "fortress" ? 0 : th === "snow" ? 3 : th === "desert" ? 1 : 2,
    watch: th === "forest" || th === "snow" || th === "desert" ? 1 : 2,
  };
  const FW = { tree: 520, arch: 520, ruin: 260, shroom: 460, log: 380, pillars: 360, pond: 360, watch: 260 };
  const pine = th === "snow";
  const builders = {
    // 거대 나무: 줄기 + 한쪽에 엇갈린 가지 사다리 + 넓은 잎 지붕(위를 걸어 다닌다), 반은 줄기 속이 비어 안에서도 오른다
    tree(x, yb, o = {}) {
      const tw = sn(o.tw ?? R.range(56, 88)), H = sn(o.H ?? R.range(300, 560)), cw = sn(o.cw ?? R.range(320, 480)), ct = sn(o.ct ?? R.range(72, 88));
      const yT = yb - H - ct + 40;
      add(x - tw / 2, yT + 24, x + tw / 2, yb + 16, "wood");
      add(x - tw / 2 - 16, yb - 16, x + tw / 2 + 16, yb + 16, "wood");
      add(x - tw / 2 - 32, yb - 8, x + tw / 2 + 32, yb + 16, "wood");
      // 잎 지붕
      if (pine) {
        add(x - cw / 2, yT + ct - 40, x + cw / 2, yT + ct, "leaf");
        add(x - cw * 0.36, yT + ct - 80, x + cw * 0.36, yT + ct - 40, "leaf");
        add(x - cw * 0.2, yT + ct - 120, x + cw * 0.2, yT + ct - 80, "leaf");
      } else {
        add(x - cw * 0.3, yT, x + cw * 0.3, yT + 24, "leaf");
        add(x - cw / 2, yT + 24, x + cw / 2, yT + ct - 24, "leaf");
        add(x - cw * 0.38, yT + ct - 24, x + cw * 0.38, yT + ct, "leaf");
      }
      // 가지 사다리 (한쪽, 80px마다, 길고 짧게 번갈아) — 맨 위 가지는 잎 지붕 끝 너머까지
      const side = o.side ?? (R() < 0.5 ? -1 : 1);
      const yTop = yT + ct + 16;
      let k = 0;
      // 안쪽 가지(줄기에 붙음)와 바깥 가지(떨어져 잎 뭉치)가 번갈아 — 한 가지가 바로 위 가지 밑에 갇히지 않게
      for (let y = yb - 72; y > yTop + 40; y -= 72, k++) {
        const e = x + side * (tw / 2), a = k % 2 ? e + side * 104 : e, b = k % 2 ? e + side * 184 : e + side * 80;
        spec(P, Math.min(a, b), y, Math.max(a, b), y + 8, "plank");
        k % 2 && add(Math.min(b, b - side * 40), y - 16, Math.max(b, b - side * 40), y, "leaf");
      }
      {
        const a = x + side * (tw / 2), b = x + side * (cw / 2 + 48);
        spec(P, Math.min(a, b), yTop, Math.max(a, b), yTop + 8, "plank");
      }
      // 밑동은 양쪽으로 뚫린 굴 (땅 위를 걸어서 지나간다)
      cut(x - tw / 2 - 40, yb - 48, x + tw / 2 + 40, yb, "wood");
      // 속 빈 줄기: 엇갈린 발판 → 잎 지붕 위로 나온다
      if ((o.hollow ?? R() < 0.55) && tw >= 64) {
        const hw = o.H ? Math.min(32, tw / 2 - 16) : 20, pw = o.H ? hw - 8 : 20;
        cut(x - hw, yT - 8, x + hw, yb, "wood");
        for (let y = yb - 56, j = 0; y > yT + 16; y -= 56, j++) {
          // (손 설계 나무: 왼 발판은 16px — 오른쪽에서 뛰어 오를 때 머리가 걸리지 않게. x는 16의 배수 + 8)
          const l = j % 2 ? x - hw : x + hw - pw, w = j % 2 && o.H ? 16 : pw;
          spec(P, l, y, l + w, y + 8, "plank");
        }
      }
      return { x0: x - cw / 2, x1: x + cw / 2, top: pine ? yT + ct - 120 : yT };
    },
    // 바위 아치: 두 기둥 + 위 다리, 바깥쪽 계단으로 오른다 (o.m: 재질 — 숲은 뿌리 아치)
    arch(x, yb, o = {}) {
      const pw = sn(o.pw ?? R.range(56, 96)), span = sn(o.span ?? R.range(160, 320)), ah = sn(o.ah ?? R.range(120, 220)), tt = sn(o.tt ?? R.range(40, 64)), m = o.m;
      const L = x - span / 2 - pw, Rr = x + span / 2 + pw, top = yb - ah - tt;
      add(L, top, x - span / 2, yb + 16, m);
      add(x + span / 2, top, Rr, yb + 16, m);
      add(L, top, Rr, yb - ah, m);
      // 둥근 맛: 안쪽 모서리 계단
      for (let k = 1; k <= 3; k++) {
        add(x - span / 2, yb - ah, x - span / 2 + 8 * (4 - k) * 2, yb - ah + 8 * k, m);
        add(x + span / 2 - 8 * (4 - k) * 2, yb - ah, x + span / 2, yb - ah + 8 * k, m);
      }
      // 바깥 계단 (한쪽 또는 양쪽)
      const n = Math.ceil((ah + tt) / 64);
      for (const sd of o.steps ?? (R() < 0.5 ? [-1] : [-1, 1]))
        for (let i = 1; i < n; i++) {
          const ex = sd < 0 ? L : Rr, w = 40 * i;
          add(Math.min(ex, ex + sd * w), top + 64 * i, Math.max(ex, ex + sd * w), yb + 16, m);
        }
      o.moss && add(L + 8, top - 8, Rr - 8, top, "leaf");
      return { x0: L, x1: Rr, top };
    },
    // 쓰러진 거목 다리: 골짜기를 가로지르는 속 빈 통나무 — 위(껍질 위)·속(굴)·아래(골짜기 바닥) 세 길
    //   o.x0·o.x1: 양 끝, yb: 속 바닥 높이
    bridge(x, yb, o) {
      const x0 = sn(o.x0), x1 = sn(o.x1), T = 104;
      add(x0, yb - T + 16, x1, yb + 16, "wood");
      cut(x0 - 8, yb - T + 40, x1 + 8, yb, "wood");
      add(x0 + 40, yb - T + 8, x0 + 40 + sn((x1 - x0) * 0.3), yb - T + 16, "leaf");
      add(x1 - 40 - sn((x1 - x0) * 0.25), yb - T + 8, x1 - 40, yb - T + 16, "leaf");
      // 양 끝 디딤 (땅에서 한 번 뛰어 속으로) — 통나무 밑은 비탈이 지나간다
      for (const [e, sd] of o.ground != null ? [[x0, -1], [x1, 1]] : []) {
        const g = o.ground, mid = sn((g + yb + 40) / 2);
        add(Math.min(e, e + sd * 88), yb + 40, Math.max(e, e + sd * 88), g + 16, "wood");
        add(Math.min(e + sd * 88, e + sd * 176), mid, Math.max(e + sd * 88, e + sd * 176), g + 16, "wood");
      }
      // 껍질에 난 구멍: 속에서 위로 올라오는 곳 / 아래로 떨어지는 곳
      for (const u of o.holes ?? []) cut(x0 + (x1 - x0) * u - 24, yb - T + 8, x0 + (x1 - x0) * u + 24, yb - T + 48);
      for (const u of o.drops ?? []) cut(x0 + (x1 - x0) * u - 24, yb - 8, x0 + (x1 - x0) * u + 24, yb + 24);
      // 바닥 구멍 (절대 x): 골짜기 비탈이 바로 밑이라 아래에서 뛰어 올라온다
      for (const hx of o.dropX ?? []) cut(hx - 32, yb - 8, hx + 32, yb + 24);
      return { x0, x1, top: yb - T + 8 };
    },
    // 거대 그루터기: 속이 빈 방 — 옆 구멍으로 들어가 안쪽 버섯 선반을 밟고 윗면 테두리로 나온다
    stump(x, yb, o = {}) {
      const w = sn(o.w ?? 320), H = sn(o.H ?? 240), L = x - w / 2, Rr = x + w / 2, wl = 32, sd = o.side ?? -1;
      add(L, yb - H, Rr, yb + 16, "wood");
      add(L - 24, yb - 40, Rr + 24, yb + 16, "wood");
      cut(L + wl, yb - H - 8, Rr - wl, yb, "wood");
      // 옆 구멍 (o.side 쪽) + 반대쪽 작은 창
      sd < 0 ? cut(L - 32, yb - 56, L + wl, yb) : cut(Rr - wl, yb - 56, Rr + 32, yb);
      // 안쪽 선반 (엇갈려 72px마다)
      const sw = Math.max(72, sn((w - 2 * wl - 64) / 2));
      for (let y = yb - 72, j = 0; y > yb - H + 24; y -= 72, j++) {
        const a = j % 2 ? L + wl : Rr - wl - sw;
        add(a, y, a + sw, y + 8, "cap");
      }
      // 윗면: 들쭉날쭉 테두리
      for (let xx = L; xx < Rr; xx += 48) (xx - L) % 96 === 0 && cut(xx, yb - H - 8, xx + 24, yb - H + 16);
      return { x0: L, x1: Rr, top: yb - H };
    },
    // 폐허 탑: 벽돌 벽, 층마다 바닥(구멍이 번갈아), 아래 문, 창, 부서진 윗면
    ruin(x, yb) {
      const w = sn(R.range(128, 184)), H = sn(R.range(240, 420)), L = x - w / 2, Rr = x + w / 2;
      add(L, yb - H, Rr, yb + 16, "brick");
      cut(L + 16, yb - H - 8, Rr - 16, yb, "brick");
      cut(L - 8, yb - 48, L + 16, yb);
      cut(Rr - 16, yb - 48, Rr + 8, yb);
      let j = 0;
      for (let y = yb - 88; y > yb - H + 40; y -= 88, j++) {
        if (j % 2) spec(P, L + 16, y, Rr - 16 - 56, y + 8, "plank");
        else spec(P, L + 16 + 56, y, Rr - 16, y + 8, "plank");
        // 창
        R() < 0.6 && cut(j % 2 ? L - 8 : Rr - 16, y - 56, j % 2 ? L + 16 : Rr + 8, y - 24);
      }
      // 맨 위 바닥(지붕) + 성가퀴, 한쪽 모서리는 무너짐
      const yR = yb - H + 16;
      add(L + 16, yR, Rr - 16, yR + 16, "brick");
      cut(x - 24, yR - 8, x + 24, yR + 24);
      for (let xx = L; xx < Rr - 8; xx += 32) cut(xx + 16, yb - H - 8, xx + 32, yb - H + 16);
      const bs = R() < 0.5 ? L : Rr - 48;
      cut(bs, yb - H - 8, bs + 48, yb - H + 40);
      return { x0: L, x1: Rr, top: yb - H };
    },
    // 거대 버섯: 줄기 + 둥근 지붕(계단형), 작은 버섯 발판들로 오른다
    shroom(x, yb, o = {}) {
      const sw = sn(R.range(32, 48)), H = sn(o.H ?? R.range(180, 300)), cw = sn(o.cw ?? R.range(200, 320)), yc = yb - H;
      back(x - sw / 2, yc + 24, x + sw / 2, yb, "stem");
      add(x - cw / 2, yc, x + cw / 2, yc + 24, "cap");
      add(x - cw / 2 + 24, yc - 16, x + cw / 2 - 24, yc, "cap");
      add(x - cw / 2 + 56, yc - 32, x + cw / 2 - 56, yc - 16, "cap");
      const side = o.side ?? (R() < 0.5 ? -1 : 1);
      const n = Math.max(1, Math.floor((H - 40) / 80));
      for (let i = 1; i <= n; i++) {
        const sx = x + side * (cw / 2 + 40 + (n - i) * 56), sy = yb - i * 80 + 40;
        if (sy <= yc + 24) break;
        back(sx - 8, sy + 8, sx + 8, yb, "stem");
        // 작은 버섯은 튕김 버섯 (밟으면 높이 튀어 오른다)
        add(sx - 36, sy, sx + 36, sy + 8, "cap");
        spec(P, sx - 28, sy - 8, sx + 28, sy, "bounce");
      }
      return { x0: x - cw / 2, x1: x + cw / 2, top: yc - 32 };
    },
    // 속 빈 통나무: 위로 넘거나 안으로 지나간다
    log(x, yb, o = {}) {
      const lw = sn(o.w ?? R.range(200, 360));
      add(x - lw / 2, yb - 64, x + lw / 2, yb + 8, "wood");
      cut(x - lw / 2 - 8, yb - 40, x + lw / 2 + 8, yb, "wood");
      cut(x - lw / 2 - 8, yb - 72, x - lw / 2 + 8, yb - 56);
      cut(x + lw / 2 - 8, yb - 72, x + lw / 2 + 8, yb - 56);
      // 이끼
      add(x - lw / 2 + 24, yb - 72, x - lw / 2 + 24 + sn(lw * 0.4), yb - 64, "leaf");
      return { x0: x - lw / 2, x1: x + lw / 2, top: yb - 72 };
    },
    // 연못: 헤엄쳐 건너고 빠져나온다 (눈 지역은 얼음이 덮였다). 한쪽에 나무판 선착장
    pond(x, yb) {
      const pw = sn(R.range(160, 320)), d = sn(R.range(40, 72)), L = x - pw / 2, Rr = x + pw / 2;
      cut(L, yb - 40, Rr, yb + d);
      if (th === "snow") (spec(P, L, yb, Rr, yb + 8, "ice"), spec(P, L, yb + 8, Rr, yb + d, "water"));
      else {
        spec(P, L, yb + 8, Rr, yb + d, "water");
        const sd = R() < 0.5 ? -1 : 1, e = sd < 0 ? L : Rr;
        spec(P, Math.min(e, e - sd * 72), yb, Math.max(e, e - sd * 72), yb + 8, "plank");
      }
      return { x0: L, x1: Rr, top: yb };
    },
    // 나무 망루: 기둥 + 엇갈린 나무판 층 + 지붕
    watch(x, yb) {
      const w = sn(R.range(160, 208)), n = R.int(3, 4), L = x - w / 2, Rr = x + w / 2, top = yb - n * 80;
      back(L, top - 8, L + 8, yb, "wood");
      back(Rr - 8, top - 8, Rr, yb, "wood");
      for (let k = 1; k < n; k++) {
        const y = yb - k * 80;
        k % 2 ? spec(P, L + 8, y, Rr - 64, y + 8, "plank") : spec(P, L + 64, y, Rr - 8, y + 8, "plank");
      }
      spec(P, L - 24, top, Rr + 24, top + 8, "plank");
      // 지붕 (계단식, 올라설 수 있다)
      add(L - 24, top - 72, Rr + 24, top - 64, "wood");
      add(L, top - 80, Rr, top - 72, "wood");
      add(L + 24, top - 88, Rr - 24, top - 80, "wood");
      return { x0: L - 24, x1: Rr + 24, top: top - 88 };
    },
    // 돌기둥 계단: 높이가 다른 기둥 여러 개가 붙어 계단이 된다
    pillars(x, yb) {
      const n = R.int(3, 5);
      let xx = x - 170, h = sn(R.range(56, 80));
      const peak = R.int(1, n - 1);
      let top = yb;
      for (let i = 0; i < n; i++) {
        const w = sn(R.range(56, 88));
        add(xx, yb - h, xx + w, yb + 16);
        top = Math.min(top, yb - h);
        xx += w;
        h += (i < peak ? 1 : -1) * sn(R.range(48, 80));
        h = Math.max(48, h);
      }
      return { x0: x - 170, x1: xx, top };
    },
  };
  return { builders, add, cut, back, sn, W, FW };
}
// 자리 고르기: 가운데 높이로 위는 깎고 아래는 채운다 (지표 높이도 고친 대로)
function levelBed(P, hAt, K, a, b, yb) {
  const { sn, cut, add } = K;
  for (let xx = sn(a) - 16; xx < sn(b) + 16; xx += 8) {
    const g = hAt(xx + 4);
    if (g < yb - 2) cut(xx, g - 16, xx + 8, yb);
    else if (g > yb + 2) add(xx, yb, xx + 8, g + 16);
  }
  for (let i = Math.max(0, Math.floor((sn(a) - 16) / Q)); i <= Math.min(P.h.length - 1, Math.ceil((sn(b) + 16) / Q)); i++) P.h[i] = yb;
}
// 설계도 지표 구조물: 자리·크기를 손으로 정한다 (bp.feats)
function bpFeats(P, hAt, list) {
  const R = rng((P.seed ^ 0x5fea7) >>> 0), K = featKit(P, R);
  for (const q of list) {
    const fw = q.bed ?? K.FW[q.kind] ?? 300, a = q.x - fw / 2, b = q.x + fw / 2;
    let yb = q.y;
    if (yb == null) {
      let lo = 1e9, hi = -1e9;
      for (let xx = a; xx <= b; xx += 8) ((lo = Math.min(lo, hAt(xx))), (hi = Math.max(hi, hAt(xx))));
      yb = (lo + hi) / 2;
    }
    yb = K.sn(yb);
    q.y == null && !q.noBed && levelBed(P, hAt, K, a, b, yb);
    const box = K.builders[q.kind](K.sn(q.x), yb, q);
    box.kind = q.kind;
    P.feats.push(box);
  }
}


// 떠 있는 작은 바위 조각(벽·바닥과 이어지지 않은 것)과 1블록 돌기·홈을 없앤다 (keepRows 위 줄은 건드리지 않는다)
function cleanCells(C, keepRows) {
  const { cell, NX, NY } = C;
  const seen = scratch("CC", Uint8Array, NX * NY).fill(0), q = scratch("CQ", Int32Array, NX * NY);
  for (let s = keepRows * NX; s < NX * NY; s++) {
    if (seen[s] || cell[s] !== 1) continue;
    let h = 0, t = 0, border = false;
    q[t++] = s;
    seen[s] = 1;
    while (h < t) {
      const k = q[h++], y = (k / NX) | 0, x = k - y * NX;
      (x === 0 || y <= keepRows || x === NX - 1 || y === NY - 1) && (border = true);
      if (x > 0 && !seen[k - 1] && cell[k - 1] === 1) ((seen[k - 1] = 1), (q[t++] = k - 1));
      if (x < NX - 1 && !seen[k + 1] && cell[k + 1] === 1) ((seen[k + 1] = 1), (q[t++] = k + 1));
      if (y > 0 && !seen[k - NX] && cell[k - NX] === 1) ((seen[k - NX] = 1), (q[t++] = k - NX));
      if (y < NY - 1 && !seen[k + NX] && cell[k + NX] === 1) ((seen[k + NX] = 1), (q[t++] = k + NX));
    }
    // 작은 덩어리만 지운다 (방 발판·세로굴 발판은 벽에 붙어 있어 남는다)
    if (!border && t < 24) for (let m = 0; m < t; m++) cell[q[m]] = -1;
  }
  for (let it = 0; it < 2; it++)
    for (let y = keepRows + 1; y < NY - 1; y++)
      for (let x = 1; x < NX - 1; x++) {
        const k = y * NX + x, v = cell[k];
        const nn = (cell[k - 1] !== v) + (cell[k + 1] !== v) + (cell[k - NX] !== v) + (cell[k + NX] !== v);
        nn >= 3 && (cell[k] = -v);
      }
}

// ── 동굴 ─────────────────────────────────────────────
// 동굴 구역 짜임 (설계도 cave.style): 같은 생성기로 지역마다 다른 동굴
//   drip 드립스톤: 큰 공동이 많고 천장이 높다 · 매달린 종유 바위가 빽빽 · 웅덩이·호수 바닥 · 들쭉날쭉한 굴
//   mine 아이언베인: 옛 갱도 — 반듯한 바닥·천장의 방, 곧은 굴, 세로 갱도 넷, 나무 판자 벽 (after)
//   root 루트홀로우: 둥근 굴방 · 봉긋한 바닥 · 굵은 뿌리 기둥 · 구불구불한 굴
const CAVE_STYLE = {
  drip: {
    maxGrand: 6, shafts: 2, gap: [100, 130], band: 0.35, ceil: ["dome", "double", "dome", "slant"], hang: 2.2, jag: 4, tunH: [11, 14],
    k: { large: ["lake", "pillared", "lake", "tiered", "hall"], medium: ["lake", "hall", "tiered", "hall"] },
    fl: { hall: ["flat", "basin", "steps"], grand: ["basin", "steps", "basin", "mound"] },
  },
  mine: {
    maxGrand: 1, shafts: 4, gap: [84, 100], band: 0.8, ceil: ["flat"], ceilAmp: 0.15, hang: 0, jag: 0, tunH: [10, 11],
    k: { large: ["pillared", "hall", "tiered", "hall"], medium: ["hall", "tiered", "hall"], tall: ["tiered"] },
    fl: { hall: ["flat", "flat", "steps"], pillared: ["flat"], grand: ["flat", "steps"], tiered: ["steps"] },
    wood: 0.62,
  },
  root: {
    maxGrand: 3, shafts: 2, gap: [90, 120], band: 0.3, ceil: ["dome", "dome", "double"], hang: 0.6, jag: 2, tunH: [10, 12], pillars: 1,
    k: { large: ["pillared", "pillared", "hall", "lake"], medium: ["hall", "hall", "lake"] },
    fl: { hall: ["mound", "flat", "basin"], pillared: ["mound", "flat"], grand: ["mound", "basin"] },
  },
};
function buildCave(P) {
  const { WP, R, arenaFrom, F } = P;
  const base = FLOOR * TS, bottom = (P.Ft - 5) * TS;
  F.d.fill(12);
  const C = cellsOf(P);
  const bot = Math.floor((bottom - 24) / BLK) & ~1, lim = Math.min(WP, arenaFrom);
  const NXl = Math.floor(lim / BLK) - 6;
  const ST = CAVE_STYLE[P.bp?.cave?.style] ?? null;
  // 손 설계 동굴 구역: 방·입구·▲▼ 방을 설계도대로, 위아래는 비탈 굴과 떨어지는 구멍만 (세로 갱도·오르는 방 없음)
  const DS = P.bp?.caves ? P.bp : null;
  const AR = ARCHI[P.z.id] ?? dungeonArchi(P.z);
  if (AR) AR(kit(P, C));
  else if (DS) {
    const dg = DS.dungeon ? dungeonWorld(P, C, DS.dungeon) : null;
    caveWorld(P, C, { y0: 14, y1: bot, anchor: base / BLK, gap: [96, 124], lim: NXl, topAt: () => 14, design: DS, extern: dg, style: ST, noClimb: 1, shafts: 0, deepX: -1, peakX: -1, arena: -1 });
  }
  else caveWorld(P, C, {
    y0: 14,
    y1: bot,
    anchor: base / BLK,
    gap: ST?.gap ?? [96, 124],
    band: ST?.band ?? 0.4,
    shafts: ST?.shafts ?? R.int(2, 3),
    lim: NXl,
    maxGrand: ST?.maxGrand ?? 4,
    style: ST,
    entries: true,
    topAt: () => 14,
    arena: arenaFrom < WP ? Math.floor(arenaFrom / BLK) : -1,
    peakX: P.isZone && P.upX >= 0 ? Math.round(clamp(P.upX, 300, lim - 300) / BLK) : -1,
    peakRow: R.int(260, 330),
    deepX: P.isZone && P.downX >= 0 ? Math.round(clamp(P.downX, 300, lim - 300) / BLK) : -1,
  });
  cleanCells(C, 0);
  writeCells(P, C);
  applySpecReq(P);
  // 옛 갱도: 방 일부에 나무 판자 뒷벽 (지형이 빈 곳에만 그려진다)
  if (ST?.wood) {
    const WR = rng((P.seed ^ 0x3a7e) >>> 0);
    for (const r of P.rooms ?? []) {
      if (r.top == null || r.kind === "grand" || r.kind === "lake" || r.kind === "door" || r.kind === "ruins" || WR() > ST.wood) continue;
      P.walls.push({ x0: (r.x0 - 1) * BLK, y0: (r.top - 2) * BLK, x1: (r.x1 + 1) * BLK, y1: r.fy * BLK, m: "wood" });
    }
  }
  // 입구·출구 통로 바닥 (칸 경계에 평평하게)
  flatFloor(P, 34, 140, base, 16, 28, 30);
  flatFloor(P, WP - 140, WP - 34, base, 16, 28, 30);
  if (arenaFrom < WP) flatFloor(P, arenaFrom, WP - 34, base, 16, 48, 40);
  if (P.peak) flatFloor(P, P.peak.x - 40, P.peak.x + 40, P.peak.y, 12, 30, 18);
  if (P.deep) flatFloor(P, P.deep.x - 40, P.deep.x + 40, P.deep.y, 12, 30, 18);
  P.ugTop = 0;
}

// ── 하늘 ─────────────────────────────────────────────
function buildSky(P) {
  const { prof: S, WP, R, N, arenaFrom, F } = P;
  F.d.fill(-12);
  // 섬 길(맨 아래 기초 땅) 높이: 설계도 skyBase가 있으면 그 높이 (출구도 그 높이)
  const base = (P.base = P.bp?.skyBase ?? FLOOR * TS);
  const fl = S.floor;
  // 지역 설계 코드가 지도 전체(맨 아래 섬 길까지)를 직접 짓는 하늘 구역: 기초 섬·맨 아래 바닥 없이 빈 하늘에서 시작
  {
    const AR = ARCHI[P.z.id];
    if (AR?.own) {
      P.skyZone = 1;
      P.skyWalk = 1;
      P.skyFloorY = P.HP;
      const C = cellsOf(P);
      C.cell.fill(-1);
      AR(kit(P, C), { base });
      writeCells(P, C);
      applySpecReq(P);
      P.ugTop = P.Ft + 20;
      return;
    }
  }
  // 바닥 섬: 큰 섬 사이 틈 (뛰어넘는다)
  const segs = [];
  let x = 0;
  while (x < WP) {
    let w = R.int(fl.w[0], fl.w[1]) * TS;
    if (x === 0) w = Math.max(w, 22 * TS);
    if (x + w >= WP - 18 * TS || x + w > arenaFrom - 6 * TS) w = arenaFrom < WP && x < arenaFrom - 6 * TS ? Math.max(w, arenaFrom - x) : WP - x;
    if (x >= arenaFrom - 6 * TS) w = WP - x;
    segs.push([x, Math.min(WP, x + w)]);
    x += w;
    if (x >= WP) break;
    x += R.int(fl.gap[0], fl.gap[1]) * TS;
  }
  if (0) {
    const ma = Math.max(150, P.upX - R.range(560, 760)), mb = Math.min(arenaFrom - 200, P.upX + R.range(560, 760));
    for (let k = segs.length - 1; k >= 0; k--) if (segs[k][1] > ma && segs[k][0] < mb) segs.splice(k, 1);
    segs.push([ma, mb]);
    segs.sort((p, q) => p[0] - q[0]);
    P.skyMt = { a: ma, b: mb, H: R.range(560, 760), as: R.range(0.75, 1.25), so: R() * 99 };
  }
  P.floorSegs = segs;
  P.skyZone = 1;
  const segOff = segs.map(() => 0);
  for (let k = 1; k < segs.length - 1; k++) {
    const toEnd = Math.min(k, segs.length - 1 - k) * 56;
    segOff[k] = Math.round(clamp(segOff[k - 1] + R.range(-56, 56), Math.max(-220, -toEnd), Math.min(140, toEnd)) / TS) * TS;
  }
  if (arenaFrom < WP) segOff[segs.length - 1] = 0;
  const so = R() * 999;
  const style = S.islands.style;
  // 맨 아래 줄 = 섬 길: 출입 섬 사이를 큰 섬들로 잇고, 섬 사이 틈은 구름다리로 덮는다 (떨어지지 않고 왼쪽 출구 → 오른쪽 출구)
  //   그 위 가운데·위 섬 줄과 ▲ 섬은 지상 구역 하늘처럼 이 길을 "땅"으로 삼아 짓는다 (설계도가 있으면 설계도대로)
  for (let k = 1; k < segs.length; k++) segOff[k] = P.bp?.flatWalk ? 0 : clamp(segOff[k], segOff[k - 1] - 48, segOff[k - 1] + 48);
  const segTop = [];
  segs.forEach(([a, b], k) => {
    const w = b - a, cx = (a + b) / 2, hw = w / 2, off = segOff[k];
    const t = R.int(fl.t[0], fl.t[1]) * TS;
    const lipA = R.range(0.92, 0.97), lipB = R.range(0.92, 0.97), rd = R.range(6, 12);
    const tf = (px) => {
      const u = (px - cx) / hw, au = u < 0 ? -u : u, lip = u < 0 ? lipA : lipB;
      const r = au > lip ? (au - lip) / (1 - lip) : 0;
      return (a === 0 && px < 150) || (b >= WP && px > WP - 150) ? base : base + off - fl.amp * (0.5 + 0.5 * N.fbm1(px / 260 + so, 2)) + r * r * rd;
    };
    segTop.push(tf);
    island(P, cx, base + off, w, t, style === "spire" ? "rock" : style, { topFn: tf, lobes: clamp(Math.round(w / 110), 2, 7), sub: false });
  });
  // 틈: 낮은 쪽 높이에 구름다리 (양쪽 섬에 8px씩 걸친다)
  const gapY = [];
  for (let k = 0; k + 1 < segs.length; k++) {
    const a = segs[k][1], b = segs[k + 1][0];
    const y = Math.round(Math.max(segTop[k](a - 2), segTop[k + 1](b + 2)) / BLK) * BLK + BLK;
    gapY.push([a, b, y]);
    spec(P, a - 8, y, b + 8, y + 16, "cloud");
  }
  P.skyWalk = 1;
  // 출구 자리·보스 방 바닥은 정확히 70줄
  flatFloor(P, 34, 140, base, 40, 20, 40);
  flatFloor(P, WP - 140, WP - 34, base, 40, 20, 40);
  if (arenaFrom < WP) flatFloor(P, arenaFrom, WP - 34, base, 40, 20, 60);
  // 맨 아래: 끊김 없는 일자 바닥 (아래로 떨어지지 않는다)
  const yB = Math.round((P.HP - 200) / TS) * TS;
  P.skyFloorY = yB;
  addShape(P, -8, yB - 8, WP + 8, P.HP + 8, (px, py) => py - yB + 0.5);
  const groundAt = (x) => {
    for (let k = 0; k < segs.length; k++) if (x >= segs[k][0] && x < segs[k][1]) return segTop[k](x);
    for (const [a, b, y] of gapY) if (x >= a && x < b) return y;
    return yB;
  };
  // 지역 설계 코드가 있으면 하늘 전체를 그것으로 (기초 땅 위에 짓는다)
  const AR = ARCHI[P.z.id];
  if (AR) {
    const C = cellsOf(P);
    AR(kit(P, C), { base });
    writeCells(P, C);
    applySpecReq(P);
  } else skyWorld(P, groundAt, S.islands.style, P.bp?.sky ? { design: P.bp.sky, walk: 1 } : { walk: 1 });
  P.ugTop = P.Ft + 20;
}

// ════════════════════════════════════════════════════════════════════
// 지형 v2 — 구간으로 짠 지표 · 층으로 쌓인 동굴과 고대 유적 · 산만 한 하늘섬과 디딤돌 길
// 방·섬마다 역할을 정한다 (쉼터·전투·보물·전망·성소) → roomTags로 적·상자를 놓는다
// ════════════════════════════════════════════════════════════════════

// 계단밭: 단 높이를 24~56px로 제각각 (8px 단위). skip[i]인 곳은 그대로
function terraceVar(h, R, skip) {
  const base = FLOOR * TS;
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i < h.length; i++) ((lo = Math.min(lo, h[i])), (hi = Math.max(hi, h[i])));
  const lv = [base];
  for (let y = base; y > lo - 64; ) lv.unshift((y -= R.pick([24, 32, 40, 40, 48, 56])));
  for (let y = base; y < hi + 64; ) lv.push((y += R.pick([24, 32, 40, 48])));
  for (let i = 0; i < h.length; i++) {
    if (skip && skip[i]) continue;
    const v = h[i];
    let k = 0;
    while (k < lv.length - 2 && lv[k + 1] <= v) k++;
    const a = lv[k], b = lv[k + 1], f = clamp((v - a) / (b - a), 0, 1);
    h[i] = a + (b - a) * smooth(smooth(f));
  }
}

// 지표: 입구 들판 → (언덕·골짜기(연못)·고원·풀밭(싱크홀)·사구) → 큰 산(가운데~오른쪽, ▲ 문 가까이) → … → 출구 들판
// 같은 종류 구간은 이어서 오지 않는다. 굴 입구·연못·싱크홀 자리를 함께 정한다
function sectionSurface(P) {
  const { prof: S, LW, WP, N, arenaFrom } = P;
  const R = rng(P.seed ^ 0x5ec7a1);
  const base = FLOOR * TS, lim = Math.min(WP, arenaFrom);
  const el = new Float64Array(LW);
  const bump = (u) => (u <= -1 || u >= 1 ? 0 : (1 - u * u) * (1 - u * u));
  const plat = (u, p) => {
    const a = u < 0 ? -u : u;
    if (a >= 1) return 0;
    if (a <= p) return 1;
    const s = (a - p) / (1 - p);
    return 1 - s * s * (3 - 2 * s);
  };
  const addEl = (x0, x1, f) => {
    for (let i = Math.max(0, Math.floor(x0 / Q)); i <= Math.min(LW - 1, Math.ceil(x1 / Q)); i++) el[i] += f(i * Q);
  };
  const E0 = R.range(560, 860), E1 = arenaFrom < WP ? arenaFrom - 80 : WP - R.range(560, 860);
  P.sections = [];
  P.ponds = [];
  P.sinks = [];
  P.mouthX = [];
  // 큰 산 하나: 가운데~오른쪽 (입구 쪽 1000px+ 떨어져서)
  const MS = S.massif;
  const mH = clamp(MS ? R.range(MS.h[0], MS.h[1]) * 0.5 : R.range(420, 620), 380, 860);
  const mW = R.range(2000, 2800), as = R.range(0.42, 0.58), wl = mW * as, wr = mW - wl;
  let cm = P.upX >= 0 ? P.upX + R.range(-300, 300) : lim * R.range(0.5, 0.66);
  cm = clamp(cm, Math.max(lim * 0.42, E0 + 1000 + wl), Math.min(lim * 0.74, E1 - 600 - wr));
  {
    const pTop = R.range(0.1, 0.16), shSide = R() < 0.5 ? -1 : 1, shAt = R.range(0.38, 0.55), shAmt = R.range(0.1, 0.18), so = R() * 99;
    addEl(cm - wl, cm + wr, (x) => {
      const t = (x - cm) / (x < cm ? wl : wr), a = t < 0 ? -t : t;
      if (a >= 1) return 0;
      const s = a <= pTop ? 0 : (a - pTop) / (1 - pTop);
      let e = Math.pow(1 - s, 1.5);
      if ((t < 0 ? -1 : 1) === shSide) e += shAmt * bump((s - shAt) / 0.18);
      return mH * Math.min(1, e) * (0.95 + 0.05 * N.fbm1(x / 280 + so, 2));
    });
    P.mtn = { a: cm - wl, b: cm + wr, cx: cm, h: mH, pa: cm - wl * pTop, pb: cm + wr * pTop };
    P.sections.push({ kind: "mountain", a: cm - wl, b: cm + wr });
  }
  const kinds = S.dunes ? ["dunes", "hills", "valley", "dunes", "mesa"] : ["hills", "valley", "mesa", "meadow", "hills", "valley"];
  const need = S.dunes ? ["valley", "mesa", "dunes"] : ["valley", "mesa", "meadow"];
  let last = "";
  const span = (a, b) => {
    for (let x = a; b - x >= 520; ) {
      let w = Math.min(b - x, R.range(760, 1400));
      if (b - x - w < 520) w = b - x;
      let k = need.length && R() < 0.75 ? need[R.int(0, need.length - 1)] : R.pick(kinds);
      for (let t = 0; t < 8 && k === last; t++) k = R.pick(kinds);
      need.includes(k) && need.splice(need.indexOf(k), 1);
      last = k;
      const x0 = x, c = x + w / 2, hw = w / 2;
      if (k === "hills") {
        const n = w > 1100 ? R.int(2, 3) : R.int(1, 2);
        for (let j = 0; j < n; j++) {
          const cc = x0 + (w * (j + 0.5)) / n + R.range(-0.1, 0.1) * (w / n), hh = R.range(110, 300), ww = R.range(0.38, 0.55) * (w / n) + 120;
          addEl(cc - ww, cc + ww, (xx) => hh * bump((xx - cc) / ww));
        }
        P.mouthX.push(c + R.range(-0.25, 0.25) * w);
      } else if (k === "valley") {
        const d = R.range(150, 260), ww = hw * R.range(0.72, 0.9), p = R.range(0.3, 0.42);
        addEl(c - ww, c + ww, (xx) => -d * plat((xx - c) / ww, p));
        P.ponds.push({ x: c, w: Math.min(ww * p * 1.5, R.range(150, 260)) });
      } else if (k === "mesa") {
        const hh = R.range(180, 320), ww = hw * R.range(0.66, 0.84), p = R.range(0.5, 0.64);
        addEl(c - ww, c + ww, (xx) => hh * plat((xx - c) / ww, p));
        P.mouthX.push(c + (R() < 0.5 ? -1 : 1) * ww * R.range(0.75, 0.95));
      } else if (k === "meadow") {
        const s2 = R() * 99;
        addEl(x0, x0 + w, (xx) => 26 * (0.5 + 0.5 * N.fbm1(xx / 210 + s2, 2)) * bump((xx - c) / hw));
        P.sinks.push(c + R.range(-0.2, 0.2) * w);
      } else if (k === "dunes") {
        const D = S.dunes, s2 = R() * 99;
        addEl(x0, x0 + w, (xx) => {
          const ph = (xx - x0) / (D.wl * 2.2) + 0.3 * N.fbm1(xx / 900 + s2, 2);
          const t = ph - Math.floor(ph), aa = D.asym, p2 = t < aa ? smooth(t / aa) : 1 - smooth((t - aa) / (1 - aa));
          return D.amp * 2.2 * p2 * bump((xx - c) / hw);
        });
      }
      P.sections.push({ kind: k, a: x0, b: x0 + w });
      x += w;
    }
  };
  span(E0, cm - wl);
  span(cm + wr, E1);
  const s3 = R() * 99, h = new Float64Array(LW);
  for (let i = 0; i < LW; i++) h[i] = base - el[i] - 6 * N.fbm1((i * Q) / 70 + s3, 2);
  return h;
}

// ── 땅속 세계 (8px 블록 칸) ──────────────────────────
// 층마다 동굴 방이 이어지고(가끔 끊겨 갈래가 된다), 층 사이는 비탈 굴·오르는 방으로 여러 곳을 잇는다. 맨 아래층엔 고대 유적
// 방 모양은 처음부터 걷기 좋게: 바닥 단 차이 5칸(40px) 이하, 천장은 바닥 위 13칸(104px) 이상, 매달린 바위·기둥 아치 밑은 12칸 이상
// o: { y0, y1 방을 놓을 위·아래 줄, gap [층 간격], topAt(cx) 이보다 위엔 못 놓음, lim 칸 끝, anchor 꼭 있어야 하는 층 바닥 줄,
//      entries 동굴 구역 좌우 입구, arena 보스 방 시작 칸, mouths [{x,y}] 지표 굴 입구, sinks [{x,y}] 싱크홀, peakX/peakRow, deepX }
function caveWorld(P, C, o) {
  const R = rng(P.seed ^ 0xca7e51), N = P.N, { cell, NX, NY } = C;
  const STEP = 8, lim = o.lim;
  const setC = (x, y, v) => x >= 1 && y >= 1 && x < NX - 1 && y < NY - 1 && (cell[y * NX + x] = v);
  const air = (x, y) => setC(x, y, -1), rock = (x, y) => setC(x, y, 1);
  const rect = (x0, y0, x1, y1, v) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) setC(x, y, v);
  };
  const walk = (n, lo, hi, d = 1, r0 = 3, r1 = 8) => {
    const a = new Int16Array(Math.max(1, n));
    let v = R.int(lo, hi), run = 0;
    for (let i = 0; i < n; i++) {
      if (run-- <= 0) ((v = clamp(v + R.int(-d, d), lo, hi)), (run = R.int(r0, r1)));
      a[i] = v;
    }
    return a;
  };
  const later = [], rooms = [], boxes = [], tags = [];
  // 이어짐 (0 = 바깥: 지표·입구)
  const par = [0];
  const find = (a) => (par[a] === a ? a : (par[a] = find(par[a])));
  const uni = (a, b) => (par[find(a)] = find(b));
  const newRoom = (r) => {
    r.id = par.length;
    par.push(r.id);
    r.deg = 0;
    rooms.push(r);
    return r;
  };
  const linkR = (a, b) => (uni(a.id, b.id), a.deg++, b.deg++);
  const free = (x0, x1, y0, y1, m = 6, ex = [], top = true) => {
    if (x0 < 3 || x1 > lim - 3 || y1 > o.y1 + 4 || y0 < 2) return false;
    if (top) for (let x = Math.max(0, x0); x <= x1; x += 2) if (y0 < o.topAt(x)) return false;
    for (const b of boxes) if (!ex.includes(b.r) && x0 < b.x1 + m && x1 > b.x0 - m && y0 < b.y1 + m && y1 > b.y0 - m) return false;
    return true;
  };

  // ── 동굴 방 ──
  // floor: flat | steps | mound | basin. 양 끝(문 쪽)은 바닥 줄 fy, 안쪽은 단 (한 단 5칸 이하)
  const carveCavern = (r) => {
    const { x0, x1, fy, h, kind } = r, w = x1 - x0;
    const lv = new Int16Array(w);
    const segs = [];
    for (let x = R.int(6, 10); x < w - 6; ) {
      const L = Math.min(w - 6 - x, R.int(10, 24));
      if (L < 6) break;
      segs.push([x, x + L]);
      x += L;
    }
    let cur = 0;
    for (let k = 0; k < segs.length; k++) {
      const rem = segs.length - 1 - k, pat = r.floor;
      let d = 0;
      if (pat === "mound") d = k < segs.length / 2 ? R.int(2, 5) : -R.int(2, 5);
      else if (pat === "basin") d = k < segs.length / 2 ? -R.int(2, 4) : R.int(2, 4);
      else if (pat === "steps") d = R.int(2, 5) * (R() < 0.55 ? 1 : -1);
      else d = R() < 0.25 ? R.int(-2, 2) : 0;
      const cap = 5 * (rem + 1);
      let t = clamp(cur + d, Math.max(-cap, pat === "basin" ? -10 : -3), Math.min(cap, 12));
      t = clamp(t, cur - 5, cur + 5);
      cur = t;
      for (let i = segs[k][0]; i < segs[k][1]; i++) lv[i] = cur;
    }
    // ▲ 문 자리 등: 가운데 바닥은 평평하게
    if (r.flatC != null) for (let i = Math.max(0, r.flatC - 9); i < Math.min(w, r.flatC + 9); i++) lv[i] = 0;
    // 천장: 한쪽으로 치우친 둥근 지붕, 큼직한 잡음 (2~4칸씩 같은 높이)
    const pk = R.range(0.25, 0.75), sq = R.range(0.35, 0.8), amp = R.range(0.1, 0.28) * (o.style?.ceilAmp ?? 1), fq = R.range(14, 34), so = R() * 99;
    // 천장 모양: 둥근 지붕 · 쌍봉 · 한쪽으로 기운 · 평평(끝만 둥글게)
    const ct = r.ceil ?? R.pick(o.style?.ceil ?? ["dome", "dome", "double", "slant", "flat"]);
    const p1 = R.range(0.18, 0.4), p2 = R.range(0.6, 0.82), s1 = R.range(0.16, 0.26), s2 = R.range(0.16, 0.26), sl = R() < 0.5;
    const top = new Int32Array(w);
    let hold = 0, run = 0;
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w, t = u < pk ? (u - pk) / pk : (u - pk) / (1 - pk);
      const bl = (v) => Math.max(0, 1 - v * v);
      const dome =
        ct === "double" ? Math.max(bl((u - p1) / s1), bl((u - p2) / s2), 0.25 * bl(t)) : ct === "slant" ? Math.min(1, 4 * Math.min(u, 1 - u)) * (sl ? 0.3 + 0.7 * u : 1 - 0.7 * u) : ct === "flat" ? Math.min(1, 5 * Math.min(u, 1 - u)) * 0.82 : Math.pow(Math.max(0, 1 - t * t), sq);
      if (run-- <= 0) ((hold = Math.round(h * (0.38 + 0.62 * dome) * (1 + amp * N.fbm1((x0 + i) / fq + so, 2)))), (run = R.int(2, 4)));
      top[i] = Math.min(fy - lv[i] - 13, fy - Math.max(14, hold));
    }
    let tMin = fy;
    for (let i = 0; i < w; i++) {
      tMin = Math.min(tMin, top[i]);
      for (let y = top[i]; y < fy - lv[i]; y++) air(x0 + i, y);
    }
    // 웅덩이: 문 높이보다 낮은 바닥에 물 (둑은 단이라 걸어서 나온다)
    for (const [a, b] of segs) if (lv[a] < 0) P.specReq.push({ x0: x0 + a, y0: fy, x1: x0 + b, y1: fy - lv[a], k: "water" });
    // 매달린 바위 (끝은 3칸 이상으로 굵게, 바닥 위 12칸 이상 띄운다)
    const nh = Math.round((kind === "grand" ? R.int(3, 6) : kind === "small" ? 0 : R.int(0, 3)) * (o.style?.hang ?? 1));
    for (let k = 0; k < nh; k++) {
      const i = R.int(10, w - 11);
      let fMin = 1e9;
      for (let j = Math.max(0, i - 7); j < Math.min(w, i + 8); j++) fMin = Math.min(fMin, fy - lv[j]);
      const room2 = fMin - 13 - top[i];
      if (room2 < 5) continue;
      const len = R.int(4, room2), W0 = R.int(3, 8), lean = R.range(-0.35, 0.35);
      for (let d = 0; d < len + 3; d++) {
        const hw = Math.max(1, Math.round((W0 / 2) * (1 - Math.max(0, d - 3) / (len + 2)))), c = i + Math.round(lean * Math.max(0, d - 3));
        for (let x = c - hw; x <= c + hw; x++) x >= 0 && x < w && rock(x0 + x, top[i] - 3 + d);
      }
    }
    // 굵은 바위 기둥 (아래는 아치로 뚫려 지나간다)
    const np = (kind === "pillared" ? R.int(1, 2) : kind === "grand" ? R.int(0, 2) : 0) + (o.style?.pillars && kind !== "small" && w >= 70 ? o.style.pillars : 0);
    for (let k = 0; k < np; k++) {
      const pw = R.int(8, 14), i0 = R.int(16, Math.max(17, w - 16 - pw)), aH = R.int(12, 15);
      for (let i = i0; i < i0 + pw && i < w; i++) {
        const u = ((i - i0 + 0.5) / pw) * 2 - 1, b = fy - lv[i] - aH - Math.round(3 * Math.sqrt(Math.max(0, 1 - u * u)));
        for (let y = top[i] - 2; y < b; y++) rock(x0 + i, y);
      }
    }
    r.lv = lv;
    r.tops = top;
    r.top = tMin;
    boxes.push({ r, x0, x1, y0: tMin - 2, y1: fy + 10 });
  };

  // ── 굴: A 문(xa, ya 바닥 줄) → B 문(xb, yb). 가로 길이 ≥ 높이 차 (비탈 45°). 평지·비탈이 섞이고 천장은 들쭉날쭉 ──
  const tunnel = (xa, ya, xb, yb, h = R.int(o.style?.tunH?.[0] ?? 10, o.style?.tunH?.[1] ?? 13)) => {
    const dir = xb >= xa ? 1 : -1, dn = Math.sign(yb - ya);
    let left = Math.abs(yb - ya), slack = Math.max(0, Math.abs(xb - xa) - left);
    let x = xa, f = ya, jg = 0, run = 0;
    const col = (fp) => {
      if (run-- <= 0) ((jg = R.int(0, o.style?.jag ?? 3)), (run = R.int(3, 7)));
      for (let y = Math.min(f, fp) - h - jg; y < f; y++) air(x, y);
    };
    col(f);
    while (x !== xb) {
      const sl = left > 0 && (slack <= 0 || R() < left / (left + slack));
      const L = Math.max(1, Math.min(sl ? left : slack, R.int(3, 10), Math.abs(xb - x)));
      for (let k = 0; k < L && x !== xb; k++) {
        x += dir;
        const fp = f;
        sl && left > 0 ? ((f += dn), left--) : slack--;
        col(fp);
      }
    }
  };

  // ── 오르는 방: 넓은 자연 굴뚝. 벽에서 번갈아 튀어나온 큰 바위 단 (위아래 STEP칸 이하, 마주 보는 단 끝 사이 4~5칸)
  // 위 문은 upSide 쪽(바닥 줄 yU), 아래 문은 lowSide 쪽(바닥 줄 yD, 높이 8칸)
  const climbRoom = (xl, xr, yU, yD, upSide, lowSide) => {
    const n0 = yD - yU + 20, wl = walk(n0, 0, 3, 1, 3, 7), wr = walk(n0, 0, 3, 1, 3, 7);
    const JMIN = Math.max(4, Math.floor((xr - xl - 5) / 2) - 2);
    for (let y = yU - 14; y < yD; y++) {
      const k = y - (yU - 14);
      for (let x = xl - wl[k]; x < xr + wr[k]; x++) air(x, y);
    }
    later.push(() => {
      const D = yD - yU, W = xr - xl;
      if (D <= 12) return;
      let n = Math.ceil(D / STEP);
      // 맨 아래 칸은 아래 문 반대쪽만 튀어나오게 (문을 막지 않게)
      const want = lowSide !== upSide ? 1 : 0;
      if (n % 2 !== want) n++;
      const oo = [R.int(JMIN, JMIN + 3), R.int(JMIN, JMIN + 3)], gap = R.int(2, 3);
      let yb = yD, rem = D;
      for (let k = 0; k < n; k++) {
        const left = n - k, lo = Math.max(3, rem - STEP * (left - 1)), hi = Math.min(STEP, rem - 3 * (left - 1));
        const hk = k === n - 1 ? rem : clamp(Math.round(rem / left) + R.int(-1, 1), lo, hi);
        rem -= hk;
        const S = (n - k - 1) % 2 === 0 ? upSide : 1 - upSide;
        oo[S] = k === 0 ? R.int(JMIN, JMIN + 3) : clamp(W - gap - oo[1 - S], 3, W - 5);
        const tp = yb - hk, tr = R.int(1, 2);
        for (let y = tp; y < yb; y++) {
          const fb = yb - 1 - y, wv = k === 0 ? oo[S] : Math.max(2, oo[S] - tr * Math.max(0, hk - 2 - fb)), kk = clamp(y - (yU - 14), 0, n0 - 1);
          if (S === 0) for (let x = xl - wl[kk]; x < xl + wv; x++) rock(x, y);
          else for (let x = xr - wv; x < xr + wr[kk]; x++) rock(x, y);
        }
        yb = tp;
      }
    });
  };

  // ── 고대 유적 (던전): 가운데 성소(두 층 높이, 좌우 대칭, 3단 제단 위에 ▼ 문) · 양쪽 계단실(넓은 돌계단) · 양쪽 회랑(기둥)
  // 벽돌 건물을 세우고 방을 판다. 바깥 문은 위층 회랑 양 끝 (바닥 줄 fyT)
  const ruinsAt = (cx, fyB) => {
    const Hs = R.int(22, 25), slab = 2, wall = 2, door = 11;
    const fyT = fyB - Hs - slab;
    const sw = R.int(13, 17) * 4, stW = Hs + slab + R.int(8, 11);
    const hw0 = R.int(32, 52), hw1 = R.int(32, 52), vault = R.int(3, 5) * 2;
    const s0 = cx - (sw >> 1), s1 = s0 + sw;
    const aL = s0 - wall - stW, bR = s1 + wall + stW;
    const hL = aL - wall - hw0, hR = bR + wall + hw1;
    const X0 = hL - wall, X1 = hR + wall;
    const roof = fyB - 2 * Hs - slab - vault - wall;
    if (X0 < 8 || X1 > lim - 8 || !free(X0 - 2, X1 + 2, roof - 2, fyB + wall + 2, 4)) return null;
    rect(X0, roof, X1, fyB + wall, 1);
    P.mats.push({ x0: X0 * BLK, y0: roof * BLK, x1: X1 * BLK, y1: (fyB + wall) * BLK, m: "brick" });
    const back = (x0, y0, x1, y1, m) => P.walls.push({ x0: x0 * BLK, y0: y0 * BLK, x1: x1 * BLK, y1: y1 * BLK, m });
    // 기둥 그림 먼저 (먼저 놓은 뒷벽이 이긴다)
    const yS = fyB - 2 * Hs - slab;
    for (const off of [sw / 2 - 7, sw / 2 - 17]) if (off > 10) for (const s of [-1, 1]) back(cx + s * off - 1, yS, cx + s * off + 2, fyB, "rock");
    for (const [a, b] of [[hL, aL - wall], [bR + wall, hR]]) {
      const st = R.int(8, 11);
      for (let x = a + st - 1; x < b - 3; x += st) back(x, fyT - Hs + 3, x + 2, fyT, "rock");
      back(a, fyT - Hs, b, fyT - Hs + 2, "rock");
    }
    // 성소: 두 층 높이 + 계단식 둥근 천장
    for (let x = s0; x < s1; x++) {
      const u = ((x - s0 + 0.5) / sw) * 2 - 1, v = Math.floor((vault * Math.sqrt(Math.max(0, 1 - u * u))) / 2) * 2;
      for (let y = yS - v; y < fyB; y++) air(x, y);
    }
    // 제단 3단 (맨 위 단에 ▼ 문)
    const t1 = Math.round(sw * 0.62) & ~1, t2 = Math.round(sw * 0.42) & ~1, t3 = Math.max(12, Math.round(sw * 0.24) & ~1);
    rect(cx - t1 / 2, fyB - 2, cx + t1 / 2, fyB, 1);
    rect(cx - t2 / 2, fyB - 4, cx + t2 / 2, fyB - 2, 1);
    rect(cx - t3 / 2, fyB - 6, cx + t3 / 2, fyB - 4, 1);
    P.deep = { x: Math.round((cx * BLK - 8) / TS) * TS + 8, y: (fyB - 6) * BLK };
    // 계단실: 바깥쪽 위 계단참 → 성소 쪽 아래로 내려가는 넓은 돌계단 (한 칸에 한 줄 = 걸어서 오르내린다)
    rect(aL, fyT - Hs, s0 - wall, fyB, -1);
    rect(aL, fyT, aL + 6, fyB, 1);
    for (let i = 0; i < fyB - fyT; i++) rect(aL + 6 + i, fyT + 1 + i, aL + 7 + i, fyB, 1);
    rect(s1 + wall, fyT - Hs, bR, fyB, -1);
    rect(bR - 6, fyT, bR, fyB, 1);
    for (let i = 0; i < fyB - fyT; i++) rect(bR - 7 - i, fyT + 1 + i, bR - 6 - i, fyB, 1);
    // 회랑 (위층)
    rect(hL, fyT - Hs, aL - wall, fyT, -1);
    rect(bR + wall, fyT - Hs, hR, fyT, -1);
    // 문: 회랑↔계단실(위), 계단실↔성소(아래), 바깥(회랑 끝)
    rect(aL - wall, fyT - door, aL, fyT, -1);
    rect(bR, fyT - door, bR + wall, fyT, -1);
    rect(s0 - wall, fyB - door, s0, fyB, -1);
    rect(s1, fyB - door, s1 + wall, fyB, -1);
    rect(X0, fyT - door, hL, fyT, -1);
    rect(hR, fyT - door, X1, fyT, -1);
    // 뒷벽
    back(s0, yS - vault, s1, fyB, "brick");
    back(aL, fyT - Hs, s0 - wall, fyB, "brick");
    back(s1 + wall, fyT - Hs, bR, fyB, "brick");
    back(hL, fyT - Hs, aL - wall, fyT, "brick");
    back(bR + wall, fyT - Hs, hR, fyT, "brick");
    tags.push({ x0: s0 * BLK, x1: s1 * BLK, y0: (yS - vault) * BLK, y1: fyB * BLK + 8, role: "sanctum" });
    tags.push({ x0: hL * BLK, x1: (aL - wall) * BLK, y0: (fyT - Hs) * BLK, y1: fyT * BLK + 8, role: "arena" });
    tags.push({ x0: (bR + wall) * BLK, x1: hR * BLK, y0: (fyT - Hs) * BLK, y1: fyT * BLK + 8, role: "arena" });
    const r = newRoom({ x0: X0, x1: X1, fy: fyT, h: Hs, top: roof, kind: "ruins" });
    boxes.push({ r, x0: X0, x1: X1, y0: roof - 2, y1: fyB + wall + 2 });
    return r;
  };

  // ── 잇기: 굴은 단단한 바위만 뚫는다 (다른 방·굴을 가로지르면 그 바닥이 지워지므로) ──
  const bandClear = (xa, ya, xb, yb, top = true, h = 16) => {
    const dir = xb >= xa ? 1 : -1, n = Math.abs(xb - xa), ady = Math.abs(yb - ya), dn = Math.sign(yb - ya);
    for (let k = 2; k <= n - 2; k++) {
      const x = xa + dir * k, fe = ya + dn * Math.min(k, ady), fl = yb - dn * Math.min(n - k, ady);
      const lo = Math.min(fe, fl) - h - 2, hi = Math.max(fe, fl) + 1;
      if (x < 1 || x >= NX - 1) return false;
      for (let y = lo; y <= hi; y++) {
        if (y < 1 || y >= NY - 1) return false;
        if (top ? y < o.topAt(x) : o.surfRow && y < o.surfRow(x) + 2) {
          if (top) return false;
          continue;
        }
        if (cell[y * NX + x] === -1) {
          if ((k < 14 && Math.abs(y - ya) < h + 4) || (k > n - 14 && Math.abs(y - yb) < h + 4)) continue;
          return false;
        }
      }
    }
    return true;
  };
  const rectRock = (x0, y0, x1, y1) => {
    if (x0 < 2 || y0 < 2 || x1 > NX - 2 || y1 > NY - 2) return false;
    for (let y = y0; y < y1; y++) {
      if (y < o.topAt(x0) || y < o.topAt(x1)) return false;
      for (let x = x0; x < x1; x++) if (cell[y * NX + x] === -1) return false;
    }
    return true;
  };
  // ── 설계 모드: 설계도 방을 그대로 판다 ──
  const byId = {};
  if (o.design) {
    for (const q of o.design.caves) {
      const x0 = Math.round(q.x0 / BLK), x1 = Math.round(q.x1 / BLK), fy = Math.round(q.fy / BLK) & ~1;
      const r = newRoom({ x0, x1, fy, h: Math.round(q.h / BLK), kind: q.kind, floor: q.floor, role: q.role, ceil: q.ceil, bpId: q.id, peak: q.peak ? 1 : 0 });
      if (q.deep && P.downX >= 0) r.flatC = Math.round(P.downX / BLK) - x0;
      if (q.peak && P.upX >= 0) r.flatC = Math.round(P.upX / BLK) - x0;
      if (q.entry) r.flatC = q.entry === "L" ? 0 : x1 - x0 - 1;
      carveCavern(r);
      byId[q.id] = r;
      if (q.deep && P.downX >= 0) P.deep = { x: Math.round((P.downX - 8) / TS) * TS + 8, y: fy * BLK };
      if (q.peak && P.upX >= 0) P.peak = { x: Math.round((P.upX - 8) / TS) * TS + 8, y: fy * BLK };
      // 입구 방: 구역 끝까지 곧은 굴 (이웃 구역 문)
      if (q.entry) (q.entry === "L" ? tunnel(1, fy, x0 - 1, fy) : tunnel(x1, fy, NX - 2, fy), uni(r.id, 0), r.deg++);
    }
  }
  // 던전 서쪽 문: 연결용 점 (던전 안 무리마다 이어짐 노드, 정문과 이어진 무리는 바깥)
  if (o.extern) {
    const compNode = new Map();
    for (const L of o.extern.links) {
      if (!compNode.has(L.comp)) {
        const id = par.length;
        par.push(id);
        compNode.set(L.comp, id);
        L.comp === o.extern.rootComp && uni(id, 0);
      }
      const r = newRoom({ x0: L.x + 1, x1: L.x + 1, fy: L.y, h: 12, top: L.y - 12, kind: "door", door: 1, bpId: L.id });
      uni(r.id, compNode.get(L.comp));
      byId[L.id] = r;
    }
  }
  // ── 미리 놓을 방: 고대 유적(맨 아래, ▼ 문) · ▲ 문 방 · 동굴 구역 좌우 입구 방(보스 방) ──
  if (o.deepX >= 0) {
    if (!ruinsAt(o.deepX, o.y1 - 2)) {
      const w = 40, x0 = clamp(o.deepX - 20, 6, lim - 46), fy = o.y1 - 2;
      const r = newRoom({ x0, x1: x0 + w, fy, h: 18, kind: "hall", floor: "flat", flatC: o.deepX - x0 });
      carveCavern(r);
      P.deep = { x: Math.round((o.deepX * BLK - 8) / TS) * TS + 8, y: fy * BLK };
    }
  }
  if (o.peakX >= 0) {
    const w = R.int(64, 90), x0 = clamp(o.peakX - (w >> 1), 6, lim - 6 - w), fy = o.peakRow & ~1;
    const r = newRoom({ x0, x1: x0 + w, fy, h: R.int(22, 28), kind: "hall", floor: "flat", peak: 1, flatC: o.peakX - x0 });
    carveCavern(r);
    P.peak = { x: Math.round((o.peakX * BLK - 8) / TS) * TS + 8, y: fy * BLK };
  }
  if (o.entries) {
    const A0 = o.anchor & ~1;
    const wl = R.int(60, 100), eL = newRoom({ x0: R.int(16, 30), fy: A0, h: R.int(22, 30), kind: "hall", floor: "flat" });
    eL.x1 = eL.x0 + wl;
    carveCavern(eL);
    tunnel(1, A0, eL.x0 - 1, A0);
    uni(eL.id, 0);
    let eR;
    if (o.arena > 0) {
      eR = newRoom({ x0: o.arena, x1: NX - 3, fy: A0, h: 26, kind: "hall", floor: "flat", boss: 1 });
      carveCavern(eR);
    } else {
      const wr = R.int(60, 100);
      eR = newRoom({ x0: lim - R.int(16, 30) - wr, fy: A0, h: R.int(22, 30), kind: "hall", floor: "flat" });
      eR.x1 = eR.x0 + wr;
      carveCavern(eR);
    }
    tunnel(eR.x1, A0, NX - 2, A0);
  }

  // ── 지표 굴 입구: 언덕 비탈에서 비스듬히 내려가 입구 동굴로 (서로 떨어진 2~3곳) ──
  {
    let made = 0;
    const used = [];
    for (const m of (o.mouths ?? []).slice().sort(() => R() - 0.5)) {
      if (o.noGrotto || made >= 3 || used.some((x) => Math.abs(x - m.x) < 160)) continue;
      for (const sd of R() < 0.5 ? [1, -1] : [-1, 1]) {
        const w = R.int(50, 90), h = R.int(22, 30), fy = (m.y + R.int(34, 56)) & ~1, dx = fy - m.y + R.int(8, 24);
        const x0 = sd > 0 ? m.x + dx + 1 : m.x - dx - w, x1 = x0 + w;
        if (!free(x0, x1, fy - Math.ceil(h * 1.3) - 2, fy + 10, 8)) continue;
        if (!bandClear(m.x, m.y, sd > 0 ? x0 - 1 : x1, fy, false)) continue;
        const r = newRoom({ x0, x1, fy, h, kind: "hall", floor: R.pick(["flat", "steps"]), grotto: 1 });
        carveCavern(r);
        tunnel(m.x, m.y, sd > 0 ? x0 - 1 : x1, fy, R.int(9, 11));
        uni(r.id, 0);
        r.deg++;
        used.push(m.x);
        made++;
        break;
      }
    }
  }
  // ── 협곡(수직 굴): 층 사이를 잇는 중심축. 방을 흩어 놓기 전에 자리를 잡는다 ──
  const shafts = [];
  const makeShaft = (xc, yTop, yBot, W0, force) => {
    const W = W0 ?? R.int(34, 46), xl = xc - (W >> 1), xr = xl + W;
    if (xl < 10 || xr > lim - 10 || yBot - yTop < 24) return null;
    if (!force && !free(xl - 6, xr + 6, yTop - 18, yBot + 4, 4)) return null;
    const segs = [], bnd = [], oo = [0, 0], gap = R.int(2, 3);
    let y = yBot, side = R() < 0.5 ? 0 : 1;
    for (let k = 0; y - yTop > 5; k++) {
      const hk = Math.min(R.int(6, 8), y - yTop), S = side;
      oo[S] = k === 0 ? R.int((W >> 1) - 4, W >> 1) : clamp(W - gap - oo[1 - S], 3, W - 5);
      segs.push({ top: y - hk, bot: y, S, o: oo[S], k });
      bnd.push({ y: y - hk, side: S });
      y -= hk;
      side ^= 1;
    }
    const sh = { xl, xr, yTop: y, yBot, segs, bnd, id: par.length, deg: 0 };
    globalThis.__dbg2 && console.log("shaft", xl * 8, xr * 8, W, segs.filter((q) => q.top * 8 > 7380 && q.top * 8 < 7700).map((q) => [q.top * 8, q.S, q.o, q.k].join("/")).join(" "));
    par.push(sh.id);
    const y0 = y - 16, n0 = yBot - y0 + 4, wl = walk(n0, 0, 3, 1, 3, 7), wr = walk(n0, 0, 3, 1, 3, 7);
    for (let yy = y0; yy < yBot; yy++) for (let x = xl - wl[yy - y0]; x < xr + wr[yy - y0]; x++) air(x, yy);
    later.push(() => {
      for (const sg of segs) {
        const tr = R.int(1, 2), hk = sg.bot - sg.top;
        for (let yy = sg.top; yy < sg.bot; yy++) {
          const fb = sg.bot - 1 - yy, wv = sg.k === 0 ? sg.o : Math.max(2, sg.o - tr * Math.max(0, hk - 2 - fb)), kk = yy - y0;
          if (sg.S === 0) for (let x = xl - wl[kk]; x < xl + wv; x++) rock(x, yy);
          else for (let x = xr - wv; x < xr + wr[kk]; x++) rock(x, yy);
        }
      }
    });
    boxes.push({ r: null, x0: xl - 4, x1: xr + 4, y0: y0 - 2, y1: yBot + 2 });
    shafts.push(sh);
    return sh;
  };
  {
    for (const q of o.design?.shafts ?? []) makeShaft(Math.round(q.x / BLK), Math.round(q.top / BLK), Math.round(q.bot / BLK), q.w ? Math.round(q.w / BLK) : undefined, 1) || globalThis.__dbg && console.log("design shaft failed", q.x);
    const nS = o.shafts ?? 3;
    for (let i = 0; i < nS; i++) {
      for (let t = 0; t < 20; t++) {
        const xc = Math.round(lim * ((i + 0.5) / nS + R.range(-0.12, 0.12)));
        let tp = o.y0 + 6;
        for (let x = xc - 24; x <= xc + 24; x += 4) tp = Math.max(tp, o.topAt(clamp(x, 0, NX - 1)) + 20);
        const full = R() < 0.35, yb = o.y1 - 2 - R.int(0, 24);
        const yT = full ? tp : R() < 0.5 ? tp : Math.round(lerp(tp, yb, R.range(0.25, 0.45)));
        const yB = full ? yb : Math.round(lerp(yT, yb, R.range(0.45, 0.8)));
        if (makeShaft(xc, yT, yB)) break;
      }
    }
  }
  if (o.surfRow)
    for (const sh of shafts) {
      for (const sd of R() < 0.5 ? [0, 1] : [1, 0]) {
        const tb = sh.bnd.filter((b) => b.side === sd).sort((a, b) => a.y - b.y)[0];
        if (!tb) continue;
        const wx = sd === 0 ? sh.xl : sh.xr - 1;
        let mx = wx, ok = false;
        for (let t = 0; t < 4; t++) {
          const dy = tb.y - o.surfRow(mx);
          mx = wx + (sd === 0 ? -1 : 1) * (dy + R.int(10, 26));
        }
        const my = o.surfRow(mx);
        if (mx > 40 && mx < lim - 40 && Math.abs(mx - wx) >= tb.y - my + 6 && bandClear(mx, my, sd === 0 ? wx - 5 : wx + 5, tb.y, false)) {
          tunnel(mx, my, wx, tb.y, R.int(9, 11));
          uni(sh.id, 0);
          sh.deg++;
          ok = true;
        }
        if (ok) break;
      }
    }
  // 방 → 가까운 협곡: 같은 쪽 단 중 높이가 가까운 것으로 비탈 굴 (아래 바닥은 맨 아래 단 반대쪽이면)
  const toShaft = (r, sh) => {
    const sd = r.x1 <= sh.xl - 4 ? 0 : r.x0 >= sh.xr + 4 ? 1 : -1;
    if (sd < 0) return false;
    const xd = sd === 0 ? r.x1 : r.x0 - 1, wx = sd === 0 ? sh.xl : sh.xr - 1, dist = Math.abs(wx - xd);
    if (dist > 150 || dist < 8) return false;
    const opts = sh.bnd.filter((b) => b.side === sd).map((b) => b.y);
    sh.segs[0].S !== sd && opts.push(sh.yBot);
    opts.sort((a, b) => Math.abs(a - r.fy) - Math.abs(b - r.fy));
    for (const yb of opts.slice(0, 3)) {
      if (dist < Math.abs(yb - r.fy) + 6) continue;
      if (!bandClear(xd, r.fy, sd === 0 ? wx - 5 : wx + 5, yb)) {
        globalThis.__dbg && r.bpId && console.log("toShaft band fail", r.bpId, xd, r.fy, wx, yb);
        continue;
      }
      tunnel(xd, r.fy, wx, yb);
      uni(r.id, sh.id);
      r.deg++;
      sh.deg++;
      return true;
    }
    return false;
  };
  // ── 방 흩어 놓기 (2D): 큰 것부터, 서로 10칸 이상 띄운다. 바닥 높이는 층 줄 근처를 조금 더 좋아한다 (층 느낌) ──
  const SZ = {
    grand: { w: [160, 260], h: [50, 76], k: ["grand"] },
    tall: { w: [34, 60], h: [48, 84], k: ["tiered", "hall"] },
    large: { w: [90, 160], h: [30, 48], k: ["pillared", "tiered", "lake", "hall"] },
    medium: { w: [50, 100], h: [22, 34], k: ["hall", "tiered", "lake", "hall"] },
    small: { w: [30, 50], h: [16, 22], k: ["small"] },
  };
  const FL = { hall: ["flat", "steps", "mound"], grand: ["steps", "basin", "mound"], lake: ["basin"], tiered: ["steps"], pillared: ["flat", "mound", "steps"], small: ["flat", "steps"] };
  const area = lim * (o.y1 - o.y0);
  let cov = rooms.reduce((s, r) => s + (r.x1 - r.x0) * (r.h ?? 20), 0);
  const lines = [];
  for (let y = o.y1 - 2; y > o.y0 + 20; y -= R.int(o.gap[0], o.gap[1])) lines.push(y);
  const place = (cls, n, covMax) => {
    for (let k = 0, t = 0; k < n && t < Math.min(n, 60) * 140 && cov < covMax * area; t++) {
      const S2 = SZ[cls], w = R.int(S2.w[0], S2.w[1]), h = R.int(S2.h[0], S2.h[1]);
      const x0 = R.int(6, Math.max(7, lim - 6 - w)), hiY = o.y0 + Math.ceil(h * 1.3) + 4;
      if (hiY >= o.y1 - 2) continue;
      let fy = R() < (o.band ?? 0.6) ? R.pick(lines) + R.int(-6, 6) : R.int(hiY, o.y1 - 2);
      fy = clamp(fy, hiY, o.y1 - 2) & ~1;
      if (!free(x0, x0 + w, fy - Math.ceil(h * 1.3) - 2, fy + 10, 12)) continue;
      if (o.design && !rectRock(x0 - 8, fy - Math.ceil(h * 1.3) - 10, x0 + w + 8, fy + 12)) continue;
      const kind = R.pick(o.style?.k?.[cls] ?? S2.k);
      const r = newRoom({ x0, x1: x0 + w, fy, h, kind, floor: R.pick(o.style?.fl?.[kind] ?? FL[kind]), cls });
      carveCavern(r);
      cov += w * h;
      k++;
    }
  };
  if (o.extern) {
    if (o.extern.box) boxes.push({ r: null, ...o.extern.box });
    else {
      let dx0 = 1e9;
      for (const L of o.extern.links) dx0 = Math.min(dx0, L.x + 3);
      dx0 < 1e9 && boxes.push({ r: null, x0: dx0, x1: lim + 8, y0: 0, y1: NY });
    }
  }
  if (!o.design) place("grand", o.maxGrand ?? 2, 0.06);
  if (!o.design) {
    place("tall", R.int(2, 4), 0.09);
    place("large", 999, 0.14);
    place("medium", 999, 0.2);
    place("small", 999, 0.23);
  }

  const cands = [];
  // 이을 후보 (isNew가 있으면 새 방이 낀 짝만)
  const addCands = (isNew) => {
    const nw = (a, b) => !isNew || isNew(a) || (b && isNew(b));
    for (const A of rooms)
      for (const B of rooms) {
        if (A === B || A.x1 > B.x0 || !nw(A, B)) continue;
        const dx = B.x0 - 1 - A.x1, dy = B.fy - A.fy;
        if (dx < 6 || dx > 220 || Math.abs(dy) > 140) continue;
        if (dx >= Math.abs(dy) + 6) cands.push({ a: A, b: B, t: "slope", c: (dx + Math.abs(dy) + (Math.abs(dy) < 8 ? 30 : 0)) * R.range(0.7, 1.3) });
        else if (!o.noClimb && dx >= 34 && Math.abs(dy) <= 110) cands.push({ a: A, b: B, t: "climbMid", c: dx + 2 * Math.abs(dy) + 30 });
      }
    for (const A of rooms)
      for (const B of rooms) {
        if (A === B || A.fy >= B.fy || A.x1 <= B.x0 || B.x1 <= A.x0 || !nw(A, B)) continue;
        const dy = B.fy - A.fy;
        if (!o.noClimb && dy >= 16 && dy <= 110) cands.push({ a: A, b: B, t: "climbSide", c: 2 * dy + 60 });
      }
    for (const sh of shafts)
      for (const r of rooms) {
        if (!nw(r)) continue;
        const sd = r.x1 <= sh.xl - 4 ? 0 : r.x0 >= sh.xr + 4 ? 1 : -1;
        if (sd < 0) continue;
        const dist = sd === 0 ? sh.xl - r.x1 : r.x0 - sh.xr;
        if (dist >= 8 && dist <= 150) cands.push({ a: r, sh, t: "shaft", c: dist * 0.8 + R.range(0, 24) });
      }
    cands.sort((p, q) => p.c - q.c);
  };
  addCands(null);
  const bId = (e) => (e.sh ? e.sh.id : e.b.id);
  // 지표 입구: 비탈 굴이 안 되면 구덩이 + 바위 단(오르는 방)으로
  const build = (e) => {
    if (e.t === "shaft") return toShaft(e.a, e.sh);
    const A = e.a, B = e.b;
    if (e.t === "slope") {
      if (!bandClear(A.x1, A.fy, B.x0 - 1, B.fy)) return false;
      tunnel(A.x1, A.fy, B.x0 - 1, B.fy);
      linkR(A, B);
      return true;
    }
    const [u, d] = A.fy < B.fy ? [A, B] : [B, A];
    const W = R.int(20, 26);
    const tryRoom = (xl, upSide, lowSide, xu, xd) => {
      if (xl < 4 || xl + W > lim - 4 || !rectRock(xl - 4, u.fy - 19, xl + W + 4, d.fy + 2)) return false;
      const wu = upSide === 0 ? xl : xl + W - 1, wd = lowSide === 0 ? xl : xl + W - 1;
      if (!bandClear(xu, u.fy, wu, u.fy) || !bandClear(xd, d.fy, wd, d.fy)) return false;
      climbRoom(xl, xl + W, u.fy, d.fy, upSide, lowSide);
      tunnel(xu, u.fy, wu, u.fy);
      tunnel(xd, d.fy, wd, d.fy);
      boxes.push({ r: null, x0: xl - 4, x1: xl + W + 4, y0: u.fy - 18, y1: d.fy + 2 });
      linkR(u, d);
      return true;
    };
    if (e.t === "climbMid") {
      const xl = Math.round((A.x1 + B.x0) / 2) - (W >> 1);
      if (xl < A.x1 + 5 || xl + W > B.x0 - 5) return false;
      return tryRoom(xl, u === A ? 0 : 1, d === A ? 0 : 1, u === A ? A.x1 : B.x0 - 1, d === A ? A.x1 : B.x0 - 1);
    }
    for (const s of R() < 0.5 ? [1, -1] : [-1, 1]) {
      const xl = s > 0 ? Math.max(u.x1, d.x1) + R.int(6, 14) : Math.min(u.x0, d.x0) - R.int(6, 14) - W;
      if (tryRoom(xl, s > 0 ? 0 : 1, s > 0 ? 0 : 1, s > 0 ? u.x1 : u.x0 - 1, s > 0 ? d.x1 : d.x0 - 1)) return true;
    }
    return false;
  };
  // 지표 굴 입구 먼저 (서로 떨어진 2~3곳)
  {
    const mk = [];
    for (const m of o.mouths ?? [])
      for (const r of rooms)
        for (const sd of [1, -1]) {
          if (r.kind === "ruins" || r.peak || r.door || (m.to && r.bpId !== m.to)) continue;
          const xb = sd > 0 ? r.x0 - 1 : r.x1, dx = (xb - m.x) * sd, dy = r.fy - m.y;
          if (dy > 6 && dx >= dy + 6 && dx < dy + 240) mk.push({ m, r, xb, c: dx + dy });
        }
    mk.sort((p, q) => p.c - q.c);
    const done = [];
    for (const e of mk) {
      if (done.length >= 3 || done.some((q) => Math.abs(q.m.x - e.m.x) < 90 || q.r === e.r)) continue;
      if (!bandClear(e.m.x, e.m.y, e.xb, e.r.fy, false)) continue;
      tunnel(e.m.x, e.m.y, e.xb, e.r.fy, R.int(9, 11));
      uni(e.r.id, 0);
      e.r.deg++;
      done.push(e);
    }

  }
  // 설계도 길 (이미 이어졌어도 고리로 짓는다)
  const designLinks = () => {
    for (const [a, b] of o.design?.links ?? []) {
      const A = byId[a], B = byId[b];
      if (!A || !B) continue;
      let ok = false;
      for (const e of cands) if (!e.sh && ((e.a === A && e.b === B) || (e.a === B && e.b === A)) && !ok && (e.used || build(e))) ((e.used = 1), (ok = true));
      // 손 설계: 후보 검사(다른 굴과 겹침)를 못 넘어도 설계한 비탈 굴은 판다 (자리는 설계도가 책임진다)
      if (!ok && o.noClimb) {
        const [Lr, Rr] = A.x1 <= B.x0 ? [A, B] : [B, A], gap = Rr.x0 - 1 - Lr.x1;
        if (Lr.x1 <= Rr.x0 && gap >= Math.abs(Rr.fy - Lr.fy) + 2) (tunnel(Lr.x1, Lr.fy, Rr.x0 - 1, Rr.fy), linkR(Lr, Rr), (ok = true));
      }
      !ok && globalThis.__dbg && console.log("design link failed", a, b);
    }
  };
  if (o.design) {
    for (const e of cands) e.sh && find(e.a.id) !== find(bId(e)) && build(e) && (e.used = 1);
    designLinks();
    for (const [a, b, fb] of o.design.drops ?? []) {
      const u = byId[a], d = byId[b];
      let ok = false;
      for (let t = 0; u && d && u.lv && d.tops && t < 30 && !ok; t++) {
        const lo = Math.max(u.x0, d.x0) + 10, hi = Math.min(u.x1, d.x1) - 10;
        if (hi - lo < 4) break;
        const x = R.int(lo, hi), hw = 2, fu = u.fy - u.lv[x - u.x0], td = d.tops[x - d.x0];
        // 바위 검사는 아래 방 천장이 가장 높은 곳까지만 (둥근 천장이 구멍 옆에서 조금 올라와도 된다)
        let tdm = td;
        for (let xx = x - hw - 3; xx < x + hw + 4; xx++) { const tt = d.tops[xx - d.x0]; tt != null && tt < tdm && (tdm = tt); }
        if (td - fu < 6 || td - fu > 80 || tdm - fu < 4 || !rectRock(x - hw - 3, fu + 1, x + hw + 4, tdm - 1)) { globalThis.__dbgDrop && console.log("dropwhy", a, b, x * BLK, fu * BLK, td * BLK, tdm * BLK); continue; }
        // 구멍 밑이 아래 방 바닥까지 트여 있어야 (기둥 꼭대기 같은 데 떨어지지 않게)
        let open = true;
        // (둔덕·계단 바닥은 그 자리 바닥 높이까지)
        const fd = d.lv ? d.fy - d.lv[x - d.x0] : d.fy;
        for (let y = td + 1; y < fd - 3 && open; y++) cell[y * NX + x] !== -1 && (open = false);
        if (!open) { globalThis.__dbgDrop && console.log("dropclosed", a, b, x * BLK); continue; }
        // 깔때기: 아래로 갈수록 넓어지기만 한다 (벽에 발 디딜 턱이 생기지 않게)
        const n = td - fu + 2, spread = Math.min(0.3, 6 / Math.max(1, n));
        let wl = 0, wr = 0;
        for (let y = fu - 1; y <= td; y++) {
          const i = y - fu + 1;
          wl = Math.max(wl, Math.floor(i * spread + R() * 1.6));
          wr = Math.max(wr, Math.floor(i * spread + R() * 1.6));
          for (let xx = x - hw - wl; xx <= x + hw + wr; xx++) air(xx, y);
        }
        // 아래 방 천장(둥근 곳)과 만나는 데 턱이 남지 않게: 구멍 폭 전체를 그 자리 천장까지
        for (let xx = x - hw - wl; xx <= x + hw + wr; xx++) {
          const tt = d.tops[xx - d.x0];
          if (tt != null) for (let y = td; y <= tt; y++) air(xx, y);
        }
        uni(u.id, d.id);
        ok = true;
        globalThis.__dbg && console.log("drop", a, b, x * BLK, fu * BLK, td * BLK);
      }
      // 구멍을 못 뚫으면 보통 굴로라도 잇는다 (한쪽 길만 있는 무리가 갇히지 않게)
      if (!ok && u && d) for (const e of cands) if (!ok && !e.sh && ((e.a === u && e.b === d) || (e.a === d && e.b === u)) && (e.used || build(e))) ((e.used = 1), (ok = true));
      // 그래도 못 이으면 정해 둔 옆길 (설계도 fb)
      if (!ok && fb) {
        const A = byId[fb[0]], B = byId[fb[1]];
        for (const e of cands) if (!ok && A && B && !e.sh && ((e.a === A && e.b === B) || (e.a === B && e.b === A)) && (e.used || build(e))) ((e.used = 1), (ok = true));
      }
      !ok && globalThis.__dbg && console.log("design drop failed", a, b);
    }
  }
  // 최소로 다 잇기 (싼 길부터, 방-방·방-협곡) — 설계 모드에서는 설계도 길로 못 이은 것만
  for (const e of cands) find(e.a.id) !== find(bId(e)) && build(e) && (e.used = 1);
  if (!o.design) designLinks();
  // 고리 몇 개 (되돌아가지 않아도 되게)
  if (!o.design) for (const e of cands) if (!e.used && R() < 0.22 && e.a.deg < 4 && (e.sh ? e.sh.deg < 8 : e.b.deg < 4) && e.c < 160) build(e) && (e.used = 1);
  // 설계 모드: 설계 길을 다 판 뒤 빈 바위에 방을 더 흩어 놓고 (구조가 얽히게), 그 방들을 이을 후보를 더한다
  if (o.design && o.fill) {
    const n0 = rooms.length;
    place("large", o.fill[0], 0.2);
    place("medium", o.fill[1], 0.26);
    place("small", o.fill[2], 0.3);
    const fresh = new Set(rooms.slice(n0));
    addCands((r) => fresh.has(r));
    for (let i = cands.length - 1; i >= 0; i--) if (cands[i].t === "shaft" && (fresh.has(cands[i].a) || fresh.has(cands[i].b))) cands.splice(i, 1);
    let climbs = 0;
    for (const pass of ["slope", "climb"])
      for (let it = 0, ok = true; ok && it < 20; it++) {
        ok = false;
        const root = find(0);
        for (const e of cands) {
          if (e.used || !(fresh.has(e.a) || fresh.has(e.b)) || (pass === "slope") !== (e.t === "slope")) continue;
          if (pass === "climb" && climbs >= 4) break;
          const ra = find(e.a.id) === root, rb = find(bId(e)) === root;
          if (ra === rb) continue;
          if (build(e)) ((e.used = 1), (ok = true), pass === "climb" && climbs++);
        }
      }
    // 못 붙은 채움 방은 바위로 되돌리고 목록에서 뺀다
    const root = find(0);
    for (const r of [...fresh]) {
      if (find(r.id) === root) continue;
      const ya = r.fy - Math.ceil(r.h * 1.4) - 6, yb = r.fy + 6;
      rect(r.x0 - 3, ya, r.x1 + 3, yb, 1);
      P.specReq = P.specReq.filter((q) => !(q.x0 >= r.x0 - 3 && q.x1 <= r.x1 + 3 && q.y0 >= ya && q.y1 <= yb));
      rooms.splice(rooms.indexOf(r), 1);
      for (let i = boxes.length - 1; i >= 0; i--) boxes[i].r === r && boxes.splice(i, 1);
      for (let i = cands.length - 1; i >= 0; i--) (cands[i].a === r || cands[i].b === r) && cands.splice(i, 1);
      globalThis.__dbg && console.log("fill removed", r.kind, r.x0 * 8, r.fy * 8);
    }
  }
  // 지름길: 위 방 바닥 구멍으로 아래 방에 떨어진다 (한쪽 길)
  for (let k = o.design ? 3 : 0, t = 0; k < 3 && t < 40; t++) {
    const u = R.pick(rooms), d = R.pick(rooms);
    if (u === d || !u.lv || !d.tops || u.fy >= d.top) continue;
    const a = Math.max(u.x0, d.x0) + 10, b = Math.min(u.x1, d.x1) - 10;
    if (b - a < 12) continue;
    const x = R.int(a, b), hw = R.int(3, 4), fu = u.fy - u.lv[x - u.x0], td = d.tops[x - d.x0];
    if (td - fu < 6 || td - fu > 70 || !rectRock(x - hw - 1, fu + 1, x + hw + 2, td - 1)) continue;
    for (let y = fu; y <= td; y++) for (let xx = x - hw; xx <= x + hw; xx++) air(xx, y);
    k++;
  }
  // 싱크홀: 풀밭 구멍 → 아래 방 (빛 구멍, 떨어지는 지름길)
  for (const s of o.sinks ?? []) {
    const r = rooms.find((q) => q.tops && s.x > q.x0 + 12 && s.x < q.x1 - 12 && q.top - s.y < 70);
    if (!r) continue;
    const yTop = s.y - 2, yBot = r.tops[s.x - r.x0] + 1, hw = R.int(3, 4);
    if (yBot <= yTop || !rectRock(s.x - hw - 2, s.y + 1, s.x + hw + 3, yBot - 1)) continue;
    const jl = walk(yBot - yTop + 4, 0, 1, 1, 3, 6), jr = walk(yBot - yTop + 4, 0, 1, 1, 3, 6);
    for (let y = yTop; y < yBot; y++) for (let x = s.x - hw - jl[y - yTop]; x <= s.x + hw + jr[y - yTop]; x++) air(x, y);
  }
  // 아직 끊긴 무리: 붙을 수 있는 길을 다시 찾아 (바깥과 이어진 무리에)
  for (let it = 0; it < 30; it++) {
    const root = find(0);
    let ok = false;
    for (const e of cands) {
      if (e.used) continue;
      const fa = find(e.a.id), fb = find(bId(e));
      if (fa === fb || (fa !== root && fb !== root)) continue;
      if (build(e)) {
        e.used = 1;
        ok = true;
        break;
      }
    }
    if (!ok) break;
  }

  if (globalThis.__dbg) {
    const comps = new Map();
    for (const r of rooms) comps.set(find(r.id), (comps.get(find(r.id)) ?? 0) + 1);
    const byT = {};
    for (const e of cands) if (e.used) byT[e.t] = (byT[e.t] ?? 0) + 1;
    console.log("loose", rooms.filter((r) => find(r.id) !== find(0)).map((r) => r.kind + "@" + r.x0 * 8 + "," + r.fy * 8).join(" "));
    console.log("shafts", shafts.length, shafts.map((q) => q.deg).join(","), "cave rooms", rooms.length, "comps", comps.size, "rootSize", comps.get(find(0)) ?? 0, "cands", cands.length, JSON.stringify(byT));
  }
  for (let it = 0; it < 24; it++) {
    const root = find(0), loose = rooms.filter((r) => find(r.id) !== root);
    if (!loose.length) break;
    let ok = false;
    for (const a of loose.sort(() => R() - 0.5).slice(0, 6)) {
      const bs = rooms.filter((r) => find(r.id) === root && Math.abs(r.fy - a.fy) >= 18 && Math.abs(r.fy - a.fy) <= 160 && Math.abs((r.x0 + r.x1) / 2 - (a.x0 + a.x1) / 2) < 420);
      bs.sort((p, q) => Math.abs((p.x0 + p.x1) / 2 - (a.x0 + a.x1) / 2) - Math.abs((q.x0 + q.x1) / 2 - (a.x0 + a.x1) / 2));
      for (const b of bs.slice(0, 4)) {
        const [u, d] = a.fy < b.fy ? [a, b] : [b, a];
        for (let t = 0; t < 10 && !ok; t++) {
          const lo = Math.min(a.x0, b.x0) - 120, hi = Math.max(a.x1, b.x1) + 120, xc = R.int(Math.max(30, lo), Math.min(lim - 30, hi));
          const snap = cell.slice(), nb = boxes.length, nl = later.length, np = par.length, ns = shafts.length;
          const sh = makeShaft(xc, u.fy - 1, d.fy + 1);
          if (sh && toShaft(u, sh) && toShaft(d, sh)) ok = true;
          else {
            cell.set(snap);
            boxes.length = nb;
            later.length = nl;
            par.length = np;
            shafts.length = ns;
          }
        }
        if (ok) break;
      }
      if (ok) break;
    }
    if (!ok) break;
  }
  for (const fn of later) fn();
  later.length = 0;

  // ── 방 역할 ──
  let nT = 0;
  const order = rooms.slice().sort(() => R() - 0.5);
  for (const r of order) {
    if (r.kind === "ruins" || r.door) continue;
    if (r.role) {
      tags.push({ x0: r.x0 * BLK, x1: r.x1 * BLK, y0: (r.top ?? r.fy - r.h) * BLK, y1: r.fy * BLK + 8, role: r.role });
      continue;
    }
    let role = "arena";
    if (r.peak || r.kind === "lake") role = "rest";
    else if (r.kind === "grand") role = "vista";
    else if (r.boss) role = "boss";
    else if (r.deg <= 1 && nT < 4 && r.kind !== "grand") ((role = "treasure"), nT++);
    else if (r.kind === "small" || R() < 0.3) role = "rest";
    tags.push({ x0: r.x0 * BLK, x1: r.x1 * BLK, y0: (r.top ?? r.fy - r.h) * BLK, y1: r.fy * BLK + 8, role });
  }
  P.roomTags = (P.roomTags ?? []).concat(tags);
  P.rooms = rooms;
  // 고치기에서 쓴다: 끊긴 두 곳 사이에 굴(또는 오르는 방)을 하나 더
  P.caveRoute = (xa, ya, xb, yb) => {
    const [x1, y1, x2, y2] = ya <= yb ? [xa, ya, xb, yb] : [xb, yb, xa, ya];
    if (Math.abs(x2 - x1) >= y2 - y1 + 4) tunnel(x1, y1, x2, y2);
    else {
      const sd = x2 >= x1 ? 1 : -1, W = 16;
      const xl = sd > 0 ? x1 + 4 : x1 - 4 - W, xr = xl + W;
      climbRoom(xl, xr, y1, y2, sd > 0 ? 0 : 1, (sd > 0 ? x2 >= xr : x2 > xl) ? (sd > 0 ? 1 : 0) : sd > 0 ? 0 : 1);
      tunnel(x1, y1, sd > 0 ? xl : xr - 1, y1);
      tunnel(x2 >= xr ? xr : xl - 1, y2, x2, y2);
      for (const fn of later) fn();
      later.length = 0;
    }
  };
}

// ── 하늘 ─────────────────────────────────────────────
// 산만 한 하늘섬(▲ 문): 꼭대기가 산 모양 — 양쪽 어깨(평평)에서 계단식으로 올라 정상 평지의 문. 밑은 거꾸로 선 산
// 큰 섬(쉼터·보물·전망)과 디딤돌 길: 돌·구름을 섞어 2~4개씩, 한쪽으로 비스듬히 오른다 (사다리처럼 쌓지 않는다)
// 길은 검사기와 같은 점프 크기로 놓는다: 한 번에 오름 ≤ 74px, 틈 44~92px, 뛰는 길(머리 자리)에 다른 것이 없게
// o: { sky: 하늘 구역, exits: [{x0, x1, t}] 하늘 구역 출입 섬 }
// 하늘섬 속: 동굴 방(둥근 천장)·폐허 방(네모 + 벽돌)·계단 굴·옆 입구. 좌표 px (구역 기준)
//   I = { kind: "cave"|"ruin", halls: [{x0,x1,F,h,role,kind,type}], pass: [[xa,fa,xb,fb,H]], mouths: [{side:"E"|"W", x, F}] }
//   돌려준다: 입구 [{side, e(섬 옆 x), F}]
// 네모난 섬 깨기 ① 윗면 낮은 둔덕 (가장자리·지킬 자리 keep [[x, 반폭]] 근처는 평평하게)
function hillOf(P, R, x0, x1, keep, A = 72) {
  const so = R() * 99, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2;
  return (x) => {
    const au = Math.abs(x - cx) / hw;
    let p = clamp((0.74 - au) / 0.14, 0, 1);
    for (const [k, r] of keep) p = Math.min(p, clamp((Math.abs(x - k) - r) / 80, 0, 1));
    if (p <= 0) return 0;
    const n = 0.5 + 0.5 * P.N.fbm1(x / 230 + so, 2);
    return -Math.round((A * Math.max(0, n * 1.7 - 0.55) * p) / BLK) * BLK;
  };
}
function innerNeed(I, T, x0, x1) {
  const need = [];
  for (const h of I?.halls ?? []) need.push([h.x0 - 24, h.x1 + 24, h.F - T + 64]);
  for (const [xa, fa, xb, fb] of I?.pass ?? []) need.push([Math.min(xa, xb) - 24, Math.max(xa, xb) + 24, Math.max(fa, fb) - T + 64]);
  for (const m of I?.mouths ?? []) need.push(m.side === "E" ? [m.x - 24, (m.edge ?? x1) + 8, m.F - T + 64] : [(m.edge ?? x0) - 8, m.x + 24, m.F - T + 64]);
  return (x, dep) => {
    for (const [a, b, d] of need) {
      const out = x < a ? a - x : x > b ? x - b : 0, v = d - out * 1.4;
      v > dep && (dep = v);
    }
    return dep;
  };
}
function skyInner(P, R, I, x0i, x1i, top, tags, topAt = null, bodyAt = null) {
  const sn = (v) => Math.round(v / BLK) * BLK, ruin = I.kind === "ruin", lo = x0i + 16, hi = x1i - 16;
  const box = (a, b, c, d) => cutShape(P, a - 4, b - 4, c + 4, d + 4, (px, py) => Math.min(px - a, c - px, py - b, d - py) + 0.5);
  const slab = (a, b, c, d) => addShape(P, a - 4, b - 4, c + 4, d + 4, (px, py) => Math.min(px - a, c - px, py - b, d - py) + 0.5);
  const wall = (a, b, c, d, m) => {
    const A = Math.max(a, lo), B = Math.min(c, hi);
    if (bodyAt) {
      // 파기 전 섬 바위 칸 [윗면, 밑면] 안에만: 하늘로 트인 출구 위·섬 옆 밖·입구 바깥엔 뒷벽이 없다
      for (let x = Math.floor(A / 8) * 8; x < B; x += 8) {
        const bc = bodyAt(x);
        if (!bc) continue;
        const xa = Math.max(A, x), xb = Math.min(B, x + 8), Y = Math.max(b, bc[0] + 16), Y1 = Math.min(d, bc[1] - 6);
        Y1 > Y && xb > xa && P.walls.push({ x0: xa, y0: Y, x1: xb, y1: Y1, m });
      }
      return;
    }
    if (!topAt) {
      const Y = Math.max(b, top + 16);
      B > A && d > Y && P.walls.push({ x0: A, y0: Y, x1: B, y1: d, m });
      return;
    }
    // 턱 섬: 32px 칸마다 그 자리 윗면 아래만
    for (let x = A; x < B; x += 32) {
      const xe = Math.min(B, x + 32), Y = Math.max(b, Math.max(topAt(x), topAt(xe - 1)) + 16);
      d > Y && P.walls.push({ x0: x, y0: Y, x1: xe, y1: d, m });
    }
  };
  const brick = (a, b, c, d) => P.mats.push({ x0: a - 24, y0: b - 24, x1: c + 24, y1: d + 24, m: "brick" });
  // 방 (뒷벽이 먼저 놓은 것이 이기므로 기둥 → 벽 순서)
  for (const h of I.halls ?? []) {
    const a = sn(h.x0), b = sn(h.x1), F = sn(h.F), H = h.h, cx = (a + b) / 2, hw = (b - a) / 2, so = R() * 99;
    if (ruin) {
      box(a, F - H, b, F);
      if (h.type !== "vault") for (let x = a + 40; x < b - 30; x += 64) (wall(x, F - H + 20, x + 16, F, "stem"), wall(x - 8, F - H + 12, x + 24, F - H + 20, "stem"));
      wall(a, F - H, b, F, h.type === "vault" ? "wood" : "brick");
      brick(a, F - H, b, F);
      // 천장 받침돌
      for (let x = a + 40; x < b - 30; x += 64) (slab(x - 16, F - H, x + 32, F - H + 8), slab(x - 8, F - H + 8, x + 24, F - H + 16));
      if (h.type === "sanctum") {
        slab(cx - 176, F - 16, cx + 176, F);
        slab(cx - 112, F - 32, cx + 112, F - 16);
        slab(cx - 56, F - 48, cx + 56, F - 32);
        tags.push({ x0: cx - 56, x1: cx + 56, y0: F - 220, y1: F - 40, role: "treasure", big: 1 });
      }
      if (h.type === "vault") for (const u of b - a > 300 ? [0.3, 0.7] : []) slab(sn(a + (b - a) * u) - 24, F - 16, sn(a + (b - a) * u) + 24, F);
    } else {
      const cl = (x) => {
        const u = (x - cx) / hw, e = Math.max(0, 1 - u * u);
        return F - H * (0.5 + 0.5 * Math.sqrt(e)) * (0.88 + 0.24 * (0.5 + 0.5 * P.N.fbm1(x / 44 + so, 3)));
      };
      cutShape(P, a - 4, F - H * 1.2 - 8, b + 4, F + 4, (px, py) => Math.min(F - py, py - cl(px), px - a, b - px) + 0.5);
      wall(a, F - H * 1.2, b, F, "rock");
      if (h.kind === "pool") {
        const pw = Math.min(208, (b - a) * 0.42), xa = sn(cx - pw / 2), xb = sn(cx + pw / 2);
        box(xa, F - 8, xb, F + 48);
        spec(P, xa, F + 8, xb, F + 48, "water");
      }
      if (h.kind === "pillar") for (let x = a + 56; x < b - 40; x += 72) wall(x, F - H, x + 20, F, "stem");
    }
    // 함정 자리 (던전 가시와 같은 방식)
    if (h.trap) (P.pads ??= []).push({ xa: sn(h.trap[0]), xb: sn(h.trap[1]), y: F, dungeon: 1 });
    h.role && h.type !== "sanctum" && tags.push({ x0: a + 24, x1: b - 24, y0: F - H, y1: F + 24, role: h.role });
    h.type === "sanctum" && tags.push({ x0: a + 24, x1: b - 24, y0: F - H, y1: F + 24, role: "arena" });
  }
  // 계단 굴: 단 높이 ≤48, 단 폭 = 거리/(단 수+1)
  for (const [xa, fa0, xb, fb0, H = 136] of I.pass ?? []) {
    // 윗면으로 나가는 계단: 위 끝 위를 덮는 얇은 바위가 남지 않게 위쪽을 넓게 튼다
    if (!ruin && fb0 <= (topAt ? topAt(xb) : top) + 8) {
      const dir = Math.sign(xb - xa), span = Math.abs(xb - xa) * 0.45;
      cutShape(P, Math.min(xb, xb - dir * span) - 4, fb0 - 200, Math.max(xb, xb - dir * span) + 4, fb0 + 40, (px, py) => {
        const t = clamp((xb - px) * dir / span, 0, 1);
        return Math.min(fb0 + t * (fb0 - fa0) * 0.45 - 40 - py, py - (fb0 - 200)) + 0.5;
      });
    }
    const fa = sn(fa0), fb = sn(fb0), rise = fb - fa, k = Math.max(1, Math.ceil(Math.abs(rise) / 48)), a = Math.min(xa, xb), b = Math.max(xa, xb), so = R() * 99;
    // 단 경계: 유적은 같은 폭, 자연 굴은 폭을 섞고(0.7~1.3) 모서리를 비스듬히 깎는다 (바위 턱)
    const avg = Math.abs(xb - xa) / (k + 1), rough = !ruin && avg >= 56;
    const wts = Array.from({ length: k + 1 }, () => (rough ? 0.8 + R() * 0.4 : 1)), tot = wts.reduce((p, q) => p + q, 0);
    const bnd = [0];
    for (const v of wts) bnd.push(bnd[bnd.length - 1] + v / tot);
    const lev = (i) => fa + (rise * i) / k;
    const fl = (x) => {
      const t = clamp((x - xa) / (xb - xa || 1), 0, 0.9999);
      let i = 0;
      while (i < k && t >= bnd[i + 1]) i++;
      if (!ruin && i < k) {
        // 단의 뒤쪽 55%는 다음 단까지 부드러운 비탈 (네모난 계단 대신 바위 비탈 턱)
        const f = (t - bnd[i]) / (bnd[i + 1] - bnd[i]), rr = 0.55;
        if (f > 1 - rr) {
          const u = (f - (1 - rr)) / rr;
          return lev(i) + (lev(i + 1) - lev(i)) * u * u * (3 - 2 * u);
        }
      }
      return sn(lev(i));
    };
    const cl = (x) => fl(x) - H - (ruin ? 0 : 12 * (0.5 + 0.5 * P.N.fbm1(x / 30 + so, 2)));
    cutShape(P, a - 4, Math.min(fa, fb) - H - 28, b + 4, Math.max(fa, fb) + 4, (px, py) => Math.min(fl(px) - py, py - cl(px), px - a, b - px) + 0.5);
    wall(a, Math.min(fa, fb) - H - 16, b, Math.max(fa, fb), ruin ? "brick" : "rock");
    // 벽돌은 단마다 굴 둘레만
    if (ruin) for (let i = 0; i <= k; i++) {
      const ta = xa + ((xb - xa) * i) / (k + 1), tb = xa + ((xb - xa) * (i + 1)) / (k + 1), fy = sn(fa + (rise * i) / k);
      brick(Math.min(ta, tb), fy - H, Math.max(ta, tb), fy);
    }
  }
  // 떨어지는 구멍 [x0, x1, 위 바닥, 아래 천장]
  for (const [a, b, y0, y1] of I.drops ?? []) (box(a, y0 - 8, b, y1 + 28), wall(a, y0, b, y1, ruin ? "brick" : "rock"), ruin && brick(a, y0, b, y1));
  // 옆 입구: 방 끝에서 섬 옆면 밖까지 곧은 굴
  const out = [];
  for (const m of I.mouths ?? []) {
    const F = sn(m.F), e = m.edge ?? (m.side === "E" ? x1i : x0i), a = m.side === "E" ? sn(m.x) : e - 64, b = m.side === "E" ? e + 64 : sn(m.x);
    if (ruin) box(a, F - 144, b, F);
    else {
      const cxm = (a + b) / 2, hx = (b - a) / 2, cym = F - 72, rr = 44;
      cutShape(P, a - 4, F - 152, b + 4, F + 4, (px, py) => {
        const qx = Math.abs(px - cxm) - (hx - rr), qy = Math.abs(py - cym) - (72 - rr);
        const o2 = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
        return py > F - 30 ? Math.min(F - py, hx - Math.abs(px - cxm)) + 0.5 : -o2 + 0.5;
      });
      // 바깥쪽 입구는 천장이 위로 벌어진다 (네모난 구멍 대신 동굴 어귀)
      const eo = m.side === "E" ? e : e, so2 = R() * 99;
      cutShape(P, eo - 140, F - 240, eo + 140, F - 100, (px, py) => {
        const d = Math.abs(px - eo), fl2 = F - 140 - 70 * clamp(1 - d / 130, 0, 1) ** 1.5 - 10 * P.N.fbm1(px / 24 + so2, 2);
        return Math.min(py - fl2, F - 100 - py, (m.side === "E" ? px - (e - 130) : e + 130 - px)) + 0.5;
      });
    }
    // 뒷벽은 입구가 뚫린 벽면까지만 (밖으로 삐져나오면 곧은 끝이 보인다)
    wall(m.side === "E" ? a : Math.max(a, e), F - 144, m.side === "E" ? Math.min(b, e) : b, F, ruin ? "brick" : "rock");
    ruin && brick(a, F - 144, b, F);
    out.push({ side: m.side, e, F });
  }
  return out;
}
function skyWorld(P, groundAt, style, o = {}) {
  const R = rng(P.seed ^ 0x51ca7e), { WP, arenaFrom } = P;
  const lim = Math.min(WP, arenaFrom) - 40;
  const sn = (v) => Math.round(v / BLK) * BLK;
  const st2 = style === "spire" ? "rock" : style;
  const objs = [], plats = [], tags = [];
  const hitB = (x0, x1, y0, y1, ex, cors = true) => {
    for (const b of objs) {
      if (ex && (ex.includes(b) || (b.of && ex.includes(b.of)))) continue;
      if (!cors && b.cor) continue;
      if (x0 < b.x1 && x1 > b.x0 && y0 < b.y1 && y1 > b.y0) return true;
    }
    return false;
  };
  const gAt = (x) => groundAt(clamp(x, 0, WP - 1));
  const gHit = (x0, x1, y1) => {
    for (let x = x0; x < x1; x += 16) if (gAt(x) < y1) return true;
    return gAt(x1) < y1;
  };
  const edge = (A, s) => (A.edgeAt ? A.edgeAt(s) : { x: s > 0 ? A.x1 - 8 : A.x0 + 8, y: A.top + (A.rim ?? 16) });
  // total을 m개로 (각 lo~hi)
  const part = (total, m, lo, hi) => {
    if (m <= 0) return [];
    if (total < lo * m - 0.5 || total > hi * m + 0.5) return null;
    const v = Array.from({ length: m }, () => R.range(lo, hi));
    for (let it = 0; it < 24; it++) {
      const diff = total - v.reduce((p, q) => p + q, 0);
      if (Math.abs(diff) < 0.5) break;
      for (let i = 0; i < m; i++) v[i] = clamp(v[i] + diff / m, lo, hi);
    }
    return Math.abs(total - v.reduce((p, q) => p + q, 0)) < 2 ? v : null;
  };
  // 디딤돌 길 계획: A 가장자리(d 쪽) → B 가장자리(-d 쪽)
  const HR = o.design ? 92 : 72, HA = o.design ? 80 : 70;
  const stonePlan = (A, B, d, maxN = 4) => {
    const a = edge(A, d), b = edge(B, -d), ends = [A.obj, B.obj];
    const span = (b.x - a.x) * d, rise = a.y - b.y;
    if (span < 44) return null;
    for (let n = Math.max(0, Math.ceil(Math.abs(rise) / HA) - 1); n <= maxN; n++) {
      // 돌 폭 w(52~116) 중 발 디딜 거리 w-8, 틈 g(44~92): span = Σg + Σ(w-8)
      const loW = Math.max(44 * n, span - 92 * (n + 1)), hiW = Math.min(108 * n, span - 44 * (n + 1));
      if (n === 0 ? span > 92 || Math.abs(rise) > HR : loW > hiW) continue;
      for (let tr = 0; tr < (o.design ? 20 : 8); tr++) {
        const ws = n ? part(R.range(loW, hiW), n, 44, 108) : [];
        if (!ws) continue;
        const gs = part(span - ws.reduce((p, q) => p + q, 0), n + 1, 44, 92);
        if (!gs) continue;
        const rs = Array.from({ length: n + 1 }, () => rise / (n + 1));
        for (let i = 0; i < n; i++) {
          const j = R.range(-12, 12);
          rs[i] += j;
          rs[i + 1] -= j;
        }
        if (rs.some((v) => v > HR || v < -HR)) continue;
        const st = [], cors = [];
        let ex = a.x, ey = a.y, bad = false, nCloud = 0;
        for (let i = 0; i <= n && !bad; i++) {
          const lx = ex + d * gs[i], ly = i < n ? sn(ey - rs[i]) : b.y;
          if (Math.abs(ey - ly) > HR + 4) bad = true;
          const cor = { x0: Math.min(ex, lx) + 2, x1: Math.max(ex, lx) - 2, y0: Math.min(ey, ly) - 100, y1: Math.max(ey, ly) - 4, cor: 1 };
          const W = globalThis.__why;
          if (bad || hitB(cor.x0, cor.x1, cor.y0, cor.y1, ends, false)) ((bad = true), W && (W.cor = (W.cor ?? 0) + 1));
          else if (!(i === 0 && A.ground) && !(i === n && B.ground) && gHit(cor.x0, cor.x1, cor.y1 + 8)) ((bad = true), W && (W.corG = (W.corG ?? 0) + 1));
          if (bad) break;
          cors.push(cor);
          if (i < n) {
            const low = gAt(lx) - (ey - rs[i]) < 110, w = ws[i] + 8, cloud = low || (nCloud < 2 && R() < 0.3);
            nCloud = cloud ? nCloud + 1 : 0;
            const t = cloud ? 16 : 32, dep = cloud ? 16 : o.design ? 56 : 40;
            const s = { x0: d > 0 ? lx : lx - w, x1: d > 0 ? lx + w : lx, y: ly, t, cloud, dep };
            let lowStep = false;
            if (o.design) {
              let gmin = 1e9, gmax = -1e9;
              for (let xx = s.x0 - 40; xx <= s.x1 + 40; xx += 8) {
                const g = gAt(xx);
                g < gmin && (gmin = g);
                g > gmax && (gmax = g);
              }
              lowStep = gmax - gmin > 20 && gmax - (s.y + dep) < 108;
            }
            // 같은 섬에서 출발·도착하는 다른 디딤돌 길의 점프 공간(cor)은 피하지 않는다 (한 섬 같은 쪽 끝에서 위아래로 길이 갈라질 때)
            // 같은 섬에서 갈라지는 다른 디딤돌 길의 점프 공간(cor)은 머리 위 여유를 70px까지만 본다 (100px 다 보면 길이 안 지어지고, 안 보면 머리가 막힌다)
            const shared = (b) => b.cor && b.ends && (b.ends.includes(ends[0]) || b.ends.includes(ends[1]));
            const hitS = (x0, x1, y0, y1) => objs.some((b) => !(ends.includes(b) || (b.of && ends.includes(b.of))) && x0 < b.x1 && x1 > b.x0 && y0 < b.y1 && y1 > (shared(b) ? b.y0 + 30 : b.y0));
            if (lowStep || hitS(s.x0 - 6, s.x1 + 6, s.y - 4, s.y + dep) || gHit(s.x0 - 8, s.x1 + 8, s.y + dep + 30)) {
              const W = globalThis.__why;
              W && (W[lowStep ? "low" : gHit(s.x0 - 8, s.x1 + 8, s.y + dep + 30) ? "stG" : "st"] = (W[lowStep ? "low" : gHit(s.x0 - 8, s.x1 + 8, s.y + dep + 30) ? "stG" : "st"] ?? 0) + 1);
              bad = true;
              break;
            }
            st.push(s);
            ex = d > 0 ? s.x1 - 8 : s.x0 + 8;
            ey = ly;
          }
        }
        if (!bad) for (const c of cors) c.ends = ends;
        if (!bad) return { st, cors, hops: cors.map((c, i) => ({ i, from: i === 0 ? a : { x: d > 0 ? st[i - 1].x1 - 8 : st[i - 1].x0 + 8, y: st[i - 1].y }, to: i < st.length ? { x: d > 0 ? st[i].x0 + 8 : st[i].x1 - 8, y: st[i].y } : b })) };
      }
    }
    return null;
  };
  const commit = (pl) => {
    (P.skyHops ??= []).push(...(pl.hops ?? []));
    for (const s of pl.st) {
      if (s.cloud) spec(P, s.x0, s.y, s.x1, s.y + 16, "cloud");
      else {
        // 바위 디딤돌: 윗면 두 블록 두께 판 + 아래 작은 덩이 (블록 맞추기에서 사라지지 않게)
        const sx0 = Math.round(s.x0 / BLK) * BLK, sx1 = Math.round(s.x1 / BLK) * BLK, y0 = s.y;
        const box = (a, b, c, d) => addShape(P, a - 4, b - 4, c + 4, d + 4, (px, py) => Math.min(px - a, c - px, py - b, d - py) + 0.5);
        box(sx0, y0, sx1, y0 + 16);
        if (o.design) {
          const lump = R.range(16, 34), mid = (sx0 + sx1) / 2 + R.range(-0.15, 0.15) * (sx1 - sx0), hw = (sx1 - sx0) / 2;
          addShape(P, sx0 - 4, y0, sx1 + 4, y0 + 20 + lump, (px, py) => {
            const u = (px - mid) / hw, e = 1 - u * u;
            return Math.min(px - sx0, sx1 - px, py - y0, y0 + 16 + (e > 0 ? lump * Math.pow(e, 0.8) : 0) - py) + 0.5;
          });
        } else {
          const q = Math.round(((sx1 - sx0) * R.range(0.18, 0.32)) / BLK) * BLK;
          sx1 - sx0 - 2 * q >= 16 && box(sx0 + q, y0 + 16, sx1 - q, y0 + 24 + (R() < 0.5 ? 8 : 0));
        }
      }
      objs.push({ x0: s.x0 - 4, x1: s.x1 + 4, y0: s.y - 2, y1: s.y + s.dep });
    }
    for (const c of pl.cors) objs.push(c);
  };
  const reach = (A, B, maxN = 4) => {
    const ds = [];
    edge(A, 1).x + 40 < edge(B, -1).x && ds.push(1);
    edge(A, -1).x - 40 > edge(B, 1).x && ds.push(-1);
    for (const d of ds) {
      const pl = stonePlan(A, B, d, maxN);
      if (pl) return pl;
    }
    return null;
  };
  // 큰 섬 (윗면은 평평하거나 한 단 솟은 곳이 있다)
  const isle = (cx, top, w, t, role, shape) => {
    const tiers = w > 520 && R() < 0.6 ? [(() => { const a = R.range(-0.6, 0.2); return { u0: a, u1: a + R.range(0.25, 0.45), off: -R.pick([24, 32, 40]) }; })()] : null;
    island(P, cx, top, w, t, st2, { sub: R() < 0.5, lobes: clamp(Math.round(w / 220), 1, 5), shape: shape ?? R.pick(["plateau", "plateau", "mesa", "twin"]), tiers });
    const I = { x0: cx - w / 2, x1: cx + w / 2, top, rim: 16, t };
    I.obj = { x0: I.x0 - 8, x1: I.x1 + 8, y0: top - 48, y1: top + t * 1.3 + 40 };
    objs.push(I.obj);
    plats.push(I);
    role && tags.push({ x0: I.x0 + 40, x1: I.x1 - 40, y0: top - 160, y1: top + 24, role });
    return I;
  };
  const isleBox = (cx, top, w, t, m = 30) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, y1 = top + t * 1.3 + 40;
    return { ok: x0 > 120 && x1 < lim - 40 && !hitB(x0 - m, x1 + m, top - 140, y1 + m) && !gHit(x0 - m, x1 + m, y1 + 60), x0, x1, y1 };
  };
  // 땅 발판 (평평한 곳에서만 출발)
  const groundPlat = (x, w = 120) => {
    if (x - w / 2 < 80 || x + w / 2 > lim - 40) return null;
    const y = gAt(x);
    for (const dx of [-w / 2, -w / 4, w / 4, w / 2]) if (Math.abs(gAt(x + dx) - y) > 10) return null;
    return { x0: x - w / 2, x1: x + w / 2, top: y, ground: 1, obj: null, edgeAt: (s) => { const xx = s > 0 ? x + w / 2 - 8 : x - w / 2 + 8; return { x: xx, y: gAt(xx) }; } };
  };

  // 하늘 구역: 출입 섬
  const ex = (o.exits ?? []).map((E) => {
    const top = gAt((E.x0 + E.x1) / 2);
    const I = { x0: E.x0, x1: E.x1, top, rim: 0, edgeAt: (s) => { const xx = s > 0 ? E.x1 - 10 : E.x0 + 10; return { x: xx, y: gAt(xx) + 8 }; } };
    I.obj = { x0: E.x0 - 8, x1: E.x1 + 8, y0: top - 40, y1: top + (E.t ?? 200) * 1.4 + 60 };
    objs.push(I.obj);
    plats.push(I);
    return I;
  });

  // ── ▲ 문: 산만 한 하늘섬 ──
  let G = null;
  if (P.isZone && P.upX >= 0) {
    const peakY = sn(o.design?.peakY ?? (o.sky ? R.range(2100, 2450) : R.range(2250, 2550)));
    const gw = sn(o.design?.gate?.w ?? R.range(1700, 2300));
    const cx = clamp(o.design?.gate?.cx ?? P.upX + R.range(-220, 220), gw / 2 + 160, lim - gw / 2 - 120);
    const dX = clamp(P.upX, cx - gw * 0.22, cx + gw * 0.22);
    const xa = cx - gw / 2, xb = cx + gw / 2;
    const pl = R.range(96, 150), shH = o.design?.gate?.sh ?? R.range(220, 330), shW = R.range(170, 260), tS = o.design?.gate?.tS ?? R.range(620, 860);
    const lv = [peakY];
    for (let y = peakY; y < peakY + shH + 80; ) lv.push((y += R.pick([24, 32, 40, 48])));
    const quant = (v) => {
      let k = 0;
      while (k < lv.length - 2 && lv[k + 1] <= v) k++;
      const a2 = lv[k], b2 = lv[k + 1], f = clamp((v - a2) / (b2 - a2), 0, 1);
      return a2 + (b2 - a2) * smooth(smooth(f));
    };
    const flat = o.design?.gate?.flat;
    const gKeep = [[dX, 220]];
    for (const [xa, fa, xb, fb] of o.design?.gate?.inner?.pass ?? []) (fa <= peakY && gKeep.push([xa, 110]), fb <= peakY && gKeep.push([xb, 110]));
    const gHill = flat ? hillOf(P, R, xa, xb, gKeep, 80) : null;
    const topFn = (x) => {
      if (flat) {
        const au = Math.abs(x - cx) / (gw / 2);
        return peakY + gHill(x) + (au > 0.88 ? Math.round((40 * ((au - 0.88) / 0.12) ** 2) / BLK) * BLK : 0);
      }
      const L = x < dX ? dX - xa : xb - dX, dd = Math.abs(x - dX);
      if (dd <= pl) return peakY;
      return quant(peakY + shH * Math.pow(clamp((dd - pl) / Math.max(40, L - pl - shW), 0, 1), 0.9));
    };
    const lobes = Array.from({ length: R.int(2, 4) }, () => ({ u: R.range(-0.55, 0.55), s: R.range(0.12, 0.26), d: R.range(90, 240) }));
    const gNeed = o.design?.gate?.inner ? innerNeed(o.design.gate.inner, peakY, xa, xb) : null;
    const so = R() * 99;
    const botFn = (x) => {
      const u = (x - cx) / (gw / 2);
      if (u <= -1 || u >= 1) return topFn(x) + 8;
      const e = 1 - u * u;
      let dep = 40 + (tS - 40) * Math.pow(e, o.design?.gate?.belly ?? 1.6);
      for (const Lb of lobes) {
        const v = (u - Lb.u) / Lb.s, q = 1 - v * v;
        if (q > 0) dep += Lb.d * q * q * e;
      }
      dep *= 0.88 + 0.24 * (0.5 + 0.5 * P.N.fbm1(x / 60 + so, 3));
      return topFn(x) + (gNeed ? gNeed(x, dep) : dep);
    };
    island(P, cx, peakY, gw, tS, st2, { topFn, botFn, sub: false, lobes: 0 });
    o.design?.gate?.mat && P.mats.push({ x0: xa - 16, y0: peakY - 80, x1: xb + 16, y1: peakY + tS * 1.6 + 60, m: o.design.gate.mat });
    G = { x0: xa, x1: xb, top: peakY, rim: 0, gate: 1, topAt: topFn };
    const gBody = new Map();
    if (o.design?.gate?.inner)
      for (let xx = Math.floor(xa / 8) * 8; xx < xb; xx += 8) {
        let yt = -1, yb = -1;
        for (let yy = peakY - 140; yy < peakY + tS * 2.4; yy += 4) {
          const sd = P.F.solid(xx + 4, yy);
          if (sd && yt < 0) yt = yy;
          if (yt >= 0 && !sd) ((yb = yy), (yy = 1e9));
        }
        yt >= 0 && gBody.set(xx, [yt, yb < 0 ? peakY + tS * 2.4 : yb]);
      }
    G.mouths = o.design?.gate?.inner ? skyInner(P, R, o.design.gate.inner, xa, xb, peakY, tags, null, (x) => gBody.get(Math.floor(x / 8) * 8) ?? null) : [];
    G.edgeAt = (s) => {
      const x = s > 0 ? xb - 12 : xa + 12;
      return { x, y: topFn(x) };
    };
    G.obj = { x0: xa - 8, x1: xb + 8, y0: peakY - 96, y1: peakY + shH + 60 };
    objs.push(G.obj);
    for (let x = xa; x < xb; x += 96) {
      let yb = 0;
      for (let xx = x; xx <= Math.min(xb, x + 96); xx += 8) yb = Math.max(yb, botFn(xx));
      objs.push({ x0: x - 4, x1: Math.min(xb, x + 96) + 4, y0: peakY, y1: yb + 24, of: G.obj });
    }
    plats.push(G);
    P.peak = { x: Math.round((dX - 8) / TS) * TS + 8, y: peakY };
    tags.push({ x0: dX - pl, x1: dX + pl, y0: peakY - 200, y1: peakY + 8, role: "rest" });
  }

  // 아래 발판 A에서 위 발판 B로: 바로 못 가면 큰 섬을 하나씩 놓으며 오른다 (B 바깥쪽으로 다가간다)
  const ascend = (A, B, maxSteps = 9) => {
    let cur = A;
    // 다가갈 쪽은 처음에 정한다 (이리저리 떠돌지 않게)
    const mid = (B.x0 + B.x1) / 2, toR = (A.x0 + A.x1) / 2 > mid;
    const tx = toR ? B.x1 + R.range(260, 520) : B.x0 - R.range(260, 520);
    for (let step = 0; step < maxSteps; step++) {
      const dpl = reach(cur, B, 6);
      if (dpl) return commit(dpl), true;
      const ccx = (cur.x0 + cur.x1) / 2, near = cur.top - edge(B, toR ? 1 : -1).y < 460;
      let best = null, bs = -1e9;
      const why = { y: 0, dir: 0, box: 0, reach: 0 };
      for (let t = 0; t < 90; t++) {
        const ey = edge(B, toR ? 1 : -1).y;
        const yW = sn(cur.top - ey > 380 ? cur.top - R.range(200, 340) : Math.min(cur.top + 60, ey + R.range(60, 260)));
        if (yW <= ey + 40) {
          why.y++;
          continue;
        }
        const w = sn(R.range(320, 700)), tt = R.range(90, 200), d = R() < 0.5 ? 1 : -1, sp = R.range(160, 760);
        const e = edge(cur, d), nearX = e.x + d * sp, cx = d > 0 ? nearX + w / 2 - 8 : nearX - w / 2 + 8;
        if (Math.abs(cx - tx) > Math.max(Math.abs(ccx - tx) + 150, 700) || (yW > cur.top - 70 && Math.abs(cx - tx) > Math.abs(ccx - tx) - 120)) {
          why.dir++;
          continue;
        }
        const bx = isleBox(cx, yW, w, tt);
        if (!bx.ok) {
          why.box++;
          continue;
        }
        const W = { x0: bx.x0, x1: bx.x1, top: yW, rim: 16, t: tt };
        W.obj = { x0: W.x0 - 8, x1: W.x1 + 8, y0: yW - 48, y1: bx.y1 };
        objs.push(W.obj);
        const pl = reach(cur, W, 4);
        objs.pop();
        if (!pl) {
          why.reach++;
          continue;
        }
        const sc = cur.top - yW - Math.abs(cx - tx) * (near ? 1.6 : 0.7) + R() * 60;
        if (sc > bs) ((bs = sc), (best = { W, pl }));
      }
      if (!best) {
        globalThis.__sky && console.log("ascend stuck at", Math.round((cur.x0 + cur.x1) / 2), Math.round(cur.top), "step", step, JSON.stringify(why), "tx", Math.round(tx));
        return false;
      }
      commit(best.pl);
      cur = isle((best.W.x0 + best.W.x1) / 2, best.W.top, best.W.x1 - best.W.x0, best.W.t, R() < 0.5 ? "rest" : "arena");
      cur.linked = 1;
      globalThis.__sky && console.log("  waypoint", Math.round((cur.x0 + cur.x1) / 2), Math.round(cur.top));
    }
    return false;
  };

  // 하늘 구역: 왼쪽 출입 섬 → 오른쪽 출입 섬 (큰 섬을 건너며)
  if (o.sky && ex.length >= 2) {
    let cur = ex[0];
    const goal = ex[ex.length - 1];
    for (let step = 0; step < 14; step++) {
      const dpl = reach(cur, goal, 5);
      if (dpl) {
        commit(dpl);
        break;
      }
      let best = null, bs = -1e9;
      for (let t = 0; t < 90; t++) {
        const w = sn(R.range(420, 980)), tt = R.range(140, 300), sp = R.range(380, 760);
        const yW = sn(clamp(cur.top + R.range(-200, 160), 4150, 4950));
        const e = edge(cur, 1), cx = e.x + sp + w / 2 - 8;
        if (cx + w / 2 > edge(goal, -1).x - 60) continue;
        const bx = isleBox(cx, yW, w, tt);
        if (!bx.ok) continue;
        const W = { x0: bx.x0, x1: bx.x1, top: yW, rim: 16, t: tt };
        W.obj = { x0: W.x0 - 8, x1: W.x1 + 8, y0: yW - 48, y1: bx.y1 };
        objs.push(W.obj);
        const pl = reach(cur, W, 5);
        objs.pop();
        if (!pl) continue;
        const sc = cx + R() * 200;
        if (sc > bs) ((bs = sc), (best = { W, pl }));
      }
      if (!best) break;
      commit(best.pl);
      cur = isle((best.W.x0 + best.W.x1) / 2, best.W.top, best.W.x1 - best.W.x0, best.W.t, step % 2 ? "arena" : "rest");
    }
  }

  // 설계 섬: 정한 자리·모양·역할. 길은 설계도 links 순서대로 (디딤돌은 모든 섬을 먼저 놓은 뒤에 — 섬을 피해 놓인다)
  //   턱 섬(step): 한쪽이 dy 높다. 낮은 쪽 끝으로 들어와 턱을 올라, 높은 쪽 끝(턱 위)에서 낮은 쪽 위로 디딤돌을 띄워 되돌아 오른다
  if (o.design) {
    const D = o.design, byId = new Map(), log = (...a) => globalThis.__sky && console.log(...a);
    const shapeDep = (q, x0, w, t) => {
      const sh = q.shape ?? "chunk", so = R() * 99, hw = w / 2, cx = x0 + hw;
      const lobes = [];
      if (sh === "twin") for (const u of [-0.42, 0.42]) lobes.push({ u: u + R.range(-0.06, 0.06), s: R.range(0.26, 0.34), d: t * R.range(0.55, 0.7) });
      else if (sh === "lumpy") for (const u of [-0.55, -0.1, 0.4].map((v) => v + R.range(-0.08, 0.08))) lobes.push({ u, s: R.range(0.14, 0.22), d: t * R.range(0.35, 0.6) });
      else if (sh !== "block") for (let k = 0, n = sh === "spire" ? 1 : R.int(1, 2); k < n; k++) lobes.push({ u: R.range(-0.4, 0.4), s: R.range(0.2, 0.34), d: t * (sh === "spire" ? R.range(0.06, 0.12) : R.range(0.12, 0.24)) });
      // 큰 덩어리(block): 섬마다 밑 모양을 다르게 (form) — 옆은 둥글게 줄어든다. 속 굴·방 밑에는 늘 바위가 남게 (need)
      let form = null, need = null;
      if (sh === "block") {
        const fm = q.form ?? R.pick(["bowl", "cone", "keel", "tiers", "roots"]);
        form = { fm, a: fm === "cone" ? 0.12 : fm === "bowl" ? 0.3 : 0.2, p: fm === "cone" ? 1.4 : fm === "bowl" ? 0.45 : 0.8, sk: fm === "keel" ? R.pick([-1, 1]) * R.range(0.3, 0.45) : 0 };
        if (fm === "roots") for (let k = 0, n = R.int(4, 6); k < n; k++) lobes.push({ u: -0.75 + (1.5 * (k + R.range(0.2, 0.8))) / n, s: R.range(0.06, 0.11), d: t * R.range(0.25, 0.55) });
        else if (fm === "keel") lobes.push({ u: form.sk, s: R.range(0.3, 0.4), d: t * R.range(0.35, 0.5) });
        else lobes.push({ u: R.range(-0.3, 0.3), s: R.range(0.22, 0.32), d: t * R.range(0.15, 0.3) });
      }
      return (x) => {
        const u = (x - cx) / hw;
        if (u <= -1 || u >= 1) return 8;
        const e = 1 - u * u;
        let dep = form ? t * (form.a + (1 - form.a) * Math.pow(Math.max(0, 1 - ((u - form.sk * 0.5) / (1 + Math.abs(form.sk) * 0.5)) ** 2), form.p)) : sh === "spire" ? t * (0.16 + 0.84 * Math.pow(e, 2.2)) : sh === "slab" ? t * (0.34 + 0.4 * Math.pow(e, 0.45)) : sh === "lumpy" ? t * (0.2 + 0.3 * e) : sh === "tower" ? t * (0.42 + 0.58 * Math.pow(e, 0.5)) : sh === "twin" ? t * (0.2 + 0.22 * e) : t * (0.22 + 0.62 * Math.pow(e, 0.8));
        for (const L of lobes) {
          const v = (u - L.u) / L.s, qq = 1 - v * v;
          if (qq > 0) dep += L.d * qq * qq * Math.sqrt(e);
        }
        if (form?.fm === "tiers") dep = Math.round(dep / 64) * 64 + 16 * P.N.fbm1(x / 30 + so, 2);
        dep = dep * (0.92 + 0.16 * (0.5 + 0.5 * P.N.fbm1(x / 46 + so, 3))) + 3 * P.N.n1(x / 7 + so);
        // 속 굴 밑 받침: 바깥으로 갈수록 비스듬히 줄어든다
        return dep;
      };
    };
    // 섬 하나: 낮은 쪽(lo)·높은 쪽(hi) 발판, 충돌 상자는 48px 조각마다 실제 밑면까지
    for (const q of D.isles) {
      const w = q.w, t = q.t, x0 = q.cx - w / 2, x1 = q.cx + w / 2, top = sn(q.top);
      const st = q.step, rz = st ? sn(x0 + w * st.at) : null, hiTop = st ? top - st.dy : top;
      const ur = st ? (rz - q.cx) / (w / 2) : 0;
      const tiers = st ? [st.hi === "R" ? { u0: ur, u1: 2, off: -st.dy } : { u0: -2, u1: ur, off: -st.dy }] : null;
      const dep = shapeDep(q, x0, w, t);
      const bx = isleBox(q.cx, hiTop, w, t, 20);
      bx.ok || log("isle box warn", q.id, Math.round(q.cx), top);
      const keep = [[rz ?? -1e9, 120]];
      for (const [xa, fa, xb, fb] of q.inner?.pass ?? []) (fa <= top && keep.push([xa, 110]), fb <= top && keep.push([xb, 110]));
      const hill0 = q.shape === "block" ? hillOf(P, R, x0, x1, keep) : null;
      const riser = q.shape === "block" && st && st.dy > 200 ? (x) => {
        const d = st.hi === "L" ? x - rz : rz - x;
        if (d < 0) return -d < 200 ? Math.round((96 * (1 + d / 200) ** 2) / BLK) * BLK : 0;
        return d < 160 ? -Math.round((0.35 * st.dy * (1 - d / 160) ** 2) / BLK) * BLK : 0;
      } : null;
      const hill = hill0 || riser ? (x) => (hill0 ? hill0(x) : 0) + (riser ? riser(x) : 0) : null;
      // 밑면: 높은 쪽·낮은 쪽 각자 윗면에서 잰 깊이 + 섬 속 길 받침(절대 높이), 땅에서 240px 이상
      const lTop = (x) => (st && (st.hi === "R" ? x >= rz : x < rz) ? hiTop : top);
      const nAbs = q.shape === "block" && q.inner ? innerNeed(q.inner, 0, x0, x1) : null;
      // 턱 경계 밑면은 300px에 걸쳐 부드럽게
      const bTop = (x) => { if (!st) return top; const k = clamp(((st.hi === "R" ? x - rz : rz - x) + 150) / 300, 0, 1); return top + (hiTop - top) * smooth(k); };
      const botAbs = (x) => Math.min(nAbs ? nAbs(x, bTop(x) + dep(x)) : bTop(x) + dep(x), Math.max(lTop(x) + 24, gAt(x) - 240));
      island(P, q.cx, top, w, t, st2, { sub: false, lobes: 0, tiers, hill, round: q.shape === "block" ? 40 : 0, botFn: botAbs });
      // 섬 몸 재질 (잎 덩어리 · 나뭇가지 등): 칠할 때만 쓰인다
      q.mat && P.mats.push({ x0: x0 - 16, y0: hiTop - 80, x1: x1 + 16, y1: top + t * 1.8 + 60, m: q.mat });
      const head = { x0: 0, x1: 0, y0: -9, y1: -9 };
      objs.push(head);
      if (q.shape === "block") {
      }
      // 파기 전 섬 바위 칸마다 [윗면, 밑면] (섬 속 뒷벽을 이 안에만 그린다)
      const bodyCols = new Map();
      if (q.inner)
        for (let xx = Math.floor(x0 / 8) * 8; xx < x1; xx += 8) {
          let yt = -1, yb = -1;
          for (let yy = hiTop - 130; yy < top + t * 3 + 400; yy += 4) {
            const sd = P.F.solid(xx + 4, yy);
            if (sd && yt < 0) yt = yy;
            if (yt >= 0 && !sd) ((yb = yy), (yy = 1e9));
          }
          yt >= 0 && bodyCols.set(xx, [yt, yb < 0 ? top + t * 3 + 400 : yb]);
        }
      if (q.inner)
        for (const m of skyInner(P, R, q.inner, x0, x1, top, tags, (x) => (st && (st.hi === "R" ? x >= rz : x < rz) ? hiTop : top), (x) => bodyCols.get(Math.floor(x / 8) * 8) ?? null)) {
          const pt = { x0: m.e - 40, x1: m.e + 40, top: m.F, rim: 0, t, obj: head, bpId: q.id, edgeAt: () => ({ x: m.e + (m.side === "E" ? -8 : 8), y: m.F }) };
          plats.push(pt);
          byId.set(q.id + (m.side === "E" ? ">" : "<"), pt);
        }
      const topAt = (x) => (st && (st.hi === "R" ? x >= rz : x < rz) ? hiTop : top);
      for (let x = x0; x < x1; x += 48) {
        const xb = Math.min(x1, x + 48);
        let yb = 0, hb = 0;
        for (let xx = x; xx <= xb; xx += 8) ((yb = Math.max(yb, botAbs(Math.min(xx, x1 - 1)))), hill && (hb = Math.min(hb, hill(xx))));
        objs.push({ x0: x - (x === x0 ? 8 : 0), x1: xb + (xb === x1 ? 8 : 0), y0: Math.min(topAt(x), topAt(xb - 1)) + hb - 56, y1: yb + 16, of: head });
      }
      const part = (a, b, tp, outerL, outerR) => {
        const I = { x0: a, x1: b, top: tp, rim: 16, t, obj: head, bpId: q.id };
        const od = q.shape === "block" ? 48 : 16;
        const rd = riser && tp === hiTop ? 88 : 0;
        I.edgeAt = (sd) => (sd > 0 ? (outerR ? { x: b - 8, y: tp + od } : { x: b - 8, y: tp + rd }) : outerL ? { x: a + 8, y: tp + od } : { x: a + 8, y: tp + rd });
        return I;
      };
      let lo, hi = null;
      if (!st) lo = part(x0, x1, top, true, true);
      else if (st.hi === "R") ((lo = part(x0, rz, top, true, false)), (hi = part(rz, x1, hiTop, false, true)));
      else ((hi = part(x0, rz, hiTop, true, false)), (lo = part(rz, x1, top, false, true)));
      plats.push(lo);
      byId.set(q.id, lo);
      hi && (plats.push(hi), byId.set(q.id + "^", hi));
      q.role && tags.push({ x0: x0 + 32, x1: x1 - 32, y0: hiTop - 160, y1: top + 24, role: q.role });
      P.islands.length && (P.islands[P.islands.length - 1].bp = q.id);
    }
    G && byId.set("G", G);
    // ▲ 섬 옆 입구 (속 신전)
    for (const m of G?.mouths ?? []) byId.set("G" + (m.side === "E" ? ">" : "<"), { x0: m.e - 40, x1: m.e + 40, top: m.F, rim: 0, obj: G.obj, edgeAt: () => ({ x: m.e + (m.side === "E" ? -8 : 8), y: m.F }) });
    const port = (k, toward = null) => {
      if (k.startsWith("G:") && G) {
        const x = Number(k.slice(2));
        return { x0: x - 40, x1: x + 40, top: G.topAt(x), rim: 0, obj: G.obj, edgeAt: (sd) => ({ x: x + sd * 24, y: G.topAt(x + sd * 24) }) };
      }
      if (!k.startsWith("g:")) return byId.get(k);
      // 시드마다 땅이 조금씩 달라서: 정한 자리에서 가까운 평평한 곳부터 찾는다
      const gx = Number(k.slice(2));
      let g = null;
      const sg = toward != null && toward > gx ? 1 : -1;
      for (let d = 0; d <= 96 && !g; d += 16) g = groundPlat(gx + sg * d, 80) ?? (d ? groundPlat(gx - sg * d, 80) : null);
      // 평지가 없으면 비탈 그 자리에서 (비탈에서도 뛸 수 있다)
      g ??= { x0: gx - 40, x1: gx + 40, top: gAt(gx), ground: 1, obj: null, edgeAt: (sd) => ({ x: gx + sd * 32, y: gAt(gx + sd * 32) }) };
      g && (g.obj = { x0: 0, x1: 0, y0: -9, y1: -9 });
      return g;
    };
    for (const [a, b, maxN = 4] of D.links) {
      const B = port(b), A = port(a, B ? (B.x0 + B.x1) / 2 : null);
      if (!A || !B) {
        log("link missing", a, b);
        continue;
      }
      let pl = null;
      globalThis.__sky && (globalThis.__why = {});
      for (let t = 0; t < 24 && !pl; t++) pl = reach(A, B, maxN + (t >= 16 ? 1 : 0));
      // 땅에서 오르는 길이 안 되면 출발점을 옆으로 옮겨 본다
      if (!pl && a.startsWith("g:")) for (const dx of [-96, 96, -192, 192, -288, 288]) {
        const A2 = port("g:" + (Number(a.slice(2)) + dx), (B.x0 + B.x1) / 2);
        for (let t = 0; t < 8 && A2 && !pl; t++) pl = reach(A2, B, maxN + 1);
        if (pl) break;
      }
      if (pl) {
        commit(pl);
        B.linked = 1;
        log("link", a, "→", b, "stones", pl.st.length);
      } else {
        const d = (A.x0 + A.x1) / 2 < (B.x0 + B.x1) / 2 ? 1 : -1, ea = edge(A, d), eb = edge(B, -d);
        log("link FAIL", JSON.stringify(globalThis.__why), a, "→", b, "span", Math.round((eb.x - ea.x) * d), "rise", Math.round(ea.y - eb.y), "from", Math.round(ea.x), Math.round(ea.y), "to", Math.round(eb.x), Math.round(eb.y));
      }
    }
    G && (G.done = 1);
  }
  // ▲ 문까지 오르는 길: 출발점(산 정상 평지 → 높은 땅 → 하늘 구역은 큰 섬)마다 해 본다
  if (G && !G.done) {
    const starts = [];
    if (o.sky || o.design) for (const I of plats) I !== G && I.linked !== 0 && starts.push(I);
    if (!o.sky) {
      if (P.mtn) {
        const mx = (P.mtn.pa + P.mtn.pb) / 2, g = groundPlat(mx, clamp(P.mtn.pb - P.mtn.pa - 40, 80, 320));
        g && starts.push(g);
      }
      for (let x = 300; x < lim - 300; x += 160) {
        const g = groundPlat(x);
        g && starts.push(g);
      }
    }
    const gx = (G.x0 + G.x1) / 2;
    starts.sort((a, b) => a.top - b.top + (Math.abs((a.x0 + a.x1) / 2 - gx) - Math.abs((b.x0 + b.x1) / 2 - gx)) * 0.3);
    globalThis.__sky && console.log("G", Math.round(G.x0), Math.round(G.x1), Math.round(G.top), "edges", JSON.stringify(G.edgeAt(-1)), JSON.stringify(G.edgeAt(1)), "starts", starts.length, starts.slice(0, 8).map((q) => Math.round((q.x0 + q.x1) / 2) + "," + Math.round(q.top)).join(" "));
    for (const s of starts.slice(0, 8)) if (ascend(s, G)) break;
  }

  // 덤 섬: 보물·전망·쉼터 (아래쪽 땅·섬에서 디딤돌로 잇는다)
  const extra = (n, yLo, yHi) => {
    for (let k = 0, t = 0; k < n && t < n * 60; t++) {
      const w = sn(R.range(360, 980)), tt = R.range(140, 320), cx = R.range(w / 2 + 140, lim - w / 2 - 60), top = sn(R.range(yLo, yHi));
      const bx = isleBox(cx, top, w, tt, 80);
      if (!bx.ok) continue;
      const I = { x0: bx.x0, x1: bx.x1, top, rim: 16, t: tt };
      I.obj = { x0: I.x0 - 8, x1: I.x1 + 8, y0: top - 48, y1: bx.y1 };
      objs.push(I.obj);
      const lows = plats.filter((A) => A.top > top + 60 && A.top < top + 380 && (A.x1 < I.x0 ? I.x0 - A.x1 : A.x0 - I.x1) < 1100);
      for (const gx of [I.x0 - R.range(220, 520), I.x1 + R.range(220, 520)]) {
        const g = !o.sky && gAt(gx) > top + 60 && gAt(gx) < top + 380 ? groundPlat(gx) : null;
        g && lows.push(g);
      }
      let pl = null;
      for (const A of lows.sort(() => R() - 0.5)) if ((pl = reach(A, I, 4))) break;
      objs.pop();
      if (!pl) continue;
      commit(pl);
      isle((I.x0 + I.x1) / 2, top, I.x1 - I.x0, tt, k === 0 ? "treasure" : R() < 0.5 ? "vista" : "rest");
      k++;
    }
  };
  const bands = o.design ? [] : o.sky ? [[4000, 4700, 3], [3300, 4000, 3], [2600, 3300, 2]] : [[4050, 4500, 2], [3450, 4050, 2], [2800, 3450, 2]];
  for (const [a, b, n] of bands) extra(n, a, b);
  P.roomTags = (P.roomTags ?? []).concat(tags);
}


// ── 던전 (설계도): 격자 칸 64×48블록(512×384px). 직사각형 방 + 수평 문 + 탑 방(두 층 높이). 경사 없음 ──
// 방 종류: guard 경비실(엄폐 블록·초소) · colonnade 회랑(천장 받침·뒤 기둥) · arena 투기장(발코니 2단·가운데 단) ·
//          trap 함정 복도(낮은 천장·가시) · vault 보물실(받침대) · shrine 쉼터(샘) · sanctum 성소(3단 제단·발코니)
// 탑(towers): 한 열 × 두 층 높이 방. 윗층 바닥 높이에 착지대(문 쪽), 그 아래 발판 넷 (짜임 zig·float·ring·pillar — 탑마다 다르게)
// 벽돌은 방·탑·문 둘레 3칸 껍데기만 (그 바깥은 바위)
// 돌려준다: { links: [{id, x, y, comp}] 서쪽 벽 동굴 길 문(칸), rootComp: 정문과 이어진 무리, find }
function dungeonWorld(P, C, D) {
  const R = rng(P.seed ^ 0xd0d0e), { cell, NX, NY } = C;
  const setC = (x, y, v) => x >= 1 && y >= 1 && x < NX - 1 && y < NY - 1 && (cell[y * NX + x] = v);
  const rect = (x0, y0, x1, y1, v) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) setC(x, y, v);
  };
  const back = (x0, y0, x1, y1, m) => P.walls.push({ x0: x0 * BLK, y0: y0 * BLK, x1: x1 * BLK, y1: y1 * BLK, m });
  // 던전 껍데기 재질: 기본 벽돌, 설계가 mat을 주면 그 재질 (wood = 나무껍질 성채)
  const brick = (x0, y0, x1, y1, m = 3) => P.mats.push({ x0: (x0 - m) * BLK, y0: (y0 - m) * BLK, x1: (x1 + m) * BLK, y1: (y1 + m) * BLK, m: D.mat ?? "brick" });
  const tag = (x0, y0, x1, y1, role) => (P.roomTags ??= []).push({ x0: x0 * BLK, x1: x1 * BLK, y0: y0 * BLK, y1: y1 * BLK + 8, role });
  const MW = 64, MH = 48, GX = Math.round(D.x0 / BLK), GY = Math.round(D.y0 / BLK);
  const colX = (c) => GX + c * MW, stY = (s) => GY + s * MH, floorR = (s) => stY(s + 1) - 4;
  // 이어짐 (방·탑 무리)
  const par = new Map(), find = (a) => (par.get(a) === a ? a : (par.set(a, find(par.get(a))), par.get(a)));
  const node = (k) => (par.has(k) || par.set(k, k), k), uni = (a, b) => par.set(find(node(a)), find(node(b)));
  const rooms = D.rooms.map((r) => ({ ...r })), towers = (D.towers ?? []).map((t) => ({ ...t }));
  const at = (s, c) => rooms.find((r) => r.s === s && c >= r.c0 && c <= r.c1) ?? towers.find((t) => t.col === c && (t.s === s || t.s + 1 === s));
  // 판: 윗면 2칸 + 아래로 좁아지는 받침 (side 0 서벽에 붙음 · 1 동벽에 붙음 · -1 떠 있음), br 받침 줄 수
  const ledge = (a, b, row, side, br = 2) => {
    rect(a, row, b, row + 2, 1);
    for (let k = 0; k < br; k++) {
      const c = 3 * (k + 1);
      if (side === 0) rect(a, row + 2 + k, b - c, row + 3 + k, 1);
      else if (side === 1) rect(a + c, row + 2 + k, b, row + 3 + k, 1);
      else k === 0 && rect(a + 2, row + 2, b - 2, row + 3, 1);
    }
  };
  // 문: 두 방 사이 벽을 12칸 높이로 뚫는다
  const door = (xa, xb, F) => (rect(xa, F - 12, xb, F, -1), brick(xa, F - 12, xb, F));
  // ── 방 ──
  for (const r of rooms) {
    node(r.id);
    const x0 = colX(r.c0) + 2, x1 = colX(r.c1 + 1) - 2, F = floorR(r.s), w = x1 - x0, cx = (x0 + x1) >> 1;
    const H = { guard: 30, colonnade: 38, arena: 42, trap: 16, vault: 22, shrine: 30, sanctum: 44 }[r.type] ?? 32;
    const top = F - H;
    Object.assign(r, { x0, x1, F, top });
    // 뒤 기둥 (먼저 놓은 뒷벽이 이긴다)
    if (r.type === "colonnade" || r.type === "sanctum" || r.type === "guard") {
      const st = r.type === "guard" ? 16 : 12, m = r.type === "guard" ? "rock" : "stem";
      for (let x = x0 + st - 1; x < x1 - 3; x += st) (back(x, top + 5, x + 2, F, m), back(x - 1, top + 4, x + 3, top + 5, m), back(x - 1, F - 1, x + 3, F, m));
    }
    if (r.type === "shrine") (back(cx - 11, top + 7, cx - 8, F, "stem"), back(cx + 8, top + 7, cx + 11, F, "stem"), back(cx - 13, top + 5, cx + 13, top + 7, "stem"));
    if (r.type === "arena") {
      for (let x = x0 + 20; x < x1 - 18; x += 22) back(x, top + 6, x + 3, F - 1, "stem");
      back(x0, top + 4, x1, top + 6, "stem");
    }
    rect(x0, top, x1, F, -1);
    back(x0, top, x1, F, r.type === "vault" ? "wood" : D.wall ?? "brick");
    brick(x0, top, x1, F);
    // 천장 받침돌 (회랑·성소): 기둥 위마다 거꾸로 선 계단 모양
    if (r.type === "colonnade" || r.type === "sanctum")
      for (let x = x0 + 11; x < x1 - 4; x += 12) (rect(x - 3, top, x + 5, top + 2, 1), rect(x - 2, top + 2, x + 4, top + 3, 1), rect(x - 1, top + 3, x + 3, top + 4, 1));
    if (r.type === "arena" || r.type === "sanctum") {
      // 발코니: 바닥 위 7칸 (양쪽), 그 위 10칸에 좁은 회랑 (위아래로 싸운다)
      const bw = Math.min(16, Math.floor(w / 5));
      ledge(x0, x0 + bw, F - 7, 0, 1);
      ledge(x1 - bw, x1, F - 7, 1, 1);
      if (H >= 40) (ledge(x0, x0 + 8, F - 16, 0, 1), ledge(x1 - 8, x1, F - 16, 1, 1));
      if (r.type === "arena" && w > 90) {
        const dw = Math.min(30, Math.floor(w / 4));
        rect(cx - (dw >> 1), F - 3, cx + (dw >> 1), F, 1);
      }
    }
    if (r.type === "sanctum") {
      rect(cx - 22, F - 2, cx + 22, F, 1);
      rect(cx - 14, F - 4, cx + 14, F - 2, 1);
      rect(cx - 7, F - 6, cx + 7, F - 4, 1);
      tag(cx - 7, F - 30, cx + 7, F - 6, "treasure");
      P.roomTags[P.roomTags.length - 1].big = 1;
    }
    if (r.type === "guard") {
      // 엄폐 블록 둘 + 한쪽 끝 초소 (판)
      for (const u of [0.3, 0.62]) {
        const bx = x0 + Math.round(w * u) + R.int(-2, 2);
        rect(bx, F - 3, bx + 5, F, 1);
      }
      R() < 0.5 ? ledge(x1 - 12, x1, F - 8, 1, 1) : ledge(x0, x0 + 12, F - 8, 0, 1);
    }
    if (r.type === "vault") for (const u of w > 70 ? [0.25, 0.5, 0.75] : [0.5]) {
      const px = x0 + Math.round(w * u);
      rect(px - 5, F - 2, px + 5, F, 1);
    }
    if (r.type === "shrine") {
      // 샘: 바닥을 2칸 판 물
      rect(cx - 6, F, cx + 6, F + 2, -1);
      P.specReq.push({ x0: cx - 6, y0: F, x1: cx + 6, y1: F + 2, k: "water" });
    }
    if (r.type === "trap") for (let x = x0 + 12; x + 8 < x1 - 10; x += 22) (P.pads ??= []).push({ xa: x * BLK, xb: (x + 8) * BLK, y: F * BLK, dungeon: 1 });
    tag(x0, top, x1, F, r.role);
  }
  // 같은 층 이웃 방 사이 문
  for (const a of rooms) for (const b of rooms) if (a.s === b.s && a.c1 + 1 === b.c0) (door(a.x1, b.x0, a.F), uni(a.id, b.id));
  // ── 탑: 두 층 높이 방. 정규형(착지대 서쪽, 폭 60칸) 발판을 짜임마다 놓고, 착지대가 동쪽이면 거울 ──
  const mkTower = (t, x0, x1, F0, F1, head) => {
    node(t.id);
    const W = x1 - x0, top = F0 - head, sc = W / 60, X = (a) => Math.round(a * sc);
    Object.assign(t, { x0, x1, F: F1, F0, top });
    back(x0 + X(16), top + 2, x0 + X(16) + 2, F1, "rock");
    back(x1 - X(16) - 2, top + 2, x1 - X(16), F1, "rock");
    rect(x0, top, x1, F1, -1);
    back(x0, top, x1, F1, D.wall ?? "brick");
    brick(x0, top, x1, F1);
    const both = t.up.includes("W") && t.up.includes("E"), M = !both && t.up.includes("E");
    const put = (a, b, row, side, br = 2) => {
      let p = X(a), q = X(b), sd = side;
      if (M) ((p = W - X(b)), (q = W - X(a)), (sd = side < 0 ? -1 : 1 - side));
      ledge(x0 + p, x0 + q, row, sd, br);
    };
    // 발판 사이 높이: 기본 9.6칸, 설계가 step을 주면 그만큼 (작을수록 촘촘)
    const n = Math.max(2, Math.round((F1 - F0) / (D.step ?? 9.6))), lv = (k) => F1 - Math.round(((F1 - F0) * k) / n);
    // 착지대 (윗층 문 높이)
    put(0, 18, F0, 0);
    both && put(42, 60, F0, 1);
    const jit = () => R.int(-2, 2);
    const pat = D.stairs ? "stair" : t.pat ?? "zig";
    if (pat === "stair") {
      // 계단식 (동굴 구역 던전): 위아래 한 단씩, 가로 4칸 틈으로 엇갈림 → 1단 점프로 오른다. 맨 위 단은 양쪽 착지대 밑에
      for (let k = n - 1; k >= 1; k--) {
        const j = n - 1 - k;
        if (j === 0) (put(4, 24, lv(k), -1), put(36, 56, lv(k), -1));
        else j % 2 ? put(32, 52, lv(k), -1) : put(8, 28, lv(k), -1);
      }
    } else if (pat === "float" && n === 5) {
      // 흔들림 없이: 발판 사이 틈 6칸 이하, 맨 위 발판에서 양쪽 착지대 모두 닿는다
      for (const [k, a, b] of [[1, 30, 44], [2, 10, 24], [3, 30, 44], [4, 24, 38]]) put(a, b, lv(k), -1);
    } else if (pat === "pillar" && n === 5) {
      // 가운데 굵은 기둥 (윗면이 둘째 발판), 양쪽 벽 발판에서 오른다
      put(0, 14, lv(1), 0);
      put(46, 60, lv(1), 1);
      const [p, q] = M ? [W - X(36), W - X(24)] : [X(24), X(36)];
      rect(x0 + p, lv(2), x0 + q, F1, 1);
      back(x0 + p, top + 2, x0 + q, lv(2), "rock");
      R() < 0.5 ? put(46, 60, lv(3), 1) : put(0, 14, lv(3), 0);
      put(22, 38, lv(4), -1);
    } else
      for (let k = n - 1; k >= 1; k--) {
        const j = n - 1 - k;
        if (j % 2 === 0) {
          const q = jit();
          put(22 + q, 38 + q, lv(k), -1);
        } else if (pat === "ring") (put(0, 14, lv(k), 0), put(46, 60, lv(k), 1));
        else j % 4 === 1 ? put(44 + jit(), 60, lv(k), 1) : put(0, 16 + jit(), lv(k), 0);
      }
    // 문: 윗층(착지대 높이)·아랫층(바닥)
    for (const [d, F, s] of [[t.up, F0, t.s], [t.down, F1, t.s + 1]]) {
      if (t.s < 0 && s < 0) continue;
      for (const sd of ["W", "E"]) {
        if (!d.includes(sd)) continue;
        const nb = at(s, sd === "W" ? t.col - 1 : t.col + 1);
        if (!nb && !(sd === "W" && t.col === 0 && t.cave)) continue;
        sd === "W" ? door(nb ? nb.x1 ?? colX(t.col) - 2 : colX(t.col) - 2, x0, F) : door(x1, nb ? nb.x0 ?? colX(t.col + 1) + 2 : colX(t.col + 1) + 2, F);
        nb && uni(t.id, nb.id);
      }
    }
    t.role && tag(x0, top, x1, F1, t.role);
  };
  for (const t of towers) mkTower(t, colX(t.col) + 2, colX(t.col + 1) - 2, floorR(t.s), floorR(t.s + 1), 40);
  // ── 정문: 고원 동쪽 비탈 문 → 짧은 복도 → 정문 탑(VG, 지표 높이 → 1층) ──
  if (D.gate) {
    // 정문 탑: 기본은 지표 높이에서 1층까지. 동굴 구역은 row(문 높이 px)·down(1층 문 쪽)·cave(서쪽 벽 동굴 문)를 정한다
    const surfRow = D.gate.row ? Math.round(D.gate.row / BLK) & ~1 : (FLOOR * TS) / BLK, col = D.gate.col, g = { id: "VG", col, s: -1, up: D.gate.up ?? "E", down: D.gate.down ?? "W", pat: "zig", role: "rest", cave: D.gate.cave };
    towers.push(g);
    mkTower(g, colX(col) + 12, colX(col) + 52, surfRow, floorR(0), 13);
    const dx = Math.round(D.gate.door / BLK);
    rect(g.x1, surfRow - 12, dx + 2, surfRow, -1);
    // 뒷벽은 판 자리 끝(문)까지 — 예전엔 마지막 2칸이 비어 언덕 속에 하늘이 보였다 (지표 위로 나온 부분은 clipWalls가 자른다)
    back(g.x1, surfRow - 12, dx + 2, surfRow, "brick");
    brick(g.x1, surfRow - 12, dx, surfRow);
    uni("VG", "@root");
  }
  // 서쪽 벽 동굴 길 (방·탑)
  const links = [];
  const caveDoor = (id, x0, F, of = id) => {
    rect(colX(0) - 3, F - 12, x0, F, -1);
    brick(colX(0) - 3, F - 12, x0, F);
    links.push({ id, x: colX(0) - 3, y: F, comp: null, of });
  };
  // 동쪽 벽 동굴 길 (cave: "E")
  const NCOL = D.cols ?? 6;
  const caveDoorE = (id, x1, F, of = id) => {
    rect(x1, F - 12, colX(NCOL) + 3, F, -1);
    brick(x1, F - 12, colX(NCOL) + 3, F);
    links.push({ id, x: colX(NCOL) + 2, y: F, comp: null, of, east: 1 });
  };
  for (const r of rooms) r.cave === "E" ? r.c1 === NCOL - 1 && caveDoorE(r.id, r.x1, r.F) : r.cave && r.c0 === 0 && caveDoor(r.id, r.x0, r.F);
  for (const t of towers)
    if (t.caveE && t.col === NCOL - 1) {
      t.caveE !== "down" && caveDoorE(t.id, t.x1, t.F0);
      t.caveE !== "up" && caveDoorE(t.caveE === "both" ? t.id + "_d" : t.id, t.x1, t.F, t.id);
    }
  for (const t of towers)
    if (t.cave && (t.col === 0 || t.id === "VG")) {
      t.cave !== "down" && caveDoor(t.id, t.x0, t.F0);
      t.cave !== "up" && caveDoor(t.cave === "both" ? t.id + "_d" : t.id, t.x0, t.F, t.id);
    }
  for (const L of links) L.comp = find(L.of);
  const rootComp = par.has("@root") ? find("@root") : null;
  const box = { x0: GX - 4, x1: colX(NCOL) + 4, y0: GY - 2 - (D.gate ? 40 : 0), y1: GY + (D.stories ?? 8) * MH + 2 };
  return { links, rootComp, find, box };
}

// 설계도 지표: 구간마다 정한 모양 (언덕 혹·골짜기·고원·큰 산)
function bpSurface(P, bp) {
  const { LW, N } = P, base = FLOOR * TS, el = new Float64Array(LW);
  const bump = (u) => (u <= -1 || u >= 1 ? 0 : (1 - u * u) * (1 - u * u));
  const plat = (u, p) => {
    const a = u < 0 ? -u : u;
    if (a >= 1) return 0;
    if (a <= p) return 1;
    const t = (a - p) / (1 - p);
    return 1 - t * t * (3 - 2 * t);
  };
  const addEl = (x0, x1, fn) => {
    for (let i = Math.max(0, Math.floor(x0 / Q)); i <= Math.min(LW - 1, Math.ceil(x1 / Q)); i++) el[i] += fn(i * Q);
  };
  P.ponds = [];
  P.sinks = [];
  // 던전 없는 설계도: 자연 동굴 입구 자리 (지표 x)
  P.mouthX = bp.mouthX ?? [];
  P.sections = bp.surface;
  for (const q of bp.surface) {
    if (q.kind === "hills") for (const b of q.bumps) addEl(b.c - b.w, b.c + b.w, (x) => b.h * bump((x - b.c) / b.w));
    else if (q.kind === "valley") {
      addEl(q.c - q.w, q.c + q.w, (x) => -q.d * plat((x - q.c) / q.w, q.p));
      q.pond && P.ponds.push({ x: q.c, w: q.pond });
    } else if (q.kind === "mesa") addEl(q.c - q.w, q.c + q.w, (x) => q.h * plat((x - q.c) / q.w, q.p));
    else if (q.kind === "mountain") {
      const so = 17.3, sh = q.shoulder;
      addEl(q.c - q.wl, q.c + q.wr, (x) => {
        const t = (x - q.c) / (x < q.c ? q.wl : q.wr), a = t < 0 ? -t : t;
        if (a >= 1) return 0;
        const u = a <= q.top ? 0 : (a - q.top) / (1 - q.top);
        let e = Math.pow(1 - u, 1.5);
        if (sh && (t < 0 ? -1 : 1) === (sh.side ? 1 : -1)) e += sh.amt * bump((u - sh.at) / 0.18);
        return q.h * Math.min(1, e) * (0.96 + 0.04 * N.fbm1(x / 280 + so, 2));
      });
      P.mtn = { a: q.c - q.wl, b: q.c + q.wr, cx: q.c, h: q.h, pa: q.c - q.wl * q.top, pb: q.c + q.wr * q.top };
    }
  }
  const h = new Float64Array(LW);
  for (let i = 0; i < LW; i++) h[i] = base - el[i] - 4 * N.fbm1((i * Q) / 70 + 3.1, 2);
  return h;
}
// ── 길찾기 검사 ──────────────────────────────────────
// 8px마다 세로줄을 재서 바위 구간을 정확히 구하고(쌍선형 장은 세로로 선형이라 0이 되는 곳을 바로 계산),
// 바닥(머리 위 28px 이상 빈 곳)마다 걷기·점프·떨어지기로 갈 수 있는 곳을 잇는다.
const CW = 8;
// 세로줄 하나(픽셀 열 px)의 바위 구간 [위, 아래): 쌍선형 장은 세로로 선형이라 0이 되는 곳을 바로 계산한다
function colIntervals(d, LW, LH, HP, px, tops, bots) {
  const x = px + 0.5, u = x / Q, i = Math.min(LW - 2, u | 0), fu = u - i;
  let v0 = d[i] + (d[i + 1] - d[i]) * fu;
  let start = v0 > 0 ? 0 : -1;
  for (let j = 0; j < LH - 1; j++) {
    const k = (j + 1) * LW + i;
    const v1 = d[k] + (d[k + 1] - d[k]) * fu;
    if (v0 > 0 !== v1 > 0) {
      const p = Math.floor(Q * (j + v0 / (v0 - v1)) - 0.5) + 1;
      if (v1 > 0) start = p;
      else {
        tops.push(start);
        bots.push(p);
        start = -1;
      }
    }
    v0 = v1;
  }
  start >= 0 && (tops.push(start), bots.push(HP));
}
// 8px 기둥마다: 가운데 열(발 닿는 바닥)과, 몸 너비(±5px)를 덮는 세 열을 합친 구간(머리·어깨가 지나갈 자리)
function columns(P) {
  const { F } = P, d = F.d, LW = F.LW, LH = F.LH, WP = P.WP;
  const NC = Math.floor(WP / CW);
  const ivS = new Int32Array(NC + 1), dvS = new Int32Array(NC + 1);
  const tops = [], bots = [], dts = [], dbs = [], tT = [], tB = [];
  // 기둥마다 세 열(가운데 · 왼쪽 · 오른쪽)을 가로줄 순서로 한꺼번에 훑는다 (세로로 하나씩 내려가면 메모리를 건너뛰어 몇 배 느리다 — 결과는 colIntervals와 같음)
  const NP = NC * 3, pi = new Int32Array(NP), pf = new Float64Array(NP), V0 = new Float64Array(NP), ST = new Int32Array(NP), LT = Array.from({ length: NP }, () => []), LB = Array.from({ length: NP }, () => []);
  for (let c = 0; c < NC; c++) for (let s = 0; s < 3; s++) {
    const px = s === 0 ? c * CW + 4 : s === 1 ? Math.max(0, c * CW - 1) : Math.min(WP - 1, c * CW + 9), u = (px + 0.5) / Q, i = Math.min(LW - 2, u | 0), p = c * 3 + s;
    (pi[p] = i), (pf[p] = u - i), (V0[p] = d[i] + (d[i + 1] - d[i]) * (u - i)), (ST[p] = V0[p] > 0 ? 0 : -1);
  }
  for (let j = 0; j < LH - 1; j++) {
    const row = (j + 1) * LW;
    for (let p = 0; p < NP; p++) {
      const k = row + pi[p], a = d[k], v0 = V0[p], v1 = a + (d[k + 1] - a) * pf[p];
      if (v0 > 0 !== v1 > 0) {
        const y = Math.floor(Q * (j + v0 / (v0 - v1)) - 0.5) + 1;
        if (v1 > 0) ST[p] = y;
        else (LT[p].push(ST[p]), LB[p].push(y), (ST[p] = -1));
      }
      V0[p] = v1;
    }
  }
  for (let p = 0; p < NP; p++) ST[p] >= 0 && (LT[p].push(ST[p]), LB[p].push(P.HP));
  const take = (p, A, B) => { const a = LT[p], b = LB[p]; for (let k = 0; k < a.length; k++) (A.push(a[k]), B.push(b[k])); };
  for (let c = 0; c < NC; c++) {
    ivS[c] = tops.length;
    take(c * 3, tops, bots);
    dvS[c] = dts.length;
    tT.length = tB.length = 0;
    for (let k = ivS[c]; k < tops.length; k++) (tT.push(tops[k]), tB.push(bots[k]));
    take(c * 3 + 1, tT, tB);
    take(c * 3 + 2, tT, tB);
    const ord = tT.map((_, k) => k).sort((a, b) => tT[a] - tT[b]);
    let cs = -1, ce = -1;
    for (const k of ord) {
      const s = tT[k], e = tB[k];
      if (cs < 0) ((cs = s), (ce = e));
      else if (s <= ce) e > ce && (ce = e);
      else (dts.push(cs), dbs.push(ce), (cs = s), (ce = e));
    }
    cs >= 0 && (dts.push(cs), dbs.push(ce));
  }
  ivS[NC] = tops.length;
  dvS[NC] = dts.length;
  return { NC, ivS, top: Int32Array.from(tops), bot: Int32Array.from(bots), dvS, dtop: Int32Array.from(dts), dbot: Int32Array.from(dbs) };
}
// 점프 물리 (엔진 플레이어와 같은 값): 점프 500, 2단 점프 440(꼭대기에서), 중력 오를 때 1500 · 내려갈 때 1725,
// 가로 속도는 기본 150보다 조금 낮게(140) 잡아 빠듯한 점프는 넣지 않는다
// 엔진은 프레임마다 속도에 중력을 먼저 더하고 움직이므로 꼭대기가 공식보다 낮다 → 30fps 기기에서도 되도록
// 실효 점프 속도(500 → 475, 440 → 415)를 쓴다. 떨어질 때는 최고 낙하 속도 720을 넘지 않는다
const VX = 135, GU = 1500, GD = 1725, VMAX = 720, J1 = 475, J2 = 415;
const T1 = J1 / GU, H1 = (J1 * J1) / (2 * GU), T2 = J2 / GU, H2 = (J2 * J2) / (2 * GU), TV = VMAX / GD;
const fallD = (w) => (w <= TV ? 0.5 * GD * w * w : 0.5 * VMAX * TV + VMAX * (w - TV));
// 달리며 뛴 뒤 t초의 높이 (위로 +)
const hRun = (t, dbl) => {
  if (t <= T1) return J1 * t - 0.5 * GU * t * t;
  const u = t - T1;
  if (!dbl) return H1 - fallD(u);
  if (u <= T2) return H1 + J2 * u - 0.5 * GU * u * u;
  return H1 + H2 - fallD(u - T2);
};
export function analyze(P) {
  const C = columns(P);
  const { NC, ivS, top, bot, dvS, dtop, dbot } = C;
  // 가운데 열 [y0, y1]에 바위가 없는가
  const airC = (c, y0, y1) => {
    if (c < 0 || c >= NC) return false;
    // 구간은 위에서 아래로 정렬돼 있다: 아래 끝이 y0을 넘는 첫 구간만 보면 된다
    let lo = ivS[c], hi = ivS[c + 1];
    const end = hi;
    while (lo < hi) { const m = (lo + hi) >> 1; bot[m] > y0 ? (hi = m) : (lo = m + 1); }
    return lo >= end || top[lo] > y1;
  };
  // 몸 너비 전체 [y0, y1]에 바위가 없는가
  const airD = (c, y0, y1) => {
    if (c < 0 || c >= NC) return false;
    let lo = dvS[c], hi = dvS[c + 1];
    const end = hi;
    while (lo < hi) { const m = (lo + hi) >> 1; dbot[m] > y0 ? (hi = m) : (lo = m + 1); }
    return lo >= end || dtop[lo] > y1;
  };
  // 발이 y에 있을 때 몸이 들어갈 자리 (아래 모서리 6px은 비탈에 걸쳐도 된다 — 충돌 모양과 같다)
  // 몸 자리 검사는 같은 (기둥, 높이)를 수없이 묻는다 → 모든 자리를 미리 칠해 둔다 (1 빔, 0 막힘)
  const HY = Math.ceil(P.HP) + 64, BA = scratch("BA", Uint8Array, NC * HY).fill(1);
  for (let c = 0; c < NC; c++) {
    const o = c * HY;
    for (let k = dvS[c]; k < dvS[c + 1]; k++) BA.fill(0, o + Math.max(0, dtop[k] + 9), o + Math.min(HY, dbot[k] + BODY));
    for (let k = ivS[c]; k < ivS[c + 1]; k++) BA.fill(0, o + Math.max(0, top[k] + 1), o + Math.min(HY, bot[k] + BODY));
  }
  const bodyAir = (c, y) => {
    if (c < 0 || c >= NC || y < 0 || y >= HY) return airD(c, y - BODY, y - 9) && airC(c, y - BODY, y - 1);
    return BA[c * HY + y] === 1;
  };
  const air = airD;
  // 바닥 마디 (16px마다; 장애물은 8px마다·몸 너비로 검사)
  const nC = [], nY = [], colN = new Int32Array(NC + 1);
  for (let c = 0; c < NC; c++) {
    colN[c] = nC.length;
    if (c & 1) continue;
    let prev = -9999;
    for (let k = ivS[c]; k < ivS[c + 1]; k++) {
      const t = top[k];
      // 발 디딜 폭: 가운데 ±4px 모두 바닥이 있어야 (바늘 끝 같은 돌 꼭대기는 설 자리가 아니다)
      if (t > 0 && t - prev >= HEAD && t < P.HP - 2 && bodyAir(c, t) && P.F.solid(c * CW + 1, t + 2) && P.F.solid(c * CW + 6, t + 2)) (nC.push(c), nY.push(t));
      prev = bot[k];
    }
  }
  colN[NC] = nC.length;
  const NN = nC.length;
  // 한 가지 움직임으로 A(ca, ya) → B(cb, yb)에 갈 수 있나
  // mode 0: 달리며 1단 점프, 1: 달리며 2단 점프, 2: 제자리 2단으로 솟았다 건너기, 3: 제자리 1단, 4: 걸어 나가 떨어지기
  // 모드 0~3: 기둥 k(0~18)에서의 높이 (미리 계산)
  const HTAB = [0, 1, 2, 3].map((m) => {
    const t0 = m === 2 ? T1 + T2 : m === 3 ? T1 : 0, hTop = m === 2 ? H1 + H2 : m === 3 ? H1 : 0;
    return Float64Array.from({ length: 19 }, (_, k) => hMode(m, t0 + (k * CW) / VX, t0, hTop));
  });
  const HR = HTAB.map((T) => Int32Array.from(T, (h) => Math.round(-h))); // 발 높이는 정수라 반올림을 미리 해 둔다
  function hMode(mode, t, t0, hTop) {
    return mode === 0 ? hRun(t, !1) : mode === 1 ? hRun(t, !0) : mode === 4 ? -fallD(t) : hTop - fallD(t - t0);
  }
  const tryMode = (ca, ya, cb, yb, mode) => {
    const dir = cb > ca ? 1 : -1, n = (cb - ca) * dir;
    const HT = mode < 4 ? HTAB[mode] : null;
    if (HT && ya - HT[n] > yb - 6) return false;
    let t0 = 0, hTop = 0, kOff = 0;
    if (mode === 2 || mode === 3) {
      hTop = mode === 2 ? H1 + H2 : H1;
      t0 = mode === 2 ? T1 + T2 : T1;
    }
    // 걸어 나가기: 발밑이 끊기는 기둥부터 떨어진다
    if (mode === 4) {
      while (kOff < n && !airC(ca + kOff * dir, ya, ya + 3)) kOff++;
      if (kOff >= n) return false;
    }
    const tAt = (k) => (mode === 4 ? (Math.max(0, k - kOff) * CW) / VX : t0 + (k * CW) / VX);
    // 도착 높이부터 (B 바닥보다 아래로 도착하면 옆면에 부딪힌다)
    const yEnd = ya - (HT ? HT[n] : hMode(mode, tAt(n), t0, hTop));
    // 걸어 내려가기 (블록 계단 한두 칸): B 높이까지 떨어진 곳이 B와 같은 바닥이면 거기 내려서 걸어간다
    if (mode === 4 && yEnd > yb - 6) {
      for (let k = 1; k <= n; k++) {
        const c = ca + k * dir, y = k < kOff ? ya : Math.min(yb, Math.round(ya + fallD(tAt(k))));
        if (!bodyAir(c, y)) return false;
        if (y >= yb && !airC(c, yb, yb + 1)) {
          for (let m = k + 1; m <= n; m++) if (!bodyAir(ca + m * dir, yb) || airC(ca + m * dir, yb, yb + 1)) return false;
          return true;
        }
      }
      return false;
    }
    // 6px 이상 여유 있게 도착해야 (빠듯한 점프는 사람도 어렵다)
    if (yEnd > yb - 6) return false;
    if ((mode === 2 || mode === 3) && !(airD(ca, ya - hTop - BODY, ya - 9) && airC(ca, ya - hTop - BODY, ya - 1))) return false;
    // 도착 기둥 검사를 궤적보다 먼저 (2026-12-15 속도): 층이 겹친 곳은 대부분 여기서 떨어진다 — 모두 참이어야 하는 검사의 순서만 바꿈(결과 같음)
    const ye = Math.round(yEnd);
    if (!(airD(cb, ye - BODY, yb - 9) && airC(cb, ye - BODY, yb - 1))) return false;
    if (HT) {
      const T = HR[mode];
      for (let k = 1; k < n; k++) if (!bodyAir(ca + k * dir, ya + T[k])) return false;
      return true;
    }
    for (let k = 1; k < n; k++) if (!bodyAir(ca + k * dir, k < kOff ? ya : Math.round(ya - hMode(mode, tAt(k), t0, hTop)))) return false;
    return true;
  };
  const UP_MODES = [1, 0, 2, 3], DN_MODES = [4, 0, 1];
  // (검사 도구용) 이 길을 어떤 움직임으로 인정했나: "walk" | 0~4
  const how = (a, b) => {
    const ca = nC[a], ya = nY[a], cb = nC[b], yb = nY[b], rise = ya - yb, dc = cb > ca ? 1 : -1;
    if (Math.abs(cb - ca) === 2 && Math.abs(rise) <= 16 && bodyAir(ca, Math.min(ya, yb)) && bodyAir(ca + dc, Math.min(ya, yb)) && bodyAir(cb, yb)) return "walk";
    for (const m of rise > 0 ? UP_MODES : DN_MODES) if (tryMode(ca, ya, cb, yb, m)) return m;
    return null;
  };
  // 마디에서 나가는 길
  const walkTo = (a, cb) => {
    const ca = nC[a], ya = nY[a], dc = cb > ca ? 1 : -1;
    for (let b = colN[cb]; b < colN[cb + 1]; b++) {
      const yb = nY[b];
      if (Math.abs(ya - yb) > 16) continue;
      const hi = Math.min(ya, yb);
      if (bodyAir(ca, hi) && bodyAir(ca + dc, hi) && bodyAir(cb, yb)) return b;
    }
    return -1;
  };
  // ── 앞선 검사 다시 쓰기 (12/19) ── 고치기 한 번은 좁은 곳만 바꾼다: 좌우 18기둥이 앞선 검사와 똑같으면 거기서 나가는 길도 같다
  const OLD = (P._an ?? []).filter((o) => o.NC === NC).map((o) => {
    const bad = new Int32Array(NC + 1);
    for (let c = 0; c < NC; c++) {
      const k0 = ivS[c], n0 = ivS[c + 1] - k0, o0 = o.ivS[c], e0 = dvS[c], m0 = dvS[c + 1] - e0, p0 = o.dvS[c], s0 = colN[c], l0 = colN[c + 1] - s0, r0 = o.colN[c];
      let same = o.ivS[c + 1] - o0 === n0 && o.dvS[c + 1] - p0 === m0 && o.colN[c + 1] - r0 === l0;
      for (let k = 0; same && k < n0; k++) same = top[k0 + k] === o.top[o0 + k] && bot[k0 + k] === o.bot[o0 + k];
      for (let k = 0; same && k < m0; k++) same = dtop[e0 + k] === o.dtop[p0 + k] && dbot[e0 + k] === o.dbot[p0 + k];
      for (let k = 0; same && k < l0; k++) same = nY[s0 + k] === o.nY[r0 + k];
      bad[c + 1] = bad[c] + (same ? 0 : 1);
    }
    return { o, ok: (c) => bad[Math.min(NC, c + 19)] === bad[Math.max(0, c - 18)] };
  });
  const OUT = new Array(NN), AIRM = new Map();
  (P._an ??= []).push({ NC, ivS, top, bot, dvS, dtop, dbot, colN, nC, nY, OUT, AIRM });
  P._an.length > 3 && P._an.shift();
  const out = (a) => {
    if (OUT[a]) return OUT[a].slice();
    const c = nC[a];
    for (let i = OLD.length - 1; i >= 0; i--) {
      const { o, ok } = OLD[i], r = ok(c) && o.OUT[o.colN[c] + a - colN[c]];
      if (r) return (OUT[a] = r.map((b) => colN[o.nC[b]] + b - o.colN[o.nC[b]])).slice();
    }
    return (OUT[a] = out0(a)).slice();
  };
  const chain = new Set();
  const out0 = (a) => {
    const ca = nC[a], ya = nY[a], res = [];
    // 양쪽으로 걸어서 닿는 마디들
    chain.clear();
    for (const dir of [-1, 1]) {
      let cur = a;
      for (let st = 0; st < 9; st++) {
        const cb = nC[cur] + 2 * dir;
        if (cb < 0 || cb >= NC) break;
        const b = walkTo(cur, cb);
        if (b < 0) break;
        chain.add(b);
        cur = b;
      }
    }
    for (let cb = Math.max(0, ca - 18); cb <= Math.min(NC - 1, ca + 18); cb += 2) {
      if (cb === ca) continue;
      const dc = cb > ca ? 1 : -1;
      for (let b = colN[cb]; b < colN[cb + 1]; b++) {
        if (Math.abs(cb - ca) > 2 && chain.has(b)) continue;
        const yb = nY[b], rise = ya - yb;
        // 걷기: 이웃 마디, 높이 차 16px 이내 (충돌은 1px에 2px까지 오르고 6px 턱을 넘는다)
        if (Math.abs(cb - ca) === 2 && Math.abs(rise) <= 16) {
          const hi = Math.min(ya, yb);
          if (bodyAir(ca, hi) && bodyAir(ca + dc, hi) && bodyAir(cb, yb)) {
            res.push(b);
            continue;
          }
        }
        if (rise > H1 + H2 - 20) continue;
        const modes = rise > 0 ? UP_MODES : DN_MODES;
        for (const m of modes)
          if (tryMode(ca, ya, cb, yb, m)) {
            res.push(b);
            break;
          }
      }
    }
    return res;
  };
  const near = (x, y, rx = 14, ry = 12) => {
    let best = -1, bd = 1e9;
    const c0 = Math.max(0, Math.floor((x - rx) / CW)), c1 = Math.min(NC - 1, Math.floor((x + rx) / CW));
    for (let c = c0; c <= c1; c++)
      for (let n = colN[c]; n < colN[c + 1]; n++) {
        const dd = Math.abs(nC[n] * CW + 4 - x) + Math.abs(nY[n] - y);
        if (Math.abs(nY[n] - y) <= ry && dd < bd) ((bd = dd), (best = n));
      }
    return best;
  };
  const base = P.base ?? FLOOR * TS;
  const start = near(44, base, 20, 40);
  const goals = [];
  goals.push({ id: "R", n: near(P.WP - 56, base, 24, 40) });
  P.peak && goals.push({ id: "U", n: near(P.peak.x, P.peak.y, 16, 6) });
  P.deep && goals.push({ id: "D", n: near(P.deep.x, P.deep.y, 16, 6) });
  // ── 매달려 오르내리는 곳(사다리·밧줄·덩굴·바람·승강기)과 짚라인: 거기 붙을 수 있는 마디 → 거기서 내리거나 뛰어 닿는 마디 ──
  const EXTRA = new Array(NN);
  {
    const nodesIn = (x0, x1, y0, y1) => {
      const r = [];
      const c0 = Math.max(0, Math.floor(x0 / CW)), c1 = Math.min(NC - 1, Math.floor(x1 / CW));
      for (let c = c0; c <= c1; c++) for (let n = colN[c]; n < colN[c + 1]; n++) nY[n] >= y0 && nY[n] <= y1 && r.push(n);
      return r;
    };
    // 공중 점(발 높이 yv)에서 뛰거나 떨어져 닿는 마디
    const fromAir = (cv, yv, set) => {
      if (!bodyAir(cv, yv)) return;
      // 앞선 검사에서 같은 자리 · 같은 둘레로 물었던 답은 그대로 쓴다 (b → 되나)
      const ak = cv * 65536 + yv;
      let M = AIRM.get(ak);
      if (!M) {
        M = new Map();
        for (let i = OLD.length - 1; i >= 0; i--) {
          const { o, ok } = OLD[i], r = ok(cv) && o.AIRM.get(ak);
          if (!r) continue;
          for (const [b, v] of r) M.set(colN[o.nC[b]] + b - o.colN[o.nC[b]], v);
          break;
        }
        AIRM.set(ak, M);
      }
      for (let cb = Math.max(0, cv - 18); cb <= Math.min(NC - 1, cv + 18); cb++) {
        if (cb === cv) continue;
        for (let b = colN[cb]; b < colN[cb + 1]; b++) {
          if (set.has(b)) continue;
          const rise = yv - nY[b];
          if (rise > H1 + H2 - 20) continue;
          let v = M.get(b);
          if (v === void 0) {
            v = !1;
            for (const m of rise > 0 ? UP_MODES : DN_MODES)
              if (tryMode(cv, yv, cb, nY[b], m)) {
                v = !0;
                break;
              }
            M.set(b, v);
          }
          v && set.add(b);
        }
      }
    };
    const link = (E, X) => {
      if (!X.size) return;
      const xs = [...X];
      for (const a of E) (EXTRA[a] ??= []).push(...xs.filter((b) => b !== a));
    };
    for (const r of P.spec ?? []) {
      // 물(3·11·12)도: 점프 키로 헤엄쳐 올라 물 밖으로 뛰어나온다
      // 레버로 잠긴 승강기는 없는 것으로 (지름길: 주 길이 따로 있어야 한다)
      if (r.t === 15 && r.lock) continue;
      // 장식 전용(nc: 막다른 사다리·밧줄을 그림으로만 남긴 것)은 붙을 수 없다
      if (r.nc) continue;
      if (CLIMB_SPEC.has(r.t) || r.fallw || ((r.t === 3 || r.t === 11 || r.t === 12) && r.y1 - r.y0 >= 16)) {
        const X = new Set(nodesIn(r.x0 - 12, r.x1 + 12, r.y0 - 6, r.y1 + 24));
        const cols = [];
        if (r.x1 - r.x0 <= 32) cols.push(Math.floor((r.x0 + r.x1) / 2 / CW));
        else for (let x = r.x0 + 8; x < r.x1 - 4; x += 16) cols.push(Math.floor(x / CW));
        for (const cv of cols) for (let y = r.y0 + 12; y <= r.y1 + 11; y += 20) fromAir(cv, Math.round(y), X);
        // 붙을 수 있는 곳: 그 안·위·아래에 서 있거나, 옆에서 뛰어 닿는다
        const E = new Set([...nodesIn(r.x0 - 12, r.x1 + 12, r.y0 - 6, r.y1 + 24), ...nodesIn(r.x0 - 72, r.x1 + 72, r.y0 + 8, r.y1 + 100)]);
        link(E, X);
      } else if (r.t === 22) {
        // 덩굴 그네: 줄 근처(밑·옆에서 뛰어)에서 잡고, 흔들리는 호의 여러 점에서 놓아 떨어진다
        // 달려 뛰어 잡는다: 옆 150px · 아래 110px 안에 선 곳
        const E = new Set([...nodesIn(r.x0 - 150, r.x1 + 150, r.y0 + 8, r.y1 + 110)]);
        const X = new Set();
        for (const a of [-1.15, -0.85, -0.5, 0, 0.5, 0.85, 1.15]) {
          const x = r.ax + Math.sin(a) * r.len, y = r.ay + Math.cos(a) * r.len + 25;
          x > 0 && x < P.WP && fromAir(Math.floor(x / CW), Math.round(y), X);
        }
        link(E, X);
      } else if (r.t === 20) {
        // 하늘 나룻 바구니: 양쪽 나루(바구니가 닿는 끝)에 선 곳끼리 오간다
        const w = r.w ?? 48, A1 = nodesIn(r.x0 - 40, r.x0 + w + 8, r.y1 - 10, r.y1 + 10), B1 = nodesIn(r.x1 - w - 8, r.x1 + 40, r.y1 - 10, r.y1 + 10);
        link(A1, new Set(B1));
        link(B1, new Set(A1));
      } else if (r.t === 9 && r.ax != null) {
        const n = Math.max(1, Math.ceil(Math.abs(r.bx - r.ax) / 32)), dir = Math.sign(r.by - r.ay);
        const pts = [];
        for (let k = 0; k <= n; k++) pts.push([r.ax + ((r.bx - r.ax) * k) / n, r.ay + ((r.by - r.ay) * k) / n]);
        // 줄은 낮은 쪽으로만 간다 (평평하면 양쪽): 붙은 곳에서 아래쪽 점들로
        for (let i = 0; i <= n; i++) {
          const [x, y] = pts[i];
          const E = nodesIn(x - 24, x + 24, y + 18, y + 110);
          if (!E.length) continue;
          const X = new Set();
          for (let k = 0; k <= n; k++) {
            if (dir > 0 && k < i) continue;
            if (dir < 0 && k > i) continue;
            fromAir(Math.floor(pts[k][0] / CW), Math.round(pts[k][1] + 26), X);
          }
          link(E, X);
        }
      }
    }
  }
  // 앞으로 (입구에서)
  const adj = new Array(NN);
  const reach = new Uint8Array(NN);
  const q = [];
  if (start >= 0) ((reach[start] = 1), q.push(start));
  while (q.length) {
    const a = q.pop();
    const o = (adj[a] = EXTRA[a] ? out(a).concat(EXTRA[a]) : out(a));
    for (const b of o) reach[b] || ((reach[b] = 1), q.push(b));
  }
  const miss = goals.filter((g) => g.n < 0 || !reach[g.n]).map((g) => g.id);
  start < 0 && miss.push("L");
  // 거꾸로 (어느 출구에든 닿을 수 있는가): 닿은 마디들 안에서
  const rev = new Array(NN);
  for (let a = 0; a < NN; a++) if (adj[a]) for (const b of adj[a]) (rev[b] ??= []).push(a);
  const co = new Uint8Array(NN);
  for (const g of [{ n: start }, ...goals]) if (g.n >= 0 && reach[g.n]) ((co[g.n] = 1), q.push(g.n));
  while (q.length) {
    const b = q.pop();
    for (const a of rev[b] ?? []) co[a] || ((co[a] = 1), q.push(a));
  }
  let trapCount = 0;
  const traps = [];
  for (let a = 0; a < NN; a++) if (reach[a] && !co[a]) (trapCount++, traps.push(a));
  // 하늘 구역은 떨어지면 처음 자리로 돌아오므로 갇힘이 아니다
  const trapsBad = P.kind === "sky" ? 0 : trapCount;
  const ok = miss.length === 0 && trapsBad === 0;
  const score = (goals.length + 1 - miss.length) * 1000 - Math.min(999, trapsBad);
  return { ok, score, miss, trapCount: trapsBad, traps: P.kind === "sky" ? [] : traps, nC, nY, colN, NN, reach, co, adj, out, start, goals, C, air, how, tryMode, bodyAir, airC, airD };
}

// ── 고치기 ───────────────────────────────────────────
// 갈 수 있는 곳(a)과 가야 하는 곳(b) 중 가장 가까운 짝을 찾아, 사이가 비었으면 바위 턱을 놓고 막혔으면 굴을 판다
// 한 번에 여러 곳을 고친다 (못 닿은 출구마다 하나, 갇히는 구덩이는 서로 떨어진 곳 3군데까지)
function repair(P, A) {
  const { nC, nY, NN, reach, co, out } = A;
  const X = (n) => nC[n] * CW + 4;
  // 땅속 마디 (지표보다 64px 넘게 아래)
  const ugN = (n) => P.kind === "cave" || (P.h && nY[n] > P.h[Math.min(P.h.length - 1, Math.round(X(n) / Q))] + 64);
  const pairs = [];
  // 가장 가까운 짝 (위로 가는 길은 조금 더 비싸게)
  const closest = (src, dst) => {
    let best = null, bd = 1e18;
    const stepS = Math.max(1, Math.floor(src.length / 700)), stepD = Math.max(1, Math.floor(dst.length / 700));
    const top = [];
    for (let i = 0; i < src.length; i += stepS) {
      const a = src[i], xa = X(a), ya = nY[a];
      for (let k = 0; k < dst.length; k += stepD) {
        const b = dst[k], dx = Math.abs(X(b) - xa), dy = ya - nY[b];
        const cost = dx + (dy > 0 ? dy * 1.25 : -dy * 0.6);
        if (top.length < 24 || cost < top[top.length - 1][0]) {
          top.push([cost, a, b]);
          top.sort((p, q) => p[0] - q[0]);
          top.length > 24 && top.pop();
        }
      }
    }
    // 바깥(지상·하늘)에서는 산을 뚫는 굴로 잇지 않는다: 사이가 거의 비어 있는 짝을 고른다
    for (const [, a, b] of top) {
      if (P.kind === "cave" || (ugN(a) && ugN(b))) return [a, b];
      let rock = 0;
      for (let t = 0.2; t <= 0.8; t += 0.15) P.F.v(lerp(X(a), X(b), t), lerp(nY[a], nY[b], t) - 14) > 0 && rock++;
      if (rock <= 1) return [a, b];
    }
    return top.length ? [top[0][1], top[0][2]] : best;
  };
  let did = false;
  if (A.miss.length) {
    for (const id of A.miss) {
      const g = A.goals.find((q) => q.id === id);
      const gn = g ? g.n : -1;
      if (gn < 0) {
        did = true;
        // 목표 자리에 바닥이 없다: 그 자리를 둥근 방 + 평평한 바닥으로
        const pt = id === "U" ? P.peak : id === "D" ? P.deep : id === "R" ? { x: P.WP - 56, y: P.base ?? FLOOR * TS } : { x: 44, y: P.base ?? FLOOR * TS };
        if (!pt) continue;
        cutShape(P, pt.x - 50, pt.y - 66, pt.x + 50, pt.y, (x, y) => {
          const ex = (x - pt.x) / 1.4, ey = y - (pt.y - 26);
          return 32 - Math.sqrt(ex * ex + ey * ey);
        });
        flatFloor(P, pt.x - 36, pt.x + 36, pt.y, 14, 20, 14);
        continue;
      }
      // 목표 둘레 마디들: 목표에서 앞으로 퍼진 마디 중 목표보다 높거나 비슷한 곳 (거기서는 대개 걸어·떨어져 목표에 닿는다)
      // (전체 그래프를 거꾸로 만들면 닿지 않은 넓은 하늘까지 모두 계산해야 해서 매우 느리다)
      const back = new Uint8Array(NN), q = [gn];
      back[gn] = 1;
      for (let h = 0; h < q.length && q.length < 2000; h++) {
        const b = q[h];
        for (const c of A.adj[b] ?? (A.adj[b] = out(b))) back[c] || ((back[c] = 1), q.push(c));
      }
      const src = [], dst = [];
      for (let n = 0; n < NN; n++) reach[n] ? src.push(n) : back[n] && nY[n] <= nY[gn] + 24 && dst.push(n);
      dst.length || dst.push(gn);
      const pr = src.length && dst.length ? closest(src, dst) : null;
      pr && pairs.push(pr);
    }
  }
  if (A.traps.length && pairs.length < 3) {
    const dst = [];
    for (let n = 0; n < NN; n++) co[n] && dst.push(n);
    // 서로 떨어진 구덩이끼리 묶는다
    const groups = [];
    for (const t of A.traps) {
      const g = groups.find((G) => Math.abs(X(G[0]) - X(t)) < 120 && Math.abs(nY[G[0]] - nY[t]) < 120);
      g ? g.push(t) : groups.push([t]);
    }
    groups.sort((a, b) => b.length - a.length);
    for (const G of groups.slice(0, 3 - pairs.length)) {
      const pr = dst.length ? closest(G, dst) : null;
      pr && pairs.push(pr);
    }
  }
  // 같은 짝을 또 고치려 하면(앞 고치기가 소용없었다) 검사하는 길 그대로를 둥글게 파낸다. 세 번째는 포기
  const tried = (P.tried ??= new Map());
  for (const [a, b] of pairs) {
    const key = `${X(a)},${nY[a]},${X(b)},${nY[b]}`, cnt = (tried.get(key) ?? 0) + 1;
    tried.set(key, cnt);
    // 땅속: 돌 발판 대신 굴을 하나 더 판다 (동굴과 같은 모양 — 평평한 통로·계단·굴뚝)
    if (P.caveRoute && ugN(a) && ugN(b)) {
      if (cnt > 2) continue;
      const C = cellsOf(P);
      P.caveRoute(nC[a], Math.round(nY[a] / BLK), nC[b], Math.round(nY[b] / BLK));
      writeCells(P, C);
      did = !0;
      continue;
    }
    if (cnt === 1) (bridge(P, X(a), nY[a], X(b), nY[b]), (did = !0));
    else if (cnt === 2) {
      // 그래도 안 되면 사이에 디딤 바위를 하나 더 (높이를 반씩 나눈다)
      const xa = X(a), xb = X(b), ya = nY[a], yb = nY[b];
      ledge(P, (xa + xb) / 2 + P.R.range(-10, 10), Math.round(Math.max(ya, yb) - Math.abs(ya - yb) / 2 - 6), P.R.range(36, 56));
      clearPath(P, xa, ya, (xa + xb) / 2, Math.max(ya, yb) - Math.abs(ya - yb) / 2);
      did = !0;
    }
  }
  return did;
}
// 둥근 캡슐 모양으로 파낸다 (선분 두 끝 사이)
function capsule(P, x0, y0, x1, y1, r) {
  const L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
  const n = Math.max(1, Math.ceil(L / 4));
  for (let k = 0; k <= n; k++) {
    const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n;
    cutShape(P, x - r - 2, y - r - 2, x + r + 2, y + r + 2, (px, py) => r - Math.sqrt((px - x) * (px - x) + (py - y) * (py - y)));
  }
}
// 달리며 2단 점프하는 실제 궤적(길찾기가 검사하는 것과 같은 식)을 따라 몸 크기만큼 둥글게 비운다
function clearPath(P, xa, ya, xb, yb) {
  const dir = xb > xa ? 1 : -1, dx = Math.abs(xb - xa);
  let ye = ya;
  for (let s = 0; s <= dx + 0.01; s += 4) {
    const y = ya - hRun(s / VX, !0);
    ye = y;
    const x = xa + dir * s;
    cutShape(P, x - 16, y - 28, x + 16, y + 4, (px, py) => 13.5 - Math.sqrt((px - x) * (px - x) + (py - (y - 12)) * (py - (y - 12))));
  }
  ye < yb && capsule(P, xb, ye - 12, xb, yb - 12, 12);
}
function bridge(P, xa, ya, xb, yb) {
  const { F, R } = P;
  // 사이가 바위로 얼마나 막혔나
  let rock = 0, n = 0;
  for (let t = 0.1; t <= 0.9; t += 0.05) {
    const x = lerp(xa, xb, t), y = lerp(ya, yb, t) - 14;
    F.v(x, y) > 0 && rock++;
    n++;
  }
  const rise = ya - yb, dx = Math.abs(xb - xa), L = Math.sqrt(dx * dx + rise * rise);
  const so = R() * 99;
  const carveAlong = (pts, r0, r1) => {
    let s = 0;
    for (let k = 0; k < pts.length; k++) {
      const [x, y] = pts[k];
      k && (s += 4);
      const r = lerp(r0, r1, 0.5 + 0.5 * P.N.n1(s / 50 + so));
      cutShape(P, x - r * 1.3, y - r - 2, x + r * 1.3, y + r, (px, py) => {
        const ex = (px - x) / 1.2, ey = py - y;
        return r - Math.sqrt(ex * ex + ey * ey);
      });
    }
  };
  // 지표 위(하늘·산 바깥)끼리는 굴을 파지 않는다 — 산을 비스듬히 가르는 상처가 생긴다
  const hS = (x) => (P.h ? P.h[clamp(Math.round(x / Q), 0, P.h.length - 1)] : 1e9);
  const outside = P.kind === "sky" || (P.kind === "ground" && ya < hS(xa) + 30 && yb < hS(xb) + 30);
  if (rock / n > 0.3 && !outside) {
    // 굴: 굽이치고, 굵기가 바뀌고, 바닥은 걸을 수 있게
    carveAlong(meander(P, xa, ya - 16, xb, yb - 16, L > 80 ? 0.8 : 0.3, 70), 17, 25);
    return;
  }
  // 바위 턱 사다리: 한 번에 오를 수 있는 높이·거리로 나누고, 좌우로 엇갈리게 놓는다
  const hops = Math.max(1, Math.ceil(Math.max(rise / 68, dx / 90)));
  if (hops === 1) {
    // 한 번 뛰면 되는데 막혔다: 실제로 뛰는 궤적을 따라 둥글게 깎는다 (머리 위 낮은 천장·튀어나온 바위)
    clearPath(P, xa, ya, xb, yb);
    return;
  }
  // 간격·크기·좌우가 제각각인 바위 턱 (같은 간격으로 쌓인 사다리처럼 보이지 않게)
  const side = R() < 0.5 ? 1 : -1;
  for (let k = 1; k < hops; k++) {
    const t = clamp((k + R.range(-0.22, 0.22)) / hops, 0.08, 0.92);
    const x = lerp(xa, xb, t) + side * (k % 2 ? 1 : -1) * R.range(8, 34), y = Math.round(lerp(ya, yb, t) + R.range(-10, 8));
    // 바깥 하늘에서는 작은 디딤돌 대신 큰 섬
    P.kind !== "cave" && y < (P.h ? P.h[clamp(Math.round(x / Q), 0, P.h.length - 1)] : FLOOR * TS) - 60 ? island(P, x, y, R.range(140, 240), R.range(40, 70), P.prof.islands?.style ?? "rock", { sub: false, keep: false }) : ledge(P, x, y, R.range(30, 72));
  }
}
// 벽에서 튀어나온 바위 턱 (가까운 벽이 없으면 떠 있는 작은 바위)
function ledge(P, x, y, w) {
  const { F, R } = P;
  let wall = 0;
  for (let d = w / 2; d < w / 2 + 44 && !wall; d += 4) {
    if (F.v(x - d, y + 6) > 0 && F.v(x - d, y - 20) > 0) wall = -d;
    else if (F.v(x + d, y + 6) > 0 && F.v(x + d, y - 20) > 0) wall = d;
  }
  // 턱 위 머리 공간 (둥근 천장)
  cutShape(P, x - w / 2 - 10, y - 50, x + w / 2 + 10, y - 1, (px, py) => {
    const ex = (px - x) / (w / 2 + 8), ey = (py - (y - 6)) / 44;
    return (1 - Math.sqrt(ex * ex + ey * ey)) * 24;
  });
  if (wall) {
    const ext = Math.abs(wall) + 12, cx = x + Math.sign(wall) * (ext / 2);
    island(P, cx, y, w + ext, R.range(18, 34), "ledge", { sub: false, keep: false });
  } else island(P, x, y, w, R.range(20, 40), "ledge", { sub: false, keep: false });
}

// ── 결과 정리: 바닥·적 자리·보물·함정 ─────────────────
function finishMeta(P, A) {
  const { nC, nY, NN, reach } = A;
  const NC = A.C.NC;
  // 칸마다 "주 지면" 높이 (px)
  const W = P.W, gy = new Int16Array(W).fill(-1);
  const base = P.base ?? FLOOR * TS;
  for (let t = 0; t < W; t++) {
    const c = t * 2;
    let best = -1, bd = 1e9;
    const ref = P.kind === "ground" ? P.h[Math.min(P.h.length - 1, (t * TS + 8) / Q | 0)] : base;
    for (const cc of [c, c + 1])
      for (let n = A.colN[cc]; n < A.colN[cc + 1]; n++) {
        if (!reach[n] && P.kind !== "ground") continue;
        const dd = Math.abs(nY[n] - ref);
        if (P.kind === "sky" && dd > 48) continue;
        if (P.kind === "cave" && dd > 220) continue;
        dd < bd && ((bd = dd), (best = nY[n]));
      }
    gy[t] = best;
  }
  P.gy = gy;
  // 서 있을 만한 자리 (평평하고 머리 위가 넉넉한 곳)
  const spots = [];
  for (let n = 0; n < NN; n++) {
    if (!reach[n]) continue;
    const c = nC[n], y = nY[n];
    if (c < 8 || c > NC - 8) continue;
    let flat = 0;
    for (const d of [-4, -2, 2, 4]) {
      const cc = c + d;
      for (let m = A.colN[cc]; m < A.colN[cc + 1]; m++) if (Math.abs(nY[m] - y) <= (d === 2 || d === -2 ? 4 : 7)) (flat++, (m = 1e9));
    }
    if (flat < 4 || !A.air(c, y - 48, y - 1)) continue;
    spots.push({ x: c * CW + 4, y });
  }
  P.spots = spots;
  // 함정 자리: 지상의 평평한 자리(분지는 웅덩이·늪)
  P.hzSpots = P.pads.map((p) => ({ x0: p.xa / TS, x1: p.xb / TS, y: p.y, basin: p.basin, dungeon: p.dungeon }));
}

// ── 조각 그리기 (엔진에 넘길 칸 격자·높이·물건) ─────────
// r: 조각 칸 격자(32 × Ft), l: 땅 높이(아래에서 센 값), s: 천장 줄
export function chunk(z, S, r, l, s, o) {
  const P = planOf(z, o);
  return drawChunk(P, z, S, r, l, s, o);
}
const HZ = { spikes: "spikes", poison: "poison", quicksand: "quicksand", ice: "ice", firetrap: "fireJet" };
// 조각 하나를 그리는 데 필요한 것만 (지형 띠 그림: 밀도장 · 재질 · 소품 + 지하 표시) — 조각을 다 만들지 않고 미리 그릴 때도 쓴다 (glue/ahead.js)
export function bandSrc(P, z, S, o) {
  const vt = 32, x0 = (S - z.c0) * vt * TS, F = P.F, Ft = o.Ft, out = { fine: null, ug: null };
  const inR = (r) => r.x1 > x0 - 40 && r.x0 < x0 + vt * TS + 40;
  out.fine = { F, x0, kind: P.kind, pkey: P.pkey, render: P.prof.render, zone: z.id, ox: x0, mats: (P.mats ?? []).filter(inR), walls: (P.walls ?? []).filter((r) => r.x1 > x0 - 140 && r.x0 < x0 + vt * TS + 140), spec: (P.spec ?? []).filter(inR), props: (P.props ?? []).filter((p) => { const m = p.lm ? p.s * 0.9 + 16 : 96; return p.x > x0 - m && p.x < x0 + vt * TS + m; }) };
  if (P.kind === "cave") out.ug = { top: 0, biome: o.biome, entrances: [], surface: new Array(vt).fill(0) };
  else if (P.kind === "ground")
    out.ug = {
      top: P.ugTop,
      biome: o.biome,
      entrances: [],
      surface: Array.from({ length: vt }, (_, x) => Math.floor(P.h[Math.min(P.h.length - 1, ((x0 + x * TS + 8) / Q) | 0)] / TS)),
      // 4px마다 지표 높이(px): 뒷벽은 지표 아래 덮인 곳에만, 땅속 암석은 지표에서 일정 깊이 아래부터
      surfPx: Array.from({ length: (vt * TS) / Q + 1 }, (_, k) => Math.round((P.hu ??= ugSurf(P))[Math.min(P.h.length - 1, x0 / Q + k)])),
    };
  else out.ug = { top: Ft + 20, biome: null, entrances: [], surface: [] };
  return out;
}
export function drawChunk(P, z, S, r, l, s, o) {
  const { Ft, fe, ze } = o;
  const vt = 32, base = (S - z.c0) * vt, x0 = base * TS;
  const F = P.F;
  // 칸 격자: 칸 가운데가 바위면 바위 (예전 시스템·AI용 근사)
  for (let y = 0; y < Ft; y++)
    for (let x = 0; x < vt; x++) r[y * vt + x] = F.v(x0 + x * TS + 8, y * TS + 8) > 0 ? fe : ze;
  const gy = new Int16Array(vt), flat = new Uint8Array(vt);
  for (let x = 0; x < vt; x++) {
    const v = P.gy[base + x];
    gy[x] = v;
    l[x] = v >= 0 ? Ft - Math.floor(v / TS) : 0;
    // 천장 (동굴): 주 지면 위 바위의 아랫면
    let c = 0;
    if (P.kind === "cave" && v > 0) {
      for (let yy = v - HEAD; yy > 0; yy -= 2)
        if (F.solid(x0 + x * TS + 8, yy)) {
          c = Math.floor(yy / TS) + 1;
          break;
        }
    }
    s[x] = c;
    // 칸 전체가 평평한가 (±1px) — 함정·행사·상자를 놓아도 되는 칸
    if (v >= 0 && v % TS === 0) {
      let ok = true;
      for (let px = 0; px < TS && ok; px += 3) ok = F.solid(x0 + x * TS + px, v) && !F.solid(x0 + x * TS + px, v - 1);
      flat[x] = ok ? 1 : 0;
    }
  }
  const R = rng((P.seed ^ Math.imul(S + 1, 0x85ebca6b)) >>> 0);
  const out = { clouds: [], chests: [], spawns: [], hazards: [], peak: null, deep: null, ug: null, natural: 1 };
  Object.assign(out, bandSrc(P, z, S, o));
  out.gy = gy;
  out.flat = flat;
  out.trees = (P.trees ?? []).filter((T) => T.x + T.w / 2 + 8 > x0 && T.x - T.w / 2 - 8 < x0 + vt * TS).map((T) => ({ key: T.key, x: (T.x - x0 - 8) / TS, py: T.y, row: Math.floor(T.y / TS), nat: 1 }));
  const inC = (px) => px >= x0 && px < x0 + vt * TS;
  // ▲·▼ 문
  // 문 자리는 맵 맨 위·맨 아래로 옮겨질 수 있다 (relocateExits) — 정해진 조각이 아니라 문이 든 조각에 둔다
  if (P.peak && o.up >= 0 && inC(P.peak.x)) {
    out.peak = { x: Math.floor((P.peak.x - x0) / TS), row: P.peak.y / TS, py: P.peak.y };
    P.chest && inC(P.chest.x) && out.chests.push({ x: Math.floor((P.chest.x - x0) / TS), row: P.chest.y / TS, py: P.chest.y, tier: R() < 0.35 ? 2 : 1 });
  }
  if (P.deep && o.down >= 0 && inC(P.deep.x)) out.deep = { x: Math.floor((P.deep.x - x0) / TS), row: P.deep.y / TS, py: P.deep.y };
  // 지하 표시 (뒷벽·어둠)
  // 적·보물 자리
  if (!o.arena) {
    const near = (g, p) => g && Math.abs(g.x - p.x) < 5 && Math.abs(g.row - p.row) < 3;
    // 방 역할: 쉼터·성소엔 적이 없고, 전투 방엔 하나 더, 보물 방·보물 섬엔 상자
    const tags = P.roomTags ?? [];
    const tagOf = (p) => tags.find((t) => p.x >= t.x0 && p.x < t.x1 && p.y >= t.y0 && p.y <= t.y1);
    const spots = P.spots.filter((p) => inC(p.x) && (P.kind !== "ground" || Math.abs(p.y - P.gy[Math.floor(p.x / TS)]) > 20) && !["rest", "sanctum"].includes(tagOf(p)?.role) && (!P.bp || ["arena", "vista", "treasure", "trap"].includes(tagOf(p)?.role)));
    const pick = () => spots.splice(Math.floor(R() * spots.length), 1)[0];
    const mk = (p) => ({ x: Math.floor((p.x - x0) / TS), row: Math.floor((p.y - 1) / TS), py: p.y });
    // 층별 몬스터가 정해진 구역(그래스메어): 구역 전체를 한 번에 짠 배치에서 이 조각 몫만 꺼낸다
    const L = z.reg?.layers;
    if (L) {
      const rs = o.runSeed >>> 0;
      P.enc?.rs === rs || (P.enc = planEnc(P, z, rs));
      out.planned = 1;
      for (const c of P.enc.camps)
        c.pts.forEach((p, k) => {
          if (!inC(p.x)) return;
          const q = mk(p);
          out.spawns.push({ ...q, ox: p.x - (x0 + q.x * TS + 8), fy: flyY(F, p.x, p.y), layer: c.lay, enemy: c.type, lead: k === 0, big: c.big ? 1 : 0, camp: c.key, elite: c.elite, guard: c.guard });
        });
      for (const c of P.enc.chests) inC(c.x) && out.chests.push({ ...mk(c), tier: c.tier, camp: c.key, planned: 1 });
    }
    for (let k = 0, n = P.kind === "ground" ? 2 : 4; k < n && spots.length && !L; k++) {
      const p = mk(pick());
      p && !near(out.peak, p) && !near(out.deep, p) && out.spawns.push(p);
    }
    // 설계도 구역: 상자는 보물 방에만 (아래)
    for (let k = 0; k < 2 && spots.length && !P.bp && !L; k++) {
      const p = mk(pick());
      p && !near(out.peak, p) && !near(out.deep, p) && R() < 0.12 && out.chests.push({ ...p, tier: R() < 0.12 ? 2 : R() < 0.45 ? 1 : 0 });
    }
    for (const t of tags) {
      if (!L && t.role === "arena" && t.x1 > x0 && t.x0 < x0 + vt * TS) {
        const c = spots.filter((p) => tagOf(p) === t);
        if (c.length) {
          const p = mk(c[Math.floor(R() * c.length)]);
          !near(out.peak, p) && !near(out.deep, p) && out.spawns.push(p);
        }
      }
      const cx = (t.x0 + t.x1) / 2;
      if (L || t.role !== "treasure" || t.x1 <= x0 - 600 || t.x0 >= x0 + vt * TS + 600) continue;
      const c = P.spots.filter((p) => p.x >= t.x0 && p.x < t.x1 && p.y >= t.y0 && p.y <= t.y1).sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0];
      c && inC(c.x) && out.chests.push({ ...mk(c), tier: t.big ? 2 : R() < 0.4 ? 2 : 1 });
    }
    P.kind === "sky" && !L && R() < 0.7 && out.spawns.push({ x: 4 + Math.floor(R() * 24), row: 50 + Math.floor(R() * 40), fly: 1 });
    // 지상 함정: 평평한 자리에만 (분지는 웅덩이·늪, 언덕 위는 가시·불기둥·얼음)
    if (P.kind === "ground" && o.patterns) {
      const pool = Object.entries(o.patterns).filter(([k]) => HZ[k]);
      for (const hz of P.hzSpots) {
        const a = Math.max(hz.x0, base), b = Math.min(hz.x1, base + vt);
        if (hz.dungeon) {
          if (b - a >= 2) out.hazards.push({ type: "spikes", x: a - base, row: hz.y / TS, py: hz.y, w: b - a, natural: 1 });
          continue;
        }
        if (b - a < 2 || !pool.length) continue;
        let tot = pool.reduce((s2, [, w]) => s2 + w, 0) * R();
        let pickK = pool[0][0];
        for (const [k2, w] of pool) if ((tot -= w) <= 0) ((pickK = k2), (tot = 1e9));
        if (hz.basin && (pickK === "spikes" || pickK === "firetrap")) {
          const wet = pool.find(([k2]) => k2 === "poison" || k2 === "quicksand" || k2 === "ice");
          wet && (pickK = wet[0]);
        }
        const type = HZ[pickK];
        const row = hz.y / TS;
        if (type === "fireJet") {
          for (const xx of [a + 1, a + 4]) xx < b && flat[xx - base] && out.hazards.push({ type, x: xx - base, row, py: hz.y, w: 1, natural: 1 });
        } else {
          const w = Math.min(b - a - 1, type === "spikes" ? R.int(1, 3) : R.int(2, 4));
          const xx = a + Math.floor(R() * (b - a - w));
          let okW = true;
          for (let q = xx; q < xx + w; q++) okW = okW && !!flat[q - base];
          okW && w > 0 && out.hazards.push({ type, x: xx - base, row, py: hz.y, w, natural: 1 });
        }
      }
    }
  }
  // 채집 노드 (3단계): 구역 하나를 탐험마다 한 번 짜고 이 조각 몫만 (보스 방 · 문 둘레 · 입구 앞은 planNodes가 뺀다)
  if (!o.arena) {
    const rs = (o.runSeed ?? 0) >>> 0;
    P.nodePlan?.rs === rs || (P.nodePlan = { rs, list: planNodes(P, z, rs, layerAt, bossBox) });
    out.nodes = P.nodePlan.list.filter((n) => inC(n.x)).map((n) => ({ ...n, ox: n.x - x0 }));
  }
  // ④ 보스 방·복도에는 적·상자·함정을 두지 않는다 (보스가 따로 나온다)
  if (P.boss) {
    const bb = bossBox(P), inB = (q) => { const gx = x0 + q.x * TS + 8, gy = q.py ?? q.row * TS; return gx > bb.x0 && gx < bb.x1 && gy > bb.y0 && gy < bb.y1; };
    out.spawns = out.spawns.filter((q) => !inB(q));
    out.chests = out.chests.filter((q) => !inB(q));
    out.hazards = out.hazards.filter((q) => !inB(q));
  }
  // 시험장: 상자 · 함정 · 적 자리 없음 (도구 창으로만 꺼낸다)
  if (z.arena) (out.chests = []), (out.hazards = []), (out.spawns = []);
  return out;
}

// ── 층 (하늘섬 · 땅 · 지하) ─────────────────────────
// 지상 구역: 지표(P.h)보다 120px(약 7칸) 넘게 위면 하늘섬, 64px(4칸) 넘게 아래면 지하
export function layerAt(P, x, y) {
  if (P.kind === "ground" && P.h) {
    const h = P.h[Math.max(0, Math.min(P.h.length - 1, Math.round(x / Q)))];
    return y < h - 120 ? "sky" : y > h + 64 ? "under" : "ground";
  }
  // 하늘·동굴 구역: 설 수 있는 자리 높이를 셋으로 나눈 띠 (하늘 = 위 high · 가운데 mid · 아래 low / 동굴 = 윗층 top · 가운데 mid · 아랫층 bot)
  const B = (P.bands ??= bandsOf(P));
  const k = y < B[0] ? 0 : y < B[1] ? 1 : 2;
  return P.kind === "sky" ? ["high", "mid", "low"][k] : ["top", "mid", "bot"][k];
}
function bandsOf(P) {
  const ys = (P.spots ?? []).map((p) => p.y).sort((a, b) => a - b);
  if (ys.length < 6) return [P.HP / 3, (P.HP * 2) / 3];
  // 하늘 구역 맨 아래 일자 바닥은 세지 않는다 (자리가 많아 띠가 쏠린다)
  const yMax = ys[ys.length - 1], L = P.kind === "sky" ? ys.filter((y) => y < yMax - 24) : ys;
  const q = (t) => L[Math.min(L.length - 1, Math.floor(L.length * t))];
  return [q(1 / 3), q(2 / 3)];
}
// 나는 몬스터가 떠 있을 높이: 머리 위가 트인 만큼 (최대 64px)
function flyY(F, x, y) {
  let top = y;
  for (let yy = y - 8; yy >= y - 104; yy -= 8) {
    if (F.solid(x, yy)) break;
    top = yy;
  }
  return Math.round(y - Math.min(64, Math.max(0, y - top - 32)));
}
// ── 구역 단위 적·상자 배치 ──────────────────────────
// 층마다 사는 몬스터가 다르고(z.reg.layers), 몬스터는 무리(진영) 단위로 서로 떨어뜨려 놓는다.
//   - 입구·출구 둘레, ▲·▼ 문 둘레, 쉼터·성소, 보스 방 앞은 비운다
//   - 전투 방(arena)에는 먼저 큰 무리를 둔다
//   - 상자: 땅은 무리 뒤(지키는 상자), 하늘섬은 가장 높은 섬, 지하는 가장 깊은 굴 — 층마다 고르게
// 탐험마다(rs) 무리 자리·종류·상자 자리가 바뀐다. 지형은 그대로
// 띠마다: 무리 사이 간격 · 구역(8192px) 하나에 무리 수 상한 · 따로 놓는 상자 수 (하늘·동굴 구역의 세 띠는 기본값)
const ENC_GAP = { ground: 340, sky: 360, under: 380 }, GAP0 = 380;
const CAMP_N = { ground: 18, sky: 22, under: 26 }, CAMP0 = 20;
const CHEST_N = { ground: 5, sky: 4, under: 4 }, CHEST0 = 4;
function planEnc(P, z, rs) {
  const R = rng((P.seed ^ Math.imul((rs ^ 0x51ed27) + 1, 0x27d4eb2d)) >>> 0);
  const L = z.reg.layers, ring = z.ring ?? 1, dg = z.kind === "dungeon";
  const tags = P.roomTags ?? [];
  const tagOf = (p) => tags.find((t) => p.x >= t.x0 && p.x < t.x1 && p.y >= t.y0 && p.y <= t.y1);
  const safe = dg ? 360 : 760, end = Math.min(P.WP - safe, P.arenaFrom - 260);
  const doors = [P.peak, P.deep].filter(Boolean);
  const BANDS = Object.keys(L), LAY = (x, y) => (dg ? BANDS[["top", "mid", "bot"].indexOf(layerAt(P, x, y)) % BANDS.length] : layerAt(P, x, y)), cand = Object.fromEntries(BANDS.map((b) => [b, []]));
  // 정말 설 수 있는 자리만 (발밑 바로 아래 땅, 발목 위 공기)
  const stand = (p) => P.F.solid(p.x, p.y + 3) && !P.F.solid(p.x, p.y - 6);
  for (const p of P.spots) {
    if (p.x < safe || p.x > end || !stand(p)) continue;
    if (doors.some((d) => Math.abs(d.x - p.x) < 180 && Math.abs(d.y - p.y) < 140)) continue;
    const role = tagOf(p)?.role;
    // 쉼터·성소·시련(장치를 다루는 길)엔 무리를 세우지 않는다
    if (role === "rest" || role === "sanctum" || role === "trial") continue;
    cand[LAY(p.x, p.y)]?.push({ x: p.x, y: p.y, role });
  }
  // 언덕진 지표는 "평평한 자리"가 드물다: 완만한 주 지면 칸도 지표 후보로 (머리 위 40px 트임)
  if (P.kind === "ground" && P.gy)
    for (let t = 1; t < P.W - 1; t++) {
      const y = P.gy[t], x = t * TS + 8;
      if (y <= 0 || x < safe || x > end || Math.abs(P.gy[t - 1] - P.gy[t + 1]) > 8 || P.F.solid(x, y - 40) || P.F.solid(x, y - 20) || P.F.solid(x, y - 6) || !P.F.solid(x, y + 3)) continue;
      if (doors.some((d) => Math.abs(d.x - x) < 180 && Math.abs(d.y - y) < 140) || layerAt(P, x, y) !== "ground") continue;
      const role = tagOf({ x, y })?.role;
      role !== "rest" && role !== "sanctum" && role !== "trial" && cand.ground?.push({ x, y, role });
    }
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const far = (list, p, d) => list.every((q) => Math.hypot(q.x - p.x, (q.y - p.y) * 1.4) >= d);
  const pickW = (list) => {
    let t = list.reduce((s, e) => s + (e.w ?? 1), 0) * R();
    for (const e of list) if ((t -= e.w ?? 1) <= 0) return e;
    return list[0];
  };
  const camps = [], chests = [], extra = Object.fromEntries(BANDS.map((b) => [b, []]));
  for (const lay of BANDS) {
    const pool = L[lay]?.enemies, C = cand[lay];
    if (!pool?.length || !C.length) continue;
    const gap = dg ? 340 : ENC_GAP[lay] ?? GAP0, mine = [];
    const order = shuffle(C.slice()).sort((a, b) => (b.role === "arena") - (a.role === "arena"));
    for (const p of order) far(mine, p, gap) && mine.push(p);
    // 상한을 넘으면 전투 방 무리는 남기고, 나머지는 가로로 고르게 솎는다
    const cap = Math.max(2, Math.round((CAMP_N[lay] ?? CAMP0) * (P.WP / 8192) * (dg ? 1.6 : 1)));
    if (mine.length > cap) {
      const keep = mine.filter((p) => p.role === "arena").slice(0, cap), rest = mine.filter((p) => p.role !== "arena").sort((a, b) => a.x - b.x);
      const need = cap - keep.length;
      for (let i = 0; i < need; i++) keep.push(rest[Math.floor(((i + R() * 0.8 + 0.1) * rest.length) / need)]);
      mine.length = 0;
      mine.push(...keep);
    }
    for (const p of mine) {
      const big = p.role === "arena", E = pickW(pool);
      const [a, b] = E.pack ?? [1, 2];
      let n = a + Math.floor(R() * (b - a + 1)) + (big || dg ? 1 : 0);
      ring >= 2 && R() < 0.3 && n++;
      // 무리: 같은 턱 위(높이 차 6px 안), 22px 넘게 서로 떨어진 자리
      const pts = [p];
      for (const q of shuffle(C.filter((q) => Math.abs(q.y - p.y) <= 6 && Math.abs(q.x - p.x) <= 120)))
        if (pts.length < n && pts.every((r) => Math.abs(r.x - q.x) >= 22)) pts.push(q);
      camps.push({ id: camps.length, lay, type: E.id, pts, big });
    }
    // 땅: 무리 뒤 40~110px 자리 (그 무리가 지키는 상자)
    if (dg || lay !== "ground") continue;
    for (const c of shuffle(camps.filter((c) => c.lay === "ground"))) {
      const h = c.pts[0], q = C.filter((q) => Math.abs(q.y - h.y) <= 10 && Math.abs(q.x - h.x) >= 40 && Math.abs(q.x - h.x) <= 110 && c.pts.every((r) => Math.abs(r.x - q.x) >= 18));
      q.length && extra.ground.push(q[Math.floor(R() * q.length)]);
    }
  }
  // ── 상자: 보물 방 + 층마다 몇 개. 모든 상자에 지키는 무리를 붙이고, 무리 세기 = 상자 등급 ──
  //   0 나무(작은 무리) · 1 철(3마리) · 2 황금(정예 우두머리) · 3 전설(정예 종 + 특성 둘)
  //   찾기 어려운 상자(높은 하늘섬·깊은 지하·큰 보물 방)일수록 높은 등급
  if (!dg) {
    for (const t of tags) {
      if (t.role !== "treasure") continue;
      const cx = (t.x0 + t.x1) / 2;
      const c = P.spots.filter((p) => p.x >= t.x0 && p.x < t.x1 && p.y >= t.y0 && p.y <= t.y1).sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0];
      const lay = layerAt(P, c?.x ?? 0, c?.y ?? 0);
      c && cand[lay] && chests.push({ x: c.x, y: c.y, lay, big: t.big ? 1 : 0, elite: t.elite ? 1 : 0, safe: t.safe ? 1 : 0 });
    }
    for (const lay of BANDS) {
      const C = cand[lay];
      let list = extra[lay];
      if (lay !== "ground") {
        // 위쪽 띠(하늘섬·하늘 구역)는 높은 곳부터, 아래쪽 띠(지하·동굴)는 깊은 곳부터 (위·아래 30% 안에서 고른다)
        const up = lay === "sky" || P.kind === "sky";
        const s2 = C.slice().sort((a, b) => (up ? a.y - b.y : b.y - a.y));
        list = shuffle(s2.slice(0, Math.max(6, Math.ceil(s2.length * 0.3))));
      }
      const want = CHEST_N[lay] ?? CHEST0;
      let n = 0;
      for (const q of list) {
        if (n >= want) break;
        if (!far([...chests, ...doors], q, 600)) continue;
        chests.push({ x: q.x, y: q.y, lay });
        n++;
      }
    }
    // 지키는 무리: 가까운 무리(260px 안, 같은 층)를 쓰고, 없으면 상자 옆에 새로 세운다
    const allSp = Object.fromEntries(BANDS.map((b) => [b, []]));
    for (const p of P.spots) stand(p) && allSp[layerAt(P, p.x, p.y)]?.push(p);
    for (const c of cand.ground ?? []) allSp.ground.push(c);
    const pickNear = (lay, p) => {
      let q = allSp[lay].filter((q) => Math.abs(q.y - p.y) <= 12 && Math.abs(q.x - p.x) >= 40 && Math.abs(q.x - p.x) <= 170);
      q.length || (q = allSp[lay].filter((q) => Math.abs(q.x - p.x) >= 30 && Math.hypot(q.x - p.x, q.y - p.y) <= 220));
      return q.length ? q[Math.floor(R() * q.length)] : null;
    };
    for (const c of chests) {
      // 거점 안 상자: 지키는 무리 없이
      if (c.safe) continue;
      const pool = L[c.lay]?.enemies;
      let g = camps.filter((k) => k.lay === c.lay).map((k) => [k, Math.hypot(k.pts[0].x - c.x, (k.pts[0].y - c.y) * 1.5)]).filter(([, d]) => d < 260).sort((a, b) => a[1] - b[1])[0]?.[0];
      if (!g && pool?.length) {
        const p = pickNear(c.lay, c);
        if (p) {
          const E = pickW(pool);
          g = { id: camps.length, lay: c.lay, type: E.id, pts: [{ x: p.x, y: p.y }], big: !1 };
          camps.push(g);
        }
      }
      g && (c.camp = g.id);
    }
    // 등급 나누기: 지키는 무리가 있는 상자만, 찾기 어려운 순서로 줄 세우고 높은 등급부터 (무방비 상자는 나무)
    const surf = (x) => (P.h ? P.h[Math.max(0, Math.min(P.h.length - 1, Math.round(x / Q)))] : P.HP / 2);
    // 찾기 어려운 정도: 지상 구역은 지표에서 멀수록, 하늘 구역은 높을수록, 동굴 구역은 깊을수록
    const remote = (c) => (P.kind === "sky" ? P.HP - c.y : P.kind === "cave" ? c.y : c.lay === "sky" ? surf(c.x) - c.y : c.lay === "under" ? c.y - surf(c.x) : R() * 1500);
    // 정예 방(설계에서 정한 곳)은 가장 높은 등급부터
    for (const c of chests) c.score = remote(c) + (c.big ? 900 : 0) + (c.elite ? 1e6 : 0) + R() * 600;
    const gd = chests.filter((c) => c.camp != null).sort((a, b) => b.score - a.score), N = gd.length;
    // 방이 많은 구역이라고 좋은 상자가 몰리지 않게 구역마다 상한 (balance.js)
    const cap = BAL.CHEST_CAP((z.lvl ?? 0) + 1), nL = Math.min(cap[3], Math.max(1, Math.round(N * 0.12))), nG = Math.min(cap[2], Math.round(N * 0.28)), nI = Math.min(cap[1], Math.round(N * 0.35));
    gd.forEach((c, i) => (c.tier = i < nL ? 3 : i < nL + nG ? 2 : i < nL + nG + nI ? 1 : 0));
    for (const c of chests) c.camp == null && (c.tier = 0);
    // 띠마다 철 상자 하나는 (그 띠에서 가장 찾기 어려운 상자)
    for (const b of BANDS) {
      const gg = gd.filter((c) => c.lay === b);
      gg.length && !gg.some((c) => c.tier >= 1) && (gg[0].tier = 1);
    }
    for (const c of gd) camps[c.camp].guard = Math.max(camps[c.camp].guard ?? -1, c.tier);
    // 무리 세기를 상자 등급에 맞춘다
    for (const g of camps) {
      if (g.guard == null) continue;
      const C = allSp[g.lay], p = g.pts[0], pool = L[g.lay]?.enemies ?? [];
      // 지기 종류: 나무 = 가장 약한 것 · 철 = 중간까지 · 황금·전설 = 가장 센 것
      if (pool.length) {
        const ts = pool.map((e) => e.t ?? 1), lo = Math.min(...ts), hi = Math.max(...ts);
        const ok = pool.filter((e) => (g.guard === 0 ? (e.t ?? 1) === lo : g.guard === 1 ? (e.t ?? 1) <= Math.max(lo, 2) : (e.t ?? 1) === hi));
        ok.length && !ok.some((e) => e.id === g.type) && (g.type = pickW(ok).id);
      }
      const want = g.guard === 0 ? 2 : 3 + (g.guard === 3 ? 1 : 0);
      if (g.guard === 0) g.pts.length = Math.min(g.pts.length, 2);
      for (const q of shuffle(C.filter((q) => Math.abs(q.y - p.y) <= 6 && Math.abs(q.x - p.x) <= 130)))
        if (g.pts.length < want && g.pts.every((r) => Math.abs(r.x - q.x) >= 22)) g.pts.push(q);
      g.elite = g.guard >= 3 ? 2 : g.guard === 2 ? 1 : 0;
    }
  }
  if (!dg) {
    const wood = shuffle(chests.filter((c) => !c.tier && !c.safe)), drop = new Set(wood.slice(BAL.CHEST_CAP((z.lvl ?? 0) + 1)[0]));
    for (const c of drop) c.camp != null && chests.every((q) => q === c || drop.has(q) || q.camp !== c.camp) && (camps[c.camp].guard = null);
    for (let i = chests.length - 1; i >= 0; i--) drop.has(chests[i]) && chests.splice(i, 1);
  }
  for (const c of camps) c.key = `${z.id}#${rs}#${c.id}`;
  for (const c of chests) c.camp != null && (c.key = camps[c.camp].key);
  return { rs, camps, chests };
}

// 땅속 뒷벽이 시작하는 높이 (4px 칸마다): 지표선(P.h) 아래라도 옆으로 176px 안에서 하늘과 트인 공기(처마·문간·굴 입구 지붕 밑)는
// 바깥으로 보고 그 아래부터 뒷벽을 칠한다 (하늘에 네모난 벽이 생기지 않게)
function ugSurf(P) {
  const hu = Float32Array.from(P.h), sol = (x, y) => P.F.solid(x, y), H = (x) => P.h[Math.max(0, Math.min(P.h.length - 1, Math.round(x / Q)))];
  for (let i = 0; i < P.h.length; i++) {
    const x = i * Q + 2, h = P.h[i];
    let low = h;
    for (let y = h + 8; y < h + 960; y += 8) {
      if (sol(x, y)) continue;
      let open = !1;
      for (const d of [-1, 1]) {
        for (let k = 8; k <= 176 && !open; k += 8) {
          const xx = x + d * k;
          if (sol(xx, y)) break;
          y < H(xx) - 4 && (open = !0);
        }
        if (open) break;
      }
      open && (low = y + 8);
    }
    hu[i] = low;
  }
  return hu;
}
// ── 엔진 바깥(도구·검사)용 ───────────────────────────
export const sampleSolid = (P, x, y) => P.F.solid(x, y);
