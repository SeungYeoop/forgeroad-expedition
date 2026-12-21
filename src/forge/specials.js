// 무기 특수 18종 (2026-12-03 리메이크): 아이템마다 설명에 적힌 그대로의 고유 특수
//   W01 하늘 가르기 · W02 충전 강타 · W03 칼날 회오리 · W04 박자 찌르기 · W05 장대 도약 · W06 도끼 걸기
//   W07 지진 강타 · W08 수확 · W09 갈고리 채찍 · W10 붙잡아 던지기 · W11 뒤로 뛰며 쏘기 · W12 볼트 발판
//   W13 튕기는 차크람 · W14 마나 집중 · W15 책장 폭풍 · W16 사슬 던지기 · B01 녹은 충전 강타 · B10 폭풍 화살
//   효과는 몸으로 느껴지게: 쇠 궤적 · 먼지 · 돌 조각 · 쇳불꽃 · 땅 갈라짐. 빛은 지팡이 · 마도서 · 보스 무기에만
//   수치는 balance.js SPECIAL (기본 피해 배수) — 아이템 위력 · 강화는 (그 무기 특수 위력 ÷ 원형 특수 위력)으로 곱한다
//   빨간 범위 표시 · 글 띄우기 없음
import * as FXP from "./fxp.js";
import * as FXL from "./fxline.js";
import * as FXT from "./fxtier.js";
import * as TP from "./tierpow.js";
import * as VFX from "./vfx.js";
import * as SKF from "./skillfx.js";
import * as TFX from "./tierfx.js";
import { SPECIAL as SB } from "./balance.js";
import { artOf, artKey, baseArtOf } from "./weaponart.js";
import { fzHit, fzSpecial } from "./fusion/run.js";
import { wwmSpecial } from "./fusion/wwm.js";
import { ropeLine } from "./flexwpn.js";
import { formSpecials } from "./formsp.js";

const rnd = (a, b) => a + Math.random() * (b - a);

// ── 공용: 문맥 · 피해 ──
//   ctx = { W(무기), p(주인공), h(전장), fx, sc(Phaser 장면), snd(이름, 높이), scale() }
export function ctx(W, snd, origPower) {
  return {
    W, snd,
    get p() { return W.p; },
    get h() { return W.p.host; },
    get fx() { return W.p.host.fx; },
    get sc() { return W.p.host.ph; },
    scale: () => W.def.special.power / Math.max(0.01, origPower(W.id)),
  };
}
// 피해 묶음: k = 기본 피해 배수
const P = (X, k, o = {}, dir) => X.W.hitParams(k * X.scale(), { knockback: o.knock ?? 120, stagger: o.stagger ?? 0.3, arc: o.arc }, dir ?? X.p.facing, "special");
const hit = (X, t, prm, extra = {}) => (X.h.hitTarget(t, { ...prm, ...extra }), fzHit(X.W, t)); // 융합 무기: 특수가 닿은 적에 혼 성질 (fusion/run.js)
const alive = (X) => X.h.targets().filter((t) => !t.dead && t.kind !== "object");
const isLight = (X, t) => !(t === X.h.boss || t.isElite || (t.heavy ?? 0) >= 0.5);
const solid = (X, x, y) => X.h.collider.solidAtPx(x, y);
function groundY(X, x, y) {
  for (let d = -24; d <= 96; d += 2) if (solid(X, x, y + d) && !solid(X, x, y + d - 4)) return y + d;
  return y;
}
// 광선: 처음 막히는 곳 (없으면 null)
function ray(X, x, y, ang, len, step = 3) {
  const c = Math.cos(ang), s = Math.sin(ang);
  for (let d = step; d <= len; d += step) if (solid(X, x + c * d, y + s * d)) return { x: x + c * (d - step), y: y + s * (d - step), d: d - step };
  return null;
}
// 판정 범위는 티어만큼 넓다 (tierpow.js area — 가운데를 두고 늘림)
function inRect(t, x, y, w, h) {
  const k = TP.area(), b = t.body;
  k !== 1 && ((x -= (w * (k - 1)) / 2), (y -= (h * (k - 1)) / 2), (w *= k), (h *= k));
  return b.x + b.w / 2 > x && b.x - b.w / 2 < x + w && b.y > y && b.y - b.h < y + h;
}
function near(X, x, y, r, pred = () => true) {
  let best = null, bd = r * TP.area();
  for (const t of alive(X)) {
    const d = Math.hypot(t.body.x - x, t.body.y - t.body.h / 2 - y);
    d < bd && pred(t) && ((bd = d), (best = t));
  }
  return best;
}

// ── 효과 (몸으로 느껴지는 것) ──
// 쇠 궤적: 바깥 반지름 r, 각 a0 → a1 (오른쪽 보기 기준, 아래가 +) — 스킬 연출(skillfx.js)과 같은 도트 칼빛:
//   머리가 a0 → a1로 쓸고 꼬리가 따라오며 가늘어진다 · 띠 네 겹(테두리 · 본색 · 밝은 날 · 심) · 색 = 든 무기 날 재질 (o.core · mid · edge로 바꿈)
//   o.w 두께 · o.dur 남는 시간(ms) · o.ry 납작(세로 반지름 비율) · o.split 위 반은 몸 뒤 · o.el 속성색
export function arcFx(sc, x, y, r, a0, a1, dir, o = {}) {
  const m = (a) => (dir > 0 ? a : Math.PI - a);
  const pal = o.core || o.mid || o.edge
    ? [o.core ?? 0xfaf4e8, SKF.mix(o.core ?? 0xfaf4e8, o.mid ?? 0xc8c4bc, 0.6), o.mid ?? 0xc8c4bc, o.edge ?? 0x8a929c, SKF.mix(o.edge ?? 0x8a929c, 0x0a0a10, 0.6)]
    : void 0;
  return SKF.slash(sc, x, y, r, m(a0), m(a1), { pal, el: o.el, w: o.w ?? 8, ry: r * (o.ry ?? 1), d: ((o.dur ?? 170) + 90) / 1000, sweep: o.sweep ?? 0.42, split: o.split });
}
const dust = (sc, x, y, n = 6) => (VFX.puff(sc, "smoke", "earth", x, y, n), VFX.puff(sc, "rock", "earth", x, y, Math.ceil(n / 2)));
const sparks = (sc, x, y, n = 6) => VFX.puff(sc, "spark", "fire", x, y, n);
// 땅 갈라짐: 들쭉날쭉한 검은 틈 + 갈래, 천천히 사라짐
function crackFx(sc, x, y, len, dir, glow = 0) {
  const g = FXL.g(sc).setDepth(9.5);
  let px = x, py = y;
  const pts = [[px, py]];
  for (let d = 6; d <= len; d += 6) pts.push([x + dir * d, y + rnd(-1.5, 1.5)]);
  const fine = FXL.along(g, pts, "crack", glow || [0xd8c0a0, 0x9a8468, 0x6a5844, 0x3a2e24, 0x14100c], 13);
  if (!fine) g.lineStyle(3, 0x120c08, 0.9).strokePoints(pts.map(([a, b]) => ({ x: a, y: b })));
  !fine && glow && g.lineStyle(1, glow, 0.9).strokePoints(pts.map(([a, b]) => ({ x: a, y: b - 0.5 })));
  for (let i = 2; i < pts.length; i += 3) {
    const [bx, by] = pts[i];
    g.lineStyle(1, 0x1a120c, 0.8).lineBetween(bx, by, bx + dir * rnd(4, 9), by + rnd(-4, 2));
  }
  sc.tweens.add({ targets: g, alpha: 0, delay: 600, duration: 900, onComplete: () => g.destroy() });
}
// 빠른 움직임 줄 (돌진 · 던짐)
function streak(sc, x0, y0, x1, y1, col = 0xe8e0d0, w = 2, dur = 160) {
  const g = FXL.g(sc).setDepth(21);
  g.mat = "dash";
  g.lineStyle(w * 2.5, col, 0.18).lineBetween(x0, y0, x1, y1);
  g.lineStyle(w, col, 0.7).lineBetween(x0, y0, x1, y1);
  sc.tweens.add({ targets: g, alpha: 0, duration: dur, onComplete: () => g.destroy() });
}
// 칼끝 반짝임 (박자 · 충전)
function glint(sc, x, y, s = 1, col = 0xfff4dc) {
  if (FXP.play(sc, "core", `star${s > 1.6 ? 2 : s > 0.9 ? 1 : 0}`, x, y, { tint: col, depth: 22 })) return;
  const g = FXL.g(sc).setDepth(22).setBlendMode(1);
  g.fillStyle(col, 1).fillRect(x - 0.5, y - 5 * s, 1, 10 * s).fillRect(x - 5 * s, y - 0.5, 10 * s, 1);
  g.fillStyle(col, 0.5).fillRect(x - 1.5, y - 1.5, 3, 3);
  sc.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() });
}
// 종이 한 장 (마도서)
function pageTex(sc) {
  if (sc.textures.exists("spx_page2")) return "spx_page2";
  // 뜯긴 책장 9×12: 테두리 · 누런 종이 · 오른쪽 그늘 · 찢긴 위 가장자리 · 파란 글자 네 줄 · 붉은 첫 글자
  const c = document.createElement("canvas");
  c.width = 9, c.height = 12;
  const g = c.getContext("2d"), f = (col, x, y, w, h) => ((g.fillStyle = col), g.fillRect(x, y, w, h));
  f("#1c140e", 0, 1, 9, 11), f("#1c140e", 1, 0, 3, 1), f("#1c140e", 5, 0, 3, 1);
  f("#efe4c8", 1, 2, 7, 9), f("#efe4c8", 2, 1, 2, 1), f("#efe4c8", 5, 1, 2, 1);
  f("#c9b893", 7, 2, 1, 9), f("#c9b893", 1, 10, 7, 1);
  f("#b0402c", 2, 3, 2, 2);
  f("#5a9ccc", 4, 3, 3, 1), f("#5a9ccc", 4, 4, 2, 1), f("#5a9ccc", 2, 6, 5, 1), f("#5a9ccc", 2, 8, 4, 1);
  f("#9fd0f0", 2, 6, 1, 1), f("#9fd0f0", 5, 8, 1, 1);
  sc.textures.addCanvas("spx_page2", c);
  return "spx_page2";
}

// ── 장면 위 물건 (던진 차크람 · 종이 · 볼트 발판 · 룬 원 · 회오리 · 잔불) ──
//   주인공이 땅에 닿은 뒤(afterMove)마다 돈다. 한 장면에 하나의 목록
let ITEMS = [], PLATS = [], ISC = null;
const addItem = (X, it) => (ISC !== X.sc && ((ITEMS = []), (PLATS = []), (ISC = X.sc)), (it.__g = FXT.CUR.g), ITEMS.push(it), it);
export function afterMove(player, body, dt) {
  const sc = player.host?.ph;
  if (sc !== ISC) return;
  for (let i = ITEMS.length - 1; i >= 0; i--) {
    const it = ITEMS[i];
    let keep = !1;
    try { keep = FXT.run(it.__g ?? 0, () => it.tick(dt)); } catch (e) { keep = !1; }
    keep || (FXT.run(it.__g ?? 0, () => it.kill?.()), ITEMS.splice(i, 1));
  }
  // 볼트 발판: 떨어지며 발판 높이를 지나면 올라선다
  if (body.vy >= 0 && !body.dropThrough)
    for (const P of PLATS) {
      if (Math.abs(body.x - P.x) > P.hw || body.y < P.y - 1 || body.y > P.y + 10 || (body.prevY ?? body.y) > P.y + 2) continue;
      (body.y = P.y), (body.vy = 0), (body.onGround = !0), (body.groundCode = 1);
    }
  body.prevY = body.y;
}
export function shift(T) {
  for (const it of ITEMS) it.shift?.(T);
  for (const P of PLATS) (P.x -= T), P.g && (P.g.x -= T);
}

// ── 특수 정의: start(X, c, input) · move(X, c, dt) → 움직임을 쥐면 true · tick(X, c, dt, input) · pose(F, c, p) ──
//   c.done = true 면 끝. c.dur는 안전장치
const S = {};
// 몸 장 고르기 도우미
const hitF = (F, k, i) => F.hits[Math.min(k, F.hits.length - 1)][i];
const spF = (F, i) => (F.special.length ? F.special[Math.min(i, F.special.length - 1)] : hitF(F, 0, 3));
const R = Math.round;

// W01 장검 · 하늘 가르기: 앞으로 뛰어올라(공중이면 바로) 비스듬히 내려 베며 떨어지고, 땅에 닿을 때 크게 벤다
S.W01 = {
  dur: 1.4,
  start(X, c) {
    const b = X.p.body;
    c.ph = b.onGround ? 0 : 1;
    // 가까운 적을 뛰어넘지 않게, 앞쪽 75px 안에 적이 있으면 그 앞에 떨어진다 (12/19)
    c.vk = 1;
    for (const t of X.sc.targets()) {
      const d = t.dead ? -1 : (t.body.x - X.p.cx) * c.dir;
      d > 0 && d < 75 && Math.abs(t.body.y - b.y) < 60 && (c.vk = Math.min(c.vk, Math.max(0.1, (d - 14) / 75)));
    }
    b.onGround ? ((b.vy = -400), (b.vx = c.dir * 170 * c.vk), X.snd("jump")) : (b.vy = Math.min(b.vy, -120));
    c.hs = new Set();
  },
  move(X, c, dt) {
    const b = X.p.body;
    if (c.ph === 0) { (b.vy += 1500 * dt), (b.vx = c.dir * 170 * c.vk); b.vy > -60 && ((c.ph = 1), X.snd("swing")); }
    else if (c.ph === 1) (b.vy = 640), (b.vx = c.dir * 210 * c.vk);
    else (b.vx *= 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt));
    return !0;
  },
  tick(X, c) {
    const p = X.p, b = p.body, sc = X.sc;
    if (c.ph === 1) {
      p.iframes = Math.max(p.iframes, 0.08);
      X.W.hitRect(p.cx - 16 + c.dir * 8, b.y - 30, 32, 34, c.hs, P(X, SB.W01.dive, { knock: 90, stagger: 0.3 }));
      Math.random() < 0.5 && streak(sc, p.cx - c.dir * 10, b.y - 40, p.cx + c.dir * 6, b.y - 10, 0xd8d0c0, 1, 120);
      if (b.onGround) {
        c.ph = 2, c.t0 = c.t;
        const x = p.cx + c.dir * 22, gy = b.y;
        X.W.hitRect(c.dir > 0 ? p.cx - 6 : p.cx - 70, gy - 44, 76, 46, new Set(), { ...P(X, SB.W01.land, { knock: 260, stagger: 0.8, arc: "heavy" }), knockUp: 160 });
        TFX.land(X.W, p.cx, gy, c.dir) || arcFx(sc, p.cx, gy - 18, 42, -1.9, 0.9, c.dir, { w: 11, dur: 220 });
        crackFx(sc, x - c.dir * 6, gy, 46, c.dir);
        dust(sc, x, gy - 2, 10), sparks(sc, x, gy - 2, 5);
        X.fx.shake(4), X.fx.stop(0.06), X.snd("thud", 1.2), X.snd("swingHeavy");
      }
    }
    c.ph === 2 && c.t - c.t0 > 0.22 && (c.done = !0);
  },
  pose: (F, c, p) => (c.ph === 0 ? F.charge[0] : c.ph === 1 ? hitF(F, 2, 1) : c.t - c.t0 < 0.1 ? hitF(F, 2, 3) : hitF(F, 2, 4)),
};

// W02 대검 · 충전 강타: 누르고 있는 동안 모으고(최대 1.2초) 떼면 내려친다 — 모은 만큼 세고, 앞으로 땅이 길게 갈라진다
function chargeSlam(key, ember) {
  return {
    dur: 3,
    start(X, c) { c.ph = 0, c.ch = 0, X.snd("swingHeavy", 0.7); },
    move(X, c, dt) { const b = X.p.body; (b.vx *= c.ph === 0 ? 0.85 : 0.6), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
    tick(X, c, dt, I) {
      const B = SB[key], p = X.p, b = p.body, sc = X.sc;
      if (c.ph === 0) {
        c.ch = Math.min(B.maxT, c.t);
        // 모으는 동안: 발밑 먼지가 빨려 들고 칼끝이 점점 밝게 빛난다
        if (Math.random() < 0.35) dust(sc, p.cx + rnd(-20, 20), b.y - 1, 1);
        if ((c.gl = (c.gl ?? 0) - dt) <= 0) { c.gl = 0.25 - c.ch * 0.12; glint(sc, p.cx - c.dir * 10, b.y - 44, 0.6 + c.ch, ember ? 0xffb060 : 0xfff4dc); }
        ember && Math.random() < 0.4 && VFX.puff(sc, "ember", "fire", p.cx - c.dir * 8, b.y - 36, 1);
        if ((!I.specialHeld && c.t > 0.12) || c.t >= B.maxT) { c.ph = 1, c.t1 = c.t; }
        return;
      }
      if (c.ph === 1 && c.t - c.t1 > 0.1) {
        c.ph = 2, c.t2 = c.t;
        const u = c.ch / B.maxT, k = B.min + (B.max - B.min) * u, gy = b.y, x0 = p.cx + c.dir * 26;
        X.W.hitRect(c.dir > 0 ? p.cx - 8 : p.cx - 86, gy - 52, 94, 54, new Set(), { ...P(X, k, { knock: 200 + 200 * u, stagger: 0.6 + 0.6 * u, arc: "smash" }), knockUp: 120 + 160 * u });
        TFX.land(X.W, p.cx, gy, c.dir) || arcFx(sc, p.cx, gy - 22, 50, -2.2, 0.8, c.dir, { w: 13, dur: 240, core: ember ? 0xffd890 : 0xfaf4e8, mid: ember ? 0xff8a30 : 0xc8c4bc, edge: ember ? 0x8a2a10 : 0x8a929c });
        dust(sc, x0, gy - 2, 14), sparks(sc, x0, gy - 3, 8);
        X.fx.shake(3 + 5 * u), X.fx.stop(0.05 + 0.07 * u), X.snd("thud", 1.4 - 0.3 * u);
        // 땅 가르기: 모은 만큼 길게, 금을 따라 흙먼지가 차례로 인다 (12/20: 돌가시 그림 없음)
        const segs = 2 + Math.round(5 * u), hs = new Set();
        crackFx(sc, x0, gy, 22 * segs + 10, c.dir, ember ? 0xff8a30 : 0);
        for (let i = 0; i < segs; i++)
          sc.time.delayedCall(50 * i, () => {
            if (X.p.dead) return;
            const x = x0 + c.dir * (14 + i * 22), y = groundY(X, x, gy - 8);
            dust(sc, x, y, 6);
            for (const t of alive(X)) !hs.has(t) && Math.abs(t.body.x - x) < 14 + t.body.w / 2 && t.body.y > y - 40 && t.body.y - t.body.h < y + 4 && (hs.add(t), hit(X, t, P(X, B.fissure, { knock: 140, stagger: 0.5 }, c.dir), { knockUp: 240 }));
          });
        // 녹은 검: 잔불 줄기 셋 (앞 · 비스듬히 위아래)
        if (ember)
          for (const off of [-1, 0, 1]) {
            const L = 70 + 30 * u, x1 = x0, y1 = gy - 2;
            addItem(X, emberLine(X, x1, y1, c.dir, L, off * 10, B));
          }
      }
      c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
    },
    pose: (F, c) => (c.ph === 0 ? F.charge[Math.floor(c.t / 0.09) % 4] : c.ph === 1 ? F.release[0] : F.release[1]),
  };
}
// 잔불 줄기: 땅을 따라 타는 줄, 0.5초마다 닿은 적을 태운다
function emberLine(X, x, y, dir, L, dy, B) {
  let t = 0, tick = 0;
  return {
    tick(dt) {
      t += dt, tick -= dt;
      const sc = X.sc;
      if (!sc || t > B.emberT) return !1;
      Math.random() < 0.6 && VFX.puff(sc, "flame", "fire", x + dir * rnd(0, L), groundY(X, x + dir * rnd(0, L), y + dy) - 1, 1);
      Math.random() < 0.3 && VFX.puff(sc, "ember", "fire", x + dir * rnd(0, L), y + dy - 4, 1);
      if (tick <= 0) {
        tick = 0.5;
        for (const e of alive(X)) {
          const ex = e.body.x;
          (dir > 0 ? ex > x && ex < x + L : ex < x && ex > x - L) && Math.abs(e.body.y - (y + dy)) < 20 &&
            hit(X, e, { ...P(X, B.ember, { knock: 0, stagger: 0 }), status: { type: "burn", chance: 1, dur: 2, power: 0.3 } });
        }
      }
      return !0;
    },
    shift(T) { x -= T; },
  };
}
S.W02 = chargeSlam("W02", false);
S.B01 = chargeSlam("B01", true);

// W03 쌍단검 · 칼날 회오리: 무적으로 앞을 꿰뚫고 지나가며 다섯 번 베어 띄우고, 솟구치며 두 번 돌아 벤다 (띄운 적은 공중에 오래 머문다)
S.W03 = {
  dur: 1.1,
  start(X, c) { c.ph = 0, c.i = 0, c.hs = new Set(), c.x0 = X.p.cx, X.snd("dash"); },
  move(X, c, dt) {
    const b = X.p.body;
    if (c.ph === 0) (b.vx = c.dir * 520), (b.vy = 0);
    else if (c.ph === 1) (b.vx = c.dir * 40), (b.vy += 1200 * dt);
    else (b.vx *= 0.8), (b.vy = Math.min(300, b.vy + 1500 * dt));
    return !0;
  },
  tick(X, c, dt) {
    const p = X.p, b = p.body, sc = X.sc, B = SB.W03;
    p.iframes = Math.max(p.iframes, 0.1);
    if (c.ph === 0) {
      const k = Math.floor(c.t / 0.04);
      if (k > c.i && c.i < B.cuts) {
        c.i = k;
        const hs = new Set();
        X.W.hitRect(p.cx - 18, b.y - 30, 36, 32, hs, { ...P(X, B.cut, { knock: 20, stagger: 0.3 }), knockUp: 200 });
        for (const t of hs) t.body.vy = Math.min(t.body.vy, -200);
        arcFx(sc, p.cx, b.y - 16, 16, c.i % 2 ? -1.2 : 1.2, c.i % 2 ? 1.0 : -1.0, c.dir, { w: 5, dur: 110 });
        X.snd("swing", 1.3);
      }
      streak(sc, p.cx - c.dir * 22, b.y - 14, p.cx, b.y - 14, 0xd8d0c0, 1, 120);
      if (c.t > 0.2 || b.hitWall) { c.ph = 1, c.t1 = c.t, (b.vy = -330), X.snd("jump"); }
    } else if (c.ph === 1) {
      const k = Math.floor((c.t - c.t1) / 0.13);
      if (k > (c.j ?? -1) && k < 2) {
        c.j = k;
        const hs = new Set();
        X.W.hitRadius(p.cx, b.y - 18, 34, hs, { ...P(X, B.spin, { knock: 60, stagger: 0.4 }), knockUp: 160 });
        for (const t of hs) t.body.vy = Math.min(t.body.vy, -160);
        arcFx(sc, p.cx, b.y - 18, 30, -3.0, 3.0, k % 2 ? -c.dir : c.dir, { w: 6, dur: 150 });
        sparks(sc, p.cx, b.y - 18, 3), X.snd("swing");
      }
      c.t - c.t1 > 0.32 && ((c.ph = 2), (c.t2 = c.t));
    } else (b.onGround || c.t - c.t2 > 0.3) && (c.done = !0);
  },
  pose: (F, c) => (c.ph === 0 ? (c.i % 2 ? F.special[0] : F.special[1]) : c.ph === 1 ? (Math.floor(c.t / 0.065) % 2 ? F.special[4] : F.special[5]) : F.jump),
};

// W04 레이피어 · 박자 찌르기: 누르고 겨누면 칼끝이 박자마다 반짝인다. 반짝이는 순간 떼면 확정 치명 + 더 길고 세게 찌른다
S.W04 = {
  dur: 2,
  start(X, c) { c.ph = 0, X.snd("swing", 0.6); },
  move(X, c, dt) {
    const b = X.p.body;
    if (c.ph === 1) (b.vx = c.dir * (c.perfect ? 760 : 620)), (b.vy = 0);
    else (b.vx *= 0.8), (b.vy = Math.min(400, b.vy + 1500 * dt));
    return !0;
  },
  tick(X, c, dt, I) {
    const p = X.p, b = p.body, sc = X.sc, B = SB.W04;
    if (c.ph === 0) {
      const beat = B.beat, ph = c.t % beat, onBeat = c.t > 0.2 && (ph < B.window || beat - ph < B.window);
      // 박자마다 칼끝 반짝
      const k = Math.floor((c.t + B.window) / beat);
      if (c.t > 0.2 && k !== c.k) { c.k = k; glint(sc, p.cx + c.dir * 30, b.y - 21, 1.2), X.snd("swing", 2.2); }
      if ((!I.specialHeld && c.t > 0.08) || c.t >= B.hold) {
        c.perfect = onBeat && I.specialHeld === false;
        c.ph = 1, c.t1 = c.t, c.hs = new Set(), X.snd("dash");
        // 내지름: 칼끝 빛이 앞으로 뻗고 · 몸 뒤로 바람 줄 (박자 맞추면 두 겹 + 큰 반짝임)
        SKF.thrust(sc, p.cx + c.dir * 8, b.y - 20, c.dir > 0 ? 0 : Math.PI, c.perfect ? 110 : 80, { w: c.perfect ? 6 : 4, d: c.perfect ? 0.24 : 0.16 });
        SKF.speed(sc, p, c.perfect ? 0.22 : 0.16);
        if (c.perfect) {
          X.fx.stop(0.06), glint(sc, p.cx + c.dir * 30, b.y - 21, 2.4), sparks(sc, p.cx + c.dir * 30, b.y - 21, 5);
          X.sc.time.delayedCall(60, () => SKF.thrust(sc, X.p.cx + c.dir * 4, b.y - 23, c.dir > 0 ? -0.03 : Math.PI + 0.03, 120, { w: 3, d: 0.2 }));
          X.snd("crit", 1.5);
        }
      }
      return;
    }
    if (c.ph === 1) {
      p.iframes = Math.max(p.iframes, 0.08);
      const prm = P(X, B.lunge * (c.perfect ? B.perfect : 1), { knock: 180, stagger: 0.6 });
      c.perfect && (prm.critBonus = 1);
      const before = c.hs.size;
      X.W.hitRect(c.dir > 0 ? p.cx - 4 : p.cx - 40, b.y - 26, 44, 14, c.hs, prm);
      // 꿰뚫은 적마다: 등 뒤로 터지는 불티 · 찌른 점 반짝
      if (c.hs.size > before) for (const t of c.hs) t._w04 !== c && ((t._w04 = c), sparks(sc, t.body.x + c.dir * t.body.w / 2, b.y - 20, c.perfect ? 7 : 4), glint(sc, t.body.x, b.y - 20, c.perfect ? 1.6 : 1));
      streak(sc, p.cx - c.dir * 26, b.y - 20, p.cx + c.dir * 30, b.y - 20, c.perfect ? 0xfff4dc : 0xd8d0c0, c.perfect ? 2 : 1, 140);
      if (c.t - c.t1 > (c.perfect ? 0.2 : 0.15) || b.hitWall) { c.ph = 2, c.t2 = c.t, (b.vx = c.dir * 120); }
      return;
    }
    c.t - c.t2 > 0.15 && (c.done = !0);
  },
  pose: (F, c) => (c.ph === 0 ? F.charge[Math.min(3, Math.floor(c.t / 0.2))] : c.ph === 1 ? F.special[1] : hitF(F, 0, 4)),
};

// W05 창 · 장대 도약: 앞에 창을 짚고 넘어 올라(무적) 정점에서 아래로 내리꽂는다
S.W05 = {
  dur: 1.6,
  start(X, c) { c.ph = 0, c.hs = new Set(), X.snd("swing", 0.8); },
  move(X, c, dt) {
    const b = X.p.body;
    if (c.ph === 0) (b.vx *= 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt));
    else if (c.ph === 1) (b.vy += 1400 * dt), (b.vx = c.dir * 240);
    else if (c.ph === 2) (b.vy = 720), (b.vx = c.dir * 60);
    else (b.vx *= 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt));
    return !0;
  },
  tick(X, c) {
    const p = X.p, b = p.body, sc = X.sc, B = SB.W05;
    if (c.ph === 0 && c.t > 0.12) {
      c.ph = 1, (b.vy = -540), (b.onGround = !1), X.snd("jump");
      const x = p.cx + c.dir * 26;
      X.W.hitRect(x - 14, b.y - 30, 28, 30, c.hs, P(X, B.plant, { knock: 160, stagger: 0.4 }));
      dust(sc, x, b.y - 1, 6);
    } else if (c.ph === 1) {
      p.iframes = Math.max(p.iframes, 0.1);
      b.vy > -40 && ((c.ph = 2), X.snd("swing"));
    } else if (c.ph === 2) {
      p.iframes = Math.max(p.iframes, 0.06);
      streak(sc, p.cx, b.y - 50, p.cx, b.y - 10, 0xd8d0c0, 1, 100);
      if (b.onGround) {
        c.ph = 3, c.t3 = c.t;
        X.W.hitRadius(p.cx, b.y - 8, 42, new Set(), { ...P(X, B.land, { knock: 240, stagger: 0.9, arc: "heavy" }), knockUp: 220 });
        X.fx.anim("ring", p.cx, b.y - 2, { scale: 1.4, scaleY: 0.35, tint: 0xd8c8a8 });
        dust(sc, p.cx, b.y - 1, 12), sparks(sc, p.cx, b.y - 2, 5), crackFx(sc, p.cx - 18, b.y, 36, 1);
        X.fx.shake(4), X.fx.stop(0.05), X.snd("thud", 1.2);
      }
    } else c.t - c.t3 > 0.22 && (c.done = !0);
  },
  pose: (F, c, p) => (c.ph === 0 ? hitF(F, 0, 2) : c.ph === 1 ? F.jump : c.ph === 2 ? F.special[1] : hitF(F, 2, 4)),
};

// W06 전투도끼 · 걸어 쪼개기: 한 걸음 내디디며 수염(도끼날 아래 갈고리)을 낮게 걸어 앞의 적을 끌어당겨 무릎 꿇리고,
//   몸을 비틀어 도끼를 머리 뒤로 넘겼다가 두 번 내리쪼갠다 — 첫 번째는 박히고, 뽑아 든 두 번째는 땅까지 쪼개 양옆으로 금이 터진다
const AXE_PAL = [0xfff8ec, 0xe0dcd4, 0xa8a49c, 0x5a5650, 0x24221e];
S.W06 = {
  dur: 1.25,
  start(X, c) {
    c.ph = 0, c.caught = [], (X.p.body.vx = c.dir * 240);
    SKF.dust(X.sc, X.p.cx - c.dir * 6, X.p.body.y, 4, { dir: -c.dir });
    X.snd("swing", 0.8);
  },
  move(X, c, dt) {
    const b = X.p.body;
    c.tw && !c.c1 && c.t - c.tw < 0.12 ? (b.vy = Math.min(b.vy, -60)) : (b.vy = Math.min(420, b.vy + 1500 * dt));
    b.vx *= c.ph === 0 ? 0.86 : 0.7;
    return !0;
  },
  tick(X, c) {
    const p = X.p, b = p.body, sc = X.sc, B = SB.W06, d = c.dir;
    // ① 걸기 (0.12초): 낮게 내민 수염이 앞에서 몸 쪽으로 긁어 들임
    if (c.ph === 0 && c.t > 0.1) {
      c.ph = 1, c.t1 = c.t;
      const x = d > 0 ? p.cx : p.cx - 78;
      for (const t of alive(X)) if (inRect(t, x, b.y - 38, 78, 40)) c.caught.push(t);
      arcFx(sc, p.cx + d * 4, b.y - 10, 40, 0.15, 1.9, d, { w: 7, dur: 150, ry: 0.55, core: AXE_PAL[0], mid: AXE_PAL[2], edge: AXE_PAL[3] });
      for (const t of c.caught) {
        const k = isLight(X, t) ? 1 : 0.3;
        hit(X, t, P(X, B.hook, { knock: B.pull * k, stagger: 1.4, arc: "heavy" }, -d), { knockUp: 60 * k });
        SKF.glint(sc, { x: t.body.x - d * 4, y: b.y - 10 }, { pal: AXE_PAL, s: 6 }), sparks(sc, t.body.x, b.y - 10, 4);
      }
      SKF.dust(sc, p.cx + d * 26, b.y, 5, { dir: -d, sp: 1.3 });
      X.snd(c.caught.length ? "thud" : "swing", c.caught.length ? 1.5 : 1.2), c.caught.length && (X.fx.shake(2), X.fx.stop(0.04));
    }
    // ② 비틀어 넘김 (0.22초): 몸을 젖혀 도끼를 머리 뒤로 · 날 끝이 번쩍
    else if (c.ph === 1 && !c.tw && c.t - c.t1 > 0.12) {
      c.tw = c.t;
      b.onGround && (b.vy = -150);
      SKF.glint(sc, { x: p.cx - d * 12, y: b.y - 50 }, { pal: AXE_PAL, s: 7, d: 0.3 });
      X.snd("swingHeavy", 0.7);
    }
    // ③ 첫 쪼갬: 박힘
    else if (c.ph === 1 && c.tw && !c.c1 && c.t - c.tw > 0.22) {
      c.c1 = c.t;
      chop(X, c, B.chop * 0.5, 44, 12, !1);
    }
    // ④ 뽑아 들었다가 (0.26초) 두 번째 쪼갬: 땅까지
    else if (c.ph === 1 && c.c1 && c.t - c.c1 > 0.26) {
      c.ph = 2, c.t2 = c.t;
      chop(X, c, B.chop * 0.8, 52, 15, !0);
    } else c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
  },
  // heroatk2.js AXE 특수 장: 0 내밀어 걸기 · 1 끌어당김 · 2 높이 듦 · 3 내려찍음 · 4 박힘
  pose: (F, c) => spF(F, c.ph === 0 ? 0 : c.ph === 2 ? (c.t - c.t2 < 0.08 ? 3 : 4) : !c.tw ? 1 : !c.c1 ? 2 : c.t - c.c1 < 0.08 ? 3 : c.t - c.c1 < 0.16 ? 4 : 2),
};
function chop(X, c, k, r, w, split) {
  const p = X.p, b = p.body, sc = X.sc, d = c.dir, x = p.cx + d * (r * 0.62), gy = groundY(X, x, b.y - 8);
  arcFx(sc, p.cx - d * 2, b.y - 24, r, -2.5, 0.75, d, { w, dur: 200, split: 1, core: AXE_PAL[0], mid: AXE_PAL[1], edge: AXE_PAL[3] });
  SKF.cut(sc, x, gy - 34, x + d * 3, gy, { pal: AXE_PAL, w: split ? 4 : 3, d: 0.22, split: split ? 3 : 0 });
  const hs = new Set(c.caught.filter((t) => t.dead));
  X.W.hitRect(d > 0 ? p.cx - 4 : p.cx - r - 10, b.y - 52, r + 14, 54, hs, { ...P(X, k, { knock: split ? 200 : 40, stagger: split ? 0.9 : 1.1, arc: "smash" }), knockUp: split ? 240 : 0 });
  SKF.dust(sc, x, gy, split ? 12 : 6, { size: split ? 1.3 : 1 }), sparks(sc, x, gy - 2, split ? 6 : 3);
  if (split) {
    SKF.shock(sc, x, gy - 1, 46, { pal: AXE_PAL, w: 3 });
    [-1, 1].forEach((s2) => SKF.crack(sc, x + s2 * 3, gy, 54, s2));
    X.fx.shake(6), X.fx.stop(0.09), X.snd("thud", 0.9);
  } else crackFx(sc, x, gy, 16, d), X.fx.shake(3), X.fx.stop(0.06), X.snd("thud", 1.2);
}


// W07 전투망치 · 지진 강타: 살짝 뛰어 내려찍고, 앞으로 땅이 차례로 솟구치는 충격이 달려간다
S.W07 = {
  dur: 1.6,
  start(X, c) { const b = X.p.body; c.ph = b.onGround ? 0 : 1; b.onGround && ((b.vy = -300), X.snd("jump")); },
  move(X, c, dt) {
    const b = X.p.body;
    c.ph === 0 ? ((b.vy += 1500 * dt), b.vy > -40 && (c.ph = 1)) : c.ph === 1 ? (b.vy = 680) : (b.vy = Math.min(400, b.vy + 1500 * dt));
    b.vx = c.ph < 2 ? c.dir * 50 : b.vx * 0.7;
    return !0;
  },
  tick(X, c) {
    const p = X.p, b = p.body, sc = X.sc, B = SB.W07;
    if (c.ph === 1 && b.onGround) {
      c.ph = 2, c.t2 = c.t;
      const gy = b.y, x0 = p.cx + c.dir * 18;
      X.W.hitRadius(x0, gy - 10, 46, new Set(), { ...P(X, B.slam, { knock: 220, stagger: 1.0, arc: "smash" }), knockUp: 220 });
      X.fx.anim("fx_smash", x0, gy - 12, { scale: 1.3 }), dust(sc, x0, gy - 1, 14), sparks(sc, x0, gy - 2, 6);
      X.fx.shake(6), X.fx.stop(0.08), X.snd("thud", 1.0);
      const hs = new Set();
      crackFx(sc, x0, gy, 24 * B.segs, c.dir);
      for (let i = 0; i < B.segs; i++)
        sc.time.delayedCall(60 * (i + 1), () => {
          if (X.p.dead) return;
          const x = x0 + c.dir * (22 + i * 24), y = groundY(X, x, gy - 8);
          dust(sc, x, y, 7), X.fx.shake(1.5);
          i % 2 || X.snd("thud", 1.6);
          for (const t of alive(X)) !hs.has(t) && Math.abs(t.body.x - x) < 16 + t.body.w / 2 && t.body.y > y - 44 && t.body.y - t.body.h < y + 4 && (hs.add(t), hit(X, t, P(X, B.wave, { knock: 160, stagger: 0.7 }, c.dir), { knockUp: 280 }));
        });
    }
    c.ph === 2 && c.t - c.t2 > 0.3 && (c.done = !0);
  },
  pose: (F, c, p) => (c.ph === 0 ? F.special[0] : c.ph === 1 ? F.special[2] : F.special[3]),
};

// W08 대낫 · 망자의 수확: 낫을 뒤로 크게 감았다가 몸째 낮게 한 바퀴 휩쓸어 둘레 적의 발을 걸어 앞으로 쓸어 모으고,
//   짧게 떠올라 머리 위로 낫을 크게 넘겨 모인 자리에 내리긋는다 — 거대한 달빛 초승달 뒤로 그림자 낫이 한 번 더 따라 벤다
const REAP_PAL = [0xf4f0ff, 0xc8c0e0, 0x8a80b0, 0x463e66, 0x1e1a30];
S.W08 = {
  dur: 1.5,
  start(X, c) { c.ph = 0, (c.f0 = X.p.facing), X.snd("swingHeavy", 0.6); SKF.converge(X.sc, () => ({ x: X.p.cx - c.dir * 20, y: X.p.body.y - 20 }), { pal: REAP_PAL, d: 0.2 }); },
  move(X, c, dt) {
    const b = X.p.body;
    if (c.rise && !c.fall) return (b.vy = c.t - c.rise < 0.12 ? -220 : Math.min(b.vy + 1200 * dt, 200)), (b.vx *= 0.8), !0;
    if (c.fall && c.ph === 1) return (b.vy = Math.max(b.vy, 520)), (b.vx *= 0.8), !0;
    (b.vx *= 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt));
    return !0;
  },
  tick(X, c, dt) {
    const p = X.p, b = p.body, sc = X.sc, B = SB.W08, d = c.dir;
    // ① 감기 (0.18초) → 휩쓸기: 발목 높이 한 바퀴 (몸이 돌아섬)
    if (c.ph === 0 && c.t > 0.18) {
      c.ph = 1, c.t1 = c.t;
      const fx = p.cx + d * 26;
      arcFx(sc, p.cx, b.y - 8, 70, Math.PI + 0.4, -0.3, d, { w: 9, ry: 0.28, dur: 220, split: 1, core: REAP_PAL[0], mid: REAP_PAL[2], edge: REAP_PAL[3] });
      sc.time.delayedCall(90, () => !p.dead && arcFx(sc, p.cx, b.y - 8, 70, -0.3, Math.PI - 0.4, -d, { w: 7, ry: 0.28, dur: 200, split: 1, core: REAP_PAL[1], mid: REAP_PAL[2], edge: REAP_PAL[3] }));
      for (const t of alive(X)) {
        if (Math.abs(t.body.x - p.cx) > 110 || Math.abs(t.body.y - b.y) > 40) continue;
        const toward = t.body.x < fx ? 1 : -1, k = isLight(X, t) ? 1 : 0.35;
        hit(X, t, P(X, B.reap, { knock: (Math.abs(t.body.x - fx) * 4 + B.pull) * k, stagger: 1.1 }, toward), { knockUp: 90 * k });
        VFX.puff(sc, "dark", "dark", t.body.x, b.y - 6, 4);
      }
      SKF.dust(sc, p.cx - 30, b.y, 5, { dir: -1 }), SKF.dust(sc, p.cx + 30, b.y, 5, { dir: 1 });
      X.snd("swingHeavy", 0.9), X.fx.shake(2);
    }
    // 휩쓰는 동안 몸이 돌아선다
    if (c.ph === 1 && !c.rise) p.facing = c.t - c.t1 < 0.16 ? (Math.floor((c.t - c.t1) / 0.055) % 2 ? -d : d) : d;
    // ② 떠오르며 머리 위로 넘김 (단계 번호는 옛 뜻 그대로: 1 = 모음 · 2 = 내려 베는 순간 — wm/W08.js가 얹힌다)
    if (c.ph === 1 && !c.rise && c.t - c.t1 > 0.22) {
      c.rise = c.t, (p.facing = d);
      SKF.glint(sc, () => ({ x: p.cx - d * 10, y: b.y - 58 }), { pal: REAP_PAL, s: 8, d: 0.3 });
      X.snd("jump", 0.8);
    }
    if (c.ph === 1 && c.rise && !c.fall && c.t - c.rise > 0.24) c.fall = c.t;
    // ③ 내리긋기: 땅에 닿거나 0.2초
    if (c.ph === 1 && c.fall && (b.onGround || c.t - c.fall > 0.2)) {
      c.ph = 2, c.t4 = c.t;
      const x = p.cx + d * 34, gy = groundY(X, x, b.y - 8);
      arcFx(sc, p.cx - d * 4, b.y - 30, 66, -2.8, 1.25, d, { w: 16, dur: 260, split: 1, core: REAP_PAL[0], mid: REAP_PAL[1], edge: REAP_PAL[3] });
      sc.time.delayedCall(70, () => !p.dead && arcFx(sc, p.cx - d * 4, b.y - 30, 58, -2.6, 1.15, d, { w: 9, dur: 220, core: REAP_PAL[2], mid: REAP_PAL[3], edge: REAP_PAL[4] }));
      const hs = new Set();
      X.W.hitRect(d > 0 ? p.cx - 8 : p.cx - 78, b.y - 56, 86, 58, hs, { ...P(X, B.slash, { knock: 240, stagger: 0.9, arc: "heavy" }), knockUp: 200 });
      // 그림자 낫 (한 박자 뒤 같은 자리를 한 번 더)
      sc.time.delayedCall(110, () => { if (p.dead) return; X.W.hitRect(d > 0 ? p.cx - 8 : p.cx - 78, b.y - 56, 86, 58, new Set(), P(X, B.slash * 0.35, { knock: 80, stagger: 0.4 })); for (const t of hs) !t.dead && VFX.puff(sc, "dark", "dark", t.body.x, t.body.y - t.body.h / 2, 5); });
      SKF.dust(sc, x, gy, 10, { size: 1.2 }), SKF.crack(sc, x, gy, 40, d), VFX.puff(sc, "dark", "dark", x, gy - 8, 8);
      X.fx.shake(5), X.fx.stop(0.08), X.snd("thud", 1.2);
    } else c.ph === 2 && c.t - c.t4 > 0.32 && (c.done = !0);
  },
  end(X, c) { X.p.facing = c.dir; },
  // heroatk2.js REAP 특수 장: 0 뒤로 걸기 · 1 끌어 모음 · 2 높이 듦 · 3·4 내려 벰
  pose: (F, c) => spF(F, c.ph === 0 ? 0 : c.ph === 1 ? (c.rise ? 2 : 1) : c.t - c.t4 < 0.1 ? 3 : 4),
};

// W09 채찍 · 갈고리 채찍: 겨눈 쪽으로 채찍을 던진다. 적이 먼저 걸리면 후려치고(가벼우면 끌어옴), 천장 · 벽에 걸리면 그리로 몸을 당겨 날아간다
S.W09 = {
  dur: 1.6,
  start(X, c, I) {
    const p = X.p, B = SB.W09, ang = X.W.aimAngle(I), sx = p.cx, sy = p.body.y - 24;
    c.ang = ang, c.ph = 0, c.g = FXL.g(X.sc).setDepth(20.6);
    // 먼저 걸리는 적 → 지형
    let tgt = null, td = B.reach;
    for (const t of alive(X)) {
      const tx = t.body.x - sx, ty = t.body.y - t.body.h / 2 - sy, along = tx * Math.cos(ang) + ty * Math.sin(ang), off = Math.abs(-tx * Math.sin(ang) + ty * Math.cos(ang));
      along > 0 && along < td && off < 12 + t.body.h / 2 && ((td = along), (tgt = t));
    }
    // 줄 위에 없으면 겨눈 쪽 ±0.45 안의 가장 가까운 적 (키 작은 적을 넘겨 버리지 않게)
    if (!tgt) for (const t of alive(X)) {
      const tx = t.body.x - sx, ty = t.body.y - t.body.h / 2 - sy, d = Math.hypot(tx, ty), da = Math.abs(Math.atan2(Math.sin(Math.atan2(ty, tx) - ang), Math.cos(Math.atan2(ty, tx) - ang)));
      d < td && da < 0.45 && ((td = d), (tgt = t));
    }
    tgt && (c.ang = Math.atan2(tgt.body.y - tgt.body.h / 2 - sy, tgt.body.x - sx));
    const wall = ray(X, sx, sy, c.ang, tgt ? td : B.reach);
    if (tgt && (!wall || wall.d > td)) (c.kind = "foe"), (c.tgt = tgt), (c.ex = tgt.body.x), (c.ey = tgt.body.y - tgt.body.h / 2);
    else if (wall) (c.kind = "wall"), (c.ex = wall.x), (c.ey = wall.y);
    else (c.kind = "air"), (c.ex = sx + Math.cos(ang) * B.reach), (c.ey = sy + Math.sin(ang) * B.reach);
    X.p.facing = c.dir = Math.cos(ang) >= 0 ? 1 : -1;
    X.snd("swing", 1.4);
  },
  move(X, c, dt) {
    const b = X.p.body;
    if (c.ph === 1 && c.kind === "wall") {
      const dx = c.ex - X.p.cx, dy = c.ey + 22 - b.y, L = Math.hypot(dx, dy) || 1, v = SB.W09.pullSpeed;
      (b.vx = (dx / L) * v), (b.vy = (dy / L) * v);
      return !0;
    }
    // 무거운 적: 감긴 줄을 당겨 내가 그 앞으로 날아간다
    if (c.zip && !c.zipDone) {
      const t = c.tgt, dx = t.body.x - c.dir * (t.body.w / 2 + 14) - X.p.cx, dy = t.body.y - b.y, L = Math.hypot(dx, dy) || 1;
      (b.vx = (dx / L) * SB.W09.pullSpeed), (b.vy = (dy / L) * SB.W09.pullSpeed * 0.6 - 40);
      return !0;
    }
    (b.vx *= 0.85), (b.vy = Math.min(400, b.vy + 1500 * dt));
    return !0;
  },
  tick(X, c) {
    const p = X.p, b = p.body, sc = X.sc, B = SB.W09, ws = X.W.ws, hx = ws.x + Math.cos(ws.rotation) * 6, hy = ws.y + Math.sin(ws.rotation) * 6;
    const t = c.tgt, tc = () => [t.body.x, t.body.y - t.body.h / 2];
    // 줄 끝: 날아가는 중 → 닿은 곳 (적에 걸렸으면 적을 따라감)
    const u = Math.min(1, c.t / 0.12);
    let [ex, ey] = c.kind === "foe" && c.ph >= 1 && !t.dead ? tc() : [c.ex, c.ey];
    c.ph === 0 && ((ex = hx + (c.ex - hx) * u), (ey = hy + (c.ey - hy) * u));
    c.rope = !0; // 줄은 여기서 그린다 (flexwpn은 손잡이만)
    c.slammed && c.t - c.slammed > 0.12 ? c.g.clear() : ropeLine(c.g, hx, hy, ex, ey, c.ph === 0 ? u : 1, "whip", X.W);
    // 적을 휘감은 줄: 몸 둘레 두 바퀴 (조여 든다)
    if (c.kind === "foe" && c.ph >= 1 && !t.dead && !c.slammed && !(c.cracks >= 3)) {
      const k = Math.min(1, (c.t - c.t1) / 0.1), rw = t.body.w / 2 + 3 - k * 2, rh = t.body.h * 0.28, [cx, cy] = tc();
      for (const [oy, ph] of [[-3, 0], [3, 1.4]]) {
        c.g.lineStyle(1, 0x2a1a10, 1).beginPath();
        for (let i = 0; i <= 18 * k; i++) { const q = ph + (i / 18) * Math.PI * 2; i ? c.g.lineTo(cx + Math.cos(q) * rw, cy + oy + Math.sin(q) * rh * 0.4) : c.g.moveTo(cx + Math.cos(q) * rw, cy + oy + Math.sin(q) * rh * 0.4); }
        c.g.strokePath();
        c.g.lineStyle(1, 0x9a6c44, 1).beginPath();
        for (let i = 0; i <= 18 * k; i += 2) { const q = ph + (i / 18) * Math.PI * 2; c.g.fillStyle(0x9a6c44, 1).fillRect(Math.round(cx + Math.cos(q) * rw), Math.round(cy + oy + Math.sin(q) * rh * 0.4), 1, 1); }
      }
    }
    if (c.ph === 0 && u >= 1) {
      c.ph = 1, c.t1 = c.t;
      VFX.puff(sc, "spark", "none", c.ex, c.ey, 4), X.snd("crit", 1.6);
      if (c.kind === "foe") {
        // 채찍 끝이 터지며 걸린 적과 둘레를 벤다 → 감는다
        hit(X, t, P(X, B.crack, { knock: 0, stagger: 1.2 }));
        X.W.hitRadius(c.ex, c.ey, 26, new Set([t]), P(X, B.crack, { knock: 90, stagger: 0.4 }, c.dir));
        sparks(sc, c.ex, c.ey, 5), glint(sc, c.ex, c.ey, 1.3), X.fx.stop(0.05);
        c.light = isLight(X, t);
      } else if (c.kind === "wall") (p.iframes = Math.max(p.iframes, 0.2)), dust(sc, c.ex, c.ey, 3);
      else X.W.hitRadius(c.ex, c.ey, 18, new Set(), P(X, B.lash * 0.6, { knock: 120, stagger: 0.4 }));
    }
    if (c.ph === 1 && c.kind === "foe") {
      if (t.dead) return void (c.done = c.t - c.t1 > 0.15);
      const tw = c.t - c.t1;
      if (c.light) {
        // 가벼운 적: 휘감아 머리 위로 크게 넘겨 등 뒤 땅에 메친다
        if (tw < 0.12) return void ((t.body.vx = 0), (t.body.vy = 0));
        if (!c.fl) {
          c.fl = { x0: t.body.x, y0: t.body.y, x1: p.cx - c.dir * 30, t0: c.t };
          c.fl.y1 = groundY(X, c.fl.x1, b.y - 8);
          X.snd("swingHeavy", 0.9), p.iframes = Math.max(p.iframes, 0.5);
        }
        const F = c.fl, v = Math.min(1, (c.t - F.t0) / 0.34), e = v * v * (3 - 2 * v);
        if (!c.slammed) {
          const x = F.x0 + (F.x1 - F.x0) * e, y = F.y0 + (F.y1 - F.y0) * e - Math.sin(Math.PI * Math.min(1, v * 1.1)) * 74;
          (t.body.x = x), (t.body.y = y), (t.body.vx = 0), (t.body.vy = 0);
          v > 0.15 && v < 0.9 && Math.random() < 0.6 && VFX.puff(sc, "smoke", "none", x, y - t.body.h / 2, 1);
        }
        if (v >= 1 && !c.slammed) {
          c.slammed = c.t;
          const gx = F.x1, gy = F.y1;
          hit(X, t, P(X, B.lash, { knock: 140, stagger: 1.1, arc: "heavy" }, -c.dir), { knockUp: 120 });
          X.W.hitRadius(gx, gy - 10, 34, new Set([t]), P(X, B.crack, { knock: 220, stagger: 0.6 }, -c.dir));
          dust(sc, gx, gy, 10), crackFx(sc, gx - 10, gy, 22, 1), crackFx(sc, gx + 10, gy, 22, -1), SKF.shock(sc, gx, gy, 38);
          X.fx.shake(6), X.fx.stop(0.09), X.snd("thud", 0.85), X.snd("crit", 0.8);
        }
        c.slammed && c.t - c.slammed > 0.3 && (c.done = !0);
      } else {
        // 무거운 적: 감긴 줄을 당겨 내가 날아가, 끝을 세 번 튕겨 후려친다
        tw > 0.1 && !c.zip && ((c.zip = c.t), X.snd("swing", 0.8));
        if (c.zip && !c.zipDone && (Math.abs(t.body.x - p.cx) < t.body.w / 2 + 18 || c.t - c.zip > 0.4)) (c.zipDone = c.t), (b.vx = -c.dir * 60), (b.vy = -120), (c.cracks = 0);
        if (c.zipDone && c.cracks < 3 && c.t - c.zipDone > 0.04 + c.cracks * 0.12) {
          c.cracks++;
          const [cx, cy] = tc(), ox = rnd(-8, 8), oy = rnd(-12, 8), last = c.cracks === 3;
          hit(X, t, P(X, B.lash * (last ? 0.5 : 0.3), { knock: last ? 260 : 30, stagger: 0.6, arc: last ? "heavy" : void 0 }, c.dir));
          arcFx(sc, p.cx, b.y - 20, 30 + c.cracks * 4, c.cracks % 2 ? -1.6 : 1.4, c.cracks % 2 ? 0.7 : -0.8, c.dir, { w: 4, dur: 120, ry: 0.8 });
          glint(sc, cx + ox, cy + oy, last ? 1.8 : 1.2), sparks(sc, cx + ox, cy + oy, last ? 7 : 4), X.snd("crit", 1.3 + c.cracks * 0.15), X.fx.shake(last ? 4 : 2), last && X.fx.stop(0.07);
        }
        c.cracks >= 3 && c.t - c.zipDone > 0.5 && (c.done = !0);
      }
      return;
    }
    if (c.ph === 1) {
      const reached = c.kind === "wall" && Math.hypot(c.ex - p.cx, c.ey + 22 - b.y) < 18;
      if (c.kind !== "wall" ? c.t - c.t1 > 0.14 : reached || c.t - c.t1 > 0.6 || b.hitWall) {
        c.kind === "wall" && ((b.vy = Math.min(b.vy, -260)), (b.vx *= 0.5), (X.p.airJumps = Math.max(X.p.airJumps ?? 0, 1)));
        c.done = !0;
      }
    }
  },
  end(X, c) { c.g?.destroy(); },
  // heroatk2.js WHIP 특수 장: 0 던짐 · 1 당김 · 2 매달림 · 3 감음(머리 위로 넘김) · 4 후려침 · 5 거둠
  pose: (F, c) => spF(F, c.ph === 0 ? 0 : c.kind === "wall" || (c.zip && !c.zipDone) ? 2 : c.fl ? (c.slammed ? 4 : 3) : c.zipDone ? (c.cracks % 2 ? 4 : 3) : 1),
};

// W10 건틀릿 · 붙잡아 던지기: 앞으로 파고들어 적을 붙잡아 머리 위로 들었다가 내던진다 — 날아간 적이 다른 적과 부딪힌다
//   무거운 적 · 빈 곳이면 연타: 왼 · 오른 잽 → 허리를 틀어 곧은 주먹 (주먹 앞 공기가 터진다)
S.W10 = {
  dur: 1.6,
  start(X, c) {
    const p = X.p;
    c.ph = 0;
    // 앞 90칸 안의 가장 가까운 적 (뒤 · 위아래로 먼 적 제외)
    let best = null, bd = 92;
    for (const t of alive(X)) { const dx = (t.body.x - p.cx) * c.dir, dy = Math.abs(t.body.y - p.body.y); dx > -8 && dx < bd && dy < 40 && ((bd = dx), (best = t)); }
    c.tgt = best && isLight(X, best) && best !== X.h.boss ? best : null;
    c.foe = best, c.dash = 0;
    X.snd("swing", 0.9);
  },
  move(X, c, dt) {
    const b = X.p.body, t = c.foe;
    // 파고들기: 잡을 거리(또는 주먹 거리)까지 몸을 낮춰 미끄러진다
    if (c.ph === 0 && t && !t.dead && c.t < 0.2 && Math.abs(t.body.x - X.p.cx) > t.body.w / 2 + 12) {
      (b.vx = c.dir * 520), (b.vy = Math.min(400, b.vy + 1500 * dt));
      return !0;
    }
    (b.vx *= 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt));
    return !0;
  },
  tick(X, c, dt) {
    const p = X.p, b = p.body, sc = X.sc, B = SB.W10, t = c.tgt;
    c.ph === 0 && c.t < 0.2 && c.foe && Math.random() < 0.7 && VFX.puff(sc, "smoke", "earth", p.cx - c.dir * 6, b.y - 1, 1);
    const close = c.foe && !c.foe.dead && Math.abs(c.foe.body.x - p.cx) <= c.foe.body.w / 2 + 14;
    if (!t || t.dead) {
      // 연타: 잽 · 잽 · 곧은 주먹 (합 = 주먹 위력)
      if (!(close || c.t >= 0.2 || !c.foe)) return;
      c.pn ??= 0, c.tp ??= c.t;
      const at = [0, 0.13, 0.3][c.pn];
      if (c.pn < 3 && c.t - c.tp >= at) {
        const last = c.pn === 2, k = last ? 0.64 : 0.18, w = last ? 58 : 40, fx = p.cx + c.dir * (last ? 26 : 20), fy = b.y - 20 + (c.pn === 1 ? 2 : 0);
        c.pn++, (c.tl = c.t);
        b.vx = c.dir * (last ? 260 : 120);
        X.W.hitRect(c.dir > 0 ? p.cx : p.cx - w, b.y - 34, w, 30, new Set(), P(X, B.punch * k, { knock: last ? 360 : 40, stagger: last ? 0.8 : 0.35, arc: last ? "heavy" : void 0 }));
        X.fx.anim("fx_punch", fx, fy, { scale: last ? 2 : 1.1 });
        streak(sc, p.cx, fy, fx + c.dir * 10, fy, 0xf0e4cc, last ? 3 : 1, 90);
        if (last) {
          c.punched = !0; // 융합 조합책(wm/W10.js)이 보는 곧은 주먹 순간
          // 주먹 앞 공기가 터진다: 동그란 충격 고리 + 앞으로 뻗는 바람 줄
          SKF.shock(sc, fx + c.dir * 8, fy + 6, 30, { flat: 0.9, w: 3, d: 0.3 });
          for (const o of [-6, 0, 6]) streak(sc, fx, fy + o, fx + c.dir * rnd(34, 50), fy + o * 1.4, 0xe8dcc0, 1, 160);
          X.fx.shake(5), X.fx.stop(0.08), X.snd("thud", 1.2), X.snd("punch", 0.7);
        } else X.snd("punch", 1.2 + c.pn * 0.1), X.fx.shake(1.5);
      }
      c.pn >= 3 && c.t - c.tl > 0.26 && (c.done = !0);
      return;
    }
    if (c.ph === 0) {
      if (!close && c.t < 0.2) return;
      c.ph = 1, c.t1 = c.t;
      hit(X, t, P(X, B.grab, { knock: 0, stagger: 1.2 }));
      X.fx.stop(0.05), glint(sc, t.body.x, t.body.y - t.body.h / 2, 1.2), X.snd("punch", 0.8);
    }
    if (c.ph === 1) {
      // 들어 올림: 앞 → 머리 위 (무게에 무릎이 굽는다)
      const u = Math.min(1, (c.t - c.t1) / 0.3), e = u * u * (3 - 2 * u);
      t.body.x = p.cx + c.dir * 18 * (1 - e), t.body.y = b.y - 6 - 36 * e, t.body.vx = 0, t.body.vy = 0;
      if (u >= 1) {
        c.ph = 2, c.t2 = c.t;
        hit(X, t, P(X, B.throw, { knock: 0, stagger: 1.4, arc: "heavy" }));
        X.snd("swingHeavy"), X.fx.shake(3), dust(sc, p.cx, b.y, 5);
        // 날아가는 적 = 무기: 머리 위에서 앞으로 크게 포물선 (벽이면 벽 앞에 떨어짐) — 길에 닿은 적 · 떨어진 자리
        const x0 = t.body.x, y0 = t.body.y, wl = ray(X, x0, y0 - t.body.h / 2, c.dir > 0 ? 0 : Math.PI, 120), x1 = wl ? wl.x - c.dir * (t.body.w / 2 + 2) : x0 + c.dir * 120, y1 = groundY(X, x1, y0 + 30);
        const hs = new Set([t]);
        let T = 0, lx = x0, ly = y0 - t.body.h / 2;
        addItem(X, {
          tick(dt) {
            T += dt;
            if (t.dead) return !1;
            const v = Math.min(1, T / 0.42), x = x0 + (x1 - x0) * v, y = y0 + (y1 - y0) * v * v - Math.sin(Math.PI * v) * 26;
            (t.body.x = x), (t.body.y = y), (t.body.vx = 0), (t.body.vy = 0);
            streak(X.sc, lx, ly, x, y - t.body.h / 2, 0xe8dcc0, 2, 140), (lx = x), (ly = y - t.body.h / 2);
            for (const o of alive(X)) !hs.has(o) && Math.abs(o.body.x - x) < (o.body.w + t.body.w) / 2 && Math.abs(o.body.y - y) < 24 && (hs.add(o), hit(X, o, P(X, B.splash, { knock: 280, stagger: 0.8 }, c.dir), { knockUp: 180 }), dust(X.sc, o.body.x, o.body.y - 10, 5), X.snd("thud", 1.3), X.fx.shake(3));
            if (v >= 1) {
              // 떨어진 자리: 땅이 울리고 둘레가 다친다 · 던져진 적은 튀어 오른다
              hit(X, t, P(X, B.splash * 0.4, { knock: 80, stagger: 0.8 }, c.dir), { knockUp: 140 });
              dust(X.sc, x, y1, 10), crackFx(X.sc, x - 8, y1, 18, -1), crackFx(X.sc, x + 8, y1, 18, 1), SKF.shock(X.sc, x, y1, 34);
              X.W.hitRadius(x, y1 - 10, 34, hs, P(X, B.splash * 0.6, { knock: 160, stagger: 0.5 }));
              X.fx.shake(5), X.fx.stop(0.06), X.snd("thud", 0.9);
              return !1;
            }
            return !0;
          },
        });
      }
    }
    c.ph === 2 && c.t - c.t2 > 0.28 && (c.done = !0);
  },
  pose: (F, c) => (c.tgt && !c.tgt.dead ? (c.ph === 0 ? hitF(F, 0, 1) : c.ph === 1 ? F.special[4] : F.special[5]) : c.pn ? hitF(F, c.pn - 1, c.t - c.tl < 0.08 ? 3 : 4) : hitF(F, 0, 1)),
};

// W11 장궁 · 뒤로 뛰며 쏘기: 뒤로 몸을 날리며 겨눈 쪽으로 세 발 (관통)
function backShot(key, gust) {
  return {
    dur: 1.2,
    start(X, c, I) {
      const b = X.p.body;
      c.ang = X.W.aimAngle(I), c.dir = Math.cos(c.ang) >= 0 ? 1 : -1, X.p.facing = c.dir, c.n = 0;
      (b.vy = -360), (b.vx = -c.dir * 250), (b.onGround = !1), X.snd("jump");
      c.I = I;
    },
    move(X, c, dt) { const b = X.p.body; (b.vy = Math.min(500, b.vy + 1300 * dt)), (b.vx *= 0.99); return !0; },
    tick(X, c) {
      const p = X.p, b = p.body, B = SB[key];
      p.facing = c.dir, p.iframes = Math.max(p.iframes, 0.05);
      const k = Math.floor((c.t - 0.1) / 0.11);
      if (c.t > 0.1 && k >= c.n && c.n < B.n) {
        c.n++;
        const ang = X.W.aimAngle(c.I) + (c.n - (B.n + 1) / 2) * 0.05, last = c.n === B.n;
        const prm = P(X, B.arrow, { knock: 140, stagger: 0.3 }, c.dir);
        const pj = X.W.def.combo[0].projectile;
        (c.prs ??= []).push(X.h.projectiles.spawn(pj, p.cx, b.y - 16, ang, "player", { hit: prm }, {
          pierce: 3, speedMul: 1.25,
          onDone: gust && last ? (t) => addItem(X, whirl(X, t.x, t.y, SB[key])) : void 0,
        }));
        X.snd("bow", 1 + c.n * 0.08), streak(X.sc, p.cx, b.y - 16, p.cx + Math.cos(ang) * 26, b.y - 16 + Math.sin(ang) * 26, gust ? 0xc8f4e0 : 0xe8dcc0, 1, 120);
      }
      (c.t > 0.2 && b.onGround) && (c.done = !0);
    },
    pose: (F, c) => (c.t < 0.1 ? F.jump : Math.floor(c.t / 0.11) % 2 ? hitF(F, 0, 2) : hitF(F, 0, 3)),
  };
}
// 폭풍 회오리: 1.4초 동안 둘레의 적을 끌어당기며 여러 번 벤다
function whirl(X, x, y, B) {
  let t = 0, k = 0;
  const g = FXL.g(X.sc).setDepth(21).setBlendMode(1);
  return {
    tick(dt) {
      t += dt;
      if (t > 1.4 || !g.scene) return !1;
      g.clear();
      for (let r = 0; r < 4; r++) {
        const rr = 10 + r * 8, a = t * (9 - r);
        g.lineStyle(2, 0xc8f4e0, 0.5 - r * 0.1).beginPath();
        for (let i = 0; i <= 14; i++) { const u = i / 14, aa = a + u * 4; i ? g.lineTo(x + Math.cos(aa) * rr, y - 6 - r * 7 + Math.sin(aa) * rr * 0.35) : g.moveTo(x + Math.cos(aa) * rr, y - 6 - r * 7 + Math.sin(aa) * rr * 0.35); }
        g.strokePath();
      }
      Math.random() < 0.4 && VFX.puff(X.sc, "leaf", "wind", x + rnd(-16, 16), y - rnd(0, 30), 1);
      for (const e of alive(X)) { const dx = x - e.body.x; Math.abs(dx) < 80 && Math.abs(e.body.y - y) < 50 && (e.body.vx += Math.sign(dx) * 600 * dt * (isLight(X, e) ? 1 : 0.3)); }
      if (t > k * (1.4 / B.gustN) && k < B.gustN) { k++; X.W.hitRadius(x, y - 12, 30, new Set(), P(X, B.gust, { knock: 30, stagger: 0.2 })); }
      return !0;
    },
    kill() { g.destroy(); },
    shift(T) { x -= T; },
  };
}
S.W11 = backShot("W11", false);
S.B10 = backShot("B10", true);

// W12 석궁 · 볼트 발판: 무거운 볼트가 겨눈 쪽 적을 꿰뚫고 벽 · 땅에 박힌다. 박힌 볼트는 6초 동안 올라설 수 있는 발판
S.W12 = {
  dur: 0.5,
  start(X, c, I) {
    const p = X.p, B = SB.W12, ang = X.W.aimAngle(I), sx = p.cx, sy = p.body.y - 16;
    c.dir = Math.cos(ang) >= 0 ? 1 : -1, p.facing = c.dir;
    const hitW = ray(X, sx, sy, ang, B.reach), L = hitW ? hitW.d : B.reach, ex = sx + Math.cos(ang) * L, ey = sy + Math.sin(ang) * L;
    Object.assign(c, { ang, sx, sy, ex, ey, stuck: !!hitW, wallish: !!hitW && Math.abs(Math.cos(ang)) > 0.35 }); // 융합 조합책이 읽음
    // 꿰뚫음
    const hs = new Set();
    for (const t of alive(X)) {
      const tx = t.body.x - sx, ty = t.body.y - t.body.h / 2 - sy, along = tx * Math.cos(ang) + ty * Math.sin(ang), off = Math.abs(-tx * Math.sin(ang) + ty * Math.cos(ang));
      along > 0 && along < L && off < 8 + t.body.h / 2 && (hs.add(t), hit(X, t, P(X, B.bolt, { knock: 300, stagger: 0.8, arc: "heavy" }, c.dir)));
    }
    streak(X.sc, sx, sy, ex, ey, 0xe8dcc0, 2, 200);
    (p.body.vx -= c.dir * 160), X.fx.shake(3), X.snd("shoot", 0.8);
    if (hitW) {
      sparks(X.sc, ex, ey, 6), dust(X.sc, ex, ey, 4), X.snd("thud", 1.8);
      // 발판: 볼트가 박힌 자리에서 주인공 쪽으로 튀어나온 자루 (벽에 박힐 때만 — 바닥이면 그냥 박힌 볼트)
      const wallish = Math.abs(Math.cos(ang)) > 0.35;
      const g = FXL.g(X.sc).setDepth(9.8);
      const bx = ex, by = ey, back = -c.dir;
      g.fillStyle(0x1a1410, 1).fillRect(Math.min(bx, bx + back * 24) - 1, by - 2, 26, 4);
      g.fillStyle(0x8a6a42, 1).fillRect(Math.min(bx, bx + back * 22), by - 1, 22, 2);
      g.fillStyle(0xb89462, 1).fillRect(Math.min(bx, bx + back * 22), by - 1, 22, 1);
      g.fillStyle(0xa8443a, 1).fillRect(bx + back * 22 - (back < 0 ? 2 : 0), by - 2, 2, 4);
      const plat = wallish ? { x: bx + back * 11, y: by - 1, hw: 13, g } : null;
      plat && PLATS.push(plat);
      let life = B.platT;
      addItem(X, {
        tick(dt) { life -= dt; life < 0.6 && g.setAlpha(Math.max(0, life / 0.6)); return life > 0 && !!g.scene; },
        kill() { plat && PLATS.splice(PLATS.indexOf(plat), 1); g.destroy(); },
      });
    }
    c.done = !0;
  },
  move: () => !1,
  tick() {},
  pose: (F) => hitF(F, 3, 3),
};

// W13 차크람 · 벽에 튕기는 투척: 겨눈 쪽으로 던지면 벽 · 바닥에서 네 번 튕기며 지나는 적을 베고 손으로 돌아온다
S.W13 = {
  dur: 0.3,
  start(X, c, I) {
    const p = X.p, B = SB.W13, ang = X.W.aimAngle(I), sc = X.sc;
    c.dir = Math.cos(ang) >= 0 ? 1 : -1, p.facing = c.dir;
    const key = sc.textures.exists("w_bow") ? "w_bow" : "p_orb", img = sc.add.image(p.cx, p.body.y - 18, key).setDepth(21);
    let x = p.cx, y = p.body.y - 18, vx = Math.cos(ang) * 430, vy = Math.sin(ang) * 430, n = 0, back = !1, life = 2.4, hs = new Set();
    const ck = (c.ck = { x, y, n: 0, back: !1, alive: !0 }); // 융합 조합책이 따라감 (튕김 수 · 돌아옴)
    const trail = [], tg = FXL.g(sc).setDepth(20.9).setBlendMode(1);
    X.snd("swing", 1.5);
    c.done = !0;
    addItem(X, {
      tick(dt) {
        life -= dt;
        if (!img.scene || X.p.dead) return !1;
        img.rotation += dt * 26 * c.dir;
        if (back || n > B.bounces || life < 1.0) {
          back || ((back = !0), (hs = new Set()));
          const dx = X.p.cx - x, dy = X.p.body.y - 18 - y, L = Math.hypot(dx, dy);
          if (L < 14 || life <= 0) return L < 14 && (glint(X.sc, X.p.cx, X.p.body.y - 18, 1), X.snd("crit", 2.2)), !1;
          vx = (dx / L) * 520, vy = (dy / L) * 520;
          x += vx * dt, y += vy * dt;
        } else {
          for (let s = 0; s < 3; s++) {
            const nx = x + (vx * dt) / 3, ny = y + (vy * dt) / 3;
            if (solid(X, nx, y)) (vx = -vx), n++, sparks(X.sc, x, y, 4), X.snd("crit", 1.8), (hs = new Set());
            else x = nx;
            if (solid(X, x, ny)) (vy = -vy), n++, sparks(X.sc, x, y, 4), X.snd("crit", 1.8), (hs = new Set());
            else y = ny;
          }
        }
        img.setPosition(x, y);
        (ck.x = x), (ck.y = y), (ck.n = n), (ck.back = back), (ck.vx = vx), (ck.vy = vy);
        Math.random() < 0.5 && streak(X.sc, x - vx * 0.03, y - vy * 0.03, x, y, 0xd8d0c0, 1, 90);
        for (const t of alive(X)) {
          if (hs.has(t) || !(Math.abs(t.body.x - x) < t.body.w / 2 + 8 && y > t.body.y - t.body.h - 8 && y < t.body.y + 4)) continue;
          hs.add(t), hit(X, t, P(X, B.hit, { knock: 120, stagger: 0.4 }, Math.sign(vx) || 1)), sparks(X.sc, x, y, 4), X.fx.stop(0.03);
          SKF.slash(X.sc, x, y, 11, 0, Math.PI * 2, { w: 3, ry: 11, d: 0.16, sweep: 0.6 });
          // 적에 맞으면 튕김 하나 — 아직 안 벤 가장 가까운 적 쪽으로 꺾인다 (없으면 돌아온다)
          if (!back) {
            n++, X.snd("crit", 1.9);
            let nx = null, bd = 170;
            for (const o of alive(X)) { if (hs.has(o)) continue; const d = Math.hypot(o.body.x - x, o.body.y - o.body.h / 2 - y); d < bd && ((bd = d), (nx = o)); }
            const sp = Math.hypot(vx, vy) || 430;
            if (nx) { const a = Math.atan2(nx.body.y - nx.body.h / 2 - y, nx.body.x - x); (vx = Math.cos(a) * sp), (vy = Math.sin(a) * sp), streak(X.sc, x, y, x + Math.cos(a) * 18, y + Math.sin(a) * 18, 0xfff4dc, 1, 120); }
            else (back = !0), (hs = new Set([t])); // 더 벨 적이 없으면 곧장 손으로 돌아오며 다시 벤다
          }
        }
        // 도는 날의 고리 잔상
        trail.push([x, y]), trail.length > 6 && trail.shift();
        tg.clear();
        trail.forEach(([tx, ty], i) => { const k = (i + 1) / trail.length; tg.lineStyle(1, 0xe8e0d0, 0.15 + 0.35 * k).strokeCircle(tx, ty, 4 + 3 * k); });
        return !0;
      },
      kill() { img.destroy(); tg.destroy(); ck.alive = !1; },
      shift(T) { x -= T; trail.forEach((q) => (q[0] -= T)); },
    });
  },
  move: () => !1,
  tick() {},
  pose: (F) => hitF(F, 0, 3),
};

// W14 지팡이 · 마나 집중: 지팡이를 땅에 꽂아 룬 원을 새긴다. 원 안에 서 있으면 마법 재사용 대기가 3배로 빨리 줄고, 원 안의 적은 느려지며 맥박마다 다친다
S.W14 = {
  dur: 0.45,
  start(X, c) { c.ph = 0, X.snd("magic", 0.8); },
  move(X, c, dt) { const b = X.p.body; (b.vx *= 0.7), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
  tick(X, c) {
    if (c.ph === 0 && c.t > 0.25) {
      c.ph = 1;
      const p = X.p, B = SB.W14, x = p.cx + c.dir * 10, y = p.body.y, R = 62, g = FXL.g(X.sc).setDepth(9.6).setBlendMode(1);
      dust(X.sc, x, y, 6), X.fx.shake(2), X.snd("thud", 1.6);
      let t = 0, k = 0, gx = x;
      const rc = (c.circle = { x, y, R, alive: !0, k: 0 }); // 융합 조합책이 읽음 (맥박 수 k)
      addItem(X, {
        tick(dt) {
          t += dt;
          if (t > B.dur || !g.scene) return !1;
          const fade = Math.min(1, t / 0.3, (B.dur - t) / 0.4), a = t * 0.8;
          g.clear();
          g.lineStyle(1, 0xa878e0, 0.55 * fade).strokeEllipse(gx, y - 1, R * 2, R * 0.5);
          g.lineStyle(1, 0xf0dcff, 0.4 * fade).strokeEllipse(gx, y - 1, R * 1.6, R * 0.38);
          for (let i = 0; i < 12; i++) {
            const aa = a + (i / 12) * Math.PI * 2, rx = Math.cos(aa) * R * 0.9, ry = Math.sin(aa) * R * 0.23;
            g.fillStyle(i % 3 ? 0xa878e0 : 0xf0dcff, 0.8 * fade).fillRect(gx + rx - 1, y - 1 + ry - (i % 2), 2, 2 + (i % 2));
          }
          Math.random() < 0.3 && VFX.puff(X.sc, "wisp", "dark", gx + rnd(-R, R) * 0.8, y - 2, 1);
          const pl = X.p, inside = Math.abs(pl.cx - gx) < R && Math.abs(pl.body.y - y) < 24;
          if (inside && pl.skills?.cds) for (let i = 0; i < pl.skills.cds.length; i++) pl.skills.cds[i] = Math.max(0, pl.skills.cds[i] - dt * B.cdBoost);
          if (t > (k + 0.5) * (B.dur / B.pulses) && k < B.pulses) {
            k++;
            for (const e of alive(X)) Math.abs(e.body.x - gx) < R && Math.abs(e.body.y - y) < 30 && hit(X, e, { ...P(X, B.pulse, { knock: 0, stagger: 0.15 }), status: { type: "chill", chance: 1, dur: 1.2, power: 0.4 } });
            VFX.ring(X.sc, gx, y - 2, R * 0.9, 0xa878e0, 420);
          }
          (rc.x = gx), (rc.k = k);
          return !0;
        },
        kill() { g.destroy(); rc.alive = !1; },
        shift(T) { gx -= T; },
      });
      c.done = !0;
    }
  },
  pose: (F, c) => (c.t < 0.15 ? F.special[0] : F.special[1]),
};

// W15 마도서 · 책장 폭풍: 책이 펼쳐지며 책장이 뜯겨 몸 둘레를 돈다(닿으면 벰) → 겨눈 쪽으로 부채꼴로 쏟아져 가까운 적을 쫓아 벤다
S.W15 = {
  dur: 0.6,
  start(X, c, I) {
    const p = X.p, B = SB.W15, sc = X.sc, ang0 = X.W.aimAngle(I), key = pageTex(sc);
    c.dir = Math.cos(ang0) >= 0 ? 1 : -1, p.facing = c.dir;
    if (p.skills?.cds) for (let i = 0; i < p.skills.cds.length; i++) p.skills.cds[i] = Math.max(0, p.skills.cds[i] - B.cdCut);
    VFX.flash(sc, p.cx + c.dir * 10, p.body.y - 22, 16, 0x6ab0d8, 300), X.snd("magic", 1.3);
    SKF.glint(sc, { x: p.cx + c.dir * 10, y: p.body.y - 24 }, { pal: "arcane", s: 1.4 });
    const orbit = new Set(), N = B.pages;
    for (let i = 0; i < N; i++) {
      const th0 = (i / N) * Math.PI * 2, img = sc.add.image(p.cx + c.dir * 10, p.body.y - 22, key).setDepth(21).setScale(0.2);
      let x = img.x, y = img.y, t = 0, vx = 0, vy = 0, launched = !1, lx = x, ly = y;
      const hs = new Set(), ph = rnd(0, 6), pg = { x, y, alive: !0, hs }, go = 0.36 + i * 0.035, spread = (i - (N - 1) / 2) * 0.16;
      (c.pages ??= []).push(pg); // 융합 조합책이 따라감
      addItem(X, {
        tick(dt) {
          t += dt;
          if (t > 1.5 || !img.scene) return !1;
          const P0 = X.p, cx = P0.cx, cy = P0.body.y - 20;
          if (t < go) {
            // 뜯겨 나와 몸 둘레를 돈다 (반지름이 커지며 · 앞쪽이 몸 앞)
            const u = Math.min(1, t / 0.18), R = 8 + 20 * u, q = th0 + t * 13 * c.dir;
            (x = cx + Math.cos(q) * R), (y = cy + Math.sin(q) * R * 0.5 - 2);
            img.setScale(0.2 + 0.8 * u).setRotation(q + Math.PI / 2).setDepth(Math.sin(q) < 0 ? 19.5 : 21);
            for (const e of alive(X)) !orbit.has(e) && Math.abs(e.body.x - x) < e.body.w / 2 + 4 && y > e.body.y - e.body.h - 4 && y < e.body.y + 2 && (orbit.add(e), hit(X, e, P(X, B.page * 0.5, { knock: 40, stagger: 0.2 }, Math.sign(e.body.x - cx) || 1)), VFX.puff(X.sc, "star", "ice", x, y, 2));
          } else {
            if (!launched) {
              launched = !0, img.setDepth(21);
              const a = ang0 + spread;
              (vx = Math.cos(a) * 380), (vy = Math.sin(a) * 380);
              i % 2 || X.snd("swing_quick", 1.6 + i * 0.05);
            }
            // 가까운 적을 쫓아 살짝 꺾인다
            let tg = null, bd = 150;
            for (const e of alive(X)) { if (hs.has(e)) continue; const d = Math.hypot(e.body.x - x, e.body.y - e.body.h / 2 - y); d < bd && (e.body.x - x) * vx >= 0 && ((bd = d), (tg = e)); }
            if (tg) {
              const want = Math.atan2(tg.body.y - tg.body.h / 2 - y, tg.body.x - x), cur = Math.atan2(vy, vx), da = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)), na = cur + Math.max(-5 * dt, Math.min(5 * dt, da)), sp = Math.hypot(vx, vy);
              (vx = Math.cos(na) * sp), (vy = Math.sin(na) * sp);
            }
            (x += vx * dt), (y += vy * dt + Math.sin(t * 18 + ph) * 0.8);
            img.setRotation(Math.atan2(vy, vx) + Math.sin(t * 20 + ph) * 0.5).setAlpha(t > 1.3 ? (1.5 - t) / 0.2 : 1);
            if (solid(X, x, y)) return VFX.puff(X.sc, "star", "ice", x, y, 3), !1;
            for (const e of alive(X)) !hs.has(e) && Math.abs(e.body.x - x) < e.body.w / 2 + 5 && y > e.body.y - e.body.h - 4 && y < e.body.y + 2 && (hs.add(e), hit(X, e, P(X, B.page, { knock: 60, stagger: 0.25 }, c.dir)), VFX.puff(X.sc, "star", "ice", x, y, 3), SKF.glint(X.sc, { x, y }, { pal: "arcane", s: 0.8 }));
          }
          img.setPosition(x, y), (pg.x = x), (pg.y = y);
          // 지나간 자리: 파란 글자 부스러기
          Math.hypot(x - lx, y - ly) > 5 && (streak(X.sc, lx, ly, x, y, 0x8cc8f0, 1, 120), (lx = x), (ly = y));
          return !0;
        },
        kill() { img.destroy(); pg.alive = !1; },
        shift(T) { x -= T; lx -= T; },
      });
    }
  },
  move(X, c, dt) { const b = X.p.body; (b.vx *= 0.8), (b.vy = Math.min(400, b.vy + 1500 * dt)); return !0; },
  tick(X, c) { c.t > 0.5 && (c.done = !0); },
  pose: (F, c) => F.special[c.t < 0.34 ? 1 : 0] ?? F.special[1],
};

// W16 사슬낫 · 사슬 던지기: 겨눈 쪽으로 낫을 던진다. 가벼운 적은 끌어오고, 무거운 적 · 벽이면 내가 그리로 끌려가 걷어찬다
S.W16 = {
  dur: 1.4,
  start(X, c, I) {
    const p = X.p, B = SB.W16, ang = X.W.aimAngle(I), sx = p.cx, sy = p.body.y - 22;
    c.dir = Math.cos(ang) >= 0 ? 1 : -1, p.facing = c.dir, c.ph = 0, c.g = FXL.g(X.sc).setDepth(20.6);
    let tgt = null, td = B.reach;
    for (const t of alive(X)) {
      const tx = t.body.x - sx, ty = t.body.y - t.body.h / 2 - sy, along = tx * Math.cos(ang) + ty * Math.sin(ang), off = Math.abs(-tx * Math.sin(ang) + ty * Math.cos(ang));
      along > 0 && along < td && off < 10 + t.body.h / 2 && ((td = along), (tgt = t));
    }
    const wall = ray(X, sx, sy, ang, B.reach);
    if (tgt && (!wall || wall.d > td)) (c.kind = isLight(X, tgt) ? "pull" : "zip"), (c.tgt = tgt);
    else if (wall) (c.kind = "wall"), (c.ex = wall.x), (c.ey = wall.y);
    else (c.kind = "miss"), (c.ex = sx + Math.cos(ang) * B.reach), (c.ey = sy + Math.sin(ang) * B.reach);
    X.snd("swing", 1.2);
  },
  move(X, c, dt) {
    const b = X.p.body;
    if (c.ph === 1 && (c.kind === "zip" || c.kind === "wall")) {
      const tx = c.kind === "zip" ? c.tgt.body.x - c.dir * (c.tgt.body.w / 2 + 8) : c.ex, ty = c.kind === "zip" ? c.tgt.body.y : c.ey + 20;
      const dx = tx - X.p.cx, dy = ty - b.y, L = Math.hypot(dx, dy) || 1;
      (b.vx = (dx / L) * 600), (b.vy = (dy / L) * 600);
      return !0;
    }
    (b.vx *= 0.8), (b.vy = Math.min(400, b.vy + 1500 * dt));
    return !0;
  },
  tick(X, c) {
    const p = X.p, b = p.body, sc = X.sc, B = SB.W16, hx = p.cx + c.dir * 4, hy = b.y - 20;
    const T = c.tgt && !c.tgt.dead ? c.tgt : null;
    const gx = T ? T.body.x : c.ex, gy = T ? T.body.y - T.body.h / 2 : c.ey;
    const u = Math.min(1, c.t / 0.14), sx = hx + (gx - hx) * u, sy = hy + (gy - hy) * u;
    // 낫이 돌며 날아가 박히고, 사슬이 손에서 낫까지 이어진다 (flexwpn은 손에 든 낫 · 사슬을 그리지 않음)
    c.chain = !0, (c.thrown = c.ph < 2);
    if (c.ph < 2) {
      ropeLine(c.g, hx, hy, sx, sy, c.ph === 0 ? u : 1, "chain");
      const ws = X.W.ws;
      c.img ??= sc.add.image(sx, sy, ws.texture.key).setOrigin(0.5, 0.5).setDepth(20.7);
      c.img.setPosition(R(sx), R(sy)).setRotation(c.ph === 0 ? c.t * 30 * c.dir : Math.atan2(sy - hy, sx - hx) + (c.dir > 0 ? 0.6 : -0.6)).setFlipY(c.dir < 0);
    } else c.img && (c.img.destroy(), (c.img = null));
    if (c.ph === 0 && u >= 1) {
      c.ph = 1, c.t1 = c.t;
      sparks(sc, gx, gy, 4), X.snd("crit", 1.5);
      if (T) hit(X, T, P(X, B.chain, { knock: 0, stagger: 1.0 }));
      c.kind === "miss" && (c.done = !0);
    }
    if (c.ph === 1) {
      p.iframes = Math.max(p.iframes, 0.08);
      if (c.kind === "pull" && T) {
        const k = Math.min(1, (c.t - c.t1) / 0.22), tx = p.cx + c.dir * 20;
        T.body.x += (tx - T.body.x) * k * 0.5, T.body.vx = 0, T.body.vy = Math.min(T.body.vy, 0);
        k >= 1 && (c.ph = 2);
      } else if (c.kind === "zip" || c.kind === "wall") {
        const close = T ? Math.abs(T.body.x - p.cx) < T.body.w / 2 + 14 : Math.hypot(c.ex - p.cx, c.ey + 20 - b.y) < 16;
        (close || c.t - c.t1 > 0.5 || b.hitWall) && (c.ph = 2, c.kind === "wall" && (b.vy = -240));
      } else c.ph = 2;
      if (c.ph === 2) {
        c.t2 = c.t, c.g.clear();
        if (T && !T.dead) {
          hit(X, T, P(X, B.kick, { knock: 300, stagger: 0.8, arc: "heavy" }, c.dir), { knockUp: 200 });
          X.fx.anim("fx_punch", T.body.x, T.body.y - T.body.h / 2, { scale: 1.4 }), dust(sc, T.body.x, T.body.y - 6, 5), X.fx.shake(3), X.fx.stop(0.05), X.snd("thud", 1.3);
        }
      }
    }
    c.ph === 2 && c.t - c.t2 > 0.2 && (c.done = !0);
  },
  end(X, c) { c.g?.destroy(), c.img?.destroy(); },
  // heroatk2.js KUSARI 특수 장: 0 던짐 · 1 끌어당김 · 2 걷어차기 · 3 끌려 날아감 · 4 착지
  pose: (F, c) => spF(F, c.ph === 0 ? 0 : c.ph === 1 ? (c.kind === "pull" ? 1 : 3) : c.t - c.t2 < 0.16 ? 2 : 4),
};

// 이 무기의 특수 (없으면 null → 옛 특수)
// 5단계 융합 무기는 바탕 특수를 혼이 바꾼 것 (fusion/run.js fzSpecial)
// 무기+무기 융합 형태(formsp.js)는 그림 F_키로 제 특수를 가진다
Object.assign(S, formSpecials({ P, hit, alive, isLight, groundY, spF, sparks, dust, crackFx, arcFx, SB, VFX, streak, glint, addItem, solid }));
// 2차 융합(무기+무기 형태 + 마법)의 그림 이름은 "F_재료+재료~속성" → 형태 특수(formsp.js S["F_재료+재료"])를 찾을 땐 "~속성"을 뗀다
//   (12/14: 떼지 않아 재료 바탕 특수로 떨어지던 것) · 마법은 그 위에 얹는다 (fusion/wwm.js)
export const get = (def) => wwmSpecial(def, fzSpecial(def, S[artOf(def)] ?? S[artKey(def)] ?? S[baseArtOf(def)] ?? null));
