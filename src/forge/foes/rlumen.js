// ④ 글래스블룸 보스 · 빛먹는 나방 루멘 (그림 plumen.js) — 품질 계획 6-3
//   방: 유리 온실. 바닥에 빛꽃 봉오리 셋(단계마다 하나씩 줄어듦: 3 → 2 → 1)
//   루멘은 높이 떠 있어 거의 안 다침. 봉오리를 치면 꽃이 열려 빛이 켜지고 → 루멘이 날아와 내려앉아 빛을 빪(4초, 1.4배로 아픔)
//   다 빨면 몸에 모은 빛을 터뜨림(1.0 · 둘레 120px 표시) → 날아오름 · 꽃은 시들었다 9초 뒤 다시 봉오리
//   공격 (떠서)
//     가루      : 날개를 높이 들고 떪(0.7) → 내 위에서 날개를 털어 가루 기둥(표시 100px · 0.9 뒤) — 2단계 기둥 둘
//     날개 베기 : 방 끝으로 가 날개를 젖힘(0.7) → 낮게 휘어 내려오며 훑음. 가장 낮은 자리(표시 130px)만 맞음
//     빛 빨기   : 대롱 입을 뻗음(0.6) → 1.8초 동안 나를 끌어당김 → 둘레 120px 빛 터짐 (표시 밖으로 버팀)
//   쉬는 동안: 낮게 내려와 맴돎 (칠 수 있지만 0.5배) · 1초 안에 네 대 맞으면 날개로 쳐냄(0.35 · 둘레 110px)
import { register } from "./core.js";
import { pxLumen, pxBloom } from "./plumen.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_lumen", BUD = "gb_lumenbud";
const SPOTS = [[0.2, 0.5, 0.8], [0.3, 0.7], [0.5]];
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const px = (d, w, x, y, col, a = 255) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y * w * 4 >= d.length) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = a; };
// 열린 빛꽃 (봉오리가 깨지면 그 자리에 놓음) · 시든 꽃
function openTex(sc, dead) {
  const key = dead ? "br_lumenwilt" : "br_lumenopen";
  if (sc.textures.exists(key)) return key;
  const w = 40, h = 64, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const ST = dead ? [0x1a1a10, 0x2c2a1a, 0x3e3a24] : [0x0e2014, 0x22462a, 0x3c7044];
  for (let y = 24; y < h; y++) { const x = 20 + Math.round(Math.sin(y * 0.15) * (dead ? 2 : 0.6) + (dead ? (64 - y) * 0.12 : 0)); px(d, w, x - 1, y, ST[0]), px(d, w, x, y, ST[2]), px(d, w, x + 1, y, ST[1]); }
  const cx = dead ? 26 : 20, cy = dead ? 30 : 22;
  const P = dead ? [0x2a2418, 0x4a4030, 0x6a5c44] : [0x426a6c, 0x7aaca6, 0xd8f4ec];
  for (let k = 0; k < (dead ? 4 : 6); k++) {
    const a = dead ? 0.6 + k * 0.5 : -Math.PI / 2 + (k - 2.5) * 0.55;
    for (let r = 2; r < (dead ? 9 : 14); r += 0.5) for (let t = -1.5; t <= 1.5; t += 0.5) px(d, w, cx + Math.cos(a) * r - Math.sin(a) * t * (1 - r / 16), cy + Math.sin(a) * r + Math.cos(a) * t * (1 - r / 16), P[r < 5 ? 2 : r < 10 ? 1 : 0]);
  }
  if (!dead) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) x * x + y * y <= 9 && px(d, w, cx + x, cy + y, x * x + y * y < 3 ? 0xfffac8 : 0xe8d65c);
  // 바깥 선
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] > 0 && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) px(d, w, x, y, 0x060504);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
// 봉오리 맺기 (단계 n)
function plant(sc, S, n) {
  const b = S.rm.b, ox = S.ox ?? 0, W = b.x1 - b.x0;
  for (const f of S.blooms ?? []) (f.bud && !f.bud.dead && f.bud.remove?.(), f.spr?.destroy(), f.glow?.destroy());
  S.blooms = SPOTS[Math.min(n, SPOTS.length - 1)].map((u) => ({ x: b.x0 + W * u, st: "bud", t: 0, bud: null, spr: null, glow: null }));
  for (const f of S.blooms) sprout(sc, S, f);
}
function sprout(sc, S, f) {
  const b = S.rm.b, ox = S.ox ?? 0;
  f.spr?.destroy(), f.glow?.destroy(), (f.spr = f.glow = null);
  const k = sc.spawnEnemy(BUD, Math.round(ox + f.x), b.y - 2, { summoned: !0, noGold: !0, force: !0 });
  k && ((k.maxHp = k.hp = Math.max(1, Math.round(k.maxHp * 0.3))), (f.bud = k));
  f.st = "bud";
  sc.fx.burst("rise", ox + f.x, b.y - 10, 6, 0x5a8a88);
}
const BOSS = {
  id: ID,
  name: "빛먹는 나방 루멘",
  phases: [0.66, 0.33],
  spawnIn: 220,
  hp: 7.5,
  atk: 4.2,
  tick(sc, S) {
    const e = S.boss, b = S.rm.b, ox = S.ox ?? 0;
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    if (!S.blooms && e) plant(sc, S, 0);
    for (const f of S.blooms ?? []) {
      const x = ox + f.x;
      if (f.st === "bud" && f.bud) {
        f.bud.body.vx = 0;
        if (f.bud.dead) {
          // 봉오리가 열림: 빛이 켜짐
          f.bud = null, f.st = "lit", f.t = 12;
          f.spr = sc.add.image(x, b.y + 1, openTex(sc, 0)).setOrigin(0.5, 1).setDepth(8.8).setScale(1.3);
          f.glow = sc.add.circle(x, b.y - 52, 26, 0xfff0a0, 0.25).setDepth(8.7).setBlendMode?.(1);
          sc.fx.burst("glow", x, b.y - 50, 12, 0xfff0a0);
        }
      } else if (f.st === "lit") {
        f.t -= dt;
        f.glow && f.glow.setAlpha(0.18 + Math.sin(sc.time.now / 160) * 0.07);
        if (f.t <= 0) wilt(sc, S, f);
      } else if (f.st === "wilt") {
        f.t -= dt;
        if (f.t <= 0) sprout(sc, S, f);
      }
    }
    sc._bossKnots = (S.blooms ?? []).filter((f) => f.st === "bud" && f.bud && !f.bud.dead && !(e?.fz?.mem.feed)).map((f) => ({ x: f.bud.cx, y: f.bud.body.y, e: f.bud }));
  },
  phase(sc, e, n, S) {
    // 새 단계: 꽃 하나가 시들어 사라지고 남은 꽃이 다시 봉오리로
    plant(sc, S, n);
    e.fz && (e.fz.sfx = n >= 2 ? "_c2" : "_c1");
    sc.cameras.main.shake(300, 0.005);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
    e.body.y = S.rm.b.y - 150;
  },
  teardown(sc, S) {
    for (const f of S.blooms ?? []) (f.bud && !f.bud.dead && f.bud.remove?.(), f.spr?.destroy(), f.glow?.destroy());
    S.blooms = null;
    sc._bossKnots = null;
  },
};
function wilt(sc, S, f) {
  f.st = "wilt", f.t = 9;
  f.glow?.destroy(), (f.glow = null);
  f.spr?.setTexture(openTex(sc, 1));
}
BOSS_OF.g0_m2 = BOSS;

register(BUD, {
  ...pxBloom,
  speed: 0, sight: 0, heavy: 1,
  *brain(e, A) {
    for (;;) (A.play("idle"), (e.body.vx = 0), yield 0.2);
  },
});

register(ID, {
  ...pxLumen,
  speed: 150, sight: 900, heavy: 1, flying: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    // 연타 반격: 낮게 쉬는 동안 1초 안에 네 대 맞으면 날개로 쳐냄
    if (M?.low) { const n = e.host.time.now / 1000; M.hits = (M.hits ?? []).filter((t) => n - t < 1.0); M.hits.push(n); M.hits.length >= 3 && (M.punish = 1); }
    return M?.feed ? dmg * 1.4 : M?.low ? dmg * 0.5 : dmg * 0.2;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host, B = e.body;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const rb = () => { const s = S(); if (!s) return { x0: e.cx - 400, x1: e.cx + 400, y: B.y + 150 }; const ox = s.ox ?? 0; return { x0: ox + s.rm.b.x0, x1: ox + s.rm.b.x1, y: s.rm.b.y }; };
    const bx = (x, m = 50) => { const r = rb(); return Math.max(r.x0 + m, Math.min(r.x1 - m, x)); };
    const HIGH = () => rb().y - 170;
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
      for (let k = 0; k < t; k += DT) {
        if (M.punish) { M.punish = 0, M.hits = []; yield* flap(); return; }
        (A.stop(0.15), (B.vy = Math.sin(k * 5) * 12), yield 0);
      }
    }
    // ── 날개 쳐내기: 연타 반격 (예고 0.35 · 둘레 110px) ──
    function* flap() {
      M.used.push("flap");
      A.stop(1), A.tele(0.35), A.sound("flap", 0.9), A.play("slashW");
      warn(e.cx, 220, 0, 0.5);
      for (let t = 0; t < 0.35; t += DT) (A.stop(0.2), yield 0);
      A.once("slash"), A.sound("swing", 1), A.shake(3);
      e.playerInRect(e.cx - 110, B.y - 90, 220, 110) && e.hit(1.0, !0, void 0, void 0, 1.6);
      yield 0.4;
    }
    const litBloom = () => { const s = S(); if (!s) return null; const ox = s.ox ?? 0; return (s.blooms ?? []).filter((f) => f.st === "lit").map((f) => ({ f, x: ox + f.x })).sort((a, c) => Math.abs(a.x - e.cx) - Math.abs(c.x - e.cx))[0] ?? null; };
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.5), A.shake(2);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 빛꽃에 내려앉아 빪 ──
    function* feed(L) {
      M.used.push("feed");
      const gy = rb().y;
      yield* flyTo(L.x - 30, gy - 40, 300, 1.6, "fly");
      A.sound("flap", 0.6);
      e.facing = 1;
      yield* flyTo(L.x - 30, gy - 2, 200, 0.6, "land");
      M.feed = 1;
      A.play("feed");
      const T = P() >= 2 ? 3.2 : 4;
      for (let t = 0; t < T; t += DT) {
        A.stop(1), (B.vy = Math.max(0, B.vy));
        Math.random() < 0.12 && host.fx.burst("glow", L.x + (Math.random() - 0.5) * 20, gy - 50, 1, 0xfff0a0);
        if (L.f.st !== "lit") break;
        yield 0;
      }
      L.f.st === "lit" && wilt(host, S(), L.f);
      // 모은 빛을 터뜨림
      A.tele(1.0);
      warn(e.cx, 240, 0, 1.25);
      A.sound("rattle", 0.6);
      for (let t = 0; t < 1.0; t += DT) (A.stop(1), yield 0);
      M.feed = 0;
      A.once("burst");
      A.sound("bell", 0.8), A.shake(5);
      host.cameras.main.flash(120, 255, 240, 180);
      host.fx.burst("glow", e.cx, B.y - 30, 24, 0xfff0a0);
      const p = A.p;
      !p.dead && Math.abs(p.cx - e.cx) < 120 && Math.abs(p.body.y - B.y) < 110 && e.hit(0.7, !0, void 0, void 0, 1.2);
      yield 0.3;
      yield* flyTo(e.cx, HIGH(), 260, 1, "fly");
    }
    // ── 가루 ──
    function* dust() {
      M.used.push("dust");
      yield* flyTo(bx(A.p.cx), HIGH(), 280, 1.3);
      A.face();
      const tl = 0.7, gy = rb().y, xs = [bx(A.p.cx)];
      P() >= 1 && xs.push(bx(A.p.cx + (A.p.cx < e.cx ? -1 : 1) * 230)); // 두 기둥 사이에 설 자리
      A.tele(tl);
      A.sound("flap", 0.7);
      A.once("dustW");
      for (const x of xs) warn(x, 100, 0, tl + 0.9);
      for (let t = 0; t < tl; t += DT) (A.stop(0.2), yield 0);
      A.once("dust");
      A.sound("swing", 0.6);
      for (const x of xs) for (let k = 0; k < 10; k++) host.fx.burst("dust", x + (Math.random() - 0.5) * 80, gy - 20 - Math.random() * 120, 1, 0xc4bca8);
      yield 0.2;
      let hit = !1;
      for (let t = 0; t < 0.6; t += DT) {
        for (const x of xs) if (!hit && !A.p.dead && Math.abs(A.p.cx - x) < 40) (hit = !0), e.hit(0.9, !1, void 0, void 0, 0.3);
        t % 0.15 < DT && xs.forEach((x) => host.fx.burst("dust", x + (Math.random() - 0.5) * 90, gy - 6, 2, 0xa49c8a));
        A.stop(0.2);
        yield 0;
      }
      yield 0.3;
    }
    // ── 날개 베기: 낮게 휘어 내려오며 훑음 ──
    function* slash() {
      M.used.push("slash");
      const r = rb(), side = A.p.cx < (r.x0 + r.x1) / 2 ? 1 : -1, sx = side > 0 ? r.x1 - 60 : r.x0 + 60;
      yield* flyTo(sx, r.y - 150, 320, 1.6);
      e.facing = -side;
      const tl = 0.7, lowX = bx(A.p.cx, 90);
      A.tele(tl);
      A.sound("bossRoar", 0.35);
      A.once("slashW");
      warn(lowX, 130, 0, tl + 1.2);
      for (let t = 0; t < tl; t += DT) (A.stop(0.2), yield 0);
      A.play("slash");
      A.sound("dash", 0.9);
      // 처음 → 가장 낮은 자리 → 반대쪽 위 (포물선)
      const ex = side > 0 ? r.x0 + 60 : r.x1 - 60, T = 1.1, x0 = e.cx, y0 = B.y;
      let hit = !1;
      for (let t = 0; t < T; t += DT) {
        const u = t / T, x = x0 + (ex - x0) * u, lowU = (lowX - x0) / (ex - x0), dU = u - lowU;
        const y = r.y - 18 + (dU < 0 ? (dU / Math.max(0.1, lowU)) ** 2 * (y0 - (r.y - 18)) : (dU / Math.max(0.1, 1 - lowU)) ** 2 * 140);
        B.vx = (x - e.cx) / DT, B.vy = (y - B.y) / DT;
        !hit && Math.abs(e.cx - lowX) < 70 && Math.abs(A.p.cx - lowX) < 60 && e.playerInRect(e.cx - 40, B.y - 40, 80, 46) && ((hit = !0), e.hit(1.3, !0, void 0, void 0, 1.2));
        yield 0;
      }
      B.vx *= 0.2, B.vy = 0;
      yield 0.3;
    }
    // ── 빛 빨기: 끌어당김 → 빛 터짐 ──
    function* suck() {
      M.used.push("suck");
      const r = rb();
      yield* flyTo(bx(A.p.cx + (A.p.cx < e.cx ? 1 : -1) * 160), r.y - 90, 280, 1.4);
      A.face();
      A.tele(0.6);
      A.sound("growl", 0.5);
      A.once("suckW");
      for (let t = 0; t < 0.6; t += DT) (A.stop(0.2), yield 0);
      A.play("suck");
      const T = 1.8;
      warn(e.cx, 240, 0, T + 0.15);
      for (let t = 0; t < T; t += DT) {
        const p = A.p;
        !p.dead && Math.abs(p.cx - e.cx) < 360 && (p.body.x += Math.sign(e.cx - p.cx) * 85 * DT);
        Math.random() < 0.3 && host.fx.burst("glow", e.cx + (Math.random() - 0.5) * 300, B.y - Math.random() * 100, 1, 0xfff0a0);
        A.stop(0.2);
        yield 0;
      }
      A.once("burst");
      A.sound("bell", 0.7), A.shake(4);
      host.fx.burst("glow", e.cx, B.y, 20, 0xfff0a0);
      const p = A.p;
      !p.dead && Math.abs(p.cx - e.cx) < 120 && Math.abs(p.body.y - B.y) < 140 && e.hit(1.2, !0, void 0, void 0, 1.2);
      yield 0.4;
    }
    cool(e, "dust", 0.5, 1), cool(e, "slash", 2, 3), cool(e, "suck", 4, 5);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      e.aggro = !0;
      M.low = 0;
      const L = litBloom();
      if (L) { yield* feed(L); yield* hover(0.4); continue; }
      const k = P() >= 2 ? 0.8 : 1;
      const pick = (() => {
        const opt = [];
        ready(e, "dust") && opt.push(["dust", 2.2]);
        ready(e, "slash") && opt.push(["slash", 2]);
        ready(e, "suck") && opt.push(["suck", 1.4]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      if (pick === "dust") (yield* dust(), cool(e, "dust", 4 * k, 5.5 * k));
      else if (pick === "slash") (yield* slash(), P() >= 1 && !litBloom() && (yield* slash()), cool(e, "slash", 5 * k, 7 * k));
      else if (pick === "suck") (yield* suck(), cool(e, "suck", 8 * k, 10 * k));
      else {
        // 쉬는 동안: 낮게 내려와 맴돎
        const r = rb();
        M.low = 1;
        yield* flyTo(bx(A.p.cx + (e.cx < A.p.cx ? -110 : 110)), r.y - 40, 260, 1.2, "fly");
        yield* hover(P() >= 2 ? 0.6 : 0.9);
        continue;
      }
      M.low = 1;
      yield* flyTo(e.cx, rb().y - 50, 280, 0.8, "glide");
      yield* hover(P() >= 2 ? 0.6 : 0.9);
    }
  },
});
