// 길드 창 2 (2026-11-30): 술집(소문 · 내기) · 승급장(승급 · 패시브) · 명패 벽(순위). 지도 탁자는 M 지도를 쓴다 (glue openGuildMap)
import * as GU from "./guild.js";
import * as GA from "./guildart.js";
import * as G2 from "./guildart2.js";
import * as PK from "./passives.js";
import * as ALB from "./albkit.js";
import { makeWin, frameOf2 as frame, INK, INK2, RED, R, K, st, save, yt, coins } from "./guildui.js";
import { place } from "./guildface.js";

const CHALK = "#e8eadc", CHALK2 = "#a8b4a8";
const pay = (n) => ((R().save.data.gold ?? 0) >= n ? ((R().save.data.gold -= n), save(), !0) : !1);

// ══ 술집 ══
const KEEP = ["“앉게. 오늘은 무슨 바람이 불어서.”", "“새 얼굴이군. 잔은 깨지 말게.”", "“자네 이름이 저쪽 탁자에서 나오더군.”", "“또 왔나. 늘 마시던 걸로?”"];
export const openTavern = (sc, cl) => makeWin(sc, drawTavern, cl);
function drawTavern(W) {
  const h = W.h, g = st(), T = G2.TV, OX = Math.round((R().GAME_W - T.W) / 2), OY = Math.round((R().GAME_H - T.H) / 2), P = ([x, y]) => [OX + x, OY + y];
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
      if ((R().save.data.gold ?? 0) < price) return void (W.play("error"), (W.say = "“외상은 안 받네.”"), W.render());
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

// ══ 승급장 (2026-12-01): 왼쪽 방 = 지금 명패 → 다음 명패 · 세 걸음(명성 → 시험관 → 두루마리) · 승급하면 얻는 것, 오른쪽 = 두루마리 셋과 시험관 ══
export const openYard = (sc, cl) => makeWin(sc, drawYard, cl);
function drawYard(W) {
  const h = W.h, g = st(), Y = G2.YD, OX = Math.round((R().GAME_W - Y.W) / 2), OY = Math.round((R().GAME_H - Y.H) / 2);
  W.img(OX, OY, G2.yardKey(h), 91);
  for (const [x, y] of Y.torch) { W.add(h.add.image(OX + x, OY + y - 10, GA.wallLampKey(h)).setOrigin(0.5, 0).setDepth(91.3)); W.glow(OX + x, OY + y + 10, 0xffa040, 4, 0.4, 91.4, 560); }
  frame(W, OX, OY, Y.W, Y.H), W.closeBtn(OX + Y.W - 16, OY + 4);
  const top = g.rank >= 6, tier = Math.min(5, g.rank), won = !top && g.duelWon === g.rank, need = GU.RANK_FAME[Math.min(6, g.rank + 1)], fameOk = top || g.fame >= need, rest = g.duelCd > 0 && !won && fameOk;
  const can = !top && fameOk && !won && g.duelCd <= 0, step = top ? 4 : won ? 3 : fameOk ? 2 : 1;
  // ── 왼쪽 방 ──
  const [px0, py0, pw, ph] = Y.post, X = OX + px0, T = OY + py0, MX = X + pw / 2;
  W.add(h.add.image(X + 3, T + 4, ALB.parchKey(h, pw, ph, { seed: 83, tone: 0.08 })).setOrigin(0).setTint(0x000000).setAlpha(0.4).setDepth(91.9));
  W.img(X, T, ALB.parchKey(h, pw, ph, { seed: 83, tone: 0.08 }), 92);
  for (const [nx, ny] of [[10, 9], [pw - 11, 9], [10, ph - 11], [pw - 11, ph - 11]]) W.add(h.add.image(X + nx, T + ny, GA.nailKey(h)).setDepth(92.4));
  W.t(MX, T + 9, top ? "가장 높은 명패" : "다음 명패로 승급", "body", INK, { stroke: INK, strokeThickness: 1 }).setOrigin(0.5, 0);
  // 명패: 지금 → 다음
  const plate = (x, r, on) => {
    const p = W.add(h.add.image(x, T + 54, GA.plateKey(h, GU.PLATE_COL[r], r)).setDepth(93));
    W.t(x, T + 56, GU.RANKS[r], "body", r === 6 ? "#ffd0d8" : "#2a1a10", { fontStyle: "bold" }, 93.5).setOrigin(0.5, 0.5);
    W.t(x, T + 76, `${GU.RANKS[r]}급 ${GU.PLATE[r]} 명패`, "tiny", INK, {}, 93.5).setOrigin(0.5, 0);
    return p;
  };
  if (top) plate(MX, 6, 1);
  else {
    plate(X + 62, g.rank, 0);
    W.glow(X + pw - 62, T + 54, 0xffd070, 2, fameOk ? 0.6 : 0.3, 92.8, 800), plate(X + pw - 62, g.rank + 1, 1);
    const ar = W.add(h.add.graphics().setDepth(93)), ax = MX - 13, ay = T + 54;
    for (const [c, o] of [[0x3a1a10, 1], [0xa8402a, 0]]) ar.fillStyle(c).fillRect(ax - o, ay - 2 - o, 16 + o, 5 + o * 2).fillTriangle(ax + 14, ay - 8 - o, ax + 14, ay + 8 + o, ax + 27 + o, ay);
  }
  const line = (y) => { for (const o of ALB.groove(h, X + 12, y, pw - 24, 93)) W.add(o); };
  line(T + 90);
  // 세 걸음
  if (!top) {
    const row = (i, y, label, val, vcol, done) => {
      const on = step === i;
      on && W.add(h.add.rectangle(X + 9, y - 4, pw - 18, i === 1 ? 37 : 25, 0xa8402a, 0.13).setOrigin(0).setDepth(92.6));
      if (done) W.add(h.add.image(X + 23, y + 7, GA.sealKey(h, 0x3a7a4a, 8)).setDepth(93.5));
      else { const c = W.add(h.add.graphics().setDepth(93.2)); c.fillStyle(on ? 0xa8402a : 0xb89a6a).fillCircle(X + 23, y + 7, 9).fillStyle(on ? 0xf4e4c0 : 0xe4cfa0).fillCircle(X + 23, y + 7, 7.5); W.t(X + 23, y + 7, String(i), "small", on ? RED : INK2, {}, 93.5).setOrigin(0.5, 0.5); }
      W.t(X + 40, y + 2, label, "small", INK);
      W.t(X + pw - 16, y + 3, val, "tiny", vcol).setOrigin(1, 0);
    };
    row(1, T + 100, "명성 모으기", `${yt(g.fame)} / ${yt(need)}`, fameOk ? "#2a6a34" : RED, fameOk);
    W.img(X + 40, T + 117, ALB.gaugeKey(h, pw - 56, Math.min(1, g.fame / need)), 93);
    row(2, T + 139, "시험관 이기기", won ? "이김" : rest ? `출정 ${g.duelCd}번 뒤` : GU.EXAM_NAME[tier], won ? "#2a6a34" : rest ? RED : INK, won);
    row(3, T + 167, "두루마리 고르기", "패시브 하나", INK, 0);
    line(T + 192);
    W.t(X + 16, T + 199, "승급하면", "small", RED);
    const s0 = GU.RANK_SLOTS[g.rank], s1 = GU.RANK_SLOTS[g.rank + 1], L = [["열리는 것", GU.RANK_OPEN[g.rank + 1]], ["맡는 의뢰", s0 === s1 ? `${s1}장` : `${s0}장에서 ${s1}장`]];
    L.forEach(([a, b], i) => { W.t(X + 16, T + 217 + i * 15, a, "tiny", "#5a2418"), W.t(X + 74, T + 217 + i * 15, b, "tiny", INK); });
  } else {
    W.t(MX, T + 110, "더 오를 명패가 없다", "small", INK).setOrigin(0.5, 0);
    W.t(X + 40, T + 150, "명성", "tiny", INK2), W.t(X + pw - 40, T + 150, yt(g.fame), "small", INK).setOrigin(1, 0);
    W.t(X + 40, T + 172, "맡는 의뢰", "tiny", INK2), W.t(X + pw - 40, T + 172, `${GU.slotsOf(g)}장`, "small", INK).setOrigin(1, 0);
  }
  // 단추: 할 수 있으면 붉게, 아니면 까닭을 적어 흐리게
  if (!top) {
    const bx = X + 34, bw = pw - 68, by = T + ph - 36;
    if (can) {
      W.glow(MX, by + 9, 0xff8a50, 3, 0.4, 111, 700);
      W.pill(bx, by, bw, "승급 결투", () => { W.busy = 1; W.play("bossRoar", 0.4); W.man && h.tweens.add({ targets: W.man, x: W.man.x + 30, duration: 300, yoyo: !0 }); h.time.delayedCall(500, () => { const sc = W.sc; W.busy = 0; W.close(); K().goDuel(sc); }); }, "red", 112);
    } else {
      W.img(bx, by, ALB.pillKey(h, bw, 17, "off"), 112);
      W.t(bx + bw / 2, by + 4, won ? "두루마리를 골라라" : rest ? `출정 ${g.duelCd}번 뒤 다시` : `명성 ${yt(need - g.fame)} 모자람`, "tiny", "#c8b8a0", { dark: 1 }, 112.5).setOrigin(0.5, 0);
    }
  }
  // ── 오른쪽: 간판 · 두루마리 ──
  const show = won ? g.rank : Math.max(0, Math.min(5, W.tab ?? tier)), had = g.perks[show] != null, CX = OX + Y.scrolls[1][0];
  W.img(CX - 92, OY + 2, G2.signKey(h, 184), 92);
  W.t(CX, OY + 15, won ? "하나를 골라 배운다" : had ? `${GU.RANKS[show + 1]}급에서 배운 것` : `${GU.RANKS[show + 1]}급 승급 때 하나를 배운다`, "small", "#f4dca8", { dark: 1 }, 92.5).setOrigin(0.5, 0);
  PK.PERKS[show].forEach(([name, desc, sig], b) => {
    const [sx, sy] = Y.scrolls[b], x = OX + sx - 46, y = OY + sy - 68, mine = g.perks[show] === b, dim = !won && had && !mine;
    const im = W.img(x, y, G2.scrollKey(h, PK.BRANCH_COL[b], mine), 92).setInteractive({ useHandCursor: won || (dim && show < g.rank) });
    won && W.glow(x + 46, y + 66, PK.BRANCH_COL[b], 4.4, 0.35, 91.8, 700 + b * 120);
    W.add(h.add.image(x + 46, y + 36, G2.sigilKey(h, sig, PK.BRANCH_COL[b])).setDepth(92.3).setAlpha(dim ? 0.5 : 1));
    W.t(x + 46, y + 58, name, name.length > 6 ? "tiny" : "small", INK, {}, 92.4).setOrigin(0.5, 0);
    W.t(x + 46, y + 73, desc, "tiny", INK2, { align: "center", lineSpacing: -1, wordWrap: { width: 82, useAdvancedWrap: !0 } }, 92.4).setOrigin(0.5, 0);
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
  // 갈래 (같은 갈래 넷이면)
  const c = PK.counts(g.perks);
  PK.BRANCH.forEach((n, b) => { const [sx] = Y.scrolls[b]; const o = { dark: 1, stroke: "#140e08", strokeThickness: 2 }, col = c[b] >= 4 ? "#ffe08a" : "#e8d4a8"; W.t(OX + sx, OY + 178, `${n} ${c[b]}/4`, "tiny", col, o, 92.4).setOrigin(0.5, 0), W.t(OX + sx, OY + 188, PK.SETS[b], "tiny", col, o, 92.4).setOrigin(0.5, 0); });
  // 등급별로 넘겨 보기
  if (!won) for (let i = 0; i < 6; i++) {
    const x = CX - 95 + i * 38, y = OY + 213, on = i === show, hd = g.perks[i] != null;
    const p = W.add(h.add.image(x, y, GA.plateKey(h, GU.PLATE_COL[i + 1], i + 1)).setScale(0.62).setDepth(92).setInteractive({ useHandCursor: !0 }).setAlpha(hd || on ? 1 : 0.6));
    W.t(x, y + 2, GU.RANKS[i + 1], "tiny", i === 5 ? "#ffd0d8" : "#2a1a10", {}, 92.4).setOrigin(0.5, 0.5);
    on && W.glow(x, y, 0xffe0a0, 1.2, 0.6, 91.9, 700);
    p.on("pointerdown", () => W.busy || ((W.tab = i), W.play("click"), W.render()));
  }
  // 시험관: 게임 속 사람 그림
  const id = GU.EXAM[tier], mx = OX + Y.man[0], my = OY + Y.man[1];
  W.add(h.add.ellipse(mx, my, 60, 12, 0x0a0604, 0.45).setDepth(91.6));
  K().foeEnsure(h, id);
  const key = `e_${id}`;
  if (h.textures.exists(key)) { const s = W.add(h.add.sprite(mx, my + 1, key, K().foeFrame(id, "idle", 0)).setOrigin(0.5, 1).setScale(2.5).setDepth(91.8)); let k = 0; const ev = h.time.addEvent({ delay: 160, loop: !0, callback: () => s.active ? s.setFrame(K().foeFrame(id, "idle", ++k % 8)) : ev.remove() }); W.man = s; }
  const say = W.say ?? (top ? "“더 가르칠 것이 없다.”" : won ? "“졌다. 두루마리에서 하나를 골라라.”" : can ? "“명성은 들었다. 나를 이기면 명패를 주마.”" : rest ? "“다친 데부터 낫게.”" : "“명성을 쌓고 오면 나와 겨룰 수 있다.”");
  W.img(OX + 352, OY + 250, ALB.parchKey(h, 216, 52, { seed: 61, tone: -0.03 }), 93);
  W.t(OX + 364, OY + 258, top ? "길드장 그림발드" : `시험관 ${GU.EXAM_NAME[tier]}`, "tiny", RED);
  W.t(OX + 364, OY + 272, say, "small", ALB.C.ink, { wordWrap: { width: 196, useAdvancedWrap: !0 } });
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
    h.tweens.add({ targets: o, x: R().GAME_W / 2, y: R().GAME_H / 2, scale: 3, duration: 620, ease: "Cubic.easeOut" });
  });
  h.time.delayedCall(1700, () => {
    if (!GU.rise(g, b)) return void (W.busy = 0);
    save();
    const p = W.add(h.add.image(R().GAME_W / 2, R().GAME_H / 2 + 4, GA.plateKey(h, GU.PLATE_COL[g.rank], g.rank, 2)).setDepth(124).setScale(2.2).setAlpha(0));
    h.tweens.add({ targets: p, scale: 1, alpha: 1, duration: 260, ease: "Cubic.easeIn" });
    [280, 560, 840].forEach((t, i) => h.time.delayedCall(t, () => { W.play("block", 0.8 + i * 0.2), W.play("thud", 0.7), h.cameras.main.shake(80, 0.003 + i * 0.001); h.add.particles(R().GAME_W / 2, R().GAME_H / 2, "vx_px", { speed: { min: 60, max: 190 }, lifespan: 420, quantity: 14, emitting: !1, tint: [0xfff0a0, 0xffa040], blendMode: R().Phaser.BlendModes.ADD }).setDepth(126).explode(14 + i * 8); }));
    h.time.delayedCall(880, () => { W.t(R().GAME_W / 2, R().GAME_H / 2 + 12, GU.RANKS[g.rank], "title", g.rank >= 6 ? "#ffd0d8" : "#2a1a10", { fontStyle: "bold" }, 125).setOrigin(0.5, 0.5); W.play("levelup"); });
    h.time.delayedCall(2300, () => ((W.busy = 0), (W.tab = Math.min(5, g.rank)), (W.say = `“${GU.RANKS[g.rank]}급. ${GU.PLATE[g.rank]} 명패다. 부끄럽지 않게 걸고 다녀라.”`), W.render()));
  });
}

// ══ 명패 벽 ══
export const openPlates = (sc, cl) => makeWin(sc, drawPlates, cl);
function drawPlates(W) {
  const h = W.h, g = st(), P = G2.PW, OX = Math.round((R().GAME_W - P.W) / 2), OY = Math.round((R().GAME_H - P.H) / 2);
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
