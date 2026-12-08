// ⑤ 반응하는 세계 5-5 (품질 계획 7-1 · 7-6): 구역 날씨 · 발자국 · 젖음
//   날씨는 떨어지거나 스치는 것만(떠도는 점 없음). 하늘이 트인 곳에만 내리고 지형에 닿으면 사라짐(비는 작은 튐).
//   대부분 캐릭터 뒤(깊이 8)에 그려 예고를 가리지 않고, 앞(깊이 23)에는 25%만 — "화면 가리는 앞 배경"을 끄면 앞쪽은 없음.
//   발자국: 눈 · 재 · 진흙 · 모래 구역에서 걸으면 12초(최대 40). 젖음: 비가 오면 6초에 걸쳐 땅 윗면이 어두워지고 달빛 줄, 그친 뒤 20초에 마름.
import { fgOn } from "./scapefg.js";
// 지형 물음: 아직 안 불러온 칸이면 막힘으로
const SOL = (c, x, y) => { try { return c.solidAtPx(x, y); } catch (e) { return !0; } };

// 종류: spore 포자(천천히 흩날림) · rain 비 · drizzle 이슬비 · slant 비스듬한 비 · storm 짙은 비 · snow 눈 · ash 재 · leaf 낙엽 · crumb 흙 부스러기 · sandfall 흘러내리는 모래
//       wind 바람 줄 · sand 모래바람 줄 · glint 빛 비(짧은 선) · mist 안개 띠
// cyc: [내리는 초, 그친 초] (없으면 늘)
// 구역 풀이(loadscreen)에 맞춤: 하늘 섬 · 들은 비 · 바람 · 재 · 모래, 굴은 부스러기 · 모래 흐름(하늘이 막혀 있으면 안 내림)
const WX = {
  g1_0: { k: "rain", n: 70, cyc: [35, 85], also: "wind" }, gm1_0: { k: "drizzle", n: 50, cyc: [40, 60] }, g0_m1: { k: "wind", n: 26 }, g1_m1: { k: "rain", n: 90, cyc: [50, 50] },
  gm1_m1: { k: "leaf", n: 22 }, g0_1: { k: "crumb", n: 12 }, gm1_1: { k: "crumb", n: 14 }, g1_m2: { k: "ash", n: 60 },
  gm2_0: { k: "storm", n: 150 }, gm2_m1: { k: "slant", n: 110, cyc: [45, 35] }, g1_2: { k: "crumb", n: 10 }, g2_0: { k: "sand", n: 34, cyc: [20, 25] },
  g2_1: { k: "sandfall", n: 30 }, g0_m2: { k: "glint", n: 40 }, gm2_1: { k: "crumb", n: 12 }, g2_m1: { k: "sand", n: 12 },
  gm2_2: { k: "mist", n: 5 }, gm1_m2: { k: "drizzle", n: 60, cyc: [30, 60], also: "wind" }, gm2_m2: { k: "spore", n: 50 }, g2_m2: { k: "wind", n: 12 },
};
const WET = new Set(["rain", "drizzle", "slant", "storm"]);
// 발자국 땅
const PRINT = { g1_m2: [0x2a2626, 0x6a6060], gm2_0: [0x2a2018, 0x5a4a38], gm2_1: [0x2a2018, 0x5a4a38], g2_0: [0x8a6a48, 0xd8b888], g2_1: [0x8a6a48, 0xd8b888], g2_m1: [0x8a6a48, 0xd8b888], g1_2: [0x6a5a48, 0xb8a888] };
const MAXP = 420;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mkTex(sc) {
  if (sc.textures.exists("wx_px")) return;
  const cv = (k, w, h, f) => { const c = document.createElement("canvas"); c.width = w, c.height = h; f(c.getContext("2d")); sc.textures.addCanvas(k, c); };
  cv("wx_px", 1, 1, (g) => ((g.fillStyle = "#fff"), g.fillRect(0, 0, 1, 1)));
  cv("wx_rain", 1, 10, (g) => { for (let y = 0; y < 10; y++) ((g.fillStyle = `rgba(255,255,255,${0.15 + (y / 9) ** 1.5 * 0.85})`), g.fillRect(0, y, 1, 1)); });
  cv("wx_flake", 2, 2, (g) => ((g.fillStyle = "#fff"), g.fillRect(0, 0, 2, 2), (g.fillStyle = "rgba(255,255,255,0.4)"), g.fillRect(1, 1, 1, 1)));
  cv("wx_leaf", 3, 2, (g) => ((g.fillStyle = "#fff"), g.fillRect(0, 0, 2, 1), g.fillRect(1, 1, 2, 1)));
  cv("wx_streak", 14, 1, (g) => { for (let x = 0; x < 14; x++) ((g.fillStyle = `rgba(255,255,255,${(x / 14) * 0.9})`), g.fillRect(x, 0, 1, 1)); });
  cv("wx_mist", 128, 24, (g) => { for (let i = 0; i < 40; i++) { const x = 10 + Math.random() * 108, y = 6 + Math.random() * 12, r = 8 + Math.random() * 10, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.10)"), gr.addColorStop(1, "rgba(255,255,255,0)"); (g.fillStyle = gr), g.fillRect(0, 0, 128, 24); } });
}
export function build(sc, z) {
  mkTex(sc);
  const C = WX[z?.id] ?? null;
  return { zid: z?.id, C, parts: [], on: !C?.cyc, cyc: C?.cyc ? C.cyc[1] * Math.random() : 0, wet: 0, prints: [], lastX: null, g: null, cols: new Map(), pal: z?.reg?.pal, print: PRINT[z?.id] ?? null, mist: [] };
}
export function clear(W) {
  if (!W) return;
  for (const q of W.parts) q.img.destroy();
  for (const m of W.mist) m.destroy();
  W.parts = [], W.mist = [];
  W.g?.destroy(), (W.g = null);
}
// 하늘이 트였는가: 그 점 위 200px에 바위도 한쪽 발판(나무판 · 구름)도 없음 — 4px 기둥 · 16px 띠마다 한 번 재고 기억
const PL = (c, x, y) => { try { return c.platAtPx?.(x, y); } catch (e) { return !1; } };
let RC = new Map(), RCs = null;
function open(c, x, y) {
  RCs !== c && ((RC = new Map()), (RCs = c));
  const xq = Math.floor(x / 4) * 4 + 2, yq = Math.floor(y / 16) * 16, key = xq * 65536 + yq;
  let v = RC.get(key);
  if (v === undefined) {
    v = !0;
    for (let yy = yq; yy > yq - 216; yy--) if (SOL(c, xq, yy) || PL(c, xq, yy)) { v = !1; break; }
    RC.size > 20000 && RC.clear();
    RC.set(key, v);
  }
  return v;
}
function spawn(W, sc, k, cam, front) {
  if (W.parts.length >= MAXP) return;
  const c = sc.collider, vw = cam.width / cam.zoom, vh = cam.height / cam.zoom;
  const horiz = k === "wind" || k === "sand";
  const x = horiz ? (W.wdir > 0 ? cam.scrollX - 20 : cam.scrollX + vw + 20) : cam.scrollX - 60 + Math.random() * (vw + 120);
  // 화면 위 가장자리만이 아니라 화면 안 하늘이 트인 곳 어디서나(위가 막힌 구역도 트인 틈엔 내림) — 생길 때 서서히 나타남
  const y = horiz ? cam.scrollY + Math.random() * vh : cam.scrollY - 30 + Math.random() * (vh * 0.8 + 30);
  if (!open(c, x, y)) return;
  const P = W.pal ?? {};
  let o;
  switch (k) {
    case "rain": case "storm": case "drizzle": case "slant": {
      const s = k === "storm" ? 560 : k === "drizzle" ? 300 : 460, sx = k === "slant" ? 180 : k === "storm" ? 70 : 30;
      o = { tex: "wx_rain", vx: sx, vy: s + Math.random() * 80, tint: 0xd0e4ff, a: k === "drizzle" ? 0.5 : 0.7, rot: -Math.atan2(sx, s), sc: k === "drizzle" ? 0.6 : 1, splash: 1 };
      break;
    }
    case "snow": o = { tex: "wx_flake", vx: -10, vy: 40 + Math.random() * 25, tint: 0xf0f6ff, a: 0.85, sway: 14 }; break;
    case "spore": o = { tex: "wx_flake", vx: 4, vy: 18 + Math.random() * 14, tint: Math.random() < 0.3 ? 0xe8ffb0 : 0xc8e8a0, a: 0.7, sway: 18, sc: 0.5, add: 1 }; break;
    case "ash": o = { tex: "wx_flake", vx: 6, vy: 28 + Math.random() * 20, tint: Math.random() < 0.15 ? 0xff9a50 : 0x8a8484, a: 0.8, sway: 10, sc: 0.5 + Math.random() * 0.5 }; break;
    case "leaf": o = { tex: "wx_leaf", vx: 18, vy: 34 + Math.random() * 18, tint: [0xc88a30, 0xa85a28, 0xd8b040][Math.floor(Math.random() * 3)], a: 0.95, sway: 24, spin: 4 }; break;
    case "crumb": o = { tex: "wx_px", vx: 0, vy: 60, g: 260, tint: P.soil ?? 0x6a5040, a: 0.9 }; break;
    case "sandfall": o = { tex: "wx_px", vx: 0, vy: 90, g: 120, tint: 0xd8b888, a: 0.8, stream: 1 }; break;
    case "glint": o = { tex: "wx_rain", vx: 0, vy: 200, tint: 0xc8f0ff, a: 0.55, sc: 0.5, add: 1 }; break;
    case "wind": o = { tex: "wx_streak", vx: W.wdir * (420 + Math.random() * 200), vy: 10, tint: 0xd8e4f0, a: 0.28, life: 1.6 }; break;
    case "sand": o = { tex: "wx_streak", vx: W.wdir * (360 + Math.random() * 160), vy: 12, tint: 0xd8b888, a: 0.4, life: 1.8 }; break;
    default: return;
  }
  const img = sc.add.image(x, y, o.tex).setDepth(front ? 23 : 8).setTint(o.tint).setAlpha(o.a * (front ? 0.8 : 1)).setScale(o.sc ?? 1).setRotation(o.rot ?? 0);
  o.add && img.setBlendMode(1);
  img.setAlpha(0);
  W.parts.push({ img, x, y, ...o, fa: front ? 0.8 : 1, t: 0, life: o.life ?? 6, ph: Math.random() * 6.28 });
}
// 젖음 · 발자국용 땅 윗면 (4px 칸, 하늘 트임)
function tops(W, sc, x, y0, y1) {
  const c = sc.collider, key = x + ":" + Math.floor(y0 / 128);
  let L = W.cols.get(key);
  if (!L) {
    L = [];
    const b = Math.floor(y0 / 128) * 128;
    let prev = SOL(c, x, b - 2);
    for (let y = b; y < b + 128 + (y1 - y0); y += 2) { const s = SOL(c, x, y); s && !prev && open(c, x, y - 2) && L.push(y); prev = s; }
    W.cols.set(key, L);
    W.cols.size > 8000 && W.cols.clear();
  }
  return L;
}
export function update(W, sc, dt, on) {
  if (!W) return;
  const cam = sc.cameras.main, p = sc.player, c = sc.collider;
  if (!on || !c?.solidAtPx) { W.parts.length && clear(W); return; }
  const C = W.C;
  W.wdir ??= Math.random() < 0.5 ? -1 : 1;
  // 내림/그침
  if (C?.cyc) { W.cyc -= dt; if (W.cyc <= 0) (W.on = !W.on), (W.cyc = C.cyc[W.on ? 0 : 1] * (0.7 + Math.random() * 0.6)); }
  const raining = !!C && W.on && WET.has(C.k);
  W.wet = clamp(W.wet + (raining ? dt / 6 : -dt / 20), 0, 1);
  // 태어남
  if (C && W.on) {
    // 비는 화면 안에서 잠깐만 떨어지므로(0.3초쯤) 훨씬 자주 태어나야 화면에 n개쯤 보임
    const rate = C.n * (C.k === "mist" ? 0.05 : WET.has(C.k) || C.k === "glint" ? 5 : 1.2);
    let k = rate * dt + (W.acc ?? 0);
    for (; k >= 1; k--) spawn(W, sc, C.k, cam, fgOn() && Math.random() < 0.25 && C.k !== "mist");
    W.acc = k;
  }
  C?.also === "wind" && Math.random() < dt * 4 && spawn(W, sc, "wind", cam, !1);
  // 안개 띠: 화면을 천천히 가로지르는 큰 띠 (스침)
  if (C?.k === "mist") {
    while (W.mist.length < C.n) W.mist.push(sc.add.image(cam.scrollX + Math.random() * 640, cam.scrollY + 120 + Math.random() * 200, "wx_mist").setDepth(8).setScale(3 + Math.random() * 2, 2).setAlpha(0.5).setTint(0xd8e4ec));
    for (const m of W.mist) { m.x += W.wdir * 12 * dt; (m.x < cam.scrollX - 400 || m.x > cam.scrollX + 1040) && m.setPosition(W.wdir > 0 ? cam.scrollX - 380 : cam.scrollX + 1020, cam.scrollY + 120 + Math.random() * 200); }
  }
  // 움직임
  for (let i = W.parts.length - 1; i >= 0; i--) {
    const q = W.parts[i];
    q.t += dt;
    q.g && (q.vy += q.g * dt);
    q.x += (q.vx + (q.sway ? Math.sin(q.t * 2.2 + q.ph) * q.sway : 0)) * dt, q.y += q.vy * dt;
    q.spin && q.img.setRotation(Math.sin(q.t * q.spin + q.ph) * 1.2);
    let dead = q.t > q.life || q.y > cam.scrollY + cam.height / cam.zoom + 30;
    if (!dead && SOL(c, q.x, q.y)) {
      dead = !0;
      if (q.splash && Math.random() < 0.5) for (let k = 0; k < 2; k++) W.parts.length < MAXP && W.parts.push({ img: sc.add.image(q.x, q.y - 1, "wx_px").setDepth(8).setTint(0xc8dcf8).setAlpha(0.7), x: q.x, y: q.y - 2, vx: (k ? 1 : -1) * (20 + Math.random() * 30), vy: -50 - Math.random() * 30, g: 500, t: 0.3, life: 0.55, a: 0.7, fa: 1 });
    }
    if (dead) { q.img.destroy(); W.parts.splice(i, 1); continue; }
    q.img.setPosition(Math.round(q.x), Math.round(q.y));
    q.t < 0.3 && q.img.setAlpha(q.a * q.fa * Math.min(1, q.t / (q.vy > 200 ? 0.08 : 0.3)));
  }
  // 발자국: 걸으면 14px마다 · 12초 · 최대 40
  const g = (W.g ??= sc.add.graphics().setDepth(9.1)) // 다리 장식판(깊이 8.9~9) 위, 적 · 주인공 아래;
  g.clear();
  if (W.print && p && !p.dead && p.body.onGround && Math.abs(p.body.vx) > 20) {
    const fx = Math.round(p.cx);
    if (W.lastX == null || Math.abs(fx - W.lastX) >= 14) {
      W.lastX = fx;
      let fy = Math.round(p.body.y);
      for (let k = 0; k < 6 && !SOL(c, fx, fy); k++) fy++;
      SOL(c, fx, fy) && W.prints.push({ x: fx + (W.prints.length % 2 ? 2 : -2), y: fy, t: 12, d: Math.sign(p.body.vx) });
      W.prints.length > 40 && W.prints.shift();
    }
  }
  for (let i = W.prints.length - 1; i >= 0; i--) {
    const f = W.prints[i];
    if ((f.t -= dt) <= 0) { W.prints.splice(i, 1); continue; }
    const a = Math.min(1, f.t / 3) * 0.8;
    g.fillStyle(W.print[0], a).fillRect(f.x - 1, f.y, 3, 1);
    g.fillStyle(W.print[1], a * 0.6).fillRect(f.x + (f.d > 0 ? 2 : -2), f.y - 1, 1, 1);
  }
  // 젖음: 하늘 트인 윗면을 어둡게 + 달빛 줄 (반짝임은 천천히 흐름)
  if (W.wet > 0.02) {
    const x0 = Math.floor(cam.scrollX / 4) * 4, x1 = cam.scrollX + cam.width / cam.zoom, y0 = cam.scrollY, y1 = y0 + cam.height / cam.zoom, t = (W.t = (W.t ?? 0) + dt);
    for (let x = x0; x < x1; x += 4) for (const y of tops(W, sc, x, y0, y1)) {
      if (y < y0 || y > y1) continue;
      g.fillStyle(0x0a1020, 0.22 * W.wet).fillRect(x, y, 4, 3);
      const s = Math.sin(x * 0.09 + t * 0.6) * 0.5 + 0.5;
      g.fillStyle(0xc8dcff, (0.12 + 0.28 * s * s) * W.wet).fillRect(x, y, 4, 1);
    }
  }
}
export const weatherOf = (zid) => WX[zid] ?? null;
