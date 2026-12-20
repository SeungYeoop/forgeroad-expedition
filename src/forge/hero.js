// 주인공 관절 그림 (퀄리티 계획 ①, 2026-12-03)
//   · 그림판 48×48 (몸 크기·충돌은 그대로, 여백만 늘려 망토·큰 동작이 잘리지 않게). 발바닥 줄 = 47, 가운데 = 24
//     옛 32×32 그림의 좌표 + (8, 16) = 새 좌표
//   · 포즈 = 관절 좌표: 몸통 위치 · 손 · 발을 정하면 팔꿈치·무릎은 뼈 길이를 지키며 IK로 푼다. 모든 관절은 정수 칸으로 맞춰 떨림 없음
//   · 겹 3장: 망토(뒤) / 몸(뒷팔·뒷다리·몸통·앞다리·자락·모피 깃·머리) / 앞팔(무기 위)
//     무기 그림은 몸과 앞팔 사이에 낀다 → 손가락이 손잡이를 감싼다
//   · 텍스처: hero_<갑옷>_cape · _body · _arm · _full(세 겹 합침: 잔상·분신용) — 장비한 갑옷만 굽는다
//            player_<갑옷> = 창(UI)용 합친 그림 (대기 장면만, 모든 갑옷)
import * as FXL from "./fxline.js";
import { PARTS as C } from "./char.js";
import { SET } from "./settle.js";
import { MOVES, STEPS } from "./heropose.js";
import { FAMILIES as FAM1, FAM_OF, HIT_PICK } from "./heroatk.js";
import { FAMILIES2, ART_FAM, FAM_PICK, HOLD_ART } from "./heroatk2.js";
import { FAMILIES3, ART_FAM3, HOLD_ART3 } from "./heroatk3.js";
import { FAMILIES4, ART_FAM4, FAM_PICK4, FORM_PRIMS, HOLD_ART4 } from "./heroatk4.js";
import { SWING, SWING_LAST, DASH_ATK_WINDOW, STEP, STEP_HIT, PRIM_SWING, PRIM_STEP } from "./balance.js";
import { isBowArt, bladeColors, baseArtOf, artOf, artKey } from "./weaponart.js";
import * as HFX from "./hitfeel.js";
import { PAL5 as PFX_PAL } from "./pfx.js";
export { FAM_OF, DASH_ATK_WINDOW };
const FAMILIES = { ...FAM1, ...FAMILIES2, ...FAMILIES3, ...FAMILIES4 };
// 무기(weaponset) → 동작 계열: 아이템 고유 계열(heroatk2.js ART_FAM)이 있으면 그것, 없으면 엔진 원형 계열
//   융합 형태(heroatk3.js ART_FAM3: 그림 F_키)가 먼저 — 두 무기를 녹인 새 무기는 바탕 무기 동작을 쓰지 않는다
export const famOf = (W) => (typeof W === "string" ? FAM_OF[W] : (W?.def && (ART_FAM3[artKey(W.def)] ?? ART_FAM4[artKey(W.def)] ?? ART_FAM[baseArtOf(W.def)])) ?? FAM_OF[W?.id]);
// 쉴 때 쥐는 법 (아이템 고유) — 없으면 null (엔진 WEAPON_HOLD)
export { flexDraw, famStrike } from "./flexwpn.js";
import * as TFX from "./tierfx.js";
export const hitIndex = (W, C) => hitK(W, C);
export const holdOf = (W) => {
  if (!W?.def) return null;
  const a = artKey(W.def); // 2차 융합(~속성)도 형태의 쥐는 법
  return (ART_FAM3[a] ? HOLD_ART3[a] : ART_FAM4[a] ? HOLD_ART4[a] : HOLD_ART[baseArtOf(W.def)]) ?? null;
};
// 융합 형태: 지금 타의 부품 id (heroatk4.js FORM_PRIMS) — 형태가 아니면 null
export const primOf = (W, C) => { const L = FORM_PRIMS[famOf(W)]; return L && C ? L[hitK(W, C) % L.length] : null; };
// 부품 → 휘두름 비율 · 내딛기 (다른 계열의 타면 그 계열 것)
const primSwing = (pr) => PRIM_SWING[pr] ?? SWING[pr.split(".")[0]];
const primStep = (pr) => PRIM_STEP[pr] ?? STEP[pr.split(".")[0]] ?? 0;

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
  // sb: 두 손으로 쥘 때 몸통이 돌아 뒤 어깨가 앞으로 나온 칸 수 (heroatk.js grip2가 정한다)
  const sF = [x + 7, y + 1 - sq], sB = [x + 1 + (P.sb ?? 0), y + 1 - sq], hF = [P.hfx ?? x + 6, hip], hB = [P.hbx ?? x + 2, hip];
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
    rot: P.rot, piv: P.piv, ck: P.ck, cs: P.cs, dim: P.dim,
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
// ── 망토 (1-3): 몸 그림과 따로, 8상태 × 3장 ──
//   망토 그림판도 48×48. 어깨 고리(옛 cloak의 tx,ty) = CA. 실행 중에는 몸 장마다 어깨 자리(CAPE_AT)에 고리를 맞춘다
//   천은 척추선을 따라 그린다: 각도 a0(어깨) → a1(자락)로 휘고, 물결이 자락 쪽으로 커진다. 0° = 앞, 90° = 아래, 180° = 뒤
export const CA = [26, 14];
export const CAPE_STATES = ["rest", "weak", "strong", "up", "down", "wrap", "water", "lying"];
const DEG = Math.PI / 180;
//   [a0, a1, 휨 지수, 물결 각, 물결 수, 길이, 자락 벌어짐]  · 장마다 물결 위상이 1/3 바퀴씩 돈다
const CAPE_SHAPE = {
  rest: (k) => [92, 99 + [0, 2, 1][k], 1.5, 3, 4.5, 13, 0.7],
  weak: (k) => [98, 126 + [0, 4, -3][k], 1.3, 9, 6, 13, 1.0],
  strong: (k) => [118, 173 + [0, 5, -4][k], 1.1, 12, 8, 15, 1.2],
  up: (k) => [122, 228 + [0, 8, -6][k], 1.2, 8, 5, 13, 1.4],
  down: (k) => [88, 93 + [0, 1, -1][k], 1.4, 2, 4, 14, 0.25],
  wrap: (k) => [[86, 80, 88][k], [68, 38, 74][k], 1.3, 4, 5, 13, 0.9],
  water: (k) => [108, 148 + [0, 10, -8][k], 1.2, 18, 3.5, 13, 1.5],
  lying: (k) => [158 - [6, 2, 0][k], 176 - [8, 3, 0][k], 1.0, [5, 2, 1][k], 3, 13, 1.0],
};
export function drawCape(ht, state, k, P, tx = CA[0], ty = CA[1]) {
  const b = new ht(HW, HH);
  const [a0, a1, pw, wav, wf, Lc, flare] = CAPE_SHAPE[state](k), ph = (k * 2 * Math.PI) / 3;
  // 척추선: 어깨 가운데에서 0.25칸씩
  const N = Math.ceil(Lc / 0.25), S = [];
  let px = tx + 2, py = ty - 1;
  for (let i = 0; i <= N; i++) {
    const t = i / N, th = (a0 + (a1 - a0) * t ** pw + wav * Math.sin(t * wf + ph) * t) * DEG;
    S.push({ x: px, y: py, t, th, hw: 3 + flare * t ** 1.2 });
    px += Math.cos(th) * 0.25, py += Math.sin(th) * 0.25;
  }
  // 뒷자락(척추 기준 뒤쪽 수직) · 앞자락 → 다각형
  const back = S.map((s) => [s.x - Math.sin(s.th) * s.hw * 1.05, s.y + Math.cos(s.th) * s.hw * 1.05]);
  const front = S.map((s) => [s.x + Math.sin(s.th) * s.hw * 0.95, s.y - Math.cos(s.th) * s.hw * 0.95]);
  const mask = new ht(HW, HH);
  mask.poly([...back, ...front.reverse()], 0xffffff);
  const pal = C.R5(P.cape);
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    if (!(mask.buf[y * HW + x] >>> 24)) continue;
    // 가장 가까운 척추 점 → 길이 t · 폭 u (0 뒷자락 … 1 앞자락)
    let bi = 0, bd = 1e9;
    for (let i = 0; i < S.length; i += 2) { const d = (S[i].x - x - 0.5) ** 2 + (S[i].y - y - 0.5) ** 2; d < bd && ((bd = d), (bi = i)); }
    const s = S[bi], side = (x + 0.5 - s.x) * -Math.sin(s.th) + (y + 0.5 - s.y) * Math.cos(s.th);
    const u = Math.max(0, Math.min(1, 0.5 - side / (2 * s.hw))), t = s.t;
    const fold = Math.sin(u * 2 * s.hw * 1.5 + t * (wav * 0.2 + 1) * 2 + ph);
    let v = -0.2 + fold * 0.32 - t * 0.28 + C.nz(x, y, 3) * 0.18;
    u < 0.12 && (v -= 0.3);
    s.th > 200 * DEG && (v -= 0.28); // 위로 뒤집히면 안감(그늘)
    s.th < 60 * DEG && t > 0.5 && (v += 0.12); // 앞으로 감기면 겉이 빛을 받는다
    b.px(x, y, C.T5(pal, v));
  }
  // 자락 술: 끝에서 한 칸 더, 듬성듬성
  const e = S[S.length - 1], ex = Math.cos(e.th), ey = Math.sin(e.th);
  for (let w = -e.hw; w <= e.hw; w += 0.7) {
    const X = R(e.x - Math.sin(e.th) * w + ex), Y = R(e.y + Math.cos(e.th) * w + ey);
    C.hash(X, Y, 7) > 0.45 && !(b.get(X, Y) >>> 24) && b.px(X, Y, pal[4]);
  }
  C.selOut(b), b.rimLight(0xffe8c8, 0.2);
  return b;
}

// ── 뒷머리 (1-3): 4상태 × 2장, 머리 앞(몸 겹 위)에 그린다 ──
//   머리 그림판 원점 HA에 머리(뒷머리 뺀 것)를 그려 가리는 칸을 구하고, 그 칸은 비운다 → 가만히 있을 때 옛 그림과 같다
export const HA = [21, 14];
export const HAIR_STATES = ["rest", "flow", "up", "fwd"];
const HAIR_SHAPE = { rest: [[0, 0], [0.4, 0]], flow: [[2, 0], [3, 0.6]], up: [[1, 2], [1.5, 3]], fwd: [[-1, 0], [-2, 0.4]] };
export function drawHair(ht, state, k, P, L, id) {
  const b = new ht(HW, HH);
  if (L.helm === "hood") return b;
  const head = new ht(HW, HH);
  C.head(head, HA[0], HA[1], P, L, id, { noBack: !0 });
  const [sway, lift] = HAIR_SHAPE[state][k];
  C.backHair(b, HA[0], HA[1], P, sway, lift, 7);
  for (let i = 0; i < b.buf.length; i++) head.buf[i] >>> 24 && (b.buf[i] = 0);
  // 외곽선: 머리 덩어리 위는 긋지 않는다
  const src = b.buf.slice();
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const i = y * HW + x;
    if (src[i] >>> 24 || head.buf[i] >>> 24) continue;
    let best = -1, lum = 1e9;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= HW || Y >= HH) continue;
      const v = src[Y * HW + X];
      if ((v >>> 24) < 100) continue;
      const c = ((v & 255) << 16) | (((v >> 8) & 255) << 8) | ((v >> 16) & 255), l = ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255);
      l < lum && ((lum = l), (best = c));
    }
    best >= 0 && b.px(x, y, C.mix(C.sh(best, -0.84), 0x0b0810, 0.6));
  }
  b.rimLight(0xffe8c8, 0.2);
  return b;
}
// 포즈의 망토 날림 값(옛 cape: 0 늘어짐 · 1~2 약하게 · 3 이상 강하게) → 합친 그림(창·잔상)에 쓸 망토 상태
const poseCape = (J) => (J.cape >= 3 ? "strong" : J.cape >= 1 ? "weak" : "rest");
// 장마다 어깨 고리 · 머리 원점 (48 그림판). 누운 장은 null (누운 몸이 망토·머리를 같이 그린다)
//   돌린 장(rot)도 null: 망토·뒷머리·앞팔을 몸 겹에 합쳐 같이 돌려 굽는다
export const capeAt = (J) => (J.lying || J.rot ? null : [J.x + 1, J.y]);
export const headAt = (J) => (J.lying || J.rot ? null : [J.x - 1 + J.hd[0], J.y - 11 + J.hd[1]]);
const capeAtRaw = (J) => [J.x + 1, J.y], headAtRaw = (J) => [J.x - 1 + J.hd[0], J.y - 11 + J.hd[1]];

// ── 장 돌리기 (헤엄 · 쓰러짐): 2배 키우기(EPX)를 세 번 → 8배 그림에서 가장 가까운 칸 → 원래 크기 ──
//   그냥 돌리면 외곽선이 끊기고 칸이 빠지는데, 8배에서 고르면 선이 이어진다 (RotSprite 방식)
function scale2x(src, w, h) {
  const o = new Uint32Array(w * h * 4), W = w * 2, g = (x, y) => src[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = src[y * w + x], A = g(x, y - 1), B = g(x + 1, y), Cc = g(x - 1, y), D = g(x, y + 1);
    let p1 = P, p2 = P, p3 = P, p4 = P;
    Cc === A && Cc !== D && A !== B && (p1 = A);
    A === B && A !== Cc && B !== D && (p2 = B);
    D === Cc && D !== B && Cc !== A && (p3 = Cc);
    B === D && B !== A && D !== Cc && (p4 = D);
    const i = y * 2 * W + x * 2;
    o[i] = p1, o[i + 1] = p2, o[i + W] = p3, o[i + W + 1] = p4;
  }
  return o;
}
function rotBuf(ht, src, deg, px, py) {
  let big = src.buf, w = src.w, h = src.h;
  for (let k = 0; k < 3; k++) (big = scale2x(big, w, h)), (w *= 2), (h *= 2);
  const out = new ht(src.w, src.h), a = deg * DEG, c = Math.cos(a), sn = Math.sin(a);
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
    const dx = x + 0.5 - px, dy = y + 0.5 - py, sx = px + dx * c + dy * sn, sy = py - dx * sn + dy * c;
    const X = Math.floor(sx * 8), Y = Math.floor(sy * 8);
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    out.buf[y * out.w + x] = big[Y * w + X];
  }
  return out;
}
const rotPt = (p, deg, piv) => { const a = deg * DEG, c = Math.cos(a), sn = Math.sin(a), dx = p[0] - piv[0], dy = p[1] - piv[1]; return [R(piv[0] + dx * c - dy * sn), R(piv[1] + dx * sn + dy * c)]; };

// 한 장 → 세 겹 + 손 좌표 (+ 합친 그림용 망토·뒷머리: 포즈에 맞는 상태로 제자리에)
export function drawHero(ht, pose, L, id) {
  const J = solve(pose), P = C.paint(L, id), bare = id === "bare";
  const cape = new ht(HW, HH), body = new ht(HW, HH), arm = new ht(HW, HH), hair = new ht(HW, HH);
  if (J.lying) {
    lyingBody(body, P, J.lying);
    C.selOut(body), body.rimLight(0xffe8c8, 0.2);
    return { cape, body, arm, hair, J, hand: [R(J.x + 8), 44], handB: [R(J.x + 4), 44] };
  }
  const { x, y, sq, hip } = J;
  const ca = capeAtRaw(J), ha = headAtRaw(J);
  bare || cape.drawCanvas(drawCape(ht, J.rot ? J.cs ?? "water" : poseCape(J), J.rot ? J.ck ?? 0 : 0, P), ca[0] - CA[0], ca[1] - CA[1]);
  C.armJ(body, J.sB[0], J.sB[1], J.eB[0], J.eB[1], J.hBp[0], J.hBp[1], P, !0);
  C.legJ(body, J.hipB[0], J.hipB[1], J.kB[0], J.kB[1], J.fB[0], J.fB[1], P, !0, J.bt);
  C.torso(body, x, y, 9 - sq, P, L, id);
  C.legJ(body, J.hipF[0], J.hipF[1], J.kF[0], J.kF[1], J.fF[0], J.fF[1], P, !1, J.ft);
  bare || C.skirt(body, x, hip, P, L, id);
  bare || C.mantle(body, x, y - 1, P, L);
  C.head(body, ha[0], ha[1], P, L, id, { noBack: !0 });
  C.armJ(arm, J.sF[0], J.sF[1], J.eF[0], J.eF[1], J.hFp[0], J.hFp[1], P, !1, !1);
  hair.drawCanvas(drawHair(ht, "rest", 0, P, L, id), ha[0] - HA[0], ha[1] - HA[1]);
  C.selOut(body), body.rimLight(0xffe8c8, 0.2);
  armOut(arm, body), arm.rimLight(0xffe8c8, 0.2);
  if (J.rot) {
    // 네 겹을 합쳐 돌린다 (돌린 장은 실행 중에도 망토·머리·앞팔 겹을 숨긴다)
    const all = composite(ht, { cape, body, arm, hair });
    const E = new ht(HW, HH);
    const rb = rotBuf(ht, all, J.rot, J.piv[0], J.piv[1]);
    // 숨이 멎은 장: 어둡게 (옛 누운 그림과 같은 0.72)
    if (J.dim) for (let i = 0; i < rb.buf.length; i++) {
      const v = rb.buf[i];
      v >>> 24 && (rb.buf[i] = ((v & 0xff000000) | (R(((v >> 16) & 255) * J.dim) << 16) | (R(((v >> 8) & 255) * J.dim) << 8) | R((v & 255) * J.dim)) >>> 0);
    }
    return { cape: E, body: rb, arm: new ht(HW, HH), hair: new ht(HW, HH), J, hand: rotPt(J.hFp, J.rot, J.piv), handB: rotPt(J.hBp, J.rot, J.piv) };
  }
  return { cape, body, arm, hair, J, hand: J.hFp, handB: J.hBp };
}
// 겹 합치기 (망토 · 몸 · 뒷머리 · 앞팔)
export function composite(ht, F) {
  const o = new ht(HW, HH);
  o.drawCanvas(F.cape, 0, 0), o.drawCanvas(F.body, 0, 0), F.hair && o.drawCanvas(F.hair, 0, 0), o.drawCanvas(F.arm, 0, 0);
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
  // 아직 새로 만들지 않은 옛 장: 무기 동작 13~15 · 쏘기 21·22 (계열이 없는 무기가 쓴다)
  for (const i of [13, 14, 15, 21, 22]) LEG[i] = POSES.push(fromOld(As[i])) - 1;
  LEG[12] = ANIM.dash.f[1];
  AFTER_FRAME = ANIM.dash.f[1];
  // 무기 계열 장 (heroatk.js): 들고 있는 계열만 나중에 굽는다
  COMMON_N = POSES.length;
  for (const k of Object.keys(FAM_F)) delete FAM_F[k];
  const IDX = new Map(); // 같은 장(같은 물건)은 한 번만 — 융합 형태 계열은 부품 계열의 장을 함께 쓴다 (heroatk4.js)
  for (const [fam, D] of Object.entries(FAMILIES)) {
    const add = (list) => list.map((q) => IDX.get(q) ?? (IDX.set(q, POSES.length), POSES.push(q) - 1));
    const F = (FAM_F[fam] = { hits: D.hits.map(add), jump: add(D.jump)[0], dash: add(D.dash), charge: add(D.charge), release: add(D.release), special: add(D.special) });
    F.all = [...F.hits.flat(), F.jump, ...F.dash, ...F.charge, ...F.release, ...F.special];
  }
}
export let COMMON_N = 0; // 공용 장 수 (그 뒤는 무기 계열 장)
export const FAM_F = {}; // 계열 → 장 번호 묶음
export const leg = (i) => LEG[i] ?? i;

// ── 굽기 ──
//   주인공 시트는 32칸마다 줄을 바꾼 격자 (가로 한 줄이면 장이 많을 때 텍스처 폭이 GPU 한도를 넘는다)
const baked = new Set();
const COLS = 32;
function sheet(scene, Et, key, frames) {
  Et(scene, key, frames, HW, HH);
}
function gridSheet(scene, key, frames, n = frames.length) {
  scene.textures.exists(key) && scene.textures.remove(key);
  const rows = Math.ceil(n / COLS), cv = document.createElement("canvas");
  cv.width = HW * Math.min(COLS, n), cv.height = HH * rows;
  const g = cv.getContext("2d");
  frames.forEach((b, i) => b && b.blitTo(g, (i % COLS) * HW, Math.floor(i / COLS) * HH));
  const t = scene.textures.addCanvas(key, cv);
  for (let i = 0; i < n; i++) t.add(i, 0, (i % COLS) * HW, Math.floor(i / COLS) * HH, HW, HH);
  return t;
}
// 그려 둔 격자 시트의 한 칸을 바꿔 그린다 (refresh는 묶음이 끝날 때 한 번)
function putFrame(tex, i, b) {
  const g = tex?.getSourceImage?.()?.getContext?.("2d");
  g && (g.clearRect((i % COLS) * HW, Math.floor(i / COLS) * HH, HW, HH), b.blitTo(g, (i % COLS) * HW, Math.floor(i / COLS) * HH));
}
// 장비한 갑옷의 몸·앞팔 + 망토 24장 · 뒷머리 8장 + 합친 그림 (처음 한 번만, 다시 부르면 건너뜀)
export let CAPE_AT = [], HEAD_AT = [];
let R0g = null;
// 강화 단계 → 겉모습 등급 (3단계 쇠테 · 6단계 가슴 문장 · 10단계 큰 모피 깃과 금테)
export const armorTier = (lvl) => (lvl >= 10 ? 3 : lvl >= 6 ? 2 : lvl >= 3 ? 1 : 0);
const bakedTier = {};
export function ensureHero(scene, R0, id, lvl = 0) {
  for (const J = heroJob(scene, R0, id, lvl); !J.next().done; );
}
// 한 장씩 그리며 쉬어 갈 수 있는 꼴 (타이틀에서 미리 나눠 굽는다 — boot.js)
export function* heroJob(scene, R0, id, lvl = 0) {
  R0g = R0;
  const key = `hero_${id}_body`, tier = armorTier(lvl);
  if (baked.has(id) && scene.textures.exists(key) && bakedTier[id] === tier) return;
  const A = R0.ARMOR_BY_ID[id] ?? R0.ARMORS.find((a) => a.id === id) ?? R0.ARMORS[0];
  const L = { hair: "brown", beard: 1, ...A.look, tier }, P = C.paint(L, A.id);
  // 공용 장만 지금 그리고, 무기 계열 장은 비워 둔다 (wantFamily → bakeTick이 나눠서 채운다)
  const bs = [], as = [], fs = [];
  for (let i = 0; i < COMMON_N; i++) {
    const F = drawHero(R0.PixelCanvas, POSES[i], L, A.id);
    bs.push(F.body), as.push(F.arm), fs.push(composite(R0.PixelCanvas, F));
    yield;
  }
  const capes = [], hairs = [];
  for (const s of CAPE_STATES) for (let k = 0; k < 3; k++) { capes.push(A.id === "bare" ? new R0.PixelCanvas(HW, HH) : drawCape(R0.PixelCanvas, s, k, P)); yield; };
  for (const s of HAIR_STATES) for (let k = 0; k < 2; k++) { hairs.push(drawHair(R0.PixelCanvas, s, k, P, L, A.id)); yield; };
  // 굽는 사이 다른 쪽이 먼저 끝냈으면 그대로 둔다
  if (baked.has(id) && scene.textures.exists(key) && bakedTier[id] === tier) return;
  const N = POSES.length;
  BAKE[id] = { A, L, fams: new Set(), tex: { body: gridSheet(scene, key, bs, N), arm: gridSheet(scene, `hero_${id}_arm`, as, N), full: gridSheet(scene, `hero_${id}_full`, fs, N) } };
  gridSheet(scene, `hero_${id}_capes`, capes);
  gridSheet(scene, `hero_${id}_hair`, hairs);
  // 창(가방 인형·초상)도 지금 등급으로 (처음 등급 0은 bakeUi가 이미 그림)
  (tier || bakedTier[id] !== void 0) && sheet(scene, R0.addSheet, `player_${A.id}`, ANIM.idle.f.map((i) => fs[i]));
  for (let k = JOBS.length - 1; k >= 0; k--) JOBS[k].id === id && JOBS.splice(k, 1);
  baked.add(id), (bakedTier[id] = tier);
}
// ── 무기 계열 장 나눠 굽기: 한 장면에 조금씩만 그려서 무기를 바꿀 때 멈칫하지 않게 ──
//   다 구워지기 전에는 그 계열 공격이 옛 장(13~15)을 쓴다
const BAKE = {}; // 갑옷 → { A, L, fams: 다 구운 계열, tex }
const JOBS = []; // { id, fam, i }
export function wantFamily(p, wid) {
  const fam = famOf(wid), id = p?.stats?.armorId;
  if (!fam || !FAM_F[fam] || !id) return;
  BAKE[id]?.fams.has(fam) || JOBS.some((j) => j.id === id && j.fam === fam) || JOBS.push({ id, fam, i: 0 });
}
export const famReady = (p, fam) => !!BAKE[p?.stats?.armorId]?.fams.has(fam);
export const bakeLeft = () => JOBS.length;
// 화면이 가려진 동안에는 크게, 놀고 있을 때는 한 장씩만 (12/20)
export function bakeTick(budget = SET.on ? 22 : 2) {
  const R0 = R0g, t0 = performance.now();
  if (!R0) return;
  while (JOBS.length && performance.now() - t0 < budget) {
    const J = JOBS[0], B = BAKE[J.id];
    if (!B || !B.tex.body?.source?.length) { JOBS.shift(); continue; }
    const list = FAM_F[J.fam].all;
    if (J.i < list.length) {
      const fi = list[J.i++], F = drawHero(R0.PixelCanvas, POSES[fi], B.L, B.A.id);
      putFrame(B.tex.body, fi, F.body), putFrame(B.tex.arm, fi, F.arm), putFrame(B.tex.full, fi, composite(R0.PixelCanvas, F));
    }
    if (J.i >= list.length) {
      B.tex.body.refresh(), B.tex.arm.refresh(), B.tex.full.refresh();
      B.fams.add(J.fam);
      JOBS.shift();
    }
  }
}
// 손 좌표 · 어깨 고리 · 머리 원점만 (그림 없이) — 굽기 전에도 무기·망토 자리를 알 수 있게
export function computeHands() {
  HANDS = [], HANDS_B = [], CAPE_AT = [], HEAD_AT = [];
  for (const pose of POSES) {
    const J = solve(pose);
    const hf = J.lying ? [R(J.x + 8), 44] : J.rot ? rotPt(J.hFp, J.rot, J.piv) : J.hFp, hb = J.lying ? [R(J.x + 4), 44] : J.rot ? rotPt(J.hBp, J.rot, J.piv) : J.hBp;
    HANDS.push(hf), HANDS_B.push(hb);
    CAPE_AT.push(capeAt(J)), HEAD_AT.push(headAt(J));
  }
}

// ── 실행 중: 망토·머리카락 관성 ──
//   몸 속도를 스프링으로 늦게 따라가(빨라질 때 0.10초 · 느려질 때 0.24초) 상태를 고른다
//   달리다 멈추면 0.25초 뒤 앞으로 한 번 감겼다 돌아온다. 상태마다 3장을 제 빠르기로 돌린다
const CAPE_MS = { rest: 260, weak: 110, strong: 70, up: 95, down: 120, wrap: 115, water: 190, lying: 150 };
const HAIR_OF = { rest: "rest", weak: "flow", strong: "flow", up: "up", down: "rest", wrap: "fwd", back: "fwd", water: "up", lying: "rest" };
//   포즈가 cs로 상태를 정하면(죽어 누움 · 헤엄 · 사다리 등) 그걸 따른다
export function tickCloth(p, dt, frame) {
  const b = p.body, c = (p.cloth ??= { vx: 0, vy: 0, state: "rest", k: 0, t: 0, runT: 0, wrapIn: -1, hk: 0, ht: 0 });
  const forced = POSES[frame]?.cs;
  const ease = (cur, tgt) => cur + (tgt - cur) * (1 - Math.exp(-dt / (Math.abs(tgt) > Math.abs(cur) ? 0.1 : 0.24)));
  const rvx = (b.vx ?? 0) * (p.facing ?? 1), rvy = b.vy ?? 0;
  c.vx = ease(c.vx, rvx), c.vy = ease(c.vy, b.onGround ? 0 : rvy);
  // 달리다 멈춤 → 0.25초 뒤 감김
  if (b.onGround && Math.abs(rvx) > 110) (c.runT += dt), (c.wrapIn = -1);
  else if (b.onGround && Math.abs(rvx) < 12 && c.runT > 0.3 && c.wrapIn < 0 && c.state !== "wrap") (c.wrapIn = 0.25), (c.runT = 0);
  else if (!b.onGround || Math.abs(rvx) >= 12) (c.wrapIn = -1), Math.abs(rvx) < 110 && (c.runT = Math.max(0, c.runT - dt));
  c.wrapIn > 0 && (c.wrapIn -= dt) <= 0 && (c.wrapIn = -1, c.next = "wrap");
  let s;
  if (forced) s = forced;
  else if (c.state === "wrap" && c.k < 3 && Math.abs(rvx) < 80 && b.onGround) s = "wrap";
  else if (c.next === "wrap") s = "wrap";
  else if (b.inWater) s = "water";
  else if (!b.onGround && c.vy > 140) s = "up";
  else if (!b.onGround && c.vy < -160) s = "down";
  else if (c.vx < -60) s = "back"; // 뒤로 밀려남: 망토가 앞으로 감긴 채
  else s = Math.abs(c.vx) > 210 ? "strong" : Math.abs(c.vx) > 50 ? "weak" : "rest";
  c.next = null;
  if (s !== c.state) {
    // 같은 장 번호로 이어 받아 끊김을 줄인다 (감김·누움은 처음부터)
    c.state = s, c.t = 0;
    (s === "wrap" || s === "lying") && (c.k = 0);
    c.k = Math.min(c.k, 2);
  }
  c.t += dt * 1000;
  const ms = CAPE_MS[s] ?? 120;
  while (c.t >= ms) {
    c.t -= ms;
    if (s === "wrap") { if (++c.k >= 3) { c.k = 3; break; } }
    else if (s === "lying") c.k = Math.min(2, c.k + 1);
    else if (s === "back") c.k = 1;
    else c.k = (c.k + 1) % 3;
  }
  if (s === "wrap" && c.k >= 3) (c.state = "rest"), (c.k = 0), (c.t = 0);
  p.capeF = CAPE_STATES.indexOf(c.state === "back" ? "wrap" : c.state) * 3 + (c.state === "back" ? 1 : Math.min(2, c.k));
  // 뒷머리: 망토 상태를 따라가되 2장은 제 빠르기로
  const hs = HAIR_OF[c.state];
  c.ht += dt * 1000;
  const hms = hs === "rest" ? 600 : c.state === "strong" ? 80 : c.state === "water" ? 260 : 140;
  while (c.ht >= hms) (c.ht -= hms), (c.hk ^= 1);
  p.hairF = HAIR_STATES.indexOf(hs) * 2 + c.hk;
}
// 창(UI)용 합친 그림: 모든 갑옷의 대기 장면만
export function bakeUi(scene, R0) {
  const idle = ANIM.idle.f;
  for (const A of R0.ARMORS) {
    const L = { hair: "brown", beard: 1, ...A.look };
    const fs = idle.map((i) => composite(R0.PixelCanvas, drawHero(R0.PixelCanvas, POSES[i], L, A.id)));
    sheet(scene, R0.addSheet, `player_${A.id}`, fs);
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
// 무기를 숨기는 동작 (사다리·매달림·헤엄·상자·귀환)
const STOW = new Set(["ladder", "hang", "swim", "tread", "chest", "recall", "recallh"]);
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
  let name, speed = 1;
  const host = p.host, fr = host?.fr, G = fr?.guard, Wd = fr?.windup;
  p.interactT = Math.max(0, (p.interactT ?? 0) - dt);
  p.chestT = Math.max(0, (p.chestT ?? 0) - dt);
  p.relT = Math.max(0, (p.relT ?? 0) - dt);
  // 시전 준비: 손에 빛이 모이면 얼굴이 그 색으로 밝아진다
  p.faceLight = Wd && !p.dead ? { col: Wd.col, a: Math.min(1, Wd.t / Math.max(0.01, Wd.w)) * 0.45 } : null;
  const fixed = (f) => (A.fix(f), (st.land = null), (p.stow = !1), tickCloth(p, dt, A.frame), A.frame);
  if (p.dead) name = "death";
  else if (p.hurtT > 0) {
    // 맞은 방향 · 세기: 앞에서 맞으면 뒤로 젖히고 뒤에서 맞으면 앞으로 꺾인다
    name = p.hurtBig ? (p.hurtFwd ? "hurtBF" : "hurtB") : p.hurtFwd ? "hurtSF" : "hurtS";
    p.hurtN !== st.hurtN && ((st.hurtN = p.hurtN), A.set(name, !0));
  } else if (p.dashT > 0) name = "dash";
  else if (G) return fixed(ANIM.block.f[G.kick > 0.35 ? 2 : G.raise < 0.75 ? 0 : 1]);
  else if (poseFrame !== null && poseFrame !== void 0) return fixed(leg(poseFrame));
  else if (p.zip || p.swing) name = "hang";
  else if (p.climb) (name = "ladder"), (speed = Math.abs(b.vy) > 10 || Math.abs(b.vx) > 10 ? 1 : 0); // 멈춰 있으면 그 장에서 멈춘다
  else if (host?.frRecall) name = A.name === "recallh" ? "recallh" : "recall";
  else if (p.chestT > 0) name = "chest";
  else if (p.interactT > 0) name = "interact";
  else if (Wd) (name = "castp"), (speed = 0.4 / Math.max(0.1, Wd.w)); // 준비 4장을 준비 시간에 맞춘다
  else if (p.castT > 0) name = "castr";
  else if (b.inWater && !b.onGround) name = Math.abs(b.vx) > 40 || Math.abs(b.vy) > 80 ? "swim" : "tread";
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
  A.speed = name === "run" ? Math.max(0.6, Math.min(1.6, Math.abs(b.vx) / 150)) : speed;
  p.stow = STOW.has(A.name);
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
  tickCloth(p, dt, f);
  return f;
}

// ── 실행 중: 겹 붙이기 ──
//   몸 = p.sprite (hero_<id>_body). 망토·앞팔 그림을 따로 두고, 그리기 직전에 몸의 자리·뒤집기·투명도·색·보임을 그대로 따라 한다
//   (다른 코드가 p.sprite를 숨기거나 색칠해도 겹이 같이 바뀐다)
//   망토(hero_<id>_capes)·뒷머리(hero_<id>_hair)는 몸 장과 따로 고른 장을 쓰고, 몸 장의 어깨 고리·머리 원점에 맞춰 놓는다
//   망토는 발바닥 줄 아래를 잘라 땅을 뚫지 않게 한다
export function attachLayers(scene, p) {
  const id = p.stats.armorId;
  const mk = (suffix, dz) => scene.add.sprite(p.sprite.x, p.sprite.y, `hero_${id}_${suffix}`, 0).setOrigin(0.5, 1).setDepth(p.sprite.depth + dz);
  p.capeS = mk("capes", -0.2);
  p.hairS = mk("hair", 0.05);
  p.armS = mk("arm", 0.7);
  // 얼굴 빛 (시전 준비): 더하기 섞기 빛 공을 얼굴 위에
  p.faceS = scene.textures.exists("vx_glow") ? scene.add.image(p.sprite.x, p.sprite.y, "vx_glow").setBlendMode(1).setScale(0.16).setAlpha(0).setDepth(p.sprite.depth + 0.8) : null;
  const copy = (L, s) => {
    L.flipX = s.flipX, L.alpha = s.alpha, L.scaleX = s.scaleX, L.scaleY = s.scaleY;
    L.tintFill = s.tintFill;
    L.tintTopLeft = s.tintTopLeft, L.tintTopRight = s.tintTopRight, L.tintBottomLeft = s.tintBottomLeft, L.tintBottomRight = s.tintBottomRight;
  };
  const sync = () => {
    JOBS.length && bakeTick();
    const s = p.sprite;
    if (!s || !s.scene) return;
    const f = s.frame?.name ?? 0, fl = s.flipX ? -1 : 1;
    const A = p.armS;
    if (A?.scene) (A.frame.name !== f && A.setFrame(f), copy(A, s), (A.x = s.x), (A.y = s.y), (A.visible = s.visible), A.setDepth(s.depth + 0.7));
    const ca = CAPE_AT[f], K = p.capeS;
    if (K?.scene) {
      const cf = p.capeF ?? 0;
      K.frame.name !== cf && K.setFrame(cf);
      copy(K, s);
      K.visible = s.visible && !!ca;
      if (ca) {
        const dx = (ca[0] - CA[0]) * fl * s.scaleX, dy = (ca[1] - CA[1]) * s.scaleY;
        K.x = s.x + dx, K.y = s.y + dy;
        // 발바닥 줄(s.y) 아래를 자른다: 망토 그림 줄 r → 세계 K.y - 48 + r
        const keep = Math.max(0, Math.min(HH, HH - Math.round(ca[1] - CA[1])));
        keep < HH ? K.setCrop(0, 0, HW, keep) : K.isCropped && K.setCrop();
      }
      K.setDepth(s.depth - 0.2);
    }
    const ha = HEAD_AT[f], Hh = p.hairS;
    if (Hh?.scene) {
      const hf = p.hairF ?? 0;
      Hh.frame.name !== hf && Hh.setFrame(hf);
      copy(Hh, s);
      Hh.visible = s.visible && !!ha;
      ha && ((Hh.x = s.x + (ha[0] - HA[0]) * fl * s.scaleX), (Hh.y = s.y + (ha[1] - HA[1]) * s.scaleY));
      Hh.setDepth(s.depth + 0.05);
    }
    const Fs = p.faceS, L = p.faceLight;
    if (Fs?.scene) {
      Fs.visible = !!(L && ha && s.visible && L.a > 0.01);
      if (Fs.visible) {
        // 머리 원점에서 얼굴 가운데(앞쪽으로 6, 아래로 6)
        Fs.x = s.x + (ha[0] + 6.5 - 24) * fl, Fs.y = s.y - 48 + ha[1] + 6;
        Fs.setTint(L.col).setAlpha(L.a).setDepth(s.depth + 0.8);
      }
    }
  };
  scene.events.on("prerender", sync);
  p._heroSync = sync;
  p._heroScene = scene;
}
export function setLayerTex(p) {
  const id = p.stats.armorId;
  p.weapons && wantFamily(p, p.weapons.id); // 갑옷이 바뀌면 든 무기 계열을 새 갑옷으로 다시 굽는다
  p.sprite.setTexture(`hero_${id}_body`, p.sprite.frame?.name ?? 0);
  p.capeS?.setTexture(`hero_${id}_capes`, p.capeF ?? 0);
  p.hairS?.setTexture(`hero_${id}_hair`, p.hairF ?? 0);
  p.armS?.setTexture(`hero_${id}_arm`, 0);
}
export function detachLayers(p) {
  p._heroScene?.events?.off("prerender", p._heroSync);
  p.capeS?.destroy(), p.hairS?.destroy(), p.armS?.destroy(), p.faceS?.destroy();
  p.capeS = p.hairS = p.armS = p.faceS = null;
}
// 죽을 때 무기를 놓친다: 손에 든 무기 그림을 떼어 땅에 떨어뜨리고(눕히며 한 번 튐) 6초 뒤 사라진다
export function dropWeapon(p) {
  const ws = p.weapons?.ws, sc = p.host?.ph ?? ws?.scene;
  if (!ws || !ws.visible || !ws.scene || !sc?.tweens) return;
  const img = ws.scene.add.image(ws.x, ws.y, ws.texture.key, ws.frame.name).setOrigin(ws.originX, ws.originY).setRotation(ws.rotation).setFlipY(ws.flipY).setFlipX(ws.flipX).setDepth(19.5);
  const gy = p.body.y - 2, flat = Math.abs(Math.cos(ws.rotation)) > 0.3 ? (Math.cos(ws.rotation) > 0 ? 0 : Math.PI) : p.facing > 0 ? 0 : Math.PI;
  let rot = flat;
  while (rot - ws.rotation > Math.PI) rot -= 2 * Math.PI;
  while (ws.rotation - rot > Math.PI) rot += 2 * Math.PI;
  ws.scene.tweens.add({ targets: img, y: gy, x: img.x - p.facing * 6, rotation: rot, duration: 300, ease: "Quad.easeIn",
    onComplete: () => img.scene && ws.scene.tweens.add({ targets: img, y: gy - 3, duration: 90, yoyo: !0, ease: "Quad.easeOut",
      onComplete: () => img.scene && ws.scene.tweens.add({ targets: img, alpha: 0, delay: 6000, duration: 600, onComplete: () => img.destroy() }) }) });
}
// 잔상·분신용: 지금 장의 합친 그림
export function ghostTex(p) {
  const s = p.sprite;
  const id = p.stats?.armorId;
  const k = id && s.scene?.textures.exists(`hero_${id}_full`) ? `hero_${id}_full` : s.texture.key;
  return { key: k, frame: s.frame?.name ?? 0 };
}

// ── 무기 공격: 휘두름 시간 나누기 · 장 고르기 · 무기 자리 ──
//   swingStep: 콤보 한 타의 간격(전체 길이)과 위력은 그대로, 앞당김·판정만 계열 비율(balance.js SWING)로 다시 나눈다
const STEP_CACHE = new Map();
export function swingStep(wid, E, idx, n) {
  const fam = famOf(wid);
  if (!fam || !FAMILIES[fam]) return E;
  const key = fam + ":" + idx;
  let q = STEP_CACHE.get(key);
  if (q && q.src === E) return q.step;
  const pr = FORM_PRIMS[fam]?.[idx], r = pr ? primSwing(pr) : SWING[fam], last = n >= 2 && idx === n - 1;
  if (E.projectile) {
    const step = { ...E }; // 쏘는 무기는 원래 발사 시점 그대로 (앞당김을 늘리면 초당 피해가 준다)
    STEP_CACHE.set(key, { src: E, step });
    return step;
  }
  const w = r[0] * (last ? SWING_LAST.wind : 1), a = r[1], rc = r[2] * (last ? SWING_LAST.rec : 1), I = E.interval;
  const step = { ...E, windup: (I * w) / (w + a + rc), active: Math.max(0.04, (I * a) / (w + a + rc)) };
  STEP_CACHE.set(key, { src: E, step });
  return step;
}
// 지금 공격의 장 · 그 장 안 진행(u) · 무기 각도 열쇠(앞 장 → 이 장). 계열이 없거나 아직 안 구웠으면 null
const ease = (u) => 1 - (1 - u) * (1 - u);
// ── 스킬 동작 (품질 계획 ② 2-5) ──
//   p.skPose = { t, seq: [[칸, 번호, 초], ...] } — 칸: h0·h1·h2(타 0~5) · ch 버팀 · rl 놓음 · jp 점프 · ds 내지름 · sp 특수 · up 가장 높이 든 장 · dn 가장 낮게 내려친 장
//   t는 glue.js skillTick이 게임 시간으로 늘린다 (멈춤 동안 멈춤). 차례가 끝나면 null
const UPDN = new Map();
function upDown(F) {
  let r = UPDN.get(F);
  if (r) return r;
  let up = F.all[0], dn = F.all[0], ua = 9, da = -9;
  for (const f of F.all) {
    const a = POSES[f]?.w?.a;
    if (a == null || POSES[f]?.w?.aim) continue;
    a < ua && a > -3.3 && ((ua = a), (up = f));
    a > da && a < 1.6 && ((da = a), (dn = f));
  }
  UPDN.set(F, (r = { up, dn }));
  return r;
}
function skPoseFrame(F, P) {
  let t = P.t;
  for (const [k, i, d] of P.seq) {
    if (t < d) {
      if (k === "up" || k === "dn") return upDown(F)[k];
      const L = k === "jp" ? [F.jump] : k[0] === "h" ? F.hits[Math.min(+k[1], F.hits.length - 1)] : k === "ch" ? F.charge : k === "rl" ? F.release : k === "ds" ? F.dash : k === "sp" ? (F.special.length ? F.special : F.release) : null;
      return L ? L[Math.min(i, L.length - 1)] : null;
    }
    t -= d;
  }
  return null;
}
export function skPose(p, seq) {
  p.skPose = { t: 0, seq, T: seq.reduce((a, s) => a + s[2], 0) };
}
export function atkFrame(W, p) {
  const fam = famOf(W), F = FAM_F[fam];
  if (!F) return null;
  if (!famReady(p, fam)) return wantFamily(p, W), null; // 같은 원형 안에서 아이템이 바뀌면(낫 → 채찍) 새 계열을 굽는다
  // 스킬 동작 (2-5 skillfx.js): 스킬이 정한 장 차례가 무기 동작보다 먼저
  if (p.skPose) { const f = skPoseFrame(F, p.skPose); if (f != null) return { f, u: 1, from: f, slot: "skill" }; }
  const fr = p.host?.fr;
  // 모으기: 버팀 4장을 90ms마다 떨며 돌림 · 놓은 뒤 0.22초 놓음 2장
  if ((p.relT ?? 0) > 0) { const f = F.release[p.relT > 0.11 ? 0 : 1]; return { f, u: 1, from: f, slot: "release" }; }
  if (fr?.chg && fr.chg.t >= 0.2 && !W.cur && !W.sp) { const f = F.charge[Math.floor(fr.chg.t / 0.09) % 4]; return { f, u: 1, from: f, slot: "charge" }; }
  if (W.sp) {
    const c = W.sp, S = F.special;
    let f;
    // 아이템 고유 특수(specials.js): 단계마다 쓸 장을 그 특수가 고른다
    if (c.spec) {
      f = c.spec.pose?.(F, c, p);
      return f == null ? null : { f, u: 1, from: f, slot: "special" };
    }
    if (c.kind === "flurry") f = c.t >= c.dur - 0.12 ? S[5] : c.i >= c.n ? S[4] : S[Math.max(0, c.i - 1) % 4];
    else if (c.kind === "flurry2") f = (c.phase ?? 0) === 0 ? S[c.i % 2] : c.t - (c.p1t ??= c.t) < 0.1 ? S[4] : S[5];
    else if (c.kind === "dashes") f = Math.floor(c.t / 0.07) % 2 ? S[3] : S[2];
    else if (c.kind === "groundwave") f = c.t < 0.28 ? S[0] : S[1];
    else if (c.kind === "slam") f = c.phase === 0 ? (p.body.vy < -60 ? S[0] : S[2]) : c.phase === 1 ? S[2] : S[3];
    else if (c.kind === "whirl") f = Math.floor(c.t / 0.065) % 2 ? S[5] : S[4];
    else if (c.kind === "pierce") f = c.t < 0.07 ? S[0] : S[1];
    else return null; // 다른 계열의 특수는 아직 옛 장
    return { f, u: 1, from: f, slot: "special" };
  }
  const C = W.cur;
  // 타가 끝나고 다음 타(쉬는 시간 cd)까지: 마지막 뒤 장을 그대로 든다 (서 있을 때만 — 움직이면 이동 동작으로)
  if (!C) {
    const K = W._pk;
    if (!K || K.fam !== fam || W.cd <= 0 || Math.abs(p.body.vx) > 30 || !p.body.onGround) return (W._pk = null), null;
    // 쏜 뒤(투사체)는 쉬는 시간 동안 뒤 두 장으로 활을 내린다 · 근접은 마지막 뒤 장을 든다
    if (K.proj) {
      const u = 1 - W.cd / Math.max(0.01, K.cd), i = u < 0.4 ? 4 : 5, f = F.hits[K.k][i];
      return { f, key: f, from: F.hits[K.k][i - 1], u: i === 4 ? u / 0.4 : (u - 0.4) / 0.6, i, k: K.k, slot: "hit", aim: K.aim };
    }
    const f = F.hits[K.k][5];
    return { f, key: f, from: f, u: 1, i: 5, k: K.k, slot: "hit", aim: K.aim };
  }
  // 채찍: 팔이 먼저 휘두르고 줄 끝이 늦게 닿으므로 그림을 앞당긴다 (끝이 판정 한가운데에 닿게 — flexwpn lag와 짝)
  const k = hitK(W, C), H = F.hits[k];
  // 줄 무기는 몸 장을 앞당긴다 (줄 끝이 손목보다 늦게 닿으니): 채찍 모든 타 · 사복검 3타(풀린 날)
  const E = C.step, h = E.windup, m = E.active, end = Math.max(h + m + 0.08, Math.min(C.total * 0.92, h + m + 0.25)), t = C.t + (fam === "whip" || (fam === "snake" && k === 2) || FORM_PRIMS[fam]?.[k] === "snake.2" ? Math.min(0.11, h * 0.6) : 0);
  W._pk = { fam, k, cd: W.cd, aim: relAim(p, C.angle), proj: !!E.projectile };
  let i, u;
  if (E.projectile) {
    // 쏘기: 앞 두 장 → 놓음 두 장(0.06초씩, 공격은 놓고 0.12초 뒤 끝남) → 뒤 두 장은 쉬는 시간(cd) 동안 (위 _pk)
    if (t < h) (i = t < h / 2 ? 0 : 1), (u = i ? (t - h / 2) / (h / 2) : t / (h / 2));
    else (i = t < h + 0.06 ? 2 : 3), (u = Math.min(1, (t - h - (i === 2 ? 0 : 0.06)) / 0.06));
  } else if (t < h) (i = t < h / 2 ? 0 : 1), (u = i ? (t - h / 2) / (h / 2) : t / (h / 2));
  else if (t < h + m) (i = t < h + m / 2 ? 2 : 3), (u = i === 2 ? (t - h) / (m / 2) : (t - h - m / 2) / (m / 2));
  else { const rec = Math.max(0.01, end - h - m), r0 = rec * 0.4; (i = t < h + m + r0 ? 4 : 5), (u = i === 4 ? (t - h - m) / r0 : (t - h - m - r0) / (rec - r0)); }
  u = Math.max(0, Math.min(1, u));
  let f = H[i], from = i ? H[i - 1] : null;
  // 대시 뒤 첫 타: 앞 두 장 · 휘두름 두 장을 찌르기 자세로
  if (C.dashAtk && i < 4) (f = i < 2 ? F.dash[0] : F.dash[1]), (from = i === 2 ? F.dash[0] : i ? f : null);
  // 공중에서 휘두르면 다리를 접은 점프 공격 자세 (무기 각도는 그 타의 것을 그대로)
  const air = !p.body.onGround && (i === 2 || i === 3);
  return { f: air ? F.jump : f, key: f, from, u, i, k, slot: "hit", air, aim: relAim(p, C.angle) };
}
// 겨눈 각도(오른쪽을 볼 때 기준으로 바꿈)
const relAim = (p, a) => (a === void 0 ? 0 : p.facing > 0 ? a : Math.PI - a);
// 지금 타가 계열의 몇 번째 타 그림인가 (HIT_PICK: 배열 = 콤보 타 차례 · {by:"vn"} = 공격 횟수 차례)
function hitK(W, C) {
  const n = W.def.combo.length, fam = famOf(W), pk = FAM_PICK[fam] ?? FAM_PICK4[fam] ?? HIT_PICK[W.id];
  if (pk) return Array.isArray(pk) ? pk[C.idx % pk.length] : pk.list[(C.vn ?? 0) % pk.list.length];
  return C.idx === n - 1 && n >= 2 ? 2 : C.idx % 2;
}
// 휘두름이 시작될 때 내딛는 속도 (px → 속도: 땅 감속으로 그 거리만큼 미끄러지게)
export function stepVel(W, C, decel) {
  const fam = famOf(W);
  if (!FAM_F[fam] || !famReady(W.p, fam)) return 0;
  const k = hitK(W, C), pr = FORM_PRIMS[fam]?.[k], d = pr ? primStep(pr) : STEP_HIT[W.id]?.[k % STEP_HIT[W.id].length] ?? STEP[fam] ?? 0;
  return Math.sign(d) * Math.sqrt(2 * decel * Math.abs(d));
}
// 무기 자리·각도(오른쪽을 볼 때 기준) — updateVisual이 쓴다. 손 좌표는 지금 몸 장의 손
export function weaponPose(W, p) {
  const A = atkFrame(W, p);
  if (!A) return null;
  const AIM = A.aim ?? 0, wa = (q) => (q.aim ? AIM : 0) + (q.a ?? 0);
  const P1 = POSES[A.key ?? A.f]?.w ?? {}, P0 = A.from !== null && A.from !== void 0 ? POSES[A.from]?.w ?? P1 : null;
  const a0 = P0 ? wa(P0) : W.cur?.a0 ?? wa(P1);
  const u = A.slot === "hit" ? (A.i === 2 || A.i === 3 ? ease(A.u) : A.u) : 1;
  const lerp = (x, y) => x + (y - x) * u;
  const b0 = P0 ? P0.a2 ?? 0 : P1.a2 ?? 0, s0 = P0 ? P0.sx ?? 1 : P1.sx ?? 1;
  const fi = A.f, hand = HANDS[fi], handB = HANDS_B[fi], sx = lerp(s0, P1.sx ?? 1);
  // 땅에 서 있으면 칼끝이 발바닥 줄(47) 아래로 들어가지 않게 아래로 향한 각도를 줄인다
  const len = (W.ws ? W.ws.width * (1 - W.ws.originX) : 24) * Math.abs(sx), ground = (h, x) => {
    const room = 47 - 1 - h[1];
    if (!p.body.onGround || Math.sin(x) * len <= room) return x;
    const m = Math.asin(Math.max(-1, Math.min(1, room / Math.max(1, len))));
    const xn = ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return xn < Math.PI / 2 ? m : xn < Math.PI ? Math.PI - m : x;
  };
  // 건틀릿은 주먹이라 무기 각도를 0.4배만 (쌍검과 같은 계열 장을 쓴다)
  const gk = W.id === "gauntlet" ? 0.4 : 1;
  const a = ground(hand, lerp(a0, wa(P1)) * gk), a2 = ground(handB, lerp(b0, P1.a2 ?? 0) * gk);
  return { f: fi, a, a2, sx, back: !!P1.back, hand, handB, swing: A.slot === "hit" && (A.i === 2 || A.i === 3), aFrom: ground(hand, a0), i: A.i, u: A.u, k: A.k, nock: P1.nock, draw: P1.draw, loose: P1.loose, flip: !!P1.flip, fam: famOf(W) };
}
let BOWI = null;
// 시위 없는 빈 활 그림(w_bow_ns): 시위(밝은 세로줄)와 그 외곽선, 시위와 활대 사이에 칠해진 어두운 칸을 지우고
//   활대 안쪽 외곽선 한 칸만 남긴다. 시위는 drawBowString이 선으로 (당김·떨림)
function bowInfo(sc, art) {
  const T = sc.textures, src = T.exists("w_bow") && T.get("w_bow"), fr = src && src.get();
  if (!fr) return null;
  const img = fr.source.image;
  // 같은 캔버스에 다른 활을 다시 그리므로(무기 바꾸기 → redrawTex) 그림 id까지 같아야 그대로 쓴다 (12/13: 폭풍 깃털을 든 뒤 장궁이 청록 활로 보이던 것)
  if (BOWI && BOWI.img === img && BOWI.art === art && T.exists("w_bow_ns")) return BOWI;
  const cv = document.createElement("canvas");
  cv.width = fr.cutWidth, cv.height = fr.cutHeight;
  const g = cv.getContext("2d");
  g.drawImage(img, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
  const D = g.getImageData(0, 0, cv.width, cv.height), W = cv.width, H = cv.height, k4 = (x, y) => (y * W + x) * 4;
  const A = (x, y) => D.data[k4(x, y) + 3], lum = (x, y) => (D.data[k4(x, y)] + D.data[k4(x, y) + 1] + D.data[k4(x, y) + 2]) / 3;
  // 시위 = 왼쪽 여섯 줄 중 밝은 칸이 가장 많은 세로줄
  let col = 0, best = -1;
  for (let x = 0; x < Math.min(6, W); x++) { let n = 0; for (let y = 0; y < H; y++) A(x, y) && lum(x, y) > 150 && n++; n > best && ((best = n), (col = x)); }
  let top = 0, bot = H - 1;
  while (top < H - 1 && !(A(col, top) && lum(col, top) > 150)) top++;
  while (bot > 0 && !(A(col, bot) && lum(col, bot) > 150)) bot--;
  const k = k4(col, Math.floor((top + bot) / 2)), color = (D.data[k] << 16) | (D.data[k + 1] << 8) | D.data[k + 2];
  for (let y = top + 1; y < bot; y++) {
    // 활대(밝은 칸)가 시작되는 곳 바로 앞 외곽선 한 칸만 남기고 왼쪽을 비운다
    let limb = -1;
    for (let x = col + 1; x < W; x++) if (A(x, y) && lum(x, y) > 60) { limb = x; break; }
    if (limb < 0) continue;
    for (let x = 0; x <= limb - 2; x++) D.data[k4(x, y) + 3] = 0;
  }
  g.putImageData(D, 0, 0);
  T.exists("w_bow_ns") && T.remove("w_bow_ns");
  T.addCanvas("w_bow_ns", cv);
  return (BOWI = { img, art, col, top, bot, W, H, color: color || 0xd8d0c0 });
}
//   게임 속 활은 늘 빈 활 + 선 시위: 쉴 때 곧게 · 걸기 1칸 · 당김 = 뒷손까지 V자 + 화살 · 놓은 직후 떨림
export function drawBowString(W, p, wp, hx, hy) {
  const ws = W.ws, sc = ws?.scene;
  if (!sc || W.id !== "bow") return;
  const g = (W.bowG ??= sc.add.graphics().setDepth(20.5));
  g.clear();
  // 활 동작을 빌린 활 아닌 무기(차크람)는 시위 없이 원래 그림 그대로
  if (!isBowArt(W.def)) { ws.texture.key !== "w_bow" && ws.setTexture("w_bow"); return; }
  const I = ws.visible && bowInfo(sc, artOf(W.def));
  const want = I ? "w_bow_ns" : "w_bow";
  sc.textures.exists(want) && (ws.texture.key !== want || ws.texture !== sc.textures.get(want)) && ws.setTexture(want); // 새로 만든 빈 활 텍스처로 다시 붙임
  if (!I) return;
  g.setDepth(ws.depth + 0.1);
  const T = p.facing, ang = ws.rotation, c = Math.cos(ang), s = Math.sin(ang), fy = T < 0 ? -1 : 1, sx = ws.scaleX;
  const pt = (lx, ly) => [hx + c * lx * sx - s * ly * fy, hy + s * lx * sx + c * ly * fy];
  const lx = I.col + 0.5 - ws.originX * I.W, t = pt(lx, I.top + 0.5 - (W.grip?.[1] ?? ws.originY) * I.H), b = pt(lx, I.bot + 0.5 - (W.grip?.[1] ?? ws.originY) * I.H);
  g.lineStyle(1, I.color, 1);
  if (wp?.draw) {
    const bx = p.body.x + (T > 0 ? wp.handB[0] - 24 : 23 - wp.handB[0]) + 0.5, by = p.body.y - 48 + wp.handB[1] + 0.5;
    g.lineBetween(t[0], t[1], bx, by), g.lineBetween(bx, by, b[0], b[1]);
    // 걸린 화살: 뒷손에서 활을 지나 6칸 더 (겨눈 방향)
    const L = Math.hypot(hx - bx, hy - by) + 6, ux = c * sx, uy = s;
    g.lineStyle(1, 0x8a6a44, 1).lineBetween(bx, by, bx + ux * L, by + uy * L);
    g.fillStyle(0xe6e8ee, 1).fillRect(Math.round(bx + ux * L) - 1, Math.round(by + uy * L) - 1, 2, 2);
    g.fillStyle(0xd8d0c0, 1).fillRect(Math.round(bx + ux * 2) - 1, Math.round(by + uy * 2) - 1, 2, 1);
    return;
  }
  const mx = (t[0] + b[0]) / 2, my = (t[1] + b[1]) / 2, j = wp?.loose ? (Math.floor(sc.time.now / 40) % 2 ? 1 : -1) : wp?.nock ? -1 : 0;
  const ox = -c * sx * j, oy = -s * j;
  g.lineBetween(t[0], t[1], mx + ox, my + oy), g.lineBetween(mx + ox, my + oy, b[0], b[1]);
  if (wp?.nock) {
    const L = 16;
    g.lineStyle(1, 0x8a6a44, 1).lineBetween(mx + ox, my + oy, mx + ox + c * sx * L, my + oy + s * L);
    g.fillStyle(0xe6e8ee, 1).fillRect(Math.round(mx + ox + c * sx * L) - 1, Math.round(my + oy + s * L) - 1, 2, 2);
  }
}
// 휘두름 잔상: 휘두름 두 장 동안, 앞 장 각도 → 지금 각도 사이를 칼끝 쪽 초승달로 메운다 (화면에 0.07초 남음)
const dkc = (c, k) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
export function drawSmear(W, p, wp, hx, hy) {
  const sc = W.ws?.scene;
  if (!sc) return;
  const g = (W.smearG ??= FXL.g(sc).setDepth(20.6)); // 보통 섞기: 날 재질 색이 하얗게 날아가지 않게
  g.clear();
  TFX.tick(W); // 이 무기 티어의 칼빛 그림을 조금씩 구워 둔다
  if (!wp?.swing || p.stow) return;
  // 채찍 · 사슬 분동은 줄 자체가 궤적 (flexwpn.js)
  const wpr = FORM_PRIMS[wp.fam]?.[wp.k];
  if (wp.fam === "whip" || wp.fam === "meteor" || wp.fam === "kusari" || (wp.fam === "snake" && wp.k === 2) || /^(kusari|meteor|whip)\.|snake\.2|fin\.throw/.test(wpr ?? "")) return; // 줄 · 사슬 무기는 줄 끝이 궤적을 그린다
  if (TFX.swing(W, p, wp) || Math.abs((wp.sx ?? 1) - 1) > 0.1) return; // 티어 칼빛 (tierfx.js)이 준비됐으면 그것만
  const T = p.facing, f = (c) => (T > 0 ? c : Math.PI - c);
  const len = W.ws.width * (1 - W.ws.originX), r1 = len + 1, r0 = len * 0.45;
  const a0 = f(wp.aFrom), a1 = f(wp.a);
  if (Math.abs(a1 - a0) < 0.15) return;
  const N = 10, pts = [];
  for (let k = 0; k <= N; k++) { const a = a0 + ((a1 - a0) * k) / N, r = r0 + (r1 - r0) * Math.sin((k / N) * Math.PI * 0.5 + 0.2); pts.push([hx + Math.cos(a) * r1, hy + Math.sin(a) * r1, hx + Math.cos(a) * Math.min(r1 - 1, r), hy + Math.sin(a) * Math.min(r1 - 1, r)]); }
  const fade = wp.i === 3 ? 1 - wp.u : 1, staff = famOf(W) === "staff";
  // 날 재질 색 (② 2-5): 넓은 테두리 띠 + 칼끝 쪽 얇은 심. 지팡이는 장식 색
  const [rim, core] = staff ? [W.def?.look?.accent ?? 0xffc080, 0xfff2dc] : bladeColors(W.def);
  const band = (col, al, inner) => {
    g.fillStyle(col, al * fade).beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    for (let k = N; k >= 0; k--) { const [ox, oy, ix, iy] = pts[k]; g.lineTo(ox + (ix - ox) * inner, oy + (iy - oy) * inner); }
    g.closePath().fillPath();
  };
  const rim5 = [0xffffff, core, rim, dkc(rim, 0.5), dkc(rim, 0.22)], mid = pts.map(([ox, oy, ix, iy]) => { const dx = ox - ix, dy = oy - iy, d = Math.hypot(dx, dy) || 1; return { x: (ox + ix) / 2, y: (oy + iy) / 2, nx: dx / d, ny: dy / d, w: d }; });
  if (!FXL.ribbon(g, mid, "blade", rim5, (1 - fade) * 0.95, 0.9)) band(rim, staff ? 0.5 : 0.36, 1), band(core, 0.62, 0.3);
  // 속성 잔광: 속성이 있는 무기가 강화 5단계 이상(또는 2차 융합 이상)이면 칼끝에서 속성 알갱이가 떨어진다
  const el = String(W.def?.element ?? "").split(/[+_]/)[0];
  if (PFX_PAL[el] && el !== "phys" && ((W.level ?? 0) >= 5 || (W.def?.tier ?? 0) >= 2) && Math.random() < 0.7) {
    const [tx, ty] = pts[N], P = PFX_PAL[el];
    HFX.spawnBits(sc, tx, ty, a1 + Math.PI, 0.6, { cols: [P[1], P[2], P[3]], sp: [8, 30], g: el === "fire" || el === "light" ? -40 : el === "ice" || el === "poison" ? 60 : 0, drag: 2, life: [0.15, 0.32], wh: [[1, 1], [1, 1], [2, 1]] }, 2, { spark: 1 });
  }
}
