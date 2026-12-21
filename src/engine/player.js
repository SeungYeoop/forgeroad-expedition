// 주인공(Player)
import * as FG from "../forge/glue.js";
import * as SPX from "../forge/specials.js";
import * as TP from "../forge/tierpow.js";
import { defField } from "./consts.js";
import { sound } from "./sound.js";
import { approach, clamp } from "./ui.js";
import { COMBAT, PHYS } from "./rules.js";
import { makeBody } from "./world.js";
import { StatusEffects } from "./status.js";
import { WeaponSet } from "./weaponset.js";
import { SkillSet } from "./skillset.js";

const emptyBuildStats = () => ({
  atkPct: 0,
  weaponDmgPct: 0,
  atkSpdPct: 0,
  moveSpdPct: 0,
  critAdd: 0,
  critDmgAdd: 0,
  maxHpPct: 0,
  dmgTakenMult: 1,
  skillCdr: 0,
  skillDmgPct: 0,
  specialCdr: 0,
  lifesteal: 0,
  regen: 0,
  healMult: 0,
  dashCdr: 0,
  dashIframes: 0,
  extraJumps: 0,
  goldMult: 0,
  xpMult: 0,
  luck: 0,
  chain: 0,
  chainJumps: 0,
  burn: 0,
  frost: 0,
  poison: 0,
  bleed: 0,
  smite: 0,
  executePct: 0,
  bigDmgPct: 0,
  frostBonus: 0,
  airDmg: 0,
  rageMax: 0,
  killExplode: 0,
  killHeal: 0,
  frenzyMax: 0,
  critHeal: 0,
  dashNova: 0,
  orbs: 0,
  waveEvery: 0,
  multishot: 0,
  revives: 0,
  streakMult: 1,
  timeWarp: 0,
  evo: [],
  infuse: "",
  reactPct: 0,
  lethalUsed: !1,
});

export class Player {
  constructor(S, T, C, E) {
    defField(this, "body");
    defField(this, "sprite");
    defField(this, "shadow");
    defField(this, "hp");
    defField(this, "facing", 1);
    defField(this, "dead", !1);
    defField(this, "iframes", 0);
    defField(this, "hurtT", 0);
    defField(this, "coyote", 0);
    defField(this, "jumpBuf", 0);
    defField(this, "jumpCutDone", !1);
    defField(this, "dashT", 0);
    defField(this, "dashCd", 0);
    defField(this, "dashDir", 1);
    defField(this, "dashFollowT", 0);
    defField(this, "castT", 0);
    defField(this, "stunT", 0);
    defField(this, "statuses", new StatusEffects());
    defField(this, "buffs", new Map());
    defField(this, "run", emptyBuildStats());
    defField(this, "weapons");
    defField(this, "skills");
    defField(this, "surface", { ice: !1, quicksand: !1 });
    defField(this, "afterimages", []);
    defField(this, "aiT", 0);
    defField(this, "wasGround", !1);
    defField(this, "stepT", 0);
    defField(this, "idleT", 0);
    defField(this, "regenAcc", 0);
    defField(this, "lastHitT", 0);
    defField(this, "airJumps", 1);
    defField(this, "frenzyStacks", 0);
    defField(this, "frenzyT", 0);
    ((this.host = S), (this.stats = T));
    const R = S.ph;
    ((this.body = makeBody(C, E, PHYS.bodyW, PHYS.bodyH)),
      (this.body.lip = PHYS.stepUp), // 저절로 올라서는 턱 높이
      (this.shadow = R.add.image(C, E, "shadow").setDepth(19).setAlpha(0.6).setScale(0.6, 1)),
      FG.HERO.ensureHero(R, FG.HERO_R(), T.armorId, T.armorLevel ?? 0),
      (this.sprite = R.add.sprite(C, E, `hero_${T.armorId}_body`, 0).setOrigin(0.5, 1).setDepth(20)),
      (this.hanim = new FG.HERO.HeroAnim()),
      FG.HERO.attachLayers(R, this),
      (this.hp = this.maxHp),
      (this.weapons = new WeaponSet(this)),
      (this.skills = new SkillSet(this)));
    for (let h = 0; h < 6; h++)
      this.afterimages.push(R.add.image(0, 0, `hero_${T.armorId}_full`, FG.HERO.AFTER_FRAME).setOrigin(0.5, 1).setDepth(19).setVisible(!1));
  }
  get maxHp() {
    return Math.max(1, Math.round(this.stats.maxHp * Math.max(0.2, 1 + this.run.maxHpPct + this.buffVal("foodHp"))));
  }
  get x() {
    return this.body.x;
  }
  get y() {
    return this.body.y;
  }
  get cx() {
    return this.body.x;
  }
  get cy() {
    return this.body.y - this.body.h / 2;
  }
  applyStats(S) {
    const T = this.hp / this.maxHp;
    ((this.stats = S),
      (this.hp = Math.max(1, Math.round(this.maxHp * T))),
      FG.HERO.ensureHero(this.host.ph, FG.HERO_R(), S.armorId, S.armorLevel ?? 0),
      FG.HERO.setLayerTex(this));
    for (const C of this.afterimages) C.setTexture(`hero_${S.armorId}_full`, FG.HERO.AFTER_FRAME);
    (this.weapons.refresh(), this.skills.refresh());
  }
  buff(S, T, C, E, R) {
    const h = this.buffs.get(S);
    h
      ? ((h.t = Math.max(h.t, T)), (h.max = Math.max(h.max, T)), (h.value = Math.max(h.value, C)))
      : this.buffs.set(S, { id: S, t: T, max: T, value: C, icon: E, name: R });
  }
  buffVal(S) {
    const T = this.buffs.get(S);
    return T && T.t > 0 ? T.value : 0;
  }
  addFrenzy() {
    const S = Math.max(this.run.frenzyMax, this.run.evo.includes("evo_scythe") ? 6 : 0);
    S <= 0 || ((this.frenzyStacks = Math.min(S, this.frenzyStacks + 1)), (this.frenzyT = 4));
  }
  atkMult() {
    let S = 1 + this.run.atkPct + this.buffVal("atk") + this.buffVal("berserk") + this.frenzyStacks * 0.03;
    const T = this.stats.berserkMax + this.run.rageMax;
    if (T > 0) {
      const C = 1 - this.hp / this.maxHp;
      S += T * clamp(C / 0.8, 0, 1);
    }
    return S;
  }
  atkSpeedMult() {
    let S = this.stats.attackSpeed * (1 + this.buffVal("berserkSpd") + this.run.atkSpdPct);
    return (
      this.run.evo.includes("evo_dual") && this.weapons.id === "dual" && (S *= 1.25),
      this.stats.armorId === "berserker" && this.stats.armorPerk5 && this.hp / this.maxHp < 0.4 && (S *= 1.15),
      this.statuses.has("chill") && (S *= 0.8),
      S
    );
  }
  critChance(S = 0) {
    let T = this.stats.critChance + this.run.critAdd + this.buffVal("crit") + S;
    return Math.min(COMBAT.critCap, T);
  }
  moveSpeed() {
    let S = this.stats.moveSpeed * (1 + this.buffVal("speed") + this.run.moveSpdPct);
    return (
      this.stats.armorId === "cloth" && this.stats.armorPerk5 && this.dashFollowT < 0.6 && (S *= 1.2),
      (S *= this.statuses.slowMult() || 0),
      (S *= this.castSlow ?? 1),
      this.surface.quicksand && (S *= 0.5),
      S
    );
  }
  heal(S, T = !0) {
    if (this.dead) return 0;
    const C = Math.max(0, Math.round(S * this.stats.healEff * this.stats.healRecvMult * (1 + this.run.healMult))),
      E = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + C);
    const R = this.hp - E;
    return (T && R > 0 && this.host.fx.number(this.cx, this.body.y - 30, `+${R}`, "#7be36a"), R);
  }
  hurt(S) {
    if (this.dead) return;
    // 무적 중에 들어온 공격: 회피 직후였으면 완벽 회피 (glue)
    if (this.iframes > 0) return void FG.dodgeHit(this, S);
    const T = this.stats;
    let C = S.dmg;
    if (
      (S.element === "phys" ? (C *= 1 - T.defReduction) : (C *= (1 - T.resist) * T.elemTakenMult),
      S.melee && (C *= T.meleeTakenMult),
      T.armorId === "steel" && T.armorPerk10 && this.hp > this.maxHp * 0.5 && (C *= 0.9),
      T.armorId === "guardian" && T.armorPerk5 && Math.abs(this.body.vx) < 15 && (C *= 0.85),
      T.armorId === "guardian" && T.armorPerk10 && S.boss && (C *= 0.85),
      (C *= 1 - this.buffVal("dmgReduce")),
      (C *= this.run.dmgTakenMult),
      (C = FG.hurtMod(this, S, C)),
      (C = Math.max(1, Math.round(C))),
      S.melee && T.thornsPct > 0 && S.attacker && !S.attacker.dead)
    ) {
      const R = C * T.thornsPct + T.atk * 0.5 * this.atkMult();
      (this.host.hitTarget(S.attacker, {
        dmg: R,
        element: "phys",
        knock: 60,
        stagger: 0.15,
        dir: S.attacker.body.x < this.cx ? -1 : 1,
        source: "thorns",
        noCrit: !0,
        status: T.armorPerk5 ? { type: "bleed", chance: 1, dur: 3, power: 0.3 } : void 0,
      }),
        T.armorPerk10 && this.weapons.thornBurst());
    }
    if (
      ((this.hp -= C),
      (this.lastHitT = 0),
      this.host.fx.number(this.cx, this.body.y - 30, `-${C}`, "#ff5a4a", C > this.maxHp * 0.15),
      this.host.fx.burst("spark", this.cx, this.cy, 8, 16736336),
      this.host.fx.shake(C > this.maxHp * 0.15 ? 4 : 2),
      this.host.fx.stop(0.05),
      FG.SND.heroHurt(C > this.maxHp * 0.15),
      FG.hurtBuzz(C > this.maxHp * 0.15),
      S.status && this.statuses.apply(S.status, S.dmg, T.resist),
      this.hp <= 0 && this.run.revives > 0)
    ) {
      (this.run.revives--,
        (this.hp = Math.round(this.maxHp * 0.4)),
        (this.iframes = 2),
        this.statuses.clear(),
        this.host.fx.text(this.cx, this.body.y - 40, "부활!", "#ffd84a"),
        this.host.fx.burst("rise", this.cx, this.cy, 30, 16765024),
        this.host.fx.anim("ring", this.cx, this.cy, { scale: 2, tint: 16765024 }),
        sound.play("levelup"));
      return;
    }
    if (this.hp <= 0 && T.armorId === "berserker" && T.armorPerk10 && !this.run.lethalUsed) {
      ((this.run.lethalUsed = !0),
        (this.hp = 1),
        (this.iframes = 1.5),
        this.host.fx.text(this.cx, this.body.y - 40, "불굴!", "#ff5a4a"));
      return;
    }
    if (this.hp <= 0) {
      ((this.hp = 0), this.die());
      return;
    }
    this.iframes = PHYS.hurtIframes;
    const E = 1 - T.knockbackResist;
    ((!T.staggerImmune || S.dmg > this.maxHp * 0.2) && !FG.perkSteady(this) &&
      ((this.body.vx = S.dir * PHYS.hurtKnock * E * (S.knock > 0 ? 1 : 0.4)),
      (this.body.vy = -170 * Math.max(0.3, E)),
      (this.hurtT = 0.22 * Math.max(0.3, E)),
      // 주인공 피격 동작: 세기(최대 체력 10% 이상 = 크게) · 방향(밀린 쪽이 보는 쪽이면 뒤에서 맞음)
      (this.hurtBig = S.dmg >= this.maxHp * 0.1),
      (this.hurtFwd = Math.sign(S.dir || 0) === this.facing),
      (this.hurtN = (this.hurtN ?? 0) + 1),
      this.weapons.interrupt()),
      this.sprite.setTintFill(16777215),
      this.host.ph.time.delayedCall(70, () => this.sprite.clearTint()));
  }
  die() {
    this.dead ||
      ((this.dead = !0),
      (this.body.vx = 0),
      FG.HERO.dropWeapon(this),
      this.weapons.hide(),
      this.skills.clearEffects(),
      FG.SND.heroDie(),
      sound.play("death"),
      this.hanim.set("death", !0));
  }
  update(S, T) {
    var m, t;
    const C = this.body;
    ((this._dt = S), (this._inp = T));
    ((this.iframes = Math.max(0, this.iframes - S)),
      (this.hurtT = Math.max(0, this.hurtT - S)),
      (this.dashCd = Math.max(0, this.dashCd - S)),
      (this.castT = Math.max(0, this.castT - S)),
      (this.stunT = Math.max(0, this.stunT - S)),
      (this.dashFollowT += S),
      (this.lastHitT += S),
      this.frenzyT > 0 && ((this.frenzyT -= S), this.frenzyT <= 0 && (this.frenzyStacks = 0)));
    for (const [a, v] of this.buffs) ((v.t -= S), v.t <= 0 && this.buffs.delete(a));
    if (
      (this.statuses.update(S, (a, v) => {
        if (this.dead) return;
        const o = Math.max(1, Math.round(a * (1 - this.stats.resist * 0.5)));
        ((this.hp -= o),
          this.host.fx.number(this.cx, this.body.y - 28, `-${o}`, v === "burn" ? "#ff9040" : "#a0e060"),
          this.hp <= 0 && ((this.hp = 0), this.die()));
      }),
      this.dead)
    ) {
      ((C.vy = Math.min(PHYS.maxFall, C.vy + PHYS.gravity * S)),
        (C.vx = approach(C.vx, 0, 600 * S)),
        this.host.collider.move(C, S),
        this.syncSprite());
      return;
    }
    const E = this.statuses.has("stun") || this.statuses.has("freeze") || this.stunT > 0,
      R = this.hurtT <= 0 && !E && this.dashT <= 0 && !this.weapons.locksMovement();
    let h = 0;
    if (
      (R && (T.left && (h -= 1), T.right && (h += 1)),
      T.jump ? (this.jumpBuf = PHYS.jumpBuffer) : (this.jumpBuf = Math.max(0, this.jumpBuf - S)),
      C.onGround
        ? ((this.coyote = PHYS.coyote), (this.airJumps = 1 + this.run.extraJumps))
        : (this.coyote = Math.max(0, this.coyote - S)),
      // 대시는 앞당김·뒤는 언제든 끊지만 판정 중에는 못 끊는다: 그때 누른 대시는 받아 두었다가 판정이 끝나면 나간다
      (T.dash && this.weapons.inActive() && (this.dashBuf = 0.15), (this.dashBuf = Math.max(0, (this.dashBuf ?? 0) - S))),
      (T.dash || this.dashBuf > 0) &&
        !this.weapons.inActive() &&
        this.dashCd <= 0 &&
        !E &&
        this.hurtT <= 0 &&
        !this.weapons.locksMovement() &&
        ((this.dashBuf = 0), !0) &&
        ((this.dashT = PHYS.dashTime),
        (this.dashDir = h !== 0 ? h : this.facing),
        (this.facing = this.dashDir),
        (this.dashCd = this.stats.dashCd * Math.max(0.35, 1 - this.run.dashCdr)),
        (this.iframes = Math.max(this.iframes, this.stats.dashIframes + this.run.dashIframes)),
        (t = (m = this.host).onPlayerDash) == null || t.call(m),
        (this.dashFollowT = 0),
        this.weapons.interrupt(),
        sound.play("dash"),
        this.host.fx.burst("dust", C.x, C.y, 4, 14209216),
        this.stats.armorId === "leather" &&
          this.stats.armorPerk10 &&
          this.buff("critNext", 1.2, 1, "crit", "확정 치명타"),
        this.stats.synergies.has("hunter") && this.buff("hunter", 1, 0.3, "atk", "사냥꾼")),
      this.dashT > 0)
    )
      ((this.dashT -= S),
        (C.vx = this.dashDir * PHYS.dashSpeed),
        (C.vy = 0),
        (this.aiT -= S),
        this.aiT <= 0 && ((this.aiT = 0.03), this.spawnAfterimage()),
        this.dashT <= 0 && (C.vx = this.dashDir * this.moveSpeed() * 0.8));
    else if (!this.weapons.overrideMovement(S)) {
      const a = this.moveSpeed() * this.weapons.moveMult(),
        v = (this.surface.ice || C.groundSpec === 4) && C.onGround;
      if (h !== 0) {
        const o = C.onGround ? (v ? 320 : PHYS.accelGround) : PHYS.accelAir;
        ((C.vx = approach(C.vx, h * a, o * S)), this.weapons.attacking() || (this.facing = h));
      } else if (this.hurtT <= 0) {
        const o = C.onGround ? (v ? 120 : PHYS.decelGround) : PHYS.decelAir;
        C.vx = approach(C.vx, 0, o * S);
      }
      (R && this.jumpBuf > 0 && (C.onGround || this.coyote > 0)
        ? T.down && C.onGround && (C.groundCode === 2 || C.groundCode === 3 || C.groundCode === 20)
          ? ((C.dropThrough = 0.25), (C.y += 2), (this.jumpBuf = 0))
          : ((C.vy = -500 * (this.surface.quicksand ? 0.75 : 1) * (C.onGround && C.groundCode === 20 ? 1.25 : 1)),
            (this.selfJumpT = 0.8),
            (this.jumpBuf = 0),
            (this.coyote = 0),
            (this.jumpCutDone = !1),
            sound.play("jump"),
            this.host.fx.burst("dust", C.x, C.y, 3, 14209216))
        : R &&
          T.jump &&
          !C.onGround &&
          this.coyote <= 0 &&
          this.airJumps > 0 &&
          (this.airJumps--,
          (C.vy = -500 * 0.88),
          (this.selfJumpT = 0.8),
          (this.jumpBuf = 0),
          (this.jumpCutDone = !1),
          sound.play("jump", 1.25),
          this.host.fx.anim("ring", C.x, C.y - 2, { scale: 0.7, scaleY: 0.3, tint: 13691135 }),
          this.host.fx.burst("glow", C.x, C.y, 5, 13691135)),
        // 점프는 누르는 길이와 상관없이 항상 최대 높이 (키를 일찍 떼도 끊지 않는다)

        (C.vy = Math.min(PHYS.maxFall, C.vy + PHYS.gravity * S * (C.vy > 0 ? 1.15 : 1))));
      // 물: 천천히 가라앉고, 점프 키로 헤엄쳐 오른다 (걷는 속도도 느리다)
      if (C.inWater) {
        C.vy > 90 && (C.vy = 90);
        T.jump && C.vy > -240 && (C.vy = -240);
        const ms = a * 0.6;
        C.vx = Math.max(-ms, Math.min(ms, C.vx));
        this.airJumps = Math.max(this.airJumps, 1);
      }
      // 장치: 사다리·밧줄·덩굴 매달리기 · 짚라인 · 바람 기둥 · 물살 (forge/devices.js)
      FG.devMove && FG.devMove(this, C, T, S, a, h);
    }
    if (!E && this.hurtT <= 0) {
      (T.swap >= 0 && this.weapons.swap(T.swap), FG.wpnTier(this, () => this.weapons.update(S, T)));
      for (let a = 0; a < 4; a++) T.skills[a] && this.skills.cast(a, T);
    } else FG.wpnTier(this, () => this.weapons.update(S, { ...T, attack: !1, attackHeld: !1, special: !1 }));
    (this.skills.update(S),
      TP.move(this, C, S, () => this.host.collider.move(C, S)), // 티어 강화: 특수 · 기술 동작의 돌진 · 도약은 티어만큼 멀리 · 높이 (tierpow.js)
      SPX.afterMove(this, C, S), // 특수가 남긴 물건(차크람 · 볼트 발판 · 룬 원 …)과 발판 딛기
      C.onGround && !this.wasGround && C.vy >= 0 && this.host.fx.burst("dust", C.x, C.y, 3, 14209216), // 착지 소리는 sndgame.step (땅 재질 · 떨어진 속도)
      (this.wasGround = C.onGround),
      // 발 먼지는 달리기 디딤 장에서 (hero.js pick)
      (this.idleT = Math.abs(C.vx) < 5 && C.onGround ? this.idleT + S : 0),
      this.syncSprite());
  }
  spawnAfterimage() {
    const S = this.afterimages.find((T) => !T.visible);
    S &&
      (S.setPosition(this.body.x, this.body.y)
        .setFrame(this.sprite.frame.name)
        .setFlipX(this.facing < 0)
        .setVisible(!0)
        .setAlpha(0.5)
        .setTint(8429823),
      this.host.ph.tweens.add({ targets: S, alpha: 0, duration: 220, onComplete: () => S.setVisible(!1) }));
  }
  syncSprite() {
    const S = this.body, T = this.sprite, dt = this._dt ?? 0;
    this._dt = 0;
    // 발 맞춤 (⑥ 6-1): 그림만 보이는 땅 윤곽 높이에 맞춰 ±3px (충돌은 그대로)
    //   비탈 (12/19): 땅 계단을 고른 높이(slopeDy)로 그린다 — 걸은 거리만큼만 오르내려 톡톡 튀지 않는다. 뛰고 내릴 때는 0.1초에 걸쳐 섞는다
    const W = this.host.world;
    if (S.onGround && W?.slopeDy) {
      this._soff = W.slopeDy(S);
      const gap = this._vyo != null && this._sg >= 1 ? S.y + this._soff - this._vyo : 0, lim = 3 + Math.abs(S.vx) * dt; // 한 장면에 넘는 폭은 나눠 푼다
      Math.abs(gap) > lim && Math.abs(gap) < 30 && (this._serr = (this._serr ?? 0) - (gap - Math.sign(gap) * lim));
    }
    this._sg = Math.max(0, Math.min(1, (this._sg ?? 0) + (S.onGround ? dt : -dt) * 12));
    this._serr = (this._serr ?? 0) * Math.exp(-dt * 16);
    const sy = S.y + (this._soff ?? 0) * this._sg;
    this._vyo = sy;
    W?.footVis?.(this);
    this._fv = (this._fv ?? 0) + ((this._vdyF ?? 0) - (this._fv ?? 0)) * Math.min(1, dt * 7); // 윤곽 맞춤은 칸마다 ±3px 출렁이므로 천천히
    const vy = (this.visY = sy + this._serr) + this._fv, VD = (this.vdy = Math.round(vy) - Math.round(S.y));
    (T.setPosition(Math.round(S.x), Math.round(S.y) + VD),
      T.setFlipX(this.facing < 0),
      this.shadow.setPosition(S.x, S.y + VD).setVisible(S.onGround),
      this.iframes > 0 && this.dashT <= 0 && !this.dead
        ? T.setAlpha(Math.floor(this.iframes * 20) % 2 ? 0.5 : 1)
        : T.setAlpha(1));
    // 동작 고르기(hero.js pick: 땅·공중·속도·떨어진 높이·적 거리) → 재생기가 장을 정한다. 세 겹은 그리기 직전에 같은 장으로 따라간다
    const R = this.dead ? null : this.weapons.poseFrame(),
      f = FG.HERO.pick(this, dt, R);
    (T.frame.name !== f && T.setFrame(f), this.dead || this.weapons.updateVisual());
  }
  shift(S) {
    ((this.body.x -= S), (this.sprite.x -= S), (this.shadow.x -= S), this.skills.shift(S), this.weapons.updateVisual());
  }
  destroy() {
    (FG.HERO.detachLayers(this), this.sprite.destroy(), this.shadow.destroy(), this.weapons.destroy(), this.skills.destroy());
    for (const S of this.afterimages) S.destroy();
  }
}
