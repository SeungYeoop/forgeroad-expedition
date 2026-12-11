// 역할 틀 (품질 계획 ③ 3-4~, 2026-12-05) — 그래스메어에서 만든 결투 두뇌를 공용으로 뽑은 것
//   종마다 설정만 쓴다: duel(e, A, C) — C = {
//     keep: [lo, hi] 평소 거리 · fly: 나는 것 · air: 땅에 안 닿아도 기술 고름(물·떠 있는 것) · alt: 나는 높이 · idle: wander/hover 옵션 · hide: 숨어 기다림(매복)
//     seen: 알아챌 때 동작 이름 · seenSound · hideAnim: 숨은 동작 · stance: 싸우는 중 서 있기·걷기 동작(방패 세움 등)
//     moves: { 이름: { w(c) 점수(0 = 못 씀), cd: [a, b] 대기(시작할 때 건다), kind: "melee" | "ranged", *run(K, c) } }
//     react: { behind · spam · cast · close: 기술 이름 } — 등 뒤에 붙음 / 같은 공격만 3번 / 시전 / 바짝 붙음
//     low: *run(K) 체력 30%에 한 번 (lowAt 바꿀 수 있음) · posture: { at, sfx, *run(K) } 정예 자세 바꾸기
//   }
//   공격 블록(K.*)은 늘 예고(최소 0.32초) → 짧은 판정(기본 0.12초) → 빈틈. 판정은 모두 playerInRect (측정 봇이 피할 수 있게, 사람도 같은 상자)
import { SPECS } from "./core.js";
import { DT, read, choose, ready, cool, used, turn, free, dirTo, armor, hop, land, wander, hover, notice, menace, groundY, hitFoes, live, footwork, summon as bSummon } from "./bkit.js";

// 그림에 있는 첫 동작 이름 (없으면 마지막 것)
export const an = (e, ...names) => {
  const a = SPECS[e.def.id]?.anims ?? {};
  for (const n of names) if (n && a[n]) return n;
  return names[names.length - 1];
};
// 동작을 정한 초에 맞춰 한 번 재생 (장수 / 초 = fps)
const fit = (e, A, name, sec) => {
  const d = SPECS[e.def.id]?.anims?.[name];
  return A.once(name, d ? Math.max(2, d[0] / Math.max(0.05, sec)) : void 0), sec;
};
const front = (e, fw, back = 0) => (e.facing > 0 ? e.cx + back : e.cx - fw - back);

// ── 근접 한 방 ── o: tele · wind · atk · rec · recT(빈틈 초) · fw · fh · back · up(위로 띄움 px/s) · dash · mult · knock · el · st · win · late(더 버팀) · sound · fx · onHit · launch
export function* strike(e, A, o = {}) {
  A.face(), A.stop(1);
  const tl = Math.max(0.32, o.tele ?? 0.4);
  A.tele(tl + (o.late ?? 0));
  yield fit(e, A, an(e, o.wind, "wind"), tl);
  if (o.late) (A.hold(an(e, o.wind, "wind"), 99), yield o.late);
  A.once(an(e, o.atk, "atk"));
  o.dash && (e.body.vx = e.facing * o.dash);
  o.lift && (e.body.vy = -o.lift);
  A.sound(o.sound ?? "swing", o.vol ?? 0.55);
  let hit = !1;
  const fw = o.fw ?? 26, fh = o.fh ?? 22;
  for (let t = 0; t < (o.win ?? 0.12); t += DT) {
    if (!hit && e.playerInRect(front(e, fw, o.back ?? 0), e.body.y - fh - (o.y ?? 0), fw, fh)) {
      hit = !0;
      e.hit(o.mult ?? 1, o.block !== !1, o.el, o.st, o.knock ?? 1);
      o.up && (A.p.body.vy = -o.up);
      A.burst("spark", fw * 0.6, -fh * 0.6, 5, o.tint ?? 0xfff0c0);
      o.onHit?.();
    }
    o.foes && hitFoes(e, front(e, fw), e.body.y - fh, fw, fh, 0.3, { done: (o._done ??= new Set()) });
    yield 0;
  }
  A.stop(0.6);
  o.fx === "slash" && A.fxSlash(fw * 0.5, -fh * 0.5, 0.55, o.tint ?? 0xf0f0e0);
  o.fx === "heavy" && A.fxHeavy(fw * 0.5, -fh * 0.5, 0.6, o.tint ?? 0xf0f0e0);
  o.after && (yield* o.after(hit));
  A.play(an(e, o.rec, "rec", "idle"));
  yield o.recT ?? 0.6;
  return hit;
}
// ── 둘레 터짐 (내려찍기 · 발구르기 · 몸 터뜨림) ── o: r · h · fwd · ground(땅 위만) · tele · wind · atk · rec · recT · mult · st · el · tint · shake
export function* area(e, A, o = {}) {
  A.face(), A.stop(1);
  const tl = Math.max(0.4, o.tele ?? 0.55);
  A.tele(tl);
  yield fit(e, A, an(e, o.wind, "wind"), tl);
  A.once(an(e, o.atk, "atk"));
  yield 0.05;
  const r = o.r ?? 50, x = e.cx + e.facing * (o.fwd ?? 0), y = e.body.y;
  e.host.fx.anim("ring", x, y - 3, { scale: (r / 26) * 1.1, tint: o.tint ?? 0xe8d8b0 });
  e.host.fx.burst("dust", x, y - 2, 10, o.dust ?? 0xb8a888);
  A.shake(o.shake ?? 3), A.sound(o.sound ?? "thud", 0.7);
  let hit = !1;
  for (let t = 0; t < (o.win ?? 0.1); t += DT) {
    !hit && (!o.ground || A.p.body.onGround) && e.playerInRect(x - r, y - (o.h ?? 26), r * 2, o.h ?? 26) && ((hit = !0), e.hit(o.mult ?? 1.1, !1, o.el, o.st, o.knock ?? 1.2));
    yield 0;
  }
  o.foes && hitFoes(e, x - r, y - (o.h ?? 26), r * 2, o.h ?? 26, 0.3);
  o.after && (yield* o.after(hit, x, y));
  A.play(an(e, o.rec, "rec", "idle"));
  yield o.recT ?? 0.8;
  return hit;
}
// ── 발밑에서 솟음 (뿌리 · 가시 · 얼음 · 불기둥) ── 내 발밑에 낌새(흙 부스러기 · 빛)가 tele초 → 솟음. o: n 연속(다음 것은 앞으로) · gap · col · el · st · h · w · mult
export function* spike(e, A, o = {}) {
  A.face(), A.stop(1);
  const tl = Math.max(0.45, o.tele ?? 0.55), host = e.host;
  A.tele(tl);
  A.once(an(e, o.wind, "cast", "wind"));
  const p = A.p, n = o.n ?? 1, xs = [];
  for (let k = 0; k < n; k++) xs.push(p.cx + (p.body.vx ?? 0) * 0.15 + k * (o.gap ?? 34) * (Math.sign(p.cx - e.cx) || 1));
  for (let t = 0; t < tl; t += DT) {
    for (const x of xs) Math.random() < 0.12 + t * 0.5 && host.fx.burst(o.tell ?? "chunk", x + (Math.random() - 0.5) * 14, groundY(e, x) - 1, 1, o.tellC ?? 0x6a5038);
    yield 0;
  }
  A.once(an(e, o.atk, "atk"));
  for (const [k, x] of xs.entries()) {
    const gy = groundY(e, x), h = o.h ?? 28, w = o.w ?? 18;
    pillar(host, x, gy, h, o.col ?? [0x1a120a, 0x4e3c2a, 0x725a40, 0x96805e]);
    A.sound(o.sound ?? "thud", 0.45), A.shake(1);
    let hit = !1;
    for (let t = 0; t < 0.12; t += DT) (!hit && e.playerInRect(x - w / 2, gy - h, w, h) && ((hit = !0), e.hit(o.mult ?? 1, !1, o.el ?? "earth", o.st, 0.6), (A.p.body.vy = Math.min(A.p.body.vy, -(o.up ?? 200))))), yield 0;
    k < n - 1 && (yield o.step ?? 0.12);
  }
  A.play(an(e, o.rec, "rec", "idle"));
  yield o.recT ?? 0.55;
}
// 솟는 가시 그림 (도트 삼각, 색 4단계)
export function pillar(host, x, gy, h, C) {
  const g = host.add.graphics().setDepth(14);
  let t = 0;
  const draw = (k) => {
    g.clear();
    const H = Math.round(h * k), w = 5;
    if (H < 2) return;
    g.fillStyle(C[0], 1).fillTriangle(x - w - 1, gy + 1, x + w + 1, gy + 1, x, gy - H - 2);
    g.fillStyle(C[2], 1).fillTriangle(x - w, gy, x + w, gy, x, gy - H);
    g.fillStyle(C[3], 1).fillTriangle(x - w + 2, gy, x, gy, x, gy - H + 2);
    g.fillStyle(C[1], 1).fillRect(x + 1, gy - H * 0.6, 2, H * 0.5);
  };
  const ev = host.time.addEvent({ delay: 16, loop: !0, callback: () => { t += 0.016; draw(t < 0.1 ? t / 0.1 : t < 0.35 ? 1 : Math.max(0, 1 - (t - 0.35) / 0.15)); t > 0.5 && (ev.remove(), g.destroy()); } });
}
// ── 돌진 ── 예고 tele → 달림(지나치면 past초 더) → 벽에 박으면 어지러움 stunT · 아니면 미끄러져 멈춤. o: v · dur · fw · fh · mult · knock · up · run · wind · stun · rec · recT · foes
export function* rush(e, A, o = {}) {
  A.face(), A.stop(1);
  const tl = Math.max(0.45, o.tele ?? 0.6), W = e.host.world, M = e.fz.mem;
  A.tele(tl);
  const n0 = e._hitLog?.length ?? 0;
  A.once(an(e, o.wind, "wind"), void 0);
  for (let t = 0; t < tl; t += DT) {
    armor(e, DT * 2);
    Math.random() < 0.15 && A.burst("dust", 14, -2, 1, o.dust ?? 0x8a7058);
    // 예고 중 버팀: 3타에 깨짐
    if (o.brace !== !1 && (e._hitLog?.length ?? 0) - n0 >= 3) {
      used(e, "braceBreak");
      A.sound("breakHit", 0.8), A.shake(2);
      A.play(an(e, "stagger", "hurt"));
      yield 0.7;
      return "broken";
    }
    yield 0;
  }
  A.play(an(e, o.run, "charge", "move"), o.runFps ?? 16);
  A.sound(o.sound ?? "dash", 0.7);
  const dir = e.facing, done = new Set();
  let hit = !1, wall = !1, past = 0;
  for (let t = 0; t < (o.dur ?? 1.3) && past < (o.past ?? 0.35); t += DT) {
    e.body.vx = dir * (o.v ?? 300);
    e.facing = dir;
    armor(e, DT * 2);
    Math.sign(A.dx) !== dir && (past += DT);
    Math.random() < 0.35 && A.burst("dust", -12, -2, 1, o.dust ?? 0x8a7058);
    const fw = o.fw ?? 26, fh = o.fh ?? 24;
    !hit && e.playerInRect(front(e, fw, -10), e.body.y - fh, fw + 10, fh) && ((hit = !0), e.hit(o.mult ?? 1.1, !0, o.el, o.st, o.knock ?? 2), o.up && (A.p.body.vy = -o.up), A.shake(2));
    o.foes !== !1 && hitFoes(e, front(e, fw), e.body.y - fh, fw, fh, 0.3, { done, knock: 2 });
    if (A.ground && (W.wallAhead(e.body, dir) || e.body.hitWall)) { wall = !0; break; }
    if (A.ground && W.ledgeAhead(e.body, dir) && !o.overLedge) break;
    yield 0;
  }
  if (wall && o.stun !== !1) {
    used(e, "wallStun");
    e.body.vx = -dir * 60;
    A.shake(3), A.sound("thud", 0.9), e.host.fx.burst("chunk", e.cx + dir * 14, e.body.y - 12, 6, 0x8a8478);
    M.dizzy = 1;
    A.play(an(e, o.stunAnim, "stun", "hurt"));
    for (let t = 0; t < (o.stunT ?? 1.6); t += 0.3) (A.burst("spark", 8, -22, 2, 0xfff080), yield 0.3);
    M.dizzy = 0;
    return "wall";
  }
  for (let t = 0; t < 0.3; t += DT) (A.stop(0.12), Math.random() < 0.5 && A.burst("dust", 8, -2, 1, o.dust ?? 0x8a7058), yield 0);
  A.stop(1);
  A.play(an(e, o.rec, "rec", "idle"));
  yield o.recT ?? 0.9;
  return hit ? "hit" : "miss";
}
// ── 뛰어 덮치기 ── 웅크림 tele → 포물선으로 플레이어 자리(또는 너머) → 착지 판정 0.12초. o: over(머리 너머로) · vy · r · mult · st · crouch · air · land · recT
export function* pounce(e, A, o = {}) {
  A.face(), A.stop(1);
  const tl = Math.max(0.35, o.tele ?? 0.42);
  A.tele(tl);
  yield fit(e, A, an(e, o.crouch, "crouch", "wind"), tl);
  A.once(an(e, o.air, "leap", "atk"));
  A.sound(o.sound ?? "dash", 0.55);
  const d = dirTo(A), dist = Math.abs(A.dx) + (o.over ?? 0), vy = o.vy ?? 440, T = (2 * vy) / 1100;
  e.body.vy = -vy;
  const vx = d * Math.min(o.maxV ?? 380, dist / Math.max(0.3, T));
  e.facing = d;
  yield 0.08;
  let hit = !1;
  for (let t = 0; t < 1.4 && !A.ground; t += DT) {
    e.body.vx = vx;
    // 몸으로 부딪힘 (o.body)
    o.body && !hit && e.playerInRect(e.cx - 14, e.body.y - 26, 28, 26) && ((hit = !0), e.hit(o.mult ?? 1, !0, o.el, o.st, o.knock ?? 1));
    yield 0;
  }
  A.stop(1);
  A.burst("dust", 0, -2, 6, o.dust ?? 0x9a8a6a), A.sound("thud", 0.5);
  const r = o.r ?? 26;
  for (let t = 0; t < 0.12; t += DT) (!hit && e.playerInRect(e.cx - r, e.body.y - 22, r * 2, 24) && ((hit = !0), e.hit(o.mult ?? 1, !0, o.el, o.st, o.knock ?? 1.4))), yield 0;
  A.face();
  A.play(an(e, o.land, "rec", "idle"));
  yield o.recT ?? 0.6;
  return hit;
}
// ── 쏘기 ── 예고 → n발 (박자 gaps) 겨눔. o: sprite · speed · g · n · gaps · spread · aim(높이 목록) · mult · el · st · ox · oy · tele · wind · atk · recT · lead
export function* volley(e, A, o = {}) {
  A.face(), o.move || A.stop(1);
  const tl = Math.max(0.35, o.tele ?? 0.45);
  A.tele(tl);
  yield fit(e, A, an(e, o.wind, "aim", "wind"), tl);
  const n = o.n ?? 1, H = o.aim ? [...o.aim].sort(() => Math.random() - 0.5) : null;
  for (let k = 0; k < n; k++) {
    A.once(an(e, o.atk, "shoot", "atk"));
    A.face();
    const p = A.p, ox = e.cx + e.facing * (o.ox ?? 10), oy = e.body.y - (o.oy ?? 16);
    const tx = p.cx + (p.body.vx ?? 0) * (o.lead ?? 0), ty = p.body.y - (H ? H[k % H.length] : 12);
    const base = Math.atan2(ty - oy, tx - ox), m = o.fan ?? 1;
    for (let j = 0; j < m; j++) {
      const a = base + (m > 1 ? (j - (m - 1) / 2) * (o.spread ?? 0.2) : 0);
      A.shoot({ sprite: o.sprite ?? "p_orb", speed: o.speed ?? 260, gravity: o.g ?? 0, life: o.life ?? 2, radius: o.radius ?? 5, trail: o.trail }, ox, oy, a, o.mult ?? 0.7, { el: o.el ?? "phys", st: o.st, opts: { scale: o.scale ?? 1, tint: o.tint, onDone: o.onDone } });
    }
    A.sound(o.sound ?? "shoot", 0.45);
    k < n - 1 && (yield (o.gaps ? o.gaps[k % o.gaps.length] : 0.3) + Math.random() * (o.jitter ?? 0.1));
  }
  A.play(an(e, o.rec, "rec", "idle"));
  yield o.recT ?? 0.6;
}
// ── 포물선 던지기 ── 돌 · 덩이 · 씨앗 (땅에 떨어진 자리에서 burst/zone). o: sprite · g · mult · el · st · n · gap · scale · radius · onLand(x, y) · foes
export function* toss(e, A, o = {}) {
  A.face(), A.stop(1);
  const tl = Math.max(0.4, o.tele ?? 0.5);
  A.tele(tl);
  yield fit(e, A, an(e, o.wind, "throw", "wind"), tl);
  for (let k = 0; k < (o.n ?? 1); k++) {
    A.once(an(e, o.atk, "throw", "atk"));
    yield 0.08;
    const p = A.p, ox = e.cx + e.facing * (o.ox ?? 8), oy = e.body.y - (o.oy ?? 20), g = o.g ?? 560;
    const tx = p.cx + (p.body.vx ?? 0) * 0.25 + (k ? (Math.random() - 0.5) * (o.spread ?? 50) : 0), T = Math.max(0.45, Math.min(0.95, Math.abs(tx - ox) / 250));
    A.shoot({ sprite: o.sprite ?? "p_rock", speed: 0, gravity: g, life: 2.6, radius: o.radius ?? 6 }, ox, oy, 0, o.mult ?? 0.9, {
      el: o.el ?? "phys", st: o.st,
      opts: {
        vx: (tx - ox) / T, vy: (p.body.y - 10 - oy - 0.5 * g * T * T) / T, scale: o.scale ?? 1.2, tint: o.tint,
        onDone: (pr) => {
          e.host.fx.burst("chunk", pr.x, pr.y, 5, o.chunk ?? 0x8a8478);
          o.foes !== !1 && live(e) && hitFoes(e, pr.x - 18, pr.y - 26, 36, 30, 0.3);
          o.onLand?.(pr.x, pr.y);
        },
      },
    });
    A.sound(o.sound ?? "swing", 0.5);
    yield o.gap ?? 0.25;
  }
  A.play(an(e, o.rec, "rec", "idle"));
  yield o.recT ?? 0.6;
}
// ── 나는 것: 위에 멈춰 겨눔 → 곧장 내리꽂음 → 빗나가면 땅에 박혀 버둥(빈틈) ── o: tele · v · mult · st · el · stuckT
export function* plunge(e, A, o = {}) {
  A.face();
  e.body.vx *= 0.2, e.body.vy *= 0.2;
  const tl = Math.max(0.4, o.tele ?? 0.45);
  A.tele(tl);
  for (let t = 0; t < tl; t += DT) (e.body.vx *= 0.8, e.body.vy *= 0.8, A.play(an(e, o.wind, "aim", "wind")), yield 0);
  A.once(an(e, o.atk, "dive", "atk"));
  A.sound(o.sound ?? "dash", 0.5);
  const p = A.p, dx = p.cx - e.cx, dy = p.body.y - 8 - e.body.y, L = Math.hypot(dx, dy) || 1, v = o.v ?? 380;
  let hit = !1;
  for (let t = 0; t < 0.9; t += DT) {
    e.body.vx = (dx / L) * v, e.body.vy = (dy / L) * v;
    !hit && e.playerInRect(e.cx - 12, e.body.y - 22, 24, 24) && ((hit = !0), e.hit(o.mult ?? 1, !0, o.el, o.st, o.knock ?? 0.8));
    if (hit || groundY(e, e.cx) - e.body.y < 6) break;
    yield 0;
  }
  if (!hit) {
    used(e, "stuck");
    e.body.vx = e.body.vy = 0;
    A.burst("dust", 0, -2, 6, 0x9a8a6a), A.sound("thud", 0.5);
    A.play(an(e, o.stuck, "stuck", "hurt"));
    for (let t = 0; t < (o.stuckT ?? 1); t += DT) (e.body.vx = e.body.vy = 0, yield 0);
  } else e.body.vy = -200;
  yield 0.3;
}
// ── 나는 것: 옆으로 스쳐 지나감 ── o: tele · v · mult
export function* strafe(e, A, o = {}) {
  A.face();
  const tl = Math.max(0.34, o.tele ?? 0.36), d = dirTo(A);
  A.tele(tl);
  for (let t = 0; t < tl; t += DT) (e.body.vx = -d * 60, e.body.vy *= 0.8, A.play(an(e, o.wind, "wind")), yield 0);
  A.once(an(e, o.atk, "atk"));
  A.sound("dash", 0.4);
  const ty = A.p.body.y - 14;
  let hit = !1;
  for (let t = 0; t < 0.5; t += DT) {
    e.body.vx = d * (o.v ?? 330), e.body.vy = (ty - e.body.y) * 6;
    !hit && e.playerInRect(e.cx - 14, e.body.y - 20, 28, 22) && ((hit = !0), e.hit(o.mult ?? 0.9, !0, o.el, o.st, 0.8));
    yield 0;
  }
  e.body.vy = -160;
  yield 0.4;
}
// ── 끊을 수 있는 시전 (부르기 · 치유 · 강화) ── 맞으면 끊김. 돌려주는 값 = 끝까지 했는가
export function* channel(e, A, o = {}) {
  A.face(), A.stop(1);
  const tl = o.tele ?? 0.9, n0 = e._hitLog?.length ?? 0;
  A.tele(tl);
  A.play(an(e, o.anim, "cast", "wind"));
  armor(e, 0);
  e.fz.armorT = 0;
  for (let t = 0; t < tl; t += DT) {
    Math.random() < 0.3 && A.burst(o.fx ?? "glow", (Math.random() - 0.5) * 30, -10 - Math.random() * 20, 1, o.col ?? 0xfff0a0);
    if ((e._hitLog?.length ?? 0) > n0) {
      used(e, "cut");
      A.play(an(e, "stagger", "hurt"));
      yield 0.5;
      return !1;
    }
    yield 0;
  }
  return !0;
}
// 가까운 동료 (나 빼고)
export const allies = (e, r = 220) => e.host.enemies.filter((o) => o !== e && live(o) && o.def.foe && Math.abs(o.cx - e.cx) < r && Math.abs(o.body.y - e.body.y) < 120);

// ══ 결투 고리 ══
export function* duel(e, A, C) {
  const M = e.fz.mem, moves = C.moves;
  const K = {
    e, A, M,
    strike: (o) => strike(e, A, o), area: (o) => area(e, A, o), spike: (o) => spike(e, A, o), rush: (o) => rush(e, A, o),
    pounce: (o) => pounce(e, A, o), volley: (o) => volley(e, A, o), toss: (o) => toss(e, A, o), plunge: (o) => plunge(e, A, o),
    strafe: (o) => strafe(e, A, o), channel: (o) => channel(e, A, o), summon: (o) => bSummon(e, A, o),
    an: (...n) => an(e, ...n),
    // 뒤로 물러나기 (반응)
    *hopBack(v = 200) {
      used(e, "hopBack");
      A.face();
      if (C.fly) {
        for (let t = 0; t < 0.4; t += DT) (A.flyTo(e.cx - dirTo(A) * 120, A.p.body.y - (C.alt ?? 80), e.speed * 2), yield 0);
        return;
      }
      hop(e, -dirTo(A), v, 260);
      A.play(an(e, "leap", "move"));
      yield* land(e, A);
      A.face();
    },
  };
  for (const k of Object.keys(moves)) cool(e, k, ...(moves[k].first ?? [0.3, 1]));
  for (;;) {
    // 평소
    if (!e.aggro) {
      if (C.hide) (M.hidden = 1), A.play(an(e, C.hideAnim ?? "hide", "dormant", "perch", "idle")), A.stop(1), yield 0.1;
      else if (C.fly) yield* hover(e, A, C.idle ?? {});
      else yield* wander(e, A, C.idle ?? {});
      continue;
    }
    if (!M.seen) {
      M.hidden = 0;
      yield* notice(e, A, { anim: C.seen && an(e, C.seen, "wind"), sound: C.seenSound, after: 0.15 });
      continue;
    }
    const c = read(e, A);
    c.behind = Math.sign(A.dx) !== e.facing && c.d < (C.behindD ?? 48) && c.ay < 40;
    // 자세 바꾸기 (정예) · 체력 30% 행동
    if (C.posture && !M.posed && c.hp < (C.posture.at ?? 0.5)) {
      M.posed = 1;
      used(e, "posture");
      C.posture.sfx && (e.fz.sfx = C.posture.sfx);
      yield* C.posture.run(K, c);
      continue;
    }
    if (C.low && !M.low && c.hp < (C.lowAt ?? 0.3) && (C.fly || A.ground)) {
      M.low = 1;
      used(e, "low");
      yield* C.low(K, c);
      continue;
    }
    // 반응
    const R = C.react ?? {};
    const rk = (c.behind && R.behind) || (c.spam >= 3 && R.spam) || (c.pCast && R.cast) || (c.d < (C.closeD ?? 34) && c.ay < 40 && R.close) || null;
    if (rk && ready(e, "r_" + rk) && (moves[rk] || rk === "hopBack")) {
      cool(e, "r_" + rk, ...(C.reactCd ?? [1.6, 2.6]));
      if (rk === "hopBack") yield* K.hopBack();
      else (used(e, rk), moves[rk].cd && cool(e, rk, ...moves[rk].cd), yield* moves[rk].run(K, c));
      free(e);
      continue;
    }
    // 고르기
    const opts = {};
    for (const [k, m] of Object.entries(moves)) opts[k] = (C.fly || C.air || A.ground || m.air) && ready(e, k) ? Math.max(0, m.w(c, K) || 0) : 0;
    const pick = choose(e, opts);
    if (pick) {
      const kind = moves[pick].kind ?? "melee";
      if (!turn(e, kind)) {
        yield* menace(e, A, { keep: (C.keep?.[1] ?? 90) + 20, alt: C.alt });
        continue;
      }
      used(e, pick);
      moves[pick].cd && cool(e, pick, ...moves[pick].cd);
      yield* moves[pick].run(K, c);
      free(e, kind);
      A.play(an(e, "idle"));
      yield C.gap ?? 0.12;
      continue;
    }
    // 거리 잡기
    const [lo, hi] = C.keep ?? [0, 40];
    if (C.fly) {
      // 나는 것: 맴돌기 빠르기 · 반지름이 개체마다 · 가끔 훅 파고들었다 빠지기 · 높이 바꾸기 (12/11)
      M.ph = (M.ph ?? Math.random() * 6) + DT * (M.phK ??= 0.7 + Math.random() * 0.8);
      (M.dartT = (M.dartT ?? 1 + Math.random() * 2) - DT) <= 0 && ((M.dartT = 1.6 + Math.random() * 2.4), (M.dart = 0.28), (M.altO = (Math.random() - 0.5) * 50));
      const side = Math.sign(e.cx - A.p.cx) || 1, dart = (M.dart = Math.max(0, (M.dart ?? 0) - DT)) > 0;
      A.play(an(e, "move", "idle"));
      if (dart) A.flyTo(A.p.cx + side * lo * 0.6, A.p.body.y - (C.alt ?? 80) * 0.6, e.speed * 2);
      else A.flyTo(A.p.cx + side * ((lo + hi) / 2 + Math.sin(M.ph * 0.7) * 26) + Math.sin(M.ph * 1.3) * 22, A.p.body.y - (C.alt ?? 80) - (M.altO ?? 0) + Math.cos(M.ph * 2) * 12, e.speed * (0.8 + Math.sin(M.ph * 0.9) * 0.3));
      A.face();
      yield 0;
    } else yield* footwork(e, A, { lo, hi, move: an(e, C.stance, "move"), idle: an(e, C.stance, "idle"), leap: an(e, "leap", C.stance, "move") });
  }
}
