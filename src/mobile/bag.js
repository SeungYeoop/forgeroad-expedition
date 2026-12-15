// 모바일 가방 · 창고 창: 장비 다섯 칸 + 가방 칸 + (창고) — 누르면 고르고, 오른쪽 상세의 단추로 옮긴다 (끌기 없음)
import { mount, unmount, taps, paint, page, tex, esc, num } from "./kit.js";
import { TIER_COL, TIER_ROMAN } from "../forge/balance.js";

const hex = (c) => "#" + (c >>> 0).toString(16).padStart(6, "0");
const STABS = [["all", "전체"], ["weapon", "무기"], ["armor", "방어"], ["skill", "스킬"], ["magic", "마법"], ["etc", "기타"]];
const MAIN = new Set(["weapon", "armor", "skill", "magic"]);
let A = null; // 마지막으로 받은 연결 (가방 장면 · 함수)

export const can = (o) => !(o.sell || o.fuse || o.enh || o.engr || o.appraise || o.chest);
export const close = () => unmount("bag");

function cell(e, it, on, lab) {
  const t = it?.grade > 1 ? it.grade : 0, n = (it?.count ?? 1) > 1 ? it.count : null;
  const st = (t ? `border-color:${hex(TIER_COL[t])};` : "") + (on ? "box-shadow:0 0 0 2px var(--acc);border-color:var(--acc);" : "");
  return `<div class="ic" data-a="pick" data-v="${e.where}:${e.key}" style="width:100%;height:auto;aspect-ratio:1;${st}background-image:url(${it ? A.icon(it) : ""})">${t ? `<span class="tr">${TIER_ROMAN[t]}</span>` : ""}${n ? `<span class="n">${n}</span>` : ""}${!it && lab ? `<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--dim)">${esc(lab)}</span>` : ""}</div>`;
}

export function render(a) {
  A = a;
  const { fr, B } = a, stash = !!fr.stash, pin = B.pin, sel = (e) => pin && pin.where === e.where && pin.key === e.key;
  // 창고 보기 (종류 탭)
  if (stash) {
    const tab = B.stTab ?? "all";
    fr.stashView = fr.stash.filter((it) => tab === "all" || (tab === "etc" ? !MAIN.has(it.kind) : it.kind === tab));
  }
  const eq = a.SLOT_KEYS.map((k) => cell({ where: "eq", key: k }, fr.equip[k], sel({ where: "eq", key: k }), a.SLOT_KO[k])).join("");
  const P = a.bagSlots(fr), n = fr.bag.length;
  const bag = P.map((it, i) => cell({ where: "bag", key: i }, it, sel({ where: "bag", key: i }))).join("");
  const grid = (h) => `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(52px,1fr))">${h}</div>`;
  let list = `<div class="row" style="margin-bottom:6px"><b>장비</b></div><div class="grid" style="grid-template-columns:repeat(5,minmax(52px,64px));margin-bottom:12px">${eq}</div>
    <div class="row" style="margin-bottom:6px"><b class="sp">가방</b><span class="dimt">${n} / ${fr.bagMax}</span></div>${grid(bag)}`;
  if (stash) {
    const tab = B.stTab ?? "all";
    const st = fr.stashView.map((it, i) => cell({ where: "stash", key: i }, it, sel({ where: "stash", key: i }))).join("");
    list = `<div style="display:flex;gap:14px;align-items:flex-start"><div style="flex:1 1 50%;min-width:0">
      <div class="row" style="margin-bottom:6px"><b class="sp">창고</b><span class="dimt">${fr.stash.length}</span></div>
      <div class="chips" style="margin:0 0 8px">${STABS.map(([k, ko]) => `<div class="chip ${k === tab ? "on" : ""}" data-a="stab" data-v="${k}">${ko}</div>`).join("")}</div>
      ${st ? grid(st) : `<div class="empty">-</div>`}</div>
      <div style="flex:1 1 50%;min-width:0"><div class="row" style="margin-bottom:6px"><b class="sp">가방</b><span class="dimt">${n} / ${fr.bagMax}</span></div>${grid(bag)}</div></div>`;
  }
  // 상세: 고른 물건 · 할 일
  const it = pin && a.entItem(fr, pin);
  let det;
  if (it) {
    const t = it.grade > 1 ? it.grade : 0;
    det = `<div class="row"><div class="ic big" style="${t ? `border-color:${hex(TIER_COL[t])};` : ""}background-image:url(${A.icon(it)})">${t ? `<span class="tr">${TIER_ROMAN[t]}</span>` : ""}</div>
      <div class="sp"><div class="nm">${esc(it.name)}</div><div class="sb">${esc(a.kindKo(it))}${(it.count ?? 1) > 1 ? ` · ${it.count}개` : ""}</div></div></div>
      <div class="sc">${a.desc(it).map((s) => `<div class="txt">${esc(s)}</div>`).join("")}</div>
      <div class="foot">${a.acts(pin, it).map(([lb], i) => `<div class="bt ${i ? "" : "main"}" data-a="act" data-v="${i}">${esc(lb)}</div>`).join("")}</div>`;
  } else det = `<div class="empty">-</div>`;
  if (B.msg) det += `<div class="txt" style="color:var(--red)">${esc(B.msg)}</div>`;
  const root = mount("bag");
  paint(root, page({ title: stash ? "창고" : "가방", cur: [[tex("icon_gold"), num(a.gold())]], list, det }));
  taps(root, (k, v) => {
    if (k === "close") return A.close();
    if (k === "stab") return (A.B.stTab = v), (A.B.pin = null), A.redraw();
    if (k === "pick") {
      const [w, key] = v.split(":"), e = { where: w, key: w === "eq" ? key : +key };
      if (!A.entItem(A.fr, e)) return;
      const same = A.B.pin && A.B.pin.where === e.where && A.B.pin.key === e.key;
      A.B.pin = same ? null : e;
      A.B.msg = "";
      A.sound();
      return A.redraw();
    }
    if (k === "act") {
      const p = A.B.pin, f = p && A.acts(p, A.entItem(A.fr, p))[+v]?.[1];
      f && f();
    }
  });
}
