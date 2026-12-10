// 운명 보드 (V)
import * as IT from "../items.js";
import * as ALB from "../albkit.js";
import { R } from "./base.js";
import { toggleMap, zoneOfPlayer } from "./zonesys.js";

// ── 운명 보드 (V키) ─────────────────────────────────
// 가운데 → 직업 사슬(T1~T2) → 계통마다 티어 사슬(T3~T6) → 장비 전문화 마디(0~100)
// 끌어서 움직이고 휠로 확대·축소. 마디에 올리면 정보, 누르면 그 마디로 이동.
export function toggleDestiny(scene) {
  if (scene.frDestiny) return void closeDestiny(scene);
  if (scene.frBag || (scene.run && (scene.run.player?.dead || scene.run.dying))) return;
  IT.bindDestiny(R.save.data);
  const D = (scene.frDestiny = { objs: [], z: 0.45, x: 0, y: 0, drag: null, hover: null });
  D.esc = () => closeDestiny(scene);
  scene.input.keyboard.on("keydown-ESC", D.esc);
  R.sound.play("open");
  buildDestiny(scene);
}

export function closeDestiny(scene) {
  const D = scene.frDestiny;
  if (!D) return;
  for (const o of D.objs) o.destroy();
  scene.input.keyboard.off("keydown-ESC", D.esc);
  scene.input.off("pointerdown", D.onDown);
  scene.input.off("pointermove", D.onMove);
  scene.input.off("pointerup", D.onUp);
  scene.input.off("wheel", D.onWheel);
  scene.frDestiny = null;
  scene.frDsAt = scene.time.now; // 같은 ESC로 일시정지까지 열리지 않게
  R.sound.play("click");
}

// 배치: 직업마다 같은 각도, 그 안에서 장비마다 같은 몫 → 계통 각도 = 장비 평균
function destinyLayout() {
  const web = IT.destinyWeb();
  const SEC = (Math.PI * 2) / web.length;
  const nodes = [], links = [];
  const P = (r, ang) => [Math.cos(ang) * r, Math.sin(ang) * r];
  const root = { kind: "root", x: 0, y: 0, r: 34 };
  nodes.push(root);
  const C1 = 190, L1 = 460, S1 = 720;
  web.forEach((C, ci) => {
    const cnt = C.lines.reduce((t, L) => t + L.items.length, 0);
    const slot = (SEC * 0.92) / cnt;
    let a = -Math.PI / 2 + ci * SEC - SEC * 0.46;
    const ca = -Math.PI / 2 + ci * SEC;
    const [cx, cy] = P(C1, ca);
    const cn = { kind: "class", C, x: cx, y: cy, r: 30, ang: ca };
    nodes.push(cn), links.push([root, cn]);
    for (const L of C.lines) {
      const a0 = a;
      a += slot * L.items.length;
      const la = (a0 + a) / 2;
      const [x, y] = P(L1, la);
      const ln = { kind: "line", C, L, x, y, r: 22, ang: la };
      nodes.push(ln), links.push([cn, ln]);
      L.items.forEach((id, k) => {
        const ia = a0 + slot * (k + 0.5);
        const [sx, sy] = P(S1 + (L.items.length > 2 ? (k % 2) * 64 : 0), ia);
        const n = { kind: "spec", C, L, id, x: sx, y: sy, r: 17, ang: ia };
        nodes.push(n), links.push([ln, n]);
      });
    }
  });
  return { nodes, links, R: S1 + 170 };
}

function buildDestiny(scene) {
  const D = scene.frDestiny;
  const { mkText, GAME_W: W, GAME_H: H } = R;
  const DEP = 9000;
  const add = (o, d = 0) => (o.setScrollFactor?.(0), o.setDepth?.(DEP + d), D.objs.push(o), o);
  const hex = (css) => Number("0x" + css.slice(1));
  D.labels = [];
  const L = (D.L = D.L ?? destinyLayout());
  add(scene.add.rectangle(0, 0, W, H, 0x05060c, 1).setOrigin(0).setInteractive(), 0);
  const world = add(scene.add.container(W / 2, H / 2), 1);
  const g = scene.add.graphics();
  world.add(g);
  for (let i = 0; i < 700; i++) {
    const a = i * 2.39996, r = Math.sqrt(i / 700) * L.R * 1.2;
    g.fillStyle(0x9aa8e0, 0.1 + (i % 7) * 0.035).fillCircle(Math.cos(a) * r + ((i * 37) % 23) - 11, Math.sin(a) * r + ((i * 53) % 19) - 9, (i % 4) * 0.5 + 0.6);
  }
  // 직업 구역 경계 (옅은 부채꼴 선)
  const web = IT.destinyWeb(), SEC = (Math.PI * 2) / web.length;
  web.forEach((C, ci) => {
    const b = -Math.PI / 2 + ci * SEC + SEC / 2;
    g.lineStyle(1, 0x2a3054, 0.7).lineBetween(Math.cos(b) * 110, Math.sin(b) * 110, Math.cos(b) * L.R, Math.sin(b) * L.R);
  });
  const lvCol = (lv) => hex(IT.GRADE_CSS[Math.max(1, Math.min(6, 1 + Math.floor(lv / 17)))]);
  const st = (n) => {
    if (n.kind === "root") return { on: 1, prog: 0, col: 0xffe6a0 };
    if (n.kind === "class") {
      const k = `c:${n.C.id}`, lv = IT.levelOf(k);
      return { on: 1, lv, prog: IT.progOf(k), col: lvCol(lv) };
    }
    const k = n.kind === "line" ? n.L.key : `i:${n.id}`, lv = IT.levelOf(k);
    return { on: IT.fameOf(k) > 0, lv, prog: IT.progOf(k), col: lvCol(lv) };
  };
  for (const [a, b] of L.links) {
    const lit = st(a).on && st(b).on; // 양쪽이 다 열려야 금빛 (길이 끊겨 보이지 않게)
    const w = b.kind === "class" ? 7 : b.kind === "line" ? 5 : 3;
    g.lineStyle(w + 4, 0x000000, 0.5).lineBetween(a.x, a.y, b.x, b.y);
    g.lineStyle(w, lit ? 0xd8a840 : 0x2c3048, 1).lineBetween(a.x, a.y, b.x, b.y);
    lit && g.lineStyle(w * 0.35, 0xfff0b0, 0.9).lineBetween(a.x, a.y, b.x, b.y);
  }
  const hexPts = (x, y, r) => Array.from({ length: 6 }, (_, i) => ({ x: x + Math.cos(Math.PI / 6 + (i * Math.PI) / 3) * r, y: y + Math.sin(Math.PI / 6 + (i * Math.PI) / 3) * r }));
  const label = (x, y, s, size, col, o = {}, minZ = 0, dy = 0) => {
    const t = add(mkText(scene, 0, 0, s, size, col, { stroke: "#05060c", strokeThickness: 4, ...o }), 3);
    D.labels.push({ t, x, y, minZ, dy });
    return t;
  };
  const plate = { backgroundColor: "#05060cd8", padding: { x: 3, y: 1 }, strokeThickness: 0 };
  for (const n of L.nodes) {
    const s = st(n);
    const { x, y, r } = n;
    s.on && g.fillStyle(s.col, 0.16).fillCircle(x, y, r * 1.6);
    g.fillStyle(0x000000, 0.6).fillPoints(hexPts(x, y + 3, r + 4), !0);
    g.fillStyle(s.on ? 0x2a2214 : 0x12141e, 1).fillPoints(hexPts(x, y, r + 3), !0);
    g.lineStyle(2, s.on ? 0xe8c060 : 0x3a3e58, 1).strokePoints(hexPts(x, y, r + 3), !0);
    g.fillStyle(s.on ? s.col : 0x1e2232, 1).fillPoints(hexPts(x, y, r * 0.78), !0);
    s.on && g.fillStyle(0xffffff, 0.25).fillPoints(hexPts(x, y - r * 0.15, r * 0.42), !0);
    if (s.prog > 0 && s.prog < 1) g.lineStyle(3, 0xffd060, 1).beginPath().arc(x, y, r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.prog).strokePath();
    const dark = { stroke: "#ffffff", strokeThickness: 2 };
    if (n.kind === "root") label(x, y, "운명", "body", "#140e08", { stroke: "#ffe6a0", strokeThickness: 2 }).setOrigin(0.5, 0.5);
    else {
      label(x, y, `${s.lv}`, n.kind === "class" ? "body" : "small", s.on ? "#140e08" : "#8a8ea8", s.on ? dark : {}, n.kind === "class" ? 0.3 : n.kind === "line" ? 0.45 : 0.7).setOrigin(0.5, 0.5);
      if (n.kind === "class") {
        const pa = n.ang + Math.PI / 2, px = Math.cos(pa), py = Math.sin(pa);
        label(x + px * (r + 10), y + py * (r + 10), n.C.name, "big", "#ffe6a0", plate, 0).setOrigin(px > 0.3 ? 0 : px < -0.3 ? 1 : 0.5, py > 0.3 ? 0 : py < -0.3 ? 1 : 0.5);
      } else if (n.kind === "line") label(x, y + r + 4, `${n.L.name} · ${IT.GRADE_ROMAN[IT.lineTier(n.L.key)]}`, "small", "#d8d0f0", plate, 0.6, 4).setOrigin(0.5, 0);
      else label(x, y + r + 4, IT.BASE[n.id]?.name ?? n.id, "tiny", s.on ? "#fff4d8" : "#a8acc8", plate, 1.0, 4).setOrigin(0.5, 0);
    }
  }
  const size = Math.ceil(L.R * 2.3);
  const key = "fr_destiny_rt";
  const rt = scene.add.renderTexture(0, 0, size, size).setOrigin(0.5);
  world.remove(g);
  rt.draw(g, size / 2, size / 2);
  g.destroy();
  world.addAt(rt, 0);
  D.hl = scene.add.graphics();
  world.add(D.hl);
  const ui = (x, y, s, size, col, o = {}) => add(mkText(scene, x, y, s, size, col, { stroke: "#05060c", strokeThickness: 3, ...o }), 6);
  // 알비온식 위·아래 짙은 철판 띠 (2026-11-29) — 조작 안내 글 없음
  ALB.makeArt(scene);
  add(scene.add.image(-4, -6, ALB.darkPanelKey(scene, W + 8, 38, 17)).setOrigin(0), 5);
  add(scene.add.rectangle(0, 32, W, 1, 0xd8a860, 0.6).setOrigin(0), 5);
  add(mkText(scene, 14, 9, "운명 보드", "body", "#e2bf98", ALB.darkStyle), 6);
  // 직업 레벨 요약 (위 띠 오른쪽)
  let sx0 = W - 36;
  for (const C of [...IT.destinyWeb()].reverse()) {
    const t = add(mkText(scene, sx0, 11, `${IT.levelOf(`c:${C.id}`)}`, "small", "#f4e6d0", ALB.darkStyle).setOrigin(1, 0), 6);
    const n2 = add(mkText(scene, sx0 - t.width - 4, 12, C.name, "tiny", "#a89a8a", ALB.darkStyle).setOrigin(1, 0), 6);
    sx0 -= t.width + n2.width + 16;
  }
  const cl = add(scene.add.image(W - 22, 8, "alb_close").setOrigin(0).setInteractive({ useHandCursor: !0 }), 7);
  cl.on("pointerover", () => cl.setTexture("alb_close_hov"));
  cl.on("pointerout", () => cl.setTexture("alb_close"));
  cl.on("pointerdown", () => closeDestiny(scene));
  add(scene.add.image(-4, H - 50, ALB.darkPanelKey(scene, W + 8, 56, 18)).setOrigin(0), 5);
  add(scene.add.rectangle(0, H - 51, W, 1, 0xd8a860, 0.6).setOrigin(0), 5);
  D.t1 = add(mkText(scene, 14, H - 43, "", "body", "#e2bf98", ALB.darkStyle), 6);
  D.t2 = add(mkText(scene, 14, H - 22, "", "tiny", "#c8b8a0", { ...ALB.darkStyle, wordWrap: { width: W - 28, useAdvancedWrap: !0 } }), 6);
  const fp = (f, nxt) => (nxt ? `명성 ${Math.floor(f)} / ${nxt}` : `명성 ${Math.floor(f)}`);
  const nextTier = (lv) => IT.TIER_LV.findIndex((x, t) => t >= 2 && lv < x);
  D.info = (n) => {
    if (!n || n.kind === "root") return (D.t1.setText("운명"), D.t2.setText("높은 티어 지역의 강한 적일수록 명성을 많이 준다 · 정예 x3 · 희귀 정예 x8 · 보스 x10"));
    const k = n.kind === "class" ? `c:${n.C.id}` : n.kind === "line" ? n.L.key : `i:${n.id}`;
    const lv = IT.levelOf(k), f = IT.fameOf(k), nx = lv < IT.LV_MAX ? IT.levelNeed(lv + 1) : 0;
    const fame = nx ? `명성 ${Math.floor(f)} / ${nx}` : `명성 ${Math.floor(f)}`;
    if (n.kind === "class") return (D.t1.setText(`${n.C.name} · ${lv}레벨`), D.t2.setText(`${fame} · ${n.C.desc} · 아래 계통 전부의 명성이 모인다`));
    if (n.kind === "line") {
      const t = IT.lineTier(n.L.key), nt = nextTier(lv);
      return (D.t1.setText(`${n.C.name} › ${n.L.name} · ${lv}레벨 · 티어 ${IT.GRADE_ROMAN[t]} 장착`), D.t2.setText(`${fame} · ${nt > 0 ? `${IT.TIER_LV[nt]}레벨에 티어 ${IT.GRADE_ROMAN[nt]}` : "티어 VI까지 열림"} · 계통 위력 +${(lv * 0.2).toFixed(1)}% · 장비 ${n.L.items.length}개`));
    }
    return (D.t1.setText(`${IT.BASE[n.id]?.name ?? n.id} 전문화 · ${lv}레벨`), D.t2.setText(`${fame} · 이 장비 위력 +${(lv * 0.2).toFixed(1)}% · 같은 계통 다른 장비에도 조금씩 · ${n.C.name} › ${n.L.name}`));
  };
  D.info(null);
  const apply = () => {
    const lim = L.R * D.z;
    D.x = Math.max(-lim, Math.min(lim, D.x));
    D.y = Math.max(-lim, Math.min(lim, D.y));
    world.setPosition(W / 2 + D.x, H / 2 + D.y).setScale(D.z);
    for (const l of D.labels) {
      const sx = W / 2 + D.x + l.x * D.z, sy = H / 2 + D.y + (l.y - (l.dy ?? 0)) * D.z + (l.dy ?? 0);
      const vis = D.z >= l.minZ && sx > -80 && sx < W + 80 && sy > 30 && sy < H - 50;
      l.t.setVisible(vis);
      vis && l.t.setPosition(Math.round(sx), Math.round(sy));
    }
  };
  D.apply = apply;
  apply();
  const pick = (px, py) => {
    const wx = (px - W / 2 - D.x) / D.z, wy = (py - H / 2 - D.y) / D.z;
    let best = null, bd = 1e9;
    for (const n of L.nodes) {
      const d = Math.hypot(n.x - wx, n.y - wy);
      d < n.r + 8 && d < bd && ((bd = d), (best = n));
    }
    return best;
  };
  D.tip = add(mkText(scene, 0, 0, "", "small", "#f4e6d0", { backgroundColor: "#1a1a1ef0", padding: { x: 6, y: 3 } }), 8).setVisible(!1);
  const tipName = (n) => (n.kind === "root" ? "운명" : n.kind === "class" ? `${n.C.name}  ${IT.levelOf(`c:${n.C.id}`)}레벨` : n.kind === "line" ? `${n.L.name}  ${IT.levelOf(n.L.key)}레벨 · 티어 ${IT.GRADE_ROMAN[IT.lineTier(n.L.key)]}` : `${IT.BASE[n.id]?.name ?? n.id}  ${IT.specLevel(n.id)}레벨`);
  const hover = (n, px, py) => {
    n && D.tip.setPosition(Math.min(W - D.tip.width - 4, px + 12), Math.max(36, py - 22));
    if (n === D.hover) return;
    D.hover = n;
    D.hl.clear();
    n && D.hl.lineStyle(3, 0xffffff, 0.95).strokePoints(hexPts(n.x, n.y, n.r + 6), !0);
    D.tip.setVisible(!!n);
    n && (D.tip.setText(tipName(n)), D.tip.setPosition(Math.min(W - D.tip.width - 4, px + 12), Math.max(36, py - 22)));
    D.info(n);
  };
  D.onDown = (p) => (D.drag = { x: p.x, y: p.y, ox: D.x, oy: D.y, moved: 0 });
  D.onMove = (p) => {
    if (D.drag && p.isDown) {
      D.drag.moved = Math.max(D.drag.moved, Math.hypot(p.x - D.drag.x, p.y - D.drag.y));
      D.tip.setVisible(!1);
      D.x = D.drag.ox + (p.x - D.drag.x);
      D.y = D.drag.oy + (p.y - D.drag.y);
      apply();
    } else if (p.y > 34 && p.y < H - 52) hover(pick(p.x, p.y), p.x, p.y);
    else hover(null);
  };
  D.onUp = (p) => {
    const dr = D.drag;
    D.drag = null;
    if (!dr || dr.moved > 5) return;
    const n = pick(p.x, p.y);
    if (!n) return;
    R.sound.play("click");
    const o = { x: D.x, y: D.y };
    scene.tweens.add({ targets: o, x: -n.x * D.z, y: -n.y * D.z, duration: 260, ease: "Cubic.easeOut", onUpdate: () => ((D.x = o.x), (D.y = o.y), apply()) });
  };
  D.onWheel = (p, _o, _dx, dy) => {
    const z0 = D.z, z1 = Math.max(0.14, Math.min(2.2, z0 * (dy > 0 ? 0.88 : 1.14)));
    const cx = p.x - W / 2, cy = p.y - H / 2;
    D.x = cx - ((cx - D.x) * z1) / z0;
    D.y = cy - ((cy - D.y) * z1) / z0;
    D.z = z1;
    apply();
  };
  scene.input.on("pointerdown", D.onDown);
  scene.input.on("pointermove", D.onMove);
  scene.input.on("pointerup", D.onUp);
  scene.input.on("wheel", D.onWheel);
}

// 일시정지 메뉴에서 쓰는 것 (2026-11-28)
export const toggleMapHud = (hud) => toggleMap(hud);

export const zoneNameOf = (sc) => zoneOfPlayer(sc)?.name ?? null;
