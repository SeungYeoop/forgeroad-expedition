// ④ 아이언베인 보스 · 쇠먹는 그륌 (그림 pgrim.js) — 품질 계획 6-3
//   방: 바닥을 따라 광차 레일이 깔려 있고 광석을 실은 광차 하나가 서 있다.
//       광차 쪽으로 걸어 들어가면 광차가 밀려 굴러간다. 굴러간 광차가 그륌을 들이받으면 껍질 판이 깨지고 그륌이 비틀거린다(2.2초)
//       껍질이 성할수록 그륌은 덜 아프다 (판 셋 다 = 피해 50% · 하나 깨짐 = 75% · 다 깨짐 = 100%)
//   1단계 (100~50%)
//     땅에서 솟기 : 파고들어(0.9) 땅속으로 — 흙더미가 내 쪽으로 기어 옴 → 멈춘 자리에 금(0.8) → 입을 벌리고 솟음 — 피하기: 금 밖으로
//     광석 뱉기   : 고개를 들고 볼을 부풀림(0.8) → 쇳덩이 셋을 내 자리 둘레로 뱉음 — 피하기: 떨어질 자리 밖으로
//     벽 파고 돌진: 벽 쪽으로 파고들어 사라짐 → 반대편 벽에서 돌 부스러기가 떨어짐(0.9) → 굴을 뚫고 나와 바닥을 따라 돌진 (높이 48) — 피하기: 뛰어넘기
//                   돌진 길에 광차를 세워 두면 그륌이 광차에 처박혀 껍질이 깨진다
//   2단계 (50% 아래): 솟기 두 번 잇달아 · 쇳덩이 다섯 · 돌진이 벽에 닿으면 한 번 더 되돌아옴
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxGrim } from "./pgrim.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_grim";
const CW = 46, CH = 34; // 광차 폭 · 높이
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const canvasTex = (sc, key, w, h, draw) => {
  if (sc.textures.exists(key)) return key;
  const c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const k = (y * w + x) * 4; d[k] = (col >> 16) & 255, d[k + 1] = (col >> 8) & 255, d[k + 2] = col & 255, d[k + 3] = 255; };
  draw(put, w, h);
  // 외곽선
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x07080a);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
};
// ── 그림: 레일 한 칸 (침목 둘 · 녹슨 쇠 레일) ──
const railTex = (sc) => canvasTex(sc, "br_grimrail", 32, 8, (put) => {
  const WD = [0x1c120a, 0x30200e, 0x483018, 0x5e4222];
  for (const x0 of [3, 19]) for (let x = x0; x < x0 + 9; x++) for (let y = 3; y < 8; y++) put(x, y, WD[y === 3 ? 3 : y === 7 ? 0 : (x + y * 3) % 5 ? 2 : 1]);
  for (let x = 0; x < 32; x++) { put(x, 1, hs(x, 1) > 0.8 ? 0xa86a3a : 0x8a929a); put(x, 2, hs(x, 2) > 0.7 ? 0x6a3a1a : 0x4a525c); }
  for (const x of [5, 13, 21, 29]) put(x, 2, 0x22262c);
});
// ── 그림: 광차 (판자 상자 · 쇠 띠 · 바퀴 넷 · 위에 철광석과 구리 덩이) ──
const cartTex = (sc, dmg) => canvasTex(sc, `br_grimcart_${dmg}`, CW + 4, CH + 4, (put, w) => {
  const WD = [0x1a1008, 0x2e1e0e, 0x463016, 0x5e4220, 0x76562c];
  const FE = [0x14161a, 0x2a2e34, 0x464c54, 0x6a727c, 0x9aa2ac];
  const ORE = [0x2a2422, 0x4a4240, 0x6a605a, 0x8a7e76], RU = [0x5e240c, 0x843a14, 0xa8521e], CU = [0x1e4a40, 0x2a6658, 0x4aa08e];
  // 짐: 위로 수북한 광석
  for (let k = 0; k < 18; k++) {
    const cx = 6 + hs(k, 7) * (w - 12), cy = 9 - hs(k, 8) * 5 + (dmg ? 3 : 0), r = 2.5 + hs(k, 9) * 3, C = hs(k, 10) > 0.75 ? RU : hs(k, 10) > 0.6 ? CU : ORE;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) x * x + y * y <= r * r && put(cx + x, cy + y, C[Math.max(0, Math.min(C.length - 1, Math.round(C.length - 1 - (y + r) / (2 * r) * (C.length - 1) + (x < 0 ? 0.4 : -0.4))))]);
  }
  // 상자: 아래로 좁아지는 판자 몸통
  for (let y = 10; y < 30; y++) {
    const ins = Math.round((y - 10) * 0.18);
    for (let x = 2 + ins; x < w - 2 - ins; x++) {
      const board = Math.floor((y - 10) / 5), seam = (y - 10) % 5 === 4;
      put(x, y, seam ? WD[0] : WD[Math.max(1, Math.min(4, 2 + (board % 2) + (hs(x, y) > 0.85 ? 1 : 0) - (x < 4 + ins || x > w - 6 - ins ? 1 : 0)))]);
    }
  }
  // 쇠 띠 · 모서리 쇠 · 대갈못
  for (let x = 2; x < w - 2; x++) put(x, 10, FE[4]), put(x, 11, FE[2]);
  for (const x0 of [3, w - 7]) for (let y = 11; y < 29; y++) for (let x = 0; x < 3; x++) put(x0 + x + Math.round((y - 10) * 0.18) * (x0 < 10 ? 1 : -1), y, FE[x === 0 ? 3 : 1]);
  for (const x of [8, w / 2, w - 9]) for (const y of [14, 24]) put(x, y, FE[4]);
  // 부딪혀 우그러진 자국
  dmg && [[w / 2 - 4, 18], [w / 2 + 3, 21]].forEach(([x, y]) => { put(x, y, WD[0]); put(x + 1, y + 1, WD[0]); put(x + 2, y, WD[0]); });
  // 바퀴
  for (const cx of [9, w - 10]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.hypot(x, y); r <= 4.4 && put(cx + x, 32 + y, r < 1.5 ? FE[4] : r > 3.4 ? FE[0] : FE[y < 0 ? 2 : 1]); }
});

// ── 광차: 밀림 · 구름 · 벽에 튕김 · 그륌과 부딪힘 ──
function cart(sc, S) {
  if (S.cart) return S.cart;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.cart = { x: b.x0 + W * 0.5 + (hs(S.rm.gx | 0, 3) - 0.5) * 120, vx: 0, spin: 0, cd: 0, hitCd: 0, spr: sc.add.image(0, 0, cartTex(sc, 0)).setOrigin(0.5, 1).setDepth(10) };
  return S.cart;
}
const BOSS = {
  id: ID,
  name: "쇠먹는 그륌",
  phases: [0.5],
  spawnIn: 200,
  hp: 12,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    // 레일 (한 번만 깔기)
    if (!S.rails) {
      S.rails = [];
      for (let x = b.x0 + 16; x < b.x1 - 16; x += 32) S.rails.push(sc.add.image(ox + x, b.y + 1, railTex(sc)).setOrigin(0.5, 1).setDepth(4));
      // 양 끝: 레일 멈춤목 (나무 받침 · 쇠 고리)
      for (const x of [b.x0 + 10, b.x1 - 10]) S.rails.push(sc.add.rectangle(ox + x, b.y - 4, 8, 12, 0x3a2614).setStrokeStyle(1, 0x0a0806).setDepth(4));
    }
    const c = cart(sc, S), p = sc.player, e = S.boss;
    c.cd > 0 && (c.cd -= dt), c.hitCd > 0 && (c.hitCd -= dt);
    // 밀기: 광차 쪽으로 걸어 들어가면 그 방향으로 굴러간다
    if (p && !p.dead && c.cd <= 0 && Math.abs(c.vx) < 60 && Math.abs(p.cx - (ox + c.x)) < CW / 2 + 6 && Math.abs(p.body.y - b.y) < 20) {
      const d = Math.sign(ox + c.x - p.cx) || p.facing;
      if (p.body.vx * d > 40) (c.vx = d * ((S.phase ?? 0) >= 1 ? 470 : 430)), (c.cd = 0.6), sc.fx.burst("dust", ox + c.x - d * 18, b.y - 2, 5, 0x5a4a3a), sc.cameras.main.shake(60, 0.002);
    }
    // 구름 · 마찰 · 벽
    c.x += c.vx * dt;
    c.vx *= Math.pow(0.55, dt);
    Math.abs(c.vx) < 12 && (c.vx = 0);
    if (c.x < b.x0 + CW / 2 + 14) (c.x = b.x0 + CW / 2 + 14), (c.vx = Math.abs(c.vx) * 0.3);
    if (c.x > b.x1 - CW / 2 - 14) (c.x = b.x1 - CW / 2 - 14), (c.vx = -Math.abs(c.vx) * 0.3);
    c.spin += c.vx * dt;
    Math.abs(c.vx) > 150 && Math.random() < 0.4 && sc.fx.burst("dust", ox + c.x - Math.sign(c.vx) * 14, b.y - 1, 1, 0xd0a060);
    // 그륌과 부딪힘: 굴러온 광차 · 또는 돌진하던 그륌이 서 있는 광차에 처박힘
    if (e && !e.dead && !e.fz?.mem.under && c.hitCd <= 0 && Math.abs(e.body.y - b.y) < 12) {
      const gap = Math.abs(ox + c.x - e.cx) - (CW / 2 + (e.body.w ?? 110) / 2);
      const rush = e.fz?.mem.rush && Math.sign(ox + c.x - e.cx) === Math.sign(e.body.vx);
      if (gap < 0 && (Math.abs(c.vx) > 200 && Math.sign(e.cx - ox - c.x) === Math.sign(c.vx) || rush)) {
        const d = Math.sign(ox + c.x - e.cx) || 1;
        c.vx = d * 260, c.hitCd = 1.2, c.x = e.cx - ox + d * (CW / 2 + (e.body.w ?? 110) / 2 + 2);
        c.spr.setTexture(cartTex(sc, 1));
        crash(sc, S, e);
      }
    }
    c.spr.setPosition(Math.round(ox + c.x), b.y - 1).setAngle(Math.abs(c.vx) > 150 ? Math.sin(c.spin * 0.3) * 2 : 0);
    // 측정 봇이 읽는 광차
    sc._bossCart = { x: ox + c.x, vx: c.vx, w: CW };
  },
  phase(sc, e, n, S) {
    const b = S.rm.b, ox = S.ox ?? 0;
    // 새 단계: 천장에서 돌 부스러기가 쏟아짐 (흐름이 바뀌는 신호)
    for (let k = 0; k < 10; k++) sc.time.delayedCall(70 * k, () => sc.fx.burst("chunk", ox + b.x0 + 40 + Math.random() * (b.x1 - b.x0 - 80), b.y - 150, 4, 0x5a504a));
    e.fz && ((e.fz.mem.under = 0), e.sprite?.setAlpha(1));
  },
  intro(sc, e) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    for (const r of S.rails ?? []) r.destroy();
    S.cart?.spr.destroy();
    S.rails = S.cart = null;
    sc._bossCart = null;
  },
};
// 광차에 처박힘: 껍질 판 하나가 깨지고 비틀거림
function crash(sc, S, e) {
  const M = e.fz.mem, sh = (M.shell ?? 0) + 1;
  M.shell = Math.min(2, sh);
  e.fz.sfx = M.shell ? `_s${M.shell}` : "";
  M.rush = 0;
  e.body.vx = 0;
  const kt = sh <= 2 ? 2.2 : 1.4;
  e.stunT = Math.max(e.stunT ?? 0, kt);
  e._brk = { t0: sc.time.now, dur: kt * 1000, kind: "crash" };
  sc.cameras.main.shake(220, 0.008);
  sc.fx.burst("chunk", e.cx, e.body.y - 40, 14, sh <= 2 ? 0x843a14 : 0x5a504a), sc.fx.burst("chunk", e.cx, e.body.y - 36, 8, 0x2a6658), sc.fx.burst("dust", e.cx, e.body.y - 2, 12, 0x6a5a48);
}
BOSS_OF.g0_1 = BOSS;

register(ID, {
  ...pxGrim,
  speed: 80, sight: 900, heavy: 1,
  // 껍질이 성할수록 덜 아프다 · 땅속에서는 닿지 않는다
  damage(e, dmg) {
    const M = e.fz?.mem;
    if (!M) return dmg;
    if (M.under) return 0;
    return dmg * [0.5, 0.75, 1][M.shell ?? 0];
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const T = (t) => Math.max(0.65, P() >= 1 ? t * 0.9 : t); // 예고는 0.65초 아래로 줄이지 않는다
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 60, ox + s.rm.b.x1 - 60]; };
    const bx = (x) => { const [a, c] = lim(); return Math.max(a, Math.min(c, x)); };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    const show = (on) => { M.under = on ? 0 : 1; e.sprite?.setAlpha(on ? 1 : 0); };
    M.used = M.used ?? [];
    // 생각이 끊겼다 다시 시작될 때(무릎 · 처박힘 · 단계 전환) 땅 위로
    M.rush = 0;
    M.under && show(!0);
    e.fz.sfx = M.shell ? `_s${M.shell}` : "";
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.7), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // 땅속 이동: 흙더미가 기어 감
    function* tunnel(tx, sp) {
      for (let t = 0; t < 2.4; t += DT) {
        const d = tx - e.cx;
        if (Math.abs(d) < 8) break;
        e.body.vx = Math.sign(d) * sp;
        Math.random() < 0.5 && host.fx.burst("dust", e.cx, gy() - 2, 2, 0x5a4632);
        Math.random() < 0.15 && host.fx.burst("chunk", e.cx, gy() - 4, 1, 0x4a3e34);
        yield 0;
      }
      e.body.vx = 0;
    }
    // ── 땅에서 솟기 ──
    function* rise(again) {
      M.used.push("rise");
      A.face(), A.stop(1);
      if (!again) {
        A.tele(T(0.9));
        A.sound("growl", 0.6);
        yield A.once("burrow");
        A.shake(2), A.burst("dust", 0, -2, 10, 0x5a4632);
      }
      show(!1);
      yield* tunnel(bx(A.p.cx), 260);
      const tx = bx(e.cx), tl = T(again ? 1.0 : 0.8); // 이어 솟기는 예고를 조금 길게
      warn(tx, 100, 0, tl + 0.35);
      // 금 · 흙이 들썩임
      for (let j = 0; j < 5; j++) host.time.delayedCall(j * (tl * 200), () => !e.dead && host.fx.burst("dust", tx + (Math.random() - 0.5) * 70, gy() - 2, 3, 0x6a5038));
      A.sound("rattle", 0.5);
      yield tl;
      show(!0);
      A.face();
      A.once("rise");
      A.shake(5), A.sound("heavyHit", 0.9);
      A.burst("chunk", 0, -10, 14, 0x4a3e34), A.burst("dust", 0, -2, 14, 0x6a5038);
      let hit = !1;
      for (let t = 0; t < 0.3; t += DT) {
        !hit && e.playerInRect(tx - 40, gy() - 90, 80, 90) && ((hit = !0), e.hit(1.5, !0, void 0, void 0, 1.4));
        yield 0;
      }
      // 솟은 뒤 몸을 털며 빈틈
      yield 0.5;
      A.play("idle");
      yield P() >= 1 && !again ? 0.3 : 0.9;
      // 2단계: 한 번 더
      if (P() >= 1 && !again) {
        A.tele(T(0.7));
        yield A.once("burrow") * 0.7;
        yield* rise(!0);
      }
    }
    // ── 광석 뱉기 ──
    function* spit() {
      M.used.push("spit");
      A.face(), A.stop(1);
      A.tele(T(0.8));
      A.sound("snort", 0.6);
      A.once("spitW");
      yield T(0.8);
      A.once("spit");
      A.sound("swing", 0.8);
      const n = P() >= 1 ? 5 : 3, ox = e.cx + e.facing * 84, oy = e.body.y - 26, g = 900;
      // 떨어질 자리: 내 자리와 그 둘레 (사이가 비어 빠져나갈 곳이 있다)
      const offs = n === 3 ? [0, -78, 78] : [0, -64, 64, -128, 128];
      for (let k = 0; k < n; k++) {
        const tx = bx(A.p.cx + offs[k] + (Math.random() - 0.5) * 10), Tf = 0.75 + Math.abs(tx - ox) / 1400;
        warn(tx, 40, 0, Tf + 0.05);
        A.shoot({ sprite: "p_rock", speed: 0, gravity: g, life: Tf + 0.04, radius: 9 }, ox, oy, 0, 1.2, {
          opts: { vx: (tx - ox) / Tf, vy: (gy() - 8 - oy - 0.5 * g * Tf * Tf) / Tf, scale: 1.6, tint: k % 3 === 1 ? 0xa8521e : k % 3 === 2 ? 0x388272 : 0x6a605a, spin: 6, onDone: (pr) => (host.fx.burst("chunk", pr.x, pr.y, 5, 0x5a504a), host.fx.burst("dust", pr.x, pr.y, 4, 0x6a5038)) },
        });
        yield 0.07;
      }
      yield 0.6;
      A.play("idle");
      yield P() >= 1 ? 0.5 : 0.8;
    }
    // ── 벽 파고 돌진 ──
    function* rush() {
      M.used.push("rush");
      const [L0, L1] = lim();
      // 가까운 벽으로 파고든다
      const wall = e.cx - L0 < L1 - e.cx ? -1 : 1;
      A.tele(T(0.8));
      A.sound("growl", 0.7);
      e.facing = wall;
      A.play("tunW");
      for (let t = 0; t < 1.6; t += DT) {
        const tx = wall < 0 ? L0 - 20 : L1 + 20;
        if (Math.abs(tx - e.cx) < 10) break;
        A.walk(wall, 200, { climb: !1 });
        Math.random() < 0.4 && A.burst("dust", 40, -4, 2, 0x5a4632);
        yield 0;
      }
      e.body.vx = 0;
      A.shake(3), A.burst("chunk", 40, -30, 10, 0x4a3e34);
      show(!1);
      let from = -wall;
      for (let pass = 0; pass < (P() >= 1 ? 2 : 1); pass++) {
        // 반대편 벽 속으로 옮겨 감 → 돌 부스러기가 떨어짐
        const sx = from < 0 ? L0 - 40 : L1 + 40, tl = T(0.9);
        e.body.x = sx;
        e.facing = -from;
        for (let j = 0; j < 6; j++) host.time.delayedCall(j * (tl * 160), () => !e.dead && (host.fx.burst("chunk", sx + from * -10, gy() - 30 - Math.random() * 60, 3, 0x5a504a), host.fx.burst("dust", sx, gy() - 20, 3, 0x6a5a48)));
        A.sound("rattle", 0.8);
        yield tl;
        // 튀어나와 바닥을 따라 돌진
        show(!0);
        M.rush = 1;
        A.play("charge");
        A.shake(4), A.sound("dash", 1), A.burst("chunk", from * -20, -30, 12, 0x4a3e34);
        let hit = !1;
        const sp = P() >= 1 ? 520 : 470;
        for (let t = 0; t < 3; t += DT) {
          if (!M.rush) return; // 광차에 처박힘
          e.body.vx = -from * sp;
          !hit && A.melee(60, 48, 2.6, { knock: 1.4, back: -30 }) && ((hit = !0), A.sound("heavyHit", 0.8));
          Math.random() < 0.5 && A.burst("dust", -40, -2, 2, 0x6a5038);
          if ((-from > 0 && e.cx > L1 - 10) || (-from < 0 && e.cx < L0 + 10)) break;
          yield 0;
        }
        M.rush = 0;
        e.body.vx = 0;
        // 반대편 벽에 박힘
        A.once("crash");
        A.shake(4), A.sound("thud", 1), A.burst("chunk", 50, -30, 8, 0x4a3e34);
        yield 0.9;
        from = -from;
      }
      A.play("idle");
      yield P() >= 1 ? 0.4 : 0.7;
    }
    cool(e, "rise", 1.5, 2.5), cool(e, "spit", 2.5, 3.5), cool(e, "rush", 5, 7);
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
      const d = Math.abs(A.dx);
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "rise") && opt.push(["rise", d > 140 ? 2.4 : 1]);
        ready(e, "spit") && d > 90 && opt.push(["spit", 2]);
        ready(e, "rush") && opt.push(["rush", 1.6]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k2 = P() >= 1 ? 0.8 : 1;
      if (pick === "rise") (yield* rise(!1), cool(e, "rise", 4 * k2, 5.5 * k2));
      else if (pick === "spit") (yield* spit(), cool(e, "spit", 4 * k2, 5.5 * k2));
      else if (pick === "rush") (yield* rush(), cool(e, "rush", 8 * k2, 10 * k2));
      else {
        // 가까우면 쇠 이빨로 문다 (짧은 예고)
        if (d < 120 && ready(e, "bite")) {
          M.used.push("bite");
          A.stop(1), A.tele(T(0.65));
          A.once("biteW");
          yield T(0.65);
          A.once("bite");
          let hit = !1;
          for (let t = 0; t < 0.25; t += DT) (e.body.vx = e.facing * 160, !hit && A.melee(80, 40, 2, { knock: 1 }) && (hit = !0), yield 0);
          e.body.vx = 0;
          cool(e, "bite", 2.2, 3);
          A.play("idle");
          yield 1;
          continue;
        }
        if (d > 130) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P() >= 1 ? 1.25 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.5 : 0.8;
    }
  },
});
