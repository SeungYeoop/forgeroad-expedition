// 제작 창 (3단계 3-2 · 3-3, 2026-12-11): 정제소 다섯 · 약방 · 부엌 화덕 + 대장간 · 갑옷 공방의 "만들기" — 상점과 같은 알비온식 틀(screens.js 부품)
//   왼쪽 = 만들 것 목록(고른 티어 그림), 오른쪽 = 결과 · 티어 고르기 · 재료(가방 + 창고) · 수수료 · 개수 · 만들기(망치질 · 끓이기 시간)
import * as GD from "./goods.js";
import { touchScroll } from "./touch.js";
import { bindList, makeScroller } from "./smoothscroll.js";
import { designPt } from "./view.js";
import * as LT from "./loot.js";
import * as BAL from "./balance.js";
import * as ALB from "./albkit.js";
import { countLid, takeLid, giveLid, giveKey, maxTimes } from "./glue/craftinv.js";

export const CRAFT_NPC = { smelt: "npc_smith", mason: "npc_trainer", lumber: "npc_quarter", tan: "npc_barkeep", loom: "npc_clerk", apoth: "npc_apprais", kitchen: "npc_barkeep", forge: "npc_smith", armory: "npc_armorer" };
const SAY = {
  smelt: ["광석을 녹여 주괴로 뽑아 주지. 높은 티어는 아래 티어 주괴가 하나 들어가네.", "불이 잘 들었군. 좋은 주괴야."],
  mason: ["돌은 결대로 쪼개야 하네. 가져온 돌을 보여 주게.", "반듯하게 다듬었네."],
  lumber: ["통나무를 켜서 판자로 만들어 주지.", "결이 곱게 나왔군."],
  tan: ["날가죽은 오래 두면 썩네. 어서 무두질하세.", "부드럽게 잘 먹었어."],
  loom: ["섬유를 자아 천을 짜 주지요.", "촘촘하게 짜였네요."],
  apoth: ["약초만 넉넉하면 무엇이든 달여 드리지요.", "잘 우러났어요. 흔들지 말고 드세요."],
  kitchen: ["배고프면 칼도 못 드는 법이지. 뭘 해 줄까?", "따끈할 때 먹게."],
  forge: ["재료만 있으면 직접 벼려 주지. 티어는 재료가 정하네.", "잘 두드려졌어. 날이 살아 있군."],
  armory: ["가죽이든 쇠든 재료를 가져오면 몸에 맞게 지어 주지.", "꼭 맞을 걸세."],
};
// 만드는 동안 나는 소리 (세 번)
const WORK_SND = { smelt: "block", mason: "breakHit", lumber: "thud", tan: "splat", loom: "click", apoth: "blub", kitchen: "blub", forge: "block", armory: "block" };

export function makeCraftUI(R, D, K) {
  const { Panel, save: SAVE, sound, fmtNum } = R;
  const { IT, sd, STARTER, kindOf, BAG_MAX = 50 } = D;
  const { A, win, aslot, abtn, colHead, vline, rowBg, inset, grooveP, at, bold, shopTabs, swapPanel } = K;
  const gkey = (id, g) => (g > 1 ? `${id}@${g}` : id);

  // 시설에서 만드는 것: { key, name(t), icon(t) 아이템, rec(t), have(t) }
  function entries(st) {
    const out = GD.stationList(st).map((e) => ({ key: e.key, name: (t) => LT.LOOT[e.lid(t)].name, item: (t) => LT.makeLoot(e.lid(t), 1), rec: e.rec, have: (t) => countLid(e.lid(t)) }));
    const kind = st === "forge" ? "weapon" : st === "armory" ? "armor" : null;
    if (kind) {
      const base = STARTER[kind].map((x) => x[0]), ids = [...base, ...(sd().shop ?? []).filter((x) => kindOf(x.key) === kind && !base.includes(x.key)).map((x) => x.key)].filter((id) => IT.BASE[id]);
      const own = (id, t) => [...(sd().bag ?? []), ...(sd().owned ?? [])].filter((k) => k === gkey(id, t)).length;
      const gear = ids.map((id) => ({ key: "gear:" + id, gear: id, name: () => IT.BASE[id].name, item: (t) => IT.makeBase(id, t), rec: (t) => GD.gearRecipe(id, t, kind === "weapon" ? GD.weaponNeed(IT.weaponArch(id)[0]) : GD.armorNeed(IT.BASE[id].cls)), have: (t) => own(id, t) }));
      st === "forge" ? out.splice(GD.TOOL_IDS.length, 0, ...gear) : out.push(...gear);
    }
    // 정제 시설(제련 · 석공 · 제재 · 무두질 · 베틀)은 만드는 것이 하나뿐 → 티어 I~IX를 줄로 펼친다 (티어마다 이름이 다른 정제품)
    if (out.length === 1 && out[0].key.startsWith("ref:")) {
      const e = out[0];
      return Array.from({ length: BAL.TIER_MAX }, (_, i) => ({ ...e, key: e.key, fixT: i + 1 }));
    }
    return out;
  }

  // 몸통 그리기 (Craft 창 · 상점의 만들기 탭이 같이 쓴다). P: grade · sel · qty · off · say · st
  function craftBody(P, B) {
    const sc = P.scene, L = (P.cache ??= entries(P.st));
    L[0]?.fixT && P.seenSel == null && (P.sel = P.grade - 1); // 펼친 목록: 처음엔 고른 티어 줄
    P.sel = Math.max(0, Math.min(P.sel, L.length - 1));
    L[P.sel].fixT && (P.grade = L[P.sel].fixT);
    const t = P.grade, e = L[P.sel], r = e.rec(t);
    // ── 왼쪽: 목록 ──
    const lx = B.bx, ly = B.by, VR = 7, RH = 30;
    bold(P, lx + 2, ly + 1, "만들 것", "small");
    // 석공장: 만들기 / 각인 탭 (각인을 누르면 이 창을 닫고 각인대를 연다)
    P.st === "mason" && abtn(P, lx + 150, ly, 46, "만들기", () => {}, { style: "paper", h: 13 }), P.st === "mason" && abtn(P, lx + 198, ly, 46, "각인", () => (sound.play("click"), P.close(), sc.openEngr?.()), { style: "navy", h: 13 });
    (P.st === "forge" || P.st === "armory") && shopTabs(P, lx + 150, ly, 1, () => swapPanel(P, (cl) => K.shop(sc, cl, P.st, P.title)));
    const hy = ly + 16;
    colHead(P, lx, hy, 146, "물건", !0), colHead(P, lx + 148, hy, 38, "보유"), colHead(P, lx + 188, hy, 58, "만들 수");
    P.off = Math.max(0, Math.min(P.off ?? 0, L.length - VR));
    if (P.seenSel !== P.sel) (P.seenSel = P.sel), P.sel < P.off && (P.off = P.sel), P.sel >= P.off + VR && (P.off = P.sel - VR + 1);
    const ty = hy + 14;
    vline(P, lx + 147, ty, VR * RH), vline(P, lx + 187, ty, VR * RH);
    const S = (P.LS ??= makeScroller(sc, { rowPx: RH, onRow: (i) => P.closed || ((P.off = i), P.render()), onFrac: () => P.closed || P.lv?.shift(S.v) })), o0 = P.objs.length;
    S.setMax(L.length - VR);
    Math.floor(S.v + 1e-6) !== P.off && ((S.v = P.off), (S.target = null), (S.vel = 0));
    S.i = P.off;
    for (let k = 0; k < Math.max(VR, Math.min(VR + 1, L.length - P.off)); k++) {
      const i = P.off + k, q = L[i], y0 = ty + k * RH;
      rowBg(P, lx, y0, 246, RH, i % 2 ? "b" : "a", i);
      if (!q) continue;
      const tt = q.fixT ?? t, on = i === P.sel, it = q.item(tt), m = maxTimes(q.rec(tt).need);
      on && rowBg(P, lx, y0, 246, RH, "sel");
      aslot(P, lx + 15, y0 + 15, it, { hi: on, grade: tt });
      at(P, lx + 34, y0 + 5, q.name(tt), "small", ALB.C.ink);
      at(P, lx + 34, y0 + 18, q.gear ? IT.KIND_KO[IT.BASE[q.gear].kind] : catKo(q.key), "tiny", ALB.C.label);
      at(P, lx + 167, y0 + 10, `${q.have(tt)}`, "tiny", ALB.C.ink).setOrigin(0.5, 0);
      at(P, lx + 217, y0 + 10, m > 0 ? `${m}` : "-", "tiny", m > 0 ? "#1d6418" : ALB.C.label).setOrigin(0.5, 0);
      const hit = A(P, sc.add.rectangle(lx, y0, 246, RH, 0, 0).setOrigin(0).setInteractive({ useHandCursor: !0 }), 208);
      hit.on("pointerdown", () => P.sel !== i && ((P.sel = i), (P.qty = 1), sound.play("click"), P.render()));
    }
    P.listBox = { x: lx, y: ty, w: 246, h: VR * RH, rh: RH };
    const lobjs = P.objs.slice(o0);
    let thumb = null;
    if (L.length > VR) {
      const sx = lx + 249, sh = VR * RH, th = Math.max(12, Math.round((sh * VR) / L.length));
      A(P, sc.add.image(sx, ty, ALB.railKey(sc, sh)).setOrigin(0), 205);
      thumb = { o: A(P, sc.add.image(sx, ty, ALB.thumbKey(sc, th)).setOrigin(0), 206), y0: ty, span: sh - th, max: L.length - VR };
    }
    P.lv = bindList(sc, lobjs, P.listBox, P.off, { rowPx: RH, thumb });
    P.lv.shift(S.v);
    // ── 오른쪽: 결과 · 티어 · 재료 · 만들기 ──
    const dx = lx + 258, dw = B.bw - 258, dy = ly, dh = B.bh;
    inset(P, dx, dy, dw, dh, 7);
    aslot(P, dx + 20, dy + 20, e.item(t), { grade: t });
    at(P, dx + 40, dy + 6, e.name(t), "small", ALB.C.ink, { wordWrap: { width: dw - 46, useAdvancedWrap: !0 } });
    at(P, dx + 40, dy + 20, `티어 ${BAL.TIER_ROMAN[t]} · ${BAL.TIER_NAME[t]}`, "tiny", ALB.C.label);
    // 티어 단추 I~IX
    const pw = Math.floor((dw - 12) / 9);
    for (let g = 1; g <= BAL.TIER_MAX; g++) {
      const x = dx + 6 + (g - 1) * pw, y = dy + 38, on = g === t;
      A(P, sc.add.rectangle(x, y, pw - 1, 12, on ? BAL.TIER_COL[g] : 0x5a3a22, on ? 1 : 0.12).setOrigin(0).setStrokeStyle(1, on ? 0x2a1a0a : 0x9a7a62, on ? 1 : 0.5), 205);
      at(P, x + (pw - 1) / 2, y + 1, BAL.TIER_ROMAN[g], "tiny", on ? "#fff8e8" : ALB.C.label, on ? { stroke: "#140e18", strokeThickness: 2 } : {}).setOrigin(0.5, 0);
      const hit = A(P, sc.add.rectangle(x, y, pw - 1, 12, 0, 0).setOrigin(0).setInteractive({ useHandCursor: !0 }), 208);
      hit.on("pointerdown", () => g !== P.grade && ((P.grade = g), L[0]?.fixT && (P.sel = g - 1), (P.qty = 1), sound.play("click"), P.render()));
    }
    grooveP(P, dx + 6, dy + 54, dw - 12);
    // 재료 줄: 그림 · 이름 · 가진 수 / 드는 수 × 개수
    bold(P, dx + 8, dy + 58, "재료", "tiny");
    const q = Math.max(1, P.qty ?? 1);
    r.need.forEach(([lid, n], k) => {
      const y = dy + 72 + k * 20, have = countLid(lid), ok = have >= n * q;
      A(P, sc.add.image(dx + 16, y + 6, LT.lootIcon(sc, lid)).setScale(0.7), 206);
      at(P, dx + 28, y + 1, LT.LOOT[lid].name, "tiny", ALB.C.ink);
      at(P, dx + dw - 10, y + 1, `${have} / ${n * q}`, "tiny", ok ? "#1d6418" : ALB.C.inkRed).setOrigin(1, 0);
    });
    const fy = dy + 72 + r.need.length * 20 + 2;
    grooveP(P, dx + 6, fy, dw - 12);
    at(P, dx + 8, fy + 5, "수수료", "tiny", ALB.C.label);
    A(P, sc.add.image(dx + 52, fy + 10, "icon_gold"), 206);
    bold(P, dx + 59, fy + 3, fmtNum(r.fee * q), "small", SAVE.data.gold >= r.fee * q ? ALB.C.ink : ALB.C.inkRed);
    // 개수 (- n +)
    const mx = Math.max(1, Math.min(99, maxTimes(r.need)));
    const by = dy + dh - 40;
    at(P, dx + 8, by + 2, "개수", "tiny", ALB.C.label);
    abtn(P, dx + 40, by, 16, "-", () => P.qty > 1 && ((P.qty -= 1), P.render()), { style: "steel", h: 13, enabled: q > 1 });
    bold(P, dx + 66, by, `${q}`, "small").setOrigin(0.5, 0);
    abtn(P, dx + 78, by, 16, "+", () => P.qty < mx && ((P.qty = q + 1), P.render()), { style: "steel", h: 13, enabled: q < mx });
    abtn(P, dx + 98, by, 30, "최대", () => ((P.qty = mx), P.render()), { style: "steel", h: 13, enabled: q < mx });
    // 가게에서도 파는 것 (회복약 · 채집 도구 II까지): 만들지 않고 바로 사기 — 재료 값의 몇 배
    const bp = buyPrice(e, t);
    bp && abtn(P, dx + 6, by - 20, dw - 12, `사기 · ${fmtNum(bp * q)} 골드`, () => buy(P, e, t, q, bp), { style: "navy", h: 13, enabled: SAVE.data.gold >= bp * q && !P.busy });
    // 만들기 단추 (만드는 동안은 진행 막대)
    const can = maxTimes(r.need) >= q && SAVE.data.gold >= r.fee * q;
    if (P.busy) {
      const f = P.busy.ev ? P.busy.ev.getProgress() : 0;
      A(P, sc.add.rectangle(dx + 6, dy + dh - 20, dw - 12, 15, 0x2a1a0a, 0.85).setOrigin(0), 209);
      A(P, sc.add.rectangle(dx + 7, dy + dh - 19, (dw - 14) * f, 13, BAL.TIER_COL[t], 1).setOrigin(0), 209.5);
      at(P, dx + dw / 2, dy + dh - 18, P.st === "apoth" || P.st === "kitchen" ? "끓이는 중" : "만드는 중", "tiny", "#fff4e0", { stroke: "#140e18", strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(210);
    } else abtn(P, dx + 6, dy + dh - 20, dw - 12, q > 1 ? `만들기 ×${q}` : "만들기", () => craft(P), { style: "red", h: 15, enabled: can });
  }
  function buyPrice(e, t) {
    if (t > BAL.SHOP_CONSUME_MAX || !(e.key === "use:heal" || e.key.startsWith("tool:"))) return 0;
    return Math.max(1, Math.round(LT.LOOT[e.rec(t).out].value * BAL.SHOP_CONSUME_MUL));
  }
  function buy(P, e, t, q, bp) {
    if (P.busy || !SAVE.spend(bp * q)) return void sound.play("error");
    const stash = giveLid(e.rec(t).out, q, BAG_MAX);
    SAVE.write();
    sound.play("buy");
    P.say = stash ? "가방이 꽉 차서 창고에 넣어 두었네." : "옜네. 잘 쓰게.";
    P.render();
  }
  const catKo = (key) => (key.startsWith("ref:") ? "정제품" : key.startsWith("tool:") ? "채집 도구" : ({ drink: "물약", food: "음식", throw: "던지는 것", place: "놓는 것", charm: "부적" })[GD.USE[key.slice(4)]?.kind] ?? "");

  // 만들기: 재료 · 수수료 확인 → 만드는 시간(소리 셋) → 가방(꽉 차면 창고)
  function craft(P) {
    if (P.busy) return;
    const L = P.cache, e = L[P.sel], t = P.grade, r = e.rec(t), q = Math.max(1, P.qty ?? 1);
    if (maxTimes(r.need) < q) return void (sound.play("error"), (P.say = "재료가 모자라네. 가방이나 창고에 있어야 하네."), P.render());
    if (SAVE.data.gold < r.fee * q) return void (sound.play("error"), (P.say = "수수료가 모자라는군."), P.render());
    P.busy = { t0: P.scene.time.now };
    const snd = WORK_SND[P.st] ?? "block";
    for (let k = 0; k < 3; k++) P.scene.time.delayedCall(120 + k * ((BAL.CRAFT_TIME * 1000 - 200) / 3), () => P.closed || sound.play(snd));
    const tick = P.scene.time.addEvent({ delay: 80, loop: !0, callback: () => (P.closed ? tick.remove() : P.render()) });
    P.busy.ev = P.scene.time.delayedCall(BAL.CRAFT_TIME * 1000, () => {
      tick.remove();
      P.busy = null;
      if (P.closed) return;
      if (maxTimes(r.need) < q || !SAVE.spend(r.fee * q)) return void (sound.play("error"), P.render());
      for (const [lid, n] of r.need) takeLid(lid, n * q);
      let stash = 0;
      if (e.gear) for (let k = 0; k < q; k++) stash += giveKey(gkey(e.gear, t), BAG_MAX);
      else stash = giveLid(r.out, q, BAG_MAX);
      sd().crafted = (sd().crafted ?? 0) + q;
      SAVE.write();
      sound.play("buy");
      P.say = stash ? "가방이 꽉 차서 창고에 넣어 두었네." : SAY[P.st]?.[1] ?? "다 됐네.";
      D.refresh?.(P.scene);
      P.render();
    });
    P.render();
  }

  class Craft extends Panel {
    constructor(scene, onClose, st, title) {
      super(scene, title ?? GD.STATION[st]?.ko ?? "제작", onClose);
      this.R = R;
      this.st = st;
      this.grade = 1;
      this.qty = 1;
      this.say = SAY[st]?.[0] ?? "";
      this.k2 = (ev) => {
        if (this.closed) return;
        const tiered = this.cache?.[0]?.fixT;
        (ev.key === "q" || ev.key === "Q") && this.grade > 1 && ((this.grade -= 1), tiered && (this.sel = this.grade - 1), (this.qty = 1), sound.play("click"), this.render());
        (ev.key === "e" || ev.key === "E") && this.grade < BAL.TIER_MAX && ((this.grade += 1), tiered && (this.sel = this.grade - 1), (this.qty = 1), sound.play("click"), this.render());
      };
      scene.input.keyboard.on("keydown", this.k2);
      this.wh = (p0, o, ddx, ddy) => {
        const lb = this.listBox, p = designPt(scene, p0);
        if (this.closed || !ddy || !lb || p.x < lb.x || p.x > lb.x + lb.w + 10 || p.y < lb.y || p.y > lb.y + lb.h) return;
        this.LS?.by(ddy > 0 ? 1 : -1);
      };
      scene.input.on("wheel", this.wh);
      touchScroll(scene, () => this.listBox && { ...this.listBox, w: this.listBox.w + 10 }, () => !this.closed, (ph, dy) => this.LS?.drag(ph, dy));
      this.render();
    }
    count() { return (this.cache ??= entries(this.st)).length; }
    primary() { craft(this); }
    build() {
      const sc = this.scene, npc = CRAFT_NPC[this.st] ?? "npc_smith";
      const B = win(this, { x: 94, y: 29, w: 452, h: 302, head: 40, title: String(this.title).split(" · ")[0], sub: `“${this.say}”`, medal: ALB.portraitKey(sc, 34, sc.textures.exists(npc) ? npc : "npc_smith", 10, 2) });
      craftBody(this, B);
    }
    close() {
      this.scene.input.keyboard.off("keydown", this.k2);
      this.scene.input.off("wheel", this.wh), this.LS?.kill();
      super.close();
    }
  }
  Craft.prototype.alb = 1;
  return { Craft, craftBody, craftNow: craft, craftSay: (st) => SAY[st]?.[0] ?? "" };
}
