// 주인공 무기 다루기 (콤보 · 특수)
import { kickCorpsesRect } from "../forge/death.js";
import { safely } from "../forge/noflop.js";
import * as FG from "../forge/glue.js";
import * as SPX from "../forge/specials.js";
import * as TP from "../forge/tierpow.js";
import { CUR as FXCUR } from "../forge/fxtier.js";
import { TIER_POW } from "../forge/balance.js";
import { defField } from "./consts.js";
import { WEAPON_BY_ID, WEAPON_GRIP } from "./data/weapons.js";
import { save } from "./save.js";
import { sound } from "./sound.js";
import { clamp, lerp, rectsOverlap } from "./ui.js";
import { COMBAT, PHYS } from "./rules.js";
import { EVOLUTIONS, READY, WEAPON_HOLD, WEAPON_STATUS, weaponDamage, weaponLevelBonus } from "./stats.js";

export class WeaponSet {
  constructor(S) {
    defField(this, "slot", 0);
    defField(this, "ids", ["sword", null]);
    defField(this, "combo", 0);
    defField(this, "comboTimer", 0);
    defField(this, "cd", 0);
    defField(this, "cur", null);
    defField(this, "sp", null);
    defField(this, "specialCd", {});
    defField(this, "ws");
    defField(this, "ws2");
    defField(this, "shots", 0);
    defField(this, "def");
    defField(this, "lvl", 0);
    defField(this, "mods");
    defField(this, "meleeSwings", 0);
    defField(this, "evoSwings", 0);
    defField(this, "tierSwings", 0);
    this.p = S;
    const T = S.host.ph;
    ((this.ws = T.add.image(0, 0, "w_sword").setDepth(21)),
      (this.ws2 = T.add.image(0, 0, "w_dual").setDepth(18).setVisible(!1)),
      this.refresh());
  }
  get id() {
    return this.ids[this.slot] ?? this.ids[0];
  }
  get weapon() {
    return this.def;
  }
  get level() {
    return this.lvl;
  }
  refresh() {
    // 휘두르는 중 · 특수 동작 중에 장비가 바뀌면 그 동작을 끊고 시작한다 (옛 무기 동작이 새 무기에 남아 자세가 굳지 않게)
    const S = this.p.stats.loadout, was = this.ids?.[this.slot];
    ((this.ids = [S.weapons[0], S.weapons[1]]), this.ids[this.slot] || (this.slot = 0));
    this.ids[this.slot] !== was && ((this.cur || this.sp) && this.interrupt(), (this._pk = null));
    this.load();
  }
  load() {
    ((this.def = WEAPON_BY_ID[this.id]),
      (this.lvl = save.data.weapons[this.id] ?? 0),
      (this.mods = weaponLevelBonus(this.id, this.lvl)),
      this.ws.setTexture(`w_${this.id}`));
    FG.HERO.wantFamily(this.p, this); // 이 무기 계열 그림을 나눠서 굽는다 (아이템 고유 계열은 def.art로 고름)
    const S = WEAPON_GRIP[this.id] ?? [0.2, 0.5];
    this.grip = S; // 손잡이 자리 (뒤집을 때 원점을 맞춘다 — updateVisual)
    (this.ws.setOrigin(S[0], S[1]),
      this.ws2
        .setTexture(this.id === "gauntlet" ? "w_gauntlet" : "w_dual")
        .setOrigin(...(WEAPON_GRIP[this.id === "gauntlet" ? "gauntlet" : "dual"] ?? [0.2, 0.5])),
      this.ws2.setVisible(this.id === "dual" || this.id === "gauntlet"),
      (this.combo = 0),
      (this.cur = null));
  }
  swap(S) {
    !this.ids[S] ||
      S === this.slot ||
      this.sp ||
      ((this.slot = S),
      this.load(),
      sound.play("click"),
      this.p.host.fx.burst("glow", this.p.cx, this.p.cy, 6, this.def.look.accent));
  }
  specialCooldownMax(S = this.id) {
    const T = WEAPON_BY_ID[S],
      C = weaponLevelBonus(S, save.data.weapons[S] ?? 0);
    return T.special.cooldown * (1 - C.specialCdr) * Math.max(0.35, 1 - this.p.run.specialCdr);
  }
  evolved(S = this.id) {
    return this.p.run.evo.includes(`evo_${S}`) && this.id === S;
  }
  specialReady(S = this.id) {
    return (this.specialCd[S] ?? 0) <= 0;
  }
  interrupt() {
    (this.sp?.spec?.end?.(this._spx, this.sp), (this.cur = null), (this.sp = null), (this.combo = 0));
  }
  hide() {
    (this.ws.setVisible(!1), this.ws2.setVisible(!1));
  }
  attacking() {
    return !!this.cur || !!this.sp;
  }
  // 판정 중인가 (대시로 끊을 수 없는 구간)
  inActive() {
    const C = this.cur;
    return !!C && !C.step.projectile && C.t >= C.step.windup && C.t <= C.step.windup + C.step.active;
  }
  locksMovement() {
    return !!this.sp && ["flurry", "dashes", "pierce", "slam", "flurry2", "groundwave"].includes(this.sp.kind);
  }
  moveMult() {
    var S;
    return ((S = this.sp) == null ? void 0 : S.kind) === "whirl"
      ? 0.6
      : this.cur
        ? this.def.kind === "ranged" || this.def.kind === "magic"
          ? 0.55
          : this.cur.step.arc === "heavy" || this.cur.step.arc === "smash"
            ? 0.25
            : 0.5
        : 1;
  }
  baseDamage() {
    const S = this.p;
    let T = weaponDamage(S.stats, save.data, this.id) * S.atkMult() * (1 + S.run.weaponDmgPct);
    return (this.evolved("sword") && (T *= 1.2), S.buffVal("hunter") && this.def.kind === "ranged" && (T *= 1.3), T);
  }
  status() {
    const S = this.def.status ?? WEAPON_STATUS[this.id];
    if (S) return { ...S, chance: Math.min(1, S.chance + this.mods.statusChance) };
  }
  hitParams(S, T, C, E = "weapon") {
    const R = E === "special",
      h = R ? (1 + this.def.upgrade.specialPerLevel * this.lvl) * (1 + this.mods.specialPower) : 1;
    let m = this.status();
    return (
      this.mods.armorBreak > 0 &&
        Math.random() < this.mods.armorBreak &&
        (m = { type: "armorBreak", chance: 1, dur: 4, power: 0.5 }),
      {
        dmg: this.baseDamage() * S * h,
        element: this.p.run.infuse || this.def.element,
        knock: T.knockback,
        stagger: T.stagger * (1 + this.mods.stunDur),
        dir: C,
        source: E,
        status: m,
        critBonus: this.def.critBonus + this.mods.critChance,
        heavy: T.arc === "heavy" || T.arc === "smash",
        weaponId: this.id,
        pierceShield: this.id === "hammer" || this.id === "greatsword" || R,
      }
    );
  }
  hitRect(S, T, C, E, R, h, m = 99) {
    const t = this.p.host;
    let a = 0;
    for (const v of t.targets()) {
      if (v.dead || R.has(v) || a >= m) continue;
      const o = v.body;
      rectsOverlap(S, T, C, E, o.x - o.w / 2, o.y - o.h, o.w, o.h) &&
        (R.add(v), a++, t.hitTarget(v, { ...h, dir: o.x < this.p.cx ? -1 : 1 }), h.fzNo || FG.fzHit(this, v));
    }
    kickCorpsesRect(t, S, T, C, E, this.p.cx, R); // 시체도 맞아 날아간다 (death.js)
    return a;
  }
  hitRadius(S, T, C, E, R) {
    const h = this.p.host;
    let m = 0;
    for (const t of h.targets()) {
      if (t.dead || (E && E.has(t))) continue;
      const a = t.body,
        v = clamp(S, a.x - a.w / 2, a.x + a.w / 2),
        o = clamp(T, a.y - a.h, a.y);
      Math.hypot(v - S, o - T) <= C * TP.area() && (E == null || E.add(t), m++, h.hitTarget(t, { ...R, dir: a.x < S ? -1 : 1 }), R.fzNo || FG.fzHit(this, t));
    }
    return m;
  }
  update(S, T) {
    const C = this.p;
    ((this.cd -= S), (this.comboTimer -= S), this.comboTimer <= 0 && (this.combo = 0), FG.fzTick(this, S));
    for (const E of Object.keys(this.specialCd)) this.specialCd[E] = Math.max(0, this.specialCd[E] - S);
    if (this.sp) {
      this.updateSpecial(S, T);
      return;
    }
    if (T.special && this.specialReady() && C.dashT <= 0) {
      this.startSpecial(T);
      return;
    }
    // 누름 저장: 쉬는 시간이 ATK_BUFFER(0.15초) 남았을 때 누른 것은 받아 두었다가 끝나자마자 친다
    (T.attack && this.cd > 0 && this.cd <= FG.BAL.ATK_BUFFER && (this.abuf = FG.BAL.ATK_BUFFER), (this.abuf = Math.max(0, (this.abuf ?? 0) - S)));
    ((T.attack || T.attackHeld || this.abuf > 0) && this.cd <= 0 && C.dashT <= 0 && ((this.abuf = 0), this.startAttack(T)),
      this.cur && this.updateAttack(S));
  }
  aimAngle(S) {
    const T = this.p;
    return Math.atan2(S.aimY - (T.body.y - 14), S.aimX - T.cx);
  }
  startAttack(S) {
    const T = this.p,
      C = this.def.combo,
      // 간격·위력은 그대로, 앞당김·판정만 계열 비율로 (hero.js swingStep · balance.js SWING)
      E = FG.HERO.swingStep(this, C[this.combo % C.length], this.combo % C.length, C.length),
      R = this.aimAngle(S),
      h = Math.cos(R) >= 0 ? 1 : -1;
    T.facing = h;
    const m = T.atkSpeedMult() * (1 + this.mods.attackSpeed),
      t = E.interval / m;
    if (
      ((this.cur = {
        step: E,
        t: 0,
        dir: h,
        angle: R,
        fired: !1,
        hits: new Set(),
        fxDone: !1,
        idx: this.combo,
        total: t,
        a0: this.lastA ?? (WEAPON_HOLD[this.id] ?? { a: 0 }).a, // 휘두름 앞 장의 시작 각도 = 바로 전까지 보이던 각도
        vn: (this.vn = (this.vn ?? -1) + 1), // 공격 횟수: 한 타짜리 무기(활·석궁·지팡이)는 이걸로 그림 차례를 돈다
        dashAtk: this.combo === 0 && T.body.onGround && (T.dashFollowT ?? 9) < PHYS.dashTime + FG.HERO.DASH_ATK_WINDOW, // 대시 뒤 첫 타는 찌르기 자세
      }),
      (this.cd = t),
      (this.comboTimer = t + COMBAT.comboWindow),
      (this.combo = (this.combo + 1) % C.length),
      E.lunge && T.body.onGround && !globalThis.__touch?.active && (T.body.vx = h * E.lunge), // 모바일: 휘두를 때 앞으로 나가지 않는다 (12/16)
      this.evolved())
    ) {
      const a = ++this.evoSwings;
      if (
        (this.id === "sword" &&
          a % 3 === 0 &&
          T.host.projectiles.spawn(
            { sprite: "p_swordwave", speed: 420, life: 0.6, radius: 12, pierce: 99, trail: 16769152 },
            T.cx + h * 14,
            T.cy,
            h > 0 ? 0 : Math.PI,
            "player",
            { hit: this.hitParams(1.6, E, h) },
            { scale: 1.5, tint: 16771232 },
          ),
        this.id === "spear" &&
          a % 3 === 0 &&
          T.host.projectiles.spawn(
            { sprite: "p_bigbolt", speed: 640, life: 0.7, radius: 9, pierce: 99, trail: 16736320 },
            T.cx + h * 12,
            T.cy - 2,
            h > 0 ? 0 : Math.PI,
            "player",
            { hit: this.hitParams(1.4, E, h) },
            { scale: 1.3, tint: 16744544 },
          ),
        this.id === "gauntlet" && a % 4 === 0)
      ) {
        const v = T.cx + h * 18;
        (T.host.fx.anim("ring", v, T.cy, { scale: 2, tint: 16769184, blend: !0 }),
          T.host.fx.shake(3),
          sound.play("thud"),
          this.hitRadius(v, T.cy, 52, null, {
            ...this.hitParams(1.5, { knockback: 300, stagger: 0.6, arc: "heavy" }, h, "weapon"),
            source: "aoe",
          }));
      }
    }
    (T.run.waveEvery > 0 &&
      this.def.kind === "melee" &&
      !E.projectile &&
      ++this.meleeSwings % T.run.waveEvery === 0 &&
      T.host.projectiles.spawn(
        { sprite: "p_swordwave", speed: 380, life: 0.55, radius: 10, pierce: 4 },
        T.cx + h * 14,
        T.cy,
        h > 0 ? 0 : Math.PI,
        "player",
        { hit: this.hitParams(1, E, h) },
        { scale: 1.1, tint: 13166847 },
      ),
      this.tierWave(T, E, h),
      FG.SND.swing(this.id, E), // 소리 2단계: 무기 무게별 휘두름
      FG.fzSwing(this, this.cur)); // 융합 동작 (5단계)
  }
  // 티어 강화: 5티어부터 근접 휘두름 몇 번째마다 검기가 날아간다 (5 넷째 · 6~7 셋째 · 8 둘째 · 9 매번, balance.js TIER_POW.wave)
  tierWave(T, E, h) {
    const g = FXCUR.g, n = TP.waveEvery(g);
    if (!n || this.def.kind !== "melee" || E.projectile || ++this.tierSwings % n) return;
    const el = String(this.def.element ?? "").split(/[+_]/)[0], col = { fire: 0xffb060, ice: 0xa8e8ff, lightning: 0xfff080, poison: 0xb8f070, dark: 0xc090ff, light: 0xfff0b0, earth: 0xe0b880, wind: 0xb8f8d8, arcane: 0xc0b8ff }[el] ?? (g >= 9 ? 0xffe9a0 : 0xe8f0ff);
    T.host.projectiles.spawn(
      { sprite: "p_swordwave", speed: 300 + g * 20, life: 0.32 + g * 0.03, radius: 9, pierce: 99 },
      T.cx + h * 16, T.cy + (E.offsetY ?? 0), h > 0 ? 0 : Math.PI, "player",
      { hit: this.hitParams(E.power * TIER_POW.waveDmg, E, h) },
      { scale: 0.7 + g * 0.08, tint: col, __side: 1 },
    );
  }
  updateAttack(S) {
    const T = this.p,
      C = this.cur,
      E = C.step,
      R = T.atkSpeedMult() * (1 + this.mods.attackSpeed);
    C.t += S * Math.max(1, R * 0.9);
    const h = E.windup,
      m = E.active;
    // 휘두름이 시작될 때 앞으로 내딛는다 (balance.js STEP: 한손 6 · 두손 9 · 찌르기 10 … px, 활은 물러나며 쏘기)
    if (C.t >= h && !C.stepped) {
      C.stepped = !0;
      const v = FG.HERO.stepVel(this, C, PHYS.decelGround), b = T.body, d = C.dir;
      v && b.onGround && !(v > 0 && globalThis.__touch?.active) && (b.vx = v > 0 ? d * Math.max(d * b.vx, v) : d * v); // 모바일: 앞으로 내딛기 없음 (물러나기는 그대로)
    }
    if (E.projectile) {
      (!C.fired && C.t >= h && ((C.fired = !0), this.fireProjectile(C, E)), C.t > h + 0.12 && (this.cur = null));
      return;
    }
    if ((C.t >= h && !C.fxDone && ((C.fxDone = !0), this.strikeFx(C), FG.fzStrike(this, C)), C.t >= h && C.t <= h + m)) {
      const t = E.range * (1 + this.mods.range) * (this.evolved("spear") ? 1.4 : 1) * TP.range(), // 티어만큼 길게 (tierpow.js)
        a = E.back ?? 0,
        v = C.dir > 0 ? T.cx - a : T.cx - t,
        o = T.cy + (E.offsetY ?? 0),
        eh = E.height * TP.tall(),
        n = this.hitRect(v, o - eh / 2, t + a, eh, C.hits, this.hitParams(E.power, E, E.pull ? -C.dir : C.dir)); // pull: 걸어 당기는 타 — 내 쪽으로 밀린다
      (n > 0 && E.shake && T.host.fx.shake(E.shake),
        n >= 3 &&
          this.id === "greatsword" &&
          this.lvl >= 10 &&
          (this.specialCd[this.id] = Math.max(0, (this.specialCd[this.id] ?? 0) - 1)));
    }
    if (C.t > h + m + 0.08) {
      if (
        this.mods.comboWave > 0 &&
        C.idx === this.def.combo.length - 1 &&
        !C.fired &&
        ((C.fired = !0),
        this.id === "sword" &&
          T.host.projectiles.spawn(
            { sprite: "p_swordwave", speed: 360, life: 0.5, radius: 10, pierce: 3 },
            T.cx + C.dir * 14,
            T.cy,
            C.dir > 0 ? 0 : Math.PI,
            "player",
            { hit: this.hitParams(0.9, E, C.dir) },
            { scale: 1 },
          ),
        this.id === "hammer")
      )
        for (const t of [-1, 1])
          T.host.projectiles.spawn(
            { sprite: "shockwave", speed: 240, life: 0.45, radius: 10 },
            T.cx + t * 12,
            T.body.y,
            t > 0 ? 0 : Math.PI,
            "player",
            { hit: this.hitParams(1, E, t) },
            { ground: !0 },
          );
      (C.t >= C.total * 0.92 || C.t > h + m + 0.25) && (this.cur = null);
    }
  }
  fireProjectile(S, T) {
    const C = this.p,
      // 활 동작을 빌린 차크람: 화살 대신 손에 든 차크람 그림이 돌며 곧게 날아감
      E = this.id === "bow" && FG.throwsSelf(this.def) && C.host.ph.textures.exists("w_bow") ? { ...T.projectile, sprite: "w_bow", spin: !0, gravity: 0, speed: 460, life: 0.85, radius: 7 } : T.projectile,
      R = C.cx + Math.cos(S.angle) * 10,
      h = C.body.y - 14 + Math.sin(S.angle) * 8,
      m = this.hitParams(T.power, T, S.dir);
    this.shots++;
    let t = this.id === "bow" && this.lvl >= 10 && this.shots % 4 === 0 ? 3 : 1;
    (C.run.multishot > 0 && Math.random() < C.run.multishot && (t += 2), this.evolved("bow") && (t += 2));
    const a = this.evolved("crossbow");
    for (let v = 0; v < t; v++) {
      const o = S.angle + (v - (t - 1) / 2) * 0.12;
      FG.fzShot(this, S, C.host.projectiles.spawn(
        E,
        R,
        h,
        o,
        "player",
        { hit: m },
        {
          pierce: E !== T.projectile ? 99 : this.mods.pierce + (this.evolved("bow") ? 1 : 0),
          scale: E !== T.projectile ? 0.75 : void 0,
          tint: this.evolved() ? EVOLUTIONS[this.id].color : void 0,
          // 차크람: 끝까지 날아가거나 벽에 닿으면 손으로 돌아오며 다시 벤다 (설명 "갈 때 80%, 올 때 80%")
          onDone: E !== T.projectile
            ? (n) => {
                const dx = C.cx - n.x, dy = C.cy - n.y, L = Math.hypot(dx, dy);
                L > 14 && C.host.projectiles.spawn({ ...E, speed: 520, life: Math.min(1.2, L / 520), ignoreTerrain: !0 }, n.x, n.y, Math.atan2(dy, dx), "player", { hit: m }, { pierce: 99, scale: 0.75 });
              }
            : a
            ? (n) => {
                (C.host.fx.anim("explode", n.x, n.y, { scale: 1.4, tint: 16756832 }),
                  sound.play("explosion", 0.5),
                  this.hitRadius(n.x, n.y, 40, null, { ...m, source: "aoe", noCrit: !0 }));
              }
            : void 0,
        },
      )); // 융합: 쏜 투사체에 마법 싣기 (5단계)
    }
    (this.id === "staff" && C.host.fx.burst("glow", R, h, 4, 16752704),
      this.id === "crossbow" && ((C.body.vx -= S.dir * 60), C.host.fx.shake(1)));
  }
  strikeFx(S) {
    const T = this.p,
      C = S.step,
      E = T.host.fx,
      R = C.range * (1 + this.mods.range) * TP.range(),
      h = S.dir < 0,
      m =
        this.id === "scythe"
          ? 13672703
          : this.id === "greatsword"
            ? 16771264
            : this.id === "hammer"
              ? 16767136
              : void 0,
      t = T.cy + (C.offsetY ?? 0),
      FAMV = FG.HERO.famReady(T, FG.HERO.famOf(this)); // 계열 그림이 있으면 휘두름 잔상(hero.js drawSmear)이 베기 그림을 대신한다
    FAMV && FG.HERO.famStrike(this, S); // 아이템 고유 계열의 타격 효과 (flexwpn.js: 도끼 박힘 · 낫 풀베기 궤적)
    switch (C.arc) {
      case "slash":
        FAMV ||
        E.anim("fx_slash", T.cx + S.dir * R * 0.45, t, {
          flip: h,
          scale: R / 30,
          scaleY: S.idx % 2 ? -R / 30 : R / 30,
          tint: m,
        });
        break;
      case "heavy":
        FAMV || E.anim("fx_heavy", T.cx + S.dir * R * 0.35, t - 2, { flip: h, scale: R / 40, tint: m });
        break;
      case "smash":
        (FAMV || E.anim("fx_heavy", T.cx + S.dir * R * 0.35, t, { flip: h, scale: R / 40, rot: S.dir * 0.5, tint: m }),
          E.anim("fx_smash", T.cx + S.dir * R * 0.6, T.body.y - 12, { flip: h }),
          E.burst("chunk", T.cx + S.dir * R * 0.6, T.body.y - 2, 8, 11049080));
        break;
      case "thrust":
        E.anim("fx_thrust", T.cx + S.dir * 4, t, {
          flip: h,
          originX: h ? 1 : 0,
          scale: R / 60,
          tint: this.def.look.accent,
        });
        break;
      case "spin":
        FAMV || E.anim("fx_spin", T.cx, t, { scale: R / 34, flip: h, tint: m });
        break;
      case "twin":
        FAMV ||
        E.anim("fx_twin", T.cx + S.dir * R * 0.5, t + (S.idx % 2 ? 3 : -3), { flip: h, scale: R / 22 });
        break;
      case "punch":
        E.anim("fx_punch", T.cx + S.dir * (R - 4), t - 2, { scale: S.idx === 3 ? 1.6 : 0.9 });
        break;
    }
  }
  startSpecial(S) {
    const T = this.p,
      C = this.aimAngle(S),
      E = Math.cos(C) >= 0 ? 1 : -1;
    ((T.facing = E), (this.cur = null), (this.specialCd[this.id] = this.specialCooldownMax()));
    FG.legendSpecial(T);
    const R = {
        kind: "",
        t: 0,
        dur: 0,
        n: 0,
        i: 0,
        timer: 0,
        dir: E,
        angle: C,
        hits: new Set(),
        phase: 0,
        tx: S.aimX,
        ty: S.aimY,
      },
      h = this.mods.specialCount;
    // 아이템마다 고유 특수 (forge/specials.js) — 있으면 그것만
    const SPS = SPX.get(this.def);
    if (SPS) {
      this._spx ??= SPX.ctx(this, (n, v) => sound.play(n, v), FG.origSpecialPower);
      this.sp = { ...R, kind: "spx", spec: SPS, dur: SPS.dur ?? 2 };
      SPS.start(this._spx, this.sp, S);
      return;
    }
    switch (this.id) {
      case "sword":
        this.sp = { ...R, kind: "flurry", n: 5 + h, dur: (5 + h) * 0.08 + 0.12 };
        break;
      case "greatsword":
        ((this.sp = { ...R, kind: "groundwave", dur: 0.55 }), sound.play("swingHeavy"));
        break;
      case "dual":
        this.sp = { ...R, kind: "dashes", n: 3 + h, dur: (3 + h) * 0.17 };
        break;
      case "spear":
        this.sp = { ...R, kind: "pierce", dur: 0.32 };
        break;
      case "bow": {
        const m = 5 + h,
          t = this.hitParams(this.def.special.power, this.def.combo[0], E, "special");
        for (let a = 0; a < m; a++) {
          const v = C + (a - (m - 1) / 2) * 0.09;
          T.host.projectiles.spawn(
            this.def.combo[0].projectile,
            T.cx,
            T.body.y - 14,
            v,
            "player",
            { hit: t },
            { pierce: this.mods.pierce, speedMul: 1.1 },
          );
        }
        (sound.play("bow"), (T.castT = 0.2), (this.sp = null));
        return;
      }
      case "staff": {
        const m = clamp(S.aimX - T.cx, -230, 230),
          t = clamp(S.aimY - T.cy, -160, 160);
        this.sp = { ...R, kind: "blast", dur: 0.45, tx: T.cx + m, ty: T.cy + t };
        const a = 50 * (1 + this.mods.specialRadius),
          v = T.host.ph.add
            .image(this.sp.tx, this.sp.ty, "warncircle")
            .setDepth(30)
            .setScale(a / 32)
            .setTint(16748608)
            .setAlpha(0.8);
        (T.host.ph.tweens.add({
          targets: v,
          alpha: 0.2,
          duration: 120,
          yoyo: !0,
          repeat: 1,
          onComplete: () => v.destroy(),
        }),
          sound.play("magic"),
          (T.castT = 0.45));
        break;
      }
      case "hammer":
        ((this.sp = { ...R, kind: "slam", dur: 1.2, phase: T.body.onGround ? 0 : 1 }),
          T.body.onGround ? (T.body.vy = -430) : (T.body.vy = 300),
          sound.play("jump"));
        break;
      case "scythe":
        this.sp = { ...R, kind: "whirl", dur: 1.4 + h * 0.14 };
        break;
      case "crossbow": {
        const m = this.hitParams(this.def.special.power, { knockback: 420, stagger: 0.8, arc: "heavy" }, E, "special");
        (T.host.projectiles.spawn(
          { sprite: "p_bigbolt", speed: 760, life: 1.2, radius: 8, pierce: 99, trail: 16769152 },
          T.cx,
          T.body.y - 14,
          C,
          "player",
          { hit: m },
          {
            onDone:
              this.lvl >= 10
                ? (t) => {
                    (this.hitRadius(t.x, t.y, 48, null, { ...m, dmg: m.dmg * 0.6, source: "aoe" }),
                      T.host.fx.anim("explode", t.x, t.y, { scale: 2 }),
                      sound.play("explosion"));
                  }
                : void 0,
          },
        ),
          (T.body.vx -= E * 200),
          T.host.fx.shake(3),
          sound.play("shoot"),
          (T.castT = 0.25),
          (this.sp = null));
        return;
      }
      case "gauntlet":
        this.sp = { ...R, kind: "flurry2", n: 8, dur: 0.75 };
        break;
    }
  }
  overrideMovement(S) {
    const T = this.sp,
      C = this.p.body;
    if (!T) return !1;
    if (T.spec) return safely("특수 움직임 " + this.def?.id, () => T.spec.move(this._spx, T, S), () => (T.done = !0));
    switch (T.kind) {
      case "flurry":
        return ((C.vx = T.dir * 70), (C.vy = Math.min(200, C.vy + 1500 * S)), !0);
      case "flurry2":
        return ((C.vx = T.dir * 25), (C.vy = Math.min(200, C.vy + 1500 * S)), !0);
      case "groundwave":
        return ((C.vx *= 0.8), (C.vy = Math.min(400, C.vy + 1500 * S)), !0);
      case "dashes": {
        const E = T.t % 0.17 < 0.13;
        return ((C.vx = E ? T.dir * 480 : 0), (C.vy = 0), !0);
      }
      case "pierce":
        return ((C.vx = T.t > 0.07 ? T.dir * 620 : 0), (C.vy = 0), !0);
      case "slam":
        return (
          T.phase === 0 ? ((C.vy += 1500 * S), C.vy > -50 && ((T.phase = 1), (C.vy = 650))) : (C.vy = 700),
          (C.vx = T.dir * 60),
          !0
        );
    }
    return !1;
  }
  updateSpecial(S, T) {
    const C = this.sp,
      E = this.p,
      R = E.host.fx;
    C.t += S;
    if (C.spec) {
      // 특수 하나의 오류로 게임이 멈추지 않게 — 오류면 그 특수만 끝낸다 (noflop.js)
      (FG.specialTier(this, 1), safely("특수 " + this.def?.id, () => C.spec.tick(this._spx, C, S, T), () => ((C.done = !0), (E.body.vx = 0))), FG.specialTier(this, 0));
      (C.done || C.t >= C.dur) && ((this.sp = null), safely("특수 끝 " + this.def?.id, () => C.spec.end?.(this._spx, C)));
      return;
    }
    const h = this.def.special.power;
    switch (C.kind) {
      case "flurry": {
        if (((C.timer -= S), C.timer <= 0 && C.i < C.n)) {
          ((C.timer = 0.08), C.i++);
          const m = new Set();
          (this.hitRect(
            C.dir > 0 ? E.cx - 4 : E.cx - 44,
            E.cy - 18,
            48,
            36,
            m,
            this.hitParams(h, { knockback: 40, stagger: 0.25 }, C.dir, "special"),
          ),
            R.anim("fx_slash", E.cx + C.dir * 18, E.cy + (C.i % 2 ? -4 : 4), {
              flip: C.dir < 0,
              scaleY: C.i % 2 ? -0.9 : 0.9,
              scale: 0.9,
              tint: 12638463,
            }),
            sound.play("swing"));
        }
        break;
      }
      case "flurry2": {
        if (
          ((C.timer -= S),
          C.timer <= 0 &&
            C.i < C.n &&
            ((C.timer = 0.05),
            C.i++,
            this.hitRect(
              C.dir > 0 ? E.cx : E.cx - 30,
              E.cy - 12,
              30,
              24,
              new Set(),
              this.hitParams(h, { knockback: 10, stagger: 0.2 }, C.dir, "special"),
            ),
            R.anim("fx_punch", E.cx + C.dir * (18 + Math.random() * 8), E.cy - 4 + (Math.random() - 0.5) * 12, {
              scale: 0.7,
            }),
            sound.play("punch")),
          C.i >= C.n && C.phase === 0 && C.t > 0.5)
        ) {
          C.phase = 1;
          const m = 44 * (1 + this.mods.specialRadius);
          (this.hitRadius(
            E.cx + C.dir * 20,
            E.cy,
            m,
            null,
            this.hitParams(h * 4, { knockback: 380, stagger: 0.8, arc: "heavy" }, C.dir, "special"),
          ),
            R.anim("ring", E.cx + C.dir * 20, E.cy, { scale: m / 26, tint: 16769184 }),
            R.anim("fx_punch", E.cx + C.dir * 20, E.cy, { scale: 2.2 }),
            R.shake(4),
            sound.play("thud"));
        }
        break;
      }
      case "groundwave": {
        (C.phase === 0 &&
          C.t > 0.28 &&
          ((C.phase = 1),
          R.anim("fx_smash", E.cx + C.dir * 22, E.body.y - 12, { flip: C.dir < 0, scale: 1.4 }),
          R.shake(4),
          sound.play("thud"),
          R.burst("chunk", E.cx + C.dir * 22, E.body.y - 2, 12, 11049080),
          this.spawnWave(C.dir, h)),
          C.phase === 1 && C.t > 0.43 && ((C.phase = 2), this.spawnWave(C.dir, h * 0.8)));
        break;
      }
      case "dashes": {
        const m = Math.floor(C.t / 0.17);
        (m !== C.i && ((C.i = m), (C.hits = new Set()), sound.play("dash")),
          (E.iframes = Math.max(E.iframes, 0.1)),
          this.hitRect(
            E.cx - 16,
            E.cy - 16,
            32,
            32,
            C.hits,
            this.hitParams(h, { knockback: 60, stagger: 0.3 }, C.dir, "special"),
          ),
          C.t % 0.17 < 0.02 && R.anim("fx_twin", E.cx, E.cy, { flip: C.dir < 0, scale: 1.2 }));
        break;
      }
      case "pierce": {
        ((E.iframes = Math.max(E.iframes, 0.1)),
          C.t > 0.07 &&
            (this.hitRect(
              E.cx - (C.dir > 0 ? 30 : 34),
              E.cy - 10,
              64,
              20,
              C.hits,
              this.hitParams(h, { knockback: 200, stagger: 0.5 }, C.dir, "special"),
            ),
            C.phase === 0 &&
              ((C.phase = 1),
              R.anim("fx_thrust", E.cx, E.cy, {
                flip: C.dir < 0,
                originX: C.dir < 0 ? 1 : 0,
                scale: 1.6,
                tint: 16765088,
                follow: void 0,
              }),
              sound.play("dash"))));
        break;
      }
      case "blast": {
        if (C.phase === 0 && C.t > 0.35) {
          C.phase = 1;
          const m = 50 * (1 + this.mods.specialRadius),
            t =
              this.lvl >= 10
                ? { type: "chill", chance: 1, dur: 2.5, power: 0.4 }
                : { type: "burn", chance: 0.8, dur: 3, power: 0.3 };
          (this.hitRadius(C.tx, C.ty, m, null, {
            ...this.hitParams(h, { knockback: 220, stagger: 0.5 }, C.dir, "special"),
            status: t,
            source: "aoe",
          }),
            R.anim("explode", C.tx, C.ty, { scale: m / 20, tint: this.lvl >= 10 ? 10543359 : void 0 }),
            R.anim("ring", C.tx, C.ty, { scale: m / 24, tint: 16760960 }),
            R.burst("glow", C.tx, C.ty, 20, 16744512),
            R.shake(4),
            sound.play("explosion"));
        }
        break;
      }
      case "slam": {
        if (C.phase === 1 && E.body.onGround) {
          C.phase = 2;
          const m = 56 * (1 + this.mods.specialRadius);
          (this.hitRadius(E.cx, E.body.y - 8, m, null, {
            ...this.hitParams(h, { knockback: 260, stagger: 1.2, arc: "smash" }, C.dir, "special"),
            knockUp: 200,
          }),
            R.anim("ring", E.cx, E.body.y - 6, { scale: m / 26, scaleY: m / 60, tint: 16769184 }),
            R.anim("fx_smash", E.cx, E.body.y - 12, { scale: m / 30 }),
            R.burst("chunk", E.cx, E.body.y - 2, 18, 11049080),
            R.shake(6),
            R.stop(0.08),
            sound.play("thud", 1.4),
            (C.dur = C.t + 0.15));
        }
        break;
      }
      case "whirl": {
        ((C.timer -= S),
          C.timer <= 0 &&
            ((C.timer = 0.13),
            this.hitRadius(E.cx, E.cy, 54, null, this.hitParams(h, { knockback: 80, stagger: 0.2 }, C.dir, "special")),
            R.anim("fx_spin", E.cx, E.cy, { scale: 1.5, tint: 13672703, flip: C.i++ % 2 === 0 }),
            sound.play("swing")));
        break;
      }
    }
    C.t >= C.dur && ((this.sp = null), (C.kind === "pierce" || C.kind === "dashes") && (E.body.vx = C.dir * 120));
  }
  spawnWave(S, T) {
    const C = this.p,
      E = 190 * (1 + this.mods.specialRadius);
    C.host.projectiles.spawn(
      { sprite: "shockwave", speed: 300, life: E / 300, radius: 12 },
      C.cx + S * 16,
      C.body.y,
      S > 0 ? 0 : Math.PI,
      "player",
      { hit: this.hitParams(T, { knockback: 200, stagger: 0.6, arc: "heavy" }, S, "special") },
      { ground: !0, pierce: 99, scale: 1.2 },
    );
  }
  thornBurst() {
    const S = this.p;
    (this.hitRadius(S.cx, S.cy, 40, null, {
      dmg: S.stats.atk * 1.2 * S.atkMult(),
      element: "phys",
      knock: 120,
      stagger: 0.2,
      dir: 1,
      source: "thorns",
      noCrit: !0,
    }),
      S.host.fx.anim("ring", S.cx, S.cy, { scale: 1.4, tint: 10535008 }));
  }
  poseFrame() {
    // 무기 계열 장 (hero.js · heroatk.js): 다 구워졌으면 그걸 쓰고, 아니면 아래 옛 장
    const AF = FG.HERO.atkFrame(this, this.p);
    if (AF) return AF.f;
    if (this.sp) {
      const C = this.sp.kind;
      return C === "blast"
        ? this.sp.t < 0.2
          ? 21
          : 22
        : C === "dashes" || C === "pierce"
          ? 12
          : C === "slam"
            ? this.sp.phase < 2
              ? 13
              : 15
            : C === "groundwave"
              ? this.sp.phase === 0
                ? 13
                : 14
              : Math.floor(this.sp.t / 0.08) % 2
                ? 14
                : 15;
    }
    if (!this.cur) return null;
    const S = this.cur,
      T = S.step;
    return T.projectile ? (S.t < T.windup ? 21 : 22) : S.t < T.windup ? 13 : S.t < T.windup + T.active ? 14 : 15;
  }
  updateVisual() {
    const S = this.p,
      BY = S.body.y + (S.vdy ?? 0); // 발 맞춤만큼 무기도 (⑥ 6-1)
    if (S.dead) {
      this.hide();
      return;
    }
    const T = S.facing,
      C = this.id,
      HO = FG.HERO.holdOf(this), // 아이템 고유 쥐는 법 (heroatk2.js HOLD_ART)
      E = HO ?? WEAPON_HOLD[C] ?? { a: 0 },
      R = Number(S.sprite.frame.name) || 0,
      HH = FG.HERO.HANDS,
      h = HH[R] ?? HH[0],
      hb = FG.HERO.HANDS_B[R] ?? h,
      m = S.body.x + (T > 0 ? h[0] - 24 : 23 - h[0]),
      t = BY - 48 + h[1];
    let a = E.a,
      v = m,
      o = t,
      n = !!E.behind,
      i = E.a,
      e = m - T * 4,
      r = t + 1,
      l = C === "dual" || C === "gauntlet";
    const s = S.body.x + T * 2,
      u = BY - 15,
      PZ = FG.HERO.POSES[R],
      // 등에 멘 무기는 몸통을 따라 움직인다 (몸통 기울기·높이)
      tdx = PZ ? PZ.x - 20 : 0,
      tdy = PZ ? PZ.y - 31 : 0;
    (E.behind && !this.cur && !this.sp && ((v = S.body.x - T * 3 + T * (E.dx ?? 0) + T * tdx), (o = BY - 16 + (E.dy ?? 0) + tdy)),
      // 전투 대기: 무기를 앞으로 든다 (등에 멘 큰 무기도 손에 쥔다)
      PZ?.ready && !this.cur && !this.sp && C !== "gauntlet" && ((a = HO?.ready ?? READY[C] ?? a), (v = m), (o = t), (n = !1)),
      C === "gauntlet" && !this.cur && !this.sp && ((v = m), (o = t), (a = 0), this.def?.name === "맨주먹" && ((o -= 3), (r -= 3)))); // 맨주먹은 평소 주먹을 3칸 위로 (2026-11-29)
    const d = this.cur;
    if (d) {
      const c = d.step,
        p = c.windup,
        g = c.active,
        y = clamp(d.t / Math.max(0.01, p), 0, 1),
        x = clamp((d.t - p) / Math.max(0.01, g + 0.04), 0, 1);
      switch (((n = !1), (v = s), (o = u), c.arc)) {
        case "slash":
          ((a = d.t < p ? lerp(E.a, -2, y) : lerp(-2, 1.3, Math.sqrt(x))),
            d.idx % 2 && (a = d.t < p ? lerp(E.a, 1.6, y) : lerp(1.6, -1.4, Math.sqrt(x))));
          break;
        case "heavy":
          a = d.t < p ? lerp(E.a, -2.6, y) : lerp(-2.6, 1.3, Math.sqrt(x));
          break;
        case "smash":
          ((a = d.t < p ? lerp(-1.5, -3, y) : lerp(-3, 1.45, x * x * 0.4 + x * 0.6)), (o = u - 2));
          break;
        case "thrust":
          ((a = d.idx === 2 ? (d.t < p ? -1.8 : lerp(-1.8, 1, Math.sqrt(x))) : 0),
            (v = s + (d.t < p ? -5 * y : -5 + 16 * Math.sin(x * Math.PI))),
            (o = u + 1));
          break;
        case "spin":
          a = d.t < p ? lerp(E.a, -3, y) : -3 + x * Math.PI * 2;
          break;
        case "twin": {
          const w = d.idx % 2 === 0,
            M = d.t < p ? -3 * y : 10 * Math.sin(x * Math.PI);
          ((a = -0.15), (v = s + (w ? M : 0)), (o = u + 1), (i = 0.25), (e = s - T * 2 + (w ? 0 : M)), (r = u + 4));
          break;
        }
        case "punch": {
          const w = d.idx % 2 === 0,
            M = d.t < p ? -2 : 12 * Math.sin(x * Math.PI) * (d.idx === 3 ? 1.3 : 1);
          ((a = d.idx === 3 ? -0.6 : 0),
            (v = s + 2 + (w || d.idx === 3 ? M : 0)),
            (o = u + (d.idx === 3 ? -2 : 1)),
            (i = 0),
            (e = s - 2 + (!w && d.idx !== 3 ? M : 0)),
            (r = u + 3));
          break;
        }
        case "shot":
        case "bolt": {
          const w = T > 0 ? d.angle : Math.PI - d.angle;
          ((a = w), (v = s + Math.cos(w) * 4), (o = u + Math.sin(w) * 4), c.arc === "bolt" && d.t > p && (v -= 3));
          break;
        }
        case "cast": {
          const w = T > 0 ? d.angle : Math.PI - d.angle;
          a = d.t < p ? lerp(-1.4, -2, y) : w;
          break;
        }
      }
    } else if (this.sp) {
      ((n = !1), (v = s), (o = u));
      const c = this.sp;
      switch (c.kind) {
        case "flurry":
          a = c.i % 2 ? 1.2 : -1.5;
          break;
        case "dashes":
          ((a = 0), (i = 0.2), (e = s - 2), (r = u + 3));
          break;
        case "pierce":
          ((a = 0), (v = s + 6));
          break;
        case "groundwave":
          a = c.phase === 0 ? -2.7 : 1.45;
          break;
        case "slam":
          a = c.phase < 2 ? -2.9 : 1.5;
          break;
        case "whirl":
          a = c.t * 18;
          break;
        case "blast":
          a = -1.9;
          break;
        case "flurry2": {
          const p = 10 * Math.abs(Math.sin(c.t * 40));
          ((v = s + 2 + p), (i = 0), (e = s + 10 - p), (r = u + 3));
          break;
        }
      }
    }
    // 무기 계열 장: 무기를 지금 장의 손에 쥐고, 각도는 앞 장 → 이 장으로 이어 돌린다 (hero.js weaponPose)
    const AP = FG.HERO.weaponPose(this, S);
    if (AP) {
      const hx = S.body.x + (T > 0 ? AP.hand[0] - 24 : 23 - AP.hand[0]), hy = BY - 48 + AP.hand[1];
      ((v = hx), (o = hy), (a = AP.a), (n = AP.back), (i = AP.a2));
      ((e = S.body.x + (T > 0 ? AP.handB[0] - 24 : 23 - AP.handB[0])), (r = BY - 48 + AP.handB[1]));
      FG.HERO.drawSmear(this, S, AP, hx, hy);
    } else this.smearG?.clear();
    this.ws.scaleX = AP ? AP.sx : 1;
    // 날 뒤집기: 계열 장이 정함(w.flip) · 쉴 때는 쥐는 법(HO.flip) · 옛 대낫은 쉴 때 뒤집음
    const FLIP = AP ? !!AP.flip : HO ? !!HO.flip && !d && !this.sp : C === "scythe" && !d && !this.sp && FG.baseArtOf(this.def) !== "W09",
      FY = (T < 0) !== FLIP;
    this.lastA = a;
    const f = (c) => (T > 0 ? c : Math.PI - c);
    if (this.evolved()) {
      const c = EVOLUTIONS[this.id].color;
      (this.ws.setTint(c), this.ws2.setTint(c));
    } else (this.ws.clearTint(), this.ws2.clearTint());
    if (
      (this.ws
        .setVisible(!this.sheathed && !S.stow && !S.wThrown) // 무기 투척(skillfx) 중 · 귀환 중에는 무기를 집어넣는다 (glue sheathed) · 사다리·헤엄·상자 동작 중에도 숨김 (hero.js stow)
        .setPosition(Math.round(v), Math.round(o))
        .setRotation(f(a))
        // 대낫: 쉴 때 · 겨눌 때는 날을 뒤집어 날이 얼굴 앞으로 늘어지지 않게 (멘 때 = 날이 등 뒤로 · 겨눌 때 = 날이 앞쪽 아래로)
        .setFlipY(FY)
        // Phaser는 그림 한가운데를 축으로 뒤집는다 → 손잡이가 가운데가 아닌 무기(대낫 등)는 원점 y를 거울로 옮겨야 손에 맞는다
        .setOrigin(this.grip?.[0] ?? this.ws.originX, FY ? 1 - (this.grip?.[1] ?? 0.5) : this.grip?.[1] ?? 0.5)
        .setDepth(n ? 19 : 20.4), // 몸(20)과 앞팔(20.7) 사이: 손가락이 손잡이를 감싼다
      l)
    ) {
      // 쉴 때 둘째 무기는 뒷손에 (hero.js 뒷손 좌표)
      const c = d || this.sp || AP ? e : S.body.x + (T > 0 ? hb[0] - 24 : 23 - hb[0]);
      this.ws2
        .setVisible(!this.sheathed && !S.stow && !S.wThrown)
        .setPosition(Math.round(c), Math.round(d || this.sp || AP ? r : BY - 48 + hb[1]))
        .setRotation(f(i))
        .setFlipY(T < 0)
        .setDepth(18);
    } else this.ws2.setVisible(!1);
    !AP && T < 0 && (d || this.sp) && ((this.ws.x = Math.round(2 * s - v)), l && (this.ws2.x = Math.round(2 * s - e)));
    C === "bow" && FG.HERO.drawBowString(this, S, AP, this.ws.x, this.ws.y); // 활 시위·걸린 화살 (무기 자리·각도가 정해진 뒤)
    // 채찍 줄 · 사슬낫 사슬과 사슬 끝 낫 (flexwpn.js)
    FG.HERO.flexDraw(this, S, AP);
  }
  destroy() {
    (this.ws.destroy(), this.ws2.destroy(), this.smearG?.destroy(), this.bowG?.destroy(), this.flexG?.destroy());
  }
}
