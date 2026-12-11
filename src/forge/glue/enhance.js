// 강화 모루 창 (4단계, 2026-12-11): 가방 왼쪽 세로 창 — 대장간 안쪽 장면(모루 위 물건 · 돌확 강화석 · 감실 보호 부적) + 아래 정보판
//   모루를 세 번 내리치면 강화: 성공(+1) / 실패 → 그대로 또는 파괴(+6부터). 보호 부적이 있으면 파괴 대신 그대로, 부적은 실패할 때만 사라진다
//   파괴되면 잔해(쓴 강화석 절반 + 그 티어 정제품)가 남는다. 숫자는 balance.js ENH*
import * as ALB from "../albkit.js";
import * as FZ2 from "../furnace.js";
import * as AR from "../anvilroom.js";
import * as IT from "../items.js";
import * as BAL from "../balance.js";
import * as GD from "../goods.js";
import * as LT from "../loot.js";
import * as GU from "../guild.js";
import { R, sd } from "./base.js";
import { albIcon } from "./icons.js";
import { rarCss } from "./loot.js";
import { entItem, held, backToBag, hubSync, bagKeyOf } from "./guild.js";
import { albBadges, cut, renderBag } from "./inventory.js";
import { drawInfoRows } from "./iteminfo.js";
import { goldHave } from "./recall.js";

// 칸: 0 모루(무기 · 방어구) · 1 돌확(강화석) · 2 감실(보호 부적)
export const enhFits = (key, it) => !!it && (key === 0 ? IT.canEnhance(it) : key === 1 ? GD.isEnhStone(it) : key === 2 ? GD.isWard(it) : !1);
export const enhSlotFor = (it) => (IT.canEnhance(it) ? 0 : GD.isEnhStone(it) ? 1 : GD.isWard(it) ? 2 : -1);
export const ENH_NO = ["무기 · 방어구만 올린다", "강화석만 담는다", "보호 부적만 건다"];
const rankNow = () => GU.state(sd()).rank ?? 0;
export const rankCap = () => BAL.ENH_RANK_CAP[rankNow()] ?? 3;

// 지금 올린 것으로 강화할 수 있나 → 계획 (못 하면 err)
export function enhPlan(sc, B) {
  const fr = sc.fr, it = entItem(fr, B.forge[0]), st = entItem(fr, B.forge[1]), wd = entItem(fr, B.forge[2]);
  if (!it) return null;
  const cur = IT.plusOf(it), n = cur + 1, t = IT.gradeOf(it), cap = rankCap(), o = { it, st, wd, cur, n, t, cap };
  if (cur >= BAL.ENH_MAX) return { ...o, err: "가장 높은 단계" };
  if (n > cap) return { ...o, err: `길드 등급 ${GU.RANKS[rankNow()]} · +${cap}까지` };
  const [p, keep] = BAL.ENH[n];
  Object.assign(o, { p, keep, need: BAL.ENH_STONES[n], gold: BAL.enhGold(t, n), ward: !!wd && keep < 1 && GD.goodTier(wd) >= t });
  if (!st) return { ...o, err: "강화석 없음" };
  if (GD.goodTier(st) < t) return { ...o, err: `강화석 티어 ${IT.GRADE_ROMAN[t]} 이상` };
  if ((st.count ?? 1) < o.need) return { ...o, err: `강화석 ${o.need}개 필요` };
  if (wd && GD.goodTier(wd) < t) return { ...o, err: `보호 부적 티어 ${IT.GRADE_ROMAN[t]} 이상` };
  if (goldHave(sc) < o.gold) return { ...o, err: "돈이 모자람" };
  return o;
}

// 저장: 가방 + 모루에 올려 둔 것까지 (창을 닫기 전에 게임이 꺼져도 잃지 않게)
function syncNow(sc, B) {
  hubSync(sc);
  const d = sd();
  for (const e of B.forge) e?.where === "held" && e.item && d.bag.push(bagKeyOf(d, e.item));
  R.save.write();
}

// 한 번 굴리기 (강화 결과를 정한다) → "ok" | "keep" | "break"
export function enhRoll(pl, rnd = Math.random) {
  if (rnd() < pl.p) return "ok";
  return rnd() < (pl.ward ? 1 : pl.keep) ? "keep" : "break";
}

function resolve(h, B) {
  const sc = B.sc, fr = sc.fr, pl = enhPlan(sc, B);
  if (!pl || pl.err) return null;
  R.save.data.gold = (R.save.data.gold ?? 0) - pl.gold;
  pl.st.count = (pl.st.count ?? 1) - pl.need;
  pl.st.count <= 0 && (B.forge[1] = null);
  const out = enhRoll(pl), name = IT.stripGrade(pl.it.name);
  if (out === "ok") pl.it.plus = pl.n;
  else if (pl.ward) (pl.wd.count = (pl.wd.count ?? 1) - 1) <= 0 && (B.forge[2] = null);
  if (out === "break") {
    B.forge[0] = null;
    // 잔해: 강화석 절반은 돌확으로 · 정제품은 가방으로
    const back = Math.floor(pl.need * BAL.ENH_SALVAGE.stoneFrac);
    if (back > 0) {
      const cur = entItem(fr, B.forge[1]);
      cur && cur.lid === pl.st.lid ? (cur.count = (cur.count ?? 1) + back) : cur ? backToBag(fr, LT.makeLoot(pl.st.lid, back)) : (B.forge[1] = held(LT.makeLoot(pl.st.lid, back)));
    }
    backToBag(fr, LT.makeLoot(GD.refId(pl.it.kind === "weapon" ? "ore" : "hide", pl.t), BAL.ENH_SALVAGE.refined));
  }
  B.msg = out === "ok" ? `+${pl.n} ${name}` : out === "keep" ? `+${pl.cur} ${name} · 그대로` : `${name} · 부서짐`;
  sd().enhTotal = (sd().enhTotal ?? 0) + 1;
  syncNow(sc, B);
  return { out, pl };
}

export function albAnvil(h, B, add, slotBox) {
  const sc = B.sc, { mkText } = R, ADD = R.Phaser.BlendModes.ADD;
  const AX = 4, AY = 8, AW = 276, AH = R.GAME_H - 16, WLX = AX + 4, WLY = AY + 22;
  const P = (p) => [WLX + p[0], WLY + p[1]];
  B.albAltarTop = R.GAME_H;
  add(h.add.image(AX, AY, ALB.darkPanelKey(h, AW, AH, 13)).setOrigin(0).setDepth(90.5));
  add(h.add.zone(AX, AY, AW, AH).setOrigin(0).setInteractive().setDepth(90.6));
  const dark = (x, y, s, col = "#e8c890", o = {}) => add(mkText(h, x, y, s, "tiny", col, { ...ALB.darkStyle, ...o }).setDepth(95));
  const pl = enhPlan(sc, B), ready = !!pl && !pl.err;
  // 올린 것이 바뀌면 망치질은 처음부터
  const key = pl ? `${pl.it.uid}|${pl.cur}|${pl.st?.count ?? 0}|${pl.wd?.count ?? 0}` : "";
  B.enKey !== key && ((B.enKey = key), (B.enHits = 0));
  // ── 철 갓: 이름 · 강화 상한 ──
  add(h.add.image(AX + 4, AY + 4, ALB.ironKey(h, AW - 8, 16)).setOrigin(0).setDepth(91));
  dark(AX + 12, AY + 7, "강화 모루", "#f0d8a8", { stroke: "#140e18", strokeThickness: 1 });
  dark(AX + AW - 12, AY + 7, `상한 +${rankCap()}`, "#bfe6f8").setOrigin(1, 0);
  // ── 장면 ──
  add(h.add.image(WLX, WLY, AR.sceneKey(h)).setOrigin(0).setDepth(91));
  for (const [x, y, s, col] of AR.sceneLights()) {
    const gl = add(h.add.image(WLX + x, WLY + y, "vx_glow").setTint(col ?? 0xffb050).setBlendMode(ADD).setDepth(91.3).setScale((s / 24) * 1.3).setAlpha(0.3));
    h.tweens.add({ targets: gl, alpha: 0.16, duration: 600 + Math.random() * 700, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  }
  const [hx, hy] = P(AR.G.hearth);
  add(h.add.particles(hx, hy + 30, "vx_px", { x: { min: -16, max: 16 }, speedY: { min: -40, max: -14 }, lifespan: { min: 500, max: 1000 }, frequency: 160, tint: [0xffd060, 0xff8a30], alpha: { start: 1, end: 0 }, blendMode: ADD }).setDepth(91.4));
  // 칸
  const [ix, iy] = P(AR.G.item), [sx, sy] = P(AR.G.stone), [wx, wy] = P(AR.G.ward);
  if (pl) {
    const g = add(h.add.image(ix, iy, "vx_glow").setTint(ready ? 0xffc060 : 0x8a7a6a).setBlendMode(ADD).setDepth(92.5).setScale(ready ? 1.6 : 1.1).setAlpha(ready ? 0.7 : 0.3));
    h.tweens.add({ targets: g, alpha: g.alpha * 0.5, scale: g.scale * 1.15, duration: 700, yoyo: !0, repeat: -1 });
  }
  pl?.st && add(h.add.image(sx, sy, "vx_glow").setTint(0x8ab8ff).setBlendMode(ADD).setDepth(92.5).setScale(1.3).setAlpha(0.5));
  pl?.ward && add(h.add.image(wx, wy, "vx_glow").setTint(0xb090ff).setBlendMode(ADD).setDepth(92.5).setScale(1.3).setAlpha(0.55));
  slotBox(ix, iy, { where: "forge", key: 0 }, { type: "forge", key: 0 }, "alb");
  slotBox(sx, sy, { where: "forge", key: 1 }, { type: "forge", key: 1 }, "alb");
  slotBox(wx, wy, { where: "forge", key: 2 }, { type: "forge", key: 2 }, "alb");
  B.enAnvil = { x: ix, y: iy };
  // 망치: 준비되면 들썩이고, 모루를 누르면 내리친다 (세 번째에 결과)
  const [mx, my] = P(AR.G.hammer);
  const ham = add(h.add.image(mx, my, FZ2.hammerKey(h)).setOrigin(0, 0.5).setDepth(92.4).setAngle(B.enHits ? -14 : -8));
  B.enHammer = ham;
  ready && h.tweens.add({ targets: ham, angle: -22, duration: 420, yoyo: !0, repeat: -1, repeatDelay: 700, ease: "Sine.easeInOut" });
  const [ax, ay, aw, ah] = AR.G.anvil;
  const hz = add(h.add.zone(WLX + ax, WLY + ay, aw, ah).setOrigin(0).setDepth(93.5).setInteractive({ useHandCursor: ready }));
  hz.on("pointerdown", () => (ready && !B.enBusy ? enhStrike(h, B) : !B.enBusy && tap(h, B)));
  // ── 정보판 ──
  const IX = AX + 4, IY = WLY + AR.AH + 4, IW = AW - 8, IH = AY + AH - 4 - IY;
  add(h.add.image(IX, IY, ALB.parchKey(h, IW, IH, { seed: 43, tone: -0.04 })).setOrigin(0).setDepth(92));
  const ink = (x, y, s, col = ALB.C.ink, st = "tiny", o = {}) => add(mkText(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  if (!pl) return;
  const SX = IX + 22, SY = IY + 22, it = pl.it;
  add(h.add.image(SX, SY, ALB.slotKey("alb", !1, it)).setDepth(93));
  add(h.add.image(SX, SY, albIcon(sc, it)).setDepth(94));
  for (const o of albBadges(h, SX, SY, it)) add(o);
  ink(IX + 42, IY + 9, cut(`${pl.cur ? "+" + pl.cur + " " : ""}${IT.stripGrade(it.name)}`, 17), rarCss(it), "small");
  const pc = (v) => `${Math.round(v * 100)}%`, rows = [];
  if (pl.p != null) {
    rows.push(["목표", `+${pl.cur} → +${pl.n}`], ["성공", pc(pl.p)]);
    rows.push(["실패", pl.keep >= 1 ? "그대로" : pl.ward ? "그대로 · 부적" : `그대로 ${pc(pl.keep)} · 파괴 ${pc(1 - pl.keep)}`]);
    rows.push(["강화석", `${IT.GRADE_ROMAN[pl.t]} 이상 ${pl.need}개 · 있음 ${pl.st && GD.goodTier(pl.st) >= pl.t ? pl.st.count ?? 1 : 0}`]);
    rows.push(["수수료", `${pl.gold.toLocaleString()}G`], ["위력", `+${Math.round(BAL.enhBonus(pl.cur) * 100)}% → +${Math.round(BAL.enhBonus(pl.n) * 100)}%`]);
  }
  const t = (x, y, s, col, o = {}) => ink(x, y, s, col, "tiny", o);
  const yE = drawInfoRows(t, rows, IX + 42, IY + 25, IW - 50, ALB.C.label, ALB.C.ink, 38);
  pl.err && ink(IX + 42, Math.max(yE + 2, IY + 25), pl.err, ALB.C.inkRed ?? "#a02a1a");
}

// 준비 안 됐을 때 모루를 치면: 둔한 쇳소리만
function tap(h, B) {
  const ham = B.enHammer;
  if (!ham?.active) return;
  h.tweens.killTweensOf(ham);
  h.tweens.add({ targets: ham, angle: -30, duration: 90, yoyo: !0, onComplete: () => R.sound.play("thud", 0.3) });
}

export function enhStrike(h, B) {
  B.enBusy = 1;
  const ADD = R.Phaser.BlendModes.ADD, ham = B.enHammer, n = (B.enHits ?? 0) + 1, { x: tx, y: ty } = B.enAnvil;
  h.tweens.killTweensOf(ham);
  h.tweens.add({ targets: ham, angle: -72, duration: 110, ease: "Cubic.easeOut", onComplete: () => ham.active && h.tweens.add({ targets: ham, angle: 4, duration: 65, ease: "Cubic.easeIn" }) });
  h.time.delayedCall(175, () => {
    if (!h.frBag) return void (B.enBusy = 0);
    try {
      R.sound.play("block", 0.7 + n * 0.15), R.sound.play("thud", 0.5 + n * 0.1);
      h.add.particles(tx, ty + 8, "vx_px", { speed: { min: 60, max: 150 + n * 50 }, angle: { min: 190, max: 350 }, gravityY: 400, lifespan: 420, quantity: 8 + n * 6, emitting: !1, tint: [0xfff0a0, 0xffa040], blendMode: ADD }).setDepth(131).explode(8 + n * 6);
      h.cameras.main.shake(60 + n * 30, 0.002 + n * 0.0012);
    } catch (e) {}
    if (n < 3) {
      B.enHits = n;
      return void h.time.delayedCall(140, () => ((B.enBusy = 0), h.frBag && renderBag(h)));
    }
    B.enHits = 0;
    const r = resolve(h, B);
    try { r && outcomeFx(h, r.out, tx, ty); } catch (e) {}
    h.time.delayedCall(r?.out === "break" ? 420 : 160, () => ((B.enBusy = 0), h.frBag && renderBag(h)));
  });
}

// 결과 연출: 성공 = 금빛 불꽃 · 맑은 소리 / 그대로 = 둔한 소리 · 연기 / 파괴 = 쪼개짐 · 파편
function outcomeFx(h, out, x, y) {
  const ADD = R.Phaser.BlendModes.ADD, S = R.sound;
  if (out === "ok") {
    S.play("magic", 0.7), S.play("coinBig", 0.6);
    const fl = h.add.image(x, y, "vx_glow").setTint(0xffd070).setBlendMode(ADD).setDepth(131).setScale(2).setAlpha(0.9);
    h.tweens.add({ targets: fl, scale: 6, alpha: 0, duration: 520, onComplete: () => fl.destroy() });
    h.add.particles(x, y, "vx_px", { speed: { min: 80, max: 220 }, lifespan: 700, quantity: 40, emitting: !1, tint: [0xfff4c0, 0xffd060, 0xffffff], blendMode: ADD }).setDepth(131).explode(40);
  } else if (out === "keep") {
    S.play("thud", 0.8), S.play("error", 0.4);
    h.add.particles(x, y - 4, "vx_px", { x: { min: -10, max: 10 }, speedY: { min: -30, max: -10 }, speedX: { min: -8, max: 8 }, lifespan: 1100, quantity: 18, emitting: !1, scale: { start: 2.2, end: 4.4 }, tint: [0x5a5450, 0x3a3634], alpha: { start: 0.6, end: 0 } }).setDepth(131).explode(18);
  } else {
    S.play("breakHit", 0.9), S.play("explosion", 0.5);
    h.cameras.main.shake(260, 0.008);
    h.add.particles(x, y, "vx_px", { speed: { min: 90, max: 260 }, angle: { min: 180, max: 360 }, gravityY: 520, lifespan: 900, quantity: 34, emitting: !1, scale: { start: 1.8, end: 0.8 }, tint: [0xc8ccd4, 0x7a7e88, 0x4a4a52] }).setDepth(131).explode(34);
  }
}
