// 왼쪽 위 의뢰 목록 (2026-12-01): 맡은 의뢰 · 진행도 · 가장 가까운 목표까지의 방향과 거리
//   탐험(Hud 장면)과 거점 · 길드 홀(Hub 장면)이 같이 쓴다. 글은 바뀔 때만 다시 만든다
import * as GU from "./guild.js";
import * as LT from "./loot.js";
import * as ZN from "./zones.js";
import * as ALB from "./albkit.js";

const W = 158, PX = 6, PY = 6;
const KCOL = { hunt: 0xd8604a, deliver: 0xd8a83a, retrieve: 0x9ad0a0, survey: 0x8ab8f0, bounty: 0xe04a3a, outlaw: 0xb04a6a, urgent: 0xff7a30 };
let R = null, K = null;
// k: { sd, planOf(sc,z), zoneOf(sc), exitPos(world,z,at), spotOf(sc,z,u,deep) }
export function bindQuestHud(r, k) {
  (R = r), (K = k);
}
const bagCount = (sc, lid) => {
  const d = K.sd();
  if (sc.fr && !sc.fr.hub) return sc.fr.bag.reduce((s, it) => s + (it.lid === lid ? it.count ?? 1 : 0), 0);
  return (d.bag ?? []).reduce((s, key) => { const m = /^LT:(.+?)(?:\*(\d+))?$/.exec(key); return s + (m && m[1] === lid ? Number(m[2]) || 1 : 0); }, 0);
};
// 의뢰 한 줄: 이름 · 지금/필요 · 다 됐나
function rowOf(sc, q) {
  const k = GU.kindOf(q), have = k === "deliver" ? Math.min(q.n, q.have + bagCount(sc, q.lid)) : q.have;
  const name = k === "deliver" ? LT.LOOT[q.lid]?.name ?? "" : k === "hunt" ? q.mon : k === "retrieve" ? `${q.who}의 짐` : k === "survey" ? `${q.zname} 비석` : k === "urgent" ? `${q.zname} 범람` : q.who;
  return { q, k, name, have, n: q.n, ok: have >= q.n };
}
export const rows = (sc) => {
  const g = GU.state(K.sd());
  return g.reg ? g.mine.map((q) => rowOf(sc, q)) : [];
};

// ── 목표 찾기 ──
// 구역 사이 길: 지금 구역에서 to까지 가는 첫 출구와 걸음 수 (거점은 지나지 않는다 · 거점으로 갈 때만)
function route(z, to) {
  if (z.kind === "dungeon") {
    const host = ZN.zoneOfPocket(z);
    if (!host) return null;
    return { at: "L", hops: 1 };
  }
  const seen = new Set([z.id]), Q = [];
  for (const e of ZN.exitList(z)) {
    if (e.at === "DG") continue;
    const id = e.to;
    if (id !== ZN.HUB_ID && ZN.isLocked(id)) continue;
    if (id === to) return { at: e.at, hops: 1 };
    seen.add(id), id !== ZN.HUB_ID && Q.push([id, e.at, 1]);
  }
  while (Q.length) {
    const [id, at, n] = Q.shift(), zz = ZN.BY_ID[id];
    for (const e of zz ? ZN.exitList(zz) : []) {
      if (e.at === "DG" || seen.has(e.to)) continue;
      if (e.to === to) return { at, hops: n + 1 };
      seen.add(e.to);
      e.to !== ZN.HUB_ID && !ZN.isLocked(e.to) && Q.push([e.to, at, n + 1]);
    }
  }
  return null;
}
// 이 구역 안에서 의뢰 하나의 가장 가까운 목표 (지금 장면 좌표)
function inZone(sc, z, row) {
  const { q, k } = row, p = sc.player, mid = k === "deliver" || k === "hunt" ? q.mid : null;
  let best = null;
  const far = (x, y) => Math.hypot(x - p.cx, (y - p.body.y) * 1.2);
  const put = (x, y, live) => { const d = far(x, y); (!best || d < best.d) && (best = { x, y, d, live }); };
  const tagged = k === "bounty" || k === "outlaw";
  const want = (e) => (tagged ? e.opts?.hunted === q.id : k === "urgent" ? q.zid === z.id : mid ? e.def?.id === mid : !1);
  const live = new Set();
  for (const e of sc.enemies ?? []) if (!e.dead && !e.removed && want(e)) (put(e.cx, e.body.y - e.body.h, 1), live.add(e.opts?.homeChunk));
  if (tagged || k === "urgent") {
    if (best || q.zid !== z.id || k === "urgent") return best;
  }
  const g0 = sc.world.originChunk * 512 - z.c0 * 512;
  if (k === "retrieve" || k === "survey" || tagged) {
    if (q.zid !== z.id) return null;
    const C = (sc.fr.qSpot ??= {}), s = (C[q.id + z.id] ??= K.spotOf(sc, z, q.spot ?? 0.5, k === "survey" ? 1 : 0) ?? 0);
    s && put(s.x - g0, s.y - 16);
    return best;
  }
  if (!mid) return best;
  // 아직 불러오지 않은 조각: 구역 배치에서 그 몬스터 무리 (다녀간 조각은 빼고)
  const P = K.planOf(sc, z), done = (sc.fr.qEmpty ??= {}), loaded = sc.world.loaded;
  const L = z.reg?.layers ?? {};
  for (const c of P?.enc?.camps ?? []) {
    const lead = L[c.lay]?.elites?.includes(mid);
    if (c.type !== mid && !lead) continue;
    const pts = lead && c.type !== mid ? c.pts.slice(0, 1) : c.pts;
    for (const s of pts) {
      const ci = z.c0 + Math.floor(s.x / 512);
      if (live.has(ci) || done[`${mid}:${ci}`]) continue;
      if (loaded.has(ci)) { done[`${mid}:${ci}`] = 1; continue; } // 불러왔는데 없다: 이미 잡은 무리
      put(s.x - g0, s.y - 16);
    }
  }
  return best;
}
const lives = (row, zid) => {
  const { q, k } = row;
  if (k === "deliver" || k === "hunt") return GU.monster(q.mid)?.zid === zid;
  return q.zid === zid;
};
const homeOf = (row) => (row.k === "deliver" || row.k === "hunt" ? GU.monster(row.q.mid)?.zid ?? row.q.zid : row.q.zid);
// 탐험 중 목표: 같은 구역의 가장 가까운 것 → 가장 적은 구역을 지나는 것 → 다 했으면 거점
export function trackRun(sc, list) {
  const z = K.zoneOf(sc);
  if (!z || !list.length || z.duel) return null;
  const todo = list.filter((r) => !r.ok);
  let best = null;
  for (const r of todo) {
    const t = inZone(sc, z, r);
    t && (!best || t.d < best.d) && (best = { ...t, row: r });
  }
  if (best) return { ...best, label: best.row.name };
  const via = (to, row) => {
    const rt = to === z.id ? null : route(z, to);
    if (!rt) return null;
    const p = K.exitPos(sc.world, z, rt.at);
    if (!p || p.row <= 0) return null;
    const x = sc.world.lx(p.tile) + 8, y = (p.py > 0 ? p.py : p.row * 16) - 24;
    return { x, y, d: Math.hypot(x - sc.player.cx, y - sc.player.body.y), hops: rt.hops, row, label: to === ZN.HUB_ID ? "거점" : ZN.BY_ID[to]?.name ?? "" };
  };
  for (const r of todo) {
    const v = via(homeOf(r), r);
    v && (!best || v.hops < best.hops || (v.hops === best.hops && v.d < best.d)) && (best = v);
  }
  return best ?? via(ZN.HUB_ID, list.find((r) => r.ok));
}
// 거점 · 홀 목표
export function trackHub(sc, list) {
  if (!list.length) return null;
  const F = (id) => sc.facilities?.find((f) => f.id === id), p = sc.player, mk = (f, row, label) => f && { x: f.x, y: null, d: Math.abs(f.x - p.x), row, label };
  const ok = list.find((r) => r.ok);
  if (F("hallExit")) {
    if (!ok) return mk(F("hallExit"), list[0], "거점");
    return ok.k === "deliver" ? mk(F("guildAppraise"), ok, "감정대") : mk(F("guildDesk"), ok, "접수대");
  }
  if (ok) return mk(F("guild"), ok, "모험가 길드");
  let best = null;
  for (const r of list) {
    const to = homeOf(r);
    for (const [at, dx, dy] of [["L", -1, 0], ["R", 1, 0], ["U", 0, -1], ["D", 0, 1]]) {
      const c = ZN.cell(dx, dy);
      if (!c || ZN.isLocked(c.id)) continue;
      const hops = c.id === to ? 1 : 1 + (route(c, to)?.hops ?? 99);
      hops < 50 && (!best || hops < best.hops) && (best = { hops, at, r, to });
    }
  }
  return best ? mk(F(`exit${best.at}`), best.r, ZN.BY_ID[best.to]?.name ?? "") : null;
}

// ── 그리기 ──
export class QuestHud {
  constructor(h, depth = 20) {
    (this.h = h), (this.D = depth), (this.objs = []), (this.sig = ""), (this.t = 0), (this.target = null), (this.list = []);
    ALB.makeArt(h);
    const G = (d) => h.add.graphics().setScrollFactor(0).setDepth(d);
    (this.arrow = G(depth + 2)), (this.mark = G(depth - 1));
    this.distT = R.ct(h, 0, 0, "", "tiny", "#ffe08a", { stroke: "#140e18", strokeThickness: 2 }).setScrollFactor(0).setDepth(depth + 2).setVisible(!1);
    h.events.once("shutdown", () => (this.dead = 1));
  }
  add(o, d = 0) {
    this.objs.push(o);
    return o.setScrollFactor(0).setDepth(this.D + d);
  }
  build(list, tg) {
    const h = this.h;
    for (const o of this.objs) o.destroy();
    this.objs = [];
    this.arrowAt = null;
    if (!list.length) return;
    const RH = 23, HH = 17, H = HH + list.length * RH + (tg ? 15 : 0) + 3;
    const g = this.add(h.add.graphics());
    // 어두운 가죽 판: 왼쪽 놋쇠 띠 · 머리 밑 금줄
    g.fillStyle(0x140d0a, 0.74).fillRect(PX, PY, W, H).fillStyle(0x2a1c12, 0.55).fillRect(PX, PY, W, HH - 2);
    g.fillStyle(0x060404, 0.6).fillRect(PX + W - 1, PY, 1, H).fillRect(PX, PY + H - 1, W, 1);
    g.fillStyle(0xc8a050, 0.9).fillRect(PX, PY, 2, H).fillStyle(0xffe8a0, 0.5).fillRect(PX, PY, 1, H);
    g.fillStyle(0xc8a050, 0.6).fillRect(PX + 2, PY + HH - 2, W - 3, 1);
    // 머리: 접은 의뢰서 문장
    g.fillStyle(0x2a1a0e).fillRect(PX + 7, PY + 3, 9, 11).fillStyle(0xe8d4a0).fillRect(PX + 8, PY + 4, 7, 9).fillStyle(0x8a6a3a).fillRect(PX + 9, PY + 6, 5, 1).fillRect(PX + 9, PY + 8, 5, 1).fillStyle(0xb03020).fillRect(PX + 11, PY + 10, 3, 3);
    this.add(R.ct(h, PX + 21, PY + 3, "의뢰", "small", "#f0d8a8", ALB.darkStyle), 1);
    this.add(R.ct(h, PX + W - 8, PY + 4, `${list.filter((r) => r.ok).length} / ${list.length}`, "tiny", "#b8a078", ALB.darkStyle).setOrigin(1, 0), 1);
    list.forEach((r, i) => {
      const y = PY + HH + i * RH, on = tg?.row?.q.id === r.q.id, col = KCOL[r.k] ?? 0xd8a83a;
      on && g.fillStyle(0xffd070, 0.13).fillRect(PX + 2, y, W - 2, RH - 1);
      g.fillStyle(0x0a0604).fillTriangle(PX + 6, y + 8, PX + 11, y + 3, PX + 16, y + 8).fillTriangle(PX + 6, y + 8, PX + 11, y + 13, PX + 16, y + 8);
      g.fillStyle(r.ok ? 0x7ac860 : col).fillTriangle(PX + 8, y + 8, PX + 11, y + 5, PX + 14, y + 8).fillTriangle(PX + 8, y + 8, PX + 11, y + 11, PX + 14, y + 8);
      const c = this.add(R.ct(h, PX + W - 8, y + 3, `${r.have}/${r.n}`, "tiny", r.ok ? "#9cff8a" : "#ffe08a", ALB.darkStyle).setOrigin(1, 0), 1);
      const t = this.add(R.ct(h, PX + 21, y + 3, r.name, "tiny", r.ok ? "#b8d8a8" : on ? "#fff0c8" : "#e0d0b0", ALB.darkStyle), 1);
      const mw = W - 21 - 14 - c.width;
      if (t.width > mw) { let s = r.name; while (s.length > 2 && t.width > mw) ((s = s.slice(0, -1)), t.setText(s + "…")); }
      // 진행 막대
      g.fillStyle(0x060404).fillRect(PX + 21, y + 15, W - 29, 4).fillStyle(0x2a2018).fillRect(PX + 22, y + 16, W - 31, 2);
      const w = Math.round((W - 31) * Math.min(1, r.have / r.n));
      w > 0 && g.fillStyle(r.ok ? 0x5aa848 : col).fillRect(PX + 22, y + 16, w, 2).fillStyle(0xffffff, 0.3).fillRect(PX + 22, y + 16, w, 1);
    });
    if (tg) {
      const y = PY + HH + list.length * RH;
      this.arrowAt = [PX + 12, y + 7];
      this.add(R.ct(h, PX + 24, y + 2, tg.label ?? "", "tiny", "#ffd890", ALB.darkStyle), 1);
      this.distAt = [PX + W - 8, y + 2];
    }
  }
  // list · track: 0.25초마다, 화살표는 매 프레임
  update(hide, getList, getTrack, cam, pos, dt) {
    if (this.dead) return;
    const vis = !hide;
    if (this.vis !== vis) { this.vis = vis; for (const o of this.objs) o.setVisible(vis); vis || (this.arrow.clear(), this.mark.clear(), this.distT.setVisible(!1)); }
    if (!vis) return;
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 0.25;
      this.list = getList();
      this.target = this.list.length ? getTrack(this.list) : null;
      const tg = this.target, sig = this.list.map((r) => `${r.q.id}:${r.name}:${r.have}/${r.n}`).join("|") + `#${tg?.row?.q.id ?? ""}:${tg?.label ?? ""}`;
      sig !== this.sig && ((this.sig = sig), this.build(this.list, tg));
    }
    const tg = this.target, A = this.arrow.clear(), M = this.mark.clear();
    if (!tg || !this.arrowAt) return void this.distT.setVisible(!1);
    const dx = tg.x - pos.x, dy = tg.y == null ? 0 : tg.y - pos.y, m = Math.max(1, Math.round(Math.hypot(dx, dy) / 16));
    const s = `${m}m`;
    this.distT.text !== s && this.distT.setText(s);
    this.distT.setOrigin(1, 0).setPosition(this.distAt[0], this.distAt[1]).setVisible(!0);
    const draw = (g, x, y, a, k, col, o) => {
      const c = Math.cos(a), n = Math.sin(a), P = (u, v) => [x + (u * c - v * n) * k, y + (u * n + v * c) * k];
      const tri = (k2, cc) => { const [a0, b0] = P(6 * k2, 0), [a1, b1] = P(-4 * k2, -5 * k2), [a2, b2] = P(-1.5 * k2, 0), [a3, b3] = P(-4 * k2, 5 * k2); g.fillStyle(cc, o).fillTriangle(a0, b0, a1, b1, a2, b2).fillTriangle(a0, b0, a2, b2, a3, b3); };
      tri(1.35, 0x1a0e06), tri(1, col);
    };
    const ang = Math.atan2(dy, dx), near = m <= 2, now = this.h.time.now;
    near ? (A.fillStyle(0x1a0e06).fillCircle(this.arrowAt[0], this.arrowAt[1], 4.5), A.fillStyle(0xffd060).fillCircle(this.arrowAt[0], this.arrowAt[1], 3)) : draw(A, this.arrowAt[0], this.arrowAt[1], ang, 1, 0xffd060, 1);
    if (tg.y == null) return;
    // 화면 안이면 목표 위 갈매기표, 밖이면 화면 가장자리 화살표
    const z = cam.zoom || 1, sx = (tg.x - cam.worldView.x) * z, sy = (tg.y - cam.worldView.y) * z, pad = 26, VW = R.ot, VH = R.xt;
    if (sx > 4 && sx < VW - 4 && sy > 8 && sy < VH - 4) {
      const bob = Math.round(Math.sin(now / 190) * 2), x = Math.round(sx), y = Math.round(sy) - 14 + bob;
      M.fillStyle(0x1a0e06, 0.9).fillTriangle(x - 7, y - 6, x + 7, y - 6, x, y + 4).fillStyle(0xffd060).fillTriangle(x - 5, y - 5, x + 5, y - 5, x, y + 2).fillStyle(0xfff4c0).fillRect(x - 4, y - 5, 8, 1);
    } else {
      const cx = VW / 2, cy = VH / 2, ux = sx - cx, uy = sy - cy, k = Math.min((VW / 2 - pad) / Math.max(1, Math.abs(ux)), (VH / 2 - pad) / Math.max(1, Math.abs(uy)));
      let ex = cx + ux * k, ey = cy + uy * k;
      // 왼쪽 위 목록 · 왼쪽 아래 상태판 · 오른쪽 아래 지도를 가리지 않게
      const bot = PY + 17 + this.list.length * 23 + 34;
      ex < PX + W + 16 && ey < bot && (ux < 0 && Math.abs(ux) * (VH / VW) > Math.abs(uy) ? (ey = bot) : (ex = PX + W + 18));
      ex < 240 && ey > VH - 92 && (ey = VH - 92);
      ex > VW - 130 && ey > VH - 130 && (ey = VH - 132);
      draw(M, ex, ey, Math.atan2(sy - ey, sx - ex), 1.15 + Math.sin(now / 200) * 0.08, 0xffd060, 0.92);
    }
  }
}
