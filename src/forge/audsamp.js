// 소리 계획 1단계: 녹음 음원 재생층 (합성 엔진 audio.js 위에 얹음)
//   음원: public/snd/<묶음>/<이름>_<n>.ogg — tools/sndbuild.py가 다듬어 만들고 sndman.json에 목록을 적는다.
//   묶음(core · 구역 · 보스)은 필요할 때 불러오고, 다 불러오기 전에는 같은 이름의 합성음(audsfx.js)으로 대신 낸다.
//   소리마다: 변주 여러 개(같은 것을 연달아 쓰지 않음) · 음높이 ±흔들림 · 크기 ±2dB · 최소 간격 · 동시 발음 상한 · 우선순위
//   위치 소리: play(name, amt, {x, y}) → 듣는 자리(카메라 가운데)에서의 거리로 크기 · 좌우 · 높은음 깎기
import MAN from "./sndman.json";
import { SET } from "./settle.js";
/* global __SNDPACK__ */

const BASE = (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";
const MAXV = 32, MAXSAME = 4;
// 단발 소리 전체 크기: 음원은 −16~−27 LUFS로 맞춰 둠 → 합성 시절 믹스(음악 · 환경음)와 맞추려 −9dB (tools/sndcheck SYNTH 비교)
const ONE_K = Math.pow(10, -9 / 20);
const dbg = (db) => Math.pow(10, db / 20);

// 큰 묶음(공용 · 효과 · 보스 · 시설 = 파일 1,100개)은 한 파일로 합쳐 한 번에 받는다 (12/20 — 하나씩 받느라 들어간 뒤 한참 끊기던 것)
//   합친 파일은 vite.config.js가 만든다: [머리 길이 u32][머리 JSON: [이름, 크기] 목록][알맹이]
const PACKS = typeof __SNDPACK__ === "undefined" ? {} : __SNDPACK__;
const GOT = new Map(); // 묶음 → 받는 중인 약속
const grab = (g) => {
  GOT.has(g) || GOT.set(g, fetch(BASE + "snd/" + PACKS[g]).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))));
  return GOT.get(g);
};
// 타이틀에서 공용 소리를 미리 받아 둔다 (푸는 것은 소리를 켤 수 있게 된 뒤)
export const sndAhead = () => PACKS.core && grab("core").catch(() => {});
// 놀고 있는 동안에는 쉬엄쉬엄 (화면이 가려진 동안은 바로)
const rest = (ms) => new Promise((ok) => setTimeout(ok, SET.on ? 0 : ms));

// 낱개 파일은 동시에 2개까지 · 사이를 띄워 차례로
const WAIT = [];
let busy = 0;
const pump = () => {
  while (busy < 2 && WAIT.length) (busy++, WAIT.shift()().then(() => rest(90)).finally(() => (busy--, pump())));
};
const slot = (f) => new Promise((ok) => (WAIT.push(() => f().then(ok, ok)), pump()));
// 음원 앞의 조용한 부분 길이(초): 가장 큰 소리의 12%를 처음 넘는 곳 바로 앞 (한 번만 잰다)
const LEAD = new WeakMap();
const lead = (b) => {
  if (LEAD.has(b)) return LEAD.get(b);
  const a = b.getChannelData(0);
  let pk = 0, i = 0;
  for (const v of a) pk = Math.max(pk, Math.abs(v));
  while (i < a.length && Math.abs(a[i]) < pk * 0.12) i++;
  const s = Math.max(0, i / b.sampleRate - 0.003);
  return LEAD.set(b, s), s;
};
// 맞는 순간의 짧은 "탁" (0.07초): 폰 스피커가 잘 내는 700~3500Hz. hard = 쇠 · 돌 · 뼈 · 껍질
export function snapBuf(ctx, hard) {
  const sr = ctx.sampleRate, n = Math.floor(sr * 0.07), b = ctx.createBuffer(1, n, sr), a = b.getChannelData(0);
  let lo = 0, hi = 0, ph = 0;
  const cut = hard ? 0.42 : 0.24;
  for (let i = 0; i < n; i++) {
    const t = i / sr, w = Math.random() * 2 - 1;
    lo += (w - lo) * cut, hi += (lo - hi) * 0.06;
    ph += (Math.PI * 2 * (hard ? 1500 : 620) * (0.55 + Math.exp(-t * 60))) / sr;
    a[i] = Math.min(1, t / 0.0008) * ((lo - hi) * Math.exp(-t * 110) * 1.5 + Math.sin(ph) * Math.exp(-t * (hard ? 90 : 70)) * 0.55) * Math.min(1, (n - i) / (sr * 0.01));
  }
  return b;
}
export class Sampler {
  constructor(E) {
    this.E = E;
    this.buf = new Map(); // 파일 → AudioBuffer
    this.groups = new Map(); // 묶음 → Promise
    this.lastVar = {};
    this.lastT = {};
    this.voices = []; // { src, g, name, prio, end }
    this.L = { x: 0, y: 0, hw: 320 }; // 듣는 자리 (glue가 매 장 맞춤)
    this.loops = new Map();
    this.used = new Map(); // 묶음 → 마지막으로 쓴 시각 (환경 바탕 묶음 놓아주기)
    // 파일 → 묶음 (이어지는 소리는 처음 부를 때 그 묶음을 불러옴)
    this.fgrp = new Map();
    for (const [g, fs] of Object.entries(MAN.groups)) for (const f of fs) this.fgrp.has(f) || this.fgrp.set(f, g);
  }
  // 이 이름의 음원이 있고 다 불러왔는가
  has(name) {
    const S = MAN.sounds[name];
    return !!S && S.f.every((f) => this.buf.has(f));
  }
  known(name) {
    return !!MAN.sounds[name];
  }
  load(group) {
    if (!this.E.ctx) return Promise.resolve();
    let p = this.groups.get(group);
    if (p) return p;
    const files = MAN.groups[group] ?? [];
    this.used.set(group, this.E.ctx.currentTime);
    const each = () => Promise.all(
      files.map((f) =>
        this.buf.has(f)
          ? null
          : slot(() => fetch(BASE + "snd/" + f)
              .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
              .then((ab) => new Promise((ok, no) => this.E.ctx.decodeAudioData(ab, ok, no)))
              .then((b) => this.buf.set(f, b))
              .catch(() => {})),
      ),
    );
    p = PACKS[group] ? this.unpack(group).catch(() => each()) : each();
    this.groups.set(group, p);
    return p;
  }
  async unpack(group) {
    const ab = await grab(group), n = new DataView(ab).getUint32(0, !0), L = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n)));
    GOT.delete(group);
    let at = 4 + n, i = 0;
    const Q = L.map(([f, size]) => [f, at, (at += size)]);
    const one = async () => {
      while (i < Q.length) {
        const [f, a, b] = Q[i++];
        if (this.buf.has(f)) continue;
        await new Promise((ok, no) => this.E.ctx.decodeAudioData(ab.slice(a, b), ok, no)).then((x) => this.buf.set(f, x), () => {});
        await rest(24);
      }
    };
    await Promise.all([one(), one()]);
  }
  // 구역 묶음은 하나만 들고 있음 (이전 구역 음원은 놓아줌 — core는 늘)
  useZone(group) {
    if (this.zone === group) return;
    const old = this.zone;
    this.zone = group;
    group && MAN.groups[group] && this.load(group);
    if (old && old !== group && MAN.groups[old]) {
      const keep = new Set([...(MAN.groups.core ?? []), ...(MAN.groups[group] ?? [])]);
      for (const f of MAN.groups[old]) keep.has(f) || this.buf.delete(f);
      this.groups.delete(old);
    }
  }
  setListener(x, y, hw) {
    (this.L.x = x), (this.L.y = y), (this.L.hw = hw || 320);
  }
  // 거리 → [크기, 좌우, 높은음 컷]
  space(pos, S) {
    if (!pos || pos.x == null) return [1, 0, 0];
    const dx = pos.x - this.L.x, dy = (pos.y ?? this.L.y) - this.L.y, d = Math.hypot(dx, dy * 1.3);
    const ref = S.ref ?? 90, far = S.far ?? 760;
    if (d > far) return [0, 0, 0];
    const g = d <= ref ? 1 : Math.max(0, 1 - (d - ref) / (far - ref)) ** 1.6;
    return [g, Math.max(-0.85, Math.min(0.85, dx / (this.L.hw * 1.6))), Math.min(1, Math.max(0, (d - ref) / (far - ref)))];
  }
  // 소리 내기. 반환: true = 냈음(합성음으로 대신 낼 필요 없음)
  play(name, amt = 1, at, pos) {
    const E = this.E, ctx = E.ctx, S = MAN.sounds[name];
    if (!ctx || !S) return false;
    const ix = S.f.map((f, i) => (this.buf.has(f) ? i : -1)).filter((i) => i >= 0), bufs = ix.map((i) => this.buf.get(S.f[i]));
    // 아직 안 불러온 묶음이면 지금 부르기 시작 (이번 한 번은 합성음 · 무음)
    if (!bufs.length) return void (this.fgrp.has(S.f[0]) && this.load(this.fgrp.get(S.f[0]))), false;
    const now = ctx.currentTime;
    this.used.set(this.fgrp.get(S.f[0]), now);
    if (at == null) {
      const gap = S.gap ?? 0.03;
      if (this.lastT[name] && now - this.lastT[name] < gap) return true;
      this.lastT[name] = now;
    }
    const [dg, pan, cut] = this.space(pos, S);
    if (dg <= 0.01) return true;
    // 변주 고르기 (직전 것은 피함)
    let vi = Math.floor(E.rnd() * bufs.length);
    if (bufs.length > 1 && vi === this.lastVar[name]) vi = (vi + 1 + Math.floor(E.rnd() * (bufs.length - 1))) % bufs.length;
    this.lastVar[name] = vi;
    // 동시 발음: 같은 소리 상한 · 전체 상한 (우선순위 낮고 오래된 것부터 끊음)
    this.voices = this.voices.filter((v) => v.end > now);
    const same = this.voices.filter((v) => v.name === name);
    if (same.length >= (S.poly ?? MAXSAME)) this.kill(same[0], now);
    if (this.voices.length >= MAXV) {
      const prio = S.prio ?? 1, low = this.voices.filter((v) => v.prio <= prio).sort((a, b) => a.prio - b.prio || a.t0 - b.t0)[0];
      if (!low) return true;
      this.kill(low, now);
    }
    const t = at ?? now + 0.003;
    const src = ctx.createBufferSource();
    src.buffer = bufs[vi];
    const pj = S.pj ?? 0.04;
    src.playbackRate.value = (S.rate ?? 1) * (pos?.r ?? 1) * (1 + (E.rnd() * 2 - 1) * pj) * (amt > 1.15 ? 0.97 : 1);
    const g = ctx.createGain();
    // vg: 리미터 때문에 목표 크기에 못 미친 변주를 틀 때 채움 (tools/sndbuild.py)
    const vol = ONE_K * dbg((S.db ?? 0) + (S.vg?.[ix[vi]] ?? 0)) * dbg((E.rnd() * 2 - 1) * (S.vj ?? 1.5)) * Math.min(1.6, amt) * dg;
    g.gain.value = vol;
    let tail = g;
    src.connect(g);
    if (cut > 0.05) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 18000 * Math.pow(0.12, cut);
      g.connect(lp);
      tail = lp;
    }
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      tail.connect(p);
      tail = p;
    }
    const bus = S.bus === "amb" ? E.ambBus : S.bus === "ui" ? E.uiIn ?? E.sfxIn : E.sfxIn;
    tail.connect(bus);
    // 울림: 소리마다 정한 양 × 공간(굴이면 더)
    const vb = (S.verb ?? 0.18) * (S.bus === "ui" ? 0 : 1);
    if (vb > 0) {
      const s = ctx.createGain();
      s.gain.value = vb;
      tail.connect(s);
      s.connect(E.sfxSend);
    }
    src.start(t, pos?.quick ? lead(bufs[vi]) : 0);
    const dur = bufs[vi].duration / src.playbackRate.value;
    const v = { src, g, name, prio: S.prio ?? 1, t0: t, end: t + dur + 0.05 };
    src.onended = () => {
      try { tail.disconnect(); } catch (e) {}
    };
    this.voices.push(v);
    S.duck && E.duck(S.duck, t, Math.min(1.2, dur));
    return true;
  }
  kill(v, now) {
    try {
      v.g.gain.setTargetAtTime(0, now, 0.015);
      v.src.stop(now + 0.06);
    } catch (e) {}
    v.end = now;
  }
  // 이어지는 소리(빗소리 · 바람 · 불 · 물살): 이름별 하나, 크기를 매 장 맞출 수 있음
  loop(name, vol, pos) {
    const E = this.E, ctx = E.ctx, S = MAN.sounds[name];
    if (!ctx || !S) return;
    let L = this.loops.get(name);
    vol > 0 && this.used.set(this.fgrp.get(S.f[0]), ctx.currentTime);
    const target = vol <= 0 ? 0 : dbg((S.db ?? 0) + (S.vg?.[0] ?? 0)) * vol * (pos ? this.space(pos, S)[0] : 1);
    if (!L) {
      if (target <= 0.001) return;
      const b = this.buf.get(S.f[0]);
      if (!b) return void (this.fgrp.has(S.f[0]) && this.load(this.fgrp.get(S.f[0])));
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = b;
      src.loop = !0;
      g.gain.value = 0;
      src.connect(g);
      g.connect(S.bus === "sfx" ? E.sfxIn : E.ambBus);
      src.start(ctx.currentTime + 0.01, E.rnd() * b.duration);
      L = { src, g, v: 0 };
      this.loops.set(name, L);
    }
    if (Math.abs(L.v - target) > 0.002) {
      L.g.gain.setTargetAtTime(target, ctx.currentTime, S.fade ?? 0.4);
      L.v = target;
    }
    if (target <= 0.001) L.dying ||= ctx.currentTime + (S.fade ?? 0.4) * 5;
    else L.dying = 0;
  }
  // 엔진 tick에서: 다 줄어든 이어지는 소리를 멈춤
  tick(now) {
    for (const [k, L] of this.loops) if (L.dying && now > L.dying) {
      try { L.src.stop(); } catch (e) {}
      this.loops.delete(k);
    }
    // 환경 바탕은 32초 스테레오라 풀면 하나에 12MB쯤 → 25초 동안 안 쓴 묶음은 놓아줌 (다시 들어가면 다시 불러옴)
    if (now - (this.gcT ?? 0) < 5) return;
    this.gcT = now;
    const live = new Set([...this.loops.keys()].map((k) => this.fgrp.get(MAN.sounds[k]?.f[0])));
    for (const g of [...this.groups.keys()]) {
      if (!/^amb_/.test(g) || live.has(g) || now - (this.used.get(g) ?? now) < 25) continue;
      for (const f of MAN.groups[g] ?? []) this.fgrp.get(f) === g && this.buf.delete(f);
      this.groups.delete(g);
      this.used.delete(g);
    }
  }

}
export const SND_MAN = MAN;
