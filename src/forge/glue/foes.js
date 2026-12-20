// 새 적 시스템 연결 · 몬스터 영역 · 벽 끼임 · 갇힘 방지
import * as TEN from "../tension.js";
import * as FOES from "../foes/core.js";
import * as SLIME from "../foes/slimefx.js";
import { bossRun as bossRun0 } from "../foes/boss0.js";
import { bossRun1 } from "../foes/boss1.js";
import { bossRun2 } from "../foes/boss2.js";
import { bossRun3 } from "../foes/boss3.js";
import { bossRun4 } from "../foes/boss4.js";
import { bossRun5 } from "../foes/boss5.js";
import { bossRun6 } from "../foes/boss6.js";
import * as ZN from "../zones.js";
import * as ZG from "../natgen.js";
import * as PK from "../passives.js";
import { R, sd } from "./base.js";
import { planOpts } from "./zonesys.js";
import { oldFoe } from "./shops.js";

export const foeDef = (d) => FOES.foeDef(d);

export const foeThink = (e, dt) => FOES.think(e, dt);

export const foeGoHome = (e) => FOES.goHome(e);

// 투사체 그림 키 확인: 없으면 만들 수 있는 것(점액 sl_*)은 만들고, 그래도 없으면 기본 구슬 (2026-11-28)
const PROJ_WARNED = new Set();

export function projTex(host, key) {
  const tm = host?.ph?.textures ?? host?.textures;
  if (!tm || !key || tm.exists(key)) return key;
  if (/^sl_/.test(key) && host.fx) {
    try {
      SLIME.slimeFx(host);
    } catch {}
    if (tm.exists(key)) return key;
  }
  PROJ_WARNED.has(key) || (PROJ_WARNED.add(key), console.warn("[투사체] 없는 그림:", key));
  return tm.exists("p_orb") ? "p_orb" : key;
}

// 몬스터 눈 → 플레이어 몸 사이에 바위가 있나 (0.2초마다 한 번 계산, e._blindFor = 못 본 시간)
export function foeSees(e, p, dt) {
  e._blindFor = e._blindFor ?? 0;
  if ((e._losT = (e._losT ?? 0) - dt) > 0) return (e._los || (e._blindFor += dt), e._los ?? !0);
  e._losT = 0.2;
  const W = e.host?.world;
  let ok = !0;
  if (W?.solidAtPx) {
    const x0 = e.cx, y0 = e.body.y - e.body.h * 0.75, x1 = p.cx, y1 = p.body.y - 14;
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
    for (let i = 1; i < n && ok; i++) W.solidAtPx(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n) && (ok = !1);
  }
  e._los = ok;
  ok ? (e._blindFor = 0) : (e._blindFor += dt);
  return ok;
}

export const foeReady = (id) => FOES.hasSpec(id);

// ── 몬스터 영역: 태어난 구역 + 층(하늘섬·땅·지하) + 집에서 가로 480px(정예 600px) ──
// 플레이어가 영역을 벗어나면 쫓기를 그만두고 집으로 돌아가며, 그동안(그리고 플레이어가 밖에 있는 동안) 체력이 차오른다
const LEASH = 480, LEASH_ELITE = 600;
// 싸우는 중: 맞은 지 8초가 안 됐고 둘이 아직 가까우면(가로 620 · 세로 320) 층 · 둘레를 벗어나도 놓지 않고, 체력도 차지 않는다 (12/20)
const apart = (e, p) => Math.abs(p.cx - e.cx) > 620 || Math.abs(p.body.y - e.body.y) > 320;
const fighting = (e, p) => e.sinceHit < 8 && !apart(e, p);

function planIfReady(sc, z) {
  const o = planOpts(sc, z);
  return ZG.hasPlan(z, o.seed) ? ZG.planOf(z, o) : null;
}

function layerOfPos(sc, x, y) {
  const W = sc.world, z = ZN.zoneAtTile(W.gtx(x));
  if (!z) return null;
  const P = planIfReady(sc, z);
  return { z, lay: P ? ZG.layerAt(P, x + W.originChunk * 512 - z.c0 * 512, y) : null };
}

// 플레이어 층: 땅을 밟고 있을 때만 바꾼다 (뛰는 중에 하늘섬으로 잘못 세지 않게). 한 프레임에 한 번만 계산
export function playerLayer(sc) {
  const f = sc.game.loop.frame;
  if (sc._plL?.f === f) return sc._plL.v;
  const p = sc.player;
  let v = sc._plL?.v ?? null;
  if (p.body.onGround || !v) {
    const L = layerOfPos(sc, p.x, p.body.y);
    L?.lay && (v = { z: L.z.id, lay: L.lay });
  } else {
    const z = ZN.zoneAtTile(sc.world.gtx(p.x));
    z && z.id !== v.z && (v = { z: z.id, lay: v.lay });
  }
  sc._plL = { f, v };
  return v;
}

export function inTerritory(e, p) {
  if (e.opts?.tm || e.opts?.boss || e.opts?.midBoss || e.opts?.exam || e.opts?.hunted || e.opts?.lair || e.opts?.summoned || e.def.ai === "golden" || !e.host?.world || !p || p.dead) return !0;
  if (fighting(e, p)) return !0;
  const sc = e.host;
  if (!e._terr) {
    const L = layerOfPos(sc, e.homeX, e._hy ?? e.body.y);
    if (!L?.lay) return !0;
    e._terr = { z: L.z.id, lay: e.opts?.layer ?? L.lay };
  }
  const pl = playerLayer(sc);
  if (!pl) return !0;
  if (pl.z !== e._terr.z || pl.lay !== e._terr.lay) return !1;
  return Math.abs(p.cx - e.homeX) <= (e.isElite ? LEASH_ELITE : LEASH);
}

// 플레이어가 영역 밖일 때 매 프레임
export function leashTick(e, dt) {
  if (e.aggro) {
    e.aggro = !1;
    e.def.foe ? FOES.goHome(e) : e.state === "chase" && e.setState("return", 5);
  }
  const p = e.host?.player;
  // 맞은 지 8초가 지나고 멀어진 뒤에만 낫는다 (가까이 있는 동안은 싸움이 이어지는 것으로 본다)
  if (!p || e.sinceHit < 8 || !apart(e, p)) return;
  e.hp > 0 && e.hp < e.maxHp && (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.15 * dt));
}

export const foeAnim = (e) => FOES.anim(e);

export const foeBlocks = (e, S) => FOES.blocks(e, S);

export const foeDamage = (e, dmg, C) => FOES.damage(e, dmg, C);

export const foeDie = (e) => (FOES.onDie(e), TEN.onFoeDie(e.host, e));

const BOSS_RUN = { frb0: bossRun0, frb1: bossRun1, frb2: bossRun2, frb3: bossRun3, frb4: bossRun4, frb5: bossRun5, frb6: bossRun6 };

export const foeBoss = (b, name) => (BOSS_RUN[b.def.id] ? BOSS_RUN[b.def.id](b, name, R) : b.wait(0.5));

export const foeHurt = (e) => FOES.hurtFrame(e);

export const foeFlinch = (e, C) => FOES.flinch(e, C);

// 버팀이 무너짐: 비틀거림(stagger) 또는 강타에 엉덩방아(down). 돌려주는 값 = 경직 초 (그림이 없으면 0 → 엔진 기본)
export function foeBreak(e, C) {
  const s = FOES.SPECS[e.def.id];
  if (!s?.anims?.stagger) return 0;
  const down = !!(C.heavy || C.knockUp) && s.anims.down && !e.def.flying;
  const dur = (down ? 1.35 : 0.95) * (e.isElite ? (e.rare ? 0.55 : 0.7) : 1);
  e._brk = { t0: e.host.time.now, dur: dur * 1000, kind: down ? "down" : "stagger" };
  e.fz && (e.fz.mem.afterBrk = 1);
  const sc = e.host;
  sc.fx.stop(0.09);
  sc.fx.shake(down ? 3 : 2);
  sc.fx.burst("dust", e.cx, e.body.y - 2, down ? 8 : 4, 0xc8c0a0);
  R.sound.play("breakHit", down ? 1.1 : 0.85);
  return dur;
}

// 무너진 동안 받는 피해 ×1.3
export const brokenMult = (T) => (T._brk && T.stunT > 0 ? 1.3 : 1);

// 완벽 회피: 회피(대시)를 시작하고 0.3초 안에 적 공격이 무적에 막혔다 → 잠깐 느려지고 다음 한 방 확정 치명타
export function dodgeHit(p, S) {
  if (p._guard) return void (p._guard.hit = S); // 융합 형태 특수 「받아치기」(formsp.js): 막는 자세 중에 맞은 공격을 받아 둔다
  const sc = p.host;
  if (sc?.run && sc.fr && sd().guild?.st && p.dashFollowT <= 0.3) (sd().guild.st.dodge = (sd().guild.st.dodge ?? 0) + 0.5);
  if (!sc?.fr || sc.dying || p.dashFollowT > 0.3) return;
  const now = sc.run.time;
  if ((p._pdLast ?? -9) > now - 0.6) return;
  p._pdLast = now;
  p.buff("critNext", 1.6, 1, "crit");
  sc.timeScale = 0.3;
  sc.time.delayedCall(260, () => !sc.dying && (sc.timeScale = 1));
  sc.fx.anim("ring", p.cx, p.cy, { scale: 1.1, tint: 0xcfe8ff });
  sc.fx.burst("glow", p.cx, p.cy, 10, 0xcfe8ff);
  R.sound.play("perfectDodge", 1);
  PK.onPerfect(sc);
}

export const foeFrame = (id, nm, k) => FOES.frameOf(id, nm, k);

export const foeEnsure = (scene, id, boss) => {
  const s = FOES.SPECS[id];
  s?.model || s?.px ? FOES.ensure(scene, id) : oldFoe(scene, id, boss);
};

// 지역 몬스터 그림 미리 만들기: 그 구역(엔진 지역 ri)이 쓰는 층 띠 몬스터 전부
export const foePreloadIds = (scene, ids) => FOES.preloadRegion(scene, -1, ids);

export const foePreload = (scene, ri) => {
  const L = R.REGIONS[ri]?.layers;
  L && FOES.preloadRegion(scene, -1, Object.values(L).flatMap((b) => [...b.enemies.map((e) => e.id), ...b.elites]));
  FOES.preloadRegion(scene, R.REGIONS[ri]?.srcIdx ?? ri);
};

// 지운 옛 몬스터 id(보스가 부르는 졸개 등) → 지금 구역의 몬스터 (가벼운 것부터)
export function foeAlias(sc, id, x, y) {
  const z = sc.world ? ZN.zoneAtTile(sc.world.gtx(x ?? sc.player?.x ?? 0)) : null;
  const L = z?.reg?.layers;
  const pool = L ? Object.values(L).flatMap((b) => b.enemies).filter((e) => FOES.hasSpec(e.id)).sort((a, b) => (a.t ?? 2) - (b.t ?? 2)) : [];
  return pool[0]?.id ?? (FOES.hasSpec("gm_slime") ? "gm_slime" : null);
}

// ── 벽 끼임 풀기: 몸이 막힌 칸과 겹치면 가장 가까운 빈 자리로 옮긴다 (스킬 순간이동·밀려남 등) ──
const _blocked = (W, x, y, w, h) => {
  const T = 16, x0 = W.gtx(x - w / 2 + 1), x1 = W.gtx(x + w / 2 - 1), y0 = Math.floor((y - h + 1) / T), y1 = Math.floor((y - 1) / T);
  for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) if (W.solid(c, r)) return !0;
  return !1;
};

export function unstick(W, b) {
  if (!b || !W?.solid || !W.gtx) return;
  const w = Math.min(b.w ?? 12, 30), h = Math.min(b.h ?? 24, 40);
  if (!_blocked(W, b.x, b.y, w, h)) return void (b._stuckT = 0);
  // 잠깐 겹치는 것은 충돌 처리에 맡기고, 3프레임 넘게 끼어 있으면 꺼낸다
  if ((b._stuckT = (b._stuckT ?? 0) + 1) < 3) return;
  let best = null, bd = 1e9;
  for (let dy = 0; dy <= 112; dy += 8)
    for (let dx = 0; dx <= 96; dx += 8)
      for (const sx of dx ? [-1, 1] : [1])
        for (const sy of dy ? [-1, 1] : [1]) {
          const d = dx * dx + dy * dy * (sy < 0 ? 1 : 1.6);
          if (d >= bd) continue;
          const nx = b.x + sx * dx, ny = b.y + sy * dy;
          !_blocked(W, nx, ny, w, h) && ((best = [nx, ny]), (bd = d));
        }
  if (best) ((b.x = best[0]), (b.y = best[1]), (b.vx *= 0.3), (b._stuckT = 0));
}

// ── 갇힘 방지: 양쪽 벽이 점프 높이보다 높은 구덩이(바닥 칸들)를 찾아 3칸마다 한쪽 발판을 놓는다 ──
export function fixTraps(r, { vt, Ft, fe, ze, plat }) {
  const at = (x, y) => (x < 0 || x >= vt || y < 0 || y >= Ft ? -1 : r[y * vt + x]);
  const floor = (x, y) => { const v = at(x, y + 1); return v !== ze && v !== -1 && v !== 7; };
  const JUMP = 4; // 이보다 높은 벽은 못 넘는다고 본다 (점프 약 5칸, 여유 1칸)
  const done = new Set();
  for (let y = 1; y < Ft - 1; y++)
    for (let x = 0; x < vt; x++) {
      if (at(x, y) !== ze || !floor(x, y) || done.has(y * vt + x)) continue;
      // 이 줄의 열린 구간
      let L = x, R = x;
      while (at(L - 1, y) === ze) L--;
      while (at(R + 1, y) === ze) R++;
      for (let q = L; q <= R; q++) done.add(y * vt + q);
      if (L <= 0 || R >= vt - 1) continue; // 조각 경계: 이어지는 쪽은 열려 있다고 본다
      if (at(L - 1, y) !== fe || at(R + 1, y) !== fe) continue;
      // 구간 안 어딘가에 바닥이 꺼져 있으면(더 내려가는 길) 그 아래에서 따로 판단
      // 양쪽 벽 높이
      const wallH = (c) => { let h = 0; while (at(c, y - h) === fe) h++; return h; };
      const hL = wallH(L - 1), hR = wallH(R + 1), need = Math.min(hL, hR);
      if (need <= JUMP) continue;
      // 이미 구간 안에 발판·땅이 계단처럼 있으면 통과
      let steps = 0;
      for (let yy = y - 1; yy > y - need; yy--) for (let q = L; q <= R; q++) at(q, yy) !== ze && at(q, yy) !== 7 && steps++;
      if (steps >= Math.floor(need / 3)) continue;
      // 3칸 간격, 좌우 번갈아 2칸짜리 발판
      for (let k = 1, yy = y - 3; yy > y - need - 1; yy -= 3, k++) {
        const left = k % 2 === 1, w = Math.min(2, R - L + 1);
        for (let d = 0; d < w; d++) {
          const q = left ? L + d : R - d;
          at(q, yy) === ze && (r[yy * vt + q] = plat);
        }
      }
    }
}

// 세계 시드: 모든 저장에서 1로 고정 (언제 해도 같은 지도). 예전 저장의 무작위 시드도 1로 바꾼다
export const WORLD_SEED = 1;

export function worldSeed() {
  const d = sd();
  d.worldSeed !== WORLD_SEED && ((d.worldSeed = WORLD_SEED), R.save.write());
  return WORLD_SEED;
}
