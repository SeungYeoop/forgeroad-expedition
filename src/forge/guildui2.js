// 길드 창 2 (2026-11-30): 술집(소문 · 내기) · 지도 탁자(던전 · 범람) · 결투장(승급 · 패시브) · 명패 벽(순위)
import * as GU from "./guild.js";
import * as GA from "./guildart.js";
import * as G2 from "./guildart2.js";
import * as PK from "./passives.js";
import * as ALB from "./albkit.js";
import * as ZN from "./zones.js";
import { makeWin, frameOf2 as frame, INK, INK2, RED, R, K, st, save, yt, coins } from "./guildui.js";
import { place } from "./guildface.js";
import { DUNGEON_KIND, dungeonKind } from "./archi_dungeon.js";
import { HABITS } from "./guild.js";

void HABITS;
const CHALK = "#e8eadc", CHALK2 = "#a8b4a8";
const pay = (n) => ((R().it.data.gold ?? 0) >= n ? ((R().it.data.gold -= n), save(), !0) : !1);

// ══ 술집 ══
const KEEP = ["“앉게. 오늘은 무슨 바람이 불어서.”", "“새 얼굴이군. 잔은 깨지 말게.”", "“자네 이름이 저쪽 탁자에서 나오더군.”", "“또 왔나. 늘 마시던 걸로?”"];
export const openTavern = (sc, cl) => makeWin(sc, drawTavern, cl);
function drawTavern(W) {
  const h = W.h, g = st(), T = G2.TV, OX = Math.round((R().ot - T.W) / 2), OY = Math.round((R().xt - T.H) / 2), P = ([x, y]) => [OX + x, OY + y];
  W.img(OX, OY, G2.tavernWallKey(h), 91);
  for (const p of T.lamps) { const [x, y] = P(p); W.add(h.add.image(x, y - 4, GA.wallLampKey(h)).setOrigin(0.5, 0).setDepth(91.3)); W.glow(x, y + 16, 0xffb050, 3, 0.4, 91.35, 600 + p[0]); }
  W.glow(OX + 440, OY + 170, 0xff7a30, 8, 0.2, 91.4, 900);
  const [kx, ky] = P(T.keep);
  W.keep = W.add(place(h, "npc_barkeep", kx, ky, 91.5));
  W.img(OX, OY + T.counterY, G2.tavernCounterKey(h), 91.7);
  frame(W, OX, OY, T.W, T.H), W.closeBtn(OX + T.W - 16, OY + 4);
  // 칠판: 걸린 내기
  const [bx0, by0, bx1] = T.board.map((v, i) => v + (i % 2 ? OY : OX));
  W.t((bx0 + bx1) / 2, by0 + 10, g.bet ? "걸린 내기" : "내기판", "small", CHALK, { dark: 1 }, 92).setOrigin(0.5, 0);
  if (g.bet) {
    W.t((bx0 + bx1) / 2, by0 + 32, g.bet.name, "small", "#f4e070", { dark: 1, align: "center", wordWrap: { width: 128 } }, 92).setOrigin(0.5, 0);
    W.t(bx0 + 14, by0 + 64, "건 돈", "tiny", CHALK2, { dark: 1 }, 92), W.t(bx1 - 14, by0 + 64, yt(g.bet.stake), "tiny", CHALK, { dark: 1 }, 92).setOrigin(1, 0);
  } else GU.BETS.forEach(([k, n, s], i) => { W.t(bx0 + 12, by0 + 30 + i * 17, n, "tiny", CHALK, { dark: 1 }, 92), W.t(bx1 - 12, by0 + 30 + i * 17, yt(s), "tiny", "#f4e070", { dark: 1 }, 92).setOrigin(1, 0); });
  // 소문 쪽지 셋
  GU.RUMORS.forEach(([k, n, price], i) => {
    const [x, y] = P(T.notes[i]), can = k !== "weak" || g.mine.some((q) => /bounty|outlaw/.test(GU.kindOf(q)) && !q.weak);
    W.add(h.add.ellipse(x + 2, y + 17, 50, 8, 0x0a0604, 0.4).setDepth(91.9));
    const im = W.add(h.add.image(x, y, G2.noteKey(h, i)).setDepth(92).setInteractive({ useHandCursor: can }).setAlpha(can ? 1 : 0.55));
    W.t(x, y + 22, n, "tiny", "#f0d8a8", { dark: 1 }, 92.5).setOrigin(0.5, 0);
    W.add(h.add.image(x - 12, y + 38, "icon_gold").setScale(0.8).setDepth(92.5)), W.t(x - 5, y + 33, yt(price), "tiny", "#ffe08a", { dark: 1 }, 92.5);
    im.on("pointerover", () => can && im.setY(y - 3)), im.on("pointerout", () => im.setY(y));
    im.on("pointerdown", () => {
      if (W.busy || !can) return;
      if ((R().it.data.gold ?? 0) < price) return void (W.play("error"), (W.say = "“외상은 안 받네.”"), W.render());
      const line = GU.buyRumor(g, k);
      if (!line) return void (W.play("error"), (W.say = "“그건 나도 들은 게 없군.”"), W.render());
      pay(price), GU.addTrust(g, "barkeep", 1), save();
      W.busy = 1;
      W.play("coin"), W.play("click");
      coins(W, x, y + 10, W.keep.x, W.keep.y - 30, price);
      h.tweens.add({ targets: im, y: y - 34, scale: 1.7, alpha: 0, duration: 620, ease: "Cubic.easeOut" });
      h.time.delayedCall(700, () => ((W.busy = 0), (W.say = line), W.render()));
    });
  });
  // 주사위 통과 내깃돈 셋
  const [cx, cy] = P(T.cup), cup = W.add(h.add.image(cx, cy, G2.cupKey(h)).setOrigin(0.5, 1).setDepth(92.6));
  W.cup = cup;
  g.bet || GU.BETS.forEach(([k, n, s], i) => {
    const x = OX + 130 + i * 0, y = cy; void x, void y;
    const sx = OX + 46 + i * 62, sy = OY + 248;
    const im = W.add(h.add.image(sx, sy, G2.stakeKey(h, i + 1)).setDepth(92).setInteractive({ useHandCursor: !0 }));
    W.t(sx - 16 + i * 8, sy + 20, yt(s), "tiny", "#ffe08a", { dark: 1 }, 92.5).setOrigin(0.5, 0);
    im.on("pointerover", () => (im.setY(sy - 2), (W.say0 = sayT.text), sayT.setText(`“${n}. ${yt(s)} 골드를 걸면 ${yt(Math.round(s * 2.4))} 골드.”`))), im.on("pointerout", () => (im.setY(sy), sayT.active && sayT.setText(W.say0 ?? "")));
    im.on("pointerdown", () => {
      if (W.busy) return;
      if (!pay(s)) return void (W.play("error"), (W.say = "“주머니부터 채우고 오게.”"), W.render());
      GU.placeBet(g, k), save();
      W.busy = 1;
      h.tweens.add({ targets: im, x: cx + 34, y: cy - 8, duration: 220, ease: "Cubic.easeOut" });
      h.tweens.add({ targets: cup, angle: { from: -14, to: 14 }, duration: 70, yoyo: !0, repeat: 4, delay: 160 });
      [0, 1, 2, 3].forEach((i2) => h.time.delayedCall(180 + i2 * 130, () => W.play("block", 0.35)));
      h.time.delayedCall(820, () => { W.play("thud", 0.6); [0, 1].forEach((d) => { const die = W.add(h.add.image(cx + 20 + d * 18, cy - 10, G2.dieKey(h, 1 + Math.floor(Math.random() * 6))).setDepth(93).setScale(0.2)); h.tweens.add({ targets: die, scale: 1.3, x: cx + 42 + d * 22, y: cy - 2 + d * 5, angle: 360 * (d ? 1 : -1), duration: 380, ease: "Bounce.easeOut" }); }); });
      h.time.delayedCall(1500, () => ((W.busy = 0), (W.say = `“좋아, 걸었네. ${n}. 살아서 돌아오게.”`), W.render()));
    });
  });
  W.img(OX + 70, OY + 284, ALB.parchKey(h, T.W - 140, 32, { seed: 59, tone: -0.03 }), 93);
  const sayT = W.t(OX + T.W / 2, OY + 294, W.say ?? KEEP[Math.min(3, GU.trustLv(g, "barkeep"))], "small", ALB.C.ink).setOrigin(0.5, 0);
}

// ══ 지도 탁자 ══
export const openMapTable = (sc, cl) => makeWin(sc, drawMap, cl);
const DCOL = [0x8a8a8a, 0x8a8a8a, 0x5aa07a, 0x4a82c8, 0x8a5ac0, 0xd06a3a, 0xd8a830];
function drawMap(W) {
  const h = W.h, g = st(), M = G2.MT, OX = Math.round((R().ot - M.W) / 2), OY = Math.round((R().xt - M.H) / 2), [gx, gy, cw, ch] = M.cell;
  W.img(OX, OY, G2.mapTableKey(h), 91);
  frame(W, OX, OY, M.W, M.H), W.closeBtn(OX + M.W - 16, OY + 4);
  W.add(h.add.image(OX + 40, OY + 60, GA.candleKey(h)).setDepth(92)), W.flame(OX + 40, OY + 46, 92.2);
  const gr = W.add(h.add.graphics().setDepth(91.5)), N = 3;
  const pos = (x, y) => [OX + gx + (x + N) * cw, OY + gy + (y + N) * ch];
  gr.lineStyle(1, 0x8a6a3a, 0.35);
  for (let i = 0; i <= 7; i++) gr.lineBetween(OX + gx + i * cw, OY + gy, OX + gx + i * cw, OY + gy + 7 * ch).lineBetween(OX + gx, OY + gy + i * ch, OX + gx + 7 * cw, OY + gy + i * ch);
  const [hx, hy] = pos(0, 0);
  W.add(h.add.image(hx + cw / 2, hy + ch / 2, GA.sealKey(h, 0x2c4468, 9)).setDepth(92));
  const tip = W.t(0, 0, "", "tiny", INK, {}, 96), tb = W.add(h.add.graphics().setDepth(95.9));
  const showTip = (x, y, s) => { tip.setText(s); const w = tip.width + 16, hh = tip.height + 12, X = Math.min(OX + M.W - w - 12, Math.max(OX + 12, x - w / 2)), Y = y - hh - 6 < OY + 8 ? y + 30 : y - hh - 6; tip.setPosition(X + 8, Y + 6); tb.clear().fillStyle(0x1c110a, 0.5).fillRect(X + 2, Y + 3, w, hh).fillStyle(0xf2e4bf, 1).fillRect(X, Y, w, hh).lineStyle(1, 0x7a5426).strokeRect(X + 0.5, Y + 0.5, w - 1, hh - 1); };
  const hideTip = () => (tip.setText(""), tb.clear());
  const seen = K().sd().seen ?? {};
  for (const z of Object.values(ZN.CELLS)) {
    const [x, y] = pos(z.x, z.y), sealed = ZN.isSealed(z.id), d = GU.dgAt(g, z.id), fl = g.flood[z.id];
    if (sealed) gr.fillStyle(0x5a3a1a, 0.16).fillRect(x + 1, y + 1, cw - 1, ch - 1);
    else seen[z.id] && gr.fillStyle([0, 0x6aa0d8, 0xe0b040][z.ring] ?? 0x888888, 0.14).fillRect(x + 1, y + 1, cw - 1, ch - 1);
    if (!sealed && seen[z.id]) W.t(x + cw / 2, y + ch - 10, z.name.length > 5 ? z.name.slice(0, 5) : z.name, "tiny", INK2, {}, 91.8).setOrigin(0.5, 0).setScale(1);
    if (fl) { W.add(h.add.image(x + cw / 2, y + ch / 2, G2.burnKey(h)).setDepth(91.9)); W.glow(x + cw / 2, y + ch / 2, 0xff6a20, 1.8, 0.4, 92, 600); }
    if (d) {
      const pin = W.add(h.add.image(x + cw / 2, y + ch / 2 + 4, G2.stakePinKey(h, DCOL[d.rank], d.sealed)).setOrigin(0.45, 1).setDepth(92.4));
      W.t(x + cw / 2 + 4, y + ch / 2 - 23, GU.RANKS[d.rank], "tiny", "#fff4d8", { dark: 1 }, 92.6).setOrigin(0.5, 0);
      const zn = W.add(h.add.zone(x, y - 8, cw, ch + 8).setOrigin(0).setInteractive().setDepth(93));
      zn.on("pointerover", () => (pin.setY(y + ch / 2 + 1), showTip(x + cw / 2, y, `${d.zname}\n${DUNGEON_KIND[dungeonKind(d.zid)]}\n${d.sealed ? "봉쇄 " : ""}${GU.RANKS[d.rank]}급, 남은 출정 ${d.left}번${GU.dgCan(g, d) ? "" : "\n아직 들어갈 수 없다"}`)));
      zn.on("pointerout", () => (pin.setY(y + ch / 2 + 4), hideTip()));
    } else if (fl) {
      const zn = W.add(h.add.zone(x, y, cw, ch).setOrigin(0).setInteractive().setDepth(93));
      zn.on("pointerover", () => showTip(x + cw / 2, y, `${z.name}\n범람, 출정 ${fl}번 동안`)), zn.on("pointerout", hideTip);
    }
  }
  // 죽은 자리의 짐
  if (g.pack) { const z = ZN.BY_ID[g.pack.zid]; if (z) { const [x, y] = pos(z.x, z.y); W.t(x + 8, y + 4, "✕", "small", RED, {}, 92.8); const zn = W.add(h.add.zone(x, y, cw, ch).setOrigin(0).setInteractive().setDepth(92.9)); zn.on("pointerover", () => showTip(x + cw / 2, y, `${g.pack.zname}\n내 짐 ${g.pack.items.length}개, 출정 ${g.pack.left}번 안에`)), zn.on("pointerout", hideTip); } }
  // 왼쪽 · 오른쪽에 놓인 전령 쪽지
  const D = GU.dgOpen(g);
  W.img(OX + 14, OY + 84, GA.sheetKey(h, 72, 150, 3), 92);
  W.t(OX + 50, OY + 94, "전령 보고", "tiny", INK, {}, 92.5).setOrigin(0.5, 0);
  D.length ? D.forEach((d, i) => { W.t(OX + 22, OY + 112 + i * 38, `${d.zname}`, "tiny", INK, {}, 92.5); W.t(OX + 22, OY + 123 + i * 38, `${d.sealed ? "봉쇄 " : ""}${GU.RANKS[d.rank]}급`, "tiny", INK2, {}, 92.5), W.t(OX + 80, OY + 123 + i * 38, `${d.left}번`, "tiny", d.left <= 1 ? RED : INK2, {}, 92.5).setOrigin(1, 0); }) : W.t(OX + 22, OY + 114, "새 소식 없음", "tiny", INK2, {}, 92.5);
  const fl = Object.entries(g.flood);
  if (fl.length) { W.img(OX + 456, OY + 130, GA.sheetKey(h, 72, 20 + fl.length * 28, 6), 92); W.t(OX + 492, OY + 138, "범람", "tiny", RED, {}, 92.5).setOrigin(0.5, 0); fl.forEach(([z, n], i) => { W.t(OX + 464, OY + 152 + i * 24, ZN.BY_ID[z]?.name ?? z, "tiny", INK, {}, 92.5), W.t(OX + 520, OY + 152 + i * 24 + 10, `${n}번`, "tiny", INK2, {}, 92.5).setOrigin(1, 0); }); }
}

// ══ 결투장 ══
export const openYard = (sc, cl) => makeWin(sc, drawYard, cl);
function drawYard(W) {
  const h = W.h, g = st(), Y = G2.YD, OX = Math.round((R().ot - Y.W) / 2), OY = Math.round((R().xt - Y.H) / 2);
  W.img(OX, OY, G2.yardKey(h), 91);
  for (const [x, y] of Y.torch) { W.add(h.add.image(OX + x, OY + y - 10, GA.wallLampKey(h)).setOrigin(0.5, 0).setDepth(91.3)); W.glow(OX + x, OY + y + 10, 0xffa040, 4, 0.45, 91.4, 560); }
  frame(W, OX, OY, Y.W, Y.H), W.closeBtn(OX + Y.W - 16, OY + 4);
  // 시험관: 게임 속 사람 그림
  const tier = Math.min(5, g.rank), id = GU.EXAM[tier], mx = OX + Y.man[0], my = OY + Y.man[1];
  W.add(h.add.ellipse(mx, my, 60, 12, 0x0a0604, 0.45).setDepth(91.6));
  K().foeEnsure(h, id);
  const key = `e_${id}`;
  if (h.textures.exists(key)) { const s = W.add(h.add.sprite(mx, my + 1, key, K().foeFrame(id, "idle", 0)).setOrigin(0.5, 1).setScale(2.5).setDepth(91.8)); let k = 0; const ev = h.time.addEvent({ delay: 160, loop: !0, callback: () => s.active ? s.setFrame(K().foeFrame(id, "idle", ++k % 8)) : ev.remove() }); W.man = s; }
  W.t(mx, my + 10, GU.EXAM_NAME[tier], "small", "#f0d8a8", { dark: 1 }, 92).setOrigin(0.5, 0);
  const won = g.duelWon === g.rank, can = GU.canRise(g) && !won && g.duelCd <= 0;
  const say = W.say ?? (g.rank >= 6 && !won ? "“더 가르칠 것이 없다.”" : won ? "“졌다. 벽의 두루마리에서 하나를 골라라.”" : can ? "“준비됐으면 모래로 들어와라.”" : g.duelCd > 0 ? `“다친 데부터 낫게. 출정 ${g.duelCd}번 뒤에 다시 와라.”` : "“명성이 모자라다. 이름부터 알리고 와라.”");
  W.img(OX + 150, OY + 284, ALB.parchKey(h, 330, 32, { seed: 61, tone: -0.03 }), 93);
  W.t(OX + 315, OY + 294, say, "small", ALB.C.ink).setOrigin(0.5, 0);
  if (can) W.pill(OX + 36, OY + 290, 84, "결투 신청", () => { W.busy = 1; W.play("bossRoar", 0.4); W.man && h.tweens.add({ targets: W.man, x: mx + 30, duration: 300, yoyo: !0 }); h.time.delayedCall(500, () => { const sc = W.sc; W.busy = 0; W.close(); K().goDuel(sc); }); }, "red", 96);
  // 두루마리 셋: 고를 차례면 다음 등급 것, 아니면 배운 것과 다음 것 미리 보기 (아래 단추로 등급을 넘긴다)
  const show = won ? g.rank : Math.max(0, Math.min(5, W.tab ?? Math.min(5, g.rank)));
  if (!won) for (let i = 0; i < 6; i++) {
    const x = OX + 186 + i * 38, y = OY + 176, on = i === show, had = g.perks[i] != null;
    const p = W.add(h.add.image(x, y, GA.plateKey(h, GU.PLATE_COL[i + 1], i + 1)).setScale(0.62).setDepth(92).setInteractive({ useHandCursor: !0 }).setAlpha(had ? 1 : 0.55));
    W.t(x, y + 2, GU.RANKS[i + 1], "tiny", i === 5 ? "#ffd0d8" : "#2a1a10", {}, 92.4).setOrigin(0.5, 0.5);
    on && W.glow(x, y, 0xffe0a0, 1, 0.5, 91.9, 700);
    p.on("pointerdown", () => W.busy || ((W.tab = i), W.play("click"), W.render()));
  }
  PK.PERKS[show].forEach(([name, desc, sig], b) => {
    const [sx, sy] = Y.scrolls[b], x = OX + sx - 46, y = OY + sy - 68, mine = g.perks[show] === b, dim = !won && g.perks[show] != null && !mine;
    const im = W.img(x, y, G2.scrollKey(h, PK.BRANCH_COL[b], mine), 92).setInteractive({ useHandCursor: won || (dim && show < g.rank) });
    W.add(h.add.image(x + 46, y + 36, G2.sigilKey(h, sig, PK.BRANCH_COL[b])).setDepth(92.3).setAlpha(dim ? 0.5 : 1));
    W.t(x + 46, y + 58, name, name.length > 6 ? "tiny" : "small", INK, {}, 92.4).setOrigin(0.5, 0);
    W.t(x + 46, y + 73, desc, "tiny", INK2, { align: "center", lineSpacing: -1, wordWrap: { width: 76, useAdvancedWrap: !0 } }, 92.4).setOrigin(0.5, 0);
    dim && im.setTint(0xb0a898);
    mine && W.add(h.add.image(x + 80, y + 118, GA.sealKey(h, PK.BRANCH_COL[b], 8)).setDepth(92.6));
    im.on("pointerover", () => !dim && im.setTint(0xfff0d0)), im.on("pointerout", () => (dim ? im.setTint(0xb0a898) : im.clearTint()));
    im.on("pointerdown", () => {
      if (W.busy) return;
      if (won) return void learn(W, show, b, OX + sx, OY + sy);
      if (dim && show < g.rank) {
        const cost = GU.respecCost(g, show);
        if (W.ask !== `${show}${b}`) return void ((W.ask = `${show}${b}`), (W.say = `“다시 배우려면 ${yt(cost)} 골드다.”`), W.play("click"), W.render());
        W.ask = null;
        if (!pay(cost)) return void ((W.say = "“골드가 모자라다.”"), W.play("error"), W.render());
        g.perks[show] = b, save(), (W.say = `“${name}. 잊지 마라.”`), W.play("buy"), W.render();
      }
    });
  });
  // 계열 (같은 갈래 넷)
  const c = PK.counts(g.perks);
  PK.BRANCH.forEach((n, b) => { const [sx] = Y.scrolls[b]; W.t(OX + sx, OY + 208, `${n} ${c[b]}/4`, "tiny", c[b] >= 4 ? "#ffe08a" : "#f0dcb0", { dark: 1, stroke: "#140e08", strokeThickness: 2 }, 92.4).setOrigin(0.5, 0); W.t(OX + sx, OY + 219, PK.SETS[b], "tiny", c[b] >= 4 ? "#ffe08a" : "#c8b48a", { dark: 1, stroke: "#140e08", strokeThickness: 2 }, 92.4).setOrigin(0.5, 0); });
}
// 배우기: 두루마리가 펄럭 → 사범이 한 번 베고 → 문양이 나에게 → 새 명패를 망치로
function learn(W, tier, b, x, y) {
  const h = W.h, g = st(), id = GU.EXAM[tier], s = W.man, col = PK.BRANCH_COL[b];
  W.busy = 1;
  W.play("dash", 0.6);
  let k = 0;
  const seq = ["wind", "wind", "atk", "atk", "atk", "rec", "rec"];
  const ev = h.time.addEvent({ delay: 85, repeat: 20, callback: () => { const nm = seq[Math.floor(k / 3)] ?? "idle"; s?.active && s.setFrame(K().foeFrame(id, nm, k % 3)); k === 6 && W.play("swing", 0.9); k++; } });
  void ev;
  h.time.delayedCall(700, () => {
    W.play("magic", 0.6);
    const o = W.add(h.add.image(x, y - 32, G2.sigilKey(h, PK.PERKS[tier][b][2], col)).setDepth(120));
    W.glow(x, y - 32, col, 3, 0.8, 119);
    h.tweens.add({ targets: o, x: R().ot / 2, y: R().xt / 2, scale: 3, duration: 620, ease: "Cubic.easeOut" });
  });
  h.time.delayedCall(1700, () => {
    if (!GU.rise(g, b)) return void (W.busy = 0);
    save();
    const p = W.add(h.add.image(R().ot / 2, R().xt / 2 + 4, GA.plateKey(h, GU.PLATE_COL[g.rank], g.rank, 2)).setDepth(124).setScale(2.2).setAlpha(0));
    h.tweens.add({ targets: p, scale: 1, alpha: 1, duration: 260, ease: "Cubic.easeIn" });
    [280, 560, 840].forEach((t, i) => h.time.delayedCall(t, () => { W.play("block", 0.8 + i * 0.2), W.play("thud", 0.7), h.cameras.main.shake(80, 0.003 + i * 0.001); h.add.particles(R().ot / 2, R().xt / 2, "vx_px", { speed: { min: 60, max: 190 }, lifespan: 420, quantity: 14, emitting: !1, tint: [0xfff0a0, 0xffa040], blendMode: R().zt.BlendModes.ADD }).setDepth(126).explode(14 + i * 8); }));
    h.time.delayedCall(880, () => { W.t(R().ot / 2, R().xt / 2 + 12, GU.RANKS[g.rank], "title", g.rank >= 6 ? "#ffd0d8" : "#2a1a10", { fontStyle: "bold" }, 125).setOrigin(0.5, 0.5); W.play("levelup"); });
    h.time.delayedCall(2300, () => ((W.busy = 0), (W.tab = Math.min(5, g.rank)), (W.say = `“${GU.RANKS[g.rank]}급. ${GU.PLATE[g.rank]} 명패다. 부끄럽지 않게 걸고 다녀라.”`), W.render()));
  });
}

// ══ 명패 벽 ══
export const openPlates = (sc, cl) => makeWin(sc, drawPlates, cl);
function drawPlates(W) {
  const h = W.h, g = st(), P = G2.PW, OX = Math.round((R().ot - P.W) / 2), OY = Math.round((R().xt - P.H) / 2);
  W.img(OX, OY, G2.plateWallKey(h), 91);
  frame(W, OX, OY, P.W, P.H), W.closeBtn(OX + P.W - 16, OY + 4);
  W.t(OX + 151, OY + 38, "길드 순위", "small", "#f0d8a8", { dark: 1 }, 92).setOrigin(0.5, 0), W.t(OX + 361, OY + 38, "쓰러진 이들", "small", "#b8b0a8", { dark: 1 }, 92).setOrigin(0.5, 0);
  GU.ladder(g, GU.nickOf(g) ?? "방랑 대장장이").slice(0, 7).forEach((r, i) => {
    const x = OX + 43, y = OY + 52 + i * 28;
    W.img(x, y, G2.barPlateKey(h, r.rank, 0, r.me), 92);
    const ink = r.rank >= 6 ? "#f0e4e8" : "#2a1a10";
    W.t(x + 22, y + 6, `${i + 1}`, "small", ink, {}, 92.4), W.t(x + 42, y + 6, r.name, "small", ink, {}, 92.4), W.t(x + 152, y + 6, GU.RANKS[r.rank], "small", ink, {}, 92.4).setOrigin(0.5, 0), W.t(x + 200, y + 8, yt(r.fame), "tiny", ink, {}, 92.4).setOrigin(1, 0);
    r.me && W.glow(x + 108, y + 12, 0xffe0a0, 4, 0.14, 92.3, 900);
  });
  const F = (g.fallen ?? []).slice(-7).reverse();
  F.forEach((r, i) => { const x = OX + 292, y = OY + 56 + i * 28; W.img(x, y, G2.barPlateKey(h, r.rank, 1), 92); W.t(x + 16, y + 6, r.name, "small", "#8a827a", {}, 92.4), W.t(x + 122, y + 6, GU.RANKS[r.rank], "small", "#8a827a", {}, 92.4).setOrigin(1, 0); });
  for (let i = 0; i < 9; i++) { const x = OX + 34 + i * 50, hh = 0.28 + ((i * 7) % 5) * 0.08; W.add(h.add.image(x, OY + 285, GA.candleKey(h)).setOrigin(0.5, 1).setScale(hh + 0.2).setDepth(92)); W.flame(x, OY + 285 - 36 * (hh + 0.2), 92.2); }
}
