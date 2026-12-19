// 기본 능력치 · 물리 · 전투 상수 · 구역 배율 · 값 곡선 · 칸 종류
import * as FG from "../forge/glue.js";
import { CHUNK_TILES, DIST_OFS, TILE, UGR } from "./consts.js";

export const BASE_STATS = {
    maxHp: 100,
    atk: 10,
    def: 0,
    moveSpeed: 150,
    attackSpeed: 1,
    critChance: 0.05,
    critDamage: 1.5,
    skillPower: 1,
    healEff: 1,
    goldGain: 1,
  },
  PHYS = {
    gravity: 1500,
    jumpVel: 500,
    jumpCut: 0.45,
    maxFall: 720,
    accelGround: 1700,
    accelAir: 1150,
    decelGround: 2100,
    decelAir: 600,
    coyote: 0.1,
    jumpBuffer: 0.13,
    dashSpeed: 430,
    dashTime: 0.16,
    dashCooldown: 0.75,
    dashIframes: 0.2,
    hurtIframes: 0.75,
    hurtKnock: 170,
    bodyW: 10,
    bodyH: 22,
    stepUp: 16, // 걸어서 저절로 올라서는 턱 (px) · 한 칸
    minMoveMult: 0.8,
  },
  COMBAT = {
    defK: 70,
    maxReduction: 0.75,
    maxResist: 0.7,
    critCap: 0.75,
    hitstopBase: 0.04,
    hitstopCrit: 0.065,
    hitstopHeavy: 0.085,
    comboWindow: 0.45,
    pitDamage: 0.15,
  };

export function zoneScaling(A) {
  // 구역 단계 (balance.js): 줄 위 거리가 아니라 구역으로 정한다
  const S = FG.zoneStage(A) - 1;
  return {
    hpMult: Math.pow(FG.BAL.GROW.hp, S),
    atkMult: Math.pow(FG.BAL.GROW.atk, S),
    defAdd: FG.BAL.defAdd(S + 1),
    goldMult: Math.pow(FG.BAL.GROW.value, S),
    eliteBonus: S * 0.008,
    densityMult: 1 + S * 0.03,
    windupMult: Math.max(0.85, 1 - S * 0.015),
    speedMult: 1 + Math.min(0.15, S * 0.015),
    extraProj: 0,
    tier: 0,
  };
}

export const LOOT_CFG = { magnetRange: 70, magnetSpeed: 420, eliteGoldMult: 6, rareEliteGoldMult: 15 };

export function priceCurve(A, S, T) {
  const C = A * Math.pow(S, T);
  return C < 100 ? Math.round(C / 5) * 5 : C < 1e3 ? Math.round(C / 10) * 10 : Math.round(C / 50) * 50;
}

export const T_AIR = 0,
  T_SOLID = 1,
  T_PLATFORM = 2,
  T_CRUMBLE = 3,
  MAX_STEP = 3,
  MIN_GROUND_H = 3 + UGR,
  MAX_GROUND_H = 28 + UGR,
  MIN_HEADROOM = 7;

export function canJumpTo(A, S) {
  const T = PHYS.jumpVel,
    C = PHYS.gravity,
    E = BASE_STATS.moveSpeed * PHYS.minMoveMult,
    R = S * TILE + 3,
    h = T * T - 2 * C * R;
  if (h < 0) return !1;
  const m = (T + Math.sqrt(h)) / C;
  return E * m >= A * TILE + 6;
}

export function chunkOfDist(A) {
  return Math.floor((DIST_OFS + A) / CHUNK_TILES) - 2;
}

export function distOfChunk(A) {
  return A * CHUNK_TILES - DIST_OFS;
}
