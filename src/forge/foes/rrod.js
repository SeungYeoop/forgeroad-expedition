// ④ 앰버홀드 보스 · 빈 갑옷 로데릭 (그림 prod.js) — 품질 계획 6-3
//   방: 성 안 큰 방. 천장에 쇠 샹들리에 둘 (양 벽 가까이). 2단계에 양 끝에 쇠창살이 내려와 방이 좁아진다
//   공격
//     3연베기   : 칼을 어깨 위로(0.8) → 내려 베기 → 올려 베기 → 크게 들어(0.55) 한 걸음 내디디며 내려찍기 — 피하기: 물러나기
//     방패 돌진 : 낮게 웅크려 방패를 앞세움(0.8) → 벽까지 돌진 (판정 낮음) — 피하기: 뛰어넘기
//                 벽을 들이받으면 1.3초 비틀 · 그 위 샹들리에가 흔들려(0.8) 떨어짐 → 로데릭이 깔리면 2.5초 쓰러지고 갑옷에 금 (더 아픔)
//     늦은 찍기 : 칼을 머리 위로 치켜들고 한참 멈춤(0.9~1.7초, 매번 다름) → 눈빛이 번쩍(0.35) → 내려찍음 · 칼이 박혀 1초 빈틈 — 피하기: 번쩍 보고 물러나기
//     투구 던지기: 투구를 벗어(0.7) 낮게 던짐 → 벽이나 끝에서 높게 돌아와 손에 잡힘 — 피하기: 갈 때 뛰어넘기 (올 때는 머리 위로 지나감)
//   2단계 (60%): 쇠창살이 내려옴 · 3연베기 둘째 뒤에 늦은 찍기로 바꿔 치기도 함 (속임수)
//   3단계 (30%): 투구가 따로 떠서 싸움 — 내 머리 위를 따라다니다 그림자(0.9)를 보이고 떨어짐. 몸은 목 없이 계속 싸움
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxRod } from "./prod.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_rod";
const BAR_U = [0.07, 0.93], CH_U = [0.17, 0.83], CH_Y = 210;
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const px = (d, w, x, y, col, a = 255) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y * w * 4 >= d.length) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = a; };
function tex(sc, key, w, h, draw) {
  if (sc.textures.exists(key)) return key;
  const c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h);
  draw(img.data, w, h);
  // 바깥 외곽선
  const d = img.data, o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] > 200 && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) px(d, w, x, y, 0x060504);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
// 쇠 샹들리에: 검은 쇠 고리 · 아래로 늘어진 갈고리 · 촛대 여섯 (불꽃)
const chTex = (sc) => tex(sc, "br_rodch", 76, 40, (d, w) => {
  const I = [0x0e0c0c, 0x1e1a18, 0x302a26, 0x463e38, 0x5e5448];
  for (let x = 4; x < w - 4; x++) { const y = 20 + Math.round(Math.sin(((x - 4) / (w - 8)) * Math.PI) * 6); for (let t = 0; t < 3; t++) px(d, w, x, y + t, I[3 - t]); }
  for (let x = 10; x < w - 10; x++) { const y = 14 + Math.round(Math.sin(((x - 10) / (w - 20)) * Math.PI) * 3); px(d, w, x, y, I[2]), px(d, w, x, y + 1, I[1]); }
  for (const x of [w / 2 - 1, w / 2]) for (let y = 0; y < 30; y++) px(d, w, x, y, I[y < 4 ? 4 : 2]);
  for (let k = 0; k < 6; k++) {
    const x = 8 + k * ((w - 16) / 5), yb = 20 + Math.round(Math.sin(((x - 4) / (w - 8)) * Math.PI) * 6);
    for (let y = yb - 6; y < yb; y++) px(d, w, x, y, 0xd8ccb0), px(d, w, x + 1, y, 0xa89c80);
    px(d, w, x, yb - 8, 0xffd070), px(d, w, x + 1, yb - 8, 0xffb040), px(d, w, x, yb - 9, 0xfff0b0), px(d, w, x, yb - 10, 0xff9030, 200);
    for (let y = yb + 3; y < yb + 7; y++) px(d, w, x, y, I[1]);
  }
  px(d, w, w / 2, 33, I[3]), px(d, w, w / 2 - 1, 34, I[2]), px(d, w, w / 2 + 1, 34, I[2]);
});
const chainTex = (sc) => tex(sc, "br_rodchain", 4, 12, (d, w) => { for (let y = 0; y < 12; y++) { const r = y % 6; px(d, w, r < 3 ? 1 : 2, y, 0x3a342e), r === 0 && px(d, w, 2, y, 0x5e5448); } });
// 쇠창살: 굵은 세로 쇠 · 가로 띠 둘 · 아래 끝 뾰족
const barTex = (sc) => tex(sc, "br_rodbar", 22, 260, (d, w, h) => {
  for (const bx of [2, 10, 18]) for (let y = 0; y < h; y++) { const tip = h - y < 8 ? Math.max(0, 2 - Math.floor((h - y) / 3)) : 0; for (let x = tip; x < 3 - tip; x++) px(d, w, bx + x, y, [0x2a2a2e, 0x4a4a52, 0x2a2a2e][x] ?? 0x3a3a40); hs(bx, y, 3) > 0.94 && px(d, w, bx + 1, y, 0x6a4a2a); }
  for (const by of [40, 150]) for (let x = 0; x < w; x++) for (let t = 0; t < 4; t++) px(d, w, x, by + t, [0x5a5a64, 0x3a3a42, 0x2a2a30, 0x1a1a1e][t]);
});
// 떠다니는 투구 (3단계 · 던질 때)
const helmTex = (sc) => tex(sc, "br_rodhelm", 22, 26, (d, w) => {
  const S = [0x14171d, 0x242a33, 0x38404b, 0x515b68, 0x76818f, 0xc4ccd6];
  for (let y = 2; y < 25; y++) for (let x = 2; x < 20; x++) { if ((y < 5 && (x < 4 || x > 17)) || (y > 21 && (x < 4 || x > 17))) continue; const l = Math.max(0, Math.min(5, 4 - Math.floor((x - 4) / 4) + (y < 8 ? 1 : 0) - (y > 18 ? 1 : 0))); px(d, w, x, y, S[l]); }
  for (let y = 1; y < 25; y++) px(d, w, 10, y, y < 3 ? 0xeccd80 : 0xb48c40);
  for (let x = 2; x < 20; x++) px(d, w, x, 4, 0x8a662a);
  for (let x = 11; x < 20; x++) px(d, w, x, 11, 0x000000), px(d, w, x, 12, 0x05080c);
  px(d, w, 13, 11, 0x9ad8ff), px(d, w, 17, 11, 0x9ad8ff);
  for (const [x, y] of [[12, 16], [15, 16], [18, 16], [13, 19], [16, 19]]) px(d, w, x, y, 0x040506);
});

function setup(sc, S) {
  if (S.rod) return S.rod;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.rod = {
    ch: CH_U.map((u) => ({ x: b.x0 + W * u, st: "hang", t: 0, dy: 0, v: 0, sw: 0, spr: sc.add.image(0, 0, chTex(sc)).setOrigin(0.5, 0).setDepth(10), chain: sc.add.tileSprite(0, 0, 4, 260, chainTex(sc)).setOrigin(0.5, 1).setDepth(9.9) })),
    bars: BAR_U.map((u) => ({ x: b.x0 + W * u, down: 0, spr: sc.add.image(0, 0, barTex(sc)).setOrigin(0.5, 1).setDepth(11).setVisible(!1) })),
    helm: null,
  };
  return S.rod;
}
// 샹들리에가 흔들리다 떨어짐
function loosen(sc, S, q) {
  if (q.st !== "hang") return;
  q.st = "shake", q.t = 0.8;
  const n = sc.time.now / 1000, ox = S.ox ?? 0;
  (sc._bossWarn ??= []).push({ x: ox + q.x, w: 80, t0: n, t1: n + 1.65 });
}

const BOSS = {
  id: ID,
  name: "빈 갑옷 로데릭",
  phases: [0.6, 0.3],
  spawnIn: 220,
  hp: 12,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, W = sc.world, e = S.boss, p = sc.player;
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    const R = setup(sc, S), dyn = W ? (W.dyn ??= []) : null;
    // 샹들리에
    for (const q of R.ch) {
      if (q.st === "shake") {
        q.t -= dt, q.sw = Math.sin(sc.time.now / 50) * 0.08;
        Math.random() < 0.3 && sc.fx.burst("dust", ox + q.x + (Math.random() - 0.5) * 50, b.y - CH_Y - 40, 1, 0x8a7e6a);
        if (q.t <= 0) (q.st = "fall"), (q.v = 0), (q.sw = 0);
      } else if (q.st === "fall") {
        q.v += 1400 * dt, q.dy += q.v * dt;
        if (q.dy >= CH_Y - 30) {
          q.st = "gone";
          sc.cameras.main.shake(260, 0.01);
          sc.fx.burst("chunk", ox + q.x, b.y - 6, 14, 0x463e38), sc.fx.burst("rise", ox + q.x, b.y - 10, 10, 0xffb040);
          // 깔림: 로데릭 · 나
          if (e && !e.dead && Math.abs(e.cx - (ox + q.x)) < 52) crush(sc, S, e);
          if (p && !p.dead && Math.abs(p.cx - (ox + q.x)) < 40 && p.body.y > b.y - 60) e?.hit?.(1.2, !0, void 0, void 0, 1);
        }
      }
      q.spr.setVisible(q.st !== "gone").setPosition(Math.round(ox + q.x), b.y - CH_Y + q.dy).setRotation(q.sw);
      q.chain.setVisible(q.st === "hang" || q.st === "shake").setPosition(Math.round(ox + q.x), b.y - CH_Y + 2);
    }
    // 쇠창살 (2단계)
    for (const q of R.bars) {
      if (!q.down) continue;
      q.down = Math.min(1, q.down + dt * 2.2);
      q.spr.setVisible(!0).setPosition(Math.round(ox + q.x), b.y - 260 * (1 - q.down) + 2);
      q.down >= 1 && dyn && dyn.push({ on: 1, x0: gx + q.x - 11, x1: gx + q.x + 11, y0: b.y - 260, y1: b.y });
      // 창살 밖(벽 쪽)이나 밑에 있으면 안쪽으로 밀려남 (나 · 로데릭 모두)
      const inner = q.x < (b.x0 + b.x1) / 2 ? 1 : -1, edge = ox + q.x + inner * 26;
      for (const u of [p, e]) u && !u.dead && (u.cx - edge) * inner < 0 && ((u.body.x = edge + inner * 4), (u.body.vx = 0));
    }
    // 3단계: 떠다니는 투구
    const H = R.helm;
    if (H && e && !e.dead && p) {
      H.t -= dt;
      if (H.st === "hover") {
        const tx = p.cx, ty = b.y - 150 + Math.sin(sc.time.now / 300) * 6;
        H.x += Math.sign(tx - H.x) * Math.min(Math.abs(tx - H.x), 110 * dt), H.y += (ty - H.y) * Math.min(1, dt * 3);
        if (H.t <= 0) { H.st = "aim", H.t = 0.9, H.ax = H.x; const n = sc.time.now / 1000; (sc._bossWarn ??= []).push({ x: H.x, w: 40, t0: n, t1: n + 1.3 }); H.shd = sc.add.ellipse(H.x, b.y - 1, 14, 4, 0x000000, 0.35).setDepth(10); }
      } else if (H.st === "aim") {
        H.y = b.y - 150 + Math.sin(sc.time.now / 40) * 2;
        H.shd?.setSize(14 + 26 * (1 - H.t / 0.9), 4);
        if (H.t <= 0) (H.st = "drop"), (H.v = 200);
      } else if (H.st === "drop") {
        H.v += 2200 * dt, H.y += H.v * dt;
        if (H.y >= b.y - 12) {
          H.y = b.y - 12, H.st = "rest", H.t = 0.9;
          H.shd?.destroy(), (H.shd = null);
          sc.cameras.main.shake(160, 0.006), sc.fx.burst("chunk", H.x, b.y - 4, 8, 0x5e554a);
          Math.abs(p.cx - H.x) < 22 && p.body.y > b.y - 50 && e.hit(1.1, !0, void 0, void 0, 1);
        }
      } else if (H.st === "rest") {
        H.t <= 0 && ((H.st = "hover"), (H.t = 3.6 + Math.random() * 1.2));
      }
      H.y = H.st === "rest" ? H.y : H.st === "hover" && H.y > b.y - 150 ? H.y - 160 * dt : H.y;
      H.spr.setPosition(Math.round(H.x), Math.round(H.y)).setRotation(H.st === "drop" ? 0 : Math.sin(sc.time.now / 400) * 0.1);
      Math.random() < 0.25 && sc.fx.burst("rise", H.x, H.y + 10, 1, 0x9ad8ff);
    }
    sc._bossLim = R.bars[0].down >= 1 ? [ox + R.bars[0].x + 30, ox + R.bars[1].x - 30] : null;
  },
  phase(sc, e, n, S) {
    const R = setup(sc, S), b = S.rm.b;
    if (n === 1) {
      for (const q of R.bars) q.down = 0.01;
      sc.cameras.main.shake(500, 0.006);
    }
    if (n === 2) {
      // 투구가 떨어져 나가 따로 떠오름
      e.fz && (e.fz.sfx = "_h");
      R.helm = { x: e.cx + e.facing * 10, y: e.body.y - 130, st: "hover", t: 2.5, spr: sc.add.image(e.cx, e.body.y - 130, helmTex(sc)).setScale(1.6).setDepth(13) };
      sc.fx.burst("rise", e.cx, e.body.y - 130, 14, 0x9ad8ff);
    }
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.rod;
    if (R) { for (const q of R.ch) q.spr.destroy(), q.chain.destroy(); for (const q of R.bars) q.spr.destroy(); R.helm?.spr.destroy(), R.helm?.shd?.destroy(); }
    S.rod = null;
    sc._bossLim = null;
  },
};
// 샹들리에에 깔림: 쓰러졌다 일어나고 갑옷에 금
function crush(sc, S, e) {
  const M = e.fz.mem;
  M.broken = 1;
  e.fz.sfx = (S.phase ?? 0) >= 2 ? "_h" : "_b1";
  e.body.vx = 0;
  e.stunT = Math.max(e.stunT ?? 0, 2.5);
  e._brk = { t0: sc.time.now, dur: 2500, kind: "kneel" };
  sc.fx.burst("chunk", e.cx, e.body.y - 80, 14, 0x76818f);
}
BOSS_OF.g2_m2 = BOSS;

register(ID, {
  ...pxRod,
  speed: 58, sight: 900, heavy: 1,
  // 비틀거리거나 칼이 박힌 동안 · 금 간 갑옷은 더 아프다
  damage(e, dmg) {
    const M = e.fz?.mem;
    return dmg * (M?.stuck ? 1.3 : 1) * (M?.broken ? 1.25 : 1);
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const lim = () => { if (host._bossLim) return host._bossLim; const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 40, ox + s.rm.b.x1 - 40]; };
    const sfx = () => P() < 2 && (e.fz.sfx = M.broken ? "_b1" : "");
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.6), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    function* strike(nm, fw, h, mult, at) {
      A.once(nm);
      // 베면서 한 걸음 내디딤
      for (let t = 0; t < at; t += DT) (A.walk(e.facing, 200, { climb: !1 }), yield 0);
      A.stop(1);
      A.sound("swing", 1);
      A.melee(fw, h, mult, { knock: 1.3, back: -14 }) && A.sound("heavyHit", 0.8);
    }
    // ── 3연베기 ──
    function* chain() {
      M.used.push("chain");
      A.face(), A.stop(1);
      A.tele(0.8);
      A.sound("growl", 0.5);
      yield A.once("cut1W") * 0 + 0.8;
      yield* strike("cut1", 140, 96, 1.4, 0.12);
      yield 0.4;
      A.face();
      yield* strike("cut2", 112, 96, 1.3, 0.04);
      yield 0.3;
      // 2단계부터: 가끔 셋째 대신 늦은 찍기 (속임수)
      if (P() >= 1 && Math.random() < 0.4) return yield* late(!0);
      A.face();
      A.tele(0.55);
      yield A.once("cut3W") * 0 + 0.55;
      A.once("cut3");
      for (let t = 0; t < 0.16; t += DT) (A.walk(e.facing, 260, { climb: !1 }), yield 0);
      A.stop(1);
      A.sound("swing", 1);
      A.melee(150, 80, 1.3, { knock: 1.5, back: -14 }) && A.sound("heavyHit", 0.9);
      A.shake(5), A.sound("thud", 0.9), A.burst("chunk", 130, -4, 8, 0x5e554a), A.burst("rise", 130, -6, 6, 0xdff2ff);
      M.stuck = 1;
      for (let t = 0; t < 0.8; t += DT) (A.stop(0.3), yield 0);
      M.stuck = 0;
      A.play("idle");
      yield 0.5;
    }
    // ── 늦은 찍기 (fromChain: 3연베기에서 이어짐) ──
    function* late(fromChain) {
      fromChain || M.used.push("late");
      A.face(), A.stop(1);
      A.play("lateW");
      A.sound("growl", 0.4);
      const hold = 0.9 + Math.random() * 0.8;
      for (let t = 0; t < hold; t += DT) (A.stop(1), yield 0);
      // 눈빛이 번쩍: 이제 내려친다
      A.tele(0.35);
      A.sound("rattle", 0.6);
      A.burst("rise", 14, -150, 6, 0x9ad8ff);
      warn(e.cx + e.facing * 95, 130, 0, 0.6);
      yield 0.35;
      A.once("late");
      yield 0.08;
      A.sound("swing", 1);
      A.melee(160, 96, 1.5, { knock: 1.6, back: -14 }) && A.sound("heavyHit", 1);
      A.shake(7), A.sound("thud", 1), A.burst("chunk", 140, -4, 10, 0x5e554a);
      M.stuck = 1;
      for (let t = 0; t < 1.0; t += DT) (A.stop(0.3), yield 0);
      M.stuck = 0;
      A.play("idle");
      yield 0.5;
    }
    // ── 방패 돌진 ──
    function* bash() {
      M.used.push("bash");
      A.face(), A.stop(1);
      const dir = e.facing, [L0, L1] = lim();
      A.tele(0.8);
      A.sound("snort", 0.6);
      A.once("bashW");
      yield 0.8;
      A.play("bash");
      A.sound("dash", 0.9);
      let hit = !1, wall = !1;
      const sp = P() >= 1 ? 500 : 450;
      for (let t = 0; t < 3; t += DT) {
        e.body.vx = dir * sp;
        !hit && e.playerInRect(e.cx - 40 + dir * 20, e.body.y - 48, 80, 48) && ((hit = !0), e.hit(1.2, !0, void 0, void 0, 1.5), A.sound("heavyHit", 0.8));
        Math.random() < 0.5 && A.burst("dust", -dir * 30, -2, 2, 0x8a7e6a);
        if ((dir > 0 && e.cx >= L1) || (dir < 0 && e.cx <= L0)) { wall = !0; break; }
        yield 0;
      }
      e.body.vx = 0;
      if (!wall) { A.play("idle"); return void (yield 0.6); }
      // 벽을 들이받음: 비틀 · 가까운 샹들리에가 흔들림
      A.shake(8), A.sound("thud", 1), A.sound("heavyHit", 0.7);
      A.burst("chunk", 40, -60, 10, 0x5e554a);
      const s = S();
      if (s?.rod) {
        const ox = s.ox ?? 0, q = s.rod.ch.filter((c) => c.st === "hang").sort((a, c) => Math.abs(ox + a.x - e.cx) - Math.abs(ox + c.x - e.cx))[0];
        q && Math.abs(ox + q.x - e.cx) < 200 && loosen(host, s, q);
      }
      M.stuck = 1;
      A.once("crash");
      for (let t = 0; t < 1.3; t += DT) (A.stop(1), yield 0);
      M.stuck = 0;
      A.play("idle");
      yield 0.4;
    }
    // ── 투구 던지기 ──
    function* hurl() {
      M.used.push("hurl");
      A.face(), A.stop(1);
      A.tele(0.7);
      A.sound("rattle", 0.6);
      yield A.once("throwW") * 0 + 0.7;
      A.once("throw");
      yield 0.1;
      A.sound("swing", 0.9);
      const dir = e.facing, [L0, L1] = lim(), gy = e.body.y, x0 = e.cx + dir * 30;
      const end = dir > 0 ? Math.min(L1 + 20, x0 + 380) : Math.max(L0 - 20, x0 - 380), T0 = Math.abs(end - x0) / 380;
      const key = helmTex(host);
      A.shoot({ sprite: key, speed: 0, gravity: 0, life: T0, radius: 8, spin: 1 }, x0, gy - 14, dir > 0 ? 0 : Math.PI, 1.0, { opts: { vx: dir * 380, vy: 0, scale: 1.4, onDone: (pr) => {
        if (e.dead) return;
        host.fx.burst("chunk", pr.x, pr.y, 4, 0x76818f);
        // 높게 돌아옴 (서 있으면 머리 위로 지나감)
        const im = host.add.image(pr.x, gy - 84, key).setScale(1.4).setDepth(12);
        e.fz.temp.push(im);
        host.tweens.add({ targets: im, x: e.cx, y: gy - 120, rotation: -dir * 12, duration: T0 * 1000, onComplete: () => im.destroy() });
      } } });
      for (let t = 0; t < T0 * 2 + 0.1; t += DT) (A.stop(1), A.play("throw"), yield 0);
      yield A.once("catch") * 0 + 0.4;
      A.play("idle");
      yield 0.5;
    }
    cool(e, "chain", 0.5, 1), cool(e, "bash", 2, 3), cool(e, "late", 3, 4), cool(e, "hurl", 4, 5);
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
        ready(e, "chain") && d < 190 && opt.push(["chain", 3]);
        ready(e, "late") && d < 170 && opt.push(["late", 1.4]);
        ready(e, "bash") && d > 150 && opt.push(["bash", 2]);
        ready(e, "hurl") && P() < 2 && d > 130 && opt.push(["hurl", 1.6]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.8 : 1;
      if (pick === "chain") (yield* chain(), cool(e, "chain", 2.6 * k, 3.4 * k));
      else if (pick === "late") (yield* late(), cool(e, "late", 6 * k, 8 * k));
      else if (pick === "bash") (yield* bash(), cool(e, "bash", 6 * k, 8 * k));
      else if (pick === "hurl") (yield* hurl(), cool(e, "hurl", 7, 9));
      else {
        if (d > 110) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P() >= 1 ? 1.25 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.45 : 0.65;
    }
  },
});
