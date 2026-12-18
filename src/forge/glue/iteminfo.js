// 아이템 정보 창
import * as IT from "../items.js";
import * as BAL from "../balance.js";
import * as ALB from "../albkit.js";
import * as LT from "../loot.js";
import { R, elCss } from "./base.js";
import { armorDefense, itemCooldown, itemMana } from "./items.js";
import { albIcon, isStone } from "./icons.js";
import { badgeAt, parRar, tipAct, tipActs } from "./inventory.js";
import { TOUCH } from "../touch.js";
import { sellValue } from "./sell.js";
import { ink2 } from "./stash.js";
import { ATTR, addAttr, progOf } from "./combat.js";
import { useEffect, useCdMax } from "./consume.js";
import { WW_FORM, PRIM } from "../fusion/wwform.js";
import { WW_SHORT, PRIM_SHORT } from "../fusion/wwshort.js";
import { shortFused } from "../fusion/shortdesc.js";
import { WM_SHORT, WS_SHORT } from "../fusion/wmshort.js";
import { RULES as WWM_RULES, TYPE_KO, typesOfForm } from "../fusion/wwm.js";
import { WWM_PRE } from "../fusion/wwmname.js";

// 융합 무기 설명 (12/14 사용자: "간결하게 · 줄글 빼서 칸칸에"): 긴 설명 글을 특성 · 특수 칸으로 나눈다
//   설명 모양: "<생김새·특성>. <동작> — <쏘기>. 특수 「이름」: <특수> — <덧말>"
function splitFused(d) {
  const [pre = "", spName, sp = ""] = String(d ?? "").split(/\s*특수(?:\s*「([^」]+)」)?\s*:\s*/);
  const cut = (s) => String(s ?? "").split(" — ")[0].replace(/[.\s]+$/, "");
  const parts = pre.split(" — ");
  const sents = parts[0].split(/(?<=다)\.\s+/).map((s) => s.replace(/[.\s]+$/, "")).filter(Boolean);
  // 무기+기술: "<무기 공격> — <바뀐 점>" · 무기+마법: 첫 문장은 한 줄 요약, 뒤가 특성
  const trait = parts.length > 1 ? parts.slice(1).join(" — ") : sents.length > 1 ? sents.slice(1).join(". ") : sents[0] ?? "";
  return { spName, sp: cut(sp), trait: trait.replace(/[.\s]+$/, "") };
}
const SHOT_KO = { arrow3: "화살 셋 부채꼴", bolt: "꿰뚫는 무거운 볼트", storm: "적을 밀어내는 바람 화살", arcane: "적을 쫓는 마력탄", pages: "책장 넷 부채꼴", disc: "되돌아오는 원반", fan3: "볼트 셋 연사", tether: "끈 화살 (맞은 적 멈칫)", harpoon: "밧줄 작살 (하나 더 관통 · 크게 밀침)", sling: "휘어 떨어지는 돌 (둘레 피해)", ribbon: "되돌아오는 책갈피 끈" };

// 무기+무기 융합 형태 (fusion/wwform.js): 설명과 같은 공격 · 특수 · 속도 · 사거리 (바탕 무기 표를 쓰면 설명과 어긋났다)
// 무기+마법 · 무기+기술 손글 짧은 설명 → { trait, sp }
const SHOT_W = new Set(["W11", "W12", "W13", "W14", "W15", "B10"]);
function handShort(it) {
  const w = it.mats?.find((m) => /^[WB]\d/.test(m)), o = it.mats?.find((m) => m !== w);
  if (!w || !o) return null;
  if (/^M/.test(o)) { const h = WM_SHORT[`${w}+${o}`]; return h ? { trait: h[0], sp: h[1] } : null; }
  const h = /^S/.test(o) && WS_SHORT[o];
  return h ? (SHOT_W.has(w) ? { trait: `두 발마다 ${h[1]}`, sp: h[2] } : { trait: `마지막 타에 ${h[0]}`, sp: h[2] }) : null;
}
const formOfItem = (it) => { if (it?.kind !== "weapon" || it.mats?.length !== (it.wwm ? 3 : 2)) return null; const m = it.mats.slice(0, 2); return WW_FORM[m.join("+")] ?? WW_FORM[[...m].reverse().join("+")] ?? null; };
const SPD_KO = (s) => (s >= 1.1 ? "빠름" : s <= 0.9 ? "느림" : "보통");
const RANGE_KO = (f) => (f.kind === "shot" ? "원거리" : f.kind === "chain" || f.kind === "whip" || f.kind === "snake" ? "중거리" : "근접");

// 채집 · 제작 물건 (goods.js): 소모품은 효과 · 다시 쓰기, 도구는 쓰임, 재료는 갈래
const GOOD_KIND = { drink: "물약", food: "음식", throw: "던지는 것", place: "놓는 것", charm: "부적" };
function goodInfo(it, L) {
  const g = L.good, t = g.t ?? 1, rows = [], lines = [];
  const tier = ["티어", `${IT.GRADE_ROMAN[t]} · ${IT.TIER_NAME[t]}`];
  if (g.cat === "use") {
    const ef = useEffect(g.use, t);
    ef && lines.push(ef);
    g.kind === "charm" ? lines.push("강화가 실패해도 물건이 부서지지 않게 지켜 준다") : 0;
    rows.push(["종류", `소모품 · ${GOOD_KIND[g.kind] ?? ""}`], tier);
    g.kind !== "charm" && rows.push(["다시 쓰기", `${useCdMax(g)}초`]);
  } else if (g.cat === "tool") {
    lines.push(`가방에 있으면 채집에 쓰인다 · ${IT.GRADE_ROMAN[Math.min(IT.GRADE_MAX, t + BAL.GATHER.needTool)]} 티어 자원까지`);
    rows.push(["종류", "채집 도구"], tier);
  } else rows.push(["종류", g.cat === "ref" ? "정제품" : "원자재"], tier);
  rows.push(["값", `개당 ${L.value ?? 0}G`], ["수량", `${it.count ?? 1}개`]);
  return { lines, rows };
}

// ── 아이템 정보 (2026-11-29): 설명 글 + 이름표/값 줄. 피해는 % 대신 실제 데미지(지금 공격력 기준), 가운데 점 없이 ──
const noDot = (s) => String(s ?? "").replace(/\s*·\s*/g, ", ");

export function itemInfo(sc, it) {
  if (!it) return { lines: [], rows: [] };
  const rows = [], lines = [];
  const pb = IT.BASE[it.tier === 0 ? it.id : it.primary] ?? {};
  if (isStone(it)) return { lines: [noDot(pb.desc)], rows: [["수량", `${it.count ?? 1}개`]] };
  if (LT.isPouch(it)) return { lines: [], rows: [["종류", "골드 주머니"], ["열면", `${LT.lootValue(it)}G`], ["수량", `${it.count ?? 1}개`]] };
  if (LT.isLoot(it)) {
    const L = LT.LOOT[it.lid] ?? {};
    if (L.good) return goodInfo(it, L);
    return { lines: [], rows: [["종류", "전리품"], ["티어", `${IT.GRADE_ROMAN[LT.lootTier(it.lid)]} · ${IT.TIER_NAME[LT.lootTier(it.lid)]}`], ["출처", `${L.zname ?? ""} · ${L.monster ?? ""}`], ["값", `개당 ${L.value ?? 0}G`], ["수량", `${it.count ?? 1}개`]] };
  }
  const atk = sc?.player?.stats?.atk ?? 20, magic = it.kind === "magic";
  const mult = (it.power ?? 1) * IT.gradeMult(it) * (magic ? 0.7 : 1);
  const num = (n) => Math.max(1, Math.round(((atk * Number(n)) / 100) * mult));
  // "100/100/140%" · "60% × 5회" · "최대 400%" → 실제 데미지
  const dmg = (v) => noDot(String(v ?? "").replace(/(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*)%/g, (_, g) => g.split("/").map(num).join("/")));
  rows.push(["종류", IT.KIND_KO[it.kind] ?? "-"]);
  it.el && rows.push(["속성", IT.elName(it.el)]);
  rows.push(["티어", `${IT.GRADE_ROMAN[IT.gradeOf(it)]} · ${IT.TIER_NAME[IT.gradeOf(it)]}`]);
  // 각인 (5-6): 새긴 각인 · 그 장비에 주는 효과
  if (it.engr && IT.BASE[it.engr]) {
    const rb = IT.BASE[it.engr], on = it.kind === "weapon" ? rb.on_weapon : rb.on_armor;
    rows.push(["각인", `${rb.name} ${IT.GRADE_ROMAN[it.engrT ?? 1]}${on ? " · " + noDot(String(on)) : ""}`]);
  }
  IT.plusOf(it) && rows.push(["강화", `+${IT.plusOf(it)} · 위력 +${Math.round(BAL.enhBonus(IT.plusOf(it)) * 100)}%`]);
  const fusedW = it.tier > 0 && it.kind === "weapon";
  if (it.tier > 0) {
    fusedW || lines.push(noDot(it.desc));
    it.mats?.length && rows.push(["재료", it.mats.map((m) => IT.BASE[m]?.name ?? m).join(" + ")]);
  } else if (pb.relic) lines.push(noDot(pb.desc));
  const F = formOfItem(it);
  const FD = fusedW ? (F ? splitFused(it.desc) : handShort(it) ?? shortFused(it.desc)) : null;
  if (F) {
    rows.push(["공격", F.hits.map((h) => PRIM_SHORT[h] ?? PRIM[h] ?? h).join(" → ")]);
    rows.push(["피해", dmg(`${F.pows.map((p) => Math.round(p * 100)).join("/")}%`).replace(/\//g, " / ")]);
    F.kind === "shot" && F.shot && rows.push(["발사", SHOT_KO[F.shot] ?? F.shot]);
    rows.push(["특수", `「${FD?.spName ?? F.spN}」`]);
    const m2 = it.mats.slice(0, 2), k = m2.join("+"), sh = WW_SHORT[k] ?? WW_SHORT[[...m2].reverse().join("+")];
    rows.push(["효과", noDot(sh ?? FD?.sp ?? "")]);
    // 2차 융합 마법: 형태가 쓰는 동작 유형마다 그 마법이 어떻게 붙는지 (fusion/wwm.js)
    const WR = it.wwm && WWM_RULES[it.wwm];
    if (WR) {
      rows.push(["마법", `${IT.BASE[it.wwm]?.name ?? it.wwm} · ${WWM_PRE[it.wwm]?.[2] ?? ""}`]);
      for (const ty of typesOfForm(F)) WR[ty] && rows.push([TYPE_KO[ty], noDot(WR[ty][0])]);
      WR.sp && rows.push(["특수+", noDot(WR.sp[0])]);
    }
    rows.push(["속도", SPD_KO(F.spd)]);
    rows.push(["사거리", RANGE_KO(F)]);
  } else if (it.kind === "weapon") {
    pb.attack && rows.push(["공격", dmg(pb.attack)]);
    // 융합 무기(무기+마법 · 무기+기술): 바뀐 점 · 바뀐 특수를 칸으로 (바탕 특수 줄 대신)
    if (FD) (FD.trait && rows.push(["특성", noDot(FD.trait)]), FD.sp && rows.push(["특수", noDot(FD.sp)]));
    else pb.special && rows.push(["특수", dmg(pb.special)]);
    pb.speed && rows.push(["속도", pb.speed]);
    pb.range && rows.push(["사거리", pb.range]);
  } else if (it.kind === "skill" || magic) {
    it.tier === 0 && pb.desc && lines.push(noDot(pb.desc));
    pb.dmg && rows.push(["데미지", dmg(pb.dmg)]);
    rows.push(["쿨타임", `${+itemCooldown(it).toFixed(1)}초`]);
    const mn = itemMana(it);
    mn && rows.push(["마나", `${mn}`]);
  } else if (it.kind === "armor") {
    rows.push(["방어", `${armorDefense(it)}`]);
    it.tier === 0 && pb.desc && rows.push(["효과", noDot(pb.desc)]);
  } else if (it.kind === "rune") {
    lines.push("각인석 · 무기나 방어구에 한 번 새긴다");
    pb.on_weapon && rows.push(["무기에", dmg(pb.on_weapon)]);
    pb.on_armor && rows.push(["방어구에", dmg(pb.on_armor)]);
  }
  return { lines, rows, need: IT.canEquip(it) ? "" : noDot(IT.needText(it)) };
}

// 정보 표 그리기: 왼쪽 이름표(회갈) · 오른쪽 값(짙게, 길면 줄바꿈). 반환: 다음 y
export function drawInfoRows(t, rows, x, y, w, labCol, valCol, lw = 44) {
  rows.forEach(([a, b], i) => {
    t(x, y, a, labCol);
    const v = t(x + lw, y, b, valCol, { wordWrap: { width: w - lw, useAdvancedWrap: !0 }, lineSpacing: 1 });
    y += Math.max(11, v.height + 1) + (i < rows.length - 1 ? 1 : 0);
  });
  return y;
}

// 상세창: 아이템 (철틀 종이) / 능력치 (종이 한 장)
export function albDetail(h, DW = 172) {
  const B = h.frBag, sc = B.sc, fr = sc.fr, { mkText } = R;
  const it = B.hover?.it;
  if (!it && !(fr.sp > 0) && !B.showStats) return;
  const add = (o) => (B.det.push(o), o);
  const { WX, WY } = B.albWin;
  const DX = WX - 4 - DW, DY = WY + 4;
  const t = (x, y, s, st, col, o = {}) => add(mkText(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  const maxBottom = (B.albAltarTop ?? R.GAME_H) - 4;
  if (!it) {
    // 능력치 종이 (알비온 '세부 정보'처럼 가방 옆에 한 장 더)
    const p = sc.player, DH = 30 + ATTR.length * 20 + 8;
    add(h.add.image(DX, DY, ALB.parchKey(h, DW, DH, { seed: 31, tone: -0.05 })).setOrigin(0).setDepth(92));
    t(DX + 8, DY + 6, `방랑 대장장이  Lv ${sc.build?.level ?? progOf().level}`, "small", ALB.C.ink);
    t(DX + DW - 8, DY + 8, `체력 ${Math.round(p.hp)}/${p.maxHp}`, "tiny", ALB.C.label).setOrigin(1, 0);
    t(DX + 8, DY + 19, fr.sp ? `남은 능력치 포인트 ${fr.sp}` : "레벨 업마다 능력치 +1", "tiny", fr.sp ? ALB.C.inkRed : ALB.C.label);
    for (const o of ALB.groove(h, DX + 8, DY + 29, DW - 16, 93)) add(o);
    fr.attr = fr.attr ?? { str: 0, vit: 0, int: 0, agi: 0, luk: 0 };
    ATTR.forEach(([k, ko, , fx], i) => {
      const y = DY + 33 + i * 20;
      t(DX + 8, y, ko, "small", ALB.C.ink);
      t(DX + 36, y, `${fr.attr[k]}`, "small", ALB.C.inkRed);
      t(DX + 48, y + 1, fx(fr.attr[k]), "tiny", ALB.C.label, { wordWrap: { width: DW - 56 - (fr.sp > 0 ? 22 : 0), useAdvancedWrap: !0 } });
      if (fr.sp > 0) {
        const bg = add(h.add.image(DX + DW - 22, y, ALB.pillKey(h, 14, 13, "navy")).setOrigin(0).setDepth(96).setInteractive({ useHandCursor: !0 }));
        add(mkText(h, DX + DW - 15, y + 2, "+", "tiny", ALB.C.gold).setOrigin(0.5, 0).setDepth(96.5));
        bg.on("pointerdown", () => addAttr(h, k, 1));
      }
    });
    return;
  }
  // 아이템: 왼쪽 위 파란 아이콘 판 + 단계 원 · 오른쪽 이름 · 아래 설명 · 이름표 줄
  const frame = add(h.add.image(DX, DY, ALB.ironKey(h, DW, 60)).setOrigin(0).setDepth(92));
  add(h.add.image(DX + 3, DY + 3, ALB.iconPanelKey(h, 36, LT.tierOfItem(it))).setOrigin(0).setDepth(93));
  add(h.add.image(DX + 21, DY + 21, albIcon(sc, it)).setDepth(94));
  LT.tierOfItem(it) && add(badgeAt(h, DX + 7, DY + 7, `alb_badge_tier_${LT.tierOfItem(it)}`).setDepth(94.6));
  const nameCol = it.el ? ink2(elCss(it.el)) : parRar(it);
  const nm = t(DX + 44, DY + 6, it.name, "small", nameCol, { wordWrap: { width: DW - 52, useAdvancedWrap: !0 } });
  let y = DY + 6 + Math.max(12, nm.height) + 1;
  t(DX + 44, y, isStone(it) ? "융합 재료" : it.tier === 0 ? (it.relic ? "보스 유물" : "기본 아이템") : `${it.catKo ?? ""} ${IT.TIER_KO[it.tier]}`.trim(), "tiny", ALB.C.label);
  y = Math.max(y + 12, DY + 43);
  const info = itemInfo(sc, it);
  for (const s of info.lines) {
    const o = t(DX + 8, y, s, "tiny", ALB.C.ink2, { wordWrap: { width: DW - 16, useAdvancedWrap: !0 }, lineSpacing: 1 });
    y += o.height + 3;
  }
  info.lines.length && (y += 1);
  y = drawInfoRows((x2, y2, s, col, o = {}) => t(x2, y2, s, "tiny", col, o), info.rows, DX + 8, y, DW - 16, ALB.C.label, ALB.C.ink);
  LT.isPouch(it) || (y = drawInfoRows((x2, y2, s, col, o = {}) => t(x2, y2, s, "tiny", col, o), [["판매가", `${sellValue(it).toLocaleString()}G`]], DX + 8, y + 1, DW - 16, ALB.C.label, ALB.C.ink));
  info.need && (y += t(DX + 8, y + 2, info.need, "tiny", ALB.C.inkRed, { wordWrap: { width: DW - 16, useAdvancedWrap: !0 }, lineSpacing: 1 }).height + 3);
  y += 2;
  for (const o of ALB.groove(h, DX + 8, y, DW - 16, 95)) add(o);
  B.hover.res && (t(DX + 8, y + 4, "융합 결과물", "tiny", ALB.C.label), (y += 12));
  // 터치: 설명창 아래 단추 — 사용 · 열기 · 장착 · 해제 · 버리기 (12/16)
  const A = TOUCH.active && !B.hover.res && tipActs(h, B.hover.e);
  if (A) {
    // 첫 단추 = 주 동작(금테), 버리기는 늘 맨 끝에 좁고 어둡게
    const L = [A.use && [A.use === "열기" ? "open" : "use", "use", A.use], A.eq && [A.eq === "해제" ? "off" : "equip", "eq", A.eq]].filter(Boolean).map((q, i) => [...q, i ? "sub" : "main"]);
    L.push(["drop", "drop", "버리기", "drop"]);
    const gap = 3, full = DW - 14, BH = 21, e = B.hover.e, n = L.length, dropW = n < 3 ? Math.round(full * 0.42) : 56, aw = n > 1 ? Math.floor((full - dropW - gap * (n - 1)) / (n - 1)) : 0;
    let x = n > 1 ? DX + 7 : DX + 7 + full - dropW;
    L.forEach(([ic, act, label, kind], i) => {
      const w = i < n - 1 ? aw : DX + 7 + full - x, by = y + 4;
      const bg = add(h.add.image(x, by, ALB.plateKey(h, w, BH, kind)).setOrigin(0).setDepth(96).setInteractive({ useHandCursor: !0 }));
      const tx = add(mkText(h, 0, by + 5, label, "tiny", ALB.PLATE_INK[kind], ALB.darkStyle).setOrigin(0).setDepth(96.5));
      const ix = Math.round(x + (w - 11 - 3 - tx.width) / 2);
      const im = add(h.add.image(ix, by + 5, ALB.plateIconKey(h, ic, kind)).setOrigin(0).setDepth(96.5));
      tx.x = ix + 14;
      // 누르면 들어가고, 그 위에서 떼면 실행 (밖으로 벗어나면 취소)
      let on = 0;
      const press = (v) => v !== on && ((on = v), (TOUCH.hold = !!v), bg.setTexture(ALB.plateKey(h, w, BH, kind, v)), (tx.y = by + 5 + v), (im.y = by + 5 + v));
      bg.on("pointerdown", (p, lx, ly, ev) => (ev?.stopPropagation?.(), press(1)));
      bg.on("pointerout", () => press(0));
      bg.on("pointerup", () => on && (press(0), tipAct(h, e, act)));
      x += w + gap;
    });
    y += 28;
    // 설명이 길어 단추가 화면 밖으로 밀리면 창을 넓혀 다시 그린다 (줄바꿈이 줄어 짧아진다)
    if (y + 9 > maxBottom && DW < 316) {
      for (const o of B.det) o.destroy();
      B.det = [];
      return albDetail(h, DW + 48);
    }
  }
  // 높이를 내용에 맞춘다 (+아래 철 띠). 제단과 겹치지 않게
  const DH = Math.min(maxBottom - DY, y - DY + 9);
  frame.setTexture(ALB.ironKey(h, DW, DH));
  // 오른쪽 아래 모서리: 희귀도 고리
}
