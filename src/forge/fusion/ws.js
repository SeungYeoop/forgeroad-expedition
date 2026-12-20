// 무기+스킬 조합책 (5단계 WS, 432쌍): 바탕 무기가 그 기술을 직접 펼친다 — 장검+회전베기면 장검이 몸 둘레를 한 바퀴 돌고, 망치+반월참이면 망치가 초승달 검기를 내려친다
//   좌클릭: 마지막 타(쏘는 무기는 두 발에 한 번 맞은 자리)가 그 기술로 이어짐 · 우클릭: 바탕 특수의 그 순간 그 기술이 크게
//   키 = "무기+스킬" · 바탕 무기 · 특수 자리는 fusion/ww.js와 같은 표(BASE_SP) · 부품 fusion/wwkit.js
import * as FXL from "../fxline.js";
import { FUSE_FX } from "../balance.js";
import * as U from "./wmkit.js";
import * as G from "./wwkit.js";
import { BASE_SP } from "./ww.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, rnd } = U;
const ground = (A, x, y) => A.gy(x, y - 10);
const WEAPONS = ["W01", "W02", "W03", "W04", "W05", "W06", "W07", "W08", "W09", "W10", "W11", "W12", "W13", "W14", "W15", "W16", "B01", "B10"];
// 초승달 검기 (반월참): 그 자리에서 앞으로 날아가는 흰 초승달
function crescent(A, x, y, ang, o = {}) {
  return U.fly(A, { x, y, ang, speed: o.speed ?? 420, life: o.life ?? 0.5, r: o.r ?? 14, m: o.m ?? N.md, pierce: 9, cd: 1, kb: 180, trail: 0, s: A.sc.add.image(x, y, "vx_px").setVisible(!1),
    tick: (P) => { const d = Math.cos(ang) >= 0 ? 1 : -1; A.slash(P.x - d * 8, P.y, (o.r ?? 14) + 4, d > 0 ? -1.1 : PI + 1.1, d > 0 ? 1.1 : PI - 1.1, "phys", o.w ?? 5, 110); } });
}
// 플레이어 몸을 움직임 (돌진 · 도약 · 순간이동)
const dash = (K, vx, vy = 0) => ((K.p.body.vx = vx), vy && (K.p.body.vy = vy), (K.p.iframes = Math.max(K.p.iframes ?? 0, 0.25)));
// 둘레 적 공포(짧게 굳음) + 함성 고리
function roar(A, x, y, R, m) { A.slash(x, y, R * 0.5, 0, PI * 2, "phys", 3, 300); A.slash(x, y, R, 0, PI * 2, "phys", 2, 420); A.shake(3); A.snd("thud", 0.7); A.K.tin(x, y, R).forEach((t) => (A.hit(t, m, { kb: 120 }), t.statuses?.apply({ type: "stun", chance: 1, dur: 0.6 }, 0))); }
// 덫: 땅에 박힌 이빨 덫 — 밟은 적 2초 묶임
function trap(A, x, g, o = {}) {
  const sp = FXL.g(A.sc).setDepth(9.7);
  sp.fillStyle(0x3a3036, 1).fillRect(x - 6, g - 2, 12, 2).fillStyle(0xb0b0b8, 1);
  for (let i = 0; i < 4; i++) sp.fillRect(x - 5 + i * 3, g - 4, 1, 2);
  let done = !1;
  A.K.ent({ dur: o.life ?? 6, upd: (e) => { if (done) return; const t = A.K.trect(x - 8, x + 8, g - 30, g + 4)[0]; if (!t) return; done = !0; e.t = 0; A.hit(t, o.m ?? N.md, { kb: 0, st: { stun: o.hold ?? 2 } }); A.puff("spark", x, g - 4, 6, "phys"); A.snd("crit", 1.2); }, end: () => sp.destroy() });
}

// ── 기술: 무기 그림 wid로 그 자리 p에서 펼침 ──
const SKILL = {
  S01: { nm: "회전", d: { mel: "무기를 몸 둘레로 한 바퀴 크게 돌려 둘레 적을 모두 벤다", rng: "맞은 자리에서 무기가 한 바퀴 돌며 둘레를 벤다", big: "무기를 세 바퀴 돌리며 둘레 적을 계속 벤다" },
    mel: (A, K, p, w) => G.swing(A, w, K.p.cx, K.p.body.y - 22, -PI / 2, PI * 1.5, { r: 46, ms: 240, m: N.md, scale: 1.6 }),
    rng: (A, K, p, w) => G.swing(A, w, p.x, p.y, 0, PI * 2, { r: 26, ms: 220, m: N.lt, scale: 1.2 }),
    big: (A, K, p, w) => [0, 1, 2].forEach((i) => A.later(i * 200, () => G.swing(A, w, K.p.cx, K.p.body.y - 22, -PI / 2, PI * 1.5, { r: 56, ms: 200, m: N.md, scale: 1.8 }))) },
  S02: { nm: "돌격", d: { mel: "몸이 앞으로 튀어 나가며 무기를 길게 내질러 줄지은 적을 꿰뚫는다", rng: "맞은 자리를 향해 무기가 뻗어 나가 꿰뚫는다", big: "그 자리에서 앞으로 크게 돌진하며 무기를 내질러 지나는 적을 모두 꿰뚫는다" },
    mel: (A, K, p, w) => (dash(K, p.dir * 420), G.thrust(A, w, K.p.cx, K.p.body.y - 20, p.ang, { len: 60, ms: 120, m: N.md, scale: 1.6 })),
    rng: (A, K, p, w) => G.thrust(A, w, p.x - p.dir * 40, p.y, p.ang, { len: 50, ms: 80, m: N.lt, scale: 1.2 }),
    big: (A, K, p, w) => (dash(K, p.dir * 620), G.thrust(A, w, K.p.cx, K.p.body.y - 20, p.ang, { len: 90, ms: 160, m: N.sp, scale: 2 })) },
  S03: { nm: "낙하", d: { mel: "무기가 하늘로 솟았다가 앞 땅에 내리꽂혀 둘레 적을 띄운다", rng: "맞은 자리 위로 무기가 떨어져 땅에 꽂힌다", big: "그 자리 위 하늘에서 무기가 거대하게 떨어져 땅을 울린다" },
    mel: (A, K, p, w) => G.slam(A, w, p.x + p.dir * 10, p.gy, { m: N.md, scale: 1.8, h: 110 }),
    rng: (A, K, p, w) => G.slam(A, w, p.x, ground(A, p.x, p.y + 20), { m: N.lt, scale: 1.4, h: 80 }),
    big: (A, K, p, w) => G.slam(A, w, p.x, p.gy, { m: N.sp, scale: 3, h: 150, shake: 7, w: 50 }) },
  S04: { nm: "올려", d: { mel: "무기를 아래에서 위로 크게 올려 베어 앞의 적을 공중에 띄운다", rng: "맞은 자리에서 무기가 아래서 위로 올려 베어 적을 띄운다", big: "무기를 크게 올려 베어 앞의 적들을 하늘 높이 띄운다" },
    mel: (A, K, p, w) => G.swing(A, w, p.x - p.dir * 10, p.y + 4, p.dir > 0 ? 1.2 : PI - 1.2, p.dir > 0 ? -1.5 : PI + 1.5, { r: 38, m: N.md, kb: 40, each: (t) => U.isBoss(t) || (t.body.vy = -460) }),
    rng: (A, K, p, w) => G.swing(A, w, p.x, p.y + 10, PI / 2, -PI / 2, { r: 24, m: N.lt, each: (t) => U.isBoss(t) || (t.body.vy = -380) }),
    big: (A, K, p, w) => G.swing(A, w, p.x - p.dir * 10, p.y + 6, p.dir > 0 ? 1.4 : PI - 1.4, p.dir > 0 ? -1.6 : PI + 1.6, { r: 60, ms: 200, scale: 2.2, m: N.sp, w: 10, each: (t) => U.isBoss(t) || (t.body.vy = -640) }) },
  S05: { nm: "반월", d: { mel: "무기를 휘두른 궤적이 초승달 검기로 떨어져 나가 앞으로 날아가며 줄지은 적을 벤다", rng: "맞은 자리에서 초승달 검기가 앞으로 날아간다", big: "커다란 초승달 검기 셋이 잇달아 앞으로 날아간다" },
    mel: (A, K, p) => crescent(A, p.x, p.y, p.ang, { m: N.md }),
    rng: (A, K, p) => crescent(A, p.x, p.y, p.ang, { m: N.lt, r: 10, life: 0.35 }),
    big: (A, K, p) => [0, 1, 2].forEach((i) => A.later(i * 90, () => crescent(A, K.p.cx + p.dir * 16, K.p.body.y - 22, p.ang, { m: N.md, r: 22, w: 8, life: 0.6 }))) },
  S06: { nm: "연찌", d: { mel: "무기가 앞으로 다섯 번 눈에 띄게 빠르게 찔러 들어간다", rng: "맞은 자리에서 무기가 세 번 빠르게 찌른다", big: "무기가 앞으로 열 번 쉴 새 없이 찔러 들어간다" },
    mel: (A, K, p, w) => { for (let i = 0; i < 5; i++) A.later(i * 50, () => G.thrust(A, w, K.p.cx + p.dir * 6, K.p.body.y - 22 + rnd(-6, 6), p.ang, { len: 46, ms: 40, m: N.tick * 2, scale: 1.3 })); },
    rng: (A, K, p, w) => { for (let i = 0; i < 3; i++) A.later(i * 50, () => G.thrust(A, w, p.x - p.dir * 30, p.y + rnd(-5, 5), p.ang, { len: 30, ms: 40, m: N.tick * 2, scale: 1.1 })); },
    big: (A, K, p, w) => { for (let i = 0; i < 10; i++) A.later(i * 45, () => G.thrust(A, w, K.p.cx + p.dir * 6, K.p.body.y - 22 + rnd(-8, 8), p.ang, { len: 56, ms: 40, m: N.lt, scale: 1.4 })); } },
  S07: { nm: "그림자", d: { mel: "가장 가까운 적 뒤로 그림자처럼 순간이동해 무기로 등을 벤다", rng: "맞은 적 뒤에 그림자 무기가 나타나 등을 벤다", big: "둘레 적 셋의 등 뒤로 차례로 순간이동하며 벤다" },
    mel: (A, K, p, w) => { const t = A.K.near(K.p.cx, K.p.body.y - 20, 120, 1)[0]; if (!t) return; A.puff("wisp", K.p.cx, K.p.body.y - 16, 8, "dark"); const d = tx(t) > K.p.cx ? 1 : -1; K.p.body.x = tx(t) + d * (t.body.w / 2 + 10); K.p.facing = -d; A.puff("wisp", K.p.cx, K.p.body.y - 16, 8, "dark"); G.swing(A, w, K.p.cx, K.p.body.y - 22, d < 0 ? -1.2 : PI + 1.2, d < 0 ? 1 : PI - 1, { r: 30, m: N.md }); },
    rng: (A, K, p, w) => { const t = A.K.near(p.x, p.y, 40, 1)[0]; t && G.swing(A, w, tx(t) + p.dir * 14, ty(t), p.dir > 0 ? PI + 1.2 : -1.2, p.dir > 0 ? PI - 1 : 1, { r: 22, m: N.lt, scale: 1.1 }); },
    big: (A, K, p, w) => A.K.near(K.p.cx, K.p.body.y - 20, 160, 3).forEach((t, i) => A.later(i * 140, () => { if (t.dead) return; A.puff("wisp", K.p.cx, K.p.body.y - 16, 8, "dark"); const d = tx(t) > K.p.cx ? 1 : -1; K.p.body.x = tx(t) + d * (t.body.w / 2 + 10); K.p.facing = -d; G.swing(A, w, K.p.cx, K.p.body.y - 22, d < 0 ? -1.2 : PI + 1.2, d < 0 ? 1 : PI - 1, { r: 32, m: N.md }); })) },
  S08: { nm: "발도", d: { mel: "한 박자 멈춘 뒤 무기가 번개처럼 앞을 한 줄로 가로질러 벤다", rng: "맞은 자리에서 한 박자 뒤 앞으로 한 줄 섬광이 그어진다", big: "숨을 고른 뒤 화면을 가로지르는 한 줄 섬광으로 앞의 적을 모두 벤다" },
    mel: (A, K, p) => A.later(180, () => { const x0 = K.p.cx, y = K.p.body.y - 22, x1 = x0 + p.dir * 120; A.bolt(x0, y, x1, y, "light", 2, 200); A.flash(x1, y, 10, "light", 120); A.K.trect(Math.min(x0, x1), Math.max(x0, x1), y - 14, y + 14).forEach((t) => A.hit(t, N.sp, { kb: 120 })); }),
    rng: (A, K, p) => A.later(150, () => { A.bolt(p.x - p.dir * 30, p.y, p.x + p.dir * 30, p.y, "light", 1, 160); A.K.tin(p.x, p.y, 30).forEach((t) => A.hit(t, N.md, { kb: 60 })); }),
    big: (A, K, p) => A.later(300, () => { const x0 = K.p.cx - p.dir * 20, y = K.p.body.y - 22, x1 = x0 + p.dir * 300; A.bolt(x0, y, x1, y, "light", 4, 300); A.flash(K.p.cx, y, 20, "light", 200); A.shake(5); A.K.trect(Math.min(x0, x1), Math.max(x0, x1), y - 20, y + 20).forEach((t) => A.hit(t, N.huge, { kb: 160 })); }) },
  S09: { nm: "반격", d: { mel: "마지막 타 뒤 잠깐 무기를 세워 막는다 — 그 사이 날아온 투사체를 쳐 내고 가까운 적에게 되받아 벤다", rng: "맞은 자리 둘레로 날아오던 적 투사체를 쳐 낸다", big: "무기를 세워 1초 동안 막으며 날아오는 것을 모두 쳐 내고 끝에 크게 되받아 벤다" },
    mel: (A, K, p, w) => { const s = G.wspr(A, w, K.p.cx + p.dir * 10, K.p.body.y - 26, -PI / 2, { scale: 1.4 }); let n = 0; A.K.ent({ dur: 0.5, upd: () => { for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.abs(pr.x - K.p.cx) < 40 && Math.abs(pr.y - K.p.body.y + 20) < 40 && (A.sc.projectiles.kill(pr), n++, A.puff("spark", pr.x, pr.y, 4, "phys")); }, end: () => { s.destroy(); G.swing(A, w, K.p.cx, K.p.body.y - 22, p.dir > 0 ? -1.2 : PI + 1.2, p.dir > 0 ? 1 : PI - 1, { r: 36, m: N.md * (1 + n * 0.5) }); } }); },
    rng: (A, K, p) => { for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.hypot(pr.x - p.x, pr.y - p.y) < 50 && (A.sc.projectiles.kill(pr), A.puff("spark", pr.x, pr.y, 4, "phys")); },
    big: (A, K, p, w) => { const s = G.wspr(A, w, K.p.cx + p.dir * 10, K.p.body.y - 26, -PI / 2, { scale: 1.8 }); let n = 0; A.K.ent({ dur: 1, upd: () => { K.p.iframes = Math.max(K.p.iframes ?? 0, 0.1); for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.abs(pr.x - K.p.cx) < 60 && (A.sc.projectiles.kill(pr), n++, A.puff("spark", pr.x, pr.y, 4, "phys")); }, end: () => { s.destroy(); G.swing(A, w, K.p.cx, K.p.body.y - 22, -PI / 2, PI * 1.5, { r: 56, ms: 240, scale: 1.8, m: N.sp * (1 + n * 0.3) }); } }); } },
  S10: { nm: "도약", d: { mel: "앞으로 높이 뛰어오르며 무기를 대각선으로 크게 내려 벤다", rng: "맞은 자리 위에서 무기가 대각선으로 내려 벤다", big: "앞으로 크게 도약해 내려오며 무기로 땅까지 대각선으로 벤다" },
    mel: (A, K, p, w) => (dash(K, p.dir * 240, -360), A.later(150, () => G.swing(A, w, K.p.cx, K.p.body.y - 22, p.dir > 0 ? -1.4 : PI + 1.4, p.dir > 0 ? 0.9 : PI - 0.9, { r: 40, m: N.md }))),
    rng: (A, K, p, w) => G.swing(A, w, p.x - p.dir * 16, p.y - 20, p.dir > 0 ? -1 : PI + 1, p.dir > 0 ? 1.2 : PI - 1.2, { r: 26, m: N.lt, scale: 1.1 }),
    big: (A, K, p, w) => (dash(K, p.dir * 320, -480), A.later(260, () => G.swing(A, w, K.p.cx, K.p.body.y - 22, p.dir > 0 ? -1.5 : PI + 1.5, p.dir > 0 ? 1.1 : PI - 1.1, { r: 60, ms: 200, scale: 2.2, m: N.sp, w: 10 }))) },
  S11: { nm: "사슬", d: { mel: "무기에 사슬이 감겨 날아가 처음 걸린 적을 내 앞으로 끌어온다", rng: "맞은 적을 사슬이 걸어 내 쪽으로 끌어온다", big: "사슬 셋이 부채꼴로 날아가 걸린 적들을 한꺼번에 끌어온다" },
    mel: (A, K, p) => G.chain(A, K, K.p.cx, K.p.body.y - 22, p.ang, { len: 160, m: N.md }),
    rng: (A, K, p) => { const t = A.K.near(p.x, p.y, 40, 1)[0]; t && G.chain(A, K, K.p.cx, K.p.body.y - 22, Math.atan2(ty(t) - K.p.body.y + 22, tx(t) - K.p.cx), { len: Math.hypot(tx(t) - K.p.cx, ty(t) - K.p.body.y) + 10, m: N.lt }); },
    big: (A, K, p) => [-0.3, 0, 0.3].forEach((s, i) => A.later(i * 50, () => G.chain(A, K, K.p.cx, K.p.body.y - 22, p.ang + s, { len: 200, m: N.md }))) },
  S12: { nm: "함성", d: { mel: "무기를 치켜들고 내지른 함성이 둘레로 퍼져 적들이 잠깐 얼어붙는다", rng: "맞은 자리에서 함성 같은 충격이 퍼져 둘레 적이 잠깐 얼어붙는다", big: "무기를 높이 치켜들고 큰 함성을 질러 둘레 적이 모두 얼어붙는다" },
    mel: (A, K, p, w) => { const s = G.wspr(A, w, K.p.cx, K.p.body.y - 44, -PI / 2, { scale: 1.4 }); A.later(250, () => s.destroy()); roar(A, K.p.cx, K.p.body.y - 20, 70, N.lt); },
    rng: (A, K, p) => roar(A, p.x, p.y, 40, N.tick * 2),
    big: (A, K, p, w) => { const s = G.wspr(A, w, K.p.cx, K.p.body.y - 50, -PI / 2, { scale: 2 }); A.later(400, () => s.destroy()); roar(A, K.p.cx, K.p.body.y - 20, 130, N.md); } },
  S13: { nm: "집중", d: { mel: "무기 끝에 빛이 모였다가 앞의 적 하나를 급소 일격으로 크게 벤다", rng: "맞은 적의 급소에 빛이 꽂혀 크게 아프다", big: "무기 끝에 빛을 길게 모았다가 가장 가까운 적의 급소를 정확히 꿰뚫는다" },
    mel: (A, K, p, w) => { const t = A.K.near(p.x, p.y, 80, 1)[0]; A.flash(p.x, p.y, 8, "light", 200); t && A.later(160, () => { A.flash(tx(t), ty(t), 16, "light", 180); A.rays(tx(t), ty(t), 20, "light", 6); A.hit(t, N.sp, { kb: 100 }); }); },
    rng: (A, K, p) => { const t = A.K.near(p.x, p.y, 30, 1)[0]; t && (A.flash(tx(t), ty(t), 12, "light", 160), A.hit(t, N.md, { kb: 40 })); },
    big: (A, K, p, w) => { const t = A.K.near(K.p.cx, K.p.body.y - 20, 180, 1)[0]; for (let i = 0; i < 6; i++) A.later(i * 50, () => A.puff("star", p.x + rnd(-14, 14), p.y + rnd(-14, 14), 1, "light")); t && A.later(350, () => { const a = Math.atan2(ty(t) - K.p.body.y + 22, tx(t) - K.p.cx); G.thrust(A, w, tx(t) - Math.cos(a) * 50, ty(t) - Math.sin(a) * 50, a, { len: 50, ms: 60, m: N.huge, scale: 1.8 }); A.flash(tx(t), ty(t), 22, "light", 220); }); } },
  S14: { nm: "강타", d: { mel: "무기로 땅을 내려쳐 앞으로 금이 달리며 그 위 적이 튀어 오른다", rng: "맞은 자리에서 땅이 짧게 갈라진다", big: "무기로 땅을 세게 내려쳐 앞으로 길게 금이 달리며 적들이 튀어 오른다" },
    mel: (A, K, p) => fissure(A, K.p.cx + p.dir * 16, p.gy, p.dir, 4, N.md),
    rng: (A, K, p) => fissure(A, p.x, ground(A, p.x, p.y + 20), p.dir, 2, N.lt),
    big: (A, K, p) => fissure(A, K.p.cx + p.dir * 16, p.gy, p.dir, 8, N.sp) },
  S15: { nm: "투척", d: { mel: "무기의 작은 분신 셋이 부채꼴로 던져져 앞의 적에게 꽂힌다", rng: "맞은 자리에서 작은 분신 셋이 둘레로 흩어져 꽂힌다", big: "무기의 분신 여섯이 두 번에 걸쳐 부채꼴로 던져진다" },
    mel: (A, K, p, w) => [-0.2, 0, 0.2].forEach((s) => G.toss(A, K, w, K.p.cx, K.p.body.y - 22, p.ang + s, { m: N.lt, speed: 460, life: 0.45, scale: 0.9, pierce: 0, spin: 0 })),
    rng: (A, K, p, w) => [0, 2.1, 4.2].forEach((a) => G.toss(A, K, w, p.x, p.y, a, { m: N.tick * 2, speed: 300, life: 0.3, scale: 0.8, pierce: 0, spin: 0 })),
    big: (A, K, p, w) => [0, 1].forEach((k) => A.later(k * 140, () => [-0.3, -0.1, 0.1, 0.3].forEach((s) => G.toss(A, K, w, K.p.cx, K.p.body.y - 22, p.ang + s, { m: N.md, speed: 480, life: 0.5, scale: 1.1, pierce: 1, spin: 0 })))) },
  S16: { nm: "선풍", d: { mel: "몸을 띄워 돌려 차며 무기로 둘레를 휘감아 벤다 — 맞은 적이 떠오른다", rng: "맞은 자리에서 무기가 회오리처럼 돌며 적을 띄운다", big: "공중으로 솟구쳐 무기를 회오리처럼 돌려 둘레 적을 모두 띄운다" },
    mel: (A, K, p, w) => (dash(K, 0, -300), G.swing(A, w, K.p.cx, K.p.body.y - 30, 0, PI * 2, { r: 40, ms: 220, m: N.md, each: (t) => U.isBoss(t) || (t.body.vy = -400) })),
    rng: (A, K, p, w) => G.swing(A, w, p.x, p.y, 0, PI * 2, { r: 22, ms: 200, m: N.lt, scale: 1.1, each: (t) => U.isBoss(t) || (t.body.vy = -320) }),
    big: (A, K, p, w) => (dash(K, 0, -460), [0, 1].forEach((i) => A.later(i * 180, () => G.swing(A, w, K.p.cx, K.p.body.y - 30, 0, PI * 2, { r: 54, ms: 180, scale: 1.8, m: N.md, each: (t) => U.isBoss(t) || (t.body.vy = -520) })))) },
  S17: { nm: "잔상", d: { mel: "내 잔상 셋이 무기를 들고 앞으로 늘어서 차례로 벤다", rng: "맞은 자리에 잔상이 나타나 무기로 벤다", big: "잔상 여섯이 둘레에 나타나 무기로 차례차례 벤다" },
    mel: (A, K, p, w) => [1, 2, 3].forEach((i) => A.later(i * 70, () => { const x = K.p.cx + p.dir * i * 22; ghostBody(A, K, x); G.swing(A, w, x, K.p.body.y - 22, p.dir > 0 ? -1.2 : PI + 1.2, p.dir > 0 ? 1 : PI - 1, { r: 28, ms: 120, m: N.lt, scale: 1.2 }); })),
    rng: (A, K, p, w) => (ghostBody(A, K, p.x - p.dir * 14), G.swing(A, w, p.x - p.dir * 14, p.y, p.dir > 0 ? -1.2 : PI + 1.2, p.dir > 0 ? 1 : PI - 1, { r: 22, m: N.lt, scale: 1.1 })),
    big: (A, K, p, w) => [-3, 3, -2, 2, -1, 1].forEach((i, k) => A.later(k * 80, () => { const x = K.p.cx + i * 26; ghostBody(A, K, x); G.swing(A, w, x, K.p.body.y - 22, i < 0 ? PI + 1.2 : -1.2, i < 0 ? PI - 1 : 1, { r: 28, ms: 120, m: N.md, scale: 1.3 }); })) },
  S18: { nm: "관통", d: { mel: "무기 끝에서 한 줄기 빛이 화면 끝까지 꿰뚫고 나간다", rng: "맞은 자리에서 빛줄기가 그 방향 그대로 멀리 꿰뚫는다", big: "1초 동안 겨눈 뒤 화면 끝까지 굵은 빛줄기가 꿰뚫는다" },
    mel: (A, K, p) => pierceLine(A, p.x, p.y, p.ang, 260, N.md, 2),
    rng: (A, K, p) => pierceLine(A, p.x, p.y, p.ang, 180, N.lt, 1),
    big: (A, K, p) => { const y = K.p.body.y - 22; for (let i = 0; i < 8; i++) A.later(i * 100, () => A.bolt(K.p.cx, y, K.p.cx + p.dir * 60, y, "light", 1, 90)); A.later(850, () => pierceLine(A, K.p.cx, y, p.ang, 400, N.huge, 5)); } },
  S19: { nm: "부채", d: { mel: "무기 끝에서 날붙이 다섯이 부채꼴로 쏘아진다", rng: "맞은 자리에서 날붙이 다섯이 부채꼴로 흩어진다", big: "날붙이 열이 두 겹 부채꼴로 쏟아진다" },
    mel: (A, K, p) => G.arrows(A, p.x, p.y, p.ang, { n: 5, m: N.lt, spread: 0.18, grav: 0, key: "p_bolt" }),
    rng: (A, K, p) => G.arrows(A, p.x, p.y, -PI / 2, { n: 5, m: N.tick * 2, spread: 0.5, grav: 400, key: "p_bolt", speed: 300 }),
    big: (A, K, p) => [0, 1].forEach((k) => A.later(k * 120, () => G.arrows(A, K.p.cx, K.p.body.y - 22, p.ang, { n: 5, m: N.md, spread: 0.16 + k * 0.08, grav: 0, key: "p_bolt", gap: 20 }))) },
  S20: { nm: "덫", d: { mel: "무기를 내리찍은 자리 땅에 이빨 덫이 박혀, 밟은 적을 2초 묶는다", rng: "맞은 자리 땅에 이빨 덫이 박힌다", big: "앞 땅에 이빨 덫 셋이 줄지어 박힌다" },
    mel: (A, K, p) => trap(A, p.x + p.dir * 10, p.gy),
    rng: (A, K, p) => trap(A, p.x, ground(A, p.x, p.y + 20), { hold: 1.4, m: N.lt }),
    big: (A, K, p) => [1, 2, 3].forEach((i) => { const x = K.p.cx + p.dir * i * 34; trap(A, x, ground(A, x, p.gy), { hold: 2, m: N.md }); }) },
  S21: { nm: "박치기", d: { mel: "어깨로 짧게 들이받으며 앞의 적을 밀어내고 날아오던 투사체를 지운다", rng: "맞은 자리에서 충격이 터져 적을 밀어내고 투사체를 지운다", big: "어깨를 앞세워 크게 들이받아 앞의 적을 멀리 날리고 투사체를 지운다" },
    mel: (A, K, p) => { dash(K, p.dir * 360); A.gust({ x: K.p.cx, y: K.p.body.y - 14, dir: p.dir, w: 50, m: N.md, kb: 420, up: 80 }); clearShots(A, K.p.cx + p.dir * 20, K.p.body.y - 20, 50); },
    rng: (A, K, p) => { A.gust({ x: p.x, y: p.y + 6, dir: p.dir, w: 30, m: N.lt, kb: 260, up: 60 }); clearShots(A, p.x, p.y, 40); },
    big: (A, K, p) => { dash(K, p.dir * 560); A.gust({ x: K.p.cx, y: K.p.body.y - 14, dir: p.dir, w: 90, m: N.sp, kb: 700, up: 160 }); clearShots(A, K.p.cx + p.dir * 30, K.p.body.y - 20, 90); } },
  S22: { nm: "처형", d: { mel: "체력이 적게 남은 적이 있으면 무기가 그 목을 내려쳐 크게 벤다", rng: "체력이 적게 남은 적을 맞히면 무기가 나타나 내려친다", big: "둘레에서 가장 약한 적 셋의 목을 무기가 차례로 내려친다" },
    mel: (A, K, p, w) => { const t = A.K.near(p.x, p.y, 70, 4).find((u) => u.hp / u.maxHp < 0.35); t && execute(A, w, t, N.huge); },
    rng: (A, K, p, w) => { const t = A.K.near(p.x, p.y, 30, 1)[0]; t && t.hp / t.maxHp < 0.35 && execute(A, w, t, N.big); },
    big: (A, K, p, w) => A.K.near(K.p.cx, K.p.body.y - 20, 160, 8).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 3).forEach((t, i) => A.later(i * 150, () => !t.dead && execute(A, w, t, N.big))) },
  S23: { nm: "난무", d: { mel: "둘레 적 사이를 세 번 번쩍이며 오가 무기로 벤다", rng: "맞은 자리 둘레 적 사이를 무기 그림자가 번쩍이며 오가 벤다", big: "화면 안 적들 사이를 여덟 번 오가며 무기로 베는 동안 맞지 않는다" },
    mel: (A, K, p, w) => flurry(A, K, w, 3, N.lt),
    rng: (A, K, p, w) => A.K.near(p.x, p.y, 70, 3).forEach((t, i) => A.later(i * 60, () => G.swing(A, w, tx(t), ty(t), 0, PI, { r: 16, ms: 80, m: N.lt, scale: 1 }))),
    big: (A, K, p, w) => flurry(A, K, w, 8, N.md) },
  S24: { nm: "회수", d: { mel: "무기를 앞으로 던졌다가 손으로 되돌려 받는다 — 갈 때도 올 때도 벤다", rng: "맞은 자리에서 무기가 튕겨 손으로 돌아오며 벤다", big: "무기를 크게 던져 멀리 날렸다가 되돌려 받으며 길 위 적을 두 번 벤다" },
    mel: (A, K, p, w) => G.toss(A, K, w, K.p.cx, K.p.body.y - 22, p.ang, { m: N.md, speed: 400, back: 1, turn: 0.35 }),
    rng: (A, K, p, w) => G.toss(A, K, w, p.x, p.y, p.ang + PI, { m: N.lt, speed: 360, back: 1, turn: 0.05, scale: 1.1 }),
    big: (A, K, p, w) => G.toss(A, K, w, K.p.cx, K.p.body.y - 22, p.ang, { m: N.sp, speed: 460, back: 1, turn: 0.6, scale: 2.2, r: 16, life: 2 }) },
};
function fissure(A, x, g, dir, n, m) {
  A.crack(x, g, n * 20, "earth", dir), A.shake(2 + n * 0.5), A.snd("thud", 0.9);
  for (let i = 0; i < n; i++) A.later(i * 40, () => { const xx = x + dir * i * 20, gg = A.gy(xx, g - 10); A.puff("rock", xx, gg, 3, "earth"); A.K.trect(xx - 12, xx + 12, gg - 36, gg + 4).forEach((t) => A.hit(t, m, { el: "earth", up: 280, kb: 40 })); });
}
function pierceLine(A, x, y, ang, L, m, w) {
  const x1 = x + Math.cos(ang) * L, y1 = y + Math.sin(ang) * L;
  A.bolt(x, y, x1, y1, "light", w, 220), A.bolt(x, y, x1, y1, "phys", 1, 160);
  const seen = new Set();
  for (let d = 0; d <= L; d += 10) A.K.tin(x + Math.cos(ang) * d, y + Math.sin(ang) * d, 10).forEach((t) => !seen.has(t) && (seen.add(t), A.hit(t, m, { kb: 80 })));
}
const clearShots = (A, x, y, r) => { for (const pr of A.sc.projectiles?.list ?? []) pr.active && pr.owner === "enemy" && Math.hypot(pr.x - x, pr.y - y) < r && (A.sc.projectiles.kill(pr), A.puff("spark", pr.x, pr.y, 3, "phys")); };
function execute(A, w, t, m) { const s = G.wspr(A, w, tx(t), ty(t) - 50, PI / 2, { scale: 1.8 }); A.sc.tweens.add({ targets: s, y: ty(t) - 6, duration: 90, ease: "Quad.easeIn", onComplete: () => { A.hit(t, m, { kb: 60 }); A.flash(tx(t), ty(t), 18, "phys", 160); A.shake(4); A.later(160, () => s.destroy()); } }); }
function flurry(A, K, w, n, m) {
  const ts = A.K.near(K.p.cx, K.p.body.y - 20, 200, 8);
  if (!ts.length) return;
  for (let i = 0; i < n; i++) A.later(i * 90, () => { const t = ts[i % ts.length]; if (t.dead) return; K.p.iframes = Math.max(K.p.iframes ?? 0, 0.15); const d = i % 2 ? 1 : -1; A.bolt(K.p.cx, K.p.body.y - 20, tx(t) + d * 14, ty(t), "phys", 1, 120); K.p.body.x = tx(t) + d * (t.body.w / 2 + 8); K.p.facing = -d; G.swing(A, w, K.p.cx, K.p.body.y - 22, d < 0 ? -1.2 : PI + 1.2, d < 0 ? 1 : PI - 1, { r: 26, ms: 70, m, scale: 1.2 }); });
}
// 잔상 (내 몸 그림자)
function ghostBody(A, K, x) { const s = A.sc.add.rectangle(x, K.p.body.y - 14, 10, 26, 0x8090c0, 0.35).setDepth(27); A.sc.tweens.add({ targets: s, alpha: 0, duration: 260, onComplete: () => s.destroy() }); }

// ── 조합 만들기 ──
const NN = { W01: "장검", W02: "대검", W03: "쌍검", W04: "세검", W05: "창", W06: "도끼", W07: "망치", W08: "대낫", W09: "채찍", W10: "건틀릿", W11: "장궁", W12: "석궁", W13: "차크람", W14: "지팡이", W15: "마도서", W16: "사슬낫", B01: "녹은 검", B10: "폭풍 깃" };
export const WSBOOK = {};
for (const w of WEAPONS) for (const [s, S] of Object.entries(SKILL)) {
  const B = BASE_SP[w], kind = B.kind, key = `${w}+${s}`;
  const E = { n: `${S.nm} ${NN[w]}`, d: kind === "shot" ? `${B.lt} — 두 발에 한 번, ${S.d.rng}. 특수: ${B.spD} ${S.d.big}` : `${B.lt} — 마지막 타에 ${S.d.mel}. 특수: ${B.spD} ${S.d.big}` };
  const pt = (K, k = 1) => { const q = U.tip(K, k, -22); return { x: q.x, y: q.y, ang: fd(K) > 0 ? 0 : PI, dir: fd(K), gy: K.p.body.y, kind }; };
  if (kind === "shot") {
    let k = 0;
    E.shot = (A, K, C, pr) => { if (++k % 2) return; U.ride(A, K, pr, { el: "phys", hit: (t, x, y) => S.rng(A, K, { x, y, ang: Math.atan2(pr.vy, pr.vx), dir: Math.sign(pr.vx) || 1, gy: gy(t), kind }, w), end: (x, y) => S.rng(A, K, { x, y, ang: Math.atan2(pr.vy, pr.vx), dir: Math.sign(pr.vx) || 1, gy: ground(A, x, y + 20), kind }, w) }); };
  } else E.strike = (A, K, C) => U.lastHit(C, K) && S.mel(A, K, pt(K), w);
  const big = { big: (A, K, p) => S.big(A, K, p, w) };
  const sp = B.mkSp(big);
  E.sp = {};
  sp.ph && (E.sp.ph = (A, K, c, ph, X) => sp.ph(A, K, c, ph, X, big));
  sp.tick && (E.sp.tick = (A, K, c, dt, X, I) => sp.tick(A, K, c, dt, X, I, big));
  sp.start && (E.sp.start = (A, K, c, X, I) => sp.start(A, K, c, X, I, big));
  WSBOOK[key] = E;
}
void rnd;
export { SKILL }; // 방어구+스킬(fusion/as.js)도 같은 기술 동작을 쓴다
