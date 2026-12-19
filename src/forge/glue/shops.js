// 거점 상점·장비 관리 · 상점 등록 · 값 · 탐험 끝 정산
import { FUSE_DEFS } from "../fusion/defs.js";
import * as IT from "../items.js";
import * as BAL from "../balance.js";
import * as ATMO from "../atmo.js";
import * as DEPTH from "../depth.js";
import * as PROPS from "../props3d.js";
import * as FOES from "../foes/core.js";
import * as T2 from "../title2.js";
import * as ZN from "../zones.js";
import * as LOOK from "../look.js";
import * as UI from "../ui.js";
import * as SCR from "../screens.js";
import * as HUB4 from "../hub4.js";
import * as PAPER from "../paper.js";
import { makeTiles } from "../tiles.js";
import { makeNpc } from "../char.js";
import { makeMobs } from "../mobs.js";
import * as HUBART from "../hubart.js";
import * as LT from "../loot.js";
import * as GU from "../guild.js";
import * as GH from "../guildhall.js";
import { R, STARTER, elCss, sd } from "./base.js";
import { hubStats } from "./items.js";
import { albIcon, isStone, itemIcon, mkStone, rarityDeco } from "./icons.js";
import { BAG_MAX, SLOT_KEYS } from "./bag.js";
import { bagKeyOf } from "./guild.js";
import { sellValue, yt } from "./sell.js";
import { itemInfo } from "./iteminfo.js";
import { deathSummary } from "./death.js";
import { saveProg } from "./combat.js";
import { zoneOfPlayer } from "./zonesys.js";

// ── 허브 상점·장비 관리 ─────────────────────────────
export function panelFrame(P, S, title) {
  return SCR.panelFrame(P, S, title, R);
}

export function makeHubPanels() {
  if (R) return SCR.makeScreens(R, { mkItem, kindOf, itemIcon, albIcon, IT, sd, STARTER, elCss, shopPrice, matCost, hubSellPrice, rarityDeco, BAG_MAX, itemInfo, refresh: (sc) => sc.player?.applyStats?.(hubStats(sc)) });
  return makeHubPanelsOld();
}

function makeHubPanelsOld() {
  const { Panel, save: SAVE, sound, INK } = R;
  const KO = { weapon: "무기", armor: "방어구", skill: "스킬", magic: "마법" };
  const refresh = (sc) => sc.player?.applyStats?.(hubStats(sc));
  // 상점: 자기 품목만 판다
  class FrShop extends Panel {
    constructor(scene, onClose, kinds, title) {
      super(scene, title, onClose);
      this.kinds = kinds;
      this.tab = 0;
      this.k2 = (e) => {
        if (this.closed || this.kinds.length < 2) return;
        const k = e.key;
        (k === "q" || k === "Q" || k === "ArrowLeft" || k === "e" || k === "E" || k === "ArrowRight") && ((this.tab = (this.tab + 1) % this.kinds.length), (this.sel = 0), sound.play("click"), this.render());
      };
      scene.input.keyboard.on("keydown", this.k2);
      this.render();
    }
    close() {
      this.scene.input.keyboard.off("keydown", this.k2);
      super.close();
    }
    list() {
      const k = this.kinds[this.tab];
      return [...STARTER[k], ...(sd().shop ?? []).filter((x) => kindOf(x.key) === k && !STARTER[k].some((y) => y[0] === x.key)).map((x) => [x.key, x.price])];
    }
    count() {
      return this.list().length;
    }
    primary() {
      const [id, price] = this.list()[this.sel];
      const d = sd();
      if (d.owned.includes(id)) return;
      if (!SAVE.spend(price)) return void sound.play("error");
      d.owned.push(id);
      const k = kindOf(id);
      if (k === "skill") !d.equip.s1 ? (d.equip.s1 = id) : !d.equip.s2 && (d.equip.s2 = id);
      else if (k === "magic") !d.equip.magic && (d.equip.magic = id);
      SAVE.write();
      sound.play("buy");
      refresh(this.scene);
      this.render();
    }
    build() {
      const d = sd();
      if (this.kinds.length > 1)
        this.kinds.forEach((k, i) => this.btn(R.PANEL_X + 10 + i * 60, R.PANEL_Y + 26, 56, 16, KO[k], () => ((this.tab = i), (this.sel = 0), this.render()), { style: i === this.tab ? "green" : void 0 }));
      const top = R.PANEL_Y + (this.kinds.length > 1 ? 46 : 30);
      const L = this.list();
      L.forEach(([id, price], i) => {
        const b = mkItem(id);
        const own = d.owned.includes(id);
        this.listItem(i, top + i * 27, itemIcon(this.scene, b), b.name, own ? "보유" : `${yt(price)} 골드`, own ? INK.text : INK.gold, own ? INK.textDim : INK.gold, own ? "owned" : "buy", () => {});
      });
      const [id, price] = L[Math.min(this.sel, L.length - 1)];
      const it = mkItem(id);
      const b = IT.BASE[id] ?? { ...it, fused: 1 };
      const C = R.PANEL_X + 216, E = R.PANEL_Y + 30, W = R.PANEL_W - 226;
      this.box(C, E, W, R.PANEL_H - 40);
      this.img(C + 26, E + 24, itemIcon(this.scene, it)).setScale(2);
      this.t(C + 52, E + 8, b.name, "big", it.el ? elCss(it.el) : INK.gold);
      this.t(C + 52, E + 26, `${IT.KIND_KO[b.kind]}${it.el ? " · " + IT.elName(it.el) : ""} · ${b.fused ? (it.catKo ?? "") + " · " + IT.TIER_KO[it.tier] + " (탐험에서 발견)" : "기초 아이템"}`, "tiny", b.fused ? "#ffb060" : INK.textDim);
      let y = E + 50;
      const tx = (str, st = "small", col = INK.text) => {
        const t = this.t(C + 10, y, str, st, col, this.wrap(str, W - 20));
        y += t.height + 4;
      };
      if (b.fused) (tx(IT.describe(it)), tx(`재료: ${it.mats.map((m) => IT.BASE[m]?.name ?? m).join(" + ")}`, "tiny", INK.textDim));
      else if (b.kind === "weapon") (tx(`기본 공격: ${b.attack}`), tx(`특수 동작: ${b.special}`), tx(`속도 ${b.speed} · 사거리 ${b.range}`, "tiny", INK.textDim));
      else if (b.kind === "skill") (tx(b.desc), tx(`쿨타임 ${b.cd}초 · 피해 ${b.dmg}`, "tiny", "#8ab8ff"));
      else if (b.kind === "magic") (tx(b.desc), tx(`마나 ${b.mana} · 피해 ${b.dmg}`, "tiny", "#8ab8ff"));
      else if (b.kind === "armor") (tx(`방어 ${b.defense}`), tx(b.desc));
      b.fused || tx(`특성: ${(b.traits ?? []).join(", ") || "없음"}`, "tiny", INK.textDim);
      y += 6;
      tx("산 장비는 장비 관리소에서 출발 장비로 장착합니다. 거점 융합로에서 다른 아이템과 융합할 수 있습니다.", "tiny", "#ffb060");
      const own = d.owned.includes(id);
      const by = E + R.PANEL_H - 66;
      own ? this.btn(C + 8, by, 170, 22, "보유 중", () => {}, { enabled: !1 }) : this.btn(C + 8, by, 170, 22, `구매 · ${yt(price)} 골드`, () => this.primary(), { style: "green", enabled: SAVE.data.gold >= price });
      this.t(C + 10, by + 26, "", "tiny", INK.textDim);
    }
  }
  // 장비 관리소: 보유 장비만 장착
  const SL = [["weapon", "무기", ["weapon"]], ["s1", "Q 칸", ["skill", "magic"]], ["s2", "E 칸", ["skill", "magic"]], ["magic", "R 칸", ["skill", "magic"]], ["armor", "방어구", ["armor"]]];
  class FrLoadout extends Panel {
    constructor(scene, onClose) {
      super(scene, "장비 관리소 · 출발 장비", onClose);
      this.pickSel = 0;
      this.render();
    }
    count() {
      return SL.length;
    }
    options() {
      const d = sd();
      const [key, , kinds] = SL[this.sel];
      const opt = d.owned.filter((id) => kinds.includes(kindOf(id)));
      return key === "weapon" || key === "armor" ? opt : [null, ...opt];
    }
    primary() {
      const o = this.options();
      if (!o.length) return;
      this.pickSel = (this.pickSel + 1) % o.length;
      this.equip(o[this.pickSel]);
    }
    equip(id) {
      const d = sd();
      const key = SL[this.sel][0];
      if (id && (key === "s1" || key === "s2" || key === "magic")) for (const k of ["s1", "s2", "magic"]) k !== key && d.equip[k] === id && (d.equip[k] = null);
      d.equip[key] = id;
      SAVE.write();
      sound.play("buy");
      refresh(this.scene);
      this.render();
    }
    build() {
      const d = sd();
      SL.forEach(([key, ko], i) => {
        const id = d.equip[key];
        const it = id ? mkItem(id) : null;
        this.listItem(i, R.PANEL_Y + 30 + i * 27, it ? itemIcon(this.scene, it) : "icon_lock", ko, it ? it.name : "비어 있음", INK.text, it ? INK.gold : INK.textDim, "owned", () => (this.pickSel = 0));
      });
      const C = R.PANEL_X + 216, E = R.PANEL_Y + 30, W = R.PANEL_W - 226;
      this.box(C, E, W, R.PANEL_H - 40);
      const [key, ko] = SL[this.sel];
      this.t(C + 10, E + 6, `${ko} — 보유한 장비`, "big", INK.gold);
      const o = this.options();
      o.forEach((id, i) => {
        const x = C + 10 + (i % 6) * 62, y = E + 32 + Math.floor(i / 6) * 58;
        const on = d.equip[key] === id;
        const box = this.box(x, y, 56, 52, on ? "ui_inner_sel" : "ui_inner").setInteractive({ useHandCursor: !0 });
        box.on("pointerdown", () => this.equip(id));
        if (id) {
          const it = mkItem(id);
          this.img(x + 28, y + 18, itemIcon(this.scene, it)).setScale(1.4);
          this.t(x + 28, y + 36, it.name, "tiny", on ? INK.gold : INK.text).setOrigin(0.5, 0);
        } else this.t(x + 28, y + 20, "해제", "small", INK.textDim).setOrigin(0.5, 0);
      });
      o.length || this.t(C + 10, E + 36, "보유한 장비가 없습니다. 상점에서 구매하세요.", "small", INK.textDim);
      this.t(C + 10, E + R.PANEL_H - 58, "", "tiny", INK.textDim);
    }
  }
  return { FrShop, FrLoadout };
}

export const regionFx = (sc, reg) => (ATMO.regionFx(sc, reg), LOOK.region(sc, reg));

export const parallax = (sc, C) => (ATMO.parallax(sc, C, Math.max(0, R.OREF - R.GAME_H - sc.cameras.main.scrollY)), DEPTH.update(sc));

// 무리 크기
export function packSize(def, rng) {
  const t = def?.frType;
  if (t === "돌진") return rng.int(2, 3);
  if (t === "공중") return rng.chance(0.55) ? rng.int(2, 3) : 1;
  if (t === "근접") return rng.chance(0.4) ? 2 : 1;
  if (t === "원거리") return rng.chance(0.25) ? 2 : 1;
  return 1;
}

export const buildHub = (sc, gy, floor = "ground") => HUB4.buildHub(sc, { ...R, HUBW: HUB4.HUB_W }, gy, floor);

export const hubParallax = (sc, h2) => HUB4.hubParallax(sc, h2);

// 타이틀 (거점 마을 배경 · 단조 로고 · 철판 메뉴)
export const buildTitle = (sc, o) => T2.buildTitle(sc, { buildHub, hubParallax, HUB_W: HUB4.HUB_W }, o);

export const titleUpdate = (sc) => T2.titleUpdate(sc, { hubParallax });

// 옛 몬스터 · 보스 (새 그림 SPECS가 없는 것): 나올 때 그 한 마리만 굽고 다듬고 동작을 만든다
export function oldFoe(scene, id, boss) {
  const k = boss ? "b" : "e", key = `${k}_${id}`;
  if (!scene.textures.exists(key)) {
    const wh = R.bakeOldFoe(scene, boss, id);
    if (!wh) return;
    const L = (boss ? R.BOSSES : R.MONSTERS).filter((d) => d.id === id);
    makeMobs(scene, R.PixelCanvas, R.addSheet, boss ? [] : L, boss ? L : [], () => wh, R.frTint);
  }
  const A = scene.anims, mk = (n, f, r) => A.exists(`${key}_${n}`) || A.create({ key: `${key}_${n}`, frames: f.map((v) => ({ key, frame: v })), frameRate: r, repeat: -1 });
  mk("idle", [0, 1], boss ? 3 : 3), mk("move", boss ? [2, 3] : [2, 3, 4, 5], boss ? 5 : 8);
}
export function bootLate(scene) {
  PAPER.installPaper(R.Phaser);
  UI.makeUiTextures(scene, R.PixelCanvas, R.addTex);
  PROPS.remakeDecor(scene);
  PROPS.remakeChests(scene);
  FOES.bootFoeArt(scene);
  HUBART.makeHubArt(scene, R.PixelCanvas, R.addTex);
  HUBART.makeEmblem(scene, R.PixelCanvas, R.addTex);
  for (const w of R.WEAPONS) R.addTex(scene, `w_${w.id}`, HUBART.polishWeapon(R.weaponPix(w)));
  const NPC = {
    // 바이킹 마을 사람들 (char.js: hair · beard · fur · shoulder)
    npc_smith: { body: 0x6a4a32, trim: 0x3a2418, dark: 0x3a3030, helm: "bandana", cape: 0x5a3a24, hair: "black", beard: 2, shoulder: "pad" },
    npc_armorer: { body: 0x646a74, trim: 0x4a5060, dark: 0x34343e, helm: "helm", cape: 0x34405a, hair: "black", beard: 2, shoulder: "plate" },
    npc_trainer: { body: 0x9a3a2a, trim: 0x3a2418, dark: 0x4a3a22, helm: "horns", cape: 0x6a4a2a, hair: "red", beard: 2, shoulder: "fur" },
    npc_mage: { body: 0x4a4a7a, trim: 0xd8b040, dark: 0x2a2a3a, helm: "hood", glow: 0xa0e0ff, cape: 0x2a2a4a, hair: "grey", beard: 2, skirt: !0 },
    npc_quarter: { body: 0x3a7a5a, trim: 0xe0c070, dark: 0x2a3a30, helm: "bandana", cape: 0x8a7a5a, hair: "blond", beard: 1 },
    npc_scribe: { body: 0xb0a080, trim: 0x6a4a2a, dark: 0x5a4a3a, helm: "none", skirt: !0, cape: 0x8a6a4a, hair: "blond", beard: 0, braid: !0 },
    // 판매소 상인 (2026-11-29): 짙은 포도주색 겉옷 · 금테 · 모피 어깨 · 회색 수염
    npc_trader: { body: 0x6a2a3a, trim: 0xd8b040, dark: 0x3a1a22, helm: "none", cape: 0x4a2a1a, hair: "grey", beard: 2, shoulder: "fur" },
  };
  for (const [k, look] of Object.entries({ ...NPC, ...GH.LOOKS })) makeNpc(scene, R.PixelCanvas, R.addSheet, R.HERO_POSES, k, look);
}

export function tiles(scene, reg, key) {
  const theme = reg.theme ?? reg.id;
  R.addSheet(scene, key, makeTiles(R.PixelCanvas, theme, reg.pal), 16, 16);
  return !0;
}

// ── 발견한 아이템 → 상점 등록 ───────────────────────
// 저장 키: 기본 아이템은 "W02", 등급이 있으면 "W02@3". 융합품은 "id|속성|단계(@등급)"
export const itemKey = (it) => {
  if (isStone(it)) return `STONE*${it.count ?? 1}`;
  if (LT.isLoot(it)) return LT.lootKey(it);
  const g = IT.gradeOf(it);
  const k = it.tier === 0 ? it.id : `${it.id}|${it.el ?? "-"}|${it.tier}`, p = IT.plusOf(it);
  // 강화(4단계): 꼬리 +N, 이때는 티어도 늘 붙인다 ("W02@1+5" — split("@")[0]이 여전히 기본 id)
  // 각인(5-6): 꼬리 ~각인id.티어, 이때도 티어를 늘 붙인다 ("W02@1~G05.3")
  const e = it.engr ? `~${it.engr}.${it.engrT ?? 1}` : "";
  return p ? `${k}@${g}+${p}${e}` : g > 1 || e ? `${k}@${g}${e}` : k;
};

export const snapItem = (it) => {
  const o = {};
  for (const [k, v] of Object.entries(it)) k[0] !== "_" && k !== "uid" && (o[k] = v);
  return JSON.parse(JSON.stringify(o));
};

// 저장 키(기본 id 또는 융합 키) → 아이템
export function mkItem(id) {
  if (!id) return null;
  if (String(id).startsWith("STONE")) return mkStone(Number(String(id).split("*")[1]) || 1);
  if (String(id).startsWith("LT:")) return LT.lootFromKey(id);
  const em = /~([A-Z]\d\d)\.(\d)$/.exec(String(id)), id0 = em ? String(id).slice(0, em.index) : String(id);
  const pm = /\+(\d+)$/.exec(id0), plus = pm ? Number(pm[1]) : 0;
  const [bid, gs] = id0.replace(/\+\d+$/, "").split("@");
  if (IT.BASE[bid]) {
    const b = IT.makeBase(bid, Number(gs) || 1);
    b && plus && (b.plus = plus);
    b && em && IT.BASE[em[1]] && IT.engrave(b, { id: em[1], kind: "rune", grade: Number(em[2]) || 1 });
    return b;
  }
  const sv = sd().items?.[id];
  if (!sv) return null;
  const it = { ...JSON.parse(JSON.stringify(sv)), uid: `sv_${id.replace(/[^\w]/g, "_")}` };
  it.name = IT.stripGrade(it.name);
  // 5단계 새 융합: 이름 · 설명은 늘 지금 정의를 따른다 (정의를 고치면 저장된 것도 바뀜)
  if (it.fz && FUSE_DEFS[it.fz]) (it.name = FUSE_DEFS[it.fz].name), (it.desc = FUSE_DEFS[it.fz].desc);
  return it;
}

const kindOf = (id) => (String(id ?? "").startsWith("STONE") ? "stone" : String(id ?? "").startsWith("LT:") ? "loot" : id ? IT.BASE[String(id).split("@")[0]]?.kind ?? sd().items?.[id]?.kind ?? null : null);

export function noteFound(fr, it) {
  if (!it || it.kind === "rune" || isStone(it) || LT.isLoot(it)) return;
  fr.foundList = fr.foundList ?? {};
  fr.foundList[itemKey(it)] = it;
}

export function snapFound(scene) {
  const fr = scene.fr;
  if (!fr || !scene.run) return;
  for (const k of SLOT_KEYS) noteFound(fr, fr.equip[k]);
  scene.run.frFound = Object.entries(fr.foundList ?? {}).map(([key, it]) => ({ key, item: snapItem(it) }));
}

const UNLOCK_PRICE = (it) => (it.tier >= 3 ? 1200 : it.tier === 2 ? 700 : it.tier === 1 ? 420 : 220);

// ── 상점 값·창고 ────────────────────────────────────
export const FREE_KEYS = new Set(Object.values(STARTER).flat().filter((x) => x[1] === 0).map((x) => x[0]));

// 기본 아이템의 Ⅰ 등급 값
function basePrice(id) {
  for (const L of Object.values(STARTER)) for (const [k, p] of L) if (k === id) return p || 100;
  const sh = (sd().shop ?? []).find((x) => x.key === id);
  return sh ? sh.price : 220;
}

// 마법은 상점에서 아주 비싸다 (×20, 2026-11-29)
export const shopPrice = (id, g) => Math.round(basePrice(id) * IT.GRADE_PRICE[g] * (IT.BASE[id]?.kind === "magic" ? 20 : 1));

// 등급 g를 사는 데 드는 재료 {mat, n}
export const matCost = (g) => null;

 // 재료는 뺐다
// 거점 창고에서 팔 때 값 (산 값의 30%)
export function hubSellPrice(key) {
  return sellValue(mkItem(key));
}

export function itemPrice(it) {
  if (!it || (!isStone(it) && !LT.isLoot(it) && FREE_KEYS.has(itemKey(it)))) return 0;
  if (isStone(it)) return 25 * (it.count ?? 1);
  if (LT.isLoot(it)) return LT.lootValue(it);
  const g = IT.gradeOf(it);
  const em = (1 + IT.plusOf(it) * BAL.ENH_VALUE) * (it.engr ? 1 + BAL.ENGR_VALUE : 1);
  return Math.round((it.tier === 0 ? shopPrice(it.id, g) * 0.2 : UNLOCK_PRICE(it) * IT.GRADE_PRICE[g] * 0.3) * em);
}

function stash(d, it) {
  const key = itemKey(it);
  if (it.tier !== 0) (d.items = d.items ?? {}), (d.items[key] = snapItem(it));
  FREE_KEYS.has(key) || d.owned.push(key);
  return key;
}

// 길드: 기한 · 던전 · 범람 · 경쟁자 · 내기 · 죽은 자리 짐
function guildSortie(sc, d, safe, out) {
  const g = GU.state(d), z = zoneOfPlayer(sc), b = g.bet;
  if (b) {
    const win = safe && b.have >= b.n;
    win && ((R.save.data.gold = (R.save.data.gold ?? 0) + Math.round(b.stake * 2.4)), GU.addTrust(g, "barkeep", 2));
    GU.log(g, win ? `내기에 이김, ${b.name}` : `내기에 짐, ${b.name}`);
    g.bet = null;
  }
  GU.endSortie(g, { safe: !!safe, zid: z?.kind === "dungeon" ? ZN.zoneOfPocket(z)?.id : z?.id, items: out.items.map((x) => x.key).filter((k) => k && !String(k).startsWith("STONE")) });
}

// ── 탐험 끝: 살아서 돌아오면 전부 창고로, 쓰러지면 전부 잃는다 ─────
export function settleLoot(sc, safe) {
  const fr = sc.fr;
  if (!fr || fr.settled || !sc.run) return;
  fr.settled = 1;
  sc.frDuel || (sd().snap = null);
  saveProg(sc);
  if (sc.frDuel) return;
  const d = sd();
  const items = [...SLOT_KEYS.map((k) => [k, fr.equip[k]]), ...fr.bag.map((it) => [null, it])].filter(([, it]) => it);
  const out = { safe: !!safe, items: [], mats: { ...(fr.mats ?? {}) }, runeGold: 0, newShop: [] };
  if (safe) {
    for (const k of SLOT_KEYS) d.equip[k] = null;
    d.bag = [];
    for (const [slot, it] of items) {
      // 가방 물건은 가방에 그대로 (알비온식, 2026-11-28) — 장착한 물건만 창고·장착으로
      if (!slot) {
        const key = bagKeyOf(d, it);
        d.bag.length < BAG_MAX ? d.bag.push(key) : stash(d, it);
        out.items.push({ key, item: snapItem(it) });
        if (it.tier === 0 && !it.relic && !isStone(it) && !FREE_KEYS.has(it.id) && !Object.values(STARTER).flat().some((x) => x[0] === it.id) && !(d.shop ?? []).some((x) => x.key === it.id)) {
          (d.shop = d.shop ?? []).push({ key: it.id, price: UNLOCK_PRICE(it) });
          out.newShop.push(it.id);
        }
        continue;
      }
      const key = stash(d, it);
      slot && (d.equip[slot] = key);
      FREE_KEYS.has(key) || out.items.push({ key, item: snapItem(it) });
      // 처음 가져온 기본 아이템은 상점에도 들어온다
      if (it.tier === 0 && !it.relic && !FREE_KEYS.has(it.id) && !Object.values(STARTER).flat().some((x) => x[0] === it.id) && !(d.shop ?? []).some((x) => x.key === it.id)) {
        (d.shop = d.shop ?? []).push({ key: it.id, price: UNLOCK_PRICE(it) });
        out.newShop.push(it.id);
      }
    }
    // 귀환해도 기본템을 채워 주지 않는다 (2026-11-30)
    d.mats = d.mats ?? {};
    for (const [m, n] of Object.entries(out.mats)) d.mats[m] = (d.mats[m] ?? 0) + n;
    sc.run.gold += out.runeGold;
  } else {
    for (const [, it] of items) FREE_KEYS.has(itemKey(it)) || out.items.push({ key: itemKey(it), item: snapItem(it) });
    for (const k of SLOT_KEYS) d.equip[k] && !FREE_KEYS.has(d.equip[k]) && !d.owned.includes(d.equip[k]) && (d.equip[k] = null);
  }
  guildSortie(sc, d, safe, out);
  sc.run.frLoot = out;
  sc.run.frZoneName = zoneOfPlayer(sc)?.name;
  sc.run.frDeath = safe ? null : deathSummary(sc);
  R.save.write();
}
export const HUB_W = HUB4.HUB_W;
// 거점 세 층 (2026-12-11)
export const hubFloorW = (floor) => HUB4.FLOOR_W[floor] ?? HUB4.HUB_W;
export const facPath = (sc, id) => HUB4.facPath(sc.facilities, sc.hubFloor, id);
