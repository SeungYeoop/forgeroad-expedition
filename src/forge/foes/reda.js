// ④ 루트홀로우 보스 · 뿌리 어미 에다 (그림 peda.js) — 품질 계획 6-3
//   방: 왼쪽 벽에 뿌리내린 에다 (움직이지 않음). 방 곳곳에 뿌리 매듭 셋 (바닥 · 벽 · 높은 곳은 뿌리 발판으로 올라감)
//       매듭은 때려서 끊을 수 있다. 하나 끊길 때마다 가슴의 뿌리 창살이 벌어지고, 셋 다 끊기면 심장이 드러난다
//       창살이 닫혀 있으면 거의 안 들어간다 (매듭 0 = 25% · 1 = 45% · 2 = 70% · 3 = 100%)
//   단계마다 (66% · 33%) 매듭이 다른 자리에 새로 맺히고 창살이 다시 닫힌다
//   공격
//     뿌리 찌르기 : 두 팔을 들어 올림(0.85) · 바닥에 금이 내 쪽으로 이어짐 → 에다 발치부터 뿌리 가시가 차례로 솟으며 방을 가로지름 (높이 56) — 피하기: 뛰어넘기
//     채찍        : 팔을 뒤로 젖힘(0.8) → 앞 250px를 후려침 — 피하기: 멀리 · 높이(발판 위)
//     씨앗        : 머리칼을 털어(0.8) 씨앗 다섯이 흩어져 떨어짐 → 떨어진 자리에 가시덤불 3초 — 피하기: 떨어질 자리 밖 · 덤불 피해 다니기
//     조이기      : 두 팔을 벌림(0.8) · 내 양옆에 뿌리가 솟음 → 양쪽에서 조여 옴 (높이 50) — 피하기: 뛰어넘기
//   2단계: 찌르기 물결 둘 · 씨앗 일곱  /  3단계: 조이기 뒤 곧바로 찌르기 · 채찍 둘
//   무릎: 일정 피해마다 상체가 축 늘어짐 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxEda, pxKnot } from "./peda.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_eda", KNOT = "gb_edaknot";
const PL_W = 84, PL_H = 8;
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
// 매듭 자리 (방 폭 비율 u · 바닥 위 높이 h) — 단계마다 다름
const SPOTS = [
  [[0.46, 22], [0.74, 96], [0.93, 22]],
  [[0.34, 128], [0.62, 22], [0.88, 140]],
  [[0.4, 96], [0.66, 132], [0.93, 22]],
];
// ── 그림: 뿌리 발판 (굵은 뿌리 둘이 엮여 걸침) ──
function platTex(sc) {
  const key = "br_edaplat";
  if (sc.textures.exists(key)) return key;
  const w = PL_W + 8, h = PL_H + 16, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
  const R = [0x1e160e, 0x302418, 0x443424, 0x5a4632, 0x725a42];
  for (let k = 0; k < 2; k++) for (let x = 1; x < w - 1; x++) { const y = 3 + PL_H / 2 + Math.sin(x * 0.12 + k * 3) * 2.5; for (let t = -2; t <= 2; t++) put(x, y + t, R[Math.max(0, Math.min(4, 3 - t - k))]); }
  for (let x = 2; x < w - 2; x += 5 + Math.floor(hs(x, 3) * 6)) { const l = 3 + Math.floor(hs(x, 4) * 9); for (let y = 0; y < l; y++) put(x + (y > l / 2 ? 1 : 0), 6 + PL_H + y, R[1]); }
  for (let x = 1; x < w - 1; x++) hs(x, 5) > 0.6 && put(x, 2, hs(x, 6) > 0.5 ? 0x50742e : 0x3e5e24);
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x080604);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
// ── 그림: 솟는 뿌리 가시 ──
function spikeTex(sc) {
  const key = "br_edaspike";
  if (sc.textures.exists(key)) return key;
  const w = 24, h = 60, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
  const R = [0x1e160e, 0x302418, 0x443424, 0x5a4632, 0x725a42, 0x8c7254];
  for (let y = 0; y < h; y++) { const u = y / h, r = 0.8 + u * 7, cx = w / 2 + Math.sin(y * 0.15) * 2 * (1 - u); for (let x = -r; x <= r; x++) put(cx + x, y, R[Math.max(0, Math.min(5, Math.round(3 - (x / r) * 2)))]); y % 9 === 4 && put(cx + r + 1, y - 1, R[5]); }
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x080604);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
// 매듭 셋 맺기 (+ 높은 매듭 밑에 뿌리 발판)
function sprout(sc, S, n) {
  const b = S.rm.b, ox = S.ox ?? 0, W = b.x1 - b.x0;
  for (const k of S.knots ?? []) !k.dead && k.remove?.();
  for (const q of S.plats ?? []) q.spr.destroy();
  S.knots = [], S.plats = [];
  for (const [u, h] of SPOTS[Math.min(n, SPOTS.length - 1)]) {
    const x = b.x0 + W * u;
    if (h >= 90) S.plats.push({ x, y: b.y - (h - 58), spr: sc.add.image(ox + x, b.y - (h - 58) - 4, platTex(sc)).setOrigin(0.5, 0).setDepth(9) });
    const k = sc.spawnEnemy(KNOT, Math.round(ox + x), Math.round(b.y - h + 15), { summoned: !0, noGold: !0, force: !0 });
    k && ((k.body.vy = 0), (k.maxHp = k.hp = Math.max(1, Math.round(k.maxHp * 0.5))), (k._edaY = b.y - h + 15), S.knots.push(k));
    sc.fx.burst("rise", ox + x, b.y - h, 8, 0x8c7254);
  }
  S.cut = 0;
}
const BOSS = {
  id: ID,
  name: "뿌리 어미 에다",
  phases: [0.66, 0.33],
  spawnIn: 200,
  hp: 5,
  atk: 1.0,
  tick(sc, S) {
    const W = sc.world, b = S.rm.b, gx = S.rm.gx, e = S.boss, p = sc.player;
    if (!S.knots && e) sprout(sc, S, 0);
    // 매듭: 제자리에 붙어 있음 · 끊긴 수 세기
    let cut = 0;
    for (const k of S.knots ?? []) {
      if (k.dead) { cut++; continue; }
      k.body.vx = k.body.vy = 0;
      k._edaY != null && (k.body.y = k._edaY);
    }
    if (e && !e.dead && cut !== S.cut) {
      S.cut = cut;
      e.fz && (e.fz.sfx = cut ? `_o${cut}` : "");
      sc.cameras.main.shake(140, 0.004);
      sc.fx.burst("chunk", e.cx, e.body.y - 120, 8, 0x5a4632);
      cut === 3 && sc.fx.burst("rise", e.cx + 6, e.body.y - 120, 14, 0xffbc54);
    }
    // 에다 몸은 벽에 박힌 뿌리 덩어리: 몸 안 · 등 뒤로는 못 들어감 (앞으로 밀어냄)
    if (e && !e.dead && p && !p.dead && p.body.y > b.y - 200 && p.cx < e.cx + 46) (p.body.x += e.cx + 46 - p.cx), p.body.vx < 0 && (p.body.vx = 0);
    for (const q of S.plats ?? []) W && (W.dyn ??= []).push({ on: 1, x0: gx + q.x - PL_W / 2, x1: gx + q.x + PL_W / 2, y0: q.y, y1: q.y + PL_H });
    sc._bossKnots = (S.knots ?? []).filter((k) => !k.dead).map((k) => ({ x: k.cx, y: k.body.y, e: k }));
    sc._bossPlats = (S.plats ?? []).map((q) => ({ x: (S.ox ?? 0) + q.x, w: PL_W, y: q.y, on: !0 }));
  },
  phase(sc, e, n, S) {
    // 새 단계: 창살이 다시 닫히고 매듭이 다른 자리에 맺힘
    sprout(sc, S, n);
    e.fz && (e.fz.sfx = "");
  },
  intro(sc, e, S) {
    // 왼쪽 벽에 뿌리내림
    const b = S.rm.b, ox = S.ox ?? 0;
    e.body.x = ox + b.x0 + 70;
    e.facing = 1;
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    for (const k of S.knots ?? []) !k.dead && k.remove?.();
    for (const q of S.plats ?? []) q.spr.destroy();
    S.knots = S.plats = null;
    sc._bossKnots = sc._bossPlats = null;
  },
};
BOSS_OF.gm1_1 = BOSS;

// 매듭: 움직이지도 때리지도 않는다
register(KNOT, {
  ...pxKnot,
  speed: 0, sight: 0, heavy: 1, flying: 1,
  *brain(e, A) {
    for (;;) (A.play("idle"), (e.body.vx = 0), yield 0.2);
  },
});

register(ID, {
  ...pxEda,
  speed: 0, sight: 900, heavy: 1,
  // 창살이 닫혀 있으면 거의 안 들어간다
  damage(e, dmg) {
    const c = room(e)?.cut ?? 0;
    return dmg * [0.25, 0.45, 0.7, 1][c];
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const T = (t) => Math.max(0.65, P() >= 2 ? t * 0.85 : t);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const lim = () => { const s = S(); if (!s) return [e.cx, e.cx + 800]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 20, ox + s.rm.b.x1 - 20]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    const still = () => ((e.body.vx = 0), (e.facing = 1));
    M.used = M.used ?? [];
    still();
    if (host.bossIntro) {
      yield A.once("roar");
      A.sound("bossRoar", 0.7), A.shake(3);
      while (host.bossIntro) (A.play("idle"), still(), yield 0);
    }
    function spikeAt(x, delay) {
      warn(x, 28, delay / 1000, delay / 1000 + 0.3);
      host.time.delayedCall(delay, () => {
        if (e.dead) return;
        const y = gy(), sp = host.add.image(x, y + 2, spikeTex(host)).setOrigin(0.5, 1).setDepth(11).setScale(1, 0.1);
        host.tweens.add({ targets: sp, scaleY: 1, duration: 80, yoyo: !0, hold: 220, onComplete: () => sp.destroy() });
        host.fx.burst("chunk", x, y - 4, 3, 0x5a4632);
        let done = 0;
        for (let i = 0; i < 5; i++) host.time.delayedCall(i * 50, () => { !done && !e.dead && host.time.now - (M.spikeHit ?? -1e9) > 700 && e.playerInRect(x - 12, y - 56, 24, 56) && ((done = 1), (M.spikeHit = host.time.now), e.hit(1.6, !0, void 0, void 0, 1)); });
      });
    }
    // ── 뿌리 찌르기: 발치부터 방을 가로지르는 가시 물결 ──
    function* stab() {
      M.used.push("stab");
      still();
      const tl = T(0.85), [, L1] = lim();
      A.tele(tl);
      A.sound("growl", 0.7);
      A.once("stabW");
      // 금: 발치에서 오른쪽으로 이어짐
      for (let j = 0; j < 8; j++) host.time.delayedCall(j * (tl * 110), () => !e.dead && host.fx.burst("dust", e.cx + 60 + j * 70, gy() - 2, 3, 0x5a4632));
      yield tl;
      A.once("stab");
      A.shake(4), A.sound("thud", 1);
      const waves = P() >= 1 ? 2 : 1;
      for (let w = 0; w < waves; w++) {
        for (let x = e.cx + 60, j = 0; x < L1; x += 34, j++) spikeAt(x, w * 900 + j * 70);
      }
      yield 0.9 + (waves - 1) * 0.9;
      A.play("idle");
      yield P() >= 2 ? 0.4 : 0.7;
    }
    // ── 채찍 ──
    function* whip() {
      M.used.push("whip");
      still();
      for (let r = 0; r < (P() >= 2 ? 2 : 1); r++) {
        const tl = T(r ? 0.7 : 0.8);
        A.tele(tl);
        A.sound("growl", 0.6);
        A.once("whipW");
        warn(e.cx + 40 + 125, 250, 0, tl + 0.3);
        yield tl;
        A.once("whip");
        A.sound("swing", 1);
        let hit = !1;
        for (let t = 0; t < 0.3; t += DT) {
          t > 0.06 && !hit && e.playerInRect(e.cx + 30, e.body.y - 110, 250, 110) && ((hit = !0), e.hit(2.4, !0, void 0, void 0, 1.5), A.sound("heavyHit", 0.8));
          yield 0;
        }
        yield 0.5;
      }
      A.play("idle");
      yield P() >= 2 ? 0.4 : 0.7;
    }
    // ── 씨앗 → 가시덤불 ──
    function* seed() {
      M.used.push("seed");
      still();
      const tl = T(0.8), [L0, L1] = lim();
      A.tele(tl);
      A.sound("rattle", 0.7);
      A.once("seedW");
      yield tl;
      A.once("seed");
      A.sound("swing", 0.7);
      const n = P() >= 1 ? 7 : 5, ox = e.cx + 10, oy = e.body.y - 170, g = 800;
      const px = A.p.cx, base = [0, -90, 90, -180, 180, -270, 270].slice(0, n);
      for (const off of base) {
        const tx = Math.max(e.cx + 90, Math.min(L1, px + off + (Math.random() - 0.5) * 20)), Tf = 0.8 + Math.abs(tx - ox) / 1600;
        warn(tx, 44, 0, Tf + 2.1);
        // 씨앗: 그림만 날아가고, 떨어지는 순간 그림자 자리(±20px)에만 맞음 → 그 자리에 덤불
        const sd = host.add.image(ox, oy, "p_spore").setScale(1.3).setTint(0x8c7254).setDepth(12), vx0 = (tx - ox) / Tf, vy0 = (gy() - 6 - oy - 0.5 * g * Tf * Tf) / Tf;
        const shd = host.add.ellipse(tx, gy() - 1, 10, 3, 0x000000, 0.35).setDepth(10);
        e.fz.temp?.push(sd, shd);
        host.tweens.addCounter({ from: 0, to: Tf, duration: Tf * 1000, onUpdate: (tw) => { const t = tw.getValue(); sd.active && sd.setPosition(ox + vx0 * t, oy + vy0 * t + 0.5 * g * t * t); shd.active && shd.setSize(10 + 24 * (t / Tf), 3 + 2 * (t / Tf)); }, onComplete: () => {
          sd.destroy(), shd.destroy();
          if (e.dead) return;
          host.fx.burst("rise", tx, gy() - 6, 6, 0x5a7a2e);
          const p = A.p;
          !p.dead && Math.abs(p.cx - tx) < 16 && p.body.y > gy() - 30 && e.hit(0.8, !1, void 0, void 0, 0.5);
          A.zone(tx, gy(), 40, 2, 0.2, { el: "phys", kind: "thorn" });
        } });
        yield 0.06;
      }
      yield 0.6;
      A.play("idle");
      yield P() >= 2 ? 0.4 : 0.7;
    }
    // ── 조이기: 양옆에서 뿌리가 조여 옴 ──
    function* squeeze() {
      M.used.push("squeeze");
      still();
      const tl = T(0.8), [L0, L1] = lim(), px = Math.max(L0 + 220, Math.min(L1 - 200, A.p.cx));
      A.tele(tl);
      A.sound("growl", 0.8);
      A.once("squeezeW");
      for (const d of [-1, 1]) for (let j = 0; j < 4; j++) host.time.delayedCall(j * (tl * 230), () => !e.dead && host.fx.burst("dust", px + d * 200, gy() - 2, 4, 0x5a4632));
      warn(px - 200, 30, 0, tl), warn(px + 200, 30, 0, tl);
      yield tl;
      A.play("squeeze");
      A.shake(3), A.sound("thud", 0.8);
      // 한쪽이 먼저, 0.9초 뒤 반대쪽 (한 번 뛰어서 둘 다 넘을 수는 없다)
      const first = A.p.cx < px ? -1 : 1;
      for (const [k, d] of [[0, first], [1, -first]]) {
        k && (yield 1.35);
        if (e.dead) return;
        k && (A.shake(2), A.sound("thud", 0.6));
        A.shoot({ sprite: "p_arrow", speed: 0, gravity: 0, life: 1.9, radius: 6 }, A.p.cx + d * 200, gy() - 7, d > 0 ? Math.PI : 0, 1.2, { opts: { vx: -d * 165, vy: 0, scale: 1.8, tint: 0x5a4632, onDone: (pr) => host.fx.burst("chunk", pr.x, pr.y, 6, 0x5a4632) } });
      }
      yield 1.0;
      A.play("idle");
      yield P() >= 2 ? 0.2 : 0.7;
      if (P() >= 2) yield* stab();
    }
    cool(e, "stab", 1.5, 2.5), cool(e, "whip", 0.5, 1), cool(e, "seed", 3, 4), cool(e, "squeeze", 4, 6);
    for (;;) {
      still();
      if (host.bossIntro) {
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), still(), yield 0);
        continue;
      }
      e.aggro = !0;
      const d = A.p.cx - e.cx;
      const pick = (() => {
        const opt = [];
        ready(e, "whip") && d < 280 && opt.push(["whip", 3]);
        ready(e, "stab") && opt.push(["stab", d > 200 ? 2 : 1]);
        ready(e, "seed") && d > 160 && opt.push(["seed", 1.6]);
        ready(e, "squeeze") && d > 240 && opt.push(["squeeze", 1.4]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k3 = P() >= 2 ? 0.8 : 1;
      if (pick === "whip") (yield* whip(), cool(e, "whip", 2.6 * k3, 3.4 * k3));
      else if (pick === "stab") (yield* stab(), cool(e, "stab", 5 * k3, 6.5 * k3));
      else if (pick === "seed") (yield* seed(), cool(e, "seed", 6 * k3, 8 * k3));
      else if (pick === "squeeze") (yield* squeeze(), cool(e, "squeeze", 7 * k3, 9 * k3));
      else {
        A.play("idle");
        yield 0.2;
        continue;
      }
      A.play("idle");
      yield P() >= 2 ? 0.5 : 0.8;
    }
  },
});
