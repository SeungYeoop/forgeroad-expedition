// Run 장면(탐험)
import Phaser from "phaser";
import * as FG from "../../forge/glue.js";
import { bootRest } from "./boot.js";
import * as SPX from "../../forge/specials.js";
import * as HF from "../../forge/hitfeel.js";
import * as DE from "../../forge/death.js";
import * as K from "../../forge/keys.js";
import * as TP from "../../forge/tierpow.js";
import { tierHit } from "../../forge/fxp.js";
import { CUR as FXCUR } from "../../forge/fxtier.js";
import { VIEW } from "../../forge/view.js";
import { TOUCH, touchAim } from "../../forge/touch.js";
import { CHUNK_TILES, DIST_OFS, FONT_SMALL, GAME_H, GAME_W, OREF, TILE, UGR, WORLD_PX_H, WORLD_ROWS, defField } from "../consts.js";
import { addTex } from "../pixel.js";
import { WEAPON_BY_ID } from "../data/weapons.js";
import { BOSS_BY_ID, MONSTER_BY_ID } from "../data/monsters.js";
import { regionByIndex, regionIndexAt } from "../data/progress.js";
import { save } from "../save.js";
import { AiAsync, BGUP, bakeBg, paintBg } from "../art/backgrounds.js";
import { sound } from "../sound.js";
import { clamp, fmtNum, lerp } from "../ui.js";
import { InputPad, PAD_BTN, mouseTracker } from "../input.js";
import { COMBAT, LOOT_CFG, zoneScaling } from "../rules.js";
import { bakeTiles } from "../levelgen.js";
import { World } from "../world.js";
import { DIST_MILESTONES, ELEM_COLORS, milestoneAt } from "../stats.js";
import { Player } from "../player.js";
import { Fx, Projectiles } from "../fx.js";
import { emptyInput } from "../settings.js";
import { PERK_BY_ID, RARITY4_NAME, REACTIONS, applyReactions, statusFlags } from "../data/perks.js";
import { Pickups, RunEvents } from "../pickups.js";
import { Enemy } from "../enemy.js";
import { Boss } from "../boss.js";
import { RunBuild, SkillFx } from "../runbuild.js";
import { safely } from "../../forge/noflop.js";

const GATE_L = 12,
  GATE_R = 19;

export class RunScene extends Phaser.Scene {
  constructor() {
    super("Run");
    defField(this, "isHub", !1);
    defField(this, "world");
    defField(this, "player");
    defField(this, "fx");
    defField(this, "projectiles");
    defField(this, "gold");
    defField(this, "evm");
    defField(this, "collider");
    defField(this, "enemies", []);
    defField(this, "boss", null);
    defField(this, "bossIntro", !1);
    defField(this, "run");
    defField(this, "killed", new Set());
    defField(this, "enemyHp", new Map());
    defField(this, "bossDefeated", new Set());
    defField(this, "surfaceFlags", { ice: !1, quicksand: !1 });
    defField(this, "maxDist", 0);
    defField(this, "regionIdx", -1);
    defField(this, "bg", null);
    defField(this, "oldBg", null);
    defField(this, "ambient", null);
    defField(this, "vignette");
    defField(this, "weather");
    defField(this, "keys");
    defField(this, "inp", emptyInput());
    defField(this, "camLook", 0);
    defField(this, "camX", 0);
    defField(this, "camY", 0);
    defField(this, "checkpointT", 0);
    defField(this, "dying", !1);
    defField(this, "nextMs", null);
    defField(this, "recordShown", !1);
    defField(this, "recordFlag");
    defField(this, "prompt");
    defField(this, "promptKey");
    defField(this, "gateSprites", new Map());
    defField(this, "arenaLock", null);
    defField(this, "seed", 0);
    defField(this, "pauseReq", !1);
    defField(this, "nextBgPreload", -1);
    defField(this, "timeScale", 1);
    defField(this, "diffCache", zoneScaling(0));
    defField(this, "abandoned", !1);
    defField(this, "build");
    defField(this, "effects");
    defField(this, "levelDelay", 0);
    defField(this, "relicQueue", 0);
    defField(this, "reactCd", new WeakMap());
    defField(this, "lastHitWeapon");
    defField(this, "pad");
    defField(this, "mouseT", { t: -1e9 });
    defField(this, "mouseLock", !1);
    defField(this, "promptKeyText");
  }
  get ph() {
    return this;
  }
  evo(T) {
    return this.player.run.evo.includes(`evo_${T}`) && this.player.weapons.id === T;
  }
  create() {
    bootRest(this); // 미룬 그림이 아직이면 여기서 마저
    var a;
    ((this.enemies = []),
      (this.boss = null),
      (this.bossIntro = !1),
      this.killed.clear(),
      this.enemyHp.clear(),
      this.bossDefeated.clear(),
      (this.dying = !1),
      (this.maxDist = 0),
      (this.regionIdx = -1),
      (this.recordShown = !1),
      this.gateSprites.clear(),
      (this.arenaLock = null),
      (this.bg = null),
      (this.oldBg = null),
      (this.ambient = null),
      (this.timeScale = 1),
      (this.promptKeyText = void 0),
      (this.nextBgPreload = -1),
      (this.checkpointT = 0),
      (this.camLook = 0),
      (this.pauseReq = !1),
      (this._rmbHeld = !1),
      (this.abandoned = !1),
      (this.cleaned = !1),
      (this.mouseLock = !1),
      (this.pad = new InputPad(this)),
      (this.mouseT = mouseTracker(this)));
    const T = () => {
        save.data.settings.autoPause && this.scene.isActive() && !this.dying && (this.pauseReq = !0);
      },
      C = () => {
        ((this.mouseLock = !0), this.pad.poll());
      };
    // 터치(휴대폰 · 패드)는 포커스 잃음으로 멈추지 않는다: 전체 화면이 풀릴 때도 BLUR가 와서 끌다가 일시정지되던 문제 (12/14). 앱을 떠나면 HIDDEN이 멈춘다
    const Tb = () => TOUCH.active || T();
    (this.game.events.on(Phaser.Core.Events.BLUR, Tb),
      this.game.events.on(Phaser.Core.Events.HIDDEN, T),
      this.events.on("resume", C),
      this.events.once("shutdown", () => {
        (this.game.events.off(Phaser.Core.Events.BLUR, Tb),
          this.game.events.off(Phaser.Core.Events.HIDDEN, T),
          this.events.off("resume", C));
      }),
      (this.run = save.beginRun()),
      // 지형은 저장 파일마다 고정 (탐험마다 바뀌지 않는다)
      (this.seed = FG.worldSeed()),
      this.cameras.main.setBackgroundColor("#0b0a10"),
      (this.world = new World(this, this.seed)),
      (this.collider = this.world),
      (this.fx = new Fx(this)),
      (this.projectiles = new Projectiles(this)));
    FG.startRun(this);
    const E = FG.stats(this),
      R = this.world.lx(DIST_OFS) + 8,
      h = (WORLD_ROWS - 6 - UGR) * TILE;
    ((this.player = new Player(this, E, R, h)),
      (this.build = new RunBuild(this.player.run, () => ({
        weaponKinds: this.player.stats.loadout.weapons
          .filter((v) => !!v)
          .map((v) => {
            var o;
            return ((o = WEAPON_BY_ID[v]) == null ? void 0 : o.kind) ?? "melee";
          }),
        weapons: this.player.stats.loadout.weapons.filter((v) => !!v),
        skills: this.player.skills.slots.filter((v) => !!v),
      }))),
      FG.loadProg(this),
      FG.hookBuild(this),
      (this.effects = new SkillFx(this)),
      (this.levelDelay = 0),
      (this.relicQueue = 0),
      (this.gold = new Pickups(
        this,
        this.world,
        (v) => this.addGold(v),
        () => {
          (this.player.heal(this.player.maxHp * 0.12),
            sound.play("heal"),
            this.fx.burst("rise", this.player.cx, this.player.cy, 8, 8454016));
        },
      )),
      (this.evm = new RunEvents(this)),
      (this.world.onLoad = (v) => this.onChunkLoad(v)),
      (this.world.onUnload = (v) => this.onChunkUnload(v)),
      (this.vignette = this.add
        .image(GAME_W / 2, GAME_H / 2, "vignette")
        .setScrollFactor(0)
        .setDepth(80)
        .setAlpha(0)),
      (this.weather = this.add
        .rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 16777215, 0)
        .setScrollFactor(0)
        .setDepth(79)),
      (this.recordFlag = this.add.image(0, 0, "record_flag").setOrigin(0.5, 1).setDepth(6).setVisible(!1)),
      (this.prompt = this.add
        .text(0, 0, "", { fontFamily: FONT_SMALL, fontSize: "10px", color: "#f2e6c4", stroke: "#140e18", strokeThickness: 3 })
        .setOrigin(0, 0.5)
        .setDepth(70)
        .setVisible(!1)),
      (this.promptKey = this.add.image(0, 0, "ui_key").setDepth(70).setVisible(!1)),
      this.add.text(0, 0, "E", {}).setVisible(!1));
    const m = Phaser.Input.Keyboard.KeyCodes;
    ((this.keys = this.input.keyboard.addKeys({
      A: m.A,
      D: m.D,
      W: m.W,
      S: m.S,
      LEFT: m.LEFT,
      RIGHT: m.RIGHT,
      UP: m.UP,
      DOWN: m.DOWN,
      SPACE: m.SPACE,
      SHIFT: m.SHIFT,
      Q: m.Q,
      E: m.E,
      R: m.R,
      F: m.F,
      ONE: m.ONE,
      TWO: m.TWO,
      ESC: m.ESC,
    })),
      (a = this.input.mouse) == null || a.disableContextMenu(),
      this.input.keyboard.on("keydown-ESC", () => {
        // 가방이 열려 있으면 ESC는 가방만 닫는다
        FG.closeOverlays(this) || (this.pauseReq = !0);
      }),
      FG.zoneBegin(this),
      // 첫 배경 · 지형은 구역에 들어설 때(travelTo) 만든다 — 여기서 만들면 바로 버려져 로딩만 길어진다 (12/19)
      ((this.regionIdx = 0), (this.bgBlank = !0)),
      this.computeNextMilestone());
    const t = this.cameras.main;
    ((this.camX = Math.max(this.world.lx(0), this.player.x - GAME_W / 2 + 60)),
      (this.camY = clamp(this.player.body.y - GAME_H * 0.62, 0, WORLD_PX_H - GAME_H)),
      t.setScroll(this.camX, this.camY),
      t.fadeIn(400),
      this.scene.launch("Hud"),
      !1 &&
        this.time.delayedCall(2600, () => {
          var v;
          return (v = this.hud()) == null
            ? void 0
            : v.banner(
                "조작법",
                "A/D 이동 · Space 점프(2단 가능) · ↓ 막기(방패) · Shift 대시 · 좌클릭 공격 · 우클릭 특수 · Q/E 스킬 · R 마법 · Tab 가방·융합 · B 운명 보드 · Esc 일시정지",
                "#80c0ff",
              );
        }),
      this.evm.update(0),
      sound.setVolumes(save.data.settings.music, save.data.settings.sfx, save.data.settings.amb ?? 0.7),
      (window.__run = this));
  }
  hud() {
    const T = this.scene.get("Hud");
    return T && T.scene.isActive() ? T : null;
  }
  currentRegion() {
    return regionByIndex(Math.max(0, this.regionIdx));
  }
  get dist() {
    return Math.max(0, this.world.distAt(this.player.x));
  }
  diffAtPlayer() {
    return this.diffCache;
  }

  onChunkLoad(T) {
    const C = this.world.lx(T.index * CHUNK_TILES),
      E = T.index * CHUNK_TILES - DIST_OFS;
    for (const R of T.spawns) {
      if (this.killed.has(R.id)) continue;
      // 자연 지형은 생성기가 서 있을 자리를 검사해 두었다 (칸 격자는 근사라 쓰지 않는다)
      if (!MONSTER_BY_ID[R.enemy]?.flying && !T.fine) {
        const gx0 = T.index * CHUNK_TILES + R.x;
        let room = !0;
        for (let k = 1; k <= 3; k++) this.world.solid(gx0, R.row - k) && (room = !1);
        if (!room || !this.world.standable(gx0, R.row)) continue;
      }
      const h = MONSTER_BY_ID[R.enemy],
        m = C + R.x * TILE + 8 + (R.ox ?? 0),
        t = R.py != null ? R.py - 1 : R.row * TILE,
        a = new Enemy(this, R.enemy, m, (h.flying, t), Math.max(0, E + R.x), {
          spawnId: R.id,
          traits: R.traits,
          grad: !R.mid, // 맵 안 깊이로 세기 · 정예 (balance.js DEPTH_GRAD)
          homeChunk: T.index,
          hpRatio: this.enemyHp.get(R.id),
          midBoss: R.mid,
          layer: R.layer,
          camp: R.camp,
        });
      R.mid && FG.makeMidBoss(this, a);
      this.enemies.push(a);
      FG.floodSpawn(this, a);
    }
    (T.arena && this.setupArena(T), this.evm.onChunkLoad(T));
  }
  onChunkUnload(T) {
    // 집 칸이 없는 몬스터(불려 나온 졸개 등)는 지금 서 있는 칸이 지워질 때 같이 치운다 — 남겨 두면 지운 칸 위에서 물리를 돌리며 칸 · 구역 설계를 다시 만든다 (2026-12-15)
    const here = (C) => Math.floor(C.body.x / (CHUNK_TILES * TILE)) + this.world.originChunk;
    for (const C of this.enemies)
      C.dead ||
        !(C.opts.homeChunk === T.index || (C.opts.homeChunk == null && !C.isBoss && here(C) === T.index)) ||
        (C.opts.spawnId && this.enemyHp.set(C.opts.spawnId, C.hp / C.maxHp), C.remove());
    ((this.enemies = this.enemies.filter((C) => !C.removed)), this.evm.onChunkUnload(T));
    for (const [C, E] of this.gateSprites) Math.floor(C / CHUNK_TILES) === T.index && (E.destroy(), this.gateSprites.delete(C));
  }
  arenaInfo(T) {
    const C = T.arena.part === 0 ? T.index : T.index - 1;
    return { a0: C, leftGate: C * CHUNK_TILES + GATE_L, rightGate: (C + 1) * CHUNK_TILES + GATE_R, trigger: C * CHUNK_TILES + GATE_L + 3 };
  }
  setupArena(T) {
    const C = this.arenaInfo(T);
    this.bossDefeated.has(C.a0) ||
      (T.arena.part === 1 && (this.world.gates.add(C.rightGate), this.makeGate(C.rightGate, !0)));
  }
  makeGate(T, C) {
    if (this.gateSprites.has(T)) return;
    const R = this.world.groundRowAt(T) * TILE,
      h = this.add
        .sprite(this.world.lx(T), C ? R : R - 96, "gate", 0)
        .setOrigin(0, 1)
        .setDepth(7);
    (h.setData("gy", R), this.gateSprites.set(T, h));
  }
  checkArenaTrigger() {
    var i;
    if (this.boss || this.dying) return;
    const T = this.world.chunkOfLocal(this.player.x),
      C = this.world.gen.get(T);
    if (!C.arena) return;
    const E = this.arenaInfo(C);
    if (this.bossDefeated.has(E.a0) || this.world.gtx(this.player.x) < E.trigger) return;
    (this.world.gates.add(E.leftGate), this.makeGate(E.leftGate, !1));
    const h = this.gateSprites.get(E.leftGate);
    (this.tweens.add({ targets: h, y: h.getData("gy"), duration: 300, ease: "Bounce" }), this.fx.shake(3));
    const m = this.world.lx(E.leftGate + 1),
      t = this.world.lx(E.rightGate),
      a = this.world.groundRowAt(E.trigger) * TILE,
      v = C.arena.boss;
    ((this.boss = new Boss(this, v, t - 80, a, m, t, this.dist)),
      (this.boss.arenaChunk = E.a0),
      (this.arenaLock = { l: m, r: t }),
      (this.bossIntro = !0));
    for (const e of this.enemies) !e.dead && e.cx > m - 20 && e.cx < t + 20 && e.remove();
    this.enemies = this.enemies.filter((e) => !e.removed);
    const o = BOSS_BY_ID[v];
    sound.play("bossRoar");
    const n = this.currentRegion();
    (sound.playMusic(`boss_${v}`, { ...n.music, tempo: n.music.tempo + 24, boss: !0, wave: "sawtooth", seed: 7, region: n.src ?? n.id }),
      (i = this.hud()) == null || i.bossIntro(o.name, o.title),
      this.time.delayedCall(1700, () => {
        this.bossIntro = !1;
      }));
  }
  onBossKilled(T) {
    var m;
    FG.onBossKilled(this, T);
    const C = T.arenaChunk;
    this.bossDefeated.add(C);
    const E = C * CHUNK_TILES + GATE_L,
      R = (C + 1) * CHUNK_TILES + GATE_R;
    (this.world.gates.delete(E), this.world.gates.delete(R));
    for (const t of [E, R]) {
      const a = this.gateSprites.get(t);
      a && this.tweens.add({ targets: a, y: a.getData("gy") - 96, duration: 900, ease: "Sine.easeIn" });
    }
    (this.run.bosses++,
      this.run.bossIds.push(T.def.id),
      this.dropGold(T.cx, T.cy, (FG.BAL.BOSS.gold * FG.BAL.valueOf(1)) / 0.3, !0),
      (this.arenaLock = null),
      this.projectiles.clearEnemy(),
      void 0, // 보스 처치 글은 띄우지 않는다 (2026-12-01)
      this.queueRelic(2.2),
      this.player.heal(this.player.maxHp * 0.3),
      sound.play("record"),
      this.fx.stop(0.25),
      this.cameras.main.flash(300, 255, 240, 200));
    const h = this.currentRegion();
    (this.time.delayedCall(2500, () => {
      this.dying || sound.playMusic(`region_${h.id}`, { ...h.music, region: h.look ?? h.src ?? h.id });
    }),
      this.time.delayedCall(1500, () => {
        var t;
        ((t = this.boss) == null || t.destroy(), (this.boss = null));
      }),
      save.checkpoint(this.run));
  }
  freeOldRegionTextures(T) {
    const C = new Set([T - 1, T, T + 1].filter((E) => E >= 0).map((E) => regionByIndex(E).id));
    for (const E of this.world.loaded.values()) C.add(E.data.region.id);
    (this.bg && C.add(this.bg.region.id), this.oldBg && C.add(this.oldBg.region.id));
    // 아직 화면의 무언가가 쓰는 텍스처는 지우지 않는다 (지우면 다음 렌더에서 멈춘다)
    const used = new Set(), walk = (L) => { for (const o of L) (o.texture && used.add(o.texture.key), o.list && walk(o.list)); };
    for (const sc of this.game.scene.scenes) sc.sys.displayList && walk(sc.sys.displayList.list);
    for (let E = Math.max(0, T - 4); E < T - 1; E++) {
      const R = regionByIndex(E).id;
      if (!C.has(R))
        for (const h of [`bg_${R}_sky`, `bg_${R}_0`, `bg_${R}_1`, `bg_${R}_2`, `tiles_${R}`])
          this.textures.exists(h) && !used.has(h) && this.textures.remove(h);
    }
  }
  updateRegion(T = !1) {
    var n, i;
    this.bgBlank && ((T = !0), (this.bgBlank = !1));
    const C = this.dist,
      E = regionIndexAt(C),
      R = regionByIndex(E + 1);
    FG.foePreload(this, E), FG.foePreload(this, E + 1);
    if (
      (this.nextBgPreload !== E + 1 && R.start - C < 150 && ((this.nextBgPreload = E + 1), AiAsync(this, R), bakeTiles(this, R)),
      E === this.regionIdx && !T)
    )
      return;
    ((this.regionIdx = E), this.freeOldRegionTextures(E));
    const h = regionByIndex(E),
      // 빠진 층 그림(미리 그리기가 덜 끝났거나 지워짐)은 이 자리에서 그려 붙인다 — 빈 텍스처(초록 격자) 방지. 쓰는 중인 하늘은 건드리지 않는다
      m = ((k) => ([0, 1, 2].forEach((r) => this.textures.exists(`${k}_${r}`) || addTex(this, `${k}_${r}`, paintBg(h, r))), k))(bakeBg(this, h)),
      t = this.add
        .image(GAME_W / 2, GAME_H / 2, m + "_sky")
        .setScrollFactor(0)
        .setDepth(-100)
        .setAlpha(T ? 1 : 0),
      v = [0.1, 0.25, 0.45].map((e, r) =>
        this.add
          .tileSprite(GAME_W / 2, GAME_H / 2, GAME_W, this.textures.get(`${m}_${r}`).getSourceImage().height, `${m}_${r}`)
          .setOrigin(0.5, GAME_H / 2 / this.textures.get(`${m}_${r}`).getSourceImage().height)
          .setScrollFactor(0)
          .setDepth(-99 + r)
          .setAlpha(T ? 1 : 0)
          .setData("f", e),
      );
    if (
      (this.oldBg && (this.oldBg.layers.forEach((e) => e.destroy()), this.oldBg.sky.destroy()),
      (this.oldBg = this.bg),
      (this.bg = { layers: v, sky: t, region: h }),
      T)
    )
      this.time.delayedCall(300, () => {
        var e;
        return;
      });
    else {
      if ((this.tweens.add({ targets: [t, ...v], alpha: 1, duration: 1500 }), this.oldBg)) {
        const e = this.oldBg;
        this.tweens.add({
          targets: [e.sky, ...e.layers],
          alpha: 0,
          duration: 1500,
          onComplete: () => {
            (e.layers.forEach((r) => r.destroy()), e.sky.destroy(), this.oldBg === e && (this.oldBg = null));
          },
        });
      }
      
    }
    (this.boss || sound.playMusic(`region_${h.id}`, { ...h.music, region: h.look ?? h.src ?? h.id }),
      (i = this.ambient) == null || i.destroy(),
      (this.ambient = this.makeAmbient(h)),
      FG.regionFx(this, h));
    const o = h.theme ?? h.id;
    this.tweens.add({
      targets: this.vignette,
      alpha: o === "cave" || o === "abyss" ? 0.85 : o === "forest" ? 0.55 : 0.25,
      duration: 1200,
    });
  }
  makeAmbient(T) {
    const C = T.pal,
      E = {
        pollen: {
          x: { min: 0, max: GAME_W },
          y: { min: 0, max: GAME_H },
          speedX: { min: -10, max: 10 },
          speedY: { min: -8, max: 4 },
          lifespan: 4e3,
          frequency: 160,
          alpha: { start: 0.8, end: 0 },
          tint: C.accent,
        },
        spores: {
          x: { min: 0, max: GAME_W },
          y: GAME_H + 4,
          speedY: { min: -30, max: -10 },
          speedX: { min: -10, max: 10 },
          lifespan: 6e3,
          frequency: 120,
          alpha: { start: 0.9, end: 0 },
          tint: C.accent,
          blendMode: "ADD",
        },
        drips: {
          x: { min: 0, max: GAME_W },
          y: -4,
          speedY: { min: 120, max: 200 },
          lifespan: 2500,
          frequency: 180,
          alpha: { start: 0.7, end: 0.3 },
          tint: 8438015,
        },
        sand: {
          x: -6,
          y: { min: 0, max: GAME_H },
          speedX: { min: 180, max: 320 },
          speedY: { min: -10, max: 20 },
          lifespan: 3e3,
          frequency: 40,
          alpha: { start: 0.6, end: 0 },
          tint: 15255696,
        },
        snow: {
          x: { min: -100, max: GAME_W },
          y: -6,
          speedX: { min: 10, max: 60 },
          speedY: { min: 30, max: 70 },
          lifespan: 8e3,
          frequency: 50,
          alpha: { start: 0.9, end: 0.6 },
          tint: 16777215,
        },
        embers: {
          x: { min: 0, max: GAME_W },
          y: GAME_H + 4,
          speedY: { min: -60, max: -20 },
          speedX: { min: -20, max: 20 },
          lifespan: 5e3,
          frequency: 90,
          alpha: { start: 1, end: 0 },
          tint: 16744496,
          blendMode: "ADD",
        },
        motes: {
          x: { min: 0, max: GAME_W },
          y: { min: 0, max: GAME_H },
          speedX: { min: -12, max: 12 },
          speedY: { min: -12, max: 12 },
          lifespan: 5e3,
          frequency: 110,
          alpha: { start: 0, end: 0.9 },
          tint: C.accent,
          blendMode: "ADD",
        },
        sparkles: {
          x: { min: 0, max: GAME_W },
          y: { min: 0, max: GAME_H },
          speedY: { min: -6, max: 6 },
          lifespan: 2e3,
          frequency: 90,
          alpha: { start: 1, end: 0 },
          scale: { start: 1.5, end: 0 },
          tint: C.accent,
          blendMode: "ADD",
        },
        ash: {
          x: { min: -100, max: GAME_W },
          y: -6,
          speedX: { min: 8, max: 40 },
          speedY: { min: 16, max: 42 },
          lifespan: 9e3,
          frequency: 40,
          alpha: { start: 0.85, end: 0.35 },
          tint: 12105912,
        },
        fireflies: {
          x: { min: 0, max: GAME_W },
          y: { min: 40, max: GAME_H },
          speedX: { min: -14, max: 14 },
          speedY: { min: -14, max: 8 },
          lifespan: 4e3,
          frequency: 130,
          alpha: { start: 0, end: 1 },
          tint: C.accent,
          blendMode: "ADD",
        },
        glass: {
          x: -6,
          y: { min: 0, max: GAME_H },
          speedX: { min: 160, max: 300 },
          speedY: { min: -10, max: 20 },
          lifespan: 3e3,
          frequency: 55,
          alpha: { start: 0.9, end: 0 },
          tint: 12646655,
          blendMode: "ADD",
        },
        sparks: {
          x: { min: 0, max: GAME_W },
          y: { min: 0, max: GAME_H },
          speedX: { min: -50, max: 50 },
          speedY: { min: -50, max: 50 },
          lifespan: 500,
          frequency: 60,
          alpha: { start: 1, end: 0 },
          scale: { start: 1.4, end: 0 },
          tint: C.accent,
          blendMode: "ADD",
        },
        clouds: {
          x: GAME_W + 30,
          y: { min: 0, max: GAME_H * 0.8 },
          speedX: { min: -60, max: -25 },
          lifespan: 2e4,
          frequency: 900,
          alpha: { start: 0.1, end: 0.1 },
          scale: { start: 10, end: 12 },
          tint: 16774120,
        },
      },
      R = E[T.particle] ?? E.pollen,
      h =
        T.particle === "snow" || T.particle === "ash"
          ? "flake"
          : T.particle === "sparkles" || T.particle === "sparks" || T.particle === "glass"
            ? "spark"
            : T.particle === "pollen"
              ? "px1"
              : T.particle === "spores" || T.particle === "motes" || T.particle === "embers" || T.particle === "fireflies" || T.particle === "clouds"
                ? "soft"
                : "px1",
      m = this.add.particles(0, 0, h, {
        ...R,
        maxAliveParticles: 120,
        scale: R.scale ?? (h === "soft" ? { start: 0.6, end: 0.2 } : 1),
      });
    T.particle === "snow" || m.stop(); // 떠다니는 먼지·꽃가루는 없앴다 (눈만 남긴다 · 2026-12-02)
    return (m.setScrollFactor(0).setDepth(T.particle === "sand" || T.particle === "snow" || T.particle === "ash" || T.particle === "glass" ? 50 : -50), m);
  }
  weatherOverlay(T, C, E) {
    (this.weather.setFillStyle(T, 1).setAlpha(0),
      this.tweens.add({ targets: this.weather, alpha: C, duration: 400, yoyo: !0, hold: E * 1e3 - 800 }));
  }
  targets() {
    const T = [];
    for (const C of this.enemies) !C.dead && !C.invulnerable() && T.push(C);
    this.boss && !this.boss.dead && !this.boss.invulnerable() && T.push(this.boss);
    for (const C of this.evm.hittables) C.dead || T.push(C);
    return T;
  }
  hitTarget(T, C) {
    var r, l;
    if (T.dead || ((r = T.invulnerable) != null && r.call(T))) return 0;
    // ② 2-7: 반응 · 연쇄 · 장판 등 그 밖의 주인공 피해도 타격 순서(짧은 마법 무게)로 — 옛 흰 빛 줄기 · 별빛 · 사방 불티를 쓰지 않음. 지속 피해(dot)만 숫자만
    C = C.source !== "dot" && C.source !== "weapon" && C.source !== "special" && C.hfw == null ? { ...C, hfw: "magic" } : C;
    // 티어 강화 (tierpow.js): 덧붙는 투사체의 피해는 줄이고, 넉백은 티어만큼 세게
    TP.W.k !== 1 && (C = { ...C, dmg: C.dmg * TP.W.k });
    FXCUR.g >= 2 && C.source !== "dot" && (C = { ...C, knock: (C.knock ?? 0) * TP.knock(FXCUR.g), ...(C.knockUp && { knockUp: C.knockUp * TP.knock(FXCUR.g) }) });
    const E = this.player,
      R = E.stats;
    if (T.kind === "object") return T.receive(C.dmg, !1, C);
    const h = statusFlags(T);
    C.source !== "dot" && C.source !== "proc" && (this.lastHitWeapon = C.weaponId);
    let m = C.dmg,
      t = !1;
    if (!C.noCrit) {
      let s = E.critChance(C.critBonus ?? 0);
      (C.weaponId === "crossbow" && E.weapons.level >= 6 && T.hp / T.maxHp > 0.7 && (s += 0.15),
        E.buffVal("critNext") > 0 && ((s = 1), E.buffs.delete("critNext")),
        FG.perkCrit(this, T, C) && (s = 2),
        Math.random() < s &&
          ((t = !0), (m *= R.critDamage + (C.weaponId ? E.weapons.mods.critDamage : 0) + E.run.critDmgAdd)));
    }
    (C.skillId === "fireburst" && R.synergies.has("pyro") && T.statuses.has("burn") && (m *= 1.5),
      R.synergies.has("shatter") &&
        (C.weaponId === "hammer" || C.weaponId === "greatsword") &&
        (T.statuses.has("chill") || T.statuses.has("freeze")) &&
        (m *= 1.35));
    const a = E.run;
    (a.executePct > 0 && T.hp / T.maxHp < 0.3 && (m *= 1 + a.executePct),
      a.bigDmgPct > 0 && (T.kind === "boss" || T.isElite) && (m *= 1 + a.bigDmgPct),
      a.frostBonus > 0 && (T.statuses.has("chill") || T.statuses.has("freeze")) && (m *= 1 + a.frostBonus),
      a.airDmg > 0 && !E.body.onGround && (m *= 1 + a.airDmg));
    const v = C.frTrue ? 0 : Math.max(0, T.defense());
    m *= 100 / (100 + v);
    m *= FG.dmgTakenMult(T);
    m *= FG.perkDmg(this, T, C);
    T.def && C.element && (T.def.weak === C.element ? (m *= 1.3) : T.def.resist === C.element && (m *= 0.7));
    let o = !1;
    ((l = T.blocks) != null && l.call(T, C) && ((m *= 0.15), (o = !0)), (m = Math.max(1, Math.round(m))));
    const n = T.receive(m, t, { ...C, knock: o ? C.knock * 0.2 : C.knock, stagger: o ? 0 : C.stagger });
    o || tierHit(this, T, C, FXCUR.g); // 티어 맞힘 그림 (fxp.js)
    ((this.run.dmgDealt = (this.run.dmgDealt ?? 0) + n),
      n > (this.run.maxHit ?? 0) && (this.run.maxHit = n),
      C.status && !o && T.statuses.apply(C.status, C.dmg),
      !o && FG.onHit(this, T, C, n),
      !o && (C.source === "weapon" || C.source === "special") && this.procs(T, C),
      t &&
        C.source !== "proc" &&
        (a.critHeal > 0 && E.heal(E.maxHp * a.critHeal, !1),
        a.smite > 0 && Math.random() < a.smite && this.effects.smite(T)),
      !o && !C.noReact && C.source !== "dot" && this.react(T, C, h, t, n));
    const i = o ? "#a0a0a0" : t ? "#ffd84a" : (ELEM_COLORS[C.element] ?? "#ffffff");
    if (
      // 무기 · 특수 타격은 타격 순서(hitfeel.js): 무게별 멈춤 · 적 떨림 · 멈춤 끝 파편 · 카메라 밀림 · 숫자 +60ms
      (C.source === "weapon" || C.source === "special" || C.hfw
        ? HF.onHit(this, T, C, t, !!save.data.settings.shake, [0, 0, o ? `${n}` : t ? `${n}!` : `${n}`, i, t], o)
        : this.fx.number(T.body.x, T.body.y - T.body.h - 2, o ? `${n}` : t ? `${n}!` : `${n}`, i, t),
      o
        ? (FG.SND.block(T.body.x, T.body.y - T.body.h / 2),
          this.fx.burst("spark", T.body.x - (C.dir * T.body.w) / 2, T.body.y - T.body.h / 2, 6, 13687039))
        : (FG.SND.hit(T, C, t), // 소리 2단계: 맞은 몸 재질별 · 위치
          // 무기 · 특수 타격의 섬광은 재질별 (hitfeel.js flash) — 그 밖의 피해만 옛 별빛
          C.source === "weapon" || C.source === "special" || C.hfw || C.source === "dot" ||
            this.fx.anim("hitspark", T.body.x - C.dir * 3, T.body.y - T.body.h / 2, {
              scale: t ? 1.6 : 1,
              tint: t ? 16769120 : void 0,
            }),
          // 사방 불티는 무기 · 특수가 아닐 때만 (무기 타격은 멈춤 끝에 벤 방향 파편 — hitfeel.js)
          C.source === "weapon" || C.source === "special" || C.hfw || C.source === "dot" || this.fx.burst("spark", T.body.x, T.body.y - T.body.h / 2, t ? 10 : 5, t ? 16769120 : 16777215)),
      C.shake && this.fx.shake(C.shake),
      t && R.armorId === "abyss")
    ) {
      const s = 34 * (R.armorPerk5 ? 1.5 : 1);
      this.fx.anim("ring", T.body.x, T.body.y - T.body.h / 2, { scale: s / 26, tint: 11559167 });
      for (const u of this.targets())
        u !== T &&
          Math.hypot(u.body.x - T.body.x, u.body.y - T.body.y) < s &&
          (u.receive(Math.round(n * 0.4), !1, { ...C, knock: 50, stagger: 0.1 }),
          this.fx.number(u.body.x, u.body.y - u.body.h, `${Math.round(n * 0.4)}`, "#d090ff"));
    }
    let e =
      R.lifesteal + a.lifesteal + (E.weapons.mods.lifesteal && C.weaponId === "scythe" ? E.weapons.mods.lifesteal : 0);
    return (
      C.weaponId === "scythe" && this.evo("scythe") && (e += 0.06),
      (e += E.buffVal("berserkLs")),
      (e += FG.perkLs(this)),
      R.armorId === "vampire" && R.armorPerk10 && E.hp < E.maxHp * 0.3 && (e *= 2),
      R.synergies.has("bloodlust") && E.buffVal("berserk") > 0 && (e += 0.05),
      e > 0 && C.source !== "dot" && E.heal(n * e, !1),
      C.skillId && E.skills.onSkillHit(C.skillId),
      n
    );
  }
  procs(T, C) {
    const E = this.player.run,
      R = (a) => a > 0 && Math.random() < a;
    (R(E.burn) && T.statuses.apply({ type: "burn", chance: 1, dur: 3, power: 0.25 }, C.dmg),
      R(E.frost) && T.statuses.apply({ type: "chill", chance: 1, dur: 2, power: 0.4 }, 0),
      R(E.poison) && T.statuses.apply({ type: "poison", chance: 1, dur: 3.5, power: 0.2 }, C.dmg),
      R(E.bleed) && T.statuses.apply({ type: "bleed", chance: 1, dur: 3, power: 0.22 }, C.dmg),
      R(E.chain) && this.effects.chainLightning(T, Math.max(2, E.chainJumps)));
    const h = C.weaponId;
    if (!h || !this.evo(h)) return;
    const m = this.player,
      t = m.stats.atk * m.atkMult() * m.stats.dmgMult;
    if (
      (h === "greatsword" &&
        R(0.35) &&
        (this.fx.anim("fx_smash", T.body.x, T.body.y - 12, { scale: 1.6, tint: 16744544 }),
        this.fx.burst("chunk", T.body.x, T.body.y - 2, 12, 11049080),
        this.fx.shake(3),
        this.effects.aoe(T.body.x, T.body.y - 8, 56, t * 1.2, "phys", { knock: 220, knockUp: 160, stagger: 0.5 })),
      h === "dual" && R(0.5) && T.statuses.apply({ type: "bleed", chance: 1, dur: 3, power: 0.22 }, C.dmg),
      h === "staff" && (T.statuses.apply({ type: "burn", chance: 1, dur: 3, power: 0.3 }, C.dmg), R(0.5)))
    ) {
      const a = T.body.x,
        v = T.body.y - T.body.h / 2;
      (this.fx.anim("explode", a, v, { scale: 1.4, tint: 16752704 }),
        this.effects.aoe(a, v, 44, t * 0.8, "fire", { knock: 140 }));
    }
    h === "hammer" &&
      R(0.4) &&
      (this.effects.chainLightning(T, 4), T.statuses.apply({ type: "stun", chance: 1, dur: 0.4 }, 0));
  }
  react(T, C, E, R, h) {
    const m = this.time.now,
      t = this.player.run,
      a = 900 / (1 + t.reactPct * 0.5);
    if (m - (this.reactCd.get(T) ?? -1e9) < a) return;
    const v = applyReactions(T, C, E, R);
    if (!v) return;
    (this.reactCd.set(T, m), (this.run.reactions = (this.run.reactions ?? 0) + 1));
    const o = REACTIONS[v],
      n = this.player,
      i = n.stats.atk * n.atkMult() * n.stats.dmgMult * (1 + t.reactPct),
      e = T.body.x,
      r = T.body.y - T.body.h / 2;
    (this.fx.text(e, T.body.y - T.body.h - 16, `${o.name}!`, o.text), FG.reactFx(this, v, e, r, T.body.y));
    const l = { noReact: !0 };
    switch (v) {
      case "steam":
        (T.statuses.clear("burn"),
          T.statuses.clear("chill"),
          sound.play("explosion", 0.8),
          this.effects.aoe(e, r, 52, i * 1.6, "fire", { ...l, knock: 220, stagger: 0.4 }));
        break;
      case "overload":
        (T.statuses.clear("burn"),
          this.fx.shake(3),
          sound.play("explosion"),
          this.effects.aoe(e, r, 46, i * 1.5, "fire", { ...l, knock: 320, knockUp: 180, stagger: 0.5 }));
        break;
      case "superconduct":
        (T.statuses.apply({ type: "armorBreak", chance: 1, dur: 5, power: 0.5 }, 0),
          sound.play("lightning", 0.7),
          this.hitTarget(T, {
            dmg: i * 1,
            element: "lightning",
            knock: 60,
            stagger: 0.3,
            dir: C.dir,
            source: "proc",
            noCrit: !0,
            pierceShield: !0,
            ...l,
          }));
        break;
      case "corrode": {
        const s = T.statuses.get("poison"),
          u = s ? s.power * s.stacks * Math.max(0, s.t) * 2 : 0;
        (T.statuses.clear("poison"),
          sound.play("explosion", 0.6));
        for (const d of this.targets())
          d.dead ||
            d === T ||
            Math.hypot(d.body.x - e, d.body.y - T.body.y) > 60 ||
            d.statuses.apply({ type: "poison", chance: 1, dur: 3.5, power: 0.25 }, i);
        this.effects.aoe(e, r, 40, i * 0.8 + u, "poison", { ...l, knock: 80 });
        break;
      }
      case "shatter":
        (T.statuses.clear("freeze"),
          sound.play("ice"),
          this.fx.shake(3),
          this.hitTarget(T, {
            dmg: Math.max(h, i) * 0.9,
            element: "ice",
            knock: 200,
            stagger: 0.6,
            dir: C.dir,
            source: "proc",
            noCrit: !0,
            pierceShield: !0,
            ...l,
          }));
        break;
      case "hemorrhage":
        (T.statuses.clear("bleed"),
          sound.play("crit"),
          n.heal(n.maxHp * 0.02, !1),
          this.hitTarget(T, {
            dmg: i * 2.2,
            element: "phys",
            knock: 120,
            stagger: 0.4,
            dir: C.dir,
            source: "proc",
            noCrit: !0,
            pierceShield: !0,
            ...l,
          }));
        break;
    }
  }
  onPlayerDash() {
    FG.perkDash(this);
    const T = this.player.run.dashNova;
    T > 0 && this.effects.dashNova(T);
  }
  gainXp(T) {
    var E;
    if (window.__testMode) return; // 테스트 모드: 경험치 · 레벨업 없음
    T *= 1 + (this.frBuff?.xp ?? 0); // 약초 수프 (2026-12-11)
    const up = this.build.addXp(T) > 0;
    FG.saveProg(this);
    if (up) {
      const R = this.player;
      ((E = this.hud()) == null || E.levelUpFx(this.build.level),
        sound.play("levelup"),
        R.heal(R.maxHp * 0.08, !1),
        this.fx.burst("rise", R.cx, R.cy, 18, 8442111),
        this.fx.anim("ring", R.cx, R.cy, { scale: 1.4, tint: 8442111, blend: !0 }),
        (this.levelDelay = Math.max(this.levelDelay, 0.35)));
    }
  }
  takePerk(T) {
    var m;
    const C = this.player,
      E = PERK_BY_ID[T];
    if (!E) return;
    const R = C.maxHp;
    this.build.acquire(T);
    const h = C.maxHp;
    (h > R && (C.hp += h - R),
      (C.hp = Math.min(C.hp, C.maxHp)),
      C.skills.refresh(),
      this.fx.burst("glow", C.cx, C.cy, 16, E.color));
  }
  queueRelic(T = 0.6) {
    (this.relicQueue++, (this.levelDelay = Math.max(this.levelDelay, T)));
  }
  tryOpenChoices(T) {
    if (this.levelDelay > 0) {
      this.levelDelay -= T;
      return;
    }
    const C = this.hud();
    if (!(!C || this.bossIntro || this.player.dead || this.dying)) {
      if (this.relicQueue > 0) {
        const E = this.build.offerRelics(3);
        if (!E.length) {
          this.relicQueue = 0;
          return;
        }
        C.cards("보스 전리품", "하나를 골라 가방에 넣습니다", E, (R) => {
          (this.takePerk(R), (this.levelDelay = 0.3));
        }) && this.relicQueue--;
        return;
      }
      if (this.build.pending > 0 && this.fr) {
        const n = this.build.pending;
        this.build.pending = 0;
        FG.levelPoints(this, n);
        return;
      }
      if (this.build.pending > 0) {
        const E = this.build.offerLevel();
        if (!E.length) {
          this.build.pending = 0;
          return;
        }
        const R = this.build.level - this.build.pending + 1;
        C.cards(
          `레벨 ${R}`,
          `아이템을 하나 고르세요  ·  다시 뽑기 ${this.build.rerolls}회 남음`,
          E,
          (h) => {
            (this.build.pending--, this.takePerk(h), (this.levelDelay = 0.25));
          },
          () => (this.build.rerolls <= 0 ? null : (this.build.rerolls--, this.build.offerLevel())),
        );
      }
    }
  }
  openShop(T) {
    const C = this.hud();
    if (!C) return;
    const E = this.dist / 1e3,
      R = { common: 70, rare: 120, epic: 200, legendary: 320 };
    T.stock ||
      (T.stock = this.build
        .offerShop()
        .map((v) => ({
          id: v.def.id,
          price: Math.round(((v.def.relic ? 240 : R[v.def.rarity]) * (1 + E * 0.35)) / 5) * 5,
        })));
    const h = () => Math.floor(this.run.gold),
      m = [];
    for (const v of T.stock) {
      if (v.sold) continue;
      const o = PERK_BY_ID[v.id];
      if (!o) continue;
      const n = this.build.stacks(v.id),
        i = n >= o.max;
      m.push({
        label: `${o.name}  ·  ${fmtNum(v.price)}G`,
        desc: `${RARITY4_NAME[o.rarity]} ${o.relic ? "유물" : "각성"} — ${i ? "이미 최대" : o.desc(n + 1)}`,
        icon: `perk_${o.icon}`,
        tint: o.color,
        enabled: !i && h() >= v.price,
        cb: () => {
          ((this.run.gold -= v.price), (v.sold = !0), this.takePerk(v.id), sound.play("buy"));
        },
      });
    }
    const t = Math.round((45 * (1 + E * 0.3)) / 5) * 5,
      a = this.player;
    (m.push({
      label: `치유의 물약  ·  ${fmtNum(t)}G`,
      desc: T.healUsed ? "품절" : "체력 50% 회복, 상태 이상 해제",
      icon: "icon_heart",
      enabled: !T.healUsed && a.hp < a.maxHp && h() >= t,
      cb: () => {
        ((this.run.gold -= t), (T.healUsed = !0), a.heal(a.maxHp * 0.5), a.statuses.clear(), sound.play("heal"));
      },
    }),
      m.push({ label: "그냥 지나간다", desc: "", cb: () => {} }),
      C.choice("방랑 상인", `탐험 골드 ${fmtNum(h())}G  ·  쓴 골드는 정산되지 않습니다`, m));
  }
  hurtPlayer(T) {
    if (this.dying) return;
    const C = this.player.hp;
    (this.player.hurt(T), this.recordDamageTaken(C - this.player.hp));
  }
  recordDamageTaken(T) {
    T <= 0 ||
      ((this.run.dmgTaken = (this.run.dmgTaken ?? 0) + T),
      (this.run.cleanDist ?? -1) < 0 && (this.run.cleanDist = Math.floor(this.maxDist)));
  }
  spawnEnemy(T, C, E, R) {
    if (this.enemies.length > 60 && !(R != null && (R.boss || R.force))) return null; // 구역 보스(와 보스가 꼭 부르는 것)는 수 제한과 상관없이
    // 지운 옛 몬스터(보스가 부르는 졸개 등)는 지금 구역의 몬스터로 바꿔 부른다
    (MONSTER_BY_ID[T] && FG.foeReady(T)) || (T = FG.foeAlias(this, T, C, E));
    if (!T || !MONSTER_BY_ID[T]) return null;
    const h = new Enemy(this, T, C, E, this.dist, R);
    return (this.enemies.push(h), h);
  }
  onEnemyKilled(T) {
    var t;
    FG.onKill(this, T);
    T.opts.spawnId && this.killed.add(T.opts.spawnId);
    const C = T.opts.summoned ? 1 : this.build.onKill(),
      E =
        T.def.ai === "golden"
          ? 40
          : FG.foeXp(this, T) * (T.opts.summoned ? 0.15 : 1);
    this.gainXp(E * C);
    const R = this.player.run;
    if (
      (R.killHeal > 0 && this.player.heal(this.player.maxHp * R.killHeal, !1),
      this.lastHitWeapon === "scythe" &&
        this.evo("scythe") &&
        (this.player.heal(this.player.maxHp * 0.03, !1),
        this.player.addFrenzy(),
        this.player.addFrenzy(),
        this.fx.burst("rise", T.cx, T.cy, 10, 11563263)),
      R.killExplode > 0)
    ) {
      const a = T.cx,
        v = T.cy;
      this.time.delayedCall(70, () => {
        this.dying || this.effects.explode(a, v, R.killExplode);
      });
    }
    (this.player.addFrenzy(), T.opts.summoned || (this.run.kills++, T.isElite && this.run.elites++, ((this.run.codex = this.run.codex ?? {})[T.def.id] = (this.run.codex[T.def.id] ?? 0) + 1)));
    const h = this.player.stats;
    if (
      (h.killHealPct > 0 && this.player.heal(this.player.maxHp * h.killHealPct, !1),
      h.armorId === "abyss" && h.armorPerk10 && this.player.buff("speed", 2, 0.25, "speed", "심연의 질주"),
      this.player.buffVal("berserk") > 0 && (save.data.skills.berserk ?? 1) >= 5)
    ) {
      const a = this.player.buffs.get("berserk");
      a && (a.t += 1);
    }
    let m = Math.max(T.def.gold, 0.13 * T.def.hp + 0.4 * T.def.atk);
    (T.def.ai === "golden" &&
      ((m = 60 + this.dist / 25),
      sound.play("coinBig")),
      T.isElite && (m *= T.rare ? LOOT_CFG.rareEliteGoldMult : LOOT_CFG.eliteGoldMult),
      (m *= C),
      // 처치 골드는 없앴다 (2026-11-29 경제 개편) — 몬스터 전리품 · 가끔 골드 주머니 (glue onKill)
      !T.opts.summoned && Math.random() < (T.isElite ? 0.3 : 0.04) && this.gold.dropHeart(T.cx, T.cy));
  }
  dropGold(T, C, E, R = !1) {
    const h = E * this.diffCache.goldMult * 0.3;
    // 동전 대신 줍는 골드 주머니 (상자 · 보스 · 마법 효과 등)
    if (FG.dropPouches) return void FG.dropPouches(this, T, C, h);
    this.gold.drop(T, C, h, R ? 1.6 : 1);
  }
  addGold(T) {
    var R;
    const C = this.player.stats,
      E = T * C.goldGain * (1 + this.player.run.goldMult);
    ((this.run.gold += E), (R = this.hud()) == null || R.goldPulse());
  }
  surfaceYAt(T) {
    return this.world.groundYAt(this.world.gtx(T));
  }
  computeNextMilestone() {
    const T = new Set(save.data.claimed);
    this.nextMs = null;
    for (const C of DIST_MILESTONES)
      if (!T.has(C.dist)) {
        this.nextMs = C;
        return;
      }
    for (let C = 18e3; C < 1e7; C += 2e3)
      if (!T.has(C)) {
        this.nextMs = milestoneAt(C);
        return;
      }
  }
  nextMilestone() {
    return this.nextMs;
  }
  checkRecords() {}

  readInput() {
    const C = this.input.activePointer, E = this.cameras.main, h = this.inp;
    // 키는 조작 키 표(forge/keys.js)에서 읽는다 (2026-12-10 · 설정에서 바꿀 수 있다)
    ((h.left = K.isDown("left")),
      (h.right = K.isDown("right")),
      (h.down = K.isDown("down")),
      (h.up = K.isDown("up")),
      (h.jump = K.justDown("jump")),
      (h.jumpHeld = K.isDown("jump")),
      (h.dash = K.justDown("dash")));
    const m = C.positionToCamera(E);
    ((h.aimX = m.x), (h.aimY = m.y));
    // 공격을 마우스로 하지 않으면 보고 있는 방향으로 조준 (2026-12-10)
    if (K.keyAim() && this.player) {
      const p = this.player, d = h.left ? -1 : h.right ? 1 : p.facing;
      ((h.aimX = p.cx + d * 120), (h.aimY = p.body.y - 14));
      // 터치: 가까운 적을 저절로 노린다 (모바일 게임처럼, forge/touch.js)
      const ta = touchAim(this, p, h.left ? -1 : h.right ? 1 : 0);
      ta && ((h.aimX = ta.x), (h.aimY = ta.y));
    }
    // 마우스로 누른 공격은 의뢰 창 위 클릭이면 빼고, 키로 누른 공격은 그대로
    let t = (K.isDown("attack", 1) && !FG.questOver(this, C)) || K.isDown("attack", 0),
      a = K.isDown("special");
    // 터치: 공격을 누르면 노린 적(TOUCH.target)에게 걸어가서 때린다 (2026-12-15). 조이스틱을 직접 기울이면 그쪽이 먼저
    if (TOUCH.active && t && !h.left && !h.right && this.player) {
      const p = this.player, T = TOUCH.target, W = p.weapons?.def;
      if (T && !T.dead && !T.removed && T.body && W) {
        const st = W.combo?.[0] ?? {}, far = W.kind === "ranged" || W.kind === "magic" || st.projectile;
        // 연타 중 가장 짧은 사거리까지 다가간다. 가장 긴 것으로 멈추면 건틀릿 첫 타들이 헛나간다 (12/19)
        const minR = Math.min(st.range ?? 30, ...(W.combo ?? []).map((q) => q.range ?? 1e3));
        const reach = far ? 220 : minR * (1 + (p.weapons.mods?.range ?? 0)) + T.body.w / 2 - 2;
        const dx = T.cx - p.cx;
        if (Math.abs(dx) > reach && Math.abs(T.cy - p.cy) < 140) {
          dx < 0 ? (h.left = !0) : (h.right = !0);
          p.weapons.attacking() || (t = !1); // 다가가는 동안은 허공에 휘두르지 않는다
        }
      }
    }
    (this.mouseLock && (!t && !a && (this.mouseLock = !1), (t = !1), (a = !1)),
      (h.attackHeld = FG.chargeInput(this, t)),
      (h.attack = !1),
      (h.special = a && !this._rmbHeld),
      (h.specialHeld = a), // 누르고 있는 동안 (대검 충전 · 레이피어 박자)
      (this._rmbHeld = a),
      (h.swap = K.justDown("weapon1") ? 0 : K.justDown("weapon2") ? 1 : -1));
    const G = FG.guard(this, K.isDown("guard") && !(K.isDown("jump") && K.isDown("down")));
    G && ((h.attackHeld = !1), (h.special = !1), (h.dash = !1));
    // 상호작용 키 F (2026-11-29): 건물 · 포탈 · 상자 · 줍기. E는 늘 기술
    let v = K.justDown("interact");
    ((h.interact = !1), (h.skills = [K.justDown("skill1"), K.justDown("skill2"), K.justDown("skill3"), !1]));
    // 가방이 열려 있으면 걷기·점프만 (알비온식: 게임은 멈추지 않는다)
    FG.bagBlocks(this) && ((h.attackHeld = !1), (h.special = !1), (h.skills = [!1, !1, !1, !1]), (v = !1));
    const o = this.pad;
    if (
      (o.poll(),
      o.connected &&
        (h.left || (h.left = o.axis.x < -0.35),
        h.right || (h.right = o.axis.x > 0.35),
        h.down || (h.down = o.axis.y > 0.6),
        h.up || (h.up = o.axis.y < -0.6),
        h.jump || (h.jump = o.justDown(PAD_BTN.A)),
        h.jumpHeld || (h.jumpHeld = o.down(PAD_BTN.A)),
        h.dash || (h.dash = o.justDown(PAD_BTN.B)),
        h.attackHeld || (h.attackHeld = o.down(PAD_BTN.X)),
        h.special || (h.special = o.justDown(PAD_BTN.Y)),
        o.justDown(PAD_BTN.UP) && (h.swap = this.player.weapons.slot === 0 ? 1 : 0),
        o.justDown(PAD_BTN.LB) && (h.skills[0] = !0),
        o.justDown(PAD_BTN.LT) && (h.skills[2] = !0),
        o.justDown(PAD_BTN.RT) && (h.skills[3] = !0),
        o.justDown(PAD_BTN.RB) && (v = !0),
        o.justDown(PAD_BTN.START) && (this.pauseReq = !0),
        o.preferred(this.mouseT.t)))
    ) {
      const n = this.player,
        i = n.body.y - 14;
      if (o.aim.x || o.aim.y) ((h.aimX = n.cx + o.aim.x * 120), (h.aimY = i + o.aim.y * 120));
      else {
        const e = h.left ? -1 : h.right ? 1 : n.facing;
        ((h.aimX = n.cx + e * 120), (h.aimY = i));
      }
    }
    // F: 가까운 떨어진 물건을 먼저 줍고, 없으면 상호작용 · 꾹 누르면 연달아 줍기
    this.frPickHeld = K.isDown("interact") && !FG.bagBlocks(this);
    v && (FG.pickNear(this) || (this.evm.nearest && (h.interact = !0)));
  }
  update(T, C) {
    var a, v, o;
    if (this.cleaned) return;
    // 로딩 중(입력 잠금)에는 일시정지를 열지 않는다 — Alt+Tab 자동 일시정지가 잠긴 로딩 화면 뒤에 열려 게임이 멈추던 문제
    if (this.pauseReq && (this.frLoad || this.frInputLocked)) this.pauseReq = !1;
    if (this.pauseReq && ((this.pauseReq = !1), !this.dying)) {
      FG.closeOverlays(this); // 가방 · 지도 · 운명 보드는 닫고 일시정지만 띄운다
      (a = this.hud()) == null || a.openPause();
      return;
    }
    let E = Math.min(0.05, C / 1e3) * this.timeScale;
    // 구역을 불러오는 동안: 로딩 화면만 움직이고 게임은 멈춘다
    if (FG.loadGate(this, Math.min(0.05, C / 1e3))) return;
    if (
      (save.tick(performance.now()),
      this.readInput(),
      this.inp.interact && (this.evm.interact(), sound.play("click"), this.player && (this.player.interactT = 0.21)),
      this.fx.hitstop > 0)
    ) {
      // 멈춤 동안 누른 것(점프 · 회피 · 기술 · 특수 · 무기 바꾸기)은 버리지 않고 멈춤이 끝나면 쓴다
      const q = this.inp, k = (this._hsKeep ??= { skills: [!1, !1, !1, !1], swap: -1 });
      for (const a of ["jump", "dash", "special"]) q[a] && (k[a] = !0);
      (q.skills.forEach((v, i) => v && (k.skills[i] = !0)), q.swap >= 0 && (k.swap = q.swap));
      ((this.fx.hitstop -= E), this.fx.update(E * 0.3));
      return;
    }
    if (this._hsKeep) {
      const q = this.inp, k = this._hsKeep;
      this._hsKeep = null;
      if (!FG.bagBlocks(this)) {
        for (const a of ["jump", "dash", "special"]) k[a] && (q[a] = !0);
        (k.skills.forEach((v, i) => v && (q.skills[i] = !0)), k.swap >= 0 && q.swap < 0 && (q.swap = k.swap));
      }
    }
    ((this.run.time += E), (this.diffCache = zoneScaling(this.dist)));
    const R = this.player;
    ((R.surface.ice = this.surfaceFlags.ice),
      (R.surface.quicksand = this.surfaceFlags.quicksand),
      (this.surfaceFlags.ice = !1),
      (this.surfaceFlags.quicksand = !1));
    FG.consumeTick(this, E);
    const h = R.buffVal("regen");
    if (h > 0 && ((R.regenAcc += R.maxHp * h * E), R.regenAcc >= 1)) {
      const n = Math.floor(R.regenAcc);
      ((R.regenAcc -= n), R.heal(n, !1));
    }
    // 조각마다 따로 지킨다 — 하나가 틀려도 나머지(걷기 · 몬스터 · 화면)는 이어진다 (noflop.js)
    (safely("주인공", () => R.update(E, this.dying ? emptyInput() : this.inp), () => (R.weapons.sp = R.weapons.cur = null)),
      FG.unstick(this.world, R.body),
      !R.dead && R.body.y > WORLD_PX_H + 40 && this.pitFall(),
      this.world.update(R.x),
      this.world.updateCrumbles(E, R.body));
    const m = this.world.maybeRebase(R.x);
    m !== 0 && this.rebase(m);
    for (const n of this.enemies)
      n.dead ||
        // 멀리 있는(가로 760 · 세로 480 밖) 쉬는 몬스터는 건너뜀 — 세로는 12/11 추가(지하처럼 층이 쌓인 맵에서 다른 층 몬스터까지 돌던 것)
        ((Math.abs(n.cx - R.x) > 760 || Math.abs(n.body.y - R.body.y) > 480) && !n.aggro) ||
        (safely("몬스터 " + n.def?.id, () => n.update(E)), n.dead || FG.unstick(this.world, n.body), n.opts.homeChunk === void 0 && !n.dead && Math.abs(n.cx - R.x) > 1100 && n.remove());
    if (
      (this.enemies.length > 0 && Math.random() < 0.1 && (this.enemies = this.enemies.filter((n) => !n.removed)),
      (v = this.boss) == null || safely("보스 " + v.def?.id, () => v.update(E)),
      safely("투사체", () => this.projectiles.update(E)),
      this.gold.update(E, R.cx, R.body.y),
      this.evm.update(E),
      this.fx.update(E),
      safely("카드", () => this.build.update(E)),
      safely("상태", () => this.effects.update(E)),
      FG.update(this, E),
      R.run.regen > 0 && !R.dead && ((R.regenAcc += R.maxHp * R.run.regen * E), R.regenAcc >= 1))
    ) {
      const n = Math.floor(R.regenAcc);
      ((R.regenAcc -= n), R.heal(n, !1));
    }
    if ((this.tryOpenChoices(E), FG.maybeRest(this), !R.dead)) {
      const n = this.dist;
      (n > this.maxDist && ((this.maxDist = n), (this.run.distance = Math.floor(n)), this.checkRecords()),
        this.updateRegion(),
        this.checkArenaTrigger());
    }
    const t = this.evm.nearest;
    (t && !R.dead
      ? (this.prompt
          .setText(t.noLabel ? t.tag ?? "" : t.prompt ?? "") // 구역 문은 다가가면 건너편 이름만 (12/20)
          .setPosition(t.x - this.prompt.width / 2 + (globalThis.__touch?.active ? 0 : 8), t.y - (t.tagY ?? 46))
          .setVisible(!0),
        this.promptKey.setPosition(this.prompt.x - 9, t.y - (t.tagY ?? 46)).setVisible(!globalThis.__touch?.active), // 터치: F 표시 없이 눌러서 연다
        this.promptKeyText ||
          (this.promptKeyText = this.add
            .text(0, 0, "F", { fontFamily: FONT_SMALL, fontSize: "10px", color: "#302830" })
            .setOrigin(0.5)
            .setDepth(71)),
        this.promptKeyText.setPosition(this.promptKey.x, this.promptKey.y - 1).setVisible(!globalThis.__touch?.active))
      : (this.prompt.setVisible(!1),
        this.promptKey.setVisible(!1),
        (o = this.promptKeyText) == null || o.setVisible(!1)),
      this.updateCamera(E),
      this.updateParallax(),
      (this.checkpointT -= E),
      this.checkpointT <= 0 &&
        ((this.checkpointT = 3),
        (this.run.distance = Math.floor(this.maxDist)),
        this.snapBuild(),
        FG.saveSnap(this),
        save.checkpoint(this.run)),
      R.dead && !this.dying && this.beginDeath());
  }
  snapBuild() {
    ((this.run.level = this.build.level),
      (this.run.relics = [...this.build.relics]),
      (this.run.perks = this.build.order.length),
      (this.run.bestStreak = this.build.bestStreak),
      (this.run.evolved = this.player.run.evo.filter((T) => T.startsWith("evo_"))),
      FG.snapFound(this));
  }
  pitFall() {
    var R;
    const T = this.player,
      C = Math.round(T.maxHp * COMBAT.pitDamage);
    if (((T.hp -= C), this.recordDamageTaken(C), this.fx.shake(4), sound.play("playerHurt"), T.hp <= 0)) {
      ((T.hp = 0), T.die(), (T.body.y = WORLD_PX_H + 30), (T.body.vy = 0));
      return;
    }
    let E = this.world.gtx(T.x);
    for (let h = 0; h < 64; h++) {
      const m = this.world.groundRowAt(E - h),
        t = [1, 2, 3, 4].every((a) => this.world.groundRowAt(E - h - a) === m);
      if (m > 0 && t && !this.world.gates.has(E - h) && FG.sameZone(E, E - h)) {
        E = E - h - 2;
        const gy0 = this.world.groundYAt(E);
        T.body.y = (gy0 >= 0 ? gy0 : m * TILE) - 1;
        break;
      }
    }
    ((T.body.x = this.world.lx(E) + 8),
      (T.body.vx = 0),
      (T.body.vy = 0),
      (T.iframes = 1.2),
      this.fx.number(T.cx, T.body.y - 30, `-${C}`, "#ff5a4a", !0),
      (R = this.hud()) == null || R.toast("추락! 체력이 감소했다", "#ff5a4a"),
      (this.camX = T.x - GAME_W / 2));
  }
  rebase(T) {
    var C;
    this.player.shift(T);
    SPX.shift(T);
    HF.shift(this, T);
    FG.SKF?.shift(this, T);
    DE.shift(this, T);
    for (const E of this.enemies) E.shift(T);
    ((C = this.boss) == null || C.shift(T), this.projectiles.shift(T), this.gold.shift(T), this.fx.shift(T));
    for (const E of this.gateSprites.values()) E.x -= T;
    ((this.recordFlag.x -= T),
      this.effects.shift(T),
      FG.shift(this, T),
      this.arenaLock && ((this.arenaLock.l -= T), (this.arenaLock.r -= T)),
      (this.camX -= T),
      (this.cameras.main.scrollX -= T),
      this.evm.rebuild([...this.world.loaded.values()].map((E) => E.data)));
  }
  updateCamera(T) {
    const C = this.cameras.main,
      E = this.player;
    this.camLook = lerp(this.camLook, E.facing * 56 + E.body.vx * 0.15, Math.min(1, T * 2.2));
    let R = E.x + this.camLook - GAME_W / 2,
      h = (E.visY ?? E.body.y) - GAME_H * 0.62; // 그림 높이를 따라가 비탈에서 흔들리지 않는다
    const bc = FG.bossCam(this); // ④ 구역 보스: 들어감은 보스로, 싸움은 둘 사이로
    bc && ((R = bc.x - GAME_W / 2), (h = bc.y - GAME_H * 0.62));
    (this.arenaLock && (R = (this.arenaLock.l + this.arenaLock.r) / 2 - GAME_W / 2), (h = clamp(h, VIEW.oy, WORLD_PX_H - GAME_H - VIEW.oy)));
    const m = this.arenaLock ? 4 : 7;
    ((this.camX = lerp(this.camX, R, Math.min(1, T * m))), (this.camY = lerp(this.camY, h, Math.min(1, T * 4))));
    const t = this.world.lx(0) + VIEW.ox;
    ((this.camX = FG.zoneCam(this, Math.max(t, this.camX))), C.setScroll(Math.round(this.camX + HF.camKick(this)), Math.round(this.camY)));
  }
  updateParallax() {
    const T = this.cameras.main,
      C = T.scrollX + this.world.originChunk * CHUNK_TILES * TILE;
    FG.parallax(this, C);
    for (const E of [this.bg, this.oldBg])
      if (E)
        for (const R of E.layers) {
          const h = R.getData("f");
          // 새로 지은 구역(zbg): 지도 자체 높이 기준 — 맨 아래에선 땅 띠가 보이고, 위로 오를수록 가까운 층부터 천천히 내려간다
          const zb = E.region?.zbg || (E._sp && this._frSkyZone), up = zb ? clamp(1 - (T.scrollY + GAME_H / 2) / (E.region.zbgRef ?? 8448), 0, 1) : 0;
          ((R.tilePositionX = (C * h) % 640), (R.tilePositionY = 0), R.setY(zb ? GAME_H / 2 - BGUP + 40 + up * (50 + h * 420) : GAME_H / 2 - BGUP + Math.min(GAME_H * 1.6, (OREF - GAME_H - T.scrollY) * (0.2 + h * 0.95))));
        }
  }
  beginDeath() {
    var T;
    if (FG.duelDeath(this)) return;
    FG.dropSnap();
    ((this.dying = !0),
      (this.timeScale = 0.35),
      this.cameras.main.zoomTo(1.25, 900),
      (T = this.hud()) == null || T.deathFade(this.abandoned),
      sound.stopMusic(),
      this.time.delayedCall(1400, () => {
        ((this.timeScale = 1), (this.run.distance = Math.floor(this.maxDist)), this.snapBuild());
        FG.settleLoot(this, this.abandoned);
        const C = save.settle(this.run, this.abandoned);
        (this.cameras.main.fadeOut(500, 0, 0, 0),
          this.time.delayedCall(550, () => {
            (this.cleanup(), this.scene.stop("Hud"), this.scene.start("Result", { result: C }));
          }));
      }));
  }

  // 살아서 거점으로 돌아간다: 들고 있는 것 전부 창고로
  extract() {
    // 귀환 (2026-11-29): 죽음 연출(느려짐·확대·"거점으로 귀환한다..." 글) 대신 귀환 전용 빛기둥 연출
    if (this.dying || this.player.dead) return;
    ((this.dying = !0), (this.abandoned = !0), (this.player.hurt = () => {}), sound.stopMusic()); // 무적 깜빡임 없이 맞지 않게
    FG.recallFx(this, () => {
      ((this.run.distance = Math.floor(this.maxDist)), this.snapBuild());
      FG.settleLoot(this, !0);
      const C = save.settle(this.run, !0);
      (this.cameras.main.fadeOut(450, 0, 0, 0),
        this.time.delayedCall(500, () => {
          (this.cleanup(), this.scene.stop("Hud"), this.scene.start("Result", { result: C }));
        }));
    });
  }
  cleanup() {
    var T, C;
    this.cleaned = !0;
    (this.projectiles.clearAll(), this.gold.clear(), this.evm.clear());
    for (const E of this.enemies) E.remove();
    ((this.enemies = []),
      (T = this.boss) == null || T.destroy(),
      (this.boss = null),
      this.effects.destroy(),
      this.player.destroy(),
      this.world.destroy(),
      (C = this.ambient) == null || C.destroy(),
      (window.__run = null));
  }
  // 구역 이동: 타일 x로 순간이동 (그 구역 안의 조각만 새로 만든다)
  travelTo(tx, face = 1, row = null, py = null) {
    const C = this.player,
      R = Math.floor(tx / CHUNK_TILES);
    for (const e of this.enemies) e.remove();
    ((this.enemies = []), this.boss && (this.boss.destroy(), (this.boss = null)), (this.arenaLock = null), (this.bossIntro = !1), this.projectiles.clearAll());
    this.gold?.clear(); // 줍지 않은 금화는 옛 구역에 두고 온다 (남겨 두면 지워진 지형 칸 위에서 물리를 돌린다)
    for (let a = R; a <= R + 2; a++) this.world.gen.getMeta(a);
    const h = Math.max(0, R - 4),
      m = (h - this.world.originChunk) * CHUNK_TILES * TILE;
    this.world.originChunk = h;
    this.world.placeBands();
    this.rebase(m);
    const t = row ?? this.world.groundRowAt(tx),
      gy0 = py ?? (row == null ? this.world.groundYAt(tx) : -1);
    ((C.body.x = this.world.lx(tx) + 8),
      (C.body.y = (gy0 > 0 ? gy0 : (t > 0 ? t : WORLD_ROWS - 6 - UGR) * TILE) - 1),
      (C.body.vy = 0),
      (C.body.vx = 0),
      (C.facing = face),
      (this.camX = C.x - GAME_W / 2),
      (this.cameras.main.scrollX = this.camX),
      this.world.update(C.x),
      this.regionIdx >= 0 && this.updateRegion());
  }
  debugTeleport(T) {
    const C = this.player,
      E = DIST_OFS + Math.floor(T),
      R = Math.floor(E / CHUNK_TILES);
    for (let a = 0; a <= R + 2; a++) this.world.gen.getMeta(a);
    const h = Math.max(0, R - 4),
      m = (h - this.world.originChunk) * CHUNK_TILES * TILE;
    this.world.originChunk = h;
    this.world.placeBands();
    this.rebase(m);
    const t = this.world.groundRowAt(E),
      gy0 = this.world.groundYAt(E);
    ((C.body.x = this.world.lx(E) + 8),
      (C.body.y = (gy0 > 0 ? gy0 : (t > 0 ? t : WORLD_ROWS - 6) * TILE) - 1),
      (C.body.vy = 0),
      (this.camX = C.x - GAME_W / 2),
      this.world.update(C.x),
      (this.maxDist = Math.max(this.maxDist, T - 1)));
  }

}
