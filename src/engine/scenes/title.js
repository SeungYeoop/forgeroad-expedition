// Title 장면
import Phaser from "phaser";
import * as FG from "../../forge/glue.js";
import { ZONE_BOSSES } from "../../forge/bestiary.js";
import { defField } from "../consts.js";
import { save } from "../save.js";
import { sound } from "../sound.js";
import { InputPad, PAD_BTN } from "../input.js";
import { SettingsPanel } from "../panels.js";
import { HUB_FLOOR_Y } from "./hub.js";
import { bootRest, bootRestSoon, bootRestWait } from "./boot.js";
import { sndAhead } from "../../forge/audsamp.js";
import { COVER, dreamGate, dreamPrep } from "../../forge/dreamgate.js";

export class TitleScene extends Phaser.Scene {
  constructor() {
    super("Title");
    defField(this, "layers", []);
    defField(this, "recovered", null);
    defField(this, "started", !1);
    defField(this, "pad");
  }
  init(T) {
    ((this.recovered = (T == null ? void 0 : T.recovered) ?? null), (this.started = !1));
  }
  create() {
    this.layers = [];
    this.panelOpen = null;
    this.menuSel = 0;
    this.wipeArmed = false;
    this.wipeTimer = null;
    // 새 타이틀 (2026-11-28): 거점 마을 배경 · 단조 로고 · 철판 메뉴 (forge/title2.js)
    const items = [
      { label: save.data.fr?.snap ? "이어 하기" : "모험 시작", sub: "", primary: true, act: () => this.go() },
      { label: "기록 게시판", sub: "", col: 0, act: () => this.openPanel(() => new (FG.panels().Board)(this, () => this.closePanel())) },
      { label: "설정", sub: "", col: 1, act: () => this.openPanel(() => new SettingsPanel(this, () => this.closePanel(), () => {})) },
      // 초기화 바로 뒤(아직 새 저장 그대로)에는 지운 저장을 되살리는 단추가 된다
      { label: save.canUnwipe() ? "되살리기" : "초기화", sub: "", small: true, half: 1,
        act: () => {
          if (save.canUnwipe()) {
            save.unwipe() && this.scene.restart({ recovered: null });
            return;
          }
          if (!this.wipeArmed) {
            this.wipeArmed = true;
            this.menu[3].P.set("한 번 더");
            this.wipeTimer = this.time.delayedCall(4000, () => this.cancelWipe());
            sound.play("error");
            return;
          }
          save.reset();
          this.scene.restart({ recovered: null });
        } },
    ];
    // 테스트 모드: 저장을 복사한 놀이터 — 스탯 · 적 · 아이템을 마음대로 (forge/glue/testmode.js)
    items.push({ label: "테스트 모드", sub: "", small: true, half: 0, act: () => this.testMode() });
    // 맵 갤러리(모든 구역 지도 그림, 새 탭)는 개발 중에만 — 배포판 플레이어에게는 안 보임 · 작은 단추 아래 줄
    import.meta.env.DEV && items.push({ label: "맵 갤러리", sub: "", small: true, half: 0, row: 1, act: () => window.open("map-gallery.html", "_blank") });
    const T2 = FG.buildTitle(this, {
      ground: HUB_FLOOR_Y,
      items,
      version: "v0.2",
      stats: { runs: save.data.runs ?? 0, gold: save.data.gold ?? 0, zones: FG.seenCount?.() ?? 0, zonesMax: 48, bosses: ZONE_BOSSES.filter((b) => (save.data.bossKills?.[b.id] ?? 0) > 0).length, bossesMax: ZONE_BOSSES.length },
      onPick: (i, act) => { if (this.panelOpen || this.started) return; this.pick(i); act && this.activate(); },
    });
    this.t2 = T2;
    this.menu = items.map((m, i) => ({ ...m, P: T2.menu[i] }));
    this.subText = T2.sub;
    // 아무 키나 누르면 시작 연출 건너뛰기
    // 타이틀 음악 (오디오가 아직 꺼져 있으면 첫 클릭 · 키 때 시작)
    sound.playMusic("title", { root: 62, scale: [0, 2, 4, 5, 7, 9, 11], tempo: 80, wave: "triangle", mood: 9, hub: !0 });
    this.input.keyboard.on("keydown", () => T2.isDone() || T2.finish());
    this.input.on("pointerdown", () => T2.isDone() || T2.finish());
    this.pick(0, true);
    const key = (k, f) => this.input.keyboard.on("keydown-" + k, () => { if (!this.panelOpen && !this.started) f(); });
    // 메뉴가 가로로 놓인 시안(C)은 화면 순서대로 움직인다
    const order = T2.order ?? this.menu.map((_, i) => i);
    const move = (d) => this.pick(order[(order.indexOf(this.menuSel) + d + order.length) % order.length]);
    key("UP", () => move(-1));
    key("W", () => move(-1));
    key("DOWN", () => move(1));
    key("S", () => move(1));
    key("LEFT", () => move(-1));
    key("RIGHT", () => move(1));
    key("ENTER", () => this.activate());
    key("SPACE", () => this.activate());
    this.pad = new InputPad(this);
    bootRestSoon(this); // 미룬 그림 굽기 (연출이 끝난 뒤)
    this.time.delayedCall(1500, () => this.started || FG.resumeAhead(this)); // 이어 할 자리를 미리
    this.time.addEvent({ delay: 500, startAt: -2900, repeat: 1, callback: () => this.started || (dreamPrep(1), sndAhead()) }); // 들어가는 연출 그림을 미리
    sound.prime(); // 소리 엔진 준비 (뒤 스레드)
    // (어둠에서 밝아지는 연출은 title2가 한다)
  }
  cancelWipe() {
    this.wipeArmed = false;
    this.wipeTimer?.remove();
    this.wipeTimer = null;
    this.menu[3].P.set(this.menu[3].label);
    this.paintMenu();
  }
  paintMenu() {
    this.menu.forEach((m, i) => m.P?.select(i === this.menuSel));
  }
  pick(i, quiet) {
    if (this.wipeArmed && i !== 3) this.cancelWipe();
    const changed = this.menuSel !== i;
    this.menuSel = i;
    this.subText.setText(this.menu[i].sub);
    this.paintMenu();
    if (!quiet && changed) sound.play("click");
  }
  activate() {
    this.panelOpen || this.started || this.menu[this.menuSel].act();
  }
  openPanel(f) {
    bootRest(this);
    (sound.resume(), (this.panelOpen = f()));
  }
  closePanel() {
    (this.panelOpen = null);
  }
  testMode() {
    this.started ||
      ((this.started = !0),
      sound.resume(),
      sound.play("portal"),
      this.leave(() => FG.enterTestMode(this)));
  }
  // 들어가는 연출이 덮이는 동안 남은 준비를 같이 하고, 둘 다 끝나면 넘어간다
  leave(next) {
    let wait = 2;
    const ok = () => --wait || next();
    this.t2.leave();
    dreamGate(this);
    this.time.delayedCall(COVER, ok);
    bootRestWait(this, ok);
  }
  go() {
    this.started ||
      ((this.started = !0),
      sound.resume(),
      sound.play("portal"),
      this.recovered || FG.resumeAhead(this, 1),
      this.leave(() => (this.recovered ? this.scene.start("Result", { result: this.recovered }) : this.scene.start(save.data.fr?.snap ? "Run" : "Hub"))));
  }
  update(time) {
    FG.titleUpdate(this);
    this.pad.poll();
    if (this.panelOpen || this.started) return;
    const direction = this.pad.navY() || this.pad.navX();
    if (direction) this.pick((this.menuSel + direction + this.menu.length) % this.menu.length);
    if (this.pad.justDown(PAD_BTN.A) || this.pad.justDown(PAD_BTN.START)) this.activate();
  }
}
