// 죽음 (품질 계획 ② 2-3): 재질마다 쓰러지는 모양, 마지막 타가 속성이면 그 속성의 죽음
//   재질: 살 = 무너져 쓰러짐 · 갑옷 = 쓰러지며 갑옷 조각이 흩어짐 · 돌 = 금이 가고 갈라져 무너짐 · 뼈 = 주저앉으며 뼈가 흩어짐
//         점액 = 터지고 흘러내림 · 식물 = 시들어 부러짐 · 껍질 = 뒤집혀 굳음 · 혼 = 빨려 들어가 꺼짐
//   속성: 불 = 재로 · 얼음 = 얼어 깨짐 · 번개 = 검게 타 떨림 · 독 = 녹음 · 어둠 = 그림자로 가라앉음 · 빛 = 빛 기둥으로 흩어짐
//   몸은 죽는 순간의 그림을 복사(주검)해 움직인다. 길이 0.5~0.9초, 조각은 지형에 튕기고 4초 안에 사라진다 (hitfeel.js 조각 120 상한)
//   멈춤 중에 죽으면 멈춤이 끝난 뒤 시작
import { spawnBits, groundMark, MB } from "./hitfeel.js";
import { matOf } from "./materials.js";
import { CORPSE } from "./balance.js";

const EL_DEATH = { fire: 1, ice: 1, lightning: 1, poison: 1, dark: 1, light: 1 };
const rnd = (a, b) => a + Math.random() * (b - a);

function st(sc) {
  if (sc.__death && sc.__death.sc === sc) return sc.__death;
  const S = (sc.__death = { sc, list: [] });
  sc.events.on("postupdate", () => tick(S));
  sc.events.once("shutdown", () => { for (const c of S.list) c.kill(); S.list = []; sc.__death = null; });
  return S;
}
const solid = (sc, x, y) => !!sc.collider?.solidAtPx?.(x, y);

// 주검 하나: 그림 복사 + 상태값 P(각도 · 크기 · 투명 · 아래로 · 떨림 · 색) → 매 장면 그림에 옮긴다
function corpse(sc, spr) {
  const img = sc.add.image(spr.x, spr.y, spr.texture.key, spr.frame.name)
    .setOrigin(spr.originX, spr.originY).setScale(spr.scaleX, spr.scaleY).setFlipX(spr.flipX).setDepth(spr.depth).setAngle(spr.angle);
  return img;
}

// 적 하나의 죽음 시작 — true면 옛 하얀 납작 사라짐을 쓰지 않는다
export function start(sc, e) {
  const spr = e.sprite;
  if (!spr || !spr.active || !spr.visible || !spr.frame) return !1;
  const S = st(sc), el = EL_DEATH[e._lastEl] ? e._lastEl : null, mat = matOf(e);
  const dir = e._lastDir || (e.facing ? -e.facing : 1);
  const img = corpse(sc, spr);
  // 몸 색을 그대로 (정예 색 행렬 · 개체 tint)
  try {
    const src = e.eliteHue != null && spr.postFX?.list?.find((f) => f.getData);
    if (src && img.postFX) img.postFX.addColorMatrix().set(src.getData());
    else spr.isTinted && img.setTint(spr.tintTopLeft);
  } catch {}
  const fw = spr.frame.width, fh = spr.frame.height, sx = spr.scaleX, sy = spr.scaleY;
  const C = {
    img, x: spr.x, y: spr.y, vy: Math.min(0, e.body.vy ?? 0) * 0.5, vx: (e.body.vx ?? 0) * 0.3, ground: !!e.body.onGround, w: fw * Math.abs(sx), h: fh * Math.abs(sy),
    P: { a: spr.angle, sx, sy, al: 1, dy: 0, jx: 0 }, t: -(sc.fx?.hitstop > 0 ? sc.fx.hitstop : 0), dur: 0.8, dir, mat, el, ev: [], parts: [],
    kill() { img.destroy(); for (const p of this.parts) p.o.destroy(); },
  };
  C.cx = () => C.x + C.P.jx, C.cy = () => C.y - C.h / 2;
  // 2026-12-11: 재질 · 속성별 쓰러짐 대신 전리품처럼 툭 떨어져 한 번 튀고 놓였다가 사라진다
  void EL, void MAT, void el, void mat;
  drop(sc, C);
  S.list.push(C);
  spr.setVisible(!1);
  return !0;
}

// 시체 (12/11, 펠월드식): 맞은 쪽으로 튕겨 날아가 구르며 넘어지고, 비탈을 따라 구르고, 벽에 튀고, 주인공이 밀면 밀린다.
//   그림의 실제 칠한 범위(bbox)를 기준으로 가운데를 돌린다. 남는 시간 · 동시에 남는 수 · 힘은 balance.js CORPSE
const BOX = new Map();
function boxOf(img) {
  const f = img.frame, k = img.texture.key + ":" + f.name;
  if (BOX.has(k)) return BOX.get(k);
  let r = { x: 0, y: 0, w: f.cutWidth, h: f.cutHeight };
  try {
    const c = document.createElement("canvas");
    c.width = f.cutWidth, c.height = f.cutHeight;
    const g = c.getContext("2d");
    g.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) (x < x0 && (x0 = x)), (x > x1 && (x1 = x)), (y < y0 && (y0 = y)), (y > y1 && (y1 = y));
    x1 >= 0 && (r = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  } catch {}
  BOX.set(k, r);
  return r;
}
function drop(sc, C) {
  const K = CORPSE, img = C.img, bb = boxOf(img), fw = img.frame.cutWidth, fh = img.frame.cutHeight;
  const sx = Math.abs(img.scaleX), sy = Math.abs(img.scaleY), flip = img.flipX;
  // 그림의 칠한 범위 가운데를 돌리는 축으로
  const ox = (flip ? fw - (bb.x + bb.w / 2) : bb.x + bb.w / 2) / fw, oy = (bb.y + bb.h / 2) / fh;
  const wx = img.x + (ox - img.originX) * fw * sx, wy = img.y + (oy - img.originY) * fh * sy;
  img.setOrigin(ox, oy);
  C.x = wx, C.y = wy;
  const hw = (bb.w * sx) / 2, hh = (bb.h * sy) / 2;
  C.noFall = !0, C.dur = 1e9, C.corpse = !0, C.born = sc.time.now;
  const dir = C.dir || 1, big = Math.min(1.6, Math.max(0.6, 24 / Math.max(12, hh)));
  let vx = dir * (K.kick[0] + Math.random() * (K.kick[1] - K.kick[0])) * big + (C.vx ?? 0) * 0.4;
  let vy = -(K.pop[0] + Math.random() * (K.pop[1] - K.pop[0])) * big + Math.min(0, C.vy ?? 0) * 0.3;
  let w = dir * (K.spin[0] + Math.random() * (K.spin[1] - K.spin[0])) * big; // 도는 빠르기 (도/초)
  let ground = !1, fade = -1;
  const ext = (a) => { const r = (a * Math.PI) / 180; return Math.abs(hw * Math.sin(r)) + Math.abs(hh * Math.cos(r)); }; // 지금 각도에서 가운데 → 아래 끝
  const wid = (a) => { const r = (a * Math.PI) / 180; return Math.abs(hw * Math.cos(r)) + Math.abs(hh * Math.sin(r)); };
  const floorAt = (x, y0) => { for (let y = Math.floor(y0 - 6); y < y0 + 40; y++) if (solid(sc, x, y)) return y; return null; };
  C.push = (dvx) => ((vx += dvx), ground && Math.abs(dvx) > 30 && ((vy = -Math.min(140, Math.abs(dvx) * 0.5)), (ground = !1), (w += Math.sign(dvx) * 120)));
  C.startFade = () => fade < 0 && (fade = C.t);
  C.upd = (t, dt) => {
    const P = C.P;
    vy = Math.min(K.maxFall, vy + K.g * dt);
    // 가로: 벽이면 튕김
    const half = wid(P.a);
    const nx = C.x + vx * dt;
    if (solid(sc, nx + Math.sign(vx) * half, C.y)) (vx = -vx * K.wall), (w = -w * 0.6);
    else C.x = nx;
    // 세로: 바닥에 닿으면 튀거나 내려앉음
    const e0 = ext(P.a), ny = C.y + vy * dt;
    if (vy >= 0 && solid(sc, C.x, ny + e0)) {
      let y = Math.floor(C.y + e0);
      while (!solid(sc, C.x, y + 1) && y < ny + e0 + 2) y++;
      while (solid(sc, C.x, y) && y > C.y - 30) y--;
      C.y = y - e0;
      if (vy > K.bounceMin) (vy = -vy * K.bounce), (vx *= 0.8), (w = w * 0.7 + vx * 1.2), (ground = !1);
      else (vy = 0), (ground = !0);
    } else if (vy < 0 && solid(sc, C.x, ny - e0)) vy = 0;
    else (C.y = ny), vy > 30 && (ground = !1);
    if (ground) {
      // 비탈: 양쪽 바닥 높이 차이만큼 아래로 굴러감
      const gl = floorAt(C.x - 6, C.y + e0), gr = floorAt(C.x + 6, C.y + e0);
      gl != null && gr != null && (vx += ((gr - gl) / 12) * K.slope * dt);
      gl == null && gr == null && (ground = !1);
      vx *= Math.max(0, 1 - K.fric * dt);
      // 구름: 가로로 움직이면 그만큼 돈다 · 멈추면 가까운 눕는 각(옆으로 누움)으로
      w += ((vx / Math.max(6, e0)) * 57 - w) * Math.min(1, dt * 6);
      if (Math.abs(vx) < 8) {
        const lie = Math.round((P.a - 180) / 360) * 360 + 180; // 옆에서 본 그림: 배를 위로 뒤집혀 누움(180°) 중 가까운 쪽
        P.a += (lie - P.a) * Math.min(1, dt * 4), (w *= 0.8);
      }
    } else w *= Math.max(0, 1 - dt * 0.3);
    P.a += w * dt;
    // 주인공이 걸어 밀면 밀린다
    const p = sc.player;
    if (p && !p.dead && Math.abs(p.cx - C.x) < half + 6 && Math.abs(p.body.y - p.body.h / 2 - C.y) < e0 + p.body.h / 2) {
      const dv = (p.body.vx ?? 0) * K.pushK;
      Math.abs(dv) > 4 && Math.sign(dv) === Math.sign(C.x - p.cx || dv) && (vx += dv * dt * 8, ground && (w += dv * 0.4));
    }
    // 남는 시간이 지나거나 너무 많으면 옅어져 사라짐
    (t > K.life) && C.startFade();
    fade >= 0 && ((P.al = 1 - seg(t, fade, fade + K.fadeT)), t > fade + K.fadeT && (C.dur = 0));
    // 구멍으로 한참 떨어지면 끝
    !ground && t > 4 && C.startFade();
  };
  // 동시에 남는 시체 수 상한: 오래된 것부터 옅게
  const S = sc.__death, alive = S ? S.list.filter((q) => q.corpse) : [];
  if (alive.length >= K.max) alive.slice(0, alive.length - K.max + 1).forEach((q) => q.startFade?.());
}
// 주인공 공격 · 폭발이 시체를 친다 (hits.js 등에서 부를 수 있게): x 근처 r 안의 시체를 dir 쪽으로
export function kickCorpses(sc, x, y, r, dir, power = 1) {
  for (const C of sc.__death?.list ?? []) if (C.corpse && C.push && Math.abs(C.x - x) < r && Math.abs(C.y - y) < r) C.push(dir * CORPSE.hitKick * power);
}
// 무기 휘두름 판정 사각형 (weaponset hitRect): 한 휘두름에 시체마다 한 번 (set으로 표시)
export function kickCorpsesRect(sc, x, y, w, h, px, set) {
  const seen = set ? (set._fzCorpse ??= new Set()) : null; // 무기 판정 목록(적만 든다)과 따로 — 시체를 넣으면 특수가 적으로 읽다 터졌다
  for (const C of sc.__death?.list ?? []) {
    if (!C.corpse || !C.push || seen?.has(C) || C.x < x || C.x > x + w || C.y < y - 8 || C.y > y + h + 8) continue;
    seen?.add(C);
    C.push((C.x < px ? -1 : 1) * CORPSE.hitKick);
  }
}

// 시간표: at(초)에 fn 한 번
const at = (C, t, fn) => C.ev.push({ t, fn });
// 0→1 구간 값
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const easeIn = (u) => u * u, easeOut = (u) => 1 - (1 - u) * (1 - u);

function tick(S) {
  const sc = S.sc, dt = sc.fx?.hitstop > 0 ? 0 : Math.min(0.05, sc.game.loop.delta / 1000) * (sc.timeScale ?? 1);
  S.list = S.list.filter((C) => {
    C.t += dt;
    if (C.t < 0) return !0;
    // 공중에서 죽으면 떨어진다 (땅에 닿을 때까지)
    if (!C.ground && !C.noFall) {
      C.vy += 900 * dt, C.y += C.vy * dt, C.x += C.vx * dt;
      if (solid(sc, C.x, C.y) || C.t > 1.2) { while (solid(sc, C.x, C.y - 1) && C.vy > 0) C.y -= 1; (C.ground = !0), (C.vy = 0); C.onLand?.(); }
    }
    for (const E of C.ev) !E.done && C.t >= E.t && ((E.done = !0), E.fn());
    C.upd?.(C.t, dt);
    const P = C.P;
    C.img.active && C.img.setPosition(Math.round(C.x + P.jx), Math.round(C.y + P.dy)).setAngle(P.a).setScale(P.sx, P.sy).setAlpha(Math.max(0, P.al));
    // 조각 (돌 · 얼음이 갈라질 때 몸 그림 띠)
    for (const p of C.parts) {
      p.vy += 820 * dt, p.x += p.vx * dt, p.y += p.vy * dt, (p.a += p.va * dt);
      if (p.vy > 0 && solid(sc, p.x, p.y)) (p.y -= p.vy * dt), (p.vy *= -0.3), (p.vx *= 0.6), (p.va *= 0.5);
      p.life -= dt;
      p.o.setPosition(Math.round(p.x), Math.round(p.y)).setAngle(p.a).setAlpha(Math.max(0, Math.min(1, p.life / 0.4)));
    }
    if (C.t > C.dur && C.parts.every((p) => p.life <= 0)) return C.kill(), !1;
    return !0;
  });
}
export function shift(sc, T) {
  const S = sc.__death;
  if (!S) return;
  for (const C of S.list) { C.x -= T; for (const p of C.parts) p.x -= T; }
}

// 몸 그림을 가로 띠 n개로 갈라 조각으로 (돌 · 얼음)
function split(sc, C, n, tint) {
  const img = C.img, fw = img.frame.width, fh = img.frame.height;
  for (let i = 0; i < n; i++) {
    const o = sc.add.image(img.x, img.y, img.texture.key, img.frame.name).setOrigin(img.originX, img.originY).setScale(img.scaleX, img.scaleY).setFlipX(img.flipX).setDepth(img.depth);
    const y0 = Math.floor((fh * i) / n), y1 = Math.floor((fh * (i + 1)) / n);
    o.setCrop(0, y0, fw, y1 - y0);
    tint != null && o.setTint(tint);
    C.parts.push({ o, x: C.x, y: C.y, vx: C.dir * rnd(10, 60) + rnd(-25, 25), vy: -rnd(40, 140) * (1 - i / n), a: 0, va: rnd(-120, 120), life: rnd(0.7, 1.1) });
  }
  img.setVisible(!1);
}
const bitsBody = (sc, C, D, n, up = -Math.PI / 2, fan = 1.4, extra = {}) => spawnBits(sc, C.x, C.y - 2, up, fan, D, n, { box: [C.w * 0.7, C.h * 0.8], ...extra });

// ── 재질 죽음 ──
const fall = (C, a0 = 0.05, a1 = 0.42, deg = 84) => (t) => { const u = easeIn(seg(t, a0, a1)); C.P.a = C.dir * deg * u; C.P.dy = 1.5 * u; };
const fadeOut = (C, t0, t1) => (t) => t >= t0 && (C.P.al = 1 - seg(t, t0, t1));
const both = (...f) => (t, dt) => f.forEach((g) => g(t, dt));
const MAT = {
  flesh(sc, C) {
    C.dur = 0.9;
    C.upd = both(fall(C), fadeOut(C, 0.6, 0.9), (t) => t > 0.42 && (C.img.setTint(0xb8a8a8)));
    at(C, 0.42, () => { spawnBits(sc, C.x + C.dir * C.h * 0.5, C.y - 2, -Math.PI / 2, 1.2, { cols: [0x8a8478, 0x6a665e], sp: [20, 50], g: 300, life: [0.3, 0.5], wh: [[1, 1]] }, 4); groundMark(sc, C.x + C.dir * C.h * 0.4, C.y, MB.flesh.mark); });
  },
  armor(sc, C) {
    MAT.flesh(sc, C);
    at(C, 0.02, () => { bitsBody(sc, C, MB.armor, 8, -Math.PI / 2, 1.3); spawnBits(sc, C.x, C.y - C.h / 2, -Math.PI / 2, 1.5, MB.armor.sparks, 8, { spark: 1 }); });
    at(C, 0.42, () => groundMark(sc, C.x + C.dir * C.h * 0.5, C.y, MB.armor.mark));
  },
  stone(sc, C) {
    C.dur = 0.7;
    // 금이 감 (0~0.18초) → 띠 셋으로 갈라져 무너짐
    let g;
    at(C, 0, () => {
      g = sc.add.graphics().setDepth(C.img.depth + 0.1);
      let x = C.x + rnd(-2, 2), y = C.y - C.h * 0.9;
      g.lineStyle(1, 0x1a1612, 0.9).beginPath().moveTo(x, y);
      while (y < C.y - 2) (x += rnd(-3, 3)), (y += rnd(3, 6)), g.lineTo(x, Math.min(y, C.y - 2));
      g.strokePath();
      g.lineStyle(1, 0x1a1612, 0.8).lineBetween(C.x - C.w * 0.3, C.y - C.h * 0.55, C.x + C.w * 0.3, C.y - C.h * 0.6);
    });
    C.upd = (t) => (C.P.jx = t < 0.18 ? ((Math.floor(t * 60) & 1) ? 1 : -1) * 0.5 : 0);
    at(C, 0.18, () => { g?.destroy(); split(sc, C, 3, 0xc8c0b0); bitsBody(sc, C, MB.stone, 10); spawnBits(sc, C.x, C.y - 4, -Math.PI / 2, 1.5, { cols: [0xa8a294, 0x8a8478], sp: [10, 30], g: -20, drag: 2, life: [0.4, 0.7], wh: [[2, 2], [3, 3]] }, 5); });
  },
  bone(sc, C) {
    C.dur = 0.7;
    C.upd = both((t) => { const u = easeIn(seg(t, 0.05, 0.4)); C.P.sy = C.P0sy * (1 - 0.85 * u); C.P.sx = C.P0sx * (1 + 0.25 * u); }, fadeOut(C, 0.4, 0.7));
    C.P0sx = C.P.sx, C.P0sy = C.P.sy;
    at(C, 0.12, () => bitsBody(sc, C, MB.bone, 9, -Math.PI / 2, 1.5));
  },
  slime(sc, C) {
    C.dur = 0.5;
    C.P0sx = C.P.sx, C.P0sy = C.P.sy;
    C.upd = (t) => { const u = easeOut(seg(t, 0, 0.14)); C.P.sx = C.P0sx * (1 + 0.5 * u); C.P.sy = C.P0sy * (1 - 0.55 * u); t > 0.14 && (C.P.al = 1 - seg(t, 0.14, 0.3)); };
    at(C, 0.14, () => { bitsBody(sc, C, MB.slime, 12, -Math.PI / 2, 1.5); groundMark(sc, C.x, C.y, { ...MB.slime.mark, w: 14 }); });
  },
  plant(sc, C) {
    C.dur = 0.9;
    C.upd = both((t) => { const u1 = easeOut(seg(t, 0, 0.35)), u2 = easeIn(seg(t, 0.4, 0.58)); C.P.a = C.dir * (18 * u1 + 70 * u2); }, fadeOut(C, 0.65, 0.9));
    at(C, 0.05, () => C.img.setTint(0x9a8a5a));
    at(C, 0.4, () => { C.img.setTint(0x7a6a44); bitsBody(sc, C, MB.plant, 8); });
  },
  shell(sc, C) {
    C.dur = 0.9;
    // 튀어 올라 뒤집혀 떨어지고 굳는다
    C.upd = both((t) => { const u = seg(t, 0, 0.3); C.P.dy = -10 * Math.sin(Math.PI * u); t > 0.15 && !C.img.flipY && C.img.setFlipY(!0); }, fadeOut(C, 0.65, 0.9));
    at(C, 0.3, () => { C.img.setTint(0x8a8a7a); bitsBody(sc, C, MB.shell, 5); groundMark(sc, C.x, C.y, MB.shell.mark); });
  },
  spirit(sc, C) {
    C.dur = 0.5;
    C.P0sx = C.P.sx, C.P0sy = C.P.sy;
    C.noFall = !0;
    C.img.setTintFill(0xe8f4ff);
    C.upd = (t) => { const u = easeIn(seg(t, 0, 0.45)); C.P.sx = C.P0sx * (1 - u); C.P.sy = C.P0sy * (1 - u * 0.6); C.P.dy = -C.h * 0.4 * u; C.P.al = 1 - u * 0.5; };
    at(C, 0.02, () => bitsBody(sc, C, MB.spirit, 10, -Math.PI / 2, 1.2));
  },
};

// ── 속성 죽음 ──
const EL = {
  fire(sc, C) { // 재로: 검게 그을리고 위에서부터 부스러져 재가 날린다
    C.dur = 0.85;
    C.img.setTint(0x2a2420);
    C.P0sy = C.P.sy;
    C.upd = (t) => { const u = seg(t, 0.15, 0.8); C.P.al = 1 - u; C.P.sy = C.P0sy * (1 - 0.25 * u); };
    const ash = { cols: [0x5a5450, 0x8a847c, 0x3a3632], sp: [8, 30], g: -30, drag: 1.4, life: [0.8, 1.5], wh: [[1, 1], [2, 1]] };
    at(C, 0.02, () => bitsBody(sc, C, ash, 10));
    at(C, 0.35, () => (bitsBody(sc, C, ash, 10), bitsBody(sc, C, { cols: [0xffb050, 0xff7a30], sp: [20, 60], g: -60, life: [0.3, 0.6], wh: [[1, 1]] }, 5, -Math.PI / 2, 0.8, { spark: 1 })));
  },
  ice(sc, C) { // 얼어 깨짐: 푸르게 굳어 잠시 멈췄다가 조각나 흩어짐
    C.dur = 0.6;
    C.img.setTint(0x9fd8ff);
    C.noFall = C.ground;
    at(C, 0.28, () => { split(sc, C, 4, 0xbfe8ff); bitsBody(sc, C, { cols: [0xd8f4ff, 0x90c8f0, 0x6ab0d8], sp: [60, 150], g: 700, life: [0.5, 1.2], wh: [[2, 1], [1, 2], [2, 2]], bounce: 0.4, rot: 1 }, 12, -Math.PI / 2, 1.5); });
  },
  lightning(sc, C) { // 검게 타 떨림 → 쓰러짐
    C.dur = 0.8;
    C.img.setTint(0x262626);
    const f = fall(C, 0.42, 0.62, 84);
    C.upd = both((t) => (C.P.jx = t < 0.42 ? ((Math.floor(t * 40) & 1) ? 1 : -1) : 0), f, fadeOut(C, 0.62, 0.8));
    const sp = { cols: [0xfff070, 0xffffff], sp: [40, 110], g: 0, life: [0.06, 0.14], wh: [[1, 1]] };
    for (const t of [0.02, 0.14, 0.27]) at(C, t, () => bitsBody(sc, C, sp, 3, 0, Math.PI, { spark: 1 }));
    at(C, 0.1, () => bitsBody(sc, C, { cols: [0x3a3632, 0x5a5450], sp: [5, 20], g: -40, drag: 1, life: [0.6, 1], wh: [[1, 1]] }, 5));
  },
  poison(sc, C) { // 녹음: 초록으로 물러져 주저앉아 웅덩이
    C.dur = 0.85;
    C.img.setTint(0x8ad060);
    C.P0sx = C.P.sx, C.P0sy = C.P.sy;
    C.upd = (t) => { const u = easeIn(seg(t, 0.05, 0.75)); C.P.sy = C.P0sy * (1 - 0.95 * u); C.P.sx = C.P0sx * (1 + 0.6 * u); C.P.al = 1 - seg(t, 0.55, 0.85); };
    at(C, 0.3, () => groundMark(sc, C.x, C.y, { col: 0x6aa840, a: 0.55, w: 16, t: 6 }));
    for (const t of [0.1, 0.35, 0.6]) at(C, t, () => spawnBits(sc, C.x, C.y - 3, -Math.PI / 2, 0.6, { cols: [0xb8e890, 0x8ad060], sp: [10, 30], g: -40, life: [0.3, 0.6], wh: [[1, 1], [2, 2]] }, 3, { box: [C.w * 0.8, 3] }));
  },
  dark(sc, C) { // 그림자로 가라앉음: 검보라로 물들어 땅 아래로
    C.dur = 0.85;
    C.img.setTint(0x3a2a50);
    const fh = C.img.frame.height, fw = C.img.frame.width, s = Math.abs(C.P.sy);
    C.upd = (t) => {
      if (!C.ground) return;
      const u = easeIn(seg(t, 0.1, 0.8)), k = C.h * u;
      C.P.dy = k;
      C.img.setCrop(0, 0, fw, Math.max(0, fh - k / s));
    };
    at(C, 0.05, () => groundMark(sc, C.x, C.y, { col: 0x1a1028, a: 0.6, w: Math.round(C.w), t: 1.6 }));
    for (const t of [0.15, 0.4, 0.65]) at(C, t, () => spawnBits(sc, C.x, C.y - 2, -Math.PI / 2, 0.5, { cols: [0x2a1a3a, 0x4a3a60], sp: [10, 30], g: -30, drag: 1, life: [0.4, 0.8], wh: [[1, 2], [1, 1]] }, 4, { box: [C.w, 2] }));
  },
  light(sc, C) { // 빛 기둥으로 흩어짐
    C.dur = 0.7;
    C.noFall = !0;
    C.img.setTintFill(0xfff4d0);
    C.P0sx = C.P.sx, C.P0sy = C.P.sy;
    let g;
    at(C, 0, () => (g = sc.add.graphics().setDepth(21.5).setBlendMode(1)));
    C.upd = (t) => {
      const u = seg(t, 0, 0.6);
      C.P.sx = C.P0sx * (1 - u), C.P.sy = C.P0sy * (1 + 0.4 * u), C.P.al = 1 - u;
      if (g) {
        g.clear();
        const w = 8 * (1 - u) + 1, H = 70;
        g.fillStyle(0xfff4d0, 0.35 * (1 - u)).fillRect(C.x - w, C.y - H, w * 2, H);
        g.fillStyle(0xffffff, 0.6 * (1 - u)).fillRect(C.x - w / 3, C.y - H, (w * 2) / 3, H);
        t >= 0.6 && (g.destroy(), (g = null));
      }
    };
    at(C, 0.05, () => bitsBody(sc, C, { cols: [0xfff4d0, 0xffe080], sp: [30, 80], g: -120, drag: 1, life: [0.4, 0.8], wh: [[1, 1], [1, 2]], glow: 1 }, 12, -Math.PI / 2, 0.4));
  },
};
