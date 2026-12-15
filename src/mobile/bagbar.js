// 모바일 가방 띠: 가방 · 창고 · 판매소 · 융합로에서 누른 물건의 이름과 할 일 단추(창고로 · 판매대에 · 장착 …)를 아래에 띄운다
import { mount, unmount, taps, esc } from "./kit.js";

let acts = [];
export function showBar(name, list) {
  acts = list;
  const r = mount("bagbar");
  r.innerHTML = `<div class="pn dk" style="left:50%;bottom:max(10px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);flex-direction:row;align-items:center;gap:8px;padding:8px 8px 8px 16px;max-width:96vw">
    <div class="nm" style="flex:0 1 auto;min-width:4em;max-width:30vw">${esc(name)}</div>${list.map(([t], i) => `<div class="bt ${i === 0 && list.length > 1 ? "main" : ""}" data-a="a" data-v="${i}">${esc(t)}</div>`).join("")}</div>`;
  taps(r, (a, v) => acts[+v]?.[1]());
}
export const hideBar = () => unmount("bagbar");
