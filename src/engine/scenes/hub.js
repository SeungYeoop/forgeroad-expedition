// Hub 장면(거점) · 허수아비
import Phaser from "phaser";
import * as FG from "../../forge/glue.js";
import { bootRest } from "./boot.js";
import * as K from "../../forge/keys.js";
import { GAME_H, GAME_W, INK, defField } from "../consts.js";
import { ACH_BY_ID } from "../data/progress.js";
import { save } from "../save.js";
import { sound } from "../sound.js";
import { fmtNum, mkPanel, mkText } from "../ui.js";
import { InputPad, PAD_BTN, mouseTracker } from "../input.js";
import { makeBody } from "../world.js";
import { StatusEffects } from "../status.js";
import { Player } from "../player.js";
import { Fx, Projectiles } from "../fx.js";
import { emptyInput } from "../settings.js";
import { SettingsPanel } from "../panels.js";

export const HUB_FLOOR_Y = 252;

let hubWidth = 3370;

 // 거점 너비 (hub4 HUB_W와 같게 · 길드 홀 안에서는 홀 너비)
class HubCollider {
  move(S, T) {
    ((S.x += S.vx * T),
      (S.y += S.vy * T),
      (S.onGround = !1),
      (S.hitWall = 0),
      S.y >= HUB_FLOOR_Y && ((S.y = HUB_FLOOR_Y), (S.vy = 0), (S.onGround = !0), (S.groundCode = 1)),
      S.x < 20 && ((S.x = 20), (S.vx = 0), (S.hitWall = -1)),
      S.x > hubWidth - 20 && ((S.x = hubWidth - 20), (S.vx = 0), (S.hitWall = 1)));
  }
  solidAtPx(S, T) {
    return T >= HUB_FLOOR_Y || S < 16 || S > hubWidth - 16;
  }
}

class TrainingDummy {
  constructor(S, T) {
    defField(this, "kind", "object");
    defField(this, "dead", !1);
    defField(this, "statuses", new StatusEffects());
    defField(this, "hp", 1e9);
    defField(this, "maxHp", 1e9);
    defField(this, "body");
    defField(this, "sprite");
    defField(this, "total", 0);
    defField(this, "window", []);
    ((this.body = makeBody(T, HUB_FLOOR_Y, 16, 28)),
      (this.sprite = S.add
        .sprite(T, HUB_FLOOR_Y + 1, "dummy", 0)
        .setOrigin(0.5, 1)
        .setDepth(8)));
  }
  defense() {
    return 0;
  }
  receive(S, T, C) {
    return (
      this.sprite.setFrame(1),
      this.sprite.scene.time.delayedCall(90, () => this.sprite.setFrame(0)),
      this.window.push({ t: this.sprite.scene.time.now, d: S }),
      S
    );
  }
  dps(S) {
    return ((this.window = this.window.filter((T) => S - T.t < 3e3)), this.window.reduce((T, C) => T + C.d, 0) / 3);
  }
}

export class HubScene extends Phaser.Scene {
  constructor() {
    super("Hub");
    defField(this, "isHub", !0);
    defField(this, "fx");
    defField(this, "collider", new HubCollider());
    defField(this, "player");
    defField(this, "projectiles");
    defField(this, "dummy");
    defField(this, "facilities", []);
    defField(this, "keys");
    defField(this, "inp", emptyInput());
    defField(this, "panelOpen", null);
    defField(this, "prompt");
    defField(this, "promptBg");
    defField(this, "goldText");
    defField(this, "bestText");
    defField(this, "dpsText");
    defField(this, "bg", []);
    defField(this, "leaving", !1);
    defField(this, "near", null);
    defField(this, "nearSt", null);
    defField(this, "rmbHeld", !1);
    defField(this, "pad");
    defField(this, "mouseT", { t: -1e9 });
    defField(this, "closedAt", -1e9);
    defField(this, "toastY", 0);
  }
  get ph() {
    return this;
  }
  // DATA.hall: 길드 홀 실내 · DATA.from: 길드 문으로 나옴
  create(DATA) {
    bootRest(this); // 미룬 그림이 아직이면 여기서 마저
    var n;
    const HALL = (this.inHall = !!DATA?.hall); this.sys.settings.data = {};
    (this._ahT = this._ahAll = this._duelGo = void 0);
    // 세 층 (2026-12-11): DATA.floor로 오거나, 탐험에서 돌아온 방향(위 = 하늘 정원 · 아래 = 지하 공방)으로 정한다
    const ARR = HALL || DATA?.floor || DATA?.from ? null : FG.hubArrival();
    const FLOOR = HALL ? null : DATA?.floor ?? ARR?.[0] ?? "ground";
    this.hubFloor = FLOOR;
    hubWidth = HALL ? FG.HALL_W : FG.hubFloorW(FLOOR);
    ((this.leaving = !1),
      (this.panelOpen = null),
      (this.bg = []),
      (this.closedAt = -1e9),
      (this.toastY = 0),
      (this.pad = new InputPad(this)),
      (this.mouseT = mouseTracker(this)));
    // 새 거점: 불씨 마을
    const H2 = HALL ? FG.buildHall(this, HUB_FLOOR_Y) : FG.buildHub(this, HUB_FLOOR_Y, FLOOR);
    ((this.h2 = H2), (this.fx = new Fx(this)), (this.projectiles = new Projectiles(this)));
    const dz = H2.facilities.find((f) => f.dummyX);
    this.dummy = new TrainingDummy(this, dz ? dz.dummyX : -400);
    const P = () => FG.panels(),
      cl = () => this.onPanelClose(),
      OPEN = {
        forge: () => new (P().FrShop)(this, cl, ["weapon"], "대장간"),
        armory: () => new (P().FrShop)(this, cl, ["armor"], "방어구 상점 · 방어구"),
        // 제작 거리 (2026-12-11): 정제 · 약 · 음식
        smelt: () => new (P().Craft)(this, cl, "smelt"),
        mason: () => new (P().Craft)(this, cl, "mason"),
        lumber: () => new (P().Craft)(this, cl, "lumber"),
        tan: () => new (P().Craft)(this, cl, "tan"),
        loom: () => new (P().Craft)(this, cl, "loom"),
        apoth: () => new (P().Craft)(this, cl, "apoth"),
        kitchen: () => new (P().Craft)(this, cl, "kitchen"),
        destiny: () => (FG.toggleDestiny(this), null),
        dojo: () => new (P().FrShop)(this, cl, ["skill"], "기술 도장 · 스킬"),
        lab: () => new (P().FrShop)(this, cl, ["magic"], "마법 연구소 · 마법"),
        // 창고: 알비온식 창고 (왼쪽 창고 · 오른쪽 가방, 2026-11-28)
        wardrobe: () => (FG.openStashHub(this), null),
        // 융합로: 융합은 거점에서만 (2026-11-29)
        fuse: () => (FG.openFuseHub(this), null),
        // 판매소: 파는 곳은 여기뿐 (2026-11-29)
        market: () => (FG.openSellHub(this), null),
        // 모험가 길드 (2026-11-30)
        guild: () => (this.goHall({ hall: 1 }), null),
        hallExit: () => (this.goHall({ from: "G" }), null),
        guildBoard: () => FG.openGuildBoard(this, cl),
        guildDesk: () => FG.openGuildDesk(this, cl),
        guildAppraise: () => (FG.openAppraiseHub(this), null),
        guildTavern: () => FG.openGuildTavern(this, cl),
        guildMap: () => FG.openGuildMap(this, cl),
        guildYard: () => FG.openGuildYard(this, cl),
        guildPlates: () => FG.openGuildPlates(this, cl),
        exit: () => (this.startRun(), null),
        // 층 사이 (승강기 · 계단): 짧게 어두워졌다가 그 층의 돌아오는 문 앞으로
        toSky: () => (this.goFloor("sky"), null),
        toUnder: () => (this.goFloor("under"), null),
        toGround: () => (this.goFloor("ground"), null),
        // 갈림길 요새: 네 갈래 출구 (그 방향 이웃 구역에서 탐험 시작)
        exitL: () => (FG.setHubDest("L"), this.startRun(), null),
        exitR: () => (FG.setHubDest("R"), this.startRun(), null),
        exitU: () => (FG.setHubDest("U"), this.startRun(), null),
        exitD: () => (FG.setHubDest("D"), this.startRun(), null),
      };
    // 기록 게시판은 풍경으로만 (12/20: 상호작용 없음 — 이름표 · 작은 지도 표시도 없다)
    this.facilities = H2.facilities.filter((f) => f.id !== "board").map((f) => ({ ...f, open: OPEN[f.id] }));
    // 귀환으로 왔으면 빛기둥 도착 연출
    HALL || this.time.delayedCall(80, () => FG.hubArrivalFx(this));
    K.onPress(this, "destiny", () => this.panelOpen || FG.toggleDestiny(this));
    // 거점에서도 가방 (2026-11-28)
    this.input.keyboard.addCapture("TAB");
    K.onPress(this, "bag", () => FG.tabHub(this));
    const a = FG.hubStats(this);
    ((this.player = new Player(this, a, HALL ? (DATA.at ? FG.hallAt(DATA.at) : FG.hallAt("door") + 40) : DATA?.from === "G" ? FG.guildDoorX : DATA?.floor ? this.floorDoorX(H2, DATA.back) : ARR ? ARR[1] : 1150, HUB_FLOOR_Y)),
      (this.player.facing = HALL ? 1 : -1),
      // 왼쪽 위 돈·기록 라벨은 쓰지 않는다 (2026-11-28 · 돈은 가방[Tab]에서)
      mkPanel(this, 4, 4, 150, 34, "ui_hud_gold").setScrollFactor(0).setDepth(100).setVisible(!1),
      this.add.image(16, 15, "icon_gold").setScrollFactor(0).setDepth(101).setVisible(!1),
      (this.goldText = mkText(this, 26, 8, "", "body", "#ffd84a").setScrollFactor(0).setDepth(101).setVisible(!1)),
      this.add.image(16, 29, "icon_flag").setScrollFactor(0).setDepth(101).setVisible(!1),
      (this.bestText = mkText(this, 26, 23, "", "tiny", "#f2e6c4").setScrollFactor(0).setDepth(101).setVisible(!1)),
      (this.dpsText = mkText(this, this.dummy.body.x ?? 760, HUB_FLOOR_Y - 52, "", "tiny", INK.orange, { stroke: "#140e18", strokeThickness: 3 })
        .setOrigin(0.5)
        .setDepth(9)),
      (this.promptBg = this.add
        .nineslice(0, 0, "ui_hud_panel", void 0, 80, 18, 6, 6, 6, 6)
        .setOrigin(0.5)
        .setDepth(50)
        .setVisible(!1)),
      (this.prompt = mkText(this, 0, 0, "", "small", "#f2e6c4").setOrigin(0.5).setDepth(51).setVisible(!1)),
      (this.nearSt = FG.hubNearMark(this)));
    const v = mkText(this, GAME_W - 6, 6, "", "tiny", INK.textDim, {
      stroke: "#140e18",
      strokeThickness: 3,
    })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(100);
    (save.data.runs > 3 && v.setAlpha(0.5),
      save.loadError &&
        (mkText(this, GAME_W / 2, 50, save.loadError, "small", INK.red)
          .setOrigin(0.5)
          .setScrollFactor(0)
          .setDepth(100),
        (save.loadError = null)),
      void 0); // 시작 안내판은 띄우지 않는다 (2026-11-29)
    const o = Phaser.Input.Keyboard.KeyCodes;
    ((this.keys = this.input.keyboard.addKeys({
      A: o.A,
      D: o.D,
      LEFT: o.LEFT,
      RIGHT: o.RIGHT,
      SPACE: o.SPACE,
      W: o.W,
      SHIFT: o.SHIFT,
      E: o.E,
      ONE: o.ONE,
      TWO: o.TWO,
      Q: o.Q,
      R: o.R,
      F: o.F,
      ESC: o.ESC,
    })),
      this.time.delayedCall(700, () => this.checkAchievements()),
      (n = this.input.mouse) == null || n.disableContextMenu(),
      this.cameras.main.setBounds(0, 0, hubWidth, GAME_H),
      this.cameras.main.startFollow(this.player.sprite, !0, 0.12, 0.12, 0, 60),
      this.cameras.main.fadeIn(500),
      sound.setVolumes(save.data.settings.music, save.data.settings.sfx, save.data.settings.amb ?? 0.7),
      sound.playMusic("hub", { root: 62, scale: [0, 2, 4, 5, 7, 9, 11], tempo: 92, wave: "triangle", mood: 9, hub: !0 }),
      FG.hubQuest(this),
      (window.__hub = this));
  }

  targets() {
    return [this.dummy];
  }
  hitTarget(T, C) {
    const E = this.player;
    let R = C.dmg,
      h = !1;
    return (
      !C.noCrit &&
        Math.random() < E.critChance(C.critBonus ?? 0) &&
        ((h = !0), (R *= E.stats.critDamage + (C.weaponId ? E.weapons.mods.critDamage : 0))),
      (R = Math.max(1, Math.round(R))),
      T.receive(R, h, C),
      this.fx.number(T.body.x, T.body.y - T.body.h - 4, h ? `${R}!` : `${R}`, h ? "#ffd84a" : "#ffffff", h),
      this.fx.anim("hitspark", T.body.x, T.body.y - 14, { scale: h ? 1.5 : 1 }),
      sound.play(h ? "crit" : "hit"),
      C.source === "weapon" && this.fx.stop(0.03),
      R
    );
  }
  hurtPlayer(T) {}

  openSettings() {
    (sound.play("click"),
      (this.player.body.vx = 0),
      (this.panelOpen = new SettingsPanel(
        this,
        () => this.onPanelClose(),
        () => {
          ((this.leaving = !0),
            this.cameras.main.fadeOut(400),
            this.time.delayedCall(420, () => this.scene.start("Title", { recovered: null })));
        },
      )));
  }
  checkAchievements() {
    save.grantAchievements().ids.forEach((C, E) => {
      const R = ACH_BY_ID[C];
      this.time.delayedCall(E * 600, () => this.hubToast(`업적 달성: ${R.name}  +${fmtNum(R.gold)}G`));
    });
  }
  hubToast(T) {
    const C = 48 + (this.toastY++ % 4) * 16,
      E = mkText(this, GAME_W / 2, C, T, "small", INK.green, { stroke: "#140e18", strokeThickness: 3 })
        .setOrigin(0.5, 0)
        .setScrollFactor(0)
        .setDepth(160)
        .setAlpha(0);
    (sound.play("levelup"),
      this.tweens.add({
        targets: E,
        alpha: 1,
        duration: 250,
        hold: 2600,
        yoyo: !0,
        onComplete: () => {
          (E.destroy(), (this.toastY = Math.max(0, this.toastY - 1)));
        },
      }));
  }
  onPanelClose() {
    ((this.panelOpen = null),
      (this.closedAt = this.time.now),
      this.checkAchievements(),
      this.player.applyStats(FG.hubStats(this)),
      (this.player.hp = this.player.maxHp));
  }
  // 길드 문: 짧게 어두워졌다가 홀 / 거점으로
  goHall(d) {
    this.leaving ||
      ((this.leaving = !0),
      sound.play("thud", 0.5),
      this.cameras.main.fadeOut(260, 0, 0, 0),
      this.time.delayedCall(280, () => this.scene.restart(d)));
  }
  // 층 옮기기: 가는 층에서 내가 온 층으로 돌아가는 문 앞에 선다
  goFloor(to) {
    this.leaving ||
      ((this.leaving = !0),
      sound.play(to === "sky" ? "dash" : "thud", 0.5),
      this.cameras.main.fadeOut(260, 0, 0, 0),
      this.time.delayedCall(280, () => this.scene.restart({ floor: to, back: this.hubFloor })));
  }
  floorDoorX(H2, back) {
    const want = this.hubFloor === "ground" ? (back === "sky" ? "toSky" : "toUnder") : "toGround", d = H2.facilities.find((f) => f.id === want);
    return d ? d.x + (d.x > hubWidth / 2 ? -46 : 46) : hubWidth / 2;
  }
  // 대장간 강화 모루 (4단계): 상점 · 제작 창의 「강화」 탭에서 연다
  openEnh() {
    this.leaving || FG.openEnhHub(this);
  }
  // 석공장 각인대 (5-6): 석공장 창의 「각인」 탭에서 연다
  openEngr() {
    this.leaving || FG.openEngrHub(this);
  }
  startRun() {
    this.leaving ||
      ((this.leaving = !0),
      sound.play("portal"),
      FG.hubGo(this, FG.hubDest()),
      this.cameras.main.fadeOut(600, 0, 0, 0),
      this.time.delayedCall(650, () => this.scene.start("Run")));
  }
  update(T, C) {
    const E = Math.min(0.05, C / 1e3);
    save.tick(performance.now());
    this.inHall || FG.hubAhead(this, E); // 가까운 문 너머를 미리
    const R = this.keys,
      h = this.input.activePointer,
      m = Phaser.Input.Keyboard.JustDown,
      t = this.inp,
      a = !!this.panelOpen || this.leaving,
      bg = FG.hubBagOpen(this);
    // 키는 조작 키 표(forge/keys.js)에서 (2026-12-10)
    ((t.left = !a && K.isDown("left")),
      (t.right = !a && K.isDown("right")),
      (t.jump = K.justDown("jump") && !a),
      (t.jumpHeld = K.isDown("jump")),
      (t.dash = K.justDown("dash") && !a));
    const v = h.positionToCamera(this.cameras.main);
    // 공격을 마우스로 하지 않으면 보고 있는 방향으로 조준 (2026-12-10)
    if (K.keyAim() && this.player) {
      const p = this.player, d = t.left ? -1 : t.right ? 1 : p.facing;
      ((v.x = p.cx + d * 120), (v.y = p.body.y - 14));
    }
    ((t.aimX = v.x),
      (t.aimY = v.y),
      (t.attackHeld = !a && !bg && ((K.isDown("attack", 1) && h.y > 40 && !FG.questOver(this, h)) || K.isDown("attack", 0))),
      (t.special = !a && !bg && K.isDown("special") && !this.rmbHeld),
      (t.specialHeld = !a && !bg && K.isDown("special")),
      (this.rmbHeld = K.isDown("special")),
      (t.swap = K.justDown("weapon1") ? 0 : K.justDown("weapon2") ? 1 : -1));
    const sk = [K.justDown("skill1"), K.justDown("skill2"), K.justDown("skill3")];
    t.skills = [!a && !bg && sk[0], !a && !bg && sk[1], !a && !bg && sk[2], !1];
    let o = K.justDown("interact") && !bg; // 상호작용 (2026-11-29)
    let n = m(R.ESC);
    bg && n && (FG.closeBagHub(this), (n = !1));
    const
      i = this.pad;
    if ((i.poll(), i.connected)) {
      const l = this.panelOpen;
      if (l) {
        const s = i.navY();
        (s && l.nav(s),
          i.justDown(PAD_BTN.A)
            ? l.confirm()
            : i.justDown(PAD_BTN.X)
              ? l.secondary()
              : (i.justDown(PAD_BTN.B) || i.justDown(PAD_BTN.START)) && l.close());
      } else if (
        !a &&
        (t.left || (t.left = i.axis.x < -0.35),
        t.right || (t.right = i.axis.x > 0.35),
        t.jump || (t.jump = i.justDown(PAD_BTN.A)),
        t.jumpHeld || (t.jumpHeld = i.down(PAD_BTN.A)),
        t.dash || (t.dash = i.justDown(PAD_BTN.B)),
        t.attackHeld || (t.attackHeld = i.down(PAD_BTN.X)),
        t.special || (t.special = i.justDown(PAD_BTN.Y)),
        i.justDown(PAD_BTN.UP) && (t.swap = this.player.weapons.slot === 0 ? 1 : 0),
        i.justDown(PAD_BTN.LB) && (t.skills[0] = !0),
        i.justDown(PAD_BTN.LT) && (t.skills[2] = !0),
        i.justDown(PAD_BTN.RT) && (t.skills[3] = !0),
        i.justDown(PAD_BTN.RB) && (o = !0),
        i.justDown(PAD_BTN.START) && this.openSettings(),
        i.preferred(this.mouseT.t))
      ) {
        const s = this.player,
          u = s.body.y - 14;
        if (i.aim.x || i.aim.y) ((t.aimX = s.cx + i.aim.x * 120), (t.aimY = u + i.aim.y * 120));
        else {
          const d = t.left ? -1 : t.right ? 1 : s.facing;
          ((t.aimX = s.cx + d * 120), (t.aimY = u));
        }
      }
    }
    (n && !this.panelOpen && !this.leaving && this.time.now - this.closedAt > 150 && this.openSettings(),
      (this.near = null));
    for (const l of this.facilities) Math.abs(l.x - this.player.x) < 58 && (this.near = l);
    if (
      (o &&
        !a &&
        this.near &&
        (sound.play("click"), (this.player.body.vx = 0), (this.panelOpen = this.near.open())),
      FG.hubSkillTick(this, E),
      this.fr && FG.guard(this, !a && !bg && K.isDown("guard") && !(K.isDown("jump") && K.isDown("down"))) && ((t.attackHeld = !1), (t.special = !1), (t.dash = !1)),
      this.player.update(E, t),
      this.projectiles.update(E),
      this.fx.update(E),
      this.fx.hitstop > 0 && (this.fx.hitstop -= E),
      FG.hubNearTick(this, this.nearSt, a ? null : this.near, HUB_FLOOR_Y, E),
      this.near && !a)
    ) {
      // 건물 이름은 늘 띄우지 않고, 가까이 갔을 때만 (2026-12-10)
      const l = this.near.name;
      (this.prompt
        .setText(l)
        .setPosition(this.near.x, HUB_FLOOR_Y - 64)
        .setVisible(!0),
        this.promptBg
          .setSize(this.prompt.width + 12, 16)
          .setPosition(this.near.x, HUB_FLOOR_Y - 64)
          .setVisible(!0));
    } else (this.prompt.setVisible(!1), this.promptBg.setVisible(!1));
    (this.goldText.setText(fmtNum(save.data.gold)), this.bestText.setText(`밟아 본 구역 ${FG.seenCount()} / 48`));
    const e = this.dummy.dps(this.time.now);
    this.dpsText.setText(e > 0 ? `초당 피해 ${e.toFixed(1)}` : "");
    FG.hubParallax(this, this.h2);
    FG.hubQuestTick(this, E);
  }
}
