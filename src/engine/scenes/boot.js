// Boot 장면: 텍스처 굽기 · 애니 등록
import Phaser from "phaser";
import * as FG from "../../forge/glue.js";
import { FONT_BIG, FONT_BODY, FONT_SMALL, FONT_TINY, GAME_H, GAME_W } from "../consts.js";
import { ARMORS } from "../data/armors.js";
import { bakeWeaponTex } from "../data/weapons.js";
import { bakeMiscTex } from "../art/oldfoes.js";
import { bakeHubTex, bakePerkTex, bakeUiTex } from "../art/uitex.js";
import { save } from "../save.js";

// 타이틀에 필요 없는 그림 (시작 로딩 줄이기 12/11): 아이템 아이콘 · 거점 첫 장면에 쓰는 그림
//   타이틀이 뜬 뒤 한 장면에 몇 ms씩만 나눠 굽고(bootRestSoon — 멈칫하지 않게 12/19), 그 전에 거점 · 탐험 · 게시판을 열면 그 자리에서 마저 굽는다(bootRest)
//   옛 몬스터 · 보스 그림은 굽지 않는다: 나올 때 그 한 마리만 (glue/shops.js oldFoe)
let restJob = null;
const REST = function* (s) {
  yield* FG.bootIconsLate(s);
  // 주인공 (지금 입은 갑옷)
  try {
    const t = FG.hubStats(s);
    yield* FG.HERO.heroJob(s, FG.HERO_R(), t.armorId, t.armorLevel ?? 0);
  } catch (e) { console.warn("hero prebake", e); } // 못 구우면 거점에서 그때 굽는다
  // 거점 밤하늘 · 작은 지도 틀
  yield* FG.moonWarm(s);
  FG.miniFrameKey(s);
};
const restDone = () => { if (globalThis.__frRestDone) return; globalThis.__frRestDone = 1; for (const f of globalThis.__frRestQ?.splice(0) ?? []) f(); };
export function bootRest(scene) {
  window.__ldHandoff?.(300); // 타이틀을 거치지 않고 거점 · 탐험으로 바로 갔으면 시작 로딩을 여기서 치운다
  if (globalThis.__frRestDone) return;
  restJob ??= REST(scene);
  while (!restJob.next().done);
  restDone();
}
// 시작 단추: 덜 구운 것이 있으면 작은 초승달을 돌리며 조금씩 마저 굽고 넘어간다 (한꺼번에 구워 화면이 멈추던 것 — 12/19)
export function bootRestWait(scene, ok) {
  if (globalThis.__frRestDone) return void ok();
  restJob ??= REST(scene);
  const el = document.createElement("div");
  el.id = "loading";
  el.innerHTML = '<div class="st"><div class="moon"><div class="cres"></div></div></div>';
  document.body.appendChild(el);
  el.animate?.([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], 700); // 금방 끝나면 아예 보이지 않는다
  const step = () => {
    const t0 = performance.now();
    while (performance.now() - t0 < 14) if (restJob.next().done) {
      scene.events.off("update", step);
      restDone(), ok(), el.remove();
      return;
    }
  };
  scene.events.on("update", step);
  scene.events.once("shutdown", () => (scene.events.off("update", step), el.remove()));
}
export function bootRestSoon(scene, delay = 2900) {
  const step = () => {
    if (globalThis.__frRestDone) return void scene.events.off("update", step);
    restJob ??= REST(scene);
    const t0 = performance.now();
    // 느린 기기는 장면이 길다 → 그 3할까지 (안 그러면 준비가 한없이 늘어진다)
    const ms = Math.max(4, Math.min(12, (scene.game.loop.delta || 16) * 0.3));
    while (performance.now() - t0 < ms) if (restJob.next().done) return restDone();
  };
  scene.time.delayedCall(delay, () => scene.events.on("update", step));
  scene.events.once("shutdown", () => scene.events.off("update", step));
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }
  async create() {
    var C;
    const S = performance.now();
    try {
      await Promise.all([FONT_BODY, FONT_SMALL, FONT_TINY, FONT_BIG].map((E) => document.fonts.load(`12px ${E}`, "가나다ABC123")));
    } catch {}
    // 단계별 걸린 시간 (window.__bootT) — 시작 로딩 줄이기용
    const BT = (window.__bootT = { font: Math.round(performance.now() - S) }), st = (k, f) => { const t0 = performance.now(); f(); BT[k] = Math.round(performance.now() - t0); };
    (st("save", () => save.load()),
      st("weapon", () => bakeWeaponTex(this)),
      st("forge", () => FG.bootTextures(this)),
      st("misc", () => bakeMiscTex(this)),
      st("ui", () => bakeUiTex(this)),
      st("hub", () => bakeHubTex(this)),
      st("perk", () => bakePerkTex(this)),
      st("late", () => FG.bootLate(this)),
      st("vig", () => this.makeVignette()),
      st("anims", () => this.makeAnims()),
      console.info(`[boot] assets generated in ${(performance.now() - S).toFixed(0)}ms`),
      void C);
    // 끊긴 탐험은 정산만 하고 '지난 탐험 이어보기'는 띄우지 않는다 (2026-11-29)
    // 탐험 중에 나간 저장(fr.snap)이 있으면 정산하지 않고 그 자리에서 이어 한다 (2026-12-02)
    save.data.fr?.snap ? (save.data.activeRun = null) : save.recoverInterruptedRun() && ((save.data.pendingResult = null), save.write());
    navigator.storage?.persist?.().catch(() => {}); // 브라우저가 저장을 지우지 않게
    // 타이틀로 (index.html __ldDone — 시작 로딩의 초승달은 타이틀 어둠이 걷힐 때 사라진다)
    const go = () => this.scene.start("Title", { recovered: null });
    window.__ldDone ? window.__ldDone(go) : go();
  }
  makeVignette() {
    const S = document.createElement("canvas");
    ((S.width = GAME_W), (S.height = GAME_H));
    const T = S.getContext("2d"),
      C = T.createRadialGradient(GAME_W / 2, GAME_H / 2, GAME_H * 0.35, GAME_W / 2, GAME_H / 2, GAME_W * 0.62);
    (C.addColorStop(0, "rgba(0,0,0,0)"),
      C.addColorStop(1, "rgba(0,0,0,0.85)"),
      (T.fillStyle = C),
      T.fillRect(0, 0, GAME_W, GAME_H),
      this.textures.exists("vignette") && this.textures.remove("vignette"),
      this.textures.addCanvas("vignette", S));
  }
  makeAnims() {
    const S = this.anims,
      T = (R, h, m, t, a = -1) => {
        (S.exists(R) && S.remove(R),
          S.create({ key: R, frames: m.map((v) => ({ key: h, frame: v })), frameRate: t, repeat: a }));
      };
    for (const R of ARMORS) {
      const h = `player_${R.id}`;
      // 창(UI)용 대기 동작만 (게임 속 주인공은 hero.js 재생기가 세 겹을 직접 넘긴다)
      T(`pl_${R.id}_idle`, h, FG.HERO.ANIM.idle.f.map((_, i) => i), 1000 / FG.HERO.ANIM.idle.ms);
    }
    const C = [
      ["fx_slash", 4, 28],
      ["fx_heavy", 4, 22],
      ["fx_twin", 4, 30],
      ["fx_spin", 4, 24],
      ["fx_thrust", 4, 26],
      ["fx_punch", 4, 30],
      ["fx_smash", 5, 20],
      ["flame", 4, 14],
      ["explode", 7, 20],
      ["hitspark", 4, 30],
      ["ring", 6, 24],
      ["iceburst", 5, 16],
      ["rockspike", 4, 14],
      ["icespike", 4, 14],
      ["vine", 4, 12],
      ["tentacle_up", 4, 12],
    ];
    for (const [R, h, m] of C)
      T(
        R,
        R,
        Array.from({ length: h }, (t, a) => a),
        m,
        0,
      );
    const E = [
      ["flame_anim", "flame", 4, 12],
      ["coin_spin", "coin", 6, 12],
      ["coinbig_spin", "coinbig", 6, 10],
      ["p_orb_anim", "p_orb", 4, 14],
      ["p_void_anim", "p_void", 4, 10],
      ["p_arcane_anim", "p_arcane", 4, 12],
      ["shockwave_anim", "shockwave", 4, 14],
      ["pool_poison_anim", "pool_poison", 4, 4],
      ["pool_void_anim", "pool_void", 4, 4],
      ["altar_anim", "altar", 4, 4],
      ["shrine_deal_anim", "shrine_deal", 4, 4],
      ["spring_anim", "spring", 4, 4],
      ["riftgate_anim", "riftgate", 4, 6],
      ["hub_torch_anim", "hub_torch", 4, 8],
      ["portalfx_anim", "portalfx", 4, 8],
    ];
    for (const [R, h, m, t] of E)
      T(
        R,
        h,
        Array.from({ length: m }, (a, v) => v),
        t,
      );
    for (const R of ["npc_smith", "npc_armorer", "npc_trainer", "npc_mage", "npc_quarter", "npc_scribe", "npc_trader"])
      T(`${R}_idle`, R, [0, 1, 2, 3], 4);
  }
}
