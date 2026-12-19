// 다음 구역 미리 준비 (12/19): 거점의 가까운 문 · 탐험 중 가까운 출구 · 이어 할 자리의 설계 · 몬스터 · 배경 · 첫 화면 지형을 뒤에서 만들어 둔다
//   차례(pri): 0 이웃 미리 만들기 · 0.5 곧 갈 구역 · 1 지금 들어가는 구역
import * as ZN from "../zones.js";
import * as ZG from "../natgen.js";
import * as FOES from "../foes/core.js";
import { VIEW } from "../view.js";
import { HOOKS } from "../codex.js";
import { biomeOf } from "../terrprof.js";
import { bandsAhead, BANDH } from "../terrain.js";
import { rush } from "../rush.js";
import { R, sd } from "./base.js";
import { ensurePlan, foesIn, hubZone, planOpts, zoneOfPlayer } from "./zonesys.js";

const CW = 512;
// 도착 자리 (구역 안 px) — arrivePos와 같은 칸
function spot(P, z, at, rs) {
  if (rs?.tx != null) return { x: rs.tx * 16 + 8, y: rs.py };
  const g = (t) => ({ x: t * 16 + 8, y: P.gy?.[t] ?? -1 });
  if (z.arena || at === "DG") return null;
  if (at === "L") return g(5);
  if (at === "R") return g((z.c1 - z.c0) * 32 - 6);
  const e = at === "U" ? P.peak : at === "D" ? P.deep : null;
  return e && { x: e.x + 16, y: e.y };
}
// 첫 화면에 쓸 띠들: 보이는 것부터 (불러오는 조각 · 띠 범위는 world.js update와 같다)
function bandList(P, z, at, rs) {
  const s = spot(P, z, at, rs);
  if (!s || !(s.y > 0)) return [];
  const n = z.c1 - z.c0, o = VIEW.ox, H = R.WORLD_ROWS * 16, c = Math.floor(s.x / CW), out = [];
  const cx = Math.max(o, Math.min(n * CW - 640 - o, s.x - 320)), cy = s.y - 1 - 360 * 0.62;
  const b0 = Math.max(0, Math.floor((cy - 220) / BANDH)), b1 = Math.min(Math.ceil(H / BANDH) - 1, Math.floor((cy + 580) / BANDH));
  const opt = { Ft: R.WORLD_ROWS, biome: biomeOf(z) };
  // 메모리가 넉넉하지 않은 기기는 보이는 띠만
  const all = (navigator.deviceMemory ?? 4) >= 8;
  for (let C = Math.max(0, c - 2); C <= Math.min(n - 1, c + 3); C++)
    for (let b = b0; b <= b1; b++) {
      const dx = Math.max(0, C * CW - (cx + 640 + o), cx - o - (C + 1) * CW), dy = Math.max(0, b * BANDH - (cy + 360), cy - (b + 1) * BANDH);
      const see = dx < 160 && dy < 60;
      (see || all) && out.push({ S: z.c0 + C, band: b, d: see ? 0 : 1 + dx + dy });
    }
  return out.sort((a, b) => a.d - b.d).map(({ S, band }) => ({ base: S * 32, band, region: z.reg, see: 1, ch: () => ZG.bandSrc(P, z, S, opt) }));
}
let WANT = "";
export function prep(sc, z, at, pri, rs = null) {
  if (!z || z.arena || z.duel) return;
  const key = `${z.id}:${at}:${rs?.tx ?? ""}:${VIEW.ox}`;
  if (WANT === key && pri < 1) return;
  WANT = key;
  const ids = foesIn(z);
  ids.length && FOES.preloadRegion(sc, -1, ids, pri);
  z.reg?.id && HOOKS.bg?.(sc, z.reg, 1);
  ensurePlan(sc, z, pri).then(() => {
    const o = planOpts(sc, z);
    if (WANT !== key || !ZG.hasPlan(z, o.seed)) return void (WANT === key && (WANT = ""));
    const P = ZG.planOf(z, o);
    bandsAhead(bandList(P, z, at, rs), pri);
  }).catch((e) => console.warn("ahead", e));
}
export const aheadDone = () => void (WANT = "");

// 탐험 중: 가까운 출구 너머 (0.5초마다)
const NEAR = 2200;
export function exitAhead(sc, dt) {
  if ((sc._ahT = (sc._ahT ?? 3) - dt) > 0) return;
  sc._ahT = 0.5;
  const p = sc.player, z = p && !p.dead && sc.world && !sc.zoneBusy ? zoneOfPlayer(sc) : null;
  if (!z || z.kind !== "zone") return;
  const px = p.x - sc.world.lx(z.c0 * 32), py = p.body.y, E = ZG.exitsOf(z, planOpts(sc, z).seed);
  let best = null, bd = NEAR;
  for (const e of ZN.exitList(z)) {
    const t = ZN.BY_ID[e.to];
    if (!t || e.at === "DG" || ZN.isLocked(e.to)) continue;
    const q = e.at === "L" ? { x: 0, y: py } : e.at === "R" ? { x: (z.c1 - z.c0) * CW, y: py } : e.at === "U" ? E?.peak : E?.deep;
    const d = q ? Math.abs(q.x - px) + Math.abs(q.y - py) : 1e9;
    d < bd && ((bd = d), (best = [t, e.back]));
  }
  best && prep(sc, best[0], best[1], 0.5);
}
// 거점: 지금 층 · 가까운 문 쪽 구역, 나머지 세 방향은 설계만
const hubDir = (sc) => (sc.hubFloor === "sky" ? "U" : sc.hubFloor === "under" ? "D" : sc.player?.x < 1100 ? "L" : "R");
export function hubAhead(sc, dt) {
  if (sc.leaving || (sc._ahT = (sc._ahT ?? 1.2) - dt) > 0) return;
  sc._ahT = 0.5;
  const d = hubDir(sc), h = hubZone(d);
  prep(sc, h.z, h.side, 0.5);
  if (sc._ahAll) return;
  sc._ahAll = 1;
  for (const k of ["R", "L", "U", "D"]) k !== d && ensurePlan(sc, hubZone(k).z, 0);
}
// 거점 문을 나서는 순간 (화면이 어두워지는 동안에도 만든다)
export function hubGo(sc, d) {
  if (sc._duelGo) return;
  const h = hubZone(d);
  rush();
  prep(sc, h.z, h.side, 1);
}
// 이어 하기: 타이틀에서 그 자리를
export function resumeAhead(sc, pri = 0.5) {
  const s = sd()?.snap, z = s && ZN.BY_ID[s.zid];
  if (!z) return;
  pri >= 1 && rush();
  prep(sc, z, "L", pri, s.tx != null && s.py > 0 ? { tx: s.tx, py: s.py + 1 } : null);
}
