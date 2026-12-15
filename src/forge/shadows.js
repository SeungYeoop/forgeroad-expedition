// ⑤ 반응하는 세계 5-6 (품질 계획 7-7): 동적 그림자
//   횃불 · 등불 · 화로 · 수정 · 버섯 빛 가운데 주인공에 가까운 4개가 지형 윤곽과 몸(주인공 · 적)에 가려진 곳을 어둡게 한다.
//   320×180 버퍼(2px 칸)에 계산해 부드럽게 늘려 깊이 9.3(지형 · 다리판 · 풀 · 빛무리 위, 적 10 · 주인공 20 아래)에 얹음 → 그림자가 몸을 덮지 않음.
//   그림자는 그 빛이 더하던 밝음만 걷어낸다(빛에서 멀수록 옅음, 최대 35%). 한 장이 2ms를 넘으면 빛 2개로 줄임.
//   달빛은 그림자를 만들지 않음(윗면 테는 lightfix의 rim). 설정 "빛 그림자"로 끔.
let R = null;
export const bindShadows = (r) => (R = r);
export const shadowsOn = () => R?.save?.data?.settings?.shadows !== false;

const BW = 320, BH = 180, CELL = 2, NA = 360, MAXD = 0.35, SOFT = 7;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 칸 거리 · 각도 표 (빛 칸 기준 오프셋, 가까운 순) — 칸마다 atan2 · sqrt를 하지 않음
const RM = 86;
const LUT = (() => {
  const E = [];
  for (let iy = -RM; iy <= RM; iy++) for (let ix = -RM; ix <= RM; ix++) {
    const d = Math.hypot(ix, iy) * CELL;
    if (d >= RM * CELL) continue;
    let ai = Math.round((Math.atan2(iy, ix) / (Math.PI * 2)) * NA);
    ai < 0 && (ai += NA), ai >= NA && (ai -= NA);
    E.push([d, ix, iy, ai]);
  }
  E.sort((a, b) => a[0] - b[0]);
  const n = E.length, D = new Float32Array(n), IX = new Int16Array(n), IY = new Int16Array(n), AI = new Int16Array(n);
  E.forEach((e, i) => ((D[i] = e[0]), (IX[i] = e[1]), (IY[i] = e[2]), (AI[i] = e[3])));
  return { n, D, IX, IY, AI };
})();

function ensure(sc) {
  let S = sc._shd;
  if (S && S.scene === sc && S.img?.scene) return S;
  const key = "shd_buf";
  sc.textures.exists(key) && sc.textures.remove(key);
  const cv = document.createElement("canvas");
  (cv.width = BW), (cv.height = BH);
  const ctx = cv.getContext("2d");
  const tex = sc.textures.addCanvas(key, cv);
  tex.setFilter?.(0); // LINEAR: 칸 경계를 부드럽게
  const img = sc.add.image(0, 0, key).setOrigin(0, 0).setScale(CELL).setDepth(9.3).setVisible(false);
  const id = ctx.createImageData(BW, BH);
  S = sc._shd = { scene: sc, cv, ctx, tex, img, id, a: new Float32Array(BW * BH), maps: new Map(), ms: 0, nmax: 4, slow: 0, shown: !1 };
  return S;
}

// 빛 하나의 지형 거리 지도: 각도마다 첫 바위까지 거리 (빛이 그대로면 다시 씀)
function terrMap(S, sc, lx, ly, r) {
  // 흔들리는 등불은 3px 단위로 기억해 몇 자리만 번갈아 씀
  (lx = Math.round(lx / 3) * 3), (ly = Math.round(ly / 3) * 3);
  const key = lx + ":" + ly + ":" + Math.round(r);
  let m = S.maps.get(key);
  if (m) return m;
  m = new Float32Array(NA);
  const c = sc.collider;
  for (let i = 0; i < NA; i++) {
    const an = (i / NA) * Math.PI * 2, dx = Math.cos(an), dy = Math.sin(an);
    let d = 3;
    // 빛 자리가 바위 안이면(벽에 박힌 횃불) 바위를 벗어날 때까지는 막지 않음
    let inRock = !0;
    for (; d < r; d += 2) {
      let s;
      try { s = c.solidAtPx(lx + dx * d, ly + dy * d); } catch (e) { s = !1; }
      if (inRock) { if (!s) inRock = !1; else if (d > 10) break; continue; }
      if (s) break;
    }
    m[i] = d;
  }
  // 바위 칸 표 (표 순서 그대로): 옆에서 보는 지형 앞면은 빛을 받는 면이라 그림자를 얹지 않음
  const sol = new Uint8Array(LUT.n);
  for (let i = 0; i < LUT.n && LUT.D[i] < r; i++) { let v; try { v = c.solidAtPx(lx + LUT.IX[i] * CELL, ly + LUT.IY[i] * CELL); } catch (e) { v = !0; } sol[i] = v ? 1 : 0; }
  m.sol = sol;
  S.maps.size > 160 && S.maps.clear();
  S.maps.set(key, m);
  return m;
}

// 몸(주인공 · 적) 그림자: 몸이 가리는 각도 범위에 몸까지 거리
function bodies(sc, lx, ly, r, m0) {
  const out = [];
  const add = (b) => {
    if (!b || !(b.w > 0) || !(b.h > 0)) return;
    const cx = b.x, cy = b.y - b.h / 2, d = Math.hypot(cx - lx, cy - ly);
    if (d < 6 || d > r) return;
    out.push(b);
  };
  const p = sc.player;
  p && !p.dead && add(p.body);
  for (const e of sc.enemies ?? []) !e.dead && e.body && add(e.body);
  if (!out.length) return m0;
  const m = m0.slice();
  m.sol = m0.sol;
  for (const b of out) {
    const hw = b.w / 2 - 1, x0 = b.x - hw, x1 = b.x + hw, y0 = b.y - b.h + 2, y1 = b.y;
    const pts = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
    let amin = 1e9, amax = -1e9, dmin = 1e9;
    const base = Math.atan2(b.y - b.h / 2 - ly, b.x - lx);
    for (const [x, y] of pts) {
      let a = Math.atan2(y - ly, x - lx) - base;
      a > Math.PI && (a -= 2 * Math.PI), a < -Math.PI && (a += 2 * Math.PI);
      (amin = Math.min(amin, a)), (amax = Math.max(amax, a)), (dmin = Math.min(dmin, Math.hypot(x - lx, y - ly)));
    }
    // 몸 가운데까지는 밝게(몸 앞면), 그 뒤로 그림자
    const dd = Math.max(4, dmin + Math.min(b.w, b.h) * 0.4);
    const i0 = Math.floor(((base + amin) / (Math.PI * 2)) * NA), i1 = Math.ceil(((base + amax) / (Math.PI * 2)) * NA);
    for (let i = i0; i <= i1; i++) { const k = ((i % NA) + NA) % NA; m[k] > dd && (m[k] = dd); }
  }
  return m;
}

export function update(sc, dt, src) {
  const S = sc._shd;
  const on = shadowsOn() && src && sc.collider?.solidAtPx && sc.player?.body && sc._na?.lights;
  if (!on) { S?.img?.scene && S.shown && (S.img.setVisible(false), (S.shown = !1)); return; }
  const T = ensure(sc);
  // 두 프레임에 한 번만 다시 계산 (12/11 렉 줄이기: 지하는 빛이 많아 매 프레임 계산 + 텍스처 올리기가 무거웠다). 그림자 그림은 월드에 고정이라 티가 나지 않는다
  if ((T.odd = !T.odd)) return;
  const t0 = performance.now();
  const cam = sc.cameras.main, vw = cam.width / cam.zoom, vh = cam.height / cam.zoom;
  const bx = Math.floor(cam.worldView.x / CELL) * CELL, by = Math.floor(cam.worldView.y / CELL) * CELL, ox = src.ox ?? 0, p = sc.player;
  // 화면에 닿는 빛 가운데 주인공에 가까운 순
  const cand = [];
  for (const l0 of sc._na.lights) {
    if (l0.bg || !(l0.r > 0) || l0.k === "p_window") continue; // 창은 빛줄기(방향 빛)라 뺌
    const lx = ox + l0.x + (l0.p?._sx ?? 0), ly = l0.y + (l0.p?._sy ?? 0), r = Math.min(RM * CELL - 2, l0.r * 1.9);
    if (lx + r < bx || lx - r > bx + vw || ly + r < by || ly - r > by + vh) continue;
    cand.push({ lx, ly, r, a: clamp(l0.a / 0.17, 0.6, 1.3) /* 촛불 = 1 */, d: Math.hypot(lx - p.cx, ly - (p.body.y - 14)) });
  }
  cand.sort((u, v) => u.d - v.d);
  const L = cand.slice(0, T.nmax);
  const A = T.a;
  A.fill(0);
  let any = !1;
  for (const l of L) {
    const m = bodies(sc, l.lx, l.ly, l.r, terrMap(T, sc, l.lx, l.ly, l.r));
    // 빛을 칸에 맞춤 (칸 가운데 = bx + g*CELL + 1)
    const lgx = Math.round((l.lx - bx - 1) / CELL), lgy = Math.round((l.ly - by - 1) / CELL);
    const { n, D, IX, IY, AI } = LUT, ir = 1 / l.r, sol = m.sol;
    for (let i = 0; i < n; i++) {
      const d = D[i];
      if (d >= l.r) break;
      const gx = lgx + IX[i], gy = lgy + IY[i];
      if (gx < 0 || gy < 0 || gx >= BW || gy >= BH) continue;
      if (sol[i]) continue;
      const over = d - m[AI[i]] - 2, u = d * ir;
      if (over <= 0) { A[gy * BW + gx] -= 0.5 * l.a * (1 - u) * (1 - u); continue; } // 비친 곳은 다른 빛 그림자를 덜어냄
      A[gy * BW + gx] += (over >= SOFT ? 1 : over / SOFT) * (1 - u * u) * l.a;
      any = !0;
    }
  }
  if (!any) { T.shown && (T.img.setVisible(false), (T.shown = !1)); T.ms = T.ms * 0.9 + (performance.now() - t0) * 0.1; return; }
  const px = T.id.data;
  const dbg = window.__shdDbg ? 1 : 0; // 확인용: 그림자를 빨갛게
  for (let i = 0, j = 3; i < A.length; i++, j += 4) (px[j] = A[i] <= 0 ? 0 : Math.round(Math.min(MAXD, A[i] * MAXD) * 255 * (1 + dbg))), (px[j - 3] = dbg * 255);
  T.ctx.putImageData(T.id, 0, 0);
  T.tex.refresh();
  T.img.setPosition(bx, by).setVisible(true);
  T.shown = !0;
  // 한 장 2ms를 넘으면 빛 2개로 (1초 넘게 계속될 때)
  const ms = performance.now() - t0;
  T.ms = T.ms * 0.9 + ms * 0.1;
  T.slow = T.ms > 2 ? T.slow + dt : Math.max(0, T.slow - dt);
  T.slow > 1 && T.nmax > 2 && ((T.nmax = 2), (T.slow = 0), (T.calm = 0));
  // 3초 넘게 1ms 아래면 다시 4개로 (들어올 때 지도 굽는 순간만 느렸던 경우)
  T.nmax < 4 && (T.calm = T.ms < 1 ? (T.calm ?? 0) + dt : 0) > 3 && ((T.nmax = 4), (T.calm = 0));
}
