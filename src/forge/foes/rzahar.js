// ④ 듄미스트 보스 · 세 그림자 자하르 (그림 pzahar.js) — 품질 계획 6-3
//   방: 신기루 모래밭. 자하르는 모래 분신 둘과 함께 셋이 나옴 — 진짜만 걸을 때 모래에 발자국이 남음
//   분신: 한 대 맞으면 모래로 흩어짐 · 순간 베기만 씀(진짜보다 약함)
//   공격 (진짜)
//     순간 베기: 칼을 뒤로 감춤(0.7, 앞 줄 표시) → 한 번에 170px 앞으로 미끄러지며 무릎 높이로 가름 (뛰어넘기)
//     교차 돌진: 칼을 옆구리에 붙임(0.6) → 낮게 달려 나를 지나 반대편까지 (뛰어넘기)
//     모래 벽  : 칼을 땅에 꽂음(0.8) → 모래가 한 박자 부풀었다가 물결로 양옆으로 밀려감(뛰어넘기) · 모래가 걷히면 셋이 자리를 바꿔 섬(분신 다시 둘)
//   3단계 (30%): 분신이 진짜에게 스며들어 하나가 됨 — 더 빠르고, 순간 베기를 두 번 이어 씀
import { register } from "./core.js";
import { pxZahar } from "./pzahar.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_zahar", ECHO = "gb_zaharecho";
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const echoes = (S) => (S?.zahar?.echo ?? []).filter((k) => !k.dead);
function spawnEchoes(sc, S, n) {
  const R = S.zahar, b = S.rm.b, ox = S.ox ?? 0, W = b.x1 - b.x0;
  for (const k of echoes(S)) k.remove?.();
  R.echo = [];
  for (let i = 0; i < n; i++) {
    const k = sc.spawnEnemy(ECHO, Math.round(ox + b.x0 + W * (0.2 + Math.random() * 0.6)), b.y - 2, { summoned: !0, noGold: !0, force: !0 });
    k && ((k.maxHp = k.hp = 1), R.echo.push(k), sc.fx.burst("dust", k.cx, b.y - 30, 12, 0xbaa06a));
  }
}
const BOSS = {
  id: ID,
  name: "세 그림자 자하르",
  phases: [0.6, 0.3],
  spawnIn: 220,
  hp: 19,
  tick(sc, S) {
    const e = S.boss, b = S.rm.b;
    const R = (S.zahar ??= { echo: [], prints: [], lx: null });
    if (e && !e.dead && !R.init && !sc.bossIntro) (R.init = 1), spawnEchoes(sc, S, 2);
    // 진짜만 발자국을 남김
    if (e && !e.dead && e.body.onGround && Math.abs(e.body.vx) > 20) {
      if (R.lx == null || Math.abs(e.cx - R.lx) > 22) {
        R.lx = e.cx;
        const g = sc.add.ellipse(e.cx + (R.prints.length % 2 ? 5 : -5), b.y - 1, 9, 3, 0x4e3e26, 0.8).setDepth(8.5);
        R.prints.push({ g, t: 2.5 });
      }
    }
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    for (let i = R.prints.length - 1; i >= 0; i--) { const q = R.prints[i]; q.t -= dt; q.g.setAlpha(Math.min(0.8, q.t * 0.5)); q.t <= 0 && (q.g.destroy(), R.prints.splice(i, 1)); }
    // 분신이 흩어지면 모래 터짐
    for (const k of R.echo) if (k.dead && !k._puff) (k._puff = 1), sc.fx.burst("dust", k.cx, b.y - 40, 16, 0xbaa06a);
  },
  phase(sc, e, n, S) {
    e.fz && (e.fz.sfx = n >= 2 ? "_c2" : "_c1");
    if (n >= 2) {
      // 하나로 합쳐짐: 분신이 모래가 되어 진짜에게 빨려 듦
      for (const k of echoes(S)) sc.fx.burst("dust", k.cx, k.body.y - 40, 16, 0xbaa06a), k.remove?.();
      sc.fx.burst("rise", e.cx, e.body.y - 50, 20, 0xffe0a0);
    }
    sc.cameras.main.shake(300, 0.005);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.zahar;
    if (R) { for (const k of echoes(S)) k.remove?.(); for (const q of R.prints) q.g.destroy(); }
    S.zahar = null;
  },
};
BOSS_OF.g2_m1 = BOSS;

// 순간 베기 (진짜 · 분신 같이 씀): who 가 베고, 피해는 진짜의 힘으로
function* cutMove(e, A, boss, mult, tl) {
  const host = e.host;
  A.face(), A.stop(1);
  const s = room(e), ox = s?.ox ?? 0, b = s?.rm.b;
  const L0 = b ? ox + b.x0 + 30 : e.cx - 400, L1 = b ? ox + b.x1 - 30 : e.cx + 400;
  boss && boss !== e && boss.fz?.mem?.used?.push("echo");
  const dir = e.facing, x0 = e.cx, x1 = Math.max(L0, Math.min(L1, x0 + dir * 170));
  e.fz.mem.cutDir = dir;
  const n = host.time.now / 1000;
  (host._bossWarn ??= []).push({ x: (x0 + x1) / 2 + dir * 20, w: Math.abs(x1 - x0) + 60, t0: n, t1: n + tl + 0.25 });
  A.tele(tl);
  A.sound("rattle", 0.5);
  yield A.once("cutW") * 0 + tl;
  A.once("cut");
  A.sound("swing", 1);
  let hit = !1;
  for (let t = 0; t < 0.12; t += DT) {
    e.body.x += ((x1 - x0) * DT) / 0.12;
    !hit && e.playerInRect(Math.min(x0 - dir * 10, e.cx + dir * 40), e.body.y - 34, Math.abs(e.cx - x0) + 50, 34) && ((hit = !0), (boss && !boss.dead ? boss : e).hit(mult, !0, void 0, void 0, 1.1));
    yield 0;
  }
  host.fx.burst("dust", e.cx, e.body.y - 4, 8, 0xbaa06a);
  A.stop(1);
  yield 0.6;
  A.play("idle");
}

register(ECHO, {
  ...pxZahar,
  speed: 90, sight: 900, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem;
    M.cd = 1.5 + Math.random() * 2;
    e.sprite && e.sprite.setAlpha?.(0.92);
    for (;;) {
      const boss = room(e)?.boss;
      if (!boss || boss.dead || e.host.bossIntro) { A.play("idle"), A.stop(1); yield 0; continue; }
      if (!A.ground) { yield 0; continue; }
      M.cd -= DT;
      A.face();
      const d = Math.abs(A.dx);
      // 한 번에 한 칼만: 진짜나 다른 분신이 베는 중이면 기다림
      const busy = [boss, ...echoes(room(e))].some((k) => k !== e && /^(cut|dash|wall)/.test(k.fz?.anim?.name ?? ""));
      if (M.cd <= 0 && !busy && d < 200 && d > 60) { yield* cutMove(e, A, boss, 0.7, 0.85); M.cd = 4 + Math.random() * 2.5; continue; }
      if (d > 170) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed));
      else if (d < 90) (A.play("move"), A.walk(-Math.sign(A.dx) || 1, e.speed * 0.6));
      else (A.play("idle"), A.stop(0.3));
      yield 0;
    }
  },
});

register(ID, {
  ...pxZahar,
  speed: 95, sight: 900, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 30, ox + s.rm.b.x1 - 30]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.4), A.shake(2);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    const wave = (x, d) => A.shoot({ sprite: "p_wave", speed: 0, gravity: 0, life: 1.9, radius: 7 }, x, gy() - 9, d > 0 ? 0 : Math.PI, 0.9, { opts: { vx: d * 190, vy: 0, scale: 1.6, tint: 0xbaa06a } });
    // ── 순간 베기 ──
    function* cut() {
      M.used.push("cut");
      // 너무 붙으면 모래를 차며 뒤로 미끄러져 거리를 벌린 뒤 벰
      if (Math.abs(A.dx) < 90) {
        const [L0, L1] = lim(), back = -Math.sign(A.dx) || -e.facing;
        if ((back > 0 ? L1 - e.cx : e.cx - L0) > 110) { A.play("move"); host.fx.burst("dust", e.cx, gy() - 4, 8, 0xbaa06a); for (let t = 0; t < 0.3; t += DT) (A.walk(back, 330, { climb: !1 }), yield 0); A.stop(1); }
      }
      yield* cutMove(e, A, e, 1.7, P() >= 2 ? 0.6 : 0.7);
      if (P() >= 2 && Math.abs(A.dx) < 220) { A.face(); yield* cutMove(e, A, e, 1.5, 0.55); }
      yield 0.3;
    }
    // ── 교차 돌진 ──
    function* dash() {
      M.used.push("dash");
      A.face(), A.stop(1);
      const tl = P() >= 2 ? 0.5 : 0.6, [L0, L1] = lim(), dir = e.facing;
      A.tele(tl);
      A.sound("growl", 0.5);
      yield A.once("dashW") * 0 + tl;
      A.play("dash");
      A.sound("dash", 1);
      const end = dir > 0 ? Math.min(L1, A.p.cx + 180) : Math.max(L0, A.p.cx - 180);
      let hit = !1;
      for (let t = 0; t < 1.4; t += DT) {
        A.walk(dir, 430, { climb: !1 });
        Math.random() < 0.5 && host.fx.burst("dust", e.cx - dir * 16, gy() - 3, 1, 0xbaa06a);
        !hit && e.playerInRect(e.cx - 24, gy() - 42, 48, 42) && ((hit = !0), e.hit(1.7, !0, void 0, void 0, 1.2));
        if ((e.cx - end) * dir >= 0) break;
        yield 0;
      }
      A.stop(1);
      yield 0.55;
      A.play("idle");
      yield 0.3;
    }
    // ── 모래 벽 · 자리 바꾸기 ──
    function* wall() {
      M.used.push("wall");
      A.face(), A.stop(1);
      A.tele(0.8);
      A.sound("rattle", 0.7);
      yield A.once("wallW") * 0 + 0.8;
      A.once("wall");
      A.shake(5), A.sound("thud", 0.9);
      { const n = host.time.now / 1000; for (const d of [-1, 1]) (host._bossWarn ??= []).push({ x: e.cx + d * 30, w: 30, t0: n + 0.2, t1: n + 0.5 }); }
      host.fx.burst("dust", e.cx, gy() - 20, 20, 0xbaa06a);
      // 모래가 한 박자 부풀었다가 양옆으로 밀려감
      for (let t = 0, w = 1; t < 0.9; t += DT) { A.stop(1); w && t >= 0.2 && ((w = 0), [-1, 1].forEach((d) => wave(e.cx + d * 30, d))); yield 0; }
      // 모래 바람 속에서 셋이 자리를 바꿈
      const s = S();
      if (s && P() < 2) {
        host.cameras.main.flash(160, 186, 160, 106);
        const [L0, L1] = lim();
        e.body.x = Math.max(L0, Math.min(L1, L0 + Math.random() * (L1 - L0))) - e.body.w / 2;
        echoes(s).length < 2 && spawnEchoes(host, s, 2);
        for (const k of echoes(s)) k.body.x = L0 + Math.random() * (L1 - L0) - k.body.w / 2;
        host.fx.burst("dust", e.cx, gy() - 30, 14, 0xbaa06a);
      }
      A.play("idle");
      yield 0.6;
    }
    cool(e, "cut", 0.5, 1), cool(e, "dash", 2, 3), cool(e, "wall", 5, 6);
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
        if (echoes(S()).some((k) => /^cut/.test(k.fz?.anim?.name ?? ""))) return null;
        ready(e, "cut") && d < 200 && opt.push(["cut", 3]);
        ready(e, "dash") && d > 140 && opt.push(["dash", 2]);
        ready(e, "wall") && P() < 2 && opt.push(["wall", 1.2]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 2 ? 0.7 : 1;
      if (pick === "cut") (yield* cut(), cool(e, "cut", 2.4 * k, 3.2 * k));
      else if (pick === "dash") (yield* dash(), cool(e, "dash", 5 * k, 6.5 * k));
      else if (pick === "wall") (yield* wall(), cool(e, "wall", 12, 15));
      else {
        if (d > 170) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P() >= 2 ? 1.3 : 1)));
        else if (d < 70) (A.play("move"), A.walk(-Math.sign(A.dx) || 1, e.speed * 0.7));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 2 ? 0.4 : 0.6;
    }
  },
});
