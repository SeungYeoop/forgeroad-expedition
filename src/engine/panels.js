// 강화 값 · 판 창(Panel) · 설정 창
import * as FG from "../forge/glue.js";
import { GAME_W, INK, defField } from "./consts.js";
import { ARMOR_BY_ID } from "./data/armors.js";
import { WEAPON_BY_ID } from "./data/weapons.js";
import { save } from "./save.js";
import { sound } from "./sound.js";
import { fitScale, fmtNum, mkButton, mkText } from "./ui.js";
import { priceCurve } from "./rules.js";
import { TRAININGS } from "./stats.js";
import { settingsRows } from "./settings.js";
import { CONTROLS_HELP } from "./data/perks.js";

export const PANEL_X = 16,
  PANEL_Y = 14,
  PANEL_W = GAME_W - 32,
  PANEL_H = 326;

export function weaponUpCost(A, S) {
  return priceCurve(WEAPON_BY_ID[A].upgrade.costBase, 1.3, S);
}

export function armorUpCost(A, S) {
  return priceCurve(Math.max(60, ARMOR_BY_ID[A].price * 0.25), 1.3, S);
}

export function trainCost(A, S) {
  const T = TRAININGS.find((C) => C.id === A);
  return priceCurve(T.costBase, T.costGrowth, S);
}

export class Panel {
  constructor(S, T, C) {
    defField(this, "objs", []);
    defField(this, "frame", []);
    defField(this, "sel", 0);
    defField(this, "closed", !1);
    defField(this, "keyHandler");
    defField(this, "goldText");
    ((this.scene = S), (this.title = T), (this.onClose = C));
    const F = FG.panelFrame(this, S, T);
    ((this.goldText = F.goldText),
      this.frame.push(...F.objs),
      (this.keyHandler = (a) => {
        this.closed ||
          (a.key === "Escape"
            ? this.close()
            : a.key === "Tab"
              ? (a.preventDefault && a.preventDefault(), this.facs && this.facIdx >= 0 && this.switchTo(this.facs[(this.facIdx + (a.shiftKey ? this.facs.length - 1 : 1)) % this.facs.length]))
              : a.key === "w" || a.key === "W" || a.key === "ArrowUp"
                ? ((this.sel = Math.max(0, this.sel - (this.cols ?? 1))), sound.play("click"), this.render())
                : a.key === "s" || a.key === "S" || a.key === "ArrowDown"
                  ? ((this.sel = Math.min(this.count() - 1, this.sel + (this.cols ?? 1))), sound.play("click"), this.render())
                  : this.cols && (a.key === "a" || a.key === "A" || a.key === "ArrowLeft")
                    ? ((this.sel = Math.max(0, this.sel - 1)), sound.play("click"), this.render())
                    : this.cols && (a.key === "d" || a.key === "D" || a.key === "ArrowRight")
                      ? ((this.sel = Math.min(this.count() - 1, this.sel + 1)), sound.play("click"), this.render())
                      : a.key === "Enter" && this.primary());
      }),
      S.input.keyboard.on("keydown", this.keyHandler),
      sound.play("open"));
  }
  nav(S) {
    const T = this.count();
    T <= 1 || ((this.sel = (this.sel + S + T) % T), sound.play("click"), this.render());
  }
  confirm() {
    this.closed || this.primary();
  }
  secondary() {}
  count() {
    return 1;
  }
  primary() {}
  render() {
    for (const S of this.objs) (this.scene.tweens.killTweensOf(S), S.destroy());
    ((this.objs = []), this.goldText.setText(fmtNum(save.data.gold)), FG.mobilePanel?.(this) || this.build()); // 모바일이면 HTML 창 (src/mobile/panels.js)
  }
  close() {
    if (!this.closed) {
      FG.mobilePanelClose?.(this);
      ((this.closed = !0), this.scene.input.keyboard.off("keydown", this.keyHandler));
      for (const S of [...this.objs, ...this.frame]) (this.scene.tweens.killTweensOf(S), S.destroy());
      ((this.objs = []), (this.frame = []), sound.play("close"), this.onClose());
    }
  }
  t(S, T, C, E = "body", R = INK.text, h = {}) {
    const m = mkText(this.scene, S, T, C, E, R, h).setScrollFactor(0).setDepth(203);
    return (this.objs.push(m), m);
  }
  img(S, T, C, E) {
    const R = this.scene.add.image(S, T, C, E).setScrollFactor(0).setDepth(203);
    return (this.objs.push(R), R);
  }
  box(S, T, C, E, R = "ui_inner") {
    const h = this.scene.add
      .nineslice(S, T, R, void 0, C, E, 4, 4, 4, 4)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(202);
    return (this.objs.push(h), h);
  }
  btn(S, T, C, E, R, h, m = {}) {
    const t = mkButton(this.scene, S, T, C, E, R, h, { style: m.style, small: m.small ?? !0, depth: 210 });
    return (
      t.bg.setScrollFactor(0),
      t.label.setScrollFactor(0),
      m.enabled === !1 && t.setEnabled(!1),
      this.objs.push(...t.container),
      t
    );
  }
  listItem(S, T, C, E, R, h, m, t, a, v) {
    const o = PANEL_X + 10,
      n = 196;
    this.box(o, T, n, 25, this.sel === S ? "ui_inner_sel" : "ui_inner")
      .setInteractive({ useHandCursor: !0 })
      .on("pointerdown", () => {
        ((this.sel = S), sound.play("click"), a(), this.render());
      });
    const r = this.img(o + 13, T + 12, C, v);
    (fitScale(r, 20),
      t === "locked" && r.setTint(4210752),
      this.t(o + 28, T + 2, E, "small", t === "locked" ? INK.textDim : h),
      this.t(o + 28, T + 13, R, "tiny", m),
      t === "equipped" && this.img(o + n - 10, T + 12, "icon_check"),
      t === "locked" && this.img(o + n - 10, T + 12, "icon_lock"));
  }
  wrap(S, T) {
    return { wordWrap: { width: T, useAdvancedWrap: !0 } };
  }
}

export class SettingsPanel extends Panel {
  constructor(T, C, E) {
    super(T, "설정", C);
    defField(this, "rows", settingsRows(this.scene));
    ((this.onTitle = E), this.render());
  }
  count() {
    return this.rows.length + 1;
  }
  primary() {
    this.sel < this.rows.length ? (this.rows[this.sel].apply(), this.render()) : (this.close(), this.onTitle());
  }
  build() {
    if (this.alb && FG.settingsBuild) return FG.settingsBuild(this);
    const T = PANEL_X + 10,
      C = PANEL_Y + 32,
      E = 280;
    (this.box(T, C, E + 16, PANEL_H - 42),
      this.rows.forEach((a, v) => {
        const o = this.btn(T + 8, C + 8 + v * 26, E, 22, a.label(), () => {
          ((this.sel = v), a.apply(), this.render());
        });
        this.sel === v && o.setSelected(!0);
      }));
    const R = this.rows.length,
      h = this.btn(T + 8, C + 16 + R * 26, E, 22, "타이틀 화면으로", () => {
        ((this.sel = R), this.primary());
      });
    this.sel === R && h.setSelected(!0);
    const m = PANEL_X + 318,
      t = PANEL_W - 328;
    (this.box(m, C, t, PANEL_H - 42),
      this.t(m + 8, C + 4, "조작법", "small", INK.gold),
      CONTROLS_HELP.forEach((a, v) => this.t(m + 8, C + 22 + v * 30, a, "tiny", INK.text, this.wrap(a, t - 16))),
      this.t(
        m + 8,
        C + 22 + CONTROLS_HELP.length * 30 + 4,
        "",
        "tiny",
        INK.textDim,
        this.wrap("", t - 16),
      ));
  }
}

// 설정 창: 알비온식 어두운 대화창 (2026-11-28)
SettingsPanel.prototype.alb = 1;
