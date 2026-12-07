// ④ 마이어루트 보스 · 뿌리 악어 노크 (그림 pnok.js) — 품질 계획 6-3
//   방: 맹그로브 늪. 뿌리 발판 둘(물 위로 올라설 수 있음) · 밀물과 썰물이 번갈아 듦 (밀물 6초 · 썰물 9초, 바뀌는 데 1.5초)
//   밀물: 물이 허리까지 차고노크는 물속에 숨음 (거의 안 들어감 25%)
//     솟구침   : 물속에서 내 쪽으로 다가옴 → 물결이 둥글게 일고(0.75) → 솟구쳐 물음 · 양쪽으로 물결 · 다시 잠김 (두 번) — 피하기: 물결 밖 → 물결 뛰어넘기
//     꼬리 파도: 물속에서 꼬리를 쳐 물결이 양쪽으로 (뛰어넘기)
//   썰물: 노크가 걸어 다님
//     물기 돌진: 입을 쩍 벌리고(0.75) → 앞으로 220px 튀어나감 (낮음) — 피하기: 뛰어넘기
//     죽음 굴리기: 몸을 비틀어(0.8) → 굴러서 300px 돌진 (낮음, 뛰어넘기) → 끝나면 뒤집혀 배가 드러남 2.2초 (160%)
//     꼬리 후려치기: 등 뒤에 있으면 꼬리를 들어(0.6) 뒤 140px를 침 — 피하기: 앞으로 · 멀리
//   2단계 (50%): 밀물이 더 길고(8초) 솟구침 세 번 · 굴리기 끝에 한 번 더 물기
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxNok } from "./pnok.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_nok";
const PL_U = [0.28, 0.72], PL_W = 92, PL_H = 72, WATER = 54;
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const px = (d, w, x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y * w * 4 >= d.length) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
// 뿌리 발판: 엮인 맹그로브 뿌리 덩어리 + 아래로 내린 버팀 뿌리
function platTex(sc) {
  const key = "br_nokplat";
  if (sc.textures.exists(key)) return key;
  const w = PL_W + 10, h = PL_H + 4, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const R = [0x0a0806, 0x18120c, 0x261c14, 0x36281c, 0x463426, 0x584232];
  for (let k = 0; k < 3; k++) for (let x = 2; x < w - 2; x++) { const y = 4 + k * 3 + Math.sin(x * 0.14 + k * 2) * 2; for (let t = -2; t <= 2; t++) px(d, w, x, y + t, R[Math.max(0, Math.min(5, 4 - Math.abs(t) - (k === 2 ? 1 : 0)))]); }
  for (let x = 1; x < w - 1; x++) hs(x, 1, 3) > 0.55 && px(d, w, x, 2, hs(x, 2, 3) > 0.5 ? 0x3c5a22 : 0x2e461a);
  for (const bx of [8, 28, 50, 70, w - 10]) { let x = bx; for (let y = 12; y < h; y++) { px(d, w, x, y, R[2]), px(d, w, x + 1, y, R[3]); y % 7 === 0 && (x += hs(bx, y, 4) > 0.5 ? 1 : -1); } }
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) px(d, w, x, y, 0x050403);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
function setup(sc, S) {
  if (S.nok) return S.nok;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.nok = {
    plats: PL_U.map((u) => ({ x: b.x0 + W * u, spr: sc.add.image(0, 0, platTex(sc)).setOrigin(0.5, 0).setDepth(9) })),
    water: sc.add.rectangle(0, 0, W + 60, 10, 0x2a4a3a, 0.5).setOrigin(0, 1).setDepth(12),
    foam: sc.add.rectangle(0, 0, W + 60, 2, 0xa8c8b0, 0.6).setOrigin(0, 0.5).setDepth(12),
    lv: 0, t: 4, tide: "low",
  };
  return S.nok;
}

const BOSS = {
  id: ID,
  name: "뿌리 악어 노크",
  phases: [0.5],
  spawnIn: 240,
  hp: 24,
  atk: 6.5,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, W = sc.world, e = S.boss;
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    const R = setup(sc, S), dyn = W ? (W.dyn ??= []) : null;
    for (const q of R.plats) {
      q.spr.setPosition(Math.round(ox + q.x), b.y - PL_H - 2);
      dyn && dyn.push({ on: 1, x0: gx + q.x - PL_W / 2, x1: gx + q.x + PL_W / 2, y0: b.y - PL_H, y1: b.y - PL_H + 8 });
    }
    // 밀물 · 썰물 (노크가 살아 있을 때만 돈다)
    if (e && !e.dead && !sc.bossIntro) {
      R.t -= dt;
      if (R.t <= 0) R.tide === "low" ? ((R.tide = "high"), (R.t = (S.phase ?? 0) >= 1 ? 8 : 6)) : ((R.tide = "low"), (R.t = 9));
    }
    const want = R.tide === "high" ? WATER : 6;
    R.lv += Math.sign(want - R.lv) * Math.min(Math.abs(want - R.lv), (WATER / 1.5) * dt);
    R.water.setPosition(ox + b.x0 - 30, b.y + 1).setSize(b.x1 - b.x0 + 60, R.lv);
    R.foam.setPosition(ox + b.x0 - 30, b.y + 1 - R.lv).setSize(b.x1 - b.x0 + 60, 2);
    sc._bossPlats = R.plats.map((q) => ({ x: ox + q.x, w: PL_W, y: b.y - PL_H, on: !0 }));
    sc._bossTide = R.tide;
  },
  phase(sc, e, n, S) {
    sc.cameras.main.shake(300, 0.005);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.nok;
    if (R) { for (const q of R.plats) q.spr.destroy(); R.water.destroy(), R.foam.destroy(); }
    S.nok = null;
    sc._bossPlats = sc._bossTide = null;
  },
};
BOSS_OF.gm2_1 = BOSS;

register(ID, {
  ...pxNok,
  speed: 60, sight: 900, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return dmg * (M?.under ? 0.25 : M?.belly ? 1.6 : 1);
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const tide = () => S()?.nok?.tide ?? "low";
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 60, ox + s.rm.b.x1 - 60]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    const wave = (x, d, sp = 280) => A.shoot({ sprite: "p_arrow", speed: 0, gravity: 0, life: 1.8, radius: 7 }, x, gy() - 8, d > 0 ? 0 : Math.PI, 0.8, { opts: { vx: d * sp, vy: 0, scale: 1.8, tint: 0xa8c8b0 } });
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.6), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 밀물: 잠김 → 솟구침 ──
    function* under() {
      M.used.push("burst");
      A.stop(1);
      yield A.once("dive") * 0 + 0.5;
      M.under = 1;
      e.sprite?.setAlpha(0.35);
      const [L0, L1] = lim();
      for (let r = 0; r < (P() >= 1 ? 3 : 2) && tide() === "high"; r++) {
        // 물속으로 다가감 (물 위에 거품 줄)
        const tx = Math.max(L0, Math.min(L1, A.p.cx));
        A.play("swim");
        for (let t = 0; t < 1.4 && Math.abs(e.cx - tx) > 10; t += DT) { A.walk(Math.sign(tx - e.cx), 200, { climb: !1 }); Math.random() < 0.3 && host.fx.burst("rise", e.cx + e.facing * 60, gy() - WATER, 1, 0xa8c8b0); yield 0; }
        A.stop(1);
        // 물결 고리 · 솟구침
        const x = Math.max(L0, Math.min(L1, A.p.cx)); // 물결은 지금 내 자리에
        warn(x, 120, 0, (P() >= 1 ? 0.6 : 0.75) + 0.3);
        for (let k = 0; k < 4; k++) host.time.delayedCall(k * 200, () => !e.dead && host.fx.burst("rise", x + (Math.random() - 0.5) * 70, gy() - WATER + 2, 3, 0xd0e4d8));
        const tb = P() >= 1 ? 0.6 : 0.75;
        A.tele(tb);
        A.sound("growl", 0.6);
        yield tb;
        M.under = 0;
        e.sprite?.setAlpha(1);
        A.once("burst");
        A.sound("splash", 1), A.shake(5);
        host.fx.burst("rise", x, gy() - WATER, 14, 0xd0e4d8);
        e.playerInRect(x - 60, gy() - 110, 120, 110) && (e.hit(1.4, !0, void 0, void 0, 1.4), A.sound("heavyHit", 0.9));
        host.time.delayedCall(P() >= 1 ? 250 : 350, () => { if (e.dead) return; host.fx.burst("rise", x, gy() - WATER, 8, 0xd0e4d8); for (const d of [-1, 1]) wave(x + d * 8, d, P() >= 1 ? 220 : 200); }); // 0.35초(2단계 0.25) 뒤 가운데에서 물결이 양쪽으로 (뛰어넘기)
        yield 0.7;
        M.under = 1;
        e.sprite?.setAlpha(0.35);
        A.play("swim");
        yield 0.5;
      }
      M.under = 0;
      e.sprite?.setAlpha(1);
      A.play("idle");
      yield 0.4;
    }
    function* tailWave() {
      M.used.push("tailWave");
      A.stop(1);
      A.tele(0.7);
      yield A.once("tailW") * 0 + 0.7;
      A.once("tail");
      A.sound("splash", 1), A.shake(4);
      for (const d of [-1, 1]) wave(e.cx + d * 40, d);
      yield 0.8;
      A.play("idle");
      yield 0.4;
    }
    // ── 썰물: 물기 돌진 ──
    function* lunge() {
      M.used.push("lunge");
      A.face(), A.stop(1);
      const tl = P() >= 1 ? 0.5 : 0.6;
      A.tele(tl);
      A.sound("growl", 0.7);
      yield A.once("lungeW") * 0 + tl;
      A.once("lunge");
      A.sound("dash", 0.9);
      const dir = e.facing, [L0, L1] = lim();
      let hit = !1;
      for (let t = 0; t < 0.42; t += DT) {
        e.body.vx = dir * 520;
        !hit && e.playerInRect(e.cx + dir * 60 - 50, e.body.y - 40, 100, 40) && ((hit = !0), e.hit(1.3, !0, void 0, void 0, 1.3), A.sound("heavyHit", 0.9));
        if ((dir > 0 && e.cx >= L1) || (dir < 0 && e.cx <= L0)) break;
        yield 0;
      }
      e.body.vx = 0;
      yield 0.6;
      A.play("idle");
      yield 0.4;
    }
    // ── 죽음 굴리기 → 뒤집힘 ──
    function* roll() {
      M.used.push("roll");
      A.face(), A.stop(1);
      A.tele(0.8);
      A.sound("snort", 0.7);
      yield A.once("spinW") * 0 + 0.8;
      A.play("spin");
      A.sound("dash", 0.8);
      const dir = e.facing, [L0, L1] = lim();
      let hit = !1, d0 = e.cx;
      for (let t = 0; t < 1.2 && Math.abs(e.cx - d0) < 300; t += DT) {
        e.body.vx = dir * 400;
        !hit && e.playerInRect(e.cx - 60, e.body.y - 40, 120, 40) && ((hit = !0), e.hit(1.2, !0, void 0, void 0, 1.4), A.sound("heavyHit", 0.8));
        Math.random() < 0.4 && A.burst("dust", -dir * 40, -2, 2, 0x5a6644);
        if ((dir > 0 && e.cx >= L1) || (dir < 0 && e.cx <= L0)) break;
        yield 0;
      }
      e.body.vx = 0;
      // 뒤집혀 배가 드러남
      M.belly = 1;
      A.once("flip");
      yield 0.5;
      A.play("belly");
      for (let t = 0; t < 2.2; t += DT) (A.stop(1), yield 0);
      M.belly = 0;
      yield A.once("right") * 0 + 0.45;
      A.play("idle");
      if (P() >= 1 && Math.abs(A.dx) < 260) return yield* lunge();
      yield 0.4;
    }
    // ── 꼬리 후려치기 (등 뒤) ──
    function* tail() {
      M.used.push("tail");
      A.stop(1);
      A.tele(0.5);
      A.sound("snort", 0.5);
      yield A.once("tailW") * 0 + 0.5;
      A.once("tail");
      A.sound("swing", 1);
      e.playerInRect(e.facing > 0 ? e.cx - 200 : e.cx + 60, e.body.y - 50, 140, 50) && (e.hit(1.1, !0, void 0, void 0, 1.6), A.sound("heavyHit", 0.8));
      yield 0.6;
      A.play("idle");
      yield 0.3;
    }
    cool(e, "lunge", 0.5, 1), cool(e, "roll", 2, 3), cool(e, "tail", 0.5, 1), cool(e, "burst", 0.5, 1), cool(e, "tailWave", 2, 3);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      e.aggro = !0;
      const d = Math.abs(A.dx), behind = A.dx * e.facing < 0;
      if (tide() === "high") {
        if (ready(e, "burst")) (yield* under(), cool(e, "burst", 1.5, 2.5));
        else if (ready(e, "tailWave")) (yield* tailWave(), cool(e, "tailWave", 4, 5));
        else (A.play("swim"), (M.under = 1), e.sprite?.setAlpha(0.35), A.stop(0.3), yield 0.2);
        M.under = 0;
        e.sprite?.setAlpha(1);
        continue;
      }
      if (behind && d < 150 && ready(e, "tail")) { yield* tail(); cool(e, "tail", 2.5, 3.5); continue; }
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "lunge") && d < 260 && opt.push(["lunge", 3]);
        ready(e, "roll") && d > 100 && opt.push(["roll", 2]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.8 : 1;
      if (pick === "lunge") (yield* lunge(), cool(e, "lunge", 2.6 * k, 3.4 * k));
      else if (pick === "roll") (yield* roll(), cool(e, "roll", 5 * k, 7 * k));
      else {
        if (d > 130) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P() >= 1 ? 1.2 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.4 : 0.6;
    }
  },
});
