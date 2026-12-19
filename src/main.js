// 입구: 장면 등록 · 엔진 참조를 forge에 넘김(FG.bind) · 게임 시작 · 나갈 때 저장 — 엔진 본체는 src/engine/, 게임 내용은 src/forge/
import Phaser from "phaser";
import "./style.css";
import * as FG from "./forge/glue.js";
import * as KEYS from "./forge/keys.js";
import { installFastCanvasTex } from "./forge/fasttex.js";
import { setExtraRows, setOpenKeys } from "./engine/settings.js";
import { initTouch, touchRows } from "./forge/touch.js";
import { VIEW, installView } from "./forge/view.js";
import { installAppUpdate } from "./forge/appupdate.js";
import { GAME_H, GAME_W, INK, OREF, TOPR, UGR, WORLD_PX_H, WORLD_ROWS } from "./engine/consts.js";
import { PixelCanvas, addSheet, addTex } from "./engine/pixel.js";
import { bakeOldFoe } from "./engine/art/oldfoes.js";
import { ARMORS, ARMOR_BY_ID, HERO_POSES } from "./engine/data/armors.js";
import { WEAPONS, WEAPON_BY_ID, weaponPix } from "./engine/data/weapons.js";
import { SKILL_BY_ID } from "./engine/data/skills.js";
import { BOSSES, MONSTERS, frTint } from "./engine/data/monsters.js";
import { ACHIEVEMENTS, REGIONS } from "./engine/data/progress.js";
import { save } from "./engine/save.js";
import { BootScene } from "./engine/scenes/boot.js";
import { sound } from "./engine/sound.js";
import { fmtNum, fmtPct, fmtTime, mkButton, mkPanel, mkText } from "./engine/ui.js";
import { TitleScene } from "./engine/scenes/title.js";
import { COMBAT } from "./engine/rules.js";
import { DIST_MILESTONES, EVOLUTIONS, SKILL_EVOS, TRAININGS, UNLOCK_NAMES, computeStats, nextMilestones, trainValue } from "./engine/stats.js";
import { PERK_BY_ID, REACTIONS } from "./engine/data/perks.js";
import { PANEL_H, PANEL_W, PANEL_X, PANEL_Y, Panel, armorUpCost, trainCost, weaponUpCost } from "./engine/panels.js";
import { HubScene } from "./engine/scenes/hub.js";
import { RunScene } from "./engine/scenes/run.js";
import { HudScene } from "./engine/scenes/hud.js";
import { ResultScene } from "./engine/scenes/result.js";
import { xpForLevel } from "./engine/runbuild.js";
import { installNoFlop } from "./forge/noflop.js";

window.__FG = FG;

FG.bind({ bakeOldFoe, xpForLevel, OREF, WORLD_ROWS, TOPR, UGR, WORLD_PX_H, MONSTERS, BOSSES, frTint, HERO_POSES, addSheet, save, WEAPON_BY_ID, ARMOR_BY_ID, SKILL_BY_ID, PERK_BY_ID, computeStats, addTex, weaponPix, PixelCanvas, mkText, mkPanel, mkButton, INK, sound, GAME_W, GAME_H, Panel, fmtNum, Phaser, COMBAT, WEAPONS, ARMORS, PANEL_X, PANEL_Y, PANEL_W, PANEL_H, TRAININGS, trainCost, trainValue, fmtPct, ACHIEVEMENTS, DIST_MILESTONES, nextMilestones, REACTIONS, SKILL_EVOS, fmtTime, UNLOCK_NAMES, REGIONS, EVOLUTIONS });

installFastCanvasTex(Phaser); // 캔버스 텍스처를 다시 읽지 않게 (렉 줄이기)
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  // 화면 비율대로 넓힌다 (여백 없이) — 장면은 가운데 640×360 기준 그대로 (forge/view.js)
  width: VIEW.w,
  height: VIEW.h,
  backgroundColor: "#0b0a10",
  pixelArt: !0,
  roundPixels: !0,
  fps: { target: 60, smoothStep: !0 },
  // 전체 화면 = 문서 전체 (Phaser 기본은 캔버스만 새 div로 감싸 올려서, 그 밖의 터치 버튼층 #tc · 회전 안내가 사라졌다)
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, fullscreenTarget: document.documentElement },
  input: { mouse: { preventDefaultWheel: !0 } },
  scene: [BootScene, TitleScene, HubScene, RunScene, HudScene, ResultScene],
});

// 나갈 때 · 숨길 때: 탐험 중이면 지금 자리와 짐까지 저장한다
const saveNow = () => (window.__run && FG.saveSnap(window.__run), save.write());

window.addEventListener("beforeunload", saveNow);

window.addEventListener("pagehide", saveNow);

document.addEventListener("visibilitychange", () => {
  document.hidden && saveNow();
});

window.__game = game;

// 조작 키 표 (2026-12-10): 창 전체 키 · 게임 화면 마우스를 읽는다
game.isBooted ? KEYS.install(game.canvas) : game.events.once("ready", () => KEYS.install(game.canvas));
window.__keys = KEYS;
setOpenKeys(FG.openKeyEditor);
setExtraRows(touchRows);

installNoFlop(Phaser, game); // 오류 하나로 게임이 멈추지 않게
installView(game, Phaser);
FG.moonInstall(game);

initTouch({ resume: () => sound.resume() });

installAppUpdate(game, { hubBusy: (hub) => !!(hub.panelOpen || hub.leaving || hub.frDestiny || FG.hubBagOpen(hub)) });

// 첫 클릭 · 키 · 터치에서 오디오를 켠다 (브라우저는 사용자 입력 전 소리를 막음) → 타이틀 음악 · 메뉴 소리가 그때부터 남
for (const ev of ["pointerdown", "keydown", "touchend"]) window.addEventListener(ev, () => sound.resume(), { capture: !0, passive: !0 });

window.__save = save;

window.__computeStats = computeStats;

window.__econ = { trainCost: trainCost, weaponUpCost: weaponUpCost, armorUpCost: armorUpCost };

window.__perks = PERK_BY_ID;
