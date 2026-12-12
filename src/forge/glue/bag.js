// 가방 열기 · 거점 가방 · 창고 상태
import * as IT from "../items.js";
import * as MOON from "../moon.js";
import * as K from "../keys.js";
import { R, sd } from "./base.js";
import { closeBag, openBag, openBagOn } from "./guild.js";
import { FREE_KEYS, itemKey, mkItem, snapItem } from "./shops.js";
import { progOf } from "./combat.js";

// ── 가방·융합 화면 ─────────────────────────────────
export function toggleBag(sc) {
  const h = sc?.hud?.();
  if (!h || !sc.fr) return;
  if (h.frBag) return void closeBag(h);
  if (h.modalOpen || sc.player?.dead || sc.dying) return;
  openBag(sc, { free: !1, legend: !1 });
}

export const SLOT_KEYS = ["weapon", "s1", "s2", "magic", "armor"];

// 기술 칸 이름 = 지금 키 (조작 키 표를 따른다)
export const SLOT_KO = { weapon: "무기", get s1() { return K.keyName("skill1"); }, get s2() { return K.keyName("skill2"); }, get magic() { return K.keyName("skill3"); }, armor: "방어구" };

// ── 거점 가방 · 저장되는 가방 (2026-11-28) ──
//   가방(d.bag, 저장 키 목록)은 거점과 탐험에 같이 들고 다닌다. 살아 돌아오면 그대로, 쓰러지면 잃는다
//   거점에서는 거점 장면(sc)에 가방을 그리고, 저장 데이터를 탐험 모양(fr)으로 바꿔 넘긴다. 바뀔 때마다 저장에 다시 쓴다
export const BAG_MAX = 50;

 // 5열 × 10줄 (2026-11-29)
export function hubFrOf() {
  const d = sd();
  d.bag ??= [];
  // 예전 저장의 융합석 수(d.stones)는 가방 융합석으로 옮긴다
  if (d.stones > 0) {
    const i = d.bag.findIndex((k) => String(k).startsWith("STONE"));
    const n = d.stones + (i >= 0 ? Number(String(d.bag[i]).split("*")[1]) || 1 : 0);
    i >= 0 ? (d.bag[i] = `STONE*${n}`) : d.bag.length < BAG_MAX ? d.bag.push(`STONE*${n}`) : d.owned.push(`STONE*${n}`);
    d.stones = 0;
  }
  // 5단계 융합 견본 6종을 시험해 보도록 한 번 넣어 준다 (12/12 사용자 요청) — 티어 I(바로 낄 수 있게) · 가방이 차면 창고로
  //   처음 판(fzSample1212)은 티어 III이라 낄 수 없었다 → 그때 받은 것은 티어 I로 바꿔 준다
  if (!d.fzSample1212b) {
    d.fzSample1212b = 1;
    d.items ??= {};
    for (const [a, b] of [["W01", "M01"], ["W05", "M11"], ["W07", "M07"], ["S01", "M14"], ["A03", "A09"], ["M01", "M05"]]) {
      const it = IT.fuse1(IT.makeBase(a, 1), IT.makeBase(b, 1)).item;
      if (!it) continue;
      const k = itemKey(it), old = `${k}@3`;
      d.items[k] = snapItem(it);
      const swap = (L) => { const i = L?.indexOf(old) ?? -1; return i >= 0 && ((L[i] = k), !0); };
      if (d.fzSample1212 && (swap(d.bag) || swap(d.owned) || Object.keys(d.equip ?? {}).some((s2) => d.equip[s2] === old && (d.equip[s2] = k)))) continue;
      d.bag.length < BAG_MAX ? d.bag.push(k) : (d.owned ??= []).push(k);
    }
    d.fzSample1212 = 1;
  }
  // 5단계 무기+마법 612쌍 다시 짠 뒤 무기마다 대표 견본 둘씩 (12/13 사용자 요청) — 티어 I · 가방이 차면 창고로 · 한 번만
  if (!d.fzSample1213) {
    d.fzSample1213 = 1;
    d.items ??= {};
    const PICK = [["W01", "M13"], ["W01", "M17"], ["W02", "M04"], ["W02", "M18"], ["W03", "M29"], ["W03", "M10"], ["W04", "M01"], ["W04", "M12"], ["W05", "M01"], ["W05", "B04"], ["W06", "M04"], ["W06", "M12"], ["W07", "M10"], ["W07", "M17"], ["W08", "M07"], ["W08", "M13"], ["W09", "M07"], ["W09", "M05"], ["W10", "M01"], ["W10", "M17"], ["W11", "M10"], ["W11", "M07"], ["W12", "M01"], ["W12", "M14"], ["W13", "M09"], ["W13", "M02"], ["W14", "M05"], ["W14", "M13"], ["W15", "B05"], ["W15", "M09"], ["W16", "M04"], ["W16", "M17"], ["B01", "M05"], ["B01", "M17"], ["B10", "M14"], ["B10", "M09"]];
    for (const [a, b] of PICK) {
      const it = IT.fuse1(IT.makeBase(a, 1), IT.makeBase(b, 1)).item;
      if (!it) continue;
      const k = itemKey(it);
      if (d.bag.includes(k) || d.owned?.includes(k)) continue;
      d.items[k] = snapItem(it);
      d.bag.length < BAG_MAX ? d.bag.push(k) : (d.owned ??= []).push(k);
    }
  }
  // 5단계 스킬+스킬 · 방어구+방어구 견본 (12/14): 여섯씩 — 한 번만
  if (!d.fzSample1214) {
    d.fzSample1214 = 1;
    d.items ??= {};
    for (const [a, b] of [["S01", "S11"], ["S03", "S24"], ["S05", "S11"], ["S08", "S08"], ["S11", "S11"], ["S16", "S24"], ["A01", "A08"], ["A03", "A03"], ["A05", "A05"], ["A10", "A10"], ["A13", "A13"], ["A19", "A19"]]) {
      const it = IT.fuse1(IT.makeBase(a, 1), IT.makeBase(b, 1)).item;
      if (!it) continue;
      const k = itemKey(it);
      d.items[k] = snapItem(it);
      d.bag.length < BAG_MAX ? d.bag.push(k) : (d.owned ??= []).push(k);
    }
  }
  // 5단계 다음 묶음 견본 (12/13): 무기+무기 · 무기+스킬 · 스킬+마법 · 방어구+마법 둘씩 — 한 번만
  if (!d.fzSample1213b) {
    d.fzSample1213b = 1;
    d.items ??= {};
    for (const [a, b] of [["W01", "W05"], ["W07", "W13"], ["W07", "S05"], ["W01", "S01"], ["S14", "M07"], ["S02", "M09"], ["A03", "M07"], ["A08", "M07"]]) {
      const it = IT.fuse1(IT.makeBase(a, 1), IT.makeBase(b, 1)).item;
      if (!it) continue;
      const k = itemKey(it);
      d.items[k] = snapItem(it);
      d.bag.length < BAG_MAX ? d.bag.push(k) : (d.owned ??= []).push(k);
    }
  }
  const mk = (k) => (k ? mkItem(k) : null), eq = {};
  for (const k of SLOT_KEYS) eq[k] = mk(d.equip[k]);
  return { hub: 1, equip: eq, bag: d.bag.map(mk).filter(Boolean), bagMax: BAG_MAX, fused: 0, mats: d.mats ?? {}, pickups: [], chain: {}, sp: progOf().sp, attr: { ...progOf().attr }, ents: [], zones: [] };
}

// 거점 카메라는 움직이므로, 가방은 카메라가 고정된 작은 UI 장면에 그린다
// (장면 추가는 다음 틱에 처리되므로, 준비될 때까지 기다렸다가 cb — 게임 업데이트 도중 열면 null이라 거점이 멈추던 문제)
export function withBagUI(sc, cb) {
  const SM = sc.scene;
  if (!SM.get("FrBagUI")) {
    class FrBagUI extends R.Phaser.Scene {
      constructor() {
        super("FrBagUI");
      }
    }
    SM.add("FrBagUI", FrBagUI, !0);
  } else SM.isActive("FrBagUI") || SM.launch("FrBagUI");
  let n = 0;
  const go = () => {
    const ui = SM.get("FrBagUI");
    if (ui && ui.sys.settings.status >= 5) return void (MOON.grade(ui, !0), SM.bringToTop("FrBagUI"), cb(ui));
    ++n < 120 && sc.time.delayedCall(16, go);
  };
  go();
}

export const hubBagOpen = (sc) => !!sc?.scene?.get?.("FrBagUI")?.frBag;

// ── 창고 (알비온식, 2026-11-28): 창고 시설에서 연다. 왼쪽 = 창고 칸(종류 탭·스크롤), 오른쪽 = 가방
//   저장: 창고 = 보유 목록(owned)에서 장착 중인 것 하나씩을 뺀 나머지. 옮길 때마다 owned = 창고 + 장착
function stashOf(d) {
  const keys = d.owned.slice();
  for (const k of SLOT_KEYS) {
    const e = d.equip[k];
    if (!e || FREE_KEYS.has(e)) continue;
    const i = keys.indexOf(e);
    i >= 0 && keys.splice(i, 1);
  }
  return keys.map((k) => mkItem(k)).filter(Boolean);
}

export function openStashHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) closeBag(cur);
  if (sc.leaving) return;
  sc.fr = hubFrOf();
  sc.fr.stash = stashOf(sd());
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !1, hub: !0, stash: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}

// 거점 융합로 (2026-11-29): 융합은 여기서만. 가방·장비 물건 둘(전설은 셋)을 올리고 융합석 1개
export function openFuseHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) closeBag(cur);
  if (sc.leaving) return;
  sc.fr = hubFrOf();
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !0, hub: !0, fuse: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}

// 거점 대장간 강화 모루 (4단계, 2026-12-11): 왼쪽 모루 장면 · 오른쪽 내 가방
export function openEnhHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) closeBag(cur);
  if (sc.leaving) return;
  sc.fr = hubFrOf();
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !1, hub: !0, enh: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}

// 거점 판매소 (2026-11-29): 왼쪽 판매소 창(판매대) · 오른쪽 내 가방 — 창고·융합로와 같은 꼴
export function openSellHub(sc) {
  const cur = sc.scene.get("FrBagUI");
  if (cur?.frBag) closeBag(cur);
  if (sc.leaving) return;
  sc.fr = hubFrOf();
  sc.fr.sellQ = [];
  sc.frHubEq = { ...sd().equip };
  withBagUI(sc, (ui) => {
    openBagOn(ui, sc, { free: !1, legend: !1, hub: !0, sell: !0 });
    sc.events.once("shutdown", () => ui.frBag && closeBag(ui));
  });
}
