// 드립스톤 몬스터 12종 행동 (그림은 px_ds.js) — 역할 틀(roles.js duel)로 다시 씀 (품질 계획 ③ 3-7, 2026-12-05)
//   시간은 예고 / 판정 / 빈틈(초). ★ = 종 고유 기술
import { register } from "./core.js";
import * as X from "./px_ds.js";
import { DT, POIS, CHILL, STUN, hop, dirTo, groundY, used, land } from "./bkit.js";
import { duel, allies } from "./roles.js";

// 머리 위 천장 찾기 (없으면 null)
const ceilOf = (e, x, y) => {
  const W = e.host.world;
  for (let yy = y - 16; yy > y - 280; yy -= 8) if (W.solidAtPx(x, yy)) return yy + 12;
  return null;
};
const floorOf = (e, x, y) => {
  const W = e.host.world;
  for (let yy = y; yy < y + 400; yy += 6) if (W.solidAtPx(x, yy)) return yy;
  return y;
};
// 한 번 맞히는 판정 창 (기본 0.12초)
function* window(e, rect, fn, w = 0.12) {
  let hit = !1;
  for (let t = 0; t < w; t += DT) (!hit && e.playerInRect(...rect()) && ((hit = !0), fn())), yield 0;
  return hit;
}

// ════ 종유석 박쥐 ════ 비행 — 소리를 읽어라
//   천장에 거꾸로 매달려 쉼 · 초음파 0.4/—/0.5 (휘청) · 내리꽂아 물기 0.36/—/0.8 · 스치기 0.34/0.5/0.4
//   ★메아리 위치: 울음 뒤 0.5초 뒤 내가 있던 자리로 꽂힘(읽으면 피함) · 반응: 붙으면 위로 · 30%: 천장으로 올라가 종유석을 떨굼 셋
register("ds_bat", {
  ...X.pxCaveBat, speed: 130, sight: 240, atkMul: 0.8, altCap: 140,
  *brain(e, A) {
    const M = e.fz.mem;
    M.ceil ??= ceilOf(e, e.homeX, e._hy ?? e.body.y);
    yield* duel(e, A, {
      fly: !0, keep: [70, 110], alt: 60, seen: "shriek", idle: { rx: 40 },
      moves: {
        sonic: { w: (c) => (c.d < 220 ? 2 : 0), cd: [3, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.4, wind: "wind", atk: "shriek", sprite: "p_wave", speed: 200, mult: 0.45, el: "wind", st: { type: "stun", chance: 0.3, dur: 0.35 }, oy: 18, sound: "magic", recT: 0.5 }) },
        bite: { w: (c) => (c.d < 170 ? 2.2 : 0), cd: [1.8, 2.6], run: (K) => K.plunge({ tele: 0.36, v: 340, mult: 0.9, stuckT: 0.8 }) },
        graze: { w: (c) => (c.d < 180 ? 1.4 : 0), cd: [2, 3], run: (K) => K.strafe({ tele: 0.34, v: 320, mult: 0.7 }) },
        echo: {
          w: (c) => (c.d < 200 ? 1.4 : 0), cd: [4, 5.5],
          *run(K) {
            K.A.face(), K.A.tele(0.4), K.A.once("shriek"), K.A.sound("magic", 0.4);
            const p = K.A.p, tx = p.cx, ty = p.body.y - 10;
            e.host.fx.anim("ring", tx, ty, { scale: 1.2, tint: 0xa0d8ff });
            yield 0.5;
            K.A.once("atk"), K.A.sound("dash", 0.5);
            const dx = tx - e.cx, dy = ty - e.body.y, L = Math.hypot(dx, dy) || 1;
            let hit = !1;
            for (let t = 0; t < 0.5; t += DT) (e.body.vx = (dx / L) * 420, e.body.vy = (dy / L) * 420, !hit && e.playerInRect(e.cx - 10, e.body.y - 10, 20, 18) && ((hit = !0), e.hit(0.9, !0, "phys", void 0, 0.6)), yield 0);
            e.body.vy = -140;
            yield 0.6;
          },
        },
      },
      react: { close: "hopBack" }, closeD: 30,
      *low(K) {
        const cy = ceilOf(e, e.cx, e.body.y) ?? e.body.y - 60;
        for (let t = 0; t < 0.6; t += DT) (K.A.play("move"), K.A.flyTo(e.cx, cy, e.speed * 1.4), yield 0);
        K.A.play("hang"), K.A.stop(1);
        for (let k = 0; k < 3; k++) {
          const x = K.A.p.cx + (k - 1) * 30, gy = groundY(e, x);
          K.A.tele(0.45, { bar: [x, 24] });
          for (let t = 0; t < 0.45; t += DT) (Math.random() < 0.3 && e.host.fx.burst("dust", x, cy, 1, 0xc4c8bc), yield 0);
          K.A.shoot({ sprite: "p_icicle", speed: 60, gravity: 900, life: 1.2, radius: 5 }, x, cy + 6, Math.PI / 2, 0.6, { el: "earth" });
          void gy;
          yield 0.2;
        }
        yield 0.6;
      },
    });
  },
});

// ════ 석순 미믹 ════ 매복 — 머리 위를 봐라
//   ★천장 석순인 척(맞아도 덜 아픔), 바로 아래 오면 0.35 흔들리다 꽂힘 · 바닥에서: 찌르기 0.32/0.12/0.6 · 뾰족 몸 굴리기 0.45/0.9/0.8
//   ★다시 기어오르기: 바닥에서 한참이면 천장으로 올라가 다시 숨음 · 30%: 몸의 석순 조각을 사방으로 튕김 0.5
register("ds_mimic", {
  ...X.pxStalMimic, speed: 60, sight: 200, atkMul: 1.3,
  damage(e, dmg) {
    return e.fz?.mem.up ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    M.ceil ??= ceilOf(e, e.homeX, e._hy ?? e.body.y) ?? (e._hy ?? e.body.y) - 90;
    M.up ??= 1;
    for (;;) {
      if (!M.up) break;
      // 천장에 매달림
      if (Math.abs(M.ceil - e.body.y) > 4 || Math.abs(e.homeX - e.cx) > 4) A.play("hide"), A.flyTo(e.homeX, M.ceil, 50);
      else A.play("hide"), (e.body.vx = 0), (e.body.vy = 0);
      if (e.aggro && Math.abs(A.dx) < 30 && A.dy > 0 && A.dy < 260) {
        used(e, "fall");
        A.play("wake"), A.tele(0.35, { bar: [e.cx, 26] }), A.sound("warn", 0.5);
        for (let t = 0; t < 0.35; t += DT) (e.body.x += Math.sin(t * 80) * 0.6, yield 0);
        A.play("atk");
        const fy = floorOf(e, e.cx, e.body.y);
        let hit = !1;
        for (let t = 0; t < 1.2 && e.body.y < fy - 8; t += DT) (e.body.vx = 0, e.body.vy = 560, !hit && e.playerInRect(e.cx - 10, e.body.y - 4, 20, 30) && ((hit = !0), e.hit(1.4, !0, "earth", void 0, 0.8)), yield 0);
        e.body.vy = 0;
        A.shake(1.5), A.sound("thud", 0.6), e.host.fx.burst("chunk", e.cx, e.body.y, 8, 0xc4c8bc);
        M.up = 0, M.downT = 0;
        yield 0.6;
      }
      yield 0.03;
    }
    // 바닥: 땅 위를 기어 다님 (몸은 떠 있는 종이라 바닥 높이를 붙잡음)
    yield* duel(e, A, {
      fly: !0, keep: [0, 30], alt: 0, seen: "wake",
      moves: {
        stab: { w: (c) => (c.d < 36 && c.ay < 30 ? 2.6 : 0), cd: [1.2, 1.8], run: (K) => K.strike({ tele: 0.32, fw: 22, fh: 20, dash: 90, mult: 1, el: "earth", fx: "slash", tint: 0xe8f0ff, recT: 0.6 }) },
        roll: {
          w: (c) => (c.d > 40 && c.d < 180 ? 1.6 : 0), cd: [3.5, 4.5],
          *run(K) {
            K.A.face(), K.A.tele(0.45);
            yield K.A.once("wind");
            const gy = floorOf(e, e.cx, e.body.y - 20) - 2, dir = e.facing;
            let hit = !1;
            K.A.sound("dash", 0.5);
            for (let t = 0; t < 0.9; t += DT) (K.A.play("atk"), (e.body.vx = dir * 230), (e.body.vy = (gy - e.body.y) * 8), !hit && e.playerInRect(e.cx - 14, e.body.y - 22, 28, 22) && ((hit = !0), e.hit(1, !1, "earth", void 0, 1.2)), yield 0);
            e.body.vx = 0;
            K.A.play("rec");
            yield 0.8;
          },
        },
        climb: {
          w: () => ((M.downT = (M.downT ?? 0) + 0.2) > 8 ? 3 : 0), cd: [1, 1],
          *run(K) {
            for (let t = 0; t < 1.2 && Math.abs(M.ceil - e.body.y) > 6; t += DT) (K.A.play("move"), K.A.flyTo(e.homeX, M.ceil, 90), yield 0);
            M.up = 1;
            e.fz.gen = null;
            yield 0.05;
          },
        },
      },
      *low(K) {
        yield* K.area({ tele: 0.5, r: 30, h: 30, mult: 0.6, recT: 0.1, tint: 0xe8f0ff, dust: 0xc4c8bc, after: function* (hit, x, y) { for (let k = 0; k < 6; k++) K.A.shoot({ sprite: "p_icicle", speed: 220, gravity: 300, life: 1, radius: 4 }, x, y - 20, -Math.PI + (k / 5) * Math.PI, 0.35, { el: "earth" }); } });
        yield 0.6;
      },
    });
  },
});

// ════ 물방울 정령 ════ 원거리(비행) — 미끄러운 바닥
//   물방울 던지기 0.35/—/0.5 (느려짐 · 떨어진 자리 얼음 물웅덩이) · ★세 갈래 튀김 0.45/—/0.6 · 몸 부딪기 0.34/0.4/0.5
//   ★갈라지기: 50%에 작은 물방울 하나가 떨어져 나와 따로 굴러감(한 번) · 반응: 붙으면 뒤로 · 30%: 머리 위에 물비 0.6초 예고 → 1.2초
register("ds_drop", {
  ...X.pxDrop, speed: 70, sight: 260, atkMul: 0.8, altCap: 110,
  *brain(e, A) {
    const M = e.fz.mem;
    const glob = (o = {}) => ({
      tele: 0.35, sprite: "sl_glob", g: 380, ox: 4, oy: 18, mult: 0.6, el: "ice", st: CHILL(0.35, 1.6), scale: 1.1, sound: "blub", foes: !1, recT: 0.5,
      onLand: (x) => {
        const gy = groundY(e, x);
        e.host.fx.burst("glow", x, gy - 4, 8, 0x60e0f0);
        !e.dead && A.zone(x, gy, 34, 3, 0.04, { el: "ice", st: CHILL(0.4, 1.2), kind: "ice" });
      },
      ...o,
    });
    yield* duel(e, A, {
      fly: !0, keep: [110, 160], alt: 50, seen: "wind", idle: { rx: 30, speed: 25 },
      moves: {
        glob: { w: (c) => (c.d < 260 ? 2.2 : 0), cd: [2, 3], kind: "ranged", run: (K) => K.toss(glob()) },
        splash: { w: (c) => (c.d < 220 ? 1.6 : 0), cd: [4, 5], kind: "ranged", run: (K) => K.toss(glob({ tele: 0.45, n: 3, gap: 0.05, spread: 70, mult: 0.4, recT: 0.6 })) },
        bump: { w: (c) => (c.d < 120 ? 1.2 : 0), cd: [2.5, 3.5], run: (K) => K.strafe({ tele: 0.34, v: 260, mult: 0.6, st: CHILL(0.3, 1) }) },
        split: {
          w: () => (!M.split && !e.opts?.summoned && e.hp < e.maxHp * 0.5 ? 6 : 0), cd: [99, 99], kind: "ranged",
          run: (K) => (M.split = 1, K.summon({ id: "ds_drop", n: 1, max: 1, anim: "wind", col: 0x60e0f0, tele: 0.4 })),
        },
      },
      react: { close: "hopBack" }, closeD: 50,
      *low(K) {
        const x = K.A.p.cx, gy = groundY(e, x);
        K.A.tele(0.6, { bar: [x, 80] }), K.A.play("wind");
        for (let t = 0; t < 0.6; t += DT) (Math.random() < 0.4 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 80, gy - 120, 1, 0x60e0f0), yield 0);
        K.A.once("atk"), K.A.sound("blub", 0.6);
        let hit = !1;
        for (let t = 0; t < 1.2; t += DT) (Math.random() < 0.6 && e.host.fx.burst("glow", x + (Math.random() - 0.5) * 80, gy - Math.random() * 100, 1, 0x60e0f0), !hit && t > 0.1 && e.playerInRect(x - 40, gy - 120, 80, 120) && ((hit = !0), e.hit(0.5, !1, "ice", CHILL(0.5, 2), 0.2)), yield 0);
        yield 0.5;
      },
    });
  },
});

// ════ [정예] 석회 거인 ════ 버티기 거구 — 줄을 읽어라
//   ★석순 줄: 주먹을 내려치면 앞으로 석순이 차례로 솟음 0.7/0.1씩/0.8 · 종유석 뽑아 던지기 0.6/—/0.8 · 내려찍기 0.6/0.1/1.0
//   쓸어치기 0.5/0.12/0.8 · 발 구르기(천장에서 돌이 떨어짐 셋) 0.6/—/0.8 · ★석회 껍질: 1.5초 하얗게 굳어 피해 0.4배, 끝나면 껍질이 터짐 0.1
//   반응 2: 등 뒤엔 쓸어치기 · 3타 연속이면 껍질 · 자세(50%): ★몸이 갈라져 석순 줄이 두 갈래(앞·뒤) · 30%: 석순 줄 셋 → 2초 숨참
register("ds_giant", {
  ...X.pxLimeGiant, speed: 34, sight: 280, atkMul: 1.7, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.shellT ?? 0) ? dmg * 0.4 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const line = function* (K, tl = 0.7) {
      K.A.face(), K.A.stop(1);
      K.A.tele(tl, { bar: [e.cx + e.facing * 110, 200] });
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), t > tl - 0.4 && Math.random() < 0.4 && e.host.fx.burst("dust", e.cx + e.facing * (40 + Math.random() * 160), groundY(e, e.cx) - 3, 1, 0xc4c8bc), yield 0);
      K.A.once("atk"), K.A.shake(2.5), K.A.sound("thud", 0.7);
      const dirs = M.split ? [e.facing, -e.facing] : [e.facing];
      for (let k = 1; k <= 6; k++) {
        for (const d of dirs) {
          const x = e.cx + d * (24 + k * 30), gy = groundY(e, x);
          e.host.fx.burst("chunk", x, gy - 6, 8, 0xc4c8bc), e.host.fx.anim("ring", x, gy - 4, { scale: 1.2, tint: 0xe8f0ff });
          e.playerInRect(x - 14, gy - 34, 28, 34) && !(K.A.p.iframes > 0) && ((K.A.p.body.vy = -380), e.hit(1.1, !0, "earth", void 0, 0.6));
        }
        K.A.sound("punch", 0.35);
        yield 0.1;
      }
      K.A.play("rec");
      yield 0.8;
    };
    yield* duel(e, A, {
      keep: [0, 50], seen: "wind", seenSound: "bossRoar", idle: { speed: 12, range: 40 },
      moves: {
        line: { w: (c) => (c.d < 220 && c.ay < 50 ? 2 : 0), cd: [4, 5.5], run: (K) => line(K) },
        throw: {
          w: (c) => (c.d > 90 && c.d < 260 ? 1.6 : 0), cd: [4.5, 6], kind: "ranged",
          *run(K) {
            K.A.face(), K.A.stop(1);
            yield K.A.once("pull");
            e.host.fx.burst("chunk", e.cx - 10, e.body.y - 70, 6, 0xc4c8bc);
            yield* K.toss({ tele: 0.4, wind: "throw", atk: "throw", sprite: "p_icicle", g: 460, ox: -10, oy: 66, mult: 1.3, el: "earth", scale: 1.8, sound: "swing", recT: 0.8 });
          },
        },
        slam: { w: (c) => (c.d < 64 && c.ay < 40 ? 2.2 : 0), cd: [2.4, 3.2], run: (K) => K.area({ tele: 0.6, r: 56, fwd: 22, h: 30, mult: 1.4, shake: 3, tint: 0xe8f0ff, dust: 0xc4c8bc, recT: 1 }) },
        sweep: { w: (c) => (c.d < 70 && c.ay < 40 ? 1.8 : 0), cd: [2.4, 3.2], run: (K) => K.strike({ tele: 0.5, fw: 56, fh: 30, back: -10, mult: 1.2, knock: 2, fx: "heavy", tint: 0xe8f0ff, recT: 0.8 }) },
        stomp: {
          w: (c) => (c.d < 200 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.stop(1), K.A.tele(0.6), K.A.play("wind");
            const xs = [K.A.p.cx - 34, K.A.p.cx, K.A.p.cx + 34];
            for (let t = 0; t < 0.6; t += DT) yield 0;
            K.A.once("atk"), K.A.shake(3), K.A.sound("thud", 0.8);
            for (const x of xs) {
              const cy = ceilOf(e, x, K.A.p.body.y) ?? K.A.p.body.y - 200;
              e.host.fx.burst("dust", x, cy, 4, 0xc4c8bc);
              K.A.shoot({ sprite: "p_icicle", speed: 40, gravity: 900, life: 1.6, radius: 5 }, x, cy + 6, Math.PI / 2, 0.6, { el: "earth" });
              yield 0.15;
            }
            yield 0.8;
          },
        },
        shell: {
          w: () => 0, cd: [5, 6],
          *run(K) {
            M.shellT = e.host.time.now + 1500;
            K.A.play("pull"), K.A.stop(1), K.A.sound("block", 0.6);
            e.host.fx.burst("glow", e.cx, e.cy, 10, 0xf0f4ff);
            yield 1.5;
            yield* K.area({ tele: 0.4, r: 50, h: 60, mult: 0.8, tint: 0xf0f4ff, dust: 0xe8f0ff, recT: 0.5 });
          },
        },
      },
      react: { behind: "sweep", spam: "shell" }, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.split = 1; K.A.play("hurt"), K.A.sound("breakHit", 1); e.host.fx.burst("chunk", e.cx, e.cy, 14, 0xc4c8bc); yield 0.9; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* line(K, k ? 0.55 : 0.7);
        K.A.play("rec");
        yield 2;
      },
    });
  },
});

// ════ 동굴 도롱뇽 ════ 사냥꾼(매복) — 물고 빠짐
//   웅크려 숨음(덜 아픔) · 튀어나와 물기 0.28/0.12/— 뒤 미끄러져 물러남 · ★점액 뿌리기: 뒤로 빠지며 끈적 웅덩이(느려짐) 0.36
//   ★꼬리 채찍 0.34/0.12/0.5 (등 뒤도) · 반응: 붙으면 물러나기 · 30%: 땅속으로 파고들어 내 발밑에서 솟음 0.5/0.12/0.8
register("ds_newt", {
  ...X.pxNewt, speed: 110, sight: 220, atkMul: 0.95,
  damage(e, dmg) {
    return e.fz?.mem.hidden || e.fz?.mem.under ? dmg * 0.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const slide = function* (K) { for (let t = 0; t < 0.4; t += DT) (K.A.play("move"), (e.body.vx = -e.facing * 170), yield 0); e.facing = dirTo(K.A); };
    yield* duel(e, A, {
      keep: [40, 70], hide: !0, seen: "wind",
      moves: {
        bite: { w: (c) => (c.d < 70 && c.ay < 24 ? 2.6 : 0), cd: [1.2, 1.8], *run(K) { yield* K.strike({ tele: 0.28, fw: 22, fh: 12, dash: 260, mult: 1, knock: 0.7, fx: "slash", tint: 0xc8f0f0, recT: 0.05 }); yield* slide(K); } },
        slime: {
          w: (c) => (c.d < 80 ? 1.4 : 0), cd: [4, 5],
          *run(K) {
            K.A.face(), K.A.tele(0.36), K.A.play("wind");
            yield 0.36;
            const x = e.cx, gy = groundY(e, x);
            e.host.fx.burst("glow", x, gy - 4, 8, 0xa0e0a0);
            !e.dead && K.A.zone(x, gy, 40, 3, 0.04, { el: "poison", st: CHILL(0.4, 1.2), kind: "slime" });
            yield* slide(K);
          },
        },
        tail: { w: (c) => (c.d < 44 && c.ay < 24 ? 1.6 : 0), cd: [2, 3], run: (K) => K.strike({ tele: 0.34, fw: 30, fh: 14, back: -24, mult: 0.8, knock: 1.4, recT: 0.5 }) },
      },
      react: { close: "hopBack" }, closeD: 24,
      *low(K) {
        M.under = 1;
        K.A.play("dive"), K.A.sound("thud", 0.4);
        for (let t = 0; t < 0.8; t += DT) (e.sprite && (e.sprite.alpha = Math.max(0.15, 1 - t * 2)), K.A.walk(dirTo(K.A), e.speed * 1.5), Math.random() < 0.3 && e.host.fx.burst("dust", e.cx, e.body.y - 2, 1, 0x8a8a7a), yield 0);
        const x = K.A.p.cx, gy = groundY(e, x);
        K.A.tele(0.5, { bar: [x, 20] });
        for (let t = 0; t < 0.5; t += DT) (Math.random() < 0.5 && e.host.fx.burst("dust", x, gy - 2, 1, 0x8a8a7a), yield 0);
        e.body.x = x - e.body.w / 2, e.sprite && (e.sprite.alpha = 1), M.under = 0;
        K.A.once("atk"), K.A.sound("punch", 0.6), hop(e, 0, 0, 300);
        yield* window(e, () => [x - 16, gy - 34, 32, 34], () => e.hit(1.1, !1, "phys", void 0, 1));
        yield* land(e, K.A);
        yield 0.8;
      },
    });
  },
});

// ════ 호수 거머리 ════ 근접 — 붙으면 떼어내라
//   ★달라붙어 빨기: 덮쳐 붙으면 0.5초마다 피를 빨고 자기는 회복 (때리면 떨어짐) 0.3/0.12 · 몸 튕기기 0.36/0.12/0.5
//   피 뱉기 0.4/—/0.5 (출혈) · ★부풀기: 피를 많이 빨면 커져 느려지고 세짐 · 30%: 연속 덮치기 둘
register("ds_leech", {
  ...X.pxLeech, speed: 50, sight: 180, atkMul: 0.8,
  *brain(e, A) {
    const M = e.fz.mem;
    const latch = function* (K) {
      let hit = !1;
      yield* K.strike({ tele: 0.3, fw: 16, fh: 12, dash: 160, lift: 120, mult: 0.6, knock: 0, onHit: () => (hit = !0), recT: 0.05 });
      if (!hit || K.A.p.dead) return void (yield 0.5);
      used(e, "suck");
      K.A.play("suck"), K.A.sound("splat", 0.4);
      for (let t = 0, k = 0; t < 2.4 && !K.A.p.dead && (t < 0.1 || e.sinceHit > 0.06); t += DT) {
        const pb = K.A.p.body;
        e.body.x = K.A.p.cx - e.facing * 5 - e.body.w / 2, e.body.y = pb.y - 6, e.body.vx = 0, e.body.vy = 0;
        if (t > (k + 1) * 0.5) (k++, e.hit(0.28, !0, "poison", void 0, 0), (e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.08)), (M.fed = (M.fed ?? 0) + 1), e.host.fx.burst("glow", e.cx, e.cy, 4, 0xc83040));
        yield 0;
      }
      if (M.fed >= 3 && !M.big) (M.big = 1), (e.atkMul *= 1.3), (e.speed *= 0.8), e.sprite?.setScale?.((e.sprite.scaleX || 1) * 1.15), e.host.fx.burst("glow", e.cx, e.cy, 8, 0xc83040);
      hop(e, -e.facing, 120, 200);
      yield* land(e, K.A);
    };
    yield* duel(e, A, {
      keep: [0, 30], seen: "wind", idle: { speed: 14, range: 50 },
      moves: {
        latch: { w: (c) => (c.d < 40 && c.ay < 20 ? 2.4 : 0), cd: [2, 3], run: latch },
        whip: { w: (c) => (c.d < 34 && c.ay < 20 ? 1.6 : 0), cd: [1.6, 2.4], run: (K) => K.strike({ tele: 0.36, fw: 24, fh: 14, dash: 60, mult: 0.8, knock: 1, recT: 0.5 }) },
        spit: { w: (c) => (c.d > 50 && c.d < 180 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.toss({ tele: 0.4, sprite: "sl_glob", g: 420, mult: 0.45, st: { type: "bleed", chance: 1, dur: 2, power: 0.06 }, tint: 0xc83040, scale: 0.7, foes: !1, recT: 0.5 }) },
      },
      *low(K) {
        yield* K.pounce({ tele: 0.4, vy: 300, r: 20, mult: 0.8, recT: 0.1 });
        yield* latch(K);
      },
    });
  },
});

// ════ 빛 이끼 덩이 ════ 지원 — 먼저 베라
//   ★빛 메우기: 둘레 다친 동료를 고침 0.6 끊김 · 포자 터뜨리기 0.4/2.5초 독 웅덩이 · 빛 터뜨리기(눈부심) 0.5/0.1/0.6
//   ★뿌리 뻗기: 내 발밑으로 빛 뿌리 0.55/0.1 · 반응: 붙으면 포자 · 30%: 둘레 모두를 한 번 크게 고치고 0.3배로 굳음 2초 (한 번)
register("ds_moss", {
  ...X.pxGlowMoss, speed: 0, sight: 200, atkMul: 0.6, heavy: 1,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.hardT ?? 0) ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const hurt = (r = 160) => e.host.enemies.filter((q) => q !== e && !q.dead && Math.hypot(q.cx - e.cx, q.cy - e.cy) < r && q.hp < q.maxHp * 0.95);
    yield* duel(e, A, {
      keep: [0, 9999], seen: "wind",
      moves: {
        heal: {
          w: () => (hurt().length ? 3 : 0), cd: [4, 5], kind: "ranged",
          *run(K) {
            if (!(yield* K.channel({ tele: 0.6, anim: "wind", col: 0x60f0c0 }))) return;
            K.A.once("atk"), K.A.sound("buff", 0.5);
            e.host.fx.anim("ring", e.cx, e.cy, { scale: 3, tint: 0x60f0c0 });
            for (const q of hurt()) (q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.18)), e.host.fx.burst("glow", q.cx, q.cy, 8, 0x60f0c0);
            yield 0.5;
          },
        },
        spore: {
          w: (c) => (c.d < 60 ? 2 : 0), cd: [3, 4],
          *run(K) {
            K.A.tele(0.4);
            yield K.A.once("wind");
            K.A.once("atk"), e.host.fx.burst("glow", e.cx, e.cy, 12, 0x60f0c0);
            K.A.zone(e.cx, e.body.y, 60, 2.5, 0.1, { el: "poison", st: POIS(0.1, 2), kind: "slime" });
            yield 0.5;
          },
        },
        flash: {
          w: (c) => (c.d < 140 ? 1.4 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.tele(0.5), K.A.play("wind");
            yield 0.5;
            K.A.once("atk"), K.A.sound("magic", 0.5), e.host.fx.burst("glow", e.cx, e.cy, 20, 0xe0fff0);
            yield* window(e, () => [e.cx - 110, e.cy - 80, 220, 160], () => (K.A.blind(1.2), e.hit(0.3, !1, "light", void 0, 0.2)));
            yield 0.6;
          },
        },
        roots: { w: (c) => (c.d > 40 && c.d < 200 ? 1.8 : 0), cd: [2.6, 3.6], run: (K) => K.spike({ tele: 0.55, h: 26, w: 18, mult: 0.8, el: "poison", col: [0x0a2018, 0x206040, 0x40c080, 0xa0ffd0], tell: "glow", tellC: 0x60f0c0, recT: 0.5 }) },
      },
      react: { close: "spore" }, closeD: 40, reactCd: [4.5, 6],
      *low(K) {
        K.A.tele(0.6), K.A.play("wind");
        yield 0.6;
        K.A.once("atk"), K.A.sound("buff", 0.8);
        e.host.fx.anim("ring", e.cx, e.cy, { scale: 4, tint: 0x60f0c0 });
        for (const q of [e, ...allies(e, 200)]) (q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.25)), e.host.fx.burst("glow", q.cx, q.cy, 8, 0x60f0c0);
        M.hardT = e.host.time.now + 2000;
        yield 2;
      },
    });
  },
});

// ════ [정예] 전기 뱀장어 ════ 비행(물) 거구 — 감전 고리를 읽어라
//   ★전기 파동: 둘레 + 사방 번개 여덟 0.7/0.1/0.8 · 물기 돌진 0.4/—/0.8 · ★전기 고리: 몸을 말아 2초 둘레 감전(0.5배 피해) · 꼬리 지지기 0.4/0.12/0.6
//   번개 줄 0.5/—/0.6 (세 발 직선) · 휘감기: 스치며 감고 지나감 0.4/0.6/0.6
//   반응 2: 붙으면 고리 · 시전엔 번개 줄 · 자세(50%): ★몸이 밝게 차올라 파동이 두 번 · 30%: 파동 셋 → 2초 가라앉음
register("ds_eel", {
  ...X.pxEel, speed: 100, sight: 300, atkMul: 1.6, altCap: 60,
  damage(e, dmg) {
    return e.host.time.now < (e.fz?.mem.coilT ?? 0) ? dmg * 0.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem;
    const pulse = function* (K, tl = 0.7) {
      K.A.face(), e.body.vx = e.body.vy = 0;
      K.A.tele(tl);
      for (let t = 0; t < tl; t += DT) (K.A.play("wind"), Math.random() < 0.3 && e.host.fx.burst("spark", e.cx + (Math.random() - 0.5) * 40, e.cy + (Math.random() - 0.5) * 20, 1, 0xc8ffff), yield 0);
      for (let n = 0; n < (M.charged ? 2 : 1); n++) {
        K.A.play("shock"), K.A.sound("explosion", 0.4), K.A.shake(1.5);
        e.host.fx.anim("ring", e.cx, e.cy, { scale: 3.2, tint: 0x8af0ff });
        const off = n * Math.PI / 8;
        for (let k = 0; k < 8; k++) K.A.shoot({ sprite: "p_ebolt", speed: 210, life: 1.1, radius: 5 }, e.cx, e.cy, off + (k / 8) * Math.PI * 2, 0.5, { el: "lightning" });
        yield* window(e, () => [e.cx - 70, e.cy - 50, 140, 100], () => e.hit(1.3, !1, "lightning", STUN(0.4), 1));
        n === 0 && M.charged && (yield 0.45);
      }
      K.A.play("rec");
      yield 0.8;
    };
    yield* duel(e, A, {
      fly: !0, keep: [70, 110], alt: 16, seen: "wind", seenSound: "magic", idle: { rx: 60, ry: 6, speed: 30 },
      moves: {
        pulse: { w: (c) => (c.d < 200 ? 1.8 : 0), cd: [4, 5.5], run: (K) => pulse(K) },
        bite: { w: (c) => (c.d < 160 ? 2.2 : 0), cd: [2, 2.8], run: (K) => K.plunge({ tele: 0.4, v: 320, mult: 1.2, stuckT: 0.8 }) },
        coil: {
          w: (c) => (c.d < 80 ? 1 : 0), cd: [6, 8],
          *run(K) {
            K.A.tele(0.4), K.A.play("coil"), K.A.sound("magic", 0.5);
            yield 0.4;
            M.coilT = e.host.time.now + 2000;
            let z = 0;
            for (let t = 0; t < 2; t += DT) {
              e.body.vx *= 0.9, e.body.vy *= 0.9;
              Math.random() < 0.3 && e.host.fx.burst("spark", e.cx + (Math.random() - 0.5) * 50, e.cy + (Math.random() - 0.5) * 30, 1, 0xc8ffff);
              if ((z -= DT) <= 0 && e.playerInRect(e.cx - 34, e.cy - 26, 68, 52)) (e.hit(0.6, !1, "lightning", void 0, 1.2), (z = 0.6));
              yield 0;
            }
            yield 0.4;
          },
        },
        tail: { w: (c) => (c.d < 60 ? 1.6 : 0), cd: [2.2, 3], run: (K) => K.strike({ tele: 0.4, fw: 40, fh: 22, back: -30, mult: 1, el: "lightning", knock: 1.4, tint: 0x8af0ff, recT: 0.6 }) },
        bolts: { w: (c) => (c.d > 60 && c.d < 260 ? 1.4 : 0), cd: [3.5, 4.5], kind: "ranged", run: (K) => K.volley({ tele: 0.5, sprite: "p_ebolt", n: 3, gaps: [0.14], jitter: 0, speed: 280, mult: 0.45, el: "lightning", recT: 0.6 }) },
        wrap: { w: (c) => (c.d < 180 ? 1.2 : 0), cd: [3.5, 4.5], run: (K) => K.strafe({ tele: 0.4, v: 300, mult: 0.9, el: "lightning", st: STUN(0.25) }) },
      },
      react: { close: "coil", cast: "bolts" }, closeD: 40, reactCd: [3, 4],
      posture: { at: 0.5, *run(K) { M.charged = 1; K.A.play("shock"), K.A.sound("magic", 1); e.host.fx.burst("spark", e.cx, e.cy, 16, 0xc8ffff); yield 0.9; } },
      *low(K) {
        for (let k = 0; k < 3; k++) yield* pulse(K, k ? 0.5 : 0.7);
        K.A.play("hurt");
        for (let t = 0; t < 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = 40), yield 0);
      },
    });
  },
});

// ════ 바위 갑충 ════ 돌격 — 벽 앞에서 피하라
//   ★들이받기: 벽에 박히면 뒤집혀 버둥(1.6배 피해) 0.6/1.2/1.8 · 뿔 치켜들기 0.4/0.12/0.6 (띄움) · 몸 말아 구르기 0.5/0.8/0.8
//   ★돌 껍질: 평소 0.8배 · 반응: 등 뒤엔 뒷발 차기 · 30%: 들이받기 둘 연달아
register("ds_beetle", {
  ...X.pxRockBeetle, speed: 60, sight: 220, atkMul: 1.2, heavy: 0.6,
  damage(e, dmg) {
    return e.fz?.mem.dizzy ? dmg * 1.6 : dmg * 0.8;
  },
  *brain(e, A) {
    const ram = (K, o = {}) => K.rush({ tele: 0.6, v: 230, dur: 1.2, mult: 1.2, knock: 1.6, fw: 24, fh: 16, stunAnim: "flip", stunT: 1.8, recT: 0.6, ...o });
    yield* duel(e, A, {
      keep: [50, 90], seen: "wind", idle: { speed: 16, range: 60 },
      moves: {
        ram: { w: (c) => (c.d < 220 && c.ay < 30 ? 2.4 : 0), cd: [2.4, 3.2], run: (K) => ram(K) },
        horn: { w: (c) => (c.d < 44 && c.ay < 24 ? 2 : 0), cd: [1.6, 2.4], run: (K) => K.strike({ tele: 0.4, fw: 26, fh: 22, dash: 80, mult: 1, knock: 0.6, up: 360, fx: "heavy", tint: 0xd8d0c0, recT: 0.6 }) },
        roll: { w: (c) => (c.d < 180 && c.ay < 30 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.5, wind: "flip", v: 260, dur: 0.8, mult: 0.9, knock: 1.2, run: "flip", runFps: 18, recT: 0.8 }) },
        kick: { w: () => 0, cd: [1.6, 2.4], run: (K) => K.strike({ tele: 0.34, fw: 26, fh: 14, back: -22, mult: 0.8, knock: 1.6, recT: 0.4 }) },
      },
      react: { behind: "kick" },
      *low(K) {
        yield* ram(K, { recT: 0.1 });
        yield* ram(K, { tele: 0.45 });
      },
    });
  },
});

// ════ 메아리 정령 ════ 원거리(비행) — 고리 사이로 들어가라
//   ★세 겹 소리 고리: 고리에 걸리면 휘청 0.5/0.22씩/0.6 (고리 사이 빈칸) · 자리 옮기기(사라졌다 다른 쪽) · 소리 화살 둘 0.4/—/0.5
//   ★되울림: 내가 쓴 공격을 들으면 0.6초 뒤 그 자리에 작은 고리 · 반응: 붙으면 자리 옮김 · 30%: 고리가 다섯 겹
register("ds_echo", {
  ...X.pxEcho, speed: 60, sight: 260, atkMul: 0.8, altCap: 110,
  *brain(e, A) {
    const M = e.fz.mem;
    const rings = function* (K, n = 3) {
      K.A.face(), K.A.tele(0.5);
      yield K.A.once("wind");
      K.A.once("atk"), K.A.sound("magic", 0.5);
      for (let k = 0; k < n; k++) {
        const r = 40 + k * 32, cx = e.cx, cy = e.cy;
        e.host.fx.anim("ring", cx, cy, { scale: r / 22, tint: 0xa0d8ff });
        const p = K.A.p, d = Math.hypot(p.cx - cx, p.cy - cy);
        d < r && d > r - 24 && !(p.iframes > 0) && e.hit(0.45, !1, "wind", STUN(0.35), 0.5);
        yield 0.22;
      }
      K.A.play("rec");
      yield 0.6;
    };
    const blink = function* (K) {
      e.host.fx.burst("glow", e.cx, e.cy, 10, 0xa0d8ff);
      e.body.x = K.A.p.cx + (e.cx < K.A.p.cx ? 1 : -1) * (100 + Math.random() * 40) - e.body.w / 2;
      e.body.y = K.A.p.body.y - 50;
      e.host.fx.burst("glow", e.cx, e.cy, 10, 0xa0d8ff), K.A.sound("magic", 0.3);
      yield 0.4;
    };
    yield* duel(e, A, {
      fly: !0, keep: [90, 130], alt: 40, seen: "wind", idle: { rx: 30, speed: 20 },
      moves: {
        rings: { w: (c) => (c.d < 160 ? 2.2 : 0), cd: [3, 4], run: (K) => rings(K, M.five ? 5 : 3) },
        blink: { w: () => 0.8, cd: [4, 6], kind: "ranged", run: blink },
        arrows: { w: (c) => (c.d < 260 ? 1.8 : 0), cd: [2.4, 3.2], kind: "ranged", run: (K) => K.volley({ tele: 0.4, sprite: "p_wave", n: 2, gaps: [0.25], speed: 240, mult: 0.45, el: "wind", recT: 0.5 }) },
        reecho: {
          w: (c) => (c.pAtk ? 2 : 0), cd: [3, 4], kind: "ranged",
          *run(K) {
            const p = K.A.p, x = p.cx, y = p.cy;
            K.A.tele(0.6), K.A.play("wind");
            e.host.fx.anim("ring", x, y, { scale: 0.6, tint: 0xa0d8ff });
            yield 0.6;
            K.A.once("atk"), K.A.sound("magic", 0.3), e.host.fx.anim("ring", x, y, { scale: 1.6, tint: 0xa0d8ff });
            yield* window(e, () => [x - 30, y - 30, 60, 60], () => e.hit(0.5, !1, "wind", STUN(0.3), 0.4));
            yield 0.4;
          },
        },
      },
      react: { close: "blink" }, closeD: 40,
      *low(K) {
        M.five = 1;
        yield* rings(K, 5);
      },
    });
  },
});

// ════ 굴뚝 지네 ════ 사냥꾼 — 빠름을 읽어라
//   독니 물기 0.25→0.3/0.12/— 뒤 물러남 (독) · ★몸 감기: 돌며 휘감아 잠깐 묶음 0.45/0.12/0.8 · ★벽 타기 덮치기: 벽/턱에 붙었다 내리 덮침 0.4/착지/0.6
//   다리 할퀴기 연타 0.3/0.1×3/0.5 · 반응: 붙으면 물러나기 · 30%: 독 뿜기(앞 웅덩이) 후 빨라짐
register("ds_centipede", {
  ...X.pxCentipede, speed: 150, sight: 240, atkMul: 0.9,
  *brain(e, A) {
    const back = function* (K) { for (let t = 0; t < 0.35; t += DT) (K.A.play("move"), K.A.walk(-e.facing, e.speed), yield 0); e.facing = dirTo(K.A); };
    yield* duel(e, A, {
      keep: [30, 60], seen: "wind", idle: { speed: 40, range: 80 },
      moves: {
        bite: { w: (c) => (c.d < 60 && c.ay < 18 ? 2.6 : 0), cd: [1.2, 1.8], *run(K) { yield* K.strike({ tele: 0.3, fw: 20, fh: 12, dash: 220, mult: 0.9, st: POIS(0.14, 3), knock: 0.5, fx: "slash", tint: 0xffd080, recT: 0.05 }); yield* back(K); } },
        coil: { w: (c) => (c.d < 40 && c.ay < 20 ? 1.4 : 0), cd: [4, 5], run: (K) => K.strike({ tele: 0.45, fw: 34, fh: 20, back: -14, mult: 0.7, st: STUN(0.5), knock: 0, recT: 0.8 }) },
        pounce: { w: (c) => (c.d > 60 && c.d < 180 ? 1.6 : 0), cd: [3, 4], run: (K) => K.pounce({ tele: 0.4, vy: 420, r: 22, mult: 1, st: POIS(0.1, 2), recT: 0.6 }) },
        claws: {
          w: (c) => (c.d < 40 && c.ay < 18 ? 1.6 : 0), cd: [2.4, 3.2],
          *run(K) { for (let k = 0; k < 3; k++) yield* K.strike({ tele: k ? 0.1 : 0.3, fw: 22, fh: 14, dash: 60, mult: 0.45, knock: 0.2, fx: "slash", tint: 0xffd080, recT: k < 2 ? 0.02 : 0.5 }); },
        },
      },
      react: { close: "hopBack" }, closeD: 20,
      *low(K) {
        K.A.face(), K.A.tele(0.5), K.A.play("wind");
        yield 0.5;
        K.A.once("atk"), K.A.sound("splat", 0.6);
        const x = e.cx + e.facing * 50, gy = groundY(e, x);
        e.host.fx.burst("glow", x, gy - 4, 10, 0xb0e040);
        K.A.zone(x, gy, 50, 3, 0.1, { el: "poison", st: POIS(0.12, 2), kind: "slime" });
        yield* window(e, () => [x - 50, gy - 20, 100, 20], () => e.hit(0.5, !1, "poison", POIS(0.12, 2), 0.2));
        e.speed *= 1.2;
        yield 0.6;
      },
    });
  },
});

// ════ [정예] 협곡 바실리스크 ════ 버티기 거구 — 눈을 피하라 (등 뒤로 · 굴러서)
//   ★굳히는 눈빛: 0.8 예고 뒤 앞에 선 자는 1.1초 굳음 (등 뒤 · 구르기는 안전) · 꼬리 휘두르기(양옆) 0.45/0.12/0.6 · 독 이빨 0.45/0.12/0.6
//   돌진 물기 0.5/—/0.8 · 독 숨 0.55/1.0/0.8 (앞 부채꼴) · ★돌가루 껍질 떨구기: 주위에 돌 조각 넷이 튐 0.5
//   반응 2: 등 뒤엔 꼬리 · 3타 연속이면 꼬리 · 자세(50%): ★눈이 둘로 빛나 눈빛이 앞뒤 둘 다 · 30%: 눈빛 → 바로 독 이빨 → 2초 눈을 감음
register("ds_basilisk", {
  ...X.pxBasilisk, speed: 50, sight: 300, atkMul: 1.6, heavy: 0.8,
  *brain(e, A) {
    const M = e.fz.mem;
    const gaze = function* (K, tl = 0.8) {
      K.A.face(), K.A.stop(1);
      K.A.tele(tl), K.A.play("gaze"), K.A.sound("magic", 0.5);
      for (let t = 0; t < tl; t += DT) (Math.random() < 0.3 && e.host.fx.burst("glow", e.cx + e.facing * 24, e.body.y - 34, 1, 0xfff8d0), yield 0);
      const dirs = M.both ? [1, -1] : [e.facing];
      for (const d of dirs) e.host.fx.anim("ring", e.cx + d * 50, e.body.y - 20, { scale: 1.6, tint: 0xfff8d0 });
      yield* window(e, () => {
        const p = K.A.p, d = Math.sign(p.cx - e.cx);
        return dirs.includes(d) ? [Math.min(e.cx, e.cx + d * 240), e.body.y - 70, 240, 80] : [-9e9, -9e9, 1, 1];
      }, () => (e.host.fx.burst("glow", K.A.p.cx, K.A.p.cy, 14, 0xfff8d0), e.hit(0.5, !1, "earth", STUN(1.1), 0)));
      K.A.play("rec");
      yield 0.6;
    };
    const fang = (K, o = {}) => K.strike({ tele: 0.45, fw: 30, fh: 18, dash: 200, mult: 1.3, st: POIS(0.2, 4), knock: 1, fx: "heavy", tint: 0xc8ff90, recT: 0.6, ...o });
    const tail = (K) => K.strike({ tele: 0.45, wind: "wind", atk: "tail", fw: 75, fh: 26, back: -75, mult: 1.2, knock: 1.8, recT: 0.6 });
    yield* duel(e, A, {
      keep: [0, 54], seen: "gaze", seenSound: "bossRoar", idle: { speed: 16, range: 50 },
      moves: {
        gaze: { w: (c) => (c.d < 240 && c.ay < 70 ? 1.8 : 0), cd: [5, 6.5], kind: "ranged", run: (K) => gaze(K) },
        tail: { w: (c) => (c.d < 70 ? 1.6 : 0), cd: [2.5, 3.5], run: tail },
        fang: { w: (c) => (c.d < 70 && c.ay < 28 ? 2.2 : 0), cd: [1.8, 2.6], run: (K) => fang(K) },
        lunge: { w: (c) => (c.d > 70 && c.d < 200 && c.ay < 28 ? 1.4 : 0), cd: [3.5, 4.5], run: (K) => K.rush({ tele: 0.5, v: 300, dur: 0.6, mult: 1.2, knock: 1.4, fw: 30, fh: 18, recT: 0.8 }) },
        breath: {
          w: (c) => (c.d < 140 && c.ay < 40 ? 1.2 : 0), cd: [5, 6.5],
          *run(K) {
            K.A.face(), K.A.stop(1), K.A.tele(0.55);
            yield K.A.once("wind");
            K.A.play("gaze"), K.A.sound("splat", 0.6);
            let z = 0;
            for (let t = 0; t < 1; t += DT) {
              Math.random() < 0.6 && e.host.fx.burst("glow", e.cx + e.facing * (30 + Math.random() * 90), e.body.y - 20 + (Math.random() - 0.5) * 30, 1, 0xb0e040);
              if ((z -= DT) <= 0 && e.playerInRect(e.facing > 0 ? e.cx + 20 : e.cx - 130, e.body.y - 50, 110, 50)) (e.hit(0.35, !1, "poison", POIS(0.12, 2), 0.2), (z = 0.4));
              yield 0;
            }
            K.A.play("rec");
            yield 0.8;
          },
        },
        shed: { w: (c) => (c.d < 100 ? 1 : 0), cd: [5, 7], run: (K) => K.area({ tele: 0.5, r: 30, h: 40, mult: 0.6, recT: 0.6, tint: 0xd8d0c0, dust: 0xa8a090, after: function* (hit, x, y) { for (const a of [-2.7, -2.0, -1.1, -0.4]) K.A.shoot({ sprite: "p_rock", speed: 220, gravity: 520, life: 1.2, radius: 4 }, x, y - 24, a, 0.4, { opts: { scale: 0.7 } }); } }) },
      },
      react: { behind: "tail", spam: "tail" }, reactCd: [2.6, 3.4],
      posture: { at: 0.5, *run(K) { M.both = 1; K.A.play("gaze"), K.A.sound("bossRoar", 0.5); e.host.fx.burst("glow", e.cx, e.body.y - 34, 16, 0xfff8d0); yield 0.9; } },
      *low(K) {
        yield* gaze(K, 0.7);
        yield* fang(K, { tele: 0.32, recT: 0.1 });
        K.A.play("rec");
        yield 2;
      },
    });
  },
});
