// 지역 배경 그리기 (워커 · 칠하기)
import { RUSH, onCalm } from "../../forge/rush.js";
import { hasScape, keepScape } from "../../forge/scape.js";
import { bgKey, bgMsg, bgPaintable } from "../../forge/bgmsg.js";
import { bakedImage, bakedUrl, slice } from "../../forge/baked.js";
import * as FG from "../../forge/glue.js";
import { FRBG } from "../../forge/bg.js";
import * as PAINT from "../../forge/bgpaint.js";
import * as BGN from "../../forge/bgnew.js";
import { PixelCanvas, addTex, mixColor, shade } from "../pixel.js";
import { Rng, hash2 } from "../rng.js";
import { themeOf } from "../data/progress.js";

const BG_W = 640,
  BG_H = 360;

function waveFn(A, S, T) {
  const C = new Rng(A),
    E = T.map(() => C.range(0, Math.PI * 2));
  return (R) => {
    let h = S;
    return (
      T.forEach((m, t) => {
        h += m * Math.sin((2 * Math.PI * (t + 1) * R) / BG_W + E[t]);
      }),
      h
    );
  };
}

function fillBelow(A, S, T, C) {
  for (let E = 0; E < BG_W; E++) {
    const R = Math.round(S(E));
    (A.rect(E, R, 1, BG_H - R, T), C !== void 0 && A.px(E, R, C));
  }
}

function wrapX(A, S, T = 80) {
  (A(S), S < T && A(S + BG_W), S > BG_W - T && A(S - BG_W));
}

function paintSky(A, S) {
  if (S.pal?.sky) return void BGN.paintSky3d(A, S.pal, BG_W, BG_H);
  const [T, C] = S.pal.sky;
  for (let E = 0; E < BG_H; E++) {
    const R = Math.min(1, E / (BG_H * 0.85)),
      h = mixColor(T, C, R);
    A.rect(0, E, BG_W, 1, h);
  }
}

function drawTree(A, S, T, C, E, R) {
  if (R === "pine") {
    A.rect(S - 1, T - C * 0.25, 3, C * 0.25, shade(E, -0.2));
    for (let h = 0; h < 4; h++) {
      const m = C * 0.32 * (1 - h * 0.2),
        t = T - C * 0.2 - h * C * 0.2;
      A.poly(
        [
          [S - m, t],
          [S, t - C * 0.32],
          [S + m, t],
        ],
        E,
      );
    }
  } else
    R === "dead"
      ? (A.thickLine(S, T, S, T - C, 3, E),
        A.thickLine(S, T - C * 0.6, S - C * 0.3, T - C * 0.85, 2, E),
        A.thickLine(S, T - C * 0.7, S + C * 0.25, T - C, 2, E))
      : (A.rect(S - 2, T - C * 0.5, 4, C * 0.5, shade(E, -0.25)),
        A.circle(S, T - C * 0.65, C * 0.32, E),
        A.circle(S - C * 0.2, T - C * 0.5, C * 0.22, E),
        A.circle(S + C * 0.22, T - C * 0.52, C * 0.24, E));
}

export const BGX = 240, BGUP = 110;

export function paintBg(A, S) {
  const T = new PixelCanvas(BG_W, BG_H),
    C = themeOf(A),
    E = A.pal,
    R = hash2(C.length * 977 + S, A.id.length + S * 31),
    h = new Rng(R),
    m = S === 0 ? E.far : S === 1 ? E.mid : E.near,
    t = shade(m, 0.15);
  const pid = A.zbg ?? A.look ?? A.bgId ?? A.id;
  if (PAINT.paintable(pid) || PAINT.paintable(A.src)) {
    const T2 = new PixelCanvas(BG_W, BG_H + BGX);
    return (BGN.paintLayer3d(T2, S, E, h, BGN.THEME[pid] ? pid : BGN.THEME[A.src] ? A.src : pid), T2);
  }
  const frb = FRBG[A.bgId ?? A.id];
  if (frb) return (frb(T, S, m, t, E, h, R, { Jt: waveFn, jt: fillBelow, It: wrapX, di: drawTree, st: shade, Ke: mixColor }), T);
  switch (C) {
    case "plains": {
      if (S === 0) {
        fillBelow(T, waveFn(R, 210, [18, 26, 10, 6]), m, t);
        for (let a = 0; a < BG_W; a++) {
          const v = waveFn(R, 210, [18, 26, 10, 6])(a);
          v < 196 && T.px(a, Math.round(v), 15792383);
        }
        for (let a = 0; a < 5; a++) {
          const v = h.int(0, BG_W),
            o = h.int(40, 120);
          wrapX((n) => {
            (T.ellipse(n, o, 26, 7, 16777215, 200), T.ellipse(n + 14, o - 5, 16, 7, 16777215, 220));
          }, v);
        }
      } else if (S === 1) {
        const a = waveFn(R, 260, [12, 8, 5]);
        fillBelow(T, a, m, t);
        for (let v = 0; v < 4; v++) {
          const o = h.int(0, BG_W),
            n = h.int(0, 2);
          wrapX((i) => {
            const e = a(o) - 2,
              r = shade(m, -0.15);
            (T.rect(i, e - 34, 7, 34, r),
              T.rect(i - 1, e - 36, 9, 3, r),
              T.rect(i + 30, e - 22 + n * 4, 7, 22 - n * 4, r));
            for (let l = 0; l <= 12; l++) {
              const s = l / 12;
              if (s > 0.55 + n * 0.15) break;
              T.rect(i + 3 + s * 30, e - 34 - Math.sin(s * Math.PI) * 12, 4, 4, r);
            }
            (T.rect(i + 12, e - 4, 6, 4, r), T.rect(i + 40, e - 3, 4, 3, r));
          }, o);
        }
      } else {
        const a = waveFn(R, 300, [10, 6, 4]);
        fillBelow(T, a, m, t);
        for (let v = 0; v < 9; v++) {
          const o = h.int(0, BG_W);
          wrapX((n) => drawTree(T, n, a(o) + 2, h.int(26, 40), shade(m, -0.1), "round"), o);
        }
      }
      break;
    }
    case "forest": {
      if (S === 0) {
        for (let a = 0; a < 26; a++) {
          const v = h.int(0, BG_W);
          wrapX((o) => drawTree(T, o, 300, h.int(110, 170), m, "pine"), v);
        }
        for (let a = 0; a < 6; a++) {
          const v = h.int(0, BG_W);
          for (let o = 0; o < 260; o += 2) T.px(v + o * 0.3, o, E.fog, 25);
        }
      } else if (S === 1) {
        for (let a = 0; a < 12; a++) {
          const v = h.int(0, BG_W),
            o = h.int(8, 14);
          wrapX((n) => {
            (T.rect(n, 0, o, BG_H, m), T.rect(n, 0, 2, BG_H, t));
          }, v);
        }
        fillBelow(T, waveFn(R, 290, [8, 6]), m);
      } else {
        for (let a = 0; a < 5; a++) {
          const v = h.int(0, BG_W),
            o = h.int(18, 28);
          wrapX((n) => {
            (T.rect(n, 0, o, BG_H, m), T.rect(n + o - 2, 0, 2, BG_H, t), T.ellipse(n + o / 2, 330, o, 8, m));
          }, v);
        }
        for (let a = 0; a < 14; a++) {
          const v = h.int(0, BG_W),
            o = h.int(30, 110);
          wrapX((n) => {
            for (let i = 0; i < o; i++) T.px(n + Math.sin(i * 0.15) * 2, i, shade(E.top, -0.4));
          }, v);
        }
      }
      break;
    }
    case "cave": {
      if (S === 0) {
        fillBelow(T, waveFn(R, 250, [20, 12, 8]), m, t);
        for (let a = 0; a < 18; a++) {
          const v = h.int(0, BG_W),
            o = h.int(30, 100),
            n = h.int(6, 16);
          wrapX(
            (i) =>
              T.poly(
                [
                  [i - n, 0],
                  [i, o],
                  [i + n, 0],
                ],
                m,
              ),
            v,
          );
        }
        for (let a = 0; a < 30; a++) T.px(h.int(0, BG_W), h.int(40, 240), E.accent, 120);
      } else if (S === 1) {
        for (let a = 0; a < 10; a++) {
          const v = h.int(0, BG_W),
            o = h.int(40, 140),
            n = h.int(8, 18);
          wrapX((i) => {
            (T.poly(
              [
                [i - n, 0],
                [i, o],
                [i + n, 0],
              ],
              m,
            ),
              T.poly(
                [
                  [i - n, BG_H],
                  [i, BG_H - o * 0.8],
                  [i + n, BG_H],
                ],
                m,
              ));
          }, v);
        }
        for (let a = 0; a < 8; a++) {
          const v = h.int(0, BG_W),
            o = h.int(200, 300);
          wrapX((n) => {
            (T.poly(
              [
                [n - 3, o],
                [n, o - 10],
                [n + 3, o],
              ],
              E.accent,
              200,
            ),
              T.px(n, o - 6, 16777215));
          }, v);
        }
      } else {
        fillBelow(T, waveFn(R, 320, [10, 8, 4]), m, t);
        for (let a = 0; a < 12; a++) {
          const v = h.int(0, BG_W),
            o = h.int(20, 60),
            n = h.int(5, 10);
          wrapX(
            (i) =>
              T.poly(
                [
                  [i - n, 0],
                  [i, o],
                  [i + n, 0],
                ],
                m,
              ),
            v,
          );
        }
      }
      break;
    }
    case "desert": {
      if (S === 0) {
        (T.circle(470, 110, 28, 16773312, 230), T.circle(470, 110, 22, 16777215, 120));
        const a = waveFn(R, 240, [10, 14, 4]);
        fillBelow(T, a, m, t);
        for (const [v, o] of [
          [120, 50],
          [180, 34],
          [400, 40],
        ])
          wrapX((n) => {
            const i = a(v) + 4;
            (T.poly(
              [
                [n - o, i],
                [n, i - o * 0.9],
                [n + o, i],
              ],
              shade(m, -0.08),
            ),
              T.poly(
                [
                  [n, i - o * 0.9],
                  [n + o, i],
                  [n + o * 0.4, i],
                ],
                shade(m, -0.18),
              ));
          }, v);
      } else if (S === 1) fillBelow(T, waveFn(R, 270, [14, 10, 6]), m, t);
      else {
        const a = waveFn(R, 310, [8, 6, 3]);
        fillBelow(T, a, m, t);
        for (let v = 0; v < 6; v++) {
          const o = h.int(0, BG_W);
          wrapX((n) => {
            const i = a(o) + 2;
            (T.rect(n, i - 28, 4, 28, shade(m, -0.15)),
              T.rect(n - 6, i - 20, 6, 3, shade(m, -0.15)),
              T.rect(n - 6, i - 26, 3, 8, shade(m, -0.15)),
              T.rect(n + 4, i - 16, 6, 3, shade(m, -0.15)),
              T.rect(n + 7, i - 22, 3, 8, shade(m, -0.15)));
          }, o);
        }
        for (let v = 0; v < 3; v++) {
          const o = h.int(0, BG_W);
          wrapX((n) => {
            const i = a(o) + 2;
            (T.rect(n, i - 46, 10, 46, shade(m, -0.05)), T.rect(n - 3, i - 50, 16, 5, shade(m, -0.05)));
          }, o);
        }
      }
      break;
    }
    case "snow": {
      if (S === 0) {
        const a = waveFn(R, 200, [30, 22, 10, 6]);
        fillBelow(T, a, m, t);
        for (let v = 0; v < BG_W; v++) {
          const o = Math.round(a(v));
          T.rect(v, o, 1, o < 190 ? (190 - o) * 0.55 + 3 : 2, 16054527);
        }
      } else if (S === 1) {
        const a = waveFn(R, 270, [10, 6]);
        fillBelow(T, a, m, t);
        for (let v = 0; v < 22; v++) {
          const o = h.int(0, BG_W);
          wrapX((n) => {
            const i = a(o) + 3;
            (drawTree(T, n, i, h.int(36, 60), shade(m, -0.15), "pine"), T.px(n, i - 40, 16777215));
          }, o);
        }
      } else {
        const a = waveFn(R, 315, [8, 5, 3]);
        fillBelow(T, a, 15266040, 16777215);
        for (let v = 0; v < 6; v++) {
          const o = h.int(0, BG_W);
          wrapX((n) => drawTree(T, n, a(o) + 3, h.int(40, 60), m, "pine"), o);
        }
      }
      break;
    }
    case "fortress": {
      if (S === 0) {
        fillBelow(T, waveFn(R, 270, [10, 6]), m, t);
        for (let a = 0; a < 6; a++) {
          const v = h.int(0, BG_W),
            o = h.int(90, 150),
            n = h.int(18, 30);
          wrapX((i) => {
            T.rect(i, 270 - o, n, o, m);
            for (let e = 0; e < n; e += 6) T.rect(i + e, 266 - o, 4, 4, m);
            T.rect(i + n / 2 - 2, 290 - o, 3, 6, E.accent);
          }, v);
        }
        for (let a = 0; a < 40; a++) T.px(h.int(0, BG_W), h.int(80, 260), E.accent, 120);
      } else if (S === 1) {
        T.rect(0, 240, BG_W, BG_H - 240, m);
        for (let a = 0; a < BG_W; a += 16) T.rect(a, 232, 10, 8, m);
        for (let a = 0; a < 5; a++) {
          const v = h.int(0, BG_W);
          wrapX((o) => {
            (T.rect(o, 180, 2, 60, 3811874),
              T.poly(
                [
                  [o + 2, 182],
                  [o + 20, 186],
                  [o + 18, 210],
                  [o + 2, 206],
                ],
                10103330,
              ),
              T.circle(o + 10, 196, 3, 14200896));
          }, v);
        }
      } else {
        const a = waveFn(R, 320, [6, 4]);
        fillBelow(T, a, m, t);
        for (let v = 0; v < 14; v++) {
          const o = h.int(0, BG_W);
          wrapX((n) => {
            const i = a(o);
            (T.thickLine(n, i + 4, n + 8, i - 24, 3, 3811874), T.px(n + 8, i - 25, 14209216));
          }, o);
        }
      }
      break;
    }
    case "abyss": {
      if (S === 0) {
        for (let o = 0; o < 80; o++) T.px(h.int(0, BG_W), h.int(0, 250), 16777215, h.int(80, 220));
        const a = 320,
          v = 100;
        (T.ellipse(a, v, 70, 10, E.accent, 60), T.ellipse(a, v, 40, 5, 16765183, 90));
        for (let o = 0; o < 6; o++) {
          const n = h.int(0, BG_W),
            i = h.int(140, 220),
            e = h.int(18, 36);
          wrapX((r) => {
            (T.ellipse(r, i, e, 5, m),
              T.poly(
                [
                  [r - e, i],
                  [r, i + e * 0.8],
                  [r + e, i],
                ],
                m,
              ));
          }, n);
        }
      } else if (S === 1)
        for (let a = 0; a < 9; a++) {
          const v = h.int(0, BG_W),
            o = h.int(80, 180);
          wrapX((n) => {
            for (let i = 0; i < o; i++) {
              const e = 6 * (1 - i / o) + 1;
              T.rect(n + Math.sin(i * 0.05 + a) * 8 - e, BG_H - i, e * 2, 1, m);
            }
          }, v);
        }
      else {
        fillBelow(T, waveFn(R, 320, [10, 6, 4]), m, t);
        for (let a = 0; a < 10; a++) {
          const v = h.int(0, BG_W),
            o = h.int(40, 90);
          wrapX((n) => {
            for (let i = 0; i < o; i++) T.rect(n + Math.sin(i * 0.1 + a) * 5, 330 - i, 2 + (o - i) * 0.04, 1, m);
          }, v);
        }
      }
      break;
    }
    case "kingdom":
    default: {
      if (S === 0) {
        (T.circle(140, 80, 18, 15790335, 230), T.circle(146, 76, 15, mixColor(E.sky[0], E.sky[1], 0.2), 255));
        for (let v = 0; v < 60; v++) T.px(h.int(0, BG_W), h.int(0, 200), 16777215, h.int(60, 200));
        const a = 270;
        T.rect(0, a, BG_W, BG_H - a, m);
        for (const [v, o, n] of [
          [80, 40, 90],
          [200, 70, 150],
          [330, 34, 80],
          [460, 56, 120],
          [560, 30, 70],
        ])
          wrapX(
            (i) => {
              (T.rect(i, a - n, o, n, m),
                T.ellipse(i + o / 2, a - n, o / 2, o / 2.4, m),
                T.rect(i + o / 2 - 1, a - n - o / 2 - 12, 2, 12, m));
              for (let e = 0; e < 3; e++) T.rect(i + 6 + e * (o / 3), a - n + 20, 3, 6, E.accent, 160);
            },
            v,
            100,
          );
      } else if (S === 1) {
        T.rect(0, 290, BG_W, BG_H - 290, m);
        for (let v = 0; v < 5; v++) {
          const o = h.int(0, BG_W);
          wrapX(
            (n) => {
              (T.rect(n, 210, 8, 80, m), T.rect(n + 40, 210, 8, 80, m));
              for (let i = 0; i <= 20; i++) {
                const e = i / 20;
                T.rect(n + 4 + e * 40, 210 - Math.sin(e * Math.PI) * 18, 3, 6, m);
              }
            },
            o,
            100,
          );
        }
        for (let v = 0; v < 3; v++) {
          const o = h.int(0, BG_W),
            n = h.int(80, 150);
          wrapX((i) => {
            (T.ellipse(i, n, 28, 6, m),
              T.poly(
                [
                  [i - 26, n],
                  [i, n + 26],
                  [i + 26, n],
                ],
                m,
              ));
          }, o);
        }
      } else {
        const a = waveFn(R, 322, [6, 4]);
        fillBelow(T, a, m, t);
        for (let v = 0; v < 6; v++) {
          const o = h.int(0, BG_W);
          wrapX((n) => {
            const i = a(o);
            (T.rect(n, i - 50, 10, 50, m), T.rect(n - 3, i - 54, 16, 5, m), T.rect(n - 3, i - 4, 16, 4, m));
          }, o);
        }
      }
      break;
    }
  }
  return T;
}

// 지역 배경을 별도 스레드에서 그린다 (12/19: 세 겹 + 구역 색을 입힌 다섯 겹까지 전부 — 화면이 멈추지 않게)
//   한 구역 = 한 일. 줄을 이쪽에서 쥐고, 지금 들어가는 구역(급함)이 맨 앞
let BGW = null;
const BG_JOBS = new Map(), BG_Q = [];

const BG_CORES = (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 2;
function bgWorkers() {
  if (BGW !== null) return BGW;
  try {
    BGW = Array.from({ length: BG_CORES >= 6 ? 2 : 1 }, bgAdd);
    onCalm(bgPump);
  } catch {
    BGW = !1;
  }
  return BGW;
}
function bgAdd() {
  const s = { w: new Worker(new URL("../../forge/bgworker.js", import.meta.url), { type: "module" }), job: null };
  s.w.onmessage = (ev) => {
    const J = s.job, d = ev.data;
    if (!J) return;
    if (d.raw) return void J.raw(d);
    (s.job = null), J.end(d), bgPump();
  };
  s.w.onerror = () => {
    const J = s.job;
    (s.job = null), (BGW = !1);
    J?.end({ error: "worker" });
    for (const q of BG_Q.splice(0)) q.end({ error: "worker" });
  };
  return s;
}
function bgPump() {
  // 지금 들어가는 구역이 미리 그리기에 막혀 있으면 스레드를 하나 더 (한 번만)
  if (BGW && BG_CORES >= 4 && BGW.length < 3 && BG_Q[0]?.hot && BGW.every((s) => s.job)) try { BGW.push(bgAdd()); } catch (e) {}
  for (const s of BGW || []) if (!s.job && BG_Q.length && (BG_Q[0].hot || (!RUSH.on && !BGW.some((q) => q.job)))) (s.job = BG_Q.shift()), s.w.postMessage(s.job.msg);
}

// 준비되면 풀리는 약속 (실패해도 풀린다 — 그때는 쓰는 자리에서 그린다)
export function AiAsync(A, S, urgent) {
  const T = `bg_${S.id}`, able = bgPaintable(S), msg = able && bgMsg(S), file = able && bakedUrl("bg", bgKey(msg));
  if (!able || (!file && !bgWorkers())) return urgent || bakeBg(A, S), Promise.resolve();
  const scape = !S.zone?.arena;
  if (A.textures.exists(T + "_sky") && (!scape || hasScape(A, S.id))) return Promise.resolve();
  const old = BG_JOBS.get(T);
  if (old) {
    const i = BG_Q.indexOf(old);
    urgent && (old.hot = 1);
    urgent && i >= 0 && ((old.hot = 1), i > 0 && BG_Q.unshift(BG_Q.splice(i, 1)[0]), bgPump());
    return old.p;
  }
  const J = { msg: { ...msg, key: T } };
  let rawDone = Promise.resolve(), ok;
  J.p = new Promise((r) => (ok = r));
  const put = (key, buf, w, h) => {
    if (!A.sys?.textures || A.textures.exists(key)) return;
    const C = new PixelCanvas(w, h);
    C.buf.set(buf);
    addTex(A, key, C);
  };
  // 한 장면에 한 장씩, 하늘을 마지막에 (하늘이 있으면 준비 끝으로 본다)
  J.raw = (d) => {
    rawDone = new Promise((r) => {
      const L = [0, 1, 2].map((l) => () => put(`${T}_${l}`, d.raw[l], J.msg.w, J.msg.h)).concat(() => put(T + "_sky", d.sky, J.msg.w, J.msg.sh));
      // 미리 만드는 것은 띄엄띄엄 올린다 (12/20)
      const step = () => { const f = L.shift(); f ? (f(), setTimeout(step, J.hot ? 30 : 180)) : r(); };
      step();
    });
  };
  J.end = (d) => {
    d.error && console.warn("bg worker", d.error);
    d.scape && keepScape(S.id, d.scape);
    rawDone.then(() => (BG_JOBS.delete(T), ok()));
  };
  BG_JOBS.set(T, J);
  urgent && (J.hot = 1);
  const bake = () => {
    if (!bgWorkers()) return bakeBg(A, S), J.end({});
    J.hot ? BG_Q.unshift(J) : BG_Q.push(J);
    bgPump();
  };
  file ? bgFile(A, T, S.id, msg, J).then((y) => (y ? (BG_JOBS.delete(T), ok()) : bake())) : bake();
  return J.p;
}

// 미리 구운 배경 (12/20 · tools/bake.mjs): 위에서부터 하늘 · 세 겹 · 색 입힌 세 겹 · 먼 겹 · 가까운 겹을 잘라 한 장면에 한 장씩
async function bgFile(A, T, id, { w, h, sh, m }, J) {
  if (!J.hot) await calm();
  const im = await bakedImage("bg", bgKey(J.msg), !!J.hot), n = m ? 8 : 3;
  if (!im || im.width !== w || im.height !== sh + h * n) return !1;
  const tex = (key, y, hh) => A.sys?.textures && !A.textures.exists(key) && A.textures.addCanvas(key, slice(im, y, w, hh)), gap = () => new Promise((r) => setTimeout(r, J.hot ? 16 : 160));
  if (m) {
    const L = [];
    for (let k = 3; k < 8; k++) L.push(slice(im, sh + h * k, w, h)), await gap();
    keepScape(id, { g: L.slice(0, 3), far: L[3], near: L[4] });
  }
  for (let k = 0; k < 3; k++) tex(`${T}_${k}`, sh + h * k, h), await gap();
  tex(T + "_sky", 0, sh);
  im.close?.();
  return !0;
}
const calm = () => new Promise((r) => { const see = () => (RUSH.on ? setTimeout(see, 200) : r()); see(); });

FG.HOOKS.bg = AiAsync;

export function bakeBg(A, S) {
  const T = `bg_${S.id}`;
  if (A.textures.exists(T + "_sky")) return T;
  const C = new PixelCanvas(BG_W, BG_H);
  (paintSky(C, S), addTex(A, T + "_sky", C));
  for (const E of [0, 1, 2]) addTex(A, `${T}_${E}`, paintBg(S, E));
  return T;
}
