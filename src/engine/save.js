// 저장: 기본값 · 옮기기(migrate) · SaveStore · save(하나뿐인 저장 객체)
import * as FG from "../forge/glue.js";
import { defField } from "./consts.js";
import { ACHIEVEMENTS } from "./data/progress.js";

const SAVE_VERSION = 4,
  SAVE_KEY_LEGACY = "forgeroad_save_legacy",
  SAVE_KEY = "forgeroad_save",
  SAVE_KEY_BACKUP = "forgeroad_save_backup";

function newSaveData() {
  return {
    version: SAVE_VERSION,
    gold: 0,
    best: 0,
    totalGold: 0,
    runs: 0,
    playTime: 0,
    kills: 0,
    eliteKills: 0,
    bossKills: {},
    training: {},
    weapons: { sword: 0 },
    armors: { cloth: 0 },
    skills: { shockwave: 1 },
    skillSlots: 2,
    equip: { weapons: ["sword", null], armor: "cloth", skills: ["shockwave", null, null, null] },
    presets: [null, null, null],
    claimed: [],
    unlocks: [],
    titles: [],
    activeTitle: null,
    activeRun: null,
    lastSettledRun: null,
    pendingResult: null,
    recentRuns: [],
    settings: { music: 0.5, sfx: 0.7, amb: 0.7, shake: !0, damageNumbers: !1, autoPause: !0, enemyHpBars: !0, foreground: !1, react: !0, shadows: !0, elText: !1 },
    tutorialDone: !1,
    achievements: [],
    fr: FG.saveDefaults(),
  };
}

function migrateSave(A) {
  const S = newSaveData();
  if (!A || typeof A != "object") return S;
  const T = typeof A.version == "number" ? A.version : 1;
  if (T < 4) {
    try {
      localStorage.setItem(SAVE_KEY_LEGACY, JSON.stringify(A));
    } catch {}
    return S;
  }
  if (T < 2 && Array.isArray(A.skills)) {
    const E = {};
    for (const R of A.skills) E[R] = 1;
    A.skills = E;
  }
  // 기본 목록에 없는 항목(운명 보드 · 도감 …)도 그대로 가져온다 (2026-12-02: 다시 들어오면 사라지던 버그)
  const C = { ...A, ...S };
  for (const E of Object.keys(S)) {
    if (A[E] === void 0 || A[E] === null) continue;
    const R = S[E],
      h = A[E];
    (typeof R == "number" && typeof h == "number" && isFinite(h)) ||
    (typeof R == "boolean" && typeof h == "boolean") ||
    (Array.isArray(R) && Array.isArray(h))
      ? (C[E] = h)
      : R && typeof R == "object" && typeof h == "object" && !Array.isArray(h)
        ? (C[E] = { ...R, ...h })
        : (R === null || (typeof R == "string" && typeof h == "string")) && (C[E] = h);
  }
  for (
    C.version = SAVE_VERSION,
      !C.weapons.sword && C.weapons.sword !== 0 && (C.weapons.sword = 0),
      C.armors.cloth === void 0 && (C.armors.cloth = 0),
      C.skills.shockwave === void 0 && (C.skills.shockwave = 1),
      (!Array.isArray(C.equip.weapons) || C.equip.weapons.length !== 2) && (C.equip.weapons = ["sword", null]),
      (C.equip.weapons[0] in C.weapons) || (C.equip.weapons[0] = "sword"),
      C.equip.weapons[1] && !(C.equip.weapons[1] in C.weapons) && (C.equip.weapons[1] = null),
      (C.equip.armor in C.armors) || (C.equip.armor = "cloth"),
      Array.isArray(C.equip.skills) || (C.equip.skills = ["shockwave", null, null, null]);
    C.equip.skills.length < 4;
  )
    C.equip.skills.push(null);
  return (
    (C.equip.skills = C.equip.skills.map((E) => (E && E in C.skills ? E : null))),
    (C.gold = Math.max(0, Math.floor(C.gold))),
    // 2026-12-11 기본값 바꿈(피해 숫자 · 앞 배경 끔)을 옛 저장에도 한 번만 적용
    C.settings.def1211b || ((C.settings.damageNumbers = !1), (C.settings.foreground = !1), (C.settings.def1211b = !0)),
    (C.achievements = C.achievements.filter((E) => typeof E == "string")),
    C
  );
}

// 저장 공간 비우기: 진행에 꼭 필요하지 않은 키만
// 초기화로 지운 저장 한 벌: 새 저장인 동안 타이틀에서 되살릴 수 있다
const SAVE_KEY_WIPED = SAVE_KEY + "_wiped";
function freeStorage() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && (k === SAVE_KEY_BACKUP || k === SAVE_KEY_LEGACY || k === "fr_tmFoeThumbs" || k === SAVE_KEY_WIPED || k.startsWith(SAVE_KEY + "_corrupt_"))) localStorage.removeItem(k);
    }
  } catch {}
}
// 저장이 안 될 때 화면 위에 작은 띠 (게임 장면과 따로 — 어느 화면에서든 보이게). 다시 저장되면 사라진다
let troubleEl = null;
function saveTrouble(on) {
  if (typeof document == "undefined") return;
  if (!on) return void (troubleEl && (troubleEl.style.opacity = "0"));
  if (!troubleEl) {
    troubleEl = document.createElement("div");
    troubleEl.style.cssText =
      "position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:90;pointer-events:none;padding:6px 14px;" +
      "font:12px Galmuri11,sans-serif;color:#ffe2d6;background:#2a0f14e6;box-shadow:inset 0 0 0 1px #050208,inset 0 0 0 2px #c0504a;" +
      "transition:opacity .4s;opacity:0";
    troubleEl.textContent = "저장하지 못했습니다 · 브라우저 저장 공간 부족";
    document.body.appendChild(troubleEl);
  }
  troubleEl.style.opacity = "1";
}

class SaveStore {
  constructor() {
    defField(this, "data", newSaveData());
    defField(this, "dirty", !1);
    defField(this, "lastWrite", 0);
    defField(this, "loadError", null);
    defField(this, "lastBackup", 0);
  }
  load() {
    try {
      const S = localStorage.getItem(SAVE_KEY);
      S ? (this.data = migrateSave(JSON.parse(S))) : (this.data = newSaveData());
    } catch {
      this.loadError = "저장 데이터를 읽을 수 없어 백업에서 복구했습니다.";
      try {
        const T = localStorage.getItem(SAVE_KEY);
        // 깨진 저장 사본은 가장 최근 하나만 남긴다 (쌓이면 브라우저 저장 공간 한도에 닿음)
        if (T) {
          for (let i = localStorage.length - 1; i >= 0; i--) {
            const k = localStorage.key(i);
            k && k.startsWith(SAVE_KEY + "_corrupt_") && localStorage.removeItem(k);
          }
          localStorage.setItem(SAVE_KEY + "_corrupt_" + Date.now(), T);
        }
        const C = localStorage.getItem(SAVE_KEY_BACKUP);
        this.data = C ? migrateSave(JSON.parse(C)) : newSaveData();
      } catch {
        this.data = newSaveData();
      }
    }
    return this.data;
  }
  touch() {
    this.dirty = !0;
  }
  tick(S) {
    this.dirty && S - this.lastWrite > 1e3 && this.write();
  }
  write() {
    if (this.sandbox) return void (this.dirty = !1); // 테스트 모드: 진짜 저장에 쓰지 않는다
    let S;
    try {
      S = JSON.stringify(this.data);
    } catch (e) {
      console.warn("save failed", e);
      return void saveTrouble(!0);
    }
    // 저장 공간이 가득 차면: 덜 중요한 것(백업 · 깨진 사본 · 옛 저장 · 시험 창 그림 기억)을 비우고 한 번 더
    for (let tryN = 0; tryN < 2; tryN++) {
      try {
        localStorage.setItem(SAVE_KEY, S);
        if (Date.now() - this.lastBackup > 3e4) {
          try {
            localStorage.setItem(SAVE_KEY_BACKUP, S);
          } catch {
            localStorage.removeItem(SAVE_KEY_BACKUP); // 백업이 안 들어가면 본 저장 자리를 위해 비운다
          }
          this.lastBackup = Date.now();
        }
        this.dirty = !1;
        this.lastWrite = performance.now();
        return void saveTrouble(!1);
      } catch (e) {
        if (tryN) console.warn("save failed", e);
        else freeStorage();
      }
    }
    this.lastWrite = performance.now(); // 실패: 1초마다 다시 해 본다 (tick)
    saveTrouble(!0);
  }
  spend(S) {
    return S < 0 || this.data.gold < S ? !1 : ((this.data.gold -= S), this.write(), !0);
  }
  hasUnlock(S) {
    return !S || this.data.unlocks.includes(S);
  }
  beginRun() {
    const S = {
      id: `${Date.now().toString(36)}_${Math.floor(Math.random() * 1e9).toString(36)}`,
      startedAt: Date.now(),
      gold: 0,
      milestoneGold: 0,
      distance: 0,
      kills: 0,
      elites: 0,
      bosses: 0,
      bossIds: [],
      time: 0,
      prevBest: this.data.best,
      dmgDealt: 0,
      dmgTaken: 0,
      maxHit: 0,
      cleanDist: -1,
    };
    return ((this.data.activeRun = { ...S }), (this.data.pendingResult = null), this.write(), S);
  }
  checkpoint(S) {
    !this.data.activeRun ||
      this.data.activeRun.id !== S.id ||
      ((this.data.activeRun = { ...S, bossIds: [...S.bossIds] }), this.touch());
  }

  settle(S, T = !1) {
    if (this.data.lastSettledRun === S.id) return this.data.pendingResult;
    const C = this.data,
      // 포지로드: 살아서 귀환해야 골드를 가져온다. 쓰러지면 이번 탐험의 골드·거리 보상 모두 잃음
      E = T ? Math.floor(S.gold + S.milestoneGold) : 0,
      R = !1;
    T || (C.claimed = C.claimed.filter((d) => !(S.msDists ?? []).includes(d)));
    ((C.gold += E),
      (C.totalGold += E),
      (C.best = Math.max(C.best, Math.floor(S.distance))),
      (C.runs += 1),
      (C.playTime += S.time),
      (C.kills += S.kills),
      (C.eliteKills += S.elites));
    for (const t of S.bossIds) C.bossKills[t] = (C.bossKills[t] ?? 0) + 1;
    // 도감: 종류별 처치 수
    C.codex = C.codex ?? {};
    for (const [t, n] of Object.entries(S.codex ?? {})) C.codex[t] = (C.codex[t] ?? 0) + n;
    (C.recentRuns.unshift({ dist: Math.floor(S.distance), gold: E, at: Date.now() }),
      (C.recentRuns = C.recentRuns.slice(0, 8)));
    const h = this.grantAchievements(S),
      m = {
        ...S,
        total: E,
        newRecord: R,
        abandoned: T,
        claimedNow: [],
        achievementsNow: h.ids,
        achievementGold: h.gold,
      };
    return ((C.activeRun = null), (C.lastSettledRun = S.id), (C.pendingResult = m), this.write(), m);
  }
  grantAchievements(S) {
    const T = this.data,
      C = [];
    let E = 0;
    for (const R of ACHIEVEMENTS) {
      if (T.achievements.includes(R.id)) continue;
      let h = !1;
      try {
        h = R.check(T, S);
      } catch {
        h = !1;
      }
      h && (T.achievements.push(R.id), C.push(R.id), (E += R.gold));
    }
    return (E > 0 && ((T.gold += E), (T.totalGold += E)), C.length && !S && this.write(), { ids: C, gold: E });
  }
  recoverInterruptedRun() {
    const S = this.data.activeRun;
    return S ? this.settle(S, !1) : null;
  }
  // 테스트 모드 (타이틀 「테스트 모드」): 지금 저장을 복사해 놀이터로 — 나갈 때 진짜 저장을 다시 읽는다
  enterSandbox() {
    this.write();
    this.sandbox = !0;
    this.data = migrateSave(JSON.parse(JSON.stringify(this.data)));
    return this.data;
  }
  exitSandbox() {
    this.sandbox = !1;
    this.dirty = !1;
    return this.load();
  }
  reset() {
    try {
      const cur = localStorage.getItem(SAVE_KEY);
      cur && localStorage.setItem(SAVE_KEY_WIPED, cur);
    } catch {}
    ((this.data = newSaveData()), this.write());
  }
  // 지운 저장이 남아 있고 지금 저장이 아직 손대지 않은 새 저장인가
  canUnwipe() {
    try {
      const d = this.data;
      return !!localStorage.getItem(SAVE_KEY_WIPED) && !(d.runs > 0) && !(d.gold > 0) && !(d.fr?.owned?.length) && !d.fr?.snap;
    } catch {
      return !1;
    }
  }
  unwipe() {
    try {
      const t = localStorage.getItem(SAVE_KEY_WIPED);
      if (!t) return !1;
      localStorage.setItem(SAVE_KEY, t);
      localStorage.removeItem(SAVE_KEY_WIPED);
    } catch {
      return !1;
    }
    this.dirty = !1;
    this.load();
    return !0;
  }
}

export const save = new SaveStore();
