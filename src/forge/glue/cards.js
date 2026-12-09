// 레벨업·유물·상점 카드
import * as IT from "../items.js";
import * as BR from "../bossroom.js";
import * as BAL from "../balance.js";
import { R, elColor } from "./base.js";
import { itemIcon } from "./icons.js";
import { tc } from "./cast.js";
import { fameOnKill } from "./hits.js";
import { dropItem, dropMat, gain, gainStone, randomItem } from "./loot.js";
import { SE } from "./zonesys.js";

// ── 레벨업·유물·상점 카드 ───────────────────────────
let OFF = 0;

function offerDef(sc, item, stone) {
  const id = `fro_${OFF++}`;
  const kind = stone ? "stone" : item.kind;
  const icon = { weapon: "frw", skill: "frs", magic: "frm", armor: "fra", rune: "frg", stone: "frstone" }[kind];
  R.PERK_BY_ID[id] = {
    id,
    iconKey: stone ? null : itemIcon(sc, item),
    name: stone ? "융합석" : item.name,
    rarity: stone ? "rare" : IT.RARITY_OF(item),
    icon,
    color: stone ? 0xff8a3a : item.el ? elColor(item.el) : item.relic ? 0xd070ff : 0xf0e0c0,
    tag: stone ? "재료" : `${IT.KIND_KO[item.kind]}${item.el ? " · " + IT.elName(item.el) : ""}`,
    relic: !1,
    max: 1,
    desc: () => (stone ? "거점 융합로에서 융합에 쓴다 · 살아 돌아와야 남는다" : IT.describe(item)),
    apply: () => (stone ? gainStone(sc, 1) : gain(sc, item)),
  };
  return { def: R.PERK_BY_ID[id], stack: 1 };
}

export function hookBuild(sc) {
  const b = sc.build;
  b.offerLevel = () => {
    const out = [];
    const seen = new Set();
    for (let i = 0; i < 3; i++) {
      if (Math.random() < 0.12) {
        out.push(offerDef(sc, null, !0));
        continue;
      }
      let it;
      for (let k = 0; k < 8 && (!it || seen.has(it.id)); k++) it = randomItem(sc);
      seen.add(it.id);
      out.push(offerDef(sc, it));
    }
    return out;
  };
  b.offerRelics = () => {
    const out = [];
    const rid = sc.fr.relicIds.shift();
    rid && out.push(offerDef(sc, IT.makeBase(rid)));
    while (out.length < 3) out.push(Math.random() < 0.3 ? offerDef(sc, null, !0) : offerDef(sc, randomItem(sc)));
    return out;
  };
  b.offerShop = () => [offerDef(sc, randomItem(sc)), offerDef(sc, randomItem(sc)), offerDef(sc, null, !0)];
}

// ④ 구역 보스 체력·공격: 보통 몬스터의 D.hp배 (없으면 BOSS_FLOW.hp)
export function bossStats(e, zid, D) {
  try { e.maxHp = e.hp = BAL.bigHp(D.id, SE, zid, D.hp ?? BAL.BOSS_FLOW.hp); } catch (er) { e.maxHp = e.hp = Math.round(e.maxHp * (D.hp ?? BAL.BOSS_FLOW.hp)); }
  e.atk *= D.atk ?? BAL.BOSS_FLOW.atk;
}

export const bossCam = (sc) => BR.cam(sc);

export function onBossKilled(sc, T) {
  try { fameOnKill(sc, { def: {} }, 40); } catch (e) {}
  const fr = sc.fr;
  if (!fr) return;
  // 보스: 35%로 마법 하나 (마법을 얻는 몇 안 되는 길) — 숫자는 balance.js BOSS_FLOW
  const BF = BAL.BOSS_FLOW;
  if (Math.random() < (BF.magic ?? 0.35)) {
    const mg = randomItem(sc, "마법", 1, 1);
    mg?.kind === "magic" && sc.time.delayedCall(400, () => sc.fr && dropItem(sc, T.cx, T.cy - 10, mg));
  }
  T.def?.relic && fr.relicIds.push(T.def.relic);
  gainStone(sc, BF.stones ?? 1);
  // 전설 레시피: 생기면 BF.legend 확률로 여기서 준다 (지금 0)
  const [bx, by] = T?.body ? tc(T) : [sc.player.cx, sc.player.cy];
  dropMat(sc, bx, by - 6, 6 + Math.floor(Math.random() * 4));
  fr.restPending = 1;
}
