// ④ 스톤브리지 보스 · 다리지기 오른 (그림 porn.js) — 품질 계획 6-3
//   방: 바닥 위 64px에 돌다리 상판(판 48px짜리 여럿)이 걸려 있고, 양 끝은 한 칸 계단. 판은 실제로 뽑히고 금 가고 무너진다
//       판이 빠진 구멍으로 아래 물가에 떨어질 수 있다(다시 뛰어오를 수 있는 높이)
//   1단계 (100~50%) — 다리 위
//     팔 내려찍기 : 두 팔을 머리 위로(0.85) → 앞 150px 내려침, 그 자리 판에 금(이미 금 간 판은 부서져 떨어짐) · 팔이 박혀 1.1초 빈틈 — 피하기: 물러나기 · 등 뒤
//     돌 굴리기   : 웅크려 바위를 안음(0.8) → 상판을 따라 굴림 — 피하기: 뛰어넘기
//     판 던지기   : 허리 굽혀 발 앞의 판을 뽑음(0.9 · 구멍이 남음) → 머리 위로 → 내 자리로 던짐(노린 자리에 먼지) — 피하기: 표시 밖으로
//   2단계 (50% 아래): 상판이 오른 쪽부터 차례로 무너져 모두 물가로 떨어진다
//     내려찍기가 물결을 일으켜 바닥을 따라 양쪽으로 퍼짐(뛰어넘기) · 바위 둘을 잇달아 굴림 · 던질 돌은 무너진 더미에서 집음
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxOrn } from "./porn.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_orn";
const SL_W = 48, DECK = 64, SL_H = 12, STEP = 32; // 판 폭 · 상판 높이 · 두께 · 끝 계단 높이
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };

// ── 그림: 상판 판 (닳은 포석 둘 · 위에 이끼 · 옆면 갓돌) st 0 = 멀쩡 · 1 = 금 ──
function slabTex(sc, k, st) {
  const key = `br_ornslab_${k % 4}_${st}`;
  if (sc.textures.exists(key)) return key;
  const w = SL_W, h = SL_H + 10, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
  const S = [0x16130f, 0x2c2721, 0x443d34, 0x5e554a, 0x7a6f62, 0x968a7a, 0xb2a692];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      // 윗면 4줄 (밝음) · 옆면 (어두움, 갓돌 줄) · 아래 10px = 아치 받침 그늘
      if (y >= SL_H && (x < 4 || x > w - 5 || y > SL_H + 6 - Math.abs(x - w / 2) * 0.0)) { if (y - SL_H < 10 - Math.abs(x - w / 2) / 3 && (x + y) % 2 === 0) put(x, y, S[0]); continue; }
      const joint = x === 0 || x === w - 1 || x === (w >> 1) + ((k & 1) ? 4 : -4) && y > 4;
      let lv = y < 4 ? 5 : y < 6 ? 4 : 3 - Math.floor((y - 6) / 3);
      hs(x, y, k) > 0.88 && (lv -= 1), hs(x >> 2, y >> 1, k + 9) > 0.8 && (lv += 1);
      put(x, y, S[Math.max(0, Math.min(6, joint ? lv - 2 : lv))]);
      y === 4 && put(x, y, S[2]);
    }
  // 이끼 (윗면 가장자리)
  for (let x = 0; x < w; x++) hs(x, 3, k) > 0.7 && (put(x, 0, 0x40641f), hs(x, 4, k) > 0.6 && put(x, 1, 0x30501a));
  // 금
  if (st) { let x = 10 + (k % 3) * 9, y = 0; while (y < SL_H) { put(x, y, 0x0c0a08); y++; x += hs(x, y, k) > 0.6 ? 1 : hs(x, y, k + 1) > 0.6 ? -1 : 0; } for (let y2 = 0; y2 < 6; y2++) put(x + 6 + y2, 2 + y2 * 0.6, 0x0c0a08); }
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
// 교각 (상판 아래 장식, 충돌 없음 — 밑으로 지나다닐 수 있게 가늘게 보이는 아치 기둥)
function pierTex(sc) {
  const key = "br_ornpier";
  if (sc.textures.exists(key)) return key;
  const w = 14, h = DECK - SL_H, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col, a = 255) => { const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = a; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const row = Math.floor(y / 7), joint = y % 7 === 0 || (x + (row & 1) * 7) % 14 === 0; put(x, y, joint ? 0x1e1a16 : x < 3 ? 0x5e554a : x > w - 4 ? 0x2c2721 : 0x443d34, 200); }
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}

function deck(sc, S) {
  if (S.deck) return S.deck;
  const b = S.rm.b, x0 = b.x0 + 64, n = Math.floor((b.x1 - 64 - x0) / SL_W), off = x0 + (b.x1 - 64 - x0 - n * SL_W) / 2;
  S.deck = {
    slabs: Array.from({ length: n }, (_, i) => ({ x: off + i * SL_W + SL_W / 2, i, st: "ok", t: 0, dy: 0, v: 0, spr: sc.add.image(0, 0, slabTex(sc, i, 0)).setOrigin(0.5, 0).setDepth(9) })),
    steps: [b.x0 + 36, b.x1 - 36].map((x) => ({ x, on: 1, spr: sc.add.image(0, 0, slabTex(sc, 7, 0)).setOrigin(0.5, 0).setDepth(9).setScale(0.75, (STEP + 2) / (SL_H + 10)) })),
    piers: [],
    down: 0,
  };
  for (let i = 0; i < n; i += 4) S.deck.piers.push({ x: off + i * SL_W + SL_W / 2 + (i ? 0 : 6), spr: sc.add.image(0, 0, pierTex(sc)).setOrigin(0.5, 0).setDepth(8.9) });
  return S.deck;
}
const slabAt = (S, x) => S.deck?.slabs.find((q) => Math.abs(q.x - x) < SL_W / 2);
// 판 하나: 금 → 부서짐 · 뽑힘 · 무너짐
function crack(sc, S, q) {
  if (!q || q.st === "gone" || q.st === "fall") return;
  if (q.st === "crack") return fall(sc, S, q);
  q.st = "crack", q.spr.setTexture(slabTex(sc, q.i, 1));
  sc.fx.burst("chunk", (S.ox ?? 0) + q.x, S.rm.b.y - DECK, 4, 0x7a6f62);
}
function fall(sc, S, q) {
  if (q.st === "gone" || q.st === "fall") return;
  q.st = "fall", q.v = -60, q.dy = 0;
  sc.fx.burst("chunk", (S.ox ?? 0) + q.x, S.rm.b.y - DECK + 4, 8, 0x7a6f62), sc.fx.burst("dust", (S.ox ?? 0) + q.x, S.rm.b.y - DECK, 6, 0x968a7a);
}

const BOSS = {
  id: ID,
  name: "다리지기 오른",
  phases: [0.5],
  spawnIn: 230,
  hp: 12,
  tick(sc, S) {
    const W = sc.world, b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    const D = deck(sc, S), dyn = W ? (W.dyn ??= []) : null;
    for (const q of D.slabs) {
      if (q.st === "fall") {
        q.v += 1100 * dt, q.dy += q.v * dt;
        if (q.dy >= DECK - SL_H) (q.st = "gone"), sc.fx.burst("chunk", ox + q.x, b.y - 4, 6, 0x5e554a), sc.fx.burst("rise", ox + q.x, b.y - 4, 4, 0xa8d0e0);
      }
      q.spr.setVisible(q.st !== "gone" && q.st !== "held").setPosition(Math.round(ox + q.x), b.y - DECK + q.dy);
      (q.st === "ok" || q.st === "crack") && dyn && dyn.push({ on: 1, x0: gx + q.x - SL_W / 2, x1: gx + q.x + SL_W / 2, y0: b.y - DECK, y1: b.y - DECK + SL_H });
    }
    for (const s of D.steps) {
      s.spr.setVisible(!!s.on).setPosition(Math.round(ox + s.x), b.y - STEP);
      s.on && dyn && dyn.push({ on: 1, x0: gx + s.x - 18, x1: gx + s.x + 18, y0: b.y - STEP, y1: b.y });
    }
    for (const p of D.piers) p.spr.setVisible(!D.down).setPosition(Math.round(ox + p.x), b.y - DECK + SL_H);
    // 물가 (2단계): 바닥에 얕은 물 띠
    if (D.down && !D.water) D.water = sc.add.rectangle(0, 0, b.x1 - b.x0, 7, 0x3a6a88, 0.55).setOrigin(0, 1).setDepth(11);
    D.water && D.water.setPosition(ox + b.x0, b.y + 1);
    sc._bossPlats = D.slabs.map((q) => ({ x: ox + q.x, w: SL_W, y: b.y - DECK, on: q.st === "ok" || q.st === "crack", st: q.st }));
  },
  // 2단계: 상판이 보스 자리에서 양쪽으로 차례로 무너진다
  phase(sc, e, n, S) {
    if (n !== 1) return;
    const D = deck(sc, S), ox = S.ox ?? 0;
    D.down = 1;
    for (const q of D.slabs) { const dl = Math.abs(ox + q.x - e.cx) * 1.6; sc.time.delayedCall(dl, () => fall(sc, S, q)); }
    for (const s of D.steps) s.on = 0;
    sc.cameras.main.shake(900, 0.008);
  },
  // 처음 자리: 상판 위
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
    S && (e.body.y = S.rm.b.y - DECK - 1);
  },
  teardown(sc, S) {
    const D = S.deck;
    if (D) { for (const q of D.slabs) q.spr.destroy(); for (const s of D.steps) s.spr.destroy(); for (const p of D.piers) p.spr.destroy(); D.water?.destroy(); }
    S.deck = null;
    sc._bossPlats = null;
  },
};
BOSS_OF.g1_m1 = BOSS;

register(ID, {
  ...pxOrn,
  speed: 46, sight: 900, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.stuck ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const rb = () => { const s = S(); if (!s) return { x0: e.cx - 400, x1: e.cx + 400, y: e.body.y }; const ox = s.ox ?? 0; return { x0: ox + s.rm.b.x0, x1: ox + s.rm.b.x1, y: s.rm.b.y, ox }; };
    const bx = (x, m = 40) => { const r = rb(); return Math.max(r.x0 + m, Math.min(r.x1 - m, x)); };
    // 단계마다 금 그림
    const sfx = () => (e.fz.sfx = P() >= 1 ? "_c2" : e.hp < e.maxHp * 0.75 ? "_c1" : "");
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.7), A.shake(4);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 팔 내려찍기 ──
    function* slam() {
      M.used.push("slam");
      A.face(), A.stop(1);
      A.tele(0.85);
      A.sound("growl", 0.7);
      yield A.once("slamW", 7) * 0 + 0.85;
      A.once("slam");
      yield 0.12;
      A.melee(150, 64, 1.6, { knock: 1.4, back: -20 }) && A.sound("heavyHit", 0.9);
      A.shake(7), A.sound("thud", 1);
      A.burst("chunk", 110, -4, 12, 0x7a6f62), A.burst("dust", 110, -2, 14, 0x968a7a);
      const s = S();
      if (s?.deck && !s.deck.down) for (let dx = 50; dx <= 150; dx += SL_W) crack(host, s, slabAt(s, e.cx + e.facing * dx - (s.ox ?? 0)));
      // 2단계: 물결이 바닥을 따라 양쪽으로
      if (P() >= 1) for (const d of [-1, 1]) A.shoot({ sprite: "p_arrow", speed: 0, gravity: 0, life: 1.5, radius: 9 }, e.cx + d * 60, rb().y - 8, d > 0 ? 0 : Math.PI, 1.4, { opts: { vx: d * 300, vy: 0, scale: 1.8, tint: 0xa8d0e0 } });
      // 팔이 박힘: 빈틈
      M.stuck = 1;
      A.play("stuck");
      for (let t = 0; t < (P() >= 1 ? 0.9 : 1.1); t += DT) (A.stop(0.3), yield 0);
      M.stuck = 0;
      A.play("idle");
      yield 0.5;
    }
    // ── 돌 굴리기 ──
    function* roll() {
      M.used.push("roll");
      // 너무 가까우면 몇 걸음 물러나 굴릴 자리를 만든다
      if (Math.abs(A.dx) < 160) {
        const away = -(Math.sign(A.dx) || 1);
        A.play("move");
        for (let t = 0; t < 0.7 && Math.abs(A.dx) < 200; t += DT) (A.walk(away, 120, { climb: !1 }), yield 0);
        // 그래도 붙어 있으면 굴릴 자리가 없다: 내려찍기로 (돌이 발밑에서 생겨 피할 수 없게 되지 않게)
        if (Math.abs(A.dx) < 120) { M.used.pop(); return yield* slam(); }
      }
      A.face(), A.stop(1);
      A.tele(0.8);
      A.sound("dig", 0.7);
      yield A.once("rollW") * 0 + 0.8;
      const n = P() >= 1 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        A.once("roll");
        A.sound("rattle", 0.9);
        const y = e.body.y - 15;
        A.shoot({ sprite: "p_rock", speed: 0, gravity: 0, life: 3.2, radius: 10 }, e.cx + e.facing * 50, y, e.facing > 0 ? 0 : Math.PI, 1.1, { opts: { vx: e.facing * 270, vy: 0, scale: 2.6, tint: 0x8a7e6e, spin: 8 } });
        yield 1.0; // 한 번 뛰어 넘고 내려설 시간
      }
      A.play("idle");
      yield 0.6;
    }
    // ── 판 뽑아 던지기 ──
    function* hurl() {
      M.used.push("hurl");
      A.face(), A.stop(1);
      const tl = 0.9, s = S();
      A.tele(tl);
      A.sound("growl", 0.6);
      A.once("pullW");
      const tx = bx(A.p.cx + (Math.random() - 0.5) * 30), r = rb();
      // 노린 자리 높이: 그 자리에 판이 있으면 상판, 없으면 물가
      const tq = s?.deck && !s.deck.down ? slabAt(s, tx - (s.ox ?? 0)) : null, ty = tq && (tq.st === "ok" || tq.st === "crack") ? r.y - DECK : r.y;
      warn(tx, 92, 0, tl + 1.6);
      for (let k = 0; k < 4; k++) host.time.delayedCall(k * 260, () => host.fx.burst("dust", tx + (Math.random() - 0.5) * 60, ty - 3, 4, 0x968a7a));
      yield tl;
      // 발 앞 판을 뽑음 (상판이면 구멍이 남는다)
      if (s?.deck && !s.deck.down) { const q = slabAt(s, e.cx + e.facing * 40 - (s.ox ?? 0)); q && q.st !== "gone" && q.st !== "fall" && ((q.st = "gone"), host.fx.burst("chunk", e.cx + e.facing * 40, r.y - DECK, 8, 0x7a6f62)); }
      else A.burst("chunk", 40, -2, 8, 0x5e554a);
      yield A.once("lift");
      A.once("throw");
      yield 0.14;
      A.sound("swing", 1);
      const ox0 = e.cx + e.facing * 10, oy0 = e.body.y - 190, T0 = 0.95, g = 700;
      A.shoot({ sprite: "p_rock", speed: 0, gravity: g, life: T0 + 0.03, radius: 16 }, ox0, oy0, 0, 1.25, {
        opts: { vx: (tx - ox0) / T0, vy: (ty - 8 - oy0 - 0.5 * g * T0 * T0) / T0, scale: 3, tint: 0x968a7a, spin: 3, onDone: (pr) => {
          host.fx.burst("chunk", pr.x, pr.y, 14, 0x7a6f62), host.fx.burst("dust", pr.x, pr.y, 10, 0x968a7a), host.cameras.main.shake(200, 0.008);
          !e.dead && e.playerInRect(pr.x - 40, ty - 40, 80, 40) && e.hit(2.0, !0, void 0, void 0, 1.2);
          const s2 = S(); s2?.deck && !s2.deck.down && crack(host, s2, slabAt(s2, pr.x - (s2.ox ?? 0)));
        } },
      });
      yield 0.6;
      A.play("idle");
      yield 0.5;
    }
    cool(e, "slam", 0.5, 1), cool(e, "roll", 1.5, 2.5), cool(e, "hurl", 2.5, 3.5);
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
      const d = Math.abs(A.dx), dy = A.p.body.y - e.body.y;
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "slam") && d < 150 && Math.abs(dy) < 50 && opt.push(["slam", 3]);
        ready(e, "roll") && Math.abs(dy) < 40 && opt.push(["roll", d > 120 ? 2 : 1.2]);
        ready(e, "hurl") && opt.push(["hurl", d > 160 || Math.abs(dy) > 40 ? 2.4 : 0.8]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k2 = P() >= 1 ? 0.8 : 1;
      if (pick === "slam") (yield* slam(), cool(e, "slam", 3 * k2, 4 * k2));
      else if (pick === "roll") (yield* roll(), cool(e, "roll", 5 * k2, 6.5 * k2));
      else if (pick === "hurl") (yield* hurl(), cool(e, "hurl", 6 * k2, 8 * k2));
      else {
        // 상판 위에서는 구멍 앞에서 멈춘다 (빠지면 상판 밑에 갇힌다)
        const s = S(), r = rb(), dir = Math.sign(A.dx) || 1, q = s?.deck && !s.deck.down && e.body.y < r.y - DECK + 4 ? slabAt(s, e.cx + dir * 34 - (s.ox ?? 0)) : 1;
        const hole = q !== 1 && (!q || q.st === "gone" || q.st === "fall");
        if (d > 100 && !hole) (A.play("move"), A.walk(dir, e.speed * (P() >= 1 ? 1.25 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.5 : 0.7;
    }
  },
});
