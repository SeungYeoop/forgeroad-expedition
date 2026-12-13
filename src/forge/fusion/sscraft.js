// 스킬+스킬 융합 손질본 (12/13 견본): 떠다니는 무기 그림 대신 주인공이 무기를 쥔 채 몸으로 한다 — 자세(hero.js skPose) · 몸 돌기(p.skSpin) · 도트 연출(skillfx.js)
//   기본 기술 24종(glue/cast.js)과 같은 방식. 이름 · 설명은 ss1.js 항목(노드에서 열림), 동작은 여기 (skills.js skillOf가 먼저 찾는다)
//   S = 스킬 도구(skills.js mkS) · X = 부품(sskit.js: N 피해 배수 · gnd 땅 높이)
import * as HERO from "../hero.js";
import * as SKF from "../skillfx.js";

const PI = Math.PI;
// 몸 둘레 칼빛 고리 한 장 (위 반은 몸 뒤, 아래 반은 몸 앞) — 회전베기와 같은 그림
const ring = (S, r, k, f0, o = {}) => SKF.slash(S.sc, 0, 0, r, k * 2.4 * f0, k * 2.4 * f0 + 5.2 * f0, { el: S.el, w: o.w ?? 6, ry: r * (o.ry ?? 0.36), split: 1, d: o.d ?? 0.22, sweep: 0.5, follow: () => ({ x: S.p.cx, y: S.p.cy - 2 + (o.dy ?? 0) }) });

export const SS_CRAFT = {
  // 칼날 태풍: 몸이 실제로 일곱 바퀴 돌며 앞으로 밀고 나간다 — 바퀴마다 고리가 넓어지고 발밑 먼지, 둘레 적은 안으로 빨려 들고, 마지막 바퀴에 밖으로 터진다
  "S01+S01": (S, X) => {
    const { p, sc } = S, f0 = p.facing, n = 7, gap = 0.12, D = n * gap;
    HERO.skPose(p, [["h2", 3, D + 0.12], ["h2", 5, 0.16]]);
    p.skSpin = { t: D, per: 0.06, f0, e: 0 };
    p.iframes = Math.max(p.iframes, D * 0.8);
    let i = 0;
    const tick = () => {
      if (p.dead) return;
      const u = i / (n - 1), r = (30 + u * 40) * S.K.size;
      p.body.vx = f0 * 95;
      ring(S, r, i, f0, { w: 5 + u * 4 });
      p.body.onGround && SKF.dust(sc, p.cx, p.body.y, 3 + Math.round(u * 3), { size: 0.8 + u * 0.6 });
      for (const t of S.K.tin(p.cx, p.cy, r * 1.8)) X.canMove(t) && Math.abs(t.body.x - p.cx) > r * 0.6 && (t.body.vx += Math.sign(p.cx - t.body.x) * 140); // 빨려 듦
      for (const t of S.K.tin(p.cx, p.cy, r)) S.hit(t, X.N.tick * 1.6, { kb: 30, stag: 0.25 });
      S.snd("swing", 1 + i * 0.06);
      if (++i < n) return void sc.time.delayedCall(gap * 1000, tick);
      // 마지막: 바깥으로 터지는 고리 · 넓게 날림
      sc.time.delayedCall(90, () => {
        if (p.dead) return;
        const R = 80 * S.K.size;
        SKF.shock(sc, p.cx, p.body.y - 2, R * 1.3, { el: S.el, w: 4 }), SKF.dust(sc, p.cx, p.body.y, 10, { size: 1.3 });
        ring(S, R, i, f0, { w: 10, d: 0.3 });
        for (const t of S.K.tin(p.cx, p.cy, R)) S.hit(t, X.N.hv, { kb: 300, up: 180, stag: 0.6, dir: Math.sign(t.body.x - p.cx) || f0 });
        S.shake(5), S.snd("swingHeavy", 0.8);
      });
    };
    tick();
  },

  // 낙하 선풍: 높이 뛰어 공중에서 몸째 돌며 걸린 적을 띄우고, 머리부터 내리꽂혀 착지 — 둥근 충격 두 겹 · 양쪽 금 · 둘레로 바위 가시가 차례로 솟는다
  "S01+S03": (S, X) => {
    const { p, sc } = S, f0 = p.facing;
    p.body.onGround && (p.body.vy = -470);
    p.body.vy = Math.min(p.body.vy, -300);
    HERO.skPose(p, [["jp", 0, 0.08], ["h2", 3, 2]]);
    p.skSpin = { t: 2, per: 0.05, f0, e: 0 };
    p.iframes = Math.max(p.iframes, 0.8);
    S.snd("jump");
    let t = 0, k = 0, fell = 0;
    S.K.ent({ dur: 2.2, upd: (e, dt) => {
      t += dt;
      const r = 34 * S.K.size;
      if (t >= k * 0.085) {
        ring(S, r, k, f0, { ry: 0.42, d: 0.18 }), S.snd("swing", 1.1 + k * 0.03);
        for (const v of S.K.tin(p.cx, p.cy, r)) S.hit(v, X.N.tick, { kb: 40, up: X.canMove(v) ? 260 : 0, stag: 0.3 });
        k++;
      }
      if (!fell && t > 0.34) (fell = 1), (p.body.vy = 780), HERO.skPose(p, [["dn", 0, 2]]), S.snd("swingHeavy", 1.3);
      if (fell) {
        p.body.vy = Math.max(p.body.vy, 780), (p.body.vx *= 0.9);
        SKF.add(sc, 0.12, (Q) => { for (let i = 0; i < 3; i++) Q.back.fillStyle(SKF.palOf(sc, S.el)[i % 2 ? 2 : 1], 1).fillRect(Math.round(p.cx - 8 + i * 7 + Math.random() * 2), Math.round(p.body.y - 50 - Math.random() * 8), 1, 12 + Math.round(Math.random() * 10)); });
        t > 0.4 && p.body.onGround && (e.t = 0);
      }
    }, end: () => {
      if (p.dead) return;
      p.skSpin = null, (p.facing = f0);
      HERO.skPose(p, [["dn", 0, 0.3]]);
      const x = p.cx, gy = p.body.y, R = 84 * S.K.size;
      SKF.shock(sc, x, gy - 1, R, { el: S.el, w: 4 }), SKF.shock(sc, x, gy - 1, R * 0.6, { el: S.el, d: 0.3 });
      [-1, 1].forEach((d) => SKF.crack(sc, x + d * 6, gy, 70, d, { el: S.el }));
      SKF.dust(sc, x, gy, 16, { size: 1.4, sp: 1.4 });
      for (let i = 1; i <= 3; i++) for (const d of [-1, 1]) S.later(i * 55, () => { const xx = x + d * i * 22; SKF.spike(sc, xx, X.gnd(S, xx), 22 - i * 3, { el: S.el }); });
      for (const v of S.K.tin(x, gy - 8, R)) S.hit(v, X.N.big, { kb: 220, up: 320, stag: 0.8, heavy: 1, dir: Math.sign(v.body.x - x) || f0 });
      S.shake(7), S.snd("thud", 0.8);
    } });
  },

  // 월광 관통: 웅크렸다 앞으로 꿰뚫고 지나가, 멈춰 돌아서며 크게 그어 내린 초승달 검기가 지나온 길을 거슬러 날아가 꿰뚫린 적들을 한 번 더 벤다
  "S02+S05": (S, X) => {
    const { p, sc } = S, dir = p.facing, x0 = p.cx, passed = new Set();
    HERO.skPose(p, [["ch", 0, 0.1], ["ds", 1, 0.3], ["h2", 1, 0.06], ["h2", 3, 0.14], ["h2", 5, 0.16]]);
    p.iframes = Math.max(p.iframes, 0.6);
    p.weapons?.interrupt?.();
    SKF.dust(sc, p.cx, p.body.y, 3, { dir: -dir });
    S.later(100, () => {
      SKF.speed(sc, p, 0.3, { el: S.el }), S.snd("dash");
      p.body.onGround && SKF.dust(sc, p.cx - dir * 4, p.body.y, 5, { dir: -dir, sp: 1.4 });
      S.K.ent({ dur: 0.3, upd: () => {
        (p.body.vx = dir * 620), (p.body.vy = 0), (p.facing = dir);
        for (const t of S.K.tin(p.cx + dir * 8, p.cy, 18)) {
          if (passed.has(t)) continue;
          passed.add(t), S.hit(t, X.N.md, { kb: 0, stag: 1.0, dir });
          SKF.cut(sc, t.body.x - dir * 10, t.body.y - t.body.h * 0.5, t.body.x + dir * 14, t.body.y - t.body.h * 0.55, { el: S.el, w: 3, d: 0.3 });
        }
      }, end: () => {
        if (p.dead) return;
        // 돌아서며 그어 내림 → 초승달이 왔던 길로 날아감
        p.body.vx = dir * 60, (p.facing = -dir);
        SKF.dust(sc, p.cx, p.body.y, 6, { dir });
        S.later(60, () => {
          const b = -dir, cy = p.cy - 4;
          SKF.slash(sc, p.cx + b * 4, cy, 30, b > 0 ? -1.6 : PI + 1.6, b > 0 ? 1.3 : PI - 1.3, { el: S.el, w: 10, d: 0.24 });
          S.snd("swingHeavy", 0.9);
          let x = p.cx + b * 10, k = 0;
          const end = x0 - b * 40, hit2 = new Set();
          S.K.ent({ dur: 0.9, upd: (e, dt) => {
            x += b * 520 * dt;
            if ((k += dt) > 0.025) (k = 0), SKF.slash(sc, x, cy, 26, b > 0 ? -1.5 : PI + 1.5, b > 0 ? 1.5 : PI - 1.5, { el: S.el, w: 10, ry: 28, d: 0.16, sweep: 0.2 });
            for (const t of S.K.tin(x, cy, 22)) if (!hit2.has(t)) (hit2.add(t), S.hit(t, passed.has(t) ? X.N.hv * 1.4 : X.N.md, { kb: 160, stag: 0.6, dir: b }), passed.has(t) && SKF.cut(sc, t.body.x - 12, t.body.y - t.body.h, t.body.x + 12, t.body.y, { el: S.el, w: 4, split: 1, d: 0.3 }));
            (x - end) * b > 0 && (e.t = 0);
          } });
        });
      } });
    });
  },
};
