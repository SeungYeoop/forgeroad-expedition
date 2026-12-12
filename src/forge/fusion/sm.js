// 스킬+마법 조합책 (5단계 SM): 스킬이 그리는 모양이 그 마법으로 그려진다 — 회전베기+화염구면 몸 둘레를 도는 궤적 여섯 자리에 화염구가 맺혀 바깥으로 튕겨 나가 터지고, 지면 강타+빙벽이면 앞으로 달리는 균열을 따라 빙벽이 줄지어 솟는다
//   스킬(GEO) = 모양 · 박자(둘레 고리 · 돌진한 줄 · 내려찍은 자리 · 날아가는 검기 · 앞으로 달리는 균열 · 겨눈 줄 …) — 스킬 동작 자체(cast.js runAction)는 그대로 돈다
//   마법(MAG) = 그 모양의 자리마다 나오는 그 마법의 물건(fusion/wmmagic.js) · 키 = "스킬+마법" · 수치 balance.js FUSE_FX.wm
//   cast.js castBody가 cat SM + 조합책 쌍이면 옛 마법 분출 없이 스킬을 돌리고 SMBOOK[키].cast(A, 자리) 를 부른다
import { FUSE_FX } from "../balance.js";
import * as U from "./wmkit.js";
import * as M from "./wmmagic.js";
import * as ART from "./wmart.js";

const N = FUSE_FX.wm;
const { PI, tx, ty, gy } = U;
const G0 = (A, x, y) => A.gy(x, y - 10);

// ── 마법: 자리 하나 (x, y, 방향 a, 바라봄 d, 세기 k = 0.5 작게 · 1 · 2 크게) ──
const MAG = {
  M01: { w: "화염구가 맺혀 터진다", at: (A, x, y, a, d, k) => U.fly(A, { key: U.orbKey(A.sc, "fire", k > 1 ? 2 : 1), x, y, ang: a, speed: 200, life: 0.35, r: 7, m: 0, el: "fire", trail: "fire", end: (px, py) => M.pop(A, "fire", px, py, k > 1 ? 2 : 1, N.lt * k) }) },
  M02: { w: "불꽃 고리가 감겨 돌며 태운다", at: (A, x, y, a, d, k) => M.flameRing(A, () => ({ x, y }), { n: 5 + k * 2, R: 10 + k * 6, dur: 1, m: N.tick * k, spd: 10 }) },
  M03: { w: "불길이 그 방향으로 뿜어진다", at: (A, x, y, a, d, k) => M.flame(A, () => ({ x, y }), a, { n: 3 + k * 2, dur: 0.2, len: 40 + k * 20, m: N.tick * k }) },
  M04: { w: "하늘에서 운석이 떨어진다", at: (A, x, y, a, d, k) => M.meteor(A, x, { s: k > 1 ? 2 : 0, m: N.lt * k * 1.5, delay: 120, gy: G0(A, x, y + 20), h: 160, poolT: 1 }) },
  B05: { w: "불꽃 심장이 박혀 고동치다 터진다", at: (A, x, y, a, d, k, K) => M.heart(A, K, x, y, { s: k > 1 ? 2 : 0, n: 2, every: 0.35, m: N.lt * k, R: 22 + k * 8 }) },
  M05: { w: "얼음 창이 바깥으로 쏘아진다", at: (A, x, y, a, d, k) => M.iceLance(A, x, y, a, { m: N.lt * k, speed: 460, life: 0.3 + k * 0.1 }) },
  M06: { w: "서리 가시가 땅을 따라 번진다", at: (A, x, y, a, d, k) => M.frostWave(A, x, G0(A, x, y + 20), Math.cos(a) >= 0 ? 1 : -1, { n: 2 + k, m: N.tick * k, gap: 14 }) },
  M07: { w: "빙벽이 솟는다", at: (A, x, y, a, d, k, K) => M.iceWall(A, K, x, G0(A, x, y + 20), { life: 2 + k, rise: N.lt * k, cap: 8, sy: 0.6 + k * 0.2 }) },
  M08: { w: "서리 구슬이 굴러 나가며 얼린다", at: (A, x, y, a, d, k) => M.frostOrb(A, x, y, a, { s: k > 1 ? 2 : 0, speed: 120, life: 0.8, m: N.lt * k, R: 20 + k * 8, dm: N.tick }) },
  M09: { w: "번개 화살이 그 방향으로 뻗는다", at: (A, x, y, a, d, k) => M.zapLine(A, x, y, a, { len: 60 + k * 40, m: N.lt * k, w: k > 1 ? 3 : 1 }) },
  M10: { w: "벼락이 내리꽂힌다", at: (A, x, y, a, d, k) => M.thunder(A, x, { m: N.lt * k * 1.5, delay: 60, y: G0(A, x, y + 20), cloud: 0 }) },
  M11: { w: "번개가 곁의 적들에게 튄다", at: (A, x, y, a, d, k) => A.chain(x, y, 1 + k, { el: "lightning", m: N.lt * k, r: 100 }) },
  M12: { w: "번개 구슬이 떠서 둘레를 지진다", at: (A, x, y, a, d, k) => M.sparkOrb(A, x, y, { s: k > 1 ? 2 : 0, dur: 1 + k * 0.4, every: 0.3, m: N.tick * k * 1.5, r: 60 + k * 10 }) },
  M13: { w: "바람 칼날이 그 방향으로 날아간다", at: (A, x, y, a, d, k) => { const P = M.windBlade(A, x, y, a, { m: N.lt * k, speed: 380, life: 0.3 + k * 0.1, scale: 0.8 + k * 0.4 }); P.r = 8 + k * 4; } },
  M14: { w: "작은 회오리가 인다", at: (A, x, y, a, d, k) => A.tornado(x, { vx: 0, dur: 0.6 + k * 0.4, scale: 0.4 + k * 0.25, m: N.tick, force: 800, lift: -80 }) },
  M15: { w: "돌풍이 터져 적을 밀어낸다", at: (A, x, y, a, d, k) => A.gust({ x, y: y + 6, dir: Math.cos(a) >= 0 ? 1 : -1, w: 30 + k * 30, m: N.tick * k, kb: 220 + k * 120, up: 60 }) },
  M16: { w: "바람 기둥이 솟아 적을 띄운다", at: (A, x, y, a, d, k) => A.updraft({ x, gy: G0(A, x, y + 20), self: 0, m: N.tick * k * 2, up: 300 + k * 100, r: 16 + k * 6 }) },
  M17: { w: "돌덩이가 그 방향으로 튀어 나간다", at: (A, x, y, a, d, k) => M.rockFly(A, x, y, a - (Math.cos(a) >= 0 ? 0.3 : -0.3), { speed: 300, m: N.lt * k, mEnd: N.tick, grav: 700, scale: 0.4 + k * 0.2 }) },
  M18: { w: "돌가시가 솟는다", at: (A, x, y, a, d, k) => { const g = G0(A, x, y + 20); A.spikeAt(x, g, 10 + k * 6); A.K.trect(x - 10, x + 10, g - 30, g + 4).forEach((t) => A.hit(t, N.lt * k, { el: "earth", up: 260 })); } },
  M19: { w: "땅이 짧게 갈라지며 적을 띄운다", at: (A, x, y, a, d, k) => M.fissure(A, x, G0(A, x, y + 20), Math.cos(a) >= 0 ? 1 : -1, { n: 1 + k, m: N.lt * k, gap: 16, shake: 2 }) },
  M20: { w: "돌손이 솟아 적을 붙잡는다", at: (A, x, y, a, d, k) => { const t = A.K.near(x, y, 30, 1)[0]; t ? A.hand(tx(t), { t, m: N.tick * k * 2, grab: 0.5 + k * 0.2 }) : A.puff("rock", x, G0(A, x, y + 20), 4, "earth"); } },
  M21: { w: "독침이 그 방향으로 쏘아진다", at: (A, x, y, a, d, k) => { for (let i = 0; i < 1 + k; i++) M.thorn(A, x, y, a + (i - k / 2) * 0.2, { m: N.tick * k, p: 1, life: 0.3 }); } },
  M22: { w: "독 김이 피어오른다", at: (A, x, y, a, d, k) => A.cloud(x, y, 12 + k * 6, 1.4 + k * 0.4, { m: N.tick * 0.5 * k, el: "poison", st: { poison: 1 } }) },
  M23: { w: "파리 떼가 꼬여 둘레 적이 썩어 든다", at: (A, x, y, a, d, k) => A.K.tin(x, y, 24 + k * 6).forEach((t) => (M.rot(A, t, { p: 0.15 * k }), A.puff("drop", tx(t), ty(t), 2, "poison"))) },
  M24: { w: "독 웅덩이가 고인다", at: (A, x, y, a, d, k) => A.pool(x, 10 + k * 6, 2 + k * 0.5, { m: N.tick * k, el: "poison", fx: "bubble", st: { poison: 1 }, y: G0(A, x, y + 20) - 4 }) },
  B04: { w: "역병 주머니가 터져 독이 쏟아진다", at: (A, x, y, a, d, k) => M.sackBurst(A, x, y, { m: N.lt * k, r: 20 + k * 10, dur: 2 }) },
  M25: { w: "빛의 창이 그 방향으로 꿰뚫는다", at: (A, x, y, a, d, k) => M.lightLance(A, x, y, a, { m: N.lt * k, speed: 560, life: 0.25 + k * 0.1 }) },
  M26: { w: "빛 알갱이가 솟아 내게 날아와 체력을 채운다", at: (A, x, y, a, d, k) => { const t = A.K.near(x, y, 30, 1)[0]; t && A.hit(t, N.tick * k * 2, { el: "light", undead: 2 }); M.motes(A, x, y, k, N.heal * 0.4); } },
  M27: { w: "하얗게 번쩍여 적이 멈칫한다", at: (A, x, y, a, d, k) => { A.flash(x, y, 12 + k * 6, "light", 160); A.K.tin(x, y, 20 + k * 8).forEach((t) => t.statuses.apply({ type: "stun", chance: 1, dur: 0.25 * k }, 0)); } },
  M28: { w: "빛기둥이 내리꽂힌다", at: (A, x, y, a, d, k) => A.pillar(x, { m: N.lt * k, delay: 60, w: 6 + k * 3, gy: G0(A, x, y + 20), warn: 0 }) },
  M29: { w: "그림자 구가 떠올라 적을 쫓는다", at: (A, x, y, a, d, k) => M.shadowBall(A, x, y, a, { s: k > 1 ? 1 : 0, speed: 200, life: 1, m: N.lt * k, home: 5 }) },
  M30: { w: "벤 적의 넋이 빠져나와 내게 날아와 체력을 채운다", at: (A, x, y, a, d, k) => { const t = A.K.near(x, y, 30, 1)[0]; t && (A.hit(t, N.tick * k * 2, { el: "dark" }), M.souls(A, t, k, N.heal * 0.5)); } },
  M31: { w: "적 머리 위에 저주 낙인이 새겨진다", at: (A, x, y, a, d, k) => A.K.tin(x, y, 24).forEach((t) => M.brand(A, t, k)) },
  M32: { w: "그림자 손이 솟아 적을 붙잡는다", at: (A, x, y, a, d, k) => { const t = A.K.near(x, y, 30, 1)[0]; t ? M.shadowHand(A, t, { m: N.tick * k * 2, hold: 0.3 + k * 0.15 }) : A.puff("wisp", x, G0(A, x, y + 20) - 2, 4, "dark"); } },
};

// ── 스킬 모양: 스킬 동작(smagic.js SKILL)이 실제 위치로 부르는 고리마다 그 마법을 놓는다 ──
//   tick = 동작 중 지나는 자리(회전 칼날 · 균열 · 연타) · path = 움직인 길(돌진 · 검기 · 부메랑) · hit = 맞은 적 · end = 끝자리 — 값 = 세기(0 = 안 놓음)
//   rad = 몸 둘레로 퍼지는 모양(방향을 몸 중심에서 바깥으로)
const SKG = {
  S01: { w: '몸 둘레를 도는 칼날이 지나는 자리마다', tick: 1, rad: 1 },
  S02: { w: '돌진해 지나간 길을 따라, 멈춘 자리에서는 크게', path: 0.5, end: 2 },
  S03: { w: '내리꽂히는 동안, 그리고 내려찍은 자리에서 크게', tick: 0.5, end: 2 },
  S04: { w: '올려 벤 앞자리에서', tick: 1, end: 1, up: 1 },
  S05: { w: '날아가는 초승달 검기를 따라, 검기가 사라진 자리에서는 크게', path: 1, end: 2 },
  S06: { w: '빠르게 찌르는 칼끝 앞에서 몇 번씩, 마지막에는 크게', tick: 0.5, end: 2 },
  S07: { w: '적 뒤에 나타나 벤 자리에서 크게', hit: 1, end: 2 },
  S08: { w: '일섬에 베인 적마다, 일섬 끝자리에서는 크게', path: 1, end: 2 },
  S09: { w: '막아 낸 순간 되받아 친 자리에서 크게', hit: 1, end: 2 },
  S10: { w: '뛰어오른 꼭대기에서, 그리고 내려 벤 자리에서 크게', tick: 1, end: 2 },
  S11: { w: '사슬로 끌어온 적에게서 크게', hit: 1, end: 2 },
  S12: { w: '함성이 울리는 동안 내 둘레에서 몇 번', tick: 1, end: 1, rad: 1 },
  S13: { w: '집중하는 동안 무기 둘레에서 몇 번, 끝날 때 크게', tick: 0.5, end: 2 },
  S14: { w: '앞으로 달리는 균열을 따라', tick: 1, end: 2 },
  S15: { w: '단검이 꽂힌 적마다', hit: 1, end: 1 },
  S16: { w: '공중에서 돌려 찬 자리마다', tick: 1, end: 1, rad: 1 },
  S17: { w: '잔상이 벤 자리마다', tick: 1 },
  S18: { w: '꿰뚫은 적마다, 줄 끝에서는 크게', hit: 1, end: 2 },
  S19: { w: '날아간 화살이 꽂힌 적마다', hit: 0.5, end: 1 },
  S20: { w: '덫이 박힌 자리에서 — 적이 밟는 순간 크게', tick: 0.5, end: 2 },
  S21: { w: '들이받으며 지나간 길을 따라, 들이받은 적에게서는 크게', path: 0.5, end: 2 },
  S22: { w: '처형한 적에게서 크게', hit: 1, end: 1 },
  S23: { w: '적 사이를 오가며 벤 자리마다', tick: 0.5, end: 1 },
  S24: { w: '날아가는 무기의 길을 따라, 가장 멀리 간 자리에서는 크게', path: 0.5, end: 2 },
};
// 스킬 동작(smagic.js SKILL[스킬])에 넘길 고리 H
export function bookHooks(S, key, K) {
  const [sid, mid] = key.split('+'), Gs = SKG[sid], Mg = MAG[mid];
  if (!Gs || !Mg) return null;
  const p = S.p, seen = new Set();
  let lt = 0, lp = 0;
  const angAt = (x, y) => (Gs.up ? -PI / 2 : Gs.rad ? Math.atan2(y - (p.body.y - 20), x - p.cx) : p.facing > 0 ? 0 : PI);
  const put = (x, y, k) => k && Mg.at(S, x, y, angAt(x, y), p.facing, k, K);
  return {
    start: () => {},
    tick: (x, y) => { const n = S.sc.time.now; Gs.tick && n - lt > 140 && ((lt = n), put(x, y, Gs.tick)); },
    path: (x, y) => { const n = S.sc.time.now; Gs.path && n - lp > 90 && ((lp = n), put(x, y, Gs.path)); },
    hit: (t) => { if (!t || !Gs.hit || seen.has(t) || seen.size > 5) return; seen.add(t); put(tx(t), ty(t), Gs.hit); },
    end: (x, y) => Gs.end && put(x, y, Gs.end),
  };
}

// ── 조합 만들기 ──
const SKN = { S01: "회전베기", S02: "돌진찌르기", S03: "내려찍기", S04: "올려베기", S05: "반월참", S06: "연속찌르기", S07: "그림자 걸음", S08: "발도", S09: "받아치기", S10: "도약베기", S11: "갈고리 사슬", S12: "전투 함성", S13: "집중", S14: "지면 강타", S15: "단검 투척", S16: "회오리 발차기", S17: "잔상 연격", S18: "관통 사격", S19: "부채꼴 사격", S20: "덫 설치", S21: "어깨 박치기", S22: "처형", S23: "질풍난무", S24: "무기 투척" };
const MGN = { M01: "화염", M02: "화륜", M03: "화염", M04: "유성", B05: "심장", M05: "빙창", M06: "서리", M07: "빙벽", M08: "서리구", M09: "뇌시", M10: "낙뢰", M11: "연뢰", M12: "뇌구", M13: "풍인", M14: "선풍", M15: "돌풍", M16: "상승", M17: "암석", M18: "가시", M19: "지진", M20: "대지", M21: "독침", M22: "독무", M23: "부패", M24: "독늪", B04: "역병", M25: "광창", M26: "은총", M27: "섬광", M28: "심판", M29: "암구", M30: "흡혼", M31: "낙인", M32: "암수" };
export const SMBOOK = {};
for (const [s, Gs] of Object.entries(SKG)) for (const [m, Mg] of Object.entries(MAG)) {
  SMBOOK[`${s}+${m}`] = {
    n: `${MGN[m]} ${SKN[s]}`,
    d: `${SKN[s]} — ${Gs.w} ${Mg.w}`,
  };
}
void gy; void ART;
export { MAG }; // 방어구+마법(fusion/am.js)도 같은 마법 물건을 쓴다
