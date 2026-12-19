// 몸 상자 · World(조각 불러오기 · 충돌 · 땅 높이)
import * as FG from "../forge/glue.js";
import { SKY_EDGE } from "../forge/zones.js";
import { installFinePhysics } from "../forge/finephys.js";
import { CHUNK_PX, CHUNK_TILES, DIST_OFS, FONT_TINY, GAME_H, REBASE_AT, REBASE_CHUNKS, TILE, WORLD_PX_H, WORLD_ROWS, defField } from "./consts.js";
import { hash2 } from "./rng.js";
import { T_AIR, T_CRUMBLE, T_PLATFORM, T_SOLID } from "./rules.js";
import { LevelGen, TILE_ROLE, bakeTiles } from "./levelgen.js";

export function makeBody(A, S, T, C) {
  return {
    x: A,
    y: S,
    w: T,
    h: C,
    vx: 0,
    vy: 0,
    onGround: !1,
    hitWall: 0,
    groundCode: 0,
    dropThrough: 0,
    groundGtx: 0,
    groundRow: 0,
  };
}

export class World {
  constructor(S, T) {
    defField(this, "gen");
    defField(this, "originChunk", 0);
    defField(this, "loaded", new Map());
    defField(this, "rtPool", []);
    defField(this, "crumbles", new Map());
    defField(this, "gates", new Set());
    defField(this, "onLoad", () => {});
    defField(this, "onUnload", () => {});
    ((this.scene = S), (this.gen = new LevelGen(T)));
    // 띠 그림판(512×768 RenderTexture)을 미리 만들어 둔다 (12/11 렉 줄이기): 처음 보이는 띠마다 만들면 프레임버퍼를 만드느라 멈칫한다
    //   탐험 장면을 만들 때(구역 로딩 화면 동안) 한꺼번에. 화면 근처에 한 번에 16~24장 쓴다
    for (let k = 0; k < 18; k++) this.rtPool.push(S.add.renderTexture(0, 0, CHUNK_PX, FG.BANDH).setOrigin(0, 0).setVisible(!1).setActive(!1));
  }
  lx(S) {
    return (S - this.originChunk * CHUNK_TILES) * TILE;
  }
  gtx(S) {
    return Math.floor(S / TILE) + this.originChunk * CHUNK_TILES;
  }
  distAt(S) {
    return S / TILE + this.originChunk * CHUNK_TILES - DIST_OFS;
  }
  chunkOfLocal(S) {
    return Math.floor(this.gtx(S) / CHUNK_TILES);
  }
  code(S, T) {
    if (T < 0 || T >= WORLD_ROWS) return T_AIR;
    if (S < 0 || this.gates.has(S) || SKY_EDGE.has(S)) return T_SOLID;
    const C = this.rawCode(S, T);
    if (C === T_CRUMBLE) {
      const E = this.crumbles.get(`${S},${T}`);
      if (E && E.state === "gone") return T_AIR;
    }
    return C;
  }
  rawCode(S, T) {
    const C = Math.floor(S / CHUNK_TILES);
    return this.gen.get(C).grid[T * CHUNK_TILES + (S - C * CHUNK_TILES)];
  }
  solid(S, T) {
    return this.code(S, T) === T_SOLID;
  }
  standable(S, T) {
    const C = this.code(S, T);
    return C !== T_AIR && C !== 7;
  }
  solidAtPx(S, T) {
    return this.solid(this.gtx(S), Math.floor(T / TILE));
  }

  groundRowAt(S) {
    const T = Math.floor(S / CHUNK_TILES),
      E = this.gen.get(T).ground[S - T * CHUNK_TILES];
    return E > 0 ? WORLD_ROWS - E : -1;
  }
  move(S, T, C = !0) {
    if (((S.hitWall = 0), !C)) {
      ((S.x += S.vx * T), (S.y += S.vy * T));
      return;
    }
    const E = Math.max(Math.abs(S.vx * T), Math.abs(S.vy * T)),
      R = Math.max(1, Math.ceil(E / 6)),
      h = T / R;
    const wasG = S.onGround;
    S.onGround = !1;
    for (let m = 0; m < R; m++) (this.moveX(S, S.vx * h), this.moveY(S, S.vy * h), this.slopeSnap(S, wasG));
    S.dropThrough > 0 && (S.dropThrough -= T);
    S.slopeT > 0 && (S.slopeT -= T);
  }
  // 경사: 4 = 오른쪽으로 오르막, 5 = 오른쪽으로 내리막. 발 중심을 경사면에 붙인다
  slopeSnap(S, wasG) {
    if (S.vy < -1) return;
    const col = this.gtx(S.x), r0 = Math.floor((S.y - 0.01) / TILE);
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      const v = this.code(col, r);
      if (v !== 4 && v !== 5) continue;
      const fx = Math.max(0, Math.min(TILE, S.x - this.lx(col)));
      const sy = r * TILE + (v === 4 ? TILE - fx : fx);
      if (S.y >= sy - (wasG || S.onGround ? 8 : 0) && S.y <= sy + TILE) {
        ((S.y = sy), (S.vy = 0), (S.onGround = !0), (S.groundCode = T_SOLID), (S.groundGtx = col), (S.groundRow = r), (S.slopeT = 0.25));
        return;
      }
    }
    // 경사 끝에서 평지로 넘어갈 때 살짝 박힌 몸을 위로 올림
    const v0 = this.code(col, r0);
    if ((v0 === T_SOLID || v0 === T_PLATFORM) && !this.solid(col, r0 - 1) && S.y - r0 * TILE <= 9 && (wasG || S.onGround) && S.slopeT > 0)
      ((S.y = r0 * TILE), (S.vy = 0), (S.onGround = !0), (S.groundCode = v0), (S.groundGtx = col), (S.groundRow = r0));
  }
  moveX(S, T) {
    if (T === 0) return;
    const C = S.x + T,
      E = T > 0 ? C + S.w / 2 : C - S.w / 2,
      R = this.gtx(E),
      h = Math.floor((S.y - S.h + 0.5) / TILE),
      m = Math.floor((S.y - 0.5) / TILE);
    for (let t = h; t <= m; t++)
      if (this.solid(R, t)) {
        if (t === m && t * TILE > S.y - 9 && !this.solid(R, t - 1) && !this.solid(R, Math.floor((t * TILE - S.h + 0.5) / TILE)) && (S.onGround || this.code(this.gtx(S.x), t) === 4 || this.code(this.gtx(S.x), t) === 5 || this.code(this.gtx(S.x), t - 1) === 4 || this.code(this.gtx(S.x), t - 1) === 5)) continue;
        ((S.x = T > 0 ? this.lx(R) - S.w / 2 - 0.01 : this.lx(R + 1) + S.w / 2 + 0.01),
          (S.vx = 0),
          (S.hitWall = T > 0 ? 1 : -1));
        return;
      }
    S.x = C;
    // 한 칸 턱을 넘었으면 발을 턱 위로 올린다 (안 올리면 벽 속에 박힘)
    const fr = Math.floor((S.y - 0.5) / TILE);
    this.solid(R, fr) && !this.solid(R, fr - 1) && (S.y = fr * TILE);
  }
  moveY(S, T) {
    if (T === 0) return;
    const C = S.y + T,
      E = this.gtx(S.x - S.w / 2 + 0.5),
      R = this.gtx(S.x + S.w / 2 - 0.5);
    if (T > 0) {
      // 발이 이미 블록 속이면 위로 빼낸다
      const fr = Math.floor((S.y - 0.5) / TILE), cx = this.gtx(S.x);
      if (this.solid(cx, fr) && !this.solid(cx, fr - 1) && S.y - fr * TILE < 12) {
        ((S.y = fr * TILE), (S.vy = 0), (S.onGround = !0), (S.groundCode = T_SOLID), (S.groundGtx = cx), (S.groundRow = fr));
        return;
      }
      const h = Math.floor((S.y - 1e-4) / TILE),
        m = Math.floor((C - 1e-4) / TILE);
      for (let t = h + 1; t <= m; t++)
        for (let a = E; a <= R; a++) {
          const v = this.code(a, t);
          if (v === 4 || v === 5 || v === 7) continue;
          if (!(v === T_AIR || ((v === T_PLATFORM || v === T_CRUMBLE || v === 6) && (S.dropThrough > 0 || S.y > t * TILE + 0.5)))) {
            ((S.y = t * TILE),
              (S.vy = 0),
              (S.onGround = !0),
              (S.groundCode = v),
              (S.groundGtx = a),
              (S.groundRow = t),
              v === T_CRUMBLE && this.touchCrumble(a, t));
            return;
          }
        }
      S.y = C;
    } else {
      const h = Math.floor((S.y - S.h) / TILE),
        m = Math.floor((C - S.h) / TILE);
      for (let t = h - 1; t >= m; t--)
        for (let a = E; a <= R; a++)
          if (this.solid(a, t)) {
            ((S.y = (t + 1) * TILE + S.h + 0.01), (S.vy = 0));
            return;
          }
      S.y = C;
    }
  }
  ledgeAhead(S, T, C = 6) {
    const E = S.x + T * (S.w / 2 + C),
      R = this.gtx(E),
      h = Math.floor((S.y + 1) / TILE);
    for (let m = 0; m < 3; m++) if (this.standable(R, h + m)) return !1;
    return !0;
  }
  wallAhead(S, T) {
    const C = this.gtx(S.x + T * (S.w / 2 + 3)),
      E = Math.floor((S.y - 2) / TILE);
    return this.solid(C, E) || this.solid(C, E - 1);
  }
  lineOfSight(S, T, C, E) {
    const R = Math.hypot(C - S, E - T),
      h = Math.ceil(R / 8);
    for (let m = 1; m < h; m++) {
      const t = S + ((C - S) * m) / h,
        a = T + ((E - T) * m) / h;
      if (this.solidAtPx(t, a)) return !1;
    }
    return !0;
  }
  touchCrumble(S, T) {
    const C = `${S},${T}`;
    let E = this.crumbles.get(C);
    (E || ((E = { state: "solid", t: 0, baseY: T * TILE }), this.crumbles.set(C, E)),
      E.state === "solid" && ((E.state = "shaking"), (E.t = 0.45)));
  }
  updateCrumbles(S, T) {
    for (const [C, E] of this.crumbles)
      if (E.state === "shaking")
        ((E.t -= S),
          E.sprite && (E.sprite.x = E.sprite.getData("bx") + (Math.random() - 0.5) * 2),
          E.t <= 0 &&
            ((E.state = "gone"),
            (E.t = 4),
            E.sprite &&
              ((E.sprite.x = E.sprite.getData("bx")),
              this.scene.tweens.add({ targets: E.sprite, y: E.baseY + 40, alpha: 0, duration: 400 }))));
      else if (E.state === "gone" && ((E.t -= S), E.t <= 0)) {
        const [R, h] = C.split(",").map(Number),
          m = this.lx(R),
          t = h * TILE;
        (T.x + T.w / 2 > m && T.x - T.w / 2 < m + TILE && T.y > t && T.y - T.h < t + TILE) ||
          ((E.state = "solid"),
          E.sprite &&
            (this.scene.tweens.killTweensOf(E.sprite),
            (E.sprite.y = E.baseY),
            (E.sprite.alpha = 0),
            this.scene.tweens.add({ targets: E.sprite, alpha: 1, duration: 300 })));
      }
  }
  // 지형은 조각(가로 512px) × 띠(세로 BANDH px)로 나눠 그린다: 화면 가까운 띠만 그림판을 만든다
  // (지도가 매우 높아서 조각 하나를 통째로 그리면 그림판이 너무 크다)
  bandRange() {
    const cam = this.scene.cameras.main, BH = FG.BANDH;
    const y0 = cam.scrollY - 220, y1 = cam.scrollY + GAME_H + 220;
    return [Math.max(0, Math.floor(y0 / BH)), Math.min(Math.ceil(WORLD_PX_H / BH) - 1, Math.floor(y1 / BH))];
  }
  update(S) {
    const T = this.chunkOfLocal(S);
    // 구역 밖 조각은 불러오지 않는다 (벽 너머는 비어 있다)
    for (let C = Math.max(0, T - 2); C <= T + 3; C++) this.loaded.has(C) || !FG.chunkSameZone(C, T) || this.loadChunk(C);
    for (const [C, E] of this.loaded) (C < T - 3 || C > T + 4 || !FG.chunkSameZone(C, T)) && this.unloadChunk(C, E);
    // 화면 높이 가까운 띠만
    const [b0, b1] = this.bandRange();
    for (const [C, E] of this.loaded) {
      for (let b = b0; b <= b1; b++) E.bands.has(b) || this.loadBand(C, E, b);
      for (const [b, B] of E.bands) (b < b0 - 1 || b > b1 + 1) && this.unloadBand(E, b, B);
    }
    // 곧 보일 띠(위아래 한 칸, 앞뒤 조각)를 미리 조금씩 그려 둔다
    if (FG.prepaint) {
      const pre = (C, b) => {
        if (b < 0 || b * FG.BANDH >= WORLD_PX_H) return;
        const d = this.gen.get(C);
        FG.prepaint(this.scene, d, C * CHUNK_TILES, (a, v) => this.rawCode(a, v), d.region, b);
      };
      for (const [C, E] of this.loaded) for (const b of [b0 - 1, b1 + 1]) E.bands.has(b) || pre(C, b);
      for (const C of [T + 4, T - 3]) if (C >= 0 && !this.loaded.has(C) && FG.chunkSameZone(C, T)) for (let b = b0; b <= b1; b++) pre(C, b);
    }
    FG.prepaintStep && FG.prepaintStep(5);
    this.gen.trim(T, 14);
  }
  loadChunk(S) {
    const T = this.gen.get(S);
    // 옆 구역은 벽 너머라 미리 만들 필요가 없다 (구역 하나를 통째로 설계하므로 비싸다)
    FG.chunkSameZone(S, S + 1) && this.gen.get(S + 1);
    const m = { data: T, bands: new Map() };
    (this.loaded.set(S, m), this.onLoad(T));
  }
  loadBand(S, M, b) {
    const T = M.data,
      C = bakeTiles(this.scene, T.region),
      BH = FG.BANDH,
      Y0 = b * BH,
      bh = Math.min(BH, WORLD_PX_H - Y0);
    let E = this.rtPool.pop();
    (E || (E = this.scene.add.renderTexture(0, 0, CHUNK_PX, BH).setOrigin(0, 0)),
      E.setVisible(!0).setActive(!0),
      E.clear(),
      E.setPosition(this.lx(S * CHUNK_TILES), Y0).setDepth(0));
    const R = [];
    E.beginDraw();
    for (const t of T.decor) {
      t.nat && FG.natDecorTex && FG.natDecorTex(this.scene, t.key);
      const a = this.scene.textures.get(t.key);
      if (!a || a.key === "__MISSING") continue;
      const v = a.getSourceImage(), y = (t.py ?? t.row * TILE) - v.height + 1;
      y + v.height > Y0 && y < Y0 + bh && E.batchDraw(t.key, t.x * TILE + 8 - v.width / 2, y - Y0);
    }
    for (const t of FG.pocketChunk(T.index) ? [] : T.signs) {
      const y = (t.py ?? t.row * TILE) - 28;
      y + 30 > Y0 && y < Y0 + bh && E.batchDraw("milestone_post", t.x * TILE + 2, y - Y0);
    }
    const h = S * CHUNK_TILES, r0 = Math.floor(Y0 / TILE), r1 = Math.min(WORLD_ROWS, Math.ceil((Y0 + bh) / TILE));
    for (let t = 0; t < CHUNK_TILES; t++) {
      const a = h + t;
      for (let v = r0; v < r1; v++) {
        const o = T.grid[v * CHUNK_TILES + t];
        if (o === T_AIR) continue;
        let n;
        if ((o === T_SOLID || o === T_PLATFORM || o >= 4) && FG.paintChunk) continue;
        if (o >= 4) continue;
        if (o === T_SOLID) {
          const i = v > 0 && this.rawCode(a, v - 1) === T_SOLID,
            e = v < WORLD_ROWS - 1 ? this.rawCode(a, v + 1) === T_SOLID : !0,
            r = this.rawCode(a - 1, v) === T_SOLID || a - 1 < 0,
            l = this.rawCode(a + 1, v) === T_SOLID,
            s = hash2(a, v);
          if (!i) n = r ? (l ? (s % 3 === 0 ? TILE_ROLE.top2 : TILE_ROLE.top) : TILE_ROLE.topR) : TILE_ROLE.topL;
          else if (!e) n = TILE_ROLE.ceil;
          else if (!r) n = TILE_ROLE.sideL;
          else if (!l) n = TILE_ROLE.sideR;
          else {
            let u = 0;
            for (let d = 1; d <= 4 && v - d >= 0 && this.rawCode(a, v - d) === T_SOLID; d++) u = d;
            n =
              u >= 4 ? (s % 11 === 0 ? TILE_ROLE.fill2 : TILE_ROLE.deep) : s % 9 === 0 ? TILE_ROLE.fill2 : s % 3 === 0 ? TILE_ROLE.fill3 : TILE_ROLE.fill;
          }
        } else if (o === T_PLATFORM) {
          const i = this.rawCode(a - 1, v) === T_PLATFORM,
            e = this.rawCode(a + 1, v) === T_PLATFORM;
          n = i ? (e ? TILE_ROLE.platM : TILE_ROLE.platR) : TILE_ROLE.platL;
        } else {
          const i = this.scene.add
            .image(this.lx(a), v * TILE, C, TILE_ROLE.crumble)
            .setOrigin(0, 0)
            .setDepth(1);
          i.setData("bx", i.x);
          const e = this.crumbles.get(`${a},${v}`) ?? { state: "solid", t: 0, baseY: v * TILE };
          ((e.sprite = i), this.crumbles.set(`${a},${v}`, e), e.state === "gone" && i.setAlpha(0), R.push(i));
          continue;
        }
        E.batchDrawFrame(C, n, t * TILE, v * TILE - Y0);
      }
    }
    E.endDraw();
    FG.paintChunk && FG.paintChunk(this.scene, E, T, h, (a, v) => this.rawCode(a, v), T.region, b);
    for (const t of FG.pocketChunk(T.index) ? [] : T.signs) {
      const y = (t.py ?? t.row * TILE) - 27;
      if (!(y + 12 > Y0 && y < Y0 + bh)) continue;
      const a = this.scene.add.text(0, 0, `${t.dist}`, { fontFamily: FONT_TINY, fontSize: "8px", color: "#3a2a1a" });
      (E.draw(a, t.x * TILE + 2 + 6 - a.width / 2, y - Y0), a.destroy());
    }
    M.bands.set(b, { rt: E, crumbleSprites: R });
  }
  unloadBand(M, b, B) {
    (B.rt.setVisible(!1).setActive(!1), this.rtPool.push(B.rt));
    for (const E of B.crumbleSprites) (this.scene.tweens.killTweensOf(E), E.destroy());
    M.bands.delete(b);
  }
  // 조각을 옮긴 뒤(기준 조각이 바뀜) 띠 그림판 자리 다시 맞추기
  placeBands() {
    for (const [a, v] of this.loaded) for (const B of v.bands.values()) B.rt.x = this.lx(a * CHUNK_TILES);
  }
  unloadChunk(S, T) {
    this.onUnload(T.data);
    for (const [b, B] of T.bands) this.unloadBand(T, b, B);
    const C = S * CHUNK_TILES;
    for (const [E, R] of this.crumbles) {
      const h = Number(E.split(",")[0]);
      h >= C && h < C + CHUNK_TILES && ((R.sprite = void 0), R.state !== "gone" && this.crumbles.delete(E));
    }
    this.loaded.delete(S);
  }
  maybeRebase(S) {
    if (Math.abs(S) < REBASE_AT) return 0;
    const C = (S > 0 ? 1 : -1) * REBASE_CHUNKS;
    if (this.originChunk + C < 0) return 0;
    this.originChunk += C;
    const E = C * CHUNK_PX;
    for (const [R, h] of this.loaded)
      for (const B of h.bands.values()) {
        B.rt.x = this.lx(R * CHUNK_TILES);
        for (const m of B.crumbleSprites) ((m.x -= E), m.setData("bx", m.getData("bx") - E));
      }
    return E;
  }
  destroy() {
    for (const [S, T] of this.loaded) this.unloadChunk(S, T);
    for (const S of this.rtPool) S.destroy();
    this.rtPool = [];
  }
}

// 자연 지형: 픽셀 단위 충돌로 move·moveX·moveY·solidAtPx·ledgeAhead·wallAhead를 바꾼다 (예전 칸 지형도 그대로 처리)
installFinePhysics(World.prototype, { gt: TILE, vt: CHUNK_TILES, Oe: WORLD_PX_H, fe: T_SOLID, ze: T_AIR, plat: T_PLATFORM, SKY_EDGE, Ft: WORLD_ROWS, planAt: (C) => FG.planAt(C) });
