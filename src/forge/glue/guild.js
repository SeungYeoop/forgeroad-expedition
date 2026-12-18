// 모험가 길드 연결
import * as IT from "../items.js";
import { touchScroll } from "../touch.js";
import { DESC as ZONE_DESC } from "../loadscreen.js";
import * as FOES from "../foes/core.js";
import * as ZN from "../zones.js";
import * as WM from "../worldmap.js";
import * as GU from "../guild.js";
import * as GUI from "../guildui.js";
import * as GH from "../guildhall.js";
import * as DG from "../archi_dungeon.js";
import * as GF2 from "../guildfield.js";
import * as GUI2 from "../guildui2.js";
import { designPt } from "../view.js";
import { R, sd } from "./base.js";
import { hubStats } from "./items.js";
import { stackIn } from "./icons.js";
import { goldHave } from "./recall.js";
import { BAG_MAX, SLOT_KEYS, hubFrOf, toggleBag, withBagUI } from "./bag.js";
import { dragEnd, dragMove, renderBag } from "./inventory.js";
import { FREE_KEYS, itemKey, snapItem } from "./shops.js";
import { toggleMap, zoneOfPlayer } from "./zonesys.js";
import { closeDestiny } from "./destiny.js";

// ── 모험가 길드 (2026-11-30) ──
export const HALL_W = GH.HALL_W;

export const guildDoorX = 870; // hub4 GUILD_X (마을 광장 층)

export const buildHall = (sc, gy) => {
  // 게시판 · 맡은 의뢰의 몬스터 그림을 미리 (게시판을 열 때 비어 보이지 않게)
  const g = GU.state(sd());
  g.board.length || (GU.refreshBoard(g), R.save.touch());
  FOES.preloadRegion(sc, -1, [...new Set([...g.mine, ...g.board].filter((q) => GU.kindOf(q) !== "deliver" && q.mid && !/^hm_/.test(q.mid)).map((q) => q.mid))]);
  return GH.buildHall(sc, R, gy);
};

export const openGuildBoard = (sc, cl) => (closeBagHub(sc), GUI.openBoard(sc, cl));

export const openGuildDesk = (sc, cl) => (closeBagHub(sc), GUI.openDesk(sc, cl));

export const openGuildTavern = (sc, cl) => (closeBagHub(sc), GUI2.openTavern(sc, cl));

// 지도 탁자: M 지도와 같은 지도 (2026-12-01)
export function openGuildMap(sc, cl) {
  closeBagHub(sc);
  const P = { h: null, objs: null, done: 0, nav() {}, confirm() {}, secondary() {} };
  P.close = () => {
    if (P.done) return;
    P.done = 1;
    sc.input?.keyboard?.off("keydown-ESC", P.close), sc.events.off("shutdown", P.close);
    for (const o of P.objs ?? []) o.destroy();
    R.sound.play("close");
    cl?.();
  };
  sc.input.keyboard.on("keydown-ESC", P.close);
  sc.events.once("shutdown", P.close);
  withBagUI(sc, (ui) => {
    if (P.done) return;
    P.objs = WM.drawMap(ui, R, null, sd().seen ?? {}, mapExtra([], P.close));
    R.sound.play("open");
  });
  return P;
}

export const mapExtra = (dungeons, onClose) => {
  const g = GU.state(sd());
  return { dungeons, codex: R.save.data.codex ?? {}, bossKills: R.save.data.bossKills ?? {}, desc: ZONE_DESC, onClose, guild: { dg: GU.dgOpen(g).map((d) => ({ ...d, kind: DG.DUNGEON_KIND[DG.dungeonKind(d.zid)], rk: GU.RANKS[d.rank], can: GU.dgCan(g, d) })), flood: g.flood, pack: g.pack } };
};

export const openGuildYard = (sc, cl) => (closeBagHub(sc), GUI2.openYard(sc, cl));

export const openGuildPlates = (sc, cl) => (closeBagHub(sc), GUI2.openPlates(sc, cl));

export const hallAt = (k) => GH.hallX(k);

// 받은 물건: 가방에, 가득 차면 창고에
export function guildGive(it) {
  const d = sd(), k = bagKeyOf(d, it);
  (d.bag ??= []).length < BAG_MAX ? d.bag.push(k) : d.owned.push(k);
}

// 감정대 (납품): 왼쪽 감정대 장면 · 오른쪽 내 가방
export function openAppraiseHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) closeBag(cur);
  if (sc.leaving) return;
  sc.fr = hubFrOf();
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !1, hub: !0, appraise: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}

// 처치: 토벌 수 · 현상수배 · 던전 주인 · 결투 · 내기
export function guildKill(sc, T) {
  const z = zoneOfPlayer(sc);
  GF2.onKill(sc, T, z?.kind === "dungeon" ? ZN.zoneOfPocket(z)?.id : z?.id);
}

export const floodSpawn = (sc, e) => GF2.floodSpawn(sc, e);

export const duelDeath = (sc) => !!sc.frDuel && (GF2.duelDone(sc, !1), !0);

export const goDuel = (sc) => { GF2.setDuel(GU.state(sd()).rank); sc.startRun(); };

export function toggleBagHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) return void closeBag(cur);
  if (sc.panelOpen || sc.leaving) return;
  sc.fr = hubFrOf();
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !1, hub: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}

export function closeBagHub(sc) {
  const ui = sc?.scene?.get?.("FrBagUI");
  ui?.frBag && closeBag(ui);
}

export const bagKeyOf = (d, it) => {
  const k = itemKey(it);
  it.tier !== 0 && ((d.items ??= {}), (d.items[k] = snapItem(it)));
  return k;
};

export function hubSync(sc) {
  const fr = sc.fr, d = sd();
  if (!fr?.hub) return;
  // 장착 칸: 바뀐 칸만 창고(owned) 수를 맞춘다 (장착한 물건은 창고 수에 들어 있다)
  for (const k of SLOT_KEYS) {
    const nk = fr.equip[k] ? bagKeyOf(d, fr.equip[k]) : null, ok = sc.frHubEq?.[k] ?? null;
    if (nk === ok) continue;
    if (ok && !FREE_KEYS.has(ok)) {
      const i = d.owned.indexOf(ok);
      i >= 0 && d.owned.splice(i, 1);
    }
    nk && !FREE_KEYS.has(nk) && d.owned.push(nk);
    d.equip[k] = nk;
    sc.frHubEq[k] = nk;
  }
  d.bag = fr.bag.map((it) => bagKeyOf(d, it));
  // 창고를 열었으면 보유 목록 = 창고 + 장착 (무료 기본 장비는 세지 않는다)
  fr.stash && (d.owned = [...fr.stash.map((it) => bagKeyOf(d, it)), ...SLOT_KEYS.map((k) => d.equip[k]).filter((k) => k && !FREE_KEYS.has(k))].filter((k) => !FREE_KEYS.has(k)));
  R.save.write();
  sc.player?.applyStats?.(hubStats(sc));
}

// 가방 판매 골드: 탐험 중이면 이번 탐험 골드, 거점이면 모아 둔 골드
export const bagGold = (sc, g) => (sc.run ? (sc.run.gold += g) : ((R.save.data.gold = (R.save.data.gold ?? 0) + g), R.save.write()));

export const bagGoldNow = (sc) => goldHave(sc);

 // 모아 둔 돈 + 이번 탐험에서 번 돈 (2026-12-02: 탐험 중 0으로 보이던 버그)
// 가방은 게임을 멈추지 않는다 (알비온식, 2026-11-28): 걸어 다닐 수 있고, 공격·스킬만 막힌다 (Run.readInput → bagBlocks)
export const bagBlocks = (sc) => !!sc?.hud?.()?.frBag;

// 열린 창(가방 · 지도 · 운명 보드)을 닫는다. 닫은 것이 있으면 true
export function closeOverlays(sc) {
  const h = sc?.hud?.();
  if (!h) return !1;
  const any = !!(h.frBag || h.frMap || h.frDestiny) || h.time.now - (h.frDsAt ?? -1e3) < 60;
  h.frBag && closeBag(h);
  h.frMap && toggleMap(h);
  h.frDestiny && closeDestiny(h);
  return any;
}

// Tab: 열린 창이 있으면 닫고, 없으면 가방
export function tabKey(h) {
  if (h._pauseOpen) return void h.closeModal(!0);
  if (h.frMap || h.frDestiny || h.frBag) return void closeOverlays(h.run);
  toggleBag(h.run);
}

export function tabHub(sc) {
  if (sc.leaving) return;
  if (sc.frDestiny) return void closeDestiny(sc);
  const P = sc.panelOpen;
  if (P) return void (P.busy || P.close?.());
  toggleBagHub(sc);
}

export function openBag(sc, opts) {
  openBagOn(sc.hud(), sc, opts);
}

export function openBagOn(h, sc, opts) {
  if (!h) return;
  const B = (h.frBag = { sc, opts, sel: [], objs: [], info: [], forge: [null, null, null, null], msg: "", hover: null, pin: null, drag: null, hits: [], scroll: 0 });
  B.onMove = (p) => dragMove(h, p);
  B.onUp = (p) => dragEnd(h, p);
  // 휠: 가방 칸 위에서 굴리면 줄을 넘긴다
  B.onWheel = (p0, objs, dx, dy) => {
    const p = designPt(h, p0); // 넓어진 화면: 포인터 자리 → 창 좌표
    const inB = (G) => G && dy && p.x >= G.x && p.x <= G.x + G.w && p.y >= G.y && p.y <= G.y + G.h;
    const G = B.gridBox, S = B.stashBox, CB = B.chestBox;
    if (B.opts.chest && inB(CB)) {
      const s = Math.max(0, Math.min(CB.rows - CB.VR, (B.chScroll ?? 0) + (dy > 0 ? 1 : -1)));
      return void (s !== B.chScroll && ((B.chScroll = s), renderBag(h)));
    }
    if (inB(S)) {
      const s = Math.max(0, Math.min(S.rows - S.VR, (B.stScroll ?? 0) + (dy > 0 ? 1 : -1)));
      return void (s !== B.stScroll && ((B.stScroll = s), renderBag(h)));
    }
    if (!inB(G)) return;
    if (G.grid && B.gScr) return void B.gScr.by(dy > 0 ? 1 : -1); // 부드럽게 (inventory.js albBag)
    const s = Math.max(0, Math.min(G.rows - G.VR, B.scroll + (dy > 0 ? 1 : -1)));
    s !== B.scroll && ((B.scroll = s), renderBag(h));
  };
  h.input.on("pointermove", B.onMove);
  h.input.on("pointerup", B.onUp);
  h.input.on("pointerupoutside", B.onUp); // 게임 화면 밖에서 놓아도 끌던 그림이 남지 않게
  h.input.on("wheel", B.onWheel);
  // 터치: 넘칠 만큼 찬 칸 상자 안에서 위아래로 쓸면 줄 넘기기 (forge/touch.js)
  touchScroll(h, () => [B.opts.chest && B.chestBox, B.stashBox, B.gridBox].filter((G) => G && G.rows > G.VR), () => h.frBag === B, (ph, dy, b) => (ph === "start" && !(b?.grid && B.gScr) ? !1 : B.gScr?.drag(ph, dy)));
  R.sound.play("open");
  renderBag(h);
}

export function closeBag(h) {
  const B = h.frBag;
  if (!B) return;
  h.input.off("pointermove", B.onMove);
  h.input.off("pointerup", B.onUp);
  h.input.off("pointerupoutside", B.onUp);
  h.input.off("wheel", B.onWheel);
  B.gScr?.kill(), B.gridMask?.destroy();
  B.valTw?.remove();
  B.drag?.ghost?.destroy();
  B.hlImg?.destroy();
  B.hlBox?.destroy();
  B.tip?.objs.forEach((o) => o.destroy());
  for (const o of [...B.objs, ...B.info, ...(B.det ?? [])]) (h.tweens.killTweensOf(o), o.destroy());
  h.frBag = null;
  h.frDsAt = h.time.now;
  R.sound.play("close");
  // 융합로 결과 자리에 남은 물건: 잃지 않게 가방으로 (가득 차면 창고)
  const F = B.sc.fr, spill = [];
  if (F) {
    const back = [F.fzOut, ...(B.forge ?? []).map((e) => e?.where === "held" ? e.item : null), ...(F.sellQ ?? []).map((e) => e?.item)].filter(Boolean);
    F.fzOut = null, (B.forge = [null, null, null, null]), (F.sellQ = []);
    for (const it of back) backToBag(F, it) || spill.push(it);
  }
  // 거점 가방: 저장하고 거점 능력치로 (가방이 가득이라 못 돌린 것은 창고로)
  B.opts.hub && (hubSync(B.sc), spill.length && (spill.forEach((it) => sd().owned.push(bagKeyOf(sd(), it))), R.save.write()), (B.sc.fr = null));
  B.opts.onClose && B.sc.time.delayedCall(50, B.opts.onClose);
}

// 가방 칸 배치 (fr.bag은 내용물, fr.bagPos는 칸 위치)
export function bagSlots(fr) {
  const P = (fr.bagPos = fr.bagPos ?? []);
  P.length = fr.bagMax;
  // 같은 아이템이 두 칸에 보이지 않게 (끌어다 놓기 중 겹쳐 보이던 문제)
  const seen = new Set();
  for (let i = 0; i < P.length; i++) (P[i] && fr.bag.includes(P[i]) && !seen.has(P[i])) ? seen.add(P[i]) : (P[i] = null);
  for (let i = fr.bag.length - 1; i >= 0; i--) fr.bag.indexOf(fr.bag[i]) !== i && fr.bag.splice(i, 1);
  for (const it of fr.bag) if (!P.includes(it)) {
    const i = P.indexOf(null);
    i >= 0 && (P[i] = it);
  }
  return P;
}

export const bagReplace = (fr, a, b) => {
  const i = fr.bag.indexOf(a);
  i >= 0 && (b ? (fr.bag[i] = b) : fr.bag.splice(i, 1));
};

export const entItem = (fr, e) => (!e ? null : e.where === "eq" ? fr.equip[e.key] : e.where === "bag" ? bagSlots(fr)[e.key] ?? null : e.where === "stash" ? fr.stashView?.[e.key] ?? null : e.where === "out" ? fr.fzOut ?? null : e.where === "sellq" ? entItem(fr, fr.sellQ?.[e.key]) : e.where === "held" ? e.item ?? null : e.where === "chest" ? fr.__chest?.contents?.[e.key] ?? null : null);

export const sameEnt = (a, b) => !!(a && b && a.where === b.where && a.key === b.key);

// 융합로·판매대에 올린 물건은 가방에서 빠져 그 칸이 직접 든다 (2026-11-29)
let HELD_N = 0;

export const held = (item) => ({ where: "held", key: ++HELD_N, item });

// 든 물건을 가방으로 돌려놓기 (k: 가방 칸 자리). 가방이 가득이면 false. 융합석은 가방 융합석 묶음에 합친다
export function backToBag(fr, it, k) {
  if (!it) return !0;
  const P = bagSlots(fr);
  const bst = stackIn(fr.bag, it);
  if (bst) return (bst.count = (bst.count ?? 1) + (it.count ?? 1)), !0;
  if (fr.bag.length >= fr.bagMax) return !1;
  fr.bag.push(it);
  k != null && !P[k] ? (P[k] = it) : bagSlots(fr);
  return !0;
}

export function forgeResult(B) {
  const fr = B.sc.fr;
  if (B.opts.enh || B.opts.engr) return null;
  const items = B.forge.slice(0, 3).map((e) => entItem(fr, e)).filter(Boolean);
  if (items.length < 2) return null;
  const key = items.map((x) => x.uid).join("|") + (B.opts.legend ? "L" : "");
  if (B.resKey === key) return B.resVal;
  B.resKey = key;
  return (B.resVal = forgeCalc(B, items));
}

function forgeCalc(B, items) {
  if (items.length === 3) return B.opts.legend ? IT.fuseLegend(items) : { err: "전설 융합은 휴식처 융합로에서만 됩니다" };
  return items.some((x) => x.tier >= 1) ? IT.fuse2(items[0], items[1]) : IT.fuse1(items[0], items[1]);
}
