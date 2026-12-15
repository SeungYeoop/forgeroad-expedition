// 모바일 시설 창: 엔진 Panel(상점 · 판매소 · 제작 · 훈련소 · 게시판)을 HTML 전체 화면 창으로 그린다 — 창 논리는 Panel 것을 그대로 부른다
import { isMobile } from "./mode.js";
import { mount, unmount, taps, paint, page, tex, esc, num } from "./kit.js";
import { TIER_COL, TIER_ROMAN, TIER_NAME, TIER_MAX } from "../forge/balance.js";

const hex = (c) => "#" + (c >>> 0).toString(16).padStart(6, "0");
const gold = () => tex("icon_gold");
const save = (P) => P.R?.save ?? P.mx?.R?.save;
// 그림 칸: 그림 · 티어 숫자(왼쪽 위, 티어 색 테두리) · 개수(오른쪽 아래)
function ic(url, o = {}) {
  const bd = o.t ? `border-color:${hex(TIER_COL[o.t] ?? 0x5a6a8a)};` : "";
  return `<div class="ic ${o.big ? "big" : ""}" style="${bd}background-image:url(${url || ""})">${o.t ? `<span class="tr">${TIER_ROMAN[o.t] ?? ""}</span>` : ""}${o.n != null ? `<span class="n">${esc(o.n)}</span>` : ""}</div>`;
}
const price = (n, ok = !0, pre = "") => `<span class="pr ${ok ? "" : "no"}"><img src="${gold()}">${pre}${num(n)}</span>`;
const chipsTier = (cur, a = "tier", max = TIER_MAX, bad) => `<div class="chips">${Array.from({ length: max }, (_, i) => i + 1).map((g) => `<div class="chip ${g === cur ? "on" : ""} ${bad?.(g) ? "no" : ""}" data-a="${a}" data-v="${g}" style="${g === cur ? `border-color:${hex(TIER_COL[g])}` : ""}">${TIER_ROMAN[g]}</div>`).join("")}</div>`;
const card = (i, on, icon, nm, sb, right, dim) => `<div class="cd ${on ? "on" : ""} ${dim ? "dim" : ""}" data-a="sel" data-v="${i}">${icon}<div class="sp"><div class="nm">${esc(nm)}</div><div class="sb">${esc(sb)}</div></div>${right ?? ""}</div>`;
const lines = (L) => L.filter(Boolean).map((s) => `<div class="txt">${esc(s)}</div>`).join("");

// ── 상점 (무기 · 방어구 · 기술 · 마법) / 판매소 ──
const SHOP_TABS = (P) => (P.kind === "weapon" || P.kind === "armor" ? [{ id: "buy", label: "사기", on: 1 }, { id: "craft", label: "만들기" }, ...(P.kind === "weapon" ? [{ id: "enh", label: "강화" }] : [])] : null);
const shop = {
  html(P) {
    if (P.sellMode) return sellHtml(P);
    const mx = P.mx, sc = P.scene, L = P.list();
    P.sel = Math.max(0, Math.min(P.sel ?? 0, L.length - 1));
    const list = `<div class="cards">${L.map(([key, pr, bid], i) => {
      const it = mx.mkItem(key), free = mx.FREE.has(bid), lock = !mx.IT.canEquip({ id: bid, grade: P.grade }), have = mx.countOf(key);
      const right = free ? `<span class="sb">기본</span>` : price(pr, P.canPay(pr));
      return card(i, i === P.sel, ic(tex(mx.aIcon(sc, it)), { t: P.grade, n: have > 0 && have !== Infinity ? have : null }), it?.name ?? bid, lock ? "잠김" : mx.IT.KIND_KO?.[mx.IT.BASE[bid]?.kind] ?? "", right, lock);
    }).join("")}</div>`;
    const c = P.cur();
    let det = `<div class="empty">-</div>`;
    if (c) {
      const [key, pr, bid] = c, it = mx.mkItem(key), free = mx.FREE.has(bid), lock = !mx.IT.canEquip({ id: bid, grade: P.grade });
      const mc = mx.matCost(P.grade), have = mc ? mx.matsOf()[mc.mat.id] ?? 0 : 0;
      det = `<div class="row">${ic(tex(mx.aIcon(sc, it)), { t: P.grade, big: 1 })}<div class="sp"><div class="nm">${esc(it?.name)}</div><div class="sb">티어 ${mx.IT.GRADE_ROMAN[P.grade]} · 위력 ×${mx.IT.GRADE_MULT?.[P.grade] ?? 1}</div></div></div>
        ${chipsTier(P.grade, "tier", mx.IT.GRADE_MAX, (g) => !mx.IT.canEquip({ id: bid, grade: g }))}
        <div class="sc">${lines(mx.descLines(it))}${lock ? `<div class="txt" style="color:var(--red)">${esc(mx.IT.needText({ id: bid, grade: P.grade }))}</div>` : ""}</div>
        <div class="foot">${mc ? `<div class="row"><span class="dimt sp">${esc(mc.mat.name)} ×${mc.n}</span><span class="${have < mc.n ? "pr no" : "dimt"}">보유 ${have}</span></div>` : free ? "" : `<div class="row"><span class="dimt sp">보유</span><span>${mx.countOf(key)}개</span></div>`}
        <div class="bt main ${free || lock || !P.canPay(pr) ? "off" : ""}" data-a="buy">${free ? "기본 장비" : lock ? "잠김" : `구매 · ${num(pr)}`}</div></div>`;
    }
    return page({ title: String(P.title).split(" · ")[0], say: P.say, cur: [[gold(), num(save(P).data.gold)]], tabs: SHOP_TABS(P), list, det });
  },
  act(P, a, v) {
    const mx = P.mx;
    if (P.sellMode) return sellAct(P, a, v);
    if (a === "sel") return void (+v !== P.sel && ((P.sel = +v), (P.say = mx.KEEPER[P.kind][2]), mx.sound.play("click"), P.render()));
    if (a === "tier") return P.pickGrade(+v);
    if (a === "buy") return P.buy();
    if (a === "tab") return v === "craft" ? mx.toCraft(P) : v === "enh" ? mx.toEnh(P) : 0;
  },
};
const sellRows = (P) => (P.mx.sd().bag ?? []).map((k, i) => ({ k, i, it: P.mx.mkItem(k), price: P.mx.hubSellPrice(k) })).filter((r) => r.it);
function sellHtml(P) {
  const mx = P.mx, sc = P.scene, bag = sellRows(P);
  P.sel = Math.max(0, Math.min(P.sel ?? 0, bag.length - 1));
  const list = bag.length ? `<div class="grid">${bag.map((r, k) => `<div data-a="sel" data-v="${k}">${ic(tex(mx.aIcon(sc, r.it)), { t: r.it.grade > 1 ? r.it.grade : 0 }).replace('class="ic', `class="ic ${k === P.sel ? "on" : ""}`)}</div>`).join("")}</div>` : `<div class="empty">가방이 비었다</div>`;
  const r = bag[P.sel], total = bag.reduce((s, b) => s + b.price, 0);
  const det = r
    ? `<div class="row">${ic(tex(mx.aIcon(sc, r.it)), { big: 1, t: r.it.grade > 1 ? r.it.grade : 0 })}<div class="sp"><div class="nm">${esc(r.it.name)}</div><div class="sb">가방 ${bag.length} / ${mx.BAG_MAX}</div></div></div>
      <div class="sc">${lines(mx.descLines(r.it))}</div>
      <div class="foot"><div class="row"><span class="dimt sp">가방 전체 값</span>${price(total)}</div><div class="row"><span class="dimt sp">판매가</span>${price(r.price, !0, "+")}</div>
      <div class="bt main ${r.price > 0 ? "" : "off"}" data-a="sell">${P.sellArm === r.k ? "정말 판매" : "판매하기"}</div></div>`
    : `<div class="empty">-</div>`;
  return page({ title: String(P.title).split(" · ")[0], say: P.say, cur: [[gold(), num(save(P).data.gold)]], list, det });
}
function sellAct(P, a, v) {
  if (a === "sel") return void (+v !== P.sel && ((P.sel = +v), (P.sellArm = null), P.mx.sound.play("click"), P.render()));
  if (a === "sell") {
    const r = sellRows(P)[P.sel];
    r && P.sellNow(r);
  }
}

// ── 제작 (정제소 · 약방 · 부엌 · 대장간/갑옷 공방의 만들기) ──
const craft = {
  html(P) {
    const X = P.cx, sc = P.scene, L = (P.cache ??= X.entries(P.st));
    P.sel = Math.max(0, Math.min(P.sel ?? 0, L.length - 1));
    L[P.sel].fixT && (P.grade = L[P.sel].fixT);
    const t = P.grade, e = L[P.sel], r = e.rec(t), q = Math.max(1, P.qty ?? 1), S = save(P).data;
    const list = `<div class="cards">${L.map((o, i) => {
      const tt = o.fixT ?? t, it = o.item(tt), m = X.maxTimes(o.rec(tt).need);
      return card(i, i === P.sel, ic(tex(P.mx.aIcon(sc, it)), { t: tt, n: o.have(tt) || null }), o.name(tt), o.gear ? P.mx.IT.KIND_KO?.[P.mx.IT.BASE[o.gear].kind] ?? "" : X.catKo(o.key), m > 0 ? `<span class="pr" style="color:#9fe09a">×${m}</span>` : "", !m);
    }).join("")}</div>`;
    const mxq = Math.max(1, Math.min(99, X.maxTimes(r.need))), can = X.maxTimes(r.need) >= q && S.gold >= r.fee * q, bp = X.buyPrice(e, t);
    const need = r.need.map(([lid, n]) => {
      const have = X.countLid(lid), ok = have >= n * q;
      return `<div class="row" style="margin:4px 0"><img src="${tex(X.LT.lootIcon(sc, lid))}" style="width:24px;height:24px;image-rendering:pixelated"><span class="sp">${esc(X.LT.LOOT[lid].name)}</span><span class="${ok ? "" : "pr no"}" style="font-variant-numeric:tabular-nums">${have} / ${n * q}</span></div>`;
    }).join("");
    const busy = P.busy ? Math.round((P.busy.ev ? P.busy.ev.getProgress() : 0) * 100) : -1;
    const det = `<div class="row">${ic(tex(P.mx.aIcon(sc, e.item(t))), { t, big: 1 })}<div class="sp"><div class="nm">${esc(e.name(t))}</div><div class="sb">티어 ${TIER_ROMAN[t]} · ${esc(TIER_NAME[t])}</div></div></div>
      ${chipsTier(t)}
      <div class="sc">${need}<div class="ln"></div><div class="row"><span class="dimt sp">수수료</span>${price(r.fee * q, S.gold >= r.fee * q)}</div><div class="row" style="margin-top:8px"><div class="bt ${q > 1 ? "" : "off"}" data-a="qty" data-v="-1">−</div><b class="sp" style="text-align:center;font-size:17px">${q}</b><div class="bt ${q < mxq ? "" : "off"}" data-a="qty" data-v="1">+</div><div class="bt ${q < mxq ? "" : "off"}" data-a="qty" data-v="max">최대</div></div></div>
      <div class="foot">
      ${bp ? `<div class="bt ${S.gold >= bp * q && !P.busy ? "" : "off"}" data-a="cbuy">사기 · ${num(bp * q)}</div>` : ""}
      ${busy >= 0 ? `<div class="bt main off" style="background:linear-gradient(90deg,#5677cf ${busy}%,#1d2540 ${busy}%);opacity:1">${P.st === "apoth" || P.st === "kitchen" ? "끓이는 중" : "만드는 중"}</div>` : `<div class="bt main ${can ? "" : "off"}" data-a="make">${q > 1 ? `만들기 ×${q}` : "만들기"}</div>`}</div>`;
    const tabs = P.st === "forge" || P.st === "armory" ? [{ id: "buy", label: "사기" }, { id: "craft", label: "만들기", on: 1 }, ...(P.st === "forge" ? [{ id: "enh", label: "강화" }] : [])] : P.st === "mason" ? [{ id: "craft", label: "만들기", on: 1 }, { id: "engr", label: "각인" }] : null;
    return page({ title: String(P.title).split(" · ")[0], say: P.say, cur: [[gold(), num(S.gold)]], tabs, list, det });
  },
  act(P, a, v) {
    const X = P.cx, L = P.cache, snd = () => P.mx.sound.play("click");
    if (a === "sel") return void (+v !== P.sel && ((P.sel = +v), (P.qty = 1), snd(), P.render()));
    if (a === "tier") return void (+v !== P.grade && ((P.grade = +v), L?.[0]?.fixT && (P.sel = +v - 1), (P.qty = 1), snd(), P.render()));
    if (a === "qty") {
      const mxq = Math.max(1, Math.min(99, X.maxTimes(L[P.sel].rec(P.grade).need)));
      P.qty = v === "max" ? mxq : Math.max(1, Math.min(mxq, (P.qty ?? 1) + +v));
      return P.render();
    }
    if (a === "make") return X.craft(P);
    if (a === "cbuy") {
      const e = L[P.sel], bp = X.buyPrice(e, P.grade);
      return bp && X.buy(P, e, P.grade, Math.max(1, P.qty ?? 1), bp);
    }
    if (a === "tab") return v === "buy" ? P.mx.toShop(P) : v === "enh" ? P.mx.toEnh(P) : v === "engr" ? (snd(), P.close(), P.scene.openEngr?.()) : 0;
  },
};

// ── 훈련소 ──
const train = {
  html(P) {
    const R = P.R, S = save(P).data, T = R.TRAININGS;
    P.sel = Math.max(0, Math.min(P.sel ?? 0, T.length - 1));
    const fmt = (C, v) => (C.fmt === "pct" ? `+${R.fmtPct(v, v < 0.1 ? 1 : 0)}` : `+${Math.round(v * 10) / 10}`);
    const list = `<div class="cards">${T.map((C, i) => {
      const lv = S.training[C.id] ?? 0, max = lv >= C.maxLevel;
      return card(i, i === P.sel, ic(tex(`icon_st_${C.id}`)), C.name, `${lv} / ${C.maxLevel} · ${fmt(C, R.trainValue(C, lv))}`, max ? `<span class="sb">최대</span>` : price(R.trainCost(C.id, lv), S.gold >= R.trainCost(C.id, lv)));
    }).join("")}</div>`;
    const C = T[P.sel], lv = S.training[C.id] ?? 0, max = lv >= C.maxLevel, cost = R.trainCost(C.id, lv);
    const det = `<div class="row">${ic(tex(`icon_st_${C.id}`), { big: 1 })}<div class="sp"><div class="nm">${esc(C.name)}</div><div class="sb">${lv} / ${C.maxLevel}</div></div></div>
      <div class="sc"><div class="txt">${esc(C.desc ?? "")}</div><div class="kv"><span>지금</span><span>${fmt(C, R.trainValue(C, lv))}</span>${max ? "" : `<span>다음</span><span style="color:var(--acc)">${fmt(C, R.trainValue(C, lv + 1))}</span>`}</div></div>
      <div class="foot">${max ? `<div class="bt main off">최대</div>` : `<div class="bt main ${S.gold >= cost ? "" : "off"}" data-a="train">훈련 · ${num(cost)}</div>`}</div>`;
    return page({ title: "훈련소", cur: [[gold(), num(S.gold)]], list, det });
  },
  act(P, a, v) {
    if (a === "sel") return void (+v !== P.sel && ((P.sel = +v), P.mx.sound.play("click"), P.render()));
    if (a === "train") return P.train(P.R.TRAININGS[P.sel]);
  },
};

// ── 기록 게시판: 기록 · 업적은 HTML, 도감 · 융합 속성은 원래 창 ──
const board = {
  html(P) {
    if (P.tab === 1 || P.tab === 3) return null;
    const D = P.mobData(), tabs = ["기록", "도감", "업적", "융합 속성"].map((label, i) => ({ id: i, label, on: i === (P.tab ?? 0) }));
    let list;
    if (P.tab === 2) list = `<div class="cards">${D.achs.map((a) => `<div class="cd ${a.done ? "on" : "dim"}"><div class="sp"><div class="nm">${esc(a.name)}</div><div class="sb">${esc(a.desc ?? "")}</div>${a.max ? `<div style="height:4px;border-radius:2px;background:rgba(255,255,255,.1);margin-top:5px"><div style="height:4px;border-radius:2px;background:var(--acc);width:${Math.round(Math.min(1, a.cur / a.max) * 100)}%"></div></div>` : ""}</div>${price(a.gold, !0, "+")}</div>`).join("")}</div>`;
    else list = `<div class="kv" style="font-size:15px;gap:10px 24px;max-width:520px">${D.rows.map(([k, v]) => `<span>${esc(k)}</span><b>${esc(v)}</b>`).join("")}</div>`;
    return page({ title: "기록 게시판", tabs, list });
  },
  act(P, a, v) {
    if (a === "tab") return void (+v !== P.tab && ((P.tab = +v), P.mx.sound.play("click"), P.render()));
  },
};

const R8 = { shop, craft, train, board };

export function mobilePanel(P) {
  const rd = R8[P.mk];
  if (!rd) return !1;
  if (!isMobile() || P.closed) return mobilePanelClose(P), !1;
  const html = rd.html(P);
  const showF = (on) => P.frame?.forEach((o) => o.setVisible?.(on));
  if (html == null) return showF(!0), mobilePanelClose(P), !1;
  showF(!1);
  const root = mount("panel");
  paint(root, html);
  taps(root, (a, v) => (a === "close" ? P.close() : rd.act(P, a, v)));
  return !0;
}
export const mobilePanelClose = () => unmount("panel");
