// ④ 본디프 보스 · 뼈룡 오스 (그림 pos.js) — 품질 계획 6-3
//   방: 화석 굴. 오른쪽 벽이 통째로 오스의 몸(바위에 박힌 등뼈 · 갈비 · 골반). 머리 · 팔 · 갈비가 벽에서 번갈아 나옴
//   머리는 벽 구멍에 붙어 있으면 덜 다침(0.65배) · 물고 나서 뻗은 동안 1배 · 떨어뜨린 머리가 바닥에 누운 동안 1.4배
//   공격
//     물기       : 목을 움츠림(0.7, 앞 표시) → 목뼈가 160px 뻗어 나와 묾 · 0.8초 뻗은 채
//     머리 떨어뜨리기: 머리가 목에서 빠져(0.9, 떨어질 자리 표시) 내 위로 떨어짐 → 바닥에 3초 누움 → 목뼈가 끌어 다시 붙임
//     팔 휘두르기 : 벽 어깨 구멍에서 팔뼈가 나와 듦(0.8, 벽에서 240px 표시) → 바닥을 훑음
//     갈비 가시   : 벽 갈비 셋이 빠져 날아가 바닥에 꽂힘(그림자 자리) — 꽂힌 동안 닿으면 아픔 → 3초 뒤 바닥을 스치며 벽으로 돌아가 다시 붙음(뛰어넘기)
//   2단계 (50%): 꼬리뼈가 벽 밑에서 나와 바닥을 휩쓺(뛰어넘기) · 머리가 짧게 누움
import { register } from "./core.js";
import { pxOs, osWall, osArm } from "./pos.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_os", WALL_W = 170, WALL_H = 300, BODY_X = 120; // 벽 오른쪽 끝에서 BODY_X 안쪽까지가 바위
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
function cvTex(sc, key, mk) {
  if (sc.textures.exists(key)) return key;
  const cv = mk(), src = cv.rgba(), c = document.createElement("canvas");
  c.width = cv.W, c.height = cv.H;
  const g = c.getContext("2d"), img = g.createImageData(cv.W, cv.H);
  img.data.set(new Uint8ClampedArray(src.buffer, src.byteOffset, cv.W * cv.H * 4));
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
const wallTex = (sc, n) => cvTex(sc, `br_oswall_${n}`, () => osWall(n));
const armTex = (sc, k) => cvTex(sc, `br_osarm_${k}`, () => osArm(k));
function setup(sc, S) {
  if (S.os) return S.os;
  for (let n = 0; n <= 3; n++) wallTex(sc, n);
  for (let k = 0; k <= 2; k++) armTex(sc, k);
  S.os = { wall: sc.add.image(0, 0, wallTex(sc, 3)).setOrigin(1, 1).setDepth(9), arm: sc.add.image(0, 0, armTex(sc, 0)).setOrigin(0.875, 0.44).setDepth(10.5).setVisible(!1), ribs: 3, spikes: [] };
  return S.os;
}
// 벽 안쪽 끝(방 쪽 바위 면) x
const face = (S) => (S.ox ?? 0) + S.rm.b.x1 - BODY_X;
const BOSS = {
  id: ID,
  name: "뼈룡 오스",
  phases: [0.5],
  spawnIn: 160,
  hp: 5,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, W = sc.world, p = sc.player, e = S.boss;
    const R = setup(sc, S), dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    // 벽: 오른쪽 끝에 붙임 (그림은 방 쪽이 왼쪽이 되게 뒤집지 않고 그대로: 그림 왼쪽이 방 쪽)
    R.wall.setPosition(ox + b.x1 + 10, b.y + 4).setTexture(wallTex(sc, R.ribs));
    W && (W.dyn ??= []).push({ on: 1, x0: gx + b.x1 - BODY_X, x1: gx + b.x1 + 40, y0: b.y - WALL_H, y1: b.y });
    p && !p.dead && p.cx > face(S) - 10 && (p.body.x -= p.cx - (face(S) - 10));
    // 꽂힌 갈비 가시
    for (let i = R.spikes.length - 1; i >= 0; i--) {
      const q = R.spikes[i];
      q.cd -= dt;
      if (q.st === "stuck" && p && !p.dead && e && !e.dead && q.cd <= 0 && Math.abs(p.cx - q.x) < 10 && p.body.y > b.y - 30) (q.cd = 1), e.hit?.(0.3, !1, void 0, void 0, 0.3);
      q.st === "gone" && (q.g.destroy(), R.spikes.splice(i, 1));
    }
    // 꽂힌 가시는 바닥 위험으로 내보냄
    sc._bossHaz = R.spikes.filter((q) => q.st === "stuck").map((q) => ({ x: q.x, y: b.y, w: 36, t: 1 }));
  },
  phase(sc, e, n, S) {
    e.fz && (e.fz.sfx = "_c1");
    sc.cameras.main.shake(400, 0.006);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
    e.facing = -1;
  },
  teardown(sc, S) {
    const R = S.os;
    if (R) { R.wall.destroy(), R.arm.destroy(); for (const q of R.spikes) q.g.destroy(); }
    S.os = null;
    sc._bossHaz = null;
  },
};
BOSS_OF.g1_2 = BOSS;

register(ID, {
  ...pxOs,
  speed: 0, sight: 900, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return dmg * (M?.lie ? 1.4 : M?.out ? 1 : 0.65);
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host, B = e.body;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const gy = () => S()?.rm.b.y ?? B.y;
    const home = () => { const s = S(); return s ? [face(s) - 30, gy() - 40] : [e.cx, B.y]; };
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 30, face(s) - 40]; };
    // 몸(머리)을 붙은 자리에 고정
    const pin = (x, y) => { B.x = x - B.w / 2, B.y = y, B.vx = B.vy = 0; };
    M.used = M.used ?? [];
    e.facing = -1;
    if (host.bossIntro) {
      A.stop(1);
      yield A.once("roar");
      A.sound("bossRoar", 0.7), A.shake(4);
      while (host.bossIntro) (A.play("idle"), pin(...home()), yield 0);
    }
    const idle = function* (t) { A.play("idle"); for (let k = 0; k < t; k += DT) (pin(...home()), (e.facing = -1), yield 0); };
    // ── 물기 ──
    function* bite() {
      M.used.push("bite");
      const [hx] = home();
      A.tele(0.7);
      A.sound("rattle", 0.6);
      A.once("biteW");
      warn(hx - 140, 180, 0, 1.0);
      for (let t = 0; t < 0.7; t += DT) (pin(...home()), yield 0);
      A.once("bite");
      A.sound("swing", 1);
      M.out = 1;
      let hit = !1;
      for (let t = 0; t < 0.2; t += DT) { pin(...home()); !hit && e.playerInRect(hx - 220, gy() - 80, 200, 80) && ((hit = !0), e.hit(1.4, !0, void 0, void 0, 1.2), A.sound("heavyHit", 0.8)); yield 0; }
      A.shake(3);
      for (let t = 0; t < 0.8; t += DT) (pin(...home()), yield 0);
      M.out = 0;
      yield* idle(0.3);
    }
    // ── 머리 떨어뜨리기 ──
    function* drop() {
      M.used.push("drop");
      const [L0, L1] = lim(), tx = Math.max(L0, Math.min(L1 - 60, A.p.cx)), tl = 0.9;
      A.tele(tl);
      A.sound("crack", 0.8);
      A.play("drop");
      warn(tx, 120, 0, tl + 0.5);
      const [hx, hy] = home();
      for (let t = 0; t < tl; t += DT) (pin(hx + Math.sin(t * 40) * 2, hy), yield 0);
      // 빠져서 날아감 → 떨어짐
      const T = 0.55;
      for (let t = 0; t < T; t += DT) { const u = t / T; pin(hx + (tx - hx) * u, hy - 90 * Math.sin(u * Math.PI) + (gy() - 2 - hy) * u * u); yield 0; }
      pin(tx, gy() - 2);
      A.shake(8), A.sound("thud", 1);
      host.fx.burst("chunk", tx, gy() - 6, 12, 0x7a684a), host.fx.burst("dust", tx, gy() - 4, 12, 0x5a4a32);
      e.playerInRect(tx - 60, gy() - 80, 120, 80) && e.hit(1.6, !0, void 0, void 0, 1.4);
      // 바닥에 누움
      M.lie = 1;
      A.play("lie");
      for (let t = 0; t < (P() >= 1 ? 2.5 : 3); t += DT) (pin(tx, gy() - 2), yield 0);
      M.lie = 0;
      // 목뼈가 끌어 다시 붙임
      A.sound("rattle", 0.8);
      for (let t = 0; t < 0.8; t += DT) { const u = t / 0.8, [x1, y1] = home(); pin(tx + (x1 - tx) * u, gy() - 2 + (y1 - gy() + 2) * u - 30 * Math.sin(u * Math.PI)); yield 0; }
      host.fx.burst("chunk", home()[0], home()[1] - 20, 8, 0x7a684a);
      yield* idle(0.4);
    }
    // ── 팔 휘두르기 ──
    function* arm() {
      M.used.push("arm");
      const s = S(), R = s?.os;
      if (!R) return;
      const fx = face(s), sy = gy() - 300 + 120;
      R.arm.setVisible(!0).setTexture(armTex(host, 0)).setPosition(fx + 40, sy);
      A.tele(0.8);
      A.sound("growl", 0.8);
      warn(fx - 130, 230, 0, 1.2);
      for (let t = 0; t < 0.8; t += DT) (pin(...home()), R.arm.setPosition(fx + 40 - Math.min(1, t / 0.4) * 30, sy), yield 0);
      R.arm.setTexture(armTex(host, 1));
      A.sound("swing", 1);
      yield 0.06;
      R.arm.setTexture(armTex(host, 2));
      e.playerInRect(fx - 240, gy() - 70, 240, 70) && (e.hit(1.5, !0, void 0, void 0, 1.6), A.sound("heavyHit", 0.9));
      A.shake(5), host.fx.burst("dust", fx - 120, gy() - 4, 14, 0x5a4a32);
      for (let t = 0; t < 0.7; t += DT) (pin(...home()), yield 0);
      R.arm.setVisible(!1);
      yield* idle(0.3);
    }
    // ── 갈비 가시 ──
    function* ribs() {
      M.used.push("ribs");
      const s = S(), R = s?.os;
      if (!R || R.ribs < 3) return;
      A.tele(0.8);
      A.sound("rattle", 0.9);
      A.once("ribW");
      for (let t = 0; t < 0.8; t += DT) (pin(...home()), yield 0);
      A.once("rib");
      A.sound("crack", 1);
      const [L0, L1] = lim(), fx = face(s);
      const xs = [A.p.cx, A.p.cx - 120, A.p.cx + 120].map((x) => Math.max(L0, Math.min(L1 - 30, x + (Math.random() - 0.5) * 20)));
      R.ribs = 0;
      for (const tx of xs) {
        const Tf = 0.9, sx = fx + 10, sy = gy() - 200;
        warn(tx, 44, 0, Tf + 0.1); // 떨어질 자리 (비켜서기)
        const g = host.add.rectangle(sx, sy, 6, 46, 0xb8a984).setStrokeStyle(1, 0x1a140c).setDepth(10.6).setOrigin(0.5, 1);
        const shd = host.add.ellipse(tx, gy() - 1, 8, 3, 0x000000, 0.35).setDepth(10);
        const q = { x: tx, g, st: "fly", cd: 0 };
        R.spikes.push(q), e.fz.temp?.push(g, shd);
        host.tweens.addCounter({ from: 0, to: 1, duration: Tf * 1000, onUpdate: (tw) => { if (!g.active || !shd.active) return; /* 싸움이 끝나 치워졌으면 */ const u = tw.getValue(); g.setPosition(sx + (tx - sx) * u, sy + (gy() + 8 - sy) * u * u - 80 * Math.sin(u * Math.PI)).setRotation(-1.2 * (1 - u)); shd.setSize(8 + 16 * u, 3); }, onComplete: () => {
          shd.destroy();
          if (e.dead || !g.active) return (q.st = "gone");
          q.st = "stuck", g.setRotation(0.15).setPosition(tx, gy() + 8);
          host.fx.burst("dust", tx, gy() - 4, 8, 0x5a4a32);
          const p = A.p;
          !p.dead && Math.abs(p.cx - tx) < 16 && p.body.y > gy() - 40 && e.hit(0.9, !1, void 0, void 0, 0.5);
        } });
      }
      for (let t = 0; t < 3.6; t += DT) (pin(...home()), A.play("idle"), yield 0);
      // 바닥을 스치며 벽으로 돌아감 (낮게: 뛰어넘기)
      A.sound("rattle", 0.7);
      const back = R.spikes.filter((q) => q.st === "stuck").sort((a, c) => a.x - c.x); // 벽에서 먼 것부터 0.8초 간격으로 하나씩
      back.forEach((q, j) => host.time.delayedCall(j * 800, () => {
        if (e.dead || q.st !== "stuck") return;
        q.st = "back", q.g.setVisible(!1);
        const d = fx - q.x;
        A.shoot({ sprite: "p_arrow", speed: 0, gravity: 0, life: Math.abs(d) / 260, radius: 6 }, q.x, gy() - 9, 0, 0.9, { opts: { vx: 260, vy: 0, scale: 2.2, tint: 0xd4c8a4 } });
        host.time.delayedCall((Math.abs(d) / 260) * 1000, () => (q.st = "gone"));
      }));
      host.time.delayedCall(1600 + back.length * 800, () => { const r = S()?.os; r && (r.ribs = 3); });
      yield* idle(0.6);
    }
    // ── 꼬리뼈 휩쓸기 (2단계) ──
    function* tail() {
      M.used.push("tail");
      const s = S();
      if (!s) return;
      A.tele(0.7);
      A.sound("growl", 0.7);
      A.shake(3);
      host.fx.burst("dust", face(s) - 10, gy() - 4, 10, 0x5a4a32);
      for (let t = 0; t < 0.7; t += DT) (pin(...home()), yield 0);
      A.sound("swing", 1);
      A.shoot({ sprite: "p_wave", speed: 0, gravity: 0, life: 2.2, radius: 8 }, face(s) - 10, gy() - 9, Math.PI, 1.0, { opts: { vx: -320, vy: 0, scale: 1.8, tint: 0xb8a984 } });
      yield* idle(0.8);
    }
    cool(e, "bite", 0.5, 1), cool(e, "drop", 3, 4), cool(e, "arm", 1.5, 2.5), cool(e, "ribs", 4, 5), cool(e, "tail", 2, 3);
    for (;;) {
      if (host.bossIntro) { yield* idle(0.1); continue; }
      e.aggro = !0;
      const [hx] = home(), d = hx - A.p.cx, k = P() >= 1 ? 0.8 : 1;
      const pick = (() => {
        const opt = [];
        ready(e, "bite") && d < 230 && opt.push(["bite", 3]);
        ready(e, "arm") && d < 260 && opt.push(["arm", 2.2]);
        ready(e, "drop") && d > 120 && opt.push(["drop", 2.4]);
        ready(e, "ribs") && (S()?.os?.ribs ?? 0) >= 3 && opt.push(["ribs", 1.6]);
        ready(e, "tail") && P() >= 1 && opt.push(["tail", 1.4]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      if (pick === "bite") (yield* bite(), cool(e, "bite", 2.6 * k, 3.4 * k));
      else if (pick === "arm") (yield* arm(), cool(e, "arm", 4 * k, 5.5 * k));
      else if (pick === "drop") (yield* drop(), cool(e, "drop", 7 * k, 9 * k));
      else if (pick === "ribs") (yield* ribs(), cool(e, "ribs", 10 * k, 12 * k));
      else if (pick === "tail") (yield* tail(), cool(e, "tail", 6, 8));
      else yield* idle(0.2);
      yield* idle(P() >= 1 ? 0.4 : 0.6);
    }
  },
});
