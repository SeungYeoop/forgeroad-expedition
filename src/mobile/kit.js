// 모바일 UI 부품: DOM 뿌리 · 모양(CSS) · 탭/길게 누르기 (일시정지 · 설정이 씀)

const CSS = `
.mu{position:fixed;inset:0;z-index:22;pointer-events:none;font-family:Galmuri11,monospace;color:#2a2440;font-size:14px;line-height:1.3;user-select:none;-webkit-user-select:none;--c:48px}
.mu *{box-sizing:border-box}
body:has(>.mu) #tc{display:none}
.mu .pn{position:absolute;pointer-events:auto;display:flex;flex-direction:column;background-color:#b9b6e6;background-size:100% 100%;background-blend-mode:luminosity;image-rendering:pixelated;filter:brightness(.9) drop-shadow(0 4px 10px rgba(0,0,0,.5))}
.mu .sc{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none}
.mu .sc::-webkit-scrollbar{display:none}
.mu .row{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.mu .sp{flex:1 1 auto}
.mu .bt{flex:0 0 auto;min-height:40px;min-width:44px;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;color:#f3dfae;white-space:nowrap;
  background:linear-gradient(#434a68,#262b42);border:1px solid #12131f;border-radius:6px;box-shadow:inset 0 1px rgba(255,255,255,.22),inset 0 0 0 1px rgba(214,178,106,.35),0 2px 0 rgba(10,10,20,.55)}
.mu .bt:active{transform:scale(.94)}
.mu .bt.main{background:linear-gradient(#a8403a,#651c22);color:#ffe9b0;min-height:46px;box-shadow:inset 0 1px rgba(255,255,255,.28),inset 0 0 0 1px rgba(240,200,120,.6),0 2px 0 rgba(10,10,20,.55)}
.mu .bt.off{opacity:.45}
.mu .bt.sel{background:linear-gradient(#f2e3b8,#cfae6c);color:#3a2418}
.mu .bt.x{width:44px;padding:0;font-size:20px}
.mu .ttl{font-family:Galmuri14,Galmuri11,monospace;font-size:17px}
.mu .dimt{color:#544d78}
.mu .ln{height:1px;background:rgba(50,40,90,.35);box-shadow:0 1px rgba(255,255,255,.35);margin:6px 0;flex:0 0 auto}
.mu .acts{display:flex;flex-wrap:wrap;gap:6px;flex:0 0 auto;padding-top:8px}.mu .acts .bt{flex:1 1 30%}
.mu .veil{position:absolute;inset:0;background:rgba(6,5,12,.62);pointer-events:auto}
/* 어두운 판 (일시정지 · 설정) */
.mu .dk{background:linear-gradient(#23232e,#15151d);color:#eadfc8;border:2px solid #0a0a10;border-radius:8px;box-shadow:inset 0 0 0 1px #57503f,0 8px 24px rgba(0,0,0,.6);filter:none}
.mu .dk .dimt{color:#a39a88}.mu .dk .ln{background:#08080c;box-shadow:0 1px #3d3a44}
.mu .set{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.mu .set .it{display:flex;align-items:center;gap:8px;min-height:48px;padding:0 12px;background:#1b1b25;border:1px solid #34323e;border-radius:6px}
.mu .set .it:active{background:#2b2a38}.mu .set .it span:first-child{flex:1 1 auto;word-break:keep-all}
.mu .tg{width:46px;height:24px;border-radius:12px;background:#3a3844;position:relative;flex:0 0 auto}
.mu .tg::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#b4ac9c}
.mu .tg.on{background:#5c8a52}.mu .tg.on::after{left:25px;background:#fff3d0}
.mu .vol{display:flex;gap:3px;flex:0 0 auto}.mu .vol i{width:9px;height:20px;background:#3a3844;border-radius:2px}.mu .vol i.on{background:#dcb264}
`;
let styled = !1;
function style() {
  if (styled) return;
  styled = !0;
  const s = document.createElement("style");
  s.textContent = CSS;
  document.head.appendChild(s);
}

// 창 하나 = 뿌리 하나. name이 같으면 있던 것을 다시 쓴다
export function mount(name) {
  style();
  let r = document.getElementById("mu-" + name);
  if (r) return r;
  r = document.createElement("div");
  r.id = "mu-" + name;
  r.className = "mu";
  document.body.appendChild(r);
  return r;
}
export const unmount = (name) => globalThis.document?.getElementById("mu-" + name)?.remove();

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ESC[c]);

// 탭 · 길게 누르기: root 안의 [data-a] 요소 → on(이름, 값, 길게)
export function taps(root, on) {
  if (root.__taps) return void (root.__taps.on = on);
  const S = (root.__taps = { on });
  let t = 0, held = !1, x0 = 0, y0 = 0;
  const find = (e) => e.target.closest?.("[data-a]");
  const stop = () => clearTimeout(t);
  root.addEventListener("pointerdown", (e) => {
    const el = find(e);
    held = !1;
    stop();
    if (!el) return;
    (x0 = e.clientX), (y0 = e.clientY);
    if (el.dataset.h) t = setTimeout(() => ((held = !0), navigator.vibrate?.(12), S.on(el.dataset.a, el.dataset.v, !0)), 380);
  });
  root.addEventListener("pointermove", (e) => Math.hypot(e.clientX - x0, e.clientY - y0) > 9 && stop());
  root.addEventListener("pointerup", stop);
  root.addEventListener("pointercancel", stop);
  root.addEventListener("contextmenu", (e) => e.preventDefault());
  root.addEventListener("click", (e) => {
    if (held) return void (held = !1);
    const el = find(e);
    el && S.on(el.dataset.a, el.dataset.v, !1);
  });
}
