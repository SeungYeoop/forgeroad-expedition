// 모바일 HUD (12/16): 왼쪽 위 끝 작은 초상 + 얇은 체력 · 마나 막대 (그림자 헌터 · 오딘 식) · 아래 가운데 소모품 칸 — 거점 · 탐험 같은 자리
const CSS = `
#tc .mh{position:absolute;left:calc(2.2*var(--u) + env(safe-area-inset-left,0px));top:calc(1.8*var(--u) + env(safe-area-inset-top,0px));display:flex;align-items:center;gap:calc(1.4*var(--u));pointer-events:none;color:#eef3ff;
  font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
#tc:not(.play) .mh{display:none}
#tc .mh .pf{position:relative;width:calc(10*var(--u));height:calc(10*var(--u));border-radius:50%;border:calc(.3*var(--u)) solid rgba(200,216,255,.6);background:rgba(10,14,28,.5) center/100% no-repeat;image-rendering:pixelated;box-sizing:border-box;flex:0 0 auto}
#tc .mh .lv{position:absolute;left:50%;bottom:calc(-1.4*var(--u));transform:translateX(-50%);font-size:calc(2.3*var(--u));font-weight:700;padding:0 calc(.8*var(--u));border-radius:calc(1*var(--u));background:rgba(10,14,28,.78);border:calc(.2*var(--u)) solid rgba(200,216,255,.45);white-space:nowrap}
#tc .mh .lv:empty{display:none}
#tc .mh .br{display:flex;flex-direction:column;gap:calc(.6*var(--u))}
#tc .mh .bar{position:relative;width:calc(30*var(--u));height:calc(2.1*var(--u));border-radius:calc(1.2*var(--u));background:rgba(6,8,16,.6);overflow:hidden;box-shadow:inset 0 0 0 calc(.18*var(--u)) rgba(200,216,255,.28)}
#tc .mh .bar.mp{width:calc(24*var(--u));height:calc(1.2*var(--u))}
#tc .mh .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:inherit;transition:width .15s}
#tc .mh .bar i.lag{background:rgba(255,236,220,.5);transition:width .6s .25s}
#tc .mh .hp i.v{background:linear-gradient(#ff6d6d,#c8283a)}
#tc .mh .mp i.v{background:linear-gradient(#7fb4ff,#3c6fd6)}
#tc .mh .bar b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:calc(1.7*var(--u));font-weight:600;color:#fff;text-shadow:0 0 calc(.3*var(--u)) #000;line-height:1}
#tc.hub .mh .mp{display:none}
`;
let el = null, face = "", icon = null;
const q = (s) => el.querySelector(s);

export function hudInit(root, iconURL) {
  icon = iconURL;
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);
  el = document.createElement("div");
  el.className = "mh play";
  el.innerHTML = `<div class="pf"><div class="lv"></div></div><div class="br"><div class="bar hp"><i class="lag"></i><i class="v"></i><b></b></div><div class="bar mp"><i class="v"></i></div></div>`;
  root.appendChild(el);
}

// 주인공 얼굴 = 게임 속 주인공 그림 첫 장을 잘라 쓴다
function faceURL() {
  if (face) return face;
  try {
    const tm = window.__game?.textures, f = tm?.exists("player_cloth") && tm.getFrame("player_cloth", 0);
    if (!f) return "";
    const c = document.createElement("canvas");
    (c.width = f.cutWidth), (c.height = f.cutHeight);
    const g = c.getContext("2d");
    g.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
    // 그림이 있는 칸만 찾아 머리 쪽 정사각형을 잘라낸다 (틀 대부분이 빈칸)
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, x1 = -1, y0 = c.height;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y));
    if (x1 < 0) return "";
    const s = Math.max(8, Math.round((x1 - x0 + 1) * 0.9)), o = document.createElement("canvas");
    (o.width = s), (o.height = s);
    o.getContext("2d").drawImage(c, Math.round((x0 + x1) / 2 - s / 2), Math.max(0, y0 - 1), s, s, 0, 0, s, s);
    face = o.toDataURL();
  } catch {}
  return face;
}

const set = (sel, k) => {
  const i = q(sel), w = `${Math.max(0, Math.min(1, k)) * 100}%`;
  i && i.style.width !== w && (i.style.width = w);
};
let lastTxt = "";
export function hudTick(mode, uses) {
  if (!el) return;
  const sm = window.__game?.scene, sc = sm?.getScene(mode === "run" ? "Run" : "Hub"), p = sc?.player;
  if (!p) return;
  const u = faceURL(), pf = q(".pf");
  u && !pf.style.backgroundImage && (pf.style.backgroundImage = `url(${u})`);
  const hp = p.maxHp ? p.hp / p.maxHp : 1;
  set(".hp .v", hp), set(".hp .lag", hp);
  const fr = sc.fr, mp = fr?.maxMana ? fr.mana / fr.maxMana : 1;
  set(".mp .v", mp);
  const txt = p.maxHp ? `${Math.ceil(p.hp)} / ${p.maxHp}` : "";
  txt !== lastTxt && ((lastTxt = txt), (q(".hp b").textContent = txt));
  const lv = mode === "run" ? sc.build?.level : null, lt = lv ? `Lv ${lv}` : "";
  q(".lv").textContent !== lt && (q(".lv").textContent = lt);
  // 소모품 칸 (탐험): 넣어 둔 칸만 보인다
  if (mode !== "run" || !uses) return;
  const FG = window.__FG, L = FG?.useSlots?.(sc) ?? [];
  [...uses.children].forEach((d, i) => {
    const s = L[i], sig = s ? `${s.lid}|${s.n}` : "";
    if (d.dataset.sig !== sig) {
      d.dataset.sig = sig;
      d.classList.toggle("none", !s);
      d.classList.toggle("zero", !!s && !(s.n > 0));
      const key = s && FG?.lootIconKey ? FG.lootIconKey(sc, s.lid) : s ? `fr_loot_${s.lid}` : "";
      const url = key ? icon(key) : "";
      d.style.backgroundImage = url ? `url(${url})` : "";
      d.querySelector("b").textContent = s && s.n > 1 ? String(s.n) : "";
    }
    const f = s && FG?.useCdFrac ? FG.useCdFrac(sc, s) : 0;
    d.querySelector("i").style.height = `${Math.round(f * 100)}%`;
  });
}
