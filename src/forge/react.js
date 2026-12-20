// ⑤ 반응하는 세계 5-1 (품질 계획 7-2): 살아 있는 긴 풀 · 추처럼 흔들리는 매단 것
//   긴 풀: 풀 구역의 하늘이 트인 땅 윗면에 덤불(화면당 최대 140). 지나가면 진행 방향으로 최대 45도 → 0.5초에 두 번 되흔들림.
//          베면 잘리고 20초 뒤 자람. 바람 세기는 구역 공용 값 하나(WIND).
//   매단 것: 사슬 · 거미줄 · 깃발 · 우리 · 샹들리에는 지형 그림에 굽지 않고(terrfine SWING) 여기서 따로 그려 추처럼 흔든다.
//          지나감 · 공격 · 맞힘이 힘을 준다. 샹들리에 빛도 같이 흔들린다(natanim이 p._sx/_sy를 더함).
//   설정 "살아 있는 풀 · 흔들림"을 끄면 풀은 없고 매단 것은 멈춰 있다(그림은 그대로).
import * as SND from "./sndgame.js";
import { paintProp } from "./natprops.js";
import { askProps } from "./terrain.js";
import * as WATER from "./water.js";
import * as BREAKS from "./breaks.js";
import * as CRIT from "./critters.js";
import * as WEATHER from "./weather.js";
// 지형 물음: 아직 안 불러온 칸이면 막힘으로
const SOL = (c, x, y) => { try { return c.solidAtPx(x, y); } catch (e) { return !0; } };
let R = null;
export const bindReact = (r) => (R = r);
export const reactOn = () => R?.save?.data?.settings?.react !== false;
// 굽지 않고 흔드는 매단 소품 (terrfine이 같은 표를 본다)
export const SWING = new Set(["p_chain", "p_web", "p_banner", "p_cage", "p_chand"]);
export const swingProp = (p) => SWING.has(p.k) && !p.bg && !p.lm && (p.hang ?? 1);

// 긴 풀이 자라는 구역 (구역 id → 덤불 밀도 0~1)
const GRASS = { g1_0: 1, gm1_0: 0.7, g0_m1: 0.9, g1_m1: 0.55, gm1_m1: 0.6, g0_m2: 0.7, gm2_2: 0.6, gm2_1: 0.5, gm2_0: 0.5, gm2_m1: 0.55, gm2_m2: 0.45 };
// 구역 바람 (0 고요 · 1 센 바람)
const WIND = { g0_m1: 1, gm2_m1: 0.7, g1_m1: 0.55, g1_0: 0.45, gm1_m1: 0.4, g0_m2: 0.3, gm2_2: 0.25, gm2_m2: 0.35 };
const MAX_TUFT = 140, STEP = 7, BENDS = 7; // 굽힘 칸: -3..3 (3 = 45도)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mixC = (a, b, t) => { const g = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (g(16) << 16) | (g(8) << 8) | g(0); };
const css = (c) => "#" + c.toString(16).padStart(6, "0");

// ── 풀 덤불 그림: 변형 3 × 굽힘 7 + 잘린 그루터기 ──
function tuftTex(sc, zid, pal) {
  const base = `rx_g_${zid}`;
  if (sc.textures.exists(`${base}_0_0`)) return base;
  const top = pal?.top ?? 0x6aaf48, hi = pal?.topHi ?? 0xb6e070;
  const C = [mixC(top, 0x10180c, 0.55), mixC(top, 0x10180c, 0.3), top, mixC(top, hi, 0.5), hi];
  const W = 26, Hh = 22;
  for (let v = 0; v < 3; v++) {
    const blades = [];
    const n = 5 + v;
    for (let i = 0; i < n; i++) blades.push({ x: 13 + Math.round((hash(i, v + 7) - 0.5) * 9), h: 9 + Math.round(hash(v, i + 3) * (6 + v * 2)), lean: (hash(i + 9, v) - 0.5) * 0.5, c: i % 3 });
    blades.sort((a, b) => b.h - a.h); // 큰 잎 뒤, 작은 잎 앞
    for (let b = 0; b <= BENDS; b++) {
      const cut = b === BENDS, bend = cut ? 0 : (b - 3) / 3;
      const cv = document.createElement("canvas");
      cv.width = W, cv.height = Hh;
      const g = cv.getContext("2d");
      for (const L of blades) {
        const h = cut ? 2 + (L.h % 3) : L.h;
        for (let j = 0; j < h; j++) {
          const u = j / L.h, dx = (bend + L.lean * (1 - Math.abs(bend))) * u * u * L.h * 0.95;
          const x = Math.round(L.x + dx), y = Hh - 1 - j;
          // 밑동 어둡고 끝 밝게 · 굽은 쪽 바깥 테
          const k = clamp(Math.floor(u * 3.2) + (L.c === 0 ? 0 : L.c === 1 ? 1 : 0), 0, 4);
          g.fillStyle = css(C[j === h - 1 && !cut ? Math.min(4, k + 1) : k]);
          g.fillRect(x, y, 1, 1);
          j < h - 2 && ((g.fillStyle = css(C[0])), g.fillRect(x + (bend >= 0 ? -1 : 1), y, 1, 1));
        }
      }
      sc.textures.addCanvas(`${base}_${v}_${b}`, cv);
    }
  }
  return base;
}

// ── 매단 소품 그림 (terrfine과 같은 팔레트 · 같은 붙는 점) ──
const propPal = (p, pal) => ({ top: pal?.top ?? 0x7cc04a, rock: pal?.rock ?? 0x9a8a7a, acc: p.acc ?? pal?.accent ?? 0xffe060 });
const propArgs = (p, pal) => [p.k, p.s, p.v, propPal(p, pal), p.sc ?? 1, p.g ?? 0, p.ext ? { h: p.s, w: p.v } : null];
function propTex(sc, p, pal) {
  const PP = propPal(p, pal);
  const key = `rx_p_${p.k}_${p.s}_${p.v}_${PP.acc}_${PP.top}_${PP.rock}_${p.sc ?? 1}_${p.g ?? 0}`;
  if (sc.textures.exists(key)) return [key, sc.textures.get(key).customData];
  const D = paintProp(...propArgs(p, pal));
  const cv = document.createElement("canvas");
  cv.width = D.w, cv.height = D.h;
  const g = cv.getContext("2d"), img = g.createImageData(D.w, D.h);
  img.data.set(D.data);
  g.putImageData(img, 0, 0);
  const t = sc.textures.addCanvas(key, cv);
  t.customData = { ax: D.ax, ay: D.ay, w: D.w, h: D.h };
  return [key, t.customData];
}

function ensure(sc) {
  if (sc._react && sc._react.scene === sc && sc._react.alive) return sc._react;
  const S = { scene: sc, alive: !0, key: null, tufts: new Map(), cols: new Map(), imgs: [], swings: [], t: 0, gust: 0 };
  sc.events.once("shutdown", () => (S.alive = !1));
  // 공격 판정 칸이 풀을 벤다 · 맞힘이 매단 것을 민다
  S.cut = (x, y, w, h, set) => cut(S, x, y, w, h, set);
  S.poke = (x, y, f = 1) => poke(S, x, y, f);
  sc._react = S;
  hookWeapon(sc);
  return S;
}
function hookWeapon(sc) {
  const W = sc.player?.weapons, pr = W && Object.getPrototypeOf(W);
  if (!pr || pr.__rxHit || typeof pr.hitRect !== "function") return;
  pr.__rxHit = pr.hitRect;
  pr.hitRect = function (x, y, w, h, ...a) {
    try { this.p?.host?._react?.cut?.(x, y, w, h, a[0]); } catch (e) {} // a[0] = 이번 휘두르기에 맞은 것 집합
    return pr.__rxHit.call(this, x, y, w, h, ...a);
  };
}
function clear(S) {
  WATER.clear(S.water), (S.water = null);
  BREAKS.clear(S.brk), (S.brk = null);
  CRIT.clear(S.crit), (S.crit = null);
  WEATHER.clear(S.wx), (S.wx = null);
  for (const o of S.imgs) o.destroy();
  for (const q of S.swings) q.img?.destroy();
  S.imgs = [], S.swings = [], S.tufts.clear(), S.cols.clear(), (S.gk = "");
}
function build(S, sc, src) {
  clear(S);
  const z = src.z, pal = z?.reg?.pal;
  S.zid = z?.id, S.pal = pal, S.ox = src.ox;
  S.dens = GRASS[z?.id] ?? 0;
  S.wind = WIND[z?.id] ?? (S.dens ? 0.3 : 0.12);
  S.gtex = S.dens ? tuftTex(sc, z.id, pal) : null;
  S.water = WATER.build(sc, src.P, src.ox); // ⑤ 5-2 물
  S.brk = BREAKS.build(sc, z, src.ox); // ⑤ 5-3 부서지는 것
  S.crit = CRIT.build(sc, z); // ⑤ 5-4 생물
  S.wx = WEATHER.build(sc, z); // ⑤ 5-5 날씨 · 발자국 · 젖음
  sc._reactSnd = (n, v) => { try { R?.sound?.play?.(n, v); } catch (e) {} };
  // 그림은 뒤 스레드에서 (구역에 들어설 때 화면이 몇 초 멈추던 것 — 12/19). 다 되면 붙인다
  const key0 = (S.want = src.key), L = (src.P.props ?? []).filter(swingProp);
  askProps(L.map((p) => propArgs(p, pal)), () => S.alive && S.want === key0 && L.length && hang(S, sc, src, pal, L));
}
// 하나씩 나눠 붙인다 (한꺼번에 붙이면 50ms쯤 멈칫한다 — 12/20)
function hang(S, sc, src, pal, L, i = 0) {
  if (!S.alive || S.want !== src.key || !sc.sys?.isActive()) return;
  const p = L[i];
  if (p) {
    const [key, D] = propTex(sc, p, pal);
    const img = sc.add.image(0, 0, key).setOrigin(D.ax / D.w, D.ay / D.h).setDepth(2).setVisible(!1);
    // 추 길이: 매단 점에서 무게 중심까지 (그림 높이의 60%)
    const len = Math.max(16, D.h * 0.6);
    S.swings.push({ p, img, D, L: len, th: 0, w: 0, ph: hash(p.x, p.y) * 6.28, x: src.ox + p.x, y: p.y, k: p.k });
    i + 1 < L.length && setTimeout(() => hang(S, sc, src, pal, L, i + 1), 30);
  }
}

// 화면에 보이는 땅 윗면 (6px 칸마다 · 256px 띠로 기억)
function surfacesAt(S, sc, x, y0, y1) {
  const C = sc.collider;
  if (!C?.solidAtPx) return [];
  const out = [];
  for (let b = Math.floor(y0 / 256); b <= Math.floor(y1 / 256); b++) {
    const key = x + ":" + b;
    let L = S.cols.get(key);
    if (!L) {
      L = [];
      let prev = SOL(C, x, b * 256 - 2);
      for (let y = b * 256; y < b * 256 + 256; y += 2) {
        const s = SOL(C, x, y);
        if (s && !prev) {
          // 위 26px 비어 있고 하늘이 트였는지 (동굴 바닥 · 천장 밑은 빼기)
          let ok = !SOL(C, x, y - 14) && !SOL(C, x, y - 26);
          for (let k = 1; ok && k <= 6; k++) SOL(C, x, y - 26 - k * 30) && (ok = !1);
          // 비탈은 빼기 (양옆 6px 높이차)
          ok && (SOL(C, x - 6, y - 8) || SOL(C, x + 6, y - 8) || !SOL(C, x - 6, y + 6) || !SOL(C, x + 6, y + 6)) && (ok = !1);
          ok && L.push(y);
        }
        prev = s;
      }
      S.cols.set(key, L);
      S.cols.size > 6000 && S.cols.clear();
    }
    for (const y of L) y >= y0 && y <= y1 && out.push(y);
  }
  return out;
}

function tuftAt(S, x, y) {
  const id = x + ":" + y;
  let q = S.tufts.get(id);
  if (!q) {
    const r = hash(x, y);
    if (r > S.dens * 0.62) return null;
    q = { id, x: x + Math.round((hash(y, x) - 0.5) * 3), y, v: Math.floor(hash(x + 3, y) * 3), b: 0, w: 0, cut: 0, grow: 1, ph: r * 6.28 };
    S.tufts.set(id, q);
    S.tufts.size > 3000 && S.tufts.clear();
  }
  return q;
}
function cut(S, x, y, w, h, set) {
  S.brk && BREAKS.hit(S.brk, S.scene, x, y, w, h, S.scene.player?.facing ?? 0, set); // 부서지는 것은 설정과 상관없이
  CRIT.alarm(S.crit, x + w / 2, y + h / 2, 170); // 휘두르는 소리
  if (!S.dens || !reactOn()) return;
  const sc = S.scene;
  for (const q of S.vis ?? []) {
    if (q.cut > 0 || q.x < x || q.x > x + w || q.y - 10 > y + h || q.y < y) continue;
    q.cut = 20, q.grow = 0;
    SND.grassCut(q.x, q.y - 6); // 소리 5단계: 베임
    sc.fx?.burst?.("dust", q.x, q.y - 6, 3, S.pal?.top ?? 0x6aaf48);
  }
  // 칼바람이 매단 것도 민다
  poke(S, x + w / 2, y + h / 2, 0.6, w / 2 + 40);
}
function poke(S, x, y, f = 1, r = 90) {
  if (!reactOn()) return;
  CRIT.alarm(S.crit, x, y, 420); // 싸움 소리: 화면 안 생물이 놀람
  for (const q of S.swings) {
    const dx = q.x - x, dy = q.y + q.L - y, d = Math.hypot(dx, dy);
    if (d > r) continue;
    q.w += (dx >= 0 ? -1 : 1) * f * (1 - d / r) * (40 / q.L) * 2.2;
  }
  for (const q of S.vis ?? []) {
    const dx = q.x - x;
    Math.abs(dx) < r * 0.8 && Math.abs(q.y - y) < 60 && (q.w += Math.sign(dx || 1) * f * 9 * (1 - Math.abs(dx) / (r * 0.8)));
  }
}

export function update(sc, dt, src) {
  if (!R || !sc.player || !sc.world) return;
  const S = ensure(sc);
  if (!src) {
    S.key && (clear(S), (S.key = null));
    return;
  }
  if (S.key !== src.key) (build(S, sc, src), (S.key = src.key));
  const on = reactOn();
  dt = Math.min(0.05, dt);
  S.t += dt;
  const t = S.t, cam = sc.cameras.main, p = sc.player;
  const vx0 = cam.scrollX - 40, vx1 = cam.scrollX + cam.width / cam.zoom + 40, vy0 = cam.scrollY - 40, vy1 = cam.scrollY + cam.height / cam.zoom + 40;
  // 지나가는 몸: 주인공 + 화면 안 적
  const movers = [];
  !p.dead && movers.push({ x: p.cx, y: p.body.y, vx: p.body.vx ?? 0, w: 9 });
  for (const e of sc.enemies ?? []) if (!e.dead && e.cx > vx0 && e.cx < vx1 && movers.length < 12) movers.push({ x: e.cx, y: e.body.y, vx: e.body.vx ?? 0, w: Math.max(8, (e.body.w ?? 20) / 2) });
  const gw = S.wind;
  // ── 매단 것: 추 ──
  for (const q of S.swings) {
    const vis = q.x > vx0 - 80 && q.x < vx1 + 80 && q.y > vy0 - 200 && q.y < vy1 + 40;
    q.img.setVisible(vis);
    if (!vis) continue;
    if (on) {
      const w0 = Math.sqrt(900 / q.L);
      const tgt = gw * 0.05 * Math.sin(t * 1.3 + q.ph) + gw * 0.03 * Math.sin(t * 0.47 + q.ph * 2);
      let acc = -w0 * w0 * (q.th - tgt) - 1.1 * q.w;
      // 몸이 지나가면 아래쪽을 진행 방향으로
      for (const m of movers) if (Math.abs(m.x - q.x) < q.D.w / 2 + m.w && m.y > q.y && m.y - 40 < q.y + q.D.h) acc += -(m.vx / q.L) * 3.2;
      q.w += acc * dt;
      q.th = clamp(q.th + q.w * dt, -0.7, 0.7);
      Math.abs(q.w) > 1.2 && (q.k === "p_chain" || q.k === "p_cage" || q.k === "p_chand") && SND.creak(q.x, q.y + q.L * 0.5, Math.abs(q.w) / 3); // 쇠사슬 삐걱
    } else (q.th = 0), (q.w = 0);
    q.img.setPosition(q.x, q.y).setRotation(q.th);
    // 빛 흔들림 (natanim)
    const d = q.L / 0.6 * 0.78;
    q.p._sx = -d * Math.sin(q.th), q.p._sy = d * (Math.cos(q.th) - 1);
  }
  // ── 물 (5-2) ──
  S.water && WATER.update(S.water, sc, dt, on, sc._na?.lights);
  S.brk && BREAKS.update(S.brk, sc, dt);
  S.crit && CRIT.update(S.crit, sc, dt, on, S.water);
  S.wx && WEATHER.update(S.wx, sc, dt, on);
  // ── 긴 풀 ──
  let n = 0;
  const vis = (S.vis = []);
  if (on && S.dens) {
    // 화면에 드는 덤불 목록은 화면이 한 칸(7px · 세로 16px) 넘어갈 때만 다시 센다 (12/19)
    const x0 = Math.floor(vx0 / STEP) * STEP, yq = Math.floor(vy0 / 16) * 16, vk = x0 + ":" + yq + ":" + Math.round(vx1 - vx0);
    if (S.gk !== vk) {
      (S.gk = vk), (S.gl = []);
      for (let x = x0; x < vx1 + STEP; x += STEP) for (const y of surfacesAt(S, sc, x, yq, yq + (vy1 - vy0) + 16)) { const q = tuftAt(S, x, y); q && S.gl.push(q); }
    }
    for (const q of S.gl) {
      if (n >= MAX_TUFT) break;
      vis.push(q);
      // 바람: 구역 공용 값 + 지나가는 돌풍 물결
      const wave = Math.sin(t * 1.6 - q.x * 0.025 + q.ph * 0.3);
      let tgt = gw * (0.18 + 0.16 * wave);
      for (const m of movers) {
        const dx = q.x - m.x;
        if (Math.abs(dx) < m.w + 6 && Math.abs(m.y - q.y) < 10) {
          tgt = clamp((Math.abs(m.vx) > 20 ? Math.sign(m.vx) : Math.sign(dx || 1)) * (0.55 + Math.min(0.45, Math.abs(m.vx) / 300)), -1, 1);
          Math.abs(m.vx) > 40 && SND.grassRustle(q.x, q.y - 6, Math.abs(m.vx) / 200); // 소리 5단계: 풀 스침
        }
      }
      // 스프링 (4Hz · 두 번 되흔들림)
      q.w += (-630 * (q.b - tgt) - 11 * q.w) * dt;
      q.b = clamp(q.b + q.w * dt, -1, 1);
      if (q.cut > 0) (q.cut -= dt), q.cut <= 0 && (q.grow = 0.001);
      else if (q.grow < 1) q.grow = Math.min(1, q.grow + dt / 0.8);
      const img = S.imgs[n] ?? (S.imgs[n] = sc.add.image(0, 0, `${S.gtex}_0_0`).setOrigin(0.5, 1).setDepth(4));
      const bi = q.cut > 0 ? BENDS : clamp(Math.round(q.b * 3) + 3, 0, 6);
      img.setTexture(`${S.gtex}_${q.v}_${bi}`).setPosition(q.x, q.y + 1).setScale(1, q.cut > 0 ? 1 : Math.max(0.15, q.grow)).setVisible(!0);
      n++;
    }
  }
  for (let i = n; i < S.imgs.length; i++) S.imgs[i].visible && S.imgs[i].setVisible(!1);
}
