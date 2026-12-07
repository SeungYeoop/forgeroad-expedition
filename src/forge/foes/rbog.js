// ④ 블랙마시 보스 · 두꺼비 탄 늪할멈 (그림 pbog.js) — 품질 계획 6-3
//   방: 검은 늪 바닥. 썩은 나무 둔덕 둘(올라설 수 있음). 늪물이 때때로 차오름 —
//       물이 차는 동안(6초) 바닥에 서 있으면 발이 빠져 느려짐 → 둔덕 위로 피함
//   공격 (1단계: 할멈이 두꺼비 등에서)
//     혀 낚아채기: 두꺼비가 입을 벌림(0.7) → 앞 200px로 혀가 튀어나옴(바닥 예고선) — 턱 밑으로 붙거나 멀리
//     뛰어 깔기  : 웅크림(1.0, 떨어질 자리 표시 160px) → 내 자리로 뛰어올라 깔아뭉갬. 물이 찼거나 2단계면 물결이 양옆으로
//     솥 던지기  : 할멈이 단지를 높이 던짐 → 떨어진 자리에 늪 웅덩이(3초, 밟으면 느려짐)
//     저주 인형  : 할멈이 짚 인형을 쳐듦(1.0) → 내 근처 땅에 인형이 꽂힘. 인형이 있는 동안 두꺼비는 잘 안 다치고(0.35배),
//                  인형이 2.5초마다 내 발밑에 저주 자국(0.8 뒤 터짐) — 인형을 부수면 풀림
//   연타 반격: 1초 안에 네 대 맞으면 몸으로 들이받음(0.35 · 몸 둘레) — 끊어 치기
//   2단계 (50%): 할멈이 내려서 따로 싸움(단지 · 인형) — 두꺼비는 더 자주 뛰어 깔기
import { register } from "./core.js";
import { pxBog, pxHag, pxDoll } from "./pbog.js";
import { DT, ready, cool, CHILL, POIS } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_bog", HAG = "gb_boghag", DOLL = "gb_bogdoll";
const PL_U = [0.24, 0.76], PL_W = 96, PL_H = 40;
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
function moundTex(sc) {
  const key = "br_bogmound";
  if (sc.textures.exists(key)) return key;
  const W = PL_W + 16, H = PL_H + 8, c = document.createElement("canvas");
  c.width = W, c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#1c1810", g.beginPath(), g.moveTo(0, H), g.lineTo(6, 10), g.lineTo(20, 2), g.lineTo(W - 20, 1), g.lineTo(W - 6, 9), g.lineTo(W, H), g.closePath(), g.fill();
  g.fillStyle = "#2e2618";
  for (let i = 0; i < 7; i++) g.fillRect(8 + i * 14, 4 + (i % 3), 3, H - 8);
  g.fillStyle = "#3e4a1e", g.fillRect(14, 0, W - 28, 4);
  g.fillStyle = "#566428";
  for (let i = 0; i < 9; i++) g.fillRect(16 + i * 10, (i % 2), 4, 2);
  sc.textures.addCanvas(key, c);
  return key;
}
const hags = (S) => (S?.bog?.hag && !S.bog.hag.dead ? S.bog.hag : null);
function setup(sc, S) {
  if (S.bog) return S.bog;
  const b = S.rm.b, W = b.x1 - b.x0, ox = S.ox ?? 0;
  S.bog = {
    pl: PL_U.map((u) => ({ x: b.x0 + W * u, spr: sc.add.image(0, 0, moundTex(sc)).setOrigin(0.5, 0).setDepth(9) })),
    water: sc.add.rectangle(ox + b.x0 - 40, b.y + 6, W + 80, 1, 0x1a2a1c, 0.75).setOrigin(0, 1).setDepth(12.6),
    wl: 0, wT: 12, st: "low", zone: null, doll: null, dollT: 2.5, hag: null,
  };
  return S.bog;
}
const BOSS = {
  id: ID,
  name: "두꺼비 탄 늪할멈",
  phases: [0.5],
  spawnIn: 240,
  hp: 10,
  atk: 1.7,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, Wd = sc.world, e = S.boss;
    const R = setup(sc, S), dyn = Wd ? (Wd.dyn ??= []) : null;
    for (const q of R.pl) {
      q.spr.setPosition(Math.round(ox + q.x), b.y - PL_H - 2);
      dyn && dyn.push({ on: 1, x0: gx + q.x - PL_W / 2, x1: gx + q.x + PL_W / 2, y0: b.y - PL_H, y1: b.y - PL_H + 8 });
    }
    sc._bossPlats = R.pl.map((q) => ({ x: ox + q.x, w: PL_W, y: b.y - PL_H, on: !0 }));
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    // ── 늪물: 낮음 → 차오름(2초) → 참(6초) → 빠짐(2초) ──
    const live = e && !e.dead && !sc.bossIntro && S.mode !== "slow" && S.mode !== "dying";
    if (live) {
      R.wT -= dt;
      const p = sc.player;
      if (R.st === "low" && R.wT <= 0) {
        R.st = "rise", R.wT = 2;
        const q = R.pl.slice().sort((a, c) => Math.abs(ox + a.x - p.cx) - Math.abs(ox + c.x - p.cx))[0];
        sc._bossSafe = { x: ox + q.x, y: b.y - PL_H, t1: sc.time.now / 1000 + 8 };
      } else if (R.st === "rise" && R.wT <= 0) {
        R.st = "high", R.wT = 6;
        R.zone = { x: ox + (b.x0 + b.x1) / 2, y: b.y, w: b.x1 - b.x0, t: 6, mult: 0, el: "phys", st: CHILL(0.25, 0.6), atk: e.atk, cd: 0.5, kind: "slime", fxT: 0 };
        (sc._foeZones ??= []).push(R.zone);
      } else if (R.st === "high" && R.wT <= 0) (R.st = "fall"), (R.wT = 2), (sc._bossSafe = null);
      else if (R.st === "fall" && R.wT <= 0) (R.st = "low"), (R.wT = 14 + Math.random() * 4);
    }
    const want = R.st === "rise" ? 1 - R.wT / 2 : R.st === "high" ? 1 : R.st === "fall" ? R.wT / 2 : 0;
    R.wl += (want - R.wl) * 0.2;
    R.water.setPosition(ox + b.x0 - 40, b.y + 6).setSize(b.x1 - b.x0 + 80, 2 + R.wl * 26).setAlpha(0.55 + R.wl * 0.25);
    R.wl > 0.5 && Math.random() < 0.3 && sc.fx.burst("rise", ox + b.x0 + Math.random() * (b.x1 - b.x0), b.y - R.wl * 20, 1, 0x4a6a3c);
    // ── 저주 인형: 2.5초마다 내 발밑에 저주 자국 ──
    if (R.doll && R.doll.dead) (sc.fx.burst("dust", R.doll.cx, b.y - 20, 14, 0xb89438), (R.doll = null));
    if (R.doll && live) {
      R.doll.body.vx = 0;
      R.dollT -= dt;
      if (R.dollT <= 0) {
        R.dollT = 2.5;
        const x = sc.player.cx, n = sc.time.now / 1000;
        (sc._bossWarn ??= []).push({ x, w: 64, t0: n, t1: n + 1.0 });
        const mk = sc.add.ellipse(x, b.y - 1, 60, 8, 0x6a2a8a, 0.6).setDepth(8.6);
        sc.time.delayedCall(800, () => {
          mk.destroy();
          if (!e || e.dead || !R.doll) return;
          sc.fx.burst("rise", x, b.y - 10, 12, 0x8a4aaa);
          const p = sc.player;
          !p.dead && Math.abs(p.cx - x) < 34 && Math.abs(p.body.y - b.y) < 20 && e.hit(0.7, !1, void 0, void 0, 0.6);
        });
      }
    }
    sc._bossKnots = R.doll && !R.doll.dead ? [{ x: R.doll.cx, y: R.doll.body.y, e: R.doll }] : null;
  },
  phase(sc, e, n, S) {
    e.fz && (e.fz.mem.split = 1);
    sc.cameras.main.shake(300, 0.005);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.bog;
    if (R) {
      for (const q of R.pl) q.spr.destroy();
      R.water.destroy();
      R.zone && (R.zone.t = 0);
      R.doll && !R.doll.dead && R.doll.remove?.();
      R.hag && !R.hag.dead && R.hag.remove?.();
    }
    S.bog = null;
    sc._bossKnots = sc._bossPlats = sc._bossSafe = null;
  },
};
BOSS_OF.gm2_0 = BOSS;

register(DOLL, {
  ...pxDoll,
  speed: 0, sight: 0, heavy: 1,
  *brain(e, A) {
    for (;;) (A.play("idle"), (e.body.vx = 0), yield 0.2);
  },
});

// 할멈이 쓰는 두 가지 (등 위 · 내려선 뒤 같이 씀). who = 던지는 몸, boss = 두꺼비
function* potThrow(who, A, boss, nm) {
  const host = who.host, s = room(boss), gy = s?.rm.b.y ?? who.body.y;
  boss.fz?.mem.used?.push("pot");
  A.tele(0.6), A.sound("rattle", 0.5);
  yield A.once(nm + "W") * 0 + 0.6;
  A.once(nm);
  A.sound("swing", 0.7);
  const tx = A.p.cx + (Math.random() - 0.5) * 30, x0 = who.cx + who.facing * 10, y0 = who.body.y - (who === boss ? 150 : 80), T = 1.0, g = 700;
  boss.fz && (boss.fz.mem.potEnd = Math.max(boss.fz.mem.potEnd ?? 0, host.time.now / 1000 + T));
  A.shoot({ sprite: "p_rock", speed: 0, gravity: g, life: 2.5, radius: 7 }, x0, y0, 0, 0.7, {
    st: POIS(0.04, 1.5),
    opts: { vx: (tx - x0) / T, vy: (gy - 10 - y0 - 0.5 * g * T * T) / T, tint: 0x8a5a30, scale: 1.2, onDone: (pr) => {
      host.fx.burst("dust", pr.x, gy - 6, 10, 0x6a8a3c);
      !boss.dead && (host._foeZones ??= []).push({ x: pr.x, y: gy, w: 70, t: 3, mult: 0, el: "poison", st: CHILL(0.2, 0.5), atk: boss.atk, cd: 0.3, kind: "poison", fxT: 0 });
    } },
  });
  yield 0.5;
}
function* dollPlant(who, A, boss, nm) {
  const host = who.host, s = room(boss), R = s?.bog;
  if (!R || (R.doll && !R.doll.dead)) return;
  boss.fz?.mem.used?.push("doll");
  A.tele(1.0), A.sound("growl", 0.5);
  yield A.once(nm + "W") * 0 + 1.0;
  A.play(nm);
  const b = s.rm.b, ox = s.ox ?? 0, x = Math.max(ox + b.x0 + 40, Math.min(ox + b.x1 - 40, A.p.cx + (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 50)));
  const k = host.spawnEnemy(DOLL, Math.round(x), b.y - 2, { summoned: !0, noGold: !0, force: !0 });
  k && ((k.maxHp = k.hp = Math.max(1, Math.round(k.maxHp * 0.3))), (R.doll = k), (R.dollT = 2.0), host.fx.burst("rise", x, b.y - 30, 14, 0x8a4aaa));
  yield 0.6;
}

// 내려선 할멈 (2단계)
register(HAG, {
  ...pxHag,
  speed: 70, sight: 900, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    M.pot = 1.5, M.dl = 5;
    for (;;) {
      const boss = room(e)?.boss;
      if (!boss || boss.dead) { A.stop(1); yield 1; continue; } // 두꺼비가 죽으면 teardown 에서 치움
      if (!A.ground) { yield 0; continue; }
      A.face();
      M.pot -= DT, M.dl -= DT;
      const d = Math.abs(A.dx), bn = boss.fz?.anim?.name ?? "";
      const calm = /^(idle|move)/.test(bn);
      if (calm && M.dl <= 0) { yield* dollPlant(e, A, boss, "doll"); M.dl = 14; A.play("idle"); continue; }
      if (calm && M.pot <= 0) { yield* potThrow(e, A, boss, "throw"); M.pot = 4 + Math.random() * 1.5; A.play("idle"); continue; }
      if (d < 220) (A.play("move"), A.walk(-Math.sign(A.dx) || 1, e.speed));
      else if (d > 340) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed));
      else (A.play("idle"), A.stop(0.3));
      yield 0;
    }
  },
});

register(ID, {
  ...pxBog,
  speed: 85, sight: 900, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem, R = room(e)?.bog;
    // 연타 반격: 1초 안에 네 대 맞으면 몸으로 들이받아 쳐냄
    if (M) { const n = e.host.time.now / 1000; M.hits = (M.hits ?? []).filter((t) => n - t < 1.0); M.hits.push(n); M.hits.length >= 4 && (M.punish = 1); }
    return R?.doll && !R.doll.dead ? dmg * 0.35 : M?.open ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const solo = () => !!M.solo;
    const an = (k) => k; // 2단계: fz.sfx = "_s" 로 노파 없는 그림
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 70, ox + s.rm.b.x1 - 70]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const flooded = () => (S()?.bog?.wl ?? 0) > 0.6;
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.6), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    const wave = (x, d) => A.shoot({ sprite: "p_wave", speed: 0, gravity: 0, life: 1.4, radius: 8 }, x, gy() - 9, d > 0 ? 0 : Math.PI, 0.6, { opts: { vx: d * 260, vy: 0, scale: 1.6, tint: 0x4a6a3c } });
    // ── 혀 낚아채기 ──
    function* tongue() {
      M.used.push("tongue");
      // 솥이 떠 있으면 다 떨어질 때까지 (예고가 겹치지 않게)
      while (host.time.now / 1000 < (M.potEnd ?? 0) + 0.15) (A.play(an("idle")), A.stop(1), yield 0);
      A.face(), A.stop(1);
      A.tele(0.7), A.sound("growl", 0.6);
      A.once(an("tongueW"));
      warn(e.cx + e.facing * ((e.body.w ?? 180) / 2 + 24 + 100), 200, 0, 1.0); // 혀가 닿는 길(몸 끝 24px 밖부터 200px): 몸에 붙거나 멀리
      yield 0.7;
      A.once(an("tongue"));
      A.sound("swing", 1);
      const dir = e.facing, mx = e.cx + dir * ((e.body.w ?? 180) / 2 + 24);
      let caught = !1;
      for (let t = 0; t < 0.3; t += DT) {
        const reach = 200 * Math.min(1, t / 0.12);
        !caught && e.playerInRect(dir > 0 ? mx : mx - reach, gy() - 62, reach, 40) && ((caught = !0), e.hit(0.8, !0, void 0, void 0, 0.2));
        yield 0;
      }
      if (0 && caught && !A.p.dead) { // 끌어당겨 씹기는 뺌 (한 번에 두 대가 너무 아팠음)
        // 입으로 끌어당겨 씹음
        for (let t = 0; t < 0.3; t += DT) { const p = A.p; p.body.x += (mx - p.cx) * 0.25; yield 0; }
        A.sound("bite", 1);
        e.playerInRect(e.cx - 120, gy() - 100, 240, 100) && e.hit(0.6, !0, void 0, void 0, 1.4);
      }
      yield 0.6;
    }
    // ── 뛰어 깔기 ──
    function* crush() {
      M.used.push("crush");
      while (host.time.now / 1000 < (M.potEnd ?? 0) + 0.15) (A.play(an("idle")), A.stop(1), yield 0); // 항아리가 다 떨어진 뒤에 (예고 겹침 없게)
      A.face(), A.stop(1);
      const [L0, L1] = lim(), tx = Math.max(L0, Math.min(L1, A.p.cx));
      warn(tx, 160, 0, 1.0 + 0.8);
      A.tele(1.0), A.sound("growl", 0.7);
      yield A.once(an("jumpW")) * 0 + 1.0;
      A.play(an("jump"));
      A.sound("dash", 1);
      const x0 = e.cx, T = 0.7;
      for (let t = 0; t < T; t += DT) {
        const u = Math.min(1, t / T);
        e.body.x += ((tx - x0) * DT) / T;
        e.body.vy = 0;
        e.body.y = gy() - Math.sin(u * Math.PI) * 140;
        yield 0;
      }
      e.body.y = gy();
      A.once(an("land"));
      A.shake(7), A.sound("thud", 1);
      e.playerInRect(tx - 80, gy() - 70, 160, 70) && e.hit(1.7, !0, void 0, void 0, 1.4);
      host.fx.burst("dust", tx, gy() - 6, 20, 0x3a4a2a);
      if (flooded() || P() >= 1) for (const d of [-1, 1]) wave(tx + d * 70, d);
      M.open = 1;
      yield 0.9;
      M.open = 0;
    }
    // ── 할멈 내려섬 (2단계) ──
    function* split() {
      M.split = 0;
      const s = S();
      A.stop(1);
      M.solo = 1, (e.fz.sfx = "_s");
      A.play(an("idle"));
      if (s?.bog) {
        const k = host.spawnEnemy(HAG, Math.round(e.cx - e.facing * 120), gy() - 2, { summoned: !0, noGold: !0, force: !0 });
        k && ((k.maxHp = k.hp = Math.max(1, Math.round(e.maxHp * 0.12))), (s.bog.hag = k), host.fx.burst("dust", k.cx, gy() - 20, 14, 0x3a4a2a));
      }
      yield 0.8;
    }
    cool(e, "tongue", 0.5, 1), cool(e, "crush", 3, 4), cool(e, "pot", 2, 3), cool(e, "doll", 7, 9);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      if (!A.ground) { yield 0; continue; }
      e.aggro = !0;
      if (M.split) { yield* split(); continue; }
      if (M.punish) {
        // ── 몸 들이받기: 연타 반격 (예고 0.35 · 몸 둘레 110px) ──
        M.punish = 0, M.hits = [];
        M.used.push("shove");
        A.stop(1), A.tele(0.35), A.sound("growl", 0.8), A.play(an("jumpW"));
        warn(e.cx, (e.body.w ?? 180) + 120, 0, 0.5);
        for (let t = 0; t < 0.35; t += DT) (A.stop(1), yield 0);
        A.once(an("land")), A.sound("thud", 1), A.shake(4);
        e.playerInRect(e.cx - (e.body.w ?? 180) / 2 - 60, e.body.y - 90, (e.body.w ?? 180) + 120, 90) && e.hit(2.6, !0, void 0, void 0, 1.6);
        yield 0.5;
        continue;
      }
      const d = Math.abs(A.dx);
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "tongue") && d < 250 && d > 60 && opt.push(["tongue", 3]);
        ready(e, "crush") && opt.push(["crush", solo() ? 2.5 : 1.5]);
        !solo() && ready(e, "pot") && opt.push(["pot", 1.5]);
        !solo() && ready(e, "doll") && !S()?.bog?.doll && opt.push(["doll", 1]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.8 : 1;
      if (pick === "tongue") (yield* tongue(), cool(e, "tongue", 2.6 * k, 3.4 * k));
      else if (pick === "crush") (yield* crush(), cool(e, "crush", 6 * k, 8 * k));
      else if (pick === "pot") (A.stop(1), yield* potThrow(e, A, e, "throw"), cool(e, "pot", 5, 6.5));
      else if (pick === "doll") (A.stop(1), yield* dollPlant(e, A, e, "doll"), cool(e, "doll", 14, 17));
      else {
        if (d > 190) (A.play(an("move")), A.walk(Math.sign(A.dx) || 1, e.speed));
        else if (d < 90) (A.play(an("move")), A.walk(-Math.sign(A.dx) || 1, e.speed * 0.7));
        else (A.play(an("idle")), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play(an("idle"));
      yield P() >= 1 ? 0.45 : 0.65;
    }
  },
});
