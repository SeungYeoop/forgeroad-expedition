// 알비온식 창고 창
import * as IT from "../items.js";
import * as SND from "../sndgame.js";
import * as UK from "../uikit.js";
import * as SCR from "../screens.js";
import * as PAPER from "../paper.js";
import * as ALB from "../albkit.js";
import { R, elColor, elCss, rnd, sd } from "./base.js";
import { armorDefense, itemCooldown, itemMana } from "./items.js";
import { isStone, itemIcon, rarityColor, mergeStacks } from "./icons.js";
import { applyLoadout } from "./runstate.js";
import { SLOT_KEYS } from "./bag.js";
import { bagReplace, bagSlots, closeBag, sameEnt } from "./guild.js";
import { INK, INK2, INK_R, LIGHT2, albBtn, canDrop, parRar, renderBag, slotK } from "./inventory.js";
import { sellValue } from "./sell.js";
import { albDetail } from "./iteminfo.js";
import { makeHubPanels, noteFound } from "./shops.js";
import { ATTR, addAttr, progOf } from "./combat.js";

// ── 알비온식 창고 (2026-11-28): 가방 창 왼쪽에 같은 종이 창 한 장
//   화면 왼쪽 끝 (가방은 오른쪽 끝, 상세창은 그 사이 · 2026-11-28 요청)
//   머리(상자 문장·제목·개수) → 종류 알약 탭 → 창고 가치 → 칸 6열×7줄 + 스크롤 → 전부 넣기·같은 것 넣기·정렬
export function albStash(h, B, add, slotBox, WX, D) {
  const sc = B.sc, fr = sc.fr, { mkText } = R;
  const ink = (x, y, s, st = "tiny", col = ALB.C.ink, o = {}) => add(mkText(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  const K = slotK(), P = K > 1 ? 42 : 31, COLS = 6, VR = K > 1 ? 5 : 7; // 모바일은 칸만 크게
  const SW = COLS * P - 3 + 30, SH = R.GAME_H - 16, SX = 6, SY = 8;
  B.albStashX = SX + SW;
  add(h.add.image(SX - 4, SY + 6, ALB.parchKey(h, SW, SH - 10, { seed: 41, tone: -0.14 })).setOrigin(0).setDepth(90.5));
  add(h.add.image(SX, SY, ALB.parchKey(h, SW, SH, { seed: 13 })).setOrigin(0).setDepth(91));
  add(h.add.zone(SX, SY, SW, SH).setOrigin(0).setInteractive().setDepth(90.6));
  // 머리
  const tab = (B.stTab ??= "all");
  const tabKo = STASH_TABS.find(([k]) => k === tab)[1];
  add(h.add.image(SX + 7, SY + 6, ALB.medalKey(h, 28, "chest")).setOrigin(0).setDepth(93));
  ink(SX + 40, SY + 13, "창고", "body", ALB.C.ink, { stroke: ALB.C.ink, strokeThickness: 1 });
  ink(SX + SW - 10, SY + 9, "보관", "tiny", ALB.C.label).setOrigin(1, 0);
  ink(SX + SW - 10, SY + 20, `${fr.stash.length}개`, "small", ALB.C.ink, { stroke: ALB.C.ink, strokeThickness: 1 }).setOrigin(1, 0);
  for (const o of ALB.groove(h, SX + 8, SY + 39, SW - 16, 92)) add(o);
  // 종류 탭 (알약: 고른 것은 종이색)
  STASH_TABS.forEach(([k, ko], i) => albBtn(h, add, SX + 8 + i * 32, SY + 45, 30, ko, () => ((B.stTab = k), (B.stScroll = 0), R.sound.play("click"), renderBag(h)), { style: k === tab ? "paper" : "navy" }));
  // 창고 가치 · 보이는 수
  const view = (fr.stashView = fr.stash.filter((it) => tab === "all" || stashKind(it) === tab));
  const val = fr.stash.reduce((s, it) => s + sellValue(it), 0);
  add(h.add.image(SX + 13, SY + 68, "icon_gold").setDepth(95));
  ink(SX + 20, SY + 64, `창고 가치  ${val.toLocaleString()}G`, "tiny", ALB.C.ink);
  // 칸
  const GX = SX + 8 + Math.round((P - 3) / 2), GY0 = SY + 78, GY = GY0 + Math.round((P - 3) / 2);
  const rows = Math.max(VR, Math.ceil((view.length + 1) / COLS));
  B.stScroll = Math.max(0, Math.min(rows - VR, B.stScroll ?? 0));
  const over = D && B.hl?.startsWith("stash:") && canDrop(B, D.it, D.ent, { type: "stash", key: 0 });
  over && add(h.add.rectangle(SX + 6, GY0 - 2, COLS * P + 1, VR * P + 1, 0xffe090, 0.12).setOrigin(0).setStrokeStyle(1, 0xc8a050, 0.8).setDepth(92));
  for (let r = 0; r < VR; r++)
    for (let c = 0; c < COLS; c++) {
      const i = (B.stScroll + r) * COLS + c;
      slotBox(GX + c * P, GY + r * P, { where: "stash", key: i }, { type: "stash", key: i }, "alb", !1, K);
    }
  const sx = SX + SW - 13, sh = VR * P - 3;
  const up = add(h.add.image(sx - 1, GY0, "alb_arr_up").setOrigin(0).setDepth(94).setInteractive({ useHandCursor: !0 }));
  const dn = add(h.add.image(sx - 1, GY0 + sh - 6, "alb_arr_dn").setOrigin(0).setDepth(94).setInteractive({ useHandCursor: !0 }));
  const scr = (d) => {
    const s = Math.max(0, Math.min(rows - VR, B.stScroll + d));
    s !== B.stScroll && ((B.stScroll = s), R.sound.play("click"), renderBag(h));
  };
  up.on("pointerdown", () => scr(-1));
  dn.on("pointerdown", () => scr(1));
  const rh = sh - 16, th = Math.max(12, Math.round((rh * VR) / rows));
  add(h.add.image(sx, GY0 + 8, ALB.railKey(h, rh)).setOrigin(0).setDepth(93));
  add(h.add.image(sx, GY0 + 8 + Math.round(((rh - th) * B.stScroll) / Math.max(1, rows - VR)), ALB.thumbKey(h, th)).setOrigin(0).setDepth(94));
  B.stashBox = { x: SX + 4, y: GY0, w: SW - 8, h: VR * P, rows, VR };
  // 칸 사이 어디에 놓아도 창고로
  B.hits.push({ x: SX + 4, y: GY0 - 2, w: SW - 8, h: VR * P + 2, type: "stash", key: 0 });
  // 아래: 단추 + 안내
  const by = SY + SH - 34;
  for (const o of ALB.groove(h, SX + 8, by - 6, SW - 16, 92)) add(o);
  const move = (pred) => {
    let n = 0;
    for (const it of fr.bag.slice()) if (pred(it)) (bagReplace(fr, it, null), fr.stash.push(it), n++);
    n && (applyLoadout(sc), SND.ui("equip", "buy"));
    B.msg = n ? `창고에 ${n}개 넣음` : "넣을 물건이 없습니다";
    renderBag(h);
  };
  const kinds = new Set(fr.stash.map((it) => it.id));
  const RAR = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }, KO = { weapon: 0, armor: 1, skill: 2, magic: 3, rune: 4 };
  albBtn(h, add, SX + 8, by, 62, "전부 넣기", () => move(() => !0));
  albBtn(h, add, SX + 74, by, 72, "같은 것 넣기", () => move((it) => kinds.has(it.id)));
  albBtn(h, add, SX + 150, by, SW - 158, "정렬", () => {
    mergeStacks(fr.stash);
    fr.stash.sort((a, b) => (KO[a.kind] ?? 9) - (KO[b.kind] ?? 9) || (RAR[IT.RARITY_OF(b)] ?? 0) - (RAR[IT.RARITY_OF(a)] ?? 0) || IT.gradeOf(b) - IT.gradeOf(a) || String(a.name).localeCompare(String(b.name)));
    applyLoadout(sc);
    R.sound.play("click");
    renderBag(h);
  });
}

// 창고 패널 (왼쪽): 종류 탭 · 5열 스크롤 칸 · 전부 넣기 · 같은 종류 넣기 · 정렬 · 창고 가치
const STASH_TABS = [["all", "전체"], ["weapon", "무기"], ["armor", "방어"], ["skill", "스킬"], ["magic", "마법"], ["etc", "기타"]];

const stashKind = (it) => (["weapon", "armor", "skill", "magic"].includes(it.kind) ? it.kind : "etc");

export function drawStash(h, B, add, lt, slotBox) {
  const sc = B.sc, fr = sc.fr, { mkButton } = R;
  const AX = 8, AY = 8, AW = 200, AH = R.GAME_H - 16;
  add(h.add.image(AX, AY, PAPER.woodKey(h, AW, AH, { base: 0x4a3018, dark: 0x1e1208, hi: 0x7a4e2a, vertical: 0, plank: 18 })).setOrigin(0).setDepth(91));
  add(h.add.rectangle(AX, AY, AW, AH).setStrokeStyle(2, 0x1a0e06).setOrigin(0).setDepth(92));
  add(UK.frame(h, AX, AY, AW, AH, { fill: !1, depth: 92.5 }));
  lt(AX + 12, AY + 6, `창 고  ${fr.stash.length}개`, "small");
  const tab = (B.stTab ??= "all");
  STASH_TABS.forEach(([k, ko], i) => {
    const b = mkButton(h, AX + 6 + i * 31.5, AY + 26, 30, 16, ko, () => ((B.stTab = k), (B.stScroll = 0), R.sound.play("click"), renderBag(h)), { small: !0, depth: 97, style: k === tab ? "green" : void 0 });
    B.objs.push(...b.container);
  });
  // 보이는 목록 (탭으로 거른다) — stashView[i]가 칸 i의 물건
  const view = (fr.stashView = fr.stash.filter((it) => tab === "all" || stashKind(it) === tab));
  const COLS = 5, VR = 6, CW = 37, CH = 37, GX = AX + 23, GY = AY + 66;
  const rows = Math.max(VR, Math.ceil((view.length + 1) / COLS));
  B.stScroll = Math.max(0, Math.min(rows - VR, B.stScroll ?? 0));
  add(h.add.rectangle(AX + 6, GY - 22, AW - 12, VR * CH + 6, 0x0e0804, 0.75).setOrigin(0).setDepth(91));
  for (let r = 0; r < VR; r++)
    for (let c = 0; c < COLS; c++) {
      const i = (B.stScroll + r) * COLS + c;
      slotBox(GX + c * CW, GY + r * CH, { where: "stash", key: i }, { type: "stash", key: i }, "pocket");
    }
  if (rows > VR) {
    const bx = AX + AW - 7, by = GY - 18, bh = VR * CH - 2;
    add(h.add.rectangle(bx, by, 3, bh, 0x2a1a0e, 1).setOrigin(0).setDepth(93));
    add(h.add.rectangle(bx, by + (bh * B.stScroll) / rows, 3, Math.max(10, (bh * VR) / rows), 0xd0a060, 1).setOrigin(0).setDepth(94));
  }
  B.stashBox = { x: AX + 4, y: GY - 22, w: AW - 8, h: VR * CH + 6, rows, VR };
  // 칸 사이 어디에 놓아도 창고로
  B.hits.push({ x: AX + 4, y: GY - 22, w: AW - 8, h: VR * CH + 6, type: "stash", key: 0 });
  // 단추: 전부 넣기 · 같은 종류 넣기 · 정렬
  const by = GY + VR * CH - 10;
  const move = (pred) => {
    let n = 0;
    for (const it of fr.bag.slice()) if (pred(it)) (bagReplace(fr, it, null), fr.stash.push(it), n++);
    n && (applyLoadout(sc), SND.ui("equip", "buy"));
    B.msg = n ? `창고에 ${n}개 넣음` : "넣을 물건이 없습니다";
    renderBag(h);
  };
  const b1 = mkButton(h, AX + 8, by, 60, 18, "전부 넣기", () => move(() => !0), { small: !0, depth: 97, style: "green" });
  const kinds = new Set(fr.stash.map((it) => it.id));
  const b2 = mkButton(h, AX + 71, by, 66, 18, "같은 것 넣기", () => move((it) => kinds.has(it.id)), { small: !0, depth: 97 });
  const RAR = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }, KO = { weapon: 0, armor: 1, skill: 2, magic: 3, rune: 4 };
  const b3 = mkButton(h, AX + 140, by, 52, 18, "정렬", () => {
    mergeStacks(fr.stash);
    fr.stash.sort((a, b) => (KO[a.kind] ?? 9) - (KO[b.kind] ?? 9) || (RAR[IT.RARITY_OF(b)] ?? 0) - (RAR[IT.RARITY_OF(a)] ?? 0) || IT.gradeOf(b) - IT.gradeOf(a) || String(a.name).localeCompare(String(b.name)));
    applyLoadout(sc);
    R.sound.play("click");
    renderBag(h);
  }, { small: !0, depth: 97 });
  B.objs.push(...b1.container, ...b2.container, ...b3.container);
  // 창고 가치 (거점 판매가 합)
  const val = fr.stash.reduce((s, it) => s + sellValue(it), 0);
  add(h.add.image(AX + 16, by + 34, "icon_gold").setDepth(95).setScale(0.8));
  lt(AX + 26, by + 27, `창고 가치 ${val.toLocaleString()}G`, "tiny", "#ffd84a");
  lt(AX + 12, by + 42, "우클릭: 가방 ↔ 창고", "tiny", LIGHT2);
}

// 칸 바탕 그림 (hi: 강조)
export function slotKey(style, big, hi, it) {
  if (style.startsWith("alb")) return ALB.slotKey(style, hi, it);
  return style === "pocket" ? (hi ? "inv_pocket_hi" : "inv_pocket") : style === "stone" ? (hi || it ? "inv_stone_hi" : "inv_stone") : big ? (hi ? "inv_socket_big_hi" : "inv_socket_big") : hi ? "inv_socket_hi" : "inv_socket";
}

// 마우스 올리기: 화면 전체를 다시 만들지 않고 칸 강조와 설명 종이만 바꾼다 (렉 원인이었음)
export function setHover(h, hv) {
  const B = h.frBag;
  if (!B) return;
  B.hover = hv;
  for (const S of B.slots) {
    const hov = !!(hv?.e && sameEnt(hv.e, S.e));
    S.bg.active && S.bg.setTexture(slotKey(S.style, S.big, S.lock || hov, S.it));
  }
  for (const o of B.det) (h.tweens.killTweensOf(o), o.destroy());
  B.det = [];
  renderDetail(h, ...B.detArgs);
}

export function renderDetail(h, PX, PY, PW, PH) {
  if (h.frBag?.alb) return albDetail(h);
  const B = h.frBag, sc = B.sc, fr = sc.fr;
  const { mkText, mkButton } = R;
  const add = (o) => (B.det.push(o), o);
  const it = B.hover?.it;
  if (!it && !(fr.sp > 0) && !B.showStats) return;
  add(h.add.image(PX + PW / 2, PY + PH / 2, PAPER.noteKey(h, PW, PH, 17)).setDepth(92));
  add(h.add.circle(PX + PW / 2, PY + 6, 3, 0xc83a2a).setDepth(95));
  const t = (x, y, s, st, col, o = {}) => add(mkText(h, x, y, s, st, col, o).setDepth(95));
  if (!it) {
    const p = sc.player;
    t(PX + 12, PY + 12, `방랑 대장장이  Lv ${sc.build?.level ?? progOf().level}`, "small", INK);
    t(PX + PW - 12, PY + 14, `체력 ${Math.round(p.hp)}/${p.maxHp}`, "tiny", INK2).setOrigin(1, 0);
    t(PX + 12, PY + 28, fr.sp ? `남은 능력치 포인트 ${fr.sp}` : "레벨 업마다 능력치 +1", "tiny", fr.sp ? INK_R : INK2);
    fr.attr = fr.attr ?? { str: 0, vit: 0, int: 0, agi: 0, luk: 0 };
    ATTR.forEach(([k, ko, col, fx], i) => {
      const y = PY + 44 + i * 18;
      t(PX + 12, y, ko, "small", INK);
      t(PX + 44, y, `${fr.attr[k]}`, "small", INK_R);
      t(PX + 62, y + 2, fx(fr.attr[k]), "tiny", INK2, { wordWrap: { width: PW - 92, useAdvancedWrap: !0 } });
      if (fr.sp > 0) {
        const b = mkButton(h, PX + PW - 28, y - 1, 18, 15, "+", () => addAttr(h, k, 1), { small: !0, depth: 96, style: "green" });
        B.det.push(...b.container);
      }
    });
    return;
  }
  add(h.add.image(PX + 24, PY + 26, itemIcon(sc, it)).setDepth(95).setScale(1.6));
  t(PX + 44, PY + 12, it.name, "small", it.el ? ink2(elCss(it.el)) : parRar(it), { wordWrap: { width: PW - 54, useAdvancedWrap: !0 } });
  t(PX + 44, PY + 28, `${IT.KIND_KO[it.kind]}${it.el ? " · " + IT.elName(it.el) : ""} · ${it.tier === 0 ? (it.relic ? "보스 유물" : "기본") : `${it.catKo ?? ""} ${IT.TIER_KO[it.tier]}`}`, "tiny", INK2);
  add(h.add.rectangle(PX + 10, PY + 42, PW - 20, 1, 0x9a7448).setOrigin(0).setDepth(95));
  let y = PY + 46;
  const line = (s, st = "tiny", col = INK) => {
    const o = t(PX + 12, y, s, st, col, { wordWrap: { width: PW - 24, useAdvancedWrap: !0 } });
    y += o.height + 3;
  };
  line(IT.describe(it));
  it.tier > 0 && line(`재료: ${it.mats.map((m) => IT.BASE[m]?.name ?? m).join(" + ")}`, "tiny", INK2);
  if (it.kind === "skill" || it.kind === "magic") {
    const mana = itemMana(it);
    line(`쿨타임 ${itemCooldown(it).toFixed(1)}초${mana ? ` · 마나 ${mana}` : ""}`, "tiny", "#183f88");
  }
  it.kind === "armor" && line(`방어 ${armorDefense(it)}`, "tiny", "#183f88");
  it.kind === "rune" && line("장착 불가 · 융합 재료 전용", "tiny", INK_R);
  const e = B.hover.e;
  const hint = B.hover.res ? "융합 결과물" : fr.stash && e?.where === "stash" ? "우클릭: 가방으로" : fr.stash && e?.where === "bag" ? "우클릭: 창고로" : e?.where === "eq" ? "우클릭: 해제" : "우클릭: 장착";
  t(PX + PW / 2, y + 4, hint, "tiny", INK2).setOrigin(0.5, 0);
  // 종이를 내용 높이에 맞추고 아래쪽에 붙인다 (게임 화면을 덜 가리게 · 2026-11-28)
  const nh = Math.max(70, Math.min(PH, y + 22 - PY)), dy = PH - nh;
  B.det[0].destroy();
  B.det[0] = h.add.image(PX + PW / 2, PY + nh / 2, PAPER.noteKey(h, PW, nh, 17)).setDepth(92);
  for (const o of B.det) o.y += dy;
}

export const ink2 = (css) => SCR.ink(css);

export function hideTip() {}

export function moveTip() {}

export function takeOut(fr, s) {
  // 융합로 결과 자리 (2026-11-29): 다 된 물건은 꺼내 갈 때까지 불 앞에 놓여 있다
  if (s.where === "out") {
    const it = fr.fzOut;
    fr.fzOut = null;
    return it;
  }
  if (s.where === "stash") {
    const it = fr.stashView?.[s.key];
    const i = it ? fr.stash.indexOf(it) : -1;
    i >= 0 && fr.stash.splice(i, 1);
    return it;
  }
  if (s.where === "eq") {
    const it = fr.equip[s.key];
    fr.equip[s.key] = null;
    return it;
  }
  const P = bagSlots(fr);
  const it = P[s.key];
  bagReplace(fr, it, null);
  P[s.key] = null;
  return it;
}

export function doFuse(h, result, st) {
  const B = h.frBag;
  const sc = B.sc, fr = sc.fr;
  if (!isStone(st)) return void R.sound.play("error");
  if ((st.count = (st.count ?? 1) - 1) <= 0 && fr.bag.includes(st)) {
    const P0 = bagSlots(fr), i0 = P0.indexOf(st);
    bagReplace(fr, st, null);
    i0 >= 0 && (P0[i0] = null);
  }
  const sel = B.sel.filter((s) => s.item);
  // 장착 칸 재료가 있으면 결과물은 그 칸으로
  const eqSlot = sel.find((s) => s.where === "eq" && slotFits(s.key, result))?.key;
  // 가방 인덱스가 큰 것부터 제거
  const P = bagSlots(fr);
  const bagSel = sel.filter((s) => s.where === "bag");
  const firstSlot = bagSel.length ? Math.min(...bagSel.map((s) => s.key)) : -1;
  for (const s of sel.filter((s) => s.where === "eq")) fr.equip[s.key] = null;
  for (const s of bagSel) (bagReplace(fr, s.item, null), (P[s.key] = null));
  // 결과물은 가방·장비로 보내지 않고 융합로 결과 자리에 둔다 (2026-11-29 사용자 요청) — 꺼내 갈 때까지
  sel.some((s) => s.where === "out") && (fr.fzOut = null);
  if (B.opts.fuse) fr.fzOut = result;
  else if (eqSlot) fr.equip[eqSlot] = result;
  else {
    const auto = SLOT_KEYS.find((k) => !fr.equip[k] && slotFits(k, result));
    auto ? (fr.equip[auto] = result) : fr.bag.push(result);
  }
  // 무기·갑옷 칸이 비어도 그대로 (맨주먹 · 맨몸)
  fr.bag = fr.bag.filter((x) => x !== fr.equip.weapon && x !== fr.equip.armor);
  firstSlot >= 0 && fr.bag.includes(result) && !P.includes(result) && (P[firstSlot] = result);
  fr.fused++;
  sd().fusedTotal = (sd().fusedTotal ?? 0) + 1; // 업적 "명장의 손길"
  noteFound(fr, result);
  applyLoadout(sc);
  B.sel = [];
  B.msg = "";
  fusionFx(h, result);
  renderBag(h);
}

export function slotFits(k, it) {
  return (k === "weapon" && it.kind === "weapon") || (k === "armor" && it.kind === "armor") || ((k === "s1" || k === "s2" || k === "magic") && (it.kind === "skill" || it.kind === "magic"));
}

function fusionFx(h, it) {
  const c = it.el ? elColor(it.el) : rarityColor(it);
  const cx = h.frBag?.altar?.x ?? R.GAME_W / 2, cy = h.frBag?.altar?.y ?? R.GAME_H / 2;
  h.cameras.main.shake(160, 0.006);
  SND.ui("anvil", "hit", 1.2), R.sound.play("magic", 0.5);
  const fl = h.add.rectangle(0, 0, R.GAME_W, R.GAME_H, c, 0.5).setOrigin(0).setDepth(99).setBlendMode(R.Phaser.BlendModes.ADD);
  h.tweens.add({ targets: fl, alpha: 0, duration: 500, onComplete: () => fl.destroy() });
  for (let i = 0; i < 24; i++) {
    const s = h.add.image(cx, cy, "px1").setTint(i % 3 ? c : 0xffffff).setScale(3).setDepth(99).setBlendMode(R.Phaser.BlendModes.ADD);
    const a = (i / 24) * Math.PI * 2;
    h.tweens.add({ targets: s, x: cx + Math.cos(a) * rnd(80, 180), y: cy + Math.sin(a) * rnd(60, 140), alpha: 0, scale: 0.5, duration: 700, ease: "Cubic.easeOut", onComplete: () => s.destroy() });
  }
  R.sound.play("levelup");
}

export function bagOpen(h) {
  return !!h.frBag;
}

export function closeBagHud(h) {
  closeBag(h);
}

let PANELS = null;

export function panels() {
  return (PANELS = PANELS ?? makeHubPanels());
}
