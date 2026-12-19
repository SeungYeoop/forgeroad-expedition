// 끌어다 놓기 · 인벤토리 · 알비온식 가방
import * as IT from "../items.js";
import * as K from "../keys.js";
import { touchScroll } from "../touch.js";
import * as SND from "../sndgame.js";
import * as UK from "../uikit.js";
import * as PAPER from "../paper.js";
import * as INV from "../invart.js";
import * as ALB from "../albkit.js";
import * as LT from "../loot.js";
import * as GU from "../guild.js";
import { R, elColor, sd } from "./base.js";
import { albIcon, isStone, itemIcon, mergeStacks, rarityColor, rarityDeco, sameStack, stackIn, stackable } from "./icons.js";
import { applyLoadout } from "./runstate.js";
import { albChestWin, dropItem, pullWaiting, rarCss, stoneCount } from "./loot.js";
import { goldHave } from "./recall.js";
import { SLOT_KEYS, SLOT_KO } from "./bag.js";
import { backToBag, bagGold, bagGoldNow, bagReplace, bagSlots, closeBag, entItem, forgeResult, held, hubSync, sameEnt } from "./guild.js";
import { FZW, albAltar } from "./fuse.js";
import { albAnvil, enhFits, enhSlotFor, ENH_NO } from "./enhance.js";
import { albEngrave, engrFits, engrSlotFor, ENGR_NO } from "./engrave.js";
import { SELL_N, albAppraiseWin, albSellWin, guildDeliver, sellValue } from "./sell.js";
import { albStash, doFuse, drawStash, hideTip, moveTip, renderDetail, setHover, slotFits, slotKey, takeOut } from "./stash.js";
import { FREE_KEYS, itemKey } from "./shops.js";
import { progOf } from "./combat.js";
import { isUsable, setUseSlot, useLid, useSlotAt, useSlots } from "./consume.js";
import { TOUCH } from "../touch.js";
import { bindList, makeScroller } from "../smoothscroll.js";
import { zoneNameOf } from "./destiny.js";
import { VIEW, designPt } from "../view.js";

// ── 끌어다 놓기 ──
// split: 우클릭 끌기 = 쌓인 것의 절반만 집는다 (마인크래프트식). 끌지 않고 놓으면 우클릭 바로 하기
function dragStart(h, ent, p, split = 0) {
  p = designPt(h, p); // 넓은 화면: 화면 좌표 → 창 좌표 (view.js)
  const B = h.frBag;
  const it = ent.where === "forge" ? entItem(B.sc.fr, B.forge[ent.key]) : entItem(B.sc.fr, ent);
  if (!it) return;
  B.drag = { ent, it, x0: p.x, y0: p.y, ghost: null, split };
}
// 나누기 · 버리기를 할 수 있는 칸 (가방 · 창고에 든 쌓이는 물건)
const canSplit = (e, it) => (e.where === "bag" || e.where === "stash") && stackable(it) && (it.count ?? 1) > 1;
// 바닥에 버릴 수 있나: 탐험 중 · 가방 창만 열려 있을 때 · 가방 창 밖
function groundOk(B, p) {
  const sc = B.sc, o = B.opts, w = B.albWin;
  if (o.hub || o.stash || o.sell || o.fuse || o.enh || o.engr || o.chest || o.appraise || !sc.player || sc.player.dead || !sc.fr?.pickups || !w) return !1;
  return p.x < w.WX - 2 || p.x > w.WX + w.WW + 2 || p.y < w.WY - 2 || p.y > w.WY + w.WH + 2;
}

export function dragMove(h, p) {
  p = designPt(h, p); // 넓은 화면: 화면 좌표 → 창 좌표 (view.js)
  const B = h.frBag;
  if (!B) return;
  moveTip(h, p);
  const D = B.drag;
  if (!D) return;
  if (!D.ghost && Math.hypot(p.x - D.x0, p.y - D.y0) > 4) {
    B.hover = null;
    hideTip(h);
    D.ghost = h.add.image(p.x, p.y, (B.alb ? albIcon(B.sc, D.it) : itemIcon(B.sc, D.it))).setDepth(99).setScale(B.alb ? 1 : 1.6).setAlpha(0.9);
    // 집은 개수 (나누기면 절반)
    const n = D.split || (stackable(D.it) ? D.it.count ?? 1 : 0);
    n > 1 && (D.gtxt = R.mkText(h, p.x + 12, p.y + 6, `${n}`, "tiny", "#f4ecd8", { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(1, 0).setDepth(99.5));
    R.sound.play("click");
    renderBag(h);
  }
  if (D.ghost) {
    D.ghost.setPosition(p.x, p.y);
    D.gtxt?.setPosition(p.x + 12, p.y + 6);
    // 창 밖(버리기 자리)이면 흐리게
    D.ghost.setAlpha(groundOk(B, p) ? 0.55 : 0.9);
    const t = hitAt(B, p.x, p.y);
    const k = t ? `${t.type}:${t.key}` : "";
    if (k !== B.hl) {
      B.hl = k;
      const ok = t && canDrop(B, D.it, D.ent, t);
      B.hlImg = B.hlImg ?? h.add.image(0, 0, "vx_glow").setBlendMode(R.Phaser.BlendModes.ADD).setDepth(98);
      B.hlBox = B.hlBox ?? h.add.rectangle(0, 0, 10, 10).setStrokeStyle(2, 0x9aff9a).setDepth(98);
      B.hlImg.setVisible(!1);
      B.hlBox.setVisible(!1);
      !1 && (B.hlImg.setPosition(t.x + t.w / 2, t.y + t.h / 2).setScale(Math.max(t.w, t.h) / 22), B.hlBox.setPosition(t.x + t.w / 2, t.y + t.h / 2).setSize(t.w + 2, t.h + 2));
    }
  }
}

function hitAt(B, x, y) {
  for (const r of B.hits) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  return null;
}

export function dragEnd(h, p) {
  p = { ...designPt(h, p), t: p.upTime }; // 넓은 화면: 화면 좌표 → 창 좌표 (view.js)
  const B = h.frBag;
  const D = B?.drag;
  if (!D) return;
  B.drag = null;
  B.hl = "";
  B.hlImg?.setVisible(!1);
  B.hlBox?.setVisible(!1);
  if (!D.ghost) {
    if (D.split) return void quickAction(h, D.ent, !1); // 우클릭만 (끌지 않음)
    // 두 번 빠르게 누르기: 왼쪽 창으로(왼쪽 창 물건은 가방으로) 옮긴다 (12/19)
    const dbl = B.tap && sameEnt(B.tap.e, D.ent) && p.t - B.tap.t < 400, mv = dbl && moveLabel(B, D.ent);
    B.tap = dbl ? null : { e: D.ent, t: p.t };
    if (mv) return void ((B.hover = null), quickAction(h, D.ent, 1));
    B.pin = D.ent.where === "forge" ? B.forge[D.ent.key] : D.ent;
    TOUCH.active && (B.hover = { e: D.ent, it: D.it }); // 터치: 올리기(hover) 신호를 기다리지 않고 누른 물건의 설명창을 띄운다
    R.sound.play("click");
    return void renderBag(h);
  }
  D.ghost.destroy();
  D.gtxt?.destroy();
  B.hover = null;
  // HUD 소모품 칸(Z · X · C · G)에 놓기: 물건은 가방에 그대로, 칸이 그 소모품을 가리킨다
  const ui = h.frUse ? useSlotAt(h, p.x, p.y) : -1;
  if (ui >= 0) {
    isUsable(D.it) ? setUseSlot(B.sc, ui, D.it.lid) : ((B.msg = "소모품만 넣을 수 있습니다"), R.sound.play("error"));
    return void (h.frBag && renderBag(h));
  }
  const tgt = hitAt(B, p.x, p.y);
  if (!tgt && groundOk(B, p)) dropGround(h, D.ent, D.split);
  else if (D.split) splitOn(h, D.ent, tgt, D.split);
  else dropOn(h, D.ent, tgt);
  h.frBag && renderBag(h);
}

// 바닥에 버리기: 주인공 앞으로 던진다 (n = 나눈 개수, 0이면 통째로). 다시 F로 주울 수 있다
function dropGround(h, src, n = 0) {
  const B = h.frBag, sc = B.sc, fr = sc.fr, p = sc.player;
  if (src.where !== "bag" && src.where !== "eq") return;
  const it = entItem(fr, src);
  if (!it) return;
  let out = it;
  if (n && n < (it.count ?? 1)) (it.count -= n), (out = { ...it, count: n, uid: it.uid ? `${it.uid}_s${Date.now() % 1e6}` : void 0 });
  else takeOut(fr, src);
  const f = p.facing || 1;
  dropItem(sc, p.cx + f * 6, p.cy - 8, out);
  const k = fr.pickups[fr.pickups.length - 1];
  k && k.item === out && ((k.vx = f * (70 + Math.random() * 40)), (k.vy = -150 - Math.random() * 40), (k.t = -0.6)); // 바로 다시 줍지 않게
  B.pin = null;
  B.msg = `버림: ${out.name ?? ""}${(out.count ?? 1) > 1 ? ` ×${out.count}` : ""}`;
  src.where === "eq" && applyLoadout(sc);
  R.sound.play("land", 0.4);
}

// 터치 설명창 단추 (12/16): 사용 · 열기 · 장착 · 해제 · 버리기 — 가방 · 상자 · 창고 · 융합 · 강화 · 각인 · 판매 · 감정 창 모두 (12/19)
//   왼쪽에 창이 있으면 그 창으로 옮기기가 주 동작이고, 장비는 장착 · 해제도 된다. 버리기는 가방만 열렸을 때
const tipItem = (B, e) => entItem(B.sc.fr, e?.where === "forge" ? B.forge[e.key] : e);
// 지금 창에서 이 물건을 옮길 수 있으면 그 단추 이름 (옮기기 자체는 quickAction)
function moveLabel(B, e) {
  const o = B.opts, it = tipItem(B, e), bag = e.where === "bag", own = bag || e.where === "eq";
  if (!it) return null;
  if (e.where === "chest") return "가져가기";
  if (e.where === "out") return "꺼내기";
  if (e.where === "forge" || e.where === "sellq") return "내리기";
  if (o.stash) return e.where === "stash" ? "꺼내기" : own ? (e.where === "eq" && (e.key === "weapon" || e.key === "armor") && FREE_KEYS.has(itemKey(it)) ? null : "넣기") : null;
  if (o.sell) return bag ? "올리기" : null;
  if (o.appraise) return bag && LT.isLoot(it) && GU.state(sd()).mine.some((z) => GU.kindOf(z) === "deliver" && z.lid === it.lid && z.have < z.n) ? "납품" : null;
  if (o.enh) return own && enhSlotFor(it) >= 0 ? "올리기" : null;
  if (o.engr) return own && engrSlotFor(it) >= 0 ? "올리기" : null;
  if (o.fuse) return own && !LT.isLoot(it) && it.kind !== "rune" ? "올리기" : null;
  return null;
}
export function tipActs(h, e) {
  const B = h.frBag, o = B?.opts ?? {};
  if (!B || !e) return null;
  const sc = B.sc, it = tipItem(B, e), win = o.stash || o.sell || o.fuse || o.enh || o.engr || o.appraise;
  if (!it) return null;
  if (win) {
    const move = moveLabel(B, e), own = e.where === "bag" || e.where === "eq";
    const use = LT.isPouch(it) && (own || e.where === "stash") ? "열기" : null;
    const eq = e.where === "eq" ? "해제" : e.where === "bag" && ["weapon", "armor", "skill", "magic"].includes(it.kind) ? "장착" : null;
    return move || use || eq ? { move, use, eq, drop: !1 } : null;
  }
  // 상자 속 물건 (12/19): 주머니는 바로 열고, 나머지는 가방으로
  if (e.where === "chest") return { use: LT.isPouch(it) ? "열기" : null, eq: "가져가기", drop: !1 };
  let eq = null, use = null;
  if (LT.isPouch(it)) use = "열기";
  else if (isUsable(it) && !o.hub && e.where === "bag") use = "사용"; // 거점에서는 소모품을 쓰지 않는다
  if (isUsable(it)) eq = useSlots(sc).some((u) => u?.lid === it.lid) ? "해제" : "장착";
  else if (e.where === "eq") eq = "해제";
  else if (["weapon", "armor", "skill", "magic"].includes(it.kind)) eq = "장착";
  return { use, eq, drop: !0 };
}
export function tipAct(h, e, act) {
  const B = h.frBag;
  if (!B) return;
  const sc = B.sc, fr = sc.fr, it = tipItem(B, e);
  if (!it) return;
  if (act === "move") return void ((B.hover = null), quickAction(h, e, 1));
  if (act === "eq" && e.where !== "chest" && !isUsable(it)) return void ((B.hover = null), equipToggle(h, e, it));
  if (act === "use" && LT.isPouch(it)) return void ((B.hover = null), openPouch(h, e));
  if (act === "drop") {
    // 탐험: 앞에 던진다 (다시 주울 수 있다) · 거점: 버린다
    if (fr.pickups && sc.player && !B.opts.hub) dropGround(h, e);
    else (takeOut(fr, e), (B.msg = `버림: ${it.name ?? ""}`), e.where === "eq" && applyLoadout(sc), B.opts.hub && hubSync(sc), R.sound.play("land", 0.4));
  } else if (act === "use" && isUsable(it)) {
    if (!useLid(sc, it.lid)) return;
  } else if (isUsable(it)) {
    // 소모품: 비어 있는 칸에 먼저 온 순서대로 · 이미 있으면 뺀다
    const L = useSlots(sc), i = L.findIndex((u) => u?.lid === it.lid), j = L.findIndex((u) => !u);
    if (i >= 0) setUseSlot(sc, i, null);
    else if (j >= 0) setUseSlot(sc, j, it.lid);
    else return void ((B.msg = "소모품 칸이 가득 찼습니다"), R.sound.play("error"), renderBag(h));
  } else return void ((B.hover = null), quickAction(h, e, !1));
  B.hover = null;
  renderBag(h);
}

// 나눈 묶음 놓기: 빈 가방 칸 = 새 묶음 · 같은 물건 = 합침 · 창고 칸 = 창고로
function splitOn(h, src, tgt, n) {
  const B = h.frBag, fr = B.sc.fr, it = entItem(fr, src);
  const fail = (m) => ((B.msg = m), R.sound.play("error"));
  if (!it || !tgt || n < 1 || n >= (it.count ?? 1)) return;
  const part = () => ((it.count -= n), { ...it, count: n, uid: it.uid ? `${it.uid}_s${Date.now() % 1e6}` : void 0 });
  if (tgt.type === "bag") {
    const P = bagSlots(fr), there = P[tgt.key];
    if (there === it) return;
    if (there) {
      if (!sameStack(there, it)) return fail("다른 물건 위에는 나눌 수 없습니다");
      return void ((it.count -= n), (there.count = (there.count ?? 1) + n), R.sound.play("click"));
    }
    if (fr.bag.length >= fr.bagMax) return fail("가방이 가득 찼습니다");
    const q = part();
    fr.bag.push(q), (P[tgt.key] = q);
    return void R.sound.play("click");
  }
  if (tgt.type === "stash" && fr.stash && src.where === "bag") {
    const q = part(), sst = stackIn(fr.stash, q);
    sst ? (sst.count += n) : fr.stash.push(q);
    return void ((B.msg = `창고에 넣음: ${it.name} ×${n}`), R.sound.play("click"));
  }
  fail("거기에는 나눌 수 없습니다");
}

function dropOn(h, src, tgt) {
  const B = h.frBag;
  const sc = B.sc, fr = sc.fr;
  const fail = (m) => ((B.msg = m), R.sound.play("error"));
  // 상자 창: 꺼내기만 (가방으로)
  if (src.where === "chest") {
    const C = B.opts.chest?.contents ?? [], it0 = C[src.key];
    if (!it0 || tgt?.type === "chest") return;
    if (!backToBag(fr, it0, tgt?.type === "bag" ? tgt.key : null)) return fail("가방이 가득 찼습니다");
    C[src.key] = null;
    return void R.sound.play("coin", 0.6);
  }
  if (tgt?.type === "chest") return;
  // 감정대: 의뢰 쟁반에 그 전리품만
  if (tgt?.type === "gdel") return void guildDeliver(h, src, tgt.key);
  // 판매대 (2026-11-29): 가방 물건만 올린다. 판매대 칸을 밖으로 끌면 내려놓는다
  if (src.where === "sellq") {
    const q = fr.sellQ ?? [], e = q[src.key];
    if (tgt?.type === "sellq") return void ((q[src.key] = q[tgt.key] ?? null), (q[tgt.key] = e), R.sound.play("click"));
    if (!backToBag(fr, e?.item, tgt?.type === "bag" ? tgt.key : null)) return fail("가방이 가득 찼습니다");
    q[src.key] = null;
    return void R.sound.play("click");
  }
  if (tgt?.type === "sellq") {
    if (!B.opts.sell) return;
    if (src.where !== "bag") return fail("가방에 든 물건만 팔 수 있습니다");
    const q = (fr.sellQ = fr.sellQ ?? []);
    const it0 = entItem(fr, src);
    if (!it0) return;
    takeOut(fr, src);
    if (q[tgt.key] && !backToBag(fr, q[tgt.key].item, src.key)) return void (backToBag(fr, it0, src.key), fail("가방이 가득 찼습니다"));
    q[tgt.key] = held(it0);
    return void R.sound.play("buy");
  }
  if (src.where === "forge") {
    const e = B.forge[src.key];
    if (tgt?.type === "forge") {
      if (!canDrop(B, e?.item, src, tgt) || (B.forge[tgt.key] && !canDrop(B, B.forge[tgt.key].item, src, { type: "forge", key: src.key }))) return fail("그 칸에는 놓을 수 없습니다");
      return void ((B.forge[src.key] = B.forge[tgt.key]), (B.forge[tgt.key] = e), R.sound.play("click"));
    }
    // 장비 칸으로 바로 끼우기
    if (tgt?.type === "eq" && e?.item && slotFits(tgt.key, e.item) && IT.canEquip(e.item)) {
      const old = fr.equip[tgt.key];
      if (old && !backToBag(fr, old)) return fail("가방이 가득 찼습니다");
      fr.equip[tgt.key] = e.item;
      B.forge[src.key] = null;
      return void ((B.pin = null), applyLoadout(sc), SND.ui("equip", "buy"));
    }
    if (!backToBag(fr, e?.item, tgt?.type === "bag" ? tgt.key : null)) return fail("가방이 가득 찼습니다");
    B.forge[src.key] = null;
    return void R.sound.play("click");
  }
  if (!tgt) return;
  const it = entItem(fr, src);
  if (!it) return;
  if (tgt.type === "forge") {
    if (B.opts.enh) {
      if (!enhFits(tgt.key, it)) return fail(ENH_NO[tgt.key] ?? "");
    } else if (B.opts.engr) {
      if (!engrFits(tgt.key, it)) return fail(ENGR_NO[tgt.key] ?? "");
    } else {
    if (!B.opts.fuse) return;
    if (LT.isLoot(it)) return fail("전리품은 융합할 수 없습니다");
    if (it.kind === "rune") return fail("각인석은 석공장 각인대에서 새긴다");
    if ((tgt.key === 3) !== isStone(it)) return fail(isStone(it) ? "융합석은 아래 도가니에" : "도가니에는 융합석만");
    if (tgt.key === 2 && !B.opts.legend) return fail("세 번째 칸은 휴식처 융합로에서만 씁니다");
    }
    // 가방(·장비·결과 자리)에서 꺼내 칸에 올린다. 칸에 있던 것은 가방으로
    takeOut(fr, src);
    const prev = B.forge[tgt.key];
    if (prev && !backToBag(fr, prev.item, src.where === "bag" ? src.key : null)) return void (backToBag(fr, it, src.where === "bag" ? src.key : null), fail("가방이 가득 찼습니다"));
    B.forge[tgt.key] = held(it);
    B.msg = "";
    src.where === "eq" && applyLoadout(sc);
    return void R.sound.play("buy");
  }
  const changed = () => ((B.pin = null), applyLoadout(sc), SND.ui("equip", "buy"));
  if (tgt.type === "stash") {
    if (!fr.stash || src.where === "stash") return;
    if (src.where === "eq" && (src.key === "weapon" || src.key === "armor") && FREE_KEYS.has(itemKey(it))) return fail("기본 장비는 창고에 넣지 않습니다");
    takeOut(fr, src);
    const sst = stackIn(fr.stash, it);
    sst ? (sst.count += it.count ?? 1) : fr.stash.push(it);
    B.msg = `창고에 넣음: ${it.name}`;
    return changed();
  }
  if (tgt.type === "out") return;
  if (src.where === "out") {
    // 결과물을 꺼내도 다른 칸 자리는 그대로 → 융합로에 올려 둔 재료·융합석은 남긴다
    const changed = () => ((B.pin = null), applyLoadout(sc), SND.ui("equip", "buy"));
    if (tgt.type === "bag") {
      const P = bagSlots(fr);
      if (fr.bag.length >= fr.bagMax) return fail("가방이 가득 찼습니다");
      takeOut(fr, src);
      fr.bag.push(it);
      P[tgt.key] || (P[tgt.key] = it);
      return changed();
    }
    if (tgt.type === "eq") {
      const k = tgt.key;
      if (!slotFits(k, it)) return fail(`${SLOT_KO[k]} 칸에는 넣을 수 없는 아이템입니다`);
      if (!IT.canEquip(it)) return fail(IT.needText(it));
      const old = fr.equip[k];
      if (old && fr.bag.length >= fr.bagMax) return fail("가방이 가득 찼습니다");
      takeOut(fr, src);
      fr.equip[k] = it;
      old && fr.bag.push(old);
      return changed();
    }
    return;
  }
  if (src.where === "stash" && tgt.type === "bag") {
    const P = bagSlots(fr);
    const bst = stackIn(fr.bag, it);
    if (bst) return (takeOut(fr, src), (bst.count += it.count ?? 1), (B.msg = `가방에 넣음: ${it.name}`), changed());
    if (fr.bag.length >= fr.bagMax) return fail("가방이 가득 찼습니다");
    takeOut(fr, src);
    fr.bag.push(it);
    P[tgt.key] ? bagSlots(fr) : (P[tgt.key] = it);
    B.msg = `가방에 넣음: ${it.name}`;
    return changed();
  }
  if (tgt.type === "eq") {
    const k = tgt.key;
    if (src.where === "eq" && src.key === k) return;
    if (!slotFits(k, it)) return fail(`${SLOT_KO[k]} 칸에는 넣을 수 없는 아이템입니다`);
    if (!IT.canEquip(it)) return fail(IT.needText(it));
    const old = fr.equip[k];
    if (src.where === "eq") {
      if (old && !slotFits(src.key, old)) return fail("서로 바꿀 수 없습니다");
      fr.equip[src.key] = old ?? null;
      fr.equip[k] = it;
    } else {
      fr.equip[k] = it;
      bagReplace(fr, it, old);
      bagSlots(fr)[src.key] = old ?? null;
    }
    B.msg = `장착: ${it.name}`;
    return changed();
  }
  if (tgt.type === "bag") {
    const i = tgt.key;
    const P = bagSlots(fr);
    const there = P[i] ?? null;
    if (src.where === "bag") {
      if (src.key === i) return;
      // 같은 물건끼리는 합친다 (한 묶음 한도 안에서)
      if (there && there !== it && sameStack(there, it)) {
        const cap = isStone(it) ? 1e9 : LT.STACK_MAX, mv = Math.min(it.count ?? 1, cap - (there.count ?? 1));
        if (mv > 0) {
          there.count = (there.count ?? 1) + mv;
          it.count = (it.count ?? 1) - mv;
          it.count <= 0 && takeOut(fr, src);
          return void R.sound.play("click");
        }
      }
      ((P[src.key] = there), (P[i] = it));
      return changed();
    }
    const k = src.key;
    if (there) {
      if (!slotFits(k, there)) return fail(k === "weapon" || k === "armor" ? `${SLOT_KO[k]}는 같은 종류로만 바꿀 수 있습니다` : "그 아이템은 이 칸에 장착할 수 없습니다");
      fr.equip[k] = there;
      bagReplace(fr, there, it);
      P[i] = it;
      B.msg = `장착: ${there.name}`;
      return changed();
    }
    // 무기·갑옷 칸도 비울 수 있다 (맨주먹 · 맨몸, 2026-11-29)
    if (fr.bag.length >= fr.bagMax) return fail("가방이 가득 찼습니다");
    fr.equip[k] = null;
    fr.bag.push(it);
    P[i] = it;
    B.msg = `해제: ${it.name}`;
    return changed();
  }
  if (tgt.type === "sell") {
    return; // 판매는 상점에서만 (2026-11-29)
    if (src.where === "eq" && (src.key === "weapon" || src.key === "armor")) return fail("장착 중인 무기·방어구는 팔 수 없습니다");
    takeOut(fr, src);
    const g = sellPrice(sc, it);
    bagGold(sc, g);
    B.msg = `${it.name} 판매 +${g}G`;
    B.forge = [null, null, null, null];
    B.pin = null;
    applyLoadout(sc);
    R.sound.play("coin");
  }
}

// 물건 값은 한 가지 (2026-12-01): 설명창 · 상자 · 창고 · 판매소가 모두 sellValue를 쓴다 (예전엔 설명창만 거리로 따로 셈했다)
const sellPrice = (sc, it) => sellValue(it);

export const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

// 골드 주머니 열기: 묶음째 열어 골드가 바로 들어온다 (가방 · 창고 · 상자)
function openPouch(h, e) {
  const B = h.frBag, sc = B.sc, it = entItem(sc.fr, e), g = LT.lootValue(it);
  e.where === "chest" ? (B.opts.chest.contents[e.key] = null) : takeOut(sc.fr, e);
  sc.run ? (sc.run.gold += g) : ((R.save.data.gold = (R.save.data.gold ?? 0) + g), R.save.write());
  R.sound.play("coinBig");
  const p = sc.player;
  p && sc.fx?.text?.(p.cx, p.body.y - 34, `+${g}G`, "#ffe08a");
  B.opts.hub && hubSync(sc);
  renderBag(h);
}

// 우클릭: 바로 장착·해제 / Shift+클릭: 융합대
//   toForge = 1: 옮기기 단추 · 두 번 누르기 (주머니도 열지 않고 옮긴다)
function quickAction(h, e, toForge) {
  const B = h.frBag;
  const fr = B.sc.fr;
  if (e.where === "forge") return void (dropOn(h, e, null), renderBag(h));
  if (e.where === "chest") return void (dropOn(h, e, null), renderBag(h));
  // 골드 주머니: 우클릭하면 묶음째 열어 골드가 바로 들어온다
  {
    if (toForge !== 1 && LT.isPouch(entItem(fr, e)) && (e.where === "bag" || e.where === "stash")) return void openPouch(h, e);
  }
  if (B.opts.appraise && e.where === "bag") {
    const it0 = entItem(fr, e), q = LT.isLoot(it0) && GU.state(sd()).mine.find((z) => GU.kindOf(z) === "deliver" && z.lid === it0.lid && z.have < z.n);
    if (q) return void (dropOn(h, e, { type: "gdel", key: q.id }), renderBag(h));
  }
  if (B.opts.sell && (e.where === "bag" || e.where === "sellq")) {
    if (!entItem(fr, e)) return;
    const q = (fr.sellQ = fr.sellQ ?? []);
    if (e.where === "sellq") dropOn(h, e, null);
    else {
      let j = q.findIndex((x) => !x);
      j < 0 && (j = q.length);
      if (j >= SELL_N) return void ((B.msg = "판매대가 가득 찼습니다"), R.sound.play("error"), renderBag(h));
      dropOn(h, e, { type: "sellq", key: j });
    }
    return void renderBag(h);
  }
  if (e.where === "out") {
    const i = bagSlots(fr).indexOf(null);
    i < 0 ? ((B.msg = "가방이 가득 찼습니다"), R.sound.play("error")) : dropOn(h, e, { type: "bag", key: i });
    return void renderBag(h);
  }
  const it = entItem(fr, e);
  if (!it) return;
  // 강화 모루: 무기 · 방어구 → 모루, 강화석 → 돌확, 보호 부적 → 감실
  if (B.opts.enh && (e.where === "bag" || e.where === "eq") && enhSlotFor(it) >= 0) return void (dropOn(h, e, { type: "forge", key: enhSlotFor(it) }), renderBag(h));
  // 각인대: 무기 · 방어구 → 바이스, 각인석 → 홈
  if (B.opts.engr && (e.where === "bag" || e.where === "eq") && engrSlotFor(it) >= 0) return void (dropOn(h, e, { type: "forge", key: engrSlotFor(it) }), renderBag(h));
  if (isStone(it) && B.opts.fuse) {
    dropOn(h, e, { type: "forge", key: 3 });
    return void renderBag(h);
  }
  if (isStone(it) && !fr.stash) return void R.sound.play("error");
  if ((toForge || it.kind === "rune") && !isStone(it) && !(toForge === 1 && fr.stash)) {
    if (!B.opts.fuse) return void R.sound.play("error");
    {
      const j = B.forge.slice(0, B.opts.legend ? 3 : 2).indexOf(null);
      if (j < 0) return void ((B.msg = "융합대가 가득 찼습니다"), R.sound.play("error"), renderBag(h));
      dropOn(h, e, { type: "forge", key: j });
    }
    return void renderBag(h);
  }
  if (fr.stash && (e.where === "stash" || e.where === "bag" || (toForge === 1 && e.where === "eq"))) {
    if (e.where === "stash") {
      const i = bagSlots(fr).indexOf(null);
      if (i < 0) return void ((B.msg = "가방이 가득 찼습니다"), R.sound.play("error"), renderBag(h));
      dropOn(h, e, { type: "bag", key: i });
    } else dropOn(h, e, { type: "stash", key: 0 });
    return void renderBag(h);
  }
  // 전리품 · 재료는 장착할 곳이 없다 (우클릭해도 아무 일 없음)
  if (e.where === "bag" && (LT.isLoot(it) || isStone(it))) return;
  equipToggle(h, e, it);
}
// 장착 · 해제 (알맞은 칸으로)
function equipToggle(h, e, it) {
  const B = h.frBag, fr = B.sc.fr;
  if (e.where === "eq") {
    const i = bagSlots(fr).indexOf(null);
    if (i < 0) return void ((B.msg = "가방이 가득 찼습니다"), R.sound.play("error"), renderBag(h));
    dropOn(h, e, { type: "bag", key: i });
  } else {
    let k = it.kind === "weapon" ? "weapon" : it.kind === "armor" ? "armor" : null;
    if (!k) {
      const order = it.kind === "magic" ? ["magic", "s2", "s1"] : ["s1", "s2", "magic"];
      k = order.find((x) => !fr.equip[x]) ?? order[0];
    }
    dropOn(h, e, { type: "eq", key: k });
  }
  renderBag(h);
}

export function canDrop(B, it, srcEnt, tgt) {
  if (!it) return !1;
  if (tgt.type === "out" || tgt.type === "chest") return !1;
  if (srcEnt.where === "chest") return tgt.type === "bag";
  if (tgt.type === "gdel") return srcEnt.where === "bag" && LT.isLoot(it) && GU.state(sd()).mine.some((q) => q.id === tgt.key && q.lid === it.lid && q.have < q.n);
  if (tgt.type === "sellq") return !!B.opts.sell && srcEnt.where === "bag";
  if (srcEnt.where === "sellq") return tgt.type === "bag" || tgt.type === "sellq";
  if (srcEnt.where === "out") return tgt.type === "bag" ? B.sc.fr.bag.length < B.sc.fr.bagMax : tgt.type === "eq" ? slotFits(tgt.key, it) : tgt.type === "forge" && !!B.opts.fuse && (tgt.key === 3) === isStone(it) && (tgt.key !== 2 || B.opts.legend);
  if (tgt.type === "stash") return !!B.sc.fr.stash && srcEnt.where !== "stash";
  if (srcEnt.where === "stash") return tgt.type === "bag" ? B.sc.fr.bag.length < B.sc.fr.bagMax : (tgt.type === "eq" && slotFits(tgt.key, it));
  if (tgt.type === "eq") return slotFits(tgt.key, it);
  if (tgt.type === "sell") return !1;
  if (tgt.type === "forge" && B.opts.enh) return enhFits(tgt.key, it);
  if (tgt.type === "forge" && B.opts.engr) return engrFits(tgt.key, it);
  if (tgt.type === "forge") return !!B.opts.fuse && !LT.isLoot(it) && (tgt.key === 3) === isStone(it) && (tgt.key !== 2 || B.opts.legend);
  if (tgt.type === "bag" && srcEnt.where === "eq") {
    const there = bagSlots(B.sc.fr)[tgt.key];
    return there ? slotFits(srcEnt.key, there) : !0; // 무기·갑옷도 뺄 수 있다
  }
  return !0;
}

// ── 인벤토리: 옷장(장비) · 가죽 배낭(가방) · 돌 제단(융합) ──
export const INK = "#2a1709", INK2 = "#5c3d22", INK_R = "#8a1a0e";

export const parRar = () => "#3a2a1a";

 // 희귀도 색은 쓰지 않는다 (2026-11-29)
export const LIGHT = "#f4e4c4", LIGHT2 = "#c8b08a";

// 가방 칸을 소수 줄만큼 위로 옮겨 그린다 (부드러운 스크롤)
function gridShift(B, f) {
  const P = 31, d = Math.round(f * P);
  for (const o of B.gridObjs ?? []) o.active && o.__gy != null && (o.y = o.__gy - d);
  for (const r of B.gridHits ?? []) r.y = r.__gy - d;
  // 가려진 칸(넘친 줄)은 누르지 못하게
  const A = B.gridArea, G = new Set(B.gridObjs ?? []);
  if (A) for (const S of B.slots ?? []) if (G.has(S.bg) && S.bg.input) { const cy = S.bg.y; S.bg.input.enabled = cy > A[0] + 4 && cy < A[1] - 4; }
  const t = B.gridThumb;
  t?.active && (t.y = Math.round(t.__y0 + t.__k * (B.scroll + f)));
}
// 왼쪽 창의 칸 목록 (상자 · 창고)을 부드럽게: key = B에 둘 이름 ("chScroll" · "stScroll"). draw(i0, 줄 수)로 칸을 그린다
export function gridList(h, B, key, G, draw) {
  const { rows, VR, P } = G, S = ((B.scrs ??= {})[key] ??= makeScroller(h, { rowPx: P, onRow: (i) => h.frBag === B && ((B[key] = i), renderBag(h)), onFrac: () => h.frBag === B && B.lists[key]?.shift(S.v) }));
  S.setMax(rows - VR);
  const b = (B[key] = Math.max(0, Math.min(rows - VR, B[key] ?? 0)));
  Math.floor(S.v + 1e-6) !== b && ((S.v = b), (S.target = null), (S.vel = 0)); // 탭을 바꾸면 처음으로
  S.i = b;
  const o0 = B.objs.length, h0 = B.hits.length;
  draw(b, Math.min(VR + 1, rows - b));
  (B.lists ??= {})[key] = bindList(h, B.objs.slice(o0), { x: G.x, y: G.y, w: G.w, h: VR * P }, b, { rowPx: P, hits: B.hits.slice(h0), thumb: G.thumb });
  B.lists[key].shift(S.v);
  return S;
}
export function renderBag(h) {
  const B = h.frBag;
  for (const o of [...B.objs, ...(B.det ?? [])]) (h.tweens.killTweensOf(o), o.destroy());
  B.objs = [];
  B.det = [];
  B.slots = [];
  B.hits = [];
  const sc = B.sc, fr = sc.fr;
  pullWaiting(sc);
  const { mkText, mkButton } = R;
  const ADD = R.Phaser.BlendModes.ADD;
  const add = (o) => (B.objs.push(o), o);
  const txt = (x, y, t, st, col, o = {}) => add(mkText(h, x, y, t, st, col, o).setDepth(95));
  const lt = (x, y, t, st = "small", col = LIGHT) => txt(x, y, t, st, col, { stroke: "#140a04", strokeThickness: 3 });
  INV.makeInvArt(h);
  h.input.mouse?.disableContextMenu();
  const W = R.GAME_W, Hh = R.GAME_H;
  // 화면 전체를 덮지 않는다: 왼쪽 장비 · 오른쪽 가방, 가운데는 게임 (알비온식, 2026-11-28)
  const res = forgeResult(B);
  const inForge = (e) => B.forge.some((f) => sameEnt(f, e));
  const D = B.drag?.ghost ? B.drag : null;
  // 칸 (style: socket / pocket / stone)
  const slotBox = (x, y, e, tgt, style, big) => {
    const it = e.where === "forge" ? entItem(fr, B.forge[e.key]) : entItem(fr, e);
    const ok = D ? canDrop(B, D.it, D.ent, tgt) : !1;
    const hov = B.hover?.e && sameEnt(B.hover.e, e);
    const hi = hov && !D; // 끌어다 놓을 때 칸은 빛나지 않는다 (2026-11-29)
    const bg = add(h.add.image(x, y, slotKey(style, big, hi, it)).setDepth(93).setInteractive({ useHandCursor: !!it }));
    B.slots.push({ bg, e, style, big, it, lock: !1 });
    const sw = bg.width, shh = bg.height;
    B.hits.push({ x: x - sw / 2, y: y - shh / 2, w: sw, h: shh, ...tgt });
    bg.on("pointerdown", (p) => {
      if (!it) return;
      if (p.rightButtonDown()) return void (canSplit(e, it) ? dragStart(h, e, p, Math.ceil((it.count ?? 1) / 2)) : quickAction(h, e, !1));
      if (p.event?.shiftKey) return void quickAction(h, e, !0);
      dragStart(h, e, p);
    });
    bg.on("pointerover", () => it && !B.drag && !(B.hover?.e && sameEnt(B.hover.e, e)) && setHover(h, { e, it }));
    bg.on("pointerout", () => !TOUCH.active && B.hover?.e && sameEnt(B.hover.e, e) && setHover(h, null)); // 터치: 설명창(장착 · 버리기 단추)이 남아 있게
    if (it && style.startsWith("alb")) {
      const sold = e.where === "bag" && (fr.sellQ ?? []).some((q) => sameEnt(q, e));
      const dim = (D && sameEnt(D.ent, e)) || (e.where !== "forge" && inForge(e)) || sold;
      add(h.add.image(x, y, albIcon(sc, it)).setDepth(94).setAlpha(dim ? 0.3 : 1));
      sold && add(mkText(h, x, y, "판매", "tiny", "#ffe08a", ALB.darkStyle).setOrigin(0.5).setDepth(95));
      for (const o of albBadges(h, x, y, it, e)) add(o.setAlpha(dim ? 0.35 : 1));
      e.where !== "forge" && inForge(e) && add(mkText(h, x, y, "융합", "tiny", "#ffc070", ALB.darkStyle).setOrigin(0.5).setDepth(95));
    } else if (it) {
      const dim = (D && sameEnt(D.ent, e)) || (e.where !== "forge" && inForge(e));
      it.tier >= 1 && add(h.add.image(x, y, "vx_glow").setTint(rarityColor(it)).setBlendMode(ADD).setDepth(93).setScale(0.55 + it.tier * 0.1).setAlpha(0.5));
      add(h.add.image(x, y, itemIcon(sc, it)).setDepth(94).setScale(style === "socket" ? (big ? 1.3 : 1.05) : style === "stone" ? 1.15 : 1.25).setAlpha(dim ? 0.3 : 1));
      for (const o of rarityDeco(h, it, x, y, Math.round(Math.min(sw, shh) - 6), 94.5)) add(o.setAlpha(dim ? 0.3 : o.alpha));
      it.tier > 0 && lt(x - sw / 2 + 3, y + shh / 2 - 13, ["", "Ⅰ", "Ⅱ", "★"][it.tier], "tiny", rarCss(it));
      e.where !== "forge" && inForge(e) && lt(x - 10, y - 5, "융합", "tiny", "#ffb060");
    }
    return it;
  };
  // 알비온식 가방 (2026-11-28 2차 시안): 창고 화면은 승인 전까지 예전 그림
  return void albBag(h, B, add, slotBox, res, D);
  B.alb = 0;
  const close = mkButton(h, W - 30, 6, 24, 18, "✕", () => closeBag(h), { small: !0, depth: 97 });
  B.objs.push(...close.container);
  if (B.opts.stash) drawStash(h, B, add, lt, slotBox);
  else {
  // ── 왼쪽: 옷장과 캐릭터 ──
  const AX = 8, AY = 8, AW = 200, AH = Hh - 16;
  add(h.add.image(AX, AY, PAPER.woodKey(h, AW, AH, { base: 0x5a3820, dark: 0x24140a, hi: 0x8a5a32, vertical: 1, plank: 22 })).setOrigin(0).setDepth(91));
  add(h.add.rectangle(AX + 10, AY + 26, AW - 20, AH - 36, 0x120a06, 0.75).setOrigin(0).setDepth(91));
  add(h.add.rectangle(AX, AY, AW, AH).setStrokeStyle(2, 0x1a0e06).setOrigin(0).setDepth(92));
  add(UK.frame(h, AX, AY, AW, AH, { fill: !1, depth: 92.5 }));
  lt(AX + 12, AY + 6, "장 비", "small");
  // 능력치 종이 켜고 끄기
  const sb = mkButton(h, AX + AW - 58, AY + 5, 50, 16, B.showStats ? "능력치 ▲" : "능력치", () => ((B.showStats = !B.showStats), R.sound.play("click"), renderBag(h)), { small: !0, depth: 97, style: B.showStats ? "green" : void 0 });
  B.objs.push(...sb.container);
  const cx = AX + AW / 2, footY = AY + 236;
  add(h.add.image(cx, footY - 60, "vx_glow").setTint(0xffc070).setBlendMode(ADD).setScale(3.2).setAlpha(0.3).setDepth(91));
  add(h.add.image(cx, footY + 4, PAPER.woodKey(h, 96, 10, { base: 0x9a6a3a, dark: 0x4a2c16, hi: 0xd09a5a, plank: 10 })).setDepth(92));
  const p = sc.player;
  const body = add(h.add.sprite(cx, footY, `player_${p.stats.armorId}`, 0).setOrigin(0.5, 1).setScale(3.6).setDepth(93));
  // 손에 든 무기
  const wpn = fr.equip.weapon;
  void wpn;
  void body;
  // 소켓과 연결선
  const SOCK = [["weapon", "무기", cx - 66, AY + 92, cx + 20, footY - 46], ["armor", "방어구", cx + 66, AY + 92, cx + 4, footY - 66]];
  for (const [k, ko, x, y, tx, ty] of SOCK) {
    add(h.add.line(0, 0, x, y, tx, ty, 0xc89a50, 0.5).setOrigin(0).setDepth(92));
    add(h.add.circle(tx, ty, 2, 0xffd070).setDepth(94));
    slotBox(x, y, { where: "eq", key: k }, { type: "eq", key: k }, "socket", !0);
    lt(x, y - 34, ko, "tiny", LIGHT2).setOrigin(0.5, 0);
  }
  lt(cx, footY + 14, "기술 · 마법", "tiny", LIGHT2).setOrigin(0.5, 0);
  [["s1", K.keyName("skill1")], ["s2", K.keyName("skill2")], ["magic", K.keyName("skill3")]].forEach(([k, ko], i) => {
    const x = cx - 56 + i * 56, y = footY + 50;
    slotBox(x, y, { where: "eq", key: k }, { type: "eq", key: k }, "socket");
    lt(x, y + 18, ko, "small", "#ffe08a").setOrigin(0.5, 0);
  });
  }
  // ── 가운데: 비워 둔다 (게임 화면이 보인다 · 알비온식 좌우 분할, 2026-11-28) ──
  // ── 오른쪽: 가방 (5열 · 스크롤) ──
  const RX = W - 208, RY = 8, RW = 200, RH = Hh - 16;
  add(h.add.image(RX, RY, PAPER.woodKey(h, RW, RH, { base: 0x5a3820, dark: 0x24140a, hi: 0x8a5a32, vertical: 1, plank: 22 })).setOrigin(0).setDepth(91));
  add(h.add.rectangle(RX, RY, RW, RH).setStrokeStyle(2, 0x1a0e06).setOrigin(0).setDepth(92));
  add(UK.frame(h, RX, RY, RW, RH, { fill: !1, depth: 92.5 }));
  lt(RX + 12, RY + 6, `가 방  ${fr.bag.length}/${fr.bagMax}`, "small").setDepth(96);
  const COLS = 5, VR = 5, CW = 37, CH = 37, GX = RX + 23, GY = RY + 44;
  const rows = Math.ceil(fr.bagMax / COLS);
  B.scroll = Math.max(0, Math.min(rows - VR, B.scroll ?? 0));
  add(h.add.rectangle(RX + 6, GY - 22, RW - 12, VR * CH + 6, 0x120a06, 0.7).setOrigin(0).setDepth(91));
  for (let r = 0; r < VR; r++)
    for (let c = 0; c < COLS; c++) {
      const i = (B.scroll + r) * COLS + c;
      if (i >= fr.bagMax) continue;
      slotBox(GX + c * CW, GY + r * CH, { where: "bag", key: i }, { type: "bag", key: i }, "pocket");
    }
  // 스크롤 막대 (휠로도 움직인다)
  if (rows > VR) {
    const bx = RX + RW - 7, by = GY - 18, bh = VR * CH - 2;
    add(h.add.rectangle(bx, by, 3, bh, 0x2a1a0e, 1).setOrigin(0).setDepth(93));
    add(h.add.rectangle(bx, by + (bh * B.scroll) / rows, 3, Math.max(10, (bh * VR) / rows), 0xd0a060, 1).setOrigin(0).setDepth(94));
  }
  B.gridBox = { x: RX + 4, y: GY - 22, w: RW - 8, h: VR * CH + 6, rows, VR };
  // 설명 종이: 가운데 위에 (아이템에 마우스를 올렸거나 · 남은 능력치 포인트가 있거나 · 능력치 단추를 눌렀을 때만)
  // (화면 아래쪽 가운데로 · 2026-11-28 요청)
  B.detArgs = [W / 2 - 110, Hh - 8 - 170, 220, 170];
  renderDetail(h, ...B.detArgs);
  // ── 오른쪽 아래: 융합 제단 (작게) ──
  const FX = RX + 6, FY = GY + VR * CH - 12, FW = RW - 12, FH = 88;
  add(h.add.image(FX, FY, PAPER.stoneKey(h, FW, FH)).setOrigin(0).setDepth(91).setTint(0x9a90a8));
  add(h.add.rectangle(FX, FY, FW, FH, 0x0a0614, 0.45).setOrigin(0).setDepth(91));
  add(h.add.rectangle(FX, FY, FW, FH).setStrokeStyle(2, 0x1a1420).setOrigin(0).setDepth(92));
  // 거점에서는 융합을 할 수 없다 (융합석은 탐험 중에만) → 제단 대신 안내 (2026-11-28 · 점진적 공개)
  if (!B.opts.fuse) {
    lt(FX + FW / 2, FY + FH / 2 - 12, "융합로", "small").setOrigin(0.5, 0);
  } else {
  lt(FX + 8, FY + 4, B.opts.legend ? "융합로 · 전설" : "융합 제단", "tiny");
  const ok = res && !res.err;
  const nS = B.opts.legend ? 3 : 2;
  const aty = FY + 32;
  const sx = nS === 3 ? [FX + 26, FX + 66, FX + 106] : [FX + 30, FX + 76];
  // 재료 칸 → 화살표 → 결과
  const ring = add(h.add.image((sx[0] + sx[nS - 1]) / 2, aty + 2, "inv_ring").setDepth(92).setScale(0.8).setAlpha(ok ? 0.95 : 0.35).setBlendMode(ADD));
  h.tweens.add({ targets: ring, alpha: ok ? 0.6 : 0.2, duration: 800, yoyo: !0, repeat: -1 });
  for (let j = 0; j < nS; j++) slotBox(sx[j], aty, { where: "forge", key: j }, { type: "forge", key: j }, "stone");
  const rx = FX + FW - 28;
  lt(rx - 26, aty - 7, "▶", "small", ok ? "#ffd070" : "#8a7a6a").setOrigin(0.5, 0);
  if (ok) {
    const g = add(h.add.image(rx, aty, "vx_glow").setTint(res.item.el ? elColor(res.item.el) : 0xffa040).setBlendMode(ADD).setDepth(93).setScale(1.2));
    h.tweens.add({ targets: g, alpha: 0.4, scale: 1.5, duration: 700, yoyo: !0, repeat: -1 });
  }
  const rb = add(h.add.image(rx, aty, ok ? "inv_stone_hi" : "inv_stone").setDepth(93).setInteractive().setAlpha(ok ? 1 : 0.5));
  rb.on("pointerover", () => ok && !B.hover?.res && setHover(h, { res: 1, it: res.item }));
  rb.on("pointerout", () => B.hover?.res && setHover(h, null));
  ok && add(h.add.image(rx, aty, itemIcon(sc, res.item)).setDepth(94).setScale(1.15));
  const cost = B.opts.free ? 0 : 1;
  const fmsg = !res ? (B.forge.some(Boolean) ? "재료를 하나 더" : "재료 둘을 올리세요") : res.err ? res.err : res.item.name;
  lt(FX + FW / 2, aty + 19, fmsg, "tiny", res?.err ? "#ff8a7a" : ok ? rarCss(res.item) : LIGHT2, { wordWrap: { width: FW - 8, useAdvancedWrap: !0 } }).setOrigin(0.5, 0);
  B.altar = { x: rx, y: aty };
  if (ok) {
    const b = mkButton(h, FX + FW / 2 - 50, FY + FH - 20, 100, 17, cost ? `망치질 · 융합석 ${cost}` : "망치질!", () => {
      B.sel = B.forge.filter(Boolean).map((e) => ({ ...e, item: entItem(fr, e) }));
      B.forge = [null, null, null, null];
      B.hover = null;
      doFuse(h, res.item, cost);
    }, { small: !0, depth: 97, style: "green" });
    b.setEnabled(!1); // 예전 그림 (쓰지 않음)
    B.objs.push(...b.container);
  }
  }
  // 판매 궤짝 + 자원 (맨 아래 줄)
  const cy0 = FY + FH + 4, sOk = D ? canDrop(B, D.it, D.ent, { type: "sell" }) : !1;
  add(h.add.image(FX + 72, cy0 + 22, "icon_gold").setDepth(95).setScale(0.8));
  lt(FX + 80, cy0 + 15, `${bagGoldNow(sc)}`, "tiny", "#ffd84a");
  fr.hub || (add(h.add.image(FX + 126, cy0 + 22, "fr_stone").setDepth(95).setScale(0.8)), lt(FX + 134, cy0 + 15, `융합석 ${stoneCount(fr)}`, "tiny", "#a8e0ff"));
  B.msg && lt(W / 2, Hh - 26, B.msg, "small", "#ffb090").setOrigin(0.5, 0);
}

// ══ 알비온식 어두운 대화창: 일시정지 · 설정 (2026-11-28) ══
export const APRI = "#e2bf98", APRI2 = "#a89a8a";

export function darkHead(h, add, o, d) {
  ALB.makeArt(h);
  add(h.add.image(o.x, o.y, ALB.darkPanelKey(h, o.w, o.h)).setOrigin(0).setDepth(d));
  add(R.mkText(h, o.x + 14, o.y + 10, o.title, "body", APRI, ALB.darkStyle).setDepth(d + 1));
  o.sub && add(R.mkText(h, o.x + o.w - (o.subR ?? 14), o.y + 13, o.sub, "tiny", APRI2, ALB.darkStyle).setOrigin(1, 0).setDepth(d + 1));
  add(h.add.rectangle(o.x + 10, o.y + 28, o.w - 20, 1, 0x060607).setOrigin(0).setDepth(d + 1));
  add(h.add.rectangle(o.x + 10, o.y + 29, o.w - 20, 1, 0x4a4440).setOrigin(0).setDepth(d + 1));
}

// 알약 단추 (선택되면 밝아지고 양옆 금색 화살표)
export function darkPill(h, add, x, y, w, label, fn, o = {}) {
  const hh = o.h ?? 17, st = o.style ?? "navy", d = o.depth ?? 92;
  const bg = add(h.add.image(x, y, ALB.pillKey(h, w, hh, st)).setOrigin(0).setDepth(d).setInteractive({ useHandCursor: !0 }));
  const t = add(R.mkText(h, x + w / 2, y + Math.floor(hh / 2) - (o.font === "small" ? 6 : 4), label, o.font ?? "tiny", st === "red" ? "#ffe27a" : ALB.C.gold, ALB.darkStyle).setOrigin(0.5, 0).setDepth(d + 0.5));
  const al = add(R.mkText(h, x - 9, y + Math.floor(hh / 2) - 4, "▶", "tiny", "#f0c860", ALB.darkStyle).setDepth(d + 0.5).setVisible(!1));
  const ar = add(R.mkText(h, x + w + 3, y + Math.floor(hh / 2) - 4, "◀", "tiny", "#f0c860", ALB.darkStyle).setDepth(d + 0.5).setVisible(!1));
  let sel = !1, hov = !1;
  const upd = () => bg.setTexture(ALB.pillKey(h, w, hh, st, sel || hov ? 1 : 0));
  bg.on("pointerover", () => ((hov = !0), upd()));
  bg.on("pointerout", () => ((hov = !1), upd()));
  bg.on("pointerdown", () => fn());
  return { enabled: !0, setSelected: (v) => ((sel = v), al.setVisible(v), ar.setVisible(v), upd()), select: (v) => ((sel = v), al.setVisible(v), ar.setVisible(v), upd()), set: (s) => t.setText(s) };
}

// 설정 한 줄: 왼쪽 이름(살구색) · 오른쪽 값 알약. "이름: 값" 글을 나눈다. (x, y) = 줄 왼쪽 위 · 높이 SET_RH
//   알약을 눌러야 바뀐다 — 이름은 눌러도 아무 일 없다 (12/19). 글쇠로 고른 줄은 알약만 밝아진다 (터치에는 표시 없음)
const SET_RH = 27, SET_PW = 74, SET_PH = 19;
function darkRow(h, add, x, y, w, text, fn, d = 92) {
  const split = (s) => {
    const i = s.lastIndexOf(": ");
    return i < 0 ? [s, ""] : [s.slice(0, i), s.slice(i + 2)];
  };
  let [a, b] = split(text), sel = !1, hov = !1;
  const objs = [], add0 = add;
  add = (o) => (objs.push(o), (o._y0 = o.y), add0(o));
  const on = (v) => v === "켜짐" || (/%$/.test(v) && v !== "0%");
  const px = x + w - SET_PW, py = y + (SET_RH - 1 - SET_PH) / 2, key = () => ALB.pillKey(h, SET_PW, SET_PH, on(b) ? "navy" : "off", hov || (sel && !TOUCH.active) ? 1 : 0);
  add(h.add.image(x - 8, y, ALB.rowKey(h, w + 12, SET_RH - 1, "da", 1)).setOrigin(0).setDepth(d - 0.3));
  const lt = add(R.mkText(h, x, y + 7, a, "small", APRI, ALB.darkStyle).setDepth(d + 0.5));
  const pill = add(h.add.image(px, py, key()).setOrigin(0).setDepth(d));
  const vt = add(R.mkText(h, px + SET_PW / 2, y + 7, b, "small", on(b) ? ALB.C.gold : "#9a9a9e", ALB.darkStyle).setOrigin(0.5, 0).setDepth(d + 0.5));
  const z = add(h.add.rectangle(px - 4, y, SET_PW + 8, SET_RH - 1, 0xffffff, 0.001).setOrigin(0).setDepth(d + 0.6).setInteractive({ useHandCursor: !0 }));
  const upd = () => pill.setTexture(key());
  z.on("pointerdown", () => fn());
  z.on("pointerover", () => ((hov = !TOUCH.active), upd()));
  z.on("pointerout", () => ((hov = !1), upd()));
  const pick = (v) => ((sel = v), upd());
  return {
    enabled: !0,
    objs,
    setSelected: pick,
    select: pick,
    set: (s) => {
      [a, b] = split(s);
      lt.setText(a), vt.setText(b).setColor(on(b) ? ALB.C.gold : "#9a9a9e"), upd();
    },
  };
}

// 탐험 중 일시정지 (HUD 장면 h · view: main / settings) — 단추는 h.addModalBtn 으로 키보드 선택에 붙는다
export function pauseUI(h, view, L) {
  const add = (o) => (h.modal.push(o), o);
  const W = R.GAME_W, Hh = R.GAME_H, run = h.run;
  const set = view === "settings", NR = set ? L.filter((e) => !e.back).length : 0, VR = Math.min(NR, 8);
  const PW = set ? 330 : 236, PH = set ? 36 + VR * SET_RH + 40 : 170;
  const px = Math.round((W - PW) / 2), py = Math.round((Hh - PH) / 2);
  add(h.add.rectangle(-480, -320, W + 960, Hh + 640, 0x060508, 0.55).setOrigin(0).setDepth(90).setInteractive());
  add(UK.vignette(h, 0.7, 90.5));
  darkHead(h, add, { x: px, y: py, w: PW, h: PH, title: set ? "설정" : "일시정지", sub: set ? "" : zoneNameOf(run) ?? "" }, 91);
  let y = py + 36;
  if (!set) {
    // 이번 탐험 요약 (어두운 홈)
    const fr = run?.fr, gold = run ? goldHave(run) : Math.floor(R.save.data.gold ?? 0);
    add(h.add.rectangle(px + 12, y, PW - 24, 28, 0x060607, 0.55).setOrigin(0).setDepth(91.5).setStrokeStyle(1, 0x3d3331));
    const cells = [["처치", `${run?.run?.kills ?? 0}`], ["골드", `${gold.toLocaleString()}`], ["가방", `${fr?.bag?.length ?? 0}/${fr?.bagMax ?? 50}`], ["융합석", `${stoneCount(fr)}`]];
    const cw = (PW - 24) / cells.length;
    cells.forEach(([a, b], i) => {
      const cx = px + 12 + i * cw + cw / 2;
      add(R.mkText(h, cx, y + 3, a, "tiny", APRI2, ALB.darkStyle).setOrigin(0.5, 0).setDepth(92));
      add(R.mkText(h, cx, y + 14, b, "tiny", "#f4e6d0", ALB.darkStyle).setOrigin(0.5, 0).setDepth(92));
      i && add(h.add.rectangle(px + 12 + i * cw, y + 4, 1, 20, 0x3d3331).setOrigin(0).setDepth(92));
    });
    y += 36;
  }
  // 설정: 8줄만 보이고 휠 · 키 · 막대로 스크롤 (줄은 다 만들어 두고 옮기기 · 숨기기만)
  const rows = [], y0 = y;
  let bar = null;
  const SC = set && NR > VR ? makeScroller(h, { rowPx: SET_RH, max: NR - VR, onFrac: () => place() }) : null;
  let gMask = null;
  const place = () => {
    rows.forEach((P, r) => {
      const v = SC?.v ?? 0, on = r > v - 1 && r < v + VR;
      for (const o of P.objs) {
        (o.y = o._y0 - Math.round(v * SET_RH)), o.setVisible(on);
        gMask && o.setMask?.(gMask);
        o.input && (o.input.enabled = r > v - 0.6 && r < v + VR - 0.4);
      }
    });
    bar?.set(SC?.v ?? 0);
  };
  L.forEach((e, r) => {
    let P;
    if (set && !e.back) {
      P = darkRow(h, add, px + 22, y, PW - 51, e.label(), () => e.fn(P));
      rows.push(P);
      const ss = P.setSelected;
      P.setSelected = P.select = (v) => (ss(v), v && (SC && r < SC.v ? SC.to(r) : SC && r > SC.v + VR - 1 ? SC.to(r - VR + 1) : place()));
    } else {
      set && (y = y0 + VR * SET_RH + 9);
      P = darkPill(h, add, px + 22, y, PW - 44, e.label(), () => e.fn(P), { style: e.primary ? "red" : "navy", font: e.primary || set ? "small" : "tiny", h: set ? 21 : e.primary ? 19 : 17 });
    }
    h.addModalBtn(P, () => e.fn(P));
    y += set && !e.back ? SET_RH : e.primary ? 25 : 22;
  });
  if (set && NR > VR) {
    bar = setBar(h, add, px + PW - 19, y0, VR * SET_RH - 1, NR, VR, 0, SC.set, 92);
    const mg = h.make.graphics({ add: !1 }).fillStyle(0xffffff).fillRect(px, y0, PW, VR * SET_RH);
    gMask = mg.createGeometryMask();
    const wh = (p, o, dx, dy) => dy && SC.by(Math.sign(dy));
    h.input.on("wheel", wh);
    const z = add(h.add.zone(0, 0, 1, 1));
    z.once("destroy", () => (h.input.off("wheel", wh), SC.kill(), mg.destroy()));
    touchScroll(h, () => ({ x: px, y: y0, w: PW, h: VR * SET_RH }), () => z.active, SC.drag);
  }
  set && place();
}

// 스크롤 막대: 홈 + 손잡이 (누르거나 끌면 그 자리로)
function setBar(h, add, x, y, hh, n, VR, s, go, d) {
  if (n <= VR) return null;
  add(h.add.image(x, y, ALB.railKey(h, hh)).setOrigin(0).setDepth(d));
  const th = Math.max(12, Math.round((hh * VR) / n)), ty = (s2) => y + Math.round(((hh - th) * s2) / (n - VR));
  const thumb = add(h.add.image(x, ty(s), ALB.thumbKey(h, th)).setOrigin(0).setDepth(d + 0.5));
  const zone = add(h.add.rectangle(x - 4, y, 13, hh, 0xffffff, 0.001).setOrigin(0).setDepth(d + 1).setInteractive({ useHandCursor: !0 }));
  const at = (p) => go(((designPt(h, p).y - y - th / 2) / Math.max(1, hh - th)) * (n - VR));
  zone.on("pointerdown", at);
  zone.on("pointermove", (p) => p.isDown && at(p));
  return { set: (s2) => thumb.setY(ty(s2)) };
}

// 설정 창 (거점·타이틀의 Ne 창 P): 왼쪽 설정 줄 · 오른쪽 조작표 (조작 키 표에서 읽는다 · 바꾸기는 "조작 바꾸기" 창)
const kn = (...ids) => ids.map((i) => K.keyName(i) || "—").join(" · ");
const keyRows = () => [["이동", kn("left", "right")], ["점프 (2단)", kn("jump")], ["회피", kn("dash")], ["막기", kn("guard")], ["발판 내려가기", `${K.keyName("down")} + ${K.keyName("jump")}`], ["공격 (누르면 모으기)", kn("attack")], ["특수 동작", kn("special")], ["기술 · 마법", kn("skill1", "skill2", "skill3")], ["상호작용 · 줍기", kn("interact")], ["가방", kn("bag")], ["지도", kn("map")], ["운명 보드", kn("destiny")], ["귀환", kn("recall")], ["메뉴", "Esc"]];

export function settingsBuild(P) {
  const h = P.scene, add = (o) => (o.setScrollFactor(0), P.objs.push(o), o);
  const W = R.GAME_W, Hh = R.GAME_H, PW = TOUCH.active ? 330 : 500, PH = 300, px = Math.round((W - PW) / 2), py = Math.round((Hh - PH) / 2);
  darkHead(h, add, { x: px, y: py, w: PW, h: PH, title: "설정" }, 202);
  // 닫기
  add(ALB.closeBtn(h, px + PW - 6, py + 6, () => P.close()).setDepth(206));
  //   왼쪽 줄 묶음의 너비 CW: 터치 = 창 전체 · PC = 세로 홈까지. 스크롤 막대는 그 오른쪽 끝에 (좌우 여백 같게)
  const CW = TOUCH.active ? PW : 272, lx = px + 22, lw = CW - 51, n = P.rows.length, by = py + PH - 33;
  // 설정 줄: 보이는 만큼만 그리고 휠 · 키 · 막대로 스크롤
  const RP = SET_RH, y0 = py + 40, VR = Math.min(n, Math.floor((by - 6 - y0) / RP)), maxS = n - VR;
  const SC = (P.scr ??= makeScroller(h, { rowPx: RP, onFrac: () => P.listV?.(P.scr.v) }));
  SC.setMax(maxS);
  if (P.sel !== P._lastSel && P._lastSel != null && P.sel < n) P.sel < SC.v ? SC.to(P.sel) : P.sel > SC.v + VR - 1 && SC.to(P.sel - VR + 1);
  P._lastSel = P.sel;
  if (!P._wheel && maxS > 0) {
    P._wheel = (p, o, dx, dy) => !P.closed && dy && SC.by(Math.sign(dy));
    h.input.on("wheel", P._wheel);
    touchScroll(h, () => ({ x: lx, y: y0, w: lw, h: VR * RP }), () => !P.closed, SC.drag);
    const c0 = P.close;
    P.close = function () {
      h.input.off("wheel", P._wheel), SC.kill();
      return c0.call(this);
    };
  }
  const o0 = P.objs.length;
  for (let v = 0; v < n; v++) {
    const e = P.rows[v];
    const row = darkRow(h, add, lx, y0 + v * RP, lw, e.label(), () => ((P.sel = v), e.apply(), P.render()), 205);
    P.sel === v && row.setSelected(!0);
  }
  const list = bindList(h, P.objs.slice(o0), { x: lx - 10, y: y0, w: lw + 16, h: VR * RP }, 0, { rowPx: RP });
  const sb = setBar(h, add, px + CW - 19, y0, VR * RP - 1, n, VR, SC.v, SC.set, 205);
  P.listV = (v) => (list.shift(v), sb?.set(v));
  P.listV(SC.v);
  const bt = darkPill(h, add, lx + 10, by, lw - 20, "타이틀 화면으로", () => ((P.sel = n), P.primary()), { depth: 205, font: "small", h: 21 });
  P.sel === n && !TOUCH.active && bt.setSelected(!0);
  if (TOUCH.active) return; // 터치: 조작 키 표 없이 설정 줄만 (12/19)
  // 세로 홈
  add(h.add.rectangle(px + CW, py + 36, 1, PH - 52, 0x060607).setOrigin(0).setDepth(203));
  add(h.add.rectangle(px + CW + 1, py + 36, 1, PH - 52, 0x4a4440).setOrigin(0).setDepth(203));
  // 조작표
  const rx = px + CW + 14, rw = PW - CW - 30, KH = 18;
  keyRows().forEach(([a, b], k) => {
    const y = py + 38 + k * KH;
    add(h.add.image(rx - 2, y, ALB.rowKey(h, rw + 4, KH, k % 2 ? "da" : "db", 1 + (k % 3))).setOrigin(0).setDepth(203));
    add(R.mkText(h, rx + 2, y + 3, a, "small", APRI, ALB.darkStyle).setDepth(205));
    const kt = R.mkText(h, rx + rw - 7, y + 3, b, "small", "#f4e6d0", ALB.darkStyle).setOrigin(1, 0).setDepth(206);
    add(h.add.image(rx + rw - Math.round(kt.width) - 12, y + 1, ALB.keycapKey(h, Math.round(kt.width) + 10, 16)).setOrigin(0).setDepth(205));
    add(kt);
  });
}

// ── 알비온식 가방 (2026-11-28 2차 시안 · docs/intent/albion-ui-analysis.md 7-2) ──
//   오른쪽 끝 종이 창 하나: 머리(초상·제목·닫기) → 장비(무기·방어구 / Q·E·R, 빈 칸은 실루엣) → 용량 게이지 → 가방 칸 5열×6줄 + 스크롤 → 판매 칸
//   상세창은 가방 창 왼쪽에 붙는 철틀 종이, 융합 제단은 탐험 중에만 왼쪽 아래 철틀 작은 창
// 11px 배지는 반 픽셀에 걸리면 1px 획이 사라진다 → 정수 왼쪽 위에 놓는다
export const badgeAt = (h, x, y, key) => h.add.image(Math.round(x) - 5, Math.round(y) - 5, key).setOrigin(0);

// 각인 문양 표 (9×9): 검은 테 · 푸른 세로획 + 갈래 둘 · 가운데 흰 점
function engrMarkKey(h) {
  const key = "alb_engr_mark";
  if (h.textures.exists(key)) return key;
  const cv = h.textures.createCanvas(key, 9, 9), c = cv.getContext();
  const px = (x, y, col) => ((c.fillStyle = col), c.fillRect(x, y, 1, 1));
  const ink = [[4, 1], [4, 2], [4, 3], [4, 4], [4, 5], [4, 6], [4, 7], [3, 2], [2, 3], [5, 4], [6, 5], [3, 6], [2, 7]];
  for (const [x, y] of ink) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) px(x + dx, y + dy, "#0a0c18");
  for (const [x, y] of ink) px(x, y, "#6aa8ff");
  px(4, 4, "#e8f4ff");
  cv.refresh();
  return key;
}
export function albBadges(h, x, y, it) {
  const o = ALB.SLOT / 2 - 5, out = [];
  // 티어 배지(왼쪽 위) — 전리품도 (2026-12-10). 쌓이는 것은 오른쪽 아래 개수
  const tt = LT.tierOfItem(it);
  tt && out.push(badgeAt(h, x - o, y - o, `alb_badge_tier_${tt}`).setDepth(94.6));
  if (stackable(it)) return [...out, R.mkText(h, x + o + 3, y + o - 6, `${it.count ?? 1}`, "tiny", "#f4ecd8", { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(1, 0).setDepth(94.7)];
  // 각인 (5-6): 왼쪽 아래 작은 푸른 문양
  it?.engr && out.push(h.add.image(x - o + 1, y + o - 1, engrMarkKey(h)).setDepth(94.7));
  // 강화 (4단계): 오른쪽 위 +N · +7부터 은은한 빛, +10은 빛깔이 돈다
  const pl = IT.plusOf(it);
  if (pl) {
    if (pl >= 7) {
      const gl = h.add.image(x, y, "vx_glow").setBlendMode(R.Phaser.BlendModes.ADD).setTint(pl >= 10 ? 0xc890ff : 0xffd070).setScale(pl >= 10 ? 1.25 : 1.05).setAlpha(pl >= 10 ? 0.6 : 0.4).setDepth(93.9);
      pl >= 10 && h.tweens.addCounter({ from: 0, to: 360, duration: 3000, repeat: -1, onUpdate: (tw) => gl.active && gl.setTint(R.Phaser.Display.Color.HSVToRGB(tw.getValue() / 360, 0.45, 1).color) });
      out.push(gl);
    }
    out.push(R.mkText(h, x + o + 3, y - o - 3, `+${pl}`, "tiny", pl >= 10 ? "#e8c8ff" : pl >= 7 ? "#ffe08a" : "#f4ecd8", { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(1, 0).setDepth(94.7));
  }
  return out;
}

// 명판 단추 (12/19): 누르면 들어가고, 그 위에서 떼면 실행 (밖으로 벗어나면 취소). 닿는 자리는 그림보다 위아래로 넓다
export function plateBtn(h, add, x, y, w, hh, label, kind, cb, o = {}) {
  const dp = o.depth ?? 96, pad = o.pad ?? 4, Rc = R.Phaser.Geom.Rectangle;
  const bg = add(h.add.image(x, y, ALB.plateKey(h, w, hh, kind)).setOrigin(0).setDepth(dp).setInteractive({ hitArea: new Rc(0, -pad, w, hh + pad * 2), hitAreaCallback: Rc.Contains, useHandCursor: !0 }));
  const tx = add(R.mkText(h, 0, 0, label, o.font ?? "small", ALB.PLATE_INK[kind], ALB.darkStyle).setOrigin(0).setDepth(dp + 0.5));
  const ty = y + Math.round((hh - tx.height) / 2);
  tx.setPosition(Math.round(x + (w - tx.width) / 2), ty); // 정수 자리: 획이 안 번진다
  let on = 0;
  const press = (v) => v !== on && ((on = v), (TOUCH.hold = !!v), bg.setTexture(ALB.plateKey(h, w, hh, kind, v)), (tx.y = ty + v));
  bg.on("pointerdown", (p, lx, ly, ev) => (ev?.stopPropagation?.(), kind !== "off" && press(1)));
  bg.on("pointerout", () => press(0));
  bg.on("pointerup", () => on && (press(0), cb()));
  return { bg, tx };
}
export function albBtn(h, add, x, y, w, label, cb, o = {}) {
  const hh = o.h ?? 13, st = o.style ?? "navy", dp = o.depth ?? 96;
  const bg = add(h.add.image(x, y, ALB.pillKey(h, w, hh, st)).setOrigin(0).setDepth(dp).setInteractive({ useHandCursor: !0 }));
  add(R.mkText(h, x + w / 2, y + Math.floor(hh / 2) - 4, label, "tiny", st === "red" ? "#ffe27a" : st === "paper" ? ALB.C.ink : ALB.C.gold, st === "paper" ? ALB.inkStyle : ALB.darkStyle).setOrigin(0.5, 0).setDepth(dp + 0.5));
  bg.on("pointerover", () => bg.setTexture(ALB.pillKey(h, w, hh, st, 1)));
  bg.on("pointerout", () => bg.setTexture(ALB.pillKey(h, w, hh, st, 0)));
  bg.on("pointerdown", () => cb());
  return bg;
}

function albBag(h, B, add, slotBox, res, D) {
  const sc = B.sc, fr = sc.fr, { mkText } = R;
  ALB.makeArt(h);
  B.alb = 1;
  const W = R.GAME_W, Hh = R.GAME_H;
  const ink = (x, y, s, st = "tiny", col = ALB.C.ink, o = {}) => add(mkText(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  // 넓어진 화면(view.js)에선 화면 오른쪽 끝에 붙인다 — 디자인 좌표는 -ox … 640+ox까지 보인다
  const WW = 176, WH = Hh - 16, WX = W + VIEW.ox - WW - 6, WY = 8;
  B.albWin = { WX, WY, WW, WH };
  // 뒤에 겹친 종이 한 장 + 본 종이
  add(h.add.image(WX - 4, WY + 6, ALB.parchKey(h, WW, WH - 10, { seed: 23, tone: -0.14 })).setOrigin(0).setDepth(90.5));
  add(h.add.image(WX, WY, ALB.parchKey(h, WW, WH, { seed: 7 })).setOrigin(0).setDepth(91));
  // 창 전체가 클릭을 먹는다 (뒤 게임으로 새지 않게)
  add(h.add.zone(WX, WY, WW, WH).setOrigin(0).setInteractive().setDepth(90.6));
  // ── 머리 ──
  add(h.add.image(WX + 7, WY + 6, ALB.portraitKey(h, 28, `player_${sc.player?.stats?.armorId ?? "cloth"}`)).setOrigin(0).setDepth(93));
  ink(WX + 40, WY + 9, `방랑 대장장이의  ·  Lv ${sc.build?.level ?? progOf().level}`, "tiny", ALB.C.label);
  ink(WX + 40, WY + 19, "가방", "body", ALB.C.ink, { stroke: ALB.C.ink, strokeThickness: 1 });
  add(ALB.closeBtn(h, WX + WW - 5, WY + 5, () => closeBag(h)).setDepth(96));
  for (const o of ALB.groove(h, WX + 8, WY + 39, WW - 16, 92)) add(o);
  // ── 장비: 1줄 무기·방어구, 2줄 Q·E·R (뒤에 사람 모양 연한 선) ──
  const cx = WX + 8 + 76, r1 = WY + 58, r2 = WY + 92;
  const EQ = [["weapon", cx - 16, r1], ["armor", cx + 16, r1], ["s1", cx - 31, r2], ["s2", cx, r2], ["magic", cx + 31, r2]];
  const body = h.add.graphics().setDepth(91.5);
  body.lineStyle(3, 0x6a4a32, 0.14);
  body.lineBetween(cx - 16, r1, cx + 16, r1);
  body.lineBetween(cx, r1, cx, r2);
  body.lineBetween(cx - 31, r2, cx + 31, r2);
  body.lineBetween(cx - 16, r1, cx - 31, r2);
  body.lineBetween(cx + 16, r1, cx + 31, r2);
  body.fillStyle(0x6a4a32, 0.1).fillCircle(cx, r1 - 20, 6);
  add(body);
  for (const [k, x, y] of EQ) {
    slotBox(x, y, { where: "eq", key: k }, { type: "eq", key: k }, `albeq_${k}`);
    const key = { s1: "Q", s2: "E", magic: "R" }[k];
    key && add(badgeAt(h, x + 9, y - 9, `alb_key_${key}`).setDepth(94.8));
  }
  // 왼쪽: 금화 · 융합석(탐험) / 장착 수(거점)
  add(h.add.image(WX + 16, r1 - 5, "icon_gold").setDepth(95));
  ink(WX + 23, r1 - 9, `${bagGoldNow(sc).toLocaleString()}`, "tiny", ALB.C.ink);
  // 융합석 수는 따로 보이지 않는다 (가방 칸의 융합석 개수로 · 2026-11-29)
  fr.hub && ink(WX + 11, r1 + 4, `장착 ${SLOT_KEYS.filter((k) => fr.equip[k]).length}/5`, "tiny", ALB.C.label);
  // 오른쪽 위: 능력치 / 정렬은 가방 칸 바로 위 게이지 옆 (2026-11-29)
  const DN = 13; // 칸·스크롤을 내린 양 (아래에 추정 가치 줄 · 2026-12-01) · 게이지는 절반
  const gy = WY + 112 + Math.round(DN / 2);
  const RAR = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }, KO = { weapon: 0, armor: 1, skill: 2, magic: 3, rune: 4, stone: 5 };
  albBtn(h, add, WX + WW - 48, gy + 3, 38, "정렬", () => {
    mergeStacks(fr.bag); // 나뉜 묶음 합치기
    const P = bagSlots(fr);
    const items = P.filter(Boolean).sort((a, b) => (KO[a.kind] ?? 9) - (KO[b.kind] ?? 9) || (RAR[IT.RARITY_OF(b)] ?? 0) - (RAR[IT.RARITY_OF(a)] ?? 0) || IT.gradeOf(b) - IT.gradeOf(a));
    for (let i = 0; i < P.length; i++) P[i] = items[i] ?? null;
    R.sound.play("click");
    renderBag(h);
  });
  albBtn(h, add, WX + WW - 48, r1 - 6, 38, B.showStats ? "능력치▲" : "능력치", () => ((B.showStats = !B.showStats), R.sound.play("click"), renderBag(h)), { style: B.showStats ? "paper" : "navy" });
  // ── 용량 게이지 (오른쪽에 정렬 단추 자리를 둔다) ──
  ink(WX + 66, gy - 1, `${fr.bag.length} / ${fr.bagMax}`, "tiny", ALB.C.ink).setOrigin(0.5, 0);
  add(h.add.image(WX + 10, gy + 9, ALB.gaugeKey(h, 112, fr.bag.length / fr.bagMax)).setOrigin(0).setDepth(93));
  // ── 가방 칸 5열 × 6줄 ──
  const COLS = 5, VR = 6, P = 31, GX = WX + 8 + 14, GY = WY + 126 + DN + 14;
  const rows = Math.ceil(fr.bagMax / COLS);
  B.scroll = Math.max(0, Math.min(rows - VR, B.scroll ?? 0));
  // 부드러운 스크롤 (12/16): 정수 줄이 바뀔 때만 다시 그리고, 그 사이는 칸을 옮겨 그린다 (smoothscroll.js)
  const S = (B.gScr ??= makeScroller(h, { rowPx: P, onRow: (i) => h.frBag === B && ((B.scroll = i), renderBag(h)), onFrac: (f) => h.frBag === B && gridShift(B, f) }));
  S.setMax(rows - VR);
  Math.floor(S.v + 1e-6) !== B.scroll && ((S.v = B.scroll), (S.target = null), (S.vel = 0));
  S.i = B.scroll;
  const o0 = B.objs.length, h0 = B.hits.length;
  const mk = h.make.graphics({ add: !1 }).fillRect(GX - P / 2 - 2, GY - P / 2 - 1, COLS * P + 4, VR * P + 1);
  B.objs.push(mk);
  for (let r = 0; r < VR + 1; r++)
    for (let c = 0; c < COLS; c++) {
      const i = (B.scroll + r) * COLS + c;
      B.scroll + r < rows && i < fr.bagMax && slotBox(GX + c * P, GY + r * P, { where: "bag", key: i }, { type: "bag", key: i }, "alb");
    }
  B.gridMask?.destroy();
  const gm = (B.gridMask = mk.createGeometryMask());
  B.gridArea = [GY - P / 2 - 1, GY - P / 2 + VR * P];
  B.gridObjs = B.objs.slice(o0 + 1);
  for (const o of B.gridObjs) (o.setMask?.(gm), (o.__gy = o.y));
  B.gridHits = B.hits.slice(h0);
  for (const r of B.gridHits) r.__gy = r.y;
  // 스크롤: 주황 끝 단추 + 남색 철 홈 + 은 손잡이
  const sx = WX + WW - 13, sy0 = WY + 130 + DN, sh = VR * P - 3; // 스크롤: 칸보다 살짝 아래로 (2026-11-29)
  const up = add(h.add.image(sx - 1, sy0, "alb_arr_up").setOrigin(0).setDepth(94).setInteractive({ useHandCursor: !0 }));
  const dn = add(h.add.image(sx - 1, sy0 + sh - 6, "alb_arr_dn").setOrigin(0).setDepth(94).setInteractive({ useHandCursor: !0 }));
  const scr = (d) => (R.sound.play("click"), S.by(d));
  up.on("pointerdown", () => scr(-1));
  dn.on("pointerdown", () => scr(1));
  const rh = sh - 16;
  add(h.add.image(sx, sy0 + 8, ALB.railKey(h, rh)).setOrigin(0).setDepth(93));
  const th = Math.max(12, Math.round((rh * VR) / rows));
  B.gridThumb = add(h.add.image(sx, sy0 + 8, ALB.thumbKey(h, th)).setOrigin(0).setDepth(94));
  B.gridThumb.__y0 = sy0 + 8;
  B.gridThumb.__k = (rh - th) / Math.max(1, rows - VR);
  B.gridBox = { x: WX + 6, y: WY + 126 + DN, w: WW - 12, h: VR * P, rows, VR, grid: 1 };
  gridShift(B, S.v - B.scroll);
  // ── 추정 가치 (알비온식 · 2026-12-01): 가방 + 장착한 것을 판매소에 팔 때 값. 바뀌면 숫자가 굴러간다 ──
  {
    const val = [...SLOT_KEYS.map((k) => fr.equip[k]), ...fr.bag].reduce((s, it) => s + sellValue(it), 0), vy = WY + WH - 17;
    const lb = ink(WX + 11, vy, "추정 가치:", "tiny", ALB.C.ink2);
    const coin = add(h.add.image(Math.round(lb.x + lb.width + 9), vy + 5, "icon_gold").setDepth(95));
    const vt = ink(coin.x + 8, vy, "", "tiny", ALB.C.ink);
    const from = B.valShown ?? val, show = (n) => vt.active && vt.setText(Math.round(n).toLocaleString());
    B.valTw?.remove();
    show(from);
    if (from !== val) {
      vt.setColor(val > from ? "#2f6a1e" : ALB.C.inkRed);
      B.valTw = h.tweens.addCounter({ from, to: val, duration: 420, ease: "Cubic.easeOut", onUpdate: (t) => ((B.valShown = t.getValue()), show(B.valShown)), onComplete: () => ((B.valShown = val), show(val), vt.active && vt.setColor(ALB.C.ink)) });
    } else B.valShown = val;
  }
  // ── 융합 제단 (거점 융합로에서만 · 2026-11-29): 가방 창 왼쪽 아래 철틀 작은 창 ──
  B.albAltarTop = Hh;
  B.albStashX = null;
  if (B.opts.fuse) albAltar(h, B, add, slotBox, res, WX, WY + WH);
  if (B.opts.enh) albAnvil(h, B, add, slotBox);
  if (B.opts.engr) albEngrave(h, B, add, slotBox);
  if (B.opts.sell) albSellWin(h, B, add, slotBox);
  if (B.opts.appraise) albAppraiseWin(h, B, add);
  if (B.opts.chest) albChestWin(h, B, add, slotBox);
  if (B.opts.stash) albStash(h, B, add, slotBox, WX, D);
  // ── 알림 (아래 가운데 짙은 작은 판) ──
  if (B.msg) {
    const mx = Math.round(B.albStashX ? (B.albStashX + WX) / 2 : B.opts.fuse || B.opts.enh || B.opts.engr || B.opts.sell || B.opts.appraise ? (4 + FZW + WX) / 2 : (WX - 8) / 2); // 융합로가 열려 있으면 융합로와 가방 사이
    const t = mkText(h, mx, Hh - 22, B.msg, "tiny", "#e8d0b0", ALB.darkStyle).setOrigin(0.5, 0).setDepth(97);
    const pw = Math.ceil(t.width) + 14;
    add(h.add.rectangle(Math.round(mx - pw / 2), Hh - 26, pw, 16, 0x141318, 0.86).setOrigin(0).setStrokeStyle(1, 0x3d3331).setDepth(96.5));
    add(t);
  }
  // 상세창 (가방 창 왼쪽)
  B.detArgs = [];
  renderDetail(h);
}
