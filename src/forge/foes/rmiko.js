// ④ 스포어캡 보스 · 포자 군주 미코 (그림 pmiko.js) — 품질 계획 6-3
//   방: 버섯 숲 공터. 바닥에 튀는 버섯 갓 둘(밟으면 높이 튀어 오름) · 바람이 8초마다 방향을 바꿔 붊
//   공격
//     갓 찍기  : 몸을 젖혀 갓을 듦(0.9, 몸 앞 190px 표시 — 붙어 있어도 맞음) → 갓 끝으로 내리침 · 1초 박힘(1.3배로 아픔)
//     포자 구름: 갓을 부풀림(0.8) → 포자 구름 셋이 떠서 바람을 따라 흘러감(6초) — 닿아 있으면 조금씩 아픔
//     균사 손  : 두 손을 땅에 박음(0.8) → 내 발밑에 차례로 균사 손이 솟음(셋 · 2단계 넷, 자리 표시 0.8 · 0.55초 간격)
//   2단계 (50%): 바람이 세짐 · 찍은 자리 양옆에서 포자가 터짐(0.7 표시)
import { register } from "./core.js";
import { pxMiko } from "./pmiko.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_miko";
const PAD_U = [0.24, 0.76], PAD_W = 70, PAD_H = 34;
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const px = (d, w, x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y * w * 4 >= d.length) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
// 튀는 버섯: 납작한 탄력 갓 + 짧은 대 (sq 눌림)
function padTex(sc, sq) {
  const key = `br_mikopad_${sq}`;
  if (sc.textures.exists(key)) return key;
  const w = PAD_W + 8, h = PAD_H + 6, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const C = [0x1a2410, 0x2c3c1a, 0x405626, 0x587234, 0x709044, 0x8cac58, 0xaac874];
  const ST = [0x2a261e, 0x4a4436, 0x6a6250, 0x8a8068];
  const cy = 10 + sq * 4, ry = 9 - sq * 3, rx = w / 2 - 3 + sq * 2;
  for (let y = cy + 4; y < h; y++) for (let x = w / 2 - 8; x < w / 2 + 8; x++) px(d, w, x, y, ST[Math.min(3, Math.max(0, 3 - Math.floor(((x - w / 2 + 8) / 16) * 3)))]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x - w / 2) / rx, dy = (y - cy) / ry;
    if (dx * dx + dy * dy > 1 || y > cy + 5) continue;
    let l = Math.round(5 - (dx * dx + dy * dy) * 2.5 - (dx > 0.3 ? 1 : 0) + (dy < -0.5 ? 1 : 0));
    hs(x, y, 4) > 0.93 && (l -= 1);
    px(d, w, x, y, C[Math.max(0, Math.min(6, l))]);
  }
  for (let x = 4; x < w - 4; x++) px(d, w, x, cy + 5, 0x6a5a48);
  for (let i = 0; i < 6; i++) { const x = 8 + hs(i, 2, 6) * (w - 16), y = cy - 4 + hs(i, 3, 6) * 6; px(d, w, x, y, 0xd8ecb0), px(d, w, x + 1, y, 0xb4d08c); }
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) px(d, w, x, y, 0x060504);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
function setup(sc, S) {
  if (S.miko) return S.miko;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.miko = {
    pads: PAD_U.map((u) => ({ x: b.x0 + W * u, sq: 0, spr: sc.add.image(0, 0, padTex(sc, 0)).setOrigin(0.5, 1).setDepth(9) })),
    clouds: [], wind: 1, wt: 8,
  };
  return S.miko;
}
const BOSS = {
  id: ID,
  name: "포자 군주 미코",
  phases: [0.5],
  spawnIn: 220,
  hp: 16,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, W = sc.world, e = S.boss, p = sc.player;
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    const R = setup(sc, S), dyn = W ? (W.dyn ??= []) : null, n = sc.time.now / 1000;
    // 튀는 버섯: 위에 내려서면 높이 튀어 오름
    for (const q of R.pads) {
      q.sq = Math.max(0, q.sq - dt * 4);
      q.spr.setPosition(Math.round(ox + q.x), b.y + 2).setTexture(padTex(sc, q.sq > 0.3 ? 1 : 0));
      dyn && dyn.push({ on: 1, x0: gx + q.x - PAD_W / 2 + 4, x1: gx + q.x + PAD_W / 2 - 4, y0: b.y - PAD_H + 14, y1: b.y - PAD_H + 22 });
      if (p && !p.dead && Math.abs(p.cx - (ox + q.x)) < PAD_W / 2 - 2 && Math.abs(p.body.y - (b.y - PAD_H + 14)) < 6 && p.body.vy >= 0) {
        p.body.vy = -720, q.sq = 1;
        sc.fx.burst("rise", ox + q.x, b.y - PAD_H + 10, 6, 0xb4d08c);
      }
    }
    // 바람
    if (e && !e.dead && !sc.bossIntro) {
      R.wt -= dt;
      if (R.wt <= 0) (R.wind *= -1), (R.wt = 8);
      Math.random() < 0.25 && sc.fx.burst("dust", ox + (R.wind > 0 ? b.x0 : b.x1) + Math.random() * 40 * R.wind, b.y - 20 - Math.random() * 140, 1, 0x8a9a70);
    }
    const ws = (S.phase ?? 0) >= 1 ? 45 : 30;
    // 포자 구름: 바람을 따라 흐름 · 닿아 있으면 조금씩 아픔 · 벽에 닿으면 흩어짐
    for (let i = R.clouds.length - 1; i >= 0; i--) {
      const c = R.clouds[i];
      c.t -= dt, c.cd -= dt;
      c.x += R.wind * ws * dt;
      c.g.setPosition(c.x, c.y).setAlpha(Math.min(0.55, c.t * 0.5));
      Math.random() < 0.2 && sc.fx.burst("dust", c.x + (Math.random() - 0.5) * 60, c.y + (Math.random() - 0.5) * 30, 1, 0xb4dc7c);
      const dx = R.wind * ws * 0.6; (sc._bossWarn ??= []).push({ x: c.x + dx / 2, w: 110 + Math.abs(dx), t0: n - 0.1, t1: n + 0.1 });
      if (p && !p.dead && e && !e.dead && c.cd <= 0 && Math.abs(p.cx - c.x) < 38 && Math.abs(p.body.y - 20 - c.y) < 36) (c.cd = 0.6), e.hit?.(0.1, !1, void 0, void 0, 0.1);
      if (c.t <= 0 || c.x < ox + b.x0 - 20 || c.x > ox + b.x1 + 20) (c.g.destroy(), R.clouds.splice(i, 1));
    }
    sc._bossWarn && (sc._bossWarn = sc._bossWarn.filter((q) => q.t1 > n));
    sc._bossPlats = R.pads.map((q) => ({ x: ox + q.x, w: PAD_W - 8, y: b.y - PAD_H + 14, on: !0 }));
  },
  phase(sc, e, n, S) {
    e.fz && (e.fz.sfx = "_c1");
    sc.cameras.main.shake(400, 0.006);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.miko;
    if (R) { for (const q of R.pads) q.spr.destroy(); for (const c of R.clouds) c.g.destroy(); }
    S.miko = null;
    sc._bossPlats = null;
  },
};
BOSS_OF.gm2_m2 = BOSS;

register(ID, {
  ...pxMiko,
  speed: 48, sight: 900, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return M?.stuck ? dmg * 1.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); };
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 30, ox + s.rm.b.x1 - 30]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.5), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // 2단계: 찍은 자리 양옆에서 포자가 터짐 (0.7 표시)
    const burstAt = (x) => {
      warn(x, 70, 0, 0.85);
      host.fx.burst("dust", x, gy() - 2, 5, 0x9cc070);
      host.time.delayedCall(700, () => {
        if (e.dead) return;
        host.fx.burst("glow", x, gy() - 20, 14, 0xb4dc7c), host.fx.burst("dust", x, gy() - 10, 10, 0x9cc070);
        const p = A.p;
        !p.dead && Math.abs(p.cx - x) < 35 && p.body.y > gy() - 70 && e.hit(0.9, !1, void 0, void 0, 0.5);
      });
    };
    // ── 갓 찍기 ──
    function* slam() {
      M.used.push("slam");
      A.face(), A.stop(1);
      const tl = 0.9, x = e.cx + e.facing * 95; // 몸 앞부터 190px (붙어 있어도 맞음 — 물러나거나 등 뒤로)
      A.tele(tl);
      A.sound("growl", 0.7);
      warn(x, 190, 0, tl + 0.3);
      yield A.once("slamW") * 0 + tl;
      A.once("slam");
      yield 0.12;
      e.playerInRect(x - 95, gy() - 90, 190, 90) && (e.hit(1.6, !0, void 0, void 0, 1.5), A.sound("heavyHit", 1));
      A.shake(8), A.sound("thud", 1);
      A.burst("dust", 150, -2, 14, 0x6a5a48), A.burst("glow", 150, -6, 10, 0xb4dc7c);
      if (P() >= 1) { const [L0, L1] = lim(); for (const d of [-1, 1]) burstAt(Math.max(L0, Math.min(L1, x + d * 135))); }
      M.stuck = 1;
      for (let t = 0; t < 1.0; t += DT) (A.stop(1), yield 0);
      M.stuck = 0;
      A.play("idle");
      yield 0.5;
    }
    // ── 포자 구름 ──
    function* spore() {
      M.used.push("spore");
      A.face(), A.stop(1);
      A.tele(0.8);
      A.sound("rattle", 0.6);
      yield A.once("sporeW") * 0 + 0.8;
      A.play("spore");
      A.sound("splat", 0.8);
      const R = S()?.miko, [L0, L1] = lim();
      if (R) for (const dx of [-140, 0, 140]) {
        const x = Math.max(L0, Math.min(L1, e.cx + e.facing * 60 + dx)), y = gy() - 40 - Math.random() * 40;
        const g = host.add.ellipse(x, y, 90, 56, 0x9cc070, 0.5).setDepth(11);
        R.clouds.length < 3 ? R.clouds.push({ x, y, t: 6, cd: 0.6, g }) : g.destroy();
      }
      for (let t = 0; t < 1.2; t += DT) (A.stop(1), yield 0);
      A.play("idle");
      yield 0.4;
    }
    // ── 균사 손 ──
    function* hands() {
      M.used.push("hands");
      A.face(), A.stop(1);
      A.tele(0.8);
      A.sound("growl", 0.8);
      yield A.once("handW") * 0 + 0.8;
      A.once("hand");
      A.shake(4), A.sound("thud", 0.8);
      const n = P() >= 1 ? 4 : 3, [L0, L1] = lim();
      for (let i = 0; i < n; i++) {
        const x = Math.max(L0, Math.min(L1, A.p.cx + (Math.random() - 0.5) * 20)), tl = 0.8;
        warn(x, 50, 0, tl + 0.3);
        host.fx.burst("dust", x, gy() - 2, 6, 0x6a5a48);
        // 솟는 손: 땅에서 실뿌리 손가락이 뻗어 오름
        host.time.delayedCall(tl * 1000, () => {
          if (e.dead) return;
          const g = host.add.graphics().setDepth(11);
          g.fillStyle(0xaca08a, 1);
          for (let k = 0; k < 5; k++) g.fillTriangle(x - 12 + k * 6, gy(), x - 8 + k * 6, gy(), x - 10 + k * 6 + (k - 2) * 3, gy() - 34 - (k % 2) * 10);
          g.lineStyle(1, 0x060504, 1);
          for (let k = 0; k < 5; k++) g.strokeTriangle(x - 12 + k * 6, gy(), x - 8 + k * 6, gy(), x - 10 + k * 6 + (k - 2) * 3, gy() - 34 - (k % 2) * 10);
          e.fz.temp?.push(g);
          host.tweens.add({ targets: g, alpha: 0, delay: 500, duration: 300, onComplete: () => g.destroy() });
          host.fx.burst("chunk", x, gy() - 6, 6, 0x6a5a48);
          const p = A.p;
          !p.dead && Math.abs(p.cx - x) < 20 && p.body.y > gy() - 44 && e.hit(1.1, !0, void 0, void 0, 0.8);
        });
        for (let t = 0; t < 0.55; t += DT) (A.stop(1), yield 0);
      }
      yield 0.6;
      A.play("idle");
      yield 0.3;
    }
    cool(e, "slam", 0.5, 1), cool(e, "spore", 2, 3), cool(e, "hands", 3, 4);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      if (!A.ground) { yield 0; continue; }
      e.aggro = !0;
      const d = Math.abs(A.dx);
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "slam") && d < 240 && opt.push(["slam", 3]);
        ready(e, "spore") && opt.push(["spore", 1.6]);
        ready(e, "hands") && d > 120 && (S()?.miko?.clouds.length ?? 0) < 2 && opt.push(["hands", 2]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.8 : 1;
      if (pick === "slam") (yield* slam(), cool(e, "slam", 3 * k, 4 * k));
      else if (pick === "spore") (yield* spore(), cool(e, "spore", 9 * k, 11 * k));
      else if (pick === "hands") (yield* hands(), cool(e, "hands", 6 * k, 8 * k));
      else {
        if (d > 130) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P() >= 1 ? 1.25 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.5 : 0.7;
    }
  },
});
