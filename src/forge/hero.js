// 주인공 관절 그림 (퀄리티 계획 ①, 2026-12-03)
//   · 그림판 48×48 (몸 크기·충돌은 그대로, 여백만 늘려 망토·큰 동작이 잘리지 않게). 발바닥 줄 = 47, 가운데 = 24
//     옛 32×32 그림의 좌표 + (8, 16) = 새 좌표
//   · 포즈 = 관절 좌표: 몸통 위치 · 손 · 발을 정하면 팔꿈치·무릎은 뼈 길이를 지키며 IK로 푼다. 모든 관절은 정수 칸으로 맞춰 떨림 없음
//   · 겹 3장: 망토(뒤) / 몸(뒷팔·뒷다리·몸통·앞다리·자락·모피 깃·머리) / 앞팔(무기 위)
//     무기 그림은 몸과 앞팔 사이에 낀다 → 손가락이 손잡이를 감싼다
//   · 텍스처: hero_<갑옷>_cape · _body · _arm · _full(세 겹 합침: 잔상·분신용) — 장비한 갑옷만 굽는다
//            player_<갑옷> = 창(UI)용 합친 그림 (대기 장면만, 모든 갑옷)
import { PARTS as C } from "./char.js";
import { MOVES, STEPS } from "./heropose.js";

export const HW = 48, HH = 48, OX = 8, OY = 16;
const LU = 4.0, LF = 4.0; // 위팔 · 아래팔
const LT = 3.0, LS = 3.0; // 허벅지 · 정강이(발목까지)

// ── 2관절 IK: 시작 s에서 목표 t로, 길이 a·b. pick(후보1, 후보2) → 고른 관절 ──
function ik(sx, sy, tx, ty, a, b, pick) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy);
  const max = a + b - 0.05, min = Math.abs(a - b) + 0.05;
  if (d < 1e-6) (dx = 0), (dy = 1), (d = 1e-6);
  const ux = dx / d, uy = dy / d;
  const dd = Math.max(min, Math.min(max, d));
  const ex = sx + ux * dd, ey = sy + uy * dd; // 닿을 수 있게 줄인 끝점
  const p = (a * a - b * b + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, a * a - p * p));
  const bx = sx + ux * p, by = sy + uy * p;
  const c1 = [bx - uy * h, by + ux * h], c2 = [bx + uy * h, by - ux * h];
  return { j: pick(c1, c2), end: [ex, ey] };
}
const R = Math.round;
// 오른쪽을 보는 몸에서 c1 = 어깨→손 방향의 왼쪽 수직(팔꿈치가 사람 팔처럼 굽는 쪽), c2 = 오른쪽 수직(무릎이 앞으로 굽는 쪽)
const first = (c1) => c1, second = (c1, c2) => c2;

// ── 포즈 → 관절 (모두 48 그림판 좌표) ──
//   x,y: 몸통 왼쪽 위 · sq: 웅크림(몸통이 짧아짐) · hip: 엉덩이 줄 · hd: 머리 이동 [dx,dy]
//   fh/bh: 앞·뒤 손 · ff/bf: 앞·뒤 발(신 바닥) · fe/be: 팔꿈치 방향(1 아래 · -1 위) · fk/bk: 무릎(1 앞 · -1 뒤)
//   ft/bt: 발끝(1 앞 · -1 뒤 · 0 세움) · cape: 망토 날림 · w: 무기 {a 각도, back 등 뒤}
export function solve(P) {
  const x = P.x ?? 20, y = P.y ?? 31, sq = P.sq ?? 0, hip = P.hip ?? 39;
  const sF = [x + 7, y + 1 - sq], sB = [x + 1, y + 1 - sq], hF = [P.hfx ?? x + 6, hip], hB = [P.hbx ?? x + 2, hip];
  const fh = P.fh ?? [sF[0] + 1, sF[1] + 7], bh = P.bh ?? [sB[0] + 1, sB[1] + 7];
  const ff = P.ff ?? [25, 47], bf = P.bf ?? [21, 47];
  const aF = ik(sF[0], sF[1], fh[0], fh[1], LU, LF, (P.fe ?? 1) > 0 ? first : second);
  const aB = ik(sB[0], sB[1], bh[0], bh[1], LU, LF, (P.be ?? 1) > 0 ? first : second);
  const lF = ik(hF[0], hF[1], ff[0] + 0.5, ff[1] - 3, LT, LS, (P.fk ?? 1) > 0 ? second : first);
  const lB = ik(hB[0], hB[1], bf[0] + 0.5, bf[1] - 3, LT, LS, (P.bk ?? 1) > 0 ? second : first);
  const rr = (p) => [R(p[0]), R(p[1])];
  return {
    x, y, sq, hip, hd: P.hd ?? [0, 0],
    sF, sB, eF: rr(aF.j), eB: rr(aB.j), hFp: rr(aF.end), hBp: rr(aB.end),
    hipF: hF, hipB: hB, kF: rr(lF.j), kB: rr(lB.j),
    fF: [R(lF.end[0] - 0.5), R(lF.end[1] + 3)], fB: [R(lB.end[0] - 0.5), R(lB.end[1] + 3)],
    ft: P.ft ?? 1, bt: P.bt ?? 1, cape: P.cape ?? 0, lying: P.lying, w: P.w, ready: P.ready,
  };
}

// 옛 포즈(main.js As: dy·lean·bl·fl·arm·barm·cape) → 새 포즈. 1-1에서 같은 자리인지 겹쳐 보는 데 쓴다
export function fromOld(A) {
  const dy = A.dy, sq = A.squash ?? 0, x = 20 + A.lean, y = 31 + dy + sq;
  const H = C.HAND, a = H[A.arm] ?? H.down, b = H[A.barm] ?? H.down;
  const sF = [x + 7, y + 1 - sq], sB = [x + 1, y + 1 - sq];
  return { x, y, sq, hip: 39 + dy, fh: [sF[0] + a[0], sF[1] + a[1]], bh: [sB[0] + b[0], sB[1] + b[1]], ff: [25 + A.fl[0], 47 - A.fl[1]], bf: [21 + A.bl[0], 47 - A.bl[1]], cape: A.cape ?? 0, lying: A.lying };
}

// ── 그리기 ──
// 누운 몸 (죽음 마지막 장): 옛 그림과 같은 모양을 48 그림판 아래쪽에
function lyingBody(b, P, lying) {
  const y = 43, o = 8;
  b.rect(o + 6, y - 1, 14, 3, P.cape);
  b.rect(o + 10, y - 4, 10, 5, P.tunic);
  b.rect(o + 10, y, 10, 1, C.LEATHER[1]);
  b.rect(o + 20, y - 3, 5, 4, P.pants);
  b.rect(o + 25, y - 2, 2, 3, C.LEATHER[2]);
  b.ellipse(o + 7, y - 2, 3.2, 3, C.SKIN);
  b.poly([[o + 3, y - 5], [o + 9, y - 6], [o + 8, y - 2], [o + 3, y]], P.hair[1]);
  P.beard && b.rect(o + 7, y, 4, 2, P.hair[1]);
  if (lying === 2) for (let i = 0; i < b.buf.length; i++) {
    const r = b.buf[i];
    if (r >>> 24) { const k = 0.72; b.buf[i] = ((255 << 24) | (R(((r >> 16) & 255) * k) << 16) | (R(((r >> 8) & 255) * k) << 8) | R((r & 255) * k)) >>> 0; }
  }
}
// 앞팔 외곽선: 몸 위에 겹친 곳은 짙은 안쪽 선, 바깥은 주인공 외곽선
function armOut(arm, body) {
  const W = arm.w, H = arm.h, src = arm.buf.slice(), col = (v) => ((v & 255) << 16) | (((v >> 8) & 255) << 8) | ((v >> 16) & 255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (src[y * W + x] >>> 24) continue;
    let best = -1, lum = 1e9;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const v = src[Y * W + X];
      if ((v >>> 24) < 100) continue;
      const c = col(v), l = ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255);
      l < lum && ((lum = l), (best = c));
    }
    if (best < 0) continue;
    const over = body.buf[y * W + x] >>> 24 > 100;
    arm.px(x, y, over ? C.mix(C.sh(best, -0.62), C.OUT, 0.45) : C.mix(C.sh(best, -0.84), 0x0b0810, 0.6));
  }
}
// 한 장 → 세 겹 + 손 좌표
export function drawHero(ht, pose, L, id) {
  const J = solve(pose), P = C.paint(L, id), bare = id === "bare";
  const cape = new ht(HW, HH), body = new ht(HW, HH), arm = new ht(HW, HH);
  if (J.lying) {
    lyingBody(body, P, J.lying);
    C.selOut(body), body.rimLight(0xffe8c8, 0.2);
    return { cape, body, arm, J, hand: [R(J.x + 8), 44], handB: [R(J.x + 4), 44] };
  }
  const { x, y, sq, hip } = J;
  bare || C.cloak(cape, x + 1, y, J.cape, P);
  C.armJ(body, J.sB[0], J.sB[1], J.eB[0], J.eB[1], J.hBp[0], J.hBp[1], P, !0);
  C.legJ(body, J.hipB[0], J.hipB[1], J.kB[0], J.kB[1], J.fB[0], J.fB[1], P, !0, J.bt);
  C.torso(body, x, y, 9 - sq, P, L, id);
  C.legJ(body, J.hipF[0], J.hipF[1], J.kF[0], J.kF[1], J.fF[0], J.fF[1], P, !1, J.ft);
  bare || C.skirt(body, x, hip, P, L, id);
  bare || C.mantle(body, x, y - 1, P, L);
  C.head(body, x - 1 + J.hd[0], y - 11 + J.hd[1], P, L, id);
  C.armJ(arm, J.sF[0], J.sF[1], J.eF[0], J.eF[1], J.hFp[0], J.hFp[1], P, !1, !1);
  C.selOut(cape), cape.rimLight(0xffe8c8, 0.2);
  C.selOut(body), body.rimLight(0xffe8c8, 0.2);
  armOut(arm, body), arm.rimLight(0xffe8c8, 0.2);
  return { cape, body, arm, J, hand: J.hFp, handB: J.hBp };
}
// 세 겹 합치기
export function composite(ht, F) {
  const o = new ht(HW, HH);
  o.drawCanvas(F.cape, 0, 0), o.drawCanvas(F.body, 0, 0), o.drawCanvas(F.arm, 0, 0);
  return o;
}

// ── 동작표 ──
//   POSES = 모든 장(heropose.js 동작 + 아직 바꾸지 않은 옛 장). ANIM[이름] = { f: 장 번호, ms, loop, next }
//   옛 장 번호(무기 동작 poseFrame이 돌려주는 12·13·14·15·21·22)는 LEG로 새 번호를 찾는다
export let POSES = [];
export const ANIM = {};
export const LEG = {};
export let AFTER_FRAME = 0; // 잔상에 쓰는 대시 장
export let HANDS = []; // 장마다 앞손 [x,y] (48 그림판)
export let HANDS_B = []; // 뒷손
export function setPoses(As) {
  POSES = [];
  for (const k of Object.keys(ANIM)) delete ANIM[k];
  for (const [name, [list, ms, loop, next]] of Object.entries(MOVES)) {
    ANIM[name] = { f: list.map((p) => POSES.push(p) - 1), ms, loop: !!loop, next };
  }
  // 아직 새로 만들지 않은 옛 장: 피격 16 · 죽음 17~20 · 시전 21·22 · 상호작용 23 · 무기 13~15
  for (const i of [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]) LEG[i] = POSES.push(fromOld(As[i])) - 1;
  LEG[12] = ANIM.dash.f[1];
  AFTER_FRAME = ANIM.dash.f[1];
  ANIM.hurt = { f: [LEG[16]], ms: 1000, loop: !0 };
  ANIM.death = { f: [LEG[17], LEG[18], LEG[19], LEG[20]], ms: 200, loop: !1 };
  ANIM.cast = { f: [LEG[21], LEG[22]], ms: 125, loop: !0 };
  ANIM.interact = { f: [LEG[23]], ms: 1000, loop: !0 };
}
export const leg = (i) => LEG[i] ?? i;

// ── 굽기 ──
const baked = new Set();
function sheet(scene, Et, key, frames) {
  Et(scene, key, frames, HW, HH);
}
// 장비한 갑옷의 세 겹 + 합친 그림 (처음 한 번만, 다시 부르면 건너뜀)
export function ensureHero(scene, R0, id) {
  const key = `hero_${id}_body`;
  if (baked.has(id) && scene.textures.exists(key)) return;
  const A = R0.He[id] ?? R0.le.find((a) => a.id === id) ?? R0.le[0];
  const L = { hair: "brown", beard: 1, ...A.look };
  const cs = [], bs = [], as = [], fs = [];
  HANDS = [], HANDS_B = [];
  for (const pose of POSES) {
    const F = drawHero(R0.ht, pose, L, A.id);
    cs.push(F.cape), bs.push(F.body), as.push(F.arm), fs.push(composite(R0.ht, F));
    HANDS.push(F.hand), HANDS_B.push(F.handB);
  }
  sheet(scene, R0.Et, `hero_${id}_cape`, cs);
  sheet(scene, R0.Et, key, bs);
  sheet(scene, R0.Et, `hero_${id}_arm`, as);
  sheet(scene, R0.Et, `hero_${id}_full`, fs);
  baked.add(id);
}
// 손 좌표만 (그림 없이) — 굽기 전에도 무기 자리를 알 수 있게
export function computeHands() {
  HANDS = [], HANDS_B = [];
  for (const pose of POSES) { const J = solve(pose); HANDS.push(J.lying ? [R(J.x + 8), 44] : J.hFp), HANDS_B.push(J.lying ? [R(J.x + 4), 44] : J.hBp); }
}
// 창(UI)용 합친 그림: 모든 갑옷의 대기 장면만
export function bakeUi(scene, R0) {
  const idle = ANIM.idle.f;
  for (const A of R0.le) {
    const L = { hair: "brown", beard: 1, ...A.look };
    const fs = idle.map((i) => composite(R0.ht, drawHero(R0.ht, POSES[i], L, A.id)));
    sheet(scene, R0.Et, `player_${A.id}`, fs);
  }
}

// ── 실행 중: 동작 재생기 ──
export class HeroAnim {
  constructor() {
    this.name = "idle";
    this.t = 0;
    this.i = 0;
    this.frame = 0;
    this.speed = 1;
    this.done = !1;
  }
  set(name, restart = !1) {
    if (this.name === name && !restart) return;
    this.name = name;
    this.t = 0;
    this.i = 0;
    this.done = !1;
    this.frame = (ANIM[name] ?? ANIM.idle).f[0];
  }
  // 무기 동작처럼 장을 직접 정할 때
  fix(frame) {
    this.name = "_fix";
    this.frame = frame;
  }
  update(dt) {
    const A = ANIM[this.name];
    if (!A) return this.frame;
    const i0 = this.i;
    this.t += dt * 1000 * this.speed;
    for (let g = 0; g < 32; g++) {
      const ms = Array.isArray(A.ms) ? A.ms[this.i] ?? 100 : A.ms;
      if (this.t < ms) break;
      this.t -= ms;
      if (this.i + 1 < A.f.length) this.i++;
      else if (A.loop) this.i = 0;
      else if (A.next && ANIM[A.next]) { const t = this.t; this.set(A.next); this.t = t; return this.update(0); }
      else { this.done = !0; this.t = 0; break; }
    }
    this.frame = (ANIM[this.name] ?? A).f[this.i];
    this.entered = this.i !== i0 ? this.i : -1;
    return this.frame;
  }
}

// ── 실행 중: 동작 고르기 ──
//   땅·공중·속도·떨어진 높이·적과의 거리로 동작을 고르고, 장이 바뀌는 순간 발 먼지 같은 일을 일으킨다
const GROUNDED_REST = new Set(["idle", "cidle", "fida", "fidb", "stop", "landl", "landh"]);
const AIR = new Set(["jprep", "rise", "apex", "fall", "djump", "drop"]);
export function pick(p, dt, poseFrame) {
  const A = p.hanim, b = p.body, I = p._inp ?? {}, st = (p.hst ??= { ground: !0, airMin: null, land: null, combatT: 0, scanT: 0, fid: 0, jumps: p.airJumps ?? 1 });
  const mov = !!(I.left || I.right);
  // 공중·착지 기록
  if (!b.onGround) {
    if (st.ground) (st.airMin = b.y), (st.air = 0), (st.jumped = b.vy < -150), (st.dropped = (b.dropThrough ?? 0) > 0);
    st.airMin = Math.min(st.airMin ?? b.y, b.y);
    st.air = (st.air ?? 0) + dt;
    if ((p.airJumps ?? 0) < st.jumps && b.vy < -200) st.dj = !0;
  } else if (!st.ground) {
    const drop = b.y - (st.airMin ?? b.y);
    st.land = drop >= 120 ? "landh" : drop > 20 ? "landl" : null;
    st.airMin = null;
    st.land === "landh" && p.host?.fx?.burst?.("dust", b.x, b.y, 7, 13156528);
  }
  st.ground = b.onGround;
  st.jumps = p.airJumps ?? 1;
  // 적이 가까우면 전투 대기 (0.2초마다 살핌, 2초 유지)
  if ((st.scanT -= dt) <= 0) {
    st.scanT = 0.2;
    const E = p.host?.enemies;
    let near = !1;
    if (E) for (const e of E) if (!e.dead && !e.removed && Math.abs(e.cx - b.x) < 320 && Math.abs((e.body?.y ?? b.y) - b.y) < 160) { near = !0; break; }
    near && (st.combatT = 2);
  }
  st.combatT = Math.max(0, st.combatT - dt);
  let name;
  if (p.dead) name = "death";
  else if (p.hurtT > 0) name = "hurt";
  else if (p.dashT > 0) name = "dash";
  else if (poseFrame !== null && poseFrame !== void 0) {
    A.fix(leg(poseFrame));
    st.land = null;
    return A.frame;
  } else if (p.castT > 0) name = "cast";
  else if (!b.onGround) {
    if (st.dj) (name = "djump"), A.name === "djump" && (st.dj = !1);
    else if (A.name === "djump" && !A.done) name = "djump";
    else if (st.dropped && st.air < 0.12) name = "drop";
    else if (st.jumped && st.air < 0.06 && !AIR.has(A.name)) name = "jprep";
    else if (A.name === "jprep" || (A.name === "drop" && !A.done)) name = A.name;
    else name = b.vy < -150 ? "rise" : b.vy > 150 ? "fall" : "apex";
  } else {
    const moving = Math.abs(b.vx) > 12;
    if (st.land && (mov || (moving && st.land === "landl"))) st.land = null; // 움직이면 착지 동작을 끊는다
    if (st.land) name = A.name === st.land && A.done ? ((st.land = null), "idle") : st.land;
    else if (moving) {
      const dir = Math.sign(b.vx);
      if (dir !== p.facing && Math.abs(b.vx) > 40) name = "turn";
      else if (A.name === "turn" && !A.done) name = "turn";
      else if (A.name === "run" || A.name === "rstart") name = A.name;
      else name = GROUNDED_REST.has(A.name) || AIR.has(A.name) ? (AIR.has(A.name) ? "run" : "rstart") : "run";
    } else {
      if (A.name === "run" || A.name === "rstart" || A.name === "turn") name = "stop";
      else if (A.name === "stop" && !A.done) name = "stop";
      else if ((A.name === "fida" || A.name === "fidb") && !A.done) name = A.name;
      else if (st.combatT > 0) name = "cidle";
      else {
        // 12초 가만히 있으면 딴청 (번갈아)
        const k = Math.floor((p.idleT ?? 0) / 12);
        if (k > st.fid) (st.fid = k), (name = k % 2 ? "fida" : "fidb");
        else name = "idle";
        (p.idleT ?? 0) < 1 && (st.fid = 0);
      }
    }
  }
  A.set(name);
  A.speed = name === "run" ? Math.max(0.6, Math.min(1.6, Math.abs(b.vx) / 150)) : 1;
  const f = A.update(dt);
  // 발 먼지: 달리기 디딤 장 · 방향 전환 첫 장
  if (A.entered >= 0 || A._last !== A.name) {
    const fx = p.host?.fx;
    if (fx && b.onGround) {
      if (STEPS[A.name]?.includes(A.i)) fx.burst("dust", b.x - p.facing * 3, b.y, 1, 13156528);
      if (A.name === "turn" && A.i === 0) fx.burst("dust", b.x - p.facing * 6, b.y, 4, 13156528);
    }
    A._last = A.name;
  }
  return f;
}

// ── 실행 중: 겹 붙이기 ──
//   몸 = p.sprite (hero_<id>_body). 망토·앞팔 그림을 따로 두고, 그리기 직전에 몸의 자리·뒤집기·투명도·색·보임을 그대로 따라 한다
//   (다른 코드가 p.sprite를 숨기거나 색칠해도 겹이 같이 바뀐다)
export function attachLayers(scene, p) {
  const id = p.stats.armorId;
  const mk = (suffix, dz) => scene.add.sprite(p.sprite.x, p.sprite.y, `hero_${id}_${suffix}`, 0).setOrigin(0.5, 1).setDepth(p.sprite.depth + dz);
  p.capeS = mk("cape", -0.2);
  p.armS = mk("arm", 0.7);
  const sync = () => {
    const s = p.sprite;
    if (!s || !s.scene) return;
    const f = s.frame?.name ?? 0;
    for (const L of [p.capeS, p.armS]) {
      if (!L || !L.scene) continue;
      L.frame.name !== f && L.setFrame(f);
      L.x = s.x, L.y = s.y, L.flipX = s.flipX, L.alpha = s.alpha, L.visible = s.visible, L.scaleX = s.scaleX, L.scaleY = s.scaleY;
      L.tintFill = s.tintFill;
      L.tintTopLeft = s.tintTopLeft, L.tintTopRight = s.tintTopRight, L.tintBottomLeft = s.tintBottomLeft, L.tintBottomRight = s.tintBottomRight;
    }
    p.capeS.setDepth(s.depth - 0.2);
    p.armS.setDepth(s.depth + 0.7);
  };
  scene.events.on("prerender", sync);
  p._heroSync = sync;
  p._heroScene = scene;
}
export function setLayerTex(p) {
  const id = p.stats.armorId;
  p.sprite.setTexture(`hero_${id}_body`, p.sprite.frame?.name ?? 0);
  p.capeS?.setTexture(`hero_${id}_cape`, 0);
  p.armS?.setTexture(`hero_${id}_arm`, 0);
}
export function detachLayers(p) {
  p._heroScene?.events?.off("prerender", p._heroSync);
  p.capeS?.destroy(), p.armS?.destroy();
  p.capeS = p.armS = null;
}
// 잔상·분신용: 지금 장의 합친 그림
export function ghostTex(p) {
  const s = p.sprite;
  const id = p.stats?.armorId;
  const k = id && s.scene?.textures.exists(`hero_${id}_full`) ? `hero_${id}_full` : s.texture.key;
  return { key: k, frame: s.frame?.name ?? 0 };
}
