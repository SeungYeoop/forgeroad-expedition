// 지대(바닥 장판·구름 등)
import * as FXL from "../fxline.js";
import * as VFX from "../vfx.js";
import * as SKF from "../skillfx.js";
import * as PFX from "../pfx.js";
import * as FXP from "../fxp.js";
import * as FXT from "../fxtier.js";
import * as TT from "../tiertrail.js";
import * as TP from "../tierpow.js";
import * as HF from "../hitfeel.js";
import { R, elColor } from "./base.js";
import { clearEnemyProj, elBurst, groundY, params, targetsIn } from "./cast.js";

// ── 지대 ─────────────────────────────────────────────
export function addZone(sc, z) {
  z.__g = FXT.CUR.g;
  // ② 2-6: 장판은 보통 섞기 도트로 — 빛 더하기 그래픽이 적 위에 겹쳐 적이 하얗게 뜨던 것을 없앰
  z.g = FXL.g(sc).setDepth(z.kind === "cloud" || z.kind === "vortex" ? 26 : 9);
  z.seed = Math.random() * 99;
  // 웅덩이 · 불 장판: 속성 도트 장판(pfx.js field, 8장 반복)을 너비만큼 이어 깐다
  if ((z.kind === "pool" || z.kind === "fire") && z.el) {
    const sz = z.r > 70 ? 2 : z.r > 36 ? 1 : 0, W = [28, 48, 76][sz], n = Math.max(1, Math.round((z.r * 2) / (W * 0.82)));
    z.fx = [...Array(n)].map((_, i) => PFX.play(sc, VFX.pfxEl(z.el), "field", sz, z.x, z.y, { depth: 9.8, dur: 999, flip: i % 2 === 1 }));
    z.fx.forEach((sp, i) => (sp.__dx = (i - (n - 1) / 2) * W * 0.82));
    z.g.once("destroy", () => z.fx.forEach((sp) => sp.destroy()));
  }
  // 떠 있는 구름 · 소용돌이도 구운 그림 (받기 전이면 drawZone의 점 구름)
  const pe = z.el && VFX.pfxEl(z.el), keep = (L) => ((z.fx = L.filter(Boolean)), z.fx.length ? z.g.once("destroy", () => z.fx.forEach((sp) => sp.destroy())) : (z.fx = null));
  if (z.kind === "cloud" && pe && pe !== "phys") {
    const s = z.r > 54 ? 1 : 0, R0 = [44, 66][s], n = Math.max(1, Math.round(z.r / R0));
    z.y0 = groundY(sc, z.x, z.y) - R0 * 0.5; // 밑동이 땅에 닿게
    keep([...Array(n)].map((_, i) => { const sp = FXP.play(sc, pe, `cloud${s}`, z.x, z.y, { depth: 26, dur: 999, flip: i % 2 === 1 }); return sp && ((sp.__dx = (i - (n - 1) / 2) * R0 * 1.2), sp); }));
  }
  if (z.kind === "vortex" && z.r > 34) keep([FXP.play(sc, "dark", "hole", z.x, z.y + 62 * FXT.size(), { depth: 26, dur: 999, tint: !pe || pe === "dark" ? null : PFX.PAL5[pe][2] })]);
  z.life = z.t;
  z.tk = 0;
  z.hits = new Set();
  sc.fr.zones.push(z);
}

function drawZone(sc, z, T) {
  const g = z.g;
  const c = z.el ? elColor(z.el) : 0xd0d0d0;
  const fade = Math.min(1, z.t / 0.4) * Math.min(1, (z.life - z.t) / 0.2 + 0.3);
  g.clear();
  const P = z.el ? VFX.pal5(z.el) : [0xe8e8e8, 0xc8c8c8, 0x9a9a9a, 0x6a6a6a, 0x3a3a3a], RR = Math.round, h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + z.seed * 7.3) * 43758.5; return v - Math.floor(v); };
  switch (z.kind) {
    case "pool":
    case "fire":
      // 도트 장판 (addZone에서 깐 것) — 자리 · 옅어짐만
      z.fx?.forEach((sp) => sp.setPosition(RR(z.x + sp.__dx), RR(z.y + 1)).setAlpha(fade));
      z.fx || g.fillStyle(P[3], 0.7 * fade).fillRect(RR(z.x - z.r), RR(z.y - 2), RR(z.r * 2), 2);
      break;
    case "cloud": {
      if (z.fx) { z.fx.forEach((sp) => sp.setPosition(RR(z.x + sp.__dx), RR(Math.min(z.y, z.y0))).setAlpha(fade * 0.85)); break; }
      // 도트 구름: 2칸 덩이를 성기게(밀도 35%) — 적 몸동작이 비쳐 보이게. 위는 밝은 색 · 아래는 짙은 색, 천천히 흐름
      const rx = z.r, ry = z.r * 0.55, dx = T * 6, step = 2;
      for (let y = -ry; y <= ry; y += step) for (let x = -rx; x <= rx; x += step) {
        const q = (x / rx) ** 2 + (y / ry) ** 2;
        if (q > 1) continue;
        const i = Math.floor((x + dx) / 6), j = Math.floor(y / 6), n = h(i, j) * 0.6 + h(Math.floor((x + dx) / 2), Math.floor(y / 2)) * 0.4;
        if (n < 0.62 + q * 0.3) continue;
        g.fillStyle(y < -ry * 0.3 ? P[1] : y < ry * 0.3 ? P[2] : P[3], (0.75 - q * 0.35) * fade).fillRect(RR(z.x + x), RR(z.y + y), step, step);
      }
      if (z.float) {
        g.fillStyle(P[4], fade).fillRect(RR(z.x) - 4, RR(z.y) - 3, 8, 6).fillRect(RR(z.x) - 3, RR(z.y) - 4, 6, 8);
        g.fillStyle(P[2], fade).fillRect(RR(z.x) - 3, RR(z.y) - 2, 6, 4).fillRect(RR(z.x) - 2, RR(z.y) - 3, 4, 6);
        g.fillStyle(P[0], fade).fillRect(RR(z.x) - 1, RR(z.y) - 2, 2, 2);
      }
      break;
    }
    case "vortex": {
      if (z.fx) { z.fx[0].setPosition(RR(z.x), RR(z.y + 62 * z.fx[0].scaleY)).setAlpha(fade); break; }
      // 점선 고리 셋이 안으로 조여듦 + 검은 심
      for (let k = 0; k < 3; k++) {
        const r = z.r * (1 - ((T * 1.4 + k / 3) % 1)), n = Math.max(8, Math.round(r * 0.7));
        for (let i = 0; i < n; i += 2) { const a = (i / n) * Math.PI * 2 + T * 3; g.fillStyle(k ? P[2] : P[1], fade).fillRect(RR(z.x + Math.cos(a) * r), RR(z.y + Math.sin(a) * r * 0.7), 2, 1); }
      }
      g.fillStyle(P[4], fade).fillRect(RR(z.x) - 5, RR(z.y) - 4, 10, 8).fillRect(RR(z.x) - 4, RR(z.y) - 5, 8, 10);
      g.fillStyle(0x08060c, fade).fillRect(RR(z.x) - 3, RR(z.y) - 3, 6, 6);
      break;
    }
    case "wall":
      break; // 빙벽은 그림(vt_icewall)이 있다 — 겹쳐 그리던 빛 막대는 뺌
    case "trap":
      // 쇠 덫 (skillfx.js drawTrap): 펼친 이빨 → 밟으면 턱이 서며 맞물림
      g.blendMode !== 0 && g.setBlendMode(0);
      z.shutAt != null && (z.shutT = (T - z.shutAt) * 14);
      SKF.drawTrap(g, z, T, z.el ? SKF.palOf(sc, z.el) : null);
      break;
  }
}

const p0 = (sc) => sc.player;

// 낀 장비의 이펙트 묶음 받기: 전설 문양 · 섞인 속성 · 티어 빛. 구역을 부를 때 + 탐험 중에 장비를 바꾼 순간 (안 그러면 첫 시전에 빛이 빠진다)
export function gearArt(sc) {
  const fr = sc.fr, L = [fr?.equip?.weapon, fr?.equip?.armor, ...Object.values(fr?.slotItems ?? {})], O = sc.__gear;
  if (O && O.length === L.length && L.every((it, i) => it === O[i])) return;
  sc.__gear = L;
  L.forEach((it, i) => {
    if (!it) return;
    it.id?.startsWith?.("F-LG-") && FXP.need(sc, `lg_${it.id.slice(-2)}`), PFX.MIX[it.el] && FXP.need(sc, `mx_${it.el}`);
    const g = FXT.tierOf(it), T = FXT.packOf(g, FXP.colOf(it.el ? VFX.pfxEl(it.el) : "phys"));
    T && FXP.need(sc, T), T && i === 0 && FXP.need(sc, FXT.packOf(g, "phys"));
    FXP.warmTier(sc, it.el ? VFX.pfxEl(it.el) : "phys", g); // 티어 색 그림을 싸움 전에 칠해 둔다 (tierpow.js palOf)
    i === 0 && TT.warm(sc, g, String(sc.player?.weapons?.def?.element ?? "phys").split(/[+_]/)[0] || "phys"); // 칼빛 궤적 색 (tiertrail.js)
  });
}
export const updateZones = (sc, dt) => (gearArt(sc), TP.trails(sc), FXT.run(0, () => tickZones(sc, dt))); // TP.trails: 티어 투사체 뒤 바람 가르는 꼬리
export const updateEnts = (sc, dt) => FXT.run(0, () => tickEnts(sc, dt));
function tickZones(sc, dt) {
  const fr = sc.fr;
  const T = sc.time.now / 1000;
  for (let i = fr.zones.length - 1; i >= 0; i--) {
    const z = fr.zones[i];
    FXT.CUR.g = FXT.tierOf(z.it) || (z.__g ?? 0);
    z.t -= dt;
    z.tk -= dt;
    drawZone(sc, z, T);
    if (z.kind === "wall") clearEnemyProj(sc, z.x - 12, z.x + 12, z.y - z.h, z.y + 4);
    if (z.pull) for (const t of targetsIn(sc, z.x, z.y, z.r * 1.5)) t.kind !== "boss" && (t.body.vx += Math.sign(z.x - t.body.x) * z.pull * dt * 8);
    if (z.kind === "trap") {
      if (z.armed !== !1) {
        const ts = targetsIn(sc, z.x, z.y - 6, z.r);
        if (ts.length) {
          z.armed = !1;
          z.t = Math.min(z.t, 0.6);
          const hit40 = targetsIn(sc, z.x, z.y - 6, 40);
          for (const t of hit40) (t.statuses.apply({ type: "stun", chance: 1, dur: z.stunDur ?? 2 }, 0), sc.hitTarget(t, params(sc, z.it, z.dmg, { el: z.el, knock: 0 })));
          z.onTrigger?.(z, hit40);
          z.shutAt = T;
          HF.spawnBits(sc, z.x, z.y - 4, -Math.PI / 2, 0.9, HF.MB.armor.sparks, 6, { spark: 1 });
          SKF.dust(sc, z.x, z.y, 4, { size: 0.8 });
          SKF.elBurst(sc, z.el, z.x, z.y - 8, 0);
          R.sound.play("thud");
        }
      }
    } else if (z.tk <= 0) {
      z.tk = z.tick;
      const ts = targetsIn(sc, z.x, z.y - (z.kind === "pool" ? 8 : 0), z.r);
      for (const t of ts) {
        z.slow && t.statuses.apply({ type: "chill", chance: 1, dur: 1, power: 0.5 }, 0);
        z.dmg > 0 && sc.hitTarget(t, params(sc, z.it, z.dmg, { el: z.el, knock: 0, stagger: 0.05, noCrit: !0, source: "aoe" }));
      }
      z.heal && Math.abs(p0(sc).cx - z.x) < z.r && Math.abs(p0(sc).body.y - (z.kind === "pool" ? z.y : z.y + 20)) < Math.max(40, z.r * 0.8) && p0(sc).heal(p0(sc).maxHp * z.heal, !1);
      z.onTick?.(z, ts);
    }
    z.onFrame?.(z, dt);
    if (Math.random() < dt * 14) {
      const px = z.x + (Math.random() - 0.5) * z.r * 1.6;
      z.kind === "pool" && (VFX.puff(sc, Math.random() < 0.5 ? "bubble" : "mist", z.el, px, z.y - 4, 1), Math.random() < 0.3 && VFX.puff(sc, "flame", z.el, px, z.y - 2, 1));
      z.kind === "cloud" && VFX.puff(sc, "mist", z.el, px, z.y + (Math.random() - 0.5) * z.r, 2);
      z.kind === "vortex" && VFX.puff(sc, "wisp", z.el, px, z.y, 1);
    }
    if (z.t <= 0) (z.g.destroy(), z.onEnd?.(), fr.zones.splice(i, 1));
  }
}

function tickEnts(sc, dt) {
  const fr = sc.fr;
  const p = sc.player;
  for (let i = fr.ents.length - 1; i >= 0; i--) {
    const e = (fr._ent = fr.ents[i]);
    FXT.CUR.g = FXT.tierOf(e.it) || (e.__g ?? 0);
    if (e.kind === "gfx") {
      e.life -= dt;
      (e.life <= 0 || !e.gfx.active) && fr.ents.splice(i, 1);
      continue;
    }
    e.t -= dt;
    if (e.kind === "orbit") {
      e.ang += dt * 5;
      e.orbs.forEach((s, k) => {
        const a = e.ang + (k / e.orbs.length) * Math.PI * 2;
        const x = p.cx + Math.cos(a) * e.r,
          y = p.cy + Math.sin(a) * e.r * 0.8;
        s.setPosition(x, y);
        for (const t of targetsIn(sc, x, y, 10)) {
          if ((e.cd.get(t) ?? 0) > 0) continue;
          e.cd.set(t, 0.4);
          sc.hitTarget(t, params(sc, e.it, e.dmg, { el: e.el, knock: 80, stagger: 0.15, dir: t.body.x < p.cx ? -1 : 1 }));
        }
      });
      for (const [k, v] of e.cd) e.cd.set(k, v - dt);
      if (e.t <= 0) {
        e.orbs.forEach((s) => s.destroy());
        fr.ents.splice(i, 1);
      }
      continue;
    }
    if (e.kind === "fx") {
      e.upd?.(e, dt);
      e.t <= 0 && (e.end?.(e), fr.ents.splice(i, 1));
      continue;
    }
    if (e.kind === "mover") {
      e.s.x += e.vx * dt;
      if (e.ground) {
        const y = groundY(sc, e.s.x, e.s.y);
        e.s.y += (y - 18 - e.s.y) * Math.min(1, dt * 8);
      }
      e.spin && (e.s.rotation += dt * 14);
      e.tick -= dt;
      if (e.pull) for (const t of targetsIn(sc, e.s.x, e.s.y, e.r * 1.6)) t.kind !== "boss" && (t.body.vx += Math.sign(e.s.x - t.body.x) * e.pull * dt * 6);
      if (e.tick <= 0) {
        e.tick = e.every;
        for (const t of targetsIn(sc, e.s.x, e.s.y, e.r)) sc.hitTarget(t, params(sc, e.it, e.dmg, { el: e.el, knock: 30, stagger: 0.1, noCrit: !0, source: "aoe", dir: t.body.x < e.s.x ? -1 : 1 }));
        elBurst(sc, e.el, 0, e.s.x, e.s.y);
      }
      if (e.t <= 0) {
        sc.tweens.add({ targets: e.s, alpha: 0, scale: 0.2, duration: 200, onComplete: () => e.s.destroy() });
        fr.ents.splice(i, 1);
      }
    }
  }
}
