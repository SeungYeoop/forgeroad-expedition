// 탐험 시작 · 탐험 중 저장(이어 하기) · 피격 보정
import { fzHurt } from "../fusion/run.js";
import * as IT from "../items.js";
import * as VFX from "../vfx.js";
import * as SP from "../spells.js";
import * as ZN from "../zones.js";
import * as LFX from "../legendfx.js";
import * as FXT from "../fxtier.js";
import * as LT from "../loot.js";
import * as GU from "../guild.js";
import * as PK from "../passives.js";
import * as DG from "../archi_dungeon.js";
import * as GF2 from "../guildfield.js";
import { R, STARTER, sd } from "./base.js";
import { stats } from "./items.js";
import { isStone } from "./icons.js";
import { payAt } from "./cast.js";
import { SLOT_KEYS } from "./bag.js";
import { hubSync } from "./guild.js";
import { itemKey, mkItem, snapItem } from "./shops.js";
import { noteHurt } from "./death.js";
import { guardHurt, progOf } from "./combat.js";
import { zoneOfPlayer } from "./zonesys.js";

// ── 런 시작 ─────────────────────────────────────────
// 상점에서 산 장비는 1회용: 탐험을 시작하면 장착한 것 하나씩 소모된다
function consumeLoadout(d) {
  const FREE = new Set(Object.values(STARTER).flat().filter((x) => x[1] === 0).map((x) => x[0]));
  const DEF = {}; // 기본템 채워 주기 없음 (2026-11-30)
  for (const k of Object.keys(d.equip)) {
    const id = d.equip[k];
    if (!id || FREE.has(id)) continue;
    const i = d.owned.indexOf(id);
    i >= 0 && d.owned.splice(i, 1);
    if (!d.owned.includes(id)) {
      const def = DEF[k];
      d.equip[k] = def && !Object.values(d.equip).includes(def) ? def : null;
    }
  }
  R.save.write();
}

let DG_NAMED = 0;

export function startRun(scene) {
  // 던전 이름: 구역 + 던전 종류
  if (!DG_NAMED) { DG_NAMED = 1; for (const z of Object.values(ZN.BY_ID)) if (z.kind === "dungeon" && !z.duel) z.name = `${ZN.zoneOfPocket(z).name} ${DG.DUNGEON_KIND[DG.dungeonKind(z.id.slice(2))]}`, (z.short = "던전"); }
  scene.frv = null;
  const d = sd();
  scene.frDuel = null;
  const duel = GF2.duelStart(scene);
  duel && (R.save.data.activeRun = null);
  const snap = (scene.frResume = duel ? null : d.snap ?? null);
  ZN.setOpenDungeons(GU.dgOpen(GU.state(d)).map((x) => x.zid));
  const mk = (id) => (id ? mkItem(id) : null);
  scene.fr = {
    equip: snap ? Object.fromEntries(SLOT_KEYS.map((k) => [k, unpackItem(snap.equip?.[k])])) : { weapon: mk(d.equip.weapon), s1: mk(d.equip.s1), s2: mk(d.equip.s2), magic: mk(d.equip.magic), armor: mk(d.equip.armor) },
    // 저장된 가방을 들고 나간다 (쓰러지면 잃는다 · 살아 돌아오면 그대로)
    bag: snap ? (snap.bag ?? []).map(unpackItem).filter(Boolean) : duel ? [] : (consumeLoadout(d), (() => {
      const b = (d.bag ?? []).map((k) => mkItem(k)).filter(Boolean);
      d.bag = [];
      R.save.write();
      return b;
    })()),
    bagMax: 50, // 알비온식 큰 가방 (5열 × 10줄 · 스크롤, 2026-11-29)
    stones: 0, // 융합석: 탐험 중 주워 살아 돌아오면 거점에 쌓인다 (융합은 거점 융합로에서만 · 2026-11-29)
    mana: 100,
    maxMana: 100,
    manaRegen: 5,
    charge: 0,
    hits: 0,
    pickups: [],
    mats: {},
    runSeed: snap?.runSeed ?? (Math.random() * 4294967295) >>> 0,
    dgSeen: [],
    zones: [],
    ents: [],
    chain: {},
    focus: 0,
    gearT: 0,
    restPending: 0,
    relicIds: [],
    react: new WeakMap(),
    auraCd: 0,
    dash: null,
    slam: null,
    found: 0,
    fused: 0,
    attr: { ...progOf().attr },
    sp: progOf().sp,
  };
  R.save.data.skillSlots = 3;
  if (snap) {
    Object.assign(scene.fr, { mats: snap.mats ?? {}, visited: snap.visited ?? {}, relicIds: snap.relicIds ?? [] });
    // 골드 · 처치 · 시간 이어 받기 (id는 새 것)
    for (const [k, v] of Object.entries(snap.run ?? {})) k !== "id" && (scene.run[k] = v);
  }
}

// ── 탐험 중 저장 (2026-12-02): 게임을 나갔다 와도 같은 자리 · 같은 짐으로 이어 한다 ──
//   3초마다, 그리고 창을 숨기거나 닫을 때 저장한다. 쓰러지거나 귀환하면 지운다 (쓰러진 벌은 그대로)
const packItem = (it) => (!it ? null : isStone(it) || LT.isLoot(it) ? { key: itemKey(it) } : { item: snapItem(it) });

let UNP = 0;

const unpackItem = (p) => (!p ? null : p.key ? mkItem(p.key) : p.item ? { ...JSON.parse(JSON.stringify(p.item)), uid: `sn_${Date.now().toString(36)}_${++UNP}` } : null);

export function dropSnap() {
  const d = sd();
  d.snap && ((d.snap = null), R.save.write());
}

export function saveSnap(sc, z0 = null) {
  const fr = sc?.fr, p = sc?.player;
  if (!fr || fr.hub || fr.settled || sc.frDuel || sc.dying || sc.cleaned || !p || p.dead || !sc.run) return;
  const d = sd(), old = d.snap, z = z0 ?? (sc.frLoad ? null : zoneOfPlayer(sc));
  const s = { equip: {}, bag: fr.bag.map(packItem), mats: fr.mats ?? {}, visited: fr.visited ?? {}, relicIds: fr.relicIds ?? [], runSeed: fr.runSeed, hp: p.hp, mana: fr.mana, at: Date.now() };
  for (const k of SLOT_KEYS) s.equip[k] = packItem(fr.equip[k]);
  s.run = {};
  for (const [k, v] of Object.entries(sc.run)) (typeof v === "number" || typeof v === "string" || typeof v === "boolean" || k === "bossIds" || k === "codex" || k === "msDists") && (s.run[k] = v);
  // 자리: 구역 안에서 땅을 밟고 있을 때만 새로 적는다
  if (z && (z0 || z.kind === "zone" || z.kind === "dungeon")) {
    s.zid = z.id;
    if (!z0 && p.body?.onGround) (s.tx = sc.world.gtx(p.x) - z.c0 * 32), (s.py = Math.round(p.body.y)), (s.face = p.facing);
    else if (old?.zid === z.id) (s.tx = old.tx), (s.py = old.py), (s.face = old.face);
  } else if (old) (s.zid = old.zid), (s.tx = old.tx), (s.py = old.py), (s.face = old.face);
  s.killed = [...(sc.killed ?? [])], s.bosses = [...(sc.bossDefeated ?? [])];
  // 연 상자와 남은 내용물
  s.chests = [...(sc.evm?.state ?? [])].filter(([, v]) => v?.opened).map(([k, v]) => [k, (v.contents ?? []).map(packItem)]);
  d.snap = s;
  R.save.touch();
}

// 저장된 탐험을 되살린다 (zoneBegin에서). 돌려주는 값 = 구역
export function resumeRun(sc) {
  const s = sc.frResume, z = s && ZN.BY_ID[s.zid];
  if (!z) return null;
  for (const k of s.killed ?? []) sc.killed.add(k);
  for (const k of s.bosses ?? []) sc.bossDefeated.add(k);
  for (const [k, list] of s.chests ?? []) Object.assign(sc.evm.st(k), { opened: !0, contents: list.map(unpackItem) });
  const p = sc.player;
  s.hp > 0 && (p.hp = Math.max(1, Math.min(p.maxHp, s.hp)));
  s.mana != null && (sc.fr.mana = s.mana);
  return z;
}

export function applyLoadout(scene) {
  if (scene.fr?.hub) return hubSync(scene);
  const p = scene.player;
  if (!p) return;
  const keep = p.skills.cds.slice();
  p.applyStats(stats(scene));
  for (let i = 0; i < 3; i++) p.skills.cds[i] = Math.min(keep[i] ?? 0, p.skills.maxCds[i]);
}

// ── 피격 보정 (방어구) ─────────────────────────────
export function hurtMod(player, S, C) {
  const sc = player.host;
  sc && (sc.frLastHurt = sc.time?.now ?? 0); // 귀환: 맞은 뒤 4초는 전투 중
  sc && noteHurt(sc, S, C); // 사망 화면: 받은 피해 기록
  const fr = sc?.fr;
  if (!fr) return C;
  const fx = fr.afx ?? {};
  fx.dmgRed && (C *= 1 - Math.min(0.6, fx.dmgRed));
  !S.melee && fx.projRed && (C *= 1 - fx.projRed);
  if (!1) {
    C *= 1 - Math.min(0.9, fx.block);
    sc.fx.burst("spark", player.cx + player.facing * 8, player.cy, 6, 0xd0e0ff);
    fx.blockStun && S.attacker && !S.attacker.dead && S.attacker.statuses.apply({ type: "stun", chance: 1, dur: 0.8 }, 0);
  }
  fx.dodge && Math.random() < fx.dodge && ((C = 0), sc.fx.text(player.cx, player.body.y - 34, "회피", "#c8ffe0"));
  C = fzHurt(sc, player, S, C); // 5단계 융합 방어구 (가시 판금 등)
  C = guardHurt(sc, player, S, C);
  C = SP.hurtHook(sc, player, S, C);
  fx.manaOnHurt && (fr.mana = Math.min(fr.maxMana, fr.mana + fx.manaOnHurt));
  fx.lowHpDef && player.hp < player.maxHp * 0.3 && (C *= 1 - fx.lowHpDef * 0.5);
  fx.iceArmor && Math.random() < 0.3 && player.buff("dmgReduce", 3, 0.4, "shield", "얼음 갑옷");
  // 마법 갑옷: 피격 시 마법 발동
  const a = fr.equip.armor;
  if (a && (a.cat === "MA" || (a.legend && a.kind === "armor")) && fr.auraCd <= 0) {
    fr.auraCd = 4;
    a.legend && LFX.cast(sc, a, { impact: (x, y) => VFX.impact(sc, a.el, x, y, 1.6) });
    const mid = [a.primary, a.secondary, a.third].find((x) => IT.BASE[x]?.kind === "magic");
    mid && FXT.run(FXT.tierOf(a), () => payAt(sc, a, a.el, [VFX.payloadOf(mid)], player.cx, player.cy, 1.2, 0.9));
  }
  C = PK.hurt(sc, player, C, S);
  C = GF2.duelHurt(sc, player, C);
  return C;
}
