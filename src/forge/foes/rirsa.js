// ④ 보그플로트 보스 · 늪구름 뱀 이르사 (그림 pirsa.js) — 품질 계획 6-3
//   방: 늪 하늘. 이끼 낀 뜬 섬 셋(양옆 낮게 · 가운데 높게). 머리가 지나간 길을 몸 마디 열여섯이 따라옴
//   공격
//     꿰뚫기   : 방 끝 높이 솟아 목을 젖힘(0.8, 노린 자리 표시) → 일직선으로 내리꽂고 반대편으로 솟음 (2단계 두 번)
//     섬 조이기: 내게 가까운 섬을 몸으로 두 바퀴 감음(섬이 기울고 흔들림, 1.6초) → 조여서 부숨. 그 섬 위에 있으면 크게 아픔
//               부서진 섬은 다음 단계에 다시 떠오름
//     독비     : 가운데 높이 솟아 고개를 젖힘(0.8) → 독 덩어리가 그림자 자리로 떨어짐 · 떨어진 자리에 독 웅덩이 2초
//     물기     : 쉬는 동안 낮게 다가와 고개를 젖혔다(0.6) 앞을 묾
//     꼬리 쳐내기: 쉬는 동안 1초 안에 네 대 맞으면 몸을 틀어(0.35) 둘레 110px를 쳐냄 — 연타하지 말고 끊어 치기
import { register } from "./core.js";
import { pxIrsa, irsaSeg } from "./pirsa.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_irsa", NSEG = 16, GAP = 17;
const ISL = [[0.2, 86], [0.5, 140], [0.8, 86]], IW = 104, IH = 30;
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const px = (d, w, x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y * w * 4 >= d.length) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
// 몸 마디 그림 → 텍스처
function segTex(sc, sz) {
  const key = `br_irsaseg_${sz}`;
  if (sc.textures.exists(key)) return key;
  const cv = irsaSeg(sz, 0), src = cv.rgba(), c = document.createElement("canvas");
  c.width = cv.W, c.height = cv.H;
  const g = c.getContext("2d"), img = g.createImageData(cv.W, cv.H);
  img.data.set(new Uint8ClampedArray(src.buffer, src.byteOffset, cv.W * cv.H * 4));
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
// 뜬 섬: 이끼 덮인 흙덩이 · 밑으로 늘어진 뿌리
function islTex(sc) {
  const key = "br_irsaisl";
  if (sc.textures.exists(key)) return key;
  const w = IW + 8, h = IH + 26, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const E = [0x0e0a06, 0x1e160e, 0x2e2216, 0x40301e, 0x524028], M = [0x1a2a10, 0x2c4018, 0x405a22, 0x56742e];
  for (let x = 2; x < w - 2; x++) {
    const u = (x - w / 2) / (w / 2 - 2), bot = 6 + (1 - u * u) * (IH - 4) + hs(x, 1, 2) * 3;
    for (let y = 4; y < bot; y++) { let l = y < 7 ? 4 : 3 - Math.floor((y / bot) * 3) + (u < -0.3 ? 1 : 0); hs(x, y, 3) > 0.9 && (l -= 1); px(d, w, x, y, E[Math.max(0, Math.min(4, l))]); }
    for (let y = 2; y < 6 + hs(x, 5, 2) * 2; y++) px(d, w, x, y, M[y < 3 ? 3 : 2 - (hs(x, y, 6) > 0.6 ? 1 : 0)]);
  }
  for (let k = 0; k < 6; k++) { let x = 14 + k * 16 + hs(k, 7, 1) * 6; const L0 = 8 + hs(k, 8, 1) * 16; for (let y = IH - 4; y < IH + L0 && y < h; y++) { px(d, w, x, y, E[1]); y % 5 === 0 && (x += hs(k, y, 9) > 0.5 ? 1 : -1); } }
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) px(d, w, x, y, 0x050403);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
function setup(sc, S) {
  if (S.irsa) return S.irsa;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.irsa = {
    isl: ISL.map(([u, h]) => ({ x: b.x0 + W * u, h, gone: 0, tilt: 0, shake: 0, spr: sc.add.image(0, 0, islTex(sc)).setOrigin(0.5, 0).setDepth(9) })),
    segs: Array.from({ length: NSEG }, (_, i) => sc.add.image(0, 0, segTex(sc, i < 6 ? 0 : i < 12 ? 1 : 2)).setDepth(8.9 - i * 0.001)),
    trail: [], pools: [],
  };
  return S.irsa;
}
const BOSS = {
  id: ID,
  name: "늪구름 뱀 이르사",
  phases: [0.6, 0.3],
  spawnIn: 220,
  hp: 10,
  atk: 1.8,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx, W = sc.world, e = S.boss, p = sc.player;
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    const R = setup(sc, S), dyn = W ? (W.dyn ??= []) : null;
    for (const q of R.isl) {
      q.shake = Math.max(0, q.shake - dt);
      const jx = q.shake > 0 ? Math.sin(sc.time.now / 30) * 2 : 0;
      q.spr.setVisible(!q.gone).setPosition(Math.round(ox + q.x + jx), b.y - q.h - 4).setRotation(q.tilt);
      !q.gone && dyn && dyn.push({ on: 1, x0: gx + q.x - IW / 2 + 4, x1: gx + q.x + IW / 2 - 4, y0: b.y - q.h, y1: b.y - q.h + 10 });
    }
    // 몸: 머리가 지나간 길을 따라 마디가 늘어섬
    if (e && !e.dead) {
      const hx = e.cx - e.facing * 46, hy = e.body.y - 26;
      const tr = R.trail, last = tr[0];
      if (!last || Math.hypot(hx - last[0], hy - last[1]) > 3) tr.unshift([hx, hy]);
      tr.length > 400 && (tr.length = 400);
      let k = 0, acc = 0, prev = [hx, hy];
      for (let i = 0; i < NSEG; i++) {
        const want = (i + 1) * GAP;
        while (k < tr.length - 1 && acc + Math.hypot(tr[k + 1][0] - tr[k][0], tr[k + 1][1] - tr[k][1]) < want) (acc += Math.hypot(tr[k + 1][0] - tr[k][0], tr[k + 1][1] - tr[k][1])), k++;
        const q = tr[Math.min(k + 1, tr.length - 1)] ?? [hx - e.facing * want, hy];
        const a = Math.atan2(prev[1] - q[1], prev[0] - q[0]), left = Math.cos(a) < 0;
        R.segs[i].setVisible(!0).setPosition(q[0], q[1]).setFlipX(left).setRotation(left ? a - Math.PI : a);
        prev = q;
      }
    } else for (const s of R.segs) s.setVisible(!1);
    // 독 웅덩이
    for (let i = R.pools.length - 1; i >= 0; i--) {
      const q = R.pools[i];
      q.t -= dt, q.cd -= dt;
      q.g.setAlpha(Math.min(0.6, q.t * 0.6));
      Math.random() < 0.15 && sc.fx.burst("rise", q.x + (Math.random() - 0.5) * 30, b.y - 4, 1, 0xa8b448);
      if (p && !p.dead && e && !e.dead && q.cd <= 0 && Math.abs(p.cx - q.x) < 22 && p.body.onGround && Math.abs(p.body.y - b.y) < 10) (q.cd = 0.5), e.hit?.(0.1, !1, void 0, void 0, 0.2);
      q.t <= 0 && (q.g.destroy(), R.pools.splice(i, 1));
    }
    sc._bossHaz = R.pools.map((q) => ({ x: q.x, w: 50, y: b.y, t: q.t })); // 독 웅덩이 (봇이 장판처럼 피함)
    sc._bossPlats = R.isl.filter((q) => !q.gone).map((q) => ({ x: ox + q.x, w: IW - 8, y: b.y - q.h, on: !0 }));
  },
  phase(sc, e, n, S) {
    // 새 단계: 부서진 섬이 다시 떠오름
    for (const q of S.irsa?.isl ?? []) (q.gone = 0), (q.tilt = 0);
    e.fz && (e.fz.sfx = n >= 2 ? "_c2" : "_c1");
    sc.cameras.main.shake(300, 0.005);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
    e.body.y = S.rm.b.y - 120;
  },
  teardown(sc, S) {
    const R = S.irsa;
    if (R) { for (const q of R.isl) q.spr.destroy(); for (const s of R.segs) s.destroy(); for (const q of R.pools) q.g.destroy(); }
    S.irsa = null;
    sc._bossPlats = sc._bossHaz = null;
  },
};
BOSS_OF.gm2_m1 = BOSS;

register(ID, {
  ...pxIrsa,
  speed: 160, sight: 900, heavy: 1, flying: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    // 연타 반격: 1초 안에 네 대 맞으면 꼬리로 쳐냄 (쉬는 동안)
    if (M) { const n = e.host.time.now / 1000; M.hits = (M.hits ?? []).filter((t) => n - t < 1.0); M.hits.push(n); M.hits.length >= 4 && (M.punish = 1); }
    return M?.coiling ? dmg * 0.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host, B = e.body;
    const S = () => room(e);
    const P = () => phase(e);
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const rb = () => { const s = S(); if (!s) return { x0: e.cx - 400, x1: e.cx + 400, y: B.y + 120 }; const ox = s.ox ?? 0; return { x0: ox + s.rm.b.x0, x1: ox + s.rm.b.x1, y: s.rm.b.y }; };
    const bx = (x, m = 50) => { const r = rb(); return Math.max(r.x0 + m, Math.min(r.x1 - m, x)); };
    function* flyTo(x, y, sp, maxT = 2, anim = "fly") {
      A.play(anim);
      for (let t = 0; t < maxT; t += DT) {
        const dx = x - e.cx, dy = y - B.y, d = Math.hypot(dx, dy);
        if (d < 10) break;
        B.vx = (dx / d) * sp, B.vy = (dy / d) * sp;
        Math.abs(dx) > 6 && (e.facing = dx > 0 ? 1 : -1);
        yield 0;
      }
      B.vx *= 0.3, B.vy *= 0.3;
    }
    function* hover(t, anim = "idle") {
      A.play(anim);
      for (let k = 0; k < t; k += DT) {
        if (M.punish) { M.punish = 0, M.hits = []; yield* whip(); return; }
        (A.stop(0.15), (B.vy = Math.sin(k * 4) * 16), yield 0);
      }
    }
    // ── 꼬리 쳐내기: 연타 반격 (예고 0.35 · 몸 둘레 110px) ──
    function* whip() {
      M.used.push("whip");
      A.stop(1);
      A.tele(0.35);
      A.sound("growl", 0.8);
      A.play("pierceW");
      warn(e.cx, 220, 0, 0.5);
      for (let t = 0; t < 0.35; t += DT) (A.stop(0.2), yield 0);
      A.once("bite");
      A.sound("swing", 1), A.shake(4);
      e.playerInRect(e.cx - 110, B.y - 80, 220, 90) && (e.hit(1.1, !0, void 0, void 0, 1.6), A.sound("heavyHit", 0.8));
      yield 0.5;
    }
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.6), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 꿰뚫기 ──
    function* pierce() {
      M.used.push("pierce");
      const r = rb(), side = A.p.cx < (r.x0 + r.x1) / 2 ? 1 : -1;
      yield* flyTo(side > 0 ? r.x1 - 40 : r.x0 + 40, r.y - 220, 360, 1.8);
      e.facing = -side;
      const tl = 0.8, tx = bx(A.p.cx, 70);
      A.tele(tl);
      A.sound("bossRoar", 0.4);
      A.once("pierceW");
      warn(tx, 120, 0, tl + 0.8);
      for (let t = 0; t < tl; t += DT) (A.stop(0.2), yield 0);
      A.play("pierce");
      A.sound("dash", 1);
      const sx = e.cx, sy = B.y, gy = r.y - 8, dist = Math.hypot(tx - sx, gy - sy), sp = 680;
      let hit = !1;
      for (let t = 0; t < dist / sp + 0.2; t += DT) {
        B.vx = ((tx - sx) / dist) * sp, B.vy = ((gy - sy) / dist) * sp;
        !hit && e.playerInRect(e.cx - 34, B.y - 44, 68, 48) && ((hit = !0), e.hit(1.5, !0, void 0, void 0, 1.3));
        if (B.y >= gy - 2) break;
        yield 0;
      }
      A.shake(6), A.sound("thud", 0.9), host.fx.burst("dust", tx, r.y - 4, 14, 0x405a22);
      // 반대편으로 솟음 (낮게 스치며)
      const ex = bx(tx - side * 260);
      for (let t = 0; t < 0.6; t += DT) {
        B.vx = (ex - e.cx) * 3, B.vy = -260;
        !hit && e.playerInRect(e.cx - 30, B.y - 40, 60, 44) && ((hit = !0), e.hit(1.2, !0, void 0, void 0, 1.0));
        yield 0;
      }
      B.vx *= 0.3, B.vy = 0;
    }
    // ── 섬 조이기 ──
    function* coil() {
      M.used.push("coil");
      const s = S(), R = s?.irsa;
      if (!R) return;
      const ox = s.ox ?? 0, r = rb();
      const q = R.isl.filter((c) => !c.gone).sort((a, c) => Math.abs(ox + a.x - A.p.cx) - Math.abs(ox + c.x - A.p.cx))[0];
      if (!q) return yield* rain();
      const cx = ox + q.x, cy = r.y - q.h + 6, rx = IW / 2 + 34, ry = 46;
      yield* flyTo(cx + rx, cy, 380, 1.6);
      A.play("coil");
      A.sound("growl", 0.8);
      M.coiling = 1;
      const T = 1.6;
      warn(cx, IW + 40, 0, T + 0.3);
      for (let t = 0; t < T; t += DT) {
        const a = (t / T) * Math.PI * 4;
        B.vx = (cx + Math.cos(a) * rx - e.cx) / DT * 0.5, B.vy = (cy + Math.sin(a) * ry - 26 - B.y) / DT * 0.5;
        e.facing = -Math.sin(a) >= 0 ? 1 : -1;
        q.tilt = Math.sin(t * 9) * 0.06 * (t / T), q.shake = 0.1;
        yield 0;
      }
      // 조여서 부숨
      A.once("bite");
      A.shake(9), A.sound("crack", 1), A.sound("heavyHit", 0.7);
      host.fx.burst("chunk", cx, cy, 20, 0x2e2216), host.fx.burst("dust", cx, cy, 14, 0x405a22);
      const p = A.p;
      !p.dead && Math.abs(p.cx - cx) < IW / 2 + 6 && p.body.y < cy + 4 && p.body.y > cy - 70 && e.hit(1.7, !0, void 0, void 0, 1.4);
      q.gone = 1, q.tilt = 0;
      M.coiling = 0;
      B.vx = B.vy = 0;
      yield 0.5;
    }
    // ── 독비 ──
    function* rain() {
      M.used.push("rain");
      const r = rb(), gy = r.y;
      yield* flyTo((r.x0 + r.x1) / 2, gy - 230, 360, 1.6);
      A.face();
      A.tele(0.8);
      A.sound("growl", 0.6);
      A.once("rainW");
      for (let t = 0; t < 0.8; t += DT) (A.stop(0.2), yield 0);
      A.once("rain");
      A.sound("splat", 1);
      const n = P() >= 2 ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const tx = bx(i % 3 === 0 ? A.p.cx + (Math.random() - 0.5) * 30 : r.x0 + 60 + Math.random() * (r.x1 - r.x0 - 120), 40), Tf = 1.0;
        warn(tx, 40, 0, Tf + 0.1);
        const dr = host.add.ellipse(tx, gy - 250, 9, 12, 0x8a9834).setDepth(12), shd = host.add.ellipse(tx, gy - 1, 8, 3, 0x000000, 0.35).setDepth(10);
        e.fz.temp?.push(dr, shd);
        host.tweens.add({ targets: dr, y: gy - 6, duration: Tf * 1000, ease: "Quad.easeIn", onUpdate: () => shd.active && shd.setSize(8 + 20 * ((dr.y - gy + 250) / 244), 3), onComplete: () => {
          dr.destroy(), shd.destroy();
          if (e.dead) return;
          host.fx.burst("glow", tx, gy - 4, 6, 0xa8b448);
          const p = A.p;
          !p.dead && Math.abs(p.cx - tx) < 18 && p.body.y > gy - 34 && e.hit(0.8, !1, void 0, void 0, 0.4);
          const R = S()?.irsa;
          R && R.pools.length < 6 && R.pools.push({ x: tx, t: 2, cd: 0.3, g: host.add.ellipse(tx, gy, 46, 6, 0x6c7a26, 0.6).setDepth(8.6) });
        } });
        for (let t = 0; t < 0.22; t += DT) (A.stop(0.2), yield 0);
      }
      yield 0.6;
    }
    // ── 물기 ──
    function* bite() {
      M.used.push("bite");
      const r = rb();
      yield* flyTo(bx(A.p.cx - Math.sign(A.dx || 1) * 120), r.y - 34, 320, 1.2);
      A.face();
      A.tele(0.6);
      A.sound("growl", 0.6);
      A.play("pierceW");
      for (let t = 0; t < 0.6; t += DT) (A.stop(0.2), yield 0);
      A.once("bite");
      A.sound("swing", 0.9);
      for (let t = 0; t < 0.12; t += DT) (B.vx = e.facing * 500, (B.vy = 0), yield 0);
      B.vx = 0;
      A.melee(90, 50, 1.2, { knock: 1.2 }) && A.sound("heavyHit", 0.8);
      yield 0.5;
    }
    cool(e, "pierce", 1, 2), cool(e, "coil", 4, 5), cool(e, "rain", 3, 4), cool(e, "bite", 1, 2);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      e.aggro = !0;
      const k = P() >= 2 ? 0.8 : 1, s = S();
      const onIsl = (s?.irsa?.isl ?? []).some((q) => !q.gone && Math.abs(A.p.cx - ((s.ox ?? 0) + q.x)) < IW / 2 && A.p.body.y < rb().y - 40);
      const pick = (() => {
        const opt = [];
        ready(e, "pierce") && opt.push(["pierce", 2]);
        ready(e, "coil") && opt.push(["coil", onIsl ? 3 : 1]);
        ready(e, "rain") && opt.push(["rain", 1.5]);
        ready(e, "bite") && opt.push(["bite", 1.8]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      if (pick === "pierce") (yield* pierce(), P() >= 1 && (yield* pierce()), cool(e, "pierce", 6 * k, 8 * k));
      else if (pick === "coil") (yield* coil(), cool(e, "coil", 9 * k, 11 * k));
      else if (pick === "rain") (yield* rain(), cool(e, "rain", 9 * k, 11 * k));
      else if (pick === "bite") (yield* bite(), cool(e, "bite", 3 * k, 4 * k));
      else {
        // 쉬는 동안: 낮게 맴돎 (칠 수 있음)
        const r = rb();
        yield* flyTo(bx(A.p.cx + (e.cx < A.p.cx ? -130 : 130)), r.y - 4, 280, 1.2, "fly");
        yield* hover(P() >= 2 ? 0.6 : 0.9);
        continue;
      }
      yield* flyTo(e.cx, rb().y - 4, 300, 0.8, "fly");
      yield* hover(P() >= 2 ? 0.6 : 0.9);
    }
  },
});
