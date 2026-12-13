// 테스트 모드 (타이틀 「테스트 모드」): 지금 저장을 복사한 놀이터에서 탐험 — 스탯 · 적 · 아이템을 마음대로 (진짜 저장에는 남지 않음)
//   들어가기: enterTestMode(타이틀 장면) → 저장 놀이터(save.enterSandbox) → 탐험 장면이 시험장(zones.js d_arena)에서 시작
//   → 왼쪽 도구 창(testpanel.js, 크리에이티브 가방식 · 가방을 열 때만) · 시험장 덧그림(testlab.js) · 로딩 화면(testload.js) · 음악(audmusic lab)
import * as IT from "../items.js";
import * as LT from "../loot.js";
import { BESTIARY, ZONE_BOSSES } from "../bestiary.js";
import { R } from "./base.js";
import { applyLoadout } from "./runstate.js";
import { bossSrc, travel } from "./zonesys.js";
import { stackIn } from "./icons.js";
import { labTick, labOff } from "./testlab.js";
import { openPanel, closePanel, showPanel } from "./testpanel.js";
import { renderBag } from "./inventory.js";

let loop = null;
export const T = { god: !0, atk: 1, nocd: !1, mana: !1, still: !0, hp: 1, n: 1, grade: 1 };

export function enterTestMode(title) {
  const save = R.save;
  save.enterSandbox();
  const d = save.data;
  d.fr && (d.fr.snap = null);
  d.activeRun = null;
  window.__devUnlock = 1;
  window.__testMode = 1;
  title.scene.start("Run");
  const t0 = Date.now();
  const wait = setInterval(() => {
    const sc = window.__run;
    if (Date.now() - t0 > 60000) return void clearInterval(wait);
    if (!(sc && sc.player && sc.world && !sc.frLoad && sc.hud?.())) return;
    clearInterval(wait);
    clearFoes(sc);
    openPanel(API);
    loop && clearInterval(loop);
    loop = setInterval(tick, 50);
  }, 250);
}
export const run = () => (window.__testMode ? window.__run : null);
function clearFoes(sc) {
  for (const e of [...(sc.enemies ?? [])]) e.remove?.();
  sc.enemies = [];
}
// 매 프레임 (테스트 모드 동안): 무적 · 쿨타임 · 마나 · 시험장 덧그림
function tick() {
  const sc = run(), p = sc?.player;
  if (!p) return;
  labTick(sc);
  showPanel(!!bagUI());
  T.god && ((p.iframes = Math.max(p.iframes ?? 0, 0.2)), (p.hp = p.maxHp));
  T.nocd && p.skills?.cds && p.skills.cds.fill(0);
  T.mana && p.maxMana && (p.mana = p.maxMana);
  for (const e of sc.enemies ?? []) e.__tmStill && ((e.aggro = !1), e.body && (e.body.vx = 0));
}
function applyAtk() {
  const sc = run(), p = sc?.player;
  if (!p) return;
  applyLoadout(sc);
  p.stats && (p.stats.atk *= T.atk);
}
// ── 도구 ──
function spawn(id, n = T.n) {
  const sc = run(), p = sc?.player;
  if (!p) return "";
  let k = 0;
  for (let i = 0; i < n; i++) {
    const x = p.cx + p.facing * (70 + i * 30);
    const z = sc.spawnEnemy(id, x, p.body.y - 8, { force: 1 });
    if (!z) continue;
    k++;
    z.maxHp = z.hp = Math.round(z.maxHp * T.hp);
    T.still && ((z.aggro = !1), (z.__tmStill = 1));
  }
  return k ? `${z0name(id)} ×${k}` : "소환 실패";
}
const z0name = (id) => FOES.find((f) => f.id === id)?.name ?? id;
// 모든 지역 몬스터 (지역 차례대로)
const FOES = [];
for (const [zid, Z] of Object.entries(BESTIARY)) for (const list of Object.values(Z.bands)) for (const m of list) FOES.push({ id: m.id, name: m.name, zid, zname: Z.name, elite: !!m.elite });
// 구역 보스: 그 보스의 구역으로 옮겨 가 보스 방 안(입구 쪽)에 선다 → 원래 흐름대로 문이 닫히고 보스가 나온다 (이미 잡은 보스도 다시)
//   보스는 저마다 제 방의 벽 · 바닥 · 장치를 써서 움직이므로 방 밖에 따로 부르지 않는다
function spawnBoss(i) {
  const sc = run(), B = ZONE_BOSSES[i];
  if (!sc?.player || !B) return "";
  sc.fr.bossDone = (sc.fr.bossDone ?? []).filter((z) => z !== B.zone);
  const go = () => {
    const s = bossSrc(sc), p = sc.player;
    if (!s || s.z.id !== B.zone) return !1;
    const b = s.P.boss, x = s.ox + ((b.dir ?? 1) < 0 ? b.x1 - 70 : b.x0 + 70);
    p.body.x = x, p.body.y = b.y - 2, p.body.vx = p.body.vy = 0, p.facing = (b.dir ?? 1) < 0 ? -1 : 1;
    return !0;
  };
  travel(sc, B.zone, "L");
  // 도착 마무리가 자리를 다시 잡을 수 있으므로, 문이 닫힐 때까지(방에 갇힐 때까지) 계속 방 안에 세운다
  const t0 = Date.now(), w = setInterval(() => { if (Date.now() - t0 > 90000 || sc._br?.locked) return void clearInterval(w); !sc.frLoad && !sc.zoneBusy && !sc._br?.inside && go(); }, 400);
  return B.name;
}
// 열려 있는 가방 창 (없으면 null)
//   탐험 중 가방은 HUD 장면에, 거점 · 시설 가방은 FrBagUI 장면에 열린다
const bagUI = () => {
  const h = run()?.hud?.();
  if (h?.frBag) return h;
  const ui = window.__game?.scene.getScene("FrBagUI");
  return ui?.frBag && ui.sys.isActive() ? ui : null;
};
const refreshBag = () => { const ui = bagUI(); try { ui && renderBag(ui); } catch (e) { console.warn("tm bag", e); } };
// 아이템 하나를 가방에 (쌓이는 것은 기존 묶음에) 또는 바로 장착
function give(it, equip, n = 1) {
  const sc = run();
  if (!sc?.fr || !it) return "";
  if (equip) {
    const k = it.kind === "weapon" ? "weapon" : it.kind === "armor" ? "armor" : it.kind === "magic" ? "magic" : it.kind === "skill" ? (sc.fr.equip.s1 ? "s2" : "s1") : null;
    if (!k) return give(it, !1, n);
    sc.fr.equip[k] && sc.fr.bag.push(sc.fr.equip[k]);
    sc.fr.equip[k] = it;
    applyAtk();
    refreshBag();
    return it.name;
  }
  if (LT.isLoot(it)) {
    it.count = n;
    const s = stackIn(sc.fr.bag, it);
    s ? (s.count = Math.min(LT.STACK_MAX, (s.count ?? 1) + n)) : sc.fr.bag.push(it);
    refreshBag();
    return `${it.name} ×${n}`;
  }
  sc.fr.bag.push(it);
  refreshBag();
  return it.name;
}
// 메뉴 칸이 가리키는 것 → 새 아이템
function makeItem(e, grade = T.grade) {
  if (e.lid) return LT.makeLoot(e.lid, 1);
  return IT.makeBase(e.id, grade);
}
function fuse(a, b, grade = T.grade) {
  if (!a || !b) return { err: "" };
  const r = IT.fuse1(IT.makeBase(a.id, grade), IT.makeBase(b.id, grade));
  return r.item ? r : { err: r.err ?? "만들 수 없는 조합" };
}
function goZone(id) {
  const sc = run();
  sc && travel(sc, id, "L");
}
function leave() {
  closePanel();
  loop && clearInterval(loop);
  loop = null;
  labOff();
  window.__testMode = 0;
  window.__devUnlock = 0;
  R.save.exitSandbox();
  const G = window.__game;
  for (const k of ["Run", "Hud", "FrBagUI", "Result"]) G?.scene.isActive(k) && G.scene.stop(k);
  G?.scene.start("Title");
}

// 도구 창이 부르는 것들
const API = {
  FOES,
  T,
  run,
  spawn,
  spawnBoss,
  give,
  makeItem,
  fuse,
  goZone,
  leave,
  applyAtk,
  clearFoes: () => run() && clearFoes(run()),
  heal: () => { const p = run()?.player; p && (p.hp = p.maxHp); },
};
export { API };
