// 모바일 전용 타이틀 (12/20): 화면을 꽉 채운 그림 · 아무 데나 눌러 시작 · 오른쪽 위 둥근 단추. PC 타이틀은 title2.js 그대로
import { VIEW } from "./view.js";

const IC = {
  gear: `<circle cx="16" cy="16" r="4.2"/><path d="M16 4.5 V8 M16 24 V27.5 M4.5 16 H8 M24 16 H27.5 M7.9 7.9 L10.3 10.3 M21.7 21.7 L24.1 24.1 M7.9 24.1 L10.3 21.7 M21.7 10.3 L24.1 7.9"/><circle cx="16" cy="16" r="8.2"/>`,
  book: `<path d="M16 9 C13 6.5 9 6 5 6.5 V24 C9 23.5 13 24 16 26.5 C19 24 23 23.5 27 24 V6.5 C23 6 19 6.5 16 9 Z"/><path d="M16 9 V26 M8.5 11.5 H12 M8.5 16 H12 M20 11.5 H23.5 M20 16 H23.5"/>`,
  flask: `<path d="M12 5 H20 M13.5 5 V13 L6.5 24 C5.6 25.6 6.6 27 8.2 27 H23.8 C25.4 27 26.4 25.6 25.5 24 L18.5 13 V5"/><path d="M10 20 H22"/>`,
  reset: `<path d="M25.5 12 A10.5 10.5 0 1 0 26.5 17.5"/><path d="M26.5 5.5 V12.5 H19.5"/>`,
  map: `<path d="M4.5 8 L12 5 L20 8 L27.5 5 V24 L20 27 L12 24 L4.5 27 Z M12 5 V24 M20 8 V27"/>`,
};
const ICON_OF = { "기록 게시판": ["book", "기록"], 설정: ["gear", "설정"], "테스트 모드": ["flask", "테스트"], 초기화: ["reset", "초기화"], 되살리기: ["reset", "되살리기"], "맵 갤러리": ["map", "지도"] };

const CSS = `
#tm{--u:min(1vmin,5.6px);position:fixed;inset:0;z-index:15;touch-action:none;user-select:none;-webkit-user-select:none;font-family:Galmuri11,monospace;color:#eef2ff;opacity:0;transition:opacity .45s}
#tm.on{opacity:1}
#tm.hide{display:none}
#tm.go{pointer-events:none}
#tm .st{position:absolute;left:0;right:0;bottom:max(9.5vmin,calc(env(safe-area-inset-bottom,0px) + 4*var(--u)));display:flex;align-items:center;justify-content:center;gap:calc(3.4*var(--u));
  line-height:1;letter-spacing:.08em;text-shadow:0 0 .7em rgba(128,168,255,.95),0 2px 0 #120f34,0 -2px 0 #120f34,2px 0 0 #120f34,-2px 0 0 #120f34;animation:tmP 2.2s ease-in-out infinite}
#tm .st i{width:calc(19*var(--u));height:2px;background:linear-gradient(90deg,rgba(200,214,255,0),#dfe8ff)}
#tm .st i:last-child{transform:scaleX(-1)}
@keyframes tmP{0%,100%{opacity:.5}50%{opacity:1}}
#tm.go .st{animation:tmG .13s steps(2,jump-none) infinite}
@keyframes tmG{from{opacity:1}to{opacity:.25}}
#tm .mn{position:absolute;top:max(calc(3.4*var(--u)),env(safe-area-inset-top,0px));right:max(calc(4*var(--u)),env(safe-area-inset-right,0px));display:flex;gap:calc(3.6*var(--u));transition:opacity .2s}
#tm.go .mn{opacity:0}
#tm .b{position:relative;width:calc(11.4*var(--u));display:flex;flex-direction:column;align-items:center;gap:calc(1.1*var(--u));font-size:11px;white-space:nowrap;line-height:1.2;text-shadow:1px 0 0 #0b0a24,-1px 0 0 #0b0a24,0 1px 0 #0b0a24,0 -1px 0 #0b0a24,0 2px 3px #0b0a24}
#tm .b::after{content:"";position:absolute;inset:calc(-1.8*var(--u))}
#tm .b s{width:calc(11.4*var(--u));height:calc(11.4*var(--u));box-sizing:border-box;border-radius:50%;display:flex;align-items:center;justify-content:center;border:calc(.6*var(--u)) solid transparent;
  background:radial-gradient(circle at 50% 24%,#5b66a8 0%,#2c3168 50%,#141638 100%) padding-box,conic-gradient(from 210deg,#5a639a,#dfe8ff 12%,#7480bc 25%,#30365f 39%,#8f9cd6 53%,#f4f8ff 64%,#8390ca 77%,#383f70 89%,#5a639a) border-box;
  box-shadow:0 0 0 1px #0b0a24,inset 0 0 0 1px rgba(8,8,32,.8),inset 0 calc(.6*var(--u)) calc(.8*var(--u)) rgba(255,255,255,.16),0 calc(.7*var(--u)) calc(1.6*var(--u)) rgba(6,6,28,.6);transition:transform .07s,filter .07s}
#tm .b svg{width:58%;height:58%;filter:drop-shadow(0 1px 0 #0b0a24)}
@media (min-height:600px){#tm .b{font:14px/1.2 Galmuri14,monospace}}
#tm .b.dn s{transform:scale(.9);filter:brightness(1.4)}
#tm .ask{position:absolute;inset:0;background:rgba(5,5,22,.66);display:flex;align-items:center;justify-content:center}
#tm .bx{width:min(84vw,calc(88*var(--u)));padding:calc(5.5*var(--u)) calc(5*var(--u)) calc(4.5*var(--u));box-sizing:border-box;text-align:center;border-radius:calc(2*var(--u));background:linear-gradient(#262a5c,#15173a);border:2px solid #97a6e2;box-shadow:0 0 0 2px #0b0a24,inset 0 0 0 2px #0b0a24,0 8px 30px rgba(0,0,0,.6)}
#tm .bx h3{margin:0;font:400 22px Galmuri11,monospace;line-height:1.3}
#tm .bx p{margin:calc(2.4*var(--u)) 0 calc(4.5*var(--u));font-size:14px;font-family:Galmuri14,monospace;color:#b4bee8}
#tm .bx div{display:flex;gap:calc(3*var(--u))}
#tm .bx u{flex:1;text-decoration:none;font:400 14px Galmuri14,monospace;line-height:calc(max(44px,11*var(--u)));border-radius:calc(1.4*var(--u));background:linear-gradient(#5a6296,#343a68);box-shadow:inset 0 0 0 1px #a4b0e2,0 0 0 1px #0b0a24}
#tm .bx u.no{background:linear-gradient(#c44658,#7c1e30);box-shadow:inset 0 0 0 1px #f0a8a8,0 0 0 1px #0b0a24}
#tm .bx u.dn{filter:brightness(1.3)}
`;

// 앞 언덕 (밤 풀밭 실루엣): 마을 아래 흙을 가리고 글이 놓일 어두운 자리를 만든다
const FW = 960, FH = 220, TOP = 136;
function meadowKey(sc) {
  const key = "tm_meadow";
  if (sc.textures.exists(key)) return key;
  const cv = sc.textures.createCanvas(key, FW, FH), g = cv.getContext();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const px = (x, y, c) => ((g.fillStyle = c), g.fillRect(Math.round(x), Math.round(y), 1, 1));
  // 양옆은 높고 가운데는 낮다 (가운데로 눈이 모이게)
  const layer = (base, rise, pal, n, tall) => {
    const top = (x) => { const u = Math.abs(x - FW / 2) / 330; return base - rise * Math.min(1.25, u * u) + 3 * Math.sin(x * 0.031 + base) + 1.6 * Math.sin(x * 0.083); };
    for (let x = 0; x < FW; x++) {
      const t = Math.round(top(x));
      for (let y = t; y < FH; y++) {
        const k = (y - t) / 46, d = ((x * 3 + y * 5) % 8) / 8; // 흩뿌려 이어지는 층
        px(x, y, pal[Math.min(pal.length - 1, 1 + Math.floor(Math.max(0, k * (pal.length - 2) + d * 0.6)))]);
      }
    }
    for (let i = 0; i < n; i++) {
      const x = rnd() * FW, edge = Math.min(1, Math.abs(x - FW / 2) / 300), h = 3 + rnd() * (tall * (0.35 + edge)), b = (rnd() - 0.45) * h * 0.7, t = top(x) + 2;
      for (let k = 0; k <= h; k++) {
        const u = k / h;
        px(x + b * u * u, t - k, u > 0.72 ? pal[0] : pal[1]);
        u < 0.5 && h > 9 && px(x + 1 + b * u * u, t - k, pal[2]);
      }
    }
    return top;
  };
  layer(42, 14, ["#5f7ab8", "#33407e", "#2b3570", "#252d62", "#1f2654"], 620, 11);
  const top = layer(70, 32, ["#4a68a0", "#1d2450", "#181d44", "#131737", "#0e112b", "#0a0c20"], 760, 17);
  // 달빛 꽃 (은은하게 빛나는 몇 송이)
  for (let i = 0; i < 46; i++) {
    const x = Math.round(rnd() * FW);
    if (Math.abs(x - FW / 2) < 150 && rnd() < 0.7) continue;
    const h = 5 + Math.round(rnd() * 11), y = Math.round(top(x)) - h, [a, b] = i % 3 ? ["#c8f4ff", "#78bce8"] : ["#f0dcff", "#b090e8"];
    for (let k = 1; k < h + 2; k++) px(x, y + k, "#2a3a70");
    const q = g.createRadialGradient(x + 0.5, y + 0.5, 0, x + 0.5, y + 0.5, 8);
    q.addColorStop(0, b + "66"), q.addColorStop(1, b + "00");
    (g.fillStyle = q), g.fillRect(x - 8, y - 8, 17, 17);
    for (const [i2, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) px(x + i2, y + j, b);
    px(x, y, a);
  }
  cv.refresh();
  return key;
}

// 로고 둘레의 옅은 달무리: 그림 위 끝에서 반듯하게 잘리던 것을 위로 갈수록 옅게 (모바일은 위쪽 띠가 없어 잘린 자리가 보인다)
export function softTop(d, w) {
  const o = new Uint8ClampedArray(d);
  for (let y = 0; y < 44; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4 + 3; o[i] < 120 && (o[i] *= y / 44); }
  return o;
}

// sc: 타이틀 장면 · items: 단추 목록(0 = 시작) · ctl: {isDone, finish, logo}
export function mobileTitle(sc, items, ctl) {
  const hill = sc.add.image(320, 0, meadowKey(sc)).setOrigin(0.5, 0).setScrollFactor(0).setDepth(71);
  hill.__noFit = 1;
  const place = () => hill.setY(Math.round(360 + VIEW.oy - (TOP * VIEW.h) / 360));
  place();

  document.getElementById("tm")?.remove();
  const root = document.createElement("div");
  root.id = "tm";
  const u = Math.max(22, Math.round((Math.min(innerWidth, innerHeight) * 0.046) / 11) * 11); // 도트 글꼴은 정수배로만
  const side = items.map((m, i) => [m, i]).filter(([m]) => !m.primary).sort(([a], [b]) => (a.small ? 0 : 1) - (b.small ? 0 : 1)); // 자주 쓰는 기록 · 설정이 맨 오른쪽
  root.innerHTML = `<style>${CSS}</style><div class="st" style="font-size:${u}px"><i></i><span>${items[0].label === "이어 하기" ? "터치하여 이어 하기" : "터치하여 시작"}</span><i></i></div>
    <div class="mn">${side.map(([m, i]) => { const [ic, name] = ICON_OF[m.label] ?? ["gear", m.label]; return `<div class="b" data-i="${i}"><s><svg viewBox="0 0 32 32" fill="none" stroke="#f2f5ff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${IC[ic]}</svg></s>${name}</div>`; }).join("")}</div>`;
  document.body.appendChild(root);

  let ask = null;
  const closeAsk = () => { ask?.remove(); ask = null; sc.wipeArmed && sc.cancelWipe(); };
  const openAsk = (m) => {
    ask = document.createElement("div");
    ask.className = "ask";
    ask.innerHTML = `<div class="bx"><h3>저장을 초기화할까요?</h3><p>장비 · 골드 · 기록이 모두 사라집니다</p><div><u class="b2" data-a="x">취소</u><u class="b2 no" data-a="ok">초기화</u></div></div>`;
    ask.__ok = () => { sc.wipeArmed || m.act(); m.act(); }; // 첫 번째는 준비, 두 번째가 실제 초기화 (title.js)
    root.appendChild(ask);
  };
  // 누른 자리에서 뗐을 때만 (밀거나 다른 데서 떼면 취소)
  let dn = null;
  const hit = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.("#tm .b,#tm .b2,#tm .ask,#tm");
  const up = () => { dn?.el.classList.remove("dn"); dn = null; };
  root.addEventListener("pointerdown", (e) => {
    if (dn) return;
    const el = e.target.closest(".b,.b2,.ask") ?? root;
    dn = { el, id: e.pointerId };
    el !== root && el.classList.add("dn");
  });
  root.addEventListener("pointercancel", up);
  root.addEventListener("pointerup", (e) => {
    if (!dn || dn.id !== e.pointerId) return;
    const el = dn.el, same = hit(e) === el;
    up();
    if (!same || sc.panelOpen || sc.started) return;
    if (!ctl.isDone()) return ctl.finish();
    if (el === root) return items[0].act();
    if (el.dataset.a) return el.dataset.a === "ok" ? ask.__ok() : closeAsk();
    const m = items[+el.dataset.i];
    if (!m) return;
    m.label === "초기화" ? openAsk(m) : m.act();
  });
  const tick = () => {
    place();
    root.classList.toggle("on", ctl.isDone());
    root.classList.toggle("hide", !!sc.panelOpen);
    sc.started && root.classList.add("go");
  };
  sc.events.on("postupdate", tick);
  sc.events.once("shutdown", () => (sc.events.off("postupdate", tick), root.remove()));
}
