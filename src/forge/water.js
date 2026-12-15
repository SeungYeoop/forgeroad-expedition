// ⑤ 반응하는 세계 5-2 (품질 계획 7-3): 물
//   수면 = 4px 칸 스프링(이웃으로 번짐). 들어갈 때 몸 크기 · 떨어지는 속도에 맞는 튐과 물결, 수면을 헤엄치면 잔물결,
//   나오면 1.5초 동안 몸에서 물방울이 떨어짐. 물속은 1px 일렁이는 빛줄 · 잠긴 몸에서 거품이 올라가 수면에서 터짐.
//   수면에 달과 등불이 일그러져 비침. 물 덮개(잠겨 보이는 반투명)도 여기서 수면 높이를 따라 그린다(깊이 22.5 · 캐릭터 앞).
//   설정 "살아 있는 풀 · 흔들림"을 끄면 수면은 평평하고 튐 · 거품 · 물방울이 없다(덮개와 비침은 남음).
import * as SND from "./sndgame.js";
const COL = 4, MAXP = 160;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mkTex(sc) {
  if (sc.textures.exists("wt_px")) return;
  const cv = (w, h, f) => { const c = document.createElement("canvas"); c.width = w, c.height = h; f(c.getContext("2d")); return c; };
  sc.textures.addCanvas("wt_px", cv(1, 1, (g) => ((g.fillStyle = "#fff"), g.fillRect(0, 0, 1, 1))));
  sc.textures.addCanvas("wt_drop", cv(1, 2, (g) => ((g.fillStyle = "#fff"), g.fillRect(0, 0, 1, 2))));
  // 거품: 테만 있는 3px 고리
  sc.textures.addCanvas("wt_bub", cv(3, 3, (g) => ((g.fillStyle = "#fff"), g.fillRect(1, 0, 1, 1), g.fillRect(0, 1, 1, 1), g.fillRect(2, 1, 1, 1), g.fillRect(1, 2, 1, 1))));
}
export function build(sc, P, ox) {
  mkTex(sc);
  const pools = (P.spec ?? []).filter((r) => (r.t === 3 || r.t === 11 || r.t === 12) && r.x1 - r.x0 >= 8);
  return {
    ox,
    pools: pools.map((r) => {
      const n = Math.max(2, Math.ceil((r.x1 - r.x0) / COL) + 1);
      return { x0: ox + r.x0, x1: ox + r.x1, y0: r.y0, y1: r.y1, n, h: new Float32Array(n), v: new Float32Array(n), ph: (r.x0 * 0.13) % 6.28 };
    }),
    parts: [], drips: [], prev: new WeakMap(), g: null, refl: [], t: 0,
  };
}
const poolAt = (W, x, y) => W.pools.find((q) => x >= q.x0 - 2 && x <= q.x1 + 2 && y >= q.y0 - 24 && y <= q.y1 + 4);
const colOf = (q, x) => clamp(Math.round((x - q.x0) / COL), 0, q.n - 1);
function kick(q, x, amt, wide = 1) {
  const i = colOf(q, x);
  for (let k = -wide; k <= wide; k++) { const j = i + k; j >= 0 && j < q.n && (q.v[j] += amt * (1 - Math.abs(k) / (wide + 1))); }
}
function part(W, sc, o) {
  if (W.parts.length >= MAXP) return;
  const img = sc.add.image(o.x, o.y, o.tex ?? "wt_px").setDepth(o.d ?? 22.6).setTint(o.tint ?? 0xcfe8ff).setAlpha(o.a ?? 0.9);
  W.parts.push({ img, x: o.x, y: o.y, vx: o.vx ?? 0, vy: o.vy ?? 0, g: o.g ?? 520, life: o.life ?? 0.8, kind: o.kind ?? "drop", a: o.a ?? 0.9 });
}
function splash(W, sc, q, x, y, size, speed) {
  const n = Math.round(clamp(4 + size * 0.25 + speed * 0.02, 5, 22));
  for (let i = 0; i < n; i++) {
    const s = (Math.random() - 0.5) * 2, up = 120 + Math.random() * (80 + speed * 0.35);
    part(W, sc, { x: x + s * size * 0.4, y: q.y0 + surfY(q, x) - 1, vx: s * (40 + size * 1.5), vy: -up, tex: Math.random() < 0.5 ? "wt_drop" : "wt_px", tint: Math.random() < 0.4 ? 0xffffff : 0x9fd4f4, life: 1.2 });
  }
}
const surfY = (q, x) => { const f = (x - q.x0) / COL, i = clamp(Math.floor(f), 0, q.n - 1), j = Math.min(q.n - 1, i + 1), u = clamp(f - i, 0, 1); return q.h[i] * (1 - u) + q.h[j] * u; };

export function update(W, sc, dt, on, lights) {
  const cam = sc.cameras.main, t = (W.t += dt);
  const vx0 = cam.scrollX - 60, vx1 = cam.scrollX + cam.width / cam.zoom + 60, vy0 = cam.scrollY - 60, vy1 = cam.scrollY + cam.height / cam.zoom + 60;
  const vis = W.pools.filter((q) => q.x1 > vx0 && q.x0 < vx1 && q.y1 > vy0 && q.y0 < vy1);
  // ── 몸: 들어감 · 나옴 · 헤엄 · 거품 ──
  if (on) {
    const bodies = [sc.player, ...(sc.enemies ?? []).filter((e) => !e.dead && e.cx > vx0 && e.cx < vx1)].filter(Boolean);
    for (const e of bodies) {
      const b = e.body;
      if (!b) continue;
      const iw = !!b.inWater, was = W.prev.get(b);
      W.prev.set(b, iw);
      if (was === undefined) continue;
      const q = poolAt(W, e.cx, b.y);
      const size = b.w ?? 20;
      if (iw && !was && q) {
        const sp = Math.max(0, b.vy ?? 0);
        kick(q, e.cx, clamp(sp * 0.22 + size * 0.8, 14, 70), Math.ceil(size / (COL * 2)));
        splash(W, sc, q, e.cx, b.y, size, sp);
        SND.splash(e.cx, b.y, (size > 24 ? 1 : 0) + sp / 400); // 소리 5단계: 첨벙
      } else if (!iw && was && e === sc.player) W.drips.push({ e, t: 1.5 });
      if (iw && q) {
        // 수면 근처에서 옆으로 움직이면 잔물결
        const feet = b.y, head = b.y - (b.h ?? 30), sy = q.y0;
        Math.abs(b.vx ?? 0) > 30 && head < sy + 4 && feet > sy && Math.random() < dt * 14 && kick(q, e.cx - Math.sign(b.vx) * size * 0.4, 4 + Math.abs(b.vx) * 0.03, 1);
        // 잠긴 몸 거품
        head > sy + 6 && Math.random() < dt * 2.5 && part(W, sc, { x: e.cx + (Math.random() - 0.5) * size * 0.4, y: head + 4, vy: -26, vx: 0, g: -30, tex: "wt_bub", tint: 0xcfeaff, life: 4, kind: "bub", a: 0.7 });
      }
    }
    for (let i = W.drips.length - 1; i >= 0; i--) {
      const d = W.drips[i];
      if ((d.t -= dt) <= 0 || !d.e.body) { W.drips.splice(i, 1); continue; }
      Math.random() < dt * 10 * (d.t / 1.5 + 0.3) && part(W, sc, { x: d.e.cx + (Math.random() - 0.5) * (d.e.body.w ?? 16) * 0.7, y: d.e.body.y - Math.random() * (d.e.body.h ?? 30), vy: 20, tex: "wt_drop", tint: 0x9fd4f4, life: 1.2, d: 21 });
    }
    // 바닥에서 가끔 오르는 거품
    for (const q of vis) q.y1 - q.y0 > 20 && Math.random() < dt * 0.3 * ((q.x1 - q.x0) / 200) && part(W, sc, { x: q.x0 + Math.random() * (q.x1 - q.x0), y: q.y1 - 3, vy: -18, g: -20, tex: "wt_bub", tint: 0xb8dcf0, life: 6, kind: "bub", a: 0.5 });
  }
  // ── 스프링 ──
  const steps = Math.min(4, Math.ceil(dt / (1 / 60)));
  for (const q of vis) {
    if (!on) { q.h.fill(0), q.v.fill(0); continue; }
    for (let s = 0; s < steps; s++) {
      const d = dt / steps;
      for (let i = 0; i < q.n; i++) (q.v[i] += (-90 * q.h[i] - 1.3 * q.v[i]) * d), (q.h[i] += q.v[i] * d);
      // 이웃으로 번짐 (두 번)
      for (let k = 0; k < 2; k++) for (let i = 0; i < q.n; i++) {
        const l = i > 0 ? q.h[i - 1] - q.h[i] : 0, r = i < q.n - 1 ? q.h[i + 1] - q.h[i] : 0;
        q.v[i] += (l + r) * 140 * d;
      }
      for (let i = 0; i < q.n; i++) q.h[i] = clamp(q.h[i], -7, 7);
    }
  }
  // ── 알갱이 (물방울 · 거품) ──
  for (let i = W.parts.length - 1; i >= 0; i--) {
    const o = W.parts[i];
    o.life -= dt, o.vy += o.g * dt, o.x += o.vx * dt, o.y += o.vy * dt;
    if (o.kind === "bub") o.x += Math.sin(t * 5 + i) * 6 * dt;
    const q = poolAt(W, o.x, o.y);
    let dead = o.life <= 0;
    if (q && o.kind === "drop" && o.vy > 0 && o.y >= q.y0 + surfY(q, o.x) + 1) (dead = !0), kick(q, o.x, 3, 0);
    if (q && o.kind === "bub" && o.y <= q.y0 + surfY(q, o.x) + 2) {
      dead = !0;
      part(W, sc, { x: o.x, y: o.y - 1, vy: -40, vx: (Math.random() - 0.5) * 30, tint: 0xffffff, life: 0.25 });
      kick(q, o.x, -2, 0);
    }
    if (dead) { o.img.destroy(); W.parts.splice(i, 1); continue; }
    o.img.setPosition(Math.round(o.x), Math.round(o.y)).setAlpha(o.a * Math.min(1, o.life * 3));
  }
  // ── 그리기: 덮개 · 수면 줄 · 일렁이는 빛줄 ──
  const g = (W.g ??= sc.add.graphics().setDepth(22.5));
  g.clear();
  let nr = 0;
  for (const q of vis) {
    const Hd = q.y1 - q.y0;
    for (let i = 0; i < q.n - 1; i++) {
      const x = q.x0 + i * COL, w = Math.min(COL, q.x1 - x);
      if (w <= 0) break;
      const amb = on ? Math.sin(t * 2.1 + i * 0.55 + q.ph) * 0.5 : 0, hy = Math.round(q.h[i] + amb);
      const top = q.y0 + 2 + hy;
      g.fillStyle(0x2f6fb8, 0.34).fillRect(x, top + 1, w, q.y1 - top - 1);
      g.fillStyle(0x7fc4f0, 0.35).fillRect(x, top, w, 2);
      // 물결 마루는 밝게
      hy < -1 && g.fillStyle(0xd8f0ff, 0.45).fillRect(x, top, w, 1);
      Hd > 26 && g.fillStyle(0x0c2448, 0.18).fillRect(x, q.y0 + 26, w, Hd - 26);
    }
    // 물속 일렁이는 빛줄 (1px 흔들림)
    if (Hd > 14) for (let k = 0; k < Math.min(6, Math.floor((q.x1 - q.x0) / 40)); k++) {
      const yy = q.y0 + 8 + ((k * 7) % Math.max(1, Hd - 12));
      const xx = q.x0 + (((k * 53 + t * (6 + k)) % (q.x1 - q.x0)) + (q.x1 - q.x0)) % (q.x1 - q.x0);
      g.fillStyle(0xa8dcff, 0.12).fillRect(Math.round(xx + Math.sin(t * 3 + k) * 1), yy, 10 + (k % 3) * 6, 1);
    }
    // 비침: 달 (화면 고정 달의 x 아래) · 가까운 등불
    const sy = q.y0 + 3;
    const R = [];
    sc._moonScr && R.push([cam.scrollX + sc._moonScr[0], sc._moonScr[1], 0.3, 26]);
    for (const l of lights ?? []) if (!l.bg && l.y < sy && sy - l.y < 220) R.push([W.ox + l.x, l.tint, 0.22 * (1 - (sy - l.y) / 260), 14]);
    for (const [rx, tint, a, wd] of R) {
      if (rx < q.x0 + 4 || rx > q.x1 - 4) continue;
      for (let j = 0; j < 4; j++) {
        const yy = sy + 1 + j * 3, h = j < 3 ? surfY(q, rx) : 0;
        if (yy > q.y1 - 1) break;
        const w = Math.max(2, wd * (1 - j * 0.22) + Math.sin(t * 2.6 + j * 1.7) * 3), dx = Math.sin(t * 3.1 + j * 2.3) * (2 + j);
        g.fillStyle(tint, a * (1 - j * 0.2)).fillRect(Math.round(rx - w / 2 + dx), Math.round(yy + h), Math.round(w), 1);
      }
      nr++;
    }
  }
  return nr;
}
export function clear(W) {
  if (!W) return;
  for (const o of W.parts) o.img.destroy();
  W.parts = [];
  W.g?.destroy();
  W.g = null;
}
