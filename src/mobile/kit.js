// 모바일 UI 부품: DOM 뿌리 · 모양(CSS) · 탭/길게 누르기 · 전체 화면 창 틀(page) — 모든 모바일 창이 쓴다

const CSS = `
.mu{position:fixed;inset:0;z-index:22;pointer-events:none;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;color:#e8eeff;font-size:14px;line-height:1.35;user-select:none;-webkit-user-select:none;
  --ln:rgba(200,216,255,.16);--ln2:rgba(200,216,255,.32);--dim:#8e9abd;--acc:#a9c4ff;--gold:#f2d27e;--red:#ff8a8a;--pad:max(12px,env(safe-area-inset-left,0px))}
.mu *{box-sizing:border-box}
body:has(>.mu) #tc{display:none}
.mu .pn{position:absolute;pointer-events:auto;display:flex;flex-direction:column}
.mu .sc{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none}
.mu .sc::-webkit-scrollbar{display:none}
.mu .row{display:flex;align-items:center;gap:8px;flex:0 0 auto}
.mu .sp{flex:1 1 auto;min-width:0}
.mu .bt{flex:0 0 auto;min-height:42px;min-width:44px;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;gap:6px;color:#e8eeff;white-space:nowrap;font-weight:600;
  background:rgba(255,255,255,.06);border:1px solid var(--ln2);border-radius:10px}
.mu .bt:active{transform:scale(.96);background:rgba(160,190,255,.16)}
.mu .bt.main{background:linear-gradient(#5677cf,#34519f);border-color:rgba(190,210,255,.6);color:#fff;min-height:48px;font-size:15px;box-shadow:0 4px 14px rgba(40,70,160,.35)}
.mu .bt.off{opacity:.38;pointer-events:none}
.mu .bt.sel{background:rgba(140,175,255,.2);border-color:var(--acc);color:#fff}
.mu .bt.x{width:42px;padding:0;font-size:18px;font-weight:400}
.mu .ttl{font-size:17px;font-weight:700;letter-spacing:-.2px}
.mu .dimt{color:var(--dim)}
.mu .ln{height:1px;background:var(--ln);margin:6px 0;flex:0 0 auto}
.mu .acts{display:flex;flex-wrap:wrap;gap:8px;flex:0 0 auto;padding-top:10px}.mu .acts .bt{flex:1 1 30%}
.mu .veil{position:absolute;inset:0;background:rgba(3,5,12,.62);pointer-events:auto}
/* 어두운 판 (설정 · 작은 창) */
.mu .dk{background:linear-gradient(#171d31,#0e1220);border:1px solid var(--ln2);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.6)}
.mu .set{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mu .set .it{display:flex;align-items:center;gap:10px;min-height:50px;padding:0 14px;background:rgba(255,255,255,.04);border:1px solid var(--ln);border-radius:10px}
.mu .set .it:active{background:rgba(160,190,255,.12)}.mu .set .it span:first-child{flex:1 1 auto;word-break:keep-all}
.mu .tg{width:46px;height:26px;border-radius:13px;background:#2a3148;position:relative;flex:0 0 auto}
.mu .tg::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#9aa5c4;transition:left .12s}
.mu .tg.on{background:#4a6fd0}.mu .tg.on::after{left:23px;background:#fff}
.mu .vol{display:flex;gap:3px;flex:0 0 auto}.mu .vol i{width:9px;height:20px;background:#2a3148;border-radius:2px}.mu .vol i.on{background:var(--acc)}
/* ── 전체 화면 창 (12/16): 위 띠(← 제목 / 재화 / ✕) · 왼쪽 세로 탭 · 본문 — 그림자 헌터 · 리니지M · 문라이터 식 ── */
.mu .pg{inset:0;background:radial-gradient(120% 90% at 70% 0%,#1b2440 0%,#0f1424 55%,#0a0d18 100%)}
.mu .tb{height:52px;display:flex;align-items:center;gap:10px;padding:0 max(10px,env(safe-area-inset-right,0px)) 0 var(--pad);border-bottom:1px solid var(--ln);flex:0 0 auto}
.mu .tb .bk{width:42px;height:42px;display:flex;align-items:center;justify-content:center;font-size:22px;border-radius:10px}
.mu .tb .bk:active{background:rgba(160,190,255,.14)}
.mu .tb .ttl{font-size:18px}
.mu .tb .say{color:var(--dim);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu .cur{display:flex;align-items:center;gap:6px;padding:0 12px;height:32px;border-radius:16px;background:rgba(0,0,0,.35);border:1px solid var(--ln);font-weight:700;font-variant-numeric:tabular-nums}
.mu .cur img{width:18px;height:18px;image-rendering:pixelated}
.mu .bd{flex:1 1 auto;min-height:0;display:flex}
.mu .rail{width:76px;flex:0 0 auto;display:flex;flex-direction:column;gap:6px;padding:10px 8px 10px var(--pad);border-right:1px solid var(--ln);overflow-y:auto;scrollbar-width:none}
.mu .rail .tab{min-height:54px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:12px;color:var(--dim);border:1px solid transparent}
.mu .rail .tab img{width:26px;height:26px;image-rendering:pixelated;opacity:.75}
.mu .rail .tab.on{color:#fff;background:rgba(140,175,255,.16);border-color:rgba(169,196,255,.45)}
.mu .rail .tab.on img{opacity:1}
.mu .col{display:flex;flex-direction:column;min-width:0;min-height:0}
.mu .lst{padding:10px 10px 14px}
.mu .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.mu .cd{position:relative;display:flex;align-items:center;gap:10px;min-height:62px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.045);border:1px solid var(--ln)}
.mu .cd:active{background:rgba(160,190,255,.1)}
.mu .cd.on{background:rgba(120,160,255,.16);border-color:var(--acc)}
.mu .cd.dim{opacity:.5}
.mu .ic{position:relative;width:46px;height:46px;flex:0 0 auto;border-radius:10px;background:rgba(0,0,0,.35) center/82% no-repeat;border:1px solid var(--ln);image-rendering:pixelated}
.mu .ic.big{width:64px;height:64px}
.mu .ic .tr{position:absolute;left:3px;top:1px;font-size:11px;font-weight:800;color:#fff;text-shadow:0 0 3px #000}
.mu .ic .n{position:absolute;right:3px;bottom:1px;font-size:11px;font-weight:700;color:#fff;text-shadow:0 0 3px #000}
.mu .nm{font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu .sb{font-size:12px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu .pr{display:flex;align-items:center;gap:4px;font-weight:700;color:var(--gold);font-variant-numeric:tabular-nums;white-space:nowrap}
.mu .pr.no{color:var(--red)}
.mu .pr img{width:16px;height:16px;image-rendering:pixelated}
.mu .det{width:min(42vw,360px);flex:0 0 auto;border-left:1px solid var(--ln);display:flex;flex-direction:column;padding:12px max(12px,env(safe-area-inset-right,0px)) max(10px,env(safe-area-inset-bottom,0px)) 14px;background:rgba(0,0,0,.18)}
.mu .det{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}.mu .det::-webkit-scrollbar{display:none}
.mu .det .sc{flex:0 0 auto;overflow:visible;min-height:auto}
.mu .det .foot{margin-top:auto;position:sticky;bottom:calc(-1 * max(10px,env(safe-area-inset-bottom,0px)));padding:16px 0 max(10px,env(safe-area-inset-bottom,0px));background:linear-gradient(rgba(13,17,30,0),#0d111e 14px)}
.mu .kv{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:13px;margin:8px 0}
.mu .kv>:nth-child(odd){color:var(--dim)}
.mu .txt{font-size:13px;color:#cfd8f2;margin:6px 0;word-break:keep-all}
.mu .chips{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0}
.mu .chip{min-height:34px;min-width:34px;justify-content:center;padding:0 7px;display:inline-flex;align-items:center;border-radius:18px;border:1px solid var(--ln2);font-size:13px;font-weight:600;background:rgba(255,255,255,.04)}
.mu .chip.on{border-color:var(--acc);background:rgba(140,175,255,.2);color:#fff}
.mu .chip.no{opacity:.4}
.mu .foot{padding-top:10px;display:flex;flex-direction:column;gap:8px;flex:0 0 auto}
.mu .empty{padding:30px;text-align:center;color:var(--dim)}
.mu .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:6px}
.mu .grid .ic{width:100%;height:auto;aspect-ratio:1}
.mu .grid .ic.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}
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

// ── 전체 화면 창 틀 ──
// o: { title, say, cur: [[그림URL, 글]], tabs: [{ id, label, ico, on }], list: HTML, det: HTML }
export function page(o) {
  const cur = (o.cur ?? []).map(([u, t]) => `<div class="cur">${u ? `<img src="${u}">` : ""}${esc(t)}</div>`).join("");
  const tabs = o.tabs?.length ? `<div class="rail">${o.tabs.map((t) => `<div class="tab ${t.on ? "on" : ""}" data-a="tab" data-v="${esc(t.id)}">${t.ico ? `<img src="${t.ico}">` : ""}<span>${esc(t.label)}</span></div>`).join("")}</div>` : "";
  return `<div class="pn pg"><div class="tb"><div class="bk" data-a="close">‹</div><div class="ttl">${esc(o.title)}</div><div class="say sp">${o.say ? esc(o.say) : ""}</div>${cur}<div class="bt x" data-a="close">✕</div></div>
    <div class="bd">${tabs}<div class="col sp"><div class="sc lst" data-s="1">${o.list ?? ""}</div></div>${o.det != null ? `<div class="det">${o.det}</div>` : ""}</div></div>`;
}
// 다시 그릴 때 목록 · 상세의 스크롤 자리를 지킨다
export function paint(root, html) {
  const keep = [...root.querySelectorAll(".sc,.det")].map((e) => e.scrollTop);
  root.innerHTML = html;
  root.querySelectorAll(".sc,.det").forEach((e, i) => keep[i] && (e.scrollTop = keep[i]));
}
// 게임 그림(텍스처) → 그림 주소 (한 번 만들어 둔다)
const URLS = new Map();
export function tex(key, frame) {
  const k = key + "|" + (frame ?? "");
  if (URLS.has(k)) return URLS.get(k);
  let u = "";
  try {
    const tm = window.__game?.textures;
    if (tm?.exists(key)) {
      if (frame == null) u = tm.getBase64(key);
      else {
        const f = tm.getFrame(key, frame), c = document.createElement("canvas");
        (c.width = f.cutWidth), (c.height = f.cutHeight);
        c.getContext("2d").drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
        u = c.toDataURL();
      }
    }
  } catch {}
  u && URLS.set(k, u);
  return u;
}
export const num = (n) => Math.floor(n ?? 0).toLocaleString("ko-KR");
