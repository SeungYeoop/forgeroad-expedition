// 매 프레임 갱신 · 거점에서 기술 쓰기
import * as FXT from "../fxtier.js";
import * as TEN from "../tension.js";
import * as VFX from "../vfx.js";
import * as FXP from "../fxp.js";
import * as ATMO from "../atmo.js";
import * as SCAPE from "../scape.js";
import * as NATANIM from "../natanim.js";
import * as REACT from "../react.js";
import * as SHADOWS from "../shadows.js";
import * as SND from "../sndgame.js";
import * as DEV from "../devices.js";
import * as BR from "../bossroom.js";
import * as FOES from "../foes/core.js";
import { HOOKS } from "../codex.js";
import * as LOOK from "../look.js";
import * as HERO from "../hero.js";
import * as SKF from "../skillfx.js";
import * as HF from "../hitfeel.js";
import * as PK from "../passives.js";
import * as GF2 from "../guildfield.js";
import { R, sd } from "./base.js";
import { stats } from "./items.js";
import { clearEnemyProj, params, targetsIn, windupTick } from "./cast.js";
import { updateEnts, updateZones } from "./fields.js";
import { updatePickups } from "./loot.js";
import { fzArmorTick } from "../fusion/run.js";
import { oxygenTick, recallTick } from "./recall.js";
import { hubBagOpen, hubFrOf } from "./bag.js";
import { safely } from "../noflop.js";
import { audioSpace, bossSrc, devSrc, natAnimSrc, zoneOfPlayer } from "./zonesys.js";

// 로딩 화면이 덮고 있는 동안 풍경 조각(풀 · 매단 것 · 그림자 · 먼 탑)을 미리 만든다 (zonesys.js loadGate)
HOOKS.warmLook = (sc) => safely("풍경 준비", () => {
  const src = natAnimSrc(sc);
  NATANIM.update(sc, 0.016, src);
  REACT.update(sc, 0.016, src && { ...src, z: zoneOfPlayer(sc) });
  SHADOWS.update(sc, 0.016, src);
  SCAPE.farLandmark?.(sc, src);
});

// ── 매 프레임 ───────────────────────────────────────
export function update(sc, dt) {
  const zy = zoneOfPlayer(sc)?.y ?? 0;
  sc._frSkyZone = zy < 0;
  sc._frUnderZone = zy > 0;
  const fr = sc.fr;
  if (!fr || !sc.player) return;
  const p = sc.player;
  safely("귀환", () => recallTick(sc, dt));
  oxygenTick(sc, dt);
  safely("기 모으기", () => windupTick(sc, dt));
  fzArmorTick(sc); // 방어구+방어구: 착지 · 공중 점프
  safely("줍기", () => PK.update(sc, dt));
  safely("길드", () => GF2.update(sc, dt));
  safely("적 장판", () => FOES.updateZones(sc, dt));
  safely("긴박감", () => TEN.update(sc, dt, R)); // 긴박감: 전투 북 · 체력 30% 가장자리 어둠 · 심장
  // 중간 보스 등장 알림
  for (const e of sc.enemies)
    if (e.opts?.midBoss && !e.dead && !e._announced && Math.abs(e.cx - p.cx) < 300 && Math.abs(e.body.y - p.body.y) < 160) {
      e._announced = !0;
      e.aggro = !0;
      sc.hud?.()?.banner("중간 보스", `${e.def.name} · 쓰러뜨리면 많은 아이템을 얻는다`, "#ff7060");
      sc.cameras.main.shake(300, 0.006);
      R.sound.play("bossRoar");
    }
  safely("기술", () => skillTick(sc, dt), () => (fr.dash = fr.parry = null));
  safely("장판", () => updateZones(sc, dt));
  safely("효과", () => VFX.updateVfx(sc, dt));
  safely("공기", () => ATMO.update(sc, dt));
  const naSrc = natAnimSrc(sc);
  safely("풍경 움직임", () => NATANIM.update(sc, dt, naSrc));
  safely("반응", () => REACT.update(sc, dt, naSrc && { ...naSrc, z: zoneOfPlayer(sc) })); // ⑤ 5-1 긴 풀 · 매단 것 흔들림
  safely("그림자", () => SHADOWS.update(sc, dt, naSrc)); // ⑤ 5-6 동적 그림자
  SCAPE.farLandmark?.(sc, naSrc); // ⑥ 6-5 먼 겹 랜드마크
  safely("장치", () => DEV.update(sc, dt, devSrc(sc)));
  safely("보스 방", () => BR.update(sc, dt, bossSrc(sc))); // ④ 보스 방 문 (devices가 dyn을 비운 뒤에 문을 넣는다)
  R.sound.setSpace && R.sound.setSpace(audioSpace(sc));
  // 소리 1단계: 듣는 자리 = 카메라 가운데, 구역 음원 묶음
  if (R.sound.samp) {
    const cm = sc.cameras.main, zv = cm.width / cm.zoom;
    R.sound.samp.setListener(cm.scrollX + zv / 2, cm.scrollY + cm.height / cm.zoom / 2, zv / 2);
    const zid = zoneOfPlayer(sc)?.id ?? "none";
    R.sound.samp.useZone("z_" + zid);
    sc._sndZone = zid;
    sc._sndOx = naSrc?.ox ?? 0;
    SND.step(sc, dt); // 소리 5단계: 발소리 · 착지 · 헤엄
    SND.world(sc, dt); // 비 · 바람 · 천둥 · 횃불
  }
  safely("날아가는 것", () => updateEnts(sc, dt), () => { const e = fr._ent, i = fr.ents.indexOf(e); i >= 0 && fr.ents.splice(i, 1), e?.s?.destroy?.(); }); // 틀린 것 하나만 지운다
  safely("떨어진 것", () => updatePickups(sc, dt));
  safely("겉모습", () => LOOK.update(sc, dt));
}

// 기술·마법이 이어지는 동안 매 프레임 할 일 (탐험 · 거점 공통)
function skillTick(sc, dt) {
  const fr = sc.fr, p = sc.player;
  fr.mana = Math.min(fr.maxMana, fr.mana + fr.manaRegen * dt);
  fr.auraCd -= dt;
  fr.emCd = (fr.emCd ?? 0) - dt;
  for (const k in fr.chain) {
    const c = fr.chain[k];
    if (c && (c.t -= dt) <= 0) {
      fr.chain[k] = null;
      const sk = p.skills;
      ((sk.maxCds[k] = c.full), (sk.cds[k] = c.full));
    }
  }
  // 스킬 자세 시간 (hero.js skPose) · 회전베기의 돌아섬
  if (p.skPose && (p.skPose.t += dt) >= p.skPose.T) p.skPose = null;
  if (p.skSpin) {
    const s = p.skSpin;
    s.e += dt;
    p.facing = Math.floor(s.e / s.per) % 2 ? -s.f0 : s.f0;
    s.e >= s.t && ((p.facing = s.f0), (p.skSpin = null));
  }
  if (fr.gearT > 0) {
    fr.gearT -= dt;
    for (let i = 0; i < 3; i++) p.skills.cds[i] = Math.max(0, p.skills.cds[i] - dt * 2);
  }
  if (fr.parry) FXT.run(FXT.tierOf(fr.parry.it), () => {
    fr.parry.t -= dt;
    if (p.hp < fr.parry.hpAt || p._frParried) {
      p._frParried = !1;
    }
    if (fr.parry.t <= 0) {
      const pr = fr.parry;
      fr.parry = null;
      for (const t of targetsIn(sc, p.cx + p.facing * 20, p.cy, 54)) sc.hitTarget(t, params(sc, pr.it, pr.dmg, { el: pr.el, knock: 260, stagger: 0.8, heavy: !0, hfw: HF.weightOf(p.weapons?.id) }));
      // 되받아 벰: 아래에서 위로 크게 · 앞쪽으로 짧은 가시 두 줄
      const f = p.facing;
      HERO.skPose(p, [["h2", 3, 0.14], ["h2", 5, 0.14]]);
      SKF.slash(sc, p.cx + f * 6, p.cy - 4, 34, f > 0 ? 1.4 : Math.PI - 1.4, f > 0 ? -1.8 : Math.PI + 1.8, { el: pr.el, w: 10, d: 0.3 });
      SKF.elBurst(sc, pr.el, p.cx + f * 22, p.cy - 6, 1);
      R.sound.play("crit");
    }
  });
  // 대시 스킬
  if (fr.dash) FXT.run(FXT.tierOf(fr.dash.it), () => {
    const d = fr.dash;
    d.t -= dt;
    p.body.vx = d.dir * 720;
    p.body.vy = 0;
    p.facing = d.dir;
    for (const t of sc.targets()) {
      if (t.dead || d.hits.has(t)) continue;
      const b = t.body;
      if (Math.abs(b.x - p.cx) < b.w / 2 + 16 && p.cy > b.y - b.h - 10 && p.cy < b.y + 10) {
        d.hits.add(t);
        sc.hitTarget(t, params(sc, d.it, d.dmg, { el: d.el, dir: d.dir, knock: d.knock, stagger: 0.5, hfw: HF.weightOf(p.weapons?.id), ...d.ex }));
        const ty = b.y - b.h / 2, A = d.dir > 0 ? 0 : Math.PI;
        // 찌르기: 날이 적을 꿰뚫고 뒤로 나옴 · 박치기: 앞쪽으로 갈라지는 충격 가시 둘
        if (d.bash) for (const k of [-0.5, 0.5]) SKF.thrust(sc, b.x - d.dir * 4, ty, A + k, 16, { el: d.el, w: 3, d: 0.14 });
        else SKF.thrust(sc, b.x - d.dir * 6, ty, A, b.w + 22, { el: d.el, w: 5, d: 0.18 });
      }
    }
    if (d.clear) {
      // 지운 투사체는 그 자리에서 조각나 흩어진다
      for (const q of sc.projectiles.list) q.active && q.owner === "enemy" && Math.abs(q.x - p.cx) < 20 && Math.abs(q.y - p.cy) < 30 && HF.spawnBits(sc, q.x, q.y, d.dir > 0 ? -0.4 : Math.PI + 0.4, 0.9, { cols: [0xe8e0d0, 0xa8a094, 0x6a665e], sp: [60, 140], g: 500, life: [0.2, 0.45], wh: [[2, 1], [1, 1], [1, 2]] }, 5);
      clearEnemyProj(sc, p.cx - 20, p.cx + 20, p.cy - 30, p.cy + 30);
    }
    // 잔상: 0.05초마다 하나 (날 재질 · 속성 색)
    (d.gT -= dt) <= 0 && ((d.gT = 0.05), SKF.ghost(sc, p, p.body.x, p.body.y, { el: d.el, d: 0.22, a: 0.5 }));
    if (d.t <= 0) {
      fr.dash = null;
      p.body.vx = d.dir * 140;
      p.body.onGround && SKF.dust(sc, p.cx + d.dir * 4, p.body.y, 4, { dir: d.dir });
    }
  });
  if (fr.slam) FXT.run(FXT.tierOf(fr.slam.it), () => {
    const s = fr.slam;
    s.t -= dt;
    s.delay -= dt;
    s.delay <= 0 && !p.body.onGround && (p.body.vy = Math.max(p.body.vy, 700));
    if ((s.delay <= 0 && p.body.onGround) || s.t <= 0) {
      fr.slam = null;
      for (const t of targetsIn(sc, p.cx, p.body.y - 6, s.r)) sc.hitTarget(t, params(sc, s.it, s.dmg, { el: s.el, knock: 260, knockUp: 200, stagger: 0.7, heavy: !0, dir: t.body.x < p.cx ? -1 : 1, hfw: HF.weightOf(p.weapons?.id), ...s.ex }));
      // 착지: 땅 충격파 두 겹 · 양쪽으로 금 · 돌 조각 · 흙먼지 · 속성 터짐
      const x = p.cx, gy = p.body.y;
      HERO.skPose(p, [["rl", 1, 0.28]]);
      SKF.shock(sc, x, gy, s.r * 1.1, { el: s.el });
      SKF.shock(sc, x, gy, s.r * 0.7, { el: s.el, d: 0.3, w: 2, rot: 0.6 });
      SKF.crack(sc, x - 4, gy, s.r * 0.8, -1, { el: s.el });
      SKF.crack(sc, x + 4, gy, s.r * 0.8, 1, { el: s.el });
      SKF.dust(sc, x, gy, 10, { sp: 1.6, size: 1.3 });
      HF.spawnBits(sc, x, gy - 2, -Math.PI / 2, 1.1, HF.MB.stone, 10, { box: [s.r * 0.6, 2] });
      SKF.elBurst(sc, s.el, x, gy - 12, 2);
      sc.fx.shake(5);
      R.sound.play("thud");
    }
  });
  const we = fr.equip.weapon?.el;
  if (we && p.weapons?.ws?.visible && Math.random() < dt * 24) VFX.trail(sc, we, p.weapons.ws.x + (Math.random() - 0.5) * 10, p.weapons.ws.y + (Math.random() - 0.5) * 6);
}

// ── 거점에서 기술 쓰기 (2026-12-02) ── 거점에는 지형·적·탐험 기록이 없으므로 빈 것으로 채우고, 기술에서 오류가 나도 거점은 멈추지 않는다
export const hsSafe = (f, sc) => function (...a) { try { return f.apply(this, a); } catch (e) { console.warn("hub skill", e); sc.fr && (sc.fr.ents = []); } };

function hubReady(sc) {
  if (sc._hsOn) return;
  sc._hsOn = 1;
  sc.enemies ??= [];
  sc.hud ??= () => null;
  sc.effects ??= new Proxy({}, { get: () => () => {} });
  const add = sc.time.addEvent;
  sc.time.addEvent = function (c) { c && !c.elapsed && typeof c.callback === "function" && (c = { ...c, callback: hsSafe(c.callback, sc) }); return add.call(this, c); };
  sc.events.once("shutdown", () => { sc.time.addEvent = add; sc._hsOn = 0; sc.fr = null; sc.frv = null; sc._hsEq = null; });
  sc.fr = null;
  sc.frv = null;
}

export function hubSkillTick(sc, dt) {
  const p = sc.player;
  if (!p || sc.leaving) return;
  hubReady(sc);
  if (hubBagOpen(sc)) return;
  const eq = JSON.stringify(sd().equip);
  if (!sc.fr?.hubSkill || sc._hsEq !== eq) {
    sc.fr = Object.assign(hubFrOf(), { hubSkill: 1, mana: 100, maxMana: 100, manaRegen: 5, charge: 0, hits: 0, zones: [], ents: [], chain: {}, focus: 0, gearT: 0, relicIds: [], react: new WeakMap(), auraCd: 0, dash: null, slam: null });
    sc.frHubEq = { ...sd().equip };
    sc._hsEq = eq;
    p.applyStats(stats(sc));
    sc.fr.mana = sc.fr.maxMana;
  }
  p.hp = p.maxHp;
  const fr = sc.fr;
  for (const f of [() => windupTick(sc, dt), () => skillTick(sc, dt), () => updateZones(sc, dt), () => VFX.updateVfx(sc, dt), () => updateEnts(sc, dt)]) hsSafe(f, sc)();
  fr.mana = Math.min(fr.maxMana, fr.mana + 12 * dt); // 거점에서는 마나가 빨리 찬다
}

export function shift(sc, T) {
  const fr = sc.fr;
  if (!fr) return;
  for (const z of fr.zones) z.x -= T;
  for (const e of fr.ents) {
    e.kind === "mover" && (e.s.x -= T);
    e.kind === "fx" && e.x !== void 0 && (e.x -= T);
    e.kind === "fx" && e.onShift?.(T);
    e.kind === "gfx" && e.gfx.x !== void 0 && (e.gfx.x -= T);
  }
  for (const k of fr.pickups) ((k.x -= T), k.s.setX(k.x), k.b?.setX(k.x), k.g?.setX(k.x));
  VFX.shiftVfx(sc, T), FXP.shift(sc, T);
}
