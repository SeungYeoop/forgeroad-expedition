// Result 장면(결과·쓰러짐)
import Phaser from "phaser";
import * as FG from "../../forge/glue.js";
import { GAME_H, GAME_W, INK, defField } from "../consts.js";
import { BOSS_BY_ID } from "../data/monsters.js";
import { ACH_BY_ID, regionAt } from "../data/progress.js";
import { save } from "../save.js";
import { bakeBg } from "../art/backgrounds.js";
import { sound } from "../sound.js";
import { fmtNum, fmtTime, mkButton, mkPanel, mkText } from "../ui.js";
import { InputPad, PAD_BTN } from "../input.js";
import { EVOLUTIONS } from "../stats.js";

const listOrCount = (A) => (A.length === 0 ? "없음" : A.length <= 2 ? A.join(", ") : `${A.length}종`);

export class ResultScene extends Phaser.Scene {
  constructor() {
    super("Result");
    defField(this, "result");
    defField(this, "leaving", !1);
    defField(this, "pad");
  }
  init(T) {
    ((this.result = T.result ?? save.data.pendingResult),
      (this.leaving = !1),
      (this.frPicked = !1),
      (this.frPicking = !1));
  }
  create() {
    const T = this.result;
    if ((this.cameras.main.setBackgroundColor("#0b0a10"), !T)) {
      this.scene.start("Hub");
      return;
    }
    sound.playMusic("result", { root: 57, scale: [0, 2, 3, 5, 7, 8, 10], tempo: 70, wave: "triangle", mood: 10, hub: !0 });
    // 쓰러졌으면 알비온식 사망 화면 (탐험 일지 대신 · 2026-11-28)
    if (!T.abandoned && FG.deathScreen(this, T)) return;
    // 살아 돌아오면 탐험 일지·가져온 것 창 없이 바로 거점으로 (2026-11-29)
    if (T.abandoned) {
      try {
        const key = bakeBg(this, regionAt(T.distance));
        this.add.image(GAME_W / 2, GAME_H / 2, key + "_sky");
        [0, 1, 2].forEach((m) => this.add.tileSprite(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, `${key}_${m}`));
      } catch (l) {}
      this.add.rectangle(-480, -320, GAME_W + 960, GAME_H + 640, 0x08060c, 0.62).setOrigin(0);
      this.cameras.main.fadeIn(300);
      this.frPicked = !0;
      this.time.delayedCall(10, () => this.leave());
      return;
    }
    const C = (T.achievementsNow ?? []).filter((l) => ACH_BY_ID[l]),
      W = GAME_W,
      H = GAME_H,
      reg = regionAt(T.distance);
    // 쓰러진 지역의 풍경을 깔고 어둡게 덮는다
    try {
      const key = bakeBg(this, reg);
      (this.add.image(W / 2, H / 2, key + "_sky"), [0, 1, 2].forEach((m) => this.add.tileSprite(W / 2, H / 2, W, H, `${key}_${m}`).setTilePosition(T.distance * [0.2, 0.5, 1][m], 0)));
    } catch (l) {}
    this.add.rectangle(-480, -320, W + 960, H + 640, 0x08060c, 0.62).setOrigin(0);
    const px = 18, py = 12, PW = W - 36, PH = H - 24;
    mkPanel(this, px, py, PW, PH, "ui_panel_gold");
    (mkText(this, px + 18, py + 10, T.abandoned ? "탐험 일지 · 귀환" : "탐험 일지 · 전사", "big", INK.text),
      mkText(this, px + PW - 18, py + 14, `${save.data.runs ?? 0}번째 탐험`, "small", INK.textDim).setOrigin(1, 0),
      this.add.rectangle(px + 14, py + 32, PW - 28, 1, 0x7a5434).setOrigin(0));
    // ── 왼쪽: 도달 거리 ──
    const LX = px + 14, LY = py + 40, LW = 220, LH = PH - 52;
    this.add.nineslice(LX, LY, "ui_parch_dark", void 0, LW, LH, 6, 6, 6, 6).setOrigin(0);
    const lc = LX + LW / 2;
    (mkText(this, lc, LY + 10, T.frZoneName ?? reg.name, "body", INK.text).setOrigin(0.5, 0),
      mkText(this, lc, LY + 26, T.abandoned ? "에서 무사히 귀환했다" : "에서 쓰러졌다", "tiny", INK.textDim).setOrigin(0.5, 0));
    const dist = mkText(this, lc, LY + 44, "0m", "title", INK.text).setOrigin(0.5, 0);
    dist.setText(`구역 ${T.frZones ?? 1}곳`);
    // 지역 진행 막대
    // 격자 지도에서는 거리 막대·거리 기록을 보이지 않는다
    if (T.newRecord) {
      const st = this.add.container(LX + LW - 34, LY + 70).setRotation(-0.25).setScale(3).setAlpha(0);
      (st.add(this.add.circle(0, 0, 22, 0xa8261a, 0.9)), st.add(this.add.circle(0, 0, 18).setStrokeStyle(1, 0xffd0a0)), st.add(mkText(this, 0, 0, "신기록", "small", "#fff0d0").setOrigin(0.5)));
      this.tweens.add({ targets: st, scale: 1, alpha: 1, duration: 260, delay: 1250, ease: "Back.easeOut", onStart: () => (sound.play("record"), this.cameras.main.shake(120, 0.004)) });
    }
    // 칩
    const chip = (x, y, label, val) => {
      this.add.nineslice(x, y, "ui_inner", void 0, 62, 34, 4, 4, 4, 4).setOrigin(0);
      (mkText(this, x + 31, y + 4, label, "tiny", INK.textDim).setOrigin(0.5, 0), mkText(this, x + 31, y + 16, val, "small", INK.text).setOrigin(0.5, 0));
    };
    (chip(LX + 10, LY + 160, "레벨", `Lv ${T.level ?? 1}`), chip(LX + 79, LY + 160, "유물", `${(T.relics ?? []).length}개`), chip(LX + 148, LY + 160, "연속", `${T.bestStreak ?? 0}`));
    if (C.length) {
      const l = C.map((u) => ACH_BY_ID[u].name).join(", "),
        sx = mkText(this, lc, LY + 202, `업적 달성! ${l}\n(+${fmtNum(T.achievementGold ?? 0)}G 지급)`, "tiny", INK.green, { align: "center", wordWrap: { width: LW - 20, useAdvancedWrap: !0 } }).setOrigin(0.5, 0).setAlpha(0);
      this.tweens.add({ targets: sx, alpha: 1, delay: 2200, onStart: () => sound.play("levelup") });
    }
    // ── 오른쪽: 기록 장부 ──
    const RX = LX + LW + 12, RW = px + PW - 14 - RX;
    let v = LY + 2, n = 250;
    const sec = (name) => {
      (mkText(this, RX + 4, v, name, "small", INK.gold), this.add.rectangle(RX + 4, v + 14, RW - 8, 1, 0x9a7448).setOrigin(0), (v += 18));
    };
    const row = (l, val, col = INK.text) => {
      const f = mkText(this, RX + 10, v, l, "small", INK.textDim).setAlpha(0),
        c = mkText(this, RX + RW - 8, v, val, "small", col).setOrigin(1, 0).setAlpha(0);
      (this.tweens.add({ targets: [f, c], alpha: 1, x: "+=0", duration: 200, delay: (n += 90) }), (v += 14));
    };
    sec("전투");
    (row("일반 몬스터 처치", `${T.kills - T.elites}`),
      row("엘리트 처치", `${T.elites}`, INK.orange),
      row("보스 처치", T.bosses > 0 ? `${T.bosses}  (${T.bossIds.map((l) => (BOSS_BY_ID[l] ? BOSS_BY_ID[l].name : "")).join(", ")})` : "0", INK.red),
      row("준 피해 / 최대 일격", `${fmtNum(T.dmgDealt ?? 0)} / ${fmtNum(T.maxHit ?? 0)}`, INK.orange),
      row("받은 피해", `${fmtNum(T.dmgTaken ?? 0)}`),
      row("원소 반응 · 무기 진화", `${T.reactions ?? 0}회 · ${listOrCount((T.evolved ?? []).map((l) => (EVOLUTIONS[l.slice(4)] ? EVOLUTIONS[l.slice(4)].name : null)).filter((l) => !!l))}`, INK.purple),
      (v += 4));
    sec("탐험");
    (row("탐험 시간", fmtTime(T.time)), (v += 4));
    // 정산
    const gy = Math.max(v + 4, py + PH - 92);
    this.add.nineslice(RX, gy, "ui_inner", void 0, RW, 72, 4, 4, 4, 4).setOrigin(0);
    const g1 = mkText(this, RX + 10, gy + 6, "획득 골드", "small", INK.textDim),
      g1v = mkText(this, RX + 170, gy + 6, fmtNum(T.gold), "small", INK.gold).setOrigin(1, 0),
      g2 = mkText(this, RX + 10, gy + 20, "가져온 재료", "small", INK.textDim),
      g2v = mkText(this, RX + 170, gy + 20, `${T.frLoot?.safe ? Object.values(T.frLoot.mats ?? {}).reduce((a, b) => a + b, 0) : 0}개`, "small", INK.green).setOrigin(1, 0);
    this.add.rectangle(RX + 10, gy + 36, 160, 1, 0x9a7448).setOrigin(0);
    const tl = mkText(this, RX + 10, gy + 42, "총 정산", "body", INK.text),
      tv = mkText(this, RX + 170, gy + 38, "0", "big", INK.gold).setOrigin(1, 0);
    for (const o of [g1, g1v, g2, g2v, tl, tv]) (o.setAlpha(0), this.tweens.add({ targets: o, alpha: 1, delay: n + 100 }));
    (this.add.image(RX + 184, gy + 47, "icon_gold").setScale(1.4),
      this.tweens.addCounter({ from: 0, to: T.total, duration: 900, delay: (n += 200), onUpdate: (l) => tv.setText(fmtNum(l.getValue())), onComplete: () => sound.play("coinBig") }),
      mkText(this, RX + RW - 10, gy + 6, `보유 골드 ${fmtNum(save.data.gold)}`, "tiny", INK.textDim).setOrigin(1, 0),
      mkButton(this, RX + RW - 150, gy + 40, 140, 24, "거점으로 귀환  ▶", () => this.leave(), { style: "green" }),
      this.input.keyboard.on("keydown-ENTER", () => this.leave()),
      this.input.keyboard.on("keydown-SPACE", () => this.leave()),
      (this.pad = new InputPad(this)),
      this.pad.poll(),
      this.cameras.main.fadeIn(400));
  }
  update() {
    this.pad && (this.pad.poll(), (this.pad.justDown(PAD_BTN.A) || this.pad.justDown(PAD_BTN.START)) && this.leave());
  }
  leave() {
    if (this.leaving || this.frPicking) return;
    if (!this.frPicked && FG.resultPick(this, this.result, () => ((this.frPicked = !0), this.leave()))) return;
    this.leaving ||
      ((this.leaving = !0),
      (save.data.pendingResult = null),
      save.write(),
      this.cameras.main.fadeOut(400),
      this.time.delayedCall(420, () => this.scene.start("Hub")));
  }
}
