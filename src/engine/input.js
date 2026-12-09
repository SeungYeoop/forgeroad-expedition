// 게임패드 · 마우스 움직임 추적
import { TOUCH } from "../forge/touch.js";
import { defField } from "./consts.js";

export const PAD_BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 },
  PAD_DEAD = 0.3;

let padSeen = !1;

typeof window < "u" &&
  window.addEventListener("gamepadconnected", () => {
    padSeen = !0;
  });

export class InputPad {
  constructor(S) {
    defField(this, "prev", []);
    defField(this, "cur", []);
    defField(this, "prevAxis", { x: 0, y: 0 });
    defField(this, "axis", { x: 0, y: 0 });
    defField(this, "aim", { x: 0, y: 0 });
    defField(this, "connected", !1);
    defField(this, "lastUse", -1e9);
  }
  pad() {
    if (TOUCH.gp) return TOUCH.gp;
    if (!padSeen || typeof navigator > "u" || !navigator.getGamepads) return null;
    try {
      for (const S of navigator.getGamepads()) if (S && S.connected) return S;
    } catch {}
    return null;
  }
  poll() {
    ((this.prev = this.cur), (this.prevAxis = { ...this.axis }));
    const S = this.pad();
    if (((this.connected = !!S), !S)) {
      ((this.cur = []), (this.axis = { x: 0, y: 0 }), (this.aim = { x: 0, y: 0 }));
      return;
    }
    this.cur = S.buttons.map((m) => m.pressed || m.value > 0.5);
    const T = (m) => S.axes[m] ?? 0;
    let C = T(0),
      E = T(1);
    (Math.abs(C) < PAD_DEAD && (C = 0),
      Math.abs(E) < PAD_DEAD && (E = 0),
      this.cur[PAD_BTN.LEFT] && (C = -1),
      this.cur[PAD_BTN.RIGHT] && (C = 1),
      this.cur[PAD_BTN.UP] && (E = -1),
      this.cur[PAD_BTN.DOWN] && (E = 1),
      (this.axis = { x: C, y: E }));
    const R = T(2),
      h = T(3);
    ((this.aim = Math.hypot(R, h) > 0.35 ? { x: R, y: h } : { x: 0, y: 0 }),
      (C || E || this.aim.x || this.aim.y || this.cur.some(Boolean)) && (this.lastUse = performance.now()));
  }
  down(S) {
    return !!this.cur[S];
  }
  justDown(S) {
    return !!this.cur[S] && !this.prev[S];
  }
  navY() {
    const S = this.axis.y > 0.6 ? 1 : this.axis.y < -0.6 ? -1 : 0,
      T = this.prevAxis.y > 0.6 ? 1 : this.prevAxis.y < -0.6 ? -1 : 0;
    return S !== T ? S : 0;
  }
  navX() {
    const S = this.axis.x > 0.6 ? 1 : this.axis.x < -0.6 ? -1 : 0,
      T = this.prevAxis.x > 0.6 ? 1 : this.prevAxis.x < -0.6 ? -1 : 0;
    return S !== T ? S : 0;
  }
  preferred(S) {
    return this.connected && this.lastUse > S;
  }
}

export function mouseTracker(A) {
  const S = { t: -1e9 },
    T = () => {
      S.t = performance.now();
    };
  return (
    A.input.on("pointermove", T),
    A.input.on("pointerdown", T),
    A.events.once("shutdown", () => {
      (A.input.off("pointermove", T), A.input.off("pointerdown", T));
    }),
    S
  );
}
