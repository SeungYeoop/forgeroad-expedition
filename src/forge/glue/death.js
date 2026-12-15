// 알비온식 사망 화면
import * as IT from "../items.js";
import { R } from "./base.js";
import { itemIcon } from "./icons.js";
import { mkItem } from "./shops.js";

// ── 알비온식 사망 화면 (2026-11-28 · 탐험 일지 대신) ─────────
//   맞을 때마다 피해 출처를 기록해 두고(최근 15초), 쓰러지면: 쓰러뜨린 상대 · 받은 피해 내역 · 잃은 것 · 거점에서 다시 일어나기
const DMG_WIN = 15000;

const EL_SRC = { fire: "불길", poison: "독", ice: "냉기", lightning: "번개", water: "물", phys: "함정", dark: "어둠", holy: "빛" };

export function noteHurt(sc, S, dmg) {
  if (!sc?.time) return;
  const a = S?.attacker, now = sc.time.now;
  const name = a?.def?.name ?? (S?.boss ? "보스" : EL_SRC[S?.element] ?? "알 수 없는 것");
  const log = (sc.frDmgLog ??= []);
  log.push({ t: now, name, dmg, el: S?.element ?? "phys", tex: a?.sprite?.texture?.key ?? null, elite: !!a?.isElite });
  while (log.length && now - log[0].t > DMG_WIN) log.shift();
}

export function deathSummary(sc) {
  const log = sc.frDmgLog ?? [], now = sc.time?.now ?? 0;
  const recent = log.filter((e) => now - e.t <= DMG_WIN);
  const by = new Map();
  for (const e of recent) {
    const g = by.get(e.name) ?? { name: e.name, dmg: 0, hits: 0, tex: e.tex, el: e.el, elite: e.elite };
    g.dmg += e.dmg;
    g.hits++;
    e.tex && (g.tex = e.tex);
    by.set(e.name, g);
  }
  const rows = [...by.values()].sort((a, b) => b.dmg - a.dmg);
  const last = sc.frDeathCause ? { name: sc.frDeathCause.name, tex: null } : recent[recent.length - 1] ?? null;
  const top = rows.slice(0, 6).map((r) => r.name);
  const hits = recent.map((e) => ({ t: Math.max(-DMG_WIN, e.t - now), dmg: e.dmg, src: Math.max(0, top.indexOf(e.name)) }));
  return { rows: rows.slice(0, 6), hits, total: rows.reduce((s, r) => s + r.dmg, 0), killer: last ? { name: last.name, tex: last.tex, elite: !!last.elite } : null };
}

export function deathScreen(scene, T) {
  const D = T?.frDeath;
  if (!D || T.abandoned) return !1;
  const { mkText, mkButton, GAME_W: W, GAME_H: H } = R;
  scene.frPicked = !0; // 잃은 것은 이 화면에서 보여 준다
  const A = (o) => o;
  // 바탕: 어두운 잿빛 + 붉은 가장자리
  A(scene.add.rectangle(0, 0, W, H, 0x0a0809, 1).setOrigin(0));
  const vg = scene.add.graphics();
  for (let i = 0; i < 18; i++) {
    const a = 0.05 * (1 - i / 18);
    vg.fillStyle(0x6a0a0a, a).fillRect(0, i * 5, W, 5).fillRect(0, H - (i + 1) * 5, W, 5).fillRect(i * 6, 0, 6, H).fillRect(W - (i + 1) * 6, 0, 6, H);
  }
  for (let i = 0; i < 40; i++) scene.add.rectangle(Math.random() * W, Math.random() * H, 1, 1, 0xb0a090, 0.15 + Math.random() * 0.2);
  // 제목 "쓰러졌다"는 띄우지 않는다 (2026-11-29) — 어디서 · 누구에게만
  mkText(scene, W / 2, 22, `${T.frZoneName ?? "어딘가"}  ·  ${D.killer ? `${D.killer.name}에게` : "알 수 없는 이유로"}`, "small", "#c8b8a8", { stroke: "#0a0606", strokeThickness: 3 }).setOrigin(0.5, 0);
  // 패널 틀
  const panel = (x, y, w, h, title) => {
    const g = scene.add.graphics();
    g.fillStyle(0x16100c, 0.92).fillRect(x, y, w, h);
    g.lineStyle(2, 0x6a4a28, 1).strokeRect(x, y, w, h);
    g.lineStyle(1, 0x2a1a10, 1).strokeRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle(0x6a4a28, 1).fillRect(x + 10, y + 20, w - 20, 1);
    mkText(scene, x + 10, y + 6, title, "tiny", "#e8c890", { stroke: "#0a0604", strokeThickness: 2 });
  };
  // 왼쪽: 쓰러뜨린 상대
  const KX = 36, KY = 46, KW = 196, KH = 226;
  panel(KX, KY, KW, KH, "쓰러뜨린 상대");
  const k = D.killer;
  if (k?.tex && scene.textures.exists(k.tex)) {
    const glow = scene.add.image(KX + KW / 2, KY + 116, "vx_glow").setTint(0xa02020).setBlendMode(R.Phaser.BlendModes.ADD).setScale(2.6).setAlpha(0.45);
    void glow;
    const im = scene.add.image(KX + KW / 2, KY + 168, k.tex, 0).setOrigin(0.5, 1);
    im.setScale(Math.min(3, 110 / Math.max(im.height, 1), 150 / Math.max(im.width, 1)));
  } else mkText(scene, KX + KW / 2, KY + 104, k?.name === "익사" ? "물속에서 숨이 막혔다" : "…", "body", "#8a7a6a").setOrigin(0.5);
  mkText(scene, KX + KW / 2, KY + 178, k?.name ?? "알 수 없음", "big", k?.elite ? "#ffb060" : "#f0e0c8", { stroke: "#0a0604", strokeThickness: 4 }).setOrigin(0.5, 0);
  k?.elite && mkText(scene, KX + KW / 2, KY + 200, "정예", "tiny", "#ffb060").setOrigin(0.5, 0);
  // 오른쪽: 받은 피해 (마지막 15초)
  const PX = 248, PY = 46, PW = 356, PH = 226;
  const SRC_COL = [0xc83a2a, 0x9a5a3a, 0xc8903a, 0x8a6aa8, 0x5a8a6a, 0x8a8478];
  panel(PX, PY, PW, PH, `받은 피해 · 마지막 15초 · 합계 ${Math.round(D.total).toLocaleString()}`);
  const max = Math.max(1, ...D.rows.map((r) => r.dmg));
  D.rows.forEach((r, i) => {
    const y = PY + 30 + i * 24;
    const pct = D.total ? Math.round((r.dmg / D.total) * 100) : 0;
    mkText(scene, PX + 12, y, r.name, "small", r.elite ? "#ffb060" : "#e8dcc8");
    mkText(scene, PX + PW - 12, y, `${Math.round(r.dmg).toLocaleString()}  ·  ${pct}%`, "tiny", "#c8b8a8").setOrigin(1, 0);
    scene.add.rectangle(PX + 12, y + 15, PW - 24, 5, 0x2a1a14).setOrigin(0);
    const bar = scene.add.rectangle(PX + 12, y + 15, 1, 5, SRC_COL[i]).setOrigin(0);
    scene.tweens.add({ targets: bar, width: Math.max(2, ((PW - 24) * r.dmg) / max), duration: 500, delay: 200 + i * 80 });
  });
  D.rows.length || mkText(scene, PX + PW / 2, PY + 90, "기록된 피해가 없다", "small", "#8a7a6a").setOrigin(0.5);
  // 타임라인: 마지막 15초 동안 언제 · 얼마나 맞았나 (막대 색 = 위 줄의 상대)
  const hits = D.hits ?? [];
  if (hits.length) {
    const cx0 = PX + 12, cw = PW - 24, cy1 = PY + PH - 22, cy0 = PY + 30 + Math.max(1, D.rows.length) * 24 + 14, ch = cy1 - cy0;
    scene.add.rectangle(PX + 10, cy0 - 8, PW - 20, 1, 0x6a4a28).setOrigin(0);
    for (let s = 0; s <= 15; s += 5) scene.add.rectangle(cx0 + (cw * s) / 15, cy0, 1, ch, 0x2a1a14).setOrigin(0);
    scene.add.rectangle(cx0, cy1, cw, 1, 0x5a3a20).setOrigin(0);
    mkText(scene, cx0, cy1 + 4, "15초 전", "tiny", "#8a7a6a");
    mkText(scene, cx0 + cw, cy1 + 4, "쓰러짐", "tiny", "#c8a888").setOrigin(1, 0);
    const hmax = Math.max(1, ...hits.map((h) => h.dmg));
    hits.forEach((h, i) => {
      const x = Math.round(cx0 + cw * (1 + h.t / 15000)) - 1, hh = Math.max(3, Math.round(((ch - 6) * h.dmg) / hmax));
      const b = scene.add.rectangle(x, cy1, 3, hh, SRC_COL[h.src] ?? SRC_COL[5]).setOrigin(0, 1).setScale(1, 0);
      scene.tweens.add({ targets: b, scaleY: 1, duration: 260, delay: 500 + i * 25 });
    });
  }
  // 아래: 잃은 것
  const lost = (T.frLoot?.items ?? []).slice(0, 14);
  mkText(scene, 36, 284, lost.length ? `잃은 것 ${T.frLoot.items.length}개` : "잃은 것 없음", "small", "#e8c890");
  lost.forEach((o, i) => {
    const x = 52 + i * 30, y = 318;
    scene.add.rectangle(x, y, 26, 26, 0x1a1210).setStrokeStyle(1, 0x5a3a20);
    try {
      const it = mkItem(o.key) ?? o.item;
      it && scene.add.image(x, y, itemIcon(scene, it)).setScale(0.95).setAlpha(0.75);
      it && scene.add.line(0, 0, x - 11, y - 11, x + 11, y + 11, 0xc83a2a, 0.8).setOrigin(0);
    } catch {}
  });
  const go = () => scene.leaving || scene.leave();
  const b = mkButton(scene, W - 196, 292, 170, 30, "거점에서 다시 일어나기", go, { style: "green" });
  void b;
  scene.input.keyboard.once("keydown-ENTER", go);
  scene.input.keyboard.once("keydown-SPACE", go);
  return !0;
}

// 결과 화면: 가져온 것 / 잃은 것
export function resultPick(scene, result, done) {
  const L = result?.frLoot;
  if (!L) return !1;
  const matN = Object.values(L.mats).reduce((s, n) => s + n, 0);
  if (!L.items.length && !matN && !L.stones && L.safe) return !1;
  scene.frPicking = !0;
  const { mkText, mkPanel, mkButton, INK, GAME_W, GAME_H } = R;
  const objs = [];
  const add = (o) => (objs.push(o), o);
  const W = 520, H = 270, X = (GAME_W - W) / 2, Y = (GAME_H - H) / 2;
  const finish = () => {
    for (const o of objs) o.destroy();
    scene.frPicking = !1;
    done();
  };
  add(scene.add.rectangle(-480, -320, GAME_W + 960, GAME_H + 640, 0x05040a, 0.8).setOrigin(0).setDepth(200).setInteractive());
  add(mkPanel(scene, X, Y, W, H, "ui_panel_gold").setDepth(201));
  add(mkText(scene, X + 18, Y + 10, L.safe ? "무사히 가져온 것" : "쓰러진 자리에 남은 것", "big", L.safe ? INK.text : "#c83a2a").setDepth(202));
  add(mkText(scene, X + W - 18, Y + 14, L.safe ? "모두 창고에 넣었다" : "이번 탐험에 들고 간 것은 모두 잃었다", "tiny", INK.textDim).setOrigin(1, 0).setDepth(202));
  add(scene.add.rectangle(X + 14, Y + 32, W - 28, 1, 0x7a5434).setOrigin(0).setDepth(202));
  add(scene.add.nineslice(X + 14, Y + 40, "ui_parch_dark", void 0, W - 28, 150, 6, 6, 6, 6).setOrigin(0).setDepth(202));
  const list = L.items.slice(0, 27);
  list.forEach((x, i) => {
    const bx = X + 24 + (i % 9) * 54, by = Y + 48 + Math.floor(i / 9) * 46;
    const it = { ...x.item, uid: `sv_${x.key.replace(/[^\w]/g, "_")}` };
    add(scene.add.nineslice(bx, by, "ui_inner", void 0, 42, 42, 4, 4, 4, 4).setOrigin(0).setDepth(203));
    const ic = add(scene.add.image(bx + 21, by + 20, itemIcon(scene, it)).setDepth(204).setScale(1.5));
    L.safe || ic.setTint(0x806060);
    const g = IT.gradeOf(it);
    g > 1 && add(mkText(scene, bx + 38, by + 28, IT.GRADE_ROMAN[g], "tiny", IT.GRADE_CSS[g], { stroke: "#140e18", strokeThickness: 2 }).setOrigin(1, 0).setDepth(205));
    x.sold && add(mkText(scene, bx + 21, by + 2, "판매", "tiny", "#ffe08a", { stroke: "#140e18", strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(205));
  });
  list.length || add(mkText(scene, X + W / 2, Y + 104, L.safe ? "장비 말고는 가져온 것이 없다" : "잃은 장비 없음 (기본 장비뿐)", "small", INK.textDim).setOrigin(0.5, 0).setDepth(203));
  let my = Y + 198;
  const ms = IT.MAT_LIST.filter((m) => L.mats[m.id]).map((m) => `${m.name} ×${L.mats[m.id]}`).join("  ·  ");
  const extra = [];
  L.stones && extra.push(`융합석 +${L.stones}`);
  L.runeGold && extra.push(`각인 판매 +${L.runeGold}G`);
  L.newShop.length && extra.push(`상점에 새 물건 ${L.newShop.length}종`);
  L.safe || extra.push("벌어 둔 골드도 모두 잃었다");
  extra.length && add(mkText(scene, X + 20, my, extra.join("  ·  "), "tiny", L.safe ? INK.gold : "#ff8a7a").setDepth(203));
  const b1 = mkButton(scene, X + W - 112, Y + H - 36, 96, 24, "확인", finish, { style: "green", depth: 205 });
  objs.push(...b1.container);
  return !0;
}
