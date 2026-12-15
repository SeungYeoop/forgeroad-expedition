// 각인대 창 (5-6, 2026-12-15): 가방 왼쪽 세로 창 — 석공장 안쪽 장면(바이스에 문 장비 · 홈의 각인석 · 나무망치) + 아래 정보판
//   작업대를 세 번 치면(정을 대고 망치질) 각인이 새겨진다. 실패는 없다 · 장비 하나에 한 번만 · 지울 수 없다. 숫자는 balance.js ENGR*
import * as ALB from "../albkit.js";
import * as ER from "../engraveroom.js";
import * as IT from "../items.js";
import * as BAL from "../balance.js";
import { R, sd } from "./base.js";
import { albIcon } from "./icons.js";
import { rarCss } from "./loot.js";
import { entItem, hubSync, bagKeyOf } from "./guild.js";
import { albBadges, cut, renderBag } from "./inventory.js";
import { drawInfoRows } from "./iteminfo.js";
import { goldHave } from "./recall.js";

// 칸: 0 바이스(무기 · 방어구) · 1 홈(각인석)
export const engrFits = (key, it) => !!it && (key === 0 ? IT.canEnhance(it) : key === 1 ? IT.isRuneStone(it) : !1);
export const engrSlotFor = (it) => (IT.canEnhance(it) ? 0 : IT.isRuneStone(it) ? 1 : -1);
export const ENGR_NO = ["무기 · 방어구만 문다", "각인석만 담는다"];

export function engrPlan(sc, B) {
  const it = entItem(sc.fr, B.forge[0]), rn = entItem(sc.fr, B.forge[1]);
  if (!it) return null;
  const t = IT.gradeOf(it), o = { it, rn, t, gold: BAL.engrGold(t) };
  if (IT.isEngraved(it)) return { ...o, err: "이미 각인이 있다" };
  if (!rn) return { ...o, err: "각인석 없음" };
  if (goldHave(sc) < o.gold) return { ...o, err: "돈이 모자람" };
  return o;
}

function syncNow(sc, B) {
  hubSync(sc);
  const d = sd();
  for (const e of B.forge) e?.where === "held" && e.item && d.bag.push(bagKeyOf(d, e.item));
  R.save.write();
}

function resolve(h, B) {
  const sc = B.sc, pl = engrPlan(sc, B);
  if (!pl || pl.err) return null;
  R.save.data.gold = (R.save.data.gold ?? 0) - pl.gold;
  IT.engrave(pl.it, pl.rn);
  // 각인석은 하나만 쓴다 (쌓여 있으면 나머지는 홈에 남는다)
  (pl.rn.count ?? 1) > 1 ? (pl.rn.count -= 1) : (B.forge[1] = null);
  B.msg = `${IT.stripGrade(pl.it.name)} · ${IT.BASE[pl.it.engr]?.name ?? ""} 각인`;
  sd().engrTotal = (sd().engrTotal ?? 0) + 1;
  syncNow(sc, B);
  return pl;
}

export function albEngrave(h, B, add, slotBox) {
  const sc = B.sc, { mkText } = R, ADD = R.Phaser.BlendModes.ADD;
  const AX = 4, AY = 8, AW = 276, AH = R.GAME_H - 16, WLX = AX + 4, WLY = AY + 22;
  const P = (p) => [WLX + p[0], WLY + p[1]];
  B.albAltarTop = R.GAME_H;
  add(h.add.image(AX, AY, ALB.darkPanelKey(h, AW, AH, 17)).setOrigin(0).setDepth(90.5));
  add(h.add.zone(AX, AY, AW, AH).setOrigin(0).setInteractive().setDepth(90.6));
  const pl = engrPlan(sc, B), ready = !!pl && !pl.err;
  const key = pl ? `${pl.it.uid}|${pl.rn?.uid ?? ""}|${pl.rn?.count ?? 0}` : "";
  B.egKey !== key && ((B.egKey = key), (B.egHits = 0));
  // ── 철 갓: 이름 ──
  add(h.add.image(AX + 4, AY + 4, ALB.ironKey(h, AW - 8, 16)).setOrigin(0).setDepth(91));
  add(mkText(h, AX + 12, AY + 7, "각인대", "tiny", "#f0d8a8", { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 1 }).setDepth(95));
  // ── 장면 ──
  add(h.add.image(WLX, WLY, ER.sceneKey(h)).setOrigin(0).setDepth(91));
  for (const [x, y, s, col] of ER.sceneLights()) {
    const gl = add(h.add.image(WLX + x, WLY + y, "vx_glow").setTint(col ?? 0xffb050).setBlendMode(ADD).setDepth(91.3).setScale((s / 24) * 1.2).setAlpha(0.26));
    h.tweens.add({ targets: gl, alpha: 0.13, duration: 700 + Math.random() * 900, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  }
  // 등잔 아래 떠도는 돌가루
  const [lx, ly] = P(ER.G.lamp);
  add(h.add.particles(lx, ly + 40, "vx_px", { x: { min: -40, max: 40 }, y: { min: -20, max: 30 }, speedY: { min: -4, max: 4 }, speedX: { min: -5, max: 5 }, lifespan: { min: 1800, max: 3200 }, frequency: 260, tint: [0xe8dcc0, 0xc8bca0], alpha: { start: 0, end: 0, ease: (t) => Math.sin(t * Math.PI) * 0.5 } }).setDepth(91.4));
  // 칸
  const [ix, iy] = P(ER.G.item), [sx, sy] = P(ER.G.stone);
  if (pl) {
    const g = add(h.add.image(ix, iy, "vx_glow").setTint(ready ? 0x8ab8ff : 0x7a7a8a).setBlendMode(ADD).setDepth(92.5).setScale(ready ? 1.6 : 1.1).setAlpha(ready ? 0.6 : 0.28));
    h.tweens.add({ targets: g, alpha: g.alpha * 0.5, scale: g.scale * 1.15, duration: 800, yoyo: !0, repeat: -1 });
  }
  if (pl?.rn) {
    const g = add(h.add.image(sx, sy, "vx_glow").setTint(0x6aa8ff).setBlendMode(ADD).setDepth(92.5).setScale(1.4).setAlpha(0.55));
    h.tweens.add({ targets: g, alpha: 0.3, duration: 900, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  }
  slotBox(ix, iy, { where: "forge", key: 0 }, { type: "forge", key: 0 }, "alb");
  slotBox(sx, sy, { where: "forge", key: 1 }, { type: "forge", key: 1 }, "alb");
  B.egAt = { x: ix, y: iy };
  // 망치: 준비되면 들썩이고, 작업대를 누르면 정을 친다 (세 번째에 새겨짐)
  const [mx, my] = P(ER.G.mallet);
  const ham = add(h.add.image(mx, my, ER.malletKey(h)).setOrigin(0, 0.5).setDepth(92.4).setAngle(B.egHits ? -14 : -6));
  B.egHammer = ham;
  ready && h.tweens.add({ targets: ham, angle: -20, duration: 460, yoyo: !0, repeat: -1, repeatDelay: 800, ease: "Sine.easeInOut" });
  const [bx, by, bw, bh] = ER.G.bench;
  const hz = add(h.add.zone(WLX + bx, WLY + by - 30, bw, bh + 30).setOrigin(0).setDepth(93.5).setInteractive({ useHandCursor: ready }));
  hz.on("pointerdown", () => (ready && !B.egBusy ? engrStrike(h, B) : !B.egBusy && tap(h, B)));
  // ── 정보판 ──
  const IX = AX + 4, IY = WLY + ER.AH + 4, IW = AW - 8, IH = AY + AH - 4 - IY;
  add(h.add.image(IX, IY, ALB.parchKey(h, IW, IH, { seed: 47, tone: -0.04 })).setOrigin(0).setDepth(92));
  const ink = (x, y, s, col = ALB.C.ink, st = "tiny", o = {}) => add(mkText(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  if (!pl) return;
  const SX = IX + 22, SY = IY + 22, it = pl.it;
  add(h.add.image(SX, SY, ALB.slotKey("alb", !1, it)).setDepth(93));
  add(h.add.image(SX, SY, albIcon(sc, it)).setDepth(94));
  for (const o of albBadges(h, SX, SY, it)) add(o);
  ink(IX + 42, IY + 9, cut(IT.stripGrade(it.name), 17), rarCss(it), "small");
  const rows = [];
  if (IT.isEngraved(it)) {
    // 이미 새긴 것: 그 각인을 보여 준다 (옛 각인 융합템은 각인 이름들)
    const ids = it.engr ? [it.engr] : it.runes ?? [];
    for (const g of ids) {
      const rb = IT.BASE[g], on = it.kind === "weapon" ? rb?.on_weapon : rb?.on_armor;
      rows.push(["각인", `${rb?.name ?? g}${it.engr === g ? " " + IT.GRADE_ROMAN[it.engrT ?? 1] : ""}`]);
      on && rows.push(["효과", String(on)]);
    }
  } else if (pl.rn) {
    const rb = IT.BASE[pl.rn.id], on = it.kind === "weapon" ? rb?.on_weapon : rb?.on_armor, rt = IT.gradeOf(pl.rn);
    rows.push(["각인", `${rb?.name ?? pl.rn.name} ${IT.GRADE_ROMAN[rt]}`]);
    on && rows.push(["효과", String(on)]);
    rt > 1 && rows.push(["세기", `×${BAL.engrMul(rt).toFixed(1)}`]);
  }
  IT.isEngraved(it) || rows.push(["수수료", `${pl.gold.toLocaleString()}G`]);
  const t = (x, y, s, col, o = {}) => ink(x, y, s, col, "tiny", o);
  const yE = drawInfoRows(t, rows, IX + 42, IY + 25, IW - 50, ALB.C.label, ALB.C.ink, 38);
  pl.err && ink(IX + 42, Math.max(yE + 2, IY + 25), pl.err, ALB.C.inkRed ?? "#a02a1a");
}

function tap(h, B) {
  const ham = B.egHammer;
  if (!ham?.active) return;
  h.tweens.killTweensOf(ham);
  h.tweens.add({ targets: ham, angle: -28, duration: 90, yoyo: !0, onComplete: () => R.sound.play("thud", 0.25) });
}

export function engrStrike(h, B) {
  B.egBusy = 1;
  const ADD = R.Phaser.BlendModes.ADD, ham = B.egHammer, n = (B.egHits ?? 0) + 1, { x: tx, y: ty } = B.egAt;
  h.tweens.killTweensOf(ham);
  h.tweens.add({ targets: ham, angle: -66, duration: 120, ease: "Cubic.easeOut", onComplete: () => ham.active && h.tweens.add({ targets: ham, angle: 2, duration: 70, ease: "Cubic.easeIn" }) });
  h.time.delayedCall(190, () => {
    if (!h.frBag) return void (B.egBusy = 0);
    try {
      R.sound.play("breakHit", 0.35 + n * 0.1), R.sound.play("block", 0.4 + n * 0.1);
      // 돌가루 · 푸른 불티 (치를수록 문양 빛이 짙어진다)
      h.add.particles(tx, ty, "vx_px", { speed: { min: 40, max: 110 + n * 30 }, angle: { min: 200, max: 340 }, gravityY: 300, lifespan: 500, quantity: 6 + n * 4, emitting: !1, tint: [0xe8dcc0, 0xb4ac98] }).setDepth(131).explode(6 + n * 4);
      h.add.particles(tx, ty, "vx_px", { speed: { min: 30, max: 90 }, lifespan: 380, quantity: 4 + n * 4, emitting: !1, tint: [0xd8ecff, 0x6aa8ff], blendMode: ADD }).setDepth(131).explode(4 + n * 4);
      const gl = h.add.image(tx, ty, "vx_glow").setTint(0x6aa8ff).setBlendMode(ADD).setDepth(130).setScale(0.8 + n * 0.4).setAlpha(0.5 + n * 0.12);
      h.tweens.add({ targets: gl, alpha: 0, duration: 420, onComplete: () => gl.destroy() });
      h.cameras.main.shake(50 + n * 20, 0.0015 + n * 0.0008);
    } catch (e) {}
    if (n < 3) {
      B.egHits = n;
      return void h.time.delayedCall(150, () => ((B.egBusy = 0), h.frBag && renderBag(h)));
    }
    B.egHits = 0;
    const r = resolve(h, B);
    try { r && doneFx(h, tx, ty); } catch (e) {}
    h.time.delayedCall(220, () => ((B.egBusy = 0), h.frBag && renderBag(h)));
  });
}

// 새겨짐: 문양 고리가 퍼지며 물건에 스며든다 · 맑은 소리
function doneFx(h, x, y) {
  const ADD = R.Phaser.BlendModes.ADD, S = R.sound;
  S.play("magic", 0.7), S.play("buff", 0.5);
  const ring = h.add.graphics().setDepth(131).setBlendMode(ADD);
  const st = { r: 6, a: 1 };
  h.tweens.add({ targets: st, r: 40, a: 0, duration: 620, ease: "Cubic.easeOut", onUpdate: () => ring.active && ring.clear().lineStyle(2, 0x9ac8ff, st.a).strokeCircle(x, y, st.r), onComplete: () => ring.destroy() });
  const fl = h.add.image(x, y, "vx_glow").setTint(0x9ac8ff).setBlendMode(ADD).setDepth(131).setScale(5).setAlpha(0);
  h.tweens.add({ targets: fl, scale: 1.2, alpha: 0.9, duration: 420, ease: "Cubic.easeIn", onComplete: () => h.tweens.add({ targets: fl, alpha: 0, duration: 300, onComplete: () => fl.destroy() }) });
  h.add.particles(x, y, "vx_px", { speed: { min: 60, max: 180 }, lifespan: 700, quantity: 30, emitting: !1, tint: [0xffffff, 0xd8ecff, 0x6aa8ff], blendMode: ADD }).setDepth(131).explode(30);
}
