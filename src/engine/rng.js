// 해시 · 시드 난수(Rng)
import { defField } from "./consts.js";

export function hash2(A, S) {
  let T = (A ^ 2654435769) >>> 0;
  return (
    (T = Math.imul(T ^ (S + 2135587861), 2246822507) >>> 0),
    (T ^= T >>> 13),
    (T = Math.imul(T, 3266489909) >>> 0),
    (T ^= T >>> 16),
    T >>> 0
  );
}

export class Rng {
  constructor(S) {
    defField(this, "s");
    this.s = S >>> 0 || 1;
  }
  next() {
    let S = (this.s = (this.s + 1831565813) >>> 0);
    return (
      (S = Math.imul(S ^ (S >>> 15), S | 1)),
      (S ^= S + Math.imul(S ^ (S >>> 7), S | 61)),
      ((S ^ (S >>> 14)) >>> 0) / 4294967296
    );
  }
  range(S, T) {
    return S + (T - S) * this.next();
  }
  int(S, T) {
    return Math.floor(S + (T - S + 1) * this.next());
  }
  chance(S) {
    return this.next() < S;
  }
  pick(S) {
    return S[Math.floor(this.next() * S.length)];
  }
  weighted(S, T) {
    let C = 0;
    for (const R of S) C += Math.max(0, T(R));
    let E = this.next() * C;
    for (const R of S) if (((E -= Math.max(0, T(R))), E <= 0)) return R;
    return S[S.length - 1];
  }

}
