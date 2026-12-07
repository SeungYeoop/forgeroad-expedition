// ④ 글래스듄 보스 · 유리 전갈 시아나 (그림 psiana.js) — 품질 계획 6-3
//   방: 유리 모래 언덕 아래. 유리 기둥 둘 — 위에서 내리쬐는 햇빛을 꺾어 바닥으로 보냄
//   공격
//     집게    : 두 집게를 벌림(0.5) → 앞 160px 물어뜯음 — 피하기: 물러나기
//     꼬리 찌르기: 꼬리를 높이 세움(0.65, 찌를 자리 표시) → 그 자리를 내리찍음 · 독침이 박혀 1초 빈틈
//     모래 속 이동: 모래로 파고듦 → 모래가 불룩불룩 내 쪽으로 다가옴 → 내 발밑 표시(0.6) → 솟구치며 집게
//                  솟은 자리는 모래가 꺼져 구덩이(3초, 느려짐) · 솟은 뒤 1초 빈틈
//     빛 꺾기 : 꼬리 독주머니가 빛남(0.9) → 유리 기둥에 꺾인 빛이 기둥 밑에서 바닥을 훑으며 퍼져 나감(뛰어넘기)
//   2단계 (50%): 빛이 두 기둥 모두에서 · 모래 속 이동이 두 번 이어짐
//   모래 속에 있는 동안은 맞지 않음
import { register } from "./core.js";
import { pxSiana } from "./psiana.js";
import { DT, ready, cool, CHILL } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_siana";
const PIL_U = [0.25, 0.75];
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
function pilTex(sc) {
  const key = "br_sianapil";
  if (sc.textures.exists(key)) return key;
  const W = 30, H = 150, c = document.createElement("canvas");
  c.width = W, c.height = H;
  const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, "rgba(120,150,140,0.55)"), gr.addColorStop(0.35, "rgba(230,250,240,0.8)"), gr.addColorStop(0.6, "rgba(160,190,178,0.6)"), gr.addColorStop(1, "rgba(70,90,84,0.6)");
  g.fillStyle = gr;
  g.beginPath(), g.moveTo(6, H), g.lineTo(3, 30), g.lineTo(15, 0), g.lineTo(27, 26), g.lineTo(24, H), g.closePath(), g.fill();
  g.strokeStyle = "rgba(255,255,255,0.7)", g.lineWidth = 1;
  g.beginPath(), g.moveTo(11, H - 4), g.lineTo(9, 32), g.lineTo(15, 6), g.stroke();
  g.strokeStyle = "rgba(40,56,50,0.8)";
  g.beginPath(), g.moveTo(6, H), g.lineTo(3, 30), g.lineTo(15, 0), g.lineTo(27, 26), g.lineTo(24, H), g.stroke();
  sc.textures.addCanvas(key, c);
  return key;
}
const BOSS = {
  id: ID,
  name: "유리 전갈 시아나",
  phases: [0.5],
  spawnIn: 240,
  hp: 15,
  atk: 5.5,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, W = b.x1 - b.x0;
    if (!S.siana) {
      S.siana = { pil: PIL_U.map((u) => ({ x: ox + b.x0 + W * u, spr: sc.add.image(ox + b.x0 + W * u, b.y + 2, pilTex(sc)).setOrigin(0.5, 1).setDepth(8.2) })), beam: sc.add.graphics().setDepth(12.5), holes: [] };
    }
    const R = S.siana, e = S.boss;
    // 모래 속에서 다가오는 불룩함
    if (e && !e.dead && e.fz?.mem.under && Math.random() < 0.6) sc.fx.burst("dust", e.cx + (Math.random() - 0.5) * 40, b.y - 4, 1, 0xd8b06c);
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    for (let i = R.holes.length - 1; i >= 0; i--) { const q = R.holes[i]; q.t -= dt; q.g.setAlpha(Math.min(1, q.t)); q.t <= 0 && (q.g.destroy(), R.holes.splice(i, 1)); }
  },
  phase(sc, e, n, S) {
    e.fz && (e.fz.sfx = "_c1");
    sc.cameras.main.shake(300, 0.005);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.siana;
    if (R) { for (const q of R.pil) q.spr.destroy(); R.beam.destroy(); for (const q of R.holes) q.g.destroy(); }
    S.siana = null;
  },
};
BOSS_OF.g2_0 = BOSS;

register(ID, {
  ...pxSiana,
  speed: 100, sight: 900, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return M?.under ? 0 : M?.open ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 60, ox + s.rm.b.x1 - 60]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.5), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 집게 ──
    function* pinch() {
      M.used.push("pinch");
      A.face(), A.stop(1);
      A.tele(0.5), A.sound("rattle", 0.5);
      yield A.once("pinchW") * 0 + 0.5;
      A.once("pinch");
      for (let t = 0; t < 0.1; t += DT) (A.walk(e.facing, 220, { climb: !1 }), yield 0);
      A.stop(1);
      A.sound("bite", 1);
      A.melee(165, 70, 1.2, { knock: 1.2, back: -30 }) && A.sound("heavyHit", 0.8);
      yield 0.7;
    }
    // ── 꼬리 찌르기 ──
    function* sting() {
      M.used.push("sting");
      A.face(), A.stop(1);
      const [L0, L1] = lim(), tx = Math.max(L0, Math.min(L1, e.cx + e.facing * Math.min(200, Math.max(90, Math.abs(A.dx)))));
      warn(tx, 70, 0, 1.0);
      A.tele(0.65), A.sound("growl", 0.5);
      yield A.once("stingW") * 0 + 0.65;
      A.once("sting");
      yield 0.08;
      A.sound("swing", 1), A.shake(3);
      e.playerInRect(tx - 35, gy() - 70, 70, 70) && e.hit(1.4, !0, void 0, void 0, 1.2);
      host.fx.burst("dust", tx, gy() - 6, 12, 0xd8b06c);
      M.open = 1;
      yield 1.0;
      M.open = 0;
    }
    // ── 모래 속 이동 → 솟구침 ──
    function* burrow() {
      M.used.push("burrow");
      A.stop(1);
      A.sound("rattle", 0.6);
      yield A.once("sinkW");
      A.play("under");
      M.under = 1;
      e.sprite?.setAlpha?.(0);
      for (let k = 0; k < (P() >= 1 ? 2 : 1); k++) {
        // 내 쪽으로 다가옴
        for (let t = 0; t < 1.6; t += DT) {
          const dx = A.p.cx - e.cx;
          if (Math.abs(dx) < 20) break;
          A.walk(Math.sign(dx), 230, { climb: !1 });
          yield 0;
        }
        A.stop(1);
        const x = e.cx;
        warn(x, 130, 0, 0.85);
        A.tele(0.6);
        for (let t = 0; t < 0.6; t += DT) (A.stop(1), Math.random() < 0.7 && host.fx.burst("dust", x + (Math.random() - 0.5) * 100, gy() - 3, 1, 0xd8b06c), yield 0);
        e.sprite?.setAlpha?.(1);
        M.under = 0;
        A.face();
        A.once("rise");
        A.sound("thud", 1), A.shake(5);
        e.playerInRect(x - 65, gy() - 90, 130, 90) && e.hit(1.3, !0, void 0, void 0, 1.3);
        host.fx.burst("dust", x, gy() - 10, 24, 0xd8b06c);
        // 구덩이: 3초 느려짐
        const s = S();
        if (s?.siana) {
          const g = host.add.ellipse(x, gy() + 2, 120, 14, 0x3a2a14, 0.9).setDepth(8.5);
          s.siana.holes.push({ g, t: 3 });
          (host._foeZones ??= []).push({ x, y: gy(), w: 110, t: 3, mult: 0, el: "phys", st: CHILL(0.4, 0.5), atk: 0, cd: 0, kind: "sand", fxT: 0 });
        }
        if (k === 0 && P() >= 1) {
          yield 0.5;
          A.once("sinkW");
          yield 0.4;
          A.play("under");
          M.under = 1;
          e.sprite?.setAlpha?.(0);
        }
      }
      M.open = 1;
      yield 1.0;
      M.open = 0;
      A.play("idle");
    }
    // ── 빛 꺾기: 기둥 밑에서 바닥을 훑는 빛 ──
    function* bend() {
      M.used.push("bend");
      A.stop(1);
      const s = S(), R = s?.siana;
      if (!R) return;
      const pils = P() >= 1 ? R.pil : [R.pil.slice().sort((a, c) => Math.abs(a.x - A.p.cx) - Math.abs(c.x - A.p.cx))[0]];
      A.tele(0.9), A.sound("rattle", 0.7);
      for (const q of pils) warn(q.x, 90, 0, 1.0); // 기둥 밑은 빛이 시작되는 자리 — 비킴
      A.once("bendW");
      for (let t = 0; t < 0.9; t += DT) {
        R.beam.clear();
        for (const q of pils) R.beam.lineStyle(2, 0xfff4c0, 0.3 + t * 0.4).lineBetween(q.x, gy() - 400, q.x, gy() - 150);
        yield 0;
      }
      A.play("bend");
      host.cameras.main.flash(100, 255, 244, 192);
      // 기둥마다 양쪽으로 빛 조각이 바닥을 타고 퍼짐
      const shots = [];
      for (const q of pils) for (const d of [-1, 1]) {
        A.shoot({ sprite: "p_wave", speed: 0, gravity: 0, life: 1.8, radius: 6 }, q.x + d * 18, gy() - 6, d > 0 ? 0 : Math.PI, 0.9, { opts: { vx: d * 220, vy: 0, scale: 1.4, tint: 0xfff4c0 } });
        shots.push({ x0: q.x, d });
      }
      for (let t = 0; t < 1.4; t += DT) {
        R.beam.clear();
        for (const q of shots) {
          const fx = q.x0 + q.d * (18 + 220 * t);
          R.beam.lineStyle(3, 0xfff4c0, 0.8 - t * 0.4).lineBetween(q.x0, gy() - 150, fx, gy() - 6);
        }
        yield 0;
      }
      R.beam.clear();
      A.play("idle");
      yield 0.4;
    }
    cool(e, "pinch", 0.5, 1), cool(e, "sting", 2, 3), cool(e, "burrow", 5, 6), cool(e, "bend", 7, 8);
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
        ready(e, "pinch") && d < 180 && opt.push(["pinch", 3]);
        ready(e, "sting") && d < 230 && d > 70 && opt.push(["sting", 2]);
        ready(e, "burrow") && opt.push(["burrow", d > 220 ? 2 : 1]);
        ready(e, "bend") && opt.push(["bend", 1.2]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.8 : 1;
      if (pick === "pinch") (yield* pinch(), cool(e, "pinch", 2.4 * k, 3.2 * k));
      else if (pick === "sting") (yield* sting(), cool(e, "sting", 4 * k, 5.5 * k));
      else if (pick === "burrow") (yield* burrow(), cool(e, "burrow", 9 * k, 12 * k));
      else if (pick === "bend") (yield* bend(), cool(e, "bend", 10 * k, 13 * k));
      else {
        if (d > 170) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed));
        else if (d < 90) (A.play("move"), A.walk(-Math.sign(A.dx) || 1, e.speed * 0.7));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.45 : 0.65;
    }
  },
});
