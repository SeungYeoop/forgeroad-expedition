// 패시브 스킬 18개 (2026-11-30): 승급할 때마다 셋 중 하나 (공격 · 생존 · 기교). 저장 d.guild.perks = [E, D, C, B, A, S 의 갈래 번호]
//   피해 증가 합은 +150%까지, 흡혈 합은 10%까지. 같은 갈래 4개 = 계열 완성
//   발동은 짧은 칼빛과 소리로만 알린다 (글자를 띄우지 않는다)
import * as GU from "./guild.js";
import * as HERO from "./hero.js";

export const BRANCH = ["공격", "생존", "기교"];
export const BRANCH_COL = [0xd8483a, 0x4aa05a, 0x4a80d0];
// [이름, 설명, 문양 키]
export const PERKS = [
  [["사냥꾼의 첫 칼", "아직 맞지 않은 적에게 첫 타격 피해 2배", "blade"], ["질긴 목숨", "최대 체력 +20%, 적을 쓰러뜨리면 잃은 체력의 8% 회복", "heart"], ["그림자 발", "회피 직후 1.5초 안의 첫 타격은 반드시 치명타", "boot"]],
  [["연격", "맞지 않고 잇달아 때릴수록 피해 +4% (최대 +40%)", "chain"], ["피의 갈증", "준 피해의 5%만큼 회복", "drop"], ["바람걸음", "회피 재사용 -30%, 공격을 흘리면 바로 다시 회피", "wind"]],
  [["뼈 부수기", "자세 무너뜨리기 1.5배, 무너진 적에게 피해 +40%", "bone"], ["철벽", "체력이 절반 이상이면 받는 피해 -20%, 밀려나지 않음", "shield"], ["빈틈 읽기", "공격을 준비하는 적을 때리면 반드시 치명타", "eye"]],
  [["처형자", "체력 25% 아래 적에게 피해 2배, 처치하면 4초 동안 공격 속도 +25%", "axe"], ["광전사", "체력이 낮을수록 피해 최대 +60%, 흡혈 최대 8%", "flame"], ["주문 칼날", "기술을 쓴 뒤 세 번의 타격에 폭발", "rune"]],
  [["거인 사냥꾼", "정예와 주인에게 피해 +30%, 자세 회복을 늦춤", "horn"], ["불굴", "죽을 피해를 받으면 체력 30%로 버팀 (출정마다 1번)", "fist"], ["시간을 훔친 자", "아슬아슬한 회피에 주변 적이 1초 느려지고 기술 대기 -2초", "glass"]],
  [["전쟁의 화신", "다섯 번째 타격마다 충격파, 피해 250%", "wave"], ["불사의 맹세", "쓰러지면 8초 동안 싸움을 이어 감. 그 안에 정예나 주인을 잡으면 절반으로 일어섬 (출정마다 1번)", "skull"], ["그림자 쌍격", "모든 타격을 그림자가 따라 함, 피해 45%", "twin"]],
];
export const SETS = ["치명타 피해 +30%", "최대 체력 +20%", "회피 한 번 더"];
let R = null, sd = null;
export function bindPassives(r, s) {
  (R = r), (sd = s);
}
const list = () => GU.state(sd()).perks ?? [];
export const has = (tier, b) => list()[tier] === b;
export const counts = (L = list()) => [0, 1, 2].map((b) => L.filter((x) => x === b).length);
export const setDone = (b) => counts()[b] >= 4;

// ── 능력치 ──
export function applyStats(s, fr) {
  if (!list().length) return;
  has(0, 1) && (s.maxHp = Math.round(s.maxHp * 1.2));
  setDone(1) && (s.maxHp = Math.round(s.maxHp * 1.2));
  setDone(0) && (s.critDamage += 0.3);
  has(1, 2) && (s.dashCd *= 0.7);
}
const st = (sc) => (sc.fr.pk = sc.fr.pk ?? { hit: new WeakSet(), combo: 0, n5: 0, spell: 0, revive: 0, oath: 0, oathT: 0, slow: new WeakMap() });
const melee = (C) => C.source === "weapon" || C.source === "special";
const glint = (sc, x, y, col, s = 0.8) => {
  const g = sc.add.image(x, y, "vx_glow").setBlendMode(R.zt.BlendModes.ADD).setTint(col).setDepth(41).setScale(s).setAlpha(0.8);
  sc.tweens.add({ targets: g, scale: s * 2.4, alpha: 0, duration: 240, onComplete: () => g.destroy() });
};
// ── 반드시 치명타인가 ──
export function forceCrit(sc, T, C) {
  if (!sc.fr || !melee(C) || !list().length) return !1;
  const p = sc.player, K = st(sc);
  if (has(0, 2) && K.dash && sc.run.time - K.dash < 1.5) return (K.dash = 0), glint(sc, T.body.x, T.body.y - T.body.h / 2, 0x9ac8ff), R.j.play("perfectDodge", 0.35), !0;
  if (has(2, 2) && T.fz?.teleT > 0) return glint(sc, T.body.x, T.body.y - T.body.h / 2, 0xfff0a0), !0;
  void p;
  return !1;
}
// ── 피해 배율 (합 +150%까지) ──
export function dmgMult(sc, T, C) {
  const L = list();
  if (!sc.fr || !L.length || C.source === "dot") return 1;
  const p = sc.player, K = st(sc);
  let add = 0;
  if (melee(C)) {
    if (has(0, 0) && !K.hit.has(T) && T.hp >= T.maxHp * 0.999) (add += 1), glint(sc, T.body.x, T.body.y - T.body.h / 2, 0xff8a6a, 1.1), R.j.play("crit", 0.4);
    has(1, 0) && (add += Math.min(0.4, K.combo * 0.04));
    has(2, 0) && !C._pkS && ((C._pkS = 1), (C.stagger = (C.stagger ?? 0) * 1.5));
    has(4, 0) && (T.isElite || T.kind === "boss" || T.opts?.midBoss) && T._poiseDmg != null && (T._poiseDmg += 0.04);
  }
  has(2, 0) && T._brk && T.stunT > 0 && (add += 0.4);
  has(3, 0) && T.hp / T.maxHp < 0.25 && (add += 1);
  has(3, 1) && (add += 0.6 * Math.max(0, 1 - p.hp / p.maxHp));
  has(4, 0) && (T.isElite || T.kind === "boss" || T.opts?.midBoss) && (add += 0.3);
  K.hit.add(T);
  return 1 + Math.min(1.5, add);
}
export function lifesteal(sc) {
  if (!sc.fr || !list().length) return 0;
  const p = sc.player;
  return Math.min(0.1, (has(1, 1) ? 0.05 : 0) + (has(3, 1) ? 0.08 * Math.max(0, 1 - p.hp / p.maxHp) : 0));
}
// ── 맞힌 뒤 ──
export function onHit(sc, T, C, dealt) {
  if (!sc.fr || !list().length || !melee(C)) return;
  const K = st(sc), x = T.body.x, y = T.body.y - T.body.h / 2;
  K.combo = Math.min(10, K.combo + 1);
  if (has(3, 2) && K.spell > 0) {
    K.spell--;
    const el = K.spellEl ?? "fire";
    sc.fx.anim("explode", x, y, { scale: 1.1, tint: K.spellCol ?? 0xffa050, blend: !0 });
    sc.effects?.aoe?.(x, y, 34, C.dmg * 0.7, el, { knock: 60 });
  }
  if (has(5, 0) && ++K.n5 >= 5) {
    K.n5 = 0;
    const p = sc.player;
    sc.fx.anim("ring", x, y, { scale: 2, tint: 0xffc070, blend: !0 });
    sc.fx.burst("chunk", x, T.body.y - 2, 8, 0xa89878);
    sc.fx.shake(4);
    R.j.play("thud", 0.9);
    sc.effects?.aoe?.(x, y, 70, p.stats.atk * p.atkMult() * 2.5, "phys", { knock: 220, knockUp: 120, stagger: 0.5 });
  }
  if (has(5, 2) && !T.dead) {
    const p = sc.player, f = p.facing;
    const gt = HERO.ghostTex(p), g = sc.add.image(p.sprite.x - f * 5, p.sprite.y, gt.key, gt.frame).setOrigin(0.5, 1).setFlipX(p.sprite.flipX).setTintFill(0x2a2440).setAlpha(0.65).setDepth((p.sprite.depth ?? 20) - 0.1);
    sc.tweens.add({ targets: g, x: g.x + f * 14, alpha: 0, duration: 220, onComplete: () => g.destroy() });
    sc.time.delayedCall(110, () => T.dead || sc.dying || sc.hitTarget(T, { ...C, dmg: C.dmg * 0.45, source: "proc", noCrit: !0, knock: 20, stagger: 0 }));
  }
  void dealt;
}
export function onSkill(sc, it) {
  if (!sc.fr || !has(3, 2)) return;
  const K = st(sc);
  (K.spell = 3), (K.spellEl = it?.el ?? "fire");
}
export function onDash(sc) {
  if (!sc.fr || !list().length) return;
  const K = st(sc), p = sc.player;
  K.dash = sc.run.time;
  // 기교 완성: 회피 한 번 더 (4초마다 다시 찬다)
  if (setDone(2) && sc.run.time > (K.extra ?? -9)) (K.extra = sc.run.time + 4), (p.dashCd = Math.min(p.dashCd, 0.22));
}
export function onPerfect(sc) {
  if (!sc.fr || !list().length) return;
  const p = sc.player, K = st(sc);
  if (has(1, 2)) (p.dashCd = 0), sc.fx.burst("dust", p.cx, p.body.y, 4, 0xd8f0ff);
  if (has(4, 2)) {
    for (let i = 0; i < 3; i++) p.skills.cds[i] = Math.max(0, (p.skills.cds[i] ?? 0) - 2);
    for (const e of sc.enemies) {
      if (e.dead || Math.hypot(e.cx - p.cx, e.body.y - p.body.y) > 150 || sc.run.time < (K.slow.get(e) ?? -9)) continue;
      K.slow.set(e, sc.run.time + 6);
      e.statuses?.apply?.({ type: "chill", chance: 1, dur: 1, power: 0.7 }, 0);
      sc.fx.burst("glow", e.cx, e.cy, 5, 0xbfd8ff);
    }
  }
}
export function onKill(sc, T) {
  if (!sc.fr || !list().length) return;
  const p = sc.player, K = st(sc);
  has(0, 1) && p.heal((p.maxHp - p.hp) * 0.08, !1);
  has(3, 0) && p.buff("berserkSpd", 4, 0.25, "atk", "처형자");
  if (K.oathT > 0 && (T.isElite || T.kind === "boss" || T.opts?.midBoss)) {
    K.oathT = 0;
    p.hp = Math.round(p.maxHp * 0.5);
    p.sprite.clearTint();
    sc.fx.anim("ring", p.cx, p.cy, { scale: 2.4, tint: 0xffe0a0, blend: !0 });
    sc.fx.burst("rise", p.cx, p.cy, 26, 0xffd080);
    R.j.play("levelup");
  }
}
// ── 맞을 때: 배율과 죽음 막기 (받을 피해를 돌려준다) ──
export function hurt(sc, p, C, S) {
  if (!sc.fr || !list().length) return C;
  const K = st(sc);
  K.combo = 0;
  if (K.oathT > 0) return (p.hp = Math.max(p.hp, 2)), 0.5; // 맹세 중에는 쓰러지지 않는다
  if (has(2, 1) && p.hp >= p.maxHp * 0.5) C *= 0.8;
  if (p.hp - Math.max(1, Math.round(C)) <= 0 && !sc.frDuel) {
    if (has(4, 1) && !K.revive) {
      K.revive = 1;
      const d = Math.max(1, Math.round(C));
      p.hp = Math.round(p.maxHp * 0.3) + d;
      sc.time.delayedCall(0, () => (p.iframes = Math.max(p.iframes, 1.6)));
      sc.fx.anim("ring", p.cx, p.cy, { scale: 2, tint: 0xff8a6a, blend: !0 });
      sc.fx.stop(0.16), sc.fx.shake(6), R.j.play("breakHit", 1);
    } else if (has(5, 1) && !K.oath) {
      (K.oath = 1), (K.oathT = 8);
      const d = Math.max(1, Math.round(C));
      p.hp = 1 + d;
      sc.fx.stop(0.2), sc.fx.shake(7), R.j.play("bossRoar", 0.5);
    }
  }
  void S;
  return C;
}
export const kbImmune = (p) => has(2, 1) && p.hp >= p.maxHp * 0.5;
export function update(sc, dt) {
  const K = sc.fr?.pk;
  if (!K || !(K.oathT > 0)) return;
  const p = sc.player;
  K.oathT -= dt;
  p.sprite.setTint(0xff8a7a);
  K.fx = (K.fx ?? 0) - dt;
  if (K.fx <= 0) (K.fx = 0.06), sc.fx.burst("rise", p.cx + (Math.random() - 0.5) * 14, p.body.y - 4, 1, 0xff5a3a);
  K.beat = (K.beat ?? 0) - dt;
  if (K.beat <= 0) (K.beat = 0.85), R.j.play("thud", 0.5);
  if (K.oathT <= 0 && !p.dead) {
    p.sprite.clearTint();
    p.hp = 0;
    p.die();
  }
}
