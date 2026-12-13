// 휘는 무기 그리기 (12/13 무기 다시 만들기): 채찍 줄 · 사슬낫 사슬과 분동 + 아이템 고유 계열의 타격 효과
//   줄 = "따라가기" 사슬: 마디 i는 손잡이 각도의 i×lag초 전 값을 따른다 → 손목을 휘두르면 줄이 늦게 따라와 고리를 그리며 풀리고 끝이 튄다
//   처짐(slack)이 크면 마디가 아래로 늘어지고, 땅 아래로는 내려가지 않는다. 쉴 때 채찍은 허리춤에 감긴 고리, 사슬은 낫 자루 끝에서 뒷손까지 늘어진다
//   모든 선은 1칸 단위 사각형으로 찍는다 (게임 그림처럼 또렷하게) — 바깥 짙은 선 + 안 색
import * as VFX from "./vfx.js";
import { famOf, hitIndex } from "./hero.js";
import { bladeColors } from "./weaponart.js";
import { play } from "./sndgame.js";

const TAU = Math.PI * 2, R = Math.round;
const wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const OUT = 0x150e0a;

// ── 찍기 ──
// 꺾은선 → 칸 목록 [x, y, s(0~1 줄 위 자리)]
function cellsOf(pts) {
  const out = [], seen = new Set(), n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0), m = Math.max(1, Math.ceil(L * 2));
    for (let k = 0; k <= m; k++) {
      const u = k / m, x = R(x0 + (x1 - x0) * u), y = R(y0 + (y1 - y0) * u), key = x * 4096 + y;
      seen.has(key) || (seen.add(key), out.push([x, y, (i + u) / n]));
    }
  }
  return out;
}
// 줄 그리기: w(s) = 굵기(1~2) · col(s, i, x, y) = 색
function stroke(g, pts, w, col, outA = 1) {
  const C = cellsOf(pts);
  g.fillStyle(OUT, outA);
  for (const [x, y, s] of C) { const k = w(s); g.fillRect(x - 1, y - 1, k + 2, k + 2); }
  C.forEach(([x, y, s], i) => { g.fillStyle(col(s, i, x, y), 1); g.fillRect(x, y, w(s), w(s)); });
  return C;
}
function blob(g, x, y, r, c0, c1) {
  x = R(x), y = R(y);
  g.fillStyle(OUT, 1).fillRect(x - r - 1, y - r, 2 * r + 3, 2 * r + 1).fillRect(x - r, y - r - 1, 2 * r + 1, 2 * r + 3);
  g.fillStyle(c0, 1).fillRect(x - r, y - r, 2 * r + 1, 2 * r + 1);
  g.fillStyle(c1, 1).fillRect(x - r, y - r, 1, 1);
}
// 무기 그림 위 칸(lx, ly: 그림 칸 좌표) → 세계 좌표 (뒤집기 · 가로 배율 포함)
function wsPt(W, lx, ly) {
  const ws = W.ws, gx = (W.grip?.[0] ?? ws.originX) * ws.width, gy = (W.grip?.[1] ?? ws.originY) * ws.height;
  const fy = ws.flipY ? -1 : 1, x = (lx - gx) * ws.scaleX, y = (ly - gy) * fy, c = Math.cos(ws.rotation), s = Math.sin(ws.rotation);
  return [ws.x + c * x - s * y, ws.y + s * x + c * y];
}

// ── 따라가기 사슬 ──
function rec(S, now, a) {
  const H = S.hist, last = H[H.length - 1];
  const v = last ? last[1] + wrap(a - last[1]) : a;
  if (last && now - last[0] < 0.001) last[1] = v;
  else H.push([now, v]);
  while (H.length > 2 && now - H[1][0] > 0.7) H.shift();
}
function histAt(S, t) {
  const H = S.hist;
  if (!H.length) return 0;
  if (t >= H[H.length - 1][0]) return H[H.length - 1][1];
  for (let i = H.length - 1; i > 0; i--) {
    const [t1, a1] = H[i], [t0, a0] = H[i - 1];
    if (t >= t0) return a0 + (a1 - a0) * ((t - t0) / Math.max(1e-4, t1 - t0));
  }
  return H[0][1];
}
// 뿌리(x, y)에서 len 만큼: 마디 seg칸 · lag초 · 처짐 slack · 땅 gy
function chainPts(S, now, x, y, len, seg, lag, slack, gy) {
  const n = Math.max(1, Math.floor(len / seg)), pts = [[x, y]];
  for (let i = 1; i <= n; i++) {
    const s = i / n, a = histAt(S, now - i * lag), d = slack * Math.pow(s, 1.2) * 0.95 + 0.05 * s;
    const b = a + wrap(Math.PI / 2 - a) * d;
    let px = pts[i - 1][0] + Math.cos(b) * seg, py = pts[i - 1][1] + Math.sin(b) * seg;
    gy != null && py > gy && (py = gy);
    pts.push([px, py]);
  }
  return pts;
}
// 늘어진 사슬 (두 점 사이, 길이 L0만큼 처짐)
function sagPts(x0, y0, x1, y1, L0) {
  const d = Math.hypot(x1 - x0, y1 - y0), sag = Math.max(2, (L0 - d) * 0.45), pts = [];
  for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 4 * sag * u * (1 - u)]); }
  return pts;
}

// ── 채찍 ──
const LEA = [0x8a5e38, 0x6e4a2c, 0x5a3c22];
function whip(W, p, g, S, now, dt) {
  const ws = W.ws, T = p.facing, sc = ws.scene, vis = ws.visible;
  ws.setVisible(false);
  if (!vis) return;
  const [rim, core] = bladeColors(W.def), r = ws.rotation, ca = Math.cos(r), sa = Math.sin(r), hx = ws.x, hy = ws.y;
  // 손잡이: 손 뒤 2칸 ~ 앞 6칸, 끝에 쇠 꼭지
  const rx = hx + ca * 6, ry = hy + sa * 6;
  stroke(g, [[hx - ca * 2, hy - sa * 2], [rx, ry]], () => 2, (s, i) => (i % 3 ? 0x523820 : 0x74502e));
  blob(g, hx - ca * 3, hy - sa * 3, 0, 0xa8803e, 0xdcb46e);
  const C = W.cur, gy = p.body.onGround ? p.body.y - 1 : null, charging = !C && !W.sp && (p.host?.fr?.chg?.t ?? 0) >= 0.2;
  // 모으기: 머리 위에서 줄을 돌린다 (손잡이 각도 대신 돌아가는 각도)
  charging ? ((S.spin = (S.spin ?? 0) + dt * 16), rec(S, now, -Math.PI / 2 + T * S.spin)) : rec(S, now, r);
  let want = 0, slack = 1;
  if (W.sp?.rope) { S.len = 0; return; } // 특수(갈고리 채찍)가 줄을 그린다
  if (C && !C.step.projectile) {
    const E = C.step, h = E.windup, m = E.active, t = C.t, Lm = (E.range ?? 70) * 0.82;
    want = t < h ? Lm * (0.55 + 0.45 * (t / Math.max(0.01, h))) : Lm;
    slack = t < h ? 0.3 : t < h + m ? 0 : clamp01((t - h - m) / 0.28);
    S.len = Math.min(want, S.len + 900 * dt);
  } else if (charging) (S.len = Math.min(34, S.len + 300 * dt)), (slack = 0);
  else S.len = Math.max(0, S.len - 260 * dt);
  if (S.len > 10) {
    const pts = chainPts(S, now, rx, ry, S.len, 3, 0.0052, slack, gy);
    stroke(g, pts, (s) => (s < 0.4 ? 2 : 1), (s, i) => (s > 0.94 ? core : s < 0.5 ? (i % 4 ? rim : LEA[1]) : i % 4 ? LEA[0] : LEA[2]));
    S.tip = pts[pts.length - 1];
    // 끝이 튀는 순간: 공기를 찢는 소리 · 흰 불티
    if (C && C.t >= C.step.windup + C.step.active * 0.45 && S.crack !== C) {
      S.crack = C;
      const [tx, ty] = S.tip;
      crackFx(sc, tx, ty, core);
      play("swing_quick", 1.4), play("crit", 0.5);
    }
  } else {
    // 허리춤 고리: 손에 쥔 손잡이 아래로 감긴 줄 두 바퀴
    const cx = hx + T * 1, cy = hy + 4;
    for (const [ox, oy, rw, rh] of [[0, 0, 3.5, 5], [-T * 1.5, 1, 3, 4.5]]) {
      const pts = [];
      for (let k = 0; k <= 20; k++) { const q = (k / 20) * TAU; pts.push([cx + ox + Math.cos(q) * rw, cy + oy + Math.sin(q) * rh]); }
      stroke(g, pts, () => 1, (s, i) => (i % 5 ? rim : LEA[1]));
    }
  }
}
// 채찍 끝 터짐: 짧은 흰 빛 + 불티
function crackFx(sc, x, y, col) {
  const g = sc.add.graphics().setDepth(22).setBlendMode(1);
  g.fillStyle(0xffffff, 1).fillRect(R(x) - 3, R(y), 7, 1).fillRect(R(x), R(y) - 3, 1, 7);
  g.fillStyle(col, 0.7).fillRect(R(x) - 1, R(y) - 1, 3, 3);
  sc.tweens.add({ targets: g, alpha: 0, scale: { from: 1, to: 1 }, duration: 110, onComplete: () => g.destroy() });
  VFX.puff(sc, "spark", "none", x, y, 3);
}

// ── 사슬낫 ──
const STL = [0x9e998e, 0x56545a];
const linkCol = (s, i) => STL[(i >> 1) & 1];
function weight(g, x, y) { blob(g, x, y, 1, 0x3a383e, 0x9e998e); }
function kusari(W, p, g, S, now, dt, hand, handB) {
  const ws = W.ws, T = p.facing, sc = ws.scene;
  if (W.sp?.thrown) ws.setVisible(false); // 낫을 던진 동안 (특수가 날아가는 낫을 그린다)
  if (!ws.visible && !W.sp?.thrown) return;
  const C = W.cur, k = C && !C.step.projectile ? hitIndex(W, C) : -1, gy = p.body.onGround ? p.body.y - 1 : null;
  const [bx, by] = wsPt(W, 1, 10.5); // 자루 끝 고리
  const [kx, ky] = handB;
  if (W.sp?.chain) return; // 특수가 사슬을 그린다
  // 낫 자루 끝 → 뒷손: 늘어진 사슬
  stroke(g, sagPts(bx, by, kx, ky, 26), () => 1, linkCol);
  if (k === 2 || k === 3) {
    const E = C.step, h = E.windup, m = E.active, t = C.t, end = Math.max(h + m + 0.08, C.total * 0.92);
    let a, len, slack = 0;
    if (k === 2 || t < h) {
      // 돌리기: 위에서 앞으로 넘어가는 원 (2바퀴 / 던지기 전 1바퀴)
      const w = k === 2 ? (2 * TAU) / Math.max(0.2, end) : TAU / Math.max(0.1, h), q = -Math.PI / 2 + w * t;
      a = T > 0 ? q : Math.PI - q, len = 22;
    } else {
      const Lt = (E.range ?? 90) * 0.9, u = clamp01((t - h) / Math.max(0.03, m)), back = clamp01((t - h - m) / Math.max(0.08, end - h - m));
      a = T > 0 ? -0.04 : Math.PI + 0.04;
      len = back > 0 ? Lt - (Lt - 22) * back : 22 + (Lt - 22) * Math.pow(u, 0.7);
      slack = back * 0.3;
      if (t >= h + m * 0.8 && S.hit !== C) (S.hit = C), VFX.puff(sc, "spark", "none", kx + Math.cos(a) * Lt, ky + Math.sin(a) * Lt, 4), play("thud", 1.8);
    }
    rec(S, now, a);
    const pts = chainPts(S, now, kx, ky, len, 3, k === 2 ? 0.012 : 0.006, slack, gy);
    stroke(g, pts, () => 1, linkCol);
    const [ex, ey] = pts[pts.length - 1];
    weight(g, ex, ey);
    return;
  }
  // 쉴 때 · 낫질: 뒷손 아래로 분동이 흔들린다
  S.sw = (S.sw ?? 0) + ((Math.max(-0.9, Math.min(0.9, -(p.body.vx ?? 0) * 0.004)) - (S.sw ?? 0)) * Math.min(1, dt * 8));
  const q = Math.PI / 2 + S.sw, ex = kx + Math.cos(q) * 6, ey = Math.min(gy ?? 1e9, ky + Math.sin(q) * 6);
  stroke(g, [[kx, ky], [ex, ey]], () => 1, linkCol);
  weight(g, ex, ey);
  rec(S, now, -Math.PI / 2);
}

// ── 매 장면: weaponset.updateVisual 끝에서 ──
export function flexDraw(W, p, AP, hand, handB) {
  const fam = famOf(W), ws = W.ws, sc = ws?.scene;
  if (fam !== "whip" && fam !== "kusari") return void W.flexG?.clear();
  if (!sc) return;
  const g = (W.flexG ??= sc.add.graphics());
  g.clear().setDepth(20.45);
  const S = (W._flex ??= { hist: [], len: 0, t0: 0 }), now = sc.time.now / 1000, dt = Math.min(0.05, Math.max(0, now - S.t0));
  S.t0 = now;
  if (p.dead || W.sheathed || p.stow) return void (fam === "whip" && ws.setVisible(false));
  fam === "whip" ? whip(W, p, g, S, now, dt) : kusari(W, p, g, S, now, dt, hand, handB);
}

// ── 타격 순간 (weaponset.strikeFx): 계열 고유 효과 ──
export function famStrike(W, C) {
  const fam = famOf(W), p = W.p, sc = W.ws?.scene, fx = p.host?.fx;
  if (!sc) return;
  const k = hitIndex(W, C), d = C.dir, b = p.body;
  if (fam === "axe") {
    // 도끼머리가 땅을 문다: 돌 조각 · 먼지 · 짧은 갈라짐 (3타는 크게)
    const x = p.cx + d * (k === 2 ? 40 : 34), y = b.y - 1;
    if (k === 1) return;
    sc.time.delayedCall(k === 2 ? 50 : 35, () => {
      VFX.puff(sc, "rock", "earth", x, y, k === 2 ? 6 : 3), VFX.puff(sc, "smoke", "earth", x, y, k === 2 ? 8 : 4);
      fx?.shake(k === 2 ? 4 : 1.5), k === 2 && (fx?.stop(0.07), play("thud", 1.1));
      if (k === 2) {
        const g = sc.add.graphics().setDepth(9.5);
        g.lineStyle(2, 0x120c08, 0.9).beginPath().moveTo(x - d * 6, y);
        for (let q = 0; q < 5; q++) g.lineTo(x + d * (q * 6), y + (q % 2 ? -1 : 1) * 0.8);
        g.strokePath();
        sc.tweens.add({ targets: g, alpha: 0, delay: 500, duration: 800, onComplete: () => g.destroy() });
      }
    });
  } else if (fam === "reap" && k === 1) {
    // 풀베기: 발목 높이로 몸 앞(보는 쪽 아래 반)을 지나가는 납작한 낫 궤적 — 뒤에서 앞으로 갈수록 두껍고 밝게
    const g = sc.add.graphics().setDepth(21.4), cx = p.cx, cy = b.y - 7, [rim, core] = bladeColors(W.def), N = 22;
    const at = (u, rr) => { const q = Math.PI * (1 - u); return [cx + d * Math.cos(q) * 46 * rr, cy + Math.sin(q) * 9 * rr]; };
    for (const [col, al, w0] of [[rim, 0.5, 3], [core, 0.9, 1.4]]) {
      g.fillStyle(col, al).beginPath();
      for (let i = 0; i <= N; i++) { const [x, y] = at(i / N, 1); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      for (let i = N; i >= 0; i--) { const u = i / N, [x, y] = at(u, 1 - (w0 * Math.sin(Math.PI * Math.pow(u, 0.7))) / 30); g.lineTo(x, y); }
      g.closePath().fillPath();
    }
    sc.tweens.add({ targets: g, alpha: 0, duration: 180, ease: "Quad.easeIn", onComplete: () => g.destroy() });
    VFX.puff(sc, "leaf", "wind", cx + d * 30, b.y - 3, 4);
  } else if (fam === "reap" && k === 0) fx?.shake(1.5);
}

// ── 특수가 쓰는 던진 줄 (갈고리 채찍 · 사슬 던지기): 날아가는 동안 물결치다가 닿으면 곧게 ──
//   u = 0(막 던짐) ~ 1(다 뻗음) · kind = "whip" | "chain"
export function ropeLine(g, x0, y0, x1, y1, u, kind, W) {
  g.clear();
  const L = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(2, Math.ceil(L / 3)), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, A = 6 * (1 - u), pts = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, off = A * Math.sin(s * Math.PI * 2.5 - u * 8) * s + (kind === "chain" ? 3 * Math.sin(Math.PI * s) * (1 - u) : 0);
    pts.push([x0 + (x1 - x0) * s + nx * off, y0 + (y1 - y0) * s + ny * off]);
  }
  if (kind === "whip") {
    const [rim, core] = bladeColors(W?.def);
    stroke(g, pts, (s) => (s < 0.4 ? 2 : 1), (s, i) => (s > 0.94 ? core : i % 4 ? (s < 0.5 ? rim : LEA[0]) : LEA[2]));
  } else stroke(g, pts, () => 1, linkCol);
  return pts;
}
export const drawWeight = weight;
