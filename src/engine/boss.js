// 옛 보스(Boss)
import * as FG from "../forge/glue.js";
import { defField } from "./consts.js";
import { BOSS_SIZES } from "./art/oldfoes.js";
import { BOSS_BY_ID } from "./data/monsters.js";
import { sound } from "./sound.js";
import { approach, clamp, rectsOverlap } from "./ui.js";
import { zoneScaling } from "./rules.js";
import { makeBody } from "./world.js";
import { StatusEffects } from "./status.js";

export class Boss {
  constructor(S, T, C, E, R, h, m) {
    defField(this, "kind", "boss");
    defField(this, "def");
    defField(this, "body");
    defField(this, "sprite");
    defField(this, "statuses", new StatusEffects());
    defField(this, "hp");
    defField(this, "maxHp");
    defField(this, "atk");
    defField(this, "baseDef");
    defField(this, "phase", 1);
    defField(this, "dead", !1);
    defField(this, "facing", -1);
    defField(this, "busy", !1);
    defField(this, "idleT", 1.4);
    defField(this, "poise", 0);
    defField(this, "staggerT", 0);
    defField(this, "flashT", 0);
    defField(this, "hidden", !1);
    defField(this, "shieldFront", !1);
    defField(this, "tier");
    defField(this, "waiters", []);
    defField(this, "lastPattern", "");
    defField(this, "holdFrame", null);
    defField(this, "temp", []);
    defField(this, "minions", []);
    defField(this, "wind", 0);
    defField(this, "speedMul", 1);
    ((this.host = S), (this.groundY = E), (this.arenaL = R), (this.arenaR = h), (this.def = BOSS_BY_ID[T]));
    const t = zoneScaling(m);
    this.tier = t.tier;
    const bs = FG.zoneStage(m);
    ((this.maxHp = Math.round((FG.BAL.hpOf(bs) * FG.BAL.BOSS.hp) / (1 + (this.def.def + t.defAdd) / 100))),
      (this.hp = this.maxHp),
      (this.atk = FG.BAL.atkOf(bs) * FG.BAL.BOSS.atk),
      (this.baseDef = this.def.def + t.defAdd),
      (this.body = makeBody(C, this.def.flying ? E - 80 : E, this.def.w, this.def.h)),
      BOSS_SIZES[T],
      (FG.foeEnsure(S, T), (this.sprite = S.add.sprite(C, this.body.y, `b_${T}`, 0).setOrigin(0.5, 1).setDepth(12))),
      (this.speedMul = 1 + t.tier * 0.04));
  }
  get cx() {
    return this.body.x;
  }
  get cy() {
    return this.body.y - this.body.h / 2;
  }
  defense() {
    return this.baseDef * (this.statuses.has("armorBreak") ? 0.5 : 1);
  }
  invulnerable() {
    return this.hidden || this.host.bossIntro;
  }
  blocks(S) {
    return this.shieldFront && !S.pierceShield && S.dir === -this.facing;
  }
  receive(S, T, C) {
    return this.dead
      ? 0
      : ((S = Math.max(1, Math.round(S))),
        (this.hp -= S),
        (this.flashT = 0.06),
        this.sprite.setTintFill(16777215),
        (this.poise += C.stagger * (C.heavy ? 1.6 : 1) + (S / this.maxHp) * 2),
        this.poise > 4 &&
          this.staggerT <= 0 &&
          ((this.poise = 0),
          (this.staggerT = 0.9),
          this.host.fx.text(this.cx, this.body.y - this.body.h - 10, "경직!", "#ffd84a")),
        this.phase === 1 && this.hp < this.maxHp * 0.5 && this.enterPhase2(),
        this.hp <= 0 && ((this.hp = 0), this.die()),
        S);
  }
  enterPhase2() {
    ((this.phase = 2),
      (this.speedMul *= 1.2),
      sound.play("bossRoar"),
      this.host.fx.shake(6, 500),
      this.host.cameras.main.flash(250, 255, 80, 60),
      this.host.fx.text(this.cx, this.body.y - this.body.h - 16, "분노!", "#ff5a4a"),
      this.def.foe || this.sprite.setTint(16756896));
  }
  die() {
    if (this.dead) return;
    ((this.dead = !0), (this.waiters = []), this.cleanupTemp());
    for (const E of this.minions) !E.dead && "die" in E && E.die();
    this.host.onBossKilled(this);
    const S = this.host.fx;
    sound.play("explosion", 1.5);
    let T = 0;
    const C = () => {
      if (T++ > 6) {
        (this.host.tweens.add({
          targets: this.sprite,
          alpha: 0,
          duration: 600,
          onComplete: () => this.sprite.destroy(),
        }),
          S.burst("glow", this.cx, this.cy, 40, this.def.color));
        return;
      }
      (S.anim("explode", this.cx + (Math.random() - 0.5) * this.body.w, this.cy + (Math.random() - 0.5) * this.body.h, {
        scale: 1.2,
      }),
        sound.play("explosion"),
        this.host.time.delayedCall(140, C));
    };
    (this.sprite.setTintFill(16777215), C());
  }
  wait(S) {
    return new Promise((T) => this.waiters.push({ t: S / this.speedMul, res: T }));
  }
  faceP() {
    this.facing = this.host.player.cx > this.cx ? 1 : -1;
  }
  frame(S) {
    this.holdFrame = S;
  }
  pl() {
    return this.host.player;
  }
  dmg(S, T, C, E, R = 1) {
    const h = this.pl();
    this.host.hurtPlayer({
      dmg: this.atk * S,
      element: C ?? this.def.element,
      status: E,
      knock: R,
      dir: h.cx < this.cx ? -1 : 1,
      melee: T,
      srcX: this.cx,
      boss: !0,
      attacker: this,
    });
  }
  hitRect(S, T, C, E, R, h, m) {
    const t = this.pl().body;
    return !this.pl().dead && rectsOverlap(S, T, C, E, t.x - t.w / 2, t.y - t.h, t.w, t.h) ? (this.dmg(R, !0, h, m), !0) : !1;
  }
  hitCircle(S, T, C, E, R, h) {
    const m = this.pl(),
      t = clamp(S, m.body.x - 5, m.body.x + 5),
      a = clamp(T, m.body.y - 22, m.body.y);
    return !m.dead && Math.hypot(t - S, a - T) < C ? (this.dmg(E, !1, R, h), !0) : !1;
  }
  // 공격 범위 빨간 표시는 쓰지 않는다 (2026-11-28 사용자 요청) — 몬스터의 준비 동작으로 읽는다
  warnBar(S, T, C, E = this.groundY) {
    FG.SND.tele(this, C);
  }
  warnCircle(S, T, C, E) {
    FG.SND.tele(this, E);
  }
  warnLine(S, T, C, E, R, h = 16724e3) {
    FG.SND.tele(this, R);
  }
  shoot(S, T, C, E, R, h, m, t = {}) {
    this.host.projectiles.spawn(
      S,
      T,
      C,
      E,
      "enemy",
      {
        ehit: {
          dmg: this.atk * R,
          element: h ?? this.def.element,
          status: m,
          knock: 1,
          dir: Math.cos(E) >= 0 ? 1 : -1,
          melee: !1,
          srcX: T,
          boss: !0,
        },
      },
      t,
    );
  }
  wave(S, T, C = 240, E = 13676688, R = 1.6) {
    this.shoot(
      { sprite: "shockwave", speed: C, life: R, radius: 9 },
      this.cx + S * (this.body.w / 2),
      this.groundY,
      S > 0 ? 0 : Math.PI,
      T,
      "phys",
      void 0,
      { ground: !0, tint: E, scale: 1.2 },
    );
  }
  ballistic(S, T, C, E, R, h, m) {
    const t = this.cx,
      a = this.body.y - this.body.h * 0.7,
      v = S.gravity ?? 500,
      o = (T - t) / E,
      n = (C - a - 0.5 * v * E * E) / E;
    this.shoot({ ...S, gravity: v }, t, a, 0, R, h, m, { vx: o, vy: n });
  }
  async walkTo(S, T, C) {
    let E = 0;
    for (; E < C && Math.abs(this.body.x - S) > 8 && !this.dead;)
      ((this.body.vx = Math.sign(S - this.body.x) * T * this.speedMul),
        (this.facing = this.body.vx > 0 ? 1 : -1),
        await this.wait(0.05),
        (E += 0.05));
    this.body.vx = 0;
  }
  clampX(S, T = 30) {
    return clamp(S, this.arenaL + T, this.arenaR - T);
  }
  cleanupTemp() {
    for (const S of this.temp) S.destroy();
    ((this.temp = []), (this.wind = 0));
  }
  async summon(S, T, C) {
    this.minions = this.minions.filter((E) => !E.dead);
    for (let E = 0; E < T && this.minions.length < C; E++) {
      const R = this.clampX(this.cx + (E % 2 ? 1 : -1) * (60 + E * 30)),
        h = this.host.spawnEnemy(S, R, this.groundY - (S === "soul" || S === "wasp" ? 60 : 0), {
          summoned: !0,
          noGold: !0,
        });
      (h && ((h.aggro = !0), this.minions.push(h), this.host.fx.burst("glow", h.cx, h.cy, 14, this.def.color)),
        await this.wait(0.15));
    }
  }
  async run(S) {
    if (this.def.foe) return FG.foeBoss(this, S);
    const T = this.host,
      C = T.fx,
      E = this.pl(),
      R = this.body,
      h = this.phase === 2;
    switch ((this.faceP(), S)) {
      case "slam": {
        (this.frame(4),
          this.warnBar(this.cx + this.facing * 40, 130, 0.75),
          await this.wait(0.75),
          this.frame(5),
          C.shake(6),
          sound.play("thud", 1.5),
          C.burst("chunk", this.cx + this.facing * 40, this.groundY - 2, 20, 11049080),
          C.anim("fx_smash", this.cx + this.facing * 40, this.groundY - 12, { scale: 2 }),
          this.hitRect(this.cx + (this.facing > 0 ? -10 : -110), this.groundY - 50, 120, 50, 1.4),
          this.wave(-1, 0.8),
          this.wave(1, 0.8),
          h && (await this.wait(0.35), this.wave(-1, 0.8, 300), this.wave(1, 0.8, 300)),
          await this.wait(0.6));
        break;
      }
      case "charge": {
        (this.frame(6),
          C.text(this.cx, R.y - R.h - 10, "!", "#ff5a4a"),
          this.warnBar(
            this.facing > 0 ? (this.cx + this.arenaR) / 2 : (this.cx + this.arenaL) / 2,
            Math.abs((this.facing > 0 ? this.arenaR : this.arenaL) - this.cx),
            0.7,
          ),
          await this.wait(0.7));
        let m = 0,
          t = !1;
        for (
          sound.play("dash");
          m < 1.5 &&
          !this.dead &&
          ((R.vx = this.facing * 340 * this.speedMul),
          !t && this.hitRect(R.x - R.w / 2, R.y - R.h, R.w, R.h, 1.3) && (t = !0),
          Math.random() < 0.4 && C.burst("dust", this.cx - this.facing * 20, this.groundY, 2, 11575440),
          !(
            (this.facing > 0 && R.x > this.arenaR - R.w / 2 - 4) ||
            (this.facing < 0 && R.x < this.arenaL + R.w / 2 + 4)
          ));
        )
          (await this.wait(0.03), (m += 0.03));
        ((R.vx = 0), C.shake(7), sound.play("thud", 1.5), (this.staggerT = 0.9), this.frame(7));
        const a = h ? 5 : 3;
        for (let v = 0; v < a; v++) {
          const o = this.clampX(v === 0 ? E.cx : this.arenaL + Math.random() * (this.arenaR - this.arenaL));
          (this.warnBar(o, 30, 0.8),
            T.time.delayedCall(800 / this.speedMul, () => {
              this.dead ||
                this.shoot(
                  { sprite: "p_bigrock", speed: 0, gravity: 900, life: 2, radius: 9 },
                  o,
                  10,
                  Math.PI / 2,
                  0.8,
                  "phys",
                  void 0,
                  { vx: 0, vy: 100 },
                );
            }));
        }
        await this.wait(1.1);
        break;
      }
      case "rockThrow": {
        (this.frame(4), await this.wait(0.55), this.frame(5));
        const m = h ? 5 : 3;
        for (let t = 0; t < m; t++) {
          const a = this.clampX(E.cx + (t - (m - 1) / 2) * 50);
          this.ballistic(
            { sprite: "p_bigrock", speed: 0, life: 3, radius: 9, gravity: 700 },
            a,
            this.groundY - 6,
            0.9 + t * 0.05,
            0.9,
          );
        }
        (sound.play("swingHeavy"), await this.wait(0.9));
        break;
      }
      case "quake": {
        for (let m = 0; m < (h ? 3 : 2); m++) {
          for (
            this.faceP(),
              this.frame(4),
              await this.wait(0.35),
              this.frame(2),
              R.vy = -480,
              R.vx = clamp((E.cx - this.cx) * 1.1, -260, 260),
              this.warnBar(this.clampX(E.cx), 90, 0.6),
              await this.wait(0.15);
            !R.onGround && !this.dead;
          )
            await this.wait(0.03);
          ((R.vx = 0),
            this.frame(5),
            C.shake(6),
            sound.play("thud", 1.4),
            C.anim("ring", this.cx, this.groundY - 6, { scale: 2.6, scaleY: 0.7, tint: 16769184 }),
            this.hitRect(this.cx - 60, this.groundY - 30, 120, 30, 1.1),
            this.wave(-1, 0.7),
            this.wave(1, 0.7),
            await this.wait(0.35));
        }
        await this.wait(0.5);
        break;
      }
      case "poisonVolley": {
        (this.frame(4), await this.wait(0.6), this.frame(5));
        const m = h ? 8 : 6;
        for (let t = 0; t < m; t++) {
          const a = this.clampX(
            this.arenaL + 30 + ((this.arenaR - this.arenaL - 60) * t) / (m - 1) + (Math.random() - 0.5) * 30,
          );
          this.ballistic(
            { sprite: "p_spore", speed: 0, life: 3, radius: 6, gravity: 500, aoe: 22 },
            a,
            this.groundY - 4,
            1.1,
            0.7,
            "poison",
            { type: "poison", chance: 1, dur: 4, power: 0.15 },
          );
        }
        (sound.play("magic"), await this.wait(1.2));
        break;
      }
      case "vineEruption": {
        this.frame(6);
        const m = h ? 5 : 3;
        for (let t = 0; t < m; t++) {
          const a = this.clampX(E.cx + (t === 0 ? 0 : (Math.random() - 0.5) * 120));
          (this.warnBar(a, 34, 0.7),
            await this.wait(0.3),
            T.time.delayedCall(400 / this.speedMul, () => {
              this.dead ||
                (C.anim("vine", a, this.groundY - 20, { scale: 1.2 }),
                sound.play("thud", 0.6),
                this.hitRect(a - 14, this.groundY - 48, 28, 48, 1, "poison", {
                  type: "poison",
                  chance: 0.6,
                  dur: 3,
                  power: 0.15,
                }));
            }));
        }
        await this.wait(0.9);
        break;
      }
      case "summonSpores": {
        (this.frame(6), await this.wait(0.5), await this.summon(h ? "wasp" : "sporecap", 2, 3));
        for (const m of this.minions)
          m instanceof Object && "state" in m && m.state === "hidden" && (m.state = "chase");
        await this.wait(0.8);
        break;
      }
      case "sporeCloud": {
        if (
          (this.frame(4),
          this.warnCircle(this.cx, this.cy, 80, 0.8),
          await this.wait(0.8),
          this.frame(5),
          C.burst("glow", this.cx, this.cy, 40, 10145856),
          C.anim("ring", this.cx, this.cy, { scale: 3, tint: 10145856 }),
          this.hitCircle(this.cx, this.cy, 80, 1, "poison", { type: "poison", chance: 1, dur: 5, power: 0.18 }),
          h)
        )
          for (let m = 0; m < 4; m++)
            this.shoot(
              { sprite: "p_spore", speed: 70, life: 4, radius: 6, homing: 0.8 },
              this.cx,
              this.cy - 20,
              -Math.PI / 2 + (m - 1.5) * 0.6,
              0.6,
              "poison",
              { type: "poison", chance: 1, dur: 3, power: 0.12 },
            );
        await this.wait(0.8);
        break;
      }
      case "burrowAmbush": {
        for (let m = 0; m < (h ? 2 : 1); m++) {
          (this.frame(6),
            C.burst("chunk", this.cx, this.groundY - 2, 14, 10520688),
            sound.play("thud"),
            (this.hidden = !0),
            this.sprite.setVisible(!1));
          for (let a = 0; a < 1; a += 0.05)
            ((R.x = approach(R.x, E.cx, 360 * 0.05)),
              C.burst("dust", this.cx, this.groundY, 2, 10520688),
              await this.wait(0.05));
          const t = this.clampX(E.cx);
          (this.warnBar(t, 54, 0.6),
            await this.wait(0.6),
            (R.x = t),
            (this.hidden = !1),
            this.sprite.setVisible(!0),
            this.frame(5),
            C.shake(6),
            sound.play("thud", 1.5),
            C.burst("chunk", t, this.groundY - 2, 24, 10520688),
            this.hitRect(t - 26, this.groundY - 110, 52, 110, 1.4) && (E.body.vy = -380),
            await this.wait(0.7));
        }
        break;
      }
      case "lunge": {
        (this.frame(4),
          this.warnBar(this.cx + this.facing * 90, 170, 0.6),
          await this.wait(0.6),
          this.frame(5),
          sound.play("dash"));
        for (let m = 0; m < 0.4; m += 0.03)
          ((R.vx = this.facing * 420),
            this.hitRect(R.x - R.w / 2 - 10, R.y - R.h, R.w + 20, R.h, 1.2),
            await this.wait(0.03));
        ((R.vx = 0), await this.wait(0.6));
        break;
      }
      case "rockSpit": {
        (this.frame(4), await this.wait(0.5), this.frame(5));
        const m = h ? 5 : 3,
          t = Math.atan2(E.cy - (this.body.y - this.body.h + 10), E.cx - this.cx);
        for (let a = 0; a < m; a++)
          this.shoot(
            { sprite: "p_rock", speed: 260, gravity: 300, life: 3, radius: 5 },
            this.cx,
            this.body.y - this.body.h + 10,
            t + (a - (m - 1) / 2) * 0.18,
            0.7,
          );
        (sound.play("shoot"), await this.wait(0.7));
        break;
      }
      case "tailSweep": {
        (this.frame(6),
          this.warnBar(this.cx, 300, 0.75),
          await this.wait(0.75),
          this.frame(5),
          sound.play("swingHeavy"),
          C.shake(4),
          C.anim("fx_heavy", this.cx, this.groundY - 10, { scale: 3, scaleY: 0.5 }),
          this.hitRect(this.cx - 150, this.groundY - 18, 300, 18, 1.1),
          await this.wait(0.7));
        break;
      }
      case "bladeSweep": {
        (this.frame(4),
          this.warnBar(this.cx + this.facing * 60, 150, 0.7),
          await this.wait(0.7),
          this.frame(5),
          sound.play("swingHeavy"),
          C.shake(5),
          C.anim("fx_heavy", this.cx + this.facing * 50, this.groundY - 18, {
            flip: this.facing < 0,
            scale: 2.4,
            scaleY: 1,
          }),
          this.hitRect(this.cx + (this.facing > 0 ? -10 : -140), this.groundY - 28, 150, 28, 1.5),
          h &&
            (await this.wait(0.3),
            this.faceP(),
            this.frame(4),
            this.warnBar(this.cx + this.facing * 60, 150, 0.45),
            await this.wait(0.45),
            this.frame(5),
            sound.play("swingHeavy"),
            C.anim("fx_heavy", this.cx + this.facing * 50, this.groundY - 18, { flip: this.facing < 0, scale: 2.4 }),
            this.hitRect(this.cx + (this.facing > 0 ? -10 : -140), this.groundY - 28, 150, 28, 1.5)),
          await this.wait(0.6));
        break;
      }
      case "leapCleave": {
        const m = this.clampX(E.cx);
        for (
          this.frame(4),
            this.warnCircle(m, this.groundY - 10, 50, 0.9),
            await this.wait(0.3),
            this.frame(2),
            R.vy = -520,
            R.vx = (m - this.cx) / 0.66,
            await this.wait(0.2);
          !R.onGround && !this.dead;
        )
          await this.wait(0.03);
        ((R.vx = 0),
          this.frame(5),
          C.shake(7),
          sound.play("thud", 1.5),
          C.anim("fx_smash", this.cx, this.groundY - 12, { scale: 2.2 }),
          C.burst("chunk", this.cx, this.groundY - 2, 18, 13676672),
          this.hitCircle(this.cx, this.groundY - 10, 52, 1.5),
          this.wave(-1, 0.8, 260, 14729344),
          this.wave(1, 0.8, 260, 14729344),
          await this.wait(0.8));
        break;
      }
      case "sandstorm": {
        this.frame(6);
        const m = Math.random() < 0.5 ? -1 : 1;
        (T.fx.text((this.arenaL + this.arenaR) / 2, this.groundY - 120, "모래폭풍!", "#ffd84a"),
          T.weatherOverlay(14200944, 0.35, 3.6),
          (this.wind = m * 70));
        for (let t = 0; t < 3.4; t += 0.25) {
          const a = this.groundY - 10 - Math.floor(Math.random() * 3) * 22;
          (this.shoot(
            { sprite: "p_sand", speed: 260, life: 3, radius: 5, ignoreTerrain: !0 },
            m > 0 ? this.arenaL + 4 : this.arenaR - 4,
            a,
            m > 0 ? 0 : Math.PI,
            0.5,
          ),
            await this.wait(0.25));
        }
        ((this.wind = 0), await this.wait(0.3));
        break;
      }
      case "tornado": {
        (this.frame(6), await this.wait(0.5), this.frame(5));
        const m = h ? 3 : 2;
        for (let t = 0; t < m; t++)
          this.shoot(
            { sprite: "p_sand", speed: 90, life: 4.5, radius: 12, homing: 0.9, ignoreTerrain: !0 },
            this.cx + (t - 1) * 30,
            this.groundY - 14,
            this.facing > 0 ? 0 : Math.PI,
            0.7,
            "phys",
            void 0,
            { scale: 2.6 },
          );
        (sound.play("magic"), await this.wait(1));
        break;
      }
      case "frostSlash": {
        (this.frame(4), await this.wait(0.5));
        const m = this.clampX(E.cx - this.facing * 30);
        (this.warnLine(this.cx, this.cy, m, this.cy, 0.25, 8442111), await this.wait(0.25), sound.play("dash"));
        for (let t = 0; t < 0.3 && Math.abs(R.x - m) > 10; t += 0.02)
          ((R.vx = Math.sign(m - R.x) * 600), await this.wait(0.02));
        ((R.vx = 0),
          this.faceP(),
          this.frame(5),
          sound.play("swingHeavy"),
          C.anim("fx_heavy", this.cx + this.facing * 24, this.cy, {
            flip: this.facing < 0,
            tint: 10543359,
            scale: 1.4,
          }),
          this.hitRect(this.cx + (this.facing > 0 ? 0 : -60), this.cy - 30, 60, 60, 1.3, "ice", {
            type: "chill",
            chance: 1,
            dur: 2,
            power: 0.4,
          }),
          this.shoot(
            { sprite: "p_icicle", speed: 300, life: 1.6, radius: 6 },
            this.cx,
            this.groundY - 10,
            this.facing > 0 ? 0 : Math.PI,
            0.7,
            "ice",
            { type: "chill", chance: 1, dur: 2, power: 0.4 },
            { scale: 2 },
          ),
          await this.wait(0.6));
        break;
      }
      case "iceSpears": {
        this.frame(6);
        const m = h ? 8 : 5,
          t = [this.clampX(E.cx)];
        for (let a = 1; a < m; a++)
          t.push(this.clampX(this.arenaL + 20 + Math.random() * (this.arenaR - this.arenaL - 40)));
        for (const a of t) this.warnBar(a, 26, 0.85);
        await this.wait(0.85);
        for (const a of t)
          (C.anim("icespike", a, this.groundY - 18, {}),
            this.hitRect(a - 10, this.groundY - 36, 20, 36, 1.1, "ice", {
              type: "chill",
              chance: 1,
              dur: 2,
              power: 0.4,
            }));
        (sound.play("ice"), C.shake(3), await this.wait(0.6));
        break;
      }
      case "dashThrust": {
        for (let m = 0; m < (h ? 3 : 2); m++) {
          (this.faceP(), this.frame(4));
          const t = this.facing > 0 ? this.arenaR - 30 : this.arenaL + 30;
          (this.warnLine(this.cx, this.cy, t, this.cy, 0.45, 8442111),
            await this.wait(0.45),
            this.frame(6),
            sound.play("dash"));
          for (let a = 0; a < 0.6 && Math.abs(R.x - t) > 12; a += 0.02)
            ((R.vx = this.facing * 640),
              this.hitRect(R.x - 16, this.cy - 12, 32, 24, 1.1, "ice"),
              C.burst("glow", this.cx, this.cy, 1, 10543359),
              await this.wait(0.02));
          ((R.vx = 0), await this.wait(0.3));
        }
        await this.wait(0.4);
        break;
      }
      case "iceWall": {
        (this.frame(6), await this.wait(0.4));
        for (let m = 0; m < 3; m++) {
          const t = h && m === 1,
            a = E.cx > this.cx ? 1 : -1;
          (t
            ? this.shoot(
                { sprite: "p_icicle", speed: 260, life: 3, radius: 6, ignoreTerrain: !0 },
                this.cx,
                this.groundY - 34,
                a > 0 ? 0 : Math.PI,
                0.8,
                "ice",
                void 0,
                { scale: 2.4 },
              )
            : this.wave(a, 0.8, 250, 10543359, 2.4),
            sound.play("ice"),
            await this.wait(0.7));
        }
        break;
      }
      case "mortar": {
        (this.frame(4), await this.wait(0.4));
        const m = h ? 6 : 4;
        for (let t = 0; t < m; t++) {
          const a = this.clampX(t === 0 ? E.cx : this.arenaL + 30 + Math.random() * (this.arenaR - this.arenaL - 60));
          (this.warnBar(a, 40, 1.1),
            this.ballistic(
              { sprite: "p_fire", speed: 0, life: 3, radius: 6, gravity: 650, aoe: 30 },
              a,
              this.groundY - 4,
              1.1,
              0.9,
              "fire",
              { type: "burn", chance: 1, dur: 3, power: 0.2 },
            ),
            await this.wait(0.12));
        }
        (this.frame(5), sound.play("explosion", 0.6), await this.wait(1));
        break;
      }
      case "shieldCharge": {
        (this.frame(4),
          (this.shieldFront = !0),
          C.text(this.cx, R.y - R.h - 10, "!", "#ff5a4a"),
          await this.wait(0.7),
          sound.play("dash"));
        let m = !1;
        for (
          let t = 0;
          t < 1.3 &&
          ((R.vx = this.facing * 320 * this.speedMul),
          !m &&
            this.hitRect(R.x - R.w / 2 - 4, R.y - R.h, R.w + 8, R.h, 1.2) &&
            ((m = !0), (E.body.vx = this.facing * 400)),
          !(
            (this.facing > 0 && R.x > this.arenaR - R.w / 2 - 4) ||
            (this.facing < 0 && R.x < this.arenaL + R.w / 2 + 4)
          ));
          t += 0.03
        )
          await this.wait(0.03);
        ((R.vx = 0), (this.shieldFront = !1), C.shake(4), await this.wait(0.6));
        break;
      }
      case "callSoldiers": {
        (this.frame(6),
          sound.play("bossRoar"),
          await this.wait(0.6),
          await this.summon(Math.random() < 0.5 ? "pikeman" : "xbowman", 2, 3),
          await this.wait(0.6));
        break;
      }
      case "flameSweep": {
        (this.frame(4), this.warnBar(this.cx + this.facing * 90, 160, 0.7), await this.wait(0.7), this.frame(5));
        for (let m = 0; m < 1.2; m += 0.1) {
          for (let t = 1; t <= 5; t++)
            Math.random() < 0.6 &&
              C.anim("flame", this.cx + this.facing * (t * 30), this.groundY - 11, { scale: 1.2, depth: 30 });
          (this.hitRect(this.cx + (this.facing > 0 ? 10 : -170), this.groundY - 26, 160, 26, 0.45, "fire", {
            type: "burn",
            chance: 1,
            dur: 3,
            power: 0.2,
          }),
            sound.play("explosion", 0.3),
            await this.wait(0.1));
        }
        await this.wait(0.5);
        break;
      }
      case "laserSweep": {
        const m = E.cx > (this.arenaL + this.arenaR) / 2,
          t = m ? this.arenaL + 20 : this.arenaR - 20,
          a = m ? this.arenaR - 20 : this.arenaL + 20;
        (this.frame(4),
          this.warnLine(this.cx, this.cy, t, this.groundY - 4, 0.8, 16728256),
          this.warnBar((t + a) / 2, Math.abs(a - t), 0.8),
          await this.wait(0.8),
          this.frame(5),
          sound.play("magic"));
        const v = T.add.image(this.cx, this.cy, "beam").setOrigin(0, 0.5).setDepth(28).setTint(16736511);
        this.temp.push(v);
        for (let o = 0; o <= 1.6; o += 0.03) {
          const n = t + (a - t) * (o / 1.6),
            i = Math.hypot(n - this.cx, this.groundY - this.cy);
          (v
            .setPosition(this.cx, this.cy)
            .setRotation(Math.atan2(this.groundY - 4 - this.cy, n - this.cx))
            .setDisplaySize(i, 10),
            C.burst("glow", n, this.groundY - 4, 2, 16736511),
            this.hitRect(n - 10, this.groundY - 20, 20, 20, 1.2, "dark"),
            await this.wait(0.03));
        }
        (v.destroy(), await this.wait(0.5));
        break;
      }
      case "voidOrbs": {
        (this.frame(6), await this.wait(0.5));
        const m = h ? 10 : 6;
        for (let t = 0; t < m; t++)
          this.shoot(
            { sprite: "p_void", speed: 110, life: 4, radius: 6, homing: 1.1, ignoreTerrain: !0 },
            this.cx,
            this.cy,
            (t / m) * Math.PI * 2,
            0.6,
            "dark",
          );
        (sound.play("magic"), await this.wait(1.2));
        break;
      }
      case "teleport": {
        (this.frame(6),
          T.tweens.add({ targets: this.sprite, alpha: 0, duration: 300 }),
          await this.wait(0.35),
          (this.hidden = !0));
        const m = this.clampX(E.cx > (this.arenaL + this.arenaR) / 2 ? this.arenaL + 80 : this.arenaR - 80, 60);
        ((R.x = m), (R.y = this.groundY - 70 - Math.random() * 40));
        const t = this.clampX(E.cx);
        (this.warnBar(t, 30, 0.7),
          await this.wait(0.3),
          (this.hidden = !1),
          T.tweens.add({ targets: this.sprite, alpha: 1, duration: 300 }),
          await this.wait(0.4),
          C.anim("tentacle_up", t, this.groundY - 24, { scale: 1.2 }),
          this.hitRect(t - 12, this.groundY - 48, 24, 48, 1.1, "dark"),
          sound.play("thud"),
          await this.wait(0.5));
        break;
      }
      case "tentacles": {
        this.frame(4);
        const m = h ? 5 : 3;
        for (let t = 0; t < m; t++) {
          const a = this.clampX(E.cx + (t - (m - 1) / 2) * 60);
          (this.warnBar(a, 30, 0.8),
            T.time.delayedCall(800 / this.speedMul + t * 120, () => {
              this.dead ||
                (C.anim("tentacle_up", a, this.groundY - 24, { scale: 1.2 }),
                this.hitRect(a - 12, this.groundY - 48, 24, 48, 1, "dark"),
                sound.play("thud", 0.6));
            }));
        }
        await this.wait(1.4);
        break;
      }
      case "arcaneBarrage": {
        for (let m = 0; m < (h ? 4 : 3); m++) {
          (this.frame(4), await this.wait(0.35), this.frame(5));
          const t = Math.atan2(E.cy - this.cy, E.cx - this.cx);
          for (let a = -1; a <= 1; a++)
            this.shoot(
              { sprite: "p_arcane", speed: 280, life: 2.5, radius: 5, ignoreTerrain: !0 },
              this.cx,
              this.cy - 10,
              t + a * 0.22,
              0.6,
              "arcane",
            );
          sound.play("magic");
        }
        await this.wait(0.6);
        break;
      }
      case "phantomSwords": {
        this.frame(6);
        const m = h ? 7 : 5,
          t = [this.clampX(E.cx)];
        for (let a = 1; a < m; a++) t.push(this.clampX(E.cx + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * 44));
        for (const a of t) this.warnBar(a, 18, 0.9);
        await this.wait(0.9);
        for (const a of t)
          this.shoot(
            { sprite: "p_bolt", speed: 520, life: 1.2, radius: 6, ignoreTerrain: !1 },
            a,
            this.groundY - 200,
            Math.PI / 2,
            0.9,
            "arcane",
            void 0,
            { tint: 10535167, scale: 1.6 },
          );
        (sound.play("swing"), await this.wait(0.8));
        break;
      }
      case "teleportSlam": {
        (this.frame(6),
          T.tweens.add({ targets: this.sprite, alpha: 0, duration: 250 }),
          await this.wait(0.3),
          (this.hidden = !0));
        const m = this.clampX(E.cx);
        ((R.x = m),
          (R.y = this.groundY - 130),
          this.warnCircle(m, this.groundY - 10, 46, 0.8),
          await this.wait(0.4),
          (this.hidden = !1),
          T.tweens.add({ targets: this.sprite, alpha: 1, duration: 150 }),
          await this.wait(0.4),
          (R.y = this.groundY),
          this.frame(5),
          C.shake(6),
          sound.play("thud", 1.4),
          C.anim("ring", this.cx, this.groundY - 8, { scale: 2.4, scaleY: 0.8, tint: 8429823 }),
          this.hitCircle(this.cx, this.groundY - 10, 46, 1.4, "arcane"),
          this.wave(-1, 0.7, 240, 8429823),
          this.wave(1, 0.7, 240, 8429823),
          await this.wait(0.7));
        break;
      }
      case "summonKnights": {
        (this.frame(6), await this.wait(0.6), await this.summon("phantom", h ? 2 : 1, 2), await this.wait(0.6));
        break;
      }
      case "riftBeam": {
        const m = Math.random() < 0.5,
          t = m ? this.groundY - 30 : this.groundY - 8;
        (this.frame(4),
          this.warnLine(this.arenaL, t, this.arenaR, t, 0.9, 4259792),
          T.fx.text((this.arenaL + this.arenaR) / 2, t - 16, m ? "땅에 붙어라!" : "뛰어라!", "#80fff0"),
          await this.wait(0.9),
          this.frame(5),
          sound.play("magic"));
        const a = T.add
          .image(this.arenaL, t, "beam")
          .setOrigin(0, 0.5)
          .setDepth(28)
          .setTint(4259792)
          .setDisplaySize(this.arenaR - this.arenaL, m ? 18 : 10);
        this.temp.push(a);
        for (let v = 0; v < 0.5; v += 0.05)
          (m
            ? E.body.onGround || this.hitRect(this.arenaL, t - 9, this.arenaR - this.arenaL, 18, 1.1, "dark")
            : this.hitRect(this.arenaL, t - 5, this.arenaR - this.arenaL, 10, 1.1, "dark"),
            await this.wait(0.05));
        (a.destroy(), await this.wait(0.5));
        break;
      }
      default:
        await this.wait(0.5);
    }
    this.frame(null);
  }
  update(S) {
    var R;
    if (this.dead) return;
    const T = this.body,
      C = this.host;
    for (let h = this.waiters.length - 1; h >= 0; h--) {
      const m = this.waiters[h];
      ((m.t -= this.staggerT > 0 ? 0 : S), m.t <= 0 && (this.waiters.splice(h, 1), m.res()));
    }
    if (
      (this.statuses.update(S, (h) => {
        const m = Math.max(1, Math.round(h));
        ((this.hp -= m),
          C.fx.number(this.cx, this.body.y - this.body.h, `${m}`, "#ff9040"),
          this.phase === 1 && this.hp > 0 && this.hp < this.maxHp * 0.5 && this.enterPhase2(),
          this.hp <= 0 && ((this.hp = 0), this.die()));
      }),
      this.dead)
    )
      return;
    if (
      (this.flashT > 0 &&
        ((this.flashT -= S),
        this.flashT <= 0 && (this.sprite.clearTint(), this.phase === 2 && !this.def.foe && this.sprite.setTint(16756896))),
      this.staggerT > 0 && ((this.staggerT -= S), (T.vx = approach(T.vx, 0, 800 * S))),
      !this.busy && !C.bossIntro && this.staggerT <= 0)
    ) {
      if (((this.idleT -= S), this.idleT > 0 && !this.def.flying)) {
        const h = C.player.cx - this.cx;
        Math.abs(h) > 90
          ? ((T.vx = approach(T.vx, Math.sign(h) * 70 * this.speedMul, 300 * S)), (this.facing = h > 0 ? 1 : -1))
          : (T.vx = approach(T.vx, 0, 400 * S));
      }
      if (this.idleT <= 0) {
        const h = this.def.patterns.filter((t) => t !== this.lastPattern || this.def.patterns.length < 2),
          m = h[Math.floor(Math.random() * h.length)];
        ((this.lastPattern = m),
          (this.busy = !0),
          this.run(m).then(() => {
            ((this.busy = !1), (this.idleT = (this.phase === 2 ? 0.7 : 1.1) / this.speedMul), (this.holdFrame = null));
          }));
      }
    }
    if (this.def.flying) {
      if (!this.busy || this.lastPattern !== "teleport") {
        const h = this.groundY - 90 + Math.sin(this.host.time.now / 500) * 10;
        ((T.vy = approach(T.vy, (h - T.y) * 2, 300 * S)),
          this.busy || (T.vx = approach(T.vx, clamp((C.player.cx - this.cx) * 0.6, -60, 60), 200 * S)));
      }
      C.world.move(T, S, !1);
    } else ((T.vy = Math.min(800, T.vy + 1500 * S)), C.world.move(T, S));
    ((T.x = clamp(T.x, this.arenaL + T.w / 2, this.arenaR - T.w / 2)),
      this.wind !== 0 && !C.player.dead && (C.player.body.vx += this.wind * S * 4));
    const E = this.sprite;
    if ((E.setPosition(Math.round(T.x), Math.round(T.y) + (this.vdy = C.world?.footVis?.(this) ?? 0)).setFlipX(this.facing < 0), this.staggerT > 0))
      (E.anims.stop(), E.setFrame(this.def.foe ? FG.foeFrame(this.def.id, "stagger") : 7));
    else if (this.holdFrame !== null) (E.anims.stop(), E.setFrame(this.holdFrame));
    else {
      const h = Math.abs(T.vx) > 10 ? `b_${this.def.id}_move` : `b_${this.def.id}_idle`;
      (((R = E.anims.currentAnim) == null ? void 0 : R.key) !== h || !E.anims.isPlaying) && E.play(h, !0);
    }
    if (!this.hidden && !C.player.dead && C.player.iframes <= 0) {
      const h = C.player.body;
      rectsOverlap(T.x - T.w / 2 + 6, T.y - T.h + 6, T.w - 12, T.h - 6, h.x - h.w / 2, h.y - h.h, h.w, h.h) && this.dmg(0.5, !0);
    }
  }
  shift(S) {
    ((this.body.x -= S), (this.sprite.x -= S), (this.arenaL -= S), (this.arenaR -= S));
    for (const T of this.temp) T.x !== void 0 && (T.x -= S);
  }
  destroy() {
    ((this.dead = !0), (this.waiters = []), this.cleanupTemp(), this.sprite.destroy());
  }
}
