// 주인공 스킬 다루기
import * as FG from "../forge/glue.js";
import { defField } from "./consts.js";
import { SKILL_BY_ID } from "./data/skills.js";
import { save } from "./save.js";
import { sound } from "./sound.js";
import { clamp } from "./ui.js";
import { skillLevelInfo } from "./stats.js";

export class SkillSet {
  constructor(S) {
    defField(this, "slots", [null, null, null, null]);
    defField(this, "cds", [0, 0, 0, 0]);
    defField(this, "maxCds", [1, 1, 1, 1]);
    defField(this, "blades", []);
    defField(this, "bladeT", 0);
    defField(this, "bladeDmg", 0);
    defField(this, "zones", []);
    defField(this, "gfx");
    defField(this, "boltT", 0);
    defField(this, "dashSkill", null);
    defField(this, "arcaneReady", [!1, !1, !1, !1]);
    ((this.p = S), (this.gfx = S.host.ph.add.graphics().setDepth(45)), this.refresh());
  }
  refresh() {
    const S = this.p.stats.loadout.skills,
      T = 3;
    for (let C = 0; C < 4; C++) {
      this.slots[C] = C < T ? (S[C] ?? null) : null;
      const E = this.slots[C];
      ((this.maxCds[C] = E ? this.nums(E).cooldown : 1), (this.cds[C] = Math.min(this.cds[C], this.maxCds[C])));
    }
  }
  nums(S) {
    const T = skillLevelInfo(SKILL_BY_ID[S], save.data.skills[S] ?? 1, this.p.stats);
    return { ...T, cooldown: T.cooldown * Math.max(0.4, 1 - this.p.run.skillCdr) };
  }
  level(S) {
    return save.data.skills[S] ?? 1;
  }
  dmg(S) {
    const T = this.p.stats;
    return T.atk * S.power * T.skillPower * this.p.atkMult() * T.dmgMult * (1 + this.p.run.skillDmgPct);
  }
  params(S, T, C = {}) {
    const E = SKILL_BY_ID[S];
    return {
      dmg: T,
      element: E.element,
      knock: 140,
      stagger: 0.35,
      dir: this.p.facing,
      source: "skill",
      status: E.status,
      skillId: S,
      pierceShield: !0,
      ...C,
    };
  }
  hitRadius(S, T, C, E, R) {
    let h = 0;
    for (const m of this.p.host.targets()) {
      if (m.dead || (R != null && R.has(m))) continue;
      const t = m.body,
        a = clamp(S, t.x - t.w / 2, t.x + t.w / 2),
        v = clamp(T, t.y - t.h, t.y);
      Math.hypot(a - S, v - T) <= C &&
        (R == null || R.add(m), h++, this.p.host.hitTarget(m, { ...E, dir: t.x < S ? -1 : 1 }));
    }
    return h;
  }
  cast(S, T) {
    if (FG.isFr(this.slots[S])) return FG.cast(this, S, T);
    const C = this.slots[S];
    if (!C || this.cds[S] > 0 || this.p.dead) return;
    const E = this.p,
      R = E.host,
      h = R.fx,
      m = this.nums(C),
      t = this.level(C) >= 5,
      a = E.stats.synergies;
    if (
      ((this.maxCds[S] = m.cooldown),
      (this.cds[S] = m.cooldown),
      (this.arcaneReady[S] = !0),
      (E.castT = 0.3),
      E.run.timeWarp > 0)
    )
      for (let e = 0; e < 4; e++) e !== S && (this.cds[e] = Math.max(0, this.cds[e] - E.run.timeWarp));
    const v = Math.atan2(T.aimY - E.cy, T.aimX - E.cx),
      o = Math.cos(v) >= 0 ? 1 : -1;
    (E.weapons.attacking() || (E.facing = o),
      E.stats.armorId === "mage" && E.stats.armorPerk5 && E.buff("dmgReduce", 1, 0.3, "shield", "마력 보호막"));
    let n = !1;
    const i = E.run.evo.includes(`sk_${C}`);
    switch (C) {
      case "shockwave": {
        const e = a.has("quake") ? 1.4 : 1,
          r = this.params(C, this.dmg(m), { stagger: 0.5 * (a.has("quake") ? 1.5 : 1), knock: 220 }),
          l = t ? [-1, 1] : [o],
          s = () => {
            for (const u of l)
              R.projectiles.spawn(
                { sprite: "shockwave", speed: 320, life: (m.radius / 320) * e, radius: 12 },
                E.cx + u * 10,
                E.body.y,
                u > 0 ? 0 : Math.PI,
                "player",
                { hit: r },
                { ground: !0, pierce: 99, scale: 1.3 * e },
              );
          };
        if ((s(), i))
          for (const u of [200, 400])
            R.ph.time.delayedCall(u, () => {
              E.dead || (s(), h.shake(2), sound.play("thud", 0.8));
            });
        (h.anim("fx_smash", E.cx, E.body.y - 12, { scale: 1.2 }), h.shake(3), sound.play("thud"));
        break;
      }
      case "fireburst": {
        const e = this.params(C, this.dmg(m), { knock: 200 });
        for (const r of i ? [-0.28, 0, 0.28] : [0])
          R.projectiles.spawn(
            { sprite: "p_orb", speed: 340, gravity: 260, life: 1.6, radius: 7, aoe: m.radius, trail: 16736288 },
            E.cx,
            E.cy - 4,
            v + r,
            "player",
            { hit: e },
            { scale: 1.4, onDone: t ? (l) => this.addZone(l.x, l.y, m.radius * 0.8, 3, this.dmg(m) * 0.15) : void 0 },
          );
        sound.play("magic");
        break;
      }
      case "shadowdash": {
        ((this.dashSkill = { t: i ? 0.33 : 0.22, dir: o, hits: new Set(), dmg: this.dmg(m), boom: i }),
          (E.iframes = Math.max(E.iframes, 0.35)),
          (E.body.vy = 0),
          E.weapons.interrupt(),
          h.burst("glow", E.cx, E.cy, 10, 9064656),
          sound.play("dash"),
          t && E.buff("crit", 1.5 + 0.22, 0.3, "crit", "그림자의 칼날"),
          a.has("nightblade") && (E.weapons.specialCd.dual = 0));
        break;
      }
      case "iceWave": {
        const e = this.params(C, this.dmg(m), {
            knock: 160,
            status: { type: "chill", chance: 1, dur: m.duration, power: 0.5 },
          }),
          r = new Set();
        if ((this.hitRadius(E.cx, E.cy, m.radius, e, r) > 0 && (n = !0), t || i))
          for (const l of r) l.statuses.apply({ type: "freeze", chance: 1, dur: i ? 1.5 : 1 }, 0);
        (h.anim("iceburst", E.cx, E.cy, { scale: m.radius / 40 }),
          h.burst("glow", E.cx, E.cy, 20, 10545407),
          sound.play("ice"),
          h.shake(2));
        break;
      }
      case "heal": {
        (E.heal(E.maxHp * m.power),
          E.statuses.clear("poison"),
          E.statuses.clear("burn"),
          t && E.buff("dmgReduce", 3, 0.25, "shield", "회복의 가호"),
          a.has("bastion") && E.buff("dmgReduce", 4, 0.3, "shield", "철벽"),
          i && (E.buff("regen", 5, 0.03, "regen", "생명의 샘"), E.buff("dmgReduce", 5, 0.3, "shield", "생명의 샘")),
          h.burst("rise", E.cx, E.cy, 24, 8454016),
          h.anim("ring", E.cx, E.cy, { scale: 0.8, tint: 8454016 }),
          sound.play("heal"));
        break;
      }
      case "lightning": {
        const e = 5 + (t ? 3 : 0) + (a.has("storm") ? 3 : 0) + (i ? 4 : 0),
          r = this.params(C, this.dmg(m) * (a.has("storm") ? 1.2 : 1), { knock: 60, stagger: 0.3 }),
          l = [{ x: E.cx, y: E.cy }],
          s = new Set();
        let u = E.cx,
          d = E.cy,
          f = m.radius;
        for (let c = 0; c < e; c++) {
          let p = null,
            g = f;
          for (const y of R.targets()) {
            if (y.dead || s.has(y)) continue;
            const x = Math.hypot(y.body.x - u, y.body.y - y.body.h / 2 - d);
            x < g && ((g = x), (p = y));
          }
          if (!p) break;
          (s.add(p),
            (u = p.body.x),
            (d = p.body.y - p.body.h / 2),
            l.push({ x: u, y: d }),
            R.hitTarget(p, { ...r, dir: p.body.x < E.cx ? -1 : 1 }),
            i && p.statuses.apply({ type: "armorBreak", chance: 1, dur: 4, power: 0.5 }, 0),
            (f = 130),
            (n = !0));
        }
        (l.length === 1 && l.push({ x: E.cx + o * 60, y: E.cy - 10 }),
          this.drawBolt(l),
          sound.play("lightning"),
          h.shake(2));
        break;
      }
      case "blades": {
        this.clearBlades();
        const e = 3 + (t ? 2 : 0) + (a.has("reaper") ? 2 : 0) + (i ? 3 : 0);
        for (let r = 0; r < e; r++)
          this.blades.push({
            s: R.ph.add.image(E.cx, E.cy, "p_blade").setDepth(26),
            a: (r / e) * Math.PI * 2,
            hitCd: new Map(),
          });
        ((this.bladeT = m.duration * (i ? 1.5 : 1)), (this.bladeDmg = this.dmg(m)), sound.play("buff"));
        break;
      }
      case "fissure": {
        const e = a.has("quake"),
          r = this.params(C, this.dmg(m) * (e ? 1.2 : 1), {
            knock: 80,
            knockUp: 260,
            stagger: 0.5 * (e ? 1.5 : 1),
            status: t ? { type: "armorBreak", chance: 1, dur: 4, power: 0.5 } : { type: "stun", chance: 1, dur: 0.5 },
          }),
          l = m.radius * (e ? 1.4 : 1) * (i ? 1.8 : 1);
        let s = 0,
          u = new Set();
        i &&
          R.ph.time.delayedCall(420, () => {
            E.dead || !E.sprite.active || ((s = 0), (u = new Set()), d(), h.shake(3), sound.play("thud"));
          });
        const d = () => {
          if (E.dead || !E.sprite.active) return;
          const f = E.cx + o * (20 + s * 22);
          let c = E.body.y;
          for (let p = -32; p <= 48; p += 16)
            if (R.collider.solidAtPx(f, c + p + 1) && !R.collider.solidAtPx(f, c + p - 15)) {
              c = c + p;
              break;
            }
          (h.anim("rockspike", f, c - 16, { scale: e ? 1.3 : 1, depth: 24 }), h.burst("chunk", f, c, 3, 11049080));
          for (const p of R.targets())
            p.dead ||
              u.has(p) ||
              (Math.abs(p.body.x - f) < 14 + p.body.w / 2 &&
                p.body.y > c - 40 &&
                p.body.y - p.body.h < c + 4 &&
                (u.add(p), R.hitTarget(p, { ...r, dir: o })));
          (s++, 20 + s * 22 < l && R.ph.time.delayedCall(45, d));
        };
        (d(), sound.play("thud"), h.shake(3));
        break;
      }
      case "berserk": {
        (E.buff("berserk", m.duration, m.power, "berserk", "광전사"),
          E.buff("berserkSpd", m.duration, 0.25, "speed", "광폭"),
          i &&
            (E.buff("berserkLs", m.duration, 0.08, "regen", "피의 광란"),
            E.buff("speed", m.duration, 0.2, "speed", "피의 광란")),
          h.burst("glow", E.cx, E.cy, 20, 16724016),
          h.anim("ring", E.cx, E.cy, { scale: 1, tint: 16728128 }),
          sound.play("buff"),
          h.shake(2));
        break;
      }
      case "vampstrike": {
        let e = null,
          r = m.radius;
        for (const s of R.targets()) {
          if (s.dead || s.kind === "object") continue;
          const u = Math.hypot(s.body.x - E.cx, s.body.y - E.body.y);
          u < r && ((r = u), (e = s));
        }
        const l = 0.4 * (t ? 1.5 : 1) * (a.has("sanguine") ? 2 : 1);
        if (e) {
          const s = e.body.x > E.cx ? -1 : 1,
            u = e.body.x + s * (e.body.w / 2 + 8);
          (R.collider.solidAtPx(u, e.body.y - 8) || ((E.body.x = u), (E.body.y = Math.min(E.body.y, e.body.y))),
            (E.facing = -s));
          const d = R.hitTarget(e, this.params(C, this.dmg(m), { dir: -s, knock: 200, stagger: 0.6 }));
          (E.heal(d * l),
            i && e.dead && ((this.cds[S] = 0), h.text(E.cx, E.body.y - 34, "연쇄!", "#ff6080")),
            h.anim("fx_heavy", e.body.x, e.body.y - e.body.h / 2, { flip: s > 0, tint: 16728160 }),
            (n = !0));
        } else
          (this.hitRadius(E.cx + o * 24, E.cy, 26, this.params(C, this.dmg(m))),
            h.anim("fx_heavy", E.cx + o * 20, E.cy, { flip: o < 0, tint: 16728160 }));
        ((E.iframes = Math.max(E.iframes, 0.25)), h.burst("glow", E.cx, E.cy, 10, 13639760), sound.play("crit"));
        break;
      }
    }
    n && this.onSkillHit(C);
  }
  onSkillHit(S) {
    if (!S || !this.p.stats.synergies.has("arcanist")) return;
    const T = this.slots.indexOf(S);
    if (!(T < 0 || !this.arcaneReady[T])) {
      this.arcaneReady[T] = !1;
      for (let C = 0; C < 4; C++) C !== T && (this.cds[C] = Math.max(0, this.cds[C] - 0.5));
    }
  }
  addZone(S, T, C, E, R) {
    const h = this.p.host.collider;
    let m = T;
    if (h.solidAtPx(S, T)) {
      for (let a = 0; a < 8 && h.solidAtPx(S, m - 1); a++) m -= 8;
      m = Math.floor(m / 16) * 16 + 16;
    } else {
      for (let a = 0; a < 12 && !h.solidAtPx(S, m + 1); a++) m += 8;
      m = Math.floor((m + 1) / 16) * 16;
    }
    T = m;
    const t = [];
    for (let a = -2; a <= 2; a++)
      t.push(
        this.p.host.ph.add
          .sprite(S + a * (C / 2.5), T + 2, "flame")
          .setOrigin(0.5, 1)
          .setDepth(23)
          .play("flame_anim"),
      );
    this.zones.push({ x: S, y: T, r: C, t: E, tick: 0, dmg: R, s: t });
  }
  drawBolt(S) {
    const T = this.gfx;
    T.clear();
    for (let C = 0; C < 2; C++) {
      (T.lineStyle(C ? 1 : 3, C ? 16777215 : 16773216, 1), T.beginPath(), T.moveTo(S[0].x, S[0].y));
      for (let E = 1; E < S.length; E++) {
        const R = S[E - 1],
          h = S[E];
        for (let m = 1; m <= 4; m++) {
          const t = m / 4;
          T.lineTo(
            R.x + (h.x - R.x) * t + (m < 4 ? (Math.random() - 0.5) * 12 : 0),
            R.y + (h.y - R.y) * t + (m < 4 ? (Math.random() - 0.5) * 12 : 0),
          );
        }
      }
      T.strokePath();
    }
    for (const C of S.slice(1)) this.p.host.fx.anim("hitspark", C.x, C.y, { tint: 16773216, scale: 1.4 });
    this.boltT = 0.16;
  }
  update(S) {
    const T = this.p,
      C = T.host;
    for (let E = 0; E < 4; E++) this.cds[E] = Math.max(0, this.cds[E] - S);
    if (
      (this.boltT > 0 &&
        ((this.boltT -= S), this.gfx.setAlpha(Math.max(0, this.boltT / 0.16)), this.boltT <= 0 && this.gfx.clear()),
      this.dashSkill)
    ) {
      const E = this.dashSkill;
      ((E.t -= S), (T.body.vx = E.dir * 680), (T.body.vy = 0), (T.facing = E.dir));
      for (const R of C.targets()) {
        if (R.dead || E.hits.has(R)) continue;
        const h = R.body;
        Math.abs(h.x - T.cx) < h.w / 2 + 14 &&
          T.cy > h.y - h.h - 10 &&
          T.cy < h.y + 10 &&
          (E.hits.add(R),
          C.hitTarget(R, this.params("shadowdash", E.dmg, { dir: E.dir, knock: 100 })),
          C.fx.anim("fx_slash", h.x, h.y - h.h / 2, { tint: 11567359, flip: E.dir < 0 }));
      }
      (C.fx.burst("glow", T.cx, T.cy, 2, 9064656),
        E.t <= 0 &&
          ((this.dashSkill = null),
          (T.body.vx = E.dir * 150),
          E.boom &&
            (C.fx.anim("explode", T.cx, T.cy, { scale: 2, tint: 10510591, blend: !0 }),
            C.fx.shake(3),
            sound.play("explosion", 0.8),
            this.hitRadius(T.cx, T.cy, 50, this.params("shadowdash", E.dmg * 1.5, { knock: 240, source: "aoe" })))));
    }
    if (this.bladeT > 0) {
      this.bladeT -= S;
      const E = T.stats.synergies.has("reaper"),
        R = 38;
      for (const h of this.blades) {
        h.a += S * 5.5;
        const m = T.cx + Math.cos(h.a) * R,
          t = T.cy + Math.sin(h.a) * R * 0.8;
        h.s.setPosition(m, t).setRotation(h.a * 3);
        for (const [a, v] of h.hitCd) v - S <= 0 ? h.hitCd.delete(a) : h.hitCd.set(a, v - S);
        for (const a of C.targets()) {
          if (a.dead || h.hitCd.has(a)) continue;
          const v = a.body;
          if (m > v.x - v.w / 2 - 5 && m < v.x + v.w / 2 + 5 && t > v.y - v.h - 5 && t < v.y + 5) {
            h.hitCd.set(a, 0.4);
            const o = C.hitTarget(
              a,
              this.params("blades", this.bladeDmg, { knock: 60, stagger: 0.15, dir: v.x < T.cx ? -1 : 1 }),
            );
            E && T.heal(o * 0.05, !1);
          }
        }
      }
      this.bladeT <= 0 && this.clearBlades();
    }
    for (let E = this.zones.length - 1; E >= 0; E--) {
      const R = this.zones[E];
      if (
        ((R.t -= S),
        (R.tick -= S),
        R.tick <= 0 &&
          ((R.tick = 0.4),
          this.hitRadius(
            R.x,
            R.y - 8,
            R.r,
            this.params("fireburst", R.dmg, { knock: 0, stagger: 0, noCrit: !0, source: "aoe" }),
          )),
        R.t <= 0)
      ) {
        for (const h of R.s) h.destroy();
        this.zones.splice(E, 1);
      }
    }
  }
  clearBlades() {
    for (const S of this.blades) S.s.destroy();
    ((this.blades = []), (this.bladeT = 0));
  }
  clearEffects() {
    this.clearBlades();
    for (const S of this.zones) for (const T of S.s) T.destroy();
    ((this.zones = []), (this.dashSkill = null), this.gfx.clear());
  }
  shift(S) {
    for (const T of this.zones) {
      T.x -= S;
      for (const C of T.s) C.x -= S;
    }
  }
  destroy() {
    (this.clearEffects(), this.gfx.destroy());
  }
}
