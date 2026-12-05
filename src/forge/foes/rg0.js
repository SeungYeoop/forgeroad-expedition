// 그래스메어 몬스터 행동 (그림은 mg0.js). 정통 RPG 들판의 적 — 세기가 천차만별:
//   슬라임(아주 약함) · 맨드레이크(약함, 비명으로 굳게 함) · 고블린(약함, 빠름) · 말벌(보통, 독) · 늑대(보통, 무리)
//   · 멧돼지(강함, 돌진) · [정예] 오우거(매우 강함) · [정예] 켄타우로스(매우 강함, 원거리)
import { register } from "./core.js";
import { pxSlime, pxSlimeMini } from "./pg0.js";
import { slimeFx, splash, puddle, groundBelow } from "./slimefx.js";
import { pxGoblin } from "./pgob.js";
import { read, choose, armor, delay, ready, cool, turn, free, used, dirTo, menace, flankSide, callPack, hitFoes, live, groundY } from "./bkit.js";
import { pxWolf, pxBoar, pxWasp, pxMandrake } from "./pgm2.js";
import { pxOgre, pxCentaur } from "./pgl.js";

const DT = 1 / 60;
const POIS = (p = 0.15, d = 3) => ({ type: "poison", chance: 1, dur: d, power: p });
const SLIME = 0x7ae060;
// 땅 위에서 통 튀어 오르기 (방향, 가로 속도, 세로 속도)
const hop = (e, dir, vx, vy) => ((e.body.vy = -vy), (e.body.vx = dir * vx), (e.facing = dir));
const near = (e, A, w, h) => Math.abs(A.dx) < w && Math.abs(A.dy) < h;

// ════ 풀잎 슬라임 ════ 무게와 거리 (품질 계획 ③ 4-3, 2026-12-04)
//   깔아뭉개기: 납작 웅크렸다 높이 솟아 내 머리 위로 — 땅에 진 그림자 크기로 떨어질 자리를 읽는다 (0.45 / 0.15 / 0.8)
//   통통 세 번: 좌우로 기우뚱하다 세 번 튀어 덮침, 세 번째만 높고 넓다 (0.35 / 0.1×3 / 0.9)
//   점액 뱉기: 볼이 부풂 → 덩이가 떨어진 땅은 3초 미끌 (0.5 / — / 0.6)
//   삼키기: 입이 크게 벌어짐 → 맞으면 0.8초 갇힘(때리면 빨리 나옴) → 뱉어냄 (0.6 / 0.2 / 1.3)
//   반응: 크게 맞으면 옆으로 흘러내려 비킴 · 체력 30%: 둘로 갈라짐 (작은 것은 빠르고 약함)
//   꼬마: 덮치기 · 통통 세 번(작게) · 흘러내림
function slimeBrain(mini) {
  const S = mini ? 0.62 : 1;
  return function* (e, A) {
    const M = e.fz.mem, host = e.host;
    e.opts?.summoned && (M.seen = 1); // 갈라져 나온 것은 바로 덤빈다
    // 한 번 뛰기 (o.atk: 덮치기 자세 · o.skip: 웅크림 생략 · o.during: 공중에서 매 프레임 · o.land: 착지 순간)
    function* jump(dir, vx, vy, o = {}) {
      A.face(dir);
      if (!o.skip) {
        A.stop(1);
        yield A.once("crouch", 26);
      }
      if (!A.ground) return;
      hop(e, dir, vx, vy);
      A.play(o.atk ? "atk" : "air");
      splash(host, e.cx, e.body.y, Math.round(2 + 2 * S));
      A.sound("jump", 0.25 * S);
      yield 0.06;
      for (let t = 0; !A.ground && t < 2.5; t += DT) {
        o.during && o.during();
        yield 0;
      }
      A.once("land");
      splash(host, e.cx, e.body.y, Math.round(3 + 4 * S), { dust: Math.round(2 + 3 * S) });
      A.sound("splat", 0.35 * S);
      o.land && o.land();
      A.stop(0.85);
      yield o.wait ?? 0.14;
    }
    // 땅 그림자 (높이 뛸 때만): 높이가 낮아질수록 커지고 짙어진다 — 떨어질 자리
    const shadow = () => {
      const g = host.add.ellipse(e.cx, e.body.y, 10, 4, 0x08100a, 0.25).setDepth((e.sprite?.depth ?? 10) - 0.2);
      e.fz.temp.push(g);
      let gy = groundBelow(host, e.cx, e.body.y, 260) ?? e.body.y;
      return {
        step() {
          gy = groundBelow(host, e.cx, e.body.y - 4, 260) ?? gy;
          const h = Math.max(0, gy - e.body.y), k = Math.max(0, 1 - h / 170);
          g.setPosition(e.cx, gy - 1).setSize(14 + 30 * k * S, 3 + 4 * k).setAlpha(0.15 + 0.35 * k);
        },
        done: () => g.destroy(),
      };
    };
    const landHit = (R, mult, knock) => e.playerInRect(e.cx - R, e.body.y - 16, R * 2, 16) && (e.hit(mult, !0, void 0, void 0, knock), !0);
    // ── 깔아뭉개기 ──
    function* slam() {
      used(e, "slam");
      A.face(), A.stop(1);
      A.tele(0.45);
      armor(e, 0.6);
      yield A.once("flat");
      if (!A.ground) return;
      const p = A.p, tx = p.cx + (p.body.vx ?? 0) * 0.25, vy = 470, T = (2 * vy) / 1500;
      const vx = Math.min(300, Math.abs(tx - e.cx) / T);
      hop(e, Math.sign(tx - e.cx) || e.facing, vx, vy);
      A.play("air");
      A.sound("jump", 0.4);
      splash(host, e.cx, e.body.y, 5);
      const sh = shadow();
      yield 0.06;
      for (let t = 0; !A.ground && t < 2.2; t += DT) (sh.step(), A.play(e.body.vy > 0 ? "atk" : "air"), yield 0);
      sh.done();
      A.once("land", 10);
      splash(host, e.cx, e.body.y, 14, { ring: 1.6, dust: 8, glow: 4 });
      A.shake(2.2), A.sound("thud", 0.55);
      puddle(host, e.cx, e.body.y, { scale: 1, dur: 1.8 });
      let hit = !1;
      for (let t = 0; t < 0.15; t += DT) (!hit && (hit = landHit(32, 1.3, 1.2)), yield 0);
      A.stop(1);
      yield 0.8; // 납작하게 퍼져 숨 고르기 (빈틈)
      cool(e, "slam", 2.4, 3.4);
    }
    // ── 통통 세 번 ──
    function* bounce3() {
      used(e, "bounce3");
      A.face(), A.stop(1);
      A.tele(0.35);
      armor(e, 1.4);
      yield A.once("tilt");
      for (let k = 0; k < 3; k++) {
        const big = k === 2, dir = Math.sign(A.dx) || e.facing;
        let hit = !1;
        yield* jump(dir, (big ? 190 : 150) * S + Math.min(60, Math.abs(A.dx) * 0.3), (big ? 360 : 200) * (mini ? 0.85 : 1), {
          skip: 1, atk: big, wait: 0.02,
          land: () => {
            big && (A.shake(1.4 * S), splash(host, e.cx, e.body.y, 10, { ring: 1.2 * S, dust: 5 }));
          },
        });
        for (let t = 0; t < 0.1; t += DT) (!hit && (hit = landHit((big ? 30 : 20) * S, big ? 1 : 0.55, big ? 1 : 0.5)), yield 0);
        k < 2 && (yield 0.08);
      }
      A.stop(1);
      yield A.once("rec", 6) * 1.35; // 0.9초 빈틈
      cool(e, "bounce3", 1.4, 2.2);
    }
    // ── 점액 뱉기 ──
    function* spit() {
      used(e, "spit");
      A.face(), A.stop(1);
      A.tele(0.5);
      armor(e, 0.55);
      A.once("spit", 10);
      A.sound("blub", 0.35);
      yield 0.5;
      const p = A.p, ox = e.cx + e.facing * 15, oy = e.body.y - 12;
      const tx = p.cx + (p.body.vx ?? 0) * 0.35, g = 520, T = Math.max(0.45, Math.min(0.85, Math.abs(tx - ox) / 220));
      const vx = (tx - ox) / T, vy = (p.body.y - 6 - oy - 0.5 * g * T * T) / T;
      splash(host, ox, oy, 2);
      A.shoot({ sprite: "sl_glob", speed: 0, gravity: g, life: 3, radius: 5, trail: 0x8ee048 }, ox, oy, Math.atan2(vy, vx), 0.6, {
        el: "poison",
        opts: {
          vx, vy,
          onDone: (pr) => {
            const gy = groundBelow(host, pr.x, pr.y, 48);
            splash(host, pr.x, gy ?? pr.y, 8, { glow: 3 });
            A.sound("splat", 0.4);
            if (gy == null || e.dead) return;
            // 미끌 웅덩이 3초 (피해 없음, 밟으면 얼음처럼 미끄러진다)
            puddle(host, pr.x, gy, { scale: 1.2, dur: 3 });
            A.zone(pr.x, gy, 40, 3, 0, { el: "poison", kind: "slick" });
          },
        },
      });
      yield 0.6;
      cool(e, "spit", 2.6, 3.8);
    }
    // ── 삼키기 ──
    function* gulp() {
      used(e, "gulp");
      A.face(), A.stop(1);
      A.tele(0.6);
      armor(e, 0.85);
      yield A.once("gape");
      A.once("lunge");
      armor(e, 0.3);
      e.body.vx = e.facing * 230;
      A.sound("blub", 0.5);
      let got = !1;
      for (let t = 0; t < 0.2 && !got; t += DT) (got = e.playerInRect(e.facing > 0 ? e.cx : e.cx - 34, e.body.y - 26, 34, 26) && !A.p.iframes), yield 0;
      A.stop(1);
      if (got) {
        // 갇힘: 0.8초 (공격 키를 누를 때마다 0.15초 빨리 나옴). 들어갈 때 한 번 아프고 독이 오른다
        const p = A.p, inp = host.inp;
        e.hit(0.8, !0, "poison", POIS(0.1, 2), 0);
        A.play("gulp");
        A.sound("splat", 0.6);
        let left = 0.8, was = !0;
        while (left > 0 && !e.dead && !p.dead) {
          const pr = !!(inp?.attack || inp?.attackHeld);
          pr && !was && (left -= 0.15, splash(host, e.cx, e.body.y - 10, 2));
          was = pr;
          p.body.x = e.cx, p.body.y = e.body.y - 1, p.body.vx = p.body.vy = 0;
          p.stunT = Math.max(p.stunT, DT * 2);
          p.sprite?.setAlpha(0.45);
          left -= DT;
          yield 0;
        }
        p.sprite?.setAlpha(1);
        p.stunT = 0;
        A.once("spitout");
        splash(host, e.cx + e.facing * 10, e.body.y - 10, 10, { glow: 3 });
        A.sound("splat", 0.7);
        p.body.vx = e.facing * 280, p.body.vy = -230;
        yield 0.3;
      }
      yield 1.3 * (got ? 0.8 : 1); // 입을 다물며 숨 고르기 (빗나가면 더 오래)
      cool(e, "gulp", 2.8, 4);
    }
    // ── 반응: 크게 맞으면 옆으로 흘러내림 ──
    function* flow() {
      M.slide = 0;
      used(e, "flow");
      const dir = -Math.sign(A.dx) || 1;
      A.once("flow");
      armor(e, 0.3);
      for (let t = 0; t < 0.28; t += DT) (e.body.vx = dir * 240 * (mini ? 1.15 : 1), A.ground && Math.random() < 0.4 && splash(host, e.cx, e.body.y, 1), yield 0);
      A.stop(1);
      A.face();
      M.slid = 1; // 흘러내려 벌어진 거리 → 다음 수는 뱉기를 좋아한다
      yield 0.15;
      cool(e, "flow", 2.4, 3.4);
    }
    // ── 체력 30%: 둘로 갈라짐 ──
    function* split() {
      M.split = 1;
      used(e, "split");
      A.stop(1), A.face();
      armor(e, 0.7);
      A.sound("blub", 0.6);
      yield A.once("split");
      const hp = e.hp, x = e.cx, y = e.body.y;
      splash(host, x, y - 8, 16, { ring: 1.6, dust: 6, glow: 8 });
      for (const d of [-1, 1]) {
        const z = host.spawnEnemy("gm_slime_mini", x + d * 10, y - 4, { summoned: !0, noGold: !0, camp: e.opts?.camp, layer: e.opts?.layer });
        z && ((z.aggro = !0), (z.maxHp = z.hp = Math.max(3, Math.round(hp * 0.6))), (z.body.vx = d * 140), (z.body.vy = -220));
      }
      e.hp = 0;
      e.die();
    }
    cool(e, "slam", 0.6, 1.2), cool(e, "bounce3", 0.2, 0.6), cool(e, "spit", 0.4, 1), cool(e, "gulp", 1.5, 2.5);
    for (;;) {
      // ── 평소: 숨쉬며 가끔 어슬렁 한 번 ──
      if (!e.aggro) {
        A.play("idle");
        A.stop(0.15);
        if (A.ground && Math.random() < 0.005) yield* jump(Math.random() < 0.5 ? -1 : 1, 35, 150, { wait: 0.3 });
        yield 0;
        continue;
      }
      // ── 처음 알아챔: 눈을 부릅뜨고 제자리에서 움찔 뛴다 ──
      if (!M.seen) {
        M.seen = 1;
        A.face(), A.stop(1);
        A.once("alert");
        yield 0.08;
        A.ground && hop(e, e.facing, 0, 150 * (mini ? 0.9 : 1));
        A.sound("blub", 0.3);
        yield 0.06;
        for (let t = 0; !A.ground && t < 1.5; t += DT) yield 0;
        splash(host, e.cx, e.body.y, 3);
        yield 0.28;
        continue;
      }
      if (!A.ground) {
        A.play("air");
        yield 0;
        continue;
      }
      if (M.slide && ready(e, "flow")) {
        yield* flow();
        continue;
      }
      M.slide = 0;
      const c = read(e, A);
      if (!mini && !M.split && c.hp < 0.3) return yield* split();
      const close = c.ay < 40;
      const pick = choose(e, {
        slam: !mini && close && c.d < 170 && ready(e, "slam") ? 2.6 + (c.pBack ? 1 : 0) + (c.d < 40 ? 1 : 0) : 0,
        bounce3: close && c.d < (mini ? 110 : 150) && ready(e, "bounce3") ? (c.d < 40 && !mini ? 1 : 1.6) : 0,
        spit: !mini && c.d > 60 && c.d < 240 && c.ay < 90 && ready(e, "spit") ? 2 + (c.d > 140 || M.slid ? 2.5 : 0) : 0,
        gulp: !mini && close && c.d < 62 && ready(e, "gulp") ? 2.4 + (c.pStun || c.pCast || c.pAtk ? 2 : 0) : 0,
        pounce: mini && close && c.d < 60 && ready(e, "pounce") ? 3 : 0,
      });
      const kind = pick === "spit" ? "ranged" : "melee";
      if (pick && !turn(e, kind)) {
        // 차례가 아니다: 거리를 두고 제자리에서 출렁이며 노려본다 (가끔 작게 뛰어 자리를 고친다)
        const d = Math.abs(A.dx);
        if (d < 70 || d > 160) yield* jump(d < 70 ? -dirTo(A) : dirTo(A), 70 * S, 120, { wait: 0.3 });
        else (A.play("idle"), A.stop(), A.face(), yield 0.25);
        continue;
      }
      pick && pick !== "flow" && (M.slid = 0);
      if (pick === "slam") yield* slam();
      else if (pick === "bounce3") yield* bounce3();
      else if (pick === "spit") yield* spit();
      else if (pick === "gulp") yield* gulp();
      else if (pick === "pounce") {
        used(e, "pounce");
        A.face(), A.stop(1);
        A.tele(0.32);
        yield A.once("wind", 12);
        let hit = !1;
        yield* jump(e.facing, 190, 210, { atk: 1, skip: 1, wait: 0.05, during: () => !hit && (hit = A.melee(16, 14, 1, { knock: 0.7 })) });
        yield A.once("rec", 10) * 1.2;
        cool(e, "pounce", 1, 1.6);
      } else {
        // 쫓아가기: 크고 작은 뜀을 섞어서
        const big = Math.random() < 0.22, r = 0.85 + Math.random() * 0.3, d = Math.abs(A.dx);
        if (d < 46) (A.play("idle"), A.stop(), A.face(), yield 0.15);
        else yield* jump(dirTo(A), e.speed * r * (big ? 1.25 : 1), (mini ? 185 : 220) * r * (big ? 1.3 : 1), { wait: 0.08 + Math.random() * 0.18 });
      }
      free(e);
    }
  };
}
const slimeArt = (spec) => ({
  ...spec,
  // 공중에 있을 때 방울이 뚝뚝
  tick(e, A, dt) {
    !e.body.onGround && Math.random() < dt * 7 && slimeFx(e.host).burst("sl_fine", e.cx + (Math.random() - 0.5) * 14 * (spec.fw / 64), e.body.y - 2, 1, 0xffffff);
  },
  // 맞으면 젤리가 튄다
  damage(e, dmg, C) {
    splash(e.host, e.cx, e.body.y - spec.h * 0.6, spec.fw > 50 ? 6 : 4);
    e.fA?.sound("splat", 0.3);
    // 크게 맞음(최대 체력 16% 이상 · 강타) → 다음 수로 옆으로 흘러내린다
    e.fz && (dmg >= e.maxHp * 0.16 || C?.heavy) && (e.fz.mem.slide = 1);
    return dmg;
  },
});
register("gm_slime", {
  atkMul: 0.7,
  ...slimeArt(pxSlime), speed: 70, sight: 200,
  brain: slimeBrain(!1),
  die(e, A) {
    const host = e.host, x = e.cx, y = e.body.y;
    splash(host, x, y - 8, 16, { ring: 1.6, dust: 6, glow: 8 });
    puddle(host, x, y, { scale: 1.2, dur: 5 });
    A.sound("splat", 0.6);
    // 30%에서 이미 갈라졌으면(split) 다시 갈라지지 않는다 — 한 방에 죽었을 때만 여기서
    if (e.opts.summoned || e.fz?.mem.split) return;
    for (const d of [-1, 1]) {
      const z = host.spawnEnemy("gm_slime_mini", x + d * 10, y - 4, { summoned: !0, noGold: !0 });
      z && ((z.aggro = !0), (z.body.vx = d * 120), (z.body.vy = -200));
    }
  },
});
register("gm_slime_mini", {
  atkMul: 0.5, ...slimeArt(pxSlimeMini), speed: 85, sight: 220,
  brain: slimeBrain(!0),
  die(e, A) {
    splash(e.host, e.cx, e.body.y - 5, 9, { ring: 0.9, glow: 4 });
    puddle(e.host, e.cx, e.body.y, { scale: 0.6, dur: 3.5 });
    A.sound("splat", 0.4);
  },
});

// ════ 고블린 정찰병 ════ 약하지만 영악한 들판 고블린. 1:1 결투의 기준 몬스터 (2026-11-29 개편)
//   읽는 것: 거리 · 내가 휘두르는지 · 방금 굴렀는지 · 등을 보였는지 · 같은 공격만 되풀이하는지 · 자기 체력
//   수: 단검 1~3연타(3타 = 낮게 크게 휘두르기, 끝나면 큰 빈틈) · 뛰어들기 찌르기(웅크려 칼을 머리 위로 → 착지하면 칼이 땅에 박혀 빈틈)
//       · 돌 던지기 · 웅크려 간 보기 · 하는 척하고 빠지기 · 내가 휘두르면 뒤로 깡충(같은 공격을 되풀이하면 깡충 뒤 반격)
//   체력 30%: 흙 뿌려 눈 가리고 달아났다 돌아오거나, 이성을 잃고 몰아치다 지쳐 헐떡인다(큰 빈틈)
//   버팀이 무너지면 비틀거림 · 강타엔 엉덩방아 (엔진 glue.foeBreak)
const DUST = 0xc8c0a0;
register("gm_goblin", {
  atkMul: 0.9,
  hpMul: 2.2,
  ...pxGoblin, speed: 105, sight: 240,
  *brain(e, A) {
    const M = e.fz.mem;
    const puff = (n = 2) => A.burst("dust", -5, -1, n, DUST);
    function* land() {
      yield 0.06;
      for (let t = 0; !A.ground && t < 2; t += DT) yield 0;
      puff(3);
      A.sound("land", 0.3);
    }
    // 한 번 베기: 동작 재생 + 앞으로 내딛기 + 판정 (휘두르는 동안 버팀)
    function* strike(anim, fps, dash, fw, fh, mult, knock, fx) {
      A.once(anim, fps);
      armor(e, 0.26);
      e.body.vx = e.facing * dash;
      puff(3);
      A.sound("swing", 0.6);
      let hit = !1;
      for (let t = 0; t < 0.18; t += DT) {
        !hit && A.melee(fw, fh, mult, { knock }) && ((hit = !0), A.burst("spark", 15, -12, 6, 0xfff0c0));
        yield 0;
      }
      fx === "slash" ? A.fxSlash(12, -12, 0.55, 0xf0f0e0) : A.fxHeavy(12, -11, 0.5, 0xf0f0e0);
      A.stop(0.6);
      return hit;
    }
    // ── 단검 연타 (n = 1~3). fast = 발악 ──
    function* combo(c, n, fast) {
      const F = fast ? 1.35 : 1;
      A.face(), A.stop(1);
      A.tele(fast ? 0.2 : 0.3);
      A.sound("gobGrunt", 0.35);
      yield A.once("wind", 14 * F);
      // 한 박자 끌기: 방금 구른 사람·미리 피하는 사람을 잡는다
      if (!fast && (c.pDash || A.chance(0.2))) yield* delay(e, A, "wind", 0.24);
      yield* strike("atk", 20 * F, 260, 22, 18, 0.62, 0.8, "slash");
      if (n >= 2) {
        A.face();
        yield A.once("wind2", 16 * F);
        yield* strike("atk2", 20 * F, 150, 26, 24, 0.62, 1.1, "heavy");
      }
      if (n >= 3) {
        A.face();
        fast || A.sound("bigTell", 0.45);
        yield A.once("wind3", 12 * F);
        yield* strike("atk3", 18 * F, 210, 30, 16, 0.8, 1.3, "slash");
      }
      // 빈틈: 마지막 타 뒤 그대로 서서 숨 고르기 (3타면 더 길게)
      A.stop(0.8);
      yield A.once("rec", 12) * (n >= 3 ? 1.7 : 1.1) + (fast ? 0 : 0.12);
      cool(e, "combo", 0.7, 1.3);
      if (!fast && A.chance(0.3)) yield* hopBack(!1);
    }
    // ── 뛰어들기 찌르기 ──
    function* leap(c) {
      A.face(), A.stop(1);
      A.tele(0.5);
      A.sound("bigTell", 0.7);
      yield A.once("leapW", 10);
      if (c.pDash || A.chance(0.15)) yield* delay(e, A, "leapW", 0.2);
      if (!A.ground) return void cool(e, "leap", 1);
      const p = A.p, tx = p.cx + (p.body.vx ?? 0) * 0.25, dx = tx - e.cx;
      A.face(Math.sign(dx) || e.facing);
      hop(e, e.facing, Math.min(330, Math.abs(dx) / 0.45), 300);
      A.once("leap", 12);
      armor(e, 0.9);
      A.sound("jump", 0.5);
      yield 0.06;
      let hit = !1;
      for (let t = 0; t < 1.4 && !(A.ground && t > 0.12); t += DT) {
        !hit && A.melee(22, 30, 1.4, { knock: 1.3 }) && ((hit = !0), A.shake(1.5), A.burst("spark", 12, -10, 8, 0xfff0c0));
        yield 0;
      }
      // 착지: 칼이 땅에 박힌다 (착지 순간에도 한 번 판정)
      A.stop(1);
      puff(6);
      A.sound("thud", 0.55);
      A.shake(1);
      !hit && A.melee(28, 14, 1.4, { knock: 1.3 });
      e.host.fx.burst("chunk", e.cx + e.facing * 12, e.body.y - 2, 4, 0x6a5a40);
      yield A.once("stuck", 4.5);
      yield A.once("rec", 12) * 0.6;
      cool(e, "leap", 3, 4.5);
    }
    // ── 돌 던지기 (가끔 두 번) ──
    function* throwS() {
      A.face(), A.stop(1);
      const n = A.chance(0.3) ? 2 : 1;
      for (let k = 0; k < n; k++) {
        k === 0 && A.tele(0.4);
        A.once("throw");
        yield k === 0 ? 0.36 : 3 / 15;
        const p = A.p, ox = e.cx + e.facing * 4, oy = e.body.y - 20, g = 560;
        const tx = p.cx + (p.body.vx ?? 0) * 0.3 + (k ? (Math.random() - 0.5) * 30 : 0);
        const T = Math.max(0.5, Math.min(0.95, Math.abs(tx - ox) / 260));
        A.shoot({ sprite: "p_rock", speed: 0, gravity: g, life: 2.4, radius: 5 }, ox, oy, 0, 0.75, {
          el: "earth",
          opts: { vx: (tx - ox) / T, vy: (p.body.y - 10 - oy - 0.5 * g * T * T) / T, scale: 1.2, onDone: (pr) => (e.host.fx.burst("chunk", pr.x, pr.y, 4, 0x8a8478), e.host.fx.burst("dust", pr.x, pr.y, 2, DUST)) },
        });
        A.sound("swing", 0.45);
        yield 3 / 15 + (k < n - 1 ? 0.05 : 0.25);
      }
      cool(e, "throw", 2.2, 3.2);
    }
    // ── 뒤로 깡충 (counter = 되풀이하는 공격을 읽었다 → 깡충 뒤 바로 반격) ──
    function* hopBack(counter) {
      const dir = -Math.sign(A.dx) || 1;
      A.once("hop");
      armor(e, 0.3);
      A.ground && hop(e, dir, 210, 250);
      e.facing = -dir;
      puff(2);
      yield* land();
      A.face();
      cool(e, "evade", 2, 3);
      const c = read(e, A);
      if (counter) {
        if (c.d > 55 && c.d < 160) return yield* leap(c);
        if (c.d >= 160) return yield* throwS();
        return yield* combo(c, 2, !1);
      }
      if (A.chance(0.35)) {
        A.play("laugh");
        A.sound("gobCackle", 0.4);
        yield 0.5;
      }
    }
    // ── 웅크려 간 보기: 거리를 재며 앞뒤로 조금씩 (내가 휘두르면 바로 그만둔다) ──
    function* stalk() {
      const T = 0.45 + Math.random() * 0.5, keep = 55 + Math.random() * 25;
      let side = A.chance(0.5) ? 1 : -1;
      for (let t = 0; t < T; t += DT) {
        const c = read(e, A);
        if (c.pAtk && c.d < 70) break;
        A.play("stalk");
        const toward = Math.sign(A.dx) || 1;
        if (c.d > keep + 15) A.walk(toward, e.speed * 0.45);
        else if (c.d < keep - 15) A.walk(-toward, e.speed * 0.45);
        else (Math.random() < 0.03 && (side = -side), A.walk(side * toward, e.speed * 0.3));
        A.face();
        yield 0;
      }
      A.stop(1);
      cool(e, "stalk", 1.6, 2.8);
    }
    // ── 하는 척하고 빠지기 ──
    function* feint() {
      A.face(), A.stop(1);
      A.tele(0.3);
      A.sound("gobGrunt", 0.35);
      yield A.once("wind", 14);
      yield 0.06;
      cool(e, "feint", 5, 8);
      yield* hopBack(!1);
    }
    // ── 체력 30%: 흙 뿌리기 → 달아났다가 돌아와 던지기/뛰어들기 ──
    function* sand() {
      A.face(), A.stop(1);
      A.tele(0.35);
      A.once("sand", 12);
      yield 3 / 12;
      const x = e.cx + e.facing * 16, y = e.body.y - 14;
      for (let k = 0; k < 3; k++) e.host.fx.burst("dust", x + e.facing * k * 14, y + (Math.random() - 0.5) * 8, 6, 0xb89a6a);
      A.sound("swing", 0.5);
      const p = A.p, fx = (p.cx - e.cx) * e.facing;
      if (fx > -6 && fx < 78 && Math.abs(p.body.y - e.body.y) < 40) A.blind(1.8), A.afflict({ type: "chill", chance: 1, dur: 0.8, power: 0.3 });
      yield 2 / 12 + 0.15;
      // 달아나기
      const dir = -Math.sign(A.dx) || 1;
      A.once("hop");
      A.ground && hop(e, dir, 220, 240);
      yield* land();
      for (let t = 0; t < 0.8; t += DT) {
        A.play("move"), A.walk(dir, e.speed * 1.3);
        (M.dustT = (M.dustT ?? 0) - DT) <= 0 && ((M.dustT = 0.18), puff(1));
        yield 0;
      }
      A.face();
      const c = read(e, A);
      if (c.d > 55 && c.d < 160) yield* leap(c);
      else yield* throwS();
    }
    // ── 체력 30%: 이성을 잃고 몰아치기 → 지쳐 헐떡임 (큰 빈틈) ──
    function* frenzy() {
      A.face(), A.stop(1);
      A.sound("gobYell", 0.6);
      A.play("rage");
      yield 0.65;
      for (let k = 0; k < 2; k++) {
        for (let t = 0; t < 1.4; t += DT) {
          if (Math.abs(A.dx) < 44 && Math.abs(A.dy) < 26) break;
          A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * 1.35);
          yield 0;
        }
        yield* combo(read(e, A), 3, !0);
      }
      A.play("tired");
      A.stop(1);
      yield 1.6;
    }

    cool(e, "combo", 0.3, 0.6), cool(e, "leap", 1.2, 2), cool(e, "throw", 0.4, 1), cool(e, "feint", 3, 5);
    for (;;) {
      // ── 평소: 어슬렁 걷다가 멈춰서 두리번 ──
      if (!e.aggro) {
        if (M.lookT > 0) {
          M.lookT -= DT;
          A.play("idle"), A.stop(0.3);
          Math.random() < 0.012 && (e.facing = -e.facing);
        } else {
          A.play("walk");
          A.walk(M.wd ?? 1, 32);
          Math.random() < 0.006 && (M.wd = -(M.wd ?? 1));
          Math.random() < 0.004 && (M.lookT = 1 + Math.random() * 1.5);
        }
        yield 0;
        continue;
      }
      // ── 처음 알아챔: 펄쩍 뛰며 고함, 단검을 고쳐 쥔다 ──
      if (!M.seen) {
        M.seen = 1;
        A.face(), A.stop(1);
        A.once("alert");
        A.sound("gobYell", 0.55);
        yield 1 / 12;
        A.ground && hop(e, e.facing, 0, 210);
        yield* land();
        yield 0.1;
        if (A.chance(0.4)) {
          A.play("laugh");
          A.sound("gobCackle", 0.4);
          yield 0.5;
        }
        continue;
      }
      // 비틀거림·엉덩방아에서 일어난 직후: 대개 먼저 거리를 벌린다
      if (M.afterBrk) {
        M.afterBrk = 0;
        if (A.ground && A.chance(0.6)) {
          yield* hopBack(A.chance(0.4));
          continue;
        }
      }
      const c = read(e, A);
      // 체력 30% 아래로 처음 내려가면: 흙 뿌리고 달아나기 또는 발악
      if (!M.desp && c.hp < 0.3 && A.ground) {
        M.desp = 1;
        if (c.d < 80 && A.chance(0.5)) yield* sand();
        else yield* frenzy();
        continue;
      }
      // 반응: 붙어서 휘두르는 중 → 뒤로 깡충 / 같은 공격만 되풀이 → 깡충 뒤 반격
      if (A.ground && ready(e, "evade") && ((c.spam >= 3 && A.chance(0.8)) || (c.pAtk && c.d < 56 && A.chance(0.035)))) {
        yield* hopBack(c.spam >= 3);
        continue;
      }
      const close = c.d < 46 && c.ay < 26;
      const pick = A.ground && choose(e, {
        combo: close && ready(e, "combo") ? 4 + (c.pStun ? 3 : 0) : 0,
        leap: c.d > 60 && c.d < 150 && c.ay < 40 && ready(e, "leap") ? 2 + (c.pBack || c.pCast || c.pStun ? 3 : 0) : 0,
        throw: c.d > 100 && c.d < 300 && c.ay < 120 && ready(e, "throw") ? 2.2 : 0,
        feint: c.d > 28 && c.d < 70 && ready(e, "feint") && !c.pAtk ? 0.7 : 0,
        stalk: c.d < 120 && ready(e, "stalk") && !close ? 1.3 : 0,
      });
      if (pick === "combo") yield* combo(c, A.chance(0.3) ? 1 : A.chance(0.55) ? 2 : 3, !1);
      else if (pick === "leap") yield* leap(c);
      else if (pick === "throw") yield* throwS();
      else if (pick === "feint") yield* feint();
      else if (pick === "stalk") yield* stalk();
      else {
        // 쫓기 / 붙어 있는데 칼이 아직이면 웅크려 기다린다
        if (c.d > 46) {
          A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed);
          (M.dustT = (M.dustT ?? 0) - DT) <= 0 && A.ground && ((M.dustT = 0.22), puff(1));
        } else if (c.d < 24) A.play("stalk"), A.walk(-Math.sign(A.dx) || 1, e.speed * 0.5), A.face();
        else A.play("stalk"), A.stop(), A.face();
        yield 0;
      }
    }
  },
});

// ════ 초원 회색늑대 ════ 긴장과 속도 (품질 계획 ③ 4-3, 2026-12-04)
//   처음 보면 울부짖어 근처 늑대를 깨운다. 맴돌기(90~130px, 등을 보이면 바로 문다) · 목 물기(앞발 낮춤·귀 젖힘 0.38/0.12/0.8)
//   · 스쳐 할퀴기(달려와 옆을 지나감, 지나간 뒤가 빈틈 0.34/0.1/0.5) · 하는 척(튀어나오다 멈춤) · 발목 물고 늘어지기(배를 땅에 붙임 0.5/0.2/1.1, 맞으면 0.6초 느려짐)
//   반응: 내 3타째에 뒤로 뜀 · 체력 30%: 울부짖어 늑대 하나를 부름(끊으면 실패) — 혼자면 더 빨라짐. 무리면 한 마리가 앞을 막을 때 뒤로 돈다
register("gm_wolf", {
  atkMul: 1.1,
  ...pxWolf, speed: 150, sight: 260,
  *brain(e, A) {
    const M = e.fz.mem;
    const F = () => (M.fast ? 1.3 : 1);
    const dust = (n = 1) => A.burst("dust", -8, -1, n, 0xb8b0a0);
    function* landW() {
      yield 0.06;
      for (let t = 0; !A.ground && t < 2; t += DT) yield 0;
      dust(4);
      A.sound("land", 0.35);
    }
    // ── 맴돌기: 내 쪽(무리가 앞을 막고 있으면 뒤쪽)에서 거리를 재며 낮게 걷는다. 등을 보이면 그만두고 문다 ──
    function* circle(T) {
      for (let t = 0; t < T; t += DT) {
        const c = read(e, A);
        // 등을 보였다: 목 물기가 준비돼 있으면 바로 (휘청이는 사람을 연달아 물지는 않는다)
        if (c.pBack && !c.pStun && c.d < 150 && c.ay < 40 && t > 0.2 && ready(e, "throat") && ready(e, "backBite")) return "back";
        const side = flankSide(e, A), want = A.p.cx + side * (M.keep ?? 110), dx = want - e.cx;
        if (Math.abs(dx) > 12) A.play(Math.abs(dx) > 120 ? "move" : "prowl"), A.walk(Math.sign(dx), Math.abs(dx) > 120 ? e.speed * F() : e.speed * 0.42), A.face();
        else (A.play("snarl"), A.stop(), A.face());
        yield 0;
      }
      return null;
    }
    // ── 목 물기 ──
    function* throat(fast) {
      used(e, "throat");
      A.face(), A.stop(1);
      A.tele(fast ? 0.32 : 0.38);
      A.sound("growl", 0.4);
      yield A.once("lowW", fast ? 12.5 : 10.5);
      if (!A.ground) return;
      armor(e, 0.35);
      const d = Math.abs(A.dx);
      hop(e, e.facing, Math.min(320, Math.max(120, (d - 14) / 0.32)), 170);
      A.once("bite");
      A.sound("dash", 0.5);
      let hit = !1;
      for (let t = 0; t < 0.5 && !(A.ground && t > 0.12); t += DT) {
        !hit && A.melee(26, 22, 1.15, { knock: 1 }) && ((hit = !0), A.fxSlash(18, -14, 0.7, 0xffe0c0), A.sound("bite", 0.6));
        yield 0;
      }
      yield* landW();
      A.stop(1);
      A.once("rec", 7);
      yield 0.8 / F();
      cool(e, "throat", 1.6 / F(), 2.6 / F());
    }
    // ── 스쳐 할퀴기: 달려와 옆을 지나쳐 반대편으로. 지나간 뒤 미끄러지며 돌아서는 동안이 빈틈 ──
    function* claw() {
      used(e, "claw");
      A.face(), A.stop(1);
      A.tele(0.34);
      A.hold("claw", 0);
      yield 0.34;
      const dir = e.facing, x0 = A.p.cx;
      A.once("claw", 12);
      A.sound("dash", 0.55);
      armor(e, 0.5);
      let hit = !1;
      for (let t = 0; t < 0.8; t += DT) {
        e.body.vx = dir * 330 * F();
        !hit && A.melee(24, 20, 0.9, { knock: 0.7 }) && ((hit = !0), A.fxSlash(14, -12, 0.6, 0xffe0c0));
        Math.random() < 0.4 && dust(1);
        if ((e.cx - x0) * dir > 60 || (A.ground && e.host.world.wallAhead(e.body, dir))) break;
        yield 0;
      }
      // 미끄러지며 멈춰 돌아섬
      A.play("prowl");
      for (let t = 0; t < 0.5; t += DT) (A.stop(0.12), Math.random() < 0.5 && dust(1), yield 0);
      A.face();
      cool(e, "claw", 2 / F(), 3 / F());
    }
    // ── 하는 척: 튀어나오다 멈추고 물러선다 (10번에 한두 번) ──
    function* feint() {
      used(e, "feint");
      A.face(), A.stop(1);
      A.tele(0.3);
      yield A.once("lowW", 14);
      A.once("feint");
      A.ground && hop(e, e.facing, 120, 90);
      yield* landW();
      A.stop(1);
      A.play("snarl");
      A.sound("growl", 0.5);
      yield 0.35;
      cool(e, "feint", 3.5, 6);
    }
    // ── 발목 물고 늘어지기 ──
    function* ankle() {
      used(e, "ankle");
      A.face(), A.stop(1);
      A.tele(0.5);
      yield A.once("belly");
      A.once("ankle");
      armor(e, 0.3);
      A.sound("dash", 0.45);
      let hit = !1;
      for (let t = 0; t < 0.2; t += DT) {
        e.body.vx = e.facing * 260;
        !hit && A.melee(28, 12, 0.85, { knock: 0.2, st: { type: "chill", chance: 1, dur: 0.6, power: 0.55 } }) && ((hit = !0), A.sound("bite", 0.6), A.burst("spark", 18, -4, 5, 0xffe0c0));
        yield 0;
      }
      A.stop(1);
      // 물고 늘어짐 → 놓고 숨 고르기 (빈틈 1.1초)
      yield (hit ? 0.35 : 0.15);
      A.play("pant");
      yield 1.1 - (hit ? 0.35 : 0.15);
      cool(e, "ankle", 2.6 / F(), 3.6 / F());
    }
    // ── 반응: 뒤로 뛰기 ──
    function* back() {
      used(e, "back");
      const dir = -Math.sign(A.dx) || 1;
      A.once("back");
      armor(e, 0.3);
      A.ground && hop(e, dir, 230, 230);
      e.facing = -dir;
      yield* landW();
      A.face();
      cool(e, "back", 2.2, 3.2);
    }
    // ── 체력 30%: 울부짖어 하나를 부름 (끊으면 실패) · 혼자면 빨라짐 ──
    function* desp() {
      M.desp = 1;
      used(e, "howl");
      const ok = yield* callPack(e, A, { anim: "howl", tele: 0.8, sound: "warn", spawn: "gm_wolf", n: 1, key: `wolfcall:${e.opts?.camp ?? Math.round(e.homeX / 400)}` });
      if (!ok) {
        M.fast = 1;
        e.speed *= 1.25;
        A.play("snarl");
        A.sound("growl", 0.6);
        yield 0.4;
      }
    }
    M.keep = 90 + Math.random() * 40;
    cool(e, "throat", 0.4, 1), cool(e, "claw", 0.8, 1.6), cool(e, "feint", 2, 4), cool(e, "ankle", 1.5, 2.5);
    for (;;) {
      if (!e.aggro) {
        A.play("idle"), A.stop();
        yield 0.15;
        continue;
      }
      if (!M.howled) {
        M.howled = 1;
        A.stop(1), A.face();
        yield A.once("howl");
        A.sound("warn", 0.4);
        for (const o of e.host.enemies) o !== e && live(o) && o.def.id === "gm_wolf" && Math.abs(o.cx - e.cx) < 360 && ((o.aggro = !0), o.fz && (o.fz.mem.howled = 1));
        yield 0.2;
      }
      if (!A.ground) {
        yield 0;
        continue;
      }
      if (M.afterBrk) {
        M.afterBrk = 0;
        if (A.chance(0.6)) {
          yield* back();
          continue;
        }
      }
      const c = read(e, A);
      if (!M.desp && c.hp < 0.3) {
        yield* desp();
        continue;
      }
      if (ready(e, "back") && ((c.spam >= 2 && c.pAtk && c.d < 60) || (c.spam >= 3 && A.chance(0.7)))) {
        yield* back();
        // 같은 공격만 되풀이하면: 뒤로 뛴 그 자리에서 바로 반격 (목 물기 또는 할퀴기)
        if (c.spam >= 3 && turn(e, "melee")) {
          A.chance(0.6) && ready(e, "throat") ? yield* throat(!0) : yield* claw();
          free(e);
        }
        continue;
      }
      // 맴돌기 → (등을 보이거나 휘청이면 바로) 공격
      const r = yield* circle(M.circled ? 0.05 : 0.6 + Math.random() * 1.6 / F());
      M.circled = 1;
      if (!turn(e, "melee")) {
        M.circled = 0;
        continue;
      }
      const c2 = read(e, A), close = c2.ay < 40;
      if (r === "back") {
        cool(e, "backBite", 3, 4.5);
        yield* throat(!0);
        free(e), (M.circled = 0);
        continue;
      }
      const pick = choose(e, {
        throat: close && c2.d < 140 && ready(e, "throat") && !c2.pStun ? 1.8 : 0,
        claw: close && c2.d < 200 && ready(e, "claw") ? 2.4 + (c2.d > 70 ? 1 : 0) : 0,
        feint: close && c2.d > 30 && c2.d < 160 && ready(e, "feint") ? 1.6 : 0,
        ankle: close && c2.d < 130 && ready(e, "ankle") ? 2.2 + (c2.pAtk ? 1 : 0) : 0,
      });
      if (pick === "throat") yield* throat(!1);
      else if (pick === "claw") yield* claw();
      else if (pick === "feint") yield* feint();
      else if (pick === "ankle") yield* ankle();
      else {
        // 아직 쓸 수가 없다: 쫓아가거나 으르렁
        if (c2.d > 140) A.play("move"), A.walk(dirTo(A), e.speed * F());
        else A.play("snarl"), A.stop(), A.face();
        yield 0;
        free(e);
        continue;
      }
      free(e);
      M.circled = 0;
    }
  },
});

// ════ 뿔멧돼지 ════ 돌진과 벽 (품질 계획 ③ 4-3, 2026-12-04)
//   돌진: 앞발로 땅을 세 번 긁음 → 최대 1.2초 일직선. 벽·바위에 박으면 1.8초 어지러움(피해 1.5배) (0.6 / 1.2 / 1.0)
//   되돌아 돌진: 지나친 뒤 미끄러지며 돌아섬 → 다시 (0.4 / 0.8 / 1.4) · 엄니 올려치기: 고개를 내림 → 맞으면 뜸 (0.42 / 0.12 / 0.7)
//   뒷발 차기: 엉덩이를 듦 — 뒤에 붙으면 (0.32 / 0.1 / 0.4)
//   반응: 예고 중엔 안 밀림(버팀), 예고 중 3타를 맞으면 깨져 비틀거림 · 체력 30%: 눈이 붉어지고 돌진을 두 번 이음 → 1.8초 숨참
//   돌진은 다른 몬스터도 들이받는다 (피해 30%)
register("gm_boar", {
  atkMul: 1.5,
  ...pxBoar, speed: 55, sight: 260, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.dizzy ? dmg * 1.5 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, W = e.host.world;
    const dust = (n = 1, x = -14) => A.burst("dust", x, -2, n, 0x8a7058);
    // 예고 중 버팀: 맞은 수를 세다 3타가 되면 깨짐 (돌려주는 값 = 깨졌는가)
    function* brace(anim, dur, fps) {
      const n0 = e._hitLog?.length ?? 0;
      A.once(anim, fps);
      for (let t = 0; t < dur; t += DT) {
        armor(e, DT * 2);
        if ((e._hitLog?.length ?? 0) - n0 >= 3) {
          used(e, "braceBreak");
          A.sound("breakHit", 0.8), A.shake(2);
          yield A.once("stagger") + 0.25;
          return !0;
        }
        yield 0;
      }
      return !1;
    }
    // ── 돌진 (o.tele 예고 초 · o.dur 최대 달림 · o.rec 빈틈 · o.turn 미끄러져 돌아선 뒤의 되돌아 돌진) ──
    function* charge(o = {}) {
      A.face(), A.stop(1);
      A.tele(o.tele ?? 0.6);
      A.sound("snort", 0.6);
      if (o.turn) {
        if (yield* brace("skid", o.tele ?? 0.4)) return "broken";
      } else {
        // 앞발로 땅을 세 번 긁는다
        const n0 = e._hitLog?.length ?? 0;
        for (let k = 0; k < 3; k++) {
          A.once("scrape", 20);
          dust(2, 18);
          for (let t = 0; t < (o.tele ?? 0.6) / 3; t += DT) {
            armor(e, DT * 2);
            if ((e._hitLog?.length ?? 0) - n0 >= 3) {
              used(e, "braceBreak");
              A.sound("breakHit", 0.8), A.shake(2);
              yield A.once("stagger") + 0.25;
              return "broken";
            }
            yield 0;
          }
        }
      }
      A.face();
      A.play("charge");
      A.sound("dash", 0.7);
      const dir = e.facing, done = new Set();
      let hit = !1, wall = !1;
      for (let t = 0; t < (o.dur ?? 1.2); t += DT) {
        e.body.vx = dir * 310 * (M.rage ? 1.12 : 1);
        e.facing = dir;
        armor(e, DT * 2);
        Math.random() < 0.4 && dust(1);
        !hit && A.melee(26, 24, 1.1, { knock: 2 }) && ((hit = !0), A.shake(3), (A.p.body.vy = -220));
        hitFoes(e, e.cx + (dir > 0 ? 0 : -28), e.body.y - 24, 28, 24, 0.3, { done, knock: 2 });
        if (A.ground && (W.wallAhead(e.body, dir) || e.body.hitWall)) {
          wall = !0;
          break;
        }
        if (A.ground && W.ledgeAhead(e.body, dir)) break;
        yield 0;
      }
      if (wall) {
        // 벽에 박치기: 어지러움 1.8초 (피해 1.5배)
        used(e, "wallStun");
        e.body.vx = -dir * 60;
        A.shake(4), A.sound("thud", 1), A.burst("spark", 16, -14, 8, 0xfff080);
        e.host.fx.burst("chunk", e.cx + dir * 16, e.body.y - 12, 6, 0x8a8478);
        M.dizzy = 1;
        A.play("stun");
        for (let t = 0; t < 1.8; t += 0.3) (A.burst("spark", 10, -26, 2, 0xfff080), yield 0.3);
        M.dizzy = 0;
        return "wall";
      }
      // 미끄러지며 멈춤
      A.once("skid");
      for (let t = 0; t < 0.35; t += DT) (A.stop(0.1), dust(1, 10), yield 0);
      A.stop(1);
      return hit ? "hit" : "miss";
    }
    function* rush() {
      used(e, "charge");
      // 붙어 있으면 몇 걸음 물러나 달릴 자리를 만든다 (돌아서지 않고 뒷걸음)
      if (Math.abs(A.dx) < 70) {
        A.face();
        A.play("move", 7);
        for (let t = 0; t < 0.5 && Math.abs(A.dx) < 90; t += DT) (A.walk(-dirTo(A), 90), A.face(), yield 0);
      }
      const r = yield* charge({ tele: 0.6, dur: 1.2 });
      if (r === "broken" || r === "wall") return cool(e, "charge", 2.4, 3.4);
      // 지나쳤으면: 돌아서 되돌아 돌진 (가끔)
      const behind = Math.sign(A.dx) !== e.facing;
      if (r === "miss" && behind && Math.abs(A.dx) > 60 && A.chance(0.6)) {
        used(e, "recharge");
        e.facing = -e.facing;
        const r2 = yield* charge({ tele: 0.4, dur: 0.8, turn: 1 });
        r2 !== "wall" && r2 !== "broken" && (A.play("tired"), yield 1.4);
      } else (A.play("idle"), yield 1.0);
      cool(e, "charge", 2.4, 3.4);
    }
    // ── 엄니 올려치기 ──
    function* toss() {
      used(e, "toss");
      A.face(), A.stop(1);
      A.tele(0.42);
      A.sound("snort", 0.5);
      if (yield* brace("tossW", 0.42)) return cool(e, "toss", 1.5, 2.5);
      A.once("toss");
      e.body.vx = e.facing * 120;
      let hit = !1;
      for (let t = 0; t < 0.12; t += DT) {
        !hit && A.melee(30, 30, 0.95, { knock: 0.8, up: 4 }) && ((hit = !0), (A.p.body.vy = -420), A.shake(2), A.burst("spark", 20, -18, 6, 0xfff0c0));
        yield 0;
      }
      A.stop(1);
      yield 0.7;
      cool(e, "toss", 1.2, 2);
    }
    // ── 뒷발 차기: 뒤에 붙은 사람 ──
    function* kick() {
      used(e, "kick");
      A.stop(1);
      A.tele(0.32);
      if (yield* brace("kickW", 0.32)) return cool(e, "kick", 1.5, 2.5);
      A.once("kick");
      A.sound("swing", 0.6);
      let hit = !1;
      for (let t = 0; t < 0.1; t += DT) {
        const x = e.facing > 0 ? e.cx - 46 : e.cx;
        !hit && e.playerInRect(x, e.body.y - 22, 46, 22) && ((hit = !0), e.hit(1.1, !0, void 0, void 0, 1.8), A.shake(2), dust(3));
        yield 0;
      }
      yield 0.4;
      cool(e, "kick", 1.4, 2.2);
    }
    // ── 체력 30%: 성남 → 돌진 두 번 이어서 → 1.8초 숨참 ──
    function* rage() {
      M.rage = 1;
      used(e, "rage");
      A.stop(1), A.face();
      A.play("rage");
      A.sound("snort", 0.9);
      for (let t = 0; t < 0.7; t += 0.1) (A.burst("rise", 18, -30, 2, 0xe8e0d8), yield 0.1);
      for (let k = 0; k < 2; k++) {
        A.face();
        const r = yield* charge({ tele: k ? 0.45 : 0.6, dur: 1, turn: k > 0 });
        if (r === "wall" || r === "broken") break;
      }
      A.play("tired");
      A.sound("snort", 0.5);
      yield 1.8;
      cool(e, "charge", 2, 3);
    }
    cool(e, "charge", 0.6, 1.2), cool(e, "toss", 0.5, 1), cool(e, "kick", 0.3, 0.6);
    for (;;) {
      if (!e.aggro) {
        A.play("move", 6);
        A.walk(M.wd ?? 1, 20);
        Math.random() < 0.006 && (M.wd = -(M.wd ?? 1));
        yield 0;
        continue;
      }
      if (!M.seen) {
        M.seen = 1;
        A.face(), A.stop(1);
        A.once("rage", 10);
        A.sound("snort", 0.7);
        yield 0.5;
        continue;
      }
      const c = read(e, A);
      if (!M.rage && c.hp < 0.3 && A.ground) {
        yield* rage();
        continue;
      }
      const behind = Math.sign(A.dx) !== e.facing && c.d < 52 && c.ay < 30;
      const pick = A.ground && choose(e, {
        charge: c.d < 300 && c.ay < 40 && ready(e, "charge") ? (c.d > 90 ? 3 : 1.6) + (c.pCast ? 2 : 0) : 0,
        toss: c.d < 58 && c.ay < 40 && !behind && ready(e, "toss") ? 2.6 : 0,
        kick: behind && ready(e, "kick") ? 4 : 0,
      });
      if (pick && !turn(e, "melee")) {
        A.play("idle"), A.stop(), A.face();
        yield 0.2;
        continue;
      }
      if (pick === "charge") yield* rush();
      else if (pick === "toss") yield* toss();
      else if (pick === "kick") yield* kick();
      else {
        // 거리 잡기: 가까우면 뒷걸음질쳐 돌진할 자리를 만들고, 멀면 다가간다
        if (c.d > 140) A.play("move"), A.walk(dirTo(A), e.speed);
        else if (c.d < 80 && !ready(e, "toss") && ready(e, "charge")) A.play("move", 6), A.walk(-dirTo(A), e.speed * 0.8), A.face();
        else A.play("idle"), A.stop(), A.face();
        yield 0;
        continue;
      }
      free(e);
    }
  },
});

// ════ 거대 말벌 ════ 하늘과 타이밍 (품질 계획 ③ 4-3, 2026-12-04)
//   내리꽂기: 제자리에 멈추고 침을 아래로 → 곧장 내리꽂음. 빗나가면 땅에 박혀 버둥 (0.45 / 0.2 / 0.9)
//   스치기: 몸을 뒤로 뺌 → 옆으로 스쳐 지나감 (0.34 / 0.15 / 0.4) · 독침 3발: 배를 세 번 움찔, 박자가 매번 다름 (0.5 / — / 0.6)
//   날갯바람: 날개 떨림이 커짐 → 나를 밀어냄 (0.55 / 0.3 / 0.7)
//   반응: 활·마법 발사에 옆으로 비킴 (0.8초마다 한 번) · 체력 30%: 낮게 비틀거리며 난사 2초 → 지쳐 땅에 내림 1.5초
register("gm_wasp", {
  atkMul: 1,
  ...pxWasp, speed: 120, sight: 280,
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    M.ph = Math.random() * 6;
    const above = (alt = 80, side = null) => {
      const p = A.p, s = side ?? (Math.sign(e.cx - p.cx) || 1);
      M.ph += DT;
      A.flyTo(p.cx + s * 70 + Math.sin(M.ph * 1.3) * 22, p.body.y - alt + Math.cos(M.ph * 2) * 10, e.speed);
    };
    const gy = () => groundBelowB(e);
    // 독침 한 발
    const sting = (sp = 260) => {
      const p = A.p, ox = e.cx - e.facing * 6, oy = e.body.y - 2;
      A.shoot({ sprite: "p_spore", speed: sp, gravity: 0, life: 1.6, radius: 4 }, ox, oy, Math.atan2(p.body.y - 12 - oy, p.cx - ox), 0.45, { el: "poison", st: POIS(0.1, 2.5), opts: { scale: 0.8 } });
      A.sound("shoot", 0.3);
    };
    // ── 내리꽂기 ──
    function* dive() {
      used(e, "dive");
      A.face();
      e.body.vx *= 0.15, e.body.vy *= 0.15;
      A.tele(0.45);
      A.sound("buzz", 0.5);
      // 제자리 멈춤: 예고 동안 공중에 고정
      A.once("diveW");
      for (let t = 0; t < 0.45; t += DT) (A.stop(0.3), (e.body.vy *= 0.7), yield 0);
      A.hold("diveW", 3);
      armor(e, 0.6);
      const p = A.p, tx = p.cx, ty = p.body.y - 6, dx = tx - e.cx, dy = ty - e.body.y, L = Math.hypot(dx, dy) || 1, g = gy();
      let hit = !1, stuck = !1;
      for (let t = 0; t < 0.6; t += DT) {
        e.body.vx = (dx / L) * 380, e.body.vy = (dy / L) * 380;
        t < 0.2 + L / 380 && !hit && A.melee(18, 20, 1.1, { st: POIS(), knock: 0.6 }) && (hit = !0);
        if (g != null && e.body.y >= g - 2) { stuck = !0; break; }
        if (hit) break;
        yield 0;
      }
      e.body.vx = e.body.vy = 0;
      if (stuck && !hit) {
        // 땅에 박힘: 침을 뽑으려 버둥 (빈틈 0.9초)
        used(e, "stuck");
        A.play("stuck");
        A.burst("dust", 0, -1, 6, 0xb8a888);
        A.sound("thud", 0.4);
        for (let t = 0; t < 0.9; t += DT) (e.body.vx = 0, (e.body.vy = 0), yield 0);
        e.body.vy = -120;
      } else (A.once("rec"), yield 0.5);
      cool(e, "dive", 2.2, 3.2);
    }
    // ── 스치기 ──
    function* swoop() {
      used(e, "swoop");
      A.face();
      A.tele(0.34);
      A.once("pull");
      for (let t = 0; t < 0.34; t += DT) (e.body.vx = -e.facing * 50, (e.body.vy *= 0.8), yield 0);
      const dir = e.facing, p = A.p, ty = p.body.y - 14;
      A.play("swoop");
      A.sound("buzz", 0.6);
      armor(e, 0.4);
      let hit = !1;
      for (let t = 0; t < 0.55; t += DT) {
        e.body.vx = dir * 330;
        e.body.vy = (ty - e.body.y) * 6;
        !hit && A.melee(22, 18, 0.8, { knock: 0.7 }) && (hit = !0);
        if ((e.cx - p.cx) * dir > 70) break;
        yield 0;
      }
      A.once("rec");
      for (let t = 0; t < 0.4; t += DT) (e.body.vx *= 0.9, (e.body.vy = -60), yield 0);
      cool(e, "swoop", 1.6, 2.4);
    }
    // ── 독침 3발: 박자가 매번 다르다 ──
    function* volley() {
      used(e, "volley");
      A.face();
      A.tele(0.5);
      A.once("pull", 8);
      for (let t = 0; t < 0.5; t += DT) (above(110), yield 0);
      const gaps = A.chance(0.5) ? [0.12, 0.34] : A.chance(0.5) ? [0.3, 0.1] : [0.2, 0.2];
      for (let k = 0; k < 3; k++) {
        A.face();
        A.once("twitch");
        sting(250 + k * 20);
        if (k < 2) for (let t = 0; t < gaps[k]; t += DT) (above(110), yield 0);
      }
      for (let t = 0; t < 0.6; t += DT) (above(110), yield 0);
      cool(e, "volley", 2.4, 3.4);
    }
    // ── 날갯바람: 밀어내기 ──
    function* gust() {
      used(e, "gust");
      A.face();
      A.tele(0.55);
      A.sound("buzz", 0.7);
      A.once("gustW");
      for (let t = 0; t < 0.55; t += DT) (A.stop(0.3), (e.body.vy *= 0.8), yield 0);
      A.play("gust");
      for (let t = 0; t < 0.3; t += DT) {
        const p = A.p, ddx = p.cx - e.cx;
        if (Math.abs(ddx) < 130 && Math.abs(p.body.y - e.body.y) < 110 && Math.sign(ddx) === e.facing && !p.iframes) p.body.vx = e.facing * 420, p.body.onGround && (p.body.vy = -120);
        Math.random() < 0.5 && host.fx.burst("dust", e.cx + e.facing * (20 + Math.random() * 80), e.body.y + Math.random() * 30, 1, 0xd8e0d0);
        yield 0;
      }
      yield 0.7;
      cool(e, "gust", 3, 4.5);
    }
    // ── 반응: 플레이어 투사체에 옆으로 비킴 ──
    function* sidestep(q) {
      used(e, "sidestep");
      const s = (q.vy ?? 0) > 0 ? -1 : 1;
      for (let t = 0; t < 0.22; t += DT) (e.body.vy = s * 260, (e.body.vx *= 0.8), yield 0);
      cool(e, "side", 0.8);
    }
    // ── 체력 30%: 비틀 난사 2초 → 땅에 내려 지침 1.5초 ──
    function* frantic() {
      M.desp = 1;
      used(e, "frantic");
      A.sound("buzz", 0.9);
      A.tele(0.4);
      A.play("wobble");
      for (let t = 0; t < 0.4; t += DT) (above(50), yield 0);
      for (let t = 0, n = 0; t < 2; t += DT) {
        above(45 + Math.sin(t * 9) * 12, Math.sign(e.cx - A.p.cx) || 1);
        e.body.vx += (Math.random() - 0.5) * 40;
        if ((n -= DT) <= 0) (n = 0.32 + Math.random() * 0.2), A.face(), sting(230);
        yield 0;
      }
      // 지쳐서 땅에 내린다
      const g = gy();
      A.play("grounded");
      for (let t = 0; t < 1.2 && g != null && e.body.y < g - 2; t += DT) (e.body.vx *= 0.9, (e.body.vy = 160), yield 0);
      for (let t = 0; t < 1.5; t += DT) (e.body.vx = e.body.vy = 0, yield 0);
      e.body.vy = -100;
    }
    cool(e, "dive", 1, 1.8), cool(e, "swoop", 0.6, 1.2), cool(e, "volley", 0.8, 1.6), cool(e, "gust", 2, 3);
    for (;;) {
      A.play("idle");
      if (!e.aggro) {
        M.ph += DT;
        A.flyTo(e.homeX + Math.sin(M.ph * 0.8) * 50, e.homeY ?? e.body.y, 40);
        yield 0;
        continue;
      }
      if (!M.seen) {
        M.seen = 1;
        A.face();
        A.sound("buzz", 0.5);
        for (let t = 0; t < 0.35; t += DT) (e.body.vy = -60, yield 0);
        continue;
      }
      const c = read(e, A);
      if (!M.desp && c.hp < 0.3) {
        yield* frantic();
        continue;
      }
      // 반응: 다가오는 플레이어 투사체
      if (ready(e, "side")) {
        const q = host.projectiles.list.find((q) => q.active && q.owner === "player" && Math.hypot(q.x - e.cx, q.y - e.cy) < 90);
        if (q) {
          yield* sidestep(q);
          continue;
        }
      }
      const pick = choose(e, {
        dive: c.d < 160 && ready(e, "dive") ? 2.6 : 0,
        swoop: c.d < 200 && ready(e, "swoop") ? 2.2 : 0,
        volley: c.d > 60 && c.d < 260 && ready(e, "volley") ? 2 + (c.d > 140 ? 1.5 : 0) : 0,
        gust: c.d < 120 && ready(e, "gust") ? 1.4 + (c.pAtk ? 1 : 0) : 0,
      });
      if (pick && !turn(e, pick === "volley" ? "ranged" : "melee")) {
        yield* menace(e, A, { keep: 120, alt: 100 });
        continue;
      }
      if (pick === "dive") yield* dive();
      else if (pick === "swoop") yield* swoop();
      else if (pick === "volley") yield* volley();
      else if (pick === "gust") yield* gust();
      else {
        above(80);
        A.face();
        yield 0;
        continue;
      }
      free(e);
    }
  },
});
// 나는 것 아래 땅 높이 (없으면 null)
function groundBelowB(e) {
  const W = e.host.world;
  for (let y = e.body.y; y < e.body.y + 320; y += 4) if (W.solidAtPx(e.cx, y)) return y;
  return null;
}

// ════ 맨드레이크 ════ 매복과 소리 (품질 계획 ③ 4-3, 2026-12-04)
//   튀어나오기: 잎이 혼자 떨림 → 솟구쳐 들이받음 (0.5 / 0.15 / 0.8) · 뿌리 찌르기: 내 발밑 흙이 갈라짐 → 뿌리 가시 (0.55 / 0.15 / 0.5)
//   비명: 입을 크게 벌리고 숨을 들이쉼 — 때려서 끊을 수 있음, 맞으면 0.7초 비틀 (0.9 / 0.4 / 1.5)
//   씨 뿌리기: 몸을 좌우로 흔듦 → 씨 2개가 2초 뒤 터짐 (0.5 / — / 0.7)
//   반응: 가까이 붙으면 땅으로 숨어 80px 옆에서 나옴 · 체력 30%: 주변 풀에서 작은 것 둘을 깨움
const ROOTC = [0x1a120a, 0x4e3c2a, 0x725a40, 0x96805e];
// 땅에서 솟는 뿌리 가시 (도트 삼각): 0.1초에 솟고 0.25초 버티다 들어간다
function rootSpike(host, x, gy, h = 26) {
  const g = host.add.graphics().setDepth(14);
  const draw = (k) => {
    g.clear();
    const H = Math.round(h * k), w = 5;
    if (H < 2) return;
    g.fillStyle(ROOTC[0], 1).fillTriangle(x - w - 1, gy + 1, x + w + 1, gy + 1, x, gy - H - 2);
    g.fillStyle(ROOTC[2], 1).fillTriangle(x - w, gy, x + w, gy, x, gy - H);
    g.fillStyle(ROOTC[3], 1).fillTriangle(x - w + 2, gy, x, gy, x, gy - H + 2);
    g.fillStyle(ROOTC[1], 1).fillRect(x + 1, gy - H * 0.6, 2, H * 0.5);
  };
  let t = 0;
  const ev = host.time.addEvent({ delay: 16, loop: !0, callback: () => { t += 0.016; draw(t < 0.1 ? t / 0.1 : t < 0.35 ? 1 : Math.max(0, 1 - (t - 0.35) / 0.15)); t > 0.5 && (ev.remove(), g.destroy()); } });
  return g;
}
register("gm_mandrake", {
  atkMul: 0.6,
  ...pxMandrake, speed: 70, sight: 160,
  damage(e, dmg) {
    return e.fz?.mem.hidden ? dmg * 0.3 : dmg;
  },
  *brain(e, A) {
    const M = e.fz.mem, host = e.host, small = !!e.opts?.small;
    const soil = (x, n = 2) => host.fx.burst("dust", x, groundY(e, x) - 1, n, 0x8a6a40);
    // ── 숨어 있다 튀어나오기 ──
    function* pop() {
      used(e, "pop");
      A.face();
      A.tele(0.5);
      A.play("tremble");
      for (let t = 0; t < 0.5; t += DT) (Math.random() < 0.25 && soil(e.cx + (Math.random() - 0.5) * 16, 1), yield 0);
      M.hidden = 0;
      A.once("pop");
      A.sound("shriek", 0.3);
      soil(e.cx, 8);
      armor(e, 0.3);
      let hit = !1;
      for (let t = 0; t < 0.15; t += DT) (!hit && (hit = e.playerInRect(e.cx - 20, e.body.y - 40, 40, 40) && (e.hit(1, !0, void 0, void 0, 1.2), !0)), yield 0);
      if (hit) A.p.body.vy = -260;
      yield 0.8;
      cool(e, "pop", 99);
    }
    // ── 뿌리 찌르기: 내 발밑 흙이 갈라지다가 가시 ──
    function* stab() {
      used(e, "stab");
      A.face(), A.stop(1);
      A.tele(0.55);
      A.once("stab");
      const p = A.p, x = p.cx + (p.body.vx ?? 0) * 0.2, gy = groundY(e, x);
      for (let t = 0; t < 0.55; t += DT) {
        // 갈라짐: 흙 부스러기가 튀고 점점 세진다
        Math.random() < 0.15 + t * 0.6 && host.fx.burst("chunk", x + (Math.random() - 0.5) * 14, gy - 1, 1, 0x6a5038);
        yield 0;
      }
      rootSpike(host, x, gy, 30);
      A.sound("thud", 0.45);
      A.shake(0.8);
      let hit = !1;
      for (let t = 0; t < 0.15; t += DT) (!hit && (hit = e.playerInRect(x - 9, gy - 30, 18, 30) && (e.hit(1.1, !1, "earth", void 0, 0.6), !0)), hit && (A.p.body.vy = Math.min(A.p.body.vy, -200)), yield 0);
      yield 0.5;
      cool(e, "stab", 2.2, 3.2);
    }
    // ── 비명: 숨 들이쉼 0.9초(맞으면 끊김) → 0.4초 비명 → 1.5초 헐떡 ──
    function* scream() {
      used(e, "scream");
      A.face(), A.stop(1);
      A.tele(0.9);
      A.once("inhale");
      const n0 = e._hitLog?.length ?? 0;
      for (let t = 0; t < 0.9; t += DT) {
        // 빨려 드는 공기
        Math.random() < 0.3 && host.fx.burst("rise", e.cx + (Math.random() - 0.5) * 50, e.body.y - 10 - Math.random() * 30, 1, 0xd8f0c8);
        if ((e._hitLog?.length ?? 0) > n0) {
          used(e, "screamCut");
          A.once("stagger");
          A.sound("hit", 0.4);
          yield 0.6;
          return cool(e, "scream", 3, 4);
        }
        yield 0;
      }
      A.play("wail");
      A.sound("shriek", 0.8);
      host.fx.anim("ring", e.cx, e.body.y - 14, { scale: 2.4, tint: 0xe8d0ff });
      host.fx.anim("ring", e.cx, e.body.y - 14, { scale: 1.4, tint: 0xfff4e0 });
      let hit = !1;
      for (let t = 0; t < 0.4; t += DT) {
        !hit && t < 0.12 && e.playerInRect(e.cx - 120, e.body.y - 70, 240, 140) && ((hit = !0), e.hit(0.6, !1, "wind"), A.afflict({ type: "stun", chance: 1, dur: 0.7 }));
        A.shake(0.3);
        yield 0;
      }
      A.play("tired");
      yield 1.5;
      cool(e, "scream", 4, 6);
    }
    // ── 씨 뿌리기: 씨 2개 → 2초 뒤 터짐 ──
    function* seeds() {
      used(e, "seed");
      A.face(), A.stop(1);
      A.tele(0.5);
      yield A.once("seed");
      for (let k = 0; k < 2; k++) {
        const p = A.p, ox = e.cx, oy = e.body.y - 20, tx = p.cx + (k ? 40 : -30) + (Math.random() - 0.5) * 30, g = 520, T = 0.6;
        A.shoot({ sprite: "p_spore", speed: 0, gravity: g, life: 2, radius: 4, ignoreTerrain: !1 }, ox, oy, 0, 0.0001, {
          el: "poison",
          opts: {
            vx: (tx - ox) / T, vy: (groundY(e, tx) - 4 - oy - 0.5 * g * T * T) / T, scale: 0.9,
            onDone: (pr) => {
              const sx = pr.x, sy = groundY(e, sx), seed = host.add.ellipse(sx, sy - 3, 6, 5, 0x6a8a30).setStrokeStyle(1, 0x1a2a0a).setDepth(13);
              host.tweens.add({ targets: seed, scaleX: 1.3, scaleY: 1.3, duration: 180, yoyo: !0, repeat: 5 });
              host.time.delayedCall(2000, () => {
                seed.destroy();
                host.fx.burst("dust", sx, sy - 4, 10, 0x9ac040);
                host.fx.anim("explode", sx, sy - 6, { scale: 0.7, tint: 0x9ac040 });
                const P = host.player;
                !e.dead && !P.dead && e.playerInRect(sx - 30, sy - 30, 60, 60) && e.hit(0.8, !1, "poison", POIS(0.1, 2), 0.8);
              });
            },
          },
        });
      }
      A.sound("swing", 0.4);
      yield 0.7;
      cool(e, "seed", 3, 4.5);
    }
    // ── 반응: 땅으로 숨어 80px 옆에서 나옴 ──
    function* dodgeDig() {
      used(e, "burrow");
      M.hidden = 1;
      yield A.once("burrow", 20);
      const s = A.chance(0.5) ? 1 : -1, x = e.cx + s * 80;
      soil(e.cx, 5);
      e.body.x = host.world.solidAtPx(x, e.body.y - 6) ? e.cx : x;
      soil(e.cx, 5);
      yield 0.25;
      M.hidden = 0;
      yield A.once("rise", 20);
      A.face();
      cool(e, "dig", 4.5, 6.5);
    }
    // ── 체력 30%: 작은 것 둘을 깨움 ──
    function* wake() {
      M.desp = 1;
      used(e, "wake");
      A.face(), A.stop(1);
      A.tele(0.6);
      A.play("wail");
      A.sound("shriek", 0.5);
      yield 0.6;
      for (const d of [-1, 1]) {
        const x = e.cx + d * 50;
        soil(x, 6);
        const z = host.spawnEnemy("gm_mandrake", x, e.body.y - 4, { summoned: !0, noGold: !0, small: !0, camp: e.opts?.camp, layer: e.opts?.layer });
        z && ((z.aggro = !0), (z.maxHp = z.hp = Math.max(3, Math.round(z.maxHp * 0.3))), (z.atk *= 0.6));
      }
      yield 0.4;
    }
    M.hidden = 1;
    cool(e, "stab", 0.6, 1.2), cool(e, "scream", 1.5, 2.5), cool(e, "seed", 0.8, 1.6);
    for (;;) {
      e.body.vx *= 0.5;
      // 땅 위에 나와 있다 (숨기 중 맞아 생각이 끊겼어도 숨음 표시는 풀린다)
      M.out && (M.hidden = 0);
      // 숨어 있기: 가까이 오면 튀어나온다
      if (M.hidden && !M.out) {
        A.play("hide");
        if (!(e.aggro && near(e, A, small ? 140 : 96, 50))) {
          yield 0.1;
          continue;
        }
        M.out = 1;
        yield* pop();
        continue;
      }
      const c = read(e, A);
      if (!small && !M.desp && c.hp < 0.3) {
        yield* wake();
        continue;
      }
      if (c.d < 40 && c.ay < 40 && ready(e, "dig") && A.chance(0.03)) {
        yield* dodgeDig();
        continue;
      }
      const pick = choose(e, {
        stab: c.d < 220 && c.ay < 90 && ready(e, "stab") ? 2.4 : 0,
        scream: !small && c.d < 110 && ready(e, "scream") ? 2 : 0,
        seed: !small && c.d > 50 && c.d < 200 && ready(e, "seed") ? 1.8 : 0,
      });
      if (pick && !turn(e, "ranged")) {
        A.play("idle"), A.face();
        yield 0.2;
        continue;
      }
      if (pick === "stab") yield* stab();
      else if (pick === "scream") yield* scream();
      else if (pick === "seed") yield* seeds();
      else {
        // 멀면 종종걸음으로 다가가고, 가까우면 제자리에서 노려본다
        if (c.d > 150) A.play("move"), A.walk(dirTo(A), e.speed);
        else A.play("idle"), A.stop(), A.face();
        yield 0;
        continue;
      }
      free(e);
    }
  },
});

// ════ [정예] 초원 오우거 ════ 무게와 압박 (품질 계획 ③ 4-3, 2026-12-05)
//   내려찍기: 두 손을 머리 뒤로 → 쾅, 몽둥이가 땅에 박힘 (0.7 / 0.15 / 1.2) · 늦게 내려찍기: 같은 자세로 0.35초 더 버팀 (1.05 / 0.15 / 1.4)
//   쓸기: 허리를 뒤로 틂 → 낮게 쓸어 점프로 넘음 (0.55 / 0.2 / 0.9) · 잡아 던지기: 왼손을 벌림 → 움켜 들어 등 뒤로 (0.6 / 0.2 / 1.3, 막기로 못 막음)
//   돌 던지기: 땅에서 바위를 뜯음 (0.8 / — / 0.8, 다른 적도 맞음) · 발 구르기: 무릎을 듦 → 땅 위만 맞음 (0.5 / 0.1 / 0.9)
//   반응: 등 뒤로 돌면 팔꿈치 · 시전을 보면 돌 던지기 · 자세: 60%에 몽둥이가 부러져 맨손(빠르고 짧음) · 30%: 고함 1초 → 세 번 연속 찍기 → 숨참 2초
register("gm_ogre", {
  atkMul: 1.9,
  ...pxOgre, speed: 40, sight: 280, heavy: 1,
  *brain(e, A) {
    const M = e.fz.mem, host = e.host;
    const B = () => (M.bare ? 0.8 : 1); // 맨손: 예고 · 빈틈이 짧다
    const dust = (x, n, c = 0x9a8a6a) => A.burst("dust", x, -2, n, c);
    // ── 내려찍기 (late = 0.35초 더 버팀) ──
    function* smash(late, chain) {
      used(e, late ? "lateSmash" : chain ? "chainSmash" : "smash");
      A.face(), A.stop(1);
      const tl = (chain ? 0.55 : 0.7) * B();
      A.tele(tl + (late ? 0.35 : 0));
      const w = A.once("wind", 4 / tl);
      yield w;
      if (late) yield* delay(e, A, "wind", 0.35);
      A.once("atk");
      yield 0.06;
      const R = M.bare ? 40 : 56;
      let hit = !1;
      for (let t = 0; t < 0.15; t += DT) (!hit && (hit = A.melee(R, 56, M.bare ? 1.3 : 1.7, { knock: 2.2 })), yield 0);
      A.shake(M.bare ? 4 : 7);
      A.sound("explosion", M.bare ? 0.4 : 0.7);
      dust(R - 16, 14), A.burst("chunk", R - 16, -2, 8, 0x7a6a50);
      hitFoes(e, e.cx + (e.facing > 0 ? 0 : -R), e.body.y - 40, R, 40, 0.3);
      // 60%: 내려찍다 몽둥이가 부러진다
      if (!M.bare && e.hp < e.maxHp * 0.6) return yield* crack();
      // 땅에 박힌 몽둥이를 뽑느라 버둥 (빈틈)
      if (!chain) {
        A.play(M.bare ? "recB" : "stuck");
        yield (late ? 1.4 : 1.2) * B();
      } else yield 0.25;
    }
    function* crack() {
      used(e, "crack");
      M.bare = 1;
      e.fz.sfx = "B";
      e.speed *= 1.3;
      A.once("crack");
      A.sound("breakHit", 1);
      A.shake(5);
      A.burst("chunk", 30, -6, 14, 0x765028), A.burst("chunk", 34, -4, 6, 0x6c7680);
      yield 1.1;
    }
    // ── 쓸기: 낮게 (점프로 넘는다) ──
    function* sweep() {
      used(e, "sweep");
      A.face(), A.stop(1);
      A.tele(0.55 * B());
      yield A.once("sweepW", 4 / (0.55 * B()));
      A.once("sweep");
      A.sound("swing", 0.8);
      const R = M.bare ? 44 : 66, done = new Set();
      let hit = !1;
      for (let t = 0; t < 0.2; t += DT) {
        !hit && (hit = A.melee(R, 24, M.bare ? 1.1 : 1.4, { knock: 2.6, back: -16 }));
        hitFoes(e, e.cx + (e.facing > 0 ? -16 : -R + 16), e.body.y - 24, R, 24, 0.3, { done });
        yield 0;
      }
      dust(40, 6);
      yield 0.9 * B();
    }
    // ── 잡아 던지기: 막기로 못 막음 ──
    function* grab() {
      used(e, "grab");
      A.face(), A.stop(1);
      A.tele(0.6 * B());
      yield A.once("grabW", 4 / (0.6 * B()));
      A.once("grab");
      e.body.vx = e.facing * 140;
      let got = !1;
      for (let t = 0; t < 0.2 && !got; t += DT) (got = e.playerInRect(e.facing > 0 ? e.cx : e.cx - 40, e.body.y - 44, 40, 44) && !(A.p.iframes > 0) && !A.p.dead), yield 0;
      A.stop(1);
      if (got) {
        used(e, "grabHit");
        const p = A.p;
        A.play("carry");
        for (let t = 0; t < 0.45; t += DT) (p.body.x = e.cx + e.facing * 4, p.body.y = e.body.y - 50, p.body.vx = p.body.vy = 0, yield 0);
        A.once("toss");
        A.sound("swing", 0.9);
        yield 0.08;
        e.hit(1.5, !1, void 0, void 0, 0.2);
        p.body.vx = -e.facing * 360, p.body.vy = -300;
        A.shake(5);
        yield 0.5;
      } else yield 1.3 * B();
    }
    // ── 돌 던지기: 땅에서 바위를 뜯어 포물선 (다른 적도 맞음) ──
    function* rock() {
      used(e, "rock");
      A.face(), A.stop(1);
      A.tele(0.8);
      A.once("rockW", 5 / 0.8);
      for (let t = 0; t < 0.8; t += DT) (t > 0.25 && t < 0.3 && (A.burst("chunk", -16, -2, 6, 0x5c544a), A.sound("thud", 0.4)), yield 0);
      A.once("rockT");
      yield 0.08;
      const p = A.p, ox = e.cx + e.facing * 4, oy = e.body.y - 60, g = 600, tx = p.cx + (p.body.vx ?? 0) * 0.25, T = Math.max(0.5, Math.min(0.9, Math.abs(tx - ox) / 240));
      A.shoot({ sprite: "p_rock", speed: 0, gravity: g, life: 2.6, radius: 9 }, ox, oy, 0, 1.2, {
        opts: {
          vx: (tx - ox) / T, vy: (p.body.y - 10 - oy - 0.5 * g * T * T) / T, scale: 2,
          onDone: (pr) => {
            host.fx.burst("chunk", pr.x, pr.y, 8, 0x786e62), host.fx.burst("dust", pr.x, pr.y, 6, 0x9a8a6a), host.fx.shake(2);
            live(e) && hitFoes(e, pr.x - 22, pr.y - 30, 44, 34, 0.3);
          },
        },
      });
      A.sound("swing", 0.7);
      yield 0.8;
      cool(e, "rock", 3.5, 5);
    }
    // ── 발 구르기: 땅 위에 있으면 맞음 ──
    function* stomp() {
      used(e, "stomp");
      A.face(), A.stop(1);
      A.tele(0.5 * B());
      A.once("stomp", 3 / (0.5 * B()));
      yield 0.5 * B();
      A.shake(6), A.sound("explosion", 0.5);
      dust(0, 16), dust(-30, 6), dust(30, 6);
      host.fx.anim("ring", e.cx, e.body.y - 2, { scale: 1.6, tint: 0xc8b080 });
      let hit = !1;
      for (let t = 0; t < 0.1; t += DT) {
        !hit && A.p.body.onGround && e.playerInRect(e.cx - 100, e.body.y - 14, 200, 28) && ((hit = !0), e.hit(0.9, !1, "earth"), A.afflict({ type: "stun", chance: 1, dur: 0.6 }));
        yield 0;
      }
      yield 0.9 * B();
      cool(e, "stomp", 3, 4.5);
    }
    // ── 반응: 등 뒤에 붙으면 팔꿈치 ──
    function* elbow() {
      used(e, "elbow");
      A.stop(1);
      A.tele(0.34);
      yield A.once("elbW", 2 / 0.34);
      A.once("elb");
      A.sound("swing", 0.5);
      let hit = !1;
      for (let t = 0; t < 0.1; t += DT) {
        !hit && e.playerInRect(e.facing > 0 ? e.cx - 40 : e.cx, e.body.y - 46, 40, 46) && ((hit = !0), e.hit(1, !0, void 0, void 0, 2), A.shake(2));
        yield 0;
      }
      yield 0.5;
      A.face();
      cool(e, "elbow", 1.6, 2.4);
    }
    // ── 30%: 고함 1초 → 세 번 연속 찍기 → 숨참 2초 ──
    function* frenzy() {
      M.rage = 1;
      used(e, "frenzy");
      A.stop(1), A.face();
      A.tele(1);
      A.once("roar", 4);
      A.sound("bossRoar", 0.7);
      A.shake(5);
      yield 1;
      for (let k = 0; k < 3; k++) {
        A.face();
        // 한 걸음 다가서며
        for (let t = 0; t < 0.25 && Math.abs(A.dx) > 36; t += DT) (A.walk(dirTo(A), e.speed * 2.2), yield 0);
        yield* smash(!1, 1);
      }
      A.play("pant");
      A.sound("snort", 0.5);
      yield 2;
    }
    cool(e, "rock", 1.5, 2.5), cool(e, "stomp", 1, 2);
    for (;;) {
      if (!e.aggro) {
        A.play("idle"), A.stop();
        yield 0.2;
        continue;
      }
      if (!M.seen) {
        M.seen = 1;
        A.face(), A.stop(1);
        A.once("roar", 6);
        A.sound("bossRoar", 0.4);
        yield 0.7;
        continue;
      }
      const c = read(e, A);
      if (!M.rage && c.hp < 0.3 && A.ground) {
        yield* frenzy();
        continue;
      }
      const behind = Math.sign(A.dx) !== e.facing && c.d < 44 && c.ay < 40;
      if (behind && ready(e, "elbow")) {
        yield* elbow();
        continue;
      }
      const R = M.bare ? 48 : 70, inR = c.d < R && c.ay < 50;
      const pick = A.ground && choose(e, {
        smash: inR ? 2.2 : 0,
        late: inR && M.lastPick === "smash" ? 2 : inR ? 0.8 : 0,
        sweep: c.d < (M.bare ? 50 : 76) && c.ay < 40 ? 2 : 0,
        grab: c.d < 46 && c.ay < 40 ? 1.6 : 0,
        stomp: c.d < 90 && c.ay < 30 && ready(e, "stomp") ? 1.4 : 0,
        rock: c.d > 90 && c.d < 320 && ready(e, "rock") ? 2.2 + (c.pCast ? 4 : 0) : c.pCast && ready(e, "rock") ? 4 : 0,
      });
      if (pick && !turn(e, "melee")) {
        A.play("idle"), A.stop(), A.face();
        yield 0.2;
        continue;
      }
      if (pick === "smash") yield* smash(!1);
      else if (pick === "late") yield* smash(!0);
      else if (pick === "sweep") yield* sweep();
      else if (pick === "grab") yield* grab();
      else if (pick === "stomp") yield* stomp();
      else if (pick === "rock") yield* rock();
      else {
        if (c.d > R - 14) A.play("move"), A.walk(dirTo(A), e.speed);
        else A.play("idle"), A.stop(), A.face();
        yield 0;
        continue;
      }
      A.play("idle");
      free(e);
      yield 0.15;
    }
  },
});

// ════ [정예] 켄타우로스 사냥꾼 ════ 거리와 기동 (품질 계획 ③ 4-3, 2026-12-05)
//   달리며 쏘기: 활을 옆으로, 멈추지 않고 (0.4 / — / 0.3) · 세 발: 활을 높이, 위·가운데·아래 순서가 매번 바뀜 (0.65 / — / 0.8)
//   창 돌격: 창을 내림 → 지나간 뒤 미끄러져 돌아서는 동안 빈틈 (0.6 / 0.6 / 1.2) · 앞발 찍기: 앞발을 듦 (0.5 / 0.15 / 0.8)
//   뒷발 차기: 등 뒤에 붙으면 (0.32 / 0.1 / 0.5) · 뛰어넘기: 웅크림 → 머리 위를 넘어 뒤를 잡음 (0.4 / 0.3 / 0.6)
//   반응: 붙으면 뛰어 빠짐 / 벽에 몰리면 창 · 자세: 50%에 활을 버리고 창 · 30%: 원을 그리며 달리다 돌격 3번(매번 다른 쪽) → 1.8초 헐떡
register("gm_centaur", {
  atkMul: 1.4,
  ...pxCentaur, speed: 150, sight: 340,
  *brain(e, A) {
    const M = e.fz.mem, W = e.host.world;
    const dust = (n = 1, x = -20) => A.burst("dust", x, -2, n, 0x9a8a6a);
    const arrow = (oy, ang, mult = 0.9, sp = 520) => {
      A.shoot({ sprite: "p_arrow", speed: sp, gravity: 0, life: 1.6, radius: 5 }, e.cx + e.facing * 30, oy, ang, mult, { opts: { tint: 0xffffff } });
      A.sound("bow", 0.6);
    };
    const wallBack = () => W.wallAhead(e.body, -e.facing) || W.ledgeAhead(e.body, -e.facing);
    // ── 달리며 쏘기: 거리를 벌리며 뒤로 돌아 쏜다 ──
    function* runShot() {
      used(e, "runShot");
      cool(e, "runShot", 1.4, 2.2);
      const away = -dirTo(A);
      A.tele(0.4);
      for (let t = 0; t < 0.4; t += DT) (A.walk(away, e.speed * 0.9), (e.facing = -away), A.play("runAim"), yield 0);
      A.once("runShot");
      const p = A.p, ox = e.cx + e.facing * 30, oy = e.body.y - 44;
      arrow(oy, Math.atan2(p.cy - oy, p.cx - ox));
      for (let t = 0; t < 0.3; t += DT) (A.walk(away, e.speed * 0.7), (e.facing = -away), yield 0);
    }
    // ── 세 발: 위 · 가운데 · 아래, 순서가 바뀜 ──
    function* triple() {
      used(e, "triple");
      cool(e, "triple", 2.4, 3.4);
      A.face(), A.stop(1);
      A.tele(0.65);
      yield A.once("aimHi", 4 / 0.65);
      const H = [40, 22, 6].sort(() => Math.random() - 0.5), p = A.p;
      for (const h of H) {
        A.once("shoot");
        const oy = e.body.y - 46;
        arrow(oy, Math.atan2(p.body.y - h - oy, p.cx - (e.cx + e.facing * 30)), 0.6, 460);
        yield 0.3 + Math.random() * 0.14;
      }
      yield 0.8;
    }
    // ── 창 돌격: 지나간 뒤 미끄러지며 돌아섬 (빈틈) ──
    function* lance(o = {}) {
      used(e, o.tag ?? "lance");
      cool(e, "lance", 3, 4.5);
      A.face(), A.stop(1);
      A.tele(o.tele ?? 0.6);
      yield A.once("lower", 4 / (o.tele ?? 0.6));
      A.play("lance");
      A.sound("dash", 0.8);
      const dir = e.facing;
      let hit = !1;
      // 지나칠 때까지 + 0.6초
      let past = 0;
      for (let t = 0; t < 2.2 && past < 0.6; t += DT) {
        e.body.vx = dir * 340;
        e.facing = dir;
        Math.sign(A.dx) !== dir && (past += DT);
        !hit && (hit = A.melee(44, 40, 1.3, { knock: 2.2, back: -10 })) && A.shake(3);
        hitFoes(e, e.cx + (dir > 0 ? 0 : -44), e.body.y - 40, 44, 40, 0.3);
        Math.random() < 0.4 && dust(1);
        if (e.body.hitWall || W.wallAhead(e.body, dir) || W.ledgeAhead(e.body, dir)) break;
        yield 0;
      }
      A.once("turnS");
      for (let t = 0; t < 0.4; t += DT) (A.stop(0.08), dust(1, 10), yield 0);
      A.stop(1);
      e.facing = -dir;
      yield o.rec ?? 0.8;
    }
    // ── 앞발 찍기 ──
    function* rear() {
      used(e, "rear");
      cool(e, "rear", 2.4, 3.2);
      A.face(), A.stop(1);
      A.tele(0.5);
      A.once("rear", 5 / 0.65);
      yield 0.5;
      A.shake(5), A.sound("thud", 0.8), dust(10, 24);
      let hit = !1;
      for (let t = 0; t < 0.15; t += DT) (!hit && (hit = A.melee(46, 44, 1.4, { knock: 2.2 })), yield 0);
      yield 0.8;
    }
    // ── 뒷발 차기: 등 뒤 ──
    function* kick() {
      used(e, "kick");
      cool(e, "kick", 1.4, 2.2);
      A.stop(1);
      A.tele(0.32);
      yield A.once("kickW", 2 / 0.32);
      A.once("kick");
      A.sound("swing", 0.6);
      let hit = !1;
      for (let t = 0; t < 0.1; t += DT) {
        !hit && e.playerInRect(e.facing > 0 ? e.cx - 52 : e.cx, e.body.y - 30, 52, 30) && ((hit = !0), e.hit(1.2, !0, void 0, void 0, 2.4), A.shake(3), dust(3, -30));
        yield 0;
      }
      yield 0.5;
    }
    // ── 뛰어넘기: 머리 위를 넘어 뒤로 (away = 피해서 뒤로만) ──
    function* leap(away) {
      used(e, away ? "leapAway" : "leap");
      cool(e, "leap", 3, 4.5);
      A.face(), A.stop(1);
      A.tele(away ? 0.32 : 0.4);
      yield A.once("crouch", 3 / (away ? 0.32 : 0.4));
      A.once("leap", 8);
      A.sound("dash", 0.6);
      const d = away ? -dirTo(A) : dirTo(A), dist = away ? 150 : Math.abs(A.dx) + 70;
      e.body.vy = -520;
      e.body.vx = d * Math.min(420, dist / 0.75);
      e.facing = d;
      yield 0.1;
      for (let t = 0; t < 1.2 && !A.ground; t += DT) (e.body.vx = d * Math.min(420, dist / 0.75), yield 0);
      A.stop(1);
      dust(6, 0), A.sound("thud", 0.6);
      // 착지 판정 0.3초 (발굽 밑)
      if (!away) {
        let hit = !1;
        for (let t = 0; t < 0.12; t += DT) (!hit && e.playerInRect(e.cx - 26, e.body.y - 20, 52, 22) && ((hit = !0), e.hit(1, !0, void 0, void 0, 1.6)), yield 0);
      }
      A.face();
      yield 0.6;
    }
    // ── 50%: 활을 버리고 창 ──
    function* drop() {
      M.spear = 1;
      e.fz.sfx = "S";
      used(e, "drop");
      A.stop(1), A.face();
      A.once("drop", 5);
      A.sound("swing", 0.5);
      yield 0.4;
      A.burst("chunk", 26, -40, 4, 0x946a38);
      yield 0.5;
    }
    // ── 30%: 원을 그리며 달리다 돌격 3번 (매번 다른 쪽에서) → 헐떡 ──
    function* circle() {
      M.rage = 1;
      used(e, "circle");
      A.stop(1), A.face();
      A.once("rearS", 8);
      A.sound("bossRoar", 0.5);
      yield 0.6;
      for (let k = 0; k < 3; k++) {
        // 반대편으로 크게 돌아 나간다
        const side = k % 2 ? -1 : 1, gx = A.p.cx + side * 200;
        for (let t = 0; t < 1.2 && Math.abs(e.cx - gx) > 20; t += DT) (A.walk(Math.sign(gx - e.cx) || 1, e.speed * 1.3), A.play("moveS"), dust(1), yield 0);
        yield* lance({ tele: 0.5, rec: 0.2, tag: "circleLance" });
      }
      A.play("pantS");
      yield 1.8;
    }
    cool(e, "triple", 0.8, 1.4), cool(e, "lance", 2, 3), cool(e, "leap", 2, 3);
    for (;;) {
      if (!e.aggro) {
        A.play("idle"), A.stop();
        yield 0.2;
        continue;
      }
      if (!M.seen) {
        M.seen = 1;
        A.face(), A.stop(1);
        A.once("rear", 8);
        A.sound("snort", 0.6);
        yield 0.6;
        continue;
      }
      const c = read(e, A);
      if (!M.spear && c.hp < 0.5 && A.ground) {
        yield* drop();
        continue;
      }
      if (!M.rage && c.hp < 0.3 && A.ground) {
        yield* circle();
        continue;
      }
      const behind = Math.sign(A.dx) !== e.facing && c.d < 56 && c.ay < 40;
      if (behind && ready(e, "kick")) {
        yield* kick();
        continue;
      }
      const close = c.d < 60 && c.ay < 50;
      const pick = A.ground && choose(e, {
        runShot: !M.spear && c.d > 70 && c.d < 340 && ready(e, "runShot") ? 2 : 0,
        triple: !M.spear && c.d > 140 && c.d < 380 && ready(e, "triple") ? 2.2 : 0,
        lance: c.d > 80 && c.d < 320 && c.ay < 40 && ready(e, "lance") ? (M.spear ? 3 : 1.4) + (wallBack() ? 3 : 0) : close && wallBack() && ready(e, "lance") ? 5 : 0,
        rear: c.d < 62 && c.ay < 40 && ready(e, "rear") ? 0.9 : 0,
        leap: c.d < 160 && c.ay < 40 && ready(e, "leap") ? 1.2 : 0,
        leapAway: !M.spear && close && !wallBack() && ready(e, "leap") ? 2.4 : 0,
      });
      if (pick && !turn(e, pick === "runShot" || pick === "triple" ? "ranged" : "melee")) {
        A.play("idle"), A.stop(), A.face();
        yield 0.2;
        continue;
      }
      if (pick === "runShot") yield* runShot();
      else if (pick === "triple") yield* triple();
      else if (pick === "lance") yield* lance();
      else if (pick === "rear") yield* rear();
      else if (pick === "leap") yield* leap(!1);
      else if (pick === "leapAway") yield* leap(!0);
      else {
        // 활: 150~330px 유지 · 창: 다가감
        const lo = M.spear ? 50 : 150, hi = M.spear ? 90 : 330;
        if (c.d < lo && !wallBack()) A.play("move"), A.walk(-dirTo(A), e.speed * 0.8), (e.facing = dirTo(A));
        else if (c.d > hi) A.play("move"), A.walk(dirTo(A), e.speed);
        else A.play("idle"), A.stop(), A.face();
        yield 0;
        continue;
      }
      A.play("idle");
      free(e, pick === "runShot" || pick === "triple" ? "ranged" : "melee");
      yield 0.12;
    }
  },
});

export const GM_IDS = ["gm_slime", "gm_slime_mini", "gm_goblin", "gm_wolf", "gm_boar", "gm_wasp", "gm_mandrake", "gm_ogre", "gm_centaur"];
