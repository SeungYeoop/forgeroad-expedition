// 긴박감 연출 (품질 계획 ③ 3-3 / 4-6, 2026-12-05)
//   발견: 적이 나를 알아본 순간(종마다 고유 동작은 두뇌의 M.seen) 음악에 전투 북이 들어온다. 마지막 적과 떨어지고 4초 뒤 빠진다
//   체력 30% 이하: 화면 가장자리가 천천히 어두워짐(가운데 70%는 그대로) · 심장 소리 70→110회/분 · 다른 소리 15% 낮춤. 창을 열면 장면이 멈춰 같이 멈춘다
//   마지막 한 마리 마지막 타: 0.12초 느려짐 · 카메라 2% 다가감. 글 없음
import { gainN, filt } from "./audcore.js";

const S = (sc) => (sc.__ten ??= { fight: 0, lastFoeT: -99, drumAt: 0, beat: 0, heartAt: 0, low: 0, vig: null, k: 0 });
const live = (o) => o && !o.dead && !o.removed;

// ── 소리: 낮은 전투 북 (음악 버스로) · 심장 (효과음 버스 앞, 낮추지 않는 쪽) ──
function drum(E, t, amt, low = 1) {
  const c = E.ctx, o = c.createOscillator(), g = gainN(c, 0), lp = filt(c, "lowpass", 900, 0.8);
  o.type = "sine";
  o.frequency.setValueAtTime(low ? 92 : 140, t);
  o.frequency.exponentialRampToValueAtTime(low ? 46 : 70, t + 0.18);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.55 * amt, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
  o.connect(g), g.connect(lp), lp.connect(E.musicIn);
  o.start(t), o.stop(t + 0.5);
  // 가죽 소리: 짧은 잡음
  const n = E.noiseSrc(t, t + 0.08), ng = gainN(c, 0), bp = filt(c, "bandpass", low ? 380 : 620, 1.2);
  ng.gain.setValueAtTime(0.18 * amt, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
  n.connect(bp), bp.connect(ng), ng.connect(E.musicIn);
}
function heart(E, t, amt) {
  const c = E.ctx;
  for (const [dt, a, f] of [[0, 1, 58], [0.16, 0.7, 50]]) {
    const o = c.createOscillator(), g = gainN(c, 0), lp = filt(c, "lowpass", 160, 0.7);
    o.type = "sine";
    o.frequency.setValueAtTime(f, t + dt);
    o.frequency.exponentialRampToValueAtTime(f * 0.7, t + dt + 0.12);
    g.gain.setValueAtTime(0, t + dt);
    g.gain.linearRampToValueAtTime(0.9 * a * amt * E.sfxVol, t + dt + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.2);
    o.connect(g), g.connect(lp), lp.connect(E.master);
    o.start(t + dt), o.stop(t + dt + 0.25);
  }
}
// 다른 소리 낮춤 (1 = 그대로)
function dim(E, k) {
  if (!E.ctx || E.__tenDim === k) return;
  E.__tenDim = k;
  const t = E.ctx.currentTime;
  E.sfxIn.gain.setTargetAtTime(k, t, 0.4);
  E.musicIn.gain.setTargetAtTime(k, t, 0.4);
}

// ── 가장자리 어둠: 가운데 70% 타원은 비우고 바깥으로 갈수록 짙게 (한 번 그려 둔 그림) ──
function vigTex(sc) {
  const key = "__vignette";
  if (sc.textures.exists(key)) return key;
  const W = 320, H = 180, cv = document.createElement("canvas");
  cv.width = W, cv.height = H;
  const x = cv.getContext("2d"), img = x.createImageData(W, H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const u = (i + 0.5) / W - 0.5, v = (j + 0.5) / H - 0.5, r = Math.hypot(u / 0.5, v / 0.5);
      const a = Math.max(0, Math.min(1, (r - 0.7) / 0.55));
      const k = (j * W + i) * 4;
      img.data[k] = 6, img.data[k + 1] = 2, img.data[k + 2] = 4, img.data[k + 3] = Math.round(255 * a * a * (3 - 2 * a) * 0.85);
    }
  x.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, cv);
  return key;
}

export function update(sc, dt, R) {
  const T = S(sc), p = sc.player, E = R?.sound;
  if (!p) return;
  const now = sc.run?.time ?? 0;
  // 싸움 중 = 나를 알아본 적이 가까이 살아 있다
  const fighting = !p.dead && sc.enemies.some((e) => live(e) && e.aggro && e.def?.foe && Math.abs(e.cx - p.cx) < 520) || (sc.boss && live(sc.boss));
  fighting && (T.lastFoeT = now);
  const want = fighting || now - T.lastFoeT < 4 ? 1 : 0;
  T.fight += (want - T.fight) * Math.min(1, dt * (want ? 2.5 : 0.6));
  // 체력 30% 이하: 0 → 1 (0%에서 1)
  const hp = p.dead ? 0 : p.hp / p.maxHp, lowT = hp < 0.3 ? 1 - hp / 0.3 : 0, lowOn = hp < 0.3 && !p.dead ? 1 : 0;
  T.low += ((lowOn ? 0.35 + 0.65 * lowT : 0) - T.low) * Math.min(1, dt * 1.2);
  // 가장자리 어둠 (카메라가 보는 곳을 꼭 덮는다)
  if (T.low > 0.01) {
    const cam = sc.cameras.main;
    if (!T.vig || !T.vig.active) T.vig = sc.add.image(0, 0, vigTex(sc)).setOrigin(0).setScrollFactor(0).setDepth(29);
    T.vig.setVisible(!0).setDisplaySize(cam.width, cam.height).setAlpha(Math.min(1, T.low));
  } else T.vig?.active && T.vig.setVisible(!1);
  if (!E?.ctx) return;
  const ac = E.ctx.currentTime;
  // 전투 북: 곡 박자에 맞춰 두 박에 한 번 낮게, 넷째 박에 높게
  // 녹음 음악일 때는 박자를 모르니 전투 북을 치지 않는다 (곡과 어긋남)
  if (T.fight > 0.05 && !E.mrec?.on) {
    const bpm = E.track?.tempo ?? 90, sp = 60 / bpm;
    if (T.drumAt < ac) T.drumAt = ac + 0.05;
    while (T.drumAt < ac + 0.12) {
      const b = T.beat++ % 4;
      (b === 0 || b === 2) && drum(E, T.drumAt, T.fight * (b ? 0.7 : 1), 1);
      b === 3 && drum(E, T.drumAt + sp * 0.5, T.fight * 0.45, 0);
      T.drumAt += sp;
    }
  } else T.beat = 0;
  // 심장: 70 → 110회/분
  if (lowOn) {
    if (T.heartAt < ac) T.heartAt = ac + 0.05;
    while (T.heartAt < ac + 0.12) heart(E, T.heartAt, 0.6 + 0.4 * lowT), (T.heartAt += 60 / (70 + 40 * lowT));
  }
  dim(E, lowOn ? 0.85 : 1);
}

// 적이 죽음: 근처에 나를 노리는 적이 더 없으면 마지막 타 (0.12초 느려짐 · 카메라 2% 다가감)
export function onFoeDie(sc, e) {
  const p = sc.player;
  if (!p || p.dead || sc.dying || !e.aggro) return;
  if (sc.enemies.some((o) => o !== e && live(o) && o.def?.foe && (o.aggro || Math.abs(o.cx - p.cx) < 300)) || (sc.boss && live(sc.boss))) return;
  const T = S(sc), cam = sc.cameras.main;
  if (T.k) return;
  T.k = 1;
  const z0 = cam.zoom, ts = sc.timeScale ?? 1;
  sc.timeScale = Math.min(ts, 0.3);
  cam.setZoom(z0 * 1.02);
  setTimeout(() => {
    !sc.dying && sc.timeScale === Math.min(ts, 0.3) && (sc.timeScale = ts);
    sc.tweens.add({ targets: cam, zoom: z0, duration: 380, ease: "Sine.easeOut", onComplete: () => (T.k = 0) });
  }, 120);
}
