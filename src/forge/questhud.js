// 왼쪽 위 의뢰 목록 (2026-12-01): 맡은 의뢰 · 진행도 · 가장 가까운 목표까지의 방향과 거리
//   탐험(Hud 장면)과 거점 · 길드 홀(Hub 장면)이 같이 쓴다. 글은 바뀔 때만 다시 만든다
import * as GU from "./guild.js";
import * as LT from "./loot.js";
import * as ZN from "./zones.js";
import { ANC_RAW, VIEW } from "./view.js";
import * as QA from "./questart.js";
import { preloadRegion, ensure } from "./foes/core.js";
import * as KEYS from "./keys.js";
import * as GO from "./goals.js";
import { facPath } from "./hub4.js";

const PX = 7, PY = 5;
const KCOL = { hunt: 0xd04a2c, deliver: 0xd8a83a, retrieve: 0x9ad0a0, survey: 0x8ab8f0, bounty: 0xe04a3a, outlaw: 0xb04a6a, urgent: 0xff7a30 };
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
const homeOf = (row) => (row.k === "deliver" || row.k === "hunt" ? GU.monster(row.q.mid)?.zid ?? row.q.zid : row.q.zid);
// 탐험 중 목표: 같은 구역의 가장 가까운 것 → 가장 적은 구역을 지나는 것 → 다 했으면 거점
export function trackRun(sc, list, goal) {
  if (!list.length) {
    const z = K.zoneOf(sc);
    if (!goal?.at || !z || z.duel || z.id === ZN.HUB_ID) return null;
    const rt = route(z, ZN.HUB_ID), p = rt && K.exitPos(sc.world, z, rt.at);
    if (!p || p.row <= 0) return null;
    const x = sc.world.lx(p.tile) + 8, y = (p.py > 0 ? p.py : p.row * 16) - 24;
    return { x, y, d: Math.hypot(x - sc.player.cx, y - sc.player.body.y), row: GOAL_ROW, label: "거점" };
  }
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
export function trackHub(sc, list, goal) {
  const F = (id) => (sc.hubFloor ? facPath(sc.facilities, sc.hubFloor, id) : sc.facilities?.find((f) => f.id === id)), p = sc.player, mk = (f, row, label) => f && { x: f.x, y: null, d: Math.abs(f.x - p.x), row, label };
  if (!list.length) {
    if (!goal?.at) return null;
    if (GO.HUB_SPOT[goal.at]) return F("hallExit") ? mk(F("hallExit"), GOAL_ROW, "거점") : mk(F(goal.at), GOAL_ROW, GO.HUB_SPOT[goal.at]);
  return F("hallExit") ? mk(F(GO.HALL_SPOT[goal.at]), GOAL_ROW, GO.SPOT_NAME[goal.at]) : mk(F("guild"), GOAL_ROW, "모험가 길드");
  }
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

// ── 그리기 (2026-12-01 3판): 옅은 그늘 위 글과 그림만. 머리를 누르거나 J로 접고 편다 (접힘은 이 브라우저에 남는다) ──
const FK = "fr_questfold";
const GROW = 14; // 맨 위 목표 줄 높이
const GOAL_ROW = { goal: 1, q: { id: "goal" } }; // 목표 줄을 따라가는 표시 (의뢰 줄 대신)
const DUE = (q) => q.due != null && q.due <= 1 && !GU.isReady(q);
export class QuestHud {
  constructor(h, depth = 20) {
    (this.h = h), (this.D = depth), (this.sig = ""), (this.t = 0), (this.target = null), (this.list = []), (this.was = {}), (this.dead = 0), (this.want = {});
    let fold = 0;
    try { fold = localStorage.getItem(FK) === "1" ? 1 : 0; } catch {}
    this.fold = fold;
    const put = (o, d) => o.setScrollFactor(0).setDepth(depth + d).setVisible(!1);
    this.body = put(h.add.container(PX, PY + QA.HEAD + 4), 0);
    this.body.scaleY = fold ? 0 : 1;
    this.head = put(h.add.image(PX, PY + QA.HEAD - 3, QA.ruleKey(h)).setOrigin(0), 1);
    this.headShade = put(h.add.image(0, 0, QA.shadeKey(h, 26)).setOrigin(0), -0.1);
    this.title = put(R.mkText(h, PX + 1, PY, "의뢰", "small", "#f0d8a0", { stroke: "#140b06", strokeThickness: 3 }), 2);
    this.count = put(R.mkText(h, PX + 28, PY + 1, "", "tiny", "#c8b088", { stroke: "#140b06", strokeThickness: 2 }), 2);
    this.btn = put(h.add.image(PX + QA.QW - 8, PY + 7, QA.foldKey(h, !fold, 0)), 2);
    this.hit = put(h.add.zone(PX, PY, QA.QW, QA.HEAD).setOrigin(0).setInteractive({ useHandCursor: !0 }), 3);
    this.hit.on("pointerover", () => ((this.hov = 1), this.btn.setTexture(QA.foldKey(h, !this.fold, 1))));
    this.hit.on("pointerout", () => ((this.hov = 0), this.btn.setTexture(QA.foldKey(h, !this.fold, 0))));
    this.hit.on("pointerdown", () => this.toggle());
    this.onKey = () => !this.dead && this.vis && this.toggle();
    KEYS.onPress(h, "quest", this.onKey);
    (this.arrow = h.add.graphics().setScrollFactor(0).setDepth(depth + 4)), (this.mark = h.add.graphics().setScrollFactor(0).setDepth(depth - 1));
    // 화면 끝 붙이기(view.js): 줄 표시는 목록과 같이 왼쪽 위 끝 · 목표 표시는 넓어진 화면 전체 좌표(칸 0 = 옮김 없음)로 그린다
    this.arrow.__anc = 0;
    this.mark.__anc = ANC_RAW;
    this.distT = put(R.mkText(h, 0, 0, "", "tiny", "#ffe08a", { stroke: "#140e18", strokeThickness: 2 }), 4);
    h.events.once("shutdown", () => (this.dead = 1));
  }
  toggle() {
    if (!this.list.length && !this.goal) return;
    this.fold = this.fold ? 0 : 1;
    try { localStorage.setItem(FK, this.fold ? "1" : "0"); } catch {}
    R.sound.play(this.fold ? "close" : "open", 0.6);
    this.btn.setTexture(QA.foldKey(this.h, !this.fold, this.hov));
    this.h.tweens.killTweensOf(this.body);
    this.h.tweens.add({ targets: this.body, scaleY: this.fold ? 0 : 1, duration: this.fold ? 130 : 210, ease: this.fold ? "Cubic.easeIn" : "Back.easeOut" });
  }
  // 이 자리를 눌러도 공격하지 않는다
  over(p) {
    return !!this.vis && p.x >= PX && p.x < PX + QA.QW && p.y >= PY && p.y < PY + QA.HEAD;
  }
  build(list, tg, goal) {
    const h = this.h, B = this.body, W = QA.QW, gtrk = !!tg?.row?.goal;
    const qH = list.length * QA.ROW + (tg && !gtrk ? QA.TROW : 0);
    this.bodyH = GROW + qH;
    h.tweens.killTweensOf(B.list);
    B.removeAll(!0);
    this.trackRow = -1;
    const ok = list.filter((r) => r.ok).length;
    this.count.setText(list.length ? `${ok}/${list.length}` : "").setColor(ok ? "#a8f090" : "#c8b088");
    const add = (o) => (B.add(o), o), T = (x, y, s, col) => add(R.mkText(h, x, y, s, "tiny", col, { stroke: "#140b06", strokeThickness: 2 }));
    const cut = (t, s, mw) => { while (s.length > 2 && t.width > mw) ((s = s.slice(0, -1)), t.setText(s + "…")); };
    const H = this.bodyH + 12;
    add(h.add.image(-PX, -2, QA.shadeKey(h, H)).setOrigin(0));
    // 맨 위: 다음 목표 한 줄 (마름모 + 글 · 따라가는 중이면 마름모 자리에 화살표와 거리)
    if (goal) {
      gtrk || add(h.add.image(4, 6, QA.goalKey(h)));
      const gt = T(11, 1, goal.text, "#ffcf70");
      cut(gt, goal.text, W - 11 - (gtrk ? 30 : 2));
      if (this.goalSig != null && this.goalSig !== goal.id + goal.text) {
        const g = add(h.add.image(W * 0.5, 6, "vx_glow").setTint(0xffd070).setBlendMode(R.Phaser.BlendModes.ADD).setDisplaySize(W, 22).setAlpha(0.7));
        h.tweens.add({ targets: g, alpha: 0, duration: 900, ease: "Cubic.easeOut" });
      }
      this.goalSig = goal.id + goal.text;
      gtrk && (this.trackRow = 4);
    }
    let y = GROW;
    list.forEach((r) => {
      const { q } = r, on = tg?.row?.q.id === q.id, col = KCOL[r.k] ?? 0xd8a83a, X = QA.IW + 6;
      add(h.add.image(0, y, QA.picKey(h, r)).setOrigin(0).setAlpha(r.ok ? 0.75 : 1));
      r.ok && add(h.add.image(QA.IW - 2, y + 18, QA.doneKey(h)));
      const c = T(W, y + 3, `${r.have}/${r.n}`, r.ok ? "#a8f090" : DUE(q) ? "#ff9a7a" : "#ffe6a8").setOrigin(1, 0);
      const nm = T(X, y + 3, r.name, r.ok ? "#b8dca6" : on ? "#fff4d8" : "#dccaa8");
      cut(nm, r.name, W - X - c.width - 5);
      add(h.add.image(X, y + 16, QA.barKey(h, W - X, Math.min(1, r.have / r.n), r.ok ? 0x5ab046 : col)).setOrigin(0));
      // 진행이 늘면 그 줄만 잠깐 밝아진다
      if (this.was[q.id] != null && r.have > this.was[q.id]) {
        const g = add(h.add.image(W * 0.55, y + 11, "vx_glow").setTint(r.ok ? 0x9cff8a : 0xffd070).setBlendMode(R.Phaser.BlendModes.ADD).setDisplaySize(W, 34).setAlpha(0.6));
        h.tweens.add({ targets: g, alpha: 0, duration: 600, ease: "Cubic.easeOut" });
      }
      y += QA.ROW;
      if (on && !gtrk) {
        this.trackRow = y;
        const t = T(X + 12, y - 3, tg.label ?? "", "#ffcf70");
        cut(t, tg.label ?? "", W - X - 12 - 34);
        y += QA.TROW;
      }
    });
    this.was = Object.fromEntries(list.map((r) => [r.q.id, r.have]));
  }
  // 몬스터 그림이 아직이면 불러 둔다 (다 되면 다시 그린다)
  need(list) {
    const ids = list.filter((r) => !QA.picReady(this.h, r) && !this.want[r.q.mid]).map((r) => r.q.mid);
    if (!ids.length) return;
    ids.forEach((id) => { this.want[id] = 1; /^hm_/.test(id) && ensure(this.h, id); });
    const rest = ids.filter((id) => !/^hm_/.test(id));
    rest.length && preloadRegion(this.h, -1, [...new Set(rest)]);
  }
  // 목록과 목표는 0.25초마다, 화살표는 매 프레임
  update(hide, getList, getTrack, cam, pos, dt) {
    if (this.dead) return;
    // 시험장(테스트 모드)에서는 의뢰 창을 숨긴다
    hide = hide || (typeof window !== "undefined" && !!window.__testMode);
    this.t -= dt;
    if (!hide && this.t <= 0) {
      this.t = 0.25;
      this.list = getList();
      this.need(this.list);
      this.goal = GO.nextGoal(K.sd());
      this.target = getTrack(this.list, this.goal);
      const tg = this.target, gl = this.goal, sig = this.list.map((r) => `${r.q.id}:${r.name}:${r.have}/${r.n}:${r.q.due}:${QA.picReady(this.h, r) ? 1 : 0}`).join("|") + `#${tg?.row?.q.id ?? ""}:${tg?.label ?? ""}#${gl?.id}:${gl?.text}`;
      sig !== this.sig && ((this.sig = sig), this.build(this.list, tg, gl));
    }
    const vis = !hide && (this.list.length > 0 || !!this.goal);
    if (this.vis !== vis) {
      this.vis = vis;
      for (const o of [this.body, this.head, this.headShade, this.title, this.count, this.btn, this.hit]) o.setVisible(vis);
    }
    const tg = this.target, A = this.arrow.clear(), M = this.mark.clear();
    if (!vis || !tg || this.trackRow < 0) return void this.distT.setVisible(!1);
    const dx = tg.x - pos.x, dy = tg.y == null ? 0 : tg.y - pos.y, m = Math.max(1, Math.round(Math.hypot(dx, dy) / 16));
    const s = `${m}m`;
    this.distT.text !== s && this.distT.setText(s);
    // 펴져 있으면 그 줄에, 접혀 있으면 머리판에
    const open = this.body.scaleY > 0.9, ry = PY + QA.HEAD + 4 + this.trackRow;
    const gtrk = !!tg.row?.goal, ax = open ? PX + (gtrk ? 4 : QA.IW + 11) : PX + 66, ay = open ? ry + (gtrk ? 2 : 3) : PY + 7, moving = !open && this.body.scaleY > 0.02;
    this.distT.setOrigin(open ? 1 : 0, 0).setPosition(open ? PX + QA.QW : PX + 75, open ? ry - (gtrk ? 3 : 3) : PY + 2).setVisible(!moving);
    const draw = (g, x, y, a, k, col, o) => {
      const c = Math.cos(a), n = Math.sin(a), P = (u, v) => [x + (u * c - v * n) * k, y + (u * n + v * c) * k];
      const tri = (k2, cc) => { const [a0, b0] = P(6 * k2, 0), [a1, b1] = P(-4 * k2, -5 * k2), [a2, b2] = P(-1.5 * k2, 0), [a3, b3] = P(-4 * k2, 5 * k2); g.fillStyle(cc, o).fillTriangle(a0, b0, a1, b1, a2, b2).fillTriangle(a0, b0, a2, b2, a3, b3); };
      tri(1.35, 0x1a0e06), tri(1, col);
    };
    const now = this.h.time.now;
    moving || (m <= 2 ? (A.fillStyle(0x1a0e06).fillCircle(ax, ay, 4.5), A.fillStyle(0xffd060).fillCircle(ax, ay, 3)) : draw(A, ax, ay, Math.atan2(dy, dx), 0.75, 0xffd060, 1));
    if (tg.y == null) return;
    // 화면 안이면 목표 위 갈매기표, 밖이면 화면 가장자리 화살표
    const z = cam.zoom || 1, sx = (tg.x - cam.worldView.x) * z, sy = (tg.y - cam.worldView.y) * z, pad = 26, VW = VIEW.w, VH = VIEW.h;
    if (sx > 4 && sx < VW - 4 && sy > 8 && sy < VH - 4) {
      const bob = Math.round(Math.sin(now / 190) * 2), x = Math.round(sx), y = Math.round(sy) - 14 + bob;
      M.fillStyle(0x1a0e06, 0.9).fillTriangle(x - 7, y - 6, x + 7, y - 6, x, y + 4).fillStyle(0xffd060).fillTriangle(x - 5, y - 5, x + 5, y - 5, x, y + 2).fillStyle(0xfff4c0).fillRect(x - 4, y - 5, 8, 1);
    } else {
      const cx = VW / 2, cy = VH / 2, ux = sx - cx, uy = sy - cy, k = Math.min((VW / 2 - pad) / Math.max(1, Math.abs(ux)), (VH / 2 - pad) / Math.max(1, Math.abs(uy)));
      let ex = cx + ux * k, ey = cy + uy * k;
      // 왼쪽 위 목록 · 왼쪽 아래 상태판 · 오른쪽 아래 지도를 가리지 않게
      const bot = PY + QA.HEAD + (this.fold ? 0 : this.bodyH ?? 0) + 22;
      ex < PX + QA.QW + 16 && ey < bot && (ux < 0 && Math.abs(ux) * (VH / VW) > Math.abs(uy) ? (ey = bot) : (ex = PX + QA.QW + 18));
      ex < 240 && ey > VH - 92 && (ey = VH - 92);
      ex > VW - 130 && ey > VH - 130 && (ey = VH - 132);
      draw(M, ex, ey, Math.atan2(sy - ey, sx - ex), 1.15 + Math.sin(now / 200) * 0.08, 0xffd060, 0.92);
    }
  }
}
