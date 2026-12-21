// 효과(숫자·파편·흔들림) · 투사체
import * as FXT from "../forge/fxtier.js";
import Phaser from "phaser";
import * as FG from "../forge/glue.js";
import * as FXP from "../forge/fxp.js";
import { arrowTex } from "../forge/tierarrow.js";
import * as TP from "../forge/tierpow.js";
import { TIER_POW } from "../forge/balance.js";
import { FONT_BODY, FONT_SMALL, defField } from "./consts.js";
import { save } from "./save.js";
import { rectsOverlap } from "./ui.js";

export class Fx {
  constructor(S) {
    defField(this, "nums", []);
    defField(this, "sprites", []);
    defField(this, "emitters", {});
    defField(this, "hitstop", 0);
    this.scene = S;
    FXP.warm(S);
    // 숫자 글자: 쓸 때 하나씩 늘린다 (최대 48 — 미리 다 만들면 장면에 들어갈 때 멈칫했다)
    this.newNum = () => {
      const E = S.add
        .text(0, 0, "", { fontFamily: FONT_BODY, fontSize: "12px", color: "#ffffff", stroke: "#140e18", strokeThickness: 3 })
        .setOrigin(0.5)
        .setDepth(60)
        .setVisible(!1);
      const N = { t: E, life: 0, vy: 0, vx: 0, active: !1 };
      return this.nums.push(N), N;
    };
    for (let C = 0; C < 4; C++) this.newNum();
    for (let C = 0; C < 64; C++) {
      const E = S.add.sprite(0, 0, "hitspark").setVisible(!1).setDepth(40);
      (E.on("animationcomplete", () => {
        E.setVisible(!1);
        const R = this.sprites.find((h) => h.s === E);
        R && (R.active = !1);
      }),
        this.sprites.push({ s: E, active: !1, vx: 0, vy: 0 }));
    }
    const T = (C, E, R, h = 35) => {
      const m = S.add.particles(0, 0, E, { emitting: !1, ...R });
      (m.setDepth(h), (this.emitters[C] = m));
    };
    (T("spark", "px1", {
      speed: { min: 60, max: 200 },
      lifespan: { min: 200, max: 420 },
      scale: { start: 1.5, end: 0 },
      gravityY: 300,
      maxAliveParticles: 220,
    }),
      T("chunk", "px3", {
        speed: { min: 50, max: 180 },
        angle: { min: 200, max: 340 },
        lifespan: { min: 400, max: 800 },
        gravityY: 700,
        scale: { start: 1, end: 0.4 },
        maxAliveParticles: 160,
      }),
      T(
        "dust",
        "soft",
        {
          speed: { min: 10, max: 50 },
          angle: { min: 180, max: 360 },
          lifespan: { min: 300, max: 600 },
          alpha: { start: 0.7, end: 0 },
          scale: { start: 1, end: 2 },
          maxAliveParticles: 120,
        },
        15,
      ),
      // (② 2-7) 빛 알갱이: 번지는 둥근 빛(덧칠) 대신 2칸 도트가 줄어들며 사라짐
      T("glow", "px1", {
        speed: { min: 20, max: 90 },
        lifespan: { min: 300, max: 700 },
        alpha: { start: 1, end: 0.2 },
        scale: { start: 2, end: 1 },
        maxAliveParticles: 220,
      }),
      T("rise", "px1", {
        speedY: { min: -70, max: -20 },
        speedX: { min: -20, max: 20 },
        lifespan: { min: 400, max: 900 },
        alpha: { start: 1, end: 0 },
        maxAliveParticles: 160,
      }));
  }
  number(S, T, C, E = "#ffffff", R = !1) {
    // 피해 숫자를 끄면 회복(초록)만 숫자로 · 치명타는 숫자 대신 금빛 별 효과
    if (!save.data.settings.damageNumbers) {
      if (R) return this.critMark(S, T);
      if (E !== "#7be36a") return;
    }
    let h = this.nums.find((m) => !m.active) ?? (this.nums.length < 48 ? this.newNum() : void 0);
    (h || (h = this.nums.reduce((m, t) => (m.life < t.life ? m : t))),
      (h.active = !0),
      (h.life = R ? 0.9 : 0.7),
      (h.vy = R ? -70 : -55),
      (h.vx = (Math.random() - 0.5) * 30),
      h.t
        .setText(C)
        .setColor(E)
        .setPosition(S + (Math.random() - 0.5) * 8, T)
        .setVisible(!0)
        .setAlpha(1)
        .setFontFamily(R ? FONT_BODY : FONT_SMALL)
        .setFontSize(R ? 14 : 11)
        .setScale(R ? 1.3 : 1));
  }
  // 치명타 표시(숫자 끔일 때): 네 갈래 금빛 별이 번쩍 커지며 사라짐 + 작은 고리
  critMark(x, y) {
    const sc = this.scene;
    if (FXP.play(sc, "core", "crit", x, y - 4, { depth: 60 })) return;
    const g = sc.add.graphics().setDepth(60).setPosition(x, y - 4).setBlendMode(Phaser.BlendModes.ADD);
    const star = (r, w, c, a) => {
      g.fillStyle(c, a);
      g.fillTriangle(-w, 0, w, 0, 0, -r); g.fillTriangle(-w, 0, w, 0, 0, r);
      g.fillTriangle(0, -w, 0, w, -r, 0); g.fillTriangle(0, -w, 0, w, r, 0);
    };
    star(16, 3, 0xffb030, 0.55); star(11, 2, 0xffe070, 0.9); star(6, 1.5, 0xffffff, 1);
    g.lineStyle(1, 0xffd84a, 0.8).strokeCircle(0, 0, 7);
    g.setScale(0.4).setRotation(Math.random() * 0.4 - 0.2);
    sc.tweens.add({ targets: g, scale: 1.25, rotation: g.rotation + 0.5, duration: 140, ease: "Quad.easeOut" });
    sc.tweens.add({ targets: g, alpha: 0, delay: 120, duration: 220, onComplete: () => g.destroy() });
  }
  text(S, T, C, E = "#ffffff") {
    let R = this.nums.find((h) => !h.active) ?? (this.nums.length < 48 ? this.newNum() : this.nums[0]);
    ((R.active = !0),
      (R.life = 1.2),
      (R.vy = -30),
      (R.vx = 0),
      R.t
        .setText(C)
        .setColor(E)
        .setPosition(S, T)
        .setVisible(!0)
        .setAlpha(1)
        .setFontFamily(FONT_BODY)
        .setFontSize(12)
        .setScale(1));
  }
  burst(S, T, C, E, R = 16777215) {
    const h = this.emitters[S];
    h && (h.setParticleTint(R), h.explode(E, T, C));
  }
  anim(S, T, C, E = {}) {
    let R = this.sprites.find((m) => !m.active);
    (R || (R = this.sprites[0]), (R.active = !0), (R.follow = E.follow), (R.vx = E.vx ?? 0), (R.vy = E.vy ?? 0));
    const h = R.s;
    return (
      h
        .setPosition(T, C)
        .setVisible(!0)
        .setFlipX(!!E.flip)
        .setRotation(E.rot ?? 0)
        .setScale(E.scale ?? 1, E.scaleY ?? E.scale ?? 1)
        .setDepth(E.depth ?? 40)
        .setAlpha(E.alpha ?? 1)
        .setOrigin(E.originX ?? 0.5, 0.5)
        .setBlendMode(E.blend ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL),
      E.tint !== void 0 ? h.setTint(E.tint) : h.clearTint(),
      h.play(S, !0),
      // 옛 애니는 모두 구운 pixelfx 그림으로 그리고 이 그림은 숨긴 채 끝까지 돌린다 (풀 자리 반납은 그대로)
      FG.pxAnim(this.scene, S, T, C, E) && h.setVisible(!1),
      h
    );
  }
  update(S) {
    for (const T of this.nums)
      T.active &&
        ((T.life -= S),
        (T.t.y += T.vy * S),
        (T.t.x += T.vx * S),
        (T.vy += 60 * S),
        T.t.scale > 1 && T.t.setScale(Math.max(1, T.t.scale - S * 2)),
        T.life < 0.25 && T.t.setAlpha(Math.max(0, T.life / 0.25)),
        T.life <= 0 && ((T.active = !1), T.t.setVisible(!1)));
    for (const T of this.sprites)
      T.active &&
        (T.follow
          ? T.s.setPosition(T.follow.x, T.follow.y)
          : (T.vx || T.vy) && ((T.s.x += T.vx * S), (T.s.y += T.vy * S)));
  }
  shift(S) {
    for (const T of this.nums) T.active && (T.t.x -= S);
    for (const T of this.sprites) T.active && (T.s.x -= S);
    for (const T of Object.values(this.emitters))
      T.forEachAlive((C) => {
        C.x -= S;
      }, this);
  }
  shake(S, T = 120) {
    save.data.settings.shake && this.scene.cameras.main.shake(T, S * 0.0025, !1);
  }
  stop(S) {
    this.hitstop = Math.max(this.hitstop, S);
  }
}

export class Projectiles {
  constructor(S) {
    defField(this, "list", []);
    this.host = S;
  }
  get() {
    let S = this.list.find((T) => !T.active);
    return (
      S ||
        (this.list.length >= 160
          ? ((S = this.list[0]), (S.active = !1))
          : ((S = {
              active: !1,
              sprite: this.host.ph.add.sprite(0, 0, "p_rock").setDepth(25),
              x: 0,
              y: 0,
              vx: 0,
              vy: 0,
              g: 0,
              life: 0,
              radius: 4,
              pierce: 0,
              owner: "enemy",
              aoe: 0,
              homing: 0,
              spin: !1,
              ignoreTerrain: !1,
              ground: !1,
              hitSet: new Set(),
              trail: 0,
              trailT: 0,
              rotate: !0,
              bounceExplode: !1,
            }),
            this.list.push(S))),
      S
    );
  }
  // 티어 강화 (forge/tierpow.js): 주인공 것은 티어만큼 빠르고 · 크고 · 더 꿰뚫고 · 옆으로 덧붙는 투사체(피해 sideDmg배)가 함께 나간다
  spawn(S, T, C, E, R, h, m = {}) {
    const g = R === "player" ? FXT.CUR.g : 0;
    if (g < 2) return this.arrow(this.spawn0(S, T, C, E, R, h, m), S, g, h);
    const k = TP.speed(g), z = TP.psize(g);
    const S2 = { ...S, speed: S.speed * k, radius: (S.radius ?? 4) * z, aoe: S.aoe ? S.aoe * TP.area(g) : S.aoe };
    const m2 = { ...m, scale: (m.scale ?? 1) * z, pierce: (m.pierce ?? 0) + TP.pierce(g) };
    m.vx !== void 0 && (m2.vx = m.vx * k), m.vy !== void 0 && (m2.vy = m.vy * k);
    const t = this.arrow(this.spawn0(S2, T, C, E, R, h, m2), S2, g, h);
    S.sprite = S2.sprite;
    m.ground || this.tierShot(t, g, h, m.__side);
    m.__side || m.ground || TP.muzzle(this.host.ph, FXP.play, T, C, m2.vx !== void 0 ? Math.atan2(m2.vy ?? 0, m2.vx) : E, g, String(h?.hit?.element ?? ""));
    const n = m.__side || m.ground || TP.W.quiet || !h?.hit ? 0 : TP.extra(g);
    for (let i = 1; i <= n; i++) {
      const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.13, c = Math.cos(d), s = Math.sin(d), o = { ...m2, __side: 1, onDone: void 0, scale: m2.scale * 0.8 };
      m2.vx !== void 0 && ((o.vx = m2.vx * c - (m2.vy ?? 0) * s), (o.vy = m2.vx * s + (m2.vy ?? 0) * c));
      this.tierShot(this.arrow(this.spawn0(S2, T, C, E + d, R, { ...h, hit: { ...h.hit, dmg: h.hit.dmg * TIER_POW.sideDmg } }, o), S2, g, h, 1), g, h, 1);
    }
    return t;
  }
  // 티어 화살 몸통 (tierarrow.js): 주인공 화살 · 볼트는 티어마다 새로 그린 그림 (티어 1도)
  arrow(t, S, g, h, side) {
    if (!t || !g || t.owner !== "player" || (S.sprite !== "p_arrow" && S.sprite !== "p_bolt")) return t;
    const k = arrowTex(this.host.ph, g, String(h?.hit?.element ?? "").split(/[+_]/)[0], S.sprite === "p_bolt");
    t.sprite.stop(), t.sprite.setTexture(k).clearTint().setScale(side ? 0.85 : 1);
    return t;
  }
  // 티어 탄 그림 (fxp.js tierShot): 묶음 안 같은 칸이 다시 쓰이면 끊는다
  tierShot(t, g, h, side) {
    if (!t?.sprite) return;
    const id = (t.__pj = (t.__pj ?? 0) + 1);
    FXP.tierShot(this.host.ph, g, String(h?.hit?.element ?? "").split(/[+_]/)[0], () => (t.active && t.__pj === id ? t : null), side, (t.sprite.depth || 28) - 0.05);
  }
  spawn0(S, T, C, E, R, h, m = {}) {
    const t = this.get(),
      a = S.speed * (m.speedMul ?? 1);
    ((t.active = !0),
      (t.x = T),
      (t.y = C),
      (t.vx = m.vx ?? Math.cos(E) * a),
      (t.vy = m.vy ?? Math.sin(E) * a),
      (t.g = S.gravity ?? 0),
      (t.life = S.life),
      (t.radius = S.radius),
      (t.pierce = (S.pierce ?? 0) + (m.pierce ?? 0)),
      (t.owner = R),
      (t.hit = h.hit),
      (t.ehit = h.ehit),
      (t.aoe = S.aoe ?? 0),
      (t.homing = S.homing ?? 0),
      (t.spin = !!S.spin),
      (t.ignoreTerrain = !!S.ignoreTerrain),
      (t.ground = !!m.ground),
      t.hitSet.clear(),
      (t.trail = S.trail ?? 0),
      (t.trailT = 0),
      (t.onDone = m.onDone),
      (t.rotate = !t.ground && !S.spin),
      (t.bounceExplode = !1),
      (t.g9 = R === "player" ? FXT.CUR.g : 0));
    // 그림이 아직 없는 투사체(점액 덩이 등)는 만들어 두고, 끝내 없으면 기본 구슬로 (없는 그림 = 초록 상자로 보이던 문제)
    S.sprite = FG.projTex(this.host, S.sprite);
    const v = this.host.ph.textures.get(S.sprite);
    return (
      t.sprite
        .setTexture(S.sprite, 0)
        .setVisible(!0)
        .setActive(!0)
        .setPosition(T, C)
        .setScale(m.scale ?? 1)
        .setAlpha(1)
        .setFlipX(!1),
      m.tint !== void 0 ? t.sprite.setTint(m.tint) : t.sprite.clearTint(),
      v.frameTotal > 2 ? t.sprite.play(S.sprite + "_anim", !0) : t.sprite.stop(),
      // ② 2-9: 몬스터 빛 구슬 → 속성 도트 발사체 (속성 없으면 구역 색). 늘리지 않고 크기 3단계 그림 · 물들이지 않음
      (t.pfx = R === "enemy" ? FG.foeProj(this.host, S.sprite, h.ehit, S.radius * (m.scale ?? 1)) : null) && t.sprite.setScale(1).clearTint().play(t.pfx, !0),
      // 12/11: 몬스터 투사체는 더 크고 여러 모양 + 빛무리 · 꼬리 · 섬광 (foeproj.js)
      R === "enemy" ? FG.foeProjDress(this.host, t, S.sprite, h.ehit, S.radius * (m.scale ?? 1)) : (t.fp = null),
      t.ground
        ? (t.sprite.setRotation(0), t.sprite.setFlipX(t.vx < 0), t.sprite.setOrigin(0.5, 1))
        : t.sprite.setOrigin(0.5, 0.5),
      t
    );
  }
  kill(S) {
    return FXT.run(S.g9 ?? 0, () => TP.quiet(() => this.kill0(S))); // 끝에서 생기는 것(돌아오는 차크람 등)은 다시 나눠지지 않게
  }
  kill0(S) {
    var T;
    S.active &&
      ((S.active = !1),
      S.sprite.setVisible(!1).setActive(!1),
      (S.fp || S.halo) && FG.foeProjEnd(this.host, S),
      S.aoe > 0 && this.explode(S),
      (T = S.onDone) == null || T.call(S, S));
  }
  explode(S) {
    var C;
    const T = this.host;
    if (
      (S.owner === "enemy"
        ? FG.foeBoom(T, S.x, S.y, S.aoe, (C = S.ehit) == null ? void 0 : C.element)
        : FG.foeBoom(T, S.x, S.y, S.aoe, ((C = S.hit) == null ? void 0 : C.element) ?? "fire"),
      T.fx.shake(1.5),
      S.owner === "player" && S.hit)
    )
      for (const E of T.targets()) {
        if (E.dead || S.hitSet.has(E)) continue;
        const R = E.body.x,
          h = E.body.y - E.body.h / 2;
        Math.hypot(R - S.x, h - S.y) < S.aoe + Math.max(E.body.w, E.body.h) / 2 &&
          T.hitTarget(E, { ...S.hit, dir: R < S.x ? -1 : 1, source: "aoe" });
      }
    else if (S.ehit) {
      const E = T.player,
        R = E.body.x,
        h = E.body.y - E.body.h / 2;
      Math.hypot(R - S.x, h - S.y) < S.aoe + 8 &&
        T.hurtPlayer({ ...S.ehit, dir: R < S.x ? -1 : 1, srcX: S.x, melee: !1 });
    }
  }
  update(S) {
    const T = this.host,
      C = T.player;
    for (const E of this.list)
      if (E.active) {
        if (((E.life -= S), E.life <= 0)) {
          this.kill(E);
          continue;
        }
        if (E.homing > 0) {
          let R = 0,
            h = 0,
            m = !1;
          if (E.owner === "enemy") ((R = C.body.x), (h = C.body.y - 11), (m = !0));
          else {
            let t = 220;
            for (const a of T.targets()) {
              if (a.dead) continue;
              const v = Math.hypot(a.body.x - E.x, a.body.y - a.body.h / 2 - E.y);
              v < t && ((t = v), (R = a.body.x), (h = a.body.y - a.body.h / 2), (m = !0));
            }
          }
          if (m) {
            const t = Math.hypot(E.vx, E.vy),
              a = Math.atan2(E.vy, E.vx);
            let o = Math.atan2(h - E.y, R - E.x) - a;
            for (; o > Math.PI;) o -= Math.PI * 2;
            for (; o < -Math.PI;) o += Math.PI * 2;
            const n = a + Math.max(-E.homing * S, Math.min(E.homing * S, o));
            ((E.vx = Math.cos(n) * t), (E.vy = Math.sin(n) * t));
          }
        }
        if (((E.vy += E.g * S), (E.x += E.vx * S), (E.y += E.vy * S), E.ground)) {
          const R = T.collider;
          if (R.solidAtPx(E.x, E.y - 4))
            if (!R.solidAtPx(E.x, E.y - 20)) E.y -= 16;
            else {
              this.kill(E);
              continue;
            }
          else if (!R.solidAtPx(E.x, E.y + 4))
            if (R.solidAtPx(E.x, E.y + 20)) E.y += 16;
            else {
              this.kill(E);
              continue;
            }
        } else if (!E.ignoreTerrain && T.collider.solidAtPx(E.x, E.y)) {
          (T.fx.burst("dust", E.x, E.y, 3, 12628128), this.kill(E));
          continue;
        }
        if (
          (E.sprite.setPosition(E.x, E.y),
          E.spin ? (E.sprite.rotation += S * 16) : E.rotate && E.sprite.setRotation(Math.atan2(E.vy, E.vx)),
          E.fp ? FG.foeProjTick(T, E, S) : E.trail && ((E.trailT -= S), E.trailT <= 0 && ((E.trailT = 0.03), E.pfx ? FG.foeTrail(T, E) : T.fx.burst("glow", E.x, E.y, 1, E.trail))),
          E.owner === "player" && E.hit)
        ) {
          const R = E.ground ? 12 : E.radius;
          for (const h of T.targets()) {
            if (h.dead || E.hitSet.has(h)) continue;
            const m = h.body,
              t = E.ground ? E.y - 28 : E.y - R;
            if (rectsOverlap(E.x - R, t, R * 2, E.ground ? 28 : R * 2, m.x - m.w / 2, m.y - m.h, m.w, m.h)) {
              if (E.aoe > 0 && E.pierce <= 0) {
                this.kill(E);
                break;
              }
              if ((E.hitSet.add(h), FXT.run(E.g9 ?? 0, () => T.hitTarget(h, { ...E.hit, dir: E.vx >= 0 ? 1 : -1 })), (E.hit.source === "weapon" || E.hit.source === "special") && FG.fzProjHit(T, h, E.hit), E.pierce <= 0)) {
                this.kill(E);
                break;
              }
              E.pierce--;
            }
          }
        } else if (E.owner === "enemy" && E.ehit) {
          const R = C.body;
          if (
            !C.dead &&
            rectsOverlap(E.x - E.radius, E.y - E.radius, E.radius * 2, E.radius * 2, R.x - R.w / 2, R.y - R.h, R.w, R.h) &&
            C.iframes <= 0
          ) {
            if (E.aoe > 0) {
              this.kill(E);
              continue;
            }
            if ((T.hurtPlayer({ ...E.ehit, dir: E.vx >= 0 ? 1 : -1, srcX: E.x }), E.pierce <= 0)) {
              this.kill(E);
              continue;
            }
            E.pierce--;
          }
        }
      }
  }
  shift(S) {
    for (const T of this.list) T.active && ((T.x -= S), (T.sprite.x -= S));
  }
  clearEnemy() {
    for (const S of this.list) S.active && S.owner === "enemy" && ((S.aoe = 0), S.fp && (S.fp.quiet = 1), this.kill(S));
  }
  clearAll() {
    for (const S of this.list) S.active && ((S.aoe = 0), (S.onDone = void 0), S.fp && (S.fp.quiet = 1), this.kill(S));
  }
}
