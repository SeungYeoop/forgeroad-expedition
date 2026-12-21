// 휘는 무기 그리기 (12/13 무기 다시 만들기): 채찍 줄 · 사슬낫 사슬과 분동 + 아이템 고유 계열의 타격 효과
//   줄 = "따라가기" 사슬: 마디 i는 손잡이 각도의 i×lag초 전 값을 따른다 → 손목을 휘두르면 줄이 늦게 따라와 고리를 그리며 풀리고 끝이 튄다
//   처짐(slack)이 크면 마디가 아래로 늘어지고, 땅 아래로는 내려가지 않는다. 쉴 때 채찍은 허리춤에 감긴 고리, 사슬은 낫 자루 끝에서 뒷손까지 늘어진다
//   모든 선은 1칸 단위 사각형으로 찍는다 (게임 그림처럼 또렷하게) — 바깥 짙은 선 + 안 색
import * as FXL from "./fxline.js";
import * as VFX from "./vfx.js";
import * as FXP from "./fxp.js";
import * as FXT from "./fxtier.js";
import * as TT from "./tiertrail.js";
import { famOf, hitIndex, primOf } from "./hero.js";
import { bladeColors, GRID_PAL } from "./weaponart.js";
import { formOfFam } from "./heroatk4.js";
import { FORM_SHOT } from "./balance.js";
import { play } from "./sndgame.js";
import { wwmStrike, wwmShots } from "./fusion/wwm.js";
import { wwmRecolor } from "./fusion/wwmart.js";
import { WWM_PRE } from "./fusion/wwmname.js";
// 2차 융합(형태 + 마법): 사슬 끝 머리도 그 마법 속성 재질로 (손에 든 그림과 같은 재질)
const FLEXEL = new Map();
function flexOf(X, W) {
  const el = WWM_PRE[W.ws?.def?.wwm]?.[1];
  if (!X || !el || !X.head) return X;
  const k = X.head;
  let M = FLEXEL.get(k);
  M || FLEXEL.set(k, (M = {}));
  return (M[el] ??= { ...X, head: wwmRecolor(X.head, el) });
}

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

// 손(x, y)에서 끝(ex, ey)까지 팽팽한 사슬: 마디 seg칸 · 가운데가 bow칸 처짐(돌아가는 원 바깥으로 살짝 휨)
function tautPts(x, y, ex, ey, seg, bow) {
  const L = Math.hypot(ex - x, ey - y), n = Math.max(1, Math.round(L / seg)), pts = [];
  for (let i = 0; i <= n; i++) { const s = i / n, b = Math.sin(s * Math.PI) * bow; pts.push([x + (ex - x) * s, y + (ey - y) * s + b * 0.5 + Math.abs(b) * 0.5]); }
  return pts;
}
// ── 채찍 ──
const LEA = [0x8a5e38, 0x6e4a2c, 0x5a3c22];
function whip(W, p, g, S, now, dt) {
  const ws = W.ws, T = p.facing, sc = ws.scene, vis = ws.visible;
  ws.setVisible(false);
  if (!vis) return;
  const O = S.o ?? {}, [rim0, core0] = bladeColors(W.def), rim = O.rim ?? rim0, core = O.core ?? core0, LE3 = O.lea ?? LEA, r = ws.rotation, ca = Math.cos(r), sa = Math.sin(r), hx = ws.x, hy = ws.y;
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
    const E = C.step, h = E.windup, m = E.active, t = C.t, Lm = (E.range ?? 70) * 0.82 * (O.lenK ?? 1);
    want = t < h ? Lm * (0.55 + 0.45 * (t / Math.max(0.01, h))) : Lm;
    slack = t < h ? 0.3 : t < h + m ? 0 : clamp01((t - h - m) / 0.28);
    S.len = Math.min(want, S.len + 900 * dt);
  } else if (charging) (S.len = Math.min(34, S.len + 300 * dt)), (slack = 0);
  else S.len = Math.max(0, S.len - 260 * dt);
  if (S.len > 10) {
    const pts = chainPts(S, now, rx, ry, S.len, 3, 0.0052, slack, gy);
    stroke(g, pts, (s) => (s < (O.thick ?? 0.4) ? 2 : 1), (s, i) => (s > 0.94 ? core : s < 0.5 ? (i % 4 ? rim : LE3[1]) : i % 4 ? LE3[0] : LE3[2]));
    // 가시: 줄 마디마다 바깥으로 튀어나온 쇠 가시 한 칸
    if (O.barbs) for (let i = 4; i < pts.length - 2; i += 3) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay) || 1; g.fillStyle(i % 2 ? 0xc4beb2 : 0x787470, 1).fillRect(R(ax - ((by - ay) / L) * 2), R(ay + ((bx - ax) / L) * 2), 1, 1); }
    // 쇳물 · 바람 채찍: 줄을 따라 불티 · 잎
    O.el && Math.random() < 0.5 && (() => { const [qx, qy] = pts[Math.floor(Math.random() * pts.length)]; VFX.puff(sc, O.el === "fire" ? "flame" : "leaf", O.el === "fire" ? "fire" : "wind", qx, qy, 1); })();
    S.tip = pts[pts.length - 1];
    // 끝이 튀는 순간: 공기를 찢는 소리 · 흰 불티
    if (C && C.t >= C.step.windup + C.step.active * 0.45 && S.crack !== C) {
      S.crack = C;
      const [tx, ty] = S.tip;
      crackFx(sc, tx, ty, core, W);
      play("swing_quick", 1.4), play("crit", 0.5);
      O.onCrack?.(W, C, tx, ty, pts);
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
// 줄 끝이 튀는 순간 (12/21): pixelFX 치명 불꽃(티어만큼 크게 · 티어 색) + 2티어부터 그 티어만의 맞힘 그림(t{g}_속성 hit)
function crackFx(sc, x, y, col, W) {
  const it = W?.def?.frItem, tg = FXT.tierOf(it), el = FXP.colOf(it?.el ? VFX.pfxEl(it.el) : "phys");
  if (it) {
    FXP.need(sc, "core");
    const cs = FXT.run(0, () => FXP.play(sc, "core", "crit", x, y, { depth: 22.5, flip: Math.random() < 0.5 })); // 티어로 늘리면 도트가 뭉개진다 — 크기는 맞힘 그림(티어마다 구움)이 맡는다
    cs && cs.setScale(0.8 + 0.05 * tg);
    const pk = FXT.packOf(tg, el), pk2 = pk && (FXP.ready(pk) ? pk : FXT.packOf(tg, "phys"));
    pk2 && FXT.run(0, () => FXP.play(sc, pk2, "hit", x, y, { depth: 22.6, scale: 0.85 }));
  }
  const g = FXL.g(sc).setDepth(22).setBlendMode(1);
  g.fillStyle(0xffffff, 1).fillRect(R(x) - 3, R(y), 7, 1).fillRect(R(x), R(y) - 3, 1, 7);
  g.fillStyle(col, 0.7).fillRect(R(x) - 1, R(y) - 1, 3, 3);
  sc.tweens.add({ targets: g, alpha: 0, scale: { from: 1, to: 1 }, duration: 110, onComplete: () => g.destroy() });
  VFX.puff(sc, "spark", "none", x, y, 3);
}

// ── 사슬낫 ──
const STL = [0x9e998e, 0x56545a];
const linkCol = (s, i) => STL[(i >> 1) & 1];
function weight(g, x, y) { blob(g, x, y, 1, 0x3a383e, 0x9e998e); }
// 사슬낫: 손은 사슬을 쥐고, 사슬 끝에 낫이 달렸다 (낫 = 무기 그림, 자루 끝 고리가 사슬 끝에 물림)
//   1·2타 = 손목으로 사슬을 휘둘러 낫이 원을 그리며 벰 · 3타 = 머리 위로 돌림 · 4타 = 앞으로 던졌다 감아 들임 · 쉴 때 = 손 아래로 짧게 늘어짐
function kusari(W, p, g, S, now, dt) {
  const ws = W.ws, T = p.facing, sc = ws.scene, vis = ws.visible;
  ws.setVisible(false);
  const img = (S.img ??= sc.add.image(0, 0, ws.texture.key).setDepth(20.5));
  img.texture.key !== ws.texture.key && img.setTexture(ws.texture.key);
  img.setVisible(false);
  if (!vis || W.sp?.thrown || W.sp?.chain) return; // 특수(사슬 던지기)가 낫 · 사슬을 그린다
  const C = W.cur, k = C && !C.step.projectile ? hitIndex(W, C) : -1, gy = p.body.onGround ? p.body.y - 1 : null;
  const hx = ws.x, hy = ws.y, charging = !C && !W.sp && (p.host?.fr?.chg?.t ?? 0) >= 0.2;
  let a = ws.rotation, len = 12, slack = 1, lag = 0.009, far = false, flat = 0, tip = null;
  if (k >= 0) {
    const E = C.step, h = E.windup, m = E.active, t = C.t, end = Math.max(h + m + 0.08, C.total * 0.92);
    if (k === 4) {
      // 허리 둘레: 낫이 몸 둘레를 납작한 원으로 돈다 — 등 뒤에서 출발해 앞을 휩쓸고(판정) 다시 등 뒤를 돌아 앞으로. 먼 쪽은 몸 뒤에 그린다
      const th = t < h ? Math.PI + Math.PI * (t / Math.max(0.01, h)) : TAU + TAU * clamp01((t - h) / Math.max(0.05, end - h)) ** 0.85;
      const Rr = 40, px = Math.cos(th) * Rr * T, py = Math.sin(th) * Rr * 0.26 + 5;
      (a = Math.atan2(py, px)), (len = Math.hypot(px, py)), (slack = 0), (lag = 0.004), (flat = 1), (far = Math.sin(th) < -0.15);
      tip = [hx + px, hy + py, Math.cos(th) * T]; // 원 위의 낫 자리 — 사슬은 손에서 곧게 (기록 각도로 꺾으면 세로 원처럼 말린다)
      t >= h && S.hit !== C && ((S.hit = C), play("swing_quick", 1.1));
    } else if (k === 5) {
      // 낮게 던져 걸기: 앞 땅을 스치며 날아가 물고(판정 — 적이 끌려온다), 사슬을 당기면 낫이 땅을 긁으며 돌아온다
      const Lt = (E.range ?? 96) * 0.9, u = clamp01(t / Math.max(0.03, h)), back = clamp01((t - h - m) / Math.max(0.08, end - h - m));
      (a = T > 0 ? 0.32 : Math.PI - 0.32), (lag = 0.003), (slack = 0), (flat = 1);
      len = t < h ? 16 + (Lt - 16) * Math.pow(u, 0.6) : back > 0 ? Lt - (Lt - 12) * Math.pow(back, 0.8) : Lt;
      if (t >= h && S.hit !== C) (S.hit = C), play("thud", 1.6), VFX.puff(sc, "spark", "none", hx + T * Lt * 0.94, (gy ?? hy + 12) - 2, 4);
      if (back > 0 && back < 0.95 && gy != null && now - (S.dragT ?? 0) > 0.045) (S.dragT = now), VFX.puff(sc, "smoke", "earth", hx + T * len * 0.94, gy, 2), VFX.puff(sc, "spark", "none", hx + T * len * 0.94, gy - 1, 1);
    } else if (k === 6) {
      // 넘겨 내리찍기: 머리 위로 한 바퀴 → 앞으로 넘겨 땅에 꽂음(판정 · 갈라짐) → 박힌 채 잠깐 → 뽑아 감아 들임
      const Lt = (E.range ?? 90) * 0.86;
      if (t < h) {
        const q = -Math.PI / 2 + TAU * Math.pow(t / Math.max(0.05, h), 0.9);
        (a = T > 0 ? q : Math.PI - q), (len = 30), (slack = 0), (flat = 1), (tip = [hx + Math.cos(a) * 30, hy + Math.sin(a) * 30, -Math.sign(Math.sin(q) || 1)]);
      } else {
        const u = clamp01((t - h) / Math.max(0.03, m)), stay = h + m + 0.1, back = clamp01((t - stay) / Math.max(0.08, end - stay));
        const q = -Math.PI / 2 + (Math.PI / 2 + 0.62) * Math.pow(u, 0.8);
        (a = T > 0 ? q : Math.PI - q), (len = back > 0 ? Lt - (Lt - 14) * back : 30 + (Lt - 30) * u), (slack = back * 0.5), (lag = 0.004), (flat = back > 0 ? 0 : 1);
        if (u >= 1 && S.hit !== C) {
          S.hit = C;
          const gx = hx + Math.cos(a) * Lt, gyy = gy ?? hy + Math.sin(a) * Lt;
          VFX.puff(sc, "rock", "earth", gx, gyy, 5), VFX.puff(sc, "smoke", "earth", gx, gyy, 6), VFX.puff(sc, "spark", "none", gx, gyy - 2, 4);
          crackLine(sc, gx, gyy, T, 4), p.host?.fx?.shake(3), p.host?.fx?.stop?.(0.05), play("thud", 1.0);
        }
        back > 0 && S.pulled !== C && ((S.pulled = C), VFX.puff(sc, "rock", "earth", hx + Math.cos(a) * Lt, gy ?? hy, 3));
      }
    } else if (k === 2) {
      // 머리 위 헬리콥터 돌림: 손을 머리 위로 올려 낫이 수평 원을 두 바퀴 — 앞을 지날 때 둘레를 친다 (먼 쪽은 몸 뒤)
      const th = (2 * TAU * t) / Math.max(0.2, end), Rr = 34, px = Math.cos(th) * Rr * T, py = Math.sin(th) * 7 - 3;
      (a = Math.atan2(py, px)), (len = Math.hypot(px, py)), (slack = 0), (flat = 1), (far = Math.sin(th) < -0.2);
      tip = [hx + px, hy + py, 0];
      const lap = Math.floor((th + Math.PI / 2) / TAU);
      (S.lapC !== C || S.lap !== lap) && ((S.lapC = C), (S.lap = lap), play("swing_quick", 1.25));
    } else if (k === 2 || (k === 3 && t < h)) {
      // 돌리기: 위에서 앞으로 넘어가는 원 (3타 2바퀴 · 4타 던지기 전 1바퀴)
      const w = k === 2 ? (2 * TAU) / Math.max(0.2, end) : TAU / Math.max(0.1, h), q = -Math.PI / 2 + w * t;
      (a = T > 0 ? q : Math.PI - q), (len = 28), (slack = 0), (lag = 0.012);
    } else if (k === 3) {
      const Lt = (E.range ?? 90) * 0.92, u = clamp01((t - h) / Math.max(0.03, m)), back = clamp01((t - h - m) / Math.max(0.08, end - h - m));
      a = T > 0 ? -0.04 : Math.PI + 0.04;
      len = back > 0 ? Lt - (Lt - 14) * back : 28 + (Lt - 28) * Math.pow(u, 0.7);
      (slack = back * 0.4), (lag = 0.005);
      if (t >= h + m * 0.8 && S.hit !== C) (S.hit = C), VFX.puff(sc, "spark", "none", hx + Math.cos(a) * Lt, hy + Math.sin(a) * Lt, 4), play("thud", 1.8);
    } else {
      // 낫질: 손목 각도가 사슬을 끈다 — 낫이 한 박자 늦게 크게 돈다
      (len = (E.range ?? 50) * 0.72), (slack = t < h ? 0.25 : t < h + m ? 0 : clamp01((t - h - m) / 0.3));
    }
  } else if (charging) (S.spin = (S.spin ?? 0) + dt * 14), (a = -Math.PI / 2 + T * S.spin), (len = 28), (slack = 0), (lag = 0.012);
  flat ? (S.len = len) : (S.len += Math.max(-500 * dt, Math.min(700 * dt, len - S.len)));
  rec(S, now, a);
  const pts = tip ? tautPts(hx, hy, tip[0], tip[1], 3, -tip[2] * 2) : chainPts(S, now, hx, hy, Math.max(6, S.len), 3, lag, slack, gy);
  g.setDepth(far ? 19.4 : 20.45), img.setDepth(far ? 19.45 : 20.5);
  stroke(g, pts, () => 1, linkCol);
  // 사슬 끝의 낫: 자루가 사슬을 이어 뻗고, 날은 움직이는 쪽(빠를 때) · 바깥쪽(느릴 때)을 향한다
  const [ex, ey] = pts[pts.length - 1], [qx, qy] = pts[pts.length - 2] ?? [hx, hy], ang = Math.atan2(ey - qy, ex - qx);
  const vx = ex - (S.ex ?? ex), vy = ey - (S.ey ?? ey), side = -Math.sin(ang) * vx + Math.cos(ang) * vy;
  (S.ex = ex), (S.ey = ey);
  Math.abs(side) > 0.6 && (S.fl = side > 0);
  const oy = 10.5 / ws.height, fl = !!S.fl;
  S.tipPt = [ex + Math.cos(ang) * ws.width * 0.7, ey + Math.sin(ang) * ws.width * 0.7];
  img.setVisible(true).setPosition(R(ex), R(ey)).setRotation(ang).setFlipY(fl).setOrigin(1.5 / ws.width, fl ? 1 - oy : oy);
}

// ── 사복검 (융합 형태 W01+W09): 쉴 때 · 1·2타는 곧은 검(손에 든 그림), 3타 · 모으기 · 특수에서 마디 날이 속 사슬로 풀린다 ──
//   마디 = 5칸마다 4칸 날(등 밝은 줄 · 가운데 홈 · 배 그늘) + 등에 뒤로 굽은 톱니, 틈으로 속 사슬이 보인다
const SN_REST = 27, SN_SEG = 5;
const SNC = { edge: 0xece4d4, hi: 0xc4beb2, mid: 0x9e998e, dk: 0x787470, fl: 0x56545a, cab: 0x3a383e };
function plates(g, pts, T, core, SNC) {
  const cells = [], n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, tx = T * uy, ty = -T * ux; // t = 등 쪽
    const at = (s, w, c) => cells.push([R(x0 + ux * s + tx * w), R(y0 + uy * s + ty * w), c]);
    for (let s = 0; s <= 3.5; s += 0.5) { at(s, 1, SNC.edge); at(s, 0.5, SNC.hi); at(s, 0, SNC.fl); at(s, -0.5, SNC.dk); at(s, -1, SNC.mid); }
    at(0, 2, SNC.mid), at(0, 3, SNC.hi), at(1, 2, SNC.hi);
    if (i === n - 1) for (const [s, w, c] of [[4, 0.5, SNC.hi], [4, 0, SNC.mid], [4.5, 0, core], [5, 0, SNC.edge], [5.5, 0, core]]) at(s, w, c);
  }
  g.fillStyle(OUT, 1);
  for (const [x, y] of cells) g.fillRect(x - 1, y - 1, 3, 3);
  for (const [x, y, c] of cells) g.fillStyle(c, 1).fillRect(x, y, 1, 1);
}
// 형태마다 마디 재질 (쇳물 날 = 달군 마디) · 속 줄 (채찍 쪽 = 가죽끈 · 사슬낫 쪽 = 쇠사슬)
const SNC_MOLTEN = { edge: 0xffe0a0, hi: 0xffb860, mid: 0xff9a40, dk: 0xb84a1c, fl: 0x7a2c10, cab: 0x3a383e };
function snake(W, p, g, S, now, dt) {
  const ws = W.ws, T = p.facing, vis = ws.visible, sc = ws.scene, F = formOfFam(famOf(W));
  const C = W.cur, k = C && !C.step.projectile ? hitIndex(W, C) : -1, K = W.sp?.snk;
  const lash = k >= 0 && (F ? primOf(W, C) === "snake.2" : k === 2);
  const charging = !C && !W.sp && (p.host?.fr?.chg?.t ?? 0) >= 0.2;
  const REST = F ? Math.max(14, Math.round(ws.width * (1 - ws.originX)) - 6) : SN_REST;
  const PC = F?.mat === "molten" ? SNC_MOLTEN : SNC, cab = F?.rope === "cord" ? 0x6e4a2c : PC.cab;
  let a = ws.rotation, want = REST, slack = 0, lag = 0.003;
  if (K) (a = K.a), (want = K.len), (lag = K.lag ?? 0.004), (slack = K.slack ?? 0);
  else if (lash) {
    const E = C.step, h = E.windup, m = E.active, t = C.t, Lm = (E.range ?? 100) * 0.92;
    want = t < h * 0.35 ? REST + 6 : t < h + m ? REST + (Lm - REST) * clamp01((t - h * 0.35) / (h * 0.65)) : Lm - (Lm - REST) * clamp01((t - h - m) / 0.24);
    (slack = t < h ? 0.12 : t < h + m ? 0 : 0.25), (lag = 0.0032);
  } else if (charging) (S.spin = (S.spin ?? 0) + dt * 15), (a = -Math.PI / 2 + T * S.spin), (want = 46), (lag = 0.004);
  S.len = S.len || REST;
  S.len += Math.max(-420 * dt, Math.min(1100 * dt, want - S.len));
  rec(S, now, a);
  if (S.len <= REST + 0.6 && !K && !lash && !charging) return; // 곧은 검: 손에 든 그림 그대로
  ws.setVisible(false);
  if (!vis) return;
  const ca = Math.cos(a), sa = Math.sin(a), hx = ws.x, hy = ws.y, [, core] = bladeColors(W.def);
  // 자루: 가죽 손잡이 · 청동 코등이(가로) · 끝 장식
  stroke(g, [[hx - ca * 4, hy - sa * 4], [hx + ca * 3, hy + sa * 3]], () => 2, (s, i) => (i % 2 ? 0x523820 : 0x74502e));
  stroke(g, [[hx + ca * 4 - sa * 4, hy + sa * 4 + ca * 4], [hx + ca * 4 + sa * 4, hy + sa * 4 - ca * 4]], () => 1, (s) => (s < 0.5 ? 0xdcb46e : 0xa8803e));
  blob(g, hx - ca * 6, hy - sa * 6, 1, 0xa8803e, 0xdcb46e);
  const rx = hx + ca * 5, ry = hy + sa * 5, gy = p.body.onGround ? p.body.y - 1 : null;
  const pts = chainPts(S, now, rx, ry, S.len, SN_SEG, lag, slack, gy);
  stroke(g, pts, () => 1, () => cab, 0.8);
  plates(g, pts, T, core, PC);
  S.tip = pts[pts.length - 1];
  if (C && lash && C.t >= C.step.windup + C.step.active * 0.4 && S.crack !== C) ((S.crack = C), crackFx(sc, S.tip[0], S.tip[1], core, W), play("swing", 1.2), play("crit", 0.45));
}

// ── 유성추 (융합 형태 W07+W16): 손은 사슬, 끝에 가시 쇠공. 공의 길은 타마다 시간으로 정한다 (판정 구간에 공이 닿게) ──
//   1타 = 뒤 아래 → 뒤 위 → 머리 위 → 앞으로 한 바퀴 돌려 침 · 2타 = 머리 위로 넘겨 앞 땅을 찍음 · 3타 = 머리 위 두 바퀴 → 곧게 던졌다 감아 들임
function ironBall(g, x, y, rot, hot) {
  x = R(x), y = R(y);
  const C = [];
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (Math.hypot(dx, dy) <= 4.3) { const l = -dx - dy; C.push([dx, dy, l > 4 ? 0xc4beb2 : l > 1 ? 0x9e998e : l > -3 ? 0x787470 : 0x56545a]); }
  for (let k = 0; k < 6; k++) { const q = rot + (k * TAU) / 6; C.push([R(Math.cos(q) * 5.2), R(Math.sin(q) * 5.2), 0x9e998e], [R(Math.cos(q) * 6.4), R(Math.sin(q) * 6.4), 0xc4beb2]); }
  C.push([-2, -2, 0xece4d4]);
  g.fillStyle(OUT, 1);
  for (const [dx, dy] of C) g.fillRect(x + dx - 1, y + dy - 1, 3, 3);
  for (const [dx, dy, c] of C) g.fillStyle(hot ? (c > 0x9e0000 ? 0xffe0a0 : c > 0x780000 ? 0xff9a40 : 0xb84a1c) : c, 1).fillRect(x + dx, y + dy, 1, 1);
}
const MCH = [0x787470, 0x4a4648];
function meteor(W, p, g, S, now, dt) {
  const ws = W.ws, T = p.facing, sc = ws.scene, vis = ws.visible;
  ws.setVisible(false);
  if (!vis) return;
  const hx = ws.x, hy = ws.y, C = W.cur, k = C && !C.step.projectile ? hitIndex(W, C) : -1, M = W.sp?.mt, gy = p.body.onGround ? p.body.y - 4 : null;
  const charging = !C && !W.sp && (p.host?.fr?.chg?.t ?? 0) >= 0.2;
  S.rot = (S.rot ?? 0) + dt * 3;
  if (M?.free) {
    // 특수: 공이 손을 떠나 날아다님 — 사슬은 손에서 공까지
    const L = Math.hypot(M.x - hx, M.y - hy), sag = Math.min(14, L * 0.06);
    stroke(g, [[hx, hy], [(hx + M.x) / 2, (hy + M.y) / 2 + sag], [M.x, M.y]], () => 1, (s, i) => MCH[(i >> 1) & 1]);
    S.rot += dt * 14, ironBall(g, M.x, M.y, S.rot, M.hot), (S.len = 28);
    return;
  }
  let q = null, len = 12, slack = 1, lag = 0.011, a = ws.rotation;
  if (M) (a = M.a), (len = M.len), (lag = M.lag), (slack = M.slack), (S.rot += dt * 12);
  else if (k >= 0) {
    const E = C.step, h = E.windup, m = E.active, t0 = C.t;
    if (k === 0) {
      (len = 46), (lag = 0.006), (slack = 0);
      const t = t0 + (len / 3) * lag, u = clamp01(t / h);
      q = t < h ? 2.3 + (TAU + 0.15 - 2.3) * Math.pow(u, 1.4) : t < h + m + 0.1 ? TAU + 0.15 + 0.5 * clamp01((t - h) / (m + 0.1)) : TAU + 0.65 + 0.6 * clamp01((t - h - m - 0.1) / 0.2);
      t > h + m + 0.1 && (slack = 0.5);
      S.rot += dt * 18;
    } else if (k === 1) {
      (len = 56), (lag = 0.006), (slack = 0);
      const t = t0 + (len / 3) * lag, u = clamp01(t / h);
      q = 1.9 + (TAU + 0.32 - 1.9) * Math.pow(u, 1.6);
      t > h + m + 0.1 && (slack = clamp01((t - h - m - 0.1) / 0.25));
      S.rot += dt * (t < h ? 16 : 0);
    } else {
      const end = Math.max(h + m + 0.08, C.total * 0.92);
      if (t0 < h) (q = -Math.PI / 2 + ((2 * TAU) / Math.max(0.1, h)) * t0), (len = 30), (slack = 0), (lag = 0.012), (S.rot += dt * 20);
      else {
        const Lt = (E.range ?? 100) * 0.92, u = clamp01((t0 - h) / Math.max(0.03, m)), back = clamp01((t0 - h - m) / Math.max(0.08, end - h - m));
        (q = -0.04), (len = back > 0 ? Lt - (Lt - 14) * back : 30 + (Lt - 30) * Math.pow(u, 0.7)), (slack = back * 0.4), (lag = 0.005);
        if (t0 >= h + m * 0.8 && S.hit !== C) (S.hit = C), VFX.puff(sc, "rock", "earth", hx + T * Lt, hy, 3), play("thud", 1.4), p.host?.fx?.shake(2);
      }
    }
    q != null && (a = T > 0 ? q : Math.PI - q);
  } else if (charging) (S.spin = (S.spin ?? 0) + dt * 13), (a = -Math.PI / 2 + T * S.spin), (len = 30), (slack = 0), (lag = 0.012), (S.rot += dt * 16);
  if (k >= 0 && !M) S.len = len; // 타마다 길이를 바로 (공의 길이 판정과 맞게)
  else S.len += Math.max(-400 * dt, Math.min(700 * dt, len - S.len));
  rec(S, now, a);
  const pts = chainPts(S, now, hx, hy, Math.max(6, S.len), 3, lag, slack, gy);
  stroke(g, pts, () => 1, (s, i) => MCH[(i >> 1) & 1]);
  const [ex, ey] = pts[pts.length - 1];
  ironBall(g, ex, ey, S.rot, 0), (S.tipPt = [ex, ey]);
}

// ── 융합 형태 (heroatk4.js · fusion/wwform.js): 칸 그림을 돌려 찍기 ──
//   Q = { rows, ax, ay } · 붙는 점을 (x, y)에 · ang = 그림 오른쪽이 향할 각도 · fy = 위아래 뒤집기 (왼쪽을 볼 때)
//   목적 칸마다 거꾸로 돌려 원래 칸을 고른다 → 구멍 없는 도트
function blit(g, Q, x, y, ang, fy) {
  const H = Q.rows.length, Wd = Q.rows[0].length, r = Math.ceil(Math.hypot(Math.max(Q.ax, Wd - Q.ax), Math.max(Q.ay, H - Q.ay))) + 1;
  const c = Math.cos(ang), s = Math.sin(ang), cells = [];
  (x = R(x)), (y = R(y));
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const u = c * dx + s * dy, v = (fy ? -1 : 1) * (-s * dx + c * dy), cx = R(Q.ax + u), cy = R(Q.ay + v);
      if (cy < 0 || cy >= H || cx < 0 || cx >= Wd) continue;
      const col = GRID_PAL[Q.rows[cy][cx]];
      col != null && cells.push([x + dx, y + dy, col]);
    }
  g.fillStyle(OUT, 1);
  for (const [px, py] of cells) g.fillRect(px - 1, py - 1, 3, 3);
  for (const [px, py, col] of cells) g.fillStyle(col, 1).fillRect(px, py, 1, 1);
}
// ── 사슬 형태: 손에 손잡이(채찍 쪽 = 가죽 손잡이 · 사슬낫 쪽 = 낫), 줄(꼰 가죽줄 · 쇠사슬) 끝에 머리 ──
//   타 부품마다 줄 길: kusari.0·1 = 손목으로 휘둘러 머리가 늦게 큰 원 · kusari.2 = 머리 위 두 바퀴 · kusari.3 = 곧게 던졌다 감아 들임
//                   meteor.0 = 옆으로 크게 한 바퀴 · meteor.1 = 머리 위로 넘겨 앞 땅 · meteor.2 = 두 바퀴 돌려 곧게 던짐
const CORD = [0x9a6c44, 0x74502e];
function chainForm(W, p, g, S, now, dt) {
  const ws = W.ws, T = p.facing, sc = ws.scene, vis = ws.visible, X = flexOf(formOfFam(famOf(W))?.flex, W);
  ws.setVisible(false);
  if (!vis || !X) return;
  const C = W.cur, pr = C && !C.step.projectile ? primOf(W, C) : null, gy = p.body.onGround ? p.body.y - 1 : null;
  const charging = !C && !W.sp && (p.host?.fr?.chg?.t ?? 0) >= 0.2, cf = W.sp?.cf;
  const hx = ws.x, hy = ws.y, wa = ws.rotation, rx = hx + Math.cos(wa) * X.hoff, ry = hy + Math.sin(wa) * X.hoff;
  let a = wa, len = 14, slack = 1, lag = 0.01, snap = false;
  if (cf?.hide) return void blit(g, X.grip, rx, ry, wa, T < 0); // 특수가 머리를 따로 그림 (볼라 던짐)
  if (cf?.free) {
    // 특수: 머리가 손을 떠나 날아다님 — 줄은 손에서 머리까지 처져 이어짐
    const L = Math.hypot(cf.x - rx, cf.y - ry), sag = Math.min(14, L * 0.06), pts = [[rx, ry], [(rx + cf.x) / 2, (ry + cf.y) / 2 + sag], [cf.x, cf.y]];
    ropeStroke(g, X, pts);
    blit(g, X.grip, rx, ry, wa, T < 0);
    const ang = cf.ang ?? Math.atan2(cf.y - ry, cf.x - rx);
    X.tip && blit(g, X.tip, cf.x, cf.y, ang, false);
    X.head && blit(g, X.head, cf.x, cf.y, ang, !!S.fl);
    S.len = 20;
    return;
  }
  if (cf) (a = cf.a), (len = cf.len), (lag = cf.lag ?? 0.008), (slack = cf.slack ?? 0);
  else if (pr) {
    const E = C.step, h = E.windup, m = E.active, t0 = C.t, end = Math.max(h + m + 0.08, C.total * 0.92), [pf, pk] = pr.split("."), k = +pk;
    let q = null;
    if (pf === "kusari") {
      if (k === 2 || (k === 3 && t0 < h)) (q = -Math.PI / 2 + ((k === 2 ? 2 * TAU : TAU) / Math.max(0.1, k === 2 ? end : h)) * t0), (len = 30), (slack = 0), (lag = 0.012);
      else if (k === 3) {
        const Lt = (E.range ?? 90) * 0.92, u = clamp01((t0 - h) / Math.max(0.03, m)), back = clamp01((t0 - h - m) / Math.max(0.08, end - h - m));
        (q = -0.04), (len = back > 0 ? Lt - (Lt - 14) * back : 30 + (Lt - 30) * Math.pow(u, 0.7)), (slack = back * 0.4), (lag = 0.005);
        t0 >= h + m * 0.8 && S.hit !== C && ((S.hit = C), VFX.puff(sc, "spark", "none", hx + T * Lt, hy, 4), play("thud", 1.8));
      } else (len = (E.range ?? 50) * 0.72), (slack = t0 < h ? 0.25 : t0 < h + m ? 0 : clamp01((t0 - h - m) / 0.3));
    } else if (k === 0) {
      (len = 46), (lag = 0.006), (slack = 0), (snap = true);
      const t = t0 + (len / 3) * lag, u = clamp01(t / h);
      q = t < h ? 2.3 + (TAU + 0.15 - 2.3) * Math.pow(u, 1.4) : t < h + m + 0.1 ? TAU + 0.15 + 0.5 * clamp01((t - h) / (m + 0.1)) : TAU + 0.65 + 0.6 * clamp01((t - h - m - 0.1) / 0.2);
      t > h + m + 0.1 && (slack = 0.5);
    } else if (k === 1) {
      (len = 56), (lag = 0.006), (slack = 0), (snap = true);
      const t = t0 + (len / 3) * lag;
      q = 1.9 + (TAU + 0.32 - 1.9) * Math.pow(clamp01(t / h), 1.6);
      t > h + m + 0.1 && (slack = clamp01((t - h - m - 0.1) / 0.25));
    } else if (t0 < h) (q = -Math.PI / 2 + ((2 * TAU) / Math.max(0.1, h)) * t0), (len = 30), (slack = 0), (lag = 0.012);
    else {
      const Lt = (E.range ?? 100) * 0.92, u = clamp01((t0 - h) / Math.max(0.03, m)), back = clamp01((t0 - h - m) / Math.max(0.08, end - h - m));
      (q = -0.04), (len = back > 0 ? Lt - (Lt - 14) * back : 30 + (Lt - 30) * Math.pow(u, 0.7)), (slack = back * 0.4), (lag = 0.005);
    }
    q != null && (a = T > 0 ? q : Math.PI - q);
  } else if (charging) (S.spin = (S.spin ?? 0) + dt * 14), (a = -Math.PI / 2 + T * S.spin), (len = 30), (slack = 0), (lag = 0.012);
  if (snap) S.len = len;
  else S.len += Math.max(-500 * dt, Math.min(700 * dt, len - S.len));
  rec(S, now, a);
  const L0 = Math.max(6, S.len * (X.lenK ?? 1)), pts = chainPts(S, now, rx, ry, L0, 3, lag, slack, gy);
  const ends = [];
  // 여러 가닥 (우르미 강철 띠 · 볼라 끈): 가닥마다 늦음 · 길이 · 처짐이 조금씩 달라 부채처럼 벌어진다
  for (let k = 1; k < (X.strands ?? 1); k++) {
    const q = chainPts(S, now, rx, ry, L0 * (1 - k * 0.07), 3, lag * (1 + k * 0.55), Math.min(1, slack + k * 0.12), gy);
    ropeStroke(g, X, q), ends.push(q);
  }
  ropeStroke(g, X, pts);
  blit(g, X.grip, rx, ry, wa, T < 0);
  for (const q of ends) X.head && blitEnd(g, X, q, false);
  // 머리: 줄을 이어 뻗고, 날은 움직이는 쪽(빠를 때) · 바깥쪽(느릴 때)
  const [ex, ey] = pts[pts.length - 1], [qx, qy] = pts[pts.length - 2] ?? [rx, ry], ang = Math.atan2(ey - qy, ex - qx);
  const vx = ex - (S.ex ?? ex), vy = ey - (S.ey ?? ey), side = -Math.sin(ang) * vx + Math.cos(ang) * vy;
  (S.ex = ex), (S.ey = ey);
  Math.abs(side) > 0.6 && (S.fl = side > 0);
  X.tip && blit(g, X.tip, ex, ey, ang, false);
  X.head && blit(g, X.head, ex, ey, ang, !!S.fl);
  S.tipPt = [ex, ey];
}
// 줄 그리기 (형태 rope 값): cord 꼰 가죽 · chain 쇠사슬 · steel 휘는 강철 띠(밝은 등 · 어두운 배) · rods 쇠막대 마디(굵게 · 마디 고리) · link 짧은 쇠고리
const STEEL_RIB = [0xece4d4, 0xc4beb2, 0x9e998e];
function ropeStroke(g, X, pts) {
  if (X.rope === "cord") return stroke(g, pts, (s) => (s < 0.25 ? 2 : 1), (s, i) => CORD[(i >> 1) & 1]);
  if (X.rope === "steel") return stroke(g, pts, (s) => (X.wide && s < 0.7 ? 2 : 1), (s, i) => (s > 0.9 ? STEEL_RIB[0] : STEEL_RIB[1 + ((i >> 2) & 1)]));
  if (X.rope === "rods") return stroke(g, pts, () => 2, (s, i) => (i % 6 === 0 ? 0x56545a : i % 6 < 3 ? 0xc4beb2 : 0x9e998e));
  return stroke(g, pts, () => 1, linkCol);
}
// 가닥 끝 머리 (볼라 쇠공 · 띠 끝)
function blitEnd(g, X, q, fl) {
  const [ex, ey] = q[q.length - 1], [qx, qy] = q[q.length - 2] ?? q[0];
  blit(g, X.head, ex, ey, Math.atan2(ey - qy, ex - qx), fl);
}
// ── 단단한 형태: fin.throw 타에서만 — 무기가 손을 떠나 돌며 날아갔다가 돌아온다 (그 밖엔 손에 든 그림 그대로) ──
function rigidForm(W, p, g, S, now, dt) {
  const ws = W.ws, C = W.cur, pr = C && !C.step.projectile ? primOf(W, C) : null;
  if (pr !== "fin.throw" || !ws.visible) return;
  const E = C.step, h = E.windup, m = E.active, t = C.t, end = Math.max(h + m + 0.08, C.total * 0.92);
  if (t < h) return;
  ws.setVisible(false);
  const sc = ws.scene, im = (S.img ??= sc.add.image(0, 0, ws.texture.key).setDepth(20.5)), T = p.facing;
  im.texture.key !== ws.texture.key && im.setTexture(ws.texture.key);
  const Lt = (E.range ?? 120) * 0.82, mo = h + m * 0.55;
  const out = clamp01((t - h) / Math.max(0.05, mo - h)), back = clamp01((t - mo) / Math.max(0.08, end - mo));
  const d = back > 0 ? Lt * (1 - back * back) : Lt * Math.sin((out * Math.PI) / 2), arc = Math.sin((back > 0 ? 1 - back * 0.5 : out * 0.5) * Math.PI) * 7;
  const x = p.cx + T * (10 + d), y = p.body.y - 20 - arc;
  S.spinA = (S.spinA ?? 0) + dt * 24 * T;
  im.setVisible(true).setPosition(R(x), R(y)).setOrigin(0.5, 0.5).setRotation(S.spinA).setFlipY(T < 0);
  // 도는 궤적: 바깥 고리 두 칸
  const r = Math.max(ws.width, ws.height) * 0.5;
  g.lineStyle(1, 0xece4d4, 0.35).strokeCircle(R(x), R(y), r).lineStyle(1, 0xffffff, 0.15).strokeCircle(R(x), R(y), r - 2);
  back > 0 && back < 1 && S.ret !== C && back > 0.9 && ((S.ret = C), play("punch", 1.4));
}
// 형태 계열 → 그리기
// 형태 채찍 (kind whip): 바탕 채찍 그림을 형태 색 · 길이 · 가시 · 불티로 (fusion/ww09.js의 whip 옵션)
function whipForm(W, p, g, S, now, dt) {
  const F = formOfFam(famOf(W));
  S.o ??= F?.whip ?? {};
  whip(W, p, g, S, now, dt);
}
const formFlex = (F) => (F.kind === "snake" ? snake : F.kind === "chain" ? chainForm : F.kind === "whip" ? whipForm : rigidForm);

// ── 덧붙여 쏘기: 형태의 쏘는 타(fin.shot · fin.cast · fin.pages)와 쏘는 형태의 매 발 ──
//   shot = 갈래(wwform.js SHOTWORD) · 위력 = 그 타 위력 × FORM_SHOT 배수 · 융합 고리(fzProjHit)는 다시 부르지 않는다(fzNo)
export function formShots(W, C, shot, from) {
  const p = W.p, PJ = p.host?.projectiles, sc = p.host, S = FORM_SHOT[shot];
  if (!PJ || !S) return;
  const E = C.step ?? W.def.combo[0], d = C.dir ?? p.facing, x = from?.[0] ?? p.cx + d * 12, y = from?.[1] ?? p.body.y - 16, A = C.angle ?? (d > 0 ? 0 : Math.PI);
  const hit = (k = 1, o = {}) => ({ hit: { ...W.hitParams((E.power ?? 1) * S.pow * k, { ...E, ...o }, d), fzNo: 1 } });
  const shots = [], go = (cfg, ang, opt, k, o) => { const q = PJ.spawn(cfg, x, y, ang, "player", hit(k, o), opt); q && shots.push(q); return q; };
  C && (C._wwm = 1);
  const pk = shot === "pages" || shot === "fan3" ? 160 : 0; // 늦게 나가는 발까지 모은 뒤
  sc?.time?.delayedCall ? sc.time.delayedCall(pk, () => wwmShots(W, C, shots)) : wwmShots(W, C, shots);
  const later = (ms, f) => sc?.time?.delayedCall ? sc.time.delayedCall(ms, f) : f();
  switch (shot) {
    case "arrow3": for (const o of [-0.14, 0, 0.14]) go({ sprite: "p_arrow", speed: 520, life: 0.7, radius: 5, gravity: 120 }, A + o, {}); play("bow", 1.1); break;
    case "bolt": go({ sprite: "p_bigbolt", speed: 620, life: 0.6, radius: 6, pierce: 3 }, A, {}); play("shoot", 0.8); break;
    case "storm": for (const o of [-0.06, 0.06]) go({ sprite: "p_arrow", speed: 660, life: 0.55, radius: 8, pierce: 2, trail: 1 }, A + o, { tint: 0x8ff0d0 }, 1, { knockback: 240 }); VFX.puff(sc, "leaf", "wind", x, y, 4); play("bow", 1.4); break;
    case "arcane": go({ sprite: "p_arcane", speed: 300, life: 1.1, radius: 7, homing: 3 }, A, { tint: 0xc8a0ff }); play("magic", 1.1); break;
    case "pages": for (let i = 0; i < 4; i++) later(i * 40, () => go({ sprite: "p_orb", speed: 380, life: 0.55, radius: 5 }, A + (i - 1.5) * 0.18, { scale: 0.6, tint: 0xf0e6cc })); play("magic", 1.3); break;
    case "disc": {
      const cfg = { sprite: "p_orb", speed: 440, life: 0.45, radius: 7, pierce: 99 };
      go(cfg, A, { scale: 0.8, tint: 0xc4beb2, onDone: (n) => { const dx = p.cx - n.x, dy = p.cy - n.y, L = Math.hypot(dx, dy); L > 14 && PJ.spawn({ ...cfg, speed: 520, life: Math.min(1, L / 520), ignoreTerrain: !0 }, n.x, n.y, Math.atan2(dy, dx), "player", hit(), { pierce: 99, scale: 0.8, tint: 0xc4beb2 }); } });
      play("swing", 1.5);
      break;
    }
    case "fan3": for (let i = 0; i < 3; i++) later(i * 70, () => go({ sprite: "p_bolt", speed: 600, life: 0.55, radius: 5, pierce: 1 }, A + (i - 1) * 0.05, {})); play("shoot", 1.2); break;
    // 2판 채찍 줄 (fusion/ww09.js)
    // 올무 활: 끈 달린 화살 — 맞은 적은 끈에 걸려 멈칫한다 (끈이 날아가는 동안 손에서 이어짐)
    case "tether": {
      const g = FXL.g(sc).setDepth(20.5);
      const pj = go({ sprite: "p_arrow", speed: 560, life: 0.5, radius: 5 }, A + 0.04, {}, 1, { knockback: 0, stagger: 0.7 });
      let T = 0;
      const ev = sc.events, tick = (t, dt) => { T += dt / 1000; g.clear(); if (!pj?.active || T > 0.55) return ev.off("update", tick), g.destroy(); g.lineStyle(1, 0x9a6c44, 0.9).lineBetween(W.ws.x, W.ws.y, pj.x, pj.y); };
      ev.on("update", tick);
      play("bow", 0.95);
      break;
    }
    // 투석 지팡이: 높이 휘어 떨어지는 돌 — 떨어진 자리 둘레도 친다
    case "sling": go({ sprite: "p_orb", speed: 360, life: 1.0, radius: 6, gravity: 700, aoe: 26 }, A - 0.45 * d, { tint: 0x9e998e, scale: 0.9 }); play("swing", 0.9); break;
    // 주문끈 마도서: 룬 새긴 책갈피 끈이 채찍처럼 앞으로 뻗었다 돌아옴 (지나는 적을 모두 벰)
    case "ribbon": { const cfg = { sprite: "p_orb", speed: 520, life: 0.28, radius: 6, pierce: 99, trail: 1 }; go(cfg, A, { tint: 0xa878e0, scale: 0.5, onDone: (n) => PJ.spawn({ ...cfg, speed: 600, life: 0.22, ignoreTerrain: !0 }, n.x, n.y, Math.atan2(p.cy - n.y, p.cx - n.x), "player", hit(0.6), { pierce: 99, tint: 0xa8443a, scale: 0.5 }) }); play("magic", 1.5); break; }
  }
}
// 쏘는 형태(kind shot)의 매 발 (fusion/run.js fzShot): 한 번 쏠 때 한 번만 덧붙인다
export function formShotHook(W, C, pr) {
  const F = formOfFam(famOf(W));
  if (!F?.shot || F.kind !== "shot" || !C) return;
  if (F.shot === "harpoon") return harpoonize(W, pr);
  // 활 · 쇠뇌 형태: 기본 화살은 쏘지 않고 형태의 화살이 그 자리를 대신한다 (기본 화살이 같이 나가던 버그)
  if (BOW_BASE.has(F.base) && pr?.active) {
    const x = pr.x, y = pr.y, A = Math.atan2(pr.vy, pr.vx);
    pr.onDone = null, pr.aoe = 0, W.p.host.projectiles.kill(pr);
    return formShots(W, { ...C, angle: A, dir: Math.cos(A) >= 0 ? 1 : -1 }, F.shot, [x, y]);
  }
  if (C._fs) return;
  C._fs = 1;
  formShots(W, C, F.shot);
}
const BOW_BASE = new Set(["W11", "W12", "B10"]);
// 작살 쇠뇌: 덧붙여 쏘지 않고 쏜 볼트 자체가 작살 — 손에서 밧줄이 따라가고, 둘을 꿰뚫고 크게 밀어낸다
function harpoonize(W, pr) {
  if (!pr?.active) return;
  const sc = W.p.host, g = FXL.g(sc).setDepth(20.5);
  (pr.pierce += 1), (pr.hit = { ...pr.hit, knockback: Math.max(pr.hit?.knockback ?? 0, 280), stagger: Math.max(pr.hit?.stagger ?? 0, 0.6) });
  let T = 0;
  const ev = sc.events, tick = (t, dt) => {
    T += dt / 1000;
    g.clear();
    if (!pr.active || T > 0.6) return ev.off("update", tick), g.destroy();
    const ws = W.ws, mx = (ws.x + pr.x) / 2, my = (ws.y + pr.y) / 2 + 6 * (1 - Math.min(1, T * 3));
    g.lineStyle(1, 0x9a6c44, 0.95).beginPath().moveTo(ws.x, ws.y).lineTo(mx, my).lineTo(pr.x, pr.y).strokePath();
  };
  ev.on("update", tick);
  play("thud", 1.8);
}

// ── 매 장면: weaponset.updateVisual 끝에서 ──
export function flexDraw(W, p, AP) {
  const fam = famOf(W), ws = W.ws, sc = ws?.scene;
  if (fam !== "kusari") W._flex?.img?.setVisible(false);
  const FM = FLEX[fam] ? null : formOfFam(fam), fn = FLEX[fam] ?? (FM && formFlex(FM));
  if (!fn) return void W.flexG?.clear();
  if (!sc) return;
  const g = (W.flexG ??= sc.add.graphics());
  g.clear().setDepth(20.45);
  const S = (W._flex ??= { hist: [], len: 0, t0: 0 }), now = sc.time.now / 1000, dt = Math.min(0.05, Math.max(0, now - S.t0));
  S.t0 = now;
  if (p.dead || W.sheathed || p.stow) return void (ws.setVisible(false), S.img?.setVisible(false));
  fn(W, p, g, S, now, dt);
  // 줄 끝 궤적 (tiertrail.js): 치는 동안 줄 끝(날 · 공)이 지나간 길에 티어 칼빛
  const C = W.cur, [rim, core] = bladeColors(W.def), it = W.def?.frItem;
  TT.rope(W, sc, FXT.tierOf(it) || 1, String(W.def?.element ?? "phys").split(/[+_]/)[0] || "phys", [0xffffff, core, rim, rim, rim], S.tipPt ?? S.tip, !!C && !C.step?.projectile && C.t >= (C.step?.windup ?? 0) * 0.5);
  S.tipPt = null;
}

const FLEX = { whip, kusari, snake, meteor };

// ── 타격 순간 (weaponset.strikeFx): 계열 고유 효과 ──
// ── 융합 형태 마무리 타의 타격 순간 (fin.*): 땅 찍기 · 띄우기 · 회전 먼지 · 덧붙은 활 · 마력 · 책장 ──
const EL_PUFF = { fire: ["flame", "fire"], wind: ["leaf", "wind"], arcane: ["star", "none"] };
function crackLine(sc, x, y, d, n) {
  const g = FXL.g(sc).setDepth(9.5);
  g.lineStyle(2, 0x120c08, 0.9).beginPath().moveTo(x - d * 6, y);
  for (let q = 0; q < n; q++) g.lineTo(x + d * (q * 6), y + (q % 2 ? -1 : 1) * 0.8);
  g.strokePath();
  sc.tweens.add({ targets: g, alpha: 0, delay: 500, duration: 800, onComplete: () => g.destroy() });
}
function finStrike(W, C, pr, F) {
  const p = W.p, sc = W.ws.scene, fx = p.host?.fx, d = C.dir, b = p.body, E = C.step;
  const el = EL_PUFF[F.el];
  el && VFX.puff(sc, el[0], el[1], p.cx + d * (E.range ?? 40) * 0.6, p.cy + (E.offsetY ?? 0), 5);
  switch (pr) {
    case "fin.leap": {
      const x = p.cx + d * 44, y = b.y - 1;
      VFX.puff(sc, "rock", "earth", x, y, 6), VFX.puff(sc, "smoke", "earth", x, y, 8);
      fx?.shake(4), fx?.stop(0.07), play("thud", 0.95), crackLine(sc, x, y, d, 6);
      el && VFX.puff(sc, el[0], el[1], x, y - 4, 8);
      break;
    }
    case "fin.upper":
      // 앞의 가벼운 적을 하늘로 띄운다
      for (const t of p.host?.targets?.() ?? []) {
        if (t.dead || t.kind === "object" || t === p.host.boss || t.isElite || (t.heavy ?? 0) >= 0.5) continue;
        const dx = (t.body.x - p.cx) * d;
        dx > -6 && dx < (E.range ?? 46) + 6 && Math.abs(t.body.y - b.y) < 40 && ((t.body.vy = -300), (t.body.vx = d * 40));
      }
      VFX.puff(sc, "smoke", "earth", p.cx + d * 20, b.y - 1, 4), play("swingHeavy", 1.2);
      break;
    case "fin.spin":
      for (const s of [-1, 1]) VFX.puff(sc, "smoke", "earth", p.cx + s * 26, b.y - 1, 4);
      fx?.shake(1.5);
      break;
    case "fin.twirl":
      VFX.puff(sc, "smoke", "earth", p.cx + d * 50, b.y - 1, 6), fx?.shake(3), play("thud", 1.1), crackLine(sc, p.cx + d * 50, b.y - 1, d, 4);
      break;
    case "fin.lunge":
      VFX.puff(sc, "spark", "none", p.cx + d * (E.range ?? 80) * 0.9, p.cy - 4, 4), fx?.shake(1.5);
      break;
    case "fin.cross":
      VFX.puff(sc, "spark", "none", p.cx + d * 30, p.cy - 6, 5);
      break;
    case "fin.shot": F.shot && formShots(W, C, F.shot, [p.cx + d * 14, p.cy - 4]); break;
    case "fin.cast": formShots(W, C, "arcane", [p.cx + d * 20, p.cy - 6]), VFX.puff(sc, "star", "none", p.cx + d * 20, p.cy - 6, 6); break;
    case "fin.pages": formShots(W, C, "pages", [p.cx + d * 14, p.cy - 8]); break;
  }
}
export function famStrike(W, C) {
  const p = W.p, sc = W.ws?.scene, fx = p.host?.fx;
  if (!sc) return;
  let fam = famOf(W), k = hitIndex(W, C);
  const d = C.dir, b = p.body, F = formOfFam(fam), pr = F ? primOf(W, C) : null;
  // 융합 형태: 그 타 부품의 계열 효과를 그대로 (axe.2 = 도끼 박힘 · halb.1 = 미늘로 끌기 · meteor.1 = 땅 찍기 …) · 마무리 타는 finStrike
  pr && wwmStrike(W, C, pr); // 2차 융합 마법 (fusion/wwm.js)
  if (pr) {
    if (pr.startsWith("fin.")) return finStrike(W, C, pr, F);
    [fam, k] = [pr.split(".")[0], +pr.split(".")[1]];
    const el = EL_PUFF[F.el];
    el && VFX.puff(sc, el[0], el[1], p.cx + d * (C.step.range ?? 40) * 0.6, p.cy + (C.step.offsetY ?? 0), 3);
  }
  if (fam === "axe") {
    // 도끼머리가 땅을 문다: 돌 조각 · 먼지 · 짧은 갈라짐 (3타는 크게)
    const x = p.cx + d * (k === 2 ? 40 : 34), y = b.y - 1;
    if (k === 1) return;
    sc.time.delayedCall(k === 2 ? 50 : 35, () => {
      VFX.puff(sc, "rock", "earth", x, y, k === 2 ? 6 : 3), VFX.puff(sc, "smoke", "earth", x, y, k === 2 ? 8 : 4);
      fx?.shake(k === 2 ? 4 : 1.5), k === 2 && (fx?.stop(0.07), play("thud", 1.1));
      if (k === 2) {
        const g = FXL.g(sc).setDepth(9.5);
        g.lineStyle(2, 0x120c08, 0.9).beginPath().moveTo(x - d * 6, y);
        for (let q = 0; q < 5; q++) g.lineTo(x + d * (q * 6), y + (q % 2 ? -1 : 1) * 0.8);
        g.strokePath();
        sc.tweens.add({ targets: g, alpha: 0, delay: 500, duration: 800, onComplete: () => g.destroy() });
      }
    });
  } else if (fam === "reap" && k === 1) {
    // 풀베기: 발목 높이로 몸 앞(보는 쪽 아래 반)을 지나가는 납작한 낫 궤적 — 뒤에서 앞으로 갈수록 두껍고 밝게
    const g = FXL.g(sc).setDepth(21.4), cx = p.cx, cy = b.y - 7, [rim, core] = bladeColors(W.def), N = 22;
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
  else if (fam === "halb") {
    if (k === 0) VFX.puff(sc, "spark", "none", p.cx + d * 74, b.y - 20, 3);
    else if (k === 1) {
      // 미늘로 걸어 당김: 앞의 가벼운 적이 내 쪽으로 끌려온다
      for (const t of p.host?.targets?.() ?? []) {
        if (t.dead || t.kind === "object" || t === p.host.boss || t.isElite || (t.heavy ?? 0) >= 0.5) continue;
        const dx = (t.body.x - p.cx) * d;
        dx > 8 && dx < 80 && t.body.y > b.y - 50 && t.body.y - t.body.h < b.y + 4 && ((t.body.vx = -d * Math.min(320, 90 + dx * 3)), (t.body.vy = Math.min(t.body.vy, -60)));
      }
      VFX.puff(sc, "spark", "none", p.cx + d * 40, b.y - 26, 2);
    } else {
      // 도끼날이 땅을 쪼갬
      const x = p.cx + d * 50, y = b.y - 1;
      sc.time.delayedCall(30, () => {
        VFX.puff(sc, "rock", "earth", x, y, 5), VFX.puff(sc, "smoke", "earth", x, y, 7);
        fx?.shake(3), fx?.stop(0.06), play("thud", 1.0);
        const gr = FXL.g(sc).setDepth(9.5);
        gr.lineStyle(2, 0x120c08, 0.9).beginPath().moveTo(x - d * 10, y);
        for (let q = 0; q < 6; q++) gr.lineTo(x + d * (q * 6 - 4), y + (q % 2 ? -1 : 1) * 0.8);
        gr.strokePath();
        sc.tweens.add({ targets: gr, alpha: 0, delay: 500, duration: 800, onComplete: () => gr.destroy() });
      });
    }
  } else if (fam === "meteor" || fam === "kusari") {
    // 쇠공 · 낫 끝이 닿는 자리에 줄 끝 불꽃 (티어 그림)
    const tip = W._flex?.tip;
    crackFx(sc, tip?.[0] ?? p.cx + d * (C.step?.range ?? 50) * 0.85, tip?.[1] ?? p.cy - 4, 0xffffff, W);
    if (fam === "kusari") return;
    if (k === 1) {
      // 쇠공이 앞 땅을 찍는다: 흙 · 돌 · 양옆으로 퍼지는 먼지
      const x = p.cx + d * 52, y = b.y - 1;
      VFX.puff(sc, "rock", "earth", x, y, 6), VFX.puff(sc, "smoke", "earth", x, y, 9);
      fx?.shake(4), fx?.stop(0.07), play("thud", 0.9);
      sc.time.delayedCall(70, () => [-1, 1].forEach((s) => VFX.puff(sc, "smoke", "earth", x + s * 22, y, 4)));
    } else if (k === 0) fx?.shake(2), play("thud", 1.5);
  }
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
