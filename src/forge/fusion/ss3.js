// 스킬+스킬 조합책 3 (5단계 SS): 발도 · 받아치기 · 도약베기 · 갈고리 사슬 · 전투 함성 줄 75쌍 — 형식은 ss1.js와 같다
const PI = Math.PI;
const D = (S) => S.p.facing;
const lowOf = (S, r = 260) => S.K.near(S.p.cx, S.p.cy, r, 8).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
const nearT = (S, r = 240) => S.K.near(S.p.cx, S.p.cy, r, 1)[0];
const up = (X, t, v = -480) => X.canMove(t) && (t.body.vy = v);
const cutAt = (S, X, x, y, d, m) => X.swing(S, x, y, d > 0 ? -1.3 : PI + 1.3, d > 0 ? 1.1 : PI - 1.1, { r: 30, ms: 120, m, scale: 1.5 });
const chainLine = (S, X, getA, getB, dur) => { const g = S.sc.add.graphics().setDepth(27.4); S.K.ent({ dur, upd: () => { const a = getA(), b = getB(); g.clear().lineStyle(2, 0x9a9aa6, 1).lineBetween(a.x, a.y, b.x, b.y); for (let i = 1; i < 8; i++) g.fillStyle(0xc8c8d0, 1).fillRect(a.x + ((b.x - a.x) * i) / 8 - 1, a.y + ((b.y - a.y) * i) / 8 - 1, 2, 2); g.fillStyle(0xd8d8e0, 1).fillRect(b.x - 2, b.y - 2, 4, 4); }, end: () => g.destroy() }); };
// 발도 자세 (멈추고 빛이 모임) → ms 뒤 fn
const stance = (S, ms, fn) => { S.p.body.vx = 0; S.p.iframes = Math.max(S.p.iframes, ms / 1000 + 0.1); S.puff("glowp", S.p.cx, S.p.cy, 8, "light"); S.K.ent({ dur: ms / 1000, upd: () => (S.p.body.vx = 0) }); S.later(ms, fn); };
const flashCam = (S) => S.sc.cameras.main.flash(70, 255, 255, 255);
// 받아치기: 막으면 ok(at), 끝까지 못 막으면 miss()
const guard = (S, X, dur, ok, miss, o = {}) => { let got = 0; S.parry({ dur, n: o.n ?? 1, m: o.m ?? 0, counter: o.counter ?? 0, block: (at, dmg) => { got = 1; at && X.alive(at) && (S.p.facing = Math.sign(at.body.x - S.p.cx) || D(S)); ok(at && X.alive(at) ? at : null, dmg); }, end: () => got || miss?.() }); };
// 이빨 덫 그 적 발밑에
const trapUnder = (S, X, t) => X.trapAt(S, t.body.x, { gy: t.body.y });
// 사슬 갈고리를 (x, y) 쪽으로 던져 처음 걸린 적 (그림은 날아가는 사슬)
const hookTo = (S, X, ang, len, cb) => {
  const g = S.sc.add.graphics().setDepth(27.4);
  let u = 0, t = null;
  S.K.ent({ dur: 0.2, upd: (e, dt) => {
    u = Math.min(1, u + dt / 0.14);
    const c = X.me(S), ex = c.x + Math.cos(ang) * len * u, ey = c.y + Math.sin(ang) * len * u;
    g.clear().lineStyle(2, 0x9a9aa6, 1).lineBetween(c.x, c.y, ex, ey).fillStyle(0xd8d8e0, 1).fillRect(ex - 2, ey - 2, 4, 4);
    t = S.K.tin(ex, ey, 14)[0] ?? null;
    if (t || u >= 1) e.t = 0;
  }, end: () => { g.destroy(); cb(t); } });
};

export const SS3 = {
  // ══ 발도 줄 ══
  "S08+S08": { n: "십자 일섬", d: "숨을 길게 고른 뒤 흰 섬광 두 줄을 X자로 그어, 겹친 자리의 적을 크게 벤다",
    f: (S, X) => stance(S, 520, () => { const d = D(S), c = X.me(S), L = 150; X.cut(S, c.x, c.y - 40, c.x + d * L, c.y + 30, X.N.big, { w: 5 }); S.later(90, () => X.cut(S, c.x, c.y + 30, c.x + d * L, c.y - 40, X.N.big, { w: 5 })); flashCam(S); S.shake(5); }) },
  "S08+S09": { n: "후의 선", d: "막는 자세로 숨을 고르다, 그사이 공격이 들어오면 막아 내며 그 쪽으로 곧바로 섬광 일섬을 긋는다 (아무도 안 오면 끝에 앞으로 긋는다)",
    f: (S, X) => guard(S, X, 0.7, (at) => { const c = X.me(S), a = at ? Math.atan2(X.ty(at) - c.y, X.tx(at) - c.x) : X.fwd(S); X.cut(S, c.x, c.y, c.x + Math.cos(a) * 170, c.y + Math.sin(a) * 170, X.N.huge, { w: 5 }); flashCam(S); }, () => { const c = X.me(S); X.cut(S, c.x, c.y, c.x + D(S) * 150, c.y, X.N.big); }) },
  "S08+S10": { n: "비스듬한 낙섬", d: "뛰어오른 꼭대기에서 숨을 고른 뒤, 앞쪽 땅까지 비스듬한 흰 섬광이 되어 내리긋는다",
    f: (S, X) => { S.p.body.vy = -500; S.snd("jump"); S.later(300, () => stance(S, 260, () => { const c = X.me(S), d = D(S); let x1 = c.x + d * 150, y1 = X.gnd(S, x1, c.y + 200); X.moveTo(S, x1, y1) || ((x1 = c.x), (y1 = X.gnd(S, c.x, c.y + 200)), X.moveTo(S, x1, y1)); X.cut(S, c.x, c.y, x1, y1 - 14, X.N.huge, { w: 5 }); S.ghost(c.x, c.y + 10, d < 0, 400); flashCam(S); S.shake(4); })); S.K.ent({ dur: 0.56, upd: (e) => e.t < 0.26 && (S.p.body.vy = 0) }); } },
  "S08+S11": { n: "사슬 일섬", d: "사슬을 앞으로 길게 던져 팽팽히 당긴 뒤, 그 사슬 줄 전체가 흰 섬광으로 번뜩이며 줄에 닿은 적을 모두 벤다",
    f: (S, X) => { const c = X.me(S), d = D(S), x1 = c.x + d * 190; chainLine(S, X, () => c, () => ({ x: x1, y: c.y }), 0.42); S.K.tin(x1, c.y, 16).forEach((t) => S.hit(t, X.N.lt, { kb: 0, st: { stun: 0.5 } })); stance(S, 380, () => (X.cut(S, c.x, c.y, x1, c.y, X.N.huge, { w: 4, r: 18 }), flashCam(S))); } },
  "S08+S12": { n: "일갈 일섬", d: "숨을 고르며 낮게 일갈하면 소리 물결에 둘레 적이 겁에 질려 굳고, 이어 굳은 적들을 향해 섬광 일섬을 긋는다",
    f: (S, X) => { const ts = X.roar(S, S.p.cx, S.p.cy, 110, { m: 0, fear: 1.2 }); S.p.buff("atk", 8, 0.3, "berserk", "전투 함성"); stance(S, 400, () => { const c = X.me(S); (ts.length ? ts : [null]).slice(0, 4).forEach((t, i) => S.later(i * 70, () => { const a = t && X.alive(t) ? Math.atan2(X.ty(t) - c.y, X.tx(t) - c.x) : X.fwd(S); X.cut(S, c.x, c.y, c.x + Math.cos(a) * 160, c.y + Math.sin(a) * 160, X.N.big, { w: 3 }); })); flashCam(S); }); } },
  "S08+S13": { n: "명경지수", d: "숨을 길게 고르는 동안 몸에 금빛이 차오르고, 금빛 섬광 한 줄이 닿는 적마다 별이 터지며 치명타로 벤다",
    f: (S, X) => { for (let i = 0; i < 6; i++) S.later(i * 90, () => S.puff("star", S.p.cx + X.rnd(-12, 12), S.p.cy + X.rnd(-16, 10), 1, "light")); stance(S, 600, () => { const c = X.me(S), x1 = c.x + D(S) * 180; X.cut(S, c.x, c.y, x1, c.y, 0, { pal: [0xfff8c0, 0xffe070, 0xffd040, 0x907020], w: 5 }).forEach((t, i) => S.later(i * 40, () => X.gleam(S, t, X.N.huge, { ms: 140 }))); flashCam(S); }); } },
  "S08+S14": { n: "지맥 일섬", d: "땅을 따라 낮게 섬광을 그으면, 그 줄을 따라 땅이 한꺼번에 갈라지며 바위 가시가 솟는다",
    f: (S, X) => stance(S, 400, () => { const d = D(S), x0 = S.p.cx, gy = S.p.body.y - 6; X.cut(S, x0, gy, x0 + d * 170, gy, X.N.md, { w: 3 }); S.spikes(x0 + d * 20, d, 8, { gap: 20, step: 12, m: X.N.md, st: { stun: 0.6 } }); S.shake(5); }) },
  "S08+S15": { n: "비수 일섬", d: "숨을 고른 뒤 단검 하나를 번개처럼 던져, 단검이 날아간 길이 흰 섬광 한 줄로 남아 그 줄의 적이 베인다",
    f: (S, X) => stance(S, 380, () => { const c = X.me(S), d = D(S); S.daggers({ n: 1, m: X.N.md, speed: 1100, life: 0.3, pierce: 9 }); X.cut(S, c.x, c.y, c.x + d * 300, c.y, X.N.big, { w: 2, r: 12 }); }) },
  "S08+S16": { n: "십자 선풍", d: "몸을 띄워 회전 발차기로 한 바퀴 돌며 칼을 뽑아, 도는 자리에서 위아래 양옆으로 짧은 섬광 넷이 그어진다",
    f: (S, X) => { S.p.body.vy = -360; S.kick({ n: 2, r: 34, m: X.N.lt, up: 360 }); S.later(260, () => { const c = X.me(S); [0, PI / 2, PI, -PI / 2].forEach((a) => X.cut(S, c.x, c.y, c.x + Math.cos(a) * 90, c.y + Math.sin(a) * 90, X.N.hv, { w: 3 })); flashCam(S); }); } },
  "S08+S17": { n: "일렬 발도", d: "앞으로 잔상 넷이 일렬로 나타나 함께 숨을 고르고, 한꺼번에 칼을 뽑아 높이가 다른 섬광 다섯 줄이 겹쳐 그어진다",
    f: (S, X) => { const d = D(S), y = S.p.body.y, xs = [1, 2, 3, 4].map((i) => S.p.cx + d * i * 30); xs.forEach((x) => S.ghost(x, y, d < 0, 900)); stance(S, 450, () => { [S.p.cx, ...xs].forEach((x, i) => X.cut(S, x, y - 14 - i * 5, x + d * 90, y - 14 - i * 5, X.N.lt * 1.4, { w: 2, r: 12 })); flashCam(S); }); } },
  "S08+S18": { n: "천리 일섬", d: "숨을 고르는 동안 칼끝에 빛이 모여, 화면 끝까지 닿는 굵은 흰 섬광을 한 번 쏘아 긋는다",
    f: (S, X) => { const c0 = X.me(S); for (let i = 0; i < 6; i++) S.later(i * 80, () => S.bolt(S.p.cx + D(S) * 60, S.p.cy - 4, S.p.cx + D(S) * 14, S.p.cy - 4, "light", 1, 90)); stance(S, 560, () => { const c = X.me(S); X.cut(S, c.x, c.y - 4, c.x + D(S) * 600, c.y - 4, X.N.huge, { w: 12, r: 22, ms: 420 }); flashCam(S); S.shake(6); }); return c0; } },
  "S08+S19": { n: "섬광 화살", d: "숨을 고른 뒤 화살 다섯을 번개처럼 쏘아, 화살이 지나간 다섯 줄이 흰 섬광으로 남아 적을 벤다",
    f: (S, X) => stance(S, 360, () => { const c = X.me(S); [-2, -1, 0, 1, 2].forEach((k) => { const a = X.fwd(S) + k * 0.16; S.fanShot({ n: 1, ang: a, m: X.N.lt, speed: 1100, life: 0.3 }); X.cut(S, c.x, c.y, c.x + Math.cos(a) * 240, c.y + Math.sin(a) * 240, X.N.md, { w: 2, r: 10 }); }); }) },
  "S08+S20": { n: "덫 일섬", d: "앞 땅에 이빨 덫 둘을 박고 자세를 잡아, 덫이 적을 무는 순간 내 칼끝에서 그 적에게 섬광 일섬이 날아든다",
    f: (S, X) => [50, 100].forEach((dx) => X.trapToss(S, S.p.cx, S.p.cy, S.p.cx + D(S) * dx, { life: 6, snap: (t) => { const c = X.me(S); X.cut(S, c.x, c.y, X.tx(t), X.ty(t), X.N.big, { w: 3 }); } })) },
  "S08+S21": { n: "돌파 일섬", d: "어깨를 앞세워 짧게 들이받아 앞을 비우고 투사체를 지운 뒤, 비워진 앞으로 섬광 일섬을 긋는다",
    f: (S, X) => S.bash({ dur: 0.16, m: X.N.md, kb: 260, end: () => stance(S, 220, () => { const c = X.me(S); X.cut(S, c.x, c.y, c.x + D(S) * 170, c.y, X.N.big); flashCam(S); }) }) },
  "S08+S22": { n: "참수 일섬", d: "섬광 일섬에 닿은 적 가운데 체력이 4분의 1 아래인 적은, 무기가 위에서 떨어져 그대로 목을 친다",
    f: (S, X) => stance(S, 400, () => { const c = X.me(S); X.cut(S, c.x, c.y, c.x + D(S) * 170, c.y, X.N.big).forEach((t) => X.alive(t) && t.hp / t.maxHp <= X.N.exec && X.chop(S, t, { m: X.N.md, ms: 80, reset: 1 })); flashCam(S); }) },
  "S08+S23": { n: "일순 난무", d: "멈춰 숨을 고른 뒤 눈 깜짝할 새 둘레 적들 사이를 모두 지나쳐 제자리로 돌아오면, 지나간 길마다 흰 섬광이 한꺼번에 그어진다",
    f: (S, X) => stance(S, 420, () => { const c = X.me(S), ts = S.K.near(c.x, c.y, 240, 6); let a = c; ts.forEach((t) => { const b = { x: X.tx(t), y: X.ty(t) }; X.cut(S, a.x, a.y, b.x, b.y, X.N.md, { w: 2, r: 12, ms: 360 }); a = b; }); ts.length && X.cut(S, a.x, a.y, c.x, c.y, 0, { w: 2, ms: 360 }); S.ghost(S.p.body.x, S.p.body.y, D(S) < 0, 300); flashCam(S); }) },
  "S08+S24": { n: "섬광 투척", d: "무기를 번개처럼 던지면 날아간 길이 흰 섬광으로 그어지고, 돌아오는 무기가 같은 줄을 한 번 더 벤다",
    f: (S, X) => stance(S, 300, () => { const c = X.me(S), d = D(S); X.cut(S, c.x, c.y, c.x + d * 220, c.y, X.N.hv, { w: 3 }); X.toss(S, c.x + d * 220, c.y, d > 0 ? PI : 0, { speed: 520, life: 0.45, m: X.N.md, scale: 1.7 }); }) },

  // ══ 받아치기 줄 ══
  "S09+S09": { n: "철벽", d: "1.2초 동안 무기를 세워 들어오는 공격을 모두 막고, 막을 때마다 충격 고리가 터져 때린 적을 밀어낸다",
    f: (S, X) => S.parry({ dur: 1.2, n: 6, m: X.N.md, block: () => (S.ring(S.p.cx, S.p.cy, 50, "phys", 300), S.K.tin(S.p.cx, S.p.cy, 60).forEach((t) => S.hit(t, X.N.tick, { kb: 360, dir: Math.sign(t.body.x - S.p.cx) || 1 }))) }) },
  "S09+S10": { n: "받아 넘기", d: "막아 낸 순간 때린 적을 뛰어넘어, 그 등 뒤에 내리 베며 내려선다",
    f: (S, X) => guard(S, X, 0.6, (at) => { const d = at ? Math.sign(at.body.x - S.p.cx) || D(S) : D(S); S.p.facing = d; S.leap({ vx: 260, vy: -420, path: 1, m: X.N.md, land: () => { S.p.facing = -d; cutAt(S, X, S.p.cx, S.p.cy, -d, X.N.big); } }); }, () => S.leap({ vx: 200, vy: -360, m: X.N.md })) },
  "S09+S11": { n: "낚아채기", d: "막아 낸 순간 때린 적에게 사슬 갈고리를 박아 내 앞으로 끌어와 되받아 벤다 — 멀리서 쏜 적도 끌려온다",
    f: (S, X) => guard(S, X, 0.7, (at) => { const t = at ?? X.front(S, 320)[0]; if (!t) return; chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.25); X.canMove(t) && (t.body.x = S.p.cx + D(S) * 24); S.later(200, () => cutAt(S, X, S.p.cx, S.p.cy, D(S), X.N.big)); }, () => S.hook({ m: X.N.md })) },
  "S09+S12": { n: "위압", d: "막아 낸 순간 함성을 터뜨려, 소리 물결에 둘레 적이 겁에 질려 굳고 8초간 힘이 오른다",
    f: (S, X) => guard(S, X, 0.7, () => S.shout({ r: 130, fear: 1.5 }), () => S.shout({ r: 80 })) },
  "S09+S13": { n: "간파", d: "막아 낸 순간 때린 적의 빈틈에 금빛 별이 맺히고, 그 별을 찔러 치명타로 되받는다",
    f: (S, X) => guard(S, X, 0.7, (at) => { const t = at ?? nearT(S, 120); t && X.gleam(S, t, X.N.huge, { ms: 200 }); t && S.later(100, () => X.thrust(S, S.p.cx, S.p.cy, Math.atan2(X.ty(t) - S.p.cy, X.tx(t) - S.p.cx), { len: 34, ms: 60, m: 0 })); }, () => S.focus(1)) },
  "S09+S14": { n: "받아 가르기", d: "막아 낸 순간 무기로 땅을 내려쳐, 때린 적 쪽으로 땅이 갈라지며 바위 가시가 솟는다",
    f: (S, X) => guard(S, X, 0.7, () => (X.slam(S, S.p.cx + D(S) * 10, X.gnd(S, S.p.cx), { h: 40, scale: 1.6, m: X.N.md }), S.crack({ n: 6, m: X.N.hv })), () => S.crack({ n: 3, m: X.N.md })) },
  "S09+S15": { n: "단검 되돌리기", d: "막는 동안 날아온 투사체는 단검으로 바뀌어 온 쪽으로 되날아가고, 덤빈 적에게는 단검 셋을 던진다",
    f: (S, X) => { S.parry({ dur: 0.9, n: 3, m: X.N.lt, block: (at) => at && S.daggers({ n: 3, ang: Math.atan2(X.ty(at) - S.p.cy, X.tx(at) - S.p.cx), spread: 0.15, m: X.N.md }) }); S.K.ent({ dur: 0.9, upd: () => X.eat(S, S.p.cx, S.p.cy, 46, { back: 1, m: X.N.md }) }); } },
  "S09+S16": { n: "받아 차기", d: "막아 낸 순간 몸을 돌려 회전 발차기로 때린 적을 하늘로 걷어찬다",
    f: (S, X) => guard(S, X, 0.6, () => (S.p.body.vy = -260, S.kick({ n: 3, r: 40, m: X.N.hv, up: 560 })), () => S.kick({ n: 2, m: X.N.md })) },
  "S09+S17": { n: "분신 받아치기", d: "막아 낸 순간 내 잔상 셋이 때린 적 둘레에 나타나 한꺼번에 벤다",
    f: (S, X) => guard(S, X, 0.7, (at) => { const t = at ?? nearT(S, 140); if (!t) return; [-1, 1, -2].forEach((s, k) => S.later(k * 50, () => { if (!X.alive(t)) return; const x = t.body.x + s * 26; X.shade(S, x, { dir: -Math.sign(s), y: t.body.y, m: X.N.md }); })); }, () => S.afterimages({ n: 2, hits: 4, m: X.N.lt })) },
  "S09+S18": { n: "되쏘기", d: "막아 낸 순간 때린 쪽으로 화면 끝까지 꿰뚫는 빛줄기를 되쏜다",
    f: (S, X) => guard(S, X, 0.7, (at) => { const c = X.me(S), a = at ? Math.atan2(X.ty(at) - c.y, X.tx(at) - c.x) : X.fwd(S); S.beam(c.x, c.y, a, 560, { m: X.N.huge, w: 8, fade: 340 }); S.shake(4); S.snd("crit"); }, () => S.snipe({ aim: 0, m: X.N.md, w: 4 })) },
  "S09+S19": { n: "되받는 화살비", d: "막아 낸 순간 때린 쪽으로 화살 다섯을 부채꼴로 쏘아 되갚는다",
    f: (S, X) => guard(S, X, 0.7, (at) => S.fanShot({ n: 5, spread: 0.14, ang: at ? Math.atan2(X.ty(at) - S.p.cy, X.tx(at) - S.p.cx) : X.fwd(S), m: X.N.hv, speed: 560 }), () => S.fanShot({ n: 3, m: X.N.md })) },
  "S09+S20": { n: "덫 받아치기", d: "막아 낸 순간 때린 적 발밑에 이빨 덫이 박혀 물어, 2초 동안 묶는다",
    f: (S, X) => guard(S, X, 0.7, (at) => { const t = at ?? nearT(S, 120); t ? (trapUnder(S, X, t), S.hit(t, X.N.md, { kb: 0 })) : X.trapAt(S, S.p.cx + D(S) * 40); }, () => X.trapAt(S, S.p.cx + D(S) * 40)) },
  "S09+S21": { n: "방패 전진", d: "어깨를 앞세워 막는 자세로 천천히 밀고 나가며 투사체를 부수고, 끝에 들이받아 앞의 적을 멀리 날린다",
    f: (S, X) => { S.parry({ dur: 0.7, n: 3, m: X.N.md }); S.K.ent({ dur: 0.7, upd: () => ((S.p.body.vx = D(S) * 120), X.eat(S, S.p.cx + D(S) * 14, S.p.cy, 34)), end: () => S.bash({ dur: 0.14, m: X.N.hv, kb: 560 }) }); } },
  "S09+S22": { n: "응징", d: "막아 낸 순간 때린 적의 목을 무기가 위에서 내려친다 — 체력이 4분의 1 아래면 그대로 끝난다",
    f: (S, X) => guard(S, X, 0.7, (at) => { const t = at ?? nearT(S, 120); t && X.chop(S, t, { m: X.N.big, reset: 1 }); }, () => { const t = nearT(S, 80); t && X.chop(S, t, { m: X.N.md }); }) },
  "S09+S23": { n: "받아 난무", d: "막아 낸 순간 몸이 풀려 둘레 적들 사이를 오가며 난무를 퍼붓는다 (막지 못하면 짧게 끝난다)",
    f: (S, X) => guard(S, X, 0.7, () => S.frenzy({ dur: 1.8, n: 12, m: X.N.lt }), () => S.frenzy({ dur: 0.5, n: 3, m: X.N.lt })) },
  "S09+S24": { n: "받아 던지기", d: "막아 낸 순간 무기를 때린 적에게 던져, 돌며 날아간 무기가 적을 베고 손으로 돌아온다",
    f: (S, X) => guard(S, X, 0.7, (at) => X.toss(S, S.p.cx, S.p.cy, at ? Math.atan2(X.ty(at) - S.p.cy, X.tx(at) - S.p.cx) : X.fwd(S), { back: 1, speed: 480, scale: 1.8, m: X.N.hv }), () => X.toss(S, S.p.cx, S.p.cy, X.fwd(S), { back: 1, m: X.N.md })) },

  // ══ 도약베기 줄 ══
  "S10+S10": { n: "이단 도약", d: "앞으로 두 번 잇달아 높이 도약하며, 뛸 때마다 대각선으로 크게 벤다",
    f: (S, X) => S.leap({ vx: 300, vy: -420, m: X.N.hv, apex: () => S.later(140, () => S.leap({ vx: 300, vy: -400, m: X.N.hv })) }) },
  "S10+S11": { n: "사슬 그네", d: "사슬 갈고리를 앞 위쪽에 걸고 사슬을 타고 그네처럼 크게 날아가, 내려오는 길에 대각선으로 벤다",
    f: (S, X) => { const d = D(S), ax = S.p.cx + d * 90, ay = S.p.cy - 90; chainLine(S, X, () => X.me(S), () => ({ x: ax, y: ay }), 0.55); S.p.body.vy = -240; S.p.body.vx = d * 420; S.K.ent({ dur: 0.55, upd: () => { const dx = S.p.cx - ax, dy = S.p.cy - ay, L = Math.hypot(dx, dy); L > 100 && ((S.p.body.vy -= 40), (S.p.body.vx = d * 420)); S.K.tin(S.p.cx, S.p.cy, 22).forEach((t) => S.hit(t, X.N.tick, { kb: 160, dir: d })); }, end: () => S.leap({ vx: 160, vy: -200, m: X.N.big }) }); } },
  "S10+S12": { n: "하늘 일갈", d: "높이 도약한 꼭대기에서 함성을 내리질러, 아래로 퍼지는 소리 물결에 적이 겁에 질리고 8초간 힘이 오른다",
    f: (S, X) => S.leap({ vx: 260, vy: -480, m: X.N.md, apex: (x, y) => (X.roar(S, x, y + 40, 130, { m: X.N.lt, fear: 1.2 }), S.p.buff("atk", 8, 0.3, "berserk", "전투 함성")) }) },
  "S10+S13": { n: "금빛 칼자국", d: "도약하며 그은 대각선 칼자국을 따라 금빛 별이 맺혀, 베인 적마다 치명타가 한 번 더 들어간다",
    f: (S, X) => S.leap({ vx: 300, vy: -440, m: X.N.md, hit: (t) => X.gleam(S, t, X.N.hv) }) },
  "S10+S14": { n: "할퀴는 도약", d: "도약하는 동안 칼끝이 땅을 할퀴어, 뛰어 지나간 길 아래로 땅이 갈라지며 가시가 솟는다",
    f: (S, X) => { const x0 = S.p.cx, d = D(S); S.leap({ vx: 330, vy: -380, m: X.N.md, land: (x) => S.spikes(x0, d, Math.max(3, Math.round(Math.abs(x - x0) / 22) + 1), { gap: 22, step: 35, m: X.N.md, st: { stun: 0.5 } }) }); } },
  "S10+S15": { n: "단검 폭격", d: "도약하며 몸 아래로 단검을 여섯 자루 떨어뜨려, 뛰어 넘은 적들 위로 단검이 쏟아진다",
    f: (S, X) => { S.leap({ vx: 340, vy: -460, m: X.N.md }); for (let i = 0; i < 6; i++) S.later(120 + i * 60, () => S.daggers({ n: 1, x: S.p.cx, y: S.p.cy + 8, ang: PI / 2 + X.rnd(-0.25, 0.25), m: X.N.md, speed: 420 })); } },
  "S10+S16": { n: "옆돌기 각", d: "도약하는 몸이 공중에서 옆으로 누워 회오리처럼 돌며, 날아가는 길의 적을 발로 차올린다",
    f: (S, X) => { S.leap({ vx: 320, vy: -400, path: 1, m: X.N.lt, keep: 1 }); S.later(60, () => S.kick({ n: 4, r: 34, m: X.N.lt, up: 420, gap: 90 })); } },
  "S10+S17": { n: "잔상 도약", d: "내 잔상 셋이 한 박자씩 늦게 같은 길로 뛰어올라, 대각선 베기가 네 번 겹친다",
    f: (S, X) => { const d = D(S), x0 = S.p.body.x, y0 = S.p.body.y; S.leap({ vx: 300, vy: -440, m: X.N.md }); [1, 2, 3].forEach((i) => S.later(i * 110, () => { const g = S.ghost(x0, y0, d < 0, 700); g && S.sc.tweens.add({ targets: g, x: x0 + d * 110, y: y0 - 50, duration: 220, ease: "Quad.easeOut", onComplete: () => X.swing(S, x0 + d * 110, y0 - 72, d > 0 ? -1.4 : PI + 1.4, d > 0 ? 1.2 : PI - 1.2, { r: 40, ms: 140, m: X.N.md, scale: 1.6 }) }); })); } },
  "S10+S18": { n: "착지점 저격", d: "도약한 꼭대기에서 앞 아래로 겨눠 착지할 자리를 미리 빛줄기로 꿰뚫고, 그 자리에 내려 벤다",
    f: (S, X) => S.leap({ vx: 260, vy: -460, m: X.N.md, apex: () => { S.p.body.vy = 0; S.beam(S.p.cx, S.p.cy, D(S) > 0 ? 0.8 : PI - 0.8, 420, { m: X.N.big, w: 6, fade: 300 }); S.snd("crit"); } }) },
  "S10+S19": { n: "물러나며 쏘기", d: "뒤로 크게 뛰어 물러나며 앞으로 화살 다섯을 부채꼴로 쏜다",
    f: (S, X) => { const d = D(S); S.p.body.vx = -d * 300; S.p.body.vy = -380; S.p.iframes = Math.max(S.p.iframes, 0.4); S.snd("jump"); S.K.ent({ dur: 0.3, upd: () => (S.p.facing = d) }); S.later(120, () => S.fanShot({ n: 5, spread: 0.14, ang: d > 0 ? 0.12 : PI - 0.12, m: X.N.hv, speed: 560 })); } },
  "S10+S20": { n: "덫 두고 물러나기", d: "뒤로 크게 뛰어 물러나며, 서 있던 자리 앞뒤에 이빨 덫 둘을 남긴다",
    f: (S, X) => { const d = D(S), x0 = S.p.cx; X.trapAt(S, x0); X.trapAt(S, x0 + d * 30); S.p.body.vx = -d * 300; S.p.body.vy = -380; S.p.iframes = Math.max(S.p.iframes, 0.4); S.snd("jump"); X.swing(S, x0, S.p.cy, d > 0 ? -1.3 : PI + 1.3, d > 0 ? 1.1 : PI - 1.1, { r: 34, m: X.N.md }); S.K.ent({ dur: 0.3, upd: () => (S.p.facing = d) }); } },
  "S10+S21": { n: "날아 들이받기", d: "앞으로 낮고 길게 몸을 날려 어깨로 들이받아, 투사체를 부수고 부딪힌 적을 멀리 날린다",
    f: (S, X) => { S.p.body.vy = -200; S.bash({ dur: 0.34, spd: 560, vy: -40, m: X.N.hv, kb: 520 }); } },
  "S10+S22": { n: "뛰어넘어 처형", d: "체력이 가장 적은 적을 뛰어넘으며 위에서 목을 친다 — 체력이 4분의 1 아래면 그대로 끝난다",
    f: (S, X) => { const t = lowOf(S, 260); if (!t) return S.leap({ m: X.N.hv }); const d = Math.sign(t.body.x - S.p.cx) || D(S); S.p.facing = d; S.leap({ vx: Math.min(380, Math.abs(t.body.x - S.p.cx) * 2 + 120), vy: -440, m: X.N.lt, apex: () => X.chop(S, t, { m: X.N.big, reset: 1 }) }); } },
  "S10+S23": { n: "징검다리", d: "적에서 적으로 높이 뛰어 건너다니며, 내려앉을 때마다 대각선으로 벤다",
    f: (S, X) => S.K.near(S.p.cx, S.p.cy, 300, 4).forEach((t, i) => S.later(i * 300, () => { if (!X.alive(t)) return; const d = Math.sign(t.body.x - S.p.cx) || D(S), sx = S.p.cx; S.p.facing = d; S.p.body.vy = -360; S.snd("jump"); S.K.ent({ dur: 0.22, upd: (e) => (S.p.body.x += (t.body.x - d * 16 - S.p.body.x) * 0.25), end: () => X.alive(t) && X.swing(S, S.p.cx, S.p.cy, d > 0 ? -1.5 : PI + 1.5, d > 0 ? 1.1 : PI - 1.1, { r: 40, ms: 120, m: X.N.hv, scale: 1.7 }) }); return sx; })) },
  "S10+S24": { n: "물수제비", d: "도약한 꼭대기에서 무기를 앞 아래로 내던지면, 땅에 맞은 무기가 튕기며 땅을 따라 미끄러져 적을 벤 뒤 손으로 돌아온다",
    f: (S, X) => S.leap({ vx: 220, vy: -440, m: X.N.md, apex: () => X.toss(S, S.p.cx, S.p.cy, D(S) > 0 ? 0.7 : PI - 0.7, { speed: 460, life: 1.4, scale: 1.7, m: X.N.md, tick: (P) => { if (P.vy > 0 && S.sc.collider?.solidAtPx?.(P.x, P.y + 8)) ((P.vy = -Math.abs(P.vy) * 0.5), S.puff("rock", P.x, P.y + 6, 4, "earth"), P.age > 0.7 && ((P.vx = -P.vx), (P.vy = -160))); } }) }) },

  // ══ 갈고리 사슬 줄 ══
  "S11+S11": { n: "쌍사슬", d: "사슬 갈고리 둘을 양옆 적에게 박아, 두 적을 내 앞으로 끌어와 서로 부딪힌다",
    f: (S, X) => { const got = []; [0, PI].forEach((a) => hookTo(S, X, a, 220, (t) => { if (!t) return; got.push(t); chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.3); })); S.later(260, () => { got.forEach((t, i) => X.canMove(t) && (t.body.x = S.p.cx + D(S) * (22 + i * 4))); S.shake(4); S.puff("spark", S.p.cx + D(S) * 24, S.p.cy, 10, "phys"); got.forEach((t) => S.hit(t, X.N.big, { kb: 200, up: 160 })); }); } },
  "S11+S12": { n: "몰이 사슬", d: "함성을 지르며 사슬 셋을 부채꼴로 던져, 걸린 적을 끌어오고 소리 물결로 겁에 질리게 한다",
    f: (S, X) => { X.roar(S, S.p.cx, S.p.cy, 60, { m: 0 }); S.p.buff("atk", 8, 0.3, "berserk", "전투 함성"); [-0.3, 0, 0.3].forEach((s, i) => S.later(i * 50, () => hookTo(S, X, X.fwd(S) + s, 200, (t) => { if (!t) return; chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.25); S.hit(t, X.N.md, { kb: 0 }); S.fear(t, 1.4); X.canMove(t) && (t.body.x = S.p.cx + D(S) * (24 + i * 10)); }))); } },
  "S11+S13": { n: "급소 낚기", d: "사슬 갈고리가 적의 급소에 금빛 별로 박혀, 끌려온 적을 치명타로 벤다",
    f: (S, X) => hookTo(S, X, X.fwd(S), 240, (t) => { if (!t) return; X.star(S, X.tx(t), X.ty(t), 1.2, 400); chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.3); X.canMove(t) && (t.body.x = S.p.cx + D(S) * 24); S.later(220, () => { cutAt(S, X, S.p.cx, S.p.cy, D(S), 0); X.gleam(S, t, X.N.huge, { ms: 100 }); }); }) },
  "S11+S14": { n: "사슬 땅 가르기", d: "사슬을 앞으로 높이 휘둘러 땅에 내리쳐, 사슬이 떨어진 줄을 따라 땅이 갈라지며 가시가 솟는다",
    f: (S, X) => { const d = D(S), c = X.me(S), L = 170; let u = 0; const g = S.sc.add.graphics().setDepth(27.4); S.K.ent({ dur: 0.22, upd: (e, dt) => { u = Math.min(1, u + dt / 0.2); const a = -PI / 2 + d * (PI / 2) * u, ex = c.x + Math.cos(a) * L * (0.4 + 0.6 * u), ey = c.y + Math.sin(a) * L * (0.4 + 0.6 * u); g.clear().lineStyle(2, 0x9a9aa6, 1).lineBetween(c.x, c.y, ex, Math.min(ey, X.gnd(S, ex))).fillStyle(0xd8d8e0, 1).fillRect(ex - 2, Math.min(ey, X.gnd(S, ex)) - 2, 4, 4); }, end: () => { g.destroy(); S.shake(4); S.spikes(c.x + d * 20, d, 7, { gap: 22, step: 25, m: X.N.md, st: { stun: 0.6 } }); } }); } },
  "S11+S15": { n: "사슬 비수", d: "사슬 끝에 단검 셋을 매달아 던졌다가 감아 들여, 오가는 길에 적을 두 번씩 벤다",
    f: (S, X) => [-0.15, 0, 0.15].forEach((s) => { const P = S.boomer({ ang: X.fwd(S) + s, dist: 170, speed: 480, scale: 1.3, m: X.N.md }); P && chainLine(S, X, () => X.me(S), () => ({ x: P.x, y: P.y }), 0.85); }) },
  "S11+S16": { n: "사슬 차올리기", d: "사슬로 적을 끌어와 공중으로 걷어차 올리고, 사슬을 당겨 다시 끌어내려 한 번 더 찬다",
    f: (S, X) => { const t = S.hook({ m: X.N.lt }); S.later(120, () => S.kick({ n: 2, r: 34, m: X.N.md, up: 480 })); t && S.later(520, () => { if (!X.alive(t)) return; chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.2); X.canMove(t) && ((t.body.vy = 600), (t.body.x = S.p.cx + D(S) * 24)); S.later(140, () => S.kick({ n: 2, r: 34, m: X.N.md, up: 520 })); }); } },
  "S11+S17": { n: "잔상 사슬", d: "잔상 셋이 위아래로 나타나 저마다 사슬 갈고리를 던져, 걸린 적을 모두 내 앞으로 끌어온다",
    f: (S, X) => { const d = D(S), y = S.p.body.y; [-30, 0, 30].forEach((dy, k) => S.later(k * 60, () => { S.ghost(S.p.body.x - d * 8, y + dy, d < 0, 500); hookTo(S, X, X.fwd(S) + dy * 0.006, 230, (t) => { if (!t) return; chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.25); S.hit(t, X.N.md, { kb: 0, st: { stun: 0.6 } }); X.canMove(t) && (t.body.x = S.p.cx + d * (24 + k * 12)); }); })); } },
  "S11+S18": { n: "사슬 조준", d: "먼 적에게 사슬을 박아 팽팽히 당긴 뒤, 그 사슬을 따라 빛줄기를 쏘아 줄 위 적을 모두 꿰뚫는다",
    f: (S, X) => hookTo(S, X, X.fwd(S), 300, (t) => { const c = X.me(S), b = t ? { x: X.tx(t), y: X.ty(t) } : { x: c.x + D(S) * 300, y: c.y }; chainLine(S, X, () => X.me(S), () => b, 0.45); t && S.hit(t, X.N.lt, { kb: 0, st: { stun: 0.6 } }); S.later(320, () => { S.beam(S.p.cx, S.p.cy, Math.atan2(b.y - S.p.cy, b.x - S.p.cx), 520, { m: X.N.big, w: 7, fade: 320 }); S.snd("crit"); }); }) },
  "S11+S19": { n: "사슬 화살", d: "사슬을 매단 화살 다섯을 부채꼴로 쏘아, 꽂힌 적들을 한꺼번에 끌어온다",
    f: (S, X) => [-2, -1, 0, 1, 2].forEach((k) => { const a = X.fwd(S) + k * 0.16; S.later(Math.abs(k) * 30, () => hookTo(S, X, a, 220, (t) => { if (!t) return; S.hit(t, X.N.md, { kb: 0 }); chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.25); X.canMove(t) && (t.body.x = S.p.cx + D(S) * (26 + (k + 2) * 6)); })); S.fanShot({ n: 1, ang: a, m: 0, speed: 900, life: 0.25 }); }) },
  "S11+S20": { n: "덫으로 끌기", d: "앞 땅에 이빨 덫을 박고, 사슬로 먼 적을 걸어 그 덫 위로 끌어와 물린다",
    f: (S, X) => { const d = D(S), tx0 = S.p.cx + d * 40; X.trapAt(S, tx0, { hold: 2.5 }); S.later(120, () => hookTo(S, X, X.fwd(S), 260, (t) => { if (!t) return; chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.3); S.hit(t, X.N.md, { kb: 0 }); X.canMove(t) && S.K.ent({ dur: 0.25, upd: () => X.alive(t) && (t.body.x += (tx0 - t.body.x) * 0.35) }); })); } },
  "S11+S21": { n: "정면 충돌", d: "사슬로 적을 끌어당기면서 나도 어깨를 앞세워 달려 나가, 한가운데서 세게 부딪혀 날려 버린다",
    f: (S, X) => hookTo(S, X, X.fwd(S), 260, (t) => { if (!t) return S.bash({ m: X.N.md }); chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.2); X.canMove(t) && S.K.ent({ dur: 0.18, upd: () => X.alive(t) && (t.body.x += (S.p.cx - t.body.x) * 0.2) }); S.bash({ dur: 0.2, spd: 620, m: X.N.big, kb: 620 }); }) },
  "S11+S22": { n: "교수대", d: "체력이 가장 적은 적을 사슬로 걸어 공중에 매달고, 무기가 위에서 목을 친다",
    f: (S, X) => { const t = lowOf(S, 260); if (!t) return S.hook({ m: X.N.md }); chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.5); X.canMove(t) && S.K.ent({ dur: 0.4, upd: () => X.alive(t) && ((t.body.vy = -160), (t.body.vx = 0)) }); S.hit(t, X.N.lt, { kb: 0, st: { stun: 0.8 } }); S.later(300, () => X.chop(S, t, { m: X.N.big, reset: 1 })); } },
  "S11+S23": { n: "사슬 건너기", d: "사슬 갈고리를 적에서 적으로 걸며 몸을 당겨 건너다니고, 닿을 때마다 벤다",
    f: (S, X) => S.K.near(S.p.cx, S.p.cy, 300, 5).forEach((t, i) => S.later(i * 260, () => { if (!X.alive(t)) return; const a = { x: S.p.cx, y: S.p.cy }; chainLine(S, X, () => X.me(S), () => ({ x: X.tx(t), y: X.ty(t) }), 0.18); S.K.ent({ dur: 0.16, upd: () => (S.p.body.x += (t.body.x - Math.sign(t.body.x - a.x) * 18 - S.p.body.x) * 0.35), end: () => { S.p.facing = Math.sign(t.body.x - S.p.cx) || D(S); cutAt(S, X, S.p.cx, S.p.cy, D(S), X.N.hv); } }); })) },
  "S11+S24": { n: "사슬 낫", d: "무기를 사슬에 매달아 앞으로 크게 휘돌려, 긴 사슬 끝 무기가 반원을 그리며 적을 벤다",
    f: (S, X) => { const d = D(S); X.whirl(S, { turns: 0.5, per: 0.6, r: 90, a0: -PI / 2, dir: d, m: X.N.hv, hr: 18, scale: 1.7, cd: 1, tip: (x, y) => { const c = X.me(S), g = S.sc.add.graphics().setDepth(27.3); g.lineStyle(2, 0x9a9aa6, 1).lineBetween(c.x, c.y, x, y); S.later(30, () => g.destroy()); }, iframes: 0 }); } },

  // ══ 전투 함성 줄 ══
  "S12+S12": { n: "우레 함성", d: "두 번 크게 외쳐 소리 물결이 두 겹으로 멀리까지 퍼지고, 닿은 적이 오래 겁에 질린다 — 힘은 12초 동안 오른다",
    f: (S, X) => { S.shout({ r: 120, dur: 12, fear: 1.6 }); S.later(260, () => X.roar(S, S.p.cx, S.p.cy, 190, { m: X.N.lt, fear: 1.6 })); } },
  "S12+S13": { n: "투지", d: "함성과 함께 몸이 금빛으로 달아올라, 겁에 질린 적마다 금빛 별이 맺히고 내 다음 공격 셋이 치명타가 된다",
    f: (S, X) => { S.shout({ r: 110 }).forEach((t, i) => S.later(100 + i * 50, () => X.alive(t) && X.star(S, X.tx(t), X.ty(t), 1, 400))); S.focus(3); } },
  "S12+S14": { n: "울리는 대지", d: "땅을 울리는 함성에 둘레 땅이 갈라져, 소리 물결을 따라 바위 가시가 둥글게 솟는다",
    f: (S, X) => { S.shout({ r: 110 }); [-1, 1].forEach((d) => S.spikes(S.p.cx + d * 24, d, 5, { gap: 24, step: 50, m: X.N.md, st: { stun: 0.6 } })); } },
  "S12+S15": { n: "위협 투척", d: "함성을 지르며 단검 여덟을 사방으로 던져, 소리 물결과 단검이 함께 퍼진다",
    f: (S, X) => { S.shout({ r: 90 }); S.daggers({ n: 8, angs: [...Array(8)].map((_, k) => (k * PI) / 4), m: X.N.md, speed: 420 }); } },
  "S12+S16": { n: "함성 회오리각", d: "공중에서 회전 발차기를 돌며 함성을 내질러, 차인 적과 소리 물결에 닿은 적이 함께 겁에 질린다",
    f: (S, X) => { S.p.body.vy = -380; S.p.buff("atk", 8, 0.3, "berserk", "전투 함성"); S.kick({ n: 4, r: 38, m: X.N.md, up: 400, hit: (t) => S.fear(t, X.N.fear), each: (x, y, i) => i % 2 === 0 && X.roar(S, x, y, 70, { m: 0 }) }); } },
  "S12+S17": { n: "군단 함성", d: "잔상 넷이 둘레에 나타나 함께 함성을 질러, 소리 물결 다섯이 겹쳐 퍼진다",
    f: (S, X) => { const y = S.p.body.y; S.shout({ r: 100 }); [-90, -45, 45, 90].forEach((dx, k) => S.later(60 + k * 50, () => { const x = S.p.cx + dx; S.ghost(x, y, dx > 0, 600); X.roar(S, x, y - 20, 80, { m: X.N.tick }); })); } },
  "S12+S18": { n: "포효 일직선", d: "앞으로 함성을 한 줄기로 모아 내질러, 소리 물결이 빛줄기처럼 화면 끝까지 뻗어 닿은 적을 겁에 질리게 한다",
    f: (S, X) => { S.p.buff("atk", 8, 0.3, "berserk", "전투 함성"); const c = X.me(S), d = D(S); for (let i = 0; i < 8; i++) S.later(i * 40, () => S.ring(c.x + d * (30 + i * 60), c.y, 18 + i * 2, "phys", 260)); S.beam(c.x, c.y, X.fwd(S), 560, { m: X.N.hv, w: 10, fade: 300 }); S.K.trect(Math.min(c.x, c.x + d * 560), Math.max(c.x, c.x + d * 560), c.y - 20, c.y + 20).forEach((t) => S.fear(t, 1.4)); S.shake(4); } },
  "S12+S19": { n: "함성 화살비", d: "함성과 함께 화살 일곱을 부채꼴로 쏘아, 맞은 적이 겁에 질려 굳는다",
    f: (S, X) => { S.shout({ r: 70 }); S.fanShot({ n: 7, spread: 0.13, m: X.N.md, speed: 540, hit: (t) => S.fear(t, X.N.fear) }); } },
  "S12+S20": { n: "몰아넣기", d: "둘레 땅에 이빨 덫 넷을 박고 함성을 질러, 소리 물결에 밀려난 적이 덫에 물린다",
    f: (S, X) => { [-80, -50, 50, 80].forEach((dx) => X.trapAt(S, S.p.cx + dx)); S.later(150, () => (S.shout({ r: 100 }), X.roar(S, S.p.cx, S.p.cy, 90, { m: 0, kb: 520 }))); } },
  "S12+S21": { n: "돌격 포효", d: "어깨로 들이받는 순간 함성을 터뜨려, 부딪힌 적은 멀리 날아가고 둘레 적은 겁에 질린다",
    f: (S, X) => S.bash({ dur: 0.18, m: X.N.hv, kb: 520, end: (x, y) => S.shout({ x, y: y - 20, r: 110 }) }) },
  "S12+S22": { n: "처형 선고", d: "함성에 겁에 질린 적 가운데 체력이 4분의 1 아래인 적은, 무기가 위에서 떨어져 목을 친다",
    f: (S, X) => S.shout({ r: 130 }).forEach((t, i) => S.later(200 + i * 90, () => X.alive(t) && t.hp / t.maxHp <= X.N.exec && X.chop(S, t, { m: X.N.hv, reset: 1 }))) },
  "S12+S23": { n: "광란", d: "함성을 지르며 적 사이를 오가며 베고, 닿는 자리마다 소리 물결이 터진다",
    f: (S, X) => { S.p.buff("atk", 8, 0.3, "berserk", "전투 함성"); S.frenzy({ dur: 1.8, n: 9, m: X.N.lt, each: (t) => X.roar(S, X.tx(t), X.ty(t), 50, { m: X.N.tick, fear: 0.6 }) }); } },
  "S12+S24": { n: "울부짖는 칼날", d: "던진 무기가 날아가며 소리 물결을 뿌려 지나는 길의 적이 겁에 질리고, 무기는 손으로 돌아온다",
    f: (S, X) => { let acc = 0; S.p.buff("atk", 8, 0.3, "berserk", "전투 함성"); X.toss(S, S.p.cx, S.p.cy, X.fwd(S), { back: 1, turn: 0.45, speed: 440, scale: 1.8, m: X.N.md, tick: (P, dt) => { if ((acc -= dt) > 0) return; acc = 0.16; X.roar(S, P.x, P.y, 44, { m: 0, fear: 0.8 }); } }); } },
};
