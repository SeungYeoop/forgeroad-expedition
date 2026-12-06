// ④ 그린스텝 보스: 구름매 세이르 — 폭풍 구름 빛깔의 거대한 매 (날개 폭 ≈200px)
//   px3 조각 도구로 그림. 오른쪽을 본다. 그림 가운데 = 몸통 (날아다니는 몸이라 발바닥 기준이 아님)
//   구조: 짧고 굵은 몸통 → 넓은 가슴 → 둥근 머리 · 갈고리 부리(노란 납막) · 눈썹뼈 아래 깊은 눈
//         가까운 날개(앞) · 먼 날개(뒤, 어둡고 짧게 보임) — 날개깃 일곱 가닥이 손가락처럼 갈라짐
//         띠무늬 꽁지 · 깃털 바지 · 노란 발과 검은 발톱
//   빛깔: 등 = 폭풍 잿빛 푸름 · 배 = 흰 바탕에 가로 줄무늬 · 날개 끝 검음 · 머리에 흰 눈썹 줄
//   표지: 가까운 날개 깃 두 가닥이 부러져 빠짐 · 발목에 끊어진 가죽끈과 놋쇠 방울(옛날 누군가의 매)
import { sculpt, mat, ellR, capF, polyF, U, lerp } from "./px3.js";
import { flash } from "./pgm2.js";

const BACK = mat([0x0a0c10, 0x161a22, 0x242a34, 0x343c48, 0x48525e, 0x5e6a78, 0x7a8696], { tex: "feather", amp: 0.7, dir: 0.1 });
const BACKF = mat([0x08090c, 0x101318, 0x181c24, 0x20262e, 0x2a3038, 0x343c46, 0x343c46], { tex: "feather", amp: 0.6, dir: 0.1 });
const BELLY = mat([0x2a2a2c, 0x4e4e50, 0x76767a, 0x9c9ca0, 0xc0c0c2, 0xdadad8, 0xf0f0ec], { tex: "feather", amp: 0.5, dir: 1.57 });
const BAR = mat([0x14100c, 0x241e18, 0x342c24, 0x463a30, 0x584a3e, 0x6a5a4c, 0x7c6c5c]);
const PRIM = mat([0x060608, 0x0e0e12, 0x18181e, 0x22222a, 0x2e2e38, 0x3c3c48, 0x50505e], { tex: "feather", amp: 0.5 });
const COV = mat([0x0c0e12, 0x1a1e26, 0x2a303a, 0x3c4450, 0x525c6a, 0x6a7686, 0x8894a4], { tex: "feather", amp: 0.8 });
const BEAK = mat([0x0a0a0c, 0x1a1a20, 0x2c2c34, 0x40404a, 0x585862, 0x74747e, 0x9a9aa4], { spec: 0.7 });
const CERE = mat([0x2a1c04, 0x5a4008, 0x8a6810, 0xb8901c, 0xd8b030, 0xecca4c, 0xfae27a]);
const FOOT = mat([0x2a1c04, 0x5a4008, 0x8a6810, 0xb08a1c, 0xcca830, 0xe0c04c, 0xf0d870], { tex: "scale", amp: 0.4 });
const CLAW = mat([0x040404, 0x0c0c0e, 0x16161a, 0x222228, 0x30303a, 0x46464e, 0x6a6a72], { spec: 0.8 });
const STRAP = mat([0x100806, 0x24140c, 0x3a2214, 0x50301c, 0x664026, 0x7c5032, 0x92603e], { tex: "leather", amp: 0.4 });
const BRASS = mat([0x1a1004, 0x3a2808, 0x5e4410, 0x86641c, 0xa8842c, 0xc8a444, 0xead070], { spec: 0.9 });
const EYE = 0x0a0606, EYEC = 0xe0a020, EYER = 0xff5a20;

export const SK = 0.88;
const DW = 260, DH = 230, CX = 130, CY = 120; // 몸통 가운데
const rotp = (o, a) => (q) => { const c = Math.cos(a), s = Math.sin(a), dx = q[0] - o[0], dy = q[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// p: flap 날개 각(0 = 위로 들림 · 0.5 = 수평 뒤로 · 1 = 아래로 내리침) · fold 접힘(0~1, 내리꽂기)
//    rot 몸 기울기(+ = 머리가 숙임) · talon 발 내밀기(0 = 접음 · 1 = 앞으로 활짝) · grip 발 오므림 · tail 꽁지 펼침
//    head 고개 · beak 부리 벌림 · rage 눈빛 · dizzy · shut · hurt · ruff 깃 부풂 · gust 날개깃 휨(바람)
export function sairFrame(p = {}) {
  const S = sculpt(DW, DH, { k: p.k ?? SK, ax: CX }), b = p.bob ?? 0;
  const BL = (c) => mat([0x101010, c, c, c, c, c, c]);
  const M = p.block
    ? { back: BL(0x5a6878), backF: BL(0x343c48), belly: BL(0xe0e0e0), bar: BL(0x6a5a4c), prim: BL(0x202028), cov: BL(0x6a7686), beak: BL(0x40404a), cere: BL(0xe0c040), foot: BL(0xe0c040), claw: BL(0x101010), strap: BL(0x664026), brass: BL(0xc8a444) }
    : { back: BACK, backF: BACKF, belly: BELLY, bar: BAR, prim: PRIM, cov: COV, beak: BEAK, cere: CERE, foot: FOOT, claw: CLAW, strap: STRAP, brass: BRASS };
  const R0 = rotp([CX, CY], p.rot ?? 0), A = p.rot ?? 0;
  const T = (x, y) => R0([x, y + b]);
  const E = (x, y, rx, ry, a = 0) => ellR(...T(x, y), rx, ry, a + A);
  const C = (a, c, r1, r2) => capF(T(...a), T(...c), r1, r2);
  const Pl = (pts) => polyF(pts.map((q) => T(...q)));
  const hd = p.head ?? 0, NK = [150, 108];
  const hq = (x, y) => rotp(T(...NK), hd * 0.5)(T(x, y));
  const HE = (x, y, rx, ry, a = 0) => ellR(...hq(x, y), rx, ry, a + A + hd * 0.5);
  const HP = (pts) => polyF(pts.map((q) => hq(...q)));
  const HC = (a, c, r1, r2) => capF(hq(...a), hq(...c), r1, r2);

  // ── 날개: 어깨에서 뻗음. dir = 날개 뼈 방향, 뒷날 = dir을 등 쪽으로 돌린 방향 ──
  const wing = (far) => {
    const fl = p.flap ?? 0.3, fo = p.fold ?? 0, gu = p.gust ?? 0;
    const sh = far ? [138, 102] : [128, 106];
    const ang = -1.75 - 2.2 * fl + (far ? 0.16 : 0);
    // 펼친 길이 (먼 날개는 줄어 보임) · 접으면 몸에 붙음
    const L = (far ? 98 : 122) * (1 - fo * 0.62);
    const d = [Math.cos(ang), Math.sin(ang)], n = [d[1], -d[0]]; // n: 뒷날 쪽 (오른손 기준 꼬리 방향)
    const nn = n[0] > 0 ? [-n[0], -n[1]] : n; // 뒷날은 늘 꼬리(왼쪽) 쪽으로
    const at = (u, w) => { const q = T(sh[0] + d[0] * L * u + nn[0] * w, sh[1] + d[1] * L * u + nn[1] * w); return q; };
    // 앞날 굽이(손목 = u 0.45) · 뒷날 폭 (어깨 넓고 끝으로 좁아짐) · 접으면 폭이 몸쪽으로 겹침
    const chord = (u) => (u < 0.28 ? 30 + u * 10 : 32.8 - (u - 0.28) * 64) * (1 - fo * 0.3); // 어깨 쪽 넓고 손목에서 좁아져 날개깃으로 이어짐
    const lead = (u) => -Math.sin(Math.min(1, u / 0.45) * Math.PI * 0.5) * 5 + (u > 0.45 ? (u - 0.45) * 8 : 0);
    const wm = far ? M.backF : M.back, cm = far ? M.backF : M.cov, pm = far ? mat(PRIM.ramp.map((c, i) => PRIM.ramp[Math.max(0, i - 1)])) : M.prim;
    const lv = far ? 0 : 8;
    // 팔 (어깨 덩이 → 손목)
    const top = [], bot = [];
    for (let i = 0; i <= 10; i++) { const u = (i / 10) * 0.62; top.push(at(u, lead(u))); bot.push(at(u, chord(u) * (0.55 + 0.45 * (1 - u)))); }
    S.add(polyF([...top, ...bot.reverse()]), wm, { h: 5, lift: lv, prof: "round" });
    // 둘째깃 판: 한 덩이 (깃 끝만 톱니처럼) · 결은 깃 방향 · 덮깃 경계는 그늘 띠로만
    {
      const edge = [], inner = [];
      for (let i = 0; i <= 14; i++) {
        const u = 0.02 + (i / 14) * 0.54, w = chord(u) + 7 + (i % 2 ? 2.2 : 0) * (1 - fo);
        edge.push(at(u - 0.02 + gu * 0.015, w));
        inner.push(at(u, chord(u) * 0.45));
      }
      S.add(polyF([...inner, ...edge.reverse()]), far ? M.backF : M.cov, { lift: lv + 0.4, h: 2.2, prof: "flat" });
      if (!p.block) {
        // 깃 끝 어두운 띠 · 덮깃 줄 아래 그늘 · 깃대 몇 줄 (가늘게)
        S.tone((x, y) => { for (let i = 0; i <= 8; i++) { const u = 0.03 + (i / 8) * 0.52, q = at(u, chord(u) + 5); if (Math.hypot(x - q[0], y - q[1]) < 3.4) return !0; } return !1; }, -0.22);
        S.tone((x, y) => { for (let i = 0; i <= 8; i++) { const u = 0.03 + (i / 8) * 0.52, q = at(u, chord(u) * 0.62); if (Math.hypot(x - q[0], y - q[1]) < 2.2) return !0; } return !1; }, -0.12);
        for (let i = 1; i < 6; i++) { const u = 0.04 + i * 0.09; S.carve(capF(at(u, chord(u) * 0.7), at(u - 0.025, chord(u) + 5), 0.3, 0.25), 0.5, !1); }
      }
    }
    const prim = 7, lost = far ? -1 : 2; // 가까운 날개: 셋째 깃 빠짐
    for (let i = 0; i < prim; i++) {
      if (!far && (i === lost || i === lost + 1) && !p.block) { if (i === lost) { const base = at(0.6 + i * 0.05, 12 - i * 1.4); S.add(capF(base, at(0.66 + i * 0.05, 12 - i * 1.6), 1.6, 1), pm, { lift: lv + 1, h: 1 }); } continue; } // 부러진 깃 그루터기
      const u0 = 0.5 + i * 0.055, base = at(u0, Math.max(3, chord(u0) * 0.7 + 6 - i * 1.2)), spread = (i - 3) * 0.1 * (1 - fo) + gu * 0.12;
      const len = (30 + i * 2.6 - (i === prim - 1 ? 7 : 0)) * (1 - fo * 0.35);
      const dd = rotp([0, 0], spread)([d[0] * 0.75 + nn[0] * 0.66, d[1] * 0.75 + nn[1] * 0.66]);
      const dl = Math.hypot(dd[0], dd[1]), tip = [base[0] + (dd[0] / dl) * len, base[1] + (dd[1] / dl) * len];
      S.add(U(capF(base, lerp(base, tip, 0.7), 3.2, 2.6), capF(lerp(base, tip, 0.7), tip, 2.6, 0.9)), pm, { lift: lv + 0.2 + i * 0.05, h: 1.4 });
      p.block || S.carve(capF(lerp(base, tip, 0.15), lerp(base, tip, 0.9), 0.35, 0.3), 0.7, !1);
    }
    // 손목 덮깃 (날개깃 뿌리를 덮는 짧은 깃)
    S.add(polyF([at(0.5, lead(0.5)), at(0.72, 2), at(0.7, 14), at(0.52, 18), at(0.46, 10)]), cm, { lift: lv + 1.2, h: 2 });
    p.block || S.tone((x, y) => { for (let i = 0; i <= 6; i++) { const u = i * 0.09, q = at(u, lead(u) + 3); if (Math.hypot(x - q[0], y - q[1]) < 4.5) return !0; } return !1; }, far ? -0.04 : 0.12);
  };
  wing(!0);

  // ── 꽁지: 넓은 부채 · 띠무늬 넷 ──
  const tl = p.tail ?? 0, tAng = 3.0 + (p.rot ? -p.rot * 0.4 : 0);
  const tb = [98, 122];
  for (let i = -3; i <= 3; i++) {
    const a = tAng + i * (0.06 + tl * 0.06), len = 44 - Math.abs(i) * 2, tip = [tb[0] + Math.cos(a) * len, tb[1] + Math.sin(a) * len];
    const base = T(...tb), tp = T(...tip);
    S.add(U(capF(base, lerp(base, tp, 0.7), 4.6, 4), capF(lerp(base, tp, 0.7), tp, 4, 3.4)), i === 0 ? M.back : M.backF, { h: 1.6, lift: 0.5 + (3 - Math.abs(i)) * 0.1 });
  }
  if (!p.block) for (let k = 0; k < 4; k++) { const u = 0.3 + k * 0.18; S.paint((x, y) => { const q = T(tb[0] + Math.cos(tAng) * 44 * u, tb[1] + Math.sin(tAng) * 44 * u); return Math.abs((x - q[0]) * Math.cos(tAng + A) + (y - q[1]) * Math.sin(tAng + A)) < 1.8 && Math.hypot(x - q[0], y - q[1]) < 12 + tl * 6; }, M.bar); }

  // ── 몸통 · 가슴 ──
  const rf = p.ruff ?? 0;
  S.add(U(E(124, 120, 30, 17, -0.12), E(146, 116, 18 + rf, 19 + rf, 0.2)), M.back, { h: 14, prof: "round" });
  // 흰 배 · 가로 줄무늬
  if (!p.block) {
    S.paint((x, y) => { const q = T(136, 128); return Math.hypot((x - q[0]) * 0.75, y - q[1]) < 14 + rf && y > T(0, 116)[1] - 2; }, M.belly);
    S.paint((x, y) => { const q = T(150, 120); return Math.hypot(x - q[0], y - q[1]) < 12 + rf && x > q[0] - 4; }, M.belly);
    for (let k = 0; k < 6; k++) S.paint((x, y) => { const q = T(128 + k * 5, 0); return Math.abs(x - q[0] - (y - T(0, 120)[1]) * 0.25) < 0.8 && Math.hypot(x - T(138, 126)[0], y - T(138, 126)[1]) < 14 && (Math.floor(y) % 3 === 0); }, M.bar);
    S.tone(E(124, 110, 22, 5), 0.07);
  }
  // 깃털 바지 (다리 위 털)
  S.add(E(128, 134, 10, 8, 0.3), M.belly, { blend: 4, h: 3 });

  // ── 다리 · 발 ──
  const ta = p.talon ?? 0, gr = p.grip ?? 0;
  const hip = [130, 136], foot = lerp([124, 146], [160, 152], ta);
  const legC = U(C(hip, foot, 5, 3));
  S.add(legC, M.foot, { lift: 2, h: 2 });
  S.add(C(hip, lerp(hip, foot, 0.4), 6, 4.6), M.belly, { lift: 3, h: 2.6 }); // 바지가 무릎까지
  // 발가락 넷: 앞 셋 + 뒤 하나 · 갈고리 발톱
  const F = T(...foot);
  const toes = [[1, 0.2], [0.85, 0.75], [0.55, 1.2], [-1, 0.3]];
  for (const [dx0, dy0] of toes) {
    const sp = 1 - gr * 0.6, len = dx0 < 0 ? 7 : 10;
    const dir = [dx0 * sp + (dx0 < 0 ? 0 : gr * 0.4), dy0 * sp + gr * 0.6], dl = Math.hypot(...dir);
    const tip = [F[0] + (dir[0] / dl) * len, F[1] + (dir[1] / dl) * len];
    S.add(capF(F, tip, 2, 1.5), M.foot, { lift: 3, h: 1.4 });
    const cl = [tip[0] + (dir[0] / dl) * 2.5 + 1.5, tip[1] + (dir[1] / dl) * 2.5 + 2];
    S.add(U(capF(tip, cl, 1.3, 0.4)), M.claw, { lift: 3.4, h: 1 });
  }
  // 발목 가죽끈 · 놋쇠 방울
  if (!p.block) {
    const an = lerp(T(...hip), F, 0.72);
    S.add(ellR(an[0], an[1], 3.6, 2, 0.4), M.strap, { lift: 4, h: 1 });
    const tail2 = [an[0] - 3, an[1] + 7 + (p.flap ?? 0) * 2];
    S.add(capF(an, tail2, 1, 0.8), M.strap, { lift: 4, h: 0.8 });
    S.add(ellR(tail2[0], tail2[1] + 2, 2.4, 2.4), M.brass, { lift: 4.5, h: 1.6 });
  }

  // ── 목 · 머리 ──
  S.add(E(152, 106, 13, 14, 0.2), M.back, { blend: 5, h: 6 });
  const bk = p.beak ?? 0;
  S.add(HE(164, 98, 14, 12, 0.1), M.back, { h: 9, lift: 3 });
  // 흰 눈썹 줄 · 뺨
  if (!p.block) {
    S.paint((x, y) => { const a = hq(156, 92), c = hq(176, 92); const t = Math.max(0, Math.min(1, ((x - a[0]) * (c[0] - a[0]) + (y - a[1]) * (c[1] - a[1])) / ((c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2))); const q = lerp(a, c, t); return Math.hypot(x - q[0], y - q[1]) < 1.6; }, M.belly);
    S.paint((x, y) => { const q = hq(168, 104); return Math.hypot(x - q[0], (y - q[1]) * 1.2) < 6; }, M.belly);
  }
  // 눈썹뼈 (눈 위로 튀어나옴 → 매서운 눈)
  S.add(HP([[162, 92], [176, 92], [180, 95], [166, 96]]), M.back, { lift: 5, h: 2.2 });
  // 부리: 노란 납막 → 굵은 갈고리 (윗부리) · 아랫부리 벌림
  S.add(HP([[174, 94], [180, 93], [182, 100], [176, 102]]), M.cere, { lift: 4, h: 2.6 });
  S.add(HP([[180, 93], [186, 93], [191, 96], [193, 101], [191, 106], [189, 102], [185, 101], [180, 101]]), M.beak, { lift: 4.5, h: 3 });
  S.add(HP([[180, 102 + bk * 2], [187, 103 + bk * 5], [188, 105 + bk * 6], [182, 106 + bk * 3]]), M.beak, { lift: 4, h: 1.6 });
  if (!p.block) {
    S.carve(HE(178, 97, 0.7, 0.9), 2, !1); // 콧구멍
    if (bk > 0.3) S.add(HP([[182, 101], [190, 102 + bk * 3], [188, 104 + bk * 4], [182, 103 + bk * 2]]), mat([0x1a0606, 0x3a0c0c, 0x5a1414, 0x7a1c1c, 0x922626, 0xa83030, 0xc04040]), { lift: 4.2, h: 0.6 });
  }
  // 눈
  if (!p.block) {
    const [ex, ey] = hq(172, 96).map((v, i) => v - [0, b][i]);
    S.carve(HE(172, 96, 2.6, 2.2), 1.4);
    if (p.shut) for (const dx of [-1, 0, 1, 2]) S.decal(ex + dx, ey + b + 0.5, 0x101010);
    else if (p.dizzy) S.decal(ex - 1, ey + b - 1, 0xf0e0a0).decal(ex + 1, ey + b + 1, 0xf0e0a0).decal(ex + 1, ey + b - 1, 0xf0e0a0).decal(ex - 1, ey + b + 1, 0xf0e0a0);
    else { const c = p.rage ? EYER : EYEC; S.decal(ex - 1, ey + b, c).decal(ex, ey + b, EYE).decal(ex + 1, ey + b, c).decal(ex, ey + b - 1, c).decal(ex, ey + b + 1, c); }
  }
  // 머리 뒤 깃 (부풀면 곤두섬)
  S.add(HP([[152, 94], [146 - rf * 4, 92 - rf * 3], [148, 98], [144 - rf * 4, 100 - rf], [152, 104]]), M.back, { lift: 3, h: 1.6 });

  // ── 가까운 날개 (몸 앞) ──
  wing(!1);
  const out = S.render({ debug: p.debug, rim: !p.block });
  return p.hurt ? flash(out) : out;
}

// ── 동작 → 자세 ──
const L = (a, c, t) => a + (c - a) * t;
const T2 = Math.PI * 2;
export const SAIR_ANIMS = {
  idle: [8, 9], fly: [8, 12], glide: [4, 4],
  diveW: [5, 9, !1], dive: [3, 12], pull: [4, 12, !1],
  featherW: [5, 9, !1], feather: [6, 14, !1],
  gustW: [6, 9, !1], gust: [6, 14, !1],
  grabW: [4, 9, !1], grab: [4, 14, !1], carry: [6, 14],
  roar: [8, 9, !1], kneel: [4, 6, !1], hurt: [2, 10, !1], die: [14, 7, !1],
};
// 날갯짓 한 바퀴: 위 → 아래(힘껏) → 위
const flapAt = (f, n) => 0.5 - 0.5 * Math.cos((f / n) * T2);
export function sairPose(nm, f, n) {
  const t = f / Math.max(1, n - 1), ph = (f / n) * T2;
  if (nm === "idle") return { flap: flapAt(f, n) * 0.9, bob: -Math.sin(ph) * 3, talon: 0.15, tail: 0.3, head: Math.sin(ph) * 0.05 };
  if (nm === "fly") return { flap: flapAt(f, n), bob: -Math.sin(ph) * 2, rot: 0.08, tail: 0.1, talon: 0 };
  if (nm === "glide") return { flap: 0.42 + Math.sin(ph) * 0.03, rot: 0.06, tail: 0.15, bob: Math.sin(ph) * 0.6, gust: Math.sin(ph) * 0.3 };
  // 내리꽂기: 높이 솟아 날개를 크게 듦 → 접고 머리부터 → 땅 앞에서 날개 펴 솟음
  if (nm === "diveW") return { flap: L(0.4, 0, t), rot: L(0, -0.25, t), ruff: t, rage: 1, beak: t * 0.5, tail: 0.8, talon: 0.3 };
  if (nm === "dive") return { flap: 0.15, fold: 0.85, rot: 0.75 + Math.sin(ph) * 0.03, rage: 1, ruff: 0.5, talon: 0.6, tail: 0, gust: 1 };
  if (nm === "pull") return { flap: [0.2, 0.7, 1, 0.6][f], fold: [0.6, 0.2, 0, 0][f], rot: [0.5, 0.2, -0.1, 0][f], talon: [0.8, 1, 0.6, 0.2][f], tail: 1, gust: -1 };
  // 깃털 비: 공중에 멈춰 날개를 몸쪽으로 크게 감음 → 활짝 털어 깃털을 쏟음
  if (nm === "featherW") return { flap: L(0.3, 0.05, t), fold: t * 0.4, ruff: t * 1.4, head: -0.2 * t, rot: -0.1 * t, tail: 1 };
  if (nm === "feather") return { flap: [0.05, 0.55, 0.95, 0.75, 0.5, 0.35][f], fold: [0.4, 0, 0, 0, 0, 0][f], ruff: [1.4, 1.6, 1, 0.6, 0.3, 0][f], gust: [0, -1, -1.4, -0.8, -0.3, 0][f], beak: 0.6, rage: 1, tail: 1, rot: -0.05 };
  // 돌풍: 몸을 세워 날개를 크게 앞으로 내리쳐 바람을 밀어냄
  if (nm === "gustW") return { flap: L(0.4, 0, t), rot: L(0, -0.45, t), tail: 1, talon: t * 0.4, head: -0.2 * t, ruff: t };
  if (nm === "gust") return { flap: [0.1, 0.6, 1, 0.9, 0.5, 0.2][f], rot: [-0.45, -0.5, -0.5, -0.45, -0.4, -0.3][f], gust: [0, 1, 1.5, 1, 0.4, 0][f], talon: 0.4, tail: 1, beak: 0.5, rage: 1 };
  // 발톱 낚아채기: 낮게 스치며 발을 앞으로 활짝 → 움켜쥠
  if (nm === "grabW") return { flap: L(0.3, 0.05, t), rot: L(0, -0.3, t), talon: L(0.2, 1, t), grip: 0, tail: 1, rage: 1, ruff: t };
  if (nm === "grab") return { flap: [0.4, 0.9, 1, 0.6][f], rot: [-0.3, -0.2, 0, 0.05][f], talon: [1, 0.9, 0.5, 0.3][f], grip: [0, 0.6, 1, 1][f], tail: 0.6, rage: 1 };
  if (nm === "carry") return { flap: flapAt(f, n), rot: 0.05, talon: 0.3, grip: 1, bob: -Math.sin(ph) * 2 };
  if (nm === "roar") { const k = Math.sin(t * Math.PI); return { flap: [0.1, 0, 0, 0.3, 0.7, 1, 0.6, 0.3][f], beak: k, ruff: 1.5 * k, rot: -0.2 * k, head: -0.3 * k, rage: f > 2, tail: k, talon: 0.3 }; }
  // 무릎: 땅에 떨어져 한쪽 날개를 늘어뜨림
  if (nm === "kneel") { const k = [0.5, 1, 1, 0.9][f]; return { hurt: f === 0, dizzy: 1, flap: 0.5 + 0.45 * k, fold: 0.2, rot: 0.3 * k, head: 0.4 * k, talon: 0.1, tail: 0.4, beak: 0.3 }; }
  if (nm === "hurt") return { hurt: f === 0, flap: 0.8, head: -0.15, ruff: 0.5, rot: -0.08 };
  if (nm === "die") {
    // 날개가 꺾이며 비틀 → 맥없이 떨어짐 → 땅에서 날개를 펼친 채 굳음
    const k = Math.min(1, f / 9);
    return { hurt: f === 0, dizzy: f < 8, shut: f >= 10, flap: L(0.3, 0.95, k), fold: f < 6 ? 0.3 : 0, rot: L(0, 0.7, k), head: L(0, 0.8, k), beak: f > 9 ? 0.3 : 0.6, talon: 0.2, grip: 1, tail: 0.6, gust: f < 8 ? (f % 2 ? 0.6 : -0.6) : 0 };
  }
  return {};
}
export const pxSair = {
  fw: Math.round(DW * SK), fh: Math.round(DH * SK), w: 70, h: 54, flying: 1,
  anims: SAIR_ANIMS,
  px(nm, f, n) {
    return sairFrame(sairPose(nm, f, n));
  },
};
