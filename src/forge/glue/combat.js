// 속성 스탯 · 막기 · 충전 공격
import * as IT from "../items.js";
import * as VFX from "../vfx.js";
import * as FOES from "../foes/core.js";
import { sahar } from "../foes/m6.js";
import { kryos } from "../foes/m5.js";
import { ignar } from "../foes/m4.js";
import { globrak } from "../foes/m3.js";
import { grauk } from "../foes/m2.js";
import { elkharn } from "../foes/m1.js";
import * as SP from "../spells.js";
import { R, elColor, sd } from "./base.js";
import { applyLoadout } from "./runstate.js";
import { makeK } from "./cast.js";
import { renderBag } from "./inventory.js";

// ── 스탯 ─────────────────────────────────────────────
export const ATTR = [
  ["str", "힘", "#ff8a60", (n) => `공격력 +${n * 4}%`],
  ["vit", "체력", "#ff6070", (n) => `최대 체력 +${n * 6}% · 방어 +${n * 2}`],
  ["int", "지능", "#8ab8ff", (n) => `마법 피해 +${n * 6}% · 마나 +${n * 6}`],
  ["agi", "민첩", "#90ffc0", (n) => `공격 속도 +${n * 3}% · 이동 +${n * 2}%`],
  ["luk", "행운", "#ffd84a", (n) => `치명타 +${(n * 1.5).toFixed(1)}% · 치명 피해 +${n * 4}%`],
];

const SP_PER_LV = 1;

// 레벨 · 경험치 · 능력치는 저장에 남는다 (2026-12-01 · 귀환하거나 쓰러져도 그대로)
export function progOf() {
  const d = sd(), p = (d.prog ??= { level: 1, xp: 0, sp: 0, attr: {} });
  p.attr = { str: 0, vit: 0, int: 0, agi: 0, luk: 0, ...p.attr };
  return p;
}

export function loadProg(sc) {
  const p = progOf();
  (sc.build.level = p.level), (sc.build.xp = p.xp);
}

export function saveProg(sc) {
  const p = progOf(), fr = sc.fr, b = sc.build;
  if (!fr) return;
  (p.attr = { ...fr.attr }), (p.sp = (fr.sp ?? 0) + (b ? b.pending * SP_PER_LV : 0));
  b && ((p.level = b.level), (p.xp = b.xp));
  R.save.touch();
}

export function levelPoints(sc, n) {
  const fr = sc.fr;
  if (!fr) return;
  fr.sp = (fr.sp ?? 0) + SP_PER_LV * n;
  const p = sc.player;
  sc.fx.burst("rise", p.cx, p.cy, 24, 0xffd84a);
  saveProg(sc);
  R.sound.play("levelup");
}

export function addAttr(h, k, n) {
  const B = h.frBag;
  const fr = B.sc.fr;
  n = Math.min(n, fr.sp ?? 0);
  if (n <= 0) return void R.sound.play("error");
  fr.attr[k] += n;
  fr.sp -= n;
  saveProg(B.sc);
  const p = B.sc.player, hp0 = p.maxHp;
  applyLoadout(B.sc);
  p.maxHp > hp0 && (p.hp += p.maxHp - hp0);
  R.sound.play("buy");
  renderBag(h);
}

// ── 막기 (↓ 유지, 막기 가능한 방어구가 있을 때만) ───────
// 누른 직후 0.22초 안에 막으면 완벽한 막기: 피해 0 + 공격자 기절. 그 뒤로는 정면 피해 감소.
function shieldTex(sc) {
  if (sc.textures.exists("fr_guard_shield")) return;
  const c = document.createElement("canvas");
  c.width = 14;
  c.height = 20;
  const g = c.getContext("2d");
  const P = [[1, 1], [13, 1], [13, 10], [7, 19], [1, 10]];
  const path = (inset) => {
    g.beginPath();
    P.forEach(([x, y], i) => {
      const xx = x + (x < 7 ? inset : x > 7 ? -inset : 0), yy = y + (y < 10 ? inset : -inset);
      i ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
    });
    g.closePath();
  };
  g.fillStyle = "#2a2230"; path(0); g.fill();
  g.fillStyle = "#c89a40"; path(1); g.fill();
  g.fillStyle = "#7a8296"; path(2); g.fill();
  g.fillStyle = "#a8b0c4"; g.fillRect(3, 3, 4, 6);
  g.fillStyle = "#e0b850"; g.fillRect(6, 4, 2, 10); g.fillRect(4, 7, 6, 2);
  g.fillStyle = "#ffffff"; g.fillRect(3, 3, 1, 3);
  sc.textures.addCanvas("fr_guard_shield", c);
}

export function guard(sc, held, pressed) {
  const fr = sc.fr, p = sc.player;
  if (!fr || !p) return !1;
  const can = !!fr.afx?.block;
  if (pressed && !can && !p.dead && (fr.guardWarn ?? 0) < Date.now()) {
    fr.guardWarn = Date.now() + 1500;
    sc.fx.text(p.cx, p.body.y - 36, "막기 가능한 방어구가 없습니다", "#a0a0b0");
  }
  held = held && can && !p.dead && !sc.dying && !sc.hud?.()?.modalOpen;
  if (held && !fr.guard) {
    shieldTex(sc);
    const s = sc.add.image(p.cx, p.cy, "fr_guard_shield").setDepth(32).setOrigin(0.5, 0.55);
    const gl = sc.add.image(p.cx, p.cy, "vx_glow").setTint(0xfff0b0).setBlendMode(R.Phaser.BlendModes.ADD).setDepth(31).setScale(0.45, 0.7).setAlpha(0);
    fr.guard = { t0: Date.now(), s, gl, raise: 0, kick: 0 };
    sc.fx.burst("spark", p.cx + p.facing * 10, p.cy, 5, 0xffe0a0);
    R.sound.play("block", 0.5);
  } else if (!held && fr.guard) {
    const G = fr.guard;
    sc.tweens.add({ targets: [G.s, G.gl], alpha: 0, duration: 90, onComplete: () => (G.s.destroy(), G.gl.destroy()) });
    fr.guard = null;
  }
  const G = fr.guard;
  if (G) {
    const perfect = Date.now() - G.t0 < 220;
    G.raise = Math.min(1, G.raise + 0.25);
    G.kick = Math.max(0, G.kick - 0.12);
    // 방패를 들어 올리는 동작: 아래에서 앞으로 올라와 몸 앞에 고정, 맞으면 뒤로 밀렸다 돌아옴
    const x = p.cx + p.facing * (6 + 6 * G.raise - G.kick * 5), y = p.cy + 6 - 7 * G.raise + G.kick * 1.5;
    G.s.setPosition(x, y).setFlipX(p.facing < 0).setAngle(p.facing * (1 - G.raise) * 40 - p.facing * G.kick * 12).setScale(1 + G.kick * 0.15);
    G.gl.setPosition(x, y).setAlpha(perfect ? 0.6 : G.kick * 0.6);
    p.body.vx *= (fr.afx?.block ?? 0) >= 0.9 ? 0 : 0.8;
    p.weapons?.ws && (p.weapons.ws.alpha = 0.25);
    for (const q of sc.projectiles.list)
      q.active && q.owner === "enemy" && Math.abs(q.x - x) < 14 && Math.abs(q.y - y) < 22 && Math.sign(q.x - p.cx) === p.facing &&
        (sc.projectiles.kill(q), guardImpact(sc, x, y), perfect && guardPerfect(sc, null));
  } else p.weapons?.ws && p.weapons.ws.alpha < 1 && (p.weapons.ws.alpha = 1);
  return !!G;
}

function guardImpact(sc, x, y) {
  const G = sc.fr.guard;
  G && (G.kick = 1);
  sc.fx.burst("spark", x + sc.player.facing * 4, y, 10, 0xffe0a0);
  sc.fx.anim("hitspark", x + sc.player.facing * 4, y, { scale: 1.2, tint: 0xfff0c0 });
  sc.player.body.vx -= sc.player.facing * 60;
  R.sound.play("block");
}

function guardPerfect(sc, at) {
  const p = sc.player;
  sc.fx.text(p.cx, p.body.y - 40, "완벽한 막기!", "#fff4a0");
  sc.fx.burst("spark", p.cx + p.facing * 12, p.cy, 18, 0xfff4a0);
  sc.cameras.main.flash(80, 255, 250, 210);
  sc.fx.stop?.(0.08);
  if (at && !at.dead) {
    at.statuses.apply({ type: "stun", chance: 1, dur: 1.2 }, 0);
    at.kind !== "boss" && (at.body.vx = p.facing * 260);
  }
  p.iframes = Math.max(p.iframes, 0.25);
}

export function guardHurt(sc, player, S, C) {
  const G = sc.fr?.guard;
  if (!G || C <= 0) return C;
  const at = S?.attacker;
  const fromX = at ? at.body.x : S?.x;
  const front = fromX === void 0 ? !S?.dir || player.facing === -S.dir : Math.sign(fromX - player.cx) === player.facing || Math.abs(fromX - player.cx) < 6;
  if (!front) return C;
  guardImpact(sc, G.s.x, G.s.y);
  if (Date.now() - G.t0 < 220) {
    guardPerfect(sc, at);
    R.sound.play("crit");
    return 0;
  }
  const fx = sc.fr.afx ?? {};
  fx.blockStun && at && !at.dead && at.statuses.apply({ type: "stun", chance: 1, dur: 0.8 }, 0);
  return C * (1 - Math.min(0.9, Math.max(0.6, fx.block ?? 0.6)));
}

// ── 충전 공격 (좌클릭 유지 → 놓으면 강타) ───────────
// 설명에 "충전"이 있는 무기만. 짧게 누르면 평소 공격, 0.2초 넘게 누르면 충전.
function chargeInfo(w) {
  if (!w) return null;
  const prim = w.tier === 0 ? w.id : w.primary;
  const b = IT.BASE[prim] ?? {};
  const txt = [w.desc, b.desc, b.attack, b.special, ...(w.mats ?? []).map((m) => IT.BASE[m]?.desc)].join(" ");
  if (!/충전/.test(txt)) return null;
  const arch = IT.weaponArch(prim)[0];
  const mx = txt.match(/최대(?: 충전)?(?: 일격이)? (\d+)%/) ?? txt.match(/충전[^.]*?\((\d+)%\)/) ?? txt.match(/충전 시[^.]*?\((\d+)%\)/);
  const ranged = arch === "bow" || arch === "crossbow";
  return { arch, ranged, max: mx ? Number(mx[1]) / 100 : ranged ? 2.5 : arch === "greatsword" || arch === "hammer" ? 4 : 3, full: /충전 시간 \+(\d+)%/.test(txt) ? 1.2 * (1 + Number(txt.match(/충전 시간 \+(\d+)%/)[1]) / 100) : ranged ? 0.8 : 1.1, txt, w, ember: (w.mats ?? []).includes("B01") || w.id === "B01" };
}

export function chargeInput(sc, held) {
  const fr = sc.fr, p = sc.player;
  if (!fr || !p || p.dead || sc.hud?.()?.modalOpen || fr.guard) {
    fr?.chg && chargeCancel(sc);
    return held;
  }
  const info = chargeInfo(fr.equip.weapon);
  // 모으던 중 무기를 바꿨는데 새 무기는 모으기가 없다 → 모으기를 끝낸다 (안 끝내면 모으는 자세 · 고리가 그대로 굳는다)
  if (!info) return fr.chg && chargeCancel(sc), held;
  fr.chg && fr.chg.info.w !== info.w && chargeCancel(sc); // 다른 모으기 무기로 바꿨으면 처음부터
  const dt = Math.min(0.05, (sc.game?.loop?.delta ?? 16) / 1000);
  if (held) {
    const C = (fr.chg = fr.chg ?? { t: 0, lv: 0, info });
    C.t += dt;
    if (C.t < 0.2) return !0;
    chargeFx(sc, C);
    return !1;
  }
  if (fr.chg) {
    const C = fr.chg;
    chargeCancel(sc);
    C.t >= 0.4 && chargeRelease(sc, C);
  }
  return !1;
}

function chargeCancel(sc) {
  const C = sc.fr.chg;
  if (!C) return;
  C.g?.destroy();
  C.g2?.destroy();
  sc.fr.chg = null;
}

function chargeFx(sc, C) {
  const p = sc.player;
  const el = C.info.w.el;
  const col = el ? elColor(el) : 0xffe0a0;
  const k = Math.min(1, (C.t - 0.2) / C.info.full);
  if (!C.g) {
    C.g = sc.add.image(p.cx, p.cy, "vx_glow").setTint(col).setBlendMode(R.Phaser.BlendModes.ADD).setDepth(31);
    C.g2 = sc.add.image(p.cx, p.cy, "vx_ring").setTint(col).setBlendMode(R.Phaser.BlendModes.ADD).setDepth(31);
  }
  const hx = p.cx + p.facing * 8, hy = p.cy - 6;
  C.g.setPosition(hx, hy).setScale(0.3 + k * 0.7).setAlpha(0.4 + k * 0.4 + Math.sin(sc.time.now / 40) * 0.1);
  C.g2.setPosition(hx, hy).setScale(1.2 - ((sc.time.now / 300) % 1) * 0.9).setAlpha(0.6 * (1 - ((sc.time.now / 300) % 1)));
  if (Math.random() < 0.6) {
    const a = Math.random() * 6.28, r = 26 + Math.random() * 14;
    const s = sc.add.image(hx + Math.cos(a) * r, hy + Math.sin(a) * r, "vx_soft").setTint(col).setBlendMode(R.Phaser.BlendModes.ADD).setDepth(31).setScale(0.5);
    sc.tweens.add({ targets: s, x: hx, y: hy, scale: 0.1, duration: 220, onComplete: () => s.destroy() });
  }
  el && Math.random() < 0.4 && VFX.trail(sc, el, hx, hy);
  p.body.vx *= 0.85;
  const lv = k >= 1 ? 2 : k >= 0.5 ? 1 : 0;
  if (lv > C.lv) {
    C.lv = lv;
    sc.fx.burst("spark", hx, hy, lv === 2 ? 16 : 8, col);
    lv === 2 && sc.fx.text(p.cx, p.body.y - 38, "최대 충전!", "#ffd84a");
    R.sound.play(lv === 2 ? "levelup" : "click", lv === 2 ? 0.5 : 0.8);
  }
}

function chargeRelease(sc, C) {
  const info = C.info, w = info.w, p = sc.player;
  const k = Math.min(1, (C.t - 0.2) / info.full);
  const mult = 1.2 + (info.max - 1.2) * k;
  const K = makeK(sc, w, { el: w.el, mult: 1 }, !1);
  K.spec = null;
  const A = SP.mkA(K);
  const d = p.facing, el = w.el;
  const t = info.txt;
  p.relT = 0.22; // 주인공 놓음 장 (hero.js atkFrame)
  const exec = /체력 30% 이하 적에게 피해 2배/.test(t);
  const hitO = (extra = {}) => ({ kb: 260 + k * 200, stag: 0.8, heavy: 1, onDmg: exec ? (u) => u.hp / u.maxHp < 0.3 && A.hit(u, mult * 0.5, { kb: 0 }) : void 0, ...extra });
  if (info.ranged || /거대 화살|화살을 쏜다/.test(t)) {
    A.shot({ spr: "p_arrow", speed: 700 + k * 300, life: 1.2, pierce: k >= 0.5 ? 99 : 0, scale: 1.4 + k * 1.2, m: mult, glow: 1 + k * 2, trail: 1, ...hitO() });
    /볼트 5발/.test(t) && A.fan(5, 0.1, { spr: "p_arrow", speed: 700, m: mult * 0.4, scale: 1.2 });
    A.snd("shoot");
  } else if (/던져|던지/.test(t) && /충전/.test(t)) {
    const P = A.shot({ spr: "p_blade", speed: 460, life: 1.6, pierce: 99, noTerrain: 1, spin: 18, scale: 2.4, m: mult * 0.7, tick: (P, dt) => { P.tb = (P.tb ?? 0) + dt; if (P.tb > 0.45) { const a = Math.atan2(p.cy - P.y, p.cx - P.x); P.vx = Math.cos(a) * 520; P.vy = Math.sin(a) * 520; P.tb > 0.5 && P.hits.clear(); Math.hypot(p.cx - P.x, p.cy - P.y) < 14 && A.end(P); } } });
  } else if (/찌르기|꿰뚫/.test(t)) {
    const x1 = p.cx + d * (90 + k * 60);
    A.beam(p.cx + d * 10, p.cy - 4, d > 0 ? 0 : Math.PI, 90 + k * 60, { m: mult, w: 8 + k * 6, fade: 260, el, ...hitO() });
    p.body.vx = d * 260;
    sc.fx.anim("fx_thrust", p.cx + d * 30, p.cy - 4, { flip: d < 0, scale: 1.6, tint: el ? elColor(el) : void 0 });
  } else {
    const reach = (/사거리가 창만큼|길게 쓸어/.test(t) ? 110 : 64) * (1 + k * 0.35);
    sc.fx.anim("fx_heavy", p.cx + d * 22, p.cy - 6, { flip: d < 0, tint: el ? elColor(el) : 0xfff0d0, scale: 1.6 + k });
    A.slash(p.cx, p.cy - 4, reach * 0.8, d > 0 ? -2.2 : Math.PI + 2.2, d > 0 ? 1 : Math.PI - 1, el, 12 + k * 8, 320);
    const gy = A.gy(p.cx + d * reach * 0.6);
    for (const u of K.trect(p.cx, p.cx + d * reach, p.body.y - 60, p.body.y + 8)) A.hit(u, mult, hitO({ up: 140 + k * 120 }));
    sc.fx.anim("fx_smash", p.cx + d * reach * 0.6, gy - 12, { scale: 1 + k, tint: el ? elColor(el) : void 0 });
    k >= 1 && (A.ring(p.cx + d * reach * 0.6, gy - 8, reach, el ?? "none", 420), A.cam(90, 255, 240, 200));
    /마나를 모두 써서 마력 폭발/.test(t) && k >= 1 && (A.boom(p.cx + d * 60, p.cy, 80, mult * 0.6 * (1 + sc.fr.mana / 100), { el: el ?? "dark", cam: 1 }), (sc.fr.mana = 0));
    /주문 탄막/.test(t) && A.fan(1 + C.lv * 2, 0.15, { spr: "orb", speed: 380, m: mult * 0.25, scale: 1.1, homing: 2 });
    A.snd("swingHeavy");
  }
  // 그레이번의 녹은 검: 충전 공격이 잔불 줄기 3개를 남김
  if (info.ember) for (let i = 1; i <= 3; i++) {
    const x = p.cx + d * i * 32;
    A.later(i * 80, () => (A.pillar(x, { delay: 0, warn: 0, w: 7, h: 70, m: 0.4, el: "fire", fx: "flame", snd: "thud" }), A.pool(x, 18, 3, { m: 0.15, el: "fire", st: { burn: 1 } })));
  }
  p.weapons?.interrupt?.();
  sc.fx.shake(2 + k * 5);
  sc.fx.stop?.(0.04 + k * 0.06);
}

// 중간 보스로 키우기: 체력·공격·크기
export function makeMidBoss(sc, a) {
  a.maxHp = Math.round(a.maxHp * 2);
  a.hp = Math.round(a.hp * 2);
  a.atk *= 1.1;
  const k = 1.5;
  a.sprite.setScale(a.sprite.scaleX * k);
  a.body.w *= 1.35;
  a.body.h *= 1.45;
  a.heavy = 1;
}

// ── 새 적 시스템 연결 ──
FOES.register("frb1", elkharn);

FOES.register("frb6", sahar);

FOES.register("frb5", kryos);

FOES.register("frb4", ignar);

FOES.register("frb2", grauk);

FOES.register("frb3", globrak);
