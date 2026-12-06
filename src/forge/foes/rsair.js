// ④ 그린스텝 보스 · 구름매 세이르 (그림 psair.js) — 품질 계획 6-3
//   방: 바닥 위에 떠 있는 작은 섬 셋 (왼 74px · 가운데 112px · 오른 74px). 단계가 넘어갈 때마다 섬 하나가 떨며 무너져 떨어진다
//       섬 위는 바닥을 쓰는 공격(돌풍 바람날)을 피하는 자리, 섬 밑은 깃털 비를 막는 지붕
//   1단계 (100~66%)
//     내리꽂기 : 방 위로 솟아 울부짖음(0.8) · 노린 자리에 깃털 그림자 → 날개를 접고 비스듬히 내리꽂음 → 땅에 부딪혀 1.1초 비틀(빈틈) — 피하기: 옆으로 빠지기
//     깃털 비  : 높이 멈춰 날개를 감음(0.8) → 깃털이 쏟아짐. 한 곳만 비어 있다 (그 자리에 깃털이 안 떨어짐) — 피하기: 빈자리 · 섬 밑
//     돌풍     : 방 끝에 내려 몸을 세움(0.9) → 바닥을 따라 바람날 셋 — 피하기: 바람날 뛰어넘기 · 섬 위
//     낚아채기 : 낮게 내려앉아 발을 내밂(0.8) → 내 높이로 방을 가로지르며 스침 — 피하기: 뛰기 · 높이를 바꾸기
//   2단계 (66~33%): 섬 하나가 떨어진다. 깃털 비가 두 번 이어지고 내리꽂기가 되돌아 한 번 더
//   3단계 (33% 아래): 섬이 하나만 남는다. 낚아채기 뒤에 바로 내리꽂기
//   무릎: 일정 피해마다 땅에 떨어져 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxSair } from "./psair.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_sair";
const IS_W = 92, IS_H = 10; // 섬 윗면 폭 · 디딜 두께
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const vn = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hs(i, 0, s) * (1 - u) + hs(i + 1, 0, s) * u; };

// ── 그림: 떠 있는 섬 (울퉁불퉁 깎인 붉은 사암 덩이 · 풀 덮인 윗면 · 늘어진 뿌리) ──
function islandTex(sc, k) {
  const key = `br_sairisle_${k}`;
  if (sc.textures.exists(key)) return key;
  const w = IS_W + 12, h = 72, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
  const ROCK = [0x1e0e0a, 0x3a1c12, 0x5a2c1a, 0x7a4026, 0x965434, 0xb06c44, 0xc88a5a];
  const GR = [0x0e1a08, 0x1e3410, 0x30501a, 0x467024, 0x5e8a30];
  const top = 6, cx = w / 2;
  const solid = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) {
    const u = (x - cx) / (IS_W / 2 + 4);
    if (Math.abs(u) > 1) continue;
    // 위는 거의 평평 (풀 · 흙 턱이 들쭉날쭉) · 아래는 거꾸로 선 뾰족한 덩이를 노이즈로 깎음
    // 양 끝 어깨는 둥글게 깎여 내려감 (반듯한 모서리 없음)
    const t0 = top + Math.round((vn(x * 0.3, k + 1) - 0.5) * 2.4 + Math.max(0, Math.abs(u) - 0.72) ** 1.5 * 26);
    // 밑면: 크고 작은 덩이 여럿이 매달린 모양 (큰 혹 · 중간 혹 · 잔 돌기)
    const lobes = 0.45 + 0.55 * vn(x * 0.07 + k * 3, k + 2) + 0.35 * (vn(x * 0.19, k + 5) - 0.5);
    const depth = (1 - u * u) ** 0.55 * 50 * lobes + (vn(x * 0.45, k + 3) - 0.5) * 9 + (hs(x >> 2, 13, k) > 0.82 ? 6 : 0);
    for (let y = t0; y < top + Math.max(6, depth); y++) solid[y * w + x] = 1;
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!solid[y * w + x]) continue;
      const up = !solid[(y - 1) * w + x], lf = !solid[y * w + x - 1], rt = !solid[y * w + x + 1], dn = y + 1 >= h || !solid[(y + 1) * w + x];
      // 층리: 가로 띠 · 아래로 갈수록 어둡게
      const band = Math.sin(y * 0.9 + vn(x * 0.1, k + 4) * 6) > 0.6 ? -1 : 0;
      let lv = 4 - Math.floor((y - top) / 14) + band + (hs(x, y, k) > 0.9 ? -1 : 0);
      lf ? (lv += 1) : rt || dn ? (lv -= 1) : 0;
      put(x, y, ROCK[Math.max(0, Math.min(6, lv))]);
      // 풀 윗면
      if (up) for (let t = 0; t < 3; t++) solid[(y + t) * w + x] && put(x, y + t, GR[4 - t - (hs(x, t, k) > 0.7 ? 1 : 0)]);
    }
  // 풀잎 · 꽃 몇 송이
  for (let x = 2; x < w - 2; x++) {
    let y = 0;
    while (y < h && !solid[y * w + x]) y++;
    if (y >= h) continue;
    hs(x, 7, k) > 0.55 && put(x, y - 1, GR[3]);
    hs(x, 8, k) > 0.8 && (put(x, y - 2, GR[4]), put(x + 1, y - 1, GR[2]));
    hs(x, 9, k) > 0.96 && put(x, y - 2, 0xe8d890);
  }
  // 늘어진 뿌리 (아래 끝에서)
  for (let x = 8; x < w - 8; x += 5 + Math.floor(hs(x, 10, k) * 7)) {
    let y = h - 1;
    while (y > 0 && !solid[y * w + x]) y--;
    const l = 3 + Math.floor(hs(x, 11, k) * 9);
    for (let t = 1; t <= l; t++) put(x + (t > l / 2 && hs(x, 12, k) > 0.5 ? 1 : 0), y + t, t === l ? GR[1] : 0x3a2414);
  }
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x0c0604);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}

function isles(sc, S) {
  if (S.isles) return S.isles;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.isles = [[0.2, 74], [0.5, 112], [0.8, 74]].map(([u, y], i) => ({ x: b.x0 + W * u, y, st: "up", t: 0, dy: 0, spr: sc.add.image(0, 0, islandTex(sc, i)).setOrigin(0.5, 0).setDepth(9) }));
  return S.isles;
}
// 섬 무너뜨리기: 1초 떨다가 떨어진다 (그 위에 선 사람은 같이 떨어진다 — 바닥까지라 위험하지 않다)
function drop(sc, S, q) {
  if (q.st !== "up") return;
  q.st = "shake", q.t = 1.1;
  const b = S.rm.b, ox = S.ox ?? 0;
  sc.fx.burst("dust", ox + q.x, b.y - q.y + 4, 8, 0xb06c44);
}

const BOSS = {
  id: ID,
  name: "구름매 세이르",
  phases: [0.66, 0.33],
  spawnIn: 220,
  hp: 11,
  tick(sc, S) {
    const W = sc.world, b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    for (const q of isles(sc, S)) {
      if (q.st === "shake") {
        q.t -= dt;
        Math.random() < 0.3 && sc.fx.burst("chunk", ox + q.x + (Math.random() - 0.5) * IS_W, b.y - q.y + 10, 1, 0x7a4026);
        q.t <= 0 && ((q.st = "fall"), (q.v = 0), sc.cameras.main.shake(200, 0.006), sc.fx.burst("chunk", ox + q.x, b.y - q.y + 8, 10, 0x965434));
      } else if (q.st === "fall") {
        q.v += 900 * dt, q.dy += q.v * dt;
        if (q.dy > q.y + 10) (q.st = "gone"), sc.fx.burst("chunk", ox + q.x, b.y - 6, 14, 0x965434), sc.fx.burst("dust", ox + q.x, b.y - 4, 16, 0xc88a5a), sc.cameras.main.shake(240, 0.008);
      }
      const sh = q.st === "shake" ? (Math.random() - 0.5) * 3 : 0;
      q.spr.setVisible(q.st !== "gone").setPosition(Math.round(ox + q.x + sh), b.y - q.y - 6 + q.dy).setAlpha(q.st === "fall" ? Math.max(0, 1 - q.dy / (q.y + 10)) : 1);
      (q.st === "up" || q.st === "shake") && W && (W.dyn ??= []).push({ on: 1, x0: gx + q.x - IS_W / 2, x1: gx + q.x + IS_W / 2, y0: b.y - q.y, y1: b.y - q.y + IS_H });
    }
    sc._bossPlats = S.isles.map((q) => ({ x: ox + q.x, w: IS_W, y: b.y - q.y, on: q.st === "up", st: q.st }));
  },
  // 단계마다 섬 하나 (보스에게서 먼 쪽 바깥 섬부터, 마지막엔 가운데만 남김)
  phase(sc, e, n, S) {
    const qs = isles(sc, S).filter((q) => q.st === "up" && q !== S.isles[1]);
    const ox = S.ox ?? 0;
    qs.sort((a, c) => Math.abs(ox + c.x - e.cx) - Math.abs(ox + a.x - e.cx));
    qs[0] && drop(sc, S, qs[0]);
  },
  intro(sc, e) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    for (const q of S.isles ?? []) q.spr.destroy();
    S.isles = null;
    sc._bossPlats = null;
  },
};
BOSS_OF.g0_m1 = BOSS;

register(ID, {
  ...pxSair,
  speed: 150, sight: 900, heavy: 1, flying: 1,
  *brain(e, A) {
    const M = e.fz.mem, host = e.host, B = e.body;
    const S = () => room(e);
    const P = () => phase(e);
    const T = (t) => Math.max(0.65, P() >= 2 ? t * 0.88 : t);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const rb = () => { const s = S(); if (!s) return { x0: e.cx - 400, x1: e.cx + 400, y: B.y + 100 }; const ox = s.ox ?? 0; return { x0: ox + s.rm.b.x0, x1: ox + s.rm.b.x1, y: s.rm.b.y }; };
    const bx = (x, m = 40) => { const r = rb(); return Math.max(r.x0 + m, Math.min(r.x1 - m, x)); };
    // 날아서 목표점까지 (도착하거나 시간이 다하면 끝)
    function* flyTo(x, y, sp, maxT = 2, anim = "fly") {
      A.play(anim);
      for (let t = 0; t < maxT; t += DT) {
        const dx = x - e.cx, dy = y - B.y, d = Math.hypot(dx, dy);
        if (d < 10) break;
        B.vx = (dx / d) * sp, B.vy = (dy / d) * sp;
        Math.abs(dx) > 6 && (e.facing = dx > 0 ? 1 : -1);
        yield 0;
      }
      B.vx *= 0.3, B.vy *= 0.3;
    }
    function* hover(t, anim = "idle") {
      A.play(anim);
      for (let k = 0; k < t; k += DT) (A.stop(0.15), (B.vy = Math.sin(k * 5) * 12), yield 0);
    }
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.7), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 내리꽂기 ──
    function* dive(o = {}) {
      M.used.push(o.again ? "dive2" : "dive");
      const r = rb();
      if (!o.again) yield* flyTo(bx(e.cx - Math.sign(A.dx || 1) * 60), r.y - 190, 260, 1.2);
      A.face();
      const tl = o.again ? 0.7 : T(0.8);
      A.tele(tl);
      A.sound("bossRoar", 0.4);
      A.once("diveW");
      const tx = bx(A.p.cx);
      warn(tx, 110, 0, tl + 0.9);
      for (let t = 0; t < tl; t += DT) (A.stop(0.2), yield 0);
      // 접고 내리꽂음: 노린 자리까지 일직선
      A.play("dive");
      A.sound("dash", 0.9);
      const sx = e.cx, sy = B.y, gy = r.y - 4, dist = Math.hypot(tx - sx, gy - sy), sp = 620, ft = dist / sp;
      let hit = !1;
      for (let t = 0; t < ft + 0.3; t += DT) {
        B.vx = ((tx - sx) / dist) * sp, B.vy = ((gy - sy) / dist) * sp;
        e.facing = tx >= sx ? 1 : -1;
        !hit && e.playerInRect(e.cx - 26, B.y - 40, 52, 44) && ((hit = !0), e.hit(1.8, !0, void 0, void 0, 1.4));
        if (B.y >= gy - 2 || B.onGround) break;
        yield 0;
      }
      // 땅에 부딪힘: 비틀 (빈틈)
      B.vx = 0, B.vy = 0;
      A.shake(5), A.sound("thud", 1);
      A.burst("dust", 0, -2, 14, 0xc8aa80), A.burst("chunk", 0, -4, 6, 0x7a4026);
      A.play("kneel");
      yield P() >= 1 ? 1.2 : 1.6;
      A.once("pull");
      yield* flyTo(e.cx - e.facing * 40, r.y - 110, 220, 0.6, "fly");
    }
    // ── 깃털 비 ──
    function* feathers() {
      M.used.push("feather");
      const r = rb();
      yield* flyTo(bx(A.p.cx + (Math.random() - 0.5) * 80, 120), r.y - 130, 240, 1.2); // 화면 안 (카메라 위 끝 아래)
      A.face();
      const tl = T(0.8);
      A.tele(tl);
      A.sound("growl", 0.6);
      A.once("featherW");
      // 빈자리: 구름이 갈라져 빛이 한 줄기 내림 (예고와 함께 보임)
      const gap = bx(A.p.cx + (Math.random() < 0.5 ? -1 : 1) * (50 + Math.random() * 90), 60), n = 15, x0 = Math.max(r.x0 + 20, A.p.cx - 300), x1 = Math.min(r.x1 - 20, A.p.cx + 300);
      host._bossSafe = { x: gap, t1: host.time.now / 1000 + tl + 1.4 };
      const beam = host.add.image(gap, r.y - 120, "vx_glow").setBlendMode(1).setTint(0xfff2c8).setDepth(8).setScale(0.5, 5).setAlpha(0);
      host.tweens.add({ targets: beam, alpha: 0.42, duration: 260, yoyo: !0, hold: (tl + 0.9) * 1000, onComplete: () => beam.destroy() });
      e.fz.temp.push(beam);
      for (let t = 0; t < tl; t += DT) (A.stop(0.2), Math.random() < 0.15 && host.fx.burst("rise", gap + (Math.random() - 0.5) * 30, r.y - 10, 1, 0xfff2c8), yield 0);
      A.once("feather");
      A.sound("rattle", 0.8);
      // 깃털: 내 둘레 600px를 덮고, 빛이 내린 한 칸만 빈다
      for (let k = 0; k < n; k++) {
        const x = x0 + ((x1 - x0) * (k + 0.5)) / n;
        if (Math.abs(x - gap) < 46) continue; // 빈자리 폭 ≈ 92px (몸 하나 반)
        const sx = e.cx + (Math.random() - 0.5) * 40, sy = B.y - 10, T0 = 0.9 + Math.random() * 0.25, g = 300;
        A.shoot({ sprite: "p_arrow", speed: 0, gravity: g, life: T0 + 0.05, radius: 5 }, sx, sy, 0, 2.4, {
          opts: { vx: (x - sx) / T0, vy: (r.y - 6 - sy - 0.5 * g * T0 * T0) / T0, scale: 1.2, tint: 0x8894a4, onDone: (pr) => host.fx.burst("dust", pr.x, pr.y, 2, 0xb0b8c4) },
        });
      }
      yield 1.1;
    }
    // ── 돌풍 ──
    function* gust() {
      M.used.push("gust");
      const r = rb(), side = A.p.cx > (r.x0 + r.x1) / 2 ? -1 : 1, x = side < 0 ? r.x0 + 70 : r.x1 - 70;
      yield* flyTo(x, r.y - 40, 300, 1.5);
      A.face();
      const tl = T(0.9);
      A.tele(tl);
      A.sound("growl", 0.7);
      A.once("gustW");
      for (let t = 0; t < tl; t += DT) (A.stop(0.2), yield 0);
      A.play("gust");
      A.sound("swing", 1);
      const dir = e.facing, nb = P() >= 1 ? 4 : 3;
      for (let k = 0; k < nb; k++) {
        // 바람날: 바닥을 따라 미끄러짐 (높이 22)
        A.shoot({ sprite: "p_arrow", speed: 0, gravity: 0, life: 2.4, radius: 7 }, e.cx + dir * 40, r.y - 8, dir > 0 ? 0 : Math.PI, 1.6, { opts: { vx: dir * 380, vy: 0, scale: 1.8, tint: 0xd8e4f0 } });
        // 바람 (그림만: 밀면 날이 천천히 따라붙어 넘을 수 없다) · 날 사이 0.85초 (한 번 뛰어 넘고 내려설 시간)
        for (let t = 0; t < 0.85; t += DT) {
          Math.random() < 0.4 && host.fx.burst("rise", e.cx + dir * (60 + Math.random() * 300), r.y - 10 - Math.random() * 60, 1, 0xe8f0f8);
          A.stop(0.2);
          yield 0;
        }
      }
      yield 0.4;
    }
    // ── 낚아채기 ──
    function* grab() {
      M.used.push("grab");
      const r = rb(), side = A.p.cx > (r.x0 + r.x1) / 2 ? -1 : 1, sx = side < 0 ? r.x0 + 50 : r.x1 - 50;
      const hy = Math.min(r.y - 6, A.p.body.y - 4); // 지금 내 높이
      yield* flyTo(sx, hy, 320, 1.6);
      A.face();
      const tl = T(0.8);
      A.tele(tl);
      A.sound("snort", 0.6);
      A.once("grabW");
      const ly = Math.min(r.y - 6, A.p.body.y - 4);
      for (let t = 0; t < tl; t += DT) (A.stop(0.2), (B.vy = (ly - B.y) * 4), yield 0);
      A.play("grab");
      A.sound("dash", 0.9);
      const dir = e.facing;
      let hit = !1;
      for (let t = 0; t < 2.2; t += DT) {
        B.vx = dir * 520, B.vy = (ly - B.y) * 6;
        !hit && e.playerInRect(e.cx - 28, B.y - 34, 56, 34) && ((hit = !0), e.hit(2.2, !0, void 0, void 0, 1.6), A.play("carry"));
        if ((dir > 0 && e.cx > r.x1 - 50) || (dir < 0 && e.cx < r.x0 + 50)) break;
        yield 0;
      }
      B.vx *= 0.2;
      yield* flyTo(e.cx - dir * 60, r.y - 120, 240, 0.7);
    }
    cool(e, "dive", 0.5, 1), cool(e, "feather", 2, 3), cool(e, "gust", 4, 5), cool(e, "grab", 3, 4);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      e.aggro = !0;
      const k3 = P() >= 2 ? 0.8 : 1;
      const pick = (() => {
        const opt = [];
        ready(e, "dive") && opt.push(["dive", 2.4]);
        ready(e, "feather") && opt.push(["feather", 1.8]);
        ready(e, "gust") && opt.push(["gust", 1.2]);
        ready(e, "grab") && opt.push(["grab", 1.5]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      if (pick === "dive") {
        yield* dive();
        if (P() >= 1) yield* dive({ again: 1 });
        cool(e, "dive", 4.5 * k3, 6 * k3);
      } else if (pick === "feather") {
        yield* feathers();
        if (P() >= 1) yield* feathers();
        cool(e, "feather", 6 * k3, 8 * k3);
      } else if (pick === "gust") (yield* gust(), cool(e, "gust", 8 * k3, 10 * k3));
      else if (pick === "grab") {
        yield* grab();
        if (P() >= 2) yield* dive();
        cool(e, "grab", 6 * k3, 8 * k3);
      } else {
        // 쉬는 동안: 낮게 떠서 내 근처를 맴돈다 (칠 수 있는 높이)
        const r = rb(), tx = bx(A.p.cx + (e.cx < A.p.cx ? -90 : 90));
        A.face();
        yield* flyTo(tx, r.y - 12, 300, 1.2, "fly");
        yield* hover(P() >= 2 ? 0.6 : 0.9);
        continue;
      }
      // 공격 뒤: 낮게 내려와 숨을 고른다 (칠 수 있는 빈틈)
      yield* flyTo(e.cx, rb().y - 12, 320, 0.8, "glide");
      yield* hover(P() >= 2 ? 0.7 : 1.0);
    }
  },
});
