// ④ 드립스톤 보스 · 종유 등딱지 볼그 (그림 pvolg.js) — 품질 계획 6-3
//   방: 천장에 커다란 종유석 넷이 매달려 있다. 볼그가 옆걸음 돌진으로 벽을 들이받으면 동굴이 울려
//       내 쪽 가까운 종유석이 금 가며 흙이 흘러내리고(1.1초) 뚝 떨어진다. 볼그가 그 아래 있으면 등 석순이 부러지고 비틀거린다(2.2초).
//       떨어진 자리에는 물방울이 맺혀 14초 뒤 다시 자란다
//   등딱지: 석순이 성한 동안 뒤·위에서 때리면 거의 안 들어간다 (성함 50% · 하나 부러짐 75% · 다 부러짐 100%). 앞(얼굴 쪽)은 늘 100%
//   1단계 (100~50%)
//     집게 찍기   : 큰 집게를 높이 들어 벌림(0.85) → 앞 140px 내리찍음 · 집게가 박혀 1초 빈틈 — 피하기: 물러나기 · 등 뒤로
//     옆걸음 돌진 : 몸을 낮추고 눈자루를 접음(0.75) → 벽까지 옆으로 내달림 (높이 44) — 피하기: 뛰어넘기
//     거품        : 입가에 거품이 부풂(0.8) → 거품 방울 넷을 높이 뿜어 천천히 떨어짐(떨어질 자리 그림자) — 피하기: 사이로 빠지기
//     물 휩쓸기   : 집게를 뒤로 젖힘(0.8) → 바닥을 훑어 물결을 보냄 (높이 30) — 피하기: 뛰어넘기
//   2단계 (50% 아래): 물이 허리까지 차오름 · 물결이 빠르고 둘 · 거품 여섯 · 돌진 뒤 반대 벽으로 한 번 더
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js)
import { register } from "./core.js";
import { pxVolg } from "./pvolg.js";
import { DT, ready, cool } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_volg";
const SPAN = 230; // 종유석 끝 ~ 바닥 높이
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;
const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
// ── 그림: 천장 종유석 (위가 굵고 아래로 뾰족 · 고리 마디 · 젖은 끝) k = 모양 갈래 ──
function stalTex(sc, k) {
  const key = `br_volgstal_${k}`;
  if (sc.textures.exists(key)) return key;
  const w = 30, h = 92 + k * 10, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const put = (x, y, col) => { x |= 0, y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = (col >> 16) & 255, d[i + 1] = (col >> 8) & 255, d[i + 2] = col & 255, d[i + 3] = 255; };
  const C = [0x1e1a16, 0x38322a, 0x564e42, 0x766c5c, 0x968a76, 0xb8ac96, 0xdcd2bc];
  for (let y = 0; y < h; y++) {
    const u = y / h, r = (1 - u) ** 0.8 * (12 + k) + 0.6, cx = w / 2 + Math.sin(y * 0.07 + k) * 1.5;
    const ring = (y + k * 7) % 13 < 2;
    for (let x = -r; x <= r; x++) {
      const sh = x / Math.max(1, r);
      put(cx + x, y, C[Math.max(0, Math.min(6, Math.round(3.4 - sh * 2.2 - (ring ? 1 : 0) + (hs(x | 0, y, k) > 0.9 ? 1 : 0))))]);
    }
    // 흘러내린 물 자국
    y > 4 && y < h - 8 && put(cx - r * 0.35, y, C[5]);
  }
  put(w / 2, h - 1, 0xeaf4f8), put(w / 2, h - 2, 0xc8dce4);
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, 0x0a0908);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}
function stals(sc, S) {
  if (S.stals) return S.stals;
  const b = S.rm.b, W = b.x1 - b.x0;
  S.stals = [0.18, 0.4, 0.62, 0.84].map((u, i) => {
    const k = i % 3, x = b.x0 + W * u + (hs(i, 5, S.rm.gx | 0) - 0.5) * 50;
    return { x, k, st: "hang", t: 0, y: 0, spr: sc.add.image(0, 0, stalTex(sc, k)).setOrigin(0.5, 0).setDepth(8) };
  });
  return S.stals;
}
// 종유석 금 가기 → 떨어짐
function loosen(sc, S, q) {
  if (q.st !== "hang") return;
  q.st = "crack", q.t = 1.1;
  const n = sc.time.now / 1000;
  (sc._bossWarn ??= []).push({ x: (S.ox ?? 0) + q.x, w: 64, t0: n, t1: n + 2.3 }); // 금 1.1초 + 떨어지는 시간
}
const BOSS = {
  id: ID,
  name: "종유 등딱지 볼그",
  phases: [0.5],
  spawnIn: 200,
  hp: 8,
  atk: 7.5,
  tick(sc, S) {
    const b = S.rm.b, ox = S.ox ?? 0, dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16.7) / 1000) * (sc.timeScale ?? 1);
    const top = b.y - SPAN - 96, e = S.boss, p = sc.player;
    for (const q of stals(sc, S)) {
      const h = 92 + q.k * 10;
      if (q.st === "crack") {
        q.t -= dt;
        Math.random() < 0.35 && sc.fx.burst("dust", ox + q.x + (Math.random() - 0.5) * 16, top + 4, 1, 0x8a7e6a);
        Math.random() < 0.08 && sc.fx.burst("chunk", ox + q.x, top + 10, 1, 0x766c5c);
        q.t <= 0 && ((q.st = "fall"), (q.y = 0), (q.vy = 0));
      } else if (q.st === "fall") {
        q.vy += 1600 * dt, q.y += q.vy * dt;
        if (top + q.y + h >= b.y) {
          // 바닥에 꽂혀 부서짐
          q.st = "gone", q.t = 14, q.y = 0;
          const x = ox + q.x;
          sc.cameras.main.shake(160, 0.006);
          sc.fx.burst("chunk", x, b.y - 8, 14, 0x968a76), sc.fx.burst("dust", x, b.y - 2, 12, 0xb8ac96);
          if (p && !p.dead && Math.abs(p.cx - x) < 26 && p.body.y > b.y - 120) e?.hit?.(0.5, !0, void 0, void 0, 1.2);
          if (e && !e.dead && Math.abs(e.cx - x) < (e.body.w ?? 120) / 2 + 6) crush(sc, S, e);
        }
      } else if (q.st === "gone") {
        q.t -= dt;
        Math.random() < 0.02 && sc.fx.burst("rise", ox + q.x, top + 8, 1, 0xc8dce4);
        q.t <= 0 && (q.st = "hang");
      }
      const sh = q.st === "crack" ? (Math.random() - 0.5) * 2 : 0;
      q.spr.setVisible(q.st !== "gone").setPosition(Math.round(ox + q.x + sh), Math.round(top + q.y)).setScale(q.st === "hang" && q.grow < 1 ? q.grow : 1);
    }
    // 2단계: 물이 허리까지
    if (S.water) {
      S.wl = Math.min(1, (S.wl ?? 0) + dt / 2.5);
      const wy = b.y - 40 * S.wl;
      S.water.setPosition(ox + (b.x0 + b.x1) / 2, wy).setSize(b.x1 - b.x0 + 40, b.y - wy + 8);
      S.foam.setPosition(ox + (b.x0 + b.x1) / 2, wy).setSize(b.x1 - b.x0 + 40, 2);
      Math.random() < 0.15 && sc.fx.burst("rise", ox + b.x0 + Math.random() * (b.x1 - b.x0), wy - 1, 1, 0xa8d0e0);
    }
    sc._bossStals = S.stals.map((q) => ({ x: ox + q.x, st: q.st }));
  },
  phase(sc, e, n, S) {
    const b = S.rm.b, ox = S.ox ?? 0;
    // 새 단계: 벽 틈에서 물이 쏟아져 차오른다
    if (!S.water) {
      S.water = sc.add.rectangle(0, b.y, 10, 10, 0x2a5868, 0.38).setOrigin(0.5, 0).setDepth(30);
      S.foam = sc.add.rectangle(0, b.y, 10, 2, 0xa8d0e0, 0.6).setOrigin(0.5, 0.5).setDepth(30);
    }
    for (let k = 0; k < 12; k++) sc.time.delayedCall(80 * k, () => sc.fx.burst("rise", ox + (k % 2 ? b.x0 + 12 : b.x1 - 12), b.y - 120 + Math.random() * 60, 4, 0x6aa8c0));
  },
  intro(sc, e) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    for (const q of S.stals ?? []) q.spr.destroy();
    S.water?.destroy(), S.foam?.destroy();
    S.stals = S.water = S.foam = null;
    sc._bossStals = null;
  },
};
// 종유석에 맞음: 등 석순이 부러지고 비틀거림
function crush(sc, S, e) {
  const M = e.fz.mem;
  M.shell = Math.min(2, (M.shell ?? 0) + 1);
  e.fz.sfx = `_s${M.shell}`;
  M.dash = 0;
  e.body.vx = 0;
  e.stunT = Math.max(e.stunT ?? 0, 2.2);
  e._brk = { t0: sc.time.now, dur: 2200, kind: "kneel" };
  sc.fx.burst("chunk", e.cx, e.body.y - 90, 16, 0xb8ac96), sc.fx.burst("dust", e.cx, e.body.y - 80, 10, 0xdcd2bc);
}
BOSS_OF.g1_1 = BOSS;

register(ID, {
  ...pxVolg,
  speed: 70, sight: 900, heavy: 1,
  // 등 석순이 성한 동안 뒤에서 때리면 거의 안 들어간다
  damage(e, dmg) {
    const M = e.fz?.mem, p = e.host?.player;
    if (!M || !p) return dmg;
    const back = (p.cx - e.cx) * e.facing < 0;
    return back ? dmg * [0.5, 0.75, 1][M.shell ?? 0] : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const S = () => room(e);
    const P = () => phase(e);
    const T = (t) => Math.max(0.65, P() >= 1 ? t * 0.9 : t); // 예고는 0.65초 아래로 줄이지 않는다
    const warn = (x, w, t0, t1) => { const n = host.time.now / 1000; (host._bossWarn ??= []).push({ x, w, t0: n + t0, t1: n + t1 }); host._bossWarn = host._bossWarn.filter((q) => q.t1 > n); };
    const lim = () => { const s = S(); if (!s) return [e.cx - 400, e.cx + 400]; const ox = s.ox ?? 0; return [ox + s.rm.b.x0 + 64, ox + s.rm.b.x1 - 64]; };
    const gy = () => S()?.rm.b.y ?? e.body.y;
    M.used = M.used ?? [];
    M.dash = 0;
    e.fz.sfx = M.shell ? `_s${M.shell}` : "";
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.7), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // ── 집게 찍기 ──
    function* pinch() {
      M.used.push("pinch");
      A.face(), A.stop(1);
      const tl = T(0.85);
      A.tele(tl);
      A.sound("growl", 0.6);
      A.once("pinchW");
      yield tl;
      A.once("pinch");
      A.sound("swing", 0.9);
      let hit = !1;
      for (let t = 0; t < 0.3; t += DT) {
        t > 0.08 && !hit && A.melee(140, 60, 0.55, { knock: 1.3, back: -30 }) && ((hit = !0), A.sound("heavyHit", 0.9));
        yield 0;
      }
      A.shake(4), A.sound("thud", 0.9);
      A.burst("chunk", 110, -4, 8, 0x564e42), A.burst("dust", 110, -2, 8, 0x8a7e6a);
      // 집게가 바닥에 박혀 빼내는 빈틈
      yield P() >= 1 ? 1.1 : 1.4;
      A.play("idle");
      yield 0.4;
    }
    // ── 옆걸음 돌진 → 벽 쿵 → 종유석 금 ──
    function* side() {
      M.used.push("side");
      const [L0, L1] = lim();
      for (let pass = 0; pass < (P() >= 1 ? 2 : 1); pass++) {
        const dir = pass ? -M.lastDir : Math.sign(A.dx) || 1;
        M.lastDir = dir;
        A.stop(1);
        const tl = T(pass ? 0.7 : 0.75);
        A.tele(tl);
        A.sound("snort", 0.7);
        A.once("sideW");
        yield tl;
        A.play("side");
        A.sound("dash", 0.9);
        M.dash = 1;
        let hit = !1;
        const sp = P() >= 1 ? 560 : 500;
        for (let t = 0; t < 3; t += DT) {
          e.body.vx = dir * sp;
          !hit && e.playerInRect(e.cx - 56, e.body.y - 44, 112, 44) && ((hit = !0), e.hit(0.55, !0, void 0, void 0, 1.4), A.sound("heavyHit", 0.8));
          Math.random() < 0.5 && A.burst("dust", -dir * 40, -2, 2, 0x8a7e6a);
          if ((dir > 0 && e.cx >= L1) || (dir < 0 && e.cx <= L0)) break;
          yield 0;
        }
        M.dash = 0;
        e.body.vx = 0;
        // 벽을 들이받음: 동굴이 울려 내 쪽 가까운 종유석이 금 간다
        A.shake(7), A.sound("thud", 1), A.sound("heavyHit", 0.7);
        A.burst("chunk", 50, -50, 10, 0x564e42);
        const s = S();
        if (s?.stals) {
          const ox = s.ox ?? 0, px = A.p.cx;
          const hang = s.stals.filter((q) => q.st === "hang").sort((a, c) => Math.abs(ox + a.x - px) - Math.abs(ox + c.x - px));
          hang.slice(0, P() >= 1 ? 2 : 1).forEach((q) => loosen(host, s, q));
        }
        A.once("hurt");
        yield 0.7;
      }
      A.play("idle");
      yield P() >= 1 ? 0.4 : 0.7;
    }
    // ── 거품 ──
    function* bubble() {
      M.used.push("bubble");
      A.face(), A.stop(1);
      const tl = T(0.8);
      A.tele(tl);
      A.sound("rattle", 0.5);
      A.once("bubbleW");
      yield tl;
      A.play("bubble");
      // 거품 방울: 높이 뿜어 천천히 떨어짐 · 떨어질 자리에 그림자 (사이로 빠지기)
      const n = P() >= 1 ? 5 : 3, ox = e.cx + e.facing * 90, oy = e.body.y - 70, g = 560, px = A.p.cx; // 높이 솟았다 거의 곧게 떨어짐 (머리 위로 지나가며 맞지 않게)
      const offs = [0, -120, 120, -240, 240].slice(0, n), sh0 = (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 14);
      const [L0, L1] = lim();
      for (let k = 0; k < n; k++) {
        const tx = Math.max(L0, Math.min(L1, px + offs[k] + sh0)), Tf = 1.25 + Math.random() * 0.2;
        warn(tx, 40, 0, Tf + 0.05);
        const shd = host.add.ellipse(tx, gy() - 1, 6, 2, 0x000000, 0.4).setDepth(9);
        host.tweens.add({ targets: shd, width: 22, height: 4, duration: Tf * 1000, onComplete: () => shd.destroy() });
        // 방울: 그림만 날아가고, 떨어지는 순간 그림자 자리(±22px)에만 맞는다
        const bb = host.add.image(ox, oy, "p_spore").setScale(2.2).setTint(0xc8e8f0).setDepth(12), vx0 = (tx - ox) / Tf, vy0 = (gy() - 10 - oy - 0.5 * g * Tf * Tf) / Tf;
        e.fz.temp.push(bb);
        host.tweens.addCounter({ from: 0, to: Tf, duration: Tf * 1000, onUpdate: (tw) => { const t = tw.getValue(); bb.active && bb.setPosition(ox + vx0 * t, oy + vy0 * t + 0.5 * g * t * t); }, onComplete: () => {
          bb.destroy();
          if (e.dead) return;
          host.fx.burst("rise", tx, gy() - 8, 6, 0xc8e8f0);
          const p = A.p;
          !p.dead && Math.abs(p.cx - tx) < 22 && p.body.y > gy() - 30 && e.hit(0.3, !1, void 0, void 0, 0.6);
        } });
        A.sound("swing", 0.3);
        yield 0.12;
      }
      yield 0.5;
      A.play("idle");
      yield P() >= 1 ? 0.4 : 0.7;
    }
    // ── 물 휩쓸기 ──
    function* wash() {
      M.used.push("wash");
      A.face(), A.stop(1);
      const tl = T(0.8);
      A.tele(tl);
      A.sound("growl", 0.7);
      A.once("washW");
      yield tl;
      A.once("wash");
      A.sound("swing", 1);
      const waves = P() >= 1 ? 2 : 1;
      for (let k = 0; k < waves; k++) {
        A.shoot({ sprite: "p_arrow", speed: 0, gravity: 0, life: 2.6, radius: 10 }, e.cx + e.facing * 80, gy() - 12, e.facing > 0 ? 0 : Math.PI, 0.4, { opts: { vx: e.facing * (P() >= 1 ? 400 : 360), vy: 0, scale: 2.2, tint: 0x8ac0d8 } });
        A.burst("rise", 90, -6, 8, 0xa8d0e0);
        yield 0.9; // 한 번 뛰어 넘고 내려설 시간
      }
      yield 0.5;
      A.play("idle");
      yield P() >= 1 ? 0.4 : 0.7;
    }
    cool(e, "pinch", 0.8, 1.4), cool(e, "side", 3, 4), cool(e, "bubble", 2.5, 3.5), cool(e, "wash", 2, 3);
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
        ready(e, "pinch") && d < 170 && opt.push(["pinch", 3]);
        ready(e, "side") && opt.push(["side", d > 160 ? 2.2 : 1.2]);
        ready(e, "bubble") && d > 120 && opt.push(["bubble", 1.6]);
        ready(e, "wash") && d > 100 && opt.push(["wash", 1.8]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      const k2 = P() >= 1 ? 0.8 : 1;
      // 물결은 발 앞 80px에서 생긴다: 바짝 붙어 있으면 피할 수 없으니 집게로
      const pk = pick === "wash" && d < 120 ? "pinch" : pick;
      if (pk === "pinch") (yield* pinch(), cool(e, "pinch", 2.4 * k2, 3.2 * k2));
      else if (pk === "side") (yield* side(), cool(e, "side", 9 * k2, 11 * k2));
      else if (pk === "bubble") (yield* bubble(), cool(e, "bubble", 6 * k2, 8 * k2));
      else if (pk === "wash") (yield* wash(), cool(e, "wash", 4.5 * k2, 6 * k2));
      else {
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
