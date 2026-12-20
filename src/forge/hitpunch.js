// 하는 일: 휴대폰 타격감 — 작은 화면 · 작은 스피커에서도 맞힌 것이 느껴지게 (2026-12-20). PC는 쓰지 않는다
//   맞은 자리 베임(날) · 터짐(둔기) 그림 · 손에 오는 진동 · 크게 맞힐 때 화면 당김. 수치는 아래 PUNCH (balance.js에 두면 구역 설계를 다시 구워야 한다)
//   지킬 것: 맞은 몸을 하얗게 번쩍이지 않고, 처치 전용 이펙트도 없다 (사용자 결정 12/11)
// 쓰는 곳: hitfeel.js(onHit) · engine/player.js(맞음) · glue/combat.js(막기)
import { TOUCH, vibOn } from "./touch.js";
import { tierMul } from "./tierfx.js";
import * as FXP from "./fxp.js";

// 화면이 작고 초당 장수가 적어 balance.js HITFEEL 수치로는 한 장 만에 지나간다 → 멈춤 · 밀림 · 떨림을 키운다
export const PUNCH = {
  stop: 1.6, magicStop: 1.2, max: 0.15, cap: 0.24, // 멈춤 배율 · 한 번 상한 · 0.4초 안 합계 상한(초)
  push: 2, pushMax: 7, jitter: 2, zoom: 0.035, snap: 0.34, // 화면 밀림 배율 · 상한 px · 적 떨림 px · 화면 당김 · "탁" 소리 크기
  buzz: { quick: [12, 24], one: [16, 32], two: [26, 45], magic: [8, 18] }, // 진동 ms [보통, 크게]
  buzzGap: 70, hurt: [30, 55], // 진동 사이 ms · 내가 맞을 때 [보통, 크게]
};
export const punchOn = () => TOUCH.active;
const BLUNT = new Set(["hammer", "gauntlet", "staff"]);
// 재질마다 [가장자리, 안쪽] 색 (가운데는 늘 밝은 흰빛)
const COL = {
  flesh: [0xe0563c, 0xffc890], armor: [0xff9a38, 0xffe6a0], stone: [0xb8a888, 0xf4e8cc], bone: [0xc8ac80, 0xfff0d0],
  slime: [0x62b048, 0xd4f8a0], plant: [0x78a840, 0xe4f8a8], shell: [0xb89a3c, 0xf8ecb0], spirit: [0x6a9cf0, 0xd4e8ff],
};

// 흰 그림을 한 번만 만들어 색을 입혀 쓴다
function tex(sc, key, w, h, f) {
  if (sc.textures.exists(key)) return key;
  const c = document.createElement("canvas");
  (c.width = w), (c.height = h);
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f(x + 0.5, y + 0.5) && g.fillRect(x, y, 1, 1);
  sc.textures.addCanvas(key, c);
  return key;
}
// 베임: 앞이 굵고 뒤로 길게 빠지는 휜 날
const cut = (k) => (x, y) => {
  const u = x / 64, mid = 10 + Math.sin(u * Math.PI) * -4, t = (u < 0.68 ? u / 0.68 : (1 - u) / 0.32) * 5.2 * k;
  return Math.abs(y - mid) <= t - 0.4;
};
// 터짐: 길이가 제각각인 뾰족한 가시
const burst = (k) => (x, y) => {
  const dx = x - 32, dy = y - 32, r = Math.hypot(dx, dy), a = ((Math.atan2(dy, dx) / Math.PI + 1) * 4.5) % 9, i = Math.floor(a), f = Math.abs(a - i - 0.5) * 2;
  return r < (9 + (1 - f) ** 1.7 * [21, 12, 17, 10, 22, 13, 18, 11, 15][i]) * k;
};
function make(sc) {
  tex(sc, "hp_cut0", 64, 20, cut(1)), tex(sc, "hp_cut1", 64, 20, cut(0.66)), tex(sc, "hp_cut2", 64, 20, cut(0.32));
  tex(sc, "hp_bst0", 64, 64, burst(1)), tex(sc, "hp_bst1", 64, 64, burst(0.74)), tex(sc, "hp_bst2", 64, 64, burst(0.46));
}
// 세 겹(가장자리 · 안쪽 · 흰 가운데)을 한 덩이로: 커지며 나타나 멈춤 동안 머물고, 가늘어지며 사라진다
function stamp(sc, kind, x, y, ang, s, col, hold, flat) {
  const C = sc.add.container(Math.round(x), Math.round(y)).setDepth(41.5).setRotation(ang).setScale(s * 0.55);
  for (let i = 0; i < 3; i++) C.add(sc.add.image(0, 0, `hp_${kind}${i}`).setTint([col[0], col[1], 0xfffdf4][i]));
  sc.tweens.add({ targets: C, scaleX: s, scaleY: s, duration: 35, ease: "Quad.easeOut" });
  sc.tweens.add({ targets: C, scaleX: s * 1.2, scaleY: flat ? 0.05 : s * 0.5, alpha: 0, delay: 45 + hold * 1000, duration: 110, ease: "Quad.easeIn", onComplete: () => C.destroy() });
}

// 맞은 순간의 그림. big = 치명 · 강타 · 마지막 한 방
let frame = -1, n = 0;
export function impact(sc, T, C, mat, big, hold, magic) {
  const f = sc.game.loop.frame;
  f === frame ? n++ : ((frame = f), (n = 0));
  if (n >= 4) return; // 한 장에 넷까지 (여럿을 같이 때릴 때)
  make(sc);
  const d = C.dir < 0 ? -1 : 1, b = T.body, col = COL[mat] ?? COL.flesh, blunt = BLUNT.has(C.weaponId) || magic;
  const x = b.x - d * Math.min(6, b.w * 0.2), y = b.y - Math.min(b.h * 0.55, 30) + (Math.random() - 0.5) * 6, s = (magic ? 0.42 : big ? 1.05 : 0.7) * (magic ? 1 : tierMul(sc.player?.weapons));
  const tilt = (Math.random() * 0.5 + 0.2) * (Math.random() < 0.5 ? -1 : 1), a = (d < 0 ? Math.PI : 0) + tilt * d;
  if (blunt && FXP.play(sc, "core", `spark${FXP.near([0.34, 0.5, 0.75, 1.1], s)}`, x, y, { tint: col[0], depth: 41.5, flip: d < 0 })) return;
  if (blunt) stamp(sc, "bst", x, y, Math.random() * 6.3, s * 0.85, col, hold, !1);
  else {
    stamp(sc, "cut", x + d * 4, y, a, s, col, hold, !0);
    big && stamp(sc, "cut", x + d * 4, y, a - 1.25 * Math.sign(tilt) * d, s * 0.85, col, hold, !0);
  }
}

// 화면 당김: 크게 맞힐 때만 살짝 들어갔다 나온다
export function pull(sc, k) {
  const cam = sc.cameras.main;
  if (cam._lkZ || sc.dying) return;
  cam._lkZ = 1;
  const z = cam.zoom;
  sc.tweens.addCounter({ from: 1, to: 0, duration: 170, ease: "Cubic.easeOut", onUpdate: (t) => cam.setZoom(z * (1 + t.getValue() * k)), onComplete: () => ((cam._lkZ = 0), cam.setZoom(z)) });
}

// 내가 맞을 때
export const hurtBuzz = (big) => buzz(PUNCH.hurt[big ? 1 : 0]);

// 진동: 짧은 사이에 여럿이 겹치면 더 센 것만 (진동이 없는 폰 · 끈 폰은 조용히)
let last = 0, amp = 0;
export function buzz(ms) {
  if (!TOUCH.active || !vibOn()) return;
  const now = performance.now(), v = Array.isArray(ms) ? Math.max(...ms) : ms;
  if (now - last < PUNCH.buzzGap && v <= amp) return;
  (last = now), (amp = v);
  navigator.vibrate?.(ms);
}
