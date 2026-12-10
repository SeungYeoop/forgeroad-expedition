// 방어구 아이콘 23종 (2단계 2-3): 몬스터 그림 도구(kit.js)로 부위마다 모양 → 6단 입체 명암 → 겹침 선 → 외곽선
//   티어(T1~T9)마다 재질이 바뀐다 (알비온식): 쇠 · 장식 · 가죽 · 나무 · 천 물들임 · 뼈 + 꾸밈 (T1 해진 자국 · T4~ 리벳 · T6~ 새김 · T7~ 보석 · T9 빛 룬)
import { board, ellR, capF, polyF, U, minus, ramp, rampGlow, mixc } from "../foes/kit.js";

// ── 티어 재질 ──
const METAL = [0, 0x857d72, 0x96948e, 0xa6a9b0, 0xb4bccc, 0xcacbcc, 0x5a5c68, 0xa6c6de, 0xe6e2da, 0x3e3058];
const TRIM = [0, 0x6c665e, 0x9a7a44, 0xae8a44, 0xd0a852, 0xe2b84a, 0xe2b84a, 0xf2ca54, 0xf2dca2, 0xf0b432];
const LEATHER = [0, 0xa88a62, 0x8a603c, 0x7a4e2e, 0x684430, 0x7c3028, 0x3c3238, 0x30407c, 0xd8ccb4, 0x4e1622];
const WOOD = [0, 0xa48662, 0x9a7048, 0x8a5e38, 0x7a5030, 0x6a4228, 0x4a3632, 0x6a3c2e, 0xd6c6a0, 0x30262e];
const BONE = [0, 0xb8ab8a, 0xd0c4a4, 0xdccfb0, 0xe2d6b8, 0xe8dcc0, 0xd8ccb0, 0xeee4cc, 0xfff8ea, 0x6a6070];
const GEM = [0, 0, 0, 0, 0, 0, 0, 0x4a8aff, 0x9ef0ff, 0xffc040];
// 천 물들임: 낮은 티어는 바래고(무명 쪽으로), 높은 티어는 짙고 깊다
const dye = (c, t) => (t <= 3 ? mixc(c, 0x8a7a62, [0, 0.5, 0.32, 0.16][t]) : t >= 9 ? mixc(c, 0x1a1020, 0.32) : t >= 6 ? mixc(c, 0x140c18, 0.14 + (t - 6) * 0.04) : c);
const mat = (t) => ({ t, metal: METAL[t], trim: TRIM[t], leather: LEATHER[t], wood: WOOD[t], bone: BONE[t], gem: GEM[t] });

// ── 공용 모양 ──
const sym = (pts) => [...pts, ...pts.slice().reverse().map(([x, y]) => [24 - x, y])];
const TORSO = polyF(sym([[12, 6], [10.4, 3.6], [7.2, 4.2], [5.6, 8.4], [6, 21]]));
const SLEEVE_L = capF([6.4, 6.2], [3.6, 12.6], 2.7, 2.2), SLEEVE_R = capF([17.6, 6.2], [20.4, 12.6], 2.7, 2.2);
const ROBE = polyF(sym([[12, 5.6], [10, 3.4], [7.6, 4], [5.8, 9], [4.2, 22]]));
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const hs = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// 꾸밈 도구
const rivet = (C, x, y, c) => (C.over(x, y, ramp(c)[6]), C.over(x + 1, y + 1, ramp(c)[1]));
const line = (C, x0, y0, x1, y1, c) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))); for (let k = 0; k <= n; k++) C.over(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, c); };
const gem = (C, x, y, c) => { const G = rampGlow(c); C.px(x, y, G[3]), C.px(x + 1, y, G[2]), C.px(x, y + 1, G[2]), C.px(x + 1, y + 1, G[1]), C.px(x, y, G[6]); };
// T1 해진 자국 · 기운 천 조각
function worn(C, f, M, seed = 1) {
  if (M.t !== 1) return;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) f(x + 0.5, y + 0.5) && hs(x >> 1, y >> 1, seed) < 0.1 && C.over(x, y, mixc(C.get(x, y), 0x2a2018, 0.35));
}
// T9 빛 룬: 몸판 가운데 세로로
function runes(C, M, x, y0, y1) {
  if (M.t < 9) return;
  const G = rampGlow(0xffc040);
  for (let y = y0; y <= y1; y += 3) (C.over(x, y, G[5]), C.over(x - 1, y + 1, G[3]), C.over(x + 1, y + 1, G[3]));
}
// 테 두르기: f 안쪽이면서 바깥 1칸 이내 → 장식 색
function edge(C, f, c, w = 1) {
  const R = ramp(c), out = [];
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    if (!f(x + 0.5, y + 0.5)) continue;
    let e = !1;
    for (let d = 1; d <= w && !e; d++) e = !f(x + 0.5 - d, y + 0.5) || !f(x + 0.5 + d, y + 0.5) || !f(x + 0.5, y + 0.5 - d) || !f(x + 0.5, y + 0.5 + d);
    e && out.push([x, y, !f(x - 0.5, y + 0.5) || !f(x + 0.5, y - 0.5) ? R[5] : R[3]]);
  }
  for (const [x, y, c2] of out) C.over(x, y, c2);
}

// ── 몸통 갑옷 공용: 몸판 + 소매 + (허리띠) ──
function torso(C, R, tex, o = {}) {
  C.part(o.body ?? TORSO, R, { tex, shine: o.shine });
  o.noSleeve || (C.part(SLEEVE_L, o.sleeveR ?? R, { tex: o.sleeveTex ?? tex, lv: -0.05 }), C.part(SLEEVE_R, o.sleeveR ?? R, { tex: o.sleeveTex ?? tex, lv: -0.05 }));
}
function belt(C, M, y = 16, buckle = !0) {
  C.part(rect(6, y, 18, y + 1.9), ramp(M.leather), { tex: "skin", flat: 0.5 });
  buckle && C.part(rect(10.6, y - 0.4, 13.4, y + 2.3), ramp(M.trim), { tex: "metal", shine: 1, flat: 0.6 });
  buckle && C.over(12, y + 1, ramp(M.leather)[1]);
}
// 어깨 받이 (판금 · 가죽)
const pauldron = (C, R, tex, s = 1) => {
  C.part(ellR(6.2, 6.4, 3.6 * s, 2.7 * s, -0.35), R, { tex, shine: 1 });
  C.part(ellR(17.8, 6.4, 3.6 * s, 2.7 * s, 0.35), R, { tex, shine: 1 });
};

// ── 23종 ──
const AA = {
  // 가죽 갑옷: 무두질 가죽 + 바느질 + 어깨 가죽 + 허리띠
  A01(C, M) {
    const L = ramp(M.leather);
    torso(C, L, "skin");
    pauldron(C, ramp(mixc(M.leather, 0x1a1008, 0.25)), "skin", 0.85);
    for (let y = 8; y < 20; y += 2) (C.over(9, y, L[1]), C.over(15, y, L[1]));
    belt(C, M, 15.5);
    worn(C, TORSO, M);
    M.t >= 4 && [[8, 9], [16, 9], [8, 12], [16, 12]].forEach(([x, y]) => rivet(C, x, y, M.trim));
    M.t >= 6 && (line(C, 10, 9, 12, 12, ramp(M.trim)[4]), line(C, 14, 9, 12, 12, ramp(M.trim)[4]));
    M.t >= 7 && gem(C, 11.5, 11.5, M.gem);
    runes(C, M, 12, 18, 20);
  },
  // 사슬 갑옷: 쇠고리 결 + 가죽 깃 + 톱니 아랫단
  A02(C, M) {
    const S = ramp(M.metal);
    const body = U(TORSO, polyF([[6, 20], [18, 20], [17, 22.5], [15, 21.2], [13, 22.6], [11, 21.2], [9, 22.6], [7, 21.4]]));
    torso(C, S, "metal", { body, shine: 1 });
    for (let y = 5; y < 23; y++) for (let x = 2; x < 22; x++) ((x + (y & 1)) & 1) && C.over(x, y, mixc(C.get(x, y), S[1], 0.5));
    C.part(ellR(12, 4.6, 3.6, 1.7), ramp(M.leather), { tex: "skin" });
    belt(C, M, 14.5);
    worn(C, body, M, 3);
    M.t >= 4 && edge(C, rect(6, 19.6, 18, 21), M.trim);
    M.t >= 6 && [9, 12, 15].forEach((x) => rivet(C, x, 8, M.trim));
    M.t >= 7 && gem(C, 11.5, 14.8, M.gem);
    runes(C, M, 12, 18, 20);
  },
  // 판금 갑옷: 가운데 등줄 흉갑 + 겹친 어깨판 + 허리 미늘
  A03(C, M) {
    const S = ramp(M.metal);
    C.part(polyF(sym([[12, 5.4], [10.2, 3.6], [7.4, 4.2], [6, 9], [6.6, 15.6]])), S, { tex: "metal", shine: 1 });
    for (let k = 0; k < 3; k++) C.part(polyF(sym([[12, 15.2 + k * 2.2], [7 + k * 0.3, 15.2 + k * 2.2], [7.2 + k * 0.3, 17.4 + k * 2.2]])), ramp(mixc(M.metal, 0x101018, 0.12 * k)), { tex: "metal", flat: 0.5 });
    C.part(capF([5.4, 8], [3.4, 13], 2.2, 1.9), ramp(mixc(M.metal, 0x101018, 0.2)), { tex: "metal" });
    C.part(capF([18.6, 8], [20.6, 13], 2.2, 1.9), ramp(mixc(M.metal, 0x101018, 0.2)), { tex: "metal" });
    for (const s of [1, 0.75]) pauldron(C, S, "metal", s);
    line(C, 12, 6, 12, 14, S[6]), line(C, 13, 6, 13, 14, S[2]);
    worn(C, TORSO, M, 5);
    M.t >= 3 && (edge(C, ellR(6.2, 6.4, 3.6, 2.7, -0.35), M.trim), edge(C, ellR(17.8, 6.4, 3.6, 2.7, 0.35), M.trim));
    M.t >= 4 && [[8, 12], [16, 12]].forEach(([x, y]) => rivet(C, x, y, M.trim));
    M.t >= 6 && (line(C, 9, 8, 10, 12, ramp(M.trim)[5]), line(C, 15, 8, 14, 12, ramp(M.trim)[5]));
    M.t >= 7 && gem(C, 11.5, 9, M.gem);
    runes(C, M, 12, 16, 20);
  },
  // 견습 로브: 푸른 천 · 넓은 소매 · 새끼줄 허리끈 · 등 뒤 두건
  A04(C, M) { robe(C, M, 0x3a5aa0, { cord: 1 }); },
  // 현자의 로브: 보라 천 · 금실 아랫단 · 가슴 별
  A05(C, M) {
    robe(C, M, 0x6a2a9a, { hem: 1 });
    const G = ramp(M.t >= 4 ? M.trim : 0xc8b070);
    [[12, 8], [11, 9], [13, 9], [12, 10], [12, 9]].forEach(([x, y]) => C.over(x, y, G[5]));
  },
  // 여행자 망토: 두건 쓴 망토 · 놋쇠 걸쇠
  A06(C, M) { cloak(C, M, 0x7a5a3a, 0x4a3a2a, {}); },
  // 그림자 망토: 너덜한 끝 · 보라 안감
  A07(C, M) { cloak(C, M, 0x2a1e3a, 0x6a3aaa, { tatter: 1 }); },
  // 나무 방패: 널빤지 + 쇠 테 + 가운데 돌기
  A08(C, M) {
    const W = ramp(M.wood);
    C.part(ellR(12, 12, 9.6, 9.6), ramp(M.metal), { tex: "metal", shine: 1 });
    C.part(ellR(12, 12, 8.2, 8.2), W, { tex: "wood", flat: 0.35, sep: !1 });
    for (const x of [8, 12, 16]) for (let y = 3; y < 21; y++) C.over(x, y, W[1]);
    C.part(ellR(12, 12, 2.6, 2.6), ramp(M.t >= 5 ? M.trim : M.metal), { tex: "metal", shine: 1 });
    worn(C, ellR(12, 12, 8.2, 8.2), M, 7);
    M.t >= 4 && [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => rivet(C, Math.round(12 + Math.cos(i * 0.785) * 8.9), Math.round(12 + Math.sin(i * 0.785) * 8.9), M.trim));
    M.t >= 6 && [0, 1, 2, 3].forEach((i) => line(C, 12 + Math.cos(i * 1.57 + 0.78) * 3.4, 12 + Math.sin(i * 1.57 + 0.78) * 3.4, 12 + Math.cos(i * 1.57 + 0.78) * 7, 12 + Math.sin(i * 1.57 + 0.78) * 7, ramp(M.trim)[4]));
    M.t >= 7 && gem(C, 11.5, 11.5, M.gem);
  },
  // 가시 방패: 둥근 쇠 방패 + 가장자리 가시 8개
  A09(C, M) {
    const S = ramp(M.metal);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; C.part(polyF([[12 + Math.cos(a - 0.2) * 7, 12 + Math.sin(a - 0.2) * 7], [12 + Math.cos(a) * 11.6, 12 + Math.sin(a) * 11.6], [12 + Math.cos(a + 0.2) * 7, 12 + Math.sin(a + 0.2) * 7]]), S, { tex: "metal", shine: 1 }); }
    C.part(ellR(12, 12, 8.4, 8.4), ramp(mixc(M.metal, 0x2a1c14, 0.3)), { tex: "metal", shine: 1 });
    C.part(ellR(12, 12, 5.4, 5.4), ramp(M.leather), { tex: "skin", flat: 0.4 });
    C.part(polyF([[12, 8], [14.2, 12], [12, 16], [9.8, 12]]), S, { tex: "metal", shine: 1 });
    worn(C, ellR(12, 12, 8.4, 8.4), M, 9);
    M.t >= 4 && edge(C, ellR(12, 12, 8.4, 8.4), M.trim);
    M.t >= 7 && gem(C, 11.5, 11.5, M.gem);
  },
  // 탑 방패: 키 큰 쇠 방패 + 가운데 띠 + 리벳
  A10(C, M) {
    const S = ramp(M.metal), f = U(rect(5, 4.5, 19, 20), ellR(12, 4.6, 7, 2.6), ellR(12, 20, 7, 2.6));
    C.part(f, S, { tex: "metal", shine: 1, flat: 0.45 });
    C.part(U(rect(10.6, 2.6, 13.4, 21.8)), ramp(M.t >= 4 ? M.trim : mixc(M.metal, 0x101018, 0.3)), { tex: "metal", shine: 1, flat: 0.5 });
    for (const y of [6, 12, 18]) (rivet(C, 7, y, M.metal), rivet(C, 16, y, M.metal));
    worn(C, f, M, 11);
    M.t >= 4 && edge(C, f, M.trim);
    M.t >= 6 && [8, 16].forEach((x) => line(C, x, 8, x, 16, ramp(M.trim)[4]));
    M.t >= 7 && gem(C, 11.5, 11.5, M.gem);
    runes(C, M, 12, 6, 18);
  },
  // 거울 방패: 닦은 거울면 + 장식 테 + 비친 빛줄
  A11(C, M) {
    C.part(ellR(12, 12, 9.8, 9.8), ramp(M.t >= 3 ? M.trim : M.metal), { tex: "metal", shine: 1 });
    C.part(ellR(12, 12, 7.6, 7.6), ramp(0xbfe4f4, { raw: 1 }), { tex: "glass", shine: 1, flat: 0.3 });
    line(C, 8, 10, 11, 6.5, 0xffffff), line(C, 8, 13, 14, 7, 0xf0fcff), line(C, 9, 15, 15.5, 8.5, 0xd8f4ff);
    M.t >= 5 && [0, 1, 2, 3].forEach((i) => gem(C, Math.round(12 + Math.cos(i * 1.57) * 8.8) - 0.5, Math.round(12 + Math.sin(i * 1.57) * 8.8) - 0.5, M.t >= 7 ? M.gem : 0x6ab0ff));
  },
  // 비늘 갑옷: 청록 비늘 결 + 가죽 소매
  A12(C, M) {
    const R = ramp(dye(0x3a8a80, Math.min(M.t, 5)));
    torso(C, R, "scale", { sleeveR: ramp(M.leather), sleeveTex: "skin", shine: 1 });
    for (let y = 7; y < 21; y += 2) for (let x = 6 + ((y >> 1) & 1); x < 18; x += 2) C.over(x, y, R[2]);
    belt(C, M, 16);
    worn(C, TORSO, M, 13);
    M.t >= 4 && edge(C, TORSO, M.trim);
    M.t >= 7 && gem(C, 11.5, 9, M.gem);
  },
  // 뼈 갑옷: 짙은 가죽 위 갈비뼈 · 어깨 두개골
  A13(C, M) {
    torso(C, ramp(mixc(M.leather, 0x16100c, 0.45)), "skin");
    const Bn = ramp(M.bone);
    for (let i = 0; i < 4; i++) (C.part(capF([12, 8.4 + i * 2.6], [7.4, 9.6 + i * 2.6], 0.9), Bn, { tex: 0 }), C.part(capF([12, 8.4 + i * 2.6], [16.6, 9.6 + i * 2.6], 0.9), Bn, { tex: 0 }));
    C.part(rect(11.2, 6.5, 12.8, 19.5), Bn, { tex: 0, flat: 0.5 });
    C.part(ellR(5.6, 6.6, 2.8, 2.4), Bn, { tex: 0, shine: 1 }), C.part(ellR(18.4, 6.6, 2.8, 2.4), Bn, { tex: 0, shine: 1 });
    [[4.6, 6.4], [6.2, 6.4], [17.6, 6.4], [19.2, 6.4]].forEach(([x, y]) => C.over(x, y, 0x1a1210));
    M.t >= 6 && edge(C, rect(11.2, 6.5, 12.8, 19.5), M.trim);
    M.t >= 7 && gem(C, 11.5, 12, M.gem);
  },
  // 수도사 도복: 흰 무명 · 여민 깃 · 검은 띠
  A14(C, M) {
    const R = ramp(mixc(0xe8e0d0, 0x8a7a62, M.t <= 2 ? 0.22 : 0));
    torso(C, R, "cloth");
    line(C, 9, 4, 14.5, 12, R[2]), line(C, 15, 4, 12, 8, R[2]);
    C.part(rect(6, 13, 18, 15), ramp(M.t >= 6 ? 0x1a1418 : 0x2a2a2a), { tex: "cloth", flat: 0.5 });
    C.part(capF([10, 14.6], [8.6, 19.6], 0.9), ramp(M.t >= 6 ? 0x1a1418 : 0x2a2a2a), { tex: 0 });
    C.part(capF([10.6, 14.6], [11, 19.2], 0.9), ramp(M.t >= 6 ? 0x1a1418 : 0x2a2a2a), { tex: 0 });
    M.t >= 4 && edge(C, rect(6, 13, 18, 15), M.trim);
    M.t >= 7 && gem(C, 14.5, 13.5, M.gem);
  },
  // 광부의 작업복: 굵은 천 + 멜빵 + 허리 등불
  A15(C, M) {
    torso(C, ramp(dye(0x4a6a8a, M.t)), "cloth");
    const Lr = ramp(M.leather);
    C.part(capF([8.2, 4.6], [8.6, 15], 0.9), Lr, { tex: "skin" }), C.part(capF([15.8, 4.6], [15.4, 15], 0.9), Lr, { tex: "skin" });
    belt(C, M, 15);
    C.part(rect(15.5, 17, 18.5, 21), ramp(M.metal), { tex: "metal", flat: 0.5 });
    C.part(rect(16.2, 17.8, 17.8, 20.2), rampGlow(0xffc060), { tex: 0, shine: 1 });
    worn(C, TORSO, M, 17);
    M.t >= 4 && [[8, 9], [16, 9]].forEach(([x, y]) => rivet(C, x, y, M.trim));
    M.t >= 7 && gem(C, 11.5, 15.5, M.gem);
  },
  // 모피 외투: 두툼한 털 · 털 깃
  A16(C, M) {
    const F = ramp(M.t >= 8 ? 0xf0eee8 : M.t >= 6 ? 0x5a5250 : mixc(0xd8d0c4, 0x8a7a62, M.t <= 2 ? 0.25 : 0));
    torso(C, ramp(M.leather), "skin", { sleeveR: F, sleeveTex: "fur" });
    C.part(polyF([[6, 21], [6.5, 10], [10, 9], [10, 21]]), F, { tex: "fur" }), C.part(polyF([[18, 21], [17.5, 10], [14, 9], [14, 21]]), F, { tex: "fur" });
    C.part(U(ellR(8.4, 6, 4, 2.6), ellR(15.6, 6, 4, 2.6), ellR(12, 6.4, 3, 2)), F, { tex: "fur", shine: 1 });
    [12, 15, 18].forEach((y) => C.part(ellR(12, y, 0.9, 0.9), ramp(M.t >= 4 ? M.trim : M.bone), { tex: 0, shine: 1 }));
    M.t >= 7 && gem(C, 11.5, 7, M.gem);
  },
  // 성직자의 법의: 흰 로브 · 금 영대 · 해 문장
  A17(C, M) {
    robe(C, M, 0xf0eee6, { white: 1 });
    const G = ramp(M.t >= 3 ? M.trim : 0xb8a070);
    C.part(U(rect(10.6, 5, 13.4, 21.6)), G, { tex: "cloth", shine: 1, flat: 0.5 });
    [[12, 10], [11, 11], [13, 11], [12, 12], [10, 11], [14, 11], [12, 9], [12, 13]].forEach(([x, y]) => C.over(x, y, ramp(0xffe8a0)[6]));
    M.t >= 7 && gem(C, 11.5, 10.5, M.gem);
  },
  // 연금술사 앞치마: 셔츠 위 가죽 앞치마 · 초록 약병 주머니 · 얼룩
  A18(C, M) {
    torso(C, ramp(dye(0x8a7a5a, M.t)), "cloth");
    const Ap = polyF([[7.6, 10.4], [16.4, 10.4], [17.4, 21.6], [6.6, 21.6]]);
    C.part(Ap, ramp(M.leather), { tex: "skin" });
    C.part(capF([8, 10.4], [10.6, 4.8], 0.7), ramp(M.leather), { tex: 0 }), C.part(capF([16, 10.4], [13.4, 4.8], 0.7), ramp(M.leather), { tex: 0 });
    C.part(rect(9.4, 14.4, 13.6, 18.6), ramp(mixc(M.leather, 0x100a08, 0.3)), { tex: "skin", flat: 0.4 });
    C.part(U(ellR(12.6, 15.4, 1.6, 1.7), rect(12, 12.6, 13.2, 14)), rampGlow(0x60e890), { tex: 0, shine: 1 });
    [[8, 19], [15, 13], [16, 18]].forEach(([x, y]) => C.over(x, y, 0x3a6a38));
    M.t >= 4 && edge(C, Ap, M.trim);
    M.t >= 7 && gem(C, 8.5, 11, M.gem);
  },
  // 깃털 망토: 겹겹 깃털 · 흰 깃 끝
  A19(C, M) {
    const c = M.t >= 9 ? 0x2a2440 : M.t >= 6 ? 0x2e5a8c : dye(0x4a8ac0, M.t);
    const R = ramp(c);
    C.part(polyF([[9, 3], [15, 3], [20.6, 21.6], [3.4, 21.6]]), R, { tex: "feather" });
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5 + row; i++) {
      const x = 5 + row * -0.8 + i * (14 + row * 1.6) / (4 + row), y = 10 + row * 4.6;
      C.part(polyF([[x - 1.4, y], [x, y + 4.4], [x + 1.4, y]]), ramp(mixc(c, 0xffffff, 0.12 * row)), { tex: "feather", shine: 1 });
    }
    for (let i = 0; i < 6; i++) C.over(4.6 + i * 3, 21, 0xf4f4ff);
    C.part(rect(9, 3, 15, 5), ramp(M.trim), { tex: "metal", shine: 1, flat: 0.5 });
    M.t >= 7 && gem(C, 11.5, 3.5, M.gem);
  },
  // 고대 골렘 갑주: 돌 판 · 이끼 · 가운데 푸른 핵
  A20(C, M) {
    const St = ramp(M.t >= 9 ? 0x3a3448 : M.t >= 6 ? 0x6a6a60 : 0x8a8a78);
    C.part(polyF([[4, 6], [20, 6], [19, 21.6], [5, 21.6]]), St, { tex: "stone" });
    C.part(rect(2.6, 3.6, 8.6, 9.4), St, { tex: "stone", shine: 1 }), C.part(rect(15.4, 3.6, 21.4, 9.4), St, { tex: "stone", shine: 1 });
    line(C, 6, 14, 9, 17, St[1]), line(C, 18, 12, 15, 18, St[1]);
    C.part(ellR(12, 13, 3, 3), rampGlow(M.t >= 7 ? M.gem : 0x60e0ff), { tex: 0, shine: 1 });
    M.t <= 3 && [[5, 20], [6, 21], [19, 7], [8, 4]].forEach(([x, y]) => C.over(x, y, 0x4a6a2a));
    M.t >= 4 && [[6, 8], [18, 8], [6, 19], [18, 19]].forEach(([x, y]) => rivet(C, x, y, M.trim));
    runes(C, M, 12, 17, 20);
  },
  // 광맥 갑각: 검은 바위 껍질 + 청록 광맥
  B03(C, M) {
    const R = ramp(0x4a3e4e);
    torso(C, R, "stone", { shine: 1 });
    pauldron(C, ramp(0x3a3040), "stone");
    const V = rampGlow(0x5ae0d0);
    [[8, 9, 10, 13], [10, 13, 9, 18], [16, 8, 14, 12], [14, 12, 15, 17], [12, 6, 12, 10]].forEach(([a, b, c2, d]) => line(C, a, b, c2, d, V[4]));
    M.t >= 7 && gem(C, 11.5, 14, M.gem);
  },
  // 얼어붙은 비늘: 얼음빛 비늘 + 서리
  B06(C, M) {
    const R = ramp(0x8ad0f0, { raw: 1 });
    torso(C, R, "scale", { shine: 1 });
    for (let y = 7; y < 21; y += 2) for (let x = 6 + ((y >> 1) & 1) * 2; x < 18; x += 4) (C.over(x, y, R[6]), C.over(x + 1, y + 1, R[2]));
    [[5, 21], [7, 22], [17, 22], [19, 21]].forEach(([x, y]) => C.px(x, y, 0xe8faff));
    edge(C, TORSO, 0xffffff);
    M.t >= 7 && gem(C, 11.5, 10, M.gem);
  },
  // 그림자 왕관: 검은 쇠 왕관 · 보랏빛 보석
  B11(C, M) {
    const f = polyF([[3.4, 18], [3.6, 8], [7.4, 12.4], [12, 5], [16.6, 12.4], [20.4, 8], [20.6, 18]]);
    C.part(f, ramp(0x3a2a4a), { tex: "metal", shine: 1 });
    C.part(rect(3.4, 15, 20.6, 18.6), ramp(0x4a3a5a), { tex: "metal", shine: 1, flat: 0.5 });
    [[3.5, 7.5], [11.5, 4.5], [19.5, 7.5], [7.5, 15.8], [15.5, 15.8]].forEach(([x, y]) => gem(C, x, y, 0xb070ff));
    gem(C, 11.5, 15.8, M.t >= 7 ? M.gem : 0xb070ff);
  },
};

// 로브 공용: 넓은 소매 + 두건(등 뒤) + 허리끈
function robe(C, M, hue, o = {}) {
  const c = o.white ? mixc(hue, 0x8a7a62, M.t <= 2 ? 0.25 : 0) : dye(hue, M.t), R = ramp(c);
  C.part(ellR(12, 4.6, 4.6, 3), ramp(mixc(c, 0x0c0810, 0.3)), { tex: "cloth" });
  C.part(ROBE, R, { tex: "cloth" });
  C.part(polyF([[6.6, 5], [2.4, 15.8], [6.6, 15.8], [8.4, 9]]), R, { tex: "cloth", lv: -0.05 });
  C.part(polyF([[17.4, 5], [21.6, 15.8], [17.4, 15.8], [15.6, 9]]), R, { tex: "cloth", lv: -0.05 });
  line(C, 12, 6, 12, 21, R[2]);
  const cord = ramp(M.t >= 4 ? M.trim : 0xb8a070);
  C.part(rect(7, 12.6, 17, 13.8), cord, { tex: 0, flat: 0.5 });
  C.part(capF([13.4, 13.6], [14.4, 17.4], 0.6), cord, { tex: 0 });
  (o.hem || M.t >= 4) && edge(C, polyF([[4.2, 20.4], [19.8, 20.4], [20, 22], [4, 22]]), M.t >= 4 ? M.trim : 0xc8b070);
  M.t >= 6 && [[8, 18], [10, 19], [14, 19], [16, 18]].forEach(([x, y]) => C.over(x, y, ramp(M.trim)[5]));
  worn(C, ROBE, M, 19);
  M.t >= 7 && gem(C, 11.5, 12.5, M.gem);
  runes(C, M, 12, 15, 20);
}
// 망토 공용: 두건 + 늘어진 망토 + 안감 + 걸쇠
function cloak(C, M, hue, lining, o = {}) {
  const c = dye(hue, M.t), R = ramp(c);
  let f = polyF([[8.6, 4], [15.4, 4], [20.6, 21.6], [3.4, 21.6]]);
  if (o.tatter) f = minus(f, (x, y) => y > 18.6 && Math.sin(x * 2.3) * 1.6 + 20.4 < y);
  C.part(f, R, { tex: "cloth" });
  C.part(polyF([[10.6, 8], [13.4, 8], [15.2, 21.4], [8.8, 21.4]]), ramp(dye(lining, M.t)), { tex: "cloth", lv: -0.15 });
  C.part(U(ellR(12, 4.8, 4.4, 3.8)), ramp(mixc(c, 0xffffff, 0.04)), { tex: "cloth", shine: 1 });
  C.part(ellR(12, 5.4, 2.4, 2.2), ramp(0x0c0a10, { raw: 1 }), { tex: 0, sep: !1 });
  C.part(ellR(12, 8.4, 1.6, 1.4), ramp(M.t >= 2 ? M.trim : M.metal), { tex: "metal", shine: 1 });
  M.t >= 4 && edge(C, minus(f, rect(0, 0, 24, 18)), M.trim);
  M.t >= 6 && [[6, 16], [18, 16], [5, 19], [19, 19]].forEach(([x, y]) => C.over(x, y, ramp(M.trim)[5]));
  worn(C, f, M, 23);
  M.t >= 7 && gem(C, 11.5, 7.8, M.gem);
}

// 그려서 PixelCanvas B에 옮긴다 (바탕판 위에 얹을 수 있게 빈칸은 건드리지 않음)
export function drawArmorIcon(B, id, t = 3) {
  const C = board(24, 24, 1);
  (AA[id] ?? AA.A01)(C, mat(Math.max(1, Math.min(9, t | 0 || 1))));
  C.selout();
  for (let i = 0; i < 576; i++) C.d[i] >= 0 && B.px(i % 24, (i / 24) | 0, C.d[i]);
  return B;
}
export const ARMOR_IDS = Object.keys(AA);
