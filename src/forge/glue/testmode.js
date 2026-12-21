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
import { slotFits } from "./stash.js";
import { labTick, labOff } from "./testlab.js";
import { openPanel, closePanel, showPanel } from "./testpanel.js";
import { renderBag } from "./inventory.js";
import { cssToGame } from "../view.js";

let loop = null;
export const T = { god: !0, nocd: !1, mana: !1, still: !0, hp: 1, n: 1, grade: 1, over: {} };
// 조절할 수 있는 능력치: [키, 이름, 한 번에 바뀌는 양, 소수 자리]
export const STATS = [
  ["maxHp", "최대 체력", 50, 0], ["atk", "공격력", 5, 0], ["def", "방어력", 5, 0], ["resist", "저항", 0.05, 2],
  ["moveSpeed", "이동 속도", 10, 0], ["attackSpeed", "공격 속도", 0.1, 2], ["critChance", "치명타 확률", 0.05, 2], ["critDamage", "치명타 피해", 0.1, 2],
  ["skillPower", "스킬 위력", 0.1, 2], ["skillCdMult", "스킬 쿨타임 배율", 0.1, 2], ["dashCd", "대시 쿨타임", 0.05, 2], ["dmgMult", "주는 피해 배율", 0.1, 2],
  ["lifesteal", "흡혈", 0.05, 2], ["knockbackResist", "밀림 저항", 0.1, 2],
];
// 운명 보드 숙련: 모든 직업 · 계통 · 장비를 100레벨로 (놀이터 저장에만)
function maxMastery(d) {
  const DS = IT.bindDestiny(d), top = IT.levelNeed(IT.LV_MAX) + 1;
  for (const C of IT.destinyWeb()) {
    DS[`c:${C.id}`] = top;
    for (const L of C.lines) {
      DS[L.key] = top;
      for (const id of L.items) DS[`i:${id}`] = top;
    }
  }
}

export function enterTestMode(title) {
  const save = R.save;
  save.enterSandbox();
  const d = save.data;
  d.fr && (d.fr.snap = null);
  d.activeRun = null;
  maxMastery(d);
  window.__devUnlock = 1;
  window.__testMode = 1;
  title.scene.start("Run");
  // 덧그림(검은 바닥 · 배경)은 곧바로 돌린다: 로딩 화면이 사라지는 동안 원래 구역 배경(동굴 바위)이 비치지 않게
  loop && clearInterval(loop);
  loop = setInterval(tick, 50);
  // 로딩이 아무리 길어도 끝나면 도구 창을 연다 (느린 컴퓨터에서 60초를 넘기면 창이 안 뜨던 것) — 테스트 모드를 나가면 그만
  const wait = setInterval(() => {
    const sc = window.__run;
    if (!window.__testMode) return void clearInterval(wait);
    if (!(sc && sc.player && sc.world && !sc.frLoad && sc.hud?.())) return;
    clearInterval(wait);
    clearFoes(sc);
    openPanel(API);
  }, 250);
}
export const run = () => (window.__testMode ? window.__run : null);
function clearFoes(sc) {
  for (const e of [...(sc.enemies ?? [])]) e.remove?.();
  sc.enemies = [];
}
// 엔티티 모두 지우기: 적 · 바닥에 떨어진 물건 · 시체 · 날아가는 적 투사체
function clearAll(sc) {
  clearFoes(sc);
  for (const k of sc.fr?.pickups ?? []) k.s?.destroy(), k.b?.destroy(), k.g?.destroy();
  sc.fr?.pickups && (sc.fr.pickups.length = 0);
  for (const c of sc.__death?.list ?? []) c.kill?.();
  sc.__death && (sc.__death.list = []);
  sc.projectiles?.clearAll?.();
}
// 매 프레임 (테스트 모드 동안): 무적 · 쿨타임 · 마나 · 시험장 덧그림
function tick() {
  const sc = run(), p = sc?.player;
  if (!p || !sc.sys?.isActive?.()) return;
  labTick(sc);
  showPanel(!!bagUI());
  p.stats && p.stats !== T.st && overStats(p);
  T.god && ((p.iframes = Math.max(p.iframes ?? 0, 0.2)), (p.hp = p.maxHp));
  T.nocd && p.skills?.cds && p.skills.cds.fill(0);
  T.mana && sc.fr && (sc.fr.mana = sc.fr.maxMana ?? 100); // 마법이 쓰는 마나는 sc.fr.mana (예전엔 쓰이지 않는 p.mana를 채워 무한이 안 먹었다)
  for (const e of sc.enemies ?? []) e.__tmStill && ((e.aggro = !1), e.body && (e.body.vx = 0));
}
// 능력치 덮어쓰기: 장비를 바꿔 능력치가 새로 계산되면(p.stats가 바뀜) 다시 덮는다
function overStats(p) {
  T.st = p.stats;
  T.base = { ...p.stats };
  for (const [k, v] of Object.entries(T.over)) p.stats[k] = v;
  p.hp = Math.min(p.hp, p.maxHp);
  p.weapons?.refresh?.(), p.skills?.refresh?.();
}
function applyAtk() {
  const sc = run(), p = sc?.player;
  if (!p) return;
  applyLoadout(sc);
  overStats(p);
}
function setStat(k, v) {
  const p = run()?.player;
  if (!p?.stats) return;
  v == null ? delete T.over[k] : (T.over[k] = v);
  p.stats[k] = v ?? T.base?.[k] ?? p.stats[k];
  k === "maxHp" && (p.hp = p.maxHp);
  p.weapons?.refresh?.(), p.skills?.refresh?.();
}
const statOf = (k) => run()?.player?.stats?.[k];
const baseOf = (k) => T.base?.[k];
// ── 도구 ──
function spawn(id, n = T.n) {
  const sc = run(), p = sc?.player;
  if (!p) return "";
  let k = 0;
  for (let i = 0; i < n; i++) {
    const x = p.cx + p.facing * (70 + i * 30);
    const z = sc.spawnEnemy(id, x, p.body.y - 8, { force: 1, tm: 1 }) // tm: 영역 밖 판정(체력 회복 · 집으로 돌아가기) 없음 — foes.js inTerritory;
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
// 가방 창에서 끌던 물건을 도구 창이 가로챈다 (게임 화면 밖에서 놓았을 때): 끌기를 멈추고 그 물건을 돌려준다 (가방에서는 빼지 않음)
function takeGameDrag() {
  const h = bagUI(), D = h?.frBag?.drag;
  if (!D?.ghost) return null;
  D.ghost.destroy(), D.gtxt?.destroy();
  h.frBag.drag = null;
  h.frBag.hl = "";
  h.frBag.hlImg?.setVisible(!1), h.frBag.hlBox?.setVisible(!1);
  refreshBag();
  return D.it;
}
// 화면 좌표(브라우저) → 열린 가방 창의 칸 (장착 칸 · 가방 칸)
function bagHitAt(cx, cy) {
  const h = bagUI(), c = window.__game?.canvas?.getBoundingClientRect();
  if (!h?.frBag || !c) return null;
  const { x, y } = cssToGame(cx, cy);
  return h.frBag.hits.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) ?? null;
}
// 게임 화면에 놓기: 장착 칸이면 그 칸에 장착(맞지 않으면 가방에) · 그 밖은 가방에
function dropAt(it, cx, cy, n = 1) {
  const sc = run(), t = bagHitAt(cx, cy);
  if (!sc?.fr || !it) return "";
  if (t?.type === "eq" && slotFits(t.key, it)) {
    sc.fr.equip[t.key] && sc.fr.bag.push(sc.fr.equip[t.key]);
    sc.fr.equip[t.key] = it;
    applyAtk();
    refreshBag();
    return it.name + " — 장착";
  }
  return give(it, !1, n);
}
// 메뉴 칸이 가리키는 것 → 새 아이템
function makeItem(e, grade = T.grade) {
  if (e.lid) return LT.makeLoot(e.lid, 1);
  return IT.makeBase(e.id, grade);
}
function fuse(a, b, grade = T.grade) {
  if (!a || !b) return { err: "" };
  // 칸에 실제 아이템(1차 결과물)이 있으면 2차 융합 (융합로와 같은 규칙: guild.js)
  const x = a.it ?? IT.makeBase(a.id, grade), y = b.it ?? IT.makeBase(b.id, grade);
  const r = x.tier >= 1 || y.tier >= 1 ? IT.fuse2(x, y) : IT.fuse1(x, y);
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
  setStat,
  statOf,
  baseOf,
  STATS,
  takeGameDrag,
  clearFoes: () => run() && clearFoes(run()),
  clearAll: () => run() && clearAll(run()),
  dropAt,
  heal: () => { const p = run()?.player; p && (p.hp = p.maxHp); },
};
export { API };
