// 판매소 창 · 감정대 창
import * as IT from "../items.js";
import * as ALB from "../albkit.js";
import * as SHOP from "../shopart.js";
import * as LT from "../loot.js";
import * as GU from "../guild.js";
import * as GA from "../guildart.js";
import * as GUI from "../guildui.js";
import * as GF from "../guildface.js";
import * as GS from "../guildsheet.js";
import * as GF2 from "../guildfield.js";
import { R, rnd, sd } from "./base.js";
import { albIcon } from "./icons.js";
import { backToBag, bagKeyOf, entItem, hubSync } from "./guild.js";
import { renderBag } from "./inventory.js";
import { FZW } from "./fuse.js";
import { takeOut } from "./stash.js";
import { itemPrice, mkItem } from "./shops.js";

// ── 판매소 창 (2026-11-29 고급판): 가게 장면 — 상인 뒤 선반 · 펠트 계산대 위 판매대 12칸 · 저울 · 손종 · 장부 ──
//   물건을 올리면 저울이 기울고 동전이 쌓인다. 손종을 울리면 상인이 물건을 받아 가고 동전이 가방으로 날아간다
export const SELL_N = 15;

// 오늘의 수요 (날마다 바뀜): 이 종류는 +30%로 판다
const DEMAND_KINDS = ["weapon", "armor", "skill", "magic", "rune"], DEMAND_BONUS = 0.3;

const demandKind = () => DEMAND_KINDS[Math.floor(Date.now() / 86400000) % DEMAND_KINDS.length];

export const sellValue = (it) => (it ? Math.round(itemPrice(it) * (it.kind === demandKind() ? 1 + DEMAND_BONUS : 1)) : 0);

// 흥정: 손종을 울릴 때 저울 막대가 수평에 가까울수록 더 받는다 (최대 +20%)
const HAGGLE_MAX = 0.2, BEAM_SWING = 0.34;

export const yt = (n) => (R.fmtNum ? R.fmtNum(n) : Math.round(n).toLocaleString());

export function albSellWin(h, B, add, slotBox) {
  const sc = B.sc, fr = sc.fr, { mkText: ct } = R, ADD = R.Phaser.BlendModes.ADD;
  const AX = 4, AY = 8, AW = FZW, AH = R.GAME_H - 16;
  const WX0 = AX + 4, WY0 = AY + 22, P = (p) => [WX0 + p[0], WY0 + p[1]];
  add(h.add.image(AX, AY, ALB.darkPanelKey(h, AW, AH, 17)).setOrigin(0).setDepth(90.5));
  add(h.add.zone(AX, AY, AW, AH).setOrigin(0).setInteractive().setDepth(90.6));
  const dark = (x, y, s, col = "#e8c890", o = {}, st = "tiny") => add(ct(h, x, y, s, st, col, { ...ALB.darkStyle, ...o }).setDepth(95));
  // 철 갓: 이름 · 보유 골드
  add(h.add.image(AX + 4, AY + 4, ALB.ironKey(h, AW - 8, 16)).setOrigin(0).setDepth(91));
  dark(AX + 12, AY + 7, "판매소", "#f0d8a8", { stroke: "#140e18", strokeThickness: 1 });
  add(h.add.image(AX + AW - 60, AY + 12, "icon_gold").setDepth(92));
  dark(AX + AW - 52, AY + 7, yt(Math.floor(R.save.data.gold ?? 0)), "#ffe08a");
  const q = (fr.sellQ = fr.sellQ ?? []);
  const items = q.map((e) => entItem(fr, e));
  const n = items.filter(Boolean).length, total = items.reduce((s2, it) => s2 + (it ? sellValue(it) : 0), 0), dem = demandKind();
  // ── 가게 장면 ──
  add(h.add.image(WX0, WY0, SHOP.wallKey(h)).setOrigin(0).setDepth(91));
  const [lx, ly] = P(SHOP.S.lantern);
  add(h.add.image(lx, ly + 5, SHOP.lanternKey(h)).setOrigin(0.5, 0).setDepth(91.3));
  const lg = add(h.add.image(lx, ly + 14, "vx_glow").setTint(0xffb050).setBlendMode(ADD).setDepth(91.2).setScale(2.6).setAlpha(0.35));
  h.tweens.add({ targets: lg, alpha: 0.22, scale: 2.4, duration: 520, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  // 상인 (계산대 뒤 · 2배)
  const [mx, my] = P(SHOP.S.merchant);
  const mer = add(h.add.sprite(mx, my, "npc_trader", 0).setOrigin(0.5, 1).setScale(2.25).setFlipX(!1).setDepth(91.4));
  h.anims.exists("npc_trader_idle") && mer.play("npc_trader_idle");
  B.shMer = mer;
  add(h.add.image(WX0, WY0 + SHOP.S.counterY, SHOP.counterKey(h)).setOrigin(0).setDepth(91.6));
  // 판매대 12칸 (펠트 위)
  const L = SHOP.S.slots;
  const slotXY = (i) => [WX0 + L.x0 + (i % L.cols) * L.gap, WY0 + L.y0 + Math.floor(i / L.cols) * L.rowGap];
  for (let i = 0; i < SELL_N; i++) {
    const [x, y] = slotXY(i);
    slotBox(x, y, { where: "sellq", key: i }, { type: "sellq", key: i }, "alb");
    // 값은 칸 아래쪽 안에 (줄 사이가 좁다)
    items[i] && add(ct(h, x + 13, y + 3, yt(sellValue(items[i])), "tiny", items[i].kind === dem ? "#9cff8a" : "#ffe08a", { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(1, 0).setDepth(95.5));
  }
  B.shSlotXY = slotXY;
  // 저울 (1.5배): 물건이 오르면 막대가 좌우로 흔들린다 — 수평일 때 손종을 울리면 흥정에 이긴다
  const [sx, sy] = P(SHOP.S.scale), K = 1.5;
  add(h.add.image(sx, sy, SHOP.scaleBaseKey(h)).setOrigin(0.5, 0).setScale(K).setDepth(92));
  const by = sy + 3 * K;
  // 가운데 수평 눈금 (초록) — 바늘이 여기 오면 좋다
  n && add(h.add.rectangle(sx - 1, by - 10, 2, 5, 0x6adf5a).setOrigin(0).setDepth(92.25));
  const beam = add(h.add.image(sx, by, SHOP.scaleBeamKey(h)).setOrigin(0.5, 0.5).setScale(K).setDepth(92.2));
  const needle = add(h.add.rectangle(sx, by, 2, 9, 0xd83a2a).setOrigin(0.5, 1).setDepth(92.3));
  const pans = [-21, 21].map(() => add(h.add.image(0, 0, SHOP.scalePanKey(h)).setOrigin(0.5, 0).setScale(K).setDepth(92.1)));
  const firstIt = items.find(Boolean);
  const goods = firstIt ? add(h.add.image(0, 0, albIcon(sc, firstIt)).setScale(0.55).setDepth(92.35)) : null;
  const coinN = Math.min(7, Math.ceil(total / 60));
  const coins = Array.from({ length: coinN }, (_, k) => add(h.add.rectangle(0, 0, 8, 2, k % 2 ? 0xe8b840 : 0xffe08a).setOrigin(0.5, 0).setDepth(92.35)));
  const place = (r) => {
    beam.setRotation(r), needle.setRotation(r);
    const ends = [-21, 21].map((d) => [sx + Math.cos(r) * d * K, by + Math.sin(r) * d * K]);
    pans.forEach((pn, i) => pn.setPosition(ends[i][0], ends[i][1]));
    goods?.setPosition(ends[0][0], ends[0][1] + 9 * K);
    coins.forEach((c, k) => c.setPosition(ends[1][0], ends[1][1] + 12 * K - k * 2));
  };
  const st = { r: n ? -BEAM_SWING : 0 };
  place(st.r);
  B.shBeam = st;
  n && h.tweens.add({ targets: st, r: BEAM_SWING, duration: 650, yoyo: !0, repeat: -1, ease: "Sine.easeInOut", onUpdate: () => beam.active && place(st.r) });
  // 오늘의 수요판: 그 종류 그림 + 이름 + 덧붙는 값 (분필 글씨)
  const [b0x, b0y, b1x, b1y] = SHOP.S.board, [bxA, byA] = P([b0x, b0y]), bh = b1y - b0y;
  const bid = Object.keys(IT.BASE).find((k) => IT.BASE[k].kind === dem && !/^STONE/.test(k));
  bid && add(h.add.image(bxA + 20, byA + bh / 2, albIcon(sc, IT.makeBase(bid))).setScale(0.9).setDepth(92));
  add(ct(h, bxA + 38, byA + 7, IT.KIND_KO?.[dem] ?? dem, "tiny", "#e8eadc", { ...ALB.darkStyle }).setDepth(92.5));
  add(ct(h, bxA + 38, byA + 20, `+${Math.round(DEMAND_BONUS * 100)}%`, "small", "#f4e070", { ...ALB.darkStyle }).setDepth(92.5));
  // 손종: 물건이 오르면 살짝 흔들리며 부른다 · 누르면 판다
  const [bx, byy] = P(SHOP.S.bell);
  const bell = add(h.add.image(bx, byy + 10, SHOP.bellKey(h)).setOrigin(0.5, 1).setDepth(92.4).setInteractive({ useHandCursor: n > 0 }));
  if (n) {
    h.tweens.add({ targets: bell, angle: { from: -10, to: 10 }, duration: 140, yoyo: !0, repeat: 2, repeatDelay: 0, loop: -1, loopDelay: 1100, ease: "Sine.easeInOut" });
    const gl = add(h.add.image(bx, byy + 2, "vx_glow").setTint(0xffe08a).setBlendMode(ADD).setDepth(92.3).setScale(1.2).setAlpha(0.25));
    h.tweens.add({ targets: gl, alpha: 0.5, duration: 600, yoyo: !0, repeat: -1 });
  }
  bell.on("pointerdown", () => {
    if (!n || B.shBusy) return void (R.sound.play("block", 0.3), h.tweens.add({ targets: bell, angle: 8, duration: 70, yoyo: !0 }));
    // 흥정: 지금 막대 기울기로 덤 결정 (수평 = +20%, 끝 = 0%) — 막대는 그 자리에 멈춘다
    h.tweens.killTweensOf(st);
    const acc = Math.max(0, 1 - Math.abs(st.r) / BEAM_SWING);
    const bonus = Math.round(HAGGLE_MAX * acc * acc * 100) / 100;
    const pct = Math.round(bonus * 100);
    const t = h.add.text ? R.mkText(h, sx, by - 18, pct ? `+${pct}%` : "0%", "small", pct >= 15 ? "#9cff8a" : pct >= 5 ? "#ffe08a" : "#c8b49a", { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(0.5, 1).setDepth(132) : null;
    t && h.tweens.add({ targets: t, y: t.y - 14, alpha: 0, duration: 1100, delay: 300, onComplete: () => t.destroy() });
    ringSell(h, B, bell, bonus);
  });
  // ── 장부 (아래 양피지): 상인 한마디 · 판매대 수 · 합계 ──
  const IX = AX + 4, IY = WY0 + SHOP.SH + 4, IW = AW - 8, IH = AY + AH - 4 - IY;
  add(h.add.image(IX, IY, ALB.parchKey(h, IW, IH, { seed: 47, tone: -0.04 })).setOrigin(0).setDepth(92));
  const ink = (x, y, s, col = ALB.C.ink, st = "tiny", o = {}) => add(ct(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  ink(IX + 10, IY + 8, B.sellSay ?? "“무엇이든 사들이지. 값은 후하게 쳐주네.”", ALB.C.ink2, "tiny", { wordWrap: { width: IW - 20, useAdvancedWrap: !0 } });
  for (const o of ALB.groove(h, IX + 8, IY + 30, IW - 16, 93)) add(o);
  ink(IX + 12, IY + 40, "판매대", ALB.C.label);
  ink(IX + 62, IY + 40, `${n} / ${SELL_N}`, ALB.C.ink);
  ink(IX + 12, IY + 60, "합계", ALB.C.label);
  add(h.add.image(IX + 66, IY + 66, "icon_gold").setDepth(95));
  ink(IX + 74, IY + 56, yt(total), total ? ALB.C.ink : ALB.C.label, "body");
}

// ── 감정대 창 (2026-11-30): 감정사 앞 벨벳 계산대 — 맡은 납품 의뢰마다 놋쇠 쟁반 하나 ──
//   가방에서 그 전리품을 쟁반에 올리면 감정사가 세어 담는다(의뢰에 쌓인다). 다 차면 쟁반에 밀랍 도장 → 동전
export function guildDeliver(h, src, id) {
  const B = h.frBag, fr = B.sc.fr, q = GU.state(sd()).mine.find((z) => z.id === id), it = entItem(fr, src);
  const no = (m) => ((B.apSay = m), R.sound.play("error"));
  if (!q || src.where !== "bag" || !it) return;
  if (!LT.isLoot(it) || it.lid !== q.lid) return no("“이건 의뢰서에 적힌 물건이 아니군.”");
  if (q.have >= q.n) return no("“이 쟁반은 다 찼네. 도장만 찍으면 돼.”");
  const n = Math.min(it.count ?? 1, q.n - q.have);
  (it.count ?? 1) > n ? (it.count -= n) : takeOut(fr, src);
  q.have += n;
  B.apSay = q.have >= q.n ? "“수량도 상태도 좋아. 틀림없군.”" : `“${n}개 확인했네. ${q.n - q.have}개 더.”`;
  R.sound.play("buy"), hubSync(B.sc);
}

export function albAppraiseWin(h, B, add) {
  const { mkText } = R, ADD = R.Phaser.BlendModes.ADD, g = GU.state(sd()), A = GA.AP;
  const AX = 4, AY = 8, AW = FZW, AH = R.GAME_H - 16, WX0 = AX + 4, WY0 = AY + 22, P = (p) => [WX0 + p[0], WY0 + p[1]];
  add(h.add.image(AX, AY, ALB.darkPanelKey(h, AW, AH, 17)).setOrigin(0).setDepth(90.5));
  add(h.add.zone(AX, AY, AW, AH).setOrigin(0).setInteractive().setDepth(90.6));
  const dark = (x, y, s, col = "#e8c890", o = {}, st = "tiny") => add(mkText(h, x, y, s, st, col, { ...ALB.darkStyle, ...o }).setDepth(95));
  add(h.add.image(AX + 4, AY + 4, ALB.ironKey(h, AW - 8, 16)).setOrigin(0).setDepth(91));
  dark(AX + 12, AY + 7, "감정대", "#f0d8a8", { stroke: "#140e18", strokeThickness: 1 });
  add(h.add.image(AX + AW - 60, AY + 12, "icon_gold").setDepth(92));
  dark(AX + AW - 52, AY + 7, yt(Math.floor(R.save.data.gold ?? 0)), "#ffe08a");
  add(h.add.image(WX0, WY0, GA.appraiseWallKey(h)).setOrigin(0).setDepth(91));
  const [lx, ly] = P(A.lantern);
  add(h.add.image(lx, ly + 5, SHOP.lanternKey(h)).setOrigin(0.5, 0).setDepth(91.3));
  const lg = add(h.add.image(lx, ly + 14, "vx_glow").setTint(0xffb050).setBlendMode(ADD).setDepth(91.2).setScale(2.6).setAlpha(0.35));
  h.tweens.add({ targets: lg, alpha: 0.22, scale: 2.4, duration: 520, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  const [mx, my] = P(A.man);
  const man = add(GF.place(h, GF.appraiserKey(h), mx, my, 91.4));
  B.apMan = man;
  add(h.add.image(WX0, WY0 + A.counterY, GA.appraiseCounterKey(h)).setOrigin(0).setDepth(91.6));
  add(h.add.image(WX0 + 246, WY0 + A.counterY + 3, GA.lensKey(h)).setOrigin(0.5, 0.9).setDepth(91.9));
  // 납품 쟁반들
  const list = g.mine.filter((q) => GU.kindOf(q) === "deliver"), S = A.slots;
  list.forEach((q, i) => {
    const x = WX0 + S.x0 + (i % S.cols) * S.gx, y = WY0 + S.y0 + 8 + Math.floor(i / S.cols) * S.gy, full = GU.isReady(q);
    const tray = add(h.add.image(x, y, GA.trayKey(h)).setDepth(92).setInteractive({ useHandCursor: full }));
    B.hits.push({ x: x - 41, y: y - 25, w: 82, h: 50, type: "gdel", key: q.id });
    const key = LT.lootIcon(h, q.lid);
    const ic = add(h.add.image(x - 20, y - 9, key).setDepth(92.4));
    q.have || ic.setTint(0x1a1010).setAlpha(0.6);
    for (let k = 1; k < Math.min(4, q.have); k++) add(h.add.image(x - 20 + k * 5, y - 9 + (k % 2) * 2, key).setDepth(92.4 - k * 0.01));
    const nt = dark(x, y + 12, GS.nm(q), "#f0d8a8", { align: "center", lineSpacing: -1, wordWrap: { width: 74 } }).setOrigin(0.5, 0.5);
    void nt;
    // 쟁반에 올려 보면 아래 장부에 온 이름과 나온 곳
    tray.on("pointerover", () => B.apSayT?.active && B.apSayT.setText(`${LT.LOOT[q.lid]?.name ?? ""}, ${q.zname}`));
    tray.on("pointerout", () => B.apSayT?.active && B.apSayT.setText(B.apSay0 ?? ""));
    dark(x + 35, y - 20, `${q.have}/${q.n}`, full ? "#9cff8a" : "#ffe08a").setOrigin(1, 0);
    if (full) {
      const gl = add(h.add.image(x, y, "vx_glow").setTint(0xffe08a).setBlendMode(ADD).setDepth(91.95).setScale(2.4, 1.6).setAlpha(0.45));
      h.tweens.add({ targets: gl, alpha: 0.2, duration: 600, yoyo: !0, repeat: -1 });
      const st = add(h.add.image(x + 18, y - 2, GA.handStampKey(h)).setDepth(93).setScale(0.6));
      h.tweens.add({ targets: st, y: y - 6, duration: 380, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
      tray.on("pointerdown", () => B.apBusy || stampTray(h, B, q, x, y, st));
    }
  });
  // 장부 (아래 양피지)
  const IX = AX + 4, IY = WY0 + A.H + 4, IW = AW - 8, IH = AY + AH - 4 - IY;
  add(h.add.image(IX, IY, ALB.parchKey(h, IW, IH, { seed: 47, tone: -0.04 })).setOrigin(0).setDepth(92));
  const ink = (x, y, s, col = ALB.C.ink, st = "tiny", o = {}) => add(mkText(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  const sayT = ink(IX + 10, IY + 8, B.apSay ?? (list.length ? "“물건부터 보여 주게.”" : "“맡은 납품 의뢰가 없군. 게시판을 보고 오게.”"), ALB.C.ink2, "tiny", { wordWrap: { width: IW - 20, useAdvancedWrap: !0 } });
  (B.apSayT = sayT), (B.apSay0 = sayT.text);
  for (const o of ALB.groove(h, IX + 8, IY + 26, IW - 16, 93)) add(o);
  ink(IX + 12, IY + 36, "납품 의뢰", ALB.C.label), ink(IX + 70, IY + 36, `${list.length}`, ALB.C.ink);
  ink(IX + 12, IY + 54, "보상", ALB.C.label);
  add(h.add.image(IX + 76, IY + 59, "icon_gold").setDepth(95));
  ink(IX + 84, IY + 54, yt(list.reduce((a, q) => a + q.gold, 0)), ALB.C.ink);
  ink(IX + 140, IY + 54, "명성", ALB.C.label), ink(IX + 172, IY + 54, `+${list.reduce((a, q) => a + q.fame, 0)}`, ALB.C.ink);
}

// 쟁반에 도장: 쾅 → 밀랍 → 물건은 감정사에게, 동전은 이쪽으로
function stampTray(h, B, q, x, y, st) {
  B.apBusy = 1;
  const temp = [h.add.zone(0, 0, R.GAME_W, R.GAME_H).setOrigin(0).setInteractive().setDepth(130)];
  h.tweens.killTweensOf(st);
  st.setDepth(131);
  h.tweens.add({ targets: st, x, y: y - 34, scale: 1.15, duration: 200, ease: "Cubic.easeOut", onComplete: () => h.tweens.add({ targets: st, y: y - 12, scale: 0.9, duration: 75, ease: "Cubic.easeIn" }) });
  h.time.delayedCall(285, () => {
    R.sound.play("thud", 1), R.sound.play("block", 0.4), h.cameras.main.shake(80, 0.0025);
    temp.push(h.add.image(x, y, GA.sealKey(h, 0xa02a1a, 11)).setDepth(130.5));
    for (let k = 0; k < 4; k++) {
      const ic = h.add.image(x - 12 + k * 6, y - 4, LT.lootIcon(h, q.lid)).setDepth(130.8);
      temp.push(ic);
      h.tweens.add({ targets: ic, x: B.apMan?.x ?? x, y: (B.apMan?.y ?? y) - 34, scale: 0.4, alpha: 0.2, duration: 320, delay: 180 + k * 50, ease: "Cubic.easeIn" });
    }
  });
  h.time.delayedCall(760, () => {
    R.sound.play("coinBig");
    GUI.coins({ h }, B.apMan?.x ?? x, (B.apMan?.y ?? y) - 20, x, y, q.gold);
  });
  h.time.delayedCall(1650, () => {
    for (const o of temp) o.active && o.destroy();
    B.apBusy = 0;
    const g = GU.state(sd()), r = GU.complete(g, q.id);
    if (r) {
      R.save.data.gold = (R.save.data.gold ?? 0) + r.gold;
      r.next || GF2.rewardKeys(r.q).forEach((k) => { const it = mkItem(k); it && B.sc.fr && (backToBag(B.sc.fr, it) || sd().owned.push(bagKeyOf(sd(), it))); });
      B.apSay = r.next ? "“다음 부탁이 적혀 있군.”" : g.pick ? "“첫 의뢰를 마쳤군. 접수대에 들러 보게.”" : `“${yt(r.gold)} 골드일세. 명성도 ${r.fame} 올랐네.”`;
      B.sc.fr && hubSync(B.sc);
      R.save.write();
    }
    h.frBag && renderBag(h);
  });
}

// 손종을 울려 판다: 딸랑 → 상인이 물건을 받아 가고 → 동전이 가방으로
function ringSell(h, B, bell, bonus = 0) {
  const sc = B.sc, fr = sc.fr, q = fr.sellQ ?? [], ADD = R.Phaser.BlendModes.ADD;
  const its = q.map((e) => entItem(fr, e));
  if (!its.some(Boolean)) return void R.sound.play("error");
  B.shBusy = 1;
  const block = h.add.zone(0, 0, R.GAME_W, R.GAME_H).setOrigin(0).setInteractive().setDepth(130), temp = [block];
  h.tweens.killTweensOf(bell);
  bell.setAngle(0);
  h.tweens.add({ targets: bell, angle: { from: -22, to: 22 }, duration: 90, yoyo: !0, repeat: 3 });
  R.sound.play("block", 1.2);
  h.time.delayedCall(140, () => R.sound.play("block", 0.8));
  const mer = B.shMer, mx = mer?.x ?? 140, my = (mer?.y ?? 140) - 40;
  // 상인이 끄덕 · 물건을 받아 간다
  h.time.delayedCall(260, () => {
    mer?.active && h.tweens.add({ targets: mer, y: mer.y - 4, duration: 110, yoyo: !0, repeat: 1 });
    its.forEach((it, i) => {
      if (!it) return;
      const [x, y] = B.shSlotXY(i);
      const ic = h.add.image(x, y, albIcon(sc, it)).setDepth(131);
      temp.push(ic);
      h.tweens.add({ targets: ic, x: mx, y: my, scale: 0.3, alpha: 0.3, duration: 320, delay: i * 25, ease: "Cubic.easeIn" });
    });
  });
  // 동전이 상인에게서 가방(오른쪽 위 골드)으로
  h.time.delayedCall(700, () => {
    R.sound.play("coinBig");
    for (let i = 0; i < 18; i++) {
      const c = h.add.image(mx + rnd(-10, 10), my + rnd(-6, 6), "icon_gold").setDepth(131);
      temp.push(c);
      h.tweens.add({ targets: c, x: R.GAME_W - 160 + rnd(-6, 6), y: 64 + rnd(-4, 4), duration: 420 + i * 18, ease: "Cubic.easeIn", onComplete: () => c.setVisible(!1) });
    }
    const fl = h.add.image(mx, my, "vx_glow").setTint(0xffe08a).setBlendMode(ADD).setDepth(131).setScale(2).setAlpha(0.7);
    temp.push(fl);
    h.tweens.add({ targets: fl, scale: 5, alpha: 0, duration: 450 });
  });
  h.time.delayedCall(1250, () => {
    for (const o of temp) o.active && o.destroy();
    B.shBusy = 0;
    h.frBag && sellQueued(h, bonus);
  });
}

function sellQueued(h, bonus = 0) {
  const B = h.frBag, sc = B.sc, fr = sc.fr, q = fr.sellQ ?? [];
  const items = q.map((e) => entItem(fr, e)).filter(Boolean);
  if (!items.length) return void R.sound.play("error");
  let gold = 0;
  for (const it of items) gold += sellValue(it);
  gold = Math.round(gold * (1 + bonus));
  fr.sellQ = [];
  R.save.data.gold = (R.save.data.gold ?? 0) + gold;
  hubSync(sc);
  R.sound.play("coin");
  const pct = Math.round(bonus * 100);
  B.sellSay = pct >= 15 ? `“허허, 흥정 솜씨가 좋군. ${yt(gold)} 골드 쳐주지.”` : pct >= 5 ? `“좋아, ${yt(gold)} 골드에 사지.”` : `“${items.length > 1 ? `${items.length}개` : items[0].name}, ${yt(gold)} 골드일세.”`;
  renderBag(h);
}

// 풀무질: 4장을 오가며 바람 → 불이 잠깐 커진다
export function pumpBellows(h, B, n = 1) {
  const bel = B.fzBellows;
  if (!bel?.active) return;
  let k = 0;
  const seq = [1, 2, 3, 3, 2, 1, 0];
  const step = () => {
    if (!bel.active) return;
    bel.setFrame(seq[k % seq.length]);
    if (seq[k % seq.length] === 3 && k % seq.length === 3) {
      R.sound.play("dash", 0.35);
      const g = B.fzGlow;
      g?.active && h.tweens.add({ targets: g, scale: g.scale * 1.35, alpha: Math.min(1, g.alpha * 1.8), duration: 120, yoyo: !0 });
      B.altar && h.add.particles(B.altar.x, B.altar.y + 26, "vx_px", { x: { min: -22, max: 22 }, speedY: { min: -140, max: -60 }, speedX: { min: -30, max: 30 }, lifespan: 600, quantity: 14, emitting: !1, tint: [0xffe080, 0xff8a30], blendMode: R.Phaser.BlendModes.ADD }).setDepth(96).explode(14);
    }
    if (++k < seq.length * n) h.time.delayedCall(45, step);
  };
  step();
}
