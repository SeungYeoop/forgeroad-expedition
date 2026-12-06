// ④ 모스바크 보스 · 이끼뿔 에이크 (그림 peik.js) — 품질 계획 6-3
//   방: 바닥 위 58px에 덩굴 발판 셋이 자라고 시든다 (자람 0.8초 → 단단함 → 누렇게 떨림 1.2초 → 사라짐 → 다시 자람).
//       발판은 엇갈려 돌아서 늘 하나 이상 서 있다. 바닥에 깔리는 공격(꽃가루 · 착지 울림)은 발판 위가 안전하다
//   1단계 (100~66%)
//     뿔 쓸기   : 고개를 깊이 숙여 뿔 숲을 앞으로(0.75) → 낮게 앞으로 휘두름 (높이 40) — 피하기: 뛰기 · 발판 위
//     뛰어 찍기 : 웅크림(0.8) · 노린 자리에 흙먼지 → 날아올라 그 자리에 내리꽂음, 땅이 울림(±95) — 피하기: 표시 밖으로 · 착지 순간 뛰기
//     덩굴 채찍 : 뒷다리로 일어섬(0.7) → 앞발로 내리침, 내 발밑에 차례로 금(0.7) → 덩굴 가시 (높이 64) — 피하기: 계속 움직이기
//     꽃가루 숨 : 고개를 들어 들이켬(0.8) · 뿔 꽃이 부풂 → 앞 바닥에 꽃가루 구름 2.2초 — 피하기: 등 뒤 · 발판 위
//   2단계 (66~33%): 발판이 더 빨리 시들고 덩굴 가시가 넷 · 꽃가루가 더 멀리
//   3단계 (33% 아래): 고개를 땅에 찧어 가까운 뿔이 부러진다 (그림 _b) — 가벼워져 빠름, 쓸기 뒤에 곧바로 뛰어 찍기를 잇는다
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxEik } from "./peik.js";
import { DT, ready, cool, hop } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_eik";
const PL_W = 72, PL_Y = 58, PL_H = 8; // 덩굴 발판 폭 · 바닥 위 높이 · 두께
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };

// ── 그림: 덩굴 발판 (얽힌 덩굴 줄기 · 잎 · 늘어진 가닥) st 0 = 푸름 · 1 = 시듦 ──
function platTex(sc, st) {
  const key = `br_eikplat_${st}`;
  if (sc.textures.exists(key)) return key;
  const w = PL_W + 8, h = PL_H + 22, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const k = (y * w + x) * 4; d[k] = (col >> 16) & 255, d[k + 1] = (col >> 8) & 255, d[k + 2] = col & 255, d[k + 3] = 255; };
  const STEM = st ? [0x1a140a, 0x3a2c14, 0x5a4420, 0x7a6030] : [0x0e1608, 0x1e3010, 0x30481a, 0x466424];
  const LF = st ? [0x2a200c, 0x5a4418, 0x86682a, 0xa8883a] : [0x0e1a08, 0x1e3a10, 0x30561a, 0x4a7a26];
  // 줄기 넷이 서로 꼬여 판을 이룸
  for (let k = 0; k < 4; k++)
    for (let x = 2; x < w - 2; x++) {
      const y = 4 + PL_H / 2 + Math.sin(x * 0.18 + k * 1.7) * (PL_H / 2 - 1) + (k - 1.5) * 0.6;
      for (let t = -1; t <= 1; t++) put(x, y + t, STEM[t === -1 ? 3 : t === 0 ? 2 : 1]);
    }
  // 잎: 윗면을 덮음
  for (let x = 1; x < w - 1; x++) {
    if (hs(x, 1, st) > 0.55) for (let t = 0; t < 3; t++) put(x + (t === 1 ? 1 : 0), 3 - t + (hs(x, 2) > 0.5 ? 1 : 0), LF[3 - t]);
    hs(x, 3, st) > 0.8 && put(x, 4, LF[2]);
  }
  // 늘어진 가닥 (아래로)
  for (let x = 4; x < w - 4; x += 3 + Math.floor(hs(x, 4) * 5)) {
    const l = 4 + Math.floor(hs(x, 5) * (st ? 6 : 12));
    for (let y = 0; y < l; y++) put(x + (y > l / 2 && hs(x, 6) > 0.5 ? 1 : 0), 4 + PL_H + y, y % 4 === 3 ? LF[2] : STEM[1]);
  }
  // 외곽선
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x080a06);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
// ── 그림: 땅에서 솟는 덩굴 가시 (가시 돋은 줄기 둘이 꼬여 뾰족하게) ──
function spikeTex(sc) {
  const key = "br_eikspike";
  if (sc.textures.exists(key)) return key;
  const w = 22, h = 70, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const k = (y * w + x) * 4; d[k] = (col >> 16) & 255, d[k + 1] = (col >> 8) & 255, d[k + 2] = col & 255, d[k + 3] = 255; };
  const C = [0x0e1608, 0x1e3010, 0x30481a, 0x466424, 0x5e8030];
  for (let y = 2; y < h; y++) {
    const u = y / h, r = 1 + u * 3.6;
    for (const k of [0, 1]) {
      const cx = w / 2 + Math.sin(y * 0.22 + k * Math.PI) * u * 3;
      for (let x = -r; x <= r; x++) put(cx + x, y, C[Math.max(0, Math.min(4, Math.round(2 + (x < 0 ? 1.5 : -1) - (k ? 1 : 0))))]);
    }
    // 가시
    y % 7 === 3 && (put(w / 2 + r + 2, y - 1, 0xb0a070), put(w / 2 + r + 1, y, 0x6a6040));
    y % 7 === 6 && (put(w / 2 - r - 2, y - 1, 0xb0a070), put(w / 2 - r - 1, y, 0x6a6040));
  }
  for (let y = 0; y < 3; y++) put(w / 2, y, C[4]);
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x060804);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}

// ── 덩굴 발판: 자람 → 단단함 → 시듦 → 사라짐 ──
const CYC = (ph) => (ph >= 1 ? { up: 4.6, wither: 1.2, gone: 2.6 } : { up: 7, wither: 1.2, gone: 3 });
function plats(sc, S) {
  if (S.plats) return S.plats;
  const b = S.rm.b, W = b.x1 - b.x0;
  // 엇갈린 시작: 셋이 한꺼번에 사라지지 않게
  S.plats = [0.24, 0.5, 0.76].map((u, i) => ({ x: b.x0 + W * u + (i === 1 ? 0 : (hs(i, 9) - 0.5) * 40), st: "up", t: [1.5, 4.5, 7.5][i], g: 1, spr: sc.add.image(0, 0, platTex(sc, 0)).setOrigin(0.5, 0).setDepth(9) }));
  return S.plats;
}
function stepPlats(sc, S, dt) {
  const ps = plats(sc, S), cy = CYC(S.phase ?? 0), p = sc.player, b = S.rm.b, ox = S.ox ?? 0;
  for (const q of ps) {
    q.t -= dt;
    if (q.st === "grow") (q.g = Math.min(1, q.g + dt / 0.8)), q.g >= 1 && ((q.st = "up"), (q.t = cy.up));
    else if (q.st === "up" && q.t <= 0) (q.st = "wither"), (q.t = cy.wither), q.spr.setTexture(platTex(sc, 1));
    else if (q.st === "wither" && q.t <= 0) {
      (q.st = "gone"), (q.t = cy.gone);
      sc.fx.burst("chunk", ox + q.x, b.y - PL_Y, 6, 0x7a6030), sc.fx.burst("dust", ox + q.x, b.y - PL_Y, 6, 0x86682a);
    } else if (q.st === "gone" && q.t <= 0) {
      // 플레이어가 그 자리에 끼면 기다린다
      const inside = p && Math.abs(p.cx - (ox + q.x)) < PL_W / 2 + 8 && p.body.y > b.y - PL_Y - 2 && p.body.y - 30 < b.y - PL_Y + PL_H;
      inside ? (q.t = 0.3) : ((q.st = "grow"), (q.g = 0), q.spr.setTexture(platTex(sc, 0)), sc.fx.burst("rise", ox + q.x, b.y - PL_Y, 6, 0x6e9234));
    }
  }
}
const solidPlat = (q) => q.st === "up" || q.st === "wither" || (q.st === "grow" && q.g > 0.6);

const BOSS = {
  id: ID,
  name: "이끼뿔 에이크",
  phases: [0.66, 0.33],
  spawnIn: 200,
  hp: 16,
  tick(sc, S) {
    const W = sc.world, b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    stepPlats(sc, S, dt);
    for (const q of S.plats) {
      const sh = q.st === "wither" ? (Math.random() - 0.5) * 2 : 0;
      q.spr.setVisible(q.st !== "gone").setPosition(Math.round(ox + q.x + sh), b.y - PL_Y - 4).setScale(q.st === "grow" ? 0.3 + 0.7 * q.g : 1, q.st === "grow" ? q.g : 1);
      solidPlat(q) && W && (W.dyn ??= []).push({ on: 1, x0: gx + q.x - PL_W / 2, x1: gx + q.x + PL_W / 2, y0: b.y - PL_Y, y1: b.y - PL_Y + PL_H });
    }
    // 측정 봇이 읽는 발판 목록 (구역 좌표 → 화면 좌표)
    sc._bossPlats = S.plats.map((q) => ({ x: ox + q.x, w: PL_W, y: b.y - PL_Y, on: solidPlat(q), st: q.st, t: q.t }));
  },
  phase(sc, e, n, S) {
    const b = S.rm.b, ox = S.ox ?? 0;
    // 새 단계: 발판이 한꺼번에 다시 자란다 (흐름이 바뀌는 신호)
    for (const q of plats(sc, S)) q.st !== "up" && ((q.st = "grow"), (q.g = 0), q.spr.setTexture(platTex(sc, 0)));
    for (let k = 0; k < 8; k++) sc.time.delayedCall(90 * k, () => sc.fx.burst("rise", ox + b.x0 + 60 + Math.random() * (b.x1 - b.x0 - 120), b.y - 4, 5, 0x6e9234));
    if (n === 2) e.fz && (e.fz.mem.snap = 1);
  },
  intro(sc, e) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    for (const q of S.plats ?? []) q.spr.destroy();
    S.plats = null;
    sc._bossPlats = null;
  },
};
BOSS_OF.gm1_0 = BOSS;

register(ID, {
  ...pxEik,
  speed: 70, sight: 900, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const T = (t) => Math.max(0.65, P() >= 2 ? t * 0.85 : t); // 예고는 0.65초 아래로 줄이지 않는다
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const bx = (x) => { const s = S(); if (!s) return x; const ox = s.ox ?? 0; return Math.max(ox + s.rm.b.x0 + 40, Math.min(ox + s.rm.b.x1 - 40, x)); };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    M.used = M.used ?? [];
    // 3단계 시작: 고개를 땅에 찧어 뿔이 부러진다
    if (M.snap === 1 && host.bossIntro) {
      M.snap = 2;
      A.stop(1), A.face();
      yield A.once("snap") * 0.5;
      A.shake(5), A.sound("heavyHit", 1), A.sound("bossRoar", 0.6);
      e.fz.sfx = "_b";
      A.burst("chunk", 30, -110, 14, 0x846842), A.burst("chunk", 20, -120, 10, 0x40641f), A.burst("dust", 40, -2, 10, 0x6a5038);
      yield 0.45;
    }
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.7), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 뿔 쓸기 ──
    function* sweep() {
      M.used.push("sweep");
      A.face(), A.stop(1);
      const tl = T(0.75);
      A.tele(tl);
      A.sound("growl", 0.6);
      A.once("sweepW");
      yield tl;
      A.once("sweep");
      A.sound("swing", 0.9);
      let hit = !1;
      for (let t = 0; t < 0.42; t += DT) {
        e.body.vx = t < 0.28 ? e.facing * (P() >= 2 ? 260 : 210) : e.body.vx * 0.8;
        t > 0.06 && t < 0.34 && !hit && A.melee(124, 40, 2.4, { knock: 1.2, back: -34 }) && ((hit = !0), A.shake(3), A.sound("heavyHit", 0.8));
        Math.random() < 0.5 && A.burst("dust", 60, -2, 1, 0x6a5038);
        yield 0;
      }
      A.burst("chunk", 90, -20, 4, 0x40641f);
      // 휘두른 뒤 고개를 드는 동안 빈틈
      A.play("idle");
      yield P() >= 2 ? 0.8 : 1.2;
    }
    // ── 뛰어 찍기 ──
    function* leap() {
      M.used.push("leap");
      A.face(), A.stop(1);
      const tl = T(0.8), tx = bx(A.p.cx + (Math.random() - 0.5) * 20);
      A.tele(tl);
      A.sound("snort", 0.7);
      A.once("leapW");
      warn(tx, 190, 0, tl + 1.2);
      // 노린 자리: 흙먼지가 오름
      for (let k = 0; k < 4; k++) host.time.delayedCall(k * (tl * 250), () => host.fx.burst("dust", tx + (Math.random() - 0.5) * 70, gy() - 3, 5, 0x6a5038));
      yield tl;
      const g = 1500, vy0 = 640, FT = (2 * vy0) / g;
      A.once("leap");
      A.sound("dash", 0.8);
      hop(e, Math.sign(tx - e.cx) || e.facing, 0, vy0);
      let t = 0;
      for (; t < 2.2; t += DT) {
        e.body.vx = (tx - e.cx) / Math.max(0.12, FT - t);
        if (t > 0.15 && A.ground) break;
        yield 0;
      }
      // 착지: 땅울림 (바닥에 선 것만)
      e.body.vx = 0;
      A.once("land");
      A.shake(6), A.sound("thud", 1);
      A.burst("dust", 0, -2, 16, 0x6a5038), A.burst("chunk", 0, -6, 8, 0x40641f);
      const p = A.p;
      if (!p.dead && Math.abs(p.cx - e.cx) < 95 && (p.body.onGround || p.body.y > e.body.y - 6) && Math.abs(p.body.y - e.body.y) < 22) e.hit(2.6, !0, void 0, void 0, 1.3);
      // 착지 뒤 다리를 추스르는 빈틈
      yield 0.8;
      A.play("idle");
      yield P() >= 2 ? 0.5 : 0.8;
    }
    // ── 덩굴 채찍 ──
    function* vines() {
      M.used.push("vines");
      A.face(), A.stop(1);
      const tl = T(0.7);
      A.tele(tl);
      A.sound("growl", 0.7);
      A.once("vineW");
      yield tl;
      A.once("vine");
      A.shake(4), A.sound("thud", 0.9);
      A.burst("dust", 50, -2, 10, 0x6a5038);
      const n = P() >= 2 ? 5 : P() >= 1 ? 4 : 3;
      for (let k = 0; k < n; k++) {
        // 2단계부터 둘씩: 내 발밑 + 한쪽 옆 (피할 쪽을 골라야 한다)
        const xs = [bx(A.p.cx)];
        P() >= 1 && xs.push(bx(A.p.cx + (k % 2 ? 64 : -64)));
        for (const x of xs) spike(x);
        yield P() >= 1 ? 0.48 : 0.5;
      }
      yield 0.5;
      A.play("idle");
      yield P() >= 2 ? 0.3 : 0.5;
    }
    function spike(x) {
      {
        const y = gy();
        warn(x, 40, 0, 0.7 + 0.45);
        // 금 · 흙이 들썩임 (0.7초)
        for (let j = 0; j < 4; j++) host.time.delayedCall(j * 170, () => !e.dead && host.fx.burst("dust", x + (Math.random() - 0.5) * 20, y - 2, 3, 0x5a4020));
        host.time.delayedCall(700, () => {
          if (e.dead) return;
          const sp = host.add.image(x, y + 2, spikeTex(host)).setOrigin(0.5, 1).setDepth(11).setScale(1, 0.1);
          host.tweens.add({ targets: sp, scaleY: 1, duration: 90, yoyo: !0, hold: 260, onComplete: () => sp.destroy() });
          host.fx.burst("chunk", x, y - 4, 5, 0x40641f), A.sound("swing", 0.6);
          let done = 0;
          for (let i = 0; i < 6; i++) host.time.delayedCall(i * 60, () => { !done && !e.dead && e.playerInRect(x - 13, y - 64, 26, 64) && ((done = 1), e.hit(2.1, !0, void 0, void 0, 1)); });
        });
      }
    }
    // ── 꽃가루 숨 ──
    function* pollen() {
      M.used.push("pollen");
      A.face(), A.stop(1);
      const tl = T(0.8);
      A.tele(tl);
      A.sound("snort", 0.5);
      yield A.once("pollenW");
      A.play("pollen");
      A.sound("rattle", 0.6);
      const n = P() >= 1 ? 5 : 4, y = gy();
      for (let k = 0; k < n; k++) {
        const x = e.cx + e.facing * (70 + k * 52);
        if (S() && (x < (S().ox ?? 0) + S().rm.b.x0 + 10 || x > (S().ox ?? 0) + S().rm.b.x1 - 10)) break;
        A.zone(x, y, 56, P() >= 1 ? 3.2 : 2.2, 0.6, { el: "phys", kind: "pollen" });
        warn(x, 56, 0, P() >= 1 ? 3.3 : 2.3);
        for (let j = 0; j < 3; j++) host.fx.burst("rise", x + (Math.random() - 0.5) * 40, y - 10 - Math.random() * 20, 2, 0xe8d870);
        yield 0.06;
      }
      yield 0.9;
      A.play("idle");
      yield P() >= 2 ? 0.3 : 0.5;
    }
    cool(e, "sweep", 0.6, 1), cool(e, "leap", 1.5, 2.5), cool(e, "vines", 3, 4), cool(e, "pollen", 2, 3);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      if (!A.ground) {
        yield 0;
        continue;
      }
      e.aggro = !0;
      const d = Math.abs(A.dx), front = A.dx * e.facing > 0;
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "sweep") && d < 150 && opt.push(["sweep", 3]);
        ready(e, "leap") && opt.push(["leap", d > 170 ? 3 : 0.8]);
        ready(e, "vines") && opt.push(["vines", 1.6]);
        ready(e, "pollen") && d < 260 && opt.push(["pollen", front && d > 60 ? 2 : 0.8]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k3 = P() >= 2 ? 0.75 : 1;
      if (pick === "sweep") {
        yield* sweep();
        cool(e, "sweep", 2.6 * k3, 3.6 * k3);
        // 3단계: 쓸고 나서 곧바로 뛰어 찍기
        if (P() >= 2 && Math.abs(A.dx) > 90) (yield* leap(), cool(e, "leap", 4, 5));
      } else if (pick === "leap") {
        yield* leap();
        // 2단계부터: 내려앉자마자 한 번 더
        if (P() >= 1 && Math.abs(A.dx) > 100) yield* leap();
        cool(e, "leap", 4 * k3, 5.5 * k3);
      }
      else if (pick === "vines") (yield* vines(), cool(e, "vines", 6 * k3, 8 * k3));
      else if (pick === "pollen") (yield* pollen(), cool(e, "pollen", 5 * k3, 7 * k3));
      else {
        if (d > 110) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P() >= 2 ? 1.35 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 2 ? 0.5 : 0.8;
    }
  },
});
