// 무기+무기 조합책 (5단계 WW, 153쌍): 바탕 무기가 휘두른 그 자리에서 혼 무기가 실제 모습으로 나타나 제 동작으로 이어받는다
//   바탕(BASE) = 언제 · 어디서(마지막 타의 칼끝 · 특수의 착지 · 화살이 박힌 자리)와 동작 종류(kind)
//   혼(SOUL) = 그 자리에서 무엇을 하나 — 동작 종류마다 다르게 움직인다 (창 혼: 베기면 칼끝에서 창이 뻗고 · 내려찍기면 땅에서 창이 솟고 · 쏘기면 화살이 투창이 됨)
//   키 = "바탕+혼" (무기 순서 W01 … W16 · B01 · B10 중 앞쪽이 바탕) · 부품 fusion/wwkit.js · 수치 balance.js FUSE_FX.wm
import { FUSE_FX } from "../balance.js";
import * as U from "./wmkit.js";
import * as G from "./wwkit.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy, fd, rnd } = U;
const ground = (A, x, y) => A.gy(x, y - 10);
const ORDER = ["W01", "W02", "W03", "W04", "W05", "W06", "W07", "W08", "W09", "W10", "W11", "W12", "W13", "W14", "W15", "W16", "B01", "B10"];

// ── 혼 무기: 동작 종류(kind)마다 그 자리 pt = { x, y, ang, dir, gy, kind } 에서 무엇을 하나 ──
//   mel(melee 바탕의 마지막 타) · rng(쏘는 바탕의 화살 · 볼트 · 원반 · 마력탄 · 책장이 닿은 자리) · big(특수)
//   d = 화면에 보이는 그대로의 설명 조각
const slashy = (k) => k === "slash" || k === "sweep";
const SOUL = {
  W01: {
    nm: "참검", d: { slash: "마지막 베기를 장검 한 자루가 이어받아 같은 궤적을 한 번 더 크게 벤다", heavy: "내려친 자리에서 장검이 솟구치며 위로 베어 올린다", thrust: "찌른 끝에서 장검이 나타나 앞을 가로로 벤다", lash: "끝이 닿은 자리에서 장검이 휘돌며 벤다", punch: "주먹 끝에서 장검이 뽑혀 나와 앞을 벤다", rng: "닿은 자리에서 장검이 나타나 둘레를 한 번 벤다", big: "커다란 장검이 하늘에서 내려와 앞을 크게 가로 벤다" },
    mel: (A, K, p) => p.kind === "heavy" ? G.swing(A, "W01", p.x, p.gy - 10, -PI / 2 + p.dir * 0.2 + 1.2, -PI / 2 - 0.4, { r: 40, m: N.md }) : G.swing(A, "W01", p.x, p.y, p.dir > 0 ? -1.4 : PI + 1.4, p.dir > 0 ? 1.1 : PI - 1.1, { r: 40, m: N.md }),
    rng: (A, K, p) => G.swing(A, "W01", p.x, p.y, -PI, PI * 0.6, { r: 26, ms: 200, m: N.lt }),
    big: (A, K, p) => G.swing(A, "W01", p.x, p.y - 10, p.dir > 0 ? -1.6 : PI + 1.6, p.dir > 0 ? 1.2 : PI - 1.2, { r: 70, ms: 220, scale: 2.6, m: N.sp, w: 10 }),
  },
  W02: {
    nm: "거검", d: { slash: "마지막 베기 끝에 거대한 대검이 위에서 떨어져 앞 땅을 가른다", heavy: "내려친 자리 위로 더 큰 대검이 겹쳐 떨어져 땅을 깊이 가른다", thrust: "찌른 끝 너머로 대검이 떨어져 땅을 가른다", lash: "끝이 닿은 자리로 대검이 떨어져 꽂힌다", punch: "주먹 앞으로 대검이 떨어져 땅에 꽂힌다", rng: "닿은 자리 위로 대검이 떨어져 꽂힌다", big: "하늘에서 거대한 대검이 떨어져 땅을 길게 가른다" },
    mel: (A, K, p) => G.slam(A, "W02", p.x + p.dir * 16, p.gy, { m: N.md, scale: 2.2, crack: 50 }),
    rng: (A, K, p) => G.slam(A, "W02", p.x, ground(A, p.x, p.y + 20), { m: N.md, scale: 1.8, h: 80 }),
    big: (A, K, p) => G.slam(A, "W02", p.x, p.gy, { m: N.sp, scale: 3.2, h: 140, crack: 110, w: 54, shake: 7, then: (x, g) => M_fissure(A, x, g, p.dir) }),
  },
  W03: {
    nm: "쌍인", d: { slash: "마지막 베기와 함께 단검 둘이 갈라져 날아가 앞의 적에게 꽂힌다", heavy: "내려친 자리에서 단검 넷이 사방으로 튀어 오른다", thrust: "찌른 끝 양옆으로 단검 둘이 엇갈려 찌른다", lash: "끝이 닿은 자리에서 단검 둘이 튀어 나가 둘레 적을 찌른다", punch: "주먹 양옆으로 단검 둘이 빠르게 찔러 들어간다", rng: "닿은 자리에서 단검 둘이 갈라져 둘레 적에게 날아간다", big: "단검 여덟 자루가 둘레에 소나기처럼 쏟아진다" },
    mel: (A, K, p) => p.kind === "heavy" ? [0.6, 1.3, 1.9, 2.5].forEach((a) => G.toss(A, K, "W03", p.x, p.gy - 8, -a, { m: N.tick * 2, speed: 300, grav: 600, scale: 1, life: 0.6, pierce: 1 })) : p.kind === "thrust" || p.kind === "punch" ? [-1, 1].forEach((s) => G.thrust(A, "W03", p.x, p.y + s * 8, p.ang - s * 0.25, { len: 40, ms: 70, m: N.lt, scale: 1.1 })) : [-0.15, 0.15].forEach((s) => G.toss(A, K, "W03", p.x, p.y, p.ang + s, { m: N.lt, speed: 460, life: 0.4, scale: 1, pierce: 1, spin: 0 })),
    rng: (A, K, p) => A.K.near(p.x, p.y, 90, 2).forEach((t) => G.toss(A, K, "W03", p.x, p.y, Math.atan2(ty(t) - p.y, tx(t) - p.x), { m: N.lt, speed: 420, life: 0.4, scale: 1, pierce: 0, spin: 0 })),
    big: (A, K, p) => { for (let i = 0; i < 8; i++) A.later(i * 40, () => G.toss(A, K, "W03", p.x + rnd(-50, 50), p.y - 100, PI / 2 + rnd(-0.2, 0.2), { m: N.lt, speed: 520, life: 0.5, scale: 1.1, pierce: 1, spin: 0 })); },
  },
  W04: {
    nm: "세침", d: { slash: "마지막 베기 끝에서 레이피어가 튀어나와 가장 가까운 적을 정확히 꿰뚫는다", heavy: "내려친 자리에서 레이피어 셋이 앞으로 잇달아 찌른다", thrust: "찌른 끝에서 레이피어가 한 번 더 멀리 꿰뚫는다", lash: "끝이 닿은 자리에서 레이피어가 가장 가까운 적을 찌른다", punch: "주먹 끝에서 레이피어가 곧게 꿰뚫는다", rng: "닿은 자리에서 레이피어가 나타나 다음 적을 꿰뚫는다", big: "레이피어 다섯 자루가 둘레 적들을 하나씩 정확히 꿰뚫는다" },
    mel: (A, K, p) => { if (p.kind === "heavy") return [0, 1, 2].forEach((i) => A.later(i * 70, () => G.thrust(A, "W04", p.x, p.y - 8, p.ang, { len: 50 + i * 14, ms: 80, m: N.lt, scale: 1.3 }))); const t = A.K.near(p.x, p.y, 110, 1)[0]; G.thrust(A, "W04", p.x, p.y, t ? Math.atan2(ty(t) - p.y, tx(t) - p.x) : p.ang, { len: t ? Math.min(100, Math.hypot(tx(t) - p.x, ty(t) - p.y) + 10) : 80, ms: 70, m: N.md, scale: 1.4 }); },
    rng: (A, K, p) => { const t = A.K.near(p.x, p.y, 100, 2)[1]; t && G.thrust(A, "W04", p.x, p.y, Math.atan2(ty(t) - p.y, tx(t) - p.x), { len: Math.min(100, Math.hypot(tx(t) - p.x, ty(t) - p.y) + 10), ms: 70, m: N.lt, scale: 1.2 }); },
    big: (A, K, p) => A.K.near(p.x, p.y, 140, 5).forEach((t, i) => A.later(i * 60, () => { const a = Math.atan2(ty(t) - p.y, tx(t) - p.x), sx = tx(t) - Math.cos(a) * 50, sy = ty(t) - Math.sin(a) * 50; G.thrust(A, "W04", sx, sy, a, { len: 46, ms: 60, m: N.md, scale: 1.4 }); })),
  },
  W05: {
    nm: "장창", d: { slash: "마지막 베기 끝에서 칼날이 창으로 길게 뻗어 멀리 찌른다", heavy: "내려친 자리 앞 땅에서 창 셋이 비스듬히 솟아 찌른다", thrust: "찌른 끝에서 창이 한 번 더 길게 뻗어 줄지은 적을 꿰뚫는다", lash: "끝에 창이 매달려 날아가 꽂힌다", punch: "주먹 끝에서 창이 곧게 뻗어 멀리 찌른다", rng: "닿은 자리에서 투창이 뒤따라 날아와 꽂힌다", big: "창 다섯 자루가 하늘에서 비스듬히 내리꽂혀 땅에 박힌다" },
    mel: (A, K, p) => p.kind === "heavy" ? [0, 1, 2].forEach((i) => A.later(i * 60, () => { const x = p.x + p.dir * (16 + i * 20); G.thrust(A, "W05", x, ground(A, x, p.gy) + 6, -PI / 2 + p.dir * 0.35, { len: 40, ms: 80, m: N.lt, scale: 1.5 }); })) : p.kind === "lash" ? G.toss(A, K, "W05", p.x, p.y, p.ang, { m: N.md, speed: 520, life: 0.5, spin: 0, scale: 1.6 }) : G.thrust(A, "W05", p.x, p.y, p.ang, { len: p.kind === "thrust" ? 110 : 90, ms: 100, m: N.md, scale: 1.8 }),
    rng: (A, K, p) => G.toss(A, K, "W05", p.x - p.dir * 60, p.y - 30, Math.atan2(30, p.dir * 60), { m: N.md, speed: 520, life: 0.3, spin: 0, scale: 1.5 }),
    big: (A, K, p) => { for (let i = 0; i < 5; i++) A.later(i * 60, () => { const x = p.x + p.dir * (i - 1) * 22; G.toss(A, K, "W05", x - p.dir * 50, p.gy - 140, Math.atan2(130, p.dir * 50), { m: N.md, speed: 640, life: 0.28, spin: 0, scale: 1.8, pierce: 9 }); }); },
  },
  W06: {
    nm: "쇄부", d: { slash: "마지막 베기 끝에서 도끼가 날아가 처음 닿은 적을 찍어 내 앞으로 끌고 돌아온다", heavy: "내려친 자리에서 도끼가 땅을 쪼개며 앞으로 미끄러진다", thrust: "찌른 끝에서 도끼가 날아가 적을 찍어 끌고 온다", lash: "끝에 도끼가 걸려 적을 찍어 끌어온다", punch: "주먹 다음에 도끼가 내려와 앞을 쪼갠다", rng: "닿은 자리에서 도끼가 나타나 내려 쪼갠다", big: "커다란 도끼가 돌며 날아가 줄지은 적을 찍고 돌아온다" },
    mel: (A, K, p) => p.kind === "heavy" || p.kind === "punch" ? G.swing(A, "W06", p.x, p.y - 6, -PI / 2 - p.dir * 0.3, p.dir > 0 ? 0.6 : PI - 0.6, { r: 32, m: N.md, then: (x, y) => (A.crack(x, ground(A, x, y + 20), 40, "earth", p.dir), A.puff("rock", x, ground(A, x, y + 20), 6, "earth")) }) : G.toss(A, K, "W06", p.x, p.y, p.ang, { m: N.md, speed: 380, back: 1, turn: 0.3, hit: (t) => U.isBoss(t) || (t.body.vx = -p.dir * 260) }),
    rng: (A, K, p) => G.swing(A, "W06", p.x, p.y - 20, -PI / 2 - 0.3, 0.8, { r: 26, m: N.md }),
    big: (A, K, p) => G.toss(A, K, "W06", p.x, p.y, p.ang, { m: N.sp, speed: 420, back: 1, turn: 0.45, scale: 2.4, r: 16 }),
  },
  W07: {
    nm: "철퇴", d: { slash: "마지막 베기 끝에 전투망치가 떨어져 내리찍고 양옆으로 충격이 퍼진다", heavy: "내려친 자리에 망치가 한 번 더 겹쳐 떨어져 충격이 두 배로 퍼진다", thrust: "찌른 끝 너머로 망치가 떨어져 땅을 울린다", lash: "끝이 닿은 자리로 망치가 떨어진다", punch: "주먹과 함께 망치가 앞으로 내질러져 적을 멀리 날린다", rng: "닿은 자리로 망치가 떨어져 땅을 울린다", big: "커다란 망치가 떨어져 땅이 크게 울리고 둘레 적이 튀어 오른다" },
    mel: (A, K, p) => p.kind === "punch" ? G.punch(A, "W07", p.x, p.y, p.dir, { m: N.md, kb: 520, scale: 2 }) : G.slam(A, "W07", p.x + p.dir * 14, p.gy, { m: N.md, scale: 2, then: (x, g) => [-1, 1].forEach((d) => A.K.trect(Math.min(x, x + d * 70), Math.max(x, x + d * 70), g - 30, g + 4).forEach((t) => A.hit(t, N.lt, { el: "earth", up: 220, kb: 60 }))) }),
    rng: (A, K, p) => G.slam(A, "W07", p.x, ground(A, p.x, p.y + 20), { m: N.md, scale: 1.7, h: 70 }),
    big: (A, K, p) => G.slam(A, "W07", p.x, p.gy, { m: N.sp, scale: 3, h: 130, shake: 8, w: 60, then: (x, g) => (A.quake({ m: N.lt, shake: 6 }), A.K.trect(x - 110, x + 110, g - 40, g + 4).forEach((t) => A.hit(t, N.lt, { up: 300 }))) }),
  },
  W08: {
    nm: "명낫", d: { slash: "마지막 베기를 대낫이 이어받아 뒤에서 앞으로 크게 휩쓸며 둘레 적을 앞으로 끌어온다", heavy: "내려친 자리 둘레를 대낫이 빙 휩쓸어 적을 한데 모은다", thrust: "찌른 끝에서 대낫이 나타나 앞의 적을 걸어 끌어온다", lash: "끝에 대낫이 걸려 적을 휩쓸어 끌어온다", punch: "주먹 다음에 대낫이 둘레를 휩쓸어 적을 앞으로 모은다", rng: "닿은 자리에서 대낫이 둘레를 한 바퀴 휩쓴다", big: "거대한 대낫이 내 둘레를 크게 한 바퀴 휩쓸며 적을 모두 끌어모은다" },
    mel: (A, K, p) => G.swing(A, "W08", K.p.cx, K.p.body.y - 22, p.dir > 0 ? PI + 0.6 : -0.6, p.dir > 0 ? 0.3 : PI - 0.3, { r: 56, ms: 200, m: N.lt, scale: 1.8, each: (t) => U.isBoss(t) || (t.body.vx = (K.p.cx + p.dir * 24 - tx(t)) * 4) }),
    rng: (A, K, p) => G.swing(A, "W08", p.x, p.y, -PI, PI, { r: 30, ms: 220, m: N.lt, each: (t) => U.isBoss(t) || (t.body.vx = (p.x - tx(t)) * 4) }),
    big: (A, K, p) => G.swing(A, "W08", K.p.cx, K.p.body.y - 22, -PI / 2, PI * 1.5, { r: 80, ms: 320, m: N.md, scale: 2.4, w: 10, each: (t) => U.isBoss(t) || (t.body.vx = (K.p.cx + p.dir * 24 - tx(t)) * 5) }),
  },
  W09: {
    nm: "편", d: { slash: "마지막 베기 끝에서 칼날이 채찍으로 풀려 멀리까지 후려친다", heavy: "내려친 자리에서 채찍 둘이 양쪽으로 땅을 훑으며 후려친다", thrust: "찌른 끝에서 채찍이 풀려 나가 더 먼 적을 후려친다", lash: "끝에서 채찍이 한 번 더 풀려 더 멀리 후려친다", punch: "주먹 끝에서 채찍이 뻗어 나가 멀리 후려친다", rng: "닿은 자리에서 채찍이 휘감아 둘레 적을 후려친다", big: "채찍 셋이 부채꼴로 뻗어 앞의 넓은 곳을 후려친다" },
    mel: (A, K, p) => p.kind === "heavy" ? [-1, 1].forEach((d) => G.lash(A, p.x, p.gy - 6, d > 0 ? 0 : PI, { len: 90, m: N.lt })) : G.lash(A, p.x, p.y, p.ang, { len: p.kind === "lash" ? 160 : 130, m: N.md }),
    rng: (A, K, p) => G.lash(A, p.x, p.y, rnd(0, PI * 2), { len: 60, m: N.lt }),
    big: (A, K, p) => [-0.35, 0, 0.35].forEach((s, i) => A.later(i * 60, () => G.lash(A, p.x, p.y, p.ang + s, { len: 170, m: N.md }))),
  },
  W10: {
    nm: "권", d: { slash: "마지막 베기 다음에 건틀릿 주먹이 앞으로 내질러져 적을 멀리 날린다", heavy: "내려친 자리에서 주먹이 땅을 쳐 둘레 적이 튀어 오른다", thrust: "찌른 끝에서 주먹이 터져 나와 적을 멀리 날린다", lash: "끝이 닿은 자리에서 주먹이 날아들어 적을 친다", punch: "주먹 위로 큰 건틀릿이 겹쳐 한 번 더 내질러진다", rng: "닿은 자리에서 건틀릿 주먹이 튀어나와 적을 친다", big: "커다란 건틀릿이 앞의 적을 움켜쥐어 땅에 메친다" },
    mel: (A, K, p) => p.kind === "heavy" ? G.slam(A, "W10", p.x, p.gy, { m: N.md, scale: 2, up: 360, crack: 20 }) : G.punch(A, "W10", p.x - p.dir * 10, p.y, p.dir, { m: N.md, scale: p.kind === "punch" ? 2.6 : 2 }),
    rng: (A, K, p) => G.punch(A, "W10", p.x - p.dir * 20, p.y, p.dir, { m: N.lt, len: 24 }),
    big: (A, K, p) => { const t = A.K.near(p.x, p.y, 70, 1)[0]; if (!t) return G.punch(A, "W10", p.x - p.dir * 20, p.y, p.dir, { m: N.sp, scale: 3 }); G.punch(A, "W10", tx(t) - p.dir * 30, ty(t), p.dir, { m: N.md, scale: 2.6, kb: 0, then: () => { U.isBoss(t) || (t.body.vy = 600); A.later(140, () => (A.hit(t, N.sp, { st: { stun: 0.6 } }), A.shake(5), A.puff("rock", tx(t), gy(t), 10, "earth"))); } }); },
  },
  W11: {
    nm: "궁", d: { slash: "마지막 베기를 따라 화살 셋이 휘두른 방향으로 쏘아진다", heavy: "내려친 순간 화살 다섯이 앞으로 낮게 쏘아진다", thrust: "찌른 끝에서 화살 셋이 곧게 이어 쏘아진다", lash: "끝에서 화살 셋이 부채로 쏘아진다", punch: "주먹 끝에서 화살 둘이 튀어 나간다", rng: "닿은 자리 위로 화살 셋이 떨어져 꽂힌다", big: "하늘에서 화살비가 앞을 넓게 뒤덮는다" },
    mel: (A, K, p) => G.arrows(A, p.x, p.y, p.ang, { n: p.kind === "heavy" ? 5 : p.kind === "punch" ? 2 : 3, m: N.lt, spread: p.kind === "lash" ? 0.25 : 0.08, grav: 120 }),
    rng: (A, K, p) => { for (let i = 0; i < 3; i++) A.later(i * 60, () => U.fly(A, { key: "p_arrow", x: p.x + rnd(-20, 20), y: p.y - 120, ang: PI / 2, speed: 600, life: 0.4, r: 5, m: N.lt, face: !0, trail: 0 })); },
    big: (A, K, p) => { for (let i = 0; i < 14; i++) A.later(i * 35, () => U.fly(A, { key: "p_arrow", x: p.x + p.dir * rnd(0, 130) - p.dir * 40, y: p.gy - 170, ang: PI / 2 + p.dir * 0.2, speed: 640, life: 0.45, r: 5, m: N.lt, face: !0, trail: 0 })); },
  },
  W12: {
    nm: "노", d: { slash: "마지막 베기 끝에서 석궁 볼트가 앞으로 곧게 꿰뚫고 나가 벽에 박힌다", heavy: "내려친 자리에서 볼트 셋이 앞으로 낮게 쏘아진다", thrust: "찌른 끝에서 볼트가 그 방향 그대로 멀리 꿰뚫는다", lash: "끝에서 볼트가 쏘아져 줄지은 적을 꿰뚫는다", punch: "주먹 끝에서 볼트가 쏘아진다", rng: "닿은 자리를 향해 볼트가 뒤따라 꽂힌다", big: "무거운 볼트 다섯이 앞으로 일제히 꿰뚫고 나간다" },
    mel: (A, K, p) => (p.kind === "heavy" ? [-0.05, 0, 0.05] : [0]).forEach((s) => G.bolt(A, p.x, p.y, p.ang + s, { m: N.md, pierce: 4 })),
    rng: (A, K, p) => G.bolt(A, K.p.cx, K.p.body.y - 18, Math.atan2(p.y - K.p.body.y + 18, p.x - K.p.cx), { m: N.lt }),
    big: (A, K, p) => { for (let i = 0; i < 5; i++) A.later(i * 50, () => G.bolt(A, K.p.cx, K.p.body.y - 30 + i * 6, p.ang, { m: N.md, pierce: 6 })); },
  },
  W13: {
    nm: "륜", d: { slash: "마지막 베기 끝에서 차크람이 날아가 벽 · 바닥에 튕기며 베고 돌아온다", heavy: "내려친 자리에서 차크람 둘이 양쪽으로 튕겨 나간다", thrust: "찌른 끝에서 차크람이 날아가 튕기며 벤다", lash: "끝에서 차크람이 떨어져 나가 튕기며 벤다", punch: "주먹 끝에서 차크람이 튕겨 나간다", rng: "닿은 자리에서 차크람이 튀어 올라 둘레를 튕기며 벤다", big: "차크람 셋이 사방으로 튕기며 둘레를 베고 다닌다" },
    mel: (A, K, p) => (p.kind === "heavy" ? [-1, 1] : [p.dir]).forEach((d) => G.disc(A, K, p.x, p.y, d > 0 ? -0.15 : PI + 0.15, { m: N.lt, back: 1, turn: 0.6, life: 1.4 })),
    rng: (A, K, p) => G.disc(A, K, p.x, p.y, -PI / 2 + rnd(-0.6, 0.6), { m: N.lt, life: 0.9, speed: 300 }),
    big: (A, K, p) => [-0.6, -PI / 2, PI + 0.6].forEach((a) => G.disc(A, K, p.x, p.y - 10, a, { m: N.md, life: 1.8, speed: 380, scale: 1.8 })),
  },
  W14: {
    nm: "룬", d: { slash: "마지막 베기가 지나간 땅에 룬 원이 새겨져 맥박마다 원 안을 친다", heavy: "내려친 자리에 룬 원이 새겨져 맥박마다 원 안을 친다", thrust: "찌른 끝 아래 땅에 룬 원이 새겨진다", lash: "끝이 닿은 자리에 룬 원이 새겨진다", punch: "주먹이 친 자리에 룬 원이 새겨진다", rng: "닿은 자리 땅에 작은 룬 원이 새겨져 맥박친다", big: "큰 룬 원이 땅에 새겨져 맥박마다 원 안의 적을 느리게 하고 친다" },
    mel: (A, K, p) => G.rune(A, p.x + p.dir * 10, p.gy, { R: 34, dur: 1.6, n: 3, m: N.lt }),
    rng: (A, K, p) => G.rune(A, p.x, ground(A, p.x, p.y + 20), { R: 22, dur: 1.2, n: 2, m: N.tick * 2 }),
    big: (A, K, p) => G.rune(A, p.x, p.gy, { R: 64, dur: 3, n: 6, m: N.lt, st: { chill: 1 } }),
  },
  W15: {
    nm: "서", d: { slash: "마지막 베기를 따라 마도서 책장이 부채꼴로 흩날리며 벤다", heavy: "내려친 자리에서 책장들이 솟구쳐 흩날리며 벤다", thrust: "찌른 끝에서 책장들이 앞으로 흩날린다", lash: "끝에서 책장들이 흩날리며 벤다", punch: "주먹 끝에서 책장들이 흩날린다", rng: "닿은 자리에서 책장들이 흩날리며 둘레를 벤다", big: "책장 한 무더기가 회오리처럼 흩날리며 둘레를 벤다" },
    mel: (A, K, p) => G.pages(A, p.x, p.y, p.kind === "heavy" ? -PI / 2 : p.ang, { n: 5, m: N.tick * 2, spread: p.kind === "heavy" ? 0.5 : 0.18 }),
    rng: (A, K, p) => G.pages(A, p.x, p.y, -PI / 2, { n: 4, m: N.tick * 2, spread: 0.7 }),
    big: (A, K, p) => { for (let k = 0; k < 4; k++) A.later(k * 100, () => G.pages(A, p.x, p.y - 10, k * 1.6, { n: 5, m: N.lt, spread: 1.2, life: 0.7 })); },
  },
  W16: {
    nm: "쇄겸", d: { slash: "마지막 베기 끝에서 사슬낫이 날아가 처음 걸린 적을 내 앞으로 끌어온다", heavy: "내려친 자리에서 사슬낫 둘이 양쪽으로 날아가 적을 끌어온다", thrust: "찌른 끝에서 사슬낫이 날아가 적을 걸어 끌어온다", lash: "끝에서 사슬낫이 더 멀리 날아가 적을 걸어 끌어온다", punch: "주먹 끝에서 사슬낫이 날아가 적을 끌어온다", rng: "닿은 자리 둘레 적을 사슬낫이 걸어 내 쪽으로 끌어온다", big: "사슬낫 셋이 부채꼴로 날아가 걸린 적들을 한꺼번에 끌어온다" },
    mel: (A, K, p) => (p.kind === "heavy" ? [0, PI] : [p.ang]).forEach((a) => G.chain(A, K, p.x, p.y, a, { len: 150, m: N.lt })),
    rng: (A, K, p) => { const t = A.K.near(p.x, p.y, 60, 1)[0]; t && G.chain(A, K, K.p.cx, K.p.body.y - 22, Math.atan2(ty(t) - K.p.body.y + 22, tx(t) - K.p.cx), { len: Math.hypot(tx(t) - K.p.cx, ty(t) - K.p.body.y) + 10, m: N.lt }); },
    big: (A, K, p) => [-0.3, 0, 0.3].forEach((s, i) => A.later(i * 50, () => G.chain(A, K, K.p.cx, K.p.body.y - 22, p.ang + s, { len: 200, m: N.md }))),
  },
  B01: {
    nm: "용암", d: { slash: "마지막 베기 궤적이 시뻘겋게 달아올라 녹은 쇳물 불씨가 쏟아진다", heavy: "내려친 자리에서 쇳물이 튀어 올라 둘레에 불씨가 떨어진다", thrust: "찌른 끝에서 쇳물이 튀어 앞에 불씨가 쏟아진다", lash: "끝이 닿은 자리에서 쇳물 불씨가 튄다", punch: "달군 주먹이 닿은 자리에서 쇳물이 튄다", rng: "닿은 자리에서 쇳물이 튀어 불씨가 떨어진다", big: "녹은 검 한 자루가 땅에 꽂혀 둘레로 쇳물이 흘러 불탄다" },
    mel: (A, K, p) => { slashy(p.kind) && A.slash(K.p.cx, K.p.body.y - 22, 36, p.dir > 0 ? -1.3 : PI + 1.3, p.dir > 0 ? 1 : PI - 1, "fire", 8, 400); G.embers(A, p.x, p.y, p.kind === "heavy" ? 7 : 5, { m: N.tick }); },
    rng: (A, K, p) => G.embers(A, p.x, p.y, 4, { m: N.tick }),
    big: (A, K, p) => G.slam(A, "B01", p.x, p.gy, { m: N.sp, scale: 2.4, el: "fire", then: (x, g) => { for (let i = -3; i <= 3; i++) A.pool(x + i * 14, 12, 2.5, { m: N.dot, el: "fire", st: { burn: 2 }, y: ground(A, x + i * 14, g) - 4 }); G.embers(A, x, g - 10, 8, { m: N.tick }); } }),
  },
  B10: {
    nm: "폭풍", d: { slash: "마지막 베기가 바람을 일으켜 휘두른 쪽으로 작은 회오리가 굴러간다", heavy: "내려친 자리에서 회오리 둘이 양쪽으로 굴러간다", thrust: "찌른 끝에서 바람 화살 셋이 쏘아진다", lash: "끝에서 회오리가 일어 둘레 적을 휘만다", punch: "주먹 끝에서 돌풍이 터져 앞의 적을 날린다", rng: "닿은 자리에서 작은 회오리가 인다", big: "폭풍 깃 화살이 하늘로 솟았다 떨어진 자리에서 큰 회오리가 인다" },
    mel: (A, K, p) => p.kind === "punch" ? A.gust({ x: p.x, y: p.y + 6, dir: p.dir, w: 120, m: N.lt, kb: 480, up: 120 }) : p.kind === "thrust" ? G.arrows(A, p.x, p.y, p.ang, { n: 3, m: N.lt, spread: 0.1, grav: 0, trail: "wind" }) : (p.kind === "heavy" ? [-1, 1] : [p.dir]).forEach((d) => G.storm(A, p.x, { dir: d, vx: 140, dur: 0.9, scale: 0.55 })),
    rng: (A, K, p) => G.storm(A, p.x, { vx: 0, dur: 0.7, scale: 0.5 }),
    big: (A, K, p) => G.storm(A, p.x, { vx: 0, dur: 1.8, scale: 1.1, m: N.dot * 2, force: 1300, lift: -220 }),
  },
};
// 땅 갈라짐 (대검 혼 특수용)
function M_fissure(A, x, g, dir) {
  A.crack(x, g, 120, "earth", dir), A.shake(4);
  for (let i = 1; i <= 5; i++) A.later(i * 40, () => { const xx = x + dir * i * 22; A.puff("rock", xx, g, 3, "earth"); A.K.trect(xx - 12, xx + 12, g - 36, g + 4).forEach((t) => A.hit(t, N.md, { el: "earth", up: 280 })); });
}

// ── 바탕 무기: 동작 종류 · 좌클릭 자리 · 특수 자리 ──
//   mel: 마지막 타 칼끝 자리 / rng: 쏜 것에 태워 닿은 자리 / sp: 특수에서 혼이 크게 나오는 순간(ph · start · tick) 과 자리
const tipPt = (K, kind, k = 1) => { const q = U.tip(K, k, -22); return { x: q.x, y: q.y, ang: fd(K) > 0 ? 0 : PI, dir: fd(K), gy: K.p.body.y, kind }; };
const front = (K, dx = 30, dy = -20) => ({ x: K.p.cx + fd(K) * dx, y: K.p.body.y + dy, ang: fd(K) > 0 ? 0 : PI, dir: fd(K), gy: K.p.body.y, kind: "big" });
const onPh = (n, f = (K) => front(K)) => ({ ph: (A, K, c, ph, X, S) => ph === n && S.big(A, K, f(K, c, A)) });
const BASE = {
  W01: { nn: "장검", kind: "slash", lt: "장검 3연 베기", sp: onPh(2, (K) => front(K, 30, -20)), spD: "하늘 가르기에서 내려앉는 순간" },
  W02: { nn: "대검", kind: "heavy", lt: "대검 내려치기", sp: onPh(2, (K) => front(K, 60, -14)), spD: "충전 강타로 내려친 순간" },
  W03: { nn: "쌍검", kind: "slash", lt: "쌍단검 연타", sp: onPh(2, (K) => front(K, 20, -20)), spD: "칼날 회오리가 떨어지는 순간" },
  W04: { nn: "세검", kind: "thrust", lt: "레이피어 찌르기", sp: onPh(2, (K) => front(K, 40, -22)), spD: "박자 찌르기로 뚫고 나간 끝에서" },
  W05: { nn: "창", kind: "thrust", lt: "창 찌르기", sp: onPh(3, (K) => front(K, 20, -16)), spD: "장대 도약으로 내리꽂혀 착지한 순간" },
  W06: { nn: "도끼", kind: "slash", lt: "도끼 내려찍기", sp: onPh(2, (K) => front(K, 30, -18)), spD: "도끼로 걸어 끌어와 내려찍는 순간" },
  W07: { nn: "망치", kind: "heavy", lt: "망치 내려찍기", sp: onPh(2, (K) => front(K, 24, -12)), spD: "지진 강타로 내려찍는 순간" },
  W08: { nn: "대낫", kind: "sweep", lt: "대낫 휩쓸기", sp: onPh(2, (K) => front(K, 30, -22)), spD: "수확으로 내려 베는 순간" },
  W09: { nn: "채찍", kind: "lash", lt: "채찍질", sp: onPh(1, (K, c) => ({ x: c.ex, y: c.ey, ang: c.ang, dir: Math.cos(c.ang) >= 0 ? 1 : -1, gy: K.p.body.y, kind: "big" })), spD: "갈고리 채찍 끝이 닿은 자리에서" },
  W10: { nn: "건틀릿", kind: "punch", lt: "건틀릿 연타", sp: { ph: (A, K, c, ph, X, S) => ph === 2 && S.big(A, K, front(K, 30, -20)), tick: (A, K, c, dt, X, I, S) => c.punched && !c._wwp && ((c._wwp = 1), S.big(A, K, front(K, 34, -20))) }, spD: "적을 붙잡아 던지는(못 잡으면 내지르는) 순간" },
  W11: { nn: "장궁", kind: "shot", lt: "장궁 화살", sp: "arrows3", spD: "뒤로 뛰며 쏜 세 번째 화살이 닿은 자리에서" },
  W12: { nn: "석궁", kind: "shot", lt: "석궁 볼트", sp: { start: (A, K, c, X, I, S) => S.big(A, K, { x: c.ex, y: c.ey, ang: c.ang, dir: Math.cos(c.ang) >= 0 ? 1 : -1, gy: ground(A, c.ex, c.ey + 20), kind: "big" }) }, spD: "볼트 발판이 박힌 자리에서" },
  W13: { nn: "차크람", kind: "shot", lt: "차크람", sp: { start: (A, K, c, X, I, S) => { const ck = c.ck; if (!ck) return; let n = 0; A.K.ent({ dur: 3, upd: (e) => { if (!ck.alive) return void (e.t = 0); if (ck.n > n && ++n === 2) S.big(A, K, { x: ck.x, y: ck.y, ang: fd(K) > 0 ? 0 : PI, dir: fd(K), gy: ground(A, ck.x, ck.y + 20), kind: "big" }); } }); } }, spD: "튕기는 차크람이 두 번째로 튕긴 자리에서" },
  W14: { nn: "지팡이", kind: "shot", lt: "마력탄", sp: { ph: (A, K, c, ph, X, S) => ph === 1 && c.circle && S.big(A, K, { x: c.circle.x, y: c.circle.y - 20, ang: fd(K) > 0 ? 0 : PI, dir: fd(K), gy: c.circle.y, kind: "big" }) }, spD: "룬 원을 꽂은 자리에서" },
  W15: { nn: "마도서", kind: "shot", lt: "마력탄", sp: { start: (A, K, c, X, I, S) => S.big(A, K, front(K, 60, -22)) }, spD: "책장이 뜯겨 날아간 앞자리에서" },
  W16: { nn: "사슬낫", kind: "sweep", lt: "사슬낫 4연 낫질", sp: onPh(2, (K) => front(K, 30, -18)), spD: "사슬로 걸어 와 걷어차는 순간" },
  B01: { nn: "녹은 검", kind: "heavy", lt: "녹은 검 내려치기", sp: onPh(2, (K) => front(K, 60, -14)), spD: "녹은 충전 강타로 내려친 순간" },
  B10: { nn: "폭풍 깃", kind: "shot", lt: "폭풍 깃 화살", sp: "arrows2", spD: "뒤로 뛰며 쏜 마지막 화살이 닿은 자리에서" },
};
// 쏘는 바탕의 특수(뒤로 뛰며 쏘기): 마지막 화살이 닿은 자리에서 혼이 크게
const arrowsSp = (S, n) => ({ tick: (A, K, c) => (c.prs ?? []).forEach((pr, i) => { if (!pr || pr._ww === c) return; pr._ww = c; if (i !== n - 1) return; const big = (x, y, g) => S.big(A, K, { x, y, ang: Math.atan2(pr.vy, pr.vx), dir: Math.sign(pr.vx) || 1, gy: g, kind: "big" }); U.ride(A, K, pr, { el: "phys", end: (x, y) => big(x, y - 10, ground(A, x, y + 20)), hit: (t, x, y) => big(x, y, gy(t)) }); }) });

// ── 조합 만들기 ──
export const WWBOOK = {};
for (let i = 0; i < ORDER.length; i++) for (let j = i + 1; j < ORDER.length; j++) {
  const b = ORDER[i], s = ORDER[j], Bb = BASE[b], S = SOUL[s], kind = Bb.kind, key = `${b}+${s}`;
  const left = kind === "shot" ? S.d.rng : S.d[kind];
  const E = { n: `${S.nm} ${Bb.nn}`, d: `${Bb.lt} — ${left}. 특수: ${Bb.spD} ${S.d.big}` };
  if (kind === "shot") {
    let k = 0;
    E.shot = (A, K, C, pr) => { if (++k % 2) return; U.ride(A, K, pr, { el: "phys", hit: (t, x, y) => S.rng(A, K, { x, y, ang: Math.atan2(pr.vy, pr.vx), dir: Math.sign(pr.vx) || 1, gy: gy(t), kind: "rng" }), end: (x, y) => S.rng(A, K, { x, y, ang: Math.atan2(pr.vy, pr.vx), dir: Math.sign(pr.vx) || 1, gy: ground(A, x, y + 20), kind: "rng" }) }); };
    E.d = `${Bb.lt} — 두 발에 한 번, ${left}. 특수: ${Bb.spD} ${S.d.big}`;
  } else E.strike = (A, K, C) => U.lastHit(C, K) && S.mel(A, K, tipPt(K, kind));
  const sp = Bb.sp === "arrows3" ? arrowsSp(S, 3) : Bb.sp === "arrows2" ? arrowsSp(S, 2) : Bb.sp;
  E.sp = {};
  sp.ph && (E.sp.ph = (A, K, c, ph, X) => sp.ph(A, K, c, ph, X, S));
  sp.tick && (E.sp.tick = (A, K, c, dt, X, I) => sp.tick(A, K, c, dt, X, I, S));
  sp.start && (E.sp.start = (A, K, c, X, I) => sp.start(A, K, c, X, I, S));
  WWBOOK[key] = E;
}
// 무기+스킬(fusion/ws.js)이 같은 바탕 표를 쓴다: 동작 종류 · 설명 · 특수 자리(mkSp(혼) → sp 고리)
export const BASE_SP = Object.fromEntries(Object.entries(BASE).map(([k, B]) => [k, { kind: B.kind, lt: B.lt, spD: B.spD, mkSp: (S) => (B.sp === "arrows3" ? arrowsSp(S, 3) : B.sp === "arrows2" ? arrowsSp(S, 2) : B.sp) }]));
