// 적(Enemy)
import * as FG from "../forge/glue.js";
import * as DE from "../forge/death.js";
import { FONT_TINY, TILE, WORLD_PX_H, defField } from "./consts.js";
import { AFFIXES, MONSTER_BY_ID } from "./data/monsters.js";
import { save } from "./save.js";
import { sound } from "./sound.js";
import { approach, clamp, rectsOverlap } from "./ui.js";
import { zoneScaling } from "./rules.js";
import { makeBody } from "./world.js";
import { StatusEffects } from "./status.js";

export class Enemy {
  constructor(S, T, C, E, R, h = {}) {
    defField(this, "kind", "enemy");
    defField(this, "def");
    defField(this, "body");
    defField(this, "sprite");
    defField(this, "label");
    defField(this, "hp");
    defField(this, "maxHp");
    defField(this, "atk");
    defField(this, "baseDef");
    defField(this, "speed");
    defField(this, "windup");
    defField(this, "cooldown");
    defField(this, "statuses", new StatusEffects());
    defField(this, "state", "idle");
    defField(this, "st", 0);
    defField(this, "cd", 0);
    defField(this, "facing", -1);
    defField(this, "homeX");
    defField(this, "dead", !1);
    defField(this, "removed", !1);
    defField(this, "traits");
    defField(this, "isElite");
    defField(this, "rare");
    defField(this, "stunT", 0);
    defField(this, "flashT", 0);
    defField(this, "sinceHit", 99);
    defField(this, "aggro", !1);
    defField(this, "heavy");
    defField(this, "diff");
    defField(this, "summons", []);
    defField(this, "buffT", 0);
    defField(this, "hitDone", !1);
    defField(this, "contactDone", !1);
    defField(this, "aux", 0);
    defField(this, "aux2", 0);
    defField(this, "tx", 0);
    defField(this, "ty", 0);
    defField(this, "traitT", {});
    defField(this, "dashT", 0);
    defField(this, "hoverPh", Math.random() * 6);
    defField(this, "warn");
    defField(this, "life", 0);
    defField(this, "opts");
    defField(this, "hpBg");
    defField(this, "hpFg");
    var o, n;
    ((this.host = S),
      (this.def = MONSTER_BY_ID[T]),
      (this.opts = h),
      // 맵 안 깊이 (거점 쪽 0 → 먼 쪽 1): 얕은 곳에서는 정예가 안 나온다
      (this.depthF = h.grad ? FG.depthFrac(S, C, E) : null),
      (this.traits = this.depthF != null && this.depthF < FG.BAL.DEPTH_GRAD.eliteFrom ? [] : h.traits ?? []),
      (this.isElite = this.traits.length > 0),
      (this.rare = this.traits.length > 1),
      (this.diff = zoneScaling(R)));
    const m = this.def,
      t = this.diff,
      a = this.isElite ? (this.rare ? 4 : 2.6) : 1;
    // 하드 밸런스: 적 하나하나가 강하다 (체력 x2.6 · 공격 x1.6, 대신 수는 적게)
    // 세기는 balance.js가 구역 단계로 정한다 (불려 나온 것은 체력 0.7)
    const fb = FG.foeBal(T, R, MONSTER_BY_ID);
    // 개체값: 크기를 정규분포로 (보스·불려 나온 것은 1). 클수록 체력·공격↑ 속도↓ — 숫자는 balance.js SIZE_IV
    const IV = FG.BAL.SIZE_IV, ivOn = !(h.boss || h.summoned || m.boss), sz = (this.size = ivOn && !this.isElite ? FG.BAL.rollSize(this.depthF != null ? FG.BAL.depthMul("size", this.depthF) : 0) : 1);
    const dg = (k) => (this.depthF != null ? FG.BAL.depthMul(k, this.depthF) : 1);
    ((this.maxHp = Math.max(1, Math.round(fb.hp * a * (h.summoned ? 0.7 : 1) * Math.pow(sz, IV.hp) * dg("hp")))),
      (this.hp = Math.max(1, Math.round(this.maxHp * (h.hpRatio ?? 1)))),
      (this.atk = fb.atk * (this.isElite ? 1.35 : 1) * Math.pow(sz, IV.atk) * dg("atk")),
      (this.baseDef = fb.def + (this.traits.includes("armored") ? 30 : 0)),
      // 템포 (balance.js FOE_TEMPO): 이동 빠르게 · 옛 틀 몬스터의 예고 · 대기도 짧게
      (this.speed = m.speed * t.speedMult * (this.traits.includes("frenzy") ? 1.4 : 1) * Math.pow(sz, IV.speed) * FG.BAL.FOE_TEMPO.move),
      (this.windup = (m.windup * t.windupMult * (this.traits.includes("frenzy") ? 0.85 : 1)) / FG.BAL.FOE_TEMPO.act),
      (this.cooldown = (m.cooldown * (this.traits.includes("frenzy") ? 0.7 : 1)) * FG.BAL.FOE_TEMPO.cd),
      (this.heavy = this.traits.includes("armored") ? 1 : (m.heavy ?? 0)));
    // 정예는 늘 최대 크기 (balance.js ELITE_LOOK) — 능력치 · 보상은 크기 1로 셈
    const v = (this.isElite ? FG.BAL.ELITE_LOOK.scale : sz) * (m.frScale ?? 1);
    if (
      ((this.body = makeBody(C, E, m.w * v, m.h * v)),
      (this.homeX = C),
      (this._hy = E),
      (FG.foeEnsure(S, T), (this.sprite = S.add.sprite(C, E, `e_${T}`, 0).setOrigin(0.5, 1).setDepth(10).setScale(v))),
      // 색감 개체값: 기본 색을 개체 tint로. 번쩍임·얼음 등이 clearTint를 불러도 개체 색으로 돌아온다
      this.isElite && this.eliteLook(),
      ivOn && !this.isElite && ((this.ivTint = FG.BAL.rollTint()), ((sp, c, clr) => ((sp.clearTint = () => (clr.call(sp), sp.setTint(c), sp)), sp.setTint(c)))(this.sprite, this.ivTint, this.sprite.clearTint)),
      (this.cd = 0.5 + Math.random() * this.cooldown),
      // 옛 엔진의 숨기·땅속 상태는 옛 적만: 새 몬스터(foe)는 행동 스크립트가 직접 숨는다.
      //   (새 몬스터에 붙으면 상태가 영영 안 바뀌어 "맞지도 않고 알아채지도 않는" 몬스터가 됐다 — 2026-11-29)
      !m.foe && m.ai === "ambush" && (this.state = "hidden"),
      !m.foe && m.ai === "burrower" && ((this.state = "burrowed"), this.sprite.setVisible(!1)),
      this.isElite)
    ) {
      const i = AFFIXES[this.traits[0]];
      const e = `${this.traits.map((r) => AFFIXES[r].name).join("·")} ${m.name}`;
      (this.label = void 0), !1 && S.add
        .text(C, E, e, {
          fontFamily: FONT_TINY,
          fontSize: "8px",
          color: this.rare ? "#ffa040" : "#ffd84a",
          stroke: "#140e18",
          strokeThickness: 3,
        })
        .setOrigin(0.5, 1)
        .setDepth(11);
    }
    if (m.ai === "golden") {

      ((this.state = "flee"), (this.aux = 16));
    }
    for (const i of this.traits) this.traitT[i] = 2 + Math.random() * 3;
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
    return (
      (this.isBoss && this.host.bossIntro) || // ④ 구역 보스: 들어감 · 단계 전환 동안
      this.state === "burrowed" || (this.def.ai === "blinker" && this.state === "windup" && this.st > this.windup * 0.4)
    );
  }
  hpRatio() {
    return this.hp / this.maxHp;
  }
  blocks(S) {
    if (this.def.foe) return FG.foeBlocks(this, S);
    return this.def.ai !== "shield" ||
      this.stunT > 0 ||
      S.pierceShield ||
      this.statuses.has("armorBreak") ||
      this.state === "attack"
      ? !1
      : S.dir === -this.facing;
  }
  receive(S, T, C) {
    if (this.dead) return 0;
    // 마지막 타의 속성 · 방향 (죽음 모양 — death.js)
    C && ((this._lastEl = C.element), C.dir && (this._lastDir = C.dir));
    this.def.foe && (S = FG.foeDamage(this, S, C));
    this._stoneUntil > this.host.time.now && ((S *= 0.5), this.host.fx.burst("chunk", this.cx, this.cy, 3, 9073770));
    ((S = Math.max(1, Math.round(S))),
      (this.hp -= S),
      (this.sinceHit = 0),
      (this.aggro = !0),
      // 2026-12-11: 맞아도 몸을 하얗게 번쩍이지 않는다
      this.state === "hidden" && this.reveal());
    // 공격 중인 새 몬스터(fz.armorT): 밀림·버팀 깎임이 줄어든다 — 휘두르는 적을 툭 쳐서 끊을 수 없다
    const armd = this.def.foe && this.fz?.armorT > 0 ? 0.35 : 1;
    const E = (1 - this.heavy) * armd;
    if (
      (C.knock > 0 &&
        E > 0 &&
        ((this.body.vx = C.dir * C.knock * E * 0.8), C.knockUp && !this.def.flying && armd === 1 && (this.body.vy = -C.knockUp * E)),
      this.def.foe && FG.foeFlinch(this, C),
      C.stagger > 0 && this.def.ai !== "golden" && !this.isBoss)
    ) {
      // 버티기 게이지 (구역 보스는 따로: 피해 몫마다 무릎 — bossroom.js): 충격이 쌓여 넘칠 때만 경직 (가벼운 공격은 스킬을 끊지 못한다)
      const now = this.host.time.now, guard = (this._poiseUntil ?? 0) > now;
      const R = C.stagger * (1 - this.heavy * 0.6) * (this.isElite ? 0.6 : 1) * armd;
      const cap = (this.isElite ? (this.rare ? 3.2 : 2.4) : 1.1) * (this.traits.includes("armored") ? 1.6 : 1) * (1 + this.heavy);
      this._poiseDmg = (this._poiseDmg ?? 0) + (guard ? R * 0.25 : R);
      if (R > 0.05 && this._poiseDmg >= cap) {
        this._poiseDmg = 0;
        // 새 몬스터: 크게 비틀거림 / 강타면 엉덩방아 (그림이 있는 몬스터만, 길이는 glue가 정한다)
        this.stunT = Math.max(this.stunT, (this.def.foe && FG.foeBreak(this, C)) || Math.max(0.35, R));
        this._poiseUntil = now + 1600;
        this.host.fx?.burst?.("glow", this.cx, this.cy - 6, 6, 16777215);
        this.state === "windup" && (this.setState("recover", 0.2), this.clearWarn());
      }
    }
    return (this.hp <= 0 && this.die(), S);
  }
  reveal() {
    ((this.state = "reveal"),
      (this.st = 0.35),
      (this.body.vy = -160),
      sound.play("warn"),
      this.host.fx.burst("dust", this.cx, this.body.y, 6, 11575440));
  }
  die() {
    var T, C, E;
    if (this.dead) return;
    this.def.foe && FG.foeDie(this);
    ((this.dead = !0), this.clearWarn(), this.host.onEnemyKilled(this), FG.SND.foeDie(this));
    const S = this.host.fx;
    // 재질 · 속성별 죽음 (death.js): 주검 그림이 따로 움직이고 몸은 숨긴 뒤 지운다. 안 되면 옛 하얀 납작 사라짐
    const dead = DE.start(this.host, this);
    ((T = this.hpBg) == null || T.setVisible(!1),
      (C = this.hpFg) == null || C.setVisible(!1),
      dead
        ? this.host.time.delayedCall(260, () => this.remove())
        : (void S, // 그림이 없을 때: 효과 없이 조용히 사라짐
          this.host.tweens.add({ targets: this.sprite, alpha: 0, duration: 260, onComplete: () => this.remove() })),
      (E = this.label) == null || E.destroy(),
      (this.label = void 0));
  }
  // 정예 색: 색상을 크게 돌리고 채도 · 밝기를 올린다 (WebGL 색 행렬 · 캔버스면 진한 tint로 대신)
  eliteLook() {
    const L = FG.BAL.ELITE_LOOK, sp = this.sprite, k = (this.def.id + this.traits.join("")).split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const hue = L.hues[(k + Math.floor(Math.random() * 2)) % L.hues.length];
    this.eliteHue = hue;
    try {
      const cm = sp.postFX?.addColorMatrix?.();
      if (cm) return cm.hue(hue), cm.saturate(L.sat, !0), cm.brightness(L.bright, !0);
    } catch {}
    const c = [0x70ff90, 0x80c8ff, 0xc890ff, 0xff9060, 0xff80c0, 0xffe070][L.hues.indexOf(hue)] ?? 0xffa0a0;
    ((clr) => ((sp.clearTint = () => (clr.call(sp), sp.setTint(c), sp)), sp.setTint(c)))(sp.clearTint);
  }
  remove() {
    var S, T, C;
    this.removed ||
      ((this.removed = !0),
      (this.dead = !0),
      this.clearWarn(),
      this.sprite.destroy(),
      (S = this.label) == null || S.destroy(),
      (T = this.hpBg) == null || T.destroy(),
      (C = this.hpFg) == null || C.destroy(),
      (this.hpBg = this.hpFg = void 0));
  }
  setState(S, T = 0) {
    ((this.state = S), (this.st = T), (this.hitDone = !1), (this.contactDone = !1));
  }
  clearWarn() {
    this.warn && (this.warn.destroy(), (this.warn = void 0));
  }
  // 공격 범위 빨간 표시는 쓰지 않는다 (2026-11-28 사용자 요청) — 몬스터의 준비 동작으로 읽는다
  showWarn(S, T, C, E = "warn", R) {
    this.clearWarn();
  }
  hit(S, T, C, E, R = 1) {
    let h = E ?? this.def.status;
    this.traits.includes("flame") && (h = { type: "burn", chance: 1, dur: 3, power: 0.25 });
    const m = this.host.player;
    this.host.hurtPlayer({
      dmg: this.atk * S * (this.buffT > 0 ? 1.3 : 1),
      element: C ?? this.def.element ?? "phys",
      status: h,
      knock: R,
      dir: m.cx < this.cx ? -1 : 1,
      melee: T,
      srcX: this.cx,
      attacker: this,
    });
  }
  playerInRect(S, T, C, E) {
    const R = this.host.player.body;
    return !this.host.player.dead && rectsOverlap(S, T, C, E, R.x - R.w / 2, R.y - R.h, R.w, R.h);
  }
  contact(S) {
    if (this.contactDone) return;
    const T = this.body;
    this.playerInRect(T.x - T.w / 2 - 2, T.y - T.h, T.w + 4, T.h) && ((this.contactDone = !0), this.hit(S, !0));
  }
  fire(S = 0, T = 1, C = 0.18) {
    const E = this.def,
      R = this.host.player,
      h = E.projectile,
      m = this.cx + this.facing * (this.body.w / 2),
      t = this.cy - 4,
      a = R.cx,
      v = R.cy;
    let o = Math.atan2(v - t, a - m),
      n,
      i;
    if (h.gravity) {
      const r = a - m,
        l = clamp(Math.abs(r) / h.speed, 0.45, 1.4);
      ((n = r / l), (i = (v - t - 0.5 * h.gravity * l * l) / l));
    }
    const e = T + (T > 1 || Math.random() < 0.5 ? this.diff.extraProj : 0);
    for (let r = 0; r < e; r++) {
      const l = (r - (e - 1) / 2) * C + S,
        s = {
          ehit: {
            dmg: this.atk * (this.buffT > 0 ? 1.3 : 1),
            element: E.element ?? "phys",
            status: this.traits.includes("flame") ? { type: "burn", chance: 1, dur: 3, power: 0.25 } : E.status,
            knock: 1,
            dir: this.facing,
            melee: !1,
            srcX: this.cx,
            attacker: this,
          },
        };
      n !== void 0
        ? this.host.projectiles.spawn(h, m, t, 0, "enemy", s, { vx: n * (1 + l * 0.5), vy: i - Math.abs(l) * 40 })
        : this.host.projectiles.spawn(h, m, t, o + l, "enemy", s);
    }
    sound.play("shoot");
  }
  update(S) {
    var r;
    if (this.dead) return;
    this.life += S;
    const T = this.host,
      C = T.player,
      E = this.def,
      R = this.body;
    if (
      (this.statuses.update(S, (l, s) => {
        if (this.dead) return;
        const u = Math.max(1, Math.round(l));
        ((this.hp -= u),
          T.fx.number(this.cx, R.y - R.h - 4, `${u}`, s === "burn" ? "#ff9040" : s === "bleed" ? "#ff5a5a" : "#a0e060"),
          this.hp <= 0 && this.die());
      }),
      this.dead)
    )
      return;
    ((this.cd -= S),
      (this.st -= S),
      (this.sinceHit += S),
      (this.buffT -= S),
      this.flashT > 0 &&
        ((this.flashT -= S),
        this.flashT <= 0 && (this.sprite.clearTint(), this.buffT > 0 && this.sprite.setTint(16748688))));
    const h = this.statuses.has("freeze") || this.statuses.has("stun"),
      m = this.statuses.slowMult(),
      t = C.cx - this.cx,
      a = C.body.y - R.y,
      v = Math.hypot(t, a),
      // 자기 영역(태어난 구역·층·둘레)을 벗어난 플레이어는 보지도 쫓지도 않는다
      inT = FG.inTerritory(this, C),
      // 시야선: 벽 너머의 플레이어는 새로 알아채지 못한다. 싸우다 4초 넘게 못 보면 놓친다 (맞으면 시야와 상관없이 알아챈다)
      los = FG.foeSees(this, C, S),
      o = inT && !C.dead && v < E.sight * (this.aggro ? 1.6 : 1) && Math.abs(a) < 140 && (los || (this.aggro && this._blindFor < 4));
    this.aggro && !los && this.sinceHit > 4 && this._blindFor >= 4 && !this.opts?.boss && !this.opts?.midBoss && !this.opts?.exam && !this.opts?.lair && !this.opts?.summoned && ((this.aggro = !1), this.def.foe ? FG.foeGoHome(this) : this.state === "chase" && this.setState("return", 5));
    if (
      (inT || FG.leashTick(this, S),
      o && this.state !== "hidden" && this.state !== "burrowed" && (this.aggro = !0),
      this.isElite && this.aggro && !h && this.updateTraits(S, v),
      // 버팀 회복: 새 몬스터는 1.5초 동안 안 맞아야 다시 찬다 (연타를 끊기지 않고 이어 넣으면 무너진다)
      (this._poiseDmg = Math.max(0, (this._poiseDmg ?? 0) - (E.foe ? (this.sinceHit > 1.5 ? S * 0.8 : 0) : S * 0.5))),
      this.stunT > 0 || h)
    ) {
      ((this.stunT -= S),
        (R.vx = approach(R.vx, 0, 500 * S)),
        E.flying ? (R.vy = approach(R.vy, 0, 400 * S)) : (R.vy = Math.min(600, R.vy + 1500 * S)),
        T.world.move(R, S, !E.flying),
        this.sprite.setFrame(E.foe ? FG.foeHurt(this) : 8),
        h && this.statuses.has("freeze") && this.sprite.setTint(10543359),
        this.sync());
      return;
    }
    this.statuses.has("freeze") === !1 && this.flashT <= 0 && this.buffT <= 0 && this.sprite.clearTint();
    const n = this.speed * m,
      i = () => {
        Math.abs(t) > 2 && (this.facing = t > 0 ? 1 : -1);
      };
    let e = "idle";
    if (E.foe) e = FG.foeThink(this, S);
    else switch (this.state) {
      case "hidden": {
        ((R.vx = 0), !C.dead && v < E.sight && Math.abs(a) < 80 && this.reveal(), (e = 0));
        break;
      }
      case "reveal": {
        ((e = 2), this.st <= 0 && (this.setState("chase"), (this.aggro = !0), (this.cd = Math.min(this.cd, 0.4))));
        break;
      }
      case "idle":
      case "patrol": {
        if (this.aggro) {
          this.setState("chase");
          break;
        }
        if (this.state === "idle")
          ((R.vx = approach(R.vx, 0, 400 * S)),
            this.st <= 0 &&
              (this.setState("patrol", 1 + Math.random() * 2), (this.aux = Math.random() < 0.5 ? -1 : 1)));
        else {
          if (E.ai !== "turret" && E.speed > 0) {
            const l = this.homeX + this.aux * 40,
              s = Math.sign(l - R.x);
            (!E.flying && (T.world.ledgeAhead(R, s) || T.world.wallAhead(R, s)) && (this.aux *= -1),
              (R.vx = s * n * 0.4),
              (this.facing = s || this.facing),
              (e = "move"));
          }
          this.st <= 0 && this.setState("idle", 1 + Math.random() * 2);
        }
        E.flying && this.hover(S, this.homeX, R.y, 0.3);
        break;
      }
      case "return": {
        const l = Math.sign(this.homeX - R.x);
        ((R.vx = l * n * 0.7),
          (this.facing = l || 1),
          (e = "move"),
          (Math.abs(this.homeX - R.x) < 12 || this.st <= 0) && ((this.aggro = !1), this.setState("idle", 1)),
          o && v < E.sight * 0.7 && this.setState("chase"));
        break;
      }
      case "flee": {
        if (v > 320 && this.sinceHit > 3) {
          // 플레이어가 멀면 제자리에서 기다린다 (보기 전에 사라지지 않도록)
          ((R.vx = approach(R.vx, 0, 900 * S)), (e = "idle"));
          break;
        }
        this.aux -= S;
        const l = t > 0 ? -1 : 1,
          s = v < 220 ? l : 1;
        if (
          ((R.vx = approach(R.vx, s * n, 900 * S)),
          (this.facing = s),
          (e = "move"),
          R.onGround && (T.world.wallAhead(R, s) || T.world.ledgeAhead(R, s)) && (R.vy = -420),
          Math.random() < S * 0.3 && T.fx.burst("glow", this.cx, this.cy, 2, 16764992),
          this.aux <= 0)
        ) {
          (T.fx.burst("glow", this.cx, this.cy, 16, 16764992),
            T.fx.text(this.cx, R.y - 30, "황금 고블린이 도망쳤다...", "#ffd84a"),
            (this.dead = !0),
            this.remove());
          return;
        }
        break;
      }
      case "chase": {
        if (!this.aggro) {
          Math.abs(R.x - this.homeX) > 24 ? this.setState("return", 5) : this.setState("idle", 1);
          break;
        }
        if (Math.abs(R.x - this.homeX) > 520 && v > 160) {
          this.setState("return", 4);
          break;
        }
        if (!o && v > E.sight * 2) {
          this.setState("return", 4);
          break;
        }
        e = this.chase(S, t, a, v, n, i);
        break;
      }
      case "windup": {
        ((e = 6),
          (R.vx = approach(R.vx, 0, 600 * S)),
          E.ai !== "charger" && E.ai !== "turret" && E.ai !== "blinker" && i(),
          Math.floor(this.st * 12) % 2 === 0 ? this.sprite.setTint(16740464) : this.sprite.clearTint(),
          E.flying && E.ai !== "flyer" && this.hover(S, R.x, R.y, 0.1),
          E.ai === "blinker" && this.sprite.setAlpha(clamp(this.st / this.windup, 0.15, 1)),
          this.st <= 0 && (this.sprite.clearTint(), this.sprite.setAlpha(1), this.beginAttack(t, a, v)));
        break;
      }
      case "attack": {
        ((e = 7), this.updateAttack(S, t, a, v, n));
        break;
      }
      case "recover": {
        ((e = this.def.ai === "burrower" ? 2 : "idle"),
          (R.vx = approach(R.vx, 0, 500 * S)),
          E.flying && this.hover(S, C.cx - this.facing * 40, C.body.y - 70, 0.6),
          this.st <= 0 && this.setState(E.ai === "burrower" ? "burrowed" : "chase"));
        break;
      }
      case "burrowed": {
        (this.sprite.setVisible(!1),
          (R.vx = approach(R.vx, Math.sign(t) * n * 1.3, 600 * S)),
          Math.random() < S * 12 && T.fx.burst("dust", this.cx, R.y, 1, 10520688),
          o &&
            Math.abs(t) < 14 &&
            this.cd <= 0 &&
            ((R.vx = 0), this.setState("windup", 0.65), this.showWarn(this.cx, R.y, 40), sound.play("warn")),
          !o && Math.abs(R.x - this.homeX) > 400 && (R.vx = Math.sign(this.homeX - R.x) * n));
        break;
      }
      case "surfaced": {
        (this.sprite.setVisible(!0),
          (e = "idle"),
          i(),
          this.st <= 0
            ? (this.setState("burrowed"), (this.cd = this.cooldown), T.fx.burst("dust", this.cx, R.y, 8, 10520688))
            : v < 34 && this.cd <= 0 && !this.hitDone && ((this.hitDone = !0), (this.cd = 1), this.hit(0.7, !0)));
        break;
      }
    }
    if (T.world.solidAtPx(R.x, R.y - R.h / 2)) {
      // 벽 속에 끼었으면 가장 가까운 빈 곳으로
      const W = T.world;
      let done = !1;
      for (let k = 1; k <= 6 && !done; k++)
        for (const [dx, dy] of [[0, -k], [-k, 0], [k, 0], [0, k]]) {
          const nx = R.x + dx * TILE, ny = R.y + dy * TILE;
          if (!W.solidAtPx(nx, ny - R.h / 2) && !W.solidAtPx(nx, ny - 2) && !W.solidAtPx(nx, ny - R.h + 2)) {
            ((R.x = nx), (R.y = Math.floor(ny / TILE) * TILE), (R.vy = 0), (done = !0));
            break;
          }
        }
    }
    if (E.flying || (this.state === "burrowed" && !1))
      (T.world.move(R, S, !1), T.world.solidAtPx(R.x, R.y - 2) && (R.y -= 60 * S));
    else if ((this.dashT <= 0 && (R.vy = Math.min(650, R.vy + 1500 * S)), T.world.move(R, S), R.y > WORLD_PX_H + 60)) {
      ((this.dead = !0), this.remove());
      return;
    }
    if ((this.dashT > 0 && ((this.dashT -= S), this.contact(0.8)), E.foe)) FG.foeAnim(this);
    else if (e === "idle" || e === "move") {
      const l = `e_${E.id}_${e}`;
      (((r = this.sprite.anims.currentAnim) == null ? void 0 : r.key) !== l || !this.sprite.anims.isPlaying) &&
        this.sprite.play(l, !0);
    } else (this.sprite.anims.stop(), this.sprite.setFrame(e));
    this.sync();
  }
  sync() {
    const S = this.body;
    this.sprite.setPosition(Math.round(S.x), Math.round(S.y) + (this.vdy = this.host.world?.footVis?.(this) ?? 0)).setFlipX(this.facing < 0);
    const T = Math.round(S.y - this.sprite.displayHeight),
      C =
        save.data.settings.enemyHpBars &&
        !this.isBoss &&
        !this.dead &&
        this.hp < this.maxHp &&
        this.sprite.visible &&
        this.state !== "hidden" &&
        this.state !== "burrowed" &&
        this.def.ai !== "golden";
    if (C) {
      const E = Math.round(clamp(S.w + 6, 14, 34));
      this.hpBg ||
        ((this.hpBg = this.host.add.rectangle(0, 0, E, 3, 1314328, 0.85).setOrigin(0, 0).setDepth(11)),
        (this.hpFg = this.host.add
          .rectangle(0, 0, E - 2, 1, this.isElite ? 16756800 : 14696512)
          .setOrigin(0, 0)
          .setDepth(11)));
      const R = Math.round(S.x - E / 2),
        h = T - 4;
      (this.hpBg.setPosition(R, h).setVisible(!0),
        this.hpFg.setPosition(R + 1, h + 1).setVisible(!0),
        (this.hpFg.width = Math.max(0, ((E - 2) * this.hp) / this.maxHp)));
    } else this.hpBg && (this.hpBg.setVisible(!1), this.hpFg.setVisible(!1));
    this.label && this.label.setPosition(Math.round(S.x), T - (C ? 5 : 2));
  }
  hover(S, T, C, E) {
    const R = this.body;
    this.hoverPh += S * 3;
    const h = C + Math.sin(this.hoverPh) * 6;
    ((R.vx = approach(R.vx, clamp((T - R.x) * 2, -this.speed, this.speed), 400 * S)),
      (R.vy = approach(R.vy, clamp((h - R.y) * 3, -this.speed, this.speed), 500 * S)));
  }
  chase(S, T, C, E, R, h) {
    const m = this.host,
      t = this.def,
      a = this.body,
      v = Math.sign(T) || 1,
      o = (i) => {
        const e = Math.sign(i);
        return e !== 0 && !t.flying && m.world.ledgeAhead(a, e) && Math.abs(C) < 40
          ? ((a.vx = approach(a.vx, 0, 600 * S)), !1)
          : (e !== 0 && !t.flying && a.onGround && m.world.wallAhead(a, e) && (a.vy = -380),
            (a.vx = approach(a.vx, i, 700 * S)),
            i !== 0);
      },
      n = this.cd <= 0;
    switch (t.ai) {
      case "melee":
      case "shield":
        return (
          h(),
          Math.abs(T) < t.range + a.w / 2 && Math.abs(C) < 30
            ? ((a.vx = approach(a.vx, 0, 600 * S)), n && this.startWindup(), "idle")
            : o(v * R * (t.ai === "shield" ? 0.8 : 1))
              ? "move"
              : "idle"
        );
      case "hopper": {
        if ((h(), a.onGround)) {
          if (((a.vx = approach(a.vx, 0, 500 * S)), n && E < 120)) return (this.startWindup(), 6);
          ((this.aux -= S), this.aux <= 0 && ((this.aux = 0.7 + Math.random() * 0.4), (a.vy = -220), (a.vx = v * R)));
        }
        return a.onGround ? "idle" : "move";
      }
      case "charger": {
        if ((h(), n && Math.abs(T) < t.range && Math.abs(C) < 30)) return ((a.vx = 0), this.startWindup(), 6);
        const i = Math.abs(T) > t.range * 0.6 ? v * R : Math.abs(T) < 60 ? -v * R * 0.6 : 0;
        return o(i) ? "move" : "idle";
      }
      case "ranged":
      case "summoner":
      case "lobber": {
        h();
        const i = t.range * 0.7;
        let e = 0;
        (Math.abs(T) > t.range ? (e = v * R) : Math.abs(T) < i * 0.55 && (e = -v * R * 0.8),
          t.flying ? this.hover(S, this.cx + e * 0.5, m.player.body.y - 60, 1) : o(e));
        const r = m.world.lineOfSight(this.cx, this.cy - 4, m.player.cx, m.player.cy);
        if (n && E < t.range * 1.05 && r)
          if (t.ai === "summoner") {
            if (((this.summons = this.summons.filter((l) => !l.dead)), this.summons.length < 3))
              return (this.startWindup(), 6);
            this.cd = 1;
          } else return (this.startWindup(), 6);
        return e !== 0 ? "move" : "idle";
      }
      case "flyer":
        return (
          h(),
          this.hover(S, m.player.cx - v * 45 + Math.sin(this.hoverPh * 0.5) * 20, m.player.body.y - 55, 1),
          n && E < t.range + 40 && this.startWindup(),
          "move"
        );
      case "support": {
        if ((h(), n)) {
          const e = m.enemies.find(
            (r) =>
              r !== this &&
              !r.dead &&
              Math.abs(r.cx - this.cx) < 180 &&
              (t.id === "banner" ? r.buffT <= 0 && r.aggro : r.hp < r.maxHp * 0.75),
          );
          if (e || (t.id === "shaman" && E < t.range)) return ((this.aux2 = e ? 1 : 0), this.startWindup(), 6);
        }
        let i = 0;
        return (Math.abs(T) < 120 ? (i = -v * R) : Math.abs(T) > t.range && (i = v * R), o(i) ? "move" : "idle");
      }
      case "aoe":
        return (
          h(),
          t.flying && this.hover(S, m.player.cx - v * 30, m.player.body.y - 40, 1),
          n && Math.abs(T) < t.range + a.w / 2 && Math.abs(C) < 50
            ? ((a.vx = 0), (this.aux2 = 0), this.startWindup(), 6)
            : t.projectile && n && Math.abs(T) > 120 && Math.abs(T) < 240
              ? ((this.aux2 = 1), this.startWindup(), 6)
              : t.flying || o(v * R)
                ? "move"
                : "idle"
        );
      case "ambush":
        return (
          h(),
          t.id === "tentacle"
            ? ((a.vx = 0), n && Math.abs(T) < t.range + 6 && Math.abs(C) < 50 && this.startWindup(), 2)
            : t.id === "gargoyle"
              ? (this.hover(S, m.player.cx - v * 40, m.player.body.y - 60, 1),
                n && E < t.range + 30 && this.startWindup(),
                "move")
              : Math.abs(T) < t.range + a.w / 2 && Math.abs(C) < 30
                ? ((a.vx = 0), n && this.startWindup(), "idle")
                : o(v * R)
                  ? "move"
                  : "idle"
        );
      case "turret":
        return (
          h(),
          (a.vx = 0),
          n && E < t.range && m.world.lineOfSight(this.cx, this.cy - 4, m.player.cx, m.player.cy) && this.startWindup(),
          "idle"
        );
      case "blinker":
        return (h(), n && E < t.sight ? (this.startWindup(), 6) : o(v * R * 0.8) ? "move" : "idle");
      case "burrower":
        return 2;
    }
    return "idle";
  }
  startWindup() {
    var R;
    const S = this.def,
      T = this.body,
      C = this.host;
    let E = this.windup;
    (this.setState("windup", E),
      S.ai === "aoe" && this.aux2 === 0
        ? (S.flying
            ? this.showWarn(this.cx, this.cy, 128, "warncircle", 128)
            : this.showWarn(this.cx, T.y, S.range * 2 + T.w + 30),
          sound.play("warn"))
        : S.ai === "turret" && S.id === "ballista"
          ? ((this.tx = this.facing),
            this.showWarn(this.cx + this.facing * 200, this.cy - 2, 400, "beam", 2),
            (R = this.warn) == null || R.setTint(16724e3))
          : S.ai === "ambush" && S.id === "sporecap"
            ? this.showWarn(this.cx, this.cy, S.range * 2, "warncircle", S.range * 2)
            : S.ai === "charger" && C.fx.text(this.cx, T.y - T.h - 10, "!", "#ff5a4a"),
      S.ai === "blinker" && (sound.play("portal"), C.fx.burst("glow", this.cx, this.cy, 8, 8405184)));
  }
  beginAttack(S, T, C) {
    const E = this.def,
      R = this.body,
      h = this.host,
      m = h.player;
    switch ((this.clearWarn(), (this.cd = this.cooldown * (0.85 + Math.random() * 0.3)), E.ai)) {
      case "melee":
      case "shield":
        (this.setState("attack", 0.22),
          (R.vx = this.facing * this.speed * (E.ai === "shield" ? 1.5 : 2.4)),
          sound.play("swing"));
        break;
      case "hopper":
        (this.setState("attack", 1.2), (R.vy = -340), (R.vx = clamp(S * 1.8, -220, 220)), sound.play("jump"));
        break;
      case "charger":
        (this.setState("attack", 0.55), sound.play("dash"));
        break;
      case "ranged":
      case "lobber":
      case "turret":
        (this.setState("attack", E.id === "sentinel" ? 0.5 : 0.15),
          (this.aux = 0),
          (this.aux2 = 0),
          E.id !== "sentinel" && this.fire(0, E.projCount ?? 1),
          E.id === "ballista" && ((R.vx = -this.facing * 20), h.fx.shake(2)));
        break;
      case "flyer":
      case "ambush":
        if (E.ai === "flyer" || E.id === "gargoyle") {
          this.setState("attack", 0.5);
          const t = Math.atan2(m.cy - this.cy, m.cx - this.cx);
          ((R.vx = Math.cos(t) * this.speed * 2.6), (R.vy = Math.sin(t) * this.speed * 2.6), sound.play("dash"));
        } else
          E.id === "sporecap"
            ? (this.setState("attack", 0.3),
              h.fx.burst("glow", this.cx, this.cy, 24, 10145856),
              h.fx.anim("ring", this.cx, this.cy, { scale: E.range / 26, tint: 10145856 }),
              C < E.range + 6 && this.hit(1, !1, "poison"),
              sound.play("explosion", 0.5))
            : E.id === "tentacle"
              ? (this.setState("attack", 0.3),
                h.fx.anim("tentacle_up", this.cx + this.facing * 28, R.y - 24, { flip: this.facing < 0 }),
                h.fx.shake(2),
                sound.play("thud"))
              : (this.setState("attack", 0.25), (R.vx = this.facing * this.speed * 2), sound.play("swing"));
        break;
      case "summoner": {
        this.setState("attack", 0.4);
        const t = E.summon ?? "slime";
        for (const a of [-24, 24]) {
          const v = h.spawnEnemy(t, this.cx + a, E.flying ? this.cy : R.y, { summoned: !0, noGold: !0 });
          v && (this.summons.push(v), (v.aggro = !0), h.fx.burst("glow", v.cx, v.cy, 10, 4259792));
        }
        sound.play("magic");
        break;
      }
      case "support": {
        if ((this.setState("attack", 0.3), E.id === "shaman"))
          if (this.aux2 === 1) {
            for (const t of h.enemies)
              if (!t.dead && Math.abs(t.cx - this.cx) < 180 && t.hp < t.maxHp) {
                const a = Math.round(t.maxHp * 0.3);
                ((t.hp = Math.min(t.maxHp, t.hp + a)),
                  h.fx.number(t.cx, t.cy - 14, `+${a}`, "#7be36a"),
                  h.fx.burst("rise", t.cx, t.cy, 10, 8454016));
              }
            sound.play("heal");
          } else this.fire(0, 1);
        else {
          for (const t of h.enemies)
            !t.dead &&
              Math.abs(t.cx - this.cx) < 180 &&
              ((t.buffT = 6), t.sprite.setTint(16748688), h.fx.burst("rise", t.cx, t.cy, 6, 16732240));
          (h.fx.anim("ring", this.cx, this.cy, { scale: 3, tint: 16728128 }),
            sound.play("buff"),
            C < 40 && this.hit(0.8, !0));
        }
        break;
      }
      case "aoe": {
        if (this.aux2 === 1 && E.projectile) {
          (this.setState("attack", 0.2), this.fire(0, 1));
          break;
        }
        if ((this.setState("attack", 0.3), E.flying))
          (h.fx.anim("ring", this.cx, this.cy, { scale: 2.4, tint: 8429823 }),
            h.fx.burst("glow", this.cx, this.cy, 16, 8429823),
            C < 64 && this.hit(1, !1, "arcane"),
            sound.play("magic"));
        else {
          const t = E.range + R.w / 2 + 14;
          (Math.abs(S) < t && Math.abs(T) < 40 && this.hit(1.2, !0),
            h.fx.anim("fx_smash", this.cx + this.facing * 16, R.y - 12, { scale: 1.6 }),
            h.fx.burst("chunk", this.cx, R.y - 2, 14, 11049080),
            h.fx.shake(4),
            sound.play("thud", 1.2));
          for (const a of [-1, 1])
            h.projectiles.spawn(
              { sprite: "shockwave", speed: 200, life: 0.7, radius: 8 },
              this.cx + a * 18,
              R.y,
              a > 0 ? 0 : Math.PI,
              "enemy",
              { ehit: { dmg: this.atk * 0.7, element: "phys", knock: 1, dir: a, melee: !1, srcX: this.cx } },
              { ground: !0, pierce: 0, tint: 13676688 },
            );
        }
        break;
      }
      case "burrower": {
        (this.setState("surfaced", 1.6),
          this.sprite.setVisible(!0),
          h.fx.burst("chunk", this.cx, R.y - 2, 16, 10520688),
          h.fx.shake(3),
          sound.play("thud"),
          Math.abs(m.cx - this.cx) < 26 && Math.abs(m.body.y - R.y) < 40 && this.hit(1.2, !0, void 0, void 0, 1),
          (m.body.vy = Math.min(m.body.vy, Math.abs(m.cx - this.cx) < 26 ? -260 : m.body.vy)));
        break;
      }
      case "blinker": {
        const t = -m.facing;
        let a = m.cx + t * 34;
        ((h.world.solidAtPx(a, m.body.y - 8) || h.world.ledgeAhead({ ...R, x: a }, 0, 0)) && (a = m.cx - t * 34),
          h.fx.burst("glow", this.cx, this.cy, 10, 8405184),
          (R.x = a),
          (R.y = m.body.y),
          (R.vx = 0),
          (this.facing = m.cx > a ? 1 : -1),
          h.fx.burst("glow", this.cx, this.cy, 10, 8405184),
          this.sprite.setAlpha(1),
          this.setState("attack", 0.42),
          (this.aux = 0.24),
          sound.play("portal"));
        break;
      }
      default:
        this.setState("recover", 0.4);
    }
  }
  updateAttack(S, T, C, E, R) {
    const h = this.def,
      m = this.body,
      t = this.host;
    switch (h.ai) {
      case "melee":
      case "shield": {
        m.vx = approach(m.vx, 0, 900 * S);
        const a = h.range + 6;
        (!this.hitDone &&
          this.playerInRect(this.facing > 0 ? this.cx : this.cx - a - m.w / 2, m.y - m.h, a + m.w / 2, m.h) &&
          ((this.hitDone = !0), this.hit(1, !0)),
          this.st <= 0 && this.setState("recover", h.recovery));
        break;
      }
      case "hopper":
        (this.contact(1), ((m.onGround && this.st < 1) || this.st <= 0) && this.setState("recover", h.recovery));
        break;
      case "charger": {
        ((m.vx = this.facing * this.speed * 3.2 * this.statuses.slowMult()),
          this.contact(1),
          Math.random() < S * 20 && t.fx.burst("dust", this.cx - this.facing * 6, m.y, 1, 12628128),
          (this.st <= 0 || m.hitWall || t.world.ledgeAhead(m, this.facing, 2)) &&
            ((m.vx = 0), this.setState("recover", h.recovery + (m.hitWall ? 0.4 : 0))));
        break;
      }
      case "ranged":
      case "lobber":
      case "turret": {
        (h.id === "sentinel" &&
          ((this.aux -= S), this.aux <= 0 && this.aux2 < 3 && ((this.aux = 0.15), this.aux2++, this.fire(0, 1))),
          this.st <= 0 && this.setState("recover", h.recovery));
        break;
      }
      case "flyer":
      case "ambush": {
        if (h.ai === "flyer" || h.id === "gargoyle")
          (this.contact(1), (this.st <= 0 || this.contactDone) && this.setState("recover", h.recovery));
        else if (h.id === "tentacle") {
          if (!this.hitDone && this.st < 0.22) {
            this.hitDone = !0;
            const a = h.range;
            this.playerInRect(this.facing > 0 ? this.cx : this.cx - a, m.y - 44, a, 44) && this.hit(1, !0);
          }
          this.st <= 0 && this.setState("recover", h.recovery);
        } else {
          m.vx = approach(m.vx, 0, 600 * S);
          const a = h.range + 4;
          (!this.hitDone &&
            this.playerInRect(this.facing > 0 ? this.cx : this.cx - a - m.w / 2, m.y - m.h, a + m.w / 2, m.h) &&
            ((this.hitDone = !0), this.hit(1, !0)),
            this.st <= 0 && this.setState("recover", h.recovery));
        }
        break;
      }
      case "blinker": {
        if (((this.aux -= S), this.aux <= 0 && !this.hitDone)) {
          this.hitDone = !0;
          const a = h.range + 8;
          (t.fx.anim("fx_slash", this.cx + this.facing * 16, this.cy, {
            flip: this.facing < 0,
            tint: h.id === "phantom" ? 10535167 : 16736448,
          }),
            this.playerInRect(this.facing > 0 ? this.cx : this.cx - a, m.y - m.h - 4, a, m.h + 8) && this.hit(1, !0),
            sound.play("swing"));
        }
        this.st <= 0 && this.setState("recover", h.recovery);
        break;
      }
      default:
        this.st <= 0 && this.setState("recover", h.recovery);
    }
  }
  updateTraits(S, T) {
    const C = this.host,
      E = this.body;
    for (const R of this.traits)
      switch (((this.traitT[R] -= S), R)) {
        case "regen":
          this.sinceHit > 2 &&
            this.hp < this.maxHp &&
            ((this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.04 * S)),
            Math.random() < S * 4 && C.fx.burst("rise", this.cx, this.cy, 1, 6348896));
          break;
        case "flame":
          Math.random() < S * 8 && C.fx.burst("glow", this.cx + (Math.random() - 0.5) * E.w, this.cy, 1, 16744480);
          break;
        case "blink":
          if (this.traitT[R] <= 0 && T < 260 && this.state === "chase") {
            this.traitT[R] = 6;
            const h = C.player,
              m = h.cx + (Math.random() < 0.5 ? -1 : 1) * 46;
            !C.world.solidAtPx(m, h.body.y - 8) &&
              !C.world.ledgeAhead({ ...E, x: m, y: h.body.y }, 0, 0) &&
              (C.fx.burst("glow", this.cx, this.cy, 10, 11559167),
              (E.x = m),
              (E.y = h.body.y),
              C.fx.burst("glow", this.cx, this.cy, 10, 11559167),
              sound.play("portal"));
          }
          break;
        case "summon":
          if (
            this.traitT[R] <= 0 &&
            T < 300 &&
            ((this.traitT[R] = 8), (this.summons = this.summons.filter((h) => !h.dead)), this.summons.length < 3)
          ) {
            const h = C.currentRegion()
                .enemies.map((t) => t.id)
                .filter((t) => MONSTER_BY_ID[t].ai !== "turret" && MONSTER_BY_ID[t].ai !== "summoner"),
              m = h[Math.floor(Math.random() * h.length)] ?? "slime";
            for (const t of [-30, 30]) {
              const a = C.spawnEnemy(m, this.cx + t, MONSTER_BY_ID[m].flying ? this.cy - 20 : E.y, { summoned: !0, noGold: !0 });
              a && ((a.aggro = !0), this.summons.push(a), C.fx.burst("glow", a.cx, a.cy, 8, 4247744));
            }
            sound.play("magic");
          }
          break;
        case "swift":
          this.traitT[R] <= 0 &&
            T < 220 &&
            this.state === "chase" &&
            !this.def.flying &&
            ((this.traitT[R] = 4),
            (this.dashT = 0.32),
            (this.contactDone = !1),
            (E.vx = Math.sign(C.player.cx - this.cx) * 380),
            sound.play("dash"));
          break;
      }
  }
  shift(S) {
    ((this.body.x -= S),
      (this.homeX -= S),
      (this.sprite.x -= S),
      this.label && (this.label.x -= S),
      this.warn && (this.warn.x -= S),
      this.hpBg && ((this.hpBg.x -= S), (this.hpFg.x -= S)));
  }
}
