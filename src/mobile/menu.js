// 모바일 일시정지 · 설정: 큰 단추 · 두 줄 설정 칸(켜고 끄기 · 소리 막대)
import { R } from "../forge/glue/base.js";
import { esc, mount, taps, unmount } from "./kit.js";

const NAME = "menu";
const off = () => unmount(NAME);
// PC에만 뜻이 있는 설정 줄은 뺀다
const PC_ONLY = /^(조작: 바꾸기|창 전환 시)/;

function rowHTML(label, i) {
  const [a, b = ""] = label.split(/: */);
  let v = `<span style="color:#e6c27c">${esc(b)}</span>`;
  if (b === "켜짐" || b === "꺼짐") v = `<span class="tg ${b === "켜짐" ? "on" : ""}"></span>`;
  else if (b.endsWith("%")) v = `<span class="vol">${[25, 50, 75, 100].map((n) => `<i class="${parseInt(b) >= n ? "on" : ""}"></i>`).join("")}</span>`;
  return `<div class="it" data-a="row" data-v="${i}"><span>${esc(a)}</span>${v}</div>`;
}
const settingsHTML = (labels, foot) => `<div class="veil"></div><div class="pn dk" style="left:50%;top:10px;bottom:10px;width:min(92vw,680px);transform:translateX(-50%);padding:12px 14px">
  <div class="row"><div class="ttl sp">설정</div><div class="bt x" data-a="close">✕</div></div><div class="ln"></div>
  <div class="sc" data-s="1"><div class="set">${labels.map((l, i) => (PC_ONLY.test(l) ? "" : rowHTML(l, i))).join("")}</div></div><div class="acts">${foot}</div></div>`;

function draw(root, html) {
  const y = root.querySelector("[data-s]")?.scrollTop ?? 0;
  root.innerHTML = html;
  const s = root.querySelector("[data-s]");
  s && (s.scrollTop = y);
}

// 탐험 중 일시정지 (HUD 장면 · L = 단추 표). 닫힐 때 h.modal 안의 물체가 지워지므로 거기에 걸어 둔다
export function mobilePause(h, view, L, info) {
  const root = mount(NAME);
  h.modal.push({ destroy: off });
  h.events.once("shutdown", off);
  const paint = () => {
    if (view === "settings") return draw(root, settingsHTML(L.filter((e) => !e.back).map((e) => e.label()), `<div class="bt main" data-a="close">계속하기</div>`));
    draw(root, `<div class="veil"></div><div class="pn dk" style="left:50%;top:50%;width:min(88vw,460px);transform:translate(-50%,-50%);padding:14px 16px">
      <div class="row"><div class="ttl sp">일시정지</div><div class="dimt">${esc(info.zone)}</div></div><div class="ln"></div>
      <div class="row" style="padding:4px 0 12px">${info.cells.map(([a, b]) => `<div style="flex:1;text-align:center"><div class="dimt">${a}</div><div class="ttl">${b}</div></div>`).join("")}</div>
      <div class="acts" style="padding:0">${L.map((e, i) => `<div class="bt ${e.primary ? "main" : ""}" style="${e.primary ? "flex-basis:100%;min-height:54px" : "min-height:50px"}" data-a="row" data-v="${i}">${esc(e.label())}</div>`).join("")}</div></div>`);
  };
  paint();
  taps(root, (a, v) => {
    if (a === "close") return void h.closeModal(!0);
    R.sound.play("click");
    if (a === "back") L.find((e) => e.back)?.fn();
    else L[+v]?.fn({ set: paint });
  });
}

// 거점 · 타이틀 설정 창 (P = SettingsPanel): 바꿀 때마다 P.render가 다시 부른다
export function mobileSettings(P) {
  const root = mount(NAME);
  draw(root, settingsHTML(P.rows.map((e) => e.label()), `<div class="bt" data-a="title">타이틀 화면으로</div>`));
  if (!P._mOn) {
    P._mOn = 1;
    P.frame.push({ destroy: off });
    P.scene.events.once("shutdown", off);
  }
  taps(root, (a, v) => {
    if (P.closed) return;
    if (a === "close") return void P.close();
    if (a === "title") return (P.sel = P.rows.length), void P.primary();
    R.sound.play("click"), P.rows[+v].apply(), P.render();
  });
}
