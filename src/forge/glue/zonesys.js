// 지역 밸런스 · 구역 이동·로딩 · 구역 설계 워커
import { VIEW } from "../view.js";
import * as IT from "../items.js";
import * as DEV from "../devices.js";
import { showLoad } from "../loadscreen.js";
import { testLoad } from "../testload.js";
import { warmProps, prepaintStep, bandPri, askGate } from "../terrain.js";
import * as GA from "../gateart.js";
import { RUSH, rush, calm, onCalm } from "../rush.js";
import { SET, settler } from "../settle.js";
import { bakeLeft } from "../hero.js";
import { prep, aheadDone, exitAhead } from "./ahead.js";
import { bakedUrl } from "../baked.js";
import { WORLD_SEED } from "./foes.js";
import * as FOES from "../foes/core.js";
import * as ZN from "../zones.js";
import * as WM from "../worldmap.js";
import * as ZG from "../natgen.js";
import { biomeOf } from "../terrprof.js";
import { HOOKS } from "../codex.js";
import * as HUB4 from "../hub4.js";
import * as PFX from "../pfx.js";
import * as FXP from "../fxp.js";
import { paintDeco } from "../natdeco.js";
import * as GU from "../guild.js";
import * as BAL from "../balance.js";
import * as MOON from "../moon.js";
import * as GF2 from "../guildfield.js";
import { R, rnd, sd } from "./base.js";
import { resumeRun, saveSnap } from "./runstate.js";
import { mapExtra } from "./guild.js";
import { BOSS_OF, bossDone } from "../bossroom.js";
import { gearArt } from "./fields.js";

export const zoneStage = (A) => ZN.stageAt(A);

export const moonInstall = (game) => (MOON.bindMoon(R), MOON.install(game));
export const moonWarm = (sc) => MOON.warm(sc);

export let SE = null;

export function foeBal(id, A, se) {
  SE = se;
  return BAL.foe(id, se, ZN.zidAt(A));
}

// 처치한 몬스터의 단계: 사는 띠 기준, 던전이나 남의 구역이면 서 있는 구역 기준
export function killStage(sc, id) {
  const z = zoneOfPlayer(sc)?.id, M = BAL.monOf(id);
  return M && (!z || z === M.zid) ? BAL.stageOf(M.zid, M.band) : BAL.stageOf(z, M?.band);
}

export const killWeight = (T) => BAL.weight(T.def?.id, T.traits?.length ?? 0) * (T.opts?.midBoss || T.opts?.hunted || T.opts?.lair ? 2 : 1) * BAL.sizeXp(T.size);

export const foeXp = (sc, T) => BAL.xpOf(killStage(sc, T.def?.id)) * killWeight(T);

export const zoneEdge = (S) => {
  const z = ZN.zoneAtChunk(S);
  return !!z && (z.c0 === S || z.c1 - 1 === S);
};

export const zoneFirst = (S) => ZN.isFirst(S);

export const pocketChunk = (S) => ZN.isPocket(S);

// 던전 끝 보물 상자 자리 (시험장은 상자 없음)
export const pocketLast = (S) => ZN.isPocket(S) && ZN.isLast(S) && !ZN.zoneAtChunk(S)?.arena;

export const sameZone = (a, b) => ZN.zoneAtTile(a) === ZN.zoneAtTile(b);

export const chunkSameZone = (a, b) => ZN.zoneAtChunk(a) === ZN.zoneAtChunk(b);

// 귀환 표석은 B 귀환으로 바꿨다 (2026-11-28)
export const waystoneOk = () => !1;

export const chestRoll = (S, k, tier) => ZN.chestRoll(S, k, tier);

// 그 자리가 맵 안에서 거점 반대쪽으로 얼마나 들어갔나 (0 = 거점 쪽 끝 · 1 = 먼 끝). 옆 구역은 가로, 하늘·땅속은 세로, 대각선은 둘의 평균
export function depthFrac(sc, x, y) {
  const W = sc?.world;
  if (!W) return 0.5;
  const gt = W.gtx(x), z = ZN.zoneAtTile(gt);
  if (!z || z.kind !== "zone") return 0.5;
  const u = (gt - z.c0 * 32) / Math.max(1, (z.c1 - z.c0) * 32), v = Math.max(0, Math.min(1, y / R.WORLD_PX_H));
  const sx = Math.sign(z.x ?? 0), sy = Math.sign(z.y ?? 0), fs = [];
  sx && fs.push(sx > 0 ? u : 1 - u);
  sy && fs.push(sy > 0 ? v : 1 - v);
  const f = fs.length ? fs.reduce((a, b) => a + b, 0) / fs.length : 0.5;
  return Math.max(0, Math.min(1, (f - 0.08) / 0.84)); // 양 끝 문 근처는 0과 1로
}
export const zoneOfPlayer = (sc) => (sc?.world && sc.player ? ZN.zoneAtTile(sc.world.gtx(sc.player.x)) : null);

// 구역 양 끝: 위아래 전체를 막는 절벽 벽 (2칸)
export function zoneWalls(S, data) {
  const z = ZN.zoneAtChunk(S);
  if (!z || !data?.grid || z.y < 0) return;
  const cols = [];
  z.c0 === S && cols.push(0, 1);
  z.c1 - 1 === S && cols.push(30, 31);
  // 지상 구역은 땅 위 14줄까지만 절벽 (그 위는 보이지 않는 벽), 동굴은 위아래 전체
  const from = z.y === 0 ? 70 - 14 : 0;
  for (const x of cols) for (let row = from; row < R.WORLD_ROWS; row++) data.grid[row * 32 + x] = 1;
}

// 밟을 수 있는 평평한 칸 찾기 (없으면 그대로). 자연 지형은 칸 전체가 1px 안으로 평평한 칸(flat)을 먼저 찾는다
const flatAt = (world, x) => {
  const C = Math.floor(x / 32), d = world.gen.get(C);
  return d.flat ? d.flat[x - C * 32] === 1 : !0;
};

function flatTile(world, t) {
  for (const strict of [!0, !1])
    for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 9, -9, 10, -10, 11, -11, 12, -12]) {
      const x = t + d, g = world.groundRowAt(x);
      if (!(g > 0 && world.groundRowAt(x - 1) === g && world.groundRowAt(x + 1) === g)) continue;
      if (strict ? [-1, 0, 1].every((k) => flatAt(world, x + k)) : [-1, 0, 1].every((k) => world.code(x + k, g) !== 0)) return x;
    }
  return t;
}

// ▲ 문 = 하늘 루트의 가장 높은 섬(지하 구역은 동굴 맨 위층), ▼ 문 = 지하 본길의 가장 깊은 바닥
// (예전 하늘 루트용 표시 — 이제 ▲ 문 길은 zonegen이 직접 만든다)
export const peakChunk = () => !1;

// 지상 구역 보정: 떠 있는 바위 덩어리가 아래 땅·발판과 3줄 안으로 붙어 있으면(사이에 설 수 없으면) 지운다
// (지형 조각 그림끼리, 혹은 하늘 섬이 기둥 꼭대기를 덮어 길이 막히는 것을 막는다)
export function groundRepair(S, r, vt, Ft) {
  const z = ZN.zoneAtChunk(S);
  if (!z || z.y !== 0) return;
  const N = vt * Ft, seen = new Uint8Array(N);
  const solid = (v) => v === 1 || v === 4 || v === 5;
  const st = [];
  for (let x = 0; x < vt; x++) {
    const q = (Ft - 1) * vt + x;
    solid(r[q]) && !seen[q] && ((seen[q] = 1), st.push(q));
  }
  while (st.length) {
    const q = st.pop(), x = q % vt, y = (q / vt) | 0;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || nx >= vt || ny < 0 || ny >= Ft) continue;
      const n = ny * vt + nx;
      !seen[n] && solid(r[n]) && ((seen[n] = 1), st.push(n));
    }
  }
  for (let q0 = 0; q0 < N; q0++) {
    if (seen[q0] || r[q0] !== 1) continue;
    const comp = [], inC = new Set([q0]);
    st.push(q0);
    seen[q0] = 2;
    while (st.length) {
      const q = st.pop(), x = q % vt, y = (q / vt) | 0;
      comp.push(q);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || nx >= vt || ny < 0 || ny >= Ft) continue;
        const n = ny * vt + nx;
        !seen[n] && r[n] === 1 && ((seen[n] = 2), inC.add(n), st.push(n));
      }
    }
    let bad = !1;
    for (const q of comp) {
      const x = q % vt, y = (q / vt) | 0;
      if (inC.has(q + vt)) continue;
      for (let k = 1; k <= 3 && !bad; k++) {
        const n = (y + k) * vt + x;
        if (y + k >= Ft) break;
        if (r[n] !== 0 && !inC.has(n)) bad = !0;
      }
      if (bad) break;
    }
    if (bad) for (const q of comp) r[q] = 0;
  }
}

// 지상 구역의 ▲ 문 조각: 평평한 빈터 + 하늘로 오르는 섬 계단 (원래 지형·동굴 구멍과 겹치지 않게)
export const groundPeakChunk = () => !1;

export const ladderChunk = () => !1;

// 하늘·동굴 구역은 조각 전체를 새로 채우고, 지상 구역의 ▲ 문 조각엔 꼭대기까지 징검다리를 놓는다
export function zoneGen(S, r, l, s, o) {
  const z = ZN.zoneAtChunk(S);
  if (!z) return null;
  const isZone = z.kind === "zone";
  const biome = biomeOf(z);
  const out = ZG.chunk(z, S, r, l, s, { ...o, Ft: R.WORLD_ROWS, up: isZone ? ZN.upChunk(z) : -1, down: isZone ? ZN.downChunk(z) : -1, biome, patterns: z.y === 0 ? z.reg?.patterns : null, runSeed: ZN.runSeed() });
  out.keepHazards = z.y === 0;
  return out;
}

// 하늘 구역(던전 포함)에는 지하 동굴이 없다
export const skyZone = (S) => { const z = ZN.zoneAtChunk(S); return (z?.y ?? 0) < 0 && z.kind !== "dungeon"; };

export const shaftChunk = (S) => {
  const z = ZN.zoneAtChunk(S);
  return !!z && z.kind === "zone" && S === z.c0 + 1;
};

// 출구 자리 {tile, row, py}: py는 실제 지면 높이(px) — 자연 지형은 칸 경계에 맞지 않을 수 있다
const onGround = (world, t) => ({ tile: t, row: world.groundRowAt(t), py: world.groundYAt?.(t) ?? -1 });

// 출구 자리는 구역 · 설계마다 고정 → 기억해 둔다 (12/11 렉 줄이기: 미니맵이 매번 먼 조각을 다시 생성하던 것)
export function exitPos(world, z, at) {
  const C = (world.__exitC ??= new Map()), k = `${z.id}:${at}:${world.scene ? planOpts(world.scene, z).seed : 0}`;
  if (C.has(k)) return C.get(k);
  const r = exitPos0(world, z, at);
  r && r.row > 0 && C.set(k, r);
  return r;
}
function exitPos0(world, z, at) {
  if (at === "L") return onGround(world, z.c0 * 32 + 3);
  if (at === "R") return onGround(world, z.c1 * 32 - 4);
  // ▲▼ 문은 설계의 꼭대기·바닥 자리가 든 조각에 있다 (맵 맨 위·맨 아래로 옮겼다, 2026-11-28)
  const P = world.scene && ZG.exitsOf(z, planOpts(world.scene, z).seed);
  if (at === "U") {
    const c = P?.peak ? z.c0 + Math.floor(P.peak.x / 512) : ZN.upChunk(z), pk = world.gen.get(c).peak;
    return pk ? { tile: c * 32 + pk.x, row: pk.row, py: pk.py ?? pk.row * 16 } : onGround(world, flatTile(world, c * 32 + 16));
  }
  if (at === "D") {
    // 하늘 구역의 ▼ 문은 맨 아래 지면 (동굴이 없다)
    const c = P?.deep ? z.c0 + Math.floor(P.deep.x / 512) : ZN.downChunk(z), dp = z.y < 0 ? null : world.gen.get(c).deep;
    return dp ? { tile: c * 32 + dp.x, row: dp.row, py: dp.py ?? dp.row * 16 } : onGround(world, flatTile(world, c * 32 + 16));
  }
  return onGround(world, flatTile(world, ZN.dungeonChunk(z) * 32 + 16));
}

function arrivePos(world, z, at) {
  if (z.arena) return onGround(world, Math.round((z.c0 + z.c1) * 16)); // 시험장: 정가운데 (testlab.js 눈금 x 0)
  if (at === "L") return onGround(world, z.c0 * 32 + 5);
  if (at === "R") return onGround(world, z.c1 * 32 - 6);
  const p = exitPos(world, z, at);
  const q = onGround(world, p.tile + 1);
  // 문 옆 칸이 같은 바닥이면 그 높이, 아니면 문 높이
  return { tile: p.tile + 1, row: p.row, py: q.row === p.row && q.py > 0 ? q.py : p.py };
}

export function travel(sc, to, back) {
  if (to === ZN.HUB_ID) return void ((HUB_ARRIVE = back), sc.extract?.());
  if (sc.zoneBusy || sc.dying) return;
  const z = ZN.BY_ID[to];
  if (!z) return;
  if (ZN.isLocked(to)) return void sc.hud?.()?.toast(ZN.isSealed(to) ? "붉은 봉인에 막혔다" : "아직 갈 수 없는 지역", "#c8c8d0");
  sc.zoneBusy = 1;
  R.sound.play("portal");
  rush();
  prep(sc, z, back ?? "L", 1);
  ensurePlan(sc, z);
  // 로딩 화면이 다 덮인 뒤 설계를 기다려 옮기고, 보이는 띠가 다 그려질 때까지 덮어 둔다 (그동안 게임은 멈춤)
  const L = startLoad(sc, z, () => ((sc.zoneBusy = 0), arrive(sc, z)));
  L.onOpaque.push(() =>
    readyAt(sc, z, back ?? "L").then(() => {
      if (!sc.world || L.dead) return;
      const at = back ?? "L";
      const p = arrivePos(sc.world, z, at);
      sc.travelTo(p.tile, at === "R" ? -1 : 1, p.row > 0 ? p.row : null, p.py > 0 ? p.py : null);
      L.stage = "paint";
      L.t0 = L.t;
    }),
  );
}

// 로딩 화면 띄우기 (sc.frLoad 동안 게임 진행을 멈추고 지형만 불러 그린다)
function startLoad(sc, z, onDone, o = {}) {
  sc.frLoad && sc.frLoad.destroy();
  const L = (z.arena ? testLoad : showLoad)(sc, z, { mkText: R.mkText, dangerOf: ZN.dangerOf, layerName: ZN.LAYER_NAME }, o);
  L.onDone = onDone;
  sc.frLoad = L;
  return L;
}

// 로딩 중 입력 잠금 (2026-11-28): 로딩 화면이 떠 있는 동안 + 닫힌 뒤 0.3초까지 키보드·마우스를 모두 무시한다.
// 풀 때 눌려 있던 키 상태를 비워서, 로딩 중에 누른 키가 끝나자마자 실행되지 않게 한다
const LOAD_UNLOCK_DELAY = 0.3;

function setInputLock(sc, on) {
  for (const s of [sc, sc.hud?.()]) {
    const I = s?.input;
    if (!I) continue;
    I.enabled = !on;
    if (I.keyboard) (I.keyboard.enabled = !on), I.keyboard.resetKeys?.();
  }
  sc.frInputLocked = on;
  sc.pauseReq = !1;
}

// 게임 장면 update 맨 앞에서 부른다. 로딩 중이면 true (나머지 진행을 건너뛴다)
// 속성 이펙트 미리 굽기 (② 2-6): 구역을 불러오는 동안 장착한 무기 · 기술 · 마법의 속성 묶음(pfx.js)을 한 장에 둘씩 굽는다
//   남은 것은 처음 쓸 때 굽는다. 속성 하나 = 터짐 3 · 발사체 3 · 장판 1
function pfxWarm(sc, L) {
  if (!L.pfxQ) {
    const els = new Set(), fr = sc.fr;
    const mixes = new Set();
    // 섞인 속성(증기 등)은 전용 터짐 + 재료 속성 둘의 묶음, 순수 · 기본 속성은 그 묶음 (vfx.pfxEl과 같은 규칙)
    const add = (el) => el && (PFX.MIX[el] && mixes.add(el), (IT.ELEMS[el]?.kind === "pure" ? [IT.ELEMS[el].base] : IT.ELEMS[el]?.parts ?? String(el).split(/[+_]/)).forEach((e) => PFX.PAL5[e] && els.add(e)));
    add(fr?.equip?.weapon?.el ?? fr?.equip?.weapon?.element);
    for (const it of Object.values(fr?.slotItems ?? {})) add(it?.el);
    L.pfxQ = [];
    gearArt(sc);
    for (const m of mixes) for (const sz of [1, 0, 2]) L.pfxQ.push([m, "mix", sz]);
    // 구운 이펙트 파일은 미리 받아 둔다 (없으면 아래 예전 그림을 굽는다)
    for (const p of ["core", ...els, ...[...mixes].map((m) => `mx_${m}`)]) FXP.need(sc, p);
    for (const e of els) for (const [part, sz] of [["burst", 1], ["proj", 1], ["burst", 0], ["burst", 2], ["proj", 0], ["proj", 2], ["field", 1]]) L.pfxQ.push([e, part, sz]);
  }
  for (let i = 0; i < 2 && L.pfxQ.length; i++) {
    const [e, part, sz] = L.pfxQ.shift();
    if (FXP.loading(part === "mix" ? `mx_${e}` : e)) continue;
    try { part === "mix" ? PFX.ensureMix(sc, e, sz) : PFX.ensure(sc, e, part, sz); } catch (err) { console.warn("pfx warm", err); }
  }
}

export function loadGate(sc, dt) {
  const L = sc.frLoad;
  if (!L) {
    exitAhead(sc, dt);
    if (sc.frInputLocked && (sc.frUnlockT = (sc.frUnlockT ?? 0) - dt) <= 0) setInputLock(sc, !1);
    return !1;
  }
  // HUD 장면은 로딩 도중에 뜨므로 매 프레임 같이 잠근다
  const hud = sc.hud?.();
  (!sc.frInputLocked || (hud?.input && hud.input.enabled)) && setInputLock(sc, !0);
  sc.frUnlockT = LOAD_UNLOCK_DELAY;
  L.update(dt);
  if (L.dead) return void (sc.frLoad = null), !1;
  if (L.closing) return !1;
  const p = sc.player;
  if (p?.body) ((p.body.vx = 0), (p.body.vy = 0), (p.iframes = Math.max(p.iframes ?? 0, 0.6)));
  if (L.stage === "paint" && sc.world) {
    sc.world.update(p.x);
    prepaintStep(8);
    pfxWarm(sc, L);
    sc.updateCamera(1);
    sc.updateParallax();
    let pend = 0, bands = 0;
    // 화면(과 바로 옆)에 드는 띠만 기다린다 — 나머지는 들어간 뒤 이어서 그린다 (12/19)
    const cam = sc.cameras.main, x0 = cam.scrollX - VIEW.ox - 200, x1 = cam.scrollX + 640 + VIEW.ox + 200, y0 = cam.scrollY - VIEW.oy - 70, y1 = cam.scrollY + 360 + VIEW.oy + 70;
    for (const ch of sc.world.loaded?.values() ?? []) for (const { rt } of ch.bands?.values() ?? []) {
      if (!rt || rt.x > x1 || rt.x + rt.width < x0 || rt.y > y1 || rt.y + rt.height < y0) continue;
      bands++;
      rt._frJob && (pend++, bandPri(rt._frJob, 3));
    }
    L.total = Math.max(L.total, bands);
    L.painted = bands - pend;
    const el = L.t - (L.t0 ?? 0);
    // 보이는 띠가 다 그려지고 HUD가 떴으면, 남은 일이 가라앉을 때까지만 더 (12/20 · settle.js) — 아무리 늦어도 8초
    const ready = el > 0.25 && bands > 0 && pend === 0 && sc.hud?.();
    SET.on = !0;
    // 풀 · 매단 것 · 부서지는 것 · 그림자도 걷히기 전에 만들어 둔다 (tick.js)
    ready && HOOKS.warmLook?.(sc);
    if (((ready && (L.calmed ??= settler(bakeLeft, 900))()) || el > 8) && sc.hud?.()) {
      SET.on = !1;
      const f = L.onDone;
      L.close();
      calm();
      aheadDone();
      f && f();
    }
  }
  return !0;
}

function arrive(sc, z) {
  const d = sd();
  d.seen = d.seen ?? {};
  const first = !d.seen[z.id];
  d.seen[z.id] = 1;
  if (sc.fr && sc.run) {
    sc.fr.visited ??= {};
    sc.fr.visited[z.id] || ((sc.fr.visited[z.id] = 1), (sc.run.frZones = Object.keys(sc.fr.visited).length));
  }
  R.save.write();
  sc.time.delayedCall(2500, () => sc.world && prefetchNeighbors(sc, z));
  sc.time.delayedCall(4000, () => WM.warmMap()); // 큰 지도 바탕 — 들어오는 일(설계 · 배경 · 지형)이 끝난 뒤에
  const D = ZN.dangerOf(z);
  // 지역 이름 배너는 띄우지 않는다 (2026-11-28 사용자 요청: 맵 이름 라벨 필요 없음 — 이름은 로딩 화면에서 본다)
  void D, void first;
}

// 탐험 시작: 거점의 어느 출구로 나갔느냐에 따라 그 방향 이웃 칸, 들어오는 쪽(거점을 바라보는 쪽) 출구 자리에서
//   ◀ 서문 → 서쪽 칸 오른쪽 끝 · ▶ 동문 → 동쪽 칸 왼쪽 끝 · ▲ 하늘 승강장 → 위 칸 아래 출구 · ▼ 갱도 승강기 → 아래 칸 위 출구
const HUB_DIR = { L: [-1, 0, "R"], R: [1, 0, "L"], U: [0, -1, "D"], D: [0, 1, "U"] };

let HUB_DEST = "R", HUB_ARRIVE = null;

// 거점에 들어올 때 설 자리: 돌아온 방향의 문 앞 (서쪽 구역에서 오면 서문, 위에서 오면 하늘 승강장 …), 그 밖엔 광장
export const hubArrivalX = (def) => { const k = HUB_ARRIVE; HUB_ARRIVE = null; return HUB4.ARRIVE_X[k] ?? def; };
// 돌아온 방향 → [층, x] (위로 나갔다 오면 하늘 정원, 아래면 지하 공방) · 한 번 읽으면 지운다
export const hubArrival = () => { const k = HUB_ARRIVE; HUB_ARRIVE = null; return HUB4.ARRIVE[k] ?? null; };

export const setHubDest = (d) => (HUB_DEST = HUB_DIR[d] ? d : "R");
export const hubDest = () => HUB_DEST;
// 거점 문 → 그 너머 구역과 들어설 자리 (갈 수 없으면 동쪽)
export function hubZone(d) {
  let [dx, dy, side] = HUB_DIR[d] ?? HUB_DIR.R, z = ZN.cell(dx, dy);
  if (!z || z === ZN.HUB_ID || ZN.isLocked(z.id)) ([dx, dy, side] = HUB_DIR.R), (z = ZN.cell(1, 0));
  return { z, side };
}

export function zoneBegin(sc) {
  ZN.setRunSeed(sc.fr?.runSeed ?? (Math.random() * 4294967295) >>> 0);
  const hz = hubZone(HUB_DEST), c = hz.z;
  let side = hz.side;
  HUB_DEST = "R";
  let zr = null;
  try { zr = resumeRun(sc); } catch (e) { console.warn("resume", e); }
  const z0 = sc.frDuel ? ZN.BY_ID.d_duel : typeof window !== "undefined" && window.__testMode ? ZN.BY_ID.d_arena : zr ?? c, rs = zr ? sc.frResume : null;
  (sc.frDuel || z0.arena) && (side = "L");
  // 첫 화면부터 로딩 화면으로 덮는다 (설계를 기다리는 동안 빈 시작 자리가 보이거나 움직이지 않게)
  const L = startLoad(sc, z0, () => arrive(sc, z0), { instant: 1 });
  rush();
  prep(sc, z0, side, 1, rs?.tx != null && rs.py > 0 ? { tx: rs.tx, py: rs.py + 1 } : null);
  readyAt(sc, z0, z0.kind === "dungeon" && !sc.frDuel ? "L" : side, z0.arena ? ((z0.c1 - z0.c0) * 16) : rs?.tx).then(() => {
    if (sc.sys?.isActive?.() === !1 || !sc.world || L.dead) return;
    const p0 = arrivePos(sc.world, z0, z0.kind === "dungeon" && !sc.frDuel ? "L" : side);
    rs?.tx != null && rs.py > 0 ? sc.travelTo(z0.c0 * 32 + rs.tx, rs.face ?? 1, null, rs.py + 1) : sc.travelTo(p0.tile, 1, p0.row > 0 ? p0.row : null, p0.py > 0 ? p0.py : null);
    L.stage = "paint";
    L.t0 = L.t;
  });
  // 들어서자마자 한 번: 첫 로딩 중에 나가도 짐을 잃지 않게
  zr || saveSnap(sc, z0);
  R.save.write();
}

export const seenCount = () => Object.keys(sd().seen ?? {}).filter((k) => ZN.BY_ID[k]?.kind === "zone").length;

// 출구 물체
export function zoneObjs(evm, S, T, traits) {
  const sc = evm.s, W = sc.world;
  const z = ZN.zoneAtChunk(S.index);
  if (!z) return;
  for (const e of ZN.exitList(z)) {
    const { tile, row, py } = exitPos(W, z, e.at);
    if (Math.floor(tile / 32) !== S.index || row <= 0) continue;
    evm.objs.push(exitObj(sc, S.index, T + (tile - S.index * 32) * 16 + 8, py > 0 ? py : row * 16, z, e));
  }
  GF2.onChunk(evm, S, T);
  // 떠도는 정예 무리는 지웠다 (2026-11-28 사용자 요청)
}

const EXIT_LOOK = {
  L: { arrow: "◀", tex: "fg_gate_side", gy: 36, th: 84 },
  R: { arrow: "▶", tex: "fg_gate_side", gy: 36, th: 84 },
  U: { arrow: "▲", tex: "fg_gate_up", gy: 36, th: 84 },
  D: { arrow: "▼", tex: "fg_gate_down", gy: 20, th: 68 },
  DG: { arrow: "▼", tex: "fg_gate_down", gy: 20, th: 68 },
};

const dgName = (z) => { const d = GU.dgAt(GU.state(sd()), z.id); return d ? `${d.sealed ? "봉쇄 " : ""}던전 ${GU.RANKS[d.rank]}급` : "닫힌 던전"; };

function exitObj(sc, chunk, x, y, z, e) {
  const ADD = R.Phaser.BlendModes.ADD;
  const dst = e.to === ZN.HUB_ID ? null : ZN.BY_ID[e.to];
  const D = dst ? ZN.dangerOf(dst) : { color: 0xffe08a, css: "#ffe08a", name: "거점" };
  const L = EXIT_LOOK[e.at];
  const inDg = z.kind === "dungeon", tex = e.at === "DG" ? GF2.dgateKey(sc) : inDg ? GF2.doutKey(sc) : L.tex;
  if (dst && !inDg && e.at !== "DG" || !dst && !inDg) return zoneGate(sc, chunk, x, y, z, e, dst, D);
  const arch = sc.add.image(x, y + 1, tex).setOrigin(0.5, 1).setDepth(5);
  const glow = sc.add.image(x, y - L.gy, "fg_gate_glow").setTint(e.at === "DG" ? 0xff7a30 : inDg ? 0xfff0c0 : D.color).setBlendMode(ADD).setDepth(5.5).setAlpha(0.7);
  (e.at === "DG" || inDg) && glow.setTexture("vx_glow").setScale(2);
  const what = !dst ? "거점으로 귀환 (안전)" : e.at === "DG" ? dgName(z) : z.kind === "dungeon" ? "던전 밖으로" : dst.name;
  const prompt = `${L.arrow} ${what}${dst && z.kind !== "dungeon" ? ` · ${D.name}` : ""}`;
  const shut = dst && ZN.isLocked(dst.id);
  shut && (glow.setTint(0x6a6a72), arch.setTint(0x8a8a90));
  e.at === "DG" && sc.fr && ((sc.fr.dgSeen ??= []).includes(z.id) || sc.fr.dgSeen.push(z.id));
  const o = { chunk, x, y, sprites: [arch, glow], alive: !0, prompt, noLabel: e.at !== "DG", tag: what, tagY: L.th }; // 다가가면 건너편 이름만 (12/20) · 던전 입구는 등급까지
  let t = Math.random() * 6, fxT = 0;
  const up = e.at === "U" ? -1 : e.at === "D" || e.at === "DG" ? 1 : 0;
  let gT = 0, guarded = !1;
  o.update = (dt) => {
    t += dt;
    // 보스가 지키는 문: 붉고 어두운 빛 · 문틀도 어둡게 (보스를 쓰러뜨리면 원래 색)
    if ((gT -= dt) <= 0) {
      gT = 0.5;
      const g = !!dst && !shut && bossGuards(sc, z, e.at);
      g !== guarded && ((guarded = g), g ? (glow.setTint(0xb02818), arch.setTint(0x80706a)) : (glow.setTint(D.color), arch.clearTint()));
    }
    glow.setAlpha((e.at === "DG" ? 0.15 : 0.55) + Math.sin(t * 2.4) * (e.at === "DG" ? 0.06 : 0.2)).setScale((e.at === "DG" || inDg ? 2 : 1) + Math.sin(t * 1.7) * 0.05);
    if (e.at === "DG" && Math.random() < dt * 26) for (const dx of [-35, 35]) sc.fx.burst("rise", x + dx + rnd(-2, 2), y - 46, 1, 0xff9a40);
    fxT -= dt;
    if (fxT <= 0) {
      fxT = 0.2;
      up < 0 ? sc.fx.burst("rise", x + rnd(-10, 10), y - 6, 1, D.color) : sc.fx.burst("glow", x + rnd(-11, 11), y - rnd(6, L.gy * 2 - 6), 1, D.color);
    }
  };
  o.interact = () => goExit(sc, z, e);
  return o;
}
function goExit(sc, z, e) {
  if (sc.boss && !sc.boss.dead) return void sc.hud?.()?.toast("보스가 길을 막고 있다", "#ff8a7a");
  if (bossGuards(sc, z, e.at)) return void (sc.fx.text(sc.player.cx, sc.player.body.y - 44, "보스를 쓰러뜨려야 지나갈 수 있다", "#ff9a8a"), R.sound.play("thud", 0.6));
  if (GF2.sealedIn(sc)) return void (sc.fx.text(sc.player.cx, sc.player.body.y - 44, "돌문이 닫혀 있다", "#ff9a8a"), R.sound.play("thud", 0.6));
  const blk = e.at === "DG" ? GF2.gateBlock(z.id) : null;
  if (blk) return void (sc.fx.text(sc.player.cx, sc.player.body.y - 44, blk, "#ff9a8a"), R.sound.play("error", 0.6));
  travel(sc, e.to, e.back);
}
// 구역을 잇는 문 (12/19): 그 자리 땅과 같은 돌로 깎은 바위 아치 (gateart.js, 뒤 스레드에서 그린다) · 글자 없음
//   빛 = 건너편 위험도 색 · 잠긴 곳은 빛이 꺼진 문 · 보스가 지키면 붉고 어두운 빛
function zoneGate(sc, chunk, x, y, z, e, dst, D) {
  const shut = dst && ZN.isLocked(dst.id), key = `zg_${z.id}_${e.at}`, sp = [];
  const o = { chunk, x, y, sprites: sp, alive: !0, prompt: " ", noLabel: 1, tag: dst?.name ?? "거점", tagY: 102 }; // 다가가면 건너편 이름만 (12/20)
  let sw = null, ru = null, halo = null, t = Math.random() * 6, gT = 0, fxT = 0, guarded = !1;
  const tint = (c) => [sw, ru, halo].forEach((q) => q?.setTint(c));
  const build = () => {
    if (!sc.sys?.isActive() || !sc.world || !o.alive) return;
    const put = (k, d, f) => { const q = sc.add.image(x, y, k, f).setOrigin(0.5, GA.GY / GA.GH).setDepth(d); sp.push(q); return q; };
    put(key + "_in", 4.6);
    if (!shut) {
      halo = sc.add.image(x, y - 36, "vx_glow").setBlendMode(R.Phaser.BlendModes.ADD).setDepth(5.4).setAlpha(0.22), sp.push(halo);
      (sw = put(key + "_sw", 4.8, 0)).setBlendMode(R.Phaser.BlendModes.ADD);
    }
    put(key + "_rock", 5);
    shut || (ru = put(key + "_ru", 5.1)).setBlendMode(R.Phaser.BlendModes.ADD);
    tint(guarded ? 0xb02818 : D.color);
  };
  if (sc.textures.exists(key + "_rock")) build();
  else {
    const P = ZG.planOf(z, planOpts(sc, z)), zx = x - sc.world.lx(z.c0 * 32), x0 = Math.floor((zx - 256) / 16) * 16, o2 = { Ft: R.WORLD_ROWS, biome: biomeOf(z) };
    askGate(GA.gateMsg(ZG.bandSrc(P, z, z.c0 + x0 / 512, o2), { base: z.c0 * 32 + x0 / 16, x0, py: y, region: z.reg, dir: e.at === "U" || e.at === "D" ? e.at : "", seed: (z.c0 * 7 + e.at.charCodeAt(0)) % 997 }), () => (!sc.sys?.isActive() || !sc.player || !o.alive ? Infinity : Math.hypot(sc.player.x - o.x, sc.player.cy - o.y)), (g) => {
      if (!g || !sc.textures) return;
      const tm = sc.textures, add = (k, b, w, h) => {
        if (tm.exists(k)) return tm.get(k);
        const c = document.createElement("canvas");
        (c.width = w), (c.height = h);
        c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(b.buffer), w, h), 0, 0);
        return tm.addCanvas(k, c);
      };
      add(key + "_in", g.ins, GA.GW, GA.GH), add(key + "_ru", g.rune, GA.GW, GA.GH);
      const s = add(key + "_sw", g.sw, GA.GW, GA.GH * GA.SWN);
      for (let f = 0; f < GA.SWN; f++) s.has(f) || s.add(f, 0, 0, f * GA.GH, GA.GW, GA.GH);
      add(key + "_rock", g.rock, GA.GW, GA.GH);
      build();
    });
  }
  o.update = (dt) => {
    t += dt;
    if (!sw) return;
    if ((gT -= dt) <= 0) {
      gT = 0.5;
      const g = !!dst && bossGuards(sc, z, e.at);
      g !== guarded && ((guarded = g), tint(g ? 0xb02818 : D.color));
    }
    const near = Math.abs(sc.player.cx - x) < 90 && Math.abs(sc.player.cy - y) < 110 ? 1 : 0;
    sw.setFrame(Math.floor(t * (near ? 11 : 7)) % GA.SWN).setAlpha(0.82 + Math.sin(t * 2.1) * 0.12);
    ru.setAlpha((near ? 0.85 : 0.45) + Math.sin(t * 1.6) * 0.15); // 다가가면 새김 글자가 밝아진다
    halo.setAlpha(0.18 + near * 0.08 + Math.sin(t * 1.9) * 0.05).setScale(3.1 + Math.sin(t * 1.3) * 0.12);
    if ((fxT -= dt) <= 0) (fxT = near ? 0.22 : 0.5), sc.fx.burst("rise", x + rnd(-15, 15), y - rnd(2, 30), 1, guarded ? 0xb02818 : D.color);
  };
  o.interact = () => goExit(sc, z, e);
  return o;
}

// HUD: 거리 대신 구역 이름
export function zoneHudText(hud, run) {
  const z = zoneOfPlayer(run);
  if (!z) return !1;
  const D = ZN.dangerOf(z);
  hud.distText.text !== z.name && hud.distText.setText(z.name);
  const b = `${ZN.LAYER_NAME(z.y)} · ${D.name} ${D.label}`;
  hud.bestText.text !== b && hud.bestText.setText(b);
  return !0;
}

export function zoneProgress(hud) {
  const run = hud.run, z = zoneOfPlayer(run);
  if (!z) return !1;
  // 위 가운데 진행 막대는 숨김 (2026-11-28). 값 계산은 그대로 둔다
  for (const n of [hud.progBg, hud.progFill, hud.progSkull, hud.progText, hud.progBest]) n?.visible && n.setVisible(!1);
  const t = run.world.gtx(run.player.x) - z.c0 * 32, len = (z.c1 - z.c0) * 32;
  hud.progFill.width = (hud.progBg.width - 2) * Math.max(0, Math.min(1, t / len));
  const dead = z.boss && run.bossDefeated.has(z.c1 - 2);
  hud.progSkull.setAlpha(z.boss && !dead ? 1 : 0.2);
  const ex = ZN.exitList(z).map((e) => EXIT_LOOK[e.at].arrow).join("");
  const s = z.boss && !dead ? `구역 끝에 보스 · 출구 ${ex}` : `출구 ${ex}`;
  hud.progText.text !== s && hud.progText.setText(s);
  return !0;
}

export function toggleMap(hud) {
  if (hud.frMap) {
    for (const o of hud.frMap) o.destroy();
    hud.frMap = null;
    return;
  }
  const run = hud.run;
  if (!run?.fr) return;
  if (!WM.mapReady()) {
    // 지도 바탕이 아직이면 다 되는 대로 편다 (다시 누르면 그만둔다)
    if (hud.frMapWait) return void (hud.frMapWait = 0);
    hud.frMapWait = 1;
    hud.toast?.("지도를 펼치는 중", "#e8d8b0");
    return void WM.whenMap(() => hud.frMapWait && ((hud.frMapWait = 0), hud.sys.isActive() && !hud.frMap && toggleMap(hud)));
  }
  hud.frMap = WM.drawMap(hud, R, zoneOfPlayer(run), sd().seen ?? {}, mapExtra(run.fr.dgSeen ?? [], () => hud.frMap && toggleMap(hud)));
  R.sound.play("open");
}

// 카메라가 지금 구역 밖(옆 구역)을 비추지 않게: 구역 왼쪽 끝 ~ 오른쪽 끝 - 화면 폭
// 자연 지형 나무·폐허 그림: 처음 쓸 때 한 번 그려 텍스처로 둔다
// 움직이는 장식 층에 넘길 지금 구역의 설계 (설계가 준비된 자연 지형 구역만)
// 소리 공간: 뒷벽으로 둘러싸인 곳(굴·신전·던전) 1, 땅속 0.8, 트인 곳 0 → 효과음 울림·동굴 환경음
export function audioSpace(sc) {
  const z = zoneOfPlayer(sc);
  if (!z || !planReady(sc, z)) return 0;
  const P = ZG.planOf(z, planOpts(sc, z));
  if (!P) return 0;
  const px = sc.player.cx - sc.world.lx(z.c0 * 32), py = sc.player.cy;
  if ((P.walls ?? []).some((w) => px >= w.x0 && px < w.x1 && py >= w.y0 && py < w.y1)) return 1;
  const surf = P.h ? P.h[Math.max(0, Math.min(P.h.length - 1, Math.round(px / 4)))] : 1e9;
  return py > surf + 24 ? 0.8 : 0;
}

// 장치(사다리·승강기·무너지는 판…)가 있는 구역 플랜
export const devMove = DEV.devMove;

// ④ 보스 방: 옛 투기장(엔진 조각 2개 + 문 칸)은 쓰지 않는다
export const NEW_BOSS = 1;

// ④ 보스 방: 지금 구역의 설계 (방이 있는 구역만)
// 보스가 지키는 출구 (12/11): 위·아래 보스 방은 그 ▲·▼ 문, 옆 방은 방이 있는 쪽(◀·▶) 문. 보스를 쓰러뜨리기 전에는 못 지나간다
export function bossGuards(sc, z, at) {
  if (!z || z.kind !== "zone" || !BOSS_OF[z.id] || bossDone(sc, z.id) || !planReady(sc, z)) return !1;
  const b = ZG.planOf(z, planOpts(sc, z))?.boss;
  return !!b && at === (b.door ?? ((b.dir ?? 1) < 0 ? "L" : "R"));
}
export function bossSrc(sc) {
  const z = zoneOfPlayer(sc);
  if (!z || z.kind !== "zone" || !planReady(sc, z)) return null;
  const P = ZG.planOf(z, planOpts(sc, z));
  return P?.boss ? { key: z.id + ":" + P.seed, P, z, ox: sc.world.lx(z.c0 * 32), gx0: z.c0 * 512 } : null;
}

export function devSrc(sc) {
  const z = zoneOfPlayer(sc);
  if (!z || !planReady(sc, z)) return null;
  const P = ZG.planOf(z, planOpts(sc, z));
  if (!P || !P.spec || !P.spec.some((r) => r.t >= 13 || r.t === 10)) return null;
  return { key: z.id + ":" + P.seed, P, ox: sc.world.lx(z.c0 * 32), gx0: z.c0 * 512 };
}

export function natAnimSrc(sc) {
  const z = zoneOfPlayer(sc);
  if (!z || !planReady(sc, z)) return null;
  const P = ZG.planOf(z, planOpts(sc, z));
  if (!P || !P.props || !P.props.length) return null;
  const key = z.id + ":" + P.seed, ox = sc.world.lx(z.c0 * 32);
  if (sc._naWarm !== key) {
    sc._naWarm = key;
    const px = sc.player.cx - ox, py = sc.player.cy, seen = new Map();
    for (const p of P.props) {
      const k = [p.k, p.s, p.v, p.acc, p.sc ?? 1, p.g ?? 0, p.ext ? 1 : 0].join(":"), d = Math.abs(p.x - px) + Math.abs(p.y - py) * 0.5;
      (!seen.has(k) || seen.get(k).d > d) && seen.set(k, { p, d });
    }
    warmProps(key, [...seen.values()].sort((a, b) => a.d - b.d).map((q) => q.p), z.reg?.pal);
  }
  return { key, P, ox };
}

export function natDecorTex(scene, key) {
  if (scene.textures.exists(key)) return;
  const D = paintDeco(key);
  const cv = document.createElement("canvas");
  cv.width = D.w;
  cv.height = D.h;
  const cx = cv.getContext("2d");
  const im = cx.createImageData(D.w, D.h);
  im.data.set(D.data);
  cx.putImageData(im, 0, 0);
  scene.textures.addCanvas(key, cv);
}

export function zoneCam(sc, camX) {
  const z = zoneOfPlayer(sc);
  if (!z) return camX;
  // 넓은 화면(view.js): 보이는 폭 전체가 구역 안에 들도록 둘레만큼 더 안쪽으로
  const o = VIEW.ox, l = sc.world.lx(z.c0 * 32) + o, r = sc.world.lx(z.c1 * 32) - R.GAME_W - o;
  return r > l ? Math.min(r, Math.max(l, camX)) : r > l - 2 * o ? (l + r) / 2 : camX;
}

// ── 구역 설계를 다른 스레드에서 (큰 구역은 몇 초 걸린다: 그동안 화면이 멈추지 않게) ──
//   2026-12-15: 줄을 이쪽에서 쥔다 — 지금 들어가는 구역(급함)이 이웃 미리 만들기 뒤에 서지 않게 맨 앞으로.
//   코어가 넉넉하면 스레드 둘 (예전: 한 스레드 · 먼저 온 순서 → 처음 가는 구역 로딩이 1분 가까이 걸리기도 함)
let NW = null, NW_N = 0;

const NW_JOBS = new Map(), NW_PEND = new Map(), NW_Q = [];

const CORES = (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 2;
function natWorker() {
  if (NW !== null) return NW;
  try {
    const n = CORES >= 6 ? 2 : 1;
    NW = [];
    for (let i = 0; i < n; i++) nwAdd();
    onCalm(nwPump);
  } catch {
    NW = !1;
  }
  return NW;
}
function nwAdd() {
  const s = { w: new Worker(new URL("../natworker.js", import.meta.url), { type: "module" }), job: 0, dead: !1 };
  s.w.onmessage = (ev) => {
    const j = NW_JOBS.get(ev.data.id);
    NW_JOBS.delete(ev.data.id);
    s.job = 0;
    j && (ev.data.error ? j.reject(ev.data.error) : j.resolve(ev.data.data));
    nwPump();
  };
  s.w.onerror = () => {
    s.dead = !0;
    const j = NW_JOBS.get(s.job);
    j && (NW_JOBS.delete(s.job), j.reject("worker"));
    s.job = 0;
    // 모두 죽으면 줄에 남은 것도 풀어 준다 (필요할 때 그 자리에서 만든다)
    if (NW.every((q) => q.dead)) {
      NW = !1;
      for (const q of NW_Q.splice(0)) NW_JOBS.get(q.id)?.reject("worker"), NW_JOBS.delete(q.id);
    } else nwPump();
  };
  NW.push(s);
}
// 빈 스레드에 급한 것부터 (같으면 먼저 온 것)
function nwPump() {
  if (!NW) return;
  // 지금 들어가는 구역이 미리 만들기에 막혀 있으면 스레드를 하나 더 (한 번만)
  if (CORES >= 4 && NW.length < 3 && NW_Q.some((q) => q.pri >= 1) && NW.every((s) => s.dead || s.job)) try { nwAdd(); } catch (e) {}
  for (const s of NW) {
    if (s.dead || s.job || !NW_Q.length) continue;
    let k = 0;
    for (let i = 1; i < NW_Q.length; i++) NW_Q[i].pri > NW_Q[k].pri && (k = i);
    if (RUSH.on && NW_Q[k].pri < 1) return; // 들어가는 중에는 미리 만들기를 쉰다
    const q = NW_Q.splice(k, 1)[0];
    s.job = q.id;
    s.w.postMessage(q.msg);
  }
}

export const planOpts = (sc, z) => ({ seed: sc.world?.gen?.seed ?? WORLD_SEED, Ft: R.WORLD_ROWS, up: z.kind === "zone" ? ZN.upChunk(z) : -1, down: z.kind === "zone" ? ZN.downChunk(z) : -1 });

// 그 구역에 나오는 몬스터
export const foesIn = (q) => (q?.reg?.layers ? Object.values(q.reg.layers).flatMap((b) => [...b.enemies.map((e) => e.id), ...b.elites]) : []);
// 들어갈 준비: 지형 설계 + 몬스터 그림 + 배경 그림 (둘 다 뒤 스레드 — 배경은 길어도 12초까지만 기다린다)
const zoneReady = (sc, z, at, tile) => Promise.all([ensurePlan(sc, z).then(() => sc.world && warmChunks(sc, z, at, tile)), FOES.allBuilt(sc, foesIn(z)), z.reg?.id && Promise.race([HOOKS.bg?.(sc, z.reg, 1), new Promise((r) => setTimeout(r, 12000))])]);
// 들어설 자리 둘레 조각을 한 장면에 하나씩 미리 만든다 (옮기는 순간 한꺼번에 만들어 로딩 화면이 멈추던 것)
async function warmChunks(sc, z, at, tile) {
  const c0 = tile != null ? z.c0 + (tile >> 5) : at === "L" ? z.c0 : at === "R" ? z.c1 - 1 : null;
  const P = c0 == null && ZG.exitsOf(z, planOpts(sc, z).seed), c = c0 ?? (at === "U" ? (P?.peak ? z.c0 + Math.floor(P.peak.x / 512) : ZN.upChunk(z)) : P?.deep ? z.c0 + Math.floor(P.deep.x / 512) : ZN.downChunk(z));
  for (const d of [0, 1, -1, 2, -2, 3, 4, -3]) {
    const C = c + d;
    if (C < z.c0 || C >= z.c1) continue;
    await new Promise((r) => setTimeout(r, 0));
    if (!sc.world || sc.sys?.isActive?.() === !1) return;
    sc.world.gen.get(C);
  }
}
// 배경을 기다리는 동안 조각을 만들어 둔다
const readyAt = (sc, z, at, tile) => zoneReady(sc, z, at, tile).catch((e) => console.warn("zone ready", e));
// 그 조각을 만드는 데 구역 설계를 새로 하지 않아도 되는가 (finephys.js)
export const planAt = (C) => { const z = ZN.zoneAtChunk(C); return !z || ZG.hasPlan(z, WORLD_SEED); };
export const planReady = (sc, z) => !z || ZG.hasPlan(z, planOpts(sc, z).seed);

// 설계가 준비되면 풀리는 약속 (이미 있으면 바로). 작업 스레드가 없으면 그냥 풀린다(필요할 때 그 자리에서 만든다)
//   pri: 0 = 미리 만들기 · 1 = 지금 들어가는 구역 (줄에서 기다리던 것도 앞으로 당긴다)
export function ensurePlan(sc, z, pri = 1) {
  if (!z || planReady(sc, z)) return Promise.resolve();
  const o = planOpts(sc, z), key = ZG.planKey(z, o.seed);
  if (NW_PEND.has(key)) {
    const q = NW_Q.find((x) => x.key === key);
    q && q.pri < pri && ((q.pri = pri), nwPump());
    return NW_PEND.get(key);
  }
  if (!natWorker()) return Promise.resolve();
  const zz = { id: z.id, kind: z.kind, c0: z.c0, c1: z.c1, x: z.x, y: z.y, boss: z.boss }, file = bakedUrl("plan", z.id), url = file && new URL(file, document.baseURI).href;
  const p = new Promise((res, rej) => {
    const id = ++NW_N;
    NW_JOBS.set(id, { resolve: res, reject: rej });
    NW_Q.push({ id, key, pri, msg: { id, z: zz, o, url } });
    nwPump();
  })
    .then((data) => void ZG.adoptPlan(z, o.seed, data))
    .catch((e) => console.warn("zone plan worker failed", e))
    .finally(() => NW_PEND.delete(key));
  NW_PEND.set(key, p);
  return p;
}

// 이웃 구역을 미리 (갈 수 있는 출구 쪽)
function prefetchNeighbors(sc, z) {
  const zz = z.kind === "dungeon" ? ZN.zoneOfPocket(z) : z;
  if (!zz) return;
  // 지금 구역과 이웃 구역 몬스터 그림을 뒤에서 미리
  // 이웃 구역 몬스터 그림 + 배경 그림(로딩 화면에 바로 보이게 · 2026-11-28)을 뒤에서 미리
  const pre = (q) => (q?.reg?.id && HOOKS.bg?.(sc, q.reg), q?.reg?.layers && FOES.preloadRegion(sc, -1, foesIn(q)));
  pre(zz);
  for (const e of ZN.exitList(zz)) {
    const t = ZN.BY_ID[e.to];
    t && (ensurePlan(sc, t, 0), pre(t));
  }
}
