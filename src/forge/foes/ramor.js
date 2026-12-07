// ④ 아워글래스 보스 · 모래지기 아모르 (그림 pamor.js) — 품질 계획 6-3
//   방: 모래시계 안쪽 같은 방. 한쪽 끝에 모래 더미(밟으면 발이 빠져 느려짐)
//   뒤집기: 아모르가 등의 모래시계를 머리 위로 돌리면 방이 뒤집힌 듯 흔들리고, 모래 더미가 반대쪽으로 쏟아져 쌓임
//          (옮겨 가는 동안 새 자리 위로 모래 줄기가 떨어짐 — 표시된 곳을 비킴)
//   공격
//     모래 칼 : 칼을 뒤로(0.75) → 앞 165px 가름. 2단계: 모래 초승달이 낮게 날아감(뛰어넘기)
//     느린 모래: 빈 손을 펴고(0.8) 내 발밑에 모래 소용돌이(4.5초) — 들어가면 느려짐
//     되감기  : 모래시계가 거꾸로 흐름(0.6) → 방금 했던 공격 자리로 미끄러져 돌아가 같은 공격을 한 번 더 (예고는 짧게)
//   2단계 (50%): 되감기가 두 번 이어짐 · 모래 칼 초승달
import { register } from "./core.js";
import { pxAmor } from "./pamor.js";
import { DT, ready, cool, CHILL } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_amor";
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const PILE_W = 150;
// 모래 더미: 그림(둔덕) + 느려지는 지대
function pileAt(sc, S, side) {
  const R = S.amor, b = S.rm.b, ox = S.ox ?? 0;
  R.side = side;
  const x = ox + (side < 0 ? b.x0 + PILE_W / 2 + 10 : b.x1 - PILE_W / 2 - 10);
  R.pileX = x;
  R.pile.clear();
  R.pile.fillStyle(0x8e682c, 1).fillEllipse(x, b.y + 2, PILE_W, 30);
  R.pile.fillStyle(0xae863e, 1).fillEllipse(x - 6, b.y, PILE_W * 0.8, 20);
  R.pile.fillStyle(0xcaa254, 1).fillEllipse(x - 12, b.y - 2, PILE_W * 0.45, 9);
  R.zone && (R.zone.t = 0);
  R.zone = { x, y: b.y, w: PILE_W - 20, t: 999, mult: 0, el: "phys", st: CHILL(0.45, 0.6), atk: 0, cd: 0, kind: "sand", fxT: 0 };
  (sc._foeZones ??= []).push(R.zone);
}
const BOSS = {
  id: ID,
  name: "모래지기 아모르",
  phases: [0.5],
  spawnIn: 220,
  hp: 13,
  atk: 5.0,
  tick(sc, S) {
    if (!S.amor) {
      S.amor = { pile: sc.add.graphics().setDepth(8.4), side: 1, zone: null, flipT: 16 };
      pileAt(sc, S, Math.random() < 0.5 ? -1 : 1);
    }
  },
  phase(sc, e, n, S) {
    e.fz && ((e.fz.sfx = "_c1"), (e.fz.mem.flipNow = 1));
    sc.cameras.main.shake(300, 0.005);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.amor;
    if (R) { R.pile.destroy(); R.zone && (R.zone.t = 0); }
    S.amor = null;
  },
};
BOSS_OF.g2_1 = BOSS;

register(ID, {
  ...pxAmor,
  speed: 80, sight: 900, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.open ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 40, ox + s.rm.b.x1 - 40]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.4), A.shake(2);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    const crescent = (d) => A.shoot({ sprite: "p_wave", speed: 0, gravity: 0, life: 1.3, radius: 6 }, e.cx + d * 165, gy() - 6, d > 0 ? 0 : Math.PI, 0.8, { opts: { vx: d * 240, vy: 0, scale: 1.5, tint: 0xcaa254 } });
    // ── 모래 칼 (re = 되감기: 예고 짧게) ──
    function* cut(re) {
      const tl = re ? 0.5 : 0.75;
      A.stop(1);
      M.reach = 230;
      A.tele(tl), A.sound("rattle", 0.5);
      yield A.once("cutW") * 0 + tl;
      A.once("cut");
      for (let t = 0; t < 0.1; t += DT) (A.walk(e.facing, 200, { climb: !1 }), yield 0);
      A.stop(1);
      A.sound("swing", 1);
      A.melee(165, 110, 1.2, { knock: 1.2, back: -14 }) && A.sound("heavyHit", 0.8);
      host.fx.burst("dust", e.cx + e.facing * 80, gy() - 30, 10, 0xcaa254);
      P() >= 1 && host.time.delayedCall(200, () => !e.dead && crescent(e.facing)); // 0.2초 뒤 낮게 (물러선 뒤 뛰어넘기)
      M.reach = 0, M.open = 1;
      yield 0.7;
      M.open = 0;
    }
    // ── 느린 모래 (re: 같은 자리에 다시) ──
    function* slow(re, x) {
      const tl = re ? 0.55 : 0.8;
      A.stop(1);
      A.tele(tl), A.sound("rattle", 0.6);
      A.once("slowW");
      const [L0, L1] = lim(), zx = Math.max(L0, Math.min(L1, x ?? A.p.cx)), w = P() >= 1 ? 190 : 160;
      warn(zx, w, tl, tl + 0.3);
      yield tl;
      A.play("slow");
      host.fx.burst("dust", zx, gy() - 8, 20, 0xcaa254);
      (host._foeZones ??= []).push({ x: zx, y: gy(), w, t: 4.5, mult: 0, el: "phys", st: CHILL(0.3, 0.8), atk: e.atk, cd: 0.4, kind: "sand", fxT: 0 });
      yield 0.6;
      A.play("idle");
      return zx;
    }
    function* doAtk(k, re) {
      if (k.kind === "cut") yield* cut(re);
      else yield* slow(re, k.x);
    }
    // ── 되감기: 방금 공격 자리로 미끄러져 돌아가 다시 ──
    function* rewind() {
      const k = M.last;
      if (!k) return;
      M.used.push("rew");
      A.stop(1);
      A.tele(0.6), A.sound("rattle", 0.8);
      yield A.once("rewW") * 0 + 0.6;
      for (let n = 0; n < (P() >= 1 ? 2 : 1); n++) {
        // 모래 자국을 거꾸로 밟으며 그 자리로
        const x0 = e.cx, dx = k.x0 - x0;
        e.sprite?.setAlpha?.(0.6);
        for (let t = 0; t < 0.35; t += DT) { e.body.x += (dx * DT) / 0.35; Math.random() < 0.6 && host.fx.burst("dust", e.cx, gy() - 20, 1, 0xcaa254); yield 0; }
        e.sprite?.setAlpha?.(1);
        e.facing = k.f;
        yield* doAtk(k, 1);
      }
    }
    // ── 뒤집기 ──
    function* flip() {
      M.used.push("flip");
      const s = S();
      A.stop(1);
      A.tele(0.9), A.sound("rattle", 0.8);
      const R = s?.amor, b = s?.rm.b, ox = s?.ox ?? 0;
      const to = R ? -R.side : 1, nx = R && b ? ox + (to < 0 ? b.x0 + PILE_W / 2 + 10 : b.x1 - PILE_W / 2 - 10) : e.cx;
      yield A.once("flipW") * 0 + 0.9;
      A.once("flip");
      host.cameras.main.shake(500, 0.008);
      host.cameras.main.flash(150, 202, 162, 84);
      A.sound("thud", 1);
      R && (R.zone && (R.zone.t = 0), R.pile.clear(), (R.zone = null));
      // 새 자리 위로 모래 줄기 셋 (표시 → 떨어짐)
      const xs = [nx - 50, nx, nx + 50];
      for (const x of xs) warn(x, 44, 0.2, 1.4);
      yield 0.9;
      for (const x of xs) {
        A.shoot({ sprite: "p_rock", speed: 0, gravity: 900, life: 2, radius: 8 }, x, gy() - 300, Math.PI / 2, 0.8, { opts: { vx: 0, vy: 140, tint: 0xcaa254, scale: 1.4, onDone: (pr) => host.fx.burst("dust", pr.x, gy() - 6, 10, 0xcaa254) } });
        yield 0.05;
      }
      yield 0.5;
      s && R && pileAt(host, s, to);
      A.play("idle");
      yield 0.4;
    }
    cool(e, "cut", 0.5, 1), cool(e, "slow", 3, 4), cool(e, "rew", 6, 7), cool(e, "flip", 16, 18);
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
      if (M.flipNow) { M.flipNow = 0; yield* flip(); cool(e, "flip", 18, 22); continue; }
      const pick = (() => {
        const opt = [];
        ready(e, "cut") && d < 190 && opt.push(["cut", 3]);
        ready(e, "slow") && opt.push(["slow", 1.3]);
        ready(e, "rew") && M.last && opt.push(["rew", 1.2]);
        ready(e, "flip") && opt.push(["flip", 2]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.8 : 1;
      if (pick === "cut") { M.used.push("cut"); M.last = { kind: "cut", x0: e.cx, f: e.facing }; yield* cut(0); cool(e, "cut", 2.4 * k, 3.2 * k); }
      else if (pick === "slow") { M.used.push("slow"); const x0 = e.cx, f = e.facing; const zx = yield* slow(0); M.last = { kind: "slow", x0, f, x: zx }; cool(e, "slow", 7 * k, 9 * k); }
      else if (pick === "rew") { yield* rewind(); cool(e, "rew", 9 * k, 12 * k); }
      else if (pick === "flip") { yield* flip(); cool(e, "flip", 20, 24); }
      else {
        if (d > 160) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed));
        else if (d < 70) (A.play("move"), A.walk(-Math.sign(A.dx) || 1, e.speed * 0.7));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.45 : 0.65;
    }
  },
});
