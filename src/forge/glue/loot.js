// 보물 상자 · 상자 전리품 창 · 떨어진 물건 줍기
import * as IT from "../items.js";
import { autoPick } from "../touch.js";
import * as SND from "../sndgame.js";
import * as CHS from "../chests.js";
import * as ALB from "../albkit.js";
import * as LT from "../loot.js";
import * as CHA from "../chestart.js";
import * as BAL from "../balance.js";
import { R, dist2, rnd, sd } from "./base.js";
import { albIcon, isStone, mkStone, sameStack, stackIn } from "./icons.js";
import { backToBag, closeBag, openBagOn } from "./guild.js";
import { albBtn, renderBag } from "./inventory.js";
import { sellValue } from "./sell.js";
import { noteFound } from "./shops.js";
import { playerLayer } from "./foes.js";
import { zoneOfPlayer } from "./zonesys.js";

// 보물 상자: 등급별 아이템 (하드: 0: 25% 1개, 1: 60% 1개, 2: 1개 + 60% 융합석)
// ── 보물 상자 ────────────────────────────────────────
// 등급별 보상: 아이템(확률 목록) · 한 등급 위 아이템이 나올 확률 · 융합석(정수 + 남은 확률) · 재료 [최소, 최대] · 골드
const CHEST_LOOT = [
  { items: [0.4], up: 0, stones: 0.2, mats: [1, 2], gold: 90 },
  { items: [0.85], up: 0.15, stones: 0.5, mats: [2, 4], gold: 220 },
  { items: [1, 0.4], up: 0.3, stones: 1, mats: [4, 6], gold: 480 },
  { items: [1, 1, 0.4], up: 0.5, stones: 2, mats: [7, 10], gold: 1000 },
];

// 상자 물체 (2026-11-29 알비온식): F를 누르고 있으면 열린다 (나무 1.5 · 철 3 · 황금 5 · 전설 8초).
//   움직이거나 맞거나 F를 놓으면 끊긴다. 열리면 상자 창에서 골라 가져간다 — 남은 건 상자에 그대로 (다시 F로 연다)
//   o.camp: 지키는 무리 — 그 무리가 살아 있는 동안 사슬로 잠겨 있다
const CHEST_T = [1.5, 3, 5, 8];
const CHEST_SCALE = [0.8, 1.25, 1, 1]; // 황금 · 전설은 큰 그림을 그대로(늘리지 않음) — 보이는 크기는 32×28의 약 1.8 · 2.6배

export function chestObj(sc, evm, st, x, y, tier, after, o = {}) {
  tier = Math.max(0, Math.min(3, tier | 0));
  const col = CHS.TIER_COLOR[tier], name = CHS.TIER_NAME[tier];
  const ADD = R.Phaser.BlendModes.ADD;
  // 상자 크기: 등급마다 크게 다르다 (12/11 — 나무 작은 궤 → 전설 큰 궤)
  const CS = CHEST_SCALE[tier], VS = [0.8, 1.25, 1.8, 2.2][tier], RW = 44 * Math.max(1, VS / 1.25), BY = Math.round(14 + 21 * VS);
  const glow = sc.add.image(x, y - 14 * VS, "vx_glow").setTint(col).setBlendMode(ADD).setDepth(5).setAlpha(0).setScale((0.7 + tier * 0.18) * VS);
  const spr = sc.add.sprite(x, y + 1, `fr_chest${tier}`, st.opened ? 3 : 0).setOrigin(0.5, 1).setScale(CS).setDepth(6);
  const bar = sc.add.graphics().setDepth(40);
  const v = { chunk: null, x, y, sprites: [spr, glow, bar], alive: !0 };
  const guards = () => (o.camp ? (sc.enemies ?? []).filter((e) => !e.dead && !e.removed && e.opts?.camp === o.camp && Math.hypot(e.cx - x, e.body.y - y) < 420).length : 0);
  let sealed = !st.opened && guards() > 0, chk = 0, fxT = 0, t = 0, openT = -1, ch = null;
  const left = () => (st.contents ?? []).filter(Boolean).length;
  // 다 턴 상자는 상호작용 표시를 띄우지 않는다 (남은 개수 글도 없다)
  const setPrompt = () => (v.prompt = st.opened ? (left() ? name : void 0) : sealed ? `잠김 · ${name}` : name);
  !st.opened && spr.setFrame(sealed ? 4 : 0);
  setPrompt();
  const stop = () => {
    ch = null;
    bar.clear();
    spr.setPosition(x, y + 1);
    setPrompt();
  };
  v.update = (dt) => {
    t += dt;
    if (openT >= 0) {
      openT += dt;
      spr.setFrame(openT < 0.12 ? 1 : openT < 2.4 ? 2 : 3);
      glow.setAlpha(Math.max(0, 0.9 - openT * 0.35));
      setPrompt(); // 다 털면 상호작용 표시가 사라진다
      return;
    }
    // 여는 중: F를 쥐고 · 가까이 · 안 맞고 · 안 움직여야
    if (ch) {
      const p = sc.player;
      if (!p || p.dead || !sc.frPickHeld || Math.abs(p.cx - ch.px) > 6 || Math.abs(p.cx - x) > RW || p.hp < ch.hp) return void (stop(), R.sound.play("error", 0.4));
      ch.t += dt;
      p.chestT = 0.15; // 주인공 상자 여는 동작 (hero.js)
      const f = Math.min(1, ch.t / ch.dur), W = 34;
      bar.clear();
      bar.fillStyle(0x0a0808, 0.85).fillRect(x - W / 2 - 1, y - BY, W + 2, 5);
      bar.fillStyle(col, 1).fillRect(x - W / 2, y - BY + 1, W * f, 3);
      bar.fillStyle(0xffffff, 0.4).fillRect(x - W / 2, y - BY + 1, W * f, 1);
      // 상자가 덜컹거리고 빛이 점점 세진다
      spr.setPosition(x + (Math.random() - 0.5) * (1 + f * 2) * Math.max(1, VS / 1.5), y + 1);
      glow.setAlpha(0.2 + f * 0.6);
      (ch.tick -= dt) <= 0 && ((ch.tick = 0.45 - f * 0.25), R.sound.play("click", 0.3 + f * 0.4), sc.fx.burst("glow", x + (Math.random() - 0.5) * 18, y - 8 - Math.random() * 10, 2, col));
      if (ch.t >= ch.dur) (stop(), openNow());
      return;
    }
    if (st.opened) return void setPrompt(); // 상자 창에서 꺼내 가면 바로 반영
    if ((chk -= dt) <= 0) {
      chk = 0.25;
      const s2 = guards() > 0;
      if (sealed && !s2) {
        sc.fx.burst("chunk", x, y - 12, 10, 0x9a9aa4);
        sc.fx.burst("glow", x, y - 12, 14, col);
        R.sound.play("open");
      }
      sealed !== s2 && ((sealed = s2), spr.setFrame(sealed ? 4 : 0), setPrompt());
    }
    glow.setAlpha(sealed ? 0.18 + 0.08 * Math.sin(t * 3) : (0.12 + tier * 0.1) * (0.75 + 0.25 * Math.sin(t * 2.4)));
    sealed && glow.setTint(0xff4040);
    !sealed && glow.setTint(col);
    if ((fxT -= dt) <= 0 && !sealed) {
      fxT = 0.5 / (1 + tier);
      sc.fx.burst("glow", x + (Math.random() - 0.5) * 18 * VS, y - 5 * VS - Math.random() * 11 * VS, 1, col);
      tier === 3 && sc.fx.burst("rise", x + (Math.random() - 0.5) * 18, y - 4, 1, 0x7af0ff);
    }
  };
  function openNow() {
    st.opened = !0;
    sd().guild?.bet?.k === "chest" && sd().guild.bet.have++;
    openT = 0;
    R.sound.play("chest");
    tier >= 2 && R.sound.play("magic", 0.6);
    sc.fx.burst("glow", x, y - 12, 18 + tier * 10, col);
    tier >= 2 && sc.fx.shake?.(tier === 3 ? 3 : 1.5);
    const beam = sc.add.image(x, y - 5 * VS, "fr_beam").setOrigin(0.5, 1).setTint(col).setDepth(23).setBlendMode(ADD).setAlpha(0.9).setScale((0.6 + tier * 0.35) * Math.max(1, VS / 1.25), 0.3);
    sc.tweens.add({ targets: beam, scaleY: 1.4 + tier * 0.5, alpha: 0, duration: 900 + tier * 250, ease: "Cubic.easeOut", onComplete: () => beam.destroy() });
    st.contents = rollChest(sc, tier);
    // 알비온식: 상자는 내용물만 (옛 유물 고르기 카드 · 축복은 띄우지 않는다)
    after?.();
    sc.time.delayedCall(320, () => sc.fr && (openChestWin(sc, st, tier), setPrompt()));
  }
  v.interact = () => {
    if (st.opened) return void (left() && openChestWin(sc, st, tier));
    sealed && guards() === 0 && ((sealed = !1), spr.setFrame(0));
    if (sealed) {
      R.sound.play("warn", 0.5);
      return;
    }
    if (ch) return;
    const p = sc.player;
    ch = { t: 0, dur: CHEST_T[tier], px: p.cx, hp: p.hp, tick: 0 };
    v.prompt = void 0; // 여는 동안은 이름 표시를 숨긴다 (진행 막대가 가려지지 않게)
    R.sound.play("open", 0.5);
  };
  return v;
}

// 상자 내용물 굴리기: 구역 전리품 묶음 · 골드 주머니 · 장비(황금·전설은 낮은 확률로 마법) · 융합석
function rollChest(sc, tier) {
  const L = CHEST_LOOT[tier], out = [];
  const push = (it) => {
    if (!it) return;
    const same = out.find((x) => sameStack(x, it));
    same ? (same.count = (same.count ?? 1) + (it.count ?? 1)) : out.push(it);
  };
  // 장비
  L.items.forEach((p, i) => {
    if (Math.random() >= p) return;
    const up = tier === 3 && i === 0 ? (Math.random() < 0.25 ? 2 : 1) : Math.random() < L.up ? 1 : 0;
    push(randomItem(sc, void 0, up, tier >= 3 ? 1.5 : tier === 2 ? 0.5 : 0, "chest"));
  });
  // 융합석
  const stn = Math.floor(L.stones) + (Math.random() < L.stones % 1 ? 1 : 0);
  stn > 0 && push(mkStone(stn));
  // 이 구역 몬스터 전리품 묶음 (등급이 높을수록 희귀한 것)
  const zid = String(zoneOfPlayer(sc)?.id ?? "").replace(/^d_/, ""), pool = Object.values(LT.LOOT).filter((l) => l.zid === zid && !l.pouch);
  // 값은 구역 단계 · 층 띠로 정해진다 (balance.js): 반은 전리품, 반은 골드 주머니
  const V = BAL.CHEST_V[tier] * BAL.valueOf(BAL.stageOf(zoneOfPlayer(sc)?.id, playerLayer(sc)?.lay)) * (0.8 + Math.random() * 0.4);
  const rw = [{ common: 6, uncommon: 2, rare: 0.4, epic: 0 }, { common: 5, uncommon: 3, rare: 0.8, epic: 0.1 }, { common: 3, uncommon: 4, rare: 2, epic: 0.4 }, { common: 2, uncommon: 4, rare: 3, epic: 1.2 }][tier];
  let left = V * 0.5;
  for (let k = 0; k < 12 && left > 0; k++) {
    const can = pool.filter((l) => l.value <= left * 1.15);
    if (!can.length) break;
    let r = Math.random() * can.reduce((s, l) => s + rw[l.rar], 0), pick = can[0];
    for (const l of can) if ((r -= rw[l.rar]) <= 0) { pick = l; break; }
    const n = Math.max(1, Math.min(pick.rar === "common" ? 4 : 2, Math.floor(left / pick.value)));
    push(LT.makeLoot(pick.lid, n)), (left -= pick.value * n);
  }
  // 골드 → 주머니
  for (const lid of LT.pouchesFor(V * 0.5 + Math.max(0, left))) push(LT.makeLoot(lid, 1));
  return out;
}

// 상자 창 열기: 가방 창 + 왼쪽 상자 창
function openChestWin(sc, st, tier) {
  const h = sc.hud?.();
  if (!h) return;
  h.frBag && closeBag(h);
  sc.fr.__chest = st;
  openBagOn(h, sc, { free: !1, legend: !1, chest: st, chestTier: tier });
}

const CHEST_AX = () => 14;

 // 화면 왼쪽 (2026-12-01)
// ── 상자 전리품 창 (2026-11-30 알비온식 작은 창 · 상자 모양): 아치 뚜껑 이름판 · 천 깐 칸 3열(휠로 넘김) · 예상 값 · 모두 가져가기 ──
export function albChestWin(h, B, add, slotBox) {
  const sc = B.sc, fr = sc.fr, { mkText } = R, st = B.opts.chest, tier = B.opts.chestTier ?? 0, ADD = R.Phaser.BlendModes.ADD, L = CHA.CL;
  const AX = CHEST_AX(), AY = 22; // 왼쪽 아래 상태판을 가리지 않게
  add(h.add.image(AX + 3, AY + 4, CHA.chestWinKey(h, tier)).setOrigin(0).setTint(0x000000).setAlpha(0.35).setDepth(90.8)); // 그림자
  add(h.add.image(AX, AY, CHA.chestWinKey(h, tier)).setOrigin(0).setDepth(91));
  add(h.add.zone(AX, AY, CHA.CW, CHA.CH).setOrigin(0).setInteractive().setDepth(90.6));
  const items = st.contents ?? [];
  add(mkText(h, AX + L.plate[0], AY + L.plate[1] - 4, CHS.TIER_NAME[tier], "tiny", CHS.TIER_CSS[tier], { ...ALB.darkStyle, stroke: "#140e18", strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(95));
  // 닫기
  const cl = add(h.add.image(AX + CHA.CW - 15, AY + 26, "alb_close").setOrigin(0).setDepth(96).setInteractive({ useHandCursor: !0 }));
  cl.on("pointerover", () => cl.setTexture("alb_close_hov")), cl.on("pointerout", () => cl.setTexture("alb_close")), cl.on("pointerdown", () => closeBag(h));
  // 안쪽 빛 (등급 색)
  const [cx0, cy0, cx1, cy1] = L.cav;
  const gl = add(h.add.image(AX + (cx0 + cx1) / 2, AY + cy0 + 6, "vx_glow").setTint(CHS.TIER_COLOR[tier]).setBlendMode(ADD).setDepth(92).setScale(4, 1.2).setAlpha(0.12 + tier * 0.07));
  h.tweens.add({ targets: gl, alpha: gl.alpha * 0.45, duration: 1100, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  // 칸 3열 × 보이는 4줄 (넘치면 휠)
  const COLS = 3, VR = 4, P = 31, rows = Math.max(VR, Math.ceil(items.length / COLS));
  B.chScroll = Math.max(0, Math.min(rows - VR, B.chScroll ?? 0));
  const GX = AX + cx0 + 18, GY = AY + cy0 + 18;
  for (let r = 0; r < VR; r++) for (let c2 = 0; c2 < COLS; c2++) {
    const i = (B.chScroll + r) * COLS + c2;
    slotBox(GX + c2 * 33, GY + r * P, { where: "chest", key: i }, { type: "chest", key: i }, "alb");
  }
  B.chestBox = { x: AX + cx0, y: AY + cy0, w: cx1 - cx0, h: cy1 - cy0, rows, VR };
  if (rows > VR) {
    const rx = AX + cx1 - 6, rh = cy1 - cy0 - 8, th = Math.max(10, Math.round((rh * VR) / rows));
    add(h.add.image(rx, AY + cy0 + 4, ALB.railKey(h, rh)).setOrigin(0).setDepth(93));
    add(h.add.image(rx, AY + cy0 + 4 + Math.round(((rh - th) * B.chScroll) / (rows - VR)), ALB.thumbKey(h, th)).setOrigin(0).setDepth(94));
  }
  // 예상 값 (판매소 기준)
  const val = items.reduce((s2, it) => s2 + (it ? sellValue(it) : 0), 0);
  add(mkText(h, AX + 9, AY + L.valY, "예상 값", "tiny", "#c8b49a", { ...ALB.darkStyle }).setDepth(95));
  add(h.add.image(AX + CHA.CW - 14, AY + L.valY + 5, "icon_gold").setDepth(95));
  add(mkText(h, AX + CHA.CW - 20, AY + L.valY, val.toLocaleString(), "tiny", "#ffe08a", { ...ALB.darkStyle }).setOrigin(1, 0).setDepth(95));
  albBtn(h, add, AX + 9, AY + L.btnY, CHA.CW - 18, "모두 가져가기", () => {
    let n = 0, full = !1;
    for (let i = 0; i < items.length; i++) if (items[i]) backToBag(fr, items[i]) ? ((items[i] = null), n++) : (full = !0);
    n && R.sound.play("coin", 0.8);
    full && ((B.msg = "가방이 가득 찼습니다"), R.sound.play("error", 0.5));
    renderBag(h);
  }, { style: items.some(Boolean) ? "red" : "off", h: 15 });
}

const KO2K = { 무기: "weapon", 스킬: "skill", 마법: "magic", 방어구: "armor", 각인: "rune" };

// magicW: 마법이 나올 무게 (2026-11-29 마법 제한 — 기본 0: 몬스터·일반 상자에서는 마법이 안 나온다. 황금·전설 상자 · 보스만 준다)
export function randomItem(sc, hint, up = 0, magicW = 0, src) {
  const reg = sc.currentRegion?.()?.idx ?? 0;
  let kinds = null;
  if (hint) for (const [ko, k] of Object.entries(KO2K)) hint.includes(ko) && (kinds = [...(kinds ?? []), k]);
  kinds && !magicW && (kinds = kinds.filter((k) => k !== "magic")), kinds && !kinds.length && (kinds = null);
  const w = { weapon: 2, skill: 3, magic: magicW, armor: 1.6, rune: 2.4 };
  const pool = IT.dropPool(BAL.itemRegion(reg + 1), kinds).filter((x) => w[x.kind] > 0);
  let tot = pool.reduce((s, x) => s + w[x.kind], 0);
  let r = Math.random() * tot;
  const g = Math.min(IT.GRADE_MAX, IT.dropGrade(reg, src) + up);
  for (const x of pool) if ((r -= w[x.kind]) <= 0) return IT.makeBase(x.id, g);
  return IT.makeBase(pool[0]?.id ?? "G01", g);
}

// ── 줍기 ─────────────────────────────────────────────
// ── 떨어진 물건 (2026-11-29 경제 개편 3단계): 현실처럼 — 튀어나와 포물선 · 무게에 맞게 튕기고 구르다 멈춘다 ──
//   희귀도마다 떨어질 때 빛 · 소리가 다르다 (영웅 = 빛기둥). 자석처럼 끌려오지 않는다: F로 줍는다 (꾹 누르면 연달아)
const PICK_R = 26;

const pickRar = (k) => (k.stone ? "uncommon" : k.item ? (LT.isLoot(k.item) ? LT.LOOT[k.item.lid]?.rar ?? "common" : ({ common: "common", uncommon: "uncommon", rare: "rare", epic: "epic", legendary: "epic" })[IT.RARITY_OF(k.item)] ?? "rare") : "common");

const pickW = (k) => (k.item && LT.isLoot(k.item) ? LT.LOOT[k.item.lid]?.w ?? 1 : k.stone ? 0.6 : 1.1);

export function dropItem(sc, x, y, item, stone = !1) {
  if (!item && !stone) return;
  const ADD = R.Phaser.BlendModes.ADD;
  // 바닥에는 물건 그림만 (가방 칸 바탕판 · 테두리 없이, 2026-12-13)
  const key = stone ? "fr_stone" : albIcon(sc, item);
  const s = sc.add.image(x, y, key).setDepth(24).setScale(stone ? 1 : 0.8);
  const k = { s, b: null, x, y, item, stone, t: 0, ground: !1, rot: 0 };
  // 떨어질 때 빛 색 = 티어 색 (2026-12-10) · 빛 크기 · 소리는 희귀도 그대로
  const rar = pickRar(k), w = pickW(k), tt = LT.tierOfItem(item), col = tt ? BAL.TIER_COL[tt] : LT.RAR_COL[rar];
  // 무거울수록 덜 날아간다
  k.vx = rnd(-75, 75) * (1.25 - Math.min(1, w) * 0.45);
  k.vy = -(190 + Math.random() * 110) * (1.15 - Math.min(1.2, w) * 0.25);
  k.spin = rnd(-9, 9) * (1.3 - Math.min(1, w) * 0.5);
  k.w = w, k.rar = rar;
  // 희귀 이상: 은은한 빛 · 영웅: 빛기둥
  if (rar === "rare" || rar === "epic") k.b = sc.add.image(x, y, "fr_beam").setOrigin(0.5, 1).setTint(col).setDepth(23).setBlendMode(ADD).setAlpha(rar === "epic" ? 0.85 : 0.45).setScale(rar === "epic" ? 1.1 : 0.6, rar === "epic" ? 1.6 : 0.55);
  // 잘 보이게 (12/11): 모든 물건에 티어 색 빛무리 + 가끔 네 갈래 별이 반짝
  k.g = sc.add.image(x, y, "vx_soft").setDepth(23.5).setBlendMode(ADD).setTint(col).setAlpha(0.4).setScale(0.55);
  k.col = col, k.spT = rnd(0.1, 0.6);
  sc.fr.pickups.push(k);
  rar !== "common" && sc.fx.burst("glow", x, y, rar === "epic" ? 16 : rar === "rare" ? 9 : 4, col);
  rar === "epic" ? (R.sound.play("magic", 0.7), sc.fx.anim?.("ring", x, y, { scale: 1.2, tint: col })) : rar === "rare" && R.sound.play("coin", 0.8);
}

// 네 갈래 흰 별 한 번 반짝 (커졌다 작아짐)
function glintTex(sc) {
  if (sc.textures.exists("lt_glint")) return "lt_glint";
  const c = document.createElement("canvas");
  c.width = c.height = 9;
  const g = c.getContext("2d");
  g.fillStyle = "#fff8e0";
  g.fillRect(4, 0, 1, 9), g.fillRect(0, 4, 9, 1), g.fillRect(3, 3, 3, 3);
  g.fillStyle = "#ffffff";
  g.fillRect(4, 2, 1, 5), g.fillRect(2, 4, 5, 1);
  sc.textures.addCanvas("lt_glint", c);
  return "lt_glint";
}
function glint(sc, x, y, col) {
  const s = sc.add.image(Math.round(x), Math.round(y), glintTex(sc)).setDepth(24.5).setBlendMode(R.Phaser.BlendModes.ADD).setTint(0xffffff, 0xffffff, col, col).setScale(0.1).setAngle(Math.random() < 0.5 ? 0 : 45);
  sc.tweens.add({ targets: s, scale: 1, duration: 140, yoyo: !0, hold: 60, ease: "Quad.easeOut", onComplete: () => s.destroy() });
}

// 방금 떨어뜨린 것 = 내가 버린 것 (자동 줍기가 도로 줍지 않게)
export const markMine = (sc) => { const k = sc.fr?.pickups?.at(-1); k && (k.mine = 1); };

export function gainStoneDrop(sc, x, y) {
  dropItem(sc, x, y, null, !0);
}

// 골드 → 주머니 (엔진 dropGold · 상자 · 보스): 동전 대신 줍는 주머니
export function dropPouches(sc, x, y, gold) {
  if (!sc.fr) return;
  LT.pouchesFor(gold).forEach((lid, i) => sc.time.delayedCall(i * 60, () => sc.fr && dropItem(sc, x, y - 6, LT.makeLoot(lid, 1))));
}

// 지역 재료: 가방 칸을 쓰지 않는다. 쓰러지면 잃는다
export function dropMat(sc, x, y, n = 1) {
  return; // 재료는 뺐다 (상점은 골드만)
}

export function updatePickups(sc, dt) {
  const fr = sc.fr, p = sc.player, C = sc.collider, auto = autoPick() && !p.dead;
  let near = null, nd = PICK_R, au = null;
  for (let i = fr.pickups.length - 1; i >= 0; i--) {
    const k = fr.pickups[i];
    k.t += dt;
    if (!k.ground) {
      k.vy = Math.min(560, k.vy + 900 * dt);
      // 벽에 부딪히면 튕겨 나온다
      const nx = k.x + k.vx * dt;
      C.solidAtPx(nx + Math.sign(k.vx) * 5, k.y) ? (k.vx = -k.vx * 0.35) : (k.x = nx);
      const ny = k.y + k.vy * dt;
      if (k.vy > 0 && C.solidAtPx(k.x, ny + 7)) {
        let gy = Math.floor(ny + 7);
        while (gy > ny - 12 && C.solidAtPx(k.x, gy - 1)) gy--;
        k.y = gy - 7;
        // 세게 떨어지면 튕긴다 (가벼울수록 더) · 약하면 내려앉아 구른다
        const bounce = Math.max(0.12, 0.46 - k.w * 0.16);
        if (k.vy > 95) {
          k.vy = -k.vy * bounce;
          k.vx *= 0.72;
          k.spin *= 0.6;
          k.vy < -70 && (sc.fx.burst("dust", k.x, gy - 1, 2, 0xb8a888), R.sound.play("land", 0.12 + Math.min(0.2, k.w * 0.1)));
        } else (k.ground = !0), (k.vy = 0);
      } else if (k.vy < 0 && C.solidAtPx(k.x, ny - 7)) k.vy = 0;
      else k.y = ny;
      k.rot += k.spin * dt;
      // 구멍으로 한참 떨어졌거나 오래 떠 있으면 플레이어 발밑으로 (월드 y는 900을 훨씬 넘는다 — 예전 기준이 물건을 플레이어에 붙여 두던 버그)
      (k.y > p.body.y + 700 || k.t > 6) && ((k.y = p.body.y - 24), (k.x = p.cx + rnd(-10, 10)), (k.vy = 0), (k.t = 0.3));
    } else {
      // 구르기: 마찰로 멈춘다 · 발밑이 비면 다시 떨어진다
      if (Math.abs(k.vx) > 3) {
        const nx = k.x + k.vx * dt;
        C.solidAtPx(nx + Math.sign(k.vx) * 5, k.y) ? (k.vx = -k.vx * 0.3) : (k.x = nx);
        k.rot += (k.vx * dt) / 7;
        k.vx *= Math.max(0, 1 - dt * (3 + k.w * 4));
      } else {
        k.vx = 0;
        // 넘어진 자세로 천천히 눕는다 (가장 가까운 눕는 각)
        const rest = Math.round(k.rot / (Math.PI / 2)) * (Math.PI / 2);
        k.rot += (rest - k.rot) * Math.min(1, dt * 8);
      }
      !C.solidAtPx(k.x, k.y + 9) && (k.ground = !1);
    }
    k.s.setPosition(k.x, k.y).setRotation(k.rot);
    k.b && k.b.setPosition(k.x, k.y + 7).setAlpha((k.rar === "epic" ? 0.7 : 0.35) + Math.sin(k.t * 4) * 0.15);
    k.g && k.g.setPosition(k.x, k.y).setAlpha(0.3 + Math.sin(k.t * 3.2) * 0.12);
    if ((k.spT -= dt) <= 0) (k.spT = rnd(0.55, 1.1)), glint(sc, k.x + rnd(-6, 6), k.y + rnd(-6, 4), k.col);
    // 희귀 이상: 바닥에서 가끔 반짝
    k.ground && (k.rar === "rare" || k.rar === "epic") && Math.random() < dt * 2 && sc.fx.burst("glow", k.x + rnd(-5, 5), k.y + rnd(-5, 3), 1, LT.RAR_COL[k.rar]);
    const d = dist2(k.x, k.y, p.cx, p.cy - 4);
    k.t > 0.25 && d < nd && ((nd = d), (near = k));
    // 휴대폰: 지나가면 저절로 줍는다 (내가 버린 것 · 가방에 자리가 없는 것은 빼고)
    auto && !au && !k.mine && k.t > 0.5 && d < PICK_R && fits(fr, k) && (au = k);
  }
  fr.pickNear = near; // 이름 표시는 하지 않는다 (2026-11-29)
  // F를 꾹 누르고 있으면 연달아 줍는다
  if (sc.frPickHeld && near) {
    fr.pickCd = (fr.pickCd ?? 0) - dt;
    fr.pickCd <= 0 && ((fr.pickCd = 0.13), pickUp(sc, near));
  } else if (au) {
    fr.pickCd = (fr.pickCd ?? 0) - dt;
    fr.pickCd <= 0 && ((fr.pickCd = 0.1), pickUp(sc, au));
  } else fr.pickCd = 0.18;
}

// F 한 번: 가까운 물건을 줍는다 (주웠으면 true → 상호작용은 하지 않는다)
export function pickNear(sc) {
  const k = sc?.fr?.pickNear;
  if (!k || sc.player?.dead) return !1;
  pickUp(sc, k);
  return !0;
}

const fits = (fr, k) => (k.stone ? stoneFits(fr) : LT.isLoot(k.item) ? !!stackIn(fr.bag, k.item) || fr.bag.length < fr.bagMax : fr.bag.length < fr.bagMax);

function pickUp(sc, k) {
  const fr = sc.fr, p = sc.player, i = fr.pickups.indexOf(k);
  if (i < 0) return;
  if (!fits(fr, k)) {
    (fr.fullWarn ?? 0) < Date.now() && ((fr.fullWarn = Date.now() + 1500), sc.fx.text(p.cx, p.body.y - 36, "가방이 가득 찼습니다", "#ffb0a0"), R.sound.play("error", 0.5));
    return;
  }
  fr.pickups.splice(i, 1);
  // 손으로 빨려 들어가는 짧은 연출
  const s = k.s, b = k.b;
  b?.destroy(), k.g?.destroy();
  sc.tweens.add({ targets: s, x: p.cx, y: p.cy - 6, scale: 0.3, alpha: 0.4, duration: 120, onComplete: () => s.destroy() });
  k.stone ? gainStone(sc, 1) : gain(sc, k.item);
}

// 가방이 가득 차서 발밑에 남아 있던 물건은 F로 다시 줍는다 (저절로 들어가지 않는다)
export function pullWaiting(sc) {}

// 융합석은 가방 칸 하나에 쌓인다 (2026-11-29)
export const stoneCount = (fr) => (fr?.bag ?? []).reduce((s, it) => s + (isStone(it) ? it.count ?? 1 : 0), 0);

const stoneFits = (fr) => fr.bag.some(isStone) || fr.bag.length < fr.bagMax;

function addStones(fr, n) {
  const st = fr.bag.find(isStone);
  if (st) return ((st.count = (st.count ?? 1) + n), !0);
  if (fr.bag.length >= fr.bagMax) return !1;
  fr.bag.push(mkStone(n));
  return !0;
}

export function gainStone(sc, n = 1) {
  const h = sc.hud?.(), p = sc.player;
  if (!addStones(sc.fr, n)) {
    for (let i = 0; i < n; i++) p && (dropItem(sc, p.cx + p.facing * 18, p.body.y - 20, null, !0), markMine(sc));
    h?.toast("가방이 가득 찼다 (바닥에 둠)", "#ffb0a0");
    return;
  }
  R.sound.play("coinBig");
}

export function gain(sc, item) {
  const fr = sc.fr;
  const h = sc.hud?.();
  if (LT.isLoot(item)) {
    const st = stackIn(fr.bag, item);
    if (st) return void ((st.count = (st.count ?? 1) + (item.count ?? 1)), R.sound.play("coin", 0.6));
    if (fr.bag.length < fr.bagMax) return void (fr.bag.push(item), R.sound.play("coin", 0.6));
    const p = sc.player;
    dropItem(sc, p.cx + p.facing * 18, p.body.y - 20, item);
    markMine(sc);
    h?.toast("가방이 가득 찼다 (바닥에 둠)", "#ffb0a0");
    return;
  }
  fr.found++;
  noteFound(fr, item);
  // 주운 물건은 늘 가방으로 (자동 장착 없음 · 2026-11-30)
  if (fr.bag.length < fr.bagMax) {
    fr.bag.push(item);
    SND.ui("pickup", "buy");
  } else {
    // 가방이 가득 참: 팔지 않고 바닥에 떨어뜨린다
    fr.found--;
    const p = sc.player;
    dropItem(sc, p.cx + p.facing * 18, p.body.y - 20, item);
    markMine(sc);
    h?.toast("가방이 가득 찼다 (바닥에 둠)", "#ffb0a0");
  }
}

export const rarCss = (it) => IT.RARITY_CSS[IT.RARITY_OF(it)];
