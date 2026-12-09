// 소리 계획 8단계: 녹음 음악 — 갈래(audmusic styleKey)마다 곡 여러 개, 스트리밍(<audio>)으로 틀고 두 줄을 교차 페이드해 잇는다
//   곡 전체를 풀어 두면 한 곡에 50MB 가까이 들어서, 디코딩해 두지 않고 흘려 듣는다.
//   곡이 끝나기 XF초 전에 같은 갈래의 다음 곡(없으면 같은 곡 처음)을 겹쳐 틀며 넘긴다 → 이음매 · 끊김 없음
//   tools/sndmusic.py가 public/snd/mus/<갈래>_<n>.ogg와 sndmus.json({ styles: {갈래: [파일]}, tracks: {파일: {dur, db}} })을 만든다
import MUS from "./sndmus.json";

const BASE = (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";
const XF = 4; // 곡 사이 교차 페이드(초)
// 녹음 음악 전체 크기: 곡은 모두 −16 LUFS로 맞춰 두었고, 합성 음악과 같은 귀 크기가 되도록 (tools/_sndmus.mjs로 K-가중 비교)
const MUS_K = 1;
// 갈래마다 더하는 크기(dB): 합성 음악처럼 싸움 · 행군 갈래는 크게, 초원 · 거점은 조금 작게
const STYLE_DB = { meadow: -2, folk: -1, forest: -1, snow: -1, sky: -1, hub: -2, result: -1, march: 3, storm: 3, epic: 3, boss: 6 };
// 등전력 페이드 곡선 (두 곡이 겹치는 동안 합친 크기가 꺼지지 않게)
const CURVE = (up, n = 64) => Float32Array.from({ length: n }, (_, i) => (up ? Math.sin : Math.cos)(((i / (n - 1)) * Math.PI) / 2));
const UP = CURVE(1), DOWN = CURVE(0);
// 각 줄은 들어오는 이득(gi)과 나가는 이득(g)을 따로 두어 곡선이 서로 겹치지 않는다 (곡선은 이득마다 한 번씩만)
const curve = (p, now, from, to, len) => {
  p.setValueAtTime(from, now);
  p.setValueCurveAtTime((to > from ? UP : DOWN).map((v) => Math.min(from, to) + Math.abs(to - from) * v), now, Math.max(0.05, len));
};

export class MusicRec {
  constructor(E) {
    this.E = E;
    this.style = null;
    this.lines = []; // { el, src, g, f, t0, dying }
    this.next = {}; // 갈래 → 다음에 틀 곡 번호 (돌아가며)
    this.on = !1;
  }
  has(style) {
    return !!MUS.styles?.[style]?.length;
  }
  pickFile(style) {
    const L = MUS.styles[style];
    const i = (this.next[style] ?? Math.floor(Math.random() * L.length)) % L.length;
    this.next[style] = i + 1;
    return L[i];
  }
  line(f, fadeIn, at = 0) {
    const E = this.E, ctx = E.ctx;
    const el = new Audio();
    el.preload = "auto";
    el.src = BASE + "snd/" + f;
    const src = ctx.createMediaElementSource(el), gi = ctx.createGain(), g = ctx.createGain();
    src.connect(gi);
    gi.connect(g);
    g.connect(E.duckG);
    const db = MUS.tracks?.[f]?.db ?? 0;
    const vol = MUS_K * Math.pow(10, (db + (STYLE_DB[this.style] ?? 0)) / 20);
    gi.gain.value = 0;
    g.gain.value = vol;
    at > 0 && (el.currentTime = at);
    const L = { el, src, gi, g, f, vol, dur: MUS.tracks?.[f]?.dur ?? 0, dying: 0, handed: !1 };
    // 받아 오는 동안 기다렸다가 실제로 소리가 나기 시작할 때 페이드를 건다
    el.addEventListener("playing", () => L.dying || curve(gi.gain, ctx.currentTime, 0, 1, fadeIn), { once: !0 });
    el.play().catch(() => {});
    this.lines.push(L);
    return L;
  }
  fadeOut(L, len) {
    if (L.dying) return;
    const now = this.E.ctx.currentTime;
    curve(L.g.gain, now, L.vol, 0, len);
    L.dying = now + len + 0.1;
  }
  // 갈래 틀기 (같은 갈래면 그대로 · 보스는 빨리 넘김)
  play(style, quick) {
    if (!this.E.ctx || !this.has(style)) return !1;
    this.on = !0;
    if (this.style === style && this.lines.some((L) => !L.dying)) return !0;
    this.style = style;
    for (const L of this.lines) this.fadeOut(L, quick ? 0.6 : 2.5);
    this.line(this.pickFile(style), quick ? 0.15 : 2.5);
    return !0;
  }
  stop(len = 1.5) {
    this.on = !1;
    this.style = null;
    for (const L of this.lines) this.fadeOut(L, len);
  }
  // 엔진 tick에서: 끝나 가는 곡 넘기기 · 다 줄어든 줄 정리
  tick(now) {
    for (const L of this.lines) {
      if (L.dying || L.handed) continue;
      const d = L.dur || L.el.duration;
      if (d && isFinite(d) && L.el.currentTime > d - XF) {
        L.handed = !0;
        this.style && this.line(this.pickFile(this.style), XF);
        this.fadeOut(L, XF);
      }
    }
    this.lines = this.lines.filter((L) => {
      if (!L.dying || now < L.dying) return !0;
      try { L.el.pause(); L.src.disconnect(); L.gi.disconnect(); L.g.disconnect(); L.el.removeAttribute("src"); L.el.load(); } catch (e) {}
      return !1;
    });
  }
}
