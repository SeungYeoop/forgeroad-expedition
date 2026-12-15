// 골드·하트 줍기 · 탐험 사건(상자·함정)
import * as FG from "../forge/glue.js";
import { CHUNK_TILES, TILE, WORLD_PX_H, defField } from "./consts.js";
import { AFFIX_IDS } from "./data/monsters.js";
import { sound } from "./sound.js";
import { rectsOverlap } from "./ui.js";
import { LOOT_CFG } from "./rules.js";
import { makeBody } from "./world.js";

const FAR_PX = CHUNK_TILES * TILE * 8;
export class Pickups {
  constructor(S, T, C, E) {
    defField(this, "coins", []);
    ((this.scene = S), (this.collider = T), (this.onCollect = C), (this.onHeart = E));
  }
  dropHeart(S, T) {
    const C = this.spawnCoin(S, T, 0, 0.6);
    C && ((C.heart = !0), C.s.stop(), C.s.setTexture("icon_heart"), (C.life = 25));
  }
  drop(S, T, C, E = 1) {
    C = Math.max(1, Math.round(C));
    const R = [];
    let h = C;
    const m = 18,
      t = Math.max(5, Math.ceil(C / m));
    for (; h > 0 && R.length < m;) {
      const a = h > t * 2 ? t : h >= 5 && R.length > 6 ? Math.min(h, t) : Math.min(h, Math.max(1, Math.ceil(C / 10)));
      (R.push(a), (h -= a));
    }
    h > 0 && (R[R.length - 1] += h);
    for (const a of R) this.spawnCoin(S, T, a, E);
  }
  spawnCoin(S, T, C, E) {
    let R = this.coins.find((m) => !m.active);
    (R ||
      (this.coins.length > 220
        ? ((R = this.coins.find((m) => !m.heart) ?? this.coins[0]), this.collect(R))
        : ((R = {
            active: !1,
            s: this.scene.add.sprite(0, 0, "coin").setDepth(22),
            body: makeBody(0, 0, 6, 6),
            value: 0,
            life: 0,
            delay: 0,
            magnet: !1,
            heart: !1,
          }),
          this.coins.push(R))),
      (R.active = !0),
      (R.value = C),
      (R.life = 60),
      (R.delay = 0.35),
      (R.magnet = !1),
      (R.heart = !1),
      (R.body.x = S),
      (R.body.y = T),
      (R.body.vx = (Math.random() - 0.5) * 160 * E),
      (R.body.vy = -120 - Math.random() * 160));
    const h = C >= 10;
    return (
      R.s
        .setTexture(h ? "coinbig" : "coin")
        .setVisible(!0)
        .setActive(!0)
        .setPosition(S, T),
      R.s.play(h ? "coinbig_spin" : "coin_spin", !0),
      R.s.anims.setProgress(Math.random()),
      R
    );
  }
  collect(S) {
    var T;
    if (((S.active = !1), S.s.setVisible(!1).setActive(!1), S.heart)) {
      (T = this.onHeart) == null || T.call(this, S.body.x, S.body.y);
      return;
    }
    this.onCollect(S.value, S.body.x, S.body.y);
  }
  update(S, T, C, E = 1) {
    let R = 0;
    for (const h of this.coins) {
      if (!h.active) continue;
      ((h.life -= S), (h.delay -= S));
      const m = T - h.body.x,
        t = C - 10 - (h.body.y - 3),
        a = Math.hypot(m, t);
      // 아주 멀리 남은 금화(지형 칸이 이미 지워진 곳)는 움직이지 않는다 — 물리가 지운 칸을 다시 만들며(구역 설계까지) 게임이 멈추던 문제 (2026-12-15)
      if (Math.abs(m) > FAR_PX) {
        h.life <= 0 && ((h.active = !1), h.s.setVisible(!1));
        continue;
      }
      if ((h.delay <= 0 && a < LOOT_CFG.magnetRange * E && (h.magnet = !0), h.magnet)) {
        const v = LOOT_CFG.magnetSpeed;
        if (((h.body.x += (m / Math.max(1, a)) * v * S), (h.body.y += (t / Math.max(1, a)) * v * S), a < 10)) {
          const o = h.heart;
          (this.collect(h), !o && R++ < 2 && sound.play(h.value >= 10 ? "coinBig" : "coin"));
          continue;
        }
      } else {
        h.body.vy = Math.min(500, h.body.vy + 900 * S);
        const v = !h.body.onGround;
        if (
          (this.collider.move(h.body, S),
          h.body.onGround &&
            ((h.body.vx *= v ? 0.5 : Math.max(0, 1 - 8 * S)), v && Math.abs(h.body.vy) < 1 && (h.body.vy = 0)),
          h.body.y > WORLD_PX_H + 60)
        ) {
          ((h.active = !1), h.s.setVisible(!1));
          continue;
        }
      }
      if (h.life <= 0) {
        ((h.active = !1), h.s.setVisible(!1));
        continue;
      }
      (h.s.setPosition(h.body.x, h.body.y - 3), h.life < 5 && h.s.setAlpha(Math.floor(h.life * 6) % 2 ? 1 : 0.4));
    }
  }
  shift(S) {
    for (const T of this.coins) T.active && ((T.body.x -= S), (T.s.x -= S));
  }

  clear() {
    for (const S of this.coins) ((S.active = !1), S.s.setVisible(!1));
  }
}

export class RunEvents {
  constructor(S) {
    defField(this, "objs", []);
    defField(this, "hittables", []);
    defField(this, "state", new Map());
    defField(this, "nearest", null);
    this.s = S;
  }
  st(S) {
    let T = this.state.get(S);
    return (T || ((T = {}), this.state.set(S, T)), T);
  }
  onChunkLoad(S) {
    const T = this.s.world.lx(S.index * CHUNK_TILES);
    for (const C of S.hazards) this.makeHazard(S, C, T);
    for (const sg of S.signs ?? []) {
      if (sg.dist % 200 !== 100 || !FG.waystoneOk(S.index)) continue;
      // 표지판 옆에서 실제로 밟을 수 있는 칸 (갱도 구멍 위는 피한다)
      const col = this.s.collider, y = sg.py ?? sg.row * TILE;
      const ok = (px) => col.solidAtPx(px, y + 4) && col.solidAtPx(px - 6, y + 4) && col.solidAtPx(px + 6, y + 4) && !col.solidAtPx(px, y - 8);
      const px = [-22, 30, -40, 48, 8].map((d) => T + sg.x * TILE + d).find(ok);
      px != null && this.objs.push(FG.waystone(this, S.index, px, y));
    }
    FG.zoneObjs(this, S, T, AFFIX_IDS);
    (S.chests ?? []).forEach((c, k) => {
      const tr = FG.chestRoll(S.index, k, c.tier);
      if (tr == null) return;
      const o = this.chest(`${S.index}:c${k}`, T + c.x * TILE + 8, c.py ?? c.row * TILE, tr, void 0, { camp: c.camp });
      ((o.chunk = S.index), this.objs.push(o));
    });
    // 채집 노드 (3단계): 생성기가 고른 자리 (n.ox = 조각 왼쪽 끝에서 px)
    for (const n of S.nodes ?? []) this.objs.push(FG.nodeObj(this, S.index, n, T + n.ox));
  }
  onChunkUnload(S) {
    for (const T of this.objs) T.chunk === S.index && this.kill(T);
    ((this.objs = this.objs.filter((T) => T.alive)),
      (this.hittables = this.hittables.filter((T) => !T.dead && T.chunk !== S.index)));
  }
  kill(S) {
    S.alive = !1;
    for (const T of S.sprites) T.destroy();
  }
  makeHazard(S, T, C) {
    const E = this.s,
      R = E.add,
      h = C + T.x * TILE,
      m = T.py ?? T.row * TILE,
      t = T.w * TILE,
      a = { chunk: S.index, x: h, y: m, sprites: [], alive: !0, kind: T.type },
      v = E.player,
      o = (i, e, r, l) => rectsOverlap(i, e, r, l, v.body.x - 4, v.body.y - 6, 8, 6),
      n = () => 9 * E.diffAtPlayer().atkMult;
    switch (T.type) {
      case "spikes": {
        for (let i = 0; i < T.w; i++)
          a.sprites.push(
            R.image(h + i * TILE, m, "spikes")
              .setOrigin(0, 1)
              .setDepth(5),
          );
        a.update = () => {
          if (!v.dead && v.iframes <= 0 && o(h + 2, m - 7, t - 4, 7)) {
            const i = v.cx < h + t / 2 ? -1 : 1;
            (E.hurtPlayer({ dmg: n(), element: "phys", knock: 1, dir: i, melee: !1, srcX: h + t / 2 }),
              (v.body.vy = -340),
              (v.body.vx = i * (140 + t * 4)),
              (v.hurtT = Math.max(v.hurtT, 0.35)));
          }
        };
        break;
      }
      case "poison":
      case "voidPool": {
        const i = T.type === "poison" ? "pool_poison" : "pool_void";
        for (let r = 0; r < T.w; r++)
          a.sprites.push(
            R.sprite(h + r * TILE, m + 1, i)
              .setOrigin(0, 1)
              .setDepth(5)
              .play(i + "_anim"),
          );
        let e = 0;
        a.update = (r) => {
          ((e -= r),
            !v.dead &&
              o(h, m - 6, t, 6) &&
              (T.type === "poison"
                ? v.statuses.apply({ type: "poison", chance: 1, dur: 3, power: 0.25 }, n())
                : (v.statuses.apply({ type: "chill", chance: 1, dur: 1, power: 0.4 }, 0),
                  e <= 0 &&
                    ((e = 0.5),
                    E.hurtPlayer({ dmg: n() * 0.6, element: "dark", knock: 0, dir: 0, melee: !1, srcX: h }))),
              Math.random() < r * 10 &&
                E.fx.burst("rise", v.cx, v.body.y, 1, T.type === "poison" ? 10543168 : 12607743)));
        };
        break;
      }
      case "quicksand":
      case "ice": {
        const i = T.type === "ice" ? "icefloor" : "quicksand";
        for (let e = 0; e < T.w; e++)
          a.sprites.push(
            R.image(h + e * TILE, m, i)
              .setOrigin(0, T.type === "ice" ? 0 : 0.3)
              .setDepth(4),
          );
        a.update = () => {
          const e = !v.dead && rectsOverlap(h, m - 3, t, 6, v.body.x - 3, v.body.y - 1, 6, 2);
          T.type === "ice" ? e && (E.surfaceFlags.ice = !0) : e && (E.surfaceFlags.quicksand = !0);
        };
        break;
      }
      case "stalactite": {
        const i = S.region.id === "snow" || S.region.theme === "snow" ? "icicle" : "stalactite",
          e = R.image(h + 8, m, i)
            .setOrigin(0.5, 0)
            .setDepth(5);
        a.sprites.push(e);
        let r = 0,
          l = 0;
        a.update = (s) => {
          (r === 0 && !v.dead && Math.abs(v.cx - (h + 8)) < 22 && v.body.y > m && ((r = 1), (l = 0.55), sound.play("warn")),
            r === 1 &&
              ((l -= s),
              (e.x = h + 8 + (Math.random() - 0.5) * 2),
              l <= 0 &&
                ((r = 2),
                e.setVisible(!1),
                E.projectiles.spawn(
                  { sprite: i, speed: 0, gravity: 900, life: 2, radius: 6 },
                  h + 8,
                  m + 10,
                  Math.PI / 2,
                  "enemy",
                  {
                    ehit: {
                      dmg: n() * 1.5,
                      element: i === "icicle" ? "ice" : "phys",
                      knock: 1,
                      dir: 1,
                      melee: !1,
                      srcX: h,
                    },
                  },
                  { vx: 0, vy: 60 },
                ))));
        };
        break;
      }
      case "fireJet": {
        a.sprites.push(R.image(h, m, "firevent").setOrigin(0, 1).setDepth(5));
        const i = [0, 1, 2].map((r) =>
          R.sprite(h + 8, m - 4 - r * 14, "flame")
            .setOrigin(0.5, 1)
            .setDepth(26)
            .setVisible(!1)
            .play("flame_anim"),
        );
        a.sprites.push(...i);
        let e = (T.x * 0.37) % 3;
        a.update = (r) => {
          e += r;
          const l = e % 3.2,
            s = l > 1.8 && l < 2.4,
            u = l >= 2.4;
          (s && Math.random() < r * 20 && E.fx.burst("spark", h + 8, m - 4, 1, 16744480),
            i.forEach((d, f) => d.setVisible(u).setScale(u ? 1.2 : 1, u ? 1.3 - f * 0.1 : 1)),
            u &&
              !v.dead &&
              rectsOverlap(h + 2, m - 48, 12, 48, v.body.x - 5, v.body.y - 22, 10, 22) &&
              E.hurtPlayer({
                dmg: n(),
                element: "fire",
                status: { type: "burn", chance: 1, dur: 2.5, power: 0.25 },
                knock: 1,
                dir: v.cx < h + 8 ? -1 : 1,
                melee: !1,
                srcX: h + 8,
              }));
        };
        break;
      }
      case "arrowTrap": {
        const i = R.image(h - TILE, m - TILE * 2, "arrowtrap")
          .setOrigin(0, 0)
          .setDepth(5)
          .setFlipX(!0);
        a.sprites.push(i);
        let e = 1 + Math.random();
        a.update = (r) => {
          e -= r;
          const l = v.cx - h;
          e <= 0 &&
            !v.dead &&
            l < 0 &&
            l > -280 &&
            Math.abs(v.cy - (m - 24)) < 60 &&
            ((e = 2.6),
            i.setTint(16736320),
            E.time.delayedCall(350, () => {
              (i.clearTint(),
                E.projectiles.spawn(
                  { sprite: "p_ebolt", speed: 380, life: 1.5, radius: 4 },
                  h - TILE,
                  m - 24,
                  Math.PI,
                  "enemy",
                  { ehit: { dmg: n(), element: "phys", knock: 1, dir: -1, melee: !1, srcX: h } },
                ),
                sound.play("shoot"));
            }));
        };
        break;
      }
      case "arcaneRune": {
        const i = R.sprite(h + 8, m, "runetrap", 0)
          .setOrigin(0.5, 1)
          .setDepth(5);
        a.sprites.push(i);
        let e = 0,
          r = 0,
          l = 0;
        a.update = (s) => {
          ((l -= s),
            e === 0 && l <= 0 && o(h - 2, m - 8, 20, 8) && ((e = 1), (r = 0.65), i.setFrame(1), sound.play("warn")),
            e === 1 &&
              ((r -= s),
              i.setAlpha(Math.floor(r * 16) % 2 ? 1 : 0.5),
              r <= 0 &&
                ((e = 0),
                (l = 2.5),
                i.setFrame(0).setAlpha(1),
                E.fx.anim("ring", h + 8, m - 8, { scale: 1.3, tint: 8429823 }),
                E.fx.burst("glow", h + 8, m - 8, 12, 8429823),
                sound.play("magic"),
                !v.dead &&
                  Math.hypot(v.cx - (h + 8), v.cy - (m - 10)) < 34 &&
                  E.hurtPlayer({
                    dmg: n() * 1.4,
                    element: "arcane",
                    knock: 1,
                    dir: v.cx < h + 8 ? -1 : 1,
                    melee: !1,
                    srcX: h + 8,
                  }))));
        };
        break;
      }
      default:
        return;
    }
    this.objs.push(a);
  }
  // 보물 상자: 그림·잠금·여는 연출·보상은 glue.js chestObj (4단계: 0 나무 · 1 철 · 2 황금 · 3 전설)
  chest(S, T, C, E, R, o = {}) {
    const v = FG.chestObj(this.s, this, this.st(S), T, C, E, R, o);
    return ((v.chunk = S), v);
  }

  // 예전 이벤트(보물 수레·매복·습격·정예 사냥터·제단·거래·균열·방랑 상인·황금 고블린·회복의 샘·무기고·유물·광맥·얼어붙은 모험가·룬 금고·상자 함정)는
  // 모두 지웠다 (2026-11-28 사용자 요청). 상자는 chests 목록으로 따로 놓인다
  update(S) {
    var E;
    const T = this.s.player;
    this.nearest = null;
    let C = 30;
    for (const R of this.objs)
      if (R.alive && ((E = R.update) == null || E.call(R, S), R.prompt && R.interact)) {
        const h = Math.abs(R.x - T.cx) + Math.abs(R.y - T.body.y) * 0.5;
        h < C && ((C = h), (this.nearest = R));
      }
  }
  interact() {
    var S;
    return (S = this.nearest) != null && S.interact ? (this.nearest.interact(), !0) : !1;
  }
  rebuild(S) {
    this.clear();
    for (const T of S) this.onChunkLoad(T);
  }
  clear() {
    for (const S of this.objs) this.kill(S);
    ((this.objs = []), (this.hittables = []));
  }
}
