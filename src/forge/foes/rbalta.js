// ④ 모스스파이어 보스 · 종지기 발타 (그림 pbalta.js) — 품질 계획 6-3
//   방: 수도원 종탑 아래. 돌기둥 둘(높이 64, 위에 올라설 수 있음) · 천장에 작은 종 셋이 밧줄에 매달림
//   공격
//     종 휘두르기 : 종을 몸 뒤로 젖힘(0.8) → 앞 200px를 옆으로 훑음 — 피하기: 멀리 · 등 뒤
//     내려찍기    : 종을 머리 위로(0.85, 떨어질 자리 표시) → 앞 땅에 내려침 · 종이 박혀 1초 빈틈 — 피하기: 표시 밖
//     울림 파동   : 종을 세우고 주먹으로 침(0.9) → 방 전체로 퍼지는 울림. 돌기둥 뒤에 숨거나, 고리가 발밑을 지날 때 뛰어넘어 피함
//                  울릴 때마다 기둥에 금(둘째에 무너짐) · 기둥이 다 무너지면 울림이 땅을 타고 낮게 퍼짐 (뛰어넘기)
//                  울릴 때 천장 종 하나가 흔들려(0.9) 내 위로 떨어짐
//     사슬 당기기 : 종을 앞으로 내던져 굴림(0.7) → 끝에서 사슬을 당겨 되끌어 옴 (갈 때 · 올 때 다 뛰어넘기)
//   2단계 (50%): 종에 금 · 울림 뒤 곧바로 휘두르기
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxBalta } from "./pbalta.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_balta";
const PIL_U = [0.3, 0.7], PIL_W = 26, PIL_H = 64, BELL_U = [0.2, 0.5, 0.8], BELL_Y = 230;
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const px = (d, w, x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y * w * 4 >= d.length) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
function tex(sc, key, w, h, draw) {
  if (sc.textures.exists(key)) return key;
  const c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h);
  draw(img.data, w, h);
  const d = img.data, o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] > 200 && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) px(d, w, x, y, 0x060504);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
// 돌기둥: 기둥머리 · 세로 홈 · 이끼 · 금(st 1)
const pilTex = (sc, st) => tex(sc, `br_baltapil_${st}`, PIL_W + 8, PIL_H + 2, (d, w, h) => {
  const S = [0x16140f, 0x2a2720, 0x3e3a30, 0x544f42, 0x6c6656, 0x86806c, 0xa49e88];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cap = y < 9 || y > h - 7, inX = cap ? x >= 0 : x >= 4 && x < w - 4;
    if (!inX) continue;
    let l = cap ? (y < 3 ? 5 : y < 6 ? 4 : 2) : 4 - Math.floor(((x - 4) / (w - 8)) * 3.2) + (((x - 4) % 6) === 0 ? -1 : 0);
    hs(x, y, 5) > 0.92 && (l -= 1);
    px(d, w, x, y, S[Math.max(0, Math.min(6, l))]);
  }
  for (let x = 0; x < w; x++) hs(x, 1, 2) > 0.55 && px(d, w, x, 0, 0x4a6a2a);
  for (let y = 10; y < h - 8; y++) hs(4, y, 3) > 0.7 && px(d, w, 4, y, 0x3a5a22);
  if (st) { let x = 10, y = 4; while (y < h - 4) { px(d, w, x, y, 0x0a0806); px(d, w, x + 1, y, 0x1a1712); y++; x += hs(x, y, 7) > 0.6 ? 1 : hs(x, y, 8) > 0.6 ? -1 : 0; } }
});
// 천장 작은 종 (밧줄에 매달림)
const bellTex = (sc) => tex(sc, "br_baltabell", 22, 24, (d, w) => {
  const B = [0x14261c, 0x22382a, 0x34503a, 0x4a6a4a, 0x6a8a5c, 0xb8c48a];
  for (let y = 4; y < 22; y++) { const r = 4 + (y - 4) * 0.42 + (y > 18 ? 2 : 0); for (let x = Math.round(11 - r); x <= Math.round(11 + r); x++) px(d, w, x, y, B[Math.max(0, Math.min(5, 4 - Math.floor(((x - 11 + r) / (2 * r)) * 4) + (y < 7 ? 1 : 0)))]); }
  for (let x = 2; x < 20; x++) px(d, w, x, 19, 0xb48c40);
  for (let y = 0; y < 4; y++) px(d, w, 10, y, 0x5a4a30), px(d, w, 11, y, 0x5a4a30);
  px(d, w, 11, 23, 0x3a3f46), px(d, w, 10, 23, 0x3a3f46);
});
const ropeTex = (sc) => tex(sc, "br_baltarope", 3, 8, (d, w) => { for (let y = 0; y < 8; y++) px(d, w, 1, y, (y >> 1) % 2 ? 0x5a4426 : 0x8a6c40), px(d, w, y % 4 < 2 ? 0 : 2, y, 0x42301a); });

function setup(sc, S) {
  if (S.balta) return S.balta;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.balta = {
    pil: PIL_U.map((u) => ({ x: b.x0 + W * u, hp: 2, spr: sc.add.image(0, 0, pilTex(sc, 0)).setOrigin(0.5, 1).setDepth(9) })),
    bells: BELL_U.map((u) => ({ x: b.x0 + W * u, st: "hang", t: 0, dy: 0, v: 0, sw: 0, spr: sc.add.image(0, 0, bellTex(sc)).setOrigin(0.5, 0).setDepth(10).setScale(1.5), rope: sc.add.tileSprite(0, 0, 3, 300, ropeTex(sc)).setOrigin(0.5, 1).setDepth(9.9) })),
  };
  return S.balta;
}
const standing = (S) => (S.balta?.pil ?? []).filter((q) => q.hp > 0);
// 기둥이 발타와 나 사이에 서 있나
function shielded(S, ex, pxx, py, gy) {
  const ox = S.ox ?? 0;
  return standing(S).some((q) => { const x = ox + q.x; return (x - ex) * (pxx - x) > 0 && Math.abs(pxx - x) < 70 && py > gy - PIL_H - 10; });
}
function dropBell(sc, S, px0) {
  const ox = S.ox ?? 0, q = (S.balta?.bells ?? []).filter((c) => c.st === "hang").sort((a, c) => Math.abs(ox + a.x - px0) - Math.abs(ox + c.x - px0))[0];
  if (!q) return;
  q.st = "shake", q.t = 0.9;
  const n = sc.time.now / 1000;
  (sc._bossWarn ??= []).push({ x: ox + q.x, w: 50, t0: n, t1: n + 1.7 });
}

const BOSS = {
  id: ID,
  name: "종지기 발타",
  phases: [0.5],
  spawnIn: 230,
  hp: 11,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, W = sc.world, e = S.boss, p = sc.player;
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    const R = setup(sc, S), dyn = W ? (W.dyn ??= []) : null;
    for (const q of R.pil) {
      q.spr.setVisible(q.hp > 0).setPosition(Math.round(ox + q.x), b.y + 1);
      q.hp > 0 && dyn && dyn.push({ on: 1, x0: gx + q.x - PIL_W / 2, x1: gx + q.x + PIL_W / 2, y0: b.y - PIL_H, y1: b.y });
    }
    for (const q of R.bells) {
      if (q.st === "shake") {
        q.t -= dt, q.sw = Math.sin(sc.time.now / 45) * 0.25;
        if (q.t <= 0) (q.st = "fall"), (q.v = 0), (q.sw = 0);
      } else if (q.st === "fall") {
        q.v += 1500 * dt, q.dy += q.v * dt;
        if (q.dy >= BELL_Y - 34) {
          q.st = "gone";
          sc.cameras.main.shake(180, 0.007);
          sc.fx.burst("chunk", ox + q.x, b.y - 6, 10, 0x4a6a4a), sc.fx.burst("dust", ox + q.x, b.y - 4, 8, 0x86806c);
          p && !p.dead && Math.abs(p.cx - (ox + q.x)) < 28 && p.body.y > b.y - 70 && e?.hit?.(1.0, !0, void 0, void 0, 1);
        }
      }
      q.spr.setVisible(q.st !== "gone").setPosition(Math.round(ox + q.x), b.y - BELL_Y + q.dy).setRotation(q.sw);
      q.rope.setVisible(q.st === "hang" || q.st === "shake").setPosition(Math.round(ox + q.x), b.y - BELL_Y + 2).setRotation(q.sw * 0.3);
    }
    // 2단계: 매달린 종이 다 떨어졌으면 다시 매닮
    if ((S.phase ?? 0) >= 1 && R.bells.every((q) => q.st === "gone") && !R.re) {
      R.re = 1;
      for (const q of R.bells) (q.st = "hang"), (q.dy = 0);
    }
  },
  phase(sc, e, n, S) {
    e.fz && (e.fz.sfx = "_c1");
    sc.cameras.main.shake(400, 0.006);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.balta;
    if (R) { for (const q of R.pil) q.spr.destroy(); for (const q of R.bells) q.spr.destroy(), q.rope.destroy(); }
    S.balta = null;
    sc._bossSafe = null;
  },
};
BOSS_OF.gm1_m2 = BOSS;

register(ID, {
  ...pxBalta,
  speed: 52, sight: 900, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.stuck ? dmg * 1.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 30, ox + s.rm.b.x1 - 30]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    const sfx = () => (e.fz.sfx = P() >= 1 ? (e.hp < e.maxHp * 0.25 ? "_c2" : "_c1") : "");
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.6), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    const wave = (x, d) => A.shoot({ sprite: "p_arrow", speed: 0, gravity: 0, life: 1.6, radius: 7 }, x, gy() - 8, d > 0 ? 0 : Math.PI, 0.9, { opts: { vx: d * 300, vy: 0, scale: 1.8, tint: 0xb8c48a } });
    // ── 종 휘두르기 ──
    function* swing() {
      M.used.push("swing");
      A.face(), A.stop(1);
      A.tele(0.8);
      A.sound("growl", 0.6);
      yield A.once("swingW") * 0 + 0.8;
      A.once("swing");
      yield 0.1;
      A.sound("swing", 1);
      let hit = !1;
      for (let t = 0; t < 0.22; t += DT) { !hit && A.melee(200, 92, 2.1, { knock: 1.6, back: -20 }) && ((hit = !0), A.sound("heavyHit", 0.9)); yield 0; }
      A.sound("bell", 0.5);
      yield 0.6;
      A.play("idle");
      yield 0.4;
    }
    // ── 내려찍기 ──
    function* slam() {
      M.used.push("slam");
      A.face(), A.stop(1);
      const tl = 0.85, x = e.cx + e.facing * 110;
      A.tele(tl);
      A.sound("growl", 0.7);
      warn(x, 140, 0, tl + 0.3);
      yield A.once("slamW") * 0 + tl;
      A.once("slam");
      yield 0.12;
      e.playerInRect(x - 70, e.body.y - 80, 140, 80) && (e.hit(1.6, !0, void 0, void 0, 1.6), A.sound("heavyHit", 1));
      A.shake(8), A.sound("thud", 1), A.sound("bell", 0.8);
      A.burst("chunk", 110, -4, 14, 0x5e554a), A.burst("dust", 110, -2, 12, 0x86806c);
      M.stuck = 1;
      for (let t = 0; t < 1.0; t += DT) (A.stop(0.3), yield 0);
      M.stuck = 0;
      A.play("idle");
      yield 0.5;
    }
    // ── 울림 파동 ──
    function* ring() {
      M.used.push("ring");
      A.face(), A.stop(1);
      const tl = 0.9, s = S();
      A.tele(tl);
      A.sound("rattle", 0.6);
      // 숨을 곳: 나와 가까운, 발타 반대편 기둥 그늘
      const ox = s?.ox ?? 0, pil = s ? standing(s).map((q) => ox + q.x) : [];
      const cover = pil.filter((x) => Math.abs(x - e.cx) > 60).sort((a, c) => Math.abs(a - A.p.cx) - Math.abs(c - A.p.cx))[0];
      host._bossSafe = cover != null ? { x: cover + Math.sign(cover - e.cx) * 34, t1: host.time.now / 1000 + tl + 0.8 } : null;
      yield A.once("ringW") * 0 + tl;
      A.once("ring");
      A.sound("bell", 1), A.shake(6);
      host.cameras.main.flash(120, 200, 210, 160);
      const bx = e.cx + e.facing * 60;
      if (cover == null) {
        // 기둥이 다 무너짐: 울림이 땅을 타고 낮게
        for (const d of [-1, 1]) wave(bx, d);
      } else {
        // 퍼지는 울림 고리 (그림) · 고리가 닿는 순간 기둥 뒤가 아니면 맞음
        const rr = host.add.circle(bx, gy() - 40, 10).setStrokeStyle(4, 0xe8f0d0, 0.8).setDepth(12);
        e.fz.temp.push(rr);
        let done = 0;
        M.ringW = 0;
        for (let t = 0; t < 1.6; t += DT) {
          const r = t * 450, p = A.p;
          rr.active && (rr.setRadius(Math.max(10, r)), rr.setAlpha(Math.max(0, 0.8 - t * 0.5)));
          // 고리가 다가오면 뛰어넘을 수 있음 (발이 땅에서 떨어져 있으면 지나감)
          const dd = Math.abs(p.cx - bx) - r;
          if (!M.ringW && dd < 45 && dd > 0) { M.ringW = 1; const n = host.time.now / 1000 + dd / 450; (host._bossWarn ??= []).push({ x: p.cx, w: 30, t0: n, t1: n + 0.2 }); }
          if (!done && !p.dead && Math.abs(p.cx - bx) < r) { done = 1; s && p.body.onGround !== !1 && Math.abs(p.body.y - gy()) < 12 && !shielded(s, bx, p.cx, p.body.y, gy()) && e.hit(1.0, !1, void 0, void 0, 1.2); }
          yield 0;
        }
        rr.active && rr.destroy();
        // 기둥에 금 · 무너짐
        if (s) for (const q of standing(s)) { q.hp--; q.spr.setTexture(pilTex(host, 1)); q.hp <= 0 && (host.fx.burst("chunk", ox + q.x, gy() - 30, 16, 0x6c6656), host.fx.burst("dust", ox + q.x, gy() - 10, 10, 0x86806c)); }
      }
      host._bossSafe = null;
      s && dropBell(host, s, A.p.cx);
      yield 0.5;
      A.play("idle");
      if (P() >= 1 && Math.abs(A.dx) < 210) return yield* swing();
      yield 0.5;
    }
    // ── 사슬 당기기: 종을 굴려 보냈다가 되끌어 옴 ──
    function* pull() {
      M.used.push("pull");
      A.face(), A.stop(1);
      const dir = e.facing, [L0, L1] = lim();
      A.tele(0.7);
      A.sound("rattle", 0.7);
      yield A.once("pullW") * 0 + 0.7;
      A.sound("swing", 1);
      const x0 = e.cx + dir * 70, end = dir > 0 ? Math.min(L1, x0 + 420) : Math.max(L0, x0 - 420), T0 = Math.abs(end - x0) / 360;
      const roll = (from, to, T, cb) => A.shoot({ sprite: "p_rock", speed: 0, gravity: 0, life: T, radius: 12 }, from, gy() - 16, to > from ? 0 : Math.PI, 1.2, { opts: { vx: (to - from) / T, vy: 0, scale: 2.4, tint: 0x6a8a5c, onDone: cb } });
      A.play("pull");
      roll(x0, end, T0, () => !e.dead && (A.sound("bell", 0.6), host.fx.burst("dust", end, gy() - 4, 6, 0x86806c)));
      for (let t = 0; t < T0 + 0.35; t += DT) (A.stop(1), yield 0);
      // 사슬을 당김: 굴러 돌아옴
      A.once("pull");
      A.sound("growl", 0.8);
      roll(end, e.cx + dir * 60, T0 * 0.9, null);
      for (let t = 0; t < T0 * 0.9 + 0.1; t += DT) (A.stop(1), yield 0);
      A.play("idle");
      yield 0.6;
    }
    cool(e, "swing", 0.5, 1), cool(e, "slam", 1.5, 2.5), cool(e, "ring", 3, 4), cool(e, "pull", 4, 5);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      if (!A.ground) { yield 0; continue; }
      sfx();
      e.aggro = !0;
      const d = Math.abs(A.dx);
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "swing") && d < 190 && opt.push(["swing", 3]);
        ready(e, "slam") && d > 50 && d < 220 && opt.push(["slam", 2]);
        ready(e, "ring") && opt.push(["ring", d > 200 ? 2 : 1]);
        ready(e, "pull") && d > 180 && opt.push(["pull", 1.8]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.8 : 1;
      if (pick === "swing") (yield* swing(), cool(e, "swing", 2.6 * k, 3.4 * k));
      else if (pick === "slam") (yield* slam(), cool(e, "slam", 4 * k, 5.5 * k));
      else if (pick === "ring") (yield* ring(), cool(e, "ring", 8 * k, 10 * k));
      else if (pick === "pull") (yield* pull(), cool(e, "pull", 6 * k, 8 * k));
      else {
        if (d > 120) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P() >= 1 ? 1.2 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.45 : 0.65;
    }
  },
});
