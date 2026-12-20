// 엔진↔포지로드 연결 입구: bind(엔진 참조 받기) + glue/의 모든 함수를 다시 내보냄 (엔진은 import * as FG 로 씀) — 본체는 src/forge/glue/
import { bindFxLine } from "./fxline.js";
import * as IT from "./items.js";
import * as VFX from "./vfx.js";
import * as ATMO from "./atmo.js";
import * as SFG from "./scapefg.js";
import * as DEPTH from "./depth.js";
import * as NATANIM from "./natanim.js";
import * as REACT from "./react.js";
import * as SHADOWS from "./shadows.js";
import * as SND from "./sndgame.js";
import * as DEV from "./devices.js";
import * as BR from "./bossroom.js";
import * as FOES from "./foes/core.js";
import * as UK from "./uikit.js";
import * as T2 from "./title2.js";
import "./foes/rg0.js";
import "./foes/rharr.js";
import "./foes/reik.js";
import "./foes/rmiko.js";
import "./foes/ros.js";
import "./foes/rbog.js";
import "./foes/rmord.js";
import "./foes/rlumen.js";
import "./foes/rirsa.js";
import "./foes/rsiana.js";
import "./foes/rmaw.js";
import "./foes/rnok.js";
import "./foes/ramor.js";
import "./foes/raran.js";
import "./foes/rfen.js";
import "./foes/rire.js";
import "./foes/rzahar.js";
import "./foes/rrod.js";
import "./foes/rbalta.js";
import "./foes/reda.js";
import "./foes/rvolg.js";
import "./foes/rgrim.js";
import "./foes/rqueen.js";
import "./foes/rorn.js";
import "./foes/rsair.js";
import "./foes/regions.js";
import * as ZG from "./natgen.js";
import * as LOOK from "./look.js";
import { HOOKS } from "./codex.js";
import * as HERO from "./hero.js";
import * as SKF from "./skillfx.js";
import * as PFX from "./pfx.js";
import * as SHOP from "./shopart.js";
import * as GUI from "./guildui.js";
import * as GS from "./guildsheet.js";
import * as PK from "./passives.js";
import * as HM from "./foes/human.js";
import * as BAL from "./balance.js";
import * as GF2 from "./guildfield.js";
import * as QH from "./questhud.js";
import { R, sd, setR } from "./glue/base.js";
import { albIcon } from "./glue/icons.js";
import { bigNotice } from "./glue/hits.js";
import { dropItem } from "./glue/loot.js";
import { bossStats, onBossKilled } from "./glue/cards.js";
import { withBagUI } from "./glue/bag.js";
import { backToBag, goDuel, guildGive } from "./glue/guild.js";
import { mkItem } from "./glue/shops.js";
import { SE, exitPos, planOpts, zoneOfPlayer } from "./glue/zonesys.js";

export { UK };

export { HOOKS };

export { HERO, SKF, PFX, IT, SND };

 // IT · PFX: 사진 도구가 빌드 묶음에서도 씀
export { isBowArt, throwsSelf, baseArtOf } from "./weaponart.js";

export const ORIG_W = {};

// 원형 무기 특수 위력 (아이템 특수 배율 계산용 · specials.js)
export const origSpecialPower = (arch) => ORIG_W[arch]?.special?.power ?? 1;

export const ORIG_A = {};

export function bind(refs) {
  setR(refs);
  UK.bindUikit(R);
  T2.bindTitle(R);
  VFX.bindVfx(R.Phaser), bindFxLine(R.Phaser);
  LOOK.bindLook(R);
  ATMO.bindAtmo(R);
  SFG.bindFg(R);
  NATANIM.bindAnim(R);
  REACT.bindReact(R);
  SHADOWS.bindShadows(R);
  SND.bind(R.sound);
  DEV.bindDevices(R);
  BR.bindBossRoom(R, { bal: () => BAL.BOSS_FLOW, spec: (e) => FOES.SPECS[e.def.id], onKill: (sc, e) => (onBossKilled(sc, e), sc.fr && (sc.fr.restPending = 0)), preload: (sc, id) => FOES.preloadRegion(sc, -1, Object.keys(FOES.SPECS).filter((k) => k === id || k.startsWith(id))), pending: (id) => FOES.isPending(id), ensure: (sc, id) => FOES.ensure(sc, id), stats: (sc, e, zid, D) => bossStats(e, zid, D) });
  DEPTH.bindDepth(R);
  FOES.bindFoes(R);
  PK.bindPassives(R, sd), HM.bindHumans(R.PixelCanvas);
  GF2.bindField(R, { sd, mkItem, se: () => SE, planOf: (sc, z) => ZG.planOf(z, planOpts(sc, z)), zoneOf: zoneOfPlayer, drop: (sc, x, y, it) => sc.fr && dropItem(sc, x, y, it), toBag: (sc, it) => backToBag(sc.fr, it), notice: (sc, o) => bigNotice(sc.hud?.(), o) });
  QH.bindQuestHud(R, { sd, planOf: (sc, z) => ZG.planOf(z, planOpts(sc, z)), zoneOf: zoneOfPlayer, exitPos, spotOf: GF2.spotOf });
  GS.PICS.corpse = GF2.corpseKey, GS.PICS.stele = GF2.steleKey, GS.PICS.fire = GF2.fireKey;
  GUI.bindGuild(R, { sd, withBagUI, mkItem, albIcon, bellKey: SHOP.bellKey, rewardKeys: GF2.rewardKeys, foeEnsure: (sc, id) => FOES.ensure(sc, id), foeFrame: (id, n, k) => FOES.frameOf(id, n, k), goDuel: (sc) => goDuel(sc), giveItem: guildGive, gold: (n) => (R.save.data.gold = (R.save.data.gold ?? 0) + n), notice: (sc, s) => sc.hubToast?.(s) });
  // 맨몸 (갑옷 칸이 비었을 때 · 2026-11-29): 천 갑옷을 바탕으로 방어 0, 그림은 맨살 (char.js bare)
  if (!R.ARMORS.some((a) => a.id === "bare")) {
    const c = R.ARMORS.find((a) => a.id === "cloth");
    const bare = { ...structuredClone(c), id: "bare", name: "맨몸", desc: "갑옷을 입지 않았다.", cons: "", def: 0, defPerLevel: 0, resist: 0, resistPerLevel: 0, moveMult: 1.12, dashCdMult: 0.9, passive: { base: 0, perLevel: 0 }, passiveDesc: "", perks: [], look: { body: 0xe0b08a, trim: 0x8a6a40, dark: 0x4a3a2a, shoulder: "none", helm: "none" } };
    R.ARMORS.push(bare);
    R.ARMOR_BY_ID && (R.ARMOR_BY_ID.bare = bare);
  }
  for (const w of R.WEAPONS) ORIG_W[w.id] = structuredClone(w);
  for (const a of R.ARMORS) ORIG_A[a.id] = structuredClone(a);
}

export { paintChunk, prepaint, prepaintStep, paintPreview, _wkState, BANDH } from "./terrain.js";

export { designChunk, carveCaves, TOP as TOP_ROWS, UG as UG_ROWS } from "./levels.js";

export { skyRoute, carveUnderground } from "./routes.js";

// ── 지역 밸런스 (balance.js) ──
export { BAL };

export { setR, HERO_R, STARTER, saveDefaults } from "./glue/base.js";

export { stats, hubStats } from "./glue/items.js";

export { isStone, mkStone, itemIcon, albIcon, rarityColor, rarityFrame, rarityDeco, bootTextures, bootIconsLate } from "./glue/icons.js";

export { startRun, dropSnap, saveSnap, applyLoadout, hurtMod } from "./glue/runstate.js";

export { isFr, cast, windupTick, castBody, magicCast, runAction } from "./glue/cast.js";

export { update, hubSkillTick, shift } from "./glue/tick.js";

export { HUMANS, perkCrit, perkDmg, perkLs, perkDash, perkSteady, wpnTier, legendSpecial, onHit, dmgTakenMult, applyEl, bigNotice, fameOnKill, onKill } from "./glue/hits.js";

export { chestObj, randomItem, dropPouches, pickNear, stoneCount, gainStone, gain } from "./glue/loot.js";
export { nodeObj, skinDrop } from "./glue/gather.js";
export { useSlot, useSlots, consumeTick } from "./glue/consume.js";

export { hookBuild, bossCam, onBossKilled } from "./glue/cards.js";

export { waystone, hubHops, recallItems, recallCost, toggleRecall, recallTick, recallFx, hubArrivalFx, oxygenTick, maybeRest } from "./glue/recall.js";

export { miniFrameKey, hudCreate, hudUpdate, questOver, hubQuest, hubQuestTick } from "./glue/hud.js";

export { BAG_MAX, hubBagOpen, openStashHub, openFuseHub, openSellHub, openEnhHub, openEngrHub } from "./glue/bag.js";

export { HALL_W, guildDoorX, buildHall, openGuildBoard, openGuildDesk, openGuildTavern, openGuildMap, openGuildYard, openGuildPlates, hallAt, openAppraiseHub, floodSpawn, duelDeath, goDuel, toggleBagHub, closeBagHub, bagBlocks, closeOverlays, tabHub, openBag } from "./glue/guild.js";

export { pauseUI, settingsBuild } from "./glue/inventory.js";

export { itemInfo, drawInfoRows } from "./glue/iteminfo.js";

export { bagOpen, closeBagHud, panels } from "./glue/stash.js";

export { panelFrame, makeHubPanels, regionFx, parallax, packSize, buildHub, HUB_W, hubFloorW, facPath, hubParallax, buildTitle, titleUpdate, bootLate, tiles, mkItem, snapFound, shopPrice, matCost, hubSellPrice, settleLoot } from "./glue/shops.js";
export { nearMark as hubNearMark, nearTick as hubNearTick } from "./hubsigns.js";
export { openKeyEditor } from "./glue/keyedit.js";
export { enterTestMode } from "./glue/testmode.js";

export { noteHurt, deathScreen, resultPick } from "./glue/death.js";

export { hurtBuzz } from "./hitpunch.js";
export { ATTR, progOf, loadProg, saveProg, levelPoints, guard, chargeInput, makeMidBoss } from "./glue/combat.js";

export { foeDef, foeThink, foeGoHome, projTex, foeSees, foeReady, inTerritory, leashTick, foeAnim, foeBlocks, foeDamage, foeDie, foeBoss, foeHurt, foeFlinch, foeBreak, dodgeHit, foeFrame, foeEnsure, foePreloadIds, foePreload, foeAlias, unstick, fixTraps, WORLD_SEED, worldSeed } from "./glue/foes.js";

export { hubAhead, hubGo, resumeAhead } from "./glue/ahead.js";
export { hubDest, planAt, zoneStage, moonInstall, moonWarm, foeBal, foeXp, zoneEdge, zoneFirst, pocketChunk, pocketLast, sameZone, chunkSameZone, waystoneOk, chestRoll, zoneOfPlayer, zoneWalls, peakChunk, groundRepair, groundPeakChunk, ladderChunk, zoneGen, skyZone, shaftChunk, travel, loadGate, hubArrivalX, hubArrival, setHubDest, zoneBegin, seenCount, zoneObjs, zoneHudText, zoneProgress, devMove, NEW_BOSS, natDecorTex, zoneCam, planReady, ensurePlan, depthFrac } from "./glue/zonesys.js";

export { toggleDestiny, toggleMapHud, zoneNameOf } from "./glue/destiny.js";

export { reactFx, foeProj, foeBoom, foeTrail, pxAnim, foeProjDress, foeProjTick, foeProjEnd } from "./glue/fxbridge.js";
export { fzSwing, fzStrike, fzHit, fzTick, fzProjHit } from "./fusion/run.js"; // 5단계 융합 동작 고리
import { fzShot as fzShot0 } from "./fusion/run.js";
import { formShotHook } from "./flexwpn.js";
// 원거리 무기가 쏜 투사체 하나: 조합책 고리 + 쏘는 융합 형태의 덧붙는 발사 (flexwpn.js)
import { wwmShots, wwmSpecial } from "./fusion/wwm.js";
// 2차 융합 마법(fusion/wwm.js): 형태가 덧붙여 쏘지 않은 바탕 발에 싣는다
export const fzShot = (ws, C, pr) => (fzShot0(ws, C, pr), formShotHook(ws, C, pr), pr?.active && !C?._wwm && wwmShots(ws, C, [pr]));
export { wwmSpecial };
// 무기 특수를 쓰는 동안 칼빛을 그 무기 티어만큼 크게 (tierfx.js)
import { tierMul } from "./tierfx.js";
export const specialTier = (W, on) => (SKF.TIER.k = on ? tierMul(W) : 1);
