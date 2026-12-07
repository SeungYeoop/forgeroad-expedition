// ④ 웹크로프트 보스 · 거미 여왕 아란 (그림 paran.js) — 품질 계획 6-3
//   방: 거미줄이 덮인 굴. 천장 곳곳에 실이 늘어져 있음
//   공격
//     다리 찌르기 : 앞다리 두 쌍을 높이 듦(0.7) → 앞 170px 땅을 내리찍음 — 피하기: 멀리 · 등 뒤
//     실 뭉치    : 배를 들어(0.7) 실 뭉치를 높이 쏨 → 떨어지는 그림자 자리에만 맞고 그 자리에 끈끈한 거미줄(3초, 밟으면 조금씩 아픔)
//     매달려 덮치기: 실을 쏘아 천장으로 올라감 · 실 끝에 실 매듭이 늘어짐 → 매달린 채 실 뭉치를 떨굼 → 내 자리 표시(1.0) 뒤 떨어져 덮침
//                   매달린 동안 매듭을 끊으면 그대로 떨어져 2.5초 뒤집혀 버둥댐(그동안 1.4배로 아픔). 매달린 아란은 거의 안 다침
//     뛰어 찌르기: 다리를 모았다가(0.7) 내 자리(표시)로 뛰어올라 내리꽂음 → 가까우면 곧바로 찌르기 (2단계)
//   2단계 (50%): 실 뭉치 셋 · 더 자주 매달림 · 덮친 뒤 바로 찌르기
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxAran, pxSilk } from "./paran.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_aran", SILK = "gb_aransilk";
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const px = (d, w, x, y, col, a = 255) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y * w * 4 >= d.length) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = a; };
// 땅에 붙은 거미줄 (방사형 실 + 고리 · 이슬)
function webTex(sc) {
  const key = "br_aranweb";
  if (sc.textures.exists(key)) return key;
  const w = 64, h = 14, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const cx = 32, cy = 12;
  for (let k = 0; k < 9; k++) { const a = Math.PI * (k / 8); for (let r = 0; r < 34; r += 0.5) px(d, w, cx + Math.cos(a) * r, cy - Math.sin(a) * r * 0.36, r > 26 ? 0x9a9a90 : 0xd4d4ca, 200); }
  for (const R of [9, 17, 25, 31]) for (let a = 0; a < Math.PI; a += 0.02) px(d, w, cx + Math.cos(a) * R, cy - Math.sin(a) * R * 0.36 + Math.sin(a * 9) * 0.6, R > 24 ? 0x8a8a80 : 0xc4c4ba, 170);
  for (let i = 0; i < 10; i++) px(d, w, 6 + hs(i, 1, 3) * 52, 4 + hs(i, 2, 3) * 8, 0xffffff, 255);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
function setup(sc, S) {
  if (S.aran) return S.aran;
  const b = S.rm.b, top = b.top ?? b.y - 300;
  S.aran = { ceil: Math.max(top + 6, b.y - 290), webs: [], line: sc.add.graphics().setDepth(9.5), silk: null };
  return S.aran;
}
const BOSS = {
  id: ID,
  name: "거미 여왕 아란",
  phases: [0.5],
  spawnIn: 220,
  hp: 34,
  atk: 4.3,
  tick(sc, S) {
    const e = S.boss, p = sc.player, R = setup(sc, S), ox = S.ox ?? 0, b = S.rm.b;
    const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    const M = e?.fz?.mem;
    // 매달림: 몸을 천장에 고정 (그림 뒤집음)
    if (e && !e.dead && M) {
      if (M.hy != null) (e.body.y = M.hy), (e.body.vy = 0), (e.body.vx = 0);
      e.sprite?.setFlipY?.(!!M.flip);
    }
    // 실: 천장 → 아란 / 실 매듭
    R.line.clear();
    if (e && !e.dead && M?.thread) {
      R.line.lineStyle(2, 0xd4d4ca, 0.85).lineBetween(e.cx, R.ceil - 30, e.cx, e.body.y - (M.flip ? e.body.h + 40 : e.body.h));
      if (R.silk && !R.silk.dead) R.line.lineStyle(1.5, 0xc4c4ba, 0.8).lineBetween(R.silk.cx, e.body.y, R.silk.cx, R.silk.body.y - R.silk.body.h);
    }
    if (R.silk) {
      const k = R.silk;
      if (k.dead) R.silk = null;
      else (k.body.vx = k.body.vy = 0), k._ay != null && (k.body.y = k._ay);
    }
    sc._bossKnots = R.silk && !R.silk.dead ? [{ x: R.silk.cx, y: R.silk.body.y, e: R.silk }] : null;
    // 끈끈한 거미줄: 밟으면 조금씩 아픔
    for (let i = R.webs.length - 1; i >= 0; i--) {
      const q = R.webs[i];
      q.t -= dt, q.cd -= dt;
      q.spr.setAlpha(Math.min(1, q.t * 2));
      if (p && !p.dead && e && !e.dead && q.cd <= 0 && Math.abs(p.cx - q.x) < 26 && p.body.onGround && Math.abs(p.body.y - b.y) < 10) (q.cd = 0.6), e.hit?.(0.1, !1, void 0, void 0, 0.2);
      q.t <= 0 && (q.spr.destroy(), R.webs.splice(i, 1));
    }
    sc._bossHaz = R.webs.map((q) => ({ x: q.x, w: 52, y: b.y, t: q.t })); // 바닥 위험 (봇이 장판처럼 피함)
    void ox;
  },
  phase(sc, e, n, S) {
    e.fz && (e.fz.sfx = "_c1");
    sc.cameras.main.shake(400, 0.006);
  },
  intro(sc, e, S) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    const R = S.aran;
    if (R) {
      R.line.destroy();
      for (const q of R.webs) q.spr.destroy();
      R.silk && !R.silk.dead && R.silk.remove?.();
    }
    S.aran = null;
    sc._bossKnots = sc._bossHaz = null;
  },
};
BOSS_OF.gm1_2 = BOSS;

register(SILK, {
  ...pxSilk,
  speed: 0, sight: 0, heavy: 1, flying: 1,
  *brain(e, A) {
    for (;;) (A.play("idle"), (e.body.vx = 0), yield 0.2);
  },
});

register(ID, {
  ...pxAran,
  speed: 70, sight: 900, heavy: 1,
  damage(e, dmg) {
    const M = e.fz?.mem;
    return M?.hy != null ? dmg * 0.15 : M?.down ? dmg * 1.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const R = () => S()?.aran;
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 40, ox + s.rm.b.x1 - 40]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    const sfx = () => (e.fz.sfx = P() >= 1 ? (e.hp < e.maxHp * 0.25 ? "_c2" : "_c1") : "");
    M.used = M.used ?? [];
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.6), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // 실 뭉치 하나: 그림만 날아가고 떨어지는 그림자 자리(±18px)에만 맞음 → 그 자리에 거미줄
    function glob(ox, oy, tx, g = 900) {
      const [L0, L1] = lim();
      tx = Math.max(L0, Math.min(L1, tx));
      const Tf = Math.max(0.55, 0.7 + Math.abs(tx - ox) / 1500 - (oy < gy() - 150 ? 0.25 : 0));
      M.globEnd = Math.max(M.globEnd ?? 0, host.time.now / 1000 + Tf);
      warn(tx, 40, 0, Tf + 0.1);
      const sd = host.add.image(ox, oy, "p_spore").setScale(1.5).setTint(0xe6e6dc).setDepth(12), vx0 = (tx - ox) / Tf, vy0 = (gy() - 8 - oy - 0.5 * g * Tf * Tf) / Tf;
      const shd = host.add.ellipse(tx, gy() - 1, 10, 3, 0x000000, 0.35).setDepth(10);
      e.fz.temp?.push(sd, shd);
      host.tweens.addCounter({ from: 0, to: Tf, duration: Tf * 1000, onUpdate: (tw) => { const t = tw.getValue(); sd.active && sd.setPosition(ox + vx0 * t, oy + vy0 * t + 0.5 * g * t * t).setRotation(t * 6); shd.active && shd.setSize(10 + 26 * (t / Tf), 3 + 2 * (t / Tf)); }, onComplete: () => {
        sd.destroy(), shd.destroy();
        if (e.dead) return;
        host.fx.burst("dust", tx, gy() - 4, 6, 0xd4d4ca);
        const p = A.p;
        !p.dead && Math.abs(p.cx - tx) < 18 && p.body.y > gy() - 34 && e.hit(0.8, !1, void 0, void 0, 0.4);
        const r = R();
        r && r.webs.length < 6 && r.webs.push({ x: tx, t: 3, cd: 0.4, spr: host.add.image(tx, gy() + 1, webTex(host)).setOrigin(0.5, 1).setDepth(8.6) });
      } });
    }
    // ── 다리 찌르기 ──
    function* stab() {
      M.used.push("stab");
      // 실 뭉치가 아직 떠 있으면 다 떨어질 때까지 기다림 (예고가 겹치지 않게)
      while (host.time.now / 1000 < (M.globEnd ?? 0) + 0.15) (A.play("idle"), A.stop(1), yield 0);
      A.face(), A.stop(1);
      const tl = 0.7;
      A.tele(tl);
      warn(e.cx + e.facing * 95, 190, 0, tl + 0.26); // 바닥 예고선: 앞 170px
      A.sound("rattle", 0.7);
      yield A.once("stabW") * 0 + tl;
      A.once("stab");
      yield 0.08;
      A.sound("swing", 1);
      let hit = !1;
      for (let t = 0; t < 0.18; t += DT) { !hit && A.melee(170, 70, 2.0, { knock: 1.2 }) && ((hit = !0), A.sound("heavyHit", 0.8)); yield 0; }
      A.shake(4), A.burst("dust", 120, -2, 8, 0x7a6a5a);
      yield 0.55;
      A.play("idle");
      yield 0.35;
    }
    // ── 실 뭉치 ──
    function* web() {
      M.used.push("web");
      A.face(), A.stop(1);
      const tl = 0.7;
      A.tele(tl);
      A.sound("growl", 0.5);
      yield A.once("webW") * 0 + tl;
      A.once("web");
      A.sound("swing", 0.7);
      const n = P() >= 1 ? 3 : 1, px = A.p.cx;
      for (let i = 0; i < n; i++) {
        glob(e.cx - e.facing * 40, e.body.y - 70, px + (i === 0 ? 0 : (i === 1 ? -1 : 1) * 110) + (Math.random() - 0.5) * 16);
        yield 0.12;
      }
      yield 0.6;
      A.play("idle");
      yield 0.4;
    }
    // ── 매달려 덮치기 ──
    function* hang() {
      M.used.push("hang");
      A.face(), A.stop(1);
      const r = R();
      if (!r) return;
      const y0 = e.body.y, top = r.ceil + Math.round(e.body.h) + 40;
      // 실을 천장에 쏨
      A.tele(0.6);
      A.sound("rattle", 0.8);
      yield A.once("webW") * 0 + 0.6;
      M.thread = 1;
      A.sound("swing", 0.6);
      // 올라감
      M.hy = y0;
      for (let t = 0; t < 0.7; t += DT) { M.hy = y0 + (top - y0) * Math.min(1, t / 0.7) ** 1.6; t > 0.3 && ((M.flip = 1), A.play("hang")); yield 0; }
      M.hy = top, M.flip = 1;
      A.play("hang");
      // 실 끝에 매듭이 늘어짐 (닿는 높이)
      const ky = gy() - 58, k = host.spawnEnemy(SILK, Math.round(e.cx), Math.round(ky), { summoned: !0, noGold: !0, force: !0 });
      k && ((k.body.vy = 0), (k.maxHp = k.hp = Math.max(1, Math.round(k.maxHp * 0.35))), (k._ay = ky), (r.silk = k));
      const cut = () => r.silk && r.silk.dead;
      // 매달린 채 실 뭉치를 떨굼
      const T = P() >= 1 ? 3.0 : 3.6;
      let fell = !1;
      for (let t = 0, nx = 0.8; t < T; t += DT) {
        if (cut()) { fell = !0; break; }
        if (t >= nx) (nx += P() >= 1 ? 1.1 : 1.5), A.sound("swing", 0.5), glob(e.cx, e.body.y - 20, A.p.cx + (Math.random() - 0.5) * 30, 1200);
        A.play("hang");
        yield 0;
      }
      if (!fell && cut()) fell = !0;
      if (fell) {
        // 매듭이 끊김: 그대로 떨어져 뒤집혀 버둥댐
        A.sound("crack", 0.9);
        M.thread = 0, M.hy = null;
        for (let t = 0; t < 1.2 && !A.ground; t += DT) yield 0;
        M.flip = 0;
        A.shake(7), A.sound("thud", 1), A.burst("dust", 0, -2, 14, 0x7a6a5a);
        M.down = 1;
        e.stunT = Math.max(e.stunT ?? 0, 2.5);
        e._brk = { t0: host.time.now, dur: 2.5, kind: "kneel" };
        for (let t = 0; t < 2.5; t += DT) (A.stop(1), yield 0);
        M.down = 0;
        A.play("idle");
        yield 0.4;
        return;
      }
      // 내 자리로 기어가서 떨어짐: 자리 표시 1.0초
      const [L0, L1] = lim(), tx = Math.max(L0 + 30, Math.min(L1 - 30, A.p.cx)), tl = 1.0;
      warn(tx, 120, 0, tl + 0.25);
      r.silk && !r.silk.dead && r.silk.remove?.();
      r.silk = null;
      A.sound("growl", 0.7);
      const x0 = e.cx;
      for (let t = 0; t < tl; t += DT) { e.body.x += ((tx - x0) * DT) / tl; yield 0; }
      M.thread = 0, M.hy = null, M.flip = 0;
      A.play("drop");
      A.sound("swing", 1);
      for (let t = 0; t < 1.2 && !A.ground; t += DT) yield 0;
      A.once("land");
      A.shake(9), A.sound("thud", 1), A.sound("heavyHit", 0.6);
      A.burst("dust", 0, -2, 16, 0x7a6a5a), A.burst("chunk", 0, -4, 8, 0x4a3e34);
      e.playerInRect(e.cx - 60, e.body.y - 70, 120, 70) && e.hit(1.5, !0, void 0, void 0, 1.4);
      yield 0.7;
      A.play("idle");
      if (P() >= 1 && Math.abs(A.dx) < 190) return yield* stab();
      yield 0.5;
    }
    // ── 뛰어 찌르기: 다리를 모았다가(0.7) 내 자리로 뛰어올라 여덟 다리로 내리꽂음 ──
    function* pounce() {
      M.used.push("pounce");
      A.face(), A.stop(1);
      const [L0, L1] = lim(), tx = Math.max(L0 + 30, Math.min(L1 - 30, A.p.cx)), x0 = e.cx, y0 = e.body.y;
      A.tele(0.7);
      A.sound("rattle", 0.8);
      warn(tx, 120, 0, 1.45);
      yield A.once("stabW") * 0 + 0.7;
      A.play("drop");
      A.sound("swing", 1);
      const T0 = 0.6, off = e.cx - e.body.x;
      for (let t = 0; t < T0; t += DT) { const u = t / T0; (e.body.x = x0 + (tx - x0) * u - off), (e.body.y = y0 - Math.sin(u * Math.PI) * 120), (e.body.vy = e.body.vx = 0); yield 0; }
      e.body.y = y0;
      A.once("land");
      A.shake(7), A.sound("thud", 1);
      A.burst("dust", 0, -2, 14, 0x7a6a5a);
      e.playerInRect(e.cx - 60, e.body.y - 60, 120, 60) && e.hit(1.6, !0, void 0, void 0, 1.4);
      yield 0.6;
      A.play("idle");
      if (Math.abs(A.dx) < 180) return yield* stab();
      yield 0.3;
    }
    cool(e, "stab", 0.5, 1), cool(e, "web", 1.5, 2.5), cool(e, "hang", 5, 7), cool(e, "pounce", 3, 4);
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
        ready(e, "stab") && d < 180 && opt.push(["stab", 3]);
        ready(e, "web") && d > 120 && opt.push(["web", 2]);
        ready(e, "hang") && opt.push(["hang", 2.2]);
        ready(e, "pounce") && P() >= 1 && d > 100 && opt.push(["pounce", 1.6]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k = P() >= 1 ? 0.8 : 1;
      if (pick === "stab") (yield* stab(), cool(e, "stab", 2.4 * k, 3.2 * k));
      else if (pick === "web") (yield* web(), cool(e, "web", 4 * k, 5.5 * k));
      else if (pick === "hang") (yield* hang(), cool(e, "hang", 9 * k, 11 * k));
      else if (pick === "pounce") (yield* pounce(), cool(e, "pounce", 6, 8));
      else {
        if (d > 110) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P() >= 1 ? 1.2 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      A.play("idle");
      yield P() >= 1 ? 0.45 : 0.65;
    }
  },
});
