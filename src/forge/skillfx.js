// 스킬 연출 (품질 계획 ② 2-5): 기본 스킬 24개를 하나씩 새로 그리는 도구
//   모두 도트 결 — 꼭짓점을 정수 칸에 맞추고 보통 섞기(빛 더하기 없음). 색은 손에 든 무기 날의 재질, 속성이 있으면 속성 5단계 (pfx.js PAL5)
//   칼빛은 띠 네 겹: 어두운 테두리 · 본색 · 밝은 날 · 가장 밝은 심(앞 날 1~2칸). 끝으로 갈수록 얇아지며 사라진다 (투명해지는 게 아니라)
//   층 둘: 뒤(몸 20 아래) · 앞. 타격 멈춤(hitstop) 동안 연출도 그 장에서 멈춘다. 땅이 밀리면(rebase) 같이 밀린다
import * as FXL from "./fxline.js";
import * as FXT from "./fxtier.js";
import { PAL5, play as pfxPlay } from "./pfx.js";
import * as FXP from "./fxp.js";
import * as HF from "./hitfeel.js";
import { ghostTex } from "./hero.js";
import { bladeColors } from "./weaponart.js";

const PI = Math.PI, TAU = PI * 2, R = Math.round;
const c01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const eo = (u) => 1 - (1 - u) * (1 - u);
const eo3 = (u) => 1 - (1 - u) ** 3;
const rnd = (a, b) => a + Math.random() * (b - a);
export function mix(a, b, k) {
  const f = (s) => R(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (f(16) << 16) | (f(8) << 8) | f(0);
}
const DUST = [0x7a6e5e, 0x645a4c, 0x52493e, 0x3e372f]; // 달빛 보정 뒤에도 흰 덩어리로 뜨지 않게 어둡게
const STONE = [0xd8d0c0, 0xa8a294, 0x7e786c, 0x545048, 0x302c28];
const ICE = PAL5.ice;
const IRON = [0xd8d4cc, 0xa09c94, 0x6e6a64, 0x46423e, 0x24221f];
const ROAR = [0xfff0c8, 0xffc870, 0xe08a3a, 0x9a4a22, 0x4a2010];
const BRASS = [0xfff0b0, 0xe8c060, 0xb88a30, 0x7a5418, 0x3a280c];

// 색: 속성이 있으면 속성 5단계, 없으면 무기 날 재질에서 5단계를 만든다
export function palOf(sc, el) {
  if (el && el !== "phys" && PAL5[el]) return PAL5[el];
  const [rim, core] = bladeColors(sc.player?.weapons?.def);
  return [mix(core, 0xffffff, 0.3), mix(core, rim, 0.3), mix(rim, 0x2a3442, 0.15), mix(rim, 0x161c26, 0.6), mix(rim, 0x0a0e14, 0.82)];
}
export const hasEl = (el) => !!(el && el !== "phys" && PAL5[el]);
// 속성 터짐 (속성이 있을 때만)
export function elBurst(sc, el, x, y, size = 1) {
  hasEl(el) && pfxPlay(sc, el, "burst", size, x, y);
}

// ── 장면마다 그리기 판 둘 + 연출 목록 ──
function st(sc) {
  if (sc.__skf && sc.__skf.sc === sc && sc.__skf.back.active) return sc.__skf;
  const S = (sc.__skf = { sc, list: [], ox: 0, back: FXL.g(sc).setDepth(18.8), front: FXL.g(sc).setDepth(29.2), glow: FXL.g(sc).setDepth(29.1).setBlendMode(1) });
  sc.events.on("postupdate", () => tick(S));
  sc.events.once("shutdown", () => { S.list = []; sc.__skf === S && (sc.__skf = null); });
  return S;
}
function tick(S) {
  const sc = S.sc;
  if (!S.back.active) return;
  const frozen = sc.fx && sc.fx.hitstop > 0;
  const dt = frozen ? 0 : Math.min(0.05, sc.game.loop.delta / 1000) * (sc.timeScale ?? 1);
  S.back.clear();
  S.front.clear();
  S.glow.clear();
  if (!S.list.length) return;
  S.list = S.list.filter((e) => {
    e.t += dt;
    if (e.t >= e.d) return e.end?.(), !1;
    if (e.t < 0) return !0;
    const dx = e.live ? 0 : S.ox - e.ox;
    dx && [S.back, S.front, S.glow].forEach((g) => (g.save(), g.translateCanvas(-dx, 0)));
    try {
      e.f(S, e.t / e.d, e.t, dt);
    } catch (err) {
      console.warn("skillfx", err);
      e.t = e.d;
    }
    dx && [S.back, S.front, S.glow].forEach((g) => g.restore());
    return !0;
  });
}
// 연출 하나: d초 동안 f(S, u, t, dt). o.delay 뒤에 시작 · o.live = 주인공을 따라가서 밀림 보정 없음
export function add(sc, d, f, o = {}) {
  const S = st(sc);
  S.list.length > 160 && S.list.shift();
  const e = { t: -(o.delay ?? 0), d, f: FXT.cap(f), ox: S.ox, live: !!o.live, end: FXT.cap(o.end) };
  S.list.push(e);
  return e;
}
export function shift(sc, T) {
  sc.__skf && (sc.__skf.ox += T);
}

// ── 그리기 바탕 ──
// 띠: 가운데 줄 P[i] = {x, y, nx, ny, w}, 앞 날 = +n 쪽. h0~h1 (-0.5 = 뒤 끝, 0.5 = 앞 날)
function ribbon(g, P, h0, h1, col, a = 1) {
  if (P.length < 2) return;
  g.fillStyle(col, a).beginPath();
  for (let i = 0; i < P.length; i++) {
    const q = P[i], k = q.w * h1;
    i ? g.lineTo(R(q.x + q.nx * k), R(q.y + q.ny * k)) : g.moveTo(R(q.x + q.nx * k), R(q.y + q.ny * k));
  }
  for (let i = P.length - 1; i >= 0; i--) {
    const q = P[i], k = q.w * h0;
    g.lineTo(R(q.x + q.nx * k), R(q.y + q.ny * k));
  }
  g.closePath().fillPath();
}
// 칼빛 네 겹 (lvl: 1 = 다 · 0.6 아래 = 심 없음 · 0.3 아래 = 테두리와 본색만)
function bands(g, P, pal, lvl = 1, a = 1, gl, art = "blade", seg) {
  if (FXL.ribbon(g, P, art, pal, (1 - lvl) * 0.95, a, art === "blade" ? 1.2 : 1.35, seg)) return gl && ribbon(gl, P, -0.9, 1.1, pal[2], 0.12 * lvl);
  gl && ribbon(gl, P, -0.9, 1.1, pal[2], 0.16 * lvl);
  ribbon(g, P, -0.5, 0.5, pal[3], a * 0.75);
  ribbon(g, P, -0.3, 0.5, pal[2], a);
  // 안쪽 결: 얇은 올 셋이 저마다 다른 길이로 풀린다
  const n = P.length - 1;
  if (n > 6 && P[n >> 1].w > 5) for (const [h0, f0, f1] of [[-0.42, 0.22, 0.9], [-0.24, 0.4, 0.98], [-0.05, 0.12, 0.8]]) ribbon(g, P.slice(Math.floor(n * (f0 + (1 - lvl) * 0.4)), Math.ceil(n * f1)), h0, h0 + 0.07, pal[1], a * 0.8);
  lvl > 0.3 && ribbon(g, P, 0.12, 0.5, pal[1], a);
  lvl > 0.6 && ribbon(g, P, 0.34, 0.5, pal[0], a);
}
// 칼빛 두께: 꼬리는 가늘고 머리 쪽이 두껍다가 머리 끝은 뾰족
const prof = (s) => Math.pow(Math.sin(PI * Math.min(1, s * 0.94 + 0.03)), 0.7) * (0.3 + 0.7 * s);
// 타원 호 위 점들 (앞 날 = 바깥)
function arcPts(cx, cy, rx, ry, aT, aH, W, n) {
  const P = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, a = aT + (aH - aT) * s, c = Math.cos(a), sn = Math.sin(a);
    let nx = c * ry, ny = sn * rx;
    const L = Math.hypot(nx, ny) || 1;
    (nx /= L), (ny /= L);
    const w = W * prof(s);
    P.push({ x: cx + c * rx - nx * w * 0.5, y: cy + sn * ry - ny * w * 0.5, nx, ny, w, a });
  }
  return P;
}

// ── 칼빛 (초승달) ── 머리가 a0→a1로 쓸고, 꼬리가 따라오며 얇아진다
//   o: { pal, w 두께, d 초, ry 납작(타원), split 앞뒤 나눔(돌기), sweep 머리가 다 쓰는 비율, follow() 주인공 따라감 }
export const TIER = { k: 1 }; // 무기 특수를 쓰는 동안만 그 무기 티어만큼 크게 (engine/weaponset.js updateSpecial)
// 칼빛 · 베기 줄 · 찌르기 크기: 무기 특수는 그 무기 티어, 스킬 · 마법은 그것을 낸 아이템 티어 (fxtier.js)
const tk = () => (TIER.k !== 1 ? TIER.k : FXT.size());
export function slash(sc, x, y, r, a0, a1, o = {}) {
  const K = tk();
  if (K !== 1) (o = { ...o, w: (o.w ?? 8) * K ** 1.2, ry: (o.ry ?? r) * K }), (r *= K);
  const pal = o.pal ?? palOf(sc, o.el), W = o.w ?? 8, ry = o.ry ?? r, sw = o.sweep ?? 0.38;
  return add(sc, o.d ?? 0.26, (S, u) => {
    const c = o.follow ? o.follow() : { x, y };
    const h = eo3(c01(u / sw)), tl = eo(c01((u - 0.08) / 0.92)) * 0.86;
    const aH = a0 + (a1 - a0) * h, aT = a0 + (a1 - a0) * tl;
    const span = Math.abs(aH - aT) * r;
    if (span < 3) return;
    const lvl = 1 - u, w = W * (1 - u * u * 0.85);
    const P = arcPts(c.x, c.y, r, ry, aT, aH, w, Math.max(6, Math.min(40, R(span / 3))));
    if (!o.split) return bands(o.back ? S.back : S.front, P, pal, lvl, 1, S.glow);
    // 돌기: 위쪽 반(sin < 0)은 몸 뒤, 아래쪽 반은 몸 앞
    let run = [P[0]], i0 = 0, back = Math.sin(P[0].a) < 0;
    for (let i = 1; i < P.length; i++) {
      const b = Math.sin(P[i].a) < 0;
      run.push(P[i]);
      if (b !== back || i === P.length - 1) (bands(back ? S.back : S.front, run, pal, lvl, 1, S.glow, "blade", [i0 / (P.length - 1), i / (P.length - 1)]), (run = [P[i]]), (i0 = i), (back = b));
    }
  }, { live: !!o.follow });
}

// ── 곧은 베기 줄 ── 순간 그어지고 가늘어지며 사라짐. o.split: 둘로 갈라짐(발도) · o.w 두께
export function cut(sc, x0, y0, x1, y1, o = {}) {
  const pal = o.pal ?? palOf(sc, o.el), W = (o.w ?? 5) * tk() ** 1.2, L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  const n = Math.max(6, Math.min(36, R(L / 6)));
  return add(sc, o.d ?? 0.3, (S, u) => {
    const rev = c01(u / (o.reveal ?? 0.12)), w = W * (1 - eo(c01((u - 0.1) / 0.9))) + 1;
    const off = o.split ? eo(c01((u - 0.25) / 0.75)) * o.split : 0;
    for (const sg of off ? [-1, 1] : [0]) {
      const P = [];
      for (let i = 0; i <= n; i++) {
        const s = (i / n) * rev, k = Math.sin(PI * Math.min(1, s / Math.max(0.01, rev))) ** 0.5;
        P.push({ x: x0 + ux * L * s - uy * off * sg, y: y0 + uy * L * s + ux * off * sg, nx: -uy, ny: ux, w: Math.max(0.6, w * k * (sg ? 0.6 : 1)) });
      }
      bands(o.back ? S.back : S.front, P, pal, 1 - u * 0.8, 1, S.glow, "lens");
    }
  });
}

// ── 찌르기 가시 ── 뾰족한 세모가 튀어나왔다 들어감 (dir 방향, 길이 len)
export function thrust(sc, x, y, ang, len, o = {}) {
  const K = tk();
  len *= K;
  const pal = o.pal ?? palOf(sc, o.el), W = (o.w ?? 5) * K ** 1.2, c = Math.cos(ang), s = Math.sin(ang);
  return add(sc, o.d ?? 0.14, (S, u) => {
    const k = u < 0.35 ? eo(u / 0.35) : 1 - (u - 0.35) / 0.65 * 0.6, L = len * k, w = W * (1 - u * 0.7);
    const P = [];
    for (let i = 0; i <= 8; i++) {
      const f = i / 8, ww = w * (1 - f) ** 0.8 * Math.min(1, f * 6 + 0.25);
      P.push({ x: x + c * L * f, y: y + s * L * f, nx: -s, ny: c, w: ww });
    }
    bands(S.front, P, pal, 1 - u * 0.8, 1, S.glow, "lens");
  });
}

// ── 땅 충격파 ── 납작한 타원 고리가 끊긴 짧은 획으로 퍼진다 (뒤 반은 몸 뒤)
export function shock(sc, x, gy, r, o = {}) {
  if (r < 100 && (o.flat ?? 0.24) < 0.5) {
    const sp = FXP.play(sc, "core", `slam${FXP.near(FXP.SLAMS, r)}`, x, gy, { tint: o.pal?.[2] ?? (hasEl(o.el) ? palOf(sc, o.el)[2] : 0xb8ae9c), depth: 29 });
    if (sp) return sp;
  }
  const pal = o.pal ?? (o.el && hasEl(o.el) ? palOf(sc, o.el) : STONE);
  return add(sc, o.d ?? 0.42, (S, u) => {
    const rr = r * (0.15 + 0.85 * eo3(u)), ry = rr * (o.flat ?? 0.24), n = 18, th = Math.max(1, R((o.w ?? 3) * (1 - u)));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (o.rot ?? 0.2), a2 = a + (TAU / n) * 0.62;
      const g = Math.sin(a) < 0 ? S.back : S.front, col = i % 3 ? pal[2] : pal[1];
      g.lineStyle(th, u > 0.6 ? pal[3] : col, 1).lineBetween(R(x + Math.cos(a) * rr), R(gy + Math.sin(a) * ry), R(x + Math.cos(a2) * rr), R(gy + Math.sin(a2) * ry));
    }
  });
}

// ── 흙먼지 ── 땅에서 뭉게뭉게 일었다가 가라앉음 (떠다니지 않고 0.5초 안에 끝)
export function dust(sc, x, gy, n = 6, o = {}) {
  const sp = FXP.play(sc, "core", `dust${FXP.near([5, 9, 14, 22], n * (o.sp ?? 1) * (o.size ?? 1))}`, x + (o.dir ?? 0) * 6, gy, { depth: 28.5 });
  if (sp) return sp;
  const P = [];
  for (let i = 0; i < n; i++) {
    const side = o.dir ? o.dir : i % 2 ? 1 : -1, sp = rnd(30, 90) * (o.sp ?? 1);
    P.push({ x: x + rnd(-4, 4), y: gy - 1, vx: side * sp * rnd(0.4, 1), vy: -rnd(6, 26), r: rnd(1.5, 3.5) * (o.size ?? 1), c: DUST[i % 3] });
  }
  return add(sc, o.d ?? 0.5, (S, u, t, dt) => {
    for (const q of P) {
      (q.x += q.vx * dt), (q.y += q.vy * dt), (q.vx *= 1 - 3 * dt), (q.vy *= 1 - 2 * dt);
      const rr = q.r * (1 + u * 1.4) * (1 - u * u);
      rr > 0.5 && S.front.fillStyle(q.c, 0.8).fillCircle(R(q.x), R(q.y - rr * 0.6), R(rr));
    }
  });
}

// ── 땅 갈라짐 ── 꺾인 금이 dir로 뻗어 나감. 속성이 있으면 금 속이 그 색으로 빛난다
export function crack(sc, x, gy, len, dir, o = {}) {
  const pts = [[x, gy]];
  let cx = x, cy = gy;
  while (Math.abs(cx - x) < len) (cx += dir * rnd(3, 7)), (cy = gy + R(rnd(-1.2, 1.4))), pts.push([cx, cy]);
  const br = [];
  for (let i = 2; i < pts.length - 1; i += 3) Math.random() < 0.6 && br.push([pts[i], [pts[i][0] + dir * rnd(2, 6), pts[i][1] + (Math.random() < 0.5 ? -2 : 2)]]);
  const glow = hasEl(o.el) ? palOf(sc, o.el) : null;
  return add(sc, o.d ?? 1.4, (S, u, t) => {
    const k = c01(t / (o.reveal ?? 0.25)), m = Math.max(2, R(pts.length * k)), fade = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
    const g = S.back;
    if (FXL.along(g, pts.slice(0, m), "crack", glow ?? [0xd8c0a0, 0x9a8468, 0x6a5844, 0x3a2e24, 0x14100c], 13, fade)) return;
    g.lineStyle(2, 0x1c140e, fade);
    g.beginPath().moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < m; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.strokePath();
    g.lineStyle(1, glow ? glow[1] : 0x8a7a64, fade * (glow ? 0.9 : 0.7));
    g.beginPath().moveTo(pts[0][0], pts[0][1] - (glow ? 0 : 2));
    for (let i = 1; i < m; i++) g.lineTo(pts[i][0], pts[i][1] - (glow ? 0 : 2));
    g.strokePath();
    for (const [a, b] of br) if (Math.abs(a[0] - x) < Math.abs(pts[m - 1][0] - x)) g.lineStyle(1, 0x1c140e, fade).lineBetween(a[0], a[1], b[0], b[1]);
  });
}

// ── 바위 가시 ── 땅에서 솟았다가(0.08초) 버티고 부서져 내려앉음. o.ice = 얼음 결정
export function spike(sc, x, gy, h, o = {}) {
  const se = o.ice ? "ice" : hasEl(o.el) ? o.el : "earth", sp = FXP.play(sc, se, `spike${FXP.near(FXP.SPIKES, h)}`, x, gy, { depth: 28, flip: Math.random() < 0.5 });
  if (sp) return sp;
  const pal = o.ice ? ICE : hasEl(o.el) && o.el !== "earth" ? [mix(STONE[0], palOf(sc, o.el)[1], 0.5), ...STONE.slice(1)] : STONE;
  const w = h * rnd(0.38, 0.5), lean = rnd(-0.18, 0.18) * h, tipx = x + lean;
  // 옆 꺾임 둘 (바위 결)
  const kL = [x - w * 0.5 + rnd(1, 3), gy - h * rnd(0.35, 0.55)], kR = [x + w * 0.5 - rnd(1, 3), gy - h * rnd(0.4, 0.6)];
  let crumbled = !1;
  return add(sc, o.d ?? 0.62, (S, u, t) => {
    const up = eo3(c01(t / 0.08)), down = u > 0.72 ? eo((u - 0.72) / 0.28) : 0, s = up * (1 - down);
    if (down > 0 && !crumbled) ((crumbled = !0), HF.spawnBits(sc, x, gy - h * 0.5, -PI / 2, 1.2, { ...HF.MB.stone, cols: [pal[1], pal[2], pal[3]], n: [5, 5] }, 5, { box: [w, h * 0.5] }));
    if (s <= 0.02) return;
    const Y = (yy) => gy - (gy - yy) * s, g = S.front, X = (xx) => x + (xx - x) * (0.7 + 0.3 * s);
    // 밝은 왼면 · 어두운 오른면 · 금 한 줄 · 테두리
    g.fillStyle(pal[3], 1).beginPath().moveTo(R(X(x - w * 0.5)), gy).lineTo(R(X(kL[0])), R(Y(kL[1]))).lineTo(R(X(tipx)), R(Y(gy - h))).lineTo(R(X(kR[0])), R(Y(kR[1]))).lineTo(R(X(x + w * 0.5)), gy).closePath().fillPath();
    g.fillStyle(pal[1], 1).beginPath().moveTo(R(X(x - w * 0.5 + 1)), gy).lineTo(R(X(kL[0] + 1)), R(Y(kL[1]))).lineTo(R(X(tipx)), R(Y(gy - h + 1))).lineTo(R(X(x - 1)), gy).closePath().fillPath();
    g.fillStyle(pal[2], 1).beginPath().moveTo(R(X(x)), gy).lineTo(R(X(tipx)), R(Y(gy - h + 1))).lineTo(R(X(kR[0] - 1)), R(Y(kR[1]))).lineTo(R(X(x + w * 0.5 - 1)), gy).closePath().fillPath();
    g.lineStyle(1, pal[4], 1).lineBetween(R(X(x + 1)), R(Y(gy - h * 0.25)), R(X(x + w * 0.2)), R(Y(gy - h * 0.55)));
    o.ice && g.fillStyle(pal[0], 1).fillRect(R(X(tipx)) - 1, R(Y(gy - h)) + 2, 1, 3);
  });
}

// ── 사슬 갈고리 ── 손(from)에서 대상(to)까지 날아가 걸리고, 당기면 감겨 돌아옴
//   o.out 나가는 시간 · o.back 돌아오는 시간 · onHook 걸린 순간
export function chain(sc, from, to, o = {}) {
  const tOut = o.out ?? 0.1, tBack = o.back ?? 0.16;
  let hooked = !1;
  return add(sc, tOut + (o.hold ?? 0.04) + tBack, (S, u, t) => {
    const A = from(), B = to();
    if (!hooked && t >= tOut) (hooked = !0), o.onHook?.();
    const k = t < tOut ? eo(t / tOut) : t < tOut + (o.hold ?? 0.04) ? 1 : 1 - eo((t - tOut - (o.hold ?? 0.04)) / tBack);
    const ex = A.x + (B.x - A.x) * k, ey = A.y + (B.y - A.y) * k, L = Math.hypot(ex - A.x, ey - A.y), n = Math.floor(L / 3);
    const ux = (ex - A.x) / (L || 1), uy = (ey - A.y) / (L || 1), sag = t < tOut ? 0 : Math.sin(PI * c01((t - tOut) / tBack)) * 0;
    const g = S.front;
    for (let i = 0; i < n; i++) {
      const s = i * 3, px = R(A.x + ux * s), py = R(A.y + uy * s + Math.sin((s / Math.max(1, L)) * PI) * sag);
      if (i % 2) g.fillStyle(IRON[3], 1).fillRect(px, py, 1, 1);
      else (g.fillStyle(IRON[3], 1).fillRect(px - 1, py - 1, 3, 3), g.fillStyle(IRON[1], 1).fillRect(px, py - 1, 1, 1), g.fillStyle(IRON[4], 1).fillRect(px, py, 1, 1));
    }
    // 갈고리 머리: 굽은 날
    const hx = R(ex), hy = R(ey), d = ux >= 0 ? 1 : -1;
    g.fillStyle(IRON[4], 1).fillRect(hx - 1, hy - 2, 3, 5);
    g.fillStyle(IRON[1], 1).fillRect(hx, hy - 2, 1, 4);
    g.fillStyle(IRON[2], 1).fillRect(hx + d, hy - 3, 2 * d, 1).fillRect(hx + d * 2, hy - 2, d, 1);
    g.fillStyle(IRON[0], 1).fillRect(hx + d * 2, hy - 3, 1, 1);
    g.fillStyle(IRON[2], 1).fillRect(hx - d, hy + 2, -2 * d, 1).fillRect(hx - d * 2, hy + 1, -d, 1);
  }, { live: !0 });
}

// ── 함성 물결 ── 앞뒤로 퍼지는 괄호 모양 획 3겹 + 땅 먼지
export function roar(sc, x, y, r, o = {}) {
  const pal = o.pal ?? (hasEl(o.el) ? palOf(sc, o.el) : ROAR), wave = FXP.play(sc, "core", `roar${FXP.near([44, 72, 110], r)}`, x, y, { tint: pal[2], pal, depth: 29.2, scale: r > 130 ? r / 110 : 1 });
  if (wave) return wave;
  for (let k = 0; k < 3; k++)
    add(sc, 0.4, (S, u) => {
      const rr = 10 + (r - 10) * eo(u), th = Math.max(1, R(3 * (1 - u)));
      for (const d of [-1, 1])
        for (let i = -3; i <= 3; i++) {
          const a = (d > 0 ? 0 : PI) + i * 0.2, a2 = a + 0.13;
          S.front.lineStyle(th, i === 0 ? pal[1] : u > 0.5 ? pal[3] : pal[2], 1).lineBetween(R(x + Math.cos(a) * rr), R(y + Math.sin(a) * rr * 0.8), R(x + Math.cos(a2) * rr), R(y + Math.sin(a2) * rr * 0.8));
        }
    }, { delay: k * 0.09 });
}

// ── 모여드는 줄 ── 바깥에서 안으로 빨려드는 짧은 획 (집중 · 조준)
export function converge(sc, at, o = {}) {
  const pal = o.pal ?? palOf(sc, o.el), n = o.n ?? 10, L = [], c0 = at(), fine = FXP.play(sc, "core", `charge${(o.r ?? 1) > 1.2 ? 1 : 0}`, c0.x, c0.y, { tint: pal[2], pal, depth: 29.2, dur: o.d ?? 0.5, follow: at });
  if (fine) return fine;
  for (let i = 0; i < n; i++) L.push({ a: (i / n) * TAU + rnd(-0.2, 0.2), r0: rnd(26, 40) * (o.r ?? 1), dl: rnd(0, 0.35) });
  return add(sc, o.d ?? 0.5, (S, u) => {
    const c = at();
    for (const q of L) {
      const k = c01((u - q.dl) / (1 - q.dl));
      if (k <= 0 || k >= 1) continue;
      const r1 = q.r0 * (1 - eo(k)) + 3, r2 = r1 + 5 * (1 - k) + 1;
      S.front.lineStyle(1, k > 0.6 ? pal[0] : pal[1], 1).lineBetween(R(c.x + Math.cos(q.a) * r1), R(c.y + Math.sin(q.a) * r1), R(c.x + Math.cos(q.a) * r2), R(c.y + Math.sin(q.a) * r2));
    }
  }, { live: !0 });
}

// ── 반짝 ── 네 갈래 별 (날 끝 · 눈)
export function glint(sc, at, o = {}) {
  const pal = o.pal ?? palOf(sc, o.el), s = o.s ?? 5, c0 = typeof at === "function" ? at() : at, fine = FXP.play(sc, "core", `star${FXP.near([5, 8, 13], s)}`, c0.x, c0.y, { tint: pal[2], pal, depth: 29.4, rate: 0.3 / (o.d ?? 0.22), follow: typeof at === "function" ? at : void 0 });
  if (fine) return fine;
  return add(sc, o.d ?? 0.22, (S, u) => {
    const c = typeof at === "function" ? at() : at, k = u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7, L = R(s * k), g = S.front, x = R(c.x), y = R(c.y);
    if (L < 1) return;
    g.fillStyle(pal[1], 1).fillRect(x - L, y, L * 2 + 1, 1).fillRect(x, y - L, 1, L * 2 + 1);
    L > 2 && g.fillStyle(pal[2], 1).fillRect(x - 1, y - 1, 1, 1).fillRect(x + 1, y + 1, 1, 1).fillRect(x + 1, y - 1, 1, 1).fillRect(x - 1, y + 1, 1, 1);
    g.fillStyle(pal[0], 1).fillRect(x, y, 1, 1);
  }, { live: typeof at === "function" });
}

// ── 잔상 ── 주인공(과 무기)의 지금 모습을 복사해 색을 입히고 흩어짐. o.dir 쪽으로 미끄러짐 · o.shards 사라질 때 조각
export function ghost(sc, p, x, y, o = {}) {
  const sp = p.sprite;
  if (!sp) return null;
  const pal = o.pal ?? palOf(sc, o.el), gt = ghostTex(p), d = o.d ?? 0.32;
  const img = sc.add.image(R(x), R(y), gt.key, gt.frame).setOrigin(sp.originX, sp.originY).setFlipX(o.flip ?? p.facing < 0).setTint(o.tint ?? pal[2]).setAlpha(o.a ?? 0.75).setDepth(19.6);
  const W = p.weapons?.ws, wi = W?.visible ? sc.add.image(R(W.x + (x - p.body.x)), R(W.y + (y - p.body.y)), W.texture.key, W.frame.name).setOrigin(W.originX, W.originY).setRotation(W.rotation).setFlipY(W.flipY).setTint(o.tint ?? pal[1]).setAlpha(o.a ?? 0.75).setDepth(19.7) : null;
  const objs = [img, wi].filter(Boolean);
  o.slide && sc.tweens.add({ targets: objs, x: `+=${o.slide}`, duration: d * 1000, ease: "Quad.easeOut" });
  sc.tweens.add({ targets: objs, alpha: 0, delay: d * 400, duration: d * 600, onComplete: () => objs.forEach((q) => q.destroy()) });
  o.shards && HF.spawnBits(sc, x, y - 12, -PI / 2, PI, { cols: [pal[1], pal[2], pal[3]], sp: [20, 70], g: -60, drag: 2, life: [0.25, 0.5], wh: [[2, 2], [1, 2], [1, 1]] }, o.shards, { box: [12, 24] });
  return img;
}

// ── 빛줄기 ── 너덜한 가장자리(4칸마다 1~2칸 들쭉날쭉, 장마다 다시)로 가늘어지며 사라짐
export function beam(sc, x0, y, x1, o = {}) {
  const pal = o.pal ?? palOf(sc, o.el), H = o.h ?? 12, dir = Math.sign(x1 - x0) || 1, L = Math.abs(x1 - x0);
  return add(sc, o.d ?? 0.4, (S, u) => {
    const k = u < 0.12 ? 1 + (1 - u / 0.12) * 0.4 : 1 - eo((u - 0.12) / 0.88), g = S.front;
    const fine = FXL.along(g, [[x0, y], [x0 + dir * 8, y], [x1, y]], "beam", pal, Math.max(3, H * 1.5 * k));
    if (!fine) for (const [col, f] of [[pal[3], 1], [pal[2], 0.7], [pal[1], 0.42], [pal[0], 0.18]]) {
      const h = H * f * k;
      if (h < 0.6) continue;
      for (let s = 0; s < L; s += 4) {
        const j = h > 2 ? R(rnd(-1, 1)) : 0, hh = Math.max(1, R(h + j)) * Math.min(1, (s + 6) / 14);
        g.fillStyle(col, 1).fillRect(R(x0 + dir * s) - (dir < 0 ? 4 : 0), R(y - hh / 2), 4, Math.max(1, R(hh)));
      }
    }
    // 총구 불꽃: 끝이 넷인 별
    if (u < 0.3) {
      const m = R(10 * (1 - u / 0.3));
      g.fillStyle(pal[1], 1).fillRect(R(x0) - m, R(y), m * 2, 1).fillRect(R(x0), R(y) - m, 1, m * 2);
      g.fillStyle(pal[0], 1).fillRect(R(x0) - 2, R(y) - 1, 4, 3);
    }
  });
}

// ── 모으는 빛 알갱이 ── 날 끝으로 빨려듦 (빛줄기 · 발도 준비)
export function gather(sc, at, d, o = {}) {
  const pal = o.pal ?? palOf(sc, o.el), Q = [], c0 = at(), fine = FXP.play(sc, "core", "charge0", c0.x, c0.y, { tint: pal[2], pal, depth: 29.2, dur: d, follow: at });
  if (fine) return fine;
  return add(sc, d, (S, u, t, dt) => {
    const c = at();
    if (Q.length < 18 && Math.random() < dt * 40) { const a = rnd(0, TAU), r = rnd(14, 26); Q.push({ a, r, v: rnd(40, 80) }); }
    for (const q of Q) q.r = Math.max(0, q.r - q.v * dt);
    for (let i = Q.length - 1; i >= 0; i--) Q[i].r <= 1 && Q.splice(i, 1);
    for (const q of Q) S.front.fillStyle(q.r < 8 ? pal[0] : pal[1], 1).fillRect(R(c.x + Math.cos(q.a) * q.r), R(c.y + Math.sin(q.a) * q.r), q.r < 8 ? 1 : 2, 1);
    const m = 1 + R(3 * u);
    S.front.fillStyle(pal[2], 1).fillRect(R(c.x) - m, R(c.y) - m + 1, m * 2 + 1, m * 2 - 1);
    S.front.fillStyle(pal[0], 1).fillRect(R(c.x) - 1, R(c.y), 3, 1).fillRect(R(c.x), R(c.y) - 1, 1, 3);
  }, { live: !0 });
}

// ── 바람 회오리 ── 위로 쌓인 납작한 타원 획들이 돌며 솟음 (발차기)
export function twister(sc, at, h, d, o = {}) {
  const te = hasEl(o.el) && o.el !== "phys" ? o.el : "wind", tw = FXP.play(sc, te, `tornado${h > 66 ? 1 : 0}`, at().x, at().y + 6, { dur: d, depth: 28, follow: () => { const q = at(); return { x: q.x, y: q.y + 6 }; } });
  if (tw) return tw;
  const pal = o.pal ?? (hasEl(o.el) ? palOf(sc, o.el) : PAL5.wind);
  return add(sc, d, (S, u, t) => {
    const c = at(), n = 5;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), rx = 8 + 14 * f * (1 - u * 0.3), y = c.y + 6 - h * f * eo(c01(u * 3)), rot = t * 18 + i * 1.3;
      for (let k = 0; k < 2; k++) {
        const a0 = rot + k * PI, a1 = a0 + 1.5;
        const P = arcPts(c.x, y, rx, rx * 0.28, a0, a1, 3 * (1 - u * 0.5), 10);
        let run = [P[0]], back = Math.sin(P[0].a) < 0;
        for (let j = 1; j < P.length; j++) {
          const b = Math.sin(P[j].a) < 0;
          run.push(P[j]);
          if (b !== back || j === P.length - 1) (bands(back ? S.back : S.front, run, pal, 0.5), (run = [P[j]]), (back = b));
        }
      }
    }
  }, { live: !0 });
}

// ── 몸에 두르는 기운 ── 함성: 발밑에서 혀처럼 솟는 짧은 획 (버프 동안, 0.18초마다 하나) · 톱니: 몸 뒤에서 도는 놋쇠 톱니 둘
export function aura(sc, p, dur, kind, o = {}) {
  const pal = o.pal ?? (kind === "gear" ? BRASS : hasEl(o.el) ? palOf(sc, o.el) : ROAR), L = [], fine = kind !== "gear" && FXP.play(sc, "core", "aura", p.cx, p.body.y, { tint: pal[2], pal, depth: 19.5, dur, follow: () => ({ x: p.cx, y: p.body.y }) });
  if (fine) return fine;
  let acc = 0;
  return add(sc, dur, (S, u, t, dt) => {
    const x = p.cx, fy = p.body.y, fade = u > 0.85 ? (1 - u) / 0.15 : 1;
    if (kind === "gear") {
      const gear = (gx, gy, r, n, rot) => {
        const g = S.back;
        g.fillStyle(pal[3], fade).fillCircle(R(gx), R(gy), r);
        for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; g.fillStyle(pal[2], fade).fillRect(R(gx + Math.cos(a) * (r + 1)) - 1, R(gy + Math.sin(a) * (r + 1)) - 1, 2, 2); }
        g.fillStyle(pal[1], fade).fillCircle(R(gx), R(gy), Math.max(1, r - 2));
        g.fillStyle(pal[4], fade).fillCircle(R(gx), R(gy), 1);
      };
      const bx = x - p.facing * 7;
      gear(bx, fy - 30, 5, 8, t * 3);
      gear(bx - p.facing * 7, fy - 22, 3, 6, -t * 5 + 0.3);
      return;
    }
    if (!p.dead && (acc -= dt) <= 0) (acc = 0.18), L.push({ x: x + rnd(-6, 6), y: fy, v: rnd(40, 70), t: 0, h: rnd(4, 8) });
    for (const q of L) (q.t += dt), (q.y -= q.v * dt);
    for (let i = L.length - 1; i >= 0; i--) L[i].t > 0.32 && L.splice(i, 1);
    for (const q of L) {
      const k = 1 - q.t / 0.32, hh = R(q.h * k);
      hh > 0 && S.back.fillStyle(k > 0.6 ? pal[1] : pal[2], fade).fillRect(R(q.x + (p.cx - x)), R(q.y), 1, hh);
    }
  }, { live: !0 });
}

// ── 속도선 ── 몸 뒤로 끌리는 가로 획들 (돌진 · 박치기)
export function speed(sc, p, d, o = {}) {
  const pal = o.pal ?? palOf(sc, o.el), L = [];
  return add(sc, d + 0.2, (S, u, t, dt) => {
    if (t < d && Math.random() < dt * 70) L.push({ x: p.cx - p.facing * rnd(0, 6), y: p.body.y - rnd(4, 34), l: rnd(8, 22), t: 0, dir: p.facing });
    for (const q of L) q.t += dt;
    for (let i = L.length - 1; i >= 0; i--) L[i].t > 0.18 && L.splice(i, 1);
    for (const q of L) { const k = 1 - q.t / 0.18, l = R(q.l * k); l > 0 && !FXL.ray(S.back, q.x - q.dir * (l + 4), q.y, q.x, q.y, "dash", pal, 4, 4, Math.min(1, k * 1.6)) && S.back.fillStyle(k > 0.5 ? pal[1] : pal[2], 1).fillRect(q.dir > 0 ? R(q.x - l) : R(q.x), R(q.y), l, 1); }
  });
}

// ── 덫 그림 (glue.js drawZone이 부른다) ── 쇠 받침 + 펼친 이빨 두 줄. 물면 이빨이 서로 맞물려 세워진다
export function drawTrap(g, z, T, pal) {
  const x = R(z.x), y = R(z.y), shut = z.armed === !1, k = shut ? Math.min(1, (z.shutT ?? 1) * 1) : 0;
  g.fillStyle(IRON[4], 1).fillRect(x - 9, y - 1, 19, 2);
  g.fillStyle(IRON[3], 1).fillRect(x - 8, y - 2, 17, 1);
  g.fillStyle(IRON[2], 1).fillRect(x - 2, y - 3, 5, 2);
  g.fillStyle(IRON[1], 1).fillRect(x - 1, y - 3, 1, 1);
  if (!shut) {
    // 펼친 턱: 양옆으로 누운 이빨
    for (const d of [-1, 1]) {
      g.fillStyle(IRON[3], 1).fillRect(d < 0 ? x - 9 : x + 2, y - 3, 8, 1);
      for (let i = 0; i < 4; i++) g.fillStyle(IRON[1], 1).fillRect(x + d * (3 + i * 2) - (d < 0 ? 0 : 0), y - 4, 1, 1);
    }
    // 가운데 발판: 속성 색이 천천히 숨쉰다
    pal && g.fillStyle(pal[2], 0.5 + Math.sin(T * 5) * 0.35).fillRect(x, y - 4, 1, 1);
  } else {
    // 닫힌 턱: 반원 두 개가 위로 서서 이빨이 맞물림
    const h = R(7 * k);
    g.fillStyle(IRON[3], 1).fillRect(x - 7, y - 2 - h, 2, h).fillRect(x + 6, y - 2 - h, 2, h);
    g.fillStyle(IRON[2], 1).fillRect(x - 6, y - 2 - h, 13, 1);
    for (let i = 0; i < 6; i++) g.fillStyle(i % 2 ? IRON[1] : IRON[0], 1).fillRect(x - 5 + i * 2, y - 1 - h + (i % 2), 1, 2);
  }
}

// ── 투사체 그림 (도트로 구움) ──
//   반월: 초승달 검기 (속성·날 색) · 단검 · 화살은 옛 그림을 쓴다
export function moonTex(sc, el) {
  const pal = palOf(sc, el), key = `skf_moon_${pal[2].toString(16)}`;
  if (sc.textures.exists(key)) return key;
  const W = 14, H = 28, c = document.createElement("canvas");
  (c.width = W), (c.height = H);
  const g = c.getContext("2d"), hex = (v) => "#" + v.toString(16).padStart(6, "0");
  // 바깥 원(반지름 13, 중심 -1,14)에서 안쪽 원(반지름 12, 중심 -5,14)을 뺀 초승달 — 오른쪽이 앞 날
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d1 = Math.hypot(x + 0.5 + 1, y + 0.5 - 14), d2 = Math.hypot(x + 0.5 + 5, y + 0.5 - 14);
      if (d1 > 13 || d2 < 12) continue;
      const edge = 13 - d1, inner = d2 - 12;
      const col = edge < 1 ? pal[0] : edge < 2.2 ? pal[1] : inner < 1 ? pal[4] : inner < 2 ? pal[3] : pal[2];
      g.fillStyle = hex(col);
      g.fillRect(x, y, 1, 1);
    }
  sc.textures.addCanvas(key, c);
  return key;
}

// 그림자 색 (그림자 걸음 · 속성 없을 때): 보라 빛이 아니라 먹빛
export const SHADE = [0x8a8494, 0x5a5464, 0x3a3444, 0x221e2a, 0x0e0c12];

// ── 반월 검기 꼬리 ── 날아가는 검기 뒤로 옅어지는 초승달 둘 + 땅에 가까우면 지나간 자리에 긁힌 자국
export function moonTrail(sc, q, el, groundAt) {
  const pal = palOf(sc, el), H = [], tok = q.hit, K = tk();
  let lastMark = null;
  return add(sc, 1.3, (S, u, t, dt) => {
    if (!q.active || q.hit !== tok) return; // 끝난 투사체 (통은 다시 쓰인다)
    H.push({ x: q.x, y: q.y });
    H.length > 6 && H.shift();
    const dir = Math.sign(q.vx) || 1;
    for (const [i, f] of [[0, 0.45], [2, 0.7]]) {
      const h = H[i];
      if (!h) continue;
      const P = arcPts(h.x - dir * 12 * K, h.y, 14 * K, 14 * K, dir > 0 ? -0.95 : PI + 0.95, dir > 0 ? 0.95 : PI - 0.95, 3 * K * (1 - f * 0.6), 10);
      bands(S.back, dir > 0 ? P : P.reverse().map((o) => ({ ...o })), [pal[2], pal[2], pal[3], pal[3], pal[4]], 0.2);
    }
    const gy = groundAt(q.x, q.y);
    if (gy - q.y < 18 && (lastMark == null || Math.abs(q.x - lastMark) >= 6)) (lastMark = q.x), HF.groundMark(sc, q.x, gy, { col: 0x2a2018, a: 0.55, w: 6, t: 2.5, line: 1 });
  }, { live: !0 });
}

// ── 막기 막 ── 몸 앞에 세운 얇은 쇠빛 초승달이 떨림 (받아치기)
export function guard(sc, p, d, o = {}) {
  const pal = o.pal ?? palOf(sc, o.el);
  return add(sc, d, (S, u, t) => {
    const f = p.facing, jit = (Math.floor(t * 30) % 2) * 0.06, k = u < 0.15 ? u / 0.15 : 1;
    const P = arcPts(p.cx + f * 2, p.cy - 4, 16, 20, f > 0 ? -1.1 - jit : PI + 1.1 + jit, f > 0 ? 1.1 + jit : PI - 1.1 - jit, 3 * k, 14);
    bands(S.front, P, pal, u < 0.8 ? 0.7 : 0.4);
    Math.floor(t * 12) % 3 === 0 && S.front.fillStyle(pal[0], 1).fillRect(R(p.cx + f * 18), R(p.cy - 4 + Math.sin(t * 40) * 10), 1, 2);
  }, { live: !0 });
}

// ── 꽂힌 단검 ── 빗나간 단검이 벽·땅에 꽂혀 0.8초 남았다가 빛이 꺼짐
export function stuck(sc, x, y, ang, el) {
  const pal = palOf(sc, el), c = Math.cos(ang), s = Math.sin(ang);
  return add(sc, 0.9, (S, u) => {
    const g = S.front, fade = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
    // 날(꽂혀 3칸만 보임) · 날밑 · 손잡이 — 날아온 반대쪽으로 튀어나옴
    for (let i = 0; i < 9; i++) {
      const px = R(x - c * i), py = R(y - s * i);
      g.fillStyle(i < 3 ? (i === 0 ? pal[1] : pal[2]) : i === 3 ? IRON[1] : i < 8 ? 0x5a3a24 : IRON[2], fade).fillRect(px, py, 1, 1);
    }
    u < 0.12 && g.fillStyle(pal[0], 1).fillRect(R(x) - 1, R(y), 3, 1);
  });
}

// ── 화면 어둡게 ── 한순간 반투명 먹빛 막 (발도 · 처형). 칼빛(앞 층)은 막 위에 그려져 더 밝아 보인다
export function dim(sc, a = 0.35, ms = 110, col = 0x0c0a12) {
  const C = sc.cameras.main, r = sc.add.rectangle(0, 0, C.width, C.height, col, a).setOrigin(0).setScrollFactor(0).setDepth(28.5);
  sc.tweens.add({ targets: r, alpha: 0, delay: ms * 0.4, duration: ms * 0.6, onComplete: () => r.destroy() });
}

// ── 화살 · 단검 그림 (도트로 구움, 오른쪽이 앞) ── 옛 흰 줄 그림 대신
//   화살 16×5: 쇠 촉 · 나무 살 · 깃 두 장 / 단검 11×5: 날(속성 색 날 끝) · 날밑 · 감은 손잡이
export function shotTex(sc, kind, el) {
  const pal = palOf(sc, el), key = `skf_${kind}_${pal[2].toString(16)}`;
  if (sc.textures.exists(key)) return key;
  const rows = kind === "arrow"
    ? ["f.f.............", ".fff.sssssssssh.", "fffsssssssssshhH", ".fff.sssssssssh.", "f.f............."]
    : ["....g......", "....gbbbbe.", "kkkkgbbbbbE", "....gdddd..", "....g......"];
  const C = { f: 0xd8d0c0, s: 0x7a5432, h: IRON[2], H: IRON[0], g: IRON[3], k: 0x5a3a24, b: pal[2], d: pal[3], e: pal[1], E: pal[0] };
  const c = document.createElement("canvas");
  (c.width = rows[0].length), (c.height = rows.length);
  const g = c.getContext("2d");
  rows.forEach((r, y) => [...r].forEach((ch, x) => C[ch] != null && ((g.fillStyle = "#" + C[ch].toString(16).padStart(6, "0")), g.fillRect(x, y, 1, 1))));
  sc.textures.addCanvas(key, c);
  return key;
}
