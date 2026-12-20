// 게임에 들어가는 연출 (12/20): 검게 꺼지는 대신 — 로고가 녹고, 달빛 안개와 흩날리는 잎이 화면을 감싼 뒤 갈라지며 게임이 드러난다
//   거점을 짓는 동안 화면 스레드가 멈춰도 계속 움직이게, 옮기기 · 크기 · 투명도만 쓰는 브라우저 애니메이션으로 만든다
import { VIEW } from "./view.js";

const PI2 = Math.PI * 2;
export const COVER = 1250; // 안개가 다 덮이는 때 (ms)
const CSS = `
#dream{position:fixed;inset:0;z-index:40;overflow:hidden;touch-action:none}
#dream>*{position:absolute;will-change:transform,opacity;pointer-events:none}
#dream canvas{image-rendering:pixelated}
#dream .veil{inset:0;background:radial-gradient(ellipse 85vmax 70vmax at 50% 44%,#b4c2ff 0%,#94a4f4 24%,#6d7bdc 48%,#4c57b6 74%,#363f94 100%)}
#dream .bloom{left:50%;top:44%;width:60vmin;height:60vmin;margin:-30vmin;border-radius:50%;background:radial-gradient(circle,rgba(236,242,255,.7) 0%,rgba(206,218,255,.5) 24%,rgba(160,180,255,.24) 48%,rgba(140,160,255,0) 70%)}
#dream .mist{top:-12%;width:100%;height:124%}
#dream .leaves{inset:0}
#dream .leaves canvas{position:absolute;left:50%;top:44%;will-change:transform,opacity}
#loading{display:none!important}`;

const mk = (w, h, paint) => {
  const c = document.createElement("canvas");
  (c.width = w), (c.height = h);
  const g = c.getContext("2d");
  return paint(g, c), c;
};
// 안개 덩이: 한쪽 끝(화면 바깥)은 짙고 안쪽은 구름처럼 풀린다 · 색은 몇 단으로만 나눠 흩뿌려 잇는다
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function mist(w, h, side, seed) {
  return mk(w, h, (g) => {
    const im = g.createImageData(w, h), P = [[86, 98, 190], [118, 132, 220], [156, 172, 246], [204, 216, 255]];
    const puffs = Array.from({ length: 26 }, (_, i) => {
      const r = (k) => { const v = Math.sin((i + 1) * 127.1 * k + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
      return [r(1) * 0.72, (i + r(2)) / 26, 0.09 + r(3) * 0.15];
    });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (side > 0 ? w - x : x) / w, v = y / h;
      let d = Math.max(0, 1 - u * 2.1), lit = 0;
      for (const [px, py, r] of puffs) {
        const dx = (u - px) * 1.35, dy = v - py;
        if (dx > r || dx < -r || dy > r || dy < -r) continue;
        const q = 1 - Math.sqrt(dx * dx + dy * dy) / r;
        q > 0 && ((d += q * (1.05 - px * 0.9)), (lit = Math.max(lit, q * 0.7 + (py - v) * 2.4)));
      }
      const b = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5, a = Math.min(1, Math.max(0, Math.round((Math.min(1, d) + b * 0.07) * 14) / 14));
      if (a < 0.06) continue;
      const c = P[Math.max(0, Math.min(3, Math.floor((0.25 + Math.min(0.48, lit * 0.6) + b * 0.12) * 4)))], i = (y * w + x) * 4;
      (im.data[i] = c[0]), (im.data[i + 1] = c[1]), (im.data[i + 2] = c[2]), (im.data[i + 3] = a * 236);
    }
    g.putImageData(im, 0, 0);
  });
}
const LEAF = [
  ["..AB.", ".ABB.", "ABBC.", "BCC..", "C...."], [".AA..", "ABBB.", ".BCCC"], ["A..", "ABA", "BB.", "C.."],
  [".A.", "AWA", ".A."], ["A"],
];
const LCOL = [{ A: "#e6fff4", B: "#7fe0c4", C: "#2f8f94" }, { A: "#ffffff", B: "#b9c8ff", C: "#6f7fd8" }];
const leaf = (i) => {
  const R = LEAF[i % 7 < 4 ? i % 3 : 3 + (i % 2)], C = LCOL[i % 4 === 3 ? 1 : 0];
  return mk(R[0].length, R.length, (g) => R.forEach((row, y) => [...row].forEach((c, x) => c !== "." && ((g.fillStyle = c === "W" || R.length === 1 || R === LEAF[3] ? "#ffffff" : C[c]), g.fillRect(x, y, 1, 1)))));
};

let kit = null; // 그림은 한 번만 굽는다 (타이틀이 한가할 때 미리)
const BAKE = [["l", () => mist(340, 210, -1, 1.7)], ["r", () => mist(340, 210, 1, 4.3)]];
// n: 이번에 구울 개수 (타이틀에서는 하나씩 나눠 굽는다)
export function dreamPrep(n = 9) {
  kit ??= {};
  for (const [k, f] of BAKE) !kit[k] && n-- > 0 && (kit[k] = f());
  return kit;
}

// sc: 타이틀 장면. 덮인 뒤 장면이 바뀌면 스스로 걷힌다
export function dreamGate(sc) {
  const K = dreamPrep(), root = document.createElement("div"), game = sc.game;
  document.getElementById("dream")?.remove();
  root.id = "dream";
  const st = document.createElement("style");
  st.textContent = CSS;
  const div = (c) => { const d = document.createElement("div"); d.className = c; return d; };
  const veil = div("veil"), bloom = div("bloom"), leaves = div("leaves");
  (K.l.className = "mist"), (K.r.className = "mist");
  const anim = (el, frames, o) => el.animate(frames, { fill: "both", easing: "ease-in-out", ...o });
  const r = game.canvas.getBoundingClientRect(), s = r.width / VIEW.w, th = 86 * s;
  root.append(st, veil, bloom, K.l, K.r, leaves);
  // 잎과 빛 알갱이: 달 둘레를 돌며 바깥으로 퍼진다
  const px = Math.max(2, Math.round(s * 1.5)), far = Math.hypot(innerWidth, innerHeight) * 0.5;
  for (let i = 0; i < 40; i++) {
    const c = leaf(i), a0 = (i / 40) * PI2 * 5.3, r0 = th * (0.2 + (i % 5) * 0.06), r1 = far * (0.5 + ((i * 7) % 11) / 18), turn = 1.5 + (i % 4) * 0.35, N = 14, f = [];
    (c.style.width = `${c.width * px}px`), (c.style.height = `${c.height * px}px`);
    for (let k = 0; k <= N; k++) {
      const u = k / N, a = a0 + turn * u * (2 - u), q = r0 + (r1 - r0) * u ** 1.25;
      f.push({ transform: `translate(${(Math.cos(a) * q * 1.15).toFixed(1)}px,${(Math.sin(a) * q * 0.62 - u * th * 0.25).toFixed(1)}px)`, opacity: u < 0.12 ? u / 0.12 : u > 0.75 ? (1 - u) / 0.25 : 1 });
    }
    leaves.append(c);
    c.animate(f, { duration: 3000 + (i % 6) * 420, delay: (i % 13) * 130, iterations: 1 / 0, easing: "linear", fill: "backwards" });
  }
  document.body.append(root);
  // 덮기
  anim(bloom, [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "scale(2.1)" }], { duration: COVER });
  anim(veil, [{ opacity: 0 }, { opacity: 0.35, offset: 0.45 }, { opacity: 1 }], { duration: COVER });
  anim(K.l, [{ opacity: 0, transform: "translateX(-75%)" }, { opacity: 0.95, transform: "translateX(-34%)" }], { duration: COVER, easing: "cubic-bezier(.3,0,.25,1)" });
  anim(K.r, [{ opacity: 0, transform: "translateX(75%)" }, { opacity: 0.95, transform: "translateX(34%)" }], { duration: COVER, easing: "cubic-bezier(.3,0,.25,1)" });
  // 기다리는 동안: 달빛이 숨 쉰다
  bloom.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 2600, iterations: 1 / 0, delay: COVER, easing: "ease-in-out", composite: "add" });

  // 걷기
  const open = () => {
    const D = 1300, now = (el) => getComputedStyle(el).transform;
    root.style.pointerEvents = "none";
    anim(bloom, [{ opacity: 1 }, { opacity: 0 }], { duration: 900 });
    anim(veil, [{ opacity: 1 }, { opacity: 0.4, offset: 0.5 }, { opacity: 0 }], { duration: 1000 });
    anim(K.l, [{ opacity: 0.95, transform: now(K.l) }, { opacity: 0.8, offset: 0.55 }, { opacity: 0, transform: "translateX(-95%) scale(1.15)" }], { duration: D, easing: "cubic-bezier(.5,0,.6,1)" });
    anim(K.r, [{ opacity: 0.95, transform: now(K.r) }, { opacity: 0.8, offset: 0.55 }, { opacity: 0, transform: "translateX(95%) scale(1.15)" }], { duration: D, easing: "cubic-bezier(.5,0,.6,1)" });
    anim(leaves, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.25)" }], { duration: D + 500 }).onfinish = () => root.remove();
  };
  // 새 장면이 몇 장 그려지면 걷는다. 이어 하기는 로딩이 금방 끝나면 바로 게임을, 길어지면 로딩 화면을 보여 준다
  let n = 0, t0 = 0;
  const born = performance.now();
  const look = () => {
    if (!root.isConnected) return;
    const to = game.scene.getScenes(!0).find((q) => /^(Hub|Run|Result)$/.test(q.sys.settings.key));
    if (to) {
      t0 ||= performance.now();
      n++;
      to.cameras.main.fadeEffect?.isRunning && to.cameras.main.fadeEffect.reset(); // 새 장면의 검은 밝아짐은 안개가 대신한다
      if (n > 3 && (!to.frLoad || performance.now() - t0 > 1200)) return open();
    } else if (performance.now() - born > 60000) return root.remove();
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
