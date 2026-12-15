// 귀환 표석 · B 귀환 · 귀환 연출 · 물속 산소 · 휴식처
import * as ZN from "../zones.js";
import * as HERO from "../hero.js";
import * as GF2 from "../guildfield.js";
import { R, rnd } from "./base.js";
import { stoneCount } from "./loot.js";
import { zoneOfPlayer } from "./zonesys.js";

// ── 귀환 표석: 5초 동안 곁에 머물러야 한다. 맞거나 멀어지면 끊긴다 ─────
const WAY_T = 5;

export function waystone(evm, chunk, x, y) {
  const sc = evm.s;
  const ADD = R.Phaser.BlendModes.ADD;
  const spr = sc.add.image(x, y + 1, "fr_waystone").setOrigin(0.5, 1).setDepth(5);
  const glow = sc.add.image(x, y - 18, "vx_glow").setTint(0x80f0ff).setBlendMode(ADD).setAlpha(0.3).setScale(1.3).setDepth(4);
  const gfx = sc.add.graphics().setDepth(40);
  const PROMPT = "귀환 (5초 집중)";
  const o = { chunk, x, y, sprites: [spr, glow, gfx], alive: !0, prompt: PROMPT };
  let ch = null, t = 0, fxT = 0;
  const stop = (msg) => {
    ch = null;
    gfx.clear();
    o.prompt = PROMPT;
    msg && sc.fx.text(sc.player.cx, sc.player.body.y - 40, msg, "#ff9a8a");
    msg && R.sound.play("error");
  };
  o.update = (dt) => {
    t += dt;
    glow.setAlpha((ch ? 0.6 : 0.25) + Math.sin(t * 3) * 0.1);
    if (!ch) return;
    const p = sc.player;
    if (p.dead || sc.dying) return stop();
    if (Math.abs(p.cx - x) > 48 || Math.abs(p.body.y - y) > 40) return stop("귀환이 끊겼다 · 표석에서 멀어짐");
    if (p.hp < ch.hp) return stop("귀환이 끊겼다 · 공격받음");
    ch.hp = p.hp;
    ch.t += dt;
    const f = Math.min(1, ch.t / WAY_T);
    const hx = p.cx, hy = p.body.y - 50;
    gfx.clear();
    gfx.lineStyle(4, 0x0a1418, 0.7).beginPath().arc(hx, hy, 10, 0, Math.PI * 2).strokePath();
    gfx.lineStyle(3, 0x80f0ff, 1).beginPath().arc(hx, hy, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f).strokePath();
    gfx.lineStyle(1, 0x80f0ff, 0.25 + 0.5 * f).lineBetween(x, y - 18, hx, p.body.y - 14);
    fxT -= dt;
    fxT <= 0 && ((fxT = 0.12), sc.fx.burst("glow", p.cx + rnd(-10, 10), p.body.y - rnd(0, 26), 1, 0x80f0ff));
    if (ch.t >= WAY_T) {
      ch = null;
      gfx.clear();
      o.prompt = void 0;
      sc.fx.burst("rise", p.cx, p.cy, 40, 0x80f0ff);
      sc.cameras.main.flash(300, 160, 240, 255);
      R.sound.play("portal");
      sc.extract?.();
    }
  };
  o.interact = () => {
    if (ch || sc.dying || sc.player.dead) return;
    ch = { t: 0, hp: sc.player.hp };
    o.prompt = "집중 중… 맞거나 멀어지면 끊긴다";
    sc.hud?.()?.toast("귀환 집중 시작 · 5초 버텨라", "#80f0ff");
    R.sound.play("magic");
  };
  return o;
}

// ── B 귀환 (2026-11-28, 알비온식) ─────────────────────
//   B를 누르면 5초 집중 → 거점으로. 움직이거나 맞으면 끊긴다. 전투 중(가까운 적이 나를 노림·4초 안에 맞음)에는 못 쓴다
//   비용 = (기본 + 가방 아이템 수 × 아이템당) × 늘림^(거점까지 지역 수 − 1) — 재료는 10개를 아이템 1개로 센다
//   탐험 골드에서 먼저, 모자라면 모아 둔 골드에서 낸다
const RECALL_T = 5, RECALL_BASE = 30, RECALL_PER_ITEM = 5, RECALL_GROW = 1.4;

 // 처치 골드가 없어진 만큼 낮춤 (11/30)
const HOPS = new Map();

// 거점에서 몇 구역 떨어졌나 (출구로 이어진 길 기준, 숨은 던전은 바깥 구역 +1)
export function hubHops(z) {
  if (!z) return 1;
  if (z.kind === "dungeon") return hubHops(ZN.zoneOfPocket(z)) + 1;
  if (HOPS.has(z.id)) return HOPS.get(z.id);
  const dist = new Map([[ZN.HUB_ID, 0]]), q = [ZN.HUB_ID];
  const nb = (id) => (id === ZN.HUB_ID ? Object.values(ZN.BY_ID).filter((t) => t.kind === "zone" && ZN.exitList(t).some((e) => e.to === ZN.HUB_ID)).map((t) => t.id) : ZN.exitList(ZN.BY_ID[id]).map((e) => e.to));
  while (q.length) {
    const a = q.shift();
    for (const b of nb(a)) if (!dist.has(b) && (b === ZN.HUB_ID || ZN.BY_ID[b])) (dist.set(b, dist.get(a) + 1), q.push(b));
  }
  for (const [id, d] of dist) id !== ZN.HUB_ID && HOPS.set(id, d);
  return HOPS.get(z.id) ?? 3;
}

export function recallItems(fr) {
  const mats = Object.values(fr?.mats ?? {}).reduce((a, b) => a + b, 0);
  return (fr?.bag?.length ?? 0) + Math.floor(mats / 10);
}

export function recallCost(sc) {
  const hops = hubHops(zoneOfPlayer(sc));
  return Math.round(((RECALL_BASE + recallItems(sc.fr) * RECALL_PER_ITEM) * Math.pow(RECALL_GROW, Math.max(0, hops - 1))) / 10) * 10;
}

export const goldHave = (sc) => Math.floor((sc.run?.gold ?? 0) + (sc.run?.milestoneGold ?? 0)) + Math.floor(R.save.data.gold ?? 0);

function payGold(sc, n) {
  const run = sc.run, a = Math.min(n, Math.max(0, Math.floor(run.gold)));
  run.gold -= a;
  n -= a;
  n > 0 && (R.save.data.gold = Math.max(0, (R.save.data.gold ?? 0) - n));
  R.save.write();
}

const recallSay = (sc, msg, col = "#ff9a8a") => {
  const p = sc.player;
  sc.fx.text(p.cx, p.body.y - 44, msg, col);
};

function inCombat(sc) {
  const p = sc.player;
  if (sc.time.now - (sc.frLastHurt ?? -1e9) < 4000) return !0;
  return (sc.enemies ?? []).some((e) => !e.dead && e.aggro && Math.abs(e.cx - p.cx) < 360 && Math.abs(e.body.y - p.body.y) < 200);
}

export function toggleRecall(sc) {
  if (!sc?.fr || !sc.player || sc.dying || sc.player.dead || sc.frLoad || sc.zoneBusy) return;
  if (sc.frRecall) return void stopRecall(sc, "귀환을 멈췄다", "#c8c8d0");
  if (sc.hud?.()?.modalOpen) return;
  if (sc.frDuel) return;
  if (GF2.sealedIn(sc)) return void (recallSay(sc, "돌문이 닫혀 있다"), R.sound.play("error"));
  if (sc.bossLock) return void (recallSay(sc, "쇠살문이 닫혀 있다"), R.sound.play("error"));
  if (inCombat(sc)) return void (recallSay(sc, "전투 중에는 귀환할 수 없다"), R.sound.play("error"));
  const cost = recallCost(sc);
  if (goldHave(sc) < cost) return void (recallSay(sc, `골드 부족 · 귀환 ${cost.toLocaleString()}G`), R.sound.play("error"));
  const p = sc.player;
  // 귀환하는 동안 무기를 집어넣는다 (끊기면 다시 꺼낸다 · 2026-11-29)
  p.weapons && (p.weapons.sheathed = !0);
  R.sound.play("swing", 0.25);
  sc.frRecall = { t: 0, hp: p.hp, x: p.cx, y: p.body.y, cost, fxT: 0, g: sc.add.graphics().setDepth(40), txt: R.mkText(sc, p.cx, p.body.y - 64, "", "tiny", "#bff4ff", { stroke: "#0a1418", strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(41) };
  R.sound.play("magic");
}

function stopRecall(sc, msg, col) {
  const C = sc.frRecall;
  if (!C) return;
  C.g.destroy();
  C.txt.destroy();
  sc.frRecall = null;
  // 끊겼으면 무기를 다시 꺼낸다 (귀환이 끝난 경우는 extract가 그대로 숨긴 채 떠난다)
  const W = sc.player?.weapons;
  msg !== void 0 && W && (W.sheathed = !1);
  msg && (recallSay(sc, msg, col), R.sound.play("error"));
}

export function recallTick(sc, dt) {
  const C = sc.frRecall;
  if (!C) return;
  const p = sc.player;
  if (!p || p.dead || sc.dying || sc.frLoad) return stopRecall(sc, ""); // 빈 글 = 알림 없이 무기만 다시 꺼냄
  if (Math.abs(p.cx - C.x) > 6 || Math.abs(p.body.y - C.y) > 10) return stopRecall(sc, "귀환이 끊겼다 · 움직임");
  if (p.hp < C.hp) return stopRecall(sc, "귀환이 끊겼다 · 공격받음");
  C.hp = p.hp;
  C.t += dt;
  const f = Math.min(1, C.t / RECALL_T), hx = p.cx, hy = p.body.y - 50;
  // 집중 막대 + 남은 시간·비용
  const g = C.g.clear(), W = 44;
  g.fillStyle(0x0a1418, 0.85).fillRect(hx - W / 2 - 1, hy - 1, W + 2, 6);
  g.fillStyle(0x80f0ff, 1).fillRect(hx - W / 2, hy, W * f, 4);
  g.fillStyle(0xffffff, 0.35).fillRect(hx - W / 2, hy, W * f, 1);
  // 발밑 룬 고리 두 겹 (서로 반대로 돈다) + 차오르는 빛 기둥
  const gy = p.body.y, rot = C.t * 1.6;
  for (const [rx, ry, n, dir, a0] of [[30 + 6 * f, 7 + 1.5 * f, 10, 1, 0.5], [18, 4.2, 6, -1, 0.7]]) {
    g.lineStyle(1, 0x80f0ff, (0.3 + 0.45 * f) * a0).strokeEllipse(hx, gy, rx * 2, ry * 2);
    for (let i = 0; i < n; i++) {
      const a = dir * rot + (i / n) * Math.PI * 2;
      g.fillStyle(0xbff8ff, 0.35 + 0.55 * f).fillRect(Math.round(hx + Math.cos(a) * rx) - 1, Math.round(gy + Math.sin(a) * ry), 2, 1);
    }
  }
  g.fillStyle(0x80f0ff, 0.04 + 0.1 * f).fillRect(hx - 10, gy - 30 - 90 * f, 20, 30 + 90 * f);
  g.fillStyle(0xe8fcff, 0.05 + 0.12 * f).fillRect(hx - 3, gy - 30 - 90 * f, 6, 30 + 90 * f);
  const s = `귀환 ${(RECALL_T - C.t).toFixed(1)}초 · ${C.cost.toLocaleString()}G`;
  C.txt.text !== s && C.txt.setText(s);
  C.txt.setPosition(hx, hy - 3);
  C.fxT -= dt;
  // 둘레에서 빛 알갱이가 소용돌이치며 모여든다
  if (C.fxT <= 0) {
    C.fxT = 0.11 - 0.05 * f;
    const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 30;
    const m = sc.add.image(hx + Math.cos(a) * r, gy - 14 + Math.sin(a) * r * 0.5, "vx_px").setTint(0xbff8ff).setBlendMode(R.Phaser.BlendModes.ADD).setDepth(41).setScale(1.5);
    sc.tweens.add({ targets: m, x: hx + rnd(-3, 3), y: gy - 18 - rnd(0, 20), alpha: 0.2, scale: 0.6, duration: 600, ease: "Cubic.easeIn", onComplete: () => m.destroy() });
  }
  if (C.t < RECALL_T) return;
  if (goldHave(sc) < C.cost) return stopRecall(sc, "골드 부족");
  payGold(sc, C.cost);
  stopRecall(sc);
  sc.extract?.();
}

// ── 귀환 연출 (2026-11-29): 글·화면 확대 없이 — 빛 알갱이가 모이고 → 빛기둥이 내려와 → 몸이 빛으로 가늘어지며 떠오른다 → 번쩍 ──
let RECALL_ARRIVE = !1;

const ghostOf = (sc, p) => {
  const s = p.sprite, g = HERO.ghostTex(p);
  return sc.add.sprite(s.x, s.y, g.key, g.frame).setOrigin(s.originX, s.originY).setFlipX(s.flipX).setDepth(s.depth + 0.1);
};

export function recallFx(sc, done) {
  const p = sc.player, ADD = R.Phaser.BlendModes.ADD, x = p.cx, gy = p.body.y;
  p.body.vx = 0;
  R.sound.play("magic", 0.8);
  // 1) 빛 알갱이가 사방에서 모인다
  for (let i = 0; i < 30; i++) {
    const a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 50;
    const m = sc.add.image(x + Math.cos(a) * r, gy - 16 + Math.sin(a) * r * 0.6, "vx_px").setTint(i % 3 ? 0x9af0ff : 0xffffff).setBlendMode(ADD).setDepth(42).setScale(2);
    sc.tweens.add({ targets: m, x, y: gy - 16, scale: 0.5, duration: 420 + Math.random() * 120, ease: "Cubic.easeIn", onComplete: () => m.destroy() });
  }
  const ring = sc.add.image(x, gy - 2, "vx_glow").setTint(0x80f0ff).setBlendMode(ADD).setDepth(39).setScale(3, 0.8).setAlpha(0.6);
  sc.tweens.add({ targets: ring, scaleX: 0.8, scaleY: 0.3, alpha: 1, duration: 520, ease: "Cubic.easeIn" });
  // 2) 빛기둥이 위에서 내려꽂힌다
  sc.time.delayedCall(520, () => {
    R.sound.play("portal", 0.9);
    const beam = sc.add.image(x, gy + 2, "fr_beam").setOrigin(0.5, 1).setTint(0xbff8ff).setBlendMode(ADD).setDepth(43).setScale(0.5, 0).setAlpha(1);
    sc.tweens.add({ targets: beam, scaleY: 3.4, scaleX: 3, duration: 160, ease: "Cubic.easeOut" });
    sc.fx.shake?.(2);
    // 3) 몸이 빛으로 가늘어지며 떠오른다 (진짜 그림은 숨기고 같은 모습의 그림자를 움직인다)
    const gh = ghostOf(sc, p).setTintFill(0xe8fcff);
    p.sprite.setVisible(!1), p.shadow?.setVisible(!1), p.weapons?.hide?.();
    sc.tweens.add({ targets: gh, scaleX: 0.12, scaleY: 1.7, y: gh.y - 26, duration: 420, delay: 120, ease: "Cubic.easeIn" });
    sc.tweens.add({ targets: gh, alpha: 0, duration: 200, delay: 460, onComplete: () => gh.destroy() });
    sc.time.delayedCall(560, () => {
      sc.cameras.main.flash(260, 190, 245, 255);
      for (let i = 0; i < 22; i++) {
        const m = sc.add.image(x + rnd(-6, 6), gy - rnd(10, 50), "vx_px").setTint(0xbff8ff).setBlendMode(ADD).setDepth(44).setScale(1.6);
        sc.tweens.add({ targets: m, y: m.y - rnd(60, 140), x: m.x + rnd(-14, 14), alpha: 0, duration: 700 + Math.random() * 300, onComplete: () => m.destroy() });
      }
      sc.tweens.add({ targets: beam, scaleX: 0, alpha: 0, duration: 380, ease: "Cubic.easeIn", onComplete: () => beam.destroy() });
      sc.tweens.add({ targets: ring, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
    });
    sc.time.delayedCall(1000, () => ((RECALL_ARRIVE = !0), done()));
  });
}

// 거점 도착: 빛기둥이 내려오고 몸이 빛에서 다시 짜인다 (귀환으로 왔을 때만)
export function hubArrivalFx(sc) {
  if (!RECALL_ARRIVE || !sc.player?.sprite) return;
  RECALL_ARRIVE = !1;
  const p = sc.player, W = p.weapons, wv = null;
  // 화면이 밝아지는 동안(0.5초)은 숨겨 두고, 다 밝아진 뒤 빛기둥으로 내려온다
  p.sprite.setVisible(!1), W && (W.sheathed = !0), p.shadow?.setVisible(!1);
  sc.time.delayedCall(480, () => p.sprite?.active && arriveBeam(sc, p, W, wv));
}

function arriveBeam(sc, p, W, wv) {
  const ADD = R.Phaser.BlendModes.ADD, x = p.cx, gy = p.body.y;
  const beam = sc.add.image(x, gy + 2, "fr_beam").setOrigin(0.5, 1).setTint(0xbff8ff).setBlendMode(ADD).setDepth(43).setScale(3, 3.4).setAlpha(0.95);
  const gh = ghostOf(sc, p).setTintFill(0xe8fcff).setScale(0.12, 1.7).setY(p.sprite.y - 26).setAlpha(0);
  R.sound.play("portal", 0.7);
  sc.tweens.add({ targets: gh, alpha: 1, duration: 140 });
  sc.tweens.add({ targets: gh, scaleX: 1, scaleY: 1, y: p.sprite.y, duration: 420, delay: 120, ease: "Back.easeOut" });
  sc.tweens.add({ targets: beam, scaleX: 0, alpha: 0, duration: 420, delay: 380, ease: "Cubic.easeIn", onComplete: () => beam.destroy() });
  sc.time.delayedCall(560, () => {
    gh.destroy();
    p.sprite.setVisible(!0), W && (W.sheathed = !1);
    p.sprite.setTintFill(0xe8fcff);
    sc.time.delayedCall(90, () => p.sprite.clearTint());
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, m = sc.add.image(x, gy - 14, "vx_px").setTint(0xbff8ff).setBlendMode(ADD).setDepth(44).setScale(1.6);
      sc.tweens.add({ targets: m, x: x + Math.cos(a) * rnd(30, 60), y: gy - 14 + Math.sin(a) * rnd(12, 30), alpha: 0, duration: 600, onComplete: () => m.destroy() });
    }
  });
}

// ── 물속 산소 (2026-11-28) ─────────────────────────────
//   머리가 물에 잠기면 산소가 OXY_T초 동안 줄어든다 (머리 위 거품 10개). 다 떨어지면 0.5초마다 최대 체력 5%씩 잃고 화면 가장자리가 어두워진다.
//   물 밖에서는 초당 30%씩 다시 찬다. 장비 효과 afx.oxy(초)로 늘릴 수 있다
const OXY_T = 10, OXY_REFILL = 0.3, DROWN_TICK = 0.5, DROWN_PCT = 0.05;

export function oxygenTick(sc, dt) {
  const fr = sc.fr, p = sc.player;
  if (!fr || !p || p.dead) return;
  fr.oxy ??= 1;
  const under = !!p.body.headWater, max = OXY_T + (fr.afx?.oxy ?? 0);
  if (under) fr.oxy = Math.max(0, fr.oxy - dt / max);
  else fr.oxy = Math.min(1, fr.oxy + dt * OXY_REFILL);
  // 입에서 거품
  under && (fr.oxyFx = (fr.oxyFx ?? 0) - dt) <= 0 && ((fr.oxyFx = fr.oxy > 0 ? 0.45 : 0.15), sc.fx.burst("rise", p.cx + p.facing * 4, p.body.y - 20, fr.oxy > 0 ? 1 : 3, 0xcfeeff));
  // 숨이 막힘
  if (under && fr.oxy <= 0) {
    if ((fr.drownT = (fr.drownT ?? 0) + dt) >= DROWN_TICK) {
      fr.drownT = 0;
      const d = Math.max(1, Math.round(p.maxHp * DROWN_PCT));
      p.hp -= d;
      sc.fx.number(p.cx, p.body.y - 30, `-${d}`, "#7fc8ff", !1);
      R.sound.play("playerHurt", 0.6);
      sc.fx.shake(1.5);
      p.hp <= 0 && ((p.hp = 0), (sc.frDeathCause = { name: "익사", el: "water" }), p.die());
    }
  } else fr.drownT = 0;
  // 머리 위 거품 막대
  const g = sc.frOxyG?.active ? sc.frOxyG : (sc.frOxyG = sc.add.graphics().setDepth(40)); // Run scene object is reused every sortie: a destroyed graphic must be remade
  g.clear();
  if (fr.oxy < 1) {
    const n = 10, left = fr.oxy * n, x0 = p.cx - (n * 6) / 2 + 3, y = p.body.y - p.body.h - 14;
    for (let i = 0; i < n; i++) {
      const f = Math.max(0, Math.min(1, left - i)), x = x0 + i * 6;
      g.lineStyle(1, 0x0a1a2a, 0.8).strokeCircle(x, y, 2.6);
      f > 0 && (g.fillStyle(0xbfe8ff, 0.95).fillCircle(x, y, 2.3 * Math.max(0.35, f)), g.fillStyle(0xffffff, 0.9).fillRect(x - 1, y - 2, 1, 1));
    }
  }
  // 숨 막힘: 화면 가장자리 어둡게 (HUD)
  const h = sc.hud?.();
  if (h) {
    const v = h.frDrownV?.active ? h.frDrownV : ((h.frDrownA = null), (h.frDrownV = h.add.graphics().setDepth(-3).setScrollFactor(0)));
    const a = under && fr.oxy <= 0 ? 0.55 + 0.15 * Math.sin(sc.time.now / 160) : fr.oxy < 0.3 && under ? (0.3 - fr.oxy) * 1.2 : 0;
    if (a !== h.frDrownA) {
      h.frDrownA = a;
      v.clear();
      if (a > 0) {
        const V = globalThis.__view ?? {}, X0 = -(V.ox || 0), W = R.GAME_W + 2 * (V.ox || 0), Hh = R.GAME_H; // 넓은 화면 양끝까지
        for (let i = 0; i < 12; i++) {
          const t = a * (1 - i / 12) * 0.5;
          v.fillStyle(0x020a16, t).fillRect(X0, i * 4, W, 4).fillRect(X0, Hh - (i + 1) * 4, W, 4).fillRect(X0 + i * 5, 0, 5, Hh).fillRect(X0 + W - (i + 1) * 5, 0, 5, Hh);
        }
      }
    }
  }
}

// ── 휴식처 (보스 처치 후) ───────────────────────────
export function maybeRest(sc) {
  const fr = sc.fr;
  if (!fr || !fr.restPending || sc.relicQueue > 0 || sc.build.pending > 0 || sc.levelDelay > 0) return !1;
  const h = sc.hud();
  if (!h || h.modalOpen) return !1;
  fr.restPending = 0;
  openRest(sc);
  return !0;
}

function openRest(sc) {
  const h = sc.hud();
  const p = sc.player;
  const fr = sc.fr;
  const reg = sc.currentRegion();
  h.choice(`휴식처 · ${reg.name}`, `화로가 타오른다. 융합석 ${stoneCount(fr)} · 가방 ${fr.bag.length}/${fr.bagMax}`, [
    { label: "상점", desc: "아이템·융합석·회복약", icon: "icon_gold", cb: () => (sc.openShop((fr.restShop = fr.restShop ?? {})), sc.time.delayedCall(30, () => waitClose(sc, () => openRest(sc)))) },
    {
      label: "회복의 샘",
      desc: fr.springUsed ? "이미 사용했다" : "체력을 모두 회복하고 상태 이상을 씻어낸다",
      icon: "icon_heart",
      enabled: !fr.springUsed,
      cb: () => {
        fr.springUsed = !0;
        p.heal(p.maxHp);
        p.statuses.clear();
        fr.mana = fr.maxMana;
        sc.fx.burst("rise", p.cx, p.cy, 30, 0x80f0ff);
        R.sound.play("heal");
        sc.time.delayedCall(30, () => openRest(sc));
      },
    },
    { label: "거점으로 귀환", desc: "지금까지 얻은 것을 모두 가지고 돌아간다", icon: "icon_check", cb: () => sc.extract?.() },
    { label: "출발", desc: "다음 지역으로 · 더 깊이, 더 위험하게", cb: () => ((fr.restShop = null), (fr.springUsed = !1)) },
  ]);
}

function waitClose(sc, cb) {
  const h = sc.hud();
  if (!h) return;
  if (h.modalOpen) {
    sc.time.delayedCall(100, () => waitClose(sc, cb));
    return;
  }
  cb();
}
