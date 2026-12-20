// 명중(속성·각인) · 큰 알림 · 처치
import * as IT from "../items.js";
import * as VFX from "../vfx.js";
import { interp } from "../interp.js";
import * as SP from "../spells.js";
import * as LOOK from "../look.js";
import * as SKF from "../skillfx.js";
import * as PFX from "../pfx.js";
import * as LFX from "../legendfx.js";
import * as FXT from "../fxtier.js";
import * as FXP from "../fxp.js";
import * as LT from "../loot.js";
import * as PK from "../passives.js";
import * as HM from "../foes/human.js";
import * as BAL from "../balance.js";
import * as GF2 from "../guildfield.js";
import { R, dispEl, elTxtOn, rnd } from "./base.js";
import { itemIcon } from "./icons.js";
import { applyLoadout } from "./runstate.js";
import { applyMods, boom, flashLine, groundY, makeK, nearest, params, ringFx, runAction, skyPillar, spirit, targetsIn, targetsRect, tc } from "./cast.js";
import { addZone } from "./fields.js";
import { dropItem, dropMat, dropPouches, gainStoneDrop, randomItem } from "./loot.js";
import { guildKill } from "./guild.js";
import { brokenMult } from "./foes.js";
import { killStage, killWeight } from "./zonesys.js";
import { skinDrop } from "./gather.js";
import { reactFx } from "./fxbridge.js";
import { WMBOOK } from "../fusion/wmbook.js";
import { fzDash, fzArmor } from "../fusion/run.js";

// ── 명중 시 (속성·각인) ─────────────────────────────
export const HUMANS = HM.HUMANS;

export const perkCrit = (sc, T, C) => PK.forceCrit(sc, T, C);

export const perkDmg = (sc, T, C) => (sc.fr ? PK.dmgMult(sc, T, C) * GF2.dmgMult(sc, T, C) : 1);

export const perkLs = (sc) => PK.lifesteal(sc);

export const perkDash = (sc) => (PK.onDash(sc), fzDash(sc)); // 방어구+마법 대시 (fusion/am.js)

// 전설 무기의 우클릭 특수: 그 전설의 문양이 머리 위에 뜬다 (4초에 한 번)
export function legendSpecial(p) {
  const sc = p.host, fr = sc?.fr, w = fr?.equip?.weapon;
  w && sc.add && FXT.castFx(sc, FXP.play, p, FXP.colOf(w.el ? VFX.pfxEl(w.el) : "phys"));
  if (!w?.legend || !sc.enemies || sc.time.now - (fr.lgSpT ?? -1e9) < 4000) return;
  fr.lgSpT = sc.time.now;
  LFX.cast(sc, w, { dim: 0.3, burst: !1 });
}

// 무기에서 나오는 모든 이펙트는 낀 무기의 티어로 (fxtier.js)
export const wpnTier = (p, f) => FXT.run(FXT.tierOf(p.weapons?.def?.frItem), f);

export const perkSteady = (p) => !!p.host?.run && PK.kbImmune(p);

export function onHit(sc, T, C, dealt) {
  const fr = sc.fr;
  if (!fr || T.dead === void 0) return;
  PK.onHit(sc, T, C, dealt);
  LOOK.onHit(sc, T, C, dealt);
  const p = sc.player;
  const weaponHit = C.source === "weapon" || C.source === "special";
  if (weaponHit) {
    const w = fr.equip.weapon;
    const wm = fr.wmods ?? {};
    fr.hits++;
    w?.el && applyEl(sc, T, w.el, C.dmg, w.magicLine ? 0.6 : 0.4);
    fr.focus > 0 && (fr.focus--, fr.focus > 0 && p.buff("critNext", 30, 1, "crit", "집중"));
    wm.manaOnHit && (fr.mana = Math.min(fr.maxMana, fr.mana + wm.manaOnHit));
    wm.chain && Math.random() < 0.5 && sc.effects.chainLightning(T, wm.chain);
    wm.boomEvery && fr.hits % 3 === 0 && boom(sc, T.body.x, T.body.y - T.body.h / 2, 34, C.dmg * 0.8, w?.el, w);
    wm.echoEvery && fr.hits % 3 === 0 && sc.time.delayedCall(90, () => T.dead || sc.hitTarget(T, { ...C, source: "proc", noCrit: !0 }));
    wm.execute && !T.dead && T.kind !== "boss" && !T.isElite && T.hp / T.maxHp < wm.execute && (T.receive(T.hp + 1, !0, { ...C, knock: 0 }));
    wm.bleed && T.statuses.apply({ type: "bleed", chance: 1, dur: 3, power: 0.22 }, C.dmg);
    wm.stunEvery && fr.hits % 5 === 0 && T.statuses.apply({ type: "stun", chance: 1, dur: 0.5 }, 0);
    wm.ghost && Math.random() < 0.5 && sc.time.delayedCall(120, () => T.dead || sc.hitTarget(T, { ...C, dmg: C.dmg * wm.ghost, source: "proc", noCrit: !0 }));
    wm.slowHit && T.statuses.apply({ type: "chill", chance: 1, dur: 1.5, power: wm.slowHit }, 0);
    wm.pullHit && T.kind !== "boss" && (T.body.vx += Math.sign(p.cx - T.body.x) * 120);
    wm.sacrifice && p.hp > 2 && (p.hp -= 1);
    wm.shieldEvery && fr.hits % 10 === 0 && p.buff("dmgReduce", 3, 0.3, "shield", "보호막");
    wm.awaken;
    // 기술 무기: 공격 횟수로 충전
    // 조합책(fusion/ws.js)에 있는 무기+스킬은 옛 "때린 횟수로 충전해 스킬 발동"을 하지 않는다 — 무기가 그 기술을 직접 펼친다
    if (w && ((w.cat === "WS" && !WMBOOK[p.weapons.def?.fuse]) || (w.legend && w.kind === "weapon"))) {
      const sid = [w.secondary, w.third].find((x) => IT.BASE[x]?.kind === "skill");
      if (sid) {
        fr.charge++;
        const need = Math.round(IT.baseCooldown(sid) * 1.6);
        if (fr.charge >= need) {
          fr.charge = 0;
          sc.fx.text(p.cx, p.body.y - 40, IT.BASE[sid].name + "!", "#ffd84a");
          w.legend && LFX.cast(sc, w, { impact: (x, y) => VFX.impact(sc, w.el, x, y, 1.6) });
          runAction(sc, sid, w, { mult: 1, el: w.el });
        }
      }
    }
    // 마법 무기: 4타마다 마법이 섞임
    w?.el && VFX.impact(sc, w.el, T.body.x, T.body.y - T.body.h / 2, 0.3);
    const WS = w && w.tier > 0 ? interp(w) : null;
    if (WS) {
      applyMods(sc, T, { ...WS.m, knockup: 0, pull: WS.m.pull && Math.random() < 0.3, stun: 0, exec: WS.m.exec }, dealt, C.dmg);
      WS.m.every && fr.hits % WS.m.every === 0 && T.statuses.apply({ type: "stun", chance: 1, dur: WS.m.stun ?? 1 }, 0);
      const mid = WS.emit;
      // 조합책(fusion/wm)에 있는 무기+마법 쌍은 옛 자동 마법을 내지 않는다 — 그 쌍의 마법이 직접 나온다
      if (mid && (w.cat === "WM" || w.cat === "LG") && !WMBOOK[p.weapons.def?.fuse]) {
        const len = Math.max(1, p.weapons.def?.combo?.length ?? 3);
        let go = !1, at = "hand";
        if (WS.when === "swing") (go = fr.emCd <= 0) && (fr.emCd = 0.35);
        else if (WS.when === "hit") ((go = Math.random() < 0.4), (at = "t"));
        else if (WS.when === "finisher") ((go = fr.hits % len === 0), (at = WS.pat === "up" || WS.pat === "radial" ? "t" : "hand"));
        if (go) {
          const K = makeK(sc, w, { el: w.el, mult: 0.7, spec: WS }, !0);
          const x = at === "t" ? T.body.x : p.cx + p.facing * 10, y = at === "t" ? T.body.y - T.body.h / 2 : p.cy - 2;
          VFX.emitFx(K, mid, x, y, p.facing > 0 ? 0 : Math.PI, WS.pat, WS.n, WS.m, 0.8);
        }
      }
    }
  } else if (C.frEl !== void 0) {
    C.frEl && applyEl(sc, T, C.frEl, C.dmg, C.frElChance ?? 1, C.frStacks);
    C.frStun && T.statuses.apply({ type: "stun", chance: 1, dur: C.frStun }, 0);
    C.frLs && p.heal(dealt * C.frLs, !1);
    C.frChain && sc.effects.chainLightning(T, C.frChain);
  }
  // 반사 등은 생략. 피해 증가 상태 처리는 hitTarget에서
}

export function dmgTakenMult(T) {
  let m = 1;
  T.statuses.has("erode") && (m *= 1.15 * (T._frPitch ? 1.25 : 1));
  const cu = T.statuses.get("curse");
  cu && cu.t > 0 && (m *= 1 + Math.min(0.6, cu.power));
  T._frPetrify > 0 && (m *= 2);
  m *= brokenMult(T);
  m *= SP.takenHook(T);
  return m;
}

// 속성 상태이상
export function applyEl(sc, T, el, dmg, chance = 1, stacks = 0) {
  if (!el || T.dead || Math.random() > chance) return;
  const E = IT.ELEMS[el];
  if (!E) return;
  const pure = E.kind === "pure";
  const pm = pure ? 2 : 1;
  const parts = pure ? [E.base] : E.parts;
  for (const pt of parts) baseStatus(sc, T, pt, dmg, pm, stacks);
  const now = sc.time.now;
  if (E.kind === "comp") {
    const last = sc.fr.react.get(T) ?? -1e9;
    if (now - last > 900) {
      sc.fr.react.set(T, now);
      reaction(sc, T, E, dmg);
    }
  } else if (pure && Math.random() < 0.18) {
    const last = sc.fr.react.get(T) ?? -1e9;
    now - last > 1200 && (sc.fr.react.set(T, now), pureBurst(sc, T, E, dmg));
  }
}

// 상태 글자(빙결 · 기절 · 석화)는 같은 적에게 2초에 한 번만 — 연타 무기에서 글자가 겹겹이 쌓여 화면을 덮지 않게 (효과는 그대로)
function stTxt(sc, T, s, col) {
  if (!elTxtOn()) return; // 설정 「원소 속성 글자」(기본 끔)
  const now = sc.time.now;
  if ((T._frTxt ?? -1e9) > now) return;
  T._frTxt = now + 2000;
  sc.fx.text(T.body.x, T.body.y - T.body.h - 10, s, col);
}
function baseStatus(sc, T, k, dmg, pm, stacks) {
  const st = T.statuses;
  switch (k) {
    case "fire":
      st.apply({ type: "burn", chance: 1, dur: 3, power: 0.22 * pm }, dmg);
      break;
    case "ice":
      st.apply({ type: "chill", chance: 1, dur: 2.5, power: 0.35 }, 0);
      T._frIce = (T._frIce ?? 0) + 1 + (stacks ?? 0);
      if (T._frIce >= 5) {
        T._frIce = 0;
        st.apply({ type: "freeze", chance: 1, dur: 1.5 * pm }, 0);
        PFX.play(sc, "ice", "burst", 1, T.body.x, T.body.y - T.body.h / 2);
        stTxt(sc, T, "빙결", "#90e0ff");
      }
      break;
    case "lightning":
      Math.random() < 0.3 * pm && sc.effects.chainLightning(T, pm > 1 ? 4 : 1);
      break;
    case "wind":
      T.kind !== "boss" && (T.body.vx += sc.player.facing * 90 * pm);
      T._frWind = (T._frWind ?? 0) + 1;
      T._frWind >= 3 && T.kind !== "boss" && ((T._frWind = 0), (T.body.vy = -300));
      break;
    case "earth":
      T._frEarth = (T._frEarth ?? 0) + 1 + (stacks ?? 0);
      st.apply({ type: "armorBreak", chance: 1, dur: 3, power: Math.min(0.4, 0.08 * T._frEarth) }, 1);
      if (T._frEarth >= 3) {
        T._frEarth = 0;
        st.apply({ type: "stun", chance: 1, dur: pm > 1 ? 2 : 1 }, 0);
        pm > 1 && (T._frPetrify = 2);
        stTxt(sc, T, pm > 1 ? "석화" : "기절", "#e0b878");
      }
      break;
    case "poison":
      st.apply({ type: "poison", chance: 1, dur: 4, power: 0.18 * pm }, dmg);
      break;
    case "light":
      T._frMark = (T._frMark ?? 0) + 1 + (stacks ?? 0);
      if (T._frMark >= 3) {
        T._frMark = 0;
        const [x, y] = tc(T);
        skyPillar(sc, x, T.body.y, 0xfff4b0, 10, 300);
        for (const t of targetsIn(sc, x, y, 36)) sc.hitTarget(t, params(sc, null, dmg * 0.9, { el: null, element: "light", knock: 60, source: "aoe", noReact: !0 }));
        sc.player.heal(sc.player.maxHp * 0.02 * pm, !1);
      }
      break;
    case "dark":
      st.apply({ type: "erode", chance: 1, dur: 4 }, 1);
      pm > 1 && (T._frPitch = 1);
      break;
  }
}

function pureBurst(sc, T, E, dmg) {
  const [x, y] = tc(T);
  elTxtOn() && (T._frRx ?? -1e9) < sc.time.now && ((T._frRx = sc.time.now + 2500), sc.fx.text(x, T.body.y - T.body.h - 16, `${E.name}!`, E.css)); // 반응 글자도 같은 적에게 2.5초에 한 번
  boom(sc, x, y, 48, dmg * 1.5, E.id, null, 2);
}

// 복합 속성 반응 (기획서 0-2). 반응 터짐은 무기 · 마법 본래 이펙트가 아니라서 티어 크기를 반쯤만 (겹치면 흰 덩어리가 적을 가린다)
const reaction = (sc, T, E, dmg) => FXT.run(FXT.CUR.g && Math.min(FXT.CUR.g, 2 + Math.ceil(FXT.CUR.g / 3)), () => reaction0(sc, T, E, dmg));
function reaction0(sc, T, E, dmg) {
  const [x, y] = tc(T);
  const p = sc.player;
  const D = Math.max(dmg, p.stats.atk * p.atkMult()) * (1 + (p.host.fr.wmods?.reactDmg ?? 0));
  const c = E.color;
  elTxtOn() && (T._frRx ?? -1e9) < sc.time.now && ((T._frRx = sc.time.now + 2500), sc.fx.text(x, T.body.y - T.body.h - 16, `${E.name}!`, E.css)); // 반응 글자도 같은 적에게 2.5초에 한 번
  PFX.MIX[E.id] ? PFX.playMix(sc, E.id, 1, x, y) : PFX.play(sc, PFX.PAL5[E.base ?? E.parts[0]] ? E.base ?? E.parts[0] : "arcane", "burst", 1, x, y);
  const prm = (m, extra = {}) => params(sc, null, D * m, { el: null, element: dispEl(E.id), knock: 160, stagger: 0.4, source: "aoe", noReact: !0, ...extra });
  const area = (r, m, extra) => {
    for (const t of targetsIn(sc, x, y, r)) sc.hitTarget(t, prm(m, { dir: t.body.x < x ? -1 : 1, ...extra }));
  };
  switch (E.fx) {
    case "blast":
      PFX.playMix(sc, "steam", 2, x, y), SKF.dust(sc, x, groundY(sc, x, T.body.y - 4), 6, { sp: 1.4 });
      area(54, 1.5);
      sc.fx.shake(3);
      R.sound.play("explosion", 0.8);
      break;
    case "blastPoison":
      PFX.playMix(sc, "sulfur", 2, x, y);
      for (const t of targetsIn(sc, x, y, 54)) (t.statuses.apply({ type: "burn", chance: 1, dur: 3, power: 0.25 }, D), t.statuses.apply({ type: "poison", chance: 1, dur: 4, power: 0.2 }, D));
      area(54, 1.2);
      R.sound.play("explosion", 0.7);
      break;
    case "beam": {
      const d = p.facing;
      flashLine(sc, x - d * 30, y, x + d * 360, y, c, 7, 320);
      for (const t of targetsRect(sc, x, x + d * 360, y - 14, y + 18)) sc.hitTarget(t, prm(1.4, { dir: d }));
      R.sound.play("lightning");
      break;
    }
    case "spreadBurn":
      for (const t of targetsIn(sc, x, y, 80)) t.statuses.apply({ type: "burn", chance: 1, dur: E.id === "hellfire" ? 8 : 4, power: 0.3 }, D);
      ringFx(sc, x, y, 80, c);
      break;
    case "lavaPool":
      addZone(sc, { kind: "pool", x, y: groundY(sc, x, T.body.y - 4), r: 46, t: 3, it: null, el: "fire", dmg: D * 0.35, tick: 0.4 });
      break;
    case "bogPool":
      addZone(sc, { kind: "pool", x, y: groundY(sc, x, T.body.y - 4), r: 46, t: 3, it: null, el: "poison", dmg: D * 0.2, tick: 0.5, slow: 1 });
      T.statuses.apply({ type: "stun", chance: 1, dur: 2 }, 0);
      break;
    case "holyFire":
      skyPillar(sc, x, T.body.y, c, 16, 420);
      area(60, 1.4);
      break;
    case "shatter":
      if (T.statuses.has("freeze") || T.statuses.has("chill")) {
        T.statuses.clear("freeze");
        reactFx(sc, "shatter", x, y, T.body.y);
        sc.hitTarget(T, prm(3, { knock: 120 }));
        R.sound.play("ice");
      }
      break;
    case "blizzard":
      for (const t of targetsIn(sc, x, y, 90)) t.statuses.apply({ type: "chill", chance: 1, dur: 3, power: 0.6 }, 0);
      VFX.spiral(sc, x, y, 80, c);
      for (let k = 0; k < 6; k++) sc.time.delayedCall(k * 45, () => PFX.play(sc, "ice", "burst", 0, x + rnd(-70, 70), y + rnd(-40, 20)));
      area(90, 0.6);
      break;
    case "root":
      for (const t of targetsIn(sc, x, y, 60)) (t.statuses.apply({ type: "stun", chance: 1, dur: 1.5 }, 0), t.statuses.apply({ type: "chill", chance: 1, dur: 3, power: 0.5 }, 0));
      SKF.spike(sc, x - 8, T.body.y, 18, { ice: !0 }), SKF.spike(sc, x + 9, T.body.y, 13, { ice: !0 });
      break;
    case "frostbite":
      T.statuses.apply({ type: "poison", chance: 1, dur: 6, power: 0.4 }, D);
      T.statuses.apply({ type: "chill", chance: 1, dur: 5, power: 0.5 }, 0);
      break;
    case "shield":
      p.buff("dmgReduce", 4, 0.35, "shield", E.name);
      VFX.ring(sc, p.cx, p.cy, 26, c, 380);
      break;
    case "reflect":
      p.buff("dmgReduce", 4, 0.25, "shield", E.name);
      for (let k = 0; k < 3; k++) spirit(sc, p.cx + rnd(-20, 20), p.cy - 20, "earth");
      break;
    case "spirit":
      spirit(sc, x, y - 10, E.parts[1]);
      spirit(sc, x, y - 10, E.parts[1]);
      break;
    case "storm": {
      const ts = nearest(sc, x, y, 220, 5);
      ts.forEach((t, i) => sc.time.delayedCall(i * 70, () => {
        const [tx, ty] = tc(t);
        sc.effects.bolt([{ x: tx, y: ty - 200 }, { x: tx, y: ty }]);
        t.dead || sc.hitTarget(t, prm(0.9));
      }));
      R.sound.play("lightning");
      break;
    }
    case "pull":
      for (const t of targetsIn(sc, x, y, 130)) t !== T && t.kind !== "boss" && (t.body.x += (x - t.body.x) * 0.6);
      ringFx(sc, x, y, 130, c);
      area(40, 0.8);
      break;
    case "paralyze":
      T.statuses.apply({ type: "stun", chance: 1, dur: 2 }, 0);
      T.statuses.apply({ type: "poison", chance: 1, dur: 4, power: 0.36 }, D);
      break;
    case "bigBolt":
      skyPillar(sc, x, T.body.y, c, 18, 500);
      sc.effects.bolt([{ x, y: y - 260 }, { x, y }]);
      area(50, 2.6, { heavy: !0 });
      sc.fx.shake(5);
      SKF.dim(sc, 0.3, 120);
      R.sound.play("lightning");
      break;
    case "trueDmg":
      sc.hitTarget(T, prm(1.2, { frTrue: !0, knock: 60 }));
      VFX.ring(sc, x, y, 20, c, 300);
      break;
    case "blind":
      for (const t of targetsIn(sc, x, y, 90)) t.statuses.apply({ type: "stun", chance: 0.5, dur: 0.8 }, 0);
      SKF.dust(sc, x - 30, groundY(sc, x, T.body.y - 4), 5, { sp: 1.6 }), SKF.dust(sc, x + 30, groundY(sc, x, T.body.y - 4), 5, { sp: 1.6 });
      break;
    case "spreadPoison":
      for (const t of targetsIn(sc, x, y, 90)) t.statuses.apply({ type: "poison", chance: 1, dur: 5, power: 0.25 }, D);
      ringFx(sc, x, y, 90, c);
      break;
    case "haste":
      p.buff("speed", 5, 0.3, "speed", E.name);
      p.buff("berserkSpd", 5, 0.3, "speed", E.name);
      break;
    case "fear":
      for (const t of targetsIn(sc, x, y, 100)) t.kind !== "boss" && ((t.body.vx = Math.sign(t.body.x - p.cx) * 320), t.statuses.apply({ type: "stun", chance: 1, dur: 1.5 }, 0));
      break;
    case "gold":
      sc.dropGold(x, y, 25);
      break;
    case "maxHpCut":
      !T._frCursed && T.kind !== "boss" && ((T._frCursed = !0), (T.maxHp = Math.round(T.maxHp * 0.8)), (T.hp = Math.min(T.hp, T.maxHp)));
      T._frCursed || ((T._frCursed = !0), sc.hitTarget(T, prm(1)));
      break;
  }
}

// ── 화면 가운데 큰 알림 (2026-11-28, 알비온식) ──────────
//   장식 띠가 펼쳐지고 → 아이콘 · 제목 · 설명 → 잠시 뒤 접힌다. 여러 개면 차례로
//   o: { title, sub, color(숫자), css, icon(텍스처 키), small(작은 알림), sound }
export function bigNotice(scene, o) {
  if (!scene?.add) return;
  (scene.frNotes ??= []).push(o);
  scene.frNoteBusy || nextNotice(scene);
}

function nextNotice(sc) {
  const o = sc.frNotes?.shift();
  if (!o || !sc.sys?.isActive?.()) return void (sc.frNoteBusy = 0);
  sc.frNoteBusy = 1;
  const ADD = R.Phaser.BlendModes.ADD, W = R.GAME_W, small = !!o.small;
  const pw = small ? 230 : 330, ph = small ? 30 : 56, y = small ? 54 : 70;
  const col = o.color ?? 0xffd070, css = o.css ?? "#ffe08a";
  const C = sc.add.container(W / 2, y).setScrollFactor(0).setDepth(60);
  const glow = sc.add.image(0, 0, "vx_glow").setTint(col).setBlendMode(ADD).setScale(pw / 40, ph / 26).setAlpha(0.35);
  const g = sc.add.graphics();
  // 띠 꼬리 (양끝 제비꼬리)
  const tail = (s) => {
    const x = (s * pw) / 2;
    g.fillStyle(0x2a1a0c, 0.95).fillTriangle(x, -ph / 2 + 6, x + s * 22, -ph / 2 + 6, x + s * 12, 0).fillTriangle(x, ph / 2 - 6, x + s * 22, ph / 2 - 6, x + s * 12, 0);
    g.fillStyle(0x2a1a0c, 0.95).fillRect(Math.min(x, x + s * 12), -ph / 2 + 6, 12, ph - 12);
    g.lineStyle(1, 0xc8a050, 0.9).lineBetween(x, -ph / 2 + 6, x + s * 22, -ph / 2 + 6).lineBetween(x + s * 22, -ph / 2 + 6, x + s * 12, 0).lineBetween(x + s * 12, 0, x + s * 22, ph / 2 - 6).lineBetween(x + s * 22, ph / 2 - 6, x, ph / 2 - 6);
  };
  tail(-1), tail(1);
  // 판: 어두운 가죽 + 금 테두리 두 줄 + 모서리 마름모
  g.fillStyle(0x140c08, 0.94).fillRect(-pw / 2, -ph / 2, pw, ph);
  g.fillStyle(col, 0.1).fillRect(-pw / 2, -ph / 2, pw, ph / 2);
  g.lineStyle(2, 0xc8a050, 1).strokeRect(-pw / 2, -ph / 2, pw, ph);
  g.lineStyle(1, 0x6a4a20, 1).strokeRect(-pw / 2 + 4, -ph / 2 + 4, pw - 8, ph - 8);
  g.lineStyle(1, col, 0.8).lineBetween(-pw / 2 + 8, ph / 2 - 6, pw / 2 - 8, ph / 2 - 6);
  for (const [cx, cy] of [[-pw / 2, -ph / 2], [pw / 2, -ph / 2], [-pw / 2, ph / 2], [pw / 2, ph / 2]]) g.fillStyle(0xe8c070, 1).fillTriangle(cx - 4, cy, cx, cy - 4, cx + 4, cy).fillTriangle(cx - 4, cy, cx, cy + 4, cx + 4, cy);
  const parts = [glow, g];
  let tx = 0;
  if (o.icon && !small) {
    const ix = -pw / 2 + 30;
    parts.push(sc.add.image(ix, 0, "ui_medal").setScale(0.85), sc.add.image(ix, 0, o.icon).setScale(1.5));
    const ring = sc.add.image(ix, 0, "vx_glow").setTint(col).setBlendMode(ADD).setScale(1.1).setAlpha(0.6);
    parts.push(ring);
    sc.tweens.add({ targets: ring, alpha: 0.2, scale: 1.4, duration: 700, yoyo: !0, repeat: -1 });
    tx = 22;
  }
  const t1 = R.mkText(sc, tx, small ? 0 : -9, o.title ?? "", small ? "small" : "big", css, { stroke: "#140a04", strokeThickness: 4 }).setOrigin(0.5);
  parts.push(t1);
  if (o.sub && !small) parts.push(R.mkText(sc, tx, 14, o.sub, "tiny", "#e8d8b8", { stroke: "#140a04", strokeThickness: 3 }).setOrigin(0.5));
  C.add(parts);
  C.setScale(0.05, 1).setAlpha(0);
  R.sound.play(o.sound ?? (small ? "buff" : "levelup"));
  // 반짝이는 가루
  const sp = !small && sc.time.addEvent({ delay: 90, repeat: 20, callback: () => sc.fx?.burst?.("glow", W / 2 + (Math.random() - 0.5) * pw, y + (Math.random() - 0.5) * ph, 1, col) });
  void sp;
  sc.tweens.add({
    targets: C,
    scaleX: 1,
    alpha: 1,
    duration: 260,
    ease: "Back.easeOut",
    onComplete: () =>
      sc.tweens.add({
        targets: C,
        alpha: 0,
        y: y - 10,
        delay: small ? 1300 : 2600,
        duration: 320,
        onComplete: () => (C.destroy(), nextNotice(sc)),
      }),
  });
}

// ── 처치 시 ─────────────────────────────────────────
// 운명 보드 명성: 낀 장비 계열마다 (무기 100% · 방어구 50% · 기술·마법 40%). 강한 적·높은 티어 지역일수록 많이
export function fameOnKill(sc, T, mult = 1) {
  const fr = sc.fr;
  if (!fr || !R.save?.data) return;
  IT.bindDestiny(R.save.data);
  const def = T.def ?? {};
  const base = BAL.fameOf(killStage(sc, def.id)) * mult;
  const e = fr.equip ?? {};
  const gains = [[e.weapon, 1], [e.armor, 0.5], [e.s1, 0.4], [e.s2, 0.4], [e.magic, 0.4]];
  const h = sc.hud?.();
  for (const [it, k] of gains) {
    const u = it && IT.addFame(it, base * k);
    if (!u || !(u.tierUp || u.lineUp || u.specUp)) continue;
    // 처치로 뜨는 글은 없앴지만 티어 해금은 알린다 (2026-12-02)
    if (u.tierUp) R.sound.play("levelup", 0.6);
    if (u.tierUp) bigNotice(h, { title: `티어 ${IT.GRADE_ROMAN[u.tierUp]} 해금`, sub: `운명 보드 · ${u.lineName} ${u.lineUp}레벨 — 이제 티어 ${IT.GRADE_ROMAN[u.tierUp]} 장비를 낄 수 있다`, css: IT.GRADE_CSS[u.tierUp], color: parseInt(String(IT.GRADE_CSS[u.tierUp] ?? "#ffd070").slice(1, 7), 16), icon: itemIcon(sc, it) });
    applyLoadout(sc);
  }
}

export function onKill(sc, T) {
  const fr = sc.fr;
  if (!fr) return;
  const p = sc.player;
  const [x, y] = tc(T);
  // 마무리 한 방: 짧게 멈춤
  sc.fx.stop(T.isElite ? 0.14 : 0.1);
  if (T.statuses.has("erode")) {
    PFX.play(sc, "dark", "burst", 2, x, y);
    for (const t of targetsIn(sc, x, y, T._frPitch ? 70 : 46)) t !== T && sc.hitTarget(t, params(sc, null, p.stats.atk * p.atkMult() * 1.2, { el: null, element: "dark", source: "aoe", noReact: !0 }));
  }
  SP.killHook(sc, T);
  LOOK.onKill(sc, T);
  const fx = fr.afx ?? {};
  fx.killGuard && p.buff("dmgReduce", 2, fx.killGuard, "shield", "뼈 갑옷");
  fx.killHeal && p.heal(fx.killHeal, !1);
  fx.killIframe && (p.iframes = Math.max(p.iframes, 1));
  const wm = fr.wmods ?? {};
  wm.spiritOnKill && Math.random() < wm.spiritOnKill && spirit(sc, x, y, fr.equip.weapon?.el);
  // 드롭
  const def = T.def ?? {};
  if (T.opts?.summoned) return;
  guildKill(sc, T);
  PK.onKill(sc, T);
  fzArmor(sc, "kill", { x: T.body.x, y: T.body.y - T.body.h / 2, t: T, dir: Math.sign(T.body.x - (sc.player?.cx ?? T.body.x)) || 1 }); // 방어구+방어구 처치
  // 몬스터 전리품 (2026-11-29): 종마다 희귀도 확률로 (정예 · 엔진 정예 3배)
  {
    const lids = LT.lootOf(def.id), k = T.isElite || LT.LOOT[lids[0]]?.elite ? 3 : 1;
    const P = BAL.POUCH, V = BAL.valueOf(killStage(sc, def.id)), ks = BAL.sizeLoot(T.size); // ks: 큰 개체일수록 더 (balance.js SIZE_REWARD)
    if (Math.random() < Math.min(0.95, (k > 1 ? P.pe : P.p) * Math.sqrt(ks))) sc.time.delayedCall(40, () => sc.fr && dropPouches(sc, x, y - 2, V * (k > 1 ? P.ve : P.v) * Math.sqrt(ks) * (0.7 + Math.random() * 0.6)));
    let nDrop = 0;
    for (const lid of lids) {
      // 기대 개수 = 확률 × ks: 1을 넘으면 그만큼 더 떨어진다 (작은 개체는 덜)
      const L = LT.LOOT[lid], ex = Math.min(0.95, LT.DROP_P[L.rar] * k) * ks;
      const cnt = Math.floor(ex) + (Math.random() < ex % 1 ? 1 : 0);
      for (let c = 0; c < cnt; c++) (nDrop++, sc.time.delayedCall(nDrop * 70, () => sc.fr && dropItem(sc, x, y - 8, LT.makeLoot(lid, 1))));
    }
    // 가죽칼이 가방에 있으면 짐승에서 날가죽 (3단계)
    sc.time.delayedCall((nDrop + 1) * 70, () => sc.fr && skinDrop(sc, T, x, y - 8));
  }
  fameOnKill(sc, T, killWeight(T));
  const luck = 1 + (wm.luck ?? 0);
  if (T.opts?.midBoss) {
    // 중간 보스: 아이템 잔뜩 + 융합석
    const n = 1 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) sc.time.delayedCall(i * 120, () => dropItem(sc, x, y - 6, randomItem(sc, void 0, 0, 0.4, "boss")));
    sc.time.delayedCall(n * 120, () => gainStoneDrop(sc, x, y));
    dropMat(sc, x, y - 6, 3 + Math.floor(Math.random() * 3));
    sc.dropGold?.(x, y - 10, (20 * BAL.valueOf(1)) / 0.3);
    sc.cameras.main.flash(300, 255, 220, 160);
    return;
  }
  if (T.isElite) {
    dropMat(sc, x, y - 6, 1 + Math.floor(Math.random() * 2));
    Math.random() < (T.rare ? 0.8 : 0.5) * luck && gainStoneDrop(sc, x, y);
    Math.random() < (T.rare ? 0.9 : 0.5) * luck && dropItem(sc, x, y, randomItem(sc, def.frDrop, T.rare ? 1 : 0, 0, "elite"));
    return;
  }
  const txt = def.frDrop ?? "";
  const m = txt.match(/(무기|스킬|마법|방어구|각인)[^(]*\((\d+)%\)/);
  // 하드 밸런스: 일반 몬스터 드롭율 1/4
  Math.random() < 0.12 * luck * BAL.sizeLoot(T.size) && dropMat(sc, x, y - 6, 1);
  if (m && Math.random() < (Number(m[2]) / 100) * 0.25 * luck) dropItem(sc, x, y, randomItem(sc, m[1]));
  else if (Math.random() < 0.005 * luck) dropItem(sc, x, y, randomItem(sc));
}
