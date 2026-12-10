// 몬스터 전리품 아이콘 889종 (2단계 2-3): 부위 이름마다 실물 모양 하나하나 + 그 몬스터의 색 · 무늬(foepal.js)
//   kit.js 화법: 부위마다 모양 → 6단 입체 명암(재질 결) → 겹침 선 → 외곽선. 22×22
//   같은 부위라도 몬스터마다 색 · 무늬 · 모양(기울기 · 크기 · 굽음)이 달라 같은 그림이 없다
import { board, ellR, capF, polyF, U, minus, ramp, rampGlow, mixc } from "../foes/kit.js";
import { FOEPAL } from "./foepal.js";

const S = 22;
const hs = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const strHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const lum = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
const sat = (c) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx ? (mx - mn) / mx : 0; };
// 너무 어두운 몸 색은 칸 위에서 안 보인다 → 밝기를 끌어올린다
const lift = (c, m = 0.3) => { const l = lum(c); return l >= m ? c : mixc(c, 0xc8c0b0, Math.min(0.7, (m - l) / (1 - l) + 0.05)); };
const BONE = 0xe4d8bc, FLESH = 0x9a2a2c, GOLD = 0xe2b84a, IRON = 0x8a8c90, LEATH = 0x7a5232, PARCH = 0xd8c49a, ROPE = 0xb09868;
const rot = (f, cx, cy, a, fl = 1) => { const c = Math.cos(a), s = Math.sin(a); return (x, y) => { const dx = (x - cx) * fl, dy = y - cy; return f(cx + dx * c + dy * s, cy - dx * s + dy * c); }; };
const line = (C, x0, y0, x1, y1, c) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))); for (let k = 0; k <= n; k++) C.over(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, c); };
const glint = (C, x, y) => (C.over(x, y, 0xffffff), C.over(x + 1, y, 0xfff6e0));
// 굽은 띠 (뿔 · 꼬리 · 발톱): 점 n개를 따라 굵기가 r0 → r1
const curve = (pts, r0, r1) => U(...pts.slice(1).map((p, i) => capF(pts[i], p, r0 + ((r1 - r0) * i) / (pts.length - 1), r0 + ((r1 - r0) * (i + 1)) / (pts.length - 1))));
const arc = (cx, cy, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// 무늬 얹기: 이미 칠한 칸(f 안)에만 — 몬스터 무늬 정도 p에 따라 줄무늬 · 점 · 안장 무늬
function marks(C, f, col, V, kind) {
  const k = kind ?? (V.p > 0.45 ? (V.r3 < 0.5 ? "stripe" : "spot") : V.r3 < 0.33 ? "saddle" : V.r3 < 0.66 ? "spot" : "belly");
  const g = C.T(f);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!g(x + 0.5, y + 0.5) || C.get(x, y) < 0) continue;
    const base = C.get(x, y), on =
      k === "stripe" ? Math.sin((x * (0.9 + V.r1 * 0.5) + y * (0.6 - V.r2)) * 1.1) > 0.55 :
      k === "spot" ? hs((x + V.seed) >> 1, (y + V.seed) >> 1, 7) < 0.16 + V.p * 0.12 :
      k === "saddle" ? Math.abs(x - 11 + (V.r1 - 0.5) * 4) < 3.4 - Math.abs(y - 11) * 0.15 :
      y > 12 + V.r1 * 2;
    on && C.overRaw(x, y, mixc(base, col, k === "belly" ? 0.4 : 0.62));
  }
}

// ── 부위 그림 ── (C 그림판 · P 색 · V 변주 {r1 r2 r3 seed p})
const D = {
  // 가죽: 펼쳐 말린 가죽 (네 다리 자락 + 목 · 꼬리 자락) + 몸 무늬 + 가장자리 칼자국
  hide(C, P, V) {
    // 몸판(둥근 네모) + 네 다리 자락 + 목 · 꼬리 자락 — 자락 길이만 몬스터마다 조금씩
    const j = (k) => hs(V.seed, k, 3) * 1.4;
    const body = ellR(11, 11.4, 5.6, 6.6);
    const flap = (a, b, r) => capF(a, b, r, r * 0.7);
    const f = U(body, flap([7, 7.4], [3.2 - j(1) * 0.6, 4.4 - j(1)], 1.9), flap([15, 7.4], [18.8 + j(2) * 0.6, 4.4 - j(2)], 1.9), flap([7, 15.4], [3.4 - j(3) * 0.6, 18.6 + j(3) * 0.5], 1.9), flap([15, 15.4], [18.6 + j(4) * 0.6, 18.6 + j(4) * 0.5], 1.9), flap([11, 5.6], [11, 2.4 - j(5) * 0.4], 2.2), flap([11, 17], [11.6, 20.6], 1));
    C.part(f, ramp(P.m), { tex: V.p > 0.3 ? "fur" : "skin", shine: 1, flat: 0.55 });
    marks(C, body, P.s, V);
    // 등줄 + 가장자리 칼자국
    for (let y = 6; y < 17; y += 2) C.over(11, y, ramp(P.m)[2]);
    for (const [x, y] of [[3, 4], [19, 4], [3, 19], [19, 19]]) C.over(x, y, ramp(P.m)[1]);
  },
  // 털뭉치: 둥글게 뭉친 털 + 끝이 밝은 털 결
  fur(C, P, V) {
    const f = U(ellR(8 + V.r1, 12, 5.4, 4.8), ellR(14, 11 + V.r2, 5.2, 5.6), ellR(11, 7, 4.4, 3.8), ellR(11.6, 15, 5, 3.6));
    C.part(f, ramp(P.m), { tex: "fur", shine: 1, amp: 1.4 });
    for (let i = 0; i < 14; i++) { const x = 5 + hs(i, V.seed, 1) * 12, y = 5 + hs(i, V.seed, 2) * 12; line(C, x, y, x + 0.6, y + 2, mixc(ramp(P.m)[5], P.s, 0.4)); }
    marks(C, f, P.s, V, V.p > 0.4 ? "stripe" : "spot");
  },
  // 뼈: 다리뼈 (양 끝 관절 혹 둘씩) · 금 간 자국
  bone(C, P, V) {
    const b = ramp(mixc(BONE, P.m, 0.24)), a = -0.78 + (V.r1 - 0.5) * 0.6, c = Math.cos(a), s = Math.sin(a), L = 6.6 + V.r2 * 1.4;
    const A = [11 - c * L, 11 - s * L], B = [11 + c * L, 11 + s * L], n = [-s * 1.8, c * 1.8];
    C.part(U(capF(A, B, 1.7, 1.5 + V.r3 * 0.5), ellR(A[0] + n[0], A[1] + n[1], 2.4, 2.4), ellR(A[0] - n[0], A[1] - n[1], 2.4, 2.4), ellR(B[0] + n[0], B[1] + n[1], 2.3, 2.3), ellR(B[0] - n[0], B[1] - n[1], 2.3, 2.3)), b, { tex: "stone", amp: 0.4, shine: 1 });
    V.r3 > 0.5 && line(C, 11 - c, 11 - s, 11 + c * 1.6 + 1, 11 + s * 1.6, b[2]);
  },
  // 새뼈: 가늘고 속 빈 뼈 + 갈래 끝 (차골)
  birdbone(C, P, V) {
    const b = ramp(mixc(BONE, P.m, 0.22));
    const f = rot(U(capF([11, 19], [11, 9], 1.2, 1), capF([11, 9.4], [6.4, 3.6], 1, 0.9), capF([11, 9.4], [15.6, 3.6], 1, 0.9), ellR(11, 19.4, 1.8, 1.4)), 11, 11, (V.r1 - 0.5) * 0.9);
    C.part(f, b, { tex: 0, shine: 1 });
    C.part(rot(capF([4, 17], [9, 13], 0.9), 11, 11, V.r2), b, { tex: 0 });
  },
  // 뼛조각: 부러진 뼈 두 조각 + 날카로운 단면
  bonefrag(C, P, V) {
    const b = ramp(mixc(BONE, P.m, 0.24));
    C.part(rot(polyF([[3, 14], [9, 9], [11, 10.4], [10, 12], [11.6, 13], [5, 17.6]]), 11, 11, V.r1 * 0.4), b, { tex: "stone", amp: 0.4, shine: 1 });
    C.part(rot(polyF([[12, 8], [14, 6.6], [19, 3.6], [19.6, 6.6], [14.6, 11], [13.6, 9.4]]), 11, 11, -V.r2 * 0.4), b, { tex: "stone", amp: 0.4, shine: 1 });
  },
  // 심장: 굵은 대동맥 · 혈관 · 몸 색이 스민 살 (빛나는 몬스터면 핏줄이 빛난다)
  heart(C, P, V) {
    const glow = sat(P.a) > 0.5 && lum(P.a) > 0.5 && Math.abs(((P.a >> 16) & 255) - 200) > 40;
    const H = ramp(mixc(FLESH, P.m, 0.22 + V.r1 * 0.12)), V2 = ramp(mixc(0x6a2a48, P.m, 0.2));
    C.part(capF([9, 6], [8.4, 2.6], 1.6, 1.4), V2, { tex: "skin" });
    C.part(curve([[12, 6], [13.6, 2.6], [17, 2.8], [17.6, 5.4]], 1.8, 1.4), H, { tex: "skin", shine: 1 });
    const body = rot(U(ellR(10.4, 11, 5.6, 5.2, -0.4), ellR(12.6, 12.4, 5, 5.6, 0.3), polyF([[6, 13], [16.4, 13], [12.4, 20.6]])), 11, 12, (V.r2 - 0.5) * 0.5);
    C.part(body, H, { tex: "skin", shine: 1 });
    const vc = glow ? rampGlow(P.a)[4] : H[2];
    line(C, 13, 8, 11, 12, vc), line(C, 11, 12, 12.4, 16, vc), line(C, 11, 12, 8, 14.6, vc), line(C, 14.6, 11, 15.6, 14, vc);
    glint(C, 8, 9);
  },
  // 눈알: 흰자 + 핏줄 + 홍채(몬스터 눈에 띄는 색) + 동공 모양 + 뒤로 늘어진 시신경
  eye(C, P, V, o = {}) {
    const irisC = o.iris ?? (sat(P.a) > 0.25 ? P.a : sat(P.s) > 0.2 ? P.s : 0x6a8a3a);
    C.part(curve([[14, 14], [17, 17], [19.4, 19.6]], 1.6, 0.9), ramp(0xb0606a), { tex: "skin" });
    const W = o.white ?? 0xf0ead8;
    C.part(ellR(10, 10, 6.4, 6.4), ramp(W, { raw: 1 }), { tex: 0, shine: 1 });
    if (o.compound) {
      C.part(ellR(10, 10, 6.4, 6.4), ramp(irisC), { tex: 0, shine: 1, sep: !1 });
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) ((x + (y & 1)) % 2 === 0 && (y & 1)) && C.T(ellR(10, 10, 6, 6))(x + 0.5, y + 0.5) && C.overRaw(x, y, ramp(irisC)[2]);
      glint(C, 7, 6);
      return;
    }
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + V.r1; line(C, 10 + Math.cos(a) * 6, 10 + Math.sin(a) * 6, 10 + Math.cos(a + 0.3) * 4, 10 + Math.sin(a + 0.3) * 4, 0xc04a4a); }
    const ix = 10 + (V.r2 - 0.5) * 1.6, iy = 10 + (V.r3 - 0.5) * 1.6, ir = o.big ? 3.8 : 3.2;
    C.part(ellR(ix, iy, ir, ir), rampGlow(irisC), { tex: 0, sep: !1 });
    if (o.slit) C.part(ellR(ix, iy, 0.8, 2.8), ramp(0x0a0808, { raw: 1 }), { tex: 0, sep: !1 });
    else C.part(ellR(ix, iy, o.big ? 2 : 1.5, o.big ? 2 : 1.5), ramp(0x0a0808, { raw: 1 }), { tex: 0, sep: !1 });
    if (o.cloudy) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const [u, v] = C.inv(x + 0.5, y + 0.5); C.get(x, y) >= 0 && (x + y) % 2 === 0 && Math.hypot(u - ix, v - iy) < 4 && C.overRaw(x, y, mixc(C.get(x, y), 0xd8dce0, 0.55)); }
    glint(C, ix - 1.6, iy - 1.8);
  },
  // 알: 몸 색이 비친 껍데기 + 둘째 색 반점
  egg(C, P, V) {
    const base = mixc(0xf0e4c8, P.m, 0.3 + V.r1 * 0.2), f = rot(ellR(11, 12, 5.4 + V.r2, 7.4 - V.r2 * 0.6), 11, 12, (V.r3 - 0.5) * 0.5);
    C.part(f, ramp(base), { tex: "stone", amp: 0.3, shine: 1 });
    for (let i = 0; i < 9; i++) { const x = 7 + hs(i, V.seed, 4) * 8, y = 6 + hs(i, V.seed, 5) * 12; C.over(x, y, mixc(P.s, 0x201810, 0.2)); hs(i, V.seed, 6) < 0.5 && C.over(x + 1, y, mixc(P.s, 0x201810, 0.35)); }
    glint(C, 8, 7);
  },
  // 알주머니: 거미줄로 싼 알 덩이
  eggsac(C, P, V) {
    const f = U(ellR(8, 12, 5, 5.6), ellR(14, 13, 5, 5.4), ellR(11, 7.6, 4.4, 4));
    C.part(f, ramp(0xe8e4d8), { tex: "cloth", shine: 1 });
    for (const [x, y] of [[7, 11], [10, 14], [14, 12], [12, 8], [15, 16], [8, 16]]) C.part(ellR(x, y, 1.5, 1.5), ramp(mixc(0xf0e8c8, P.m, 0.4)), { tex: 0, shine: 1, sep: !1 });
    for (let i = 0; i < 5; i++) line(C, 4 + i * 3, 6 + (i & 1) * 2, 7 + i * 3, 18 - (i & 1) * 3, 0xffffff);
    C.part(capF([11, 4], [11, 1], 0.6), ramp(0xf0f0f0), { tex: 0 });
  },
  // 빛 조각 · 결정: 몬스터 빛 색의 수정 기둥
  shard(C, P, V, big) {
    const G = rampGlow(sat(P.a) > 0.2 ? P.a : mixc(P.m, 0x8ad0f0, 0.5));
    const a = (V.r1 - 0.5) * 0.8;
    if (big) {
      C.part(rot(polyF([[6, 19], [5, 11], [7.4, 8.4], [9, 12], [9, 19]]), 11, 14, a), G, { tex: "glass", shine: 1 });
      C.part(rot(polyF([[13, 19], [13.6, 10], [15.6, 7], [17.4, 10.4], [16.6, 19]]), 11, 14, a), G, { tex: "glass", shine: 1 });
      C.part(rot(polyF([[8.6, 20], [8.4, 7], [11, 2], [13.6, 7], [13.4, 20]]), 11, 14, a), G, { tex: "glass", shine: 1 });
      C.part(ellR(11, 20, 7, 1.6), ramp(0x5a5048), { tex: "stone" });
    } else C.part(rot(polyF([[8, 4], [14.6, 7.4], [13.4, 18], [7, 14.4]]), 11, 11, a), G, { tex: "glass", shine: 1 });
    line(C, 10, 6, 10.6, 15, 0xffffff);
  },
  // 목걸이: 가죽 끈 + 큰 송곳니 + 몬스터 색 구슬
  necklace(C, P, V, chief) {
    const cord = ramp(chief ? GOLD : LEATH);
    for (const [x, y] of arc(11, 3.6, 8.2, 0.2, Math.PI - 0.2, 20)) C.part(ellR(x, y, 0.9, 0.9), cord, { tex: 0, sep: !1 });
    const beads = [P.m, P.s, P.a, P.s, P.m];
    arc(11, 3.6, 8.2, 0.5, Math.PI - 0.5, 4).forEach(([x, y], i) => i !== 2 && C.part(ellR(x, y, 1.5, 1.5), ramp(lift(beads[i])), { tex: 0, shine: 1 }));
    C.part(polyF([[8.6, 11], [13.4, 11], [11.6, 20.6], [10.6, 21]]), ramp(BONE), { tex: 0, shine: 1 });
    C.part(ellR(11, 11.4, 2.6, 1.4), ramp(chief ? GOLD : lift(P.m)), { tex: "metal", shine: 1 });
    chief && C.part(ellR(11, 15, 1, 1), rampGlow(P.a), { tex: 0, sep: !1 });
  },
  // 주머니(독 · 기포): 반투명 막 + 안의 액 + 관
  sac(C, P, V) {
    const L = sat(P.a) > 0.3 ? P.a : 0x7ad060;
    C.part(curve([[11, 5], [12, 2.6], [14.6, 1.6]], 1.3, 0.9), ramp(mixc(0xb0806a, P.m, 0.3)), { tex: "skin" });
    const f = rot(ellR(11, 12.6, 6.4, 7.2), 11, 12, (V.r1 - 0.5) * 0.5);
    C.part(f, ramp(mixc(L, P.m, 0.25)), { tex: "skin", shine: 1 });
    C.part(rot(ellR(11.6, 14.4, 4.4, 4.4), 11, 12, (V.r1 - 0.5) * 0.5), rampGlow(L), { tex: 0, sep: !1 });
    line(C, 7, 9, 8, 15, ramp(L)[2]), line(C, 15, 9, 14.4, 16, ramp(L)[2]);
    glint(C, 8, 8);
  },
  // 뿔: 고리 마디가 진 굽은 뿔 (뿌리는 몸 색, 끝은 상아)
  horn(C, P, V) {
    const bend = 0.6 + V.r1 * 0.8, pts = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [4 + t * 13, 18 - t * 12 - Math.sin(t * Math.PI) * 3 * bend]; });
    const f = rot(curve(pts, 3, 0.7), 11, 11, (V.r2 - 0.5) * 0.6);
    C.part(f, ramp(mixc(BONE, P.m, 0.4)), { tex: "stone", amp: 0.5, shine: 1 });
    // 고리 마디: 뿔 결에 직각으로 짧은 어두운 줄 (뿔과 같이 돌린다)
    const rr = (p) => { const a = (V.r2 - 0.5) * 0.6, c = Math.cos(a), s = Math.sin(a), dx = p[0] - 11, dy = p[1] - 11; return [11 + dx * c - dy * s, 11 + dx * s + dy * c]; };
    for (let i = 1; i < 6; i++) { const p = pts[i], t = [pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]], tl = Math.hypot(...t), w = 3 - (i / 6) * 2.3, n = [(-t[1] / tl) * w, (t[0] / tl) * w]; const a = rr([p[0] - n[0], p[1] - n[1]]), b = rr([p[0] + n[0], p[1] + n[1]]); line(C, a[0], a[1], b[0], b[1], ramp(mixc(BONE, P.m, 0.4))[2]); }
    C.part(rot(ellR(4.4, 18, 3.4, 2.2, -0.6), 11, 11, (V.r2 - 0.5) * 0.6), ramp(lift(P.m)), { tex: "fur" });
  },
  // 발톱: 발가락 셋 + 굽은 검은 발톱
  claw(C, P, V) {
    // 털 난 발 (몸 색) + 굵은 발가락 셋 + 끝으로 굽어 내려가는 뿔빛 발톱
    const sk = ramp(lift(P.m, 0.34)), cl = ramp(mixc(0x6a5e50, BONE, 0.35 + V.r2 * 0.2));
    C.part(U(ellR(7.4, 15.4, 5.2, 4.6), capF([3, 18], [7, 15], 2.6)), sk, { tex: "fur" });
    for (let i = 0; i < 3; i++) {
      const a = -1.05 + i * 0.55 + (V.r1 - 0.5) * 0.25, x = 7.4 + Math.cos(a) * 6, y = 15.4 + Math.sin(a) * 6;
      C.part(capF([7.4, 15.4], [x, y], 2, 1.6), sk, { tex: "fur" });
      const t1 = [x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4], t2 = [x + Math.cos(a + 1) * 5.2, y + Math.sin(a + 1) * 5.2];
      C.part(curve([[x, y], t1, t2], 1.5, 0.4), cl, { tex: 0, shine: 1 });
    }
  },
  // 갈고리발톱: 한 개의 크게 굽은 맹금 발톱
  talon(C, P, V) {
    const cl = ramp(mixc(0x3a3028, P.s, 0.2));
    C.part(curve(arc(9, 10, 7.4, Math.PI * 0.9, Math.PI * 2.2 + V.r1 * 0.3, 10), 2.6, 0.4), cl, { tex: 0, shine: 1 });
    C.part(ellR(4.6, 13.6, 3, 3.6), ramp(lift(P.m)), { tex: "scale" });
  },
  // 마디 다리: 곤충 다리 세 마디 + 가시 털
  leg(C, P, V, hairy) {
    const R = ramp(lift(P.m)), pts = [[3, 18], [8 + V.r1, 9], [15, 11 - V.r2 * 2], [19.4, 19]];
    for (let i = 0; i < 3; i++) C.part(capF(pts[i], pts[i + 1], 1.8 - i * 0.4, 1.4 - i * 0.4), R, { tex: hairy ? "fur" : "scale", shine: 1 });
    for (const p of pts.slice(1, 3)) C.part(ellR(p[0], p[1], 1.6, 1.6), ramp(P.s), { tex: 0, shine: 1 });
    for (let i = 0; i < (hairy ? 10 : 4); i++) { const t = hs(i, V.seed, 9), k = Math.min(2, Math.floor(t * 3)), u = t * 3 - k; const x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u; C.px(x, y - 2, R[1]); }
  },
  // 가루 주머니: 묶은 천 주머니 + 쏟아진 가루 (빛 · 뼈 · 돌 · 포자)
  pouch(C, P, V, dust) {
    const bag = ramp(mixc(0x9a7a52, P.m, 0.18));
    C.part(U(ellR(10, 14, 6, 5.6), polyF([[7, 10], [13, 10], [12, 6.6], [8, 6.6]])), bag, { tex: "cloth", shine: 1 });
    C.part(U(polyF([[6.4, 5.6], [8.6, 3.4], [11.4, 3.4], [13.6, 5.6], [12, 7], [8, 7]])), bag, { tex: "cloth" });
    C.part(capF([7.4, 7.2], [12.6, 7.2], 0.8), ramp(ROPE), { tex: 0 });
    const G = dust === "glow" ? rampGlow(sat(P.a) > 0.2 ? P.a : 0xf0e080) : ramp(dust === "bone" ? BONE : dust === "stone" ? mixc(0x9a948a, P.m, 0.3) : mixc(0x8ac060, P.m, 0.4));
    C.part(U(ellR(16.6, 19, 4, 1.8), ellR(15, 17.6, 2, 1.6)), G, { tex: "stone", shine: 1 });
    for (let i = 0; i < 6; i++) C.px(14 + hs(i, V.seed, 3) * 7, 12 + hs(i, V.seed, 4) * 5, G[dust === "glow" ? 6 : 5]);
  },
  // 핵 (정령 · 마력 · 응축): 빛나는 구슬 + 안의 소용돌이 / 깎은 보석 + 돌 받침 / 고리
  orb(C, P, V, k) {
    const G = rampGlow(sat(P.a) > 0.2 ? P.a : mixc(P.m, 0x6ab8ff, 0.5));
    if (k === "mana") {
      C.part(polyF([[5, 16], [17, 16], [19, 20], [3, 20]]), ramp(mixc(0x6a6460, P.m, 0.3)), { tex: "stone" });
      C.part(polyF([[11, 2], [17, 8], [11, 17], [5, 8]]), G, { tex: "glass", shine: 1 });
      line(C, 5, 8, 17, 8, G[5]), line(C, 11, 2, 11, 17, G[2]);
      return;
    }
    C.part(ellR(11, 11, 7, 7), G, { tex: 0, shine: 1 });
    for (let a = 0; a < 7; a += 0.35) C.over(11 + Math.cos(a + V.r1 * 6) * a * 0.8, 11 + Math.sin(a + V.r1 * 6) * a * 0.8, G[6]);
    k === "dense" && (C.part(minus(ellR(11, 11, 9.6, 3), ellR(11, 11, 7.6, 1.8)), ramp(GOLD), { tex: "metal", shine: 1 }));
    glint(C, 8, 7);
  },
  // 비늘: 방패꼴 한 장 + 결 · (왕 비늘 = 크고 금빛 테)
  scale(C, P, V, king) {
    const f = rot(polyF([[11, 2.6], [17.4, 6], [17, 13], [11, 20], [5, 13], [4.6, 6]]), 11, 11, (V.r1 - 0.5) * 0.6);
    C.part(f, ramp(lift(P.m)), { tex: "glass", shine: 1, flat: 0.6 });
    for (let i = 0; i < 4; i++) line(C, 7 + i * 2.4, 5 + i * 0.4, 9 + i * 1.6, 16 - i, ramp(lift(P.m))[2 + (i & 1) * 3]);
    marks(C, f, P.s, V, "belly");
    king && (C.part(minus(f, rot(polyF([[11, 4.6], [15.6, 7], [15.2, 12.4], [11, 17.6], [6.8, 12.4], [6.4, 7]]), 11, 11, (V.r1 - 0.5) * 0.6)), ramp(GOLD), { tex: "metal", shine: 1 }));
  },
  // 병 (로열 젤리 단지 · 수액 병 · 정수 플라스크 · 순수 정수 수정병)
  vial(C, P, V, k) {
    const liq = k === "jelly" ? mixc(0xf0d060, P.m, 0.2) : k === "sap" ? mixc(0xc8802a, P.m, 0.35) : sat(P.a) > 0.2 ? P.a : mixc(P.m, 0x80c0ff, 0.5);
    const GL = ramp(0xc8e4f0, { raw: 1 }), L = k === "sap" ? ramp(liq) : rampGlow(liq);
    if (k === "jelly") {
      C.part(rect(5, 7, 17, 19.6), GL, { tex: "glass", shine: 1, flat: 0.5 });
      C.part(rect(6, 10, 16, 18.6), L, { tex: 0, sep: !1 });
      C.part(rect(4.4, 4.6, 17.6, 7.4), ramp(0xc89a40), { tex: "cloth", shine: 1, flat: 0.5 });
      C.part(capF([4.6, 7], [17.4, 7], 0.6), ramp(ROPE), { tex: 0 });
    } else if (k === "sap") {
      C.part(U(rect(6.4, 8, 15.6, 20), capF([11, 4], [11, 8], 2.2)), GL, { tex: "glass", shine: 1, flat: 0.5 });
      C.part(rect(7.4, 11 + V.r1 * 2, 14.6, 19), L, { tex: "glass", sep: !1 });
      C.part(rect(9, 1.6, 13, 4.4), ramp(0x9a6a3a), { tex: "wood" });
      C.part(rect(7.4, 13.4, 14.6, 16.6), ramp(PARCH), { tex: "cloth", flat: 0.4 });
    } else if (k === "pure") {
      C.part(polyF([[11, 2], [15, 6], [14, 19], [11, 21], [8, 19], [7, 6]]), GL, { tex: "glass", shine: 1 });
      C.part(polyF([[11, 7], [13.4, 9], [13, 18], [11, 19.6], [9, 18], [8.6, 9]]), L, { tex: 0, sep: !1 });
      C.part(rect(8.4, 1, 13.6, 3), ramp(GOLD), { tex: "metal", shine: 1 });
    } else {
      C.part(U(ellR(11, 14, 6.4, 6.2), rect(9, 3.6, 13, 8.4)), GL, { tex: "glass", shine: 1 });
      C.part(ellR(11, 15, 5, 4.4), L, { tex: 0, sep: !1 });
      C.part(rect(8.6, 1.6, 13.4, 4), ramp(0x8a5a30), { tex: "wood" });
    }
    line(C, 7.6, 9, 7.6, 16, 0xffffff);
  },
  // 부리: 위 · 아래 부리 (몬스터 밝은 색, 없으면 누런 뿔빛)
  beak(C, P, V) {
    const c = sat(P.a) > 0.3 && lum(P.a) > 0.35 ? P.a : 0xd8a040, R = ramp(c), hook = V.r1 > 0.5;
    C.part(polyF(hook ? [[3, 8], [12, 6], [18, 8], [19.4, 12], [17, 10.6], [10, 11.6], [3, 12.4]] : [[3, 7.6], [13, 7], [20, 10.6], [12, 11.6], [3, 12]]), R, { tex: 0, shine: 1 });
    C.part(polyF([[3, 12.4], [11, 12], [17, 12.6], [10, 15.4], [3, 15.6]]), ramp(mixc(c, 0x1a1008, 0.25)), { tex: 0 });
    C.part(ellR(3, 11.6, 2.4, 4.6), ramp(lift(P.m)), { tex: "feather" });
    C.over(9, 9, R[1]);
  },
  // 지도 조각: 찢긴 양피지 + 길 · 산 · 붉은 X
  map(C, P, V) {
    const j = (k) => (hs(V.seed, k, 11) - 0.5) * 2;
    const f = polyF([[3, 4 + j(1)], [9, 3], [12, 4.6 + j(2)], [19, 3.4], [18.4, 10 + j(3)], [19.4, 18.6], [12, 19 + j(4)], [8, 18], [3.6, 19], [4.6, 12]]);
    C.part(f, ramp(PARCH), { tex: "cloth", shine: 1, flat: 0.3 });
    const ink = 0x4a3420;
    for (let i = 0; i < 9; i++) C.over(5 + i * 1.4, 14 - Math.sin(i * 0.9 + V.r1 * 6) * 3, ink);
    [[7, 7], [8, 6], [9, 7], [13, 9], [14, 8], [15, 9]].forEach(([x, y]) => C.over(x + j(5), y, mixc(ink, 0x6a7a4a, 0.3)));
    const x = 14 + j(6), y = 13 + j(7);
    [[0, 0], [1, 1], [2, 2], [2, 0], [0, 2]].forEach(([a, b]) => C.over(x + a, y + b, 0xc02020));
  },
  // 돌 조각: 깎인 면 + 정 자국 (몬스터 돌빛)
  rock(C, P, V) {
    const j = (k) => (hs(V.seed, k, 13) - 0.5) * 2.4;
    C.part(polyF([[4 + j(1), 12], [7, 5 + j(2)], [14, 3.6], [18.6 + j(3), 9], [17, 17], [10, 19 + j(4)], [5, 17]]), ramp(lift(mixc(P.m, 0x8a847a, 0.3))), { tex: "stone", shine: 1, flat: 0.7 });
    line(C, 7, 6, 11, 12, ramp(P.m)[2]), line(C, 11, 12, 17, 10, ramp(P.m)[2]);
    sat(P.a) > 0.3 && line(C, 9, 14, 13, 16, rampGlow(P.a)[4]);
  },
  // 송곳니 · 독니: 굽은 이빨 + 잇몸 뿌리 (독니 = 끝에 독 방울)
  fang(C, P, V, venom) {
    const f = rot(curve([[8, 4], [9.6, 10], [11, 15], [13.6, 19.6]], 2.8, 0.4), 11, 11, (V.r1 - 0.5) * 0.7);
    C.part(f, ramp(mixc(BONE, P.m, 0.22)), { tex: 0, shine: 1 });
    C.part(rot(ellR(8, 4.4, 3.4, 2), 11, 11, (V.r1 - 0.5) * 0.7), ramp(mixc(0x9a4a4a, P.m, 0.35)), { tex: "skin" });
    venom && (C.part(ellR(15, 20, 1.6, 1.6), rampGlow(sat(P.a) > 0.3 ? P.a : 0x7ae060), { tex: 0 }), line(C, 10, 9, 12.4, 16, rampGlow(sat(P.a) > 0.3 ? P.a : 0x7ae060)[3]));
  },
  // 표식: 끈 달린 패 (나무 · 쇠) + 무리 문양을 몬스터 색으로
  badge(C, P, V) {
    const mt = V.r1 > 0.5, f = polyF(mt ? [[5, 5], [17, 5], [17, 13], [11, 20], [5, 13]] : [[6, 4.6], [16, 4.6], [17.6, 12], [16, 19], [6, 19], [4.4, 12]]);
    C.part(capF([8, 4.6], [11, 1], 0.6), ramp(LEATH), { tex: 0 }), C.part(capF([14, 4.6], [11, 1], 0.6), ramp(LEATH), { tex: 0 });
    C.part(f, ramp(mt ? IRON : 0x8a6a42), { tex: mt ? "metal" : "wood", shine: 1, flat: 0.5 });
    const c = lift(sat(P.a) > 0.25 ? P.a : P.m, 0.4), sym = Math.floor(V.r2 * 4);
    if (sym === 0) (line(C, 8, 8, 14, 15, c), line(C, 14, 8, 8, 15, c));
    else if (sym === 1) (line(C, 11, 7, 11, 16, c), line(C, 8, 10, 14, 10, c), line(C, 8, 10, 11, 7, c), line(C, 14, 10, 11, 7, c));
    else if (sym === 2) for (let a = 0; a < 6.3; a += 0.3) C.over(11 + Math.cos(a) * 3.4, 11.4 + Math.sin(a) * 3.4, c);
    else (line(C, 8, 15, 11, 7, c), line(C, 11, 7, 14, 15, c), line(C, 9, 12, 13, 12, c));
  },
  // 줄기: 굽은 줄기 + 잎 둘 + 가시
  vine(C, P, V) {
    const R = ramp(lift(mixc(P.m, 0x4a8a3a, 0.3)));
    const pts = Array.from({ length: 6 }, (_, i) => [3 + i * 3.4, 19 - i * 3.2 + Math.sin(i * 1.3 + V.r1 * 4) * 2]);
    C.part(curve(pts, 1.4, 0.8), R, { tex: "wood", shine: 1 });
    C.part(ellR(8, 9, 3.4, 1.6, -0.7), ramp(lift(P.s)), { tex: "leaf", shine: 1 });
    C.part(ellR(15, 15, 3.2, 1.5, 0.5), ramp(lift(P.s)), { tex: "leaf", shine: 1 });
    for (let i = 1; i < 5; i++) C.px(pts[i][0] + 1, pts[i][1] + 1.6, R[1]);
  },
  // 껍질 조각: 광택 나는 갑각 판 + 둘째 색 점 · 가운데 줄
  chitin(C, P, V) {
    const f = rot(polyF([[4, 9], [11, 3.6], [18, 8], [17.4, 15], [11, 19.6], [5, 15]]), 11, 11, (V.r1 - 0.5) * 0.7);
    C.part(f, ramp(lift(P.m)), { tex: "glass", shine: 1, flat: 0.5 });
    marks(C, f, P.s, V, "spot");
    line(C, 11, 4, 11, 19, ramp(P.m)[1]);
  },
  // 날개: 반투명 곤충 날개 + 몸 색 시맥
  wing(C, P, V) {
    const f = rot(polyF([[3, 18], [5, 10], [10, 4], [17, 2.4], [19.6, 5], [16, 11], [10, 16.4]]), 11, 11, (V.r1 - 0.5) * 0.6);
    // 막: 옅은 빛 + 몸 색이 비친 결 (칸 위에서 보이게 채운다)
    C.part(f, ramp(mixc(0xdce8f0, P.m, 0.3), { raw: 1 }), { tex: "glass", shine: 1, flat: 0.25 });
    const vc = ramp(lift(P.m))[1];
    for (let i = 0; i < 4; i++) line(C, 4, 17, 8 + i * 3.4, 4 + i * 2.2, vc);
    line(C, 7, 10, 15, 9, vc);
  },
  // 천 조각 (삭은 천 = 구멍 · 얼룩)
  cloth(C, P, V, rot2) {
    const j = (k) => (hs(V.seed, k, 15) - 0.5) * 2;
    let f = polyF([[3, 5 + j(1)], [12, 3.6], [19, 5 + j(2)], [18, 12], [19.4, 18], [11, 19.4], [4, 18 + j(3)], [5, 11]]);
    rot2 && (f = minus(f, U(ellR(8 + j(4), 9, 1.6, 1.4), ellR(14, 14 + j(5), 1.8, 1.4), ellR(16, 6, 1, 1))));
    const c = lift(rot2 ? mixc(P.m, 0x4a4030, 0.45) : sat(P.s) > sat(P.m) ? P.s : P.m);
    C.part(f, ramp(c), { tex: "cloth", shine: 1, flat: 0.3 });
    for (let x = 4; x < 19; x += 2) C.over(x, 17.6, ramp(c)[2]);
    !rot2 && marks(C, f, P.a, V, "stripe");
  },
  // 보석 반지: 금 고리 + 몬스터 빛 색 보석
  ring(C, P, V) {
    const mt = ramp([GOLD, 0xc8ccd4, 0xc8884a][Math.floor(V.r1 * 3)]);
    C.part(minus(ellR(11, 13, 7, 6.4), ellR(11, 13.4, 4.6, 4.2)), mt, { tex: "metal", shine: 1 });
    C.part(polyF([[7.6, 7], [14.4, 7], [13, 3.6], [9, 3.6]]), mt, { tex: "metal", shine: 1 });
    C.part(V.r2 > 0.5 ? ellR(11, 4.6, 2.8, 2.6) : polyF([[11, 1.4], [14, 4.6], [11, 7.6], [8, 4.6]]), rampGlow(sat(P.a) > 0.2 ? P.a : mixc(P.m, 0xc83a3a, 0.5)), { tex: "glass", shine: 1 });
  },
  // 꼬리: 끝으로 가늘어지는 굽은 꼬리 + 몸 무늬
  tail(C, P, V) {
    const pts = Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [4 + t * 14, 6 + t * 10 + Math.sin(t * 5 + V.r1 * 4) * 3]; });
    const f = curve(pts, 3, 0.6);
    C.part(f, ramp(lift(P.m)), { tex: V.p > 0.3 ? "scale" : "fur", shine: 1 });
    marks(C, f, P.s, V, "stripe");
    C.part(ellR(4, 6, 2.6, 3), ramp(mixc(FLESH, P.m, 0.5)), { tex: "skin" });
  },
  // 씨앗: 굵은 씨 + 싹 (황금 씨앗 = 금빛 + 반짝)
  seed(C, P, V, gold) {
    const c = gold ? mixc(GOLD, P.m, 0.18) : lift(mixc(P.m, 0x8a6a3a, 0.4));
    C.part(rot(ellR(11, 13, 5, 6.4), 11, 13, 0.5 + (V.r1 - 0.5) * 0.4), ramp(c), { tex: gold ? "metal" : "wood", shine: 1 });
    line(C, 9, 9, 13, 17, ramp(c)[2]);
    C.part(curve([[13, 7.6], [14, 4.6], [16.6, 3]], 0.9, 0.6), ramp(0x6ab040), { tex: 0 });
    C.part(ellR(17.6, 3.4, 2.2, 1.2, -0.4), ramp(0x7ac050), { tex: "leaf", shine: 1 });
    gold && (C.px(6, 6, 0xfff6c0), C.px(17, 12, 0xfff6c0));
  },
  // 귀: 뾰족한 귀 (몸 색) + 안쪽 분홍 · 귀걸이
  ear(C, P, V) {
    const f = rot(polyF([[5, 18], [4, 11], [8, 6], [19, 2.6], [13, 11], [11, 17]]), 11, 11, (V.r1 - 0.5) * 0.4);
    C.part(f, ramp(lift(P.m)), { tex: "skin", shine: 1 });
    C.part(rot(polyF([[7, 15], [6.4, 11], [9, 8], [15, 5], [11, 11], [9.6, 15]]), 11, 11, (V.r1 - 0.5) * 0.4), ramp(mixc(0xc87070, P.m, 0.45)), { tex: "skin" });
    V.r2 > 0.5 && C.part(minus(ellR(7, 18.4, 2, 2), ellR(7, 18.4, 1, 1)), ramp(GOLD), { tex: "metal", shine: 1 });
  },
  // 깃털 (보통 · 꽁지깃 · 무지갯빛)
  feather(C, P, V, k) {
    const ang = (V.r1 - 0.5) * 0.4, long = k === "tail";
    const f = rot(polyF([[4, 20], [7, 13], [11, 7], [16, long ? 1 : 3], [17.4, long ? 3 : 5], [14, 11], [10, 16], [6, 19.4]]), 11, 11, ang);
    const c = k === "iri" ? mixc(P.m, 0x3a8ac0, 0.4) : lift(P.m);
    C.part(f, ramp(c), { tex: "feather", shine: 1 });
    if (k === "iri") for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) C.T(f)(x + 0.5, y + 0.5) && C.get(x, y) >= 0 && C.overRaw(x, y, mixc(C.get(x, y), [0x40c0a0, 0x6a60e0, 0xe060c0][(x + y) % 3], 0.35));
    marks(C, f, P.s, V, long ? "spot" : "stripe");
    line(C, 4, 20, 16, long ? 2 : 4, ramp(0xf0e8d0)[4]);
    long && C.part(ellR(14.6, 5, 1.6, 1.6), rampGlow(sat(P.a) > 0.2 ? P.a : 0x3a6ad0), { tex: 0, sep: !1 });
  },
  // 더듬이: 두 가닥 + 끝 마디
  antenna(C, P, V) {
    const R = ramp(lift(P.m));
    const club = V.r1 > 0.4;
    for (const s of [0, 1]) {
      const pts = Array.from({ length: 6 }, (_, i) => [5 + s * 5 + i * 2.2, 19 - i * 3.2 + Math.sin(i * 0.8) * (s ? 1 : -1)]);
      C.part(curve(pts, 0.9, 0.6), R, { tex: 0, shine: 1 });
      club ? C.part(ellR(pts[5][0], pts[5][1], 1.8, 1.4), ramp(lift(P.s)), { tex: 0, shine: 1 }) : C.part(curve([pts[5], [pts[5][0] + 2.6, pts[5][1] + 1.4]], 0.6, 0.4), R, { tex: 0 });
    }
  },
  // 녹슨 장신구: 녹슨 원형 브로치 + 흐린 보석
  trinket(C, P, V) {
    C.part(ellR(11, 11, 7, 6.6), ramp(0x8a6a4a), { tex: "metal", shine: 1 });
    C.part(ellR(11, 11, 4.4, 4), ramp(0x6a7a6a), { tex: "metal" });
    C.part(ellR(11, 11, 2, 2), ramp(mixc(lift(P.a), 0x6a6a6a, 0.4)), { tex: 0, shine: 1 });
    for (let i = 0; i < 12; i++) C.over(5 + hs(i, V.seed, 7) * 12, 5 + hs(i, V.seed, 8) * 12, [0x8a4a22, 0x5a8a6a][i & 1]);
  },
  // 뿌리: 갈라진 굵은 뿌리 + 잔뿌리
  root(C, P, V) {
    const R = ramp(lift(mixc(P.m, 0x7a5a3a, 0.5)));
    C.part(curve([[11, 2], [11.6, 8], [10, 14], [9, 20]], 3, 1), R, { tex: "wood", shine: 1 });
    C.part(curve([[11, 9], [15, 13], [17.6, 18.4]], 1.6, 0.5), R, { tex: "wood" });
    C.part(curve([[10.6, 12], [6, 15], [4, 19]], 1.4, 0.5), R, { tex: "wood" });
    C.part(U(ellR(9, 2.4, 2.6, 1.2, -0.5), ellR(13.4, 2.2, 2.4, 1.1, 0.5)), ramp(lift(P.s)), { tex: "leaf", shine: 1 });
  },
  // 룬 조각 · 고대 각인석: 돌판 + 빛나는 새김
  rune(C, P, V, big) {
    const f = big ? polyF([[5, 3], [17, 3], [19, 6], [19, 19], [16, 21], [6, 21], [3, 19], [3, 6]]) : polyF([[5, 6], [16, 4], [18, 12], [14, 19], [6, 18], [4, 12]]);
    C.part(f, ramp(lift(mixc(P.m, 0x6a6660, 0.5))), { tex: "stone", shine: 1, flat: 0.6 });
    const G = rampGlow(sat(P.a) > 0.2 ? P.a : 0x60d0ff)[4], k = Math.floor(V.r1 * 3);
    if (k === 0) (line(C, 11, 7, 11, 16, G), line(C, 11, 10, 8, 7, G), line(C, 11, 10, 14, 7, G));
    else if (k === 1) (line(C, 8, 7, 14, 16, G), line(C, 14, 7, 8, 16, G), line(C, 8, 12, 14, 12, G));
    else (line(C, 9, 6, 9, 17, G), line(C, 9, 7, 14, 10, G), line(C, 14, 10, 9, 13, G), line(C, 9, 13, 14, 17, G));
    big && (line(C, 5, 19, 17, 19, G), line(C, 5, 5, 17, 5, G));
  },
  // 무기 조각: 부러진 칼날 + 손잡이 감개
  scrap(C, P, V) {
    C.part(rot(polyF([[6, 16], [14, 6], [16.6, 5], [16, 8.4], [12, 12], [13, 13], [8.4, 18]]), 11, 11, (V.r1 - 0.5) * 0.6), ramp(IRON), { tex: "metal", shine: 1 });
    C.part(capF([4, 18], [7.4, 14.6], 1.4), ramp(mixc(LEATH, P.m, 0.3)), { tex: "skin" });
    C.part(capF([5.4, 13], [9.4, 17], 0.9), ramp(0x8a7a5a), { tex: "metal" });
    for (let i = 0; i < 3; i++) C.over(9 + i * 1.6, 12 - i * 1.6, 0x8a4a22);
  },
  // 독침: 마디진 몸통 끝 + 날카로운 침 + 독 방울
  stinger(C, P, V) {
    const R = ramp(lift(P.m));
    C.part(ellR(7, 7, 4.4, 3.6, 0.6), R, { tex: "glass", shine: 1 });
    marks(C, ellR(7, 7, 4.4, 3.6, 0.6), P.s, V, "stripe");
    C.part(polyF([[9, 7.6], [11, 10], [18.6, 19.6], [8.6, 10.6]]), ramp(0x3a3028), { tex: 0, shine: 1 });
    C.part(ellR(19, 20, 1.3, 1.3), rampGlow(sat(P.a) > 0.3 ? P.a : 0x9ae040), { tex: 0 });
  },
  // 잎 · 꽃잎
  leaf(C, P, V, petal) {
    const c = petal ? lift(sat(P.a) > 0.25 ? P.a : 0xe07a9a, 0.4) : lift(mixc(P.m, 0x5a9a3a, 0.3));
    const f = rot(petal ? U(ellR(11, 9, 5, 6.4), ellR(11, 14, 3, 5)) : polyF([[4, 18], [6, 10], [11, 5], [18, 3], [16, 11], [11, 16]]), 11, 11, (V.r1 - 0.5) * 0.8);
    C.part(f, ramp(c), { tex: "leaf", shine: 1, flat: 0.5 });
    petal ? line(C, 11, 15, 11, 5, ramp(c)[5]) : (line(C, 4, 18, 17, 4, ramp(c)[2]), line(C, 9, 11, 7, 7, ramp(c)[2]), line(C, 12, 9, 15, 11, ramp(c)[2]));
  },
  // 거미줄 타래: 감긴 실 타래
  silk(C, P, V) {
    C.part(ellR(11, 11, 7, 6.4), ramp(0xece8e0), { tex: "cloth", shine: 1 });
    for (let i = 0; i < 6; i++) line(C, 5 + i, 7 + i * 0.6, 17 - i * 0.4, 15 - i * 0.6, 0xc8c4bc);
    C.part(curve([[16, 15], [18, 18], [20, 19]], 0.6, 0.4), ramp(0xf0f0f0), { tex: 0 });
    C.part(ellR(11, 11, 2, 2), ramp(mixc(0xe8e4d8, P.m, 0.3)), { tex: 0, sep: !1 });
  },
  // 점액 덩이: 번들거리는 덩이 + 거품
  glob(C, P, V) {
    const c = lift(sat(P.m) > 0.2 ? P.m : P.a, 0.35);
    C.part(U(ellR(11, 14, 7.6, 5.6), ellR(8, 9, 3.6, 3.4), ellR(15, 10, 2.6, 2.4)), ramp(c), { tex: "glass", shine: 1 });
    for (const [x, y, r] of [[9, 14, 1.2], [14, 15, 0.9], [12, 11, 0.8]]) C.part(ellR(x, y, r, r), ramp(mixc(c, 0xffffff, 0.5)), { tex: 0, sep: !1 });
    glint(C, 7, 8);
  },
  // 젤리: 말캉한 네모 덩이
  jelly(C, P, V) {
    const c = lift(mixc(P.m, 0xffffff, 0.15), 0.4);
    C.part(polyF([[4, 7], [18, 6], [19, 17], [11, 19], [3, 17]]), ramp(c), { tex: "glass", shine: 1, flat: 0.6 });
    line(C, 5, 7, 17, 6, 0xffffff);
    C.part(ellR(11, 12, 2, 2), ramp(mixc(c, P.a, 0.5)), { tex: 0, sep: !1 });
  },
  // 호박 속 표본: 호박 덩이 + 안에 갇힌 벌레(몬스터 색)
  amber(C, P, V) {
    C.part(ellR(11, 11, 8, 7.4), rampGlow(0xe89a30), { tex: "glass", shine: 1 });
    C.part(ellR(11, 11, 2.6, 1.4, 0.5), ramp(mixc(lift(P.m), 0x3a2a10, 0.4)), { tex: 0, sep: !1 });
    line(C, 9, 9, 13, 13, ramp(0x3a2a10)[3]), line(C, 9, 13, 13, 9, ramp(0x3a2a10)[3]);
    glint(C, 7, 6);
  },
  // 쇠 부품: 톱니 + 축 구멍
  gear(C, P, V) {
    const n = 8 + Math.floor(V.r1 * 3);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; C.part(capF([11 + Math.cos(a) * 6, 11 + Math.sin(a) * 6], [11 + Math.cos(a) * 9, 11 + Math.sin(a) * 9], 1.4), ramp(mixc(IRON, P.m, 0.25)), { tex: "metal", shine: 1 }); }
    C.part(minus(ellR(11, 11, 7, 7), ellR(11, 11, 2.4, 2.4)), ramp(mixc(IRON, P.m, 0.25)), { tex: "metal", shine: 1 });
    for (let i = 0; i < 5; i++) C.over(6 + hs(i, V.seed) * 10, 6 + hs(i, V.seed, 2) * 10, 0x8a4a22);
  },
  // 해골
  skull(C, P, V) {
    const b = ramp(mixc(BONE, P.m, 0.15));
    C.part(U(ellR(11, 9, 7, 6.6), polyF([[6, 12], [16, 12], [15, 18], [7, 18]])), b, { tex: "stone", amp: 0.4, shine: 1 });
    C.part(ellR(8, 10, 1.9, 2.2), ramp(0x140c0a, { raw: 1 }), { tex: 0, sep: !1 }), C.part(ellR(14, 10, 1.9, 2.2), ramp(0x140c0a, { raw: 1 }), { tex: 0, sep: !1 });
    C.over(11, 13, 0x140c0a), C.over(11, 14, 0x140c0a);
    for (const x of [8, 10, 12, 14]) C.over(x, 17, b[1]);
    sat(P.a) > 0.4 && (C.over(8, 10, rampGlow(P.a)[5]), C.over(14, 10, rampGlow(P.a)[5]));
  },
  // 껍데기: 달팽이 나선 · 거북 등딱지
  shell(C, P, V) {
    const c = lift(P.m);
    if (V.r1 > 0.5) {
      C.part(polyF([[3, 15], [6, 7], [11, 4], [16, 7], [19, 15]]), ramp(c), { tex: "scale", shine: 1 });
      C.part(rect(3, 14, 19, 17), ramp(mixc(c, 0xd8c8a0, 0.5)), { tex: 0, flat: 0.5 });
      for (const [x, y] of [[11, 8], [7, 11], [15, 11]]) C.part(polyF([[x - 2, y], [x, y - 2], [x + 2, y], [x, y + 2]]), ramp(mixc(c, P.s, 0.5)), { tex: 0, shine: 1, sep: !1 });
    } else {
      C.part(ellR(11, 11, 8, 7.6), ramp(c), { tex: "glass", shine: 1 });
      for (let a = 0; a < 13; a += 0.2) C.over(11 + Math.cos(a) * a * 0.55, 11 + Math.sin(a) * a * 0.55, ramp(c)[1]);
    }
  },
  // 영혼 정수: 일렁이는 혼불
  wisp(C, P, V) {
    const G = rampGlow(sat(P.a) > 0.2 ? P.a : mixc(P.m, 0x9ad8ff, 0.5));
    C.part(U(ellR(11, 14, 5.4, 5.4), polyF([[6, 13], [11, 1.6], [16, 13]]), polyF([[8, 10], [6, 4], [11, 9]])), G, { tex: 0, shine: 1 });
    C.part(ellR(11, 14.6, 2.6, 3), ramp(0xffffff, { raw: 1 }), { tex: 0, sep: !1 });
    C.over(9.6, 13.6, 0x202040), C.over(12.4, 13.6, 0x202040);
  },
  // 저주받은 메달: 검은 메달 + 해골 문양 + 보랏빛
  medal(C, P, V) {
    C.part(capF([8, 3], [11, 7], 0.7), ramp(0x6a2a3a), { tex: 0 }), C.part(capF([14, 3], [11, 7], 0.7), ramp(0x6a2a3a), { tex: 0 });
    C.part(ellR(11, 13, 7, 7), ramp(0x4a4050), { tex: "metal", shine: 1 });
    C.part(ellR(11, 13, 5, 5), ramp(0x2a2030), { tex: "metal" });
    const g = rampGlow(0xb060ff)[4];
    [[9, 11], [13, 11], [11, 14], [9, 16], [11, 16], [13, 16]].forEach(([x, y]) => C.over(x, y, g));
  },
  // 낡은 주머니: 묶은 가죽 주머니 + 삐져나온 동전
  oldpouch(C, P, V) {
    const bag = ramp(mixc(LEATH, P.m, 0.2));
    C.part(U(ellR(11, 14, 7, 6), polyF([[8, 9], [14, 9], [13.6, 5], [8.4, 5]])), bag, { tex: "skin", shine: 1 });
    C.part(capF([7.6, 7.6], [14.4, 7.6], 0.8), ramp(ROPE), { tex: 0 });
    [[6, 19], [8, 20], [16, 19]].forEach(([x, y]) => C.part(ellR(x, y, 1.6, 1), ramp(GOLD), { tex: "metal", shine: 1 }));
    C.part(rect(10, 13, 13, 16), ramp(mixc(LEATH, 0x000000, 0.3)), { tex: 0, flat: 0.4 });
  },
};
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

// 부위 이름 → 그림 (긴 이름부터 맞춘다)
const RULES = [
  ["우두머리 송곳니 목걸이", (C, P, V) => D.necklace(C, P, V, !1)], ["족장의 목걸이", (C, P, V) => D.necklace(C, P, V, !0)],
  ["흐릿한 눈알", (C, P, V) => D.eye(C, P, V, { cloudy: 1, white: 0xd8d4c8 })], ["세로 동공 눈", (C, P, V) => D.eye(C, P, V, { slit: 1 })],
  ["날카로운 눈", (C, P, V) => D.eye(C, P, V, { big: 1, iris: 0xe8b020 })], ["겹눈", (C, P, V) => D.eye(C, P, V, { compound: 1 })],
  ["여왕의 눈", (C, P, V) => D.eye(C, P, V, { big: 1 })], ["눈알", (C, P, V) => D.eye(C, P, V)], ["눈", (C, P, V) => D.eye(C, P, V, { slit: V.r1 > 0.5 })],
  ["갈고리발톱", D.talon], ["마디 다리", (C, P, V) => D.leg(C, P, V, !1)], ["다리", (C, P, V) => D.leg(C, P, V, !0)], ["발톱", D.claw],
  ["빛 가루", (C, P, V) => D.pouch(C, P, V, "glow")], ["뼛가루", (C, P, V) => D.pouch(C, P, V, "bone")], ["돌가루", (C, P, V) => D.pouch(C, P, V, "stone")], ["포자 가루", (C, P, V) => D.pouch(C, P, V, "spore")],
  ["마력 핵", (C, P, V) => D.orb(C, P, V, "mana")], ["응축된 핵", (C, P, V) => D.orb(C, P, V, "dense")], ["핵 조각", (C, P, V) => D.shard(C, P, V, !1)], ["핵", (C, P, V) => D.orb(C, P, V)],
  ["왕 비늘", (C, P, V) => D.scale(C, P, V, !0)], ["비늘", (C, P, V) => D.scale(C, P, V, !1)],
  ["로열 젤리", (C, P, V) => D.vial(C, P, V, "jelly")], ["수액 병", (C, P, V) => D.vial(C, P, V, "sap")], ["순수 정수", (C, P, V) => D.vial(C, P, V, "pure")], ["영혼 정수", D.wisp], ["정수 병", (C, P, V) => D.vial(C, P, V, "flask")],
  ["빛 조각", (C, P, V) => D.shard(C, P, V, !1)], ["결정", (C, P, V) => D.shard(C, P, V, !0)],
  ["독니", (C, P, V) => D.fang(C, P, V, !0)], ["송곳니", (C, P, V) => D.fang(C, P, V, !1)], ["부리", D.beak],
  ["지도 조각", D.map], ["룬 조각", (C, P, V) => D.rune(C, P, V, !1)], ["고대 각인석", (C, P, V) => D.rune(C, P, V, !0)], ["돌 조각", D.rock],
  ["표식", D.badge], ["줄기", D.vine], ["껍질 조각", D.chitin], ["껍데기", D.shell], ["날개", D.wing],
  ["삭은 천", (C, P, V) => D.cloth(C, P, V, !0)], ["천 조각", (C, P, V) => D.cloth(C, P, V, !1)], ["보석 반지", D.ring], ["꼬리", D.tail],
  ["황금 씨앗", (C, P, V) => D.seed(C, P, V, !0)], ["씨앗", (C, P, V) => D.seed(C, P, V, !1)], ["귀", D.ear],
  ["무지갯빛 깃", (C, P, V) => D.feather(C, P, V, "iri")], ["꽁지깃", (C, P, V) => D.feather(C, P, V, "tail")], ["깃털", (C, P, V) => D.feather(C, P, V)],
  ["알주머니", D.eggsac], ["기포 주머니", D.sac], ["독주머니", D.sac], ["더듬이", D.antenna], ["녹슨 장신구", D.trinket], ["뿌리", D.root],
  ["무기 조각", D.scrap], ["독침", D.stinger], ["꽃잎", (C, P, V) => D.leaf(C, P, V, !0)], ["잎", (C, P, V) => D.leaf(C, P, V, !1)], ["거미줄 타래", D.silk],
  ["점액 덩이", D.glob], ["덩이", D.glob], ["호박 속 표본", D.amber], ["젤리", D.jelly], ["낡은 주머니", D.oldpouch], ["쇠 부품", D.gear], ["해골", D.skull],
  ["저주받은 메달", D.medal], ["새뼈", D.birdbone], ["뼛조각", D.bonefrag], ["뼈", D.bone], ["털뭉치", D.fur], ["가죽", D.hide], ["심장", D.heart], ["알", D.egg], ["뿔", D.horn],
];
export const partOf = (name) => RULES.find(([k]) => name.endsWith(k));

// 전리품 L(LOOT 항목) → 22×22 색 배열 (-1 = 빈칸). 부위를 모르면 null
export function drawLoot(L) {
  const r = partOf(L.name);
  if (!r) return null;
  const pal = FOEPAL[L.mid] ?? { m: L.hue ?? 0x8a7a6a, s: 0x6a5a4a, a: 0xc8a040, d: 0x100c10, p: 0.2 };
  const seed = strHash(L.mid ?? L.lid);
  const V = { seed: seed & 0xffff, r1: hs(seed, 1), r2: hs(seed, 2), r3: hs(seed, 3), p: pal.p };
  const P = { ...pal, m: lift(pal.m, 0.26) };
  // 둘째 색이 몸 색과 거의 같으면 무늬가 안 보인다 → 몸 색의 짙은 쪽 · 밝은 쪽으로
  const cd = (a, b) => Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
  cd(P.s, P.m) < 60 && (P.s = mixc(P.m, lum(P.m) > 0.42 ? 0x2a2018 : 0xe8dcc0, 0.45));
  cd(P.a, P.m) < 50 && (P.a = mixc(P.s, 0xfff0c0, 0.3));
  const C = board(S, S, 1);
  // 몬스터마다 기울기 · 좌우 뒤집기 · 크기를 달리한다 (빛은 그대로 왼쪽 위): 그림판 좌표 ↔ 설계 좌표
  const ang = (hs(seed, 4) - 0.5) * 0.5, fl = hs(seed, 5) < 0.5 ? -1 : 1, sc = 0.88 + hs(seed, 6) * 0.16, ca = Math.cos(ang), sa = Math.sin(ang);
  C.inv = (x, y) => { const dx = (x - 11) * fl, dy = y - 11; return [11 + (dx * ca + dy * sa) / sc, 11 + (-dx * sa + dy * ca) / sc]; };
  const fwd = (x, y) => { const dx = (x - 11) * sc, dy = (y - 11) * sc; return [11 + (dx * ca - dy * sa) * fl, 11 + dx * sa + dy * ca]; };
  C.T = (f) => (x, y) => f(...C.inv(x, y));
  const part0 = C.part, over0 = C.over, px0 = C.px;
  C.overRaw = over0;
  C.part = (f, R, o) => part0(C.T(f), R, o);
  C.over = (x, y, c) => over0(...fwd(x + 0.5, y + 0.5).map((v) => v - 0.5), c);
  C.px = (x, y, c) => px0(...fwd(x + 0.5, y + 0.5).map((v) => v - 0.5), c);
  r[1](C, P, V);
  C.selout();
  return C.d;
}
