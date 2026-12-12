// 융합로 창
import * as ALB from "../albkit.js";
import * as FZ2 from "../furnace.js";
import { R, elColor } from "./base.js";
import { albIcon, isStone } from "./icons.js";
import { rarCss } from "./loot.js";
import { entItem } from "./guild.js";
import { albBadges, cut, renderBag } from "./inventory.js";
import { pumpBellows } from "./sell.js";
import { drawInfoRows, itemInfo } from "./iteminfo.js";
import { doFuse, setHover } from "./stash.js";

// ── 융합로 창 (2026-11-29 고급판): 가방과 짝을 이루는 왼쪽 세로 창 ──
//   위: 철 갓(이름 · 융합석 보유 수) → 대장간 장면(furnace.js: 벽감 재료 둘 · 위 깔때기 셋째 재료 · 불 속 결과물 · 도가니 융합석 · 풀무 · 모루)
//   아래: 결과 정보판(이름 · 종류 · 속성 · 티어 · 재료) + 융합 단추
//   불은 상태마다 다르다: 빈 화덕 → 재료 하나 → 조합이 맞음 → 융합석까지(준비) / 전설 셋(푸른 불) / 안 맞는 조합(검은 연기)
//   풀무를 누르면 불이 확 일어난다. 융합: 재료가 홈을 따라 불로 → 융합석이 녹고 → 망치질 세 번 → 결과물이 솟아오른다
export const FZW = 276;

export function albAltar(h, B, add, slotBox, res, WX, bottom) {
  const sc = B.sc, fr = sc.fr, { mkText } = R;
  const ADD = R.Phaser.BlendModes.ADD;
  const AX = 4, AY = 8, AW = FZW, AH = R.GAME_H - 16;
  const WLX = AX + 4, WLY = AY + 22; // 벽 그림 왼쪽 위
  const P = (p) => [WLX + p[0], WLY + p[1]];
  B.albAltarTop = R.GAME_H;
  add(h.add.image(AX, AY, ALB.darkPanelKey(h, AW, AH, 13)).setOrigin(0).setDepth(90.5));
  add(h.add.zone(AX, AY, AW, AH).setOrigin(0).setInteractive().setDepth(90.6));
  const dark = (x, y, s, col = "#e8c890", o = {}, st = "tiny") => add(mkText(h, x, y, s, st, col, { ...ALB.darkStyle, ...o }).setDepth(95));
  const ok = res && !res.err;
  const stIt = entItem(fr, B.forge[3]);
  // 다 된 물건이 결과 자리에 놓여 있으면, 꺼내 가거나 재료로 다시 올릴 때까지 새 융합은 못 한다
  const outUsed = B.forge.some((e) => e?.where === "out"), outHere = fr.fzOut && !outUsed;
  const lit = ok && isStone(stIt) && !outHere;
  const mats = [0, 1, 2].filter((i) => B.forge[i]).length;
  const legend = ok && mats === 3;
  // 망치질 횟수: 올린 재료·융합석이 바뀌면 처음부터 (세 번째에 완성)
  const fzKey = (ok ? B.resKey : "") + "|" + (lit ? 1 : 0);
  B.fzKey !== fzKey && ((B.fzKey = fzKey), (B.fzHits = 0));
  const state = B.fzFlare || (lit && B.fzHits > 0) ? (legend ? "flareL" : "flare") : res?.err ? "bad" : lit ? (legend ? "legend" : "lit") : ok ? (legend ? "legend" : "warm") : mats ? "low" : "idle";
  // ── 철 갓: 이름 · 융합석 보유 ──
  add(h.add.image(AX + 4, AY + 4, ALB.ironKey(h, AW - 8, 16)).setOrigin(0).setDepth(91));
  dark(AX + 12, AY + 7, "융합로", "#f0d8a8", { stroke: "#140e18", strokeThickness: 1 });
  const have = fr.bag.filter(isStone).reduce((a, s) => a + (s.count ?? 1), 0) + (stIt && !fr.bag.includes(stIt) ? stIt.count ?? 1 : 0);
  add(h.add.image(AX + AW - 50, AY + 12, "vx_glow").setTint(0x8ad0f0).setBlendMode(ADD).setScale(0.5).setAlpha(0.7).setDepth(91.5));
  add(h.add.rectangle(AX + AW - 53, AY + 9, 5, 6, 0x8ad0f0).setOrigin(0).setDepth(92)).setStrokeStyle(1, 0x1a3040);
  dark(AX + AW - 44, AY + 7, `융합석 ${have}`, have ? "#bfe6f8" : "#8a7a6a");
  // ── 대장간 장면 ──
  add(h.add.image(WLX, WLY, FZ2.wallKey(h)).setOrigin(0).setDepth(91));
  const [mcx, mtop] = P([FZ2.G.cx, FZ2.G.mTop]);
  const fire = add(h.add.sprite(mcx - FZ2.G.mR, mtop, FZ2.fireKey(h, state), 0).setOrigin(0).setDepth(91.2));
  fire.play(FZ2.fireAnim(h, state));
  B.fzFire = fire;
  // 불빛 · 불티 (상태에 따라)
  const heat = { idle: 0.2, low: 0.45, warm: 0.65, lit: 0.9, legend: 0.9, bad: 0.3, flare: 1.3, flareL: 1.3 }[state];
  const fireCol = state.startsWith("legend") || state === "flareL" ? 0x7ab8ff : state === "bad" ? 0x8a6a50 : 0xff7020;
  const [rx, ry] = P(FZ2.G.result);
  const g1 = add(h.add.image(rx, ry + 8, "vx_glow").setTint(fireCol).setBlendMode(ADD).setDepth(91.4).setScale(2.2 + heat * 2.4).setAlpha(0.18 + heat * 0.3));
  h.tweens.add({ targets: g1, alpha: g1.alpha * 0.6, scale: g1.scale * 0.93, duration: 380 + Math.random() * 200, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  B.fzGlow = g1;
  heat > 0.3 && add(h.add.particles(rx, ry + 30, "vx_px", { x: { min: -26, max: 26 }, speedY: { min: -30 - heat * 50, max: -12 }, speedX: { min: -10, max: 10 }, lifespan: { min: 500, max: 1100 }, frequency: 140 / heat, tint: state.includes("egend") || state === "flareL" ? [0xe8f8ff, 0x8ab8ff] : [0xffd060, 0xff8a30, 0xff5a1a], alpha: { start: 1, end: 0 }, blendMode: ADD }).setDepth(92));
  // 안 맞는 조합: 검은 연기가 입구에서 피어오른다
  state === "bad" && add(h.add.particles(rx, mtop + 6, "vx_px", { x: { min: -14, max: 14 }, speedY: { min: -26, max: -10 }, speedX: { min: -6, max: 6 }, lifespan: 1600, frequency: 70, scale: { start: 2.2, end: 4.5 }, tint: [0x2a2624, 0x46403c], alpha: { start: 0.55, end: 0 } }).setDepth(92));
  // 숯불 (도가니 밑): 늘 은은히
  const [pcx, pcy] = P(FZ2.G.pot);
  const g2 = add(h.add.image(pcx, pcy + 20, "vx_glow").setTint(0xff6a20).setBlendMode(ADD).setDepth(91.3).setScale(2.6, 0.9).setAlpha(0.35));
  h.tweens.add({ targets: g2, alpha: 0.18, duration: 700, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  // 재료가 오른 벽감의 홈에 불이 흐른다
  const chan = (i, side) => {
    if (!B.forge[i]) return;
    const [nx, ny] = P(side ? FZ2.G.right : FZ2.G.left), x0 = side ? mcx + FZ2.G.mR + 8 : nx + 25, x1 = side ? nx - 25 : mcx - FZ2.G.mR - 8;
    const r = add(h.add.rectangle(x0, ny - 1, x1 - x0, 2, state === "bad" ? 0x8a5a3a : fireCol, 0.9).setOrigin(0).setBlendMode(ADD).setDepth(91.6));
    h.tweens.add({ targets: r, alpha: 0.45, duration: 500, yoyo: !0, repeat: -1 });
  };
  chan(0, 0), chan(1, 1);
  // 칸: 0 왼쪽 벽감 · 1 오른쪽 벽감 · 2 위 깔때기(전설) · 3 도가니(융합석)
  const [lx, ly] = P(FZ2.G.left), [qx, qy] = P(FZ2.G.right), [hx, hy] = P(FZ2.G.hopper);
  slotBox(lx, ly, { where: "forge", key: 0 }, { type: "forge", key: 0 }, "alb");
  slotBox(qx, qy, { where: "forge", key: 1 }, { type: "forge", key: 1 }, "alb");
  B.opts.legend && slotBox(hx, hy, { where: "forge", key: 2 }, { type: "forge", key: 2 }, "alb");
  stIt && add(h.add.image(pcx, pcy - 2, "vx_glow").setTint(0x8ad0f0).setBlendMode(ADD).setDepth(92.5).setScale(1.5).setAlpha(0.6));
  slotBox(pcx, pcy - 2, { where: "forge", key: 3 }, { type: "forge", key: 3 }, "alb");
  // 불 속 결과물 (떠오르며 일렁임) — 융합석이 없으면 흐리게
  const rb = outHere ? { on() {} } : add(h.add.zone(rx - 17, ry - 17, 34, 34).setOrigin(0).setDepth(93).setInteractive());
  rb.on("pointerover", () => ok && !B.hover?.res && setHover(h, { res: 1, it: res.item }));
  rb.on("pointerout", () => B.hover?.res && setHover(h, null));
  if (outHere) {
    // 다 된 물건: 불 앞에 놓인 진짜 칸 (끌어서 가방·장비 칸으로, 우클릭이면 가방 빈 칸으로)
    const g = add(h.add.image(rx, ry, "vx_glow").setTint(fr.fzOut.el ? elColor(fr.fzOut.el) : 0xffe0a0).setBlendMode(ADD).setDepth(92.8).setScale(1.5).setAlpha(0.7));
    h.tweens.add({ targets: g, alpha: 0.35, scale: 1.8, duration: 700, yoyo: !0, repeat: -1 });
    slotBox(rx, ry, { where: "out", key: 0 }, { type: "out", key: 0 }, "alb");
  } else if (ok && !B.fzFlare) {
    const g = add(h.add.image(rx, ry, "vx_glow").setTint(res.item.el ? elColor(res.item.el) : 0xffe0a0).setBlendMode(ADD).setDepth(93).setScale(1.3).setAlpha(lit ? 0.85 : 0.4));
    h.tweens.add({ targets: g, alpha: g.alpha * 0.45, scale: 1.65, duration: 650, yoyo: !0, repeat: -1 });
    // 미리보기도 칸 안에 (불 속에 아이콘만 떠 있지 않게)
    add(h.add.image(rx, ry, ALB.slotKey("alb", !1, res.item)).setDepth(93.5).setAlpha(lit ? 1 : 0.75));
    add(h.add.image(rx, ry, albIcon(sc, res.item)).setDepth(94).setAlpha(lit ? 1 : 0.5));
    for (const o of albBadges(h, rx, ry, res.item)) add(o.setAlpha(lit ? 1 : 0.5));
  }
  B.altar = { x: rx, y: ry };
  // 풀무: 누르면 바람 → 불이 확 (꾸밈 기믹)
  const [bx, by] = P(FZ2.G.bellows);
  const bel = add(h.add.sprite(bx, by, FZ2.bellowsKey(h), 0).setOrigin(0).setDepth(92.2).setInteractive({ useHandCursor: !0 }));
  B.fzBellows = bel;
  bel.on("pointerdown", () => !B.fzBusy && pumpBellows(h, B, 1));
  // 모루 + 망치: 준비되면 망치가 들썩이고, 모루를 누르면 내리친다 (세 번째에 완성 · 2026-11-29 단추 대신)
  const [ax, ay] = P(FZ2.G.anvil);
  add(h.add.image(ax, ay, FZ2.anvilKey(h)).setOrigin(0).setDepth(92.2));
  const ham = add(h.add.image(ax + 30, ay + 2, FZ2.hammerKey(h)).setOrigin(0, 0.5).setDepth(92.4).setAngle(B.fzHits ? -14 : -8));
  B.fzHammer = ham;
  if (lit) {
    h.tweens.add({ targets: ham, angle: -22, duration: 420, yoyo: !0, repeat: -1, repeatDelay: 700, ease: "Sine.easeInOut" });
    const sh = add(h.add.image(ax + 50, ay + 4, "vx_glow").setTint(legend ? 0x9ac8ff : 0xffc060).setBlendMode(ADD).setDepth(92.3).setScale(1.2, 0.6).setAlpha(0));
    h.tweens.add({ targets: sh, alpha: 0.5, duration: 420, yoyo: !0, repeat: -1, repeatDelay: 700, ease: "Sine.easeInOut" });
  }
  const hz = add(h.add.zone(ax - 4, ay - 14, FZ2.ANV_W + 8, FZ2.ANV_H + 14).setOrigin(0).setDepth(93.5).setInteractive({ useHandCursor: lit }));
  hz.on("pointerdown", () => (lit && !B.fzBusy ? strikeAnvil(h, B, res, stIt, legend) : !B.fzBusy && tapAnvil(h, B)));
  // ── 결과 정보판 (칸 테두리 없이 아이콘만) ──
  const IX = AX + 4, IY = WLY + FZ2.FH + 4, IW = AW - 8, IH = AY + AH - 4 - IY;
  add(h.add.image(IX, IY, ALB.parchKey(h, IW, IH, { seed: 41, tone: -0.04 })).setOrigin(0).setDepth(92));
  const ink = (x, y, s, col = ALB.C.ink, st = "tiny", o = {}) => add(mkText(h, x, y, s, st, col, { ...ALB.inkStyle, ...o }).setDepth(95));
  const SX = IX + 22, SY = IY + 22;
  // 정보판: 새 조합 미리보기, 없으면 결과 자리에 놓인 다 된 물건
  const shown = ok && !outHere ? res.item : outHere ? fr.fzOut : null, full = outHere || lit;
  if (shown) {
    // 물건이 있을 때만 칸 테두리 (빈 칸은 그리지 않는다)
    add(h.add.image(SX, SY, ALB.slotKey("alb", !1, shown)).setDepth(93));
    add(h.add.image(SX, SY, albIcon(sc, shown)).setDepth(94).setAlpha(full ? 1 : 0.55));
    for (const o of albBadges(h, SX, SY, shown)) add(o.setAlpha(full ? 1 : 0.55));
    ink(IX + 42, IY + 9, cut(shown.name, 16), rarCss(shown), "small");
    const info = itemInfo(sc, shown);
    const t = (x, y, s, col, o = {}) => ink(x, y, s, col, "tiny", o);
    drawInfoRows(t, info.rows.slice(0, 5), IX + 42, IY + 25, IW - 50, ALB.C.label, ALB.C.ink, 34);
  } else if (res?.err && !outHere) ink(IX + 12, IY + 12, res.err, ALB.C.inkRed ?? "#a02a1a", "tiny", { wordWrap: { width: IW - 24, useAdvancedWrap: !0 } });
}

// 준비 안 됐을 때 모루를 치면: 둔한 쇳소리만
function tapAnvil(h, B) {
  const ham = B.fzHammer;
  if (!ham?.active) return;
  h.tweens.killTweensOf(ham);
  h.tweens.add({ targets: ham, angle: -30, duration: 90, yoyo: !0, onComplete: () => R.sound.play("thud", 0.3) });
}

// 망치질 한 번: 내리쳐 불티 · 쇠 울림 · 불이 더 달아오름. 세 번째에 재료가 불 속으로 → 완성
function strikeAnvil(h, B, res, st, legend) {
  B.fzBusy = 1;
  const ADD = R.Phaser.BlendModes.ADD, sc = B.sc, fr = sc.fr, ham = B.fzHammer, n = (B.fzHits ?? 0) + 1;
  // 망치 모양은 트윈으로만 (창이 다시 그려져도 타격은 타이머로 이어진다)
  const hx = ham.x + 30, hy = ham.y + 4;
  h.tweens.killTweensOf(ham);
  h.tweens.add({ targets: ham, angle: -72, duration: 110, ease: "Cubic.easeOut", onComplete: () => ham.active && h.tweens.add({ targets: ham, angle: 4, duration: 65, ease: "Cubic.easeIn" }) });
  h.time.delayedCall(175, () => {
    {
      if (!h.frBag) return void (B.fzBusy = 0);
      const tx = B.altar.x, ty = B.altar.y;
      // 꾸밈 (소리 · 불티 · 흔들림 · 불빛 · 풀무) — 하나가 실패해도 망치질은 이어진다
      try {
        R.sound.play("block", 0.7 + n * 0.15), R.sound.play("thud", 0.5 + n * 0.1);
        h.add.particles(hx, hy, "vx_px", { speed: { min: 60, max: 150 + n * 50 }, angle: { min: 190, max: 350 }, gravityY: 400, lifespan: 420, quantity: 8 + n * 6, emitting: !1, tint: legend ? [0xe8f8ff, 0x9ac8ff] : [0xfff0a0, 0xffa040], blendMode: ADD }).setDepth(131).explode(8 + n * 6);
        h.cameras.main.shake(60 + n * 30, 0.002 + n * 0.0012);
        const fl = h.add.image(tx, ty, "vx_glow").setTint(legend ? 0x9ac8ff : 0xffa040).setBlendMode(ADD).setDepth(131).setScale(1.5 + n).setAlpha(0.75);
        h.tweens.add({ targets: fl, scale: 3 + n * 1.6, alpha: 0, duration: 420, onComplete: () => fl.destroy() });
        pumpBellows(h, B, 1);
      } catch (e) {}
      if (n < 3) {
        B.fzHits = n;
        h.time.delayedCall(140, () => ((B.fzBusy = 0), h.frBag && renderBag(h)));
        return;
      }
      // 세 번째: 재료 · 융합석이 불 속으로 빨려 들어가고 → 완성
      const block = h.add.zone(0, 0, R.GAME_W, R.GAME_H).setOrigin(0).setInteractive().setDepth(130), temp = [block];
      try {
      R.sound.play("explosion", 0.4), R.sound.play("magic", 0.6);
      for (const s of B.slots) {
        if (s.e.where !== "forge" || !s.it || (s.e.key === 3 && (s.it.count ?? 1) > 1)) continue;
        const ic = h.add.image(s.bg.x, s.bg.y, albIcon(sc, s.it)).setDepth(131);
        temp.push(ic);
        s.bg.setAlpha(0.3);
        h.tweens.add({ targets: ic, x: tx, y: ty + 6, scale: 0.35, alpha: 0.2, duration: 320, ease: "Cubic.easeIn" });
      }
      // 남는 융합석은 도가니에 두고 한 알만 불 속으로
      const sl = B.slots.find((s) => s.e.where === "forge" && s.e.key === 3);
      if (sl?.it && (sl.it.count ?? 1) > 1) {
        const ic = h.add.image(sl.bg.x, sl.bg.y, albIcon(sc, sl.it)).setDepth(131).setScale(0.6);
        temp.push(ic);
        h.tweens.add({ targets: ic, x: tx, y: ty + 6, scale: 0.25, alpha: 0.2, duration: 320, ease: "Cubic.easeIn" });
      }
      } catch (e) {}
      h.time.delayedCall(380, () => {
        for (const o of temp) o.active && o.destroy();
        B.fzBusy = 0;
        B.fzHits = 0;
        if (!h.frBag) return;
        const live = entItem(fr, B.forge[3]), keep = (live?.count ?? 1) > 1 ? B.forge[3] : null;
        B.sel = B.forge.slice(0, 3).filter(Boolean).map((e) => ({ ...e, item: entItem(fr, e) }));
        B.forge = [null, null, null, keep];
        B.hover = null;
        doFuse(h, res.item, live ?? st);
        revealForged(h, B, fr.fzOut);
      });
    }
  });
}

// ── 첫 사용 연출 (5단계 5-3): 다 된 물건이 불 속에서 하얗게 달았다가 붉게, 다시 제 빛으로 식으며 모양을 드러내고 이름이 한 글자씩 새겨진다
//   처음 만든 조합이면 길고 크게(김 · 망치 울림), 이미 만든 적 있으면 짧게 — 본 조합은 save.fzSeen
const mixC = (a, b, t) => { const c = (s) => [(a >> s) & 255, (b >> s) & 255]; return [16, 8, 0].reduce((v, sh) => { const [x, y] = c(sh); return v | (Math.round(x + (y - x) * t) << sh); }, 0); };
export function revealForged(h, B, it) {
  if (!it || !B.altar || !h.frBag) return;
  const sd = R.save?.data, seen = sd ? (sd.fzSeen ??= {}) : {}, key = it.fz ?? it.id, first = !seen[key];
  seen[key] = 1;
  const { x, y } = B.altar, T = first ? 1500 : 650, ADD = R.Phaser.BlendModes.ADD, sc = B.sc, objs = [];
  const keep = (o) => (objs.push(o), o);
  const ic = keep(h.add.image(x, y, albIcon(sc, it)).setDepth(136).setScale(first ? 1.7 : 1.25).setTint(0xff5a18));
  const hot = keep(h.add.image(x, y, albIcon(sc, it)).setDepth(137).setScale(ic.scale).setTintFill(0xfff6d8).setBlendMode(ADD));
  const glow = keep(h.add.image(x, y, "vx_glow").setDepth(135).setTint(0xff7a30).setBlendMode(ADD).setScale(first ? 3.2 : 2.2).setAlpha(0.8));
  // 식으며 오르는 김
  first && keep(h.add.particles(x, y - 6, "vx_px", { x: { min: -14, max: 14 }, speedY: { min: -40, max: -18 }, speedX: { min: -8, max: 8 }, lifespan: { min: 600, max: 1100 }, frequency: 45, scale: { start: 1.5, end: 3.5 }, alpha: { start: 0.55, end: 0 }, tint: [0xd8d8d8, 0xb8b8c0], duration: T * 0.8 }).setDepth(138));
  R.sound.play("magic", first ? 0.5 : 0.3);
  h.tweens.addCounter({ from: 0, to: 1, duration: T, ease: "Sine.easeOut", onUpdate: (tw) => {
    const v = tw.getValue();
    hot.active && hot.setAlpha(Math.max(0, 1 - v * 2.2));
    ic.active && ic.setTint(mixC(0xff5a18, 0xffffff, Math.min(1, v * 1.15)));
    glow.active && glow.setAlpha(0.8 * (1 - v)).setTint(mixC(0xff7a30, 0xffc890, v));
  }, onComplete: () => ic.active && (ic.clearTint(), first && R.sound.play("block", 0.6)) });
  // 이름 각인: 한 글자씩 금빛으로 (처음이면 글자마다 작은 망치 소리)
  const name = String(it.name ?? ""), tx = keep(R.mkText(h, x, y + (first ? 56 : 50), "", first ? "body" : "small", "#ffe6a8", { ...ALB.darkStyle, stroke: "#1a0c04", strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(139));
  const step = first ? 70 : 30;
  [...name].forEach((ch, i) => h.time.delayedCall(T * 0.45 + i * step, () => { if (!tx.active) return; tx.setText(name.slice(0, i + 1)); first && i % 2 === 0 && R.sound.play("block", 0.15); }));
  h.time.delayedCall(T * 0.45 + name.length * step + (first ? 1100 : 500), () => objs.forEach((o) => o.active && h.tweens.add({ targets: o, alpha: 0, duration: 260, onComplete: () => o.destroy() })));
}
