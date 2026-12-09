// 탐험 중 성장(레벨업 카드) · 스킬 효과
import Phaser from "phaser";
import { defField } from "./consts.js";
import { sound } from "./sound.js";
import { clamp } from "./ui.js";
import { PERKS, PERK_BY_ID, RARE_PERKS } from "./data/perks.js";

const RARITY_WEIGHTS = { common: 62, rare: 27, epic: 9, legendary: 2 };

export function xpForLevel(A) {
  return Math.round(10 + 6 * A + 1.2 * Math.pow(A, 1.55));
}

export class RunBuild {
  constructor(S, T) {
    defField(this, "level", 1);
    defField(this, "xp", 0);
    defField(this, "pending", 0);
    defField(this, "rerolls", 1);
    defField(this, "owned", new Map());
    defField(this, "relics", []);
    defField(this, "order", []);
    defField(this, "streak", 0);
    defField(this, "streakT", 0);
    defField(this, "bestStreak", 0);
    ((this.mods = S), (this.ctx = T));
  }
  stacks(S) {
    return this.owned.get(S) ?? 0;
  }
  addXp(S) {
    this.xp += S * (1 + this.mods.xpMult);
    let T = 0;
    for (; this.xp >= xpForLevel(this.level);) ((this.xp -= xpForLevel(this.level)), this.level++, this.pending++, T++);
    return T;
  }
  onKill() {
    return (
      (this.streak = this.streakT > 0 ? this.streak + 1 : 1),
      (this.streakT = 3.5),
      (this.bestStreak = Math.max(this.bestStreak, this.streak)),
      1 + Math.min(0.5, Math.floor(this.streak / 10) * 0.1) * this.mods.streakMult
    );
  }
  update(S) {
    this.streakT > 0 && ((this.streakT -= S), this.streakT <= 0 && (this.streak = 0));
  }
  fullCtx() {
    return { ...this.ctx(), mods: this.mods, level: this.level, stacks: (S) => this.stacks(S) };
  }
  available(S) {
    const T = this.fullCtx();
    return S.filter((C) => this.stacks(C.id) < C.max && (!C.req || C.req(T)));
  }
  draw(S, T, C) {
    const E = this.available(S),
      R = this.mods.luck,
      h = this.level,
      m = (v) => {
        let o = RARITY_WEIGHTS[v.rarity];
        if (C) v.rarity === "legendary" && (o *= 1 + R * 0.5);
        else {
          if (v.rarity === "legendary" && h < 6 && !v.evo) return 0;
          (v.rarity === "epic" && h < 3 && (o *= 0.3),
            v.rarity !== "common" && (o *= 1 + Math.min(1.2, h * 0.03) + R * 0.6));
        }
        return (this.stacks(v.id) > 0 && (o *= 1.35), o);
      },
      t = [],
      a = E.slice();
    for (; t.length < T && a.length;) {
      const v = a.reduce((e, r) => e + m(r), 0);
      if (v <= 0) break;
      let o = Math.random() * v,
        n = 0;
      for (; n < a.length && ((o -= m(a[n])), !(o <= 0)); n++);
      const i = a.splice(Math.min(n, a.length - 1), 1)[0];
      t.push({ def: i, stack: this.stacks(i.id) + 1 });
    }
    return t;
  }
  offerLevel() {
    const S = this.draw(PERKS, 3, !1),
      T = this.available(PERKS).filter((C) => C.evo && !S.some((E) => E.def.id === C.id));
    if (T.length && Math.random() < 0.7) {
      const C = T[Math.floor(Math.random() * T.length)];
      S.some((E) => E.def.evo) || (S[S.length > 0 ? Math.floor(Math.random() * S.length) : 0] = { def: C, stack: 1 });
    }
    return S.length === 0 ? this.draw(RARE_PERKS, 1, !0) : S;
  }
  offerRelics(S = 3) {
    const T = this.draw(RARE_PERKS, S, !0);
    return T.length ? T : this.draw(PERKS, S, !1);
  }
  offerShop() {
    return [...this.draw(PERKS, 2, !1), ...this.draw(RARE_PERKS, 1, !0)];
  }
  acquire(S) {
    const T = PERK_BY_ID[S];
    if (!T) return;
    const C = this.stacks(S) + 1;
    C > T.max ||
      (this.owned.set(S, C),
      C === 1 && this.order.push(S),
      T.relic && this.relics.push(S),
      T.apply(this.mods, C),
      S === "x_coin" && (this.rerolls += 2));
  }
}

export class SkillFx {
  constructor(S) {
    defField(this, "orbs", []);
    defField(this, "orbHitCd", new Map());
    defField(this, "gfx");
    defField(this, "boltT", 0);
    defField(this, "orbAngle", 0);
    ((this.s = S), (this.gfx = S.add.graphics().setDepth(46)));
  }
  get pl() {
    return this.s.player;
  }
  atk() {
    return this.pl.stats.atk * this.pl.atkMult() * this.pl.stats.dmgMult;
  }
  params(S, T, C = {}) {
    return { dmg: S, element: T, knock: 60, stagger: 0.15, dir: 1, source: "proc", noCrit: !0, pierceShield: !0, ...C };
  }
  aoe(S, T, C, E, R, h = {}) {
    for (const m of this.s.targets()) {
      if (m.dead) continue;
      const t = m.body,
        a = clamp(S, t.x - t.w / 2, t.x + t.w / 2),
        v = clamp(T, t.y - t.h, t.y);
      Math.hypot(a - S, v - T) <= C && this.s.hitTarget(m, this.params(E, R, { ...h, dir: t.x < S ? -1 : 1 }));
    }
  }
  chainLightning(S, T) {
    const C = this.atk() * 0.7,
      E = new Set([S]),
      R = [{ x: S.body.x, y: S.body.y - S.body.h / 2 }];
    let h = S;
    for (let m = 0; m < T; m++) {
      let t = null,
        a = 130;
      for (const v of this.s.targets()) {
        if (v.dead || E.has(v)) continue;
        const o = Math.hypot(v.body.x - h.body.x, v.body.y - h.body.y);
        o < a && ((a = o), (t = v));
      }
      if (!t) break;
      (E.add(t),
        (h = t),
        R.push({ x: t.body.x, y: t.body.y - t.body.h / 2 }),
        this.s.hitTarget(t, this.params(C, "lightning", { status: { type: "stun", chance: 0.25, dur: 0.3 } })));
    }
    R.length > 1 && (this.bolt(R), sound.play("lightning", 0.6));
  }
  smite(S) {
    const T = S.body.x,
      C = S.body.y - S.body.h / 2;
    (this.bolt([
      { x: T + (Math.random() - 0.5) * 20, y: C - 220 },
      { x: T, y: C },
    ]),
      this.s.fx.anim("explode", T, C, { scale: 1.2, tint: 16775328, blend: !0 }),
      this.s.fx.shake(2),
      sound.play("lightning"),
      this.aoe(T, C, 30, this.atk() * 2, "lightning", { stagger: 0.4 }));
  }
  explode(S, T, C) {
    (this.s.fx.anim("explode", S, T, { scale: 1.3, tint: 16752736 }),
      this.s.fx.burst("glow", S, T, 10, 16744512),
      sound.play("explosion", 0.6),
      this.aoe(S, T, 42, this.atk() * C, "fire", { knock: 160 }));
  }
  dashNova(S) {
    const T = this.pl;
    (this.s.fx.anim("ring", T.cx, T.cy, { scale: 2.2, tint: 9492735, blend: !0 }),
      this.s.fx.burst("glow", T.cx, T.cy, 14, 9492735),
      sound.play("thud", 0.8),
      this.aoe(T.cx, T.cy, 52, this.atk() * S, "arcane", { knock: 240, stagger: 0.4 }));
  }
  bolt(S) {
    const T = this.gfx;
    T.clear().setAlpha(1);
    for (let C = 0; C < 2; C++) {
      (T.lineStyle(C ? 1 : 3, C ? 16777215 : 16773216, 1), T.beginPath(), T.moveTo(S[0].x, S[0].y));
      for (let E = 1; E < S.length; E++) {
        const R = S[E - 1],
          h = S[E];
        for (let m = 1; m <= 4; m++) {
          const t = m / 4,
            a = m < 4 ? 10 : 0;
          T.lineTo(
            R.x + (h.x - R.x) * t + (Math.random() - 0.5) * a,
            R.y + (h.y - R.y) * t + (Math.random() - 0.5) * a,
          );
        }
      }
      T.strokePath();
    }
    for (const C of S.slice(1)) this.s.fx.anim("hitspark", C.x, C.y, { tint: 16773216, scale: 1.3 });
    this.boltT = 0.18;
  }
  update(S) {
    const T = this.pl,
      C = T.run;
    this.boltT > 0 &&
      ((this.boltT -= S), this.gfx.setAlpha(Math.max(0, this.boltT / 0.18)), this.boltT <= 0 && this.gfx.clear());
    const E = T.dead ? 0 : Math.min(8, C.orbs);
    for (; this.orbs.length < E;)
      this.orbs.push({
        s: this.s.add
          .sprite(T.cx, T.cy, "p_orb")
          .play("p_orb_anim")
          .setTint(8450303)
          .setScale(0.8)
          .setDepth(26)
          .setBlendMode(Phaser.BlendModes.ADD),
        a: 0,
      });
    for (; this.orbs.length > E;) this.orbs.pop().s.destroy();
    if (!this.orbs.length) return;
    this.orbAngle += S * 3.2;
    for (const [h, m] of this.orbHitCd) m - S <= 0 ? this.orbHitCd.delete(h) : this.orbHitCd.set(h, m - S);
    const R = this.atk() * 0.5;
    this.orbs.forEach((h, m) => {
      h.a = this.orbAngle + (m / this.orbs.length) * Math.PI * 2;
      const t = T.cx + Math.cos(h.a) * 34,
        a = T.cy + Math.sin(h.a) * 26;
      h.s.setPosition(t, a);
      for (const v of this.s.targets()) {
        if (v.dead || this.orbHitCd.has(v)) continue;
        const o = v.body;
        t > o.x - o.w / 2 - 6 &&
          t < o.x + o.w / 2 + 6 &&
          a > o.y - o.h - 6 &&
          a < o.y + 6 &&
          (this.orbHitCd.set(v, 0.45),
          this.s.hitTarget(v, this.params(R, "arcane", { knock: 90, dir: o.x < T.cx ? -1 : 1 })));
      }
    });
  }
  shift(S) {
    for (const T of this.orbs) T.s.x -= S;
  }
  destroy() {
    for (const S of this.orbs) S.s.destroy();
    ((this.orbs = []), this.gfx.destroy());
  }
}
