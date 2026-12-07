// ④ 미러딥 보스 · 거울 기사 이레 (그림 pire.js) — 품질 계획 6-3
//   방: 거울 회랑. 선 거울 셋 — 거울마다 이레의 비친 모습(분신)이 걸어 나와 한 번 베고 다시 스러짐
//   거울을 깨면 그 거울에선 분신이 안 나오지만, 깨진 조각이 바닥에 한동안 깔림(밟으면 베임)
//   공격 (모두 내가 든 무기 계열의 꼴로)
//     세 번 치기: 검 = 빠른 세 번 · 대검 = 느리고 넓은 세 번(셋째는 내려찍어 물결) · 창 = 두 번 찌르고 몸 날려 길게
//                 활 = 물러나 곧게 두 발 · 셋째는 높이 쏘아 내 자리로 떨어지는 세 발
//     반사  : 거울 방패를 들어 막음(0.5 예고) — 막는 동안 치면 그 힘이 내게 되돌아옴
//     조각 비: 무기를 들어 올림(0.9) → 천장에서 거울 조각이 표시된 줄마다 떨어짐
//   2단계 (50%): 분신이 둘까지 · 더 자주 · 예고가 조금 짧아짐
import { register } from "./core.js";
import { pxIre, pxMirror } from "./pire.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";
import { weaponArch } from "../items.js";

const ID = "gb_ire", ECHO = "gb_ireecho", MIR = "gb_iremirror";
const MIR_U = [0.16, 0.5, 0.84];
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
// 내 무기 계열 → 이레의 무기 꼴
const FAM_OF = { sword: "sw", dual: "sw", gauntlet: "sw", greatsword: "gr", hammer: "gr", scythe: "gr", spear: "sp", bow: "bw", crossbow: "bw", staff: "bw" };
export function ireFam(sc) {
  if (globalThis.__ireFam) return globalThis.__ireFam;
  const w = sc?.fr?.equip?.weapon;
  if (!w) return "sw";
  const id = w.tier === 0 ? w.id : w.primary ?? w.id;
  return FAM_OF[weaponArch(id)?.[0]] ?? "sw";
}
const echoes = (S) => (S?.ire?.echo ?? []).filter((k) => !k.dead);
function setup(sc, S) {
  if (S.ire) return S.ire;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.ire = { mir: MIR_U.map((u) => ({ x: b.x0 + W * u, dev: null, broke: 0 })), echo: [], shards: [], eT: 5 };
  return S.ire;
}
// 깨진 거울 조각: 바닥에 18초 — 밟으면 조금 베임 (위험 지대)
function shatter(sc, S, q) {
  const b = S.rm.b, x = (S.ox ?? 0) + q.x;
  q.broke = 1;
  sc.fx.burst("glow", x, b.y - 60, 20, 0xd8eeff), sc.fx.burst("rise", x, b.y - 40, 14, 0xffffff);
  sc.cameras.main.shake(160, 0.004);
  const atk = S.boss?.atk ?? 10;
  (sc._foeZones ??= []).push({ x, y: b.y, w: 60, t: 18, mult: 0.12, el: "phys", atk, cd: 0, kind: "ice", fxT: 0 });
  const g = sc.add.graphics().setDepth(8.6);
  for (let i = 0; i < 9; i++) {
    const sx = x + (Math.random() - 0.5) * 56, w = 3 + Math.random() * 4, h = 2 + Math.random() * 4;
    g.fillStyle(Math.random() < 0.5 ? 0xbcd6e6 : 0x7896b0, 0.9).fillTriangle(sx - w, b.y, sx + w, b.y, sx + (Math.random() - 0.5) * w, b.y - h);
  }
  S.ire.shards.push({ g, t: 18 });
}
const BOSS = {
  id: ID,
  name: "거울 기사 이레",
  phases: [0.5],
  spawnIn: 220,
  hp: 5.5,
  tick(sc, S) {
    const e = S.boss, R = setup(sc, S), b = S.rm.b, ox = S.ox ?? 0;
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    for (const q of R.mir) {
      // 거울 세우기 (들어가는 동안엔 못 세움 → 될 때까지)
      if (!q.dev && !q.broke && !sc.bossIntro && S.locked && e && !e.dead) {
        const k = sc.spawnEnemy(MIR, Math.round(ox + q.x), b.y - 2, { summoned: !0, noGold: !0, force: !0 });
        k && ((k.maxHp = k.hp = Math.max(1, Math.round(k.maxHp * 0.35))), (q.dev = k));
      }
      if (q.dev?.removed && !q.broke) q.dev = null;
      if (!q.broke && q.dev && q.dev.dead) shatter(sc, S, q);
      if (!q.broke && q.dev && !q.dev.dead) (q.dev.body.vx = 0), Math.random() < 0.03 && sc.fx.burst("glow", ox + q.x + (Math.random() - 0.5) * 30, b.y - 30 - Math.random() * 60, 1, 0xe4f2fa);
    }
    for (let i = R.shards.length - 1; i >= 0; i--) { const q = R.shards[i]; q.t -= dt; q.g.setAlpha(Math.min(1, q.t * 0.5)); q.t <= 0 && (q.g.destroy(), R.shards.splice(i, 1)); }
    // 분신: 깨지지 않은 거울에서 차례로 걸어 나옴
    if (e && !e.dead && !sc.bossIntro && S.mode !== "slow" && S.mode !== "dying") {
      const P2 = (S.phase ?? 0) >= 1, live = R.mir.filter((q) => !q.broke && q.dev && !q.dev.dead);
      R.eT -= dt;
      if (R.eT <= 0 && live.length && echoes(S).length < (P2 ? 2 : 1)) {
        const p = sc.player, q = live.sort((a, c) => Math.abs(ox + a.x - p.cx) - Math.abs(ox + c.x - p.cx))[Math.random() < 0.6 ? 0 : live.length - 1];
        const k = sc.spawnEnemy(ECHO, Math.round(ox + q.x), b.y - 2, { summoned: !0, noGold: !0, force: !0 });
        k && ((k.maxHp = k.hp = 1), R.echo.push(k), sc.fx.burst("glow", k.cx, b.y - 60, 14, 0xd8eeff));
        R.eT = (P2 ? 5 : 8) + Math.random() * 2;
      }
    }
    for (const k of R.echo) k._gone && !k.dead && !k.removed && k.remove?.();
    R.echo = R.echo.filter((k) => !k.dead || (k._puff ? 0 : ((k._puff = 1), sc.fx.burst("glow", k.cx, b.y - 50, 14, 0xd8eeff), 0)));
    sc._bossKnots = R.mir.filter((q) => !q.broke && q.dev && !q.dev.dead).map((q) => ({ x: q.dev.cx, y: q.dev.body.y - 30, e: q.dev }));
  },
  phase(sc, e, n, S) {
    e.fz && (e.fz.sfx = "_c1");
    sc.cameras.main.flash(200, 216, 238, 255);
    sc.cameras.main.shake(300, 0.005);
    S.ire && (S.ire.eT = 1.5);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.ire;
    if (R) {
      for (const k of echoes(S)) k.remove?.();
      for (const q of R.mir) q.dev && !q.dev.dead && q.dev.remove?.();
      for (const q of R.shards) q.g.destroy();
    }
    S.ire = null;
    sc._bossKnots = null;
  },
};
BOSS_OF.g2_2 = BOSS;

register(MIR, {
  ...pxMirror,
  speed: 0, sight: 0, heavy: 1,
  *brain(e, A) {
    for (;;) (A.play("idle"), (e.body.vx = 0), yield 0.2);
  },
});

// 비친 모습: 거울에서 나와 한 번 벰 (이레가 쉬는 동안만) → 스러짐. 피해는 이레의 힘으로
register(ECHO, {
  ...pxIre,
  speed: 110, sight: 900, heavy: 1,
  *brain(e, A) {
    const host = e.host, fam = ireFam(host);
    e.sprite?.setAlpha?.(0.55), e.sprite?.setTint?.(0xbfe6ff);
    A.play("idle");
    yield 0.4;
    let life = 0;
    for (;;) {
      const boss = room(e)?.boss;
      if (!boss || boss.dead || host.bossIntro || life > 5) break;
      const ban = boss.fz?.anim?.name ?? "";
      A.face();
      const d = Math.abs(A.dx);
      if (d < 170 && /^(idle|move)$/.test(ban)) {
        // 한 번 베기 (검 꼴이면 앞 150 · 창 190 · 대검 175 · 활은 곧게 한 발)
        boss.fz?.mem.used?.push("echo");
        A.stop(1);
        const fw = { sw: 150, gr: 175, sp: 190, bw: 0 }[fam], n = host.time.now / 1000;
        fw && (host._bossWarn ??= []).push({ x: e.cx + e.facing * (fw / 2 - 10), w: fw + 20, t0: n, t1: n + 1.1 });
        A.tele(0.85);
        yield A.once(fam + "W") * 0 + 0.85;
        A.once(fam + "1");
        A.sound("swing", 0.7);
        if (fw) e.playerInRect(e.facing > 0 ? e.cx - 10 : e.cx - fw + 10, e.body.y - 96, fw, 96) && boss.hit(0.8, !0, void 0, void 0, 1);
        else A.shoot({ sprite: "p_arrow", speed: 380, gravity: 0, life: 2, radius: 5 }, e.cx + e.facing * 30, e.body.y - 60, e.facing > 0 ? 0 : Math.PI, 0.6, { opts: { tint: 0xd8eeff } });
        yield 0.7;
        break;
      }
      if (d > 140) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed));
      else (A.play("idle"), A.stop(0.3));
      life += DT;
      yield 0;
    }
    host.fx.burst("glow", e.cx, e.body.y - 50, 14, 0xd8eeff);
    // 스러짐: 방 tick 에서 치움 (제 머릿속에서 지우면 같은 프레임 그림에서 터짐)
    e._gone = 1;
    for (;;) (A.stop(1), e.sprite?.setAlpha?.(0), yield 1);
  },
});

register(ID, {
  ...pxIre,
  speed: 90, sight: 900, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (M?.guard) {
      // 반사: 막는 동안 친 힘이 그대로 되돌아옴
      const now = e.host.time.now / 1000;
      if (!(M.rT > now)) (M.rT = now + 0.5), e.hit(0.7, !0, void 0, void 0, 1.2), e.host.fx.burst("glow", e.cx + e.facing * 30, e.body.y - 70, 10, 0xe8fbff);
      return 0;
    }
    return M?.open ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 40, ox + s.rm.b.x1 - 40]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const tk = () => (P() >= 1 ? 0.85 : 1);
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.4), A.shake(2);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    const wave = (x, d) => A.shoot({ sprite: "p_wave", speed: 0, gravity: 0, life: 1.4, radius: 8 }, x, gy() - 9, d > 0 ? 0 : Math.PI, 0.8, { opts: { vx: d * 270, vy: 0, scale: 1.5, tint: 0xd8eeff } });
    // 한 번 치기: 앞으로 디디며 → 앞 fw 칸
    function* hit(nm, fw, h, mult, step, sp = 200) {
      A.once(nm);
      for (let t = 0; t < step; t += DT) (A.walk(e.facing, sp, { climb: !1 }), yield 0);
      A.stop(1);
      A.sound("swing", 1);
      A.melee(fw, h, mult, { knock: 1.2, back: -14 }) && A.sound("heavyHit", 0.8);
    }
    // ── 세 번 치기 (무기 꼴마다) ──
    function* combo() {
      const f = ireFam(host);
      M.used.push("combo");
      A.face(), A.stop(1);
      if (f === "sw") {
        M.reach = 210;
        A.tele(0.9 * tk()), A.sound("growl", 0.4);
        yield A.once("swW") * 0 + 0.9 * tk();
        yield* hit("sw1", 140, 100, 1.0, 0.05);
        yield 0.45;
        A.face();
        yield* hit("sw2", 125, 100, 1.0, 0.03);
        yield 0.3;
        A.face(), A.tele(0.85 * tk());
        warn(e.cx + e.facing * 80, 180, 0, 0.85 * tk() + 0.3);
        M.fin = 1;
        yield 0.85 * tk();
        M.reach = 210;
        yield* hit("sw3", 130, 110, 1.3, 0.06, 240);
        M.fin = 0;
        host.fx.burst("dust", e.cx + e.facing * 90, gy() - 4, 10, 0xb8c8d4);
        M.open = 1, M.reach = 0;
        yield 0.75;
      } else if (f === "gr") {
        M.reach = 240;
        A.tele(1.0 * tk()), A.sound("growl", 0.5);
        yield A.once("grW") * 0 + 1.0 * tk();
        yield* hit("gr1", 185, 110, 1.2, 0.12, 160);
        yield 0.55;
        A.face();
        yield* hit("gr2", 185, 110, 1.2, 0.1, 160);
        yield 0.35;
        A.face(), A.tele(0.65 * tk());
        warn(e.cx + e.facing * 90, 200, 0, 0.65 * tk() + 0.4);
        yield 0.65 * tk();
        A.once("gr3");
        yield 0.12;
        A.shake(5), A.sound("thud", 1);
        A.melee(190, 110, 1.5, { knock: 1.4, back: -14 });
        wave(e.cx + e.facing * 60, e.facing);
        P() >= 1 && wave(e.cx - e.facing * 30, -e.facing);
        host.fx.burst("dust", e.cx + e.facing * 100, gy() - 4, 16, 0xb8c8d4);
        // 박힌 칼을 뽑는 동안 빈틈
        M.open = 1, M.reach = 0;
        yield 1.0;
      } else if (f === "sp") {
        M.reach = 240;
        A.tele(0.8 * tk()), A.sound("growl", 0.4);
        yield A.once("spW") * 0 + 0.8 * tk();
        yield* hit("sp1", 200, 70, 1.0, 0.06);
        yield 0.45;
        A.face();
        yield* hit("sp2", 200, 70, 1.0, 0.06);
        yield 0.3;
        // 셋째: 몸을 날려 길게
        A.face(), A.tele(0.6 * tk());
        const [L0, L1] = lim(), x0 = e.cx, x1 = Math.max(L0, Math.min(L1, x0 + e.facing * 150));
        warn((x0 + x1) / 2 + e.facing * 110, Math.abs(x1 - x0) + 220, 0, 0.6 * tk() + 0.4);
        M.reach = 360;
        yield 0.6 * tk();
        A.once("sp3");
        A.sound("swing", 1);
        let hitp = !1;
        for (let t = 0; t < 0.16; t += DT) {
          e.body.x += ((x1 - x0) * DT) / 0.16;
          !hitp && e.playerInRect(Math.min(x0, e.cx + e.facing * 200) - 10, e.body.y - 80, Math.abs(e.cx - x0) + 220, 80) && ((hitp = !0), e.hit(1.3, !0, void 0, void 0, 1.2));
          yield 0;
        }
        A.stop(1);
        M.open = 1, M.reach = 0;
        yield 0.8;
      } else {
        // 활: 가까우면 먼저 뒤로 뛰어 거리를 벌림
        M.reach = 0;
        if (Math.abs(A.dx) < 160) {
          const [L0, L1] = lim(), back = -Math.sign(A.dx) || -e.facing;
          if ((back > 0 ? L1 - e.cx : e.cx - L0) > 120) { A.play("move"); for (let t = 0; t < 0.45; t += DT) (A.walk(back, 240, { climb: !1 }), yield 0); A.stop(1); }
        }
        A.face();
        const arrow = (ang, sp, g, m) => A.shoot({ sprite: "p_arrow", speed: sp, gravity: g, life: 2.4, radius: 5 }, e.cx + e.facing * 34, e.body.y - 66, ang, m, { opts: { tint: 0xd8eeff, scale: 1.2 } });
        A.tele(0.7 * tk()), A.sound("growl", 0.4);
        yield A.once("bwW") * 0 + 0.7 * tk();
        for (const nm of ["bw1", "bw2"]) {
          A.face(), A.once(nm), A.sound("swing", 0.8);
          const dy = A.p.body.y - 20 - (e.body.y - 66);
          arrow(Math.atan2(dy, A.p.cx - e.cx), 420, 0, 0.9);
          yield 0.6;
        }
        // 셋째: 높이 쏘아 내 자리로 떨어지는 세 발
        A.face(), A.tele(0.5 * tk());
        yield 0.5 * tk();
        A.once("bw3"), A.sound("swing", 1);
        const px = A.p.cx;
        for (const o of [-60, 0, 60]) {
          const tx = px + o, dx = tx - e.cx, T = 1.1, g = 600;
          A.shoot({ sprite: "p_arrow", speed: 0, gravity: g, life: 2.4, radius: 5 }, e.cx + e.facing * 30, e.body.y - 90, 0, 0.8, { opts: { vx: dx / T, vy: (gy() - 10 - (e.body.y - 90) - 0.5 * g * T * T) / T, tint: 0xd8eeff, scale: 1.2 } });
        }
        M.open = 1;
        yield 0.9;
      }
      M.open = 0, M.reach = 0;
      A.play("idle");
    }
    // ── 반사 ──
    function* guard() {
      M.used.push("guard");
      A.face(), A.stop(1);
      A.tele(0.5);
      A.sound("rattle", 0.6);
      yield A.once("guardW") * 0 + 0.5;
      A.play("guard");
      M.guard = 1;
      const T = P() >= 1 ? 2.2 : 1.8;
      for (let t = 0; t < T; t += DT) (A.stop(1), A.face(), Math.random() < 0.2 && host.fx.burst("glow", e.cx + e.facing * 30, e.body.y - 70 + (Math.random() - 0.5) * 50, 1, 0xe8fbff), yield 0);
      M.guard = 0;
      A.play("idle");
      yield 0.4;
    }
    // ── 조각 비 ──
    function* rain() {
      M.used.push("rain");
      A.face(), A.stop(1);
      const tl = 0.9 * tk();
      A.tele(tl), A.sound("rattle", 0.7);
      A.once("rainW");
      const [L0, L1] = lim(), n = P() >= 1 ? 7 : 5;
      // 줄마다 거리를 두고, 내 근처 한 칸은 반드시 비어 있게
      const xs = [], gap = A.p.cx + (Math.random() < 0.5 ? -1 : 1) * (50 + Math.random() * 40);
      for (let tries = 0; xs.length < n && tries < 80; tries++) {
        const x = L0 + Math.random() * (L1 - L0);
        if (Math.abs(x - gap) < 50 || xs.some((q) => Math.abs(q - x) < 80)) continue;
        xs.push(x);
      }
      xs.length < n && xs.push(A.p.cx);
      for (const x of xs) warn(x, 44, tl, tl + 0.9);
      yield tl;
      A.once("rain");
      A.sound("swing", 0.8);
      for (const x of xs) {
        A.shoot({ sprite: "p_icicle", speed: 0, gravity: 900, life: 2.2, radius: 7 }, x, gy() - 320, Math.PI / 2, 0.9, { opts: { vx: 0, vy: 120, tint: 0xd8eeff, scale: 1.3, onDone: (pr) => host.fx.burst("glow", pr.x, gy() - 6, 8, 0xe4f2fa) } });
        yield 0.04;
      }
      yield 0.8;
      A.play("idle");
    }
    cool(e, "combo", 0.5, 1), cool(e, "guard", 4, 6), cool(e, "rain", 6, 8);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      if (!A.ground) { yield 0; continue; }
      e.aggro = !0;
      const d = Math.abs(A.dx), f = ireFam(host);
      A.face();
      const near = f === "bw" ? d < 420 : f === "sp" ? d < 220 : f === "gr" ? d < 200 : d < 170;
      const pick = (() => {
        const opt = [];
        ready(e, "combo") && near && opt.push(["combo", 3]);
        ready(e, "guard") && d < 200 && opt.push(["guard", 1]);
        ready(e, "rain") && opt.push(["rain", 1.2]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.75 : 1;
      if (pick === "combo") (yield* combo(), cool(e, "combo", 2.6 * k, 3.4 * k));
      else if (pick === "guard") (yield* guard(), cool(e, "guard", 8 * k, 11 * k));
      else if (pick === "rain") (yield* rain(), cool(e, "rain", 10 * k, 13 * k));
      else {
        const want = f === "bw" ? 260 : f === "sp" ? 180 : 140;
        if (d > want + 30) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed));
        else if (d < want - 90) (A.play("move"), A.walk(-Math.sign(A.dx) || 1, e.speed * 0.7));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.45 : 0.65;
    }
  },
});
