// 상태이상 묶음
import { defField } from "./consts.js";

export class StatusEffects {
  constructor() {
    defField(this, "map", new Map());
  }
  apply(S, T, C = 0) {
    if (this.immune > 0 || Math.random() > S.chance) return !1; // 해독약: 잠깐 안 걸린다 (2026-12-11)
    const E = S.dur * (1 - C * 0.5),
      R = this.map.get(S.type),
      h = (S.power ?? 0) * T;
    return (
      R
        ? ((R.t = Math.max(R.t, E)),
          (S.type === "poison" || S.type === "bleed") && (R.stacks = Math.min(3, R.stacks + 1)),
          (R.power = Math.max(R.power, h)))
        : this.map.set(S.type, { t: E, power: h, tick: 0.5, stacks: 1 }),
      !0
    );
  }
  has(S) {
    var T;
    return (((T = this.map.get(S)) == null ? void 0 : T.t) ?? 0) > 0;
  }
  get(S) {
    return this.map.get(S);
  }
  clear(S) {
    S ? this.map.delete(S) : this.map.clear();
  }
  update(S, T) {
    for (const [C, E] of this.map)
      ((E.t -= S),
        (C === "burn" || C === "poison" || C === "bleed") &&
          ((E.tick -= S), E.tick <= 0 && ((E.tick += 0.5), T(E.power * 0.5 * E.stacks, C))),
        E.t <= 0 && this.map.delete(C));
  }
  slowMult() {
    if (this.has("freeze") || this.has("stun")) return 0;
    const S = this.map.get("chill");
    return S && S.t > 0 ? 1 - Math.min(0.7, S.power > 0 && S.power < 1 ? S.power : 0.4) : 1;
  }
}
