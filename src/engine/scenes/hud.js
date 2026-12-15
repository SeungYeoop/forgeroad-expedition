// Hud 장면(체력·마나·창)
import Phaser from "phaser";
import * as FG from "../../forge/glue.js";
import * as K from "../../forge/keys.js";
import { GAME_H, GAME_W, INK, defField } from "../consts.js";
import { regionAt } from "../data/progress.js";
import { save } from "../save.js";
import { sound } from "../sound.js";
import { HudBar, fitScale, fmtNum, mkButton, mkPanel, mkText } from "../ui.js";
import { InputPad, PAD_BTN } from "../input.js";
import { chunkOfDist } from "../rules.js";
import { settingsRows } from "../settings.js";
import { PERK_BY_ID, RARITY4_COL, RARITY4_NAME } from "../data/perks.js";
import { xpForLevel } from "../runbuild.js";

export class HudScene extends Phaser.Scene {
  constructor() {
    super("Hud");
    defField(this, "run");
    defField(this, "hpBar");
    defField(this, "hpText");
    defField(this, "distText");
    defField(this, "bestText");
    defField(this, "goldText");
    defField(this, "goldIcon");
    defField(this, "killText");
    defField(this, "buffIcons", []);
    defField(this, "wSlots", []);
    defField(this, "armorIcon");
    defField(this, "sSlots", []);
    defField(this, "bossBar");
    defField(this, "bossName");
    defField(this, "bossMark");
    defField(this, "toasts", []);
    defField(this, "modal", []);
    defField(this, "modalOpen", !1);
    defField(this, "lastW", ["", ""]);
    defField(this, "lastSkills", "");
    defField(this, "goldScale", 1);
    defField(this, "progBg");
    defField(this, "progFill");
    defField(this, "progBest");
    defField(this, "progSkull");
    defField(this, "progText");
    defField(this, "modalBtns", []);
    defField(this, "modalSel", -1);
    defField(this, "pad");
    defField(this, "xpBar");
    defField(this, "xpBg");
    defField(this, "lvText");
    defField(this, "streakText");
    defField(this, "relicIcons", []);
    defField(this, "relicSig", "");
    defField(this, "lastLevel", 1);
    defField(this, "cardMode", null);
    defField(this, "choiceCancel", null);
    defField(this, "bannerQueue", []);
    defField(this, "bannerBusy", !1);
  }
  create() {
    ((this.run = this.scene.get("Run")),
      (this.modalBtns = []),
      (this.modalSel = -1),
      (this.pad = new InputPad(this)),
      (this.relicIcons = []),
      (this.relicSig = ""),
      (this.lastLevel = 1),
      (this.cardMode = null),
      (this.toasts = []),
      (this.modal = []),
      (this.modalOpen = !1),
      (this.lastW = ["", ""]),
      (this.lastSkills = ""),
      (this.buffIcons = []),
      (this.wSlots = []),
      (this.sSlots = []),
      (this.bannerQueue = []),
      (this.bannerBusy = !1),
      mkPanel(this, 4, 4, 168, 22),
      this.add.image(14, 15, "icon_heart"),
      (this.hpBar = new HudBar(this, 22, 9, 146, 12, 14170682)),
      (this.hpText = mkText(this, 95, 14, "", "tiny", "#ffffff", { stroke: "#140e18", strokeThickness: 3 })
        .setOrigin(0.5)
        .setDepth(5)),
      (this.distText = mkText(this, GAME_W / 2, 4, "0m", "big", INK.text, { stroke: "#140e18", strokeThickness: 4 }).setOrigin(
        0.5,
        0,
      )),
      (this.bestText = mkText(this, GAME_W / 2, 23, "", "tiny", INK.textDim, { stroke: "#140e18", strokeThickness: 3 }).setOrigin(
        0.5,
        0,
      )),
      (this.goldIcon = this.add.image(GAME_W - 12, 13, "icon_gold")),
      (this.goldText = mkText(this, GAME_W - 20, 7, "0", "body", INK.gold, { stroke: "#140e18", strokeThickness: 3 }).setOrigin(
        1,
        0,
      )),
      (this.killText = mkText(this, GAME_W - 8, 24, "", "tiny", INK.textDim, { stroke: "#140e18", strokeThickness: 3 }).setOrigin(
        1,
        0,
      )));
    for (let h = 0; h < 2; h++) {
      const m = 8 + h * 28,
        t = GAME_H - 30,
        a = this.add.image(m + 11, t + 11, "ui_slot"),
        v = this.add.image(m + 11, t + 11, "w_sword"),
        o = this.add.rectangle(m + 1, t + 1, 20, 20, 0, 0.6).setOrigin(0, 0),
        n = mkText(this, m + 2, t - 2, K.keyName("weapon" + (h + 1)), "tiny", INK.text, { stroke: "#140e18", strokeThickness: 3 }),
        i = this.add
          .image(m + 19, t + 3, "perk_star")
          .setScale(0.55)
          .setTint(16767050)
          .setVisible(!1);
      this.wSlots.push({ bg: a, icon: v, cd: o, key: n, star: i });
    }
    (this.add.image(70, GAME_H - 19, "ui_slot"),
      (this.armorIcon = this.add.image(70, GAME_H - 19, "icon_a_cloth")),
      mkText(this, 8, GAME_H - 42, K.keyName("special") + ": 특수", "tiny", INK.textDim, { stroke: "#140e18", strokeThickness: 3 }));
    // 칸 위 키 글자는 조작 키 표를 따른다 (설정에서 바꾸면 바로 바뀐다, 2026-12-10)
    const KID = ["skill1", "skill2", "skill3", "interact"], T = KID.map((k) => K.keyName(k));
    for (let h = 0; h < 4; h++) {
      const m = GAME_W / 2 - 54 + h * 28,
        t = GAME_H - 30,
        a = this.add.image(m + 11, t + 11, "ui_slot"),
        v = this.add.image(m + 11, t + 11, "icon_s_shockwave"),
        o = this.add.rectangle(m + 1, t + 1, 20, 20, 0, 0.65).setOrigin(0, 0),
        n = mkText(this, m + 11, t + 11, "", "tiny", "#ffffff", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(0.5),
        i = mkText(this, m + 2, t - 2, T[h], "tiny", INK.text, { stroke: "#140e18", strokeThickness: 3 }),
        e = this.add.image(m + 11, t + 11, "icon_lock").setVisible(!1);
      this.sSlots.push({ bg: a, icon: v, cd: o, cdText: n, key: i, lock: e });
    }
    const relabel = () => {
      this.sSlots.forEach((s, i) => s.key?.active && s.key.setText(K.keyName(KID[i])));
      this.wSlots.forEach((s, i) => s.key?.active && s.key.setText(K.keyName("weapon" + (i + 1))));
    };
    this.events.once("shutdown", K.onChange(relabel));
    ((this.bossName = mkText(this, GAME_W / 2, 40, "", "small", "#ffb0a0", { stroke: "#140e18", strokeThickness: 3 })
      .setOrigin(0.5, 0)
      .setVisible(!1)),
      (this.bossBar = new HudBar(this, GAME_W / 2 - 150, 53, 300, 9, 12595248).setVisible(!1)),
      (this.bossMark = this.add
        .rectangle(GAME_W / 2, 54, 1, 7, 16777215, 0.7)
        .setOrigin(0.5, 0)
        .setVisible(!1)));
    const C = 150,
      E = GAME_W / 2 - C / 2,
      R = 36;
    ((this.progBg = this.add.rectangle(E, R, C, 4, 1314328, 0.75).setOrigin(0).setStrokeStyle(1, 5917242)),
      (this.progFill = this.add.rectangle(E + 1, R + 1, 0, 2, 15253616).setOrigin(0)),
      (this.progBest = this.add
        .rectangle(E, R - 1, 1, 6, 16767050)
        .setOrigin(0.5, 0)
        .setVisible(!1)),
      (this.progSkull = this.add.image(E + C + 7, R + 2, "icon_skull")),
      (this.progText = mkText(this, GAME_W / 2, R + 6, "", "tiny", INK.textDim, {
        stroke: "#140e18",
        strokeThickness: 3,
      }).setOrigin(0.5, 0)),
      (this.xpBg = this.add.rectangle(4, 27, 168, 5, 1314328, 0.85).setOrigin(0).setStrokeStyle(1, 3813440)),
      (this.xpBar = this.add.rectangle(5, 28, 0, 3, 7000319).setOrigin(0)),
      (this.lvText = mkText(this, 176, 22, "Lv 1", "small", "#9fe0ff", { stroke: "#140e18", strokeThickness: 3 })),
      (this.streakText = mkText(this, 8, 98, "", "small", INK.orange, { stroke: "#140e18", strokeThickness: 3 }).setAlpha(0)),
      FG.hudCreate(this),
      this.input.keyboard.on("keydown-ESC", () => this.cancelModal()),
      this.input.keyboard.on("keydown", (h) => {
        if (!this.modalOpen) return;
        const m = h.key;
        if (this.cardMode) {
          const t = this.cardMode;
          if (m >= "1" && m <= "3") {
            const a = Number(m) - 1;
            a < t.offers.length && this.pickCard(a);
          } else
            m === "a" || m === "A" || m === "ArrowLeft"
              ? this.moveCard(-1)
              : m === "d" || m === "D" || m === "ArrowRight"
                ? this.moveCard(1)
                : m === "Enter" && t.sel >= 0
                  ? this.pickCard(t.sel)
                  : (m === "r" || m === "R") && this.rerollCards();
          return;
        }
        m === "w" || m === "W" || m === "ArrowUp" || m === "a" || m === "A" || m === "ArrowLeft"
          ? this.moveSel(-1)
          : m === "s" || m === "S" || m === "ArrowDown" || m === "d" || m === "D" || m === "ArrowRight"
            ? this.moveSel(1)
            : m === "Enter" && this.activateSel();
      }));
  }
  cancelModal() {
    var T;
    if (FG.bagOpen(this)) return FG.closeBagHud(this);
    if (!(!this.modalOpen || this.cardMode)) {
      if (this._pauseOpen) {
        this.closeModal(!0);
        return;
      }
      (T = this.choiceCancel) == null || T.call(this);
    }
  }
  moveSel(T) {
    const C = this.modalBtns.length;
    C &&
      ((this.modalSel = this.modalSel < 0 ? 0 : Math.max(0, Math.min(C - 1, this.modalSel + T))),
      this.modalBtns.forEach((E, R) => E.b.setSelected(R === this.modalSel)),
      sound.play("click"));
  }
  activateSel() {
    const T = this.modalBtns[this.modalSel];
    !T || !T.b.enabled || (sound.play("click"), T.fn());
  }
  addModalBtn(T, C) {
    this.modalBtns.push({ b: T, fn: C });
  }
  // 오른쪽 위 글자 알림은 쓰지 않는다 (2026-11-28 사용자 요청) — 대신 플레이어 머리 위에 짧게 떴다 사라진다 (획득·가방 가득·레벨 포인트 같은 피드백)
  toast(T, C = INK.text) {
    const sc = this.run, p = sc?.player;
    if (!p || !sc.fx) return;
    const now = this.time.now;
    this._toastN = now - (this._toastAt ?? -1e9) < 700 ? (this._toastN ?? 0) + 1 : 0;
    this._toastAt = now;
    sc.fx.text(p.cx, p.body.y - 44 - (this._toastN % 4) * 11, T, C);
  }
  goldPulse() {
    this.goldScale = 1.35;
  }

  banner(T, C, E) {
    (this.bannerQueue.push({ title: T, sub: C, color: E }), this.bannerBusy || this.nextBanner());
  }
  nextBanner() {
    const T = this.bannerQueue.shift();
    if (!T) {
      this.bannerBusy = !1;
      return;
    }
    this.bannerBusy = !0;
    const C = 152,
      E = this.add
        .rectangle(GAME_W / 2, C, GAME_W, 38, 0, 0.5)
        .setDepth(39)
        .setAlpha(0),
      R = mkText(this, GAME_W / 2, C - 8, T.title, "big", T.color, { stroke: "#140e18", strokeThickness: 4 })
        .setOrigin(0.5)
        .setDepth(40)
        .setAlpha(0),
      h = mkText(this, GAME_W / 2, C + 9, T.sub, "small", INK.text, { stroke: "#140e18", strokeThickness: 3 })
        .setOrigin(0.5)
        .setDepth(40)
        .setAlpha(0);
    this.tweens.add({
      targets: [E, R, h],
      alpha: 1,
      duration: 250,
      hold: 2300,
      yoyo: !0,
      onComplete: () => {
        (E.destroy(), R.destroy(), h.destroy(), this.nextBanner());
      },
    });
  }
  newRecord() {
    const T = mkText(this, GAME_W / 2, 64, "신기록!", "title", INK.gold, { stroke: "#3a2008", strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(41)
      .setScale(2.2)
      .setAlpha(0);
    (this.tweens.add({ targets: T, scale: 1, alpha: 1, duration: 350, ease: "Back.easeOut" }),
      this.tweens.add({ targets: T, alpha: 0, y: 50, duration: 600, delay: 2e3, onComplete: () => T.destroy() }));
  }
  bossIntro(T, C) {
    const E = this.add.rectangle(GAME_W / 2, -20, GAME_W, 40, 0).setDepth(45),
      R = this.add.rectangle(GAME_W / 2, GAME_H + 20, GAME_W, 40, 0).setDepth(45);
    (this.tweens.add({ targets: E, y: 20, duration: 300, hold: 1300, yoyo: !0, onComplete: () => E.destroy() }),
      this.tweens.add({ targets: R, y: GAME_H - 20, duration: 300, hold: 1300, yoyo: !0, onComplete: () => R.destroy() }));
    const h = mkText(this, GAME_W / 2, GAME_H / 2 - 30, C, "small", "#ffb0a0", { stroke: "#140e18", strokeThickness: 3 })
        .setOrigin(0.5)
        .setDepth(46)
        .setAlpha(0),
      m = mkText(this, GAME_W / 2, GAME_H / 2 - 10, T, "title", "#ff6a5a", { stroke: "#140e18", strokeThickness: 6 })
        .setOrigin(0.5)
        .setDepth(46)
        .setAlpha(0)
        .setScale(1.4);
    this.tweens.add({
      targets: [h, m],
      alpha: 1,
      scale: 1,
      duration: 400,
      hold: 1e3,
      yoyo: !0,
      onComplete: () => {
        (h.destroy(), m.destroy());
      },
    });
  }
  // 쓰러졌을 때 · 귀환할 때 가운데 글은 띄우지 않는다 (2026-11-29 사용자 요청: "쓰러졌다..." 제거)
  deathFade(T = !1) {}
  openModal() {
    ((this.modalOpen = !0), this.scene.pause("Run"), sound.play("open"));
  }
  cards(T, C, E, R, h) {
    if (this.modalOpen || E.length === 0) return !1;
    (this.openModal(), sound.play("levelup"));
    const m = this.add.rectangle(0, 0, GAME_W, GAME_H, 328714, 0.72).setOrigin(0).setDepth(90).setInteractive(),
      t = mkText(this, GAME_W / 2, 40, T, "title", INK.gold, { stroke: "#2a1408", strokeThickness: 6 })
        .setOrigin(0.5)
        .setDepth(92)
        .setScale(1.3)
        .setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 260, ease: "Back.easeOut" });
    const a = mkText(this, GAME_W / 2, 64, C, "small", INK.textDim, { stroke: "#140e18", strokeThickness: 3 })
      .setOrigin(0.5)
      .setDepth(92);
    return (
      this.modal.push(m, t, a),
      (this.cardMode = { offers: E, pick: R, reroll: h, sel: -1, objs: [], cards: [], intro: !0, lockUntil: this.time.now + 2e3 }),
      this.cardIntro(),
      this.buildCards(),
      !0
    );
  }
  // 선택 창 등장 연출: 2초 동안 빛이 퍼지고 카드가 한 장씩 뒤집혀 나온다. 그동안은 고를 수 없다
  cardIntro() {
    const T = this.cardMode,
      ADD = Phaser.BlendModes.ADD,
      cx = GAME_W / 2,
      cy = 180,
      push = (o) => (this.modal.push(o), o);
    const g = push(this.add.image(cx, cy, "vx_glow").setBlendMode(ADD).setTint(16767088).setDepth(91).setScale(0.2).setAlpha(0.9));
    this.tweens.add({ targets: g, scale: 9, alpha: 0.18, duration: 900, ease: "Cubic.easeOut" });
    for (let i = 0; i < 10; i++) {
      const r = push(this.add.rectangle(cx, cy, 3, 260, 16773296, 0.22).setBlendMode(ADD).setDepth(91).setOrigin(0.5, 1).setRotation((i / 10) * Math.PI * 2).setScale(1, 0));
      this.tweens.add({ targets: r, scaleY: 1, alpha: 0.06, duration: 700, delay: i * 30, ease: "Cubic.easeOut" });
      this.tweens.add({ targets: r, rotation: r.rotation + 0.6, duration: 6e3, repeat: -1 });
    }
    const bw = 180,
      bg = push(this.add.rectangle(cx - bw / 2, 76, bw, 3, 1314328, 0.9).setOrigin(0, 0.5).setDepth(93)),
      bar = push(this.add.rectangle(cx - bw / 2, 76, 0, 3, 16767050).setOrigin(0, 0.5).setDepth(94));
    this.tweens.add({
      targets: bar,
      width: bw,
      duration: 2e3,
      onComplete: () => {
        if (this.cardMode !== T) return;
        (bg.setVisible(!1), bar.setVisible(!1), (T.intro = !1), sound.play("open"));
        for (const c of T.cards)
          (this.tweens.killTweensOf(c), c.setPosition(c.getData("fx"), c.getData("fy")).setScale(1).setAlpha(1));
        for (const o of T.objs) o !== void 0 && o.alpha === 0 && !T.cards.includes(o) && o.setAlpha?.(1);
        for (const c of T.cards) {
          const f = this.add.nineslice(c.x, c.y, "ui_card_legendary", void 0, c.width, c.height, 6, 6, 6, 6).setBlendMode(ADD).setDepth(95).setAlpha(0.8);
          (this.modal.push(f), this.tweens.add({ targets: f, alpha: 0, scaleX: 1.12, scaleY: 1.08, duration: 380, onComplete: () => f.destroy() }));
        }
      },
    });
  }
  buildCards() {
    const T = this.cardMode;
    for (const v of T.objs) v.destroy();
    ((T.objs = []), (T.cards = []));
    const C = T.offers.length,
      E = 156,
      R = 196,
      h = 14,
      m = (GAME_W - (C * E + (C - 1) * h)) / 2,
      t = 82;
    if (
      (T.offers.forEach((v, o) => {
        var y;
        const n = v.def,
          i = m + o * (E + h),
          e = this.add
            .nineslice(i + E / 2, t + R / 2 + 16, `ui_card_${n.rarity}`, void 0, E, R, 6, 6, 6, 6)
            .setDepth(92)
            .setAlpha(0)
            .setInteractive({ useHandCursor: !0 });
        const D0 = T.intro ? 350 + o * 380 : o * 70;
        e.setData("fx", i + E / 2).setData("fy", t + R / 2);
        T.intro
          ? (e.setPosition(GAME_W / 2, t + R / 2).setScale(0, 1),
            this.tweens.add({ targets: e, x: i + E / 2, scaleX: 1, alpha: 1, duration: 420, delay: D0, ease: "Back.easeOut",
              onStart: () => sound.play("click"),
              onComplete: () => this.cardMode === T && this.run?.fx && (this.cameras.main.shake(60, 0.002)) }))
          : this.tweens.add({ targets: e, y: t + R / 2, alpha: 1, duration: 220, delay: D0, ease: "Cubic.easeOut" });
        (0,
          e.on("pointerover", () => this.selectCard(o)),
          e.on("pointerdown", (x) => {
            x.leftButtonDown() && this.pickCard(o);
          }));
        const r = [],
          l = i + E / 2,
          s = this.add
            .image(l, t + 34, `perkbadge_${n.rarity}`)
            .setScale(2.4)
            .setDepth(93),
          u = this.add
            .image(l, t + 34, n.iconKey ?? `perk_${n.icon}`)
            .setScale(n.iconKey ? 1.7 : 2.4)
            .setTint(n.iconKey ? 16777215 : n.color)
            .setDepth(94),
          band = this.add.rectangle(l, t + 72, E - 12, 22, 0x2a1a10).setDepth(93),
          d = mkText(this, l, t + 64, n.name, "big", RARITY4_COL[n.rarity], { stroke: "#140e18", strokeThickness: 3 })
            .setOrigin(0.5, 0)
            .setDepth(94),
          f = `${RARITY4_NAME[n.rarity]} ${n.tag ?? (n.relic ? "유물" : "각성")}${n.max > 1 ? `  ·  ${v.stack}/${n.max}` : ""}`;
        if (n.evo) {
          const x = this.add
            .nineslice(i + E / 2, t + R / 2, "ui_card_legendary", void 0, E + 8, R + 8, 6, 6, 6, 6)
            .setDepth(91)
            .setAlpha(0.2)
            .setBlendMode(Phaser.BlendModes.ADD);
          (this.tweens.add({ targets: x, alpha: 0.65, duration: 500, yoyo: !0, repeat: -1 }),
            T.objs.push(x),
            r.push(mkText(this, i + 10, t + 8, "진화", "tiny", "#ffd84a").setDepth(94)));
        }
        const c = mkText(this, l, t + 84, f, "tiny", INK.textDim)
            .setOrigin(0.5, 0)
            .setDepth(94),
          p = mkText(this, l, t + 102, n.desc(v.stack), "small", INK.text, {
            align: "center",
            wordWrap: { width: E - 20, useAdvancedWrap: !0 },
          })
            .setOrigin(0.5, 0)
            .setDepth(94),
          g = mkText(this, l, t + R - 18, `[${o + 1}]`, "small", INK.textDim)
            .setOrigin(0.5, 0)
            .setDepth(94);
        (v.stack > 1 &&
          r.push(
            mkText(this, i + E - 10, t + 8, "강화", "tiny", INK.green)
              .setOrigin(1, 0)
              .setDepth(94),
          ),
          r.push(band, s, u, d, c, p, g));
        for (const x of r)
          ((y = x.setAlpha) == null || y.call(x, 0),
            this.tweens.add({ targets: x, alpha: 1, duration: 200, delay: T.intro ? D0 + 300 : 120 + o * 70 }));
        (T.cards.push(e), T.objs.push(e, ...r));
      }),
      T.reroll)
    ) {
      const v = mkButton(this, GAME_W / 2 - 70, t + 206, 140, 20, "다시 뽑기", () => this.rerollCards(), {
        depth: 93,
        small: !0,
      });
      T.objs.push(...v.container);
    }
    const a = mkText(
      this,
      GAME_W / 2,
      GAME_H - 14,
      "",
      "tiny",
      INK.textDim,
    )
      .setOrigin(0.5)
      .setDepth(93);
    T.objs.push(a);
    for (const v of T.objs) this.modal.push(v);
  }
  selectCard(T) {
    const C = this.cardMode;
    !C ||
      T === C.sel ||
      ((C.sel = T),
      C.cards.forEach((E, R) => {
        // 등장 연출 중에는 날아오는 움직임을 끊지 않는다
        C.intro || (this.tweens.killTweensOf(E), E.setAlpha(1), E.setScale(R === T ? 1.05 : 1));
        E.setTint(R === T ? 16777215 : 13154456);
      }),
      sound.play("click"));
  }
  moveCard(T) {
    const C = this.cardMode;
    if (!C) return;
    const E = C.offers.length;
    this.selectCard(C.sel < 0 ? (T > 0 ? 0 : E - 1) : Math.max(0, Math.min(E - 1, C.sel + T)));
  }
  pickCard(T) {
    const C = this.cardMode;
    if (!C || this.time.now < (C.lockUntil ?? 0)) return;
    const E = C.offers[T];
    E && ((this.cardMode = null), this.closeModal(!0), C.pick(E.def.id), sound.play("buff"));
  }
  rerollCards() {
    const T = this.cardMode;
    if (!T || !T.reroll || this.time.now < (T.lockUntil ?? 0)) return;
    const C = T.reroll();
    if (!C || !C.length) {
      sound.play("error");
      return;
    }
    ((T.offers = C),
      (T.sel = -1),
      (this.modal = this.modal.filter((E) => !T.objs.includes(E))),
      this.buildCards(),
      sound.play("portal"));
  }
  levelUpFx(T) {
    (this.tweens.add({ targets: this.lvText, scale: { from: 1.5, to: 1 }, duration: 420, ease: "Back.easeOut" }),
      this.tweens.add({ targets: this.xpBar, alpha: 0.2, duration: 80, yoyo: !0, repeat: 3 }));
  }
  closeModal(T = !0) {
    // 일시정지 흐림 풀기
    try {
      this._pauseBlur && (this.run?.cameras?.main?.postFX?.remove(this._pauseBlur), (this._pauseBlur = null));
    } catch (e) {}
    for (const C of this.modal) C.destroy();
    ((this.modal = []),
      (this.modalOpen = !1),
      (this._pauseOpen = !1),
      (this.modalBtns = []),
      (this.modalSel = -1),
      (this.cardMode = null),
      (this.choiceCancel = null),
      T && this.scene.resume("Run"),
      sound.play("close"));
  }
  choice(T, C, E) {
    if (this.modalOpen) return;
    this.openModal();
    const main = E.slice(0, -1),
      cancel = E[E.length - 1],
      n = Math.max(1, main.length),
      gap = 8,
      cw = Math.min(138, Math.floor((GAME_W - 60 - gap * (n - 1)) / n)),
      ch = 150,
      PW = Math.max(300, n * cw + (n - 1) * gap + 40),
      PH = ch + 110,
      px = (GAME_W - PW) / 2,
      py = (GAME_H - PH) / 2,
      bg = this.add.rectangle(-480, -320, GAME_W + 960, GAME_H + 640, 0x08060c, 0.66).setOrigin(0).setDepth(90).setInteractive(),
      sheet = mkPanel(this, px, py, PW, PH, "ui_panel_gold").setDepth(91),
      title = mkText(this, GAME_W / 2, py + 10, T, "big", INK.text).setOrigin(0.5, 0).setDepth(92),
      sub = mkText(this, GAME_W / 2, py + 30, C, "tiny", INK.textDim).setOrigin(0.5, 0).setDepth(92),
      rule = this.add.rectangle(px + 16, py + 44, PW - 32, 1, 0x7a5434).setOrigin(0).setDepth(92);
    this.modal.push(bg, sheet, title, sub, rule);
    this.choiceCancel = () => (this.closeModal(!0), cancel.cb());
    const x0 = (GAME_W - (n * cw + (n - 1) * gap)) / 2,
      y0 = py + 52;
    main.forEach((e, r) => {
      const off = e.enabled === !1,
        x = x0 + r * (cw + gap),
        fire = () => {
          if (off) return void sound.play("error");
          (this.closeModal(!0), e.cb());
        },
        card = this.add
          .nineslice(x, y0, "ui_inner", void 0, cw, ch, 4, 4, 4, 4)
          .setOrigin(0)
          .setDepth(92)
          .setInteractive({ useHandCursor: !0 }),
        glow = this.add.rectangle(x + cw / 2, y0 + ch / 2, cw - 2, ch - 2).setStrokeStyle(2, 0xc88a20).setDepth(93).setVisible(!1),
        medal = this.add.image(x + cw / 2, y0 + 34, "ui_medal").setDepth(93).setScale(0.9),
        objs = [card, glow, medal];
      if (e.icon) {
        const ic = this.add.image(x + cw / 2, y0 + 34, e.icon).setDepth(94).setScale(2);
        (e.tint !== void 0 && ic.setTint(e.tint), objs.push(ic));
      }
      const lab = mkText(this, x + cw / 2, y0 + 66, e.label, "small", off ? INK.textDim : INK.text, { align: "center", wordWrap: { width: cw - 12, useAdvancedWrap: !0 } }).setOrigin(0.5, 0).setDepth(94),
        des = mkText(this, x + cw / 2, y0 + 70 + lab.height, e.desc ?? "", "tiny", INK.textDim, { align: "center", wordWrap: { width: cw - 14, useAdvancedWrap: !0 } }).setOrigin(0.5, 0).setDepth(94);
      objs.push(lab, des);
      for (const o of objs) o.setData("y0", o.y);
      off && (card.setTint(0xb0a090), medal.setTint(0x8a7a6a));
      const btn = {
        enabled: !off,
        container: objs,
        setSelected: (v) => {
          glow.setVisible(v);
          card.setTexture(v ? "ui_inner_sel" : "ui_inner");
          for (const o of objs) o.y = o.getData("y0") - (v ? 4 : 0);
        },
      };
      card.on("pointerover", () => {
        const k = this.modalBtns.findIndex((m) => m.b === btn);
        ((this.modalSel = k), this.modalBtns.forEach((m, i) => m.b.setSelected(i === k)));
      });
      card.on("pointerdown", fire);
      (this.modal.push(...objs), this.addModalBtn(btn, fire));
    });
    const cb = mkButton(this, GAME_W / 2 - 70, py + PH - 32, 140, 20, cancel.label, () => this.choiceCancel(), { depth: 92, small: !0 });
    (this.modal.push(...cb.container), this.addModalBtn(cb, () => this.choiceCancel()));
    this.modalSel = 0;
    this.modalBtns[0] && this.modalBtns[0].b.setSelected(!0);
  }
  // 일시정지 (2026-11-28 다듬기 4-5): 뒤 화면을 흐리게 · 가운데 철 테두리 패널 · 리본 제목 · 지역 이름 · 계속/지도/운명 보드/설정
  openPause(view = "main") {
    view === "main" && globalThis.__fgGear && (view = "settings"); // 모바일 톱니 단추 (forge/touch.js)
    globalThis.__fgGear = 0;
    if (this.modalOpen && !this._pauseOpen) return;
    this._pauseOpen ? this.clearPauseUI() : (this.openModal(), (this._pauseOpen = !0));
    try {
      const cam = this.run?.cameras?.main;
      cam?.postFX && !this._pauseBlur && (this._pauseBlur = cam.postFX.addBlur(1, 2, 2, 1.2));
    } catch (e) {}
    // 알비온식 어두운 대화창 (2026-11-28)
    const L = view === "settings"
      ? [...settingsRows(this).map((e) => ({ label: e.label, fn: (P) => (e.apply(), P.set(e.label())) })), { label: () => "◀  돌아가기", back: !0, fn: () => (globalThis.__touch?.active ? this.closeModal(!0) : this.openPause("main")) }] // 터치: 바로 게임으로
      : [
          { label: () => "계속하기", primary: !0, fn: () => this.closeModal(!0) },
          { label: () => "지도", fn: () => (this.closeModal(!0), FG.toggleMapHud?.(this)) },
          { label: () => "운명 보드", fn: () => (this.closeModal(!0), FG.toggleDestiny(this)) },
          { label: () => "설정", fn: () => this.openPause("settings") },
        ];
    FG.pauseUI(this, view, L);
    this.modalSel = 0;
    this.modalBtns[0]?.b.setSelected(!0);
  }
  clearPauseUI() {
    for (const C of this.modal) C.destroy();
    ((this.modal = []), (this.modalBtns = []), (this.modalSel = -1));
  }

  updateBuildWidgets(T) {
    const C = this.run.build;
    if (!C) return;
    const E = xpForLevel(C.level),
      R = (this.frXpMax ?? 166) * Math.min(1, C.xp / E);
    if (
      ((this.xpBar.width += (R - this.xpBar.width) * Math.min(1, T * 12)),
      C.level !== this.lastLevel && ((this.lastLevel = C.level), (this.xpBar.width = 0)),
      this.lvText.setText(`Lv ${C.level}${C.pending > 0 ? " ▲" : ""}`),
      C.streak >= 3)
    ) {
      const m = Math.round(Math.min(0.5, Math.floor(C.streak / 10) * 0.1) * this.run.player.run.streakMult * 100);
      (this.streakText
        .setText(`${C.streak} 연속 처치${m > 0 ? `  보상 +${m}%` : ""}`)
        .setAlpha(Math.min(1, C.streakT * 1.5)),
        this.streakText.setColor(C.streak >= 30 ? "#ff5a4a" : C.streak >= 10 ? INK.orange : INK.text));
    }
    this.streakText.setAlpha(0); // 처치로 뜨는 글은 쓰지 않는다 (2026-12-01)
    const h = C.relics.join(",");
    if (h !== this.relicSig) {
      this.relicSig = h;
      for (const m of this.relicIcons) m.destroy();
      ((this.relicIcons = []),
        C.relics.forEach((m, t) => {
          const a = PERK_BY_ID[m];
          if (!a) return;
          const v = 14 + (t % 12) * 17,
            o = 12 + Math.floor(t / 12) * 17;
          this.relicIcons.push(
            this.add.image(v, o, `perkbadge_${a.rarity}`).setScale(0.85),
            this.add.image(v, o, `perk_${a.icon}`).setTint(a.color).setScale(0.8),
          );
        }));
    }
  }
  updateProgress(T, C, E) {
    if (!E && FG.zoneProgress(this)) return;
    const R = regionAt(T),
      h = !E;
    for (const n of [this.progBg, this.progFill, this.progSkull, this.progText]) n.setVisible(h);
    if (!h) {
      this.progBest.setVisible(!1);
      return;
    }
    const m = Math.max(1, R.end - R.start),
      t = Math.max(0, Math.min(1, (T - R.start) / m));
    this.progFill.width = (this.progBg.width - 2) * t;
    const a = (C - R.start) / m;
    this.progBest.setVisible(a > 0 && a < 1).setX(this.progBg.x + this.progBg.width * a);
    const v = this.run.bossDefeated.has(chunkOfDist(R.end));
    this.progSkull.setAlpha(v ? 0.35 : 1);
    const o = Math.max(0, Math.ceil(R.end - T));
    this.progText.setText(v ? `다음 지역까지 ${fmtNum(o)}m` : `보스까지 약 ${fmtNum(Math.max(0, o - 40))}m`);
  }
  update(T, C) {
    const E = C / 1e3,
      R = this.run;
    if (!R || !R.player) return;
    FG.hudUpdate(this);
    if ((this.pad.poll(), this.modalOpen && this.cardMode)) {
      const s = this.pad.navX();
      (s && this.moveCard(s),
        this.pad.justDown(PAD_BTN.A) && this.cardMode.sel >= 0
          ? this.pickCard(this.cardMode.sel)
          : this.pad.justDown(PAD_BTN.Y) && this.rerollCards());
    } else if (this.modalOpen) {
      const s = this.pad.navY() || this.pad.navX();
      (s && this.moveSel(s),
        this.pad.justDown(PAD_BTN.A) && this.activateSel(),
        (this.pad.justDown(PAD_BTN.B) || this.pad.justDown(PAD_BTN.START)) && this.cancelModal());
    }
    const h = R.player;
    (this.hpBar.set(h.hp / h.maxHp, E), this.hpText.setText(`${Math.ceil(h.hp)} / ${h.maxHp}`));
    const m = Math.floor(R.dist);
    FG.zoneHudText(this, R) || this.distText.setText(`${fmtNum(m)}m`);
    const t = Math.max(R.run.prevBest, Math.floor(R.maxDist)),
      a = R.nextMilestone();
    (((t) => this.bestText.style.color !== t && this.bestText.setColor(t))(R.maxDist > R.run.prevBest && R.run.prevBest > 0 ? INK.gold : INK.textDim),
      this.goldText.setText(fmtNum(R.run.gold + R.run.milestoneGold + (save.data.gold ?? 0))),
      (this.goldScale = Math.max(1, this.goldScale - E * 2)),
      this.goldText.setScale(this.goldScale),
      this.goldIcon.setScale(this.goldScale),
      this.killText.setText(`처치 ${R.run.kills}  ·  ${R.currentRegion().name}`));
    const v = h.weapons;
    for (let s = 0; s < 2; s++) {
      const u = v.ids[s],
        d = this.wSlots[s];
      if (
        (u !== this.lastW[s] &&
          ((this.lastW[s] = u ?? ""),
          u ? (d.icon.setTexture(`w_${u}`).setVisible(!0).setRotation(-0.785), fitScale(d.icon, 26)) : d.icon.setVisible(!1)),
        d.bg.setTexture(v.slot === s && u ? "ui_slot_sel" : "ui_slot"),
        d.key.setAlpha(u ? 1 : 0.3),
        d.star.setVisible(!!u && h.run.evo.includes(`evo_${u}`)),
        u)
      ) {
        const f = v.specialCooldownMax(u),
          c = f > 0 ? (v.specialCd[u] ?? 0) / f : 0;
        d.cd.setVisible(c > 0).setSize(20, 20 * c);
      } else d.cd.setVisible(!1);
    }
    this.armorIcon.setTexture(`icon_a_${h.stats.armorId}`);
    const o = h.skills,
      n = o.slots.join(",") + save.data.skillSlots;
    (n !== this.lastSkills &&
      ((this.lastSkills = n),
      o.slots.forEach((s, u) => {
        const d = this.sSlots[u],
          f = u >= save.data.skillSlots;
        (d.lock.setVisible(f),
          d.icon.setVisible(!!s && !f),
          s && d.icon.setTexture(`icon_s_${s}`),
          d.bg.setAlpha(f ? 0.5 : 1));
      })),
      o.slots.forEach((s, u) => {
        const d = this.sSlots[u];
        if (!s) {
          (d.cd.setVisible(!1), d.cdText.setText(""));
          return;
        }
        const f = o.cds[u] / Math.max(0.01, o.maxCds[u]);
        (d.cd.setVisible(f > 0).setSize(20, 20 * f),
          d.cdText.setText(o.cds[u] > 0 ? (o.cds[u] >= 1 ? String(Math.ceil(o.cds[u])) : o.cds[u].toFixed(1)) : ""));
      }));
    const i = [];
    for (const s of h.buffs.values())
      s.icon && s.t < 9999
        ? i.push({ icon: `icon_b_${s.icon}`, f: s.t / s.max })
        : s.icon && i.push({ icon: `icon_b_${s.icon}`, f: 1 });
    for (const [s, u] of h.statuses.map)
      ["burn", "poison", "chill"].includes(s) && i.push({ icon: `icon_b_${s}`, f: Math.min(1, u.t / 4) });
    for (h.run.atkPct > 0 && i.push({ icon: "icon_b_atk", f: 1 }); this.buffIcons.length < i.length;) {
      const s = this.buffIcons.length;
      this.buffIcons.push({
        img: this.add.image(14 + s * 13, GAME_H - 94, "icon_b_atk"), // 왼쪽 위는 의뢰 목록 자리
        bar: this.add.rectangle(9 + s * 13, GAME_H - 88, 10, 2, 16777215).setOrigin(0, 0),
      });
    }
    this.buffIcons.forEach((s, u) => {
      const d = i[u];
      (s.img.setVisible(!!d),
        s.bar.setVisible(!!d),
        d && (s.img.setTexture(d.icon), (s.bar.width = 10 * Math.max(0, d.f))));
    });
    const e = R.boss,
      r = !!e && !e.dead;
    (this.bossName.setVisible(r),
      this.bossBar.setVisible(r),
      this.bossMark.setVisible(r),
      this.updateProgress(m, R.run.prevBest, r),
      e &&
        r &&
        (this.bossName.setText(`${e.def.name}${e.phase === 2 ? "  · 분노" : ""}`),
        this.bossBar.set(e.hp / e.maxHp, E)));
    let l = 36;
    for (let s = this.toasts.length - 1; s >= 0; s--) {
      const u = this.toasts[s];
      ((u.life -= E), u.life <= 0 && (u.t.destroy(), this.toasts.splice(s, 1)));
    }
    for (const s of this.toasts) (s.t.setY(l), s.t.setAlpha(Math.min(1, s.life * 2)), (l += 13));
    this.updateBuildWidgets(E);
  }
}
