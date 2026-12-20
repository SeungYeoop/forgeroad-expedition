// 타격 순서 (품질 계획 ② 2-1): 한 번의 타격을 시간 순서대로
//   0ms 멈춤 시작 (무기 무게마다 길이) · 멈춤 동안 맞은 적만 맞은 방향으로 1px 떨림(주인공 · 세상은 정지)
//   멈춤 끝 → 파편이 벤 방향 부채꼴로 튀고, 카메라가 그 방향으로 밀렸다가 150ms에 돌아옴
//   멈춤 끝 + 60ms → 피해 숫자
//   수치는 balance.js HITFEEL. 화면 흔들림 설정을 끄면 카메라 밀림도 0
import * as FXL from "./fxline.js";
import { HITFEEL as H } from "./balance.js";
import { matOf } from "./materials.js";
import * as HP from "./hitpunch.js";
import * as TFX from "./tierfx.js";

const WEIGHT = { dual: "quick", gauntlet: "quick", greatsword: "two", hammer: "two", scythe: "two" };
export const weightOf = (weaponId) => WEIGHT[weaponId] ?? "one";

// 장면마다 상태 하나
function st(sc) {
  if (sc.__hf && sc.__hf.sc === sc) return sc.__hf;
  const S = (sc.__hf = { sc, log: [], end: 0, frozen: [], armed: null, nums: [], kick: null, bits: [], marks: [], tick: 0 });
  sc.events.on("postupdate", () => post(S));
  sc.events.once("shutdown", () => { for (const b of S.bits) b.o.destroy(); for (const m of S.marks) m.g.destroy(); S.bits = []; S.marks = []; sc.__hf = null; });
  return S;
}

// 이 타격의 멈춤 길이 (초) — 상한 안에서 늘어나는 만큼만
export function stopFor(sc, C, crit) {
  const S = st(sc), k = C.hfw ?? weightOf(C.weaponId), w = H[k], now = performance.now(), P = HP.punchOn() ? HP.PUNCH : null;
  let d = crit ? w.crit : C.heavy ? w.heavy : w.base;
  P && (d = Math.min(P.max, d * (k === "magic" ? P.magicStop : P.stop)));
  S.log = S.log.filter((e) => now - e.t < H.win * 1000);
  const used = S.log.reduce((a, e) => a + e.d, 0), cur = Math.max(0, sc.fx.hitstop);
  const add = Math.max(0, Math.min(d - cur, (P?.cap ?? H.cap) - used));
  add > 0 && S.log.push({ t: now, d: add });
  return Math.max(cur, Math.min(d, cur + add));
}

// 무기 · 특수 타격 하나: 멈춤 · 떨림 · (멈춤 끝) 파편 · 카메라 · 숫자
export function onHit(sc, T, C, crit, shakeOn, numArgs, blocked) {
  const S = st(sc), dur = stopFor(sc, C, crit);
  try { T?.cx != null && sc._react?.poke?.(T.cx, T.cy ?? T.body?.y, crit || C.heavy ? 1.6 : 1); } catch (e) {} // ⑤ 5-1 맞힘이 매단 것 · 풀을 민다
  dur > 0 && sc.fx.stop(dur);
  const spr = T.sprite;
  spr && !S.frozen.some((f) => f.spr === spr) && S.frozen.push({ spr, x: spr.x, dir: C.dir || 1, T, tick: S.tick });
  const kind = C.hfw ?? weightOf(C.weaponId), w = H[kind], P = HP.punchOn() ? HP.PUNCH : null, big = crit || !!C.heavy;
  const px = Math.min(P?.pushMax ?? 99, (big ? w.push[1] : w.push[0]) * (P?.push ?? 1));
  const ang = C.ang ?? (C.dir < 0 ? Math.PI : 0) + (C.dir < 0 ? 1 : -1) * 0.25;
  // 멈춤이 끝나면 할 일 (여럿을 같이 때리면 가장 센 카메라 밀림 하나)
  const mat = matOf(T), ev = { x: T.body.x - (C.dir || 1) * 2, y: T.body.y - T.body.h / 2, ang, mat, crit, ground: T.body.onGround ? T.body.y : null };
  flash(sc, T.body.x - (C.dir || 1) * 3, T.body.y - T.body.h / 2, C.dir || 1, mat, crit, dur);
  blocked || kind === "magic" || TFX.hit(sc, T, C, big);
  if (P) {
    const strong = (big || T.dead) && !blocked; // 마지막 한 방도 크게
    blocked || HP.impact(sc, T, C, mat, strong, dur, kind === "magic");
    HP.buzz(P.buzz[kind][strong ? 1 : 0]);
    strong && shakeOn && kind !== "magic" && HP.pull(sc, P.zoom);
  }
  S.armed ??= { evs: [], push: 0, dir: 1 };
  S.armed.evs.length < 6 && S.armed.evs.push(ev);
  shakeOn && px > S.armed.push && ((S.armed.push = px), (S.armed.dir = C.dir || 1));
  numArgs && S.nums.push({ T, args: numArgs, at: 0, hitT: performance.now() });
  sc.__hfRec?.push({ k: "hit", w: (C.hfw ?? weightOf(C.weaponId)), weapon: C.weaponId, dur, crit, heavy: !!C.heavy, dir: C.dir || 1, t: performance.now() });
}

function post(S) {
  const sc = S.sc, now = performance.now(), frozen = sc.fx && sc.fx.hitstop > 0;
  S.tick++;
  if (frozen) {
    const jit = HP.punchOn() ? HP.PUNCH.jitter : 1;
    // 맞은 적만 1px 떨림 (한 장 걸러)
    for (const f of S.frozen) {
      if (!f.spr.active) continue;
      f.spr.x = f.x + (S.tick & 1 ? f.dir * jit : jit > 1 ? -f.dir : 0);
      // 하얗게는 맞은 장 하나만
      S.tick > f.tick && !f.unwhite && ((f.unwhite = !0), f.T.flashT > 0 && !f.T.statuses?.has?.("freeze") && ((f.T.flashT = 0), f.spr.clearTint()));
    }
  } else {
    // 멈춤이 한 장보다 짧은 타격(마법 · 장판 틱)도 하얗게는 한 장만 (② 2-6): 맞은 뒤 한 번 그려지면 흰색을 걷는다
    S.frozen = S.frozen.filter((f) => {
      if (!f.spr.active) return !1;
      Math.abs(f.spr.x - f.x) <= 2 && (f.spr.x = f.x);
      if (S.tick <= f.tick + 1) return !0;
      !f.unwhite && f.T.flashT > 0 && !f.T.statuses?.has?.("freeze") && ((f.T.flashT = 0), f.spr.clearTint());
      return !1;
    });
    if (S.armed) {
      const A = S.armed;
      S.armed = null;
      for (const e of A.evs) debris(sc, e.x, e.y, e.ang, e.mat, e.crit, e.ground);
      A.push > 0 && (S.kick = { t: now, x: A.dir * A.push });
      sc.__hfRec?.push({ k: "release", push: A.push * A.dir, n: A.evs.length, t: now });
      for (const n of S.nums) n.at || (n.at = now + H.numDelay);
    }
  }
  // 피해 숫자 (멈춤 끝 + 60ms) — 그때 적의 머리 위
  if (S.nums.length) {
    S.nums = S.nums.filter((n) => {
      if (!n.at || now < n.at) return !0;
      const [, , ...rest] = n.args, b = n.T.body;
      sc.fx.number(b.x, b.y - b.h - 2, ...rest);
      sc.__hfRec?.push({ k: "num", delay: now - n.hitT });
      return !1;
    });
  }
  // 땅 흔적: 천천히 옅어짐
  const dtm = Math.min(0.05, sc.game.loop.delta / 1000);
  S.marks.length && (S.marks = S.marks.filter((m) => ((m.life -= dtm), m.life <= 0 ? (m.g.destroy(), !1) : (m.g.setAlpha(Math.min(1, m.life / Math.min(2, m.t0))), !0))));
  // 파편
  const dt = frozen ? 0 : Math.min(0.05, sc.game.loop.delta / 1000) * (sc.timeScale ?? 1); // 느린 화면을 따른다
  if (dt > 0 && S.bits.length) {
    S.bits = S.bits.filter((b) => {
      b.life -= dt;
      if (b.life <= 0) return b.o.destroy(), !1;
      if (!b.lay) {
        b.drag && ((b.vx *= Math.max(0, 1 - b.drag * dt)), (b.vy *= Math.max(0, 1 - b.drag * 0.5 * dt)));
        b.vy += b.g * dt, b.x += b.vx * dt, b.y += b.vy * dt;
        if (!b.spark && sc.collider?.solidAtPx?.(b.x, b.y)) {
          if (b.vy > 0) {
            b.y -= b.vy * dt;
            if (b.rest && Math.abs(b.vy) < 120) (b.lay = !0), (b.vx = b.vy = 0), (b.y = Math.floor(b.y) + 0.5);
            else (b.vy *= -b.bounce), (b.vx *= 0.6);
          } else (b.x -= b.vx * dt), (b.vx *= -0.4);
        }
        b.rot && b.o.setAngle(b.o.angle + b.rot * dt * 60);
      }
      b.o.setPosition(Math.round(b.x), Math.round(b.y)).setAlpha(Math.min(1, b.life / b.fade));
      return !0;
    });
  }
}

// 카메라 밀림 (px): 멈춤 끝에 바로 밀리고 150ms 동안 돌아옴
export function camKick(sc) {
  const K = sc.__hf?.kick;
  if (!K) return 0;
  const u = (performance.now() - K.t) / H.camBack;
  if (u >= 1) return (sc.__hf.kick = null), 0;
  return K.x * (1 - u) * (1 - u);
}

// ── 재질 (2-2): 섬광(0ms, 맞은 자리) · 파편(멈춤 끝, 벤 방향 부채꼴) · 땅 흔적 ──
//   파편 n: [보통, 치명] · sp 속도 · g 중력(음수 = 위로) · bounce 튕김 · rest 땅에 닿으면 멈춰 누움 · rot 돎 · w×h 크기
const MB = {
  flesh: { n: [6, 9], cols: [0x6a1a1c, 0x8a2a26, 0x4a1014], sp: [60, 150], g: 760, life: [0.4, 0.7], wh: [[2, 2], [2, 1], [1, 2], [1, 1]], rest: 1, mark: { col: 0x4a1014, a: 0.55, w: 6, t: 8 } },
  armor: { n: [4, 6], cols: [0x9e998e, 0x787470, 0x56545a], sp: [90, 190], g: 640, life: [0.5, 0.8], wh: [[3, 1], [2, 2], [2, 1]], bounce: 0.4, rot: 1,
    sparks: { n: [6, 10], cols: [0xffe0a0, 0xffb050, 0xff8a30], sp: [140, 280], g: 260, life: [0.08, 0.22] }, mark: { col: 0xc8c4bc, a: 0.45, w: 7, t: 3, line: 1 } },
  stone: { n: [6, 9], cols: [0x8a8478, 0x6a665e, 0xa8a294, 0x545048], sp: [70, 170], g: 820, life: [1.6, 3.6], wh: [[2, 2], [3, 2], [2, 1], [3, 3]], bounce: 0.45, rest: 1, rot: 1 },
  bone: { n: [4, 6], cols: [0xe8dcc0, 0xc4b494, 0xa89878], sp: [80, 170], g: 700, life: [1.2, 3], wh: [[1, 4], [4, 1], [2, 3]], bounce: 0.35, rest: 1, rot: 1 },
  slime: { n: [6, 9], cols: [0x8ac86a, 0x6aa850, 0xb8e890], sp: [40, 110], g: 900, life: [0.5, 0.9], wh: [[2, 3], [3, 2], [2, 2]], rest: 1, mark: { col: 0x6aa850, a: 0.5, w: 9, t: 6 } },
  plant: { n: [6, 9], cols: [0x5a8a3a, 0x7aa84a, 0x3e6a2a, 0x8a6a42], sp: [60, 140], g: 150, drag: 2.2, life: [1.4, 2.6], wh: [[3, 2], [2, 1], [2, 2]], rest: 1, rot: 1 },
  shell: { n: [5, 8], cols: [0x2a2a1e, 0x4a4228, 0x6a5a32], sp: [80, 170], g: 720, life: [0.8, 1.6], wh: [[3, 2], [2, 3], [2, 2]], bounce: 0.3, rest: 1, rot: 1, mark: { col: 0x9aa83a, a: 0.45, w: 6, t: 6 } },
  spirit: { n: [6, 10], cols: [0xe8f4ff, 0xb8d8ff, 0x8ab0e8], sp: [40, 110], g: -140, drag: 1.5, life: [0.35, 0.7], wh: [[2, 2], [1, 2], [1, 1]], glow: 1 },
};
const rr = (a) => a[0] + Math.random() * (a[1] - a[0]);
export { MB };
// 조각 n개: 각 ang ± fan(라디안)으로, 시작 자리는 box(w×h) 안 아무 데나 (죽음 · 부서짐에 씀)
export function spawnBits(sc, x, y, ang, fan, D, n, extra = {}) {
  const S = st(sc);
  for (let i = 0; i < n; i++) {
    if (S.bits.length >= 120) S.bits.shift().o.destroy();
    const a = ang + (Math.random() * 2 - 1) * fan, sp = rr(D.sp), [w, h] = D.wh ? D.wh[i % D.wh.length] : [1, 1], life = Math.min(4, rr(D.life));
    const bx = x + (extra.box ? (Math.random() - 0.5) * extra.box[0] : 0), by = y + (extra.box ? -Math.random() * extra.box[1] : 0);
    const o = sc.add.rectangle(bx, by, w, h, D.cols[i % D.cols.length]).setDepth(D.glow || extra.spark ? 21.6 : 21.4);
    (D.glow || extra.spark) && o.setBlendMode(1);
    S.bits.push({ o, x: bx, y: by, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: D.g, life, fade: Math.min(life, 0.5), a, drag: D.drag ?? 0, bounce: D.bounce ?? 0.25, rest: D.rest && !extra.spark, rot: D.rot ? (Math.random() * 2 - 1) * 14 : 0, spark: !!extra.spark || !!D.glow });
  }
}
// 땅 흔적 하나 (얼룩 · 웅덩이)
export function groundMark(sc, x, gy, K) {
  const S = st(sc), g = FXL.g(sc).setDepth(9.6), X = Math.round(x - K.w / 2), Y = Math.round(gy);
  if (K.line) g.fillStyle(K.col, K.a).fillRect(X, Y - 1, K.w, 1);
  else {
    g.fillStyle(K.col, K.a).fillRect(X, Y - 1, K.w, 1);
    g.fillStyle(K.col, K.a * 0.8).fillRect(X + 1, Y - 2, Math.max(1, K.w - 3), 1);
    g.fillStyle(K.col, K.a * 0.7).fillRect(X + K.w + 1, Y - 1, 1, 1);
  }
  S.marks.push({ g, life: K.t, t0: K.t });
  S.marks.length > 40 && S.marks.shift().g.destroy();
}
export function debris(sc, x, y, ang, mat, crit, ground) {
  const S = st(sc), M = MB[mat] ?? MB.flesh, fan = (H.fan * Math.PI) / 180;
  const spawn = (D, n, extra = {}) => {
    for (let i = 0; i < n; i++) {
      if (S.bits.length >= 120) S.bits.shift().o.destroy();
      const a = ang + (Math.random() * 2 - 1) * fan, sp = rr(D.sp), [w, h] = D.wh ? D.wh[i % D.wh.length] : [1, 1], life = rr(D.life);
      const o = sc.add.rectangle(x, y, w, h, D.cols[i % D.cols.length]).setDepth(D.glow || extra.spark ? 21.6 : 21.4);
      (D.glow || extra.spark) && o.setBlendMode(1);
      S.bits.push({ o, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: D.g, life, fade: Math.min(life, 0.5), a, drag: D.drag ?? 0, bounce: D.bounce ?? 0.25, rest: D.rest && !extra.spark, rot: D.rot ? (Math.random() * 2 - 1) * 14 : 0, spark: !!extra.spark || !!D.glow });
      sc.__hfRec?.push({ k: "bit", a, mat });
    }
  };
  spawn(M, M.n[crit ? 1 : 0]);
  M.sparks && spawn(M.sparks, M.sparks.n[crit ? 1 : 0], { spark: 1 });
  // 땅 흔적: 맞은 적이 땅을 딛고 있을 때 발밑에
  M.mark && ground != null && groundMark(sc, x + Math.cos(ang) * 6, ground, M.mark);
}
// 섬광: 맞은 순간 맞은 자리에 (재질마다 모양) — 90~130ms
export function flash(sc, x, y, dir, mat, crit, hold = 0) {
  const g = FXL.g(sc).setDepth(21.7), s = crit ? 2 : 1.5, d = dir || 1;
  const line = (x0, y0, x1, y1, w, col, al) => g.lineStyle(w, col, al).lineBetween(x0, y0, x1, y1);
  switch (mat) {
    case "armor": // 노란 불꽃: 십자 + 사선
      g.setBlendMode(1);
      line(x - 6 * s, y, x + 6 * s, y, 1, 0xffe0a0, 1), line(x, y - 6 * s, x, y + 6 * s, 1, 0xffe0a0, 1);
      line(x - 3 * s, y - 3 * s, x + 3 * s, y + 3 * s, 1, 0xffb050, 0.9), line(x - 3 * s, y + 3 * s, x + 3 * s, y - 3 * s, 1, 0xffb050, 0.9);
      g.fillStyle(0xfff4dc, 1).fillRect(x - 1, y - 1, 3, 3);
      break;
    case "stone": // 회색 먼지 터짐
      for (let i = 0; i < 5; i++) g.fillStyle(i & 1 ? 0xa8a294 : 0x8a8478, 0.7).fillCircle(x + d * (2 + i * 1.5) + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 6, (2 + Math.random() * 2) * s);
      break;
    case "bone": // 흰 조각
      g.fillStyle(0xf4ecd8, 1).fillTriangle(x, y - 4 * s, x + d * 4 * s, y, x, y + 4 * s);
      g.fillStyle(0xc4b494, 1).fillRect(x - d * 3, y - 1, 2, 2);
      break;
    case "slime": // 늘어나는 방울
      g.fillStyle(0xb8e890, 0.8).fillEllipse(x + d * 3, y, 10 * s, 4 * s);
      g.fillStyle(0x6aa850, 0.8).fillEllipse(x + d * 7, y + 1, 4 * s, 3 * s);
      break;
    case "plant": // 잎 터짐
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, r = 4 * s; g.fillStyle(i & 1 ? 0x7aa84a : 0x5a8a3a, 1).fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 1); }
      g.fillStyle(0xd8f0a8, 0.9).fillRect(x - 1, y - 1, 2, 2);
      break;
    case "shell": { // 쪼개짐: 꺾인 금
      let px = x, py = y - 4 * s;
      g.lineStyle(1, 0xf0e8c8, 1).beginPath().moveTo(px, py);
      for (let i = 0; i < 4; i++) (px += d * (1 + Math.random() * 2)), (py += 2 * s), g.lineTo(px, py);
      g.strokePath();
      line(x, y, x - d * 3 * s, y + 2 * s, 1, 0xf0e8c8, 0.8);
      break;
    }
    case "spirit": // 일그러짐: 엷은 고리
      g.setBlendMode(1).lineStyle(1, 0xd8ecff, 0.8).strokeCircle(x, y, 5 * s).lineStyle(1, 0x8ab0e8, 0.5).strokeCircle(x, y, 8 * s);
      break;
    default: // 살 · 가죽: 붉은 짧은 선 (벤 방향으로 비스듬히)
      line(x - d * 5 * s, y - 3 * s, x + d * 5 * s, y + 3 * s, 2, 0x8a2a26, 0.9);
      line(x - d * 3 * s, y - 2 * s, x + d * 4 * s, y + 2 * s, 1, 0xe8c8b8, 0.9);
  }
  // 멈춤 동안 그대로 → 멈춤이 끝나며 옅어짐
  sc.tweens.add({ targets: g, alpha: 0, delay: hold * 1000, duration: crit ? 110 : 80, ease: "Quad.easeIn", onComplete: () => g.destroy() });
}
// 땅이 밀릴 때 (세계 다시 맞추기)
export function shift(sc, T) {
  const S = sc.__hf;
  if (!S) return;
  for (const b of S.bits) b.x -= T;
  for (const m of S.marks) m.g.x -= T;
  for (const f of S.frozen) f.x -= T;
}
