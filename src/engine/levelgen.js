// 옛 레벨 생성(칸 격자) · 칸 그림
import * as FG from "../forge/glue.js";
import { FRDECOR } from "../forge/bg.js";
import { CHUNK_TILES, DIST_OFS, TILE, TOPR, UGR, WORLD_ROWS, defField } from "./consts.js";
import { PixelCanvas, addSheet, mixColor, shade } from "./pixel.js";
import { AFFIX_IDS, MONSTER_BY_ID } from "./data/monsters.js";
import { Rng, hash2 } from "./rng.js";
import { REGIONS, regionAt, regionIndexAt, themeOf } from "./data/progress.js";
import { MAX_GROUND_H, MAX_STEP, MIN_GROUND_H, MIN_HEADROOM, T_AIR, T_CRUMBLE, T_PLATFORM, T_SOLID, canJumpTo, chunkOfDist, distOfChunk, zoneScaling } from "./rules.js";

class ColumnBuilder {
  constructor(S, T, C) {
    defField(this, "cols", []);
    defField(this, "plats", []);
    defField(this, "hazards", []);
    defField(this, "noSpawn", new Set());
    defField(this, "decorHints", []);
    defField(this, "h");
    defField(this, "ceilMode");
    defField(this, "ceilH", 0);
    defField(this, "safePits", !1);
    ((this.rng = C), (this.h = S), (this.ceilMode = T), (this.ceilH = 4));
  }
  get x() {
    return this.cols.length;
  }
  get room() {
    return CHUNK_TILES - this.cols.length;
  }
  push(S) {
    let T = 0;
    (this.ceilMode &&
      S > 0 &&
      ((this.ceilH = Math.max(2, Math.min(WORLD_ROWS - S - MIN_HEADROOM - TOPR, this.ceilH + this.rng.int(-1, 1)))), (T = this.ceilH + TOPR)),
      this.cols.push({ g: S, c: T }));
  }
  flat(S) {
    for (let T = 0; T < S && this.room > 0; T++) this.push(this.h);
  }
  setH(S) {
    this.h = Math.max(MIN_GROUND_H, Math.min(MAX_GROUND_H, S));
  }
  pit(S) {
    for (let T = 0; T < S && this.room > 0; T++)
      (this.noSpawn.add(this.x), this.cols.push({ g: this.safePits ? Math.max(1, this.h - 3) : 0, c: 0 }));
  }
  surfaceRow(S = this.h) {
    return WORLD_ROWS - S;
  }
  // 경사 오르막·내리막 (한 칸에 한 단씩)
  rampUp(S) {
    this.slopes = this.slopes ?? [];
    for (let T = 0; T < S && this.room > 0 && this.h + 1 <= MAX_GROUND_H; T++) (this.slopes.push({ x: this.x, row: WORLD_ROWS - (this.h + 1), code: 4 }), this.push(this.h), this.setH(this.h + 1));
  }
  rampDown(S) {
    this.slopes = this.slopes ?? [];
    for (let T = 0; T < S && this.room > 0 && this.h - 1 >= MIN_GROUND_H; T++) (this.setH(this.h - 1), this.slopes.push({ x: this.x, row: WORLD_ROWS - (this.h + 1), code: 5 }), this.push(this.h));
  }
}

export class LevelGen {
  constructor(S) {
    defField(this, "meta", new Map());
    defField(this, "cache", new Map());
    this.seed = S;
  }
  getMeta(S) {
    if (S < 0) return { endH: 4 + UGR, event: null };
    let T = this.meta.get(S);
    if (T) return T;
    let C = S;
    for (; C > 0 && !FG.zoneFirst(C) && !this.meta.has(C - 1);) C--;
    for (let E = C; E <= S; E++) this.get(E);
    return this.meta.get(S);
  }
  get(S) {
    var h, m;
    const T = this.cache.get(S);
    if (T) return T;
    const C = S === 0 || FG.zoneFirst(S) ? 4 + UGR : this.getMeta(S - 1).endH,
      E = [];
    for (let t = 1; t <= 4; t++)
      E.push(S - t >= 0 ? (((h = this.meta.get(S - t)) == null ? void 0 : h.event) ?? null) : null);
    const R = this.generate(S, C, E);
    FG.zoneWalls(S, R);
    return (
      this.cache.set(S, R),
      this.meta.set(S, { endH: R.endH, event: ((m = R.event) == null ? void 0 : m.type) ?? null }),
      R
    );
  }
  isArena(S) {
    if (S < 0) return !1;
    const rg = regionAt(Math.max(0, distOfChunk(S) + CHUNK_TILES / 2));
    if (!rg.boss || FG.NEW_BOSS) return !1; // ④ 새 보스 방(natgen bossRoom)으로 바꿨다
    const v = chunkOfDist(rg.end);
    return S === v || S === v + 1;
  }
  // 지하·하늘 루트가 있는 조각: 처음 몇 조각과 보스 방 근처는 비운다
  tunnelAt(S) {
    return S > 2 && !this.isArena(S - 2) && !this.isArena(S - 1) && !this.isArena(S) && !this.isArena(S + 1);
  }
  midBossAt(S) {
    return S % 6 === 4 && this.tunnelAt(S - 1) && this.tunnelAt(S + 1);
  }
  trim(S, T = 12) {
    for (const C of this.cache.keys()) Math.abs(C - S) > T && this.cache.delete(C);
  }

  generate(S, T, C) {
    const E = new Rng(hash2(this.seed, S)),
      R = distOfChunk(S),
      h = Math.max(0, R + CHUNK_TILES / 2),
      m = regionAt(h),
      t = regionIndexAt(h),
      a = zoneScaling(Math.max(0, R)),
      v = chunkOfDist(m.end),
      o = !FG.NEW_BOSS && !!m.boss && (S === v || S === v + 1),
      n = !o && S > 2 && !FG.peakChunk(S) && E.chance(m.ceiling),
      i = new ColumnBuilder(T, n, E);
    i.safePits = m.idx === 0;
    let e = null;
    if (!o && (S === 0 || FG.zoneEdge(S) || FG.groundPeakChunk(S))) {
      (i.setH(6 + UGR), i.flat(CHUNK_TILES));
      for (let y = 0; y < CHUNK_TILES; y++) i.noSpawn.add(y);
    } else if (o) {
      e = { boss: m.boss, part: S === v ? 0 : 1, regionIdx: t };
      const y = 6 + UGR;
      if (e.part === 0) {
        for (; i.x < 10;) (i.h > y ? i.setH(Math.max(y, i.h - 2)) : i.h < y && i.setH(Math.min(y, i.h + 2)), i.flat(2));
        (i.setH(y), i.flat(CHUNK_TILES - i.x));
      } else (i.setH(y), i.flat(CHUNK_TILES));
      for (let x = 0; x < CHUNK_TILES; x++) i.noSpawn.add(x);
    } else {
      this.tplState = this.tplState ?? new Map();
      FG.designChunk(i, { rng: i.rng, region: m, dist: R, S, Ft: WORLD_ROWS, state: this.tplState, hazard: (nm) => this.pattern(nm, i, m, R, a.tier) });
      // 하늘 루트 (천장 있는 조각·보스 근처 제외)
      S > 2 && !n && this.tunnelAt(S) && (i.sky = FG.skyRoute(i, { S, seed: this.seed, rng: i.rng, Ft: WORLD_ROWS, peak: FG.peakChunk(S), ladder: FG.ladderChunk(S) }));
    }
    this.validate(i);
    const r = new Uint8Array(CHUNK_TILES * WORLD_ROWS),
      l = [],
      s = [];
    for (let y = 0; y < CHUNK_TILES; y++) {
      const x = i.cols[y] ?? { g: i.h, c: 0 };
      (l.push(x.g), s.push(x.c));
      for (let w = 0; w < WORLD_ROWS; w++) ((x.g > 0 && w >= WORLD_ROWS - x.g) || w < x.c) && (r[w * CHUNK_TILES + y] = T_SOLID);
    }
    for (const y of i.plats)
      for (let x = 0; x < y.w; x++) {
        const w = y.x + x;
        w >= 0 &&
          w < CHUNK_TILES &&
          y.row >= 0 &&
          y.row < WORLD_ROWS &&
          r[y.row * CHUNK_TILES + w] === T_AIR &&
          (r[y.row * CHUNK_TILES + w] = y.crumble ? T_CRUMBLE : T_PLATFORM);
      }
    for (const y of i.blocks ?? [])
      for (let rr = 0; rr < y.h; rr++) {
        const inset = y.taper ? Math.floor(rr * y.taper) : 0;
        for (let x = inset; x < y.w - inset; x++) {
          const w = y.x + x, row = y.row + rr;
          w >= 0 && w < CHUNK_TILES && row >= 0 && row < WORLD_ROWS && r[row * CHUNK_TILES + w] !== T_SOLID && (r[row * CHUNK_TILES + w] = 7);
        }
      }
    // 땅에 붙은 지형은 단단한 땅으로 (아래부터 이어진 칸)
    for (let x = 0; x < CHUNK_TILES; x++)
      for (let w = WORLD_ROWS - 2; w >= 0; w--) r[w * CHUNK_TILES + x] === 7 && r[(w + 1) * CHUNK_TILES + x] === T_SOLID && (r[w * CHUNK_TILES + x] = T_SOLID);
    // 떠 있는 지형도 보이는 그대로 단단하게 (예전엔 몸이 통과해서 벽 속에 들어갈 수 있었다)
    for (let q = 0; q < r.length; q++) r[q] === 7 && (r[q] = T_SOLID);
    for (const y of i.slopes ?? []) y.x >= 0 && y.x < CHUNK_TILES && y.row >= 0 && y.row < WORLD_ROWS && r[y.row * CHUNK_TILES + y.x] === T_AIR && (r[y.row * CHUNK_TILES + y.x] = y.code);
    !e && FG.groundRepair(S, r, CHUNK_TILES, WORLD_ROWS);
    // 하늘·동굴 구역: 조각 전체를 새로 채운다 (지상 구역 ▲ 문 조각은 징검다리만)
    const zg = FG.zoneGen(S, r, l, s, { vt: CHUNK_TILES, Ft: WORLD_ROWS, fe: T_SOLID, ze: T_AIR, plat: T_PLATFORM, seed: this.seed, arena: !!e });
    zg && !zg.partial && (zg.keepHazards || (i.hazards.length = 0), (i.slopes = []), (i.decorHints = []), (i.extraSpawns = []));
    // 자연 지형: 함정은 생성기가 평평한 자리(칸 경계 높이)에 직접 놓는다
    zg?.natural && (i.hazards = e ? [] : zg.hazards);
    const fine = zg?.fine ?? null, gy = zg?.gy ?? null, flat = zg?.flat ?? null;
    // 그 칸에 물건을 놓아도 되는가 (자연 지형은 칸 전체가 평평해야)
    const flatOK = (P) => !flat || (P >= 0 && P < CHUNK_TILES && flat[P] === 1);
    const pyAt = (P) => (gy && gy[P] >= 0 ? gy[P] : (WORLD_ROWS - l[P]) * TILE);
    zg && !e && (i.sky = { clouds: zg.clouds, chests: zg.chests, spawns: [] });
    // 지하 동굴 (설계된 조각만)
    let caveOut = { shafts: [], spawns: [], caves: [], strong: [], mid: null };
    if (!e && !(zg && !zg.partial) && this.tunnelAt(S) && !FG.skyZone(S)) {
      caveOut = { spawns: [], ...FG.carveUnderground(r, l, { S, seed: this.seed, rng: E, vt: CHUNK_TILES, Ft: WORLD_ROWS, codes: { fe: T_SOLID, ze: T_AIR, plat: T_PLATFORM }, hasL: this.tunnelAt(S - 1), hasR: this.tunnelAt(S + 1), mid: this.midBossAt(S), regionIdx: m.idx ?? t, forceShaft: FG.shaftChunk(S), noMidShaft: FG.groundPeakChunk(S), slopeCols: new Set((i.slopes ?? []).map((y) => y.x)) }) };
      for (let y = i.hazards.length - 1; y >= 0; y--) {
        const x = i.hazards[y];
        caveOut.shafts.some(([sx, w]) => x.x + (x.w ?? 1) > sx - 1 && x.x < sx + w + 1) && i.hazards.splice(y, 1);
      }
      caveOut.spawns.length && (i.extraSpawns = [...(i.extraSpawns ?? []), ...caveOut.spawns]);
      for (const y of caveOut.slopes ?? []) r[y.row * CHUNK_TILES + y.x] === T_AIR && (r[y.row * CHUNK_TILES + y.x] = y.code);
    }
    // 빠지면 못 나오는 구덩이에 발판을 놓는다
    zg || FG.fixTraps(r, { vt: CHUNK_TILES, Ft: WORLD_ROWS, fe: T_SOLID, ze: T_AIR, plat: T_PLATFORM });
    let u = l[CHUNK_TILES - 1];
    u <= 0 && (u = i.h);
    for (let y = i.hazards.length - 1; y >= 0; y--) {
      const x = i.hazards[y];
      if (x.x < 0 || x.x >= CHUNK_TILES) {
        i.hazards.splice(y, 1);
        continue;
      }
      if (x.natural) continue;
      if (x.type === "stalactite") {
        s[x.x] <= 0 ? i.hazards.splice(y, 1) : (x.row = s[x.x]);
        continue;
      }
      if (x.type !== "arrowTrap") {
        if (l[x.x] <= 0) {
          i.hazards.splice(y, 1);
          continue;
        }
        ((x.row = WORLD_ROWS - l[x.x]), (x.w = Math.max(1, Math.min(x.w, CHUNK_TILES - x.x))));
        for (let w = 1; w < x.w; w++)
          if (l[x.x + w] !== l[x.x]) {
            x.w = w;
            break;
          }
      }
    }
    const d = [];
    // 구역 설계가 무리·상자를 직접 놓은 구역(층별 몬스터)은 무작위 배치를 쓰지 않는다
    const planned = !!zg?.planned;
    if (!e && S > 0 && !planned) {
      const y = m.density * a.densityMult * (R < 60 ? 0.7 : 1.7) * 0.55;
      let x = Math.floor(y) + (E.chance(y - Math.floor(y)) ? 1 : 0);
      R < 30 && (x = Math.min(x, 2));
      const w = new Set();
      for (let M = 0; M < x; M++) {
        let P = E.weighted(m.enemies, (V) => V.w),
          L = MONSTER_BY_ID[P.id];
        let O = -1;
        for (let V = 0; V < 12; V++) {
          const W = E.int(3, CHUNK_TILES - 3);
          if (!(i.noSpawn.has(W) || l[W] <= 0 || w.has(W)) && !i.hazards.some((k) => W >= k.x - 1 && W <= k.x + k.w)) {
            O = W;
            break;
          }
        }
        if (O < 0) continue;
        (w.add(O), w.add(O - 1), w.add(O + 1));
        const F = WORLD_ROWS - l[O],
          D = L.flying ? Math.max(s[O] + 2, F - E.int(4, 6)) : F,
          B = E.chance(m.eliteChance + a.eliteBonus),
          I = [];
        B && m.elites && m.elites.length && E.chance(0.6) && ((P = { id: E.pick(m.elites) }), (L = MONSTER_BY_ID[P.id]));
        if (B && L.ai !== "golden" && (I.push(E.pick(AFFIX_IDS)), E.chance(0.12 + a.tier * 0.02))) {
          let V = E.pick(AFFIX_IDS);
          V !== I[0] && I.push(V);
        }
        const N = I.length ? 1 : FG.packSize(L, E);
        for (let V = 0; V < N; V++) {
          const W = Math.min(CHUNK_TILES - 1, O + V * 2);
          (l[W] <= 0 && !L.flying) ||
            d.push({
              id: `${S}:${d.length}`,
              enemy: P.id,
              x: W,
              row: L.flying ? D : WORLD_ROWS - l[W],
              traits: V === 0 ? I : [],
            });
        }
      }
    }
    // 황금 고블린: 구역마다 낮은 확률로 직접 배치
    // 황금 고블린은 없앴다 (사용자 요청 2026-11-20)
    if (!1 && !e && S > 2 && R >= 60 && E.chance(0.07)) {
      for (let V = 0; V < 10; V++) {
        const W = E.int(4, CHUNK_TILES - 4);
        if (l[W] > 0 && !i.noSpawn.has(W) && !i.hazards.some((k) => W >= k.x - 1 && W <= k.x + k.w)) {
          d.push({ id: `${S}:${d.length}`, enemy: "golden", x: W, row: WORLD_ROWS - l[W], traits: [] });
          break;
        }
      }
    }
    // 하늘섬·동굴 층 위의 적
    if (!e && zg?.spawns)
      for (const sp of zg.spawns) {
        if (sp.enemy) {
          // 설계된 무리: 우두머리만 정예가 될 수 있다 (정예 종류는 그 층 목록에서)
          const LP = m.layers?.[sp.layer] ?? m;
          let id = sp.enemy;
          const tr = [];
          // 상자를 지키는 무리는 상자 등급대로 (1 = 정예 특성 · 2 = 정예 종 + 특성 둘), 아니면 무작위
          const forced = sp.guard != null ? sp.elite ?? 0 : -1;
          if (sp.lead && (forced > 0 || (forced < 0 && E.chance(m.eliteChance + a.eliteBonus + (sp.big ? 0.15 : 0))))) {
            LP.elites?.length && (forced === 2 || (forced < 0 && E.chance(0.6))) && (id = E.pick(LP.elites));
            tr.push(E.pick(AFFIX_IDS));
            if (forced === 2 || (forced < 0 && E.chance(0.12 + a.tier * 0.02))) {
              const V = E.pick(AFFIX_IDS);
              V !== tr[0] && tr.push(V);
            }
          }
          // 아직 그림·행동이 없는 몬스터는 건너뛴다
          if (!MONSTER_BY_ID[id] || !FG.foeReady(id)) continue;
          const fl = !!MONSTER_BY_ID[id]?.flying;
          // 특성 둘을 꼭 받아야 하면 다른 것으로
          forced === 2 && tr.length < 2 && tr.push(AFFIX_IDS[(AFFIX_IDS.indexOf(tr[0]) + 1) % AFFIX_IDS.length]);
          d.push({ id: `${S}:${d.length}`, enemy: id, x: sp.x, row: fl ? Math.floor(sp.fy / TILE) : sp.row, py: fl ? sp.fy : sp.py, traits: tr, layer: sp.layer, camp: sp.camp, ox: sp.ox });
          continue;
        }
        const pool = m.enemies.filter((V) => !!MONSTER_BY_ID[V.id]?.flying === !!sp.fly);
        if (!pool.length) continue;
        const P = E.weighted(pool, (V) => V.w);
        d.push({ id: `${S}:${d.length}`, enemy: P.id, x: sp.x, row: sp.row, traits: E.chance(m.eliteChance + a.eliteBonus) ? [E.pick(AFFIX_IDS)] : [] });
      }
    // 지하 루트: 강한 적 (정예가 많다) + 중간 보스
    // 몬스터 명단이 빈 곳(시험장 끝 너머 등)에서는 강한 적 · 중간 보스를 만들지 않는다 (빈 목록 .id 오류)
    if (!e && caveOut.strong && m.enemies?.length)
      for (const sp of caveOut.strong) {
        const pool = m.enemies.filter((V) => !MONSTER_BY_ID[V.id].flying && MONSTER_BY_ID[V.id].ai !== "turret");
        const P = E.chance(0.45) && m.elites?.length ? { id: E.pick(m.elites) } : E.weighted(pool.length ? pool : m.enemies, (V) => V.w);
        d.push({ id: `${S}:${d.length}`, enemy: P.id, x: sp.x, row: sp.row, traits: E.chance(0.65) ? [E.pick(AFFIX_IDS)] : [] });
      }
    if (!e && caveOut.mid && (m.elites?.length || m.enemies?.length)) {
      const bossId = m.elites?.length ? E.pick(m.elites) : E.weighted(m.enemies, (V) => V.w).id;
      let t1 = E.pick(AFFIX_IDS), t2 = E.pick(AFFIX_IDS);
      t2 === t1 && (t2 = AFFIX_IDS[(AFFIX_IDS.indexOf(t1) + 1) % AFFIX_IDS.length]);
      d.push({ id: `${S}:${d.length}`, enemy: bossId, x: caveOut.mid.x, row: caveOut.mid.row, traits: [t1, t2], mid: 1 });
    }
    // 하늘 루트: 적은 드물게
    if (!e && i.sky)
      for (const sp of i.sky.spawns) {
        const fl = m.enemies.filter((V) => MONSTER_BY_ID[V.id].flying);
        fl.length && d.push({ id: `${S}:${d.length}`, enemy: E.pick(fl).id, x: sp.x, row: Math.max(2, sp.row), traits: [] });
      }
    // 직접 그린 맵 조각의 높은 층 적 배치
    if (!e && S > 0 && R >= 30 && i.extraSpawns && m.enemies?.length)
      for (const sp of i.extraSpawns) {
        if (!E.chance(0.55)) continue;
        const P = E.weighted(m.enemies, (V) => V.w);
        d.push({ id: `${S}:${d.length}`, enemy: P.id, x: sp.x, row: sp.row, traits: [] });
      }
    // 예전 이벤트는 더 만들지 않는다 (2026-11-28)
    const f = null;
    const c = S >= v - 1 && S <= v + 1;
    // 추가 보물 상자
    const chests = [];
    if (!e && !c && S > 1 && !planned) {
      const want = (E.chance(0.55) ? 1 : 0) + (E.chance(0.2) ? 1 : 0);
      for (let k = 0; k < want; k++)
        for (let M = 0; M < 14; M++) {
          const P = E.int(4, CHUNK_TILES - 5);
          if (
            l[P] > 0 &&
            l[P] === l[P + 1] &&
            l[P] === l[P - 1] &&
            flatOK(P - 1) && flatOK(P) && flatOK(P + 1) &&
            !(f && Math.abs(f.x - P) < 6) &&
            !caveOut.shafts.some(([sx, w]) => P >= sx - 1 && P <= sx + w) &&
            !chests.some((q) => Math.abs(q.x - P) < 6) &&
            !i.hazards.some((L) => P >= L.x - 2 && P <= L.x + L.w + 1)
          ) {
            const rr = E.next();
            chests.push({ x: P, row: WORLD_ROWS - l[P], py: pyAt(P), tier: rr < 0.06 ? 2 : rr < 0.32 ? 1 : 0 });
            break;
          }
        }
    }
    !e && i.sky && chests.push(...i.sky.chests);
    if (FG.pocketChunk(S)) {
      for (const sp of d) E.chance(0.3) && sp.traits.push(E.pick(AFFIX_IDS));
      // 던전 끝 보물: 평평한 칸을 찾아 (자연 지형은 칸 높이가 제각각)
      const near = (P0) => { for (const d2 of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) if (l[P0 + d2] > 0 && flatOK(P0 + d2)) return P0 + d2; return l[P0] > 0 ? P0 : -1; };
      const c1 = near(24), c2 = near(Math.min(c1 < 0 ? 20 : c1 - 4, 20));
      FG.pocketLast(S) && c1 >= 0 && chests.push({ x: c1, row: WORLD_ROWS - l[c1], py: pyAt(c1), tier: 2 });
      FG.pocketLast(S) && c2 >= 0 && c2 !== c1 && chests.push({ x: c2, row: WORLD_ROWS - l[c2], py: pyAt(c2), tier: 1 });
    }
    const p = [...i.decorHints];
    this.decorate(p, l, s, i, m, E);
    // 자연 지형: 옛 공용 장식(흰 기둥·파란 수정·등불)은 쓰지 않는다 — 구역 소품은 생성기(natgen placeProps · terrfine)가 놓는다
    if (gy) p.length = 0;
    // 자연 지형: 생성기가 고른 나무·폐허 그림 (실제 지면 높이에 선다)
    zg?.trees && p.push(...zg.trees);
    const g = [];
    for (let y = 0; y < CHUNK_TILES; y++) {
      const x = S * CHUNK_TILES + y - DIST_OFS;
      x > 0 && x % 100 === 0 && l[y] > 0 && !e && g.push({ x: y, row: WORLD_ROWS - l[y], py: pyAt(y), dist: x });
    }
    return {
      index: S,
      region: m,
      regionIdx: t,
      ground: l,
      ceil: s,
      grid: r,
      hazards: i.hazards,
      spawns: d,
      decor: p,
      event: f,
      chests,
      ug: zg && !zg.partial ? zg.ug : caveOut.ug,
      pools: caveOut.pools,
      clouds: i.sky?.clouds,
      peak: zg?.peak ?? i.sky?.peak ?? null,
      deep: zg?.deep ?? caveOut.deep ?? null,
      arena: e,
      endH: u,
      signs: g,
      fine,
      gy,
      flat,
      nodes: zg?.nodes ?? [],
    };
  }

  maxGap(S) {
    return S < 300 ? 2 : S < 1500 ? 3 : 4;
  }
  pattern(S, T, C, E, R) {
    const h = T.rng,
      m = C.hazards;
    switch (S) {
      case "flat":
        T.flat(h.int(3, 7));
        break;
      case "steps": {
        const t = h.int(2, 3),
          a = T.h > 9 ? -1 : T.h < 5 || h.chance(0.5) ? 1 : -1;
        for (let v = 0; v < t; v++) (T.setH(T.h + a * h.int(1, 2)), T.flat(h.int(2, 3)));
        break;
      }
      case "hill":
      case "dunes": {
        const t = h.int(2, 3);
        (T.rampUp(t), T.flat(h.int(2, 4)), T.rampDown(t), T.flat(2));
        break;
      }
      case "slopehill": {
        // 완만한 언덕: 경사로 올라 꼭대기를 지나 내려온다
        const t = h.int(2, 4);
        (T.flat(1), T.rampUp(t), T.flat(h.int(2, 5)), h.chance(0.4) && (T.rampUp(h.int(1, 2)), T.flat(h.int(2, 3))), T.rampDown(h.int(2, 4)), T.flat(1));
        break;
      }
      case "ramps": {
        // 경사와 턱이 섞인 오르내림
        const up = T.h < 8 || (T.h < 12 && h.chance(0.6));
        for (let k = 0; k < 2; k++) (up ? T.rampUp(h.int(1, 3)) : T.rampDown(h.int(1, 3)), T.flat(h.int(1, 3)), h.chance(0.4) && T.setH(T.h + (up ? 1 : -1)), T.flat(1));
        break;
      }
      case "skyclimb": {
        // 높이 쌓인 섬 계단: 위로 올라갔다가 반대편으로 내려온다
        if (T.room < 20) {
          T.flat(T.room);
          break;
        }
        T.flat(2);
        const x0 = T.x, base = T.surfaceRow();
        T.blocks = T.blocks ?? [];
        let cx = 1, row = base;
        const n = h.int(3, 4);
        for (let k = 0; k < n; k++) {
          row = Math.max(4, row - h.int(2, 3) * (k < n - 1 ? 1 : 0));
          const w = h.int(3, 5);
          T.blocks.push({ x: x0 + cx, row, w, h: h.int(2, 4), taper: 0.7 });
          cx += w + h.int(1, 2);
        }
        T.flat(Math.min(cx + 1, T.room - 2));
        break;
      }
      case "bumps": {
        for (let t = 0; t < 4; t++) (T.setH(T.h + (t % 2 ? -1 : 1)), T.flat(2));
        T.decorHints.push({ key: "d_darktree", x: T.x - 4, row: 0 });
        break;
      }
      case "gap": {
        if (T.room < 9) {
          T.flat(T.room);
          break;
        }
        T.flat(2);
        const t = h.int(2, this.maxGap(E));
        if (E > 200 || C.idx !== 0) T.pit(t);
        else {
          const v = T.h;
          T.setH(Math.max(MIN_GROUND_H, v - 2));
          for (let o = 0; o < t; o++) (T.noSpawn.add(T.x), T.push(T.h));
          T.setH(v);
        }
        (T.setH(T.h + h.int(-2, 1)), T.flat(3));
        break;
      }
      case "platforms":
      case "floating": {
        if (T.room < 14) {
          T.flat(T.room);
          break;
        }
        T.flat(2);
        const t = h.int(2, 3),
          a = T.surfaceRow();
        T.x - 1;
        let v = a;
        const o = T.x;
        let n = 0;
        for (let r = 0; r < t; r++) {
          const l = h.int(2, 3),
            s = h.int(2, 3),
            u = Math.max(4, Math.min(WORLD_ROWS - 4, v + h.int(-2, 1))),
            d = o + n + l;
          (T.plats.push({ x: d, row: u, w: s, crumble: S === "floating" && m.includes("crumble") && h.chance(0.4) }),
            (n += l + s),
            (v = u));
        }
        const i = n + 2;
        T.pit(Math.min(i, T.room - 3));
        const e = WORLD_ROWS - v + h.int(-1, 0);
        (T.setH(e), T.flat(3));
        break;
      }
      case "pillar": {
        T.flat(2);
        const t = T.h;
        (T.setH(T.h + h.int(2, 3)), T.flat(h.int(1, 2)), T.setH(t), T.flat(2));
        break;
      }
      case "valley": {
        T.flat(1);
        const t = T.h;
        (T.setH(T.h - h.int(2, 3)), T.flat(h.int(3, 5)), m.includes("stalactite") && T.ceilMode, T.setH(t), T.flat(2));
        break;
      }
      case "ruins": {
        T.flat(1);
        const t = T.x;
        (T.decorHints.push({
          key: (C.theme ?? C.id) === "desert" ? "d_pillar_sand" : (C.theme ?? C.id) === "kingdom" ? "d_column" : "d_ruin",
          x: t + 1,
          row: 0,
        }),
          T.flat(2),
          T.setH(T.h + 2),
          T.flat(2),
          T.setH(T.h - 2),
          T.flat(2),
          T.plats.push({ x: t + 1, row: T.surfaceRow() - 5, w: 5 }));
        break;
      }
      case "spikes": {
        if (E < 60) {
          T.flat(4);
          break;
        }
        T.flat(2);
        const t = T.x,
          a = h.int(2, 3);
        (T.flat(a), T.hazards.push({ type: "spikes", x: t, row: T.surfaceRow(), w: a }));
        for (let v = 0; v < a; v++) T.noSpawn.add(t + v);
        T.flat(2);
        break;
      }
      case "poison":
      case "voidpool":
      case "quicksand": {
        T.flat(2);
        const t = T.x,
          a = h.int(3, 4),
          v = S === "poison" ? "poison" : S === "voidpool" ? "voidPool" : "quicksand",
          o = T.h;
        (T.setH(o - 1), T.flat(a), T.setH(o), T.hazards.push({ type: v, x: t, row: WORLD_ROWS - (o - 1), w: a }));
        for (let n = 0; n < a; n++) T.noSpawn.add(t + n);
        T.flat(2);
        break;
      }
      case "ice": {
        const t = T.x,
          a = h.int(5, 8);
        (T.flat(a), T.hazards.push({ type: "ice", x: t, row: T.surfaceRow(), w: Math.min(a, T.x - t) }));
        break;
      }
      case "canopy": {
        const t = h.int(6, 9),
          a = T.ceilMode;
        ((T.ceilMode = !0), (T.ceilH = Math.max(2, WORLD_ROWS - T.h - MIN_HEADROOM - 1 - TOPR)), T.flat(t), (T.ceilMode = a));
        break;
      }
      case "ledges": {
        for (let t = 0; t < 3; t++) (T.setH(T.h + (h.chance(0.5) ? h.int(1, 3) : -h.int(1, 3))), T.flat(h.int(2, 3)));
        m.includes("stalactite") && T.ceilMode && T.hazards.push({ type: "stalactite", x: T.x - 2, row: 0, w: 1 });
        break;
      }
      case "crumble": {
        if (T.room < 10) {
          T.flat(T.room);
          break;
        }
        T.flat(2);
        const t = h.int(3, 5),
          a = T.surfaceRow();
        (T.plats.push({ x: T.x, row: a, w: t, crumble: !0 }), T.pit(t), T.flat(3));
        break;
      }
      case "battlement": {
        T.flat(2);
        const t = T.h;
        T.setH(t + 3);
        const a = T.x;
        (T.flat(h.int(4, 6)),
          T.decorHints.push({ key: "d_bannerpole", x: a + 1, row: 0 }),
          m.includes("arrowTrap") && T.hazards.push({ type: "arrowTrap", x: a, row: WORLD_ROWS - t - 1, w: 1 }),
          T.plats.push({ x: a - 2, row: WORLD_ROWS - t - 2, w: 2 }),
          T.setH(t),
          T.flat(2));
        break;
      }
      case "firetrap": {
        T.flat(2);
        const t = T.x;
        (T.flat(6),
          T.hazards.push({ type: "fireJet", x: t + 1, row: T.surfaceRow(), w: 1 }),
          T.hazards.push({ type: "fireJet", x: t + 4, row: T.surfaceRow(), w: 1 }),
          T.noSpawn.add(t + 1),
          T.noSpawn.add(t + 4));
        break;
      }
      case "runes": {
        T.flat(2);
        const t = T.x;
        (T.flat(6),
          T.hazards.push({ type: "arcaneRune", x: t + 2, row: T.surfaceRow(), w: 1 }),
          h.chance(0.5) && T.hazards.push({ type: "arcaneRune", x: t + 5, row: T.surfaceRow(), w: 1 }));
        break;
      }
      case "islands": {
        // 큰 섬들이 떠 있는 구덩이: 덩어리 섬 2~3개를 건너뛴다
        if (T.room < 18) {
          T.flat(T.room);
          break;
        }
        T.flat(2);
        const base = T.surfaceRow(), x0 = T.x, n = h.int(2, 3);
        let cx = 0, row = base;
        T.blocks = T.blocks ?? [];
        for (let k = 0; k < n; k++) {
          const gap = h.int(2, Math.min(3, this.maxGap(E) + 1)), w = h.int(4, 6), th = h.int(3, 4);
          row = Math.max(5, Math.min(WORLD_ROWS - 6, row + h.int(-2, 1)));
          T.blocks.push({ x: x0 + cx + gap, row, w, h: th, taper: 0.6 });
          cx += gap + w;
        }
        T.pit(Math.min(cx + 2, T.room - 3));
        T.setH(Math.max(MIN_GROUND_H, Math.min(MAX_GROUND_H, WORLD_ROWS - row + h.int(-1, 0))));
        T.flat(3);
        break;
      }
      case "terrace": {
        // 계단식 절벽: 두 번 오르고 높은 곳을 지나 뚝 떨어진다
        const t = T.h;
        T.flat(2);
        T.setH(t + h.int(2, 3));
        T.flat(h.int(3, 4));
        T.setH(T.h + h.int(1, 2));
        T.flat(h.int(4, 6));
        T.setH(t + h.int(-1, 1));
        T.flat(2);
        break;
      }
      case "overhang": {
        // 머리 위로 두꺼운 바위 턱이 떠 있는 구간
        T.flat(2);
        const x0 = T.x, w = h.int(5, 8);
        T.blocks = T.blocks ?? [];
        T.blocks.push({ x: x0 + 1, row: T.surfaceRow() - h.int(4, 5), w, h: h.int(2, 3), taper: 0.8 });
        T.flat(w + 2);
        break;
      }
      case "mesa": {
        // 구덩이 사이 우뚝 솟은 대지
        if (T.room < 12) {
          T.flat(T.room);
          break;
        }
        T.flat(2);
        const t = T.h;
        T.pit(2);
        T.setH(t + h.int(1, 2));
        T.flat(h.int(4, 6));
        T.pit(2);
        T.setH(t);
        T.flat(2);
        break;
      }
      default:
        T.flat(h.int(3, 5));
    }
    (m.includes("stalactite") &&
      T.ceilMode &&
      h.chance(0.25) &&
      T.hazards.push({ type: "stalactite", x: Math.max(1, T.x - 2), row: 0, w: 1 }),
      m.includes("spikes") &&
        S === "flat" &&
        E > 60 &&
        h.chance(0.12) &&
        T.x > 4 &&
        (T.hazards.push({ type: "spikes", x: T.x - 2, row: T.surfaceRow(), w: 1 }), T.noSpawn.add(T.x - 2)),
      m.includes("fireJet") &&
        S === "flat" &&
        h.chance(0.15) &&
        T.x > 3 &&
        T.hazards.push({ type: "fireJet", x: T.x - 2, row: T.surfaceRow(), w: 1 }),
      m.includes("arcaneRune") &&
        S === "flat" &&
        h.chance(0.15) &&
        T.x > 3 &&
        T.hazards.push({ type: "arcaneRune", x: T.x - 2, row: T.surfaceRow(), w: 1 }),
      m.includes("voidPool") &&
        S === "flat" &&
        h.chance(0.1) &&
        T.x > 3 &&
        T.hazards.push({ type: "voidPool", x: T.x - 2, row: T.surfaceRow(), w: 1 }),
      m.includes("ice") &&
        S !== "ice" &&
        h.chance(0.15) &&
        T.x > 4 &&
        T.hazards.push({ type: "ice", x: T.x - 3, row: T.surfaceRow(), w: 3 }));
  }
  validate(S) {
    const T = S.cols;
    for (; T.length < CHUNK_TILES;) T.push({ g: S.h, c: 0 });
    ((T.length = CHUNK_TILES), T[CHUNK_TILES - 1].g <= 0 && (T[CHUNK_TILES - 1].g = S.h));
    let C = -1;
    for (let E = 0; E < CHUNK_TILES; E++) {
      const R = T[E];
      if (!(R.g <= 0)) {
        if (C >= 0) {
          const h = T[C],
            m = E - C - 1,
            t = R.g - h.g;
          if (m === 0) t > MAX_STEP && (R.g = h.g + MAX_STEP);
          else if (!S.plats.some((v) => v.x > C && v.x <= E) && !(S.blocks ?? []).some((v) => v.x + v.w > C && v.x <= E) && !canJumpTo(m, t))
            if (canJumpTo(m, Math.min(t, 0))) R.g = Math.min(R.g, h.g);
            else {
              const v = C + 1 + Math.floor(m / 2);
              (S.plats.push({ x: v, row: WORLD_ROWS - h.g, w: 1 }), (R.g = Math.min(R.g, h.g + 1)));
            }
          R.c > 0 && WORLD_ROWS - R.g - R.c < MIN_HEADROOM && (R.c = Math.max(0, WORLD_ROWS - R.g - MIN_HEADROOM));
        }
        C = E;
      }
    }
    S.plats = S.plats.filter((E) => E.x >= 0 && E.x < CHUNK_TILES);
    for (const E of S.plats) {
      E.w = Math.min(E.w, CHUNK_TILES - E.x);
      if (E.fixed) continue;
      const R = T[Math.min(CHUNK_TILES - 1, Math.max(0, E.x - 1))],
        h = T[Math.min(CHUNK_TILES - 1, E.x + E.w)],
        m = Math.min(R.g > 0 ? WORLD_ROWS - R.g : 99, h.g > 0 ? WORLD_ROWS - h.g : 99);
      m < 99 && m - E.row > MAX_STEP + 1 && (E.row = m - (MAX_STEP + 1));
      const t = T[Math.min(CHUNK_TILES - 1, E.x)].c;
      t > 0 && E.row - t < 3 && (E.row = t + 3);
    }
    S.h = T[CHUNK_TILES - 1].g;
  }
  decorate(S, T, C, E, R, h) {
    const m = R.theme ?? R.id,
      t = {
        plains: ["d_grass", "d_grass", "d_flower", "d_rock", "d_tree", "d_grass"],
        forest: ["d_mushroom", "d_glowshroom", "d_darktree", "d_grass", "d_mushroom"],
        cave: ["d_crystal", "d_stalag", "d_rock", "d_glowshroom"],
        desert: ["d_cactus", "d_bones", "d_rock", "d_pillar_sand"],
        snow: ["d_pine", "d_snowrock", "d_pine", "d_snowrock"],
        fortress: ["d_torch", "d_barrel", "d_bannerpole", "d_torch"],
        abyss: ["d_voidcrystal", "d_tendril", "d_tendril", "d_bones"],
        kingdom: ["d_statue", "d_lamp_arcane", "d_column", "d_grass"],
      },
      a = FRDECOR[R.look ?? R.bgId ?? R.id] ?? t[m] ?? t.plains;
    if (a.length)
    for (let v = 1; v < CHUNK_TILES - 1; v++)
      T[v] <= 0 ||
        E.hazards.some((o) => v >= o.x && v < o.x + o.w) ||
        (h.chance(0.42) && S.push({ key: h.pick(a), x: v, row: WORLD_ROWS - T[v], flip: h.chance(0.5) }));
    for (const v of S) v.row === 0 && (v.row = WORLD_ROWS - Math.max(1, T[Math.max(0, Math.min(CHUNK_TILES - 1, v.x))]));
  }
}

REGIONS.length;

export const TILE_ROLE = {
    top: 0,
    top2: 1,
    fill: 2,
    fill2: 3,
    deep: 4,
    topL: 5,
    topR: 6,
    sideL: 7,
    sideR: 8,
    ceil: 9,
    platL: 10,
    platM: 11,
    platR: 12,
    wall: 13,
    fill3: 14,
    crumble: 15,
  },
  TILE_PX = 16;

function hash3(A, S, T) {
  let C = (A * 374761393 + S * 668265263 + T * 2147483647) | 0;
  return ((C = Math.imul(C ^ (C >>> 13), 1274126177)), ((C ^ (C >>> 16)) >>> 0) / 4294967296);
}

function drawSoil(A, S, T, C, E = !1) {
  const R = T.pal,
    h = E ? mixColor(R.soil, R.soilDark, 0.6) : R.soil;
  for (let m = 0; m < 16; m++)
    for (let t = 0; t < 16; t++) {
      const a = hash3(t, m, C);
      let v = h;
      (a < 0.12 ? (v = shade(h, -0.15)) : a > 0.9 && (v = shade(h, 0.1)), A.px(t, m, v));
    }
  switch (S) {
    case "plains":
    case "forest":
      for (let m = 0; m < 3; m++) {
        const t = Math.floor(hash3(m, 7, C) * 13),
          a = Math.floor(hash3(m, 9, C) * 13);
        (A.rect(t, a, 3, 2, R.rock), A.px(t, a, shade(R.rock, 0.3)));
      }
      if (S === "forest") {
        const m = Math.floor(hash3(3, 3, C) * 12);
        A.line(0, m, 15, m + 3, shade(R.soil, 0.2));
      }
      break;
    case "cave":
    case "abyss":
      for (let m = 0; m < 4; m++) {
        const t = Math.floor(hash3(m, 2, C) * 14),
          a = Math.floor(hash3(m, 5, C) * 14);
        A.rect(t, a, 2, 2, shade(h, 0.12));
      }
      A.line(Math.floor(hash3(1, 1, C) * 8), 0, Math.floor(hash3(2, 1, C) * 16), 15, shade(h, -0.25));
      break;
    case "desert":
      for (let m = 0; m < 16; m += 4) A.rect(0, m + (C % 2), 16, 1, shade(h, -0.1));
      break;
    case "snow":
      for (let m = 0; m < 3; m++) {
        const t = Math.floor(hash3(m, 4, C) * 14),
          a = Math.floor(hash3(m, 8, C) * 14);
        (A.px(t, a, R.soilHi), A.px(t + 1, a, shade(R.soilHi, 0.3)));
      }
      break;
    case "fortress":
    case "kingdom": {
      const m = shade(h, -0.3),
        t = C % 2 ? 4 : 0;
      (A.rect(0, 7, 16, 1, m),
        A.rect(0, 15, 16, 1, m),
        A.rect((8 + t) % 16, 0, 1, 7, m),
        A.rect(t, 8, 1, 7, m),
        A.rect(0, 0, 16, 1, shade(h, 0.12)),
        A.rect(0, 8, 16, 1, shade(h, 0.12)));
      break;
    }
  }
}

function drawGroundTile(A, S, T, C) {
  const E = T.pal;
  switch ((drawSoil(A, S, T, C), S)) {
    case "plains":
    case "forest": {
      (A.rect(0, 0, 16, 4, E.top), A.rect(0, 0, 16, 1, E.topHi));
      for (let R = 0; R < 16; R++) {
        const h = Math.floor(hash3(R, 0, C) * 3);
        (A.rect(R, 4, 1, h, E.top), h > 1 && A.px(R, 4 + h, shade(E.top, -0.3)));
      }
      for (let R = 1; R < 16; R += 3) hash3(R, 1, C) > 0.5 && A.px(R, 1, shade(E.topHi, 0.3));
      break;
    }
    case "cave":
    case "abyss": {
      (A.rect(0, 0, 16, 3, E.top), A.rect(0, 0, 16, 1, E.topHi));
      for (let R = 0; R < 16; R++) hash3(R, 3, C) > 0.6 && A.px(R, 3, E.top);
      if (S === "abyss") for (let R = 0; R < 16; R += 5) A.px(R + (C % 3), 1, E.accent);
      break;
    }
    case "desert": {
      (A.rect(0, 0, 16, 5, E.top), A.rect(0, 0, 16, 1, E.topHi));
      for (let R = 0; R < 16; R++) A.px(R, 2 + Math.round(Math.sin((R + C) * 0.8)), shade(E.top, -0.08));
      for (let R = 0; R < 16; R++) hash3(R, 5, C) > 0.4 && A.px(R, 5, E.top);
      break;
    }
    case "snow": {
      (A.rect(0, 0, 16, 6, E.top), A.rect(0, 0, 16, 1, 16777215), A.rect(0, 5, 16, 1, 14215416));
      for (let R = 0; R < 16; R++) {
        const h = Math.floor(hash3(R, 2, C) * 3);
        A.rect(R, 6, 1, h, 14740728);
      }
      A.px(Math.floor(hash3(1, 9, C) * 15), 2, 12640511);
      break;
    }
    case "fortress": {
      (A.rect(0, 0, 16, 4, E.top),
        A.rect(0, 0, 16, 1, E.topHi),
        A.rect(0, 3, 16, 1, shade(E.top, -0.35)),
        A.rect(7, 0, 1, 3, shade(E.top, -0.25)));
      break;
    }
    case "kingdom": {
      (A.rect(0, 0, 16, 4, E.top),
        A.rect(0, 0, 16, 1, E.topHi),
        A.rect(0, 4, 16, 1, 12623936),
        A.rect(0, 3, 16, 1, shade(E.top, -0.2)),
        A.px(4, 2, shade(E.top, -0.12)),
        A.px(11, 1, shade(E.top, -0.12)));
      break;
    }
  }
}

function drawEdgeTile(A, S, T) {
  const C = T ? 0 : 15;
  for (let E = 0; E < 16; E++) A.px(C, E, shade(S.pal.soil, -0.4));
  for (let E = 0; E < 16; E += 2) A.px(T ? 1 : 14, E, shade(S.pal.soil, -0.2));
}

function drawWallTile(A, S, T, C) {
  const E = T.pal,
    R =
      S === "fortress"
        ? 8018490
        : S === "kingdom"
          ? E.top
          : S === "cave" || S === "abyss"
            ? E.rock
            : S === "snow"
              ? 10537192
              : 9071170;
  (A.rect(0, 0, 16, 6, R),
    A.rect(0, 0, 16, 1, shade(R, 0.35)),
    A.rect(0, 5, 16, 1, shade(R, -0.4)),
    S === "snow" && A.rect(0, 0, 16, 2, 16777215),
    (S === "plains" || S === "forest" || S === "desert") && (A.px(4, 3, shade(R, -0.3)), A.px(12, 2, shade(R, -0.3))),
    C === 0 && (A.rect(0, 0, 1, 6, shade(R, -0.4)), A.rect(2, 6, 2, 4, shade(R, -0.3))),
    C === 2 && (A.rect(15, 0, 1, 6, shade(R, -0.4)), A.rect(12, 6, 2, 4, shade(R, -0.3))),
    S === "kingdom" && A.rect(0, 5, 16, 1, 12623936));
}

export function bakeTiles(A, S) {
  const T = `tiles_${S.id}`;
  if (A.textures.exists(T)) return T;
  if (FG.tiles(A, S, T)) return T;
  const C = themeOf(S),
    E = [];
  for (let R = 0; R < TILE_PX; R++) {
    const h = new PixelCanvas(16, 16);
    switch (R) {
      case TILE_ROLE.top:
        drawGroundTile(h, C, S, 1);
        break;
      case TILE_ROLE.top2:
        drawGroundTile(h, C, S, 2);
        break;
      case TILE_ROLE.fill:
        drawSoil(h, C, S, 3);
        break;
      case TILE_ROLE.fill2:
        (drawSoil(h, C, S, 4),
          C === "cave" &&
            (h.poly(
              [
                [5, 12],
                [8, 3],
                [11, 12],
              ],
              S.pal.accent,
            ),
            h.line(7, 5, 8, 10, 14745599)),
          C === "abyss" && (h.line(2, 14, 13, 2, S.pal.accent), h.px(8, 8, 16777215)),
          C === "kingdom" && h.circle(8, 4, 2, 8429823),
          C === "desert" && (h.circle(10, 10, 2, 14209200), h.px(9, 9, 16777215)),
          C === "plains" && (h.rect(4, 6, 6, 4, 10130568), h.rect(4, 6, 6, 1, 12630184)));
        break;
      case TILE_ROLE.deep:
        drawSoil(h, C, S, 5, !0);
        break;
      case TILE_ROLE.topL:
        (drawGroundTile(h, C, S, 6), drawEdgeTile(h, S, !0), h.clearPx(0, 0));
        break;
      case TILE_ROLE.topR:
        (drawGroundTile(h, C, S, 7), drawEdgeTile(h, S, !1), h.clearPx(15, 0));
        break;
      case TILE_ROLE.sideL:
        (drawSoil(h, C, S, 8), drawEdgeTile(h, S, !0));
        break;
      case TILE_ROLE.sideR:
        (drawSoil(h, C, S, 9), drawEdgeTile(h, S, !1));
        break;
      case TILE_ROLE.ceil:
        (drawSoil(h, C, S, 10, !0), h.rect(0, 13, 16, 3, shade(S.pal.soilDark, -0.3)));
        for (let m = 0; m < 16; m += 4)
          h.poly(
            [
              [m, 15],
              [m + 2, 15 + (m % 8, 0)],
              [m + 1, 16],
            ],
            shade(S.pal.soilDark, -0.4),
          );
        if (C === "snow") for (let m = 1; m < 16; m += 5) h.line(m, 13, m, 15, 12642559);
        break;
      case TILE_ROLE.platL:
        drawWallTile(h, C, S, 0);
        break;
      case TILE_ROLE.platM:
        drawWallTile(h, C, S, 1);
        break;
      case TILE_ROLE.platR:
        drawWallTile(h, C, S, 2);
        break;
      case TILE_ROLE.wall: {
        const m = mixColor(S.pal.soilDark, S.pal.sky[0], 0.4);
        if ((h.rect(0, 0, 16, 16, m), C === "fortress" || C === "kingdom"))
          (h.rect(0, 7, 16, 1, shade(m, -0.3)), h.rect(8, 0, 1, 7, shade(m, -0.3)), h.rect(3, 8, 1, 8, shade(m, -0.3)));
        else for (let t = 0; t < 6; t++) h.px(Math.floor(hash3(t, 1, 11) * 16), Math.floor(hash3(t, 2, 11) * 16), shade(m, 0.1));
        break;
      }
      case TILE_ROLE.fill3:
        drawSoil(h, C, S, 12);
        break;
      case TILE_ROLE.crumble: {
        (h.rect(0, 0, 16, 16, shade(S.pal.rock, -0.1)),
          h.rect(0, 0, 16, 2, shade(S.pal.rock, 0.3)),
          h.line(3, 2, 6, 9, shade(S.pal.rock, -0.5)),
          h.line(6, 9, 4, 15, shade(S.pal.rock, -0.5)),
          h.line(11, 2, 9, 8, shade(S.pal.rock, -0.5)),
          h.line(9, 8, 13, 13, shade(S.pal.rock, -0.5)),
          h.rect(0, 15, 16, 1, shade(S.pal.rock, -0.5)));
        break;
      }
    }
    E.push(h);
  }
  return (addSheet(A, T, E, 16, 16), T);
}
