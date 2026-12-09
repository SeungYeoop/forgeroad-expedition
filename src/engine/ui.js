// 글자·판·단추 만들기 · 막대 · 수 꼴 · 작은 수학
import { FONT_BIG, FONT_BODY, FONT_SMALL, FONT_TINY, INK, defField, qLight } from "./consts.js";
import { sound } from "./sound.js";

// 글꼴 높이 기억 (2026-11-29): Phaser가 글자마다 캔버스 픽셀을 읽어 높이를 재서(getImageData) 글자가 많은 화면이 몇 초씩 멈췄다
const CT_METRICS = {};

export function mkText(A, S, T, C, E = "body", R = INK.text, h = {}) {
  h.stroke && qLight[R] && (R = qLight[R]);
  const m = E === "small" ? FONT_SMALL : E === "tiny" ? FONT_TINY : E === "big" || E === "title" ? FONT_BIG : FONT_BODY,
    t = E === "small" ? 10 : E === "tiny" ? 8 : E === "big" ? 15 : E === "title" ? 30 : 12;
  const st = { fontFamily: m, fontSize: `${t}px`, color: R, ...h };
  const mk = `${st.fontFamily}|${st.fontSize}|${st.fontStyle ?? ""}`;
  !st.metrics && CT_METRICS[mk] && (st.metrics = CT_METRICS[mk]);
  const o = A.add.text(S, T, C, st);
  if (!CT_METRICS[mk] && !h.metrics) {
    let ok = !0;
    try {
      ok = !document.fonts || document.fonts.check(`${st.fontSize} ${st.fontFamily}`);
    } catch (e) {}
    ok && (CT_METRICS[mk] = o.style.getTextMetrics());
  }
  return o;
}

export function mkPanel(A, S, T, C, E, R = "ui_panel") {
  return A.add.nineslice(S, T, R, void 0, C, E, 6, 6, 6, 6).setOrigin(0, 0);
}

export function mkButton(A, S, T, C, E, R, h, m = {}) {
  const t = m.style === "green" ? "ui_btn_green" : "ui_btn",
    a = A.add
      .nineslice(S, T, t, void 0, C, E, 4, 4, 4, 4)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: !0 }),
    v = mkText(A, S + C / 2, T + E / 2 - 1, R, m.small ? "small" : "body", INK.text).setOrigin(0.5);
  m.depth !== void 0 && (a.setDepth(m.depth), v.setDepth(m.depth + 1));
  const o = {
    bg: a,
    label: v,
    enabled: !0,
    container: [a, v],
    setLabel(n) {
      return (v.setText(n), o);
    },
    setEnabled(n) {
      return ((o.enabled = n), a.setTexture(n ? t : "ui_btn_off"), v.setColor(n ? INK.text : INK.textDim), o);
    },
    setVisible(n) {
      return (a.setVisible(n), v.setVisible(n), n ? a.setInteractive() : a.disableInteractive(), o);
    },
    setSelected(n) {
      return (a.setTexture(n ? t + "_hi" : t), o);
    },
    destroy() {
      (a.destroy(), v.destroy());
    },
  };
  return (
    a.on("pointerover", () => {
      o.enabled && a.setTexture(t === "ui_btn" ? "ui_btn_hi" : "ui_btn_green_hi");
    }),
    a.on("pointerout", () => {
      a.setTexture(o.enabled ? t : "ui_btn_off");
    }),
    a.on("pointerdown", (n) => {
      if (n.leftButtonDown()) {
        if (!o.enabled) {
          sound.play("error");
          return;
        }
        (m.sound !== !1 && sound.play("click"), h());
      }
    }),
    o
  );
}

export class HudBar {
  constructor(S, T, C, E, R, h) {
    defField(this, "bg");
    defField(this, "fill");
    defField(this, "lag");
    defField(this, "lagV", 1);
    ((this.x = T),
      (this.y = C),
      (this.w = E),
      (this.h = R),
      (this.color = h),
      (this.bg = S.add.nineslice(T, C, "ui_bar", void 0, E, R, 3, 3, 3, 3).setOrigin(0, 0)),
      (this.lag = S.add.rectangle(T + 2, C + 2, E - 4, R - 4, 16777215, 0.8).setOrigin(0, 0)),
      (this.fill = S.add.rectangle(T + 2, C + 2, E - 4, R - 4, h).setOrigin(0, 0)));
  }
  set(S, T = 0.016) {
    ((S = Math.max(0, Math.min(1, S))),
      (this.fill.width = (this.w - 4) * S),
      this.lagV > S ? (this.lagV = Math.max(S, this.lagV - T * 0.6)) : (this.lagV = S),
      (this.lag.width = (this.w - 4) * this.lagV));
  }
  setDepth(S) {
    return (this.bg.setDepth(S), this.lag.setDepth(S + 1), this.fill.setDepth(S + 2), this);
  }
  setVisible(S) {
    return (this.bg.setVisible(S), this.lag.setVisible(S), this.fill.setVisible(S), this);
  }
  destroy() {
    (this.bg.destroy(), this.fill.destroy(), this.lag.destroy());
  }
}

export function fitScale(A, S) {
  const T = Math.min(S / A.width, S / A.height);
  return (A.setScale(T >= 1 ? Math.floor(T) : T), A);
}

export const clamp = (A, S, T) => (A < S ? S : A > T ? T : A),
  lerp = (A, S, T) => A + (S - A) * T,
  approach = (A, S, T) => (A < S ? Math.min(A + T, S) : Math.max(A - T, S));

export function rectsOverlap(A, S, T, C, E, R, h, m) {
  return A < E + h && A + T > E && S < R + m && S + C > R;
}

export function fmtNum(A) {
  return ((A = Math.floor(A)), A.toLocaleString("en-US"));
}

export function fmtTime(A) {
  A = Math.floor(A);
  const S = Math.floor(A / 3600),
    T = Math.floor((A % 3600) / 60),
    C = A % 60;
  return S > 0
    ? `${S}:${String(T).padStart(2, "0")}:${String(C).padStart(2, "0")}`
    : `${T}:${String(C).padStart(2, "0")}`;
}

export function fmtPct(A, S = 0) {
  return `${(A * 100).toFixed(S)}%`;
}
